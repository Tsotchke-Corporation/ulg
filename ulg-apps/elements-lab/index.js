/**
 * @file index.js
 * @brief Periodic-Table Microphysics & Phase-Diagram Lab (`ulg-apps/elements-lab/`).
 *
 * Imports ONLY `ulg-core` and `ulg-view` (zero imports into `src/runtime/sph/`,
 * `src/visualization/`, or `three`).
 *
 * Binds:
 *   - Dirac-Kohn-Sham relativistic atomic reference descriptors (`dirac_ks_scf_dft.h`)
 *   - Helmholtz free-energy EOS F(rho, T) = F_cold + F_ion + F_el with phase classification
 *   - `browserStackBridge.js` 128-byte UnifiedMatRow & Eshkol `.esk` closure packing
 *   - `ulg-view` complex refractive index `n + ik` Cauchy / Drude-Lorentz dispersion
 */

import {
  UNIFIED_MAT_ROW_BYTES,
  defaultQuantumMaterialSpec,
  resolveClosureMaterialFields,
  packUnifiedMatRowFloat32,
  generateEskClosureFromQuantumMaterial,
} from '../../ulg-core/bridges/browserStackBridge.js';
import {
  createAdaptiveRepSamplingOperator,
} from '../../ulg-core/operators/adaptiveRepSamplingGpu.js';

import {
  ULG_PHASE_CODES,
  evaluateOpticalRefractiveIndex,
  evaluateOpticalRgbBands,
  createViewFrameDescriptor,
  validateViewFrameDescriptor,
} from '../../ulg-view/renderContract.js';

const R_GAS = 8.31446261815324;
const ALPHA_FS = 1.0 / 137.035999084; /* Matches DIRAC_KS_C_AU in dirac_ks_scf_dft.h */

export const ELEMENTS_MICROPHYSICS_DB = Object.freeze({
  H: Object.freeze({
    symbol: 'H', name: 'Hydrogen', Z: 1, molarMassKgMol: 0.001008,
    rho0KgM3: 70.85, bulkModulusPa: 1.6e8, tMeltK: 13.99, tBoilK: 20.27, tCritK: 32.94,
    debyeTempK: 110.0, sommerfeldGamma: 0.0, crystal: 'hcp-molecular',
    optical: Object.freeze({ id: 'H', name: 'Hydrogen', model: 'cauchy', n: 1.11, k: 0.0, cauchyA: 1.105, cauchyB: 0.0018, roughness: 0.12, metallic: 0.0, albedoRgb: [0.85, 0.92, 1.0] }),
  }),
  Si: Object.freeze({
    symbol: 'Si', name: 'Silicon', Z: 14, molarMassKgMol: 0.028085,
    rho0KgM3: 2329.0, bulkModulusPa: 9.78e10, tMeltK: 1687.0, tBoilK: 3538.0, tCritK: 5159.0,
    debyeTempK: 645.0, sommerfeldGamma: 0.0001, crystal: 'diamond-cubic',
    optical: Object.freeze({ id: 'Si', name: 'Silicon', model: 'drude-lorentz', n: 4.08, k: 0.028, epsInf: 1.0, plasmaEnergyEv: 0.0, dampingEv: 0.05, lorentzOscillators: [{ f: 10.6, omega0Ev: 3.7, gammaEv: 0.42 }], roughness: 0.14, metallic: 0.35, albedoRgb: [0.34, 0.42, 0.54] }),
  }),
  Fe: Object.freeze({
    symbol: 'Fe', name: 'Iron', Z: 26, molarMassKgMol: 0.055845,
    rho0KgM3: 7874.0, bulkModulusPa: 1.70e11, tMeltK: 1811.0, tBoilK: 3134.0, tCritK: 9250.0,
    debyeTempK: 470.0, sommerfeldGamma: 0.00498, crystal: 'bcc',
    optical: Object.freeze({ id: 'Fe', name: 'Iron', model: 'drude-lorentz', n: 2.87, k: 3.36, epsInf: 1.0, plasmaEnergyEv: 9.2, dampingEv: 0.85, lorentzOscillators: [{ f: 1.4, omega0Ev: 2.5, gammaEv: 1.8 }], roughness: 0.28, metallic: 0.94, albedoRgb: [0.58, 0.60, 0.64] }),
  }),
  Cu: Object.freeze({
    symbol: 'Cu', name: 'Copper', Z: 29, molarMassKgMol: 0.063546,
    rho0KgM3: 8960.0, bulkModulusPa: 1.40e11, tMeltK: 1357.77, tBoilK: 2835.0, tCritK: 7696.0,
    debyeTempK: 343.0, sommerfeldGamma: 0.000695, crystal: 'fcc',
    optical: Object.freeze({ id: 'Cu', name: 'Copper', model: 'drude-lorentz', n: 0.85, k: 2.62, epsInf: 1.0, plasmaEnergyEv: 8.8, dampingEv: 0.12, lorentzOscillators: [{ f: 2.2, omega0Ev: 2.15, gammaEv: 0.55 }], roughness: 0.22, metallic: 0.97, albedoRgb: [0.92, 0.56, 0.42] }),
  }),
  Nb: Object.freeze({
    symbol: 'Nb', name: 'Niobium', Z: 41, molarMassKgMol: 0.092906,
    rho0KgM3: 8570.0, bulkModulusPa: 1.70e11, tMeltK: 2750.0, tBoilK: 5017.0, tCritK: 12500.0,
    debyeTempK: 275.0, sommerfeldGamma: 0.0078, crystal: 'bcc',
    optical: Object.freeze({ id: 'Nb', name: 'Niobium', model: 'drude-lorentz', n: 2.32, k: 2.94, epsInf: 1.0, plasmaEnergyEv: 9.8, dampingEv: 0.62, lorentzOscillators: [{ f: 1.1, omega0Ev: 3.1, gammaEv: 1.4 }], roughness: 0.18, metallic: 0.96, albedoRgb: [0.62, 0.74, 0.88] }),
  }),
  Au: Object.freeze({
    symbol: 'Au', name: 'Gold', Z: 79, molarMassKgMol: 0.196967,
    rho0KgM3: 19300.0, bulkModulusPa: 1.80e11, tMeltK: 1337.33, tBoilK: 3243.0, tCritK: 7250.0,
    debyeTempK: 165.0, sommerfeldGamma: 0.000729, crystal: 'fcc',
    optical: Object.freeze({ id: 'Au', name: 'Gold', model: 'drude-lorentz', n: 0.43, k: 2.46, epsInf: 1.0, plasmaEnergyEv: 9.03, dampingEv: 0.07, lorentzOscillators: [{ f: 1.85, omega0Ev: 2.65, gammaEv: 0.62 }], roughness: 0.14, metallic: 0.98, albedoRgb: [0.98, 0.80, 0.32] }),
  }),
});

export const ELEMENTS_LAB_MANIFEST = Object.freeze({
  id: 'elements-lab',
  name: 'Periodic-Table Microphysics & Phase-Diagram Lab',
  version: '2.0.0',
  elements: Object.freeze(Object.keys(ELEMENTS_MICROPHYSICS_DB)),
  coreDependencies: Object.freeze([
    'ulg-core/operators/dirac_ks_scf_dft.h',
    'ulg-core/operators/adaptiveRepSamplingGpu.js',
    'ulg-core/bridges/browserStackBridge.js',
  ]),
  viewDependencies: Object.freeze([
    'ulg-view/renderContract.js',
  ]),
  capabilities: Object.freeze([
    'dirac-ks-relativistic-atomic-binding',
    'helmholtz-eos-free-energy-phase-diagram',
    'cauchy-drude-lorentz-optical-dispersion',
    'unified-mat-row-128b-packing',
  ]),
  zeroLegacySphImports: true,
});

/**
 * Exact 1s Dirac-Coulomb relativistic binding energy (Hartrees) vs non-relativistic
 * Bohr energy -Z^2 / 2, matching the Dirac-KS solver speed of light c = 137.035999084 a.u.
 */
export function evaluateDirac1sRelativisticShift(Z) {
  if (!Number.isInteger(Z) || Z < 1 || Z > 137) {
    throw new RangeError(`[ulg-apps/elements-lab] Atomic number Z must be an integer in [1, 137] (got ${Z})`);
  }
  const za = Z * ALPHA_FS;
  if (za >= 1.0) {
    throw new RangeError(`[ulg-apps/elements-lab] Z * alpha must be < 1 for bound 1s Dirac-Coulomb state (Z=${Z})`);
  }
  const c2 = 1.0 / (ALPHA_FS * ALPHA_FS);
  const gamma = Math.sqrt(1.0 - za * za);
  const eDiracHa = c2 * (gamma - 1.0);
  const eSchrodHa = -0.5 * Z * Z;
  return Object.freeze({
    Z,
    eDirac1sHa: eDiracHa,
    eSchrod1sHa: eSchrodHa,
    relativisticShiftHa: eDiracHa - eSchrodHa,
    lorentzContractionRatio: gamma,
  });
}

/**
 * Evaluate Helmholtz free energy F(rho, T) = F_cold + F_ion + F_el (J/kg),
 * thermodynamic pressure P = rho^2 (dF/drho), specific entropy S = -dF/dT >= 0,
 * and equilibrium phase code for a given element using exact C^inf analytical
 * derivatives (no T = 1 K kink and exact 3rd-law non-negative entropy floor).
 */
export function evaluateHelmholtzEos(symbol, rhoKgM3, tempK) {
  if (typeof symbol !== 'string' || !Object.hasOwn(ELEMENTS_MICROPHYSICS_DB, symbol)) {
    throw new RangeError(`[ulg-apps/elements-lab] Unknown element '${symbol}'`);
  }
  const el = ELEMENTS_MICROPHYSICS_DB[symbol];
  if (!Number.isFinite(rhoKgM3) || rhoKgM3 <= 0 || !Number.isFinite(tempK) || tempK <= 0) {
    throw new RangeError('[ulg-apps/elements-lab] rhoKgM3 and tempK must be positive finite');
  }

  const eta = rhoKgM3 / el.rho0KgM3;
  const rSpec = R_GAS / el.molarMassKgMol;
  const gammaGruneisen = 1.6;

  /* 3rd-order Birch-Murnaghan cold compression energy per kg and exact P_cold */
  const eta23 = Math.pow(eta, 2.0 / 3.0);
  const strain = 0.5 * (eta23 - 1.0);
  const fColdVal = (9.0 * el.bulkModulusPa / (2.0 * el.rho0KgM3)) * strain * strain * (1.0 + 0.5 * strain);
  const pColdVal = 3.0 * el.bulkModulusPa * Math.pow(eta, 5.0 / 3.0) * strain * (1.0 + 0.75 * strain);

  /* Smooth quantum harmonic oscillator (Debye-Einstein) ion free energy & exact derivatives:
   * F_ion = (9/8) R_s theta_D + 3 R_s T ln(1 - exp(-u)),  u = theta_D / T > 0 */
  const thetaD = el.debyeTempK * Math.pow(eta, gammaGruneisen);
  const u = thetaD / tempK;
  let logOneMinusExpNegU = 0.0;
  let boseOcc = 0.0;
  if (u <= 700.0) {
    if (u <= Math.LN2) {
      logOneMinusExpNegU = Math.log(-Math.expm1(-u));
    } else {
      logOneMinusExpNegU = Math.log1p(-Math.exp(-u));
    }
    boseOcc = 1.0 / Math.expm1(u);
  }
  const fIonVal = 1.125 * rSpec * thetaD + 3.0 * rSpec * tempK * logOneMinusExpNegU;
  const sIonVal = Math.max(0.0, 3.0 * rSpec * (u * boseOcc - logOneMinusExpNegU));
  const pIonVal = rhoKgM3 * gammaGruneisen * rSpec * thetaD * (1.125 + 3.0 * boseOcc);

  /* Sommerfeld free-electron Helmholtz free energy -0.5 * (gamma_el / M) * (rho0 / rho)^(2/3) * T^2 */
  const somCoeff = (el.sommerfeldGamma / el.molarMassKgMol) * Math.pow(el.rho0KgM3 / rhoKgM3, 2.0 / 3.0);
  const fElVal = -0.5 * somCoeff * tempK * tempK;
  const sElVal = Math.max(0.0, somCoeff * tempK);
  const pElVal = (1.0 / 3.0) * rhoKgM3 * somCoeff * tempK * tempK;

  const freeEnergyJKg = fColdVal + fIonVal + fElVal;
  const pressurePa = pColdVal + pIonVal + pElVal;
  const entropyJKgK = Math.max(0.0, sIonVal + sElVal);
  const internalEnergyJKg = freeEnergyJKg + tempK * entropyJKgK;

  let phase = 'solid';
  let phaseCode = ULG_PHASE_CODES.SOLID;
  if (tempK >= el.tCritK * 1.4) {
    phase = 'plasma';
    phaseCode = ULG_PHASE_CODES.PLASMA;
  } else if (tempK >= el.tBoilK && eta < 0.35) {
    phase = 'gas';
    phaseCode = ULG_PHASE_CODES.GAS;
  } else if (tempK >= el.tMeltK) {
    phase = 'liquid';
    phaseCode = ULG_PHASE_CODES.LIQUID;
  }

  return Object.freeze({
    symbol: el.symbol,
    rhoKgM3,
    tempK,
    compressionRatio: eta,
    freeEnergyJKg,
    internalEnergyJKg,
    entropyJKgK,
    pressurePa,
    phase,
    phaseCode,
  });
}

export function buildElementLabReport(symbol = 'Cu', {
  tempK = 300.0,
  rhoScale = 1.0,
} = {}) {
  if (typeof symbol !== 'string' || !Object.hasOwn(ELEMENTS_MICROPHYSICS_DB, symbol)) {
    throw new RangeError(`[ulg-apps/elements-lab] Unknown element '${symbol}'`);
  }
  const el = ELEMENTS_MICROPHYSICS_DB[symbol];
  if (!Number.isFinite(tempK) || tempK <= 0 || !Number.isFinite(rhoScale) || rhoScale <= 0) {
    throw new RangeError('[ulg-apps/elements-lab] tempK and rhoScale must be positive finite numbers');
  }

  const dirac = evaluateDirac1sRelativisticShift(el.Z);
  const eos = evaluateHelmholtzEos(symbol, el.rho0KgM3 * rhoScale, tempK);
  const rgbOptics = evaluateOpticalRgbBands(el.optical);
  const spectrum = [400, 500, 550, 600, 700].map((wl) =>
    evaluateOpticalRefractiveIndex(el.optical, wl)
  );

  const spec = defaultQuantumMaterialSpec({
    rho0KgM3: el.rho0KgM3,
    bulkModulusBarePa: el.bulkModulusPa,
    tMeltK: el.tMeltK,
    tBoilK: el.tBoilK,
    molarMassKgMol: el.molarMassKgMol,
  });
  const closure = { spec, dmftQuasiparticleZ: el.optical.metallic > 0.5 ? 0.85 : 0.25, qwzChernInt: 0 };
  const matRowFloat32 = packUnifiedMatRowFloat32(closure);
  const materialFields = resolveClosureMaterialFields(closure);
  const eskLawSource = generateEskClosureFromQuantumMaterial(closure);

  /* Build a 2x2x2 unit-cell preview frame descriptor */
  const nAtoms = 8;
  const positions = new Float32Array(nAtoms * 3);
  const velocities = new Float32Array(nAtoms * 3);
  const temperatures = new Float32Array(nAtoms).fill(tempK);
  const phases = new Uint8Array(nAtoms).fill(eos.phaseCode);
  const radii = new Float32Array(nAtoms).fill(0.14);
  const densities = new Float32Array(nAtoms).fill(eos.rhoKgM3);
  const pressures = new Float32Array(nAtoms).fill(Math.max(0, eos.pressurePa + 101325.0));
  let idx = 0;
  for (let x = 0; x < 2; x += 1) {
    for (let y = 0; y < 2; y += 1) {
      for (let z = 0; z < 2; z += 1) {
        positions[idx * 3 + 0] = (x - 0.5) * 0.5;
        positions[idx * 3 + 1] = (y - 0.5) * 0.5;
        positions[idx * 3 + 2] = (z - 0.5) * 0.5;
        velocities[idx * 3 + 0] = 0.05 * Math.sin(idx + 1);
        velocities[idx * 3 + 1] = 0.05 * Math.cos(idx + 1);
        velocities[idx * 3 + 2] = 0.02;
        idx += 1;
      }
    }
  }

  const viewFrame = createViewFrameDescriptor({
    particleCount: nAtoms,
    positions,
    velocities,
    temperatures,
    phases,
    radii,
    densities,
    pressures,
    opticalDescriptors: [el.optical],
    camera: { position: [0.9, 0.7, 1.8], target: [0, 0, 0], up: [0, 1, 0], fovYDeg: 42, near: 0.05, far: 30 },
    metadata: { sourceApp: `elements-lab:${symbol}`, engine: 'dirac-ks-helmholtz-eos' },
  });

  return Object.freeze({
    manifest: ELEMENTS_LAB_MANIFEST,
    element: el,
    dirac,
    eos,
    rgbOptics,
    spectrum,
    unifiedMatRowBytes: UNIFIED_MAT_ROW_BYTES,
    matRowFloat32,
    materialFields,
    eskLawSource,
    operatorBindings: Object.freeze({
      adaptiveRepSamplingFactory: createAdaptiveRepSamplingOperator,
    }),
    viewFrame,
    viewValidation: validateViewFrameDescriptor(viewFrame),
  });
}

export function createElementsLabApp() {
  return Object.freeze({
    manifest: ELEMENTS_LAB_MANIFEST,
    listElements: () => Object.values(ELEMENTS_MICROPHYSICS_DB),
    evaluateEos: evaluateHelmholtzEos,
    evaluateDirac1s: evaluateDirac1sRelativisticShift,
    buildReport: buildElementLabReport,
  });
}

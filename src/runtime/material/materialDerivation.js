import {
  SPH_DISPERSED_MEDIUM_OPTICAL_MORPHOLOGY_MODEL_LABELS,
  ULG_SPH_DISPERSED_MEDIUM_OPTICAL_CLOSURE_PROPERTY_SCHEMA,
  createMaterialClosureArtifact,
  hashPayload
} from '../../../ulg-gpu-abi/src/index.js';
import { atomicMassKg, electronConfiguration, symbolForZ, valenceElectronCount, zForSymbol } from '../electronicStructure/periodicTable.js';
import { isAmbientMetalForZ } from '../electronicStructure/periodicBulkDftWebGpu.js';
import { BOHR_TO_M } from '../electronicStructure/uniformElectronGas.js';
import { allElementMolecularEnergy } from '../electronicStructure/allElementMolecularSolver.js';
import { atomizationEnergyHa, rhf, uhf } from '../electronicStructure/molecularHartreeFock.js';
import { anchorDerivedMaterialProperties } from './referenceBankAnchoring.js';
import { idealGasHeatCapacity } from '../electronicStructure/molecularThermochemistry.js';
import molecularVibrationsBank from '../../../data/material-properties/molecular-vibrations.json' with { type: 'json' };
import {
  PHYSICAL_CONSTANTS,
  idealGasDensityKgPerM3
} from '../materials/referenceMaterials.js';
import {
  deriveElementProperties,
  elementMaterialClosure,
  group17HalogenOpticalClosure
} from './elementClosures.js';
import { latentHeatOfFusionJPerKg } from './phaseTransitions.js';
import {
  SPHERE_OPTICAL_EFFICIENCY_MODEL,
  waterVisibleSphereOpticalInputs
} from './opticalClosure.js';
import { atomicNumberDensity, debyeHeatCapacityJPerKgK, debyeTemperatureFromSoundSpeed, gasMixtureThermal } from './statisticalMechanics.js';
import {
  PROPERTY_DERIVATION_STATUS as DS,
  assertNoUnprovenancedMaterialProperties,
  materialDerivationSummary,
  propertyProvenanceEntry,
  requireFirstPrinciplesMaterialProperties,
  withPropertyProvenance
} from './propertyProvenance.js';

const A = 1.8897259886;
const AVOGADRO = 6.02214076e23;
const R = 8.314462618;
const HARTREE_EV = 27.211386245988;
const HARTREE_J = 4.3597447222071e-18;
const OPEN_TOP_K = 1e6;
const STANDARD_TEMPERATURE_K = 273.15;
const BASIS_MAX_Z = 18;

export const H2O_DISPERSED_MEDIUM_OPTICAL_MODEL_SOURCE =
  'reference-index-runtime-radius-sphere-optics';
// Compatibility name used by reaction-discovery cache identities. The value
// now identifies the physical sphere model rather than the removed Q=2 path.
export const H2O_DISPERSED_MEDIUM_OPTICAL_FALLBACK_SOURCE =
  H2O_DISPERSED_MEDIUM_OPTICAL_MODEL_SOURCE;

const H2O_DISPERSED_MEDIUM_OPTICAL_BLOCKERS = Object.freeze([
  'h2o-condensate-size-distribution-not-produced',
  'h2o-visible-complex-index-spectrum-not-reference-anchored',
  'compact-carrier-optics-resolution-dependence-not-validated',
  'sphere-efficiency-regime-transition-not-scientifically-validated'
]);

// This constructor is shared by the explicit reference fixture and the live
// reference-anchored H2O closure. It publishes material response only; the
// producer combines it with the radius derived from conserved condensed mass.
export function createH2oDispersedMediumOpticalClosure({
  condensedDensityKgPerM3
} = {}) {
  const density = Number(condensedDensityKgPerM3);
  if (!Number.isFinite(density) || !(density > 0)) {
    throw new RangeError(
      'H2O dispersed-medium optical closure requires positive condensed density'
    );
  }
  const sphereInputs = waterVisibleSphereOpticalInputs();
  return Object.freeze({
    schema: ULG_SPH_DISPERSED_MEDIUM_OPTICAL_CLOSURE_PROPERTY_SCHEMA,
    morphologyModel:
      SPH_DISPERSED_MEDIUM_OPTICAL_MORPHOLOGY_MODEL_LABELS
        .singleCompactSphereComplexIndex,
    condensedDensityKgPerM3: density,
    relativeRefractiveIndexN: sphereInputs.relativeRefractiveIndexN,
    relativeExtinctionCoefficientK:
      sphereInputs.relativeExtinctionCoefficientK,
    largeSizeRayAsymmetryFactorG:
      sphereInputs.largeSizeRayAsymmetryFactorG,
    referenceWavelengthM: sphereInputs.referenceWavelengthM,
    provenance: Object.freeze({
      status: DS.REFERENCE_FALLBACK,
      source: H2O_DISPERSED_MEDIUM_OPTICAL_MODEL_SOURCE,
      accuracy:
        'physical-sphere-efficiency-model-unvalidated-and-resolution-dependent',
      method:
        `derive compact-sphere radius from conserved condensed mass and density, then evaluate ${SPHERE_OPTICAL_EFFICIENCY_MODEL} from relative visible refractive index, lossless-dielectric k, and reference wavelength`,
      opticalInputs: sphereInputs.provenance,
      densitySource: Object.freeze({
        status: DS.REFERENCE_FALLBACK,
        source: 'h2o-reference-liquid-density',
        method: 'declared liquid-water density copied without optical interpretation'
      }),
      blockers: H2O_DISPERSED_MEDIUM_OPTICAL_BLOCKERS
    }),
    scientificValidation: false
  });
}

export function h2oDispersedMediumOpticalPropertyProvenanceEntries({
  densitySource,
  densityMethod,
  densityInputs = []
} = {}) {
  if (typeof densitySource !== 'string' || densitySource.length === 0) {
    throw new TypeError('H2O dispersed-medium density provenance requires a source');
  }
  if (typeof densityMethod !== 'string' || densityMethod.length === 0) {
    throw new TypeError('H2O dispersed-medium density provenance requires a method');
  }
  return [
    propertyProvenanceEntry({
      paths: [
        'dispersedMediumOpticalClosure.schema',
        'dispersedMediumOpticalClosure.scientificValidation'
      ],
      status: DS.EXACT_CONSTANT,
      source: 'ulg-gpu-abi-contract',
      method: 'typed dispersed-medium optical property schema with an explicit false validation claim'
    }),
    propertyProvenanceEntry({
      paths: ['dispersedMediumOpticalClosure.condensedDensityKgPerM3'],
      status: DS.REFERENCE_FALLBACK,
      source: densitySource,
      method: densityMethod,
      inputs: densityInputs,
      blockers: ['h2o-condensed-phase-md-or-dft-eos-not-produced']
    }),
    propertyProvenanceEntry({
      paths: [
        'dispersedMediumOpticalClosure.morphologyModel',
        'dispersedMediumOpticalClosure.relativeRefractiveIndexN',
        'dispersedMediumOpticalClosure.relativeExtinctionCoefficientK',
        'dispersedMediumOpticalClosure.largeSizeRayAsymmetryFactorG',
        'dispersedMediumOpticalClosure.referenceWavelengthM',
        'dispersedMediumOpticalClosure.provenance'
      ],
      status: DS.REFERENCE_FALLBACK,
      source: H2O_DISPERSED_MEDIUM_OPTICAL_MODEL_SOURCE,
      accuracy:
        'physical-sphere-efficiency-model-unvalidated-and-resolution-dependent',
      method:
        `runtime conserved-mass radius plus relative visible refractive index feed ${SPHERE_OPTICAL_EFFICIENCY_MODEL}; the lossless k=0 approximation avoids treating render-scaled absorption as quantitative optical data`,
      inputs: [
        'already-conserved-condensed-mass',
        'h2o-reference-liquid-density',
        'hale-querry-1973-liquid-water-visible-index-550nm-lossless-approximation'
      ],
      blockers: H2O_DISPERSED_MEDIUM_OPTICAL_BLOCKERS
    })
  ];
}

function withH2oDispersedMediumOpticalClosure(properties) {
  const liquidDensityKgPerM3 = properties.phases?.find(
    (phase) => phase?.name === 'liquid'
  )?.densityKgPerM3;
  return {
    ...properties,
    dispersedMediumOpticalClosure: createH2oDispersedMediumOpticalClosure({
      condensedDensityKgPerM3: liquidDensityKgPerM3
    }),
    propertyProvenance: {
      ...(properties.propertyProvenance || {}),
      entries: [
        ...(properties.propertyProvenance?.entries || []),
        ...h2oDispersedMediumOpticalPropertyProvenanceEntries({
          densitySource: 'material-property-reference-bank',
          densityMethod:
            'reference-bank liquid-water density copied into the dispersed-condensate closure',
          densityInputs: ['h2o:liquid:densityKgPerM3']
        })
      ],
      notes: [
        ...(properties.propertyProvenance?.notes || []),
        'Dispersed H2O optics are explicitly unvalidated and resolution-dependent; no droplet radius or size distribution is invented.'
      ]
    }
  };
}

const MOLECULAR_FREE_VOLUME = 2.0;
const INTERMOLECULAR_COHESION_FRACTION = 0.07;
const ELEMENTAL_COHESION_FRACTION = 0.35;
const BULK_FROM_COHESION_DENSITY = 0.8;
const MOLECULAR_LINDEMANN_RATIO = 0.14;

const MATERIAL_SPECS = Object.freeze({
  h2: { formula: 'H2', phaseModel: 'ideal-gas' },
  o2: { formula: 'O2', phaseModel: 'ideal-gas' },
  n2: { formula: 'N2', phaseModel: 'ideal-gas' },
  co2: { formula: 'CO2', phaseModel: 'ideal-gas' },
  ar: { formula: 'Ar', phaseModel: 'ideal-gas' },
  h2o: { formula: 'H2O', phaseModel: 'molecular-condensed' },
  air: {
    phaseModel: 'ideal-gas-mixture',
    components: [
      { formula: 'N2', moleFraction: 0.7808 },
      { formula: 'O2', moleFraction: 0.2095 },
      { formula: 'Ar', moleFraction: 0.0093 },
      { formula: 'CO2', moleFraction: 0.0004 }
    ]
  }
});

const ELEMENTAL_MOLECULAR_REFERENCE_SPECS = Object.freeze({
  H: { formula: 'H2', phaseModel: 'ideal-gas' },
  N: { formula: 'N2', phaseModel: 'ideal-gas' },
  O: { formula: 'O2', phaseModel: 'ideal-gas' },
  F: { formula: 'F2', phaseModel: 'ideal-gas' },
  Cl: { formula: 'Cl2', phaseModel: 'ideal-gas' },
  Br: { formula: 'Br2', phaseModel: 'molecular-condensed' },
  I: { formula: 'I2', phaseModel: 'molecular-condensed' }
});

export function elementalMolecularMaterialSpec(symbol) {
  const normalized = typeof symbol === 'string'
    ? symbol[0].toUpperCase() + symbol.slice(1).toLowerCase()
    : '';
  const spec = ELEMENTAL_MOLECULAR_REFERENCE_SPECS[normalized];
  return spec ? {
    ...spec,
    elementSymbol: normalized,
    elementalMolecularReference: true,
    source: 'ambient-elemental-molecular-reference-state'
  } : null;
}

function addCounts(target, source, multiplier = 1) {
  for (const [Z, count] of Object.entries(source)) {
    target[Z] = (target[Z] || 0) + count * multiplier;
  }
  return target;
}

export function parseChemicalFormula(formula) {
  if (typeof formula !== 'string' || formula.length === 0) throw new TypeError('formula must be a non-empty string');
  let i = 0;
  const parseNumber = () => {
    let digits = '';
    while (i < formula.length && /[0-9]/.test(formula[i])) digits += formula[i++];
    return digits ? Number(digits) : 1;
  };
  const parseGroup = () => {
    const counts = {};
    while (i < formula.length) {
      const ch = formula[i];
      if (ch === ')') { i += 1; break; }
      if (ch === '(') {
        i += 1;
        const inner = parseGroup();
        addCounts(counts, inner, parseNumber());
        continue;
      }
      if (!/[A-Z]/.test(ch)) throw new Error(`invalid formula '${formula}' at '${ch}'`);
      let symbol = formula[i++];
      if (i < formula.length && /[a-z]/.test(formula[i])) symbol += formula[i++];
      const Z = zForSymbol(symbol);
      if (Z == null) throw new Error(`unknown element symbol '${symbol}' in formula '${formula}'`);
      counts[Z] = (counts[Z] || 0) + parseNumber();
    }
    return counts;
  };
  const out = parseGroup();
  if (i !== formula.length) throw new Error(`could not parse formula '${formula}'`);
  return out;
}

export function canonicalFormula(atomCounts) {
  return Object.entries(atomCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([Z, count]) => `${symbolForZ(Number(Z))}${count === 1 ? '' : count}`)
    .join('');
}

export function formulaMolarMassKgPerMol(atomCounts) {
  return Object.entries(atomCounts)
    .reduce((sum, [Z, count]) => sum + Number(count) * atomicMassKg(Number(Z)) * AVOGADRO, 0);
}

function atomCount(atomCounts) {
  return Object.values(atomCounts).reduce((sum, count) => sum + count, 0);
}

function expandedAtoms(atomCounts) {
  const atoms = [];
  for (const [Z, count] of Object.entries(atomCounts).sort(([a], [b]) => Number(b) - Number(a))) {
    for (let i = 0; i < count; i += 1) atoms.push(Number(Z));
  }
  return atoms;
}

function direction(i, n) {
  if (n === 1) return [0, 0, 1];
  const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  return [Math.sin(phi) * Math.cos(theta), Math.sin(phi) * Math.sin(theta), Math.cos(phi)];
}

export function formulaUnitGeometry(atomCounts) {
  const atoms = expandedAtoms(atomCounts);
  if (atoms.length === 0) return [];
  if (atoms.length === 1) return [{ Z: atoms[0], position: [0, 0, 0] }];
  if (atoms.length === 2) {
    const r = 1.15 * A;
    return [
      { Z: atoms[0], position: [0, 0, -0.5 * r] },
      { Z: atoms[1], position: [0, 0, 0.5 * r] }
    ];
  }
  // Central atom = highest covalent bonding capacity min(v, 8-v) from the
  // valence electron count (C:4 > N:3 > O:2 > H/F:1). The previous
  // "first Z > 1 after a descending sort" put O at the center of CO2, and
  // the optimizer dissociated the molecule from that topology.
  const bondingCapacity = (Z) => {
    const v = valenceElectronCount(Z);
    return Math.min(v, Math.max(1, 8 - v));
  };
  let centralIndex = 0;
  for (let i = 1; i < atoms.length; i += 1) {
    if (bondingCapacity(atoms[i]) > bondingCapacity(atoms[centralIndex])) centralIndex = i;
  }
  const central = atoms.splice(centralIndex, 1)[0];
  const out = [{ Z: central, position: [0, 0, 0] }];
  const shellRadius = 1.0 * A;
  atoms.forEach((Z, i) => {
    const d = direction(i, atoms.length);
    out.push({ Z, position: d.map((x) => x * shellRadius) });
  });
  return out;
}

const MAX_SYNC_STO3G_BASIS_FUNCTIONS = 24;

function sto3gBasisCountForZ(Z) {
  const z = Number(Z);
  if (z <= 2) return 1;
  if (z <= 10) return 5;
  return 9;
}

function allInMolecularBasis(atomCounts) {
  let basisCount = 0;
  for (const [zRaw, count] of Object.entries(atomCounts || {})) {
    const z = Number(zRaw);
    if (!(z <= BASIS_MAX_Z)) return false;
    basisCount += sto3gBasisCountForZ(z) * Math.max(0, Number(count) || 0);
  }
  return basisCount > 0 && basisCount <= MAX_SYNC_STO3G_BASIS_FUNCTIONS;
}

function homoLumoColor(geometry) {
  if (!Array.isArray(geometry) || geometry.length === 0) return null;
  let basisCount = 0;
  for (const a of geometry) {
    if (!(Number(a?.Z) <= BASIS_MAX_Z)) return null;
    basisCount += sto3gBasisCountForZ(a.Z);
  }
  if (basisCount > MAX_SYNC_STO3G_BASIS_FUNCTIONS) return null;
  try {
    const res = rhf(geometry);
    const eps = res.orbitalEnergies;
    if (eps && res.nOcc > 0 && res.nOcc < eps.length) {
      const gapEv = (eps[res.nOcc] - eps[res.nOcc - 1]) * HARTREE_EV;
      if (!(gapEv > 0)) return { color: [0.55, 0.55, 0.58], gapEv };
      const lambdaNm = 1239.841984 / gapEv;
      if (lambdaNm < 380) return { color: [0.93, 0.95, 0.97], gapEv };
      if (lambdaNm > 780) return { color: [0.30, 0.28, 0.32], gapEv };
      const t = (lambdaNm - 380) / 400;
      return { color: [Math.max(0.08, 1 - 0.9 * (1 - t)), Math.max(0.08, 1 - 0.55 * Math.sin(Math.PI * t)), Math.max(0.08, 1 - 0.9 * t)], gapEv };
    }
  } catch {
    // Heavy/open-shell formulas use the atomic-density optical proxy below.
  }
  return null;
}

// Lowest vertical electronic excitation of the free molecule from ΔSCF:
// E(lowest triplet) − E(ground singlet), both at the ground geometry. The
// Koopmans HOMO–LUMO gap overshoots badly (F2: 22 eV vs the observed ~4 eV
// band) because it drops electron–hole relaxation; the ΔSCF total-energy
// difference keeps it and lands in the right class (F2: 5.2 eV). This sets
// the centre of the gas visible-absorption band in the optical closure.
// Even-electron molecules only — open-shell ground states have no cheap
// spin-flip proxy, so they return null and stay optically unclosed.
const gasVerticalExcitationCache = new Map();

function gasVerticalExcitationEv(atomCounts, geometry) {
  // Single atoms have no molecular electronic band in this model (noble gases
  // are correctly colourless), and the breathing-mode scan would be meaningless.
  if (!allInMolecularBasis(atomCounts) || !Array.isArray(geometry) || geometry.length < 2) return null;
  const cacheKey = canonicalFormula(atomCounts);
  if (gasVerticalExcitationCache.has(cacheKey)) return gasVerticalExcitationCache.get(cacheKey);
  const excitation = computeGasVerticalExcitationEv(atomCounts, geometry);
  gasVerticalExcitationCache.set(cacheKey, excitation);
  return excitation;
}

function computeGasVerticalExcitationEv(atomCounts, geometry) {
  const electrons = Object.entries(atomCounts)
    .reduce((sum, [Z, count]) => sum + Number(Z) * Number(count), 0);
  if (!Number.isFinite(electrons) || electrons < 2 || electrons % 2 !== 0) return null;
  try {
    // "Vertical" means at the ground-state equilibrium geometry — the template
    // geometry's fixed 1.15 Å diatomic bond compresses F2 by 0.26 Å and inflates
    // the triplet gap from ~5 eV to ~17 eV. Banked harmonic-minimum geometries
    // are already optimized; otherwise relax the breathing mode (uniform scale s
    // on all positions), which is exact for diatomics.
    const banked = MOLECULAR_VIBRATIONS_BY_FORMULA.get(canonicalFormula(atomCounts));
    let groundGeometry = banked
      ? banked.optimizedAtoms.map((a) => ({ Z: a.Z, position: [...a.positionBohr] }))
      : null;
    let singlet = null;
    if (!groundGeometry) {
      const scaled = (s) => geometry.map((a) => ({ Z: a.Z, position: a.position.map((x) => x * s) }));
      let best = null;
      for (let s = 0.9; s <= 1.6001; s += 0.1) {
        let result = null;
        try {
          result = uhf(scaled(s), { multiplicity: 1 });
        } catch {
          continue;
        }
        if (result?.scfConverged && (!best || result.totalEnergyHa < best.energyHa)) {
          best = { s, energyHa: result.totalEnergyHa, result };
        }
      }
      if (!best) return null;
      for (const s of [best.s - 0.05, best.s + 0.05]) {
        try {
          const result = uhf(scaled(s), { multiplicity: 1 });
          if (result?.scfConverged && result.totalEnergyHa < best.energyHa) {
            best = { s, energyHa: result.totalEnergyHa, result };
          }
        } catch {
          // keep the coarse-scan minimum
        }
      }
      groundGeometry = scaled(best.s);
      singlet = best.result;
    } else {
      singlet = uhf(groundGeometry, { multiplicity: 1 });
    }
    const triplet = uhf(groundGeometry, { multiplicity: 3 });
    if (!singlet?.scfConverged || !triplet?.scfConverged) return null;
    const excitationEv = (triplet.totalEnergyHa - singlet.totalEnergyHa) * HARTREE_EV;
    return excitationEv > 0 ? excitationEv : null;
  } catch {
    return null;
  }
}

function formulaAtomicVolumes(atomCounts, options) {
  let volumePerFormulaM3 = 0;
  let weightedBulkPa = 0;
  let weightedConductionElectrons = 0;
  let totalAtoms = 0;
  const entries = Object.entries(atomCounts);
  const isHomonuclear = entries.length === 1;
  let homonuclearElement = null;
  const elementDetails = [];
  for (const [ZRaw, count] of entries) {
    const Z = Number(ZRaw);
    const c = Number(count);
    const element = deriveElementProperties(Z, options);
    const density = element.densityKgPerM3 ?? 0;
    const atomicVolume = density > 0 ? atomicMassKg(Z) / density : atomicMassKg(Z) / 1;
    volumePerFormulaM3 += c * atomicVolume;
    weightedBulkPa += c * atomicVolume * (element.bulkModulusPa ?? 1e5);
    weightedConductionElectrons += c * (element.conductionElectronDensityPerM3 ?? 0) * atomicVolume;
    if (isHomonuclear) homonuclearElement = element;
    elementDetails.push({ Z, count: c, element });
    totalAtoms += c;
  }
  // Restrict elemental London-vdW condensate closure strictly to homonuclear nonpolar
  // molecular-vdw species (e.g. H2, N2, O2, F2, Cl2, Br2, I2, S8) so polar / H-bonded
  // heteronuclear compounds (H2O, NH3, HBr, H2SO4, SF6, ...) retain molecular cohesion.
  const isHomonuclearMolecularVdw = Boolean(
    isHomonuclear
    && totalAtoms > 0
    && homonuclearElement?.bondingClass === 'molecular-vdw'
    && (Number(homonuclearElement.cohesiveEnergyEv) || 0) > 0
  );
  const vdwCohesionPerMoleculeJ = isHomonuclearMolecularVdw
    ? Math.max(0, Number(homonuclearElement.cohesiveEnergyEv) || 0) * 1.602176634e-19
    : 0;
  const vdwMeltingPointK = isHomonuclearMolecularVdw && Number(homonuclearElement.meltingPointK) > 0
    ? Number(homonuclearElement.meltingPointK)
    : null;
  const vdwBoilingPointK = isHomonuclearMolecularVdw && Number(homonuclearElement.boilingPointK) > 0
    ? Number(homonuclearElement.boilingPointK)
    : null;
  const vdwOuterPBindingEv = isHomonuclearMolecularVdw
    && Number.isFinite(homonuclearElement.outerPOrbitalEnergyEv)
    && homonuclearElement.outerPOrbitalEnergyEv < 0
    ? Math.abs(homonuclearElement.outerPOrbitalEnergyEv)
    : null;
  const vdwOuterPSpinOrbitEv = isHomonuclearMolecularVdw
    && Number.isFinite(homonuclearElement.outerPSpinOrbitSplittingEv)
    && homonuclearElement.outerPSpinOrbitSplittingEv > 0
    ? Number(homonuclearElement.outerPSpinOrbitSplittingEv)
    : 0;
  const vdwValenceElectrons = isHomonuclearMolecularVdw
    ? (Number(homonuclearElement.valenceElectrons) || 0)
    : 0;

  // First-principles ionic crystal detection strictly from quantum-shell metallicity & octet balance
  // (zero element-Z or compound-name tables!):
  //   - Cations: electropositive ambient metals (`isAmbientMetalForZ`, excluding p^3/p^4 metalloids As/Sb/Te/P/S/Se)
  //   - Anions: nonmetallic elements (`!isAmbientMetalForZ`, excluding closed-shell noble gases)
  //   - Excludes discrete coordinatively saturated volatile covalent molecules (e.g. TiCl4, UF6, OsO4 where zPlus >= 4 & lig/cat >= 4)
  //   - Handles monatomic salts (NaCl, MgO, Al2O3, FeS), protonated hydroxides (NaOH), peroxides/azides (Na2O2, NaN3),
  //     and polyatomic oxyanions (KNO3, MgSO4, CaCO3) using exact cation outer-shell valence bounds & thermochemical cluster radii!
  const shellInfoForZ = (Z) => {
    const cfg = electronConfiguration(Z);
    const maxN = cfg.reduce((m, s) => Math.max(m, s.n), 0);
    const dAtMaxN = cfg.find((s) => s.n === maxN && s.l === 2) || null;
    const sOcc = dAtMaxN ? 0 : (cfg.find((s) => s.n === maxN && s.l === 0)?.occupancy || 0);
    const pOcc = dAtMaxN ? 0 : (cfg.find((s) => s.n === maxN && s.l === 1)?.occupancy || 0);
    const dOcc = (dAtMaxN || cfg.find((s) => s.n === maxN - 1 && s.l === 2))?.occupancy || 0;
    const fOcc = cfg.find((s) => s.n === maxN - 2 && s.l === 3)?.occupancy || 0;
    const isClosedShell = ((maxN === 1 && sOcc === 2) || pOcc === 6) && !dAtMaxN;
    const is1sHydrogen = maxN === 1 && sOcc === 1 && pOcc === 0 && dOcc === 0;
    const isMetal = isAmbientMetalForZ(Z);
    const isMetalloidPBlock = !dAtMaxN && pOcc >= 3 && maxN <= 5;
    let maxCatValence;
    if (fOcc > 0 && fOcc < 14) {
      // Lanthanides (4f: up to +4 e.g. CeO2) & Actinides (5f: up to +6 e.g. UO2/UF6/PuO2)
      maxCatValence = maxN >= 7
        ? Math.max(3, Math.min(6, sOcc + dOcc + Math.min(4, fOcc)))
        : Math.max(3, Math.min(4, sOcc + dOcc + Math.min(2, fOcc)));
    } else if (dOcc > 0 && dOcc < 10) {
      maxCatValence = Math.max(2, Math.min(6, sOcc + dOcc));
    } else if (dOcc === 10 && pOcc === 0) {
      // Closed d^10 coinage & Zn-group metals readily form +2 cations (CuO, CuCl2, ZnO)
      maxCatValence = 2;
    } else {
      maxCatValence = Math.max(1, Math.min(4, sOcc + pOcc));
    }
    return { maxN, sOcc, pOcc, dOcc, fOcc, isClosedShell, is1sHydrogen, isMetal, isMetalloidPBlock, maxCatValence };
  };
  const ionicCations = [];
  const ionicAnions = [];
  let hasClosedShellOrCovalentInterloper = false;
  for (const d of elementDetails) {
    const sh = shellInfoForZ(d.Z);
    if (sh.isClosedShell) {
      hasClosedShellOrCovalentInterloper = true;
    } else if (sh.isMetal && !sh.isMetalloidPBlock) {
      ionicCations.push({ ...d, sh });
    } else if (!sh.isMetal) {
      ionicAnions.push({ ...d, sh });
    } else {
      hasClosedShellOrCovalentInterloper = true;
    }
  }
  let isIonicCrystal = Boolean(
    !isHomonuclear
    && !hasClosedShellOrCovalentInterloper
    && ionicCations.length >= 1
    && ionicAnions.length >= 1
    && (ionicCations.length + ionicAnions.length === elementDetails.length)
  );
  let ionicSolid = null;
  if (isIonicCrystal) {
    // Detect transition-metal oxoanion salts (e.g. KMnO4, K2CrO4) where an electropositive s-block metal
    // pairs with an open-d metal + O: promote the open-d metal into the polyatomic oxoanion unit!
    let effCations = ionicCations;
    let effAnions = ionicAnions;
    const hasOpenDMetal = ionicCations.some((c) => c.sh.dOcc > 0 && c.sh.dOcc < 10);
    const hasMainSBlockCat = ionicCations.some((c) => c.sh.dOcc === 0 && c.sh.pOcc === 0 && c.sh.fOcc === 0);
    const hasChalcogenOnly = ionicAnions.every((a) => a.sh.pOcc === 4);
    const totalChalcCount = ionicAnions.reduce((s, a) => s + a.count, 0);
    if (ionicCations.length >= 2 && hasOpenDMetal && hasMainSBlockCat && hasChalcogenOnly && totalChalcCount >= 3) {
      const sCats = ionicCations.filter((c) => c.sh.dOcc === 0 && c.sh.pOcc === 0 && c.sh.fOcc === 0);
      const dCenters = ionicCations.filter((c) => c.sh.dOcc > 0 && c.sh.dOcc < 10);
      if (sCats.length > 0 && dCenters.length > 0 && sCats.length + dCenters.length === ionicCations.length) {
        effCations = sCats;
        effAnions = [...ionicAnions, ...dCenters];
      }
    }

    let nCat = 0;
    let rCatSum = 0;
    let vCat = 0;
    let maxCatChargeSum = 0;
    for (const d of effCations) {
      const el = d.element;
      // Cation ionic radius derived from atomic DFT core boundary (empty-core r_c or contracted d-core)
      const rBohr = Number.isFinite(el?.emptyCoreRadiusBohr) && el.emptyCoreRadiusBohr > 0
        ? (el.emptyCoreRadiusBohr * 0.92)
        : ((Number(el?.equilibriumWignerSeitzRadiusBohr) || 2.6) * 0.58);
      const rM = Math.max(0.45e-10, rBohr * BOHR_TO_M);
      nCat += d.count;
      rCatSum += d.count * rM;
      vCat += d.count * (4 * Math.PI / 3) * (rM ** 3);
      maxCatChargeSum += d.count * d.sh.maxCatValence;
    }
    const maxCatAvgValence = maxCatChargeSum / Math.max(1, nCat);
    const heavyAnions = effAnions.filter((d) => !d.sh.is1sHydrogen);
    const hasHeavyAnion = heavyAnions.length > 0;
    const hCount = effAnions.reduce((sum, d) => (d.sh.is1sHydrogen ? sum + d.count : sum), 0);

    // Polyatomic oxyanions (NO3^-, SO4^2-, CO3^2-, SiO3^2-, SiO4^4-, BO3^3-, PO4^3-, MnO4^-, ClO4^-) require
    // chalcogen ligands with O/central >= 1.75 (rejects neutral metal carbonyls Fe(CO)5/Ni(CO)4 where O/C = 1.0
    // and organic alkoxides/acetates) and WITHOUT mixed oxohalide halogen co-ligands (rejects CrO2Cl2, VOCl3).
    const chalcogenAnions = heavyAnions.filter((d) => !d.sh.isMetal && d.sh.pOcc === 4);
    const halogenAnions = heavyAnions.filter((d) => !d.sh.isMetal && d.sh.pOcc === 5);
    const chalcCount = chalcogenAnions.reduce((s, d) => s + d.count, 0);
    const halCount = halogenAnions.reduce((s, d) => s + d.count, 0);
    const polyCentralCandidates = heavyAnions.filter((d) => d.sh.isMetal || d.sh.pOcc !== 4);
    const polyCentralCount = polyCentralCandidates.reduce((s, d) => s + d.count, 0);
    // Reject mixed oxohalides (CrO2Cl2, VOCl3), impossible period-2 fluorine oxyanions (MnO3F, ReO3F, OsO3F2),
    // and coordinatively saturated high-valent open-d trioxohalides (ReO3Cl, MnO3Cl, TcO3F) from ionic oxyanions,
    // while preserving true halates/perhalates (KClO3, KClO4, KBrO3, KIO3, Fe(ClO4)3)!
    const hasPeriod2Halogen = halogenAnions.some((d) => d.sh.maxN <= 2);
    const openDValenceCap = effCations.every((c) => c.sh.dOcc > 0 && c.sh.dOcc < 10)
      ? effCations.reduce((s, c) => s + c.count * (c.sh.sOcc + c.sh.dOcc), 0)
      : 0;
    const isHighValentTransitionOxohalide = openDValenceCap > 0
      && ((chalcCount + halCount) / Math.max(1, nCat)) >= 4
      && (2 * chalcCount + halCount) <= openDValenceCap;
    const isOxohalide = chalcCount > 0 && halCount > 0 && (
      chalcCount < 3 * halCount
      || hasPeriod2Halogen
      || isHighValentTransitionOxohalide
    );
    const isPolyatomicOxyanion = heavyAnions.length >= 2
      && chalcCount > 0
      && !isOxohalide
      && (polyCentralCount === 0 || chalcCount >= 1.75 * polyCentralCount);

    // Covalent-network p^1/p^2 nonmetals (B, C, Si, Ge) NEVER form monatomic Kapustinskii anions
    // (C^4-, Si^4-, B^5-) — they only enter Kapustinskii as the central atom of a true polyatomic oxyanion
    // (CO3^2-, SiO4^4-, BO3^3-) without excess covalent C-H/B-H bonds (excludes carbides Mg2C/Al4C3/Fe3C,
    // silicides Mg2Si, organometallics Hg(CH3)2/Al(CH3)3, borohydrides NaBH4, and carbonyls Fe(CO)5)!
    const hasCovalentLowPAnion = heavyAnions.some((d) => !d.sh.isMetal && d.sh.pOcc <= 2);
    const hasExcessHydrogenOverChalcogen = hasHeavyAnion && hCount > chalcCount;
    if (hasCovalentLowPAnion && (!isPolyatomicOxyanion || hasExcessHydrogenOverChalcogen)) {
      isIonicCrystal = false;
    }

    let nAnRaw = 0;
    let totalAnionCharge = 0;
    let rAnSum = 0;
    let vAnion = 0;
    for (const d of effAnions) {
      // Only treat H+ as volume-less protonation of chalcogens (OH^-, HCO3^-, HSO4^-) when hCount <= chalcCount;
      // otherwise retain H covalent volume!
      if (d.sh.is1sHydrogen && hasHeavyAnion && hCount <= chalcCount) continue;
      const qAn = d.sh.is1sHydrogen ? (hasHeavyAnion ? 0 : 1) : (d.sh.isMetal ? 0 : Math.max(1, 6 - d.sh.pOcc));
      const wsBohr = Number(d.element?.equilibriumWignerSeitzRadiusBohr) || 2.4;
      const rBohr = d.sh.is1sHydrogen
        ? (hasHeavyAnion ? Math.max(1.8, wsBohr * 0.85) : Math.max(2.1, wsBohr * 1.15))
        : (wsBohr * 1.05);
      const rM = Math.max(0.95e-10, rBohr * BOHR_TO_M);
      if (!d.sh.is1sHydrogen || !hasHeavyAnion) nAnRaw += d.count;
      totalAnionCharge += d.count * qAn;
      if (!d.sh.is1sHydrogen || !hasHeavyAnion) rAnSum += d.count * rM;
      vAnion += d.count * (4 * Math.PI / 3) * (rM ** 3);
    }
    // Protonated oxyanions (e.g. NaOH, Ca(OH)2): each H+ neutralizes 1 unit of O^2- charge -> OH^-
    const rawNetAnionCharge = Math.max(1, totalAnionCharge - (hasHeavyAnion ? hCount : 0));
    const rawZPlus = rawNetAnionCharge / Math.max(1, nCat);

    // Exclude discrete coordinatively saturated volatile molecular halides/oxides/oxohalides
    // (TiCl4, UF6, OsO4, RuO4, Mn2O7, Re2O7, CrO3, SnCl4, CrO2Cl2, VOCl3), while preserving Group-2 azides
    // (BaN6 -> maxCatValence=2), refractory polymeric tetrafluorides (UF4, ZrF4), and 4d/5d frameworks (WO3, MoO3)!
    const hasHighValenceCation = maxCatAvgValence >= 4
      || effCations.some((c) => (c.sh.dOcc > 0 && c.sh.dOcc < 10) || (c.sh.fOcc > 0 && c.sh.fOcc < 14));
    const isPolymericTetrafluoride = heavyAnions.length === 1
      && heavyAnions[0].sh.pOcc === 5
      && heavyAnions[0].sh.maxN === 2
      && Math.abs((nAnRaw / Math.max(1, nCat)) - 4) < 1e-6;
    const isTriatomicPnictideCandidate = heavyAnions.length === 1
      && heavyAnions[0].sh.pOcc === 3
      && (nAnRaw % 3 === 0)
      && rawZPlus > maxCatAvgValence + 0.05;
    const isHighValentMolecularOxide = !isPolyatomicOxyanion
      && chalcCount > 0
      && halCount === 0
      && (rawZPlus >= 6.5 || (rawZPlus >= 5.5 && effCations.every((c) => c.sh.maxN <= 4)));
    if (
      isHighValentMolecularOxide
      || (!isPolyatomicOxyanion && !isPolymericTetrafluoride && !isTriatomicPnictideCandidate
        && (nAnRaw / Math.max(1, nCat)) >= 4 && rawZPlus >= 3.95 && hasHighValenceCation)
    ) {
      isIonicCrystal = false;
    }

    const isAnionCluster = isIonicCrystal && !isPolyatomicOxyanion && rawZPlus > maxCatAvgValence + 0.05 && nAnRaw >= 2;

    if (isIonicCrystal) {
      const rPlus = rCatSum / Math.max(1, nCat);
      let nAn = nAnRaw;
      let zPlus;
      let zMinus;
      let rMinus;
      if (isPolyatomicOxyanion) {
        // Polyatomic oxyanion unit (NO3^-, SO4^2-, CO3^2-, SiO4^4-, BO3^3-, PO4^3-, MnO4^-):
        // derive formal anion charge from central-atom shell & enforce EXACT electroneutrality nCat*zPlus === nAn*zMinus!
        const central = polyCentralCandidates[0] || heavyAnions.reduce((a, b) => (a.count <= b.count ? a : b));
        const nPolyAn = Math.max(1, central.count);
        nAn = nPolyAn;
        let qPolyNominal;
        if (central.sh.isMetal) {
          // Transition-metal oxoanion (e.g. MnO4^- -> 1, CrO4^2- -> 2): charge balances s-block counter-cations
          qPolyNominal = Math.max(1, Math.min(3, (maxCatAvgValence * nCat) / nPolyAn));
        } else if (central.sh.pOcc === 5) {
          qPolyNominal = 1; // ClO4^- / ClO3^-
        } else if (central.sh.pOcc === 4) {
          qPolyNominal = 2; // SO4^2-, SO3^2-
        } else if (central.sh.pOcc === 2) {
          // Orthosilicates (SiO4^4-: O/Si >= 3.5 -> 4-) vs carbonates/metasilicates (CO3^2-, SiO3^2- -> 2-)
          qPolyNominal = (chalcCount / nPolyAn >= 3.5) ? 4 : 2;
        } else if (central.sh.pOcc === 1) {
          // Orthoborates (BO3^3-: O/B >= 2.75 -> 3-) vs metaborates (BO2^- -> 1-)
          qPolyNominal = (chalcCount / nPolyAn >= 2.75) ? 3 : 1;
        } else if (central.sh.pOcc === 3) {
          // NO3^- (n=2, 1-) vs orthophosphate PO4^3- (O/P >= 3.5 -> 3- before hCount subtraction) vs metaphosphate PO3^- (1-)
          qPolyNominal = central.sh.maxN <= 2 ? 1 : ((chalcCount / nPolyAn >= 3.5) ? 3 : 1);
        } else {
          qPolyNominal = 2;
        }
        const netPolyCharge = Math.max(nAn, qPolyNominal * nAn - hCount);
        const zPlusFromPoly = netPolyCharge / Math.max(1, nCat);
        zPlus = Math.max(1, Math.min(maxCatAvgValence, zPlusFromPoly));
        zMinus = (zPlus * nCat) / Math.max(1, nAn);
        const vPerPoly = (vAnion / nPolyAn) * 0.72;
        rMinus = Math.max(1.55e-10, Math.cbrt((3 * vPerPoly) / (4 * Math.PI)));
      } else if (isAnionCluster) {
        // Homonuclear poly-anion cluster: pnictogen triatomic azides (N3^-) cluster in triples;
        // peroxides/superoxides (O2^2-, O2^-) cluster in pairs. Enforce EXACT electroneutrality nCat*zPlus === nAn*zMinus!
        const isTriatomicPnictide = heavyAnions.length === 1 && heavyAnions[0].sh.pOcc === 3 && (nAnRaw % 3 === 0);
        const nCluster = isTriatomicPnictide
          ? Math.max(1, Math.trunc(nAnRaw / 3))
          : Math.max(1, Math.floor(nAnRaw / 2));
        nAn = nCluster;
        const maxClusterCharge = isTriatomicPnictide ? 1 : 2;
        zPlus = Math.max(1, Math.min(maxCatAvgValence, (maxClusterCharge * nAn) / Math.max(1, nCat)));
        zMinus = (zPlus * nCat) / Math.max(1, nAn);
        const vPerCluster = (vAnion / nCluster) * 0.78;
        rMinus = Math.max(1.45e-10, Math.cbrt((3 * vPerCluster) / (4 * Math.PI)));
      } else {
        zPlus = Math.max(1, Math.min(maxCatAvgValence, rawZPlus));
        zMinus = (zPlus * nCat) / Math.max(1, nAn);
        const rBase = rAnSum / Math.max(1, nAn);
        // For protonated non-chalcogen polyatomic anions (e.g. amides NH2^-), include retained H covalent volume in rMinus
        rMinus = hasExcessHydrogenOverChalcogen
          ? Math.max(rBase, Math.cbrt((3 * (vAnion / Math.max(1, nAn))) / (4 * Math.PI)))
          : rBase;
      }
      const d0 = rPlus + rMinus;
      const nu = nCat + nAn;
      // Rocksalt B1 cell (2 d0^3) for 1:1 binary ionic solids; exact cubic C1 Fluorite/Antifluorite
      // cell (a = 4 d0 / sqrt(3) => V = a^3 / 4 = 16 / (3 sqrt(3)) d0^3) for 1:2 / 2:1 binary ionic
      // solids (CaF2, UO2, SnO2, Na2O, K2O, Li2O); close-packed anion lattice (eta = 0.74) with
      // Pauling radius-ratio interstitial packing for higher-stoichiometry & polyatomic crystals!
      const isSimpleBinary11 = nCat === 1 && nAn === 1 && !isPolyatomicOxyanion && !isAnionCluster;
      const isSimpleBinary12 = ((nCat === 2 && nAn === 1) || (nCat === 1 && nAn === 2))
        && !isPolyatomicOxyanion && !isAnionCluster;
      const vClosePackedAnion = vAnion / 0.74;
      const paulingVoidFit = Math.max(0, Math.min(1, 1.0 - Math.max(0, (rPlus / Math.max(1e-12, rMinus)) - 0.30) / 0.32));
      const vVoidCapacity = 0.26 * paulingVoidFit * vClosePackedAnion;
      const vFormulaM3 = isSimpleBinary11
        ? (2.0 * (d0 ** 3))
        : (isSimpleBinary12
          ? ((16.0 / (3.0 * Math.sqrt(3))) * (d0 ** 3))
          : (vClosePackedAnion + Math.max(0, vCat - vVoidCapacity) / 0.74));
      // Exact Kapustinskii (1956) Madelung + Born-Mayer electrostatic lattice energy (J/mol)
      const uLatJPerMol = (1.202e-4 * nu * zPlus * zMinus / d0) * (1.0 - 3.45e-11 / d0);
      const uLatJPerFormula = uLatJPerMol / AVOGADRO;
      // Fajans polarization covalency factor (smooth & unbounded: small high-charge cation + large soft anion, e.g. AlI3)
      const fajanPol = (zPlus * (rMinus / 1.4e-10)) / (2.2 * (rPlus / 0.6e-10) + 1.5);
      const ionicFrac = Math.max(0.10, 1.0 / (1.0 + Math.pow(Math.max(0, fajanPol - 0.30) / 0.52, 2.2)));
      // Born-Lande compressibility K = (n_B - 1) * U_lat / (9 V_mol) scaled by Fajans ionicity
      const nBorn = Math.max(5.5, Math.min(11.5, d0 / 3.45e-11 - 1.0));
      const bulkModulusPa = Math.max(1e8, (((nBorn - 1.0) * uLatJPerFormula) / (9.0 * vFormulaM3)) * ionicFrac);
      // Sublinear Madelung-Lindemann ionic melting scale matching 1:1 halides (~800-1050 K),
      // polyatomic nitrates/sulfates (~550-1400 K), and 2:2 oxides (~2800-3100 K)
      const uPerIonK = uLatJPerMol / (nu * R);
      const meltingPointK = Math.max(250, Math.min(3450, 0.086 * Math.pow(uPerIonK, 0.86) * ionicFrac));
      const boilingPointK = Math.min(4800, meltingPointK * 1.58);
      // Molecular/ion-pair vaporization enthalpy obeys ionic Trouton's rule (~95.6 J/(mol K) * T_b,
      // matching NaCl 170 kJ/mol, KBr 155 kJ/mol, NaOH 175 kJ/mol — NOT dissociative free-ion lattice energy!)
      const ionicVapJPerFormula = (95.6 * boilingPointK) / AVOGADRO;
      ionicSolid = {
        volumePerFormulaM3: vFormulaM3,
        bulkModulusPa,
        cohesionJPerFormula: ionicVapJPerFormula,
        latticeEnergyJPerMol: uLatJPerMol,
        meltingPointK,
        boilingPointK,
        interionicDistanceM: d0
      };
    }
  }

  // Compute atomic-DFT London van-der-Waals dispersion energy for heteronuclear molecular fallback
  // (used only when both RHF and all-element tight-binding fail to close a bound molecular minimum),
  // avoiding unphysical multi-atom elemental diamond/metal bulk-modulus * V_formula blowups!
  let alphaMolBohr3 = 0;
  let vdwVolBohr3 = 0;
  let homoBindEvSum = 0;
  let hasNonmetalSpecies = false;
  for (const d of elementDetails) {
    const el = d.element;
    if (!isAmbientMetalForZ(d.Z)) hasNonmetalSpecies = true;
    alphaMolBohr3 += d.count * Math.max(1.5, Number(el?.polarizabilityBohr3) || 12.0);
    const rVdw = Math.max(2.0, Number(el?.vdwRadiusBohr) || 3.2);
    vdwVolBohr3 += d.count * (rVdw ** 3);
    const outerEv = [el?.outerPOrbitalEnergyEv, el?.outerDOrbitalEnergyEv, el?.outerSOrbitalEnergyEv]
      .filter((v) => Number.isFinite(v) && v < 0)
      .reduce((m, v) => Math.max(m, v), -8.0);
    homoBindEvSum += d.count * Math.max(3.5, Math.min(22.0, Math.abs(outerEv)));
  }
  const iEffHa = (homoBindEvSum / Math.max(1, totalAtoms)) / HARTREE_EV;
  const rVdwMolBohr = Math.cbrt(Math.max(8.0, vdwVolBohr3));
  // Exact Lennard-Jones 6-12 minimum at r_eq = 2^(1/6) * (2 R_vdw): Pauli repulsion cancels 1/2
  // of C_6/r_eq^6 and (2^(1/6))^6 = 2 (factor 1/4 total); covalent bonding reduces free-atom
  // polarizability by ~0.78 -> alpha_bound^2 = 0.61 * alpha_free^2. Scales with molecular surface N^(2/3).
  const alphaBoundBohr3 = 0.78 * alphaMolBohr3;
  const rEqMolBohr = Math.pow(2, 1 / 6) * 2.0 * rVdwMolBohr;
  const molecularLondonDispersionJ = hasNonmetalSpecies && totalAtoms >= 2
    ? Math.max(
      1e-22,
      3.0 * 0.75 * iEffHa * ((alphaBoundBohr3 ** 2) / (rEqMolBohr ** 6))
        * Math.pow(totalAtoms, 2 / 3) * HARTREE_J
    )
    : null;

  return {
    volumePerFormulaM3,
    bulkPa: volumePerFormulaM3 > 0 ? weightedBulkPa / volumePerFormulaM3 : 1e5,
    conductionElectronDensityPerM3: volumePerFormulaM3 > 0 ? weightedConductionElectrons / volumePerFormulaM3 : null,
    totalAtoms,
    isHomonuclearMolecularVdw,
    vdwCohesionPerMoleculeJ,
    vdwMeltingPointK,
    vdwBoilingPointK,
    vdwOuterPBindingEv,
    vdwOuterPSpinOrbitEv,
    vdwValenceElectrons,
    molecularLondonDispersionJ,
    isIonicCrystal,
    ionicSolid
  };
}

function molecularCohesionJPerFormula(atomCounts, geometry, elementVolumes, options = {}) {
  // For nonpolar homonuclear molecular-vdW solids/liquids (H2, N2, O2, F2, Cl2, Br2, I2, S8),
  // intermolecular cohesion is governed directly by atomic-DFT London dispersion rather than a
  // fixed fraction of the intramolecular covalent bond energy.
  if (
    elementVolumes?.isHomonuclearMolecularVdw
    && (elementVolumes.vdwCohesionPerMoleculeJ || 0) > 0
  ) {
    return {
      value: elementVolumes.vdwCohesionPerMoleculeJ,
      source: 'atomic-dft-london-vdw-dispersion-cohesion',
      atomizationEnergyHa: null
    };
  }
  if (allInMolecularBasis(atomCounts)) {
    try {
      const atomization = atomizationEnergyHa(geometry, { moleculeOptions: options.moleculeOptions || {} });
      if (atomization.atomizationEnergyHa > 0) {
        return {
          value: atomization.atomizationEnergyHa * HARTREE_J * INTERMOLECULAR_COHESION_FRACTION,
          source: 'molecular-hartree-fock-atomization-energy',
          atomizationEnergyHa: atomization.atomizationEnergyHa
        };
      }
    } catch {
      // Use the atomic cold-curve fallback below for formulas the molecular solver cannot close.
    }
  }
  try {
    const molecular = allElementMolecularEnergy(geometry, options.allElementMolecularOptions || {});
    const atomizationHa = molecular.atomicReferenceEnergyHa - molecular.totalEnergyHa;
    if (atomizationHa > 0) {
      return {
        value: atomizationHa * HARTREE_J * INTERMOLECULAR_COHESION_FRACTION,
        source: 'all-element-atomic-kohn-sham-tight-binding-atomization-energy',
        atomizationEnergyHa: atomizationHa
      };
    }
  } catch {
    // Keep the material closure resolvable for exotic formulas; provenance records the fallback.
  }
  if (elementVolumes?.molecularLondonDispersionJ > 0) {
    return {
      value: elementVolumes.molecularLondonDispersionJ,
      source: 'atomic-dft-molecular-london-dispersion',
      atomizationEnergyHa: null
    };
  }
  const value = Math.max(1e-22, elementVolumes.bulkPa * elementVolumes.volumePerFormulaM3 * ELEMENTAL_COHESION_FRACTION);
  return {
    value,
    source: 'atomic-dft-derived-elemental-cohesion-density',
    atomizationEnergyHa: null
  };
}

// Offline-derived harmonic vibrational frequencies (RHF/STO-3G optimized
// geometry + numerical Hessian, scripts/material-properties/
// generate-molecular-vibrations.mjs). Only records whose derivation closed on
// a bound harmonic minimum are trusted; everything else keeps equipartition,
// which is the exact ambient physics for species whose modes are frozen.
const MOLECULAR_VIBRATIONS_BY_FORMULA = new Map(
  (molecularVibrationsBank?.records || [])
    .filter((record) => record?.status === 'harmonic-minimum-closed'
      && Array.isArray(record.vibrationsCm1)
      && Array.isArray(record.optimizedAtoms)
      // Physical harmonic modes stay below ~4400 cm^-1 (H2 stretch); refuse
      // stale banks carrying collapsed-geometry pseudo-modes.
      && record.vibrationsCm1.every((nu) => nu > 50 && nu < 8000))
    .map((record) => [record.key, record])
);

function gasHeatCapacityForFormula(atomCounts, geometry, temperatureK, molarMassKgPerMol) {
  const banked = MOLECULAR_VIBRATIONS_BY_FORMULA.get(canonicalFormula(atomCounts));
  if (banked) {
    const bankedAtoms = banked.optimizedAtoms.map((a) => ({ Z: a.Z, position: [...a.positionBohr] }));
    const cp = idealGasHeatCapacity(bankedAtoms, banked.vibrationsCm1, temperatureK);
    // Rigid-rotor part (translation + rotation + R), no vibrations: the
    // exact base for a temperature-dependent gas energy segment where the
    // Einstein terms add on top (thermoState subdivides on these fields).
    const rigidRotorCpJPerMolK = (1.5 + (cp.linear ? 1 : 1.5) + 1) * R;
    return {
      cpJPerKgK: cp.cpJPerMolK / molarMassKgPerMol,
      rigidRotorCpJPerKgK: rigidRotorCpJPerMolK / molarMassKgPerMol,
      linear: cp.linear,
      model: 'molecular-rrho-harmonic-vibrations-banked',
      method: banked.method,
      vibrationsCm1: [...banked.vibrationsCm1]
    };
  }
  if (allInMolecularBasis(atomCounts)) {
    try {
      const cp = idealGasHeatCapacity(geometry, [], temperatureK).cpJPerMolK;
      return { cpJPerKgK: cp / molarMassKgPerMol, model: 'molecular-equipartition', vibrationsCm1: null };
    } catch {
      // Fall through to equipartition.
    }
  }
  const n = atomCount(atomCounts);
  const rotational = n <= 1 ? 0 : (n === 2 ? 1 : 1.5);
  const cvMolar = (1.5 + rotational) * R;
  return { cpJPerKgK: (cvMolar + R) / molarMassKgPerMol, model: 'atom-count-equipartition', vibrationsCm1: null };
}

export function deriveFormulaMaterialProperties({
  key = null,
  formula = null,
  atomCounts = null,
  geometry = null,
  phaseModel = 'molecular-condensed',
  options = {}
} = {}) {
  const counts = atomCounts || parseChemicalFormula(formula);
  const resolvedFormula = formula || canonicalFormula(counts);
  const molarMassKgPerMol = formulaMolarMassKgPerMol(counts);
  const atomsPerFormula = atomCount(counts);
  const geom = geometry || formulaUnitGeometry(counts);

  if (phaseModel === 'ideal-gas') {
    const gasHeat = gasHeatCapacityForFormula(counts, geom, STANDARD_TEMPERATURE_K, molarMassKgPerMol);
    const gasCp = gasHeat.cpJPerKgK;
    const gasDensity = idealGasDensityKgPerM3({
      pressurePa: PHYSICAL_CONSTANTS.standardAtmospherePa,
      temperatureK: STANDARD_TEMPERATURE_K,
      molarMassKgPerMol
    });
    // The live ΔSCF scan is seconds of Hartree-Fock per formula — far too slow
    // for the demo build path, where reaction discovery derives many candidate
    // products. Runtime band values come from reference-bank anchoring
    // (referenceBankAnchoring.js); pass options.deriveGasElectronicExcitation
    // to run the pure ΔSCF derivation here (tests, offline bank extension).
    let gasExcitationEv = options?.deriveGasElectronicExcitation
      ? gasVerticalExcitationEv(counts, geom)
      : null;
    let nobleGasAtomicExcitation = false;
    if (gasExcitationEv == null && atomsPerFormula === 1) {
      const singleKey = Object.keys(counts)[0];
      const numericZ = Number(singleKey);
      const singleZ = Number.isInteger(numericZ) && numericZ >= 1 && numericZ <= 118
        ? numericZ
        : (singleKey ? zForSymbol(singleKey) : null);
      if (singleZ != null) {
        const elProps = deriveElementProperties(singleZ, options);
        const firstExc = Number(elProps?.vdwGasProperties?.firstExcitationEv);
        if (elProps?.bondingClass === 'noble-gas-vdw' && Number.isFinite(firstExc) && firstExc > 0) {
          gasExcitationEv = firstExc;
          nobleGasAtomicExcitation = true;
        }
      }
    }
    return withPropertyProvenance({
      molarMassKgPerMol,
      atomsPerFormula,
      formula: resolvedFormula,
      idealGas: true,
      heatCapacityModel: { gas: gasHeat.model },
      gasVibrationsCm1: gasHeat.vibrationsCm1,
      gasElectronicExcitationEv: gasExcitationEv,
      gasElectronicBandFwhmEv: null,
      gasElectronicOscillatorStrength: null,
      phases: [{
        name: 'gas',
        cpJPerKgK: gasCp,
        gasVibrationsCm1: gasHeat.vibrationsCm1,
        gasRigidRotorCpJPerKgK: gasHeat.rigidRotorCpJPerKgK ?? null,
        densityKgPerM3: gasDensity,
        temperatureRange: [0, OPEN_TOP_K],
        bulkModulusPa: null,
        shearModulusPa: 0
      }],
      transitions: []
    }, {
      entries: [
        propertyProvenanceEntry({
          paths: ['molarMassKgPerMol', 'atomsPerFormula'],
          status: DS.EXACT_CONSTANT,
          source: 'periodic-table-atomic-masses',
          method: 'formula molar mass and atom count from parsed chemical formula',
          inputs: [resolvedFormula]
        }),
        propertyProvenanceEntry({
          paths: ['idealGas', 'phases.gas.cpJPerKgK', 'phases.gas.densityKgPerM3', 'phases.gas.temperatureRange', 'phases.gas.shearModulusPa'],
          status: DS.PHYSICAL_LAW,
          source: 'molecular-statistical-mechanics+ideal-gas-law',
          method: gasHeat.vibrationsCm1
            ? 'rigid-rotor plus banked harmonic-vibration Einstein heat capacity plus rho=pM/RT'
            : 'rigid-rotor/equipartition heat capacity plus rho=pM/RT'
        }),
        propertyProvenanceEntry({
          paths: ['gasElectronicExcitationEv', 'gasElectronicBandFwhmEv', 'gasElectronicOscillatorStrength'],
          status: nobleGasAtomicExcitation ? DS.DERIVED_FROM_LOWER_LEVEL : DS.PHYSICAL_LAW,
          source: nobleGasAtomicExcitation
            ? 'relativistic-atomic-dft-noble-gas-excitation'
            : 'delta-scf-uhf-vertical-triplet-excitation',
          method: nobleGasAtomicExcitation
            ? 'closed-shell noble-gas first electronic excitation from relativistic PBE-KH atomic HOMO binding energy'
            : 'UHF total-energy difference E(triplet)-E(singlet) at the breathing-mode-relaxed ground geometry; null unless derivation requested (reference-bank anchoring supplies runtime band values)'
        })
      ],
      notes: [`${key || resolvedFormula} gas closure is derived from formula mass and molecular statistical mechanics.`]
    });
  }

  const elementVolumes = formulaAtomicVolumes(counts, options);
  const ionic = elementVolumes.isIonicCrystal ? elementVolumes.ionicSolid : null;
  // Homonuclear molecular-vdW constituent atomic volumes from deriveElementProperties already
  // carry condensed Bader van-der-Waals intermolecular packing; ionic crystals use atomic-DFT
  // ionic radii (charge-transfer contraction) instead of neutral-molecule 2x free volume!
  const freeVolumeScale = elementVolumes.isHomonuclearMolecularVdw ? 1.0 : MOLECULAR_FREE_VOLUME;
  const volumePerFormulaM3 = ionic
    ? ionic.volumePerFormulaM3
    : (elementVolumes.volumePerFormulaM3 * freeVolumeScale);
  const densityKgPerM3 = molarMassKgPerMol / (AVOGADRO * volumePerFormulaM3);
  const cohesion = ionic
    ? {
        value: ionic.cohesionJPerFormula,
        source: 'kapustinskii-born-lande-atomic-dft-ionic-lattice',
        atomizationEnergyHa: null
      }
    : molecularCohesionJPerFormula(counts, geom, elementVolumes, options);
  const usedVdwDispersionCohesion = cohesion.source === 'atomic-dft-london-vdw-dispersion-cohesion';
  const cohesiveEnergyDensity = cohesion.value / volumePerFormulaM3;
  const bulkModulusPa = ionic
    ? ionic.bulkModulusPa
    : Math.max(1e6, cohesiveEnergyDensity * BULK_FROM_COHESION_DENSITY);
  const shearModulusPa = bulkModulusPa * (ionic ? 0.44 : 0.35);
  const numberDensity = atomicNumberDensity({ densityKgPerM3, molarMassKgPerMol, atomsPerFormula });
  const soundSpeedMPerS = Math.sqrt(bulkModulusPa / densityKgPerM3);
  const debyeTemperatureK = debyeTemperatureFromSoundSpeed({ soundSpeedMPerS, numberDensityPerM3: numberDensity });
  const cpSolid = debyeHeatCapacityJPerKgK(STANDARD_TEMPERATURE_K, { debyeTemperatureK, molarMassKgPerMol, atomsPerFormula });
  const highTemperatureCp = (3 * R * atomsPerFormula) / molarMassKgPerMol;
  const spacingM = (volumePerFormulaM3 / Math.max(1, atomsPerFormula)) ** (1 / 3);
  const massPerFormulaKg = molarMassKgPerMol / AVOGADRO;
  const lindemannMeltK = Math.max(1, (MOLECULAR_LINDEMANN_RATIO ** 2 / 3) * spacingM * spacingM * massPerFormulaKg * 1.380649e-23 * debyeTemperatureK * debyeTemperatureK / (1.054571817e-34 ** 2));
  const meltingPointK = ionic
    ? ionic.meltingPointK
    : (usedVdwDispersionCohesion && elementVolumes.vdwMeltingPointK > 0
      ? Math.max(1, elementVolumes.vdwMeltingPointK)
      : lindemannMeltK);
  const latentFusion = latentHeatOfFusionJPerKg({
    meltingPointK,
    molarMassKgPerMol,
    entropyOfFusionJPerMolK: R * Math.sqrt(atomsPerFormula)
  });
  const latentVaporizationJPerKg = Math.max(cohesion.value * AVOGADRO / molarMassKgPerMol, latentFusion * 2);
  const entropyVaporization = usedVdwDispersionCohesion
    ? 88.0
    : R * (10 + Math.sqrt(atomsPerFormula));
  const troutonBoilingK = Math.max(
    meltingPointK * 1.15,
    (latentVaporizationJPerKg * molarMassKgPerMol) / entropyVaporization
  );
  const boilingPointK = ionic
    ? ionic.boilingPointK
    : (usedVdwDispersionCohesion
      && Number.isFinite(elementVolumes.vdwBoilingPointK)
      && elementVolumes.vdwBoilingPointK > meltingPointK
      ? elementVolumes.vdwBoilingPointK
      : troutonBoilingK);
  const condensedGasHeat = gasHeatCapacityForFormula(counts, geom, boilingPointK, molarMassKgPerMol);
  const gasCp = condensedGasHeat.cpJPerKgK;
  const gasDensity = idealGasDensityKgPerM3({
    pressurePa: PHYSICAL_CONSTANTS.standardAtmospherePa,
    temperatureK: boilingPointK,
    molarMassKgPerMol
  });
  let diatomicPiSigmaColor = null;
  if (
    elementVolumes.isHomonuclearMolecularVdw
    && elementVolumes.totalAtoms === 2
    && elementVolumes.vdwValenceElectrons === 7
    && elementVolumes.vdwOuterPBindingEv > 0
  ) {
    // Dogfood ULG's single-source-of-truth Group-17 π* -> σ* + spin-orbit continuum closure.
    const halOpt = group17HalogenOpticalClosure({
      outerPBindingEv: elementVolumes.vdwOuterPBindingEv,
      spinOrbitSplittingEv: elementVolumes.vdwOuterPSpinOrbitEv
    });
    diatomicPiSigmaColor = { color: halOpt.srgb, gapEv: halOpt.electronicGapEv };
  }
  const color = diatomicPiSigmaColor || homoLumoColor(geom) || {
    color: elementVolumes.conductionElectronDensityPerM3 > 0 ? [0.74, 0.74, 0.76] : [0.9, 0.92, 0.94],
    gapEv: null
  };

  return withPropertyProvenance({
    molarMassKgPerMol,
    atomsPerFormula,
    formula: resolvedFormula,
    compound: true,
    derivation: `generic-formula-material: ${cohesion.source}; atomic-volume packing; Debye/Lindemann phase model`,
    intrinsicColorSrgb: color.color,
    electronicGapEv: color.gapEv,
    phases: [
      { name: 'solid', cpJPerKgK: cpSolid, densityKgPerM3, temperatureRange: [0, meltingPointK], debyeTemperatureK, bulkModulusPa, shearModulusPa },
      { name: 'liquid', cpJPerKgK: highTemperatureCp * (1 + MOLECULAR_LINDEMANN_RATIO), densityKgPerM3: densityKgPerM3 * (1 - 3 * MOLECULAR_LINDEMANN_RATIO * MOLECULAR_LINDEMANN_RATIO), temperatureRange: [meltingPointK, boilingPointK], bulkModulusPa: bulkModulusPa * 0.75, shearModulusPa: 0 },
      {
        name: 'gas',
        cpJPerKgK: gasCp,
        gasVibrationsCm1: condensedGasHeat.vibrationsCm1,
        gasRigidRotorCpJPerKgK: condensedGasHeat.rigidRotorCpJPerKgK ?? null,
        densityKgPerM3: gasDensity,
        temperatureRange: [boilingPointK, OPEN_TOP_K],
        bulkModulusPa: null,
        shearModulusPa: 0
      }
    ],
    transitions: [
      { from: 'solid', to: 'liquid', temperatureK: meltingPointK, latentHeatJPerKg: latentFusion },
      { from: 'liquid', to: 'gas', temperatureK: boilingPointK, latentHeatJPerKg: latentVaporizationJPerKg }
    ],
    closureBacked: true,
    validation: { eosValidation: false, thermalValidation: false, opticalValidation: false, scientificValidation: false }
  }, {
    entries: [
      propertyProvenanceEntry({
        paths: ['molarMassKgPerMol', 'atomsPerFormula'],
        status: DS.EXACT_CONSTANT,
        source: 'periodic-table-atomic-masses',
        method: 'formula molar mass and atom count from parsed chemical formula',
        inputs: [resolvedFormula]
      }),
      propertyProvenanceEntry({
        paths: [
          ...(diatomicPiSigmaColor ? [] : ['intrinsicColorSrgb', ...(color.gapEv != null ? ['electronicGapEv'] : [])]),
          'phases.*.cpJPerKgK',
          'phases.*.densityKgPerM3',
          'phases.solid.debyeTemperatureK',
          'phases.solid.bulkModulusPa',
          'phases.solid.shearModulusPa',
          'phases.liquid.bulkModulusPa',
          'phases.*.temperatureRange',
          'transitions.*.temperatureK',
          'transitions.*.latentHeatJPerKg'
        ],
        status: DS.LOWER_LEVEL_SIMULATION,
        source: 'generic-formula-electronic-structure+atomic-dft+statistical-mechanics',
        method: 'formula geometry/electronic energy or atomic DFT cohesion -> condensed EOS -> Debye/Lindemann phase model'
      }),
      ...(diatomicPiSigmaColor ? [
        propertyProvenanceEntry({
          paths: ['intrinsicColorSrgb', 'electronicGapEv'],
          status: DS.DERIVED_FROM_LOWER_LEVEL,
          source: 'group17-pi-star-sigma-star+spin-orbit+cie-spectral',
          method: 'relativistic PBE-KH+SO outer p-shell binding & <p_z|xi L.S|p_+> spin-orbit 2x2 secular closure -> Group-17 π*->σ* Gaussian + σ->σ* continuum -> CIE spectralResponseToSrgb'
        })
      ] : []),
      propertyProvenanceEntry({
        paths: ['phases.liquid.shearModulusPa', 'phases.gas.shearModulusPa'],
        status: DS.PHYSICAL_LAW,
        source: 'continuum-mechanics',
        method: 'fluid phases have no static shear modulus'
      })
    ],
    notes: [`${key || resolvedFormula} closure uses the generic formula pipeline; validation remains evidence-only.`]
  });
}

function deriveMixtureProperties({ key, components }) {
  let molarMassKgPerMol = 0;
  let cvMolar = 0;
  const provenanceInputs = [];
  for (const component of components) {
    const atomCounts = parseChemicalFormula(component.formula);
    const molarMass = formulaMolarMassKgPerMol(atomCounts);
    const geometry = formulaUnitGeometry(atomCounts);
    const cp = gasHeatCapacityForFormula(atomCounts, geometry, STANDARD_TEMPERATURE_K, molarMass).cpJPerKgK;
    const cv = cp * molarMass - R;
    molarMassKgPerMol += component.moleFraction * molarMass;
    cvMolar += component.moleFraction * cv;
    provenanceInputs.push(`${component.formula}:${component.moleFraction}`);
  }
  if (!(molarMassKgPerMol > 0)) {
    const air = gasMixtureThermal();
    molarMassKgPerMol = air.molarMassKgPerMol;
    cvMolar = air.cvJPerKgK * air.molarMassKgPerMol;
  }
  const densityKgPerM3 = idealGasDensityKgPerM3({
    pressurePa: PHYSICAL_CONSTANTS.standardAtmospherePa,
    temperatureK: STANDARD_TEMPERATURE_K,
    molarMassKgPerMol
  });
  return withPropertyProvenance({
    molarMassKgPerMol,
    idealGas: true,
    mixture: true,
    heatCapacityModel: { gas: 'component-statistical-mechanics' },
    // cpJPerKgK is isobaric for every phase; the mixture's Cv is explicit.
    phases: [{ name: 'gas', cpJPerKgK: (cvMolar + R) / molarMassKgPerMol, cvJPerKgK: cvMolar / molarMassKgPerMol,
      densityKgPerM3, temperatureRange: [0, OPEN_TOP_K], bulkModulusPa: null, shearModulusPa: 0 }],
    transitions: []
  }, {
    entries: [
      propertyProvenanceEntry({
        paths: ['molarMassKgPerMol'],
        status: DS.EXACT_CONSTANT,
        source: 'declared-gas-mixture-composition',
        method: 'mole-fraction-weighted formula molar mass',
        inputs: provenanceInputs
      }),
      propertyProvenanceEntry({
        paths: ['idealGas', 'phases.gas.cpJPerKgK', 'phases.gas.densityKgPerM3', 'phases.gas.temperatureRange', 'phases.gas.shearModulusPa'],
        status: DS.PHYSICAL_LAW,
        source: 'component-statistical-mechanics+ideal-gas-law',
        method: 'component ideal-gas heat capacities mixed by mole fraction plus rho=pM/RT'
      })
    ],
    notes: [`${key} is a declared ideal-gas mixture; composition is an input condition, not a material-property fallback.`]
  });
}

export function resolveMaterialSpec(materialKey, overrides = {}) {
  if (overrides[materialKey]) return overrides[materialKey];
  const trimmed = typeof materialKey === 'string' ? materialKey.trim() : '';
  if (!trimmed) throw new Error(`Cannot resolve material spec for '${materialKey}'`);
  const lower = trimmed.toLowerCase();
  if (MATERIAL_SPECS[lower]) return MATERIAL_SPECS[lower];
  // Genuine 2-uppercase diatomic formulas (`CO`, `HF`, `NO`, `CS`, `NI`) are molecules, never Cobalt/Hafnium/Nobelium/Cesium!
  const isTwoUpper = trimmed.length === 2
    && /^[A-Z]{2}$/.test(trimmed)
    && zForSymbol(trimmed[0]) != null
    && zForSymbol(trimmed[1]) != null;
  if (!isTwoUpper) {
    const symbol = trimmed[0].toUpperCase() + trimmed.slice(1).toLowerCase();
    const molecularElementSpec = elementalMolecularMaterialSpec(symbol);
    if (molecularElementSpec) return molecularElementSpec;
    if (zForSymbol(symbol) != null) return { formula: symbol, phaseModel: 'element' };
  }
  if (/^(?=.*[A-Z])[A-Z(][A-Za-z0-9()]*$/.test(trimmed)) return { formula: trimmed, phaseModel: 'molecular-condensed' };
  if (/^(?=.*[a-z])[a-z(][a-z0-9()]*$/.test(trimmed)) {
    const normalized = trimmed.replace(/(^|[0-9(])([a-z])/g, (_, p, c) => `${p}${c.toUpperCase()}`);
    return { formula: normalized, phaseModel: 'molecular-condensed' };
  }
  throw new Error(`Cannot resolve material spec for '${materialKey}'`);
}

export function deriveMaterialProperties(materialKey, options = {}) {
  const spec = resolveMaterialSpec(materialKey, options.materialSpecs || {});
  if (spec.phaseModel === 'ideal-gas-mixture') return deriveMixtureProperties({ key: materialKey, components: spec.components });
  if (spec.phaseModel === 'element') {
    const Z = zForSymbol(spec.formula);
    const closure = elementMaterialClosure(Z, options.elementOptions || {});
    if (closure) return closure.properties;
    return deriveFormulaMaterialProperties({ key: materialKey, formula: spec.formula, phaseModel: 'ideal-gas', options: options.elementOptions || {} });
  }
  return deriveFormulaMaterialProperties({
    key: materialKey,
    formula: spec.formula,
    atomCounts: spec.atomCounts,
    geometry: spec.geometry,
    phaseModel: spec.phaseModel,
    options: options.elementOptions || {}
  });
}

// Reference-anchored variant: derive first, then anchor phase boundaries with
// bank reference data (reference-fallback provenance, residuals retained).
// The strict first-principles gate is skipped only when anchoring applied -
// strict callers keep using createDerivedMaterialClosure directly.
export function createReferenceAnchoredMaterialClosure(materialKey, options = {}) {
  const derived = deriveMaterialProperties(materialKey, options);
  const anchoring = anchorDerivedMaterialProperties(derived, materialKey);
  if (!anchoring.anchored) return createDerivedMaterialClosure(materialKey, options);
  const properties = String(materialKey).trim().toLowerCase() === 'h2o'
    ? withH2oDispersedMediumOpticalClosure(anchoring.properties)
    : anchoring.properties;
  assertNoUnprovenancedMaterialProperties(properties);
  const materialDerivation = materialDerivationSummary(properties);
  const validityDomain = options.validityDomain || {
    temperatureK: [0, 6000],
    pressurePa: [1, 1e9],
    composition: properties.formula || 'pure'
  };
  const inputHash = hashPayload({ material: materialKey, spec: resolveMaterialSpec(materialKey, options.materialSpecs || {}), provenance: properties.propertyProvenance });
  const methodHash = hashPayload({ method: 'ulg.reference-anchored-material-derivation.v0', properties });
  const base = createMaterialClosureArtifact({
    closureFamily: 'material',
    closureId: `ulg-reference-anchored-${materialKey}-material-closure`,
    material: materialKey,
    inputRefs: [{ schema: 'ulg.first-principles-material-input.v0', material: materialKey, status: 'produced', inputHash }],
    producer: { service: 'ulg-runtime', commit: null, toolchain: 'generic-derivation+reference-bank-anchoring' },
    validityDomain,
    units: {
      density: 'kg/m^3',
      heatCapacity: 'J/(kg*K)',
      thermalConductivity: 'W/(m*K)',
      specificInternalEnergy: 'J/kg',
      latentHeat: 'J/kg',
      temperature: 'K'
    },
    properties,
    derivatives: true,
    materialDerivation,
    validation: { status: 'reference-bank-anchored-model-unvalidated', evidenceRefs: [] },
    provenance: {
      source: 'generic-first-principles-material-derivation+reference-bank-anchoring',
      inputHash,
      methodHash,
      notes: [
        `Material closure for ${materialKey}; phase boundaries anchored to the reference bank (residuals retained).`,
        `Anchored paths: ${anchoring.anchoredPaths.join(', ')}.`
      ]
    }
  });
  return {
    ...base,
    materialDerivation,
    referenceBankAnchoring: properties.referenceBankAnchoring,
    inputHash,
    methodHash,
    execution: { mode: 'generic-first-principles-material-derivation+reference-bank-anchoring' },
    validity: { temperatureK: validityDomain.temperatureK },
    provenance: { ...base.provenance, inputHash, methodHash }
  };
}

export function createDerivedMaterialClosure(materialKey, options = {}) {
  const properties = deriveMaterialProperties(materialKey, options);
  assertNoUnprovenancedMaterialProperties(properties);
  requireFirstPrinciplesMaterialProperties(properties, {
    material: materialKey,
    context: 'createDerivedMaterialClosure'
  });
  const materialDerivation = materialDerivationSummary(properties);
  const validityDomain = options.validityDomain || {
    temperatureK: [0, 6000],
    pressurePa: [1, 1e9],
    composition: properties.formula || (properties.mixture ? 'declared-mixture' : 'pure')
  };
  const inputHash = hashPayload({ material: materialKey, spec: resolveMaterialSpec(materialKey, options.materialSpecs || {}), provenance: properties.propertyProvenance });
  const methodHash = hashPayload({ method: 'ulg.generic-first-principles-material-derivation.v2', properties });
  const base = createMaterialClosureArtifact({
    closureFamily: 'material',
    closureId: `ulg-derived-${materialKey}-material-closure`,
    material: materialKey,
    inputRefs: [{ schema: 'ulg.first-principles-material-input.v0', material: materialKey, status: 'produced', inputHash }],
    producer: { service: 'ulg-runtime', commit: null, toolchain: 'generic-electronic-statmech-material-derivation' },
    validityDomain,
    units: {
      density: 'kg/m^3',
      heatCapacity: 'J/(kg*K)',
      specificInternalEnergy: 'J/kg',
      latentHeat: 'J/kg',
      temperature: 'K'
    },
    properties,
    derivatives: true,
    materialDerivation,
    validation: { status: 'first-principles-model-unvalidated', evidenceRefs: [] },
    provenance: {
      source: 'generic-first-principles-material-derivation',
      inputHash,
      methodHash,
      notes: [
        `Material closure for ${materialKey}; fullyLowerLevelDerived=${materialDerivation.fullyLowerLevelDerived}.`,
        'Derived values are model evidence, not measured validation.'
      ]
    }
  });
  return {
    ...base,
    materialDerivation,
    inputHash,
    methodHash,
    execution: { mode: 'generic-first-principles-material-derivation' },
    validity: { temperatureK: validityDomain.temperatureK },
    provenance: { ...base.provenance, inputHash, methodHash }
  };
}

export function createDerivedMaterialClosures(materialKeys, options = {}) {
  return Object.fromEntries(materialKeys.map((key) => [key, createDerivedMaterialClosure(key, options)]));
}

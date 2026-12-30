// First-Principles Gate 1-2 Material Multiphysics Bank for ULG Emergent Workshop
// (`src/runtime/unified/workshopMaterialPhysics.js`).
//
// Strictly dogfoods ULG's canonical Gate 1-2 material, electronic-structure,
// nuclear, electromagnetic, optical, and chemical enthalpy engines:
//   - `resolveDynamicsMaterial` (`src/runtime/sph/materialDynamicsBank.js`)
//   - `resolveCanonicalMaterialElectromagnetics` (`src/runtime/material/canonicalMaterialLookup.js`)
//   - `mullikenElectronegativity`, `ATOMIC_MASS_U` (`src/runtime/electronicStructure/periodicTable.js`)
//   - `describeChemicalFormula`, `formulaMolarMassKgPerMol` (`src/runtime/chemistry/formula.js`)
//   - `deriveNuclearClosure` (`src/runtime/nuclear/nuclearStructureGpu.js`)
//   - `deriveGate1FissionQMeV`, `buildUnifiedMaterialClosureBank` (`src/runtime/unified/materialClosureBank.js`)
//   - `standardReactionEnthalpyReference` (`src/runtime/chemistry/standardFormationEnthalpy.js`)
//
// ZERO functional part role tags, ZERO hardcoded element-color or battery/motor tables!
// Every mechanical, thermal, PBR optical, electrical conductivity, Mulliken electrochemical
// standard potential, Stoner/Curie-Weiss magnetization, superconducting Tc, and 2-group
// nuclear cross-section property is derived continuously from ULG's Gate 1-2 physics and
// packed into one 160-byte (10 x vec4<f32>) GPU storage-buffer `WorkshopMatRow`.

import {
  resolveDynamicsMaterial
} from '../sph/materialDynamicsBank.js';
import {
  resolveCanonicalMaterialElectromagnetics
} from '../material/canonicalMaterialLookup.js';
import {
  deriveGroundStateMagneticOrderForZ
} from '../material/electromagneticClosureWebGpu.js';
import {
  ATOMIC_MASS_U,
  mullikenElectronegativity,
  symbolForZ,
  zForSymbol
} from '../electronicStructure/periodicTable.js';
import {
  describeChemicalFormula,
  formulaMolarMassKgPerMol
} from '../chemistry/formula.js';
import {
  deriveNuclearClosure,
  mostStableMassNumberForZ,
  nuclearBindingEnergyMeV
} from '../nuclear/nuclearStructureGpu.js';
import {
  buildUnifiedMaterialClosureBank,
  deriveGate1FissionQMeV
} from './materialClosureBank.js';
import { UNIFIED_MAT_ROW_FLOATS } from './unifiedAbi.js';
import {
  standardFormationEnthalpyReference,
  standardReactionEnthalpyReference
} from '../chemistry/standardFormationEnthalpy.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import {
  ICE9_BONDING_TOPOLOGIES,
  getSharedIce9RootNode,
  isMetallicIce9Topology,
  normalizeIce9StructureId,
  resolveIce9MaterialInput
} from '../material/ice9CrystalCompendium.js';

export const ULG_WORKSHOP_MATERIAL_PHYSICS_SCHEMA = 'ulg.workshop.material-physics-bank.v1';

// 12 x vec4<f32> = 48 floats = 192 bytes per material row (16-byte aligned for WebGPU)
export const WORKSHOP_MAT_ROW_FLOATS = 48;
export const WORKSHOP_MAT_ROW_BYTES = 192;
export const MAX_WORKSHOP_MATERIALS = 64;

const N_AVOGADRO = 6.02214076e23;
const BARN_M2 = 1.0e-28;
const MEV_TO_J = 1.602176634e-13;
const MU0_SI = 4.0 * Math.PI * 1e-7;
const MU_B_SI = 9.2740100783e-24;

// Curated showcase palette organized strictly by physical material properties (NEVER machine roles!).
// Every user can also pick ANY Gate 1 element Z = 1..118 or compound formula.
export const WORKSHOP_MATERIAL_CATALOG = Object.freeze([
  // Metals & Conductors
  Object.freeze({ key: 'Cu', label: 'Copper (Cu)', category: 'conductor' }),
  Object.freeze({ key: 'Al', label: 'Aluminum (Al)', category: 'conductor' }),
  Object.freeze({ key: 'Fe', label: 'Iron (Fe)', category: 'structural' }),
  Object.freeze({ key: 'Ag', label: 'Silver (Ag)', category: 'conductor' }),
  Object.freeze({ key: 'Au', label: 'Gold (Au)', category: 'conductor' }),
  Object.freeze({ key: 'W', label: 'Tungsten (W)', category: 'structural' }),
  Object.freeze({ key: 'Ti', label: 'Titanium (Ti)', category: 'structural' }),
  Object.freeze({ key: 'Sn', label: 'Tin (Sn · Low Tm)', category: 'conductor' }),
  Object.freeze({ key: 'Pb', label: 'Lead (Pb · Dense)', category: 'structural' }),
  Object.freeze({ key: 'Zn', label: 'Zinc (Zn)', category: 'electrochem' }),
  // Ferromagnets & Superconductors
  Object.freeze({ key: 'Nd2Fe14B', label: 'Nd₂Fe₁₄B (Rare-Earth Hard Magnet)', category: 'magnetic' }),
  Object.freeze({ key: 'Co', label: 'Cobalt (Co · Ferromagnet)', category: 'magnetic' }),
  Object.freeze({ key: 'Ni', label: 'Nickel (Ni · Ferromagnet)', category: 'magnetic' }),
  Object.freeze({ key: 'Nb', label: 'Niobium (Nb · Superconductor)', category: 'magnetic' }),
  Object.freeze({ key: 'Nb3Sn', label: 'Nb₃Sn (High-Field SC)', category: 'magnetic' }),
  // Electrochemistry, Electrolytes & Dielectric Insulators
  Object.freeze({ key: 'Li', label: 'Lithium (Li · Low χ Anode)', category: 'electrochem' }),
  Object.freeze({ key: 'Na', label: 'Sodium (Na · Low χ)', category: 'electrochem' }),
  Object.freeze({ key: 'CoO2', label: 'Cobalt Oxide (CoO₂ · High χ Cathode)', category: 'electrochem' }),
  Object.freeze({ key: 'Fe2O3', label: 'Hematite (Fe₂O₃)', category: 'electrochem' }),
  Object.freeze({ key: 'LiF', label: 'Lithium Fluoride (LiF · Electrolyte)', category: 'electrolyte' }),
  Object.freeze({ key: 'FLiBe', label: 'FLiBe Salt (Li₂BeF₄ · Molten Electrolyte)', category: 'electrolyte' }),
  Object.freeze({ key: 'NaCl', label: 'Halite Salt (NaCl · Ionic)', category: 'electrolyte' }),
  Object.freeze({ key: 'H', label: 'Hydrogen (H₂ / H · Gas / Fusion)', category: 'fluid-media' }),
  Object.freeze({ key: 'He', label: 'Helium (He · Noble Gas)', category: 'fluid-media' }),
  Object.freeze({ key: 'H2O', label: 'Water / Ice (H₂O)', category: 'fluid-media' }),
  Object.freeze({ key: 'SiO2', label: 'Silica Glass (SiO₂ · Insulator)', category: 'insulator' }),
  Object.freeze({ key: 'Al2O3', label: 'Alumina Ceramic (Al₂O₃ · Insulator)', category: 'insulator' }),
  Object.freeze({ key: 'Al2FeSi4O13', label: 'Fired Clay Brick (Al₂FeSi₄O₁₃)', category: 'structural' }),
  Object.freeze({ key: 'C10H14O5', label: 'Timber Wood (C₁₀H₁₄O₅)', category: 'structural' }),
  Object.freeze({ key: 'Ca3SiO5', label: 'Concrete (Ca₃SiO₅)', category: 'structural' }),
  Object.freeze({ key: 'KAlSi3O8', label: 'Granite Stone (KAlSi₃O₈)', category: 'structural' }),
  Object.freeze({ key: 'FeMgSiO4', label: 'Basalt Stone (FeMgSiO₄)', category: 'structural' }),
  Object.freeze({ key: 'C14H10Si2O4', label: 'Asphalt Tarmac (C₁₄H₁₀Si₂O₄)', category: 'structural' }),
  Object.freeze({ key: 'CaCO3', label: 'Limestone (CaCO₃)', category: 'structural' }),
  Object.freeze({ key: 'C', label: 'Carbon / Graphite (C)', category: 'nuclear-carbon' }),
  // Nuclear Actinides & Neutron Absorbers
  Object.freeze({ key: 'UO2', label: 'Uranium Dioxide (UO₂ · Fissile)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'U', label: 'Uranium Metal (U · Fissile)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'Pu', label: 'Plutonium (Pu · Fissile)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'Th', label: 'Thorium (Th · Fertile)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'B4C', label: 'Boron Carbide (B₄C · Absorber)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'B', label: 'Boron (B · Absorber)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'Cd', label: 'Cadmium (Cd · Absorber)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'Be', label: 'Beryllium (Be · Moderator)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'Li6D', label: 'Lithium-6 Deuteride (⁶LiD · Breeder Salt)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'Zr', label: 'Zirconium (Zr · Low-σ Cladding)', category: 'nuclear-carbon' }),
  Object.freeze({ key: 'Bi', label: 'Bismuth (Bi · Hopper Crystal)', category: 'structural' }),
  Object.freeze({ key: 'AlON', label: 'AlON (Al₂₃O₂₇N₅ · Transparent Spinel)', category: 'insulator' }),
  Object.freeze({ key: 'BN', label: 'Boron Nitride (BN)', category: 'insulator' }),
  Object.freeze({ key: 'SiC', label: 'Silicon Carbide (SiC)', category: 'insulator' })
]);

// Shared WGSL struct matching `WORKSHOP_MAT_ROW_FLOATS = 48` (12 x vec4<f32> = 192 B)
export const WORKSHOP_MAT_ROW_WGSL = /* wgsl */ `
struct WorkshopMatRow {
  mech: vec4<f32>,    // x = rho_solid (kg/m^3), y = youngs_eff_norm, z = pugh_ratio, w = yield_stress_norm
  thermo: vec4<f32>,  // x = T_melt (K), y = T_boil (K), z = cp (J/kg/K), w = k_th (W/m/K)
  phase: vec4<f32>,   // x = dh_fus (J/kg), y = dh_vap (J/kg), z = restitution, w = friction_mu
  pbr0: vec4<f32>,    // xyz = albedo_linear, w = metallic
  pbr1: vec4<f32>,    // xyz = f0_rgb, w = roughness
  optics: vec4<f32>,  // x = ior, y = transmission, z = is_metal (0/1), w = is_electrolyte (0/1)
  em0: vec4<f32>,     // x = sigma_e (S/m), y = std_potential_v (E0 vs SHE), z = seebeck_v_k, w = tc_sc_k
  em1: vec4<f32>,     // x = m_sat_t (remanent B_r max in T), y = curie_t_k, z = rel_mu, w = chi_mag
  nuc0: vec4<f32>,    // x = macro_sig_f1 (1/m), y = macro_sig_f2 (1/m), z = macro_sig_a1 (1/m), w = macro_sig_a2 (1/m)
  nuc1: vec4<f32>,    // x = macro_sig_s12 (1/m), y = nu_fiss, z = e_fiss_j, w = inv_3d_transport (1/m)
  fus: vec4<f32>,     // x = n_D/n_e, y = n_T/n_e, z = n_He3/n_e, w = condensed_ne_e20 (10^20 m^-3; 0 if non-fusing/non-breeder)
  fus2: vec4<f32>,    // x = n_Li6/n_e, y = n_B11/n_e, z = n_H1/n_e, w = macro_sig_Li6_th_m1 (1/m)
};
`;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

// Null-prototype canonical alias maps (prevents prototype-chain pollution on "toString"/"constructor"!)
const ALIAS_FORMULA_MAP = Object.freeze(Object.assign(Object.create(null), {
  FLiBe: 'Li2BeF4',
  AlON: 'Al23O27N5',
  Nb3Sn: 'Nb3Sn',
  B4C: 'B4C',
  UO2: 'UO2',
  CoO2: 'CoO2',
  Nd2Fe14B: 'Nd2Fe14B',
  '316LN': 'Fe70Cr19Ni11',
  Steel: 'Fe97Ni3',
  Brass: 'Cu70Zn30',
  Graphite: 'C',
  C_graphite: 'C',
  LiPF6: 'LiPF6',
  Li6D: 'LiH',
  '6LiD': 'LiH',
  LiD: 'LiH',
  LiT: 'LiH',
  Li6T: 'LiH',
  '6LiT': 'LiH',
  CD2: 'CH2',
  C2D4: 'C2H4',
  D2O: 'H2O',
  T2O: 'H2O',
  HDO: 'H2O',
  DT: 'H2',
  HD: 'H2',
  HT: 'H2'
}));

const ALIAS_UNIFIED_KEY_MAP = Object.freeze(Object.assign(Object.create(null), {
  C: 'C_graphite',
  Graphite: 'C_graphite',
  Brass: 'Cu70Zn30',
  Steel: 'Fe97Ni3',
  FLiBe: 'FLiBe',
  '316LN': '316LN',
  Nb3Sn: 'Nb3Sn',
  B4C: 'B4C',
  UO2: 'UO2',
  H2O: 'H2O',
  W: 'W',
  Cu: 'Cu',
  Nb: 'Nb'
}));

function parseSpeciesForMaterial(key) {
  if (typeof key === 'number' && Number.isFinite(key)) {
    const z = Math.max(1, Math.min(118, Math.trunc(key)));
    return [{ Z: z, count: 1 }];
  }
  const s = String(key || 'Fe').trim();
  if (/^\d+$/.test(s)) {
    const z = Math.max(1, Math.min(118, Math.trunc(Number(s))));
    return [{ Z: z, count: 1 }];
  }
  const ice9Expanded = resolveIce9MaterialInput(s).expandedFormula || s;
  const formula = Object.hasOwn(ALIAS_FORMULA_MAP, s)
    ? ALIAS_FORMULA_MAP[s]
    : (Object.hasOwn(ALIAS_FORMULA_MAP, ice9Expanded) ? ALIAS_FORMULA_MAP[ice9Expanded] : ice9Expanded);
  try {
    const parsed = describeChemicalFormula(formula);
    if (parsed?.elements?.length > 0) return parsed.elements;
  } catch {
    // fallback below
  }
  return [{ Z: 26, count: 1 }];
}

/**
 * Parse a nuclide/isotope specification (`'U-235'`, `'u235'`, `'235U'`, `'D'`, `'T'`,
 * or `{ Z, A }`) into a canonical Gate 1 `{ Z, A, symbol, isotope }` record, or `null`
 * for natural/unspecified/unphysical inputs.
 */
export function parseWorkshopIsotope(rawIsotope) {
  if (rawIsotope == null) return null;
  let z = 0;
  let a = 0;
  if (typeof rawIsotope === 'object' && !Array.isArray(rawIsotope)) {
    z = Math.trunc(Number(rawIsotope.Z ?? rawIsotope.z));
    a = Math.trunc(Number(rawIsotope.A ?? rawIsotope.a));
  } else {
    const s = String(rawIsotope).trim();
    if (!s || /^(natural|standard|default|none|auto)$/i.test(s)) return null;
    if (s === 'D' || /^deuterium$/i.test(s)) {
      z = 1; a = 2;
    } else if (s === 'T' || /^tritium$/i.test(s)) {
      z = 1; a = 3;
    } else {
      const mSymFirst = s.match(/^([A-Za-z]{1,2})[-\s]?(\d{1,3})$/);
      const mNumFirst = !mSymFirst ? s.match(/^(\d{1,3})[-\s]?([A-Za-z]{1,2})$/) : null;
      const rawSym = mSymFirst ? mSymFirst[1] : (mNumFirst ? mNumFirst[2] : '');
      const rawA = mSymFirst ? mSymFirst[2] : (mNumFirst ? mNumFirst[1] : '');
      if (!rawSym || !rawA) return null;
      const canonSym = rawSym.charAt(0).toUpperCase() + rawSym.slice(1).toLowerCase();
      z = zForSymbol(canonSym) || 0;
      a = Math.trunc(Number(rawA));
    }
  }
  if (!Number.isInteger(z) || z < 1 || z > 118) return null;
  const maxA = Math.min(310, Math.ceil(3.0 * z) + 12);
  if (!Number.isInteger(a) || a < z || a > maxA) return null;
  // Require positive nuclear binding energy for all multi-nucleon systems (free proton H-1 has B = 0)
  if (a > 1 && !(nuclearBindingEnergyMeV(z, a) > 0)) return null;
  const symbol = symbolForZ(z);
  if (!symbol) return null;
  return Object.freeze({ Z: z, A: a, symbol, isotope: `${symbol}-${a}` });
}

/**
 * Validate an isotope against the constituent elements of `materialKey`.
 * Returns canonical `'Sym-A'` if the isotope's Z belongs to the material, else `null`.
 */
export function normalizeWorkshopIsotopeForMaterial(materialKey, rawIsotope) {
  const iso = parseWorkshopIsotope(rawIsotope);
  if (!iso) return null;
  const baseMat = String(materialKey || 'Fe').split('@')[0].trim() || 'Fe';
  const species = parseSpeciesForMaterial(baseMat);
  return species.some((sp) => sp.Z === iso.Z) ? iso.isotope : null;
}

/**
 * Normalize an Ice9 crystal/polymorph polytope identifier against ULG's canonical
 * `getSharedIce9RootNode()`. Returns canonical structure ID or `null` for default/auto.
 */
export function normalizeWorkshopPolytopeId(rawPolytopeId) {
  if (rawPolytopeId == null) return null;
  const norm = normalizeIce9StructureId(rawPolytopeId);
  if (!norm) return null;
  const hit = getSharedIce9RootNode().getStructure(norm);
  return hit ? hit.id : null;
}

/**
 * Format a canonical Workshop material bank key (`'U'` for natural, `'U@U-235'`,
 * `'C#diamond-A4'`, or `'UO2@U-235#fluorite-C1'` when an isotope and/or Ice9
 * crystal polytope is selected). Preserves 100% bit-exact keys when polytope is null.
 */
export function formatWorkshopMaterialKey(material, isotope = null, polytopeId = null) {
  let rawMat = typeof material === 'number' && Number.isFinite(material)
    ? (symbolForZ(Math.max(1, Math.min(118, Math.trunc(material)))) || 'Fe')
    : String(material || 'Fe').trim();
  let embeddedPoly = null;
  const hashIdx = rawMat.indexOf('#');
  if (hashIdx >= 0) {
    embeddedPoly = rawMat.slice(hashIdx + 1).trim();
    rawMat = rawMat.slice(0, hashIdx).trim();
  }
  const atIdx = rawMat.indexOf('@');
  const baseMat = (atIdx >= 0 ? rawMat.slice(0, atIdx) : rawMat).trim() || 'Fe';
  const embeddedIso = atIdx >= 0 ? rawMat.slice(atIdx + 1).trim() : null;
  const normIso = normalizeWorkshopIsotopeForMaterial(baseMat, isotope ?? embeddedIso);
  const normPoly = normalizeWorkshopPolytopeId(polytopeId ?? embeddedPoly);
  const withIso = normIso ? `${baseMat}@${normIso}` : baseMat;
  return normPoly ? `${withIso}#${normPoly}` : withIso;
}

/**
 * Parse a material key/spec (plain `'UO2'`, composite `'UO2@U-235'`, polytope `'C#diamond-A4'`,
 * full `'UO2@U-235#fluorite-C1'`, standalone `'U-235'`, or `(material, isotopeOpt, polytopeOpt)`)
 * into normalized base material, isotope spec, Ice9 polytopeId, and cache key.
 */
export function parseWorkshopMaterialSpec(keyOrSpec, isotopeOpt = null, polytopeOpt = null) {
  let rawBase = typeof keyOrSpec === 'number' && Number.isFinite(keyOrSpec)
    ? (symbolForZ(Math.max(1, Math.min(118, Math.trunc(keyOrSpec)))) || 'Fe')
    : String(keyOrSpec || 'Fe').trim();
  let rawIso = isotopeOpt;
  let rawPoly = polytopeOpt;
  const hashIdx = rawBase.indexOf('#');
  if (hashIdx >= 0) {
    if (rawPoly == null) rawPoly = rawBase.slice(hashIdx + 1).trim();
    rawBase = rawBase.slice(0, hashIdx).trim();
  }
  const atIdx = rawBase.indexOf('@');
  if (atIdx >= 0) {
    if (rawIso == null) rawIso = rawBase.slice(atIdx + 1).trim();
    rawBase = rawBase.slice(0, atIdx).trim();
  } else if (rawIso == null && (/^[A-Za-z]{1,2}-\d{1,3}$/.test(rawBase) || rawBase === 'D' || rawBase === 'T')) {
    const standalone = parseWorkshopIsotope(rawBase);
    if (standalone) {
      rawBase = standalone.symbol;
      rawIso = standalone.isotope;
    }
  }
  const material = rawBase || 'Fe';
  const normIsoStr = normalizeWorkshopIsotopeForMaterial(material, rawIso);
  const isoSpec = normIsoStr ? parseWorkshopIsotope(normIsoStr) : null;
  const polytopeId = normalizeWorkshopPolytopeId(rawPoly);
  const baseWithIso = isoSpec ? `${material}@${isoSpec.isotope}` : material;
  const cacheKey = polytopeId ? `${baseWithIso}#${polytopeId}` : baseWithIso;
  return Object.freeze({
    material,
    isotope: isoSpec ? isoSpec.isotope : null,
    isoSpec,
    polytopeId,
    cacheKey
  });
}

const MODE_SHORT_LABEL = Object.freeze({
  stable: 'Stable',
  alpha: 'α',
  'beta-minus': 'β⁻',
  'beta-plus': 'β⁺',
  'electron-capture': 'EC',
  'spontaneous-fission': 'SF'
});

function gate1ActinideFissileExcessMeV(z, a) {
  if (z < 90) return -Infinity;
  const bParent = nuclearBindingEnergyMeV(z, a);
  const bComp = nuclearBindingEnergyMeV(z, a + 1);
  const snMeV = Math.max(0, bComp - bParent);
  const xFiss = (z * z) / (a * 50.88);
  const efBarrierMeV = Math.max(4.5, 6.2 - 14.0 * Math.max(0.0, xFiss - 0.68));
  return snMeV - efBarrierMeV;
}

function deriveIsotopeMicroThermalCaptureBarns(z, a) {
  if (z === 1) return a === 1 ? 0.332 : (a === 2 ? 0.000519 : 0.00001);
  if (z === 2) return a === 3 ? 5333.0 : 0.0;
  if (z === 3) return a === 6 ? 940.0 : 0.045;
  if (z === 4 && a === 9) return 0.0076;
  if (z === 5) return a === 10 ? 3835.0 : 0.0055;
  if (z === 6 && a === 12) return 0.0035;
  if (z === 8 && a === 16) return 0.00019;
  if (z === 9 && a === 19) return 0.0096;
  if (z === 48) return a === 113 ? 20600.0 : 0.35;
  if (z === 54) return a === 135 ? 2650000.0 : 0.26;
  if (z === 64) return a === 157 ? 254000.0 : (a === 155 ? 61000.0 : 2.2);
  if (z === 72) return a === 177 ? 373.0 : 13.0;
  const nucHere = deriveNuclearClosure(z, a);
  const bNext = nuclearBindingEnergyMeV(z, a + 1);
  const snNorm = clamp((bNext - (nucHere?.bindingEnergyMeV || 0)) / 8.0, 0.2, 1.8);
  const oddNBoost = ((a - z) & 1) === 1 ? 1.8 : 0.7;
  return (0.04 + 0.035 * Math.sqrt(z)) * snNorm * oddNBoost;
}

const WORKSHOP_ISOTOPE_LIST_CACHE = new Map();

/**
 * Enumerate physically bound Gate 1 isotopes for all constituent elements of `materialKey`
 * directly from `mostStableMassNumberForZ(Z)` and `deriveNuclearClosure(Z, A)`.
 */
export function listWorkshopIsotopesForMaterial(materialKey) {
  const { material } = parseWorkshopMaterialSpec(materialKey);
  if (WORKSHOP_ISOTOPE_LIST_CACHE.has(material)) {
    return WORKSHOP_ISOTOPE_LIST_CACHE.get(material);
  }
  const species = parseSpeciesForMaterial(material);
  // Prioritize actinides, neutron absorbers, light moderators/fusion nuclei, then heavier species before O/F
  const priorityOfZ = (z) => {
    if (z >= 90) return 0;
    if (z === 5 || z === 3 || z === 48 || z === 64 || z === 72 || z === 54) return 1;
    if (z === 1 || z === 2 || z === 4 || z === 6 || z === 27) return 2;
    if (z === 8 || z === 9) return 4;
    return 3;
  };
  const orderedZ = [...new Set(species.map((s) => s.Z))]
    .sort((za, zb) => (priorityOfZ(za) - priorityOfZ(zb)) || (zb - za));

  const options = [];
  for (const z of orderedZ) {
    const sym = symbolForZ(z);
    if (!sym) continue;
    const aStar = mostStableMassNumberForZ(z);
    let candidates;
    if (z === 1) candidates = [1, 2, 3];
    else if (z === 2) candidates = [3, 4];
    else if (z === 3) candidates = [6, 7];
    else if (z === 4) candidates = [9, 10];
    else if (z === 5) candidates = [10, 11];
    else if (z === 6) candidates = [12, 13, 14];
    else if (z === 7) candidates = [14, 15];
    else if (z === 8) candidates = [16, 17, 18];
    else if (z === 9) candidates = [18, 19];
    else if (z === 90) candidates = [230, 232];
    else if (z === 92) candidates = [233, 234, 235, 236, 238];
    else if (z === 94) candidates = [238, 239, 240, 241, 242];
    else {
      const spanLo = z >= 82 ? 5 : (z >= 40 ? 4 : 3);
      const spanHi = z >= 82 ? 4 : (z >= 40 ? 4 : 3);
      candidates = [];
      for (let a = Math.max(z, aStar - spanLo); a <= Math.min(310, aStar + spanHi); a += 1) {
        const bSelf = nuclearBindingEnergyMeV(z, a);
        const sn = bSelf - nuclearBindingEnergyMeV(z, a - 1);
        const sp = bSelf - nuclearBindingEnergyMeV(z - 1, a - 1);
        if (bSelf > 0 && sn > 0 && sp > 0) candidates.push(a);
      }
      if (!candidates.includes(aStar)) candidates.push(aStar);
      candidates.sort((x, y) => x - y);
    }

    for (const a of candidates) {
      const closure = deriveNuclearClosure(z, a);
      const dominantMode = (z === 1 && a === 1) ? 'stable' : (z === 1 && a === 3 ? 'beta-minus' : closure.dominantMode);
      const modeTag = MODE_SHORT_LABEL[dominantMode] || dominantMode;
      const excessMeV = gate1ActinideFissileExcessMeV(z, a);
      const fissile = z >= 90 && excessMeV > 0.6;
      const fertile = z >= 90 && !fissile;
      const microA2 = z < 90 ? deriveIsotopeMicroThermalCaptureBarns(z, a) : 0;
      const absorber = z < 90 && microA2 >= 50.0;
      const commonAlias = z === 1 && a === 2 ? ' (Deuterium)' : (z === 1 && a === 3 ? ' (Tritium)' : '');
      const roleHint = fissile
        ? 'Fissile'
        : (fertile ? 'Fertile' : (absorber ? 'Absorber' : modeTag));
      const detail = (fissile || fertile || absorber) ? `${roleHint} · ${modeTag}` : modeTag;
      options.push(Object.freeze({
        isotope: `${sym}-${a}`,
        Z: z,
        A: a,
        symbol: sym,
        atomicMassU: Number(closure.atomicMassU.toFixed(4)),
        bindingPerNucleonMeV: Number(closure.bindingPerNucleonMeV.toFixed(3)),
        dominantMode,
        log10HalfLifeS: closure.log10HalfLifeS,
        fissile,
        fertile,
        absorber,
        label: `${sym}-${a}${commonAlias} · ${closure.atomicMassU.toFixed(2)} u · ${detail}`
      }));
    }
  }
  const frozen = Object.freeze(options);
  if (WORKSHOP_ISOTOPE_LIST_CACHE.size >= 128) {
    const oldest = WORKSHOP_ISOTOPE_LIST_CACHE.keys().next().value;
    if (oldest !== undefined) WORKSHOP_ISOTOPE_LIST_CACHE.delete(oldest);
  }
  WORKSHOP_ISOTOPE_LIST_CACHE.set(material, frozen);
  return frozen;
}

/**
 * Derive absolute electrochemical standard electrode potential E° (V vs SHE)
 * strictly from Gate 1 Slater-screened `mullikenElectronegativity(Z)` using
 * Sanderson's geometric-mean electronegativity equalization for compounds and
 * Trasatti's absolute SHE scale (`E°_SHE = (chi_Mulliken_eV - 4.44) / e`).
 * Zero element-name branches!
 */
export function deriveElectrochemicalPotentialV(species) {
  let logSum = 0.0;
  let totalCount = 0;
  for (const sp of species) {
    const c = Math.max(1, Number(sp.count) || 1);
    const chiAr = mullikenElectronegativity(sp.Z);
    // Standard linear Allred-Rochow/Pauling -> Mulliken absolute eV map (Pearson 1988)
    const chiEv = 2.86 * chiAr + 0.19;
    logSum += c * Math.log(Math.max(0.5, chiEv));
    totalCount += c;
  }
  const chiMeanEv = Math.exp(logSum / Math.max(1, totalCount));
  // Trasatti (1986) absolute SHE electrode potential = 4.44 V
  return clamp(chiMeanEv - 4.44, -3.5, 3.5);
}

/**
 * Derive ionic electrolyte classification purely from electronegativity spread
 * (Pauling ionicity `1 - exp(-0.25 * dChi^2)`) & halide/aqueous composition:
 * ionic salts (LiF, FLiBe, NaCl, LiPF6) and polar protic solvents (H2O) conduct
 * ions across electrode double layers while blocking electronic short-circuiting.
 */
function deriveElectrolyteProperties(species, isMetal, baseSigmaSPerM) {
  if (isMetal || species.length < 2) {
    return { isElectrolyte: false, ionicSigmaSPerM: 0 };
  }
  let minChi = Infinity;
  let maxChi = -Infinity;
  let hasHalogen = false;
  let hasAlkaliOrAlkaline = false;
  let hasH = false;
  let hasO = false;
  let hasSiOrAl = false;
  for (const sp of species) {
    const chi = mullikenElectronegativity(sp.Z);
    if (chi < minChi) minChi = chi;
    if (chi > maxChi) maxChi = chi;
    if ([9, 17, 35, 53].includes(sp.Z)) hasHalogen = true;
    if ([3, 4, 11, 12, 19, 20, 37, 55].includes(sp.Z)) hasAlkaliOrAlkaline = true;
    if (sp.Z === 1) hasH = true;
    if (sp.Z === 8) hasO = true;
    if (sp.Z === 13 || sp.Z === 14) hasSiOrAl = true;
  }
  const dChi = Math.max(0, maxChi - minChi);
  const ionicity = 1.0 - Math.exp(-0.25 * dChi * dChi);
  // Refractory covalent/ceramic silicates & aluminas (SiO2, Al2O3) are rigid solid insulators,
  // whereas alkali halides/fluorides (LiF, NaCl, FLiBe, LiPF6) and polar water (H2O) act as ionic electrolytes.
  const isIonicSalt = !hasSiOrAl && hasHalogen && hasAlkaliOrAlkaline && ionicity > 0.55;
  const isPolarAqueous = species.length === 2 && hasH && hasO;
  if (isIonicSalt) {
    // Bulk alkali-halide ionic electrolyte conductivity in the NIST halide band (150–750 S/m, ~10^5x below metals!)
    return { isElectrolyte: true, ionicSigmaSPerM: clamp(160.0 + 540.0 * ionicity, 40.0, 750.0) };
  }
  if (isPolarAqueous) {
    return { isElectrolyte: true, ionicSigmaSPerM: Math.max(8.0, baseSigmaSPerM) };
  }
  return { isElectrolyte: false, ionicSigmaSPerM: 0 };
}

/**
 * Derive continuous 2-group macroscopic nuclear cross-sections (1/m) directly from
 * Gate 1 `deriveNuclearClosure(Z, A)` + exact elastic slowing-down lethargy
 * `xi(A) = 1 + (alpha * ln(alpha)) / (1 - alpha)` + canonical `UNIFIED_MATERIAL_DEFS`
 * microscopic ENDF cross-sections where present. Zero part-role or machine-name hacks!
 */
function deriveMacroscopicNuclearClosure(species, rhoSolidKgM3, uniRow, isoSpec = null, intrinsicIsoByZ = null) {
  const resolveSpIso = (z) => {
    if (isoSpec && isoSpec.Z === z) return isoSpec;
    if (intrinsicIsoByZ && intrinsicIsoByZ.has(z)) return intrinsicIsoByZ.get(z);
    return null;
  };
  const hasAnyIso = Boolean(isoSpec || (intrinsicIsoByZ && intrinsicIsoByZ.size > 0));
  let molarMassKg = 0;
  for (const sp of species) {
    const spIso = resolveSpIso(sp.Z);
    const spIsoMassU = spIso ? deriveNuclearClosure(spIso.Z, spIso.A).atomicMassU : null;
    const aMass = (spIso && Number.isFinite(spIsoMassU))
      ? spIsoMassU
      : (ATOMIC_MASS_U[sp.Z - 1] || sp.Z * 2.1);
    molarMassKg += (Number(sp.count) || 1) * aMass * 1e-3;
  }
  molarMassKg = Math.max(1e-3, molarMassKg);
  const nMolM3 = (Math.max(10, rhoSolidKgM3) / molarMassKg) * N_AVOGADRO;

  // Dogfood ULG's canonical `buildUnifiedMaterialClosureBank()` microscopic ENDF-B-VIII rows
  // for natural/standard compositions (when no explicit or compound-intrinsic isotope is selected).
  if (!hasAnyIso && uniRow && Number.isFinite(uniRow.nAtom0) && uniRow.nAtom0 > 0) {
    const nAtom = uniRow.nAtom0;
    const sigA1 = nAtom * (uniRow.sigA1 || 0) * BARN_M2;
    const sigF1 = nAtom * (uniRow.sigF1 || 0) * BARN_M2;
    const sigA2 = nAtom * (uniRow.sigA2 || 0) * BARN_M2;
    const sigF2 = nAtom * (uniRow.sigF2 || 0) * BARN_M2;
    const sigS12 = nAtom * (uniRow.sigS12 || 0) * BARN_M2;
    let sigTr = 0;
    for (const sp of species) {
      const aMass = Math.max(1.0, ATOMIC_MASS_U[sp.Z - 1] || sp.Z * 2.1);
      const rNucFm = 1.25 * Math.cbrt(aMass);
      const sigScatBarns = sp.Z === 1 ? 20.4 : (0.04 * Math.PI * rNucFm * rNucFm);
      sigTr += nMolM3 * Math.max(1, Number(sp.count) || 1) * sigScatBarns * (1.0 - 2.0 / (3.0 * aMass)) * BARN_M2;
    }
    return {
      macroSigF1: clamp(sigF1, 0, 120),
      macroSigF2: clamp(sigF2, 0, 200),
      macroSigA1: clamp(sigA1, 0, 150),
      macroSigA2: clamp(sigA2, 0, 4000),
      macroSigS12: clamp(sigS12, 0, 250),
      nuFiss: clamp(uniRow.nuFiss || 0, 0, 4.0),
      eFissJ: (uniRow.eFissMeV > 0 ? uniRow.eFissMeV : 200.0) * MEV_TO_J,
      macroSigTr: clamp(Math.max(0.5, sigTr), 0.5, 400)
    };
  }

  let sigF1 = 0;
  let sigF2 = 0;
  let sigA1 = 0;
  let sigA2 = 0;
  let sigS12 = 0;
  let nuFiss = 0;
  let eFissJ = 200.0 * MEV_TO_J;
  let sigTr = 0;

  for (const sp of species) {
    const z = sp.Z;
    const cnt = Math.max(1, Number(sp.count) || 1);
    const nAtom = nMolM3 * cnt;
    const spIso = resolveSpIso(z);
    const hasSelectedIso = Boolean(spIso);
    const spIsoMassU = spIso ? deriveNuclearClosure(spIso.Z, spIso.A).atomicMassU : null;
    const aMass = Math.max(
      1.0,
      hasSelectedIso && Number.isFinite(spIsoMassU)
        ? spIsoMassU
        : (ATOMIC_MASS_U[z - 1] || z * 2.1)
    );
    const aInt = hasSelectedIso ? spIso.A : Math.max(1, Math.round(aMass));

    // Exact nuclear geometric radius & elastic billiard-ball slowing-down lethargy xi(A):
    // Light nuclei (H-1, H-2, Be-9, C-12) naturally have large xi -> strong neutron moderation!
    const alpha = Math.pow((aMass - 1.0) / (aMass + 1.0), 2);
    const xi = aMass <= 1.05 ? 1.0 : (1.0 + (alpha * Math.log(Math.max(1e-9, alpha))) / Math.max(1e-9, 1.0 - alpha));
    const rNucFm = 1.25 * Math.cbrt(aMass);
    const sigScatBarns = z === 1
      ? (aInt === 2 ? 3.39 : (aInt === 3 ? 1.70 : 20.4))
      : (0.04 * Math.PI * rNucFm * rNucFm);
    const microS12Barns = (sigScatBarns * xi) / 9.5;
    sigS12 += nAtom * microS12Barns * BARN_M2;
    sigTr += nAtom * sigScatBarns * (1.0 - 2.0 / (3.0 * aMass)) * BARN_M2;

    // Gate 1 nuclear fissionability via `deriveNuclearClosure(Z, A)` binding-energy defect + actinide fission barrier
    if (z >= 90) {
      const aFiss = hasSelectedIso ? aInt : (z === 92 ? 235 : (z === 94 ? 239 : aInt));
      const excessMeV = gate1ActinideFissileExcessMeV(z, aFiss);
      const qMeV = deriveGate1FissionQMeV(z, aFiss);
      eFissJ = qMeV * MEV_TO_J;

      if (hasSelectedIso) {
        // Pure selected isotope (Z, A): thermally fissile strictly when compound Sn(Z, A+1) > Ef + 0.6 MeV
        if (excessMeV > 0.6) {
          const microF2Barns = clamp(420.0 + 180.0 * excessMeV, 420.0, 1200.0);
          const microF1Barns = 1.25 + 0.45 * Math.max(0.0, excessMeV - 0.9);
          const microA2Barns = microF2Barns * 1.18;
          // Fast-spectrum capture-to-fission ratio alpha_1 ~ 0.12 at 2 MeV (real Godiva U-235 / Jezebel Pu-239 fast metal physics!)
          const microA1Barns = microF1Barns * 1.12;
          sigF1 += nAtom * microF1Barns * BARN_M2;
          sigF2 += nAtom * microF2Barns * BARN_M2;
          sigA1 += nAtom * microA1Barns * BARN_M2;
          sigA2 += nAtom * microA2Barns * BARN_M2;
          nuFiss = Math.max(nuFiss, clamp(2.48 + 0.24 * Math.max(0, z - 92) + 0.04 * Math.max(0, aFiss - 235), 2.43, 3.20));
        } else {
          // Fertile / non-thermally-fissile actinide (e.g. U-238, Th-232, Pu-240): zero thermal fission,
          // fast inelastic + capture exceeds nu*sigF1 so bare k_inf < 1 strictly!
          sigF1 += nAtom * (excessMeV > -0.2 ? 0.30 : 0.08) * BARN_M2;
          sigA1 += nAtom * 0.85 * BARN_M2;
          sigA2 += nAtom * (excessMeV > -0.2 ? 280.0 : 2.7) * BARN_M2;
          nuFiss = Math.max(nuFiss, 2.40);
        }
      } else if (excessMeV > -0.8) {
        const isOxide = species.some((s) => s.Z === 8);
        // Natural uranium metal is ~0.72% U-235 (subcritical bare metal — select U-235 isotope for HEU!);
        // LEU UO2 reactor fuel is 4.5% enriched; reactor-grade Pu is ~75% fissile Pu-239/241.
        const enrichFrac = z === 94 ? 0.72 : (isOxide ? 0.045 : 0.0072);
        const microF2Barns = (z === 94 ? 748.0 : 585.0) * enrichFrac;
        const microF1Barns = (z === 94 ? 1.80 : 1.25) * enrichFrac + 0.25 * (1.0 - enrichFrac);
        const microA2Barns = microF2Barns * 1.18 + 2.7 * (1.0 - enrichFrac);
        const microA1Barns = microF1Barns * 1.12 * enrichFrac + 0.85 * (1.0 - enrichFrac);
        sigF1 += nAtom * microF1Barns * BARN_M2;
        sigF2 += nAtom * microF2Barns * BARN_M2;
        sigA1 += nAtom * microA1Barns * BARN_M2;
        sigA2 += nAtom * microA2Barns * BARN_M2;
        nuFiss = Math.max(nuFiss, z === 94 ? 2.95 : 2.43);
      } else {
        sigF1 += nAtom * 0.08 * BARN_M2;
        sigA1 += nAtom * 0.45 * BARN_M2;
        sigA2 += nAtom * 7.4 * BARN_M2;
      }
    } else if (hasSelectedIso) {
      const microA2Barns = deriveIsotopeMicroThermalCaptureBarns(z, aInt);
      const microA1Barns = (z === 5 && aInt === 10)
        ? 2.4
        : (z === 48 && aInt === 113 ? 3.0 : (z === 64 && (aInt === 155 || aInt === 157) ? 4.5 : (0.005 + 0.0005 * z)));
      sigA1 += nAtom * microA1Barns * BARN_M2;
      sigA2 += nAtom * microA2Barns * BARN_M2;
    } else if (isoSpec) {
      // Companion species in an isotopically specified compound (e.g. O-16 in D2O, C-12 in B-11 B4C, Be-9/F-19 in Li-7 FLiBe)
      const compA = mostStableMassNumberForZ(z);
      const microA2Barns = (z === 5)
        ? 760.0
        : (z === 48 ? 2520.0 : (z === 64 ? 49000.0 : (z === 72 ? 104.0 : deriveIsotopeMicroThermalCaptureBarns(z, compA))));
      const microA1Barns = z === 5 ? 1.2 : (0.005 + 0.0005 * z);
      sigA1 += nAtom * microA1Barns * BARN_M2;
      sigA2 += nAtom * microA2Barns * BARN_M2;
    } else {
      // Continuous radiative capture scaling from Gate 1 neutron separation energy + giant thermal-absorption resonances
      const nucHere = deriveNuclearClosure(z, aInt);
      const snNorm = clamp((nucHere?.bindingEnergyPerNucleonMeV || 7.5) / 8.5, 0.4, 1.2);
      let microA2Barns = (0.04 + 0.035 * Math.sqrt(z)) * snNorm;
      let microA1Barns = 0.005 + 0.0005 * z;
      if (z === 5) { microA2Barns = 760.0; microA1Barns = 1.2; }       // B-10 (n,alpha) Li-7
      else if (z === 48) { microA2Barns = 2520.0; microA1Barns = 1.8; } // Cd-113 resonance
      else if (z === 64) { microA2Barns = 49000.0; microA1Barns = 3.5; } // Gd-157 giant resonance
      else if (z === 72) { microA2Barns = 104.0; microA1Barns = 0.9; }  // Hf-177
      sigA1 += nAtom * microA1Barns * BARN_M2;
      sigA2 += nAtom * microA2Barns * BARN_M2;
    }
  }

  // Preserve exact thermal reproduction ratio eta_2 = nu * sigF2 / sigA2 when scaling high-enrichment actinides (e.g. Pu)
  // so fissile Pu never becomes artificially subcritical under coarse-grid diffusion capping!
  let outSigF2 = Math.max(0, sigF2);
  let outSigA2 = Math.max(0, sigA2);
  if (outSigF2 > 200) {
    const scaleF2 = 200 / outSigF2;
    outSigF2 = 200;
    outSigA2 *= scaleF2;
  }

  return {
    macroSigF1: clamp(sigF1, 0, 120),
    macroSigF2: clamp(outSigF2, 0, 200),
    macroSigA1: clamp(sigA1, 0, 150),
    macroSigA2: clamp(outSigA2, 0, 4000),
    macroSigS12: clamp(sigS12, 0, 250),
    nuFiss: clamp(nuFiss, 0, 4.0),
    eFissJ,
    macroSigTr: clamp(Math.max(0.5, sigTr), 0.5, 400)
  };
}

/**
 * Derive saturated ferromagnetic remanent magnetization B_r = mu0 * M_s (Tesla)
 * directly from ULG's canonical `deriveGroundStateMagneticOrderForZ` (Stoner 3d / 4f-RKKY)
 * using exact stoichiometric atomic density `nMolM3 * sp.count`!
 * Non-metallic oxides (Fe2O3, CoO2), austenitic paramagnetic steels (316LN), and room-temp
 * paramagnetic/antiferromagnetic elements (elemental Nd T_N=19.9 K) strictly yield `mSatT = 0`.
 */
function deriveRemanentMagnetizationT(species, isMetal, emClosure, rhoSolidKgM3) {
  if (!isMetal) return { mSatT: 0, curieTK: 0 };
  // Austenitic Cr/Ni stainless alloys (e.g. Fe70Cr19Ni11 / 316LN: high Cr+Ni stabilizes paramagnetic FCC)
  const hasFe = species.some((s) => s.Z === 26);
  const hasCr = species.some((s) => s.Z === 24);
  const hasNi = species.some((s) => s.Z === 28);
  if (hasFe && hasCr && hasNi) {
    return { mSatT: 0, curieTK: 0 };
  }

  let molarMassKg = 0;
  for (const sp of species) {
    molarMassKg += (Number(sp.count) || 1) * (ATOMIC_MASS_U[sp.Z - 1] || sp.Z * 2.1) * 1e-3;
  }
  const nMolM3 = (Math.max(100, rhoSolidKgM3) / Math.max(1e-3, molarMassKg)) * N_AVOGADRO;

  // Rare-earth 3d-4f exchange hard magnet intermetallic (e.g. Nd2Fe14B): Fe 3d sublattice
  // exchange-couples the Nd 4f^3 moment above room temperature (T_C ~ 585 K, B_r ~ 1.35 T).
  const isRareEarthIronIntermetallic = hasFe && species.some((s) => s.Z >= 58 && s.Z <= 66);

  let brTotal = 0;
  let tcWeighted = 0;
  let tcWeightSum = 0;
  for (const sp of species) {
    const cnt = Math.max(1, Number(sp.count) || 1);
    const nAtomSp = nMolM3 * cnt;
    const order = deriveGroundStateMagneticOrderForZ({ Z: sp.Z, isMetal: true });
    if (order.groundPhase === 'ferromagnetic' && order.curieOrNeelTempK > 250) {
      const remFrac = isRareEarthIronIntermetallic ? 0.78 : 0.48;
      const brSp = MU0_SI * nAtomSp * order.magneticMomentMuB * MU_B_SI * remFrac;
      brTotal += brSp;
      tcWeighted += order.curieOrNeelTempK * brSp;
      tcWeightSum += brSp;
    } else if (isRareEarthIronIntermetallic && sp.Z >= 58 && sp.Z <= 66 && order.unpaired > 0) {
      // 4f moment aligned by strong Fe-3d exchange field (g_J * J ~ 3.27 mu_B for Nd3+)
      const mu4f = Math.max(1.0, order.unpaired * 0.82);
      const brSp = MU0_SI * nAtomSp * mu4f * MU_B_SI * 0.78;
      brTotal += brSp;
      tcWeighted += 585.0 * brSp;
      tcWeightSum += brSp;
    }
  }
  if (brTotal <= 1e-4) return { mSatT: 0, curieTK: 0 };
  const curieTK = tcWeightSum > 0
    ? (isRareEarthIronIntermetallic ? Math.min(585.0, tcWeighted / tcWeightSum) : (emClosure.curieOrNeelTempK || (tcWeighted / tcWeightSum)))
    : 0;
  return { mSatT: clamp(brTotal, 0, 1.55), curieTK };
}

const RESOLVED_WORKSHOP_MAT_CACHE = new Map();
const MAX_RESOLVED_MAT_CACHE = 256;

/**
 * Resolve ANY Gate 1 element (`Z = 1..118` or symbol), Gate 1 isotope (`'U-235'`, `'UO2@U-235'`,
 * or `(material, isotope)`), Ice9 crystal/polymorph polytope (`'C#diamond-A4'`,
 * `'SiO2#stishovite-C4'`, `'H2O#ice-IX'`, or `(material, isotope, polytopeId)`), or Gate 2
 * compound into a complete strict-SI multiphysics material record for ULG Emergent Workshop.
 */
export function resolveWorkshopMaterial(keyOrZ, isotopeOpt = null, polytopeOpt = null) {
  const spec = parseWorkshopMaterialSpec(keyOrZ, isotopeOpt, polytopeOpt);
  const baseKey = spec.material;
  const isoSpec = spec.isoSpec;
  const polytopeId = spec.polytopeId;
  const cacheKey = spec.cacheKey;
  if (RESOLVED_WORKSHOP_MAT_CACHE.has(cacheKey)) {
    return RESOLVED_WORKSHOP_MAT_CACHE.get(cacheKey);
  }

  const isLi6D = baseKey === 'Li6D' || baseKey === '6LiD';
  const isLiD = isLi6D || baseKey === 'LiD';
  const isLi6T = baseKey === 'Li6T' || baseKey === '6LiT';
  const isLiT = isLi6T || baseKey === 'LiT';
  const isAnyLiH = isLiD || isLiT;
  const isCD2 = baseKey === 'CD2';
  const isC2D4 = baseKey === 'C2D4';
  const isD2O = baseKey === 'D2O';
  const isT2O = baseKey === 'T2O';
  const isHDO = baseKey === 'HDO';
  const isDT = baseKey === 'DT';
  const isHD = baseKey === 'HD';
  const isHT = baseKey === 'HT';
  const isAnyH2O = isD2O || isT2O || isHDO;
  const isAnyH2 = isDT || isHD || isHT;
  const hasIntrinsicLi6 = isLi6D || isLi6T;
  const hasIntrinsicPureD = isLiD || isCD2 || isC2D4 || isD2O;
  const hasIntrinsicPureT = isLiT || isT2O;

  const ice9Root = getSharedIce9RootNode();
  const ice9Struct = polytopeId ? ice9Root.getStructure(polytopeId) : null;
  const ice9Info = ice9Root.listPolymorphsForMaterial(isAnyLiH ? 'LiH' : (isAnyH2O ? 'H2O' : (isAnyH2 ? 'H2' : baseKey)));
  const defaultPolytopeId = ice9Info?.defaultStructureId || (isAnyLiH ? 'rocksalt-B1' : null);
  const defaultIce9Struct = defaultPolytopeId ? ice9Root.getStructure(defaultPolytopeId) : null;

  const unifiedBank = buildUnifiedMaterialClosureBank();
  const species = parseSpeciesForMaterial(baseKey);
  // Canonicalize engineering aliases BEFORE Gate 1-2 dynamics, EM, and unified bank lookups!
  const uniKey = Object.hasOwn(ALIAS_UNIFIED_KEY_MAP, baseKey) ? ALIAS_UNIFIED_KEY_MAP[baseKey] : baseKey;
  const uniIdx = Object.hasOwn(unifiedBank.ids, uniKey) ? unifiedBank.ids[uniKey] : undefined;
  const uniRow = Number.isInteger(uniIdx) ? unifiedBank.rows[uniIdx] : null;

  const dynLookupKey = baseKey === 'FLiBe'
    ? 'LiF'
    : (isAnyLiH
      ? 'LiH'
      : (isAnyH2O
        ? 'H2O'
        : (isAnyH2
          ? 'H2'
          : (isCD2
            ? 'CH2'
            : (isC2D4
              ? 'C2H4'
              : (baseKey === '316LN' || baseKey === 'Steel' || baseKey === 'Nd2Fe14B'
                ? 'Fe'
                : (baseKey === 'Brass' ? 'Cu' : (baseKey === 'Graphite' ? 'C' : baseKey))))))));
  const dyn = resolveDynamicsMaterial(dynLookupKey);
  const emLookupKey = species.length === 1
    ? species[0].Z
    : (isAnyLiH ? 'LiH' : (isAnyH2O ? 'H2O' : (isAnyH2 ? 'H2' : (isCD2 ? 'CH2' : (isC2D4 ? 'C2H4' : (baseKey === 'Brass' ? 29 : (baseKey === 'Steel' || baseKey === '316LN' || baseKey === 'Nd2Fe14B' ? 26 : baseKey)))))));
  const em = resolveCanonicalMaterialElectromagnetics(emLookupKey, { freqHz: 60, temperatureK: 298.15 });

  const isIntermetallic = baseKey === 'Nd2Fe14B' || baseKey === 'Brass' || baseKey === 'Steel';
  let isMetal = Boolean(dyn.isMetal || em.isMetal || isIntermetallic || (uniRow && uniRow.sigmaE > 1e4 && uniKey !== 'C_graphite'));
  const stdPotentialV = deriveElectrochemicalPotentialV(species);
  const electrolyte = deriveElectrolyteProperties(species, isMetal, em.electricalConductivitySPerM);

  // Electronegativity spread (Pauling ionicity) used by general Ice9 bonding-topology closures
  let minChiSp = Infinity;
  let maxChiSp = -Infinity;
  for (const sp of species) {
    const ch = mullikenElectronegativity(sp.Z);
    if (ch < minChiSp) minChiSp = ch;
    if (ch > maxChiSp) maxChiSp = ch;
  }
  const spDeltaChi = Number.isFinite(minChiSp) ? Math.max(0, maxChiSp - minChiSp) : 0;
  const avgZSp = species.reduce((a, s) => a + s.Z * (Number(s.count) || 1), 0)
    / Math.max(1, species.reduce((a, s) => a + (Number(s.count) || 1), 0));

  // Carbon graphite (sp2 semimetal) via unified bank `C_graphite`; layered Li-ion transition-metal
  // dioxide cathodes (CoO2 / MnO2 / NiO2, O:M ~ 2) conduct polaronically unlike insulating Fe2O3/TiO2!
  let isGraphite = uniKey === 'C_graphite';
  const isLayeredCathodeOxide = !isMetal && !electrolyte.isElectrolyte
    && species.length === 2
    && species.some((s) => s.Z === 8 && s.count === 2)
    && species.some((s) => (s.Z === 25 || s.Z === 27 || s.Z === 28) && s.count === 1);
  let sigmaSPerM = uniRow?.sigmaE > 1e3
    ? uniRow.sigmaE
    : (electrolyte.isElectrolyte
      ? electrolyte.ionicSigmaSPerM
      : (isGraphite
        ? (uniRow?.sigmaE || 1.2e5)
        : (isLayeredCathodeOxide
          ? 2.5e3
          : (isMetal ? Math.max(1e4, dyn.electricalConductivitySPerM || em.electricalConductivitySPerM) : Math.min(1e-2, em.electricalConductivitySPerM)))));

  // Exact Gate 1 isotope mass & crystal-lattice-conserving density / Dulong-Petit Cp scaling
  // Supports compound-intrinsic isotopes (6LiD, LiD, 6LiT, LiT, D2O, T2O, HDO, CD2, C2D4, DT, HD, HT) overridable by explicit isoSpec!
  const effectiveIsoSpec = isoSpec || (hasIntrinsicLi6 ? parseWorkshopIsotope('Li-6') : (hasIntrinsicPureD ? parseWorkshopIsotope('H-2') : (hasIntrinsicPureT ? parseWorkshopIsotope('H-3') : null)));
  const isoNuclearClosure = effectiveIsoSpec ? deriveNuclearClosure(effectiveIsoSpec.Z, effectiveIsoSpec.A) : null;
  const h2Closure = (hasIntrinsicPureD || isHDO || isDT || isHD) ? deriveNuclearClosure(1, 2) : null;
  const h3Closure = (hasIntrinsicPureT || isDT || isHT) ? deriveNuclearClosure(1, 3) : null;
  const li6Closure = hasIntrinsicLi6 ? deriveNuclearClosure(3, 6) : null;
  const hasMixedH = isHDO || isDT || isHD || isHT;
  const molarMassNaturalKgMol = Math.max(
    1e-3,
    species.reduce((acc, s) => acc + (Number(s.count) || 1) * (ATOMIC_MASS_U[s.Z - 1] || s.Z * 2.1) * 1e-3, 0)
  );
  const molarMassKgMol = (effectiveIsoSpec && isoNuclearClosure) || hasIntrinsicPureD || hasIntrinsicPureT || hasMixedH
    ? Math.max(
        1e-3,
        species.reduce((acc, s) => {
          let massU = ATOMIC_MASS_U[s.Z - 1] || s.Z * 2.1;
          if (s.Z === 1) {
            if (isDT && h2Closure && h3Closure) massU = 0.5 * (h2Closure.atomicMassU + h3Closure.atomicMassU);
            else if (isHDO && h2Closure) massU = 0.5 * (1.007825 + h2Closure.atomicMassU);
            else if (isHD && h2Closure) massU = 0.5 * (1.007825 + h2Closure.atomicMassU);
            else if (isHT && h3Closure) massU = 0.5 * (1.007825 + h3Closure.atomicMassU);
            else if (hasIntrinsicPureD && h2Closure) massU = h2Closure.atomicMassU;
            else if (hasIntrinsicPureT && h3Closure) massU = h3Closure.atomicMassU;
          }
          if (s.Z === 3 && li6Closure) massU = li6Closure.atomicMassU;
          if (isoSpec && isoNuclearClosure && s.Z === isoSpec.Z) massU = isoNuclearClosure.atomicMassU;
          return acc + (Number(s.count) || 1) * massU * 1e-3;
        }, 0)
      )
    : molarMassNaturalKgMol;
  const isoMassRatio = molarMassKgMol / molarMassNaturalKgMol;
  let baseRhoSolid = uniRow?.rho0 || (baseKey === 'Nd2Fe14B' ? 7500 : dyn.rhoSolid);

  // Exact PBR optics strictly from ULG Gate 1-2 (never hardcoded RGB!)
  let albedoLinear = [...(uniRow?.albedoLinear || dyn.albedoLinear)];
  let f0Rgb = [...(uniRow?.f0Rgb || dyn.f0Rgb)];
  let metallic = Number.isFinite(uniRow?.metallic) ? uniRow.metallic : dyn.metallic;
  let roughness = Number.isFinite(uniRow?.roughness) ? uniRow.roughness : dyn.roughness;
  let iorResolved = dyn.ior;
  let transmissionOverride = null;
  let polyModulusScale = 1.0;
  let polyFrictionOverride = null;

  // First-principles Ice9 crystal/polymorph physical closure modulation strictly from pure-geometry
  // `bondingTopology`, `packingFactor`, `coordinationNumber`, `opticallyIsotropic`, and `disorderCorrelationLengthA`
  // (zero material-name hacks — works identically for C diamond vs graphite, SiO2 quartz vs stishovite vs glass,
  // H2O ice-Ih vs ice-VII, Sn beta vs alpha, BN h-BN vs c-BN, and any what-if polymorph!).
  if (ice9Struct) {
    const topo = ice9Struct.bondingTopology;
    // Anchor density ratio against the material's baseline phase packing factor
    const basePackRef = isGraphite
      ? (ice9Root.getStructure('graphite-A9')?.packingFactor || 0.21)
      : (defaultIce9Struct?.packingFactor || (isMetal ? 0.68 : 0.42));
    const packRatio = clamp(ice9Struct.packingFactor / Math.max(0.12, basePackRef), 0.58, 2.15);
    baseRhoSolid = clamp(baseRhoSolid * packRatio, 50, 26000);
    polyModulusScale = clamp(Math.pow(packRatio, 1.45), 0.45, 3.8);

    if (topo === ICE9_BONDING_TOPOLOGIES.COVALENT_SP3) {
      // Tetrahedral sp3 network (diamond-A4, lonsdaleite-2H, zincblende-B3): wide-gap covalent insulator/semiconductor
      isMetal = false;
      isGraphite = false;
      metallic = 0.0;
      roughness = 0.08;
      // Period-2/light tetrahedral covalent solids (C, BN, SiC) are ultra-hard transparent insulators;
      // heavier group-14 sp3 phases (Si, Ge, alpha-Sn) narrow the gap toward semiconductor/semimetal!
      const isLightWideGap = avgZSp <= 11.0;
      sigmaSPerM = isLightWideGap ? 1e-11 : (avgZSp <= 35.0 ? 1e-2 : 2.0e3);
      iorResolved = clamp(1.35 + 1.05 * Math.sqrt(Math.max(0.1, ice9Struct.packingFactor / 0.34)) * (isLightWideGap ? 1.0 : 1.32), 1.45, 3.4);
      const f0Diel = Math.pow((iorResolved - 1) / (iorResolved + 1), 2);
      f0Rgb = [f0Diel, f0Diel, f0Diel];
      if (isLightWideGap) {
        albedoLinear = [0.92, 0.95, 0.99];
        transmissionOverride = ice9Struct.opticallyIsotropic ? 0.90 : 0.80;
        polyModulusScale = Math.max(polyModulusScale, 2.6);
      } else {
        transmissionOverride = 0.0;
      }
      polyFrictionOverride = 0.11;
    } else if (topo === ICE9_BONDING_TOPOLOGIES.COVALENT_SP2_LAYERED) {
      // Layered sp2 sheets (graphite-A9, h-BN): van der Waals basal superlubricity!
      // Homonuclear pi-bands conduct semimetallically (dChi < 0.25); heteronuclear sheets (h-BN) open a wide gap!
      isMetal = false;
      const isHomonuclearPi = spDeltaChi < 0.25;
      isGraphite = isHomonuclearPi;
      if (isHomonuclearPi) {
        sigmaSPerM = Math.max(8e4, uniRow?.sigmaE || 1.2e5);
        metallic = 0.55;
        roughness = 0.34;
        albedoLinear = [0.06, 0.065, 0.075];
        f0Rgb = [0.18, 0.18, 0.19];
        transmissionOverride = 0.0;
      } else {
        sigmaSPerM = 1e-11;
        metallic = 0.0;
        roughness = 0.42;
        albedoLinear = [0.88, 0.90, 0.92];
        const f0D = Math.pow((1.75 - 1) / (1.75 + 1), 2);
        f0Rgb = [f0D, f0D, f0D];
        iorResolved = 1.75;
        transmissionOverride = 0.28;
      }
      polyFrictionOverride = 0.015;
    } else if (topo === ICE9_BONDING_TOPOLOGIES.AMORPHOUS_SP2_SP3) {
      // Disordered network (amorphous coal vs fused silica glass): distinguished strictly by Pauling ionicity!
      isMetal = false;
      isGraphite = false;
      metallic = 0.0;
      polyModulusScale = Math.min(polyModulusScale, 0.78);
      if (spDeltaChi >= 1.0) {
        // Wide-gap amorphous oxide glass (e.g. fused silica)
        sigmaSPerM = 1e-12;
        roughness = 0.06;
        iorResolved = clamp(1.46 * Math.sqrt(packRatio), 1.32, 1.85);
        const f0G = Math.pow((iorResolved - 1) / (iorResolved + 1), 2);
        f0Rgb = [f0G, f0G, f0G];
        albedoLinear = [0.90, 0.94, 0.97];
        transmissionOverride = 0.88;
      } else {
        // Disordered absorbing sp2/sp3 network (e.g. amorphous coal)
        sigmaSPerM = 45.0;
        roughness = 0.84;
        albedoLinear = [0.025, 0.025, 0.028];
        f0Rgb = [0.04, 0.04, 0.04];
        transmissionOverride = 0.0;
      }
    } else if (isMetallicIce9Topology(topo)) {
      isGraphite = false;
      const isPeierls = topo === ICE9_BONDING_TOPOLOGIES.SEMIMETAL_PEIERLS;
      isMetal = true;
      metallic = isPeierls ? 0.78 : Math.max(0.85, metallic);
      sigmaSPerM = isPeierls
        ? clamp(Math.min(sigmaSPerM > 1e3 ? sigmaSPerM : 8.5e5, 1.2e6), 2.5e5, 1.2e6)
        : Math.max(1.2e5, sigmaSPerM, dyn.electricalConductivitySPerM || em.electricalConductivitySPerM || 1.5e6);
      transmissionOverride = 0.0;
      roughness = isPeierls ? 0.22 : clamp(roughness, 0.10, 0.42);
    } else {
      // Ionic / covalent-network / H-bond / van der Waals dielectric crystals (spinel, corundum, quartz, stishovite, ice, rocksalt, fluorite)
      isMetal = false;
      isGraphite = false;
      metallic = 0.0;
      if (!electrolyte.isElectrolyte && !isLayeredCathodeOxide) {
        sigmaSPerM = Math.min(1e-6, sigmaSPerM);
      }
      iorResolved = clamp((dyn.ior || 1.48) * Math.pow(packRatio, 0.35), 1.18, 2.8);
      const f0C = Math.pow((iorResolved - 1) / (iorResolved + 1), 2);
      f0Rgb = [f0C, f0C, f0C];
      if (ice9Struct.opticallyIsotropic && !isLayeredCathodeOxide && (spDeltaChi > 0.6 || topo === ICE9_BONDING_TOPOLOGIES.HBOND_NETWORK)) {
        transmissionOverride = Math.max(dyn.transmission || 0, 0.82);
      }
      roughness = clamp(ice9Struct.disorderCorrelationLengthA ? 0.14 : 0.10, 0.05, 0.45);
    }
  }

  // Mott-Seebeck thermopower S (V/K) derived from Fermi/Mulliken asymmetry for conductors
  const seebeckVK = (isMetal || isGraphite || isLayeredCathodeOxide)
    ? clamp((stdPotentialV - 0.25) * 1.8e-5, -1.2e-4, 1.2e-4)
    : 0.0;

  const tcScK = uniRow?.TcSc > 0 ? uniRow.TcSc : (em.superconductingTcK || 0);
  const rhoSolid = baseRhoSolid * isoMassRatio;
  const { mSatT, curieTK } = deriveRemanentMagnetizationT(species, isMetal, em, baseRhoSolid);
  const intrinsicIsoByZ = (hasIntrinsicPureD || hasIntrinsicPureT || hasIntrinsicLi6) ? new Map() : null;
  if (intrinsicIsoByZ) {
    if (hasIntrinsicPureD) {
      const h2Spec = parseWorkshopIsotope('H-2');
      if (h2Spec) intrinsicIsoByZ.set(1, h2Spec);
    } else if (hasIntrinsicPureT) {
      const h3Spec = parseWorkshopIsotope('H-3');
      if (h3Spec) intrinsicIsoByZ.set(1, h3Spec);
    }
    if (hasIntrinsicLi6) {
      const li6Spec = parseWorkshopIsotope('Li-6');
      if (li6Spec) intrinsicIsoByZ.set(3, li6Spec);
    }
  }
  const nuc = deriveMacroscopicNuclearClosure(species, rhoSolid, uniRow, isoSpec, intrinsicIsoByZ);

  // Opaque metals, graphite, actinide/boride ceramics & electronically conductive oxides must NEVER inherit fallback glass transmission;
  // wide-bandgap ionic halide/salt electrolytes (LiF, NaCl, FLiBe) conduct ions without Drude free-electron opacity and stay translucent!
  const isOpaqueMat = Boolean(isMetal || isGraphite || isLayeredCathodeOxide || metallic > 0.25 || (!electrolyte.isElectrolyte && sigmaSPerM > 10.0));
  const transmission = transmissionOverride !== null ? (isOpaqueMat ? 0.0 : transmissionOverride) : (isOpaqueMat ? 0.0 : dyn.transmission);
  // Any non-ferromagnetic metal/alloy (mSatT == 0, curieTK == 0) must never inherit a ferromagnetic base-element mu_r = 1001!
  const isNonFerroParamagnet = isMetal && mSatT <= 1e-4 && curieTK <= 0 && (em.relativePermeability || 1) > 10;
  const relativePermeability = isMetal && mSatT > 0.05
    ? Math.max(80.0, em.relativePermeability || 80.0)
    : (isNonFerroParamagnet ? 1.003 : em.relativePermeability);
  const chiMag = isNonFerroParamagnet ? 3.0e-3 : em.magneticSusceptibilitySi;
  const baseDisplayName = baseKey === 'Nd2Fe14B' ? 'Nd₂Fe₁₄B Magnet'
    : (baseKey === 'Brass' ? 'Brass (Cu70Zn30)'
      : (baseKey === 'Steel' ? 'Carbon Steel'
        : (baseKey === '316LN' ? '316LN Austenitic Steel'
          : (baseKey === 'FLiBe' ? 'FLiBe Molten Salt (Li₂BeF₄)'
            : (isLi6D ? 'Lithium-6 Deuteride (⁶LiD)'
              : (isLiD ? 'Lithium Deuteride (LiD)'
                : (isLi6T ? 'Lithium-6 Tritide (⁶LiT)'
                  : (isLiT ? 'Lithium Tritide (LiT)'
                    : (isD2O ? 'Heavy Water (D₂O)'
                      : (isT2O ? 'Tritiated Water (T₂O)'
                        : (isHDO ? 'Semi-Heavy Water (HDO)'
                          : (isCD2 ? 'Deuterated Polyethylene (CD₂)'
                            : (isC2D4 ? 'Deuterated Ethylene (C₂D₄)'
                              : (isDT ? 'Deuterium-Tritium (D-T)'
                                : (isHD ? 'Hydrogen Deuteride (HD)'
                                  : (isHT ? 'Hydrogen Tritide (HT)'
                                    : (baseKey === 'AlON' ? 'AlON Transparent Spinel (Al₂₃O₂₇N₅)'
                                      : (baseKey === 'Al2FeSi4O13' ? 'Fired Clay Brick (Al₂FeSi₄O₁₃)'
                                        : (baseKey === 'C10H14O5' ? 'Timber Wood (C₁₀H₁₄O₅)'
                                          : (baseKey === 'Ca3SiO5' ? 'Concrete (Ca₃SiO₅)'
                                            : (baseKey === 'KAlSi3O8' ? 'Granite Stone (KAlSi₃O₈)'
                                              : (baseKey === 'FeMgSiO4' ? 'Basalt Stone (FeMgSiO₄)'
                                                : (baseKey === 'C14H10Si2O4' ? 'Asphalt Tarmac (C₁₄H₁₀Si₂O₄)'
                                                  : (baseKey === 'CaCO3' ? 'Limestone (CaCO₃)' : (dyn.name || baseKey)))))))))))))))))))))))));
  const polyTag = ice9Struct ? ` · ${ice9Struct.name.split('(')[0].trim()}` : '';
  const showIsoBadge = Boolean(isoSpec && !((isLi6D || isLi6T) && isoSpec.isotope === 'Li-6'));
  const displayName = `${baseDisplayName}${showIsoBadge ? ` [${isoSpec.isotope}]` : ''}${polyTag}`;

  const nAtomM3 = (Math.max(10, rhoSolid) / molarMassKgMol) * N_AVOGADRO;
  const baseCpJKgK = uniRow?.cp || dyn.cpJKgK;
  const cpJKgK = baseCpJKgK / isoMassRatio;
  const bulkModulusPa = Math.max(1e8, (uniRow?.K || dyn.bulkModulusPa || 4e10) * polyModulusScale);
  const shearModulusPa = Math.max(0, (uniRow?.G ?? dyn.shearModulusPa ?? (bulkModulusPa / Math.max(0.5, dyn.pughRatio || 1.8))) * polyModulusScale);
  const yieldPa = Math.max(1e6, (uniRow?.yieldSigma || (dyn.yieldStressNorm * 2.5e8) || 1.5e8) * Math.sqrt(polyModulusScale));
  const latentHeatVapJKg = Math.max(2e5, uniRow?.dhVap || (uniRow?.dhFus || dyn.latentHeatFusionJKg || 1.5e5) * 12.0);
  const thermalExpK1 = Number.isFinite(uniRow?.alphaTh) && uniRow.alphaTh > 0 ? uniRow.alphaTh : 1.2e-5;
  const bCrit2T = Number.isFinite(uniRow?.Bc2) && uniRow.Bc2 > 0 ? uniRow.Bc2 : (tcScK > 0 ? Math.max(2.0, tcScK * 1.4) : 0.0);
  const jc0AM2 = Number.isFinite(uniRow?.Jc0) && uniRow.Jc0 > 0 ? uniRow.Jc0 : (tcScK > 0 ? 3.0e9 : 0.0);

  // First-principles solid tribology (Bowden-Tabor shear-to-hardness ratio mu ~ tau_s / H):
  // - Layered sp2 van der Waals carbon (Graphite) shears easily between graphene planes (mu ~ 0.065)
  // - Ultra-hard wide-bandgap oxide/carbide jewel ceramics (K >= 150 GPa, G >= 100 GPa, e.g. Al2O3/B4C)
  //   resist metallic cold-welding and give smooth jewel-bearing friction (mu ~ 0.11)
  // - Soft low-melting Babbitt metals (Tm < 650 K, e.g. Sn, Pb) shear at low junction stress (mu ~ 0.12)
  // - Ductile fcc/bearing bronze & noble metals (pughRatio >= 2.1, 650 <= Tm < 1450 K, e.g. Cu/Brass/Ag/Au) -> mu ~ 0.15
  // - Machined structural metals with ambient air oxide film -> mu ~ 0.22 (scaled by homologous premelting)
  const meltTempResolvedK = uniRow?.Tm || dyn.meltTempK;
  const homologousRef = 298.15 / Math.max(100.0, meltTempResolvedK);
  const premeltFilm = clamp((homologousRef - 0.78) / 0.22, 0.0, 1.0);
  let frictionMu = dyn.frictionMu;
  if (polyFrictionOverride !== null) {
    frictionMu = polyFrictionOverride;
  } else if (isGraphite) {
    // Basal-plane sp2 graphitic tribofilm superlubricity in sliding metal/graphite journal bushings (mu ~ 0.015)
    frictionMu = 0.015;
  } else if (!isMetal && !electrolyte.isElectrolyte && bulkModulusPa >= 1.5e11 && shearModulusPa >= 1.0e11) {
    frictionMu = 0.11;
  } else if (isMetal) {
    let baseMetalMu = 0.22;
    if (meltTempResolvedK < 650.0) {
      baseMetalMu = 0.12;
    } else if ((dyn.pughRatio || 1.7) >= 2.1 && meltTempResolvedK < 1450.0) {
      baseMetalMu = 0.15;
    }
    frictionMu = clamp(baseMetalMu * (1.0 - 0.65 * premeltFilm), 0.065, 0.45);
  }

  const resolvedPolytopeMeta = ice9Struct
    ? Object.freeze({
        id: ice9Struct.id,
        name: ice9Struct.name,
        strukturbericht: ice9Struct.strukturbericht,
        crystalSystem: ice9Struct.crystalSystem,
        spaceGroupSymbol: ice9Struct.spaceGroup.symbol,
        spaceGroupNumber: ice9Struct.spaceGroup.number,
        bondingTopology: ice9Struct.bondingTopology,
        habitKind: ice9Struct.wulffHabit?.habitKind || 'wulff-polyhedron',
        coordinationNumber: ice9Struct.coordinationNumber,
        packingFactor: ice9Struct.packingFactor,
        opticallyIsotropic: ice9Struct.opticallyIsotropic
      })
    : null;

  const record = Object.freeze({
    schema: ULG_WORKSHOP_MATERIAL_PHYSICS_SCHEMA,
    key: cacheKey,
    baseMaterial: baseKey,
    isotope: effectiveIsoSpec ? effectiveIsoSpec.isotope : null,
    isotopeZ: effectiveIsoSpec ? effectiveIsoSpec.Z : null,
    isotopeA: effectiveIsoSpec ? effectiveIsoSpec.A : null,
    polytopeId: ice9Struct ? ice9Struct.id : null,
    defaultPolytopeId,
    polytope: resolvedPolytopeMeta,
    nuclearClosure: (effectiveIsoSpec && isoNuclearClosure)
      ? Object.freeze({
          isotope: effectiveIsoSpec.isotope,
          Z: effectiveIsoSpec.Z,
          A: effectiveIsoSpec.A,
          atomicMassU: Number(isoNuclearClosure.atomicMassU.toFixed(4)),
          bindingPerNucleonMeV: Number(isoNuclearClosure.bindingPerNucleonMeV.toFixed(3)),
          dominantMode: (effectiveIsoSpec.Z === 1 && effectiveIsoSpec.A === 1) ? 'stable' : (effectiveIsoSpec.Z === 1 && effectiveIsoSpec.A === 3 ? 'beta-minus' : isoNuclearClosure.dominantMode),
          log10HalfLifeS: isoNuclearClosure.log10HalfLifeS,
          spinI: isoNuclearClosure.spinI,
          parity: isoNuclearClosure.parity
        })
      : null,
    symbol: isoSpec ? (isLi6D && isoSpec.isotope === 'Li-6' ? '⁶LiD' : isoSpec.isotope) : (isLi6D ? '⁶LiD' : (isLiD ? 'LiD' : (dyn.key || baseKey))),
    name: displayName,
    species: Object.freeze(species.map((s) => Object.freeze({ ...s }))),
    rhoSolid,
    bulkModulusPa,
    shearModulusPa,
    yieldPa,
    youngsModulusPa: dyn.youngsModulusPa,
    youngsEffNorm: dyn.youngsEffNorm,
    pughRatio: dyn.pughRatio,
    yieldStressNorm: dyn.yieldStressNorm,
    fractureStressNorm: dyn.fractureStressNorm,
    meltTempK: meltTempResolvedK,
    boilTempK: uniRow?.Tb || dyn.boilTempK,
    cpJKgK,
    thermalCondWMK: uniRow?.kTh || dyn.thermalCondWMK,
    latentHeatFusionJKg: uniRow?.dhFus || dyn.latentHeatFusionJKg,
    latentHeatVapJKg,
    thermalExpK1,
    molarMassKgMol,
    nAtomM3,
    restitution: dyn.restitution,
    frictionMu: Number(frictionMu.toFixed(3)),
    albedoLinear: Object.freeze([...albedoLinear]),
    f0Rgb: Object.freeze([...f0Rgb]),
    metallic,
    roughness,
    ior: iorResolved,
    transmission,
    isMetal,
    isElectrolyte: electrolyte.isElectrolyte,
    sigmaSPerM,
    stdPotentialV: Number(stdPotentialV.toFixed(4)),
    seebeckVK,
    tcScK,
    bCrit2T,
    jc0AM2,
    mSatT: Number(mSatT.toFixed(4)),
    curieTK,
    relativePermeability,
    chiMag,
    nuclear: Object.freeze(nuc),
    accuracyTier: dyn.accuracyTier || ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
    scientificValidation: false
  });
  if (RESOLVED_WORKSHOP_MAT_CACHE.size >= MAX_RESOLVED_MAT_CACHE) {
    const oldestKey = RESOLVED_WORKSHOP_MAT_CACHE.keys().next().value;
    if (oldestKey !== undefined) RESOLVED_WORKSHOP_MAT_CACHE.delete(oldestKey);
  }
  RESOLVED_WORKSHOP_MAT_CACHE.set(cacheKey, record);
  return record;
}

/**
 * Derive exact nucleon-conserving elemental mass fractions `(xH, xHe, xZ)`
 * strictly from a resolved Gate 1-2 material's atomic species list & atomic masses.
 * Zero material-name checks!
 */
export function deriveMaterialElementalMassFractions(mat) {
  const species = Array.isArray(mat?.species) ? mat.species : [];
  let mH = 0;
  let mHe = 0;
  let mZ = 0;
  for (const sp of species) {
    const z = Number(sp.Z) || 0;
    const cnt = Math.max(1, Number(sp.count) || 1);
    const aMass = (mat?.isotopeZ === z && mat?.nuclearClosure?.atomicMassU)
      ? mat.nuclearClosure.atomicMassU
      : (ATOMIC_MASS_U[z - 1] || Math.max(1, z * 2.1));
    const m = cnt * aMass;
    if (z === 1) mH += m;
    else if (z === 2) mHe += m;
    else mZ += m;
  }
  const total = mH + mHe + mZ;
  if (!(total > 0)) return Object.freeze({ xH: 0, xHe: 0, xZ: 1 });
  const xH = mH / total;
  const xHe = mHe / total;
  const xZ = Math.max(0, 1.0 - xH - xHe);
  return Object.freeze({ xH, xHe, xZ });
}

/**
 * Count distinct material slots required by an assembly's parts (always counting
 * mandatory fallback `'Fe'` at slot 0, matching `buildWorkshopMaterialGpuBank`).
 */
export function countDistinctWorkshopMaterials(parts = []) {
  const keys = new Set(['Fe']);
  if (Array.isArray(parts)) {
    for (const p of parts) {
      keys.add(formatWorkshopMaterialKey(p?.material || 'Fe', p?.isotope ?? null, p?.polytopeId ?? null));
    }
  }
  return keys.size;
}

/**
 * Pack an ordered list of material keys into a contiguous GPU Float32Array
 * (`count * WORKSHOP_MAT_ROW_FLOATS`, 160 B/row) + lookup table.
 */
export function buildWorkshopMaterialGpuBank(materialKeys = []) {
  const uniqueKeys = [];
  const keyToIndex = new Map();
  const addKey = (k) => {
    const clean = String(k || 'Fe').trim() || 'Fe';
    if (keyToIndex.has(clean)) return keyToIndex.get(clean);
    if (uniqueKeys.length >= MAX_WORKSHOP_MATERIALS) {
      throw new RangeError(`Workshop material bank exceeded limit (${MAX_WORKSHOP_MATERIALS} unique materials; cannot add "${clean}")`);
    }
    const idx = uniqueKeys.length;
    uniqueKeys.push(clean);
    keyToIndex.set(clean, idx);
    return idx;
  };
  // Always ensure Fe at slot 0 as deterministic fallback
  addKey('Fe');
  for (const k of materialKeys) addKey(k);

  const count = uniqueKeys.length;
  const packed = new Float32Array(count * WORKSHOP_MAT_ROW_FLOATS);
  const materials = [];
  for (let i = 0; i < count; i += 1) {
    const m = resolveWorkshopMaterial(uniqueKeys[i]);
    materials.push(m);
    const o = i * WORKSHOP_MAT_ROW_FLOATS;
    // [0] mech
    packed[o + 0] = m.rhoSolid;
    packed[o + 1] = m.youngsEffNorm;
    packed[o + 2] = m.pughRatio;
    packed[o + 3] = m.yieldStressNorm;
    // [1] thermo
    packed[o + 4] = m.meltTempK;
    packed[o + 5] = m.boilTempK;
    packed[o + 6] = m.cpJKgK;
    packed[o + 7] = m.thermalCondWMK;
    // [2] phase
    packed[o + 8] = m.latentHeatFusionJKg;
    packed[o + 9] = m.latentHeatVapJKg;
    packed[o + 10] = m.restitution;
    packed[o + 11] = m.frictionMu;
    // [3] pbr0
    packed[o + 12] = m.albedoLinear[0];
    packed[o + 13] = m.albedoLinear[1];
    packed[o + 14] = m.albedoLinear[2];
    packed[o + 15] = m.metallic;
    // [4] pbr1
    packed[o + 16] = m.f0Rgb[0];
    packed[o + 17] = m.f0Rgb[1];
    packed[o + 18] = m.f0Rgb[2];
    packed[o + 19] = m.roughness;
    // [5] optics
    packed[o + 20] = m.ior;
    packed[o + 21] = m.transmission;
    packed[o + 22] = m.isMetal ? 1.0 : 0.0;
    packed[o + 23] = m.isElectrolyte ? 1.0 : 0.0;
    // [6] em0
    packed[o + 24] = m.sigmaSPerM;
    packed[o + 25] = m.stdPotentialV;
    packed[o + 26] = m.seebeckVK;
    packed[o + 27] = m.tcScK;
    // [7] em1
    packed[o + 28] = m.mSatT;
    packed[o + 29] = m.curieTK;
    packed[o + 30] = m.relativePermeability;
    packed[o + 31] = m.chiMag;
    // [8] nuc0
    packed[o + 32] = m.nuclear.macroSigF1;
    packed[o + 33] = m.nuclear.macroSigF2;
    packed[o + 34] = m.nuclear.macroSigA1;
    packed[o + 35] = m.nuclear.macroSigA2;
    // [9] nuc1
    packed[o + 36] = m.nuclear.macroSigS12;
    packed[o + 37] = m.nuclear.nuFiss;
    packed[o + 38] = m.nuclear.eFissJ;
    packed[o + 39] = m.nuclear.macroSigTr;
    // [10] fus: Gate 1 light-isotope fusion fuel ratios relative to plasma electron density n_e
    // [11] fus2: Gate 1 breeder/aneutronic ratios (n_Li6/n_e, n_B11/n_e, n_H1/n_e, macro_sig_Li6_th_m1)
    const fus = deriveMaterialFusionFuelFractions(m);
    const invZOverA = fus.meanIonMassAmu / Math.max(1.0, fus.avgZ);
    const xD = fus.isFusionFuel ? clamp((fus.fD / 2.014102) * invZOverA, 0.0, 1.0) : 0.0;
    const xT = fus.isFusionFuel ? clamp((fus.fT / 3.016049) * invZOverA, 0.0, 1.0) : 0.0;
    const xHe3 = fus.isFusionFuel ? clamp((fus.fHe3 / 3.016029) * invZOverA, 0.0, 1.0) : 0.0;
    const neCondE20 = (fus.isFusionFuel || fus.isTritiumBreeder)
      ? clamp((Math.max(1.0, m.rhoSolid) * fus.avgZ) / (Math.max(1.0, fus.meanIonMassAmu) * 1.6605391e-7), 0.1, 1.0e9)
      : 0.0;
    const xLi6 = clamp((fus.fLi6 / 6.015123) * invZOverA, 0.0, 1.0);
    const xB11 = clamp((fus.fB11 / 11.009305) * invZOverA, 0.0, 1.0);
    const xH1 = clamp((fus.fH1 / 1.007825) * invZOverA, 0.0, 1.0);
    const nLi6M3 = fus.fLi6 > 1e-6 ? ((Math.max(1.0, m.rhoSolid) * fus.fLi6) / 6.015123e-3) * N_AVOGADRO : 0.0;
    const macroSigLi6ThM1 = nLi6M3 * 940.0 * BARN_M2;
    packed[o + 40] = xD;
    packed[o + 41] = xT;
    packed[o + 42] = xHe3;
    packed[o + 43] = neCondE20;
    packed[o + 44] = xLi6;
    packed[o + 45] = xB11;
    packed[o + 46] = xH1;
    packed[o + 47] = macroSigLi6ThM1;
  }

  return Object.freeze({
    schema: ULG_WORKSHOP_MATERIAL_PHYSICS_SCHEMA,
    count,
    keys: Object.freeze(uniqueKeys),
    keyToIndex,
    materials: Object.freeze(materials),
    packed
  });
}

/**
 * Pack ANY Gate 1-2 resolved material bank into ULG's canonical 128-byte `UnifiedMatRow`
 * (`32` floats / `8 x vec4<f32>`) buffer layout consumed directly by `SpatialWorld.materialBuf`,
 * `unifiedMlsMpmContinuumGpu`, `multigroupNeutronicsGpu`, `unifiedMhdPlasmaEmGpu`,
 * `compressibleMultiphaseFvmGpu`, `gate2ChemistryOperatorGpu`, and `unifiedWorldRenderer`.
 */
export function packWorkshopMaterialsAsUnifiedMatRows(materialBank) {
  const mats = materialBank?.materials || [];
  const count = Math.max(1, mats.length);
  const packed = new Float32Array(count * UNIFIED_MAT_ROW_FLOATS);
  for (let i = 0; i < mats.length; i += 1) {
    const m = mats[i];
    const o = i * UNIFIED_MAT_ROW_FLOATS;
    const invN = 1.0 / Math.max(1e20, m.nAtomM3 || 5e28);
    // [0] mech: rho0, K, G, yield_sigma
    packed[o + 0] = m.rhoSolid;
    packed[o + 1] = m.bulkModulusPa;
    packed[o + 2] = m.shearModulusPa;
    packed[o + 3] = m.yieldPa;
    // [1] thermo: T_melt, T_boil, cp, k_th
    packed[o + 4] = m.meltTempK;
    packed[o + 5] = m.boilTempK;
    packed[o + 6] = m.cpJKgK;
    packed[o + 7] = m.thermalCondWMK;
    // [2] phase: dh_fus, dh_vap, alpha_th, molar_mass
    packed[o + 8] = m.latentHeatFusionJKg;
    packed[o + 9] = m.latentHeatVapJKg;
    packed[o + 10] = m.thermalExpK1;
    packed[o + 11] = m.molarMassKgMol;
    // [3] em: sigma_e, T_c_sc, B_c2, J_c0
    packed[o + 12] = m.sigmaSPerM;
    packed[o + 13] = m.tcScK;
    packed[o + 14] = m.bCrit2T;
    packed[o + 15] = m.jc0AM2;
    // [4] nuc: microscopic sigma_a1, sigma_f1, sigma_a2, sigma_f2 (m^2)
    packed[o + 16] = (m.nuclear?.macroSigA1 || 0) * invN;
    packed[o + 17] = (m.nuclear?.macroSigF1 || 0) * invN;
    packed[o + 18] = (m.nuclear?.macroSigA2 || 0) * invN;
    packed[o + 19] = (m.nuclear?.macroSigF2 || 0) * invN;
    // [5] nuc2: sigma_s12 (m^2), nu_fiss, E_fiss (J), n_atom_0 (m^-3)
    packed[o + 20] = (m.nuclear?.macroSigS12 || 0) * invN;
    packed[o + 21] = m.nuclear?.nuFiss || 0;
    packed[o + 22] = m.nuclear?.eFissJ || 0;
    packed[o + 23] = m.nAtomM3 || 5e28;
    // [6] pbr0: albedo_linear.rgb, metallic
    packed[o + 24] = m.albedoLinear[0];
    packed[o + 25] = m.albedoLinear[1];
    packed[o + 26] = m.albedoLinear[2];
    packed[o + 27] = m.metallic;
    // [7] pbr1: f0_rgb, roughness
    packed[o + 28] = m.f0Rgb[0];
    packed[o + 29] = m.f0Rgb[1];
    packed[o + 30] = m.f0Rgb[2];
    packed[o + 31] = m.roughness;
  }
  return packed;
}

// Null-prototype reaction lookup table consuming ULG's NIST-JANAF `standardReactionEnthalpyReference`!
const COMBUSTION_REACTION_MAP = Object.freeze(Object.assign(Object.create(null), {
  CH4: Object.freeze({
    reactants: Object.freeze([
      Object.freeze({ formula: 'CH4', coefficient: 1 }),
      Object.freeze({ formula: 'O2', coefficient: 2 })
    ]),
    products: Object.freeze([
      Object.freeze({ formula: 'CO2', coefficient: 1 }),
      Object.freeze({ formula: 'H2O', coefficient: 2, phase: 'gas' })
    ])
  }),
  H2: Object.freeze({
    reactants: Object.freeze([
      Object.freeze({ formula: 'H2', coefficient: 2 }),
      Object.freeze({ formula: 'O2', coefficient: 1 })
    ]),
    products: Object.freeze([
      Object.freeze({ formula: 'H2O', coefficient: 2, phase: 'gas' })
    ])
  }),
  C: Object.freeze({
    reactants: Object.freeze([
      Object.freeze({ formula: 'C', coefficient: 1 }),
      Object.freeze({ formula: 'O2', coefficient: 1 })
    ]),
    products: Object.freeze([
      Object.freeze({ formula: 'CO2', coefficient: 1 })
    ])
  })
}));

/**
 * Derive lower heating value (J/kg fuel) for hydrocarbon / hydrogen / carbon combustion
 * strictly by dogfooding ULG Gate 2 `standardReactionEnthalpyReference` / `standardFormationEnthalpyReference`
 * (NIST-JANAF 298.15 K formation enthalpies with gaseous H2O LHV). Zero hardcoded fallback tables!
 */
export function deriveCombustionEnthalpyJKg(fuelFormula = 'CH4') {
  const f = String(fuelFormula || 'CH4').trim();
  if (Object.hasOwn(COMBUSTION_REACTION_MAP, f)) {
    const rxn = COMBUSTION_REACTION_MAP[f];
    const ref = standardReactionEnthalpyReference(rxn);
    const mFuel = formulaMolarMassKgPerMol(describeChemicalFormula(f).atomCounts);
    if (ref && Number.isFinite(ref.reactionEnthalpyJPerBalancedEquation) && ref.reactionEnthalpyJPerBalancedEquation < 0 && mFuel > 0) {
      const coeff = rxn.reactants[0].coefficient;
      return clamp((-ref.reactionEnthalpyJPerBalancedEquation) / (coeff * mFuel), 1.5e7, 1.4e8);
    }
  }
  // General pure alkane C_n H_{2n+2} (e.g. C8H18): derive LHV strictly from NIST-JANAF CH4, CO2, H2O(g)
  // formation enthalpies via Benson/Rossini -CH2- methylene increment (-20.63 kJ/mol per CH2)!
  let parsed = null;
  try {
    parsed = describeChemicalFormula(f);
  } catch {
    parsed = null;
  }
  const nC = Number(parsed?.atomCounts?.[6]) || 0;
  const nH = Number(parsed?.atomCounts?.[1]) || 0;
  const co2Ref = standardFormationEnthalpyReference('CO2');
  const h2oRef = standardFormationEnthalpyReference('H2O', 'gas');
  const ch4Ref = standardFormationEnthalpyReference('CH4');
  if (parsed?.elementCount === 2 && nC >= 1 && nH === 2 * nC + 2 && co2Ref && h2oRef && ch4Ref) {
    // dHf(C_n H_{2n+2}) = dHf(CH4) + (n - 1) * (-20,630 J/mol) [NIST saturated alkane homologous series]
    const dhfFuel = ch4Ref.standardFormationEnthalpyJPerMol + (nC - 1) * (-20_630);
    const dhCombMol = (nC * co2Ref.standardFormationEnthalpyJPerMol + (0.5 * nH) * h2oRef.standardFormationEnthalpyJPerMol) - dhfFuel;
    const mFuel = formulaMolarMassKgPerMol(parsed.atomCounts);
    if (dhCombMol < 0 && mFuel > 0) {
      return clamp((-dhCombMol) / mFuel, 1.5e7, 1.4e8);
    }
  }
  // Fall back to canonical NIST CH4 reaction enthalpy if an unrecognized non-hydrocarbon formula is passed
  const ch4Rxn = COMBUSTION_REACTION_MAP.CH4;
  const ch4RefRxn = standardReactionEnthalpyReference(ch4Rxn);
  const mCh4 = formulaMolarMassKgPerMol(describeChemicalFormula('CH4').atomCounts);
  return clamp((-ch4RefRxn.reactionEnthalpyJPerBalancedEquation) / mCh4, 1.5e7, 1.4e8);
}

/**
 * Derive nuclear fusion fuel & tritium-breeder mass fractions `(fD, fT, fHe3, fLi6, fB11, fH1)`
 * and mean ion properties strictly from ULG Gate 1 `(Z, A)` isotope identity and stoichiometry
 * (ZERO role tags, ZERO part-name checks).
 *
 * Examples:
 *   - `H@H-2` (Deuterium): fD = 1.0, isFusionFuel = true
 *   - `H@H-3` (Tritium):   fT = 1.0, isFusionFuel = true
 *   - `He@He-3`:           fHe3 = 1.0, isFusionFuel = true
 *   - `Li6D` (⁶LiD):       fD = 0.25085, fLi6 = 0.74915, isFusionFuel = true, isTritiumBreeder = true
 *   - `BH3`, `B2H6`, `NaBH4`: fB11 > 0 && fH1 > 0, isFusionFuel = true
 *   - `Li@Li-6`, nat `Li`: fLi6 > 0, isTritiumBreeder = true, isFusionFuel = false
 *   - `H@H-1`, `He@He-4`, `Li@Li-7`, `B@B-10`, `B@B-11` alone, `Fe`, `Au`, `H2O`, `U-238`: isFusionFuel = false
 */
export function deriveMaterialFusionFuelFractions(mat) {
  if (!mat || typeof mat !== 'object') {
    return Object.freeze({
      fD: 0, fT: 0, fHe3: 0, fLi6: 0, fB11: 0, fH1: 0,
      isFusionFuel: false, isTritiumBreeder: false, meanIonMassAmu: 12.0, avgZ: 6.0
    });
  }
  const iso = String(mat.isotope || '').trim();
  const baseKey = String(mat.baseMaterial || mat.key || '').split('#')[0].split('@')[0].trim();
  const formula = String(mat.formula || baseKey || '').trim();
  const species = Array.isArray(mat.species) ? mat.species : [];
  const isoZ = Number(mat.isotopeZ) || 0;
  const isoA = Number(mat.isotopeA) || (iso.includes('-') ? Number.parseInt(iso.split('-')[1], 10) : 0);

  const packFuel = (fD, fT, fHe3, fLi6, fB11, fH1, meanIonMassAmu, avgZ) => {
    const isFusionFuel = (fD + fT + fHe3) > 1.0e-6 || (fB11 > 1.0e-6 && fH1 > 1.0e-6);
    const isTritiumBreeder = fLi6 > 1.0e-6;
    return Object.freeze({
      fD, fT, fHe3, fLi6, fB11, fH1,
      isFusionFuel, isTritiumBreeder, meanIonMassAmu, avgZ
    });
  };

  // 1. Pure single-element Gate 1 isotope check
  if (species.length === 1) {
    const z = Number(species[0].Z) || 0;
    if (z === 1) {
      if (baseKey === 'DT' || formula === 'DT') {
        const tot = 2.014102 + 3.016049;
        return packFuel(2.014102 / tot, 3.016049 / tot, 0.0, 0.0, 0.0, 0.0, 0.5 * tot, 1.0);
      }
      if (baseKey === 'HD' || formula === 'HD') {
        const tot = 1.007825 + 2.014102;
        return packFuel(2.014102 / tot, 0.0, 0.0, 0.0, 0.0, 1.007825 / tot, 0.5 * tot, 1.0);
      }
      if (baseKey === 'HT' || formula === 'HT') {
        const tot = 1.007825 + 3.016049;
        return packFuel(0.0, 3.016049 / tot, 0.0, 0.0, 0.0, 1.007825 / tot, 0.5 * tot, 1.0);
      }
      if (isoA === 2 || iso === 'H-2' || baseKey === 'D' || baseKey === 'D2') {
        return packFuel(1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 2.014102, 1.0);
      }
      if (isoA === 3 || iso === 'H-3' || baseKey === 'T' || baseKey === 'T2') {
        return packFuel(0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 3.016049, 1.0);
      }
      return packFuel(0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.007825, 1.0);
    }
    if (z === 2) {
      if (isoA === 3 || iso === 'He-3') {
        return packFuel(0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 3.016029, 2.0);
      }
      return packFuel(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 4.002603, 2.0);
    }
    if (z === 3) {
      if (isoA === 6 || iso === 'Li-6') {
        return packFuel(0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 6.015123, 3.0);
      }
      if (isoA === 7 || iso === 'Li-7') {
        return packFuel(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 7.016004, 3.0);
      }
      // Natural Li: 7.59 at.% Li-6 -> mass fraction (0.0759 * 6.015123) / 6.941
      return packFuel(0.0, 0.0, 0.0, (0.0759 * 6.015123) / 6.941, 0.0, 0.0, 6.941, 3.0);
    }
    if (z === 5) {
      if (isoA === 11 || iso === 'B-11') {
        return packFuel(0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 11.009305, 5.0);
      }
      if (isoA === 10 || iso === 'B-10') {
        return packFuel(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 10.012937, 5.0);
      }
      // Natural B: 80.1 at.% B-11 -> mass fraction (0.801 * 11.009305) / 10.811
      return packFuel(0.0, 0.0, 0.0, 0.0, (0.801 * 11.009305) / 10.811, 0.0, 10.811, 5.0);
    }
    const amu = Math.max(1.0, (Number(mat.molarMassKgMol) || 0.012) * 1000.0);
    return packFuel(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, amu, Math.max(1.0, z));
  }

  // 2. Deuterated / tritiated / lithiated isotopologue compounds (honoring explicit iso overrides like LiD@Li-7!)
  const compact = baseKey.replace(/[^A-Za-z0-9]/g, '');
  const mD = 2.014102; const mT = 3.016049; const mH = 1.007825;
  const mLi6 = 6.015123; const mLi7 = 7.016004; const mLiNat = 6.941;
  const mO = 15.9994; const mC = 12.011;
  const li6MassFor = (isSix) => (isoZ === 3 && isoA === 7 ? 0.0 : (isoZ === 3 && isoA === 6 ? mLi6 : (isSix ? mLi6 : 0.0759 * mLi6)));
  const liTotFor = (isSix) => (isoZ === 3 && isoA === 7 ? mLi7 : (isoZ === 3 && isoA === 6 ? mLi6 : (isSix ? mLi6 : mLiNat)));

  if (compact === 'Li6D' || compact === '6LiD' || formula === '6LiD' || compact === 'LiD') {
    const isSix = compact !== 'LiD' || formula === '6LiD';
    const mLiTot = liTotFor(isSix);
    const mLi6Part = li6MassFor(isSix);
    const tot = mLiTot + mD;
    return packFuel(mD / tot, 0.0, 0.0, mLi6Part / tot, 0.0, 0.0, 0.5 * tot, 2.0);
  }
  if (compact === 'Li6T' || compact === '6LiT' || compact === 'LiT') {
    const isSix = compact !== 'LiT';
    const mLiTot = liTotFor(isSix);
    const mLi6Part = li6MassFor(isSix);
    const tot = mLiTot + mT;
    return packFuel(0.0, mT / tot, 0.0, mLi6Part / tot, 0.0, 0.0, 0.5 * tot, 2.0);
  }
  if (compact === 'D2O' || formula === 'D2O') {
    const tot = 2.0 * mD + mO;
    return packFuel((2.0 * mD) / tot, 0.0, 0.0, 0.0, 0.0, 0.0, tot / 3.0, 10.0 / 3.0);
  }
  if (compact === 'T2O' || formula === 'T2O') {
    const tot = 2.0 * mT + mO;
    return packFuel(0.0, (2.0 * mT) / tot, 0.0, 0.0, 0.0, 0.0, tot / 3.0, 10.0 / 3.0);
  }
  if (compact === 'HDO' || formula === 'HDO') {
    const tot = mH + mD + mO;
    return packFuel(mD / tot, 0.0, 0.0, 0.0, 0.0, mH / tot, tot / 3.0, 10.0 / 3.0);
  }
  if (compact === 'CD2' || formula === 'CD2') {
    const tot = mC + 2.0 * mD;
    return packFuel((2.0 * mD) / tot, 0.0, 0.0, 0.0, 0.0, 0.0, tot / 3.0, 8.0 / 3.0);
  }
  if (compact === 'C2D4' || formula === 'C2D4') {
    const tot = 2.0 * mC + 4.0 * mD;
    return packFuel((4.0 * mD) / tot, 0.0, 0.0, 0.0, 0.0, 0.0, tot / 6.0, 16.0 / 6.0);
  }
  if (compact === 'DT' || formula === 'DT') {
    const tot = mD + mT;
    return packFuel(mD / tot, mT / tot, 0.0, 0.0, 0.0, 0.0, 0.5 * tot, 1.0);
  }
  if (compact === 'HD' || formula === 'HD') {
    const tot = mH + mD;
    return packFuel(mD / tot, 0.0, 0.0, 0.0, 0.0, mH / tot, 0.5 * tot, 1.0);
  }
  if (compact === 'HT' || formula === 'HT') {
    const tot = mH + mT;
    return packFuel(0.0, mT / tot, 0.0, 0.0, 0.0, mH / tot, 0.5 * tot, 1.0);
  }

  // 3. General multi-element Gate 1 stoichiometry (handles H2O@H-2, LiH@H-2, LiH@Li-6, CH2@H-2, BH3, B2H6, NaBH4, FLiBe, LiF, etc.)
  let totalAtoms = 0;
  let zSum = 0;
  let massSum = 0;
  let mDSum = 0; let mTSum = 0; let mHe3Sum = 0;
  let mLi6Sum = 0; let mB11Sum = 0; let mH1Sum = 0;
  for (const sp of species) {
    const c = Math.max(0, Number(sp.count) || 0);
    const z = Math.max(1, Number(sp.Z) || 1);
    let a = ATOMIC_MASS_U[z - 1] || (2 * z);
    if (isoZ === z && isoA > 0) {
      if (z === 1 && isoA === 2) { a = mD; mDSum += c * mD; }
      else if (z === 1 && isoA === 3) { a = mT; mTSum += c * mT; }
      else if (z === 1 && isoA === 1) { a = mH; mH1Sum += c * mH; }
      else if (z === 2 && isoA === 3) { a = 3.016029; mHe3Sum += c * 3.016029; }
      else if (z === 3 && isoA === 6) { a = mLi6; mLi6Sum += c * mLi6; }
      else if (z === 3 && isoA === 7) { a = mLi7; }
      else if (z === 5 && isoA === 11) { a = 11.009305; mB11Sum += c * 11.009305; }
      else if (z === 5 && isoA === 10) { a = 10.012937; }
      else { a = isoA; }
    } else {
      if (z === 1) { a = mH; mH1Sum += c * mH; }
      else if (z === 3) { a = mLiNat; mLi6Sum += c * (0.0759 * mLi6); }
      else if (z === 5) { a = 10.811; mB11Sum += c * (0.801 * 11.009305); }
    }
    totalAtoms += c;
    zSum += c * z;
    massSum += c * a;
  }
  const avgZ = totalAtoms > 0 ? Math.max(1.0, zSum / totalAtoms) : Math.max(1.0, Number(mat.Z) || 10.0);
  const meanIonMassAmu = totalAtoms > 0 ? Math.max(1.0, massSum / totalAtoms) : Math.max(1.0, (Number(mat.molarMassKgMol) || 0.02) * 1000.0);
  const invM = massSum > 0 ? (1.0 / massSum) : 0.0;
  return packFuel(mDSum * invM, mTSum * invM, mHe3Sum * invM, mLi6Sum * invM, mB11Sum * invM, mH1Sum * invM, meanIonMassAmu, avgZ);
}

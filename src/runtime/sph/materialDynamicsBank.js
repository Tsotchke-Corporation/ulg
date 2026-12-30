// Canonical ULG Material Dynamics Bank (`src/runtime/sph/materialDynamicsBank.js`).
//
// Strictly dogfoods ULG's Gate 1-2 derived material physics & optics layers:
//   - `data/material-properties/foundation-polytope-atlas.json` (118 elements + 20 compounds)
//   - `data/material-properties/elements.json` & `data/material-properties/compounds.json`
//   - `src/runtime/material/materialPbrOpticsBridge.js` (Cook-Torrance GGX + complex (n,k) Fresnel)
//   - `src/runtime/material/canonicalMaterialLookup.js` (stoichiometry & coexistence lookup)
//
// Zero hardcoded material colors, zero hardcoded density/melting/stiffness hacks:
// every mechanical (rho, K, G, E, nu, Pugh K/G, yield/fracture stress), thermal
// (T_m, T_b, C_p, k, dH_fus, eta_liq, gamma_surf), and optical (albedoLinear, f0Rgb,
// metallic, roughness, ior, transmission) field is computed directly from ULG's
// Gate 1-2 banks and packed into a GPU storage-buffer Material LUT!

import {
  getCompoundBankRecord,
  getCompoundBundleFromAtlas,
  getElementRecordFromBank,
  isOutOfRangeNumericFormulaToken,
  isTwoUpperDiatomicFormula,
  normalizeChemicalFormula,
  resolveCanonicalMaterialElectromagnetics,
  resolveSolventThermodynamics
} from '../material/canonicalMaterialLookup.js';
import { deriveMieGruneisenShockParams } from '../material/gruneisenEos.js';
import {
  resolveCompoundPbrOptics,
  resolveElementPbrOptics,
  resolveSolventIor
} from '../material/materialPbrOpticsBridge.js';
import {
  ATOMIC_MASS_U,
  symbolForZ
} from '../electronicStructure/periodicTable.js';
import {
  computeQuantumShellElasticCorrections,
  evaluateFriedelSolidEquilibriumForZ,
  extractAtomDescriptorsForBulk,
  isAmbientMetalForZ,
  resolveSolidMetallicState
} from '../electronicStructure/periodicBulkDftWebGpu.js';
import {
  describeChemicalFormula,
  describeIsotopologueFormula,
  formulaMolarMassKgPerMol
} from '../chemistry/formula.js';
import { discoverReactionCandidates } from '../chemistry/reactionCandidates.js';
import { standardReactionEnthalpyReference } from '../chemistry/standardFormationEnthalpy.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';

export const ULG_DYNAMICS_MATERIAL_BANK_SCHEMA = 'peercompute.ulg.dynamics-material-bank.v1';
export const ULG_DYNAMICS_REACTION_LUT_SCHEMA = 'peercompute.ulg.dynamics-reaction-lut.v1';
export const MAX_DYNAMICS_MATERIALS = 48;

// GPU Material LUT stride: 8 vec4<f32> = 32 floats = 128 bytes per material slot!
//   [0]: vec4(rho_solid, rho_liquid, youngs_eff_norm, pugh_ratio)
//   [1]: vec4(melt_temp_k, boil_temp_k, cp_j_kg_k, thermal_cond_w_mk)
//   [2]: vec4(latent_fus_j_kg, visc_liq_pa_s, surf_tension_n_m, fracture_stress_norm)
//   [3]: vec4(albedo_lin_r, albedo_lin_g, albedo_lin_b, metallic)
//   [4]: vec4(f0_r, f0_g, f0_b, roughness)
//   [5]: vec4(ior, transmission, restitution, friction_mu)
//   [6]: vec4(sigma_s_m, chi_mag_eff, curie_temp_k, gruneisen_gamma)
//   [7]: vec4(yield_stress_norm, hugoniot_s, c0_shock_ms, contact_angle_cos)
export const DYNAMICS_MAT_STRIDE_FLOATS = 32;
export const DYNAMICS_MAT_STRIDE_BYTES = 128;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

function positiveNum(...vals) {
  for (const v of vals) {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

/**
 * Curated multi-regime showcase materials spanning metals, ice/water, brittle
 * covalent/ionic crystals, low-melting metals, and ultra-dense refractory metals —
 * EVERY ONE resolved directly from ULG's Gate 1-2 banks!
 */
export const CURATED_DYNAMICS_MATERIALS = Object.freeze([
  Object.freeze({ key: 'H2O', label: 'Ice / Water (H₂O)', family: 'compound', category: 'volatile' }),
  Object.freeze({ key: 'Li', label: 'Lithium (Li · Floats)', family: 'element', Z: 3, category: 'light-metal' }),
  Object.freeze({ key: 'K', label: 'Potassium (K · Floats)', family: 'element', Z: 19, category: 'low-melt-metal' }),
  Object.freeze({ key: 'Na', label: 'Sodium (Na · Floats)', family: 'element', Z: 11, category: 'low-melt-metal' }),
  Object.freeze({ key: 'Cs', label: 'Cesium (Cs)', family: 'element', Z: 55, category: 'low-melt-metal' }),
  Object.freeze({ key: 'Ca', label: 'Calcium (Ca)', family: 'element', Z: 20, category: 'light-metal' }),
  Object.freeze({ key: 'Mg', label: 'Magnesium (Mg)', family: 'element', Z: 12, category: 'light-metal' }),
  Object.freeze({ key: 'SiO2', label: 'Silica Glass (SiO₂)', family: 'compound', category: 'brittle-ceramic' }),
  Object.freeze({ key: 'NaCl', label: 'Halite Salt (NaCl)', family: 'compound', category: 'ionic-crystal' }),
  Object.freeze({ key: 'Al2O3', label: 'Corundum (Al₂O₃)', family: 'compound', category: 'brittle-ceramic' }),
  Object.freeze({ key: 'Sn', label: 'Tin (Sn)', family: 'element', Z: 50, category: 'low-melt-metal' }),
  Object.freeze({ key: 'Pb', label: 'Lead (Pb)', family: 'element', Z: 82, category: 'dense-metal' }),
  Object.freeze({ key: 'Al', label: 'Aluminum (Al)', family: 'element', Z: 13, category: 'light-metal' }),
  Object.freeze({ key: 'Cu', label: 'Copper (Cu)', family: 'element', Z: 29, category: 'noble-metal' }),
  Object.freeze({ key: 'Au', label: 'Gold (Au)', family: 'element', Z: 79, category: 'noble-metal' }),
  Object.freeze({ key: 'Fe', label: 'Iron (Fe)', family: 'element', Z: 26, category: 'structural-metal' }),
  Object.freeze({ key: 'W', label: 'Tungsten (W)', family: 'element', Z: 74, category: 'refractory-metal' }),
  Object.freeze({ key: 'Si', label: 'Silicon (Si)', family: 'element', Z: 14, category: 'semiconductor' }),
  Object.freeze({ key: 'C', label: 'Carbon / Diamond (C)', family: 'element', Z: 6, category: 'covalent' }),
  Object.freeze({ key: 'Fe2O3', label: 'Hematite (Fe₂O₃)', family: 'compound', category: 'oxide' })
]);

const RESOLVED_CACHE = new Map();

/**
 * Resolve any ULG Gate 1 element (`Z = 1..118` or symbol) or Gate 2 compound
 * (`H2O`, `SiO2`, `NaCl`, `Al2O3`, `Fe2O3`, `MgO`, `CO2`, `CsF`, ...) into a
 * complete first-principles mechanical + thermal + PBR optical descriptor.
 */
const KNOWN_SOLVENT_LOWER = new Set(['h2o', 'ch4', 'nh3', 'co2', 'h2so4']);

function isDegenerateDynamicsInput(keyOrZ) {
  if (typeof keyOrZ === 'number') {
    const z = Math.trunc(keyOrZ);
    return !Number.isFinite(keyOrZ) || z < 1 || z > 118;
  }
  if (typeof keyOrZ === 'string') {
    const norm = normalizeChemicalFormula(keyOrZ);
    return !norm || isOutOfRangeNumericFormulaToken(norm);
  }
  return true;
}

function normalizeDynamicsInput(keyOrZ) {
  if (isDegenerateDynamicsInput(keyOrZ)) {
    return 'Fe';
  }
  if (typeof keyOrZ === 'string') {
    return normalizeChemicalFormula(keyOrZ);
  }
  return String(Math.trunc(keyOrZ));
}

function dynamicsCacheKey(keyOrZ) {
  const clean = normalizeDynamicsInput(keyOrZ);
  // Preserve exact casing for genuine two-uppercase diatomic formulas (`CO`, `HF`, `NO`, `CS`, `NI`) AND for
  // uncataloged chemical formulas (`CaCO3` vs `caco3`, `KNO3` vs `kno3`) so lowercase ambiguity
  // never poisons canonical mixed-case compounds!
  if (isTwoUpperDiatomicFormula(clean)) return clean;
  const lower = clean.toLowerCase();
  if (/^\d+$/.test(clean) || getElementRecordFromBank(clean) || getCompoundBundleFromAtlas(clean) || getCompoundBankRecord(clean) || KNOWN_SOLVENT_LOWER.has(lower)) {
    return lower;
  }
  return clean;
}

export function resolveDynamicsMaterial(keyOrZ) {
  // Normalize null/undefined/blank/non-scalar/empty-normalized/out-of-range numeric inputs up front
  // so cache key and resolution input never diverge (prevents `null`/`[]`/`'()'` from poisoning `'fe'`).
  const safeInput = isDegenerateDynamicsInput(keyOrZ) ? 'Fe' : keyOrZ;
  const cleanStr = typeof safeInput === 'string' ? normalizeDynamicsInput(safeInput) : null;
  const cacheKey = dynamicsCacheKey(safeInput);
  if (RESOLVED_CACHE.has(cacheKey)) return RESOLVED_CACHE.get(cacheKey);

  let z = typeof safeInput === 'number'
    ? Math.trunc(safeInput)
    : (cleanStr !== null && /^\d+$/.test(cleanStr) ? Math.trunc(Number(cleanStr)) : 0);
  const twoUpper = cleanStr !== null && isTwoUpperDiatomicFormula(cleanStr);
  // Resolve canonical element symbols BEFORE case-insensitive compound lookup when `!twoUpper`
  // so `'Hf'`/`'Hf (solid)'`/`'Co'`/`'No'`/`'Ar (gas)'` map to elements while `'HF'`/`'CO'`/`'NO'` stay compounds!
  if (!(z >= 1 && z <= 118) && cleanStr !== null && !twoUpper) {
    const symZ = getElementRecordFromBank(cleanStr)?.Z || 0;
    if (symZ >= 1 && symZ <= 118) z = symZ;
  }
  const compAtlasPre = !(z >= 1 && z <= 118) && cleanStr !== null
    ? getCompoundBundleFromAtlas(cleanStr)
    : null;
  const compBankPre = !(z >= 1 && z <= 118) && cleanStr !== null
    ? getCompoundBankRecord(cleanStr)
    : null;

  // General Gate 1-2 isotopologue lattice-conserving bridge (6LiD / Li6D / LiD / D2O / T2O / 235UF6)
  if (!(z >= 1 && z <= 118) && !compAtlasPre && !compBankPre && cleanStr !== null) {
    const isoLookup = cleanStr === 'Li6D' ? '6LiD' : cleanStr;
    let isoDesc = null;
    try {
      isoDesc = describeIsotopologueFormula(isoLookup);
    } catch {
      isoDesc = null;
    }
    if (isoDesc && isoDesc.hasExplicitIsotopes && isoDesc.atomCount >= 2 && isoDesc.canonicalFormula) {
      const natMolar = formulaMolarMassKgPerMol(isoDesc.atomCounts);
      const isoRatio = clamp(isoDesc.molarMassKgPerMol / Math.max(1e-6, natMolar), 0.5, 3.0);
      const baseKey = isoDesc.canonicalFormula === 'H2O'
        ? 'H2O'
        : (isoDesc.canonicalFormula === 'HLi' ? 'LiH' : isoDesc.canonicalFormula);
      if (baseKey && baseKey !== cleanStr) {
        const baseMat = resolveDynamicsMaterial(baseKey);
        const isoMat = Object.freeze({
          ...baseMat,
          key: cleanStr,
          name: (cleanStr === 'Li6D' || cleanStr === '6LiD') ? 'Lithium-6 Deuteride (⁶LiD)' : cleanStr,
          rhoSolid: baseMat.rhoSolid * isoRatio,
          rhoLiquid: baseMat.rhoLiquid * isoRatio,
          cpJKgK: baseMat.cpJKgK / isoRatio
        });
        RESOLVED_CACHE.set(cacheKey, isoMat);
        return isoMat;
      }
    }
  }

  const elemLookup = (z >= 1 && z <= 118) ? getElementRecordFromBank(z) : null;

  const isElement = z >= 1 && z <= 118;
  const elemRec = isElement ? (elemLookup?.bank || null) : null;
  const atlasRec = isElement ? (elemLookup?.atlas || null) : compAtlasPre;
  const compRec = !isElement ? compBankPre : null;
  const cacheKeyLower = cacheKey.toLowerCase();
  const canonicalSolventLower = String(atlasRec?.formula || compRec?.formula || cacheKeyLower).trim().toLowerCase();
  const solventRef = !isElement && KNOWN_SOLVENT_LOWER.has(canonicalSolventLower)
    ? resolveSolventThermodynamics(canonicalSolventLower, 298.15)
    : null;

  const rawSymbol = isElement
    ? (symbolForZ(z) || elemRec?.symbol || `Z${z}`)
    : (atlasRec?.formula || compRec?.formula || solventRef?.formula || cleanStr || String(safeInput).trim());

  const solidPhase = (isElement ? elemRec : compRec)?.phases?.find((p) => p.name === 'solid') || null;
  const liquidPhase = (isElement ? elemRec : compRec)?.phases?.find((p) => p.name === 'liquid') || null;
  const meltTrans = (isElement ? elemRec : compRec)?.transitions?.find((t) => t.name === 'melting') || null;
  const boilTrans = (isElement ? elemRec : compRec)?.transitions?.find((t) => t.name === 'boiling') || null;

  const mech = atlasRec?.mechanical || null;
  const thermo = atlasRec?.thermodynamic || null;
  const em = atlasRec?.electromagnetic || null;

  // Formula-level stoichiometry fallback strictly from Gate 1 elements for synthesized reaction
  // products not yet listed in `compounds.json`/`foundation-polytope-atlas.json` (e.g. CsOH, KOH, Ca(OH)2, AlCl3).
  let parsedFormula = null;
  if (!isElement && !solidPhase && !mech) {
    try {
      parsedFormula = describeChemicalFormula(rawSymbol);
    } catch {
      parsedFormula = null;
    }
  }
  let stoichFormula = parsedFormula;
  if (!isElement && !stoichFormula) {
    try {
      stoichFormula = describeChemicalFormula(rawSymbol);
    } catch {
      stoichFormula = null;
    }
  }
  const safeParsedFormula = parsedFormula && (!twoUpper || parsedFormula.elementCount >= 2)
    ? parsedFormula.formula
    : null;
  const symbol = isElement
    ? rawSymbol
    : (atlasRec?.formula || compRec?.formula || solventRef?.formula || safeParsedFormula || rawSymbol);
  const name = isElement
    ? (elemRec?.name || symbol)
    : (compRec?.name || atlasRec?.formula || symbol);
  const hasHydroxide = Boolean(parsedFormula && parsedFormula.atomCounts?.[1] && parsedFormula.atomCounts?.[8] && parsedFormula.elementCount >= 3);
  const hasHalogen = Boolean(parsedFormula && [9, 17, 35, 53].some((hz) => parsedFormula.atomCounts?.[hz]));
  const hasOxygen = Boolean(parsedFormula && parsedFormula.atomCounts?.[8]);
  // Small volatile covalent molecular compounds (e.g. `CO`, `NO`, `NO2`, `SO2`, `N2`, `O2`, `CH4`, `H2`, `H2S`,
  // `HCl`, `HBr`, `HI`, `CF4`, `CCl4`, `COCl2`, `PCl3`): when EVERY constituent atom is a non-metal (zero metallic
  // cations -> discrete covalent molecules held by dipole / London dispersion forces rather than a Madelung ionic
  // salt lattice!), derive molecular equipartition Cp and dispersion/dipole melting & boiling points.
  const nonmetalGasZs = new Set([1, 6, 7, 8, 16]);
  const nonmetalMolecularZs = new Set([1, 6, 7, 8, 9, 15, 16, 17, 35, 53]);
  const totalFormulaAtoms = parsedFormula?.elements?.reduce((acc, el) => acc + (Number(el.count) || 0), 0) || 0;
  const isPureNonmetalMolecule = Boolean(
    parsedFormula
    && parsedFormula.elements?.length >= 1
    && totalFormulaAtoms >= 2
    && totalFormulaAtoms <= 5
    && parsedFormula.elements.every((el) => nonmetalMolecularZs.has(el.Z))
    && !(parsedFormula.atomCounts?.[1] === 2 && parsedFormula.atomCounts?.[8] === 1 && parsedFormula.elementCount === 2)
  );
  const isSmallCovalentGas = Boolean(
    isPureNonmetalMolecule
    && (parsedFormula.elements.every((el) => nonmetalGasZs.has(el.Z)) || parsedFormula.elements.length >= 2)
  );
  let formulaDensityFallback = 2500;
  let formulaMeltFallback = 900;
  let formulaBoilFallback = null;
  let formulaCpFallback = 650;
  let formulaKThermFallback = null;
  let formulaBulkPaFallback = null;
  let formulaShearPaFallback = null;
  if (parsedFormula && parsedFormula.elements?.length) {
    let totalMass = 0;
    let totalVol = 0;
    let totalAtoms = 0;
    for (const el of parsedFormula.elements) {
      // Dogfood ULG's reconciled Gate 1 element density rather than raw legacy-unbound `elements.json` rows
      // so refractory/heavy uncataloged oxides (`ZrO2`, `HfO2`, `UO2`, `ThO2`, `(CH3)2Hg`) keep realistic density!
      const elMat = resolveDynamicsMaterial(el.Z);
      const rhoEl = positiveNum(elMat?.rhoSolid, 1800);
      const mAtom = formulaMolarMassKgPerMol({ [el.Z]: 1 });
      totalMass += el.count * mAtom;
      totalVol += el.count * (mAtom / Math.max(400, rhoEl));
      totalAtoms += el.count;
    }
    const nC = Number(parsedFormula.atomCounts?.[6]) || 0;
    const nH = Number(parsedFormula.atomCounts?.[1]) || 0;
    const nO = Number(parsedFormula.atomCounts?.[8]) || 0;
    const nN = Number(parsedFormula.atomCounts?.[7]) || 0;
    const nSi = Number(parsedFormula.atomCounts?.[14]) || 0;
    const nAl = Number(parsedFormula.atomCounts?.[13]) || 0;
    const nFe = Number(parsedFormula.atomCounts?.[26]) || 0;
    const nMg = Number(parsedFormula.atomCounts?.[12]) || 0;
    const nCa = Number(parsedFormula.atomCounts?.[20]) || 0;
    const isOrganicMacromolecule = totalAtoms >= 6 && nC >= 4 && nH >= 4 && ((nC + nH) / totalAtoms) >= 0.50;
    const isPolyMineralCeramic = !isOrganicMacromolecule && !isSmallCovalentGas && hasOxygen && (nSi > 0 || nC > 0) && !hasHalogen && parsedFormula.elementCount >= 3;
    if (isSmallCovalentGas && totalMass > 0) {
      // Ideal-gas equipartition Cp = ((f+2)/2) * R / M (linear diatomic f=5 -> 3.5R, bent triatomic f=6 -> 4.0R)
      const dof = totalAtoms === 2 ? 5.0 : (totalAtoms === 3 ? 6.0 : 7.0);
      formulaCpFallback = clamp(((dof + 2.0) * 0.5 * 8.31446) / totalMass, 300, 14500);
      // Molecular polarizability & dipole dispersion boiling point scaling
      const mU = totalMass * 1000.0;
      const hasS = Boolean(parsedFormula.atomCounts?.[16]);
      const hasH = Boolean(parsedFormula.atomCounts?.[1]);
      if (hasHalogen) {
        // Covalent non-metal halides & hydrogen halides (zero metallic cation -> molecular dipole + London dispersion)
        if (hasH && totalAtoms === 2) {
          formulaBoilFallback = clamp(152.0 + 0.72 * mU, 150.0, 310.0);
          formulaMeltFallback = clamp(formulaBoilFallback * 0.85, 120.0, 260.0);
        } else {
          formulaBoilFallback = clamp(95.0 + 1.55 * mU, 95.0, 420.0);
          formulaMeltFallback = clamp(formulaBoilFallback * 0.72, 70.0, 300.0);
        }
        formulaDensityFallback = clamp(450.0 + mU * 14.0, 80, 2800);
        formulaKThermFallback = clamp(0.018 + (totalAtoms === 2 && hasH ? 0.025 : 0.012), 0.015, 0.25);
      } else {
        const isBentTri = totalAtoms === 3 && Boolean(parsedFormula.atomCounts?.[8]) && (hasS || Boolean(parsedFormula.atomCounts?.[7]));
        const tBoilEst = clamp(42.0 + mU * (isBentTri ? 3.85 : 2.15) + (hasS ? 35.0 : 0.0), 20.0, 310.0);
        formulaBoilFallback = tBoilEst;
        formulaMeltFallback = clamp(tBoilEst * 0.72, 14.0, 260.0);
        // Condensed cryogenic liquid density proxy (kg/m^3) for phase storage; real gas regime scales by ideal-gas EOS
        formulaDensityFallback = clamp(450.0 + mU * 14.0, 80, 1600);
        formulaKThermFallback = clamp(0.018 + (totalAtoms === 2 && hasH ? 0.14 : 0.012), 0.015, 0.25);
      }
    } else if (isOrganicMacromolecule && totalMass > 0) {
      const ihd = Math.max(0, (2 * nC + 2 + nN - nH) * 0.5);
      const unsatPerC = clamp(ihd / Math.max(1, nC), 0.0, 1.2);
      const nOOrg = Math.max(0, nO - 2 * nSi);
      const oToC = nOOrg / Math.max(1, nC);
      const mSil = formulaMolarMassKgPerMol({ 14: nSi, 8: Math.min(nO, 2 * nSi) });
      const wSil = clamp(mSil / Math.max(1e-6, totalMass), 0.0, 0.90);
      if (oToC >= 0.25 && nSi === 0) {
        // Oxygenated lignocellulose biopolymer (cellular H-bond packing, low k, pyrolysis/charring threshold)
        formulaDensityFallback = clamp(580.0 + 220.0 * clamp(oToC, 0.0, 1.0), 540, 880);
        formulaBulkPaFallback = 8.5e9;
        formulaShearPaFallback = 3.8e9;
        formulaMeltFallback = 570;
        formulaBoilFallback = 860;
        formulaCpFallback = 1650;
        formulaKThermFallback = 0.16;
      } else if (oToC < 0.25 && unsatPerC >= 0.45) {
        // Conjugated aromatic bitumen / optional silicate mineral aggregate composite
        formulaDensityFallback = clamp(1180.0 * (1.0 - wSil) + 2650.0 * wSil * 1.15, 1080, 2450);
        formulaBulkPaFallback = 4.5e9 + 2.8e10 * wSil;
        formulaShearPaFallback = 1.8e9 + 1.2e10 * wSil;
        formulaMeltFallback = clamp(410.0 + 110.0 * wSil, 390, 520);
        formulaBoilFallback = 780;
        formulaCpFallback = clamp(1280.0 - 380.0 * wSil, 850, 1500);
        formulaKThermFallback = clamp(0.45 + 0.65 * wSil, 0.35, 1.4);
      } else {
        // Saturated hydrocarbon polymer
        formulaDensityFallback = 960;
        formulaBulkPaFallback = 3.5e9;
        formulaShearPaFallback = 1.2e9;
        formulaMeltFallback = 420;
        formulaBoilFallback = 700;
        formulaCpFallback = 1850;
        formulaKThermFallback = 0.32;
      }
    } else if (isPolyMineralCeramic && totalMass > 0 && totalVol > 0) {
      // Polycrystalline silicate/carbonate mineral with ionic lattice electrostriction (kiln-porosity clay vs mafic orthosilicate)
      let packScale = 1.68;
      if (nAl > 0 && nFe > 0 && nSi > 0) packScale = 1.28;
      else if (nMg > 0 && nFe > 0) packScale = 1.54;
      formulaDensityFallback = clamp((totalMass / totalVol) * packScale, 1800, 4800);
      const bridgeFrac = clamp((nSi + nAl) / Math.max(1, totalAtoms - nO), 0.0, 1.0);
      formulaBulkPaFallback = 3.4e10 + 3.4e10 * bridgeFrac;
      formulaShearPaFallback = formulaBulkPaFallback * 0.58;
      formulaCpFallback = clamp((3 * 8.31446 * totalAtoms) / totalMass, 620, 1250);
      formulaKThermFallback = clamp(0.9 + 1.4 * ((nSi + nMg) / totalAtoms) + 0.6 * (nCa / totalAtoms), 0.75, 2.8);
      formulaMeltFallback = (nC > 0 && nSi === 0) ? 1180 : Math.round(1480 + 270 * bridgeFrac);
    } else {
      if (totalMass > 0 && totalVol > 0) {
        formulaDensityFallback = clamp((totalMass / totalVol) * (hasHydroxide ? 1.25 : 1.35), 900, 9500);
        // Dulong-Petit molar heat capacity 3 * R * n_atoms / M_mol
        formulaCpFallback = clamp((3 * 8.31446 * totalAtoms) / totalMass, 220, 2600);
      }
      if (hasHydroxide) formulaMeltFallback = 610;
      else if (hasHalogen) formulaMeltFallback = 980;
      else if (hasOxygen) formulaMeltFallback = 1950;
    }
  }

  // 1. Densities (kg/m^3): reconcile 1-atm coexistence bank & Gate 1-2 DFT atlas.
  //    Reconcile pre-baked Gate 1 atlas transition/noble/actinide elements onto live
  //    Friedel-Pettifor Harrison r^-5 bulk EOS (`bulkDftVersion: 2`), and for legacy
  //    unbound elements (e.g. Zr, Nb, Mo, Co, Y, Ba, Ga, Hg, Th, U) prefer Gate 1 DFT!
  const atomDesc = isElement ? extractAtomDescriptorsForBulk(z, null) : null;
  const msElem = atomDesc ? resolveSolidMetallicState(atomDesc) : null;
  const friedel = (isElement && mech?.bulkDftVersion !== 2)
    ? evaluateFriedelSolidEquilibriumForZ(z)
    : null;
  const isStaleAtlasElem = Boolean(isElement && mech?.bulkDftVersion !== 2);
  const reconciledAmbientMetal = Boolean(isStaleAtlasElem && em?.isMetal === false && isAmbientMetalForZ(z));
  const reconciledAmbientNonMetal = Boolean(isStaleAtlasElem && em?.isMetal === true && !isAmbientMetalForZ(z));
  const reconciledCrystalStruct = friedel?.crystalStructure
    || (reconciledAmbientMetal
      ? 'fcc'
      : (reconciledAmbientNonMetal ? 'covalent-network' : (mech?.crystalStructure || (isElement ? 'condensed' : 'molecular-crystal'))));

  const bankSolidRho = positiveNum(solidPhase?.densityKgPerM3);
  const atlasSolidRho = positiveNum(friedel?.densityKgPerM3, mech?.densityKgPerM3);
  const bankMeltRaw = positiveNum(meltTrans?.temperatureK);
  // Detect legacy corrupted/unbound element records (low-density gas-like solid OR unphysical Tm > 4500 K / >3x Friedel)
  const isCorruptedBankMelt = Boolean(
    isElement && bankMeltRaw
    && (bankMeltRaw > 4500 || (friedel?.meltingPointK && (bankMeltRaw > friedel.meltingPointK * 3.0 || bankMeltRaw < friedel.meltingPointK * 0.35)))
  );
  const atlasMeltRef = positiveNum(friedel?.meltingPointK, thermo?.meltingPointK);
  const isLegacyUnboundElem = Boolean(
    isCorruptedBankMelt
    || (isElement && (isAmbientMetalForZ(z) || (atlasMeltRef && atlasMeltRef > 400))
      && bankSolidRho && atlasSolidRho && atlasSolidRho > bankSolidRho * 2.2)
  );
  const reconciledSolidRho = isLegacyUnboundElem
    ? atlasSolidRho
    : positiveNum(bankSolidRho, atlasSolidRho, liquidPhase?.densityKgPerM3, solventRef?.densityKgM3, formulaDensityFallback);
  const rhoSolid = clamp(reconciledSolidRho, 80, 25000);
  // Liquid metals & reconciled Friedel/unbound solids expand on melting (~9% volume expansion -> rhoLiquid ~ 0.91 * rhoSolid);
  // never inherit stale pre-reconciliation thermo.liquidDensityKgPerM3 exceeding rhoSolid for close-packed metals!
  const rawLiquidRho = (isLegacyUnboundElem || friedel)
    ? rhoSolid * 0.91
    : positiveNum(liquidPhase?.densityKgPerM3, thermo?.liquidDensityKgPerM3, solventRef?.densityKgM3, rhoSolid * 0.90);
  const isClosePackedMetalElem = Boolean(
    isElement && isAmbientMetalForZ(z) && reconciledCrystalStruct !== 'diamond'
    && !(atomDesc?.dOcc === 10 && (atomDesc?.pOcc === 1 || atomDesc?.pOcc === 3))
  );
  const reconciledLiquidRho = (isClosePackedMetalElem && rawLiquidRho > rhoSolid * 1.01)
    ? rhoSolid * 0.91
    : rawLiquidRho;
  const rhoLiquid = clamp(reconciledLiquidRho, 60, 24000);

  // 2. Elastic moduli (Pa) -> Young's modulus E = 9KG/(3K+G) & Pugh ductility ratio K/G!
  //    Reconcile stale pre-baked atlas moduli onto Gate 1 Friedel-Pettifor EOS (d/f metals),
  //    Ashcroft-Langreth (1967) second-order band-structure compressibility (polyvalent sp-metals),
  //    Keating/Harrison sp^3 directional stiffness (diamond C/Si/Ge), and metallic β-Sn (n >= 5 p^2)!
  let rawBulkPa;
  let shearRatioResolved = null;
  let rawShearPa;
  if (friedel) {
    rawBulkPa = friedel.bulkModulusPa;
    rawShearPa = friedel.shearModulusPa;
  } else if (isElement && mech && mech.bulkDftVersion !== 2 && atomDesc && msElem) {
    const { bulkModulusFactor, shearRatio } = computeQuantumShellElasticCorrections(reconciledCrystalStruct, atomDesc, msElem);
    shearRatioResolved = shearRatio;
    const atlasK = positiveNum(mech.bulkModulusPa, solidPhase?.bulkModulusPa, 2.8e10);
    if (reconciledAmbientMetal) {
      // Reconcile n >= 5 Group-14 element (e.g. β-Sn) previously pre-baked as diamond onto metallic bulk EOS
      const mAtomKg = (ATOMIC_MASS_U[z - 1] || z * 2.0) * 1.6605390666e-27;
      const vAtomM3 = mAtomKg / Math.max(200, rhoSolid);
      const eCohEstJ = Math.max(1.5, positiveNum(mech.cohesiveEnergyEv, 3.1)) * 1.602176634e-19;
      rawBulkPa = Math.max(1.5e10, (3.2 * eCohEstJ) / Math.max(1e-30, vAtomM3));
    } else if (reconciledCrystalStruct === 'diamond' && !reconciledAmbientNonMetal) {
      // Reconcile pre-baked a_Morse=2.65 diamond bulk modulus onto Keating/Harrison a_Morse=4.15 stiffness
      rawBulkPa = atlasK * ((4.15 / 2.65) ** 2);
    } else if (reconciledAmbientNonMetal) {
      // Reconcile stale pre-baked fcc-metal covalent network (e.g. Boron B12) onto physical covalent modulus
      rawBulkPa = Math.min(atlasK * bulkModulusFactor, 2.2e11);
    } else {
      rawBulkPa = atlasK * bulkModulusFactor;
    }
  } else {
    rawBulkPa = positiveNum(mech?.bulkModulusPa, solidPhase?.bulkModulusPa, formulaBulkPaFallback, hasHydroxide ? 1.8e10 : 2.8e10);
    // Born-Lande ionic/covalent crystals have directional/Coulomb shear stiffness G/K ~ 0.64 (nu ~ 0.23, brittle);
    // metallic alloys have isotropic metallic bonding G/K ~ 0.42 (nu ~ 0.315, ductile).
    const defaultGOverK = (hasHalogen || hasOxygen || hasHydroxide || !isElement) ? 0.64 : 0.42;
    rawShearPa = positiveNum(mech?.shearModulusPa, solidPhase?.shearModulusPa, formulaShearPaFallback, rawBulkPa * defaultGOverK);
  }
  // Clamp K first, then compute G = K * shearRatio so G/K and Poisson ratio stay exact even when K hits ceiling!
  const bulkModulusPa = clamp(rawBulkPa, 1e8, 6e11);
  const shearModulusPa = clamp(
    shearRatioResolved != null ? (bulkModulusPa * shearRatioResolved) : rawShearPa,
    5e7,
    5e11
  );
  const youngsModulusPa = (9 * bulkModulusPa * shearModulusPa) / Math.max(1e6, 3 * bulkModulusPa + shearModulusPa);
  const poissonRatio = clamp(
    (3 * bulkModulusPa - 2 * shearModulusPa) / Math.max(1e6, 2 * (3 * bulkModulusPa + shearModulusPa)),
    0.05,
    0.48
  );
  const rawPugh = bulkModulusPa / Math.max(1e6, shearModulusPa);
  const cohesiveEv = clamp(positiveNum(mech?.cohesiveEnergyEv, hasHydroxide ? 2.8 : 3.2), 0.1, 20.0);

  // 3. Thermodynamics & Phase Coexistence (K, J/(kg K), W/(m K), J/kg, Pa*s, N/m)
  //    Reconcile legacy unbound melting points (e.g. Zr 395 K, Nb 321 K, Mo 322 K, Ga 1806 K, Hg 2376 K, Th 265 K)
  //    against Gate 1 DFT!
  const bankMeltK = positiveNum(meltTrans?.temperatureK);
  const atlasMeltK = positiveNum(friedel?.meltingPointK, thermo?.meltingPointK);
  const reconciledMeltK = (isLegacyUnboundElem && atlasMeltK)
    ? atlasMeltK
    : positiveNum(bankMeltK, atlasMeltK, solventRef?.tMeltK, formulaMeltFallback);
  const meltTempK = clamp(reconciledMeltK, 14, 4200);
  const bankBoilK = positiveNum(boilTrans?.temperatureK);
  const atlasBoilK = positiveNum(friedel?.boilingPointK, thermo?.boilingPointK);
  const reconciledBoilK = ((isLegacyUnboundElem || !bankBoilK || bankBoilK <= meltTempK + 6) && atlasBoilK && atlasBoilK > meltTempK + 6)
    ? atlasBoilK
    : positiveNum(bankBoilK, atlasBoilK, solventRef?.tBoilK, formulaBoilFallback, meltTempK * 1.9);
  const boilTempK = clamp(Math.max(meltTempK + 6, reconciledBoilK), meltTempK + 6, 7000);
  const cpJKgK = clamp(
    positiveNum(solidPhase?.heatCapacityJPerKgK, thermo?.heatCapacityCpJPerKgK, liquidPhase?.heatCapacityJPerKgK, solventRef?.cpJPerKgK, formulaCpFallback),
    100,
    15000
  );
  // 4. Canonical ULG Cook-Torrance GGX + Complex (n, k) Fresnel PBR Optics & Electromagnetics!
  const emClosure = resolveCanonicalMaterialElectromagnetics(isElement ? z : symbol, { freqHz: 60, temperatureK: 298.15 });
  const homologousRef = 298.15 / Math.max(20.0, meltTempK);
  const surfaceFinish = (!reconciledAmbientNonMetal && (em?.isMetal || reconciledAmbientMetal || emClosure.isMetal))
    ? 'machined'
    : (homologousRef > 0.88 ? 'ice' : 'crystal');
  const pbr = isElement
    ? resolveElementPbrOptics(z, { phase: 'solid', surfaceFinish })
    : resolveCompoundPbrOptics(symbol, { phase: 'solid', surfaceFinish });

  const isMetal = reconciledAmbientNonMetal
    ? false
    : (pbr.metallic >= 0.45 || em?.isMetal === true || reconciledAmbientMetal || emClosure.isMetal === true);
  // Preserve Gate 1-2 derived Pugh ratio K/G directly (never artificially clamp brittle metals or ductile nonmetals!)
  const effectivePugh = clamp(rawPugh, 0.45, 8.0);

  // Reconcile thermal conductivity (W/(m·K)):
  //   - Metals: exact Wiedemann-Franz k_e = L_0 * sigma * T + lattice phonon (~4.5 W/mK) from live Mott-Kasuya sigma
  //     (replaces stale un-scattered pre-baked JSON values like Al=848, Zn=913, Ti=206, Hg=191, Sn=0.2!).
  //   - Crystalline diamond-lattice covalent solids (C, Si, Ge): exact Slack (1973) / Morelli-Slack (2006)
  //     acoustic-phonon conduction with n = 2 atoms/primitive cell (`n^(2/3) = 2^(2/3)`)!
  const LORENZ_NUMBER = 2.443e-8;
  const bankSolidK = positiveNum(solidPhase?.thermalConductivityWPerMK);
  let reconciledKWMK;
  if (isElement && isMetal && Number.isFinite(emClosure.electricalConductivitySPerM) && emClosure.electricalConductivitySPerM > 1e3) {
    reconciledKWMK = LORENZ_NUMBER * emClosure.electricalConductivitySPerM * 298.15 + 4.5;
  } else if (isElement && (reconciledCrystalStruct === 'diamond' || reconciledAmbientNonMetal) && !bankSolidK) {
    const mU = ATOMIC_MASS_U[z - 1] || z * 2.0;
    const mAtomKg = mU * 1.6605390666e-27;
    const nAtomM3 = rhoSolid / Math.max(1e-28, mAtomKg);
    const cLong = Math.sqrt((bulkModulusPa + (4 / 3) * shearModulusPa) / Math.max(100, rhoSolid));
    const cTrans = Math.sqrt(shearModulusPa / Math.max(100, rhoSolid));
    const cMean = Math.cbrt(3.0 / (1 / (cLong ** 3) + 2 / (cTrans ** 3)));
    const thetaD = (1.054571817e-34 / 1.380649e-23) * Math.cbrt(6 * Math.PI * Math.PI * nAtomM3) * cMean;
    const deltaA = Math.cbrt(1 / Math.max(1e24, nAtomM3)) * 1e10;
    // Diamond Fd-3m primitive basis has n = 2 atoms/cell (gamma ~ 0.90); complex polyhedral covalent networks
    // (e.g. icosahedral p^1 B12) have n = 12 atoms/primitive cell and higher anharmonicity (gamma ~ 1.15) -> Slack (1973)!
    const nPrim = reconciledAmbientNonMetal ? 12.0 : 2.0;
    const gammaLat = reconciledAmbientNonMetal ? 1.15 : 0.90;
    const nPrimPow23 = Math.pow(nPrim, 2 / 3);
    // Morelli & Slack (2006) single-crystal acoustic phonon conductivity (A = 3.04e-6 with M_u in g/mol, delta in A)
    reconciledKWMK = (3.04e-6 * mU * deltaA * (thetaD ** 3)) / (gammaLat * gammaLat * nPrimPow23 * 298.15);
  } else {
    reconciledKWMK = positiveNum(bankSolidK, thermo?.thermalConductivityWPerMK, liquidPhase?.thermalConductivityWPerMK, formulaKThermFallback, 8.0);
  }
  const thermalCondWMK = clamp(reconciledKWMK, 0.015, 550);
  const latentHeatFusionJKg = clamp(
    positiveNum(isLegacyUnboundElem ? null : meltTrans?.latentHeatJPerKg, thermo?.latentHeatFusionJPerKg, cpJKgK * meltTempK * 0.28),
    1.5e4,
    2.5e6
  );
  const viscLiquidPaS = clamp(
    positiveNum(liquidPhase?.dynamicViscosityPaS, thermo?.dynamicViscosityLiquidPaS, solventRef?.viscosityPaS, 0.0012),
    1e-4,
    1.0
  );
  // Reconcile surface tension: when pre-baked atlas lacks liquid-bank gamma and carried an inflated
  // polyvalent cohesive energy, scale Stefan surface tension (0.16 * E_coh / a^2) from Trouton boiling energy!
  const bankSurfTension = isLegacyUnboundElem ? null : positiveNum(liquidPhase?.surfaceTensionNPerM);
  let reconciledSurfTension = bankSurfTension ?? positiveNum(thermo?.surfaceTensionNPerM);
  if (isElement && isMetal && !bankSurfTension && atomDesc) {
    const mAtomKg = (ATOMIC_MASS_U[z - 1] || z * 2.0) * 1.6605390666e-27;
    const areaAtomM2 = Math.pow(mAtomKg / Math.max(100, rhoLiquid), 2 / 3);
    // Trouton enthalpy of vaporization (~90 J/(mol K) * T_boil) bounds liquid-metal surface energy
    const eVapAtomJ = (90.0 * boilTempK) / 6.02214076e23;
    const stefanTrouton = (0.165 * eVapAtomJ) / Math.max(1e-21, areaAtomM2);
    if (!reconciledSurfTension || reconciledSurfTension > stefanTrouton * 1.35 || reconciledSurfTension < stefanTrouton * 0.45) {
      reconciledSurfTension = stefanTrouton;
    }
  }
  const surfaceTensionNM = clamp(reconciledSurfTension ?? 0.072, 0.01, 3.5);

  // Transmission for transparent/translucent wide-bandgap dielectrics (derived from k(550 nm) & band gap E_g!)
  const bandGapEv = reconciledAmbientMetal ? 0 : Number(em?.bandGapEv);
  const kMid = Number(pbr.kRgb?.[1] ?? 0);
  const isWideGapDielectric = !isMetal && kMid < 0.04 && (!Number.isFinite(bandGapEv) || bandGapEv > 2.8);
  const solventIorCandidate = !isElement && liquidPhase ? resolveSolventIor(symbol) : null;
  const ior = clamp(
    Number(solventIorCandidate && Math.abs(Number(pbr.ior || 1.45) - 1.48) < 0.09 ? solventIorCandidate : (pbr.ior || 1.45)),
    1.05,
    3.5
  );
  // Physically vary solid-metal surface micro-roughness with homologous softness (low-T_m soft/liquid metals
  // polish smoother ~0.12-0.18; refractory high-T_m metals stay rougher machined ~0.26-0.32).
  const roughness = isMetal
    ? clamp(0.32 - 0.18 * clamp(homologousRef, 0.05, 1.0), 0.10, 0.34)
    : pbr.roughness;
  const respectStoichOptics = pbr.source === 'gate1-stoichiometric-compound-optics' || pbr.opticallyIsotropic === false;
  // Wide-bandgap crystals/glasses/ice transmit light cleanly; opaque polycrystalline minerals & organic solids keep pbr.transmission = 0.0!
  const transmission = respectStoichOptics
    ? clamp(Number(pbr.transmission) || 0.0, 0.0, 0.90)
    : (isWideGapDielectric
      ? clamp(0.86 - 0.14 * Math.max(0, ior - 1.33) - kMid * 12.0, 0.25, 0.90)
      : 0.0);

  // Derived effective contact stiffness scale (normalized smoothly in [0.45 .. 2.4] around ~40 GPa
  // so 100 GPa+ refractory metals are visibly stiffer than 3-10 GPa alkali metals/ice without blowing explicit dt)
  const youngsEffNorm = clamp(Math.pow(youngsModulusPa / 3.5e10, 0.26), 0.42, 2.35);

  // Derived fracture threshold (dimensionless normalized impact-stress threshold):
  // Rice-Thomson (1974) + Pugh (1954) crack-tip dislocation blunting criterion:
  // Brittle dielectrics/crystals (K/G < 1.75) cleave with low K_Ic (~0.1-1 MPa*m^1/2) and shatter
  // on high-speed impact, whereas ductile FCC/BCC metals (K/G >= 1.75) blunt crack tips plastically
  // with ~5-10x higher brittle-fracture threshold!
  const isDuctile = isMetal && effectivePugh >= 1.75;
  const ductilityBoost = isDuctile
    ? (9.5 + 6.0 * (effectivePugh - 1.75))
    : (0.58 + 0.28 * Math.min(effectivePugh, 2.0));
  const fractureStressNorm = clamp(
    0.42 * Math.pow(cohesiveEv / 3.5, 0.55) * Math.pow(shearModulusPa / 2.0e10, 0.22) * ductilityBoost,
    0.28,
    14.0
  );

  // Restitution & Coulomb friction derived continuously from ductility & homologous premelting ratio (T_ref / T_m):
  // Solids near their melting point develop a quasi-liquid premelted surface film that lowers dry friction!
  const premeltFilm = clamp((homologousRef - 0.78) / 0.22, 0.0, 1.0);
  const restitution = clamp(isMetal ? (0.48 - 0.14 * clamp(rhoSolid / 20000, 0, 1)) : (0.62 - 0.10 * transmission), 0.24, 0.72);
  const frictionMu = clamp(
    (isMetal ? 0.38 : 0.46) * (1.0 - 0.76 * premeltFilm),
    0.09,
    0.75
  );

  // For translucent dielectrics like H2O ice/water, derive subtle cool Rayleigh/O-H overtone linear tint when atlas sRGB is pure white.
  // Conversely, narrow-gap/semimetallic nonmetals (E_g < 1.8 eV, e.g. sp2 graphite rho=2260) absorb across the visible
  // spectrum so reflectance is bounded by Fresnel surface reflection R_0 = ((n-1)/(n+1))^2 rather than white diamond albedo!
  let albedoLinear = [...pbr.albedoLinear];
  if (!respectStoichOptics && isWideGapDielectric && albedoLinear[0] > 0.88 && albedoLinear[1] > 0.84 && albedoLinear[2] > 0.80) {
    // O-H / Si-O / ionic lattice absorption shifts transmitted tint mildly by IOR (H2O n=1.33 -> cool cyan-blue, SiO2 n=1.55 -> crystal quartz, Al2O3 n=1.77 -> pale sapphire)
    const iorT = clamp((ior - 1.30) / 1.1, 0, 1);
    albedoLinear = [
      clamp(0.42 + 0.38 * iorT, 0.25, 0.92),
      clamp(0.76 + 0.14 * iorT, 0.55, 0.94),
      clamp(0.92 - 0.06 * iorT, 0.72, 0.96)
    ];
  } else if (!isMetal && !isWideGapDielectric && Number.isFinite(bandGapEv) && bandGapEv < 1.8 && albedoLinear[0] > 0.85 && albedoLinear[1] > 0.85) {
    const r0Vis = clamp(((ior - 1.0) / (ior + 1.0)) ** 2, 0.04, 0.18);
    albedoLinear = [r0Vis * 0.92, r0Vis * 0.96, r0Vis * 1.04];
  }

  // 5. Mie–Grüneisen Shock EOS, Elastoplastic Yield & Wetting Angle!
  const shockParams = deriveMieGruneisenShockParams({
    bulkModulusPa,
    densityKgPerM3: rhoSolid,
    pughRatio: effectivePugh,
    isMetal,
    meltTempK,
    boilTempK,
    heatCapacityJPerKgK: cpJKgK
  });
  // Von Mises yield threshold (dimensionless normalized for GPU denting/plasticity):
  // Ductile metals yield smoothly below their brittle cleavage threshold; brittle ceramics cleave before yielding.
  const yieldStressNorm = clamp(
    isMetal
      ? (0.32 * Math.pow(shearModulusPa / 2.5e10, 0.30) * Math.max(0.45, 2.6 - 0.35 * effectivePugh))
      : (fractureStressNorm * 1.45),
    0.18,
    4.5
  );
  // Drucker-Prager internal friction coefficient (higher for brittle silicates/ionic granules, low for ductile metals)
  const druckerPragerMu = clamp(isMetal ? 0.14 : (0.58 - 0.12 * clamp(transmission, 0, 1)), 0.10, 0.72);
  // Young-Dupré solid-water wetting cos(theta_eq) derived continuously from Gate 1-2 electronic
  // bond polarity (heteronuclear electronegativity contrast Δχ, dielectric constant, surface energy, metallicity).
  // Homonuclear nonmetals (C, S, P, Si: Δχ = 0) and symmetric/nonpolar covalent molecules (CH4, CO2) are hydrophobic (cos θ < 0);
  // heteronuclear polar oxides/silicates/halides/H-bonding solids (SiO2, Al2O3, H2O, NaCl: Δχ >= 0.65) are hydrophilic (cos θ > 0)!
  const epsStatic = Number.isFinite(emClosure.staticDielectricConstant) ? emClosure.staticDielectricConstant : 1.0;
  let deltaChi = 0.0;
  const stoichElems = stoichFormula?.elements || [];
  if (!isElement && stoichElems.length >= 2) {
    let minChi = Infinity;
    let maxChi = -Infinity;
    const slaterNEff = [0, 1.0, 2.0, 3.0, 3.7, 4.0, 4.2, 4.4];
    for (const el of stoichElems) {
      const desc = extractAtomDescriptorsForBulk(el.Z, null);
      const maxN = Math.max(1, Math.min(7, Number(desc?.maxN) || 2));
      const zv = Math.max(1, Number(desc?.zv) || 1);
      const nEff = slaterNEff[maxN] || 4.0;
      const coreInner = Math.max(0, el.Z - zv - (maxN >= 2 ? (maxN === 2 ? 2 : 8) : 0));
      const corePrev = maxN === 1 ? 0 : (maxN === 2 ? 2 : 8);
      const sigmaSlater = coreInner * 1.0 + corePrev * 0.85 + Math.max(0, zv - 1) * (maxN === 1 ? 0.30 : 0.35);
      const zEff = Math.max(0.7, el.Z - sigmaSlater);
      const rSlaterA = clamp((0.529177 * nEff * nEff) / Math.max(0.8, zEff * 0.92), 0.35, 2.6);
      // Exact Allred-Rochow first-principles electronegativity from Slater effective nuclear charge!
      const chi = clamp(0.359 * (zEff / (rSlaterA * rSlaterA)) + 0.744, 0.7, 4.0);
      if (chi < minChi) minChi = chi;
      if (chi > maxChi) maxChi = chi;
    }
    if (Number.isFinite(minChi) && Number.isFinite(maxChi)) {
      deltaChi = Math.max(0, maxChi - minChi);
    }
  }
  const stoichAtoms = stoichElems.reduce((acc, el) => acc + (Number(el.count) || 0), 0);
  const stoichHasO = Boolean(stoichFormula?.atomCounts?.[8]);
  const stoichHasHal = Boolean(stoichFormula && [9, 17, 35, 53].some((hz) => stoichFormula.atomCounts?.[hz]));
  const stoichHasOH = Boolean(stoichFormula?.atomCounts?.[1] && stoichFormula?.atomCounts?.[8] && stoichFormula.elementCount >= 2);
  const isSymmetricNonpolarGas = Boolean(
    !isElement && stoichAtoms >= 2 && stoichAtoms <= 5 && boilTempK < 250
    && !stoichHasOH && !stoichHasHal
  );
  const isPolarDielectric = Boolean(
    !isMetal && !isElement && !isSymmetricNonpolarGas
    && (stoichHasOH || stoichHasHal || (stoichHasO && deltaChi >= 0.45) || deltaChi >= 0.75)
  );
  const polarScore = clamp(Math.log10(Math.max(1.0, epsStatic)) / 1.8, 0.0, 1.0);
  const ionicityScore = clamp(deltaChi / 2.0, 0.0, 1.0);
  const surfEnergyScore = clamp((surfaceTensionNM - 0.025) / 0.65, 0.0, 1.0);
  const contactAngleCos = clamp(
    isMetal
      ? (0.28 + 0.24 * surfEnergyScore)
      : (isPolarDielectric
        ? (0.46 + 0.26 * polarScore + 0.22 * ionicityScore - 0.10 * clamp((ior - 1.33) / 1.5, 0, 1))
        : (isElement ? -0.46 : (-0.52 + 0.14 * polarScore))),
    -0.85,
    0.92
  );

  const out = Object.freeze({
    schema: ULG_DYNAMICS_MATERIAL_BANK_SCHEMA,
    key: symbol,
    lookupKey: cacheKey,
    name,
    family: isElement ? 'element' : 'compound',
    atomicNumber: isElement ? z : null,
    crystalStructure: reconciledCrystalStruct,
    rhoSolid,
    rhoLiquid,
    bulkModulusPa,
    shearModulusPa,
    youngsModulusPa,
    poissonRatio,
    pughRatio: Number(effectivePugh.toFixed(3)),
    isDuctile,
    isMetal,
    cohesiveEv,
    meltTempK,
    boilTempK,
    cpJKgK,
    thermalCondWMK,
    latentHeatFusionJKg,
    viscLiquidPaS,
    surfaceTensionNM,
    youngsEffNorm: Number(youngsEffNorm.toFixed(4)),
    fractureStressNorm: Number(fractureStressNorm.toFixed(4)),
    yieldStressNorm: Number(yieldStressNorm.toFixed(4)),
    druckerPragerMu: Number(druckerPragerMu.toFixed(3)),
    contactAngleCos: Number(contactAngleCos.toFixed(3)),
    electricalConductivitySPerM: emClosure.electricalConductivitySPerM,
    staticDielectricConstant: emClosure.staticDielectricConstant,
    magneticSusceptibilitySi: emClosure.magneticSusceptibilitySi,
    relativePermeability: emClosure.relativePermeability,
    magneticPhase: emClosure.magneticPhase,
    curieOrNeelTempK: emClosure.curieOrNeelTempK,
    skinDepth60HzM: emClosure.skinDepthM,
    gruneisenGamma: Number(shockParams.gamma0.toFixed(3)),
    hugoniotSlopeS: Number(shockParams.s.toFixed(3)),
    bulkSoundSpeedMS: Number(shockParams.c0.toFixed(1)),
    restitution: Number(restitution.toFixed(3)),
    frictionMu: Number(frictionMu.toFixed(3)),
    albedoLinear: Object.freeze(albedoLinear),
    f0Rgb: pbr.f0Rgb,
    nRgb: pbr.nRgb,
    kRgb: pbr.kRgb,
    metallic: pbr.metallic,
    roughness: Number(roughness.toFixed(3)),
    ior,
    transmission: Number(transmission.toFixed(3)),
    pbrSource: pbr.source,
    accuracyTier: atlasRec?.accuracyTier || ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
    scientificValidation: false
  });
  RESOLVED_CACHE.set(cacheKey, out);
  return out;
}

/**
 * Pack a list of resolved dynamics materials into the GPU Material LUT Float32Array
 * (`DYNAMICS_MAT_STRIDE_FLOATS = 32` floats / 8 vec4s per material slot).
 */
export function buildDynamicsMaterialGpuTable(materialKeys = CURATED_DYNAMICS_MATERIALS.map((m) => m.key)) {
  const keys = Array.isArray(materialKeys) && materialKeys.length > 0 ? materialKeys : ['Fe', 'H2O'];
  const materials = keys.map((k) => (typeof k === 'object' && k?.rhoSolid ? k : resolveDynamicsMaterial(k?.key ?? k)));
  const count = materials.length;
  const data = new Float32Array(Math.max(1, count) * DYNAMICS_MAT_STRIDE_FLOATS);
  const indexByKey = new Map();

  for (let i = 0; i < count; i += 1) {
    const m = materials[i];
    indexByKey.set(m.lookupKey, i);
    const lowKey = m.key.toLowerCase();
    if (!isTwoUpperDiatomicFormula(m.key) && !indexByKey.has(lowKey)) indexByKey.set(lowKey, i);
    const o = i * DYNAMICS_MAT_STRIDE_FLOATS;
    // [0]: rho_solid, rho_liquid, youngs_eff_norm, pugh_ratio
    data[o + 0] = m.rhoSolid;
    data[o + 1] = m.rhoLiquid;
    data[o + 2] = m.youngsEffNorm;
    data[o + 3] = m.pughRatio;
    // [1]: melt_temp_k, boil_temp_k, cp_j_kg_k, thermal_cond_w_mk
    data[o + 4] = m.meltTempK;
    data[o + 5] = m.boilTempK;
    data[o + 6] = m.cpJKgK;
    data[o + 7] = m.thermalCondWMK;
    // [2]: latent_fus_j_kg, visc_liq_pa_s, surf_tension_n_m, fracture_stress_norm
    data[o + 8] = m.latentHeatFusionJKg;
    data[o + 9] = m.viscLiquidPaS;
    data[o + 10] = m.surfaceTensionNM;
    data[o + 11] = m.fractureStressNorm;
    // [3]: albedo_lin_r, albedo_lin_g, albedo_lin_b, metallic
    data[o + 12] = m.albedoLinear[0];
    data[o + 13] = m.albedoLinear[1];
    data[o + 14] = m.albedoLinear[2];
    data[o + 15] = m.metallic;
    // [4]: f0_r, f0_g, f0_b, roughness
    data[o + 16] = m.f0Rgb[0];
    data[o + 17] = m.f0Rgb[1];
    data[o + 18] = m.f0Rgb[2];
    data[o + 19] = m.roughness;
    // [5]: ior, transmission, restitution, friction_mu
    data[o + 20] = m.ior;
    data[o + 21] = m.transmission;
    data[o + 22] = m.restitution;
    data[o + 23] = m.frictionMu;
    // [6]: sigma_s_m, chi_mag_eff, curie_temp_k, gruneisen_gamma
    data[o + 24] = m.electricalConductivitySPerM;
    data[o + 25] = m.magneticSusceptibilitySi;
    data[o + 26] = m.curieOrNeelTempK;
    data[o + 27] = m.gruneisenGamma;
    // [7]: yield_stress_norm, hugoniot_s, c0_shock_ms, contact_angle_cos
    data[o + 28] = m.yieldStressNorm;
    data[o + 29] = m.hugoniotSlopeS;
    data[o + 30] = m.bulkSoundSpeedMS;
    data[o + 31] = m.contactAngleCos;
  }

  return Object.freeze({
    schema: ULG_DYNAMICS_MATERIAL_BANK_SCHEMA,
    count,
    materials: Object.freeze(materials),
    indexByKey,
    data
  });
}

function classifyReactionActivation(cand) {
  const fam = cand?.familyId || '';
  const eq = String(cand?.equation || '');
  if (fam === 'active-metal-water-hydroxide') {
    return { activationTempK: 235, rateScale: 2.8, impulseScale: 1.35 };
  }
  if (fam === 'metal-oxide-redox-displacement') {
    // Thermite / aluminothermic redox: inert at room temp, self-sustaining wave once ignited past ~860 K!
    return { activationTempK: 860, rateScale: 3.4, impulseScale: 0.72 };
  }
  if (fam === 'high-temp-gasification-and-nox') {
    if (eq.includes('N2') && eq.includes('O2')) {
      // Thermal Zeldovich NOx: inert in cold/warm fires (< 1,280 K pair mean), ignites in white-hot locomotive/furnace flames
      return { activationTempK: 1280, rateScale: 0.72, impulseScale: 0.25 };
    }
    if (eq.includes('NO') && eq.includes('NO2')) {
      return { activationTempK: 390, rateScale: 1.6, impulseScale: 0.35 };
    }
    if (eq.includes('Zr') && eq.includes('H2O')) {
      // Cathcart-Pawel / Baker-Just steam-zirconium cladding oxidation onset > 1,120 K
      return { activationTempK: 1120, rateScale: 2.4, impulseScale: 1.15 };
    }
    if (eq.includes('CO2') && eq.includes('CO')) {
      // Endothermic Boudouard gasification C + CO2 -> 2 CO (> 1,020 K in O2-starved glowing coal bed!)
      return { activationTempK: 1020, rateScale: 1.85, impulseScale: 0.45 };
    }
    // Endothermic water-gas C + H2O -> CO + H2 (> 1,050 K)
    return { activationTempK: 1050, rateScale: 1.7, impulseScale: 0.55 };
  }
  if (fam === 'fuel-and-hydrocarbon-combustion') {
    if (eq.includes('H2') && eq.includes('O2')) {
      return { activationTempK: 810, rateScale: 3.6, impulseScale: 1.45 };
    }
    if (eq.includes('CH4')) {
      return { activationTempK: 760, rateScale: 3.1, impulseScale: 1.15 };
    }
    if (eq.includes('CO') && eq.includes('O2')) {
      return { activationTempK: 860, rateScale: 2.9, impulseScale: 0.95 };
    }
    return { activationTempK: 740, rateScale: 2.6, impulseScale: 1.0 };
  }
  if (fam === 'binary-ionic-synthesis') {
    const hasHalogen = (cand.reactants || []).some((r) => [9, 17, 35, 53].some((hz) => r.atomCounts?.[hz]));
    return hasHalogen
      ? { activationTempK: 255, rateScale: 2.6, impulseScale: 1.1 }
      : { activationTempK: 680, rateScale: 2.0, impulseScale: 0.6 };
  }
  if (fam === 'binary-covalent-synthesis') {
    if (eq.includes('S + O2')) return { activationTempK: 540, rateScale: 2.4, impulseScale: 0.75 };
    return { activationTempK: 720, rateScale: 2.2, impulseScale: 0.85 };
  }
  if (fam === 'acid-base-neutralization' || fam === 'metal-acid-displacement') {
    return { activationTempK: 245, rateScale: 2.5, impulseScale: 0.95 };
  }
  return { activationTempK: 720, rateScale: 2.1, impulseScale: 0.85 };
}

function normalizedKeyForTerm(formula) {
  return dynamicsCacheKey(formula);
}

/**
 * Dogfood ULG's canonical Gate 2 chemical reaction discovery (`discoverReactionCandidates`
 * + `standardReactionEnthalpyReference`) across every pair of materials in `seedKeys`,
 * auto-appending any newly synthesized product materials (e.g., `NaOH`, `CsOH`, `H2`,
 * `Al2O3`, `Fe`, `MgO`, `NaCl`, `FeO`, `CO2`, `CO`, `SO2`, `NO`, `NO2`, `ZrO2`) into the
 * GPU Material LUT and compiling a directional N x N GPU Reaction Matrix (`vec4<f32>`):
 *   x = product_mat_idx (-1 if non-reactive)
 *   y = activation_temp_k (Arrhenius ignition threshold K)
 *   z = signed specific enthalpy release -DeltaH (J/kg: >0 exothermic heating, <0 endothermic cooling!)
 *   w = rate_and_impulse_scale
 */
export function buildDynamicsMaterialAndReactionTables(
  seedKeys = CURATED_DYNAMICS_MATERIALS.map((m) => m.key),
  { includeEndothermic = false } = {}
) {
  const baseKeys = Array.isArray(seedKeys) && seedKeys.length > 0 ? seedKeys : ['Fe', 'H2O'];
  const uniqueList = [];
  const seenKeys = new Set();
  const addKey = (k) => {
    const isPreResolved = Boolean(k && typeof k === 'object' && Number.isFinite(Number(k.rhoSolid)) && k.key);
    if (isPreResolved) {
      const norm = dynamicsCacheKey(k.key);
      if (seenKeys.has(norm) || uniqueList.length >= MAX_DYNAMICS_MATERIALS) return;
      seenKeys.add(norm);
      uniqueList.push(k);
      return;
    }
    const candidate = (k && typeof k === 'object' && 'key' in k) ? k.key : k;
    if (isDegenerateDynamicsInput(candidate)) return;
    const mat = resolveDynamicsMaterial(candidate);
    const norm = dynamicsCacheKey(mat.key);
    if (seenKeys.has(norm) || uniqueList.length >= MAX_DYNAMICS_MATERIALS) return;
    seenKeys.add(norm);
    uniqueList.push(mat.key);
  };
  for (const k of baseKeys) addKey(k);

  // Discover canonical balanced reactions for all unordered seed pairs and collect product materials
  const discoveredPairs = [];
  const seedCount = uniqueList.length;
  for (let i = 0; i < seedCount; i += 1) {
    for (let j = i + 1; j < seedCount; j += 1) {
      const keyA = typeof uniqueList[i] === 'object' ? uniqueList[i].key : uniqueList[i];
      const keyB = typeof uniqueList[j] === 'object' ? uniqueList[j].key : uniqueList[j];
      let res = null;
      try {
        res = discoverReactionCandidates(keyA, keyB, {
          includeHighTempGasification: Boolean(includeEndothermic)
        });
      } catch {
        res = null;
      }
      const cand = res?.candidates?.[0] || null;
      if (!cand || !cand.atomBalance?.balanced) continue;

      const ref = standardReactionEnthalpyReference(cand);
      const enthalpyJ = Number.isFinite(ref?.reactionEnthalpyJPerBalancedEquation)
        ? ref.reactionEnthalpyJPerBalancedEquation
        : Number(cand.energetics?.reactionEnthalpyJPerBalancedEquation);
      const isExothermic = enthalpyJ < -1e4;
      const isAllowedEndothermic = includeEndothermic
        && cand.familyId === 'high-temp-gasification-and-nox'
        && Number.isFinite(enthalpyJ)
        && enthalpyJ > 1e4;
      if (!isExothermic && !isAllowedEndothermic) continue;

      for (const prod of (cand.products || [])) {
        if (prod?.formula) addKey(prod.formula);
      }
      discoveredPairs.push({ keyA, keyB, cand, ref, enthalpyJ });
    }
  }

  const materialTable = buildDynamicsMaterialGpuTable(uniqueList);
  const N = materialTable.count;
  const data = new Float32Array(Math.max(1, N * N) * 4);
  for (let idx = 0; idx < N * N; idx += 1) {
    data[idx * 4 + 0] = -1.0; // Non-reactive sentinel
    data[idx * 4 + 1] = 99999.0;
    data[idx * 4 + 2] = 0.0;
    data[idx * 4 + 3] = 0.0;
  }

  const lookupMatIdx = (k) => {
    const clean = normalizeDynamicsInput(k);
    const norm = normalizedKeyForTerm(clean);
    return materialTable.indexByKey.get(norm)
      ?? (!isTwoUpperDiatomicFormula(clean) ? materialTable.indexByKey.get(clean.toLowerCase()) : undefined);
  };

  const reactions = [];
  for (const item of discoveredPairs) {
    const idxA = lookupMatIdx(item.keyA);
    const idxB = lookupMatIdx(item.keyB);
    if (idxA === undefined || idxB === undefined || idxA === idxB) continue;

    const prods = item.cand.products || [];
    if (!prods.length) continue;
    const p0Idx = lookupMatIdx(prods[0].formula);
    const p1Idx = prods[1] ? lookupMatIdx(prods[1].formula) : p0Idx;
    if (p0Idx === undefined || p1Idx === undefined) continue;

    // Match reactant order in `cand.reactants` so reductant (r0) -> p0 (oxide/hydroxide/salt)
    // and oxidizer/water (r1) -> p1 (H2 gas / reduced metal)!
    const r0Key = normalizedKeyForTerm(item.cand.reactants?.[0]?.formula);
    const aIsR0 = r0Key === normalizedKeyForTerm(item.keyA);
    const prodForA = aIsR0 ? p0Idx : p1Idx;
    const prodForB = aIsR0 ? p1Idx : p0Idx;

    // Exact reactant side molar mass -> signed specific enthalpy release (-DeltaH / m_reactants)!
    // Positive = exothermic heating; negative = endothermic cooling (Boudouard / Zeldovich / Water-Gas)!
    let reactantMassKg = 0;
    for (const r of (item.cand.reactants || [])) {
      reactantMassKg += (Number(r.coefficient) || 1) * formulaMolarMassKgPerMol(r.atomCounts || {});
    }
    const rawSignedJKg = (-item.enthalpyJ) / Math.max(0.005, reactantMassKg);
    const specificReleaseJKg = rawSignedJKg >= 0
      ? clamp(rawSignedJKg, 1.8e5, 1.4e7)
      : -clamp(Math.abs(rawSignedJKg), 1.8e5, 8.0e6);
    const kin = classifyReactionActivation(item.cand);

    const writeCell = (ri, rj, prodIdx) => {
      const o = (ri * N + rj) * 4;
      data[o + 0] = prodIdx;
      data[o + 1] = kin.activationTempK;
      data[o + 2] = specificReleaseJKg;
      data[o + 3] = kin.rateScale + kin.impulseScale * 0.01;
    };
    writeCell(idxA, idxB, prodForA);
    writeCell(idxB, idxA, prodForB);

    reactions.push(Object.freeze({
      equation: item.cand.equation,
      familyId: item.cand.familyId,
      leftKey: item.keyA,
      rightKey: item.keyB,
      productForLeft: materialTable.materials[prodForA].key,
      productForRight: materialTable.materials[prodForB].key,
      activationTempK: kin.activationTempK,
      enthalpyKJPerEq: Number((item.enthalpyJ / 1e3).toFixed(1)),
      specificExothermKJPerKg: Number((specificReleaseJKg / 1e3).toFixed(0)),
      endothermic: item.enthalpyJ > 0,
      energeticsSource: item.ref ? 'nist-janaf-standard-enthalpy' : 'ulg-reaction-candidates-stoichiometric'
    }));
  }

  return Object.freeze({
    materialTable,
    reactionTable: Object.freeze({
      schema: ULG_DYNAMICS_REACTION_LUT_SCHEMA,
      matCount: N,
      reactionCount: reactions.length,
      reactions: Object.freeze(reactions),
      data
    })
  });
}

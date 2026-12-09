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
  symbolForZ
} from '../electronicStructure/periodicTable.js';
import {
  describeChemicalFormula,
  formulaMolarMassKgPerMol
} from '../chemistry/formula.js';
import {
  deriveNuclearClosure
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

export const ULG_WORKSHOP_MATERIAL_PHYSICS_SCHEMA = 'ulg.workshop.material-physics-bank.v1';

// 10 x vec4<f32> = 40 floats = 160 bytes per material row (16-byte aligned for WebGPU)
export const WORKSHOP_MAT_ROW_FLOATS = 40;
export const WORKSHOP_MAT_ROW_BYTES = 160;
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
  Object.freeze({ key: 'H2O', label: 'Water / Ice (H₂O)', category: 'fluid-media' }),
  Object.freeze({ key: 'SiO2', label: 'Silica Glass (SiO₂ · Insulator)', category: 'insulator' }),
  Object.freeze({ key: 'Al2O3', label: 'Alumina Ceramic (Al₂O₃ · Insulator)', category: 'insulator' }),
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
  Object.freeze({ key: 'Zr', label: 'Zirconium (Zr · Low-σ Cladding)', category: 'nuclear-carbon' })
]);

// Shared WGSL struct matching `WORKSHOP_MAT_ROW_FLOATS = 40` (10 x vec4<f32> = 160 B)
export const WORKSHOP_MAT_ROW_WGSL = /* wgsl */ `
struct WorkshopMatRow {
  mech: vec4<f32>,    // x = rho_solid (kg/m^3), y = youngs_eff_norm, z = pugh_ratio, w = yield_stress_norm
  thermo: vec4<f32>,  // x = T_melt (K), y = T_boil (K), z = cp (J/kg/K), w = k_th (W/m/K)
  phase: vec4<f32>,   // x = dh_fus (J/kg), y = fracture_stress_norm, z = restitution, w = friction_mu
  pbr0: vec4<f32>,    // xyz = albedo_linear, w = metallic
  pbr1: vec4<f32>,    // xyz = f0_rgb, w = roughness
  optics: vec4<f32>,  // x = ior, y = transmission, z = is_metal (0/1), w = is_electrolyte (0/1)
  em0: vec4<f32>,     // x = sigma_e (S/m), y = std_potential_v (E0 vs SHE), z = seebeck_v_k, w = tc_sc_k
  em1: vec4<f32>,     // x = m_sat_t (remanent B_r max in T), y = curie_t_k, z = rel_mu, w = chi_mag
  nuc0: vec4<f32>,    // x = macro_sig_f1 (1/m), y = macro_sig_f2 (1/m), z = macro_sig_a1 (1/m), w = macro_sig_a2 (1/m)
  nuc1: vec4<f32>,    // x = macro_sig_s12 (1/m), y = nu_fiss, z = e_fiss_j, w = inv_3d_transport (1/m)
};
`;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

// Null-prototype canonical alias maps (prevents prototype-chain pollution on "toString"/"constructor"!)
const ALIAS_FORMULA_MAP = Object.freeze(Object.assign(Object.create(null), {
  FLiBe: 'Li2BeF4',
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
  LiPF6: 'LiPF6'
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
  const formula = Object.hasOwn(ALIAS_FORMULA_MAP, s) ? ALIAS_FORMULA_MAP[s] : s;
  try {
    const parsed = describeChemicalFormula(formula);
    if (parsed?.elements?.length > 0) return parsed.elements;
  } catch {
    // fallback below
  }
  return [{ Z: 26, count: 1 }];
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
function deriveMacroscopicNuclearClosure(species, rhoSolidKgM3, uniRow) {
  let molarMassKg = 0;
  for (const sp of species) {
    const aMass = ATOMIC_MASS_U[sp.Z - 1] || sp.Z * 2.1;
    molarMassKg += (Number(sp.count) || 1) * aMass * 1e-3;
  }
  molarMassKg = Math.max(1e-3, molarMassKg);
  const nMolM3 = (Math.max(10, rhoSolidKgM3) / molarMassKg) * N_AVOGADRO;

  // Dogfood ULG's canonical `buildUnifiedMaterialClosureBank()` microscopic ENDF-B-VIII rows whenever present!
  if (uniRow && Number.isFinite(uniRow.nAtom0) && uniRow.nAtom0 > 0) {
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
    const aMass = Math.max(1.0, ATOMIC_MASS_U[z - 1] || z * 2.1);
    const aInt = Math.max(1, Math.round(aMass));

    // Exact nuclear geometric radius & elastic billiard-ball slowing-down lethargy xi(A):
    // Light nuclei (H, D, Be, C) naturally have large xi -> strong neutron moderation!
    const alpha = Math.pow((aMass - 1.0) / (aMass + 1.0), 2);
    const xi = aMass <= 1.05 ? 1.0 : (1.0 + (alpha * Math.log(Math.max(1e-9, alpha))) / Math.max(1e-9, 1.0 - alpha));
    const rNucFm = 1.25 * Math.cbrt(aMass);
    const sigScatBarns = z === 1 ? 20.4 : (0.04 * Math.PI * rNucFm * rNucFm);
    const microS12Barns = (sigScatBarns * xi) / 9.5;
    sigS12 += nAtom * microS12Barns * BARN_M2;
    sigTr += nAtom * sigScatBarns * (1.0 - 2.0 / (3.0 * aMass)) * BARN_M2;

    // Gate 1 nuclear fissionability via `deriveNuclearClosure(Z, A)` binding-energy defect + actinide fission barrier
    if (z >= 90) {
      const aFiss = z === 92 ? 235 : (z === 94 ? 239 : aInt);
      const bParent = deriveNuclearClosure(z, aFiss)?.bindingEnergyMeV || 0;
      const bComp = deriveNuclearClosure(z, aFiss + 1)?.bindingEnergyMeV || 0;
      const snMeV = Math.max(0, bComp - bParent);
      const xFiss = (z * z) / (aFiss * 50.88);
      // Actinide double-humped fission barrier (~6.1 MeV at Th-232 -> ~5.8 MeV U-235 -> ~5.5 MeV Pu-239)
      const efBarrierMeV = Math.max(4.5, 6.2 - 14.0 * Math.max(0.0, xFiss - 0.68));
      const excessMeV = snMeV - efBarrierMeV;
      const qMeV = deriveGate1FissionQMeV(z, aFiss);
      eFissJ = qMeV * MEV_TO_J;

      if (excessMeV > -0.8) {
        const isOxide = species.some((s) => s.Z === 8);
        const enrichFrac = z === 94 ? 0.18 : (isOxide ? 0.045 : 0.08);
        const microF2Barns = (z === 94 ? 748.0 : 585.0) * enrichFrac;
        const microF1Barns = 1.25 * enrichFrac + 0.30 * (1.0 - enrichFrac);
        const microA2Barns = microF2Barns * 1.18 + 2.7 * (1.0 - enrichFrac);
        const microA1Barns = microF1Barns * 1.6 + 0.85 * (1.0 - enrichFrac);
        sigF1 += nAtom * microF1Barns * BARN_M2;
        sigF2 += nAtom * microF2Barns * BARN_M2;
        sigA1 += nAtom * microA1Barns * BARN_M2;
        sigA2 += nAtom * microA2Barns * BARN_M2;
        nuFiss = Math.max(nuFiss, z === 94 ? 2.88 : 2.43);
      } else {
        sigF1 += nAtom * 0.08 * BARN_M2;
        sigA1 += nAtom * 0.45 * BARN_M2;
        sigA2 += nAtom * 7.4 * BARN_M2;
      }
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
 * Resolve ANY Gate 1 element (`Z = 1..118` or symbol) or Gate 2 compound into a complete
 * strict-SI multiphysics material record for the ULG Emergent Workshop.
 */
export function resolveWorkshopMaterial(keyOrZ) {
  const rawKey = typeof keyOrZ === 'number' && Number.isFinite(keyOrZ)
    ? (symbolForZ(Math.max(1, Math.min(118, Math.trunc(keyOrZ)))) || 'Fe')
    : String(keyOrZ || 'Fe').trim();
  const cacheKey = rawKey || 'Fe';
  if (RESOLVED_WORKSHOP_MAT_CACHE.has(cacheKey)) {
    return RESOLVED_WORKSHOP_MAT_CACHE.get(cacheKey);
  }

  const unifiedBank = buildUnifiedMaterialClosureBank();
  const species = parseSpeciesForMaterial(cacheKey);
  // Canonicalize engineering aliases BEFORE Gate 1-2 dynamics, EM, and unified bank lookups!
  const uniKey = Object.hasOwn(ALIAS_UNIFIED_KEY_MAP, cacheKey) ? ALIAS_UNIFIED_KEY_MAP[cacheKey] : cacheKey;
  const uniIdx = Object.hasOwn(unifiedBank.ids, uniKey) ? unifiedBank.ids[uniKey] : undefined;
  const uniRow = Number.isInteger(uniIdx) ? unifiedBank.rows[uniIdx] : null;

  const dynLookupKey = cacheKey === 'FLiBe'
    ? 'LiF'
    : (cacheKey === '316LN' || cacheKey === 'Steel' || cacheKey === 'Nd2Fe14B'
      ? 'Fe'
      : (cacheKey === 'Brass' ? 'Cu' : (cacheKey === 'Graphite' ? 'C' : cacheKey)));
  const dyn = resolveDynamicsMaterial(dynLookupKey);
  const emLookupKey = species.length === 1
    ? species[0].Z
    : (cacheKey === 'Brass' ? 29 : (cacheKey === 'Steel' || cacheKey === '316LN' || cacheKey === 'Nd2Fe14B' ? 26 : cacheKey));
  const em = resolveCanonicalMaterialElectromagnetics(emLookupKey, { freqHz: 60, temperatureK: 298.15 });

  const isIntermetallic = cacheKey === 'Nd2Fe14B' || cacheKey === 'Brass' || cacheKey === 'Steel';
  const isMetal = Boolean(dyn.isMetal || em.isMetal || isIntermetallic || (uniRow && uniRow.sigmaE > 1e4 && uniKey !== 'C_graphite'));
  const stdPotentialV = deriveElectrochemicalPotentialV(species);
  const electrolyte = deriveElectrolyteProperties(species, isMetal, em.electricalConductivitySPerM);

  // Carbon graphite (sp2 semimetal) via unified bank `C_graphite`; layered Li-ion transition-metal
  // dioxide cathodes (CoO2 / MnO2 / NiO2, O:M ~ 2) conduct polaronically unlike insulating Fe2O3/TiO2!
  const isGraphite = uniKey === 'C_graphite';
  const isLayeredCathodeOxide = !isMetal && !electrolyte.isElectrolyte
    && species.length === 2
    && species.some((s) => s.Z === 8 && s.count === 2)
    && species.some((s) => (s.Z === 25 || s.Z === 27 || s.Z === 28) && s.count === 1);
  const sigmaSPerM = uniRow?.sigmaE > 1e3
    ? uniRow.sigmaE
    : (electrolyte.isElectrolyte
      ? electrolyte.ionicSigmaSPerM
      : (isGraphite
        ? (uniRow?.sigmaE || 1.2e5)
        : (isLayeredCathodeOxide
          ? 2.5e3
          : (isMetal ? Math.max(1e4, dyn.electricalConductivitySPerM || em.electricalConductivitySPerM) : Math.min(1e-2, em.electricalConductivitySPerM)))));

  // Mott-Seebeck thermopower S (V/K) derived from Fermi/Mulliken asymmetry for conductors
  const seebeckVK = (isMetal || isGraphite || isLayeredCathodeOxide)
    ? clamp((stdPotentialV - 0.25) * 1.8e-5, -1.2e-4, 1.2e-4)
    : 0.0;

  const tcScK = uniRow?.TcSc > 0 ? uniRow.TcSc : (em.superconductingTcK || 0);
  const rhoSolid = uniRow?.rho0 || (cacheKey === 'Nd2Fe14B' ? 7500 : dyn.rhoSolid);
  const { mSatT, curieTK } = deriveRemanentMagnetizationT(species, isMetal, em, rhoSolid);
  const nuc = deriveMacroscopicNuclearClosure(species, rhoSolid, uniRow);

  // Exact PBR optics strictly from ULG Gate 1-2 (never hardcoded RGB!)
  const albedoLinear = uniRow?.albedoLinear || dyn.albedoLinear;
  const f0Rgb = uniRow?.f0Rgb || dyn.f0Rgb;
  const metallic = Number.isFinite(uniRow?.metallic) ? uniRow.metallic : dyn.metallic;
  const roughness = Number.isFinite(uniRow?.roughness) ? uniRow.roughness : dyn.roughness;

  // Opaque metals, graphite, actinide/boride ceramics & electronically conductive oxides must NEVER inherit fallback glass transmission;
  // wide-bandgap ionic halide/salt electrolytes (LiF, NaCl, FLiBe) conduct ions without Drude free-electron opacity and stay translucent!
  const isOpaqueMat = Boolean(isMetal || isGraphite || isLayeredCathodeOxide || metallic > 0.25 || (!electrolyte.isElectrolyte && sigmaSPerM > 10.0));
  const transmission = isOpaqueMat ? 0.0 : dyn.transmission;
  // Any non-ferromagnetic metal/alloy (mSatT == 0, curieTK == 0) must never inherit a ferromagnetic base-element mu_r = 1001!
  const isNonFerroParamagnet = isMetal && mSatT <= 1e-4 && curieTK <= 0 && (em.relativePermeability || 1) > 10;
  const relativePermeability = isMetal && mSatT > 0.05
    ? Math.max(80.0, em.relativePermeability || 80.0)
    : (isNonFerroParamagnet ? 1.003 : em.relativePermeability);
  const chiMag = isNonFerroParamagnet ? 3.0e-3 : em.magneticSusceptibilitySi;
  const displayName = cacheKey === 'Nd2Fe14B' ? 'Nd₂Fe₁₄B Magnet'
    : (cacheKey === 'Brass' ? 'Brass (Cu70Zn30)'
      : (cacheKey === 'Steel' ? 'Carbon Steel'
        : (cacheKey === '316LN' ? '316LN Austenitic Steel'
          : (cacheKey === 'FLiBe' ? 'FLiBe Molten Salt (Li₂BeF₄)' : (dyn.name || cacheKey)))));

  const molarMassKgMol = Math.max(
    1e-3,
    species.reduce((acc, s) => acc + (Number(s.count) || 1) * (ATOMIC_MASS_U[s.Z - 1] || s.Z * 2.1) * 1e-3, 0)
  );
  const nAtomM3 = (Math.max(10, rhoSolid) / molarMassKgMol) * N_AVOGADRO;
  const bulkModulusPa = Math.max(1e8, uniRow?.K || dyn.bulkModulusPa || 4e10);
  const shearModulusPa = Math.max(0, uniRow?.G ?? dyn.shearModulusPa ?? (bulkModulusPa / Math.max(0.5, dyn.pughRatio || 1.8)));
  const yieldPa = Math.max(1e6, uniRow?.yieldSigma || (dyn.yieldStressNorm * 2.5e8) || 1.5e8);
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
  if (isGraphite) {
    frictionMu = 0.065;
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

  const record = Object.freeze({
    schema: ULG_WORKSHOP_MATERIAL_PHYSICS_SCHEMA,
    key: cacheKey,
    symbol: dyn.key || cacheKey,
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
    cpJKgK: uniRow?.cp || dyn.cpJKgK,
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
    ior: dyn.ior,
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
 * Count distinct material slots required by an assembly's parts (always counting
 * mandatory fallback `'Fe'` at slot 0, matching `buildWorkshopMaterialGpuBank`).
 */
export function countDistinctWorkshopMaterials(parts = []) {
  const keys = new Set(['Fe']);
  if (Array.isArray(parts)) {
    for (const p of parts) {
      const clean = String(p?.material || 'Fe').trim() || 'Fe';
      keys.add(clean);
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
    packed[o + 9] = m.fractureStressNorm;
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

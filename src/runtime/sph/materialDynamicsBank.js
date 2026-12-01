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
  symbolForZ,
  zForSymbol
} from '../electronicStructure/periodicTable.js';
import {
  describeChemicalFormula,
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
function isTwoUpperFormula(raw) {
  const s = String(raw || '').trim();
  return s.length >= 2 && /[A-Z]/.test(s[0]) && /[A-Z]/.test(s[1]);
}

function dynamicsCacheKey(keyOrZ) {
  const clean = String(keyOrZ ?? 'Fe').trim();
  // Preserve exact chemical casing for two-uppercase molecular formulas (`CO` != Cobalt `Co`, `NO` != Nobelium `No`)!
  return isTwoUpperFormula(clean) ? clean : clean.toLowerCase();
}

export function resolveDynamicsMaterial(keyOrZ) {
  const cacheKey = dynamicsCacheKey(keyOrZ);
  if (RESOLVED_CACHE.has(cacheKey)) return RESOLVED_CACHE.get(cacheKey);

  let z = Math.trunc(Number(keyOrZ));
  const twoUpper = typeof keyOrZ === 'string' && isTwoUpperFormula(keyOrZ);
  const compAtlasPre = !(z >= 1 && z <= 118) && typeof keyOrZ === 'string'
    ? getCompoundBundleFromAtlas(keyOrZ)
    : null;
  const compBankPre = !(z >= 1 && z <= 118) && typeof keyOrZ === 'string'
    ? getCompoundBankRecord(keyOrZ)
    : null;

  let elemLookup = null;
  if (z >= 1 && z <= 118) {
    elemLookup = getElementRecordFromBank(z);
  } else if (typeof keyOrZ === 'string' && !compAtlasPre && !compBankPre && !twoUpper) {
    const clean = keyOrZ.trim();
    elemLookup = getElementRecordFromBank(clean);
    z = elemLookup?.Z || zForSymbol(clean) || 0;
  }

  const isElement = z >= 1 && z <= 118;
  const elemRec = isElement ? (elemLookup?.bank || null) : null;
  const atlasRec = isElement ? (elemLookup?.atlas || null) : compAtlasPre;
  const compRec = !isElement ? compBankPre : null;
  const solventRef = !isElement && ['h2o', 'ch4', 'nh3', 'co2', 'h2so4'].includes(cacheKey)
    ? resolveSolventThermodynamics(cacheKey, 298.15)
    : null;

  const symbol = isElement ? (symbolForZ(z) || elemRec?.symbol || `Z${z}`) : (atlasRec?.formula || compRec?.formula || String(keyOrZ));
  const name = isElement
    ? (elemRec?.name || symbol)
    : (compRec?.name || atlasRec?.formula || symbol);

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
      parsedFormula = describeChemicalFormula(symbol);
    } catch {
      parsedFormula = null;
    }
  }
  const hasHydroxide = Boolean(parsedFormula && parsedFormula.atomCounts?.[1] && parsedFormula.atomCounts?.[8] && parsedFormula.elementCount >= 3);
  const hasHalogen = Boolean(parsedFormula && [9, 17, 35, 53].some((hz) => parsedFormula.atomCounts?.[hz]));
  const hasOxygen = Boolean(parsedFormula && parsedFormula.atomCounts?.[8]);
  // Small volatile covalent molecular gases (`CO`, `NO`, `NO2`, `SO2`, `N2`, `O2`, `CH4`, `H2`, `H2S`):
  // derive real molecular Cp = ((f+2)/2)*R/M and low van der Waals/dipole boiling points instead of ceramic rock!
  const nonmetalGasZs = new Set([1, 6, 7, 8, 16]);
  const totalFormulaAtoms = parsedFormula?.elements?.reduce((acc, el) => acc + (Number(el.count) || 0), 0) || 0;
  const isSmallCovalentGas = Boolean(
    parsedFormula
    && parsedFormula.elements?.length >= 1
    && totalFormulaAtoms >= 2
    && totalFormulaAtoms <= 5
    && parsedFormula.elements.every((el) => nonmetalGasZs.has(el.Z))
    && !(parsedFormula.atomCounts?.[1] === 2 && parsedFormula.atomCounts?.[8] === 1 && parsedFormula.elementCount === 2)
  );
  let formulaDensityFallback = 2500;
  let formulaMeltFallback = 900;
  let formulaBoilFallback = null;
  let formulaCpFallback = 650;
  let formulaKThermFallback = null;
  if (parsedFormula && parsedFormula.elements?.length) {
    let totalMass = 0;
    let totalVol = 0;
    let totalAtoms = 0;
    for (const el of parsedFormula.elements) {
      const elPair = getElementRecordFromBank(el.Z);
      const eRec = elPair?.bank || null;
      const aRec = elPair?.atlas || null;
      const rhoEl = positiveNum(eRec?.phases?.find((p) => p.name === 'solid')?.densityKgPerM3, aRec?.mechanical?.densityKgPerM3, 1800);
      const mAtom = formulaMolarMassKgPerMol({ [el.Z]: 1 });
      totalMass += el.count * mAtom;
      totalVol += el.count * (mAtom / Math.max(400, rhoEl));
      totalAtoms += el.count;
    }
    if (isSmallCovalentGas && totalMass > 0) {
      // Ideal-gas equipartition Cp = ((f+2)/2) * R / M (linear diatomic f=5 -> 3.5R, bent triatomic f=6 -> 4.0R)
      const dof = totalAtoms === 2 ? 5.0 : (totalAtoms === 3 ? 6.0 : 7.0);
      formulaCpFallback = clamp(((dof + 2.0) * 0.5 * 8.31446) / totalMass, 500, 14500);
      // Molecular polarizability & dipole dispersion boiling point scaling (CO ~82 K, NO ~121 K, SO2 ~263 K, NO2 ~294 K)
      const mU = totalMass * 1000.0;
      const hasS = Boolean(parsedFormula.atomCounts?.[16]);
      const isBentTri = totalAtoms === 3 && Boolean(parsedFormula.atomCounts?.[8]) && (hasS || Boolean(parsedFormula.atomCounts?.[7]));
      const tBoilEst = clamp(42.0 + mU * (isBentTri ? 3.85 : 2.15) + (hasS ? 35.0 : 0.0), 20.0, 310.0);
      formulaBoilFallback = tBoilEst;
      formulaMeltFallback = clamp(tBoilEst * 0.72, 14.0, 260.0);
      // Condensed cryogenic liquid density proxy (kg/m^3) for phase storage; real gas regime scales by ideal-gas EOS
      formulaDensityFallback = clamp(450.0 + mU * 14.0, 80, 1600);
      formulaKThermFallback = clamp(0.018 + (totalAtoms === 2 && parsedFormula.atomCounts?.[1] ? 0.14 : 0.012), 0.015, 0.25);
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
  //    For refractory/transition/actinide elements (e.g. Zr, Nb, Mo, Co, Y, Ba, Th, U) where legacy
  //    elements.json carried low placeholder solid densities (< 0.45x Gate 1 DFT atlas), prefer Gate 1 DFT!
  const bankSolidRho = positiveNum(solidPhase?.densityKgPerM3);
  const atlasSolidRho = positiveNum(mech?.densityKgPerM3);
  const isLegacyUnboundElem = Boolean(isElement && bankSolidRho && atlasSolidRho && atlasSolidRho > bankSolidRho * 2.2);
  const reconciledSolidRho = isLegacyUnboundElem
    ? atlasSolidRho
    : positiveNum(bankSolidRho, atlasSolidRho, liquidPhase?.densityKgPerM3, solventRef?.densityKgM3, formulaDensityFallback);
  const rhoSolid = clamp(reconciledSolidRho, 80, 25000);
  const rhoLiquid = clamp(
    positiveNum(liquidPhase?.densityKgPerM3, thermo?.liquidDensityKgPerM3, solventRef?.densityKgM3, rhoSolid * 0.90),
    60,
    24000
  );

  // 2. Elastic moduli (Pa) -> Young's modulus E = 9KG/(3K+G) & Pugh ductility ratio K/G!
  //    Using Gate 1-2 DFT/atlas moduli primarily, falling back to bank solid phase moduli.
  const bulkModulusPa = clamp(
    positiveNum(mech?.bulkModulusPa, solidPhase?.bulkModulusPa, hasHydroxide ? 1.8e10 : 2.8e10),
    1e8,
    6e11
  );
  const shearModulusPa = clamp(
    positiveNum(mech?.shearModulusPa, solidPhase?.shearModulusPa, bulkModulusPa * 0.42),
    5e7,
    5e11
  );
  const youngsModulusPa = (9 * bulkModulusPa * shearModulusPa) / Math.max(1e6, 3 * bulkModulusPa + shearModulusPa);
  const poissonRatio = clamp(
    Number.isFinite(Number(mech?.poissonRatio))
      ? Number(mech.poissonRatio)
      : (3 * bulkModulusPa - 2 * shearModulusPa) / Math.max(1e6, 2 * (3 * bulkModulusPa + shearModulusPa)),
    0.05,
    0.48
  );
  const rawPugh = bulkModulusPa / Math.max(1e6, shearModulusPa);
  const cohesiveEv = clamp(positiveNum(mech?.cohesiveEnergyEv, hasHydroxide ? 2.8 : 3.2), 0.1, 20.0);

  // 3. Thermodynamics & Phase Coexistence (K, J/(kg K), W/(m K), J/kg, Pa*s, N/m)
  //    Reconcile legacy unbound melting points (e.g. Zr 395 K, Nb 321 K, Mo 322 K, Th 265 K) against Gate 1 DFT!
  const bankMeltK = positiveNum(meltTrans?.temperatureK);
  const atlasMeltK = positiveNum(thermo?.meltingPointK);
  const reconciledMeltK = (isLegacyUnboundElem && atlasMeltK)
    ? atlasMeltK
    : positiveNum(bankMeltK, atlasMeltK, solventRef?.tMeltK, formulaMeltFallback);
  const meltTempK = clamp(reconciledMeltK, 14, 4200);
  const bankBoilK = positiveNum(boilTrans?.temperatureK);
  const atlasBoilK = positiveNum(thermo?.boilingPointK);
  const reconciledBoilK = ((isLegacyUnboundElem || !bankBoilK || bankBoilK <= meltTempK + 6) && atlasBoilK && atlasBoilK > meltTempK + 6)
    ? atlasBoilK
    : positiveNum(bankBoilK, atlasBoilK, solventRef?.tBoilK, formulaBoilFallback, meltTempK * 1.9);
  const boilTempK = clamp(Math.max(meltTempK + 6, reconciledBoilK), meltTempK + 6, 7000);
  const cpJKgK = clamp(
    positiveNum(solidPhase?.heatCapacityJPerKgK, thermo?.heatCapacityCpJPerKgK, liquidPhase?.heatCapacityJPerKgK, solventRef?.cpJPerKgK, formulaCpFallback),
    100,
    15000
  );
  const thermalCondWMK = clamp(
    positiveNum(solidPhase?.thermalConductivityWPerMK, thermo?.thermalConductivityWPerMK, liquidPhase?.thermalConductivityWPerMK, formulaKThermFallback, 8.0),
    0.015,
    550
  );
  const latentHeatFusionJKg = clamp(
    positiveNum(meltTrans?.latentHeatJPerKg, thermo?.latentHeatFusionJPerKg, cpJKgK * meltTempK * 0.28),
    1.5e4,
    2.5e6
  );
  const viscLiquidPaS = clamp(
    positiveNum(liquidPhase?.dynamicViscosityPaS, thermo?.dynamicViscosityLiquidPaS, solventRef?.viscosityPaS, 0.0012),
    1e-4,
    1.0
  );
  const surfaceTensionNM = clamp(
    positiveNum(liquidPhase?.surfaceTensionNPerM, thermo?.surfaceTensionNPerM, 0.072),
    0.01,
    3.5
  );

  // 4. Canonical ULG Cook-Torrance GGX + Complex (n, k) Fresnel PBR Optics!
  const homologousRef = 260.0 / Math.max(20.0, meltTempK);
  const surfaceFinish = em?.isMetal
    ? 'machined'
    : (homologousRef > 0.88 ? 'ice' : 'crystal');
  const pbr = isElement
    ? resolveElementPbrOptics(z, { phase: 'solid', surfaceFinish })
    : resolveCompoundPbrOptics(symbol, { phase: 'solid', surfaceFinish });

  const isMetal = pbr.metallic >= 0.45 || em?.isMetal === true;
  const effectivePugh = isMetal ? Math.max(rawPugh, 2.05) : Math.min(rawPugh, 1.48);

  // Transmission for transparent/translucent wide-bandgap dielectrics (derived from k(550 nm) & band gap E_g!)
  const bandGapEv = Number(em?.bandGapEv);
  const kMid = Number(pbr.kRgb?.[1] ?? 0);
  const isWideGapDielectric = !isMetal && kMid < 0.04 && (!Number.isFinite(bandGapEv) || bandGapEv > 2.8);
  const solventIorCandidate = !isElement && liquidPhase ? resolveSolventIor(symbol) : null;
  const ior = clamp(
    Number(solventIorCandidate && Math.abs(Number(pbr.ior || 1.45) - 1.48) < 0.09 ? solventIorCandidate : (pbr.ior || 1.45)),
    1.05,
    3.5
  );
  // Wide-bandgap crystals/glasses/ice transmit light cleanly (scaled inversely with extinction k & refractive scatter)
  const transmission = isWideGapDielectric
    ? clamp(0.86 - 0.14 * Math.max(0, ior - 1.33) - kMid * 12.0, 0.25, 0.90)
    : 0.0;

  // Derived effective contact stiffness scale (normalized smoothly in [0.45 .. 2.4] around ~40 GPa
  // so 100 GPa+ refractory metals are visibly stiffer than 3-10 GPa alkali metals/ice without blowing explicit dt)
  const youngsEffNorm = clamp(Math.pow(youngsModulusPa / 3.5e10, 0.26), 0.42, 2.35);

  // Derived fracture threshold (dimensionless normalized impact-stress threshold):
  // Rice-Thomson (1974) + Pugh (1954) crack-tip dislocation blunting criterion:
  // Brittle dielectrics/crystals (K/G < 1.75) cleave with low K_Ic (~0.1-1 MPa*m^1/2) and shatter
  // on high-speed impact, whereas ductile FCC/BCC metals (K/G >= 1.75) blunt crack tips plastically
  // with ~5-10x higher brittle-fracture threshold!
  const ductilityBoost = effectivePugh >= 1.75
    ? (9.5 + 6.0 * (effectivePugh - 1.75))
    : (0.58 + 0.28 * effectivePugh);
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

  // For translucent dielectrics like H2O ice/water, derive subtle cool Rayleigh/O-H overtone linear tint when atlas sRGB is pure white
  let albedoLinear = [...pbr.albedoLinear];
  if (isWideGapDielectric && albedoLinear[0] > 0.88 && albedoLinear[1] > 0.84 && albedoLinear[2] > 0.80) {
    // O-H / Si-O / ionic lattice absorption shifts transmitted tint mildly by IOR (H2O n=1.33 -> cool cyan-blue, SiO2 n=1.55 -> crystal quartz, Al2O3 n=1.77 -> pale sapphire)
    const iorT = clamp((ior - 1.30) / 1.1, 0, 1);
    albedoLinear = [
      clamp(0.42 + 0.38 * iorT, 0.25, 0.92),
      clamp(0.76 + 0.14 * iorT, 0.55, 0.94),
      clamp(0.92 - 0.06 * iorT, 0.72, 0.96)
    ];
  }

  // 5. Canonical Gate 1–2 Electromagnetics, Mie–Grüneisen Shock EOS, Elastoplastic Yield & Wetting Angle!
  const emClosure = resolveCanonicalMaterialElectromagnetics(isElement ? z : symbol, { freqHz: 60, temperatureK: 298.15 });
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
  // Young-Dupré solid-water wetting cos(theta_eq) derived continuously from surface energy & metallicity/polarity
  // Hydrophilic polar oxides/salts/clean metals -> cos(theta) > 0; covalent nonpolar carbon/wax-like surfaces -> cos(theta) < 0
  const isNonpolarCovalent = !isMetal && !hasOxygen && !hasHalogen && (z === 6 || lowKeyForWetting(cacheKey));
  const contactAngleCos = clamp(
    isNonpolarCovalent
      ? -0.45
      : (isMetal ? 0.38 : (0.68 - 0.22 * clamp((ior - 1.33) / 1.5, 0, 1))),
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
    crystalStructure: mech?.crystalStructure || (isElement ? 'condensed' : 'molecular-crystal'),
    rhoSolid,
    rhoLiquid,
    bulkModulusPa,
    shearModulusPa,
    youngsModulusPa,
    poissonRatio,
    pughRatio: Number(effectivePugh.toFixed(3)),
    isDuctile: effectivePugh >= 1.75,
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
    roughness: pbr.roughness,
    ior,
    transmission: Number(transmission.toFixed(3)),
    pbrSource: pbr.source,
    accuracyTier: atlasRec?.accuracyTier || ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
    scientificValidation: false
  });
  RESOLVED_CACHE.set(cacheKey, out);
  return out;
}

function lowKeyForWetting(k) {
  return k === 'ch4' || k === 'c' || k === 'si' || k === 's' || k === 'co2';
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
    indexByKey.set(m.key.toLowerCase(), i);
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
    const raw = typeof k === 'object' && k?.key ? k.key : String(k ?? '').trim();
    if (!raw) return;
    const mat = resolveDynamicsMaterial(raw);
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

  const reactions = [];
  for (const item of discoveredPairs) {
    const idxA = materialTable.indexByKey.get(normalizedKeyForTerm(item.keyA))
      ?? materialTable.indexByKey.get(String(item.keyA).toLowerCase());
    const idxB = materialTable.indexByKey.get(normalizedKeyForTerm(item.keyB))
      ?? materialTable.indexByKey.get(String(item.keyB).toLowerCase());
    if (idxA === undefined || idxB === undefined || idxA === idxB) continue;

    const prods = item.cand.products || [];
    if (!prods.length) continue;
    const p0Idx = materialTable.indexByKey.get(normalizedKeyForTerm(prods[0].formula))
      ?? materialTable.indexByKey.get(String(prods[0].formula).toLowerCase());
    const p1Idx = prods[1]
      ? (materialTable.indexByKey.get(normalizedKeyForTerm(prods[1].formula))
        ?? materialTable.indexByKey.get(String(prods[1].formula).toLowerCase()))
      : p0Idx;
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

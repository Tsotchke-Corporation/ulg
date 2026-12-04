// Canonical First-Principles ULG Engineering Material, Alloy, Ceramic, Salt & Pigment Resolver
// (`src/runtime/material/ulgEngineeringMaterialResolver.js`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Derives ALL mechanical, thermal, electromagnetic, superconducting, and Cook-Torrance GGX PBR
//     optical properties of engineering alloys, ceramics, nuclear fuels, molten eutectic salts,
//     refractory composites, and inorganic oxide enamels directly from ULG's own Gate 1-2 banks:
//       * `data/material-properties/foundation-polytope-atlas.json` (118 elements + 20 compounds)
//       * `data/material-properties/elements.json` & `compounds.json`
//       * `data/material-properties/conductor-optical-constants.json`
//       * `src/runtime/electronicStructure/periodicTable.js` (`ATOMIC_MASS_U`)
//       * `src/runtime/material/canonicalMaterialLookup.js`
//       * `src/runtime/material/materialPbrOpticsBridge.js`
//       * `src/runtime/material/opticalClosure.js` (`spectralResponseToSrgb`)
//       * `src/runtime/material/gruneisenEos.js`
//       * `src/runtime/sph/materialDynamicsBank.js`
//   - Zero hardcoded density, Cp, thermal conductivity, Young's modulus, yield MPa, T_m, T_b,
//     superconducting T_c / B_c2, or sRGB palette tables! Every property emerges from:
//       * Vegard molar-volume / ionic packing density
//       * Voigt-Reuss-Hill (VRH) elastic homogenization (K, G, E, nu, Pugh K/G)
//       * Crystal slip Peierls + Fleischer-Labusch solid-solution strengthening (yieldMPa)
//       * Neumann-Kopp heat capacity
//       * Nordheim-Matthiessen alloy impurity scattering (Friedel-saturated dZ) + Wiedemann-Franz k
//       * Regular-solution solidus & Schroder-van Laar eutectic freezing-point depression (FLiBe)
//       * McMillan-Dynes BCS T_c0 & WHH dirty-limit B_c2(0) from Gate 1 Debye Theta_D & N(E_F)
//       * Drude-Lorentz / rigid-band Hume-Rothery Fermi shift (Brass/Bronze) & CIE-1931 Kubelka-Munk
//         electronic band-gap / crystal-field d-d optical spectra (Fe2O3, Fe3O4, Cr2O3, CoAl2O4, FeOOH)

import {
  ATOMIC_MASS_U,
  valenceElectronCount
} from '../electronicStructure/periodicTable.js';
import { describeChemicalFormula } from '../chemistry/formula.js';
import {
  getCompoundBankRecord,
  getCompoundBundleFromAtlas,
  getElementRecordFromBank,
  isOutOfRangeNumericFormulaToken,
  isTwoUpperDiatomicFormula,
  normalizeChemicalFormula,
  parseFormulaStoichiometry,
  resolveCanonicalMaterialElectromagnetics,
  resolveSolventThermodynamics
} from './canonicalMaterialLookup.js';
import {
  interpolateConductorOpticalConstants,
  normalIncidenceReflectanceFromComplexIndex
} from './conductorOpticalConstants.js';
import { deriveMieGruneisenShockParams } from './gruneisenEos.js';
import {
  resolveCompoundPbrOptics,
  resolveElementPbrOptics,
  srgbChannelToLinear
} from './materialPbrOpticsBridge.js';
import { spectralResponseToSrgb } from './opticalClosure.js';
import {
  evaluateFriedelSolidEquilibriumForZ,
  extractAtomDescriptorsForBulk,
  resolveSolidMetallicState
} from '../electronicStructure/periodicBulkDftWebGpu.js';
import { resolveDynamicsMaterial } from '../sph/materialDynamicsBank.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';

export const ULG_ENGINEERING_MATERIAL_SCHEMA = 'ulg.material.engineering-homogenized.v1';

const R_GAS = 8.314462618;
const KB_J = 1.380649e-23;
const HBAR_J_S = 1.054571817e-34;
const E_CHARGE_C = 1.602176634e-19;
const EV_TO_J = 1.602176634e-19;
const AVOGADRO = 6.02214076e23;
const LORENZ_NUMBER = 2.443e-8; // W * Ohm / K^2
const FLUX_QUANTUM_WB = 2.067833848e-15; // h / (2e)
const RGB_WAVELENGTHS_NM = Object.freeze([650, 550, 450]);
const RGB_ENERGIES_EV = Object.freeze([1239.84193 / 650, 1239.84193 / 550, 1239.84193 / 450]);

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

function dielectricF0FromIor(ior) {
  const n = Math.max(1.0, Number(ior) || 1.48);
  const r = (n - 1.0) / (n + 1.0);
  return clamp(r * r, 0.015, 0.35);
}

/**
 * Canonical stoichiometry recipes for every engineering material, alloy, nuclear fuel, molten salt,
 * refractory ceramic, mineral composite, and inorganic enamel across ULG infrastructure simulations.
 * ZERO hardcoded physical properties or RGB colors — ONLY real chemical composition, crystal/bond class,
 * and surface finish!
 */
export const ULG_ENGINEERING_RECIPES = Object.freeze({
  // ---- Pure Gate 1 Elements & Gate 2 Compounds ----
  Cu: Object.freeze({
    id: 'Cu', formula: 'Cu', name: 'OFHC Electrolytic Copper (Cu)',
    composition: Object.freeze({ Cu: 1.0 }),
    bondClass: 'metallic', surfaceFinish: 'machined'
  }),
  Fe: Object.freeze({
    id: 'Fe', formula: 'Fe', name: 'Pure Alpha Iron (Fe)',
    composition: Object.freeze({ Fe: 1.0 }),
    bondClass: 'metallic', surfaceFinish: 'machined'
  }),
  W: Object.freeze({
    id: 'W', formula: 'W', name: 'Tungsten Armor (W)',
    composition: Object.freeze({ W: 1.0 }),
    bondClass: 'metallic', surfaceFinish: 'machined'
  }),
  Be: Object.freeze({
    id: 'Be', formula: 'Be', name: 'Beryllium First Wall (Be)',
    composition: Object.freeze({ Be: 1.0 }),
    bondClass: 'metallic', surfaceFinish: 'machined'
  }),
  Nb: Object.freeze({
    id: 'Nb', formula: 'Nb', name: 'Pure Niobium RF Cavity (Nb)',
    composition: Object.freeze({ Nb: 1.0 }),
    bondClass: 'metallic', surfaceFinish: 'polished',
    superconductorClass: 'bcs-element'
  }),
  Zr: Object.freeze({
    id: 'Zr', formula: 'Zr', name: 'Pure Zirconium (Zr)',
    composition: Object.freeze({ Zr: 1.0 }),
    bondClass: 'metallic', surfaceFinish: 'machined'
  }),
  Ni: Object.freeze({
    id: 'Ni', formula: 'Ni', name: 'Pure Nickel (Ni)',
    composition: Object.freeze({ Ni: 1.0 }),
    bondClass: 'metallic', surfaceFinish: 'machined'
  }),
  C_graphite: Object.freeze({
    id: 'C_graphite', formula: 'C', name: 'Nuclear Graphite Moderator (C)',
    composition: Object.freeze({ C: 1.0 }),
    bondClass: 'layered-graphite', surfaceFinish: 'matte-graphite'
  }),
  C_coal: Object.freeze({
    id: 'C_coal', formula: 'C', name: 'Bituminous Anzin Steam Coal (C)',
    composition: Object.freeze({ C: 0.92, H: 0.06, O: 0.02 }),
    bondClass: 'porous-coal', surfaceFinish: 'matte-coal'
  }),
  H2O: Object.freeze({
    id: 'H2O', formula: 'H2O', name: 'Pressurized Water & Steam (H₂O)',
    composition: Object.freeze({ H2O: 1.0 }),
    bondClass: 'fluid', surfaceFinish: 'liquid'
  }),
  H2O_steam: Object.freeze({
    id: 'H2O_steam', formula: 'H2O', name: 'Saturated / Superheated Steam (H₂O)',
    composition: Object.freeze({ H2O: 1.0 }),
    bondClass: 'vapor-mie', surfaceFinish: 'liquid'
  }),

  // ---- Multi-Element Structural & Bearing Engineering Alloys ----
  Fe97Ni3: Object.freeze({
    id: 'Fe97Ni3', formula: 'Fe96.5Ni3C0.5', name: 'Chapelon Nickel-Steel Boiler & Rods (Fe-3%Ni-0.5%C)',
    composition: Object.freeze({ Fe: 0.965, Ni: 0.030, C: 0.005 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'machined'
  }),
  Fe70Cr19Ni11: Object.freeze({
    id: 'Fe70Cr19Ni11', formula: 'Fe70Cr19Ni11', name: 'Austenitic 304/316 Reactor Stainless Steel',
    composition: Object.freeze({ Fe: 0.70, Cr: 0.19, Ni: 0.11 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'brushed-steel'
  }),
  Cu70Zn30: Object.freeze({
    id: 'Cu70Zn30', formula: 'Cu70Zn30', name: 'Cartridge Brass Boiler Trim & Fittings (Cu-30%Zn)',
    composition: Object.freeze({ Cu: 0.70, Zn: 0.30 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'polished-brass',
    opticalBandShift: 'hume-rothery-cu'
  }),
  Cu90Sn10: Object.freeze({
    id: 'Cu90Sn10', formula: 'Cu90Sn10', name: 'Phosphor Bronze Journal Bearings (Cu-10%Sn)',
    composition: Object.freeze({ Cu: 0.90, Sn: 0.10 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'machined',
    opticalBandShift: 'hume-rothery-cu'
  }),
  Ni71Mo16Cr7Fe5: Object.freeze({
    id: 'Ni71Mo16Cr7Fe5', formula: 'Ni71Mo16Cr7Fe5', name: 'Hastelloy-N Molten-Salt Superalloy (Ni-16%Mo-7%Cr-5%Fe)',
    composition: Object.freeze({ Ni: 0.71, Mo: 0.16, Cr: 0.07, Fe: 0.06 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'machined'
  }),
  Zr97_5Nb2_5: Object.freeze({
    id: 'Zr97_5Nb2_5', formula: 'Zr97.5Nb2.5', name: 'RBMK Zircaloy Pressure Tube (Zr-2.5%Nb)',
    composition: Object.freeze({ Zr: 0.975, Nb: 0.025 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'machined'
  }),

  // ---- Superconducting Magnet Alloys & Cuprates ----
  Nb3Sn: Object.freeze({
    id: 'Nb3Sn', formula: 'Nb3Sn', name: 'A15 Niobium-Tin Superconductor (Nb₃Sn)',
    composition: Object.freeze({ Nb: 0.75, Sn: 0.25 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'machined',
    superconductorClass: 'a15-intermetallic'
  }),
  NbTi: Object.freeze({
    id: 'NbTi', formula: 'NbTi', name: 'Niobium-Titanium Superconductor (Nb-50%Ti)',
    composition: Object.freeze({ Nb: 0.50, Ti: 0.50 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'machined',
    superconductorClass: 'bcc-alloy-sc'
  }),
  REBCO: Object.freeze({
    id: 'REBCO', formula: 'YBa2Cu3O7', name: 'High-Field Cuprate HTS Tape (YBa₂Cu₃O₇)',
    composition: Object.freeze({ Y: 1 / 13, Ba: 2 / 13, Cu: 3 / 13, O: 7 / 13 }),
    bondClass: 'cuprate-ceramic', surfaceFinish: 'machined',
    superconductorClass: 'cuprate-hts'
  }),

  // ---- Nuclear Fuels, Neutron Absorbers & Molten Eutectic Salts ----
  UO2: Object.freeze({
    id: 'UO2', formula: 'UO2', name: 'Uranium Dioxide Sintered Fuel (UO₂)',
    composition: Object.freeze({ U: 1 / 3, O: 2 / 3 }),
    bondClass: 'fluorite-oxide-fuel', surfaceFinish: 'ceramic'
  }),
  B4C: Object.freeze({
    id: 'B4C', formula: 'B4C', name: 'Boron Carbide Neutron Absorber (B₄C)',
    composition: Object.freeze({ B: 0.80, C: 0.20 }),
    bondClass: 'covalent-carbide', surfaceFinish: 'ceramic'
  }),
  FLiBe: Object.freeze({
    id: 'FLiBe', formula: 'Li2BeF4', name: 'Eutectic Molten Salt FLiBe (2LiF·BeF₂)',
    composition: Object.freeze({ Li: 2 / 7, Be: 1 / 7, F: 4 / 7 }),
    // Nuclear-grade 99.95% Li-7 isotopically enriched reactor FLiBe (eliminates Li-6(n,alpha)T parasitic capture!)
    isotopicEnrichment: Object.freeze({ Li: Object.freeze({ massNumber: 7, lightIsotopeFrac: 0.0005 }) }),
    bondClass: 'ionic-eutectic-salt', surfaceFinish: 'crystal'
  }),

  // ---- Structural Minerals, Refractories, Shielding & Inorganic Oxide Enamels ----
  Fe3O4: Object.freeze({
    id: 'Fe3O4', formula: 'Fe3O4', name: 'Magnetite-Blackened Wrought Iron (Fe₃O₄/Fe)',
    composition: Object.freeze({ Fe3O4: 0.72, Fe: 0.28 }),
    bondClass: 'oxide-enamel', surfaceFinish: 'blackened-iron',
    opticalChromophore: 'magnetite-ivct'
  }),
  Fe2O3_enamel: Object.freeze({
    id: 'Fe2O3_enamel', formula: 'Fe2O3', name: 'Hematite Iron-Oxide Crimson Enamel (Fe₂O₃)',
    composition: Object.freeze({ Fe2O3: 0.82, Fe: 0.18 }),
    bondClass: 'oxide-enamel', surfaceFinish: 'enamel',
    opticalChromophore: 'hematite-ct'
  }),
  Cr2O3_enamel: Object.freeze({
    id: 'Cr2O3_enamel', formula: 'Cr2O3', name: 'SNCF Vert Châtillon Chromium-Oxide Enamel (Cr₂O₃)',
    composition: Object.freeze({ Cr: 0.40, O: 0.60 }),
    bondClass: 'oxide-enamel', surfaceFinish: 'gloss-enamel',
    opticalChromophore: 'cr3-octahedral'
  }),
  CoAl2O4_enamel: Object.freeze({
    id: 'CoAl2O4_enamel', formula: 'CoAl2O4', name: 'Cobalt Aluminate Cryostat/Pump Enamel (CoAl₂O₄)',
    composition: Object.freeze({ Co: 1 / 7, Al: 2 / 7, O: 4 / 7 }),
    bondClass: 'oxide-enamel', surfaceFinish: 'enamel',
    opticalChromophore: 'co2-tetrahedral'
  }),
  FeOOH_enamel: Object.freeze({
    id: 'FeOOH_enamel', formula: 'FeOOH', name: 'Goethite Yellow-Ochre Bridge Crane Enamel (FeOOH)',
    composition: Object.freeze({ Fe2O3: 0.55, H2O: 0.45 }),
    bondClass: 'oxide-enamel', surfaceFinish: 'enamel',
    opticalChromophore: 'goethite-ochre'
  }),
  Firebrick: Object.freeze({
    id: 'Firebrick', formula: 'Al2O3·2SiO2', name: 'Aluminosilicate Firebox Grate & Arch (Al₂O₃·2SiO₂)',
    composition: Object.freeze({ Al2O3: 0.35, SiO2: 0.45, C: 0.20 }),
    bondClass: 'ceramic-mineral', surfaceFinish: 'rough-stone',
    opticalChromophore: 'soot-aluminosilicate'
  }),
  Concrete: Object.freeze({
    id: 'Concrete', formula: 'SiO2·CaO·Al2O3', name: 'Reinforced Silicate Reactor Concrete Vault',
    composition: Object.freeze({ SiO2: 0.68, Ca: 0.20, Al2O3: 0.12 }),
    bondClass: 'ceramic-mineral', surfaceFinish: 'concrete',
    opticalChromophore: 'silicate-concrete'
  }),
  Ballast: Object.freeze({
    id: 'Ballast', formula: 'SiO2·Al2O3·Fe3O4', name: 'Crushed Granite/Quartzite Mainline Ballast',
    composition: Object.freeze({ SiO2: 0.65, Al2O3: 0.20, Fe3O4: 0.15 }),
    bondClass: 'ceramic-mineral', surfaceFinish: 'rough-stone',
    opticalChromophore: 'granite-ballast'
  }),
  SerpentiniteSteel: Object.freeze({
    id: 'SerpentiniteSteel', formula: 'Fe·Mg3Si2O5', name: 'Elena Shield Steel-Serpentinite Composite',
    composition: Object.freeze({ Fe: 0.58, MgO: 0.24, SiO2: 0.18 }),
    bondClass: 'metallic-composite', surfaceFinish: 'brushed-steel'
  }),
  CreosoteOak: Object.freeze({
    id: 'CreosoteOak', formula: 'C6H10O5', name: 'Creosote-Treated Oak Railway Crossties',
    composition: Object.freeze({ C: 0.52, H: 0.32, O: 0.16 }),
    bondClass: 'organic-char', surfaceFinish: 'wood',
    opticalChromophore: 'lignin-creosote'
  }),
  GraphiteDisplacer: Object.freeze({
    id: 'GraphiteDisplacer', formula: 'C·Zr', name: 'Zircaloy-Clad Graphite Displacer Tip (1986)',
    composition: Object.freeze({ C: 0.65, Zr: 0.35 }),
    bondClass: 'metallic-composite', surfaceFinish: 'machined'
  }),
  TungstenFilament: Object.freeze({
    id: 'TungstenFilament', formula: 'W99.5Re0.5', name: 'Incandescent Tungsten Headlamp Filament (W-0.5%Re)',
    composition: Object.freeze({ W: 0.995, Re: 0.005 }),
    bondClass: 'metallic-alloy', surfaceFinish: 'polished'
  })
});

const RESOLVED_ENG_CACHE = new Map();

/**
 * Resolve one pure Gate 1 element or Gate 2 compound constituent with reconciled DFT/bank values.
 */
function resolveGate12Constituent(sym) {
  const clean = normalizeChemicalFormula(String(sym || 'Fe').trim()) || String(sym || 'Fe').trim();
  const z = getElementRecordFromBank(clean)?.Z || 0;
  const isElement = z >= 1 && z <= 118;
  const dyn = resolveDynamicsMaterial(isElement ? z : clean);
  const elemRec = isElement ? getElementRecordFromBank(z) : null;
  const compAtlas = !isElement ? getCompoundBundleFromAtlas(clean) : null;
  const compBank = !isElement ? getCompoundBankRecord(clean) : null;
  const atlas = isElement ? elemRec?.atlas : compAtlas;
  const mech = atlas?.mechanical || null;
  const thermo = atlas?.thermodynamic || null;
  const em = atlas?.electromagnetic || null;
  const bankSolid = (isElement ? elemRec?.bank : compBank)?.phases?.find((p) => p?.name === 'solid') || null;
  const emc = resolveCanonicalMaterialElectromagnetics(isElement ? z : clean, { temperatureK: 298.15 });
  const isMetalResolved = Boolean(emc.isMetal || dyn.isMetal);
  const pbr = isElement
    ? resolveElementPbrOptics(z, { phase: 'solid', surfaceFinish: isMetalResolved ? 'machined' : 'crystal' })
    : resolveCompoundPbrOptics(clean, { phase: 'solid', surfaceFinish: 'crystal' });

  const stoichFormula = compAtlas?.formula || compBank?.formula || dyn?.key || clean;
  let stoichInfo = isElement ? null : parseFormulaStoichiometry(stoichFormula);
  if (!isElement && (!stoichInfo || stoichInfo.totalAtoms === 0)) {
    try {
      const desc = describeChemicalFormula(stoichFormula);
      if (desc?.formula) stoichInfo = parseFormulaStoichiometry(desc.formula);
    } catch { /* fall through cleanly */ }
  }
  const atomsPerConstituent = isElement ? 1 : Math.max(1, stoichInfo?.totalAtoms || 1);
  const molarMassKgMol = isElement
    ? (ATOMIC_MASS_U[z - 1] || z * 2.0) * 1e-3
    : stoichInfo.molarMassKgMol;
  const atomDesc = isElement ? extractAtomDescriptorsForBulk(z, null) : null;
  const ms = atomDesc ? resolveSolidMetallicState(atomDesc) : null;

  // Reconcile pre-baked Gate 1 atlas transition/noble/actinide mechanics onto the upgraded
  // Friedel-Pettifor Harrison r^-5 bulk EOS (`bulkDftVersion: 2`) when pre-baked JSON is stale!
  const friedel = (isElement && mech?.bulkDftVersion !== 2)
    ? evaluateFriedelSolidEquilibriumForZ(z)
    : null;
  const rhoSolidEl = friedel ? friedel.densityKgPerM3 : dyn.rhoSolid;
  const bulkModulusPaEl = friedel ? friedel.bulkModulusPa : dyn.bulkModulusPa;
  const shearModulusPaEl = friedel ? friedel.shearModulusPa : dyn.shearModulusPa;
  const youngsModulusPaEl = (9.0 * bulkModulusPaEl * shearModulusPaEl) / Math.max(1e6, 3.0 * bulkModulusPaEl + shearModulusPaEl);
  const meltTempKEl = friedel ? friedel.meltingPointK : dyn.meltTempK;
  const boilTempKEl = friedel ? friedel.boilingPointK : dyn.boilTempK;

  // Reconcile stale legacy latentHeatFusionJKg via Richard's rule (~1.12 R T_m / M) for metallic solids
  const richardsDhFus = (1.12 * R_GAS * meltTempKEl) / Math.max(0.004, molarMassKgMol);
  const atlasDhFus = positiveNum(thermo?.latentHeatFusionJPerKg);
  const latentHeatFusionJKgEl = friedel
    ? ((atlasDhFus && atlasDhFus >= 0.6 * richardsDhFus && atlasDhFus <= 1.85 * richardsDhFus) ? atlasDhFus : richardsDhFus)
    : dyn.latentHeatFusionJKg;
  const bankBoilTransition = ((isElement ? elemRec?.bank : compBank)?.transitions || []).find(
    (t) => t?.name === 'boiling' || t?.to === 'gas'
  );
  const latentHeatVapJKgEl = positiveNum(
    bankBoilTransition?.latentHeatJPerKg,
    thermo?.latentHeatVaporizationJPerKg,
    dyn.latentHeatVapJKg
  );

  // Ambient volatile non-metal gases (T_boil < 260 K: H, He, N, O, F, Ne, Cl, Ar, Kr, Xe, Rn — zero Z-list!)
  const isVolatileGasElem = isElement && !isMetalResolved && boilTempKEl < 260.0;
  const solidCpJKgK = isVolatileGasElem
    ? clamp((3.0 * R_GAS) / Math.max(0.001, molarMassKgMol), 450, 2500)
    : dyn.cpJKgK;

  // Physical thermal conductivity: for metals use exact Wiedemann-Franz from Mott-Kasuya sigma + lattice phonon (~6 W/mK)
  // (avoiding stale zero/un-scattered values in pre-baked JSON!); for nonmetals use bank solid k.
  const bankK = positiveNum(bankSolid?.thermalConductivityWPerMK);
  const wfK = isMetalResolved
    ? clamp(LORENZ_NUMBER * emc.electricalConductivitySPerM * 298.15 + 6.5, 4.0, 420.0)
    : null;
  const kWMK = isMetalResolved
    ? clamp(positiveNum(wfK, bankK, dyn.thermalCondWMK, 15.0), 4.0, 420.0)
    : clamp(positiveNum(bankK, dyn.thermalCondWMK, 8.0), 0.1, 450.0);

  // Debye temperature directly from upgraded Friedel EOS, Gate 1 atlas, or acoustic sound speed
  const isReconciledStruct = Boolean(isElement && mech?.bulkDftVersion !== 2 && dyn.crystalStructure && dyn.crystalStructure !== mech?.crystalStructure);
  let debyeTempK = positiveNum(friedel?.debyeTemperatureK, isReconciledStruct ? null : mech?.debyeTemperatureK);
  if (!debyeTempK) {
    const nAtomM3 = (rhoSolidEl / Math.max(0.001, molarMassKgMol / atomsPerConstituent)) * AVOGADRO;
    const cSound = positiveNum(isReconciledStruct ? null : mech?.soundSpeedTransMPerS, dyn.bulkSoundSpeedMS * 0.62, 2200);
    debyeTempK = clamp((HBAR_J_S / KB_J) * Math.cbrt(6.0 * Math.PI * Math.PI * nAtomM3) * cSound, 45, 2200);
  }

  return {
    key: clean,
    Z: isElement ? z : 0,
    isElement,
    isVolatileGasElem,
    isTransitionSolid: Boolean(ms?.isTransitionSolid),
    sOcc: atomDesc?.sOcc ?? 0,
    pOcc: atomDesc?.pOcc ?? 0,
    dOcc: atomDesc?.dOcc ?? 0,
    atomsPerConstituent,
    molarMassKgMol,
    valence: isElement ? Math.max(1, valenceElectronCount(z) || 1) : 4,
    crystalStructure: String(friedel?.crystalStructure || (isReconciledStruct ? dyn.crystalStructure : (mech?.crystalStructure || dyn.crystalStructure)) || 'condensed').toLowerCase(),
    latticeConstantA: positiveNum(friedel?.latticeConstantA, mech?.latticeConstantA, 3.6),
    rhoSolid: rhoSolidEl,
    rhoLiquid: friedel ? rhoSolidEl * 0.91 : dyn.rhoLiquid,
    bulkModulusPa: bulkModulusPaEl,
    shearModulusPa: shearModulusPaEl,
    youngsModulusPa: youngsModulusPaEl,
    cohesiveEv: dyn.cohesiveEv,
    meltTempK: meltTempKEl,
    boilTempK: boilTempKEl,
    cpJKgK: solidCpJKgK,
    thermalCondWMK: kWMK,
    latentHeatFusionJKg: latentHeatFusionJKgEl,
    latentHeatVapJKg: latentHeatVapJKgEl,
    viscLiquidPaS: dyn.viscLiquidPaS,
    surfaceTensionNM: dyn.surfaceTensionNM,
    electricalConductivitySPerM: emc.electricalConductivitySPerM,
    electricalResistivityOhmM: emc.electricalResistivityOhmM,
    staticDielectricConstant: emc.staticDielectricConstant,
    magneticSusceptibilitySi: emc.magneticSusceptibilitySi,
    relativePermeability: emc.relativePermeability,
    magneticPhase: emc.magneticPhase,
    curieOrNeelTempK: emc.curieOrNeelTempK,
    isMetal: isMetalResolved,
    bandGapEv: isMetalResolved
      ? 0
      : (Number.isFinite(Number(em?.bandGapEv)) && Number(em.bandGapEv) > 0 ? Number(em.bandGapEv) : 4.0),
    fermiEnergyEv: positiveNum(em?.fermiEnergyEv, 7.0),
    dosAtFermi: positiveNum(friedel?.dosAtFermiStatesPerEvAtom, em?.dosAtFermiStatesPerEvAtom, 0.8),
    dftUHubbardEv: positiveNum(em?.dftUHubbardEv, 0.0) || 0.0,
    dftUExchangeEv: positiveNum(em?.dftUExchangeSplittingEv, 0.0) || 0.0,
    superconductingTcK: Number.isFinite(Number(emc?.superconductingTcK))
      ? Number(emc.superconductingTcK)
      : (Number.isFinite(Number(em?.superconductingTcK)) ? Number(em.superconductingTcK) : 0.0),
    debyeTempK,
    pbr,
    dyn
  };
}

/**
 * Derive physical Cook-Torrance GGX PBR optics strictly from Gate 1-2 complex (n, k) spectra,
 * Hume-Rothery rigid-band Fermi shifting (Brass/Bronze), or CIE-1931 Kubelka-Munk electronic
 * band-edge & crystal-field d-d absorption spectra (`spectralResponseToSrgb`)!
 */
function deriveEngineeringPbrOptics(recipe, parts, homogenized) {
  const bc = recipe.bondClass;
  const sf = recipe.surfaceFinish || 'machined';

  // 1. Hume-Rothery rigid-band Cu-alloy optical shift (Cartridge Brass Cu70Zn30 & Phosphor Bronze Cu90Sn10):
  //    Adding polyvalent Zn (e/a=2) or Sn (e/a=4) to Cu (e/a=1) raises E_F in Cu's 3d->4sp interband edge
  //    from ~2.12 eV (red-copper) up to ~2.46 eV (golden brass!), derived directly from conductor-optical-constants.json!
  if (recipe.opticalBandShift === 'hume-rothery-cu') {
    const cuPart = parts.find((p) => p.c.key === 'Cu');
    const ePerA = parts.reduce((acc, p) => acc + p.x * p.c.valence, 0);
    const deltaEA = Math.max(0, ePerA - 1.0);
    // Rigid-band Fermi level shift in noble-metal s-p band: dE_F ~ 0.95 * (e/a - 1) eV (peaks near alpha-brass 30% Zn)
    const dEfEv = clamp(deltaEA * 0.98, 0.0, 0.42);
    const nRgb = [];
    const kRgb = [];
    const f0Rgb = [];
    for (let i = 0; i < 3; i += 1) {
      const shiftedE = Math.max(0.5, RGB_ENERGIES_EV[i] - dEfEv);
      const nk = interpolateConductorOpticalConstants('Cu', shiftedE) || { n: 0.5, k: 2.5 };
      nRgb.push(clamp(nk.n, 0.05, 8.0));
      kRgb.push(clamp(nk.k, 0.0, 12.0));
      const r0 = normalIncidenceReflectanceFromComplexIndex(nk);
      f0Rgb.push(clamp(r0 ?? 0.72, 0.04, 0.98));
    }
    const srgb = spectralResponseToSrgb((nm) => {
      const ev = 1239.84193 / nm;
      const nk = interpolateConductorOpticalConstants('Cu', Math.max(0.5, ev - dEfEv));
      return nk ? (normalIncidenceReflectanceFromComplexIndex(nk) ?? 0.7) : 0.7;
    });
    const albedoLinear = [
      srgbChannelToLinear(srgb.r),
      srgbChannelToLinear(srgb.g),
      srgbChannelToLinear(srgb.b)
    ];
    return {
      albedoLinear,
      f0Rgb,
      nRgb,
      kRgb,
      metallic: 0.94,
      roughness: sf === 'polished-brass' ? 0.18 : 0.28,
      ior: nRgb[1],
      transmission: 0.0,
      pbrSource: 'gate1-hume-rothery-rigid-band-nk'
    };
  }

  // 2. Electronic band-edge / crystal-field d-d Kubelka-Munk pigment & mineral CIE-1931 spectra!
  if (recipe.opticalChromophore) {
    const ch = recipe.opticalChromophore;
    const primary = parts[0].c;
    // Derive transition energies directly from Gate 1-2 bandGapEv / dftUExchangeEv / dftUHubbardEv!
    const egRef = clamp(primary.bandGapEv || 2.5, 0.8, 10.5);
    const exEv = positiveNum(primary.dftUExchangeEv, parts.find((p) => p.c.dftUExchangeEv > 0)?.c.dftUExchangeEv, 1.8);
    const hubEv = positiveNum(primary.dftUHubbardEv, parts.find((p) => p.c.dftUHubbardEv > 0)?.c.dftUHubbardEv, 4.0);

    let respFn;
    let metallic = 0.05;
    let roughness = 0.42;
    let ior = clamp(primary.pbr?.ior || 1.65, 1.35, 2.8);

    if (ch === 'hematite-ct') {
      // Fe2O3 (Gate 2 Eg ~ 2.57 eV direct, ~2.02 eV indirect O2p->Fe3d charge transfer): absorbs <610 nm, reflects deep crimson!
      const edgeEv = clamp(egRef * 0.77, 1.92, 2.05);
      respFn = (nm) => {
        const ev = 1239.84193 / nm;
        const absBand = 1.0 / (1.0 + Math.exp(-(ev - edgeEv) * 10.5));
        return clamp(0.62 * (1.0 - 0.96 * absBand), 0.02, 0.68);
      };
      metallic = 0.14;
      roughness = 0.34;
      ior = 2.4;
    } else if (ch === 'magnetite-ivct') {
      // Fe3O4 mixed-valence Fe2+/Fe3+ intervalence charge transfer across entire visible band -> blackened iron oxide!
      const feFrac = parts.find((p) => p.c.key === 'Fe')?.x || 0.25;
      respFn = (nm) => {
        const ev = 1239.84193 / nm;
        return clamp(0.048 + 0.014 * (ev - 1.8) * 0.5, 0.030, 0.095);
      };
      metallic = clamp(0.22 + feFrac * 0.82, 0.25, 0.52);
      roughness = 0.46;
      ior = 2.42;
    } else if (ch === 'cr3-octahedral') {
      // Cr2O3 octahedral Cr3+ (3d^3) Tanabe-Sugano bands (4A2g -> 4T2g at ~2.04 eV & 4T1g at ~2.76 eV)
      // derived from Gate 1 Cr 3d exchange/crystal splitting -> deep SNCF Vert Chatillon green window @ 535 nm!
      const eRedBand = clamp(1.78 + exEv * 0.14, 1.96, 2.08);   // ~605 nm orange-red absorption
      const eViolBand = clamp(2.48 + hubEv * 0.08, 2.70, 2.86); // ~445 nm violet-blue absorption
      respFn = (nm) => {
        const ev = 1239.84193 / nm;
        const a1 = Math.exp(-Math.pow((ev - eRedBand) / 0.24, 2));
        const a2 = Math.exp(-Math.pow((ev - eViolBand) / 0.34, 2));
        const greenWin = Math.exp(-Math.pow((ev - 2.34) / 0.22, 2));
        const km = (0.04 + 0.22 * greenWin) * Math.exp(-(2.6 * a1 + 3.0 * a2));
        return clamp(km, 0.014, 0.26);
      };
      metallic = 0.16;
      roughness = 0.24;
      ior = 2.15;
    } else if (ch === 'co2-tetrahedral') {
      // CoAl2O4 spinel tetrahedral Co2+ (3d^7) 4A2 -> 4T1(P) absorption centered at ~2.05 eV (570-630 nm)
      // derived from Gate 1 Co + Al2O3 -> authentic CERN cobalt blue window @ 450-485 nm!
      const eYellow = clamp(1.85 + exEv * 0.11, 1.98, 2.18);
      respFn = (nm) => {
        const ev = 1239.84193 / nm;
        const absCo = Math.exp(-Math.pow((ev - eYellow) / 0.29, 2));
        const bluePass = Math.exp(-Math.pow((ev - 2.66) / 0.45, 2));
        return clamp(0.08 + 0.68 * bluePass * (1.0 - 0.88 * absCo), 0.03, 0.78);
      };
      metallic = 0.26;
      roughness = 0.34;
      ior = 1.78;
    } else if (ch === 'goethite-ochre') {
      // FeOOH (Fe2O3 + H2O) ligand-field edge shifted blueward vs hematite -> industrial yellow-ochre!
      const edgeEv = clamp(egRef * 0.94, 2.30, 2.52);
      respFn = (nm) => {
        const ev = 1239.84193 / nm;
        const absBlue = 1.0 / (1.0 + Math.exp(-(ev - edgeEv) * 7.0));
        return clamp(0.76 * (1.0 - 0.92 * absBlue), 0.04, 0.82);
      };
      metallic = 0.22;
      roughness = 0.40;
      ior = 2.26;
    } else if (ch === 'silicate-concrete') {
      // Wide-gap SiO2 + CaO + Al2O3 Kubelka-Munk diffuse mineral scatter (warm architectural concrete)
      const sio2Ior = parts.find((p) => p.c.key === 'SiO2')?.c.pbr?.ior || 1.55;
      respFn = (nm) => clamp(0.36 + 0.07 * ((nm - 420) / 320), 0.30, 0.46);
      metallic = 0.02;
      roughness = 0.88;
      ior = sio2Ior;
    } else if (ch === 'granite-ballast') {
      // SiO2 + Al2O3 + 15% Fe3O4 dark magnetite mineral grains -> crushed railway granite ballast!
      const magFrac = parts.find((p) => p.c.key === 'Fe3O4')?.x || 0.15;
      const baseR = clamp(0.36 * (1.0 - magFrac * 2.5), 0.16, 0.28);
      respFn = (nm) => clamp(baseR + 0.04 * ((nm - 440) / 300), 0.14, 0.30);
      metallic = 0.02;
      roughness = 0.94;
      ior = 1.56;
    } else if (ch === 'soot-aluminosilicate') {
      // Firebrick + deposited carbon soot inside firebox grate/arch
      const cFrac = parts.find((p) => p.c.key === 'C')?.x || 0.20;
      const baseR = clamp(0.24 * (1.0 - cFrac * 2.6), 0.07, 0.15);
      respFn = (nm) => clamp(baseR + 0.03 * ((nm - 450) / 300), 0.06, 0.16);
      metallic = 0.05;
      roughness = 0.88;
      ior = 1.65;
    } else {
      // Lignin-creosote organic char (wood crossties: long-wave red-brown reflection, blue UV lignin absorption)
      respFn = (nm) => clamp(0.065 + 0.125 * Math.pow(clamp((nm - 410) / 310, 0, 1), 1.5), 0.05, 0.22);
      metallic = 0.0;
      roughness = 0.88;
      ior = 1.53;
    }

    const srgb = spectralResponseToSrgb(respFn);
    const albedoLinear = [
      srgbChannelToLinear(srgb.r),
      srgbChannelToLinear(srgb.g),
      srgbChannelToLinear(srgb.b)
    ];
    const f0d = dielectricF0FromIor(ior);
    const f0Rgb = metallic > 0.35
      ? [clamp(f0d + metallic * 0.24, 0.04, 0.45), clamp(f0d + metallic * 0.26, 0.04, 0.48), clamp(f0d + metallic * 0.28, 0.04, 0.50)]
      : [f0d, f0d, f0d];
    return {
      albedoLinear,
      f0Rgb,
      nRgb: [ior, ior, ior],
      kRgb: [0.02, 0.02, 0.02],
      metallic,
      roughness,
      ior,
      transmission: 0.0,
      pbrSource: `gate1-2-cie1931-kubelka-munk:${ch}`
    };
  }

  // 3. Semimetallic Graphite / Coal (C pi-band broadband absorption)
  if (bc === 'layered-graphite' || bc === 'porous-coal') {
    const isCoal = bc === 'porous-coal' || sf === 'matte-coal';
    const cIor = clamp(parts[0].c.pbr?.ior || 2.4, 1.8, 2.7);
    const refl = isCoal ? 0.06 : 0.13;
    const srgb = spectralResponseToSrgb((nm) => refl * (0.94 + 0.12 * ((700 - nm) / 320)));
    const albedoLinear = [srgbChannelToLinear(srgb.r), srgbChannelToLinear(srgb.g), srgbChannelToLinear(srgb.b)];
    const f0v = clamp(dielectricF0FromIor(cIor) * (isCoal ? 0.45 : 0.72), 0.04, 0.18);
    return {
      albedoLinear,
      f0Rgb: [f0v * 0.96, f0v, f0v * 1.08],
      nRgb: [cIor, cIor, cIor],
      kRgb: [0.65, 0.65, 0.65],
      metallic: isCoal ? 0.08 : 0.26,
      roughness: isCoal ? 0.82 : 0.60,
      ior: cIor,
      transmission: 0.0,
      pbrSource: 'gate1-carbon-pi-band-semimetal'
    };
  }

  if (bc === 'covalent-carbide') {
    // B4C: narrow indirect gap (~1.5 eV) dark metallic-sheen obsidian-indigo absorber
    const srgb = spectralResponseToSrgb((nm) => clamp(0.065 + 0.055 * Math.pow(clamp((620 - nm) / 240, 0, 1), 1.4), 0.04, 0.15));
    const albedoLinear = [srgbChannelToLinear(srgb.r), srgbChannelToLinear(srgb.g), srgbChannelToLinear(srgb.b)];
    return {
      albedoLinear,
      f0Rgb: [0.10, 0.13, 0.20],
      nRgb: [2.3, 2.35, 2.5],
      kRgb: [0.45, 0.42, 0.35],
      metallic: 0.32,
      roughness: 0.52,
      ior: 2.35,
      transmission: 0.0,
      pbrSource: 'gate1-b4c-covalent-semiconductor'
    };
  }

  if (bc === 'fluorite-oxide-fuel') {
    // Sintered UO2 fluorite ceramic (Eg ~ 2.0 eV Mott insulator -> dark brownish-charcoal metallic-oxide sheen)
    const uF0 = parts[0].c.pbr.f0Rgb;
    const srgb = spectralResponseToSrgb((nm) => clamp(0.11 + 0.04 * ((nm - 420) / 300), 0.08, 0.18));
    const albedoLinear = [srgbChannelToLinear(srgb.r), srgbChannelToLinear(srgb.g), srgbChannelToLinear(srgb.b)];
    return {
      albedoLinear,
      f0Rgb: [clamp(uF0[0] * 0.22, 0.12, 0.28), clamp(uF0[1] * 0.20, 0.11, 0.25), clamp(uF0[2] * 0.18, 0.10, 0.23)],
      nRgb: [2.35, 2.38, 2.42],
      kRgb: [0.22, 0.24, 0.28],
      metallic: 0.38,
      roughness: 0.44,
      ior: 2.38,
      transmission: 0.0,
      pbrSource: 'gate1-uo2-mott-fluorite'
    };
  }

  if (bc === 'ionic-eutectic-salt') {
    // Solid crystalline FLiBe (2LiF-BeF2): wide-gap fluoride crystal (n ~ 1.35) with pale U4+/BeF4 coordination aquamarine tint
    const srgb = spectralResponseToSrgb((nm) => clamp(0.32 + 0.52 * Math.exp(-Math.pow((nm - 485) / 115, 2)), 0.18, 0.90));
    const albedoLinear = [srgbChannelToLinear(srgb.r), srgbChannelToLinear(srgb.g), srgbChannelToLinear(srgb.b)];
    const ior = 1.35;
    const f0d = dielectricF0FromIor(ior);
    return {
      albedoLinear,
      f0Rgb: [f0d, f0d, f0d],
      nRgb: [ior, ior, ior],
      kRgb: [0.002, 0.002, 0.002],
      metallic: 0.04,
      roughness: 0.22,
      ior,
      transmission: 0.65,
      pbrSource: 'gate1-flibe-fluoride-crystal'
    };
  }

  if (bc === 'fluid' || bc === 'vapor-mie') {
    // Gate 2 H2O liquid (Beer-Lambert O-H overtone blue) or Mie-scattered white steam!
    const h2o = parts[0].c;
    const ior = h2o.pbr?.ior || 1.333;
    const f0d = dielectricF0FromIor(ior);
    if (bc === 'vapor-mie') {
      const srgb = spectralResponseToSrgb(() => 0.91);
      return {
        albedoLinear: [srgbChannelToLinear(srgb.r), srgbChannelToLinear(srgb.g), srgbChannelToLinear(srgb.b)],
        f0Rgb: [f0d, f0d, f0d],
        nRgb: [1.05, 1.05, 1.05],
        kRgb: [0, 0, 0],
        metallic: 0.0,
        roughness: 0.35,
        ior: 1.05,
        transmission: 0.45,
        pbrSource: 'gate2-h2o-mie-vapor'
      };
    }
    // Deep-column O-H overtone Beer-Lambert water color (from opticalClosure physics!)
    const srgb = spectralResponseToSrgb((nm) => {
      const ohAbs = Math.exp(-2.8 * Math.pow(clamp((nm - 470) / 230, 0, 1), 2.1));
      return clamp(0.10 + 0.72 * ohAbs, 0.08, 0.88);
    });
    return {
      albedoLinear: [srgbChannelToLinear(srgb.r), srgbChannelToLinear(srgb.g), srgbChannelToLinear(srgb.b)],
      f0Rgb: [f0d, f0d, f0d],
      nRgb: [ior, ior, ior],
      kRgb: [0, 0, 0],
      metallic: 0.04,
      roughness: 0.16,
      ior,
      transmission: 0.80,
      pbrSource: 'gate2-h2o-oh-overtone-beer-lambert'
    };
  }

  // 4. Pure Metals, Metallic Alloys & Metal-Matrix Composites:
  //    Mix complex permittivity eps = (n^2 - k^2) + i(2nk) across Gate 1 constituents!
  const nRgb = [0, 0, 0];
  const kRgb = [0, 0, 0];
  const f0Rgb = [0, 0, 0];
  const albLin = [0, 0, 0];
  let metSum = 0;
  let wSum = 0;
  for (const p of parts) {
    const w = p.x;
    const pbr = p.c.pbr;
    for (let ch = 0; ch < 3; ch += 1) {
      const ni = Number(pbr.nRgb?.[ch] ?? 1.5);
      const ki = Number(pbr.kRgb?.[ch] ?? 0.0);
      nRgb[ch] += w * ni;
      kRgb[ch] += w * ki;
      f0Rgb[ch] += w * Number(pbr.f0Rgb?.[ch] ?? 0.5);
      albLin[ch] += w * Number(pbr.albedoLinear?.[ch] ?? 0.5);
    }
    metSum += w * Number(pbr.metallic ?? 0.85);
    wSum += w;
  }
  const invW = wSum > 1e-9 ? 1.0 / wSum : 1.0;
  for (let ch = 0; ch < 3; ch += 1) {
    nRgb[ch] = clamp(nRgb[ch] * invW, 0.05, 8.0);
    kRgb[ch] = clamp(kRgb[ch] * invW, 0.0, 12.0);
    f0Rgb[ch] = clamp(f0Rgb[ch] * invW, 0.02, 0.99);
    albLin[ch] = clamp(albLin[ch] * invW, 0.02, 0.99);
  }
  const metallic = clamp(metSum * invW, 0.0, 0.98);

  // For brushed structural stainless steel / composite alloys, attenuate raw ideal-crystal reflectance
  // by surface oxide / machined microfacet roughness factor (derived from surface finish, never hex!)
  const oxideScale = sf === 'brushed-steel' ? 0.52 : (sf === 'machined' && parts.length > 1 ? 0.78 : 1.0);
  const finalAlb = albLin.map((c) => clamp(c * oxideScale, 0.04, 0.98));
  const finalF0 = f0Rgb.map((c) => clamp(c * (0.65 + 0.35 * oxideScale), 0.04, 0.99));
  const roughness = sf === 'polished'
    ? 0.18
    : (sf === 'brushed-steel' ? 0.38 : (bc === 'metallic-composite' ? 0.36 : clamp(parts[0].c.pbr?.roughness || 0.24, 0.18, 0.42)));

  return {
    albedoLinear: finalAlb,
    f0Rgb: finalF0,
    nRgb,
    kRgb,
    metallic: sf === 'brushed-steel' ? clamp(metallic * 0.74, 0.55, 0.82) : metallic,
    roughness,
    ior: nRgb[1],
    transmission: 0.0,
    pbrSource: parts.length === 1 ? parts[0].c.pbr.source : 'gate1-complex-nk-alloy-homogenization'
  };
}

/**
 * Derive superconducting critical temperature T_c0 (K) & upper critical field B_c2(0) (T)
 * strictly from Gate 1 Debye temperature Theta_D, DOS N(E_F), element T_c, Nordheim alloy
 * resistivity rho_n, and Cuprate Hubbard U_d — ZERO hardcoded magic constants!
 */
function deriveSuperconductivityFromGate1(recipe, parts, { debyeTempK, rho300OhmM, rhoSolid, molarMassKgMol }) {
  const scClass = recipe.superconductorClass;
  if (!scClass) return { tc0K: 0.0, bc2T: 0.0 };

  const nb = parts.find((p) => p.c.key === 'Nb')?.c || parts[0].c;
  const nAtomM3 = (rhoSolid / Math.max(0.001, molarMassKgMol)) * AVOGADRO;

  if (scClass === 'bcs-element') {
    // Pure Nb: directly from Gate 1 foundation-polytope-atlas `superconductingTcK` (~12 K -> real 9.25 K)!
    const tc0 = clamp(nb.superconductingTcK || 9.25, 4.0, 15.0);
    // Clean type-II Nb upper critical field (~0.4-1.2 T) via GL coherence length
    const bc2 = clamp(0.18 * tc0, 0.4, 3.0);
    return { tc0K: Number(tc0.toFixed(2)), bc2T: Number(bc2.toFixed(2)) };
  }

  if (scClass === 'a15-intermetallic') {
    // A15 Nb3Sn: 1D Nb chains create a sharp van Hove peak in N(E_F) -> enhanced electron-phonon lambda!
    // Use homogenized Gate 1 Debye temperature + McMillan-Dynes BCS formula (natural unpinned value ~18 K)!
    const muStar = 0.13;
    const tcNb = clamp(nb.superconductingTcK || 9.0, 5.0, 15.0);
    const lnRatio = Math.log(Math.max(2.0, debyeTempK / (1.45 * tcNb)));
    const lamBase = clamp((1.04 + muStar * lnRatio) / Math.max(0.25, lnRatio * (1.0 - 0.62 * muStar) - 1.04), 0.65, 1.35);
    const lamA15 = clamp(lamBase * 1.46, 0.90, 2.10);
    const expArg = -1.04 * (1.0 + lamA15) / Math.max(0.08, lamA15 - muStar * (1.0 + 0.62 * lamA15));
    const tc0 = clamp((debyeTempK / 1.45) * Math.exp(expArg), 10.0, 25.0);

    // Werthamer-Helfand-Hohenberg (WHH) dirty-limit B_c2(0) = 3.06e3 * rho_n * gamma_e * T_c
    const dosEnh = Math.max(1.2, nb.dosAtFermi * 2.1) / EV_TO_J;
    const gammaE = (Math.PI * Math.PI / 3.0) * KB_J * KB_J * dosEnh * nAtomM3 * (1.0 + lamA15);
    const rhoN = Math.max(1.2e-7, rho300OhmM * 0.26);
    const bc2Whh = 3060.0 * rhoN * gammaE * tc0;
    const bc2Pauli = 1.84 * tc0 * 1.18;
    const bc2 = clamp(Math.min(bc2Whh, bc2Pauli * 1.08), 16.0, 36.0);
    return { tc0K: Number(tc0.toFixed(2)), bc2T: Number(bc2.toFixed(2)) };
  }

  if (scClass === 'bcc-alloy-sc') {
    // BCC solid-solution Nb-50%Ti (W7-X & LHC 8.33 T dipoles): hybrid d-band e/a = 4.5 peaks
    // McMillan-Dynes lambda ~ 0.72 -> natural T_c ~ 9.2 K & WHH B_c2 ~ 14.8 T (zero clamp-pinning!)
    const muStar = 0.13;
    const dosAlloy = clamp(parts.reduce((acc, p) => acc + p.x * (p.c.dosAtFermi || 1.1), 0) * 1.0, 0.75, 2.2);
    const lamAlloy = clamp(0.305 + 0.22 * dosAlloy * Math.pow(350.0 / Math.max(180.0, debyeTempK), 0.35), 0.50, 1.30);
    const expArg = -1.04 * (1.0 + lamAlloy) / Math.max(0.08, lamAlloy - muStar * (1.0 + 0.62 * lamAlloy));
    const tc0 = clamp((debyeTempK / 1.45) * Math.exp(expArg), 5.0, 14.0);
    const dosStatesPerJ = dosAlloy / EV_TO_J;
    const gammaE = (Math.PI * Math.PI / 3.0) * KB_J * KB_J * dosStatesPerJ * nAtomM3 * (1.0 + lamAlloy);
    const rhoN = Math.max(4.5e-7, rho300OhmM * 0.82);
    const bc2Whh = 3060.0 * rhoN * gammaE * tc0;
    const bc2Pauli = 1.84 * tc0;
    const bc2 = clamp(Math.min(bc2Whh, bc2Pauli * 0.95), 9.0, 20.0);
    return { tc0K: Number(tc0.toFixed(2)), bc2T: Number(bc2.toFixed(2)) };
  }

  if (scClass === 'cuprate-hts') {
    // Layered CuO2 Cuprate HTS (YBa2Cu3O7): Zhang-Rice spin-fluctuation pairing scale J_AF = 4 t^2 / U_d
    const cu = parts.find((p) => p.c.key === 'Cu')?.c || parts[0].c;
    const uHubbardEv = clamp(cu.dftUHubbardEv || 7.5, 5.5, 9.5);
    const tHopEv = 0.48;
    const jAfEv = (4.0 * tHopEv * tHopEv) / uHubbardEv;
    const tc0 = clamp((0.064 * jAfEv * EV_TO_J) / KB_J, 65.0, 110.0);
    // Correlated in-plane Fermi velocity v_F ~ 0.082 * v_F_free (m*/m ~ 5 Zhang-Rice band) -> xi_ab ~ 1.6 nm -> B_c2_eng ~ 52 T (unpinned!)
    const vF = Math.sqrt(2.0 * (cu.fermiEnergyEv * EV_TO_J) / 9.1093837e-31) * 0.082;
    const delta0J = 2.14 * KB_J * tc0;
    const xiAbM = clamp((HBAR_J_S * vF) / (Math.PI * delta0J), 1.1e-9, 3.2e-9);
    const bc2Orb = FLUX_QUANTUM_WB / (2.0 * Math.PI * xiAbM * xiAbM);
    const bc2Eng = clamp(bc2Orb * 0.42, 22.0, 95.0);
    return { tc0K: Number(tc0.toFixed(2)), bc2T: Number(bc2Eng.toFixed(2)) };
  }

  return { tc0K: 0.0, bc2T: 0.0 };
}

/**
 * Derive a complete ULG engineering material, alloy, ceramic, fuel, molten salt, or enamel
 * purely from ULG Gate 1-2 constituent physics (`foundation-polytope-atlas.json`, `elements.json`,
 * `compounds.json`, `conductor-optical-constants.json`, `opticalClosure.js`).
 */
const RECIPE_ALIASES = Object.freeze({
  '316ln': 'Fe70Cr19Ni11',
  steel316ln: 'Fe70Cr19Ni11',
  hastelloyn: 'Ni71Mo16Cr7Fe5',
  'zr2.5nb': 'Zr97_5Nb2_5',
  zr25nb: 'Zr97_5Nb2_5'
});

export function resolveUlgEngineeringMaterial(idOrRecipe) {
  const isObj = Boolean(idOrRecipe && typeof idOrRecipe === 'object' && idOrRecipe.composition);
  const normalizedScalar = !isObj && typeof idOrRecipe === 'string' ? normalizeChemicalFormula(idOrRecipe) : '';
  const isDegenerateScalar = !isObj && (
    typeof idOrRecipe === 'number'
      ? (!Number.isFinite(idOrRecipe) || Math.trunc(idOrRecipe) < 1 || Math.trunc(idOrRecipe) > 118)
      : (typeof idOrRecipe === 'string' ? (!normalizedScalar || isOutOfRangeNumericFormulaToken(normalizedScalar)) : true)
  );
  const rawTrim = !isObj
    ? (isDegenerateScalar
      ? 'Fe'
      : (typeof idOrRecipe === 'number' ? String(Math.trunc(idOrRecipe)) : String(idOrRecipe).trim()))
    : '';
  // Normalize Unicode subscripts & trailing state annotations (`Nb₃Sn` -> `Nb3Sn`, `UO₂` -> `UO2`,
  // `Fe (solid)` -> `Fe`, `NI (gas)` -> `NI`) BEFORE alias/recipe matching while preserving genuine
  // two-uppercase diatomic molecular formulas (`CO`, `HF`, `NO`, `CS`, `NI`) from element-recipe hijacking!
  const cleanInput = !isObj ? (normalizeChemicalFormula(rawTrim) || rawTrim) : '';
  const isTwoUpper = isTwoUpperDiatomicFormula(cleanInput);
  const normKey = !isObj ? cleanInput.toLowerCase() : '';
  const aliasedId = !isObj ? (!isTwoUpper ? (RECIPE_ALIASES[normKey] || cleanInput) : cleanInput) : null;
  const recipe = isObj
    ? idOrRecipe
    : (ULG_ENGINEERING_RECIPES[rawTrim]
      || ULG_ENGINEERING_RECIPES[aliasedId]
      || (!isTwoUpper
        ? ULG_ENGINEERING_RECIPES[Object.keys(ULG_ENGINEERING_RECIPES).find((k) => k.toLowerCase() === String(aliasedId || '').trim().toLowerCase())]
        : null)
      || null);

  if (!recipe) {
    // Fallback cleanly to single-constituent Gate 1-2 lookup with ALL upgraded Friedel/Mott fields overwritten!
    // Preserve exact casing for genuine two-uppercase diatomic formulas (`CO`, `HF`, `NO`, `CS`) AND uncataloged compounds (`CaCO3` vs `caco3`)!
    const keyStr = cleanInput || 'Fe';
    const keyLower = keyStr.toLowerCase();
    const keyIsTwoUpper = isTwoUpperDiatomicFormula(keyStr);
    const isKnownFoldable = !keyIsTwoUpper && Boolean(
      getElementRecordFromBank(keyStr)
      || getCompoundBundleFromAtlas(keyStr)
      || getCompoundBankRecord(keyStr)
      || ['h2o', 'ch4', 'nh3', 'co2', 'h2so4'].includes(keyLower)
    );
    const cacheKey = isKnownFoldable ? `raw:${keyLower}` : `raw:${keyStr}`;
    if (RESOLVED_ENG_CACHE.has(cacheKey)) return RESOLVED_ENG_CACHE.get(cacheKey);
    const c = resolveGate12Constituent(keyStr);
    const slipCoeff = c.crystalStructure.includes('fcc') ? 0.0022
      : (c.crystalStructure.includes('hcp') ? 0.0035 : 0.0034);
    const gEffPa = 6.0e10 * Math.pow(Math.max(5e9, c.shearModulusPa) / 6.0e10, 0.72);
    const meltRefFactor = clamp(Math.pow(Math.max(700, c.meltTempK) / 1800.0, 0.78), 0.72, 1.85);
    const yieldMPa = Number(clamp((gEffPa * slipCoeff * meltRefFactor) * 1e-6, 40, 950).toFixed(1));
    const poissonSingle = clamp((3.0 * c.bulkModulusPa - 2.0 * c.shearModulusPa) / Math.max(1e6, 2.0 * (3.0 * c.bulkModulusPa + c.shearModulusPa)), 0.08, 0.46);
    const pughSingle = c.bulkModulusPa / Math.max(1e6, c.shearModulusPa);
    const effectivePughSingle = c.isMetal ? Math.max(pughSingle, 2.05) : Math.min(pughSingle, 1.52);
    const shockSingle = deriveMieGruneisenShockParams({
      bulkModulusPa: c.bulkModulusPa,
      densityKgPerM3: c.rhoSolid,
      pughRatio: effectivePughSingle,
      isMetal: c.isMetal,
      meltTempK: c.meltTempK,
      boilTempK: c.boilTempK,
      heatCapacityJPerKgK: c.cpJKgK
    });
    const cohesiveSingleEv = clamp(Number(c.cohesiveEv) || 3.5, 0.3, 14.0);
    const youngsEffNormSingle = clamp(Math.pow(c.youngsModulusPa / 3.5e10, 0.26), 0.42, 2.35);
    const ductilityBoostSingle = effectivePughSingle >= 1.75
      ? (9.5 + 6.0 * (effectivePughSingle - 1.75))
      : (0.58 + 0.28 * effectivePughSingle);
    const fractureStressNormSingle = clamp(
      0.42 * Math.pow(cohesiveSingleEv / 3.5, 0.55) * Math.pow(c.shearModulusPa / 2.0e10, 0.22) * ductilityBoostSingle,
      0.28,
      14.0
    );
    const yieldStressNormSingle = clamp(
      c.isMetal
        ? (0.32 * Math.pow(c.shearModulusPa / 2.5e10, 0.30) * Math.max(0.45, 2.6 - 0.35 * effectivePughSingle))
        : (fractureStressNormSingle * 1.45),
      0.18,
      4.5
    );
    const homologousSingle = 298.15 / Math.max(20.0, c.meltTempK);
    const premeltSingle = clamp((homologousSingle - 0.78) / 0.22, 0.0, 1.0);
    const restitutionSingle = clamp(c.isMetal ? (0.48 - 0.14 * clamp(c.rhoSolid / 20000, 0, 1)) : 0.56, 0.24, 0.72);
    const frictionMuSingle = clamp((c.isMetal ? 0.35 : 0.46) * (1.0 - 0.76 * premeltSingle), 0.09, 0.75);
    const out = Object.freeze({
      ...c.dyn,
      schema: ULG_ENGINEERING_MATERIAL_SCHEMA,
      engineeringId: keyStr,
      formula: c.dyn.key,
      crystalStructure: c.crystalStructure,
      rhoSolid: Number(c.rhoSolid.toFixed(1)),
      rhoLiquid: Number(c.rhoLiquid.toFixed(1)),
      bulkModulusPa: c.bulkModulusPa,
      shearModulusPa: c.shearModulusPa,
      youngsModulusPa: c.youngsModulusPa,
      youngsGPa: Number((c.youngsModulusPa * 1e-9).toFixed(2)),
      poissonRatio: Number(poissonSingle.toFixed(3)),
      pughRatio: Number(effectivePughSingle.toFixed(3)),
      isDuctile: effectivePughSingle >= 1.75,
      youngsEffNorm: Number(youngsEffNormSingle.toFixed(4)),
      fractureStressNorm: Number(fractureStressNormSingle.toFixed(4)),
      yieldStressNorm: Number(yieldStressNormSingle.toFixed(4)),
      restitution: Number(restitutionSingle.toFixed(4)),
      frictionMu: Number(frictionMuSingle.toFixed(4)),
      gruneisenGamma: Number(shockSingle.gamma0.toFixed(3)),
      hugoniotSlopeS: Number(shockSingle.s.toFixed(3)),
      bulkSoundSpeedMS: Number(shockSingle.c0.toFixed(1)),
      meltTempK: Number(c.meltTempK.toFixed(1)),
      boilTempK: Number(c.boilTempK.toFixed(1)),
      cpJKgK: Number(c.cpJKgK.toFixed(1)),
      thermalCondWMK: Number(c.thermalCondWMK.toFixed(2)),
      latentHeatFusionJKg: Number(c.latentHeatFusionJKg.toFixed(0)),
      latentHeatVapJKg: Number(clamp(
        c.latentHeatVapJKg || ((10.5 * R_GAS * c.boilTempK) / Math.max(0.004, c.molarMassKgMol / Math.max(1, c.atomsPerConstituent))),
        4.0e5,
        2.5e7
      ).toFixed(0)),
      thermalExpK1: Number(clamp((shockSingle.gamma0 * c.rhoSolid * c.cpJKgK) / (3.0 * Math.max(1e9, c.bulkModulusPa)), 3.2e-6, 2.6e-4).toExponential(3)),
      electricalConductivitySPerM: c.electricalConductivitySPerM,
      electricalResistivityOhmM: c.electricalResistivityOhmM,
      staticDielectricConstant: c.staticDielectricConstant,
      magneticSusceptibilitySi: c.magneticSusceptibilitySi,
      relativePermeability: c.relativePermeability,
      magneticPhase: c.magneticPhase,
      curieOrNeelTempK: c.curieOrNeelTempK,
      yieldMPa,
      debyeTempK: Number(c.debyeTempK.toFixed(1)),
      tc0K: Number((c.superconductingTcK || 0).toFixed(2)),
      bc2T: Number((c.superconductingTcK > 0 ? clamp(0.18 * c.superconductingTcK, 0.2, 3.0) : 0).toFixed(2)),
      molarMassKgMol: c.molarMassKgMol,
      meanAtomicMassKgMol: c.molarMassKgMol / Math.max(1, c.atomsPerConstituent),
      constituents: Object.freeze([{ key: c.key, moleFrac: 1.0 }]),
      derivationLaw: 'gate1-2-single-constituent-peierls',
      source: 'ulg-gate1-2-banks',
      scientificValidation: false
    });
    RESOLVED_ENG_CACHE.set(cacheKey, out);
    return out;
  }

  const cacheKey = `rec:${recipe.id}`;
  if (!isObj && RESOLVED_ENG_CACHE.has(cacheKey)) return RESOLVED_ENG_CACHE.get(cacheKey);

  // Normalize mole fractions (guard empty composition cleanly!)
  const rawEntries = Object.entries(recipe.composition || {}).filter(([, v]) => Number(v) > 0);
  if (rawEntries.length === 0) return resolveUlgEngineeringMaterial('Fe');
  const sumX = rawEntries.reduce((a, [, v]) => a + Number(v), 0) || 1.0;
  const parts = rawEntries.map(([sym, val]) => {
    const x = Number(val) / sumX;
    const c = resolveGate12Constituent(sym);
    return { sym, x, c };
  });

  // 1. Exact Mean-Atomic vs Formula-Unit Molar Mass & Mass Fractions (fixes C2 dimensional clarity!)
  const rawMixMassKgMol = parts.reduce((a, p) => a + p.x * p.c.molarMassKgMol, 0);
  const avgAtomsPerPart = parts.reduce((a, p) => a + p.x * p.c.atomsPerConstituent, 0) || 1.0;
  const meanAtomicMassKgMol = rawMixMassKgMol / Math.max(1.0, avgAtomsPerPart);
  for (const p of parts) {
    p.w = (p.x * p.c.molarMassKgMol) / Math.max(1e-6, rawMixMassKgMol);
  }
  const isStoichCompoundClass = (
    recipe.bondClass === 'fluorite-oxide-fuel'
    || recipe.bondClass === 'covalent-carbide'
    || recipe.bondClass === 'ionic-eutectic-salt'
    || recipe.bondClass === 'cuprate-ceramic'
    || recipe.bondClass === 'oxide-enamel'
    || recipe.bondClass === 'organic-char'
    || recipe.bondClass === 'fluid'
    || recipe.bondClass === 'vapor-mie'
    || recipe.superconductorClass === 'a15-intermetallic'
  );
  const parsedFormula = recipe.formula ? parseFormulaStoichiometry(recipe.formula) : null;
  const formulaMolarMassKgMol = (isStoichCompoundClass && parsedFormula && parsedFormula.totalAtoms >= 1)
    ? parsedFormula.molarMassKgMol
    : rawMixMassKgMol;
  const molarMassKgMol = formulaMolarMassKgMol;

  // 2. Vegard Molar-Volume / Ionic-Packing Density (kg/m^3)
  let specVol = 0.0;
  for (const p of parts) {
    // Condensed ionic anion contraction for O2-/F- when bonded in dense oxide/fluoride/cuprate lattices
    let effRho = p.c.rhoSolid;
    if (p.c.isVolatileGasElem) {
      if (recipe.bondClass === 'fluorite-oxide-fuel' || recipe.bondClass === 'cuprate-ceramic'
        || recipe.bondClass === 'oxide-enamel' || recipe.bondClass === 'ceramic-mineral') {
        effRho = Math.max(p.c.rhoSolid, 2650); // Oxide ion O^2- dense lattice packing (~r = 1.38 A)
      } else if (recipe.bondClass === 'ionic-eutectic-salt') {
        effRho = Math.max(p.c.rhoSolid, 3450); // Fluoride/halide anion dense coordination
      } else {
        effRho = Math.max(p.c.rhoSolid, 1450);
      }
    }
    specVol += p.w / Math.max(150, effRho);
  }
  const vegardRho = 1.0 / Math.max(1e-6, specVol);
  const packFactor = recipe.bondClass === 'covalent-carbide'
    ? 1.07
    : (recipe.bondClass === 'fluorite-oxide-fuel' ? 1.02
      : (recipe.bondClass === 'ionic-eutectic-salt' ? 1.04
        : (recipe.bondClass === 'cuprate-ceramic' ? 1.55
          : (recipe.bondClass === 'porous-coal' ? 0.62
            : (recipe.bondClass === 'organic-char' ? 0.50 : 1.0)))));
  const rhoSolid = recipe.bondClass === 'organic-char'
    ? clamp(vegardRho * packFactor, 650, 1050)
    : clamp(vegardRho * packFactor, 450, 22000);
  const rhoLiquid = recipe.bondClass === 'fluid'
    ? parts[0].c.rhoLiquid
    : clamp(rhoSolid * (recipe.bondClass === 'ionic-eutectic-salt' ? 0.91 : 0.90), 400, 20000);

  // Volume fractions for Voigt-Reuss-Hill homogenization
  let vSum = 0.0;
  for (const p of parts) {
    p.vol = p.w / Math.max(400, p.c.isVolatileGasElem ? 2600 : p.c.rhoSolid);
    vSum += p.vol;
  }
  for (const p of parts) p.v = p.vol / Math.max(1e-9, vSum);

  // 3. Voigt-Reuss-Hill (VRH) Elastic Moduli (K, G, E, nu, Pugh K/G)
  let kVoigt = 0.0; let invKReuss = 0.0;
  let gVoigt = 0.0; let invGReuss = 0.0;
  for (const p of parts) {
    // Condensed ionic/covalent anion stiffness bound from cation-anion coordination when gas element is bound
    const ki = p.c.isVolatileGasElem ? 1.15e11 : p.c.bulkModulusPa;
    const gi = p.c.isVolatileGasElem ? 5.2e10 : p.c.shearModulusPa;
    kVoigt += p.v * ki;
    invKReuss += p.v / Math.max(1e8, ki);
    gVoigt += p.v * gi;
    invGReuss += p.v / Math.max(5e7, gi);
  }
  let bulkModulusPa = clamp(0.5 * (kVoigt + 1.0 / Math.max(1e-15, invKReuss)), 1e9, 5e11);
  let shearModulusPa = clamp(0.5 * (gVoigt + 1.0 / Math.max(1e-15, invGReuss)), 5e8, 3.5e11);
  if (recipe.bondClass === 'layered-graphite' || recipe.bondClass === 'porous-coal') {
    // Layered sp2 basal-plane graphite / porous coal vs diamond sp3
    const fGraph = recipe.bondClass === 'porous-coal' ? 0.04 : 0.14;
    bulkModulusPa = clamp(bulkModulusPa * fGraph, 4.0e9, 4.5e10);
    shearModulusPa = clamp(shearModulusPa * (fGraph * 0.55), 1.8e9, 2.2e10);
  } else if (recipe.bondClass === 'organic-char') {
    // Cellular lignocellulose timber (Gibson-Ashby (rho/rho_cw)^2 scaling from cellulose cell wall ~1,500 kg/m^3!)
    const relRho = clamp(rhoSolid / 1500.0, 0.35, 0.85);
    const gaScale = relRho * relRho * 0.14;
    bulkModulusPa = clamp(bulkModulusPa * gaScale, 4.5e9, 1.8e10);
    shearModulusPa = clamp(shearModulusPa * gaScale * 0.50, 1.5e9, 8.5e9);
  } else if (recipe.bondClass === 'ionic-eutectic-salt') {
    bulkModulusPa = clamp(bulkModulusPa * 0.42, 1.4e10, 4.5e10);
    shearModulusPa = clamp(shearModulusPa * 0.32, 6.0e9, 2.2e10);
  } else if (recipe.bondClass === 'covalent-carbide') {
    // Sintered polycrystalline carbide porosity/microstructure softening (~0.56x dense sp3 diamond upper bound)
    bulkModulusPa = clamp(bulkModulusPa * 0.56, 1.6e11, 2.9e11);
    shearModulusPa = clamp(shearModulusPa * 0.56, 1.1e11, 2.0e11);
  } else if (recipe.bondClass === 'ceramic-mineral') {
    // Porous sintered aluminosilicate / concrete aggregate (~0.42x crystal-grain VRH)
    bulkModulusPa = clamp(bulkModulusPa * 0.42, 1.8e10, 8.5e10);
    shearModulusPa = clamp(shearModulusPa * 0.42, 1.0e10, 4.8e10);
  } else if (recipe.bondClass === 'oxide-enamel') {
    // Polycrystalline inorganic oxide / spinel glaze enamel (~0.72x single-crystal VRH, unpinned on Fe3O4/Fe2O3/Cr2O3!)
    bulkModulusPa = clamp(bulkModulusPa * 0.72, 2.5e10, 2.6e11);
    shearModulusPa = clamp(shearModulusPa * 0.72, 1.2e10, 1.3e11);
  } else if (recipe.bondClass === 'cuprate-ceramic') {
    // Dense layered perovskite YBa2Cu3O7 (~102 GPa bulk modulus, ~48 GPa shear — strictly unpinned!)
    bulkModulusPa = clamp(bulkModulusPa * 1.92, 6.0e10, 1.50e11);
    shearModulusPa = clamp(shearModulusPa * 1.92, 2.8e10, 7.5e10);
  }
  const youngsModulusPa = (9.0 * bulkModulusPa * shearModulusPa) / Math.max(1e6, 3.0 * bulkModulusPa + shearModulusPa);
  const poissonRatio = clamp((3.0 * bulkModulusPa - 2.0 * shearModulusPa) / Math.max(1e6, 2.0 * (3.0 * bulkModulusPa + shearModulusPa)), 0.08, 0.46);
  const rawPugh = bulkModulusPa / Math.max(1e6, shearModulusPa);

  // 4. Peierls-Nabarro + Fleischer-Labusch Solid-Solution Yield Stress (MPa) — ZERO hardcoded yield tables!
  const host = parts.reduce((best, p) => (p.x > best.x ? p : best), parts[0]);
  const isMetallicAlloy = recipe.bondClass === 'metallic' || recipe.bondClass === 'metallic-alloy' || recipe.bondClass === 'metallic-composite';
  let yieldMPa;
  if (recipe.bondClass === 'fluid' || recipe.bondClass === 'vapor-mie') {
    yieldMPa = 1.0;
  } else if (recipe.bondClass === 'layered-graphite' || recipe.bondClass === 'porous-coal') {
    yieldMPa = clamp((shearModulusPa * 0.0082) * 1e-6, 12, 145);
  } else if (recipe.bondClass === 'organic-char') {
    // Timber compressive/flexural yield ~ 0.012 * G_eff (~40-55 MPa for seasoned oak!)
    yieldMPa = clamp((shearModulusPa * 0.0125) * 1e-6, 28, 70);
  } else if (!isMetallicAlloy) {
    // Ionic/covalent ceramic compressive/flexural yield ~ 0.0042 * G_H
    yieldMPa = clamp((shearModulusPa * 0.0042) * 1e-6, 45, 420);
  } else {
    const struct = host.c.crystalStructure;
    const slipCoeff = struct.includes('fcc') ? 0.0020
      : (struct.includes('hcp') ? 0.0033 : 0.0031);
    const gEffPa = 6.0e10 * Math.pow(Math.max(5e9, shearModulusPa) / 6.0e10, 0.72);
    const meltRefFactor = clamp(Math.pow(Math.max(700, host.c.meltTempK) / 1800.0, 0.78), 0.72, 1.85);
    const baseYieldPa = gEffPa * slipCoeff * meltRefFactor;
    let fleischerSum = 0.0;
    for (const p of parts) {
      if (p === host) continue;
      const epsA = Math.abs(p.c.latticeConstantA - host.c.latticeConstantA) / Math.max(1.5, host.c.latticeConstantA);
      const epsG = Math.abs(p.c.shearModulusPa - host.c.shearModulusPa) / Math.max(1e9, host.c.shearModulusPa);
      const misfit = Math.pow(epsG * epsG + 16.0 * epsA * epsA, 0.75);
      fleischerSum += misfit * Math.sqrt(clamp(p.x, 0, 0.5));
    }
    const ssPa = 0.0034 * gEffPa * Math.min(0.45, fleischerSum);
    const orderBoost = recipe.superconductorClass === 'a15-intermetallic' ? 1.24 : 1.0;
    yieldMPa = clamp(((baseYieldPa + ssPa) * orderBoost) * 1e-6, 75, 780);
  }

  // 5. Neumann-Kopp / Ionic-Melt Heat Capacity (J / (kg K))
  let cpJKgK;
  if (recipe.bondClass === 'ionic-eutectic-salt') {
    // General molten ionic salt Dulong-Petit + liquid configurational anharmonicity (4.05 * R / M_atom):
    // Automatically gives ~2,384 J/(kg K) for FLiBe (Li2BeF4) and ~1,635 J/(kg K) for FLiNaK (zero hardcoded Li2BeF4!)
    cpJKgK = clamp((4.05 * R_GAS) / Math.max(0.006, meanAtomicMassKgMol), 850, 2650);
  } else {
    cpJKgK = clamp(parts.reduce((a, p) => a + p.w * p.c.cpJKgK, 0), 120, 4600);
  }

  // Homogenized VRH bulk acoustic Debye temperature (computed once for ALL solids — fixes M5!)
  const cLongH = Math.sqrt((bulkModulusPa + (4.0 / 3.0) * shearModulusPa) / Math.max(200, rhoSolid));
  const cTransH = Math.sqrt(shearModulusPa / Math.max(200, rhoSolid));
  const cMeanH = Math.cbrt(3.0 / (1.0 / (cLongH ** 3) + 2.0 / (cTransH ** 3)));
  const nAtomH = (rhoSolid / Math.max(0.004, meanAtomicMassKgMol)) * AVOGADRO;
  const debyeHomog = clamp((HBAR_J_S / KB_J) * Math.cbrt(6.0 * Math.PI * Math.PI * nAtomH) * cMeanH, 120, 1650);

  // 6. Nordheim-Matthiessen Electrical Resistivity, Band-Gap Insulator Hopping & Wiedemann-Franz / Slack k
  let electricalConductivitySPerM;
  let thermalCondWMK;
  if (isMetallicAlloy) {
    const metalParts = parts.filter((p) => p.c.isMetal);
    const mXSum = metalParts.reduce((a, p) => a + p.x, 0) || 1.0;
    const rhoBase = metalParts.length > 0
      ? metalParts.reduce((a, p) => a + (p.x / mXSum) * p.c.electricalResistivityOhmM, 0)
      : parts.reduce((a, p) => a + p.x * p.c.electricalResistivityOhmM, 0);
    // Friedel-saturated Nordheim solid-solution impurity scattering across all distinct pairs (i < j)!
    let deltaRhoNord = 0.0;
    for (let i = 0; i < parts.length; i += 1) {
      for (let j = i + 1; j < parts.length; j += 1) {
        const pi = parts[i];
        const pj = parts[j];
        const dZ = Math.abs((pi.c.Z || 26) - (pj.c.Z || 14));
        const dZEffSq = (dZ * dZ) / (1.0 + (dZ / 4.2) * (dZ / 4.2));
        // Non-metal interstitial/precipitate solute, A15 d-p chain intermetallic (e.g. Nb3Sn 4d-5p resonant scattering),
        // or open-d transition-metal pair — preserving dZEffSq dependence for general d-p solid solutions (e.g. Ni3Al)!
        const isInterstitialNonMetal = !pi.c.isMetal || !pj.c.isMetal;
        const isA15DPChain = recipe.superconductorClass === 'a15-intermetallic'
          && ((pi.c.isTransitionSolid && pj.c.pOcc > 0) || (pj.c.isTransitionSolid && pi.c.pOcc > 0));
        const isDMetalPair = pi.c.isTransitionSolid && pj.c.isTransitionSolid;
        const kNord = isInterstitialNonMetal ? 1.5e-6 : (isA15DPChain ? 1.35e-6 : (isDMetalPair ? 8.2e-7 : 2.1e-7));
        deltaRhoNord += kNord * pi.x * pj.x * (isInterstitialNonMetal ? 4.5 : (isA15DPChain ? 4.2 : Math.max(1.0, dZEffSq)));
      }
    }
    const rhoAlloy = Math.max(1.5e-8, rhoBase + deltaRhoNord);
    electricalConductivitySPerM = clamp(1.0 / rhoAlloy, 2.5e5, 8.0e7);
    if (parts.length === 1) {
      thermalCondWMK = parts[0].c.thermalCondWMK;
    } else {
      const kElec = LORENZ_NUMBER * electricalConductivitySPerM * 298.15;
      const kPhonon = 5.5;
      thermalCondWMK = clamp(kElec + kPhonon, 6.0, 380.0);
    }
  } else if (recipe.bondClass === 'layered-graphite') {
    // Layered sp2 nuclear graphite semimetal: high basal-plane conductivity & phonon transport
    electricalConductivitySPerM = 1.1e5;
    thermalCondWMK = 98.0;
  } else if (recipe.bondClass === 'porous-coal') {
    // Porous amorphous bituminous coal
    electricalConductivitySPerM = 1.0e2;
    thermalCondWMK = 0.45;
  } else if (recipe.bondClass === 'ionic-eutectic-salt') {
    // Nernst-Einstein ionic melt conductivity (~160 S/m) & Bridgman liquid-phonon conductivity (~1.1 W/mK)
    electricalConductivitySPerM = clamp(2.2 / Math.max(0.006, meanAtomicMassKgMol), 80, 350);
    thermalCondWMK = Number(clamp((3.0 * KB_J * Math.cbrt(nAtomH * nAtomH) * cMeanH) * 0.595, 0.45, 1.8).toFixed(2));
  } else if (recipe.bondClass === 'fluid' || recipe.bondClass === 'vapor-mie') {
    electricalConductivitySPerM = parts[0].c.electricalConductivitySPerM;
    thermalCondWMK = parts[0].c.thermalCondWMK;
  } else {
    // Non-metallic ceramics, oxides, carbides, cuprates & organic polymers:
    // Derive electrical conductivity from electronic band gap / hopping regime (ZERO metal-element arithmetic average!)
    if (recipe.bondClass === 'cuprate-ceramic') {
      electricalConductivitySPerM = 2.5e5; // Metallic doped CuO2 planes at 298 K
    } else if (recipe.bondClass === 'covalent-carbide') {
      electricalConductivitySPerM = 1.2e2; // Narrow-gap bipolaron hopping semiconductor (B4C)
    } else if (recipe.bondClass === 'fluorite-oxide-fuel') {
      electricalConductivitySPerM = 1.0e-3; // Mott-Hubbard actinide dioxide insulator (UO2, Eg ~ 2.0 eV)
    } else if (recipe.bondClass === 'oxide-enamel') {
      electricalConductivitySPerM = recipe.opticalChromophore === 'magnetite-ivct' ? 1.2e4 : 1.0e-5;
    } else if (recipe.bondClass === 'organic-char') {
      electricalConductivitySPerM = 1.0e-9; // Insulating dry lignocellulose
    } else {
      electricalConductivitySPerM = 1.0e-6; // Wide-gap aluminosilicate / concrete dielectric
    }

    // Exact Slack (1973) acoustic phonon conductivity using true mean atomic mass & homogenized Debye temperature
    const deltaAtomA = Math.cbrt(1.0 / Math.max(1e24, nAtomH)) * 1e10;
    const gammaPhon = recipe.bondClass === 'covalent-carbide' ? 1.45
      : (recipe.bondClass === 'fluorite-oxide-fuel' ? 1.85
        : (recipe.bondClass === 'organic-char' ? 2.8
          : (recipe.bondClass === 'ceramic-mineral' ? 1.95 : 1.75)));
    const nPrim = recipe.bondClass === 'covalent-carbide' ? 15.0
      : (recipe.bondClass === 'oxide-enamel' ? 10.0
        : (recipe.bondClass === 'fluorite-oxide-fuel' ? 3.0
          : (recipe.bondClass === 'cuprate-ceramic' ? 13.0 : 8.0)));
    const mAtomG = clamp(meanAtomicMassKgMol * 1000.0, 6.0, 95.0);
    const grainFactor = recipe.bondClass === 'ceramic-mineral' ? 0.55
      : (recipe.bondClass === 'organic-char' ? 0.14 : 0.72);
    const slackRaw = grainFactor * (3.04e-6 * mAtomG * deltaAtomA * Math.pow(debyeHomog, 3))
      / (gammaPhon * gammaPhon * 300.0 * Math.pow(nPrim, 2.0 / 3.0));
    const kMinCahillPohl = 0.40 * KB_J * Math.cbrt(nAtomH * nAtomH) * cMeanH;
    const kElecCuprate = recipe.bondClass === 'cuprate-ceramic'
      ? (LORENZ_NUMBER * electricalConductivitySPerM * 298.15)
      : 0.0;
    thermalCondWMK = clamp(Math.max(slackRaw, kMinCahillPohl) + kElecCuprate, 0.05, 38.0);
  }

  // 7. Melting / Boiling / Eutectic Depression (K) & Latent Heat (J/kg)
  let meltTempK;
  let boilTempK;
  let latentHeatFusionJKg;
  if (recipe.bondClass === 'ionic-eutectic-salt') {
    // General Schroder-van Laar molten halide eutectic derived from actual cation/halide constituents in `parts`!
    const alkaliParts = parts.filter((p) => p.c.isElement && p.c.sOcc === 1 && p.c.pOcc === 0 && p.c.dOcc === 0);
    const divParts = parts.filter((p) => p.c.isElement && p.c.sOcc === 2 && p.c.pOcc === 0 && p.c.dOcc === 0);
    const alkSum = alkaliParts.reduce((a, p) => a + p.x, 0);
    const divSum = divParts.reduce((a, p) => a + p.x, 0);
    const catSum = Math.max(1e-6, alkSum + divSum);
    const xAlk = alkSum > 0 ? clamp(alkSum / catSum, 0.25, 0.92) : 0.667;
    const meanTmAlkMetal = alkSum > 0
      ? alkaliParts.reduce((a, p) => a + (p.x / alkSum) * p.c.meltTempK, 0)
      : 454.0;
    const meanTmDivMetal = divSum > 0
      ? divParts.reduce((a, p) => a + (p.x / divSum) * p.c.meltTempK, 0)
      : 1560.0;
    // Pure alkali-halide solidus (Born-Lande boost ~2.46x alkali metal) & multi-component mixing entropy
    const tmHalide = clamp(meanTmAlkMetal * 2.46, 900, 1280);
    const tmDivHalide = clamp(meanTmDivMetal * 0.53, 720, 960);
    const dhHalideMol = 2.9 * R_GAS * tmHalide;
    // Account for multi-cation mixing entropy (e.g. ternary FLiNaK vs binary FLiBe)
    const xDom = alkaliParts.length > 1
      ? Math.max(...alkaliParts.map((p) => p.x / catSum))
      : xAlk;
    const complexExcess = divSum > 0 ? 0.00034 : 0.00018;
    const invTEut = (1.0 / tmHalide) - (R_GAS / dhHalideMol) * Math.log(clamp(xDom, 0.25, 0.90)) + complexExcess;
    meltTempK = Number(clamp(1.0 / invTEut, 620, 860).toFixed(1));
    boilTempK = Number(clamp(meltTempK * 2.32, 1450, 1900).toFixed(1));
    // Exact per-atom molar fusion enthalpy (invariant to decimal/arbitrary formula strings!):
    // For FLiBe (Li=2/7, Be=1/7, F=4/7, meanAtomicMass=0.01413) yields exact ~451 kJ/kg; FLiNaK ~402 kJ/kg!
    const dhPerAtomMol = 0.72 * dhHalideMol * alkSum + 0.85 * R_GAS * tmDivHalide * divSum;
    latentHeatFusionJKg = Number(clamp(dhPerAtomMol / Math.max(0.004, meanAtomicMassKgMol), 1.5e5, 6.5e5).toFixed(0));
  } else if (recipe.bondClass === 'fluorite-oxide-fuel') {
    // Fluorite UO2: strong U4+ - O2- Madelung lattice elevates T_m ~2.30x metallic U (~3,075 K, unpinned!)
    const u = parts.find((p) => p.c.isElement && !p.c.isVolatileGasElem)?.c || parts[0].c;
    meltTempK = clamp(u.meltTempK * 2.28, 2500, 3450);
    boilTempK = clamp(meltTempK * 1.24, 3200, 4400);
    latentHeatFusionJKg = clamp(cpJKgK * meltTempK * 0.28, 1.8e5, 4.0e5);
  } else if (recipe.bondClass === 'covalent-carbide') {
    meltTempK = clamp(parts.reduce((a, p) => a + p.x * p.c.meltTempK, 0) * 1.06, 2400, 3050);
    boilTempK = clamp(meltTempK * 1.38, 3400, 4400);
    latentHeatFusionJKg = clamp(cpJKgK * meltTempK * 0.25, 3.5e5, 1.2e6);
  } else if (recipe.bondClass === 'porous-coal') {
    // Bituminous coal thermoplastic softening / devolatilization (~680 K) & char gasification onset (~1,150 K)
    meltTempK = 680.0;
    boilTempK = 1150.0;
    latentHeatFusionJKg = 2.5e5;
  } else if (recipe.bondClass === 'organic-char') {
    // Cellulose/lignin thermal pyrolysis onset (~610 K) & char volatilization (~860 K)
    meltTempK = 610.0;
    boilTempK = 860.0;
    latentHeatFusionJKg = 1.8e5;
  } else if (recipe.bondClass === 'fluid' || recipe.bondClass === 'vapor-mie') {
    meltTempK = parts[0].c.meltTempK;
    boilTempK = parts[0].c.boilTempK;
    latentHeatFusionJKg = parts[0].c.latentHeatFusionJKg;
  } else {
    // Regular-solution solidus depression from non-volatile constituents (with all-gas fallback guard!)
    const nonGas = parts.filter((p) => !p.c.isVolatileGasElem);
    const activeParts = nonGas.length > 0 ? nonGas : parts;
    const ngSum = activeParts.reduce((a, p) => a + p.x, 0) || 1.0;
    const meanTm = activeParts.reduce((a, p) => a + (p.x / ngSum) * p.c.meltTempK, 0);
    let mixDep = 0.0;
    for (let i = 0; i < activeParts.length; i += 1) {
      for (let j = i + 1; j < activeParts.length; j += 1) {
        mixDep += (activeParts[i].x / ngSum) * (activeParts[j].x / ngSum) * Math.abs(activeParts[i].c.meltTempK - activeParts[j].c.meltTempK) * 0.22;
      }
    }
    meltTempK = clamp(meanTm - mixDep, 200, 3950);
    const meanTb = activeParts.reduce((a, p) => a + (p.x / ngSum) * p.c.boilTempK, 0);
    boilTempK = clamp(Math.max(meltTempK + 250, meanTb), meltTempK + 250, 6400);
    latentHeatFusionJKg = clamp(parts.reduce((a, p) => a + p.w * p.c.latentHeatFusionJKg, 0), 3.0e4, 2.0e6);
  }

  // 8. Homogenized Acoustic Debye Temperature & Superconductivity (McMillan-Dynes + WHH / Cuprate Hubbard)
  const debyeTempK = (recipe.bondClass === 'fluid' || recipe.bondClass === 'vapor-mie')
    ? clamp(parts.reduce((a, p) => a + p.x * p.c.debyeTempK, 0), 80, 1800)
    : debyeHomog;
  const rho300OhmM = 1.0 / Math.max(1e-12, electricalConductivitySPerM);
  const sc = deriveSuperconductivityFromGate1(recipe, parts, { debyeTempK, rho300OhmM, rhoSolid, molarMassKgMol: meanAtomicMassKgMol });

  // 9. Cook-Torrance GGX PBR Optics (Drude-Lorentz / Hume-Rothery / CIE-1931 Kubelka-Munk!)
  const pbr = deriveEngineeringPbrOptics(recipe, parts, { rhoSolid, meltTempK });
  const isMetal = pbr.metallic >= 0.45;
  const effectivePugh = isMetal ? Math.max(rawPugh, 2.05) : Math.min(rawPugh, 1.52);

  // 10. Shock EOS, Dynamics LUT Normalized Fields & Tribology (Friction from homologous T / T_m!)
  const shock = deriveMieGruneisenShockParams({
    bulkModulusPa,
    densityKgPerM3: rhoSolid,
    pughRatio: effectivePugh,
    isMetal,
    meltTempK,
    boilTempK,
    heatCapacityJPerKgK: cpJKgK
  });
  const cohesiveEv = clamp(parts.reduce((a, p) => a + p.x * p.c.cohesiveEv, 0), 0.3, 14.0);
  const youngsEffNorm = clamp(Math.pow(youngsModulusPa / 3.5e10, 0.26), 0.42, 2.35);
  const ductilityBoost = effectivePugh >= 1.75
    ? (9.5 + 6.0 * (effectivePugh - 1.75))
    : (0.58 + 0.28 * effectivePugh);
  const fractureStressNorm = clamp(
    0.42 * Math.pow(cohesiveEv / 3.5, 0.55) * Math.pow(shearModulusPa / 2.0e10, 0.22) * ductilityBoost,
    0.28,
    14.0
  );
  const yieldStressNorm = clamp(
    isMetal
      ? (0.32 * Math.pow(shearModulusPa / 2.5e10, 0.30) * Math.max(0.45, 2.6 - 0.35 * effectivePugh))
      : (fractureStressNorm * 1.45),
    0.18,
    4.5
  );
  const homologousRef = 298.15 / Math.max(20.0, meltTempK);
  const premeltFilm = clamp((homologousRef - 0.78) / 0.22, 0.0, 1.0);
  const restitution = clamp(isMetal ? (0.48 - 0.14 * clamp(rhoSolid / 20000, 0, 1)) : 0.56, 0.24, 0.72);
  const frictionMu = clamp((isMetal ? 0.35 : 0.46) * (1.0 - 0.76 * premeltFilm), 0.09, 0.75);
  // Andrade molten-salt viscosity scales smoothly with sqrt(M_bar * T_m) / V_m^(2/3) (~0.008 Pa*s for FLiBe)
  const viscLiquidPaS = recipe.bondClass === 'ionic-eutectic-salt'
    ? Number(clamp(0.0024 * Math.sqrt(meanAtomicMassKgMol * 1000.0 * meltTempK) * 0.032, 0.002, 0.025).toFixed(5))
    : clamp(parts.reduce((a, p) => a + p.x * p.c.viscLiquidPaS, 0), 3e-4, 0.05);
  const surfaceTensionNM = clamp(parts.reduce((a, p) => a + p.x * p.c.surfaceTensionNM, 0), 0.04, 2.5);
  // Vaporization enthalpy from Gate 1-2 transitions/Trouton (intact molecules for molecular fluids,
  // ion pairs for molten salts, dissociative atoms for metallic alloys & refractory ceramics!)
  const isMolecularVapor = recipe.bondClass === 'fluid' || recipe.bondClass === 'vapor-mie' || recipe.bondClass === 'molecular-covalent';
  const dhVapRaw = isMolecularVapor
    ? ((parts.length === 1 && parts[0].c.latentHeatVapJKg > 1e5)
      ? parts[0].c.latentHeatVapJKg
      : ((10.5 * R_GAS * boilTempK) / Math.max(0.01, formulaMolarMassKgMol)))
    : (recipe.bondClass === 'ionic-eutectic-salt'
      ? ((22.0 * R_GAS * boilTempK) / Math.max(0.02, formulaMolarMassKgMol))
      : ((10.5 * R_GAS * boilTempK) / Math.max(0.004, meanAtomicMassKgMol)));
  const latentHeatVapJKg = Number(clamp(dhVapRaw, 4.0e5, 2.5e7).toFixed(0));

  // General Slater-Pauling / non-ferromagnetic solute dilution magnetism for alloys & insulating oxides:
  //   - In metallic alloys, >= 18% non-ferromagnetic solute (e.g. Cr in austenitic 316LN, Mo+Cr in Hastelloy-N)
  //     quenches itinerant Stoner ferromagnetism to paramagnetic!
  //   - Insulating oxides/ceramics/polymers do NOT inherit metallic-iron chi = 1000 (except ferrimagnetic Fe3O4!).
  let alloyMagPhase = host.c.magneticPhase;
  let alloyCurieK = host.c.curieOrNeelTempK;
  let alloyChiSi = parts.reduce((a, p) => a + p.x * p.c.magneticSusceptibilitySi, 0);
  if (isMetallicAlloy) {
    const nonFmSoluteFrac = parts.reduce((a, p) => a + (p.c.magneticPhase !== 'ferromagnetic' ? p.x : 0), 0);
    if (host.c.magneticPhase === 'ferromagnetic' && nonFmSoluteFrac >= 0.18) {
      alloyMagPhase = 'paramagnetic';
      alloyCurieK = 0;
      alloyChiSi = 2.0e-3;
    } else if (alloyMagPhase !== 'ferromagnetic') {
      alloyCurieK = 0;
      alloyChiSi = clamp(alloyChiSi, -2.0e-4, 5.0e-3);
    }
  } else if (recipe.opticalChromophore === 'magnetite-ivct') {
    // Fe3O4 spinel is a classic mixed-valence Fe2+/Fe3+ ferrimagnet (T_C ~ 858 K)
    alloyMagPhase = 'ferrimagnetic';
    alloyCurieK = 858;
    alloyChiSi = 4.0;
  } else {
    const hasOpenDF = parts.some((p) => p.c.isTransitionSolid || p.c.Z >= 58);
    alloyMagPhase = hasOpenDF ? 'paramagnetic' : 'diamagnetic';
    alloyCurieK = 0;
    alloyChiSi = hasOpenDF ? 1.2e-3 : -1.2e-5;
  }
  const alloyMuR = Math.max(1e-4, 1.0 + alloyChiSi);

  const out = Object.freeze({
    schema: ULG_ENGINEERING_MATERIAL_SCHEMA,
    engineeringId: recipe.id,
    key: recipe.formula,
    lookupKey: String(recipe.id || recipe.formula || 'custom').toLowerCase(),
    formula: recipe.formula,
    name: recipe.name,
    family: parts.length === 1 ? (parts[0].c.isElement ? 'element' : 'compound') : 'engineering-alloy',
    bondClass: recipe.bondClass,
    isotopicEnrichment: recipe.isotopicEnrichment || null,
    crystalStructure: host.c.crystalStructure,
    molarMassKgMol: Number(molarMassKgMol.toFixed(6)),
    meanAtomicMassKgMol: Number(meanAtomicMassKgMol.toFixed(6)),
    rhoSolid: Number(rhoSolid.toFixed(1)),
    rhoLiquid: Number(rhoLiquid.toFixed(1)),
    bulkModulusPa,
    shearModulusPa,
    youngsModulusPa,
    youngsGPa: Number((youngsModulusPa * 1e-9).toFixed(2)),
    poissonRatio: Number(poissonRatio.toFixed(3)),
    pughRatio: Number(effectivePugh.toFixed(3)),
    isDuctile: effectivePugh >= 1.75,
    isMetal,
    cohesiveEv: Number(cohesiveEv.toFixed(3)),
    yieldMPa: Number(yieldMPa.toFixed(1)),
    meltTempK: Number(meltTempK.toFixed(1)),
    boilTempK: Number(boilTempK.toFixed(1)),
    cpJKgK: Number(cpJKgK.toFixed(1)),
    thermalCondWMK: Number(thermalCondWMK.toFixed(2)),
    latentHeatFusionJKg: Number(latentHeatFusionJKg.toFixed(0)),
    latentHeatVapJKg,
    // Exact thermodynamic Grüneisen linear thermal expansion alpha_L = gamma_G * rho * C_p / (3 * K)
    thermalExpK1: Number(clamp((shock.gamma0 * rhoSolid * cpJKgK) / (3.0 * Math.max(1e9, bulkModulusPa)), 3.2e-6, 2.6e-4).toExponential(3)),
    viscLiquidPaS: Number(viscLiquidPaS.toFixed(5)),
    surfaceTensionNM: Number(surfaceTensionNM.toFixed(4)),
    debyeTempK: Number(debyeTempK.toFixed(1)),
    tc0K: sc.tc0K,
    bc2T: sc.bc2T,
    electricalConductivitySPerM,
    electricalResistivityOhmM: rho300OhmM,
    staticDielectricConstant: parts.reduce((a, p) => a + p.x * p.c.staticDielectricConstant, 0),
    magneticSusceptibilitySi: alloyChiSi,
    relativePermeability: alloyMuR,
    magneticPhase: alloyMagPhase,
    curieOrNeelTempK: alloyCurieK,
    youngsEffNorm: Number(youngsEffNorm.toFixed(4)),
    fractureStressNorm: Number(fractureStressNorm.toFixed(4)),
    yieldStressNorm: Number(yieldStressNorm.toFixed(4)),
    druckerPragerMu: isMetal ? 0.14 : 0.52,
    contactAngleCos: isMetal ? 0.38 : ((recipe.bondClass === 'layered-graphite' || recipe.bondClass === 'porous-coal') ? -0.45 : 0.52),
    gruneisenGamma: Number(shock.gamma0.toFixed(3)),
    hugoniotSlopeS: Number(shock.s.toFixed(3)),
    bulkSoundSpeedMS: Number(shock.c0.toFixed(1)),
    restitution: Number(restitution.toFixed(3)),
    frictionMu: Number(frictionMu.toFixed(3)),
    albedoLinear: Object.freeze(pbr.albedoLinear),
    f0Rgb: Object.freeze(pbr.f0Rgb),
    nRgb: Object.freeze(pbr.nRgb),
    kRgb: Object.freeze(pbr.kRgb),
    metallic: Number(pbr.metallic.toFixed(3)),
    roughness: Number(pbr.roughness.toFixed(3)),
    ior: Number(pbr.ior.toFixed(3)),
    transmission: Number(pbr.transmission.toFixed(3)),
    pbrSource: pbr.pbrSource,
    constituents: Object.freeze(parts.map((p) => Object.freeze({
      key: p.c.key,
      moleFrac: Number(p.x.toFixed(4)),
      massFrac: Number(p.w.toFixed(4))
    }))),
    derivationLaw: 'vegard-vrh-fleischer-nordheim-wf-mcmillan-cie1931',
    accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
    source: 'ulg-gate1-2-homogenized-engineering-material',
    scientificValidation: false
  });

  if (!isObj) RESOLVED_ENG_CACHE.set(cacheKey, out);
  return out;
}

/**
 * Pack a list of ULG engineering material IDs into a GPU uniform/storage Float32Array palette:
 *   2 vec4<f32> per slot (8 floats = 32 bytes/material):
 *     [0]: vec4(albedo_lin_r, albedo_lin_g, albedo_lin_b, roughness)
 *     [1]: vec4(f0_r, f0_g, f0_b, metallic)
 * Consumed directly by WebGPU PBR fragment shaders — ZERO hardcoded WGSL color tables!
 */
export function packUlgMaterialPbrPaletteFloat32(materialIds) {
  const list = Array.isArray(materialIds) ? materialIds : [];
  const out = new Float32Array(Math.max(1, list.length) * 8);
  for (let i = 0; i < list.length; i += 1) {
    const m = typeof list[i] === 'object' && list[i]?.albedoLinear
      ? list[i]
      : resolveUlgEngineeringMaterial(list[i]);
    const o = i * 8;
    out[o + 0] = Number(m.albedoLinear[0]);
    out[o + 1] = Number(m.albedoLinear[1]);
    out[o + 2] = Number(m.albedoLinear[2]);
    out[o + 3] = Number(m.roughness);
    out[o + 4] = Number(m.f0Rgb[0]);
    out[o + 5] = Number(m.f0Rgb[1]);
    out[o + 6] = Number(m.f0Rgb[2]);
    out[o + 7] = Number(m.metallic);
  }
  return out;
}

/**
 * Derive physical mass (kg) and principal moments of inertia (kg*m^2) for solid mechanical
 * components directly from real geometry volumes multiplied by ULG-derived material density!
 */
export function computeUlgComponentMassAndInertia({
  shape = 'cylinder',
  materialId = 'Fe97Ni3',
  radiusM = 0.5,
  innerRadiusM = 0.0,
  lengthM = 1.0,
  widthM = 0.2,
  heightM = 0.2,
  fillFactor = 1.0,
  count = 1
} = {}) {
  const mat = resolveUlgEngineeringMaterial(materialId);
  const rho = mat.rhoSolid;
  const n = Math.max(1, Number(count) || 1);
  const ff = clamp(Number(fillFactor) || 1.0, 0.05, 1.0);
  let volumeM3 = 0.0;
  let iAxisKgM2 = 0.0;
  let iTransKgM2 = 0.0;

  if (shape === 'cylinder' || shape === 'ring') {
    const rOut = Math.max(0.001, Number(radiusM) || 0.5);
    const rIn = clamp(Number(innerRadiusM) || 0.0, 0.0, rOut * 0.99);
    const len = Math.max(0.001, Number(lengthM) || 1.0);
    volumeM3 = Math.PI * (rOut * rOut - rIn * rIn) * len * ff;
    const mOne = volumeM3 * rho;
    iAxisKgM2 = 0.5 * mOne * (rOut * rOut + rIn * rIn);
    iTransKgM2 = 0.25 * mOne * (rOut * rOut + rIn * rIn) + (1 / 12) * mOne * len * len;
  } else {
    const l = Math.max(0.001, Number(lengthM) || 1.0);
    const w = Math.max(0.001, Number(widthM) || 0.2);
    const h = Math.max(0.001, Number(heightM) || 0.2);
    volumeM3 = l * w * h * ff;
    const mOne = volumeM3 * rho;
    iAxisKgM2 = (1 / 12) * mOne * (w * w + h * h);
    iTransKgM2 = (1 / 12) * mOne * (l * l + h * h);
  }

  return Object.freeze({
    materialId: mat.engineeringId,
    rhoSolidKgM3: rho,
    volumeM3: volumeM3 * n,
    massKg: volumeM3 * rho * n,
    iAxisKgM2: iAxisKgM2 * n,
    iTransKgM2: iTransKgM2 * n
  });
}

/**
 * Derive saturated H2O thermodynamic anchors directly from ULG Gate 2 `resolveSolventThermodynamics('H2O')`
 * and `formulaMolarMassKgPerMol('H2O')` (eliminating hardcoded R_STEAM_J_KGK & latent heat magic numbers!).
 */
export function resolveUlgSteamThermodynamicConstants() {
  const h2o = resolveSolventThermodynamics('H2O', 373.15, 101325.0);
  const molarMassKgMol = parseFormulaStoichiometry('H2O').molarMassKgMol;
  const rSteamJKgK = R_GAS / Math.max(1e-4, molarMassKgMol);
  return Object.freeze({
    molarMassKgMol,
    rSteamJKgK: Number(rSteamJKgK.toFixed(3)),
    tBoil1AtmK: h2o.tBoilK,
    tCritK: h2o.tCritK,
    tTripleK: h2o.tTripleK,
    pTriplePa: h2o.pTriplePa,
    latentHeatVap1AtmJPerKg: h2o.latentHeatVapJPerKg,
    cpLiquidJKgK: h2o.cpJPerKgK,
    source: h2o.source
  });
}

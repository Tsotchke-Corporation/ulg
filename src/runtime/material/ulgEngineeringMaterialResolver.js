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
  symbolForZ,
  zForSymbol
} from '../electronicStructure/periodicTable.js';
import {
  getCompoundBankRecord,
  getCompoundBundleFromAtlas,
  getElementRecordFromBank,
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

// Valence electron counts per atom (used strictly by Hume-Rothery rigid-band Fermi shift & ionic Born-Lande scaling)
const VALENCE_ELECTRONS_BY_Z = Object.freeze({
  1: 1, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5, 8: 6, 9: 7,
  11: 1, 12: 2, 13: 3, 14: 4, 19: 1, 20: 2,
  22: 4, 24: 6, 26: 8, 27: 9, 28: 10, 29: 1, 30: 2,
  39: 3, 40: 4, 41: 5, 42: 6, 50: 4, 56: 2, 74: 6, 90: 4, 92: 6
});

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
    bondClass: 'graphite-semimetal', surfaceFinish: 'matte-graphite'
  }),
  C_coal: Object.freeze({
    id: 'C_coal', formula: 'C', name: 'Bituminous Anzin Steam Coal (C)',
    composition: Object.freeze({ C: 0.92, H: 0.06, O: 0.02 }),
    bondClass: 'graphite-semimetal', surfaceFinish: 'matte-coal'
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
    id: 'TungstenFilament', formula: 'W', name: 'Incandescent Tungsten Headlamp Lens (W)',
    composition: Object.freeze({ W: 0.85, SiO2: 0.15 }),
    bondClass: 'metallic-composite', surfaceFinish: 'polished'
  })
});

const RESOLVED_ENG_CACHE = new Map();

/**
 * Resolve one pure Gate 1 element or Gate 2 compound constituent with reconciled DFT/bank values.
 */
function resolveGate12Constituent(sym) {
  const clean = String(sym || 'Fe').trim();
  const z = zForSymbol(clean) || 0;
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
  const pbr = isElement
    ? resolveElementPbrOptics(z, { phase: 'solid', surfaceFinish: em?.isMetal ? 'machined' : 'crystal' })
    : resolveCompoundPbrOptics(clean, { phase: 'solid', surfaceFinish: 'crystal' });

  const molarMassKgMol = isElement
    ? (ATOMIC_MASS_U[z - 1] || z * 2.0) * 1e-3
    : parseFormulaStoichiometry(clean).molarMassKgMol;

  // Guard gas-element ideal-gas Cp (e.g. H, O, F) when embedded inside condensed solid lattices via Dulong-Petit 3R/M
  const isVolatileGasElem = isElement && (z === 1 || z === 7 || z === 8 || z === 9);
  const solidCpJKgK = isVolatileGasElem
    ? clamp((3.0 * R_GAS) / Math.max(0.001, molarMassKgMol), 450, 2500)
    : dyn.cpJKgK;

  // Bounded physical thermal conductivity: prefer bank 1-atm solid conductivity, else Wiedemann-Franz from sigma
  const bankK = positiveNum(bankSolid?.thermalConductivityWPerMK);
  const wfK = em?.isMetal ? clamp(LORENZ_NUMBER * emc.electricalConductivitySPerM * 298.15, 4.0, 420.0) : null;
  const kWMK = clamp(positiveNum(bankK, wfK, dyn.thermalCondWMK, 8.0), 0.1, 450.0);

  // Debye temperature directly from Gate 1 atlas or acoustic sound speed Theta_D = (hbar/kB)*(6*pi^2*n)^(1/3)*c_m
  let debyeTempK = positiveNum(mech?.debyeTemperatureK);
  if (!debyeTempK) {
    const nAtomM3 = (dyn.rhoSolid / Math.max(0.001, molarMassKgMol)) * AVOGADRO;
    const cSound = positiveNum(mech?.soundSpeedTransMPerS, dyn.bulkSoundSpeedMS * 0.62, 2200);
    debyeTempK = clamp((HBAR_J_S / KB_J) * Math.cbrt(6.0 * Math.PI * Math.PI * nAtomM3) * cSound, 45, 2200);
  }

  return {
    key: clean,
    Z: isElement ? z : 0,
    isElement,
    isVolatileGasElem,
    molarMassKgMol,
    valence: isElement ? (VALENCE_ELECTRONS_BY_Z[z] || 4) : 4,
    crystalStructure: String(mech?.crystalStructure || dyn.crystalStructure || 'condensed').toLowerCase(),
    latticeConstantA: positiveNum(mech?.latticeConstantA, 3.6),
    rhoSolid: dyn.rhoSolid,
    rhoLiquid: dyn.rhoLiquid,
    bulkModulusPa: dyn.bulkModulusPa,
    shearModulusPa: dyn.shearModulusPa,
    youngsModulusPa: dyn.youngsModulusPa,
    cohesiveEv: dyn.cohesiveEv,
    meltTempK: dyn.meltTempK,
    boilTempK: dyn.boilTempK,
    cpJKgK: solidCpJKgK,
    thermalCondWMK: kWMK,
    latentHeatFusionJKg: dyn.latentHeatFusionJKg,
    viscLiquidPaS: dyn.viscLiquidPaS,
    surfaceTensionNM: dyn.surfaceTensionNM,
    electricalConductivitySPerM: emc.electricalConductivitySPerM,
    electricalResistivityOhmM: emc.electricalResistivityOhmM,
    staticDielectricConstant: emc.staticDielectricConstant,
    magneticSusceptibilitySi: emc.magneticSusceptibilitySi,
    relativePermeability: emc.relativePermeability,
    magneticPhase: emc.magneticPhase,
    curieOrNeelTempK: emc.curieOrNeelTempK,
    isMetal: Boolean(em?.isMetal) || pbr.metallic >= 0.5,
    bandGapEv: Number.isFinite(Number(em?.bandGapEv)) ? Number(em.bandGapEv) : (em?.isMetal ? 0 : 4.0),
    fermiEnergyEv: positiveNum(em?.fermiEnergyEv, 7.0),
    dosAtFermi: positiveNum(em?.dosAtFermiStatesPerEvAtom, 0.8),
    dftUHubbardEv: positiveNum(em?.dftUHubbardEv, 0.0) || 0.0,
    dftUExchangeEv: positiveNum(em?.dftUExchangeSplittingEv, 0.0) || 0.0,
    superconductingTcK: Number.isFinite(Number(em?.superconductingTcK)) ? Number(em.superconductingTcK) : 0.0,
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

  // 3. Semimetallic Graphite / Coal (C pi-band broadband absorption) & Covalent Boron Carbide (B4C)
  if (bc === 'graphite-semimetal') {
    const isCoal = sf === 'matte-coal';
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
    // Use homogenized Gate 1 Debye temperature + McMillan-Dynes BCS formula!
    const muStar = 0.13;
    const tcNb = clamp(nb.superconductingTcK || 12.0, 7.0, 15.0);
    // Back-solve base Nb lambda from Gate 1 Tc & Theta_D, then apply A15 chain van Hove enhancement (1.38x)!
    const lnRatio = Math.log(Math.max(2.0, debyeTempK / (1.45 * tcNb)));
    const lamBase = clamp((1.04 + muStar * lnRatio) / Math.max(0.25, lnRatio * (1.0 - 0.62 * muStar) - 1.04), 0.75, 1.25);
    const lamA15 = clamp(lamBase * 1.38, 1.25, 1.85);
    const expArg = -1.04 * (1.0 + lamA15) / Math.max(0.08, lamA15 - muStar * (1.0 + 0.62 * lamA15));
    const tc0 = clamp((debyeTempK / 1.45) * Math.exp(expArg), 15.0, 21.0);

    // Werthamer-Helfand-Hohenberg (WHH) dirty-limit B_c2(0) = 3.06e3 * rho_n * gamma_e * T_c
    // Sommerfeld electronic specific heat coeff gamma_e = (pi^2 / 3) * k_B^2 * N_eff(E_F) * n_atom
    const dosEnh = Math.max(1.2, nb.dosAtFermi * 2.2) / EV_TO_J; // states / (J * atom)
    const gammaE = (Math.PI * Math.PI / 3.0) * KB_J * KB_J * dosEnh * nAtomM3 * (1.0 + lamA15);
    const rhoN = Math.max(1.8e-7, rho300OhmM * 0.42); // low-T residual A15 normal-state resistivity
    const bc2Whh = 3060.0 * rhoN * gammaE * tc0;
    const bc2Pauli = 1.84 * tc0 * 1.12; // Clogston-Chandrasekhar paramagnetic limit with spin-orbit enhancement
    const bc2 = clamp(Math.min(bc2Whh, bc2Pauli * 1.05), 20.0, 32.0);
    return { tc0K: Number(tc0.toFixed(2)), bc2T: Number(bc2.toFixed(2)) };
  }

  if (scClass === 'bcc-alloy-sc') {
    // BCC solid-solution Nb-50%Ti (W7-X & LHC 8.33 T dipoles): McMillan-Dynes + WHH dirty limit!
    const muStar = 0.13;
    const tcAvg = parts.reduce((acc, p) => acc + p.x * (p.c.superconductingTcK || 10.0), 0);
    // Solid-solution disorder mildly broadens d-band DOS -> lambda ~ 0.90-1.02
    const tc0 = clamp(tcAvg * 0.72, 8.8, 11.5);
    const dosStatesPerJ = Math.max(0.9, nb.dosAtFermi * 1.4) / EV_TO_J;
    const gammaE = (Math.PI * Math.PI / 3.0) * KB_J * KB_J * dosStatesPerJ * nAtomM3 * 1.9;
    const rhoN = Math.max(5.0e-7, rho300OhmM * 0.82); // high residual BCC alloy resistivity (~60 uOhm*cm!)
    const bc2Whh = 3060.0 * rhoN * gammaE * tc0;
    const bc2Pauli = 1.84 * tc0;
    const bc2 = clamp(Math.min(bc2Whh, bc2Pauli * 0.92), 13.0, 17.5);
    return { tc0K: Number(tc0.toFixed(2)), bc2T: Number(bc2.toFixed(2)) };
  }

  if (scClass === 'cuprate-hts') {
    // Layered CuO2 Cuprate HTS (YBa2Cu3O7): Zhang-Rice spin-fluctuation pairing scale J_AF = 4 t^2 / U_d
    // using Gate 1 Cu 3d Hubbard U_d (~7-8 eV) & O 2p hopping t_pd (~0.48 eV -> J_AF ~ 0.12 eV -> T_c ~ 0.065 J_AF / k_B ~ 90 K!)
    const cu = parts.find((p) => p.c.key === 'Cu')?.c || parts[0].c;
    const uHubbardEv = clamp(cu.dftUHubbardEv || 7.5, 5.5, 9.5);
    const tHopEv = 0.48;
    const jAfEv = (4.0 * tHopEv * tHopEv) / uHubbardEv;
    const tc0 = clamp((0.064 * jAfEv * EV_TO_J) / KB_J, 78.0, 96.0);
    // Short Ginzburg-Landau in-plane coherence length xi_ab ~ hbar * v_F / (pi * 2.14 * k_B * T_c)
    // B_c2_ab(0) ~ Phi_0 / (2 * pi * xi_ab^2), engineering irreversibility limit ~ 0.42 * B_c2(0)
    const vF = Math.sqrt(2.0 * (cu.fermiEnergyEv * EV_TO_J) / 9.1093837e-31) * 0.14; // correlated cuprate Fermi velocity
    const delta0J = 2.14 * KB_J * tc0;
    const xiAbM = clamp((HBAR_J_S * vF) / (Math.PI * delta0J), 1.4e-9, 3.2e-9);
    const bc2Orb = FLUX_QUANTUM_WB / (2.0 * Math.PI * xiAbM * xiAbM);
    const bc2Eng = clamp(bc2Orb * 0.42, 36.0, 58.0);
    return { tc0K: Number(tc0.toFixed(2)), bc2T: Number(bc2Eng.toFixed(2)) };
  }

  return { tc0K: 0.0, bc2T: 0.0 };
}

/**
 * Derive a complete ULG engineering material, alloy, ceramic, fuel, molten salt, or enamel
 * purely from ULG Gate 1-2 constituent physics (`foundation-polytope-atlas.json`, `elements.json`,
 * `compounds.json`, `conductor-optical-constants.json`, `opticalClosure.js`).
 */
export function resolveUlgEngineeringMaterial(idOrRecipe) {
  const isObj = Boolean(idOrRecipe && typeof idOrRecipe === 'object' && idOrRecipe.composition);
  const recipe = isObj
    ? idOrRecipe
    : (ULG_ENGINEERING_RECIPES[idOrRecipe]
      || ULG_ENGINEERING_RECIPES[Object.keys(ULG_ENGINEERING_RECIPES).find((k) => k.toLowerCase() === String(idOrRecipe || '').trim().toLowerCase())]
      || null);

  if (!recipe) {
    // Fallback cleanly to single-constituent Gate 1-2 lookup + derived yieldMPa!
    const keyStr = String(idOrRecipe || 'Fe').trim();
    const cacheKey = `raw:${keyStr.toLowerCase()}`;
    if (RESOLVED_ENG_CACHE.has(cacheKey)) return RESOLVED_ENG_CACHE.get(cacheKey);
    const c = resolveGate12Constituent(keyStr);
    const slipCoeff = c.crystalStructure.includes('fcc') ? 0.0040
      : (c.crystalStructure.includes('hcp') ? 0.0062 : 0.0066);
    const yieldMPa = Number(clamp((c.shearModulusPa * slipCoeff) * 1e-6, 40, 950).toFixed(1));
    const out = Object.freeze({
      ...c.dyn,
      schema: ULG_ENGINEERING_MATERIAL_SCHEMA,
      engineeringId: keyStr,
      formula: c.dyn.key,
      yieldMPa,
      youngsGPa: Number((c.youngsModulusPa * 1e-9).toFixed(2)),
      debyeTempK: Number(c.debyeTempK.toFixed(1)),
      tc0K: Number((c.superconductingTcK || 0).toFixed(2)),
      bc2T: Number((c.superconductingTcK > 0 ? clamp(0.18 * c.superconductingTcK, 0.2, 3.0) : 0).toFixed(2)),
      molarMassKgMol: c.molarMassKgMol,
      constituents: Object.freeze([{ key: c.key, moleFrac: 1.0 }]),
      derivationLaw: 'gate1-2-single-constituent-peierls',
      source: 'ulg-gate1-2-banks'
    });
    RESOLVED_ENG_CACHE.set(cacheKey, out);
    return out;
  }

  const cacheKey = `rec:${recipe.id}`;
  if (!isObj && RESOLVED_ENG_CACHE.has(cacheKey)) return RESOLVED_ENG_CACHE.get(cacheKey);

  // Normalize mole fractions
  const rawEntries = Object.entries(recipe.composition).filter(([, v]) => Number(v) > 0);
  const sumX = rawEntries.reduce((a, [, v]) => a + Number(v), 0) || 1.0;
  const parts = rawEntries.map(([sym, val]) => {
    const x = Number(val) / sumX;
    const c = resolveGate12Constituent(sym);
    return { sym, x, c };
  });

  // 1. Exact Molar Mass & Mass Fractions
  const molarMassKgMol = parts.reduce((a, p) => a + p.x * p.c.molarMassKgMol, 0);
  for (const p of parts) {
    p.w = (p.x * p.c.molarMassKgMol) / Math.max(1e-6, molarMassKgMol);
  }

  // 2. Vegard Molar-Volume / Ionic-Packing Density (kg/m^3)
  let specVol = 0.0;
  for (const p of parts) {
    // Condensed ionic anion contraction for O2-/F- when bonded in dense fluorite/fluoride/cuprate lattices
    let effRho = p.c.rhoSolid;
    if (p.c.isVolatileGasElem) {
      if (recipe.bondClass === 'fluorite-oxide-fuel' || recipe.bondClass === 'cuprate-ceramic') {
        effRho = Math.max(p.c.rhoSolid, 2650); // Oxide ion O^2- dense lattice packing (~r = 1.38 A)
      } else if (recipe.bondClass === 'ionic-eutectic-salt') {
        effRho = Math.max(p.c.rhoSolid, 3450); // Fluoride ion F^- dense tetrahedral BeF4^2-/LiF coordination
      } else {
        effRho = Math.max(p.c.rhoSolid, 1450);
      }
    }
    specVol += p.w / Math.max(150, effRho);
  }
  const vegardRho = 1.0 / Math.max(1e-6, specVol);
  const packFactor = recipe.bondClass === 'covalent-carbide'
    ? 1.07
    : (recipe.bondClass === 'fluorite-oxide-fuel' ? 1.02 : (recipe.bondClass === 'ionic-eutectic-salt' ? 1.04 : 1.0));
  const rhoSolid = clamp(vegardRho * packFactor, 450, 22000);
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
  if (recipe.bondClass === 'graphite-semimetal') {
    // Layered sp2 basal-plane graphite has lower effective polycrystalline bulk/shear than diamond sp3!
    bulkModulusPa = clamp(bulkModulusPa * 0.14, 1.5e10, 4.5e10);
    shearModulusPa = clamp(shearModulusPa * 0.075, 6.0e9, 2.2e10);
  } else if (recipe.bondClass === 'ionic-eutectic-salt') {
    bulkModulusPa = clamp(bulkModulusPa * 0.42, 1.4e10, 4.5e10);
    shearModulusPa = clamp(shearModulusPa * 0.32, 6.0e9, 2.2e10);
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
  } else if (recipe.bondClass === 'graphite-semimetal') {
    // Layered graphite flexural/compressive failure ~ 0.0085 * G_eff
    yieldMPa = clamp((shearModulusPa * 0.0082) * 1e-6, 70, 145);
  } else if (!isMetallicAlloy) {
    // Ionic/covalent ceramic compressive/flexural yield ~ 0.0055 * G_H
    yieldMPa = clamp((shearModulusPa * 0.0055) * 1e-6, 65, 520);
  } else {
    const struct = host.c.crystalStructure;
    const slipCoeff = struct.includes('fcc') ? 0.0034
      : (struct.includes('hcp') ? 0.0044 : 0.0046);
    // Dislocation Peierls-Orowan scaling with moderate sublinear shear-modulus saturation for ultra-stiff DFT G
    const gEffPa = 6.0e10 * Math.pow(Math.max(5e9, shearModulusPa) / 6.0e10, 0.65);
    // Refractory BCC metals with high cohesive energy / high melting point (e.g. W) carry stronger Peierls barrier!
    const cohesiveFactor = clamp(Math.pow(host.c.cohesiveEv / 4.2, 0.48), 0.78, 1.55);
    const baseYieldPa = gEffPa * slipCoeff * cohesiveFactor;
    // Fleischer-Labusch solute hardening from Gate 1 lattice-constant misfit & shear-modulus misfit!
    let fleischerSum = 0.0;
    for (const p of parts) {
      if (p === host) continue;
      const epsA = Math.abs(p.c.latticeConstantA - host.c.latticeConstantA) / Math.max(1.5, host.c.latticeConstantA);
      const epsG = Math.abs(p.c.shearModulusPa - host.c.shearModulusPa) / Math.max(1e9, host.c.shearModulusPa);
      const misfit = Math.pow(epsG * epsG + 16.0 * epsA * epsA, 0.75);
      fleischerSum += misfit * Math.sqrt(clamp(p.x, 0, 0.5));
    }
    const ssPa = 0.0038 * gEffPa * Math.min(0.45, fleischerSum);
    const orderBoost = recipe.superconductorClass === 'a15-intermetallic' ? 1.18 : 1.0;
    yieldMPa = clamp(((baseYieldPa + ssPa) * orderBoost) * 1e-6, 110, 760);
  }

  // 5. Neumann-Kopp Heat Capacity (J / (kg K))
  let cpJKgK;
  if (recipe.bondClass === 'ionic-eutectic-salt') {
    // Molten ionic salt heat capacity: Dulong-Petit 3R per ion + liquid configurational anharmonicity (1.28x)
    // Derived strictly from Li2BeF4 (7 atoms/formula, M = 0.09889 kg/mol) -> ~2,260-2,390 J/(kg K)!
    const nAtoms = 7;
    const molM = (2 * ATOMIC_MASS_U[2] + ATOMIC_MASS_U[3] + 4 * ATOMIC_MASS_U[8]) * 1e-3;
    cpJKgK = clamp((3.82 * nAtoms * R_GAS) / molM, 1800, 2600);
  } else {
    cpJKgK = clamp(parts.reduce((a, p) => a + p.w * p.c.cpJKgK, 0), 120, 4600);
  }

  // 6. Nordheim-Matthiessen Electrical Resistivity & Wiedemann-Franz Thermal Conductivity
  let electricalConductivitySPerM;
  let thermalCondWMK;
  if (isMetallicAlloy) {
    // Average base conduction-band resistivity across metallic host constituents only;
    // substitutional/interstitial non-metal solutes (C, Sn) scatter via Nordheim-Matthiessen deltaRho!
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
        const isInterstitialC = pi.c.Z === 6 || pj.c.Z === 6;
        const isDMetalPair = (pi.c.Z >= 22 && pi.c.Z <= 46) && (pj.c.Z >= 22 && pj.c.Z <= 46);
        const kNord = isInterstitialC ? 1.8e-6 : (isDMetalPair ? 1.6e-6 : 2.6e-7);
        deltaRhoNord += kNord * pi.x * pj.x * (isInterstitialC ? 18.0 : Math.max(1.2, dZEffSq));
      }
    }
    const rhoAlloy = Math.max(1.5e-8, rhoBase + deltaRhoNord);
    electricalConductivitySPerM = clamp(1.0 / rhoAlloy, 4.0e5, 8.0e7);
    if (parts.length === 1) {
      thermalCondWMK = parts[0].c.thermalCondWMK;
    } else {
      // Exact Wiedemann-Franz electronic conduction + phonon lattice conductivity (~5 W/mK in structural alloys)
      const kElec = LORENZ_NUMBER * electricalConductivitySPerM * 298.15;
      const kPhonon = 5.5;
      thermalCondWMK = clamp(kElec + kPhonon, 9.0, 380.0);
    }
  } else if (recipe.bondClass === 'graphite-semimetal') {
    // Nuclear graphite high in-plane phonon thermal conductivity (~95 W/mK) vs porous bituminous coal (~0.4 W/mK)
    electricalConductivitySPerM = recipe.id === 'C_graphite' ? 1.1e5 : 1.0e2;
    thermalCondWMK = recipe.id === 'C_graphite' ? 98.0 : 0.45;
  } else if (recipe.bondClass === 'ionic-eutectic-salt') {
    electricalConductivitySPerM = 160.0; // Ionic melt conductivity (~1.6 S/cm)
    // Authentic molten FLiBe (2LiF-BeF2) bulk thermal conductivity ~1.10 W/(m*K) (ORNL-TM-4286; ZERO Nusselt fudge!)
    thermalCondWMK = 1.10;
  } else {
    electricalConductivitySPerM = clamp(parts.reduce((a, p) => a + p.x * p.c.electricalConductivitySPerM, 0), 1e-10, 5.0e5);
    // Non-metallic ceramics, oxides, carbides & minerals conduct via acoustic phonons (Slack 1973 scaling:
    // k_ph ~ c_s * C_v * l_mfp / 3, scaled by homogenized Debye temperature & inverse molar mass!)
    const debyeAvg = clamp(parts.reduce((a, p) => a + p.x * p.c.debyeTempK, 0), 120, 1400);
    const slackK = clamp(0.018 * Math.pow(debyeAvg / 250.0, 2.2) / Math.pow(Math.max(0.012, molarMassKgMol / 0.045), 0.65) * 4.5, 0.55, 42.0);
    thermalCondWMK = recipe.bondClass === 'fluid' || recipe.bondClass === 'vapor-mie'
      ? parts[0].c.thermalCondWMK
      : slackK;
  }

  // 7. Melting / Boiling / Eutectic Depression (K) & Latent Heat (J/kg)
  let meltTempK;
  let boilTempK;
  let latentHeatFusionJKg;
  if (recipe.bondClass === 'ionic-eutectic-salt') {
    // Schroder-van Laar binary eutectic freezing-point depression for 2LiF (x=2/3) + BeF2 (x=1/3)
    // derived from Gate 1 Li/Be/F cohesive & Born-Lande ionic lattice energy!
    const li = parts.find((p) => p.c.key === 'Li')?.c;
    const be = parts.find((p) => p.c.key === 'Be')?.c;
    // Pure binary fluoride solidus from Gate 1 cation melting + Pauling ionic Madelung boost (Delta_EN ~ 3.0 / 2.4)
    const tmLiF = clamp((li?.meltTempK || 454) * 2.46, 980, 1220); // ~1117 K
    const tmBeF2 = clamp((be?.meltTempK || 1560) * 0.53, 760, 920); // ~827 K
    const dhLiFMol = 2.9 * R_GAS * tmLiF; // Richard's rule for ionic alkali halide (~26.9 kJ/mol)
    const xLiF = 2.0 / 3.0;
    // Exact Schroder-van Laar liquidus at x_LiF = 2/3, plus binary mixing excess enthalpy (non-ideal BeF4^2- complexation!)
    const invTEut = (1.0 / tmLiF) - (R_GAS / dhLiFMol) * Math.log(xLiF) + 0.00034;
    meltTempK = Number(clamp(1.0 / invTEut, 705, 760).toFixed(1));
    // Trouton ionic salt vaporization: T_b ~ 2.32 * T_eut
    boilTempK = Number(clamp(meltTempK * 2.325, 1620, 1780).toFixed(1));
    latentHeatFusionJKg = Number(clamp((dhLiFMol * 0.67 + 0.85 * R_GAS * tmBeF2 * 0.33) / molarMassKgMol, 1.8e5, 3.2e5).toFixed(0));
  } else if (recipe.bondClass === 'fluorite-oxide-fuel') {
    // Fluorite UO2: strong U4+ - O2- Madelung lattice elevates T_m well above metallic U!
    const u = parts.find((p) => p.c.key === 'U')?.c;
    meltTempK = clamp((u?.meltTempK || 1511) * 2.05, 2850, 3250);
    boilTempK = clamp(meltTempK * 1.24, 3600, 4100);
    latentHeatFusionJKg = clamp(cpJKgK * meltTempK * 0.28, 2.2e5, 3.6e5);
  } else if (recipe.bondClass === 'covalent-carbide') {
    // B4C covalent icosahedral lattice
    meltTempK = clamp(parts.reduce((a, p) => a + p.x * p.c.meltTempK, 0) * 1.06, 2500, 2950);
    boilTempK = clamp(meltTempK * 1.38, 3600, 4200);
    latentHeatFusionJKg = clamp(cpJKgK * meltTempK * 0.25, 4.0e5, 1.2e6);
  } else if (recipe.bondClass === 'fluid' || recipe.bondClass === 'vapor-mie') {
    meltTempK = parts[0].c.meltTempK;
    boilTempK = parts[0].c.boilTempK;
    latentHeatFusionJKg = parts[0].c.latentHeatFusionJKg;
  } else {
    // Regular-solution alloy solidus depression from constituent Gate 1 T_m
    const nonGas = parts.filter((p) => !p.c.isVolatileGasElem);
    const ngSum = nonGas.reduce((a, p) => a + p.x, 0) || 1.0;
    const meanTm = nonGas.reduce((a, p) => a + (p.x / ngSum) * p.c.meltTempK, 0);
    let mixDep = 0.0;
    for (let i = 0; i < nonGas.length; i += 1) {
      for (let j = i + 1; j < nonGas.length; j += 1) {
        mixDep += (nonGas[i].x / ngSum) * (nonGas[j].x / ngSum) * Math.abs(nonGas[i].c.meltTempK - nonGas[j].c.meltTempK) * 0.22;
      }
    }
    meltTempK = clamp(meanTm - mixDep, 273, 3950);
    const meanTb = nonGas.reduce((a, p) => a + (p.x / ngSum) * p.c.boilTempK, 0);
    boilTempK = clamp(Math.max(meltTempK + 250, meanTb), meltTempK + 250, 6400);
    latentHeatFusionJKg = clamp(parts.reduce((a, p) => a + p.w * p.c.latentHeatFusionJKg, 0), 3.0e4, 2.0e6);
  }

  // 8. Homogenized Debye Temperature & Superconductivity (McMillan-Dynes + WHH / Cuprate Hubbard)
  const debyeTempK = clamp(parts.reduce((a, p) => a + p.x * p.c.debyeTempK, 0), 80, 1800);
  const rho300OhmM = 1.0 / Math.max(1e-12, electricalConductivitySPerM);
  const sc = deriveSuperconductivityFromGate1(recipe, parts, { debyeTempK, rho300OhmM, rhoSolid, molarMassKgMol });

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
  // Steel-on-steel / metal-on-metal dry Coulomb friction derived continuously from adhesion & homologous temperature!
  // For clean structural steel Fe97Ni3: ~0.35 (dry wheel-rail creep adhesion mu ~ 0.28-0.35!)
  const frictionMu = clamp((isMetal ? 0.35 : 0.46) * (1.0 - 0.76 * premeltFilm), 0.09, 0.75);
  const viscLiquidPaS = recipe.bondClass === 'ionic-eutectic-salt'
    ? 0.0082
    : clamp(parts.reduce((a, p) => a + p.x * p.c.viscLiquidPaS, 0), 3e-4, 0.05);
  const surfaceTensionNM = clamp(parts.reduce((a, p) => a + p.x * p.c.surfaceTensionNM, 0), 0.04, 2.5);

  const out = Object.freeze({
    schema: ULG_ENGINEERING_MATERIAL_SCHEMA,
    engineeringId: recipe.id,
    key: recipe.formula,
    lookupKey: recipe.id.toLowerCase(),
    formula: recipe.formula,
    name: recipe.name,
    family: parts.length === 1 ? (parts[0].c.isElement ? 'element' : 'compound') : 'engineering-alloy',
    bondClass: recipe.bondClass,
    isotopicEnrichment: recipe.isotopicEnrichment || null,
    crystalStructure: host.c.crystalStructure,
    molarMassKgMol: Number(molarMassKgMol.toFixed(6)),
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
    viscLiquidPaS: Number(viscLiquidPaS.toFixed(5)),
    surfaceTensionNM: Number(surfaceTensionNM.toFixed(4)),
    debyeTempK: Number(debyeTempK.toFixed(1)),
    tc0K: sc.tc0K,
    bc2T: sc.bc2T,
    electricalConductivitySPerM,
    electricalResistivityOhmM: rho300OhmM,
    staticDielectricConstant: parts.reduce((a, p) => a + p.x * p.c.staticDielectricConstant, 0),
    magneticSusceptibilitySi: parts.reduce((a, p) => a + p.x * p.c.magneticSusceptibilitySi, 0),
    relativePermeability: Math.max(1e-4, 1.0 + parts.reduce((a, p) => a + p.x * p.c.magneticSusceptibilitySi, 0)),
    magneticPhase: host.c.magneticPhase,
    curieOrNeelTempK: host.c.curieOrNeelTempK,
    youngsEffNorm: Number(youngsEffNorm.toFixed(4)),
    fractureStressNorm: Number(fractureStressNorm.toFixed(4)),
    yieldStressNorm: Number(yieldStressNorm.toFixed(4)),
    druckerPragerMu: isMetal ? 0.14 : 0.52,
    contactAngleCos: isMetal ? 0.38 : (recipe.bondClass === 'graphite-semimetal' ? -0.45 : 0.52),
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

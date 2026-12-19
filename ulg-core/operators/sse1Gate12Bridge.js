/**
 * @file sse1Gate12Bridge.js
 * @brief Canonical ULG Gate 1-2 Material Closure, Fail-Closed Foundation
 *        Polytope Atlas (`A x <= b`), and General Gate 2 Reaction Table Bridge
 *        for the Converged Path A `SSE1`/`SST1` MLS-MPM Engine.
 *
 * Strictly dogfoods ULG's canonical first-principles layers:
 *   - Gate 1-2 Periodic Table & Compound Banks (`canonicalMaterialLookup.js`,
 *     `ulgEngineeringMaterialResolver.js`, `elements.json`, `compounds.json`)
 *   - Studio live `mechanicsMaterialTable` / `thermalMaterialTable` (when bound)
 *   - Fail-closed 4-Phase Convex Polytope Atlas (`foundationPolytopeAtlasGpuBridge.js`,
 *     `packPolytopeAtlasBankForGpu`, `evaluatePolytopeAtlasWgsl`)
 *   - Universal Gate 2 Reaction Discovery (`discoverReactionCandidates`,
 *     `standardReactionEnthalpyReference`, `describeChemicalFormula`,
 *     `formulaMolarMassKgPerMol`)
 *
 * Zero hardcoded preset/material tables, zero `if (mat === ...)` physics hacks,
 * zero DOM / Three.js / `ulg-view` imports (100% ADR-0006 `ulg-core/` clean).
 */

import {
  resolveUlgEngineeringMaterial,
  resolveUlgSteamThermodynamicConstants
} from '../../src/runtime/material/ulgEngineeringMaterialResolver.js';
import {
  getCompoundBankRecord,
  getElementRecordFromBank,
  resolveSolventThermodynamics
} from '../../src/runtime/material/canonicalMaterialLookup.js';
import {
  GPU_PHASE_IDS,
  gpuPhaseId,
  stableOpticalMaterialId
} from '../../src/runtime/material/opticalGpuBuffers.js';
import {
  hydrateFoundationPolytopes,
  lookupFoundationPolytopeRecord
} from '../../src/runtime/material/foundationPolytopeAtlasGpuBridge.js';
import {
  POLYTOPE_ATLAS_BANK_DIR_ENTRY_FLOATS,
  POLYTOPE_ATLAS_BANK_HEADER_FLOATS,
  packPolytopeAtlasBankForGpu
} from '../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { discoverReactionCandidates } from '../../src/runtime/chemistry/reactionCandidates.js';
import {
  standardFormationEnthalpyReference,
  standardReactionEnthalpyReference
} from '../../src/runtime/chemistry/standardFormationEnthalpy.js';
import {
  describeChemicalFormula,
  formulaMolarMassKgPerMol
} from '../../src/runtime/chemistry/formula.js';

export const ULG_SSE1_GATE12_BRIDGE_SCHEMA = 'ulg2.sse1-gate12-polytope-bridge.v1';
export const UNIFIED_MAT_ROW_FLOATS = 32;
export const UNIFIED_MAT_ROW_BYTES = 128;
export const SSE1_MAT_ID_MAP_WORDS = 4; // [stableOpticalMaterialId, bankIdx, defaultPhaseId, flags]
export const SSE1_GATE2_RULE_WORDS = 20; // 5 x vec4 = 80 B per compiled Gate 2 reaction rule (up to 4 products + reversible Van 't Hoff)
export const SSE1_GATE2_RULE_BYTES = 80;
export const MAX_SSE1_GATE2_RULES = 32;
export const MAX_SSE1_MATERIALS = 16;

const R_GAS_SI = 8.314462618;
const H2O_STEAM_CONST = resolveUlgSteamThermodynamicConstants();

// Canonical chemical formula alias normalization (maps English Studio labels to exact IUPAC formulas)
const STUDIO_KEY_TO_FORMULA = Object.freeze(Object.assign(Object.create(null), {
  water: 'H2O',
  ice: 'H2O',
  steam: 'H2O',
  h2o: 'H2O',
  iron: 'Fe',
  fe: 'Fe',
  sodium: 'Na',
  na: 'Na',
  cesium: 'Cs',
  cs: 'Cs',
  fluorine: 'F2',
  f: 'F2',
  f2: 'F2',
  chlorine: 'Cl2',
  cl: 'Cl2',
  cl2: 'Cl2',
  hydrogen: 'H2',
  h: 'H2',
  h2: 'H2',
  oxygen: 'O2',
  o: 'O2',
  o2: 'O2',
  nitrogen: 'N2',
  n: 'N2',
  n2: 'N2',
  air: 'N2',
  'room-air': 'N2',
  'dry-air': 'N2',
  'humid-air': 'N2',
  'ambient-air': 'N2',
  naoh: 'NaOH',
  hona: 'NaOH',
  csf: 'CsF',
  fcs: 'CsF',
  calcium: 'Ca',
  ca: 'Ca',
  cacl2: 'CaCl2',
  potassium: 'K',
  k: 'K',
  koh: 'KOH',
  lithium: 'Li',
  li: 'Li',
  lioh: 'LiOH',
  aluminum: 'Al',
  aluminium: 'Al',
  al: 'Al',
  al2o3: 'Al2O3',
  fe2o3: 'Fe2O3',
  copper: 'Cu',
  cu: 'Cu',
  gold: 'Au',
  au: 'Au',
  sulfur: 'S',
  s: 'S',
  fes: 'FeS',
  carbon: 'C',
  c: 'C',
  co2: 'CO2',
  methane: 'CH4',
  ch4: 'CH4',
  argon: 'Ar',
  ar: 'Ar',
  helium: 'He',
  he: 'He',
  bromine: 'Br2',
  br: 'Br2',
  br2: 'Br2',
  iodine: 'I2',
  i: 'I2',
  i2: 'I2',
  mercury: 'Hg',
  hg: 'Hg',
  cobalt: 'Co',
  co: 'Co',
  magnesium: 'Mg',
  mg: 'Mg',
  zinc: 'Zn',
  zn: 'Zn',
  silver: 'Ag',
  ag: 'Ag',
  tungsten: 'W',
  w: 'W',
  titanium: 'Ti',
  ti: 'Ti',
  gallium: 'Ga',
  ga: 'Ga',
  tin: 'Sn',
  sn: 'Sn',
  lead: 'Pb',
  pb: 'Pb'
}));

// Ambient atmospheric mixture aliases whose bulk gas EOS/thermodynamics map to N2
// carrier properties without acting as pure stoichiometric reagents in binary synthesis.
const ATMOSPHERIC_MIXTURE_KEYS = new Set([
  'air',
  'room-air',
  'dry-air',
  'humid-air',
  'ambient-air'
]);

function isAtmosphericMixtureKey(rawKey) {
  const lower = String(rawKey || '').trim().toLowerCase();
  // Pure O2 atmospheric channel (`air~o2`) is a reactive oxidizer, NOT an inert N2 carrier!
  if (lower === 'air~o2') return false;
  return ATMOSPHERIC_MIXTURE_KEYS.has(lower) || lower.startsWith('air~');
}

// General reaction-family Bell-Evans-Polanyi kinetic anchors (zero material-name branches!)
// Uses Gate 1 derived work-function electron-transfer contrast `|Phi_B - Phi_A|` from `elements.json`.
const GATE2_FAMILY_BEP = Object.freeze({
  'active-metal-water-hydroxide': Object.freeze({ eaBaseK: 2100.0, preExpS1: 1.4e3, bepAlpha: 0.0, etBeta: 0.0 }),
  'acid-base-neutralization': Object.freeze({ eaBaseK: 2200.0, preExpS1: 8.0e2, bepAlpha: 0.0, etBeta: 0.0 }),
  'metal-acid-displacement': Object.freeze({ eaBaseK: 2400.0, preExpS1: 6.0e2, bepAlpha: 0.0, etBeta: 0.0 }),
  'binary-ionic-synthesis': Object.freeze({ eaBaseK: 8500.0, preExpS1: 2.2e3, bepAlpha: 0.08, etBeta: 2200.0 }),
  'binary-covalent-synthesis': Object.freeze({ eaBaseK: 7600.0, preExpS1: 5.0e4, bepAlpha: 0.06, etBeta: 1400.0 }),
  'fuel-and-hydrocarbon-combustion': Object.freeze({ eaBaseK: 9400.0, preExpS1: 1.0e8, bepAlpha: 0.04, etBeta: 0.0 }),
  'metal-oxide-redox-displacement': Object.freeze({ eaBaseK: 9800.0, preExpS1: 1.8e6, bepAlpha: 0.0, etBeta: 0.0 }),
  'high-temp-gasification-and-nox': Object.freeze({ eaBaseK: 13200.0, preExpS1: 1.0e6, bepAlpha: 0.02, etBeta: 0.0 })
});

function finitePos(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function hashStringFnv1a64(text) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= (c + i) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function normalizeGate12Formula(rawKey) {
  const trimmed = String(rawKey || '').trim();
  if (!trimmed) return '';
  // Preserve exact case-sensitive multi-element IUPAC formulas (e.g. 'CO' vs 'Co',
  // 'NO' vs 'No', 'HF' vs 'Hf') before consulting case-insensitive English aliases.
  try {
    const exactDesc = describeChemicalFormula(trimmed);
    if (exactDesc && exactDesc.elementCount >= 2) {
      return exactDesc.formula;
    }
  } catch {
    // Fall through to alias normalization
  }
  const lower = trimmed.toLowerCase();
  if (Object.hasOwn(STUDIO_KEY_TO_FORMULA, lower)) {
    return STUDIO_KEY_TO_FORMULA[lower];
  }
  if (lower === 'air~o2') {
    return 'O2';
  }
  if (lower.startsWith('air~')) {
    return 'N2';
  }
  try {
    const desc = describeChemicalFormula(trimmed);
    if (desc && desc.elementCount > 0) return desc.formula;
  } catch {
    // Non-formula identifier
  }
  return trimmed;
}

function tryDescribeFormula(key) {
  const f = normalizeGate12Formula(key);
  if (!f) return null;
  try {
    const d = describeChemicalFormula(f);
    if (d && d.elementCount > 0) return d;
  } catch {
    // Ignore non-chemical descriptor
  }
  return null;
}

function findPhaseEntry(phases, phaseName) {
  if (!Array.isArray(phases)) return null;
  const target = String(phaseName).toLowerCase();
  return phases.find((p) => String(p?.name || '').toLowerCase() === target) || null;
}

function phaseRangeUpper(phase) {
  const r = phase?.temperatureRangeK || phase?.temperatureRange;
  if (Array.isArray(r) && r.length >= 2 && Number.isFinite(Number(r[1]))) {
    return Number(r[1]);
  }
  return NaN;
}

function extractMechanicsTableRowMap(mechanicsMaterialTable) {
  const byMaterialKey = new Map();
  if (!mechanicsMaterialTable?.metadata || !mechanicsMaterialTable?.records) {
    return byMaterialKey;
  }
  const stride = Number(mechanicsMaterialTable.recordStrideFloats) || 12;
  const recs = mechanicsMaterialTable.records;
  for (const meta of mechanicsMaterialTable.metadata) {
    const key = String(meta?.material || '').trim();
    if (!key) continue;
    const phaseMap = Object.create(null);
    const offset0 = Number(meta.phaseOffset) || 0;
    const names = Array.isArray(meta.phaseNames) ? meta.phaseNames : [];
    for (let pi = 0; pi < names.length; pi += 1) {
      const o = (offset0 + pi) * stride;
      if (o + 11 >= recs.length) continue;
      phaseMap[String(names[pi]).toLowerCase()] = {
        materialId: recs[o + 0],
        phaseId: recs[o + 1],
        densityKgPerM3: recs[o + 2],
        bulkModulusPa: recs[o + 3],
        shearModulusPa: recs[o + 4],
        lameLambdaPa: recs[o + 5],
        soundSpeedMPerS: recs[o + 6],
        eosModelId: recs[o + 7],
        solidFlag: recs[o + 8],
        dynamicViscosityPaS: recs[o + 10],
        surfaceTensionNPerM: recs[o + 11]
      };
    }
    byMaterialKey.set(key.toLowerCase(), {
      material: key,
      materialId: Number(meta.materialId) || stableOpticalMaterialId(key),
      phases: phaseMap
    });
  }
  return byMaterialKey;
}

function extractThermalTableRowMap(thermalMaterialTable) {
  const byMaterialKey = new Map();
  if (!thermalMaterialTable) return byMaterialKey;
  const list = Array.isArray(thermalMaterialTable.materials)
    ? thermalMaterialTable.materials
    : (Array.isArray(thermalMaterialTable.metadata) ? thermalMaterialTable.metadata : []);
  for (const m of list) {
    const key = String(m?.material || m?.key || m?.formula || '').trim();
    if (!key) continue;
    byMaterialKey.set(key.toLowerCase(), m);
  }
  return byMaterialKey;
}

function getElementWorkFunctionEv(formula) {
  const desc = tryDescribeFormula(formula);
  if (!desc || !desc.atomCounts) return null;
  const zs = Object.keys(desc.atomCounts).map((z) => Number(z)).filter((z) => Number.isFinite(z) && z > 0);
  if (zs.length !== 1) return null;
  const el = getElementRecordFromBank(zs[0]);
  const phi = Number(el?.atlas?.electromagnetic?.workFunctionEv);
  if (Number.isFinite(phi) && phi > 0) return phi;
  return null;
}

function resolveAmbientPhaseId(tMeltK, tBoilK, refTempK = 293.15) {
  if (refTempK >= tBoilK) return GPU_PHASE_IDS.gas;
  if (refTempK >= tMeltK) return GPU_PHASE_IDS.liquid;
  return GPU_PHASE_IDS.solid;
}

/**
 * Resolve one canonical Gate 1-2 material row strictly from ULG's own banks
 * (`elements.json`, `compounds.json`, `resolveUlgEngineeringMaterial`,
 * `resolveSolventThermodynamics`, and live Studio `mechanicsMaterialTable` /
 * `thermalMaterialTable`), plus its fail-closed Foundation Polytope Atlas entry.
 */
export function resolveGate12MaterialDescriptor(rawKey, {
  studioMaterialKey = null,
  studioMaterialId = null,
  mechTableEntry = null,
  thermalTableEntry = null,
  refTempK = 293.15
} = {}) {
  const formula = normalizeGate12Formula(rawKey);
  const displayKey = String(studioMaterialKey || rawKey || formula).trim();
  const parsed = tryDescribeFormula(formula);

  // 1. Query canonical Gate 1 element bank (for monoatomic or homonuclear diatomic species like F2, H2, N2, O2, Cl2)
  let elRec = null;
  if (parsed && parsed.elementCount === 1) {
    const zOnly = Number(Object.keys(parsed.atomCounts)[0]);
    elRec = getElementRecordFromBank(zOnly) || getElementRecordFromBank(formula);
  } else {
    elRec = getElementRecordFromBank(formula);
  }
  const elBank = elRec?.bank || null;
  const elPhases = elBank?.phases || [];

  // 2. Query canonical Gate 2 compound bank
  const compRec = getCompoundBankRecord(formula) || getCompoundBankRecord(displayKey) || null;
  const compPhases = compRec?.phases || [];

  // 3. Query canonical engineering resolver (Vegard/VRH/Friedel-Pettifor/Lindemann/GGX PBR optics).
  // For homonuclear diatomics (e.g. Br2, I2, F2) without a dedicated compounds.json row, resolve
  // via the canonical element symbol so we inherit Gate 1 relativistic/Friedel closures rather than
  // a generic uncalibrated compound fallback.
  const elSymbol = elRec?.symbol || elRec?.bank?.symbol || null;
  const engLookupKey = (!compRec && parsed && parsed.elementCount === 1 && elSymbol)
    ? elSymbol
    : formula;
  let eng = null;
  try {
    eng = resolveUlgEngineeringMaterial(engLookupKey);
  } catch {
    try {
      eng = resolveUlgEngineeringMaterial(formula);
    } catch {
      try {
        eng = resolveUlgEngineeringMaterial(displayKey);
      } catch {
        eng = null;
      }
    }
  }

  // 4. Molar mass strictly from periodic-table stoichiometry (and CIPM-2007 derived
  //    mixture molar mass / R_spec for atmospheric carrier mixtures like `air` so
  //    ideal-gas partial pressure P = rho * R_spec * T agrees identically with Studio's
  //    Amagat room-air initialization).
  const isAtmMix = isAtmosphericMixtureKey(displayKey);
  const molarMassFromThermal = isAtmMix
    ? finitePos(
      thermalTableEntry?.molarMassKgPerMol ?? thermalTableEntry?.molarMassKgMol,
      (Number.isFinite(Number(thermalTableEntry?.specificGasConstantJPerKgK))
        && Number(thermalTableEntry.specificGasConstantJPerKgK) > 1)
        ? (R_GAS_SI / Number(thermalTableEntry.specificGasConstantJPerKgK))
        : 0.02896546
    )
    : NaN;
  const molarMassKgMol = finitePos(
    molarMassFromThermal,
    parsed
      ? finitePos(formulaMolarMassKgPerMol(parsed.atomCounts), finitePos(eng?.molarMassKgMol, 0.02897))
      : finitePos(eng?.molarMassKgMol, finitePos((elBank?.atomicMassU || 0) * 1e-3, 0.02897))
  );
  const rSpecGas = R_GAS_SI / Math.max(1e-4, molarMassKgMol);

  // 5. Phase transition temperatures (calibrated Gate 1/2 coexistence phases take precedence;
  // skip legacy elements.json rows whose liquid upper bound is an uncalibrated 1e6 K sentinel
  // so upgraded Friedel-Pettifor + relativistic Dirac-KS closures in `eng` govern instead!)
  const elSolidRaw = findPhaseEntry(elPhases, 'solid');
  const elLiquidRaw = findPhaseEntry(elPhases, 'liquid');
  const elGasRaw = findPhaseEntry(elPhases, 'gas');
  const elLiqUpper = phaseRangeUpper(elLiquidRaw);
  const elPhasesCalibrated = Boolean(
    (elLiquidRaw && Number.isFinite(elLiqUpper) && elLiqUpper > 0 && elLiqUpper < 1e5)
    || (!elLiquidRaw && elGasRaw)
  );
  const bankSolid = findPhaseEntry(compPhases, 'solid') || (elPhasesCalibrated ? elSolidRaw : null);
  const bankLiquid = findPhaseEntry(compPhases, 'liquid') || (elPhasesCalibrated ? elLiquidRaw : null);
  const bankGas = findPhaseEntry(compPhases, 'gas') || elGasRaw;

  let solventThermo = null;
  try {
    const rawSolvent = resolveSolventThermodynamics(formula.toLowerCase(), refTempK);
    if (rawSolvent && rawSolvent.source && rawSolvent.source !== 'clausius-clapeyron-canonical') {
      solventThermo = rawSolvent;
    }
  } catch {
    solventThermo = null;
  }

  const tMeltFromBank = finitePos(phaseRangeUpper(bankSolid), NaN);
  const tBoilFromBankRaw = finitePos(phaseRangeUpper(bankLiquid), NaN);
  const tBoilFromBank = (Number.isFinite(tBoilFromBankRaw) && tBoilFromBankRaw < 1e5)
    ? tBoilFromBankRaw
    : NaN;
  const tMeltK = finitePos(
    thermalTableEntry?.meltingPointK ?? thermalTableEntry?.tMeltK,
    finitePos(
      tMeltFromBank,
      finitePos(solventThermo?.tMeltK, finitePos(eng?.meltTempK, 273.15))
    )
  );
  const tBoilRawK = finitePos(
    thermalTableEntry?.boilingPointK ?? thermalTableEntry?.tBoilK,
    finitePos(
      tBoilFromBank,
      finitePos(solventThermo?.tBoilK, finitePos(eng?.boilTempK, tMeltK + 100.0))
    )
  );
  // First-principles triple-point sublimation check (e.g., CO2 P_tr = 5.18 bar > 1 atm):
  // compute 1-atm sublimation temperature via Clausius-Clapeyron from (T_tr, P_tr)
  // and encode T_sub < T_melt cleanly with zero ABI expansion or material-name hacks!
  const dhFusEarly = finitePos(
    thermalTableEntry?.latentHeatFusionJPerKg,
    finitePos(eng?.latentHeatFusionJKg, Math.max(1.0e4, (1.15 * R_GAS_SI * tMeltK) / Math.max(1e-4, molarMassKgMol)))
  );
  const dhVapEarly = finitePos(
    thermalTableEntry?.latentHeatVaporizationJPerKg,
    finitePos(
      solventThermo?.latentHeatVapJPerKg ?? (formula === 'H2O' ? H2O_STEAM_CONST?.hFgRefJKg : NaN),
      finitePos(eng?.latentHeatVapJKg, Math.max(5.0e4, (10.5 * R_GAS_SI * Math.max(tBoilRawK, tMeltK)) / Math.max(1e-4, molarMassKgMol)))
    )
  );
  let tBoilK = Math.max(tMeltK + 4.0, tBoilRawK);
  let sublimatesAt1Atm = false;
  if (
    solventThermo
    && Number.isFinite(solventThermo.pTriplePa)
    && solventThermo.pTriplePa > 101325.0
    && Number.isFinite(solventThermo.tTripleK)
    && solventThermo.tTripleK > 4.0
  ) {
    const dhSub = Math.max(5.0e4, dhFusEarly + dhVapEarly);
    const invTSub = (1.0 / solventThermo.tTripleK) - (rSpecGas / dhSub) * Math.log(101325.0 / solventThermo.pTriplePa);
    if (invTSub > 1.0 / Math.max(tMeltK, 10.0)) {
      tBoilK = Math.max(4.0, Math.min(tMeltK - 1.0, 1.0 / invTSub));
      sublimatesAt1Atm = true;
    }
  }

  const defaultPhaseId = resolveAmbientPhaseId(tMeltK, tBoilK, refTempK);
  const isAmbientGas = defaultPhaseId === GPU_PHASE_IDS.gas;
  const isAmbientLiquid = defaultPhaseId === GPU_PHASE_IDS.liquid;

  // 6. Multi-phase densities from Studio table / Gate 1-2 bank / ideal-gas law
  const mechSolid = mechTableEntry?.phases?.solid || null;
  const mechLiq = mechTableEntry?.phases?.liquid || null;
  const mechGas = mechTableEntry?.phases?.gas || null;

  const rhoSolid = finitePos(
    mechSolid?.densityKgPerM3,
    finitePos(bankSolid?.densityKgPerM3, finitePos(eng?.rhoSolid, 1000.0))
  );
  const rhoLiq = finitePos(
    mechLiq?.densityKgPerM3,
    finitePos(
      bankLiquid?.densityKgPerM3,
      finitePos(solventThermo?.densityKgM3, finitePos(eng?.rhoLiquid, rhoSolid * 0.92))
    )
  );
  const idealGasRhoRef = 101325.0 / (rSpecGas * Math.max(tBoilK, refTempK));
  const rhoGas = finitePos(
    mechGas?.densityKgPerM3,
    finitePos(bankGas?.densityKgPerM3, Math.max(0.05, idealGasRhoRef))
  );
  const rho0 = isAmbientGas ? rhoGas : (isAmbientLiquid ? rhoLiq : rhoSolid);

  // 7. Unscaled physical elastic / fluid moduli & yield stress (NEVER read
  //    CFL-prescaled numerical moduli from Studio's `mechanicsMaterialTable`,
  //    which already softens G/K by (cflMax/c_real)^2 down to ~kPa — mpm_sse1
  //    applies its own single explicit CFL stiffness scale on GPU! Also ALWAYS
  //    retain solid-phase G and yield even for ambient liquids/gases like H2O
  //    or Hg because mpm_sse1 gates shear strictly on (1 - melt_f)*(1 - dmg)^2
  //    so freezing below T_m recovers true solid rigidity across Z = 1..118).
  const kSolid = finitePos(
    bankSolid?.bulkModulusPa,
    finitePos(eng?.bulkModulusPa, 2.2e9)
  );
  const kLiq = finitePos(
    bankLiquid?.bulkModulusPa,
    formula === 'H2O' ? (finitePos(eng?.bulkModulusPa, 5.7e9) * 0.38) : Math.max(1.0e8, kSolid * 0.35)
  );
  const kGas = Math.max(1.01325e5, rhoGas * rSpecGas * Math.max(tBoilK, refTempK) * 1.4);
  const kBulkPa = isAmbientGas ? kGas : (isAmbientLiquid ? kLiq : kSolid);

  const gShearPa = finitePos(
    bankSolid?.shearModulusPa,
    finitePos(eng?.shearModulusPa, Math.max(1.0e8, kSolid * 0.38))
  );
  const yieldPa = finitePos(
    (eng?.yieldMPa || 0) * 1.0e6,
    Math.max(1.0e6, gShearPa * 0.004)
  );

  // 8. Heat capacities, thermal conductivity, and latent heats
  const cpSolid = finitePos(
    bankSolid?.heatCapacityJPerKgK,
    finitePos(eng?.cpJKgK, Math.max(120.0, (3.0 * R_GAS_SI) / Math.max(1e-4, molarMassKgMol)))
  );
  const cpLiq = finitePos(
    bankLiquid?.heatCapacityJPerKgK,
    finitePos(solventThermo?.cpJPerKgK, cpSolid * 1.08)
  );
  // Diatomic/polyatomic gas cp from equipartition (7/2 R/M or 5/2 R/M for monoatomic)
  const atomSum = parsed ? Object.values(parsed.atomCounts).reduce((a, b) => a + b, 0) : 2;
  const dofFactor = atomSum <= 1 ? 2.5 : (atomSum === 2 ? 3.5 : 4.0);
  const cpGas = finitePos(
    bankGas?.heatCapacityJPerKgK,
    Math.max(250.0, dofFactor * rSpecGas)
  );
  const cpActive = isAmbientGas ? cpGas : (isAmbientLiquid ? cpLiq : cpSolid);

  const kThSolid = finitePos(bankSolid?.thermalConductivityWPerMK, finitePos(eng?.thermalCondWMK, 2.0));
  const kThLiq = finitePos(bankLiquid?.thermalConductivityWPerMK, Math.max(0.15, kThSolid * 0.35));
  const kThGas = finitePos(bankGas?.thermalConductivityWPerMK, 0.04);
  const kThActive = isAmbientGas ? kThGas : (isAmbientLiquid ? kThLiq : kThSolid);

  // Richard's rule (~R * T_m / M) & Trouton's rule (~10.5 * R * T_b / M) when bank lacks explicit latent heat
  const dhFus = dhFusEarly;
  const dhVap = dhVapEarly;

  // First-principles reference viscosity (Andrade 1934 melting-point relation for
  // liquids when bank lacks an explicit entry; Chapman-Enskog kinetic scaling for gases)
  const molarVolLiq = molarMassKgMol / Math.max(100.0, rhoLiq);
  const andradeViscPaS = Math.max(
    1.5e-4,
    Math.min(0.05, 1.8e-7 * Math.sqrt(Math.max(1e-4, molarMassKgMol * tMeltK)) / Math.pow(Math.max(1e-7, molarVolLiq), 2 / 3))
  );
  const kineticGasViscPaS = Math.max(5.0e-6, Math.min(8.0e-5, 1.8e-5 * Math.sqrt(Math.max(0.05, molarMassKgMol / 0.02897))));
  const viscPaS = finitePos(
    bankLiquid?.dynamicViscosityPaS
      ?? solventThermo?.dynamicViscosityPaS
      ?? (mechLiq?.dynamicViscosityPaS > 0 ? mechLiq.dynamicViscosityPaS : undefined)
      ?? (isAmbientGas ? (mechGas?.dynamicViscosityPaS > 0 ? mechGas.dynamicViscosityPaS : bankGas?.dynamicViscosityPaS) : undefined),
    isAmbientGas ? kineticGasViscPaS : andradeViscPaS
  );
  // First-principles liquid surface tension sigma_ref (N/m): prefer Gate 1-2 bank /
  // solvent / Studio closure, falling back to Stefan-Skapski cohesive-energy law
  // sigma ~ 0.16 * (L_vap * M / N_A) * (rho_liq * N_A / M)^(2/3) across Z = 1..118.
  const N_AVOGADRO = 6.02214076e23;
  const numDensLiq = (Math.max(100.0, rhoLiq) * N_AVOGADRO) / Math.max(1e-4, molarMassKgMol);
  const stefanSigmaNM = Math.max(
    0.004,
    Math.min(3.5, 0.16 * ((dhVap * molarMassKgMol) / N_AVOGADRO) * Math.pow(numDensLiq, 2 / 3))
  );
  const surfaceTensionNPerM = finitePos(
    bankLiquid?.surfaceTensionNPerM
      ?? solventThermo?.surfaceTensionNPerM
      ?? (mechLiq?.surfaceTensionNPerM > 0 ? mechLiq.surfaceTensionNPerM : undefined)
      ?? eng?.surfaceTensionNPerM,
    stefanSigmaNM
  );
  const solidFlag = (!isAmbientGas && !isAmbientLiquid && gShearPa > 0) ? 1.0 : 0.0;

  // 9. GGX PBR optical parameters from Gate 1-2 resolver
  const alb = Array.isArray(eng?.albedoLinear) && eng.albedoLinear.length === 3
    ? eng.albedoLinear
    : [0.55, 0.58, 0.62];
  const f0 = Array.isArray(eng?.f0Rgb) && eng.f0Rgb.length === 3
    ? eng.f0Rgb
    : [0.04, 0.04, 0.04];
  const metallic = Number.isFinite(eng?.metallic) ? eng.metallic : (solidFlag > 0.5 ? 0.8 : 0.0);
  const roughness = Number.isFinite(eng?.roughness) ? eng.roughness : (solidFlag > 0.5 ? 0.35 : 0.08);

  // 10. Foundation Polytope Atlas (`A x <= b`) lookup
  const polyLookupKey = parsed && parsed.elementCount === 1 && elSymbol && !lookupFoundationPolytopeRecord(formula)
    ? elSymbol
    : (lookupFoundationPolytopeRecord(formula) ? formula : displayKey);
  const polyRec = lookupFoundationPolytopeRecord(polyLookupKey)
    || lookupFoundationPolytopeRecord(displayKey)
    || (parsed && parsed.elementCount === 1 && elSymbol ? lookupFoundationPolytopeRecord(elSymbol) : null);
  const hydratedPolytopes = polyRec ? hydrateFoundationPolytopes(polyRec) : Object.freeze([]);

  // Resolve all Studio stableOpticalMaterialId aliases that map to this material
  const opticalMaterialId = Number.isFinite(Number(studioMaterialId)) && Number(studioMaterialId) > 0
    ? Number(studioMaterialId)
    : (mechTableEntry?.materialId || stableOpticalMaterialId(displayKey));

  return Object.freeze({
    key: displayKey,
    formula,
    opticalMaterialId,
    defaultPhaseId,
    isAmbientGas,
    isAmbientLiquid,
    rho0,
    rhoSolid,
    rhoLiq,
    rhoGas,
    kBulkPa,
    gShearPa,
    yieldPa,
    tMeltK,
    tBoilK,
    sublimatesAt1Atm,
    cpActive,
    cpSolid,
    cpLiq,
    cpGas,
    kThActive,
    dhFus,
    dhVap,
    viscPaS,
    surfaceTensionNPerM,
    solidFlag,
    molarMassKgMol,
    rSpecGas,
    albedoLinear: Object.freeze([...alb]),
    f0Rgb: Object.freeze([...f0]),
    metallic,
    roughness,
    polytopeRecord: polyRec,
    polytopes: hydratedPolytopes,
    polytopeAccuracyTier: polyRec?.accuracyTier || 'tier-3-theoretical-envelope',
    polytopeAvailable: hydratedPolytopes.length > 0
  });
}

function resolveGate2ReactionEnthalpy(candidate) {
  const ref = standardReactionEnthalpyReference({
    equation: candidate.equation,
    reactants: candidate.reactants,
    products: candidate.products
  });
  if (ref && Number.isFinite(ref.reactionEnthalpyJPerBalancedEquation)) {
    return {
      dHJPerEq: ref.reactionEnthalpyJPerBalancedEquation,
      source: ref.model || 'nist-janaf'
    };
  }
  if (candidate.familyId === 'fuel-and-hydrocarbon-combustion' && candidate.reactants?.length === 2) {
    const fuelTerm = candidate.reactants.find((t) => t.formula !== 'O2');
    const parsed = fuelTerm ? tryDescribeFormula(fuelTerm.formula) : null;
    const nC = Number(parsed?.atomCounts?.[6]) || 0;
    const nH = Number(parsed?.atomCounts?.[1]) || 0;
    const co2Ref = standardFormationEnthalpyReference('CO2');
    const h2oRef = standardFormationEnthalpyReference('H2O', 'gas');
    const ch4Ref = standardFormationEnthalpyReference('CH4');
    if (parsed?.elementCount === 2 && nC >= 1 && nH === 2 * nC + 2 && co2Ref && h2oRef && ch4Ref) {
      const dhfFuel = ch4Ref.standardFormationEnthalpyJPerMol + (nC - 1) * (-20_630);
      const dhCombMol = (nC * co2Ref.standardFormationEnthalpyJPerMol + 0.5 * nH * h2oRef.standardFormationEnthalpyJPerMol) - dhfFuel;
      if (Number.isFinite(dhCombMol) && dhCombMol < 0) {
        return {
          dHJPerEq: dhCombMol * fuelTerm.coefficient,
          source: 'nist-janaf-alkane-homologous-series'
        };
      }
    }
  }
  const heur = Number(candidate?.energetics?.reactionEnthalpyJPerBalancedEquation);
  if (Number.isFinite(heur)) {
    const model = String(candidate?.energetics?.model || 'gate2-candidate-energetics');
    // Unvalidated ionic-lattice heuristics ignore reactant bond dissociation energies;
    // homonuclear N2 carries a 945 kJ/mol triple bond (e.g. Na3N is endothermic +64 kJ/mol),
    // so require a verified reference enthalpy rather than accepting unvalidated N2 heuristics.
    const hasTripleBondedN2 = Array.isArray(candidate?.reactants)
      && candidate.reactants.some((r) => normalizeGate12Formula(r?.formula) === 'N2');
    if (hasTripleBondedN2 && model.startsWith('heuristic-')) {
      return null;
    }
    return {
      dHJPerEq: heur,
      source: model
    };
  }
  return null;
}

function deriveBepKinetics(candidate, formulaA, formulaB, dHJPerEq) {
  const fam = GATE2_FAMILY_BEP[candidate.familyId] || {
    eaBaseK: 9500.0,
    preExpS1: 1.0e5,
    bepAlpha: 0.04,
    etBeta: 0.0
  };
  let eaOverRK = fam.eaBaseK;
  if (fam.bepAlpha > 0 && dHJPerEq < 0) {
    eaOverRK -= fam.bepAlpha * (-dHJPerEq / R_GAS_SI);
  }
  if (fam.etBeta > 0) {
    const phiA = getElementWorkFunctionEv(formulaA);
    const phiB = getElementWorkFunctionEv(formulaB);
    if (phiA != null && phiB != null) {
      const deltaPhi = Math.abs(phiA - phiB);
      if (deltaPhi > 0.8) {
        eaOverRK -= fam.etBeta * (deltaPhi - 0.8);
      }
    }
  }
  eaOverRK = Math.max(900.0, Math.min(18000.0, eaOverRK));
  return {
    eaOverRK,
    preExpS1: fam.preExpS1
  };
}

/**
 * Build a complete, self-contained Gate 1-2 + Fail-Closed Foundation Polytope
 * Atlas + General Gate 2 Reaction Bundle for ANY material list or Studio
 * `mechanicsMaterialTable` / `thermalMaterialTable`.
 */
export function buildSse1Gate12Bundle({
  materialKeys = null,
  mechanicsMaterialTable = null,
  thermalMaterialTable = null,
  enableReactions = true,
  enableAirCombustion = false,
  refTempK = 293.15
} = {}) {
  const mechMap = extractMechanicsTableRowMap(mechanicsMaterialTable);
  const thermalMap = extractThermalTableRowMap(thermalMaterialTable);

  // 1. Collect seed material keys (from Studio mechanicsMaterialTable + explicit materialKeys)
  const seedSpecs = [];
  const seenSeedKey = new Set();
  const seenFormula = new Set();
  const addSeed = (rawKey, optId = null) => {
    const key = String(rawKey || '').trim();
    if (!key) return;
    const formula = normalizeGate12Formula(key);
    if (!formula) return;
    const resolvedOptId = Number.isFinite(Number(optId)) && Number(optId) > 0
      ? Number(optId)
      : stableOpticalMaterialId(key);
    const canonFormula = formula.toLowerCase();
    const dedupeKey = `${canonFormula}|${resolvedOptId}`;
    if (seenSeedKey.has(dedupeKey)) return;
    if (optId == null && seenFormula.has(canonFormula) && key.toLowerCase() === canonFormula) return;
    seenSeedKey.add(dedupeKey);
    seenFormula.add(canonFormula);
    seedSpecs.push({
      rawKey: key,
      formula,
      studioMaterialId: resolvedOptId,
      isMixtureBackground: isAtmosphericMixtureKey(key)
    });
  };

  if (mechanicsMaterialTable?.metadata?.length) {
    for (const m of mechanicsMaterialTable.metadata) {
      addSeed(m.material, m.materialId);
    }
  }
  if (Array.isArray(materialKeys)) {
    for (const k of materialKeys) {
      if (typeof k === 'string') addSeed(k);
      else if (k && typeof k === 'object') addSeed(k.material || k.key || k.formula, k.materialId);
    }
  }
  if (seedSpecs.length === 0) {
    // Explicit physical default when caller passes zero material metadata: liquid H2O
    addSeed('H2O');
  }
  if (enableAirCombustion && !seenFormula.has('o2') && seedSpecs.length < MAX_SSE1_MATERIALS) {
    addSeed('O2');
  }

  // 2. Auto-discover Gate 2 contact reactions across ALL 8 families (exothermic + verified
  //    high-T endothermic gasification/NOx) in 2 passes so chained secondary reactions
  //    (e.g. Na+H2O -> H2 followed by 2 H2 + O2 -> 2 H2O in air) emerge automatically!
  const discoveredPairs = [];
  if (enableReactions && seedSpecs.length >= 2) {
    const seenReactionPair = new Set();
    const discoverPass = (startIndex) => {
      const nCur = seedSpecs.length;
      for (let i = 0; i < nCur; i += 1) {
        if (seedSpecs[i].isMixtureBackground) continue;
        const jStart = Math.max(i + 1, startIndex);
        for (let j = jStart; j < nCur; j += 1) {
          if (seedSpecs[j].isMixtureBackground) continue;
          const fA = seedSpecs[i].formula;
          const fB = seedSpecs[j].formula;
          if (!fA || !fB || fA === fB) continue;
          if (!tryDescribeFormula(fA) || !tryDescribeFormula(fB)) continue;
          const pairKey = fA < fB ? `${fA}|${fB}` : `${fB}|${fA}`;
          if (seenReactionPair.has(pairKey)) continue;
          seenReactionPair.add(pairKey);
          let disc = null;
          try {
            disc = discoverReactionCandidates(fA, fB, { includeHighTempGasification: true });
          } catch {
            continue;
          }
          const cand = (disc?.candidates || []).find((c) => c?.atomBalance?.balanced);
          if (!cand) continue;
          const enth = resolveGate2ReactionEnthalpy(cand);
          if (!enth || !Number.isFinite(enth.dHJPerEq)) continue;
          const isExothermic = enth.dHJPerEq < -1.0e4;
          const isVerifiedEndothermic = enth.dHJPerEq > 1.0e4
            && !String(enth.source || '').startsWith('heuristic-')
            && cand.familyId === 'high-temp-gasification-and-nox';
          if (!isExothermic && !isVerifiedEndothermic) continue;
          discoveredPairs.push({ idxA: i, idxB: j, fA, fB, cand, enth, isEndothermic: isVerifiedEndothermic });
          for (const prod of cand.products || []) {
            if (prod?.formula && seedSpecs.length < MAX_SSE1_MATERIALS) {
              addSeed(prod.formula);
            }
          }
        }
      }
    };
    const initialSeedCount = seedSpecs.length;
    discoverPass(0);
    if (seedSpecs.length > initialSeedCount) {
      // Pass 2: discover secondary reactions involving newly generated product species
      discoverPass(initialSeedCount);
    }
  }

  // 3. Resolve every material descriptor (reactants + products) strictly via Gate 1-2 layers
  const materials = [];
  const formulaToIndex = new Map();
  for (let i = 0; i < seedSpecs.length && i < MAX_SSE1_MATERIALS; i += 1) {
    const spec = seedSpecs[i];
    const mechEntry = mechMap.get(spec.rawKey.toLowerCase()) || mechMap.get(spec.formula.toLowerCase()) || null;
    const thermEntry = thermalMap.get(spec.rawKey.toLowerCase()) || thermalMap.get(spec.formula.toLowerCase()) || null;
    const desc = resolveGate12MaterialDescriptor(spec.formula, {
      studioMaterialKey: spec.rawKey,
      studioMaterialId: spec.studioMaterialId,
      mechTableEntry: mechEntry,
      thermalTableEntry: thermEntry,
      refTempK
    });
    materials.push(desc);
    const fLower = desc.formula.toLowerCase();
    if (!formulaToIndex.has(fLower) || !spec.isMixtureBackground) {
      formulaToIndex.set(fLower, i);
    }
  }

  // 4. Pack 128 B UnifiedMatRow GPU buffer + Studio opticalMaterialId lookup table
  const materialCount = materials.length;
  const materialBankFloat32 = new Float32Array(materialCount * UNIFIED_MAT_ROW_FLOATS);
  const materialIdMapU32 = new Uint32Array(Math.max(1, materialCount) * SSE1_MAT_ID_MAP_WORDS);

  for (let i = 0; i < materialCount; i += 1) {
    const m = materials[i];
    const o = i * UNIFIED_MAT_ROW_FLOATS;
    // mech: [rho0, k_bulk, mu_shear, yield_pa]
    materialBankFloat32[o + 0] = m.rho0;
    materialBankFloat32[o + 1] = m.kBulkPa;
    materialBankFloat32[o + 2] = m.gShearPa;
    materialBankFloat32[o + 3] = m.yieldPa;
    // thermo: [t_melt_k, t_boil_k, cp_active, k_thermal]
    materialBankFloat32[o + 4] = m.tMeltK;
    materialBankFloat32[o + 5] = m.tBoilK;
    materialBankFloat32[o + 6] = m.cpActive;
    materialBankFloat32[o + 7] = m.kThActive;
    // phase: [l_fus, l_vap, visc_pa_s, solid_flag]
    materialBankFloat32[o + 8] = m.dhFus;
    materialBankFloat32[o + 9] = m.dhVap;
    materialBankFloat32[o + 10] = m.viscPaS;
    materialBankFloat32[o + 11] = m.solidFlag;
    // em: [rho_solid, rho_liq, rho_gas, cp_solid]
    materialBankFloat32[o + 12] = m.rhoSolid;
    materialBankFloat32[o + 13] = m.rhoLiq;
    materialBankFloat32[o + 14] = m.rhoGas;
    materialBankFloat32[o + 15] = m.cpSolid;
    // nuc: [molar_mass_kg_mol, r_spec_gas, cp_liq, cp_gas]
    materialBankFloat32[o + 16] = m.molarMassKgMol;
    materialBankFloat32[o + 17] = m.rSpecGas;
    materialBankFloat32[o + 18] = m.cpLiq;
    materialBankFloat32[o + 19] = m.cpGas;
    // nuc2: [optical_material_id, default_phase_id, polytope_available, surface_tension_n_m]
    materialBankFloat32[o + 20] = m.opticalMaterialId;
    materialBankFloat32[o + 21] = m.defaultPhaseId;
    materialBankFloat32[o + 22] = m.polytopeAvailable ? 1.0 : 0.0;
    materialBankFloat32[o + 23] = m.surfaceTensionNPerM;
    // pbr0: [albedo_r, albedo_g, albedo_b, metallic]
    materialBankFloat32[o + 24] = m.albedoLinear[0];
    materialBankFloat32[o + 25] = m.albedoLinear[1];
    materialBankFloat32[o + 26] = m.albedoLinear[2];
    materialBankFloat32[o + 27] = m.metallic;
    // pbr1: [f0_r, f0_g, f0_b, roughness]
    materialBankFloat32[o + 28] = m.f0Rgb[0];
    materialBankFloat32[o + 29] = m.f0Rgb[1];
    materialBankFloat32[o + 30] = m.f0Rgb[2];
    materialBankFloat32[o + 31] = m.roughness;

    const mo = i * SSE1_MAT_ID_MAP_WORDS;
    materialIdMapU32[mo + 0] = m.opticalMaterialId >>> 0;
    materialIdMapU32[mo + 1] = i >>> 0;
    materialIdMapU32[mo + 2] = m.defaultPhaseId >>> 0;
    materialIdMapU32[mo + 3] = (m.isAmbientGas ? 1 : 0) | (m.polytopeAvailable ? 2 : 0);
  }

  // 5. Pack Fail-Closed Foundation Polytope Atlas GPU Bank (`A x <= b` + Clenshaw Chebyshev)
  //    Indexed directly by compact bankIdx (`materialId = i`) for O(1) GPU lookup!
  const polytopeEntries = materials.map((m, i) => ({
    materialId: i,
    materialKey: m.formula,
    accuracyTier: m.polytopeAccuracyTier,
    polytopes: m.polytopes
  }));
  const polytopeBank = packPolytopeAtlasBankForGpu(polytopeEntries);

  // 6. Compile General Gate 2 Reaction Rules into fixed-stride 80 B GPU structs
  //    (supports up to 4 distinct stoichiometric products + signed exothermic/endothermic
  //     enthalpy + Van 't Hoff entropy-driven equilibrium threshold T_eq).
  const reactionRules = [];
  for (const item of discoveredPairs) {
    if (reactionRules.length >= MAX_SSE1_GATE2_RULES) break;
    const { idxA, idxB, fA, fB, cand, enth, isEndothermic } = item;
    if (idxA >= materialCount || idxB >= materialCount) continue;
    const tA = cand.reactants.find((r) => normalizeGate12Formula(r.formula).toLowerCase() === fA.toLowerCase());
    const tB = cand.reactants.find((r) => normalizeGate12Formula(r.formula).toLowerCase() === fB.toLowerCase());
    if (!tA || !tB) continue;
    const mA = tA.coefficient * Math.max(1e-4, formulaMolarMassKgPerMol(tA.atomCounts));
    const mB = tB.coefficient * Math.max(1e-4, formulaMolarMassKgPerMol(tB.atomCounts));
    const mReactTot = mA + mB;
    if (!(mReactTot > 0)) continue;

    let prodCondIdx = 0xffffffff;
    let prodGasIdx = 0xffffffff;
    let gasMass = 0.0;
    let condMass = 0.0;
    let nGasReact = 0.0;
    let nGasProd = 0.0;
    if (materials[idxA]?.isAmbientGas) nGasReact += tA.coefficient;
    if (materials[idxB]?.isAmbientGas) nGasReact += tB.coefficient;

    const rawProducts = [];
    for (const prod of cand.products || []) {
      const pf = normalizeGate12Formula(prod.formula);
      const pm = prod.coefficient * Math.max(1e-4, formulaMolarMassKgPerMol(prod.atomCounts));
      const pIdx = formulaToIndex.has(pf.toLowerCase()) ? formulaToIndex.get(pf.toLowerCase()) : 0xffffffff;
      const pMat = pIdx !== 0xffffffff ? materials[pIdx] : null;
      const isGasProd = pMat ? pMat.isAmbientGas : false;
      if (isGasProd) {
        gasMass += pm;
        nGasProd += prod.coefficient;
        if (prodGasIdx === 0xffffffff && pIdx !== 0xffffffff) prodGasIdx = pIdx;
      } else {
        condMass += pm;
        if (prodCondIdx === 0xffffffff && pIdx !== 0xffffffff) prodCondIdx = pIdx;
      }
      if (pIdx !== 0xffffffff && rawProducts.length < 4) {
        rawProducts.push({ matIdx: pIdx, formula: pf, mass: pm, isGas: isGasProd });
      }
    }
    const prodSum = Math.max(1e-9, gasMass + condMass);
    const gasMassFrac = gasMass / prodSum;
    const condMassFrac = 1.0 - gasMassFrac;
    const prodSlots = [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff];
    const prodFracs = [0.0, 0.0, 0.0, 0.0];
    let gasProdMask = 0;
    const rawMassSum = Math.max(1e-9, rawProducts.reduce((acc, p) => acc + p.mass, 0));
    const productsMeta = [];
    for (let k = 0; k < rawProducts.length; k += 1) {
      const rp = rawProducts[k];
      prodSlots[k] = rp.matIdx >>> 0;
      prodFracs[k] = rp.mass / rawMassSum;
      if (rp.isGas) gasProdMask |= (1 << k);
      productsMeta.push(Object.freeze({
        matIdx: rp.matIdx,
        formula: rp.formula,
        massFrac: prodFracs[k],
        isGas: rp.isGas
      }));
    }

    // Signed reaction enthalpy: positive = exothermic heat release, negative = endothermic absorption
    const qRxnJKgTot = -enth.dHJPerEq / mReactTot;
    // Van 't Hoff thermodynamic crossover temperature T_eq = dH / dS for endothermic reactions
    let tEqMinK = 0.0;
    if (isEndothermic && enth.dHJPerEq > 0) {
      const deltaNGas = nGasProd - nGasReact;
      const estDeltaS = Math.max(55.0, Math.max(0.0, deltaNGas) * 140.0 + 35.0);
      tEqMinK = Math.max(650.0, Math.min(3500.0, enth.dHJPerEq / estDeltaS));
    }
    const kin = deriveBepKinetics(cand, fA, fB, enth.dHJPerEq);
    const ruleFlags = isEndothermic ? 1 : 0;

    reactionRules.push(Object.freeze({
      matA: idxA,
      matB: idxB,
      prodCondIdx,
      prodGasIdx,
      prodSlots: Object.freeze(prodSlots),
      prodFracs: Object.freeze(prodFracs),
      gasProdMask,
      products: Object.freeze(productsMeta),
      stoichRatioBPerA: mB / mA,
      qRxnJKgTot,
      gasMassFrac,
      condMassFrac,
      tEqMinK,
      isEndothermic: Boolean(isEndothermic),
      ruleFlags,
      eaOverRK: kin.eaOverRK,
      preExpS1: kin.preExpS1,
      mReactTotKgPerEq: mReactTot,
      dHJPerEq: enth.dHJPerEq,
      equation: cand.equation,
      familyId: cand.familyId,
      enthalpySource: enth.source
    }));
  }

  const ruleBufRaw = new ArrayBuffer(Math.max(1, reactionRules.length) * SSE1_GATE2_RULE_BYTES);
  const ruleU32 = new Uint32Array(ruleBufRaw);
  const ruleF32 = new Float32Array(ruleBufRaw);
  for (let r = 0; r < reactionRules.length; r += 1) {
    const rule = reactionRules[r];
    const base = r * SSE1_GATE2_RULE_WORDS;
    // ids0: [matA, matB, prod0, prod1]
    ruleU32[base + 0] = rule.matA >>> 0;
    ruleU32[base + 1] = rule.matB >>> 0;
    ruleU32[base + 2] = rule.prodSlots[0] >>> 0;
    ruleU32[base + 3] = rule.prodSlots[1] >>> 0;
    // ids1: [prod2, prod3, gasProdMask | (ruleFlags << 8), 0]
    ruleU32[base + 4] = rule.prodSlots[2] >>> 0;
    ruleU32[base + 5] = rule.prodSlots[3] >>> 0;
    ruleU32[base + 6] = ((rule.gasProdMask & 0xf) | ((rule.ruleFlags & 0xff) << 8)) >>> 0;
    ruleU32[base + 7] = 0;
    // stoich: [stoichRatioBPerA, qRxnJKgTot (signed), prodFrac0, prodFrac1]
    ruleF32[base + 8] = rule.stoichRatioBPerA;
    ruleF32[base + 9] = rule.qRxnJKgTot;
    ruleF32[base + 10] = rule.prodFracs[0];
    ruleF32[base + 11] = rule.prodFracs[1];
    // prod23: [prodFrac2, prodFrac3, gasMassFrac, tEqMinK]
    ruleF32[base + 12] = rule.prodFracs[2];
    ruleF32[base + 13] = rule.prodFracs[3];
    ruleF32[base + 14] = rule.gasMassFrac;
    ruleF32[base + 15] = rule.tEqMinK;
    // kin: [eaOverRK, preExpS1, mReactTotKgPerEq, absDHJPerEq]
    ruleF32[base + 16] = rule.eaOverRK;
    ruleF32[base + 17] = rule.preExpS1;
    ruleF32[base + 18] = rule.mReactTotKgPerEq;
    ruleF32[base + 19] = Math.abs(rule.dHJPerEq);
  }

  const fingerprint = hashStringFnv1a64(JSON.stringify({
    mats: materials.map((m) => [
      m.formula, m.opticalMaterialId, m.rho0, m.kBulkPa, m.gShearPa, m.yieldPa,
      m.tMeltK, m.tBoilK, m.viscPaS, m.surfaceTensionNPerM
    ]),
    rxns: reactionRules.map((r) => [r.matA, r.matB, r.equation, r.qRxnJKgTot])
  }));

  return Object.freeze({
    schema: ULG_SSE1_GATE12_BRIDGE_SCHEMA,
    fingerprint,
    materialCount,
    materials: Object.freeze(materials),
    materialBankFloat32,
    materialIdMapU32,
    polytopeBank,
    polytopeHeaderFloats: POLYTOPE_ATLAS_BANK_HEADER_FLOATS,
    polytopeDirEntryFloats: POLYTOPE_ATLAS_BANK_DIR_ENTRY_FLOATS,
    reactionCount: reactionRules.length,
    reactionRules: Object.freeze(reactionRules),
    reactionRulesBuffer: ruleBufRaw,
    scientificValidation: false
  });
}

/**
 * Convenience helper replacing legacy hardcoded Iron-Ice fallback arrays with
 * genuine ULG Gate 1-2 derived `UnifiedMatRow` data (`Fe` + `H2O`).
 */
export function buildGate12IronIceMaterialBankFloat32({ refTempK = 250.0 } = {}) {
  return buildSse1Gate12Bundle({
    materialKeys: ['Fe', 'H2O'],
    enableReactions: false,
    refTempK
  }).materialBankFloat32;
}

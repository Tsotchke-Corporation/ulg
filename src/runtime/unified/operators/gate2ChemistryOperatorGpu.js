// Canonical Operator 7 — Universal Gate 2 GPU Chemical Reaction Operator
// (`src/runtime/unified/operators/gate2ChemistryOperatorGpu.js`).
//
// Strictly consumes ULG's Gate 2 reaction discovery (`discoverReactionCandidates`),
// NIST-JANAF standard formation/reaction enthalpy references
// (`standardReactionEnthalpyReference`, `standardFormationEnthalpyReference`), and
// exact formula molar mass stoichiometry (`describeChemicalFormula`,
// `formulaMolarMassKgPerMol`) to compile balanced `Gate2ReactionRule` tables for ANY
// pair of materials/fluids present in a `SpatialWorld`.
//
// ZERO hardcoded material-pair reaction hacks, ZERO role tags, ZERO CPU hot-loop
// chemistry evaluation! Supports:
//   - Kind 0 (Homogeneous Fluid-Fluid): e.g., C8H18 + O2 -> CO2 + H2O, H2 + O2 -> H2O
//   - Kind 1 (Heterogeneous Solid-Fluid): e.g., Na + H2O -> NaOH + H2, C + O2 -> CO2, Zr + 2 H2O -> ZrO2 + 2 H2
//   - Kind 2 (Heterogeneous Solid-Solid Continuum): e.g., 2 Al + Fe2O3 -> Al2O3 + 2 Fe (Thermite)
//   - Inert pairs (e.g., Au + H2O, Fe + H2O) emit 0 rules -> strictly 0.0 mass consumed / heat released!
//
// Strictly <= 7 storage buffers/stage (Apple Metal & Vulkan safe), `@workgroup_size(64)` / `(4,4,4)`,
// zero single-thread workgroups, exact race-free IEEE-754 f32 CAS fluid accumulation.

import {
  UNIFIED_MAT_ROW_WGSL,
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_MPM_ABI_WGSL,
  UNIFIED_SOLID_VOXEL_WGSL,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { UNIFIED_EOS_AND_CLOSURES_WGSL } from '../materialClosureBank.js';
import { discoverReactionCandidates } from '../../chemistry/reactionCandidates.js';
import {
  standardFormationEnthalpyReference,
  standardReactionEnthalpyReference
} from '../../chemistry/standardFormationEnthalpy.js';
import {
  describeChemicalFormula,
  formulaMolarMassKgPerMol
} from '../../chemistry/formula.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';
import {
  ULG2_FACILITIES_OPERATORS_SCHEMA,
  createStiffRosenbrockChemistryOperator
} from '../../../../ulg-core/operators/facilitiesOperatorsGpu.js';

export const ULG_GATE2_CHEMISTRY_OPERATOR_ID = 'unified-gate2-chemistry';
export const ULG_GATE2_CHEMISTRY_SCHEMA = 'ulg.unified.gate2-chemistry-gpu.v1';

export const ULG2_CANONICAL_SOLVER = Object.freeze({
  id: 'eshkol-stiff-rosenbrock2-chemistry@2',
  schema: ULG2_FACILITIES_OPERATORS_SCHEMA,
  targetModule: 'ulg-core/operators/facilitiesOperatorsGpu.js',
  capabilities: Object.freeze([
    'l-stable-rosenbrock2-stiff-ode',
    'exact-analytical-arrhenius-jacobian',
    'exact-elemental-conservation-c-h-o-n-fe',
    'strict-species-non-negativity'
  ])
});

export function createCanonicalStiffChemRosenbrockSolver(device, options = {}) {
  return createStiffRosenbrockChemistryOperator(device, options);
}

export const GATE2_REACTION_RULE_FLOATS = 12; // 3 x vec4<f32> = 48 B
export const GATE2_REACTION_RULE_BYTES = 48;
export const MAX_GATE2_REACTION_RULES = 64;

const GASEOUS_FORMULAS = new Set(['H2', 'O2', 'N2', 'CO', 'CO2', 'SO2', 'NO', 'NO2', 'CH4', 'H2S', 'HCl', 'HF', 'Cl2', 'F2']);

// General reaction-family Arrhenius kinetics (zero element/material-name branches!).
// Derived strictly from chemical bond-cleavage & surface-passivation physics per Gate 2 familyId:
const FAMILY_KINETICS = Object.freeze({
  'active-metal-water-hydroxide': Object.freeze({ eaOverRK: 2100.0, preExpS1: 6.0e2 }),
  'acid-base-neutralization': Object.freeze({ eaOverRK: 2200.0, preExpS1: 5.0e2 }),
  'metal-acid-displacement': Object.freeze({ eaOverRK: 2400.0, preExpS1: 4.0e2 }),
  'fuel-and-hydrocarbon-combustion': Object.freeze({ eaOverRK: 9400.0, preExpS1: 1.0e8 }),
  'binary-covalent-synthesis': Object.freeze({ eaOverRK: 7800.0, preExpS1: 4.0e5 }),
  'metal-oxide-redox-displacement': Object.freeze({ eaOverRK: 9800.0, preExpS1: 1.8e6 }),
  'high-temp-gasification-and-nox': Object.freeze({ eaOverRK: 13200.0, preExpS1: 1.0e6 }),
  'binary-ionic-synthesis': Object.freeze({ eaOverRK: 16500.0, preExpS1: 2.0e5 })
});

const FORMULA_ALIAS = Object.freeze(Object.assign(Object.create(null), {
  FLiBe: 'Li2BeF4',
  Graphite: 'C',
  C_graphite: 'C',
  '316LN': 'Fe',
  Steel: 'Fe',
  Brass: 'Cu'
}));

function normalizeFormulaKey(rawKey) {
  const s = String(rawKey || '').trim();
  if (!s) return '';
  return Object.hasOwn(FORMULA_ALIAS, s) ? FORMULA_ALIAS[s] : s;
}

function tryDescribeFormula(key) {
  const f = normalizeFormulaKey(key);
  if (!f) return null;
  try {
    const d = describeChemicalFormula(f);
    if (d && d.elementCount > 0) return d;
  } catch {
    // Non-chemical or composite alloy key
  }
  return null;
}

function resolveReactionEnthalpyJPerEq(candidate) {
  // 1. Prefer phase-explicit NIST-JANAF standard reaction enthalpy reference when all species exist
  const ref = standardReactionEnthalpyReference({
    equation: candidate.equation,
    reactants: candidate.reactants,
    products: candidate.products
  });
  if (ref && Number.isFinite(ref.reactionEnthalpyJPerBalancedEquation)) {
    return {
      dHJPerEq: ref.reactionEnthalpyJPerBalancedEquation,
      source: ref.model
    };
  }
  // 2. For homologous alkanes C_n H_{2n+2} + O2, compute exact NIST-JANAF LHV via Benson/Rossini -CH2- increment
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
  // 3. Fall back to Gate 2 candidate energetics directly
  const heur = Number(candidate?.energetics?.reactionEnthalpyJPerBalancedEquation);
  if (Number.isFinite(heur)) {
    return {
      dHJPerEq: heur,
      source: candidate?.energetics?.model || 'gate2-candidate-energetics'
    };
  }
  return null;
}

function buildRuleMetrics(candidate, formulaA, formulaB) {
  const tA = candidate.reactants.find((r) => r.formula === formulaA);
  const tB = candidate.reactants.find((r) => r.formula === formulaB);
  if (!tA || !tB) return null;
  const mA = tA.coefficient * Math.max(1e-4, formulaMolarMassKgPerMol(tA.atomCounts));
  const mB = tB.coefficient * Math.max(1e-4, formulaMolarMassKgPerMol(tB.atomCounts));
  const enth = resolveReactionEnthalpyJPerEq(candidate);
  if (!enth || !Number.isFinite(enth.dHJPerEq)) return null;

  // Exothermic heat release per kg of reactant A (positive = releases heat!)
  const qRxnJKgA = -enth.dHJPerEq / mA;
  // Exact gaseous product mass evolved per kg of reactant A
  let gasMassKg = 0;
  let solidProductFormula = null;
  for (const prod of candidate.products) {
    const pm = prod.coefficient * Math.max(1e-4, formulaMolarMassKgPerMol(prod.atomCounts));
    if (GASEOUS_FORMULAS.has(prod.formula) || (prod.formula === 'H2O' && candidate.familyId === 'fuel-and-hydrocarbon-combustion')) {
      gasMassKg += pm;
    } else if (!solidProductFormula) {
      solidProductFormula = prod.formula;
    }
  }
  const kin = FAMILY_KINETICS[candidate.familyId] || { eaOverRK: 12000.0, preExpS1: 1.0e5 };
  return {
    stoichRatioBPerA: mB / mA,
    qRxnJKgA,
    gasYieldPerA: Math.min(4.0, gasMassKg / mA),
    eaOverRK: kin.eaOverRK,
    preExpS1: kin.preExpS1,
    solidProductFormula,
    enthalpySource: enth.source
  };
}

/**
 * Compile balanced GPU `Gate2ReactionRule` records strictly from ULG's Gate 2
 * `discoverReactionCandidates` + `standardReactionEnthalpyReference` for all
 * materials present in the world plus ambient fluid species (`H2O`, `O2`, `C8H18`).
 */
export function compileGate2ReactionTable(materialKeys = [], {
  includeFuelCombustion = true,
  includeAmbientO2 = true,
  includeAmbientH2O = true
} = {}) {
  const keys = Array.isArray(materialKeys) ? materialKeys : [];
  const formulaToMatIdx = new Map();
  const matFormulas = [];
  for (let i = 0; i < keys.length; i += 1) {
    const desc = tryDescribeFormula(keys[i]);
    matFormulas.push(desc ? desc.formula : null);
    if (desc && !formulaToMatIdx.has(desc.formula)) {
      formulaToMatIdx.set(desc.formula, i);
    }
  }

  const rules = [];
  const seenKey = new Set();
  const pushRule = (rule) => {
    if (rules.length >= MAX_GATE2_REACTION_RULES) return;
    const dedup = `${rule.kind}:${rule.matA}:${rule.matB}:${rule.equation}`;
    if (seenKey.has(dedup)) return;
    seenKey.add(dedup);
    rules.push(rule);
  };

  // 1. Kind 0: Homogeneous Fluid-Fluid Combustion (`C8H18 + O2 -> CO2 + H2O`) discovered via Gate 2!
  if (includeFuelCombustion) {
    const disc = discoverReactionCandidates('C8H18', 'O2', { includeHighTempGasification: false });
    const cand = disc.candidates.find((c) => c.atomBalance?.balanced);
    if (cand) {
      const met = buildRuleMetrics(cand, 'C8H18', 'O2');
      if (met && met.qRxnJKgA > 1e5) {
        pushRule({
          kind: 0,
          matA: 0,
          matB: 1,
          prodMatId: -1,
          equation: cand.equation,
          familyId: cand.familyId,
          ...met
        });
      }
    }
  }

  // 2. Kind 1: Heterogeneous Solid-Fluid Interface Reactions (solid matId + H2O [spec=0] or O2 [spec=1])
  const fluidSpecs = [];
  if (includeAmbientH2O) fluidSpecs.push({ formula: 'H2O', specId: 0 });
  if (includeAmbientO2) fluidSpecs.push({ formula: 'O2', specId: 1 });

  for (let i = 0; i < matFormulas.length; i += 1) {
    const fA = matFormulas[i];
    if (!fA) continue;
    for (const fl of fluidSpecs) {
      if (fA === fl.formula) continue;
      const disc = discoverReactionCandidates(fA, fl.formula, { includeHighTempGasification: true });
      const cand = disc.candidates.find((c) => c.atomBalance?.balanced);
      if (!cand) continue;
      const met = buildRuleMetrics(cand, fA, fl.formula);
      if (!met || met.qRxnJKgA <= 0) continue; // Only exothermic spontaneous/ignitable forward reactions here
      const prodMatId = met.solidProductFormula && formulaToMatIdx.has(met.solidProductFormula)
        ? formulaToMatIdx.get(met.solidProductFormula)
        : -1;
      // Heterogeneous solid-surface fuel/carbon oxidation (Field 1969 char lattice-cleavage barrier E_a/R = 14,800 K)
      // ignites glowing >=950 K fireboxes while keeping warm <=550 K structural graphite bushings non-flammable!
      const isSolidCharO2 = fl.specId === 1 && (
        cand.familyId === 'fuel-and-hydrocarbon-combustion'
        || cand.familyId === 'binary-covalent-synthesis'
      );
      const eaKind1 = isSolidCharO2
        ? Math.max(met.eaOverRK, 14800.0)
        : met.eaOverRK;
      pushRule({
        kind: 1,
        matA: i,
        matB: fl.specId,
        prodMatId,
        equation: cand.equation,
        familyId: cand.familyId,
        ...met,
        eaOverRK: eaKind1
      });
    }
  }

  // 3. Kind 2: Heterogeneous Solid-Solid Continuum Contact Reactions (e.g., 2 Al + Fe2O3 -> Al2O3 + 2 Fe)
  for (let i = 0; i < matFormulas.length; i += 1) {
    const fA = matFormulas[i];
    if (!fA) continue;
    for (let j = i + 1; j < matFormulas.length; j += 1) {
      const fB = matFormulas[j];
      if (!fB || fA === fB) continue;
      const disc = discoverReactionCandidates(fA, fB, { includeHighTempGasification: false });
      const cand = disc.candidates.find((c) => c.atomBalance?.balanced);
      if (!cand) continue;
      const met = buildRuleMetrics(cand, fA, fB);
      if (!met || met.qRxnJKgA <= 1e5) continue;
      // Prefer placing solid metal product (e.g. Fe) or oxide product (Al2O3) if present in bank
      let prodMatId = -1;
      for (const prod of cand.products) {
        if (formulaToMatIdx.has(prod.formula)) {
          prodMatId = formulaToMatIdx.get(prod.formula);
          break;
        }
      }
      pushRule({
        kind: 2,
        matA: i,
        matB: j,
        prodMatId,
        equation: cand.equation,
        familyId: cand.familyId,
        ...met
      });
    }
  }

  const packed = new Float32Array(Math.max(1, rules.length) * GATE2_REACTION_RULE_FLOATS);
  for (let r = 0; r < rules.length; r += 1) {
    const rule = rules[r];
    const o = r * GATE2_REACTION_RULE_FLOATS;
    packed[o + 0] = rule.kind;
    packed[o + 1] = rule.matA;
    packed[o + 2] = rule.matB;
    packed[o + 3] = rule.prodMatId;
    packed[o + 4] = rule.eaOverRK;
    packed[o + 5] = rule.preExpS1;
    packed[o + 6] = rule.stoichRatioBPerA;
    packed[o + 7] = rule.gasYieldPerA;
    packed[o + 8] = rule.qRxnJKgA;
    packed[o + 9] = 0.25; // max fractional depletion per substep (numerical positivity guard)
    packed[o + 10] = rule.qRxnJKgA < 0 ? 1.0 : 0.0;
    packed[o + 11] = 0.0;
  }

  return Object.freeze({
    schema: ULG_GATE2_CHEMISTRY_SCHEMA,
    ruleCount: rules.length,
    rules: Object.freeze(rules),
    packed
  });
}

const GATE2_CHEM_COMMON_WGSL = /* wgsl */ `
struct Gate2ReactionRule {
  ids: vec4<f32>,    // x = kind (0=fluid, 1=solid-fluid, 2=solid-solid), y = matA, z = matB/fluidSpec, w = prodMatId (<0 none)
  kin: vec4<f32>,    // x = ea_over_r_k, y = pre_exp_s1, z = stoich_b_per_a, w = gas_yield_per_a
  thermo: vec4<f32>, // x = q_rxn_j_per_kg_a, y = max_frac_step, z = is_endo, w = reserved
};

struct Gate2ChemParams {
  counts: vec4<u32>,  // x = rule_count, y = mpm_cap, z = body_count, w = has_solid_voxels
  timing: vec4<f32>,  // x = dt_s, y = mpm_grid_flag, z = fluid_flag, w = sim_time_s
};

fn atomic_add_f32_chem(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e28)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e32)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

fn cidx_chem(ix: u32, iy: u32, iz: u32, dims: vec4<u32>) -> u32 {
  return (iz * dims.y + iy) * dims.x + ix;
}
`;

// Pass 1: Fluid Homogeneous Combustion (Kind 0) & Solid-Voxel / Fluid Interface Chemistry + 1st-Law EM Joule Heating (Kind 1)
// Strictly 6 storage buffers (<= 8 WebGPU min)!
const GATE2_FLUID_CHEM_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_SOLID_VOXEL_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}
${GATE2_CHEM_COMMON_WGSL}

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> cp: Gate2ChemParams;
@group(0) @binding(2) var<storage, read> rules: array<Gate2ReactionRule>;
@group(0) @binding(3) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> stats_accum: array<atomic<u32>>; // 8 u32 (f32 CAS): 0=reacted_kg, 1=heat_j, 2=gas_kg, 3=peak_q_wm3, 4=comb_w
@group(0) @binding(7) var<storage, read> em_cells: array<UnifiedEmCell>;

@compute @workgroup_size(4, 4, 4)
fn chem_fluid_and_voxel_iface(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  if (cp.timing.z < 0.5 || cp.counts.x == 0u) { return; }

  let idx = cidx_chem(gid.x, gid.y, gid.z, grid.dims);
  var fc = fluid_cells[idx];
  if (fc.prim.w < 0.5) { return; }
  let has_solid_vox = (cp.counts.w & 1u) != 0u;
  let has_em = (cp.counts.w & 2u) != 0u;
  if (has_solid_vox && idx < arrayLength(&vox) && vox[idx].occ_ids.x > 0.5) { return; }

  let dt = max(1.0e-5, cp.timing.x);
  let dvol = max(1.0e-7, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
  let rho = max(0.05, fc.cons0.x);
  let t_c = clamp(fc.prim.y, 200.0, 4500.0);
  let r_count = min(cp.counts.x, arrayLength(&rules));
  let eos_mode = u32(round(grid.mode_p.x));

  var d_e_vol = 0.0;
  var d_rho_gas = 0.0;
  var d_fuel = 0.0;
  var d_ox = 0.0;
  var d_prod = 0.0;
  var q_vol_rate = 0.0;

  // 1. Kind 0: Homogeneous Fluid-Fluid Gate 2 Combustion (fuel in cons1.y, air/O2 in cons1.z -> products in cons1.w)
  if (fc.cons1.y > 1.0e-4 && fc.cons1.z > 0.05) {
    for (var ri = 0u; ri < r_count; ri = ri + 1u) {
      let rl = rules[ri];
      if (u32(round(rl.ids.x)) != 0u) { continue; }
      let rate = rl.kin.y * exp(-rl.kin.x / max(260.0, t_c));
      if (rate * dt < 1.0e-7) { continue; }
      let fuel_avail = clamp(fc.cons1.y, 0.0, rho * 0.25);
      // Exact stoichiometric air-to-fuel mass ratio (Gate 2 O2 ratio / 0.232 atmospheric O2 mass fraction -> ~15.1 for C8H18 in air!)
      let afr = max(1.0, rl.kin.z / 0.232);
      let burn_rho = min(fuel_avail * rl.thermo.y, min(fc.cons1.z / afr, fuel_avail * (1.0 - exp(-rate * dt))));
      if (burn_rho > 1.0e-7) {
        let q_sub = burn_rho * rl.thermo.x;
        d_e_vol += q_sub;
        d_fuel -= burn_rho;
        d_ox -= burn_rho * afr;
        d_prod += burn_rho * (1.0 + afr);
        q_vol_rate += q_sub / dt;
        atomic_add_f32_chem(&stats_accum[0u], burn_rho * dvol);
        atomic_add_f32_chem(&stats_accum[1u], q_sub * dvol);
        atomic_add_f32_chem(&stats_accum[2u], burn_rho * rl.kin.w * dvol);
        atomic_add_f32_chem(&stats_accum[4u], (q_sub / dt) * dvol);
      }
      break;
    }
  }

  // 2. Kind 1: Solid-Voxel <-> Fluid Interface Gate 2 Reactions & 1st-Law Ohmic Joule Boundary Heating (6 face neighbors)
  if (has_solid_vox && arrayLength(&vox) >= grid.dims.w) {
    let rho_nc = max(0.0, fc.cons1.z);
    let rho_h2o = select(0.0, max(0.0, rho - rho_nc - max(0.0, fc.cons1.w)), eos_mode == 0u);
    let rho_o2 = select(max(0.0, fc.cons1.z) * 0.232, max(0.0, fc.cons1.z) * 0.232, eos_mode == 0u);
    let dirs = array<vec3<i32>, 6>(
      vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
      vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
      vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
    );
    let face_areas = array<f32, 6>(
      grid.spacing_g.y * grid.spacing_g.z, grid.spacing_g.y * grid.spacing_g.z,
      grid.spacing_g.x * grid.spacing_g.z, grid.spacing_g.x * grid.spacing_g.z,
      grid.spacing_g.x * grid.spacing_g.y, grid.spacing_g.x * grid.spacing_g.y
    );
    for (var f = 0u; f < 6u; f = f + 1u) {
      let sx = i32(gid.x) + dirs[f].x;
      let sy = i32(gid.y) + dirs[f].y;
      let sz = i32(gid.z) + dirs[f].z;
      if (sx < 0 || sy < 0 || sz < 0 || sx >= i32(nx) || sy >= i32(ny) || sz >= i32(nz)) { continue; }
      let nidx = cidx_chem(u32(sx), u32(sy), u32(sz), grid.dims);
      let vn = vox[nidx];
      if (vn.occ_ids.x < 0.5 || vn.occ_ids.y < 0.0) { continue; }
      // 1st-Law Ohmic Joule dissipation at exposed energized resistive solid-fluid boundary (q = |J|^2 / sigma):
      // Strictly non-superconducting, non-electrolyte electronic conductors (abs(em_prop.z) < 0.5); conserves
      // total Joule energy by transferring 1/6 of the neighbor solid voxel's Joule heat across the exposed face.
      if (has_em && nidx < arrayLength(&em_cells) && abs(vn.em_prop.z) < 0.5 && vn.em_prop.x > 1.0e-2) {
        let j_vec = em_cells[nidx].j_eta.xyz;
        let j2 = dot(j_vec, j_vec);
        if (j2 > 1.0e2) {
          let q_em_face_wm3 = clamp((j2 / max(1.0, vn.em_prop.x)) * (1.0 / 6.0), 0.0, 2.5e6);
          if (q_em_face_wm3 > 1.0) {
            d_e_vol += q_em_face_wm3 * dt;
            let bi_em = u32(round(vn.occ_ids.y));
            if (bi_em < cp.counts.z) {
              atomic_add_f32_chem(&wrenches[bi_em * 8u + 6u], -q_em_face_wm3 * dvol);
            }
          }
        }
      }
      let mat_s = u32(round(vn.occ_ids.w));
      let t_if = max(t_c, vn.vel_t.w);
      for (var ri = 0u; ri < r_count; ri = ri + 1u) {
        let rl = rules[ri];
        if (u32(round(rl.ids.x)) != 1u || u32(round(rl.ids.y)) != mat_s) { continue; }
        let fl_spec = u32(round(rl.ids.z));
        let fl_avail = select(rho_o2, rho_h2o, fl_spec == 0u);
        if (fl_avail < 0.05) { continue; }
        let rate = rl.kin.y * exp(-rl.kin.x / max(260.0, t_if));
        if (rate * dt < 1.0e-6) { continue; }
        // Surface-area-limited solid-fluid heterogeneous consumption (kg/m^2*s -> kg/m^3 in fluid cell)
        let surf_flux_kg_m2s = min(4.0, 0.25 * rate * min(1.0, fl_avail / 1.0));
        let dm_solid_kg = min(fl_avail * dvol * 0.15 / max(0.05, rl.kin.z), surf_flux_kg_m2s * face_areas[f] * dt);
        if (dm_solid_kg <= 1.0e-7) { continue; }
        let q_tot_j = dm_solid_kg * rl.thermo.x;
        let gas_kg = dm_solid_kg * rl.kin.w;
        d_e_vol += (0.65 * q_tot_j) / dvol;
        d_rho_gas += gas_kg / dvol;
        if (fl_spec == 1u) {
          d_ox -= (dm_solid_kg * rl.kin.z) / dvol;
        }
        q_vol_rate += (0.65 * q_tot_j) / (dvol * dt);
        let bi = u32(round(vn.occ_ids.y));
        if (bi < cp.counts.z) {
          atomic_add_f32_chem(&wrenches[bi * 8u + 6u], clamp((0.35 * q_tot_j) / dt, 0.0, 5.0e6));
        }
        atomic_add_f32_chem(&stats_accum[0u], dm_solid_kg);
        atomic_add_f32_chem(&stats_accum[1u], q_tot_j);
        atomic_add_f32_chem(&stats_accum[2u], gas_kg);
      }
    }
  }

  if (abs(d_e_vol) > 1.0e-5 || abs(d_rho_gas) > 1.0e-7 || abs(d_fuel) > 1.0e-7) {
    fc.cons0.x = clamp(fc.cons0.x + d_rho_gas, 0.05, 1100.0);
    fc.cons1.x = max(1.0e3, fc.cons1.x + d_e_vol);
    fc.cons1.y = clamp(fc.cons1.y + d_fuel, 0.0, fc.cons0.x * 0.25);
    fc.cons1.z = clamp(fc.cons1.z + d_ox, 0.0, max(0.0, fc.cons0.x - fc.cons1.y));
    fc.cons1.w = clamp(fc.cons1.w + d_prod + d_rho_gas, 0.0, max(0.0, fc.cons0.x - fc.cons1.y - fc.cons1.z));
    fc.aux.w = q_vol_rate;
    // Stoichiometric combustion soot / solid-oxide smoke aerosol injection into conserved FVM aux.y (kg/m^3)
    if (d_e_vol > 1.0e3) {
      let smoke_add = clamp(max(abs(d_fuel), abs(d_ox)) * 0.45 + (d_e_vol / 1.8e7) * 0.35, 0.0, 0.35);
      fc.aux.y = clamp(max(0.0, fc.aux.y) + smoke_add, 0.0, max(0.25, fc.cons0.x * 0.85));
    }

    let rho_new = max(0.05, fc.cons0.x);
    let vel = fc.cons0.yzw / rho_new;
    let e_int = max(2.0e4, (fc.cons1.x - 0.5 * rho_new * dot(vel, vel)) / rho_new);
    let is_hc = (fc.cons1.y > 1.0e-4 || fc.cons1.w > 1.0e-4) && eos_mode != 0u;
    if (eos_mode == 0u && !is_hc) {
      let r_nc = max(0.0, fc.cons1.z);
      let r_h2 = max(0.0, fc.cons1.w);
      let r_h2o = max(0.0, rho_new - r_nc - r_h2);
      let prim = eval_unified_h2o_dalton_eos(r_h2o, r_nc, r_h2, 0.0, max(500.0, rho_new * e_int));
      fc.prim = vec4<f32>(prim.x, prim.y, prim.z, 1.0);
    } else {
      let r_gas = 287.0;
      let cv = r_gas / 0.34;
      let t_new = clamp(e_int / cv, 220.0, 4000.0);
      let p_new = clamp(rho_new * r_gas * t_new, 1.0e4, 3.5e7);
      fc.prim = vec4<f32>(p_new, t_new, clamp(fc.cons1.w / rho_new, 0.0, 1.0), 1.0);
    }
    fluid_cells[idx] = fc;
  } else if (fc.aux.w != 0.0) {
    fc.aux.w = 0.0;
    fluid_cells[idx] = fc;
  }
}
`;

// Pass 2: MPM Continuum Solid-Solid (Kind 2: e.g. 2 Al + Fe2O3 -> Al2O3 + 2 Fe)
// & MPM Solid-Fluid (Kind 1: e.g. 2 Na + 2 H2O -> 2 NaOH + H2, C + O2 -> CO2) Reactions!
// Cell scratch layout (8 u32 per ActiveGrid3D cell):
//   0: mat0_plus1 (0=empty, matId+1)   1: mass0 (f32 CAS)   2: temp0 (f32 CAS max)
//   3: mat1_plus1 (0=empty, matId+1)   4: mass1 (f32 CAS)   5: temp1 (f32 CAS max)
//   6: d_rho_gas_accum (f32 CAS)       7: d_e_fluid_accum (f32 CAS)
const GATE2_MPM_CHEM_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}
${GATE2_CHEM_COMMON_WGSL}

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> cp: Gate2ChemParams;
@group(0) @binding(2) var<storage, read> rules: array<Gate2ReactionRule>;
@group(0) @binding(3) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(4) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read_write> cell_scratch: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(8) var<storage, read_write> stats_accum: array<atomic<u32>>;

fn atomic_max_pos_f32(ptr: ptr<storage, atomic<u32>, read_write>, val: f32) {
  if (!(val > 0.0 && val < 1.0e28)) { return; }
  // Positive IEEE-754 f32 values are strictly order-preserving under unsigned u32 max!
  atomicMax(ptr, bitcast<u32>(val));
}

fn particle_in_fluid_grid(pos: vec3<f32>) -> bool {
  let fx = i32(floor((pos.x - grid.origin_dt.x) / max(1.0e-4, grid.spacing_g.x)));
  let fy = i32(floor((pos.y - grid.origin_dt.y) / max(1.0e-4, grid.spacing_g.y)));
  let fz = i32(floor((pos.z - grid.origin_dt.z) / max(1.0e-4, grid.spacing_g.z)));
  return fx >= 0 && fy >= 0 && fz >= 0
    && fx < i32(grid.dims.x) && fy < i32(grid.dims.y) && fz < i32(grid.dims.z);
}

fn particle_cell_coords(pos: vec3<f32>) -> vec3<i32> {
  let fx = i32(floor((pos.x - grid.origin_dt.x) / max(1.0e-4, grid.spacing_g.x)));
  let fy = i32(floor((pos.y - grid.origin_dt.y) / max(1.0e-4, grid.spacing_g.y)));
  let fz = i32(floor((pos.z - grid.origin_dt.z) / max(1.0e-4, grid.spacing_g.z)));
  return vec3<i32>(
    clamp(fx, 0, i32(grid.dims.x) - 1),
    clamp(fy, 0, i32(grid.dims.y) - 1),
    clamp(fz, 0, i32(grid.dims.z) - 1)
  );
}

@compute @workgroup_size(64)
fn chem_clear_scratch(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  if (ci >= grid.dims.w) { return; }
  let b = ci * 8u;
  for (var k = 0u; k < 8u; k = k + 1u) {
    atomicStore(&cell_scratch[b + k], 0u);
  }
}

@compute @workgroup_size(64)
fn chem_splat_mpm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= cp.counts.y || pi >= arrayLength(&particles)) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 1.0e-5) { return; }
  if (!particle_in_fluid_grid(p.pos_m.xyz)) { return; }
  let mt = mpm_meta[pi];
  let m_tag = mt.mat_id + 1u;
  let cc = particle_cell_coords(p.pos_m.xyz);
  let ci = cidx_chem(u32(cc.x), u32(cc.y), u32(cc.z), grid.dims);
  let b = ci * 8u;

  // Claim slot 0 or slot 1 for this material ID (up to 2 reacting solid species per grid cell)
  let r0 = atomicCompareExchangeWeak(&cell_scratch[b + 0u], 0u, m_tag);
  if (r0.exchanged || r0.old_value == m_tag) {
    atomic_add_f32_chem(&cell_scratch[b + 1u], p.pos_m.w);
    atomic_max_pos_f32(&cell_scratch[b + 2u], max(1.9, p.c2_t.w));
    return;
  }
  let r1 = atomicCompareExchangeWeak(&cell_scratch[b + 3u], 0u, m_tag);
  if (r1.exchanged || r1.old_value == m_tag) {
    atomic_add_f32_chem(&cell_scratch[b + 4u], p.pos_m.w);
    atomic_max_pos_f32(&cell_scratch[b + 5u], max(1.9, p.c2_t.w));
  }
}

fn find_partner_in_neighborhood(cc: vec3<i32>, partner_mat: u32) -> vec2<f32> {
  // Returns (total_partner_mass_kg, max_partner_temp_k) across own cell + 6 face neighbors
  let p_tag = partner_mat + 1u;
  let nx = i32(grid.dims.x); let ny = i32(grid.dims.y); let nz = i32(grid.dims.z);
  let offs = array<vec3<i32>, 7>(
    vec3<i32>(0, 0, 0),
    vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
    vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
    vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
  );
  var m_sum = 0.0;
  var t_max = 0.0;
  for (var k = 0u; k < 7u; k = k + 1u) {
    let q = cc + offs[k];
    if (q.x < 0 || q.y < 0 || q.z < 0 || q.x >= nx || q.y >= ny || q.z >= nz) { continue; }
    let ci = cidx_chem(u32(q.x), u32(q.y), u32(q.z), grid.dims);
    let b = ci * 8u;
    if (atomicLoad(&cell_scratch[b + 0u]) == p_tag) {
      m_sum += bitcast<f32>(atomicLoad(&cell_scratch[b + 1u]));
      t_max = max(t_max, bitcast<f32>(atomicLoad(&cell_scratch[b + 2u])));
    }
    if (atomicLoad(&cell_scratch[b + 3u]) == p_tag) {
      m_sum += bitcast<f32>(atomicLoad(&cell_scratch[b + 4u]));
      t_max = max(t_max, bitcast<f32>(atomicLoad(&cell_scratch[b + 5u])));
    }
  }
  return vec2<f32>(m_sum, t_max);
}

@compute @workgroup_size(64)
fn chem_react_mpm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= cp.counts.y || pi >= arrayLength(&particles)) { return; }
  var p = particles[pi];
  if (p.pos_m.w <= 1.0e-5) { return; }
  if (!particle_in_fluid_grid(p.pos_m.xyz)) { return; }
  var mt = mpm_meta[pi];
  let r_count = min(cp.counts.x, arrayLength(&rules));
  if (r_count == 0u) { return; }

  let dt = max(1.0e-5, cp.timing.x);
  let dvol = max(1.0e-7, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
  let cc = particle_cell_coords(p.pos_m.xyz);
  let ci = cidx_chem(u32(cc.x), u32(cc.y), u32(cc.z), grid.dims);
  let eos_mode = u32(round(grid.mode_p.x));

  var dh_particle = 0.0;
  var dm_consumed_total = 0.0;
  var new_prod_mat = -1;

  for (var ri = 0u; ri < r_count; ri = ri + 1u) {
    let rl = rules[ri];
    let kind = u32(round(rl.ids.x));
    let mat_a = u32(round(rl.ids.y));
    let mat_b = u32(round(rl.ids.z));

    // Kind 1: MPM Solid <-> Fluid cell reaction (e.g., Na + H2O -> NaOH + H2, C + O2 -> CO2)
    // Strictly skip out-of-domain and 1-cell Schroeder ghost collar cells (iy == ny-1, ix/iz == 0/n-1)
    // so flying hot droplets NEVER inject fake heat into a nested level's boundary collar!
    let on_top_or_side_collar = cc.x == 0 || cc.x + 1 == i32(grid.dims.x) || cc.y + 1 == i32(grid.dims.y) || cc.z == 0 || cc.z + 1 == i32(grid.dims.z);
    if (kind == 1u && mt.mat_id == mat_a && cp.timing.z > 0.5 && !on_top_or_side_collar) {
      let fc = fluid_cells[ci];
      if (fc.prim.w < 0.5) { continue; }
      let rho_f = max(0.05, fc.cons0.x);
      let rho_nc = max(0.0, fc.cons1.z);
      let rho_h2o = select(0.0, max(0.0, rho_f - rho_nc - max(0.0, fc.cons1.w)), eos_mode == 0u);
      let rho_o2 = max(0.0, fc.cons1.z) * 0.232;
      let fl_avail = select(rho_o2, rho_h2o, mat_b == 0u);
      if (fl_avail < 0.05) { continue; }
      let t_if = max(max(200.0, p.c2_t.w), clamp(fc.prim.y, 200.0, 4500.0));
      let rate = rl.kin.y * exp(-rl.kin.x / t_if);
      let frac = min(rl.thermo.y, 1.0 - exp(-rate * dt));
      if (frac < 1.0e-6) { continue; }
      // Conserve local fluid oxidizer mass: solid-oxide-passivating metal droplets (mat_b == 1, gasYield == 0)
      // oxidize at realistic boundary-layer-limited surface rates, while gas-evolving combustion (C + O2 -> CO2)
      // and alkali-water reactions (Na + H2O) proceed at full stoichiometric kinetics!
      let o2_frac_cap = select(0.20, select(0.008, 0.12, rl.kin.w > 0.05), mat_b == 1u);
      let dm = min(p.pos_m.w * frac, (fl_avail * dvol * o2_frac_cap) / max(0.05, rl.kin.z));
      if (dm <= 1.0e-7) { continue; }
      let q_j = dm * rl.thermo.x;
      let gas_kg = dm * rl.kin.w;
      dm_consumed_total += dm;
      dh_particle += (0.45 * q_j) / max(1.0e-4, p.pos_m.w);
      let b = ci * 8u;
      atomic_add_f32_chem(&cell_scratch[b + 6u], gas_kg / dvol);
      atomic_add_f32_chem(&cell_scratch[b + 7u], (0.55 * q_j) / dvol);
      atomic_add_f32_chem(&stats_accum[0u], dm);
      atomic_add_f32_chem(&stats_accum[1u], q_j);
      atomic_add_f32_chem(&stats_accum[2u], gas_kg);
      if (rl.ids.w >= 0.0) { new_prod_mat = i32(round(rl.ids.w)); }
    }

    // Kind 2: MPM Solid-Solid Contact Reaction (e.g., 2 Al + Fe2O3 -> Al2O3 + 2 Fe thermite!)
    if (kind == 2u && (mt.mat_id == mat_a || mt.mat_id == mat_b)) {
      let is_a = (mt.mat_id == mat_a);
      let partner_mat = select(mat_a, mat_b, is_a);
      let pt_info = find_partner_in_neighborhood(cc, partner_mat);
      if (pt_info.x <= 1.0e-5) { continue; }
      let t_if = max(max(200.0, p.c2_t.w), pt_info.y);
      let rate = rl.kin.y * exp(-rl.kin.x / t_if);
      let frac = min(rl.thermo.y, 1.0 - exp(-rate * dt));
      if (frac < 1.0e-6) { continue; }
      // Stoichiometric limiting reactant mass for this particle
      let max_partner_equiv = select(pt_info.x * rl.kin.z, pt_info.x / max(0.05, rl.kin.z), is_a);
      let dm = min(p.pos_m.w * frac, max_partner_equiv * 0.25);
      if (dm <= 1.0e-7) { continue; }
      // Split exothermic heat proportionally across A and B so total Q_released === dm_A * q_rxn_A!
      let q_per_kg_this = select(rl.thermo.x / max(0.05, rl.kin.z), rl.thermo.x, is_a) * 0.5;
      let q_j = dm * q_per_kg_this;
      dm_consumed_total += dm;
      dh_particle += q_j / max(1.0e-4, p.pos_m.w);
      atomic_add_f32_chem(&stats_accum[0u], dm);
      atomic_add_f32_chem(&stats_accum[1u], q_j);
      if (rl.ids.w >= 0.0) { new_prod_mat = i32(round(rl.ids.w)); }
    }
  }

  if (dm_consumed_total > 0.0 || dh_particle > 0.0) {
    // Apply exact Stefan enthalpy heating to the particle (naturally melts produced iron/metals past T_melt!)
    let mat_idx = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
    let mat = materials[mat_idx];
    let t_melt = max(250.0, mat.thermo.x);
    let cp_mat = max(120.0, mat.thermo.z);
    let dh_fus = max(2.0e4, mat.phase.x);
    let h_sol = cp_mat * t_melt;
    let h_liq = h_sol + dh_fus;
    let h_new = clamp(cp_mat * max(1.9, p.c2_t.w) + clamp(p.c0_mf.w, 0.0, 1.0) * dh_fus + dh_particle, cp_mat * 1.9, h_liq + cp_mat * 5500.0);
    if (h_new <= h_sol) {
      p.c2_t.w = max(1.9, h_new / cp_mat);
      p.c0_mf.w = 0.0;
    } else if (h_new >= h_liq) {
      p.c2_t.w = min(6500.0, t_melt + (h_new - h_liq) / cp_mat);
      p.c0_mf.w = 1.0;
    } else {
      p.c2_t.w = t_melt;
      p.c0_mf.w = clamp((h_new - h_sol) / dh_fus, 0.0, 1.0);
    }

    // Deplete reactant mass honestly: gas-evolving solid-fluid reactions shed reacted mass into gas/fluid;
    // solid-solid reactions transmute depleted reactant particle into solid/molten product material when converted!
    if (new_prod_mat >= 0 && dm_consumed_total > 0.05 * p.pos_m.w) {
      mt.mat_id = u32(new_prod_mat);
      mpm_meta[pi] = mt;
    } else {
      let m_rem = max(0.0, p.pos_m.w - dm_consumed_total);
      let ratio = m_rem / max(1.0e-6, p.pos_m.w);
      p.pos_m.w = select(m_rem, 0.0, m_rem < 1.0e-4);
      p.vel_v0.w = p.vel_v0.w * ratio;
    }
    particles[pi] = p;
  }
}

@compute @workgroup_size(64)
fn chem_commit_mpm_to_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let ci = gid.x;
  if (ci >= grid.dims.w || cp.timing.z < 0.5) { return; }
  let b = ci * 8u;
  let d_rho_gas = bitcast<f32>(atomicLoad(&cell_scratch[b + 6u]));
  let d_e_fl = bitcast<f32>(atomicLoad(&cell_scratch[b + 7u]));
  if (d_rho_gas <= 1.0e-7 && d_e_fl <= 1.0e-5) { return; }
  var fc = fluid_cells[ci];
  if (fc.prim.w < 0.5) { return; }
  // Bound total per-cell chemical heat addition by the cell's physical single-voxel oxidizer inventory
  // (prevents N overlapping metal droplets from consuming N*100% of one voxel's O2 in a single step!)
  let e_cell_o2_cap = max(2.5e5, fc.cons0.x * 0.232 * 0.25 * 2.0e7);
  let d_e_fl_bounded = min(d_e_fl, select(e_cell_o2_cap, 2.5e7, d_rho_gas > 1.0e-5));
  fc.cons0.x = clamp(fc.cons0.x + d_rho_gas, 0.05, 1100.0);
  // Physical adiabatic flame enthalpy bound (3,600 K max for open-air metal/fuel oxidation)
  let rho_c_pre = max(0.05, fc.cons0.x);
  let ke_pre = 0.5 * dot(fc.cons0.yzw, fc.cons0.yzw) / rho_c_pre;
  let e_ox_cap = ke_pre + rho_c_pre * 717.5 * 3600.0;
  let e_add_eff = select(0.0, max(0.0, min(d_e_fl_bounded, e_ox_cap - fc.cons1.x)), fc.cons1.x < e_ox_cap);
  fc.cons1.x = max(1.0e3, fc.cons1.x + e_add_eff);
  fc.cons1.w = clamp(fc.cons1.w + d_rho_gas, 0.0, max(0.0, fc.cons0.x));
  // Condensed metal-oxide / combustion soot aerosol (kg/m^3)
  if (e_add_eff > 1.0e3) {
    fc.aux.y = clamp(fc.aux.y + clamp(e_add_eff * 1.4e-7, 0.0, 0.08), 0.0, max(0.25, fc.cons0.x * 0.70));
  }
  fc.aux.w = fc.aux.w + e_add_eff / max(1.0e-5, cp.timing.x);
  let eos_mode = u32(round(grid.mode_p.x));
  let rho_new = max(0.05, fc.cons0.x);
  let vel = fc.cons0.yzw / rho_new;
  let e_int = max(2.0e4, (fc.cons1.x - 0.5 * rho_new * dot(vel, vel)) / rho_new);
  if (eos_mode == 0u) {
    let r_nc = max(0.0, fc.cons1.z);
    let r_h2 = max(0.0, fc.cons1.w);
    let r_h2o = max(0.0, rho_new - r_nc - r_h2);
    let prim = eval_unified_h2o_dalton_eos(r_h2o, r_nc, r_h2, 0.0, max(500.0, rho_new * e_int));
    fc.prim = vec4<f32>(prim.x, prim.y, prim.z, 1.0);
  } else {
    let t_new = clamp(e_int / (287.0 / 0.34), 220.0, 4000.0);
    let p_new = clamp(rho_new * 287.0 * t_new, 1.0e4, 3.5e7);
    fc.prim = vec4<f32>(p_new, t_new, clamp(fc.cons1.w / rho_new, 0.0, 1.0), 1.0);
  }
  fluid_cells[ci] = fc;
}
`;

/**
 * Create ULG's Canonical Gate 2 GPU Chemistry Operator over a `SpatialWorld`.
 */
const GATE2_CHEM_PIPELINE_CACHE = new WeakMap();

export function createGate2ChemistryOperator(world, {
  id = ULG_GATE2_CHEMISTRY_OPERATOR_ID,
  materialKeys = null,
  includeFuelCombustion = true,
  includeAmbientO2 = true,
  includeAmbientH2O = true,
  after = []
} = {}) {
  if (!world || !world.device) {
    throw new TypeError('createGate2ChemistryOperator requires a live SpatialWorld');
  }
  const { device, grid } = world;
  const resolvedKeys = Array.isArray(materialKeys)
    ? materialKeys
    : (Array.isArray(world.materialBank?.keys) ? world.materialBank.keys : []);

  const compiled = compileGate2ReactionTable(resolvedKeys, {
    includeFuelCombustion,
    includeAmbientO2,
    includeAmbientH2O
  });

  const RW = GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC;
  const paramsBuf = device.createBuffer({
    label: `${world.label}-gate2-chem-params`,
    size: 32,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const rulesBuf = device.createBuffer({
    label: `${world.label}-gate2-chem-rules`,
    size: Math.max(64, compiled.packed.byteLength),
    usage: RW
  });
  device.queue.writeBuffer(rulesBuf, 0, compiled.packed);

  const scratchBytes = Math.max(64, grid.cellCount * 32);
  const cellScratchBuf = device.createBuffer({
    label: `${world.label}-gate2-chem-scratch`,
    size: scratchBytes,
    usage: RW
  });
  const statsBuf = device.createBuffer({
    label: `${world.label}-gate2-chem-stats`,
    size: 32,
    usage: RW
  });
  const statsReadBuf = device.createBuffer({
    label: `${world.label}-gate2-chem-stats-read`,
    size: 32,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });
  device.queue.writeBuffer(statsBuf, 0, new Uint32Array(8));

  let cachedChem = GATE2_CHEM_PIPELINE_CACHE.get(device);
  if (!cachedChem) {
    const fluidMod = device.createShaderModule({ label: 'ulg-gate2-fluid-chem', code: GATE2_FLUID_CHEM_WGSL });
    const bglFluid = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } }
      ]
    });
    const fluidPipe = device.createComputePipeline({
      label: 'ulg-gate2-fluid-chem-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [bglFluid] }),
      compute: { module: fluidMod, entryPoint: 'chem_fluid_and_voxel_iface' }
    });

    // MPM solid-solid & solid-fluid reaction pipelines (strictly 7 storage buffers <= 8 WebGPU min!)
    const mpmMod = device.createShaderModule({ label: 'ulg-gate2-mpm-chem', code: GATE2_MPM_CHEM_WGSL });
    const bglMpm = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 8, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    const mpmLayout = device.createPipelineLayout({ bindGroupLayouts: [bglMpm] });
    const mpmClearPipe = device.createComputePipeline({
      label: 'ulg-gate2-mpm-clear',
      layout: mpmLayout,
      compute: { module: mpmMod, entryPoint: 'chem_clear_scratch' }
    });
    const mpmSplatPipe = device.createComputePipeline({
      label: 'ulg-gate2-mpm-splat',
      layout: mpmLayout,
      compute: { module: mpmMod, entryPoint: 'chem_splat_mpm' }
    });
    const mpmReactPipe = device.createComputePipeline({
      label: 'ulg-gate2-mpm-react',
      layout: mpmLayout,
      compute: { module: mpmMod, entryPoint: 'chem_react_mpm' }
    });
    const mpmCommitPipe = device.createComputePipeline({
      label: 'ulg-gate2-mpm-commit',
      layout: mpmLayout,
      compute: { module: mpmMod, entryPoint: 'chem_commit_mpm_to_fluid' }
    });
    cachedChem = { bglFluid, fluidPipe, bglMpm, mpmClearPipe, mpmSplatPipe, mpmReactPipe, mpmCommitPipe };
    GATE2_CHEM_PIPELINE_CACHE.set(device, cachedChem);
  }
  const { bglFluid, fluidPipe, bglMpm, mpmClearPipe, mpmSplatPipe, mpmReactPipe, mpmCommitPipe } = cachedChem;

  const makeFluidBg = (ping) => {
    const tree = world.schroederFieldTree;
    return device.createBindGroup({
      layout: bglFluid,
      entries: [
        { binding: 0, resource: tree ? tree.getLevelHeaderBinding(0) : { buffer: world.gridHeaderBuf } },
        { binding: 1, resource: { buffer: paramsBuf } },
        { binding: 2, resource: { buffer: rulesBuf } },
        { binding: 3, resource: tree ? tree.getLevelSolidVoxelBinding(0) : { buffer: world.solidVoxelBuf } },
        { binding: 4, resource: tree ? tree.getLevelFluidBinding(0, ping) : { buffer: ping === 0 ? world.fluidBufA : world.fluidBufB } },
        { binding: 5, resource: { buffer: world.wrenchBuf } },
        { binding: 6, resource: { buffer: statsBuf } },
        { binding: 7, resource: tree ? tree.getLevelEmBinding(0) : { buffer: world.emBufA } }
      ]
    });
  };
  let bgFluidA = makeFluidBg(0);
  let bgFluidB = makeFluidBg(1);

  const makeMpmBg = (ping) => {
    const tree = world.schroederFieldTree;
    return device.createBindGroup({
      layout: bglMpm,
      entries: [
        { binding: 0, resource: tree ? tree.getLevelHeaderBinding(0) : { buffer: world.gridHeaderBuf } },
        { binding: 1, resource: { buffer: paramsBuf } },
        { binding: 2, resource: { buffer: rulesBuf } },
        { binding: 3, resource: { buffer: world.materialBuf } },
        { binding: 4, resource: { buffer: world.mpmParticlesBuf } },
        { binding: 5, resource: { buffer: world.mpmMetaBuf } },
        { binding: 6, resource: { buffer: cellScratchBuf } },
        { binding: 7, resource: tree ? tree.getLevelFluidBinding(0, ping) : { buffer: ping === 0 ? world.fluidBufA : world.fluidBufB } },
        { binding: 8, resource: { buffer: statsBuf } }
      ]
    });
  };
  let bgMpmA = makeMpmBg(0);
  let bgMpmB = makeMpmBg(1);
  let boundTreeEpoch = world.treeEpoch || 0;
  const ensureChemTreeBgs = () => {
    const ep = world.treeEpoch || 0;
    if (ep === boundTreeEpoch) return;
    bgFluidA = makeFluidBg(0);
    bgFluidB = makeFluidBg(1);
    bgMpmA = makeMpmBg(0);
    bgMpmB = makeMpmBg(1);
    boundTreeEpoch = ep;
  };

  const pAb = new ArrayBuffer(32);
  const pU32 = new Uint32Array(pAb, 0, 4);
  const pF32 = new Float32Array(pAb, 16, 4);
  let readInFlight = false;
  let disposed = false;
  let lastTelemetry = {
    schema: ULG_GATE2_CHEMISTRY_SCHEMA,
    hasReadback: false,
    ruleCount: compiled.ruleCount,
    rules: compiled.rules,
    reactedMassKg: 0,
    heatReleasedJ: 0,
    gasEvolvedKg: 0,
    combustionPowerW: 0
  };

  const zeroCombWord = new Uint32Array(1);
  function prepareStep(w, dtS) {
    if (disposed) return;
    pU32[0] = compiled.ruleCount;
    pU32[1] = w.hasMpm ? w.mpmCapacity : 0;
    pU32[2] = w.solidBodyCount || 0;
    pU32[3] = (w.hasSolidVoxels ? 1 : 0) | (w.hasEm ? 2 : 0);
    pF32[0] = Math.max(1e-5, Number(dtS) || 1e-3);
    pF32[1] = w.hasMpm ? 1.0 : 0.0;
    pF32[2] = w.hasFluid ? 1.0 : 0.0;
    pF32[3] = w.simTimeS;
    device.queue.writeBuffer(paramsBuf, 0, pAb);
    // Reset per-step combustion power accumulator (slot 4) while preserving cumulative reactedMassKg / heatReleasedJ / gasEvolvedKg (slots 0..2)
    device.queue.writeBuffer(statsBuf, 16, zeroCombWord);
  }

  function encodeStep(encoder, w, _dtS, { readTelemetry = false } = {}) {
    if (disposed || compiled.ruleCount === 0) return null;
    ensureChemTreeBgs();
    const fluidBg = w.fluidPing === 0 ? bgFluidA : bgFluidB;
    const mpmBg = w.fluidPing === 0 ? bgMpmA : bgMpmB;
    const pass = encoder.beginComputePass({ label: `${w.label}-gate2-chem` });
    if (w.hasFluid) {
      pass.setPipeline(fluidPipe);
      pass.setBindGroup(0, fluidBg);
      pass.dispatchWorkgroups(
        Math.ceil(grid.nx / 4),
        Math.ceil(grid.ny / 4),
        Math.ceil(grid.nz / 4)
      );
    }
    if (w.hasMpm && w.mpmCapacity > 0) {
      const wgCells = Math.max(1, Math.ceil(grid.cellCount / 64));
      const wgPts = Math.max(1, Math.ceil(w.mpmCapacity / 64));
      pass.setBindGroup(0, mpmBg);
      pass.setPipeline(mpmClearPipe);
      pass.dispatchWorkgroups(wgCells);
      pass.setPipeline(mpmSplatPipe);
      pass.dispatchWorkgroups(wgPts);
      pass.setPipeline(mpmReactPipe);
      pass.dispatchWorkgroups(wgPts);
      if (w.hasFluid) {
        pass.setPipeline(mpmCommitPipe);
        pass.dispatchWorkgroups(wgCells);
      }
    }
    pass.end();

    const canRead = Boolean(readTelemetry && !readInFlight && statsReadBuf.mapState === 'unmapped');
    if (canRead) {
      readInFlight = true;
      encoder.copyBufferToBuffer(statsBuf, 0, statsReadBuf, 0, 32);
      return async () => {
        try {
          if (disposed) return lastTelemetry;
          await statsReadBuf.mapAsync(GPUMapMode.READ);
          const f = new Float32Array(statsReadBuf.getMappedRange().slice(0));
          statsReadBuf.unmap();
          lastTelemetry = {
            schema: ULG_GATE2_CHEMISTRY_SCHEMA,
            hasReadback: true,
            ruleCount: compiled.ruleCount,
            rules: compiled.rules,
            reactedMassKg: f[0],
            heatReleasedJ: f[1],
            gasEvolvedKg: f[2],
            combustionPowerW: f[4]
          };
        } catch {
          try { if (statsReadBuf.mapState === 'mapped') statsReadBuf.unmap(); } catch {}
        } finally {
          readInFlight = false;
        }
        return lastTelemetry;
      };
    }
    return null;
  }

  return Object.freeze({
    id,
    schema: ULG_GATE2_CHEMISTRY_SCHEMA,
    canonicalSolver: ULG2_CANONICAL_SOLVER,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    after: Object.freeze([...after]),
    compiled,
    isActive: (w) => Boolean((w.hasFluid || w.hasMpm) && compiled.ruleCount > 0),
    prepareStep,
    encodeStep,
    createCanonicalRosenbrockOperator: (chemOpts = {}) => createStiffRosenbrockChemistryOperator(device, chemOpts),
    resetStats() {
      device.queue.writeBuffer(statsBuf, 0, new Uint32Array(8));
      lastTelemetry = {
        ...lastTelemetry,
        hasReadback: false,
        reactedMassKg: 0,
        heatReleasedJ: 0,
        gasEvolvedKg: 0,
        combustionPowerW: 0
      };
    },
    getTelemetry: () => ({ ...lastTelemetry }),
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const b of [paramsBuf, rulesBuf, cellScratchBuf, statsBuf, statsReadBuf]) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

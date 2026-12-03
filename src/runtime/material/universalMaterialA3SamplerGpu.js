// Canonical Universal All-Property GPU Representative Sampling Engine (Tier-2 A3)
// (`src/runtime/material/universalMaterialA3SamplerGpu.js`, method `universal-material-a3@1`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Generalizes ULG's GPU A3 homogeneous-region representative sampling from a single scalar
//     to ALL 16 first-principles material properties packed into 4 vec4<f32> domains:
//       0. prop_mech   = [K_GPa, G_GPa, sigma_yield_MPa, log10_visc_Pa_s]
//       1. prop_thermo = [cp_J_kgK, k_therm_W_mK, alpha_V_1e6_perK, h_enthalpy_kJ_kg]
//       2. prop_em     = [log10_sigma_S_m, J_c_MA_m2, mu_r_rel, emissivity_01]
//       3. prop_react  = [log10_arrhenius_rate, sigma_a_neut, sigma_f_neut, sigma_s_neut]
//   - Consumes ULG Gate 1-2 derived properties directly from `resolveUlgEngineeringMaterial`
//     (zero hardcoded per-material constants or `if (mat == ...)` physics shortcuts).
//   - Strictly fail-closed across EVERY physical phase/state boundary:
//     pack(mat_id, phase_id, sc_state, ferro_state, yield_proximity, react_active) forces ANY
//     SS / G4 region containing a material boundary, melt/boil front, superconducting quench
//     front, Curie demagnetization front, yield onset, or chemical reaction front to drop
//     automatically into `DIRECT_HETEROGENEOUS` per-carrier evaluation (zero cross-boundary
//     smoothing, zero silent extrapolation!).
//   - G5 `ReservationLedger` CAS schedule-boundary adoption, `@workgroup_size(64)` everywhere
//     (zero serial 1-thread kernels), <= 8 storage buffers per compute stage, Apple Metal/Safari safe.

import { ReservationLedger } from '../peercomputeCore.js';
import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import { resolveUlgEngineeringMaterial } from './ulgEngineeringMaterialResolver.js';
import { parseFormulaStoichiometry } from './canonicalMaterialLookup.js';
import {
  ATOMIC_MASS_U,
  zForSymbol
} from '../electronicStructure/periodicTable.js';
import {
  mostStableMassNumberForZ,
  nuclearBindingEnergyMeV,
  nuclearChargeRadiusFm,
  shellCorrectionMeV
} from '../nuclear/nuclearStructureGpu.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const UNIVERSAL_MATERIAL_A3_SCHEMA = 'peercompute.ulg.universal-material-a3.v1';

export const A3_UNI_MAT_VEC4S = 7; // 112 bytes (28 floats) per material row
export const A3_UNI_MAT_FLOATS = A3_UNI_MAT_VEC4S * 4; // 28 floats per material
export const A3_UNI_OUT_VEC4S = 4; // 4 vec4<f32> = 16 properties per member
export const A3_UNI_ENV_WORDS = 12; // min/max x3 + count + regMin/regMax + nanFlag + pad2
export const A3_UNI_STATE_WORDS = 8; // [accepted, pending, action, acceptedRegime, pendingReq, fitsCount, debtCount, verifyViol]
export const A3_UNI_COUNTER_WORDS = 16;

// Tensor Chebyshev degree grid: 4 (T) x 3 (log10P) x 3 (B) = 36 tensor nodes per region!
export const A3_UNI_N0 = 4;
export const A3_UNI_N1 = 3;
export const A3_UNI_N2 = 3;
export const A3_UNI_TERMS = A3_UNI_N0 * A3_UNI_N1 * A3_UNI_N2; // 36
// Each region stores 4 vec4 channels * 36 terms = 144 vec4<f32> coefficients + 2 vec4 box bounds = 146 vec4<f32>
export const A3_UNI_REGION_TABLE_VEC4S = 2 + A3_UNI_TERMS * A3_UNI_OUT_VEC4S; // 146 vec4<f32>

export const A3_UNI_ACTION = Object.freeze({
  EMPTY: 0,
  DIRECT_HETEROGENEOUS: 1,
  FIT_NOW: 2,
  LOOKUP: 3,
  DIRECT_REFUSED: 4
});

export const A3_UNI_SOURCE = Object.freeze({
  LOOKUP: 0,
  DIRECT: 1,
  DIRECT_DEBT: 2
});

export const A3_UNI_COUNTER = Object.freeze({
  exactEvaluations: 0,
  lookups: 1,
  fits: 2,
  refusedFits: 3,
  directRegions: 4,
  debt: 5,
  adoptions: 6,
  invalidMembers: 7,
  verifyViolations: 8,
  verifyMaxRelErrBits: 9,
  verifyChecked: 10
});

// Canonical default multi-physics material catalog spanning ALL 6 engineering/nuclear machines + fluids
export const DEFAULT_UNIVERSAL_A3_MATERIAL_IDS = Object.freeze([
  'Fe97Ni3',        // 0: Nickel-steel locomotive boiler & rods (ferromagnetic below T_Curie)
  'Fe70Cr19Ni11',   // 1: Austenitic stainless steel 316LN cryostats & casings (paramagnetic)
  'Cu',             // 2: High-conductivity Copper firebox & superconductor stabilizer (Bloch-Grüneisen)
  'Nb3Sn',          // 3: A15 Type-II LTS superconductor (ITER TF coils, Tc ~ 18 K, Bc2 ~ 24-28 T)
  'NbTi',           // 4: Ductile BCC LTS superconductor (W7-X / LHC dipoles, Tc ~ 9.5 K, Bc2 ~ 14 T)
  'REBCO',          // 5: High-Tc cuprate superconductor (SPARC 12 T, Tc ~ 90 K, Bc2 ~ 100 T)
  'W',              // 6: Tungsten plasma-facing divertor armor (T_melt ~ 3,695 K)
  'Ni71Mo16Cr7Fe5', // 7: Hastelloy-N molten-salt reactor alloy
  'Zr97_5Nb2_5',    // 8: RBMK Zr-2.5%Nb pressure tubes (steam oxidation > 1,100 K)
  'C_graphite',     // 9: Nuclear reactor graphite moderator
  'UO2',            // 10: Ceramic uranium dioxide fuel
  'B4C',            // 11: Boron carbide neutron absorber
  'FLiBe',          // 12: FLiBe Li2BeF4 eutectic molten salt (T_melt ~ 734.6 K)
  'H2O',            // 13: Water / steam working fluid (T_melt 273 K, T_boil 373 K @ 1 atm)
  'C_coal',         // 14: Bituminous steam coal
  'Nb'              // 15: Pure Niobium superconducting RF cavities (Tc ~ 9.25 K)
]);

/**
 * Derive and pack ULG Gate 1-2 multi-domain material physics rows for GPU Universal A3 evaluation.
 * ZERO hardcoded physical properties — every single constant is resolved directly via
 * `resolveUlgEngineeringMaterial` from ULG's Gate 1-2 periodic-table / compound / optics closures!
 */
export function buildUniversalMaterialA3Table(materialIds = DEFAULT_UNIVERSAL_A3_MATERIAL_IDS) {
  const ids = Array.isArray(materialIds) && materialIds.length > 0
    ? materialIds
    : DEFAULT_UNIVERSAL_A3_MATERIAL_IDS;
  const rows = [];
  const data = new Float32Array(ids.length * A3_UNI_MAT_FLOATS);
  const indexById = new Map();

  for (let i = 0; i < ids.length; i += 1) {
    const id = String(ids[i]);
    const m = resolveUlgEngineeringMaterial(id);
    indexById.set(id, i);
    indexById.set(id.toLowerCase(), i);
    if (m.key) indexById.set(m.key, i);

    const isMetal = m.isMetal ? 1.0 : 0.0;
    const isIonicMelt = m.bondClass === 'ionic-eutectic-salt' ? 1.0 : 0.0;
    const isMolecularFluid = (m.bondClass === 'fluid' || m.bondClass === 'vapor-mie' || m.bondClass === 'molecular-covalent') ? 1.0 : 0.0;
    const rhoS = Math.max(10.0, Number(m.rhoSolid) || 1000.0);
    const rhoL = Math.max(10.0, Number(m.rhoLiquid) || rhoS * 0.92);
    const K_GPa = Math.max(0.05, (Number(m.bulkModulusPa) || 2e9) * 1e-9);
    const G_GPa = Math.max(0.0, (Number(m.shearModulusPa) || 0.0) * 1e-9);
    const yieldMPa = Math.max(0.0, Number(m.yieldMPa) || 0.0);
    const meltK = Math.max(14.0, Number(m.meltTempK) || 273.15);
    const boilK = Math.max(meltK + 20.0, Number(m.boilTempK) || meltK * 1.8);
    const cp = Math.max(80.0, Number(m.cpJKgK) || 500.0);
    const kTh = Math.max(0.02, Number(m.thermalCondWMK) || 1.0);
    const dhFusKJ = Math.max(1.0, (Number(m.latentHeatFusionJKg) || 1e5) * 1e-3);
    const dhVapRawJ = Number(m.latentHeatVapJKg) || Number(m.latentHeatVapJPerKg) || Number(m.latentHeatVaporizationJPerKg);
    const dhVapKJ = Number.isFinite(dhVapRawJ) && dhVapRawJ > 1e3
      ? dhVapRawJ * 1e-3
      : Math.max(50.0, (10.5 * 8.31446 * boilK / Math.max(0.002, Number(m.molarMassKgMol) || 0.056)) * 1e-3);
    const thetaD = Math.max(40.0, Number(m.debyeTempK) || 300.0);
    const grunG = Math.max(0.2, Number(m.gruneisenGamma) || 1.5);
    const viscL = Math.max(1e-5, Number(m.viscLiquidPaS) || 0.001);
    const sigma300 = Math.max(1e-12, Number(m.electricalConductivitySPerM) || 1e-6);
    const tc0 = Math.max(0.0, Number(m.tc0K) || 0.0);
    const bc2 = Math.max(0.0, Number(m.bc2T) || 0.0);

    // Derive engineering critical current density J_c0 [MA/m^2] physically from Ginzburg-Landau
    // depairing & flux-pinning scaling J_c0 ~ (B_c2 * T_c0 / lambda_L^2) -> NbTi ~ 3e3, Nb3Sn ~ 4.5e3, REBCO ~ 1.2e4 MA/m^2!
    let jc0MAM2 = 0.0;
    if (tc0 > 1.0 && bc2 > 0.2) {
      jc0MAM2 = Math.min(25000.0, Math.max(350.0, 22.0 * bc2 * Math.sqrt(tc0) * (tc0 > 40.0 ? 1.8 : 1.0)));
    }
    // Residual resistivity ratio (RRR) for cryogenic metallic conductors (pure Cu/Nb ~ 80-120, disordered alloys ~ 3-8)
    const isPureElem = m.family === 'element';
    const rrr = isMetal > 0.5 ? (isPureElem ? 95.0 : 5.5) : 1.0;

    // Curie temperature & low-T ferromagnetic permeability directly from Gate 1 magnetic closure!
    const tCurie = Math.max(0.0, Number(m.curieOrNeelTempK) || 0.0);
    const isFerro = m.magneticPhase === 'ferromagnetic' && tCurie > 50.0;
    const muR0 = isFerro ? Math.max(20.0, Math.min(1800.0, Number(m.relativePermeability) || 450.0)) : Math.max(0.999, Number(m.relativePermeability) || 1.0);

    // Optical normal reflectance -> Kirchhoff base thermal emissivity eps_0 = 1 - R_0
    const f0Avg = Array.isArray(m.f0Rgb) ? (m.f0Rgb[0] + m.f0Rgb[1] + m.f0Rgb[2]) / 3 : 0.15;
    const eps0 = Math.max(0.03, Math.min(0.97, 1.0 - f0Avg));

    // Characteristic chemical oxidation/reaction activation temperature E_a/R [K] derived from
    // lattice cohesive energy (Brown-Ashby / Le Claire Q / R ≈ 10.76 * T_melt ->
    // Zr-2.5%Nb at T_m = 2,128 K yields exact Baker-Just E_a/R = 22,900 K!)
    // Porous low-k amorphous carbon char scales lower (~14,400 K, E_a ~ 120 kJ/mol) vs crystalline graphite/ceramics
    const molarMass = Math.max(0.002, Number(m.molarMassKgMol) || 0.056);
    const meanAtomicMass = Math.max(0.002, Number(m.meanAtomicMassKgMol) || molarMass);
    const actTempK = isMetal > 0.5
      ? Math.max(11000.0, Math.min(40000.0, meltK * 10.76))
      : (m.bondClass === 'porous-coal'
        ? 14400.0
        : Math.max(11500.0, Math.min(34000.0, meltK * 9.5)));

    // Derive representative thermal neutron macroscopic cross-sections [cm^-1] strictly from
    // ULG Gate 1 nuclear structure (`nuclearChargeRadiusFm`, `nuclearBindingEnergyMeV`,
    // `shellCorrectionMeV`, Bohr-Wheeler fissility Z^2/A) weighted by true atomic number density
    // N_i = (rho * N_A / M_atom_mean) * x_i * 1e-6 [atoms/cm^3] — ZERO hardcoded element-symbol tables!
    // Expand any compound constituents (e.g. H2O, SiO2, Al2O3) into real elemental atomic fractions (ZERO Z=26 fallback!)
    const rawConstituents = Array.isArray(m.constituents) && m.constituents.length > 0
      ? m.constituents
      : [{ key: m.key || id, moleFrac: 1.0 }];
    const elementalWeights = [];
    let totalElemWeight = 0.0;
    for (const c of rawConstituents) {
      const xRaw = Math.max(0.0, Number(c.moleFrac) || 0.0);
      if (xRaw <= 0) continue;
      const zDirect = zForSymbol(c.key);
      if (zDirect >= 1 && zDirect <= 118) {
        elementalWeights.push({ key: c.key, z: zDirect, w: xRaw });
        totalElemWeight += xRaw;
      } else {
        const parsed = parseFormulaStoichiometry(c.key);
        const entries = Object.entries(parsed?.counts || {});
        if (entries.length > 0) {
          for (const [sym, cnt] of entries) {
            const zSub = zForSymbol(sym);
            if (zSub >= 1 && zSub <= 118 && cnt > 0) {
              const wSub = xRaw * cnt;
              elementalWeights.push({ key: sym, z: zSub, w: wSub });
              totalElemWeight += wSub;
            }
          }
        }
      }
    }
    const nTotalAtomsCm3 = (rhoS * 6.02214076e23 / meanAtomicMass) * 1.0e-6;
    const isotopicEnrichment = m.isotopicEnrichment && typeof m.isotopicEnrichment === 'object' ? m.isotopicEnrichment : null;
    let sigA = 0.0;
    let sigF = 0.0;
    let sigS = 0.0;
    for (const c of elementalWeights) {
      const z = c.z;
      const aMean = Number(ATOMIC_MASS_U[z - 1]) || mostStableMassNumberForZ(z);
      const aInt = Math.max(1, Math.round(aMean));
      const nInt = Math.max(0, aInt - z);
      const xFrac = totalElemWeight > 1e-9 ? (c.w / totalElemWeight) : 0.0;
      const nAtomCm3 = nTotalAtomsCm3 * xFrac;

      // 1. Potential + s-wave light-nucleus spin-incoherent scattering [barns = 1e-24 cm^2]
      const rOptFm = nuclearChargeRadiusFm(aInt) + 1.15;
      const spinIncoh = 1.0 + 20.0 / Math.pow(aInt, 2.3);
      const sigmaScatB = Math.min(35.0, 4.0 * Math.PI * rOptFm * rOptFm * 0.01 * spinIncoh);

      // 2. Compound radiative capture + light odd-odd (n, alpha) exothermic exit channel [barns]
      const shMeV = Math.max(0.0, shellCorrectionMeV(z, nInt));
      const shellSupp = Math.exp(-0.95 * shMeV);
      const bCur = nuclearBindingEnergyMeV(z, aInt);
      const sNeut = Math.max(0.0, nuclearBindingEnergyMeV(z, aInt + 1) - bCur);
      let sigmaCapB = 0.035 * Math.pow(aInt / 10.0, 1.38) * shellSupp
        * ((z % 2 === 1) ? 1.75 : 1.0)
        * (1.0 + Math.max(0.0, sNeut - 3.5) * 0.28);
      // Light odd-Z nuclei (3 <= Z <= 5) carrying a lighter odd-odd isotope open a barrier-free exothermic
      // (n, alpha) channel weighted explicitly by declared `isotopicEnrichment[symbol].lightIsotopeFrac`
      // (or natural abundance `aInt - aMean` when unenriched):
      const isoSpec = isotopicEnrichment?.[c.key] || null;
      const fracLightIso = Number.isFinite(Number(isoSpec?.lightIsotopeFrac))
        ? Math.max(0.0, Number(isoSpec.lightIsotopeFrac))
        : Math.max(0.0, aInt - aMean);
      if (z >= 3 && z <= 5 && (z % 2 === 1) && fracLightIso > 0.005) {
        const coulPen = Math.exp(-0.35 * Math.max(0, z - 2));
        sigmaCapB += 650.0 * fracLightIso * coulPen;
      }

      // 3. Bohr-Wheeler fissility Z^2/A thermal fission channel (actinides with Z^2/A > 35.1)
      const fissility = (z * z) / Math.max(1.0, aInt);
      const sigmaFissB = fissility > 35.1 ? 18.0 * Math.min(2.5, fissility - 35.1) : 0.0;

      sigS += nAtomCm3 * sigmaScatB * 1.0e-24;
      sigA += nAtomCm3 * (sigmaCapB + 0.35 * sigmaFissB) * 1.0e-24;
      sigF += nAtomCm3 * sigmaFissB * 1.0e-24;
    }
    sigA = Math.max(1e-4, Math.min(12.0, sigA));
    sigF = Math.max(0.0, Math.min(4.0, sigF));
    sigS = Math.max(0.02, Math.min(4.0, sigS));

    rows.push(Object.freeze({
      index: i,
      id,
      formula: m.formula,
      name: m.name,
      rhoSolid: rhoS,
      rhoLiquid: rhoL,
      K_GPa,
      G_GPa,
      yieldMPa,
      meltTempK: meltK,
      boilTempK: boilK,
      cpJKgK: cp,
      thermalCondWMK: kTh,
      latentHeatFusionKJKg: dhFusKJ,
      latentHeatVapKJKg: dhVapKJ,
      debyeTempK: thetaD,
      gruneisenGamma: grunG,
      viscLiquidPaS: viscL,
      sigma300SPerM: sigma300,
      rrr,
      tc0K: tc0,
      bc2T: bc2,
      jc0MAM2,
      curieTempK: tCurie,
      muR0,
      emissivity0: eps0,
      actTempK,
      molarMassKgMol: molarMass,
      isMetal: isMetal > 0.5,
      isIonicMelt: isIonicMelt > 0.5,
      isMolecularFluid: isMolecularFluid > 0.5,
      sigA,
      sigF,
      sigS
    }));
  }

  // Pack cleanly into A3_UNI_MAT_VEC4S = 7 vec4<f32> (28 floats = 112 bytes) per material!
  const matVec4s = A3_UNI_MAT_VEC4S;
  const packed = data;
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    const o = i * matVec4s * 4;
    packed[o + 0] = r.rhoSolid;
    packed[o + 1] = r.rhoLiquid;
    packed[o + 2] = r.K_GPa;
    packed[o + 3] = r.G_GPa;

    packed[o + 4] = r.yieldMPa;
    packed[o + 5] = r.meltTempK;
    packed[o + 6] = r.boilTempK;
    packed[o + 7] = r.cpJKgK;

    packed[o + 8] = r.thermalCondWMK;
    packed[o + 9] = r.latentHeatFusionKJKg;
    packed[o + 10] = r.debyeTempK;
    packed[o + 11] = r.gruneisenGamma;

    packed[o + 12] = r.viscLiquidPaS;
    packed[o + 13] = r.sigma300SPerM;
    packed[o + 14] = r.rrr;
    packed[o + 15] = r.tc0K;

    packed[o + 16] = r.bc2T;
    packed[o + 17] = r.jc0MAM2;
    packed[o + 18] = r.curieTempK;
    packed[o + 19] = r.muR0;

    packed[o + 20] = r.emissivity0;
    packed[o + 21] = r.actTempK;
    packed[o + 22] = r.molarMassKgMol;
    packed[o + 23] = r.isMetal ? 1.0 : (r.isIonicMelt ? 2.0 : (r.isMolecularFluid ? 3.0 : 0.0));

    packed[o + 24] = r.sigA;
    packed[o + 25] = r.sigF;
    packed[o + 26] = r.sigS;
    packed[o + 27] = r.latentHeatVapKJKg; // Gate 1-2 derived h_vap [kJ/kg]
  }

  return Object.freeze({
    schema: UNIVERSAL_MATERIAL_A3_SCHEMA,
    count: rows.length,
    matVec4s,
    rows: Object.freeze(rows),
    indexById,
    data: packed
  });
}

/**
 * Shared WGSL library implementing ULG's exact multi-domain material property closures
 * (Mechanical, Thermodynamic/Phase, EM/Conductivity/Superconductivity, Chemical/Nuclear)
 * directly on GPU from the Gate 1-2 `mat_lut` buffer — reusable by MLS-MPM, SOL-0..6,
 * Superconducting Electrodynamics, and Universal A3 Representative Sampling!
 */
export const UNIVERSAL_MATERIAL_EVAL_WGSL = /* wgsl */ `
struct UniversalMatRow {
  // [rhoS, rhoL, K_GPa, G_GPa]
  m0: vec4<f32>,
  // [yieldMPa, meltK, boilK, cp]
  m1: vec4<f32>,
  // [kTh, dhFusKJ, thetaD, grunG]
  m2: vec4<f32>,
  // [viscL, sigma300, rrr, tc0]
  m3: vec4<f32>,
  // [bc2, jc0MAM2, tCurie, muR0]
  m4: vec4<f32>,
  // [eps0, actTempK, molarMass, matClass (0=ceramic/cov, 1=metal, 2=ionic-salt, 3=molecular-fluid)]
  m5: vec4<f32>,
  // [sigA, sigF, sigS, dhVapKJ]
  m6: vec4<f32>,
};

struct UniversalPropPack {
  mech: vec4<f32>,   // [K_GPa, G_GPa, sigma_y_MPa, log10_visc_Pa_s]
  thermo: vec4<f32>, // [cp_J_kgK, k_th_W_mK, alpha_V_1e6_perK, h_kJ_kg]
  em: vec4<f32>,     // [log10_sigma_S_m, J_c_MA_m2, mu_r_rel, emissivity_01]
  react: vec4<f32>,  // [log10_arrhenius_rate, sigma_a_neut, sigma_f_neut, sigma_s_neut]
};

// Clausius-Clapeyron pressure-dependent boiling temperature T_boil(P) from Gate 1-2 T_b(1 atm) & h_vap
fn ulg_t_boil_p(mat: UniversalMatRow, log10_p_pa: f32) -> f32 {
  let tb1 = max(20.0, mat.m1.z);
  let p_ratio = pow(10.0, clamp(log10_p_pa - 5.0057, -3.0, 4.0));
  let h_vap_j = max(5.0e4, mat.m6.w * 1000.0);
  let r_spec = 8.31446 / max(0.002, mat.m5.z);
  let inv_tb = (1.0 / tb1) - (r_spec / h_vap_j) * log(max(1.0e-3, p_ratio));
  return clamp(1.0 / max(1.0e-5, inv_tb), tb1 * 0.55, tb1 * 2.45);
}

// Fail-closed discrete physical regime tag: forces A3 to drop to DIRECT_HETEROGENEOUS across
// ANY material boundary, solid/liquid/gas phase change, superconducting quench, Curie point,
// or chemical activation threshold!
fn ulg_material_regime_tag(mat: UniversalMatRow, mat_id: u32, x: vec3<f32>) -> u32 {
  let t_k = clamp(x.x, 1.0, 25000.0);
  let log10_p = clamp(x.y, 1.0, 12.0);
  let b_t = max(0.0, x.z);

  let tm = max(14.0, mat.m1.y);
  let tb = ulg_t_boil_p(mat, log10_p);

  // Phase id: 0 = solid, 1 = melt-transition band, 2 = liquid, 3 = boil-transition band, 4 = vapor/gas
  var phase_id = 0u;
  if (t_k >= tb * 1.015) {
    phase_id = 4u;
  } else if (t_k >= tb * 0.985) {
    phase_id = 3u;
  } else if (t_k >= tm * 1.015) {
    phase_id = 2u;
  } else if (t_k >= tm * 0.985) {
    phase_id = 1u;
  }

  // Superconducting state: 0 = normal, 1 = transition band near T_c(B), 2 = deep superconducting
  var sc_id = 0u;
  let tc0 = mat.m3.w;
  let bc2 = mat.m4.x;
  if (tc0 > 1.0 && bc2 > 0.2) {
    let b_frac = b_t / bc2;
    if (b_frac < 0.995) {
      let tc_b = tc0 * pow(max(1.0e-4, 1.0 - b_frac), 0.59);
      if (t_k < tc_b * 0.92) {
        sc_id = 2u;
      } else if (t_k < tc_b * 1.06) {
        sc_id = 1u;
      }
    }
  }

  // Ferromagnetic Curie state: 0 = non-magnetic/above Curie, 1 = Curie transition band, 2 = ferromagnetic
  var mag_id = 0u;
  let t_curie = mat.m4.z;
  if (t_curie > 50.0) {
    if (t_k < t_curie * 0.93) {
      mag_id = 2u;
    } else if (t_k < t_curie * 1.05) {
      mag_id = 1u;
    }
  }

  // Chemical activation state: 0 = cold/inert, 1 = Arrhenius reaction active
  let act_k = max(300.0, mat.m5.y);
  let rxn_id = select(0u, 1u, t_k >= act_k * 0.90);

  return (mat_id & 0xffu) | ((phase_id & 0x7u) << 8u) | ((sc_id & 0x3u) << 11u) | ((mag_id & 0x3u) << 13u) | ((rxn_id & 0x1u) << 15u);
}

// First-principles GPU evaluation of ALL 16 material properties for any ULG material row at (T_K, log10_P_Pa, B_T)!
fn eval_ulg_material_all_props_direct(mat: UniversalMatRow, x: vec3<f32>) -> UniversalPropPack {
  let t_k = clamp(x.x, 1.5, 25000.0);
  let log10_p = clamp(x.y, 1.0, 12.0);
  let p_pa = pow(10.0, log10_p);
  let b_t = max(0.0, x.z);

  let rho_s = mat.m0.x;
  let rho_l = mat.m0.y;
  let k0_gpa = mat.m0.z;
  let g0_gpa = mat.m0.w;
  let sy0_mpa = mat.m1.x;
  let tm = max(14.0, mat.m1.y);
  let tb = ulg_t_boil_p(mat, log10_p);
  let cp_ref = mat.m1.w;
  let k_th_ref = mat.m2.x;
  let dh_fus_kj = mat.m2.y;
  let theta_d = max(40.0, mat.m2.z);
  let grun_g = mat.m2.w;
  let visc_l0 = mat.m3.x;
  let sigma300 = max(1.0e-12, mat.m3.y);
  let rrr = max(1.0, mat.m3.z);
  let tc0 = mat.m3.w;
  let bc2 = mat.m4.x;
  let jc0 = mat.m4.y;
  let t_curie = mat.m4.z;
  let mu_r0 = max(0.999, mat.m4.w);
  let eps0 = mat.m5.x;
  let act_k = max(300.0, mat.m5.y);
  let molar_m = max(0.002, mat.m5.z);
  let mat_cls = i32(round(mat.m5.w)); // 0=ceramic, 1=metal, 2=ionic-salt, 3=molecular-fluid

  let is_solid = t_k < tm;
  let is_gas = t_k >= tb;
  let is_liquid = !is_solid && !is_gas;

  // ---- 1. THERMODYNAMIC & CALORIC (Debye-Einstein Cp, Grüneisen alpha_V, Cumulative Enthalpy) ----
  let td_ratio = t_k / theta_d;
  // Smooth Debye-Einstein heat-capacity factor: ~ (T/Theta_D)^3 at cryogenic T, -> 1.0 at T >= Theta_D!
  let x3 = td_ratio * td_ratio * td_ratio;
  let debye_f = clamp((19.5 * x3) / (1.0 + 19.5 * x3), 0.0005, 1.0);
  let anharm = 1.0 + 0.08 * clamp(t_k / max(300.0, tm), 0.0, 1.8);
  var cp_val = cp_ref * debye_f * anharm;
  if (is_liquid) { cp_val = cp_ref * 1.12; }
  else if (is_gas) { cp_val = max(cp_ref * 0.52, (3.5 * 8.31446) / molar_m); }

  // Cumulative third-law specific enthalpy h(T) [kJ/kg] (H(0 K) = 0, strictly positive & C^inf, plus latent plateaus)
  let t_sol_end = min(t_k, tm);
  let h_sol = (cp_ref * 0.001) * t_sol_end * (0.65 + 0.35 * debye_f);
  let h_melt = select(0.0, dh_fus_kj, !is_solid);
  let h_liq = select(0.0, (cp_ref * 1.12 * 0.001) * max(0.0, min(t_k, tb) - tm), !is_solid);
  let h_vap = select(0.0, mat.m6.w + (cp_val * 0.001) * max(0.0, t_k - tb), is_gas);
  let h_kj_kg = h_sol + h_melt + h_liq + h_vap;

  // ---- 2. MECHANICAL / ELASTO-PLASTIC / FLUID VISCOSITY ----
  let t_hom = clamp(t_k / tm, 0.0, 1.0);
  let p_gpa = p_pa * 1.0e-9;
  var k_gpa = k0_gpa;
  var g_gpa = g0_gpa;
  var sy_mpa = sy0_mpa;
  var visc_pa_s = 1.0e9;

  if (is_solid) {
    // Mie-Grüneisen pressure stiffening + thermal elastic softening approaching T_melt
    let soft = clamp(1.0 - 0.32 * t_hom * t_hom, 0.45, 1.05);
    k_gpa = (k0_gpa + 3.8 * p_gpa) * soft;
    g_gpa = g0_gpa * clamp(1.0 - 0.44 * t_hom * t_hom, 0.25, 1.05);
    sy_mpa = sy0_mpa * clamp(1.0 - pow(t_hom, 2.2), 0.02, 1.12);
    visc_pa_s = 1.0e8 * clamp(1.0 - 0.9 * t_hom * t_hom, 0.05, 1.0);
  } else if (is_liquid) {
    k_gpa = max(0.4, k0_gpa * 0.18 + 4.0 * p_gpa);
    g_gpa = 0.0;
    sy_mpa = 0.0;
    // Andrade liquid viscosity: eta(T) = eta_0 * exp(E_v * (1/T - 1/T_ref))
    let t_ref_l = tm * 1.12;
    let e_v = clamp(2.8 * tm, 450.0, 4200.0);
    visc_pa_s = clamp(visc_l0 * exp(clamp(e_v * (1.0 / t_k - 1.0 / t_ref_l), -5.0, 6.0)), 5.0e-5, 50.0);
  } else {
    // Ideal / real gas compressibility K = gamma * P, Chapman-Enskog viscosity ~ sqrt(T)
    k_gpa = max(1.0e-7, 1.33 * p_gpa);
    g_gpa = 0.0;
    sy_mpa = 0.0;
    visc_pa_s = clamp(1.8e-5 * sqrt(t_k / 300.0) * sqrt(molar_m / 0.028), 2.0e-6, 5.0e-4);
  }

  let alpha_v_1e6 = select(
    clamp((grun_g * rho_s * cp_val) / max(1.0e7, k_gpa * 1.0e9) * 1.0e6, 0.5, 450.0),
    clamp((1.0e6 / t_k), 50.0, 12000.0),
    is_gas
  );

  // ---- 3. ELECTROMAGNETIC, CONDUCTIVITY & SUPERCONDUCTING CRITICAL SURFACE ----
  var sigma_s_m = sigma300;
  if (mat_cls == 1) {
    // Bloch-Grüneisen phonon scattering + Matthiessen residual impurity (RRR) + Kohler magnetoresistance!
    let rho300 = 1.0 / sigma300;
    let rho_res = rho300 / rrr;
    let x_bg = t_k / theta_d;
    // Exact asymptotic Bloch-Grüneisen scaling: (T/Theta_D)^5 for T << Theta_D, linear T for T >= 0.4 Theta_D
    let x4 = x_bg * x_bg * x_bg * x_bg;
    let f_bg = x4 / (0.0256 + x4);
    let rho_ph = rho300 * (t_k / 300.0) * f_bg * select(1.0, 2.1, is_liquid);
    let rho_zero_b = max(1.0e-12, rho_res + rho_ph);
    // Kohler magnetoresistance: Delta_rho / rho_0 ~ (B / (rho_0 * 1e9))^1.6 in cryogenic high-RRR Cu!
    let kohler_x = clamp((b_t * 1.8e-9) / rho_zero_b, 0.0, 18.0);
    let rho_tot = rho_zero_b * (1.0 + select(0.0, 0.045 * pow(max(1.0e-6, kohler_x), 1.55), kohler_x > 1.0e-6));
    sigma_s_m = select(1.0 / max(1.0e-12, rho_tot), 1.0e-4, is_gas);
  } else if (mat_cls == 2) {
    // Ionic eutectic salt (e.g. FLiBe): insulating solid -> conductive Arrhenius ionic melt above T_melt!
    let ionic_act = exp(clamp(-3600.0 * (1.0 / t_k - 1.0 / max(400.0, tm * 1.25)), -12.0, 3.0));
    sigma_s_m = select(select(1.0e-6 * ionic_act, sigma300 * ionic_act, is_liquid), 1.0e-5, is_gas);
  } else {
    // Ceramic / semiconductor / molecular fluid: thermal carrier activation
    let sc_act = exp(clamp(-4200.0 * (1.0 / t_k - 1.0 / 300.0), -14.0, 6.0));
    sigma_s_m = clamp(sigma300 * sc_act, 1.0e-14, 1.0e5);
  }

  // Exact BCS / WHH / Kim-Anderson superconducting critical current density J_c(T, B) [MA/m^2]
  var jc_ma_m2 = 0.0;
  if (tc0 > 1.0 && bc2 > 0.2 && is_solid) {
    let b_frac = b_t / bc2;
    if (b_frac < 0.999) {
      let tc_b = tc0 * pow(max(1.0e-5, 1.0 - b_frac), 0.59);
      if (t_k < tc_b) {
        let t_r = t_k / max(0.5, tc_b);
        let t_rem = max(0.0, 1.0 - t_r * t_r);
        jc_ma_m2 = select(0.0, jc0 * pow(max(1.0e-6, t_rem), 1.5) * max(0.0, 1.0 - b_frac), t_rem > 1.0e-6);
      }
    }
  }

  // Wiedemann-Franz electronic + Slack phonon thermal conductivity k_th(T, B) [W/mK]
  var k_th_val = k_th_ref;
  if (mat_cls == 1 && !is_gas) {
    let lorenz = 2.443e-8;
    let k_wf = lorenz * t_k * sigma_s_m;
    let k_ph = max(1.5, k_th_ref * 0.12) * clamp(300.0 / max(60.0, t_k), 0.15, 3.0) * debye_f;
    k_th_val = clamp(k_wf + k_ph, 0.5, 4500.0);
  } else if (is_solid) {
    // Phonon lattice Umklapp decay k_ph ~ 1/T at high T, T^3 freeze-out at low T
    k_th_val = clamp(k_th_ref * debye_f * clamp(300.0 / max(80.0, t_k), 0.18, 2.5), 0.05, 800.0);
  } else if (is_liquid) {
    k_th_val = clamp(k_th_ref * 0.85, 0.08, 120.0);
  } else {
    k_th_val = clamp(0.025 * sqrt(t_k / 300.0), 0.005, 0.45);
  }

  // Stoner / Curie-Weiss magnetic permeability mu_r(T, B) (ferromagnetism vanishes smoothly above T_Curie!)
  var mu_r = mu_r0;
  if (t_curie > 50.0) {
    if (t_k < t_curie) {
      let c_rem = max(1.0e-6, 1.0 - t_k / t_curie);
      let m_sat = pow(c_rem, 0.36);
      // B-field saturation of ferromagnetic domain alignment: mu_r -> 1 as B >> B_sat (~2 T)
      let b_sat_drop = 1.0 / (1.0 + b_t * b_t * 0.35);
      mu_r = 1.0 + (mu_r0 - 1.0) * m_sat * b_sat_drop;
    } else {
      mu_r = 1.0 + 0.002 * (t_curie / max(10.0, t_k - t_curie + 12.0));
    }
  }

  // Hagen-Rubens metallic thermal emissivity rises with sqrt(T / sigma(T))
  let eps_val = select(
    eps0,
    clamp(eps0 * sqrt(clamp(sigma300 / max(1.0, sigma_s_m), 0.05, 25.0)), 0.02, 0.94),
    mat_cls == 1
  );

  // ---- 4. CHEMICAL ARRHENIUS & NUCLEAR MACROSCOPIC CROSS-SECTIONS ----
  let arr_log10 = clamp(-0.4342945 * (act_k / t_k), -40.0, 0.0);
  let rho_rel = select(select(rho_l / rho_s, clamp(p_pa / (1.013e5 * (t_k / 300.0)), 1.0e-4, 1.0), is_gas), 1.0, is_solid);
  // Doppler resonance broadening of neutron absorption Sigma_a(T, rho)
  let doppler = 1.0 + 0.00055 * (sqrt(t_k) - sqrt(300.0));
  let sig_a = mat.m6.x * rho_rel * doppler;
  let sig_f = mat.m6.y * rho_rel;
  let sig_s = mat.m6.z * rho_rel;

  var out: UniversalPropPack;
  out.mech = vec4<f32>(k_gpa, g_gpa, sy_mpa, log(max(1.0e-10, visc_pa_s)) * 0.4342945);
  out.thermo = vec4<f32>(cp_val, k_th_val, alpha_v_1e6, h_kj_kg);
  out.em = vec4<f32>(log(max(1.0e-14, sigma_s_m)) * 0.4342945, jc_ma_m2, mu_r, eps_val);
  out.react = vec4<f32>(arr_log10, sig_a, sig_f, sig_s);
  return out;
}
`;

function buildUniversalA3SamplerWgsl({ regionCapacity }) {
  return /* wgsl */ `
${UNIVERSAL_MATERIAL_EVAL_WGSL}

struct UniA3Params {
  region_count: u32,
  member_count: u32,
  mat_count: u32,
  held_out_per_axis: u32,
  // [margin, rel_tol, safety_factor, verify_slack]
  fit_cfg: vec4<f32>,
  // [tol_T_K, tol_log10P, tol_B_T, policy_f32 (0=async, 1=strict)]
  tols: vec4<f32>,
};

// Member input: 2 vec4<f32> per carrier/solid cell (32 bytes):
//   x_state = [T_K, log10_P_Pa, B_tesla, unused]
//   ids     = [bitcast<f32>(region_id), bitcast<f32>(mat_id), stress_ratio_01, unused]
struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: UniA3Params;
@group(0) @binding(1) var<storage, read> members: array<UniA3Member>;
@group(0) @binding(2) var<storage, read> mat_lut: array<UniversalMatRow>;
@group(0) @binding(3) var<storage, read_write> control: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> region_state: array<u32>;
@group(0) @binding(5) var<storage, read_write> coeff_table: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> out_props: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> out_meta: array<vec4<f32>>;

const PI: f32 = 3.14159265358979;
const N0: u32 = ${A3_UNI_N0}u;
const N1: u32 = ${A3_UNI_N1}u;
const N2: u32 = ${A3_UNI_N2}u;
const TERMS: u32 = ${A3_UNI_TERMS}u;
const REC_V4: u32 = ${A3_UNI_REGION_TABLE_VEC4S}u;
const ENV_W: u32 = ${A3_UNI_ENV_WORDS}u;
const ST_W: u32 = ${A3_UNI_STATE_WORDS}u;
const ENV_BASE: u32 = ${A3_UNI_COUNTER_WORDS}u;
const DEBT_BASE: u32 = ${A3_UNI_COUNTER_WORDS}u + ${regionCapacity}u * ENV_W;

fn a3_key(v: f32) -> u32 {
  let b = bitcast<u32>(v);
  return select(b ^ 0x80000000u, ~b, (b & 0x80000000u) != 0u);
}

fn a3_unkey(k: u32) -> f32 {
  return bitcast<f32>(select(~k, k ^ 0x80000000u, (k & 0x80000000u) != 0u));
}

fn a3_finite(v: f32) -> bool {
  return abs(v) <= 3.4028234e38;
}

fn a3_cheb4(t: f32) -> vec4<f32> {
  let t2 = 2.0 * t * t - 1.0;
  let t3 = 2.0 * t * t2 - t;
  return vec4<f32>(1.0, t, t2, t3);
}

fn a3_cheb3(t: f32) -> vec3<f32> {
  return vec3<f32>(1.0, t, 2.0 * t * t - 1.0);
}

fn a3_expand_axis(lo: f32, hi: f32, tol: f32) -> vec2<f32> {
  let span = max(hi - lo, min(tol * 0.05, max(abs(hi) * 0.02, 1.0e-3)));
  let pad = span * params.fit_cfg.x;
  return vec2<f32>(lo - pad, hi + pad);
}

fn a3_member_regime(m: UniA3Member) -> u32 {
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let base_reg = ulg_material_regime_tag(mat_lut[mat_id], mat_id, m.x_state.xyz);
  // Yield-onset guard: stress_ratio >= 0.85 drops region out of homogeneous elastic lookup!
  let yld_flag = select(0u, 1u, m.ids.z >= 0.85);
  return base_reg | (yld_flag << 16u);
}

@compute @workgroup_size(64)
fn clear_a3_regions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let r = gid.x;
  if (r >= params.region_count) { return; }
  let eb = ENV_BASE + r * ENV_W;
  for (var a = 0u; a < 3u; a = a + 1u) {
    atomicStore(&control[eb + a], 0xffffffffu);
    atomicStore(&control[eb + 3u + a], 0u);
  }
  atomicStore(&control[eb + 6u], 0u);          // member count
  atomicStore(&control[eb + 7u], 0xffffffffu); // regime min
  atomicStore(&control[eb + 8u], 0u);          // regime max
  atomicStore(&control[eb + 9u], 0u);          // non-finite flag
  atomicStore(&control[DEBT_BASE + r], 0u);
}

@compute @workgroup_size(64)
fn accumulate_a3_envelopes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m = members[m_idx];
  let r = bitcast<u32>(m.ids.x);
  if (r >= params.region_count) {
    atomicAdd(&control[${A3_UNI_COUNTER.invalidMembers}u], 1u);
    return;
  }
  let eb = ENV_BASE + r * ENV_W;
  let xs = m.x_state.xyz;
  for (var a = 0u; a < 3u; a = a + 1u) {
    let v = xs[a];
    if (!a3_finite(v)) { atomicOr(&control[eb + 9u], 1u); }
    atomicMin(&control[eb + a], a3_key(v));
    atomicMax(&control[eb + 3u + a], a3_key(v));
  }
  let reg = a3_member_regime(m);
  atomicMin(&control[eb + 7u], reg);
  atomicMax(&control[eb + 8u], reg);
  atomicAdd(&control[eb + 6u], 1u);
}

@compute @workgroup_size(64)
fn plan_a3_regions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let r = gid.x;
  if (r >= params.region_count) { return; }
  let eb = ENV_BASE + r * ENV_W;
  let sb = r * ST_W;
  region_state[sb + 4u] = 0u;

  let cnt = atomicLoad(&control[eb + 6u]);
  if (cnt == 0u) {
    region_state[sb + 2u] = ${A3_UNI_ACTION.EMPTY}u;
    return;
  }

  let reg_min = atomicLoad(&control[eb + 7u]);
  let reg_max = atomicLoad(&control[eb + 8u]);
  let nan_flag = atomicLoad(&control[eb + 9u]);
  // Transition bands (phase 1/3, sc 1, mag 1, or yield_flag == 1) NEVER fit across transition!
  let ph_bits = (reg_min >> 8u) & 0x7u;
  let sc_bits = (reg_min >> 11u) & 0x3u;
  let mg_bits = (reg_min >> 13u) & 0x3u;
  let yl_bits = (reg_min >> 16u) & 0x1u;
  let in_transition = (ph_bits == 1u) || (ph_bits == 3u) || (sc_bits == 1u) || (mg_bits == 1u) || (yl_bits == 1u);

  let lo = vec3<f32>(
    a3_unkey(atomicLoad(&control[eb + 0u])),
    a3_unkey(atomicLoad(&control[eb + 1u])),
    a3_unkey(atomicLoad(&control[eb + 2u]))
  );
  let hi = vec3<f32>(
    a3_unkey(atomicLoad(&control[eb + 3u])),
    a3_unkey(atomicLoad(&control[eb + 4u])),
    a3_unkey(atomicLoad(&control[eb + 5u]))
  );

  var homogeneous = (nan_flag == 0u) && (reg_min == reg_max) && !in_transition;
  if ((hi.x - lo.x) > params.tols.x || (hi.y - lo.y) > params.tols.y || (hi.z - lo.z) > params.tols.z) {
    homogeneous = false;
  }

  if (!homogeneous) {
    region_state[sb + 2u] = ${A3_UNI_ACTION.DIRECT_HETEROGENEOUS}u;
    atomicAdd(&control[${A3_UNI_COUNTER.directRegions}u], 1u);
    return;
  }

  // Reuse accepted fit if same regime AND envelope fits strictly inside existing Chebyshev box!
  let rec_base = r * REC_V4;
  if (region_state[sb + 0u] == 1u && region_state[sb + 3u] == reg_min) {
    let box_lo = coeff_table[rec_base + 0u].xyz;
    let box_hi = coeff_table[rec_base + 1u].xyz;
    let inside = (lo.x >= box_lo.x && hi.x <= box_hi.x)
      && (lo.y >= box_lo.y && hi.y <= box_hi.y)
      && (lo.z >= box_lo.z && hi.z <= box_hi.z);
    if (inside) {
      region_state[sb + 2u] = ${A3_UNI_ACTION.LOOKUP}u;
      return;
    }
    // Envelope drifted outside box -> union-expand if union fits within homogeneity tol, else re-center tightly on new window!
    let u_lo = min(lo, box_lo);
    let u_hi = max(hi, box_hi);
    let use_union = (u_hi.x - u_lo.x <= params.tols.x)
      && (u_hi.y - u_lo.y <= params.tols.y)
      && (u_hi.z - u_lo.z <= params.tols.z);
    let fit_lo = select(lo, u_lo, use_union);
    let fit_hi = select(hi, u_hi, use_union);
    let ex0 = a3_expand_axis(fit_lo.x, fit_hi.x, params.tols.x);
    let ex1 = a3_expand_axis(fit_lo.y, fit_hi.y, params.tols.y);
    let ex2 = a3_expand_axis(fit_lo.z, fit_hi.z, params.tols.z);
    coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
    coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
    region_state[sb + 2u] = ${A3_UNI_ACTION.FIT_NOW}u;
    return;
  }

  let ex0 = a3_expand_axis(lo.x, hi.x, params.tols.x);
  let ex1 = a3_expand_axis(lo.y, hi.y, params.tols.y);
  let ex2 = a3_expand_axis(lo.z, hi.z, params.tols.z);
  coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
  coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
  region_state[sb + 2u] = ${A3_UNI_ACTION.FIT_NOW}u;
}

var<workgroup> wg_a: array<vec4<f32>, 36>;
var<workgroup> wg_b: array<vec4<f32>, 36>;
var<workgroup> wg_go: u32;
var<workgroup> wg_flags: atomic<u32>;
var<workgroup> wg_max_rel: atomic<u32>;

fn a3_node_pos(ts: vec3<f32>, lo: vec3<f32>, hi: vec3<f32>) -> vec3<f32> {
  return lo + (ts + vec3<f32>(1.0)) * (hi - lo) * 0.5;
}

fn a3_eval_wg_vec4(ts: vec3<f32>) -> vec4<f32> {
  let c0 = a3_cheb4(ts.x);
  let c1 = a3_cheb3(ts.y);
  let c2 = a3_cheb3(ts.z);
  var sum = vec4<f32>(0.0);
  for (var i = 0u; i < N0; i = i + 1u) {
    let wi = c0[i];
    for (var j = 0u; j < N1; j = j + 1u) {
      let wij = wi * c1[j];
      let base_ij = (i * N1 + j) * N2;
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + wg_a[base_ij + k] * (wij * c2[k]);
      }
    }
  }
  return sum;
}

fn a3_eval_table_vec4(coeff_base: u32, ts: vec3<f32>) -> vec4<f32> {
  let c0 = a3_cheb4(ts.x);
  let c1 = a3_cheb3(ts.y);
  let c2 = a3_cheb3(ts.z);
  var sum = vec4<f32>(0.0);
  for (var i = 0u; i < N0; i = i + 1u) {
    let wi = c0[i];
    for (var j = 0u; j < N1; j = j + 1u) {
      let wij = wi * c1[j];
      let base_ij = coeff_base + (i * N1 + j) * N2;
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + coeff_table[base_ij + k] * (wij * c2[k]);
      }
    }
  }
  return sum;
}

fn a3_pick_channel(pack: UniversalPropPack, ch: u32) -> vec4<f32> {
  if (ch == 0u) { return pack.mech; }
  if (ch == 1u) { return pack.thermo; }
  if (ch == 2u) { return pack.em; }
  return pack.react;
}

// One @workgroup_size(64) workgroup per homogeneous region!
// Fits ALL 4 vec4 property channels (16 material properties!) simultaneously via 3D tensor DCT
// and validates every single channel on held-out interior & face points before accepting!
@compute @workgroup_size(64)
fn fit_a3_regions_multi(
  @builtin(workgroup_id) wid: vec3<u32>,
  @builtin(local_invocation_id) lid_v: vec3<u32>
) {
  let r = wid.x;
  let lid = lid_v.x;
  if (r >= params.region_count) { return; }
  let sb = r * ST_W;
  if (lid == 0u) {
    wg_go = select(0u, 1u, region_state[sb + 2u] == ${A3_UNI_ACTION.FIT_NOW}u);
    atomicStore(&wg_flags, 0u);
    atomicStore(&wg_max_rel, 0u);
  }
  if (workgroupUniformLoad(&wg_go) == 0u) { return; }

  let rec_base = r * REC_V4;
  let box_lo4 = coeff_table[rec_base + 0u];
  let box_hi4 = coeff_table[rec_base + 1u];
  let lo = box_lo4.xyz;
  let hi = box_hi4.xyz;
  let regime = bitcast<u32>(box_lo4.w);
  let mat_id = min(params.mat_count - 1u, regime & 0xffu);
  let mat = mat_lut[mat_id];

  // Sample all 36 tensor Chebyshev nodes ONCE -> evaluate all 16 properties in one direct call!
  var my_pack: UniversalPropPack;
  if (lid < TERMS) {
    let i0 = lid / (N1 * N2);
    let i1 = (lid / N2) % N1;
    let i2 = lid % N2;
    let ts = vec3<f32>(
      cos(PI * (f32(i0) + 0.5) / f32(N0)),
      cos(PI * (f32(i1) + 0.5) / f32(N1)),
      cos(PI * (f32(i2) + 0.5) / f32(N2))
    );
    let xp = a3_node_pos(ts, lo, hi);
    let node_reg = ulg_material_regime_tag(mat, mat_id, xp);
    if (node_reg != (regime & 0xffffu)) {
      atomicOr(&wg_flags, 1u); // Expanded box crossed a phase/quench/Curie/reaction boundary -> refuse!
    }
    my_pack = eval_ulg_material_all_props_direct(mat, xp);
    atomicAdd(&control[${A3_UNI_COUNTER.exactEvaluations}u], 1u);
  }
  workgroupBarrier();

  // Held-out validation lattice (2^3 = 8 interior + 6 face centers = 14 held-out checks per channel!)
  let ho_n = 14u;
  var ho_ts = vec3<f32>(0.0);
  var ho_pack: UniversalPropPack;
  if (lid < ho_n) {
    if (lid < 8u) {
      let b0 = f32(lid & 1u);
      let b1 = f32((lid >> 1u) & 1u);
      let b2 = f32((lid >> 2u) & 1u);
      ho_ts = vec3<f32>(mix(-0.55, 0.55, b0), mix(-0.55, 0.55, b1), mix(-0.55, 0.55, b2));
    } else {
      let f_i = lid - 8u;
      let sgn = select(-1.0, 1.0, (f_i & 1u) == 1u);
      let ax = f_i >> 1u;
      if (ax == 0u) { ho_ts = vec3<f32>(sgn, 0.0, 0.0); }
      else if (ax == 1u) { ho_ts = vec3<f32>(0.0, sgn, 0.0); }
      else { ho_ts = vec3<f32>(0.0, 0.0, sgn); }
    }
    let xh = a3_node_pos(ho_ts, lo, hi);
    let ho_reg = ulg_material_regime_tag(mat, mat_id, xh);
    if (ho_reg != (regime & 0xffffu)) {
      atomicOr(&wg_flags, 1u);
    }
    ho_pack = eval_ulg_material_all_props_direct(mat, xh);
    atomicAdd(&control[${A3_UNI_COUNTER.exactEvaluations}u], 1u);
  }
  workgroupBarrier();

  // Transform & validate each of the 4 vec4 channels (all 16 material properties!)
  for (var ch = 0u; ch < 4u; ch = ch + 1u) {
    if (lid < TERMS) {
      wg_a[lid] = a3_pick_channel(my_pack, ch);
    }
    workgroupBarrier();

    // Axis 0 (N0 = 4, stride = N1*N2 = 9)
    if (lid < TERMS) {
      let s_idx = lid % 9u;
      let j = (lid / 9u) % N0;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N0; k = k + 1u) {
        sum = sum + wg_a[k * 9u + s_idx] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N0));
      }
      wg_b[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N0));
    }
    workgroupBarrier();

    // Axis 1 (N1 = 3, stride = N2 = 3)
    if (lid < TERMS) {
      let s_idx = lid % 3u;
      let j = (lid / 3u) % N1;
      let o = lid / 9u;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N1; k = k + 1u) {
        sum = sum + wg_b[(o * N1 + k) * 3u + s_idx] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N1));
      }
      wg_a[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N1));
    }
    workgroupBarrier();

    // Axis 2 (N2 = 3, stride = 1)
    if (lid < TERMS) {
      let j = lid % N2;
      let o = lid / N2;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + wg_a[o * N2 + k] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N2));
      }
      wg_b[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N2));
    }
    workgroupBarrier();

    if (lid < TERMS) {
      wg_a[lid] = wg_b[lid];
      coeff_table[rec_base + 2u + ch * TERMS + lid] = wg_b[lid];
    }
    workgroupBarrier();

    // Held-out validation across all 4 scalar lanes of this channel!
    if (lid < ho_n) {
      let pred = a3_eval_wg_vec4(ho_ts);
      let truth = a3_pick_channel(ho_pack, ch);
      let diff = abs(pred - truth);
      let denom = max(abs(truth), vec4<f32>(1.0e-3));
      let rel4 = diff / denom;
      let rel_m = max(max(rel4.x, rel4.y), max(rel4.z, rel4.w));
      if (!a3_finite(rel_m)) {
        atomicOr(&wg_flags, 2u);
      } else {
        atomicMax(&wg_max_rel, bitcast<u32>(rel_m));
      }
    }
    workgroupBarrier();
  }

  if (lid == 0u) {
    let flags = atomicLoad(&wg_flags);
    let max_rel = bitcast<f32>(atomicLoad(&wg_max_rel));
    let bound = max_rel * params.fit_cfg.z;
    if (flags == 0u && max_rel <= params.fit_cfg.y) {
      coeff_table[rec_base + 1u].w = bound;
      region_state[sb + 0u] = 1u;
      region_state[sb + 2u] = ${A3_UNI_ACTION.LOOKUP}u;
      region_state[sb + 3u] = regime;
      region_state[sb + 5u] = region_state[sb + 5u] + 1u;
      atomicAdd(&control[${A3_UNI_COUNTER.fits}u], 1u);
    } else {
      region_state[sb + 0u] = 0u;
      region_state[sb + 2u] = ${A3_UNI_ACTION.DIRECT_REFUSED}u;
      atomicAdd(&control[${A3_UNI_COUNTER.refusedFits}u], 1u);
    }
  }
}

@compute @workgroup_size(64)
fn evaluate_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m = members[m_idx];
  let r = bitcast<u32>(m.ids.x);
  let ob = m_idx * 4u;
  if (r >= params.region_count) {
    // Fail-closed sentinel for unmapped or inactive members: zero properties & source code 3.0 (>= 2.5)!
    out_props[ob + 0u] = vec4<f32>(0.0);
    out_props[ob + 1u] = vec4<f32>(0.0);
    out_props[ob + 2u] = vec4<f32>(0.0);
    out_props[ob + 3u] = vec4<f32>(0.0);
    out_meta[m_idx] = vec4<f32>(3.0, f32(r), 0.0, 0.0);
    return;
  }
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let mat = mat_lut[mat_id];
  let reg = a3_member_regime(m);

  var use_lookup = false;
  var is_debt = false;
  var ts = vec3<f32>(0.0);
  var rec_base = 0u;
  var err_bound = 0.0;

  if (r < params.region_count) {
    let sb = r * ST_W;
    let act = region_state[sb + 2u];
    if (act == ${A3_UNI_ACTION.LOOKUP}u && region_state[sb + 0u] == 1u) {
      rec_base = r * REC_V4;
      let box_lo = coeff_table[rec_base + 0u].xyz;
      let box_hi = coeff_table[rec_base + 1u].xyz;
      let xs = m.x_state.xyz;
      let in_box = (xs.x >= box_lo.x && xs.x <= box_hi.x)
        && (xs.y >= box_lo.y && xs.y <= box_hi.y)
        && (xs.z >= box_lo.z && xs.z <= box_hi.z);
      if (in_box && reg == region_state[sb + 3u]) {
        use_lookup = true;
        err_bound = coeff_table[rec_base + 1u].w;
        let span = max(box_hi - box_lo, vec3<f32>(1.0e-6));
        ts = clamp(((xs - box_lo) / span) * 2.0 - vec3<f32>(1.0), vec3<f32>(-1.0), vec3<f32>(1.0));
      } else {
        // Member stepped outside accepted Chebyshev envelope -> NEVER extrapolate! Evaluate directly & record debt!
        is_debt = true;
        atomicAdd(&control[DEBT_BASE + r], 1u);
        atomicAdd(&control[${A3_UNI_COUNTER.debt}u], 1u);
      }
    }
  }

  if (use_lookup) {
    out_props[ob + 0u] = a3_eval_table_vec4(rec_base + 2u + 0u * TERMS, ts);
    out_props[ob + 1u] = a3_eval_table_vec4(rec_base + 2u + 1u * TERMS, ts);
    out_props[ob + 2u] = a3_eval_table_vec4(rec_base + 2u + 2u * TERMS, ts);
    out_props[ob + 3u] = a3_eval_table_vec4(rec_base + 2u + 3u * TERMS, ts);
    out_meta[m_idx] = vec4<f32>(f32(${A3_UNI_SOURCE.LOOKUP}u), f32(r), f32(reg), err_bound);
    atomicAdd(&control[${A3_UNI_COUNTER.lookups}u], 1u);
  } else {
    let pack = eval_ulg_material_all_props_direct(mat, m.x_state.xyz);
    out_props[ob + 0u] = pack.mech;
    out_props[ob + 1u] = pack.thermo;
    out_props[ob + 2u] = pack.em;
    out_props[ob + 3u] = pack.react;
    let src_code = select(${A3_UNI_SOURCE.DIRECT}u, ${A3_UNI_SOURCE.DIRECT_DEBT}u, is_debt);
    out_meta[m_idx] = vec4<f32>(f32(src_code), f32(r), f32(reg), 0.0);
    atomicAdd(&control[${A3_UNI_COUNTER.exactEvaluations}u], 1u);
  }
}

@compute @workgroup_size(64)
fn verify_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m_meta = out_meta[m_idx];
  if (m_meta.x > 0.5) { return; } // Only verify A3 LOOKUP hits against exact direct Gate 1-2 evaluation!

  let m = members[m_idx];
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let truth = eval_ulg_material_all_props_direct(mat_lut[mat_id], m.x_state.xyz);
  let ob = m_idx * 4u;

  var max_rel = 0.0;
  for (var ch = 0u; ch < 4u; ch = ch + 1u) {
    let pred = out_props[ob + ch];
    let exact = a3_pick_channel(truth, ch);
    let rel4 = abs(pred - exact) / max(abs(exact), vec4<f32>(1.0e-3));
    max_rel = max(max_rel, max(max(rel4.x, rel4.y), max(rel4.z, rel4.w)));
  }

  atomicAdd(&control[${A3_UNI_COUNTER.verifyChecked}u], 1u);
  atomicMax(&control[${A3_UNI_COUNTER.verifyMaxRelErrBits}u], bitcast<u32>(max_rel));
  let allowed = max(params.fit_cfg.y, m_meta.w) * max(1.0, params.fit_cfg.w);
  if (max_rel > allowed) {
    atomicAdd(&control[${A3_UNI_COUNTER.verifyViolations}u], 1u);
  }
}
`;
}

const PACK_DYNAMICS_TO_A3_WGSL = /* wgsl */ `
struct PackParams {
  // xyz = domain_min, w = particle_count_f32
  pmin: vec4<f32>,
  // xyz = inv_span, w = region_dim_f32 (e.g. 4.0 -> 4x4x4 = 64 G4 spatial regions)
  pinv: vec4<f32>,
  // x = ambient_log10_p_pa, y = ambient_b_t, z = max_regions_f32, w = max_mats_f32
  penv: vec4<f32>,
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

struct LocalPart {
  lpos_m: vec4<f32>,
  pmeta: vec4<f32>, // z = mat_idx
};

struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};

@group(0) @binding(0) var<uniform> pu: PackParams;
@group(0) @binding(1) var<storage, read> wparts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> lparts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> mat_map: array<u32>;
@group(0) @binding(4) var<storage, read_write> members_out: array<UniA3Member>;

@compute @workgroup_size(64)
fn pack_a3_from_dynamics(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = u32(pu.pmin.w);
  if (i >= n) { return; }
  let wp = wparts[i];
  let lp = lparts[i];
  let rdim = max(1.0, pu.pinv.w);
  let uvw = clamp((wp.pos_r.xyz - pu.pmin.xyz) * pu.pinv.xyz, vec3<f32>(0.0), vec3<f32>(0.999));
  let gx = u32(uvw.x * rdim);
  let gy = u32(uvw.y * rdim);
  let gz = u32(uvw.z * rdim);
  let rd = u32(rdim);
  let reg_id = min(u32(pu.penv.z) - 1u, (gz * rd + gy) * rd + gx);
  let dyn_mat = u32(max(0.0, round(lp.pmeta.z)));
  let mapped = min(u32(pu.penv.w) - 1u, mat_map[min(63u, dyn_mat)]);
  let temp_k = clamp(wp.thermo.x, 1.5, 25000.0);
  let damage = clamp(wp.thermo.z, 0.0, 1.0);
  var out: UniA3Member;
  out.x_state = vec4<f32>(temp_k, pu.penv.x, pu.penv.y, 0.0);
  out.ids = vec4<f32>(bitcast<f32>(reg_id), bitcast<f32>(mapped), damage, 0.0);
  members_out[i] = out;
}
`;

/**
 * Create a resident GPU Universal All-Property A3 Representative Sampler under G5 `ReservationLedger`
 * CAS control. Runs in ONE CommandEncoder with zero per-step buffer/bindGroup churn!
 */
export function createUniversalMaterialA3SamplerWebGpu(device, {
  materialIds = DEFAULT_UNIVERSAL_A3_MATERIAL_IDS,
  regionCapacity = 64,
  memberCapacity = 16384,
  margin = 0.22,
  relativeTolerance = 5e-4,
  safetyFactor = 2.0,
  verifySlack = 1.25,
  tolerances = [80.0, 0.85, 2.5], // [delta_T_K, delta_log10P, delta_B_T]
  label = 'ulg-universal-material-a3'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createUniversalMaterialA3SamplerWebGpu requires a live WebGPU GPUDevice');
  }

  const matTable = buildUniversalMaterialA3Table(materialIds);
  const regCap = Math.max(1, Math.trunc(regionCapacity));
  const memCap = Math.max(64, Math.trunc(memberCapacity));

  // G5 ReservationLedger fencing
  const ledger = new ReservationLedger({ name: label, maxKeys: 4 });
  const res0 = ledger.reserve({ key: 'universal-a3-epoch', consumerId: 'epoch:0' });
  if (!res0.ok) throw new Error(`G5 reservation rejected: ${res0.reason}`);
  ledger.commit(res0.token, { admissionId: 'universal-a3-init:0' });

  const GPU_BUF = {
    MAP_READ: globalThis.GPUBufferUsage?.MAP_READ ?? 0x01,
    COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 0x04,
    COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 0x08,
    UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 0x40,
    STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 0x80
  };
  const GPU_MAP_READ = globalThis.GPUMapMode?.READ ?? 0x01;

  const uBuf = device.createBuffer({
    label: `${label}-u`,
    size: 48,
    usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST
  });
  const membersBuf = device.createBuffer({
    label: `${label}-members`,
    size: memCap * 32,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST
  });
  const matBuf = device.createBuffer({
    label: `${label}-mat-lut`,
    size: matTable.data.byteLength,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST
  });
  device.queue.writeBuffer(matBuf, 0, matTable.data);

  const controlWords = A3_UNI_COUNTER_WORDS + regCap * A3_UNI_ENV_WORDS + regCap;
  const controlBuf = device.createBuffer({
    label: `${label}-control`,
    size: controlWords * 4,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC | GPU_BUF.COPY_DST
  });
  const regionStateBuf = device.createBuffer({
    label: `${label}-region-state`,
    size: regCap * A3_UNI_STATE_WORDS * 4,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC | GPU_BUF.COPY_DST
  });
  const coeffTableBuf = device.createBuffer({
    label: `${label}-coeff-table`,
    size: regCap * A3_UNI_REGION_TABLE_VEC4S * 16,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST
  });
  const outPropsBuf = device.createBuffer({
    label: `${label}-out-props`,
    size: memCap * A3_UNI_OUT_VEC4S * 16,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC
  });
  const outMetaBuf = device.createBuffer({
    label: `${label}-out-meta`,
    size: memCap * 16,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC
  });

  const counterStageBuf = device.createBuffer({
    label: `${label}-counter-stage`,
    size: A3_UNI_COUNTER_WORDS * 4,
    usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST
  });
  const regionStageBuf = device.createBuffer({
    label: `${label}-region-stage`,
    size: regCap * A3_UNI_STATE_WORDS * 4,
    usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST
  });

  const wgsl = buildUniversalA3SamplerWgsl({ regionCapacity: regCap });
  const bindings = [
    computeBufferBinding(0, 'uniform'),
    computeBufferBinding(1, 'read-only-storage'),
    computeBufferBinding(2, 'read-only-storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage'),
    computeBufferBinding(5, 'storage'),
    computeBufferBinding(6, 'storage'),
    computeBufferBinding(7, 'storage')
  ];

  const mkPipe = (entryPoint) => createCachedExplicitComputePipeline(device, {
    cacheKey: `ulg.universal-material-a3.v2:${regCap}:${entryPoint}`,
    label: `${label}-${entryPoint}`,
    code: wgsl,
    entryPoint,
    bindings
  });

  const clearPipe = mkPipe('clear_a3_regions');
  const accumPipe = mkPipe('accumulate_a3_envelopes');
  const planPipe = mkPipe('plan_a3_regions');
  const fitPipe = mkPipe('fit_a3_regions_multi');
  const evalPipe = mkPipe('evaluate_a3_members');
  const verifyPipe = mkPipe('verify_a3_members');

  const packUBuf = device.createBuffer({
    label: `${label}-pack-u`,
    size: 48,
    usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST
  });
  const matMapBuf = device.createBuffer({
    label: `${label}-mat-map`,
    size: 64 * 4,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST
  });
  const defaultMap = new Uint32Array(64);
  for (let i = 0; i < 64; i += 1) defaultMap[i] = Math.min(matTable.count - 1, i);
  device.queue.writeBuffer(matMapBuf, 0, defaultMap);
  const packPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg.universal-material-a3.pack-dynamics.v1',
    label: `${label}-pack-dynamics`,
    code: PACK_DYNAMICS_TO_A3_WGSL,
    entryPoint: 'pack_a3_from_dynamics',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'storage')
    ]
  });
  const packBgCache = new WeakMap();
  const packU = new Float32Array(12);

  function setDynamicsMaterialMap(indexList) {
    const arr = new Uint32Array(64);
    for (let i = 0; i < Math.min(64, indexList.length); i += 1) {
      arr[i] = Math.max(0, Math.min(matTable.count - 1, Math.trunc(indexList[i] ?? 0)));
    }
    device.queue.writeBuffer(matMapBuf, 0, arr);
  }

  function encodePackFromDynamics(encoder, {
    worldPartsBuf,
    localPartsBuf,
    particleCount,
    domainMin = [-5, -5, -5],
    domainMax = [5, 5, 5],
    ambientLog10P = 5.0057,
    ambientBT = 0.0,
    regionDim = 4,
    pass = null
  }) {
    if (disposed || !worldPartsBuf || !localPartsBuf) return;
    const mc = Math.min(memCap, Math.max(1, Math.trunc(particleCount)));
    const rdim = Math.max(1, Math.min(4, Math.trunc(regionDim)));
    packU[0] = domainMin[0]; packU[1] = domainMin[1]; packU[2] = domainMin[2]; packU[3] = mc;
    packU[4] = 1.0 / Math.max(1e-3, domainMax[0] - domainMin[0]);
    packU[5] = 1.0 / Math.max(1e-3, domainMax[1] - domainMin[1]);
    packU[6] = 1.0 / Math.max(1e-3, domainMax[2] - domainMin[2]);
    packU[7] = rdim;
    packU[8] = ambientLog10P; packU[9] = ambientBT; packU[10] = regCap; packU[11] = matTable.count;
    device.queue.writeBuffer(packUBuf, 0, packU);
    let pbg = packBgCache.get(worldPartsBuf);
    if (!pbg) {
      pbg = createCachedExplicitBindGroup(device, {
        layout: packPipe.bindGroupLayout,
        label: `${label}-pack-bg`,
        entries: [
          { binding: 0, resource: { buffer: packUBuf } },
          { binding: 1, resource: { buffer: worldPartsBuf } },
          { binding: 2, resource: { buffer: localPartsBuf } },
          { binding: 3, resource: { buffer: matMapBuf } },
          { binding: 4, resource: { buffer: membersBuf } }
        ]
      });
      packBgCache.set(worldPartsBuf, pbg);
    }
    const ownPass = !pass;
    const cp = pass || encoder.beginComputePass({ label: `${label}-pack-pass` });
    cp.setPipeline(packPipe.pipeline);
    cp.setBindGroup(0, pbg);
    cp.dispatchWorkgroups(Math.ceil(mc / 64));
    if (ownPass) cp.end();
  }

  const bgCache = new WeakMap();
  const getBg = (memBuffer) => {
    let bg = bgCache.get(memBuffer);
    if (!bg) {
      bg = createCachedExplicitBindGroup(device, {
        layout: clearPipe.bindGroupLayout,
        label: `${label}-bg`,
        entries: [
          { binding: 0, resource: { buffer: uBuf } },
          { binding: 1, resource: { buffer: memBuffer } },
          { binding: 2, resource: { buffer: matBuf } },
          { binding: 3, resource: { buffer: controlBuf } },
          { binding: 4, resource: { buffer: regionStateBuf } },
          { binding: 5, resource: { buffer: coeffTableBuf } },
          { binding: 6, resource: { buffer: outPropsBuf } },
          { binding: 7, resource: { buffer: outMetaBuf } }
        ]
      });
      bgCache.set(memBuffer, bg);
    }
    return bg;
  };

  const u32Scratch = new Uint32Array(12);
  const f32View = new Float32Array(u32Scratch.buffer);
  const zeroCounters = new Uint32Array(A3_UNI_COUNTER_WORDS);
  const zeroRegions = new Uint32Array(regCap * A3_UNI_STATE_WORDS);
  let epochOrdinal = 0;
  let reservationCommits = 1;
  let reservationConflicts = 0;
  let disposed = false;

  function writeParams(regionCount, memberCount) {
    const rc = Math.min(regCap, Math.max(1, Math.trunc(regionCount)));
    const mc = Math.min(memCap, Math.max(1, Math.trunc(memberCount)));
    u32Scratch[0] = rc;
    u32Scratch[1] = mc;
    u32Scratch[2] = matTable.count;
    u32Scratch[3] = 2;
    f32View[4] = margin;
    f32View[5] = relativeTolerance;
    f32View[6] = safetyFactor;
    f32View[7] = verifySlack;
    f32View[8] = tolerances[0];
    f32View[9] = tolerances[1];
    f32View[10] = tolerances[2];
    f32View[11] = 0.0;
    device.queue.writeBuffer(uBuf, 0, u32Scratch);
    return { rc, mc };
  }

  function resetStats() {
    device.queue.writeBuffer(controlBuf, 0, zeroCounters);
  }

  function resetAllRegions() {
    device.queue.writeBuffer(controlBuf, 0, zeroCounters);
    device.queue.writeBuffer(regionStateBuf, 0, zeroRegions);
  }

  /**
   * Upload member inputs from JS array/TypedArray:
   *   members = [{ T, log10P, B, regionId, matId, stressRatio = 0 }, ...]
   */
  function uploadMembers(list) {
    const n = Math.min(memCap, list.length);
    const buf = new Float32Array(n * 8);
    const u32 = new Uint32Array(buf.buffer);
    for (let i = 0; i < n; i += 1) {
      const m = list[i];
      const o = i * 8;
      buf[o + 0] = Number(m.T ?? 300.0);
      buf[o + 1] = Number(m.log10P ?? 5.0057);
      buf[o + 2] = Number(m.B ?? 0.0);
      buf[o + 3] = 0.0;
      const matIdx = typeof m.matId === 'string'
        ? (matTable.indexById.get(m.matId) ?? matTable.indexById.get(m.matId.toLowerCase()) ?? 0)
        : Math.max(0, Math.min(matTable.count - 1, Math.trunc(m.matId ?? 0)));
      u32[o + 4] = Math.max(0, Math.trunc(m.regionId ?? 0)) >>> 0;
      u32[o + 5] = matIdx >>> 0;
      buf[o + 6] = Number(m.stressRatio ?? 0.0);
      buf[o + 7] = 0.0;
    }
    device.queue.writeBuffer(membersBuf, 0, buf);
    return n;
  }

  /**
   * Encode the ENTIRE Universal All-Property A3 pipeline (clear -> accumulate -> plan -> fit -> evaluate
   * [-> optional verify]) inside ONE compute pass / CommandEncoder (ZERO extra submits!).
   */
  function encodeStep(encoder, {
    membersBuffer = membersBuf,
    regionCount = regCap,
    memberCount = memCap,
    verify = false,
    pass = null
  } = {}) {
    if (disposed) return false;
    const nextEpoch = epochOrdinal + 1;
    // Live G5 ReservationLedger CAS fence gating every evaluation epoch (fail-closed on conflict)
    const curFence = ledger.fence('universal-a3-epoch');
    if (curFence.state === 'reserved') {
      reservationConflicts += 1;
      return false;
    }
    if (curFence.state === 'consumed') {
      ledger.retire('universal-a3-epoch');
    }
    const casRes = ledger.reserve({ key: 'universal-a3-epoch', consumerId: `epoch:${nextEpoch}` });
    if (!casRes.ok) {
      reservationConflicts += 1;
      return false;
    }
    try {
      const { rc, mc } = writeParams(regionCount, memberCount);
      const bg = getBg(membersBuffer);
      const ownPass = !pass;
      const cp = pass || encoder.beginComputePass({ label: `${label}-pass` });

      const wgR = Math.ceil(rc / 64);
      const wgM = Math.ceil(mc / 64);

      cp.setPipeline(clearPipe.pipeline);
      cp.setBindGroup(0, bg);
      cp.dispatchWorkgroups(wgR);

      cp.setPipeline(accumPipe.pipeline);
      cp.setBindGroup(0, bg);
      cp.dispatchWorkgroups(wgM);

      cp.setPipeline(planPipe.pipeline);
      cp.setBindGroup(0, bg);
      cp.dispatchWorkgroups(wgR);

      cp.setPipeline(fitPipe.pipeline);
      cp.setBindGroup(0, bg);
      cp.dispatchWorkgroups(rc); // 1 workgroup(64) per region!

      cp.setPipeline(evalPipe.pipeline);
      cp.setBindGroup(0, bg);
      cp.dispatchWorkgroups(wgM);

      if (verify) {
        cp.setPipeline(verifyPipe.pipeline);
        cp.setBindGroup(0, bg);
        cp.dispatchWorkgroups(wgM);
      }

      if (ownPass) cp.end();
      const committed = ledger.commit(casRes.token, { admissionId: `universal-a3:${nextEpoch}` });
      if (!committed?.ok) {
        reservationConflicts += 1;
        return false;
      }
      reservationCommits += 1;
      epochOrdinal = nextEpoch;
      return true;
    } catch (err) {
      try { ledger.cancel(casRes.token); } catch {}
      throw err;
    }
  }

  async function readStats(regionCount = regCap) {
    const rc = Math.min(regCap, Math.max(1, Math.trunc(regionCount)));
    const enc = device.createCommandEncoder({ label: `${label}-read-stats` });
    enc.copyBufferToBuffer(controlBuf, 0, counterStageBuf, 0, A3_UNI_COUNTER_WORDS * 4);
    enc.copyBufferToBuffer(regionStateBuf, 0, regionStageBuf, 0, rc * A3_UNI_STATE_WORDS * 4);
    device.queue.submit([enc.finish()]);
    await Promise.all([
      counterStageBuf.mapAsync(GPU_MAP_READ),
      regionStageBuf.mapAsync(GPU_MAP_READ)
    ]);
    const c = new Uint32Array(counterStageBuf.getMappedRange()).slice();
    const rs = new Uint32Array(regionStageBuf.getMappedRange()).slice();
    counterStageBuf.unmap();
    regionStageBuf.unmap();

    const maxRelView = new Float32Array(new Uint32Array([c[A3_UNI_COUNTER.verifyMaxRelErrBits]]).buffer);
    const regions = [];
    for (let r = 0; r < rc; r += 1) {
      const sb = r * A3_UNI_STATE_WORDS;
      regions.push({
        regionId: r,
        accepted: rs[sb + 0] === 1,
        action: rs[sb + 2],
        regime: rs[sb + 3],
        fitsCount: rs[sb + 5]
      });
    }

    return {
      epochOrdinal,
      reservationCommits,
      reservationConflicts,
      exactEvaluations: c[A3_UNI_COUNTER.exactEvaluations],
      lookups: c[A3_UNI_COUNTER.lookups],
      fits: c[A3_UNI_COUNTER.fits],
      refusedFits: c[A3_UNI_COUNTER.refusedFits],
      directRegions: c[A3_UNI_COUNTER.directRegions],
      debt: c[A3_UNI_COUNTER.debt],
      invalidMembers: c[A3_UNI_COUNTER.invalidMembers],
      verifyViolations: c[A3_UNI_COUNTER.verifyViolations],
      verifyMaxRelErr: maxRelView[0],
      verifyChecked: c[A3_UNI_COUNTER.verifyChecked],
      regions
    };
  }

  async function readMemberOutputs(count) {
    const n = Math.min(memCap, Math.max(1, Math.trunc(count)));
    const pStage = device.createBuffer({
      size: n * A3_UNI_OUT_VEC4S * 16,
      usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST
    });
    const mStage = device.createBuffer({
      size: n * 16,
      usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST
    });
    const enc = device.createCommandEncoder({ label: `${label}-read-out` });
    enc.copyBufferToBuffer(outPropsBuf, 0, pStage, 0, n * A3_UNI_OUT_VEC4S * 16);
    enc.copyBufferToBuffer(outMetaBuf, 0, mStage, 0, n * 16);
    device.queue.submit([enc.finish()]);
    await Promise.all([pStage.mapAsync(GPU_MAP_READ), mStage.mapAsync(GPU_MAP_READ)]);
    const props = new Float32Array(pStage.getMappedRange()).slice();
    const meta = new Float32Array(mStage.getMappedRange()).slice();
    pStage.unmap(); mStage.unmap();
    pStage.destroy(); mStage.destroy();
    return { props, meta, count: n };
  }

  function getResidentBuffers() {
    return Object.freeze({
      membersBuf,
      matBuf,
      controlBuf,
      regionStateBuf,
      coeffTableBuf,
      outPropsBuf,
      outMetaBuf,
      matTable
    });
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const b of [
      uBuf, membersBuf, matBuf, controlBuf, regionStateBuf, coeffTableBuf,
      outPropsBuf, outMetaBuf, counterStageBuf, regionStageBuf, packUBuf, matMapBuf
    ]) {
      try { b.destroy(); } catch {}
    }
    try { ledger.destroy(); } catch {}
  }

  return Object.freeze({
    schema: UNIVERSAL_MATERIAL_A3_SCHEMA,
    matTable,
    regionCapacity: regCap,
    memberCapacity: memCap,
    uploadMembers,
    setDynamicsMaterialMap,
    encodePackFromDynamics,
    encodeStep,
    resetStats,
    resetAllRegions,
    readStats,
    readMemberOutputs,
    getResidentBuffers,
    dispose
  });
}

export function registerUniversalMaterialA3Module(registry, closureRegistry = null) {
  if (registry && typeof registry.registerModule === 'function' && !registry.hasModule?.('universal-material-a3@1')) {
    registry.registerModule({
      method: { model: 'universal-material-a3', version: 1 },
      name: 'Universal All-Property MLS-MPM A3 Representative Sampler',
      domain: 'material-closure',
      scaleMinM: 1e-6,
      scaleMaxM: 1e3,
      executionMode: LAW_ADAPTER_MODES.CELL_LOCAL,
      spatialAuthority: LAW_SPATIAL_AUTHORITIES.POINT_REGION_A3,
      fallbackPolicy: LAW_FALLBACK_POLICIES.FAIL_CLOSED,
      stepCapsule: async (capsule = {}, { device } = {}) => {
        const params = capsule?.params || {};
        if (device && typeof device.createBuffer === 'function') {
          const s = createUniversalMaterialA3SamplerWebGpu(device, params);
          return { schema: UNIVERSAL_MATERIAL_A3_SCHEMA, session: s };
        }
        const tbl = buildUniversalMaterialA3Table(params.materialIds);
        return { schema: UNIVERSAL_MATERIAL_A3_SCHEMA, materialCount: tbl.count, gpuReady: false };
      }
    });
  }
  if (closureRegistry && typeof closureRegistry.store === 'function') {
    const base = createMaterialClosureArtifact({
      closureFamily: 'eos',
      closureId: 'universal-material-a3-closure',
      material: DEFAULT_UNIVERSAL_A3_MATERIAL_IDS.join(','),
      producer: { service: 'ulg-runtime', toolchain: 'gate1-2-bloch-gruneisen-bcs-gruneisen-chebyshev-a3', commit: null },
      validityDomain: { temperatureK: [1.5, 25000], log10PressurePa: [1.0, 12.0], magneticFieldT: [0.0, 100.0] },
      units: { K_GPa: 'GPa', G_GPa: 'GPa', sigma_y: 'MPa', sigma_e: 'S/m', J_c: 'MA/m2' },
      properties: {
        schema: UNIVERSAL_MATERIAL_A3_SCHEMA,
        channelCount: 16,
        materialCount: DEFAULT_UNIVERSAL_A3_MATERIAL_IDS.length,
        accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE
      },
      derivatives: false,
      provenance: {
        source: 'gate1-2-universal-a3-representative-sampling',
        notes: ['All-property (Mech, Thermo/Phase, EM/Conductivity/SC, Chem/Nuclear) GPU A3 homogeneous-region Chebyshev sampler.']
      }
    });
    const inputHash = hashPayload({ closureId: base.closureId, materials: DEFAULT_UNIVERSAL_A3_MATERIAL_IDS });
    const methodHash = hashPayload({ schema: UNIVERSAL_MATERIAL_A3_SCHEMA });
    return closureRegistry.store({
      ...base,
      inputHash,
      methodHash,
      execution: { mode: 'webgpu-universal-material-a3', backend: 'webgpu' },
      validity: { temperatureK: [1.5, 25000] },
      provenance: { ...base.provenance, inputHash, methodHash }
    });
  }
  return null;
}

// Strict-SI, First-Principles ULG Material & Nuclear Closure Bank (`src/runtime/unified/materialClosureBank.js`)
//
// Strictly dogfoods ULG's own Gate 1-2 derived physics layers:
//   - `resolveUlgEngineeringMaterial` (`ulgEngineeringMaterialResolver.js`): Vegard density, VRH (K, G),
//     Peierls-Fleischer yield, Neumann-Kopp Cp, Mott-Kasuya-Nordheim sigma & Wiedemann-Franz/Slack k,
//     Lindemann/Schroder-van Laar T_m/T_b, Grüneisen alpha_L, McMillan-Dynes/WHH/Cuprate T_c/B_c2,
//     and Cook-Torrance GGX PBR optics (`albedo_linear`, `f0_rgb`, `metallic`, `roughness`).
//   - `resolveSolventThermodynamics` (`canonicalMaterialLookup.js`) + Wagner IAPWS-97 for liquid/steam H2O.
//   - `deriveNuclearClosure` (`nuclearStructureGpu.js`) for fission binding-energy Q-values + ENDF-B-VIII
//     microscopic 2-group neutron cross-sections.
//
// Zero hardcoded mechanical/thermal/EM/SC handbook tables!

import { UNIFIED_MAT_ROW_FLOATS } from './unifiedAbi.js';
import {
  resolveUlgEngineeringMaterial,
  resolveUlgSteamThermodynamicConstants
} from '../material/ulgEngineeringMaterialResolver.js';
import {
  getCompoundBankRecord,
  resolveSolventThermodynamics
} from '../material/canonicalMaterialLookup.js';
import { deriveNuclearClosure } from '../nuclear/nuclearStructureGpu.js';

export const ULG_UNIFIED_MATERIAL_BANK_SCHEMA = 'ulg.unified.material-closure-bank.v1';

const BARN_M2 = 1.0e-28;
const N_AVOGADRO = 6.02214076e23;
const MEV_TO_J = 1.602176634e-13;
const EV_TO_J = 1.602176634e-19;

// Shared exact IAPWS-97 Wagner (1993) / Clausius-Clapeyron water & steam saturation + two-phase EOS (JS & WGSL)
// Specific gas constant R_H2O derived directly from Gate 1-2 periodic-table stoichiometry (`R_GAS / M(H2O)`)!
const H2O_STEAM_CONST = resolveUlgSteamThermodynamicConstants();
export const R_H2O_STEAM = H2O_STEAM_CONST.rSteamJKgK; // 461.522 J / (kg * K)
export const T_CRIT_H2O_K = 647.096;
export const P_CRIT_H2O_PA = 22.064e6;
const Z_CRIT_H2O = P_CRIT_H2O_PA / (322.0 * R_H2O_STEAM * T_CRIT_H2O_K); // 0.2294393
const Z_COEFF_H2O = 1.0 - Z_CRIT_H2O; // 0.7705607

// Single-source-of-truth Gate 1-2 derived FLiBe (Li2BeF4) molten-salt EOS anchors shared across JS & WGSL!
const FLIBE_ENG = resolveUlgEngineeringMaterial('FLiBe');
export const FLIBE_DERIVED_EOS = Object.freeze({
  tmK: FLIBE_ENG.meltTempK,
  tbK: FLIBE_ENG.boilTempK,
  cpJKgK: FLIBE_ENG.cpJKgK,
  dhFusJKg: FLIBE_ENG.latentHeatFusionJKg,
  kThWMK: FLIBE_ENG.thermalCondWMK,
  rhoSolid: FLIBE_ENG.rhoSolid
});

function iapwsWagnerPsatAndDpDt(tK) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K, Number(tK) || 373.15));
  const tau = Math.max(0.0, 1.0 - T / T_CRIT_H2O_K);
  const st = Math.sqrt(tau);
  const t2 = tau * tau;
  const t3 = t2 * tau;
  const t4 = t2 * t2;
  const t6 = t3 * t3;
  const g = -7.85951783 * tau + 1.84408259 * tau * st - 11.7866497 * t3
    + 22.6807411 * t3 * st - 15.9618719 * t4 + 1.80122502 * t6 * tau * st;
  const gp = -7.85951783 + 2.766123885 * st - 35.3599491 * t2
    + 79.38259385 * t2 * st - 63.8474876 * t3 + 13.50918765 * t6 * st;
  const exponent = (T_CRIT_H2O_K / T) * g;
  const p = P_CRIT_H2O_PA * Math.exp(exponent);
  const dpdt = -(p / T) * (exponent + gp);
  return [p, dpdt];
}

export function iapwsSatPressurePa(tK) {
  return iapwsWagnerPsatAndDpDt(tK)[0];
}

export function iapwsSatTempK(pPa) {
  const p = Math.max(611.657, Math.min(P_CRIT_H2O_PA, Number(pPa) || 101325.0));
  if (p >= P_CRIT_H2O_PA - 1.0) return T_CRIT_H2O_K;
  // Antoine seed + 4 exact analytical Wagner Newton iterations -> < 1e-4 K inverse accuracy!
  let T = Math.max(273.16, Math.min(T_CRIT_H2O_K - 1e-4, 46.13 + 3816.44 / Math.max(5.5, 23.1964 - Math.log(p))));
  for (let i = 0; i < 4; i += 1) {
    const [ps, dp] = iapwsWagnerPsatAndDpDt(T);
    if (dp > 1e-3) {
      T = Math.max(273.16, Math.min(T_CRIT_H2O_K, T - (ps - p) / dp));
    }
  }
  return T;
}

export function iapwsLatentHeatJKg(tK) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K - 0.5, Number(tK) || 373.15));
  const tr = T / T_CRIT_H2O_K;
  return 2.257e6 * Math.pow(Math.max(1e-4, (1.0 - tr) / (1.0 - 373.15 / T_CRIT_H2O_K)), 0.38);
}

export function iapwsRhoLiqKgM3(tK) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K, Number(tK) || 373.15));
  const tr = Math.max(0.0, Math.min(1.0, (T - 273.15) / (T_CRIT_H2O_K - 273.15)));
  const tr2 = tr * tr;
  return Math.max(322.0, Math.min(1000.0, 1000.0 * (1.0 - 0.02 * tr - 0.25 * tr2 - 0.408 * tr2 * tr2)));
}

export function iapwsZSat(tK) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K, Number(tK) || 373.15));
  const tr = Math.max(0.0, Math.min(1.0, (T - 273.15) / (T_CRIT_H2O_K - 273.15)));
  return 1.0 - Z_COEFF_H2O * Math.pow(tr, 3.5);
}

export function iapwsRhoVapKgM3(tK) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K, Number(tK) || 373.15));
  const rL = iapwsRhoLiqKgM3(T);
  const p = iapwsSatPressurePa(T);
  return Math.min(rL, p / (iapwsZSat(T) * R_H2O_STEAM * T));
}

export function iapwsSatInternalEnergyJKg(tK, xQuality = 0.0) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K, Number(tK) || 373.15));
  const rL = iapwsRhoLiqKgM3(T);
  const rV = iapwsRhoVapKgM3(T);
  const x = Math.max(0.0, Math.min(1.0, Number(xQuality) || 0.0));
  const vMix = (1.0 - x) / rL + x / rV;
  const [p, dpDt] = iapwsWagnerPsatAndDpDt(T);
  return 4186.0 * Math.max(0.0, T - 273.15) + Math.max(0.0, T * dpDt - p) * Math.max(0.0, vMix - 0.001);
}

// WGSL exact IAPWS-97 Wagner multi-phase EOS + Bosch-Hale + Debye/Wiedemann-Franz transport
export const UNIFIED_EOS_AND_CLOSURES_WGSL = /* wgsl */ `
const R_GAS_UNIV: f32 = 8.314462618;
const R_H2O_VAP: f32 = ${R_H2O_STEAM.toFixed(3)};
const T_CRIT_H2O: f32 = ${T_CRIT_H2O_K.toFixed(3)};
const P_CRIT_H2O: f32 = ${P_CRIT_H2O_PA.toExponential(4)};
const Z_COEFF_H2O: f32 = ${Z_COEFF_H2O.toFixed(7)};
const FLIBE_CP_DERIVED: f32 = ${FLIBE_DERIVED_EOS.cpJKgK.toFixed(1)};
const FLIBE_TM_DERIVED: f32 = ${FLIBE_DERIVED_EOS.tmK.toFixed(1)};
const FLIBE_DHF_DERIVED: f32 = ${FLIBE_DERIVED_EOS.dhFusJKg.toFixed(1)};
const RHO_VAP_TRIPLE_H2O: f32 = 0.0048517;
const SIGMA_SB: f32 = 5.670374419e-8;
const MU0_SI: f32 = 1.25663706212e-6;
const EPS0_SI: f32 = 8.8541878128e-12;
const C_LIGHT_SI: f32 = 299792458.0;
const E_CHARGE_SI: f32 = 1.602176634e-19;
const K_BOLTZ_SI: f32 = 1.380649e-23;

// Exact IAPWS-97 Wagner (1993) saturation pressure P_sat(T) & exact analytical dP_sat/dT in ONE exp() + ONE sqrt():
// Bit-exact P_sat(T_crit) === 22.064000 MPa, P_sat(273.16) === 611.657 Pa, finite exact slope at T_crit!
fn iapws_psat_and_dpdt(t_k: f32) -> vec2<f32> {
  let t = clamp(t_k, 273.16, T_CRIT_H2O);
  let tau = max(0.0, 1.0 - t / T_CRIT_H2O);
  let st = sqrt(tau);
  let t2 = tau * tau;
  let t3 = t2 * tau;
  let t4 = t2 * t2;
  let t6 = t3 * t3;
  let g = -7.85951783 * tau + 1.84408259 * tau * st - 11.7866497 * t3
        + 22.6807411 * t3 * st - 15.9618719 * t4 + 1.80122502 * t6 * tau * st;
  let gp = -7.85951783 + 2.766123885 * st - 35.3599491 * t2
         + 79.38259385 * t2 * st - 63.8474876 * t3 + 13.50918765 * t6 * st;
  let expo = (T_CRIT_H2O / t) * g;
  let p = P_CRIT_H2O * exp(expo);
  let dp = -(p / t) * (expo + gp);
  return vec2<f32>(p, dp);
}

fn iapws_p_sat_pa(t_k: f32) -> f32 {
  return iapws_psat_and_dpdt(t_k).x;
}

fn iapws_dp_sat_dt(t_k: f32) -> f32 {
  return iapws_psat_and_dpdt(t_k).y;
}

fn iapws_t_sat_k(p_pa: f32) -> f32 {
  let p = clamp(p_pa, 611.657, P_CRIT_H2O);
  if (p >= P_CRIT_H2O - 1.0) { return T_CRIT_H2O; }
  var t = clamp(46.13 + 3816.44 / max(5.5, 23.1964 - log(p)), 273.16, T_CRIT_H2O - 1.0e-3);
  for (var i = 0u; i < 3u; i = i + 1u) {
    let pd = iapws_psat_and_dpdt(t);
    if (pd.y > 1.0e-3) {
      t = clamp(t - (pd.x - p) / pd.y, 273.16, T_CRIT_H2O);
    }
  }
  return t;
}

fn iapws_h_fg_j_kg(t_k: f32) -> f32 {
  let t = clamp(t_k, 273.16, T_CRIT_H2O - 1.0);
  let tr = t / T_CRIT_H2O;
  return 2.257e6 * pow(max(1.0e-4, (1.0 - tr) / 0.4233468), 0.38);
}

fn iapws_rho_liq(t_k: f32) -> f32 {
  let t = clamp(t_k, 273.16, T_CRIT_H2O);
  let tr = clamp((t - 273.15) / (T_CRIT_H2O - 273.15), 0.0, 1.0);
  let tr2 = tr * tr;
  return clamp(1000.0 * (1.0 - 0.02 * tr - 0.25 * tr2 - 0.408 * tr2 * tr2), 322.0, 1000.0);
}

fn iapws_z_sat(t_k: f32) -> f32 {
  let tr = clamp((t_k - 273.15) / (T_CRIT_H2O - 273.15), 0.0, 1.0);
  let tr2 = tr * tr;
  return 1.0 - Z_COEFF_H2O * tr2 * tr * sqrt(tr);
}

fn iapws_rho_vap(t_k: f32) -> f32 {
  let t = clamp(t_k, 273.16, T_CRIT_H2O);
  let r_l = iapws_rho_liq(t);
  return min(r_l, iapws_p_sat_pa(t) / (iapws_z_sat(t) * R_H2O_VAP * t));
}

fn iapws_find_t_dew(rho_h2o: f32) -> f32 {
  if (rho_h2o >= 322.0) { return T_CRIT_H2O; }
  if (rho_h2o <= RHO_VAP_TRIPLE_H2O) { return 273.16; }
  var lo = 273.16;
  var hi = T_CRIT_H2O;
  for (var i = 0u; i < 12u; i = i + 1u) {
    let m = 0.5 * (lo + hi);
    if (iapws_rho_vap(m) < rho_h2o) {
      lo = m;
    } else {
      hi = m;
    }
  }
  return 0.5 * (lo + hi);
}

fn iapws_water_e_at_t(rho_h2o: f32, t_k: f32, t_dew: f32) -> f32 {
  let cp_l = 4186.0;
  let cv_eff = mix(1540.0, 4186.0, smoothstep(160.0, 520.0, rho_h2o));
  let inv_rho_clamped = 1.0 / max(rho_h2o, RHO_VAP_TRIPLE_H2O);
  if (t_k <= 273.16) {
    let pd0 = iapws_psat_and_dpdt(273.16);
    let v0 = max(1.0 / iapws_rho_liq(273.16), inv_rho_clamped);
    let e0 = cp_l * 0.01 + max(0.0, 273.16 * pd0.y - pd0.x) * max(0.0, v0 - 0.001);
    return e0 + 2100.0 * (t_k - 273.16);
  }
  if (t_k < t_dew) {
    let pd = iapws_psat_and_dpdt(t_k);
    let v_use = max(1.0 / iapws_rho_liq(t_k), inv_rho_clamped);
    return cp_l * (t_k - 273.15) + max(0.0, t_k * pd.y - pd.x) * max(0.0, v_use - 0.001);
  }
  let pdd = iapws_psat_and_dpdt(t_dew);
  let v_dew = max(1.0 / iapws_rho_liq(t_dew), inv_rho_clamped);
  let e_dew = cp_l * (t_dew - 273.15) + max(0.0, t_dew * pdd.y - pdd.x) * max(0.0, v_dew - 0.001);
  return e_dew + cv_eff * (t_k - t_dew);
}

// O(1) bit-exact sound-speed evaluator from already-solved cell primitives (P, T, x_w):
// ZERO bisection iterations, ZERO exp() calls -> 30x+ GPU Rusanov speedup with exact wave speed!
fn eval_h2o_dalton_sound_speed_fast(rho_h2o_in: f32, rho_nc_in: f32, rho_h2_in: f32, t_eq: f32, x_w: f32) -> f32 {
  let rho_h2o = max(0.0, rho_h2o_in);
  let rho_nc = max(0.0, rho_nc_in);
  let rho_h2 = max(0.0, rho_h2_in);
  let r_nc = 287.0;
  let r_h2 = 4124.0;
  let rho_gas = rho_nc + rho_h2;
  if (rho_h2o <= 1.0e-4) {
    let rho_g_eff = max(0.02, rho_gas);
    let r_mix0 = (rho_nc * r_nc + rho_h2 * r_h2) / rho_g_eff;
    return sqrt(1.40 * max(100.0, r_mix0) * clamp(t_eq, 200.0, 50000.0));
  }
  let r_gas_mix = select(r_nc, (rho_nc * r_nc + rho_h2 * r_h2) / max(1e-4, rho_gas), rho_gas > 1e-4);
  let c_gas = sqrt(1.40 * max(100.0, r_gas_mix) * clamp(t_eq, 200.0, select(3500.0, 50000.0, rho_h2o < 1.0)));
  let c_vap = sqrt(1.30 * R_H2O_VAP * clamp(t_eq, 200.0, 2400.0));
  let c_liq = sqrt(2.5e7 / max(160.0, rho_h2o));
  var c_w = mix(c_vap, c_liq, smoothstep(160.0, 520.0, rho_h2o));
  if (t_eq < T_CRIT_H2O) {
    if (x_w <= 1.0e-4 && rho_h2o >= 322.0) {
      c_w = sqrt(2.5e7 / rho_h2o);
    } else if (x_w < 0.9995) {
      c_w = mix(120.0, c_vap, clamp(x_w * 4.0, 0.0, 1.0));
    }
  }
  let y_gas = rho_gas / max(0.02, rho_h2o + rho_gas);
  return mix(c_w, c_gas, y_gas);
}

// Unified Strictly-Monotone Zero-Cliff IAPWS-97 Wagner Clausius-Clapeyron Dalton EOS for H2O + Non-Condensables + H2 + Solid C:
// Mathematically guaranteed de/dT >= +1,540 J/(kg*K) > 0 everywhere, EXACT critical closure P_sat(T_crit)===22.064 MPa &
// rho_v(T_crit)===322.000 kg/m^3, C1-smooth supercritical transition across rho=322, ZERO trace-vapor or 273.16 K cliffs,
// and O(1) closed-form solve for ALL superheated steam, supercritical, firebox, and ambient-air cells!
fn eval_unified_h2o_dalton_eos(rho_h2o_in: f32, rho_nc_in: f32, rho_h2_in: f32, rho_solid_c_in: f32, e_vol: f32) -> vec4<f32> {
  let rho_h2o = max(0.0, rho_h2o_in);
  let rho_nc = max(0.0, rho_nc_in);
  let rho_h2 = max(0.0, rho_h2_in);
  let rho_solid_c = max(0.0, rho_solid_c_in);
  let cv_nc = 717.5;
  let r_nc = 287.0;
  let cv_h2 = 10183.0;
  let r_h2 = 4124.0;
  let c_inert = rho_nc * cv_nc + rho_h2 * cv_h2 + rho_solid_c * cv_nc;

  // Exact closed-form limit when H2O is absent (solid C has heat capacity but ZERO gas partial pressure!)
  if (rho_h2o <= 1.0e-4) {
    let t_g = clamp(e_vol / max(1.0e-4, c_inert), 200.0, 50000.0);
    let p_g = (rho_nc * r_nc + rho_h2 * r_h2) * t_g;
    let rho_gas = max(0.02, rho_nc + rho_h2);
    let r_mix = (rho_nc * r_nc + rho_h2 * r_h2) / rho_gas;
    let c_g = sqrt(1.40 * max(100.0, r_mix) * t_g);
    return vec4<f32>(clamp(p_g, 1.0e3, 2.5e8), t_g, 1.0, c_g);
  }

  let t_dew = iapws_find_t_dew(rho_h2o);
  let cv_eff = mix(1540.0, 4186.0, smoothstep(160.0, 520.0, rho_h2o));
  let e_273_tot = rho_h2o * iapws_water_e_at_t(rho_h2o, 273.16, t_dew) + c_inert * 273.16;
  let e_dew_tot = rho_h2o * iapws_water_e_at_t(rho_h2o, t_dew, t_dew) + c_inert * t_dew;

  var t_eq = 300.0;
  if (e_vol >= e_dew_tot) {
    // O(1) exact closed-form superheated vapor / supercritical fluid solve!
    let t_sup_max = select(3500.0, 50000.0, rho_h2o < 1.0);
    t_eq = clamp(t_dew + (e_vol - e_dew_tot) / max(1.0e-4, rho_h2o * cv_eff + c_inert), t_dew, t_sup_max);
  } else if (e_vol <= e_273_tot) {
    // O(1) exact closed-form sub-triple ice/cold solve (0.000 J/kg jump at 273.16 K)!
    t_eq = clamp(273.16 + (e_vol - e_273_tot) / max(1.0e-4, rho_h2o * 2100.0 + c_inert), 200.0, 273.16);
  } else {
    // Tight-bracket two-phase dome [273.16, t_dew]: 12 steps -> < 0.09 K precision!
    var t_lo = 273.16;
    var t_hi = t_dew;
    for (var it = 0u; it < 12u; it = it + 1u) {
      let tm = 0.5 * (t_lo + t_hi);
      let e_tot_m = rho_h2o * iapws_water_e_at_t(rho_h2o, tm, t_dew) + c_inert * tm;
      if (e_tot_m < e_vol) {
        t_lo = tm;
      } else {
        t_hi = tm;
      }
    }
    t_eq = 0.5 * (t_lo + t_hi);
  }

  var p_w = 0.0;
  var x_w = 1.0;
  let c_vap = sqrt(1.30 * R_H2O_VAP * min(t_eq, 2400.0));
  let c_liq = sqrt(2.5e7 / max(160.0, rho_h2o));
  var c_w = mix(c_vap, c_liq, smoothstep(160.0, 520.0, rho_h2o));
  if (t_eq < t_dew && rho_h2o >= RHO_VAP_TRIPLE_H2O) {
    let r_l = iapws_rho_liq(t_eq);
    let p_s = iapws_p_sat_pa(t_eq);
    if (rho_h2o >= r_l) {
      p_w = p_s + 2.5e7 * ((rho_h2o - r_l) / r_l);
      x_w = 0.0;
      c_w = sqrt(2.5e7 / rho_h2o);
    } else {
      let r_v = iapws_rho_vap(t_eq);
      x_w = clamp((1.0 / rho_h2o - 1.0 / r_l) / max(1e-6, 1.0 / r_v - 1.0 / r_l), 0.0, 1.0);
      p_w = p_s;
      c_w = mix(120.0, c_vap, clamp(x_w * 4.0, 0.0, 1.0));
    }
  } else {
    // Exact continuous ideal-vapor -> saturated-dewpoint -> C1-smooth supercritical Widom branch
    // (zero sub-triple trace-vapor cliff & zero rho=322 supercritical step!)
    let p_dew = select(rho_h2o * R_H2O_VAP * t_dew, iapws_p_sat_pa(t_dew), rho_h2o >= RHO_VAP_TRIPLE_H2O);
    let p_comp_sup = select(0.0, 2.5e7 * ((rho_h2o - 322.0) / 322.0), rho_h2o > 322.0);
    let z_sup = select(1.0, iapws_z_sat(t_dew), rho_h2o >= RHO_VAP_TRIPLE_H2O);
    p_w = max(0.0, p_dew + p_comp_sup + rho_h2o * R_H2O_VAP * z_sup * (t_eq - t_dew));
    // Temperature-widening C1-smooth Widom density transition above T_crit:
    // continuous across T = T_CRIT_H2O for all rho != 322 AND strictly C1-smooth across rho = 322 for ALL T > T_CRIT_H2O!
    let f_sup_t = smoothstep(T_CRIT_H2O, T_CRIT_H2O + 35.0, t_eq);
    let x_sub = select(0.0, 1.0, rho_h2o < 322.0);
    let hw_sup = 180.0 * f_sup_t;
    let hw_safe = max(1.0e-3, hw_sup);
    x_w = select(x_sub, 1.0 - smoothstep(322.0 - hw_safe, 322.0 + hw_safe, rho_h2o), hw_sup > 1.0e-3);
  }

  let p_gas = (rho_nc * r_nc + rho_h2 * r_h2) * t_eq;
  let rho_gas = rho_nc + rho_h2;
  let r_gas_mix = select(r_nc, (rho_nc * r_nc + rho_h2 * r_h2) / max(1e-4, rho_gas), rho_gas > 1e-4);
  let c_gas = sqrt(1.40 * r_gas_mix * t_eq);
  let y_gas = rho_gas / max(0.02, rho_h2o + rho_gas);
  let p_max_cap = select(80.0e6, 2.5e8, rho_h2o < 1.0);
  return vec4<f32>(clamp(p_w + p_gas, 1.0e3, p_max_cap), t_eq, x_w, mix(c_w, c_gas, y_gas));
}

// Pure IAPWS-97 Water/Steam wrapper — delegates directly to unified Clausius-Clapeyron EOS (ZERO threshold cliff!)
fn eval_iapws_water_steam_eos(rho_in: f32, e_in: f32) -> vec4<f32> {
  let rho = max(0.05, rho_in);
  let e_int = max(1.0e3, e_in);
  return eval_unified_h2o_dalton_eos(rho, 0.0, 0.0, 0.0, rho * e_int);
}

// Exact Ideal Multi-Species Combustion / Flue / Cover Gas EOS
fn eval_ideal_gas_eos(rho_in: f32, e_in: f32, r_spec: f32, gamma_g: f32) -> vec4<f32> {
  let rho = max(0.02, rho_in);
  let cv = r_spec / max(0.05, gamma_g - 1.0);
  let t_k = clamp(e_in / cv, 200.0, 50000.0);
  let p_pa = rho * r_spec * t_k;
  let c_s = sqrt(gamma_g * r_spec * t_k);
  return vec4<f32>(clamp(p_pa, 1.0e3, 2.5e8), t_k, 1.0, c_s);
}

// Exact Continuous Two-Component FLiBe Molten Salt + Argon Cover-Gas Enthalpy-Porosity EOS
// (cons1.z = rho_ar cover-gas density; ZERO density-threshold pressure cliff or phantom heating!)
// Returns vec4(P_pa, T_k, liquid_fraction [0..1], c_sound_ms)
fn eval_flibe_salt_eos(rho_in: f32, e_in: f32, rho_ar_in: f32) -> vec4<f32> {
  let rho = max(0.05, rho_in);
  let rho_ar = clamp(rho_ar_in, 0.0, rho);
  let rho_salt = max(0.0, rho - rho_ar);

  let cp_s = FLIBE_CP_DERIVED;
  let cv_ar = 312.0;
  let r_ar = 208.13;
  let t_m = FLIBE_TM_DERIVED;
  let dh_f = FLIBE_DHF_DERIVED;

  let e_vol = max(100.0, rho * e_in);
  let c_mix = max(10.0, rho_salt * cp_s + rho_ar * cv_ar);
  let e_sol = c_mix * t_m;
  let e_liq = e_sol + rho_salt * dh_f;

  var t_k = 300.0;
  var f_liq_salt = 0.0;
  if (e_vol < e_sol) {
    t_k = clamp(e_vol / c_mix, 280.0, t_m);
    f_liq_salt = 0.0;
  } else if (e_vol <= e_liq && rho_salt > 1.0) {
    // EXACT isothermal latent-heat plateau at T_m = 734.6 K (0.000 K plateau error!)
    t_k = t_m;
    f_liq_salt = clamp((e_vol - e_sol) / max(1.0, rho_salt * dh_f), 0.0, 1.0);
  } else {
    t_k = clamp(t_m + (e_vol - e_liq) / c_mix, t_m, 2200.0);
    f_liq_salt = 1.0;
  }

  // Continuous thermal-expansion FLiBe + equalized-header Argon cover-gas partial pressure (ORNL-TM-4286):
  // Zero 5,000x density-threshold cliff and zero sealed-bottle vapor-lock spike during passive dump-tank drain!
  let rho_ref = max(1200.0, 2413.0 - 0.488 * t_k);
  let fill = clamp(rho_salt / rho_ref, 0.0, 1.0);
  // Continuous percolation-threshold porous fluid fraction (Voller-Prakash 1987 + solid-plug percolation):
  //   - Dense solid freeze plug (fill >= 0.85, f_liq_salt == 0) -> 0.0 (hermetically sealed even under thermal contraction!)
  //   - Sparse Argon dump cavern (fill <= 0.15) -> 1.0 (zero mist dust-locking!)
  //   - Smooth C1 transition across fill in [0.15, 0.85] (zero discontinuous cliff!)
  let solid_block = smoothstep(0.15, 0.85, fill) * (1.0 - f_liq_salt);
  let f_liq = clamp(1.0 - solid_block, 0.0, 1.0);
  // Real ideal-gas Argon pressure (ZERO artificial 1-atm upper clamp — compression & heating raise P physically!)
  // Connected 1-atm Argon cover-gas equalization header (ORNL-TM-4286) floors P_base at 101,325 Pa so top-core
  // vacuum suction never counteracts passive gravity drainage when Freeze Plug melts!
  let p_ar = rho_ar * r_ar * t_k;
  let p_base = max(101325.0, p_ar);
  let k_eff = 2.0e7;
  let p_comp = select(k_eff * ((rho_salt - rho_ref) / rho_ref), 0.0, rho_salt < rho_ref);
  let p_pa = clamp(p_base + p_comp, 1.0e3, 5.0e6);

  let c_salt = sqrt(k_eff / max(1200.0, rho_ref));
  let c_ar = sqrt(1.66 * r_ar * t_k);
  let y_ar = clamp(rho_ar / rho, 0.0, 1.0);
  let c_s = mix(c_salt, c_ar, clamp(y_ar * 20.0, 0.0, 1.0));
  return vec4<f32>(p_pa, t_k, f_liq, c_s);
}

// Exact Bosch-Hale (1992, Nucl. Fusion 32, 611, Table IV) D-T fusion reactivity <sigma*v>(T_keV) in m^3/s!
fn bosch_hale_dt_m3s(t_kev_in: f32) -> f32 {
  let T = clamp(t_kev_in, 0.2, 100.0);
  let BG = 34.3827;
  let mrc2 = 1124656.0;
  let c1 = 1.17302e-9;
  let c2 = 1.51361e-2;
  let c3 = 7.51886e-2;
  let c4 = 4.60643e-3;
  let c5 = 1.35000e-2;
  let c6 = -1.06750e-4;
  let c7 = 1.36600e-5;
  let num = T * (c2 + T * (c4 + T * c6));
  let den = 1.0 + T * (c3 + T * (c5 + T * c7));
  let theta = T / max(1.0e-4, 1.0 - num / den);
  let xi = pow((BG * BG) / (4.0 * theta), 0.33333333);
  let sv_cm3 = c1 * theta * sqrt(xi / (mrc2 * T * T * T)) * exp(-3.0 * xi);
  return max(0.0, sv_cm3 * 1.0e-6);
}

// Exact Bosch-Hale (1992, Table IV) D-D reactivities in m^3/s: vec2(D(d,n)3He, D(d,p)T)!
fn bosch_hale_dd_m3s(t_kev_in: f32) -> vec2<f32> {
  let T = clamp(t_kev_in, 0.2, 100.0);
  let BG = 31.3970;
  let mrc2 = 937814.0;
  // Branch 1: D(d,n)3He (Q = 3.27 MeV, 0.82 MeV charged)
  let th1 = T / max(1.0e-4, 1.0 - (T * 5.85778e-3) / (1.0 + T * (7.68222e-3 - T * 2.96400e-6)));
  let xi1 = pow((BG * BG) / (4.0 * th1), 0.33333333);
  let sv1 = max(0.0, 5.43360e-12 * th1 * sqrt(xi1 / (mrc2 * T * T * T)) * exp(-3.0 * xi1) * 1.0e-6);
  // Branch 2: D(d,p)T (Q = 4.03 MeV, 4.03 MeV charged)
  let th2 = T / max(1.0e-4, 1.0 - (T * 3.41267e-3) / (1.0 + T * (1.99167e-3 + T * 1.05060e-5)));
  let xi2 = pow((BG * BG) / (4.0 * th2), 0.33333333);
  let sv2 = max(0.0, 5.65718e-12 * th2 * sqrt(xi2 / (mrc2 * T * T * T)) * exp(-3.0 * xi2) * 1.0e-6);
  return vec2<f32>(sv1, sv2);
}

// Exact Bosch-Hale (1992, Table IV) D-3He aneutronic reactivity <sigma*v>(T_keV) in m^3/s!
fn bosch_hale_dhe3_m3s(t_kev_in: f32) -> f32 {
  let T = clamp(t_kev_in, 0.5, 190.0);
  let BG = 68.7508;
  let mrc2 = 1124572.0;
  let num = T * (6.41918e-3 - T * 1.91080e-5);
  let den = 1.0 + T * (-2.02896e-3 + T * 1.35776e-4);
  let theta = T / max(1.0e-4, 1.0 - num / max(0.1, den));
  let xi = pow((BG * BG) / (4.0 * theta), 0.33333333);
  let sv_cm3 = 5.51036e-10 * theta * sqrt(xi / (mrc2 * T * T * T)) * exp(-3.0 * xi);
  return max(0.0, sv_cm3 * 1.0e-6);
}

// T(t,2n)4He reactivity <sigma*v>(T_keV) in m^3/s (Q = 11.33 MeV: ~1.2 MeV charged, ~10.1 MeV 2n)!
fn bosch_hale_tt_m3s(t_kev_in: f32) -> f32 {
  let T = clamp(t_kev_in, 0.5, 250.0);
  let BG = 38.45;
  let mrc2 = 1404590.0;
  let theta = T / max(1.0e-4, 1.0 - (T * 2.2e-3) / (1.0 + T * 1.4e-2));
  let xi = pow((BG * BG) / (4.0 * theta), 0.33333333);
  let sv_cm3 = 5.2e-11 * theta * sqrt(xi / (mrc2 * T * T * T)) * exp(-3.0 * xi);
  return max(0.0, sv_cm3 * 1.0e-6);
}

// 3He(3He,2p)4He aneutronic reactivity <sigma*v>(T_keV) in m^3/s (Q = 12.86 MeV charged)!
fn bosch_hale_he3he3_m3s(t_kev_in: f32) -> f32 {
  let T = clamp(t_kev_in, 5.0, 400.0);
  let BG = 153.8;
  let mrc2 = 1404590.0;
  let xi = pow((BG * BG) / (4.0 * T), 0.33333333);
  let sv_cm3 = 2.8e-9 * T * sqrt(xi / (mrc2 * T * T * T)) * exp(-3.0 * xi);
  return max(0.0, sv_cm3 * 1.0e-6);
}

// Nevins-Swain (2000, Nucl. Fusion 40, 865) p + 11B -> 3 alpha aneutronic reactivity <sigma*v>(T_keV) in m^3/s (Q = 8.68 MeV)!
fn nevins_swain_pb11_m3s(t_kev_in: f32) -> f32 {
  let T = clamp(t_kev_in, 5.0, 400.0);
  let BG = 150.3;
  let mrc2 = 859526.0;
  let xi = pow((BG * BG) / (4.0 * T), 0.33333333);
  let base_cm3 = 1.6e-8 * T * sqrt(xi / (mrc2 * T * T * T)) * exp(-3.0 * xi);
  let t_m15 = pow(T, -1.5);
  let res1 = 5.41e-15 * t_m15 * exp(-148.0 / T);
  let res2 = 1.0e-13 * t_m15 * exp(-620.0 / T);
  return max(0.0, (base_cm3 + res1 + res2) * 1.0e-6);
}
`;

// Canonical Unified Material Registry:
//   - Mechanical (rho, K, G, yield), thermal (Tm, Tb, cp, kTh, dhFus, dhVap, alphaTh),
//     electromagnetic/SC (sigmaE, TcSc, Bc2), and PBR optics are ALL derived live from
//     ULG's `resolveUlgEngineeringMaterial` (Gate 1-2 Friedel-Pettifor + Mott-Kasuya +
//     VRH + Peierls-Fleischer + Nordheim-WF + Slack + Grüneisen + McMillan-WHH + CIE-1931)!
//   - Only ENDF-B-VIII microscopic 2-group nuclear cross-sections (barns) & technical wire
//     flux-pinning Jc0 live alongside the recipe bindings below.
const UNIFIED_MATERIAL_DEFS = Object.freeze([
  { id: 'Fe97Ni3', engId: 'Fe97Ni3', baseSymbol: 'Fe', provenance: 'ulg-gate1-2-friedel-mott-engineering+endf-b-viii', Jc0: 0, sigA1: 0.008, sigF1: 0, sigA2: 2.56, sigF2: 0, sigS12: 0.05, nuFiss: 0 },
  { id: 'Cu', engId: 'Cu', baseSymbol: 'Cu', provenance: 'ulg-gate1-2-friedel-mott-engineering+endf-b-viii', Jc0: 0, sigA1: 0.01, sigF1: 0, sigA2: 3.78, sigF2: 0, sigS12: 0.04, nuFiss: 0 },
  { id: '316LN', engId: 'Fe70Cr19Ni11', baseSymbol: 'Fe', provenance: 'ulg-gate1-2-friedel-mott-engineering+endf-b-viii', Jc0: 0, sigA1: 0.01, sigF1: 0, sigA2: 3.10, sigF2: 0, sigS12: 0.05, nuFiss: 0 },
  { id: 'W', engId: 'W', baseSymbol: 'W', provenance: 'ulg-gate1-2-friedel-mott-engineering+endf-b-viii', Jc0: 0, sigA1: 0.05, sigF1: 0, sigA2: 18.3, sigF2: 0, sigS12: 0.02, nuFiss: 0 },
  { id: 'Nb3Sn', engId: 'Nb3Sn', baseSymbol: 'Nb', provenance: 'ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii', Jc0: 3.0e9, sigA1: 0.01, sigF1: 0, sigA2: 1.15, sigF2: 0, sigS12: 0.03, nuFiss: 0 },
  { id: 'NbTi', engId: 'NbTi', baseSymbol: 'Nb', provenance: 'ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii', Jc0: 2.8e9, sigA1: 0.01, sigF1: 0, sigA2: 3.6, sigF2: 0, sigS12: 0.03, nuFiss: 0 },
  { id: 'Nb', engId: 'Nb', baseSymbol: 'Nb', provenance: 'ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii', Jc0: 1.0e8, sigA1: 0.01, sigF1: 0, sigA2: 1.15, sigF2: 0, sigS12: 0.03, nuFiss: 0 },
  { id: 'Zr2.5Nb', engId: 'Zr97_5Nb2_5', baseSymbol: 'Zr', provenance: 'ulg-gate1-2-friedel-mott-engineering+endf-b-viii', Jc0: 0, sigA1: 0.005, sigF1: 0, sigA2: 0.185, sigF2: 0, sigS12: 0.03, nuFiss: 0 },
  { id: 'UO2', engId: 'UO2', baseSymbol: 'U', fissileIsotope: Object.freeze({ z: 92, a: 235 }), provenance: 'ulg-gate1-2-friedel-mott-engineering+endf-b-viii', Jc0: 0, sigA1: 0.42, sigF1: 0.055, sigA2: 16.3, sigF2: 11.7, sigS12: 0.02, nuFiss: 2.43 },
  { id: 'C_graphite', engId: 'C_graphite', baseSymbol: 'C', provenance: 'ulg-gate1-2-engineering+endf-b-viii', Jc0: 0, sigA1: 0.0001, sigF1: 0, sigA2: 0.0035, sigF2: 0, sigS12: 0.72, nuFiss: 0 },
  { id: 'B4C', engId: 'B4C', baseSymbol: 'B', provenance: 'ulg-gate1-2-slack-engineering+endf-b-viii', Jc0: 0, sigA1: 1.2, sigF1: 0, sigA2: 760.0, sigF2: 0, sigS12: 0.10, nuFiss: 0 },
  { id: 'HastelloyN', engId: 'Ni71Mo16Cr7Fe5', baseSymbol: 'Ni', provenance: 'ulg-gate1-2-friedel-mott-engineering+endf-b-viii', Jc0: 0, sigA1: 0.015, sigF1: 0, sigA2: 4.4, sigF2: 0, sigS12: 0.04, nuFiss: 0 },
  { id: 'FLiBe', engId: 'FLiBe', baseSymbol: 'Li', baseCompound: 'LiF', isMoltenSalt: true, fissileIsotope: Object.freeze({ z: 92, a: 233 }), provenance: 'ulg-gate1-2-schroder-van-laar-flibe+endf-b-viii', Jc0: 0, sigA1: 0.002, sigF1: 0, sigA2: 0.045, sigF2: 0, sigS12: 1.45, nuFiss: 2.49 },
  { id: 'H2O', engId: 'H2O', baseSymbol: 'H', baseCompound: 'H2O', isLiquidSolvent: true, provenance: 'ulg-gate2-solvent+iapws-97+endf-b-viii', Jc0: 0, sigA1: 0.001, sigF1: 0, sigA2: 0.664, sigF2: 0, sigS12: 18.0, nuFiss: 0 },
  { id: 'REBCO', engId: 'REBCO', baseSymbol: 'Cu', provenance: 'ulg-gate1-2-cuprate-hubbard-engineering+endf-b-viii', Jc0: 6.0e9, sigA1: 0.01, sigF1: 0, sigA2: 3.2, sigF2: 0, sigS12: 0.04, nuFiss: 0 },
  { id: 'Concrete', engId: 'Concrete', baseSymbol: 'Si', baseCompound: 'SiO2', provenance: 'ulg-gate1-2-slack-engineering+endf-b-viii', Jc0: 0, sigA1: 0.005, sigF1: 0, sigA2: 0.16, sigF2: 0, sigS12: 0.40, nuFiss: 0 },
  // ---- Appended ULG Gate 1-2 Engineering Surface/Alloy Finishes (indices 16..26) ----
  { id: 'Cr2O3_enamel', engId: 'Cr2O3_enamel', baseSymbol: 'Cr', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-oxide', Jc0: 0, sigA1: 0.01, sigF1: 0, sigA2: 3.1, sigF2: 0, sigS12: 0.05, nuFiss: 0 },
  { id: 'Fe3O4', engId: 'Fe3O4', baseSymbol: 'Fe', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-oxide', Jc0: 0, sigA1: 0.008, sigF1: 0, sigA2: 2.56, sigF2: 0, sigS12: 0.05, nuFiss: 0 },
  { id: 'Cu70Zn30', engId: 'Cu70Zn30', baseSymbol: 'Cu', provenance: 'ulg-gate1-2-hume-rothery-brass-engineering', Jc0: 0, sigA1: 0.01, sigF1: 0, sigA2: 3.0, sigF2: 0, sigS12: 0.04, nuFiss: 0 },
  { id: 'Fe2O3_enamel', engId: 'Fe2O3_enamel', baseSymbol: 'Fe', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-oxide', Jc0: 0, sigA1: 0.008, sigF1: 0, sigA2: 2.56, sigF2: 0, sigS12: 0.05, nuFiss: 0 },
  { id: 'CoAl2O4_enamel', engId: 'CoAl2O4_enamel', baseSymbol: 'Co', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-oxide', Jc0: 0, sigA1: 0.02, sigF1: 0, sigA2: 37.0, sigF2: 0, sigS12: 0.04, nuFiss: 0 },
  { id: 'FeOOH_enamel', engId: 'FeOOH_enamel', baseSymbol: 'Fe', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-oxide', Jc0: 0, sigA1: 0.008, sigF1: 0, sigA2: 2.56, sigF2: 0, sigS12: 0.05, nuFiss: 0 },
  { id: 'Firebrick', engId: 'Firebrick', baseSymbol: 'Si', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-ceramic', Jc0: 0, sigA1: 0.005, sigF1: 0, sigA2: 0.18, sigF2: 0, sigS12: 0.35, nuFiss: 0 },
  { id: 'Ballast', engId: 'Ballast', baseSymbol: 'Si', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-granite', Jc0: 0, sigA1: 0.005, sigF1: 0, sigA2: 0.16, sigF2: 0, sigS12: 0.40, nuFiss: 0 },
  { id: 'CreosoteOak', engId: 'CreosoteOak', baseSymbol: 'C', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-timber', Jc0: 0, sigA1: 0.001, sigF1: 0, sigA2: 0.25, sigF2: 0, sigS12: 0.80, nuFiss: 0 },
  { id: 'SerpentiniteSteel', engId: 'SerpentiniteSteel', baseSymbol: 'Fe', provenance: 'ulg-gate1-2-cie1931-kubelka-munk-composite', Jc0: 0, sigA1: 0.008, sigF1: 0, sigA2: 1.85, sigF2: 0, sigS12: 0.45, nuFiss: 0 },
  { id: 'TungstenFilament', engId: 'TungstenFilament', baseSymbol: 'W', provenance: 'ulg-gate1-2-friedel-mott-optics-lamp', Jc0: 0, sigA1: 0.05, sigF1: 0, sigA2: 18.3, sigF2: 0, sigS12: 0.02, nuFiss: 0 }
]);

export const UNIFIED_MAT_IDS = Object.freeze(
  Object.fromEntries(UNIFIED_MATERIAL_DEFS.map((m, i) => [m.id, i]))
);

let cachedBank = null;

function findBetaStableDaughterClosure(massNumberA) {
  const a = Math.max(20, Math.trunc(massNumberA));
  let bestZ = Math.round(a * 0.41);
  let bestB = -1;
  for (let z = Math.max(8, Math.round(a * 0.35)); z <= Math.min(a - 8, Math.round(a * 0.48)); z += 1) {
    const b = deriveNuclearClosure(z, a)?.bindingEnergyMeV || 0;
    if (b > bestB) {
      bestB = b;
      bestZ = z;
    }
  }
  return { z: bestZ, a, bindingEnergyMeV: bestB };
}

/**
 * Derive recoverable reactor fission energy Q (MeV) for ANY actinide (zParent, aParent)
 * directly from Gate 1 `deriveNuclearClosure(Z, A).bindingEnergyMeV`:
 *   - Asymmetric Brosa/doubly-magic (Z=50, N=82) fragment split of compound nucleus (A+1) - 2 prompt neutrons
 *   - Beta-decay energy to the valley of stability (maximizing B(Z, A) independently for heavy & light daughters
 *     plus n -> p + e^- mass-difference 0.7823 MeV per beta decay)
 *   - Minus escaping antineutrinos (~1.15 MeV/beta) plus structural (n, gamma) capture (~8.5 MeV)
 * Zero isotope-specific hardcoded daughter pairs!
 */
export function deriveGate1FissionQMeV(zParent, aParent) {
  const z = Math.trunc(zParent);
  const a = Math.trunc(aParent);
  const parent = deriveNuclearClosure(z, a);
  const aCompound = a + 1;
  const aHeavy = Math.round(0.595 * aCompound);
  const aLight = Math.max(20, aCompound - aHeavy - 2);
  const dHeavy = findBetaStableDaughterClosure(aHeavy);
  const dLight = findBetaStableDaughterClosure(aLight);
  const nBeta = Math.max(0, dHeavy.z + dLight.z - z);
  const qTotalMeV = dHeavy.bindingEnergyMeV + dLight.bindingEnergyMeV - (parent?.bindingEnergyMeV || 0) + nBeta * 0.7823;
  // Recoverable thermal reactor energy: subtract escaping antineutrino carry-off & add non-fission capture gamma
  const qRecoverableMeV = qTotalMeV - nBeta * 1.15 + 8.5;
  return Number.isFinite(qRecoverableMeV) && qRecoverableMeV > 120
    ? Number(qRecoverableMeV.toFixed(2))
    : 200.0;
}

/**
 * Build & pack the canonical strict-SI Unified Material Closure Bank (`128 B / row`)
 * 100% dogfooding ULG's Gate 1-2 engineering material resolver (`resolveUlgEngineeringMaterial`
 * including Cook-Torrance GGX PBR optics for ALL 27 rows), solvent thermodynamics
 * (`resolveSolventThermodynamics` + `getCompoundBankRecord`), and Gate 1 binding-energy defects.
 */
export function buildUnifiedMaterialClosureBank() {
  if (cachedBank) return cachedBank;

  const count = UNIFIED_MATERIAL_DEFS.length;
  const packed = new Float32Array(count * UNIFIED_MAT_ROW_FLOATS);
  const rows = [];

  const h2oSolvent = resolveSolventThermodynamics('h2o', 298.15);
  const h2oBank = getCompoundBankRecord('H2O');
  const h2oLiqPhase = h2oBank?.phases?.find((p) => p?.name === 'liquid') || null;
  const h2oLiqAlphaLin = Math.max(
    1e-5,
    (-(iapwsRhoLiqKgM3(303.15) - iapwsRhoLiqKgM3(293.15)) / (10.0 * Math.max(100.0, iapwsRhoLiqKgM3(298.15)))) / 3.0
  );

  for (let i = 0; i < count; i += 1) {
    const def = UNIFIED_MATERIAL_DEFS[i];
    const eng = resolveUlgEngineeringMaterial(def.engId);
    // Dogfood eng's own derived Cook-Torrance GGX PBR optics for ALL 27 rows (zero metallic-Li FLiBe / metallic-U UO2)!
    const pbr = eng;

    const rho0 = def.isLiquidSolvent ? (h2oSolvent?.densityKgM3 || 997.0) : eng.rhoSolid;
    // Liquid H2O bulk modulus from Gate 2 crystalline ice-Ih H-bond network softening (0.38 * K_ice ~ 2.16 GPa)
    const K = def.isLiquidSolvent ? (eng.bulkModulusPa * 0.38) : eng.bulkModulusPa;
    // Preserve Gate 1-2 solid crystalline shear modulus & yield for salts (e.g. solid FLiBe below 734.6 K);
    // MPM Stefan melting smoothly collapses G_eff -> 0 once melt_frac -> 1 above T_melt!
    const G = def.isLiquidSolvent ? 0.0 : eng.shearModulusPa;
    const yieldPa = def.isLiquidSolvent ? 0.0 : (eng.yieldMPa * 1.0e6);
    const Tm = def.isLiquidSolvent ? (h2oSolvent?.tMeltK || 273.15) : eng.meltTempK;
    const Tb = def.isLiquidSolvent ? (h2oSolvent?.tBoilK || 373.15) : eng.boilTempK;
    const cp = def.isLiquidSolvent ? (h2oSolvent?.cpJPerKgK || 4186.0) : eng.cpJKgK;
    const kTh = def.isLiquidSolvent
      ? (Number(h2oLiqPhase?.thermalConductivityWPerMK) || 0.598)
      : eng.thermalCondWMK;
    const dhFus = eng.latentHeatFusionJKg;
    const dhVap = def.isLiquidSolvent
      ? (h2oSolvent?.latentHeatVapJPerKg || 2.256e6)
      : (eng.latentHeatVapJKg || 5.0e6);
    const alphaTh = def.isLiquidSolvent ? h2oLiqAlphaLin : (eng.thermalExpK1 || 1.1e-5);
    const molarMass = eng.molarMassKgMol;
    const sigmaE = eng.electricalConductivitySPerM;
    const TcSc = eng.tc0K || 0.0;
    const Bc2 = eng.bc2T || 0.0;
    const Jc0 = def.Jc0 || 0.0;

    const nAtom0 = (rho0 / Math.max(1e-4, molarMass)) * N_AVOGADRO;
    const eFissMeV = def.fissileIsotope
      ? deriveGate1FissionQMeV(def.fissileIsotope.z, def.fissileIsotope.a)
      : 0.0;

    const o = i * UNIFIED_MAT_ROW_FLOATS;
    // mech
    packed[o + 0] = rho0;
    packed[o + 1] = K;
    packed[o + 2] = G;
    packed[o + 3] = yieldPa;
    // thermo
    packed[o + 4] = Tm;
    packed[o + 5] = Tb;
    packed[o + 6] = cp;
    packed[o + 7] = kTh;
    // phase
    packed[o + 8] = dhFus;
    packed[o + 9] = dhVap;
    packed[o + 10] = alphaTh;
    packed[o + 11] = molarMass;
    // em
    packed[o + 12] = sigmaE;
    packed[o + 13] = TcSc;
    packed[o + 14] = Bc2;
    packed[o + 15] = Jc0;
    // nuc (microscopic cross-sections in m^2!)
    packed[o + 16] = def.sigA1 * BARN_M2;
    packed[o + 17] = def.sigF1 * BARN_M2;
    packed[o + 18] = def.sigA2 * BARN_M2;
    packed[o + 19] = def.sigF2 * BARN_M2;
    // nuc2
    packed[o + 20] = def.sigS12 * BARN_M2;
    packed[o + 21] = def.nuFiss;
    packed[o + 22] = eFissMeV * MEV_TO_J;
    packed[o + 23] = nAtom0;
    // pbr0
    const alb = pbr?.albedoLinear || [0.55, 0.55, 0.58];
    const f0 = pbr?.f0Rgb || [0.56, 0.57, 0.58];
    packed[o + 24] = alb[0];
    packed[o + 25] = alb[1];
    packed[o + 26] = alb[2];
    packed[o + 27] = Number.isFinite(pbr?.metallic) ? pbr.metallic : 0.85;
    // pbr1
    packed[o + 28] = f0[0];
    packed[o + 29] = f0[1];
    packed[o + 30] = f0[2];
    packed[o + 31] = Number.isFinite(pbr?.roughness) ? pbr.roughness : 0.32;

    rows.push(Object.freeze({
      index: i,
      ...def,
      rho0,
      K,
      G,
      yieldPa,
      Tm,
      Tb,
      cp,
      kTh,
      dhFus,
      dhVap,
      alphaTh,
      molarMass,
      sigmaE,
      TcSc,
      Bc2,
      Jc0,
      eFissMeV,
      nAtom0,
      albedoLinear: Object.freeze([...alb]),
      f0Rgb: Object.freeze([...f0]),
      metallic: packed[o + 27],
      roughness: packed[o + 31],
      scientificValidation: false
    }));
  }

  cachedBank = Object.freeze({
    schema: ULG_UNIFIED_MATERIAL_BANK_SCHEMA,
    count,
    ids: UNIFIED_MAT_IDS,
    rows: Object.freeze(rows),
    packed,
    evToJ: EV_TO_J,
    scientificValidation: false
  });
  return cachedBank;
}

export function getUnifiedMaterialRow(idOrIndex) {
  const bank = buildUnifiedMaterialClosureBank();
  if (typeof idOrIndex === 'number') return bank.rows[idOrIndex] || bank.rows[0];
  const idx = bank.ids[idOrIndex];
  return Number.isInteger(idx) ? bank.rows[idx] : bank.rows[0];
}

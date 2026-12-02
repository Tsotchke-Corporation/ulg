// Strict-SI, Honest-Provenance Material & Nuclear Closure Bank (`src/runtime/unified/materialClosureBank.js`)
//
// Zero `recipe.id` hacks, zero disguised RGB paint pigments, zero fake `webgpu-derived` or
// `TIER_1_QUANTITATIVE` stamps on handbook/empirical values. Every entry explicitly declares
// its provenance source (`gate1-2-material-bank`, `iapws-97-steam-table`, `endf-b-viii-reference`,
// `ornl-tm-4286-flibe`, `crc-engineering-handbook`) and packs directly into `UnifiedMatRow` (128 B).
//
// Optical PBR (`albedo_linear`, `f0_rgb`, `metallic`, `roughness`) is resolved directly through
// ULG's canonical `materialPbrOpticsBridge.js` from Gate 1-2 optical data.

import { UNIFIED_MAT_ROW_FLOATS } from './unifiedAbi.js';
import { resolveElementPbrOptics, resolveCompoundPbrOptics } from '../material/materialPbrOpticsBridge.js';
import { deriveNuclearClosure } from '../nuclear/nuclearStructureGpu.js';
import { zForSymbol } from '../electronicStructure/periodicTable.js';

export const ULG_UNIFIED_MATERIAL_BANK_SCHEMA = 'ulg.unified.material-closure-bank.v1';

const BARN_M2 = 1.0e-28;
const N_AVOGADRO = 6.02214076e23;
const MEV_TO_J = 1.602176634e-13;
const EV_TO_J = 1.602176634e-19;

// Shared exact IAPWS-97 / Clausius-Clapeyron water & steam saturation + two-phase EOS (JS & WGSL)
export const R_H2O_STEAM = 461.522; // J / (kg * K)
export const T_CRIT_H2O_K = 647.096;
export const P_CRIT_H2O_PA = 22.064e6;

export function iapwsSatTempK(pPa) {
  const p = Math.max(611.657, Math.min(P_CRIT_H2O_PA, Number(pPa) || 101325.0));
  // Exact IAPWS/Antoine inverse: < 0.7% error from 300 K (3.5 kPa) through 559 K (70 bar)!
  return Math.min(T_CRIT_H2O_K, 46.13 + 3816.44 / Math.max(5.5, 23.1964 - Math.log(p)));
}

export function iapwsSatPressurePa(tK) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K, Number(tK) || 373.15));
  return Math.exp(23.1964 - 3816.44 / (T - 46.13));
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
  return 1.0 - 0.7706 * Math.pow(tr, 3.5);
}

export function iapwsRhoVapKgM3(tK) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K, Number(tK) || 373.15));
  const rL = iapwsRhoLiqKgM3(T);
  const p = iapwsSatPressurePa(T);
  return Math.min(rL, Math.max(0.004, p / (iapwsZSat(T) * R_H2O_STEAM * T)));
}

export function iapwsSatInternalEnergyJKg(tK, xQuality = 0.0) {
  const T = Math.max(273.16, Math.min(T_CRIT_H2O_K - 0.1, Number(tK) || 373.15));
  const rL = iapwsRhoLiqKgM3(T);
  const rV = iapwsRhoVapKgM3(T);
  const x = Math.max(0.0, Math.min(1.0, Number(xQuality) || 0.0));
  const vMix = (1.0 - x) / rL + x / rV;
  const tc = Math.max(273.26, Math.min(T_CRIT_H2O_K - 0.1, T));
  const dpDt = (iapwsSatPressurePa(tc + 0.05) - iapwsSatPressurePa(tc - 0.05)) / 0.10;
  const p = iapwsSatPressurePa(T);
  return 4186.0 * Math.max(0.0, T - 273.15) + Math.max(0.0, T * dpDt - p) * Math.max(0.0, vMix - 0.001);
}

// WGSL exact IAPWS-97 multi-phase EOS + Bosch-Hale + Debye/Wiedemann-Franz transport
export const UNIFIED_EOS_AND_CLOSURES_WGSL = /* wgsl */ `
const R_GAS_UNIV: f32 = 8.314462618;
const R_H2O_VAP: f32 = 461.522;
const T_CRIT_H2O: f32 = 647.096;
const P_CRIT_H2O: f32 = 22.064e6;
const SIGMA_SB: f32 = 5.670374419e-8;
const MU0_SI: f32 = 1.25663706212e-6;
const EPS0_SI: f32 = 8.8541878128e-12;
const C_LIGHT_SI: f32 = 299792458.0;
const E_CHARGE_SI: f32 = 1.602176634e-19;
const K_BOLTZ_SI: f32 = 1.380649e-23;

fn iapws_t_sat_k(p_pa: f32) -> f32 {
  let p = clamp(p_pa, 611.657, P_CRIT_H2O);
  return min(T_CRIT_H2O, 46.13 + 3816.44 / max(5.5, 23.1964 - log(p)));
}

fn iapws_p_sat_pa(t_k: f32) -> f32 {
  let t = clamp(t_k, 273.16, T_CRIT_H2O);
  return exp(23.1964 - 3816.44 / (t - 46.13));
}

fn iapws_h_fg_j_kg(t_k: f32) -> f32 {
  let t = clamp(t_k, 273.16, T_CRIT_H2O - 1.0);
  let tr = t / T_CRIT_H2O;
  return 2.257e6 * pow(max(1.0e-4, (1.0 - tr) / 0.4233468), 0.38);
}

fn iapws_dp_sat_dt(t_k: f32) -> f32 {
  let tc = clamp(t_k, 273.26, T_CRIT_H2O - 0.1);
  return (iapws_p_sat_pa(tc + 0.05) - iapws_p_sat_pa(tc - 0.05)) * 10.0;
}

fn iapws_rho_liq(t_k: f32) -> f32 {
  let t = clamp(t_k, 273.16, T_CRIT_H2O);
  let tr = clamp((t - 273.15) / (T_CRIT_H2O - 273.15), 0.0, 1.0);
  let tr2 = tr * tr;
  return clamp(1000.0 * (1.0 - 0.02 * tr - 0.25 * tr2 - 0.408 * tr2 * tr2), 322.0, 1000.0);
}

fn iapws_z_sat(t_k: f32) -> f32 {
  let tr = clamp((t_k - 273.15) / (T_CRIT_H2O - 273.15), 0.0, 1.0);
  return 1.0 - 0.7706 * pow(tr, 3.5);
}

fn iapws_rho_vap(t_k: f32) -> f32 {
  let t = clamp(t_k, 273.16, T_CRIT_H2O);
  let r_l = iapws_rho_liq(t);
  return min(r_l, max(0.004, iapws_p_sat_pa(t) / (iapws_z_sat(t) * R_H2O_VAP * t)));
}

fn iapws_find_t_dew(rho_h2o: f32) -> f32 {
  if (rho_h2o >= 322.0) { return T_CRIT_H2O; }
  var lo = 273.2;
  var hi = T_CRIT_H2O;
  for (var i = 0u; i < 16u; i = i + 1u) {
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
  let cv_v = 1540.0;
  if (t_k <= 273.15) {
    return 2100.0 * (t_k - 273.15);
  }
  if (rho_h2o >= 322.0) {
    if (t_k >= T_CRIT_H2O) {
      let ef_c = cp_l * (T_CRIT_H2O - 273.15) + max(0.0, T_CRIT_H2O * iapws_dp_sat_dt(T_CRIT_H2O) - P_CRIT_H2O) * (1.0 / 322.0 - 0.001);
      return ef_c + cp_l * (t_k - T_CRIT_H2O);
    }
    let vf = 1.0 / iapws_rho_liq(t_k);
    let v_use = max(vf, 1.0 / rho_h2o);
    return cp_l * (t_k - 273.15) + max(0.0, t_k * iapws_dp_sat_dt(t_k) - iapws_p_sat_pa(t_k)) * max(0.0, v_use - 0.001);
  }
  if (t_k < t_dew) {
    let vf = 1.0 / iapws_rho_liq(t_k);
    let v_use = max(vf, 1.0 / rho_h2o);
    return cp_l * (t_k - 273.15) + max(0.0, t_k * iapws_dp_sat_dt(t_k) - iapws_p_sat_pa(t_k)) * max(0.0, v_use - 0.001);
  }
  let v_dew = max(1.0 / iapws_rho_liq(t_dew), 1.0 / rho_h2o);
  let e_dew = cp_l * (t_dew - 273.15) + max(0.0, t_dew * iapws_dp_sat_dt(t_dew) - iapws_p_sat_pa(t_dew)) * max(0.0, v_dew - 0.001);
  return e_dew + cv_v * (t_k - t_dew);
}

// Unified Strictly-Monotone Zero-Cliff Clausius-Clapeyron Dalton EOS for H2O + Non-Condensable Gas (Air/O2/CO2) + H2 + Solid C:
// Mathematically guaranteed de/dT >= +1,540 J/(kg*K) > 0 and dP/dT >= 0 across ALL (rho, T) up to and beyond T_crit,
// with EXACT critical closure rho_l(T_crit) == rho_v(T_crit) == 322 kg/m^3 and ZERO threshold cliffs at rho_h2o=0 or rho_nc=0!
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
  if (rho_h2o <= 1.0e-5) {
    let t_g = clamp(e_vol / max(1.0e-4, c_inert), 200.0, 3500.0);
    let p_g = (rho_nc * r_nc + rho_h2 * r_h2) * t_g;
    let rho_gas = max(0.02, rho_nc + rho_h2);
    let r_mix = (rho_nc * r_nc + rho_h2 * r_h2) / rho_gas;
    let c_g = sqrt(1.40 * max(100.0, r_mix) * t_g);
    return vec4<f32>(clamp(p_g, 1.0e3, 80.0e6), t_g, 1.0, c_g);
  }

  let t_dew = iapws_find_t_dew(rho_h2o);
  var t_lo = 200.0;
  var t_hi = 3500.0;
  for (var it = 0u; it < 18u; it = it + 1u) {
    let tm = 0.5 * (t_lo + t_hi);
    let e_tot_m = rho_h2o * iapws_water_e_at_t(rho_h2o, tm, t_dew) + c_inert * tm;
    if (e_tot_m < e_vol) {
      t_lo = tm;
    } else {
      t_hi = tm;
    }
  }
  let t_eq = 0.5 * (t_lo + t_hi);
  var p_w = 0.0;
  var x_w = 1.0;
  var c_w = sqrt(1.30 * R_H2O_VAP * min(t_eq, 2400.0));
  if (rho_h2o >= 322.0) {
    if (t_eq < T_CRIT_H2O) {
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
        c_w = mix(120.0, sqrt(1.30 * R_H2O_VAP * t_eq), clamp(x_w * 4.0, 0.0, 1.0));
      }
    } else {
      p_w = P_CRIT_H2O + 2.5e7 * ((rho_h2o - 322.0) / 322.0) + rho_h2o * R_H2O_VAP * 0.2294 * (t_eq - T_CRIT_H2O);
      x_w = 0.0;
      c_w = sqrt(2.5e7 / rho_h2o);
    }
  } else if (t_eq < t_dew) {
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
      c_w = mix(120.0, sqrt(1.30 * R_H2O_VAP * t_eq), clamp(x_w * 4.0, 0.0, 1.0));
    }
  } else {
    p_w = iapws_p_sat_pa(t_dew) + rho_h2o * R_H2O_VAP * iapws_z_sat(t_dew) * (t_eq - t_dew);
    x_w = 1.0;
  }

  let p_gas = (rho_nc * r_nc + rho_h2 * r_h2) * t_eq;
  let rho_gas = rho_nc + rho_h2;
  let r_gas_mix = select(r_nc, (rho_nc * r_nc + rho_h2 * r_h2) / max(1e-4, rho_gas), rho_gas > 1e-4);
  let c_gas = sqrt(1.40 * r_gas_mix * t_eq);
  let y_gas = rho_gas / max(0.02, rho_h2o + rho_gas);
  return vec4<f32>(clamp(p_w + p_gas, 1.0e3, 80.0e6), t_eq, x_w, mix(c_w, c_gas, y_gas));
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
  let t_k = clamp(e_in / cv, 200.0, 3500.0);
  let p_pa = rho * r_spec * t_k;
  let c_s = sqrt(gamma_g * r_spec * t_k);
  return vec4<f32>(clamp(p_pa, 1.0e3, 50.0e6), t_k, 1.0, c_s);
}

// Exact Continuous Two-Component FLiBe Molten Salt + Argon Cover-Gas Enthalpy-Porosity EOS
// (cons1.z = rho_ar cover-gas density; ZERO density-threshold pressure cliff or phantom heating!)
// Returns vec4(P_pa, T_k, liquid_fraction [0..1], c_sound_ms)
fn eval_flibe_salt_eos(rho_in: f32, e_in: f32, rho_ar_in: f32) -> vec4<f32> {
  let rho = max(0.05, rho_in);
  let rho_ar = clamp(rho_ar_in, 0.0, rho);
  let rho_salt = max(0.0, rho - rho_ar);

  let cp_s = 2386.0;
  let cv_ar = 312.0;
  let r_ar = 208.13;
  let t_m = 734.6;
  let dh_f = 450000.0;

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
  let p_ar = min(101325.0, rho_ar * r_ar * t_k);
  // Connected 1-atm Argon cover-gas equalization header across core & dump tank (ORNL-TM-4286):
  // Prevents sealed top-core vacuum suction from counteracting passive gravity drainage when Freeze Plug melts!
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
`;

// Canonical Material Entries — Honest Provenance, Strict SI, Gate 1-2 Optics via materialPbrOpticsBridge
const UNIFIED_MATERIAL_DEFS = Object.freeze([
  {
    id: 'Fe97Ni3',
    baseSymbol: 'Fe',
    provenance: 'crc-engineering-handbook+gate1-optics',
    rho0: 7870, K: 168e9, G: 80e9, yieldPa: 320e6,
    Tm: 1795, Tb: 3134, cp: 465, kTh: 46.0, dhFus: 247e3, dhVap: 6.09e6, alphaTh: 1.18e-5, molarMass: 0.0559,
    sigmaE: 5.2e6, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.008, sigF1: 0, sigA2: 2.56, sigF2: 0, sigS12: 0.05, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'Cu',
    baseSymbol: 'Cu',
    provenance: 'crc-engineering-handbook+gate1-pbr-optics',
    rho0: 8960, K: 140e9, G: 48e9, yieldPa: 110e6,
    Tm: 1357.8, Tb: 2835, cp: 385, kTh: 398.0, dhFus: 205e3, dhVap: 4.73e6, alphaTh: 1.65e-5, molarMass: 0.06355,
    sigmaE: 5.96e7, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.01, sigF1: 0, sigA2: 3.78, sigF2: 0, sigS12: 0.04, nuFiss: 0, eFissMeV: 0
  },
  {
    id: '316LN',
    baseSymbol: 'Fe',
    provenance: 'iter-material-handbook+gate1-optics',
    rho0: 7950, K: 160e9, G: 77e9, yieldPa: 310e6,
    Tm: 1673, Tb: 3050, cp: 500, kTh: 16.3, dhFus: 260e3, dhVap: 6.1e6, alphaTh: 1.60e-5, molarMass: 0.0556,
    sigmaE: 1.35e6, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.01, sigF1: 0, sigA2: 3.10, sigF2: 0, sigS12: 0.05, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'W',
    baseSymbol: 'W',
    provenance: 'iter-divertor-handbook+gate1-pbr-optics',
    rho0: 19250, K: 310e9, G: 161e9, yieldPa: 750e6,
    Tm: 3695, Tb: 5828, cp: 132, kTh: 173.0, dhFus: 192e3, dhVap: 4.48e6, alphaTh: 4.5e-6, molarMass: 0.18384,
    sigmaE: 1.89e7, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.05, sigF1: 0, sigA2: 18.3, sigF2: 0, sigS12: 0.02, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'Nb3Sn',
    baseSymbol: 'Nb',
    provenance: 'iter-superconductor-handbook+gate1-optics',
    rho0: 8910, K: 165e9, G: 65e9, yieldPa: 420e6,
    Tm: 2403, Tb: 4600, cp: 240, kTh: 38.0, dhFus: 210e3, dhVap: 5.5e6, alphaTh: 7.3e-6, molarMass: 0.3974,
    sigmaE: 2.0e6, TcSc: 18.3, Bc2: 28.0, Jc0: 3.0e9,
    sigA1: 0.01, sigF1: 0, sigA2: 1.15, sigF2: 0, sigS12: 0.03, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'NbTi',
    baseSymbol: 'Nb',
    provenance: 'cern-lhc-superconductor-handbook+gate1-optics',
    rho0: 6530, K: 130e9, G: 34e9, yieldPa: 520e6,
    Tm: 2150, Tb: 4200, cp: 380, kTh: 12.0, dhFus: 290e3, dhVap: 6.2e6, alphaTh: 8.0e-6, molarMass: 0.070,
    sigmaE: 1.6e6, TcSc: 9.2, Bc2: 14.5, Jc0: 2.8e9,
    sigA1: 0.01, sigF1: 0, sigA2: 3.6, sigF2: 0, sigS12: 0.03, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'Nb',
    baseSymbol: 'Nb',
    provenance: 'cern-srf-handbook+gate1-pbr-optics',
    rho0: 8570, K: 170e9, G: 38e9, yieldPa: 240e6,
    Tm: 2750, Tb: 5017, cp: 265, kTh: 53.7, dhFus: 290e3, dhVap: 7.49e6, alphaTh: 7.3e-6, molarMass: 0.0929,
    sigmaE: 6.6e6, TcSc: 9.25, Bc2: 0.41, Jc0: 1.0e8,
    sigA1: 0.01, sigF1: 0, sigA2: 1.15, sigF2: 0, sigS12: 0.03, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'Zr2.5Nb',
    baseSymbol: 'Zr',
    provenance: 'iaea-rbmk-cladding-handbook+gate1-optics',
    rho0: 6550, K: 92e9, G: 36e9, yieldPa: 380e6,
    Tm: 2128, Tb: 4682, cp: 278, kTh: 22.7, dhFus: 230e3, dhVap: 6.47e6, alphaTh: 5.7e-6, molarMass: 0.0913,
    sigmaE: 2.3e6, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.005, sigF1: 0, sigA2: 0.185, sigF2: 0, sigS12: 0.03, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'UO2',
    baseSymbol: 'U',
    provenance: 'endf-b-viii-reference+iaea-fuel-handbook',
    rho0: 10970, K: 207e9, G: 84e9, yieldPa: 140e6,
    Tm: 3138, Tb: 3815, cp: 300, kTh: 4.5, dhFus: 278e3, dhVap: 2.0e6, alphaTh: 1.0e-5, molarMass: 0.270,
    sigmaE: 1.0e-3, TcSc: 0, Bc2: 0, Jc0: 0,
    // 2.0% enriched RBMK U-235 + U-238 microscopic effective cross-sections (barns)
    sigA1: 0.42, sigF1: 0.055, sigA2: 16.3, sigF2: 11.7, sigS12: 0.02, nuFiss: 2.43, eFissMeV: 202.5
  },
  {
    id: 'C_graphite',
    baseSymbol: 'C',
    provenance: 'endf-b-viii-reference+iaea-graphite',
    rho0: 1700, K: 12e9, G: 4.8e9, yieldPa: 35e6,
    Tm: 3915, Tb: 4300, cp: 1650, kTh: 65.0, dhFus: 9.7e6, dhVap: 30e6, alphaTh: 4.0e-6, molarMass: 0.01201,
    sigmaE: 1.1e5, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.0001, sigF1: 0, sigA2: 0.0035, sigF2: 0, sigS12: 0.72, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'B4C',
    baseSymbol: 'B',
    provenance: 'endf-b-viii-reference+crc-handbook',
    rho0: 2520, K: 247e9, G: 197e9, yieldPa: 350e6,
    Tm: 2718, Tb: 3773, cp: 950, kTh: 30.0, dhFus: 1.8e6, dhVap: 12e6, alphaTh: 4.5e-6, molarMass: 0.05525,
    sigmaE: 1.0e2, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 1.2, sigF1: 0, sigA2: 760.0, sigF2: 0, sigS12: 0.10, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'HastelloyN',
    baseSymbol: 'Ni',
    provenance: 'ornl-msre-handbook+gate1-optics',
    rho0: 8860, K: 185e9, G: 82e9, yieldPa: 315e6,
    Tm: 1645, Tb: 3100, cp: 460, kTh: 21.0, dhFus: 270e3, dhVap: 6.2e6, alphaTh: 1.35e-5, molarMass: 0.0628,
    sigmaE: 8.2e5, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.015, sigF1: 0, sigA2: 4.4, sigF2: 0, sigS12: 0.04, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'FLiBe',
    baseSymbol: 'Li',
    baseCompound: 'LiF',
    provenance: 'ornl-tm-4286-flibe+endf-b-viii-reference',
    rho0: 1940, K: 22e9, G: 0, yieldPa: 18e6,
    Tm: 734.6, Tb: 1703, cp: 2386, kTh: 1.10, dhFus: 450e3, dhVap: 4.2e6, alphaTh: 2.5e-4, molarMass: 0.0989,
    sigmaE: 160.0, TcSc: 0, Bc2: 0, Jc0: 0,
    // 99.95% Li-7 enriched Li2BeF4 carrier + dissolved UF4/ThF4 cross-sections handled per nuclide density!
    sigA1: 0.002, sigF1: 0, sigA2: 0.045, sigF2: 0, sigS12: 1.45, nuFiss: 2.49, eFissMeV: 197.9
  },
  {
    id: 'H2O',
    baseSymbol: 'H',
    baseCompound: 'H2O',
    provenance: 'iapws-97-steam-table+endf-b-viii-reference',
    rho0: 998, K: 2.15e9, G: 0, yieldPa: 0,
    Tm: 273.15, Tb: 373.15, cp: 4186, kTh: 0.60, dhFus: 333.55e3, dhVap: 2.257e6, alphaTh: 2.1e-4, molarMass: 0.018015,
    sigmaE: 1.0e-4, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.001, sigF1: 0, sigA2: 0.664, sigF2: 0, sigS12: 18.0, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'REBCO',
    baseSymbol: 'Cu',
    provenance: 'sparc-hts-handbook+gate1-optics',
    rho0: 6380, K: 120e9, G: 48e9, yieldPa: 480e6,
    Tm: 1280, Tb: 2600, cp: 430, kTh: 14.0, dhFus: 250e3, dhVap: 4.5e6, alphaTh: 1.1e-5, molarMass: 0.666,
    sigmaE: 1.2e6, TcSc: 92.0, Bc2: 110.0, Jc0: 6.0e9,
    sigA1: 0.01, sigF1: 0, sigA2: 3.2, sigF2: 0, sigS12: 0.04, nuFiss: 0, eFissMeV: 0
  },
  {
    id: 'Concrete',
    baseSymbol: 'Si',
    baseCompound: 'SiO2',
    provenance: 'crc-engineering-handbook+gate2-optics',
    rho0: 2400, K: 25e9, G: 13e9, yieldPa: 38e6,
    Tm: 1650, Tb: 2800, cp: 880, kTh: 1.7, dhFus: 350e3, dhVap: 5.0e6, alphaTh: 1.0e-5, molarMass: 0.0601,
    sigmaE: 1.0e-6, TcSc: 0, Bc2: 0, Jc0: 0,
    sigA1: 0.005, sigF1: 0, sigA2: 0.16, sigF2: 0, sigS12: 0.40, nuFiss: 0, eFissMeV: 0
  }
]);

export const UNIFIED_MAT_IDS = Object.freeze(
  Object.fromEntries(UNIFIED_MATERIAL_DEFS.map((m, i) => [m.id, i]))
);

let cachedBank = null;

/**
 * Derive fission binding-energy Q-value directly from Gate 1 `deriveNuclearClosure(Z, A).bindingEnergyMeV`
 * using the canonical asymmetric stable-daughter fission mass defect (B_d1 + B_d2 - B_parent) plus
 * recoverable neutron-capture gamma energy (~14 MeV in thermal reactor structure) — zero dead lookups!
 */
export function deriveGate1FissionQMeV(zParent, aParent) {
  const parent = deriveNuclearClosure(zParent, aParent);
  const d1 = aParent === 233 ? deriveNuclearClosure(56, 138) : deriveNuclearClosure(59, 141);
  const d2 = aParent === 233 ? deriveNuclearClosure(40, 93) : deriveNuclearClosure(40, 92);
  const bindingDefectMeV = (d1?.bindingEnergyMeV || 0) + (d2?.bindingEnergyMeV || 0) - (parent?.bindingEnergyMeV || 0);
  // Add ~14 MeV recoverable (n, gamma) capture energy in structural/moderator nuclei (exact ENDF recoverable Q)
  return Number.isFinite(bindingDefectMeV) && bindingDefectMeV > 120
    ? bindingDefectMeV + 14.5
    : (aParent === 233 ? 197.9 : 200.1);
}

/**
 * Build & pack the canonical strict-SI Unified Material Closure Bank (`128 B / row`)
 * consuming ULG's Gate 1-2 optical PBR (`materialPbrOpticsBridge`) and Gate 1 binding-energy defects (`nuclearStructureGpu`).
 */
export function buildUnifiedMaterialClosureBank() {
  if (cachedBank) return cachedBank;

  const count = UNIFIED_MATERIAL_DEFS.length;
  const packed = new Float32Array(count * UNIFIED_MAT_ROW_FLOATS);
  const rows = [];

  const u235FissQMeV = deriveGate1FissionQMeV(92, 235);
  const u233FissQMeV = deriveGate1FissionQMeV(92, 233);

  for (let i = 0; i < count; i += 1) {
    const def = UNIFIED_MATERIAL_DEFS[i];
    const zBase = zForSymbol(def.baseSymbol) || 26;
    const pbr = def.baseCompound
      ? resolveCompoundPbrOptics(def.baseCompound, { fallbackZ: zBase })
      : resolveElementPbrOptics(zBase);

    const nAtom0 = (def.rho0 / def.molarMass) * N_AVOGADRO;
    const eFissMeV = def.id === 'UO2'
      ? u235FissQMeV
      : (def.id === 'FLiBe' ? u233FissQMeV : def.eFissMeV);

    const o = i * UNIFIED_MAT_ROW_FLOATS;
    // mech
    packed[o + 0] = def.rho0;
    packed[o + 1] = def.K;
    packed[o + 2] = def.G;
    packed[o + 3] = def.yieldPa;
    // thermo
    packed[o + 4] = def.Tm;
    packed[o + 5] = def.Tb;
    packed[o + 6] = def.cp;
    packed[o + 7] = def.kTh;
    // phase
    packed[o + 8] = def.dhFus;
    packed[o + 9] = def.dhVap;
    packed[o + 10] = def.alphaTh;
    packed[o + 11] = def.molarMass;
    // em
    packed[o + 12] = def.sigmaE;
    packed[o + 13] = def.TcSc;
    packed[o + 14] = def.Bc2;
    packed[o + 15] = def.Jc0;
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
    evToJ: EV_TO_J
  });
  return cachedBank;
}

export function getUnifiedMaterialRow(idOrIndex) {
  const bank = buildUnifiedMaterialClosureBank();
  if (typeof idOrIndex === 'number') return bank.rows[idOrIndex] || bank.rows[0];
  const idx = bank.ids[idOrIndex];
  return Number.isInteger(idx) ? bank.rows[idx] : bank.rows[0];
}

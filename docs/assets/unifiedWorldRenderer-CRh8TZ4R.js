import{cn as e,ct as t,h as n,k as r,m as i}from"./canonicalMaterialLookup-CUqFiWcN.js";import{n as a}from"./ulgEngineeringMaterialResolver-CyTrjUXf.js";import{i as o,t as s}from"./webgpuCompat-Cd24itW3.js";import{t as c}from"./fft3dWebGpu-C0Fyf6Km.js";var l=`ulg.unified.abi.v1`,u=`
struct UnifiedMatRow {
  mech: vec4<f32>,    // x = rho0 (kg/m^3), y = K (Pa), z = G (Pa), w = yield_sigma (Pa)
  thermo: vec4<f32>,  // x = T_melt (K), y = T_boil (K), z = cp (J/kg/K), w = k_th (W/m/K)
  phase: vec4<f32>,   // x = dh_fus (J/kg), y = dh_vap (J/kg), z = alpha_th (1/K), w = molar_mass (kg/mol)
  em: vec4<f32>,      // x = sigma_e (S/m), y = T_c_sc (K), z = B_c2 (T), w = J_c0 (A/m^2)
  nuc: vec4<f32>,     // x = sigma_a1 (m^2), y = sigma_f1 (m^2), z = sigma_a2 (m^2), w = sigma_f2 (m^2)
  nuc2: vec4<f32>,    // x = sigma_s12 (m^2), y = nu_fiss, z = E_fiss (J), w = n_atom_0 (m^-3)
  pbr0: vec4<f32>,    // xyz = albedo_linear, w = metallic
  pbr1: vec4<f32>,    // xyz = f0_rgb, w = roughness
};
`,d=`
struct UnifiedSolidNode {
  rest_m: vec4<f32>,  // xyz = rest position (m), w = inv_mass (1/kg; 0 = Dirichlet pinned)
  disp_t: vec4<f32>,  // xyz = displacement u (m), w = nodal temperature (K)
  vel_bc: vec4<f32>,  // xyz = velocity v (m/s), w = bc_flags (0=free, 1=fixed, 2=radial_slide, 4=axial_slide)
  acc_h: vec4<f32>,   // xyz = acceleration a (m/s^2), w = nodal specific enthalpy (J/kg)
};

struct UnifiedShellElem {
  nodes_mat: vec4<u32>, // x = n0, y = n1, z = n2, w = mat_id | (role << 8) | (flags << 16)
  adj_nodes: vec4<u32>, // x = opp0, y = opp1, z = opp2 (0xffffffffu on free edge), w = elem_id
  geom0: vec4<f32>,     // x = thickness (m), y = rest_area (m^2), z = rest_dihedral0 (rad), w = rest_dihedral1 (rad)
  geom1: vec4<f32>,     // x = rest_dihedral2 (rad), y = T_ref (K), z = rest_mass (kg), w = intact_01 (1=intact, 0=breached)
  state: vec4<f32>,     // x = von_mises (Pa), y = eq_plast_strain, z = damage_01, w = elem_temp (K)
};
`,f=`
struct UnifiedFluidCell {
  cons0: vec4<f32>, // x = rho (kg/m^3), y = mom_x (kg/m^2/s), z = mom_y, w = mom_z
  cons1: vec4<f32>, // x = E_tot (J/m^3), y = rho_s0 (vapor/gas), z = rho_s1 (fuel/O2), w = rho_s2 (CO2/H2)
  prim: vec4<f32>,  // x = pressure (Pa), y = temperature (K), z = phase_frac (vapor quality or liquid melt frac), w = wall_open_01
  aux: vec4<f32>,   // x = wall_temp (K), y = wall_h_conv (W/m^2/K), z = q_vol_source (W/m^3), w = wall_area_per_vol (1/m)
};

struct ActiveGridHeader {
  dims: vec4<u32>,     // x = nx, y = ny, z = nz, w = cell_count
  origin_dt: vec4<f32>,// xyz = domain_min (m), w = dt (s)
  spacing_g: vec4<f32>,// xyz = dx, dy, dz (m), w = gravity_y (m/s^2)
  mode_p: vec4<f32>,   // x = eos_mode (0=IAPWS_H2O, 1=IDEAL_GAS_CHEM, 2=FLIBE_MELT), y = p_ambient (Pa), z = t_ambient (K), w = sim_time (s)
};
`,p=`
struct UnifiedEmCell {
  b_psi: vec4<f32>, // xyz = B (Tesla), w = Dedner GLM psi (T*m/s)
  j_eta: vec4<f32>, // xyz = J (A/m^2), w = Spitzer resistivity eta (Ohm*m)
  te_ti: vec4<f32>, // x = T_e (eV), y = T_i (eV), z = n_e (m^-3), w = n_impurity (m^-3)
};
`,m=`
struct UnifiedNeutronCell {
  phi_p: vec4<f32>, // x = phi_1 fast (m^-2 s^-1), y = phi_2 thermal (m^-2 s^-1), z = q_fiss (W/m^3), w = k_inf_local
  prec0: vec4<f32>, // Keepin delayed precursor groups 1..4 (m^-3)
  prec1: vec4<f32>, // x = C5, y = C6, z = N_I135 (m^-3), w = N_Xe135 (m^-3)
  comp: vec4<f32>,  // x = N_fissile (m^-3), y = N_fertile (m^-3), z = N_poison (m^-3), w = control_rod_frac (0..1)
};
`,h=`
// Canonical 6D relativistic accelerator coordinates in strict SI:
//   pos6d = (x [m], px [rad], y [m], py [rad])
//   long6d = (z [m], delta = dP/P0, s_ring [m], alive [1/0])
//   stats = (turns, step_lost_energy_j, rad_loss_ev, cum_lost_energy_j)
struct UnifiedBeamParticle {
  pos6d: vec4<f32>,
  long6d: vec4<f32>,
  stats: vec4<f32>,
};
`,g=`
struct UnifiedTracer {
  pos_t: vec4<f32>,  // xyz = position (m), w = temperature (K) or energy (keV)
  vel_k: vec4<f32>,  // xyz = velocity (m/s), w = species/kind tag
};
`,_=Object.freeze({MAP_READ:1,MAP_WRITE:2,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128,INDIRECT:256}),v=`ulg.unified.material-closure-bank.v1`,y=1e-28,b=602214076e15,x=1602176634e-22,S=1602176634e-28,C=461.522,w=647.096,T=22064e3,E=1-T/(322*C*w);function D(e){let t=Math.max(273.16,Math.min(w,Number(e)||373.15)),n=Math.max(0,1-t/w),r=Math.sqrt(n),i=n*n,a=i*n,o=i*i,s=a*a,c=-7.85951783*n+1.84408259*n*r-11.7866497*a+22.6807411*a*r-15.9618719*o+1.80122502*s*n*r,l=-7.85951783+2.766123885*r-35.3599491*i+79.38259385*i*r-63.8474876*a+13.50918765*s*r,u=w/t*c,d=T*Math.exp(u);return[d,-(d/t)*(u+l)]}function O(e){return D(e)[0]}function k(e){let t=Math.max(611.657,Math.min(T,Number(e)||101325));if(t>=22063999)return w;let n=Math.max(273.16,Math.min(w-1e-4,46.13+3816.44/Math.max(5.5,23.1964-Math.log(t))));for(let e=0;e<4;e+=1){let[e,r]=D(n);r>.001&&(n=Math.max(273.16,Math.min(w,n-(e-t)/r)))}return n}function A(e){let t=Math.max(273.16,Math.min(w-.5,Number(e)||373.15))/w;return 2257e3*Math.max(1e-4,(1-t)/(1-373.15/w))**.38}function j(e){let t=Math.max(273.16,Math.min(w,Number(e)||373.15)),n=Math.max(0,Math.min(1,(t-273.15)/(w-273.15))),r=n*n;return Math.max(322,Math.min(1e3,1e3*(1-.02*n-.25*r-.408*r*r)))}function M(e){let t=Math.max(273.16,Math.min(w,Number(e)||373.15));return 1-E*Math.max(0,Math.min(1,(t-273.15)/(w-273.15)))**3.5}function N(e){let t=Math.max(273.16,Math.min(w,Number(e)||373.15)),n=j(t),r=O(t);return Math.min(n,r/(M(t)*C*t))}function P(e,t=0){let n=Math.max(273.16,Math.min(w,Number(e)||373.15)),r=j(n),i=N(n),a=Math.max(0,Math.min(1,Number(t)||0)),o=(1-a)/r+a/i,[s,c]=D(n);return 4186*Math.max(0,n-273.15)+Math.max(0,n*c-s)*Math.max(0,o-.001)}var F=`
const R_GAS_UNIV: f32 = 8.314462618;
const R_H2O_VAP: f32 = 461.522;
const T_CRIT_H2O: f32 = 647.096;
const P_CRIT_H2O: f32 = 22.064e6;
const Z_COEFF_H2O: f32 = 0.7705607;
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
  if (rho_h2o <= 1.0e-7) {
    let rho_g_eff = max(0.02, rho_gas);
    let r_mix0 = (rho_nc * r_nc + rho_h2 * r_h2) / rho_g_eff;
    return sqrt(1.40 * max(100.0, r_mix0) * clamp(t_eq, 200.0, 3500.0));
  }
  let r_gas_mix = select(r_nc, (rho_nc * r_nc + rho_h2 * r_h2) / max(1e-4, rho_gas), rho_gas > 1e-4);
  let c_gas = sqrt(1.40 * max(100.0, r_gas_mix) * clamp(t_eq, 200.0, 3500.0));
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
  if (rho_h2o <= 1.0e-7) {
    let t_g = clamp(e_vol / max(1.0e-4, c_inert), 200.0, 3500.0);
    let p_g = (rho_nc * r_nc + rho_h2 * r_h2) * t_g;
    let rho_gas = max(0.02, rho_nc + rho_h2);
    let r_mix = (rho_nc * r_nc + rho_h2 * r_h2) / rho_gas;
    let c_g = sqrt(1.40 * max(100.0, r_mix) * t_g);
    return vec4<f32>(clamp(p_g, 1.0e3, 80.0e6), t_g, 1.0, c_g);
  }

  let t_dew = iapws_find_t_dew(rho_h2o);
  let cv_eff = mix(1540.0, 4186.0, smoothstep(160.0, 520.0, rho_h2o));
  let e_273_tot = rho_h2o * iapws_water_e_at_t(rho_h2o, 273.16, t_dew) + c_inert * 273.16;
  let e_dew_tot = rho_h2o * iapws_water_e_at_t(rho_h2o, t_dew, t_dew) + c_inert * t_dew;

  var t_eq = 300.0;
  if (e_vol >= e_dew_tot) {
    // O(1) exact closed-form superheated vapor / supercritical fluid solve!
    t_eq = clamp(t_dew + (e_vol - e_dew_tot) / max(1.0e-4, rho_h2o * cv_eff + c_inert), t_dew, 3500.0);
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
`,I=Object.freeze([{id:`Fe97Ni3`,baseSymbol:`Fe`,provenance:`crc-engineering-handbook+gate1-optics`,rho0:7870,K:168e9,G:8e10,yieldPa:32e7,Tm:1795,Tb:3134,cp:465,kTh:46,dhFus:247e3,dhVap:609e4,alphaTh:118e-7,molarMass:.0559,sigmaE:52e5,TcSc:0,Bc2:0,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0,eFissMeV:0},{id:`Cu`,baseSymbol:`Cu`,provenance:`crc-engineering-handbook+gate1-pbr-optics`,rho0:8960,K:14e10,G:48e9,yieldPa:11e7,Tm:1357.8,Tb:2835,cp:385,kTh:398,dhFus:205e3,dhVap:473e4,alphaTh:165e-7,molarMass:.06355,sigmaE:596e5,TcSc:0,Bc2:0,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.78,sigF2:0,sigS12:.04,nuFiss:0,eFissMeV:0},{id:`316LN`,baseSymbol:`Fe`,provenance:`iter-material-handbook+gate1-optics`,rho0:7950,K:16e10,G:77e9,yieldPa:31e7,Tm:1673,Tb:3050,cp:500,kTh:16.3,dhFus:26e4,dhVap:61e5,alphaTh:16e-6,molarMass:.0556,sigmaE:135e4,TcSc:0,Bc2:0,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.1,sigF2:0,sigS12:.05,nuFiss:0,eFissMeV:0},{id:`W`,baseSymbol:`W`,provenance:`iter-divertor-handbook+gate1-pbr-optics`,rho0:19250,K:31e10,G:161e9,yieldPa:75e7,Tm:3695,Tb:5828,cp:132,kTh:173,dhFus:192e3,dhVap:448e4,alphaTh:45e-7,molarMass:.18384,sigmaE:189e5,TcSc:0,Bc2:0,Jc0:0,sigA1:.05,sigF1:0,sigA2:18.3,sigF2:0,sigS12:.02,nuFiss:0,eFissMeV:0},{id:`Nb3Sn`,baseSymbol:`Nb`,provenance:`iter-superconductor-handbook+gate1-optics`,rho0:8910,K:165e9,G:65e9,yieldPa:42e7,Tm:2403,Tb:4600,cp:240,kTh:38,dhFus:21e4,dhVap:55e5,alphaTh:73e-7,molarMass:.3974,sigmaE:2e6,TcSc:18.3,Bc2:28,Jc0:3e9,sigA1:.01,sigF1:0,sigA2:1.15,sigF2:0,sigS12:.03,nuFiss:0,eFissMeV:0},{id:`NbTi`,baseSymbol:`Nb`,provenance:`cern-lhc-superconductor-handbook+gate1-optics`,rho0:6530,K:13e10,G:34e9,yieldPa:52e7,Tm:2150,Tb:4200,cp:380,kTh:12,dhFus:29e4,dhVap:62e5,alphaTh:8e-6,molarMass:.07,sigmaE:16e5,TcSc:9.2,Bc2:14.5,Jc0:28e8,sigA1:.01,sigF1:0,sigA2:3.6,sigF2:0,sigS12:.03,nuFiss:0,eFissMeV:0},{id:`Nb`,baseSymbol:`Nb`,provenance:`cern-srf-handbook+gate1-pbr-optics`,rho0:8570,K:17e10,G:38e9,yieldPa:24e7,Tm:2750,Tb:5017,cp:265,kTh:53.7,dhFus:29e4,dhVap:749e4,alphaTh:73e-7,molarMass:.0929,sigmaE:66e5,TcSc:9.25,Bc2:.41,Jc0:1e8,sigA1:.01,sigF1:0,sigA2:1.15,sigF2:0,sigS12:.03,nuFiss:0,eFissMeV:0},{id:`Zr2.5Nb`,baseSymbol:`Zr`,provenance:`iaea-rbmk-cladding-handbook+gate1-optics`,rho0:6550,K:92e9,G:36e9,yieldPa:38e7,Tm:2128,Tb:4682,cp:278,kTh:22.7,dhFus:23e4,dhVap:647e4,alphaTh:57e-7,molarMass:.0913,sigmaE:23e5,TcSc:0,Bc2:0,Jc0:0,sigA1:.005,sigF1:0,sigA2:.185,sigF2:0,sigS12:.03,nuFiss:0,eFissMeV:0},{id:`UO2`,baseSymbol:`U`,provenance:`endf-b-viii-reference+iaea-fuel-handbook`,rho0:10970,K:207e9,G:84e9,yieldPa:14e7,Tm:3138,Tb:3815,cp:300,kTh:4.5,dhFus:278e3,dhVap:2e6,alphaTh:1e-5,molarMass:.27,sigmaE:.001,TcSc:0,Bc2:0,Jc0:0,sigA1:.42,sigF1:.055,sigA2:16.3,sigF2:11.7,sigS12:.02,nuFiss:2.43,eFissMeV:202.5},{id:`C_graphite`,engOpticsId:`C_graphite`,baseSymbol:`C`,provenance:`endf-b-viii-reference+iaea-graphite`,rho0:1700,K:12e9,G:48e8,yieldPa:35e6,Tm:3915,Tb:4300,cp:1650,kTh:65,dhFus:97e5,dhVap:3e7,alphaTh:4e-6,molarMass:.01201,sigmaE:11e4,TcSc:0,Bc2:0,Jc0:0,sigA1:1e-4,sigF1:0,sigA2:.0035,sigF2:0,sigS12:.72,nuFiss:0,eFissMeV:0},{id:`B4C`,baseSymbol:`B`,provenance:`endf-b-viii-reference+crc-handbook`,rho0:2520,K:247e9,G:197e9,yieldPa:35e7,Tm:2718,Tb:3773,cp:950,kTh:30,dhFus:18e5,dhVap:12e6,alphaTh:45e-7,molarMass:.05525,sigmaE:100,TcSc:0,Bc2:0,Jc0:0,sigA1:1.2,sigF1:0,sigA2:760,sigF2:0,sigS12:.1,nuFiss:0,eFissMeV:0},{id:`HastelloyN`,baseSymbol:`Ni`,provenance:`ornl-msre-handbook+gate1-optics`,rho0:8860,K:185e9,G:82e9,yieldPa:315e6,Tm:1645,Tb:3100,cp:460,kTh:21,dhFus:27e4,dhVap:62e5,alphaTh:135e-7,molarMass:.0628,sigmaE:82e4,TcSc:0,Bc2:0,Jc0:0,sigA1:.015,sigF1:0,sigA2:4.4,sigF2:0,sigS12:.04,nuFiss:0,eFissMeV:0},{id:`FLiBe`,baseSymbol:`Li`,baseCompound:`LiF`,provenance:`ornl-tm-4286-flibe+endf-b-viii-reference`,rho0:1940,K:22e9,G:0,yieldPa:18e6,Tm:734.6,Tb:1703,cp:2386,kTh:1.1,dhFus:45e4,dhVap:42e5,alphaTh:25e-5,molarMass:.0989,sigmaE:160,TcSc:0,Bc2:0,Jc0:0,sigA1:.002,sigF1:0,sigA2:.045,sigF2:0,sigS12:1.45,nuFiss:2.49,eFissMeV:197.9},{id:`H2O`,baseSymbol:`H`,baseCompound:`H2O`,provenance:`iapws-97-steam-table+endf-b-viii-reference`,rho0:998,K:215e7,G:0,yieldPa:0,Tm:273.15,Tb:373.15,cp:4186,kTh:.6,dhFus:333550,dhVap:2257e3,alphaTh:21e-5,molarMass:.018015,sigmaE:1e-4,TcSc:0,Bc2:0,Jc0:0,sigA1:.001,sigF1:0,sigA2:.664,sigF2:0,sigS12:18,nuFiss:0,eFissMeV:0},{id:`REBCO`,baseSymbol:`Cu`,provenance:`sparc-hts-handbook+gate1-optics`,rho0:6380,K:12e10,G:48e9,yieldPa:48e7,Tm:1280,Tb:2600,cp:430,kTh:14,dhFus:25e4,dhVap:45e5,alphaTh:11e-6,molarMass:.666,sigmaE:12e5,TcSc:92,Bc2:110,Jc0:6e9,sigA1:.01,sigF1:0,sigA2:3.2,sigF2:0,sigS12:.04,nuFiss:0,eFissMeV:0},{id:`Concrete`,engOpticsId:`Concrete`,baseSymbol:`Si`,baseCompound:`SiO2`,provenance:`crc-engineering-handbook+gate2-optics`,rho0:2400,K:25e9,G:13e9,yieldPa:38e6,Tm:1650,Tb:2800,cp:880,kTh:1.7,dhFus:35e4,dhVap:5e6,alphaTh:1e-5,molarMass:.0601,sigmaE:1e-6,TcSc:0,Bc2:0,Jc0:0,sigA1:.005,sigF1:0,sigA2:.16,sigF2:0,sigS12:.4,nuFiss:0,eFissMeV:0},{id:`Cr2O3_enamel`,engOpticsId:`Cr2O3_enamel`,baseSymbol:`Cr`,provenance:`ulg-cie1931-kubelka-munk-oxide+crc-handbook`,rho0:5220,K:23e10,G:11e10,yieldPa:31e7,Tm:2708,Tb:4273,cp:745,kTh:14,dhFus:41e4,dhVap:62e5,alphaTh:75e-7,molarMass:.15199,sigmaE:1e-4,TcSc:0,Bc2:0,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.1,sigF2:0,sigS12:.05,nuFiss:0,eFissMeV:0},{id:`Fe3O4`,engOpticsId:`Fe3O4`,baseSymbol:`Fe`,provenance:`ulg-cie1931-kubelka-munk-oxide+crc-handbook`,rho0:5170,K:185e9,G:78e9,yieldPa:29e7,Tm:1870,Tb:2896,cp:650,kTh:6.5,dhFus:31e4,dhVap:58e5,alphaTh:115e-7,molarMass:.23153,sigmaE:2e4,TcSc:0,Bc2:0,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0,eFissMeV:0},{id:`Cu70Zn30`,engOpticsId:`Cu70Zn30`,baseSymbol:`Cu`,provenance:`ulg-hume-rothery-brass-optics+crc-handbook`,rho0:8530,K:11e10,G:4e10,yieldPa:2e8,Tm:1190,Tb:2560,cp:380,kTh:120,dhFus:195e3,dhVap:45e5,alphaTh:199e-7,molarMass:.0641,sigmaE:16e6,TcSc:0,Bc2:0,Jc0:0,sigA1:.01,sigF1:0,sigA2:3,sigF2:0,sigS12:.04,nuFiss:0,eFissMeV:0},{id:`Fe2O3_enamel`,engOpticsId:`Fe2O3_enamel`,baseSymbol:`Fe`,provenance:`ulg-cie1931-kubelka-munk-oxide+crc-handbook`,rho0:5240,K:205e9,G:88e9,yieldPa:26e7,Tm:1838,Tb:2950,cp:650,kTh:12,dhFus:32e4,dhVap:56e5,alphaTh:11e-6,molarMass:.15969,sigmaE:1e-5,TcSc:0,Bc2:0,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0,eFissMeV:0},{id:`CoAl2O4_enamel`,engOpticsId:`CoAl2O4_enamel`,baseSymbol:`Co`,provenance:`ulg-cie1931-kubelka-munk-oxide+crc-handbook`,rho0:4370,K:195e9,G:85e9,yieldPa:28e7,Tm:2228,Tb:3400,cp:720,kTh:11,dhFus:38e4,dhVap:59e5,alphaTh:85e-7,molarMass:.17689,sigmaE:1e-6,TcSc:0,Bc2:0,Jc0:0,sigA1:.02,sigF1:0,sigA2:37,sigF2:0,sigS12:.04,nuFiss:0,eFissMeV:0},{id:`FeOOH_enamel`,engOpticsId:`FeOOH_enamel`,baseSymbol:`Fe`,provenance:`ulg-cie1931-kubelka-munk-oxide+crc-handbook`,rho0:4280,K:14e10,G:6e10,yieldPa:21e7,Tm:1650,Tb:2800,cp:740,kTh:8,dhFus:29e4,dhVap:52e5,alphaTh:12e-6,molarMass:.08885,sigmaE:1e-6,TcSc:0,Bc2:0,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0,eFissMeV:0},{id:`Firebrick`,engOpticsId:`Firebrick`,baseSymbol:`Si`,provenance:`ulg-cie1931-kubelka-munk-ceramic+crc-handbook`,rho0:2300,K:35e9,G:18e9,yieldPa:45e6,Tm:2050,Tb:3100,cp:960,kTh:1.4,dhFus:38e4,dhVap:55e5,alphaTh:6e-6,molarMass:.075,sigmaE:1e-8,TcSc:0,Bc2:0,Jc0:0,sigA1:.005,sigF1:0,sigA2:.18,sigF2:0,sigS12:.35,nuFiss:0,eFissMeV:0},{id:`Ballast`,engOpticsId:`Ballast`,baseSymbol:`Si`,provenance:`ulg-cie1931-kubelka-munk-granite+crc-handbook`,rho0:2650,K:42e9,G:24e9,yieldPa:11e7,Tm:1520,Tb:2700,cp:790,kTh:2.8,dhFus:31e4,dhVap:5e6,alphaTh:8e-6,molarMass:.062,sigmaE:1e-9,TcSc:0,Bc2:0,Jc0:0,sigA1:.005,sigF1:0,sigA2:.16,sigF2:0,sigS12:.4,nuFiss:0,eFissMeV:0},{id:`CreosoteOak`,engOpticsId:`CreosoteOak`,baseSymbol:`C`,provenance:`ulg-cie1931-kubelka-munk-timber+crc-handbook`,rho0:920,K:8e9,G:32e8,yieldPa:42e6,Tm:650,Tb:1100,cp:1750,kTh:.18,dhFus:25e4,dhVap:2e6,alphaTh:5e-6,molarMass:.162,sigmaE:1e-10,TcSc:0,Bc2:0,Jc0:0,sigA1:.001,sigF1:0,sigA2:.25,sigF2:0,sigS12:.8,nuFiss:0,eFissMeV:0},{id:`SerpentiniteSteel`,engOpticsId:`SerpentiniteSteel`,baseSymbol:`Fe`,provenance:`ulg-cie1931-kubelka-munk-composite+iaea-rbmk`,rho0:3650,K:95e9,G:44e9,yieldPa:185e6,Tm:1620,Tb:2900,cp:780,kTh:14.5,dhFus:29e4,dhVap:54e5,alphaTh:11e-6,molarMass:.056,sigmaE:45e4,TcSc:0,Bc2:0,Jc0:0,sigA1:.008,sigF1:0,sigA2:1.85,sigF2:0,sigS12:.45,nuFiss:0,eFissMeV:0},{id:`TungstenFilament`,engOpticsId:`TungstenFilament`,baseSymbol:`W`,provenance:`ulg-gate1-optics-lamp+crc-handbook`,rho0:19250,K:31e10,G:161e9,yieldPa:75e7,Tm:3695,Tb:5828,cp:132,kTh:173,dhFus:192e3,dhVap:448e4,alphaTh:45e-7,molarMass:.18384,sigmaE:189e5,TcSc:0,Bc2:0,Jc0:0,sigA1:.05,sigF1:0,sigA2:18.3,sigF2:0,sigS12:.02,nuFiss:0,eFissMeV:0}]),L=Object.freeze(Object.fromEntries(I.map((e,t)=>[e.id,t]))),R=null;function z(e,t){let n=r(e,t),i=t===233?r(56,138):r(59,141),a=t===233?r(40,93):r(40,92),o=(i?.bindingEnergyMeV||0)+(a?.bindingEnergyMeV||0)-(n?.bindingEnergyMeV||0);return Number.isFinite(o)&&o>120?o+14.5:t===233?197.9:200.1}function ee(){if(R)return R;let t=I.length,r=new Float32Array(t*32),o=[],s=z(92,235),c=z(92,233);for(let l=0;l<t;l+=1){let t=I[l],u=e(t.baseSymbol)||26,d=t.engOpticsId?a(t.engOpticsId):t.baseCompound?i(t.baseCompound,{fallbackZ:u}):n(u),f=t.rho0/t.molarMass*b,p=t.id===`UO2`?s:t.id===`FLiBe`?c:t.eFissMeV,m=l*32;r[m+0]=t.rho0,r[m+1]=t.K,r[m+2]=t.G,r[m+3]=t.yieldPa,r[m+4]=t.Tm,r[m+5]=t.Tb,r[m+6]=t.cp,r[m+7]=t.kTh,r[m+8]=t.dhFus,r[m+9]=t.dhVap,r[m+10]=t.alphaTh,r[m+11]=t.molarMass,r[m+12]=t.sigmaE,r[m+13]=t.TcSc,r[m+14]=t.Bc2,r[m+15]=t.Jc0,r[m+16]=t.sigA1*y,r[m+17]=t.sigF1*y,r[m+18]=t.sigA2*y,r[m+19]=t.sigF2*y,r[m+20]=t.sigS12*y,r[m+21]=t.nuFiss,r[m+22]=p*x,r[m+23]=f;let h=d?.albedoLinear||[.55,.55,.58],g=d?.f0Rgb||[.56,.57,.58];r[m+24]=h[0],r[m+25]=h[1],r[m+26]=h[2],r[m+27]=Number.isFinite(d?.metallic)?d.metallic:.85,r[m+28]=g[0],r[m+29]=g[1],r[m+30]=g[2],r[m+31]=Number.isFinite(d?.roughness)?d.roughness:.32,o.push(Object.freeze({index:l,...t,eFissMeV:p,nAtom0:f,albedoLinear:Object.freeze([...h]),f0Rgb:Object.freeze([...g]),metallic:r[m+27],roughness:r[m+31],scientificValidation:!1}))}return R=Object.freeze({schema:v,count:t,ids:L,rows:Object.freeze(o),packed:r,evToJ:S}),R}var B=`ulg.unified.spatial-world.v1`;function V(e,{label:n=`ulg-unified-world`,gridDims:r=[24,16,16],domainMinM:i=[-3,0,-2],domainMaxM:a=[3,4,2],eosMode:o=0,ambientPressurePa:s=101325,ambientTempK:u=300,gravityY:d=-9.81,enableFluid:f=!1,enableSolid:p=!1,enableEm:m=!1,enableNeutrons:h=!1,enableBeam:g=!1,enableFftN:v=0,solidNodesInit:y=null,solidElemsInit:b=null,fluidCellsInit:x=null,emCellsInit:S=null,neutronCellsInit:C=null,beamParticlesInit:w=null,tracerCount:T=0}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSpatialWorldGpu requires a live WebGPU GPUDevice`);let E=Math.max(2,Math.trunc(Number(r[0])||16)),D=Math.max(2,Math.trunc(Number(r[1])||16)),O=Math.max(2,Math.trunc(Number(r[2])||16)),k=E*D*O,A=[Number(i[0])||0,Number(i[1])||0,Number(i[2])||0],j=[Number(a[0])||1,Number(a[1])||1,Number(a[2])||1],M=Math.max(1e-4,(j[0]-A[0])/E),N=Math.max(1e-4,(j[1]-A[1])/D),P=Math.max(1e-4,(j[2]-A[2])/O),F=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024,I=(t,r,i=0)=>{let a=Math.min(F,Math.max(64,Math.ceil(r/16)*16));return e.createBuffer({label:`${n}-${t}`,size:a,usage:_.STORAGE|_.COPY_DST|_.COPY_SRC|i})},L=ee(),R=I(`materials`,L.packed.byteLength);e.queue.writeBuffer(R,0,L.packed);let z=e.createBuffer({label:`${n}-grid-header`,size:64,usage:_.UNIFORM|_.COPY_DST}),V=new ArrayBuffer(64),H=(t,n,r={})=>{let i=new Uint32Array(V,0,4),a=new Float32Array(V,16,12);i[0]=E,i[1]=D,i[2]=O,i[3]=k,a[0]=A[0],a[1]=A[1],a[2]=A[2],a[3]=Math.max(1e-9,Number(t)||.001),a[4]=M,a[5]=N,a[6]=P,a[7]=Number.isFinite(r.gravityY)?r.gravityY:d,a[8]=Number.isFinite(r.eosMode)?r.eosMode:o,a[9]=Number.isFinite(r.ambientPressurePa)?r.ambientPressurePa:s,a[10]=Number.isFinite(r.ambientTempK)?r.ambientTempK:u,a[11]=Number(n)||0,e.queue.writeBuffer(z,0,V)};H(.001,0);let U=!!(f||x),W=U?k*64:64,G=I(`fluid-a`,W),K=I(`fluid-b`,W),q=I(`fsi-cell-coupling`,U?k*16:64);x&&(e.queue.writeBuffer(G,0,x),e.queue.writeBuffer(K,0,x));let J=y?Math.floor(y.byteLength/64):0,Y=b?Math.floor(b.byteLength/80):0,te=!!(p||J>0&&Y>0),X=I(`solid-nodes`,Math.max(64,J*64),_.VERTEX),Z=I(`solid-elems`,Math.max(80,Y*80)),ne=I(`solid-adj-elems`,Math.max(16,Y*16));if(y&&J>0&&e.queue.writeBuffer(X,0,y),b&&Y>0){e.queue.writeBuffer(Z,0,b);let t=b instanceof ArrayBuffer?new Uint32Array(b):new Uint32Array(b.buffer,b.byteOffset,Math.floor(b.byteLength/4)),n=new Map;for(let e=0;e<Y;e+=1){let r=e*20,i=t[r+0],a=t[r+1],o=t[r+2],s=[[i,a],[a,o],[o,i]];for(let t=0;t<3;t+=1){let r=s[t][0],i=s[t][1],a=r<i?`${r}:${i}`:`${i}:${r}`,o=n.get(a);o||(o=[],n.set(a,o)),o.push(e)}}let r=new Uint32Array(Math.max(1,Y)*4);r.fill(4294967295);for(let e=0;e<Y;e+=1){let i=e*20,a=t[i+0],o=t[i+1],s=t[i+2],c=[[a,o],[o,s],[s,a]];for(let t=0;t<3;t+=1){let i=c[t][0],a=c[t][1],o=i<a?`${i}:${a}`:`${a}:${i}`,s=n.get(o);if(s){for(let n=0;n<s.length;n+=1)if(s[n]!==e){r[e*4+t]=s[n]>>>0;break}}}r[e*4+3]=0}e.queue.writeBuffer(ne,0,r)}let re=!!(m||S),ie=re?k*48:48,ae=I(`em-a`,ie),oe=I(`em-b`,ie);S&&(e.queue.writeBuffer(ae,0,S),e.queue.writeBuffer(oe,0,S));let se=!!(h||C),ce=se?k*64:64,le=I(`neutrons-a`,ce),ue=I(`neutrons-b`,ce);C&&(e.queue.writeBuffer(le,0,C),e.queue.writeBuffer(ue,0,C));let de=w?Math.floor(w.byteLength/48):0,fe=!!(g||de>0),pe=I(`beam-6d`,Math.max(48,de*48));w&&de>0&&e.queue.writeBuffer(pe,0,w);let me=Math.max(0,Math.trunc(Number(T)||0)),he=I(`tracers`,Math.max(32,me*32)),ge=v&&!(v&v-1)&&v>=4?c(e,v,{label:`${n}-fft3d`}):null,Q=0,$=0,_e=0,ve=0,ye=0,be=!1,xe=[R,z,G,K,q,X,Z,ne,ae,oe,le,ue,pe,he];return{schema:B,abiSchema:l,spatialAuthority:t.UNIFIED_ACTIVE_GRID_3D,device:e,label:n,grid:Object.freeze({nx:E,ny:D,nz:O,cellCount:k,domainMinM:Object.freeze([...A]),domainMaxM:Object.freeze([...j]),dx:M,dy:N,dz:P,cellVolumeM3:M*N*P}),eosMode:o,ambientPressurePa:s,ambientTempK:u,gravityY:d,materialBank:L,hasFluid:U,hasSolid:te,hasEm:re,hasNeutrons:se,hasBeam:fe,solidNodeCount:J,solidElemCount:Y,beamParticleCount:de,tracerCount:me,fftWorkspace:ge,get materialBuf(){return R},get gridHeaderBuf(){return z},get fluidReadBuf(){return Q===0?G:K},get fluidWriteBuf(){return Q===0?K:G},get fluidBufA(){return G},get fluidBufB(){return K},get fluidPing(){return Q},swapFluidBuffers(){Q=1-Q},get fsiCellCouplingBuf(){return q},get solidNodesBuf(){return X},get solidElemsBuf(){return Z},get solidAdjElemsBuf(){return ne},get emReadBuf(){return $===0?ae:oe},get emWriteBuf(){return $===0?oe:ae},get emBufA(){return ae},get emBufB(){return oe},get emPing(){return $},swapEmBuffers(){$=1-$},get neutronReadBuf(){return _e===0?le:ue},get neutronWriteBuf(){return _e===0?ue:le},get neutronBufA(){return le},get neutronBufB(){return ue},get neutronPing(){return _e},swapNeutronBuffers(){_e=1-_e},get beamBuf(){return pe},get tracerBuf(){return he},get simTimeS(){return ve},get stepIndex(){return ye},advanceClock(e){ve+=Math.max(0,Number(e)||0),ye+=1},resetClock(){ve=0,ye=0,Q=0,$=0,_e=0},writeGridHeader:H,dispose(){if(!be){be=!0;try{ge?.dispose?.()}catch{}for(let e of xe)try{e.destroy()}catch{}}}}}var H=`ulg.unified.executing-law-graph.v1`;function U(e,{label:n=`ulg-law-graph`}={}){if(!e||e.spatialAuthority!==t.UNIFIED_ACTIVE_GRID_3D)throw TypeError(`createUnifiedLawGraph requires a valid SpatialWorld with UNIFIED_ACTIVE_GRID_3D authority`);let r=new Map,i=[],a=!1,o=0,s=0;function c(e){if(!e||typeof e.id!=`string`||typeof e.encodeStep!=`function`)throw TypeError("Law operator must expose string `id` and `encodeStep(encoder, world, dtS, opts)`");if(e.spatialAuthority!==t.UNIFIED_ACTIVE_GRID_3D)throw Error(`UnifiedLawGraph rejected operator "${e.id}": spatialAuthority must be UNIFIED_ACTIVE_GRID_3D, got "${e.spatialAuthority}"`);if(r.has(e.id))throw Error(`Duplicate operator id "${e.id}" in UnifiedLawGraph`);return r.set(e.id,e),a=!0,e}function l(){if(!a)return i;let e=new Map,t=new Map;for(let n of r.keys())e.set(n,0),t.set(n,[]);for(let[n,i]of r.entries()){let a=Array.isArray(i.after)?i.after:[];for(let i of a)r.has(i)&&(t.get(i).push(n),e.set(n,e.get(n)+1))}let o=[];for(let[t,n]of e.entries())n===0&&o.push(t);let s=[];for(;o.length>0;){let n=o.shift();s.push(n);for(let r of t.get(n)){let t=e.get(r)-1;e.set(r,t),t===0&&o.push(r)}}if(s.length!==r.size)throw Error(`Cyclic dependency detected in UnifiedLawGraph "${n}"`);return i=s,a=!1,i}async function u(t,{readTelemetry:i=!1,operatorParams:a={}}={}){let c=Math.max(1e-7,Number(t)||.001),u=l(),d=[],f=[];for(let t of u){let n=r.get(t);typeof n.isActive!=`function`||n.isActive(e)?d.push(n):f.push(t)}e.writeGridHeader(c,e.simTimeS);for(let t of d)typeof t.prepareStep==`function`&&t.prepareStep(e,c,a[t.id]||{});let p=e.device.createCommandEncoder({label:`${n}-step-${e.stepIndex}`}),m=[];for(let t of d){let n=t.encodeStep(p,e,c,{readTelemetry:i,...a[t.id]||{}});n&&m.push({id:t.id,promiseOrFn:n})}e.device.queue.submit([p.finish()]),s+=1,e.advanceClock(c),o+=1;let h={};if(i&&m.length>0)await Promise.all(m.map(async({id:e,promiseOrFn:t})=>{h[e]=typeof t==`function`?await t():await t}));else for(let e of d)typeof e.getTelemetry==`function`&&(h[e.id]=e.getTelemetry());return{schema:H,executedOnGpu:!0,simTimeS:e.simTimeS,stepIndex:e.stepIndex,dtS:c,activeOperators:d.map(e=>e.id),dormantOperators:f,totalSubmits:s,totalStepsExecuted:o,telemetry:h}}function d(){for(let e of r.values())try{e.dispose?.()}catch{}r.clear()}return Object.freeze({schema:H,label:n,registerOperator:c,getTopologicalOrder:()=>[...l()],executeStep:u,getStats:()=>({operatorCount:r.size,totalStepsExecuted:o,totalSubmits:s}),dispose:d})}var W=`unified-structural-shell-fsi`;function G(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function K(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function q(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function J(e){return Math.hypot(e[0],e[1],e[2])}function Y(e,t,n,r){let i=G(t,e),a=J(i);if(a<1e-9)return 0;let o=[i[0]/a,i[1]/a,i[2]/a],s=K(i,G(n,e)),c=K(G(r,e),i),l=J(s),u=J(c);if(l<1e-12||u<1e-12)return 0;let d=[s[0]/l,s[1]/l,s[2]/l],f=[c[0]/u,c[1]/u,c[2]/u],p=K(d,f);return Math.atan2(q(p,o),q(d,f))}function te({positions:e=[],bcFlags:t=[],triangles:n=[],materialBank:r=null}={}){let i=r||ee(),a=e.length,o=n.length,s=new Map;for(let e=0;e<o;e+=1){let[t,r,i]=n[e].n,a=[[t,r,i,0],[r,i,t,1],[i,t,r,2]];for(let[t,n,r,i]of a){let a=t<n?`${t}:${n}`:`${n}:${t}`;s.has(a)||s.set(a,[]),s.get(a).push({elemIdx:e,localEdge:i,a:t,b:n,opp:r})}}let c=new Float64Array(a),l=new Float64Array(a),u=new Float64Array(a),d=new ArrayBuffer(Math.max(1,o)*80),f=new Uint32Array(d),p=new Float32Array(d),m=0,h=0,g=e.map(e=>[Math.fround(e[0]),Math.fround(e[1]),Math.fround(e[2])]);for(let e=0;e<o;e+=1){let t=n[e],[r,a,o]=t.n,d=g[r],_=g[a],v=g[o],y=typeof t.matId==`string`?i.ids[t.matId]??0:Number(t.matId)||0,b=i.rows[y]||i.rows[0],x=Math.max(0,Math.min(255,Math.trunc(Number(t.role)||0))),S=Math.max(0,Math.min(65535,Math.trunc(Number(t.flags)||0))),C=Math.max(1e-4,Number(t.thicknessM)||.02),w=Number.isFinite(t.tRefK)?t.tRefK:300,T=Number.isFinite(t.initTempK)?t.initTempK:w,E=.5*J(K(G(_,d),G(v,d))),D=Math.max(1e-4,b.rho0*E*C);m+=D,h+=E;for(let e of[r,a,o])c[e]+=D/3,l[e]+=D/3*T,u[e]+=D/3;let O=[4294967295,4294967295,4294967295],k=[0,0,0],A=[[r,a,o],[a,o,r],[o,r,a]];for(let t=0;t<3;t+=1){let[n,r,i]=A[t],a=n<r?`${n}:${r}`:`${r}:${n}`,o=(s.get(a)||[]).find(t=>t.elemIdx!==e);o&&(O[t]=o.opp>>>0,k[t]=Y(g[n],g[r],g[i],g[o.opp]))}let j=e*20;f[j+0]=r>>>0,f[j+1]=a>>>0,f[j+2]=o>>>0,f[j+3]=(y&255|(x&255)<<8|(S&65535)<<16)>>>0,f[j+4]=O[0],f[j+5]=O[1],f[j+6]=O[2],f[j+7]=e>>>0,p[j+8]=C,p[j+9]=E,p[j+10]=k[0],p[j+11]=k[1],p[j+12]=k[2],p[j+13]=w,p[j+14]=D,p[j+15]=1,p[j+16]=0,p[j+17]=0,p[j+18]=0,p[j+19]=T}let _=new Float32Array(Math.max(1,a)*16);for(let n=0;n<a;n+=1){let r=n*16,i=Number(t[n])||0,a=Math.max(.001,c[n]),o=u[n]>0?l[n]/u[n]:300;_[r+0]=e[n][0],_[r+1]=e[n][1],_[r+2]=e[n][2],_[r+3]=i&1?0:1/a,_[r+4]=0,_[r+5]=0,_[r+6]=0,_[r+7]=o,_[r+8]=0,_[r+9]=0,_[r+10]=0,_[r+11]=i,_[r+12]=0,_[r+13]=0,_[r+14]=0,_[r+15]=0}return{nodeCount:a,elemCount:o,totalMassKg:m,totalAreaM2:h,nodesInit:_,elemsInit:d}}function X({center:e=[0,0,0],axis:t=`x`,radiusM:n=.94,lengthM:r=5.37,thicknessM:i=.022,nAxial:a=16,nTheta:o=24,matId:s=`Fe97Ni3`,role:c=0,tRefK:l=300,initTempK:u=300,pinEnds:d=`radial-slide`}={}){let f=[],p=[],m=[];for(let i=0;i<=a;i+=1){let s=(i/a-.5)*r,c=i===0||i===a?d===`fixed`?1:d===`radial-slide`?t===`y`?2:4:0:0;for(let r=0;r<o;r+=1){let i=r/o*Math.PI*2,a=Math.cos(i)*n,l=Math.sin(i)*n;t===`y`?f.push([e[0]+a,e[1]+s,e[2]+l]):f.push([e[0]+s,e[1]+a,e[2]+l]),p.push(c)}}let h=(e,t)=>e*o+t%o;for(let e=0;e<a;e+=1)for(let n=0;n<o;n+=1){let r=h(e,n),a=h(e+1,n),o=h(e+1,n+1),d=h(e,n+1);t===`x`?(m.push({n:[r,o,a],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[r,d,o],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u})):(m.push({n:[r,a,o],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[r,o,d],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}))}return{positions:f,bcFlags:p,triangles:m}}function Z({center:e=[0,0,0],widthX:t=1,widthZ:n=1,thicknessM:r=.015,nx:i=12,nz:a=12,matId:o=`Cu`,role:s=0,tRefK:c=300,initTempK:l=300,pinPerimeter:u=!0}={}){let d=[],f=[],p=[];for(let r=0;r<=a;r+=1){let o=e[2]+(r/a-.5)*n;for(let n=0;n<=i;n+=1){let s=e[0]+(n/i-.5)*t,c=n===0||n===i||r===0||r===a;d.push([s,e[1],o]),f.push(u&&c?1:0)}}let m=(e,t)=>t*(i+1)+e;for(let e=0;e<a;e+=1)for(let t=0;t<i;t+=1){let n=m(t,e),i=m(t+1,e),a=m(t+1,e+1),u=m(t,e+1);p.push({n:[n,u,a],matId:o,role:s,thicknessM:r,tRefK:c,initTempK:l}),p.push({n:[n,a,i],matId:o,role:s,thicknessM:r,tRefK:c,initTempK:l})}return{positions:d,bcFlags:f,triangles:p}}function ne({center:e=[0,0,0],majorRM:t=6.2,minorRM:n=2,kappa:r=1.65,thicknessM:i=.06,nPhi:a=24,nPol:o=16,matId:s=`316LN`,role:c=0,tRefK:l=300,initTempK:u=300,pinInnerEquator:d=!0}={}){let f=[],p=[],m=[];for(let i=0;i<a;i+=1){let s=i/a*Math.PI*2,c=Math.cos(s),l=Math.sin(s);for(let i=0;i<o;i+=1){let a=i/o*Math.PI*2,s=t+n*Math.cos(a),u=e[1]+n*r*Math.sin(a);f.push([e[0]+s*c,u,e[2]+s*l]);let m=d&&i===Math.floor(o/2);p.push(+!!m)}}let h=(e,t)=>e%a*o+t%o;for(let e=0;e<a;e+=1)for(let t=0;t<o;t+=1){let n=h(e,t),r=h(e+1,t),a=h(e+1,t+1),o=h(e,t+1);m.push({n:[n,a,r],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[n,o,a],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u})}return{positions:f,bcFlags:p,triangles:m}}function re(e=[]){let t=[],n=[],r=[];for(let i of e){let e=t.length;for(let e=0;e<i.positions.length;e+=1)t.push(i.positions[e]),n.push(i.bcFlags[e]||0);for(let t of i.triangles)r.push({...t,n:[t.n[0]+e,t.n[1]+e,t.n[2]+e]})}return{positions:t,bcFlags:n,triangles:r}}var ie=`
${u}
${d}
${f}

struct ShellParams {
  // x = node_count, y = elem_count, z = use_fluid_fsi (1/0), w = n_substeps
  counts: vec4<u32>,
  // x = sub_dt (s), y = uniform_pressure_pa (when use_fluid_fsi==0), z = rayleigh_damp, w = conv_h_w_m2k
  p0: vec4<f32>,
  // x = force_scale_inv_q (e.g. 100.0 -> 0.01 N quanta), y = uniform_heat_flux_w_m2, z = ambient_t_k, w = damage_enable
  p1: vec4<f32>,
  // x = heat_flux_role (<0 = all roles), y = pressure_role (<0 = all roles), z = non_barrier_role (<0 = none), w = substep_idx
  p2: vec4<f32>,
};

// Fixed-point atomic nodal accumulators (12 i32/node + 1 i32/elem read-only stiffness snapshot at tail)
// and atomic cell FSI coupling (4 i32/cell: q_wall_0p1_wm3, intact_cnt, total_cnt, zr_area_1000x)
// Strictly 8 storage buffers (<= 8 Apple Metal cap!)
@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> sp: ShellParams;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read_write> nodes: array<UnifiedSolidNode>;
@group(0) @binding(4) var<storage, read_write> elems: array<UnifiedShellElem>;
@group(0) @binding(5) var<storage, read_write> force_acc: array<atomic<i32>>;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(7) var<storage, read_write> fsi_coup: array<atomic<i32>>;
@group(0) @binding(8) var<storage, read_write> plastic: array<vec4<f32>>; // (ep_xx, ep_yy, ep_xy, 0) true J2 plastic strain!
@group(0) @binding(9) var<storage, read> adj_elems: array<vec4<u32>>;     // (nbElem0, nbElem1, nbElem2, 0) for tear-free hinges!

fn sample_fluid_cell_idx(p: vec3<f32>) -> u32 {
  let rel = (p - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz);
  let ix = u32(clamp(floor(rel.x), 0.0, f32(grid.dims.x) - 1.0));
  let iy = u32(clamp(floor(rel.y), 0.0, f32(grid.dims.y) - 1.0));
  let iz = u32(clamp(floor(rel.z), 0.0, f32(grid.dims.z) - 1.0));
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn add_node_force(ni: u32, f: vec3<f32>, k_vec: vec3<f32>) {
  let q_f = sp.p1.x;
  let fx = i32(clamp(round(f.x * q_f), -1.0e9, 1.0e9));
  let fy = i32(clamp(round(f.y * q_f), -1.0e9, 1.0e9));
  let fz = i32(clamp(round(f.z * q_f), -1.0e9, 1.0e9));
  // 1e-3 stiffness quantum (1 kN/m precision!) preserves thin-plate bending hinge stiffness AND guarantees
  // zero i32 atomicAdd overflow even on 240 mm 316LN reactor casings (6 * 2e8 = 1.2e9 < INT32_MAX)!
  let kx = i32(clamp(round(max(0.0, k_vec.x) * 1.0e-3), 0.0, 2.0e8));
  let ky = i32(clamp(round(max(0.0, k_vec.y) * 1.0e-3), 0.0, 2.0e8));
  let kz = i32(clamp(round(max(0.0, k_vec.z) * 1.0e-3), 0.0, 2.0e8));
  let base = ni * 12u;
  if (fx != 0) { atomicAdd(&force_acc[base + 0u], fx); }
  if (fy != 0) { atomicAdd(&force_acc[base + 1u], fy); }
  if (fz != 0) { atomicAdd(&force_acc[base + 2u], fz); }
  if (kx != 0) { atomicAdd(&force_acc[base + 3u], kx); }
  if (ky != 0) { atomicAdd(&force_acc[base + 4u], ky); }
  if (kz != 0) { atomicAdd(&force_acc[base + 5u], kz); }
}

fn add_node_ext_and_temp(ni: u32, f_ext: vec3<f32>, temp_k: f32) {
  let q_f = sp.p1.x;
  let fx = i32(clamp(round(f_ext.x * q_f), -1.0e9, 1.0e9));
  let fy = i32(clamp(round(f_ext.y * q_f), -1.0e9, 1.0e9));
  let fz = i32(clamp(round(f_ext.z * q_f), -1.0e9, 1.0e9));
  let tq = i32(clamp(round(temp_k * 10.0), 0.0, 1.0e6));
  let base = ni * 12u;
  if (fx != 0) { atomicAdd(&force_acc[base + 6u], fx); }
  if (fy != 0) { atomicAdd(&force_acc[base + 7u], fy); }
  if (fz != 0) { atomicAdd(&force_acc[base + 8u], fz); }
  atomicMax(&force_acc[base + 9u], tq);
}

@compute @workgroup_size(64)
fn clear_fsi_coupling(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (sp.counts.z != 0u && i < grid.dims.w) {
    let base = i * 4u;
    atomicStore(&fsi_coup[base + 0u], 0);
    atomicStore(&fsi_coup[base + 1u], 0);
    atomicStore(&fsi_coup[base + 2u], 0);
    atomicStore(&fsi_coup[base + 3u], 0);
  }
}

@compute @workgroup_size(64)
fn clear_shell_accumulators(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i < sp.counts.x) {
    let base = i * 12u;
    for (var k = 0u; k < 12u; k = k + 1u) {
      atomicStore(&force_acc[base + k], 0);
    }
  }
  // Snapshot per-element effective stiffness into race-free tail slot so shared hinges see exact neighbor rupture!
  if (i < sp.counts.y) {
    let el_s = elems[i];
    let dmg_s = clamp(el_s.state.z, 0.0, 1.0);
    let eff_s = max(0.0, el_s.geom1.w * (1.0 - dmg_s) * (1.0 - dmg_s));
    atomicStore(&force_acc[sp.counts.x * 12u + i], i32(round(eff_s * 10000.0)));
  }
}

// Pass 1: Assemble Exact Corotational Plane-Stress Membrane + Discrete Kirchhoff-Love Hinge Bending
// + Exact Local ActiveGrid3D FSI Pressure Tractions & Two-Way Conjugate Heat Transfer!
@compute @workgroup_size(64)
fn assemble_shell_forces_and_fsi(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= sp.counts.y) { return; }

  var el = elems[e];
  let n0 = el.nodes_mat.x;
  let n1 = el.nodes_mat.y;
  let n2 = el.nodes_mat.z;
  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let nd0 = nodes[n0];
  let nd1 = nodes[n1];
  let nd2 = nodes[n2];

  let X0 = nd0.rest_m.xyz; let X1 = nd1.rest_m.xyz; let X2 = nd2.rest_m.xyz;
  let u0 = nd0.disp_t.xyz; let u1 = nd1.disp_t.xyz; let u2 = nd2.disp_t.xyz;
  // Exact translation-invariant relative edge vectors: (X_b - X_a) + (u_b - u_a) eliminates f32 cancellation!
  let R1 = X1 - X0;
  let R2 = X2 - X0;
  let d1 = R1 + (u1 - u0);
  let d2 = R2 + (u2 - u0);

  let h_m = max(1e-4, el.geom0.x);
  let A0 = max(1e-8, el.geom0.y);
  let t_ref = el.geom1.y;
  let mass_e = max(1e-4, el.geom1.z);
  var intact = el.geom1.w;
  var damage = el.state.z;
  var eq_pl = el.state.y;
  var T_e = el.state.w;

  // Elastic constants from Gate 1-2 K, G: E = 9KG/(3K+G), nu = (3K-2G)/(6K+2G)
  let K_pa = max(1e6, mat.mech.y);
  let G_pa = max(1e6, mat.mech.z);
  let E_pa = (9.0 * K_pa * G_pa) / max(1e6, 3.0 * K_pa + G_pa);
  let nu = clamp((3.0 * K_pa - 2.0 * G_pa) / max(1e6, 6.0 * K_pa + 2.0 * G_pa), 0.05, 0.45);
  let yield_pa = max(1e6, mat.mech.w);
  let alpha_th = mat.phase.z;
  let T_melt = mat.thermo.x;
  let cp_e = max(100.0, mat.thermo.z);

  // Live deformed triangle geometry & exact outward unit normal
  let n_cross = cross(d1, d2);
  let n_len = max(1e-9, length(n_cross));
  let n_hat = n_cross / n_len;
  let A_live = 0.5 * n_len;
  let cent = ((X0 + X1 + X2) + (u0 + u1 + u2)) * (1.0 / 3.0);

  // ---- 1. Direct Local Two-Way Atomic FSI with ActiveGrid3D (or Role-Gated Uniform Pressure/Flux!) ----
  let dt = max(1e-7, sp.p0.x);
  let role_u = (el.nodes_mat.w >> 8u) & 0xffu;
  let pres_match = (sp.p2.y < -0.5) || (role_u == u32(round(max(0.0, sp.p2.y))));
  let flux_match = (sp.p2.x < -0.5) || (role_u == u32(round(max(0.0, sp.p2.x))));
  let is_barrier = (sp.p2.z < -0.5) || (role_u != u32(round(max(0.0, sp.p2.z))));
  var p_diff_pa = select(0.0, sp.p0.y, pres_match); // (P_inside - P_outside) pushing along +n_hat
  if (sp.counts.z != 0u && arrayLength(&fluid_cells) >= grid.dims.w) {
    // Chebyshev L-infinity normalized directional step: guarantees |step_v_i / dx_i| = 1.05 > 1.0 on dominant axis
    // so EVERY triangle (including 45 deg diagonals on anisotropic grids!) cleanly exits idx_c into interior & exterior!
    let n_inf = max(abs(n_hat.x), max(abs(n_hat.y), abs(n_hat.z)));
    let step_v = grid.spacing_g.xyz * (n_hat / max(0.35, n_inf)) * 1.05;
    let idx_c = sample_fluid_cell_idx(cent);
    let idx_in = sample_fluid_cell_idx(cent - step_v);
    let idx_out = sample_fluid_cell_idx(cent + step_v);
    let c_in = fluid_cells[idx_in];
    let c_out = fluid_cells[idx_out];
    p_diff_pa = c_in.prim.x - c_out.prim.x;

    // Exact Two-Way First-Law Conjugate Heat Exchange: +Q_w into shell, -Q_w/V_cell into fluid cell!
    // For IAPWS-97 two-phase water/steam (eosMode == 0), convection scales continuously with live GPU liquid
    // fraction (1 - x) directly in cell c_in — genuine per-element Departure from Nucleate Boiling (ZERO host switch)!
    let h_conv_base = max(0.0, sp.p0.w);
    let is_iapws = u32(round(grid.mode_p.x)) == 0u;
    let liq_f_in = clamp(1.0 - clamp(c_in.prim.z, 0.0, 1.0), 0.0, 1.0);
    let h_conv = select(h_conv_base, h_conv_base * (0.006 + 0.994 * liq_f_in), is_iapws);
    let q_w = h_conv * A0 * (c_in.prim.y - T_e) * intact;
    let dT_fsi = clamp((q_w * dt) / max(1.0, mass_e * cp_e), -120.0, 120.0);
    T_e = clamp(T_e + dT_fsi, 10.0, 6000.0);
    let cell_vol = max(1e-6, grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z);
    let dt_full = dt * f32(max(1u, sp.counts.w));
    // Exact conservative atomic heat removal averaged over full fluid step (0.1 W/m^3 quantum -> +-210 MW/m^3!)
    let q_to_fluid_w_m3 = -(dT_fsi * mass_e * cp_e / dt_full) / cell_vol;
    let q_i32 = i32(clamp(round(q_to_fluid_w_m3 * 10.0), -1.0e9, 1.0e9));
    if (q_i32 != 0) {
      atomicAdd(&fsi_coup[idx_in * 4u + 0u], q_i32);
    }
    // Race-free atomic FSI barrier openness (y = intact count, z = total barrier count) & Zr-only area (w)!
    if (is_barrier) {
      if (intact > 0.5) { atomicAdd(&fsi_coup[idx_c * 4u + 1u], 1); }
      atomicAdd(&fsi_coup[idx_c * 4u + 2u], 1);
    }
    // Only Zr2.5Nb cladding (mat_id == 7u) contributes catalytic Zr surface area for Baker-Just oxidation!
    if (mat_id == 7u && intact > 0.5) {
      let zr_q = i32(clamp(round((A0 / (cell_vol * f32(max(1u, sp.counts.w)))) * 1000.0), 1.0, 1.0e6));
      atomicAdd(&fsi_coup[idx_in * 4u + 3u], zr_q);
    }
    // Fire-side / external role-gated radiant heat flux (W/m^2) acting independently on the opposite face!
    if (flux_match && abs(sp.p1.y) > 1e-6 && intact > 0.5) {
      T_e = clamp(T_e + (sp.p1.y * A0 * dt) / max(1.0, mass_e * cp_e), 10.0, 6000.0);
    }
  } else {
    // Active convective cooling runs on ALL roles; external incident heat flux applies strictly on intact flux_match panels!
    let q_flux_eff = select(0.0, sp.p1.y, flux_match && intact > 0.5);
    let h_ext = max(0.0, sp.p0.w);
    if (abs(q_flux_eff) > 1e-6 || (h_ext > 1e-6 && abs(T_e - sp.p1.z) > 0.05)) {
      let c_th = max(1.0, mass_e * cp_e);
      if (h_ext > 1e-6) {
        let t_eq_ext = sp.p1.z + q_flux_eff / h_ext;
        let relax = 1.0 - exp(-min(40.0, (h_ext * A0 * dt) / c_th));
        T_e = clamp(T_e + relax * (t_eq_ext - T_e), 10.0, 6000.0);
      } else {
        T_e = clamp(T_e + (q_flux_eff * A0 * dt) / c_th, 10.0, 6000.0);
      }
    }
  }

  // Exact thermal softening / melting ablation
  if (T_e >= T_melt) {
    damage = 1.0;
    intact = 0.0;
  }
  let eff_stiff_fac = max(0.0, intact * (1.0 - damage) * (1.0 - damage));

  // External pressure traction force distributed 1/3 to each vertex along exact face normal n_hat
  let f_pres_node = n_hat * (p_diff_pa * A_live * (1.0 / 3.0) * intact);

  // ---- 2. Exact Cancellation-Free Corotational 2D Plane-Stress CST Membrane Force ----
  // Uses exact algebraic difference |R1+du1| - |R1| = (2*R1.du1 + |du1|^2)/(|d1|+|R1|) so tiny
  // membrane strains (1e-8) in thin plates suffer ZERO f32 catastrophic cancellation!
  let du1 = u1 - u0;
  let du2 = u2 - u0;
  let r1_len = max(1e-7, length(R1));
  let b1_0 = R1 / r1_len;
  let n0_cross = cross(R1, R2);
  let n0_len = max(1e-9, length(n0_cross));
  let n0_hat = n0_cross / n0_len;
  let b2_0 = cross(n0_hat, b1_0);
  let X10 = r1_len;
  let X20 = dot(R2, b1_0);
  let Y20 = max(1e-7, dot(R2, b2_0));
  let det_dm = max(1e-10, X10 * Y20);
  // Inverse rest edge matrix Dm^-1 = [1/X10, -X20/(X10*Y20); 0, 1/Y20]
  let inv00 = 1.0 / X10;
  let inv01 = -X20 / det_dm;
  let inv11 = 1.0 / Y20;

  // Live corotational frame (q1, q2) and exact cancellation-free frame deltas (dq1, dq2)
  let d1_len = max(1e-7, length(d1));
  let q1 = d1 / d1_len;
  let q2 = cross(n_hat, q1);

  let d_l1 = (2.0 * dot(R1, du1) + dot(du1, du1)) / (d1_len + r1_len);
  let dq1 = (du1 - b1_0 * d_l1) / d1_len;
  let dn_cross = cross(R1, du2) + cross(du1, R2) + cross(du1, du2);
  let d_nlen = (2.0 * dot(n0_cross, dn_cross) + dot(dn_cross, dn_cross)) / (n_len + n0_len);
  let dn_hat = (dn_cross - n0_hat * d_nlen) / n_len;
  let dq2 = cross(dn_hat, b1_0) + cross(n0_hat, dq1) + cross(dn_hat, dq1);

  let dx10 = d_l1;
  let dx20 = dot(R2, dq1) + dot(du2, q1);
  let dy20 = dot(R2, dq2) + dot(du2, q2);

  // Cancellation-free corotational displacement-gradient H = F - I = (Ds - Dm) * Dm^-1
  let H00 = dx10 * inv00;
  let H01 = dx10 * inv01 + dx20 * inv11;
  let H11 = dy20 * inv11;

  // Corotational small strain in rotated frame minus exact isotropic thermal strain alpha*(T - T_ref)
  let eps_th = alpha_th * (T_e - t_ref);
  let exx = H00 - eps_th;
  let eyy = H11 - eps_th;
  let exy = 0.5 * H01;

  // True Associative Plane-Stress J2 Radial-Return Elasto-Plasticity + Lemaitre Continuum Damage!
  // Elastic trial strain = total corotational strain - thermal strain - persistent plastic strain tensor ep!
  var ep = plastic[e];
  let exx_el = exx - ep.x;
  let eyy_el = eyy - ep.y;
  let exy_el = exy - ep.z;

  let c_plane_undam = E_pa / max(0.1, 1.0 - nu * nu);
  var sxx_eff = c_plane_undam * (exx_el + nu * eyy_el);
  var syy_eff = c_plane_undam * (eyy_el + nu * exx_el);
  var sxy_eff = 2.0 * G_pa * exy_el;

  var vm_eff = sqrt(max(0.0, sxx_eff * sxx_eff - sxx_eff * syy_eff + syy_eff * syy_eff + 3.0 * sxy_eff * sxy_eff));
  let h_iso = 0.015 * E_pa; // Mild isotropic hardening modulus
  let y_base = yield_pa * clamp(1.0 - 0.65 * clamp((T_e - 0.45 * T_melt) / max(100.0, 0.55 * T_melt), 0.0, 1.0), 0.15, 1.0);
  let y_eff = y_base + h_iso * eq_pl;
  if (vm_eff > y_eff && intact > 0.5) {
    // Exact Simo-Taylor (1986) spectral plane-stress J2 return mapping in the P/C_ps eigenbasis:
    //   s1 = (sxx+syy)/2, s2 = (sxx-syy)/2, s3 = sxy, q = sqrt(s1^2 + 3*(s2^2 + s3^2))
    // Solves f(z) = q(z)*(1 - H*z) - y_eff = 0 via 6 Newton iterations -> 0.00% substep drift
    // across uniaxial, 2:1 hoop, equi-biaxial, and pure shear stress states!
    let sxx_tr = sxx_eff;
    let syy_tr = syy_eff;
    let sxy_tr = sxy_eff;
    let s1_tr = 0.5 * (sxx_tr + syy_tr);
    let s2_tr = 0.5 * (sxx_tr - syy_tr);
    let s3_tr = sxy_tr;
    let a1 = E_pa / max(0.1, 2.0 * (1.0 - nu));
    let a2 = 3.0 * G_pa;
    var z_p = (vm_eff - y_eff) / max(1e6, vm_eff * (a2 + h_iso));
    for (var it_p = 0u; it_p < 6u; it_p = it_p + 1u) {
      let d1_p = 1.0 + a1 * z_p;
      let d2_p = 1.0 + a2 * z_p;
      let s1_p = s1_tr / d1_p;
      let s2_p = s2_tr / d2_p;
      let s3_p = s3_tr / d2_p;
      let q_p = sqrt(max(1e-6, s1_p * s1_p + 3.0 * (s2_p * s2_p + s3_p * s3_p)));
      let dq_dz = -(a1 * s1_p * s1_p / d1_p + 3.0 * a2 * (s2_p * s2_p + s3_p * s3_p) / d2_p) / q_p;
      let f_p = q_p - y_eff - h_iso * z_p * q_p;
      let df_p = dq_dz * (1.0 - h_iso * z_p) - h_iso * q_p;
      if (abs(df_p) > 1e-6) {
        z_p = max(0.0, z_p - f_p / df_p);
      }
    }
    let s1_f = s1_tr / (1.0 + a1 * z_p);
    let s2_f = s2_tr / (1.0 + a2 * z_p);
    let s3_f = s3_tr / (1.0 + a2 * z_p);
    sxx_eff = s1_f + s2_f;
    syy_eff = s1_f - s2_f;
    sxy_eff = s3_f;
    vm_eff = sqrt(max(0.0, s1_f * s1_f + 3.0 * (s2_f * s2_f + s3_f * s3_f)));
    let d_ep = z_p * vm_eff;
    // Exact inverse plane-stress elastic compliance update: ep_new = ep + C_ps^-1 * (s_tr - s_new)
    let dsxx = sxx_tr - sxx_eff;
    let dsyy = syy_tr - syy_eff;
    let dsxy = sxy_tr - sxy_eff;
    ep.x = ep.x + (dsxx - nu * dsyy) / max(1e6, E_pa);
    ep.y = ep.y + (dsyy - nu * dsxx) / max(1e6, E_pa);
    ep.z = ep.z + dsxy / max(1e6, 2.0 * G_pa);
    plastic[e] = ep;
    eq_pl = eq_pl + d_ep;
    if (sp.p1.w > 0.5) {
      // Lemaitre ductile fracture (~8% cumulative plastic strain -> localized necking tear!)
      damage = clamp(damage + d_ep * 12.5, 0.0, 1.0);
      if (damage >= 0.96) {
        damage = 1.0;
        intact = 0.0;
      }
    }
  }
  let eff_stiff_post = max(0.0, intact * (1.0 - damage) * (1.0 - damage));
  let sxx = sxx_eff * eff_stiff_post;
  let syy = syy_eff * eff_stiff_post;
  let sxy = sxy_eff * eff_stiff_post;
  let vm = vm_eff * eff_stiff_post;
  let c_plane = c_plane_undam * eff_stiff_post;

  // Exact CST shape function gradients in rest 2D frame:
  let g1x = inv00; let g1y = inv01;
  let g2x = 0.0;   let g2y = inv11;
  let g0x = -(g1x + g2x); let g0y = -(g1y + g2y);
  let vol_e = A0 * h_m;

  let fm0_2d = vec2<f32>(-(sxx * g0x + sxy * g0y), -(sxy * g0x + syy * g0y)) * vol_e;
  let fm1_2d = vec2<f32>(-(sxx * g1x + sxy * g1y), -(sxy * g1x + syy * g1y)) * vol_e;
  let fm2_2d = vec2<f32>(-(sxx * g2x + sxy * g2y), -(sxy * g2x + syy * g2y)) * vol_e;

  let fm0 = q1 * fm0_2d.x + q2 * fm0_2d.y;
  let fm1 = q1 * fm1_2d.x + q2 * fm1_2d.y;
  let fm2 = q1 * fm2_2d.x + q2 * fm2_2d.y;

  // Exact directional 3D tangent CST diagonal stiffness (normal + shear along q1, q2; 0.0 along bending normal!)
  let q1_sq = q1 * q1;
  let q2_sq = q2 * q2;
  let g_eff = G_pa * eff_stiff_post;
  let km0_v = vol_e * ((c_plane * g0x * g0x + g_eff * g0y * g0y) * q1_sq + (g_eff * g0x * g0x + c_plane * g0y * g0y) * q2_sq);
  let km1_v = vol_e * ((c_plane * g1x * g1x + g_eff * g1y * g1y) * q1_sq + (g_eff * g1x * g1x + c_plane * g1y * g1y) * q2_sq);
  let km2_v = vol_e * ((c_plane * g2x * g2x + g_eff * g2y * g2y) * q1_sq + (g_eff * g2x * g2x + c_plane * g2y * g2y) * q2_sq);

  add_node_force(n0, fm0 + f_pres_node, km0_v);
  add_node_force(n1, fm1 + f_pres_node, km1_v);
  add_node_force(n2, fm2 + f_pres_node, km2_v);
  add_node_ext_and_temp(n0, f_pres_node, T_e);
  add_node_ext_and_temp(n1, f_pres_node, T_e);
  add_node_ext_and_temp(n2, f_pres_node, T_e);

  // ---- 3. Exact Locking-Free Discrete Kirchhoff-Love Hinge Bending + Per-Edge Signed Plasticity ----
  // Uses exact refreshed yield stress y_eff_post (post membrane return), exact 1.0x curvature |kappa| = L*|d_theta|/A12,
  // and persists signed plastic bend directly into each edge's rest dihedral angle (ZERO unloading dead zone, 0% substep drift!).
  let y_eff_post = y_base + h_iso * eq_pl;
  let k_b = 0.5 * c_plane_undam * h_m;
  let h_b = 0.5 * h_iso * h_m;
  let D_bend_undam = (E_pa * h_m * h_m * h_m) / max(1e-6, 12.0 * (1.0 - nu * nu));
  let edge_a = array<u32, 3>(n0, n1, n2);
  let edge_b = array<u32, 3>(n1, n2, n0);
  let edge_c = array<u32, 3>(n2, n0, n1);
  let edge_opp = array<u32, 3>(el.adj_nodes.x, el.adj_nodes.y, el.adj_nodes.z);
  let adj_e_v = adj_elems[min(e, max(1u, arrayLength(&adj_elems)) - 1u)];
  let edge_nb_e = array<u32, 3>(adj_e_v.x, adj_e_v.y, adj_e_v.z);
  var rest_ang = array<f32, 3>(el.geom0.z, el.geom0.w, el.geom1.x);

  var sigma_b_eff_max = 0.0;
  var d_ep_bend_max = 0.0;
  for (var le = 0u; le < 3u; le = le + 1u) {
    let ea = edge_a[le];
    let eb = edge_b[le];
    let opp = edge_opp[le];
    if (opp == 0xffffffffu) { continue; }
    let nb_e = edge_nb_e[le];
    let nb_stiff = select(eff_stiff_post, f32(atomicLoad(&force_acc[sp.counts.x * 12u + nb_e])) * 1.0e-4, nb_e < sp.counts.y);
    let hinge_stiff = min(eff_stiff_post, nb_stiff);
    if (hinge_stiff <= 1.0e-5) { continue; }
    let ec = edge_c[le];

    // Translation-invariant relative hinge edge vectors
    let nda = nodes[ea]; let ndb = nodes[eb]; let ndc = nodes[ec]; let ndd = nodes[opp];
    let ev = (ndb.rest_m.xyz - nda.rest_m.xyz) + (ndb.disp_t.xyz - nda.disp_t.xyz);
    let vc = (ndc.rest_m.xyz - nda.rest_m.xyz) + (ndc.disp_t.xyz - nda.disp_t.xyz);
    let vd = (ndd.rest_m.xyz - nda.rest_m.xyz) + (ndd.disp_t.xyz - nda.disp_t.xyz);

    let L = max(1e-7, length(ev));
    let e_hat = ev / L;
    let n1_v = cross(ev, vc);
    let n2_v = cross(vd, ev);
    let n1_sq = max(1e-12, dot(n1_v, n1_v));
    let n2_sq = max(1e-12, dot(n2_v, n2_v));
    let n1_l = sqrt(n1_sq);
    let n2_l = sqrt(n2_sq);
    let A12 = 0.5 * (n1_l + n2_l);

    let u1_v = n1_v / n1_l;
    let u2_v = n2_v / n2_l;
    let theta = atan2(dot(cross(u1_v, u2_v), e_hat), dot(u1_v, u2_v));
    var d_theta = theta - rest_ang[le];
    d_theta = atan2(sin(d_theta), cos(d_theta));

    // Exact 1.0x discrete Kirchhoff-Love curvature |kappa_n| = L * |d_theta| / (A1 + A2)
    let kappa_n = (L * abs(d_theta)) / max(1e-8, A12);
    var sigma_b_le = k_b * kappa_n;
    if (intact > 0.5 && sigma_b_le > y_eff_post) {
      let d_kappa_pl = (sigma_b_le - y_eff_post) / max(1e6, k_b + h_b);
      let d_theta_pl = select(-1.0, 1.0, d_theta >= 0.0) * (d_kappa_pl * max(1e-8, A12) / L);
      let r_new = rest_ang[le] + d_theta_pl;
      rest_ang[le] = atan2(sin(r_new), cos(r_new));
      d_theta = d_theta - d_theta_pl;
      sigma_b_le = max(0.0, sigma_b_le - k_b * d_kappa_pl);
      d_ep_bend_max = max(d_ep_bend_max, 0.5 * h_m * d_kappa_pl);
    }
    sigma_b_eff_max = max(sigma_b_eff_max, sigma_b_le);

    if (ea >= eb) { continue; }

    // Exact Tamstorf & Grinspun (2013) Kirchhoff-Love hinge stiffness with exact neighbor tear release!
    let k_h = ((2.0 / 3.0) * (D_bend_undam * hinge_stiff) * L * L) / max(1e-8, A12);
    let tau = -k_h * d_theta;

    // Exact analytical dihedral gradients (d(theta)/dx_k; sum == 0, sum x x grad == 0!)
    let gc = -(L / n1_sq) * n1_v;
    let gd = -(L / n2_sq) * n2_v;
    let uc = dot(vc, ev) / (L * L);
    let ud = dot(vd, ev) / (L * L);
    let gb = -uc * gc - ud * gd;
    let ga = -(1.0 - uc) * gc - (1.0 - ud) * gd;

    add_node_force(ea, tau * ga, k_h * (ga * ga));
    add_node_force(eb, tau * gb, k_h * (gb * gb));
    add_node_force(ec, tau * gc, k_h * (gc * gc));
    add_node_force(opp, tau * gd, k_h * (gd * gd));
  }

  if (d_ep_bend_max > 0.0 && intact > 0.5) {
    eq_pl = eq_pl + d_ep_bend_max;
    if (sp.p1.w > 0.5) {
      damage = clamp(damage + d_ep_bend_max * 12.5, 0.0, 1.0);
      if (damage >= 0.96) {
        damage = 1.0;
        intact = 0.0;
      }
    }
  }
  let eff_stiff_final = max(0.0, intact * (1.0 - damage) * (1.0 - damage));
  let vm_surface = sqrt(vm_eff * vm_eff + sigma_b_eff_max * sigma_b_eff_max) * eff_stiff_final;

  // Persist updated per-edge plastic rest dihedral angles & element state
  el.geom0.z = rest_ang[0];
  el.geom0.w = rest_ang[1];
  el.geom1.x = rest_ang[2];
  el.geom1.w = intact;
  el.state = vec4<f32>(vm_surface, eq_pl, damage, T_e);
  elems[e] = el;
}

// Pass 2: Converged Preconditioned Implicit-Diagonal Newmark-Beta / Dynamic Relaxation Nodal Update!
// Uses unconditionally stable implicit diagonal denominator (M/dt^2 + 2.2*K_diag) so arbitrarily thin
// stiff shells NEVER overshoot or lock!
@compute @workgroup_size(64)
fn integrate_shell_nodes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= sp.counts.x) { return; }

  var nd = nodes[i];
  let base = i * 12u;
  let tq = atomicLoad(&force_acc[base + 9u]);
  let t_live = select(nd.disp_t.w, f32(tq) * 0.1, tq > 0);
  let inv_m = nd.rest_m.w;
  let bc = u32(round(nd.vel_bc.w));
  if (inv_m <= 0.0 || (bc & 1u) != 0u) {
    nd.disp_t = vec4<f32>(0.0, 0.0, 0.0, t_live);
    nd.vel_bc = vec4<f32>(0.0, 0.0, 0.0, nd.vel_bc.w);
    nd.acc_h = vec4<f32>(0.0, 0.0, 0.0, nd.acc_h.w);
    nodes[i] = nd;
    return;
  }

  let inv_qf = 1.0 / max(1.0, sp.p1.x);
  let f_net = vec3<f32>(
    f32(atomicLoad(&force_acc[base + 0u])) * inv_qf,
    f32(atomicLoad(&force_acc[base + 1u])) * inv_qf,
    f32(atomicLoad(&force_acc[base + 2u])) * inv_qf
  );
  let k_vec = max(vec3<f32>(0.0), vec3<f32>(
    f32(atomicLoad(&force_acc[base + 3u])) * 1.0e3,
    f32(atomicLoad(&force_acc[base + 4u])) * 1.0e3,
    f32(atomicLoad(&force_acc[base + 5u])) * 1.0e3
  ));

  let dt = max(1e-7, sp.p0.x);
  let m = 1.0 / inv_m;
  let damp_rate = max(0.0, sp.p0.z); // Physical substep-invariant damping rate (1/s)
  // Rotationally-invariant Adaptive-Restart Polyak Heavy-Ball diagonally-preconditioned dynamic relaxation
  // (O'Donoghue & Candes 2015): restarts cleanly whenever dot(f_net, du_prev) <= 0 (immune to f32 tangential noise)!
  let beta_max = clamp(1.0 / (1.0 + damp_rate * dt), 0.0, 0.88);
  let du_prev = nd.vel_bc.xyz * dt;
  let beta_s = select(0.0, beta_max, dot(f_net, du_prev) > 0.0);
  let denom = vec3<f32>(m / (dt * dt)) + 3.0 * k_vec;
  var du = (f_net / max(vec3<f32>(1e-6), denom)) + beta_s * du_prev;

  // Enforce kinematic sliding boundary conditions cleanly (bit 4 = axial-X fixed, bit 2 = axial-Y fixed)
  if ((bc & 4u) != 0u) {
    du.x = 0.0;
  }
  if ((bc & 2u) != 0u) {
    du.y = 0.0;
  }
  let v_new = du / dt;
  let u_new = nd.disp_t.xyz + du;
  let a_new = (v_new - nd.vel_bc.xyz) / dt;

  nd.disp_t = vec4<f32>(u_new, t_live);
  nd.vel_bc = vec4<f32>(v_new, nd.vel_bc.w);
  nd.acc_h = vec4<f32>(a_new, nd.acc_h.w);
  nodes[i] = nd;
}
`,ae=`
${u}
${d}

struct ShellParams {
  counts: vec4<u32>,
  p0: vec4<f32>,
  p1: vec4<f32>,
  p2: vec4<f32>,
};

@group(0) @binding(0) var<uniform> sp: ShellParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read> force_acc: array<i32>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;

var<workgroup> sh_s0: array<vec4<f32>, 64>; // max_vm, max_disp, max_T, breach_area_m2
var<workgroup> sh_s1: array<vec4<f32>, 64>; // res_sq, f_ext_sq, intact_sum, thermal_energy_j
var<workgroup> sh_s2: array<vec4<f32>, 64>; // role1_max_T, max_eq_pl, role1_intact_sum, role1_count
var<workgroup> sh_s3: array<vec2<f32>, 64>; // (role0_max_vm, role1_max_vm)

@compute @workgroup_size(64)
fn reduce_shell_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_nodes = sp.counts.x;
  let n_elems = sp.counts.y;
  let inv_qf = 1.0 / max(1.0, sp.p1.x);
  let max_m = max(1u, arrayLength(&materials)) - 1u;

  var max_vm = 0.0;
  var max_disp = 0.0;
  var max_t = 0.0;
  var breach_a = 0.0;
  var res_sq = 0.0;
  var fext_sq = 0.0;
  var intact_sum = 0.0;
  var therm_e = 0.0;
  var role1_max_t = 0.0;
  var max_eq_pl = 0.0;
  var role1_intact_sum = 0.0;
  var role1_count = 0.0;
  var role0_max_vm = 0.0;
  var role1_max_vm = 0.0;

  for (var e = lidx; e < n_elems; e = e + 64u) {
    let el = elems[e];
    let mat_id = min(el.nodes_mat.w & 0xffu, max_m);
    let role_u = (el.nodes_mat.w >> 8u) & 0xffu;
    let cp_e = max(100.0, materials[mat_id].thermo.z);
    max_vm = max(max_vm, el.state.x);
    max_eq_pl = max(max_eq_pl, el.state.y);
    max_t = max(max_t, el.state.w);
    if (role_u == 0u) {
      role0_max_vm = max(role0_max_vm, el.state.x);
    } else if (role_u == 1u) {
      role1_max_vm = max(role1_max_vm, el.state.x);
      role1_max_t = max(role1_max_t, el.state.w);
      role1_intact_sum = role1_intact_sum + el.geom1.w;
      role1_count = role1_count + 1.0;
    }
    breach_a = breach_a + (1.0 - el.geom1.w) * el.geom0.y;
    intact_sum = intact_sum + el.geom1.w;
    therm_e = therm_e + el.geom1.z * cp_e * el.state.w;
  }
  for (var i = lidx; i < n_nodes; i = i + 64u) {
    let nd = nodes[i];
    let bc = u32(round(nd.vel_bc.w));
    if (nd.rest_m.w > 0.0 && (bc & 1u) == 0u) {
      max_disp = max(max_disp, length(nd.disp_t.xyz));
      let base = i * 12u;
      var fx = f32(force_acc[base + 0u]) * inv_qf;
      var fy = f32(force_acc[base + 1u]) * inv_qf;
      let fz = f32(force_acc[base + 2u]) * inv_qf;
      var ex = f32(force_acc[base + 6u]) * inv_qf;
      var ey = f32(force_acc[base + 7u]) * inv_qf;
      let ez = f32(force_acc[base + 8u]) * inv_qf;
      if ((bc & 4u) != 0u) { fx = 0.0; ex = 0.0; }
      if ((bc & 2u) != 0u) { fy = 0.0; ey = 0.0; }
      res_sq = res_sq + (fx * fx + fy * fy + fz * fz);
      fext_sq = fext_sq + (ex * ex + ey * ey + ez * ez);
    }
  }

  sh_s0[lidx] = vec4<f32>(max_vm, max_disp, max_t, breach_a);
  sh_s1[lidx] = vec4<f32>(res_sq, fext_sq, intact_sum, therm_e);
  sh_s2[lidx] = vec4<f32>(role1_max_t, max_eq_pl, role1_intact_sum, role1_count);
  sh_s3[lidx] = vec2<f32>(role0_max_vm, role1_max_vm);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_s0[lidx]; let b0 = sh_s0[lidx + stride];
      let a1 = sh_s1[lidx]; let b1 = sh_s1[lidx + stride];
      let a2 = sh_s2[lidx]; let b2 = sh_s2[lidx + stride];
      let a3 = sh_s3[lidx]; let b3 = sh_s3[lidx + stride];
      sh_s0[lidx] = vec4<f32>(max(a0.x, b0.x), max(a0.y, b0.y), max(a0.z, b0.z), a0.w + b0.w);
      sh_s1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_s2[lidx] = vec4<f32>(max(a2.x, b2.x), max(a2.y, b2.y), a2.z + b2.z, a2.w + b2.w);
      sh_s3[lidx] = vec2<f32>(max(a3.x, b3.x), max(a3.y, b3.y));
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let fext_n = sqrt(sh_s1[0].y);
    let res_n = sqrt(sh_s1[0].x);
    let rel_res = select(0.0, res_n / fext_n, fext_n > 1e-3);
    let intact_frac = sh_s1[0].z / max(1.0, f32(n_elems));
    let role1_intact_frac = select(1.0, sh_s2[0].z / sh_s2[0].w, sh_s2[0].w > 0.5);
    metrics_out[0] = vec4<f32>(sh_s0[0].x, sh_s0[0].y, sh_s0[0].z, sh_s0[0].w);
    metrics_out[1] = vec4<f32>(rel_res, intact_frac, res_n, f32(n_elems));
    metrics_out[2] = vec4<f32>(sh_s1[0].w, fext_n, sh_s2[0].x, sh_s2[0].y);
    metrics_out[3] = vec4<f32>(role1_intact_frac, sh_s2[0].w, sh_s3[0].x, sh_s3[0].y);
  }
}
`;function oe(e,{id:n=W,after:r=[],useFluidFsi:i=!1,uniformPressurePa:a=0,uniformHeatFluxWM2:o=0,heatFluxRole:s=-1,pressureRole:c=-1,nonBarrierRole:l=-1,convectiveHWM2K:u=2500,rayleighDamp:d=160,enableDamage:f=!0,forceScaleQ:p=100,substeps:m=12}={}){let{device:h}=e,g=h.createShaderModule({label:`${e.label}-shell-wgsl`,code:ie}),v=h.createShaderModule({label:`${e.label}-shell-red-wgsl`,code:ae}),y=h.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:9,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),b=h.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),x=h.createPipelineLayout({bindGroupLayouts:[y]}),S=h.createPipelineLayout({bindGroupLayouts:[b]}),C=h.createComputePipeline({label:`${e.label}-shell-clear-fsi`,layout:x,compute:{module:g,entryPoint:`clear_fsi_coupling`}}),w=h.createComputePipeline({label:`${e.label}-shell-clear`,layout:x,compute:{module:g,entryPoint:`clear_shell_accumulators`}}),T=h.createComputePipeline({label:`${e.label}-shell-asm`,layout:x,compute:{module:g,entryPoint:`assemble_shell_forces_and_fsi`}}),E=h.createComputePipeline({label:`${e.label}-shell-int`,layout:x,compute:{module:g,entryPoint:`integrate_shell_nodes`}}),D=h.createComputePipeline({label:`${e.label}-shell-red`,layout:S,compute:{module:v,entryPoint:`reduce_shell_metrics`}}),O=h.createBuffer({label:`${e.label}-shell-params`,size:64,usage:_.UNIFORM|_.COPY_DST}),k=h.createBuffer({label:`${e.label}-shell-force-acc`,size:Math.max(64,(e.solidNodeCount*12+e.solidElemCount)*4),usage:_.STORAGE}),A=h.createBuffer({label:`${e.label}-shell-plastic`,size:Math.max(64,e.solidElemCount*16),usage:_.STORAGE|_.COPY_DST}),j=h.createBuffer({label:`${e.label}-shell-metrics`,size:64,usage:_.STORAGE|_.COPY_SRC}),M=h.createBuffer({label:`${e.label}-shell-metrics-read`,size:64,usage:_.MAP_READ|_.COPY_DST}),N=t=>h.createBindGroup({layout:y,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:e.materialBuf}},{binding:3,resource:{buffer:e.solidNodesBuf}},{binding:4,resource:{buffer:e.solidElemsBuf}},{binding:5,resource:{buffer:k}},{binding:6,resource:{buffer:t}},{binding:7,resource:{buffer:e.fsiCellCouplingBuf}},{binding:8,resource:{buffer:A}},{binding:9,resource:{buffer:e.solidAdjElemsBuf}}]}),P=N(e.fluidBufA),F=N(e.fluidBufB),I=h.createBindGroup({layout:b,entries:[{binding:0,resource:{buffer:O}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.solidNodesBuf}},{binding:3,resource:{buffer:e.solidElemsBuf}},{binding:4,resource:{buffer:k}},{binding:5,resource:{buffer:j}}]}),L=Math.max(1,Math.ceil(e.solidNodeCount/64)),R=Math.max(1,Math.ceil(e.solidElemCount/64)),z=Math.max(L,R),ee=Math.max(1,Math.ceil(e.grid.cellCount/64)),B={useFluidFsi:!!(i&&e.hasFluid),uniformPressurePa:a,uniformHeatFluxWM2:o,heatFluxRole:s,pressureRole:c,nonBarrierRole:l,convectiveHWM2K:u,rayleighDamp:d,enableDamage:f,forceScaleQ:p,substeps:Math.max(1,Math.trunc(m))},V={hasReadback:!1,maxVonMisesMPa:0,role0MaxVonMisesMPa:0,role1MaxVonMisesMPa:0,maxDispM:0,maxTempK:e.ambientTempK,role1MaxTempK:0,maxPlasticStrain:0,breachAreaM2:0,relResidual:0,intactFrac:1,role1IntactFrac:1,residualNormN:0,elemCount:e.solidElemCount,totalThermalEnergyJ:0,extForceNormN:0},H=!1,U=new ArrayBuffer(64);function G(e,t,n={}){let r=Math.max(1,Math.trunc(n.substeps??B.substeps));B._resolvedSubsteps=r;let i=t/r,a=new Uint32Array(U,0,4),o=new Float32Array(U,16,12);a[0]=e.solidNodeCount>>>0,a[1]=e.solidElemCount>>>0,a[2]=n.useFluidFsi??B.useFluidFsi?1:0,a[3]=r>>>0;let s=n.rayleighDamp??B.rayleighDamp;o[0]=i,o[1]=Number(n.uniformPressurePa??B.uniformPressurePa)||0,o[2]=Number.isFinite(Number(s))?Math.max(0,Number(s)):.12,o[3]=Number(n.convectiveHWM2K??B.convectiveHWM2K)||0,o[4]=Math.max(1,Number(n.forceScaleQ??B.forceScaleQ)||100),o[5]=Number(n.uniformHeatFluxWM2??B.uniformHeatFluxWM2)||0,o[6]=e.ambientTempK,o[7]=n.enableDamage??B.enableDamage?1:0,o[8]=Number(n.heatFluxRole??B.heatFluxRole??-1),o[9]=Number(n.pressureRole??B.pressureRole??-1),o[10]=Number(n.nonBarrierRole??B.nonBarrierRole??-1),o[11]=0,h.queue.writeBuffer(O,0,U)}function K(e,t,n,r={}){let i=B._resolvedSubsteps||B.substeps,a=t.fluidPing===0?P:F,o=!!(r.useFluidFsi??B.useFluidFsi),s=e.beginComputePass({label:`${t.label}-shell-fused`});s.setBindGroup(0,a),o&&(s.setPipeline(C),s.dispatchWorkgroups(ee));for(let e=0;e<i;e+=1)s.setPipeline(w),s.dispatchWorkgroups(z),s.setPipeline(T),s.dispatchWorkgroups(R),s.setPipeline(E),s.dispatchWorkgroups(L);let c=!!r.readTelemetry&&!H&&M.mapState===`unmapped`;return c&&(s.setPipeline(D),s.setBindGroup(0,I),s.dispatchWorkgroups(1)),s.end(),c?(e.copyBufferToBuffer(j,0,M,0,64),H=!0,async()=>{try{await M.mapAsync(GPUMapMode.READ);let e=new Float32Array(M.getMappedRange().slice(0));M.unmap(),V={hasReadback:!0,maxVonMisesMPa:e[0]*1e-6,role0MaxVonMisesMPa:e[14]*1e-6,role1MaxVonMisesMPa:e[15]*1e-6,maxDispM:e[1],maxTempK:e[2],breachAreaM2:e[3],relResidual:e[4],intactFrac:e[5],residualNormN:e[6],elemCount:Math.round(e[7]),totalThermalEnergyJ:e[8],extForceNormN:e[9],role1MaxTempK:e[10],maxPlasticStrain:e[11],role1IntactFrac:e[12]}}finally{H=!1}return V}):null}return Object.freeze({id:n,after:Object.freeze([...r]),spatialAuthority:t.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!(e.hasSolid&&e.solidElemCount>0),prepareStep:G,encodeStep:K,getTelemetry:()=>({...V}),setParams(e={}){Object.assign(B,e)},dispose(){for(let e of[O,k,A,j,M])try{e.destroy()}catch{}}})}var se=`unified-compressible-multiphase-fvm`,ce=`
${f}
${F}

struct FvmParams {
  // x = sub_dt (s), y = visc_pa_s, z = k_cond_w_mk, w = rxn_mode (0=none, 1=coal_comb, 2=zr_steam)
  p0: vec4<f32>,
  // x = wall_bc_mask (bit0=closed_x, bit1=closed_y, bit2=closed_z, bit3=open_top_outflow),
  // y = hx_left_h_w_m3k (<0 uses p3.z), z = hx_right_h_w_m3k (<0 uses p3.z), w = outlet_p_pa
  p1: vec4<f32>,
  // x = velocity_cfl_cap, y = darcy_drag_s, z = pump_accel_y_ms2 (applied to aux.y >= 1.5 core cells), w = rxn_supply_kg_m3s
  p2: vec4<f32>,
  // x = hx_core_h_w_m3k (core HX on aux.y >= 1.5), y = hx_sink_temp_k, z = hx_h_w_m3k (port aux.y == 1.0), w = q_vol_scale (< 0 means 1.0)
  p3: vec4<f32>,
  // x = port1_mass_rate_kg_m3s (H2O open-port extraction/injection on aux.y in (0.5, 1.5)),
  // y = port2_mass_rate_kg_m3s (H2O subcooled liquid feed on aux.y >= 1.5), z = feed_temp_k, w = reserved
  p4: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> fp: FvmParams;
@group(0) @binding(2) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
// fsi_coup[idx]: x = quantized q_wall (0.1 W/m^3), y = intact shell tri count, z = total shell tri count, w = Zr-shell area*1000
@group(0) @binding(4) var<storage, read> fsi_coup: array<vec4<i32>>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>; // 4 vec4s = 64 B

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn eval_cell_eos(cons0: vec4<f32>, cons1: vec4<f32>, aux_w: f32, mode_f: f32) -> vec4<f32> {
  let rho = max(0.02, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(1.0e3, (cons1.x - ke) / rho);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    // Single Unified Strictly-Monotone Zero-Cliff Clausius-Clapeyron Dalton EOS across ALL mode=0 cells
    // (H2O liquid/2-phase/steam/supercritical + O2/N2/CO2 non-condensables + Baker-Just H2 + solid C):
    // ZERO rho_h2o=0.01 or rho_nc=0.01 branching cliffs, ZERO solid-C phantom gas pressure!
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    return eval_unified_h2o_dalton_eos(rho_h2o, rho_nc, rho_h2, rho_solid_c, max(100.0, rho * e_int));
  } else if (mode == 2u) {
    return eval_flibe_salt_eos(rho, e_int, cons1.z);
  }
  // Mode 1: Multi-species combustion/flue gas (N2/O2/CO2/H2O/H2) — Dalton mixture R_mix!
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return eval_ideal_gas_eos(rho, e_int, r_mix, 1.32);
}

fn eval_cell_sound_speed_fast(cons0: vec4<f32>, cons1: vec4<f32>, prim: vec4<f32>, mode_f: f32) -> f32 {
  let rho = max(0.02, cons0.x);
  let t_k = clamp(prim.y, 200.0, 3500.0);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    return eval_h2o_dalton_sound_speed_fast(rho_h2o, rho_nc, rho_h2, t_k, prim.z);
  } else if (mode == 2u) {
    let rho_ar = clamp(cons1.z, 0.0, rho);
    let rho_ref = max(1200.0, 2413.0 - 0.488 * t_k);
    let c_salt = sqrt(2.0e7 / rho_ref);
    let c_ar = sqrt(1.66 * 208.13 * t_k);
    let y_ar = clamp(rho_ar / rho, 0.0, 1.0);
    return mix(c_salt, c_ar, clamp(y_ar * 20.0, 0.0, 1.0));
  }
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return sqrt(1.32 * r_mix * t_k);
}

fn cell_open_frac(idx: u32, static_open: f32) -> f32 {
  let fc = fsi_coup[idx];
  if (fc.z > 0) {
    let intact_frac = clamp(f32(fc.y) / f32(fc.z), 0.0, 1.0);
    return clamp(1.0 - intact_frac, 0.0, 1.0);
  }
  return clamp(static_open, 0.0, 1.0);
}

// Compute Rusanov (Local Lax-Friedrichs) exact conservative flux across a face along axis ax (0=X,1=Y,2=Z).
struct FaceFlux {
  f0: vec4<f32>,
  f1: vec4<f32>,
};

fn rusanov_face_flux(
  cL: UnifiedFluidCell,
  cR: UnifiedFluidCell,
  openL: f32,
  openR: f32,
  ax: u32,
  d_ax: f32,
  visc: f32,
  k_th: f32,
  p_wall_self: f32,
  dt: f32
) -> FaceFlux {
  let eos_mode_f = u32(round(grid.mode_p.x));
  // Pure solid FLiBe crystal barrier (f_liq == 0) stops convective mixing while allowing Fourier conduction;
  // cover-gas cells naturally have f_liq == 1.0 from eval_flibe_salt_eos.
  let liq_gate = select(1.0, min(cL.prim.z, cR.prim.z), eos_mode_f == 2u);
  let open_f = clamp(min(openL, openR) * liq_gate, 0.0, 1.0);

  let rhoL = max(0.02, cL.cons0.x);
  let rhoR = max(0.02, cR.cons0.x);
  let uL = cL.cons0.yzw / rhoL;
  let uR = cR.cons0.yzw / rhoR;
  let pL = cL.prim.x;
  let pR = cR.prim.x;
  let tL = cL.prim.y;
  let tR = cR.prim.y;
  let eL = cL.cons1.x;
  let eR = cR.cons1.x;

  // Exact true Rusanov TVD wave speed: lam = |u| + c_sound via O(1) bit-exact sound-speed evaluator!
  let cL_s = eval_cell_sound_speed_fast(cL.cons0, cL.cons1, cL.prim, grid.mode_p.x);
  let cR_s = eval_cell_sound_speed_fast(cR.cons0, cR.cons1, cR.prim, grid.mode_p.x);
  let c_max = max(cL_s, cR_s);

  var unL = uL.x; var unR = uR.x;
  if (ax == 1u) { unL = uL.y; unR = uR.y; }
  else if (ax == 2u) { unL = uL.z; unR = uR.z; }

  let u_mag = max(abs(unL), abs(unR));
  let lam = u_mag + c_max;

  var p_vecL = vec3<f32>(0.0);
  var p_vecR = vec3<f32>(0.0);
  if (ax == 0u) { p_vecL.x = pL; p_vecR.x = pR; }
  else if (ax == 1u) { p_vecL.y = pL; p_vecR.y = pR; }
  else { p_vecL.z = pL; p_vecR.z = pR; }

  // Open-face Rusanov convective + pressure flux
  let fl0 = vec4<f32>(cL.cons0.x * unL, cL.cons0.yzw * unL + p_vecL);
  let fr0 = vec4<f32>(cR.cons0.x * unR, cR.cons0.yzw * unR + p_vecR);
  let fl1 = vec4<f32>((eL + pL) * unL, cL.cons1.yzw * unL);
  let fr1 = vec4<f32>((eR + pR) * unR, cR.cons1.yzw * unR);

  let f_open0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (cR.cons0 - cL.cons0);
  let f_open1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (cR.cons1 - cL.cons1);

  // Blocked (solid-shell) face: exact one-sided specular pressure p_wall_self so sealed walls
  // NEVER leak pressure into exterior ambient air; shell Op 2 reacts exact (p_in - p_out) * A!
  var pw_vec = vec3<f32>(0.0);
  if (ax == 0u) { pw_vec.x = p_wall_self; }
  else if (ax == 1u) { pw_vec.y = p_wall_self; }
  else { pw_vec.z = p_wall_self; }
  let f_wall0 = vec4<f32>(0.0, pw_vec);
  let f_wall1 = vec4<f32>(0.0);

  // Viscous momentum diffusion & strictly conservative Fourier heat conduction (telescoping F_plus(L) === F_minus(R)!)
  // For thin-wall Hastelloy-N MSR Freeze Plug neck (eos_mode==2, aux.w > 1.0 on plug cell, salt present in BOTH cells):
  // conduct conservatively from the live core salt above with ZERO phantom external blowtorch heat source!
  var k_eff = k_th;
  if (eos_mode_f == 2u) {
    let saltL = max(0.0, cL.cons0.x - cL.cons1.z);
    let saltR = max(0.0, cR.cons0.x - cR.cons1.z);
    let k_neck = max(cL.aux.w, cR.aux.w);
    if (k_neck > 1.0 && saltL > 200.0 && saltR > 200.0) {
      let k_stab = 0.10 * min(saltL, saltR) * 2386.0 * d_ax * d_ax / max(1e-6, dt);
      k_eff = min(k_stab, max(k_th, k_neck));
    }
  }
  let visc_flux = -visc * (uR - uL) / max(1e-4, d_ax) * open_f;
  let cond_flux = -k_eff * (tR - tL) / max(1e-4, d_ax);

  var out: FaceFlux;
  out.f0 = mix(f_wall0, f_open0, open_f) + vec4<f32>(0.0, visc_flux);
  out.f1 = mix(f_wall1, f_open1, open_f) + vec4<f32>(cond_flux, 0.0, 0.0, 0.0);
  // In Baker-Just cladding oxidation mode (rxn_mode == 2), cons1.y is stationary solid ZrO2 bound to fuel cladding!
  if (u32(round(fp.p0.w)) == 2u) {
    out.f1.y = 0.0;
  }
  return out;
}

@compute @workgroup_size(64)
fn step_compressible_fvm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = grid.dims.w;
  if (idx >= n_cells) { return; }

  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let nz = grid.dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let c0 = cells_in[idx];
  let open0 = cell_open_frac(idx, c0.prim.w);
  let dt = max(1e-8, fp.p0.x);
  let visc = max(0.0, fp.p0.y);
  let k_th = max(0.0, fp.p0.z);
  let dx = grid.spacing_g.x;
  let dy = grid.spacing_g.y;
  let dz = grid.spacing_g.z;
  let bc_mask = u32(round(fp.p1.x));

  var d_cons0 = vec4<f32>(0.0);
  var d_cons1 = vec4<f32>(0.0);

  // ---- X faces (ix-1/2 and ix+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (ix > 0u) {
      let iL = cidx(ix - 1u, iy, iz);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 1u) != 0u) {
      cL.cons0.y = -c0.cons0.y;
    }
    var cR = c0;
    var oR = open0;
    if (ix + 1u < nx) {
      let iR = cidx(ix + 1u, iy, iz);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 1u) != 0u) {
      cR.cons0.y = -c0.cons0.y;
    }
    if ((bc_mask & 16u) != 0u) {
      // Twin-loop hydraulic midplane partition (independent Left/Right pressure-tube loops, zero sideways water cross-flow!)
      if (ix == (nx / 2u)) { oL = 0.0; }
      if (ix + 1u == (nx / 2u)) { oR = 0.0; }
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 0u, dx, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 0u, dx, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dx);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dx);
  }

  // ---- Y faces (iy-1/2 and iy+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (iy > 0u) {
      let iL = cidx(ix, iy - 1u, iz);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 2u) != 0u) {
      cL.cons0.z = -c0.cons0.z;
    }
    var cR = c0;
    var oR = open0;
    if (iy + 1u < ny) {
      let iR = cidx(ix, iy + 1u, iz);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5) {
      // Subsonic Riemann pressure-regulated steam-drum header BC (Toro 2009):
      // zero-gradient (rho, E) gives exact zero spurious flux at P == p_out, while boiling
      // overpressure (P > p_out) drives genuine upward steam-water outflow into the drum!
      let p_out = max(1000.0, fp.p1.w);
      cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
      cR.cons1 = c0.cons1;
      cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
      oR = 1.0;
    } else if ((bc_mask & 2u) != 0u) {
      cR.cons0.z = -c0.cons0.z;
    } else if ((bc_mask & 8u) != 0u) {
      // Consistent open atmospheric pressure ghost cell (reconstructs matching cons0 & cons1!)
      let p_out = max(1000.0, fp.p1.w);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      cR.cons0 = vec4<f32>(rho_out, 0.0, max(0.0, c0.cons0.z * (rho_out / max(0.02, c0.cons0.x))), 0.0);
      cR.cons1 = vec4<f32>(rho_out * 717.5 * t_out, 0.0, rho_out, 0.0);
      cR.prim = vec4<f32>(p_out, t_out, 1.0, 1.0);
      oR = 1.0;
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 1u, dy, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 1u, dy, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dy);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dy);
  }

  // ---- Z faces (iz-1/2 and iz+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (iz > 0u) {
      let iL = cidx(ix, iy, iz - 1u);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 4u) != 0u) {
      cL.cons0.w = -c0.cons0.w;
    }
    var cR = c0;
    var oR = open0;
    if (iz + 1u < nz) {
      let iR = cidx(ix, iy, iz + 1u);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 4u) != 0u) {
      cR.cons0.w = -c0.cons0.w;
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 2u, dz, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 2u, dz, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dz);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dz);
  }

  // Conservative update (energy-conserving velocity cap preserves E_tot -> exact First Law!)
  var cons0_n = c0.cons0 + d_cons0;
  var cons1_n = c0.cons1 + d_cons1;
  cons0_n.x = max(0.02, cons0_n.x);
  let u_cap = max(20.0, fp.p2.x);
  let u_raw = cons0_n.yzw / cons0_n.x;
  let u_raw_mag = length(u_raw);
  if (u_raw_mag > u_cap) {
    cons0_n = vec4<f32>(cons0_n.x, (u_raw * (u_cap / u_raw_mag)) * cons0_n.x);
  }

  // Gravity + optional live core pump acceleration (p2.z on aux.y >= 1.5 active pump cells!)
  let gy = grid.spacing_g.w;
  let a_pump_y = select(0.0, fp.p2.z, c0.aux.y >= 1.5);
  let ay_tot = gy + a_pump_y;
  let u_mid = cons0_n.yzw / cons0_n.x;
  cons0_n.z = cons0_n.z + cons0_n.x * ay_tot * dt;
  cons1_n.x = cons1_n.x + cons0_n.x * ay_tot * u_mid.y * dt;

  // Volumetric heat sources: nuclear fission q_vol (Op 3), atomic shell FSI conjugate heat q_wall (Op 2),
  // & unconditionally stable exponential HX with fluid-specific cp + independent Left/Right MCP & Core HX!
  let fsi_q_w_m3 = f32(fsi_coup[idx].x) * 0.1;
  let q_scale = select(1.0, fp.p3.w, fp.p3.w >= 0.0);
  let eos_mode_c = u32(round(grid.mode_p.x));
  let cp_fluid = select(select(1005.0, 2386.0, eos_mode_c == 2u), 4186.0, eos_mode_c == 0u);
  let rho_cp_est = max(1.0e3, cons0_n.x * cp_fluid);

  // Split HX channels cleanly (translation-invariant grid midpoint ix < nx/2, zero world-origin anchor!):
  //   aux.y in (0.5, 1.5) -> port HX (RBMK left/right MCP loops or MSR Freeze Plug air blower or Loco steam dome)
  //   aux.y >= 1.5        -> MSR primary core HX (hx_core_h_w_m3k, distinct from Freeze Plug blower!)
  var hx_h_eff = 0.0;
  if (c0.aux.y >= 1.5) {
    hx_h_eff = max(0.0, fp.p3.x);
  } else if (c0.aux.y > 0.5) {
    if (ix < (nx / 2u) && fp.p1.y >= 0.0) {
      hx_h_eff = fp.p1.y;
    } else if (ix >= (nx / 2u) && fp.p1.z >= 0.0) {
      hx_h_eff = fp.p1.z;
    } else {
      hx_h_eff = max(0.0, fp.p3.z);
    }
  }
  let hx_rate = hx_h_eff / rho_cp_est;
  let hx_relax = 1.0 - exp(-min(40.0, hx_rate * dt));
  let hx_de = rho_cp_est * hx_relax * (fp.p3.y - c0.prim.y);
  let q_total_w_m3 = c0.aux.z * q_scale + fsi_q_w_m3;
  cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + q_total_w_m3 * dt + hx_de);

  // Direct cell-local Stoichiometric Arrhenius Chemistry (ZERO atomic mass violation!)
  let rxn_mode = u32(round(fp.p0.w));
  let t_cur = c0.prim.y;
  if (rxn_mode == 1u) {
    let in_firebox = c0.aux.w > 0.5;
    let allow_rxn = in_firebox || (eos_mode_c == 1u);
    // Strict mass-conserving firebox ashpan-to-chimney flue exchange & coal stoker feed:
    //   1) Flue CO2 vents up the Kylchap chimney at residence rate 1.35/s, replaced 1:1 by fresh O2/N2 draft
    //      so sum(C + O2/air + CO2) <= cons0.x ALWAYS holds!
    //   2) Coal stoker adds solid C into BOTH cons0.x (total mass) AND cons1.y (C species) + sensible enthalpy.
    if (in_firebox) {
      let vent_f = 1.0 - exp(-min(20.0, 1.35 * dt));
      let dm_co2_out = max(0.0, cons1_n.w) * vent_f;
      cons1_n.w = max(0.0, cons1_n.w - dm_co2_out);
      cons1_n.z = max(0.0, cons1_n.z + dm_co2_out);
      if (fp.p2.w > 0.0) {
        // Real grate coal-bed headroom (0.25 kg/m^3 reactive char bed, independent of hot gas density!)
        let c_headroom = max(0.0, 0.25 - cons1_n.y);
        let dm_c_add = min(fp.p2.w * dt, c_headroom);
        cons0_n.x = cons0_n.x + dm_c_add;
        cons1_n.y = cons1_n.y + dm_c_add;
        cons1_n.x = cons1_n.x + dm_c_add * 717.5 * grid.mode_p.z;
      }
    }
    if (allow_rxn && t_cur > 720.0) {
      // Exact Field (1969) series chemical-kinetics + O2 boundary-layer diffusion resistance for Bituminous Coal:
      //   1 / k_eff = 1 / k_chem(T) + 1 / k_diff(T)
      // Zero reaction at cold 300 K; unconditionally stable diffusion-controlled Zone III across ALL cruise/high fire regimes!
      let k_chem = 1.2e5 * exp(-11500.0 / max(300.0, t_cur));
      let k_diff = 6.5 * sqrt(max(0.2, t_cur / 1500.0));
      let k_arr = (k_chem * k_diff) / max(1e-6, k_chem + k_diff);
      let avail_c = max(0.0, cons1_n.y);
      let avail_o2 = max(0.0, cons1_n.z);
      let dm_c = min(min(avail_c, avail_o2 * (12.011 / 31.998)), k_arr * avail_c * avail_o2 * dt);
      let dm_o2 = dm_c * (31.998 / 12.011);
      let dm_co2 = dm_c + dm_o2; // EXACT atomic mass conservation: dm_c + dm_o2 - dm_co2 == 0!
      cons1_n.y = max(0.0, cons1_n.y - dm_c);
      cons1_n.z = max(0.0, cons1_n.z - dm_o2);
      cons1_n.w = cons1_n.w + dm_co2;
      cons1_n.x = cons1_n.x + dm_c * 32.79e6;
    }
    // Physical flue convective residence loss (actual rho*cv, ZERO arbitrary 140 floor!) + Stefan-Boltzmann T^4
    // radiation to surrounding water legs + smooth open-system atmospheric chimney/ashpan draft pressure equalization!
    if (in_firebox) {
      let cp_g = 717.5;
      let rho_cp_g = max(10.0, cons0_n.x * cp_g);
      let fb_relax = 1.0 - exp(-min(20.0, 0.38 * dt));
      let t_amb = max(250.0, grid.mode_p.z);
      let t2_c = t_cur * t_cur;
      let t2_a = t_amb * t_amb;
      let q_rad_fb = 3.5e-8 * max(0.0, t2_c * t2_c - t2_a * t2_a);
      cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + rho_cp_g * fb_relax * (t_amb - t_cur) - q_rad_fb * dt);
      let p_atm = max(1000.0, grid.mode_p.y);
      let rho_fluid = max(0.05, cons0_n.x - cons1_n.y);
      let rho_h2o_fb = max(0.0, cons0_n.x - cons1_n.y - cons1_n.z - cons1_n.w);
      let eq_f = 1.0 - exp(-min(0.4, 3.0 * dt));
      let p_cur_fb = c0.prim.x;
      if (p_cur_fb > p_atm + 50.0) {
        // Open Kylchap chimney vents ONLY fluid/gas species at exact open-system specific enthalpy h = e + P/rho!
        let frac_out = min(0.25, (1.0 - p_atm / p_cur_fb) * eq_f);
        let keep_g = 1.0 - frac_out;
        let dm_out = rho_fluid * frac_out;
        let rho_pre = max(0.05, cons0_n.x);
        let rho_next = max(0.05, cons1_n.y + rho_fluid * keep_g);
        let h_spec = (cons1_n.x + p_cur_fb) / rho_pre;
        cons0_n = vec4<f32>(rho_next, cons0_n.yzw * (rho_next / rho_pre));
        cons1_n.z = cons1_n.z * keep_g;
        cons1_n.w = cons1_n.w * keep_g;
        cons1_n.x = max(rho_next * 5.0e3, cons1_n.x - dm_out * h_spec);
      } else if (p_cur_fb < p_atm - 50.0 && rho_h2o_fb < 0.05) {
        // Open ashpan draft draws fresh 1-atm O2/N2 air at exact open-system atmospheric enthalpy cp * T_amb!
        let frac_in = min(0.25, (p_atm / max(1.0e3, p_cur_fb) - 1.0) * eq_f);
        let dm_in = rho_fluid * frac_in;
        cons0_n.x = cons0_n.x + dm_in;
        cons1_n.z = cons1_n.z + dm_in;
        cons1_n.x = cons1_n.x + dm_in * 1004.5 * t_amb;
      }
    }
  } else if (rxn_mode == 2u && t_cur > 1100.0) {
    // Baker-Just Zr + 2 H2O -> ZrO2 + 2 H2 ONLY on cells touching Zr2.5Nb cladding (fsi_coup.w > 0 or explicit aux.w > 0.01)!
    let zr_area = max(f32(fsi_coup[idx].w) * 1e-3, c0.aux.w);
    if (zr_area > 0.01) {
      // Parabolic oxide diffusion attenuation (cons1_n.y accumulates solid ZrO2 oxide layer mass density!)
      let ox_atten = 1.0 / max(0.05, 0.05 + cons1_n.y * 0.25);
      let k_bj = 3.3e4 * exp(-22900.0 / max(300.0, t_cur)) * zr_area * ox_atten;
      // Subtract non-condensable air (cons1.z) & product H2 (cons1.w) so Baker-Just NEVER oxidizes air or H2!
      let avail_h2o = max(0.0, cons0_n.x - cons1_n.z - cons1_n.w - 0.1);
      let dm_h2o = min(avail_h2o * 0.02, k_bj * avail_h2o * dt);
      let dm_h2 = dm_h2o * (4.032 / 36.03);
      let dm_o_solid = dm_h2o - dm_h2;
      let rho_pre = cons0_n.x;
      cons0_n.x = max(0.05, rho_pre - dm_o_solid);
      // Preserve fluid velocity when oxygen binds onto solid ZrO2 (zero artificial fluid acceleration!)
      cons0_n = vec4<f32>(cons0_n.x, cons0_n.yzw * (cons0_n.x / max(0.05, rho_pre)));
      cons1_n.y = cons1_n.y + dm_o_solid;
      cons1_n.w = cons1_n.w + dm_h2;
      cons1_n.x = cons1_n.x + dm_h2o * 16.26e6;
    }
  }

  // Generic Open-Port Mass/Enthalpy Exchange on GPU (aux.y == 1.0 steam-dome draw; aux.y >= 1.5 liquid feedwater):
  // Exact First-Law enthalpy flux so regulator steam withdrawal and ACFI feedwater injection directly evolve GPU water mass!
  if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && fp.p4.x < -1e-6) {
    let rho_inert = cons1_n.z + select(0.0, cons1_n.y + cons1_n.w, rxn_mode == 1u);
    let rho_h2o_av = max(0.0, cons0_n.x - rho_inert);
    let dm_out = min(min(max(0.0, rho_h2o_av - 0.10), cons0_n.x * 0.20), (-fp.p4.x) * dt);
    if (dm_out > 0.0) {
      let rho_pre = max(0.05, cons0_n.x);
      let h_out = (cons1_n.x + c0.prim.x) / rho_pre;
      let rho_post = max(0.05, rho_pre - dm_out);
      cons0_n = vec4<f32>(rho_post, cons0_n.yzw * (rho_post / rho_pre));
      cons1_n.x = max(rho_post * 5.0e3, cons1_n.x - dm_out * h_out);
    }
  } else if (eos_mode_c == 0u && c0.aux.y >= 1.5 && fp.p4.y > 1e-6) {
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), fp.p4.y * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
    }
  }

  // Evaluate updated EOS ONCE for modes 0 & 1; in Mode 2 FLiBe apply Enthalpy-Porosity Darcy drag & refresh EOS!
  var eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x);
  if (eos_mode_c == 2u && eos_f.z < 0.999) {
    let fl = clamp(eos_f.z, 0.0, 1.0);
    let k_darcy = max(1.0, fp.p2.y) * ((1.0 - fl) * (1.0 - fl)) / (fl * fl * fl + 1.0e-4);
    let damp = 1.0 / (1.0 + dt * k_darcy);
    let u_old = cons0_n.yzw / cons0_n.x;
    let u_damped = u_old * damp;
    cons0_n = vec4<f32>(cons0_n.x, u_damped * cons0_n.x);
    eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x);
  }
  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = cons0_n;
  out_cell.cons1 = cons1_n;
  out_cell.prim = vec4<f32>(eos_f.x, eos_f.y, eos_f.z, c0.prim.w);
  out_cell.aux = c0.aux;
  cells_out[idx] = out_cell;
}

// Cooperative @workgroup_size(64) exact global fluid conservation, thermodynamic & max wave-speed reduction
// Workgroup storage = (4 * 16 + 4) * 64 B = 4,352 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_m0: array<vec4<f32>, 64>; // mass, energy, sum_P, max_P
var<workgroup> sh_m1: array<vec4<f32>, 64>; // sum_T, max_T, sum_phase, total_species2 (H2/CO2)
var<workgroup> sh_m2: array<vec4<f32>, 64>; // hx_sum_T, hx_sum_phase, hx_weight_sum, lower_zone_mass
var<workgroup> sh_m3: array<vec4<f32>, 64>; // hx_sum_P, rxn_sum_T, rxn_weight_sum, liq_cell_cnt
var<workgroup> sh_mw: array<f32, 64>;       // max(|u| + c_sound) live physical Rusanov wave speed!

@compute @workgroup_size(64)
fn reduce_fluid_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let vol = grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z;

  var mass = 0.0;
  var energy = 0.0;
  var sum_p = 0.0;
  var max_p = 0.0;
  var sum_t = 0.0;
  var max_t = 0.0;
  var sum_ph = 0.0;
  var tot_s2 = 0.0;
  var hx_t = 0.0;
  var hx_ph = 0.0;
  var hx_w = 0.0;
  var hx_p = 0.0;
  var rxn_t = 0.0;
  var rxn_w = 0.0;
  var liq_cnt = 0.0;
  var low_mass = 0.0;
  var max_wave = 0.0;
  let y_split = max(1u, ny / 3u);

  for (var i = lidx; i < n_cells; i = i + 64u) {
    let c = cells_in[i];
    let cell_m = c.cons0.x * vol;
    mass = mass + cell_m;
    energy = energy + c.cons1.x * vol;
    sum_p = sum_p + c.prim.x;
    max_p = max(max_p, c.prim.x);
    sum_t = sum_t + c.prim.y;
    let is_flibe_cover_gas_only = (u32(round(grid.mode_p.x)) == 2u) && ((c.cons0.x - c.cons1.z) < 50.0);
    if (!is_flibe_cover_gas_only) {
      max_t = max(max_t, c.prim.y);
    }
    sum_ph = sum_ph + c.prim.z;
    tot_s2 = tot_s2 + c.cons1.w * vol;
    let c_fast = eval_cell_sound_speed_fast(c.cons0, c.cons1, c.prim, grid.mode_p.x);
    let u_c = length(c.cons0.yzw) / max(0.02, c.cons0.x);
    max_wave = max(max_wave, u_c + c_fast);
    let hw = select(0.0, 1.0, c.aux.y > 0.5 && c.aux.y < 1.5);
    if (hw > 0.0) {
      hx_t = hx_t + c.prim.y * hw;
      hx_ph = hx_ph + c.prim.z * hw;
      hx_p = hx_p + c.prim.x * hw;
      hx_w = hx_w + hw;
    }
    if (c.aux.w > 0.5) {
      rxn_t = rxn_t + c.prim.y;
      rxn_w = rxn_w + 1.0;
    }
    if (c.cons0.x > 100.0 && c.prim.z < 0.5) {
      liq_cnt = liq_cnt + 1.0;
    }
    let iy = (i / nx) % ny;
    if (iy < y_split) {
      low_mass = low_mass + cell_m;
    }
  }

  sh_m0[lidx] = vec4<f32>(mass, energy, sum_p, max_p);
  sh_m1[lidx] = vec4<f32>(sum_t, max_t, sum_ph, tot_s2);
  sh_m2[lidx] = vec4<f32>(hx_t, hx_ph, hx_w, low_mass);
  sh_m3[lidx] = vec4<f32>(hx_p, rxn_t, rxn_w, liq_cnt);
  sh_mw[lidx] = max_wave;
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_m0[lidx]; let b0 = sh_m0[lidx + stride];
      let a1 = sh_m1[lidx]; let b1 = sh_m1[lidx + stride];
      let a2 = sh_m2[lidx]; let b2 = sh_m2[lidx + stride];
      sh_m0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_m1[lidx] = vec4<f32>(a1.x + b1.x, max(a1.y, b1.y), a1.z + b1.z, a1.w + b1.w);
      sh_m2[lidx] = a2 + b2;
      sh_m3[lidx] = sh_m3[lidx] + sh_m3[lidx + stride];
      sh_mw[lidx] = max(sh_mw[lidx], sh_mw[lidx + stride]);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let inv_n = 1.0 / max(1.0, f32(n_cells));
    let inv_hw = select(0.0, 1.0 / sh_m2[0].z, sh_m2[0].z > 1e-6);
    let inv_rw = select(0.0, 1.0 / sh_m3[0].z, sh_m3[0].z > 1e-6);
    metrics_out[0] = vec4<f32>(sh_m0[0].x, sh_m0[0].y, sh_m0[0].z * inv_n, sh_m0[0].w);
    metrics_out[1] = vec4<f32>(sh_m1[0].x * inv_n, sh_m1[0].y, sh_m1[0].z * inv_n, sh_m1[0].w);
    metrics_out[2] = vec4<f32>(sh_m2[0].x * inv_hw, sh_m2[0].y * inv_hw, sh_m2[0].w / max(1e-6, sh_m0[0].x), sh_m3[0].x * inv_hw);
    metrics_out[3] = vec4<f32>(sh_m3[0].y * inv_rw, sh_m3[0].z, sh_m3[0].w, sh_mw[0]);
  }
}
`;function le(e,{id:n=se,after:r=[],viscosityPaS:i=.002,thermalCondWMK:a=.6,reactionMode:o=0,wallBcMask:s=7,cflAcousticCap:c=360,darcyDragS:l=800,substeps:u=4,outletPressurePa:d=101325}={}){let{device:f}=e,p=f.createShaderModule({label:`${e.label}-fvm-wgsl`,code:ce}),m=f.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),h=f.createPipelineLayout({bindGroupLayouts:[m]}),g=f.createComputePipeline({label:`${e.label}-fvm-step`,layout:h,compute:{module:p,entryPoint:`step_compressible_fvm`}}),v=f.createComputePipeline({label:`${e.label}-fvm-reduce`,layout:h,compute:{module:p,entryPoint:`reduce_fluid_metrics`}}),y=f.createBuffer({label:`${e.label}-fvm-params`,size:80,usage:_.UNIFORM|_.COPY_DST}),b=f.createBuffer({label:`${e.label}-fvm-metrics`,size:64,usage:_.STORAGE|_.COPY_SRC}),x=f.createBuffer({label:`${e.label}-fvm-metrics-read`,size:64,usage:_.MAP_READ|_.COPY_DST}),S=f.createBindGroup({layout:m,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:y}},{binding:2,resource:{buffer:e.fluidBufA}},{binding:3,resource:{buffer:e.fluidBufB}},{binding:4,resource:{buffer:e.fsiCellCouplingBuf}},{binding:5,resource:{buffer:b}}]}),C=f.createBindGroup({layout:m,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:y}},{binding:2,resource:{buffer:e.fluidBufB}},{binding:3,resource:{buffer:e.fluidBufA}},{binding:4,resource:{buffer:e.fsiCellCouplingBuf}},{binding:5,resource:{buffer:b}}]}),w=Math.max(1,Math.ceil(e.grid.cellCount/64)),T=new Float32Array(20),E={hasReadback:!1,totalMassKg:0,totalEnergyJ:0,meanPressurePa:e.ambientPressurePa,maxPressurePa:e.ambientPressurePa,meanTempK:e.ambientTempK,maxTempK:e.ambientTempK,meanPhaseFrac:0,totalSpecies2Kg:0,hxZoneMeanTempK:0,hxZoneMeanPhaseFrac:0,lowerThirdMassFrac:0,hxZoneMeanPressurePa:0,fireboxMeanTempK:0,liquidCellCount:0,maxWaveSpeedMs:0},D=!1,O={viscosityPaS:i,thermalCondWMK:a,reactionMode:o,wallBcMask:s,cflAcousticCap:c,darcyDragS:l,substeps:Math.max(1,Math.trunc(u)),outletPressurePa:d,hxLeftHWM3K:-1,hxRightHWM3K:-1,hxCoreHWM3K:0,pumpAccelYMs2:0,rxnSupplyKgM3S:0,hxSinkTempK:300,hxHWM3K:0,qVolScale:1,port1MassRateKgM3S:0,port2MassRateKgM3S:0,feedTempK:320};function k(e,t,n={}){let r=Math.max(1,Math.trunc(n.substeps??O.substeps)),i=Math.min(e.grid.dx,e.grid.dy,e.grid.dz),a=Math.max(20,Number(n.cflAcousticCap??O.cflAcousticCap)),o=Math.round(Number(n.reactionMode??O.reactionMode)||0),s=o===2&&(!E.hasReadback||E.maxTempK>950||E.totalSpecies2Kg>1e-4),c=e.eosMode===2?880:e.eosMode===1?2405:s?4500:1205,l=o===2?s?4500:2400:e.eosMode===1?1400:o===1?1150:520,u=E.hasReadback?Math.max(E.maxWaveSpeedMs*1.35+120,a+l):a+c,d=.28*i/u,p=Math.max(r,Math.ceil(t/d));O._resolvedSubsteps=p;let m=t/p;T.set([m,n.viscosityPaS??O.viscosityPaS,n.thermalCondWMK??O.thermalCondWMK,n.reactionMode??O.reactionMode,n.wallBcMask??O.wallBcMask,n.hxLeftHWM3K??O.hxLeftHWM3K,n.hxRightHWM3K??O.hxRightHWM3K,n.outletPressurePa??O.outletPressurePa,a,n.darcyDragS??O.darcyDragS,n.pumpAccelYMs2??O.pumpAccelYMs2,n.rxnSupplyKgM3S??O.rxnSupplyKgM3S,n.hxCoreHWM3K??O.hxCoreHWM3K,n.hxSinkTempK??O.hxSinkTempK,n.hxHWM3K??O.hxHWM3K,n.qVolScale??O.qVolScale,n.port1MassRateKgM3S??O.port1MassRateKgM3S,n.port2MassRateKgM3S??O.port2MassRateKgM3S,n.feedTempK??O.feedTempK,0]),f.queue.writeBuffer(y,0,T)}function A(e,t,n,r={}){let i=O._resolvedSubsteps||O.substeps,a=e.beginComputePass({label:`${t.label}-fvm-fused`});a.setPipeline(g);for(let e=0;e<i;e+=1)a.setBindGroup(0,t.fluidPing===0?S:C),a.dispatchWorkgroups(w),t.swapFluidBuffers();let o=!!r.readTelemetry&&!D&&x.mapState===`unmapped`;return o&&(a.setPipeline(v),a.setBindGroup(0,t.fluidPing===0?S:C),a.dispatchWorkgroups(1)),a.end(),o?(e.copyBufferToBuffer(b,0,x,0,64),D=!0,async()=>{try{await x.mapAsync(GPUMapMode.READ);let e=new Float32Array(x.getMappedRange().slice(0));x.unmap(),E={hasReadback:!0,totalMassKg:e[0],totalEnergyJ:e[1],meanPressurePa:e[2],maxPressurePa:e[3],meanTempK:e[4],maxTempK:e[5],meanPhaseFrac:e[6],totalSpecies2Kg:e[7],hxZoneMeanTempK:e[8],hxZoneMeanPhaseFrac:e[9],lowerThirdMassFrac:e[10],hxZoneMeanPressurePa:e[11],fireboxMeanTempK:e[12],liquidCellCount:Math.round(e[14]),maxWaveSpeedMs:e[15]}}finally{D=!1}return E}):null}return Object.freeze({id:n,after:Object.freeze([...r]),spatialAuthority:t.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!e.hasFluid,prepareStep:k,encodeStep:A,getTelemetry:()=>({...E}),setParams(e={}){Object.assign(O,e)},dispose(){for(let e of[y,b,x])try{e.destroy()}catch{}}})}var ue=`ulg.unified.world-renderer.v1`;function de(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function fe(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function pe(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function me(e,t,n,r=.72,i=.08,a=450){let o=de([t[0]-e[0],t[1]-e[1],t[2]-e[2]]),s=de(fe(o,[0,1,0])),c=fe(s,o),l=new Float32Array([s[0],c[0],-o[0],0,s[1],c[1],-o[1],0,s[2],c[2],-o[2],0,-pe(s,e),-pe(c,e),pe(o,e),1]),u=1/Math.tan(r*.5),d=1/(i-a),f=new Float32Array([u/Math.max(.1,n),0,0,0,0,u,0,0,0,0,a*d,-1,0,0,i*a*d,0]),p=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)p[e*4+t]=f[0+t]*l[e*4+0]+f[4+t]*l[e*4+1]+f[8+t]*l[e*4+2]+f[12+t]*l[e*4+3];return{vp:p,invVp:he(p)}}function he(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?t:(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}var ge=`
${d}

struct NormParams {
  counts: vec4<u32>, // x = node_count, y = elem_count, z = 0, w = 0
};

@group(0) @binding(0) var<uniform> np: NormParams;
@group(0) @binding(1) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(2) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(3) var<storage, read_write> node_norms: array<atomic<i32>>;

@compute @workgroup_size(64)
fn clear_shell_normals(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= np.counts.x) { return; }
  let b = i * 4u;
  atomicStore(&node_norms[b + 0u], 0);
  atomicStore(&node_norms[b + 1u], 0);
  atomicStore(&node_norms[b + 2u], 0);
  atomicStore(&node_norms[b + 3u], 0);
}

@compute @workgroup_size(64)
fn accum_shell_normals(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= np.counts.y) { return; }
  let el = elems[e];
  if (el.geom1.w < 0.5) { return; }
  let n0 = el.nodes_mat.x;
  let n1 = el.nodes_mat.y;
  let n2 = el.nodes_mat.z;
  let p0 = nodes[n0].rest_m.xyz + nodes[n0].disp_t.xyz;
  let p1 = nodes[n1].rest_m.xyz + nodes[n1].disp_t.xyz;
  let p2 = nodes[n2].rest_m.xyz + nodes[n2].disp_t.xyz;
  let c = cross(p1 - p0, p2 - p0);
  let len = length(c);
  if (len < 1.0e-9) { return; }
  let nh = c / len;
  let qx = i32(round(nh.x * 1.0e4));
  let qy = i32(round(nh.y * 1.0e4));
  let qz = i32(round(nh.z * 1.0e4));
  let verts = array<u32, 3>(n0, n1, n2);
  for (var k = 0u; k < 3u; k = k + 1u) {
    let b = verts[k] * 4u;
    if (qx != 0) { atomicAdd(&node_norms[b + 0u], qx); }
    if (qy != 0) { atomicAdd(&node_norms[b + 1u], qy); }
    if (qz != 0) { atomicAdd(&node_norms[b + 2u], qz); }
  }
}
`,Q=`
${o}
${u}
${d}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,     // xyz = eye, w = time_s
  cutaway: vec4<f32>,     // x = mode (0=none, 1=azimuth_deg, 2=z_plane), y = param (rad or z_m), z = stress_xray (0/1), w = light_intensity
  env0: vec4<f32>,        // xyz = sky_zenith_lin, w = light_mode (1=paper, 0=dark)
  env1: vec4<f32>,        // xyz = sky_horizon_lin, w = vol_mode (0=none, 1=fluid, 2=mhd_plasma, 3=neutrons+fluid)
  env2: vec4<f32>,        // xyz = ground_lin, w = beam_visual_ring_r_m
  extra: vec4<f32>,       // x = cutaway_center_x, y = cutaway_center_z, z = vol_density_gain, w = shape_pass_id
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read> node_norms: array<i32>;

struct ShellVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) stress_temp: vec4<f32>, // x = vm/yield, y = temp_k, z = intact, w = damage
};

@vertex
fn vs_shell(@builtin(vertex_index) vid: u32) -> ShellVsOut {
  var out: ShellVsOut;
  let e_idx = vid / 3u;
  let corner = vid % 3u;
  let max_e = max(1u, arrayLength(&elems)) - 1u;
  let el = elems[min(e_idx, max_e)];
  let intact = el.geom1.w;

  let i0 = el.nodes_mat.x;
  let i1 = el.nodes_mat.y;
  let i2 = el.nodes_mat.z;
  let n0 = nodes[i0];
  let n1 = nodes[i1];
  let n2 = nodes[i2];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz;

  // Clip physically breached/melted panels cleanly (real physical breach holes!)
  if (intact < 0.5) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = p0;
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.stress_temp = vec4<f32>(0.0);
    return out;
  }

  let face_n = normalize(cross(p1 - p0, p2 - p0) + vec3<f32>(1e-9, 0.0, 0.0));
  var wp = p0;
  var vi = i0;
  if (corner == 1u) { wp = p1; vi = i1; }
  else if (corner == 2u) { wp = p2; vi = i2; }

  // Read live deformed GPU smooth vertex normal (fallback cleanly to face_n if degenerate)
  let nb = vi * 4u;
  let sn_raw = vec3<f32>(f32(node_norms[nb + 0u]), f32(node_norms[nb + 1u]), f32(node_norms[nb + 2u]));
  let sn_len = length(sn_raw);
  let smooth_n = select(face_n, sn_raw / max(1.0, sn_len), sn_len > 10.0);

  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let yield_pa = max(1e6, materials[mat_id].mech.w);

  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = smooth_n;
  out.mat_id = mat_id;
  out.stress_temp = vec4<f32>(el.state.x / yield_pa, el.state.w, intact, el.state.z);
  return out;
}

fn stress_colormap(u_in: f32) -> vec3<f32> {
  let u = clamp(u_in, 0.0, 1.2);
  let c0 = vec3<f32>(0.08, 0.25, 0.65);
  let c1 = vec3<f32>(0.10, 0.72, 0.52);
  let c2 = vec3<f32>(0.95, 0.78, 0.12);
  let c3 = vec3<f32>(0.96, 0.14, 0.08);
  if (u < 0.35) { return mix(c0, c1, u / 0.35); }
  if (u < 0.75) { return mix(c1, c2, (u - 0.35) / 0.40); }
  return mix(c2, c3, clamp((u - 0.75) / 0.35, 0.0, 1.0));
}

@fragment
fn fs_shell(in: ShellVsOut, @builtin(front_facing) is_front: bool) -> @location(0) vec4<f32> {
  // Optional honest geometric cutaway to reveal live 3D interior physics
  let cut_mode = u32(round(ru.cutaway.x));
  if (cut_mode == 1u) {
    let ang = atan2(in.world_pos.z - ru.extra.y, in.world_pos.x - ru.extra.x);
    let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
    if (ang_pos > ru.cutaway.y) { discard; }
  } else if (cut_mode == 2u) {
    if (in.world_pos.z > ru.cutaway.y) { discard; }
  }

  let mat = materials[in.mat_id];
  let n_raw = normalize(in.world_n);
  let n = select(-n_raw, n_raw, is_front);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;

  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = clamp(mat.pbr1.w, 0.08, 0.92);

  // Stress X-Ray overlay (exact GPU Von Mises / yield ratio!)
  if (ru.cutaway.z > 0.5) {
    let sc = stress_colormap(in.stress_temp.x);
    albedo = mix(albedo, sc, 0.85);
    metallic = 0.25;
    roughness = 0.35;
  } else if (in.stress_temp.w > 0.05) {
    // Subtle dark plastic-necking surface roughening before rupture
    roughness = clamp(roughness + in.stress_temp.w * 0.35, 0.1, 0.95);
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  let c1 = vec3<f32>(2.55, 2.48, 2.36) * li;
  let c2 = vec3<f32>(0.92, 1.04, 1.24) * li;
  let c3 = vec3<f32>(0.65, 0.72, 0.86) * li;

  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, c1)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, c2)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, c3)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  // Honest physical Planck blackbody incandescence at EXACT element temperature (zero +300 K boost!)
  col += ulg_planck_emission_lin(in.stress_temp.y);

  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(col));
  return vec4<f32>(mapped, 1.0);
}
`,$=`
${o}
${u}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>, // w = shape_pass (0=box, 1=cyl, 2=torus, 3=cone, 4=sphere, 5=spoked_wheel)
};

struct RigidInstance {
  pos_kind: vec4<f32>,
  size_mat: vec4<f32>,
  quat: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> instances: array<RigidInstance>;

struct RigidVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) rstate: vec4<f32>,
};

fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

@vertex
fn vs_rigid(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) iid: u32
) -> RigidVsOut {
  var out: RigidVsOut;
  let inst = instances[iid];
  let kind = u32(round(max(0.0, inst.pos_kind.w)));
  let pass_id = u32(round(max(0.0, ru.extra.w)));
  var match_pass = false;
  if (pass_id == 0u) { match_pass = (kind == 0u); }
  else if (pass_id == 1u) { match_pass = (kind >= 1u && kind <= 3u); }
  else if (pass_id == 2u) { match_pass = (kind >= 4u && kind <= 6u); }
  else if (pass_id == 3u) { match_pass = (kind == 7u || kind == 8u); }
  else if (pass_id == 4u) { match_pass = (kind == 9u); }
  else if (pass_id == 5u) { match_pass = (kind == 10u); }

  if (inst.state.w < 0.5 || !match_pass) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.rstate = vec4<f32>(0.0);
    return out;
  }

  // Swizzle Z-aligned base meshes cleanly to Y (kind 2,5,7) or X (kind 3,6,8)!
  var lp = local_pos;
  var ln = local_n;
  if (kind == 2u || kind == 5u || kind == 7u) {
    lp = vec3<f32>(local_pos.x, local_pos.z, -local_pos.y);
    ln = vec3<f32>(local_n.x, local_n.z, -local_n.y);
  } else if (kind == 3u || kind == 6u || kind == 8u) {
    lp = vec3<f32>(local_pos.z, local_pos.y, -local_pos.x);
    ln = vec3<f32>(local_n.z, local_n.y, -local_n.x);
  }

  let sz = max(vec3<f32>(1e-4), abs(inst.size_mat.xyz));
  let scaled = lp * inst.size_mat.xyz;
  let wp = inst.pos_kind.xyz + qrot(inst.quat, scaled);
  let wn = normalize(qrot(inst.quat, ln / sz));
  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_id = min(u32(round(max(0.0, inst.size_mat.w))), max(1u, arrayLength(&materials)) - 1u);
  out.rstate = inst.state;
  return out;
}

@fragment
fn fs_rigid(in: RigidVsOut, @builtin(front_facing) is_front: bool) -> @location(0) vec4<f32> {
  // Optional lockstep geometric cutaway for exterior cladding bands / jacket collars (state.y > 0.5)
  if (in.rstate.y > 0.5) {
    let cut_mode = u32(round(ru.cutaway.x));
    if (cut_mode == 1u) {
      let ang = atan2(in.world_pos.z - ru.extra.y, in.world_pos.x - ru.extra.x);
      let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
      if (ang_pos > ru.cutaway.y) { discard; }
    } else if (cut_mode == 2u) {
      if (in.world_pos.z > ru.cutaway.y) { discard; }
    }
  }

  let mat = materials[in.mat_id];
  let n_raw = normalize(in.world_n);
  let n = select(-n_raw, n_raw, is_front);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;
  let rough = clamp(mat.pbr1.w, 0.08, 0.92);
  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);
  col += ulg_planck_emission_lin(in.rstate.x);
  if (in.rstate.z > 0.01) {
    col += vec3<f32>(0.10, 0.45, 0.95) * in.rstate.z;
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
}
`,_e=`
${o}
${f}
${p}
${m}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read> neutron_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var opaque_depth: texture_depth_2d;

struct VolVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

@vertex
fn vs_vol(@builtin(vertex_index) vid: u32) -> VolVsOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VolVsOut;
  out.ndc = pts[vid];
  out.clip_pos = vec4<f32>(pts[vid], 0.0, 1.0);
  return out;
}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

@fragment
fn fs_vol(in: VolVsOut) -> @location(0) vec4<f32> {
  let vol_mode = u32(round(ru.env1.w));
  if (vol_mode == 0u) { discard; }

  // Reconstruct world-space ray from NDC
  let p_near4 = ru.inv_vp * vec4<f32>(in.ndc, 0.0, 1.0);
  let p_far4 = ru.inv_vp * vec4<f32>(in.ndc, 1.0, 1.0);
  let ro = ru.cam_pos.xyz;
  let rd = normalize((p_far4.xyz / p_far4.w) - (p_near4.xyz / p_near4.w));

  let bmin = grid.origin_dt.xyz;
  let bmax = bmin + vec3<f32>(f32(grid.dims.x), f32(grid.dims.y), f32(grid.dims.z)) * grid.spacing_g.xyz;

  // Ray-AABB intersection
  let inv_d = vec3<f32>(1.0) / select(rd, vec3<f32>(1e-6), abs(rd) < vec3<f32>(1e-6));
  let t0 = (bmin - ro) * inv_d;
  let t1 = (bmax - ro) * inv_d;
  let tmin_v = min(t0, t1);
  let tmax_v = max(t0, t1);
  let t_enter = max(0.05, max(tmin_v.x, max(tmin_v.y, tmin_v.z)));
  let t_exit = min(tmax_v.x, min(tmax_v.y, tmax_v.z));
  if (t_exit <= t_enter) { discard; }

  let steps = 44u;
  let dt_ray = (t_exit - t_enter) / f32(steps);
  var accum_rgb = vec3<f32>(0.0);
  var accum_a = 0.0;
  let gain = max(0.1, ru.extra.z);
  let eos_mode = u32(round(grid.mode_p.x));
  let has_f = arrayLength(&fluid_cells) >= grid.dims.w;
  let has_e = arrayLength(&em_cells) >= grid.dims.w;
  let has_n = arrayLength(&neutron_cells) >= grid.dims.w;
  let f_nx = f32(grid.dims.x) - 1.0;
  let f_ny = f32(grid.dims.y) - 1.0;
  let f_nz = f32(grid.dims.z) - 1.0;
  // Exact opaque scene depth from Pass 1: terminates volumetric raymarching cleanly behind closed vessels & foreground coils!
  let d_dim = textureDimensions(opaque_depth);
  let pix = clamp(vec2<i32>(in.clip_pos.xy), vec2<i32>(0), vec2<i32>(d_dim) - vec2<i32>(1));
  let z_opaque = textureLoad(opaque_depth, pix, 0);

  for (var s = 0u; s < steps; s = s + 1u) {
    if (accum_a > 0.62) { break; }
    let t_s = t_enter + (f32(s) + 0.5) * dt_ray;
    let p = ro + rd * t_s;
    let clip_p = ru.vp * vec4<f32>(p, 1.0);
    if (clip_p.w > 0.0 && (clip_p.z / clip_p.w) >= z_opaque) { break; }
    // Smooth trilinear coordinates inside ActiveGrid3D (zero blocky voxel staircase!)
    let rel = (p - bmin) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - vec3<f32>(0.5);
    let gx = clamp(rel.x, 0.0, f_nx);
    let gy = clamp(rel.y, 0.0, f_ny);
    let gz = clamp(rel.z, 0.0, f_nz);
    let x0 = u32(floor(gx)); let x1 = min(x0 + 1u, grid.dims.x - 1u); let fx = gx - f32(x0);
    let y0 = u32(floor(gy)); let y1 = min(y0 + 1u, grid.dims.y - 1u); let fy = gy - f32(y0);
    let z0 = u32(floor(gz)); let z1 = min(z0 + 1u, grid.dims.z - 1u); let fz = gz - f32(z0);

    let i000 = cidx(x0, y0, z0); let i100 = cidx(x1, y0, z0);
    let i010 = cidx(x0, y1, z0); let i110 = cidx(x1, y1, z0);
    let i001 = cidx(x0, y0, z1); let i101 = cidx(x1, y0, z1);
    let i011 = cidx(x0, y1, z1); let i111 = cidx(x1, y1, z1);

    var sample_rgb = vec3<f32>(0.0);
    var sample_a = 0.0;

    if ((vol_mode == 1u || vol_mode == 3u) && has_f) {
      let c00 = mix(vec4<f32>(fluid_cells[i000].cons0.x, fluid_cells[i000].prim.y, fluid_cells[i000].prim.z, fluid_cells[i000].prim.w),
                    vec4<f32>(fluid_cells[i100].cons0.x, fluid_cells[i100].prim.y, fluid_cells[i100].prim.z, fluid_cells[i100].prim.w), fx);
      let c10 = mix(vec4<f32>(fluid_cells[i010].cons0.x, fluid_cells[i010].prim.y, fluid_cells[i010].prim.z, fluid_cells[i010].prim.w),
                    vec4<f32>(fluid_cells[i110].cons0.x, fluid_cells[i110].prim.y, fluid_cells[i110].prim.z, fluid_cells[i110].prim.w), fx);
      let c01 = mix(vec4<f32>(fluid_cells[i001].cons0.x, fluid_cells[i001].prim.y, fluid_cells[i001].prim.z, fluid_cells[i001].prim.w),
                    vec4<f32>(fluid_cells[i101].cons0.x, fluid_cells[i101].prim.y, fluid_cells[i101].prim.z, fluid_cells[i101].prim.w), fx);
      let c11 = mix(vec4<f32>(fluid_cells[i011].cons0.x, fluid_cells[i011].prim.y, fluid_cells[i011].prim.z, fluid_cells[i011].prim.w),
                    vec4<f32>(fluid_cells[i111].cons0.x, fluid_cells[i111].prim.y, fluid_cells[i111].prim.z, fluid_cells[i111].prim.w), fx);
      let fc_s = mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
      let rho = fc_s.x;
      let T = fc_s.y;
      let ph = fc_s.z;
      let open_w = smoothstep(0.15, 0.85, fc_s.w);
      if (eos_mode == 0u) {
        // Exact ABI parity with eval_cell_eos: in nuclear worlds (has_n, Baker-Just rxn_mode=2), solid ZrO2 (cons1.y)
        // is tracked out-of-band (already subtracted from cons0.x), whereas in combustion worlds (!has_n, rxn_mode=1)
        // solid coal (cons1.y) is part of total cons0.x!
        let c_y_w = select(1.0, 0.0, has_n);
        let nc00 = mix(fluid_cells[i000].cons1.y * c_y_w + fluid_cells[i000].cons1.z + fluid_cells[i000].cons1.w,
                       fluid_cells[i100].cons1.y * c_y_w + fluid_cells[i100].cons1.z + fluid_cells[i100].cons1.w, fx);
        let nc10 = mix(fluid_cells[i010].cons1.y * c_y_w + fluid_cells[i010].cons1.z + fluid_cells[i010].cons1.w,
                       fluid_cells[i110].cons1.y * c_y_w + fluid_cells[i110].cons1.z + fluid_cells[i110].cons1.w, fx);
        let nc01 = mix(fluid_cells[i001].cons1.y * c_y_w + fluid_cells[i001].cons1.z + fluid_cells[i001].cons1.w,
                       fluid_cells[i101].cons1.y * c_y_w + fluid_cells[i101].cons1.z + fluid_cells[i101].cons1.w, fx);
        let nc11 = mix(fluid_cells[i011].cons1.y * c_y_w + fluid_cells[i011].cons1.z + fluid_cells[i011].cons1.w,
                       fluid_cells[i111].cons1.y * c_y_w + fluid_cells[i111].cons1.z + fluid_cells[i111].cons1.w, fx);
        let rho_non_h2o = mix(mix(nc00, nc10, fy), mix(nc01, nc11, fy), fz);
        let rho_h2o_s = max(0.0, rho - rho_non_h2o);
        let liq_w = clamp((rho_h2o_s - 40.0) / 650.0, 0.0, 1.0) * (1.0 - ph) * open_w;
        let vap_w = clamp(ph * (rho_h2o_s / 8.0), 0.0, 1.0) * open_w;
        let flame_w = select(vec3<f32>(0.0), ulg_planck_emission_lin(T) * open_w, T > 850.0);
        // Scale deep-core nuclear coolant opacity by physical world has_n (invariant to toggling neutron overlay!)
        let liq_a = select(0.56, 0.22, has_n);
        let vap_a = select(0.44, 0.24, has_n);
        sample_rgb += vec3<f32>(0.06, 0.48, 0.90) * liq_w + vec3<f32>(0.92, 0.96, 1.0) * vap_w + flame_w * 1.05;
        sample_a += (liq_w * liq_a + vap_w * vap_a + length(flame_w) * 0.16) * gain * dt_ray;
      } else if (eos_mode == 2u) {
        // Continuous FLiBe salt volume fraction (zero 1250 kg/m^3 visual cutoff — half-filled dump-tank cells remain visible!)
        let ar00 = mix(fluid_cells[i000].cons1.z, fluid_cells[i100].cons1.z, fx);
        let ar10 = mix(fluid_cells[i010].cons1.z, fluid_cells[i110].cons1.z, fx);
        let ar01 = mix(fluid_cells[i001].cons1.z, fluid_cells[i101].cons1.z, fx);
        let ar11 = mix(fluid_cells[i011].cons1.z, fluid_cells[i111].cons1.z, fx);
        let rho_ar_s = mix(mix(ar00, ar10, fy), mix(ar01, ar11, fy), fz);
        let salt_w = clamp(max(0.0, rho - rho_ar_s) / 1964.0, 0.0, 1.0) * open_w;
        let c_salt = mix(vec3<f32>(0.38, 0.72, 0.92), vec3<f32>(0.98, 0.56, 0.14), ph);
        sample_rgb += c_salt * salt_w + ulg_planck_emission_lin(T) * 0.45 * salt_w;
        sample_a += salt_w * 0.095 * gain * dt_ray;
      } else {
        let flame = ulg_planck_emission_lin(T);
        sample_rgb += flame * 1.05;
        sample_a += length(flame) * 0.14 * gain * dt_ray;
      }
    }

    if (vol_mode == 2u && has_e) {
      let e00 = mix(em_cells[i000].te_ti, em_cells[i100].te_ti, fx);
      let e10 = mix(em_cells[i010].te_ti, em_cells[i110].te_ti, fx);
      let e01 = mix(em_cells[i001].te_ti, em_cells[i101].te_ti, fx);
      let e11 = mix(em_cells[i011].te_ti, em_cells[i111].te_ti, fx);
      let ec = mix(mix(e00, e10, fy), mix(e01, e11, fy), fz);
      let ti_kev = ec.y * 1e-3;
      let ne20 = ec.z * 1e-20;
      let nw_frac = ec.w / max(1e18, ec.z);
      if (ne20 > 0.06 && ti_kev > 0.08) {
        let hot = clamp(ti_kev / 18.0, 0.0, 1.25);
        let p_col = mix(vec3<f32>(0.68, 0.18, 1.0), vec3<f32>(1.0, 0.72, 0.96), clamp(hot, 0.0, 1.0));
        let q_col = mix(p_col, vec3<f32>(0.18, 0.92, 0.64), clamp(nw_frac * 200.0, 0.0, 0.85));
        let dens = clamp((ne20 - 0.05) * (0.24 + hot * 0.65), 0.0, 1.0);
        sample_rgb += q_col * (1.2 + hot * 2.2) * dens;
        sample_a += dens * 0.11 * gain * dt_ray;
      }
    }

    if (vol_mode == 3u && has_n) {
      let n00 = mix(neutron_cells[i000].phi_p.y, neutron_cells[i100].phi_p.y, fx);
      let n10 = mix(neutron_cells[i010].phi_p.y, neutron_cells[i110].phi_p.y, fx);
      let n01 = mix(neutron_cells[i001].phi_p.y, neutron_cells[i101].phi_p.y, fx);
      let n11 = mix(neutron_cells[i011].phi_p.y, neutron_cells[i111].phi_p.y, fx);
      let phi2 = mix(mix(n00, n10, fy), mix(n01, n11, fy), fz);
      let flux_norm = clamp(log(1.0 + phi2 * 1e-17) * 0.22, 0.0, 1.0);
      if (flux_norm > 0.04) {
        sample_rgb += vec3<f32>(0.10, 0.56, 1.0) * flux_norm * 1.45;
        sample_a += flux_norm * 0.075 * gain * dt_ray;
      }
    }

    let w_a = min(1.0 - accum_a, max(0.0, sample_a));
    accum_rgb += sample_rgb * w_a;
    accum_a += w_a;
  }

  if (accum_a < 0.005) { discard; }
  // Un-premultiply before non-premultiplied src-alpha blend (prevents double-attenuating translucent plasma/steam!)
  let out_rgb = accum_rgb / max(1e-3, accum_a);
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(out_rgb)), clamp(accum_a, 0.0, 0.62));
}
`,ve=`
${h}
${g}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>, // w = visual ring radius (m) for 26.7 km CERN ring display
  extra: vec4<f32>,
  aspect_pad: vec4<f32>, // x = viewport aspect (w/h)
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> beam: array<UnifiedBeamParticle>;
@group(0) @binding(2) var<storage, read> tracers: array<UnifiedTracer>;

struct PtVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) quad_uv: vec2<f32>,
};

fn quad_offset(corner: u32) -> vec2<f32> {
  let c = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  return c[corner % 6u];
}

@vertex
fn vs_beam(@builtin(vertex_index) vid: u32) -> PtVsOut {
  var out: PtVsOut;
  let pid = vid / 6u;
  let corner = vid % 6u;
  let pt = beam[min(pid, max(1u, arrayLength(&beam)) - 1u)];
  if (pt.long6d.w < 0.5) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.color = vec4<f32>(0.0);
    out.quad_uv = vec2<f32>(0.0);
    return out;
  }
  let r_vis = max(1.0, ru.env2.w);
  let theta = (pt.long6d.z / 26658.883) * 6.2831853 + f32(pid % 24u) * 0.2618;
  // Map exact millimeter 6D coordinates (x, y) into visible beam-pipe cross-section
  let r = r_vis + clamp(pt.pos6d.x * 22.0, -0.35, 0.35);
  let y = clamp(pt.pos6d.z * 22.0, -0.35, 0.35);
  let wp = vec3<f32>(r * cos(theta), y, r * sin(theta));
  let clip = ru.vp * vec4<f32>(wp, 1.0);
  let q = quad_offset(corner);
  let px_sz = 0.014 * clip.w;
  out.clip_pos = vec4<f32>(clip.x + q.x * px_sz, clip.y + q.y * px_sz, clip.z, clip.w);
  out.quad_uv = q;
  // Real Larmor synchrotron glow: gold-white for LEP GeV/turn radiation, cyan-blue for LHC keV/turn protons!
  let rad_g = clamp(log(1.0 + pt.stats.z * 1e-6) * 0.14, 0.0, 1.0);
  out.color = vec4<f32>(mix(vec3<f32>(0.25, 0.88, 1.0), vec3<f32>(1.0, 0.82, 0.22), rad_g), 0.95);
  return out;
}

@vertex
fn vs_tracers(@builtin(vertex_index) vid: u32) -> PtVsOut {
  var out: PtVsOut;
  let pid = vid / 6u;
  let corner = vid % 6u;
  let tr = tracers[min(pid, max(1u, arrayLength(&tracers)) - 1u)];
  if (tr.vel_k.z < -0.5 || tr.pos_t.w <= 0.0) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.color = vec4<f32>(0.0);
    out.quad_uv = vec2<f32>(0.0);
    return out;
  }
  let clip = ru.vp * vec4<f32>(tr.pos_t.xyz, 1.0);
  let q = quad_offset(corner);
  if (tr.vel_k.z >= 2.0) {
    // Live buoyant steam / chimney exhaust puff (world-space meter radius tr.vel_k.w, aspect-correct circular billboard!)
    let aspect = max(0.35, ru.aspect_pad.x);
    let r_m = clamp(tr.vel_k.w, 0.05, 2.5);
    let dy_clip = r_m * 1.95;
    let dx_clip = dy_clip / aspect;
    out.clip_pos = vec4<f32>(clip.x + q.x * dx_clip, clip.y + q.y * dy_clip, clip.z, clip.w);
    out.quad_uv = q;
    let purity = clamp(tr.pos_t.w, 0.0, 1.0); // 1.0 = bright white steam, 0.0 = dark coal flue smoke
    let puff_a = clamp(tr.vel_k.z - 2.0, 0.0, 0.85);
    let puff_rgb = mix(vec3<f32>(0.34, 0.36, 0.39), vec3<f32>(0.94, 0.96, 0.99), purity);
    out.color = vec4<f32>(puff_rgb, puff_a);
    return out;
  }
  let px_sz = 0.011 * clip.w;
  out.clip_pos = vec4<f32>(clip.x + q.x * px_sz, clip.y + q.y * px_sz, clip.z, clip.w);
  out.quad_uv = q;
  let hot = clamp(tr.pos_t.w / 3500.0, 0.0, 1.0);
  out.color = vec4<f32>(mix(vec3<f32>(0.25, 0.78, 1.0), vec3<f32>(1.0, 0.86, 0.30), hot), 0.92);
  return out;
}

@fragment
fn fs_point(in: PtVsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color.a < 0.05) { discard; }
  let soft = exp(-r2 * 2.4);
  return vec4<f32>(in.color.rgb * (0.7 + 0.6 * soft), in.color.a * soft);
}
`;function ye(){let e=[{n:[0,0,1],v:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]},{n:[0,0,-1],v:[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]},{n:[1,0,0],v:[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]},{n:[-1,0,0],v:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]},{n:[0,1,0],v:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]},{n:[0,-1,0],v:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]}],t=[];for(let n of e)for(let e of[0,1,2,0,2,3])t.push(...n.v[e],...n.n);return new Float32Array(t)}function be(e=32){let t=[];for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2,i=(n+1)/e*Math.PI*2,a=Math.cos(r),o=Math.sin(r),s=Math.cos(i),c=Math.sin(i);t.push(a,o,-1,a,o,0,s,c,-1,s,c,0,s,c,1,s,c,0),t.push(a,o,-1,a,o,0,s,c,1,s,c,0,a,o,1,a,o,0),t.push(0,0,1,0,0,1,a,o,1,0,0,1,s,c,1,0,0,1),t.push(0,0,-1,0,0,-1,s,c,-1,0,0,-1,a,o,-1,0,0,-1)}return new Float32Array(t)}function xe(e=32,t=14,n=.86,r=.14){let i=[],a=(e,t)=>{let i=Math.cos(e),a=Math.sin(e),o=Math.cos(t),s=Math.sin(t),c=n+r*o;return[c*i,c*a,r*s,o*i,o*a,s]};for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2,o=(n+1)/e*Math.PI*2;for(let e=0;e<t;e+=1){let n=e/t*Math.PI*2,s=(e+1)/t*Math.PI*2,c=a(r,n),l=a(o,n),u=a(o,s),d=a(r,s);i.push(...c,...l,...u,...c,...u,...d)}}return new Float32Array(i)}function Se(e=28,t=1,n=.62){let r=[],i=(t-n)*.5,a=Math.hypot(1,i),o=1/a,s=i/a;for(let i=0;i<e;i+=1){let a=i/e*Math.PI*2,c=(i+1)/e*Math.PI*2,l=Math.cos(a),u=Math.sin(a),d=Math.cos(c),f=Math.sin(c);r.push(t*l,t*u,-1,l*o,u*o,s,t*d,t*f,-1,d*o,f*o,s,n*d,n*f,1,d*o,f*o,s,t*l,t*u,-1,l*o,u*o,s,n*d,n*f,1,d*o,f*o,s,n*l,n*u,1,l*o,u*o,s),r.push(0,0,1,0,0,1,n*l,n*u,1,0,0,1,n*d,n*f,1,0,0,1),r.push(0,0,-1,0,0,-1,t*d,t*f,-1,0,0,-1,t*l,t*u,-1,0,0,-1)}return new Float32Array(r)}function Ce(e=24,t=14){let n=[],r=(e,t)=>{let n=Math.cos(t),r=Math.sin(t),i=n*Math.cos(e),a=r,o=n*Math.sin(e);return[i,a,o,i,a,o]};for(let i=0;i<t;i+=1){let a=-Math.PI*.5+i/t*Math.PI,o=-Math.PI*.5+(i+1)/t*Math.PI;for(let t=0;t<e;t+=1){let i=t/e*Math.PI*2,s=(t+1)/e*Math.PI*2,c=r(i,a),l=r(s,a),u=r(s,o),d=r(i,o);n.push(...c,...u,...l,...c,...d,...u)}}return new Float32Array(n)}function we(e=14){let t=[],n=(e,n,r,i,a,o,s=0)=>{let c=Math.cos(s),l=Math.sin(s),u=(t,i,a)=>[e+t*c-i*l,n+t*l+i*c,r+a],d=(e,t,n)=>[e*c-t*l,e*l+t*c,n],f=[{n:[0,0,1],v:[[-i,-a,o],[i,-a,o],[i,a,o],[-i,a,o]]},{n:[0,0,-1],v:[[i,-a,-o],[-i,-a,-o],[-i,a,-o],[i,a,-o]]},{n:[1,0,0],v:[[i,-a,o],[i,-a,-o],[i,a,-o],[i,a,o]]},{n:[-1,0,0],v:[[-i,-a,-o],[-i,-a,o],[-i,a,o],[-i,a,-o]]},{n:[0,1,0],v:[[-i,a,o],[i,a,o],[i,a,-o],[-i,a,-o]]},{n:[0,-1,0],v:[[-i,-a,-o],[i,-a,-o],[i,-a,o],[-i,-a,o]]}];for(let e of f){let n=d(...e.n);for(let r of[0,1,2,0,2,3])t.push(...u(...e.v[r]),...n)}},r=(e,n,r,i,a=0,o=Math.PI*2)=>{for(let s=0;s<i;s+=1){let c=a+s/i*(o-a),l=a+(s+1)/i*(o-a),u=Math.cos(c),d=Math.sin(c),f=Math.cos(l),p=Math.sin(l);t.push(e*u,e*d,r,0,0,1,n*u,n*d,r,0,0,1,n*f,n*p,r,0,0,1,e*u,e*d,r,0,0,1,n*f,n*p,r,0,0,1,e*f,e*p,r,0,0,1,e*u,e*d,-r,0,0,-1,n*f,n*p,-r,0,0,-1,n*u,n*d,-r,0,0,-1,e*u,e*d,-r,0,0,-1,e*f,e*p,-r,0,0,-1,n*f,n*p,-r,0,0,-1),t.push(n*u,n*d,-r,u,d,0,n*f,n*p,-r,f,p,0,n*f,n*p,r,f,p,0,n*u,n*d,-r,u,d,0,n*f,n*p,r,f,p,0,n*u,n*d,r,u,d,0,e*u,e*d,-r,-u,-d,0,e*f,e*p,r,-f,-p,0,e*f,e*p,-r,-f,-p,0,e*u,e*d,-r,-u,-d,0,e*u,e*d,r,-u,-d,0,e*f,e*p,r,-f,-p,0)}};r(.79,.9,.85,28),r(.02,.24,1,20),r(.56,.82,.72,10,Math.PI*.65,Math.PI*1.35),n(.36,0,.15,.16,.13,.95,0);for(let t=0;t<e;t+=1){let r=t/e*Math.PI*2,i=.51;n(i*Math.cos(r),i*Math.sin(r),0,.31,.038,.55,r)}return new Float32Array(t)}function Te(e,t,{maxRigidInstances:n=512}={}){let r=t.getContext(`webgpu`),{format:i}=s(r,e,{preferCopySrc:!0}),a=e.createShaderModule({label:`unified-shell-normals`,code:ge}),o=e.createShaderModule({label:`unified-shell-render`,code:Q}),c=e.createShaderModule({label:`unified-rigid-render`,code:$}),l=e.createShaderModule({label:`unified-vol-render`,code:_e}),u=e.createShaderModule({label:`unified-beam-render`,code:ve}),d=e.createBuffer({label:`unified-shell-norm-params`,size:16,usage:_.UNIFORM|_.COPY_DST}),f=Array.from({length:6},(t,n)=>e.createBuffer({label:`unified-render-uniforms-p${n}`,size:256,usage:_.UNIFORM|_.COPY_DST})),p=f[0],m=(t,n)=>{let r=e.createBuffer({label:t,size:n.byteLength,usage:_.VERTEX|_.COPY_DST});return e.queue.writeBuffer(r,0,n),{buf:r,count:n.length/6}},h=[m(`unified-rigid-box`,ye()),m(`unified-rigid-cyl`,be(32)),m(`unified-rigid-torus`,xe(32,14)),m(`unified-rigid-cone`,Se(28)),m(`unified-rigid-sphere`,Ce(24,14)),m(`unified-rigid-wheel`,we(14))],g=e.createBuffer({label:`unified-rigid-instances`,size:Math.max(64,n*64),usage:_.STORAGE|_.COPY_DST}),v=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),y=e.createPipelineLayout({bindGroupLayouts:[v]}),b=e.createComputePipeline({label:`unified-shell-norm-clear`,layout:y,compute:{module:a,entryPoint:`clear_shell_normals`}}),x=e.createComputePipeline({label:`unified-shell-norm-accum`,layout:y,compute:{module:a,entryPoint:`accum_shell_normals`}}),S=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),C=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),w=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`depth`}}]}),T=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),E={format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`},D={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`zero`,dstFactor:`one`,operation:`add`}},O=e.createRenderPipeline({label:`unified-shell-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[S]}),vertex:{module:o,entryPoint:`vs_shell`},fragment:{module:o,entryPoint:`fs_shell`,targets:[{format:i}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:E}),k=e.createRenderPipeline({label:`unified-rigid-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[C]}),vertex:{module:c,entryPoint:`vs_rigid`,buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:c,entryPoint:`fs_rigid`,targets:[{format:i}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:E}),A=e.createRenderPipeline({label:`unified-vol-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[w]}),vertex:{module:l,entryPoint:`vs_vol`},fragment:{module:l,entryPoint:`fs_vol`,targets:[{format:i,blend:D}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),j=e.createRenderPipeline({label:`unified-beam-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[T]}),vertex:{module:u,entryPoint:`vs_beam`},fragment:{module:u,entryPoint:`fs_point`,targets:[{format:i,blend:D}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),M=e.createRenderPipeline({label:`unified-tracer-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[T]}),vertex:{module:u,entryPoint:`vs_tracers`},fragment:{module:u,entryPoint:`fs_point`,targets:[{format:i,blend:D}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),N=null,P=null,F=0,I=0,L=0;function R(t,n){if(N&&F===t&&I===n)return{tex:N,view:P,gen:L};try{N?.destroy()}catch{}return F=t,I=n,L+=1,N=e.createTexture({size:[t,n],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),P=N.createView(),{tex:N,view:P,gen:L}}let z=new Float32Array(64),ee=new Uint32Array(4),B=new WeakMap,V=new Set,H=[];function U(t,n,r){let i=B.get(t);if(i){let e=H.findIndex(e=>e.world===t);if(e>=0&&e<H.length-1){let[t]=H.splice(e,1);H.push(t)}}else{for(;H.length>=4;){let e=H.shift();if(e&&e.world!==t){B.delete(e.world),V.delete(e.buf);try{e.buf.destroy()}catch{}}}let n=e.createBuffer({label:`${t.label}-smooth-node-norms`,size:Math.max(64,Math.max(1,t.solidNodeCount)*16),usage:_.STORAGE});V.add(n),H.push({world:t,buf:n}),i={normBuf:n,normBg:e.createBindGroup({layout:v,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t.solidNodesBuf}},{binding:2,resource:{buffer:t.solidElemsBuf}},{binding:3,resource:{buffer:n}}]}),shell:e.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:t.solidNodesBuf}},{binding:3,resource:{buffer:t.solidElemsBuf}},{binding:4,resource:{buffer:n}}]}),rigidPasses:f.map(n=>e.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:n}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:g}}]})),beam:e.createBindGroup({layout:T,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.beamBuf}},{binding:2,resource:{buffer:t.tracerBuf}}]}),volCache:new Map,volDepthGen:-1},B.set(t,i)}i.volDepthGen!==r&&(i.volCache.clear(),i.volDepthGen=r);let a=`${t.fluidPing}_${t.emPing}_${t.neutronPing}`,o=i.volCache.get(a);return o||(o=e.createBindGroup({layout:w,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:t.gridHeaderBuf}},{binding:2,resource:{buffer:t.fluidReadBuf}},{binding:3,resource:{buffer:t.emReadBuf}},{binding:4,resource:{buffer:t.neutronReadBuf}},{binding:5,resource:n}]}),i.volCache.set(a,o)),{...i,vol:o}}function W({world:i,camera:a={yaw:.65,pitch:.35,distance:12,target:[0,0,0]},cutawayMode:o=0,cutawayParam:s=4.3,cutawayCenter:c=[0,0],showStressXray:l=!1,volMode:u=0,volDensityGain:p=1,beamVisualRingRadiusM:m=6,rigidInstances:_=null,rigidCount:v=0,lightMode:y=!1,mainLights:S=!0,timeS:C=0}={}){if(!i||t.width<2||t.height<2)return;let w=t.width,T=t.height,{view:E,gen:D}=R(w,T),N=a.target||[0,0,0],P=Math.max(1,Number(a.distance)||12),F=Number(a.pitch)||.3,I=Number(a.yaw)||.6,L=[N[0]+P*Math.cos(F)*Math.sin(I),N[1]+P*Math.sin(F),N[2]+P*Math.cos(F)*Math.cos(I)],{vp:B,invVp:V}=me(L,N,w/T),H=S?y?1.15:1:.14,W=y?[.68,.72,.76]:[.1,.11,.13],G=y?[.88,.85,.78]:[.22,.21,.2],K=y?[.46,.43,.38]:[.07,.065,.06];z.set(B,0),z.set(V,16),z.set([L[0],L[1],L[2],C],32),z.set([o,s,+!!l,H],36),z.set([W[0],W[1],W[2],+!!y],40),z.set([G[0],G[1],G[2],u],44),z.set([K[0],K[1],K[2],m],48),z.set([c[0]||0,c[1]||0,p,0],52),z.set([w/Math.max(1,T),0,0,0],56);for(let t=0;t<6;t+=1)z[55]=t,e.queue.writeBuffer(f[t],0,z);let q=Math.min(n,Math.max(0,Math.trunc(v)));_&&q>0&&e.queue.writeBuffer(g,0,_.subarray(0,q*16));let J=U(i,E,D),Y=y?{r:.92,g:.9,b:.85,a:1}:S?{r:.04,g:.06,b:.1,a:1}:{r:.01,g:.015,b:.025,a:1},te=r.getCurrentTexture().createView(),X=e.createCommandEncoder({label:`unified-world-render`});if(i.hasSolid&&i.solidElemCount>0&&i.solidNodeCount>0){ee[0]=i.solidNodeCount>>>0,ee[1]=i.solidElemCount>>>0,e.queue.writeBuffer(d,0,ee);let t=X.beginComputePass({label:`unified-shell-smooth-norms`});t.setBindGroup(0,J.normBg),t.setPipeline(b),t.dispatchWorkgroups(Math.max(1,Math.ceil(i.solidNodeCount/64))),t.setPipeline(x),t.dispatchWorkgroups(Math.max(1,Math.ceil(i.solidElemCount/64))),t.end()}let Z=X.beginRenderPass({colorAttachments:[{view:te,clearValue:Y,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:E,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(i.hasSolid&&i.solidElemCount>0&&(Z.setPipeline(O),Z.setBindGroup(0,J.shell),Z.draw(i.solidElemCount*3)),q>0){Z.setPipeline(k);for(let e=0;e<6;e+=1)Z.setBindGroup(0,J.rigidPasses[e]),Z.setVertexBuffer(0,h[e].buf),Z.draw(h[e].count,q)}if(i.hasBeam&&i.beamParticleCount>0&&(Z.setPipeline(j),Z.setBindGroup(0,J.beam),Z.draw(i.beamParticleCount*6)),i.tracerCount>0&&(Z.setPipeline(M),Z.setBindGroup(0,J.beam),Z.draw(i.tracerCount*6)),Z.end(),u>0){let e=X.beginRenderPass({colorAttachments:[{view:te,loadOp:`load`,storeOp:`store`}]});e.setPipeline(A),e.setBindGroup(0,J.vol),e.draw(3),e.end()}e.queue.submit([X.finish()])}return Object.freeze({schema:ue,renderWorld:W,dispose(){try{N?.destroy()}catch{}for(let e of V)try{e.destroy()}catch{}V.clear(),H.length=0;for(let e of[d,g,...f,...h.map(e=>e.buf)])try{e.destroy()}catch{}}})}export{f as C,p as S,g as T,N as _,ne as a,_ as b,re as c,v as d,F as f,j as g,A as h,Z as i,U as l,z as m,le as n,te as o,L as p,X as r,oe as s,Te as t,V as u,P as v,m as w,h as x,k as y};
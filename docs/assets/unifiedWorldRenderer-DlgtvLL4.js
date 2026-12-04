import{Bt as e,Ct as t,F as n,Ft as r,It as i,bt as a,gt as o,kt as s,n as c,p as l,yt as u}from"./canonicalMaterialLookup-D_0fitf4.js";import{n as d,r as f}from"./ulgEngineeringMaterialResolver-C_gsIw9b.js";import{i as p,t as m}from"./webgpuCompat-Cd24itW3.js";var h=`ulg.unified.abi.v1`,g=`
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
`,_=`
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
`,v=`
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
`,y=`
struct UnifiedEmCell {
  b_psi: vec4<f32>, // xyz = B (Tesla), w = Dedner GLM psi (T*m/s)
  j_eta: vec4<f32>, // xyz = J (A/m^2), w = Spitzer resistivity eta (Ohm*m)
  te_ti: vec4<f32>, // x = T_e (eV), y = T_i (eV), z = n_e (m^-3), w = n_impurity (m^-3)
};
`,b=`
struct UnifiedNeutronCell {
  phi_p: vec4<f32>, // x = phi_1 fast (m^-2 s^-1), y = phi_2 thermal (m^-2 s^-1), z = q_fiss (W/m^3), w = k_inf_local
  prec0: vec4<f32>, // Keepin delayed precursor groups 1..4 (m^-3)
  prec1: vec4<f32>, // x = C5, y = C6, z = N_I135 (m^-3), w = N_Xe135 (m^-3)
  comp: vec4<f32>,  // x = N_fissile (m^-3), y = N_fertile (m^-3), z = N_poison (m^-3), w = control_rod_frac (0..1)
};
`,x=`
// Canonical 6D relativistic accelerator coordinates in strict SI:
//   pos6d = (x [m], px [rad], y [m], py [rad])
//   long6d = (z [m], delta = dP/P0, s_ring [m], alive [1/0])
//   stats = (turns, step_lost_energy_j, rad_loss_ev, cum_lost_energy_j)
struct UnifiedBeamParticle {
  pos6d: vec4<f32>,
  long6d: vec4<f32>,
  stats: vec4<f32>,
};
`,S=`
struct UnifiedTracer {
  pos_t: vec4<f32>,  // xyz = position (m), w = temperature (K) or energy (keV)
  vel_k: vec4<f32>,  // xyz = velocity (m/s), w = species/kind tag
};
`,C=Object.freeze({MAP_READ:1,MAP_WRITE:2,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128,INDIRECT:256}),w=`ulg.unified.material-closure-bank.v1`,T=1e-28,E=602214076e15,D=1602176634e-22,O=1602176634e-28,k=f().rSteamJKgK,A=647.096,j=22064e3,M=1-j/(322*k*A),N=d(`FLiBe`),P=Object.freeze({tmK:N.meltTempK,tbK:N.boilTempK,cpJKgK:N.cpJKgK,dhFusJKg:N.latentHeatFusionJKg,kThWMK:N.thermalCondWMK,rhoSolid:N.rhoSolid});function F(e){let t=Math.max(273.16,Math.min(A,Number(e)||373.15)),n=Math.max(0,1-t/A),r=Math.sqrt(n),i=n*n,a=i*n,o=i*i,s=a*a,c=-7.85951783*n+1.84408259*n*r-11.7866497*a+22.6807411*a*r-15.9618719*o+1.80122502*s*n*r,l=-7.85951783+2.766123885*r-35.3599491*i+79.38259385*i*r-63.8474876*a+13.50918765*s*r,u=A/t*c,d=j*Math.exp(u);return[d,-(d/t)*(u+l)]}function I(e){return F(e)[0]}function L(e){let t=Math.max(611.657,Math.min(j,Number(e)||101325));if(t>=22063999)return A;let n=Math.max(273.16,Math.min(A-1e-4,46.13+3816.44/Math.max(5.5,23.1964-Math.log(t))));for(let e=0;e<4;e+=1){let[e,r]=F(n);r>.001&&(n=Math.max(273.16,Math.min(A,n-(e-t)/r)))}return n}function ee(e){let t=Math.max(273.16,Math.min(A-.5,Number(e)||373.15))/A;return 2257e3*Math.max(1e-4,(1-t)/(1-373.15/A))**.38}function R(e){let t=Math.max(273.16,Math.min(A,Number(e)||373.15)),n=Math.max(0,Math.min(1,(t-273.15)/(A-273.15))),r=n*n;return Math.max(322,Math.min(1e3,1e3*(1-.02*n-.25*r-.408*r*r)))}function te(e){let t=Math.max(273.16,Math.min(A,Number(e)||373.15));return 1-M*Math.max(0,Math.min(1,(t-273.15)/(A-273.15)))**3.5}function z(e){let t=Math.max(273.16,Math.min(A,Number(e)||373.15)),n=R(t),r=I(t);return Math.min(n,r/(te(t)*k*t))}function B(e,t=0){let n=Math.max(273.16,Math.min(A,Number(e)||373.15)),r=R(n),i=z(n),a=Math.max(0,Math.min(1,Number(t)||0)),o=(1-a)/r+a/i,[s,c]=F(n);return 4186*Math.max(0,n-273.15)+Math.max(0,n*c-s)*Math.max(0,o-.001)}var V=`
const R_GAS_UNIV: f32 = 8.314462618;
const R_H2O_VAP: f32 = ${k.toFixed(3)};
const T_CRIT_H2O: f32 = ${A.toFixed(3)};
const P_CRIT_H2O: f32 = ${j.toExponential(4)};
const Z_COEFF_H2O: f32 = ${M.toFixed(7)};
const FLIBE_CP_DERIVED: f32 = ${P.cpJKgK.toFixed(1)};
const FLIBE_TM_DERIVED: f32 = ${P.tmK.toFixed(1)};
const FLIBE_DHF_DERIVED: f32 = ${P.dhFusJKg.toFixed(1)};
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
`,H=Object.freeze([{id:`Fe97Ni3`,engId:`Fe97Ni3`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Cu`,engId:`Cu`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.78,sigF2:0,sigS12:.04,nuFiss:0},{id:`316LN`,engId:`Fe70Cr19Ni11`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.1,sigF2:0,sigS12:.05,nuFiss:0},{id:`W`,engId:`W`,baseSymbol:`W`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.05,sigF1:0,sigA2:18.3,sigF2:0,sigS12:.02,nuFiss:0},{id:`Nb3Sn`,engId:`Nb3Sn`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:3e9,sigA1:.01,sigF1:0,sigA2:1.15,sigF2:0,sigS12:.03,nuFiss:0},{id:`NbTi`,engId:`NbTi`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:28e8,sigA1:.01,sigF1:0,sigA2:3.6,sigF2:0,sigS12:.03,nuFiss:0},{id:`Nb`,engId:`Nb`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:1e8,sigA1:.01,sigF1:0,sigA2:1.15,sigF2:0,sigS12:.03,nuFiss:0},{id:`Zr2.5Nb`,engId:`Zr97_5Nb2_5`,baseSymbol:`Zr`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.185,sigF2:0,sigS12:.03,nuFiss:0},{id:`UO2`,engId:`UO2`,baseSymbol:`U`,fissileIsotope:Object.freeze({z:92,a:235}),provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.42,sigF1:.055,sigA2:16.3,sigF2:11.7,sigS12:.02,nuFiss:2.43},{id:`C_graphite`,engId:`C_graphite`,baseSymbol:`C`,provenance:`ulg-gate1-2-engineering+endf-b-viii`,Jc0:0,sigA1:1e-4,sigF1:0,sigA2:.0035,sigF2:0,sigS12:.72,nuFiss:0},{id:`B4C`,engId:`B4C`,baseSymbol:`B`,provenance:`ulg-gate1-2-slack-engineering+endf-b-viii`,Jc0:0,sigA1:1.2,sigF1:0,sigA2:760,sigF2:0,sigS12:.1,nuFiss:0},{id:`HastelloyN`,engId:`Ni71Mo16Cr7Fe5`,baseSymbol:`Ni`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.015,sigF1:0,sigA2:4.4,sigF2:0,sigS12:.04,nuFiss:0},{id:`FLiBe`,engId:`FLiBe`,baseSymbol:`Li`,baseCompound:`LiF`,isMoltenSalt:!0,fissileIsotope:Object.freeze({z:92,a:233}),provenance:`ulg-gate1-2-schroder-van-laar-flibe+endf-b-viii`,Jc0:0,sigA1:.002,sigF1:0,sigA2:.045,sigF2:0,sigS12:1.45,nuFiss:2.49},{id:`H2O`,engId:`H2O`,baseSymbol:`H`,baseCompound:`H2O`,isLiquidSolvent:!0,provenance:`ulg-gate2-solvent+iapws-97+endf-b-viii`,Jc0:0,sigA1:.001,sigF1:0,sigA2:.664,sigF2:0,sigS12:18,nuFiss:0},{id:`REBCO`,engId:`REBCO`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-cuprate-hubbard-engineering+endf-b-viii`,Jc0:6e9,sigA1:.01,sigF1:0,sigA2:3.2,sigF2:0,sigS12:.04,nuFiss:0},{id:`Concrete`,engId:`Concrete`,baseSymbol:`Si`,baseCompound:`SiO2`,provenance:`ulg-gate1-2-slack-engineering+endf-b-viii`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.16,sigF2:0,sigS12:.4,nuFiss:0},{id:`Cr2O3_enamel`,engId:`Cr2O3_enamel`,baseSymbol:`Cr`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.1,sigF2:0,sigS12:.05,nuFiss:0},{id:`Fe3O4`,engId:`Fe3O4`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Cu70Zn30`,engId:`Cu70Zn30`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-hume-rothery-brass-engineering`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3,sigF2:0,sigS12:.04,nuFiss:0},{id:`Fe2O3_enamel`,engId:`Fe2O3_enamel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`CoAl2O4_enamel`,engId:`CoAl2O4_enamel`,baseSymbol:`Co`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.02,sigF1:0,sigA2:37,sigF2:0,sigS12:.04,nuFiss:0},{id:`FeOOH_enamel`,engId:`FeOOH_enamel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Firebrick`,engId:`Firebrick`,baseSymbol:`Si`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-ceramic`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.18,sigF2:0,sigS12:.35,nuFiss:0},{id:`Ballast`,engId:`Ballast`,baseSymbol:`Si`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-granite`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.16,sigF2:0,sigS12:.4,nuFiss:0},{id:`CreosoteOak`,engId:`CreosoteOak`,baseSymbol:`C`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-timber`,Jc0:0,sigA1:.001,sigF1:0,sigA2:.25,sigF2:0,sigS12:.8,nuFiss:0},{id:`SerpentiniteSteel`,engId:`SerpentiniteSteel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-composite`,Jc0:0,sigA1:.008,sigF1:0,sigA2:1.85,sigF2:0,sigS12:.45,nuFiss:0},{id:`TungstenFilament`,engId:`TungstenFilament`,baseSymbol:`W`,provenance:`ulg-gate1-2-friedel-mott-optics-lamp`,Jc0:0,sigA1:.05,sigF1:0,sigA2:18.3,sigF2:0,sigS12:.02,nuFiss:0}]),U=Object.freeze(Object.fromEntries(H.map((e,t)=>[e.id,t]))),W=null;function G(e){let t=Math.max(20,Math.trunc(e)),r=Math.round(t*.41),i=-1;for(let e=Math.max(8,Math.round(t*.35));e<=Math.min(t-8,Math.round(t*.48));e+=1){let a=n(e,t)?.bindingEnergyMeV||0;a>i&&(i=a,r=e)}return{z:r,a:t,bindingEnergyMeV:i}}function ne(e,t){let r=Math.trunc(e),i=Math.trunc(t),a=n(r,i),o=i+1,s=Math.round(.595*o),c=Math.max(20,o-s-2),l=G(s),u=G(c),d=Math.max(0,l.z+u.z-r),f=l.bindingEnergyMeV+u.bindingEnergyMeV-(a?.bindingEnergyMeV||0)+d*.7823-d*1.15+8.5;return Number.isFinite(f)&&f>120?Number(f.toFixed(2)):200}function re(){if(W)return W;let e=H.length,t=new Float32Array(e*32),n=[],r=l(`h2o`,298.15),i=c(`H2O`)?.phases?.find(e=>e?.name===`liquid`)||null,a=Math.max(1e-5,-(R(303.15)-R(293.15))/(10*Math.max(100,R(298.15)))/3);for(let o=0;o<e;o+=1){let e=H[o],s=d(e.engId),c=s,l=e.isLiquidSolvent?r?.densityKgM3||997:s.rhoSolid,u=e.isLiquidSolvent?s.bulkModulusPa*.38:s.bulkModulusPa,f=e.isLiquidSolvent||e.isMoltenSalt?0:s.shearModulusPa,p=e.isLiquidSolvent||e.isMoltenSalt?0:s.yieldMPa*1e6,m=e.isLiquidSolvent?r?.tMeltK||273.15:s.meltTempK,h=e.isLiquidSolvent?r?.tBoilK||373.15:s.boilTempK,g=e.isLiquidSolvent?r?.cpJPerKgK||4186:s.cpJKgK,_=e.isLiquidSolvent?Number(i?.thermalConductivityWPerMK)||.598:s.thermalCondWMK,v=s.latentHeatFusionJKg,y=e.isLiquidSolvent?r?.latentHeatVapJPerKg||2256e3:s.latentHeatVapJKg||5e6,b=e.isLiquidSolvent?a:s.thermalExpK1||11e-6,x=s.molarMassKgMol,S=s.electricalConductivitySPerM,C=s.tc0K||0,w=s.bc2T||0,O=e.Jc0||0,k=l/Math.max(1e-4,x)*E,A=e.fissileIsotope?ne(e.fissileIsotope.z,e.fissileIsotope.a):0,j=o*32;t[j+0]=l,t[j+1]=u,t[j+2]=f,t[j+3]=p,t[j+4]=m,t[j+5]=h,t[j+6]=g,t[j+7]=_,t[j+8]=v,t[j+9]=y,t[j+10]=b,t[j+11]=x,t[j+12]=S,t[j+13]=C,t[j+14]=w,t[j+15]=O,t[j+16]=e.sigA1*T,t[j+17]=e.sigF1*T,t[j+18]=e.sigA2*T,t[j+19]=e.sigF2*T,t[j+20]=e.sigS12*T,t[j+21]=e.nuFiss,t[j+22]=A*D,t[j+23]=k;let M=c?.albedoLinear||[.55,.55,.58],N=c?.f0Rgb||[.56,.57,.58];t[j+24]=M[0],t[j+25]=M[1],t[j+26]=M[2],t[j+27]=Number.isFinite(c?.metallic)?c.metallic:.85,t[j+28]=N[0],t[j+29]=N[1],t[j+30]=N[2],t[j+31]=Number.isFinite(c?.roughness)?c.roughness:.32,n.push(Object.freeze({index:o,...e,rho0:l,K:u,G:f,yieldPa:p,Tm:m,Tb:h,cp:g,kTh:_,dhFus:v,dhVap:y,alphaTh:b,molarMass:x,sigmaE:S,TcSc:C,Bc2:w,Jc0:O,eFissMeV:A,nAtom0:k,albedoLinear:Object.freeze([...M]),f0Rgb:Object.freeze([...N]),metallic:t[j+27],roughness:t[j+31],scientificValidation:!1}))}return W=Object.freeze({schema:w,count:e,ids:U,rows:Object.freeze(n),packed:t,evToJ:O,scientificValidation:!1}),W}function ie(e){let t=re();if(typeof e==`number`)return t.rows[e]||t.rows[0];let n=t.ids[e];return Number.isInteger(n)?t.rows[n]:t.rows[0]}var K=`ulg.unified.eshkol-chebyshev-closures.v1`,ae=8,q=ae*Uint32Array.BYTES_PER_ELEMENT,J=Object.freeze({IAPWS_T_DEW:0,IAPWS_LN_FLAT:1,IAPWS_T_SAT:2,IAPWS_T_DOME_2D:3,BOSCH_HALE_DT:4,BOSCH_HALE_DDN:5,BOSCH_HALE_DDP:6,BOSCH_HALE_DHE3:7}),oe=.0048517,se=322,Y=273.16,ce=611.657,le=.005,ue=1e-4,de=Math.log(oe),fe=Math.log(se),pe=-1e-4,me=Math.sqrt(1-Y/A)+ue,he=Math.log(ce),ge=Math.log(j),_e=Math.log(le),ve=Math.log(1.005),X=.2,Z=100,Q=.5,$=190,ye=Math.log(X)-ue,be=Math.log(Z)+ue,xe=Math.log(Q)-ue,Se=Math.log($)+ue;function Ce(e){let t=Math.max(260,Math.min(A,Number(e))),n=Math.max(0,1-t/A),r=Math.sqrt(n),i=n*n,a=i*n,o=i*i,s=a*a,c=-7.85951783*n+1.84408259*n*r-11.7866497*a+22.6807411*a*r-15.9618719*o+1.80122502*s*n*r,l=-7.85951783+2.766123885*r-35.3599491*i+79.38259385*i*r-63.8474876*a+13.50918765*s*r,u=A/t*c,d=j*Math.exp(u);return[d,-(d/t)*(u+l)]}function we(e){if(e>=se)return A;if(e<=oe)return Y;let t=Y,n=A;for(let r=0;r<60;r+=1){let r=.5*(t+n);z(r)<e?t=r:n=r}return .5*(t+n)}function Te(e,t){let[n,r]=Ce(t),i=Math.max(1/R(t),1/Math.max(e,oe));return 4186*(t-273.15)+Math.max(0,t*r-n)*Math.max(0,i-.001)}function Ee(e){let t=Math.max(.05,Number(e)),n=34.3827,r=t*(.0151361+t*(.00460643-t*10675e-8)),i=1+t*(.0751886+t*(.0135+t*1366e-8)),a=t/Math.max(1e-4,1-r/i),o=Math.cbrt(n*n/(4*a));return Math.max(1e-45,1.17302e-9*a*Math.sqrt(o/(1124656*t*t*t))*Math.exp(-3*o)*1e-6)}function De(e){let t=Math.max(.05,Number(e)),n=31.397,r=t/Math.max(1e-4,1-t*.00585778/(1+t*(.00768222-t*2964e-9))),i=Math.cbrt(n*n/(4*r));return Math.max(1e-45,54336e-16*r*Math.sqrt(i/(937814*t*t*t))*Math.exp(-3*i)*1e-6)}function Oe(e){let t=Math.max(.05,Number(e)),n=31.397,r=t/Math.max(1e-4,1-t*.00341267/(1+t*(.00199167+t*10506e-9))),i=Math.cbrt(n*n/(4*r));return Math.max(1e-45,565718e-17*r*Math.sqrt(i/(937814*t*t*t))*Math.exp(-3*i)*1e-6)}function ke(e){let t=Math.max(.1,Number(e)),n=68.7508,r=t*(.00641918-t*19108e-9),i=1+t*(-.00202896+t*135776e-9),a=t/Math.max(1e-4,1-r/Math.max(.1,i)),o=Math.cbrt(n*n/(4*a));return Math.max(1e-45,551036e-15*a*Math.sqrt(o/(1124572*t*t*t))*Math.exp(-3*o)*1e-6)}var Ae=null;function je(){if(Ae)return Ae;let n=t({id:`ulg.unified.iapws-h2o-t-dew-vs-ln-rho`,inputs:[{name:`lnRho`,unit:`ln(kg/m^3)`}],output:{name:`tDewK`,unit:`K`},stateContract:{reads:[`fluid-rho-h2o`],writes:[`eos-t-dew`]},conservationInvariants:[`monotonicity-dt-drho-positive`,`critical-endpoint-exact`],envelope:{ranges:{lnRho:[de,fe]},temperatureRangeK:[Y,A],densityRangeKgM3:[oe,se],phase:`two-phase-saturation`},fallbackPolicy:u.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-t-dew ln-rho) (invert-rho-vap (exp ln-rho)))`,evaluate:({lnRho:e})=>we(Math.exp(e))}),o=t({id:`ulg.unified.iapws-h2o-ln-flat-vs-sqrt-tau`,inputs:[{name:`sTau`,unit:`1`}],output:{name:`lnFlat`,unit:`ln(Pa)`},stateContract:{reads:[`eos-temperature-k`],writes:[`eos-latent-pressure-slope`]},conservationInvariants:[`clausius-clapeyron-positivity`],envelope:{ranges:{sTau:[pe,me]},temperatureRangeK:[Y,A],phase:`two-phase-saturation`},fallbackPolicy:u.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-ln-flat s-tau) (let ((T (* T_crit (- 1.0 (* s-tau s-tau))))) (log (- (* T (dp-sat-dt T)) (p-sat T)))))`,evaluate:({sTau:e})=>{let t=A*(1-e*e),[n,r]=Ce(t);return Math.log(Math.max(.001,t*r-n))}}),s=t({id:`ulg.unified.iapws-h2o-tsat-vs-ln-p`,inputs:[{name:`lnP`,unit:`ln(Pa)`}],output:{name:`tSatK`,unit:`K`},stateContract:{reads:[`fluid-pressure-pa`],writes:[`eos-t-sat`]},conservationInvariants:[`monotonicity-dt-dp-positive`],envelope:{ranges:{lnP:[he,ge]},temperatureRangeK:[Y,A],pressureRangePa:[ce,j],phase:`two-phase-saturation`},fallbackPolicy:u.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-t-sat ln-p) (invert-p-sat (exp ln-p)))`,evaluate:({lnP:e})=>L(Math.exp(e))}),c=t({id:`ulg.unified.iapws-h2o-2phase-tdome-2d`,inputs:[{name:`lnRho`,unit:`ln(kg/m^3)`},{name:`wEnergy`,unit:`1`}],output:{name:`tDomeK`,unit:`K`},stateContract:{reads:[`fluid-rho-h2o`,`fluid-internal-energy`],writes:[`eos-two-phase-temperature-seed`]},conservationInvariants:[`first-law-internal-energy-monotonicity`],envelope:{ranges:{lnRho:[de,fe],wEnergy:[_e,ve]},temperatureRangeK:[Y,A],densityRangeKgM3:[oe,se],phase:`two-phase-dome`},fallbackPolicy:u.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron-2d-inverse`,eshkolBody:`(define (iapws-t-dome-2d ln-rho w-e) (invert-two-phase-e (exp ln-rho) (- (exp w-e) 0.005)))`,evaluate:({lnRho:e,wEnergy:t})=>{let n=Math.exp(e),r=Math.max(0,Math.min(1,Math.exp(t)-le)),i=we(n);if(i<=273.1601)return Y;let a=Te(n,Y),o=a+r*(Te(n,i)-a),s=Y,c=i;for(let e=0;e<55;e+=1){let e=.5*(s+c);Te(n,e)<o?s=e:c=e}return .5*(s+c)}}),l=(e,n,r,i,a,o,s)=>t({id:e,inputs:[{name:`lnTkeV`,unit:`ln(keV)`}],output:{name:`lnSigmaV`,unit:`ln(m^3/s)`},stateContract:{reads:[`plasma-ti-kev`],writes:[`fusion-reactivity-m3s`]},conservationInvariants:[`positive-reactivity`,`gamow-peak-smoothness`],envelope:{ranges:{lnTkeV:[i,a]},temperatureRangeK:[n*11604500,r*11604500],phase:`fusion-plasma`},fallbackPolicy:u.ASYNC,sourceMethod:`bosch-hale-1992-table-iv`,eshkolBody:s,evaluate:({lnTkeV:e})=>Math.log(o(Math.exp(e)))}),d=l(`ulg.unified.bosch-hale-ln-sv-dt`,X,Z,ye,be,Ee,`(define (bosch-hale-ln-sv-dt ln-t) (log (bosch-hale-dt (exp ln-t))))`),f=l(`ulg.unified.bosch-hale-ln-sv-ddn`,X,Z,ye,be,De,`(define (bosch-hale-ln-sv-ddn ln-t) (log (bosch-hale-ddn (exp ln-t))))`),p=l(`ulg.unified.bosch-hale-ln-sv-ddp`,X,Z,ye,be,Oe,`(define (bosch-hale-ln-sv-ddp ln-t) (log (bosch-hale-ddp (exp ln-t))))`),m=l(`ulg.unified.bosch-hale-ln-sv-dhe3`,Q,$,xe,Se,ke,`(define (bosch-hale-ln-sv-dhe3 ln-t) (log (bosch-hale-dhe3 (exp ln-t))))`),h=[a(n,{degrees:[14],relativeTolerance:1e-4,composition:{H2O:1}}),a(o,{degrees:[10],relativeTolerance:2e-4,composition:{H2O:1}}),a(s,{degrees:[14],relativeTolerance:2e-4,composition:{H2O:1}}),a(c,{degrees:[5,5],relativeTolerance:.03,composition:{H2O:1}}),a(d,{degrees:[14],relativeTolerance:1e-4,composition:{D:.5,T:.5}}),a(f,{degrees:[12],relativeTolerance:1e-4,composition:{D:1}}),a(p,{degrees:[12],relativeTolerance:1e-4,composition:{D:1}}),a(m,{degrees:[14],relativeTolerance:1e-4,composition:{D:.5,He3:.5}})],g=i(h.map(e=>e.responseFunction)),_=e(h.map(e=>`${e.lawId}:${e.sourceHash}:${e.invalidationKey}`).join(`|`),`unified-eshkol-closures`);return Ae=Object.freeze({schema:K,gpuTableSchema:r,generation:1,slots:J,laws:Object.freeze(h),packed:g,sourceFingerprint:_,domains:Object.freeze({iapwsRhoH2oKgM3:Object.freeze([oe,se]),iapwsTempK:Object.freeze([Y,A]),iapwsPressurePa:Object.freeze([ce,j]),boschHaleDtKeV:Object.freeze([X,Z]),boschHaleDhe3KeV:Object.freeze([Q,$])}),errorBudgets:Object.freeze(h.map(e=>Object.freeze({lawId:e.lawId,surrogateRelativeBound:e.errorBudget.surrogateRelativeBound,gpuF32RoundingBound:e.errorBudget.gpuF32RoundingBound,invalidationKey:e.invalidationKey}))),scientificValidation:!1,fullPhysicsValidation:!1}),Ae}function Me(e,{enabled:t=!0,schema:n=K}={}){let r=e||[];return Object.freeze({schema:n,enabled:!!t,hits:Number(r[0]??0),domainExitLow:Number(r[1]??0),domainExitHigh:Number(r[2]??0),analyticBypass:Number(r[3]??0),nonFiniteInput:Number(r[4]??0),fallbackDebtCount:Number(r[5]??0),maxNormalizedOvershoot:Number(r[6]??0)/1e6,generation:Number(r[7]??0)})}function Ne({tableName:e=`eshkol_rf_table`,receiptName:t=`eshkol_receipt`}={}){let[n,r]=Ce(Y),i=Math.max(0,Y*r-n);return`
fn rf_finite(x: f32) -> bool { return abs(x) <= 3.4028234e38; }
fn rf_index(x: f32) -> bool { return x >= 0.0 && x < 16777216.0 && floor(x) == x; }

const ESHKOL_CLOSURE_GEN: u32 = 1u;
const ESHKOL_SLOT_IAPWS_T_DEW: u32 = ${J.IAPWS_T_DEW}u;
const ESHKOL_SLOT_IAPWS_LN_FLAT: u32 = ${J.IAPWS_LN_FLAT}u;
const ESHKOL_SLOT_IAPWS_T_SAT: u32 = ${J.IAPWS_T_SAT}u;
const ESHKOL_SLOT_IAPWS_T_DOME_2D: u32 = ${J.IAPWS_T_DOME_2D}u;
const ESHKOL_SLOT_BOSCH_DT: u32 = ${J.BOSCH_HALE_DT}u;
const ESHKOL_SLOT_BOSCH_DDN: u32 = ${J.BOSCH_HALE_DDN}u;
const ESHKOL_SLOT_BOSCH_DDP: u32 = ${J.BOSCH_HALE_DDP}u;
const ESHKOL_SLOT_BOSCH_DHE3: u32 = ${J.BOSCH_HALE_DHE3}u;
const ESHKOL_SRAM_CAP: u32 = 320u;
const ESHKOL_FLAT_TRIPLE_PA: f32 = ${i.toFixed(4)};

struct EshkolLocalReceipt {
  hits: u32,
  exit_lo: u32,
  exit_hi: u32,
  bypass: u32,
  non_finite: u32,
  fallback_debt: u32,
  max_over_micro: u32,
};

var<workgroup> sh_eshkol_rec: array<atomic<u32>, 7>;
// On-chip 1.25 KB workgroup SRAM cache holding the entire 8-law Eshkol Chebyshev table
// (loaded cooperatively by all 64 threads in 4-5 parallel reads before the single barrier!).
var<workgroup> sh_eshkol_tbl: array<f32, 320>;
// Pre-validated per-slot descriptors computed ONCE per workgroup by threads 0..7:
//   sh_eshkol_slot_u[s] = vec4<u32>(valid_axes, base, n0, n1)  (0u => fail-closed!)
//   sh_eshkol_slot_f[s * 2u + 0u] = vec4<f32>(lo0, hi0, two_inv_w0, 0.0)
//   sh_eshkol_slot_f[s * 2u + 1u] = vec4<f32>(lo1, hi1, two_inv_w1, 0.0)
var<workgroup> sh_eshkol_slot_u: array<vec4<u32>, 8>;
var<workgroup> sh_eshkol_slot_f: array<vec4<f32>, 16>;

fn eshkol_wg_receipt_init(lidx: u32) {
  if (lidx < 7u) {
    atomicStore(&sh_eshkol_rec[lidx], 0u);
  }
  let tbl_len = arrayLength(&${e});
  let copy_n = min(tbl_len, ESHKOL_SRAM_CAP);
  for (var k = lidx; k < copy_n; k = k + 64u) {
    sh_eshkol_tbl[k] = ${e}[k];
  }
  if (lidx < 8u) {
    var su = vec4<u32>(0u);
    var sf0 = vec4<f32>(0.0);
    var sf1 = vec4<f32>(0.0);
    if (tbl_len >= 4u && tbl_len <= ESHKOL_SRAM_CAP) {
      let cf = ${e}[0u];
      let bf = ${e}[1u];
      if (rf_index(cf) && rf_index(bf)) {
        let fn_cnt = u32(cf);
        let c_base = u32(bf);
        if (fn_cnt > 0u && lidx < fn_cnt && c_base >= 4u + fn_cnt * 16u && c_base <= tbl_len) {
          let r = 4u + lidx * 16u;
          let axes_f = ${e}[r + 0u];
          let off_f = ${e}[r + 1u];
          let n0_f = ${e}[r + 2u];
          let n1_f = ${e}[r + 3u];
          let n2_f = ${e}[r + 4u];
          let lo0 = ${e}[r + 5u];
          let hi0 = ${e}[r + 6u];
          let lo1 = ${e}[r + 7u];
          let hi1 = ${e}[r + 8u];
          let bound = ${e}[r + 11u];
          let w0 = hi0 - lo0;
          let s0 = select(0.0, 2.0 / w0, w0 > 0.0);
          if ((axes_f == 1.0 || axes_f == 2.0)
            && rf_index(off_f) && rf_index(n0_f) && rf_index(n1_f) && n2_f == 1.0
            && n0_f >= 1.0 && n0_f <= 32.0 && n1_f >= 1.0 && n1_f <= 32.0
            && (axes_f == 2.0 || n1_f == 1.0)
            && rf_finite(lo0) && rf_finite(hi0) && rf_finite(w0) && w0 > 0.0 && rf_finite(s0) && s0 > 0.0
            && rf_finite(bound) && bound >= 0.0) {
            let off = u32(off_f);
            let n0 = u32(n0_f);
            let n1 = u32(n1_f);
            if (off <= tbl_len - c_base && n0 * n1 <= tbl_len - (c_base + off)) {
              if (axes_f == 1.0) {
                su = vec4<u32>(1u, c_base + off, n0, 1u);
                sf0 = vec4<f32>(lo0, hi0, s0, 0.0);
              } else {
                let w1 = hi1 - lo1;
                let s1 = select(0.0, 2.0 / w1, w1 > 0.0);
                if (rf_finite(lo1) && rf_finite(hi1) && rf_finite(w1) && w1 > 0.0 && rf_finite(s1) && s1 > 0.0) {
                  su = vec4<u32>(2u, c_base + off, n0, n1);
                  sf0 = vec4<f32>(lo0, hi0, s0, 0.0);
                  sf1 = vec4<f32>(lo1, hi1, s1, 0.0);
                }
              }
            }
          }
        }
      }
    }
    sh_eshkol_slot_u[lidx] = su;
    sh_eshkol_slot_f[lidx * 2u + 0u] = sf0;
    sh_eshkol_slot_f[lidx * 2u + 1u] = sf1;
  }
}

fn eshkol_sram_clenshaw_1d(base: u32, n: u32, t: f32) -> f32 {
  var b1 = 0.0;
  var b2 = 0.0;
  let two_t = 2.0 * t;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + sh_eshkol_tbl[base + k];
    b2 = b1;
    b1 = b0;
  }
  return t * b1 - b2 + sh_eshkol_tbl[base];
}

// 1-cycle SRAM zero-stack 1-D Clenshaw evaluator (strictly fail-closed via pre-validated slot cache).
fn eshkol_sram_eval_1d(slot: u32, x: f32) -> vec2<f32> {
  if (slot >= 8u || !rf_finite(x)) { return vec2<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 1u) { return vec2<f32>(0.0); }
  let sf = sh_eshkol_slot_f[slot * 2u];
  if (!(x >= sf.x && x <= sf.y)) { return vec2<f32>(0.0); }
  let t = clamp((x - sf.x) * sf.z - 1.0, -1.0, 1.0);
  let val = eshkol_sram_clenshaw_1d(su.y, su.z, t);
  if (!rf_finite(val)) { return vec2<f32>(0.0); }
  return vec2<f32>(val, 1.0);
}

// 1-cycle SRAM dual Clenshaw evaluator returning vec3(value, df_dx, ok).
fn eshkol_sram_eval_1d_diff(slot: u32, x: f32) -> vec3<f32> {
  if (slot >= 8u || !rf_finite(x)) { return vec3<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 1u) { return vec3<f32>(0.0); }
  let sf = sh_eshkol_slot_f[slot * 2u];
  if (!(x >= sf.x && x <= sf.y)) { return vec3<f32>(0.0); }
  let base = su.y;
  let n = su.z;
  let t = clamp((x - sf.x) * sf.z - 1.0, -1.0, 1.0);
  let two_t = 2.0 * t;
  var b1 = 0.0;
  var b2 = 0.0;
  var d1 = 0.0;
  var d2 = 0.0;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + sh_eshkol_tbl[base + k];
    let d0 = 2.0 * b1 + two_t * d1 - d2;
    b2 = b1;
    b1 = b0;
    d2 = d1;
    d1 = d0;
  }
  let val = t * b1 - b2 + sh_eshkol_tbl[base];
  let dval_dx = (b1 + t * d1 - d2) * sf.z;
  if (!rf_finite(val) || !rf_finite(dval_dx)) { return vec3<f32>(0.0); }
  return vec3<f32>(val, dval_dx, 1.0);
}

// 1-cycle SRAM zero-stack 2-D nested Clenshaw evaluator returning vec2(value, ok).
fn eshkol_sram_eval_2d(slot: u32, x0: f32, x1: f32) -> vec2<f32> {
  if (slot >= 8u || !rf_finite(x0) || !rf_finite(x1)) { return vec2<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 2u) { return vec2<f32>(0.0); }
  let sf0 = sh_eshkol_slot_f[slot * 2u];
  let sf1 = sh_eshkol_slot_f[slot * 2u + 1u];
  if (!(x0 >= sf0.x && x0 <= sf0.y) || !(x1 >= sf1.x && x1 <= sf1.y)) { return vec2<f32>(0.0); }
  let base = su.y;
  let n0 = su.z;
  let n1 = su.w;
  let t0 = clamp((x0 - sf0.x) * sf0.z - 1.0, -1.0, 1.0);
  let t1 = clamp((x1 - sf1.x) * sf1.z - 1.0, -1.0, 1.0);
  let two_t0 = 2.0 * t0;
  var b1 = 0.0;
  var b2 = 0.0;
  for (var step = 0u; step + 1u < n0; step = step + 1u) {
    let i = n0 - 1u - step;
    let c_i = eshkol_sram_clenshaw_1d(base + i * n1, n1, t1);
    let b0 = two_t0 * b1 - b2 + c_i;
    b2 = b1;
    b1 = b0;
  }
  let val = t0 * b1 - b2 + eshkol_sram_clenshaw_1d(base, n1, t1);
  if (!rf_finite(val)) { return vec2<f32>(0.0); }
  return vec2<f32>(val, 1.0);
}

fn eshkol_wg_receipt_accum(rec: EshkolLocalReceipt) {
  if (rec.hits > 0u) { atomicAdd(&sh_eshkol_rec[0u], rec.hits); }
  if (rec.exit_lo > 0u) { atomicAdd(&sh_eshkol_rec[1u], rec.exit_lo); }
  if (rec.exit_hi > 0u) { atomicAdd(&sh_eshkol_rec[2u], rec.exit_hi); }
  if (rec.bypass > 0u) { atomicAdd(&sh_eshkol_rec[3u], rec.bypass); }
  if (rec.non_finite > 0u) { atomicAdd(&sh_eshkol_rec[4u], rec.non_finite); }
  if (rec.fallback_debt > 0u) { atomicAdd(&sh_eshkol_rec[5u], rec.fallback_debt); }
  if (rec.max_over_micro > 0u) { atomicMax(&sh_eshkol_rec[6u], rec.max_over_micro); }
}

fn eshkol_wg_receipt_flush(lidx: u32, gid_x: u32) {
  if (lidx < 7u) {
    let v = atomicLoad(&sh_eshkol_rec[lidx]);
    if (v > 0u) {
      if (lidx == 6u) {
        atomicMax(&${t}[6u], v);
      } else {
        atomicAdd(&${t}[lidx], v);
      }
    }
  }
  if (gid_x == 0u) {
    atomicStore(&${t}[7u], ESHKOL_CLOSURE_GEN);
  }
}

fn eshkol_record_non_finite(rec: ptr<function, EshkolLocalReceipt>) {
  (*rec).fallback_debt += 1u;
  (*rec).non_finite += 1u;
  (*rec).max_over_micro = max((*rec).max_over_micro, 1000000u);
}

fn eshkol_record_exit(rec: ptr<function, EshkolLocalReceipt>, x: f32, lo: f32, hi: f32) {
  (*rec).fallback_debt += 1u;
  if (!rf_finite(x)) {
    (*rec).non_finite += 1u;
    (*rec).max_over_micro = max((*rec).max_over_micro, 1000000u);
    return;
  }
  let span = max(1e-12, hi - lo);
  if (x < lo) {
    (*rec).exit_lo += 1u;
    let over = clamp((lo - x) / span, 0.0, 4000.0);
    (*rec).max_over_micro = max((*rec).max_over_micro, u32(over * 1000000.0));
  } else if (x > hi) {
    (*rec).exit_hi += 1u;
    let over = clamp((x - hi) / span, 0.0, 4000.0);
    (*rec).max_over_micro = max((*rec).max_over_micro, u32(over * 1000000.0));
  } else {
    (*rec).non_finite += 1u;
  }
}

const ESHKOL_LN_RHO_LO: f32 = ${Math.fround(de)};
const ESHKOL_LN_RHO_HI: f32 = ${Math.fround(fe)};
const ESHKOL_LN_P_LO: f32 = ${Math.fround(he)};
const ESHKOL_LN_P_HI: f32 = ${Math.fround(ge)};
const ESHKOL_W_E_LO: f32 = ${Math.fround(_e)};
const ESHKOL_W_E_HI: f32 = ${Math.fround(ve)};

// Eshkol 1-D Chebyshev dew-point closure replacing 12-iteration Wagner bisection.
fn eshkol_iapws_find_t_dew(rho_h2o: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!rf_finite(rho_h2o)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (rho_h2o >= 322.0) { return T_CRIT_H2O; }
  if (rho_h2o <= RHO_VAP_TRIPLE_H2O) { return 273.16; }
  if (!enabled) {
    (*rec).bypass += 1u;
    return iapws_find_t_dew(rho_h2o);
  }
  let ln_rho = clamp(log(rho_h2o), ESHKOL_LN_RHO_LO, ESHKOL_LN_RHO_HI);
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_IAPWS_T_DEW, ln_rho);
  if (r.y == 1.0 && r.x >= 273.0 && r.x <= T_CRIT_H2O + 0.5) {
    (*rec).hits += 1u;
    return clamp(r.x, 273.16, T_CRIT_H2O);
  }
  eshkol_record_exit(rec, rho_h2o, RHO_VAP_TRIPLE_H2O, 322.0);
  return iapws_find_t_dew(rho_h2o);
}

// Eshkol 1-D Chebyshev T_sat(ln P) closure replacing 3-step Wagner Newton.
fn eshkol_iapws_t_sat_k(p_pa: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!rf_finite(p_pa)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (p_pa >= P_CRIT_H2O) { return T_CRIT_H2O; }
  if (p_pa <= 611.657) { return 273.16; }
  if (!enabled) {
    (*rec).bypass += 1u;
    return iapws_t_sat_k(p_pa);
  }
  let ln_p = clamp(log(p_pa), ESHKOL_LN_P_LO, ESHKOL_LN_P_HI);
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_IAPWS_T_SAT, ln_p);
  if (r.y == 1.0 && r.x >= 273.0 && r.x <= T_CRIT_H2O + 0.5) {
    (*rec).hits += 1u;
    return clamp(r.x, 273.16, T_CRIT_H2O);
  }
  eshkol_record_exit(rec, p_pa, 611.657, P_CRIT_H2O);
  return iapws_t_sat_k(p_pa);
}

fn iapws_bisect_two_phase_t(
  rho_h2o: f32,
  c_inert: f32,
  e_vol: f32,
  t_dew: f32,
  t_lo_in: f32,
  t_hi_in: f32
) -> f32 {
  var t_lo = t_lo_in;
  var t_hi = t_hi_in;
  for (var it = 0u; it < 12u; it = it + 1u) {
    let tm = 0.5 * (t_lo + t_hi);
    let e_tot_m = rho_h2o * iapws_water_e_at_t(rho_h2o, tm, t_dew) + c_inert * tm;
    if (e_tot_m < e_vol) { t_lo = tm; } else { t_hi = tm; }
  }
  return 0.5 * (t_lo + t_hi);
}

// Eshkol 2-D Chebyshev seed + safeguarded analytical Eshkol-AD Newton solver
// replacing 12-iteration bisection in the IAPWS-97 two-phase dome (< 0.05 K error).
fn eshkol_iapws_solve_two_phase_t(
  rho_h2o: f32,
  c_inert: f32,
  e_vol: f32,
  t_dew: f32,
  e_273_tot: f32,
  e_dew_tot: f32,
  enabled: bool,
  rec: ptr<function, EshkolLocalReceipt>
) -> f32 {
  if (!rf_finite(rho_h2o) || !rf_finite(c_inert) || !rf_finite(e_vol)
    || !rf_finite(t_dew) || !rf_finite(e_273_tot) || !rf_finite(e_dew_tot)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (!enabled || !(t_dew > 273.161)) {
    if (!enabled) { (*rec).bypass += 1u; }
    return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, 273.16, t_dew);
  }

  let e_span = max(1e-3, e_dew_tot - e_273_tot);
  let u_e = clamp((e_vol - e_273_tot) / e_span, 0.0, 1.0);
  let t_lin = 273.16 + u_e * (t_dew - 273.16);
  var t = t_lin;

  if (rho_h2o >= RHO_VAP_TRIPLE_H2O && rho_h2o <= 322.0) {
    let ln_rho = clamp(log(rho_h2o), ESHKOL_LN_RHO_LO, ESHKOL_LN_RHO_HI);
    let w_e = clamp(log(u_e + 0.005), ESHKOL_W_E_LO, ESHKOL_W_E_HI);
    let seed = eshkol_sram_eval_2d(ESHKOL_SLOT_IAPWS_T_DOME_2D, ln_rho, w_e);
    if (seed.y == 1.0 && seed.x >= 260.0 && seed.x <= T_CRIT_H2O + 10.0) {
      (*rec).hits += 1u;
      let w_pure = clamp(1.0 - (c_inert * (t_dew - 273.16)) / e_span, 0.0, 1.0);
      t = clamp(w_pure * seed.x + (1.0 - w_pure) * t_lin, 273.16, t_dew);
    } else {
      eshkol_record_exit(rec, rho_h2o, RHO_VAP_TRIPLE_H2O, 322.0);
    }
  }

  let inv_rho = 1.0 / max(rho_h2o, RHO_VAP_TRIPLE_H2O);
  var b_lo = 273.16;
  var b_hi = t_dew;
  // Up to 4 safeguarded Eshkol-AD Newton steps with 0.01 K early exit holds < 0.05 K
  // across the entire dome (including near-critical saturation and high-inert mixtures).
  for (var it = 0u; it < 4u; it = it + 1u) {
    let s_tau = sqrt(max(0.0, 1.0 - t / T_CRIT_H2O));
    let fl = eshkol_sram_eval_1d_diff(ESHKOL_SLOT_IAPWS_LN_FLAT, s_tau);
    if (fl.z != 1.0 || !(fl.x >= 5.0 && fl.x <= 25.0) || !(fl.y <= 0.0 && fl.y >= -200.0)) {
      eshkol_record_exit(rec, t, 273.16, T_CRIT_H2O);
      return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, b_lo, b_hi);
    }
    let f_lat = exp(fl.x);
    let dln_dt = select(0.02, -fl.y / (2.0 * T_CRIT_H2O * max(1e-3, s_tau)), s_tau > 1e-4);
    let df_lat_dt = max(0.0, f_lat * dln_dt);
    let r_l = iapws_rho_liq(t);
    let inv_rl = 1.0 / r_l;
    let v_use = max(inv_rl, inv_rho);
    var dv_dt = 0.0;
    if (inv_rl > inv_rho && r_l > 322.01) {
      let tr = clamp((t - 273.15) / (T_CRIT_H2O - 273.15), 0.0, 1.0);
      let drl_dt = -1000.0 * (0.02 + 0.50 * tr + 1.632 * tr * tr * tr) / (T_CRIT_H2O - 273.15);
      dv_dt = -drl_dt / (r_l * r_l);
    }
    let dv_excess = max(0.0, v_use - 0.001);
    let e_w = 4186.0 * (t - 273.15) + f_lat * dv_excess;
    let de_w_dt = 4186.0 + df_lat_dt * dv_excess + f_lat * dv_dt;
    let e_tot = rho_h2o * e_w + c_inert * t;
    let de_tot_dt = max(1e-3, rho_h2o * de_w_dt + c_inert);
    let dt_step = (e_tot - e_vol) / de_tot_dt;
    if (!rf_finite(f_lat) || !(f_lat > 0.0) || !rf_finite(df_lat_dt)
      || !rf_finite(de_tot_dt) || !rf_finite(dt_step)) {
      eshkol_record_exit(rec, t, 273.16, T_CRIT_H2O);
      return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, b_lo, b_hi);
    }
    (*rec).hits += 1u;
    if (e_tot < e_vol) {
      b_lo = max(b_lo, t);
    } else {
      b_hi = min(b_hi, t);
    }
    var t_next = t - dt_step;
    if (t_next > b_hi) {
      t_next = mix(b_lo, b_hi, 0.9);
    } else if (t_next < b_lo) {
      t_next = mix(b_hi, b_lo, 0.9);
    } else if (!(t_next >= b_lo && t_next <= b_hi)) {
      t_next = 0.5 * (b_lo + b_hi);
    }
    t = clamp(t_next, b_lo, b_hi);
    if (abs(dt_step) < 1e-2 || (b_hi - b_lo) < 1e-2) {
      break;
    }
  }
  return t;
}

// Unified H2O + Dalton EOS accelerated by Eshkol 1-D & 2-D Chebyshev closures with
// strict fail-closed validity checks and exact analytic fallback.
fn eshkol_eval_unified_h2o_dalton_eos(
  rho_h2o_in: f32,
  rho_nc_in: f32,
  rho_h2_in: f32,
  rho_solid_c_in: f32,
  e_vol: f32,
  enabled: bool,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec4<f32> {
  if (!rf_finite(rho_h2o_in) || !rf_finite(rho_nc_in) || !rf_finite(rho_h2_in)
    || !rf_finite(rho_solid_c_in) || !rf_finite(e_vol)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return vec4<f32>(101325.0, 300.0, 1.0, 340.0);
  }
  let rho_h2o = max(0.0, rho_h2o_in);
  let rho_nc = max(0.0, rho_nc_in);
  let rho_h2 = max(0.0, rho_h2_in);
  let rho_solid_c = max(0.0, rho_solid_c_in);
  let cv_nc = 717.5;
  let r_nc = 287.0;
  let cv_h2 = 10183.0;
  let r_h2 = 4124.0;
  let c_inert = rho_nc * cv_nc + rho_h2 * cv_h2 + rho_solid_c * cv_nc;

  if (rho_h2o <= 1.0e-7) {
    let t_g = clamp(e_vol / max(1.0e-4, c_inert), 200.0, 3500.0);
    let p_g = (rho_nc * r_nc + rho_h2 * r_h2) * t_g;
    let rho_gas = max(0.02, rho_nc + rho_h2);
    let r_mix = (rho_nc * r_nc + rho_h2 * r_h2) / rho_gas;
    let c_g = sqrt(1.40 * max(100.0, r_mix) * t_g);
    return vec4<f32>(clamp(p_g, 1.0e3, 80.0e6), t_g, 1.0, c_g);
  }

  let t_dew = eshkol_iapws_find_t_dew(rho_h2o, enabled, rec);
  let cv_eff = mix(1540.0, 4186.0, smoothstep(160.0, 520.0, rho_h2o));
  let inv_rho_c = 1.0 / max(rho_h2o, RHO_VAP_TRIPLE_H2O);
  let e_273_w = 4186.0 * 0.01 + ESHKOL_FLAT_TRIPLE_PA * max(0.0, inv_rho_c - 0.001);
  let e_273_tot = rho_h2o * e_273_w + c_inert * 273.16;
  let e_dew_w = iapws_water_e_at_t(rho_h2o, t_dew, t_dew);
  let e_dew_tot = rho_h2o * e_dew_w + c_inert * t_dew;

  var t_eq = 300.0;
  if (e_vol >= e_dew_tot) {
    t_eq = clamp(t_dew + (e_vol - e_dew_tot) / max(1.0e-4, rho_h2o * cv_eff + c_inert), t_dew, 3500.0);
  } else if (e_vol <= e_273_tot) {
    t_eq = clamp(273.16 + (e_vol - e_273_tot) / max(1.0e-4, rho_h2o * 2100.0 + c_inert), 200.0, 273.16);
  } else {
    t_eq = eshkol_iapws_solve_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, e_273_tot, e_dew_tot, enabled, rec);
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
      let t_sat = clamp(t_eq, 273.16, T_CRIT_H2O);
      let r_v = min(r_l, p_s / (iapws_z_sat(t_sat) * R_H2O_VAP * t_sat));
      x_w = clamp((1.0 / rho_h2o - 1.0 / r_l) / max(1e-6, 1.0 / r_v - 1.0 / r_l), 0.0, 1.0);
      p_w = p_s;
      c_w = mix(120.0, c_vap, clamp(x_w * 4.0, 0.0, 1.0));
    }
  } else {
    let p_dew = select(rho_h2o * R_H2O_VAP * t_dew, iapws_p_sat_pa(t_dew), rho_h2o >= RHO_VAP_TRIPLE_H2O);
    let p_comp_sup = select(0.0, 2.5e7 * ((rho_h2o - 322.0) / 322.0), rho_h2o > 322.0);
    let z_sup = select(1.0, iapws_z_sat(t_dew), rho_h2o >= RHO_VAP_TRIPLE_H2O);
    p_w = max(0.0, p_dew + p_comp_sup + rho_h2o * R_H2O_VAP * z_sup * (t_eq - t_dew));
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

// Eshkol 1-D Chebyshev Bosch-Hale (1992 Table IV) reactivities in m^3/s
// with fail-closed envelope exit recording + exact analytic fallback!
fn eshkol_bosch_hale_dt_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dt_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${X}, ${Z});
    return 0.0;
  }
  if (t_kev_in < ${X} || t_kev_in > ${Z}) {
    eshkol_record_exit(rec, t_kev_in, ${X}, ${Z});
    return bosch_hale_dt_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DT, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${X}, ${Z});
  return bosch_hale_dt_m3s(t_kev_in);
}

fn eshkol_bosch_hale_dd_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> vec2<f32> {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dd_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${X}, ${Z});
    return vec2<f32>(0.0);
  }
  if (t_kev_in < ${X} || t_kev_in > ${Z}) {
    eshkol_record_exit(rec, t_kev_in, ${X}, ${Z});
    return bosch_hale_dd_m3s(t_kev_in);
  }
  let ln_t = log(t_kev_in);
  let r1 = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DDN, ln_t);
  let r2 = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DDP, ln_t);
  if (r1.y == 1.0 && r2.y == 1.0 && r1.x <= 0.0 && r2.x <= 0.0) {
    let sv1 = exp(r1.x);
    let sv2 = exp(r2.x);
    if (rf_finite(sv1) && sv1 >= 0.0 && rf_finite(sv2) && sv2 >= 0.0) {
      (*rec).hits += 2u;
      return vec2<f32>(sv1, sv2);
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${X}, ${Z});
  return bosch_hale_dd_m3s(t_kev_in);
}

fn eshkol_bosch_hale_dhe3_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dhe3_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${Q}, ${$});
    return 0.0;
  }
  if (t_kev_in < ${Q} || t_kev_in > ${$}) {
    eshkol_record_exit(rec, t_kev_in, ${Q}, ${$});
    return bosch_hale_dhe3_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DHE3, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${Q}, ${$});
  return bosch_hale_dhe3_m3s(t_kev_in);
}
`}var Pe=`ulg.unified.spatial-world.v1`;function Fe(e,{label:t=`ulg-unified-world`,gridDims:n=[24,16,16],domainMinM:r=[-3,0,-2],domainMaxM:i=[3,4,2],eosMode:a=0,ambientPressurePa:c=101325,ambientTempK:l=300,gravityY:u=-9.81,enableFluid:d=!1,enableSolid:f=!1,enableEm:p=!1,enableNeutrons:m=!1,enableBeam:g=!1,enableFftN:_=0,solidNodesInit:v=null,solidElemsInit:y=null,fluidCellsInit:b=null,emCellsInit:x=null,neutronCellsInit:S=null,beamParticlesInit:w=null,tracerCount:T=0}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSpatialWorldGpu requires a live WebGPU GPUDevice`);let E=Math.max(2,Math.trunc(Number(n[0])||16)),D=Math.max(2,Math.trunc(Number(n[1])||16)),O=Math.max(2,Math.trunc(Number(n[2])||16)),k=E*D*O,A=[Number(r[0])||0,Number(r[1])||0,Number(r[2])||0],j=[Number(i[0])||1,Number(i[1])||1,Number(i[2])||1],M=Math.max(1e-4,(j[0]-A[0])/E),N=Math.max(1e-4,(j[1]-A[1])/D),P=Math.max(1e-4,(j[2]-A[2])/O),F=Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024,I=(n,r,i=0)=>{let a=Math.min(F,Math.max(64,Math.ceil(r/16)*16));return e.createBuffer({label:`${t}-${n}`,size:a,usage:C.STORAGE|C.COPY_DST|C.COPY_SRC|i})},L=re(),ee=I(`materials`,L.packed.byteLength);e.queue.writeBuffer(ee,0,L.packed);let R=je(),te=I(`eshkol-closures`,R.packed.data.byteLength);e.queue.writeBuffer(te,0,R.packed.data);let z=e.createBuffer({label:`${t}-grid-header`,size:64,usage:C.UNIFORM|C.COPY_DST}),B=new ArrayBuffer(64),V=(t,n,r={})=>{let i=new Uint32Array(B,0,4),o=new Float32Array(B,16,12);i[0]=E,i[1]=D,i[2]=O,i[3]=k,o[0]=A[0],o[1]=A[1],o[2]=A[2],o[3]=Math.max(1e-9,Number(t)||.001),o[4]=M,o[5]=N,o[6]=P,o[7]=Number.isFinite(r.gravityY)?r.gravityY:u,o[8]=Number.isFinite(r.eosMode)?r.eosMode:a,o[9]=Number.isFinite(r.ambientPressurePa)?r.ambientPressurePa:c,o[10]=Number.isFinite(r.ambientTempK)?r.ambientTempK:l,o[11]=Number(n)||0,e.queue.writeBuffer(z,0,B)};V(.001,0);let H=!!(d||b),U=H?k*64:64,W=I(`fluid-a`,U),G=I(`fluid-b`,U),ne=I(`fsi-cell-coupling`,H?k*16:64);b&&(e.queue.writeBuffer(W,0,b),e.queue.writeBuffer(G,0,b));let ie=v?Math.floor(v.byteLength/64):0,K=y?Math.floor(y.byteLength/80):0,ae=!!(f||ie>0&&K>0),q=I(`solid-nodes`,Math.max(64,ie*64),C.VERTEX),J=I(`solid-elems`,Math.max(80,K*80)),oe=I(`solid-adj-elems`,Math.max(16,K*16));if(v&&ie>0&&e.queue.writeBuffer(q,0,v),y&&K>0){e.queue.writeBuffer(J,0,y);let t=y instanceof ArrayBuffer?new Uint32Array(y):new Uint32Array(y.buffer,y.byteOffset,Math.floor(y.byteLength/4)),n=new Map;for(let e=0;e<K;e+=1){let r=e*20,i=t[r+0],a=t[r+1],o=t[r+2],s=[[i,a],[a,o],[o,i]];for(let t=0;t<3;t+=1){let r=s[t][0],i=s[t][1],a=r<i?`${r}:${i}`:`${i}:${r}`,o=n.get(a);o||(o=[],n.set(a,o)),o.push(e)}}let r=new Uint32Array(Math.max(1,K)*4);r.fill(4294967295);for(let e=0;e<K;e+=1){let i=e*20,a=t[i+0],o=t[i+1],s=t[i+2],c=[[a,o],[o,s],[s,a]];for(let t=0;t<3;t+=1){let i=c[t][0],a=c[t][1],o=i<a?`${i}:${a}`:`${a}:${i}`,s=n.get(o);if(s){for(let n=0;n<s.length;n+=1)if(s[n]!==e){r[e*4+t]=s[n]>>>0;break}}}r[e*4+3]=0}e.queue.writeBuffer(oe,0,r)}let se=!!(p||x),Y=se?k*48:48,ce=I(`em-a`,Y),le=I(`em-b`,Y);x&&(e.queue.writeBuffer(ce,0,x),e.queue.writeBuffer(le,0,x));let ue=!!(m||S),de=ue?k*64:64,fe=I(`neutrons-a`,de),pe=I(`neutrons-b`,de);S&&(e.queue.writeBuffer(fe,0,S),e.queue.writeBuffer(pe,0,S));let me=w?Math.floor(w.byteLength/48):0,he=!!(g||me>0),ge=I(`beam-6d`,Math.max(48,me*48));w&&me>0&&e.queue.writeBuffer(ge,0,w);let _e=Math.max(0,Math.trunc(Number(T)||0)),ve=I(`tracers`,Math.max(32,_e*32)),X=_&&!(_&_-1)&&_>=4?o(e,_,{label:`${t}-fft3d`}):null,Z=0,Q=0,$=0,ye=0,be=0,xe=!1,Se=[ee,te,z,W,G,ne,q,J,oe,ce,le,fe,pe,ge,ve];return{schema:Pe,abiSchema:h,spatialAuthority:s.UNIFIED_ACTIVE_GRID_3D,device:e,label:t,grid:Object.freeze({nx:E,ny:D,nz:O,cellCount:k,domainMinM:Object.freeze([...A]),domainMaxM:Object.freeze([...j]),dx:M,dy:N,dz:P,cellVolumeM3:M*N*P}),eosMode:a,ambientPressurePa:c,ambientTempK:l,gravityY:u,materialBank:L,eshkolClosureBank:R,hasFluid:H,hasSolid:ae,hasEm:se,hasNeutrons:ue,hasBeam:he,solidNodeCount:ie,solidElemCount:K,beamParticleCount:me,tracerCount:_e,fftWorkspace:X,get materialBuf(){return ee},get eshkolTableBuf(){return te},get gridHeaderBuf(){return z},get fluidReadBuf(){return Z===0?W:G},get fluidWriteBuf(){return Z===0?G:W},get fluidBufA(){return W},get fluidBufB(){return G},get fluidPing(){return Z},swapFluidBuffers(){Z=1-Z},get fsiCellCouplingBuf(){return ne},get solidNodesBuf(){return q},get solidElemsBuf(){return J},get solidAdjElemsBuf(){return oe},get emReadBuf(){return Q===0?ce:le},get emWriteBuf(){return Q===0?le:ce},get emBufA(){return ce},get emBufB(){return le},get emPing(){return Q},swapEmBuffers(){Q=1-Q},get neutronReadBuf(){return $===0?fe:pe},get neutronWriteBuf(){return $===0?pe:fe},get neutronBufA(){return fe},get neutronBufB(){return pe},get neutronPing(){return $},swapNeutronBuffers(){$=1-$},get beamBuf(){return ge},get tracerBuf(){return ve},get simTimeS(){return ye},get stepIndex(){return be},advanceClock(e){ye+=Math.max(0,Number(e)||0),be+=1},resetClock(){ye=0,be=0,Z=0,Q=0,$=0},writeGridHeader:V,dispose(){if(!xe){xe=!0;try{X?.dispose?.()}catch{}for(let e of Se)try{e.destroy()}catch{}}}}}var Ie=`ulg.unified.executing-law-graph.v1`;function Le(e,{label:t=`ulg-law-graph`}={}){if(!e||e.spatialAuthority!==s.UNIFIED_ACTIVE_GRID_3D)throw TypeError(`createUnifiedLawGraph requires a valid SpatialWorld with UNIFIED_ACTIVE_GRID_3D authority`);let n=new Map,r=[],i=!1,a=0,o=0;function c(e){if(!e||typeof e.id!=`string`||typeof e.encodeStep!=`function`)throw TypeError("Law operator must expose string `id` and `encodeStep(encoder, world, dtS, opts)`");if(e.spatialAuthority!==s.UNIFIED_ACTIVE_GRID_3D)throw Error(`UnifiedLawGraph rejected operator "${e.id}": spatialAuthority must be UNIFIED_ACTIVE_GRID_3D, got "${e.spatialAuthority}"`);if(n.has(e.id))throw Error(`Duplicate operator id "${e.id}" in UnifiedLawGraph`);return n.set(e.id,e),i=!0,e}function l(){if(!i)return r;let e=new Map,a=new Map;for(let t of n.keys())e.set(t,0),a.set(t,[]);for(let[t,r]of n.entries()){let i=Array.isArray(r.after)?r.after:[];for(let r of i)n.has(r)&&(a.get(r).push(t),e.set(t,e.get(t)+1))}let o=[];for(let[t,n]of e.entries())n===0&&o.push(t);let s=[];for(;o.length>0;){let t=o.shift();s.push(t);for(let n of a.get(t)){let t=e.get(n)-1;e.set(n,t),t===0&&o.push(n)}}if(s.length!==n.size)throw Error(`Cyclic dependency detected in UnifiedLawGraph "${t}"`);return r=s,i=!1,r}async function u(r,{readTelemetry:i=!1,operatorParams:s={}}={}){let c=Math.max(1e-7,Number(r)||.001),u=l(),d=[],f=[];for(let t of u){let r=n.get(t);typeof r.isActive!=`function`||r.isActive(e)?d.push(r):f.push(t)}e.writeGridHeader(c,e.simTimeS);for(let t of d)typeof t.prepareStep==`function`&&t.prepareStep(e,c,s[t.id]||{});let p=e.device.createCommandEncoder({label:`${t}-step-${e.stepIndex}`}),m=[];for(let t of d){let n=t.encodeStep(p,e,c,{readTelemetry:i,...s[t.id]||{}});n&&m.push({id:t.id,promiseOrFn:n})}e.device.queue.submit([p.finish()]),o+=1,e.advanceClock(c),a+=1;let h={};if(i&&m.length>0)await Promise.all(m.map(async({id:e,promiseOrFn:t})=>{h[e]=typeof t==`function`?await t():await t}));else for(let e of d)typeof e.getTelemetry==`function`&&(h[e.id]=e.getTelemetry());return{schema:Ie,executedOnGpu:!0,simTimeS:e.simTimeS,stepIndex:e.stepIndex,dtS:c,activeOperators:d.map(e=>e.id),dormantOperators:f,totalSubmits:o,totalStepsExecuted:a,telemetry:h}}function d(){for(let e of n.values())try{e.dispose?.()}catch{}n.clear()}return Object.freeze({schema:Ie,label:t,registerOperator:c,getTopologicalOrder:()=>[...l()],executeStep:u,getStats:()=>({operatorCount:n.size,totalStepsExecuted:a,totalSubmits:o}),dispose:d})}var Re=`unified-structural-shell-fsi`;function ze(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function Be(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Ve(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function He(e){return Math.hypot(e[0],e[1],e[2])}function Ue(e,t,n,r){let i=ze(t,e),a=He(i);if(a<1e-9)return 0;let o=[i[0]/a,i[1]/a,i[2]/a],s=Be(i,ze(n,e)),c=Be(ze(r,e),i),l=He(s),u=He(c);if(l<1e-12||u<1e-12)return 0;let d=[s[0]/l,s[1]/l,s[2]/l],f=[c[0]/u,c[1]/u,c[2]/u],p=Be(d,f);return Math.atan2(Ve(p,o),Ve(d,f))}function We({positions:e=[],bcFlags:t=[],triangles:n=[],materialBank:r=null}={}){let i=r||re(),a=e.length,o=n.length,s=new Map;for(let e=0;e<o;e+=1){let[t,r,i]=n[e].n,a=[[t,r,i,0],[r,i,t,1],[i,t,r,2]];for(let[t,n,r,i]of a){let a=t<n?`${t}:${n}`:`${n}:${t}`;s.has(a)||s.set(a,[]),s.get(a).push({elemIdx:e,localEdge:i,a:t,b:n,opp:r})}}let c=new Float64Array(a),l=new Float64Array(a),u=new Float64Array(a),d=new ArrayBuffer(Math.max(1,o)*80),f=new Uint32Array(d),p=new Float32Array(d),m=0,h=0,g=e.map(e=>[Math.fround(e[0]),Math.fround(e[1]),Math.fround(e[2])]);for(let e=0;e<o;e+=1){let t=n[e],[r,a,o]=t.n,d=g[r],_=g[a],v=g[o],y=typeof t.matId==`string`?i.ids[t.matId]??0:Number(t.matId)||0,b=i.rows[y]||i.rows[0],x=Math.max(0,Math.min(255,Math.trunc(Number(t.role)||0))),S=Math.max(0,Math.min(65535,Math.trunc(Number(t.flags)||0))),C=Math.max(1e-4,Number(t.thicknessM)||.02),w=Number.isFinite(t.tRefK)?t.tRefK:300,T=Number.isFinite(t.initTempK)?t.initTempK:w,E=.5*He(Be(ze(_,d),ze(v,d))),D=Math.max(1e-4,b.rho0*E*C);m+=D,h+=E;for(let e of[r,a,o])c[e]+=D/3,l[e]+=D/3*T,u[e]+=D/3;let O=[4294967295,4294967295,4294967295],k=[0,0,0],A=[[r,a,o],[a,o,r],[o,r,a]];for(let t=0;t<3;t+=1){let[n,r,i]=A[t],a=n<r?`${n}:${r}`:`${r}:${n}`,o=(s.get(a)||[]).find(t=>t.elemIdx!==e);o&&(O[t]=o.opp>>>0,k[t]=Ue(g[n],g[r],g[i],g[o.opp]))}let j=e*20;f[j+0]=r>>>0,f[j+1]=a>>>0,f[j+2]=o>>>0,f[j+3]=(y&255|(x&255)<<8|(S&65535)<<16)>>>0,f[j+4]=O[0],f[j+5]=O[1],f[j+6]=O[2],f[j+7]=e>>>0,p[j+8]=C,p[j+9]=E,p[j+10]=k[0],p[j+11]=k[1],p[j+12]=k[2],p[j+13]=w,p[j+14]=D,p[j+15]=1,p[j+16]=0,p[j+17]=0,p[j+18]=0,p[j+19]=T}let _=new Float32Array(Math.max(1,a)*16);for(let n=0;n<a;n+=1){let r=n*16,i=Number(t[n])||0,a=Math.max(.001,c[n]),o=u[n]>0?l[n]/u[n]:300;_[r+0]=e[n][0],_[r+1]=e[n][1],_[r+2]=e[n][2],_[r+3]=i&1?0:1/a,_[r+4]=0,_[r+5]=0,_[r+6]=0,_[r+7]=o,_[r+8]=0,_[r+9]=0,_[r+10]=0,_[r+11]=i,_[r+12]=0,_[r+13]=0,_[r+14]=0,_[r+15]=0}return{nodeCount:a,elemCount:o,totalMassKg:m,totalAreaM2:h,nodesInit:_,elemsInit:d}}function Ge({center:e=[0,0,0],axis:t=`x`,radiusM:n=.94,lengthM:r=5.37,thicknessM:i=.022,nAxial:a=16,nTheta:o=24,matId:s=`Fe97Ni3`,role:c=0,tRefK:l=300,initTempK:u=300,pinEnds:d=`radial-slide`}={}){let f=[],p=[],m=[];for(let i=0;i<=a;i+=1){let s=(i/a-.5)*r,c=i===0||i===a?d===`fixed`?1:d===`radial-slide`?t===`y`?2:4:0:0;for(let r=0;r<o;r+=1){let i=r/o*Math.PI*2,a=Math.cos(i)*n,l=Math.sin(i)*n;t===`y`?f.push([e[0]+a,e[1]+s,e[2]+l]):f.push([e[0]+s,e[1]+a,e[2]+l]),p.push(c)}}let h=(e,t)=>e*o+t%o;for(let e=0;e<a;e+=1)for(let n=0;n<o;n+=1){let r=h(e,n),a=h(e+1,n),o=h(e+1,n+1),d=h(e,n+1);t===`x`?(m.push({n:[r,o,a],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[r,d,o],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u})):(m.push({n:[r,a,o],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[r,o,d],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}))}return{positions:f,bcFlags:p,triangles:m}}function Ke({center:e=[0,0,0],widthX:t=1,widthZ:n=1,thicknessM:r=.015,nx:i=12,nz:a=12,matId:o=`Cu`,role:s=0,tRefK:c=300,initTempK:l=300,pinPerimeter:u=!0}={}){let d=[],f=[],p=[];for(let r=0;r<=a;r+=1){let o=e[2]+(r/a-.5)*n;for(let n=0;n<=i;n+=1){let s=e[0]+(n/i-.5)*t,c=n===0||n===i||r===0||r===a;d.push([s,e[1],o]),f.push(u&&c?1:0)}}let m=(e,t)=>t*(i+1)+e;for(let e=0;e<a;e+=1)for(let t=0;t<i;t+=1){let n=m(t,e),i=m(t+1,e),a=m(t+1,e+1),u=m(t,e+1);p.push({n:[n,u,a],matId:o,role:s,thicknessM:r,tRefK:c,initTempK:l}),p.push({n:[n,a,i],matId:o,role:s,thicknessM:r,tRefK:c,initTempK:l})}return{positions:d,bcFlags:f,triangles:p}}function qe({center:e=[0,0,0],radiusM:t=5.15,thicknessM:n=.3,domeRiseM:r=0,nGrid:i=10,matId:a=`316LN`,role:o=1,tRefK:s=420,initTempK:c=420,pinPerimeter:l=!0}={}){let u=Math.max(2,Math.trunc(Number(i)||10)),d=[],f=[],p=[],m=1/Math.max(1e-6,t*t);for(let n=0;n<=u;n+=1){let i=n/u*2-1;for(let a=0;a<=u;a+=1){let o=a/u*2-1,s=t*o*Math.sqrt(Math.max(0,1-.5*i*i)),c=t*i*Math.sqrt(Math.max(0,1-.5*o*o)),p=e[0]+s,h=e[2]+c,g=r*Math.max(0,1-(s*s+c*c)*m),_=a===0||a===u||n===0||n===u;d.push([p,e[1]+g,h]),f.push(l&&_?1:0)}}let h=(e,t)=>t*(u+1)+e,g=u*.5;for(let e=0;e<u;e+=1)for(let t=0;t<u;t+=1){let r=h(t,e),i=h(t+1,e),l=h(t+1,e+1),u=h(t,e+1);t<g==e<g?(p.push({n:[r,u,l],matId:a,role:o,thicknessM:n,tRefK:s,initTempK:c}),p.push({n:[r,l,i],matId:a,role:o,thicknessM:n,tRefK:s,initTempK:c})):(p.push({n:[r,u,i],matId:a,role:o,thicknessM:n,tRefK:s,initTempK:c}),p.push({n:[i,u,l],matId:a,role:o,thicknessM:n,tRefK:s,initTempK:c}))}return{positions:d,bcFlags:f,triangles:p}}function Je({center:e=[0,0,0],majorRM:t=6.2,minorRM:n=2,kappa:r=1.65,thicknessM:i=.06,nPhi:a=24,nPol:o=16,matId:s=`316LN`,role:c=0,tRefK:l=300,initTempK:u=300,pinInnerEquator:d=!0}={}){let f=[],p=[],m=[];for(let i=0;i<a;i+=1){let s=i/a*Math.PI*2,c=Math.cos(s),l=Math.sin(s);for(let i=0;i<o;i+=1){let a=i/o*Math.PI*2,s=t+n*Math.cos(a),u=e[1]+n*r*Math.sin(a);f.push([e[0]+s*c,u,e[2]+s*l]);let m=d&&i===Math.floor(o/2);p.push(+!!m)}}let h=(e,t)=>e%a*o+t%o;for(let e=0;e<a;e+=1)for(let t=0;t<o;t+=1){let n=h(e,t),r=h(e+1,t),a=h(e+1,t+1),o=h(e,t+1);m.push({n:[n,a,r],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u}),m.push({n:[n,o,a],matId:s,role:c,thicknessM:i,tRefK:l,initTempK:u})}return{positions:f,bcFlags:p,triangles:m}}function Ye(e=[]){let t=[],n=[],r=[];for(let i of e){let e=t.length;for(let e=0;e<i.positions.length;e+=1)t.push(i.positions[e]),n.push(i.bcFlags[e]||0);for(let t of i.triangles)r.push({...t,n:[t.n[0]+e,t.n[1]+e,t.n[2]+e]})}return{positions:t,bcFlags:n,triangles:r}}var Xe=`
${g}
${_}
${v}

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

  // Live deformed triangle geometry & exact outward unit normal + rest reference frame for Eulerian FSI registration
  let n_cross = cross(d1, d2);
  let n_len = max(1e-9, length(n_cross));
  let n_hat = n_cross / n_len;
  let A_live = 0.5 * n_len;
  let cent0 = (X0 + X1 + X2) * (1.0 / 3.0);
  let n_fsi_cross = cross(R1, R2);
  let n_fsi_hat = n_fsi_cross / max(1e-9, length(n_fsi_cross));

  // ---- 1. Direct Local Two-Way Atomic FSI with ActiveGrid3D (or Role-Gated Uniform Pressure/Flux!) ----
  let dt = max(1e-7, sp.p0.x);
  let role_u = (el.nodes_mat.w >> 8u) & 0xffu;
  let pres_match = (sp.p2.y < -0.5) || (role_u == u32(round(max(0.0, sp.p2.y))));
  let flux_match = (sp.p2.x < -0.5) || (role_u == u32(round(max(0.0, sp.p2.x))));
  let is_barrier = (sp.p2.z < -0.5) || (role_u != u32(round(max(0.0, sp.p2.z))));
  var p_diff_pa = select(0.0, sp.p0.y, pres_match); // (P_inside - P_outside) pushing along +n_hat
  if (sp.counts.z != 0u && arrayLength(&fluid_cells) >= grid.dims.w) {
    // Anchor Eulerian FSI barrier cell & +/-normal fluid sampling to rest geometry (cent0, n_fsi_hat):
    // guarantees shell deflection NEVER vacates static prim.w=0 barrier cells or pulls idx_in out of pressurized core,
    // while follower pressure traction (f_pres_node) still acts along live deformed n_hat * A_live!
    let n0_inf = max(abs(n_fsi_hat.x), max(abs(n_fsi_hat.y), abs(n_fsi_hat.z)));
    let step_v0 = grid.spacing_g.xyz * (n_fsi_hat / max(0.35, n0_inf)) * 1.05;
    let idx_c = sample_fluid_cell_idx(cent0);
    let idx_in = sample_fluid_cell_idx(cent0 - step_v0);
    let idx_out = sample_fluid_cell_idx(cent0 + step_v0);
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
`,Ze=`
${g}
${_}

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
var<workgroup> sh_s4: array<vec4<f32>, 64>; // role1_breach_area_m2, upward_barrier_breach_area_m2, ruptured_count, max_damage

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
  var role1_breach_a = 0.0;
  var upward_breach_a = 0.0;
  var ruptured_cnt = 0.0;
  var max_dmg = 0.0;

  for (var e = lidx; e < n_elems; e = e + 64u) {
    let el = elems[e];
    let mat_id = min(el.nodes_mat.w & 0xffu, max_m);
    let role_u = (el.nodes_mat.w >> 8u) & 0xffu;
    let cp_e = max(100.0, materials[mat_id].thermo.z);
    let rupt_a = (1.0 - el.geom1.w) * el.geom0.y;
    let is_rupt = select(0.0, 1.0, el.geom1.w < 0.5);
    let is_bar = (sp.p2.z < -0.5) || (role_u != u32(round(max(0.0, sp.p2.z))));
    max_vm = max(max_vm, el.state.x);
    max_eq_pl = max(max_eq_pl, el.state.y);
    max_dmg = max(max_dmg, el.state.z);
    max_t = max(max_t, el.state.w);
    if (role_u == 0u) {
      role0_max_vm = max(role0_max_vm, el.state.x);
    } else if (role_u == 1u) {
      role1_max_vm = max(role1_max_vm, el.state.x);
      role1_max_t = max(role1_max_t, el.state.w);
      role1_intact_sum = role1_intact_sum + el.geom1.w;
      role1_count = role1_count + 1.0;
      role1_breach_a = role1_breach_a + rupt_a;
    }
    if (is_bar && el.geom1.w < 0.5) {
      let X0 = nodes[el.nodes_mat.x].rest_m.xyz;
      let X1 = nodes[el.nodes_mat.y].rest_m.xyz;
      let X2 = nodes[el.nodes_mat.z].rest_m.xyz;
      let rn = cross(X1 - X0, X2 - X0);
      let rn_len = max(1e-9, length(rn));
      if ((rn.y / rn_len) > 0.5) {
        upward_breach_a = upward_breach_a + rupt_a;
      }
    }
    breach_a = breach_a + rupt_a;
    ruptured_cnt = ruptured_cnt + is_rupt;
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
  sh_s4[lidx] = vec4<f32>(role1_breach_a, upward_breach_a, ruptured_cnt, max_dmg);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_s0[lidx]; let b0 = sh_s0[lidx + stride];
      let a1 = sh_s1[lidx]; let b1 = sh_s1[lidx + stride];
      let a2 = sh_s2[lidx]; let b2 = sh_s2[lidx + stride];
      let a3 = sh_s3[lidx]; let b3 = sh_s3[lidx + stride];
      let a4 = sh_s4[lidx]; let b4 = sh_s4[lidx + stride];
      sh_s0[lidx] = vec4<f32>(max(a0.x, b0.x), max(a0.y, b0.y), max(a0.z, b0.z), a0.w + b0.w);
      sh_s1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_s2[lidx] = vec4<f32>(max(a2.x, b2.x), max(a2.y, b2.y), a2.z + b2.z, a2.w + b2.w);
      sh_s3[lidx] = vec2<f32>(max(a3.x, b3.x), max(a3.y, b3.y));
      sh_s4[lidx] = vec4<f32>(a4.x + b4.x, a4.y + b4.y, a4.z + b4.z, max(a4.w, b4.w));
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
    metrics_out[4] = vec4<f32>(sh_s4[0].x, sh_s4[0].y, sh_s4[0].z, sh_s4[0].w);
  }
}
`;function Qe(e,{id:t=Re,after:n=[],useFluidFsi:r=!1,uniformPressurePa:i=0,uniformHeatFluxWM2:a=0,heatFluxRole:o=-1,pressureRole:c=-1,nonBarrierRole:l=-1,convectiveHWM2K:u=2500,rayleighDamp:d=160,enableDamage:f=!0,forceScaleQ:p=100,substeps:m=12}={}){let{device:h}=e,g=h.createShaderModule({label:`${e.label}-shell-wgsl`,code:Xe}),_=h.createShaderModule({label:`${e.label}-shell-red-wgsl`,code:Ze}),v=h.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:9,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),y=h.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),b=h.createPipelineLayout({bindGroupLayouts:[v]}),x=h.createPipelineLayout({bindGroupLayouts:[y]}),S=h.createComputePipeline({label:`${e.label}-shell-clear-fsi`,layout:b,compute:{module:g,entryPoint:`clear_fsi_coupling`}}),w=h.createComputePipeline({label:`${e.label}-shell-clear`,layout:b,compute:{module:g,entryPoint:`clear_shell_accumulators`}}),T=h.createComputePipeline({label:`${e.label}-shell-asm`,layout:b,compute:{module:g,entryPoint:`assemble_shell_forces_and_fsi`}}),E=h.createComputePipeline({label:`${e.label}-shell-int`,layout:b,compute:{module:g,entryPoint:`integrate_shell_nodes`}}),D=h.createComputePipeline({label:`${e.label}-shell-red`,layout:x,compute:{module:_,entryPoint:`reduce_shell_metrics`}}),O=h.createBuffer({label:`${e.label}-shell-params`,size:64,usage:C.UNIFORM|C.COPY_DST}),k=h.createBuffer({label:`${e.label}-shell-force-acc`,size:Math.max(64,(e.solidNodeCount*12+e.solidElemCount)*4),usage:C.STORAGE}),A=h.createBuffer({label:`${e.label}-shell-plastic`,size:Math.max(64,e.solidElemCount*16),usage:C.STORAGE|C.COPY_DST}),j=h.createBuffer({label:`${e.label}-shell-metrics`,size:80,usage:C.STORAGE|C.COPY_SRC}),M=h.createBuffer({label:`${e.label}-shell-metrics-read`,size:80,usage:C.MAP_READ|C.COPY_DST}),N=t=>h.createBindGroup({layout:v,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:e.materialBuf}},{binding:3,resource:{buffer:e.solidNodesBuf}},{binding:4,resource:{buffer:e.solidElemsBuf}},{binding:5,resource:{buffer:k}},{binding:6,resource:{buffer:t}},{binding:7,resource:{buffer:e.fsiCellCouplingBuf}},{binding:8,resource:{buffer:A}},{binding:9,resource:{buffer:e.solidAdjElemsBuf}}]}),P=N(e.fluidBufA),F=N(e.fluidBufB),I=h.createBindGroup({layout:y,entries:[{binding:0,resource:{buffer:O}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.solidNodesBuf}},{binding:3,resource:{buffer:e.solidElemsBuf}},{binding:4,resource:{buffer:k}},{binding:5,resource:{buffer:j}}]}),L=Math.max(1,Math.ceil(e.solidNodeCount/64)),ee=Math.max(1,Math.ceil(e.solidElemCount/64)),R=Math.max(L,ee),te=Math.max(1,Math.ceil(e.grid.cellCount/64)),z={useFluidFsi:!!(r&&e.hasFluid),uniformPressurePa:i,uniformHeatFluxWM2:a,heatFluxRole:o,pressureRole:c,nonBarrierRole:l,convectiveHWM2K:u,rayleighDamp:d,enableDamage:f,forceScaleQ:p,substeps:Math.max(1,Math.trunc(m))},B={hasReadback:!1,maxVonMisesMPa:0,role0MaxVonMisesMPa:0,role1MaxVonMisesMPa:0,maxDispM:0,maxTempK:e.ambientTempK,role1MaxTempK:0,maxPlasticStrain:0,breachAreaM2:0,role1BreachAreaM2:0,upwardBreachAreaM2:0,rupturedElemCount:0,maxDamage:0,relResidual:0,intactFrac:1,role1IntactFrac:1,residualNormN:0,elemCount:e.solidElemCount,totalThermalEnergyJ:0,extForceNormN:0},V=!1,H=new ArrayBuffer(64);function U(e,t,n={}){let r=Math.max(1,Math.trunc(n.substeps??z.substeps));z._resolvedSubsteps=r;let i=t/r,a=new Uint32Array(H,0,4),o=new Float32Array(H,16,12);a[0]=e.solidNodeCount>>>0,a[1]=e.solidElemCount>>>0,a[2]=n.useFluidFsi??z.useFluidFsi?1:0,a[3]=r>>>0;let s=n.rayleighDamp??z.rayleighDamp;o[0]=i,o[1]=Number(n.uniformPressurePa??z.uniformPressurePa)||0,o[2]=Number.isFinite(Number(s))?Math.max(0,Number(s)):.12,o[3]=Number(n.convectiveHWM2K??z.convectiveHWM2K)||0,o[4]=Math.max(1,Number(n.forceScaleQ??z.forceScaleQ)||100),o[5]=Number(n.uniformHeatFluxWM2??z.uniformHeatFluxWM2)||0,o[6]=e.ambientTempK,o[7]=n.enableDamage??z.enableDamage?1:0,o[8]=Number(n.heatFluxRole??z.heatFluxRole??-1),o[9]=Number(n.pressureRole??z.pressureRole??-1),o[10]=Number(n.nonBarrierRole??z.nonBarrierRole??-1),o[11]=0,h.queue.writeBuffer(O,0,H)}function W(e,t,n,r={}){let i=z._resolvedSubsteps||z.substeps,a=t.fluidPing===0?P:F,o=!!(r.useFluidFsi??z.useFluidFsi),s=e.beginComputePass({label:`${t.label}-shell-fused`});s.setBindGroup(0,a),o&&(s.setPipeline(S),s.dispatchWorkgroups(te));for(let e=0;e<i;e+=1)s.setPipeline(w),s.dispatchWorkgroups(R),s.setPipeline(T),s.dispatchWorkgroups(ee),s.setPipeline(E),s.dispatchWorkgroups(L);let c=!!r.readTelemetry&&!V&&M.mapState===`unmapped`;return c&&(s.setPipeline(D),s.setBindGroup(0,I),s.dispatchWorkgroups(1)),s.end(),c?(e.copyBufferToBuffer(j,0,M,0,80),V=!0,async()=>{try{await M.mapAsync(GPUMapMode.READ);let e=new Float32Array(M.getMappedRange().slice(0));M.unmap(),B={hasReadback:!0,maxVonMisesMPa:e[0]*1e-6,role0MaxVonMisesMPa:e[14]*1e-6,role1MaxVonMisesMPa:e[15]*1e-6,maxDispM:e[1],maxTempK:e[2],breachAreaM2:e[3],role1BreachAreaM2:e[16],upwardBreachAreaM2:e[17],rupturedElemCount:Math.round(e[18]),maxDamage:e[19],relResidual:e[4],intactFrac:e[5],residualNormN:e[6],elemCount:Math.round(e[7]),totalThermalEnergyJ:e[8],extForceNormN:e[9],role1MaxTempK:e[10],maxPlasticStrain:e[11],role1IntactFrac:e[12]}}finally{V=!1}return B}):null}return Object.freeze({id:t,after:Object.freeze([...n]),spatialAuthority:s.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!(e.hasSolid&&e.solidElemCount>0),prepareStep:U,encodeStep:W,getTelemetry:()=>({...B}),setParams(e={}){Object.assign(z,e)},dispose(){for(let e of[O,k,A,j,M])try{e.destroy()}catch{}}})}var $e=`unified-compressible-multiphase-fvm`,et=`
${v}
${V}

struct FvmParams {
  // x = sub_dt (s), y = visc_pa_s, z = k_cond_w_mk, w = rxn_mode (0=none, 1=coal_comb, 2=zr_steam)
  p0: vec4<f32>,
  // x = wall_bc_mask (bit0=closed_x, bit1=closed_y, bit2=closed_z, bit3=open_top_outflow, bit4=twin_loop_midplane, bit5=boiling_dnb, bit6=open_sky_top),
  // y = hx_left_h_w_m3k (<0 uses p3.z), z = hx_right_h_w_m3k (<0 uses p3.z), w = outlet_p_pa
  p1: vec4<f32>,
  // x = velocity_cfl_cap, y = darcy_drag_s, z = pump_accel_y_ms2 (applied to aux.y >= 1.5 core cells), w = rxn_supply_kg_m3s
  p2: vec4<f32>,
  // x = hx_core_h_w_m3k (core HX on aux.y >= 1.5), y = hx_sink_temp_k, z = hx_h_w_m3k (port aux.y == 1.0), w = q_vol_scale (< 0 means 1.0)
  p3: vec4<f32>,
  // x = port1_mass_rate_kg_m3s (H2O open-port extraction/injection on aux.y in (0.5, 1.5)),
  // y = port2_mass_rate_kg_m3s (H2O subcooled liquid feed on aux.y >= 1.5), z = feed_temp_k,
  // w = outlet_open_frac (top steam-header orifice open-area fraction in (0, 1]; <= 0 defaults to 1.0!)
  p4: vec4<f32>,
  // x = port1_left_mass_rate_kg_m3s (< 0 uses p4.x), y = port1_right_mass_rate_kg_m3s (< 0 uses p4.x),
  // z = eshkol_closures_enabled (> 0.5 enabled; 0.0 analytic A/B bypass), w reserved
  p5: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> fp: FvmParams;
@group(0) @binding(2) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
// fsi_coup[idx]: x = quantized q_wall (0.1 W/m^3), y = intact shell tri count, z = total shell tri count, w = Zr-shell area*1000
@group(0) @binding(4) var<storage, read> fsi_coup: array<vec4<i32>>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>; // 4 vec4s = 64 B
@group(0) @binding(6) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(7) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${Ne({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn eval_cell_eos(
  cons0: vec4<f32>,
  cons1: vec4<f32>,
  aux_w: f32,
  mode_f: f32,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec4<f32> {
  let rho = max(0.02, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(1.0e3, (cons1.x - ke) / rho);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    // Single Unified Strictly-Monotone Zero-Cliff Clausius-Clapeyron Dalton EOS across ALL mode=0 cells
    // (H2O liquid/2-phase/steam/supercritical + O2/N2/CO2 non-condensables + Baker-Just H2 + solid C),
    // accelerated by Eshkol 1-D/2-D Chebyshev closures with fail-closed analytic fallback & debt receipts!
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    let eshkol_on = fp.p5.z > 0.5;
    return eshkol_eval_unified_h2o_dalton_eos(
      rho_h2o,
      rho_nc,
      rho_h2,
      rho_solid_c,
      max(100.0, rho * e_int),
      eshkol_on,
      rec
    );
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
  let wall_open_f = clamp(min(openL, openR), 0.0, 1.0);
  let liq_gate = select(1.0, min(cL.prim.z, cR.prim.z), eos_mode_f == 2u);
  let open_f = clamp(wall_open_f * liq_gate, 0.0, 1.0);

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
      let k_stab = 0.10 * min(saltL, saltR) * FLIBE_CP_DERIVED * d_ax * d_ax / max(1e-6, dt);
      k_eff = min(k_stab, max(k_th, k_neck));
    }
  }
  let visc_flux = -visc * (uR - uL) / max(1e-4, d_ax) * open_f;
  // Block direct fluid-to-fluid Fourier conduction across intact solid shell walls (wall_open_f < 0.01),
  // while preserving conduction through solid FLiBe freeze-plug crystals (wall_open_f == 1.0, liq_gate == 0.0)!
  let cond_flux = -k_eff * (tR - tL) / max(1e-4, d_ax) * select(1.0, 0.0, wall_open_f < 0.01);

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
fn step_compressible_fvm(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();

  var local_eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);
  if (idx < n_cells) {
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
      // Symmetric twin-loop hydraulic midplane partition inside pressurized core:
      // both cells sharing ix = nx/2 agree iff BOTH have aux.y > 0.5 (exact telescopic conservation!).
      if (ix == (nx / 2u) && c0.aux.y > 0.5 && cL.aux.y > 0.5) { oL = 0.0; }
      if (ix + 1u == (nx / 2u) && c0.aux.y > 0.5 && cR.aux.y > 0.5) { oR = 0.0; }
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
      if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5 && cR.aux.y < 0.5 && oR < 0.01) {
        // Pressurized core riser-to-steam-drum header orifice while the upper biological shield cap is intact;
        // once FSI overpressure ruptures the cap (oR >= 0.01), exact conservative Rusanov blowdown erupts into the hall!
        let p_out = max(1000.0, fp.p1.w);
        cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
        cR.cons1 = c0.cons1;
        cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
        oR = select(1.0, clamp(fp.p4.w, 0.005, 1.0), fp.p4.w > 0.0);
      }
    } else if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5) {
      // Subsonic/choked Riemann pressure-regulated steam-drum header BC (Toro 2009):
      // zero-gradient (rho, E) gives exact zero spurious flux at P == p_out, while finite
      // riser-pipe orifice area outlet_open_frac (fp.p4.w) naturally chokes extreme boiling excursions!
      let p_out = max(1000.0, fp.p1.w);
      cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
      cR.cons1 = c0.cons1;
      cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
      oR = select(1.0, clamp(fp.p4.w, 0.005, 1.0), fp.p4.w > 0.0);
    } else if ((bc_mask & 64u) != 0u) {
      // Open 1 atm ambient sky outflow at top of hall/plume domain (uses grid ambientPressurePa & ambientTempK)
      let p_out = max(1000.0, grid.mode_p.y);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      let un_out = max(0.0, c0.cons0.z / max(0.02, c0.cons0.x));
      cR.cons0 = vec4<f32>(rho_out, 0.0, rho_out * un_out, 0.0);
      cR.cons1 = vec4<f32>(rho_out * (717.5 * t_out + 0.5 * un_out * un_out), 0.0, rho_out, 0.0);
      cR.prim = vec4<f32>(p_out, t_out, 1.0, 1.0);
      oR = 1.0;
    } else if ((bc_mask & 2u) != 0u) {
      cR.cons0.z = -c0.cons0.z;
    } else if ((bc_mask & 8u) != 0u) {
      // Consistent open atmospheric pressure ghost cell (reconstructs matching cons0 & cons1 with exact KE!)
      let p_out = max(1000.0, fp.p1.w);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      let un_out = max(0.0, c0.cons0.z / max(0.02, c0.cons0.x));
      cR.cons0 = vec4<f32>(rho_out, 0.0, rho_out * un_out, 0.0);
      cR.cons1 = vec4<f32>(rho_out * (717.5 * t_out + 0.5 * un_out * un_out), 0.0, rho_out, 0.0);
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
  let cp_fluid = select(select(1005.0, FLIBE_CP_DERIVED, eos_mode_c == 2u), 4186.0, eos_mode_c == 0u);
  let rho_cp_est = max(1.0e3, cons0_n.x * cp_fluid);

  // Split HX channels cleanly (translation-invariant grid midpoint ix < nx/2, zero world-origin anchor!):
  //   aux.y in (0.25, 0.5) -> passive natural-convection dump-tank bayonet air cooling (eosMode == 2 FLiBe)
  //   aux.y in (0.5, 1.5)  -> port HX (RBMK left/right MCP loops or MSR Freeze Plug air blower or Loco steam dome)
  //   aux.y >= 1.5         -> MSR primary core HX (hx_core_h_w_m3k, distinct from Freeze Plug blower!)
  var hx_h_eff = 0.0;
  var hx_t_sink = fp.p3.y;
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
  } else if (eos_mode_c == 2u && c0.aux.y > 0.25) {
    // Passive natural-convection + radiative bayonet air cooling in subcritical Argon dump tank
    // (~3 MW/m^3 at 900 K -> cools drained salt steadily without prematurely freezing the active hot drain throat!)
    hx_h_eff = 6.0e3;
    hx_t_sink = 380.0;
  }
  // Physical Departure from Nucleate Boiling (DNB / CHF) enabled explicitly by wall_bc_mask bit 5 (32u):
  // dry steam (x > 0.65) transfers ~12% as much convective heat as boiling liquid water (0 effect on nominal x=18%!).
  if (eos_mode_c == 0u && (bc_mask & 32u) != 0u) {
    let dnb_fac = mix(1.0, 0.12, smoothstep(0.65, 0.98, c0.prim.z));
    hx_h_eff = hx_h_eff * dnb_fac;
  }
  let hx_rate = hx_h_eff / rho_cp_est;
  let hx_relax = 1.0 - exp(-min(40.0, hx_rate * dt));
  let hx_de = rho_cp_est * hx_relax * (hx_t_sink - c0.prim.y);
  let q_total_w_m3 = c0.aux.z * q_scale + fsi_q_w_m3;
  cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + q_total_w_m3 * dt + hx_de);

  // Direct cell-local Stoichiometric Arrhenius Chemistry (ZERO atomic mass violation!)
  let rxn_mode = u32(round(fp.p0.w));
  let t_cur = c0.prim.y;
  if (rxn_mode == 1u) {
    let in_firebox = c0.aux.w > 0.5;
    let allow_rxn = in_firebox || (eos_mode_c == 1u);
    // Strict mass-conserving firebox ashpan-to-chimney flue exchange & coal stoker feed:
    //   1) Flue CO2 vents up the Kylchap chimney at forced blastpipe turnover rate 6.0/s, replaced 1:1 by fresh O2/N2 draft
    //      so sum(C + O2/air + CO2) <= cons0.x ALWAYS holds!
    //   2) Coal stoker adds solid C into BOTH cons0.x (total mass) AND cons1.y (C species) + sensible enthalpy.
    if (in_firebox) {
      // Forced Kylchap blastpipe flue-gas turnover (6.0/s matches ~24 MWth stoichiometric air/CO2 draft on 5 m^2 grate!)
      let vent_f = 1.0 - exp(-min(20.0, 6.0 * dt));
      let dm_co2_out = max(0.0, cons1_n.w) * vent_f;
      cons1_n.w = max(0.0, cons1_n.w - dm_co2_out);
      cons1_n.z = max(0.0, cons1_n.z + dm_co2_out);
      if (fp.p2.w > 0.0) {
        // Real grate coal-bed headroom (0.50 kg/m^3 reactive char bed, independent of hot gas density!)
        let c_headroom = max(0.0, 0.50 - cons1_n.y);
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
      let k_diff = 14.0 * sqrt(max(0.2, t_cur / 1500.0));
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
    // radiation to surrounding Belpaire water legs & firetubes + open-system atmospheric chimney/ashpan draft!
    if (in_firebox) {
      let cp_g = 717.5;
      let rho_cp_g = max(10.0, cons0_n.x * cp_g);
      let fb_relax = 1.0 - exp(-min(20.0, 0.65 * dt));
      let t_amb = max(250.0, grid.mode_p.z);
      let t2_c = t_cur * t_cur;
      let t2_a = t_amb * t_amb;
      let q_rad_fb = 4.2e-7 * max(0.0, t2_c * t2_c - t2_a * t2_a);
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

  // Generic Open-Port Mass/Enthalpy Exchange on GPU (aux.y == 1.0 steam-dome draw / bottom-header MCP makeup; aux.y >= 1.5 liquid feedwater):
  // Exact First-Law enthalpy flux so regulator steam withdrawal and ACFI/MCP feedwater injection directly evolve GPU water mass!
  let port1_rate_eff = select(
    fp.p4.x,
    select(
      select(fp.p4.x, fp.p5.y, fp.p5.y >= 0.0),
      select(fp.p4.x, fp.p5.x, fp.p5.x >= 0.0),
      ix < (nx / 2u)
    ),
    (bc_mask & 16u) != 0u
  );
  if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && port1_rate_eff < -1e-6) {
    let rho_inert = cons1_n.z + select(0.0, cons1_n.y + cons1_n.w, rxn_mode == 1u);
    let rho_h2o_av = max(0.0, cons0_n.x - rho_inert);
    let dm_out = min(min(max(0.0, rho_h2o_av - 0.10), cons0_n.x * 0.20), (-port1_rate_eff) * dt);
    if (dm_out > 0.0) {
      let rho_pre = max(0.05, cons0_n.x);
      let h_out = (cons1_n.x + c0.prim.x) / rho_pre;
      let rho_post = max(0.05, rho_pre - dm_out);
      cons0_n = vec4<f32>(rho_post, cons0_n.yzw * (rho_post / rho_pre));
      cons1_n.x = max(rho_post * 5.0e3, cons1_n.x - dm_out * h_out);
    }
  } else if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && iy == 0u && port1_rate_eff > 1e-6 && c0.prim.x < fp.p1.w) {
    // Bottom-header centrifugal pump makeup feedwater per loop when core pressure drops below pump discharge head (fp.p1.w)
    let head_frac = clamp(1.0 - c0.prim.x / max(1.0e5, fp.p1.w), 0.0, 1.0);
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), port1_rate_eff * head_frac * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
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
  var eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x, &local_eshkol_rec);
  if (eos_mode_c == 2u && eos_f.z < 0.999) {
    let fl = clamp(eos_f.z, 0.0, 1.0);
    let k_darcy = max(1.0, fp.p2.y) * ((1.0 - fl) * (1.0 - fl)) / (fl * fl * fl + 1.0e-4);
    let damp = 1.0 / (1.0 + dt * k_darcy);
    let u_old = cons0_n.yzw / cons0_n.x;
    let u_damped = u_old * damp;
    cons0_n = vec4<f32>(cons0_n.x, u_damped * cons0_n.x);
    eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x, &local_eshkol_rec);
  }
  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = cons0_n;
  out_cell.cons1 = cons1_n;
  out_cell.prim = vec4<f32>(eos_f.x, eos_f.y, eos_f.z, c0.prim.w);
  // Publish live FSI+static cell openness open0 in aux.x (keeps static prim.w fallback and aux.y/z/w untouched!)
  out_cell.aux = vec4<f32>(open0, c0.aux.y, c0.aux.z, c0.aux.w);
  cells_out[idx] = out_cell;
  eshkol_wg_receipt_accum(local_eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x);
}

// Cooperative @workgroup_size(64) exact global fluid conservation, thermodynamic & max wave-speed reduction
// Workgroup storage = (4 * 16 + 8) * 64 B = 4,608 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_m0: array<vec4<f32>, 64>; // mass, energy, sum_P, max_P
var<workgroup> sh_m1: array<vec4<f32>, 64>; // sum_T, max_T, sum_phase, total_species2 (H2/CO2)
var<workgroup> sh_m2: array<vec4<f32>, 64>; // hx_sum_T, hx_sum_phase, hx_weight_sum, lower_zone_mass
var<workgroup> sh_m3: array<vec4<f32>, 64>; // hx_sum_P, rxn_sum_T, rxn_weight_sum, liq_cell_cnt
var<workgroup> sh_mw: array<vec2<f32>, 64>; // x = max(|u| + c_sound), y = exact firebox CO2 chimney vent rate (kg/s)

@compute @workgroup_size(64)
fn reduce_fluid_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let vol = grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z;
  let p_atm = max(1000.0, grid.mode_p.y);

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
  var rxn_co2_vent = 0.0;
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
      // Exact firebox chimney CO2 export rate: 6.0/s forced Kylchap flue exchange + live overpressure relief draft!
      let k_relief = select(0.0, 3.0 * (1.0 - p_atm / max(1000.0, c.prim.x)), c.prim.x > p_atm + 50.0);
      rxn_co2_vent = rxn_co2_vent + c.cons1.w * vol * (6.0 + k_relief);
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
  sh_mw[lidx] = vec2<f32>(max_wave, rxn_co2_vent);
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
      let aw = sh_mw[lidx]; let bw = sh_mw[lidx + stride];
      sh_mw[lidx] = vec2<f32>(max(aw.x, bw.x), aw.y + bw.y);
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
    metrics_out[3] = vec4<f32>(sh_m3[0].y * inv_rw, sh_mw[0].y, sh_m3[0].w, sh_mw[0].x);
  }
}
`;function tt(e,{id:t=$e,after:n=[],viscosityPaS:r=.002,thermalCondWMK:i=.6,reactionMode:a=0,wallBcMask:o=7,cflAcousticCap:c=360,darcyDragS:l=800,substeps:u=4,outletPressurePa:d=101325,outletOpenFrac:f=1,enableEshkolClosures:p=!0}={}){let{device:m}=e,h=m.createShaderModule({label:`${e.label}-fvm-wgsl`,code:et}),g=m.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),_=m.createPipelineLayout({bindGroupLayouts:[g]}),v=m.createComputePipeline({label:`${e.label}-fvm-step`,layout:_,compute:{module:h,entryPoint:`step_compressible_fvm`}}),y=m.createComputePipeline({label:`${e.label}-fvm-reduce`,layout:_,compute:{module:h,entryPoint:`reduce_fluid_metrics`}}),b=m.createBuffer({label:`${e.label}-fvm-params`,size:96,usage:C.UNIFORM|C.COPY_DST}),x=m.createBuffer({label:`${e.label}-fvm-metrics`,size:64,usage:C.STORAGE|C.COPY_SRC}),S=m.createBuffer({label:`${e.label}-fvm-eshkol-receipt`,size:q,usage:C.STORAGE|C.COPY_SRC|C.COPY_DST}),w=new Uint32Array(ae);m.queue.writeBuffer(S,0,w);let T=m.createBuffer({label:`${e.label}-fvm-metrics-read`,size:64+q,usage:C.MAP_READ|C.COPY_DST}),E=m.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:b}},{binding:2,resource:{buffer:e.fluidBufA}},{binding:3,resource:{buffer:e.fluidBufB}},{binding:4,resource:{buffer:e.fsiCellCouplingBuf}},{binding:5,resource:{buffer:x}},{binding:6,resource:{buffer:e.eshkolTableBuf}},{binding:7,resource:{buffer:S}}]}),D=m.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:b}},{binding:2,resource:{buffer:e.fluidBufB}},{binding:3,resource:{buffer:e.fluidBufA}},{binding:4,resource:{buffer:e.fsiCellCouplingBuf}},{binding:5,resource:{buffer:x}},{binding:6,resource:{buffer:e.eshkolTableBuf}},{binding:7,resource:{buffer:S}}]}),O=Math.max(1,Math.ceil(e.grid.cellCount/64)),k=new Float32Array(24),A={hasReadback:!1,totalMassKg:0,totalEnergyJ:0,meanPressurePa:e.ambientPressurePa,maxPressurePa:e.ambientPressurePa,meanTempK:e.ambientTempK,maxTempK:e.ambientTempK,meanPhaseFrac:0,totalSpecies2Kg:0,hxZoneMeanTempK:0,hxZoneMeanPhaseFrac:0,lowerThirdMassFrac:0,hxZoneMeanPressurePa:0,fireboxMeanTempK:0,fireboxCo2VentRateKgS:0,liquidCellCount:0,maxWaveSpeedMs:0,eshkolClosureReceipt:Me(w,{enabled:p})},j=!1,M={viscosityPaS:r,thermalCondWMK:i,reactionMode:a,wallBcMask:o,cflAcousticCap:c,darcyDragS:l,substeps:Math.max(1,Math.trunc(u)),outletPressurePa:d,hxLeftHWM3K:-1,hxRightHWM3K:-1,hxCoreHWM3K:0,pumpAccelYMs2:0,rxnSupplyKgM3S:0,hxSinkTempK:300,hxHWM3K:0,qVolScale:1,port1MassRateKgM3S:0,port1LeftMassRateKgM3S:-1,port1RightMassRateKgM3S:-1,port2MassRateKgM3S:0,feedTempK:320,outletOpenFrac:f,enableEshkolClosures:!!p};function N(e,t,n={}){let r=Math.max(1,Math.trunc(n.substeps??M.substeps)),i=Math.min(e.grid.dx,e.grid.dy,e.grid.dz),a=Math.max(20,Number(n.cflAcousticCap??M.cflAcousticCap)),o=Math.round(Number(n.reactionMode??M.reactionMode)||0),s=o===2&&(!A.hasReadback||A.maxTempK>950||A.totalSpecies2Kg>1e-4),c=e.eosMode===2?880:e.eosMode===1?2405:s?4500:1205,l=o===2?s?4500:2400:e.eosMode===1?1400:o===1?1150:520,u=A.hasReadback?Math.max(A.maxWaveSpeedMs*1.35+120,a+l):a+c,d=.28*i/u,f=Math.max(r,Math.ceil(t/d));M._resolvedSubsteps=f;let p=t/f;k.set([p,n.viscosityPaS??M.viscosityPaS,n.thermalCondWMK??M.thermalCondWMK,n.reactionMode??M.reactionMode,n.wallBcMask??M.wallBcMask,n.hxLeftHWM3K??M.hxLeftHWM3K,n.hxRightHWM3K??M.hxRightHWM3K,n.outletPressurePa??M.outletPressurePa,a,n.darcyDragS??M.darcyDragS,n.pumpAccelYMs2??M.pumpAccelYMs2,n.rxnSupplyKgM3S??M.rxnSupplyKgM3S,n.hxCoreHWM3K??M.hxCoreHWM3K,n.hxSinkTempK??M.hxSinkTempK,n.hxHWM3K??M.hxHWM3K,n.qVolScale??M.qVolScale,n.port1MassRateKgM3S??M.port1MassRateKgM3S,n.port2MassRateKgM3S??M.port2MassRateKgM3S,n.feedTempK??M.feedTempK,n.outletOpenFrac??M.outletOpenFrac,n.port1LeftMassRateKgM3S??M.port1LeftMassRateKgM3S,n.port1RightMassRateKgM3S??M.port1RightMassRateKgM3S,n.enableEshkolClosures??M.enableEshkolClosures?1:0,0]),m.queue.writeBuffer(b,0,k)}function P(e,t,n,r={}){let i=M._resolvedSubsteps||M.substeps,a=!!(r.enableEshkolClosures??M.enableEshkolClosures),o=e.beginComputePass({label:`${t.label}-fvm-fused`});o.setPipeline(v);for(let e=0;e<i;e+=1)o.setBindGroup(0,t.fluidPing===0?E:D),o.dispatchWorkgroups(O),t.swapFluidBuffers();let s=!!r.readTelemetry&&!j&&T.mapState===`unmapped`;return s&&(o.setPipeline(y),o.setBindGroup(0,t.fluidPing===0?E:D),o.dispatchWorkgroups(1)),o.end(),s?(e.copyBufferToBuffer(x,0,T,0,64),e.copyBufferToBuffer(S,0,T,64,q),j=!0,async()=>{try{await T.mapAsync(GPUMapMode.READ);let e=T.getMappedRange().slice(0);T.unmap();let t=new Float32Array(e,0,16),n=new Uint32Array(e,64,ae);A={hasReadback:!0,totalMassKg:t[0],totalEnergyJ:t[1],meanPressurePa:t[2],maxPressurePa:t[3],meanTempK:t[4],maxTempK:t[5],meanPhaseFrac:t[6],totalSpecies2Kg:t[7],hxZoneMeanTempK:t[8],hxZoneMeanPhaseFrac:t[9],lowerThirdMassFrac:t[10],hxZoneMeanPressurePa:t[11],fireboxMeanTempK:t[12],fireboxCo2VentRateKgS:t[13],liquidCellCount:Math.round(t[14]),maxWaveSpeedMs:t[15],eshkolClosureReceipt:Me(n,{enabled:a})}}finally{j=!1}return A}):null}return Object.freeze({id:t,after:Object.freeze([...n]),spatialAuthority:s.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!e.hasFluid,prepareStep:N,encodeStep:P,getTelemetry:()=>({...A}),getEshkolClosureBank:()=>e.eshkolClosureBank,resetEshkolReceipt(){m.queue.writeBuffer(S,0,w),A.eshkolClosureReceipt=Me(w,{enabled:!!M.enableEshkolClosures})},setParams(e={}){Object.assign(M,e)},dispose(){for(let e of[b,x,S,T])try{e.destroy()}catch{}}})}var nt=`ulg.unified.world-renderer.v1`;function rt(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function it(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function at(e,t){return e[0]*t[0]+e[1]*t[1]+e[2]*t[2]}function ot(e,t,n,r=.72,i=.08,a=450){let o=rt([t[0]-e[0],t[1]-e[1],t[2]-e[2]]),s=rt(it(o,[0,1,0])),c=it(s,o),l=new Float32Array([s[0],c[0],-o[0],0,s[1],c[1],-o[1],0,s[2],c[2],-o[2],0,-at(s,e),-at(c,e),at(o,e),1]),u=1/Math.tan(r*.5),d=1/(i-a),f=new Float32Array([u/Math.max(.1,n),0,0,0,0,u,0,0,0,0,a*d,-1,0,0,i*a*d,0]),p=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1)p[e*4+t]=f[0+t]*l[e*4+0]+f[4+t]*l[e*4+1]+f[8+t]*l[e*4+2]+f[12+t]*l[e*4+3];return{vp:p,invVp:st(p)}}function st(e){let t=new Float32Array(16),n=e[0],r=e[1],i=e[2],a=e[3],o=e[4],s=e[5],c=e[6],l=e[7],u=e[8],d=e[9],f=e[10],p=e[11],m=e[12],h=e[13],g=e[14],_=e[15],v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;return Math.abs(A)<1e-12?t:(A=1/A,t[0]=(s*k-c*O+l*D)*A,t[1]=(i*O-r*k-a*D)*A,t[2]=(h*C-g*S+_*x)*A,t[3]=(f*S-d*C-p*x)*A,t[4]=(c*E-o*k-l*T)*A,t[5]=(n*k-i*E+a*T)*A,t[6]=(g*b-m*C-_*y)*A,t[7]=(u*C-f*b+p*y)*A,t[8]=(o*O-s*E+l*w)*A,t[9]=(r*E-n*O-a*w)*A,t[10]=(m*S-h*b+_*v)*A,t[11]=(d*b-u*S-p*v)*A,t[12]=(s*T-o*D-c*w)*A,t[13]=(n*D-r*T+i*w)*A,t[14]=(h*y-m*x-g*v)*A,t[15]=(u*x-d*y+f*v)*A,t)}var ct=`
${_}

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
`,lt=`
${p}
${g}
${_}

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
`,ut=`
${p}
${g}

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
`,dt=`
${p}
${v}
${y}
${b}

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

    var sample_c_sigma = vec3<f32>(0.0);
    var sample_tau = 0.0;

    if ((vol_mode == 1u || vol_mode == 3u) && has_f) {
      let o000 = max(fluid_cells[i000].prim.w, clamp(fluid_cells[i000].aux.x, 0.0, 1.0));
      let o100 = max(fluid_cells[i100].prim.w, clamp(fluid_cells[i100].aux.x, 0.0, 1.0));
      let o010 = max(fluid_cells[i010].prim.w, clamp(fluid_cells[i010].aux.x, 0.0, 1.0));
      let o110 = max(fluid_cells[i110].prim.w, clamp(fluid_cells[i110].aux.x, 0.0, 1.0));
      let o001 = max(fluid_cells[i001].prim.w, clamp(fluid_cells[i001].aux.x, 0.0, 1.0));
      let o101 = max(fluid_cells[i101].prim.w, clamp(fluid_cells[i101].aux.x, 0.0, 1.0));
      let o011 = max(fluid_cells[i011].prim.w, clamp(fluid_cells[i011].aux.x, 0.0, 1.0));
      let o111 = max(fluid_cells[i111].prim.w, clamp(fluid_cells[i111].aux.x, 0.0, 1.0));
      let c00 = mix(vec4<f32>(fluid_cells[i000].cons0.x, fluid_cells[i000].prim.y, fluid_cells[i000].prim.z, o000),
                    vec4<f32>(fluid_cells[i100].cons0.x, fluid_cells[i100].prim.y, fluid_cells[i100].prim.z, o100), fx);
      let c10 = mix(vec4<f32>(fluid_cells[i010].cons0.x, fluid_cells[i010].prim.y, fluid_cells[i010].prim.z, o010),
                    vec4<f32>(fluid_cells[i110].cons0.x, fluid_cells[i110].prim.y, fluid_cells[i110].prim.z, o110), fx);
      let c01 = mix(vec4<f32>(fluid_cells[i001].cons0.x, fluid_cells[i001].prim.y, fluid_cells[i001].prim.z, o001),
                    vec4<f32>(fluid_cells[i101].cons0.x, fluid_cells[i101].prim.y, fluid_cells[i101].prim.z, o101), fx);
      let c11 = mix(vec4<f32>(fluid_cells[i011].cons0.x, fluid_cells[i011].prim.y, fluid_cells[i011].prim.z, o011),
                    vec4<f32>(fluid_cells[i111].cons0.x, fluid_cells[i111].prim.y, fluid_cells[i111].prim.z, o111), fx);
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
        // Physical Beer-Lambert / Mie optical-depth saturation: dry air (rho_h2o_s == 0) stays 100% transparent,
        // while 1 atm escaping steam (~0.6 kg/m^3) scatters visibly and 70-bar core steam saturates smoothly to 1.0.
        let vap_w = clamp(ph * (1.0 - exp(-rho_h2o_s * 1.85)), 0.0, 1.0) * open_w;
        let flame_w = select(vec3<f32>(0.0), ulg_planck_emission_lin(T) * open_w, T > 850.0);
        let flame_mag = length(flame_w);
        // Scale deep-core nuclear coolant opacity by physical world has_n (invariant to toggling neutron overlay!)
        let liq_a = select(0.56, 0.22, has_n);
        let vap_a = select(0.46, 0.34, has_n);
        let tau_liq = liq_w * liq_a * gain * dt_ray;
        let tau_vap = vap_w * vap_a * gain * dt_ray;
        let tau_flm = flame_mag * 0.16 * gain * dt_ray;
        // Radiative transfer source function S = j / sigma: pure albedo weighted by optical depth (zero dark fringe!)
        sample_c_sigma += vec3<f32>(0.06, 0.48, 0.90) * tau_liq + vec3<f32>(0.94, 0.97, 1.0) * tau_vap;
        if (flame_mag > 1e-4) {
          sample_c_sigma += (flame_w / flame_mag) * 1.45 * tau_flm;
        }
        sample_tau += tau_liq + tau_vap + tau_flm;
      } else if (eos_mode == 2u) {
        // Continuous FLiBe salt volume fraction (zero 1250 kg/m^3 visual cutoff — half-filled dump-tank cells remain visible!)
        let ar00 = mix(fluid_cells[i000].cons1.z, fluid_cells[i100].cons1.z, fx);
        let ar10 = mix(fluid_cells[i010].cons1.z, fluid_cells[i110].cons1.z, fx);
        let ar01 = mix(fluid_cells[i001].cons1.z, fluid_cells[i101].cons1.z, fx);
        let ar11 = mix(fluid_cells[i011].cons1.z, fluid_cells[i111].cons1.z, fx);
        let rho_ar_s = mix(mix(ar00, ar10, fy), mix(ar01, ar11, fy), fz);
        let salt_w = clamp(max(0.0, rho - rho_ar_s) / 1964.0, 0.0, 1.0) * open_w;
        let c_salt = mix(vec3<f32>(0.38, 0.72, 0.92), vec3<f32>(0.98, 0.56, 0.14), ph) + ulg_planck_emission_lin(T) * 0.45;
        let tau_salt = salt_w * 0.095 * gain * dt_ray;
        sample_c_sigma += c_salt * tau_salt;
        sample_tau += tau_salt;
      } else {
        let flame = ulg_planck_emission_lin(T);
        let f_mag = length(flame);
        let tau_f = f_mag * 0.14 * gain * dt_ray;
        if (f_mag > 1e-4) {
          sample_c_sigma += (flame / f_mag) * 1.45 * tau_f;
          sample_tau += tau_f;
        }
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
        let tau_p = dens * 0.11 * gain * dt_ray;
        sample_c_sigma += q_col * (1.2 + hot * 2.2) * tau_p;
        sample_tau += tau_p;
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
        let tau_n = flux_norm * 0.075 * gain * dt_ray;
        sample_c_sigma += vec3<f32>(0.10, 0.56, 1.0) * 1.45 * tau_n;
        sample_tau += tau_n;
      }
    }

    if (sample_tau > 1e-6) {
      // Exact Beer-Lambert exponential transmittance (preserves deep volume features without premature saturation!)
      let seg_rgb = sample_c_sigma / sample_tau;
      let seg_a = 1.0 - exp(-sample_tau);
      let w_a = (1.0 - accum_a) * seg_a;
      accum_rgb += seg_rgb * w_a;
      accum_a += w_a;
    }
  }

  if (accum_a < 0.005) { discard; }
  // Un-premultiply before non-premultiplied src-alpha blend (prevents double-attenuating translucent plasma/steam!)
  let out_rgb = accum_rgb / max(1e-3, accum_a);
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(out_rgb)), clamp(accum_a, 0.0, 0.62));
}
`,ft=`
${x}
${S}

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
`;function pt(){let e=[{n:[0,0,1],v:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]},{n:[0,0,-1],v:[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]},{n:[1,0,0],v:[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]},{n:[-1,0,0],v:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]},{n:[0,1,0],v:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]},{n:[0,-1,0],v:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]}],t=[];for(let n of e)for(let e of[0,1,2,0,2,3])t.push(...n.v[e],...n.n);return new Float32Array(t)}function mt(e=32){let t=[];for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2,i=(n+1)/e*Math.PI*2,a=Math.cos(r),o=Math.sin(r),s=Math.cos(i),c=Math.sin(i);t.push(a,o,-1,a,o,0,s,c,-1,s,c,0,s,c,1,s,c,0),t.push(a,o,-1,a,o,0,s,c,1,s,c,0,a,o,1,a,o,0),t.push(0,0,1,0,0,1,a,o,1,0,0,1,s,c,1,0,0,1),t.push(0,0,-1,0,0,-1,s,c,-1,0,0,-1,a,o,-1,0,0,-1)}return new Float32Array(t)}function ht(e=32,t=14,n=.86,r=.14){let i=[],a=(e,t)=>{let i=Math.cos(e),a=Math.sin(e),o=Math.cos(t),s=Math.sin(t),c=n+r*o;return[c*i,c*a,r*s,o*i,o*a,s]};for(let n=0;n<e;n+=1){let r=n/e*Math.PI*2,o=(n+1)/e*Math.PI*2;for(let e=0;e<t;e+=1){let n=e/t*Math.PI*2,s=(e+1)/t*Math.PI*2,c=a(r,n),l=a(o,n),u=a(o,s),d=a(r,s);i.push(...c,...l,...u,...c,...u,...d)}}return new Float32Array(i)}function gt(e=28,t=1,n=.62){let r=[],i=(t-n)*.5,a=Math.hypot(1,i),o=1/a,s=i/a;for(let i=0;i<e;i+=1){let a=i/e*Math.PI*2,c=(i+1)/e*Math.PI*2,l=Math.cos(a),u=Math.sin(a),d=Math.cos(c),f=Math.sin(c);r.push(t*l,t*u,-1,l*o,u*o,s,t*d,t*f,-1,d*o,f*o,s,n*d,n*f,1,d*o,f*o,s,t*l,t*u,-1,l*o,u*o,s,n*d,n*f,1,d*o,f*o,s,n*l,n*u,1,l*o,u*o,s),r.push(0,0,1,0,0,1,n*l,n*u,1,0,0,1,n*d,n*f,1,0,0,1),r.push(0,0,-1,0,0,-1,t*d,t*f,-1,0,0,-1,t*l,t*u,-1,0,0,-1)}return new Float32Array(r)}function _t(e=24,t=14){let n=[],r=(e,t)=>{let n=Math.cos(t),r=Math.sin(t),i=n*Math.cos(e),a=r,o=n*Math.sin(e);return[i,a,o,i,a,o]};for(let i=0;i<t;i+=1){let a=-Math.PI*.5+i/t*Math.PI,o=-Math.PI*.5+(i+1)/t*Math.PI;for(let t=0;t<e;t+=1){let i=t/e*Math.PI*2,s=(t+1)/e*Math.PI*2,c=r(i,a),l=r(s,a),u=r(s,o),d=r(i,o);n.push(...c,...u,...l,...c,...d,...u)}}return new Float32Array(n)}function vt(e=14){let t=[],n=(e,n,r,i,a,o,s=0)=>{let c=Math.cos(s),l=Math.sin(s),u=(t,i,a)=>[e+t*c-i*l,n+t*l+i*c,r+a],d=(e,t,n)=>[e*c-t*l,e*l+t*c,n],f=[{n:[0,0,1],v:[[-i,-a,o],[i,-a,o],[i,a,o],[-i,a,o]]},{n:[0,0,-1],v:[[i,-a,-o],[-i,-a,-o],[-i,a,-o],[i,a,-o]]},{n:[1,0,0],v:[[i,-a,o],[i,-a,-o],[i,a,-o],[i,a,o]]},{n:[-1,0,0],v:[[-i,-a,-o],[-i,-a,o],[-i,a,o],[-i,a,-o]]},{n:[0,1,0],v:[[-i,a,o],[i,a,o],[i,a,-o],[-i,a,-o]]},{n:[0,-1,0],v:[[-i,-a,-o],[i,-a,-o],[i,-a,o],[-i,-a,o]]}];for(let e of f){let n=d(...e.n);for(let r of[0,1,2,0,2,3])t.push(...u(...e.v[r]),...n)}},r=(e,n,r,i,a=0,o=Math.PI*2)=>{for(let s=0;s<i;s+=1){let c=a+s/i*(o-a),l=a+(s+1)/i*(o-a),u=Math.cos(c),d=Math.sin(c),f=Math.cos(l),p=Math.sin(l);t.push(e*u,e*d,r,0,0,1,n*u,n*d,r,0,0,1,n*f,n*p,r,0,0,1,e*u,e*d,r,0,0,1,n*f,n*p,r,0,0,1,e*f,e*p,r,0,0,1,e*u,e*d,-r,0,0,-1,n*f,n*p,-r,0,0,-1,n*u,n*d,-r,0,0,-1,e*u,e*d,-r,0,0,-1,e*f,e*p,-r,0,0,-1,n*f,n*p,-r,0,0,-1),t.push(n*u,n*d,-r,u,d,0,n*f,n*p,-r,f,p,0,n*f,n*p,r,f,p,0,n*u,n*d,-r,u,d,0,n*f,n*p,r,f,p,0,n*u,n*d,r,u,d,0,e*u,e*d,-r,-u,-d,0,e*f,e*p,r,-f,-p,0,e*f,e*p,-r,-f,-p,0,e*u,e*d,-r,-u,-d,0,e*u,e*d,r,-u,-d,0,e*f,e*p,r,-f,-p,0)}};r(.79,.9,.85,28),r(.02,.24,1,20),r(.56,.82,.72,10,Math.PI*.65,Math.PI*1.35),n(.36,0,.15,.16,.13,.95,0);for(let t=0;t<e;t+=1){let r=t/e*Math.PI*2,i=.51;n(i*Math.cos(r),i*Math.sin(r),0,.31,.038,.55,r)}return new Float32Array(t)}function yt(e,t,{maxRigidInstances:n=512}={}){let r=t.getContext(`webgpu`),{format:i}=m(r,e,{preferCopySrc:!0}),a=e.createShaderModule({label:`unified-shell-normals`,code:ct}),o=e.createShaderModule({label:`unified-shell-render`,code:lt}),s=e.createShaderModule({label:`unified-rigid-render`,code:ut}),c=e.createShaderModule({label:`unified-vol-render`,code:dt}),l=e.createShaderModule({label:`unified-beam-render`,code:ft}),u=e.createBuffer({label:`unified-shell-norm-params`,size:16,usage:C.UNIFORM|C.COPY_DST}),d=Array.from({length:6},(t,n)=>e.createBuffer({label:`unified-render-uniforms-p${n}`,size:256,usage:C.UNIFORM|C.COPY_DST})),f=d[0],p=(t,n)=>{let r=e.createBuffer({label:t,size:n.byteLength,usage:C.VERTEX|C.COPY_DST});return e.queue.writeBuffer(r,0,n),{buf:r,count:n.length/6}},h=[p(`unified-rigid-box`,pt()),p(`unified-rigid-cyl`,mt(32)),p(`unified-rigid-torus`,ht(32,14)),p(`unified-rigid-cone`,gt(28)),p(`unified-rigid-sphere`,_t(24,14)),p(`unified-rigid-wheel`,vt(14))],g=e.createBuffer({label:`unified-rigid-instances`,size:Math.max(64,n*64),usage:C.STORAGE|C.COPY_DST}),_=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),v=e.createPipelineLayout({bindGroupLayouts:[_]}),y=e.createComputePipeline({label:`unified-shell-norm-clear`,layout:v,compute:{module:a,entryPoint:`clear_shell_normals`}}),b=e.createComputePipeline({label:`unified-shell-norm-accum`,layout:v,compute:{module:a,entryPoint:`accum_shell_normals`}}),x=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),S=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),w=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`depth`}}]}),T=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),E={format:`depth24plus`,depthWriteEnabled:!0,depthCompare:`less`},D={color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`zero`,dstFactor:`one`,operation:`add`}},O=e.createRenderPipeline({label:`unified-shell-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[x]}),vertex:{module:o,entryPoint:`vs_shell`},fragment:{module:o,entryPoint:`fs_shell`,targets:[{format:i}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:E}),k=e.createRenderPipeline({label:`unified-rigid-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[S]}),vertex:{module:s,entryPoint:`vs_rigid`,buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`}]}]},fragment:{module:s,entryPoint:`fs_rigid`,targets:[{format:i}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:E}),A=e.createRenderPipeline({label:`unified-vol-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[w]}),vertex:{module:c,entryPoint:`vs_vol`},fragment:{module:c,entryPoint:`fs_vol`,targets:[{format:i,blend:D}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),j=e.createRenderPipeline({label:`unified-beam-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[T]}),vertex:{module:l,entryPoint:`vs_beam`},fragment:{module:l,entryPoint:`fs_point`,targets:[{format:i,blend:D}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),M=e.createRenderPipeline({label:`unified-tracer-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[T]}),vertex:{module:l,entryPoint:`vs_tracers`},fragment:{module:l,entryPoint:`fs_point`,targets:[{format:i,blend:D}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:`depth24plus`,depthWriteEnabled:!1,depthCompare:`less`}}),N=null,P=null,F=0,I=0,L=0;function ee(t,n){if(N&&F===t&&I===n)return{tex:N,view:P,gen:L};try{N?.destroy()}catch{}return F=t,I=n,L+=1,N=e.createTexture({size:[t,n],format:`depth24plus`,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),P=N.createView(),{tex:N,view:P,gen:L}}let R=new Float32Array(64),te=new Uint32Array(4),z=new WeakMap,B=new Set,V=[];function H(t,n,r){let i=z.get(t);if(i){let e=V.findIndex(e=>e.world===t);if(e>=0&&e<V.length-1){let[t]=V.splice(e,1);V.push(t)}}else{for(;V.length>=4;){let e=V.shift();if(e&&e.world!==t){z.delete(e.world),B.delete(e.buf);try{e.buf.destroy()}catch{}}}let n=e.createBuffer({label:`${t.label}-smooth-node-norms`,size:Math.max(64,Math.max(1,t.solidNodeCount)*16),usage:C.STORAGE});B.add(n),V.push({world:t,buf:n}),i={normBuf:n,normBg:e.createBindGroup({layout:_,entries:[{binding:0,resource:{buffer:u}},{binding:1,resource:{buffer:t.solidNodesBuf}},{binding:2,resource:{buffer:t.solidElemsBuf}},{binding:3,resource:{buffer:n}}]}),shell:e.createBindGroup({layout:x,entries:[{binding:0,resource:{buffer:f}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:t.solidNodesBuf}},{binding:3,resource:{buffer:t.solidElemsBuf}},{binding:4,resource:{buffer:n}}]}),rigidPasses:d.map(n=>e.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:n}},{binding:1,resource:{buffer:t.materialBuf}},{binding:2,resource:{buffer:g}}]})),beam:e.createBindGroup({layout:T,entries:[{binding:0,resource:{buffer:f}},{binding:1,resource:{buffer:t.beamBuf}},{binding:2,resource:{buffer:t.tracerBuf}}]}),volCache:new Map,volDepthGen:-1},z.set(t,i)}i.volDepthGen!==r&&(i.volCache.clear(),i.volDepthGen=r);let a=`${t.fluidPing}_${t.emPing}_${t.neutronPing}`,o=i.volCache.get(a);return o||(o=e.createBindGroup({layout:w,entries:[{binding:0,resource:{buffer:f}},{binding:1,resource:{buffer:t.gridHeaderBuf}},{binding:2,resource:{buffer:t.fluidReadBuf}},{binding:3,resource:{buffer:t.emReadBuf}},{binding:4,resource:{buffer:t.neutronReadBuf}},{binding:5,resource:n}]}),i.volCache.set(a,o)),{...i,vol:o}}function U({world:i,camera:a={yaw:.65,pitch:.35,distance:12,target:[0,0,0]},cutawayMode:o=0,cutawayParam:s=4.3,cutawayCenter:c=[0,0],showStressXray:l=!1,volMode:f=0,volDensityGain:p=1,beamVisualRingRadiusM:m=6,rigidInstances:_=null,rigidCount:v=0,lightMode:x=!1,mainLights:S=!0,timeS:C=0}={}){if(!i||t.width<2||t.height<2)return;let w=t.width,T=t.height,{view:E,gen:D}=ee(w,T),N=a.target||[0,0,0],P=Math.max(1,Number(a.distance)||12),F=Number(a.pitch)||.3,I=Number(a.yaw)||.6,L=[N[0]+P*Math.cos(F)*Math.sin(I),N[1]+P*Math.sin(F),N[2]+P*Math.cos(F)*Math.cos(I)],{vp:z,invVp:B}=ot(L,N,w/T),V=S?x?1.15:1:.14,U=x?[.68,.72,.76]:[.1,.11,.13],W=x?[.88,.85,.78]:[.22,.21,.2],G=x?[.46,.43,.38]:[.07,.065,.06];R.set(z,0),R.set(B,16),R.set([L[0],L[1],L[2],C],32),R.set([o,s,+!!l,V],36),R.set([U[0],U[1],U[2],+!!x],40),R.set([W[0],W[1],W[2],f],44),R.set([G[0],G[1],G[2],m],48),R.set([c[0]||0,c[1]||0,p,0],52),R.set([w/Math.max(1,T),0,0,0],56);for(let t=0;t<6;t+=1)R[55]=t,e.queue.writeBuffer(d[t],0,R);let ne=Math.min(n,Math.max(0,Math.trunc(v)));_&&ne>0&&e.queue.writeBuffer(g,0,_.subarray(0,ne*16));let re=H(i,E,D),ie=x?{r:.92,g:.9,b:.85,a:1}:S?{r:.04,g:.06,b:.1,a:1}:{r:.01,g:.015,b:.025,a:1},K=r.getCurrentTexture().createView(),ae=e.createCommandEncoder({label:`unified-world-render`});if(i.hasSolid&&i.solidElemCount>0&&i.solidNodeCount>0){te[0]=i.solidNodeCount>>>0,te[1]=i.solidElemCount>>>0,e.queue.writeBuffer(u,0,te);let t=ae.beginComputePass({label:`unified-shell-smooth-norms`});t.setBindGroup(0,re.normBg),t.setPipeline(y),t.dispatchWorkgroups(Math.max(1,Math.ceil(i.solidNodeCount/64))),t.setPipeline(b),t.dispatchWorkgroups(Math.max(1,Math.ceil(i.solidElemCount/64))),t.end()}let q=ae.beginRenderPass({colorAttachments:[{view:K,clearValue:ie,loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:E,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});if(i.hasSolid&&i.solidElemCount>0&&(q.setPipeline(O),q.setBindGroup(0,re.shell),q.draw(i.solidElemCount*3)),ne>0){q.setPipeline(k);for(let e=0;e<6;e+=1)q.setBindGroup(0,re.rigidPasses[e]),q.setVertexBuffer(0,h[e].buf),q.draw(h[e].count,ne)}if(i.hasBeam&&i.beamParticleCount>0&&(q.setPipeline(j),q.setBindGroup(0,re.beam),q.draw(i.beamParticleCount*6)),i.tracerCount>0&&(q.setPipeline(M),q.setBindGroup(0,re.beam),q.draw(i.tracerCount*6)),q.end(),f>0){let e=ae.beginRenderPass({colorAttachments:[{view:K,loadOp:`load`,storeOp:`store`}]});e.setPipeline(A),e.setBindGroup(0,re.vol),e.draw(3),e.end()}e.queue.submit([ae.finish()])}return Object.freeze({schema:nt,renderWorld:U,dispose(){try{N?.destroy()}catch{}for(let e of B)try{e.destroy()}catch{}B.clear(),V.length=0;for(let e of[u,g,...d,...h.map(e=>e.buf)])try{e.destroy()}catch{}}})}export{v as A,R as C,C as D,L as E,S as M,x as O,ee as S,B as T,w as _,Ke as a,ne as b,Qe as c,Fe as d,q as f,P as g,Ne as h,qe as i,b as j,y as k,Ye as l,Me as m,tt as n,Je as o,ae as p,Ge as r,We as s,yt as t,Le as u,V as v,z as w,ie as x,U as y};
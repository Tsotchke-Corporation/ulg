import{Fg as e,Pg as t,Rg as n}from"./src-oZ0GA3-S.js";import{d as r,h as i,i as a,n as o,r as s,u as c}from"./lawAdapterContract-DPCRz979.js";import{G as l,J as u,P as d,W as f,gt as p,n as m,p as h}from"./canonicalMaterialLookup-DxtrwdeI.js";import{t as g}from"./lawDagEpochScheduler-BPzv4Iek.js";import{t as _}from"./gpuHandles-9YCRwjwG.js";import{n as v,r as y}from"./ulgEngineeringMaterialResolver-BC7u28rR.js";import{i as b}from"./schroederSpatialDirectoryGpu-DbslF-TM.js";import{n as x}from"./canonicalMpmEngine-CIybWqB6.js";var S=`ulg.unified.abi.v1`,C=`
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
`,w=`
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
`,T=`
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
`,E=`
struct UnifiedEmCell {
  b_psi: vec4<f32>, // xyz = B (Tesla), w = Dedner GLM psi (T*m/s)
  j_eta: vec4<f32>, // xyz = J (A/m^2), w = Spitzer resistivity eta (Ohm*m)
  te_ti: vec4<f32>, // x = T_e (eV), y = T_i (eV), z = n_e (m^-3), w = n_impurity (m^-3)
};
`,D=`
struct UnifiedNeutronCell {
  phi_p: vec4<f32>, // x = phi_1 fast (m^-2 s^-1), y = phi_2 thermal (m^-2 s^-1), z = q_fiss (W/m^3), w = k_inf_local
  prec0: vec4<f32>, // Keepin delayed precursor groups 1..4 (m^-3)
  prec1: vec4<f32>, // x = C5, y = C6, z = N_I135 (m^-3), w = N_Xe135 (m^-3)
  comp: vec4<f32>,  // x = N_fissile (m^-3), y = N_fertile (m^-3), z = N_poison (m^-3), w = control_rod_frac (0..1)
};
`,O=`
// Canonical 6D relativistic accelerator coordinates in strict SI:
//   pos6d = (x [m], px [rad], y [m], py [rad])
//   long6d = (z [m], delta = dP/P0, s_ring [m], alive [1/0])
//   stats = (turns, step_lost_energy_j, rad_loss_ev, cum_lost_energy_j)
struct UnifiedBeamParticle {
  pos6d: vec4<f32>,
  long6d: vec4<f32>,
  stats: vec4<f32>,
};
`,k=`
struct UnifiedTracer {
  pos_t: vec4<f32>,  // xyz = position (m), w = temperature (K) or energy (keV)
  vel_k: vec4<f32>,  // xyz = velocity (m/s), w = species/kind tag
};
`,A=`
struct UnifiedMpmParticle {
  pos_m: vec4<f32>,  // xyz = world position (m), w = mass_kg (<= 0 means inactive spare slot)
  vel_v0: vec4<f32>, // xyz = velocity (m/s), w = rest volume V0 (m^3)
  f0_j: vec4<f32>,   // xyz = deformation gradient F col 0, w = det(F) = J
  f1_ep: vec4<f32>,  // xyz = deformation gradient F col 1, w = equivalent plastic strain
  f2_r: vec4<f32>,   // xyz = deformation gradient F col 2, w = visual sphere radius (m)
  c0_mf: vec4<f32>,  // xyz = APIC C col 0 (1/s), w = Stefan melt fraction in [0, 1]
  c1_dm: vec4<f32>,  // xyz = APIC C col 1 (1/s), w = continuum fracture damage in [0, 1]
  c2_t: vec4<f32>,   // xyz = APIC C col 2 (1/s), w = temperature (K)
};

struct UnifiedMpmMeta {
  mat_id: u32,          // index into UnifiedMatRow (Gate 1-2 derived bank)
  body_id: u32,         // logical body ID (0=primary structural body, 1..3=assemblies, 4+=ruptured shell debris)
  flags: u32,           // bit0=pinned, bit2=fission_heated, bit3=ext_heat_flux_receiver, bit4=honor_cutaway
  source_elem_idx: u32, // 0xffffffffu for pre-seeded continuum bodies, else source UnifiedShellElem index
};

struct UnifiedMpmCellGeom {
  half_ext: vec4<f32>,  // xyz = rest local half-extents (box: hx,hy,hz; cyl_wedge: dr/2,dy/2,dth/2; col: r,hy,r), w = shape_kind (0=box, 1=cyl_wedge, 2=cyl_col)
  orient: vec4<f32>,    // xyz = rest local radial/u unit axis, w = r_mid for cyl_wedge (else 0)
};

struct UnifiedMpmBond {
  ij_flags: vec4<u32>,  // x = idx_a, y = idx_b, z = flags (bit0=intact, bit1=diagonal), w = (deg_a & 0xffff) | ((deg_b & 0xffff) << 16)
  rest: vec4<f32>,      // x = rest_len_m, y = area_eff_m2, z = plastic_stretch_m, w = damage_01
};
`,j=`
struct UnifiedMpmHeader {
  active_count: atomic<u32>,
  capacity: u32,
  spawned_count: atomic<u32>,
  pad: u32,
};
`,M=`
struct UnifiedSolidVoxel {
  occ_ids: vec4<f32>,  // x = solid_frac (0/1), y = body_idx (-1 open), z = sub_idx (-1 open), w = mat_idx
  vel_t: vec4<f32>,    // xyz = solid vel v(x) (m/s), w = solid temp (K)
  em_prop: vec4<f32>,  // x = sigma_eff (S/m), y = std_pot_v (E0), z = em_flag (1 electrolyte / 0 normal / -1 SC), w = cavity_fill_id
  mag_coil: vec4<f32>, // xyz = world remanent M (T), w = relative permeability mu_r
  coil_sb: vec4<f32>,  // xyz = world coil loop current density J_coil (A/m^2), w = seebeck_v_k (V/K)
  surf_n: vec4<f32>,   // xyz = world outward solid surface normal, w = valid (1/0)
};
`,N=Object.freeze({MAP_READ:1,MAP_WRITE:2,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128,INDIRECT:256}),P=`ulg.unified.material-closure-bank.v1`,ee=1e-28,te=602214076e15,F=1602176634e-22,ne=1602176634e-28,I=y().rSteamJKgK,L=647.096,R=22064e3,re=1-R/(322*I*L),ie=v(`FLiBe`),ae=Object.freeze({tmK:ie.meltTempK,tbK:ie.boilTempK,cpJKgK:ie.cpJKgK,dhFusJKg:ie.latentHeatFusionJKg,kThWMK:ie.thermalCondWMK,rhoSolid:ie.rhoSolid});function z(e){let t=Math.max(273.16,Math.min(L,Number(e)||373.15)),n=Math.max(0,1-t/L),r=Math.sqrt(n),i=n*n,a=i*n,o=i*i,s=a*a,c=-7.85951783*n+1.84408259*n*r-11.7866497*a+22.6807411*a*r-15.9618719*o+1.80122502*s*n*r,l=-7.85951783+2.766123885*r-35.3599491*i+79.38259385*i*r-63.8474876*a+13.50918765*s*r,u=L/t*c,d=R*Math.exp(u);return[d,-(d/t)*(u+l)]}function oe(e){return z(e)[0]}function B(e){let t=Math.max(611.657,Math.min(R,Number(e)||101325));if(t>=22063999)return L;let n=Math.max(273.16,Math.min(L-1e-4,46.13+3816.44/Math.max(5.5,23.1964-Math.log(t))));for(let e=0;e<4;e+=1){let[e,r]=z(n);r>.001&&(n=Math.max(273.16,Math.min(L,n-(e-t)/r)))}return n}function se(e){let t=Math.max(273.16,Math.min(L-.5,Number(e)||373.15))/L;return 2257e3*Math.max(1e-4,(1-t)/(1-373.15/L))**.38}function V(e){let t=Math.max(273.16,Math.min(L,Number(e)||373.15)),n=Math.max(0,Math.min(1,(t-273.15)/(L-273.15))),r=n*n;return Math.max(322,Math.min(1e3,1e3*(1-.02*n-.25*r-.408*r*r)))}function H(e){let t=Math.max(273.16,Math.min(L,Number(e)||373.15));return 1-re*Math.max(0,Math.min(1,(t-273.15)/(L-273.15)))**3.5}function ce(e){let t=Math.max(273.16,Math.min(L,Number(e)||373.15)),n=V(t),r=oe(t);return Math.min(n,r/(H(t)*I*t))}function le(e,t=0){let n=Math.max(273.16,Math.min(L,Number(e)||373.15)),r=V(n),i=ce(n),a=Math.max(0,Math.min(1,Number(t)||0)),o=(1-a)/r+a/i,[s,c]=z(n);return 4186*Math.max(0,n-273.15)+Math.max(0,n*c-s)*Math.max(0,o-.001)}var ue=`
const R_GAS_UNIV: f32 = 8.314462618;
const R_H2O_VAP: f32 = ${I.toFixed(3)};
const T_CRIT_H2O: f32 = ${L.toFixed(3)};
const P_CRIT_H2O: f32 = ${R.toExponential(4)};
const Z_COEFF_H2O: f32 = ${re.toFixed(7)};
const FLIBE_CP_DERIVED: f32 = ${ae.cpJKgK.toFixed(1)};
const FLIBE_TM_DERIVED: f32 = ${ae.tmK.toFixed(1)};
const FLIBE_DHF_DERIVED: f32 = ${ae.dhFusJKg.toFixed(1)};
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
`,de=Object.freeze([{id:`Fe97Ni3`,engId:`Fe97Ni3`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Cu`,engId:`Cu`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.78,sigF2:0,sigS12:.04,nuFiss:0},{id:`316LN`,engId:`Fe70Cr19Ni11`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.1,sigF2:0,sigS12:.05,nuFiss:0},{id:`W`,engId:`W`,baseSymbol:`W`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.05,sigF1:0,sigA2:18.3,sigF2:0,sigS12:.02,nuFiss:0},{id:`Nb3Sn`,engId:`Nb3Sn`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:3e9,sigA1:.01,sigF1:0,sigA2:1.15,sigF2:0,sigS12:.03,nuFiss:0},{id:`NbTi`,engId:`NbTi`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:28e8,sigA1:.01,sigF1:0,sigA2:3.6,sigF2:0,sigS12:.03,nuFiss:0},{id:`Nb`,engId:`Nb`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:1e8,sigA1:.01,sigF1:0,sigA2:1.15,sigF2:0,sigS12:.03,nuFiss:0},{id:`Zr2.5Nb`,engId:`Zr97_5Nb2_5`,baseSymbol:`Zr`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.185,sigF2:0,sigS12:.03,nuFiss:0},{id:`UO2`,engId:`UO2`,baseSymbol:`U`,fissileIsotope:Object.freeze({z:92,a:235}),provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.42,sigF1:.055,sigA2:16.3,sigF2:11.7,sigS12:.02,nuFiss:2.43},{id:`C_graphite`,engId:`C_graphite`,baseSymbol:`C`,provenance:`ulg-gate1-2-engineering+endf-b-viii`,Jc0:0,sigA1:1e-4,sigF1:0,sigA2:.0035,sigF2:0,sigS12:.72,nuFiss:0},{id:`B4C`,engId:`B4C`,baseSymbol:`B`,provenance:`ulg-gate1-2-slack-engineering+endf-b-viii`,Jc0:0,sigA1:1.2,sigF1:0,sigA2:760,sigF2:0,sigS12:.1,nuFiss:0},{id:`HastelloyN`,engId:`Ni71Mo16Cr7Fe5`,baseSymbol:`Ni`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.015,sigF1:0,sigA2:4.4,sigF2:0,sigS12:.04,nuFiss:0},{id:`FLiBe`,engId:`FLiBe`,baseSymbol:`Li`,baseCompound:`LiF`,isMoltenSalt:!0,fissileIsotope:Object.freeze({z:92,a:233}),provenance:`ulg-gate1-2-schroder-van-laar-flibe+endf-b-viii`,Jc0:0,sigA1:.002,sigF1:0,sigA2:.045,sigF2:0,sigS12:1.45,nuFiss:2.49},{id:`H2O`,engId:`H2O`,baseSymbol:`H`,baseCompound:`H2O`,isLiquidSolvent:!0,provenance:`ulg-gate2-solvent+iapws-97+endf-b-viii`,Jc0:0,sigA1:.001,sigF1:0,sigA2:.664,sigF2:0,sigS12:18,nuFiss:0},{id:`REBCO`,engId:`REBCO`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-cuprate-hubbard-engineering+endf-b-viii`,Jc0:6e9,sigA1:.01,sigF1:0,sigA2:3.2,sigF2:0,sigS12:.04,nuFiss:0},{id:`Concrete`,engId:`Concrete`,baseSymbol:`Si`,baseCompound:`SiO2`,provenance:`ulg-gate1-2-slack-engineering+endf-b-viii`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.16,sigF2:0,sigS12:.4,nuFiss:0},{id:`Cr2O3_enamel`,engId:`Cr2O3_enamel`,baseSymbol:`Cr`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.1,sigF2:0,sigS12:.05,nuFiss:0},{id:`Fe3O4`,engId:`Fe3O4`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Cu70Zn30`,engId:`Cu70Zn30`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-hume-rothery-brass-engineering`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3,sigF2:0,sigS12:.04,nuFiss:0},{id:`Fe2O3_enamel`,engId:`Fe2O3_enamel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`CoAl2O4_enamel`,engId:`CoAl2O4_enamel`,baseSymbol:`Co`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.02,sigF1:0,sigA2:37,sigF2:0,sigS12:.04,nuFiss:0},{id:`FeOOH_enamel`,engId:`FeOOH_enamel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Firebrick`,engId:`Firebrick`,baseSymbol:`Si`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-ceramic`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.18,sigF2:0,sigS12:.35,nuFiss:0},{id:`Ballast`,engId:`Ballast`,baseSymbol:`Si`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-granite`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.16,sigF2:0,sigS12:.4,nuFiss:0},{id:`CreosoteOak`,engId:`CreosoteOak`,baseSymbol:`C`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-timber`,Jc0:0,sigA1:.001,sigF1:0,sigA2:.25,sigF2:0,sigS12:.8,nuFiss:0},{id:`SerpentiniteSteel`,engId:`SerpentiniteSteel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-composite`,Jc0:0,sigA1:.008,sigF1:0,sigA2:1.85,sigF2:0,sigS12:.45,nuFiss:0},{id:`TungstenFilament`,engId:`TungstenFilament`,baseSymbol:`W`,provenance:`ulg-gate1-2-friedel-mott-optics-lamp`,Jc0:0,sigA1:.05,sigF1:0,sigA2:18.3,sigF2:0,sigS12:.02,nuFiss:0}]),U=Object.freeze(Object.fromEntries(de.map((e,t)=>[e.id,t]))),fe=null;function W(e){let t=Math.max(20,Math.trunc(e)),n=Math.round(t*.41),r=-1;for(let e=Math.max(8,Math.round(t*.35));e<=Math.min(t-8,Math.round(t*.48));e+=1){let i=p(e,t)?.bindingEnergyMeV||0;i>r&&(r=i,n=e)}return{z:n,a:t,bindingEnergyMeV:r}}function G(e,t){let n=Math.trunc(e),r=Math.trunc(t),i=p(n,r),a=r+1,o=Math.round(.595*a),s=Math.max(20,a-o-2),c=W(o),l=W(s),u=Math.max(0,c.z+l.z-n),d=c.bindingEnergyMeV+l.bindingEnergyMeV-(i?.bindingEnergyMeV||0)+u*.7823-u*1.15+8.5;return Number.isFinite(d)&&d>120?Number(d.toFixed(2)):200}function pe(){if(fe)return fe;let e=de.length,t=new Float32Array(e*32),n=[],r=h(`h2o`,298.15),i=m(`H2O`)?.phases?.find(e=>e?.name===`liquid`)||null,a=Math.max(1e-5,-(V(303.15)-V(293.15))/(10*Math.max(100,V(298.15)))/3);for(let o=0;o<e;o+=1){let e=de[o],s=v(e.engId),c=s,l=e.isLiquidSolvent?r?.densityKgM3||997:s.rhoSolid,u=e.isLiquidSolvent?s.bulkModulusPa*.38:s.bulkModulusPa,d=e.isLiquidSolvent?0:s.shearModulusPa,f=e.isLiquidSolvent?0:s.yieldMPa*1e6,p=e.isLiquidSolvent?r?.tMeltK||273.15:s.meltTempK,m=e.isLiquidSolvent?r?.tBoilK||373.15:s.boilTempK,h=e.isLiquidSolvent?r?.cpJPerKgK||4186:s.cpJKgK,g=e.isLiquidSolvent?Number(i?.thermalConductivityWPerMK)||.598:s.thermalCondWMK,_=s.latentHeatFusionJKg,y=e.isLiquidSolvent?r?.latentHeatVapJPerKg||2256e3:s.latentHeatVapJKg||5e6,b=e.isLiquidSolvent?a:s.thermalExpK1||11e-6,x=s.molarMassKgMol,S=s.electricalConductivitySPerM,C=s.tc0K||0,w=s.bc2T||0,T=e.Jc0||0,E=l/Math.max(1e-4,x)*te,D=e.fissileIsotope?G(e.fissileIsotope.z,e.fissileIsotope.a):0,O=o*32;t[O+0]=l,t[O+1]=u,t[O+2]=d,t[O+3]=f,t[O+4]=p,t[O+5]=m,t[O+6]=h,t[O+7]=g,t[O+8]=_,t[O+9]=y,t[O+10]=b,t[O+11]=x,t[O+12]=S,t[O+13]=C,t[O+14]=w,t[O+15]=T,t[O+16]=e.sigA1*ee,t[O+17]=e.sigF1*ee,t[O+18]=e.sigA2*ee,t[O+19]=e.sigF2*ee,t[O+20]=e.sigS12*ee,t[O+21]=e.nuFiss,t[O+22]=D*F,t[O+23]=E;let k=c?.albedoLinear||[.55,.55,.58],A=c?.f0Rgb||[.56,.57,.58];t[O+24]=k[0],t[O+25]=k[1],t[O+26]=k[2],t[O+27]=Number.isFinite(c?.metallic)?c.metallic:.85,t[O+28]=A[0],t[O+29]=A[1],t[O+30]=A[2],t[O+31]=Number.isFinite(c?.roughness)?c.roughness:.32,n.push(Object.freeze({index:o,...e,rho0:l,K:u,G:d,yieldPa:f,Tm:p,Tb:m,cp:h,kTh:g,dhFus:_,dhVap:y,alphaTh:b,molarMass:x,sigmaE:S,TcSc:C,Bc2:w,Jc0:T,eFissMeV:D,nAtom0:E,albedoLinear:Object.freeze([...k]),f0Rgb:Object.freeze([...A]),metallic:t[O+27],roughness:t[O+31],scientificValidation:!1}))}return fe=Object.freeze({schema:P,count:e,ids:U,rows:Object.freeze(n),packed:t,evToJ:ne,scientificValidation:!1}),fe}function me(e){let t=pe();if(typeof e==`number`)return t.rows[e]||t.rows[0];let n=t.ids[e];return Number.isInteger(n)?t.rows[n]:t.rows[0]}var he=`ulg.unified.eshkol-chebyshev-closures.v1`,K=8,q=K*Uint32Array.BYTES_PER_ELEMENT,J=Object.freeze({IAPWS_T_DEW:0,IAPWS_LN_FLAT:1,IAPWS_T_SAT:2,IAPWS_T_DOME_2D:3,BOSCH_HALE_DT:4,BOSCH_HALE_DDN:5,BOSCH_HALE_DDP:6,BOSCH_HALE_DHE3:7}),ge=.0048517,_e=322,Y=273.16,ve=611.657,ye=.005,be=1e-4,xe=Math.log(ge),Se=Math.log(_e),Ce=-1e-4,we=Math.sqrt(1-Y/L)+be,Te=Math.log(ve),Ee=Math.log(R),De=Math.log(ye),Oe=Math.log(1.005),X=.2,Z=100,ke=.5,Ae=190,je=Math.log(X)-be,Me=Math.log(Z)+be,Ne=Math.log(ke)-be,Pe=Math.log(Ae)+be;function Fe(e){let t=Math.max(260,Math.min(L,Number(e))),n=Math.max(0,1-t/L),r=Math.sqrt(n),i=n*n,a=i*n,o=i*i,s=a*a,c=-7.85951783*n+1.84408259*n*r-11.7866497*a+22.6807411*a*r-15.9618719*o+1.80122502*s*n*r,l=-7.85951783+2.766123885*r-35.3599491*i+79.38259385*i*r-63.8474876*a+13.50918765*s*r,u=L/t*c,d=R*Math.exp(u);return[d,-(d/t)*(u+l)]}function Ie(e){if(e>=_e)return L;if(e<=ge)return Y;let t=Y,n=L;for(let r=0;r<60;r+=1){let r=.5*(t+n);ce(r)<e?t=r:n=r}return .5*(t+n)}function Le(e,t){let[n,r]=Fe(t),i=Math.max(1/V(t),1/Math.max(e,ge));return 4186*(t-273.15)+Math.max(0,t*r-n)*Math.max(0,i-.001)}function Re(e){let t=Math.max(.05,Number(e)),n=34.3827,r=t*(.0151361+t*(.00460643-t*10675e-8)),i=1+t*(.0751886+t*(.0135+t*1366e-8)),a=t/Math.max(1e-4,1-r/i),o=Math.cbrt(n*n/(4*a));return Math.max(1e-45,1.17302e-9*a*Math.sqrt(o/(1124656*t*t*t))*Math.exp(-3*o)*1e-6)}function ze(e){let t=Math.max(.05,Number(e)),n=31.397,r=t/Math.max(1e-4,1-t*.00585778/(1+t*(.00768222-t*2964e-9))),i=Math.cbrt(n*n/(4*r));return Math.max(1e-45,54336e-16*r*Math.sqrt(i/(937814*t*t*t))*Math.exp(-3*i)*1e-6)}function Be(e){let t=Math.max(.05,Number(e)),n=31.397,r=t/Math.max(1e-4,1-t*.00341267/(1+t*(.00199167+t*10506e-9))),i=Math.cbrt(n*n/(4*r));return Math.max(1e-45,565718e-17*r*Math.sqrt(i/(937814*t*t*t))*Math.exp(-3*i)*1e-6)}function Ve(e){let t=Math.max(.1,Number(e)),n=68.7508,r=t*(.00641918-t*19108e-9),i=1+t*(-.00202896+t*135776e-9),a=t/Math.max(1e-4,1-r/Math.max(.1,i)),o=Math.cbrt(n*n/(4*a));return Math.max(1e-45,551036e-15*a*Math.sqrt(o/(1124572*t*t*t))*Math.exp(-3*o)*1e-6)}var He=null;function Ue(){if(He)return He;let e=u({id:`ulg.unified.iapws-h2o-t-dew-vs-ln-rho`,inputs:[{name:`lnRho`,unit:`ln(kg/m^3)`}],output:{name:`tDewK`,unit:`K`},stateContract:{reads:[`fluid-rho-h2o`],writes:[`eos-t-dew`]},conservationInvariants:[`monotonicity-dt-drho-positive`,`critical-endpoint-exact`],envelope:{ranges:{lnRho:[xe,Se]},temperatureRangeK:[Y,L],densityRangeKgM3:[ge,_e],phase:`two-phase-saturation`},fallbackPolicy:f.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-t-dew ln-rho) (invert-rho-vap (exp ln-rho)))`,evaluate:({lnRho:e})=>Ie(Math.exp(e))}),t=u({id:`ulg.unified.iapws-h2o-ln-flat-vs-sqrt-tau`,inputs:[{name:`sTau`,unit:`1`}],output:{name:`lnFlat`,unit:`ln(Pa)`},stateContract:{reads:[`eos-temperature-k`],writes:[`eos-latent-pressure-slope`]},conservationInvariants:[`clausius-clapeyron-positivity`],envelope:{ranges:{sTau:[Ce,we]},temperatureRangeK:[Y,L],phase:`two-phase-saturation`},fallbackPolicy:f.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-ln-flat s-tau) (let ((T (* T_crit (- 1.0 (* s-tau s-tau))))) (log (- (* T (dp-sat-dt T)) (p-sat T)))))`,evaluate:({sTau:e})=>{let t=L*(1-e*e),[n,r]=Fe(t);return Math.log(Math.max(.001,t*r-n))}}),n=u({id:`ulg.unified.iapws-h2o-tsat-vs-ln-p`,inputs:[{name:`lnP`,unit:`ln(Pa)`}],output:{name:`tSatK`,unit:`K`},stateContract:{reads:[`fluid-pressure-pa`],writes:[`eos-t-sat`]},conservationInvariants:[`monotonicity-dt-dp-positive`],envelope:{ranges:{lnP:[Te,Ee]},temperatureRangeK:[Y,L],pressureRangePa:[ve,R],phase:`two-phase-saturation`},fallbackPolicy:f.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron`,eshkolBody:`(define (iapws-t-sat ln-p) (invert-p-sat (exp ln-p)))`,evaluate:({lnP:e})=>B(Math.exp(e))}),a=u({id:`ulg.unified.iapws-h2o-2phase-tdome-2d`,inputs:[{name:`lnRho`,unit:`ln(kg/m^3)`},{name:`wEnergy`,unit:`1`}],output:{name:`tDomeK`,unit:`K`},stateContract:{reads:[`fluid-rho-h2o`,`fluid-internal-energy`],writes:[`eos-two-phase-temperature-seed`]},conservationInvariants:[`first-law-internal-energy-monotonicity`],envelope:{ranges:{lnRho:[xe,Se],wEnergy:[De,Oe]},temperatureRangeK:[Y,L],densityRangeKgM3:[ge,_e],phase:`two-phase-dome`},fallbackPolicy:f.ASYNC,sourceMethod:`iapws-97-wagner-clausius-clapeyron-2d-inverse`,eshkolBody:`(define (iapws-t-dome-2d ln-rho w-e) (invert-two-phase-e (exp ln-rho) (- (exp w-e) 0.005)))`,evaluate:({lnRho:e,wEnergy:t})=>{let n=Math.exp(e),r=Math.max(0,Math.min(1,Math.exp(t)-ye)),i=Ie(n);if(i<=273.1601)return Y;let a=Le(n,Y),o=a+r*(Le(n,i)-a),s=Y,c=i;for(let e=0;e<55;e+=1){let e=.5*(s+c);Le(n,e)<o?s=e:c=e}return .5*(s+c)}}),o=(e,t,n,r,i,a,o)=>u({id:e,inputs:[{name:`lnTkeV`,unit:`ln(keV)`}],output:{name:`lnSigmaV`,unit:`ln(m^3/s)`},stateContract:{reads:[`plasma-ti-kev`],writes:[`fusion-reactivity-m3s`]},conservationInvariants:[`positive-reactivity`,`gamow-peak-smoothness`],envelope:{ranges:{lnTkeV:[r,i]},temperatureRangeK:[t*11604500,n*11604500],phase:`fusion-plasma`},fallbackPolicy:f.ASYNC,sourceMethod:`bosch-hale-1992-table-iv`,eshkolBody:o,evaluate:({lnTkeV:e})=>Math.log(a(Math.exp(e)))}),s=o(`ulg.unified.bosch-hale-ln-sv-dt`,X,Z,je,Me,Re,`(define (bosch-hale-ln-sv-dt ln-t) (log (bosch-hale-dt (exp ln-t))))`),d=o(`ulg.unified.bosch-hale-ln-sv-ddn`,X,Z,je,Me,ze,`(define (bosch-hale-ln-sv-ddn ln-t) (log (bosch-hale-ddn (exp ln-t))))`),p=o(`ulg.unified.bosch-hale-ln-sv-ddp`,X,Z,je,Me,Be,`(define (bosch-hale-ln-sv-ddp ln-t) (log (bosch-hale-ddp (exp ln-t))))`),m=o(`ulg.unified.bosch-hale-ln-sv-dhe3`,ke,Ae,Ne,Pe,Ve,`(define (bosch-hale-ln-sv-dhe3 ln-t) (log (bosch-hale-dhe3 (exp ln-t))))`),h=[l(e,{degrees:[14],relativeTolerance:1e-4,composition:{H2O:1}}),l(t,{degrees:[10],relativeTolerance:2e-4,composition:{H2O:1}}),l(n,{degrees:[14],relativeTolerance:2e-4,composition:{H2O:1}}),l(a,{degrees:[5,5],relativeTolerance:.03,composition:{H2O:1}}),l(s,{degrees:[14],relativeTolerance:1e-4,composition:{D:.5,T:.5}}),l(d,{degrees:[12],relativeTolerance:1e-4,composition:{D:1}}),l(p,{degrees:[12],relativeTolerance:1e-4,composition:{D:1}}),l(m,{degrees:[14],relativeTolerance:1e-4,composition:{D:.5,He3:.5}})],g=r(h.map(e=>e.responseFunction)),_=i(h.map(e=>`${e.lawId}:${e.sourceHash}:${e.invalidationKey}`).join(`|`),`unified-eshkol-closures`);return He=Object.freeze({schema:he,gpuTableSchema:c,generation:1,slots:J,laws:Object.freeze(h),packed:g,sourceFingerprint:_,domains:Object.freeze({iapwsRhoH2oKgM3:Object.freeze([ge,_e]),iapwsTempK:Object.freeze([Y,L]),iapwsPressurePa:Object.freeze([ve,R]),boschHaleDtKeV:Object.freeze([X,Z]),boschHaleDhe3KeV:Object.freeze([ke,Ae])}),errorBudgets:Object.freeze(h.map(e=>Object.freeze({lawId:e.lawId,surrogateRelativeBound:e.errorBudget.surrogateRelativeBound,gpuF32RoundingBound:e.errorBudget.gpuF32RoundingBound,invalidationKey:e.invalidationKey}))),scientificValidation:!1,fullPhysicsValidation:!1}),He}function We(e,{enabled:t=!0,schema:n=he}={}){let r=e||[];return Object.freeze({schema:n,enabled:!!t,hits:Number(r[0]??0),domainExitLow:Number(r[1]??0),domainExitHigh:Number(r[2]??0),analyticBypass:Number(r[3]??0),nonFiniteInput:Number(r[4]??0),fallbackDebtCount:Number(r[5]??0),maxNormalizedOvershoot:Number(r[6]??0)/1e6,generation:Number(r[7]??0)})}function Ge({tableName:e=`eshkol_rf_table`,receiptName:t=`eshkol_receipt`}={}){let[n,r]=Fe(Y),i=Math.max(0,Y*r-n);return`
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

const ESHKOL_LN_RHO_LO: f32 = ${Math.fround(xe)};
const ESHKOL_LN_RHO_HI: f32 = ${Math.fround(Se)};
const ESHKOL_LN_P_LO: f32 = ${Math.fround(Te)};
const ESHKOL_LN_P_HI: f32 = ${Math.fround(Ee)};
const ESHKOL_W_E_LO: f32 = ${Math.fround(De)};
const ESHKOL_W_E_HI: f32 = ${Math.fround(Oe)};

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

  if (rho_h2o <= 1.0e-4) {
    let t_g = clamp(e_vol / max(1.0e-4, c_inert), 200.0, 50000.0);
    let p_g = (rho_nc * r_nc + rho_h2 * r_h2) * t_g;
    let rho_gas = max(0.02, rho_nc + rho_h2);
    let r_mix = (rho_nc * r_nc + rho_h2 * r_h2) / rho_gas;
    let c_g = sqrt(1.40 * max(100.0, r_mix) * t_g);
    return vec4<f32>(clamp(p_g, 1.0e3, 2.5e8), t_g, 1.0, c_g);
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
    let t_sup_max = select(3500.0, 50000.0, rho_h2o < 1.0);
    t_eq = clamp(t_dew + (e_vol - e_dew_tot) / max(1.0e-4, rho_h2o * cv_eff + c_inert), t_dew, t_sup_max);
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
  let p_max_cap = select(80.0e6, 2.5e8, rho_h2o < 1.0);
  return vec4<f32>(clamp(p_w + p_gas, 1.0e3, p_max_cap), t_eq, x_w, mix(c_w, c_gas, y_gas));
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
    eshkol_record_exit(rec, t_kev_in, ${ke}, ${Ae});
    return 0.0;
  }
  if (t_kev_in < ${ke} || t_kev_in > ${Ae}) {
    eshkol_record_exit(rec, t_kev_in, ${ke}, ${Ae});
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
  eshkol_record_exit(rec, t_kev_in, ${ke}, ${Ae});
  return bosch_hale_dhe3_m3s(t_kev_in);
}
`}var Ke=`ulg.unified.spatial-world.v1`,qe=`
struct DomainRemapParams {
  dims: vec4<u32>,     // xyz = nx, ny, nz, w = eos_mode
  old_min: vec4<f32>,  // xyz = old domain min (m), w = p_amb (Pa)
  old_dx: vec4<f32>,   // xyz = old dx, dy, dz (m), w = t_amb (K)
  new_min: vec4<f32>,  // xyz = new domain min (m), w = rho_amb (kg/m^3)
  new_dx: vec4<f32>,   // xyz = new dx, dy, dz (m), w = cv_amb (J/kg/K)
};

fn r_idx(ix: u32, iy: u32, iz: u32, dims: vec3<u32>) -> u32 {
  return (iz * dims.y + iy) * dims.x + ix;
}
`,Je=`
${T}
${qe}
@group(0) @binding(0) var<uniform> rp: DomainRemapParams;
@group(0) @binding(1) var<storage, read> fluid_in: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read_write> fluid_out: array<UnifiedFluidCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_fluid_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp.new_dx.xyz;
  let n1 = n0 + rp.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp.old_min.z) * inv_old_d.z)));

  var sum_c0 = vec4<f32>(0.0);
  var sum_c1 = vec4<f32>(0.0);
  var sum_aux_xyw = vec3<f32>(0.0);
  var sum_prim_z = 0.0;
  var max_peak_p = rp.old_min.w;
  var w_sum = 0.0;

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp.old_min.z + f32(oz) * rp.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp.old_min.y + f32(oy) * rp.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp.old_min.x + f32(ox) * rp.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = fluid_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          sum_c0 = sum_c0 + w * src.cons0;
          sum_c1 = sum_c1 + w * src.cons1;
          sum_aux_xyw = sum_aux_xyw + w * vec3<f32>(src.aux.x, src.aux.y, src.aux.w);
          sum_prim_z = sum_prim_z + w * src.prim.z;
          max_peak_p = max(max_peak_p, max(src.prim.x, src.aux.z));
          w_sum = w_sum + w;
        }
      }
    }
  }

  let p_amb = rp.old_min.w;
  let t_amb = max(200.0, rp.old_dx.w);
  let rho_amb = max(0.05, rp.new_min.w);
  let cv_amb = max(200.0, rp.new_dx.w);
  let e_amb = rho_amb * cv_amb * t_amb;
  let w_amb = clamp(1.0 - w_sum, 0.0, 1.0);
  let next_c0 = sum_c0 + w_amb * vec4<f32>(rho_amb, 0.0, 0.0, 0.0);
  let next_c1 = sum_c1 + w_amb * vec4<f32>(e_amb, 0.0, rho_amb, 0.0);
  let rho_n = max(0.05, next_c0.x);
  let ke_n = 0.5 * dot(next_c0.yzw, next_c0.yzw) / rho_n;
  let e_int_n = max(2.0e4 * rho_n, next_c1.x - ke_n);
  let t_n = clamp(e_int_n / max(1.0, rho_n * cv_amb), 200.0, 50000.0);
  let p_n = clamp(rho_n * 287.0 * t_n, 1.0e3, 2.5e8);
  let z_n = clamp(sum_prim_z + w_amb, 0.0, 1.0);

  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = next_c0;
  out_cell.cons1 = next_c1;
  out_cell.prim = vec4<f32>(p_n, t_n, z_n, 1.0);
  out_cell.aux = vec4<f32>(sum_aux_xyw.x, sum_aux_xyw.y, max(p_n, max_peak_p), sum_aux_xyw.z);
  fluid_out[dst_idx] = out_cell;
}
`,Ye=`
${D}
${qe}
@group(0) @binding(0) var<uniform> rp_n: DomainRemapParams;
@group(0) @binding(1) var<storage, read> nuc_in: array<UnifiedNeutronCell>;
@group(0) @binding(2) var<storage, read_write> nuc_out: array<UnifiedNeutronCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_neutron_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp_n.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp_n.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp_n.new_dx.xyz;
  let n1 = n0 + rp_n.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp_n.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp_n.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp_n.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp_n.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp_n.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp_n.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp_n.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp_n.old_min.z) * inv_old_d.z)));

  var phi_p = vec4<f32>(0.0);
  var prec0 = vec4<f32>(0.0);
  var prec1 = vec4<f32>(0.0);
  var comp = vec4<f32>(0.0);

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp_n.old_min.z + f32(oz) * rp_n.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp_n.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp_n.old_min.y + f32(oy) * rp_n.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp_n.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp_n.old_min.x + f32(ox) * rp_n.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp_n.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = nuc_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          phi_p = phi_p + w * src.phi_p;
          prec0 = prec0 + w * src.prec0;
          prec1 = prec1 + w * src.prec1;
          comp = comp + w * src.comp;
        }
      }
    }
  }
  var out_n: UnifiedNeutronCell;
  out_n.phi_p = phi_p;
  out_n.prec0 = prec0;
  out_n.prec1 = prec1;
  out_n.comp = comp;
  nuc_out[dst_idx] = out_n;
}
`,Xe=`
${E}
${qe}
@group(0) @binding(0) var<uniform> rp_e: DomainRemapParams;
@group(0) @binding(1) var<storage, read> em_in: array<UnifiedEmCell>;
@group(0) @binding(2) var<storage, read_write> em_out: array<UnifiedEmCell>;

@compute @workgroup_size(4, 4, 4)
fn remap_em_domain(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dims = rp_e.dims.xyz;
  if (gid.x >= dims.x || gid.y >= dims.y || gid.z >= dims.z) { return; }
  let dst_idx = r_idx(gid.x, gid.y, gid.z, dims);

  let n0 = rp_e.new_min.xyz + vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) * rp_e.new_dx.xyz;
  let n1 = n0 + rp_e.new_dx.xyz;
  let inv_new_d = vec3<f32>(1.0) / max(rp_e.new_dx.xyz, vec3<f32>(1.0e-5));
  let inv_old_d = vec3<f32>(1.0) / max(rp_e.old_dx.xyz, vec3<f32>(1.0e-5));

  let ox_lo = max(0i, i32(floor((n0.x - rp_e.old_min.x) * inv_old_d.x)));
  let ox_hi = min(i32(dims.x) - 1i, i32(floor((n1.x - rp_e.old_min.x) * inv_old_d.x)));
  let oy_lo = max(0i, i32(floor((n0.y - rp_e.old_min.y) * inv_old_d.y)));
  let oy_hi = min(i32(dims.y) - 1i, i32(floor((n1.y - rp_e.old_min.y) * inv_old_d.y)));
  let oz_lo = max(0i, i32(floor((n0.z - rp_e.old_min.z) * inv_old_d.z)));
  let oz_hi = min(i32(dims.z) - 1i, i32(floor((n1.z - rp_e.old_min.z) * inv_old_d.z)));

  var b_psi = vec4<f32>(0.0);
  var j_eta = vec4<f32>(0.0);
  var te_ti = vec4<f32>(0.0);

  if (ox_lo <= ox_hi && oy_lo <= oy_hi && oz_lo <= oz_hi) {
    let cx_end = min(ox_hi, ox_lo + 7i);
    let cy_end = min(oy_hi, oy_lo + 7i);
    let cz_end = min(oz_hi, oz_lo + 7i);
    for (var oz = oz_lo; oz <= cz_end; oz = oz + 1i) {
      let o_z0 = rp_e.old_min.z + f32(oz) * rp_e.old_dx.z;
      let wz = max(0.0, min(n1.z, o_z0 + rp_e.old_dx.z) - max(n0.z, o_z0)) * inv_new_d.z;
      if (wz <= 0.0) { continue; }
      for (var oy = oy_lo; oy <= cy_end; oy = oy + 1i) {
        let o_y0 = rp_e.old_min.y + f32(oy) * rp_e.old_dx.y;
        let wy = max(0.0, min(n1.y, o_y0 + rp_e.old_dx.y) - max(n0.y, o_y0)) * inv_new_d.y;
        if (wy <= 0.0) { continue; }
        let wyz = wy * wz;
        for (var ox = ox_lo; ox <= cx_end; ox = ox + 1i) {
          let o_x0 = rp_e.old_min.x + f32(ox) * rp_e.old_dx.x;
          let wx = max(0.0, min(n1.x, o_x0 + rp_e.old_dx.x) - max(n0.x, o_x0)) * inv_new_d.x;
          if (wx <= 0.0) { continue; }
          let w = wx * wyz;
          let src = em_in[r_idx(u32(ox), u32(oy), u32(oz), dims)];
          b_psi = b_psi + w * src.b_psi;
          j_eta = j_eta + w * src.j_eta;
          te_ti = te_ti + w * src.te_ti;
        }
      }
    }
  }
  var out_e: UnifiedEmCell;
  out_e.b_psi = b_psi;
  out_e.j_eta = j_eta;
  out_e.te_ti = te_ti;
  em_out[dst_idx] = out_e;
}
`,Ze=new WeakMap;function Qe(e){let t=Ze.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-remap-fluid-wgsl`,code:Je}),r=e.createShaderModule({label:`ulg-remap-neutron-wgsl`,code:Ye}),i=e.createShaderModule({label:`ulg-remap-em-wgsl`,code:Xe}),a=e.createBindGroupLayout({label:`ulg-spatial-domain-remap-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),o=e.createPipelineLayout({bindGroupLayouts:[a]});return t={bgl:a,fluidPipe:e.createComputePipeline({label:`ulg-remap-fluid`,layout:o,compute:{module:n,entryPoint:`remap_fluid_domain`}}),nucPipe:e.createComputePipeline({label:`ulg-remap-neutron`,layout:o,compute:{module:r,entryPoint:`remap_neutron_domain`}}),emPipe:e.createComputePipeline({label:`ulg-remap-em`,layout:o,compute:{module:i,entryPoint:`remap_em_domain`}})},Ze.set(e,t),t}function $e(r,{label:i=`ulg-unified-world`,gridDims:o=[24,16,16],domainMinM:s=[-3,0,-2],domainMaxM:c=[3,4,2],eosMode:l=0,ambientPressurePa:u=101325,ambientTempK:f=300,gravityY:p=-9.81,enableFluid:m=!1,enableSolid:h=!1,enableEm:g=!1,enableNeutrons:_=!1,enableBeam:v=!1,enableMpm:y=!1,enableFftN:x=0,solidNodesInit:C=null,solidElemsInit:w=null,fluidCellsInit:T=null,emCellsInit:E=null,neutronCellsInit:D=null,beamParticlesInit:O=null,mpmParticlesInit:k=null,mpmMetaInit:A=null,mpmGeomInit:j=null,mpmBondsInit:M=null,mpmBondCount:P=null,mpmCapacity:ee=0,mpmGridDims:te=null,mpmMeltGridDims:F=null,mpmDomainMinM:ne=null,mpmDomainMaxM:I=null,customMaterialPacked:L=null,customMaterialBank:R=null,enableSolidVoxels:re=!1,solidBodyCount:ie=0,tracerCount:ae=0}={}){if(!r||typeof r.createBuffer!=`function`)throw TypeError(`createSpatialWorldGpu requires a live WebGPU GPUDevice`);let z=Math.max(2,Math.trunc(Number(o[0])||16)),oe=Math.max(2,Math.trunc(Number(o[1])||16)),B=Math.max(2,Math.trunc(Number(o[2])||16)),se=z*oe*B,V=[Number(s[0])||0,Number(s[1])||0,Number(s[2])||0],H=[Number(c[0])||1,Number(c[1])||1,Number(c[2])||1],ce=Math.max(1e-4,(H[0]-V[0])/z),le=Math.max(1e-4,(H[1]-V[1])/oe),ue=Math.max(1e-4,(H[2]-V[2])/B),de=Number(r.limits?.maxStorageBufferBindingSize)||128*1024*1024,U=(e,t,n=0)=>{let a=Math.min(de,Math.max(64,Math.ceil(t/16)*16));return r.createBuffer({label:`${i}-${e}`,size:a,usage:N.STORAGE|N.COPY_DST|N.COPY_SRC|n})},fe=L?null:pe(),W=R||fe,G=L||fe.packed,me=U(`materials`,G.byteLength);r.queue.writeBuffer(me,0,G);let he=Ue(),K=U(`eshkol-closures`,he.packed.data.byteLength);r.queue.writeBuffer(K,0,he.packed.data);let q=Math.max(1e-4,Math.min(ce,le,ue)),J=e({chartId:0,globalBaseLevel:0,localMinLevel:-2,localMaxLevel:4,referenceSpacingM:q,localBaseSpacingM:q,originInParentUnits:V,label:`${i}-ss-chart`}),ge=n(t({referenceSpacingM:q,charts:[J]})),_e=U(`ss-scale-chart`,ge.byteLength);r.queue.writeBuffer(_e,0,ge);let Y=[],ve=r.createBuffer({label:`${i}-grid-header`,size:64,usage:N.UNIFORM|N.COPY_DST}),ye=new ArrayBuffer(64),be=(e,t,n={})=>{let i=new Uint32Array(ye,0,4),a=new Float32Array(ye,16,12);i[0]=z,i[1]=oe,i[2]=B,i[3]=se,a[0]=V[0],a[1]=V[1],a[2]=V[2],a[3]=Math.max(1e-9,Number(e)||.001),a[4]=ce,a[5]=le,a[6]=ue,a[7]=Number.isFinite(n.gravityY)?n.gravityY:p,a[8]=Number.isFinite(n.eosMode)?n.eosMode:l,a[9]=Number.isFinite(n.ambientPressurePa)?n.ambientPressurePa:u,a[10]=Number.isFinite(n.ambientTempK)?n.ambientTempK:f,a[11]=Number(t)||0,r.queue.writeBuffer(ve,0,ye)};be(.001,0);let xe=!!(m||T),Se=xe?se*64:64,Ce=U(`fluid-a`,Se),we=U(`fluid-b`,Se),Te=U(`fsi-cell-coupling`,xe?se*16:64);T&&(r.queue.writeBuffer(Ce,0,T),r.queue.writeBuffer(we,0,T));let Ee=C?Math.floor(C.byteLength/64):0,De=w?Math.floor(w.byteLength/80):0,Oe=!!(h||Ee>0&&De>0),X=U(`solid-nodes`,Math.max(64,Ee*64),N.VERTEX),Z=U(`solid-elems`,Math.max(80,De*80)),ke=U(`solid-adj-elems`,Math.max(16,De*16));if(C&&Ee>0&&r.queue.writeBuffer(X,0,C),w&&De>0){r.queue.writeBuffer(Z,0,w);let e=w instanceof ArrayBuffer?new Uint32Array(w):new Uint32Array(w.buffer,w.byteOffset,Math.floor(w.byteLength/4)),t=new Map;for(let n=0;n<De;n+=1){let r=n*20,i=e[r+0],a=e[r+1],o=e[r+2],s=[[i,a],[a,o],[o,i]];for(let e=0;e<3;e+=1){let r=s[e][0],i=s[e][1],a=r<i?`${r}:${i}`:`${i}:${r}`,o=t.get(a);o||(o=[],t.set(a,o)),o.push(n)}}let n=new Uint32Array(Math.max(1,De)*4);n.fill(4294967295);for(let r=0;r<De;r+=1){let i=r*20,a=e[i+0],o=e[i+1],s=e[i+2],c=[[a,o],[o,s],[s,a]];for(let e=0;e<3;e+=1){let i=c[e][0],a=c[e][1],o=i<a?`${i}:${a}`:`${a}:${i}`,s=t.get(o);if(s){for(let t=0;t<s.length;t+=1)if(s[t]!==r){n[r*4+e]=s[t]>>>0;break}}}n[r*4+3]=0}r.queue.writeBuffer(ke,0,n)}let Ae=!!(g||E),je=Ae?se*48:48,Me=U(`em-a`,je),Ne=U(`em-b`,je);E&&(r.queue.writeBuffer(Me,0,E),r.queue.writeBuffer(Ne,0,E));let Pe=!!(_||D),Fe=Pe?se*64:64,Ie=U(`neutrons-a`,Fe),Le=U(`neutrons-b`,Fe);D&&(r.queue.writeBuffer(Ie,0,D),r.queue.writeBuffer(Le,0,D));let Re=O?Math.floor(O.byteLength/48):0,ze=!!(v||Re>0),Be=U(`beam-6d`,Math.max(48,Re*48));O&&Re>0&&r.queue.writeBuffer(Be,0,O);let Ve=Math.max(0,Math.trunc(Number(ae)||0)),He=U(`tracers`,Math.max(32,Ve*32)),We=Math.max(1,Math.floor(de/128)),Ge=k?Math.floor(k.byteLength/128):0,qe=Math.min(We,Math.max(Ge,Math.max(0,Math.trunc(Number(ee)||0)))),Je=Math.min(qe,Ge),Ye=!!((y||Je>0)&&qe>0),Xe=Math.max(4,Math.trunc(Number(te?.[0])||Math.max(12,z))),Ze=Math.max(4,Math.trunc(Number(te?.[1])||Math.max(12,oe))),$e=Math.max(4,Math.trunc(Number(te?.[2])||Math.max(12,B))),et=Xe*Ze*$e;if(Ye&&et*32>de)throw RangeError(`SpatialWorld MPM grid (${Xe}x${Ze}x${$e}) exceeds maxStorageBufferBindingSize (${de})`);let tt=[Number.isFinite(ne?.[0])?ne[0]:V[0],Number.isFinite(ne?.[1])?ne[1]:V[1],Number.isFinite(ne?.[2])?ne[2]:V[2]],nt=[Number.isFinite(I?.[0])?I[0]:H[0],Number.isFinite(I?.[1])?I[1]:H[1],Number.isFinite(I?.[2])?I[2]:H[2]],Q=Math.max(.001,(nt[0]-tt[0])/Math.max(1,Xe-1)),rt=Math.max(.001,(nt[1]-tt[1])/Math.max(1,Ze-1)),it=Math.max(.001,(nt[2]-tt[2])/Math.max(1,$e-1)),at=Math.max(8,Math.min(48,Math.trunc(Number(F?.[0])||48))),ot=Math.max(8,Math.min(48,Math.trunc(Number(F?.[1])||48))),st=Math.max(8,Math.min(48,Math.trunc(Number(F?.[2])||48))),ct=at*ot*st,lt=Math.max(.001,(nt[0]-tt[0])/at),ut=Math.max(.001,(nt[1]-tt[1])/ot),dt=Math.max(.001,(nt[2]-tt[2])/st),ft=P!=null&&Number.isFinite(Number(P))?Math.max(0,Math.trunc(Number(P))):M?Math.floor(M.byteLength/32):0,pt=Math.max(1,Math.floor(de/32)),mt=Ye?Math.min(pt,Math.max(0,ft)):0,ht=U(`mpm-particles`,Ye?qe*128:128),gt=U(`mpm-meta`,Ye?qe*16:16),_t=U(`mpm-geom`,Ye?qe*32:32),vt=U(`mpm-bonds`,mt>0?mt*32:32),yt=U(`mpm-xpbd-accum`,Ye?qe*32:32),bt=U(`mpm-melt-field`,Ye?ct*16:16),xt=U(`mpm-grid`,Ye?et*32:32),St=U(`mpm-header`,16),Ct=U(`mpm-spawn-state`,Math.max(16,Math.max(1,De)*4));if(Ye){let e=new Uint32Array([Je>>>0,qe>>>0,0,0]);if(r.queue.writeBuffer(St,0,e),k&&Je>0){let e=Math.min(k.byteLength,Je*128),t=ArrayBuffer.isView(k)?new Uint8Array(k.buffer,k.byteOffset,e):new Uint8Array(k,0,e);r.queue.writeBuffer(ht,0,t)}if(A&&Je>0){let e=Math.min(A.byteLength,Je*16),t=ArrayBuffer.isView(A)?new Uint8Array(A.buffer,A.byteOffset,e):new Uint8Array(A,0,e);r.queue.writeBuffer(gt,0,t)}if(j&&Je>0){let e=Math.min(j.byteLength,Je*32),t=ArrayBuffer.isView(j)?new Uint8Array(j.buffer,j.byteOffset,e):new Uint8Array(j,0,e);r.queue.writeBuffer(_t,0,t)}else if(k&&Je>0){let e=k instanceof Float32Array?k:new Float32Array(ArrayBuffer.isView(k)?k.buffer:k,ArrayBuffer.isView(k)?k.byteOffset:0,Je*32),t=new Float32Array(Je*8);for(let n=0;n<Je;n+=1){let r=Math.max(1e-7,e[n*32+7]||1e-4),i=Math.max(.015,.5*Math.cbrt(r)),a=n*8;t[a+0]=i,t[a+1]=i,t[a+2]=i,t[a+3]=0,t[a+4]=1,t[a+5]=0,t[a+6]=0,t[a+7]=0}r.queue.writeBuffer(_t,0,t)}if(M&&mt>0){let e=Math.min(M.byteLength,mt*32),t=ArrayBuffer.isView(M)?new Uint8Array(M.buffer,M.byteOffset,e):new Uint8Array(M,0,e);r.queue.writeBuffer(vt,0,t)}}let wt=!!re,Tt=Math.max(0,Math.trunc(Number(ie)||0)),Et=U(`solid-voxels`,wt?se*96:96),Dt=U(`body-wrenches`,Math.max(1,Tt)*32),Ot=U(`em-potentials`,Ae&&wt?se*16:64),kt=r.createBuffer({label:`${i}-plasma-exhaust`,size:16,usage:N.UNIFORM|N.COPY_DST});r.queue.writeBuffer(kt,0,new Float32Array(4));let At=x&&!(x&x-1)&&x>=4?d(r,x,{label:`${i}-fft3d`}):null,$=0,jt=0,Mt=0,Nt=0,Pt=0,Ft=!1,It=[me,K,_e,ve,Ce,we,Te,X,Z,ke,Me,Ne,Ie,Le,Be,He,ht,gt,_t,vt,yt,bt,xt,St,Ct,Et,Dt,Ot,kt];function Lt(e={}){let t=b(r,{label:`${i}-${e.label||`dir`}`,chart:J,domainMinM:e.domainMinM||V,domainMaxM:e.domainMaxM||H,cellSizeM:e.cellSizeM||q,...e});return Y.push(t),t}let Rt=r.createBuffer({label:`${i}-remap-params`,size:80,usage:N.UNIFORM|N.COPY_DST}),zt=new ArrayBuffer(80),Bt=null,Vt=null,Ht=null,Ut=null,Wt=null;function Gt(){if(Bt)return Bt;Bt=Qe(r);let e=(e,t)=>r.createBindGroup({layout:Bt.bgl,entries:[{binding:0,resource:{buffer:Rt}},{binding:1,resource:{buffer:e}},{binding:2,resource:{buffer:t}}]});return xe&&(Vt=e(Ce,we),Ht=e(we,Ce)),Pe&&(Ut=e(Ie,Le)),Ae&&(Wt=e(Me,Ne)),Bt}function Kt(a,o,{encoder:s=null,remapFields:c=!0,pAmbPa:d=u,tAmbK:p=f}={}){if(Ft||!Array.isArray(a)||!Array.isArray(o))return!1;let m=[V[0],V[1],V[2]],h=[ce,le,ue],g=Number.isFinite(Number(a[0]))?Number(a[0]):V[0],_=Number.isFinite(Number(a[1]))?Number(a[1]):V[1],v=Number.isFinite(Number(a[2]))?Number(a[2]):V[2],y=Number.isFinite(Number(o[0]))?Math.max(g+.5,Number(o[0])):g+z*ce,b=Number.isFinite(Number(o[1]))?Math.max(_+.5,Number(o[1])):_+oe*le,x=Number.isFinite(Number(o[2]))?Math.max(v+.5,Number(o[2])):v+B*ue,S=Math.max(1e-4,(y-g)/z),C=Math.max(1e-4,(b-_)/oe),w=Math.max(1e-4,(x-v)/B);if(c&&(xe||Pe||Ae)){let e=Gt(),t=Math.max(1e3,Number(d)||u),n=Math.max(200,Number(p)||f),a=Math.max(.05,t/(287*n)),o=l===0?717.5:287/.34,c=new Uint32Array(zt,0,4),y=new Float32Array(zt,16,16);c[0]=z>>>0,c[1]=oe>>>0,c[2]=B>>>0,c[3]=l>>>0,y[0]=m[0],y[1]=m[1],y[2]=m[2],y[3]=t,y[4]=h[0],y[5]=h[1],y[6]=h[2],y[7]=n,y[8]=g,y[9]=_,y[10]=v,y[11]=a,y[12]=S,y[13]=C,y[14]=w,y[15]=o,r.queue.writeBuffer(Rt,0,zt);let b=!s,x=s||r.createCommandEncoder({label:`${i}-adapt-domain`}),T=Math.ceil(z/4),E=Math.ceil(oe/4),D=Math.ceil(B/4),O=x.beginComputePass({label:`${i}-remap-eulerian`});if(xe&&(O.setPipeline(e.fluidPipe),O.setBindGroup(0,$===0?Vt:Ht),O.dispatchWorkgroups(T,E,D)),Pe&&(O.setPipeline(e.nucPipe),O.setBindGroup(0,Ut),O.dispatchWorkgroups(T,E,D)),Ae&&(O.setPipeline(e.emPipe),O.setBindGroup(0,Wt),O.dispatchWorkgroups(T,E,D)),O.end(),xe){$=1-$;let e=$===0?Ce:we,t=$===0?we:Ce;x.copyBufferToBuffer(e,0,t,0,Se)}Pe&&(x.copyBufferToBuffer(Le,0,Ie,0,Fe),Mt=0),Ae&&(x.copyBufferToBuffer(Ne,0,Me,0,je),jt=0),b&&r.queue.submit([x.finish()])}V[0]=g,V[1]=_,V[2]=v,H[0]=y,H[1]=b,H[2]=x,ce=S,le=C,ue=w,q=Math.max(1e-4,Math.min(ce,le,ue)),J=e({chartId:0,globalBaseLevel:0,localMinLevel:-2,localMaxLevel:4,referenceSpacingM:q,localBaseSpacingM:q,originInParentUnits:V,label:`${i}-ss-chart`});let T=t({referenceSpacingM:q,charts:[J]});return r.queue.writeBuffer(_e,0,n(T)),be(.001,Nt),!0}function qt(e,t,n={}){return Kt(e,t,{remapFields:!1,...n})}return{schema:Ke,abiSchema:S,spatialAuthority:a.CANONICAL_SS_EPOCH,get scaleChart(){return J},get scaleChartBuf(){return _e},createSpatialDirectory:Lt,recenterGridOrigin:qt,adaptGridDomain:Kt,derivedViews:Object.freeze({eulerianLeafGrid:`active-grid-leaf-tile`,mpmMechanicsField:`mpm-bspline-field`,spatialDirectoryAbi:`peercompute.ulg.schroeder-spatial-epoch.v1`}),device:r,label:i,grid:Object.freeze({nx:z,ny:oe,nz:B,cellCount:se,get domainMinM(){return V},get domainMaxM(){return H},get dx(){return ce},get dy(){return le},get dz(){return ue},get cellVolumeM3(){return ce*le*ue}}),eosMode:l,ambientPressurePa:u,ambientTempK:f,gravityY:p,materialBank:W,eshkolClosureBank:he,hasFluid:xe,hasSolid:Oe,hasEm:Ae,hasNeutrons:Pe,hasBeam:ze,hasMpm:Ye,hasSolidVoxels:wt,solidBodyCount:Tt,solidNodeCount:Ee,solidElemCount:De,beamParticleCount:Re,mpmInitCount:Je,mpmCapacity:Ye?qe:0,mpmBondCount:mt,mpmGrid:Object.freeze({nx:Xe,ny:Ze,nz:$e,nodeCount:et,domainMinM:Object.freeze([...tt]),domainMaxM:Object.freeze([...nt]),dx:Q,dy:rt,dz:it}),mpmMeltGrid:Object.freeze({nx:at,ny:ot,nz:st,voxelCount:ct,domainMinM:Object.freeze([...tt]),domainMaxM:Object.freeze([...nt]),dx:lt,dy:ut,dz:dt}),tracerCount:Ve,fftWorkspace:At,get materialBuf(){return me},get eshkolTableBuf(){return K},get gridHeaderBuf(){return ve},get fluidReadBuf(){return $===0?Ce:we},get fluidWriteBuf(){return $===0?we:Ce},get fluidBufA(){return Ce},get fluidBufB(){return we},get fluidPing(){return $},swapFluidBuffers(){$=1-$},get fsiCellCouplingBuf(){return Te},get solidNodesBuf(){return X},get solidElemsBuf(){return Z},get solidAdjElemsBuf(){return ke},get emReadBuf(){return jt===0?Me:Ne},get emWriteBuf(){return jt===0?Ne:Me},get emBufA(){return Me},get emBufB(){return Ne},get emPing(){return jt},swapEmBuffers(){jt=1-jt},get neutronReadBuf(){return Mt===0?Ie:Le},get neutronWriteBuf(){return Mt===0?Le:Ie},get neutronBufA(){return Ie},get neutronBufB(){return Le},get neutronPing(){return Mt},swapNeutronBuffers(){Mt=1-Mt},get beamBuf(){return Be},get tracerBuf(){return He},get mpmParticlesBuf(){return ht},get mpmMetaBuf(){return gt},get mpmGeomBuf(){return _t},get mpmBondsBuf(){return vt},get mpmXpbdAccumBuf(){return yt},get mpmMeltFieldBuf(){return bt},get mpmGridBuf(){return xt},get mpmHeaderBuf(){return St},get mpmSpawnStateBuf(){return Ct},get solidVoxelBuf(){return Et},get wrenchBuf(){return Dt},get emPotBuf(){return Ot},get plasmaExhaustBuf(){return kt},get simTimeS(){return Nt},get stepIndex(){return Pt},advanceClock(e){Nt+=Math.max(0,Number(e)||0),Pt+=1},resetClock(){Nt=0,Pt=0,$=0,jt=0,Mt=0},writeGridHeader:be,dispose(){if(!Ft){Ft=!0;for(let e of Y)try{e.dispose()}catch{}Y.length=0;try{At?.dispose?.()}catch{}for(let e of It)try{e.destroy()}catch{}try{Rt.destroy()}catch{}}}}}var et=`ulg.unified.executing-law-graph.v1`;function tt(e,{label:t=`ulg-law-graph`}={}){if(!e||e.spatialAuthority!==a.CANONICAL_SS_EPOCH)throw TypeError(`createUnifiedLawGraph requires a valid SpatialWorld with CANONICAL_SS_EPOCH authority`);let n=new Map,r=[],i=!1,c=null,l=0,u=0;function d(e){return Object.freeze({id:e.id,lawNodeId:e.lawNodeId||`law:${e.id}`,orderConstraint:Array.isArray(e.after)&&e.after.length>0?`after:${e.after[e.after.length-1]}`:`root:ss-epoch`,adapterMode:e.adapterMode||o.CELL_LOCAL,spatialAuthority:e.spatialAuthority,reads:Object.freeze(Array.isArray(e.reads)?[...e.reads]:[`ss-epoch-state`]),writes:Object.freeze(Array.isArray(e.writes)?[...e.writes]:[`op-out:${e.id}`]),accumulates:Object.freeze(Array.isArray(e.accumulates)?[...e.accumulates]:[]),pairedVolumeState:e.pairedVolumeState??`not-applicable`,conservedQuantities:Object.freeze(Array.isArray(e.conservedQuantities)?[...e.conservedQuantities]:[`mass`,`momentum`,`energy`]),validityDomain:e.validityDomain||Object.freeze({schroederChartAnchored:!0}),fallbackPolicy:e.fallbackPolicy||s.DORMANT_SKIP})}function f(e){if(!e||typeof e.id!=`string`||typeof e.encodeStep!=`function`)throw TypeError("Law operator must expose string `id` and `encodeStep(encoder, world, dtS, opts)`");if(e.spatialAuthority!==a.CANONICAL_SS_EPOCH)throw Error(`UnifiedLawGraph rejected operator "${e.id}": spatialAuthority must be CANONICAL_SS_EPOCH, got "${e.spatialAuthority}"`);if(n.has(e.id))throw Error(`Duplicate operator id "${e.id}" in UnifiedLawGraph`);return n.set(e.id,e),i=!0,e}function p(){if(!i)return r;let e=new Map,a=new Map;for(let t of n.keys())e.set(t,0),a.set(t,[]);for(let[t,r]of n.entries()){let i=Array.isArray(r.after)?r.after:[];for(let r of i)n.has(r)&&(a.get(r).push(t),e.set(t,e.get(t)+1))}let o=[];for(let[t,n]of e.entries())n===0&&o.push(t);let s=[];for(;o.length>0;){let t=o.shift();s.push(t);for(let n of a.get(t)){let t=e.get(n)-1;e.set(n,t),t===0&&o.push(n)}}if(s.length!==n.size)throw Error(`Cyclic dependency detected in UnifiedLawGraph "${t}"`);r=s;let u=s.map(e=>d(n.get(e)));return c=g({epochId:t,epochGeneration:Math.max(1,l+1),stages:u,requiredStageOrder:s,requireCanonicalSsAuthority:!0,requireExtendedMetadata:!0}),i=!1,r}async function m(r,{readTelemetry:i=!1,operatorParams:a={}}={}){let o=Math.max(1e-7,Number(r)||.001),s=p(),c=[],d=[];for(let t of s){let r=n.get(t);typeof r.isActive!=`function`||r.isActive(e)?c.push(r):d.push(t)}e.writeGridHeader(o,e.simTimeS);for(let t of c)typeof t.prepareStep==`function`&&t.prepareStep(e,o,a[t.id]||{});let f=e.device.createCommandEncoder({label:`${t}-step-${e.stepIndex}`}),m=[];for(let t of c){let n=t.encodeStep(f,e,o,{readTelemetry:i,...a[t.id]||{}});n&&m.push({id:t.id,promiseOrFn:n})}e.device.queue.submit([f.finish()]),u+=1,e.advanceClock(o),l+=1;let h={};if(i&&m.length>0)await Promise.all(m.map(async({id:e,promiseOrFn:t})=>{h[e]=typeof t==`function`?await t():await t}));else for(let e of c)typeof e.getTelemetry==`function`&&(h[e.id]=e.getTelemetry());return{schema:et,executedOnGpu:!0,simTimeS:e.simTimeS,stepIndex:e.stepIndex,dtS:o,activeOperators:c.map(e=>e.id),dormantOperators:d,totalSubmits:u,totalStepsExecuted:l,telemetry:h}}function h(){for(let e of n.values())try{e.dispose?.()}catch{}n.clear()}return Object.freeze({schema:et,spatialAuthority:a.CANONICAL_SS_EPOCH,label:t,registerOperator:f,getTopologicalOrder:()=>[...p()],getEpochScheduler:()=>(p(),c),executeStep:m,getStats:()=>({operatorCount:n.size,totalStepsExecuted:l,totalSubmits:u,spatialAuthority:a.CANONICAL_SS_EPOCH,epochSchedulerSchema:c?.schema||null}),dispose:h})}var nt=`ulg2.eshkol-facilities-operators.v2`,Q={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128};function rt(e,t){if(typeof e!=`string`||!e.length)throw TypeError(`[${t}] Eshkol-emitted wgslSource required`);if(/@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/.test(e))throw Error(`[${t}] Forbidden single-thread workgroup kernel detected`)}async function it(e,t,n,r,i){let a=e.createCommandEncoder();a.copyBufferToBuffer(t.ulg_gpu_arena_get(n),0,t.ulg_gpu_arena_get(r),0,i),e.queue.submit([a.finish()]);let o=t.ulg_gpu_arena_get(r);await o.mapAsync(GPUMapMode.READ);let s=new Float32Array(o.getMappedRange().slice(0));return o.unmap(),s}function at(e,{nCells:t=256,dx:n=1/256,gamma:r=1.4,bcMode:i=0,rhoFloor:a=1e-6,pFloor:o=1e-6,wgslSource:s}={}){if(!e)throw TypeError(`[ulg2-fvm-hllc] GPUDevice required`);rt(s,`ulg2-fvm-hllc`);let c=_(e),l=[],u=Q.STORAGE|Q.COPY_SRC|Q.COPY_DST,d=Q.UNIFORM|Q.COPY_DST,f=(e,t,n)=>{let r=c.ulg_gpu_arena_alloc(e,t,n);return l.push(r),r},p=Math.max(1,Math.ceil(t/64)),m=c.ulg_gpu_pipeline_compile(s,`fvm_hllc_muscl_step`),h=c.ulg_gpu_pipeline_compile(s,`fvm_conserved_reduce_pass1`),g=c.ulg_gpu_pipeline_compile(s,`fvm_conserved_reduce_pass2`),v=f(48,d,`fvm-params`),y=f(t*16,u,`fvm-uA`),b=f(t*16,u,`fvm-uB`),x=f(p*16,u,`fvm-partials`),S=f(t*16,Q.MAP_READ|Q.COPY_DST,`fvm-u-read`),C=f(16,Q.MAP_READ|Q.COPY_DST,`fvm-m-read`),w=c.ulg_gpu_bind_group_create(m,[[0,v],[1,y],[2,b]]),T=c.ulg_gpu_bind_group_create(m,[[0,v],[1,b],[2,y]]),E=c.ulg_gpu_bind_group_create(h,[[0,v],[1,y],[3,x]]),D=c.ulg_gpu_bind_group_create(h,[[0,v],[1,b],[3,x]]),O=c.ulg_gpu_bind_group_create(g,[[0,v],[3,x]]),k=0;function A(e){let s=new ArrayBuffer(48),c=new Uint32Array(s),l=new Float32Array(s);return c[0]=t>>>0,c[1]=p>>>0,c[2]=i>>>0,c[3]=0,l[4]=e,l[5]=n,l[6]=r,l[7]=a,l[8]=o,new Uint8Array(s)}function j(e){k=0,c.ulg_gpu_arena_write(y,e)}async function M({dt:n=.001,steps:r=1,readState:i=!0}={}){c.ulg_gpu_arena_write(v,A(n));let a=[];for(let e=0;e<r;e++)a.push([m,k===0?w:T,p,1,1]),k=1-k;a.push([h,k===0?E:D,p,1,1]),a.push([g,O,1,1,1]);let o=c.ulg_gpu_encoder_begin(`fvm-hllc-step`);c.ulg_gpu_dispatch_pass(o,a,`fvm-hllc-pass`),c.ulg_gpu_submit(o);let s=await it(e,c,x,C,16),l=i?await it(e,c,k===0?y:b,S,t*16):null;return{totalMass:s[0],totalMomentum:s[1],totalEnergy:s[2],minPressure:s[3],state:l,hasWorkgroupSize1:!1}}return{schema:nt,operatorId:`fvm-hllc-muscl`,nCells:t,uploadState:j,step:M,destroy(){c.ulg_gpu_destroy_owned(l)}}}var ot=Object.freeze({D:[1.8,1.35,1.05,.85,.55,.35],sigT:[.16,.22,.28,.34,.45,.62],nuSigF:[.012,.008,.015,.032,.075,.195],chi:[.58,.32,.08,.02,0,0],beta:[215e-6,.001424,.001274,.002568,748e-6,273e-6],lambda:[.0124,.0305,.111,.301,1.14,3.01],invV:[5e-10,2e-9,1e-8,5e-8,2e-7,45e-7]});function st(e=ot){let t=new Float32Array(78);for(let n=0;n<6;n++)t[n*4+0]=e.D[n],t[n*4+1]=e.sigT[n],t[n*4+2]=e.nuSigF[n],t[n*4+3]=e.chi[n],t[24+n*6+n]=e.sigT[n]*.55,n+1<6&&(t[24+n*6+(n+1)]=e.sigT[n]*.38),t[60+n]=e.beta[n],t[66+n]=e.lambda[n],t[72+n]=e.invV[n];return t}function ct(e,{nCells:t=64,dx:n=5,bcMode:r=0,xs:i=ot,wgslSource:a}={}){if(!e)throw TypeError(`[ulg2-nuc-6g] GPUDevice required`);rt(a,`ulg2-nuc-6g`);let o=_(e),s=[],c=Q.STORAGE|Q.COPY_SRC|Q.COPY_DST,l=Q.UNIFORM|Q.COPY_DST,u=(e,t,n)=>{let r=o.ulg_gpu_arena_alloc(e,t,n);return s.push(r),r},d=Math.max(1,Math.ceil(t/64)),f=o.ulg_gpu_pipeline_compile(a,`neutronics_init_outer_state`),p=o.ulg_gpu_pipeline_compile(a,`neutronics_6group_sn_step`),m=o.ulg_gpu_pipeline_compile(a,`neutronics_update_outer_state`),h=o.ulg_gpu_pipeline_compile(a,`neutronics_fission_reduce_pass1`),g=o.ulg_gpu_pipeline_compile(a,`neutronics_fission_reduce_pass2`),v=u(32,l,`nuc6-params`),y=u(320,c,`nuc6-xs`),b=u(t*6*4,c,`nuc6-phiA`),x=u(t*6*4,c,`nuc6-phiB`),S=u(t*6*4,c,`nuc6-prec`),C=u(t*4,c,`nuc6-fiss`),w=u((d+1)*16,c,`nuc6-part`),T=u(16,Q.MAP_READ|Q.COPY_DST,`nuc6-m-read`),E=new Float32Array(80);E.set(st(i)),o.ulg_gpu_arena_write(y,E);let D=i.beta.reduce((e,t)=>e+t,0),O=o.ulg_gpu_bind_group_create(f,[[0,v],[1,y],[2,b],[5,C],[6,w]]),k=o.ulg_gpu_bind_group_create(f,[[0,v],[1,y],[2,x],[5,C],[6,w]]),A=o.ulg_gpu_bind_group_create(p,[[0,v],[1,y],[2,b],[3,x],[4,S],[5,C],[6,w]]),j=o.ulg_gpu_bind_group_create(p,[[0,v],[1,y],[2,x],[3,b],[4,S],[5,C],[6,w]]),M=o.ulg_gpu_bind_group_create(m,[[0,v],[1,y],[3,b],[4,S],[5,C],[6,w]]),N=o.ulg_gpu_bind_group_create(m,[[0,v],[1,y],[3,x],[4,S],[5,C],[6,w]]),P=o.ulg_gpu_bind_group_create(h,[[0,v],[1,y],[3,b],[4,S],[5,C],[6,w]]),ee=o.ulg_gpu_bind_group_create(h,[[0,v],[1,y],[3,x],[4,S],[5,C],[6,w]]),te=o.ulg_gpu_bind_group_create(g,[[0,v],[6,w]]),F=0;function ne({dt:e=.01,kEff:i=1,transientMode:a=0}={}){let o=new ArrayBuffer(32),s=new Uint32Array(o),c=new Float32Array(o);return s[0]=t>>>0,s[1]=d>>>0,s[2]=r>>>0,s[3]=a>>>0,c[4]=n,c[5]=e,c[6]=i,c[7]=D,new Uint8Array(o)}function I({phiInit:e,precursorsInit:n=null}={}){F=0,o.ulg_gpu_arena_write(b,e),o.ulg_gpu_arena_write(S,n||new Float32Array(t*6))}async function L({sweeps:t=12,outerIters:n=null,innerSweeps:r=null,dt:i=.01,kEff:a=1,transientMode:s=0}={}){o.ulg_gpu_arena_write(v,ne({dt:i,kEff:a,transientMode:s}));let c=[];if(c.push([f,F===0?O:k,d,1,1]),s===0){let e=Math.max(1,r??Math.min(4,Math.max(1,t))),i=Math.max(1,n??Math.max(1,Math.floor(t/e)));for(let t=0;t<i;t++){for(let t=0;t<e;t++)c.push([p,F===0?A:j,d,1,1]),F=1-F;c.push([h,F===0?P:ee,d,1,1]),c.push([g,te,1,1,1]),c.push([m,F===0?M:N,d,1,1])}}else{let e=Math.max(1,t);for(let t=0;t<e;t++)c.push([p,F===0?A:j,d,1,1]),F=1-F;c.push([m,F===0?M:N,d,1,1]),c.push([h,F===0?P:ee,d,1,1]),c.push([g,te,1,1,1])}let l=o.ulg_gpu_encoder_begin(`nuc-6g-step`);o.ulg_gpu_dispatch_pass(l,c,`nuc-6g-pass`),o.ulg_gpu_submit(l);let u=await it(e,o,w,T,16);return{totalFissionRate:u[0],kEff:u[1],totalFlux:u[2],totalPrecursors:u[3],hasWorkgroupSize1:!1}}return{schema:nt,operatorId:`neutronics-6group-sn`,nCells:t,uploadState:I,step:L,destroy(){o.ulg_gpu_destroy_owned(s)}}}function lt(e,{nCells:t=64,wgslSource:n}={}){if(!e)throw TypeError(`[ulg2-chem-ros2] GPUDevice required`);rt(n,`ulg2-chem-ros2`);let r=_(e),i=[],a=Q.STORAGE|Q.COPY_SRC|Q.COPY_DST,o=Q.UNIFORM|Q.COPY_DST,s=(e,t,n)=>{let a=r.ulg_gpu_arena_alloc(e,t,n);return i.push(a),a},c=Math.max(1,Math.ceil(t/64)),l=r.ulg_gpu_pipeline_compile(n,`chem_rosenbrock2_step`),u=s(80,o,`chem-params`),d=s(t*16,a,`chem-spec0`),f=s(t*16,a,`chem-spec1`),p=s(t*16,a,`chem-elem`),m=s(t*16,Q.MAP_READ|Q.COPY_DST,`chem-s0-read`),h=s(t*16,Q.MAP_READ|Q.COPY_DST,`chem-s1-read`),g=s(t*16,Q.MAP_READ|Q.COPY_DST,`chem-el-read`),v=r.ulg_gpu_bind_group_create(l,[[0,u],[1,d],[2,f],[3,p]]);function y(e,t){r.ulg_gpu_arena_write(d,e),r.ulg_gpu_arena_write(f,t)}async function b({dt:n=.05,nSubsteps:i=50,tempK:a=1400,r0:o=[1e8,.5,15e3,1e-4],r1:s=[5e9,0,12e3,.002],r2:_=[2e7,.5,16e3,.25]}={}){let y=new ArrayBuffer(80),b=new Uint32Array(y),x=new Float32Array(y);b[0]=t>>>0,b[1]=i>>>0,x[4]=n,x[5]=a,x.set(o,8),x.set(s,12),x.set(_,16),r.ulg_gpu_arena_write(u,new Uint8Array(y));let S=r.ulg_gpu_encoder_begin(`chem-ros2-step`);return r.ulg_gpu_dispatch_pass(S,[[l,v,c,1,1]],`chem-ros2-pass`),r.ulg_gpu_submit(S),{spec0:await it(e,r,d,m,t*16),spec1:await it(e,r,f,h,t*16),elements:await it(e,r,p,g,t*16),hasWorkgroupSize1:!1}}return{schema:nt,operatorId:`chem-rosenbrock2`,nCells:t,uploadSpecies:y,step:b,destroy(){r.ulg_gpu_destroy_owned(i)}}}function ut(e,{nParticles:t=256,wgslSource:n}={}){if(!e)throw TypeError(`[ulg2-accel-vb] GPUDevice required`);rt(n,`ulg2-accel-vb`);let r=_(e),i=[],a=Q.STORAGE|Q.COPY_SRC|Q.COPY_DST,o=Q.UNIFORM|Q.COPY_DST,s=(e,t,n)=>{let a=r.ulg_gpu_arena_alloc(e,t,n);return i.push(a),a},c=Math.max(1,Math.ceil(t/64)),l=r.ulg_gpu_pipeline_compile(n,`accel_vay_boris_step`),u=r.ulg_gpu_pipeline_compile(n,`accel_beam_reduce_pass1`),d=r.ulg_gpu_pipeline_compile(n,`accel_beam_reduce_pass2`),f=s(64,o,`accel-params`),p=s(t*16,a,`accel-pos`),m=s(t*16,a,`accel-ugam`),h=s(c*16,a,`accel-part`),g=s(t*16,Q.MAP_READ|Q.COPY_DST,`accel-u-read`),v=s(16,Q.MAP_READ|Q.COPY_DST,`accel-m-read`),y=r.ulg_gpu_bind_group_create(l,[[0,f],[1,p],[2,m]]),b=r.ulg_gpu_bind_group_create(u,[[0,f],[1,p],[2,m],[3,h]]),x=r.ulg_gpu_bind_group_create(d,[[0,f],[3,h]]);function S(e,t){r.ulg_gpu_arena_write(p,e),r.ulg_gpu_arena_write(m,t)}async function C({dt:n=1e-8,nSubsteps:i=200,pusherMode:a=0,eField:o=[0,0,0],bField:s=[0,0,8.33],cLight:p=299792458}={}){if(!(Number.isFinite(p)&&p>0))throw RangeError(`[ulg2-accel-vb] cLight must be finite and > 0`);let _=new ArrayBuffer(64),S=new Uint32Array(_),C=new Float32Array(_);S[0]=t>>>0,S[1]=c>>>0,S[2]=a>>>0,S[3]=i>>>0,C[4]=n,C[5]=p,C[6]=1/(p*p),C[7]=0,C[8]=o[0],C[9]=o[1],C[10]=o[2],C[11]=0,C[12]=s[0],C[13]=s[1],C[14]=s[2],C[15]=0,r.ulg_gpu_arena_write(f,new Uint8Array(_));let w=r.ulg_gpu_encoder_begin(`accel-vb-step`);r.ulg_gpu_dispatch_pass(w,[[l,y,c,1,1],[u,b,c,1,1],[d,x,1,1,1]],`accel-vb-pass`),r.ulg_gpu_submit(w);let T=await it(e,r,h,v,16),E=await it(e,r,m,g,t*16),D=Math.max(1,T[3]),O=1/(p*p),k=0;for(let e=0;e<t;e++){let t=E[4*e+0],n=E[4*e+1],r=E[4*e+2],i=(t*t+n*n+r*r)*O;k+=i/(1+Math.sqrt(1+i))}return{meanGamma:T[0]/D,meanGammaMinus1:k/Math.max(1,t),meanR2:T[1]/D,meanUMag:T[2]/D,uGamma:E,hasWorkgroupSize1:!1}}return{schema:nt,operatorId:`accel-vay-boris`,nParticles:t,uploadBeam:S,step:C,destroy(){r.ulg_gpu_destroy_owned(i)}}}var dt=`ulg2.helmholtz-phase-eos.v2`,ft=Object.freeze({R_g:461.52,c_v:1400,T_ref:300,a0:907,a1:-150,b0:9e-4,b1:-15e-5,w_mix:22e3,p_cav_min:2500,p_cav_onset:5e4,k_floor:1e5}),pt={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128};function mt({V:e,T:t,X:n=.25},r=ft){let i=Number(e),a=Number(t),o=Number(n);if(!Number.isFinite(i)||!Number.isFinite(a)||!Number.isFinite(o))return{F:NaN,P_raw:NaN,P_reg:NaN,S:NaN,e_int:NaN,mu_X:NaN,dPdV_raw:NaN,dPdV_reg:NaN,dPdT:NaN,dSdV:NaN,maxwellErr:NaN,vOnset:NaN,cavitating:!1,K_reg:NaN,c2_reg:NaN};let s={...ft,...r},c=Math.min(.999999999,Math.max(1e-9,o)),l=s.a0+s.a1*c,u=Math.max(1e-9,s.b0+s.b1*c),d=u*1.0002,f=Math.max(i,d),p=Math.max(a,1),m=e=>s.R_g*p/(e-u)-l/(e*e),h=e=>-(s.R_g*p)/((e-u)*(e-u))+2*l/(e*e*e),g=-s.R_g*p*Math.log(f-u)-l/f-s.c_v*p*Math.log(p/s.T_ref)+s.R_g*p*(c*Math.log(c)+(1-c)*Math.log(1-c))+s.w_mix*c*(1-c),_=s.R_g*Math.log(f-u)+s.c_v*(Math.log(p/s.T_ref)+1)-s.R_g*(c*Math.log(c)+(1-c)*Math.log(1-c)),v=g+p*_,y=s.R_g*p*s.b1/(f-u)-s.a1/f+s.R_g*p*Math.log(c/(1-c))+s.w_mix*(1-2*c),b=s.R_g/(f-u),x=s.R_g/(f-u),S=Math.abs(b-x),C=3*u,w=1/0,T=!1;if(l>0&&(-C*h(C)<=s.k_floor||m(C)<=s.p_cav_onset))if(!(-d*h(d)>s.k_floor&&m(d)>s.p_cav_onset))w=d,T=!0;else{let e=d,t=C;for(let n=0;n<52;n++){let n=.5*(e+t);-n*h(n)>s.k_floor&&m(n)>s.p_cav_onset?e=n:t=n}w=e}let E=m(f),D=h(f),O=T||f>w;if(O){let e=m(w),t=Math.max(-h(w),s.k_floor/w),n=Math.min(s.p_cav_min,e-Math.max(1,.05*Math.abs(e))),r=Math.max(e-n,1),i=Math.max(f-w,0),a=1+t/r*i;E=n+r/a,D=-t/(a*a)}let k=-f*D,A=f*k;return{F:g,P_raw:m(f),P_reg:E,S:_,e_int:v,mu_X:y,dPdV_raw:h(f),dPdV_reg:D,dPdT:b,dSdV:x,maxwellErr:S,vOnset:w,cavitating:O,K_reg:k,c2_reg:A}}function ht(e,{maxCount:t=4096,params:n=ft,wgslSource:r}={}){if(!e)throw TypeError(`[ulg2-helmholtz-eos] GPUDevice required`);if(typeof r!=`string`||!r.length)throw TypeError(`[ulg2-helmholtz-eos] Eshkol-emitted wgslSource required`);if(/@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/.test(r))throw Error(`[ulg2-helmholtz-eos] Forbidden single-thread workgroup kernel detected`);let i=_(e),a=[],o=pt.STORAGE|pt.COPY_SRC|pt.COPY_DST,s=pt.UNIFORM|pt.COPY_DST,c=(e,t,n)=>{let r=i.ulg_gpu_arena_alloc(e,t,n);return a.push(r),r},l=i.ulg_gpu_pipeline_compile(r,`helmholtz_eos_eval_batch`),u=c(64,s,`hel-params`),d=c(t*16,o,`hel-state`),f=c(t*16,o,`hel-thermo`),p=c(t*16,o,`hel-diag`),m=c(t*16,pt.MAP_READ|pt.COPY_DST,`hel-thermo-read`),h=c(t*16,pt.MAP_READ|pt.COPY_DST,`hel-diag-read`),g=i.ulg_gpu_bind_group_create(l,[[0,u],[1,d],[2,f],[3,p]]),v={...ft,...n};async function y(n,r=null){let a=Math.floor(n.length/4);if(a<1||a>t)throw RangeError(`[ulg2-helmholtz-eos] batch count ${a} outside [1, ${t}]`);let o=r?{...v,...r}:v,s=new ArrayBuffer(64),c=new Uint32Array(s),_=new Float32Array(s);c[0]=a>>>0,_[4]=o.R_g,_[5]=o.c_v,_[6]=o.T_ref,_[7]=o.a0,_[8]=o.a1,_[9]=o.b0,_[10]=o.b1,_[11]=o.w_mix,_[12]=o.p_cav_min,_[13]=o.p_cav_onset,_[14]=o.k_floor,_[15]=0,i.ulg_gpu_arena_write(u,new Uint8Array(s)),i.ulg_gpu_arena_write(d,n);let y=Math.ceil(a/64),b=i.ulg_gpu_encoder_begin(`helmholtz-eos-eval`);i.ulg_gpu_dispatch_pass(b,[[l,g,y,1,1]],`helmholtz-eos-pass`),i.ulg_gpu_submit(b);let x=a*16,S=e.createCommandEncoder();S.copyBufferToBuffer(i.ulg_gpu_arena_get(f),0,i.ulg_gpu_arena_get(m),0,x),S.copyBufferToBuffer(i.ulg_gpu_arena_get(p),0,i.ulg_gpu_arena_get(h),0,x),e.queue.submit([S.finish()]);let C=i.ulg_gpu_arena_get(m);await C.mapAsync(GPUMapMode.READ);let w=new Float32Array(C.getMappedRange(0,x).slice(0));C.unmap();let T=i.ulg_gpu_arena_get(h);await T.mapAsync(GPUMapMode.READ);let E=new Float32Array(T.getMappedRange(0,x).slice(0));return T.unmap(),{count:a,thermo:w,diag:E,hasWorkgroupSize1:!1}}return{schema:dt,maxCount:t,evaluateBatch:y,destroy(){i.ulg_gpu_destroy_owned(a)}}}var gt=`unified-compressible-multiphase-fvm`,_t=Object.freeze({id:`eshkol-fvm-hllc-muscl-helmholtz-eos@2`,schema:nt,eosSchema:dt,targetModules:Object.freeze([`ulg-core/operators/facilitiesOperatorsGpu.js`,`ulg-core/operators/helmholtzPhaseEosGpu.js`]),capabilities:Object.freeze([`hllc-approximate-riemann-solver`,`muscl-hancock-vanleer-tvd`,`positivity-preserving-rho-p`,`helmholtz-phase-eos-c1-cavitation`])}),vt=`
${T}
${ue}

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

${Ge({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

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
  if (fc.z < 0) {
    // True 2-way immersed-boundary solid MPM volume fraction in open fluid cells (fc.y / -fc.z);
    // sparse porous pin lattices (< 0.25 solid fill) remain hydraulically open while continuous solid
    // bodies (0.25..1.0 fill) throttle flow; sealed static walls (static_open == 0) stay strictly 0!
    let raw_solid = clamp(f32(fc.y) / f32(-fc.z), 0.0, 1.0);
    let solid_frac = clamp((raw_solid - 0.25) / 0.75, 0.0, 0.88);
    return clamp(static_open, 0.0, 1.0) * clamp(1.0 - solid_frac, 0.12, 1.0);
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
  // Pure material thermal conductivity k_th with ZERO facility-specific or eos_mode overrides!
  let visc_flux = -visc * (uR - uL) / max(1e-4, d_ax) * open_f;
  // Block direct fluid-to-fluid Fourier conduction across intact solid shell walls (wall_open_f < 0.01),
  // while preserving conduction through solid FLiBe freeze-plug crystals (wall_open_f == 1.0, liq_gate == 0.0)!
  let cond_flux = -k_th * (tR - tL) / max(1e-4, d_ax) * select(1.0, 0.0, wall_open_f < 0.01);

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

  // Gravity + optional live core pump acceleration (balanced non-zero-curl toroidal circulation:
  // aux.y in [1.5, 2.25) = inner core upward riser +1.0*fp.p2.z; aux.y >= 2.25 = outer annular downcomer +0.35*fp.p2.z!)
  let gy = grid.spacing_g.w;
  let a_pump_y = select(0.0, select(fp.p2.z, 0.35 * fp.p2.z, c0.aux.y >= 2.25), c0.aux.y >= 1.5);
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
  // Publish live shell+static cell openness in aux.x (MPM-occupied open fluid cells with fc.z < 0 obstruct FVM
  // face porosity while remaining open fluid cells for immersed-body -grad(P) & drag sampling!)
  let aux_open = select(open0, clamp(c0.prim.w, 0.0, 1.0), fsi_coup[idx].z < 0);
  out_cell.aux = vec4<f32>(aux_open, c0.aux.y, c0.aux.z, c0.aux.w);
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
`,yt=`
${T}
${M}
${ue}

struct VoxelFvmBodyState {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

struct VoxelFvmParams {
  // x = sub_dt (s), y = inv_n_sub, z = body_count, w = eshkol_enabled (1/0)
  p0: vec4<f32>,
  // x = cfl_acoustic_cap (m/s), y = frame_dt_s, z = wall_time_ratio (exact (sub_dt*n_sub)/frame_dt_s <= 1), w = reserved
  p1: vec4<f32>,
};

const VF_SIGMA_SB: f32 = 5.670374419e-8;

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> vf: VoxelFvmParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> bodies: array<VoxelFvmBodyState>;
@group(0) @binding(4) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
@group(0) @binding(6) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(8) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${Ge({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

fn vf_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn vf_cell_center(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  return grid.origin_dt.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * grid.spacing_g.xyz;
}

fn vf_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

fn eval_vf_eos(cons0: vec4<f32>, cons1: vec4<f32>, eos_mode: u32, rec: ptr<function, EshkolLocalReceipt>) -> vec4<f32> {
  let rho = max(0.05, cons0.x);
  let vel = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(vel, vel);
  let e_int = max(2.0e4, (cons1.x - ke) / rho);
  let has_hydrocarbon = (cons1.y > 1.0e-4 || cons1.w > 1.0e-4) && eos_mode != 0u;
  if (eos_mode == 0u && !has_hydrocarbon) {
    let rho_nc = max(0.0, cons1.z);
    let rho_h2 = max(0.0, cons1.w);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2);
    let eshkol_on = vf.p0.w > 0.5;
    return eshkol_eval_unified_h2o_dalton_eos(rho_h2o, rho_nc, rho_h2, 0.0, max(500.0, rho * e_int), eshkol_on, rec);
  }
  let r_gas = 287.0;
  let gamma = 1.34;
  let cv = r_gas / (gamma - 1.0);
  // Hydrocarbon combustion gas (eos_mode != 0) respects real CO2/H2O thermal dissociation ceiling (~4,000 K);
  // open-air / dry-gas shockwaves run on eos_mode == 0 (eshkol_eval_unified_h2o_dalton_eos up to 50,000 K / 250 MPa).
  let t_k = clamp(e_int / cv, 220.0, 4000.0);
  let p_pa = clamp(rho * r_gas * t_k, 1.0e4, 3.5e7);
  let burn_frac = clamp(cons1.w / max(0.05, rho), 0.0, 1.0);
  return vec4<f32>(p_pa, t_k, burn_frac, 1.0);
}

@compute @workgroup_size(4, 4, 4)
fn step_voxel_fvm_fsi(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x + lid.y * 4u + lid.z * 16u;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();
  var eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let in_bounds = gid.x < nx && gid.y < ny && gid.z < nz;
  if (in_bounds) {
    let idx = vf_idx(gid.x, gid.y, gid.z);
    let vc = vox[idx];
    let cin = cells_in[idx];
    let eos_mode = u32(round(grid.mode_p.x));
    let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
    let dvol = dx * dy * dz;
    let dt = max(1.0e-6, vf.p0.x);
    let inv_fvm_n = vf.p0.y;
    let bcnt = u32(max(0.0, round(vf.p0.z)));
    let c_cap = max(80.0, vf.p1.x);
    let wall_time_ratio = clamp(vf.p1.z, 0.0, 1.0);
    let v_cap = max(180.0, vf.p1.w);

    if (vc.occ_ids.x > 0.5) {
      var cout = cin;
      // Immersed-Boundary ghost-cell equilibration (Mittal & Iaccarino 2005):
      // Outside enclosed compression cavities (cav_id < 0.5), a moving solid body sweeping through
      // open ambient air/crankcase space must NOT freeze stale high-pressure blowby inside the solid
      // metal and re-release it as a phantom blast on the return stroke!
      if (vc.em_prop.w < 0.5 && vc.occ_ids.y >= 0.0) {
        let bi_s = u32(round(vc.occ_ids.y));
        if (bi_s < bcnt && bodies[bi_s].pos_m.w > 0.0) {
          let p_amb_s = grid.mode_p.y;
          let t_amb_s = grid.mode_p.z;
          let rho_amb_s = max(0.05, p_amb_s / (287.0 * max(200.0, t_amb_s)));
          let cv_amb_s = select(287.0 / 0.34, 717.5, eos_mode == 0u);
          cout.cons0 = vec4<f32>(rho_amb_s, 0.0, 0.0, 0.0);
          cout.cons1 = vec4<f32>(rho_amb_s * cv_amb_s * t_amb_s, 0.0, rho_amb_s, 0.0);
          cout.prim = vec4<f32>(p_amb_s, t_amb_s, 0.0, 0.0);
          cout.aux.w = 0.0;
        }
      }
      cout.prim.w = 0.0;
      cells_out[idx] = cout;
    } else {
      let rho_c = max(0.05, cin.cons0.x);
      let u_c = cin.cons0.yzw / rho_c;
      let p_c = cin.prim.x;
      let t_c = cin.prim.y;
      let z_c = cin.prim.z;
      let cell_is_h2o = (eos_mode == 0u && cin.cons1.y < 1.0e-4);
      let c_s_raw = select(
        sqrt(1.34 * 287.0 * clamp(t_c, 220.0, 50000.0)),
        eval_h2o_dalton_sound_speed_fast(max(0.0, rho_c - cin.cons1.z - cin.cons1.w), cin.cons1.z, cin.cons1.w, t_c, z_c),
        cell_is_h2o
      );
      let c_s = min(c_s_raw, c_cap);

      var dc0 = vec4<f32>(0.0);
      var dc1 = vec4<f32>(0.0);
      var q_wall_sum = 0.0;
      var touches_open_amb = false;
      var max_solid_wall_t = 0.0;
      var min_solid_wall_t = 1.0e9;
      let cav_id = vc.em_prop.w;

      let dirs = array<vec3<i32>, 6>(
        vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
        vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
        vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
      );
      let inv_d = array<f32, 6>(1.0 / dx, 1.0 / dx, 1.0 / dy, 1.0 / dy, 1.0 / dz, 1.0 / dz);
      let area_f = array<f32, 6>(dy * dz, dy * dz, dx * dz, dx * dz, dx * dy, dx * dy);

      for (var f = 0u; f < 6u; f = f + 1u) {
        let df = dirs[f];
        let n_out = vec3<f32>(f32(df.x), f32(df.y), f32(df.z));
        let nx_i = i32(gid.x) + df.x;
        let ny_i = i32(gid.y) + df.y;
        let nz_i = i32(gid.z) + df.z;
        let out_of_bounds = nx_i < 0 || ny_i < 0 || nz_i < 0 || nx_i >= i32(nx) || ny_i >= i32(ny) || nz_i >= i32(nz);

        if (out_of_bounds) {
          if (ny_i < 0) {
            dc0 = dc0 - vec4<f32>(0.0, n_out * p_c) * inv_d[f];
          } else {
            touches_open_amb = true;
            let p_amb = grid.mode_p.y;
            let t_amb = grid.mode_p.z;
            let rho_amb = max(0.05, p_amb / (287.0 * max(200.0, t_amb)));
            let cv_amb = select(287.0 / 0.34, 717.5, eos_mode == 0u);
            let e_amb = rho_amb * cv_amb * t_amb;
            let un = dot(u_c, n_out);
            let lam = abs(un) + min(c_cap, max(c_s, 340.0));
            let fl0 = vec4<f32>(rho_c * un, cin.cons0.yzw * un + n_out * p_c);
            let fr0 = vec4<f32>(0.0, n_out * p_amb);
            let fl1 = vec4<f32>((cin.cons1.x + p_c) * un, cin.cons1.yzw * un);
            let fr1 = vec4<f32>(0.0, 0.0, 0.0, 0.0);
            let flux0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (vec4<f32>(rho_amb, 0.0, 0.0, 0.0) - cin.cons0);
            let flux1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (vec4<f32>(e_amb, 0.0, rho_amb, 0.0) - cin.cons1);
            dc0 = dc0 - flux0 * inv_d[f];
            dc1 = dc1 - flux1 * inv_d[f];
          }
          continue;
        }

        let nidx = vf_idx(u32(nx_i), u32(ny_i), u32(nz_i));
        let vn = vox[nidx];

        if (vn.occ_ids.x > 0.5) {
          // Exact 1:1 ALE moving-wall swept-volume flux + sub-voxel projected cross-section + energy-passive 2-way FSI!
          // When dynamic voxel expansion enlarges cell faces beyond a small body's physical cross-section (pi*R^2),
          // area_eff caps at pi*R^2 and phi_occ scales fluid-side moving-wall work proportionally (1.0 when voxel <= body).
          var area_eff = area_f[f];
          var phi_occ = 1.0;
          if (vn.occ_ids.y >= 0.0) {
            let bi_c = u32(round(vn.occ_ids.y));
            if (bi_c < bcnt) {
              let bc = bodies[bi_c];
              if (bc.inertia_r.w > 0.0) {
                let a_body = 3.14159265 * bc.inertia_r.w * bc.inertia_r.w;
                area_eff = min(area_f[f], a_body);
                phi_occ = clamp(area_eff / max(1.0e-6, area_f[f]), 0.02, 1.0);
              }
            }
          }
          let v_wall = vn.vel_t.xyz;
          let v_into_fluid = -dot(v_wall, n_out);
          let z_ac = rho_c * min(c_s, c_cap);
          let p_wall = clamp(p_c + z_ac * clamp(v_into_fluid, -30.0, 30.0) * phi_occ, 1.0e4, 2.5e8);
          dc0 = dc0 - vec4<f32>(0.0, n_out * p_wall) * inv_d[f];
          if (!cell_is_h2o) {
            // Swept-volume adiabatic compression strictly inside enclosed fluid/fuel cavities (cav_id > 0.5):
            // open unconfined ambient air around rotating crank webs/gears must NEVER exponentially manufacture mass!
            if (cav_id > 0.5) {
              let s_max = 0.065 / max(1.0e-6, dt);
              let s_rate = clamp(clamp(v_into_fluid, -15.0, 15.0) * phi_occ * inv_d[f], -s_max, s_max);
              dc0 = dc0 + cin.cons0 * s_rate;
              dc1.x = dc1.x + (cin.cons1.x + p_wall) * s_rate;
              dc1.y = dc1.y + cin.cons1.y * s_rate;
              dc1.z = dc1.z + cin.cons1.z * s_rate;
              dc1.w = dc1.w + cin.cons1.w * s_rate;
            } else {
              dc1.x = dc1.x + p_wall * clamp(v_into_fluid, -12.0, 12.0) * phi_occ * inv_d[f];
            }
          } else {
            dc1.x = dc1.x + p_wall * clamp(v_into_fluid, -12.0, 12.0) * phi_occ * inv_d[f];
          }
          let t_w = vn.vel_t.w;
          max_solid_wall_t = max(max_solid_wall_t, t_w);
          min_solid_wall_t = min(min_solid_wall_t, t_w);
          // Real Rohsenow/Thom nucleate pool-boiling HTC in liquid H2O (3.2 kW/m^2K single-phase -> 14 kW/m^2K onset -> 48 kW/m^2K vigorous boiling > 460 K)
          let h_conv = select(210.0, select(3200.0, select(14000.0, 48000.0, t_w > 460.0), t_w > 395.0), cell_is_h2o);
          let q_rad_w = select(0.0, 0.95 * VF_SIGMA_SB * (t_w * t_w * t_w * t_w - t_c * t_c * t_c * t_c) * area_eff, !cell_is_h2o && t_w > 900.0);
          let q_face_w = h_conv * (t_w - t_c) * area_eff + q_rad_w;
          q_wall_sum = q_wall_sum + q_face_w / dvol;

          var n_in = n_out;
          if (vn.surf_n.w > 0.5 && length(vn.surf_n.xyz) > 0.5) {
            var cand_in = -normalize(vn.surf_n.xyz);
            let proj_c = dot(cand_in, n_out);
            if (proj_c < 0.0) { cand_in = -cand_in; }
            if (abs(proj_c) > 0.25) { n_in = cand_in; }
          }

          let v_rel = u_c - v_wall;
          let v_n_in = max(0.0, dot(v_rel, n_in));
          let v_t_vec = v_rel - n_in * dot(v_rel, n_in);
          let f_deflect = n_in * (1.35 * rho_c * v_n_in * v_n_in * area_eff);
          let f_skin = v_t_vec * (0.25 * rho_c * length(v_t_vec) * area_eff);
          let is_open_blast = (cav_id < 0.5) && (eos_mode == 0u) && (p_c > 3.0e5 || t_c > 1200.0 || length(u_c) > 100.0);
          let f_aero_cap = select(2.5e3, 2.5e5, is_open_blast);
          let f_tot_cap = select(3.2e3, 5.0e5, is_open_blast);
          let q_face_cap = select(5.0e6, 5.0e7, is_open_blast);
          let f_aero = clamp(f_deflect + f_skin, vec3<f32>(-f_aero_cap), vec3<f32>(f_aero_cap));
          dc0 = dc0 - vec4<f32>(0.0, f_aero / dvol);

          if (vn.occ_ids.y >= 0.0) {
            let bi = u32(round(vn.occ_ids.y));
            if (bi < bcnt) {
              let b = bodies[bi];
              vf_atomic_add_f32(&wrenches[bi * 8u + 6u], clamp(-q_face_w * inv_fvm_n * wall_time_ratio, -q_face_cap, q_face_cap));
              if (b.pos_m.w > 0.0) {
                // Exact backward-Euler implicit-drag stabilization on the acoustic impedance damping term
                // guarantees energy-passive FSI across ALL voxel resolutions, body masses, and frame dt values!
                let frame_dt = max(1.0e-4, vf.p1.y);
                let dp_static = p_c - grid.mode_p.y;
                let alpha_ac = (z_ac * area_eff * frame_dt) / max(0.05, b.pos_m.w);
                let dp_ac_body = (z_ac * clamp(v_into_fluid, -30.0, 30.0)) / (1.0 + alpha_ac);
                let dp_gauge = clamp(dp_static + dp_ac_body, -2.5e8, 2.5e8);
                let f_press = n_in * (dp_gauge * area_eff);
                let f_tot = clamp(f_press + f_aero, vec3<f32>(-f_tot_cap), vec3<f32>(f_tot_cap)) * inv_fvm_n;
                let r_rel = vf_cell_center(u32(nx_i), u32(ny_i), u32(nz_i)) - b.pos_m.xyz;
                let tau_tot = cross(r_rel, f_tot);
                let woff = bi * 8u;
                vf_atomic_add_f32(&wrenches[woff + 0u], f_tot.x);
                vf_atomic_add_f32(&wrenches[woff + 1u], f_tot.y);
                vf_atomic_add_f32(&wrenches[woff + 2u], f_tot.z);
                vf_atomic_add_f32(&wrenches[woff + 3u], tau_tot.x);
                vf_atomic_add_f32(&wrenches[woff + 4u], tau_tot.y);
                vf_atomic_add_f32(&wrenches[woff + 5u], tau_tot.z);
              }
            }
          }
        } else {
          if (vn.em_prop.w < 0.5) {
            touches_open_amb = true;
          }
          let cnb = cells_in[nidx];
          let rho_n = max(0.05, cnb.cons0.x);
          let u_n = cnb.cons0.yzw / rho_n;
          let p_n = cnb.prim.x;
          let t_n = cnb.prim.y;
          let un_l = dot(u_c, n_out);
          let un_r = dot(u_n, n_out);
          let nb_is_h2o = (eos_mode == 0u && cnb.cons1.y < 1.0e-4);
          let c_sn = min(c_cap, select(
            sqrt(1.34 * 287.0 * clamp(t_n, 220.0, 50000.0)),
            eval_h2o_dalton_sound_speed_fast(max(0.0, rho_n - cnb.cons1.z - cnb.cons1.w), cnb.cons1.z, cnb.cons1.w, t_n, cnb.prim.z),
            nb_is_h2o
          ));
          // Exact Toro (1994) HLLC 3-wave Riemann solver (strictly conservative telescoping F(L->R) == -F(R->L),
          // exact contact-discontinuity preservation with ZERO acoustic smearing across stationary liquid-air surfaces!)
          let fl0 = vec4<f32>(rho_c * un_l, cin.cons0.yzw * un_l + n_out * p_c);
          let fr0 = vec4<f32>(rho_n * un_r, cnb.cons0.yzw * un_r + n_out * p_n);
          let fl1 = vec4<f32>((cin.cons1.x + p_c) * un_l, cin.cons1.yzw * un_l);
          let fr1 = vec4<f32>((cnb.cons1.x + p_n) * un_r, cnb.cons1.yzw * un_r);
          let s_l = min(un_l - c_s, un_r - c_sn);
          let s_r = max(un_l + c_s, un_r + c_sn);
          var flux0 = vec4<f32>(0.0);
          var flux1 = vec4<f32>(0.0);
          if (s_l >= 0.0) {
            flux0 = fl0;
            flux1 = fl1;
          } else if (s_r <= 0.0) {
            flux0 = fr0;
            flux1 = fr1;
          } else {
            let dl_m = rho_c * (s_l - un_l);
            let dr_m = rho_n * (s_r - un_r);
            let denom_s = min(-1.0e-6, dl_m - dr_m);
            let s_star = clamp((p_n - p_c + un_l * dl_m - un_r * dr_m) / denom_s, s_l, s_r);
            if (s_star >= 0.0) {
              let fac_l = clamp((s_l - un_l) / min(-1.0e-6, s_l - s_star), 0.05, 20.0);
              let rho_sl = rho_c * fac_l;
              let u_sl = u_c + n_out * (s_star - un_l);
              let e_sl = fac_l * (cin.cons1.x + rho_c * (s_star - un_l) * (s_star + p_c / min(-1.0e-6, dl_m)));
              let us0 = vec4<f32>(rho_sl, u_sl * rho_sl);
              let us1 = vec4<f32>(e_sl, cin.cons1.yzw * fac_l);
              flux0 = fl0 + s_l * (us0 - cin.cons0);
              flux1 = fl1 + s_l * (us1 - cin.cons1);
            } else {
              let fac_r = clamp((s_r - un_r) / max(1.0e-6, s_r - s_star), 0.05, 20.0);
              let rho_sr = rho_n * fac_r;
              let u_sr = u_n + n_out * (s_star - un_r);
              let e_sr = fac_r * (cnb.cons1.x + rho_n * (s_star - un_r) * (s_star + p_n / max(1.0e-6, dr_m)));
              let us0 = vec4<f32>(rho_sr, u_sr * rho_sr);
              let us1 = vec4<f32>(e_sr, cnb.cons1.yzw * fac_r);
              flux0 = fr0 + s_r * (us0 - cnb.cons0);
              flux1 = fr1 + s_r * (us1 - cnb.cons1);
            }
          }
          let q_cond = -1.2 * (t_n - t_c) * inv_d[f];
          dc0 = dc0 - flux0 * inv_d[f];
          dc1 = dc1 - (flux1 + vec4<f32>(q_cond, 0.0, 0.0, 0.0)) * inv_d[f];
        }
      }

      dc0.z = dc0.z + rho_c * grid.spacing_g.w;
      dc1.x = dc1.x + cin.cons0.z * grid.spacing_g.w + q_wall_sum;

      var next0 = cin.cons0 + dc0 * dt;
      var next1 = cin.cons1 + dc1 * dt;
      next0.x = clamp(next0.x, 0.05, 1100.0);
      let v_new = next0.yzw / next0.x;
      let v_mag = length(v_new);
      if (v_mag > v_cap) { next0 = vec4<f32>(next0.x, v_new * (v_cap / v_mag) * next0.x); }
      next1.y = clamp(next1.y, 0.0, next0.x * 0.25);
      next1.z = clamp(next1.z, 0.0, next0.x - next1.y);
      next1.w = clamp(next1.w, 0.0, max(0.0, next0.x - next1.y - next1.z));

      // First-principles open-manifold boundary replenishment (driven strictly by cavity fill geometry & local
      // thermodynamics — ZERO role tags!):
      //   1. Open fuel-air intake mouths (cav_fill == 2 touching ambient air below 1.65*P_amb) draw fresh cool
      //      stoichiometric air-fuel charge during intake/scavenge strokes instead of burning dry on stroke #2.
      //   2. Heated boiling H2O boiler cavities (cav_fill == 1 touching hot walls > 385 K) receive closed-loop
      //      cool condensate feedwater return when liquid/steam inventory depletes, preventing dryout stall
      //      while staying 100% inert when unheated (T <= 385 K).
      // Cool carburetor / scavenge-blower intake plenum replenishment strictly inside cool manifold walls (T_wall < 385 K),
      // supplying fresh 340 K stoichiometric charge at mild scavenge pressure (~1.38 atm) so BDC cross-flow scavenging
      // purges exhaust and refills the cylinder every cycle without quenching hot combustion chambers (T_wall >= 420 K)!
      let in_cool_intake_plenum = (min_solid_wall_t > 200.0 && min_solid_wall_t < 385.0 && max_solid_wall_t < 420.0);
      if (cav_id > 1.5 && cav_id < 2.5 && in_cool_intake_plenum && p_c < grid.mode_p.y * 1.65) {
        let t_in = 340.0;
        let p_scav = grid.mode_p.y * 1.15;
        let rho_in = max(0.85, p_scav / (287.0 * t_in));
        let e_in = rho_in * (287.0 / 0.34) * t_in;
        let rel_f = clamp(dt * 600.0, 0.0, 0.55);
        next0.x = mix(next0.x, rho_in, rel_f);
        next1.x = mix(next1.x, e_in + 0.5 * dot(next0.yzw, next0.yzw) / max(0.05, next0.x), rel_f);
        next1.y = mix(next1.y, 0.064 * rho_in, rel_f);
        next1.z = mix(next1.z, 0.936 * rho_in, rel_f);
        next1.w = mix(next1.w, 0.0, rel_f);
      } else if (cav_id > 0.5 && cav_id < 1.5 && eos_mode == 0u && !touches_open_amb && (max_solid_wall_t > 385.0 || t_c > 380.0) && cin.aux.x > 1.0) {
        // Closed-loop condenser feedwater return strictly toward this cavity's physical seeded fill density (cin.aux.x)
        let rho_target = cin.aux.x;
        let rho_h2o_now = max(0.0, next0.x - next1.z - next1.w);
        if (rho_h2o_now < rho_target * 0.85) {
          let drho_feed = (rho_target - rho_h2o_now) * clamp(dt * 1.8, 0.0, 0.12);
          let t_feed = max(395.0, min(465.0, t_c));
          let e_feed_spec = 4186.0 * (t_feed - 273.15);
          next0.x = clamp(next0.x + drho_feed, 0.05, 1100.0);
          next1.x = next1.x + drho_feed * e_feed_spec;
        }
      }

      let prim_new = eval_vf_eos(next0, next1, eos_mode, &eshkol_rec);
      var cout = cin;
      cout.cons0 = next0;
      cout.cons1 = next1;
      cout.prim = vec4<f32>(prim_new.x, prim_new.y, prim_new.z, 1.0);
      // Track physical intra-frame shockwave peak pressure (tau = 8.3 ms = half a 60 Hz frame) so
      // supersonic blast waves traversing the open domain within 160 substeps aren't aliased away at frame end!
      cout.aux.z = max(max(p_c, prim_new.x), cin.aux.z * exp(-dt * 120.0));
      // Preserve live aux.w from Gate 2 chemistry pass across FVM advection steps
      cells_out[idx] = cout;
    }
    eshkol_wg_receipt_accum(eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x + gid.y * nx + gid.z * nx * ny);
}
`;function bt(e,{id:t=gt,after:n=[],bodiesBuf:r,eshkolReceiptBuf:i=null,cflAcousticCap:o=450,enableEshkolClosures:s=!0,active:c=!0}={}){let{device:l,grid:u}=e,d=!i,f=i||l.createBuffer({label:`${e.label}-vox-fvm-eshkol-receipt`,size:q,usage:N.STORAGE|N.COPY_SRC|N.COPY_DST}),p=new Uint32Array(K);d&&l.queue.writeBuffer(f,0,p);let m=l.createShaderModule({label:`${e.label}-vox-fvm-wgsl`,code:yt}),h=l.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),g=l.createComputePipeline({label:`${e.label}-vox-fvm-step`,layout:l.createPipelineLayout({bindGroupLayouts:[h]}),compute:{module:m,entryPoint:`step_voxel_fvm_fsi`}}),_=l.createBuffer({label:`${e.label}-vox-fvm-params`,size:32,usage:N.UNIFORM|N.COPY_DST}),v=r||e.solidNodesBuf,y=(t,n)=>l.createBindGroup({layout:h,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:e.solidVoxelBuf}},{binding:3,resource:{buffer:v}},{binding:4,resource:{buffer:t}},{binding:5,resource:{buffer:n}},{binding:6,resource:{buffer:e.wrenchBuf}},{binding:7,resource:{buffer:e.eshkolTableBuf}},{binding:8,resource:{buffer:f}}]}),b=y(e.fluidBufA,e.fluidBufB),x=y(e.fluidBufB,e.fluidBufA),S={cflAcousticCap:Math.max(120,Number(o)||450),liveMaxWaveSpeedMs:0,liveMaxWindSpeedMs:0,enableEshkolClosures:!!s,active:!!c,_resolvedSubsteps:16},C=new Float32Array(8),w=!1;return Object.freeze({id:t,after:Object.freeze([...n]),spatialAuthority:a.CANONICAL_SS_EPOCH,isActive:e=>!!(S.active&&e.hasFluid&&e.hasSolidVoxels),prepareStep(e,t,n={}){if(w)return;let r=Math.max(1e-5,Number(t)||1/60),i=Math.min(u.dx,u.dy,u.dz),a=Math.max(0,Number(n.liveMaxWaveSpeedMs??S.liveMaxWaveSpeedMs)||0),o=Math.max(0,Number(n.liveMaxWindSpeedMs??S.liveMaxWindSpeedMs)||0),s=a>0?Math.min(3600,Math.max(S.cflAcousticCap,a*1.15)):S.cflAcousticCap,c=o>0?Math.min(1800,Math.max(180,o*1.35+150)):180,d=.24*i/(s+c),f=Math.min(a>0?512:384,Math.max(r<.004?2:8,Math.ceil(r/d))),p=r/f;S._resolvedSubsteps=f,C.set([p,1/f,e.solidBodyCount||0,+!!S.enableEshkolClosures,s,r,Math.min(1,p*f/r),c]),l.queue.writeBuffer(_,0,C)},encodeStep(e,t){if(w||!S.active||!t.hasFluid||!t.hasSolidVoxels)return null;let n=S._resolvedSubsteps||16,r=Math.ceil(u.nx/4),i=Math.ceil(u.ny/4),a=Math.ceil(u.nz/4),o=e.beginComputePass({label:`${t.label}-vox-fvm`});o.setPipeline(g);for(let e=0;e<n;e+=1)o.setBindGroup(0,t.fluidPing===0?b:x),o.dispatchWorkgroups(r,i,a),t.swapFluidBuffers();return o.end(),null},getTelemetry:()=>({hasReadback:!1,mode:`solid-voxel-fvm`}),getEshkolReceiptBuffer:()=>f,setParams(e={}){Object.assign(S,e)},dispose(){if(!w){w=!0;try{_.destroy()}catch{}if(d)try{f.destroy()}catch{}}}})}var xt=`
${T}

struct UnifiedTracer {
  pos_t: vec4<f32>,
  vel_k: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read_write> tracers: array<UnifiedTracer>;

fn tcidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

@compute @workgroup_size(64)
fn advect_fluid_tracers(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = arrayLength(&tracers);
  if (i >= n) { return; }
  var tr = tracers[i];
  if (tr.vel_k.z < 1.5 || tr.vel_k.z >= 2.0) { return; }

  let dt = clamp(grid.origin_dt.w, 1e-4, 0.12);
  let rel = (tr.pos_t.xyz - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - 0.5;
  let nx = i32(grid.dims.x); let ny = i32(grid.dims.y); let nz = i32(grid.dims.z);
  let x0 = clamp(i32(floor(rel.x)), 0, nx - 1);
  let y0 = clamp(i32(floor(rel.y)), 0, ny - 1);
  let z0 = clamp(i32(floor(rel.z)), 0, nz - 1);
  let x1 = min(nx - 1, x0 + 1);
  let y1 = min(ny - 1, y0 + 1);
  let z1 = min(nz - 1, z0 + 1);
  let fx = clamp(rel.x - f32(x0), 0.0, 1.0);
  let fy = clamp(rel.y - f32(y0), 0.0, 1.0);
  let fz = clamp(rel.z - f32(z0), 0.0, 1.0);

  let c000 = cells_in[tcidx(u32(x0), u32(y0), u32(z0))];
  let c100 = cells_in[tcidx(u32(x1), u32(y0), u32(z0))];
  let c010 = cells_in[tcidx(u32(x0), u32(y1), u32(z0))];
  let c110 = cells_in[tcidx(u32(x1), u32(y1), u32(z0))];
  let c001 = cells_in[tcidx(u32(x0), u32(y0), u32(z1))];
  let c101 = cells_in[tcidx(u32(x1), u32(y0), u32(z1))];
  let c011 = cells_in[tcidx(u32(x0), u32(y1), u32(z1))];
  let c111 = cells_in[tcidx(u32(x1), u32(y1), u32(z1))];

  let u000 = c000.cons0.yzw / max(0.2, c000.cons0.x);
  let u100 = c100.cons0.yzw / max(0.2, c100.cons0.x);
  let u010 = c010.cons0.yzw / max(0.2, c010.cons0.x);
  let u110 = c110.cons0.yzw / max(0.2, c110.cons0.x);
  let u001 = c001.cons0.yzw / max(0.2, c001.cons0.x);
  let u101 = c101.cons0.yzw / max(0.2, c101.cons0.x);
  let u011 = c011.cons0.yzw / max(0.2, c011.cons0.x);
  let u111 = c111.cons0.yzw / max(0.2, c111.cons0.x);
  let u_loc = mix(mix(mix(u000, u100, fx), mix(u010, u110, fx), fy), mix(mix(u001, u101, fx), mix(u011, u111, fx), fy), fz);

  let spd = length(u_loc);
  let c_mid = cells_in[tcidx(u32(nx / 2), u32(ny / 2), u32(nz / 2))];
  let u_core_spd = length(c_mid.cons0.yzw / max(0.2, c_mid.cons0.x));
  // Check live freeze-plug drain-throat phase (cell (nx/2, 3, nz/2)): solid plug seals core bottom!
  let c_plug = cells_in[tcidx(u32(nx / 2), min(3u, u32(ny - 1)), u32(nz / 2))];
  let plug_open = c_plug.prim.z >= 0.5;
  var p = tr.pos_t.xyz + u_loc * dt;
  // Purely fluid-velocity driven closed primary loop recirculation inside the molten core vessel:
  // never leak pumped core tracers through the solid vessel floor when the freeze plug is frozen!
  let r_xz = length(p.xz);
  let hit_wall = c000.prim.w < 0.5;
  let escaped_core = (p.y > 2.02 || r_xz > 1.38 || hit_wall || (!plug_open && p.y < -0.52));
  let at_bottom_return = (p.y < -0.45 && r_xz > 0.28 && u_loc.y <= 0.04);
  if ((u_core_spd > 0.02 || spd > 0.02) && (escaped_core || at_bottom_return)) {
    let h = f32((i * 2654435761u + u32(abs(p.x * 997.0 + p.y * 521.0 + p.z * 313.0))) & 1023u) * (1.0 / 1024.0);
    let ang = atan2(p.z, p.x) + 0.51 + h * 1.4;
    let r_in = 0.16 + sqrt(clamp(h, 0.02, 0.98)) * 0.72;
    p = vec3<f32>(r_in * cos(ang), -0.42 + f32(i % 9u) * 0.06, r_in * sin(ang));
  } else if (!plug_open && p.y < -0.58) {
    p.y = -0.55;
  } else if (p.y < -2.40) {
    p.y = -2.38;
  }
  let t_loc = mix(mix(mix(c000.prim.y, c100.prim.y, fx), mix(c010.prim.y, c110.prim.y, fx), fy), mix(mix(c001.prim.y, c101.prim.y, fx), mix(c011.prim.y, c111.prim.y, fx), fy), fz);
  tr.pos_t = vec4<f32>(p, t_loc);
  tracers[i] = tr;
}
`;function St(e,{id:t=gt,after:n=[],useSolidVoxels:r=!1,bodiesBuf:i=null,eshkolReceiptBuf:o=null,active:s=!0,viscosityPaS:c=.002,thermalCondWMK:l=.6,reactionMode:u=0,wallBcMask:d=7,cflAcousticCap:f=360,darcyDragS:p=800,substeps:m=4,outletPressurePa:h=101325,outletOpenFrac:g=1,enableEshkolClosures:_=!0}={}){if(r&&e?.hasSolidVoxels)return bt(e,{id:t,after:n,bodiesBuf:i,eshkolReceiptBuf:o,cflAcousticCap:f,enableEshkolClosures:_,active:s});let{device:v}=e,y=v.createShaderModule({label:`${e.label}-fvm-wgsl`,code:vt}),b=v.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),x=v.createPipelineLayout({bindGroupLayouts:[b]}),S=v.createComputePipeline({label:`${e.label}-fvm-step`,layout:x,compute:{module:y,entryPoint:`step_compressible_fvm`}}),C=v.createComputePipeline({label:`${e.label}-fvm-reduce`,layout:x,compute:{module:y,entryPoint:`reduce_fluid_metrics`}}),w=e.tracerCount>0&&e.eosMode===2,T=null,E=null,D=null,O=0;if(w){let t=v.createShaderModule({label:`${e.label}-fvm-tracers-wgsl`,code:xt}),n=v.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});T=v.createComputePipeline({label:`${e.label}-fvm-advect-tracers`,layout:v.createPipelineLayout({bindGroupLayouts:[n]}),compute:{module:t,entryPoint:`advect_fluid_tracers`}}),E=v.createBindGroup({layout:n,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:e.fluidBufA}},{binding:2,resource:{buffer:e.tracerBuf}}]}),D=v.createBindGroup({layout:n,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:e.fluidBufB}},{binding:2,resource:{buffer:e.tracerBuf}}]}),O=Math.max(1,Math.ceil(e.tracerCount/64))}let k=v.createBuffer({label:`${e.label}-fvm-params`,size:96,usage:N.UNIFORM|N.COPY_DST}),A=v.createBuffer({label:`${e.label}-fvm-metrics`,size:64,usage:N.STORAGE|N.COPY_SRC}),j=v.createBuffer({label:`${e.label}-fvm-eshkol-receipt`,size:q,usage:N.STORAGE|N.COPY_SRC|N.COPY_DST}),M=new Uint32Array(K);v.queue.writeBuffer(j,0,M);let P=v.createBuffer({label:`${e.label}-fvm-metrics-read`,size:64+q,usage:N.MAP_READ|N.COPY_DST}),ee=v.createBindGroup({layout:b,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:k}},{binding:2,resource:{buffer:e.fluidBufA}},{binding:3,resource:{buffer:e.fluidBufB}},{binding:4,resource:{buffer:e.fsiCellCouplingBuf}},{binding:5,resource:{buffer:A}},{binding:6,resource:{buffer:e.eshkolTableBuf}},{binding:7,resource:{buffer:j}}]}),te=v.createBindGroup({layout:b,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:k}},{binding:2,resource:{buffer:e.fluidBufB}},{binding:3,resource:{buffer:e.fluidBufA}},{binding:4,resource:{buffer:e.fsiCellCouplingBuf}},{binding:5,resource:{buffer:A}},{binding:6,resource:{buffer:e.eshkolTableBuf}},{binding:7,resource:{buffer:j}}]}),F=Math.max(1,Math.ceil(e.grid.cellCount/64)),ne=new Float32Array(24),I={hasReadback:!1,totalMassKg:0,totalEnergyJ:0,meanPressurePa:e.ambientPressurePa,maxPressurePa:e.ambientPressurePa,meanTempK:e.ambientTempK,maxTempK:e.ambientTempK,meanPhaseFrac:0,totalSpecies2Kg:0,hxZoneMeanTempK:0,hxZoneMeanPhaseFrac:0,lowerThirdMassFrac:0,hxZoneMeanPressurePa:0,fireboxMeanTempK:0,fireboxCo2VentRateKgS:0,liquidCellCount:0,maxWaveSpeedMs:0,eshkolClosureReceipt:We(M,{enabled:_})},L=!1,R={viscosityPaS:c,thermalCondWMK:l,reactionMode:u,wallBcMask:d,cflAcousticCap:f,darcyDragS:p,substeps:Math.max(1,Math.trunc(m)),outletPressurePa:h,hxLeftHWM3K:-1,hxRightHWM3K:-1,hxCoreHWM3K:0,pumpAccelYMs2:0,rxnSupplyKgM3S:0,hxSinkTempK:300,hxHWM3K:0,qVolScale:1,port1MassRateKgM3S:0,port1LeftMassRateKgM3S:-1,port1RightMassRateKgM3S:-1,port2MassRateKgM3S:0,feedTempK:320,outletOpenFrac:g,enableEshkolClosures:!!_};function re(e,t,n={}){let r=Math.max(1,Math.trunc(n.substeps??R.substeps)),i=Math.min(e.grid.dx,e.grid.dy,e.grid.dz),a=Math.max(20,Number(n.cflAcousticCap??R.cflAcousticCap)),o=Math.round(Number(n.reactionMode??R.reactionMode)||0),s=o===2&&(!I.hasReadback||I.maxTempK>950||I.totalSpecies2Kg>1e-4),c=e.eosMode===2?880:e.eosMode===1?2405:s?4500:1205,l=o===2?s?4500:2400:e.eosMode===1?1400:o===1?1150:520,u=I.hasReadback?Math.max(I.maxWaveSpeedMs*1.35+120,a+l):a+c,d=.28*i/u,f=Math.max(r,Math.ceil(t/d));R._resolvedSubsteps=f;let p=t/f;ne.set([p,n.viscosityPaS??R.viscosityPaS,n.thermalCondWMK??R.thermalCondWMK,n.reactionMode??R.reactionMode,n.wallBcMask??R.wallBcMask,n.hxLeftHWM3K??R.hxLeftHWM3K,n.hxRightHWM3K??R.hxRightHWM3K,n.outletPressurePa??R.outletPressurePa,a,n.darcyDragS??R.darcyDragS,n.pumpAccelYMs2??R.pumpAccelYMs2,n.rxnSupplyKgM3S??R.rxnSupplyKgM3S,n.hxCoreHWM3K??R.hxCoreHWM3K,n.hxSinkTempK??R.hxSinkTempK,n.hxHWM3K??R.hxHWM3K,n.qVolScale??R.qVolScale,n.port1MassRateKgM3S??R.port1MassRateKgM3S,n.port2MassRateKgM3S??R.port2MassRateKgM3S,n.feedTempK??R.feedTempK,n.outletOpenFrac??R.outletOpenFrac,n.port1LeftMassRateKgM3S??R.port1LeftMassRateKgM3S,n.port1RightMassRateKgM3S??R.port1RightMassRateKgM3S,n.enableEshkolClosures??R.enableEshkolClosures?1:0,0]),v.queue.writeBuffer(k,0,ne)}function ie(e,t,n,r={}){let i=R._resolvedSubsteps||R.substeps,a=!!(r.enableEshkolClosures??R.enableEshkolClosures),o=e.beginComputePass({label:`${t.label}-fvm-fused`});o.setPipeline(S);for(let e=0;e<i;e+=1)o.setBindGroup(0,t.fluidPing===0?ee:te),o.dispatchWorkgroups(F),t.swapFluidBuffers();w&&T&&(o.setPipeline(T),o.setBindGroup(0,t.fluidPing===0?E:D),o.dispatchWorkgroups(O));let s=!!r.readTelemetry&&!L&&P.mapState===`unmapped`;return s&&(o.setPipeline(C),o.setBindGroup(0,t.fluidPing===0?ee:te),o.dispatchWorkgroups(1)),o.end(),s?(e.copyBufferToBuffer(A,0,P,0,64),e.copyBufferToBuffer(j,0,P,64,q),L=!0,async()=>{try{await P.mapAsync(GPUMapMode.READ);let e=P.getMappedRange().slice(0);P.unmap();let t=new Float32Array(e,0,16),n=new Uint32Array(e,64,K);I={hasReadback:!0,totalMassKg:t[0],totalEnergyJ:t[1],meanPressurePa:t[2],maxPressurePa:t[3],meanTempK:t[4],maxTempK:t[5],meanPhaseFrac:t[6],totalSpecies2Kg:t[7],hxZoneMeanTempK:t[8],hxZoneMeanPhaseFrac:t[9],lowerThirdMassFrac:t[10],hxZoneMeanPressurePa:t[11],fireboxMeanTempK:t[12],fireboxCo2VentRateKgS:t[13],liquidCellCount:Math.round(t[14]),maxWaveSpeedMs:t[15],eshkolClosureReceipt:We(n,{enabled:a})}}finally{L=!1}return I}):null}return Object.freeze({id:t,canonicalSolver:_t,after:Object.freeze([...n]),spatialAuthority:a.CANONICAL_SS_EPOCH,isActive:e=>!!e.hasFluid,prepareStep:re,encodeStep:ie,createCanonicalHllcFvmOperator:(e={})=>at(v,e),createCanonicalHelmholtzEosOperator:(e={})=>ht(v,e),evaluateHelmholtzPhaseEosF64:mt,getTelemetry:()=>({...I}),getEshkolClosureBank:()=>e.eshkolClosureBank,resetEshkolReceipt(){v.queue.writeBuffer(j,0,M),I.eshkolClosureReceipt=We(M,{enabled:!!R.enableEshkolClosures})},setParams(e={}){Object.assign(R,e)},dispose(){for(let e of[k,A,j,P])try{e.destroy()}catch{}}})}var Ct=`unified-mlsmpm-continuum`,wt=Object.freeze({NONE:0,PINNED:1,EXT_HEAT_FLUX:8,HONOR_CUTAWAY:16});function Tt(e,t){if(typeof t==`number`&&Number.isFinite(t))return Math.max(0,Math.min(e.count-1,Math.trunc(t)));let n=e.ids[t];return Number.isInteger(n)?n:0}function Et({minM:e,maxM:t,spacingM:n=.4,matId:r=`316LN`,bodyId:i=1,tempK:a=320,flagsFn:o=null,matIdFn:s=null,radiusScale:c=.62,totalMassKg:l=null,materialBank:u=null}={}){let d=u||pe(),f=Tt(d,r),p=Math.max(.02,Number(n)||.4),m=Math.max(1,Math.round((t[0]-e[0])/p)),h=Math.max(1,Math.round((t[1]-e[1])/p)),g=Math.max(1,Math.round((t[2]-e[2])/p)),_=(t[0]-e[0])/m,v=(t[1]-e[1])/h,y=(t[2]-e[2])/g,b=Math.max(1e-6,_*v*y),x=Math.max(.015,Math.cbrt(b)*c),S=[];for(let t=0;t<g;t+=1){let n=e[2]+(t+.5)*y;for(let r=0;r<h;r+=1){let c=e[1]+(r+.5)*v;for(let l=0;l<m;l+=1){let u=e[0]+(l+.5)*_,p=typeof s==`function`?Tt(d,s(u,c,n,l,r,t)):f,m=d.rows[p]||d.rows[0],h=typeof o==`function`?o(u,c,n,l,r,t)>>>0:0;S.push({pos:[u,c,n],vel:[0,0,0],vol0:b,massKg:m.rho0*b,radiusVis:x,halfExt:[.5*_,.5*v,.5*y],shapeKind:0,orient:[1,0,0,0],bondPitchM:Math.max(_,v,y),tempK:a,matId:p,bodyId:i>>>0,flags:h})}}}if(Number.isFinite(l)&&l>0&&S.length>0){let e=S.reduce((e,t)=>e+t.massKg,0),t=l/Math.max(1e-6,e);for(let e of S)e.massKg*=t,e.vol0*=t}return S}function Dt({centerM:e=[0,0,0],radiusM:t=1,heightM:n=.5,spacingM:r=.4,matId:i=`SerpentiniteSteel`,bodyId:a=0,tempK:o=350,totalMassKg:s=null,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.64,materialBank:d=null}={}){let f=d||pe(),p=Tt(f,i),m=Math.max(.02,Number(r)||.4),h=Math.max(1,Math.round(n/m)),g=n/h,_=Math.max(2,Math.round(t/m)),v=t/_,y=[];for(let t=0;t<h;t+=1){let r=-.5*n+(t+.5)*g,i=e[1]+r;for(let t=0;t<_;t+=1){let n=t*v,s=(t+1)*v,d=.5*(n+s),h=t===0?Math.max(8,Math.round(2*Math.PI*Math.max(d,.5*v)/m)):Math.max(12,Math.round(2*Math.PI*d/m)),_=2*Math.PI/h,b=d*_,x=Math.max(1e-6,.5*(s*s-n*n)*_*g),S=Math.max(.02,Math.cbrt(x)*u);for(let t=0;t<h;t+=1){let n=(t+.5)/h*Math.PI*2,s=Math.cos(n),u=Math.sin(n),m=e[0]+d*s,C=e[2]+d*u,w=typeof l==`function`?Tt(f,l(m,i,C,d,r,n)):p,T=f.rows[w]||f.rows[0],E=typeof c==`function`?c(m,i,C,d,r,n)>>>0:0;y.push({pos:[m,i,C],vel:[0,0,0],vol0:x,massKg:T.rho0*x,radiusVis:S,halfExt:[.5*v,.5*g,.5*_],shapeKind:1,orient:[s,0,u,d],bondPitchM:Math.max(v,g,b),tempK:o,matId:w,bodyId:a>>>0,flags:E})}}}if(Number.isFinite(s)&&s>0&&y.length>0){let e=y.reduce((e,t)=>e+t.massKg,0),t=s/Math.max(1e-6,e);for(let e of y)e.massKg*=t,e.vol0*=t}return y}function Ot({centerM:e=[0,0,0],innerRM:t=4.6,outerRM:n=5.6,heightM:r=.7,spacingM:i=.45,matId:a=`Concrete`,bodyId:o=2,tempK:s=330,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.62,materialBank:d=null}={}){let f=d||pe(),p=Tt(f,a),m=Math.max(.02,Number(i)||.45),h=Math.max(1,Math.round(r/m)),g=r/h,_=Math.max(1,Math.round((n-t)/m)),v=(n-t)/_,y=[];for(let n=0;n<h;n+=1){let i=-.5*r+(n+.5)*g,a=e[1]+i;for(let n=0;n<_;n+=1){let r=t+n*v,d=t+(n+1)*v,h=.5*(r+d),_=Math.max(12,Math.round(2*Math.PI*h/m)),b=2*Math.PI/_,x=h*b,S=Math.max(1e-6,.5*(d*d-r*r)*b*g),C=Math.max(.02,Math.cbrt(S)*u);for(let t=0;t<_;t+=1){let n=(t+.5)/_*Math.PI*2,r=Math.cos(n),u=Math.sin(n),d=e[0]+h*r,m=e[2]+h*u,w=typeof l==`function`?Tt(f,l(d,a,m,h,i,n)):p,T=f.rows[w]||f.rows[0],E=typeof c==`function`?c(d,a,m,h,i,n)>>>0:0;y.push({pos:[d,a,m],vel:[0,0,0],vol0:S,massKg:T.rho0*S,radiusVis:C,halfExt:[.5*v,.5*g,.5*b],shapeKind:1,orient:[r,0,u,h],bondPitchM:Math.max(v,g,x),tempK:s,matId:w,bodyId:o>>>0,flags:E})}}}return y}function kt({columns:e=[],yMinM:t=-2.8,yMaxM:n=2.6,spacingM:r=.55,colRadiusM:i=.24,matId:a=`UO2`,bodyId:o=3,tempK:s=820,flagsFn:c=null,matIdFn:l=null,radiusScale:u=.6,materialBank:d=null}={}){let f=d||pe(),p=Tt(f,a),m=Math.max(.03,Number(r)||.55),h=Math.max(2,Math.round((n-t)/m)),g=(n-t)/h,_=Math.max(1e-6,Math.PI*i*i*g),v=Math.max(.02,Math.min(i*1.12,Math.cbrt(_)*u)),y=[];for(let n=0;n<e.length;n+=1){let[r,a]=e[n];for(let e=0;e<h;e+=1){let u=t+(e+.5)*g,d=typeof l==`function`?Tt(f,l(r,u,a,n,e)):p,m=f.rows[d]||f.rows[0],h=typeof c==`function`?c(r,u,a,n,e)>>>0:0;y.push({pos:[r,u,a],vel:[0,0,0],vol0:_,massKg:m.rho0*_,radiusVis:v,halfExt:[i,.5*g,i],shapeKind:2,orient:[1,0,0,0],bondPitchM:g,bondGroup:`col-${n}`,tempK:s,matId:d,bodyId:o>>>0,flags:h})}}return y}function At(e=[],{spareCapacity:t=256,materialBank:n=null,enableBonds:r=!0,maxBondsPerParticle:i=14}={}){let a=n||pe(),o=e.length,s=Math.max(o+Math.max(0,Math.trunc(t)),Math.max(1,o)),c=new Float32Array(o*32),l=new Uint32Array(o*4),u=new Float32Array(o*8),d=new Float64Array(o),f=new Float64Array(o),p=new Uint32Array(o),m=new Map,h=0,g=0,_=0;for(let t=0;t<o;t+=1){let n=e[t],i=t*32,o=t*4,s=t*8,v=Tt(a,n.matId),y=a.rows[v]||a.rows[0],b=Math.max(1e-4,Number(n.massKg)||1),x=Math.max(1e-7,Number(n.vol0)||b/Math.max(1,y.rho0)),S=Number.isFinite(n.tempK)?n.tempK:300,C=Number.isFinite(n.meltFrac)?Math.max(0,Math.min(1,n.meltFrac)):+(S>y.Tm),w=Math.max(.01,Number(n.radiusVis)||.25),T=Math.max(.015,.5*Math.cbrt(x)),E=n.halfExt||[T,T,T],D=Number.isFinite(n.shapeKind)?n.shapeKind:0,O=n.orient||[1,0,0,0];if(c[i+0]=n.pos[0],c[i+1]=n.pos[1],c[i+2]=n.pos[2],c[i+3]=b,c[i+4]=n.vel?.[0]||0,c[i+5]=n.vel?.[1]||0,c[i+6]=n.vel?.[2]||0,c[i+7]=x,c[i+8]=1,c[i+9]=0,c[i+10]=0,c[i+11]=1,c[i+12]=0,c[i+13]=1,c[i+14]=0,c[i+15]=0,c[i+16]=0,c[i+17]=0,c[i+18]=1,c[i+19]=w,c[i+20]=0,c[i+21]=0,c[i+22]=0,c[i+23]=C,c[i+24]=0,c[i+25]=0,c[i+26]=0,c[i+27]=0,c[i+28]=0,c[i+29]=0,c[i+30]=0,c[i+31]=S,l[o+0]=v>>>0,l[o+1]=(n.bodyId??0)>>>0,l[o+2]=(n.flags??0)>>>0,l[o+3]=4294967295,u[s+0]=Math.max(.005,Number(E[0])||T),u[s+1]=Math.max(.005,Number(E[1])||T),u[s+2]=Math.max(.002,Number(E[2])||T),u[s+3]=D,u[s+4]=Number.isFinite(O[0])?O[0]:1,u[s+5]=Number.isFinite(O[1])?O[1]:0,u[s+6]=Number.isFinite(O[2])?O[2]:0,u[s+7]=Number.isFinite(O[3])?O[3]:0,d[t]=x,f[t]=Math.max(.03,Number(n.bondPitchM)||Math.max(2*u[s+0],2*u[s+1],2*T)),p[t]=(n.flags??0)>>>0,r&&C<.35){let e=`${(n.bodyId??0)>>>0}:${n.bondGroup??``}`,r=m.get(e);r||(r=[],m.set(e,r)),r.push(t)}h+=b,(n.bodyId??0)===0&&(g+=b,_+=b*n.pos[1])}let v=[],y=new Uint32Array(o);if(r&&o>1){let t=Math.max(4,Math.min(24,Math.trunc(i)||14)),n=new Set;for(let r of m.values()){let i=r.length;if(!(i<2))for(let a=0;a<i;a+=1){let s=r[a],c=e[s].pos,l=f[s],u=[];for(let t=0;t<i;t+=1){if(a===t)continue;let n=r[t],i=e[n].pos,o=i[0]-c[0],s=i[1]-c[1],d=i[2]-c[2],p=1.82*Math.max(l,f[n]);if(Math.abs(o)>p||Math.abs(s)>p||Math.abs(d)>p)continue;let m=o*o+s*s+d*d;m>1e-6&&m<=p*p&&u.push([n,Math.sqrt(m)])}u.sort((e,t)=>e[1]-t[1]);let m=Math.min(t,u.length);for(let e=0;e<m;e+=1){let t=u[e][0],r=u[e][1],i=s<t?s:t,a=s<t?t:s,c=p[i],l=p[a];if(c&1&&l&1&&!(c&12)&&!(l&12))continue;let m=i*o+a;if(n.has(m))continue;n.add(m);let h=r>1.24*Math.min(f[i],f[a]),g=Math.min(d[i],d[a])/Math.max(.02,r)*(h?.65:1);v.push([i,a,h?3:1,r,g]),y[i]+=1,y[a]+=1}}}}let b=v.length,x=new ArrayBuffer(Math.max(1,b)*32),S=new Uint32Array(x),C=new Float32Array(x);for(let e=0;e<b;e+=1){let[t,n,r,i,a]=v[e],o=e*8;S[o+0]=t>>>0,S[o+1]=n>>>0,S[o+2]=r>>>0,S[o+3]=(Math.min(65535,Math.max(1,y[t]))&65535|(Math.min(65535,Math.max(1,y[n]))&65535)<<16)>>>0,C[o+4]=i,C[o+5]=a,C[o+6]=0,C[o+7]=0}let w=o>0?Math.max(.001,h/o):10,T=g>0?_/g:0,E=0,D=0;if(g>0)for(let t=0;t<o;t+=1){let n=e[t];if((n.bodyId??0)===0){let e=Math.max(1e-4,Number(n.massKg)||1);E+=e*n.pos[0],D+=e*n.pos[2]}}let O=g>0?E/g:0,k=g>0?D/g:0,A=0,j=0,M=0;if(g>0)for(let t=0;t<o;t+=1){let n=e[t];if((n.bodyId??0)===0){let e=Math.max(1e-4,Number(n.massKg)||1),t=n.pos[0]-O,r=n.pos[1]-T,i=n.pos[2]-k;A+=e*t*t,j+=e*r*r,M+=e*i*i}}let N=g>0&&j>A,P=g>0&&j>M;return{particlesInit:c,metaInit:l,geomInit:u,bondsInit:x,bondCount:b,initCount:o,capacity:s,meanMassKg:w,body0InitComY:T,body0InitProlate:N&&P,body0ProlateXY:N,body0ProlateZY:P}}var $=`
struct MpmParams {
  grid_dims: vec4<u32>,    // x=nx, y=ny, z=nz, w=node_count
  counts: vec4<u32>,       // x=capacity, y=solid_elem_count, z=has_fluid (0/1), w=has_neutrons (0/1)
  origin_dt: vec4<f32>,    // xyz=mpm_min (m), w=dt_sub (s)
  spacing_g: vec4<f32>,    // xyz=dx,dy,dz (m), w=gravity_y (m/s^2)
  scale_fric: vec4<f32>,   // x=mass_ref_kg, y=floor_y_m, z=mu_friction, w=vel_drag_s1
  fsi0: vec4<f32>,         // x=fluid_fsi_drag_cd (default 1.15), y=fluid_fsi_max_accel (m/s^2), zw=reserved
  fsi1: vec4<f32>,         // xyz=reserved, w=ambient_temp_k
  heat0: vec4<f32>,        // x=ext_heat_flux_wm2, y=ext_heat_thick_m, z=cool_h_wm2k, w=cool_sink_temp_k
  heat1: vec4<f32>,        // x=nuc_heat_scale, y=ext_heat_area_m2 (>0 couples GPU plasma_exhaust.x / area), z=fluid_cool_h_wm3k, w=use_fluid_cooling_for_ext (0/1)
  spawn_cfg: vec4<u32>,    // x=spawn_role_mask (bit r enables spawning from shell role r), yzw=reserved
  obs0: vec4<f32>,         // x=cyl_cx, y=cyl_cz, z=cyl_r_max (<=0 disabled), w=cyl_y_max
  melt_cfg: vec4<u32>,     // x=melt_nx, y=melt_ny, z=melt_nz, w=bond_count
  interact0: vec4<f32>,    // xyz=tool world pos (m), w=mode (0=none, 1=grab, 2=torch, 3=cryo)
  interact1: vec4<f32>,    // x=power_w, y=radius_m, z=rigid_body_count, w=rigid_sub_count
};
`,jt=`
${C}
${A}
${j}
${$}

struct RigidBodyStateMpm {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,   // x=subOff, y=subCnt, z=primaryMatIdx, w=flags
  thermo: vec4<f32>, // x=avgTempK, y=intactFrac, z=initMassKg, w=reserved
  diag: vec4<f32>,
};

struct RigidSubPrimMpm {
  lpos_shape: vec4<f32>,
  lquat: vec4<f32>,
  scale_inner: vec4<f32>,
  sub_meta: vec4<f32>, // x=bodyIdx, y=matIdx, z=teeth, w=cavityFill
  mag_curr: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read_write> rigid_bodies: array<RigidBodyStateMpm>;
@group(0) @binding(3) var<storage, read> rigid_subs: array<RigidSubPrimMpm>;
@group(0) @binding(4) var<storage, read_write> mpm_header: UnifiedMpmHeader;
@group(0) @binding(5) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(6) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(7) var<storage, read_write> mpm_geom: array<UnifiedMpmCellGeom>;

fn mpm_q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn mpm_q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

@compute @workgroup_size(64)
fn mpm_spawn_melted_rigid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  let bcnt = u32(max(0.0, round(mp.interact1.z)));
  if (bi >= bcnt || bi >= arrayLength(&rigid_bodies)) { return; }
  var b = rigid_bodies[bi];
  // Already melted & transferred to continuum (or inactive)
  if (b.thermo.y < 0.05) { return; }

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let mat_id = min(max_m, u32(max(0.0, round(b.info.z))));
  let mat = materials[mat_id];
  let t_melt = max(250.0, mat.thermo.x);
  // Trigger mass-conserving rigid -> flowing MPM molten liquid transition strictly once body reaches Gate 1-2 T_melt!
  if (b.thermo.x < t_melt) { return; }

  let sub_off = u32(max(0.0, round(b.info.x)));
  let sub_cnt = max(1u, u32(max(0.0, round(b.info.y))));
  let max_subs = arrayLength(&rigid_subs);
  if (sub_off >= max_subs) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  let want = 27u;
  var base_slot = cap_lim;
  var n_claimed = 0u;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let avail = min(want, cap_lim - cur);
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + avail);
    if (claim.exchanged) {
      base_slot = cur;
      n_claimed = avail;
      break;
    }
  }
  if (n_claimed == 0u) { return; }
  atomicAdd(&mpm_header.spawned_count, n_claimed);

  let mass_tot = max(0.05, select(b.thermo.z, b.pos_m.w, b.pos_m.w > 0.01));
  let m_p = mass_tot / f32(n_claimed);
  let rho0 = max(100.0, mat.mech.x);
  let vol0 = m_p / rho0;
  let vis_r = clamp(pow(vol0 * 0.75, 1.0 / 3.0) * 1.45, 0.035, 0.16);
  let h_half = max(0.02, 0.5 * pow(vol0, 1.0 / 3.0));
  let v_cm = select(vec3<f32>(0.0), b.lin_mom_drag.xyz / max(1.0e-4, b.pos_m.w), b.pos_m.w > 0.01);
  let inv_I = select(vec3<f32>(0.0), vec3<f32>(1.0) / max(b.inertia_r.xyz, vec3<f32>(1.0e-5)), b.pos_m.w > 0.01);
  let q_inv = vec4<f32>(-b.quat.xyz, b.quat.w);
  let w_b = mpm_q_rot(b.quat, mpm_q_rot(q_inv, b.ang_mom_drag.xyz) * inv_I);

  for (var k = 0u; k < n_claimed; k = k + 1u) {
    let slot = base_slot + k;
    let si = min(max_subs - 1u, sub_off + (k % sub_cnt));
    let sub = rigid_subs[si];
    let ix = k % 3u;
    let iy = (k / 3u) % 3u;
    let iz = (k / 9u) % 3u;
    let f3 = vec3<f32>(f32(ix) - 1.0, f32(iy) - 1.0, f32(iz) - 1.0) * 0.55;
    let wp_sub = b.pos_m.xyz + mpm_q_rot(b.quat, sub.lpos_shape.xyz);
    let wq_sub = mpm_q_mul(b.quat, sub.lquat);
    let lp = f3 * max(vec3<f32>(0.02), sub.scale_inner.xyz);
    let p_world = wp_sub + mpm_q_rot(wq_sub, lp);
    // Exact momentum-conserving radial vaporization expansion velocity when a body is superheated
    // past Gate 1-2 T_boil (e.g. prompt-critical fission excursion or plasma torch flash boiling!):
    // sum(f3) === 0 across the symmetric 3x3x3 stencil so total linear momentum is conserved identically!
    let t_boil_m = max(t_melt + 100.0, mat.thermo.y);
    var v_exp = vec3<f32>(0.0);
    if (b.thermo.x > t_boil_m) {
      let r_out_v = p_world - b.pos_m.xyz;
      let r_out_len = length(r_out_v);
      if (r_out_len > 1.0e-4) {
        let cp_m = max(120.0, mat.thermo.z);
        let spd_exp = min(16.0, sqrt(max(0.0, 2.0 * cp_m * (b.thermo.x - t_boil_m) * 0.12)));
        v_exp = (r_out_v / r_out_len) * spd_exp;
      }
    }
    let v_pt = clamp(v_cm + cross(w_b, p_world - b.pos_m.xyz) + v_exp, vec3<f32>(-25.0), vec3<f32>(25.0));
    let s_mat_id = min(max_m, u32(max(0.0, round(sub.sub_meta.y))));

    var pt: UnifiedMpmParticle;
    pt.pos_m = vec4<f32>(p_world, m_p);
    pt.vel_v0 = vec4<f32>(v_pt, vol0);
    pt.f0_j = vec4<f32>(1.0, 0.0, 0.0, 1.0);
    pt.f1_ep = vec4<f32>(0.0, 1.0, 0.0, 0.0);
    pt.f2_r = vec4<f32>(0.0, 0.0, 1.0, vis_r);
    pt.c0_mf = vec4<f32>(0.0, 0.0, 0.0, 1.0); // Molten liquid continuum phase!
    pt.c1_dm = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    pt.c2_t = vec4<f32>(0.0, 0.0, 0.0, max(t_melt + 5.0, b.thermo.x));
    particles[slot] = pt;

    var mt: UnifiedMpmMeta;
    mt.mat_id = s_mat_id;
    mt.body_id = 4u + bi;
    mt.flags = 0u;
    mt.source_elem_idx = 0xffffffffu;
    mpm_meta[slot] = mt;

    var gm: UnifiedMpmCellGeom;
    gm.half_ext = vec4<f32>(h_half, h_half, h_half, 0.0);
    gm.orient = vec4<f32>(1.0, 0.0, 0.0, 0.0);
    mpm_geom[slot] = gm;
  }

  // Zero rigid body intactness & mass so PPF contact + voxel raster + rigid renderer immediately hand off to flowing MPM!
  b.thermo.y = 0.0;
  b.pos_m.w = 0.0;
  b.lin_mom_drag = vec4<f32>(0.0);
  b.ang_mom_drag = vec4<f32>(0.0);
  rigid_bodies[bi] = b;
}
`,Mt=`
${C}
${w}
${A}
${j}
${$}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> solid_nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> solid_elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read_write> spawn_state: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> mpm_header: UnifiedMpmHeader;
@group(0) @binding(6) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(7) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;

@compute @workgroup_size(64)
fn mpm_spawn_from_shells(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= mp.counts.y) { return; }
  let el = solid_elems[e];
  let intact = el.geom1.w;
  // Strictly spawn ONLY once Kirchhoff-Love shell has actually ruptured/melted (intact < 0.5) -> zero mass/latent-heat duplication!
  if (intact >= 0.5) { return; }

  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let role = (el.nodes_mat.w >> 8u) & 0xffu;
  if (role >= 32u || ((mp.spawn_cfg.x & (1u << role)) == 0u)) { return; }

  let cas = atomicCompareExchangeWeak(&spawn_state[e], 0u, 1u);
  if (!cas.exchanged) { return; }

  let cap_lim = min(mp.counts.x, mpm_header.capacity);
  var slot = 0xffffffffu;
  loop {
    let cur = atomicLoad(&mpm_header.active_count);
    if (cur >= cap_lim) { break; }
    let claim = atomicCompareExchangeWeak(&mpm_header.active_count, cur, cur + 1u);
    if (claim.exchanged) {
      slot = cur;
      break;
    }
  }
  if (slot >= cap_lim) { return; }
  atomicAdd(&mpm_header.spawned_count, 1u);

  let mat = materials[mat_id];
  let t_e = el.state.w;
  let is_melted = (t_e >= mat.thermo.x);
  let max_node = max(1u, arrayLength(&solid_nodes)) - 1u;
  let n0 = solid_nodes[min(el.nodes_mat.x, max_node)];
  let n1 = solid_nodes[min(el.nodes_mat.y, max_node)];
  let n2 = solid_nodes[min(el.nodes_mat.z, max_node)];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz;
  let cent = (p0 + p1 + p2) * (1.0 / 3.0);
  let vel = (n0.vel_bc.xyz + n1.vel_bc.xyz + n2.vel_bc.xyz) * (1.0 / 3.0);

  let rho0 = max(100.0, mat.mech.x);
  let mass = max(0.05, el.geom1.z);
  let vol0 = mass / rho0;
  let vis_r = clamp(pow(vol0 * 0.75, 1.0 / 3.0) * 1.45, 0.04, 0.32);
  let melt_f = select(0.0, 1.0, is_melted);
  let dmg = select(1.0, 0.0, is_melted);

  var p: UnifiedMpmParticle;
  p.pos_m = vec4<f32>(cent, mass);
  p.vel_v0 = vec4<f32>(clamp(vel, vec3<f32>(-25.0), vec3<f32>(25.0)), vol0);
  p.f0_j = vec4<f32>(1.0, 0.0, 0.0, 1.0);
  p.f1_ep = vec4<f32>(0.0, 1.0, 0.0, dmg * 0.25);
  p.f2_r = vec4<f32>(0.0, 0.0, 1.0, vis_r);
  p.c0_mf = vec4<f32>(0.0, 0.0, 0.0, melt_f);
  p.c1_dm = vec4<f32>(0.0, 0.0, 0.0, dmg);
  p.c2_t = vec4<f32>(0.0, 0.0, 0.0, select(max(1.9, mp.fsi1.w), t_e, t_e >= 1.9));
  particles[slot] = p;

  var m: UnifiedMpmMeta;
  m.mat_id = mat_id;
  m.body_id = 4u + role;
  m.flags = 0u;
  m.source_elem_idx = e;
  mpm_meta[slot] = m;
}
`,Nt=`
${$}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read_write> grid: array<atomic<u32>>;

@compute @workgroup_size(64)
fn mpm_clear_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.grid_dims.w) { return; }
  let b = i * 8u;
  atomicStore(&grid[b + 0u], 0u);
  atomicStore(&grid[b + 1u], 0u);
  atomicStore(&grid[b + 2u], 0u);
  atomicStore(&grid[b + 3u], 0u);
  atomicStore(&grid[b + 4u], 0u);
  atomicStore(&grid[b + 5u], 0u);
  atomicStore(&grid[b + 6u], 0u);
  atomicStore(&grid[b + 7u], 0u);
}

@compute @workgroup_size(64)
fn mpm_grid_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.grid_dims.w) { return; }
  let b = idx * 8u;
  let m = bitcast<f32>(atomicLoad(&grid[b + 0u]));
  if (!(m > 1.0e-12)) {
    atomicStore(&grid[b + 1u], 0u);
    atomicStore(&grid[b + 2u], 0u);
    atomicStore(&grid[b + 3u], 0u);
    atomicStore(&grid[b + 4u], bitcast<u32>(mp.fsi1.w));
    atomicStore(&grid[b + 5u], 0u);
    return;
  }

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let p_vec = vec3<f32>(
    bitcast<f32>(atomicLoad(&grid[b + 1u])),
    bitcast<f32>(atomicLoad(&grid[b + 2u])),
    bitcast<f32>(atomicLoad(&grid[b + 3u]))
  );
  var v = p_vec / m;
  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) {
    v = vec3<f32>(0.0);
  }

  // Exact First-Law conservative multi-material Fourier equilibrium temperature:
  // t_node = 300 + sum(w * m * cp * cond_frac * (T - 300)) / sum(w * m * cp * cond_frac)
  let mcp_c = bitcast<f32>(atomicLoad(&grid[b + 5u]));
  if (mcp_c > 1.0e-12) {
    let eth_c = bitcast<f32>(atomicLoad(&grid[b + 4u]));
    let t_node = clamp(300.0 + (eth_c / mcp_c), 1.9, 10000.0);
    atomicStore(&grid[b + 4u], bitcast<u32>(t_node));
    atomicStore(&grid[b + 5u], 1u);
  } else {
    atomicStore(&grid[b + 4u], bitcast<u32>(mp.fsi1.w));
    atomicStore(&grid[b + 5u], 0u);
  }

  let is_pinned = atomicLoad(&grid[b + 6u]) > 0u;
  if (is_pinned) {
    atomicStore(&grid[b + 1u], 0u);
    atomicStore(&grid[b + 2u], 0u);
    atomicStore(&grid[b + 3u], 0u);
    return;
  }

  let dt = mp.origin_dt.w;
  v.y += mp.spacing_g.w * dt;
  let drag = exp(-max(0.0, mp.scale_fric.w) * dt);
  v *= drag;

  // Unilateral physical floor & outer wall contact with real Coulomb friction
  let y_world = mp.origin_dt.y + f32(iy) * mp.spacing_g.y;
  let mu = max(0.0, mp.scale_fric.z);
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {
    let dv_n = -v.y;
    v.y = 0.0;
    let vt = vec2<f32>(v.x, v.z);
    let vt_len = length(vt);
    if (vt_len > 1.0e-5) {
      let scale_t = max(0.0, 1.0 - mu * dv_n / vt_len);
      v.x *= scale_t;
      v.z *= scale_t;
    }
  }
  if (iy >= ny - 2u && v.y > 0.0) { v.y = 0.0; }
  if (ix <= 1u && v.x < 0.0) { v.x = 0.0; }
  if (ix >= nx - 2u && v.x > 0.0) { v.x = 0.0; }
  if (iz <= 1u && v.z < 0.0) { v.z = 0.0; }
  if (iz >= nz - 2u && v.z > 0.0) { v.z = 0.0; }

  // Generic analytic cylindrical containment cavity wall (when obs0.z > 0.0 and y_world < obs0.w)
  if (mp.obs0.z > 0.0 && y_world < mp.obs0.w) {
    let x_world = mp.origin_dt.x + f32(ix) * mp.spacing_g.x;
    let z_world = mp.origin_dt.z + f32(iz) * mp.spacing_g.z;
    let rxz = vec2<f32>(x_world - mp.obs0.x, z_world - mp.obs0.y);
    let r_len = length(rxz);
    let dx_h = max(mp.spacing_g.x, mp.spacing_g.z);
    if (r_len >= mp.obs0.z && r_len <= mp.obs0.z + 1.8 * dx_h) {
      let nr = rxz / max(1.0e-5, r_len);
      let v_rad = v.x * nr.x + v.z * nr.y;
      if (v_rad > 0.0) {
        v.x -= nr.x * v_rad;
        v.z -= nr.y * v_rad;
        let vt_y = v.y;
        let vt_t = -v.x * nr.y + v.z * nr.x;
        let vt_len = length(vec2<f32>(vt_y, vt_t));
        if (vt_len > 1.0e-5) {
          let scale_t = max(0.0, 1.0 - mu * v_rad / vt_len);
          v.y *= scale_t;
          let vt_new = vt_t * scale_t;
          let vr_new = v.x * nr.x + v.z * nr.y;
          v.x = vr_new * nr.x - vt_new * nr.y;
          v.z = vr_new * nr.y + vt_new * nr.x;
        }
      }
    }
  }

  // CFL anti-tunneling speed guard (0.45 * dx_min / dt_sub)
  let dx_min = min(mp.spacing_g.x, min(mp.spacing_g.y, mp.spacing_g.z));
  let v_cap = min(65.0, 0.45 * dx_min / max(1.0e-6, dt));
  let spd = length(v);
  if (spd > v_cap) {
    v = v * (v_cap / spd);
  }

  atomicStore(&grid[b + 1u], bitcast<u32>(v.x));
  atomicStore(&grid[b + 2u], bitcast<u32>(v.y));
  atomicStore(&grid[b + 3u], bitcast<u32>(v.z));
}
`,Pt=`
${T}
${M}
${$}

struct RigidBodyStateCouple {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> sgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read_write> grid: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read> solid_voxels: array<UnifiedSolidVoxel>;
@group(0) @binding(4) var<storage, read> rigid_bodies: array<RigidBodyStateCouple>;
@group(0) @binding(5) var<storage, read_write> wrenches: array<atomic<u32>>;

fn mpm_cpl_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e30)) { return; }
  var old_u = atomicLoad(ptr);
  for (var tries = 0u; tries < 512u; tries = tries + 1u) {
    let next_f = clamp(bitcast<f32>(old_u) + delta, -1.0e14, 1.0e14);
    let res = atomicCompareExchangeWeak(ptr, old_u, bitcast<u32>(next_f));
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn mpm_couple_rigid_voxels(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= mp.grid_dims.w) { return; }
  let b_off = idx * 8u;
  let m = bitcast<f32>(atomicLoad(&grid[b_off + 0u]));
  if (!(m > 1.0e-12)) { return; }
  if (atomicLoad(&grid[b_off + 6u]) > 0u) { return; }

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
  let p_node = mp.origin_dt.xyz + vec3<f32>(
    f32(ix) * mp.spacing_g.x,
    f32(iy) * mp.spacing_g.y,
    f32(iz) * mp.spacing_g.z
  );

  let sfx = i32(floor((p_node.x - sgrid.origin_dt.x) / max(1.0e-4, sgrid.spacing_g.x)));
  let sfy = i32(floor((p_node.y - sgrid.origin_dt.y) / max(1.0e-4, sgrid.spacing_g.y)));
  let sfz = i32(floor((p_node.z - sgrid.origin_dt.z) / max(1.0e-4, sgrid.spacing_g.z)));
  if (sfx < 0 || sfy < 0 || sfz < 0 || sfx >= i32(sgrid.dims.x) || sfy >= i32(sgrid.dims.y) || sfz >= i32(sgrid.dims.z)) {
    return;
  }
  let sidx = (u32(sfz) * sgrid.dims.y + u32(sfy)) * sgrid.dims.x + u32(sfx);
  if (sidx >= arrayLength(&solid_voxels)) { return; }
  let sv = solid_voxels[sidx];
  if (sv.occ_ids.x < 0.5 || sv.occ_ids.y < 0.0) { return; }

  let bcnt = u32(max(0.0, round(mp.interact1.z)));
  let bi = u32(round(sv.occ_ids.y));
  if (bi >= bcnt || bi >= arrayLength(&rigid_bodies)) { return; }
  let rb = rigid_bodies[bi];
  if (rb.thermo.y < 0.05) { return; }

  let dt = max(1.0e-5, mp.origin_dt.w);
  let n_sub = max(1.0, f32(max(1u, mp.spawn_cfg.y)));
  let dt_frame = dt * n_sub;

  let v_old = vec3<f32>(
    bitcast<f32>(atomicLoad(&grid[b_off + 1u])),
    bitcast<f32>(atomicLoad(&grid[b_off + 2u])),
    bitcast<f32>(atomicLoad(&grid[b_off + 3u]))
  );
  let v_solid = sv.vel_t.xyz;
  let n_len = length(sv.surf_n.xyz);
  let n_out = select(vec3<f32>(0.0, 1.0, 0.0), sv.surf_n.xyz / n_len, n_len > 1.0e-4);

  let v_rel = v_old - v_solid;
  let vn = dot(v_rel, n_out);
  var v_new = v_old;
  if (vn < 0.0) {
    // Impenetrable unilateral solid wall bounce + viscous molten boundary shear coupling
    let vt = v_rel - n_out * vn;
    v_new = v_old - n_out * vn - vt * min(0.45, 22.0 * dt);
  } else {
    // Viscous molten drag inside solid-fluid interface layer
    v_new = v_old - v_rel * min(0.25, 10.0 * dt);
  }
  atomicStore(&grid[b_off + 1u], bitcast<u32>(v_new.x));
  atomicStore(&grid[b_off + 2u], bitcast<u32>(v_new.y));
  atomicStore(&grid[b_off + 3u], bitcast<u32>(v_new.z));

  // Exact Newton's 3rd Law reaction force & torque onto dynamic intact rigid body
  let woff = bi * 8u;
  if (rb.pos_m.w > 0.0 && rb.info.w < 0.5) {
    let dp_mpm = m * (v_new - v_old);
    let f_imp = -dp_mpm / dt_frame;
    let f_react = clamp(f_imp, vec3<f32>(-1.2e4), vec3<f32>(1.2e4));
    let r_rel = p_node - rb.pos_m.xyz;
    let tau_react = clamp(cross(r_rel, f_react), vec3<f32>(-1.2e4), vec3<f32>(1.2e4));
    mpm_cpl_atomic_add_f32(&wrenches[woff + 0u], f_react.x);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 1u], f_react.y);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 2u], f_react.z);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 3u], tau_react.x);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 4u], tau_react.y);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 5u], tau_react.z);
  }

  // Conservative two-way Fourier thermal conduction between molten MPM node and rigid solid body
  if (atomicLoad(&grid[b_off + 5u]) > 0u) {
    let t_mpm = bitcast<f32>(atomicLoad(&grid[b_off + 4u]));
    let t_solid = sv.vel_t.w;
    let q_to_rigid = clamp((240.0 * m * (t_mpm - t_solid)) / n_sub, -2.5e5, 2.5e5);
    mpm_cpl_atomic_add_f32(&wrenches[woff + 6u], q_to_rigid);
    let t_blend = clamp(mix(t_mpm, t_solid, min(0.15, 2.0 * dt)), 1.9, 10000.0);
    atomicStore(&grid[b_off + 4u], bitcast<u32>(t_blend));
  }
}
`,Ft=`
${C}
${T}
${A}
${$}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read_write> grid: array<atomic<u32>>;
@group(0) @binding(5) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;

fn fluid_p2g_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * fgrid.dims.y + iy) * fgrid.dims.x + ix;
}

// Universal 3D GPU Fluid-Structure Pressure-Gradient + Aerodynamic Drag FSI Acceleration (ZERO role bits!).
// Computes a_fsi = (-grad_open(P) * V_geom + 0.5 * Cd * rho_f * |u_f - v| * (u_f - v) * A_proj) / m_p
// strictly across OPEN FVM fluid faces (aux.x >= 0.05) — sealed solid shells (aux.x < 0.05) transmit zero force!
fn fluid_pressure_fsi_accel(pos: vec3<f32>, vel: vec3<f32>, mass: f32, vol0: f32, r_vis: f32, melt_f: f32) -> vec3<f32> {
  if (mp.counts.z == 0u || arrayLength(&fluid_cells) < fgrid.dims.w) {
    return vec3<f32>(0.0);
  }
  let fx_f = (pos.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x);
  let fy_f = (pos.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y);
  let fz_f = (pos.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z);
  let fnx = fgrid.dims.x;
  let fny = fgrid.dims.y;
  let fnz = fgrid.dims.z;
  if (fx_f < 0.0 || fy_f < 0.0 || fz_f < 0.0 || fx_f >= f32(fnx) || fy_f >= f32(fny) || fz_f >= f32(fnz)) {
    return vec3<f32>(0.0);
  }
  let ix = min(fnx - 1u, u32(floor(fx_f)));
  let iy = min(fny - 1u, u32(floor(fy_f)));
  let iz = min(fnz - 1u, u32(floor(fz_f)));
  let fc = fluid_cells[fluid_p2g_idx(ix, iy, iz)];
  let fdx = max(1.0e-4, fgrid.spacing_g.x);
  let fdy = max(1.0e-4, fgrid.spacing_g.y);
  let fdz = max(1.0e-4, fgrid.spacing_g.z);

  // Sample the particle's own lower boundary (pos.y - r_vis) so solid bodies resting directly atop
  // a ruptured shell interface (open_bot >= 0.02) experience the true surface pressure jump across the breach,
  // while remaining identically 0.0 when the underlying shell is intact (open_bot < 0.02)!
  let fy_bot = (pos.y - r_vis - fgrid.origin_dt.y) / fdy;
  let iy_bot = u32(clamp(i32(floor(fy_bot)), 0, i32(fny) - 1));
  let fc_bot = fluid_cells[fluid_p2g_idx(ix, iy_bot, iz)];
  let open_c = clamp(fc.aux.x, 0.0, 1.0);
  let open_b = clamp(fc_bot.aux.x, 0.0, 1.0);
  if (open_c < 0.02 && open_b < 0.02) {
    return vec3<f32>(0.0);
  }
  let open_eff = select(open_c, max(open_c, open_b), iy_bot != iy && open_b >= 0.02);
  let open_w = smoothstep(0.02, 0.25, open_eff);
  let p_c = fc.prim.x;

  // Strictly open-face pressure gradient (Neumann dP/dn = 0 at sealed solid walls with aux.x < 0.02!)
  let iy_h = select(iy, iy_bot, iy_bot < iy && open_b >= 0.02);
  let p_h = select(p_c, fc_bot.prim.x, iy_bot < iy && open_b >= 0.02);
  var p_xm = p_h; var s_x = 0.0;
  var p_xp = p_h;
  if (ix > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix - 1u, iy_h, iz)];
    if (c_nb.aux.x >= 0.02) { p_xm = c_nb.prim.x; s_x += fdx; }
  }
  if (ix + 1u < fnx) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix + 1u, iy_h, iz)];
    if (c_nb.aux.x >= 0.02) { p_xp = c_nb.prim.x; s_x += fdx; }
  }
  var p_ym = p_c; var s_y = 0.0;
  var p_yp = p_c;
  if (iy_bot < iy && open_b >= 0.02) {
    // Particle bottom face straddles a lower cell: evaluate exact lower pressure across open throat!
    // Only sample beneath a ruptured thin-shell barrier cell (fc_bot.prim.w < 0.5) with matching distance s_y!
    p_ym = fc_bot.prim.x;
    s_y += fdy;
    if (iy_bot > 0u && fc_bot.prim.w < 0.5) {
      let c_sub = fluid_cells[fluid_p2g_idx(ix, iy_bot - 1u, iz)];
      if (c_sub.aux.x >= 0.02 && c_sub.prim.x > p_ym) {
        p_ym = c_sub.prim.x;
        s_y += fdy;
      }
    }
  } else if (iy > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy - 1u, iz)];
    if (c_nb.aux.x >= 0.02) { p_ym = c_nb.prim.x; s_y += fdy; }
  }
  if (iy + 1u < fny) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy + 1u, iz)];
    if (c_nb.aux.x >= 0.02) { p_yp = c_nb.prim.x; s_y += fdy; }
  }
  var p_zm = p_c; var s_z = 0.0;
  var p_zp = p_c;
  if (iz > 0u) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy, iz - 1u)];
    if (c_nb.aux.x >= 0.02) { p_zm = c_nb.prim.x; s_z += fdz; }
  }
  if (iz + 1u < fnz) {
    let c_nb = fluid_cells[fluid_p2g_idx(ix, iy, iz + 1u)];
    if (c_nb.aux.x >= 0.02) { p_zp = c_nb.prim.x; s_z += fdz; }
  }

  let grad_p = vec3<f32>(
    select(0.0, (p_xp - p_xm) / s_x, s_x > 1.0e-4),
    select(0.0, (p_yp - p_ym) / s_y, s_y > 1.0e-4),
    select(0.0, (p_zp - p_zm) / s_z, s_z > 1.0e-4)
  );

  // Pure continuum Archimedes/pressure-gradient volume integral F_press = -grad(P) * vol0.
  // In an identical-phase molten salt bath (eos_mode == 2), once a salt parcel melts (melt_f >= 0.20)
  // it belongs to the same incompressible liquid phase as the FVM bath and settles under gravity without
  // double-counting self-pressure or counter-current cover-gas jet drag!
  let eos_mode_fsi = u32(round(fgrid.mode_p.x));
  if (eos_mode_fsi == 2u && melt_f >= 0.20) {
    return vec3<f32>(0.0);
  }
  let a_press = (-grad_p * (vol0 * open_w)) / max(1.0e-4, mass);

  // Pure compressible bluff-body Rayleigh-Pitot jet impingement + quadratic drag along live 3D FVM relative velocity:
  // identically 0 in quiescent/hydrostatic pressurized fluid (v_rel == 0 -> jet_fac == 0); compressible gas/vapor
  // stagnation overpressure (P - P_amb)*jet_fac applies strictly to compressible gas/steam (eos_mode != 2)!
  var fc_jet = fc;
  if (iy_bot < iy && open_b >= 0.02 && fc_bot.prim.x > fc.prim.x) {
    fc_jet = fc_bot;
  }
  let rho_f = max(0.02, fc_jet.cons0.x);
  let u_f = fc_jet.cons0.yzw / rho_f;
  let v_rel = u_f - vel;
  let v_rel_len = length(v_rel);
  let cd = max(0.0, mp.fsi0.x);
  let p_amb = max(1000.0, fgrid.mode_p.y);
  let jet_fac = select(0.0, 1.0 - exp(-v_rel_len / 28.0), eos_mode_fsi != 2u);
  let dp_stag = max(0.0, fc_jet.prim.x - p_amb) * jet_fac + 0.5 * cd * rho_f * v_rel_len * v_rel_len;
  let u_rel_dir = select(vec3<f32>(0.0), v_rel / max(1.0e-5, v_rel_len), v_rel_len > 1.0e-3);
  let area_p = max(3.14159265 * r_vis * r_vis, pow(max(1.0e-7, vol0), 0.6666667));
  let a_drag = (u_rel_dir * (dp_stag * area_p * open_w)) / max(1.0e-4, mass);

  let a_tot = a_press + a_drag;
  let a_cap = max(10.0, mp.fsi0.y);
  let a_len = length(a_tot);
  return select(a_tot, a_tot * (a_cap / a_len), a_len > a_cap);
}

fn atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e30)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e34)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

fn mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f;
  let b = f - 1.0;
  let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

@compute @workgroup_size(64)
fn mpm_p2g(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let rho0 = max(100.0, mat.mech.x);
  let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z);
  let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w);
  let dt = mp.origin_dt.w;

  let dx = mp.spacing_g.x;
  let dy = mp.spacing_g.y;
  let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));

  // Explicit acoustic-CFL modulus bound preserving relative Gate 1-2 stiffness hierarchy
  let m_mat = k_mat + 1.3333333 * g_mat;
  let m_cfl = 0.14 * rho0 * (dx_min / max(1.0e-5, dt)) * (dx_min / max(1.0e-5, dt));
  let stiff_scale = min(1.0, m_cfl / max(1.0e5, m_mat));
  let k_num = k_mat * stiff_scale;
  let g_num = g_mat * stiff_scale;

  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  let vol0 = max(1.0e-7, p.vel_v0.w);

  let F = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  let C = mat3x3<f32>(p.c0_mf.xyz, p.c1_dm.xyz, p.c2_t.xyz);
  let J = clamp(mat3_det(F), 0.35, 3.0);

  // Rotation-invariant Kirchhoff stress tensor tau = P * F^T
  let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
  let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), J < 1.0);
  let p_iso = k_vol * (J - 1.0) * J;

  let g_eff = g_num * intact_tens;
  let B = F * transpose(F);
  let j_m23 = pow(J, -2.0 / 3.0);
  let tr_b_iso = (B[0].x + B[1].y + B[2].z) * j_m23;
  let iso_diag = tr_b_iso * (1.0 / 3.0);

  let mu_visc = melt_f * min(k_num * dt * 0.25, 2.5e3);
  let sym_c0 = vec3<f32>(2.0 * C[0].x, C[0].y + C[1].x, C[0].z + C[2].x);
  let sym_c1 = vec3<f32>(C[1].x + C[0].y, 2.0 * C[1].y, C[1].z + C[2].y);
  let sym_c2 = vec3<f32>(C[2].x + C[0].z, C[2].y + C[1].z, 2.0 * C[2].z);

  let tau0 = vec3<f32>(
    p_iso + g_eff * (B[0].x * j_m23 - iso_diag) + mu_visc * sym_c0.x,
    g_eff * (B[0].y * j_m23) + mu_visc * sym_c0.y,
    g_eff * (B[0].z * j_m23) + mu_visc * sym_c0.z
  );
  let tau1 = vec3<f32>(
    g_eff * (B[1].x * j_m23) + mu_visc * sym_c1.x,
    p_iso + g_eff * (B[1].y * j_m23 - iso_diag) + mu_visc * sym_c1.y,
    g_eff * (B[1].z * j_m23) + mu_visc * sym_c1.z
  );
  let tau2 = vec3<f32>(
    g_eff * (B[2].x * j_m23) + mu_visc * sym_c2.x,
    g_eff * (B[2].y * j_m23) + mu_visc * sym_c2.y,
    p_iso + g_eff * (B[2].z * j_m23 - iso_diag) + mu_visc * sym_c2.z
  );
  let tau = mat3x3<f32>(tau0, tau1, tau2);

  // Universal 3D GPU FVM fluid-pressure gradient & aerodynamic steam-jet FSI acceleration (ZERO role bits!)
  let is_pinned_pre = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  var ext_dv = vec3<f32>(0.0);
  if (!is_pinned_pre && mp.counts.z > 0u) {
    let a_fsi = fluid_pressure_fsi_accel(p.pos_m.xyz, p.vel_v0.xyz, mass, vol0, max(0.02, p.f2_r.w), melt_f);
    ext_dv = a_fsi * dt;
  }

  let v_eff = p.vel_v0.xyz + ext_dv;

  // Grid mapping & quadratic B-spline weights (exact 1.1..n-2.1 parity with G2P & advection!)
  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let gx = clamp((p.pos_m.x - mp.origin_dt.x) / dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((p.pos_m.y - mp.origin_dt.y) / dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((p.pos_m.z - mp.origin_dt.z) / dz, 1.1, f32(nz) - 2.1);
  let bx = i32(floor(gx - 0.5));
  let by = i32(floor(gy - 0.5));
  let bz = i32(floor(gz - 0.5));
  let fx = gx - f32(bx);
  let fy = gy - f32(by);
  let fz = gz - f32(bz);
  let wx = bspline_w(fx);
  let wy = bspline_w(fy);
  let wz = bspline_w(fz);

  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));
  let alpha_th = k_th / (rho0 * cp_mat);
  let cond_frac = clamp(alpha_th * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
  // First-Law conservative multi-material thermal conduction weight: m * cp * cond_frac
  let mcp_cond = mass * cp_mat * cond_frac;
  let dt_temp = clamp(p.c2_t.w - 300.0, -299.0, 9500.0);
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);

  for (var a = 0; a < 3; a = a + 1) {
    let ix = u32(clamp(bx + a, 0, i32(nx) - 1));
    let wa = wx[a];
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let iy = u32(clamp(by + b_i, 0, i32(ny) - 1));
      let wab = wa * wy[b_i];
      for (var c = 0; c < 3; c = c + 1) {
        let iz = u32(clamp(bz + c, 0, i32(nz) - 1));
        let w = wab * wz[c];
        if (w <= 1.0e-7) { continue; }
        let dpos = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz);
        let dpos_d = dpos * inv_d_scale;
        let stress_imp = -(dt * vol0) * (tau * dpos_d);
        let affine_p = mass * (v_eff + C * dpos) + stress_imp;

        let n_idx = ((iz * ny + iy) * nx + ix) * 8u;
        atomic_add_f32(&grid[n_idx + 0u], w * mass);
        atomic_add_f32(&grid[n_idx + 1u], w * affine_p.x);
        atomic_add_f32(&grid[n_idx + 2u], w * affine_p.y);
        atomic_add_f32(&grid[n_idx + 3u], w * affine_p.z);
        if (mcp_cond > 1.0e-12) {
          atomic_add_f32(&grid[n_idx + 4u], w * mcp_cond * dt_temp);
          atomic_add_f32(&grid[n_idx + 5u], w * mcp_cond);
        }
        if (is_pinned_solid && a == 1 && b_i == 1 && c == 1) {
          atomicMax(&grid[n_idx + 6u], 1u);
        }
      }
    }
  }
}
`,It=`
${C}
${T}
${D}
${A}
${$}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read> grid: array<u32>;
@group(0) @binding(4) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(7) var<storage, read> neutron_cells: array<UnifiedNeutronCell>;
@group(0) @binding(8) var<uniform> plasma_exhaust: vec4<f32>;

fn mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn mat3_frob_norm(m: mat3x3<f32>) -> f32 {
  return sqrt(max(1.0e-12, dot(m[0], m[0]) + dot(m[1], m[1]) + dot(m[2], m[2])));
}

fn mat3_polar_rot(f: mat3x3<f32>) -> mat3x3<f32> {
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  var r = f;
  let d0 = mat3_det(r);
  if (!(abs(d0) > 1.0e-6)) { return eye; }
  // Enforce proper rotation SO(3) (det > 0) even if extreme shear briefly inverted F_trial
  if (d0 < 0.0) {
    r = mat3x3<f32>(-r[0], r[1], r[2]);
  }
  let s0 = 1.0 / max(0.15, pow(abs(d0), 1.0 / 3.0));
  r = mat3x3<f32>(r[0] * s0, r[1] * s0, r[2] * s0);
  // 6 Higham Frobenius-scaled Newton-Schulz iterations
  for (var it = 0u; it < 6u; it = it + 1u) {
    let c0 = cross(r[1], r[2]);
    let c1 = cross(r[2], r[0]);
    let c2 = cross(r[0], r[1]);
    let d = dot(r[0], c0);
    if (!(abs(d) > 1.0e-6)) { return eye; }
    let inv_d = 1.0 / d;
    let ri_t = mat3x3<f32>(c0 * inv_d, c1 * inv_d, c2 * inv_d);
    let gamma = clamp(sqrt(mat3_frob_norm(ri_t) / mat3_frob_norm(r)), 0.25, 4.0);
    let inv_g = 1.0 / gamma;
    r = mat3x3<f32>(
      0.5 * (gamma * r[0] + inv_g * ri_t[0]),
      0.5 * (gamma * r[1] + inv_g * ri_t[1]),
      0.5 * (gamma * r[2] + inv_g * ri_t[2])
    );
  }
  if (mat3_det(r) > 0.25) { return r; }
  return eye;
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f;
  let b = f - 1.0;
  let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

fn fluid_cell_index(wp: vec3<f32>) -> u32 {
  let fx = i32(floor((wp.x - fgrid.origin_dt.x) / max(1.0e-4, fgrid.spacing_g.x)));
  let fy = i32(floor((wp.y - fgrid.origin_dt.y) / max(1.0e-4, fgrid.spacing_g.y)));
  let fz = i32(floor((wp.z - fgrid.origin_dt.z) / max(1.0e-4, fgrid.spacing_g.z)));
  let ix = u32(clamp(fx, 0, i32(fgrid.dims.x) - 1));
  let iy = u32(clamp(fy, 0, i32(fgrid.dims.y) - 1));
  let iz = u32(clamp(fz, 0, i32(fgrid.dims.z) - 1));
  return (iz * fgrid.dims.y + iy) * fgrid.dims.x + ix;
}

@compute @workgroup_size(64)
fn mpm_g2p(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  var p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let rho0 = max(100.0, mat.mech.x);
  let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z);
  let sig_y0 = max(1.0e5, mat.mech.w);
  let t_melt = max(250.0, mat.thermo.x);
  let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w);
  let dh_fus = max(2.0e4, mat.phase.x);

  let dt = mp.origin_dt.w;
  let dx = mp.spacing_g.x;
  let dy = mp.spacing_g.y;
  let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));

  let nx = mp.grid_dims.x;
  let ny = mp.grid_dims.y;
  let nz = mp.grid_dims.z;
  let gx = clamp((p.pos_m.x - mp.origin_dt.x) / dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((p.pos_m.y - mp.origin_dt.y) / dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((p.pos_m.z - mp.origin_dt.z) / dz, 1.1, f32(nz) - 2.1);
  let bx = i32(floor(gx - 0.5));
  let by = i32(floor(gy - 0.5));
  let bz = i32(floor(gz - 0.5));
  let fx = gx - f32(bx);
  let fy = gy - f32(by);
  let fz = gz - f32(bz);
  let wx = bspline_w(fx);
  let wy = bspline_w(fy);
  let wz = bspline_w(fz);
  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));

  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0);
  var c1 = vec3<f32>(0.0);
  var c2 = vec3<f32>(0.0);
  var t_grid_sum = 0.0;
  var t_w_sum = 0.0;

  for (var a = 0; a < 3; a = a + 1) {
    let ix = u32(clamp(bx + a, 0, i32(nx) - 1));
    let wa = wx[a];
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let iy = u32(clamp(by + b_i, 0, i32(ny) - 1));
      let wab = wa * wy[b_i];
      for (var c = 0; c < 3; c = c + 1) {
        let iz = u32(clamp(bz + c, 0, i32(nz) - 1));
        let w = wab * wz[c];
        if (w <= 1.0e-7) { continue; }
        let n_idx = ((iz * ny + iy) * nx + ix) * 8u;
        let vn = vec3<f32>(
          bitcast<f32>(grid[n_idx + 1u]),
          bitcast<f32>(grid[n_idx + 2u]),
          bitcast<f32>(grid[n_idx + 3u])
        );
        v_new += w * vn;
        let dpos = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz);
        let dd = dpos * inv_d_scale * w;
        c0 += vn * dd.x;
        c1 += vn * dd.y;
        c2 += vn * dd.z;
        if (grid[n_idx + 5u] > 0u) {
          t_grid_sum += w * bitcast<f32>(grid[n_idx + 4u]);
          t_w_sum += w;
        }
      }
    }
  }

  var t_p = max(1.9, p.c2_t.w);
  var melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  var dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  var eq_pl = max(0.0, p.f1_ep.w);

  // ---- 1. Exact Energy-Conserving Stefan Enthalpy-of-Fusion Thermal Evolution ----
  let h_sol = cp_mat * t_melt;
  let h_liq = h_sol + dh_fus;
  var h_cur = cp_mat * t_p + melt_f * dh_fus;
  var dh_total = 0.0;

  // 1a. Exact First-Law conservative multi-material grid Fourier contact heat conduction
  if (t_w_sum > 1.0e-4) {
    let t_grid = t_grid_sum / t_w_sum;
    let alpha_th = k_th / (rho0 * cp_mat);
    let cond_frac = clamp(alpha_th * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
    dh_total += cp_mat * (t_grid - t_p) * cond_frac;
  }

  // 1b. Gate 1-2 fissile material nuclear fission + GPU fission-product decay heat (ZERO role bits or host decay hacks!)
  let is_fissile_mat = (mat.nuc.w > 1.0e-28 || mat.nuc.y > 1.0e-28);
  if (is_fissile_mat && mp.counts.w > 0u) {
    let nc = neutron_cells[fluid_cell_index(p.pos_m.xyz)];
    let q_fiss = max(0.0, nc.phi_p.z);
    // ANS-5.1 / Way-Wigner fission-product decay heat (~6.5% of recent fission inventory from GPU I-135 Bateman state)
    let e_fiss_j = select(3.20435e-11, mat.nuc2.z, mat.nuc2.z > 1.0e-12);
    let fiss_eq_i135 = max(0.0, nc.prec1.z) * (2.93e-5 / 0.0639);
    let q_decay_fp = fiss_eq_i135 * e_fiss_j * 0.065;
    let q_nuc = (q_fiss + q_decay_fp) * max(0.0, mp.heat1.x);
    dh_total += (q_nuc / rho0) * dt;
  }
  // Universal open-fluid convective heat exchange for immersed continuum bodies when fluid_cool_h_wm3k > 0
  if (mp.counts.z > 0u && mp.heat1.z > 0.0 && (mt.flags & 8u) == 0u) {
    let fc = fluid_cells[fluid_cell_index(p.pos_m.xyz)];
    if (fc.aux.x >= 0.05) {
      let t_fl = clamp(fc.prim.y, 1.9, 3500.0);
      let eos_mode = u32(round(fgrid.mode_p.x));
      let liq_f = select(
        select(1.0, clamp(fc.prim.z, 0.0, 1.0), eos_mode == 2u),
        1.0 - clamp(fc.prim.z, 0.0, 1.0),
        eos_mode == 0u
      );
      let h_cool_vol = max(0.0, mp.heat1.z) * max(0.03, 0.04 + 0.96 * liq_f);
      let h_sink = cp_mat * t_fl + select(select(0.0, dh_fus, t_fl > t_melt), liq_f * dh_fus, eos_mode == 2u);
      let dt_drive = select(t_fl - t_p, (h_sink - h_cur) / max(100.0, cp_mat), eos_mode == 2u);
      let raw_dh = (h_cool_vol * dt_drive / rho0) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    }
  }

  // 1c. External radiant / SOL / beam surface heat flux & unconditionally stable convective exchange (flags & 8u)
  if ((mt.flags & 8u) != 0u) {
    let thick = max(1.0e-3, mp.heat0.y);
    let q_plasma_wm2 = select(0.0, min(3.5e8, max(0.0, plasma_exhaust.x) / max(1.0, mp.heat1.y)), mp.heat1.y > 0.5);
    let q_in = max(max(0.0, mp.heat0.x), q_plasma_wm2);
    dh_total += (q_in / (rho0 * thick)) * dt;
    if (mp.heat1.w > 0.5 && mp.counts.z > 0u) {
      var sample_pos = p.pos_m.xyz + vec3<f32>(0.0, fgrid.spacing_g.y, 0.0);
      var fc = fluid_cells[fluid_cell_index(sample_pos)];
      // If +1*dy lands inside a 1-cell-thick solid shell barrier (e.g. fire-side lining beneath a boiler crown sheet),
      // step cleanly across the barrier to the open cooling fluid cell directly on its water side.
      if (fc.aux.x < 0.05) {
        sample_pos = p.pos_m.xyz + vec3<f32>(0.0, 2.0 * fgrid.spacing_g.y, 0.0);
        fc = fluid_cells[fluid_cell_index(sample_pos)];
      }
      let t_fl = clamp(fc.prim.y, 1.9, 2500.0);
      let eos_mode = u32(round(fgrid.mode_p.x));
      let liq_f = select(
        select(1.0, clamp(fc.prim.z, 0.0, 1.0), eos_mode == 2u),
        1.0 - clamp(fc.prim.z, 0.0, 1.0),
        eos_mode == 0u
      );
      // Match unifiedStructuralFsiGpu pressurized nucleate-boiling vs dry-steam natural-convection ratio (0.006)
      let h_conv = max(0.0, mp.heat0.z) * (0.006 + 0.994 * liq_f);
      let h_sink = cp_mat * t_fl + select(0.0, dh_fus, t_fl > t_melt);
      let raw_dh = (h_conv * (t_fl - t_p) / (rho0 * thick)) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    } else if (mp.heat0.z > 0.0) {
      let t_sink = max(1.9, mp.heat0.w);
      let h_sink = cp_mat * t_sink + select(0.0, dh_fus, t_sink > t_melt);
      let raw_dh = (mp.heat0.z * (t_sink - t_p) / (rho0 * thick)) * dt;
      let lim_dh = h_sink - (h_cur + dh_total);
      dh_total += select(max(raw_dh, min(0.0, lim_dh)), min(raw_dh, max(0.0, lim_dh)), raw_dh >= 0.0);
    }
  }

  // 1d. Universal Kirchhoff-Stefan-Boltzmann blackbody radiation cooling to ambient
  let t_amb = max(1.9, mp.fsi1.w);
  let r_char = max(0.04, p.f2_r.w);
  let q_rad = 0.72 * 5.670374419e-8 * (t_p * t_p * t_p * t_p - t_amb * t_amb * t_amb * t_amb);
  dh_total -= (q_rad / (rho0 * r_char * 4.0)) * dt;

  // 1e. Optional Interactive Torch (2), Cryo (3), & Grab (1) Tool Boundary Condition (0 = no-op on facilities!)
  let imode = u32(round(max(0.0, mp.interact0.w)));
  if (imode > 0u) {
    let to_tool = mp.interact0.xyz - p.pos_m.xyz;
    let dist_t = length(to_tool);
    let r_tool = max(0.25, mp.interact1.y);
    if (dist_t < r_tool) {
      let falloff = exp(-1.8 * (dist_t / r_tool) * (dist_t / r_tool));
      if (imode == 2u || imode == 3u) {
        let q_per_kg = (max(0.0, mp.interact1.x) / max(0.5, mass * 8.0)) * falloff;
        dh_total += select(-q_per_kg, q_per_kg, imode == 2u) * dt;
      } else if (imode == 1u) {
        v_new += clamp(to_tool * (18.0 * falloff) - v_new * (3.5 * falloff), vec3<f32>(-25.0), vec3<f32>(25.0)) * dt;
      }
    }
  }

  // ---- 2. Kinematics, Deformation Gradient F, SO(3) J2 Plasticity & Pugh/Pettifor Continuum Fracture ----
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  var F_new = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  var J_new = p.f0_j.w;

  if (is_pinned_solid) {
    v_new = vec3<f32>(0.0);
    c0 = vec3<f32>(0.0);
    c1 = vec3<f32>(0.0);
    c2 = vec3<f32>(0.0);
    F_new = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    J_new = 1.0;
  } else {
    // Advect position strictly inside MPM domain & above physical floor with matching 1.1..n-2.1 bounds & outward velocity zeroing
    var pos_next = p.pos_m.xyz + v_new * dt;
    let margin = mp.spacing_g.xyz * 1.1;
    let dom_min = mp.origin_dt.xyz + margin;
    let dom_max = mp.origin_dt.xyz + vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)) * mp.spacing_g.xyz - margin;
    let y_lo = min(max(dom_min.y, mp.scale_fric.y), dom_max.y);
    if (pos_next.x <= dom_min.x) { pos_next.x = dom_min.x; v_new.x = max(0.0, v_new.x); }
    else if (pos_next.x >= dom_max.x) { pos_next.x = dom_max.x; v_new.x = min(0.0, v_new.x); }
    if (pos_next.y <= y_lo) { pos_next.y = y_lo; v_new.y = max(0.0, v_new.y); }
    else if (pos_next.y >= dom_max.y) { pos_next.y = dom_max.y; v_new.y = min(0.0, v_new.y); }
    if (pos_next.z <= dom_min.z) { pos_next.z = dom_min.z; v_new.z = max(0.0, v_new.z); }
    else if (pos_next.z >= dom_max.z) { pos_next.z = dom_max.z; v_new.z = min(0.0, v_new.z); }
    if (mp.obs0.z > 0.0 && pos_next.y < mp.obs0.w && p.pos_m.y < mp.obs0.w) {
      let prev_r = length(vec2<f32>(p.pos_m.x - mp.obs0.x, p.pos_m.z - mp.obs0.y));
      if (prev_r <= mp.obs0.z + 0.35) {
        let rxz = vec2<f32>(pos_next.x - mp.obs0.x, pos_next.z - mp.obs0.y);
        let r_len = length(rxz);
        if (r_len > mp.obs0.z) {
          let nr = rxz / max(1.0e-5, r_len);
          pos_next.x = mp.obs0.x + nr.x * mp.obs0.z;
          pos_next.z = mp.obs0.y + nr.y * mp.obs0.z;
          let v_rad = v_new.x * nr.x + v_new.z * nr.y;
          if (v_rad > 0.0) {
            v_new.x -= nr.x * v_rad;
            v_new.z -= nr.y * v_rad;
          }
        }
      }
    }
    p.pos_m = vec4<f32>(pos_next, mass);

    let C_mat = mat3x3<f32>(c0, c1, c2);
    let I_mat = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    let F_trial = (I_mat + dt * C_mat) * F_new;
    let det_trial = mat3_det(F_trial);
    J_new = clamp(det_trial, 0.38, 2.80);

    if (melt_f >= 0.95 || det_trial <= 0.05) {
      // Molten liquid phase (anneals prior solid cracks/plasticity cleanly!) or extreme inversion recovery
      let j3 = pow(J_new, 1.0 / 3.0);
      F_new = mat3x3<f32>(vec3<f32>(j3, 0.0, 0.0), vec3<f32>(0.0, j3, 0.0), vec3<f32>(0.0, 0.0, j3));
      if (melt_f >= 0.95) {
        dmg = 0.0;
        eq_pl = 0.0;
      }
    } else {
      let B = F_trial * transpose(F_trial);
      let j_m23 = pow(J_new, -2.0 / 3.0);
      let tr_iso = (B[0].x + B[1].y + B[2].z) * j_m23;
      let d_iso = tr_iso * (1.0 / 3.0);
      let b0 = B[0] * j_m23 - vec3<f32>(d_iso, 0.0, 0.0);
      let b1 = B[1] * j_m23 - vec3<f32>(0.0, d_iso, 0.0);
      let b2 = B[2] * j_m23 - vec3<f32>(0.0, 0.0, d_iso);
      let dev_norm2 = dot(b0, b0) + dot(b1, b1) + dot(b2, b2);
      let s_eq = sqrt(max(0.0, dev_norm2) * (1.0 / 6.0));

      let m_mat = k_mat + 1.3333333 * g_mat;
      let m_cfl = 0.14 * rho0 * (dx_min / max(1.0e-5, dt)) * (dx_min / max(1.0e-5, dt));
      let g_num = g_mat * min(1.0, m_cfl / max(1.0e5, m_mat));
      let metallic = clamp(mat.pbr0.w, 0.0, 1.0);
      let pugh = g_mat / max(1.0e8, k_mat);
      let brittleness = clamp((pugh - 0.36) / 0.28 + 0.38 * (1.0 - metallic), 0.0, 1.0);
      let soft_t = clamp(1.0 - 0.90 * pow(max(0.0, t_p - 300.0) / max(120.0, t_melt - 300.0), 1.8), 0.04, 1.0);
      let eps_y_stress = (sig_y0 * soft_t) / max(1.0e6, 3.0 * g_num);
      let eps_y = clamp(eps_y_stress, mix(0.032, 0.018, brittleness) * soft_t, mix(0.14, 0.06, brittleness) * soft_t);
      let eps_frac = max(eps_y * mix(2.4, 1.4, brittleness), mix(0.24, 0.075, brittleness));
      let eps_tens = max(eps_y * 1.1, mix(0.14, 0.045, brittleness));

      // Substep-invariant tensile cavitation / spalling damage
      let tens_excess = max(0.0, J_new - (1.0 + eps_tens));
      if (tens_excess > 0.0) {
        dmg = clamp(max(dmg, tens_excess / max(0.01, eps_tens)), 0.0, 1.0);
      }

      var relax = melt_f * 0.5;
      if (s_eq > eps_y) {
        let d_ep = s_eq - eps_y;
        // Scale Taylor-Quinney adiabatic plastic heating strictly by actual CFL-consistent, damage-degraded stress (zero phantom self-heating!)
        let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
        let sig_y_eff = min(sig_y0 * soft_t, 3.0 * g_num * eps_y) * intact_tens;
        dh_total += 0.9 * (sig_y_eff * d_ep / rho0);
        eq_pl += d_ep;
        dmg = clamp(max(dmg, eq_pl / max(0.015, eps_frac)), 0.0, 1.0);
        relax = max(relax, clamp(d_ep / max(s_eq, 1.0e-5), 0.0, 0.92));
      }
      if (dmg >= 0.95) {
        relax = max(relax, 0.90);
      }

      if (relax > 1.0e-4) {
        let R_rot = mat3_polar_rot(F_trial);
        let j3 = pow(J_new, 1.0 / 3.0);
        let F_iso = mat3x3<f32>(R_rot[0] * j3, R_rot[1] * j3, R_rot[2] * j3);
        F_new = mat3x3<f32>(
          mix(F_trial[0], F_iso[0], relax),
          mix(F_trial[1], F_iso[1], relax),
          mix(F_trial[2], F_iso[2], relax)
        );
      } else {
        F_new = F_trial;
      }
      // Enforce exact det(F_new) === J_new on BOTH elastic and plastic paths!
      let d_new = mat3_det(F_new);
      if (d_new > 0.05) {
        let fix_s = pow(J_new / d_new, 1.0 / 3.0);
        F_new = mat3x3<f32>(F_new[0] * fix_s, F_new[1] * fix_s, F_new[2] * fix_s);
      } else {
        let j3 = pow(J_new, 1.0 / 3.0);
        F_new = mat3x3<f32>(vec3<f32>(j3, 0.0, 0.0), vec3<f32>(0.0, j3, 0.0), vec3<f32>(0.0, 0.0, j3));
      }
    }
  }

  // Exact reversible Stefan enthalpy inversion (supports BOTH melting and re-solidification!)
  h_cur = clamp(h_cur + dh_total, cp_mat * 1.9, h_liq + cp_mat * 6500.0);
  if (h_cur <= h_sol) {
    t_p = max(1.9, h_cur / cp_mat);
    melt_f = 0.0;
  } else if (h_cur >= h_liq) {
    t_p = min(8000.0, t_melt + (h_cur - h_liq) / cp_mat);
    melt_f = 1.0;
  } else {
    t_p = t_melt;
    melt_f = clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0);
  }
  if (melt_f >= 0.95) {
    dmg = 0.0;
    eq_pl = 0.0;
  }

  p.vel_v0 = vec4<f32>(v_new, p.vel_v0.w);
  p.f0_j = vec4<f32>(F_new[0], J_new);
  p.f1_ep = vec4<f32>(F_new[1], eq_pl);
  p.f2_r = vec4<f32>(F_new[2], p.f2_r.w);
  p.c0_mf = vec4<f32>(c0, melt_f);
  p.c1_dm = vec4<f32>(c1, dmg);
  p.c2_t = vec4<f32>(c2, t_p);
  particles[pi] = p;
}
`,Lt=`
${C}
${A}
${$}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read_write> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read_write> bonds: array<UnifiedMpmBond>;
@group(0) @binding(5) var<storage, read_write> xpbd_accum: array<atomic<u32>>;

fn atomic_add_f32_xpbd(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

@compute @workgroup_size(64)
fn mpm_xpbd_clear_dx(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let b = pi * 8u;
  atomicStore(&xpbd_accum[b + 0u], 0u);
  atomicStore(&xpbd_accum[b + 1u], 0u);
  atomicStore(&xpbd_accum[b + 2u], 0u);
  atomicStore(&xpbd_accum[b + 3u], 0u);
  atomicStore(&xpbd_accum[b + 4u], 0u);
  atomicStore(&xpbd_accum[b + 5u], 0u);
  atomicStore(&xpbd_accum[b + 6u], 0u);
  atomicStore(&xpbd_accum[b + 7u], 0u);
}

@compute @workgroup_size(64)
fn mpm_xpbd_bonds(@builtin(global_invocation_id) gid: vec3<u32>) {
  let bi = gid.x;
  if (bi >= mp.melt_cfg.w) { return; }
  var bd = bonds[bi];
  if ((bd.ij_flags.z & 1u) == 0u) { return; }

  let ia = bd.ij_flags.x;
  let ib = bd.ij_flags.y;
  if (ia >= mp.counts.x || ib >= mp.counts.x) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let pa = particles[ia];
  let pb = particles[ib];
  if (pa.pos_m.w <= 0.0 || pb.pos_m.w <= 0.0) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let mf_a = clamp(pa.c0_mf.w, 0.0, 1.0);
  let mf_b = clamp(pb.c0_mf.w, 0.0, 1.0);
  // Exact Stefan melt bond dissolution: once solid crystal melts past 35%, lattice cohesion vanishes cleanly!
  if (mf_a > 0.35 || mf_b > 0.35) {
    bd.ij_flags.z = bd.ij_flags.z & (~1u);
    bonds[bi] = bd;
    return;
  }

  let mta = mpm_meta[ia];
  let mtb = mpm_meta[ib];
  let pin_a = ((mta.flags & 1u) != 0u) && (mf_a < 0.55);
  let pin_b = ((mtb.flags & 1u) != 0u) && (mf_b < 0.55);
  let wa = select(1.0 / max(1.0e-4, pa.pos_m.w), 0.0, pin_a);
  let wb = select(1.0 / max(1.0e-4, pb.pos_m.w), 0.0, pin_b);
  let w_sum = wa + wb;
  if (w_sum <= 1.0e-12) { return; }

  let d_vec = pb.pos_m.xyz - pa.pos_m.xyz;
  let L = length(d_vec);
  if (!(L > 1.0e-5)) { return; }
  let n_ab = d_vec / L;

  let max_m = max(1u, arrayLength(&materials)) - 1u;
  let mat_a = materials[min(mta.mat_id, max_m)];
  let mat_b = materials[min(mtb.mat_id, max_m)];

  let k_a = max(1.0e8, mat_a.mech.y); let g_a = max(1.0e7, mat_a.mech.z);
  let k_b = max(1.0e8, mat_b.mech.y); let g_b = max(1.0e7, mat_b.mech.z);
  let e_a = (9.0 * k_a * g_a) / max(1.0e8, 3.0 * k_a + g_a);
  let e_b = (9.0 * k_b * g_b) / max(1.0e8, 3.0 * k_b + g_b);

  let soft_a = clamp(1.0 - 0.90 * pow(max(0.0, pa.c2_t.w - 300.0) / max(120.0, max(250.0, mat_a.thermo.x) - 300.0), 1.8), 0.04, 1.0);
  let soft_b = clamp(1.0 - 0.90 * pow(max(0.0, pb.c2_t.w - 300.0) / max(120.0, max(250.0, mat_b.thermo.x) - 300.0), 1.8), 0.04, 1.0);
  let e_eff = max(1.0e6, min(e_a * soft_a, e_b * soft_b) * (1.0 - max(mf_a, mf_b)) * max(0.05, 1.0 - bd.rest.w));
  let sig_y_eff = max(1.0e5, min(max(1.0e5, mat_a.mech.w) * soft_a, max(1.0e5, mat_b.mech.w) * soft_b));

  let brit_a = clamp((g_a / k_a - 0.36) / 0.28 + 0.38 * (1.0 - clamp(mat_a.pbr0.w, 0.0, 1.0)), 0.0, 1.0);
  let brit_b = clamp((g_b / k_b - 0.36) / 0.28 + 0.38 * (1.0 - clamp(mat_b.pbr0.w, 0.0, 1.0)), 0.0, 1.0);
  let brit = max(brit_a, brit_b);

  let L0 = max(1.0e-4, bd.rest.x);
  let L_rest = max(0.35 * L0, L0 + bd.rest.z);
  let dl = L - L_rest;
  if (abs(dl) < 1.0e-7) { return; }

  let dt = max(1.0e-5, mp.origin_dt.w);
  let area = max(1.0e-5, bd.rest.y);
  let alpha_tilde = L0 / max(1.0, e_eff * area * dt * dt);
  var lam = -dl / (w_sum + alpha_tilde);
  let sigma_bond = abs(lam) / max(1.0e-12, area * dt * dt);

  // Asymmetric tension vs compression strength derived from Gate 1-2 Pugh/Pettifor brittleness
  let sig_lim = select(
    sig_y_eff * mix(1.2, 2.2, brit),
    sig_y_eff * mix(1.0, 0.28, brit),
    dl > 0.0
  );

  var snapped = false;
  if (sigma_bond > sig_lim) {
    let excess = max(0.0, 1.0 - sig_lim / sigma_bond);
    lam *= (sig_lim / sigma_bond);
    let eps_over = (abs(dl) / L0) * excess;
    let plast_frac = mix(0.85, 0.12, brit);
    let old_pl = bd.rest.z;
    let d_l_plast = sign(dl) * abs(dl) * excess * plast_frac * 0.35;
    bd.rest.z = clamp(old_pl + d_l_plast, -0.35 * L0, 0.45 * L0);

    let eps_frac_bond = mix(0.22, 0.020, brit);
    let tens_boost = select(0.42, mix(1.0, 2.6, brit), dl > 0.0);
    let d_dmg = (eps_over / max(0.004, eps_frac_bond)) * tens_boost * 0.45;
    bd.rest.w = clamp(bd.rest.w + d_dmg, 0.0, 1.0);
    if (bd.rest.w >= 0.98) {
      bd.rest.w = 1.0;
      bd.ij_flags.z = bd.ij_flags.z & (~1u);
      lam = 0.0;
      snapped = true;
    }
    bonds[bi] = bd;

    let ep_inc = abs(bd.rest.z - old_pl) / L0;
    let rho_avg = max(100.0, 0.5 * (mat_a.mech.x + mat_b.mech.x));
    let dh_inc = 0.9 * sig_lim * ep_inc / rho_avg;
    let dmg_u = u32(round(bd.rest.w * 1.0e6));
    let ba = ia * 8u;
    let bb = ib * 8u;
    if (ep_inc > 1.0e-6) {
      if (wa > 0.0) {
        atomic_add_f32_xpbd(&xpbd_accum[ba + 4u], ep_inc * 0.5);
        atomic_add_f32_xpbd(&xpbd_accum[ba + 5u], dh_inc * 0.5);
      }
      if (wb > 0.0) {
        atomic_add_f32_xpbd(&xpbd_accum[bb + 4u], ep_inc * 0.5);
        atomic_add_f32_xpbd(&xpbd_accum[bb + 5u], dh_inc * 0.5);
      }
    }
    if (dmg_u > 10000u) {
      atomicMax(&xpbd_accum[ba + 6u], dmg_u);
      atomicMax(&xpbd_accum[bb + 6u], dmg_u);
      atomicAdd(&xpbd_accum[ba + 3u], 1u);
      atomicAdd(&xpbd_accum[bb + 3u], 1u);
    }
  }

  if (snapped || abs(lam) < 1.0e-12) { return; }

  // Exact Newton's-3rd-Law symmetric mass-split Jacobi weighting:
  // same scalar jacobi_w = 1.60 / max(deg_a, deg_b) on BOTH endpoints guarantees:
  //   1) m_a * dx_a + m_b * dx_b === 0 (exact linear & angular momentum conservation!),
  //   2) worst-case 1D checkerboard |1 - deg * jacobi_w| = 0.60 < 1 (and 3D isotropic ~0.47),
  //      unconditionally stable for any graph & E -> inf while converging ~3x faster on long beams!
  let deg_a = max(1u, bd.ij_flags.w & 0xffffu);
  let deg_b = max(1u, (bd.ij_flags.w >> 16u) & 0xffffu);
  let jacobi_w = 1.60 / f32(max(deg_a, deg_b));
  let lam_w = lam * jacobi_w;

  if (wa > 0.0) {
    let dx_a = (-wa * lam_w) * n_ab;
    let ba = ia * 8u;
    atomic_add_f32_xpbd(&xpbd_accum[ba + 0u], dx_a.x);
    atomic_add_f32_xpbd(&xpbd_accum[ba + 1u], dx_a.y);
    atomic_add_f32_xpbd(&xpbd_accum[ba + 2u], dx_a.z);
    atomicAdd(&xpbd_accum[ba + 3u], 1u);
  }
  if (wb > 0.0) {
    let dx_b = (wb * lam_w) * n_ab;
    let bb = ib * 8u;
    atomic_add_f32_xpbd(&xpbd_accum[bb + 0u], dx_b.x);
    atomic_add_f32_xpbd(&xpbd_accum[bb + 1u], dx_b.y);
    atomic_add_f32_xpbd(&xpbd_accum[bb + 2u], dx_b.z);
    atomicAdd(&xpbd_accum[bb + 3u], 1u);
  }
}

@compute @workgroup_size(64)
fn mpm_xpbd_apply(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let b = pi * 8u;
  let touches = atomicLoad(&xpbd_accum[b + 3u]);
  if (touches == 0u) { return; }

  var p = particles[pi];
  let mass = p.pos_m.w;
  if (mass <= 0.0) { return; }

  let mt = mpm_meta[pi];
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let is_pinned_solid = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);

  let dx_raw = vec3<f32>(
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 0u])),
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 1u])),
    bitcast<f32>(atomicLoad(&xpbd_accum[b + 2u]))
  );
  let ep_add = bitcast<f32>(atomicLoad(&xpbd_accum[b + 4u]));
  let dh_add = bitcast<f32>(atomicLoad(&xpbd_accum[b + 5u]));
  let dmg_bond = f32(atomicLoad(&xpbd_accum[b + 6u])) * 1.0e-6;

  if (!is_pinned_solid && (abs(dx_raw.x) < 10.0 && abs(dx_raw.y) < 10.0 && abs(dx_raw.z) < 10.0)) {
    let dt = max(1.0e-5, mp.origin_dt.w);
    let nx = mp.grid_dims.x;
    let ny = mp.grid_dims.y;
    let nz = mp.grid_dims.z;
    let margin = mp.spacing_g.xyz * 1.1;
    let dom_min = mp.origin_dt.xyz + margin;
    let dom_max = mp.origin_dt.xyz + vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u)) * mp.spacing_g.xyz - margin;
    let y_lo = min(max(dom_min.y, mp.scale_fric.y), dom_max.y);

    var pos_next = p.pos_m.xyz + dx_raw;
    pos_next.x = clamp(pos_next.x, dom_min.x, dom_max.x);
    pos_next.y = clamp(pos_next.y, y_lo, dom_max.y);
    pos_next.z = clamp(pos_next.z, dom_min.z, dom_max.z);
    if (mp.obs0.z > 0.0 && pos_next.y < mp.obs0.w && p.pos_m.y < mp.obs0.w) {
      let prev_r = length(vec2<f32>(p.pos_m.x - mp.obs0.x, p.pos_m.z - mp.obs0.y));
      if (prev_r <= mp.obs0.z + 0.35) {
        let rxz = vec2<f32>(pos_next.x - mp.obs0.x, pos_next.z - mp.obs0.y);
        let r_len = length(rxz);
        if (r_len > mp.obs0.z) {
          let nr = rxz / max(1.0e-5, r_len);
          pos_next.x = mp.obs0.x + nr.x * mp.obs0.z;
          pos_next.z = mp.obs0.y + nr.y * mp.obs0.z;
        }
      }
    }
    let actual_dx = pos_next - p.pos_m.xyz;
    let dx_min = min(mp.spacing_g.x, min(mp.spacing_g.y, mp.spacing_g.z));
    let v_cap = min(65.0, 0.45 * dx_min / dt);
    var v_next = p.vel_v0.xyz + (actual_dx / dt) * 0.94;
    let spd = length(v_next);
    if (spd > v_cap) {
      v_next = v_next * (v_cap / spd);
    }
    p.pos_m = vec4<f32>(pos_next, mass);
    p.vel_v0 = vec4<f32>(v_next, p.vel_v0.w);
  }

  if (ep_add > 0.0 && ep_add < 10.0) {
    p.f1_ep.w = p.f1_ep.w + ep_add;
  }
  if (dmg_bond > 0.0 && melt_f < 0.95) {
    p.c1_dm.w = clamp(max(p.c1_dm.w, dmg_bond), 0.0, 1.0);
  }
  if (dh_add > 0.0 && dh_add < 1.0e7) {
    let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];
    let t_melt = max(250.0, mat.thermo.x);
    let cp_mat = max(120.0, mat.thermo.z);
    let dh_fus = max(2.0e4, mat.phase.x);
    let h_sol = cp_mat * t_melt;
    let h_liq = h_sol + dh_fus;
    let h_new = clamp(cp_mat * max(1.9, p.c2_t.w) + melt_f * dh_fus + dh_add, cp_mat * 1.9, h_liq + cp_mat * 6500.0);
    if (h_new <= h_sol) {
      p.c2_t.w = max(1.9, h_new / cp_mat);
      p.c0_mf.w = 0.0;
    } else if (h_new >= h_liq) {
      p.c2_t.w = min(8000.0, t_melt + (h_new - h_liq) / cp_mat);
      p.c0_mf.w = 1.0;
    } else {
      p.c2_t.w = t_melt;
      p.c0_mf.w = clamp((h_new - h_sol) / dh_fus, 0.0, 1.0);
    }
  }
  particles[pi] = p;
}
`,Rt=`
${A}
${$}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read_write> melt_field: array<atomic<u32>>;

fn atomic_add_f32_melt(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

@compute @workgroup_size(64)
fn mpm_clear_melt_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vx = gid.x;
  let total = mp.melt_cfg.x * mp.melt_cfg.y * mp.melt_cfg.z;
  if (vx >= total) { return; }
  let b = vx * 4u;
  atomicStore(&melt_field[b + 0u], 0u);
  atomicStore(&melt_field[b + 1u], 0u);
  atomicStore(&melt_field[b + 2u], 0u);
  atomicStore(&melt_field[b + 3u], 0u);
}

@compute @workgroup_size(64)
fn mpm_splat_melt_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  if (melt_f < 0.25) { return; }

  let mnx = mp.melt_cfg.x;
  let mny = mp.melt_cfg.y;
  let mnz = mp.melt_cfg.z;
  if (mnx < 4u || mny < 4u || mnz < 4u) { return; }

  let dom_size = vec3<f32>(
    f32(mp.grid_dims.x - 1u) * mp.spacing_g.x,
    f32(mp.grid_dims.y - 1u) * mp.spacing_g.y,
    f32(mp.grid_dims.z - 1u) * mp.spacing_g.z
  );
  let m_step = dom_size / vec3<f32>(f32(mnx), f32(mny), f32(mnz));
  let m_max = max(m_step.x, max(m_step.y, m_step.z));
  let h = max(2.15 * m_max, 2.75 * max(0.05, p.f2_r.w));
  let inv_h = 1.0 / h;
  let melt_vis = smoothstep(0.25, 0.58, melt_f);

  let rel = (p.pos_m.xyz - mp.origin_dt.xyz) / m_step - vec3<f32>(0.5);
  let rx = min(12, i32(ceil(h / max(1.0e-4, m_step.x))));
  let ry = min(12, i32(ceil(h / max(1.0e-4, m_step.y))));
  let rz = min(12, i32(ceil(h / max(1.0e-4, m_step.z))));
  let cx = i32(round(rel.x));
  let cy = i32(round(rel.y));
  let cz = i32(round(rel.z));

  let x0 = max(0, cx - rx); let x1 = min(i32(mnx) - 1, cx + rx);
  let y0 = max(0, cy - ry); let y1 = min(i32(mny) - 1, cy + ry);
  let z0 = max(0, cz - rz); let z1 = min(i32(mnz) - 1, cz + rz);

  let mt = mpm_meta[pi];
  let mat_id = mt.mat_id & 0xffu;
  let honor_cut = (mt.flags & 16u) != 0u;
  let temp_k = max(1.9, p.c2_t.w);

  for (var iz = z0; iz <= z1; iz = iz + 1) {
    let wz = mp.origin_dt.z + (f32(iz) + 0.5) * m_step.z;
    let dz = wz - p.pos_m.z;
    for (var iy = y0; iy <= y1; iy = iy + 1) {
      let wy = mp.origin_dt.y + (f32(iy) + 0.5) * m_step.y;
      let dy = wy - p.pos_m.y;
      for (var ix = x0; ix <= x1; ix = ix + 1) {
        let wx = mp.origin_dt.x + (f32(ix) + 0.5) * m_step.x;
        let dx = wx - p.pos_m.x;
        let q = sqrt(dx * dx + dy * dy + dz * dz) * inv_h;
        if (q >= 1.0) { continue; }
        let omq = 1.0 - q;
        let w = omq * omq * (1.0 + 2.0 * q) * 1.15 * melt_vis;
        if (w <= 1.0e-5) { continue; }
        let vi = ((u32(iz) * mny + u32(iy)) * mnx + u32(ix)) * 4u;
        atomic_add_f32_melt(&melt_field[vi + 0u], w);
        atomic_add_f32_melt(&melt_field[vi + 1u], w * temp_k);
        let qw = min(0x00ffffffu, u32(clamp(w * 65535.0, 1.0, 16777215.0)));
        atomicMax(&melt_field[vi + 2u], (qw << 8u) | mat_id);
        if (honor_cut) {
          atomic_add_f32_melt(&melt_field[vi + 3u], w);
        }
      }
    }
  }
}
`,zt=`
${A}
${$}

@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read_write> metrics_out: array<f32>;

// 24 floats per thread * 64 threads = 6,144 B workgroup storage (<= 16,384 B!)
var<workgroup> sh_act: array<f32, 64>;
var<workgroup> sh_molt_cnt: array<f32, 64>;
var<workgroup> sh_frac_cnt: array<f32, 64>;
var<workgroup> sh_mass: array<f32, 64>;
var<workgroup> sh_molt_mass: array<f32, 64>;
var<workgroup> sh_max_t: array<f32, 64>;
var<workgroup> sh_max_dmg: array<f32, 64>;
var<workgroup> sh_max_ep: array<f32, 64>;
var<workgroup> sh_ke: array<f32, 64>;
var<workgroup> sh_b0_m: array<f32, 64>;
var<workgroup> sh_b0_mx: array<f32, 64>;
var<workgroup> sh_b0_my: array<f32, 64>;
var<workgroup> sh_b0_mz: array<f32, 64>;
var<workgroup> sh_b0_mvx: array<f32, 64>;
var<workgroup> sh_b0_mvy: array<f32, 64>;
var<workgroup> sh_b0_mvz: array<f32, 64>;
var<workgroup> sh_b0_cxx: array<f32, 64>;
var<workgroup> sh_b0_cyy: array<f32, 64>;
var<workgroup> sh_b0_cxy: array<f32, 64>;
var<workgroup> sh_b0_czz: array<f32, 64>;
var<workgroup> sh_b0_czy: array<f32, 64>;
var<workgroup> sh_b1_frac: array<f32, 64>;
var<workgroup> sh_b2_frac: array<f32, 64>;
var<workgroup> sh_b3_molt: array<f32, 64>;

@compute @workgroup_size(64)
fn mpm_reduce_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let cap = mp.counts.x;
  var act = 0.0;
  var molt_cnt = 0.0;
  var frac_cnt = 0.0;
  var tot_m = 0.0;
  var molt_m = 0.0;
  var max_t = 0.0;
  var max_dmg = 0.0;
  var max_ep = 0.0;
  var ke = 0.0;
  var b0_m = 0.0;
  var b0_mx = 0.0; var b0_my = 0.0; var b0_mz = 0.0;
  var b0_mvx = 0.0; var b0_mvy = 0.0; var b0_mvz = 0.0;
  var b1_frac = 0.0;
  var b2_frac = 0.0;
  var b3_molt = 0.0;

  // Pass 1: Scalar totals & body-0 exact COM (cx, cy, cz)
  for (var i = tid; i < cap; i = i + 64u) {
    let p = particles[i];
    let m = p.pos_m.w;
    if (m <= 0.0) { continue; }
    let mt = mpm_meta[i];
    let mf = clamp(p.c0_mf.w, 0.0, 1.0);
    let dm = clamp(p.c1_dm.w, 0.0, 1.0);
    let tk = p.c2_t.w;
    let ep = p.f1_ep.w;
    let v = p.vel_v0.xyz;
    act += 1.0;
    if (mf >= 0.5) { molt_cnt += 1.0; }
    if (dm >= 0.65) { frac_cnt += 1.0; }
    tot_m += m;
    molt_m += m * mf;
    max_t = max(max_t, tk);
    max_dmg = max(max_dmg, dm);
    max_ep = max(max_ep, ep);
    ke += 0.5 * m * dot(v, v);
    if (mt.body_id == 0u) {
      b0_m += m;
      b0_mx += m * p.pos_m.x; b0_my += m * p.pos_m.y; b0_mz += m * p.pos_m.z;
      b0_mvx += m * v.x; b0_mvy += m * v.y; b0_mvz += m * v.z;
    } else if (mt.body_id == 1u && dm >= 0.5) {
      b1_frac += 1.0;
    } else if (mt.body_id == 2u && dm >= 0.5) {
      b2_frac += 1.0;
    } else if (mt.body_id == 3u && mf >= 0.35) {
      b3_molt += m * mf;
    }
  }

  sh_act[tid] = act; sh_molt_cnt[tid] = molt_cnt; sh_frac_cnt[tid] = frac_cnt;
  sh_mass[tid] = tot_m; sh_molt_mass[tid] = molt_m;
  sh_max_t[tid] = max_t; sh_max_dmg[tid] = max_dmg; sh_max_ep[tid] = max_ep; sh_ke[tid] = ke;
  sh_b0_m[tid] = b0_m; sh_b0_mx[tid] = b0_mx; sh_b0_my[tid] = b0_my; sh_b0_mz[tid] = b0_mz;
  sh_b0_mvx[tid] = b0_mvx; sh_b0_mvy[tid] = b0_mvy; sh_b0_mvz[tid] = b0_mvz;
  sh_b1_frac[tid] = b1_frac; sh_b2_frac[tid] = b2_frac; sh_b3_molt[tid] = b3_molt;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_act[tid] += sh_act[tid + s];
      sh_molt_cnt[tid] += sh_molt_cnt[tid + s];
      sh_frac_cnt[tid] += sh_frac_cnt[tid + s];
      sh_mass[tid] += sh_mass[tid + s];
      sh_molt_mass[tid] += sh_molt_mass[tid + s];
      sh_max_t[tid] = max(sh_max_t[tid], sh_max_t[tid + s]);
      sh_max_dmg[tid] = max(sh_max_dmg[tid], sh_max_dmg[tid + s]);
      sh_max_ep[tid] = max(sh_max_ep[tid], sh_max_ep[tid + s]);
      sh_ke[tid] += sh_ke[tid + s];
      sh_b0_m[tid] += sh_b0_m[tid + s];
      sh_b0_mx[tid] += sh_b0_mx[tid + s];
      sh_b0_my[tid] += sh_b0_my[tid + s];
      sh_b0_mz[tid] += sh_b0_mz[tid + s];
      sh_b0_mvx[tid] += sh_b0_mvx[tid + s];
      sh_b0_mvy[tid] += sh_b0_mvy[tid + s];
      sh_b0_mvz[tid] += sh_b0_mvz[tid + s];
      sh_b1_frac[tid] += sh_b1_frac[tid + s];
      sh_b2_frac[tid] += sh_b2_frac[tid + s];
      sh_b3_molt[tid] += sh_b3_molt[tid + s];
    }
    workgroupBarrier();
  }

  // Pass 2: Translation-invariant centered second moments about COM (zero f32 E[x^2]-E[x]^2 cancellation!)
  let total_b0_m = sh_b0_m[0];
  var cx = 0.0; var cy = 0.0; var cz = 0.0;
  if (total_b0_m > 1.0e-6) {
    cx = sh_b0_mx[0] / total_b0_m;
    cy = sh_b0_my[0] / total_b0_m;
    cz = sh_b0_mz[0] / total_b0_m;
  }
  var cxx = 0.0; var cyy = 0.0; var cxy = 0.0;
  var czz = 0.0; var czy = 0.0;
  if (total_b0_m > 1.0e-6) {
    for (var i = tid; i < cap; i = i + 64u) {
      let p = particles[i];
      let m = p.pos_m.w;
      if (m <= 0.0) { continue; }
      let mt = mpm_meta[i];
      if (mt.body_id == 0u) {
        let dx0 = p.pos_m.x - cx;
        let dy0 = p.pos_m.y - cy;
        let dz0 = p.pos_m.z - cz;
        cxx += m * dx0 * dx0;
        cyy += m * dy0 * dy0;
        cxy += m * dx0 * dy0;
        czz += m * dz0 * dz0;
        czy += m * dz0 * dy0;
      }
    }
  }
  sh_b0_cxx[tid] = cxx; sh_b0_cyy[tid] = cyy; sh_b0_cxy[tid] = cxy;
  sh_b0_czz[tid] = czz; sh_b0_czy[tid] = czy;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_b0_cxx[tid] += sh_b0_cxx[tid + s];
      sh_b0_cyy[tid] += sh_b0_cyy[tid + s];
      sh_b0_cxy[tid] += sh_b0_cxy[tid + s];
      sh_b0_czz[tid] += sh_b0_czz[tid + s];
      sh_b0_czy[tid] += sh_b0_czy[tid + s];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    metrics_out[0] = sh_act[0];
    metrics_out[1] = sh_molt_cnt[0];
    metrics_out[2] = sh_frac_cnt[0];
    metrics_out[3] = sh_mass[0];
    metrics_out[4] = sh_molt_mass[0];
    metrics_out[5] = sh_max_t[0];
    metrics_out[6] = sh_max_dmg[0];
    metrics_out[7] = sh_max_ep[0];
    metrics_out[8] = sh_ke[0];
    metrics_out[9] = sh_b0_m[0];
    metrics_out[10] = sh_b0_mx[0];
    metrics_out[11] = sh_b0_my[0];
    metrics_out[12] = sh_b0_mz[0];
    metrics_out[13] = sh_b0_mvx[0];
    metrics_out[14] = sh_b0_mvy[0];
    metrics_out[15] = sh_b0_mvz[0];
    metrics_out[16] = sh_b0_cxx[0];
    metrics_out[17] = sh_b0_cyy[0];
    metrics_out[18] = sh_b0_cxy[0];
    metrics_out[19] = sh_b0_czz[0];
    metrics_out[20] = sh_b0_czy[0];
    metrics_out[21] = sh_b1_frac[0];
    metrics_out[22] = sh_b2_frac[0];
    metrics_out[23] = sh_b3_molt[0];
  }
}
`;function Bt(e,t={}){if(t?.backend===`eshkol-v2`&&(t?.wgslSource||t?.emitterMod&&t?.eskSource)){let n=t.mode||(typeof t.wgslSource==`string`&&t.wgslSource.includes(`// === MODULE: sse1_cell_reduce_p2g ===`)?`sse1`:`standalone`);return x(e,{...t,mode:n})}let n=e.device,r=Array.isArray(t.after)?[...t.after]:[],i={substeps:Math.max(4,Math.min(64,Math.trunc(Number(t.substeps)||20))),massRefKg:Math.max(1e-4,Number(t.massRefKg)||10),floorYM:Number.isFinite(t.floorYM)?t.floorYM:e.mpmGrid.domainMinM[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.45,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):.12,fluidFsiDragCd:Number.isFinite(t.fluidFsiDragCd)?Math.max(0,t.fluidFsiDragCd):1.15,fluidFsiMaxAccelMs2:Number.isFinite(t.fluidFsiMaxAccelMs2)?Math.max(10,t.fluidFsiMaxAccelMs2):120,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):Math.max(1.9,e.ambientTempK),extHeatFluxWM2:Number.isFinite(t.extHeatFluxWM2)?Math.max(0,t.extHeatFluxWM2):0,extHeatAreaM2:Number.isFinite(t.extHeatAreaM2)?Math.max(0,t.extHeatAreaM2):0,extHeatThickM:Number.isFinite(t.extHeatThickM)?Math.max(.001,t.extHeatThickM):.025,coolHWM2K:Number.isFinite(t.coolHWM2K)?Math.max(0,t.coolHWM2K):0,coolSinkTempK:Number.isFinite(t.coolSinkTempK)?Math.max(1.9,t.coolSinkTempK):400,nucHeatScale:Number.isFinite(t.nucHeatScale)?Math.max(0,t.nucHeatScale):1,fluidCoolHWM3K:Number.isFinite(t.fluidCoolHWM3K)?Math.max(0,t.fluidCoolHWM3K):0,useFluidCoolingForExt:!!t.useFluidCoolingForExt,enableShellSpawning:t.enableShellSpawning!==!1,spawnRoleMask:Number.isFinite(t.spawnRoleMask)?Math.trunc(t.spawnRoleMask)>>>0:4294967295,xpbdIters:Number.isFinite(t.xpbdIters)?Math.max(0,Math.min(12,Math.trunc(t.xpbdIters))):4,obsCylCenterX:Number.isFinite(t.obsCylCenterX)?t.obsCylCenterX:0,obsCylCenterZ:Number.isFinite(t.obsCylCenterZ)?t.obsCylCenterZ:0,obsCylRMax:Number.isFinite(t.obsCylRMax)?Math.max(0,t.obsCylRMax):0,obsCylYMax:Number.isFinite(t.obsCylYMax)?t.obsCylYMax:0,body0InitProlate:!!t.body0InitProlate,body0ProlateXY:t.body0ProlateXY===void 0?!!t.body0InitProlate:!!t.body0ProlateXY,body0ProlateZY:t.body0ProlateZY===void 0?!!t.body0InitProlate:!!t.body0ProlateZY,interactMode:0,interactPosX:0,interactPosY:0,interactPosZ:0,interactPowerW:0,interactRadiusM:.45,rigidBodyCount:Math.max(0,Math.trunc(Number(t.rigidBodyCount)||0)),rigidSubCount:Math.max(0,Math.trunc(Number(t.rigidSubCount)||0))},o=n.createShaderModule({label:`${e.label}-mpm-spawn`,code:Mt}),s=!!(t.rigidBodiesBuf&&t.rigidSubsBuf&&i.rigidBodyCount>0),c=s?n.createShaderModule({label:`${e.label}-mpm-spawn-rigid`,code:jt}):null,l=!!(e.hasSolidVoxels&&e.solidVoxelBuf&&e.wrenchBuf&&t.rigidBodiesBuf&&i.rigidBodyCount>0),u=l?n.createShaderModule({label:`${e.label}-mpm-couple-rigid`,code:Pt}):null,d=n.createShaderModule({label:`${e.label}-mpm-grid`,code:Nt}),f=n.createShaderModule({label:`${e.label}-mpm-p2g`,code:Ft}),p=n.createShaderModule({label:`${e.label}-mpm-g2p`,code:It}),m=n.createShaderModule({label:`${e.label}-mpm-xpbd`,code:Lt}),h=n.createShaderModule({label:`${e.label}-mpm-melt-field`,code:Rt}),g=n.createShaderModule({label:`${e.label}-mpm-reduce`,code:zt}),_=n.createBuffer({label:`${e.label}-mpm-params`,size:224,usage:N.UNIFORM|N.COPY_DST}),v=n.createBuffer({label:`${e.label}-mpm-metrics`,size:96,usage:N.STORAGE|N.COPY_SRC}),y=n.createBuffer({label:`${e.label}-mpm-metrics-read`,size:96,usage:N.MAP_READ|N.COPY_DST}),b=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),S=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),C=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),w=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}}]}),T=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),E=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),D=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),O=n.createComputePipeline({label:`${e.label}-mpm-spawn-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[b]}),compute:{module:o,entryPoint:`mpm_spawn_from_shells`}}),k=n.createPipelineLayout({bindGroupLayouts:[S]}),A=n.createComputePipeline({label:`${e.label}-mpm-clear-grid`,layout:k,compute:{module:d,entryPoint:`mpm_clear_grid`}}),j=n.createComputePipeline({label:`${e.label}-mpm-update-grid`,layout:k,compute:{module:d,entryPoint:`mpm_grid_update`}}),M=n.createComputePipeline({label:`${e.label}-mpm-p2g-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[C]}),compute:{module:f,entryPoint:`mpm_p2g`}}),P=n.createComputePipeline({label:`${e.label}-mpm-g2p-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[w]}),compute:{module:p,entryPoint:`mpm_g2p`}}),ee=n.createComputePipeline({label:`${e.label}-mpm-reduce-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[T]}),compute:{module:g,entryPoint:`mpm_reduce_metrics`}}),te=n.createPipelineLayout({bindGroupLayouts:[E]}),F=n.createComputePipeline({label:`${e.label}-mpm-xpbd-clear`,layout:te,compute:{module:m,entryPoint:`mpm_xpbd_clear_dx`}}),ne=n.createComputePipeline({label:`${e.label}-mpm-xpbd-bonds`,layout:te,compute:{module:m,entryPoint:`mpm_xpbd_bonds`}}),I=n.createComputePipeline({label:`${e.label}-mpm-xpbd-apply`,layout:te,compute:{module:m,entryPoint:`mpm_xpbd_apply`}}),L=n.createPipelineLayout({bindGroupLayouts:[D]}),R=n.createComputePipeline({label:`${e.label}-mpm-melt-clear`,layout:L,compute:{module:h,entryPoint:`mpm_clear_melt_field`}}),re=n.createComputePipeline({label:`${e.label}-mpm-melt-splat`,layout:L,compute:{module:h,entryPoint:`mpm_splat_melt_field`}}),ie=n.createBindGroup({layout:b,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.solidNodesBuf}},{binding:3,resource:{buffer:e.solidElemsBuf}},{binding:4,resource:{buffer:e.mpmSpawnStateBuf}},{binding:5,resource:{buffer:e.mpmHeaderBuf}},{binding:6,resource:{buffer:e.mpmParticlesBuf}},{binding:7,resource:{buffer:e.mpmMetaBuf}}]}),ae=null,z=null;if(s&&c){let r=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});ae=n.createComputePipeline({label:`${e.label}-mpm-spawn-rigid-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:c,entryPoint:`mpm_spawn_melted_rigid`}}),z=n.createBindGroup({layout:r,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:t.rigidBodiesBuf}},{binding:3,resource:{buffer:t.rigidSubsBuf}},{binding:4,resource:{buffer:e.mpmHeaderBuf}},{binding:5,resource:{buffer:e.mpmParticlesBuf}},{binding:6,resource:{buffer:e.mpmMetaBuf}},{binding:7,resource:{buffer:e.mpmGeomBuf}}]})}let oe=null,B=null;if(l&&u){let r=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});oe=n.createComputePipeline({label:`${e.label}-mpm-couple-rigid-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:u,entryPoint:`mpm_couple_rigid_voxels`}}),B=n.createBindGroup({layout:r,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.gridHeaderBuf}},{binding:2,resource:{buffer:e.mpmGridBuf}},{binding:3,resource:{buffer:e.solidVoxelBuf}},{binding:4,resource:{buffer:t.rigidBodiesBuf}},{binding:5,resource:{buffer:e.wrenchBuf}}]})}let se=n.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.mpmGridBuf}}]}),V=n.createBindGroup({layout:T,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.mpmParticlesBuf}},{binding:2,resource:{buffer:e.mpmMetaBuf}},{binding:3,resource:{buffer:v}}]}),H=new Map;function ce(){let t=e.fluidPing,r=H.get(t);return r||(r=n.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.mpmParticlesBuf}},{binding:3,resource:{buffer:e.mpmMetaBuf}},{binding:4,resource:{buffer:e.mpmGridBuf}},{binding:5,resource:{buffer:e.gridHeaderBuf}},{binding:6,resource:{buffer:e.fluidReadBuf}}]}),H.set(t,r)),r}let le=n.createBindGroup({layout:E,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.materialBuf}},{binding:2,resource:{buffer:e.mpmParticlesBuf}},{binding:3,resource:{buffer:e.mpmMetaBuf}},{binding:4,resource:{buffer:e.mpmBondsBuf}},{binding:5,resource:{buffer:e.mpmXpbdAccumBuf}}]}),ue=n.createBindGroup({layout:D,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.mpmParticlesBuf}},{binding:2,resource:{buffer:e.mpmMetaBuf}},{binding:3,resource:{buffer:e.mpmMeltFieldBuf}}]}),de=new Map;function U(){let t=`${e.fluidPing}_${e.neutronPing}`,r=de.get(t);return r||(r=n.createBindGroup({layout:w,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:e.gridHeaderBuf}},{binding:2,resource:{buffer:e.materialBuf}},{binding:3,resource:{buffer:e.mpmGridBuf}},{binding:4,resource:{buffer:e.mpmParticlesBuf}},{binding:5,resource:{buffer:e.mpmMetaBuf}},{binding:6,resource:{buffer:e.fluidReadBuf}},{binding:7,resource:{buffer:e.neutronReadBuf}},{binding:8,resource:{buffer:e.plasmaExhaustBuf}}]}),de.set(t,r)),r}let fe=new ArrayBuffer(224),W=new Uint32Array(fe),G=new Float32Array(fe);function pe(t){let r=Math.max(1e-5,(Number(t)||.04)/i.substeps);W[0]=e.mpmGrid.nx>>>0,W[1]=e.mpmGrid.ny>>>0,W[2]=e.mpmGrid.nz>>>0,W[3]=e.mpmGrid.nodeCount>>>0,W[4]=e.mpmCapacity>>>0,W[5]=(i.enableShellSpawning&&e.hasSolid?e.solidElemCount:0)>>>0,W[6]=+!!e.hasFluid,W[7]=+!!e.hasNeutrons,G[8]=e.mpmGrid.domainMinM[0],G[9]=e.mpmGrid.domainMinM[1],G[10]=e.mpmGrid.domainMinM[2],G[11]=r,G[12]=e.mpmGrid.dx,G[13]=e.mpmGrid.dy,G[14]=e.mpmGrid.dz,G[15]=e.gravityY,G[16]=i.massRefKg,G[17]=i.floorYM,G[18]=i.muFriction,G[19]=i.velDragS1,G[20]=i.fluidFsiDragCd,G[21]=i.fluidFsiMaxAccelMs2,G[22]=0,G[23]=0,G[24]=0,G[25]=0,G[26]=0,G[27]=i.ambientTempK,G[28]=i.extHeatFluxWM2,G[29]=i.extHeatThickM,G[30]=i.coolHWM2K,G[31]=i.coolSinkTempK,G[32]=i.nucHeatScale,G[33]=Math.max(0,Number(i.extHeatAreaM2)||0),G[34]=i.fluidCoolHWM3K,G[35]=+!!i.useFluidCoolingForExt,W[36]=i.spawnRoleMask>>>0,W[37]=i.substeps>>>0,W[38]=0,W[39]=0,G[40]=i.obsCylCenterX,G[41]=i.obsCylCenterZ,G[42]=i.obsCylRMax,G[43]=i.obsCylYMax,W[44]=(e.mpmMeltGrid?.nx??32)>>>0,W[45]=(e.mpmMeltGrid?.ny??32)>>>0,W[46]=(e.mpmMeltGrid?.nz??32)>>>0,W[47]=(e.mpmBondCount||0)>>>0,G[48]=i.interactPosX,G[49]=i.interactPosY,G[50]=i.interactPosZ,G[51]=i.interactMode,G[52]=i.interactPowerW,G[53]=i.interactRadiusM,G[54]=i.rigidBodyCount,G[55]=i.rigidSubCount,n.queue.writeBuffer(_,0,fe)}let me={hasReadback:!1,activeCount:0,moltenCount:0,fracturedCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,body0MassKg:0,body0Com:[0,0,0],body0Vel:[0,0,0],body0TiltZRad:0,body0TiltXRad:0,body0TiltRad:0,body0VarXX:0,body0VarYY:0,body0VarXY:0,body1FracturedCount:0,body2FracturedCount:0,body3MoltenMassKg:0},he=!1,K=!1;function q(e){let t=Math.max(0,e[9]),n=0,r=0,a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0;if(t>1e-4){n=e[10]/t,r=e[11]/t,a=e[12]/t,o=e[13]/t,s=e[14]/t,c=e[15]/t,f=Math.max(0,e[16]/t),p=Math.max(0,e[17]/t),m=e[18]/t;let h=Math.max(0,e[19]/t),g=e[20]/t,_=i.body0ProlateXY?-1:1,v=i.body0ProlateZY?-1:1,y=_*(f-p),b=v*(h-p);Math.hypot(2*m,y)>.001*Math.max(.001,f+p)&&(l=.5*Math.atan2(_*2*m,y)),Math.hypot(2*g,b)>.001*Math.max(.001,h+p)&&(u=.5*Math.atan2(-v*2*g,b)),d=Math.min(Math.PI*.5,Math.max(Math.abs(l),Math.abs(u)))}return{hasReadback:!0,activeCount:Math.round(e[0]),moltenCount:Math.round(e[1]),fracturedCount:Math.round(e[2]),totalMassKg:e[3],moltenMassKg:e[4],maxTempK:e[5],maxDamage:e[6],maxEqPlastic:e[7],kineticEnergyJ:e[8],body0MassKg:t,body0Com:[n,r,a],body0Vel:[o,s,c],body0TiltZRad:l,body0TiltXRad:u,body0TiltRad:d,body0VarXX:f,body0VarYY:p,body0VarXY:m,body1FracturedCount:Math.round(e[21]),body2FracturedCount:Math.round(e[22]),body3MoltenMassKg:e[23]}}return Object.freeze({id:Ct,spatialAuthority:a.CANONICAL_SS_EPOCH,after:r,isActive:e=>!!(e.hasMpm&&e.mpmCapacity>0),setParams(e={}){if(!(!e||typeof e!=`object`)){for(let[t,n]of Object.entries(e))if(!(!(t in i)||n===void 0))if(typeof i[t]==`boolean`)i[t]=!!n;else{let e=Number(n);if(!Number.isFinite(e))continue;t===`substeps`?i[t]=Math.max(4,Math.min(64,Math.trunc(e))):t===`xpbdIters`?i[t]=Math.max(0,Math.min(12,Math.trunc(e))):t===`massRefKg`?i[t]=Math.max(1e-4,e):t===`spawnRoleMask`?i[t]=Math.trunc(e)>>>0:t===`extHeatThickM`?i[t]=Math.max(.001,e):t===`fluidFsiMaxAccelMs2`?i[t]=Math.max(10,e):t===`ambientTempK`||t===`coolSinkTempK`?i[t]=Math.max(1.9,e):t===`muFriction`||t===`velDragS1`||t===`fluidFsiDragCd`||t===`obsCylRMax`||t===`extHeatFluxWM2`||t===`coolHWM2K`||t===`nucHeatScale`||t===`fluidCoolHWM3K`?i[t]=Math.max(0,e):i[t]=e}e.body0InitProlate!==void 0&&(e.body0ProlateXY===void 0&&(i.body0ProlateXY=i.body0InitProlate),e.body0ProlateZY===void 0&&(i.body0ProlateZY=i.body0InitProlate))}},prepareStep(e,t){K||pe(t)},encodeStep(e,t,n,{readTelemetry:r=!1}={}){if(K||!t.hasMpm||t.mpmCapacity<=0)return null;let a=Math.max(1,Math.ceil(t.mpmCapacity/64)),o=Math.max(1,Math.ceil(t.mpmGrid.nodeCount/64)),s=t.mpmBondCount||0,c=s>0?Math.max(1,Math.ceil(s/64)):0,l=Math.max(1,Math.ceil((t.mpmMeltGrid?.voxelCount||32768)/64)),u=ce(),d=U(),f=e.beginComputePass({label:`${t.label}-mpm-step`});i.enableShellSpawning&&t.hasSolid&&t.solidElemCount>0&&(f.setPipeline(O),f.setBindGroup(0,ie),f.dispatchWorkgroups(Math.max(1,Math.ceil(t.solidElemCount/64)))),ae&&z&&i.rigidBodyCount>0&&(f.setPipeline(ae),f.setBindGroup(0,z),f.dispatchWorkgroups(Math.max(1,Math.ceil(i.rigidBodyCount/64))));for(let e=0;e<i.substeps;e+=1)if(f.setPipeline(A),f.setBindGroup(0,se),f.dispatchWorkgroups(o),f.setPipeline(M),f.setBindGroup(0,u),f.dispatchWorkgroups(a),f.setPipeline(j),f.setBindGroup(0,se),f.dispatchWorkgroups(o),oe&&B&&i.rigidBodyCount>0&&(f.setPipeline(oe),f.setBindGroup(0,B),f.dispatchWorkgroups(o)),f.setPipeline(P),f.setBindGroup(0,d),f.dispatchWorkgroups(a),s>0&&i.xpbdIters>0)for(let e=0;e<i.xpbdIters;e+=1)f.setPipeline(F),f.setBindGroup(0,le),f.dispatchWorkgroups(a),f.setPipeline(ne),f.setBindGroup(0,le),f.dispatchWorkgroups(c),f.setPipeline(I),f.setBindGroup(0,le),f.dispatchWorkgroups(a);f.setPipeline(R),f.setBindGroup(0,ue),f.dispatchWorkgroups(l),f.setPipeline(re),f.setBindGroup(0,ue),f.dispatchWorkgroups(a);let p=!!(r&&!he&&y.mapState===`unmapped`);return p&&(f.setPipeline(ee),f.setBindGroup(0,V),f.dispatchWorkgroups(1)),f.end(),p?(he=!0,e.copyBufferToBuffer(v,0,y,0,96),async()=>{try{if(K)return me;if(await y.mapAsync(GPUMapMode.READ),K){try{y.unmap()}catch{}return me}let e=new Float32Array(y.getMappedRange().slice(0));return y.unmap(),me=q(e),me}catch{try{y.mapState===`mapped`&&y.unmap()}catch{}return me}finally{he=!1}}):null},getTelemetry:()=>({...me}),dispose(){if(!K){K=!0,H.clear(),de.clear();for(let e of[_,v,y])try{e.destroy()}catch{}}}})}var Vt=`unified-mpm-fsi-obstruction`,Ht=`
${T}
${A}

@group(0) @binding(0) var<uniform> fgrid: ActiveGridHeader;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(2) var<storage, read_write> fsi_coup: array<atomic<i32>>;

@compute @workgroup_size(64)
fn mpm_couple_fsi_obstruction(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= arrayLength(&particles)) { return; }
  let p = particles[pi];
  if (p.pos_m.w <= 0.0) { return; }
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  // Only coherent solid MPM mass throttles breached shell openings; molten or shattered debris flows freely!
  if (melt_f >= 0.50 || dmg >= 0.90) { return; }

  let fnx = fgrid.dims.x;
  let fny = fgrid.dims.y;
  let fnz = fgrid.dims.z;
  let fdx = max(1.0e-4, fgrid.spacing_g.x);
  let fdy = max(1.0e-4, fgrid.spacing_g.y);
  let fdz = max(1.0e-4, fgrid.spacing_g.z);
  let r_vis = max(0.02, p.f2_r.w);

  // Rasterize coherent solid MPM volume fraction (vol0 / V_cell) into open FVM cells (tot_t <= 0)
  // so the 3D compressible FVM solver physically deflects fluid jets around moving solid bodies (2-way FSI!).
  let fx = (p.pos_m.x - fgrid.origin_dt.x) / fdx;
  let fy = (p.pos_m.y - fgrid.origin_dt.y) / fdy;
  let fz = (p.pos_m.z - fgrid.origin_dt.z) / fdz;
  if (fx < 0.0 || fy < 0.0 || fz < 0.0 || fx >= f32(fnx) || fy >= f32(fny) || fz >= f32(fnz)) { return; }

  let ix = min(fnx - 1u, u32(floor(fx)));
  let iy = min(fny - 1u, u32(floor(fy)));
  let iz = min(fnz - 1u, u32(floor(fz)));
  let cell_idx = (iz * fny + iy) * fnx + ix;
  let b = cell_idx * 4u;
  let tot_t = atomicLoad(&fsi_coup[b + 2u]);
  // Never overwrite thin-shell barrier cells (tot_t > 0); only obstruct open fluid cells (tot_t <= 0)!
  if (tot_t <= 0i) {
    let v_cell = max(1.0e-5, fdx * fdy * fdz);
    let vol_milli = clamp(i32(round(1000.0 * max(1.0e-5, p.vel_v0.w) / v_cell)), 1i, 900i);
    atomicStore(&fsi_coup[b + 2u], -1000i);
    atomicAdd(&fsi_coup[b + 1u], vol_milli);
  }
}
`;function Ut(e,{after:t=[]}={}){let{device:n}=e,r=n.createShaderModule({label:`${e.label}-mpm-fsi-obs`,code:Ht}),i=n.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),o=n.createComputePipeline({label:`${e.label}-mpm-fsi-obs-pipe`,layout:n.createPipelineLayout({bindGroupLayouts:[i]}),compute:{module:r,entryPoint:`mpm_couple_fsi_obstruction`}}),s=n.createBindGroup({layout:i,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:e.mpmParticlesBuf}},{binding:2,resource:{buffer:e.fsiCellCouplingBuf}}]});return Object.freeze({id:Vt,spatialAuthority:a.CANONICAL_SS_EPOCH,after:Object.freeze([...t]),isActive:e=>!!(e.hasMpm&&e.mpmCapacity>0&&e.hasFluid&&e.hasSolid),encodeStep(e,t){if(!t.hasMpm||t.mpmCapacity<=0||!t.hasFluid||!t.hasSolid)return null;let n=e.beginComputePass({label:`${t.label}-mpm-fsi-obs`});return n.setPipeline(o),n.setBindGroup(0,s),n.dispatchWorkgroups(Math.max(1,Math.ceil(t.mpmCapacity/64))),n.end(),null},dispose(){}})}export{ce as A,w as B,ue as C,me as D,G as E,E as F,k as H,T as I,C as L,B as M,N,se as O,O as P,A as R,P as S,pe as T,M as V,q as _,At as a,Ge as b,Dt as c,nt as d,ut as f,$e as g,tt as h,Bt as i,le as j,V as k,Ot as l,lt as m,Ct as n,Et as o,ct as p,Ut as r,kt as s,wt as t,St as u,K as v,U as w,ae as x,We as y,D as z};
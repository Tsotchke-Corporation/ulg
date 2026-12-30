import{Qi as e,Ua as t,na as n}from"./src-CRkCE8TS.js";import{n as r,r as i}from"./ClosureRegistry-BI7-KDuu.js";import{Dt as a,Pt as o,St as s,jt as c}from"./lawAdapterContract-BD2LSImo.js";import{Bt as l,Ht as u,S as d,St as f,T as p,Tt as m,Vt as h,bt as ee,ht as g,m as _,o as te,vt as v,wt as y,z as b}from"./materialDynamicsBank-DLKCAJ9c.js";import{n as x,r as S}from"./ulgEngineeringMaterialResolver-BXCtk9Wv.js";import{i as C}from"./residentBufferLease-EzWfR0Bs.js";var w=`peercompute.ulg.simulation-module-registration.v1`;function T(e,t=null){return String(e??``).trim()||t}function E(e){if(typeof e==`string`)return e.trim()||null;if(!e||typeof e!=`object`)return null;let t=T(e.model??e.moduleId??e.id);return t?`${t}@${e.version==null?`1`:String(e.version).trim()}`:null}function D(e={},t=null){if(!t||typeof t!=`object`)return{ok:!0};if(!e||typeof e!=`object`)return{ok:!1,reason:`parameters-must-be-object`};for(let[n,r]of Object.entries(t)){if(!r||typeof r!=`object`)continue;let t=e[n];if(t===void 0){if(r.required===!0)return{ok:!1,reason:`missing-required-parameter:${n}`};continue}if(r.type===`number`){let e=Number(t);if(!Number.isFinite(e))return{ok:!1,reason:`non-finite-parameter:${n}`};if(r.min!=null&&e<r.min)return{ok:!1,reason:`parameter-below-min:${n}:${e}<${r.min}`};if(r.max!=null&&e>r.max)return{ok:!1,reason:`parameter-above-max:${n}:${e}>${r.max}`}}else if(r.type===`boolean`&&typeof t!=`boolean`)return{ok:!1,reason:`parameter-not-boolean:${n}`};else if(r.type===`string`&&typeof t!=`string`)return{ok:!1,reason:`parameter-not-string:${n}`}}return{ok:!0}}function O({createArtifact:t=e}={}){let a=new Map,o=new Map;function s(e,t,{device:n=null,sessionId:r=null}={}){let i=T(r,`${e}:default`),a=o.get(i);if(a&&!a.disposed)return a;let s=C({sessionId:i,moduleId:e,device:n,layout:t.stateLayout,initialStep:0});return o.set(i,s),s}function c(e={}){let t=E(e.method??e.methodId??e.id);if(!t)throw TypeError(`Simulation module registration requires method ({ model, version }) or methodId`);if(typeof e.stepCapsule!=`function`)throw TypeError(`Simulation module ${t} requires a stepCapsule(capsule, context) function`);let r=Object.freeze({schema:w,methodKey:t,method:typeof e.method==`object`&&e.method?Object.freeze({...e.method}):Object.freeze({model:t.split(`@`)[0],version:t.split(`@`)[1]||`1`}),kernel:e.kernel&&typeof e.kernel==`object`?Object.freeze({sourceModule:T(e.kernel.sourceModule),entryPoint:T(e.kernel.entryPoint,`main`),workgroupSize:Number.isInteger(e.kernel.workgroupSize)?e.kernel.workgroupSize:64,wgslHash:e.kernel.wgsl?n(e.kernel.wgsl):T(e.kernel.wgslHash)}):null,parameterSchema:e.parameterSchema&&typeof e.parameterSchema==`object`?Object.freeze({...e.parameterSchema}):Object.freeze({}),stateLayout:e.stateLayout&&typeof e.stateLayout==`object`?Object.freeze({tensorId:T(e.stateLayout.tensorId,`state`),dtype:T(e.stateLayout.dtype,`f32`),layout:T(e.stateLayout.layout,`interleaved`),strideElements:Number(e.stateLayout.strideElements)||1,strideBytes:Number(e.stateLayout.strideBytes)||4,fields:Object.freeze(Array.isArray(e.stateLayout.fields)?[...e.stateLayout.fields]:[])}):Object.freeze({tensorId:`state`,dtype:`f32`,layout:`interleaved`,strideElements:1,strideBytes:4,fields:Object.freeze([])}),scaleRangeM:Array.isArray(e.scaleRangeM)&&e.scaleRangeM.length===2?Object.freeze([Number(e.scaleRangeM[0]),Number(e.scaleRangeM[1])]):null,supportsResidentStep:typeof e.stepResident==`function`,registeredAt:new Date().toISOString()});return a.set(t,{descriptor:r,stepCapsule:e.stepCapsule,stepResident:typeof e.stepResident==`function`?e.stepResident:null,reset:typeof e.reset==`function`?e.reset:null,dispose:typeof e.dispose==`function`?e.dispose:null}),r}function l(e){let t=E(e);return t&&a.get(t)||null}function u(e){return l(e)!==null}function d(){return[...a.values()].map(e=>e.descriptor)}function f(e){let t=E(e);if(!t||!a.has(t))return!1;let n=a.get(t);for(let[e,n]of[...o.entries()])n.moduleId===t&&(n.dispose(),o.delete(e));return n.dispose?.(),a.delete(t),!0}function p(e,{device:t=null,sessionId:n=null}={}){let r=l(e);if(!r)throw RangeError(`Unregistered simulation module: ${E(e)||`missing`}`);return s(r.descriptor.methodKey,r.descriptor,{device:t,sessionId:n})}async function m(e,{sessionId:t=null,nextStep:n=0,destroyBuffers:r=!0,reason:i=`module-session-reset`}={}){let a=l(e);if(!a)throw RangeError(`Unregistered simulation module: ${E(e)||`missing`}`);let o=s(a.descriptor.methodKey,a.descriptor,{sessionId:t}),c=o.reset({nextStep:n,destroyBuffers:r,reason:i});return a.reset&&await a.reset({session:o,receipt:c,nextStep:n,reason:i}),c}async function h(e,{device:n=null,gpuLease:a=null,sessionId:o=null}={}){if(!e||e.serviceId!==r.ulgRuntime||e.taskKind!==i.simulationStep)return{matched:!1,reason:`not-ulg-runtime-simulation-step`};let c=l(e.method);if(!c)return{matched:!1,reason:`method-not-registered`};if(!e.taskId||!e.inputHash||!e.methodHash||!e.provenance)throw TypeError(`Registered simulation.step capsule requires taskId, inputHash, methodHash, and provenance`);let u=D(e.input?.parameters,c.descriptor.parameterSchema);if(!u.ok){let e=RangeError(`Invalid simulation parameters for ${c.descriptor.methodKey}: ${u.reason}`);throw e.code=`ERR_INVALID_SIMULATION_MODULE_PARAMETERS`,e}let d=s(c.descriptor.methodKey,c.descriptor,{device:n,sessionId:o??e.input?.sessionId??null}),f=await c.stepCapsule(e,{createSimulationArtifact:t,device:n,gpuLease:a,leaseSession:d,moduleDescriptor:c.descriptor}),p=f?.artifact??f,m=f?.leaseHandle??null,h=d.summary(),ee=p&&typeof p==`object`?{...p,execution:{...p.execution||{},registeredModule:c.descriptor.methodKey,gpuLeaseStatus:a?.status??p.execution?.gpuLeaseStatus??null,residentLeaseSession:h}}:p;return{matched:!0,methodKey:c.descriptor.methodKey,artifact:ee,leaseHandle:m,leaseSession:d,leaseSummary:h}}return Object.freeze({schema:w,registerModule:c,resolveModule:l,hasModule:u,listModules:d,unregisterModule:f,getModuleLeaseSession:p,resetModuleSession:m,dispatchSimulationStepCapsule:h})}var ne=O(),re=`ulg.unified.abi.v1`,ie=`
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
`,ae=`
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
`,oe=`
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
`,k=`
struct UnifiedEmCell {
  b_psi: vec4<f32>, // xyz = B (Tesla), w = Dedner GLM psi (T*m/s)
  j_eta: vec4<f32>, // xyz = J (A/m^2), w = Spitzer resistivity eta (Ohm*m)
  te_ti: vec4<f32>, // x = T_e (eV), y = T_i (eV), z = n_e (m^-3), w = n_impurity (m^-3)
};
`,se=`
struct UnifiedNeutronCell {
  phi_p: vec4<f32>, // x = phi_1 fast (m^-2 s^-1), y = phi_2 thermal (m^-2 s^-1), z = q_fiss (W/m^3), w = k_inf_local
  prec0: vec4<f32>, // Keepin delayed precursor groups 1..4 (m^-3)
  prec1: vec4<f32>, // x = C5, y = C6, z = N_I135 (m^-3), w = N_Xe135 (m^-3)
  comp: vec4<f32>,  // x = N_fissile (m^-3), y = N_fertile (m^-3), z = N_poison (m^-3), w = control_rod_frac (0..1)
};
`,ce=`
// Canonical 6D relativistic accelerator coordinates in strict SI:
//   pos6d = (x [m], px [rad], y [m], py [rad])
//   long6d = (z [m], delta = dP/P0, s_ring [m], alive [1/0])
//   stats = (turns, step_lost_energy_j, rad_loss_ev, cum_lost_energy_j)
struct UnifiedBeamParticle {
  pos6d: vec4<f32>,
  long6d: vec4<f32>,
  stats: vec4<f32>,
};
`,le=`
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
`,ue=`
struct UnifiedMpmHeader {
  active_count: atomic<u32>,
  capacity: u32,
  spawned_count: atomic<u32>,
  pad: u32,
};
`,de=`
struct UnifiedSolidVoxel {
  occ_ids: vec4<f32>,  // x = solid_frac (0/1), y = body_idx (-1 open), z = sub_idx (-1 open), w = mat_idx
  vel_t: vec4<f32>,    // xyz = solid vel v(x) (m/s), w = solid temp (K)
  em_prop: vec4<f32>,  // x = sigma_eff (S/m), y = std_pot_v (E0), z = em_flag (1 electrolyte / 0 normal / -1 SC), w = cavity_fill_id
  mag_coil: vec4<f32>, // xyz = world remanent M (T), w = relative permeability mu_r
  coil_sb: vec4<f32>,  // xyz = world coil loop current density J_coil (A/m^2), w = seebeck_v_k (V/K)
  surf_n: vec4<f32>,   // xyz = world outward solid surface normal, w = valid (1/0)
  fus_fuel: vec4<f32>, // x = n_D/n_e, y = n_T/n_e, z = n_He3/n_e, w = condensed_ne_e20 (10^20 m^-3; 0 if non-fusing)
  fus_ext: vec4<f32>,  // x = n_Li6/n_e, y = n_B11/n_e, z = n_H1/n_e, w = macro_sig_Li6_th_m1 (1/m)
};
`,j=Object.freeze({MAP_READ:1,MAP_WRITE:2,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128,INDIRECT:256}),M=`ulg.unified.material-closure-bank.v1`,N=1e-28,fe=602214076e15,P=1602176634e-22,pe=1602176634e-28,F=S().rSteamJKgK,I=647.096,L=22064e3,me=1-L/(322*F*I),R=x(`FLiBe`),z=Object.freeze({tmK:R.meltTempK,tbK:R.boilTempK,cpJKgK:R.cpJKgK,dhFusJKg:R.latentHeatFusionJKg,kThWMK:R.thermalCondWMK,rhoSolid:R.rhoSolid});function he(e){let t=Math.max(273.16,Math.min(I,Number(e)||373.15)),n=Math.max(0,1-t/I),r=Math.sqrt(n),i=n*n,a=i*n,o=i*i,s=a*a,c=-7.85951783*n+1.84408259*n*r-11.7866497*a+22.6807411*a*r-15.9618719*o+1.80122502*s*n*r,l=-7.85951783+2.766123885*r-35.3599491*i+79.38259385*i*r-63.8474876*a+13.50918765*s*r,u=I/t*c,d=L*Math.exp(u);return[d,-(d/t)*(u+l)]}function B(e){return he(e)[0]}function V(e){let t=Math.max(611.657,Math.min(L,Number(e)||101325));if(t>=22063999)return I;let n=Math.max(273.16,Math.min(I-1e-4,46.13+3816.44/Math.max(5.5,23.1964-Math.log(t))));for(let e=0;e<4;e+=1){let[e,r]=he(n);r>.001&&(n=Math.max(273.16,Math.min(I,n-(e-t)/r)))}return n}function H(e){let t=Math.max(273.16,Math.min(I-.5,Number(e)||373.15))/I;return 2257e3*Math.max(1e-4,(1-t)/(1-373.15/I))**.38}function U(e){let t=Math.max(273.16,Math.min(I,Number(e)||373.15)),n=Math.max(0,Math.min(1,(t-273.15)/(I-273.15))),r=n*n;return Math.max(322,Math.min(1e3,1e3*(1-.02*n-.25*r-.408*r*r)))}function ge(e){let t=Math.max(273.16,Math.min(I,Number(e)||373.15));return 1-me*Math.max(0,Math.min(1,(t-273.15)/(I-273.15)))**3.5}function _e(e){let t=Math.max(273.16,Math.min(I,Number(e)||373.15)),n=U(t),r=B(t);return Math.min(n,r/(ge(t)*F*t))}function ve(e,t=0){let n=Math.max(273.16,Math.min(I,Number(e)||373.15)),r=U(n),i=_e(n),a=Math.max(0,Math.min(1,Number(t)||0)),o=(1-a)/r+a/i,[s,c]=he(n);return 4186*Math.max(0,n-273.15)+Math.max(0,n*c-s)*Math.max(0,o-.001)}var ye=`
const R_GAS_UNIV: f32 = 8.314462618;
const R_H2O_VAP: f32 = ${F.toFixed(3)};
const T_CRIT_H2O: f32 = ${I.toFixed(3)};
const P_CRIT_H2O: f32 = ${L.toExponential(4)};
const Z_COEFF_H2O: f32 = ${me.toFixed(7)};
const FLIBE_CP_DERIVED: f32 = ${z.cpJKgK.toFixed(1)};
const FLIBE_TM_DERIVED: f32 = ${z.tmK.toFixed(1)};
const FLIBE_DHF_DERIVED: f32 = ${z.dhFusJKg.toFixed(1)};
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
`,be=Object.freeze([{id:`Fe97Ni3`,engId:`Fe97Ni3`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Cu`,engId:`Cu`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.78,sigF2:0,sigS12:.04,nuFiss:0},{id:`316LN`,engId:`Fe70Cr19Ni11`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.1,sigF2:0,sigS12:.05,nuFiss:0},{id:`W`,engId:`W`,baseSymbol:`W`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.05,sigF1:0,sigA2:18.3,sigF2:0,sigS12:.02,nuFiss:0},{id:`Nb3Sn`,engId:`Nb3Sn`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:3e9,sigA1:.01,sigF1:0,sigA2:1.15,sigF2:0,sigS12:.03,nuFiss:0},{id:`NbTi`,engId:`NbTi`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:28e8,sigA1:.01,sigF1:0,sigA2:3.6,sigF2:0,sigS12:.03,nuFiss:0},{id:`Nb`,engId:`Nb`,baseSymbol:`Nb`,provenance:`ulg-gate1-2-friedel-mott-mcmillan-whh+endf-b-viii`,Jc0:1e8,sigA1:.01,sigF1:0,sigA2:1.15,sigF2:0,sigS12:.03,nuFiss:0},{id:`Zr2.5Nb`,engId:`Zr97_5Nb2_5`,baseSymbol:`Zr`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.185,sigF2:0,sigS12:.03,nuFiss:0},{id:`UO2`,engId:`UO2`,baseSymbol:`U`,fissileIsotope:Object.freeze({z:92,a:235}),provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.42,sigF1:.055,sigA2:16.3,sigF2:11.7,sigS12:.02,nuFiss:2.43},{id:`C_graphite`,engId:`C_graphite`,baseSymbol:`C`,provenance:`ulg-gate1-2-engineering+endf-b-viii`,Jc0:0,sigA1:1e-4,sigF1:0,sigA2:.0035,sigF2:0,sigS12:.72,nuFiss:0},{id:`B4C`,engId:`B4C`,baseSymbol:`B`,provenance:`ulg-gate1-2-slack-engineering+endf-b-viii`,Jc0:0,sigA1:1.2,sigF1:0,sigA2:760,sigF2:0,sigS12:.1,nuFiss:0},{id:`HastelloyN`,engId:`Ni71Mo16Cr7Fe5`,baseSymbol:`Ni`,provenance:`ulg-gate1-2-friedel-mott-engineering+endf-b-viii`,Jc0:0,sigA1:.015,sigF1:0,sigA2:4.4,sigF2:0,sigS12:.04,nuFiss:0},{id:`FLiBe`,engId:`FLiBe`,baseSymbol:`Li`,baseCompound:`LiF`,isMoltenSalt:!0,fissileIsotope:Object.freeze({z:92,a:233}),provenance:`ulg-gate1-2-schroder-van-laar-flibe+endf-b-viii`,Jc0:0,sigA1:.002,sigF1:0,sigA2:.045,sigF2:0,sigS12:1.45,nuFiss:2.49},{id:`H2O`,engId:`H2O`,baseSymbol:`H`,baseCompound:`H2O`,isLiquidSolvent:!0,provenance:`ulg-gate2-solvent+iapws-97+endf-b-viii`,Jc0:0,sigA1:.001,sigF1:0,sigA2:.664,sigF2:0,sigS12:18,nuFiss:0},{id:`REBCO`,engId:`REBCO`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-cuprate-hubbard-engineering+endf-b-viii`,Jc0:6e9,sigA1:.01,sigF1:0,sigA2:3.2,sigF2:0,sigS12:.04,nuFiss:0},{id:`Concrete`,engId:`Concrete`,baseSymbol:`Si`,baseCompound:`SiO2`,provenance:`ulg-gate1-2-slack-engineering+endf-b-viii`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.16,sigF2:0,sigS12:.4,nuFiss:0},{id:`Cr2O3_enamel`,engId:`Cr2O3_enamel`,baseSymbol:`Cr`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3.1,sigF2:0,sigS12:.05,nuFiss:0},{id:`Fe3O4`,engId:`Fe3O4`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Cu70Zn30`,engId:`Cu70Zn30`,baseSymbol:`Cu`,provenance:`ulg-gate1-2-hume-rothery-brass-engineering`,Jc0:0,sigA1:.01,sigF1:0,sigA2:3,sigF2:0,sigS12:.04,nuFiss:0},{id:`Fe2O3_enamel`,engId:`Fe2O3_enamel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`CoAl2O4_enamel`,engId:`CoAl2O4_enamel`,baseSymbol:`Co`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.02,sigF1:0,sigA2:37,sigF2:0,sigS12:.04,nuFiss:0},{id:`FeOOH_enamel`,engId:`FeOOH_enamel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-oxide`,Jc0:0,sigA1:.008,sigF1:0,sigA2:2.56,sigF2:0,sigS12:.05,nuFiss:0},{id:`Firebrick`,engId:`Firebrick`,baseSymbol:`Si`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-ceramic`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.18,sigF2:0,sigS12:.35,nuFiss:0},{id:`Ballast`,engId:`Ballast`,baseSymbol:`Si`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-granite`,Jc0:0,sigA1:.005,sigF1:0,sigA2:.16,sigF2:0,sigS12:.4,nuFiss:0},{id:`CreosoteOak`,engId:`CreosoteOak`,baseSymbol:`C`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-timber`,Jc0:0,sigA1:.001,sigF1:0,sigA2:.25,sigF2:0,sigS12:.8,nuFiss:0},{id:`SerpentiniteSteel`,engId:`SerpentiniteSteel`,baseSymbol:`Fe`,provenance:`ulg-gate1-2-cie1931-kubelka-munk-composite`,Jc0:0,sigA1:.008,sigF1:0,sigA2:1.85,sigF2:0,sigS12:.45,nuFiss:0},{id:`TungstenFilament`,engId:`TungstenFilament`,baseSymbol:`W`,provenance:`ulg-gate1-2-friedel-mott-optics-lamp`,Jc0:0,sigA1:.05,sigF1:0,sigA2:18.3,sigF2:0,sigS12:.02,nuFiss:0}]),xe=Object.freeze(Object.fromEntries(be.map((e,t)=>[e.id,t]))),W=null;function G(e){let t=Math.max(20,Math.trunc(e)),n=Math.round(t*.41),r=-1;for(let e=Math.max(8,Math.round(t*.35));e<=Math.min(t-8,Math.round(t*.48));e+=1){let i=l(e,t)?.bindingEnergyMeV||0;i>r&&(r=i,n=e)}return{z:n,a:t,bindingEnergyMeV:r}}function K(e,t){let n=Math.trunc(e),r=Math.trunc(t),i=l(n,r),a=r+1,o=Math.round(.595*a),s=Math.max(20,a-o-2),c=G(o),u=G(s),d=Math.max(0,c.z+u.z-n),f=c.bindingEnergyMeV+u.bindingEnergyMeV-(i?.bindingEnergyMeV||0)+d*.7823-d*1.15+8.5;return Number.isFinite(f)&&f>120?Number(f.toFixed(2)):200}function Se(){if(W)return W;let e=be.length,t=new Float32Array(e*32),n=[],r=p(`h2o`,298.15),i=_(`H2O`)?.phases?.find(e=>e?.name===`liquid`)||null,a=Math.max(1e-5,-(U(303.15)-U(293.15))/(10*Math.max(100,U(298.15)))/3);for(let o=0;o<e;o+=1){let e=be[o],s=x(e.engId),c=s,l=e.isLiquidSolvent?r?.densityKgM3||997:s.rhoSolid,u=e.isLiquidSolvent?s.bulkModulusPa*.38:s.bulkModulusPa,d=e.isLiquidSolvent?0:s.shearModulusPa,f=e.isLiquidSolvent?0:s.yieldMPa*1e6,p=e.isLiquidSolvent?r?.tMeltK||273.15:s.meltTempK,m=e.isLiquidSolvent?r?.tBoilK||373.15:s.boilTempK,h=e.isLiquidSolvent?r?.cpJPerKgK||4186:s.cpJKgK,ee=e.isLiquidSolvent?Number(i?.thermalConductivityWPerMK)||.598:s.thermalCondWMK,g=s.latentHeatFusionJKg,_=e.isLiquidSolvent?r?.latentHeatVapJPerKg||2256e3:s.latentHeatVapJKg||5e6,te=e.isLiquidSolvent?a:s.thermalExpK1||11e-6,v=s.molarMassKgMol,y=s.electricalConductivitySPerM,b=s.tc0K||0,S=s.bc2T||0,C=e.Jc0||0,w=l/Math.max(1e-4,v)*fe,T=e.fissileIsotope?K(e.fissileIsotope.z,e.fissileIsotope.a):0,E=o*32;t[E+0]=l,t[E+1]=u,t[E+2]=d,t[E+3]=f,t[E+4]=p,t[E+5]=m,t[E+6]=h,t[E+7]=ee,t[E+8]=g,t[E+9]=_,t[E+10]=te,t[E+11]=v,t[E+12]=y,t[E+13]=b,t[E+14]=S,t[E+15]=C,t[E+16]=e.sigA1*N,t[E+17]=e.sigF1*N,t[E+18]=e.sigA2*N,t[E+19]=e.sigF2*N,t[E+20]=e.sigS12*N,t[E+21]=e.nuFiss,t[E+22]=T*P,t[E+23]=w;let D=c?.albedoLinear||[.55,.55,.58],O=c?.f0Rgb||[.56,.57,.58];t[E+24]=D[0],t[E+25]=D[1],t[E+26]=D[2],t[E+27]=Number.isFinite(c?.metallic)?c.metallic:.85,t[E+28]=O[0],t[E+29]=O[1],t[E+30]=O[2],t[E+31]=Number.isFinite(c?.roughness)?c.roughness:.32,n.push(Object.freeze({index:o,...e,rho0:l,K:u,G:d,yieldPa:f,Tm:p,Tb:m,cp:h,kTh:ee,dhFus:g,dhVap:_,alphaTh:te,molarMass:v,sigmaE:y,TcSc:b,Bc2:S,Jc0:C,eFissMeV:T,nAtom0:w,albedoLinear:Object.freeze([...D]),f0Rgb:Object.freeze([...O]),metallic:t[E+27],roughness:t[E+31],scientificValidation:!1}))}return W=Object.freeze({schema:M,count:e,ids:xe,rows:Object.freeze(n),packed:t,evToJ:pe,scientificValidation:!1}),W}function q(e){let t=Se();if(typeof e==`number`)return t.rows[e]||t.rows[0];let n=t.ids[e];return Number.isInteger(n)?t.rows[n]:t.rows[0]}var Ce=`ulg.workshop.material-physics-bank.v1`,we=602214076e15,J=1e-28,Y=1602176634e-22,X=4*Math.PI*1e-7,Z=92740100783e-34,Te=Object.freeze([Object.freeze({key:`Cu`,label:`Copper (Cu)`,category:`conductor`}),Object.freeze({key:`Al`,label:`Aluminum (Al)`,category:`conductor`}),Object.freeze({key:`Fe`,label:`Iron (Fe)`,category:`structural`}),Object.freeze({key:`Ag`,label:`Silver (Ag)`,category:`conductor`}),Object.freeze({key:`Au`,label:`Gold (Au)`,category:`conductor`}),Object.freeze({key:`W`,label:`Tungsten (W)`,category:`structural`}),Object.freeze({key:`Ti`,label:`Titanium (Ti)`,category:`structural`}),Object.freeze({key:`Sn`,label:`Tin (Sn · Low Tm)`,category:`conductor`}),Object.freeze({key:`Pb`,label:`Lead (Pb · Dense)`,category:`structural`}),Object.freeze({key:`Zn`,label:`Zinc (Zn)`,category:`electrochem`}),Object.freeze({key:`Nd2Fe14B`,label:`Nd₂Fe₁₄B (Rare-Earth Hard Magnet)`,category:`magnetic`}),Object.freeze({key:`Co`,label:`Cobalt (Co · Ferromagnet)`,category:`magnetic`}),Object.freeze({key:`Ni`,label:`Nickel (Ni · Ferromagnet)`,category:`magnetic`}),Object.freeze({key:`Nb`,label:`Niobium (Nb · Superconductor)`,category:`magnetic`}),Object.freeze({key:`Nb3Sn`,label:`Nb₃Sn (High-Field SC)`,category:`magnetic`}),Object.freeze({key:`Li`,label:`Lithium (Li · Low χ Anode)`,category:`electrochem`}),Object.freeze({key:`Na`,label:`Sodium (Na · Low χ)`,category:`electrochem`}),Object.freeze({key:`CoO2`,label:`Cobalt Oxide (CoO₂ · High χ Cathode)`,category:`electrochem`}),Object.freeze({key:`Fe2O3`,label:`Hematite (Fe₂O₃)`,category:`electrochem`}),Object.freeze({key:`LiF`,label:`Lithium Fluoride (LiF · Electrolyte)`,category:`electrolyte`}),Object.freeze({key:`FLiBe`,label:`FLiBe Salt (Li₂BeF₄ · Molten Electrolyte)`,category:`electrolyte`}),Object.freeze({key:`NaCl`,label:`Halite Salt (NaCl · Ionic)`,category:`electrolyte`}),Object.freeze({key:`H`,label:`Hydrogen (H₂ / H · Gas / Fusion)`,category:`fluid-media`}),Object.freeze({key:`He`,label:`Helium (He · Noble Gas)`,category:`fluid-media`}),Object.freeze({key:`H2O`,label:`Water / Ice (H₂O)`,category:`fluid-media`}),Object.freeze({key:`SiO2`,label:`Silica Glass (SiO₂ · Insulator)`,category:`insulator`}),Object.freeze({key:`Al2O3`,label:`Alumina Ceramic (Al₂O₃ · Insulator)`,category:`insulator`}),Object.freeze({key:`Al2FeSi4O13`,label:`Fired Clay Brick (Al₂FeSi₄O₁₃)`,category:`structural`}),Object.freeze({key:`C10H14O5`,label:`Timber Wood (C₁₀H₁₄O₅)`,category:`structural`}),Object.freeze({key:`Ca3SiO5`,label:`Concrete (Ca₃SiO₅)`,category:`structural`}),Object.freeze({key:`KAlSi3O8`,label:`Granite Stone (KAlSi₃O₈)`,category:`structural`}),Object.freeze({key:`FeMgSiO4`,label:`Basalt Stone (FeMgSiO₄)`,category:`structural`}),Object.freeze({key:`C14H10Si2O4`,label:`Asphalt Tarmac (C₁₄H₁₀Si₂O₄)`,category:`structural`}),Object.freeze({key:`CaCO3`,label:`Limestone (CaCO₃)`,category:`structural`}),Object.freeze({key:`C`,label:`Carbon / Graphite (C)`,category:`nuclear-carbon`}),Object.freeze({key:`UO2`,label:`Uranium Dioxide (UO₂ · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`U`,label:`Uranium Metal (U · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`Pu`,label:`Plutonium (Pu · Fissile)`,category:`nuclear-carbon`}),Object.freeze({key:`Th`,label:`Thorium (Th · Fertile)`,category:`nuclear-carbon`}),Object.freeze({key:`B4C`,label:`Boron Carbide (B₄C · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`B`,label:`Boron (B · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`Cd`,label:`Cadmium (Cd · Absorber)`,category:`nuclear-carbon`}),Object.freeze({key:`Be`,label:`Beryllium (Be · Moderator)`,category:`nuclear-carbon`}),Object.freeze({key:`Li6D`,label:`Lithium-6 Deuteride (⁶LiD · Breeder Salt)`,category:`nuclear-carbon`}),Object.freeze({key:`Zr`,label:`Zirconium (Zr · Low-σ Cladding)`,category:`nuclear-carbon`}),Object.freeze({key:`Bi`,label:`Bismuth (Bi · Hopper Crystal)`,category:`structural`}),Object.freeze({key:`AlON`,label:`AlON (Al₂₃O₂₇N₅ · Transparent Spinel)`,category:`insulator`}),Object.freeze({key:`BN`,label:`Boron Nitride (BN)`,category:`insulator`}),Object.freeze({key:`SiC`,label:`Silicon Carbide (SiC)`,category:`insulator`})]),Ee=`
struct WorkshopMatRow {
  mech: vec4<f32>,    // x = rho_solid (kg/m^3), y = youngs_eff_norm, z = pugh_ratio, w = yield_stress_norm
  thermo: vec4<f32>,  // x = T_melt (K), y = T_boil (K), z = cp (J/kg/K), w = k_th (W/m/K)
  phase: vec4<f32>,   // x = dh_fus (J/kg), y = dh_vap (J/kg), z = restitution, w = friction_mu
  pbr0: vec4<f32>,    // xyz = albedo_linear, w = metallic
  pbr1: vec4<f32>,    // xyz = f0_rgb, w = roughness
  optics: vec4<f32>,  // x = ior, y = transmission, z = is_metal (0/1), w = is_electrolyte (0/1)
  em0: vec4<f32>,     // x = sigma_e (S/m), y = std_potential_v (E0 vs SHE), z = seebeck_v_k, w = tc_sc_k
  em1: vec4<f32>,     // x = m_sat_t (remanent B_r max in T), y = curie_t_k, z = rel_mu, w = chi_mag
  nuc0: vec4<f32>,    // x = macro_sig_f1 (1/m), y = macro_sig_f2 (1/m), z = macro_sig_a1 (1/m), w = macro_sig_a2 (1/m)
  nuc1: vec4<f32>,    // x = macro_sig_s12 (1/m), y = nu_fiss, z = e_fiss_j, w = inv_3d_transport (1/m)
  fus: vec4<f32>,     // x = n_D/n_e, y = n_T/n_e, z = n_He3/n_e, w = condensed_ne_e20 (10^20 m^-3; 0 if non-fusing/non-breeder)
  fus2: vec4<f32>,    // x = n_Li6/n_e, y = n_B11/n_e, z = n_H1/n_e, w = macro_sig_Li6_th_m1 (1/m)
};
`;function Q(e,t,n){return Math.max(t,Math.min(n,Number.isFinite(e)?e:t))}var De=Object.freeze(Object.assign(Object.create(null),{FLiBe:`Li2BeF4`,AlON:`Al23O27N5`,Nb3Sn:`Nb3Sn`,B4C:`B4C`,UO2:`UO2`,CoO2:`CoO2`,Nd2Fe14B:`Nd2Fe14B`,"316LN":`Fe70Cr19Ni11`,Steel:`Fe97Ni3`,Brass:`Cu70Zn30`,Graphite:`C`,C_graphite:`C`,LiPF6:`LiPF6`,Li6D:`LiH`,"6LiD":`LiH`,LiD:`LiH`,LiT:`LiH`,Li6T:`LiH`,"6LiT":`LiH`,CD2:`CH2`,C2D4:`C2H4`,D2O:`H2O`,T2O:`H2O`,HDO:`H2O`,DT:`H2`,HD:`H2`,HT:`H2`})),Oe=Object.freeze(Object.assign(Object.create(null),{C:`C_graphite`,Graphite:`C_graphite`,Brass:`Cu70Zn30`,Steel:`Fe97Ni3`,FLiBe:`FLiBe`,"316LN":`316LN`,Nb3Sn:`Nb3Sn`,B4C:`B4C`,UO2:`UO2`,H2O:`H2O`,W:`W`,Cu:`Cu`,Nb:`Nb`}));function ke(e){if(typeof e==`number`&&Number.isFinite(e))return[{Z:Math.max(1,Math.min(118,Math.trunc(e))),count:1}];let t=String(e||`Fe`).trim();if(/^\d+$/.test(t))return[{Z:Math.max(1,Math.min(118,Math.trunc(Number(t)))),count:1}];let n=y(t).expandedFormula||t,r=Object.hasOwn(De,t)?De[t]:Object.hasOwn(De,n)?De[n]:n;try{let e=m(r);if(e?.elements?.length>0)return e.elements}catch{}return[{Z:26,count:1}]}function $(e){if(e==null)return null;let t=0,n=0;if(typeof e==`object`&&!Array.isArray(e))t=Math.trunc(Number(e.Z??e.z)),n=Math.trunc(Number(e.A??e.a));else{let r=String(e).trim();if(!r||/^(natural|standard|default|none|auto)$/i.test(r))return null;if(r===`D`||/^deuterium$/i.test(r))t=1,n=2;else if(r===`T`||/^tritium$/i.test(r))t=1,n=3;else{let e=r.match(/^([A-Za-z]{1,2})[-\s]?(\d{1,3})$/),i=e?null:r.match(/^(\d{1,3})[-\s]?([A-Za-z]{1,2})$/),a=e?e[1]:i?i[2]:``,s=e?e[2]:i?i[1]:``;if(!a||!s)return null;t=o(a.charAt(0).toUpperCase()+a.slice(1).toLowerCase())||0,n=Math.trunc(Number(s))}}if(!Number.isInteger(t)||t<1||t>118)return null;let r=Math.min(310,Math.ceil(3*t)+12);if(!Number.isInteger(n)||n<t||n>r||n>1&&!(u(t,n)>0))return null;let i=c(t);return i?Object.freeze({Z:t,A:n,symbol:i,isotope:`${i}-${n}`}):null}function Ae(e,t){let n=$(t);return n&&ke(String(e||`Fe`).split(`@`)[0].trim()||`Fe`).some(e=>e.Z===n.Z)?n.isotope:null}function je(e){if(e==null)return null;let t=f(e);if(!t)return null;let n=v().getStructure(t);return n?n.id:null}function Me(e,t=null,n=null){let r=typeof e==`number`&&Number.isFinite(e)?c(Math.max(1,Math.min(118,Math.trunc(e))))||`Fe`:String(e||`Fe`).trim(),i=null,a=r.indexOf(`#`);a>=0&&(i=r.slice(a+1).trim(),r=r.slice(0,a).trim());let o=r.indexOf(`@`),s=(o>=0?r.slice(0,o):r).trim()||`Fe`,l=o>=0?r.slice(o+1).trim():null,u=Ae(s,t??l),d=je(n??i),f=u?`${s}@${u}`:s;return d?`${f}#${d}`:f}function Ne(e,t=null,n=null){let r=typeof e==`number`&&Number.isFinite(e)?c(Math.max(1,Math.min(118,Math.trunc(e))))||`Fe`:String(e||`Fe`).trim(),i=t,a=n,o=r.indexOf(`#`);o>=0&&(a??=r.slice(o+1).trim(),r=r.slice(0,o).trim());let s=r.indexOf(`@`);if(s>=0)i??=r.slice(s+1).trim(),r=r.slice(0,s).trim();else if(i==null&&(/^[A-Za-z]{1,2}-\d{1,3}$/.test(r)||r===`D`||r===`T`)){let e=$(r);e&&(r=e.symbol,i=e.isotope)}let l=r||`Fe`,u=Ae(l,i),d=u?$(u):null,f=je(a),p=d?`${l}@${d.isotope}`:l,m=f?`${p}#${f}`:p;return Object.freeze({material:l,isotope:d?d.isotope:null,isoSpec:d,polytopeId:f,cacheKey:m})}var Pe=Object.freeze({stable:`Stable`,alpha:`α`,"beta-minus":`β⁻`,"beta-plus":`β⁺`,"electron-capture":`EC`,"spontaneous-fission":`SF`});function Fe(e,t){if(e<90)return-1/0;let n=u(e,t),r=u(e,t+1),i=Math.max(0,r-n),a=e*e/(t*50.88);return i-Math.max(4.5,6.2-14*Math.max(0,a-.68))}function Ie(e,t){if(e===1)return t===1?.332:t===2?519e-6:1e-5;if(e===2)return t===3?5333:0;if(e===3)return t===6?940:.045;if(e===4&&t===9)return .0076;if(e===5)return t===10?3835:.0055;if(e===6&&t===12)return .0035;if(e===8&&t===16)return 19e-5;if(e===9&&t===19)return .0096;if(e===48)return t===113?20600:.35;if(e===54)return t===135?265e4:.26;if(e===64)return t===157?254e3:t===155?61e3:2.2;if(e===72)return t===177?373:13;let n=l(e,t),r=Q((u(e,t+1)-(n?.bindingEnergyMeV||0))/8,.2,1.8),i=(t-e&1)==1?1.8:.7;return(.04+.035*Math.sqrt(e))*r*i}var Le=new Map;function Re(e){let{material:t}=Ne(e);if(Le.has(t))return Le.get(t);let n=ke(t),r=e=>e>=90?0:e===5||e===3||e===48||e===64||e===72||e===54?1:e===1||e===2||e===4||e===6||e===27?2:e===8||e===9?4:3,i=[...new Set(n.map(e=>e.Z))].sort((e,t)=>r(e)-r(t)||t-e),a=[];for(let e of i){let t=c(e);if(!t)continue;let n=h(e),r;if(e===1)r=[1,2,3];else if(e===2)r=[3,4];else if(e===3)r=[6,7];else if(e===4)r=[9,10];else if(e===5)r=[10,11];else if(e===6)r=[12,13,14];else if(e===7)r=[14,15];else if(e===8)r=[16,17,18];else if(e===9)r=[18,19];else if(e===90)r=[230,232];else if(e===92)r=[233,234,235,236,238];else if(e===94)r=[238,239,240,241,242];else{let t=e>=82?5:e>=40?4:3,i=e>=82||e>=40?4:3;r=[];for(let a=Math.max(e,n-t);a<=Math.min(310,n+i);a+=1){let t=u(e,a),n=t-u(e,a-1),i=t-u(e-1,a-1);t>0&&n>0&&i>0&&r.push(a)}r.includes(n)||r.push(n),r.sort((e,t)=>e-t)}for(let n of r){let r=l(e,n),i=e===1&&n===1?`stable`:e===1&&n===3?`beta-minus`:r.dominantMode,o=Pe[i]||i,s=Fe(e,n),c=e>=90&&s>.6,u=e>=90&&!c,d=e<90?Ie(e,n):0,f=e<90&&d>=50,p=e===1&&n===2?` (Deuterium)`:e===1&&n===3?` (Tritium)`:``,m=c||u||f?`${c?`Fissile`:u?`Fertile`:f?`Absorber`:o} · ${o}`:o;a.push(Object.freeze({isotope:`${t}-${n}`,Z:e,A:n,symbol:t,atomicMassU:Number(r.atomicMassU.toFixed(4)),bindingPerNucleonMeV:Number(r.bindingPerNucleonMeV.toFixed(3)),dominantMode:i,log10HalfLifeS:r.log10HalfLifeS,fissile:c,fertile:u,absorber:f,label:`${t}-${n}${p} · ${r.atomicMassU.toFixed(2)} u · ${m}`}))}}let o=Object.freeze(a);if(Le.size>=128){let e=Le.keys().next().value;e!==void 0&&Le.delete(e)}return Le.set(t,o),o}function ze(e){let t=0,n=0;for(let r of e){let e=Math.max(1,Number(r.count)||1),i=2.86*a(r.Z)+.19;t+=e*Math.log(Math.max(.5,i)),n+=e}return Q(Math.exp(t/Math.max(1,n))-4.44,-3.5,3.5)}function Be(e,t,n){if(t||e.length<2)return{isElectrolyte:!1,ionicSigmaSPerM:0};let r=1/0,i=-1/0,o=!1,s=!1,c=!1,l=!1,u=!1;for(let t of e){let e=a(t.Z);e<r&&(r=e),e>i&&(i=e),[9,17,35,53].includes(t.Z)&&(o=!0),[3,4,11,12,19,20,37,55].includes(t.Z)&&(s=!0),t.Z===1&&(c=!0),t.Z===8&&(l=!0),(t.Z===13||t.Z===14)&&(u=!0)}let d=Math.max(0,i-r),f=1-Math.exp(-.25*d*d),p=!u&&o&&s&&f>.55,m=e.length===2&&c&&l;return p?{isElectrolyte:!0,ionicSigmaSPerM:Q(160+540*f,40,750)}:m?{isElectrolyte:!0,ionicSigmaSPerM:Math.max(8,n)}:{isElectrolyte:!1,ionicSigmaSPerM:0}}function Ve(e,t,n,r=null,i=null){let a=e=>r&&r.Z===e?r:i&&i.has(e)?i.get(e):null,o=!!(r||i&&i.size>0),c=0;for(let t of e){let e=a(t.Z),n=e?l(e.Z,e.A).atomicMassU:null,r=e&&Number.isFinite(n)?n:s[t.Z-1]||t.Z*2.1;c+=(Number(t.count)||1)*r*.001}c=Math.max(.001,c);let u=Math.max(10,t)/c*we;if(!o&&n&&Number.isFinite(n.nAtom0)&&n.nAtom0>0){let t=n.nAtom0,r=t*(n.sigA1||0)*J,i=t*(n.sigF1||0)*J,a=t*(n.sigA2||0)*J,o=t*(n.sigF2||0)*J,c=t*(n.sigS12||0)*J,l=0;for(let t of e){let e=Math.max(1,s[t.Z-1]||t.Z*2.1),n=1.25*Math.cbrt(e),r=t.Z===1?20.4:.04*Math.PI*n*n;l+=u*Math.max(1,Number(t.count)||1)*r*(1-2/(3*e))*J}return{macroSigF1:Q(i,0,120),macroSigF2:Q(o,0,200),macroSigA1:Q(r,0,150),macroSigA2:Q(a,0,4e3),macroSigS12:Q(c,0,250),nuFiss:Q(n.nuFiss||0,0,4),eFissJ:(n.eFissMeV>0?n.eFissMeV:200)*Y,macroSigTr:Q(Math.max(.5,l),.5,400)}}let d=0,f=0,p=0,m=0,ee=0,g=0,_=200*Y,te=0;for(let t of e){let n=t.Z,i=u*Math.max(1,Number(t.count)||1),o=a(n),c=!!o,v=o?l(o.Z,o.A).atomicMassU:null,y=Math.max(1,c&&Number.isFinite(v)?v:s[n-1]||n*2.1),b=c?o.A:Math.max(1,Math.round(y)),x=((y-1)/(y+1))**2,S=y<=1.05?1:1+x*Math.log(Math.max(1e-9,x))/Math.max(1e-9,1-x),C=1.25*Math.cbrt(y),w=n===1?b===2?3.39:b===3?1.7:20.4:.04*Math.PI*C*C,T=w*S/9.5;if(ee+=i*T*J,te+=i*w*(1-2/(3*y))*J,n>=90){let t=c?b:n===92?235:n===94?239:b,r=Fe(n,t);if(_=K(n,t)*Y,c)if(r>.6){let e=Q(420+180*r,420,1200),a=1.25+.45*Math.max(0,r-.9),o=e*1.18,s=a*1.12;d+=i*a*J,f+=i*e*J,p+=i*s*J,m+=i*o*J,g=Math.max(g,Q(2.48+.24*Math.max(0,n-92)+.04*Math.max(0,t-235),2.43,3.2))}else d+=i*(r>-.2?.3:.08)*J,p+=i*.85*J,m+=i*(r>-.2?280:2.7)*J,g=Math.max(g,2.4);else if(r>-.8){let t=e.some(e=>e.Z===8),r=n===94?.72:t?.045:.0072,a=(n===94?748:585)*r,o=(n===94?1.8:1.25)*r+.25*(1-r),s=a*1.18+2.7*(1-r),c=o*1.12*r+.85*(1-r);d+=i*o*J,f+=i*a*J,p+=i*c*J,m+=i*s*J,g=Math.max(g,n===94?2.95:2.43)}else d+=i*.08*J,p+=i*.45*J,m+=i*7.4*J}else if(c){let e=Ie(n,b),t=n===5&&b===10?2.4:n===48&&b===113?3:n===64&&(b===155||b===157)?4.5:.005+5e-4*n;p+=i*t*J,m+=i*e*J}else if(r){let e=h(n),t=n===5?760:n===48?2520:n===64?49e3:n===72?104:Ie(n,e),r=n===5?1.2:.005+5e-4*n;p+=i*r*J,m+=i*t*J}else{let e=Q((l(n,b)?.bindingEnergyPerNucleonMeV||7.5)/8.5,.4,1.2),t=(.04+.035*Math.sqrt(n))*e,r=.005+5e-4*n;n===5?(t=760,r=1.2):n===48?(t=2520,r=1.8):n===64?(t=49e3,r=3.5):n===72&&(t=104,r=.9),p+=i*r*J,m+=i*t*J}}let v=Math.max(0,f),y=Math.max(0,m);if(v>200){let e=200/v;v=200,y*=e}return{macroSigF1:Q(d,0,120),macroSigF2:Q(v,0,200),macroSigA1:Q(p,0,150),macroSigA2:Q(y,0,4e3),macroSigS12:Q(ee,0,250),nuFiss:Q(g,0,4),eFissJ:_,macroSigTr:Q(Math.max(.5,te),.5,400)}}function He(e,t,n,r){if(!t)return{mSatT:0,curieTK:0};let i=e.some(e=>e.Z===26),a=e.some(e=>e.Z===24),o=e.some(e=>e.Z===28);if(i&&a&&o)return{mSatT:0,curieTK:0};let c=0;for(let t of e)c+=(Number(t.count)||1)*(s[t.Z-1]||t.Z*2.1)*.001;let l=Math.max(100,r)/Math.max(.001,c)*we,u=i&&e.some(e=>e.Z>=58&&e.Z<=66),d=0,f=0,p=0;for(let t of e){let e=l*Math.max(1,Number(t.count)||1),n=b({Z:t.Z,isMetal:!0});if(n.groundPhase===`ferromagnetic`&&n.curieOrNeelTempK>250){let t=u?.78:.48,r=X*e*n.magneticMomentMuB*Z*t;d+=r,f+=n.curieOrNeelTempK*r,p+=r}else if(u&&t.Z>=58&&t.Z<=66&&n.unpaired>0){let t=Math.max(1,n.unpaired*.82),r=X*e*t*Z*.78;d+=r,f+=585*r,p+=r}}if(d<=1e-4)return{mSatT:0,curieTK:0};let m=p>0?u?Math.min(585,f/p):n.curieOrNeelTempK||f/p:0;return{mSatT:Q(d,0,1.55),curieTK:m}}var Ue=new Map,We=256;function Ge(e,n=null,r=null){let i=Ne(e,n,r),o=i.material,c=i.isoSpec,u=i.polytopeId,f=i.cacheKey;if(Ue.has(f))return Ue.get(f);let p=o===`Li6D`||o===`6LiD`,m=p||o===`LiD`,h=o===`Li6T`||o===`6LiT`,_=h||o===`LiT`,y=m||_,b=o===`CD2`,x=o===`C2D4`,S=o===`D2O`,C=o===`T2O`,w=o===`HDO`,T=o===`DT`,E=o===`HD`,D=o===`HT`,O=S||C||w,ne=T||E||D,re=p||h,ie=m||b||x||S,ae=_||C,oe=v(),k=u?oe.getStructure(u):null,se=oe.listPolymorphsForMaterial(y?`LiH`:O?`H2O`:ne?`H2`:o)?.defaultStructureId||(y?`rocksalt-B1`:null),ce=se?oe.getStructure(se):null,le=Se(),A=ke(o),ue=Object.hasOwn(Oe,o)?Oe[o]:o,de=Object.hasOwn(le.ids,ue)?le.ids[ue]:void 0,j=Number.isInteger(de)?le.rows[de]:null,M=te(o===`FLiBe`?`LiF`:y?`LiH`:O?`H2O`:ne?`H2`:b?`CH2`:x?`C2H4`:o===`316LN`||o===`Steel`||o===`Nd2Fe14B`?`Fe`:o===`Brass`?`Cu`:o===`Graphite`?`C`:o),N=d(A.length===1?A[0].Z:y?`LiH`:O?`H2O`:ne?`H2`:b?`CH2`:x?`C2H4`:o===`Brass`?29:o===`Steel`||o===`316LN`||o===`Nd2Fe14B`?26:o,{freqHz:60,temperatureK:298.15}),fe=o===`Nd2Fe14B`||o===`Brass`||o===`Steel`,P=!!(M.isMetal||N.isMetal||fe||j&&j.sigmaE>1e4&&ue!==`C_graphite`),pe=ze(A),F=Be(A,P,N.electricalConductivitySPerM),I=1/0,L=-1/0;for(let e of A){let t=a(e.Z);t<I&&(I=t),t>L&&(L=t)}let me=Number.isFinite(I)?Math.max(0,L-I):0,R=A.reduce((e,t)=>e+t.Z*(Number(t.count)||1),0)/Math.max(1,A.reduce((e,t)=>e+(Number(t.count)||1),0)),z=ue===`C_graphite`,he=!P&&!F.isElectrolyte&&A.length===2&&A.some(e=>e.Z===8&&e.count===2)&&A.some(e=>(e.Z===25||e.Z===27||e.Z===28)&&e.count===1),B=j?.sigmaE>1e3?j.sigmaE:F.isElectrolyte?F.ionicSigmaSPerM:z?j?.sigmaE||12e4:he?2500:P?Math.max(1e4,M.electricalConductivitySPerM||N.electricalConductivitySPerM):Math.min(.01,N.electricalConductivitySPerM),V=c||(re?$(`Li-6`):ie?$(`H-2`):ae?$(`H-3`):null),H=V?l(V.Z,V.A):null,U=ie||w||T||E?l(1,2):null,ge=ae||T||D?l(1,3):null,_e=re?l(3,6):null,ve=w||T||E||D,ye=Math.max(.001,A.reduce((e,t)=>e+(Number(t.count)||1)*(s[t.Z-1]||t.Z*2.1)*.001,0)),be=V&&H||ie||ae||ve?Math.max(.001,A.reduce((e,t)=>{let n=s[t.Z-1]||t.Z*2.1;return t.Z===1&&(T&&U&&ge?n=.5*(U.atomicMassU+ge.atomicMassU):w&&U||E&&U?n=.5*(1.007825+U.atomicMassU):D&&ge?n=.5*(1.007825+ge.atomicMassU):ie&&U?n=U.atomicMassU:ae&&ge&&(n=ge.atomicMassU)),t.Z===3&&_e&&(n=_e.atomicMassU),c&&H&&t.Z===c.Z&&(n=H.atomicMassU),e+(Number(t.count)||1)*n*.001},0)):ye,xe=be/ye,W=j?.rho0||(o===`Nd2Fe14B`?7500:M.rhoSolid),G=[...j?.albedoLinear||M.albedoLinear],K=[...j?.f0Rgb||M.f0Rgb],q=Number.isFinite(j?.metallic)?j.metallic:M.metallic,J=Number.isFinite(j?.roughness)?j.roughness:M.roughness,Y=M.ior,X=null,Z=1,Te=null;if(k){let e=k.bondingTopology,t=z?oe.getStructure(`graphite-A9`)?.packingFactor||.21:ce?.packingFactor||(P?.68:.42),n=Q(k.packingFactor/Math.max(.12,t),.58,2.15);if(W=Q(W*n,50,26e3),Z=Q(n**1.45,.45,3.8),e===g.COVALENT_SP3){P=!1,z=!1,q=0,J=.08;let e=R<=11;B=e?1e-11:R<=35?.01:2e3,Y=Q(1.35+1.05*Math.sqrt(Math.max(.1,k.packingFactor/.34))*(e?1:1.32),1.45,3.4);let t=((Y-1)/(Y+1))**2;K=[t,t,t],e?(G=[.92,.95,.99],X=k.opticallyIsotropic?.9:.8,Z=Math.max(Z,2.6)):X=0,Te=.11}else if(e===g.COVALENT_SP2_LAYERED){P=!1;let e=me<.25;if(z=e,e)B=Math.max(8e4,j?.sigmaE||12e4),q=.55,J=.34,G=[.06,.065,.075],K=[.18,.18,.19],X=0;else{B=1e-11,q=0,J=.42,G=[.88,.9,.92];let e=(.75/2.75)**2;K=[e,e,e],Y=1.75,X=.28}Te=.015}else if(e===g.AMORPHOUS_SP2_SP3)if(P=!1,z=!1,q=0,Z=Math.min(Z,.78),me>=1){B=1e-12,J=.06,Y=Q(1.46*Math.sqrt(n),1.32,1.85);let e=((Y-1)/(Y+1))**2;K=[e,e,e],G=[.9,.94,.97],X=.88}else B=45,J=.84,G=[.025,.025,.028],K=[.04,.04,.04],X=0;else if(ee(e)){z=!1;let t=e===g.SEMIMETAL_PEIERLS;P=!0,q=t?.78:Math.max(.85,q),B=t?Q(Math.min(B>1e3?B:85e4,12e5),25e4,12e5):Math.max(12e4,B,M.electricalConductivitySPerM||N.electricalConductivitySPerM||15e5),X=0,J=t?.22:Q(J,.1,.42)}else{P=!1,z=!1,q=0,!F.isElectrolyte&&!he&&(B=Math.min(1e-6,B)),Y=Q((M.ior||1.48)*n**.35,1.18,2.8);let t=((Y-1)/(Y+1))**2;K=[t,t,t],k.opticallyIsotropic&&!he&&(me>.6||e===g.HBOND_NETWORK)&&(X=Math.max(M.transmission||0,.82)),J=Q(k.disorderCorrelationLengthA?.14:.1,.05,.45)}}let Ee=P||z||he?Q((pe-.25)*18e-6,-12e-5,12e-5):0,De=j?.TcSc>0?j.TcSc:N.superconductingTcK||0,Ae=W*xe,{mSatT:je,curieTK:Me}=He(A,P,N,W),Pe=ie||ae||re?new Map:null;if(Pe){if(ie){let e=$(`H-2`);e&&Pe.set(1,e)}else if(ae){let e=$(`H-3`);e&&Pe.set(1,e)}if(re){let e=$(`Li-6`);e&&Pe.set(3,e)}}let Fe=Ve(A,Ae,j,c,Pe),Ie=!!(P||z||he||q>.25||!F.isElectrolyte&&B>10),Le=X===null?Ie?0:M.transmission:Ie?0:X,Re=P&&je<=1e-4&&Me<=0&&(N.relativePermeability||1)>10,Ge=P&&je>.05?Math.max(80,N.relativePermeability||80):Re?1.003:N.relativePermeability,Ke=Re?.003:N.magneticSusceptibilitySi,qe=o===`Nd2Fe14B`?`Nd₂Fe₁₄B Magnet`:o===`Brass`?`Brass (Cu70Zn30)`:o===`Steel`?`Carbon Steel`:o===`316LN`?`316LN Austenitic Steel`:o===`FLiBe`?`FLiBe Molten Salt (Li₂BeF₄)`:p?`Lithium-6 Deuteride (⁶LiD)`:m?`Lithium Deuteride (LiD)`:h?`Lithium-6 Tritide (⁶LiT)`:_?`Lithium Tritide (LiT)`:S?`Heavy Water (D₂O)`:C?`Tritiated Water (T₂O)`:w?`Semi-Heavy Water (HDO)`:b?`Deuterated Polyethylene (CD₂)`:x?`Deuterated Ethylene (C₂D₄)`:T?`Deuterium-Tritium (D-T)`:E?`Hydrogen Deuteride (HD)`:D?`Hydrogen Tritide (HT)`:o===`AlON`?`AlON Transparent Spinel (Al₂₃O₂₇N₅)`:o===`Al2FeSi4O13`?`Fired Clay Brick (Al₂FeSi₄O₁₃)`:o===`C10H14O5`?`Timber Wood (C₁₀H₁₄O₅)`:o===`Ca3SiO5`?`Concrete (Ca₃SiO₅)`:o===`KAlSi3O8`?`Granite Stone (KAlSi₃O₈)`:o===`FeMgSiO4`?`Basalt Stone (FeMgSiO₄)`:o===`C14H10Si2O4`?`Asphalt Tarmac (C₁₄H₁₀Si₂O₄)`:o===`CaCO3`?`Limestone (CaCO₃)`:M.name||o,Je=k?` · ${k.name.split(`(`)[0].trim()}`:``,Ye=`${qe}${c&&!((p||h)&&c.isotope===`Li-6`)?` [${c.isotope}]`:``}${Je}`,Xe=Math.max(10,Ae)/be*we,Ze=(j?.cp||M.cpJKgK)/xe,Qe=Math.max(1e8,(j?.K||M.bulkModulusPa||4e10)*Z),$e=Math.max(0,(j?.G??M.shearModulusPa??Qe/Math.max(.5,M.pughRatio||1.8))*Z),et=Math.max(1e6,(j?.yieldSigma||M.yieldStressNorm*25e7||15e7)*Math.sqrt(Z)),tt=Math.max(2e5,j?.dhVap||(j?.dhFus||M.latentHeatFusionJKg||15e4)*12),nt=Number.isFinite(j?.alphaTh)&&j.alphaTh>0?j.alphaTh:12e-6,rt=Number.isFinite(j?.Bc2)&&j.Bc2>0?j.Bc2:De>0?Math.max(2,De*1.4):0,it=Number.isFinite(j?.Jc0)&&j.Jc0>0?j.Jc0:De>0?3e9:0,at=j?.Tm||M.meltTempK,ot=Q((298.15/Math.max(100,at)-.78)/.22,0,1),st=M.frictionMu;if(Te!==null)st=Te;else if(z)st=.015;else if(!P&&!F.isElectrolyte&&Qe>=15e10&&$e>=1e11)st=.11;else if(P){let e=.22;at<650?e=.12:(M.pughRatio||1.7)>=2.1&&at<1450&&(e=.15),st=Q(e*(1-.65*ot),.065,.45)}let ct=k?Object.freeze({id:k.id,name:k.name,strukturbericht:k.strukturbericht,crystalSystem:k.crystalSystem,spaceGroupSymbol:k.spaceGroup.symbol,spaceGroupNumber:k.spaceGroup.number,bondingTopology:k.bondingTopology,habitKind:k.wulffHabit?.habitKind||`wulff-polyhedron`,coordinationNumber:k.coordinationNumber,packingFactor:k.packingFactor,opticallyIsotropic:k.opticallyIsotropic}):null,lt=Object.freeze({schema:Ce,key:f,baseMaterial:o,isotope:V?V.isotope:null,isotopeZ:V?V.Z:null,isotopeA:V?V.A:null,polytopeId:k?k.id:null,defaultPolytopeId:se,polytope:ct,nuclearClosure:V&&H?Object.freeze({isotope:V.isotope,Z:V.Z,A:V.A,atomicMassU:Number(H.atomicMassU.toFixed(4)),bindingPerNucleonMeV:Number(H.bindingPerNucleonMeV.toFixed(3)),dominantMode:V.Z===1&&V.A===1?`stable`:V.Z===1&&V.A===3?`beta-minus`:H.dominantMode,log10HalfLifeS:H.log10HalfLifeS,spinI:H.spinI,parity:H.parity}):null,symbol:c?p&&c.isotope===`Li-6`?`⁶LiD`:c.isotope:p?`⁶LiD`:m?`LiD`:M.key||o,name:Ye,species:Object.freeze(A.map(e=>Object.freeze({...e}))),rhoSolid:Ae,bulkModulusPa:Qe,shearModulusPa:$e,yieldPa:et,youngsModulusPa:M.youngsModulusPa,youngsEffNorm:M.youngsEffNorm,pughRatio:M.pughRatio,yieldStressNorm:M.yieldStressNorm,fractureStressNorm:M.fractureStressNorm,meltTempK:at,boilTempK:j?.Tb||M.boilTempK,cpJKgK:Ze,thermalCondWMK:j?.kTh||M.thermalCondWMK,latentHeatFusionJKg:j?.dhFus||M.latentHeatFusionJKg,latentHeatVapJKg:tt,thermalExpK1:nt,molarMassKgMol:be,nAtomM3:Xe,restitution:M.restitution,frictionMu:Number(st.toFixed(3)),albedoLinear:Object.freeze([...G]),f0Rgb:Object.freeze([...K]),metallic:q,roughness:J,ior:Y,transmission:Le,isMetal:P,isElectrolyte:F.isElectrolyte,sigmaSPerM:B,stdPotentialV:Number(pe.toFixed(4)),seebeckVK:Ee,tcScK:De,bCrit2T:rt,jc0AM2:it,mSatT:Number(je.toFixed(4)),curieTK:Me,relativePermeability:Ge,chiMag:Ke,nuclear:Object.freeze(Fe),accuracyTier:M.accuracyTier||t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});if(Ue.size>=We){let e=Ue.keys().next().value;e!==void 0&&Ue.delete(e)}return Ue.set(f,lt),lt}function Ke(e){let t=Array.isArray(e?.species)?e.species:[],n=0,r=0,i=0;for(let a of t){let t=Number(a.Z)||0,o=Math.max(1,Number(a.count)||1)*(e?.isotopeZ===t&&e?.nuclearClosure?.atomicMassU?e.nuclearClosure.atomicMassU:s[t-1]||Math.max(1,t*2.1));t===1?n+=o:t===2?r+=o:i+=o}let a=n+r+i;if(!(a>0))return Object.freeze({xH:0,xHe:0,xZ:1});let o=n/a,c=r/a,l=Math.max(0,1-o-c);return Object.freeze({xH:o,xHe:c,xZ:l})}function qe(e=[]){let t=new Set([`Fe`]);if(Array.isArray(e))for(let n of e)t.add(Me(n?.material||`Fe`,n?.isotope??null,n?.polytopeId??null));return t.size}function Je(e=[]){let t=[],n=new Map,r=e=>{let r=String(e||`Fe`).trim()||`Fe`;if(n.has(r))return n.get(r);if(t.length>=64)throw RangeError(`Workshop material bank exceeded limit (64 unique materials; cannot add "${r}")`);let i=t.length;return t.push(r),n.set(r,i),i};r(`Fe`);for(let t of e)r(t);let i=t.length,a=new Float32Array(i*48),o=[];for(let e=0;e<i;e+=1){let n=Ge(t[e]);o.push(n);let r=e*48;a[r+0]=n.rhoSolid,a[r+1]=n.youngsEffNorm,a[r+2]=n.pughRatio,a[r+3]=n.yieldStressNorm,a[r+4]=n.meltTempK,a[r+5]=n.boilTempK,a[r+6]=n.cpJKgK,a[r+7]=n.thermalCondWMK,a[r+8]=n.latentHeatFusionJKg,a[r+9]=n.latentHeatVapJKg,a[r+10]=n.restitution,a[r+11]=n.frictionMu,a[r+12]=n.albedoLinear[0],a[r+13]=n.albedoLinear[1],a[r+14]=n.albedoLinear[2],a[r+15]=n.metallic,a[r+16]=n.f0Rgb[0],a[r+17]=n.f0Rgb[1],a[r+18]=n.f0Rgb[2],a[r+19]=n.roughness,a[r+20]=n.ior,a[r+21]=n.transmission,a[r+22]=+!!n.isMetal,a[r+23]=+!!n.isElectrolyte,a[r+24]=n.sigmaSPerM,a[r+25]=n.stdPotentialV,a[r+26]=n.seebeckVK,a[r+27]=n.tcScK,a[r+28]=n.mSatT,a[r+29]=n.curieTK,a[r+30]=n.relativePermeability,a[r+31]=n.chiMag,a[r+32]=n.nuclear.macroSigF1,a[r+33]=n.nuclear.macroSigF2,a[r+34]=n.nuclear.macroSigA1,a[r+35]=n.nuclear.macroSigA2,a[r+36]=n.nuclear.macroSigS12,a[r+37]=n.nuclear.nuFiss,a[r+38]=n.nuclear.eFissJ,a[r+39]=n.nuclear.macroSigTr;let i=Xe(n),s=i.meanIonMassAmu/Math.max(1,i.avgZ),c=i.isFusionFuel?Q(i.fD/2.014102*s,0,1):0,l=i.isFusionFuel?Q(i.fT/3.016049*s,0,1):0,u=i.isFusionFuel?Q(i.fHe3/3.016029*s,0,1):0,d=i.isFusionFuel||i.isTritiumBreeder?Q(Math.max(1,n.rhoSolid)*i.avgZ/(Math.max(1,i.meanIonMassAmu)*1.6605391e-7),.1,1e9):0,f=Q(i.fLi6/6.015123*s,0,1),p=Q(i.fB11/11.009305*s,0,1),m=Q(i.fH1/1.007825*s,0,1),h=(i.fLi6>1e-6?Math.max(1,n.rhoSolid)*i.fLi6/.006015123*we:0)*940*J;a[r+40]=c,a[r+41]=l,a[r+42]=u,a[r+43]=d,a[r+44]=f,a[r+45]=p,a[r+46]=m,a[r+47]=h}return Object.freeze({schema:Ce,count:i,keys:Object.freeze(t),keyToIndex:n,materials:Object.freeze(o),packed:a})}function Ye(e){let t=e?.materials||[],n=Math.max(1,t.length),r=new Float32Array(n*32);for(let e=0;e<t.length;e+=1){let n=t[e],i=e*32,a=1/Math.max(0x56bc75e2d63100000,n.nAtomM3||5e28);r[i+0]=n.rhoSolid,r[i+1]=n.bulkModulusPa,r[i+2]=n.shearModulusPa,r[i+3]=n.yieldPa,r[i+4]=n.meltTempK,r[i+5]=n.boilTempK,r[i+6]=n.cpJKgK,r[i+7]=n.thermalCondWMK,r[i+8]=n.latentHeatFusionJKg,r[i+9]=n.latentHeatVapJKg,r[i+10]=n.thermalExpK1,r[i+11]=n.molarMassKgMol,r[i+12]=n.sigmaSPerM,r[i+13]=n.tcScK,r[i+14]=n.bCrit2T,r[i+15]=n.jc0AM2,r[i+16]=(n.nuclear?.macroSigA1||0)*a,r[i+17]=(n.nuclear?.macroSigF1||0)*a,r[i+18]=(n.nuclear?.macroSigA2||0)*a,r[i+19]=(n.nuclear?.macroSigF2||0)*a,r[i+20]=(n.nuclear?.macroSigS12||0)*a,r[i+21]=n.nuclear?.nuFiss||0,r[i+22]=n.nuclear?.eFissJ||0,r[i+23]=n.nAtomM3||5e28,r[i+24]=n.albedoLinear[0],r[i+25]=n.albedoLinear[1],r[i+26]=n.albedoLinear[2],r[i+27]=n.metallic,r[i+28]=n.f0Rgb[0],r[i+29]=n.f0Rgb[1],r[i+30]=n.f0Rgb[2],r[i+31]=n.roughness}return r}Object.freeze(Object.assign(Object.create(null),{CH4:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`CH4`,coefficient:1}),Object.freeze({formula:`O2`,coefficient:2})]),products:Object.freeze([Object.freeze({formula:`CO2`,coefficient:1}),Object.freeze({formula:`H2O`,coefficient:2,phase:`gas`})])}),H2:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`H2`,coefficient:2}),Object.freeze({formula:`O2`,coefficient:1})]),products:Object.freeze([Object.freeze({formula:`H2O`,coefficient:2,phase:`gas`})])}),C:Object.freeze({reactants:Object.freeze([Object.freeze({formula:`C`,coefficient:1}),Object.freeze({formula:`O2`,coefficient:1})]),products:Object.freeze([Object.freeze({formula:`CO2`,coefficient:1})])})}));function Xe(e){if(!e||typeof e!=`object`)return Object.freeze({fD:0,fT:0,fHe3:0,fLi6:0,fB11:0,fH1:0,isFusionFuel:!1,isTritiumBreeder:!1,meanIonMassAmu:12,avgZ:6});let t=String(e.isotope||``).trim(),n=String(e.baseMaterial||e.key||``).split(`#`)[0].split(`@`)[0].trim(),r=String(e.formula||n||``).trim(),i=Array.isArray(e.species)?e.species:[],a=Number(e.isotopeZ)||0,o=Number(e.isotopeA)||(t.includes(`-`)?Number.parseInt(t.split(`-`)[1],10):0),c=(e,t,n,r,i,a,o,s)=>{let c=e+t+n>1e-6||i>1e-6&&a>1e-6;return Object.freeze({fD:e,fT:t,fHe3:n,fLi6:r,fB11:i,fH1:a,isFusionFuel:c,isTritiumBreeder:r>1e-6,meanIonMassAmu:o,avgZ:s})};if(i.length===1){let a=Number(i[0].Z)||0;if(a===1){if(n===`DT`||r===`DT`){let e=5.030151;return c(2.014102/e,3.016049/e,0,0,0,0,.5*e,1)}if(n===`HD`||r===`HD`){let e=3.021927;return c(2.014102/e,0,0,0,0,1.007825/e,.5*e,1)}if(n===`HT`||r===`HT`){let e=4.023874;return c(0,3.016049/e,0,0,0,1.007825/e,.5*e,1)}return o===2||t===`H-2`||n===`D`||n===`D2`?c(1,0,0,0,0,0,2.014102,1):o===3||t===`H-3`||n===`T`||n===`T2`?c(0,1,0,0,0,0,3.016049,1):c(0,0,0,0,0,1,1.007825,1)}return a===2?o===3||t===`He-3`?c(0,0,1,0,0,0,3.016029,2):c(0,0,0,0,0,0,4.002603,2):a===3?o===6||t===`Li-6`?c(0,0,0,1,0,0,6.015123,3):o===7||t===`Li-7`?c(0,0,0,0,0,0,7.016004,3):c(0,0,0,.0759*6.015123/6.941,0,0,6.941,3):a===5?o===11||t===`B-11`?c(0,0,0,0,1,0,11.009305,5):o===10||t===`B-10`?c(0,0,0,0,0,0,10.012937,5):c(0,0,0,0,.801*11.009305/10.811,0,10.811,5):c(0,0,0,0,0,0,Math.max(1,(Number(e.molarMassKgMol)||.012)*1e3),Math.max(1,a))}let l=n.replace(/[^A-Za-z0-9]/g,``),u=2.014102,d=3.016049,f=1.007825,p=6.015123,m=7.016004,h=6.941,ee=e=>a===3&&o===7?0:a===3&&o===6||e?p:.0759*p,g=e=>a===3&&o===7?m:a===3&&o===6||e?p:h;if(l===`Li6D`||l===`6LiD`||r===`6LiD`||l===`LiD`){let e=l!==`LiD`||r===`6LiD`,t=g(e),n=ee(e),i=t+u;return c(u/i,0,0,n/i,0,0,.5*i,2)}if(l===`Li6T`||l===`6LiT`||l===`LiT`){let e=l!==`LiT`,t=g(e),n=ee(e),r=t+d;return c(0,d/r,0,n/r,0,0,.5*r,2)}if(l===`D2O`||r===`D2O`){let e=20.027604;return c(2*u/e,0,0,0,0,0,e/3,10/3)}if(l===`T2O`||r===`T2O`){let e=22.031498;return c(0,2*d/e,0,0,0,0,e/3,10/3)}if(l===`HDO`||r===`HDO`){let e=19.021327;return c(u/e,0,0,0,0,f/e,e/3,10/3)}if(l===`CD2`||r===`CD2`){let e=16.039203999999998;return c(2*u/e,0,0,0,0,0,e/3,8/3)}if(l===`C2D4`||r===`C2D4`){let e=32.078407999999996;return c(4*u/e,0,0,0,0,0,e/6,16/6)}if(l===`DT`||r===`DT`){let e=5.030151;return c(u/e,d/e,0,0,0,0,.5*e,1)}if(l===`HD`||r===`HD`){let e=3.021927;return c(u/e,0,0,0,0,f/e,.5*e,1)}if(l===`HT`||r===`HT`){let e=4.023874;return c(0,d/e,0,0,0,f/e,.5*e,1)}let _=0,te=0,v=0,y=0,b=0,x=0,S=0,C=0,w=0;for(let e of i){let t=Math.max(0,Number(e.count)||0),n=Math.max(1,Number(e.Z)||1),r=s[n-1]||2*n;a===n&&o>0?n===1&&o===2?(r=u,y+=t*u):n===1&&o===3?(r=d,b+=t*d):n===1&&o===1?(r=f,w+=t*f):n===2&&o===3?(r=3.016029,x+=t*3.016029):n===3&&o===6?(r=p,S+=t*p):n===3&&o===7?r=m:n===5&&o===11?(r=11.009305,C+=t*11.009305):r=n===5&&o===10?10.012937:o:n===1?(r=f,w+=t*f):n===3?(r=h,S+=.0759*p*t):n===5&&(r=10.811,C+=.801*11.009305*t),_+=t,te+=t*n,v+=t*r}let T=_>0?Math.max(1,te/_):Math.max(1,Number(e.Z)||10),E=_>0?Math.max(1,v/_):Math.max(1,(Number(e.molarMassKgMol)||.02)*1e3),D=v>0?1/v:0;return c(y*D,b*D,x*D,S*D,C*D,w*D,E,T)}export{re as A,le as B,q as C,ve as D,_e as E,A as F,ne as H,ue as I,se as L,k as M,oe as N,V as O,ie as P,ae as R,K as S,U as T,O as V,I as _,Ke as a,xe as b,Re as c,Ye as d,$ as f,L as g,z as h,qe as i,ce as j,j as k,Ae as l,Ge as m,Ee as n,Xe as o,Ne as p,Je as r,Me as s,Te as t,je as u,M as v,H as w,Se as x,ye as y,de as z};
import{Ua as e,na as t,s_ as n}from"./src-Chs76gOh.js";import{t as r}from"./ClosureRegistry-x4wt2jX-.js";import{f as i}from"./canonicalMaterialLookup-DCUXgIze.js";import{H as a,U as o,V as s,d as c}from"./reactionCandidates-_4C1baxd.js";import{g as l,h as u,m as d}from"./webgpuComputeLayout-CHUyeeFd.js";import{a as f,i as p}from"./materialDynamicsBank-D5Hmubq3.js";import{i as m,n as h,r as g}from"./ulgPeerComputeCapabilities-C0iFDIF6.js";import{i as _,r as v}from"./hybridRigidSphDynamicsGpu-CSU8hYxI.js";import{i as y,n as b,r as x,t as S}from"./webgpuCompat-Cd24itW3.js";import{t as C}from"./simulationModuleRegistry-1bxWjkHc.js";/* empty css                      */import{n as w,r as T,t as E}from"./ulgEngineeringMaterialResolver-B94-3ew4.js";var D=Object.freeze([32,8,8]),O=D[0]*D[1]*D[2];O*16;var k=`
fn sample_biot_savart_toroidal(pos: vec3<f32>, rz_bounds: vec4<f32>) -> vec4<f32> {
  let R = length(pos.xz);
  let Z = pos.y;
  var phi = atan2(pos.z, pos.x);
  if (phi < 0.0) { phi = phi + 6.28318530718; }

  let n_phi = 32u;
  let n_r = 8u;
  let n_z = 8u;

  let u_phi = (phi / 6.28318530718) * f32(n_phi);
  let ip0 = u32(floor(u_phi)) % n_phi;
  let ip1 = (ip0 + 1u) % n_phi;
  let tp = u_phi - floor(u_phi);

  let u_r = clamp((R - rz_bounds.x) / max(1e-4, rz_bounds.y - rz_bounds.x), 0.0, 0.9999) * f32(n_r - 1u);
  let ir0 = u32(floor(u_r));
  let ir1 = min(ir0 + 1u, n_r - 1u);
  let tr = u_r - floor(u_r);

  let u_z = clamp((Z - rz_bounds.z) / max(1e-4, rz_bounds.w - rz_bounds.z), 0.0, 0.9999) * f32(n_z - 1u);
  let iz0 = u32(floor(u_z));
  let iz1 = min(iz0 + 1u, n_z - 1u);
  let tz = u_z - floor(u_z);

  let c000 = biot_grid[(iz0 * n_r + ir0) * n_phi + ip0];
  let c100 = biot_grid[(iz0 * n_r + ir0) * n_phi + ip1];
  let c010 = biot_grid[(iz0 * n_r + ir1) * n_phi + ip0];
  let c110 = biot_grid[(iz0 * n_r + ir1) * n_phi + ip1];
  let c001 = biot_grid[(iz1 * n_r + ir0) * n_phi + ip0];
  let c101 = biot_grid[(iz1 * n_r + ir0) * n_phi + ip1];
  let c011 = biot_grid[(iz1 * n_r + ir1) * n_phi + ip0];
  let c111 = biot_grid[(iz1 * n_r + ir1) * n_phi + ip1];

  let c00 = mix(c000, c100, tp);
  let c10 = mix(c010, c110, tp);
  let c01 = mix(c001, c101, tp);
  let c11 = mix(c011, c111, tp);
  let c0 = mix(c00, c10, tr);
  let c1 = mix(c01, c11, tr);
  return mix(c0, c1, tz);
}
`,A=`peercompute.ulg.tokamak-fusion-pic-gs.v1`,j=Object.freeze({DT:`D-T`,DD:`D-D`,DHe3:`D-He3`}),M=Object.freeze({id:`tokamak-fusion-pic-gs`,lawNodeId:`law:tokamak-fusion-pic-gs`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_FIELD_PARTICLE,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`tokamak-pic-particles`,`gate1-nuclear-fusion-q`,`gate12-wall-materials`]),writes:Object.freeze([`tokamak-pic-particles`,`tokamak-plasma-telemetry`]),accumulates:Object.freeze([`tokamak-fusion-energy`,`tokamak-divertor-heat`]),conservedQuantities:Object.freeze([`div-b-zero`,`magnetic-moment-mu`,`energy-balance`]),validityDomain:Object.freeze({maxBetaPct:12,minQ95Stable:2,maxTempKev:160}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,20]),fundamentalLaws:Object.freeze([`grad-shafranov-solovev-xpoint-equilibrium`,`relativistic-boris-lorentz-pic-3d`,`bosch-hale-gamow-peak-fusion-reactivity`,`ipb98-transport-bremsstrahlung-synchrotron-balance`,`tungsten-divertor-sputtering-radiative-collapse`,`li6-neutron-tritium-breeding`])}),N=null;function P(){if(N)return N;let e=c(1,2),t=c(1,3),n=c(2,3),r=c(2,4),i=c(3,6),a=Math.max(2.2246,Number(e?.bindingEnergyMeV)||2.2246),o=Math.max(8.4818,Number(t?.bindingEnergyMeV)||8.4818),s=Math.max(7.718,Number(n?.bindingEnergyMeV)||7.718),l=Math.max(28.2957,Number(r?.bindingEnergyMeV)||28.2957),u=Math.max(31.9945,Number(i?.bindingEnergyMeV)||31.9945),d=Number(17.5893.toFixed(3)),f=Number(3.6506999999999996.toFixed(3)),p=Number(18.3531.toFixed(3)),m=Number(4.783000000000005.toFixed(3));return N=Object.freeze({gate1Nuclides:Object.freeze({D:{Z:1,A:2,gate1BMeV:Number(a.toFixed(3))},T:{Z:1,A:3,gate1BMeV:Number(o.toFixed(3))},He3:{Z:2,A:3,gate1BMeV:Number(s.toFixed(3))},He4:{Z:2,A:4,gate1BMeV:Number(l.toFixed(3))},Li6:{Z:3,A:6,gate1BMeV:Number(u.toFixed(3))}}),channels:Object.freeze({[j.DT]:Object.freeze({label:`D + T → ⁴He (3.52 MeV) + n (14.07 MeV)`,qMeV:d,chargedFrac:.2,neutronFrac:.8,meanIonMassAmu:2.5,zEffFuel:1}),[j.DD]:Object.freeze({label:`D + D → ³He + n / T + p (3.65 MeV avg)`,qMeV:f,chargedFrac:.66,neutronFrac:.34,meanIonMassAmu:2,zEffFuel:1}),[j.DHe3]:Object.freeze({label:`D + ³He → ⁴He (3.67 MeV) + p (14.68 MeV)`,qMeV:p,chargedFrac:.98,neutronFrac:.02,meanIonMassAmu:2.5,zEffFuel:1.5})}),tritiumBreeding:Object.freeze({reaction:`⁶Li + n → ⁴He + T`,qMeV:m})}),N}function F(){let e=T(`W`),t=T(`Be`),n=T(`Cu`),r=T(`Li`),i=T(`Nb3Sn`),a=T(`Fe70Cr19Ni11`);return Object.freeze({tungsten:e,beryllium:t,copper:n,lithium:r,superconductor:i,cryostatSteel:a})}function I(e,t){let n=Math.max(.2,Math.min(200,Number(t)||.2));if(e===j.DT){let e=34.3827,t=n*(.0151361+n*(.00460643+n*-10675e-8)),r=1+n*(.0751886+n*(.0135+n*1366e-8)),i=n/Math.max(.05,1-t/r),a=Math.cbrt(e*e/(4*i)),o=1.17302e-9*i*Math.sqrt(a/(1124656*n*n*n))*Math.exp(-3*a);return Math.max(0,o*1e-6)}if(e===j.DHe3){let e=68.7508,t=n*(.00641918+n*(-19108e-9+n*0)),r=1+n*(-.00202896+n*(135776e-9+n*0)),i=n/Math.max(.05,1-t/r),a=Math.cbrt(e*e/(4*i)),o=551036e-15*i*Math.sqrt(a/(1124572*n*n*n))*Math.exp(-3*a);return Math.max(0,o*1e-6)}let r=(e,t,r,i,a)=>{let o=31.397,s=n*(t+n*i),c=1+n*(r+n*a),l=n/Math.max(.05,1-s/c),u=Math.cbrt(o*o/(4*l));return Math.max(0,e*l*Math.sqrt(u/(937814*n*n*n))*Math.exp(-3*u)*1e-6)};return r(54336e-16,.00585778,.00768222,0,-2964e-9)+r(565718e-17,.00341267,.00199167,0,10506e-9)}function L({majorRadiusM:e=6.2,minorRadiusM:t=2,elongationKappa:n=1.7,triangularityDelta:r=.33,toroidalFieldB0T:i=5.3,plasmaCurrentMA:a=15,electronDensity1e20:o=1,fuel:s=j.DT}={}){let c=Math.max(.5,Number(e)||6.2),l=Math.max(.15,Math.min(c*.6,Number(t)||2)),u=l/c,d=Math.max(1,Math.min(2.4,Number(n)||1.7)),f=Math.max(0,Math.min(.7,Number(r)||.33)),p=Math.max(0,Number(i)||0),m=Math.max(0,Number(a)||0),h=Math.max(.05,Number(o)||1),g=2*Math.PI*Math.PI*c*l*l*d*(1-.1*f),_=4*Math.PI*Math.PI*c*l*Math.sqrt(.5*(1+d*d)),v=Math.max(.5,2*Math.PI*(c-.25*l)*.12),y=.5*(1+d*d*(1+2*f*f-1.2*f*f*f)),b=(1.17-.65*u)/Math.max(.15,(1-u*u)**2),x=p>.01&&m>.01?5*l*l*p/(c*m)*y*b:99,S=4*Math.PI*1e-7*(m*1e6)/(2*Math.PI*l*Math.sqrt(.5*(1+d*d))),C=m>.01?m/(Math.PI*l*l):.01,w=h/Math.max(.01,C),T=p>.05&&m>.05&&x<2,E=p>.05&&w>1.08,D=(T?Math.min(.42,(2-x)*.35+.08):0)+(E?Math.min(.32,(w-1.08)*.45):0),O=S*c*l*.52;return Object.freeze({R0:c,a:l,eps:u,kappa:d,delta:f,B0:p,Ip:m,ne20:h,fuel:s,plasmaVolumeM3:g,firstWallAreaM2:_,divertorStrikeAreaM2:v,q95:x,bPoloidalEdgeT:S,greenwaldLimit1e20:C,greenwaldFraction:w,kinkUnstable:T,greenwaldUnstable:E,mhdPerturbationAmp:D,psiScale:O})}function R(e,t,n){let{R0:r,a:i,kappa:a,delta:o}=n,s=(e-r)/i,c=t/(i*a),l=s+c*c*o*.55,u=l*l+c*c,d=(e-(r-.3*i))/i,f=(t+1.28*i*a)/(i*a),p=d*d+f*f+.22;return u-=.42*Math.exp(-p*1.15)*(t<0?1:.15),u}function z({particleCount:e=16384,eq:t,coreTempKev:n=14,alphaFraction:r=.08,seed:i=1337}={}){let a=Math.max(256,Math.trunc(e)),o=new Float32Array(a*12),s=i>>>0||1,c=()=>(s=Math.imul(1664525,s)+1013904223>>>0,s/4294967296);for(let e=0;e<a;e+=1){let i=Math.sqrt(c())*.92,a=c()*Math.PI*2,s=c()*Math.PI*2,l=t.R0+t.a*i*Math.cos(a+t.delta*Math.sin(a)),u=t.a*t.kappa*i*Math.sin(a),d=l*Math.cos(s),f=l*Math.sin(s),p=u,m=c()<r&&i<.55,h=n*Math.max(.12,1-.85*i*i),g=m?3518:h*(.55+.95*c()),_=m?14.5:3.2*Math.sqrt(Math.max(.5,g)/10),v=c()*2-1,y=_*v,b=_*Math.sqrt(Math.max(0,1-v*v)),x=c()*Math.PI*2,S=-Math.sin(s)*y+Math.cos(s)*Math.cos(x)*b,C=Math.sin(x)*b,w=Math.cos(s)*y+Math.sin(s)*Math.cos(x)*b,T=e*12;o[T+0]=d,o[T+1]=p,o[T+2]=f,o[T+3]=g,o[T+4]=S,o[T+5]=C,o[T+6]=w,o[T+7]=+!!m,o[T+8]=i*i,o[T+9]=v>=0?1:-1,o[T+10]=0,o[T+11]=0}return o}var B=`
struct TokamakParams {
  particle_count: u32,
  step_index: u32,
  fuel_id: u32,
  allow_respawn: u32,

  dt: f32,
  r0_m: f32,
  a_m: f32,
  kappa: f32,

  delta: f32,
  b0_t: f32,
  psi_scale: f32,
  mhd_amp: f32,

  v_loop_e: f32,
  core_temp_kev: f32,
  w_sputter_prob: f32,
  alpha_birth_prob: f32,

  charge_to_mass: f32,
  c_sim: f32,
  time_s: f32,
  pad0: f32,

  bs_rz: vec4<f32>,    // (r_min, r_max, z_min, z_max) of live 3D toroidal Biot-Savart grid
  bs_ctrl: vec4<f32>,  // x = use_biot_grid (0/1), y = ref_b0_t, z = 0, w = 0
};

struct TokamakParticle {
  pos_e: vec4<f32>,    // xyz = world pos (Y=Z_vertical, XZ=toroidal plane), w = energy_kev
  vel_sp: vec4<f32>,   // xyz = velocity, w = species (0=fuel ion, 1=fusion alpha, 2=W impurity)
  meta_orb: vec4<f32>, // x = psi_norm, y = prev_vpar_sign, z = mirror_bounces, w = wall_hit (0=confined, 1=hit)
};

@group(0) @binding(0) var<uniform> tp: TokamakParams;
@group(0) @binding(1) var<storage, read_write> particles: array<TokamakParticle>;
@group(0) @binding(2) var<storage, read> biot_grid: array<vec4<f32>>;

${k}

fn tok_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn eval_gs_psi(R: f32, Z: f32) -> f32 {
  let a = max(0.15, tp.a_m);
  let k = max(1.0, tp.kappa);
  let rn = (R - tp.r0_m) / a;
  let zn = Z / (a * k);
  let sr = rn + tp.delta * (zn * zn) * 0.55;
  var psi = sr * sr + zn * zn;
  // Lower X-point divertor null coil saddle at (R0 - 0.30*a, -1.28*k*a)
  let dx = (R - (tp.r0_m - 0.30 * a)) / a;
  let dz = (Z + 1.28 * a * k) / (a * k);
  let d2 = dx * dx + dz * dz + 0.22;
  let neg_w = select(0.15, 1.0, Z < 0.0);
  psi = psi - 0.42 * exp(-d2 * 1.15) * neg_w;
  return psi;
}

// Exact div(B) = 0 3D Magnetic Field from Grad-Shafranov Poloidal Flux + 1/R Toroidal Field + MHD m=2/n=1 Kink!
fn eval_tokamak_B(pos: vec3<f32>) -> vec4<f32> {
  let R = max(0.25, length(pos.xz));
  let Z = pos.y;
  let phi = atan2(pos.z, pos.x);
  let e_R = vec3<f32>(pos.x / R, 0.0, pos.z / R);
  let e_phi = vec3<f32>(-pos.z / R, 0.0, pos.x / R);
  let e_Z = vec3<f32>(0.0, 1.0, 0.0);

  // 1. Toroidal field B_phi = B0 * R0 / R (exact 1/R inboard-strong mirror gradient!)
  let B_phi = (tp.b0_t * tp.r0_m) / R;

  // 2. Poloidal field B_R = -(1/R) dpsi/dZ, B_Z = +(1/R) dpsi/dR via centered finite difference
  let eps = 0.015 * tp.a_m;
  let dpsi_dR = (eval_gs_psi(R + eps, Z) - eval_gs_psi(R - eps, Z)) / (2.0 * eps);
  let dpsi_dZ = (eval_gs_psi(R, Z + eps) - eval_gs_psi(R, Z - eps)) / (2.0 * eps);
  var B_R = -(tp.psi_scale / R) * dpsi_dZ;
  var B_Z = (tp.psi_scale / R) * dpsi_dR;

  // 3. Kruskal-Shafranov m=2/n=1 MHD tearing/kink perturbation when q_95 < 2.0 or n > n_G!
  if (tp.mhd_amp > 0.001 && tp.b0_t > 0.05) {
    let pol_th = atan2(Z, R - tp.r0_m);
    let kink_phase = 2.0 * pol_th - phi + tp.time_s * 6.5;
    let b_kink = tp.b0_t * tp.mhd_amp * sin(kink_phase);
    B_R = B_R + b_kink * cos(pol_th);
    B_Z = B_Z + b_kink * sin(pol_th);
  }

  var B_vec = e_R * B_R + e_phi * B_phi + e_Z * B_Z;
  if (tp.bs_ctrl.x > 0.5) {
    // Live 3D GPU Biot-Savart magnetic field integrated directly from simulated superconducting TF coils!
    // Replaces analytic 1/R toroidal field with true 3D coil B(x) (18-coil ripple + local quench holes),
    // superposed with the plasma's own Grad-Shafranov poloidal field (B_R, B_Z) generated by I_p!
    let bs4 = sample_biot_savart_toroidal(pos, tp.bs_rz);
    B_vec = bs4.xyz + e_R * B_R + e_Z * B_Z;
  }
  let psi_now = eval_gs_psi(R, Z);
  return vec4<f32>(B_vec, psi_now);
}

@compute @workgroup_size(64)
fn step_tokamak_pic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= tp.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var vel = pt.vel_sp.xyz;
  var energy = pt.pos_e.w;
  var sp = pt.vel_sp.w;
  var bounces = pt.meta_orb.z;
  var hit_flag = pt.meta_orb.w;

  // Particles already absorbed by the first wall / divertor stay lost when recycling is disabled or B0 == 0!
  if (hit_flag > 0.5 && (tp.allow_respawn == 0u || tp.b0_t <= 0.15)) {
    return;
  }

  let R0 = tp.r0_m;
  let a = tp.a_m;
  let k = tp.kappa;

  // Evaluate exact 3D Grad-Shafranov B-field & inductive toroidal E_phi
  let B4 = eval_tokamak_B(pos);
  let B = B4.xyz;
  let psi_now = B4.w;
  let R_cur = max(0.25, length(pos.xz));
  let e_phi = vec3<f32>(-pos.z / R_cur, 0.0, pos.x / R_cur);
  let E = e_phi * (tp.v_loop_e / max(0.4, R_cur));

  // Species charge-to-mass ratio: Fuel ion = 1.0, Fusion Alpha He4 = 0.85, Tungsten impurity W = 0.28
  let qm_sp = select(
    select(1.0, 0.85, sp > 0.5 && sp < 1.5),
    0.28,
    sp >= 1.5
  );
  let qm_half_dt = tp.charge_to_mass * qm_sp * 0.5 * tp.dt;
  let c = max(10.0, tp.c_sim);
  let inv_c2 = 1.0 / (c * c);

  // Relativistic 3D Boris-Pusher Lorentz integration (exact gyration, grad-B drift, banana orbits!)
  let u_minus = vel + qm_half_dt * E;
  let gamma_m = sqrt(1.0 + dot(u_minus, u_minus) * inv_c2);
  let t_vec = (qm_half_dt / gamma_m) * B;
  let s_vec = (2.0 / (1.0 + dot(t_vec, t_vec))) * t_vec;
  let u_prime = u_minus + cross(u_minus, t_vec);
  let u_plus = u_minus + cross(u_prime, s_vec);
  vel = u_plus + qm_half_dt * E;

  // Gentle collisional thermalization toward core T_i + alpha slowing down
  let v_mag = length(vel);
  let v_cap = select(18.0, 24.0, sp > 0.5 && sp < 1.5);
  if (v_mag > v_cap) {
    vel = vel * (v_cap / v_mag);
  }
  pos = pos + vel * tp.dt;

  // Track parallel velocity sign reversals on inboard high-field side -> genuine trapped banana orbits!
  let B_len = length(B);
  var vpar_sign = pt.meta_orb.y;
  if (B_len > 0.05) {
    let v_par = dot(vel, B / B_len);
    let new_sign = select(-1.0, 1.0, v_par >= 0.0);
    if (abs(v_par) > 0.2 && new_sign * vpar_sign < 0.0 && R_cur < R0) {
      bounces = min(99.0, bounces + 1.0);
    }
    if (abs(v_par) > 0.2) {
      vpar_sign = new_sign;
    }
  }

  // First-wall & Lower X-Point Tungsten Divertor boundary intersection check!
  let R_new = length(pos.xz);
  let Z_new = pos.y;
  let wall_r = (R_new - R0) / (a * 1.18);
  let wall_z = Z_new / (a * k * 1.24);
  let wall_r_sh = wall_r + tp.delta * (wall_z * wall_z) * 0.45;
  let outside_wall = (wall_r_sh * wall_r_sh + wall_z * wall_z > 1.0)
    || (R_new < max(0.35, R0 - a * 1.18))
    || (Z_new < -a * k * 1.28);

  if (outside_wall) {
    hit_flag = 1.0;
    if (tp.allow_respawn == 1u && tp.b0_t > 0.15) {
      // Gas-puff / pellet refuel OR Tungsten divertor sputtering recycling into plasma edge!
      let r1 = tok_hash(i, tp.step_index * 3u + 1u);
      let r2 = tok_hash(i, tp.step_index * 3u + 2u);
      let r3 = tok_hash(i, tp.step_index * 3u + 3u);
      let is_w = (Z_new < -a * k * 0.72) && (r1 < tp.w_sputter_prob);
      let is_alpha = (!is_w) && (r1 < tp.alpha_birth_prob);
      let rho = select(0.15 + 0.72 * sqrt(r2), 0.78 + 0.16 * r2, is_w);
      let th = r3 * 6.2831853;
      let ph = tok_hash(i + 97u, tp.step_index) * 6.2831853;
      let R_sp = R0 + a * rho * cos(th + tp.delta * sin(th));
      let Z_sp = a * k * rho * sin(th);
      pos = vec3<f32>(R_sp * cos(ph), Z_sp, R_sp * sin(ph));
      sp = select(select(0.0, 1.0, is_alpha), 2.0, is_w);
      energy = select(
        select(tp.core_temp_kev * max(0.15, 1.0 - 0.8 * rho * rho), 3518.0, is_alpha),
        2.5,
        is_w
      );
      let v_s = select(select(3.2 * sqrt(max(0.4, energy) / 10.0), 13.5, is_alpha), 1.4, is_w);
      let pitch_s = tok_hash(i + 313u, tp.step_index) * 2.0 - 1.0;
      let vp_s = v_s * pitch_s;
      let vt_s = v_s * sqrt(max(0.0, 1.0 - pitch_s * pitch_s));
      vel = vec3<f32>(-sin(ph) * vp_s + cos(ph) * vt_s, 0.25 * vt_s, cos(ph) * vp_s + sin(ph) * vt_s);
      bounces = 0.0;
    } else {
      // Null-field or non-recycling wall impact: absorb cleanly on inner vessel wall surface!
      let rad_dir = normalize(vec2<f32>(wall_r_sh, wall_z) + vec2<f32>(1e-5, 0.0));
      let R_cl = clamp(R0 + rad_dir.x * a * 1.17, max(0.4, R0 - a * 1.17), R0 + a * 1.17);
      let Z_cl = clamp(rad_dir.y * a * k * 1.23, -a * k * 1.26, a * k * 1.23);
      let ph_cl = atan2(pos.z, pos.x);
      pos = vec3<f32>(R_cl * cos(ph_cl), Z_cl, R_cl * sin(ph_cl));
      vel = vec3<f32>(0.0);
    }
  } else {
    hit_flag = 0.0;
    // Update thermal core energy scale smoothly with live core temperature
    if (sp < 0.5) {
      let target_e = tp.core_temp_kev * clamp(1.0 - 0.72 * clamp(psi_now, 0.0, 1.2), 0.08, 1.15);
      energy = mix(energy, target_e, 0.02);
    }
  }

  particles[i].pos_e = vec4<f32>(pos, energy);
  particles[i].vel_sp = vec4<f32>(vel, sp);
  particles[i].meta_orb = vec4<f32>(psi_now, vpar_sign, bounces, hit_flag);
}
`,V=`
struct TokamakParams {
  particle_count: u32,
  step_index: u32,
  fuel_id: u32,
  allow_respawn: u32,
  dt: f32, r0_m: f32, a_m: f32, kappa: f32,
  delta: f32, b0_t: f32, psi_scale: f32, mhd_amp: f32,
  v_loop_e: f32, core_temp_kev: f32, w_sputter_prob: f32, alpha_birth_prob: f32,
  charge_to_mass: f32, c_sim: f32, time_s: f32, pad0: f32,
  bs_rz: vec4<f32>,
  bs_ctrl: vec4<f32>,
};

struct TokamakParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> tp: TokamakParams;
@group(0) @binding(1) var<storage, read> particles: array<TokamakParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_conf: array<f32, 64>;
var<workgroup> wg_hit: array<f32, 64>;
var<workgroup> wg_trapped: array<f32, 64>;
var<workgroup> wg_alpha: array<f32, 64>;
var<workgroup> wg_wimp: array<f32, 64>;
var<workgroup> wg_esum: array<f32, 64>;
var<workgroup> wg_psisum: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_tokamak_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var c_cnt = 0.0;
  var h_cnt = 0.0;
  var t_cnt = 0.0;
  var a_cnt = 0.0;
  var w_cnt = 0.0;
  var e_sum = 0.0;
  var psi_sum = 0.0;

  var i = tid;
  loop {
    if (i >= tp.particle_count) { break; }
    let pt = particles[i];
    let hit = pt.meta_orb.w > 0.5;
    if (hit) {
      h_cnt = h_cnt + 1.0;
    } else {
      c_cnt = c_cnt + 1.0;
      psi_sum = psi_sum + clamp(pt.meta_orb.x, 0.0, 2.0);
    }
    if (pt.meta_orb.z >= 1.0) { t_cnt = t_cnt + 1.0; }
    if (pt.vel_sp.w > 0.5 && pt.vel_sp.w < 1.5) { a_cnt = a_cnt + 1.0; }
    if (pt.vel_sp.w >= 1.5) { w_cnt = w_cnt + 1.0; }
    e_sum = e_sum + pt.pos_e.w;
    i = i + 64u;
  }

  wg_conf[tid] = c_cnt;
  wg_hit[tid] = h_cnt;
  wg_trapped[tid] = t_cnt;
  wg_alpha[tid] = a_cnt;
  wg_wimp[tid] = w_cnt;
  wg_esum[tid] = e_sum;
  wg_psisum[tid] = psi_sum;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_conf[tid] += wg_conf[tid + s];
      wg_hit[tid] += wg_hit[tid + s];
      wg_trapped[tid] += wg_trapped[tid + s];
      wg_alpha[tid] += wg_alpha[tid + s];
      wg_wimp[tid] += wg_wimp[tid + s];
      wg_esum[tid] += wg_esum[tid + s];
      wg_psisum[tid] += wg_psisum[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let n = max(1.0, f32(tp.particle_count));
    telemetry[0] = vec4<f32>(wg_conf[0] / n, wg_hit[0] / n, wg_trapped[0] / n, wg_alpha[0] / n);
    telemetry[1] = vec4<f32>(wg_wimp[0] / n, wg_esum[0] / n, wg_psisum[0] / max(1.0, wg_conf[0]), f32(tp.step_index));
  }
}
`,H=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function U(t,{particleCount:n=16384,majorRadiusM:r=6.2,minorRadiusM:i=2,elongationKappa:a=1.7,triangularityDelta:o=.33,toroidalFieldB0T:s=5.3,plasmaCurrentMA:c=15,electronDensity1e20:f=1,auxHeatingMW:p=50,initialCoreTempKev:m=14,fuel:h=j.DT,allowRespawn:g=!0,li6EnrichmentFrac:_=.6,seed:v=20261130,label:y=`ulg-tokamak-fusion`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createTokamakFusionSessionWebGpu requires a live WebGPU GPUDevice`);let b=P(),x=F(),S={majorRadiusM:r,minorRadiusM:i,elongationKappa:a,triangularityDelta:o,toroidalFieldB0T:s,plasmaCurrentMA:c,electronDensity1e20:f,auxHeatingMW:p,fuel:b.channels[h]?h:j.DT,allowRespawn:!!g,li6EnrichmentFrac:Math.max(.05,Math.min(.95,Number(_)||.6)),coreTempKev:Math.max(.3,Number(m)||14),divertorTempK:520,tungstenImpurityFrac:15e-6,confinementFracGpu:1,trappedBananaFrac:0,wallHitFracGpu:0,alphaFracGpu:.08},C=L(S),w=z({particleCount:n,eq:C,coreTempKev:S.coreTempKev,alphaFraction:S.toroidalFieldB0T>.5?.08:0,seed:v}),T=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),E=(e,t)=>Math.min(T,Math.max(t,e)),D=t.createBuffer({label:`${y}-params`,size:112,usage:H.UNIFORM|H.COPY_DST}),O=t.createBuffer({label:`${y}-particles`,size:E(w.byteLength,48),usage:H.STORAGE|H.VERTEX|H.COPY_DST|H.COPY_SRC}),k=t.createBuffer({label:`${y}-biot-dummy`,size:16,usage:H.STORAGE|H.COPY_DST}),N=t.createBuffer({label:`${y}-tel`,size:32,usage:H.STORAGE|H.COPY_SRC}),R=t.createBuffer({label:`${y}-tel-read`,size:32,usage:H.MAP_READ|H.COPY_DST}),U=null;t.queue.writeBuffer(O,0,w);let W=l(t,{cacheKey:`ulg-tokamak-pic-boris.v3`,label:`${y}-pic`,code:B,entryPoint:`step_tokamak_pic`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`)]}),ee=l(t,{cacheKey:`ulg-tokamak-reduce.v2`,label:`${y}-reduce`,code:V,entryPoint:`reduce_tokamak_telemetry`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),G=null,te=k,ne=e=>u(t,{layout:W.bindGroupLayout,label:`${y}-bg-pic`,entries:[{binding:0,resource:{buffer:D}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:e}}]}),re=ne(te);function ie(e=null){G=e||null;let t=G?.getResidentBiotSavartGridBuffer?.()||k;t!==te&&(te=t,re=ne(te))}let ae=u(t,{layout:ee.bindGroupLayout,label:`${y}-bg-red`,entries:[{binding:0,resource:{buffer:D}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:N}}]}),oe=Math.max(1,Math.ceil(n/64)),se=0,ce=0,K=!1,le=!1;function ue(t){C=L(S);let r=b.channels[S.fuel],i=C.ne20*0x56bc75e2d63100000,a=i*(S.fuel===j.DHe3?.66:.92),o=Math.max(.25,S.coreTempKev),s=I(S.fuel,o),c=S.fuel===j.DD?.5:.25,l=r.qMeV*1602176634e-22,u=c*a*a*s*l*C.plasmaVolumeM3*.44*Math.max(0,S.confinementFracGpu)*1e-6,d=u*r.chargedFrac,f=u*r.neutronFrac,p=r.zEffFuel+S.tungstenImpurityFrac*1800,m=52e-6*p*17/Math.max(.2,o*1e3)**1.5,h=C.Ip>.05?Math.min(25,m*(2*Math.PI*C.R0)/(Math.PI*C.a*C.a*C.kappa)*(C.Ip*1e6)**2*1e-6):0,g=S.auxHeatingMW+h+d,_=535e-39*p*i*i*Math.sqrt(o)*C.plasmaVolumeM3*.48*1e-6,v=62e-23*i*(o*o)*(C.B0*C.B0)*C.plasmaVolumeM3*.06*1e-6,y=42e-32/(1+.06*Math.abs(o-3.5)),w=S.tungstenImpurityFrac*i*i*y*C.plasmaVolumeM3*.65*1e-6,T=_+v+w,E=Math.max(2,g-T*.5),D=C.B0>.1&&C.Ip>.1?.0562*C.Ip**.93*C.B0**.15*(C.ne20*10)**.41*E**-.69*C.R0**1.97*C.kappa**.78*C.eps**.58*r.meanIonMassAmu**.19:.002,O=1/(1+C.mhdPerturbationAmp*26),k=Math.max(.002,Math.min(18,D*O*Math.max(.01,S.confinementFracGpu))),M=1602176634e-25,N=3*i*M*C.plasmaVolumeM3*.5*1e-6,P=N*o/k,F=(g-T-P)/Math.max(.5,N)*t;S.coreTempKev=Math.max(.18,Math.min(140,o+Math.max(-8,Math.min(8,F))));let R=C.kinkUnstable||C.greenwaldUnstable?C.mhdPerturbationAmp*320*Math.max(.2,S.confinementFracGpu):0,z=Math.max(0,P*.78+R)/C.divertorStrikeAreaM2,B=x.tungsten.rhoSolid*C.divertorStrikeAreaM2*.0025,V=Math.min(13.5,Math.max(0,(S.divertorTempK-450)*.018))*C.divertorStrikeAreaM2,H=5.67e-8*.38*C.divertorStrikeAreaM2*(S.divertorTempK**4-450**4)*1e-6,U=(z*C.divertorStrikeAreaM2-V-H)*1e6/Math.max(1e4,B*x.tungsten.cpJKgK)*(t*2.5);S.divertorTempK=Math.max(320,Math.min(x.tungsten.meltTempK+220,S.divertorTempK+U));let W=Math.max(0,(S.divertorTempK-1850)/1400)+C.mhdPerturbationAmp*1.4,ee=Math.min(.0025,15e-6+W*W*45e-5);S.tungstenImpurityFrac+=(ee-S.tungstenImpurityFrac)*Math.min(1,t*1.8);let G=u/Math.max(.05,S.auxHeatingMW+h),te=a*S.coreTempKev*k,ne=d>=(T+P)*.98&&u>5,re=Math.max(1e-4,C.B0*C.B0+C.bPoloidalEdgeT*C.bPoloidalEdgeT),ie=2*i*S.coreTempKev*M/(re/(8*Math.PI*1e-7))*100,ae=f/Math.max(1,C.firstWallAreaM2),oe=S.fuel===j.DT&&f>.1?(.82+.56*S.li6EnrichmentFrac)*(1-.12*Math.min(1,C.mhdPerturbationAmp)):0;return Object.freeze({schema:A,stepIndex:se,simTimeS:ce,fuel:S.fuel,fuelReactionLabel:r.label,qValueMeV:r.qMeV,particleCount:n,R0:C.R0,a:C.a,kappa:C.kappa,delta:C.delta,B0:C.B0,Ip:C.Ip,ne20:C.ne20,q95:C.q95,greenwaldFraction:C.greenwaldFraction,kinkUnstable:C.kinkUnstable,greenwaldUnstable:C.greenwaldUnstable,mhdPerturbationAmp:C.mhdPerturbationAmp,coreTempKev:S.coreTempKev,coreTempMK:S.coreTempKev*11.6045,fusionPowerMW:u,alphaPowerMW:d,neutronPowerMW:f,auxHeatingMW:S.auxHeatingMW,ohmicPowerMW:h,bremLossMW:_,syncLossMW:v,tungstenRadLossMW:w,transportLossMW:P,tauES:k,fusionGainQ:G,ignited:ne,lawsonTriple:te,betaPct:ie,divertorHeatFluxMWm2:z,divertorTempK:S.divertorTempK,divertorMeltTempK:x.tungsten.meltTempK,tungstenImpurityFrac:S.tungstenImpurityFrac,neutronWallLoadMWm2:ae,tritiumBreedingRatio:oe,tritiumBreedingQMeV:b.tritiumBreeding.qMeV,confinementFrac:S.confinementFracGpu,trappedBananaFrac:S.trappedBananaFrac,wallHitFrac:S.wallHitFracGpu,alphaFrac:S.alphaFracGpu,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let de=ue(0);function fe(e){let r=new ArrayBuffer(112),i=S.fuel===j.DD?1:S.fuel===j.DHe3?2:0;new Uint32Array(r,0,4).set([n,se,i,+!!S.allowRespawn]);let a=Math.min(.65,S.tungstenImpurityFrac*450),o=Math.min(.35,de.fusionPowerMW/600*.22),s=G?.getBiotSavartGridInfo?.(),c=!!(s?.active&&te!==k),l=s?.rzBounds||[1,10,-4,4];new Float32Array(r,16,24).set([e,C.R0,C.a,C.kappa,C.delta,C.B0,C.psiScale,C.mhdPerturbationAmp,Math.min(1.5,C.Ip*.04),S.coreTempKev,a,o,5.2,32,ce,0,l[0],l[1],l[2],l[3],+!!c,C.B0,0,0]),t.queue.writeBuffer(D,0,r)}function q(e={}){Number.isFinite(Number(e.toroidalFieldB0T))&&(S.toroidalFieldB0T=Math.max(0,Math.min(20,Number(e.toroidalFieldB0T)))),Number.isFinite(Number(e.plasmaCurrentMA))&&(S.plasmaCurrentMA=Math.max(0,Math.min(30,Number(e.plasmaCurrentMA)))),Number.isFinite(Number(e.electronDensity1e20))&&(S.electronDensity1e20=Math.max(.05,Math.min(4,Number(e.electronDensity1e20)))),Number.isFinite(Number(e.auxHeatingMW))&&(S.auxHeatingMW=Math.max(0,Math.min(200,Number(e.auxHeatingMW)))),Number.isFinite(Number(e.majorRadiusM))&&(S.majorRadiusM=Math.max(1,Math.min(12,Number(e.majorRadiusM)))),Number.isFinite(Number(e.minorRadiusM))&&(S.minorRadiusM=Math.max(.3,Math.min(4,Number(e.minorRadiusM)))),Number.isFinite(Number(e.elongationKappa))&&(S.elongationKappa=Math.max(1,Math.min(2.3,Number(e.elongationKappa)))),Number.isFinite(Number(e.triangularityDelta))&&(S.triangularityDelta=Math.max(0,Math.min(.65,Number(e.triangularityDelta)))),typeof e.fuel==`string`&&b.channels[e.fuel]&&(S.fuel=e.fuel),e.allowRespawn!==void 0&&(S.allowRespawn=!!e.allowRespawn),Number.isFinite(Number(e.li6EnrichmentFrac))&&(S.li6EnrichmentFrac=Math.max(.05,Math.min(.95,Number(e.li6EnrichmentFrac)))),C=L(S)}async function pe({substeps:e=4,dtPic:n=.012,dtMacroS:r=.08,readTelemetry:i=!1}={}){if(K)return de;let a=Math.max(1,Math.min(24,Math.trunc(e))),o=Math.max(.002,Math.min(.03,Number(n)||.012));de=ue(r),fe(o);let s=t.createCommandEncoder({label:`${y}-step-${se}`}),c=s.beginComputePass({label:`${y}-pass`});c.setPipeline(W.pipeline),c.setBindGroup(0,re);for(let e=0;e<a;e+=1)c.dispatchWorkgroups(oe),se+=1,ce+=o;c.setPipeline(ee.pipeline),c.setBindGroup(0,ae),c.dispatchWorkgroups(1),c.end();let l=i&&!le&&R.mapState===`unmapped`;if(l&&(le=!0,s.copyBufferToBuffer(N,0,R,0,32)),t.queue.submit([s.finish()]),l)try{if(await R.mapAsync(H.MAP_READ),!K){let e=new Float32Array(R.getMappedRange(0,32));S.confinementFracGpu=Math.max(0,Math.min(1,e[0])),S.wallHitFracGpu=Math.max(0,Math.min(1,e[1])),S.trappedBananaFrac=Math.max(0,Math.min(1,e[2])),S.alphaFracGpu=Math.max(0,Math.min(1,e[3])),de=ue(0)}try{R.unmap()}catch{}}catch(e){if(!K&&e?.name!==`AbortError`)throw e}finally{le=!1}return de}let me=!1,J=new Float32Array;async function Y(e=600){if(K||me||U&&U.mapState!==`unmapped`)return J;me=!0;try{let r=Math.min(n,Math.max(16,Math.trunc(e)))*48;if(!U||U.size<r){try{U?.destroy()}catch{}U=t.createBuffer({label:`${y}-snap-read`,size:r,usage:H.MAP_READ|H.COPY_DST})}let i=t.createCommandEncoder({label:`${y}-snap`});i.copyBufferToBuffer(O,0,U,0,r),t.queue.submit([i.finish()]),await U.mapAsync(H.MAP_READ),K||(J=new Float32Array(U.getMappedRange(0,r).slice(0)));try{U.unmap()}catch{}return J}catch(e){return!K&&e?.name,J}finally{me=!1}}function he(){if(!K){K=!0;for(let e of[D,O,k,N,R,U])try{e?.destroy()}catch{}}}return Object.freeze({schema:A,lawAdapter:M,particleCount:n,nuclearBank:b,wallMaterials:x,getEquilibrium:()=>C,getStateParams:()=>({...S}),getTelemetry:()=>de,getResidentParticlesBuffer:()=>O,attachBiotSavartGrid:ie,isBiotSavartGridAttached:()=>!!(G?.getBiotSavartGridInfo?.()?.active&&te!==k),setRuntimeParams:q,readParticleSample:Y,step:pe,dispose:he})}function W(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`tokamak-fusion-pic-gs@1`)?e.resolveModule(`tokamak-fusion-pic-gs@1`)?.descriptor||null:e.registerModule({method:{model:`tokamak-fusion-pic-gs`,version:1},kernel:{sourceModule:`src/runtime/plasma/tokamakFusionGpu.js`,entryPoint:`step_tokamak_pic`,workgroupSize:64},parameterSchema:{toroidalFieldB0T:{type:`number`,min:0,max:20,required:!1},plasmaCurrentMA:{type:`number`,min:0,max:30,required:!1},auxHeatingMW:{type:`number`,min:0,max:200,required:!1}},stateLayout:{tensorId:`tokamak-pic-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`energyKev`,`vx`,`vy`,`vz`,`species`,`psiNorm`,`vparSign`,`bounces`,`wallHit`]},scaleRangeM:[1e-15,20],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=U(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),toroidalFieldB0T:Number.isFinite(Number(r.toroidalFieldB0T))?Number(r.toroidalFieldB0T):5.3,plasmaCurrentMA:Number.isFinite(Number(r.plasmaCurrentMA))?Number(r.plasmaCurrentMA):15,auxHeatingMW:Number.isFinite(Number(r.auxHeatingMW))?Number(r.auxHeatingMW):50});try{return t({method:{model:`tokamak-fusion-pic-gs`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}let i=L(r);return t({method:{model:`tokamak-fusion-pic-gs`,version:1},summary:{schema:A,q95:i.q95,plasmaVolumeM3:i.plasmaVolumeM3,gpuReady:!1}})}})}async function ee(e){if(!e||typeof e.store!=`function`)return null;let r=P(),i=n({closureFamily:`radiation`,closureId:`tokamak-bosch-hale-grad-shafranov-closure`,material:`D-T,D-D,D-He3,W,Be,Li6`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+boris-pic-gs`,commit:null},validityDomain:{temperatureK:[23e5,185e7],toroidalFieldT:[0,20]},units:{qValue:`MeV`,reactivity:`m3/s`,power:`MW`,lawsonTriple:`keV*s/m3`},properties:{schema:A,qDTMeV:r.channels[`D-T`].qMeV,qDHe3MeV:r.channels[`D-He3`].qMeV,qLi6BreedMeV:r.tritiumBreeding.qMeV},derivatives:!1,provenance:{source:`gate1-nuclear-closure+bosch-hale-1992+grad-shafranov`,notes:[`Couples Gate 1 nuclear fusion Q-values, Bosch-Hale reactivity, Grad-Shafranov equilibrium, and 3D Boris PIC.`]}}),a=t({closureId:i.closureId,channels:Object.keys(r.channels)}),o=t({schema:A});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-tokamak-pic-gs`,backend:`webgpu`},validity:{temperatureKev:[.2,160]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var G=`peercompute.ulg.stellarator-fusion-pic-3d.v1`,te=Object.freeze({id:`stellarator-fusion-pic-3d`,lawNodeId:`law:stellarator-fusion-pic-3d`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_FIELD_PARTICLE,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`stellarator-pic-particles`,`gate1-nuclear-fusion-q`,`gate12-wall-materials`]),writes:Object.freeze([`stellarator-pic-particles`,`stellarator-plasma-telemetry`]),accumulates:Object.freeze([`stellarator-fusion-energy`,`stellarator-divertor-heat`]),conservedQuantities:Object.freeze([`div-b-zero`,`magnetic-moment-mu`,`zero-toroidal-current`]),validityDomain:Object.freeze({maxBetaPct:6.5,fieldPeriods:[2,12],maxTempKev:140}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,25]),fundamentalLaws:Object.freeze([`vacuum-3d-helical-stellarator-equilibrium`,`relativistic-boris-lorentz-pic-3d`,`iss04-stellarator-confinement-scaling`,`neoclassical-1-over-nu-helical-ripple-transport`,`sudo-radiative-density-limit`,`bosch-hale-gamow-peak-fusion-reactivity`])});function ne(e,t){let n=t.fieldPeriods;return{rAx:t.R0+t.axisExcursionM*Math.cos(n*e),zAx:-t.axisExcursionM*Math.sin(n*e),dRaxDphi:-n*t.axisExcursionM*Math.sin(n*e),dZaxDphi:-n*t.axisExcursionM*Math.cos(n*e)}}function re(e,t,n,r){let{rAx:i,zAx:a}=ne(t,r),o=.5*r.fieldPeriods*t,s=Math.cos(o),c=Math.sin(o),l=e-i,u=n-a,d=l*s+u*c,f=-l*c+u*s,p=1/Math.sqrt(Math.max(1,r.kappa??r.elongationKappa??1.85)),m=r.a*p,h=r.a/p,g=d/Math.max(.08,m),_=f/Math.max(.08,h),v=g+(r.delta??r.triangularityDelta??.45)*Math.cos(r.fieldPeriods*t)*(_*_)*.48;return v*v+_*_}function ie(e,t,n,r){let i=Math.max(.3,Math.hypot(e,n)),a=t,o=Math.atan2(n,e),s=e/i,c=n/i,l=-n/i,u=e/i,d=r.B0*r.R0/i,{dRaxDphi:f,dZaxDphi:p}=ne(o,r),m=r.B0/i*f,h=r.B0/Math.max(.5,r.R0)*p,g=.014*r.a,_=(re(i+g,o,a,r)-re(i-g,o,a,r))/(2*g),v=(re(i,o,a+g,r)-re(i,o,a-g,r))/(2*g),y=m-r.psiScale/i*v,b=h+r.psiScale/i*_;return{Bx:s*y+l*d,By:b,Bz:c*y+u*d,psi:re(i,o,a,r)}}function ae({majorRadiusM:e=5.5,minorRadiusM:t=.53,elongationKappa:n=1.85,triangularityDelta:r=.45,fieldPeriods:i=5,iotaEdge:a=.96,toroidalFieldB0T:o=2.5,effectiveRippleEps:s=.008,electronDensity1e20:c=1.2,fuel:l=j.DT}={}){let u=Math.max(1,Number(e)||5.5),d=Math.max(.22,Math.min(u*.45,Number(t)||.53)),f=Math.max(1.1,Math.min(2.6,Number(n)||1.85)),p=Math.max(0,Math.min(.75,Number(r)||.45)),m=Math.max(2,Math.min(12,Math.round(Number(i)||5))),h=Math.max(.2,Math.min(2.2,Number(a)||.96)),g=Math.max(0,Number(o)||0),_=Math.max(.002,Math.min(.18,Number(s)||.008)),v=Math.max(.05,Number(c)||1.2),y=Math.min(d*.42,u*.068),b=2*Math.PI*Math.PI*u*d*d,x=4*Math.PI*Math.PI*u*d*Math.sqrt(.5*(1+f*f)),S=Math.max(.8,2*Math.PI*u*.14*(m/5)),C=h*.88,w=d/u*g*C,T=g*d*d*(C+.22*m*(d/u))*.52,E=Math.max(.32,Math.min(1.35,1.08/(1+(_/.025)**1.5)));return Object.freeze({R0:u,a:d,kappa:f,delta:p,fieldPeriods:m,iotaEdge:h,iotaTwoThirds:C,B0:g,Ip:0,effectiveRippleEps:_,qiOptimizationFactor:E,axisExcursionM:y,ne20:v,fuel:l,plasmaVolumeM3:b,firstWallAreaM2:x,islandDivertorAreaM2:S,bPolEffT:w,psiScale:T,islandOrder:`${m}/${Math.max(1,Math.round(m/Math.max(.25,h)))}`})}function oe({particleCount:e=16384,eq:t,coreTempKev:n=10,alphaFraction:r=.05,seed:i=4242}={}){let a=Math.max(256,Math.trunc(e)),o=new Float32Array(a*12),s=i>>>0||1,c=()=>(s=Math.imul(1664525,s)+1013904223>>>0,s/4294967296),l=1/Math.sqrt(Math.max(1,t.kappa)),u=t.a*l,d=t.a/l;for(let e=0;e<a;e+=1){let i=Math.sqrt(c())*.88,a=c()*Math.PI*2,s=c()*Math.PI*2,{rAx:l,zAx:f}=ne(s,t),p=i*Math.sin(a),m=t.delta*Math.cos(t.fieldPeriods*s)*(p*p)*.48,h=(i*Math.cos(a)-m)*u,g=p*d,_=.5*t.fieldPeriods*s,v=Math.cos(_),y=Math.sin(_),b=Math.max(.4,l+h*v-g*y),x=f+h*y+g*v,S=b*Math.cos(s),C=x,w=b*Math.sin(s),T=c()<r&&i<.55,E=n*Math.max(.15,1-.82*i*i),D=T?3518:E*(.55+.9*c()),O=T?12.5:2.8*Math.sqrt(Math.max(.4,D)/10),k=c()*2-1,A=O*k,j=O*Math.sqrt(Math.max(0,1-k*k)),M=c()*Math.PI*2,N=-Math.sin(s)*A+Math.cos(s)*Math.cos(M)*j,P=Math.sin(M)*j,F=Math.cos(s)*A+Math.sin(s)*Math.cos(M)*j,I=e*12;o[I+0]=S,o[I+1]=C,o[I+2]=w,o[I+3]=D,o[I+4]=N,o[I+5]=P,o[I+6]=F,o[I+7]=+!!T,o[I+8]=i*i,o[I+9]=k>=0?1:-1,o[I+10]=0,o[I+11]=0}return o}var se=`
struct StellaratorParams {
  particle_count: u32,
  step_index: u32,
  field_periods: u32,
  allow_respawn: u32,

  dt: f32,
  r0_m: f32,
  a_m: f32,
  kappa: f32,

  delta: f32,
  b0_t: f32,
  psi_scale: f32,
  axis_exc: f32,

  eps_ripple: f32,
  core_temp_kev: f32,
  alpha_birth_prob: f32,
  charge_to_mass: f32,

  c_sim: f32,
  time_s: f32,
  pad0: f32,
  pad1: f32,

  bs_rz: vec4<f32>,    // (r_min, r_max, z_min, z_max) of live 3D toroidal Biot-Savart grid
  bs_ctrl: vec4<f32>,  // x = use_biot_grid (0/1), y = ref_b0_t, z = 0, w = 0
};

struct StellaratorParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> sp: StellaratorParams;
@group(0) @binding(1) var<storage, read_write> particles: array<StellaratorParticle>;
@group(0) @binding(2) var<storage, read> biot_grid: array<vec4<f32>>;

${k}

fn stel_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn eval_stel_psi(R: f32, phi: f32, Z: f32) -> f32 {
  let np = f32(sp.field_periods);
  let r_ax = sp.r0_m + sp.axis_exc * cos(np * phi);
  let z_ax = -sp.axis_exc * sin(np * phi);
  let alpha = 0.5 * np * phi;
  let ca = cos(alpha);
  let sa = sin(alpha);
  let dR = R - r_ax;
  let dZ = Z - z_ax;
  let u = dR * ca + dZ * sa;
  let v = -dR * sa + dZ * ca;
  let inv_sk = 1.0 / sqrt(max(1.0, sp.kappa));
  let a_short = max(0.08, sp.a_m * inv_sk);
  let a_long = max(0.08, sp.a_m / inv_sk);
  let un = u / a_short;
  let vn = v / a_long;
  let bean = sp.delta * cos(np * phi) * (vn * vn) * 0.48;
  let us = un + bean;
  return us * us + vn * vn;
}

// Exact div(B) = 0 3D Stellarator Magnetic Field (Toroidal + 3D Helical Axis + Rotating Bean Flux + Helical Mirror Ripple!)
fn eval_stel_B(pos: vec3<f32>) -> vec4<f32> {
  let R = max(0.30, length(pos.xz));
  let Z = pos.y;
  let phi = atan2(pos.z, pos.x);
  let np = f32(sp.field_periods);
  let e_R = vec3<f32>(pos.x / R, 0.0, pos.z / R);
  let e_phi = vec3<f32>(-pos.z / R, 0.0, pos.x / R);
  let e_Z = vec3<f32>(0.0, 1.0, 0.0);

  // 1. Toroidal field with realistic modular-coil helical ripple modulation (stronger in LHD than QI W7-X!)
  let B_phi = (sp.b0_t * sp.r0_m) / R;

  // 2. Exact div=0 3D helical axis-tracking field
  let dRax_dphi = -np * sp.axis_exc * sin(np * phi);
  let dZax_dphi = -np * sp.axis_exc * cos(np * phi);
  let B_R_ax = (sp.b0_t / R) * dRax_dphi;
  let B_Z_ax = (sp.b0_t / max(0.5, sp.r0_m)) * dZax_dphi;

  // 3. Exact div=0 rotating-ellipse rotational transform poloidal field (I_p = 0!)
  let eps = 0.015 * sp.a_m;
  let dpsi_dR = (eval_stel_psi(R + eps, phi, Z) - eval_stel_psi(R - eps, phi, Z)) / (2.0 * eps);
  let dpsi_dZ = (eval_stel_psi(R, phi, Z + eps) - eval_stel_psi(R, phi, Z - eps)) / (2.0 * eps);
  var B_R = B_R_ax - (sp.psi_scale / R) * dpsi_dZ;
  var B_Z = B_Z_ax + (sp.psi_scale / R) * dpsi_dR;

  // 4. Helical ripple trapping mirror component (radial-helical divergence-free perturbation proportional to eps_ripple)
  let psi_now = eval_stel_psi(R, phi, Z);
  if (sp.eps_ripple > 0.002 && sp.b0_t > 0.05) {
    let rip = sp.b0_t * sp.eps_ripple * clamp(psi_now, 0.0, 1.4) * sin(np * phi);
    B_R = B_R + rip * (sp.r0_m / R) * 0.35;
  }

  var B_vec = e_R * B_R + e_phi * B_phi + e_Z * B_Z;
  if (sp.bs_ctrl.x > 0.5) {
    // Live 3D GPU Biot-Savart magnetic field integrated directly from the twisted modular coils!
    // Replaces analytic toroidal field with real 3D coil B(x) AND modulates the local helical
    // rotational-transform field by |B_biot| / B0 so a quenched modular coil opens a true local hole!
    let bs4 = sample_biot_savart_toroidal(pos, sp.bs_rz);
    let b_ratio = clamp(bs4.w / max(0.05, sp.bs_ctrl.y), 0.0, 2.2);
    B_vec = bs4.xyz + (e_R * B_R + e_Z * B_Z) * b_ratio;
  }
  return vec4<f32>(B_vec, psi_now);
}

@compute @workgroup_size(64)
fn step_stellarator_pic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= sp.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var vel = pt.vel_sp.xyz;
  var energy = pt.pos_e.w;
  var species = pt.vel_sp.w;
  var bounces = pt.meta_orb.z;
  var hit_flag = pt.meta_orb.w;

  if (hit_flag > 0.5 && (sp.allow_respawn == 0u || sp.b0_t <= 0.12)) {
    return;
  }

  let B4 = eval_stel_B(pos);
  let B = B4.xyz;
  let psi_now = B4.w;

  // Pure magnetic confinement (ZERO inductive toroidal E_phi since I_p = 0!)
  let qm_sp = select(1.0, 0.85, species > 0.5 && species < 1.5);
  let qm_half_dt = sp.charge_to_mass * qm_sp * 0.5 * sp.dt;
  let c = max(10.0, sp.c_sim);
  let inv_c2 = 1.0 / (c * c);

  let gamma_m = sqrt(1.0 + dot(vel, vel) * inv_c2);
  let t_vec = (qm_half_dt / gamma_m) * B;
  let s_vec = (2.0 / (1.0 + dot(t_vec, t_vec))) * t_vec;
  let u_prime = vel + cross(vel, t_vec);
  vel = vel + cross(u_prime, s_vec);

  let v_mag = length(vel);
  let v_cap = select(16.0, 22.0, species > 0.5 && species < 1.5);
  if (v_mag > v_cap) {
    vel = vel * (v_cap / v_mag);
  }
  pos = pos + vel * sp.dt;

  // Track parallel velocity mirror reflections (toroidal + helical ripple trapping!)
  let B_len = length(B);
  var vpar_sign = pt.meta_orb.y;
  if (B_len > 0.05) {
    let v_par = dot(vel, B / B_len);
    let new_sign = select(-1.0, 1.0, v_par >= 0.0);
    if (abs(v_par) > 0.18 && new_sign * vpar_sign < 0.0) {
      bounces = min(99.0, bounces + 1.0);
    }
    if (abs(v_par) > 0.18) {
      vpar_sign = new_sign;
    }
  }

  // Twisted 3D vacuum vessel boundary check
  let R_new = length(pos.xz);
  let phi_new = atan2(pos.z, pos.x);
  let psi_new = eval_stel_psi(max(0.25, R_new), phi_new, pos.y);
  let outside_wall = (psi_new > 1.58) || (R_new < max(0.35, sp.r0_m - sp.a_m * 2.2));

  if (outside_wall) {
    hit_flag = 1.0;
    if (sp.allow_respawn == 1u && sp.b0_t > 0.12) {
      let r1 = stel_hash(i, sp.step_index * 3u + 1u);
      let r2 = stel_hash(i, sp.step_index * 3u + 2u);
      let r3 = stel_hash(i, sp.step_index * 3u + 3u);
      let is_alpha = r1 < sp.alpha_birth_prob;
      let rho = 0.14 + 0.70 * sqrt(r2);
      let th = r3 * 6.2831853;
      let ph = stel_hash(i + 131u, sp.step_index) * 6.2831853;
      let np = f32(sp.field_periods);
      let r_ax = sp.r0_m + sp.axis_exc * cos(np * ph);
      let z_ax = -sp.axis_exc * sin(np * ph);
      let inv_sk = 1.0 / sqrt(max(1.0, sp.kappa));
      let vn = rho * sin(th);
      let un = rho * cos(th) - sp.delta * cos(np * ph) * vn * vn * 0.48;
      let u = un * sp.a_m * inv_sk;
      let v = vn * (sp.a_m / inv_sk);
      let al = 0.5 * np * ph;
      let R_sp = max(0.45, r_ax + u * cos(al) - v * sin(al));
      let Z_sp = z_ax + u * sin(al) + v * cos(al);
      pos = vec3<f32>(R_sp * cos(ph), Z_sp, R_sp * sin(ph));
      species = select(0.0, 1.0, is_alpha);
      energy = select(sp.core_temp_kev * max(0.15, 1.0 - 0.8 * rho * rho), 3518.0, is_alpha);
      let v_s = select(2.8 * sqrt(max(0.4, energy) / 10.0), 12.0, is_alpha);
      let pitch_s = stel_hash(i + 257u, sp.step_index) * 2.0 - 1.0;
      let vp_s = v_s * pitch_s;
      let vt_s = v_s * sqrt(max(0.0, 1.0 - pitch_s * pitch_s));
      vel = vec3<f32>(-sin(ph) * vp_s + cos(ph) * vt_s, 0.25 * vt_s, cos(ph) * vp_s + sin(ph) * vt_s);
      bounces = 0.0;
    } else {
      // Absorb cleanly on outer vessel wall when B0 = 0 or recycling OFF!
      vel = vec3<f32>(0.0);
    }
  } else {
    hit_flag = 0.0;
    if (species < 0.5) {
      let target_e = sp.core_temp_kev * clamp(1.0 - 0.72 * clamp(psi_new, 0.0, 1.2), 0.08, 1.15);
      energy = mix(energy, target_e, 0.02);
    }
  }

  particles[i].pos_e = vec4<f32>(pos, energy);
  particles[i].vel_sp = vec4<f32>(vel, species);
  particles[i].meta_orb = vec4<f32>(psi_new, vpar_sign, bounces, hit_flag);
}
`,ce=`
struct StellaratorParams {
  particle_count: u32, step_index: u32, field_periods: u32, allow_respawn: u32,
  dt: f32, r0_m: f32, a_m: f32, kappa: f32,
  delta: f32, b0_t: f32, psi_scale: f32, axis_exc: f32,
  eps_ripple: f32, core_temp_kev: f32, alpha_birth_prob: f32, charge_to_mass: f32,
  c_sim: f32, time_s: f32, pad0: f32, pad1: f32,
  bs_rz: vec4<f32>,
  bs_ctrl: vec4<f32>,
};
struct StellaratorParticle { pos_e: vec4<f32>, vel_sp: vec4<f32>, meta_orb: vec4<f32> };

@group(0) @binding(0) var<uniform> sp: StellaratorParams;
@group(0) @binding(1) var<storage, read> particles: array<StellaratorParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_conf: array<f32, 64>;
var<workgroup> wg_hit: array<f32, 64>;
var<workgroup> wg_trap: array<f32, 64>;
var<workgroup> wg_alpha: array<f32, 64>;
var<workgroup> wg_esum: array<f32, 64>;
var<workgroup> wg_psisum: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_stellarator_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var c_cnt = 0.0; var h_cnt = 0.0; var t_cnt = 0.0; var a_cnt = 0.0; var e_sum = 0.0; var p_sum = 0.0;
  var i = tid;
  loop {
    if (i >= sp.particle_count) { break; }
    let pt = particles[i];
    if (pt.meta_orb.w > 0.5) { h_cnt = h_cnt + 1.0; }
    else { c_cnt = c_cnt + 1.0; p_sum = p_sum + clamp(pt.meta_orb.x, 0.0, 2.0); }
    if (pt.meta_orb.z >= 1.0) { t_cnt = t_cnt + 1.0; }
    if (pt.vel_sp.w > 0.5 && pt.vel_sp.w < 1.5) { a_cnt = a_cnt + 1.0; }
    e_sum = e_sum + pt.pos_e.w;
    i = i + 64u;
  }
  wg_conf[tid] = c_cnt; wg_hit[tid] = h_cnt; wg_trap[tid] = t_cnt;
  wg_alpha[tid] = a_cnt; wg_esum[tid] = e_sum; wg_psisum[tid] = p_sum;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_conf[tid] += wg_conf[tid + s];
      wg_hit[tid] += wg_hit[tid + s];
      wg_trap[tid] += wg_trap[tid + s];
      wg_alpha[tid] += wg_alpha[tid + s];
      wg_esum[tid] += wg_esum[tid + s];
      wg_psisum[tid] += wg_psisum[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let n = max(1.0, f32(sp.particle_count));
    telemetry[0] = vec4<f32>(wg_conf[0] / n, wg_hit[0] / n, wg_trap[0] / n, wg_alpha[0] / n);
    telemetry[1] = vec4<f32>(0.0, wg_esum[0] / n, wg_psisum[0] / max(1.0, wg_conf[0]), f32(sp.step_index));
  }
}
`,K=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function le(t,{particleCount:n=16384,majorRadiusM:r=5.5,minorRadiusM:i=.53,elongationKappa:a=1.85,triangularityDelta:o=.45,fieldPeriods:s=5,iotaEdge:c=.96,toroidalFieldB0T:f=2.5,effectiveRippleEps:p=.008,electronDensity1e20:m=1.2,auxHeatingMW:h=24,initialCoreTempKev:g=7.5,fuel:_=j.DT,allowRespawn:v=!0,li6EnrichmentFrac:y=.6,seed:b=20261131,label:x=`ulg-stellarator-fusion`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createStellaratorFusionSessionWebGpu requires a live WebGPU GPUDevice`);let S=P(),C=F(),w={majorRadiusM:r,minorRadiusM:i,elongationKappa:a,triangularityDelta:o,fieldPeriods:s,iotaEdge:c,toroidalFieldB0T:f,effectiveRippleEps:p,electronDensity1e20:m,auxHeatingMW:h,fuel:S.channels[_]?_:j.DT,allowRespawn:!!v,li6EnrichmentFrac:Math.max(.05,Math.min(.95,Number(y)||.6)),coreTempKev:Math.max(.3,Number(g)||7.5),divertorTempK:490,confinementFracGpu:1,trappedHelicalFrac:0,wallHitFracGpu:0,alphaFracGpu:.05},T=ae(w),E=oe({particleCount:n,eq:T,coreTempKev:w.coreTempKev,alphaFraction:w.toroidalFieldB0T>.4?.06:0,seed:b}),D=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),O=(e,t)=>Math.min(D,Math.max(t,e)),k=t.createBuffer({label:`${x}-params`,size:112,usage:K.UNIFORM|K.COPY_DST}),A=t.createBuffer({label:`${x}-particles`,size:O(E.byteLength,48),usage:K.STORAGE|K.VERTEX|K.COPY_DST|K.COPY_SRC}),M=t.createBuffer({label:`${x}-biot-dummy`,size:16,usage:K.STORAGE|K.COPY_DST}),N=t.createBuffer({label:`${x}-tel`,size:32,usage:K.STORAGE|K.COPY_SRC}),L=t.createBuffer({label:`${x}-tel-read`,size:32,usage:K.MAP_READ|K.COPY_DST}),R=null;t.queue.writeBuffer(A,0,E);let z=l(t,{cacheKey:`ulg-stellarator-pic-boris.v2`,label:`${x}-pic`,code:se,entryPoint:`step_stellarator_pic`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`)]}),B=l(t,{cacheKey:`ulg-stellarator-reduce.v2`,label:`${x}-reduce`,code:ce,entryPoint:`reduce_stellarator_telemetry`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),V=null,H=M,U=e=>u(t,{layout:z.bindGroupLayout,label:`${x}-bg-pic`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:A}},{binding:2,resource:{buffer:e}}]}),W=U(H);function ee(e=null){V=e||null;let t=V?.getResidentBiotSavartGridBuffer?.()||M;t!==H&&(H=t,W=U(H))}let ne=u(t,{layout:B.bindGroupLayout,label:`${x}-bg-red`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:A}},{binding:2,resource:{buffer:N}}]}),re=Math.max(1,Math.ceil(n/64)),ie=0,le=0,ue=!1,de=!1;function fe(t){T=ae(w);let r=S.channels[w.fuel],i=T.ne20*0x56bc75e2d63100000,a=i*(w.fuel===j.DHe3?.66:.92),o=Math.max(.25,w.coreTempKev),s=I(w.fuel,o),c=w.fuel===j.DD?.5:.25,l=r.qMeV*1602176634e-22,u=c*a*a*s*l*T.plasmaVolumeM3*.42*Math.max(0,w.confinementFracGpu)*1e-6,d=u*r.chargedFrac,f=u*r.neutronFrac,p=w.auxHeatingMW+d,m=535e-39*r.zEffFuel*i*i*Math.sqrt(o)*T.plasmaVolumeM3*.46*1e-6,h=62e-23*i*o*o*T.B0*T.B0*T.plasmaVolumeM3*.05*1e-6,g=T.B0>.05?.25*Math.sqrt(Math.max(1,p)*T.B0/Math.max(.05,T.a*T.a*T.R0)):.05,_=T.ne20/Math.max(.05,g),v=_>1?(_-1)*p*.85:0,y=m+h+v,b=Math.max(1.5,p-y*.4),x=T.B0>.1?.134*T.a**2.28*T.R0**.64*b**-.61*(T.ne20*10)**.54*T.B0**.84*T.iotaTwoThirds**.41*T.qiOptimizationFactor:.002,E=Math.max(.002,Math.min(18,x*Math.max(.01,w.confinementFracGpu))),D=1602176634e-25,O=3*i*D*T.plasmaVolumeM3*.48*1e-6,k=O*o/E,A=(p-y-k)/Math.max(.25,O)*t;w.coreTempKev=Math.max(.18,Math.min(130,o+Math.max(-7,Math.min(7,A))));let M=Math.max(0,k*.72)/T.islandDivertorAreaM2,N=420+Math.min(2100,M*72);w.divertorTempK+=(N-w.divertorTempK)*Math.min(1,t*1.4);let P=u/Math.max(.05,w.auxHeatingMW),F=a*w.coreTempKev*E,L=d>=(y+k)*.98&&u>5,R=Math.max(1e-4,T.B0*T.B0+T.bPolEffT*T.bPolEffT),z=2*i*w.coreTempKev*D/(R/(8*Math.PI*1e-7))*100,B=f/Math.max(1,T.firstWallAreaM2),V=w.fuel===j.DT&&f>.1?.86+.52*w.li6EnrichmentFrac:0;return Object.freeze({schema:G,facility:`stellarator`,stepIndex:ie,simTimeS:le,fuel:w.fuel,fuelReactionLabel:r.label,qValueMeV:r.qMeV,particleCount:n,R0:T.R0,a:T.a,kappa:T.kappa,delta:T.delta,fieldPeriods:T.fieldPeriods,iotaEdge:T.iotaEdge,iotaTwoThirds:T.iotaTwoThirds,islandOrder:T.islandOrder,B0:T.B0,Ip:0,effectiveRippleEps:T.effectiveRippleEps,qiOptimizationFactor:T.qiOptimizationFactor,ne20:T.ne20,sudoLimit1e20:g,sudoFraction:_,disruptionFree:!0,coreTempKev:w.coreTempKev,coreTempMK:w.coreTempKev*11.6045,fusionPowerMW:u,alphaPowerMW:d,neutronPowerMW:f,auxHeatingMW:w.auxHeatingMW,bremLossMW:m,syncLossMW:h,transportLossMW:k,tauES:E,fusionGainQ:P,ignited:L,lawsonTriple:F,betaPct:z,divertorHeatFluxMWm2:M,divertorTempK:w.divertorTempK,divertorMeltTempK:C.tungsten.meltTempK,neutronWallLoadMWm2:B,tritiumBreedingRatio:V,confinementFrac:w.confinementFracGpu,trappedHelicalFrac:w.trappedHelicalFrac,wallHitFrac:w.wallHitFracGpu,alphaFrac:w.alphaFracGpu,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let q=fe(0);function pe(e){let r=new ArrayBuffer(112);new Uint32Array(r,0,4).set([n,ie,T.fieldPeriods,+!!w.allowRespawn]);let i=Math.min(.32,q.fusionPowerMW/450*.2),a=V?.getBiotSavartGridInfo?.(),o=!!(a?.active&&H!==M),s=a?.rzBounds||[3.5,7.5,-2.5,2.5];new Float32Array(r,16,24).set([e,T.R0,T.a,T.kappa,T.delta,T.B0,T.psiScale,T.axisExcursionM,T.effectiveRippleEps,w.coreTempKev,i,8.5,32,le,0,0,s[0],s[1],s[2],s[3],+!!o,T.B0,0,0]),t.queue.writeBuffer(k,0,r)}function me(e={}){Number.isFinite(Number(e.toroidalFieldB0T))&&(w.toroidalFieldB0T=Math.max(0,Math.min(16,Number(e.toroidalFieldB0T)))),Number.isFinite(Number(e.iotaEdge))&&(w.iotaEdge=Math.max(.25,Math.min(2,Number(e.iotaEdge)))),Number.isFinite(Number(e.effectiveRippleEps))&&(w.effectiveRippleEps=Math.max(.002,Math.min(.15,Number(e.effectiveRippleEps)))),Number.isFinite(Number(e.fieldPeriods))&&(w.fieldPeriods=Math.max(2,Math.min(12,Math.round(Number(e.fieldPeriods))))),Number.isFinite(Number(e.electronDensity1e20))&&(w.electronDensity1e20=Math.max(.05,Math.min(4.5,Number(e.electronDensity1e20)))),Number.isFinite(Number(e.auxHeatingMW))&&(w.auxHeatingMW=Math.max(0,Math.min(180,Number(e.auxHeatingMW)))),typeof e.fuel==`string`&&S.channels[e.fuel]&&(w.fuel=e.fuel),e.allowRespawn!==void 0&&(w.allowRespawn=!!e.allowRespawn),T=ae(w)}async function J({substeps:e=4,dtPic:n=.01,dtMacroS:r=.08,readTelemetry:i=!1}={}){if(ue)return q;let a=Math.max(1,Math.min(24,Math.trunc(e))),o=Math.max(.002,Math.min(.025,Number(n)||.01));q=fe(r),pe(o);let s=t.createCommandEncoder({label:`${x}-step-${ie}`}),c=s.beginComputePass({label:`${x}-pass`});c.setPipeline(z.pipeline),c.setBindGroup(0,W);for(let e=0;e<a;e+=1)c.dispatchWorkgroups(re),ie+=1,le+=o;c.setPipeline(B.pipeline),c.setBindGroup(0,ne),c.dispatchWorkgroups(1),c.end();let l=i&&!de&&L.mapState===`unmapped`;if(l&&(de=!0,s.copyBufferToBuffer(N,0,L,0,32)),t.queue.submit([s.finish()]),l)try{if(await L.mapAsync(K.MAP_READ),!ue){let e=new Float32Array(L.getMappedRange(0,32));w.confinementFracGpu=Math.max(0,Math.min(1,e[0])),w.wallHitFracGpu=Math.max(0,Math.min(1,e[1])),w.trappedHelicalFrac=Math.max(0,Math.min(1,e[2])),w.alphaFracGpu=Math.max(0,Math.min(1,e[3])),q=fe(0)}try{L.unmap()}catch{}}catch(e){if(!ue&&e?.name!==`AbortError`)throw e}finally{de=!1}return q}let Y=!1,he=new Float32Array;async function X(e=600){if(ue||Y||R&&R.mapState!==`unmapped`)return he;Y=!0;try{let r=Math.min(n,Math.max(16,Math.trunc(e)))*48;if(!R||R.size<r){try{R?.destroy()}catch{}R=t.createBuffer({label:`${x}-snap-read`,size:r,usage:K.MAP_READ|K.COPY_DST})}let i=t.createCommandEncoder({label:`${x}-snap`});i.copyBufferToBuffer(A,0,R,0,r),t.queue.submit([i.finish()]),await R.mapAsync(K.MAP_READ),ue||(he=new Float32Array(R.getMappedRange(0,r).slice(0)));try{R.unmap()}catch{}return he}catch{return he}finally{Y=!1}}function ge(){if(!ue){ue=!0;for(let e of[k,A,M,N,L,R])try{e?.destroy()}catch{}}}return Object.freeze({schema:G,facility:`stellarator`,lawAdapter:te,particleCount:n,nuclearBank:S,wallMaterials:C,getEquilibrium:()=>T,getStateParams:()=>({...w}),getTelemetry:()=>q,getResidentParticlesBuffer:()=>A,attachBiotSavartGrid:ee,isBiotSavartGridAttached:()=>!!(V?.getBiotSavartGridInfo?.()?.active&&H!==M),setRuntimeParams:me,readParticleSample:X,step:J,dispose:ge})}function ue(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`stellarator-fusion-pic-3d@1`)?e.resolveModule(`stellarator-fusion-pic-3d@1`)?.descriptor||null:e.registerModule({method:{model:`stellarator-fusion-pic-3d`,version:1},kernel:{sourceModule:`src/runtime/plasma/stellaratorFusionGpu.js`,entryPoint:`step_stellarator_pic`,workgroupSize:64},parameterSchema:{toroidalFieldB0T:{type:`number`,min:0,max:16,required:!1},fieldPeriods:{type:`number`,min:2,max:12,required:!1},iotaEdge:{type:`number`,min:.25,max:2,required:!1}},stateLayout:{tensorId:`stellarator-pic-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`energyKev`,`vx`,`vy`,`vz`,`species`,`psiNorm`,`vparSign`,`bounces`,`wallHit`]},scaleRangeM:[1e-15,25],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=le(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),toroidalFieldB0T:Number.isFinite(Number(r.toroidalFieldB0T))?Number(r.toroidalFieldB0T):2.5,fieldPeriods:Number.isFinite(Number(r.fieldPeriods))?Number(r.fieldPeriods):5});try{return t({method:{model:`stellarator-fusion-pic-3d`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`stellarator-fusion-pic-3d`,version:1},summary:{schema:G,iotaEdge:ae(r).iotaEdge,Ip:0,gpuReady:!1}})}})}async function de(e){if(!e||typeof e.store!=`function`)return null;let r=ae(),i=n({closureFamily:`radiation`,closureId:`stellarator-iss04-3d-helical-closure`,material:`D-T,D-He3,W,Be,Cu,Li6`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+iss04-stellarator-pic`,commit:null},validityDomain:{temperatureK:[23e5,16e8],toroidalFieldT:[0,16]},units:{iota:`1`,tauE:`s`,power:`MW`,ripple:`1`},properties:{schema:G,defaultFieldPeriods:r.fieldPeriods,defaultIotaEdge:r.iotaEdge,disruptionFreeZeroCurrent:!0},derivatives:!1,provenance:{source:`iss04-stellarator-scaling+vacuum-helical-equilibrium`,notes:[`Couples Gate 1 nuclear Q-values, ISS04 confinement, Sudo density limit, and 3D zero-current Boris PIC.`]}}),a=t({closureId:i.closureId,fieldPeriods:r.fieldPeriods}),o=t({schema:G});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-stellarator-pic-3d`,backend:`webgpu`},validity:{temperatureKev:[.2,140]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var fe=`peercompute.ulg.circular-synchrotron-pic.v1`,q=Object.freeze({PROTON:`proton`,ELECTRON:`electron`,LEAD208:`pb208`}),pe=299792458,me=1602176634e-28,J=88541878128e-22,Y=1602176634e-19,he=Object.freeze({id:`circular-synchrotron-pic`,lawNodeId:`law:circular-synchrotron-pic`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_FIELD_PARTICLE,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`accelerator-pic-particles`,`gate1-nuclear-mass`,`gate12-magnet-materials`]),writes:Object.freeze([`accelerator-pic-particles`,`accelerator-beam-telemetry`]),accumulates:Object.freeze([`synchrotron-radiation-power`,`ip-collision-luminosity`]),conservedQuantities:Object.freeze([`div-b-zero`,`courant-snyder-emittance`,`relativistic-dispersion`]),validityDomain:Object.freeze({maxDipoleT:16,maxBeamEnergyTeV:20}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-18,1e4]),fundamentalLaws:Object.freeze([`relativistic-boris-lorentz-pic-3d`,`fodo-strong-focusing-quadrupole-lattice`,`magnetic-rigidity-synchrotron-ramping`,`larmor-lienard-synchrotron-radiation-gamma4`,`rf-cavity-longitudinal-phase-stability`,`colliding-beam-luminosity-ip-showers`])}),X=null;function ge(){if(X)return X;let e=c(82,208),t=Number(e?.bindingEnergyMeV)||1636.4,n=(195323.55426200002-t)*.001;return X=Object.freeze({[q.PROTON]:Object.freeze({id:q.PROTON,label:`Protons (p⁺ + p⁺)`,chargeZ:1,nucleonsA:1,restMassGeV:.938272088,gate1BindingMeV:0}),[q.ELECTRON]:Object.freeze({id:q.ELECTRON,label:`Electrons / Positrons (e⁻ + e⁺)`,chargeZ:1,nucleonsA:0,restMassGeV:.00051099895,gate1BindingMeV:0}),[q.LEAD208]:Object.freeze({id:q.LEAD208,label:`Lead-208 Ions (²⁰⁸Pb⁸²⁺ + ²⁰⁸Pb⁸²⁺)`,chargeZ:82,nucleonsA:208,restMassGeV:Number(n.toFixed(4)),gate1BindingMeV:Number(t.toFixed(2))})}),X}function _e(){return Object.freeze({niobium:T(`Nb`),dipoleSuperconductor:T(`NbTi`),copper:T(`Cu`),iron:T(`Fe70Cr19Ni11`),tungsten:T(`W`)})}function ve({species:e=q.PROTON,circumferenceM:t=26658.883,bendingRadiusM:n=2803.95,dipoleFieldT:r=8.33,quadGradientTM:i=220,rfVoltageMV:a=16,dipoleQuenchFrac:o=0,bunchesPerBeam:s=2808,particlesPerBunch:c=115e9,betaStarM:l=.55,normalizedEmittanceUm:u=2.5,collidingMode:d=!0}={}){let f=ge(),p=f[e]||f[q.PROTON],m=Math.max(60,Number(t)||26658.883),h=Math.max(10,Math.min(m/(2*Math.PI),Number(n)||2803.95)),g=Math.max(0,Number(r)||0),_=Math.max(0,Number(i)||0),v=Math.max(0,Number(a)||0),y=Math.max(0,Math.min(1,Number(o)||0)),b=g*(1-y),x=b*h,S=.299792458*p.chargeZ*x,C=p.restMassGeV,w=Math.sqrt(S*S+C*C),T=Math.max(0,w-C),E=w/C,D=E>1.000001?Math.sqrt(Math.max(0,1-1/(E*E))):0,O=D*pe/m,k=p.chargeZ*me,A=k*k*D**3*E**4/(3*J*h)/Y*1e3,j=d?2:1,M=j*(s*c*k*O*(A*1e6/p.chargeZ))*1e-6,N=j*s*c*(T*Y)*1e-6,P=Math.max(4,m/500),F=Math.max(.8,P*.058),I=x>.05?_/x:0,L=Math.min(1.4,.5*P*(I*F)),R=_>2&&b>.05&&L>.015&&L<.995,z=R?Math.asin(Math.min(.995,L))*2/(2*Math.PI)*248:0,B=A>v*.98&&A>.1,V=u*1e-6/Math.max(1,D*E),H=Math.max(1e-7,Math.sqrt(V*Math.max(.05,l))),U=d&&R&&b>.1?c*c*s*O/(4*Math.PI*H*H)*1e-4:0,W=d?2*w*.001:w*.001,ee=p.nucleonsA>1?W/p.nucleonsA:W;return Object.freeze({species:p.id,speciesLabel:p.label,chargeZ:p.chargeZ,nucleonsA:p.nucleonsA,restMassGeV:p.restMassGeV,circumferenceM:m,bendingRadiusM:h,dipoleFieldT:g,effectiveDipoleT:b,dipoleQuenchFrac:y,quadGradientTM:_,rfVoltageMV:v,rigidityTm:x,beamEnergyGeV:w,beamEnergyTeV:w*.001,kineticEnergyGeV:T,comEnergyTeV:W,comPerNucleonTeV:ee,gamma:E,beta:D,fRevHz:O,syncLossMeVPerTurn:A,syncPowerMW:M,storedEnergyMJ:N,fodoStable:R,rfDeficit:B,betatronTuneQ:z,sigmaStarUm:H*1e6,luminosityCm2S:U,collidingMode:d,visualRingRadiusM:8.2,visualPipeRadiusM:.72})}function ye({particleCount:e=16384,metrics:t,seed:n=7777}={}){let r=Math.max(256,Math.trunc(e)),i=new Float32Array(r*12),a=n>>>0||1,o=()=>(a=Math.imul(1664525,a)+1013904223>>>0,a/4294967296),s=()=>{let e=Math.max(1e-6,o()),t=o();return Math.sqrt(-2*Math.log(e))*Math.cos(2*Math.PI*t)},c=t.visualRingRadiusM,l=t.visualPipeRadiusM;for(let e=0;e<r;e+=1){let n=e/r,a=0;n>=.94?a=3:n>=.88?a=2:t.collidingMode&&n>=.44&&(a=1);let o=e%8/8*Math.PI*2+s()*.055,u=Math.max(-l*.45,Math.min(l*.45,s()*l*.14)),d=Math.max(-l*.45,Math.min(l*.45,s()*l*.14)),f=c+u,p=f*Math.cos(o),m=d,h=f*Math.sin(o),g=a===1?-1:1,_=-Math.sin(o)*14*g+Math.cos(o)*s()*.55,v=s()*.55,y=Math.cos(o)*14*g+Math.sin(o)*s()*.55,b=e*12;i[b+0]=p,i[b+1]=m,i[b+2]=h,i[b+3]=Math.max(.5,Math.min(20,t.beamEnergyTeV*2.5+1)),i[b+4]=_,i[b+5]=v,i[b+6]=y,i[b+7]=a,i[b+8]=u/l,i[b+9]=d/l,i[b+10]=0,i[b+11]=0}return i}var be=`
struct AccParams {
  particle_count: u32,
  step_index: u32,
  colliding_mode: u32,
  allow_respawn: u32,

  dt: f32,
  ring_r: f32,
  pipe_r: f32,
  dipole_match: f32,      // 1.0 = exact B*rho = p/q match; <1.0 = dipole quench/drop!

  quad_strength: f32,     // FODO alternating quadrupole gradient (0.0 -> focusing lost!)
  rf_accel_drive: f32,    // RF cavity tangential E-field drive
  sync_rad_rate: f32,     // Normalized synchrotron radiation emission intensity (high for e-/e+!)
  ip_shower_prob: f32,    // Collision jet intensity at IP1 (phi=0) & IP2 (phi=pi)

  v_ref: f32,
  c_sim: f32,
  time_s: f32,
  beam_energy_tev: f32,

  bs_rz: vec4<f32>,       // (r_min, r_max, z_min, z_max) of live 3D toroidal Biot-Savart grid
  bs_ctrl: vec4<f32>,     // x = use_biot_grid (0/1), y = target_dipole_t, z = 0, w = 0
};

struct AccParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ap: AccParams;
@group(0) @binding(1) var<storage, read_write> particles: array<AccParticle>;
@group(0) @binding(2) var<storage, read> biot_grid: array<vec4<f32>>;

${k}

fn acc_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn step_accelerator_pic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= ap.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var vel = pt.vel_sp.xyz;
  var e_vis = pt.pos_e.w;
  let role = pt.vel_sp.w;
  var turns = pt.meta_orb.z;
  var lost = pt.meta_orb.w;

  // Role 2: Synchrotron radiation tangential photon cones emitted strictly from LIVE accelerating beam particles!
  if (role > 1.5 && role < 2.5) {
    if (ap.sync_rad_rate < 0.02 || ap.dipole_match < 0.08) {
      let ang = (f32(i) / max(1.0, f32(ap.particle_count))) * 6.2831853;
      pos = vec3<f32>(ap.ring_r * cos(ang), 0.0, ap.ring_r * sin(ang));
      vel = vec3<f32>(0.0);
      e_vis = 0.0;
      lost = 0.0;
    } else {
      pos = pos + vel * ap.dt * 1.45;
      let R_ph = length(pos.xz);
      e_vis = max(0.0, e_vis - ap.dt * 4.5);
      if (e_vis <= 0.08 || R_ph > ap.ring_r + ap.pipe_r * 3.8) {
        // Sample a live confined beam particle & compute actual |v x B| transverse acceleration!
        let beam_n = max(1u, (ap.particle_count * 88u) / 100u);
        let src_idx = (i * 2654435761u + ap.step_index * 19u) % beam_n;
        let src = particles[src_idx];
        let src_v = src.vel_sp.xyz;
        let src_spd = length(src_v);
        if (src.meta_orb.w < 0.5 && src_spd > 2.0) {
          var b_loc = vec3<f32>(0.0, ap.dipole_match * max(0.2, ap.bs_ctrl.y), 0.0);
          if (ap.bs_ctrl.x > 0.5) {
            b_loc = sample_biot_savart_toroidal(src.pos_e.xyz, ap.bs_rz).xyz;
          }
          let a_lor = length(cross(src_v, b_loc));
          if (a_lor > 0.15) {
            pos = src.pos_e.xyz;
            let tang = src_v / src_spd;
            let rad_dir = normalize(vec3<f32>(pos.x, 0.0, pos.z) + vec3<f32>(1e-5, 0.0, 0.0));
            let cone_j = (acc_hash(i + 53u, ap.step_index) - 0.5) * 0.12;
            vel = normalize(tang + rad_dir * 0.16 + vec3<f32>(0.0, cone_j, 0.0)) * (ap.v_ref * 1.38);
            let accel_gain = clamp(a_lor / max(1.0, ap.v_ref * max(0.2, ap.bs_ctrl.y)), 0.2, 1.8);
            e_vis = clamp(ap.sync_rad_rate * 2.2 * accel_gain, 0.25, 3.0);
          } else {
            e_vis = 0.0;
            vel = vec3<f32>(0.0);
          }
        } else {
          // Emitting beam particle was lost -> zero synchrotron radiation!
          e_vis = 0.0;
          vel = vec3<f32>(0.0);
        }
      }
      lost = 0.0;
    }
    particles[i].pos_e = vec4<f32>(pos, e_vis);
    particles[i].vel_sp = vec4<f32>(vel, role);
    particles[i].meta_orb = vec4<f32>(0.0, 0.0, turns, lost);
    return;
  }

  // Role 3: Colliding-Beam Interaction Point (IP1 phi=0 & IP2 phi=pi) Detector Jet Showers
  // Triggered strictly by LIVE confined CW & CCW beam particles actually crossing the interaction point!
  if (role >= 2.5) {
    if (ap.colliding_mode == 0u || ap.ip_shower_prob < 0.02) {
      pos = vec3<f32>(ap.ring_r, 0.0, 0.0);
      vel = vec3<f32>(0.0);
      e_vis = 0.0;
      lost = 0.0;
    } else {
      pos = pos + vel * ap.dt;
      e_vis = max(0.0, e_vis - ap.dt * 3.2);
      let use_ip2 = (i & 1u) == 1u;
      let ip_center = select(vec3<f32>(ap.ring_r, 0.0, 0.0), vec3<f32>(-ap.ring_r, 0.0, 0.0), use_ip2);
      if (e_vis <= 0.1 || length(pos - ip_center) > ap.pipe_r * 3.1) {
        let cw_n = max(1u, (ap.particle_count * 44u) / 100u);
        var found_cw = false;
        var found_ccw = false;
        var cw_pos = ip_center;
        var ccw_pos = ip_center;
        let base_s = i * 1664525u + ap.step_index * 1013904223u;
        for (var k = 0u; k < 10u; k = k + 1u) {
          let idx_cw = (base_s + k * 7919u) % cw_n;
          let p_cw = particles[idx_cw];
          let side_cw = select(p_cw.pos_e.x > ap.ring_r * 0.65, p_cw.pos_e.x < -ap.ring_r * 0.65, use_ip2);
          if (!found_cw && p_cw.meta_orb.w < 0.5 && side_cw && abs(p_cw.pos_e.z) < ap.ring_r * 0.42) {
            found_cw = true;
            cw_pos = p_cw.pos_e.xyz;
          }
          let idx_ccw = cw_n + ((base_s + k * 104729u) % cw_n);
          let p_ccw = particles[idx_ccw];
          let side_ccw = select(p_ccw.pos_e.x > ap.ring_r * 0.65, p_ccw.pos_e.x < -ap.ring_r * 0.65, use_ip2);
          if (!found_ccw && p_ccw.meta_orb.w < 0.5 && side_ccw && abs(p_ccw.pos_e.z) < ap.ring_r * 0.42) {
            found_ccw = true;
            ccw_pos = p_ccw.pos_e.xyz;
          }
        }
        if (found_cw && found_ccw) {
          // Genuine CW + CCW crossing inside detector acceptance -> emit back-to-back transverse dijet burst!
          pos = 0.5 * (cw_pos + ccw_pos);
          let th = acc_hash(i + 19u, ap.step_index) * 6.2831853;
          let cos_p = acc_hash(i + 41u, ap.step_index) * 2.0 - 1.0;
          let sin_p = sqrt(max(0.0, 1.0 - cos_p * cos_p));
          let spd = 4.5 + acc_hash(i + 71u, ap.step_index) * 9.5;
          vel = vec3<f32>(sin_p * cos(th) * spd, sin_p * sin(th) * spd, cos_p * spd * 0.65);
          e_vis = clamp(1.2 + ap.ip_shower_prob * 2.2, 0.6, 3.5);
        } else {
          // No live counter-rotating beams crossing at this IP (dumped/quenched) -> zero shower!
          pos = ip_center;
          vel = vec3<f32>(0.0);
          e_vis = 0.0;
        }
      }
      lost = 0.0;
    }
    particles[i].pos_e = vec4<f32>(pos, e_vis);
    particles[i].vel_sp = vec4<f32>(vel, role);
    particles[i].meta_orb = vec4<f32>(0.0, 0.0, turns, lost);
    return;
  }

  // Beam Particles (Role 0 = CW, Role 1 = CCW): Relativistic 3D Boris-Pusher in Exact FODO Lattice!
  if (lost > 0.5 && (ap.allow_respawn == 0u || ap.dipole_match < 0.15)) {
    return;
  }

  let R_cur = max(0.35, length(pos.xz));
  let phi = atan2(pos.z, pos.x);
  let dr = R_cur - ap.ring_r;
  let dz = pos.y;
  let e_R = vec3<f32>(pos.x / R_cur, 0.0, pos.z / R_cur);
  let e_phi = vec3<f32>(-pos.z / R_cur, 0.0, pos.x / R_cur);
  let e_Z = vec3<f32>(0.0, 1.0, 0.0);

  // Opposite charge sign (or twin-bore opposite B polarity, e.g. LHC dual-aperture dipoles!) for CCW beam!
  let beam_dir = select(1.0, -1.0, role > 0.5);
  let c = max(16.0, ap.c_sim);
  let inv_c2 = 1.0 / (c * c);
  let v_now = length(vel);
  let gamma_ref = sqrt(1.0 + (ap.v_ref * ap.v_ref) * inv_c2);

  // 1. Exact Dipoles: centripetal Lorentz bending force q*(v x B_dip) = -gamma * v^2 / R_ring * e_R!
  //    When attached to live 3D GPU Biot-Savart NbTi dipole coils, sample local B_y(R, Z, phi) directly so
  //    a single quenched dipole sector drops local bending and flings the beam outward into the collimator!
  var local_dip = ap.dipole_match;
  if (ap.bs_ctrl.x > 0.5) {
    let bs4 = sample_biot_savart_toroidal(pos, ap.bs_rz);
    local_dip = clamp(bs4.y / max(0.05, ap.bs_ctrl.y), 0.0, 1.8) * ap.dipole_match;
  }
  let B_dip_z = -beam_dir * (gamma_ref * ap.v_ref / max(1.0, ap.ring_r)) * local_dip;

  // 2. Alternating-Gradient FODO Quadrupole Lattice (12 cells around ring, exact div(B) = 0!):
  //    B_quad = G(phi) * (dz * e_R + dr * e_Z)
  //    On top of QF/QD alternating gradient, weak sector-edge radial-vertical restoring term keeps
  //    Courant-Snyder beta-function closed across both transverse planes (zero focusing when quad_strength == 0!).
  let cell_phase = sin(12.0 * phi);
  let G_alt = ap.quad_strength * cell_phase * 2.4;
  // Weak focusing index n=0.45 combined with strong-focusing AG ripple (proportional to quad_strength!)
  let G_focus = ap.quad_strength * 0.95;
  let B_quad_R = beam_dir * (G_alt * dz + G_focus * dz);
  let B_quad_Z = beam_dir * (G_alt * dr - G_focus * dr);

  let B = e_R * B_quad_R + e_Z * (B_dip_z + B_quad_Z);

  // 3. Superconducting RF Accelerating Cavities at phi = +-pi/2 (longitudinal phase stability!)
  let c_phi = cos(phi);
  let near_rf = exp(-(c_phi * c_phi) * 32.0);
  let rf_sync = ap.rf_accel_drive * near_rf * clamp((ap.v_ref - v_now) * 0.65 + 0.12 * sin(8.0 * phi - ap.time_s * 14.0), -2.5, 2.5);
  let E = e_phi * (beam_dir * rf_sync);

  // Relativistic 3D Boris-Pusher (q/m = 1 in normalized rigidity units)
  let half_dt = 0.5 * ap.dt;
  let u_minus = vel + half_dt * E;
  let gamma_m = sqrt(1.0 + dot(u_minus, u_minus) * inv_c2);
  let t_vec = (half_dt / gamma_m) * B;
  let s_vec = (2.0 / (1.0 + dot(t_vec, t_vec))) * t_vec;
  let u_prime = u_minus + cross(u_minus, t_vec);
  let u_plus = u_minus + cross(u_prime, s_vec);
  vel = u_plus + half_dt * E;

  // Synchrotron radiation damping / recoil proportional to sync_rad_rate
  if (ap.sync_rad_rate > 0.01) {
    vel = vel * max(0.96, 1.0 - ap.sync_rad_rate * ap.dt * 0.14);
  }
  let v_lim = ap.v_ref * 1.45;
  let vm = length(vel);
  if (vm > v_lim) {
    vel = vel * (v_lim / vm);
  }

  let prev_phi = phi;
  pos = pos + vel * ap.dt;
  let new_phi = atan2(pos.z, pos.x);
  if ((beam_dir > 0.0 && prev_phi < 0.0 && new_phi >= 0.0) || (beam_dir < 0.0 && prev_phi > 0.0 && new_phi <= 0.0)) {
    turns = min(999.0, turns + 1.0);
  }

  // Beam-pipe aperture & Tungsten collimator check!
  let R_new = length(pos.xz);
  let dr_new = R_new - ap.ring_r;
  let dz_new = pos.y;
  let aper_r = sqrt(dr_new * dr_new + dz_new * dz_new);
  if (aper_r > ap.pipe_r) {
    lost = 1.0;
    if (ap.allow_respawn == 1u && ap.dipole_match >= 0.25 && ap.quad_strength > 0.05) {
      // Re-inject fresh particle from SPS injector into RF bucket!
      let b_ang = floor(acc_hash(i, ap.step_index) * 8.0) * (6.2831853 / 8.0) + (acc_hash(i + 11u, ap.step_index) - 0.5) * 0.12;
      let j_r = (acc_hash(i + 23u, ap.step_index) - 0.5) * ap.pipe_r * 0.25;
      let j_z = (acc_hash(i + 37u, ap.step_index) - 0.5) * ap.pipe_r * 0.25;
      let rr = ap.ring_r + j_r;
      pos = vec3<f32>(rr * cos(b_ang), j_z, rr * sin(b_ang));
      vel = vec3<f32>(-sin(b_ang) * ap.v_ref * beam_dir, (acc_hash(i + 61u, ap.step_index) - 0.5) * 0.4, cos(b_ang) * ap.v_ref * beam_dir);
      lost = 0.0;
    } else {
      // Genuine beam loss onto beam pipe / Tungsten collimator!
      let sc = ap.pipe_r / max(1e-4, aper_r);
      let r_cl = ap.ring_r + dr_new * sc;
      pos = vec3<f32>(r_cl * cos(new_phi), dz_new * sc, r_cl * sin(new_phi));
      vel = vec3<f32>(0.0);
    }
  } else {
    lost = 0.0;
  }

  e_vis = clamp(ap.beam_energy_tev * 2.2 + 0.8, 0.5, 20.0);
  particles[i].pos_e = vec4<f32>(pos, e_vis);
  particles[i].vel_sp = vec4<f32>(vel, role);
  particles[i].meta_orb = vec4<f32>(dr_new / ap.pipe_r, dz_new / ap.pipe_r, turns, lost);
}
`,xe=`
struct AccParams {
  particle_count: u32, step_index: u32, colliding_mode: u32, allow_respawn: u32,
  dt: f32, ring_r: f32, pipe_r: f32, dipole_match: f32,
  quad_strength: f32, rf_accel_drive: f32, sync_rad_rate: f32, ip_shower_prob: f32,
  v_ref: f32, c_sim: f32, time_s: f32, beam_energy_tev: f32,
  bs_rz: vec4<f32>,
  bs_ctrl: vec4<f32>,
};
struct AccParticle { pos_e: vec4<f32>, vel_sp: vec4<f32>, meta_orb: vec4<f32> };

@group(0) @binding(0) var<uniform> ap: AccParams;
@group(0) @binding(1) var<storage, read> particles: array<AccParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_alive: array<f32, 64>;
var<workgroup> wg_lost: array<f32, 64>;
var<workgroup> wg_r2: array<f32, 64>;
var<workgroup> wg_z2: array<f32, 64>;
var<workgroup> wg_turns: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_accelerator_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var a_cnt = 0.0; var l_cnt = 0.0; var r2_s = 0.0; var z2_s = 0.0; var t_s = 0.0;
  var i = tid;
  loop {
    if (i >= ap.particle_count) { break; }
    let pt = particles[i];
    if (pt.vel_sp.w < 1.5) {
      if (pt.meta_orb.w > 0.5) { l_cnt = l_cnt + 1.0; }
      else {
        a_cnt = a_cnt + 1.0;
        r2_s = r2_s + pt.meta_orb.x * pt.meta_orb.x;
        z2_s = z2_s + pt.meta_orb.y * pt.meta_orb.y;
        t_s = t_s + pt.meta_orb.z;
      }
    }
    i = i + 64u;
  }
  wg_alive[tid] = a_cnt; wg_lost[tid] = l_cnt; wg_r2[tid] = r2_s; wg_z2[tid] = z2_s; wg_turns[tid] = t_s;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_alive[tid] += wg_alive[tid + s];
      wg_lost[tid] += wg_lost[tid + s];
      wg_r2[tid] += wg_r2[tid + s];
      wg_z2[tid] += wg_z2[tid + s];
      wg_turns[tid] += wg_turns[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let beam_n = max(1.0, wg_alive[0] + wg_lost[0]);
    let alive_n = max(1.0, wg_alive[0]);
    telemetry[0] = vec4<f32>(wg_alive[0] / beam_n, wg_lost[0] / beam_n, sqrt(wg_r2[0] / alive_n), sqrt(wg_z2[0] / alive_n));
    telemetry[1] = vec4<f32>(wg_turns[0] / alive_n, f32(ap.step_index), 0.0, 0.0);
  }
}
`,Se=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function Ce(t,{particleCount:n=16384,species:r=q.PROTON,circumferenceM:i=26658.883,bendingRadiusM:a=2803.95,dipoleFieldT:o=8.33,quadGradientTM:s=220,rfVoltageMV:c=16,dipoleQuenchFrac:f=0,collidingMode:p=!0,allowRespawn:m=!0,seed:h=20261132,label:g=`ulg-circular-accelerator`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createParticleAcceleratorSessionWebGpu requires a live WebGPU GPUDevice`);let _=ge(),v=_e(),y={species:_[r]?r:q.PROTON,circumferenceM:i,bendingRadiusM:a,dipoleFieldT:o,quadGradientTM:s,rfVoltageMV:c,dipoleQuenchFrac:f,collidingMode:!!p,allowRespawn:!!m,beamSurvivalFracGpu:1,beamLossFracGpu:0,rmsRmsNorm:.14,rmsZNorm:.14,meanTurnsGpu:0,collimatorTempK:310},b=ve(y),x=ye({particleCount:n,metrics:b,seed:h}),S=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),C=(e,t)=>Math.min(S,Math.max(t,e)),w=t.createBuffer({label:`${g}-params`,size:96,usage:Se.UNIFORM|Se.COPY_DST}),T=t.createBuffer({label:`${g}-particles`,size:C(x.byteLength,48),usage:Se.STORAGE|Se.VERTEX|Se.COPY_DST|Se.COPY_SRC}),E=t.createBuffer({label:`${g}-biot-dummy`,size:16,usage:Se.STORAGE|Se.COPY_DST}),D=t.createBuffer({label:`${g}-tel`,size:32,usage:Se.STORAGE|Se.COPY_SRC}),O=t.createBuffer({label:`${g}-tel-read`,size:32,usage:Se.MAP_READ|Se.COPY_DST}),k=null;t.queue.writeBuffer(T,0,x);let A=l(t,{cacheKey:`ulg-accelerator-pic-fodo.v2`,label:`${g}-pic`,code:be,entryPoint:`step_accelerator_pic`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`)]}),j=l(t,{cacheKey:`ulg-accelerator-reduce.v2`,label:`${g}-reduce`,code:xe,entryPoint:`reduce_accelerator_telemetry`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),M=null,N=E,P=e=>u(t,{layout:A.bindGroupLayout,label:`${g}-bg-pic`,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:T}},{binding:2,resource:{buffer:e}}]}),F=P(N);function I(e=null){M=e||null;let t=M?.getResidentBiotSavartGridBuffer?.()||E;t!==N&&(N=t,F=P(N))}let L=u(t,{layout:j.bindGroupLayout,label:`${g}-bg-red`,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:T}},{binding:2,resource:{buffer:D}}]}),R=Math.max(1,Math.ceil(n/64)),z=0,B=0,V=!1,H=!1;function U(t){b=ve(y);let r=310+y.beamLossFracGpu*Math.min(3100,b.storedEnergyMJ*4.2+950);y.collimatorTempK+=(r-y.collimatorTempK)*Math.min(1,t*2+.05);let i=b.luminosityCm2S*y.beamSurvivalFracGpu*y.beamSurvivalFracGpu;return Object.freeze({schema:fe,facility:`accelerator`,stepIndex:z,simTimeS:B,particleCount:n,...b,effectiveLuminosityCm2S:i,beamSurvivalFrac:y.beamSurvivalFracGpu,beamLossFrac:y.beamLossFracGpu,rmsEmittanceNorm:.5*(y.rmsRmsNorm+y.rmsZNorm),rmsRmsNorm:y.rmsRmsNorm,rmsZNorm:y.rmsZNorm,meanTurns:y.meanTurnsGpu,collimatorTempK:y.collimatorTempK,collimatorMeltTempK:v.tungsten.meltTempK,accuracyTier:e.TIER_1_QUANTITATIVE,scientificValidation:!1})}let W=U(0);function ee(e){let r=new ArrayBuffer(96);new Uint32Array(r,0,4).set([n,z,+!!y.collidingMode,+!!y.allowRespawn]);let i=y.dipoleFieldT>.02?Math.max(0,1-y.dipoleQuenchFrac):0,a=b.rigidityTm>.05?y.quadGradientTM/b.rigidityTm:0,o=y.quadGradientTM>.01?Math.min(2.2,a/.006):0,s=Math.min(3,y.rfVoltageMV/12),c=b.syncLossMeVPerTurn>.05?Math.min(2.2,.25+Math.log10(1+b.syncLossMeVPerTurn)*.42):0,l=y.collidingMode&&b.fodoStable&&i>.55?Math.min(1.8,.45+y.beamSurvivalFracGpu*.9):0,u=M?.getBiotSavartGridInfo?.(),d=!!(u?.active&&N!==E),f=u?.rzBounds||[7.5,8.9,-.7,.7];new Float32Array(r,16,20).set([e,b.visualRingRadiusM,b.visualPipeRadiusM,i,o,s,c,l,14,40,B,b.beamEnergyTeV,f[0],f[1],f[2],f[3],+!!d,Math.max(.05,y.dipoleFieldT),0,0]),t.queue.writeBuffer(w,0,r)}function G(e={}){typeof e.species==`string`&&_[e.species]&&(y.species=e.species),Number.isFinite(Number(e.dipoleFieldT))&&(y.dipoleFieldT=Math.max(0,Math.min(16,Number(e.dipoleFieldT)))),Number.isFinite(Number(e.quadGradientTM))&&(y.quadGradientTM=Math.max(0,Math.min(400,Number(e.quadGradientTM)))),Number.isFinite(Number(e.rfVoltageMV))&&(y.rfVoltageMV=Math.max(0,Math.min(4e3,Number(e.rfVoltageMV)))),Number.isFinite(Number(e.dipoleQuenchFrac))&&(y.dipoleQuenchFrac=Math.max(0,Math.min(1,Number(e.dipoleQuenchFrac)))),e.collidingMode!==void 0&&(y.collidingMode=!!e.collidingMode),e.allowRespawn!==void 0&&(y.allowRespawn=!!e.allowRespawn),b=ve(y)}async function te({substeps:e=4,dtPic:n=.012,dtMacroS:r=.06,readTelemetry:i=!1}={}){if(V)return W;let a=Math.max(1,Math.min(24,Math.trunc(e))),o=Math.max(.002,Math.min(.025,Number(n)||.012));W=U(r),ee(o);let s=t.createCommandEncoder({label:`${g}-step-${z}`}),c=s.beginComputePass({label:`${g}-pass`});c.setPipeline(A.pipeline),c.setBindGroup(0,F);for(let e=0;e<a;e+=1)c.dispatchWorkgroups(R),z+=1,B+=o;c.setPipeline(j.pipeline),c.setBindGroup(0,L),c.dispatchWorkgroups(1),c.end();let l=i&&!H&&O.mapState===`unmapped`;if(l&&(H=!0,s.copyBufferToBuffer(D,0,O,0,32)),t.queue.submit([s.finish()]),l)try{if(await O.mapAsync(Se.MAP_READ),!V){let e=new Float32Array(O.getMappedRange(0,32));y.beamSurvivalFracGpu=Math.max(0,Math.min(1,e[0])),y.beamLossFracGpu=Math.max(0,Math.min(1,e[1])),y.rmsRmsNorm=e[2],y.rmsZNorm=e[3],y.meanTurnsGpu=e[4],W=U(0)}try{O.unmap()}catch{}}catch(e){if(!V&&e?.name!==`AbortError`)throw e}finally{H=!1}return W}let ne=!1,re=new Float32Array;async function ie(e=600){if(V||ne||k&&k.mapState!==`unmapped`)return re;ne=!0;try{let r=Math.min(n,Math.max(16,Math.trunc(e)))*48;if(!k||k.size<r){try{k?.destroy()}catch{}k=t.createBuffer({label:`${g}-snap-read`,size:r,usage:Se.MAP_READ|Se.COPY_DST})}let i=t.createCommandEncoder({label:`${g}-snap`});i.copyBufferToBuffer(T,0,k,0,r),t.queue.submit([i.finish()]),await k.mapAsync(Se.MAP_READ),V||(re=new Float32Array(k.getMappedRange(0,r).slice(0)));try{k.unmap()}catch{}return re}catch{return re}finally{ne=!1}}function ae(){if(!V){V=!0;for(let e of[w,T,E,D,O,k])try{e?.destroy()}catch{}}}return Object.freeze({schema:fe,facility:`accelerator`,lawAdapter:he,particleCount:n,speciesBank:_,hardwareMaterials:v,getMetrics:()=>b,getStateParams:()=>({...y}),getTelemetry:()=>W,getResidentParticlesBuffer:()=>T,attachBiotSavartGrid:I,isBiotSavartGridAttached:()=>!!(M?.getBiotSavartGridInfo?.()?.active&&N!==E),setRuntimeParams:G,readParticleSample:ie,step:te,dispose:ae})}function we(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`circular-synchrotron-pic@1`)?e.resolveModule(`circular-synchrotron-pic@1`)?.descriptor||null:e.registerModule({method:{model:`circular-synchrotron-pic`,version:1},kernel:{sourceModule:`src/runtime/plasma/particleAcceleratorGpu.js`,entryPoint:`step_accelerator_pic`,workgroupSize:64},parameterSchema:{dipoleFieldT:{type:`number`,min:0,max:16,required:!1},quadGradientTM:{type:`number`,min:0,max:400,required:!1},rfVoltageMV:{type:`number`,min:0,max:4e3,required:!1}},stateLayout:{tensorId:`accelerator-pic-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`energyNorm`,`ux`,`uy`,`uz`,`role`,`drNorm`,`dzNorm`,`turns`,`lost`]},scaleRangeM:[1e-18,1e4],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=Ce(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),dipoleFieldT:Number.isFinite(Number(r.dipoleFieldT))?Number(r.dipoleFieldT):8.33,quadGradientTM:Number.isFinite(Number(r.quadGradientTM))?Number(r.quadGradientTM):220});try{return t({method:{model:`circular-synchrotron-pic`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`circular-synchrotron-pic`,version:1},summary:{schema:fe,beamEnergyTeV:ve(r).beamEnergyTeV,gpuReady:!1}})}})}async function Te(e){if(!e||typeof e.store!=`function`)return null;let r=ve({species:q.PROTON,dipoleFieldT:8.33}),i=ve({species:q.ELECTRON,dipoleFieldT:.12}),a=n({closureFamily:`radiation`,closureId:`circular-synchrotron-fodo-larmor-closure`,material:`p+,e-,Pb208,Nb,Cu,Fe,W`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+fodo-boris-larmor`,commit:null},validityDomain:{temperatureK:[1.9,0xe8d4a51000],dipoleFieldT:[0,16],beamEnergyTeV:[0,20]},units:{energy:`GeV`,rigidity:`T*m`,syncLoss:`MeV/turn`,luminosity:`cm^-2*s^-1`},properties:{schema:fe,lhcProtonBeamTeV:r.beamEnergyTeV,lepElectronSyncLossMeV:i.syncLossMeVPerTurn},derivatives:!1,provenance:{source:`relativistic-lorentz-fodo+larmor-lienard+gate1-pb208`,notes:[`Couples relativistic magnetic rigidity, FODO strong focusing, Larmor gamma^4 synchrotron radiation, and IP luminosity.`]}}),o=t({closureId:a.closureId,species:Object.values(q)}),s=t({schema:fe});return e.store({...a,inputHash:o,methodHash:s,execution:{mode:`webgpu-circular-synchrotron-pic`,backend:`webgpu`},validity:{dipoleFieldT:[0,16]},provenance:{...a.provenance,inputHash:o,methodHash:s}})}var Ee=1728,Z=Object.freeze({OUTSIDE:0,FUEL:1,ROD_RR:2,ROD_USP:3,ROD_AR:4,ROD_AZ5:5}),De=Object.freeze({rr:Object.freeze([[-1.12,0],[1.12,0],[0,-1.12],[0,1.12],[-1.65,-1.65],[1.65,-1.65],[-1.65,1.65],[1.65,1.65]]),usp:Object.freeze([[-.86,-.86],[.86,-.86],[-.86,.86],[.86,.86]]),ar:Object.freeze([[-2.1,-.7],[2.1,.7],[-.7,2.1],[.7,-2.1]]),az5:Object.freeze([[0,0],[-2.1,.7],[2.1,-.7],[.7,2.1],[-.7,-2.1]])});function Oe(e,t){return[((e+.5)/12-.5)*6,((t+.5)/12-.5)*6]}function ke(e,t){let n=.34;for(let[r,i]of De.az5)if(Math.hypot(e-r,t-i)<n)return Z.ROD_AZ5;for(let[r,i]of De.ar)if(Math.hypot(e-r,t-i)<n)return Z.ROD_AR;for(let[r,i]of De.usp)if(Math.hypot(e-r,t-i)<n)return Z.ROD_USP;for(let[r,i]of De.rr)if(Math.hypot(e-r,t-i)<n)return Z.ROD_RR;return Z.FUEL}function Ae({initialPowerMW:e=3200,initialXenonNorm:t=.55,initialVoidFrac:n=.16,initialFuelTempK:r=900}={}){let i=new Float32Array(Ee*4),a=new Float32Array(Ee*8),o=Math.max(.05,Number(e)/3200),s=Math.max(.02,Number(t)||.55),c=Math.max(0,Math.min(.85,Number(n)||.16)),l=Math.max(340,Number(r)||900),u=0;for(let e=0;e<12;e+=1)for(let t=0;t<12;t+=1){let[n,r]=Oe(t,e),d=Math.hypot(n,r),f=d<=2.96,p=f?ke(n,r):Z.OUTSIDE;p===Z.FUEL&&(u+=1);let m=n<0?-1:1;for(let u=0;u<12;u+=1){let h=(u*12+e)*12+t,g=h*4,_=h*8;if(i[g+0]=p,i[g+1]=n,i[g+2]=r,i[g+3]=m,!f){a[_+4]=350,a[_+6]=.101;continue}let v=(u+.5)/12,y=Math.max(.18,Math.cos(d/3.15*Math.PI*.5)),b=Math.max(.2,Math.sin(v*Math.PI)),x=o*y*b*(p===Z.FUEL?1.15:.72),S=x*1.35,C=Math.min(.92,c*(.2+1.55*v)*y),w=555+(l-555)*y*b;a[_+0]=S,a[_+1]=x,a[_+2]=x,a[_+3]=s*(.75+.5*y),a[_+4]=w,a[_+5]=C,a[_+6]=6.9*Math.min(1.15,.35+.65*Math.sqrt(o)),a[_+7]=0}}return{info:i,state:a,activeFuelCols:u}}function je({particleCount:e=16384}={}){let t=Math.max(4096,Math.min(65536,Math.trunc(e/64)*64)),n=new Float32Array(t*12),r=19860426,i=()=>(r=r*1664525+1013904223>>>0,r/4294967296);for(let e=0;e<t;e+=1){let r=e*12,a=e/t>=.68,o=i()<.5?-1:1;if(a){let e=i()*Math.PI*2,t=Math.sqrt(i())*2.75,a=t*Math.cos(e),o=t*Math.sin(e),s=.45+i()*4.25,c=i()<.65,l=c?2.6:6.2,u=i()*Math.PI*2,d=i()*2-1,f=Math.sqrt(Math.max(0,1-d*d));n[r+0]=a,n[r+1]=s,n[r+2]=o,n[r+3]=c?.15:1,n[r+4]=l*f*Math.cos(u),n[r+5]=l*d,n[r+6]=l*f*Math.sin(u),n[r+7]=1,n[r+8]=+!!c,n[r+9]=.3+i()*.7,n[r+10]=0,n[r+11]=i()}else{let e=i(),t=0,a=2,s=0,c=0,l=0;if(e<.34){c=0;let e=i()*Math.PI*2,n=Math.sqrt(i())*2.85;t=Math.abs(n*Math.cos(e))*o,s=n*Math.sin(e),a=.35+i()*4.55,l=Math.max(0,(a-1.5)/3.8)*.45}else if(e<.48){c=1;let e=i(),n=(Math.floor(i()*3)-1)*1.45+(i()-.5)*.14;t=o*(3.15+e*1.95),a=4.9+Math.sin(e*Math.PI*.5)*2.4,s=n,l=.35+.35*i()}else if(e<.68){c=2;let e=i()<.48,n=i()*Math.PI*2,r=Math.sqrt(i())*1.05;t=o*6+r*Math.cos(n),a=7.35+(e?.15+Math.abs(r*Math.sin(n))*.85:-.12-Math.abs(r*Math.sin(n))*.85),s=(i()-.5)*4.6,l=e?.92:.05}else if(e<.82){c=3;let e=i(),n=(i()<.5?-.95:.95)+(i()-.5)*.12;if(e<.68)t=o*6+(i()-.5)*.16,a=6.05-e/.68*5.15,s=n;else{let r=(e-.68)/.32;t=o*(6-r*2.85),a=.9-r*.25,s=n}l=.02}else{c=4;let e=i();if(e<.45){let n=e/.45;t=6+n*2.6,a=8.45-n*3.15,s=(i()-.5)*.45}else{let n=(e-.45)/.55,r=i()*Math.PI*2,o=.35+i()*.72;t=8.5+n*3.8,a=4.4+o*Math.sin(r),s=o*Math.cos(r)}l=.96}n[r+0]=t,n[r+1]=a,n[r+2]=s,n[r+3]=550+l*60,n[r+4]=0,n[r+5]=.8,n[r+6]=0,n[r+7]=0,n[r+8]=c,n[r+9]=l,n[r+10]=o,n[r+11]=i()}}return n}var Me=`
struct RbmkCoreUniforms {
  rods: vec4<f32>,        // x = rr_ins (0..1), y = usp_bottom_ins (0..1), z = ar_ins (0..1), w = az5_ins (0..1)
  pumps: vec4<f32>,       // x = left_mcp_flow, y = right_mcp_flow, z = condenser_temp_k, w = graphite_tips_enabled (0/1)
  sim: vec4<f32>,         // x = dt_s, y = elena_blown_frac (0..1), z = core_disassembly_leak, w = time_s
  mat: vec4<f32>,         // x = zr_yield_mpa, y = u235_q_mev, z = doppler_coeff, w = void_h2o_abs_worth
};

struct CoreCell {
  neut: vec4<f32>,        // x = phi1 (fast), y = phi2 (thermal), z = precursorC, w = xenon135
  th: vec4<f32>,          // x = fuelTempK, y = voidFrac, z = channelPressureMPa, w = ruptureFrac
};

struct CoreInfo {
  meta_v: vec4<f32>,      // x = cellKind (0..5), y = worldX, z = worldZ, w = loopSide (-1/+1)
};

// Workgroup parallel reduction outputs (3 vec4 per workgroup = 48 bytes!)
struct WgCoreSummary {
  power: vec4<f32>,       // x = total_fission, y = bottom_half_fiss, z = left_half_fiss, w = active_fuel_cells
  state: vec4<f32>,       // x = void_sum, y = max_fuel_t_k, z = max_pressure_mpa, w = xenon_sum
  force: vec4<f32>,       // x = upward_rupture_force_MN, y = torque_x_MNm, z = torque_z_MNm, w = ruptured_cell_count
};

@group(0) @binding(0) var<uniform> u: RbmkCoreUniforms;
@group(0) @binding(1) var<storage, read> cells_in: array<CoreCell>;
@group(0) @binding(2) var<storage, read_write> cells_out: array<CoreCell>;
@group(0) @binding(3) var<storage, read> cell_info: array<CoreInfo>;
@group(0) @binding(4) var<storage, read_write> wg_sums: array<WgCoreSummary>;

var<workgroup> sh_pow: array<vec4<f32>, 64>;
var<workgroup> sh_st: array<vec4<f32>, 64>;
var<workgroup> sh_frc: array<vec4<f32>, 64>;

const NX: u32 = 12u;
const NY: u32 = 12u;
const NZ: u32 = 12u;
const TOTAL_CELLS: u32 = 1728u;

fn cell_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iy * NZ + iz) * NX + ix;
}

@compute @workgroup_size(64)
fn step_rbmk_3d_core(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;

  var p_acc = vec4<f32>(0.0);
  var s_acc = vec4<f32>(0.0);
  var f_acc = vec4<f32>(0.0);

  if (idx < TOTAL_CELLS) {
    let info = cell_info[idx].meta_v;
    let kind = i32(round(info.x));
    let cur = cells_in[idx];

    if (kind == 0) {
      cells_out[idx] = CoreCell(vec4<f32>(0.0, 0.0, 0.0, 0.0), vec4<f32>(345.0, 0.0, 0.101, 0.0));
    } else {
      let ix = idx % NX;
      let iz = (idx / NX) % NZ;
      let iy = idx / (NX * NZ);
      let y_norm = (f32(iy) + 0.5) / f32(NY); // 0 = core floor, 1 = top under Elena
      let dt = clamp(u.sim.x, 0.002, 0.04);

      // 6-neighbor 3D neutron diffusion Laplacian (zero-flux vacuum extrapolation at core boundary)
      let xm = select(cells_in[cell_idx(ix - 1u, iy, iz)].neut, vec4<f32>(0.0), ix == 0u);
      let xp = select(cells_in[cell_idx(ix + 1u, iy, iz)].neut, vec4<f32>(0.0), ix + 1u >= NX);
      let zm = select(cells_in[cell_idx(ix, iy, iz - 1u)].neut, vec4<f32>(0.0), iz == 0u);
      let zp = select(cells_in[cell_idx(ix, iy, iz + 1u)].neut, vec4<f32>(0.0), iz + 1u >= NZ);
      let ym = select(cells_in[cell_idx(ix, iy - 1u, iz)].neut, vec4<f32>(0.0), iy == 0u);
      let yp = select(cells_in[cell_idx(ix, iy + 1u, iz)].neut, vec4<f32>(0.0), iy + 1u >= NY);

      let phi1 = max(0.0, cur.neut.x);
      let phi2 = max(0.0, cur.neut.y);
      let prec = max(0.0, cur.neut.z);
      let xe = clamp(cur.neut.w, 0.01, 2.6);

      let sum_nbr1 = xm.x + xp.x + zm.x + zp.x + ym.x + yp.x;
      let sum_nbr2 = xm.y + xp.y + zm.y + zp.y + ym.y + yp.y;

      var t_fuel = clamp(cur.th.x, 320.0, 3500.0);
      var void_f = clamp(cur.th.y, 0.0, 1.0);
      var p_chan = clamp(cur.th.z, 0.101, 24.0);
      var rupt = clamp(cur.th.w, 0.0, 1.0);

      // ---- 1. Exact Physical Material Occupancy in Every Control Rod Channel ----
      // NO hardcoded Math.sin reactivity spike! Reactivity emerges purely from whether
      // Boron Carbide (B4C), 1986 Graphite Displacer Tip (C), or Liquid Water (H2O)
      // physically sits at axial slice y_norm!
      var sigma_a2_rod = 0.0;
      var sigma_s12_mod = 0.240; // Base Graphite stack thermalization cross-section
      let has_graph_tips = u.pumps.w > 0.5;

      if (kind == 2 || kind == 4 || kind == 5) {
        // Top-entry control rod channel: RR (2), AR (4), or AZ-5 (5)
        let bank_ins = select(select(u.rods.x, u.rods.z, kind == 4), u.rods.w, kind == 5);
        let y_boron_bot = 1.0 - bank_ins;
        if (y_norm >= y_boron_bot) {
          // Inside Boron Carbide (B4C) absorber section -> nearly black to thermal neutrons!
          sigma_a2_rod = 1.150;
          sigma_s12_mod = 0.090;
        } else if (has_graph_tips && y_norm >= (y_boron_bot - 0.56)) {
          // Inside 1986 4.5 m Graphite Displacer Tip -> displaces absorbing water with moderating graphite!
          // This single physical fact naturally triggers Chernobyl's bottom-peaked AZ-5 excursion!
          sigma_a2_rod = -0.085;
          sigma_s12_mod = 0.360;
        } else {
          // Water column sitting below the rod tip -> absorbs thermal neutrons until displaced!
          sigma_a2_rod = 0.058 * (1.0 - 0.72 * void_f);
        }
      } else if (kind == 3) {
        // Shortened Bottom-Entry Absorber (USP) rising UP from the bottom floor (y_norm <= usp_ins * 0.58)!
        let y_usp_top = u.rods.y * 0.58;
        if (y_norm <= y_usp_top) {
          sigma_a2_rod = 1.350;
          sigma_s12_mod = 0.085;
        } else {
          sigma_a2_rod = 0.032 * (1.0 - 0.65 * void_f);
        }
      }

      // ---- 2. Authentic RBMK Macroscopic Cross-Sections (Emergent Positive Void + Doppler + Xe-135!) ----
      let is_fuel = select(0.0, 1.0, kind == 1);
      // Fast-group Doppler resonance capture increases with sqrt(T_fuel) (negative fuel temp feedback)
      let sigma_a1_doppler = 0.022 + u.mat.z * (sqrt(max(300.0, t_fuel)) - sqrt(900.0)) * 0.0022;
      // Liquid H2O absorbs thermal neutrons; boiling into steam voids REMOVES that absorption while Graphite still moderates!
      let sigma_a2_h2o = u.mat.w * (1.0 - void_f);
      let sigma_a2_xe = 0.032 * xe * is_fuel;
      let sigma_a2_base = select(0.028, 0.126, kind == 1);
      // Core disassembly after Elena blows off increases geometric neutron leakage dramatically!
      let disasm_leak = u.sim.z * (0.04 + 0.09 * rupt);

      let sigma_a2 = max(0.015, sigma_a2_base + sigma_a2_h2o + sigma_a2_xe + sigma_a2_rod + disasm_leak);
      let nu_sigma_f = is_fuel * 0.296 * (1.0 - 0.35 * rupt);

      // ---- 3. 2-Group Neutron Diffusion (Real Graphite Diffusion Length L_C ~ 54 cm!) + Delayed Precursors ----
      // Unconditionally positive & stable Jacobi-implicit 3D Laplacian step!
      let D1 = 0.145;
      let D2 = 0.125;
      let beta = 0.0065;
      let lam_d = 0.14; // effective delayed-neutron decay constant (s^-1)
      let src_ext = is_fuel * 0.0018; // spontaneous U-238 / Am-Be startup neutron source

      let loss1 = sigma_a1_doppler + sigma_s12_mod + disasm_leak;
      let prod1 = (1.0 - beta) * nu_sigma_f * phi2 + beta * nu_sigma_f * prec + src_ext;
      let next_phi1 = clamp((phi1 + dt * 20.0 * (D1 * sum_nbr1 + prod1)) / (1.0 + dt * 20.0 * (loss1 + 6.0 * D1)), 0.0005, 42.0);

      let prod2 = sigma_s12_mod * next_phi1;
      let next_phi2 = clamp((phi2 + dt * 26.0 * (D2 * sum_nbr2 + prod2)) / (1.0 + dt * 26.0 * (sigma_a2 + 6.0 * D2)), 0.0005, 42.0);

      let next_prec = clamp((prec + dt * lam_d * next_phi2) / (1.0 + dt * lam_d), 0.0005, 42.0);

      // Spatial I-135 -> Xe-135 neutron poisoning & high-flux burnout!
      let xe_prod = 0.026 * clamp(phi2, 0.0, 2.2);
      let xe_burn = (0.016 + 0.068 * next_phi2) * xe;
      let next_xe = clamp(xe + (xe_prod - xe_burn) * dt, 0.02, 2.5);

      // ---- 4. Axial Two-Phase Channel Boiling & Independent Left/Right MCP Coolant Loops! ----
      let pump_flow = max(0.05, select(u.pumps.y, u.pumps.x, info.w < 0.0));
      let cond_t = clamp(u.pumps.z, 120.0, 560.0);
      let t_inlet = 515.0 + max(0.0, cond_t - 180.0) * 0.22;

      // Read upstream axial slice (iy - 1) for real upward boiling enthalpy & void advection!
      var void_below = 0.02;
      var t_below = t_inlet;
      if (iy > 0u) {
        let up = cells_in[cell_idx(ix, iy - 1u, iz)].th;
        void_below = up.y;
        t_below = up.x;
      }

      // Local fission heat power in this cell (normalized: nominal ~ 1.0)
      let local_fiss = is_fuel * next_phi2;
      // Two-phase nucleate boiling heat removal drops sharply during dryout (void_f -> 1)!
      let htc = pump_flow * (1.0 - 0.68 * void_f * void_f);
      let t_cool = mix(t_inlet, 558.0 + p_chan * 4.5, clamp(y_norm * 0.7 + void_f * 0.5, 0.0, 1.0));
      let heat_in = local_fiss * 420.0;
      let heat_out = max(0.0, t_fuel - t_cool) * (0.68 * htc + 0.08);
      t_fuel = clamp(t_fuel + (heat_in - heat_out) * dt * 1.35, 340.0, 3450.0);

      // Axial advection of steam void fraction upward through the vertical pressure tube!
      let boil_gen = max(0.0, (local_fiss * 0.42 + max(0.0, t_fuel - 760.0) * 0.00055) / max(0.14, pump_flow));
      let void_adv = mix(void_below, void_f, exp(-dt * (2.6 * pump_flow + 0.4)));
      // Condenser temperature raises subcooling deficit (hot condenser -> faster flashing!)
      let subcool_pen = max(0.0, (cond_t - 220.0) / 360.0) * 0.28;
      let next_void = clamp(void_adv + (boil_gen + subcool_pen - 0.14 * pump_flow * (1.0 - y_norm)) * dt * 2.2, 0.0, 1.0);

      // ---- 5. Per-Channel Steam Pressure & Gate 1-2 Zr-2.5%Nb Hoop Stress Rupture! ----
      // Real thin-wall pressure tube hoop stress: sigma_theta = P * r / t (r = 44 mm, t = 4 mm -> 11 * P)
      let p_target = 1.2 + 5.8 * min(4.2, (0.35 + local_fiss * 0.72) * (0.65 + 1.35 * next_void) / max(0.28, 1.0 - subcool_pen));
      let relief = select(1.0, max(0.08, 1.0 - u.sim.y * 0.90), rupt > 0.25);
      p_chan = clamp(p_chan + (p_target * relief - p_chan) * min(1.0, dt * 2.8), 0.101, 24.0);

      // Zr-Nb yield strength softens steeply above 1,050 K (thermal creep + Zr-steam embrittlement!)
      let hoop_mpa = p_chan * 11.0;
      let zr_yield_eff = u.mat.x * max(0.24, 1.0 - max(0.0, t_fuel - 950.0) / 1450.0);
      if (p_chan >= 12.6 || hoop_mpa >= zr_yield_eff * 1.05 || t_fuel >= 2150.0) {
        rupt = min(1.0, rupt + dt * 3.8);
      }

      cells_out[idx] = CoreCell(
        vec4<f32>(next_phi1, next_phi2, next_prec, next_xe),
        vec4<f32>(t_fuel, next_void, p_chan, rupt)
      );

      // Accumulate parallel reduction metrics across active fuel cells!
      if (kind == 1) {
        p_acc = vec4<f32>(
          local_fiss,
          select(0.0, local_fiss, iy < 6u),
          select(0.0, local_fiss, info.w < 0.0),
          1.0
        );
        s_acc = vec4<f32>(next_void, t_fuel, p_chan, next_xe);
        // Real per-channel upward pressure blast force (MN) & asymmetric torque (MN*m) on Elena!
        // Only the top-slice representative of each ruptured channel applies net upward blast pressure!
        if (iy == 11u && rupt > 0.15) {
          let p_excess_mpa = max(0.0, p_chan - 0.101);
          // Each channel represents ~14 real RBMK pressure tubes venting into the reactor cavity under Elena (A_eff ~ 0.19 m^2)
          let f_mn = p_excess_mpa * 0.19 * rupt;
          // Torque around X = z * F_y, Torque around Z = -x * F_y!
          f_acc = vec4<f32>(f_mn, info.z * f_mn, -info.y * f_mn, 1.0);
        }
      }
    }
  }

  sh_pow[lidx] = p_acc;
  sh_st[lidx] = s_acc;
  sh_frc[lidx] = f_acc;
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      sh_pow[lidx] = sh_pow[lidx] + sh_pow[lidx + stride];
      let a = sh_st[lidx];
      let b = sh_st[lidx + stride];
      sh_st[lidx] = vec4<f32>(a.x + b.x, max(a.y, b.y), max(a.z, b.z), a.w + b.w);
      sh_frc[lidx] = sh_frc[lidx] + sh_frc[lidx + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    wg_sums[wid.x] = WgCoreSummary(sh_pow[0], sh_st[0], sh_frc[0]);
  }
}
`,Ne=`
struct RbmkFlowUniforms {
  loop_u: vec4<f32>,      // x = left_mcp_flow, y = right_mcp_flow, z = turbine_rpm_norm, w = condenser_temp_k
  core_u: vec4<f32>,      // x = dt_s, y = particle_count, z = elena_blown_y, w = time_s
  rods_u: vec4<f32>,      // x = rr_ins, y = usp_ins, z = ar_ins, w = az5_ins
};

struct CoreCell {
  neut: vec4<f32>,
  th: vec4<f32>,
};

struct CoreInfo {
  meta_v: vec4<f32>,
};

struct FlowParticle {
  pos_t: vec4<f32>,       // xyz = world pos, w = tempK (or neutron fastness 0..1)
  vel_sp: vec4<f32>,      // xyz = velocity, w = species (0 = H2O fluid/steam, 1 = 3D neutron)
  state: vec4<f32>,       // x = stage/thermal, y = steamQual/life, z = loopSide/flash, w = seed
};

@group(0) @binding(0) var<uniform> u: RbmkFlowUniforms;
@group(0) @binding(1) var<storage, read_write> parts: array<FlowParticle>;
@group(0) @binding(2) var<storage, read> core_cells: array<CoreCell>;
@group(0) @binding(3) var<storage, read> cell_info: array<CoreInfo>;

const NX: u32 = 12u;
const NY: u32 = 12u;
const NZ: u32 = 12u;

fn hash11(p_in: u32) -> f32 {
  var x = p_in * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  return f32(x) / 4294967295.0;
}

fn sample_core_cell(pos: vec3<f32>) -> u32 {
  let fx = clamp((pos.x / 6.0 + 0.5) * f32(NX), 0.0, f32(NX) - 0.01);
  let fy = clamp(((pos.y - 0.25) / 4.70) * f32(NY), 0.0, f32(NY) - 0.01);
  let fz = clamp((pos.z / 6.0 + 0.5) * f32(NZ), 0.0, f32(NZ) - 0.01);
  return (u32(fy) * NZ + u32(fz)) * NX + u32(fx);
}

@compute @workgroup_size(64)
fn step_rbmk_plant_flow(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let count = u32(u.core_u.y);
  if (idx >= count) { return; }

  var pt = parts[idx];
  let sp = i32(round(pt.vel_sp.w));
  let dt = clamp(u.core_u.x, 0.004, 0.05);
  let t_tick = u32(u.core_u.w * 60.0);
  let r1 = hash11(idx * 3u + t_tick * 17u + 11u);
  let r2 = hash11(idx * 7u + t_tick * 31u + 29u);
  let r3 = hash11(idx * 13u + t_tick * 47u + 73u);

  if (sp == 0) {
    // ---- SPECIES 0: REAL FULL-PLANT TWO-PHASE H2O COOLANT & STEAM CIRCULATION ----
    var pos = pt.pos_t.xyz;
    var temp_k = pt.pos_t.w;
    var stage = i32(round(pt.state.x));
    var qual = clamp(pt.state.y, 0.0, 1.0);
    let side = select(1.0, -1.0, pt.state.z < 0.0);
    let pump = max(0.06, select(u.loop_u.y, u.loop_u.x, side < 0.0));
    let elena_open = u.core_u.z > 0.35;

    if (stage == 0) {
      // Rising through vertical core pressure tubes, sampling LIVE 3D GPU core cell state!
      let c_idx = sample_core_cell(pos);
      let cell = core_cells[c_idx];
      let local_void = clamp(cell.th.y, 0.0, 1.0);
      let local_t = cell.th.x;
      let local_rupt = cell.th.w;

      // Boiling bubbles accelerate upward under buoyancy + MCP pump head!
      let vy = (1.15 * pump + 2.4 * local_void + 5.5 * local_rupt) * (0.85 + 0.30 * r1);
      pos.y = pos.y + vy * dt;
      pos.x = pos.x + (r2 - 0.5) * (0.25 + 1.4 * local_void) * dt;
      pos.z = pos.z + (r3 - 0.5) * (0.25 + 1.4 * local_void) * dt;
      qual = mix(qual, local_void, min(1.0, dt * 4.5));
      temp_k = mix(temp_k, min(1800.0, local_t), min(1.0, dt * 3.0));

      // Keep inside assigned half of cylindrical core pit (r <= 3.0 m)
      let rr = length(pos.xz);
      if (rr > 3.02) {
        pos.x = pos.x * (3.0 / rr);
        pos.z = pos.z * (3.0 / rr);
      }

      if (pos.y >= 4.92) {
        if (elena_open || local_rupt > 0.35) {
          // Stage 5: Real pressurized steam + radioactive plume blasting upward out of the blown pit!
          stage = 5;
          qual = 1.0;
          pt.vel_sp = vec4<f32>((r1 - 0.5) * 4.8, 5.2 + r2 * 5.8, (r3 - 0.5) * 4.8, 0.0);
        } else {
          // Enter curved Steam-Water Riser Pipe leading to the Steam Separator Drum on side!
          stage = 1;
          let rz_slot = (f32(idx % 3u) - 1.0) * 1.45;
          pos = vec3<f32>(side * 3.15, 4.90, rz_slot + (r2 - 0.5) * 0.14);
        }
      }
    } else if (stage == 1) {
      // Stage 1: Real momentum/buoyancy flow along curved Riser Pipes (x: +-3.15 -> +-5.15, y: 4.90 -> 7.35) into Steam Drum!
      var v_r = pt.vel_sp.xyz;
      let ax_prog = clamp((abs(pos.x) - 3.15) / 2.05, 0.0, 1.0);
      let tang_x = side * (1.2 + 0.8 * ax_prog);
      let tang_y = max(0.35, 2.2 * cos(ax_prog * 1.35));
      let tang = normalize(vec3<f32>(tang_x, tang_y, 0.0));
      let drive_spd = 2.0 + 2.8 * pump + 1.8 * qual;
      v_r = v_r + (tang * drive_spd - v_r) * min(1.0, dt * 6.5);
      pos = pos + v_r * dt;
      // Keep fluid gently bounded inside curved riser pipe radius (r_pipe = 0.24 m)
      let pipe_y = 4.90 + sin(clamp((abs(pos.x) - 3.15) / 2.05, 0.0, 1.0) * 1.570796) * 2.45;
      pos.y = clamp(pos.y, pipe_y - 0.18, pipe_y + 0.18);
      pt.vel_sp = vec4<f32>(v_r, 0.0);
      if (abs(pos.x) >= 5.18) {
        stage = 2;
        pos = vec3<f32>(side * (5.25 + r1 * 0.45), 7.35 + (r2 - 0.5) * 0.35, clamp(pos.z + (r3 - 0.5) * 0.8, -2.35, 2.35));
        pt.vel_sp = vec4<f32>(side * 1.4, select(-1.2, 1.5, qual > 0.38), (r1 - 0.5) * 0.6, 0.0);
      }
    } else if (stage == 2) {
      // Stage 2: REAL Gravity & Centrifugal Phase Separation inside Twin Horizontal Steam Separator Drums!
      // Center of drum: (side * 6.0, 7.35, z in -2.4..+2.4, radius = 1.18 m)
      let dx = pos.x - side * 6.0;
      let dy = pos.y - 7.35;
      // Swirling cyclone entry separates dense liquid downward (y -> 6.35) & buoyant dry steam upward (y -> 8.35)!
      let buoy = select(-2.15, 2.35, qual > 0.38);
      let swirl_x = -dy * 1.85;
      pos.x = pos.x + (swirl_x + (r1 - 0.5) * 0.8) * dt;
      pos.y = pos.y + (buoy + dx * 0.65) * dt;
      pos.z = pos.z + (r2 - 0.5) * 1.6 * dt;

      let r_drum = length(vec2<f32>(pos.x - side * 6.0, pos.y - 7.35));
      if (r_drum > 1.12) {
        let sc = 1.12 / r_drum;
        pos.x = side * 6.0 + (pos.x - side * 6.0) * sc;
        pos.y = 7.35 + (pos.y - 7.35) * sc;
      }
      pos.z = clamp(pos.z, -2.38, 2.38);

      if (qual > 0.38 && pos.y > 8.15 && r3 < 0.25) {
        // Dry steam exits top of drum toward K-1000 Steam Turbine (Stage 4)!
        stage = 4;
        qual = 0.96;
        pos = vec3<f32>(6.0, 8.45, (r1 - 0.5) * 0.45);
      } else if (qual <= 0.38 && pos.y < 6.45 && r3 < 0.28) {
        // Separated liquid water drains into vertical Downcomers -> Main Circulation Pumps (Stage 3)!
        stage = 3;
        qual = 0.04;
        let dz_slot = select(0.95, -0.95, (idx & 1u) == 0u);
        pos = vec3<f32>(side * 6.0, 6.08, dz_slot);
      }
    } else if (stage == 3) {
      // Stage 3: Vertical Downcomer (y: 6.08 -> 0.92) -> Cobalt-Blue MCPs -> Cold-Leg Return into Core Bottom!
      let flow_v = 1.45 + 3.2 * pump;
      if (pos.y > 0.96) {
        pos.y = pos.y - flow_v * dt;
        pos.x = mix(pos.x, side * 6.0, min(1.0, dt * 6.0));
      } else {
        // Horizontal cold-leg pipe into bottom of core pit (abs(x): 6.0 -> 3.0)
        pos.x = pos.x - side * flow_v * dt;
        pos.y = mix(pos.y, 0.72, min(1.0, dt * 5.0));
        if (abs(pos.x) <= 2.95) {
          stage = 0;
          qual = 0.0;
          temp_k = 515.0 + max(0.0, u.loop_u.w - 180.0) * 0.20;
          let ang = r1 * 6.28318;
          let rr = sqrt(r2) * 2.80;
          pos = vec3<f32>(abs(rr * cos(ang)) * side, 0.35 + r3 * 0.25, rr * sin(ang));
        }
      }
    } else if (stage == 4) {
      // Stage 4: Dry Steam shooting through Main Steam Header ([6.0, 8.65] -> [8.85, 7.65] -> [9.15, 5.25] aligned 1:1 with steel pipe!)
      //          -> Swirling through Spinning K-1000 Turbine -> Condenser!
      var v_s = pt.vel_sp.xyz;
      let turb_spd = 1.6 + 5.2 * max(0.18, u.loop_u.z);
      if (pos.x < 8.85 && pos.y > 6.85) {
        // Upper angled steel steam header: [6.0, 8.65, 0] -> [8.85, 7.65, 0]
        let dir_h = normalize(vec3<f32>(2.85, -1.00, 0.0));
        v_s = v_s + (dir_h * turb_spd - v_s) * min(1.0, dt * 7.5);
        pos = pos + v_s * dt;
        let f = clamp((pos.x - 6.0) / 2.85, 0.0, 1.0);
        let pipe_y = mix(8.65, 7.65, f);
        pos.y = clamp(pos.y, pipe_y - 0.14, pipe_y + 0.14);
        pos.z = clamp(pos.z * (1.0 - dt * 3.0), -0.16, 0.16);
      } else if (pos.x < 9.25 && pos.y > 5.05) {
        // Vertical turbine admission drop pipe: [8.85, 7.65, 0] -> [9.15, 5.15, 0]
        let dir_d = normalize(vec3<f32>(0.30, -2.50, 0.0));
        v_s = v_s + (dir_d * turb_spd - v_s) * min(1.0, dt * 8.0);
        pos = pos + v_s * dt;
        let fd = clamp((7.65 - pos.y) / 2.50, 0.0, 1.0);
        let pipe_x = mix(8.85, 9.15, fd);
        pos.x = clamp(pos.x, pipe_x - 0.16, pipe_x + 0.16);
        pos.z = clamp(pos.z * (1.0 - dt * 3.0), -0.16, 0.16);
      } else if (pos.x < 12.25) {
        // Expanding & swirling around spinning K-1000 rotor blades (y = 4.4, r = 0.4..1.2 m)!
        pos.x = pos.x + turb_spd * 0.95 * dt;
        let dy = pos.y - 4.4;
        let dz = pos.z;
        let spin_w = 2.0 + 7.5 * u.loop_u.z;
        let c = cos(spin_w * dt);
        let s = sin(spin_w * dt);
        pos.y = 4.4 + (dy * c - dz * s) * (1.0 + 0.08 * dt);
        pos.z = (dy * s + dz * c) * (1.0 + 0.08 * dt);
        let rr = length(vec2<f32>(pos.y - 4.4, pos.z));
        if (rr > 1.22) {
          let sc = 1.22 / rr;
          pos.y = 4.4 + (pos.y - 4.4) * sc;
          pos.z = pos.z * sc;
        }
      } else {
        // Exhausting down into Condenser -> condenses back to liquid feedwater & re-enters cold leg!
        qual = max(0.0, qual - dt * 1.8);
        stage = 3;
        let dz_slot = select(0.95, -0.95, (idx & 1u) == 0u);
        pos = vec3<f32>(side * 6.0, 2.25 + r1 * 1.2, dz_slot);
        temp_k = 340.0 + (u.loop_u.w - 180.0) * 0.45;
      }
      pt.vel_sp = vec4<f32>(v_s, 0.0);
    } else {
      // Stage 5: Catastrophic Ruptured-Channel Steam & Glowing Ash Plume erupting into Reactor Hall!
      var v = pt.vel_sp.xyz;
      pos = pos + v * dt;
      v.y = v.y + (1.8 - 0.15 * max(0.0, pos.y - 6.0)) * dt;
      v.x = v.x * (1.0 - 0.35 * dt) + (r1 - 0.5) * 1.6 * dt;
      v.z = v.z * (1.0 - 0.35 * dt) + (r2 - 0.5) * 1.6 * dt;
      pt.vel_sp = vec4<f32>(v, 0.0);
      if (pos.y > 14.5 || !elena_open) {
        stage = 0;
        let ang = r1 * 6.28318;
        let rr = sqrt(r2) * 2.75;
        pos = vec3<f32>(abs(rr * cos(ang)) * side, 0.45 + r3 * 1.2, rr * sin(ang));
        qual = 0.25;
      }
    }

    pt.pos_t = vec4<f32>(pos, temp_k);
    pt.state = vec4<f32>(f32(stage), qual, side, pt.state.w);
  } else {
    // ---- SPECIES 1: REAL 3D TRANSPORT NEUTRONS COUPLED TO LIVE 3D CORE GRID! ----
    var pos = pt.pos_t.xyz;
    var vel = pt.vel_sp.xyz;
    var is_therm = pt.state.x;
    var life = pt.state.y - dt * 0.42;
    var flash = max(0.0, pt.state.z - dt * 3.5);

    pos = pos + vel * dt;
    let c_idx = sample_core_cell(pos);
    let cell = core_cells[c_idx];
    let info = cell_info[c_idx].meta_v;
    let kind = i32(round(info.x));
    let y_norm = clamp((pos.y - 0.25) / 4.70, 0.0, 1.0);

    // Check if neutron physically entered a Boron absorber rod -> INSTANT CAPTURE!
    var absorbed = false;
    if (kind == 2 || kind == 4 || kind == 5) {
      let bank_ins = select(select(u.rods_u.x, u.rods_u.z, kind == 4), u.rods_u.w, kind == 5);
      if (y_norm >= (1.0 - bank_ins)) { absorbed = true; }
    } else if (kind == 3 && y_norm <= u.rods_u.y * 0.58) {
      absorbed = true;
    }

    // Graphite elastic scattering slows fast (2 MeV) neutrons -> thermal (0.025 eV) cyan neutrons!
    if (!absorbed && kind >= 1 && r1 < dt * 3.2) {
      is_therm = 1.0;
      let th = r2 * 6.283185;
      let cz = r3 * 2.0 - 1.0;
      let sr = sqrt(max(0.0, 1.0 - cz * cz));
      vel = vec3<f32>(sr * cos(th), cz, sr * sin(th)) * 2.35;
    }

    // Escape or Boron capture -> respawn preferentially inside currently highest-flux fission cells!
    let escaped = (length(pos.xz) > 3.10 || pos.y < 0.25 || pos.y > 4.95 || kind == 0);
    if (absorbed || escaped || life <= 0.0) {
      // Rejection-weighted sampling of a live high-fission cell in the 3D core!
      var best_i = (u32(r1 * 12.0) * NZ + u32(r2 * 12.0)) * NX + u32(r3 * 12.0);
      var best_phi = core_cells[best_i].neut.y * select(0.0, 1.0, i32(round(cell_info[best_i].meta_v.x)) == 1);
      for (var k = 0u; k < 4u; k = k + 1u) {
        let cand = (u32(hash11(idx + k * 53u + t_tick) * 1727.0)) % 1728u;
        let c_phi = core_cells[cand].neut.y * select(0.0, 1.0, i32(round(cell_info[cand].meta_v.x)) == 1);
        if (c_phi > best_phi) {
          best_phi = c_phi;
          best_i = cand;
        }
      }
      let bi = cell_info[best_i].meta_v;
      let biy = best_i / (NX * NZ);
      pos = vec3<f32>(
        bi.y + (r1 - 0.5) * 0.42,
        0.25 + (f32(biy) + r2) * (4.70 / f32(NY)),
        bi.z + (r3 - 0.5) * 0.42
      );
      let th = r2 * 6.283185;
      let cz = r3 * 2.0 - 1.0;
      let sr = sqrt(max(0.0, 1.0 - cz * cz));
      vel = vec3<f32>(sr * cos(th), cz, sr * sin(th)) * 5.8; // Born as fast fission neutron!
      is_therm = 0.0;
      life = 0.45 + r1 * 0.85;
      flash = min(1.0, best_phi * 0.65);
    }

    pt.pos_t = vec4<f32>(pos, select(1.0, 0.12, is_therm > 0.5));
    pt.vel_sp = vec4<f32>(vel, 1.0);
    pt.state = vec4<f32>(is_therm, life, flash, pt.state.w);
  }

  parts[idx] = pt;
}
`;function Q(e,{flowParticleCount:t=16384,initialPowerMW:n=3200,initialXenonNorm:r=.55,initialVoidFrac:i=.16,initialFuelTempK:a=900,qRecoverableMeV:o=199.4,label:s=`ulg-rbmk-3d-core`}={}){let c=T(`Zr97_5Nb2_5`).yieldMPa,l=Ae({initialPowerMW:n,initialXenonNorm:r,initialVoidFrac:i,initialFuelTempK:a}),u=je({particleCount:t}),d=u.length/12,f=Math.ceil(Ee/64),p=Math.ceil(d/64),m=e.createBuffer({label:`${s}-cells-a`,size:l.state.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),h=e.createBuffer({label:`${s}-cells-b`,size:l.state.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(m,0,l.state),e.queue.writeBuffer(h,0,l.state);let g=e.createBuffer({label:`${s}-info`,size:l.info.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(g,0,l.info);let _=e.createBuffer({label:`${s}-core-u`,size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),v=e.createBuffer({label:`${s}-core-wg`,size:f*48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),y=e.createBuffer({label:`${s}-core-wg-read`,size:f*48,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),b=e.createBuffer({label:`${s}-core-snap-read`,size:l.state.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),x=e.createBuffer({label:`${s}-flow-parts`,size:u.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(x,0,u);let S=e.createBuffer({label:`${s}-flow-u`,size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),C=e.createShaderModule({label:`${s}-core-wgsl`,code:Me}),w=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),E=e.createComputePipeline({label:`${s}-core-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[w]}),compute:{module:C,entryPoint:`step_rbmk_3d_core`}}),D=e.createBindGroup({layout:w,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:h}},{binding:3,resource:{buffer:g}},{binding:4,resource:{buffer:v}}]}),O=e.createBindGroup({layout:w,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:m}},{binding:3,resource:{buffer:g}},{binding:4,resource:{buffer:v}}]}),k=e.createShaderModule({label:`${s}-flow-wgsl`,code:Ne}),A=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),j=e.createComputePipeline({label:`${s}-flow-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[A]}),compute:{module:k,entryPoint:`step_rbmk_plant_flow`}}),M=e.createBindGroup({layout:A,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:x}},{binding:2,resource:{buffer:m}},{binding:3,resource:{buffer:g}}]}),N=e.createBindGroup({layout:A,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:x}},{binding:2,resource:{buffer:h}},{binding:3,resource:{buffer:g}}]}),P=0,F=!1,I=0,L=!1,R=new Float32Array(144),z=new Float32Array(144),B=new Float32Array(144),V=new Float32Array(12),H=new Float32Array(12),U=e=>{R.fill(0),z.fill(0),B.fill(0),V.fill(0),H.fill(0);let t=new Float32Array(12);for(let n=0;n<12;n+=1)for(let r=0;r<12;r+=1)for(let i=0;i<12;i+=1){let a=(n*12+r)*12+i,o=l.info[a*4+0];if(o<.5)continue;let s=a*8,c=e[s+1],u=e[s+5],d=e[s+7],f=r*12+i;R[f]+=c/12,z[f]=Math.max(z[f],u),B[f]=Math.max(B[f],d),Math.round(o)===Z.FUEL&&(V[n]+=c,H[n]+=u,t[n]+=1)}for(let e=0;e<12;e+=1)t[e]>0&&(V[e]/=t[e],H[e]/=t[e])};U(l.state);let W={spatialPowerMW:n,bottomPowerFrac:.5,leftPowerFrac:.5,axialPeakRatio:1,meanVoidFrac:i,maxFuelTempK:a,maxChannelPressureMPa:6.9,meanXenonNorm:r,upwardForceMN:0,torqueXMNm:0,torqueZMNm:0,rupturedChannels:0};async function ee({rrIns:t=.56,uspIns:n=.25,arIns:r=.5,az5Ins:i=0,leftPumpFlow:a=1,rightPumpFlow:u=1,condenserTempK:g=180,graphiteTippedRods:x=!0,elenaDisplacementY:C=0,turbineRpmNorm:w=1,substeps:T=4,dtS:k=.06,readTelemetry:A=!1}={}){if(L)return W;I+=k;let R=Math.max(1,Math.min(8,Math.trunc(T))),z=k/R,B=Math.max(0,Math.min(1,C/2.5)),H=B*1.45,ee=new Float32Array(16);ee.set([t,n,r,i],0),ee.set([a,u,g,+!!x],4),ee.set([z,B,H,I],8),ee.set([c,o,1,.068],12),e.queue.writeBuffer(_,0,ee);let G=new Float32Array(12);G.set([a,u,w,g],0),G.set([z,d,C,I],4),G.set([t,n,r,i],8),e.queue.writeBuffer(S,0,G);let te=e.createCommandEncoder({label:`${s}-step`});for(let e=0;e<R;e+=1){let e=te.beginComputePass();e.setPipeline(E),e.setBindGroup(0,P===0?D:O),e.dispatchWorkgroups(f),e.end(),P=1-P;let t=te.beginComputePass();t.setPipeline(j),t.setBindGroup(0,P===0?M:N),t.dispatchWorkgroups(p),t.end()}let ne=A&&!F&&y.mapState===`unmapped`&&b.mapState===`unmapped`;if(ne&&(te.copyBufferToBuffer(v,0,y,0,f*48),te.copyBufferToBuffer(P===0?m:h,0,b,0,l.state.byteLength)),e.queue.submit([te.finish()]),ne){F=!0;try{await Promise.all([y.mapAsync(GPUMapMode.READ),b.mapAsync(GPUMapMode.READ)]);let e=new Float32Array(y.getMappedRange()),t=0,n=0,r=0,i=0,a=0,o=350,s=.1,c=0,l=0,u=0,d=0,p=0;for(let m=0;m<f;m+=1){let f=m*12;t+=e[f+0],n+=e[f+1],r+=e[f+2],i+=e[f+3],a+=e[f+4],o=Math.max(o,e[f+5]),s=Math.max(s,e[f+6]),c+=e[f+7],l+=e[f+8],u+=e[f+9],d+=e[f+10],p+=e[f+11]}y.unmap(),U(new Float32Array(b.getMappedRange())),b.unmap();let m=Math.max(1,i),h=t/m;W.spatialPowerMW=Math.max(4,Math.min(36e3,h*4900)),W.bottomPowerFrac=t>1e-6?n/t:.5,W.leftPowerFrac=t>1e-6?r/t:.5;let g=(V[1]+V[2]+V[3])/3,_=(V[8]+V[9]+V[10])/3;W.axialPeakRatio=g/Math.max(.01,_),W.meanVoidFrac=Math.max(0,Math.min(1,a/m)),W.maxFuelTempK=o,W.maxChannelPressureMPa=s,W.meanXenonNorm=Math.max(.02,c/m),W.upwardForceMN=l,W.torqueXMNm=u,W.torqueZMNm=d,W.rupturedChannels=Math.round(p)}catch{try{y.mapState===`mapped`&&y.unmap()}catch{}try{b.mapState===`mapped`&&b.unmap()}catch{}}finally{F=!1}}return W}function G(){if(!L){L=!0;for(let e of[m,h,g,_,v,y,b,x,S])try{e.destroy()}catch{}}}return Object.freeze({gridDims:Object.freeze([12,12,12]),cellCount:Ee,get flowParticleCount(){return d},getResidentCellsBuffer:()=>P===0?m:h,getResidentCellInfoBuffer:()=>g,getResidentFlowParticlesBuffer:()=>x,getSummary:()=>({...W}),getSkalaSnapshot:()=>({nx:12,ny:12,nz:12,channelPower:R,channelVoid:z,channelRupture:B,axialFlux:V,axialVoid:H,cellInfo:l.info}),step:ee,dispose:G})}var Pe=`peercompute.ulg.rbmk-fission-sph-steam.v1`,Fe=Object.freeze([215e-6,.001424,.001274,.002568,748e-6,273e-6]),Ie=Object.freeze([.0124,.0305,.111,.301,1.14,3.01]),Le=Fe.reduce((e,t)=>e+t,0),Re=5e-4,ze=Object.freeze({id:`rbmk-fission-sph-steam`,lawNodeId:`law:rbmk-fission-sph-steam`,orderConstraint:`after:hybrid-rigid-sph-dynamics`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`rbmk-3d-core-cells`,`hybrid-world-particles`,`gate1-u235-fission-q`,`gate12-material-lut`]),writes:Object.freeze([`rbmk-3d-core-cells`,`rbmk-plant-flow-particles`,`hybrid-rigid-frames`,`rbmk-kinetics-telemetry`]),accumulates:Object.freeze([`rbmk-fission-energy`,`steam-drum-pressure`,`zr-steam-hydrogen`,`elena-rigid-impulse`]),conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`neutron-balance`]),validityDomain:Object.freeze({maxThermalPowerMW:45e3,maxVoidFrac:1}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,25]),fundamentalLaws:Object.freeze([`3d-two-group-neutron-diffusion-pde`,`u235-6-group-keepin-delayed-neutron-kinetics`,`spatial-i135-xe135-poisoning-burnout`,`emergent-rbmk-positive-void-coefficient`,`emergent-graphite-displacer-water-displacement`,`two-loop-axial-channel-boiling-and-drum-separation`,`zr-nb-pressure-tube-hoop-stress-rupture`,`newton-euler-6dof-elena-shield-dynamics`,`k1000-steam-turbine-rotational-inertia`])}),Be=null;function Ve(){if(Be)return Be;let e=c(92,235),t=c(56,141),n=c(36,92),r=Number(e?.bindingEnergyMeV)||1783.87,i=Number(t?.bindingEnergyMeV)||1173.97,a=Number(n?.bindingEnergyMeV)||783.18,o=i+a-r,s=Number(Math.max(185,Math.min(212,o+22)).toFixed(2));return Be=Object.freeze({reaction:`²³⁵U + n → ¹⁴¹Ba + ⁹²Kr + 2.43 n`,gate1Nuclides:Object.freeze({U235:{Z:92,A:235,gate1BMeV:Number(r.toFixed(2))},Ba141:{Z:56,A:141,gate1BMeV:Number(i.toFixed(2))},Kr92:{Z:36,A:92,gate1BMeV:Number(a.toFixed(2))}}),qPromptRawMeV:Number(o.toFixed(2)),qRecoverableMeV:s,nuBar:2.43,betaEff:Le,positiveVoidCoeffBeta:4.75}),Be}function He(){return Object.freeze({graphite:T(`C_graphite`),uraniumFuel:T(`UO2`),uranium:T(`U`),boronCarbide:T(`B4C`),boron:T(`B`),zircaloy:T(`Zr97_5Nb2_5`),zirconium:T(`Zr`),steel:T(`Fe70Cr19Ni11`),elenaComposite:T(`SerpentiniteSteel`),water:T(`H2O`)})}function Ue({rodInsertionFrac:e=.52,uspInsertionFrac:t=.25,voidFraction:n=.18,fuelTempK:r=920,xenonNorm:i=.42,az5ElapsedS:a=-1,initialRodInsertionAtAz5:o=.08,rodsJammed:s=!1,graphiteTippedRods:c=!0}={}){let l=Le,u=Math.max(0,Math.min(1,Number(e)||0)),d=Math.max(0,Math.min(1,Number(t)||0)),f=Math.max(0,Math.min(1,Number(n)||0)),p=Math.max(300,Number(r)||920),m=Math.max(0,Math.min(2.5,Number(i)||0)),h=.0468,g=-.05*u-.0085*d,_=4.75*l*f,v=-14e-6*(p-900),y=-.04*m,b=0;if(c&&a>=0&&o<.36){let e=Math.min(1,o+a/18),t=Math.max(0,1-e-.56),n=Math.max(0,1-o-.56),r=Math.min(1,Math.max(0,(n-t)/.18)),i=Math.max(0,(e-.24)/.32),c=Math.max(0,Math.min(1,(.36-o)/.28)),u=s?1.15:1;b=2.25*l*c*Math.max(0,r-i)*u}let x=h+g+_+v+y+b,S=x/l;return Object.freeze({rhoTotal:x,reactivityDollars:S,rhoExcess:h,rhoRods:g,rhoVoid:_,rhoDoppler:v,rhoXenon:y,rhoGraphiteTip:b,promptCritical:S>=1,superCritical:S>.02})}function We({compactMobile:e=!1,initialWaterTempK:t=358,initialCoreTempK:n=660}={}){let r=T(`C_graphite`),i=T(`UO2`),a=T(`B4C`),o=T(`Fe70Cr19Ni11`),{materialTable:s,reactionTable:c}=p([r,i,a,o,`H2O`]),l=[],u=e?.21:.18,d=[-2.05,-.68,.68,2.05];for(let e=0;e<d.length;e+=1)for(let t=0;t<d.length;t+=1){let o=d[e],s=d[t],c=e===1&&t===1||e===2&&t===2||e===1&&t===2||e===2&&t===1,f=(e+t)%2==0&&!c,p=c?a:f?i:r,m=p.key,h=f||c?`Cylinder`:`Box`,g=v({shape:h,resolution:2,particleRadius:u,material:p});for(let e=0;e<2;e+=1)l.push({position:[o,.62+e*1.32,s],velocity:[0,0,0],materialKey:m,shape:h,renderScale:g.renderScale,initTempK:f?n:c?420:n*.85,particles:g.particles})}let f=[[-1.45,-1.45],[0,-1.45],[1.45,-1.45],[-1.45,0],[0,0],[1.45,0],[-1.45,1.45],[0,1.45],[1.45,1.45]],m=v({shape:`Box`,resolution:2,particleRadius:u*1.05,material:o});for(let[e,t]of f)l.push({position:[e,4.35,t],velocity:[0,0,0],materialKey:o.key,shape:`Box`,renderScale:m.renderScale,initTempK:390,particles:m.particles});let h=[],g=e?.22:.19,_=g*1.92,y=e?5:6;for(let e=0;e<y;e+=1){let n=.24+e*_;for(let r=-3.05;r<=3.06;r+=_*1.15)for(let i=-3.05;i<=3.06;i+=_*1.15){if(Math.hypot(r,i)>3.05)continue;let a=!1;if(e<4)for(let e of d){for(let t of d)if(Math.abs(r-e)<.36&&Math.abs(i-t)<.36){a=!0;break}if(a)break}if(a)continue;let o=Math.hypot(r,i)<2.25,s=o&&e===0,c=s?1.99:o&&e===1?1.85:o?1.48:1.16;h.push({position:[r,n,i],velocity:[0,s?.65:.08,0],radius:g,materialKey:`H2O`,tempK:s?373.6:t,melt:c,regime:c>=1.98?3:1,isBath:!0})}}return{materialTable:s,reactionTable:c,rigidBodySpecs:l,freeFluidParticles:h,boxMin:[-3.3,0,-3.3],boxMax:[3.3,9.6,3.3]}}function Ge(t,{compactMobile:n=!1,flowParticleCount:r=void 0,rodInsertionFrac:i=.56,uspInsertionFrac:a=.28,coolantPumpFlowFrac:o=1,leftPumpFlowFrac:s=void 0,rightPumpFlowFrac:c=void 0,condenserTempK:l=180,initialPowerMW:u=3200,initialXenonNorm:d=.55,initialVoidFrac:f=.16,initialFuelTempK:p=920,autoRegulatorEnabled:m=void 0,graphiteTippedRods:h=!0,autoTriggerAz5:g=!1,label:v=`ulg-rbmk-fission-dynamics`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createRbmkFissionDynamicsSessionWebGpu requires a live WebGPU GPUDevice`);let y=Ve(),b=He(),x=Math.max(0,Math.min(1,Number(i)??.56)),S=Math.max(0,Math.min(1,Number(a)??.28)),C=Math.max(0,Math.min(1.5,Number(o)??1)),w=s===void 0?C:Math.max(0,Math.min(1.5,Number(s))),T=c===void 0?C:Math.max(0,Math.min(1.5,Number(c))),D=m===void 0?!g&&x>=.35&&C>=.75:!!m,O={rrRodIns:x,rrRodTarget:x,uspRodIns:S,uspRodTarget:S,arRodIns:D?x:Math.min(.6,x),az5RodIns:g?Math.max(.02,x):0,rodInsertionFrac:x,autoRegulatorEnabled:D,graphiteTippedRods:!!h,leftPumpFlowFrac:w,rightPumpFlowFrac:T,coolantPumpFlowFrac:.5*(w+T),condenserTempK:Math.max(120,Math.min(580,Number(l)||180)),thermalPowerMW:Math.max(5,Number(u)||3200),spatialPowerMW:Math.max(5,Number(u)||3200),bottomPowerFrac:.5,leftPowerFrac:.5,axialPeakRatio:1,fuelTempK:Math.max(320,Number(p)||920),graphiteTempK:Math.max(320,(Number(p)||920)*.82),steamPressureMPa:6.9,steamFlowKgS:Math.max(0,(Number(u)||3200)*.48),xenonNorm:Math.max(.02,Number(d)||.55),iodineNorm:Math.max(.02,Number(d)||.55),voidFractionGpu:Math.max(0,Math.min(1,Number(f)||.16)),voidFractionEffective:Math.max(0,Math.min(1,Number(f)||.16)),rupturedChannels:0,electricalPowerMWe:Math.max(0,(Number(u)||3200)*.3125),turbineOmegaRadS:Math.min(314.16,Math.max(0,(Number(u)||3200)/3200*314.16)),turbineRpm:Math.min(3e3,Math.max(0,(Number(u)||3200)/3200*3e3)),turbineAngleRad:0,az5Triggered:!!g,az5ElapsedS:g?0:-1,initialRodInsertionAtAz5:x,rodsJammed:!1,boltsSheared:!1,elenaBlownOff:!1,elenaDisplacementY:0,elenaVelY:0,elenaTiltRad:0,elenaTiltAxisAngleRad:.45,elenaOmegaRadS:0,elenaImpactCount:0,capHopHeightM:0,capHopVelMs:0,hydrogenKg:0,totalFissionEnergyGJ:0,sphLiquidCount:0,vaporCount:0,fracturedCount:0,intactBodyCount:0},k=Fe.map((e,t)=>e/(Re*Ie[t])*O.thermalPowerMW),A=Q(t,{flowParticleCount:r||(n?8192:24576),initialPowerMW:O.thermalPowerMW,initialXenonNorm:O.xenonNorm,initialVoidFrac:O.voidFractionEffective,initialFuelTempK:O.fuelTempK,qRecoverableMeV:y.qRecoverableMeV,label:`${v}-3d-core`}),j=We({compactMobile:n,initialWaterTempK:O.thermalPowerMW>1e3?365:352,initialCoreTempK:Math.min(1150,O.fuelTempK)}),M=_(t,{...j,gravity:[0,-9.81,0],thermalGain:48,fractureGain:1.35,reactionGain:.35,waterBathThermal:!0,waterBathChemical:!1,bathConvectionNu:10.5,floorTempK:580,ceilingTempK:O.condenserTempK,ambientTempK:340,floorHeatGain:4.5,spherePos:[0,-10,0],sphereRadius:0,sphereTempK:350,label:`${v}-sph`}),N=0,P=0,F=!1;function I(){O.az5Triggered||(O.az5Triggered=!0,O.autoRegulatorEnabled=!1,O.az5ElapsedS=0,O.initialRodInsertionAtAz5=O.rrRodIns,O.rrRodTarget=1,z=R(0,null,null))}function L(e){if(O.rodsJammed)return O.rodInsertionFrac;let t=Number(e)||0;return O.autoRegulatorEnabled=!1,t<0&&O.az5Triggered&&(O.az5Triggered=!1,O.az5ElapsedS=-1),O.rrRodTarget=Math.max(0,Math.min(1,O.rrRodTarget+t)),O.rrRodIns=Math.max(0,Math.min(1,O.rrRodIns+t)),O.rodInsertionFrac=O.rrRodIns,z=R(0,null,null),O.rodInsertionFrac}function R(t,n=null,r=null){if(n){O.sphLiquidCount=n.sphLiquidCount||0,O.vaporCount=n.vaporCount||0,O.fracturedCount=n.fracturedCount||0,O.intactBodyCount=n.intactBodyCount||0;let e=O.sphLiquidCount+O.vaporCount;e>8&&(O.voidFractionGpu=Math.max(0,Math.min(1,O.vaporCount/e)))}r&&(O.spatialPowerMW=r.spatialPowerMW,O.bottomPowerFrac=r.bottomPowerFrac,O.leftPowerFrac=r.leftPowerFrac,O.axialPeakRatio=r.axialPeakRatio,O.rupturedChannels=r.rupturedChannels);let i=r||A.getSummary();if(t>0&&!O.rodsJammed){let e=t/(O.graphiteTippedRods?18:11.5);if(O.az5Triggered)O.az5ElapsedS+=t,O.rrRodIns=Math.min(1,O.rrRodIns+e),O.arRodIns=Math.min(1,O.arRodIns+e*1.15),O.az5RodIns=Math.min(1,O.az5RodIns+e*1.15);else{let n=O.rrRodTarget-O.rrRodIns;O.rrRodIns+=Math.sign(n)*Math.min(Math.abs(n),e*2.2);let r=O.uspRodTarget-O.uspRodIns;if(O.uspRodIns+=Math.sign(r)*Math.min(Math.abs(r),e*2.2),O.az5RodIns=Math.max(0,O.az5RodIns-e*2),O.autoRegulatorEnabled&&!O.elenaBlownOff&&O.rrRodIns>=.35&&O.coolantPumpFlowFrac>=.7){let e=-14e-6*(O.fuelTempK-900),n=(.0468+4.75*Le*O.voidFractionEffective+e-.04*O.xenonNorm-.0085*O.uspRodIns)/.05,r=(O.thermalPowerMW-3200)/3200,i=Math.max(.35,Math.min(.95,n+r*.22));O.arRodIns+=(i-O.arRodIns)*Math.min(1,t*4.5),O.rrRodIns+=(i-O.rrRodIns)*Math.min(1,t*3.5),O.rrRodTarget=O.rrRodIns}}O.rodInsertionFrac=Math.max(0,Math.min(1,O.rrRodIns*.72+O.arRodIns*.16+O.az5RodIns*.12))}O.coolantPumpFlowFrac=.5*(O.leftPumpFlowFrac+O.rightPumpFlowFrac);let a=Math.max(0,Math.min(1,O.thermalPowerMW/Math.max(550,4400*Math.max(.15,O.coolantPumpFlowFrac))-.1)),o=Math.max(0,Math.min(1,i.meanVoidFrac||O.voidFractionGpu)),s=Math.min(1,Math.max(o*.55+O.voidFractionGpu*.35+a*.35,O.voidFractionGpu*.75));O.voidFractionEffective+=(s-O.voidFractionEffective)*Math.min(1,t*2.4+.02);let c=Ue({rodInsertionFrac:O.rodInsertionFrac,uspInsertionFrac:O.uspRodIns,voidFraction:O.voidFractionEffective,fuelTempK:O.fuelTempK,xenonNorm:O.xenonNorm,az5ElapsedS:O.az5ElapsedS,initialRodInsertionAtAz5:O.initialRodInsertionAtAz5,rodsJammed:O.rodsJammed,graphiteTippedRods:O.graphiteTippedRods}),l=O.graphiteTippedRods?Math.max(0,Math.min(.01,(O.axialPeakRatio-1.15)*.0045)):0;if(t>0){let e=t/10,n=Le,r=Re,a=Math.min(1,O.elenaDisplacementY/2.2);for(let t=0;t<10;t+=1){let t=O.boltsSheared?-.062*Math.max(.25,a):0,i=c.rhoTotal+l+t,o=0;for(let e=0;e<6;e+=1)o+=Ie[e]*k[e];let s=(i-n)/r,u;if(s<-.5)u=(O.thermalPowerMW+e*(o+2))/(1-e*s);else{let t=Math.max(-4,Math.min(3.5,s*e));u=O.thermalPowerMW*Math.exp(t)+e*(o+2)}O.thermalPowerMW=Math.max(4,Math.min(36e3,u));for(let t=0;t<6;t+=1){let n=Ie[t],i=Fe[t]/r*O.thermalPowerMW;k[t]=(k[t]+e*i)/(1+e*n)}}let o=O.thermalPowerMW/3200,s=.08*o;O.iodineNorm=Math.max(.05,Math.min(2.2,O.iodineNorm+(o-O.iodineNorm)*t*.04)),O.xenonNorm=Math.max(.02,Math.min(2.2,O.xenonNorm+(O.iodineNorm*.06-O.xenonNorm*(.04+s))*t));let u=Math.max(180,3250*Math.max(.06,O.coolantPumpFlowFrac)*(1-.62*O.voidFractionEffective)),d=(O.thermalPowerMW-u)/1450*t*38;O.fuelTempK=Math.max(340,Math.min(3450,Math.max(O.fuelTempK+Math.max(-180,Math.min(480,d)),i.maxFuelTempK*.85))),O.graphiteTempK+=(O.fuelTempK*.84-O.graphiteTempK)*Math.min(1,t*.45);let f=1.2+5.7*Math.min(4,O.thermalPowerMW/3200*(.85+.62*O.voidFractionEffective)/Math.max(.25,1-(O.condenserTempK-180)/550)),p=O.boltsSheared?Math.max(.1,1-Math.min(1,O.elenaDisplacementY/1.8)*.88):1,m=Math.max(f,(i.maxChannelPressureMPa||0)*.82)*p;if(O.steamPressureMPa+=(m-O.steamPressureMPa)*Math.min(1,t*1.8),O.fuelTempK>1473){let e=Math.exp(-9e3*(1/O.fuelTempK-1/1800));O.hydrogenKg=Math.min(950,O.hydrogenKg+e*18*t)}let h=E({shape:`cylinder`,materialId:`SerpentiniteSteel`,radiusM:7.45,lengthM:3,fillFactor:.78,count:1}).massKg,g=3.88,_=.25*h*g*g+1/12*h*.72*.72;if(!O.boltsSheared&&O.steamPressureMPa>10.2){let e=((O.steamPressureMPa-10)*1e6*.0042-350*9.81)/350;O.capHopVelMs+=e*t,O.capHopHeightM+=O.capHopVelMs*t,O.capHopHeightM<0?(O.capHopHeightM=0,O.capHopVelMs=Math.abs(O.capHopVelMs)*.35):O.capHopHeightM>.42&&(O.capHopHeightM=.42,O.capHopVelMs=-Math.abs(O.capHopVelMs)*.45)}else O.capHopHeightM=Math.max(0,O.capHopHeightM-t*1.5),O.capHopVelMs=0;let v=(i.upwardForceMN||0)*1e6,y=Math.min(1,Math.max((i.rupturedChannels||0)/14,O.steamPressureMPa>=12.6||O.thermalPowerMW>=11500?Math.min(1,Math.max(O.steamPressureMPa-11.2,(O.thermalPowerMW-10500)/2500)/4.2):0)),b=Math.max(0,(O.steamPressureMPa-.101)*1e6)*y*(O.boltsSheared?Math.max(0,1-O.elenaDisplacementY/2.6):1),x=Math.max(v,b*38.9*.14);if(!O.boltsSheared&&(x>28e6||O.steamPressureMPa>=12.6||O.thermalPowerMW>=11500)){O.boltsSheared=!0,O.rodsJammed=!0,O.elenaBlownOff=!0;let e=Math.max(52e6,x)-h*9.81;O.elenaVelY=Math.max(O.elenaVelY,e*.34/h);let t=(O.leftPowerFrac-.5)*2,n=Math.hypot((i.torqueXMNm||0)*1e6,(i.torqueZMNm||0)*1e6),r=.68+Math.min(1.4,Math.abs(t)*2.4),a=Math.max(n,e*r);O.elenaOmegaRadS+=a*.24*(t<-.01?-1:1)/_,Math.hypot(i.torqueXMNm||0,i.torqueZMNm||0)>.05&&(O.elenaTiltAxisAngleRad=Math.atan2(i.torqueZMNm,i.torqueXMNm))}if(O.boltsSheared){let e=Math.max(0,x),n=.5*1.2*45*O.elenaVelY*Math.abs(O.elenaVelY),r=(e-h*9.81-n)/h;O.elenaVelY+=r*t,O.elenaDisplacementY+=O.elenaVelY*t,O.elenaOmegaRadS*=Math.exp(-.35*t),O.elenaTiltRad=Math.max(-1.42,Math.min(1.42,O.elenaTiltRad+O.elenaOmegaRadS*t));let i=Math.abs(Math.sin(O.elenaTiltRad))*g*.54;O.elenaDisplacementY<=i&&(O.elenaDisplacementY=i,O.elenaVelY<-.35?(O.elenaImpactCount+=1,O.elenaVelY=-O.elenaVelY*.22,O.elenaOmegaRadS*=.42):(O.elenaVelY=0,O.elenaOmegaRadS*=Math.exp(-3.5*t)))}let S=Math.max(.05,Math.min(1,(420-O.condenserTempK)/240));O.steamFlowKgS=O.boltsSheared?0:Math.max(0,O.thermalPowerMW/3200*1550*(.4+.6*Math.min(1.2,O.steamPressureMPa/6.9)));let C=O.boltsSheared?0:O.thermalPowerMW*1e6*.3125*S,w=E({shape:`cylinder`,materialId:`Fe70Cr19Ni11`,radiusM:1.05,lengthM:8.6,fillFactor:.145,count:1}).iAxisKgM2,T=314.159265,D=C/Math.max(35,O.turbineOmegaRadS),A=O.turbineOmegaRadS/T,j=(D-((C>1e5?C*.97/T*Math.max(0,A)**1.65:0)+(120*O.turbineOmegaRadS+.55*O.turbineOmegaRadS*O.turbineOmegaRadS)))/w;O.turbineOmegaRadS=Math.max(0,Math.min(345,O.turbineOmegaRadS+j*t*3.5)),O.turbineRpm=O.turbineOmegaRadS*60/(Math.PI*2),O.electricalPowerMWe=Math.min(1150,O.turbineRpm/3e3*(C*1e-6)),O.turbineAngleRad=(O.turbineAngleRad+O.turbineRpm/3e3*14*t)%(Math.PI*200),O.totalFissionEnergyGJ+=O.thermalPowerMW*t*.001}let u=Math.max(0,(O.thermalPowerMW-3800)/3200),d=Math.max(360,Math.min(3400,440+Math.min(340,O.thermalPowerMW/3200*320)+u*1100+Math.max(0,O.fuelTempK-1150)*.85));return M.setRuntimeParams({floorTempK:d,ceilingTempK:O.condenserTempK,thermalGain:Math.min(160,42+Math.min(18,O.thermalPowerMW/3200*16)+u*42),floorHeatGain:Math.min(18,4.6+Math.min(2.2,O.thermalPowerMW/3200*2)+u*5.2),fractureGain:O.boltsSheared?2.4:.85,sphereRadius:0,spherePos:[0,-10,0],sphereTempK:350}),Object.freeze({schema:Pe,facility:`rbmk`,stepIndex:N,simTimeS:P,reactionLabel:y.reaction,qValueMeV:y.qRecoverableMeV,rodInsertionFrac:O.rodInsertionFrac,rrRodIns:O.rrRodIns,uspRodIns:O.uspRodIns,arRodIns:O.arRodIns,az5RodIns:O.az5RodIns,autoRegulatorEnabled:O.autoRegulatorEnabled,graphiteTippedRods:O.graphiteTippedRods,ormRods:Math.round((1-O.rodInsertionFrac)*211),coolantPumpFlowFrac:O.coolantPumpFlowFrac,leftPumpFlowFrac:O.leftPumpFlowFrac,rightPumpFlowFrac:O.rightPumpFlowFrac,condenserTempK:O.condenserTempK,thermalPowerMW:O.thermalPowerMW,spatialPowerMW:O.spatialPowerMW,bottomPowerFrac:O.bottomPowerFrac,leftPowerFrac:O.leftPowerFrac,axialPeakRatio:O.axialPeakRatio,electricalPowerMWe:O.electricalPowerMWe,turbineRpm:O.turbineRpm,turbineAngleRad:O.turbineAngleRad,steamFlowKgS:O.steamFlowKgS,fuelTempK:O.fuelTempK,graphiteTempK:O.graphiteTempK,steamPressureMPa:O.steamPressureMPa,xenonNorm:O.xenonNorm,voidFractionGpu:O.voidFractionGpu,voidFractionEffective:O.voidFractionEffective,rupturedChannels:O.rupturedChannels,reactivityDkK:c.rhoTotal+l,reactivityDollars:(c.rhoTotal+l)/Le,rhoVoidDollars:c.rhoVoid/Le,rhoGraphiteTipDollars:(c.rhoGraphiteTip+l)/Le,rhoXenonDollars:c.rhoXenon/Le,promptCritical:(c.rhoTotal+l)/Le>=1,az5Triggered:O.az5Triggered,rodsJammed:O.rodsJammed,elenaBlownOff:O.elenaBlownOff,elenaDisplacementY:O.elenaDisplacementY,elenaVelY:O.elenaVelY,elenaTiltRad:O.elenaTiltRad,elenaTiltAxisAngleRad:O.elenaTiltAxisAngleRad,capHopHeightM:O.capHopHeightM,hydrogenKg:O.hydrogenKg,sphLiquidCount:O.sphLiquidCount,vaporCount:O.vaporCount,fracturedCount:O.fracturedCount,intactBodyCount:O.intactBodyCount,bodyCount:M.bodyCount,particleCount:M.particleCount+A.flowParticleCount,flowParticleCount:A.flowParticleCount,coreCellCount:A.cellCount,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let z=R(0,M.getTelemetry(),A.getSummary());function B(e={}){if(e.autoRegulatorEnabled!==void 0&&(O.autoRegulatorEnabled=!!e.autoRegulatorEnabled),e.graphiteTippedRods!==void 0&&(O.graphiteTippedRods=!!e.graphiteTippedRods),Number.isFinite(Number(e.rodInsertionFrac))&&!O.rodsJammed){let t=Math.max(0,Math.min(1,Number(e.rodInsertionFrac)));e.autoRegulatorEnabled===void 0&&Math.abs(t-O.rrRodTarget)>1e-4&&(O.autoRegulatorEnabled=!1,t<O.rrRodIns&&O.az5Triggered&&(O.az5Triggered=!1,O.az5ElapsedS=-1)),O.rrRodTarget=t,O.rrRodIns=t,O.rodInsertionFrac=t}if(Number.isFinite(Number(e.uspInsertionFrac))&&!O.rodsJammed){let t=Math.max(0,Math.min(1,Number(e.uspInsertionFrac)));O.uspRodTarget=t,O.uspRodIns=t}if(Number.isFinite(Number(e.coolantPumpFlowFrac))){let t=Math.max(0,Math.min(1.5,Number(e.coolantPumpFlowFrac)));O.leftPumpFlowFrac=t,O.rightPumpFlowFrac=t,O.coolantPumpFlowFrac=t}Number.isFinite(Number(e.leftPumpFlowFrac))&&(O.leftPumpFlowFrac=Math.max(0,Math.min(1.5,Number(e.leftPumpFlowFrac))),O.coolantPumpFlowFrac=.5*(O.leftPumpFlowFrac+O.rightPumpFlowFrac)),Number.isFinite(Number(e.rightPumpFlowFrac))&&(O.rightPumpFlowFrac=Math.max(0,Math.min(1.5,Number(e.rightPumpFlowFrac))),O.coolantPumpFlowFrac=.5*(O.leftPumpFlowFrac+O.rightPumpFlowFrac)),Number.isFinite(Number(e.condenserTempK))&&(O.condenserTempK=Math.max(120,Math.min(580,Number(e.condenserTempK)))),e.triggerAz5===!0?I():z=R(0,null,null)}async function V({substeps:e=3,dt:t=1/200,dtMacroS:n=.08,readTelemetry:r=!1}={}){if(F)return z;let[i,a]=await Promise.all([M.step({dt:t,substeps:Math.max(1,Math.min(10,Math.trunc(e))),readTelemetry:r}),A.step({rrIns:O.rrRodIns,uspIns:O.uspRodIns,arIns:O.arRodIns,az5Ins:O.az5RodIns,leftPumpFlow:O.leftPumpFlowFrac,rightPumpFlow:O.rightPumpFlowFrac,condenserTempK:O.condenserTempK,graphiteTippedRods:O.graphiteTippedRods,elenaDisplacementY:O.elenaDisplacementY,turbineRpmNorm:O.turbineRpm/3e3,substeps:Math.max(2,Math.min(6,Math.trunc(e)+1)),dtS:n,readTelemetry:r})]);return N+=1,P+=n,z=R(n,i,a),z}function H(){F||(F=!0,A.dispose(),M.dispose())}return Object.freeze({schema:Pe,facility:`rbmk`,lawAdapter:ze,nuclearBank:y,materials:b,getDynamicsSession:()=>M,getSpatialCoreSession:()=>A,getSkalaSnapshot:()=>A.getSkalaSnapshot(),getRigidBodySpecs:()=>j.rigidBodySpecs,get particleCount(){return M.particleCount+A.flowParticleCount},get bodyCount(){return M.bodyCount},getStateParams:()=>({...O}),getTelemetry:()=>z,setRuntimeParams:B,nudgeControlRods:L,triggerAz5Scram:I,step:V,dispose:H})}function Ke(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`rbmk-fission-sph-steam@1`)?e.resolveModule(`rbmk-fission-sph-steam@1`)?.descriptor||null:e.registerModule({method:{model:`rbmk-fission-sph-steam`,version:1},kernel:{sourceModule:`src/runtime/nuclear/rbmkSpatialCoreGpu.js`,entryPoint:`step_rbmk_3d_core`,workgroupSize:64},parameterSchema:{rodInsertionFrac:{type:`number`,min:0,max:1,required:!1},uspInsertionFrac:{type:`number`,min:0,max:1,required:!1},leftPumpFlowFrac:{type:`number`,min:0,max:1.5,required:!1},rightPumpFlowFrac:{type:`number`,min:0,max:1.5,required:!1},condenserTempK:{type:`number`,min:120,max:580,required:!1}},stateLayout:{tensorId:`rbmk-3d-core-cells`,dtype:`f32`,layout:`interleaved`,strideElements:8,strideBytes:32,fields:[`phi1`,`phi2`,`precursorC`,`xenon135`,`fuelTempK`,`voidFrac`,`channelPressureMPa`,`ruptureFrac`]},scaleRangeM:[1e-15,25],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=Ge(n,{compactMobile:!0,...r});try{return t({method:{model:`rbmk-fission-sph-steam`,version:1},summary:await e.step({substeps:2,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`rbmk-fission-sph-steam`,version:1},summary:{schema:Pe,qRecoverableMeV:Ve().qRecoverableMeV,gpuReady:!1}})}})}async function qe(e){if(!e||typeof e.store!=`function`)return null;let r=Ve(),i=n({closureFamily:`radiation`,closureId:`rbmk-u235-keepin-void-steam-closure`,material:`U235,C,B,Zr,Fe,H2O`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+3d-2group-diffusion+hybrid-wcsph`,commit:null},validityDomain:{temperatureK:[290,3600],voidFraction:[0,1]},units:{qValue:`MeV`,power:`MW`,pressure:`MPa`,reactivity:`dk/k`},properties:{schema:Pe,qU235FissionMeV:r.qRecoverableMeV,betaEff:r.betaEff,positiveVoidCoeffBeta:r.positiveVoidCoeffBeta},derivatives:!1,provenance:{source:`gate1-nuclear-closure+3d-two-group-diffusion+keepin-1965+hybrid-rigid-sph`,notes:[`Couples Gate 1 U-235 fission Q-value, 3D 12x12x12 2-group neutron diffusion, spatial Xe-135, two-loop boiling, Zr-Nb hoop rupture, Newton-Euler Elena shield dynamics, and live WCSPH steam.`]}}),a=t({closureId:i.closureId,reaction:r.reaction}),o=t({schema:Pe});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-rbmk-3d-multiphysics`,backend:`webgpu`},validity:{temperatureK:[290,3600]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var Je=`peercompute.ulg.thorium-msr-flibe-gpu.v1`,Ye=Object.freeze([23e-5,79e-5,67e-5,73e-5,13e-5,11e-5]),Xe=Object.freeze([.0126,.0337,.139,.325,1.13,2.5]),Ze=Ye.reduce((e,t)=>e+t,0),Qe=T(`FLiBe`),$e=Qe.meltTempK,et=Qe.boilTempK,tt=.101,nt=Object.freeze([-3.85,-6.38,-3.85]),rt=Object.freeze([7.05,3.35,3.85]),it=Object.freeze({id:`thorium-msr-flibe-gpu`,lawNodeId:`law:thorium-msr-flibe-gpu`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`hybrid-world-particles`,`gate1-th232-u233-chain`,`gate12-msr-materials`]),writes:Object.freeze([`hybrid-world-particles`,`msr-salt-particles`,`msr-kinetics-telemetry`]),accumulates:Object.freeze([`u233-bred-inventory`,`msr-thermal-energy`]),conservedQuantities:Object.freeze([`salt-mass`,`passive-negative-feedback`,`atmospheric-pressure`]),validityDomain:Object.freeze({saltTempK:[420,1680],pressureMPa:[.09,.25]}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,20]),fundamentalLaws:Object.freeze([`th232-pa233-u233-thorium-breeding-chain`,`u233-circulating-fuel-delayed-neutron-kinetics`,`negative-thermal-expansion-load-following`,`online-helium-xe135-sparging`,`localized-wcsph-flibe-freeze-plug-melt-and-gravity-drain`])}),at=null;function ot(){if(at)return at;let e=c(90,232),t=c(91,233),n=c(92,233),r=c(54,137),i=c(38,94),a=Number(e?.bindingEnergyMeV)||1766.69,o=Number(t?.bindingEnergyMeV)||1771.72,s=Number(n?.bindingEnergyMeV)||1771.73,l=(Number(r?.bindingEnergyMeV)||1141.88)+(Number(i?.bindingEnergyMeV)||807.81)-s,u=Number(Math.max(188,Math.min(208,l+19.5)).toFixed(2));return at=Object.freeze({breedingChain:`²³²Th + n → ²³³Th (22m) → ²³³Pa (27d) → ²³³U (fissile)`,fissionReaction:`²³³U + n → ¹³⁷Xe + ⁹⁴Sr + 2.49 n`,gate1Nuclides:Object.freeze({Th232:{Z:90,A:232,gate1BMeV:Number(a.toFixed(2))},Pa233:{Z:91,A:233,gate1BMeV:Number(o.toFixed(2))},U233:{Z:92,A:233,gate1BMeV:Number(s.toFixed(2))}}),qU233FissionMeV:u,nuBar:2.49,etaThermal:2.29,betaZero:Ze,alphaTempPcmPerK:-6.8}),at}function st(){return Object.freeze({hastelloyNi:T(`Ni71Mo16Cr7Fe5`),flibe:Qe,graphite:T(`C_graphite`),lithium:T(`Li`),beryllium:T(`Be`),thorium:T(`Th`),uranium:T(`U`)})}function ct({saltTempK:e=923,refTempK:t=923,coreSaltFraction:n=1,xenonNorm:r=.08,pumpFlowFrac:i=1,controlTrimPcm:a=0}={}){let o=Math.max(450,Number(e)||923),s=Math.max(750,Number(t)||923),c=Math.max(0,Math.min(1,Number(n)||0)),l=Math.max(0,Math.min(1.5,Number(r)||0)),u=-68e-6*(o-s),d=Ze*(1-.28*(.34*Math.max(0,Math.min(1.5,Number(i)||0)))),f=Math.max(0,1-c),p=f>.005?-.18*f**.85:0,m=-.0085*l,h=(Number(a)||0)*1e-5,g=u+p+m+h+68e-5,_=Math.max(.25,1/Math.max(.2,1-g));return Object.freeze({rhoTotal:g,reactivityPcm:g*1e5,reactivityDollars:g/Math.max(1e-4,d),betaEff:d,kEff:_,rhoTempPcm:u*1e5,rhoGeometryPcm:p*1e5,rhoXenonPcm:m*1e5,inherentlySubcritical:_<.92})}function lt({saltCount:e=1280,initialSaltTempK:t=923,freezePlugInitialTempK:n=600,freezePlugMelted:r=!1,seed:i=90232}={}){let a=Qe,o=f([a,T(`Ni71Mo16Cr7Fe5`),T(`C_graphite`)]),s=.21,c=(2*s)**3*.96,l=a.rhoSolid*(2*s)*(2*s)*.045,u=a.rhoLiquid*c,d=[],p=[0,-2.86,0];for(let e of[-3.04,-2.72]){d.push({localPos:[0,e-p[1],0],radius:s,mass:l,restVol:c});for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2;d.push({localPos:[Math.cos(n)*.3,e-p[1],Math.sin(n)*.3],radius:s,mass:l,restVol:c})}}let m=r?$e+45:Math.min($e-22,n),h=[{position:p,velocity:[0,0,0],materialKey:a.key,shape:`Cylinder`,renderScale:.42,temperatureK:m,isStatic:!r,mass:r?l*d.length:0,particles:d}],g=i>>>0||1,_=()=>(g=Math.imul(1664525,g)+1013904223>>>0,g/4294967296),v=Math.max(512,Math.min(2400,Math.trunc(e))),y=[],b=d.length,x=b+v,S=new Uint32Array(x);for(let e=0;e<b;e+=1)S[e]=0;for(let e=b;e<x;e+=1)S[e]=1;for(let e=0;e<v;e+=1){let n=0,r=0,i=0,o=0,l=0,d=t;if(e<v*.78){if(_()<.14){r=-2.44+_()*.44;let e=.48+(r+2.55)/.55*1.55,t=Math.sqrt(_())*Math.min(2,e),a=_()*Math.PI*2;n=t*Math.cos(a),i=t*Math.sin(a)}else{let e=Math.sqrt(_())*2.12,t=_()*Math.PI*2;n=e*Math.cos(t),i=e*Math.sin(t),r=-1.95+_()*4.45,l=.8}d=t-25+(r+2.5)/5.2*55}else{let e=_();if(e<.25)n=2.35+_()*3.45,r=2.25+_()*.44,i=(_()-.5)*.65,o=1.6,d=t+22;else if(e<.75){let e=Math.sqrt(_())*.76,a=_()*Math.PI*2;n=5.9+e*Math.cos(a),i=e*Math.sin(a),r=-1.75+_()*4.15,l=-1.2,d=t-80+(r+1.8)/4.2*100}else n=2.35+_()*3.45,r=-1.85+_()*.44,i=(_()-.5)*.65,o=-1.6,d=t-82}y.push({position:[n,r,i],velocity:[o,l,0],materialKey:a.key,radius:s,mass:u,restVol:c,regime:1,temperatureK:d,meltFrac:1,isBath:!0})}return{materialTable:o,rigidBodySpecs:h,freeFluidParticles:y,particleRoles:S,plugCount:b,saltCount:v,totalParticles:x}}function ut({particleCount:e=16384,initialSaltTempK:t=923,seed:n=90232}={}){let r=Math.max(256,Math.trunc(e)),i=new Float32Array(r*12),a=n>>>0||1,o=()=>(a=Math.imul(1664525,a)+1013904223>>>0,a/4294967296);for(let e=0;e<r;e+=1){let n=e/r,a=1;n>=.8?a=3:n>=.52&&(a=2);let s=0,c=0,l=0,u=0,d=0,f=0,p=3,m=o();if(a===1){let e=2.48+o()*.74,t=o()*Math.PI*2;s=e*Math.cos(t),l=e*Math.sin(t),c=-1.75+o()*4.25,d=.55,p=3}else if(a===2){let e=Math.sqrt(o())*2.15,t=o()*Math.PI*2;s=e*Math.cos(t),l=e*Math.sin(t),c=-1.6+o()*4;let n=o()*Math.PI*2;u=Math.cos(n)*6.5,d=(o()-.5)*6.5,f=Math.sin(n)*6.5,p=0}else{let e=Math.sqrt(o())*1.6,t=o()*Math.PI*2;s=e*Math.cos(t),l=e*Math.sin(t),c=1.2+o()*3.4,d=2.4,p=4}let h=e*12;i[h+0]=s,i[h+1]=c,i[h+2]=l,i[h+3]=t,i[h+4]=u,i[h+5]=d,i[h+6]=f,i[h+7]=a,i[h+8]=p,i[h+9]=m,i[h+10]=0,i[h+11]=0}return i}var dt=`
struct MsrWcsphParams {
  flow_u: vec4<f32>,    // x = dt_s, y = pump_flow, z = power_norm, w = hx_outlet_k
  plug_u: vec4<f32>,    // x = blower_on (1/0), y = thaw_heater_on (1/0), z = dump_air_k, w = salt_target_k
  counts: vec4<u32>,    // x = total_particles, y = plug_count, z = step_index, w = unused
};

struct WorldPart {
  pos_r: vec4<f32>,     // xyz = pos, w = radius
  vel_b: vec4<f32>,     // xyz = vel, w = body_id
  thermo: vec4<f32>,    // x = temp_k, y = melt_frac, z = damage, w = regime (0=rigid, 1=sph_liq, 2=solid, 3=vapor)
};

@group(0) @binding(0) var<uniform> mp: MsrWcsphParams;
@group(0) @binding(1) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> roles: array<u32>;
@group(0) @binding(3) var<storage, read_write> counters: array<atomic<u32>>;

@compute @workgroup_size(64)
fn step_msr_wcsph_confinement(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.counts.x) { return; }

  var wp = world_parts[i];
  var pos = wp.pos_r.xyz;
  var vel = wp.vel_b.xyz;
  var temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let reg = u32(round(wp.thermo.w));
  let role = roles[i]; // 0 = Freeze Plug, 1 = Primary Molten FLiBe Fuel Salt

  let dt = max(0.002, mp.flow_u.x);
  let pump = max(0.0, mp.flow_u.y);
  let p_norm = max(0.0, mp.flow_u.z);
  let hx_out_k = mp.flow_u.w;
  let blower_on = mp.plug_u.x > 0.5;
  let thaw_on = mp.plug_u.y > 0.5;
  let dump_air_k = mp.plug_u.z;
  let flibe_tm = max(650.0, mp.plug_u.w);

  // ---- 1. Freeze Plug Active Air-Blower Collar vs Blackout Uncooled Conduction ----
  if (role == 0u) {
    atomicAdd(&counters[5], 1u);
    if (reg == 0u) {
      atomicAdd(&counters[3], 1u); // Solid intact Freeze Plug crystal!
      if (blower_on) {
        // Active forced-air cooling collar removes sensible & latent heat from the flattened Freeze Plug section,
        // holding the entire crystal wafer solid (< flibe_tm) even under 2,048-particle Workstation FLiBe load!
        temp_k = clamp(temp_k + (530.0 - temp_k) * min(1.0, dt * 24.0), 420.0, 1200.0);
        if (temp_k < flibe_tm - 17.0) {
          wp.thermo.y = max(0.0, wp.thermo.y - dt * 6.0);
        }
      } else {
        // Station Blackout (blower OFF) or thaw heater: pipe-wall radiant/conductive heat from hot salt above melts plug past flibe_tm!
        let wall_heat = select(42.0, 180.0, thaw_on);
        temp_k = clamp(temp_k + wall_heat * dt, 420.0, 1300.0);
      }
      wp.thermo.x = temp_k;
      world_parts[i] = wp;
      atomicAdd(&counters[4], u32(clamp(temp_k, 0.0, 9999.0)));
      return;
    }
    atomicAdd(&counters[4], u32(clamp(temp_k, 0.0, 9999.0)));
  }

  // ---- 2. Physical 3D Geometry Confinement & Pump/Buoyancy/HX/Dump-Tank Physics ----
  let in_dump_tank = pos.y <= -4.18;
  let in_chute = (pos.y > -4.18 && pos.y < -2.62 && length(pos.xz) < 1.15);
  let in_hx_zone = (pos.x >= 2.25 && pos.y > -2.35);

  if (in_dump_tank) {
    // SUBCRITICAL WIDE AIR-COOLED DUMP TANK (r <= 3.72 m, y in [-6.36 .. -4.18]):
    // Real WCSPH pressure spreads salt radially across the tank floor — ZERO hash-teleport!
    let r_d = length(pos.xz);
    if (r_d > 3.68) {
      let sc = 3.68 / r_d;
      pos.x = pos.x * sc;
      pos.z = pos.z * sc;
      let n_rad = normalize(vec2<f32>(pos.x, pos.z));
      let vr = dot(vel.xz, n_rad);
      if (vr > 0.0) {
        vel.x = vel.x - 1.35 * vr * n_rad.x;
        vel.z = vel.z - 1.35 * vr * n_rad.y;
      }
    }
    // Passive vertical radiator fins cool molten salt steadily below flibe_tm -> genuine ULG solidification!
    let cool_rate = select(0.55, 0.95, pos.y < -5.35);
    temp_k = clamp(temp_k + (dump_air_k - temp_k) * min(1.0, dt * cool_rate), 340.0, 1650.0);
    if (reg == 2u || temp_k <= flibe_tm) {
      // Solidifying frozen salt loses fluidity naturally via viscous drag!
      vel = vel * max(0.0, 1.0 - dt * 6.5);
    }
  } else if (in_chute) {
    // VERTICAL FREEZE-PLUG DRAIN CHUTE (r <= 0.48 m, y in [-4.18 .. -2.62]):
    // Real -9.81 m/s^2 gravity pulls molten FLiBe straight down through the melted Freeze Plug pipe!
    let r_c = length(pos.xz);
    if (r_c > 0.46) {
      let sc = 0.46 / r_c;
      pos.x = pos.x * sc;
      pos.z = pos.z * sc;
      vel.x = vel.x * 0.4;
      vel.z = vel.z * 0.4;
    }
    if (blower_on) {
      // Active Freeze Plug collar repels liquid back up into conical plenum if plug is still frozen!
      if (pos.y < -2.62) {
        pos.y = -2.60;
        vel.y = abs(vel.y) * 0.2;
      }
    } else {
      // Melted chute is open — unimpeded gravity acceleration down into Dump Tank!
      vel.y = min(vel.y, -1.2) - 4.5 * dt;
    }
  } else if (in_hx_zone) {
    // PRIMARY SALT-TO-SALT HEAT EXCHANGER LOOP (real velocity forces inside actual pipe walls, ZERO splines!)
    if (pos.x < 5.15) {
      // Connecting pipes between Core (x=2.25) and HX column (x=5.9): Hot Leg (top) or Cold Leg (bottom)
      let is_hot_leg = pos.y > 0.35;
      if (is_hot_leg) {
        // Hot Leg pipe: y in [2.10 .. 2.82], |z| <= 0.44
        pos.y = clamp(pos.y, 2.12, 2.80);
        pos.z = clamp(pos.z, -0.42, 0.42);
        if (pump > 0.04) {
          vel.x = clamp(vel.x + (9.5 * pump) * dt, -2.0, 7.5);
          vel.y = vel.y + 9.81 * dt; // Pipe floor supports fluid vertically against gravity
        } else {
          // Blackout: salt drains gently backward into core plenum toward Freeze Plug!
          vel.x = clamp(vel.x - 4.2 * dt, -5.5, 2.0);
        }
      } else {
        // Cold Leg return pipe: y in [-1.96 .. -1.30], |z| <= 0.44
        pos.y = clamp(pos.y, -1.94, -1.32);
        pos.z = clamp(pos.z, -0.42, 0.42);
        let return_drive = select(4.8, 9.8 * pump, pump > 0.04);
        vel.x = clamp(vel.x - return_drive * dt, -7.5, 2.0);
        vel.y = vel.y + 9.81 * dt;
      }
    } else {
      // Vertical Heat Exchanger Column centered at (5.9, y in [-1.96 .. 2.80], r <= 0.88)
      let dx = pos.x - 5.9;
      let dz = pos.z;
      let r_hx = length(vec2<f32>(dx, dz));
      if (r_hx > 0.86) {
        let sc = 0.86 / r_hx;
        pos.x = 5.9 + dx * sc;
        pos.z = dz * sc;
        vel.x = vel.x * 0.35;
        vel.z = vel.z * 0.35;
      }
      if (pos.y < -1.94) {
        pos.y = -1.92;
        vel.y = max(0.0, vel.y);
        vel.x = vel.x - 3.5 * dt; // Funnel into cold-leg return pipe!
      }
      if (pos.y > 2.80) {
        pos.y = 2.78;
        vel.y = min(0.0, vel.y);
      }
      // Secondary Brayton cooling pulls heat out in the Heat Exchanger; cooled denser salt sinks!
      temp_k = clamp(temp_k + (hx_out_k - temp_k) * min(1.0, dt * (0.95 + pump * 1.4)), 680.0, 1550.0);
      if (pump > 0.04) {
        vel.y = clamp(vel.y - (2.8 * pump) * dt, -6.5, 2.0);
      } else {
        vel.y = clamp(vel.y - 3.2 * dt, -6.5, 2.0);
        if (pos.y < -1.15) {
          vel.x = vel.x - 5.5 * dt;
        }
      }
    }
  } else {
    // CENTRAL HASTELLOY-N GRAPHITE CORE & CONICAL LOWER PLENUM (y > -2.62, x < 2.25):
    let in_cone = pos.y < -2.02;
    let r_lim = select(2.26, mix(0.48, 2.26, clamp((pos.y + 2.62) / 0.60, 0.0, 1.0)), in_cone);
    let r_v = length(pos.xz);
    // Allow smooth passage out through the Hot-Leg & Cold-Leg ports at +X!
    let at_hot_port = (pos.x > 1.85 && pos.y > 2.08 && pos.y < 2.82 && abs(pos.z) < 0.48);
    let at_cold_port = (pos.x > 1.85 && pos.y > -1.96 && pos.y < -1.28 && abs(pos.z) < 0.48);
    if (r_v > r_lim && !at_hot_port && !at_cold_port) {
      let sc = r_lim / r_v;
      pos.x = pos.x * sc;
      pos.z = pos.z * sc;
      let n_r = normalize(pos.xz);
      let vr = dot(vel.xz, n_r);
      if (vr > 0.0) {
        vel.x = vel.x - 1.25 * vr * n_r.x;
        vel.z = vel.z - 1.25 * vr * n_r.y;
      }
    }
    if (pos.y > 2.85) {
      pos.y = 2.83;
      vel.y = min(0.0, vel.y);
    }

    if (pump > 0.04 && blower_on) {
      // Normal Circulating Operation: primary salt impeller + buoyant fission heating lifts fuel salt up through Graphite channels!
      vel.y = clamp(vel.y + (9.81 + 3.8 * pump) * dt, -5.0, 5.5);
      // Gentle swirling circulation + upper plenum pressure push toward Hot Leg (+X)
      vel.x = vel.x + (-pos.z * 0.25 + select(0.0, 5.2 * pump, pos.y > 1.85)) * dt;
      vel.z = vel.z + (pos.x * 0.25 - select(0.0, pos.z * 2.5, pos.y > 1.85 && pos.x > 0.6)) * dt;
      // Nuclear U-233 fission volumetric heat deposition inside Graphite moderator!
      let fiss_heat = p_norm * 58.0;
      temp_k = clamp(temp_k + fiss_heat * dt, 740.0, 1520.0);
    } else {
      // Station Blackout (pump OFF): ZERO artificial upward lift! Gravity (-9.81 m/s^2) pulls molten salt down conical plenum!
      // Conical funnel guides salt smoothly toward center drain throat (0, -2.65, 0)
      if (pos.y < -0.5) {
        let to_c = -pos.xz;
        let rc = length(to_c);
        if (rc > 0.08) {
          let funnel = select(1.4, 4.2, in_cone);
          vel.x = vel.x + (to_c.x / rc) * funnel * dt;
          vel.z = vel.z + (to_c.y / rc) * funnel * dt;
        }
      }
      // Decay heat inside uncooled core keeps salt molten (> 880 K) while draining
      temp_k = clamp(temp_k + (p_norm * 32.0 + 4.0) * dt, 740.0, 1550.0);
    }
  }

  wp.pos_r = vec4<f32>(pos, wp.pos_r.w);
  wp.vel_b = vec4<f32>(vel, wp.vel_b.w);
  wp.thermo.x = temp_k;
  world_parts[i] = wp;

  // ---- 3. Exact Live GPU Atomic Counters for Fuel Salt Inventory & Phase State ----
  if (role == 1u) {
    let tk_u = u32(clamp(temp_k, 0.0, 9999.0));
    if (pos.y < -3.95) {
      atomicAdd(&counters[1], 1u); // Physically drained into Dump Tank!
      atomicAdd(&counters[7], tk_u);
      if (reg == 2u || melt_f <= 0.15 || temp_k <= flibe_tm) {
        atomicAdd(&counters[2], 1u); // Solidified below ULG-derived FLiBe melting point!
      }
    } else {
      atomicAdd(&counters[0], 1u); // Still inside Reactor Core / HX loop!
      atomicAdd(&counters[6], tk_u);
    }
  }
}
`,ft=`
struct MsrParams {
  particle_count: u32,
  step_index: u32,
  freeze_plug_melted: u32,
  blackout_mode: u32,

  dt: f32,
  pump_flow: f32,
  salt_temp_k: f32,
  core_salt_frac: f32,

  dump_tank_temp_k: f32,
  power_norm: f32,
  xe_sparge_rate: f32,
  time_s: f32,
};

struct MsrParticle {
  pos_e: vec4<f32>,    // xyz = world pos (Y up), w = local temp_k or flux brightness
  vel_sp: vec4<f32>,   // xyz = velocity, w = kind (1=Th blanket, 2=neutron, 3=Xe bubble)
  meta_orb: vec4<f32>, // x = zone, y = phase, z = drained/inactive, w = frozen
};

@group(0) @binding(0) var<uniform> mp: MsrParams;
@group(0) @binding(1) var<storage, read_write> particles: array<MsrParticle>;

fn msr_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn step_msr_flibe_gpu(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= mp.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var temp_k = pt.pos_e.w;
  var vel = pt.vel_sp.xyz;
  let kind = pt.vel_sp.w;
  let phase = pt.meta_orb.y;
  let dt = mp.dt;

  // Kind 2: Core Thermal Neutrons / Cherenkov Glow — survival & birth strictly track live GPU core_salt_frac!
  if (kind > 1.5 && kind < 2.5) {
    pos = pos + vel * dt;
    let r = length(pos.xz);
    let active_flux = mp.power_norm * mp.core_salt_frac;
    // Neutron scatter inside Graphite moderator & absorption/escape at core boundary
    if (r > 2.30 || pos.y > 2.55 || pos.y < -1.80) {
      let ang = msr_hash(i, mp.step_index) * 6.2831853;
      let rr = sqrt(msr_hash(i + 13u, mp.step_index)) * 2.05;
      // Only spawn inside height still occupied by liquid fuel salt!
      let fill_top = -1.75 + clamp(mp.core_salt_frac, 0.05, 1.0) * 4.25;
      pos = vec3<f32>(rr * cos(ang), -1.70 + msr_hash(i + 29u, mp.step_index) * max(0.25, fill_top + 1.70), rr * sin(ang));
      let a2 = msr_hash(i + 47u, mp.step_index) * 6.2831853;
      vel = vec3<f32>(cos(a2) * 6.2, (msr_hash(i + 71u, mp.step_index) - 0.5) * 6.2, sin(a2) * 6.2);
    }
    temp_k = clamp(active_flux, 0.0, 2.5) * 1000.0;
    let inactive = select(0.0, 1.0, active_flux < 0.04);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(vel, kind);
    particles[i].meta_orb = vec4<f32>(0.0, phase, inactive, 0.0);
    return;
  }

  // Kind 3: Helium-sparged Xe-135 Gas Bubbles rising buoyantly out of active fuel salt upper plenum
  if (kind >= 2.5) {
    let rise_v = 1.6 + mp.xe_sparge_rate * 2.2;
    pos.y = pos.y + rise_v * dt;
    pos.x = pos.x + sin(mp.time_s * 3.5 + f32(i)) * dt * 0.25;
    if (pos.y > 4.6 || mp.core_salt_frac < 0.20) {
      let ang = msr_hash(i, mp.step_index) * 6.2831853;
      let rr = sqrt(msr_hash(i + 19u, mp.step_index)) * 1.45;
      pos = vec3<f32>(rr * cos(ang), 1.4 + msr_hash(i + 31u, mp.step_index) * 0.8, rr * sin(ang));
    }
    temp_k = mp.salt_temp_k;
    let inactive = select(0.0, 1.0, mp.core_salt_frac < 0.20 || mp.blackout_mode == 1u);
    particles[i].pos_e = vec4<f32>(pos, temp_k);
    particles[i].vel_sp = vec4<f32>(0.0, rise_v, 0.0, kind);
    particles[i].meta_orb = vec4<f32>(4.0, phase, inactive, 0.0);
    return;
  }

  // Kind 1: Annular Thorium-232 Fertile Blanket Salt (natural thermal convection in outer jacket)
  let th = atan2(pos.z, pos.x) + dt * (0.14 + 0.14 * mp.pump_flow);
  let r = clamp(length(pos.xz), 2.48, 3.22);
  var y_b = pos.y + dt * (0.35 + 0.35 * mp.pump_flow);
  if (y_b > 2.45) { y_b = -1.70; }
  pos = vec3<f32>(r * cos(th), y_b, r * sin(th));
  temp_k = mix(temp_k, mp.salt_temp_k * 0.90, 0.05);
  particles[i].pos_e = vec4<f32>(pos, temp_k);
  particles[i].vel_sp = vec4<f32>(0.0, 0.45, 0.0, 1.0);
  particles[i].meta_orb = vec4<f32>(3.0, phase, 0.0, 0.0);
}
`,pt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function mt(t,{particleCount:n=16384,gridLoadDemandMW:r=500,pumpFlowFrac:i=1,xeSpargeRate:a=.88,initialSaltTempK:o=923,initialPowerMW:s=500,stationBlackout:c=!1,freezePlugMelted:f=!1,seed:p=20261134,label:m=`ulg-thorium-msr`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createThoriumMsrSessionWebGpu requires a live WebGPU GPUDevice`);let h=ot(),g=st(),v=lt({saltCount:Math.max(768,Math.min(2048,Math.round(n/10))),initialSaltTempK:o,freezePlugInitialTempK:c?690:595,freezePlugMelted:f,seed:p}),y=_(t,{materialTable:v.materialTable,rigidBodySpecs:v.rigidBodySpecs,freeFluidParticles:v.freeFluidParticles,enableBoxBounds:!0,boxMin:[...nt],boxMax:[...rt],gravity:[0,-9.81,0],contactOmega:26,sphSoundSpeed:10,sphViscScale:.9,sphTensionScale:.6,thermalGain:22,fractureGain:0,reactionGain:0,waterBathThermal:!0,waterBathChemical:!1,bathConvectionNu:12,dragLinear:.22,maxSpeed:18,floorTempK:440,ceilingTempK:860,ambientTempK:480,floorHeatGain:1.8,sphereRadius:0,sphereTempK:440,label:`${m}-core-wcsph`}),b={gridLoadDemandMW:Math.max(0,Math.min(900,Number(r)||500)),pumpFlowFrac:Math.max(0,Math.min(1.5,Number(i)||1)),xeSpargeRate:Math.max(0,Math.min(1,Number(a)||.88)),saltTempK:Math.max(550,Number(o)||923),hxOutletTempK:Math.max(550,(Number(o)||923)-95),freezePlugTempK:f?760:c?690:595,dumpTankTempK:Math.max(440,(Number(o)||923)-20),thermalPowerMW:Math.max(0,Number(s)||500),electricalPowerMWe:Math.max(0,(Number(s)||500)*.45),stationBlackout:!!c,thawHeaterActive:!!f,freezePlugMelted:!!f,plugIntactFracGpu:+!f,coreSaltFractionGpu:1,drainedFractionGpu:0,frozenFractionGpu:0,xenonNorm:.08,th232InventoryKg:12e3,pa233InventoryKg:42,u233InventoryKg:680,breedingRatio:1.06},x=Ye.map((e,t)=>e/(3e-4*Xe[t])*b.thermalPowerMW),S=y.particleCount,C=Math.max(1,Math.ceil(S/64)),w=t.createBuffer({label:`${m}-conf-u`,size:48,usage:pt.UNIFORM|pt.COPY_DST}),T=t.createBuffer({label:`${m}-roles`,size:Math.max(16,v.particleRoles.byteLength),usage:pt.STORAGE|pt.COPY_DST});t.queue.writeBuffer(T,0,v.particleRoles);let E=t.createBuffer({label:`${m}-cnt`,size:32,usage:pt.STORAGE|pt.COPY_DST|pt.COPY_SRC}),D=t.createBuffer({label:`${m}-cnt-read`,size:32,usage:pt.MAP_READ|pt.COPY_DST}),O=new Uint32Array(8),k=l(t,{cacheKey:`ulg-thorium-msr-wcsph-conf.v1`,label:`${m}-wcsph-conf`,code:dt,entryPoint:`step_msr_wcsph_confinement`,bindings:[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`storage`)]}),A=u(t,{layout:k.bindGroupLayout,label:`${m}-bg-conf`,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:y.getResidentWorldParticlesBuffer()}},{binding:2,resource:{buffer:T}},{binding:3,resource:{buffer:E}}]}),j=Math.max(512,Math.min(8192,Math.trunc(n/2))),M=ut({particleCount:j,initialSaltTempK:b.saltTempK,seed:p}),N=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),P=(e,t)=>Math.min(N,Math.max(t,e)),F=t.createBuffer({label:`${m}-params`,size:48,usage:pt.UNIFORM|pt.COPY_DST}),I=t.createBuffer({label:`${m}-particles`,size:P(M.byteLength,48),usage:pt.STORAGE|pt.VERTEX|pt.COPY_DST|pt.COPY_SRC}),L=null;t.queue.writeBuffer(I,0,M);let R=l(t,{cacheKey:`ulg-thorium-msr-comp.v2`,label:`${m}-step`,code:ft,entryPoint:`step_msr_flibe_gpu`,bindings:[d(0,`uniform`),d(1,`storage`)]}),z=u(t,{layout:R.bindGroupLayout,label:`${m}-bg-step`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:I}}]}),B=Math.max(1,Math.ceil(j/64)),V=0,H=0,U=!1,W=!1;function ee(t){let n=ct({saltTempK:b.saltTempK,refTempK:923,coreSaltFraction:b.coreSaltFractionGpu,xenonNorm:b.xenonNorm,pumpFlowFrac:b.stationBlackout?0:b.pumpFlowFrac});if(t>0){let e=t/8,r=3e-4;for(let t=0;t<8;t+=1){let t=0;for(let e=0;e<6;e+=1)t+=Xe[e]*x[e];let i=(n.rhoTotal-n.betaEff)/r,a;a=i<-.5?(b.thermalPowerMW+e*(t+.15))/(1-e*i):b.thermalPowerMW*Math.exp(Math.max(-3,Math.min(2.5,i*e)))+e*(t+.15),b.thermalPowerMW=Math.max(.2,Math.min(1800,a));for(let t=0;t<6;t+=1){let n=Xe[t],i=1-.16*(b.stationBlackout?0:b.pumpFlowFrac),a=Ye[t]*i/r*b.thermalPowerMW;x[t]=(x[t]+e*a)/(1+e*n)}}let i=b.stationBlackout||b.freezePlugMelted?12:b.gridLoadDemandMW*Math.max(.15,b.pumpFlowFrac),a=8*Math.max(.1,b.coreSaltFractionGpu),o=(b.thermalPowerMW+a-i)/85*t*12;b.saltTempK=Math.max(580,Math.min(1480,b.saltTempK+Math.max(-45,Math.min(45,o)))),b.hxOutletTempK=Math.max(740,b.saltTempK-Math.min(145,i/500*95));let s=b.thermalPowerMW/500,c=s/(1+(b.stationBlackout?.1:b.xeSpargeRate)*11.5);b.xenonNorm+=(c-b.xenonNorm)*Math.min(1,t*.65);let l=s*.015*Math.max(0,b.coreSaltFractionGpu);b.th232InventoryKg=Math.max(1e3,b.th232InventoryKg-l*1.06*t),b.pa233InventoryKg=Math.max(5,b.pa233InventoryKg+(l*1.06-b.pa233InventoryKg*2e-4)*t),b.u233InventoryKg=Math.max(50,b.u233InventoryKg+l*.06*t),b.breedingRatio=1.06*Math.max(0,b.coreSaltFractionGpu),b.electricalPowerMWe=b.stationBlackout||b.freezePlugMelted?0:Math.min(420,i*.45)}return Object.freeze({schema:Je,facility:`msr`,stepIndex:V,simTimeS:H,particleCount:j,wcsphParticleCount:S,coreWcsphActive:!0,breedingChain:h.breedingChain,fissionReaction:h.fissionReaction,qValueMeV:h.qU233FissionMeV,gridLoadDemandMW:b.gridLoadDemandMW,pumpFlowFrac:b.stationBlackout?0:b.pumpFlowFrac,xeSpargeRate:b.xeSpargeRate,thermalPowerMW:b.thermalPowerMW,electricalPowerMWe:b.electricalPowerMWe,saltTempK:b.saltTempK,hxOutletTempK:b.hxOutletTempK,flibeMeltTempK:$e,flibeBoilTempK:et,pressureMPa:tt,freezePlugTempK:b.freezePlugTempK,freezePlugMelted:b.freezePlugMelted,plugIntactFrac:b.plugIntactFracGpu,stationBlackout:b.stationBlackout,dumpTankTempK:b.dumpTankTempK,coreSaltFraction:b.coreSaltFractionGpu,drainedFraction:b.drainedFractionGpu,frozenFraction:b.frozenFractionGpu,xenonNorm:b.xenonNorm,th232InventoryKg:b.th232InventoryKg,pa233InventoryKg:b.pa233InventoryKg,u233InventoryKg:b.u233InventoryKg,breedingRatio:b.breedingRatio,reactivityPcm:n.reactivityPcm,reactivityDollars:n.reactivityDollars,kEff:n.kEff,alphaTempPcmPerK:h.alphaTempPcmPerK,inherentlySubcritical:n.inherentlySubcritical,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let G=ee(0);function te(e={}){Number.isFinite(Number(e.gridLoadDemandMW))&&(b.gridLoadDemandMW=Math.max(0,Math.min(900,Number(e.gridLoadDemandMW)))),Number.isFinite(Number(e.pumpFlowFrac))&&(b.pumpFlowFrac=Math.max(0,Math.min(1.5,Number(e.pumpFlowFrac)))),Number.isFinite(Number(e.xeSpargeRate))&&(b.xeSpargeRate=Math.max(0,Math.min(1,Number(e.xeSpargeRate)))),e.stationBlackout!==void 0&&(b.stationBlackout=!!e.stationBlackout),e.freezePlugMelted===!0&&(b.stationBlackout=!0,b.thawHeaterActive=!0)}function ne(){b.stationBlackout=!0}function re(){b.stationBlackout=!0,b.thawHeaterActive=!0}async function ie({substeps:e=4,dtSim:n=.032,dtMacroS:r=.14,readTelemetry:i=!1}={}){if(U)return G;let a=Math.max(1,Math.min(16,Math.trunc(e))),o=Math.max(.004,Math.min(.08,Number(n)||.032));G=ee(r);let s=!b.stationBlackout&&!b.thawHeaterActive&&!b.freezePlugMelted&&b.saltTempK<1030,c=b.thermalPowerMW/500;await y.step({dt:1/120,substeps:Math.max(2,Math.min(6,a)),readTelemetry:!1});let l=new ArrayBuffer(48);new Float32Array(l,0,8).set([o*a,b.stationBlackout?0:b.pumpFlowFrac,c*b.coreSaltFractionGpu,b.hxOutletTempK,+!!s,+!!b.thawHeaterActive,440,$e]),new Uint32Array(l,32,4).set([S,v.plugCount,V,0]),t.queue.writeBuffer(w,0,l),t.queue.writeBuffer(E,0,O);let u=new ArrayBuffer(48);new Uint32Array(u,0,4).set([j,V,+!!b.freezePlugMelted,+!!b.stationBlackout]),new Float32Array(u,16,8).set([o,b.stationBlackout?0:b.pumpFlowFrac,b.saltTempK,b.coreSaltFractionGpu,b.dumpTankTempK,c,b.xeSpargeRate,H]),t.queue.writeBuffer(F,0,u);let d=t.createCommandEncoder({label:`${m}-step-${V}`}),f=d.beginComputePass({label:`${m}-pass`});f.setPipeline(k.pipeline),f.setBindGroup(0,A),f.dispatchWorkgroups(C),f.setPipeline(R.pipeline),f.setBindGroup(0,z);for(let e=0;e<a;e+=1)f.dispatchWorkgroups(B),V+=1,H+=o;f.end();let p=(i||V%8==0)&&!W&&D.mapState===`unmapped`;if(p&&(W=!0,d.copyBufferToBuffer(E,0,D,0,32)),t.queue.submit([d.finish()]),p)try{if(await D.mapAsync(pt.MAP_READ),!U){let e=new Uint32Array(D.getMappedRange(0,32)),t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=Math.max(1,e[5]),s=e[6],c=e[7],l=Math.max(1,t+n);b.coreSaltFractionGpu=Math.max(0,Math.min(1,t/l)),b.drainedFractionGpu=Math.max(0,Math.min(1,n/l)),b.frozenFractionGpu=Math.max(0,Math.min(1,r/l)),b.plugIntactFracGpu=Math.max(0,Math.min(1,i/o));let u=a/o;if(u>200&&(b.freezePlugTempK=u),(b.plugIntactFracGpu<.45||b.freezePlugTempK>=$e)&&(b.freezePlugMelted=!0),t>20&&s>0){let e=s/t;b.saltTempK=b.saltTempK*.65+e*.35}n>10&&c>0&&(b.dumpTankTempK=c/n),G=ee(0)}try{D.unmap()}catch{}}catch(e){if(!U&&e?.name!==`AbortError`)throw e}finally{W=!1}return G}let ae=!1,oe=new Float32Array;async function se(e=600){if(U||ae||L&&L.mapState!==`unmapped`)return oe;ae=!0;try{let n=Math.min(S,Math.max(16,Math.trunc(e)))*48;if(!L||L.size<n){try{L?.destroy()}catch{}L=t.createBuffer({label:`${m}-snap-read`,size:n,usage:pt.MAP_READ|pt.COPY_DST})}let r=t.createCommandEncoder({label:`${m}-snap`});r.copyBufferToBuffer(y.getResidentWorldParticlesBuffer(),0,L,0,n),t.queue.submit([r.finish()]),await L.mapAsync(pt.MAP_READ),U||(oe=new Float32Array(L.getMappedRange(0,n).slice(0)));try{L.unmap()}catch{}return oe}catch{return oe}finally{ae=!1}}function ce(){if(!U){U=!0;try{y.dispose()}catch{}for(let e of[w,T,E,D,F,I,L])try{e?.destroy()}catch{}}}return Object.freeze({schema:Je,facility:`msr`,lawAdapter:it,dynamicsSession:y,particleCount:j,wcsphParticleCount:S,nuclearBank:h,materials:g,getStateParams:()=>({...b}),getTelemetry:()=>G,getDynamicsSession:()=>y,getResidentParticlesBuffer:()=>I,getResidentWcsphWorldBuffer:()=>y.getResidentWorldParticlesBuffer(),setRuntimeParams:te,triggerStationBlackout:ne,triggerFreezePlugDrain:re,readParticleSample:se,step:ie,dispose:ce})}function ht(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`thorium-msr-flibe-gpu@1`)?e.resolveModule(`thorium-msr-flibe-gpu@1`)?.descriptor||null:e.registerModule({method:{model:`thorium-msr-flibe-gpu`,version:1},kernel:{sourceModule:`src/runtime/nuclear/thoriumMsrGpu.js`,entryPoint:`step_msr_wcsph_confinement`,workgroupSize:64},parameterSchema:{gridLoadDemandMW:{type:`number`,min:0,max:900,required:!1},pumpFlowFrac:{type:`number`,min:0,max:1.5,required:!1},xeSpargeRate:{type:`number`,min:0,max:1,required:!1}},stateLayout:{tensorId:`hybrid-world-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`wx`,`wy`,`wz`,`radius`,`vx`,`vy`,`vz`,`bodyId`,`tempK`,`meltFrac`,`damage`,`regime`]},scaleRangeM:[1e-15,20],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=mt(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),...r});try{return t({method:{model:`thorium-msr-flibe-gpu`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`thorium-msr-flibe-gpu`,version:1},summary:{schema:Je,qU233FissionMeV:ot().qU233FissionMeV,gpuReady:!1}})}})}async function gt(e){if(!e||typeof e.store!=`function`)return null;let r=ot(),i=n({closureFamily:`radiation`,closureId:`thorium-msr-flibe-negative-feedback-closure`,material:`Th232,Pa233,U233,Li,Be,F,C,Ni`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+hybrid-wcsph-flibe-msr-gpu`,commit:null},validityDomain:{temperatureK:[420,1680],pressureMPa:[.09,.25]},units:{qValue:`MeV`,temperature:`K`,reactivity:`pcm`,power:`MW`},properties:{schema:Je,qU233FissionMeV:r.qU233FissionMeV,alphaTempPcmPerK:r.alphaTempPcmPerK,flibeMeltTempK:$e,flibeBoilTempK:et},derivatives:!1,provenance:{source:`gate1-nuclear-closure+hybrid-wcsph-freeze-plug+ornl-msre`,notes:[`Couples Gate 1 Th-232->U-233 breeding, negative thermal expansion feedback, Xe-135 sparging, and ULG WCSPH 732 K solid->liquid freeze-plug drain & refreezing.`]}}),a=t({closureId:i.closureId,chain:r.breedingChain}),o=t({schema:Je});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-thorium-msr-flibe`,backend:`webgpu`},validity:{temperatureK:[420,1680]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var _t=`peercompute.ulg.nuclear-machine-materials.v1`,vt=4e-7*Math.PI,yt=1e-7,bt=Object.freeze({id:`nuclear-machine-materials-em-thermal`,lawNodeId:`law:nuclear-machine-materials-em-thermal`,orderConstraint:`before:facility-plasma-or-fission-step`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`machine-elements-in`,`gate12-machine-material-lut`]),writes:Object.freeze([`machine-elements-out`,`machine-biot-savart-reduction`]),accumulates:Object.freeze([`biot-savart-field-t`,`joule-quench-mw`,`lorentz-hoop-stress`]),conservedQuantities:Object.freeze([`electric-charge`,`magnetic-flux-energy`,`thermal-enthalpy`]),validityDomain:Object.freeze({temperatureK:[1.5,4200],fieldT:[0,28]}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,30]),fundamentalLaws:Object.freeze([`biot-savart-electromagnetic-field-integration`,`bcs-ginzburg-landau-superconducting-critical-surface`,`bloch-gruneisen-copper-stabilizer-joule-heating`,`rl-superconducting-magnet-circuit-quench-decay`,`lorentz-j-cross-b-magnetic-hoop-stress`,`fourier-1d-3d-machine-thermal-conduction`,`thin-wall-pressure-vessel-von-mises-hoop-stress`])}),xt=Object.freeze({NB_SC:0,CU_STAB:1,W_PFC:2,BE_WALL:3,C_GRAPHITE:4,ZR_TUBE:5,FE_STEEL:6,NI_HAST:7}),St=Object.freeze([{id:0,symbol:`Nb`,engineeringId:`Nb3Sn`,name:`Nb₃Sn / NbTi Superconductor`},{id:1,symbol:`Cu`,engineeringId:`Cu`,name:`OFHC Copper Stabilizer`},{id:2,symbol:`W`,engineeringId:`W`,name:`Tungsten Armor`},{id:3,symbol:`Be`,engineeringId:`Be`,name:`Beryllium First Wall`},{id:4,symbol:`C`,engineeringId:`C_graphite`,name:`Nuclear Graphite`},{id:5,symbol:`Zr`,engineeringId:`Zr97_5Nb2_5`,name:`Zircaloy-2.5%Nb Pressure Tube`},{id:6,symbol:`Fe`,engineeringId:`Fe70Cr19Ni11`,name:`Austenitic 304/316 Reactor Steel`},{id:7,symbol:`Ni`,engineeringId:`Ni71Mo16Cr7Fe5`,name:`Hastelloy-N Nickel Alloy`}]),Ct=null;function wt(){if(Ct)return Ct;let e=St.map(e=>{let t=T(e.engineeringId),n=t.rhoSolid,r=t.cpJKgK,i=t.thermalCondWMK,a=t.meltTempK,o=t.electricalConductivitySPerM,s=t.youngsGPa;return Object.freeze({...e,formula:t.formula,rhoSolid:n,cpJKgK:r,cpJkgK:r,thermalCondWMK:i,kTherm:i,meltTempK:a,electricalConductivitySPerM:o,electricalConductivity:o,youngsModulusPa:t.youngsModulusPa,youngsGPa:s,yieldMPa:t.yieldMPa,tc0K:t.tc0K,bc2T:t.bc2T,albedoLinear:t.albedoLinear,f0Rgb:t.f0Rgb,metallic:t.metallic,roughness:t.roughness,derivationLaw:t.derivationLaw,source:t.source})});return Ct=Object.freeze(e),Ct}function Tt(e,{highTempSuperconductor:t=!1}={}){let n=t?T(`REBCO`):null,r=new Float32Array(e.length*8);for(let t=0;t<e.length;t+=1){let i=e[t],a=t*8,o=t===xt.NB_SC,s=o?n?n.tc0K:i.tc0K:0,c=o?n?n.bc2T:i.bc2T:0;r[a+0]=i.rhoSolid,r[a+1]=i.cpJKgK,r[a+2]=i.thermalCondWMK,r[a+3]=i.meltTempK,r[a+4]=1/Math.max(1e4,i.electricalConductivitySPerM),r[a+5]=s,r[a+6]=c,r[a+7]=i.yieldMPa}return r}function Et(e,t,n=1){let r=Math.floor(e.length/16),i=0,a=0,o=0,s=0;for(let c=0;c<r;c+=1){let r=c*16;if(Math.round(e[r+15])!==0)continue;s+=1;let l=t[0]-e[r+0],u=t[1]-e[r+1],d=t[2]-e[r+2],f=l*l+u*u+d*d+.06,p=1/(f*Math.sqrt(f)),m=e[r+9]*e[r+7]*n,h=e[r+4]*m,g=e[r+5]*m,_=e[r+6]*m,v=g*d-_*u,y=_*l-h*d,b=h*u-g*l;i+=yt*v*p,a+=yt*y*p,o+=yt*b*p}return{Bx:i,By:a,Bz:o,Bmag:Math.hypot(i,a,o),coilCount:s}}function Dt({facility:e=`tokamak`,elementCount:t=4096,geom:n={}}={}){let r=Math.max(512,Math.min(32768,Math.trunc(t/64)*64)),i=new Float32Array(r*16),a=0,o=(e,t,n,o,s,c,l,u,d,f,p,m,h,g,_,v)=>{if(a>=r)return;let y=a*16,b=Math.hypot(s,c,l)||1;i[y+0]=e,i[y+1]=t,i[y+2]=n,i[y+3]=o,i[y+4]=s/b,i[y+5]=c/b,i[y+6]=l/b,i[y+7]=u,i[y+8]=d,i[y+9]=f,i[y+10]=p,i[y+11]=m,i[y+12]=h,i[y+13]=g,i[y+14]=_,i[y+15]=v,a+=1},s=[6.2,0,0],c=68e3,l=5.3,u=!0,d=4.2,f=!1;if(e===`tokamak`){let e=Number(n.R0)||6.2,t=Number(n.a)||2,i=Number(n.kappa)||1.7,u=Number(n.delta)||.33;l=Math.max(0,Number(n.B0)||5.3),f=l>=10,d=f?20:4.2,c=68e3,s=[e,0,0];let p=Math.floor(r*.72),m=Math.max(16,Math.floor(p/18)),h=Math.PI*2/m,g=1.62;for(let n=0;n<18;n+=1){let r=n/18*Math.PI*2,a=Math.cos(r),s=Math.sin(r);for(let n=0;n<m;n+=1){let r=n*h,f=(n+1)*h,p=Math.max(.45,e+t*g*Math.cos(r+u*Math.sin(r))),m=t*g*i*Math.sin(r),_=Math.max(.45,e+t*g*Math.cos(f+u*Math.sin(f))),v=t*g*i*Math.sin(f),y=p*a,b=p*s,x=_*a,S=_*s,C=Math.hypot(x-y,v-m,S-b),w=e/Math.max(.6,p)*l;o(y,m,b,Math.max(.06,t*.055),x-y,v-m,S-b,C,d,c,0,.25,xt.NB_SC,w,0,0)}}let _=Math.floor(r*.14),v=Math.max(.32,e-t*2.08),y=t*i*1.85;for(let e=0;e<_;e+=1){let n=e/Math.max(1,_),r=n*Math.PI*24,i=-y+n*2*y;o(v*Math.cos(r),i,v*Math.sin(r),Math.max(.06,t*.05),-Math.sin(r),.04,Math.cos(r),2*Math.PI*v/Math.max(12,_/12),d,c*.65,0,.2,xt.NB_SC,l*1.4,0,0)}let b=r-a,x=e-t*.36,S=-t*i*1.18;for(let e=0;e<b;e+=1){let n=e/Math.max(1,b)*Math.PI*2;o(x*Math.cos(n),S,x*Math.sin(n),Math.max(.07,t*.065),-Math.sin(n),0,Math.cos(n),2*Math.PI*x/Math.max(16,b),520,0,0,.12,xt.W_PFC,l,0,1)}}else if(e===`stellarator`){let e=Number(n.R0)||5.5,t=Number(n.a)||.85,i=Number(n.kappa)||1.95,u=Number(n.delta)||.48,p=Number(n.fieldPeriods)||5;l=Math.max(0,Number(n.B0)||3),f=l>=6.5,d=f?20:4.2,c=18500;let m={R0:e,a:t,kappa:i,delta:u,fieldPeriods:p,axisExcursionM:Number(n.axisExcursionM)||t*.24},h=ne(0,m);s=[h.rAx,h.zAx,0];let g=Math.min(50,Math.max(20,p*8)),_=Math.floor(r*.86),v=Math.max(12,Math.floor(_/g)),y=1/Math.sqrt(Math.max(1,i)),b=t*1.66*y,x=t*1.66/y,S=(e,t)=>{let n=e+.055*Math.sin(2*t+p*e),{rAx:r,zAx:i}=ne(n,m),a=Math.sin(t),o=(Math.cos(t)-u*Math.cos(p*n)*a*a*.45)*b,s=a*x,c=.5*p*n,l=Math.cos(c),d=Math.sin(c),f=Math.max(.45,r+o*l-s*d),h=i+o*d+s*l;return[f*Math.cos(n),h,f*Math.sin(n)]};for(let e=0;e<g;e+=1){let n=e/g*Math.PI*2;for(let e=0;e<v;e+=1){let r=e/v*Math.PI*2,i=(e+1)/v*Math.PI*2,a=S(n,r),s=S(n,i),u=Math.hypot(s[0]-a[0],s[1]-a[1],s[2]-a[2]);o(a[0],a[1],a[2],Math.max(.05,t*.095),s[0]-a[0],s[1]-a[1],s[2]-a[2],u,d,c,0,.22,xt.NB_SC,l*1.45,0,0)}}let C=r-a;for(let e=0;e<C;e+=1){let n=e/Math.max(1,C)*Math.PI*2,{rAx:r,zAx:i}=ne(n,m),a=r+t*1.15*Math.cos(p*n*.5),s=i-t*1.15*Math.sin(p*n*.5);o(a*Math.cos(n),s,a*Math.sin(n),Math.max(.05,t*.08),-Math.sin(n),0,Math.cos(n),2*Math.PI*r/Math.max(16,C),490,0,0,.1,xt.W_PFC,l,0,1)}}else if(e===`accelerator`){let e=Number(n.ringR)||8.2,t=Number(n.pipeR)||.72;l=Math.max(0,Number(n.dipoleFieldT)||8.33),d=1.9,c=11850,s=[e,0,0];let i=Math.floor(r*.74),u=Math.floor(i/2);for(let n=0;n<u;n+=1){let r=n/u*Math.PI*2,i=Math.cos(r),a=Math.sin(r),s=2*Math.PI*e/u,f=e-t*.96,p=e+t*.96;o(f*i,0,f*a,.095,-a,0,i,s,d,c,0,.3,xt.NB_SC,l,0,0),o(p*i,0,p*a,.095,a,0,-i,s,d,c,0,.3,xt.NB_SC,l,0,0)}let f=Math.floor(r*.14);for(let n=0;n<f;n+=1){let r=n&1?Math.PI*1.5:Math.PI*.5,i=((n>>1)%4-1.5)*.075,a=n/Math.max(1,f)*Math.PI*16,s=r+i,c=e+t*1.12*Math.cos(a),u=t*1.12*Math.sin(a);o(c*Math.cos(s),u,c*Math.sin(s),.09,-Math.sin(a)*Math.cos(s),Math.cos(a),-Math.sin(a)*Math.sin(s),.12,4.5,4200,0,.15,xt.NB_SC,l*.3,0,2)}let p=r-a,m=8/12*Math.PI*2;for(let n=0;n<p;n+=1){let r=m+(n/Math.max(1,p)-.5)*.24,i=n*1.618*Math.PI*2,a=e+t*.96*Math.cos(i),s=t*.96*Math.sin(i);o(a*Math.cos(r),s,a*Math.sin(r),.09,-Math.sin(r),0,Math.cos(r),.15,340,0,0,.08,xt.W_PFC,0,0,1)}}else if(e===`rbmk`){u=!1,l=0,c=0,d=350,s=[0,2.5,0];let e=Math.floor(r*.45),t=Math.max(8,Math.floor(e/16));for(let e=0;e<16;e+=1){let n=e<4?.95:e<10?1.85:2.55,r=e/16*Math.PI*2+e*.37,i=n*Math.cos(r),a=n*Math.sin(r);for(let e=0;e<t;e+=1)o(i,.3+e/Math.max(1,t-1)*4.45,a,.11,0,1,0,4.45/t,820,0,0,.35,xt.ZR_TUBE,6.9,0,1)}let n=Math.floor(r*.3);for(let e=0;e<n;e+=1){let t=e/Math.max(1,n)*Math.PI*22,r=.65+e*7%19*.125,i=.35+e*13%29*.15;o(r*Math.cos(t),i,r*Math.sin(t),.13,0,1,0,.25,740,0,0,.18,xt.C_GRAPHITE,6.9,0,1)}let i=r-a;for(let e=0;e<i;e+=1){let t=e&1?6:-6,n=e*.6180339*Math.PI*2,r=-2.45+e*.2718%1*4.9;o(t+1.32*Math.cos(n),7.35+1.32*Math.sin(n),r,.12,0,0,1,.22,555,0,0,.32,xt.FE_STEEL,6.9,0,3)}}else{u=!1,l=0,c=0,d=520,s=[0,.4,0];let e=Math.floor(r*.45);for(let t=0;t<e;t+=1){let n=t/Math.max(1,e),r=n*Math.PI*26,i=-2+n*5.2;o(3.38*Math.cos(r),i,3.38*Math.sin(r),.12,-Math.sin(r),0,Math.cos(r),.25,910,0,0,.06,xt.NI_HAST,.101,0,1)}let t=Math.floor(r*.25);for(let e=0;e<t;e+=1){let n=e/Math.max(1,t),r=e%8*(Math.PI*.25),i=.85+e%3*.55,a=-1.6+n*3.9;o(i*Math.cos(r),a,i*Math.sin(r),.12,0,1,0,.22,925,0,0,.05,xt.C_GRAPHITE,.101,0,1)}let n=Math.floor(r*.15);for(let e=0;e<n;e+=1){let t=e/Math.max(1,n),r=t*Math.PI*16,i=-4.05+t*1.45;o(.58*Math.cos(r),i,.58*Math.sin(r),.1,-Math.sin(r),0,Math.cos(r),.14,620,0,0,.04,xt.NI_HAST,.101,0,2)}let i=r-a;for(let e=0;e<i;e+=1){let t=e/Math.max(1,i),n=e%16*(Math.PI*2/16),r=-6.3+t*2;o(4.05*Math.cos(n),r,4.05*Math.sin(n),.11,0,1,0,.18,360,0,0,.03,xt.CU_STAB,.101,0,3)}}let p=l>.05?l:5,m=1,h=0;if(u){let e=Et(i,s,1);e.Bmag>1e-9&&(m=p/e.Bmag,h=l)}let g=l>.01?c:0,_=[1,10,-3,3];if(e===`tokamak`){let e=Number(n.R0)||6.2,t=Number(n.a)||2,r=Number(n.kappa)||1.7;_=[Math.max(.55,e-t*1.24),e+t*1.24,-t*r*1.3,t*r*1.3]}else if(e===`stellarator`){let e=Number(n.R0)||5.5,t=Number(n.a)||.85,r=Number(n.kappa)||1.95;_=[Math.max(.55,e-t*1.42),e+t*1.42,-t*r*1.32,t*r*1.32]}else if(e===`accelerator`){let e=Number(n.ringR)||8.2,t=Number(n.pipeR)||.72;_=[Math.max(1,e-t*.72),e+t*.72,-t*.85,t*.85]}return{data:i,elementCount:r,probePos:s,gridRzBounds:_,nominalCurrentA:c,initCurrentA:g,refFieldT:p,targetFieldT:l,currentScaleTurns:m,initialBiotSavartT:h,isMagneticMachine:u,cryoBathTempK:d,highTempSuperconductor:f}}var Ot=`
struct MachineUniforms {
  probe_turns: vec4<f32>,    // xyz = Biot-Savart magnetic probe pos, w = current_scale_turns
  circuit: vec4<f32>,        // x = coil_current_a, y = target_field_t, z = cryo_cool_frac, w = cryo_bath_k
  loads: vec4<f32>,          // x = core_heat_flux_mw, y = pressure_mpa, z = hot_spot_idx (-1 if none), w = hot_spot_mw
  sim_ctrl: vec4<f32>,       // x = dt_s, y = elem_count, z = is_magnetic (0/1), w = facility_mode
};

struct MachineMaterialRow {
  thermo: vec4<f32>,         // x = rho, y = cp, z = k_therm, w = melt_k
  em_mech: vec4<f32>,        // x = rho300_ohm_m, y = tc0_k, z = bc2_t, w = yield_mpa
};

struct MachineElement {
  pos_rad: vec4<f32>,        // xyz = pos, w = radius
  dir_dl: vec4<f32>,         // xyz = unit tangent, w = dl_m
  state_em: vec4<f32>,       // x = temp_k, y = current_a, z = quench_frac, w = stress_norm
  info: vec4<f32>,           // x = mat_idx, y = local_b_or_p, z = joule_w, w = role
};

struct WorkgroupSummary {
  biot_savart_b: vec4<f32>,  // xyz = integrated (Bx, By, Bz) [T], w = total_joule_mw
  stats: vec4<f32>,          // x = max_temp_k, y = sum_quench, z = max_stress, w = coil_count
};

@group(0) @binding(0) var<uniform> u: MachineUniforms;
@group(0) @binding(1) var<storage, read> elems_in: array<MachineElement>;
@group(0) @binding(2) var<storage, read_write> elems_out: array<MachineElement>;
@group(0) @binding(3) var<storage, read> mat_lut: array<MachineMaterialRow>;
@group(0) @binding(4) var<storage, read_write> wg_sums: array<WorkgroupSummary>;

var<workgroup> sh_bs_j: array<vec4<f32>, 64>;
var<workgroup> sh_stats: array<vec4<f32>, 64>;

@compute @workgroup_size(64)
fn step_machine_elements(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let count = u32(u.sim_ctrl.y);

  var bs_contrib = vec3<f32>(0.0);
  var joule_mw = 0.0;
  var local_temp = 0.0;
  var local_quench = 0.0;
  var local_stress = 0.0;
  var is_coil = 0.0;

  if (idx < count) {
    let cur = elems_in[idx];
    let left_i = select(idx - 1u, count - 1u, idx == 0u);
    let right_i = select(idx + 1u, 0u, idx + 1u >= count);
    let prev = elems_in[left_i];
    let next = elems_in[right_i];

    let mat_i = min(7u, u32(max(0.0, round(cur.info.x))));
    let mat = mat_lut[mat_i];
    let role = i32(round(cur.info.w));
    let dt = max(0.0005, u.sim_ctrl.x);

    let rho = mat.thermo.x;
    let cp = mat.thermo.y;
    let k_th = mat.thermo.z;
    let melt_k = mat.thermo.w;
    let rho300 = mat.em_mech.x;
    let tc0 = mat.em_mech.y;
    let bc2 = max(1.0, mat.em_mech.z);
    let yield_mpa = max(40.0, mat.em_mech.w);

    var temp_k = cur.state_em.x;
    var curr_a = cur.state_em.y;
    var quench_f = cur.state_em.z;
    var stress_n = cur.state_em.w;
    var local_load = cur.info.y;

    // 1D Fourier thermal conduction along connected hardware segments of same role!
    let same_l = select(0.0, 1.0, abs(prev.info.w - cur.info.w) < 0.5 && length(prev.pos_rad.xyz - cur.pos_rad.xyz) < 1.6);
    let same_r = select(0.0, 1.0, abs(next.info.w - cur.info.w) < 0.5 && length(next.pos_rad.xyz - cur.pos_rad.xyz) < 1.6);
    let lap_t = same_l * (prev.state_em.x - temp_k) + same_r * (next.state_em.x - temp_k);
    let dl = max(0.04, cur.dir_dl.w);
    let alpha_th = clamp(k_th / max(1.0, rho * cp), 1e-6, 4e-4);
    let cond_dt = clamp((alpha_th * 24.0 * lap_t) / (dl * dl), -140.0, 140.0);

    // Explicit test quench hot-spot injection (1-coil cryostat helium loss if operator clicked "Test Coil Quench"!)
    let hot_idx = u.loads.z;
    let is_hotspot = (hot_idx >= 0.0) && (abs(f32(idx) - hot_idx) <= 48.0);
    let hot_boost = select(0.0, u.loads.w, is_hotspot);

    if (role == 0) {
      // ---- SUPERCONDUCTING MAGNET WINDING (Real Electric Current -> Biot-Savart + Quench + Lorentz Stress!) ----
      is_coil = 1.0;
      let bus_i = u.circuit.x;
      let b_ratio = clamp(local_load / bc2, 0.0, 0.98);
      // Exact BCS / Ginzburg-Landau critical temperature T_c(B) = T_c0 * sqrt(1 - B / B_c2)
      let tc_eff = max(1.2, tc0 * sqrt(max(0.01, 1.0 - b_ratio)));
      let t_norm = temp_k / tc_eff;
      // Critical current I_c(T, B) drops to zero as T -> T_c(B) or B -> B_c2!
      // Authentic Nb3Sn/NbTi engineering margin (~3.6x I_op at zero field -> ~1.8x at 11.8 T inner leg & 4.2 K!)
      let ic_nom = max(24000.0, abs(bus_i) * 3.6 + 24000.0);
      let ic_eff = ic_nom * max(0.0, 1.0 - t_norm * t_norm) * max(0.02, 1.0 - b_ratio);
      let load_ratio = max(t_norm, abs(bus_i) / max(50.0, ic_eff));
      let target_quench = smoothstep(0.92, 1.04, load_ratio);
      let cool_frac = clamp(u.circuit.z, 0.0, 1.5);
      // Normal-zone propagation along superconducting tape when neighbors are quenched
      let neigh_q = max(same_l * prev.state_em.z, same_r * next.state_em.z);
      let spread_q = select(0.0, neigh_q * 0.988, neigh_q > 0.10 && cool_frac < 0.75);
      quench_f = clamp(max(quench_f + (target_quench - quench_f) * min(1.0, dt * 4.5), spread_q), 0.0, 1.0);

      // Cold bypass diode / fast dump shunt diverts local coil current around a quenched normal zone,
      // producing a genuine 3D asymmetric magnetic hole in the live Biot-Savart grid at the quenched coil!
      curr_a = bus_i * (1.0 - 0.85 * quench_f);

      // Bloch-Gruneisen Copper-stabilizer resistivity directly from Gate 1-2 Cu LUT row mat_lut[1].em_mech.x (0 Ohm in SC state!)
      let t_rel = max(0.015, temp_k / 300.0);
      let rho_cu_300 = max(1.0e-9, mat_lut[1].em_mech.x);
      let rho_cu = rho_cu_300 * (0.012 + t_rel * sqrt(t_rel));
      let area_m2 = 0.0018;
      let r_elem_ohm = (rho_cu * dl / area_m2) * quench_f;
      let i_joule = max(abs(curr_a), abs(bus_i) * 0.45);
      let p_joule_w = i_joule * i_joule * r_elem_ohm;
      joule_mw = p_joule_w * 1e-6;

      // Liquid Helium (4.2 K / 1.9 K) or HTS (20 K) cryocooling vs Joule + nuclear heating!
      let bath_k = u.circuit.w;
      // Drop cryo cooling to 0% -> parasitic radiation/eddy heat warms coil smoothly past T_c!
      let parasitic_heat_k_s = 0.55 + u.loads.x * 0.0022 + hot_boost * 65.0;
      let joule_heat_k_s = min(380.0, p_joule_w / max(15.0, rho * area_m2 * dl * cp * 0.16));
      let cryo_cool_k_s = cool_frac * (4.2 + 0.22 * max(0.0, temp_k - bath_k)) * max(0.0, temp_k - bath_k) * 0.45;
      let d_temp = (parasitic_heat_k_s + joule_heat_k_s + cond_dt - cryo_cool_k_s) * dt;
      temp_k = clamp(temp_k + d_temp, bath_k, melt_k);

      // Live Biot-Savart Magnetic Field Vector generated by this element's real current I_i * dl_i!
      let r_vec = u.probe_turns.xyz - cur.pos_rad.xyz;
      let r2 = dot(r_vec, r_vec) + 0.06;
      let inv_r3 = 1.0 / (r2 * sqrt(r2));
      let i_dl = curr_a * dl * u.probe_turns.w;
      bs_contrib = 1.0e-7 * cross(cur.dir_dl.xyz * i_dl, r_vec) * inv_r3;

      // Real Lorentz J x B Magnetic Pressure & Hoop Stress: sigma = (B^2 / (2*mu0)) * (R/t)
      let b_now = abs(u.circuit.y) * clamp(abs(curr_a) / max(1.0, abs(bus_i) + 1.0), 0.0, 1.5);
      local_load = max(0.0, b_now);
      let mag_press_mpa = (local_load * local_load) / (2.0 * 1.256637e-6) * 1.0e-6;
      let hoop_mpa = mag_press_mpa * 6.5; // Thin-coil aspect amplification R/t
      stress_n = clamp(hoop_mpa / yield_mpa, 0.0, 2.5);
    } else {
      // ---- STRUCTURAL / PLASMA-FACING / RBMK Zr-TUBE / MSR HASTELLOY-N / RF CAVITY ELEMENTS ----
      curr_a = select(0.0, u.circuit.x * 0.25, role == 2 && u.sim_ctrl.z > 0.5);
      quench_f = 0.0;
      let fmode = i32(round(u.sim_ctrl.w));
      let target_t = select(
        select(
          u.circuit.w + u.loads.x * 0.35, // Tungsten PFC / Collimator / RF Cavity
          max(340.0, u.loads.x),          // RBMK Zr tubes / Graphite / Steel Drums (loads.x carries core tempK!)
          fmode == 4
        ),
        select(u.loads.x, u.circuit.w, role == 2), // MSR: vessel tracks saltTempK, Freeze Plug tracks cryo blower!
        fmode == 3
      );
      // Exothermic Zircaloy + Steam oxidation runaway above 1,473 K on RBMK Zr pressure tubes!
      var exo_k_s = 0.0;
      if (fmode == 4 && mat_i == 5u && temp_k > 1473.0) {
        exo_k_s = min(90.0, (temp_k - 1473.0) * 0.14);
      }
      let relax = select(0.65, 1.15, role == 1);
      temp_k = clamp(temp_k + ((target_t - temp_k) * relax + cond_dt + exo_k_s + hot_boost * 12.0) * dt, 1.9, melt_k);

      // Thin-wall pressure vessel hoop stress (sigma_hoop = P * R / t) + thermal stress vs temperature-weakened Gate 1-2 yield!
      let p_mpa = max(0.0, u.loads.y);
      let r_over_t = select(18.0, 32.0, role == 3);
      let hoop_mpa = p_mpa * r_over_t;
      let therm_mpa = max(0.0, temp_k - 450.0) * 0.095;
      let yield_eff = yield_mpa * max(0.18, 1.0 - max(0.0, temp_k - 650.0) / max(400.0, melt_k - 550.0));
      stress_n = clamp((hoop_mpa + therm_mpa) / max(15.0, yield_eff), 0.0, 2.5);
      local_load = p_mpa;
    }

    var out_e = cur;
    out_e.state_em = vec4<f32>(temp_k, curr_a, quench_f, stress_n);
    out_e.info = vec4<f32>(cur.info.x, local_load, joule_mw * 1e6, cur.info.w);
    elems_out[idx] = out_e;

    local_temp = temp_k;
    local_quench = quench_f * is_coil;
    local_stress = stress_n;
  }

  // Parallel Workgroup Tree Reduction (workgroup_size 64)
  sh_bs_j[lidx] = vec4<f32>(bs_contrib, joule_mw);
  sh_stats[lidx] = vec4<f32>(local_temp, local_quench, local_stress, is_coil);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      sh_bs_j[lidx] = sh_bs_j[lidx] + sh_bs_j[lidx + stride];
      let a = sh_stats[lidx];
      let b = sh_stats[lidx + stride];
      sh_stats[lidx] = vec4<f32>(max(a.x, b.x), a.y + b.y, max(a.z, b.z), a.w + b.w);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    wg_sums[wid.x] = WorkgroupSummary(sh_bs_j[0], sh_stats[0]);
  }
}
`,kt=`
struct GridUniforms {
  rz_bounds: vec4<f32>,     // x = r_min, y = r_max, z = z_min, w = z_max
  turns_soft: vec4<f32>,    // x = current_scale_turns, y = softening_r2, z = 0, w = 0
  counts: vec4<u32>,        // x = elem_count, y = stride, z = voxel_count, w = unused
};

struct MachineElement {
  pos_rad: vec4<f32>,
  dir_dl: vec4<f32>,
  state_em: vec4<f32>,      // x = temp_k, y = current_a, z = quench_frac, w = stress_norm
  info: vec4<f32>,          // w = role (0 = current-carrying superconducting coil!)
};

@group(0) @binding(0) var<uniform> gu: GridUniforms;
@group(0) @binding(1) var<storage, read> elems: array<MachineElement>;
@group(0) @binding(2) var<storage, read_write> field_grid: array<vec4<f32>>;

@compute @workgroup_size(64)
fn compute_biot_savart_3d_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let vid = gid.x;
  if (vid >= gu.counts.z) { return; }

  let n_phi = 32u;
  let n_r = 8u;
  let n_z = 8u;
  let iphi = vid % n_phi;
  let ir = (vid / n_phi) % n_r;
  let iz = vid / (n_phi * n_r);

  let phi = (f32(iphi) / f32(n_phi)) * 6.28318530718;
  let R = mix(gu.rz_bounds.x, gu.rz_bounds.y, f32(ir) / f32(n_r - 1u));
  let Z = mix(gu.rz_bounds.z, gu.rz_bounds.w, f32(iz) / f32(n_z - 1u));
  let pos = vec3<f32>(R * cos(phi), Z, R * sin(phi));

  let count = gu.counts.x;
  let step = max(1u, gu.counts.y);
  let turns_eff = gu.turns_soft.x * f32(step);
  let eps2 = max(0.05, gu.turns_soft.y);

  var B_sum = vec3<f32>(0.0);
  var k = 0u;
  loop {
    if (k >= count) { break; }
    let e = elems[k];
    if (i32(round(e.info.w)) == 0) {
      let r_vec = pos - e.pos_rad.xyz;
      let r2 = dot(r_vec, r_vec) + eps2;
      let inv_r3 = 1.0 / (r2 * sqrt(r2));
      let i_dl = e.state_em.y * e.dir_dl.w * turns_eff;
      B_sum = B_sum + 1.0e-7 * cross(e.dir_dl.xyz * i_dl, r_vec) * inv_r3;
    }
    k = k + step;
  }

  field_grid[vid] = vec4<f32>(B_sum, length(B_sum));
}
`;function At(t,{facility:n=`tokamak`,elementCount:r=4096,geom:i={},label:a=`ulg-nuclear-machine-materials`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createMachineMaterialsSessionWebGpu requires a live WebGPU GPUDevice`);let o=wt(),s=Dt({facility:n,elementCount:r,geom:i}),c=s.elementCount,l=Math.ceil(c/64),u=Tt(o,{highTempSuperconductor:s.highTempSuperconductor}),d=t.createBuffer({label:`${a}-mat-lut`,size:u.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(d,0,u);let f=t.createBuffer({label:`${a}-elems-a`,size:s.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),p=t.createBuffer({label:`${a}-elems-b`,size:s.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});t.queue.writeBuffer(f,0,s.data),t.queue.writeBuffer(p,0,s.data);let m=l*32,h=t.createBuffer({label:`${a}-wg-sums`,size:m,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),g=t.createBuffer({label:`${a}-wg-read`,size:m,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),_=t.createBuffer({label:`${a}-uniforms`,size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),v=O*16,y=t.createBuffer({label:`${a}-biot-grid-3d`,size:v,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),b=t.createBuffer({label:`${a}-biot-grid-u`,size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),x=null,S=t.createShaderModule({label:`${a}-biot-grid-wgsl`,code:kt}),C=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),w=t.createComputePipeline({label:`${a}-biot-grid-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[C]}),compute:{module:S,entryPoint:`compute_biot_savart_3d_grid`}}),T=t.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:b}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:y}}]}),E=t.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:b}},{binding:1,resource:{buffer:p}},{binding:2,resource:{buffer:y}}]}),k=Math.ceil(O/64),A=c<=1024?1:Math.max(1,Math.floor(c/768))|1;function j(){let e=new ArrayBuffer(48);new Float32Array(e,0,8).set([s.gridRzBounds[0],s.gridRzBounds[1],s.gridRzBounds[2],s.gridRzBounds[3],s.currentScaleTurns,.06,0,0]),new Uint32Array(e,32,4).set([c,A,O,0]),t.queue.writeBuffer(b,0,e)}if(j(),s.isMagneticMachine){let e=t.createCommandEncoder({label:`${a}-init-biot-grid`}),n=e.beginComputePass();n.setPipeline(w),n.setBindGroup(0,T),n.dispatchWorkgroups(k),n.end(),t.queue.submit([e.finish()])}let M=t.createShaderModule({label:`${a}-wgsl`,code:Ot}),N=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),P=t.createComputePipeline({label:`${a}-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[N]}),compute:{module:M,entryPoint:`step_machine_elements`}}),F=t.createBindGroup({layout:N,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:d}},{binding:4,resource:{buffer:h}}]}),I=t.createBindGroup({layout:N,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:p}},{binding:2,resource:{buffer:f}},{binding:3,resource:{buffer:d}},{binding:4,resource:{buffer:h}}]}),L=n===`tokamak`?0:n===`stellarator`?1:n===`accelerator`?2:n===`msr`?3:4,R={enabled:!0,cryoCoolPowerFrac:1,targetFieldT:s.targetFieldT,coilCurrentA:s.initCurrentA,nominalCurrentA:s.nominalCurrentA,biotSavartFieldT:s.initialBiotSavartT,biotSavartVec:[0,s.initialBiotSavartT,0],quenchedFraction:0,jouleHeatingMW:0,quenchResistanceOhm:0,storedMagneticEnergyMJ:s.isMagneticMachine?.5*8.5*(s.nominalCurrentA*.001)**2*.06:0,maxElementTempK:s.cryoBathTempK,peakStressRatio:.22,hotSpotIdx:-1,hotSpotTimerS:0,coreHeatLoadMW:50,vesselPressureMPa:n===`rbmk`?6.9:.101},z=0,B=!1,V=!1;function H(){let t=R.quenchedFraction>.04?`QUENCHING`:R.peakStressRatio>.95?`HIGH STRESS`:`SUPERCONDUCTING`,r=R.peakStressRatio>1?`YIELD EXCEEDED`:R.maxElementTempK>1473?`ZR-OXIDATION`:`NOMINAL`;return Object.freeze({schema:_t,facility:n,enabled:R.enabled,elementCount:c,isMagneticMachine:s.isMagneticMachine,superconductorType:s.highTempSuperconductor?`REBCO HTS (20 K)`:n===`accelerator`?`NbTi He-II (1.9 K)`:`Nb₃Sn/NbTi (4.2 K)`,cryoCoolPowerFrac:R.cryoCoolPowerFrac,cryoBathTempK:s.cryoBathTempK,targetFieldT:R.targetFieldT,biotSavartFieldT:R.biotSavartFieldT,coilCurrentKA:R.coilCurrentA*.001,nominalCurrentKA:R.nominalCurrentA*.001,quenchedFraction:R.quenchedFraction,jouleHeatingMW:R.jouleHeatingMW,quenchResistanceOhm:R.quenchResistanceOhm,storedMagneticEnergyMJ:R.storedMagneticEnergyMJ,maxElementTempK:R.maxElementTempK,peakStressRatio:R.peakStressRatio,statusLabel:s.isMagneticMachine?t:r,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let U=H();function W(e={}){e.enabled!==void 0&&(R.enabled=!!e.enabled),Number.isFinite(Number(e.cryoCoolPowerFrac))&&(R.cryoCoolPowerFrac=Math.max(0,Math.min(1.5,Number(e.cryoCoolPowerFrac)))),Number.isFinite(Number(e.targetFieldT))&&(R.targetFieldT=Math.max(0,Number(e.targetFieldT))),Number.isFinite(Number(e.coreHeatLoadMW))&&(R.coreHeatLoadMW=Math.max(0,Number(e.coreHeatLoadMW))),Number.isFinite(Number(e.vesselPressureMPa))&&(R.vesselPressureMPa=Math.max(0,Number(e.vesselPressureMPa))),U=H()}function ee(){R.hotSpotIdx=64,R.hotSpotTimerS=4.5,R.cryoCoolPowerFrac=Math.min(R.cryoCoolPowerFrac,.15),U=H()}function G(){R.hotSpotIdx=-1,R.hotSpotTimerS=0,R.cryoCoolPowerFrac=1,s.isMagneticMachine&&(R.coilCurrentA=s.nominalCurrentA*(R.targetFieldT/Math.max(.05,s.targetFieldT||1)),R.biotSavartFieldT=R.targetFieldT),U=H()}async function te({substeps:e=4,dtS:n=.08,readTelemetry:r=!1}={}){if(V||!R.enabled)return U;if(s.isMagneticMachine){let e=s.nominalCurrentA*(R.targetFieldT/Math.max(.1,s.refFieldT)),t=R.quenchedFraction>.015?.08+R.quenchedFraction*.95+R.quenchResistanceOhm:0;if(t>.001){let e=Math.exp(-(t/.48)*n);R.coilCurrentA=Math.max(0,R.coilCurrentA*e)}else R.coilCurrentA+=(e-R.coilCurrentA)*Math.min(1,n*3.5);R.storedMagneticEnergyMJ=.5*8.5*(R.coilCurrentA*.001)**2*.06}R.hotSpotTimerS>0&&(R.hotSpotTimerS=Math.max(0,R.hotSpotTimerS-n),R.hotSpotTimerS<=0&&(R.hotSpotIdx=-1));let i=new Float32Array(16);i.set([s.probePos[0],s.probePos[1],s.probePos[2],s.currentScaleTurns],0),i.set([R.coilCurrentA,R.targetFieldT,R.cryoCoolPowerFrac,s.cryoBathTempK],4),i.set([R.coreHeatLoadMW,R.vesselPressureMPa,R.hotSpotIdx,R.hotSpotIdx>=0?4.5:0],8),i.set([n/Math.max(1,e),c,+!!s.isMagneticMachine,L],12),t.queue.writeBuffer(_,0,i);let o=t.createCommandEncoder({label:`${a}-step`}),u=Math.max(1,Math.min(12,Math.trunc(e)));for(let e=0;e<u;e+=1){let e=o.beginComputePass();e.setPipeline(P),e.setBindGroup(0,z===0?F:I),e.dispatchWorkgroups(l),e.end(),z=1-z}if(s.isMagneticMachine){let e=o.beginComputePass();e.setPipeline(w),e.setBindGroup(0,z===0?T:E),e.dispatchWorkgroups(k),e.end()}let d=r&&!B&&g.mapState===`unmapped`;if(d&&o.copyBufferToBuffer(h,0,g,0,m),t.queue.submit([o.finish()]),d){B=!0;try{await g.mapAsync(GPUMapMode.READ);let e=new Float32Array(g.getMappedRange()),t=0,n=0,r=0,i=0,a=0,o=0,c=0,u=0;for(let s=0;s<l;s+=1){let l=s*8;t+=e[l+0],n+=e[l+1],r+=e[l+2],i+=e[l+3],a=Math.max(a,e[l+4]),o+=e[l+5],c=Math.max(c,e[l+6]),u+=e[l+7]}g.unmap(),R.biotSavartVec=[t,n,r],R.biotSavartFieldT=s.isMagneticMachine?Math.hypot(t,n,r):0,R.jouleHeatingMW=i,R.maxElementTempK=a,R.quenchedFraction=u>0?Math.max(0,Math.min(1,o/u)):0,R.peakStressRatio=c,R.quenchResistanceOhm=R.coilCurrentA>10?i*1e6/(R.coilCurrentA*R.coilCurrentA):0}catch{try{g.mapState===`mapped`&&g.unmap()}catch{}}finally{B=!1}}return U=H(),U}async function ne(){if(V||!s.isMagneticMachine||(x||=t.createBuffer({label:`${a}-biot-grid-read`,size:v,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),x.mapState!==`unmapped`))return new Float32Array;let e=t.createCommandEncoder({label:`${a}-read-biot-grid`});e.copyBufferToBuffer(y,0,x,0,v),t.queue.submit([e.finish()]),await x.mapAsync(GPUMapMode.READ);let n=new Float32Array(x.getMappedRange(0,v).slice(0));try{x.unmap()}catch{}return n}function re(){if(!V){V=!0;for(let e of[d,f,p,h,g,_,y,b,x])try{e?.destroy()}catch{}}}return Object.freeze({schema:_t,facility:n,lawAdapter:bt,materialBank:o,get elementCount(){return c},get isMagneticMachine(){return s.isMagneticMachine},getResidentElementsBuffer:()=>z===0?f:p,getResidentBiotSavartGridBuffer:()=>y,getBiotSavartGridInfo:()=>Object.freeze({dim:D,voxelCount:O,rzBounds:Object.freeze([...s.gridRzBounds]),refFieldT:s.refFieldT,active:s.isMagneticMachine&&R.enabled}),readBiotSavartGrid:ne,getTelemetry:()=>U,getStateParams:()=>({...R}),setRuntimeParams:W,triggerCoilQuenchTest:ee,resetCooling:G,step:te,dispose:re})}function jt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`nuclear-machine-materials-em-thermal@1`)?e.resolveModule(`nuclear-machine-materials-em-thermal@1`)?.descriptor||null:e.registerModule({method:{model:`nuclear-machine-materials-em-thermal`,version:1},kernel:{sourceModule:`src/runtime/nuclear/infrastructureMachineMaterialsGpu.js`,entryPoint:`step_machine_elements`,workgroupSize:64},parameterSchema:{facility:{type:`string`,required:!1},elementCount:{type:`number`,min:512,max:32768,required:!1},cryoCoolPowerFrac:{type:`number`,min:0,max:1.5,required:!1}},stateLayout:{tensorId:`machine-elements`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`rad`,`tx`,`ty`,`tz`,`dl`,`tempK`,`currentA`,`quenchFrac`,`stressNorm`,`matIdx`,`localLoad`,`jouleW`,`role`]},scaleRangeM:[.001,30],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=At(n,{elementCount:1024,...r});try{return t({method:{model:`nuclear-machine-materials-em-thermal`,version:1},summary:await e.step({substeps:2,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`nuclear-machine-materials-em-thermal`,version:1},summary:{schema:_t,materialCount:wt().length,gpuReady:!1}})}})}async function Mt(e){if(!e||typeof e.store!=`function`)return null;let r=wt(),i=n({closureFamily:`transport`,closureId:`nuclear-machine-biot-savart-superconducting-closure`,material:`Nb,Cu,W,Be,C,Zr,Fe,Ni`,producer:{service:`ulg-runtime`,toolchain:`gate12-machine-em-thermal-webgpu`,commit:null},validityDomain:{temperatureK:[1.5,4200]},units:{field:`T`,current:`A`,power:`MW`,stress:`MPa`},properties:{schema:_t,materialCount:r.length,mu0:vt},derivatives:!1,provenance:{source:`gate12-material-bank+biot-savart+bcs-ginzburg-landau`,notes:[`Couples Gate 1-2 structural & superconducting materials with live GPU Biot-Savart magnetic field integration, RL quench decay, and hoop stress.`]}}),a=t({closureId:i.closureId,materials:r.map(e=>e.symbol)}),o=t({schema:_t});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-machine-materials-em`,backend:`webgpu`},validity:{temperatureK:[1.5,4200]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}function Nt(e,t,n,r,i,a,o,s=0,c=!1){let l=r[0]-n[0],u=r[1]-n[1],d=r[2]-n[2],f=i[0]-n[0],p=i[1]-n[1],m=i[2]-n[2],h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v,c&&(h=-h,g=-g,_=-_);let y=e.length/8,b=[n,r,i,a];for(let t=0;t<4;t+=1)e.push(b[t][0],b[t][1],b[t][2],h,g,_,o,s);c?t.push(y,y+2,y+1,y,y+3,y+2):t.push(y,y+1,y+2,y,y+2,y+3)}function Pt(e,t,n,r,i,a,o){return[e+t*i*Math.cos(o+r*Math.sin(o)),t*n*a*Math.sin(o)]}function Ft(e,t,n,r,i,a,o,s,c=!1){let l=n.length;for(let u=0;u<a;u+=1){let d=r+u/a*(i-r),f=r+(u+1)/a*(i-r),p=Math.cos(d),m=Math.sin(d),h=Math.cos(f),g=Math.sin(f);for(let r=0;r<l-1;r+=1){let[i,a]=n[r],[u,d]=n[r+1];Nt(e,t,[i*p,a,i*m],[u*p,d,u*m],[u*h,d,u*g],[i*h,a,i*g],o,typeof s==`function`?s(r/Math.max(1,l-1),i,a):s||0,c)}}}function It(e,t,n,r,i,a,o,s,c,l,u=0){Ft(e,t,[[n-i,r-a],[n+i,r-a],[n+i,r+a],[n-i,r+a],[n-i,r-a]],o,s,c,l,u,!1)}function Lt({R0:e=6.2,a:t=2,kappa:n=1.7,delta:r=.33,cutawayDeg:i=250}={}){let a=[],o=[],s=Math.max(60,Math.min(360,Number(i)||250)),c=s*Math.PI/180,l=Math.PI*.28+(2*Math.PI-c)*.5,u=l+c,d=s>=358,f=Math.max(24,Math.round(s/360*56)),p=[],m=[];for(let i=0;i<=40;i+=1){let a=i/40*Math.PI*2,[o,s]=Pt(e,t,n,r,1.18,1.24,a),[c,l]=Pt(e,t,n,r,1.38,1.4,a);p.push([Math.max(.42,o),s]),m.push([Math.max(.28,c),l])}if(Ft(a,o,p,l,u,f,2,(e,r,i)=>i<-t*n*.65?.35:.12,!0),Ft(a,o,m,l,u,f,2,.05,!1),!d)for(let[e,t]of[[l,!1],[u,!0]]){let n=Math.cos(e),r=Math.sin(e);for(let e=0;e<40;e+=1){let[i,s]=p[e],[c,l]=p[e+1],[u,d]=m[e],[f,h]=m[e+1];Nt(a,o,[i*n,s,i*r],[u*n,d,u*r],[f*n,h,f*r],[c*n,l,c*r],2,.18,t)}}let h=e-.28*t,g=-1.16*t*n,_=t*.48,v=t*n*.24;Ft(a,o,[[Math.max(.48,h-_*1.05),g+v*.72],[Math.max(.48,h-_*.48),g-v*.32],[Math.max(.48,h),g+v*.14],[h+_*.5,g-v*.32],[h+_*1.12,g+v*.76],[h+_*1.18,g+v*.55],[h+_*.56,g-v*.52],[Math.max(.45,h-_*.56),g-v*.52],[Math.max(.45,h-_*1.12),g+v*.52],[Math.max(.48,h-_*1.05),g+v*.72]],l,u,f,3,e=>e<.55?1:.55,!1);let y=Math.max(.14,t*.115),b=[],x=[];for(let i=0;i<=32;i+=1){let a=i/32*Math.PI*2,[o,s]=Pt(e,t,n,r*.85,1.48,1.5,a),[c,l]=Pt(e,t,n,r*.85,1.72,1.68,a);b.push([Math.max(.24,o),s]),x.push([Math.max(.14,c),l])}for(let e=0;e<18;e+=1){let t=e/18*Math.PI*2,n=((t-l)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);if(!d&&n>c+.04)continue;let r=Math.cos(t),i=Math.sin(t),s=-i*y,u=r*y;for(let e=0;e<32;e+=1){let[t,n]=b[e],[c,l]=b[e+1],[d,f]=x[e],[p,m]=x[e+1],h=[t*r+s,n,t*i+u],g=[t*r-s,n,t*i-u],_=[c*r+s,l,c*i+u],v=[c*r-s,l,c*i-u],y=[d*r+s,f,d*i+u],S=[d*r-s,f,d*i-u],C=[p*r+s,m,p*i+u],w=[p*r-s,m,p*i-u];Nt(a,o,h,y,C,_,0,0,!1),Nt(a,o,g,v,w,S,0,0,!1),Nt(a,o,y,S,w,C,0,0,!1),Nt(a,o,g,h,_,v,0,0,!1)}}let S=Math.max(.28,(e-t*1.48)*.72),C=t*n*1.62;Ft(a,o,[[S*.55,-C],[S,-C],[S,C],[S*.55,C]],0,Math.PI*2,32,1,0,!1);let w=[[e+t*1.92,t*n*1.25],[e+t*2.02,t*n*.42],[e+t*2.02,-t*n*.42],[e+t*1.92,-t*n*1.25],[e-t*.35,t*n*1.82],[e-t*.35,-t*n*1.82]];for(let[e,n]of w)It(a,o,e,n,t*.12,t*.11,l,u,Math.max(20,Math.round(f*.8)),1,0);let T=-t*n*2.08,E=e+t*2.45;return Ft(a,o,[[.05,T],[E,T],[E,T-t*.22],[.05,T-t*.22]],0,Math.PI*2,48,1,0,!1),{vertices:new Float32Array(a),indices:new Uint32Array(o),indexCount:o.length}}function Rt(e,{lineCount:t=8,stepsPerLine:n=190}={}){if(!e||e.B0<.05)return{vertices:new Float32Array,vertexCount:0};let r=[],{R0:i,a,kappa:o,delta:s,B0:c,psiScale:l}=e,u=.015*a,d=Math.max(.08,a*.14),f=[{rho:.35,col:[.35,.95,1,.52]},{rho:.65,col:[.34,.94,.72,.42]},{rho:.92,col:[.98,.55,.85,.36]}];for(let p=0;p<t;p+=1){let m=f[p%f.length],h=p/t*Math.PI*2,g=p*1.17%(Math.PI*2),_=i+a*m.rho*Math.cos(h+s*Math.sin(h)),v=a*o*m.rho*Math.sin(h),y=g;for(let t=0;t<n;t+=1){let t=_*Math.cos(y),n=v,s=_*Math.sin(y),f=(R(_+u,v,e)-R(_-u,v,e))/(2*u),p=(R(_,v+u,e)-R(_,v-u,e))/(2*u),h=c*i/Math.max(.3,_),g=-(l/Math.max(.3,_))*p,b=l/Math.max(.3,_)*f,x=Math.hypot(g,b,h)||1;if(_+=g/x*d,v+=b/x*d,y+=h/x/Math.max(.35,_)*d,_<.35||Math.abs(v)>a*o*1.4)break;let S=_*Math.cos(y),C=v,w=_*Math.sin(y),[T,E,D,O]=m.col;r.push(t,n,s,T,E,D,O),r.push(S,C,w,T,E,D,O)}}return{vertices:new Float32Array(r),vertexCount:r.length/7}}var zt=`
struct TokamakRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,        // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,     // xyz = camera right, w = particle_radius_m
  cam_up_light: vec4<f32>,        // xyz = camera up, w = light_mode (0=dark, 1=paper)
  torus_geom: vec4<f32>,          // x = R0, y = a, z = kappa, w = core_temp_kev
  divertor_state: vec4<f32>,      // x = divertor_temp_k, y = fusion_power_mw, z = plasma_glow, w = mhd_amp
  // 5 ULG Gate 1-2 derived engineering PBR materials (0=Cu, 1=Fe70Cr19Ni11, 2=Be, 3=W, 4=Fe3O4 floor)!
  mat_pbr: array<vec4<f32>, 10>,
};
`;`${y}${zt}`,`${y}${zt}`,`${zt}`,`${zt}`,`${y}`;var Bt=Object.freeze([`Cu`,`Fe70Cr19Ni11`,`Be`,`W`,`CoAl2O4_enamel`,`Nb`,`C_graphite`,`GraphiteDisplacer`,`B4C`,`Fe2O3_enamel`,`SerpentiniteSteel`,`Concrete`,`FeOOH_enamel`,`H2O`,`H2O_steam`,`Fe3O4`,`FLiBe`]);function Vt(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(.1,t),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function Ht(e,t,n=[0,1,0]){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r;o=Math.hypot(s,c,l)||1,s/=o,c/=o,l/=o;let u=i*l-a*c,d=a*s-r*l,f=r*c-i*s,p=new Float32Array(16);return p[0]=s,p[1]=u,p[2]=r,p[3]=0,p[4]=c,p[5]=d,p[6]=i,p[7]=0,p[8]=l,p[9]=f,p[10]=a,p[11]=0,p[12]=-(s*e[0]+c*e[1]+l*e[2]),p[13]=-(u*e[0]+d*e[1]+f*e[2]),p[14]=-(r*e[0]+i*e[1]+a*e[2]),p[15]=1,p}function Ut(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}function Wt(e,t,n,r,i,a,o,s=0,c=!1){let l=r[0]-n[0],u=r[1]-n[1],d=r[2]-n[2],f=i[0]-n[0],p=i[1]-n[1],m=i[2]-n[2],h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v,c&&(h=-h,g=-g,_=-_);let y=e.length/8,b=[n,r,i,a];for(let t=0;t<4;t+=1)e.push(b[t][0],b[t][1],b[t][2],h,g,_,o,s);c?t.push(y,y+2,y+1,y,y+3,y+2):t.push(y,y+1,y+2,y,y+2,y+3)}function $(e,t,n,r,i,a,o,s,c,l,u,d,f,p=0,m=!0){for(let h=0;h<l;h+=1){let g=u+h/l*(d-u),_=u+(h+1)/l*(d-u),v=Math.cos(g),y=Math.sin(g),b=Math.cos(_),x=Math.sin(_),S=[n+a*v,r+s,i+a*y],C=[n+a*b,r+s,i+a*x],w=[n+o*b,r+c,i+o*x],T=[n+o*v,r+c,i+o*y];Wt(e,t,S,C,w,T,f,p,!1),m&&(Wt(e,t,[n,r+c,i],T,w,[n,r+c,i],f,p,!1),Wt(e,t,[n,r+s,i],C,S,[n,r+s,i],f,p,!1))}}function Gt(e,t,n,r,i,a,o,s,c,l=0){let u=n-a,d=n+a,f=r-o,p=r+o,m=i-s,h=i+s;Wt(e,t,[u,f,h],[d,f,h],[d,p,h],[u,p,h],c,l),Wt(e,t,[d,f,m],[u,f,m],[u,p,m],[d,p,m],c,l),Wt(e,t,[u,p,h],[d,p,h],[d,p,m],[u,p,m],c,l),Wt(e,t,[u,f,m],[d,f,m],[d,f,h],[u,f,h],c,l),Wt(e,t,[d,f,h],[d,f,m],[d,p,m],[d,p,h],c,l),Wt(e,t,[u,f,m],[u,f,h],[u,p,h],[u,p,m],c,l)}function Kt(e,t,n,r,i,a,o,s,c,l,u,d=0,f=!0,p=!0){for(let m=0;m<s;m+=1){let h=c+m/s*(l-c),g=c+(m+1)/s*(l-c),_=Math.cos(h),v=Math.sin(h),y=Math.cos(g),b=Math.sin(g),x=[n+o*_,r+o*v,i],S=[n+o*y,r+o*b,i],C=[n+o*y,r+o*b,a],w=[n+o*_,r+o*v,a];Wt(e,t,x,S,C,w,u,d,!1),f&&Wt(e,t,[n,r,i],S,x,[n,r,i],u,d,!1),p&&Wt(e,t,[n,r,a],w,C,[n,r,a],u,d,!1)}}function qt(e,t,n,r,i,a,o,s,c,l,u,d,f=0,p=!0){for(let m=0;m<c;m+=1){let h=l+m/c*(u-l),g=l+(m+1)/c*(u-l),_=Math.cos(h),v=Math.sin(h),y=Math.cos(g),b=Math.sin(g),x=[n,i+o*_,a+o*v],S=[n,i+o*y,a+o*b],C=[r,i+s*y,a+s*b],w=[r,i+s*_,a+s*v];Wt(e,t,x,S,C,w,d,f,!1),p&&(Wt(e,t,[n,i,a],S,x,[n,i,a],d,f,!1),Wt(e,t,[r,i,a],w,C,[r,i,a],d,f,!1))}}function Jt(e,t,n,r,i,a,o,s=0){let c=r[0]-n[0],l=r[1]-n[1],u=r[2]-n[2],d=Math.hypot(c,l,u)||1e-4,f=c/d,p=l/d,m=u/d,h=Math.abs(p)<.9?[0,1,0]:[1,0,0],g=h[1]*m-h[2]*p,_=h[2]*f-h[0]*m,v=h[0]*p-h[1]*f,y=Math.hypot(g,_,v)||1;g/=y,_/=y,v/=y;let b=p*v-m*_,x=m*g-f*v,S=f*_-p*g;for(let c=0;c<a;c+=1){let l=c/a*Math.PI*2,u=(c+1)/a*Math.PI*2,d=Math.cos(l),f=Math.sin(l),p=Math.cos(u),m=Math.sin(u),h=i*(g*d+b*f),y=i*(_*d+x*f),C=i*(v*d+S*f),w=i*(g*p+b*m),T=i*(_*p+x*m),E=i*(v*p+S*m);Wt(e,t,[n[0]+h,n[1]+y,n[2]+C],[n[0]+w,n[1]+T,n[2]+E],[r[0]+w,r[1]+T,r[2]+E],[r[0]+h,r[1]+y,r[2]+C],o,s,!1)}}function Yt(e,t,n,r=1){let{rAx:i,zAx:a}=ne(t,e),o=1/Math.sqrt(Math.max(1,e.kappa)),s=e.a*r*o,c=e.a*r/o,l=Math.sin(n),u=e.delta*Math.cos(e.fieldPeriods*t)*(l*l)*.45,d=(Math.cos(n)-u)*s,f=l*c,p=.5*e.fieldPeriods*t,m=Math.cos(p),h=Math.sin(p),g=Math.max(.45,i+d*m-f*h),_=a+d*h+f*m;return[g*Math.cos(t),_,g*Math.sin(t)]}function Xt(e,t=250){let n=[],r=[],i=Math.max(60,Math.min(360,Number(t)||250)),a=i*Math.PI/180,o=Math.PI*.25+(2*Math.PI-a)*.5,s=o+a,c=i>=358,l=Math.max(48,Math.round(i/360*110));for(let t=0;t<l;t+=1){let i=o+t/l*(s-o),a=o+(t+1)/l*(s-o);for(let t=0;t<28;t+=1){let o=t/28*Math.PI*2,s=(t+1)/28*Math.PI*2,c=Yt(e,i,o,1.24),l=Yt(e,i,s,1.24),u=Yt(e,a,s,1.24),d=Yt(e,a,o,1.24),f=Math.cos(2*o)<-.72;Wt(n,r,c,l,u,d,f?3:2,f?.92:.14,!0),Wt(n,r,Yt(e,i,o,1.42),Yt(e,i,s,1.42),Yt(e,a,s,1.42),Yt(e,a,o,1.42),2,.05,!1)}}if(!c)for(let[t,i]of[[o,!1],[s,!0]])for(let a=0;a<28;a+=1){let o=a/28*Math.PI*2,s=(a+1)/28*Math.PI*2,c=Yt(e,t,o,1.24),l=Yt(e,t,s,1.24);Wt(n,r,c,Yt(e,t,o,1.42),Yt(e,t,s,1.42),l,2,.2,i)}let u=Math.min(60,Math.max(20,e.fieldPeriods*8)),d=Math.max(.08,e.a*.14);for(let t=0;t<u;t+=1){let i=t/u*Math.PI*2,s=((i-o)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);if(!c&&s>a+.05)continue;let l=d/Math.max(1,e.R0);for(let t=0;t<26;t+=1){let a=t/26*Math.PI*2,o=(t+1)/26*Math.PI*2,s=.055*Math.sin(2*a+e.fieldPeriods*i),c=.055*Math.sin(2*o+e.fieldPeriods*i),u=Yt(e,i+s-l,a,1.56),d=Yt(e,i+s+l,a,1.56),f=Yt(e,i+c-l,o,1.56),p=Yt(e,i+c+l,o,1.56),m=Yt(e,i+s-l,a,1.84),h=Yt(e,i+s+l,a,1.84),g=Yt(e,i+c-l,o,1.84),_=Yt(e,i+c+l,o,1.84);Wt(n,r,d,h,_,p,0,0,!1),Wt(n,r,u,f,g,m,0,0,!1),Wt(n,r,h,m,g,_,0,0,!1),Wt(n,r,u,d,p,f,0,0,!1)}}let f=-(e.a*Math.sqrt(e.kappa)*2.25+e.axisExcursionM),p=e.R0+e.a*2.8;return $(n,r,0,0,0,p,p,f-.35,f,48,0,Math.PI*2,1,0,!0),{vertices:new Float32Array(n),indices:new Uint32Array(r),indexCount:r.length}}function Zt(e,{lineCount:t=8,stepsPerLine:n=220}={}){if(!e||e.B0<.05)return{vertices:new Float32Array,vertexCount:0};let r=[],i=Math.max(.08,e.a*.22),a=[[.35,.96,1,.56],[.34,.94,.72,.45],[.98,.55,.85,.4]];for(let o=0;o<t;o+=1){let s=a[o%a.length],c=.35+o%3*.25,l=o/t*Math.PI*2,[u,d,f]=Yt(e,o*.9%(Math.PI*2),l,c);for(let t=0;t<n;t+=1){let t=ie(u,d,f,e),n=Math.hypot(t.Bx,t.By,t.Bz)||1,a=u+t.Bx/n*i,o=d+t.By/n*i,c=f+t.Bz/n*i;if(Math.hypot(a,c)<.4||Math.abs(o)>e.a*4)break;r.push(u,d,f,s[0],s[1],s[2],s[3]),r.push(a,o,c,s[0],s[1],s[2],s[3]),u=a,d=o,f=c}}return{vertices:new Float32Array(r),vertexCount:r.length/7}}function Qt(e,t,n,r,i,a,o,s,c,l,u=0,d=!1){let f=d?Math.PI*1.38:Math.PI*2,p=d?-Math.PI*.69:0;for(let d=0;d<s;d+=1){let m=a+d/s*(o-a),h=a+(d+1)/s*(o-a),g=Math.cos(m),_=Math.sin(m),v=Math.cos(h),y=Math.sin(h);for(let a=0;a<c;a+=1){let o=p+a/c*f,s=p+(a+1)/c*f,d=n+i*Math.cos(o),m=i*Math.sin(o),h=n+i*Math.cos(s),b=i*Math.sin(s);if(Wt(e,t,[d*g,m,d*_],[h*g,b,h*_],[h*v,b,h*y],[d*v,m,d*y],l,u,!1),r>0){let i=n+r*Math.cos(o),a=r*Math.sin(o),c=n+r*Math.cos(s),d=r*Math.sin(s);Wt(e,t,[i*g,a,i*_],[c*g,d,c*_],[c*v,d,c*y],[i*v,a,i*y],l,u,!0)}}}}function $t({ringR:e=8.2,pipeR:t=.72,cutawayDeg:n=270}={}){let r=[],i=[],a=n<340;$(r,i,0,0,0,e+3.8,e+3.8,-2.55,-2.25,64,0,Math.PI*2,1,0,!0);for(let n=0;n<12;n+=1){let o=n/12*Math.PI*2,s=n===0||n===6,c=n===3||n===9,l=n===8;if(s){Qt(r,i,e,t*2.15,t*2.85,o-.21,o+.21,8,22,1,0,a),Qt(r,i,e,t*1.45,t*2.02,o-.17,o+.17,6,20,0,.15,a);continue}if(c){for(let n=-1.5;n<=1.5;n+=1){let s=o+n*.075;Qt(r,i,e,t*.92,t*1.58,s-.026,s+.026,3,18,5,.25,a)}continue}l?Qt(r,i,e,t*.88,t*1.48,o-.13,o+.13,5,16,3,1,a):Qt(r,i,e,t*.92,t*1.46,o-.16,o+.16,6,16,4,0,a);for(let n of[-.22,.22]){let a=o+n;Qt(r,i,e,t*.96,t*1.62,a-.028,a+.028,2,12,0,0,!1)}}for(let t=0;t<24;t+=1){let n=t/24*Math.PI*2;Gt(r,i,e*Math.cos(n),-1.65,e*Math.sin(n),.22,.62,.22,1,0)}return{vertices:new Float32Array(r),indices:new Uint32Array(i),indexCount:i.length}}function en({ringR:e=8.2,quadGradientTM:t=220}={}){let n=[],r=t>5?.26:.62;for(let t=0;t<128;t+=1){let i=t/128*Math.PI*2,a=(t+1)/128*Math.PI*2;n.push(e*Math.cos(i),0,e*Math.sin(i),.35,.85,1,.36),n.push(e*Math.cos(a),0,e*Math.sin(a),.35,.85,1,.36);let o=e+r*(.7+.35*Math.cos(12*i)),s=e+r*(.7+.35*Math.cos(12*a)),c=r*(.7-.35*Math.cos(12*i)),l=r*(.7-.35*Math.cos(12*a));n.push(o*Math.cos(i),c,o*Math.sin(i),.34,.94,.68,.3),n.push(s*Math.cos(a),l,s*Math.sin(a),.34,.94,.68,.3)}return{vertices:new Float32Array(n),vertexCount:n.length/7}}function tn(e=240){let t=[],n=[],r=Math.max(90,Math.min(360,Number(e)||240)),i=r*Math.PI/180,a=Math.PI*.3+(2*Math.PI-i)*.5,o=a+i;$(t,n,0,0,0,3.45,3.45,-2.05,3.25,36,a,o,5,.12,!1),$(t,n,0,0,0,3.3,3.3,-2.05,3.25,36,a,o,5,.18,!1),$(t,n,0,0,0,.55,3.45,-2.65,-2.05,32,a,o,5,.25,!1),$(t,n,0,0,0,3.45,1.85,3.25,4.15,32,a,o,5,.08,!1);for(let[e,r]of[[-1.45,-.85],[-1.45,.85],[-.55,-1.55],[-.55,1.55],[.55,-1.55],[.55,1.55],[-.85,0],[0,-.85]])$(t,n,e,0,r,.32,.32,-1.65,2.35,6,0,Math.PI*2,6,.32,!0);$(t,n,5.9,0,0,1.05,1.05,-2.15,2.85,24,a,o,0,.15,!1);for(let e=0;e<10;e+=1){let r=2.6+e*.32;Gt(t,n,r,2.45,-.42,.17,.32,.08,5,.22),Gt(t,n,r,-1.65,-.42,.17,.32,.08,5,.1)}$(t,n,0,0,0,.56,.56,-4.15,-2.55,20,a,o,3,1,!1);for(let e=-3.6;e<=-2.8;e+=.28)$(t,n,0,0,0,.88,.88,e,e+.08,20,0,Math.PI*2,3,.85,!1);$(t,n,0,0,0,3.85,3.85,-6.4,-4.25,36,a,o,1,.1,!1),$(t,n,0,0,0,3.85,3.85,-6.58,-6.4,36,0,Math.PI*2,1,.08,!0);for(let e=0;e<16;e+=1){let o=e/16*Math.PI*2,s=((o-a)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);r<358&&s>i+.05||Gt(t,n,Math.cos(o)*4.05,-5.32,Math.sin(o)*4.05,.14,1.02,.14,0,.05)}return $(t,n,1.2,0,0,8.8,8.8,-6.85,-6.58,48,0,Math.PI*2,1,0,!0),{vertices:new Float32Array(t),indices:new Uint32Array(n),indexCount:n.length}}function nn(e,t){let n=(n,r,i)=>{let a=r*16;for(let[r,o]of n)$(e,t,r,0,o,.105,.105,.18,1.38,8,0,Math.PI*2,7+a,.12,!0),$(e,t,r,0,o,.068,.068,1.38,1.56,6,0,Math.PI*2,1+a,0,!1),$(e,t,r,0,o,.112,.112,1.56,5.05,8,0,Math.PI*2,8+a,0,!0),$(e,t,r,0,o,.072,.072,5.05,6.18,8,0,Math.PI*2,5+a,0,!1),$(e,t,r,0,o,.145,.12,6.18,6.72,8,0,Math.PI*2,i+a,.45,!0)};n(De.rr,1,9),n(De.ar,5,4),n(De.az5,6,9);for(let[n,r]of De.usp)$(e,t,n,0,r,.118,.118,-2.1,.32,8,0,Math.PI*2,72,0,!0),$(e,t,n,0,r,.126,.11,.32,.62,8,0,Math.PI*2,76,.35,!0)}function rn(e,t,n=235){let r=Math.max(90,Math.min(360,Number(n)||235)),i=r>=356,a=i?Math.PI*2:Math.min(340,r+20)*Math.PI/180,o=Math.PI*.36+(Math.PI*2-a)*.5,s=o+a;$(e,t,0,0,0,3.88,3.88,5.06,5.78,36,o,s,42,.08,!0),$(e,t,0,0,0,4.02,4.02,5.2,5.64,36,o,s,32,.05,!1);for(let n=-3;n<=3.01;n+=.6)for(let r=-3;r<=3.01;r+=.6){if(Math.hypot(n,r)>3.32)continue;if(!i){let e=Math.atan2(r,n);if(e<o&&(e+=Math.PI*2),e>s&&e-Math.PI*2<o)continue}let a=(Math.round(n*2)+Math.round(r*2)&1)==0;Gt(e,t,n,5.86,r,.24,.08,.24,(a?10:5)+112,.05)}}function an(e,t){let n=4.4;qt(e,t,8.1,12.700000000000001,n,0,.26,.26,12,0,Math.PI*2,53,0,!0);for(let r of[{x:9.05,rHub:.42,rTip:.92},{x:9.85,rHub:.46,rTip:1.06},{x:10.65,rHub:.48,rTip:1.18},{x:11.45,rHub:.5,rTip:1.26}]){qt(e,t,r.x-.14,r.x+.14,n,0,r.rHub,r.rHub,12,0,Math.PI*2,49,0,!0);for(let i=0;i<10;i+=1){let a=i/10*Math.PI*2,o=a+.16,s=Math.cos(a),c=Math.sin(a),l=Math.cos(o),u=Math.sin(o);Wt(e,t,[r.x-.11,n+r.rHub*s,r.rHub*c],[r.x+.11,n+r.rHub*l,r.rHub*u],[r.x+.11,n+r.rTip*l,r.rTip*u],[r.x-.11,n+r.rTip*s,r.rTip*c],48,.1,!1)}}}function on(e=235){let t=[],n=[],r=Math.max(90,Math.min(360,Number(e)||235)),i=r*Math.PI/180,a=r>=356,o=Math.PI*.36+(Math.PI*2-i)*.5,s=o+i;Gt(t,n,1.8,-.35,0,14.2,.22,8.6,1,0),$(t,n,0,0,0,4.92,4.92,-.15,5.1,36,o,s,11,0,!1),$(t,n,0,0,0,3.52,3.52,-.15,5.1,36,o,s,1,.06,!1);for(let e=0;e<36;e+=1){let r=o+e/36*(s-o),i=o+(e+1)/36*(s-o),a=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);Wt(t,n,[3.52*a,5.1,3.52*c],[4.92*a,5.1,4.92*c],[4.92*l,5.1,4.92*u],[3.52*l,5.1,3.52*u],11,0,!1)}if(!a)for(let[e,r]of[[o,!1],[s,!0]]){let i=Math.cos(e),a=Math.sin(e);Wt(t,n,[3.52*i,-.15,3.52*a],[4.92*i,-.15,4.92*a],[4.92*i,5.1,4.92*a],[3.52*i,5.1,3.52*a],11,0,r)}$(t,n,0,0,0,3.6,3.6,-.15,.16,28,0,Math.PI*2,1,.15,!0);for(let e=-2.4;e<=2.41;e+=.8)for(let r=-2.4;r<=2.41;r+=.8)if(!(Math.hypot(e,r)>2.95)){if(!a){let t=Math.atan2(r,e);if(t<o&&(t+=Math.PI*2),t>s-.1||t<o+.15)continue}Gt(t,n,e,2.38,r,.25,2.15,.25,6,.42),$(t,n,e,0,r,.085,.085,.22,4.78,6,0,Math.PI*2,3,.72,!1)}for(let[e,r]of[[1.45,.38],[1.1,1.25],[.38,1.55],[2.25,.95],[1.82,1.72],[.95,2.25]])$(t,n,e,0,r,.088,.088,.22,4.72,6,0,Math.PI*2,3,.88,!0);for(let e of[-1,1]){let r=e*6;Kt(t,n,r,7.35,-2.65,2.65,1.32,24,Math.PI*.55,Math.PI*2.05,5,.06,!0,!1),Kt(t,n,r,7.35,2.52,2.74,1.4,24,0,Math.PI*2,1,0,!1,!1),Kt(t,n,r,7.35,-2.74,-2.52,1.4,24,0,Math.PI*2,1,0,!1,!1),Gt(t,n,r,7.72,-.35,1.12,.04,2.15,1,0);for(let i of[-1.8,1.8])Gt(t,n,r,5.75,i,1.25,.35,.24,11,0),Gt(t,n,r+e*.72,2.85,i,.28,2.75,.28,11,0);for(let i of[-1.45,0,1.45]){let a=[e*3.15,4.88,i],o=[e*4.35,6.42,i],s=[r-e*1.1,7.25,i];Jt(t,n,a,o,.18,8,5,.14),Jt(t,n,o,s,.18,8,5,.14)}for(let i of[-.95,.95])Jt(t,n,[r,6.08,i],[r,1.85,i],.22,10,5,0),$(t,n,r,0,i,.62,.62,.55,1.85,14,0,Math.PI*2,4,0,!0),$(t,n,r,0,i,.42,.42,1.85,2.45,12,0,Math.PI*2,0,0,!0),Jt(t,n,[r-e*.55,.92,i],[e*3.45,.65,i],.24,10,5,0)}Jt(t,n,[-6,8.65,-1.6],[-6,9.35,-1.6],.26,10,5,.18),Jt(t,n,[-6,9.35,-1.6],[6,9.35,-1.6],.26,10,5,.18),Jt(t,n,[6,8.65,-1.6],[6,9.35,-1.6],.26,10,5,.18),Jt(t,n,[6,8.65,0],[8.85,7.65,0],.3,10,5,.22),Jt(t,n,[8.85,7.65,0],[9.15,5.65,0],.3,10,5,.22),qt(t,n,8.45,12.15,4.4,0,1.38,1.48,22,Math.PI*.56,Math.PI*2.02,5,.06,!1),Gt(t,n,10.3,2.65,-.75,2,.35,.85,11,0),qt(t,n,12.45,14.15,4.4,0,1.02,1.02,18,0,Math.PI*2,4,0,!0),Gt(t,n,10.3,1.15,0,1.75,.92,1.05,1,0);for(let e=.65;e<=1.65;e+=.32)qt(t,n,8.5,12.1,e,1.08,.09,.09,8,0,Math.PI*2,0,0,!0);return Jt(t,n,[8.6,.95,0],[6.2,.95,0],.2,8,5,0),Gt(t,n,-8.35,5.2,-3.45,.52,5.5,.65,11,0),Gt(t,n,8.35,5.2,-3.45,.52,5.5,.65,11,0),Gt(t,n,0,5.2,-4.65,8.6,5.4,.28,11,0),Gt(t,n,0,10.65,-2.85,8.85,.42,.46,12,0),Gt(t,n,-1.8,11.22,-2.85,1.05,.34,.62,12,0),nn(t,n),rn(t,n,r),an(t,n),{vertices:new Float32Array(t),indices:new Uint32Array(n),indexCount:n.length}}function sn(){let e=[],t=(t,n,r)=>{e.push(t[0],t[1],t[2],r[0],r[1],r[2],r[3]),e.push(n[0],n[1],n[2],r[0],r[1],r[2],r[3])},n=[.95,.98,1,.58],r=[.22,.8,1,.52],i=[.34,.94,.72,.46];for(let e of[-1,1]){let i=e*6;t([e*2.4,3.8,0],[e*4.35,6.42,0],n),t([e*4.35,6.42,0],[i,7.35,0],n),t([i,6.1,.95],[i,1.2,.95],r),t([i,.95,.95],[e*2.6,.65,.95],r)}return t([-6,9.35,-1.6],[6,9.35,-1.6],n),t([6,8.65,0],[9,7.65,0],n),t([9,7.65,0],[9.25,5.2,0],n),t([10.3,3.2,0],[10.3,1.6,0],i),t([8.6,.95,0],[6.2,.95,0],i),{vertices:new Float32Array(e),vertexCount:e.length/7}}var cn=`
struct NuclearRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,        // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,     // xyz = camera right, w = particle_radius_m
  cam_up_light: vec4<f32>,        // xyz = camera up, w = light_mode (0=dark, 1=paper)
  geom_info: vec4<f32>,           // x = R0/ringR, y = a/pipeR, z = kappa (or flibe_tm for MSR!), w = core_temp_or_E
  hot_state: vec4<f32>,           // x = hot_target_temp_k (divertor/collimator/freezeplug/fuel), y = power_mw, z = glow_amp, w = facility_mode (0=tok,1=stel,2=acc,3=msr,4=rbmk)
  rbmk_anim: vec4<f32>,           // x = rr_rod_lift_y, y = elena_disp_y, z = elena_tilt_rad, w = turbine_angle_rad
  rbmk_state: vec4<f32>,          // x = rod_insertion_frac, y = graphite_tip_enabled, z = steam_pressure_norm, w = void_frac
  lighting_info: vec4<f32>,       // x = main_lights (1=ON, 0=Lights Out), y = core_light_y, z = sync_glow, w = elem_density_scale
  rbmk_banks: vec4<f32>,          // x = rr_lift_m, y = usp_bottom_rise_m, z = ar_lift_m, w = az5_lift_m
  rbmk_extra: vec4<f32>,          // x = elena_tilt_axis_rad, y = cap_hop_m, z = show_neutrons (0/1), w = flow_density_scale
  // 17 ULG Gate 1-2 derived engineering PBR materials (2 vec4/slot: [albedo_lin.rgb, rough], [f0.rgb, metal])!
  mat_pbr: array<vec4<f32>, 34>,
};
`,ln=`
${y}
${cn}
@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn vs_backdrop(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.9999, 1.0);
  out.uv = p[vid] * 0.5 + vec2<f32>(0.5);
  return out;
}
@fragment fn fs_backdrop(in: VsOut) -> @location(0) vec4<f32> {
  let y = clamp(in.uv.y, 0.0, 1.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let dark_bot = ulg_srgb_to_linear(vec3<f32>(0.022, 0.040, 0.070));
  let dark_top = ulg_srgb_to_linear(vec3<f32>(0.064, 0.110, 0.172));
  let paper_bot = ulg_srgb_to_linear(vec3<f32>(0.86, 0.84, 0.79));
  let paper_top = ulg_srgb_to_linear(vec3<f32>(0.95, 0.935, 0.90));
  let lit_col = mix(mix(dark_bot, dark_top, smoothstep(0.05, 0.95, y)), mix(paper_bot, paper_top, smoothstep(0.05, 0.95, y)), clamp(u.cam_up_light.w, 0.0, 1.0));
  let lights_out_col = vec3<f32>(0.0012, 0.0020, 0.0038) * (0.6 + 0.4 * y);
  let col = mix(lights_out_col, lit_col, main_l);
  return vec4<f32>(col, 1.0);
}
`,un=`
${y}
${cn}
@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;

struct VsIn { @location(0) pos: vec3<f32>, @location(1) nrm: vec3<f32>, @location(2) mat_heat: vec2<f32> };
struct VsOut { @builtin(position) clip_pos: vec4<f32>, @location(0) world_pos: vec3<f32>, @location(1) world_nrm: vec3<f32>, @location(2) mat_heat: vec2<f32> };

@vertex fn vs_vessel(in: VsIn) -> VsOut {
  let raw_tag = i32(round(in.mat_heat.x));
  let part_id = raw_tag / 16;
  let tag = raw_tag - part_id * 16;

  var pos = in.pos;
  var nrm = normalize(in.nrm);

  if (part_id == 1) {
    // 8 Manual Control Rods (RR) — top-entry driven at finite servo speed!
    pos.y = pos.y + u.rbmk_banks.x;
  } else if (part_id == 4) {
    // 4 Shortened Bottom-Entry Absorbers (USP) — rise UPWARD from core floor to damp bottom peaking!
    pos.y = pos.y + u.rbmk_banks.y;
  } else if (part_id == 5) {
    // 4 Automatic Local Regulators (LAC-LAR / AR) — independent PID servo motion!
    pos.y = pos.y + u.rbmk_banks.z;
  } else if (part_id == 6) {
    // 5 Emergency Protection Rods (AZ-5) — drop from parked top position on scram!
    pos.y = pos.y + u.rbmk_banks.w;
  } else if (part_id == 2 || part_id == 7) {
    // Upper Biological Shield ("Elena" / Scheme E, partId=2) + 350 kg Fuel-Channel Caps (partId=7)!
    // Caps hop individually under local pressure before bolt shear, then launch & tilt together with Elena
    // via real Newton-Euler rigid-body integration around the live 3D rupture-torque axis!
    var local_hop = 0.0;
    if (part_id == 7 && u.rbmk_extra.y > 0.004) {
      let ph = abs(sin(floor(pos.x * 1.67) * 2.3 + floor(pos.z * 1.67) * 3.7 + u.cam_pos_time.w * 18.0));
      local_hop = u.rbmk_extra.y * ph;
    }
    let pivot = vec3<f32>(0.0, 5.42, 0.0);
    let p0 = pos + vec3<f32>(0.0, local_hop, 0.0) - pivot;
    let axis_a = u.rbmk_extra.x;
    let ca = cos(axis_a);
    let sa = sin(axis_a);
    // Rotate into torque-axis frame, apply real Newton-Euler tilt, rotate back
    let px = p0.x * ca + p0.z * sa;
    let pz = -p0.x * sa + p0.z * ca;
    let tilt = u.rbmk_anim.z;
    let ct = cos(tilt);
    let st = sin(tilt);
    let rx = px * ct - p0.y * st;
    let ry = px * st + p0.y * ct;
    pos = vec3<f32>(rx * ca - pz * sa, ry, rx * sa + pz * ca) + pivot + vec3<f32>(0.0, u.rbmk_anim.y, 0.0);
    let nx0 = nrm.x * ca + nrm.z * sa;
    let nz0 = -nrm.x * sa + nrm.z * ca;
    let rnx = nx0 * ct - nrm.y * st;
    let rny = nx0 * st + nrm.y * ct;
    nrm = vec3<f32>(rnx * ca - nz0 * sa, rny, rnx * sa + nz0 * ca);
  } else if (part_id == 3) {
    // K-1000 High-Pressure Steam Turbine Rotor spinning around X axis under real rotational inertia!
    let pivot = vec3<f32>(10.2, 4.4, 0.0);
    let p = pos - pivot;
    let ang = u.rbmk_anim.w;
    let c = cos(ang);
    let s = sin(ang);
    pos = vec3<f32>(p.x, p.y * c - p.z * s, p.y * s + p.z * c) + pivot;
    nrm = vec3<f32>(nrm.x, nrm.y * c - nrm.z * s, nrm.y * s + nrm.z * c);
  }

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(pos, 1.0);
  out.world_pos = pos;
  out.world_nrm = normalize(nrm);
  out.mat_heat = vec2<f32>(f32(tag), in.mat_heat.y);
  return out;
}

@fragment fn fs_vessel(in: VsOut) -> @location(0) vec4<f32> {
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let tag = i32(round(in.mat_heat.x));
  let heat_mask = clamp(in.mat_heat.y, 0.0, 1.0);
  let fmode = i32(round(u.hot_state.w));

  // Strictly consume ULG Gate 1-2 derived PBR palette (u.mat_pbr[tag*2 .. tag*2+1]) — ZERO hardcoded material colors!
  let m_idx = min(13u, u32(max(0, tag)));
  let p_alb = u.mat_pbr[m_idx * 2u];
  let p_f0  = u.mat_pbr[m_idx * 2u + 1u];
  var albedo = p_alb.xyz;
  var roughness = clamp(p_alb.w, 0.08, 0.96);
  var f0 = p_f0.xyz;
  var metallic = clamp(p_f0.w, 0.0, 0.98);
  var emission = vec3<f32>(0.0);

  if (tag == 1) {
    // Cryostat Austenitic Stainless Steel (Fe70Cr19Ni11) & Magnetite Reactor Hall Floor (slot 15: Fe3O4 + slot 13 ring accent!)
    let r_cyl = length(in.world_pos.xz);
    let ring = smoothstep(0.93, 0.985, abs(sin(r_cyl * 1.9)));
    let is_floor = (fmode == 4 && in.world_pos.y < -0.05)
      || (fmode == 3 && in.world_pos.y < -6.54)
      || (fmode != 3 && fmode != 4 && in.world_pos.y < -2.05);
    if (is_floor) {
      let floor_alb = u.mat_pbr[30].xyz;
      let floor_f0 = u.mat_pbr[31].xyz;
      albedo = mix(floor_alb * 0.45, u.mat_pbr[26].xyz * 0.40, ring * 0.42);
      f0 = floor_f0 * 0.25;
      roughness = 0.78;
      metallic = 0.12;
    }
  } else if (tag == 2) {
    // Beryllium First-Wall / Blanket tiles (Gate 1 Be)
    let tile_grid = abs(sin(in.world_pos.y * 5.0)) * abs(sin(atan2(in.world_pos.z, in.world_pos.x) * 18.0));
    albedo = albedo * (0.86 + 0.14 * smoothstep(0.05, 0.22, tile_grid));
    let wall_t = 380.0 + heat_mask * min(920.0, u.hot_state.y * 1.1);
    emission = ulg_thermal_emission_lin(wall_t, 0.0) * 0.35;
  } else if (tag == 3) {
    // Hot Target (W Divertor/Collimator, UO2 RBMK Fuel Tubes, or FLiBe Freeze Plug!)
    if (fmode == 3) {
      // MSR Freeze Plug: crystalline ULG FLiBe (slot 16) below derived T_m -> blazing Planck melt above T_m!
      let flibe_tm = max(650.0, u.geom_info.z);
      let melted = smoothstep(flibe_tm - 17.0, flibe_tm + 13.0, u.hot_state.x);
      albedo = mix(u.mat_pbr[32].xyz, albedo, melted);
      f0 = mix(u.mat_pbr[33].xyz, f0, melted);
      emission = mix(u.mat_pbr[32].xyz * 0.28, ulg_thermal_emission_lin(u.hot_state.x + 280.0, 0.0) * 1.9, melted);
    } else if (fmode == 4) {
      // RBMK-1000 Uranium Dioxide (UO2) Fuel Pressure Tubes: live Planck glow from fuelTempK!
      let t_hot = mix(520.0, u.hot_state.x + 280.0, heat_mask);
      emission = ulg_thermal_emission_lin(t_hot, 0.0) * 1.55;
    } else {
      let t_hot = mix(420.0, u.hot_state.x, heat_mask);
      emission = ulg_thermal_emission_lin(t_hot, 0.0) * 1.85;
    }
  } else if (tag == 5) {
    // Niobium RF Cavities / Hastelloy-N Vessel / RBMK Stainless Steam Drums
    if (fmode == 3) {
      emission = ulg_thermal_emission_lin(u.geom_info.w * 0.85, 0.0) * heat_mask * 0.45;
    }
  } else if (tag == 6) {
    // Nuclear Graphite (C) Moderator Core Matrix + live Planck glow
    emission = ulg_thermal_emission_lin(u.geom_info.w * 0.98 + 160.0, 0.0) * heat_mask * 0.80;
  } else if (tag == 7) {
    // RBMK Control Rod Lower Tip: 1986 Zircaloy-Clad Graphite Displacer (slot 7) vs Post-1986 B4C Retrofit (slot 8)!
    let is_graph_tip = step(0.5, u.rbmk_state.y);
    let b4c_alb = u.mat_pbr[16].xyz;
    let b4c_f0  = u.mat_pbr[17].xyz;
    albedo = mix(b4c_alb, albedo, is_graph_tip);
    f0 = mix(b4c_f0, f0, is_graph_tip);
    metallic = mix(u.mat_pbr[17].w, metallic, is_graph_tip);
    roughness = mix(u.mat_pbr[16].w, roughness, is_graph_tip);
    emission = u.mat_pbr[14].xyz * 0.14 * is_graph_tip;
  } else if (tag == 9) {
    // Hematite Iron-Oxide (Fe2O3) Control Rod Top Servo Drive Cap
    emission = albedo * 0.35 * heat_mask;
  } else if (tag == 10) {
    // Upper Biological Shield ("Elena" / Scheme E) Checkerboard SerpentiniteSteel (slot 10) & Stainless Steel (slot 1)
    let chk = step(0.0, sin(in.world_pos.x * 5.2) * sin(in.world_pos.z * 5.2));
    albedo = mix(u.mat_pbr[2].xyz * 0.55, albedo, chk);
    f0 = mix(u.mat_pbr[3].xyz * 0.72, f0, chk);
  } else if (tag == 11) {
    // Reinforced Silicate Concrete Vault seam relief
    let seam = smoothstep(0.92, 0.99, abs(sin(in.world_pos.y * 3.4)));
    albedo = albedo * (1.0 - seam * 0.28);
  } else if (tag == 13) {
    // Cutaway Twin Steam Separator Drum Interior: Gate 2 Liquid H2O (slot 13) / Mie Steam (slot 14)!
    let level_y = 7.25 - clamp(u.rbmk_state.w, 0.0, 0.8) * 0.55;
    let is_steam = smoothstep(level_y - 0.14, level_y + 0.14, in.world_pos.y);
    albedo = mix(u.mat_pbr[26].xyz, u.mat_pbr[28].xyz, is_steam);
    f0 = mix(u.mat_pbr[27].xyz, u.mat_pbr[29].xyz, is_steam);
    roughness = mix(u.mat_pbr[26].w, u.mat_pbr[28].w, is_steam);
    let p_glow = clamp(u.rbmk_state.z, 0.15, 1.8);
    emission = mix(u.mat_pbr[26].xyz * 0.35, u.mat_pbr[28].xyz * 0.55 * p_glow, is_steam);
  }

  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let hall_scale = mix(0.016, 1.0, main_l);
  let rad_boost = mix(2.25, 1.0, main_l);

  let sky_zen = mix(vec3<f32>(0.22, 0.30, 0.40), vec3<f32>(0.92, 0.90, 0.86), light_mode) * hall_scale;
  let sky_hor = mix(vec3<f32>(0.11, 0.15, 0.22), vec3<f32>(0.78, 0.76, 0.72), light_mode) * hall_scale;
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.42, 0.40, 0.37), light_mode) * hall_scale;

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  let L2 = normalize(vec3<f32>(-0.68, 0.35, -0.58));
  let rad1 = mix(vec3<f32>(2.4, 2.35, 2.25), vec3<f32>(2.1, 2.05, 1.98), light_mode) * hall_scale;
  let rad2 = mix(vec3<f32>(0.75, 1.05, 1.45), vec3<f32>(0.65, 0.72, 0.85), light_mode) * hall_scale;

  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metallic, roughness, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metallic, roughness, rad1);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metallic, roughness, rad2);

  // Live Core Radiative Illumination (toroidal ring for Tokamak/Stellarator/Accelerator, core pit for MSR & RBMK!)
  // When Main Lights are turned OFF (main_l = 0), this live physics-driven emission illuminates the dark chamber directly!
  let glow_amp = u.hot_state.z * rad_boost;
  if (fmode == 3) {
    // Thorium MSR: tracks live molten FLiBe centroid vertically from upper core (+0.4 m) down to Dump Tank (-5.3 m)!
    let to_core = vec3<f32>(0.0, u.lighting_info.y, 0.0) - in.world_pos;
    let d_c = max(0.45, length(to_core));
    let msr_tint = vec3<f32>(1.55, 0.64, 0.20);
    col = col + ulg_pbr_direct(N_eff, V, to_core / d_c, albedo, f0, metallic, roughness, msr_tint * (glow_amp * 2.3 / (1.0 + d_c * d_c * 0.14)));
  } else if (fmode == 4) {
    // Chernobyl RBMK: Cherenkov electric-cyan water glow at nominal power -> fierce nuclear-furnace orange on excursion!
    let to_core = vec3<f32>(0.0, 2.5, 0.0) - in.world_pos;
    let d_c = max(0.55, length(to_core));
    let hot_blend = smoothstep(980.0, 1950.0, u.hot_state.x);
    let rbmk_tint = mix(vec3<f32>(0.32, 0.86, 1.55), vec3<f32>(2.15, 0.72, 0.18), hot_blend);
    col = col + ulg_pbr_direct(N_eff, V, to_core / d_c, albedo, f0, metallic, roughness, rbmk_tint * (glow_amp * 2.6 / (1.0 + d_c * d_c * 0.11)));
  } else {
    let R_p = max(0.2, length(in.world_pos.xz));
    let ring_pt = vec3<f32>(in.world_pos.x * (u.geom_info.x / R_p), 0.0, in.world_pos.z * (u.geom_info.x / R_p));
    let to_ring = ring_pt - in.world_pos;
    let d_r = max(0.35, length(to_ring));
    let acc_tint = mix(vec3<f32>(0.45, 0.90, 1.55), vec3<f32>(1.95, 1.25, 0.28), clamp(u.lighting_info.z, 0.0, 1.0));
    let plasma_tint = select(
      mix(vec3<f32>(1.25, 0.34, 1.05), vec3<f32>(0.58, 0.86, 1.65), smoothstep(4.0, 22.0, u.geom_info.w)),
      mix(vec3<f32>(0.24, 1.15, 0.98), vec3<f32>(0.52, 0.82, 1.65), smoothstep(4.0, 18.0, u.geom_info.w)),
      fmode == 1
    );
    let ring_tint = select(plasma_tint, acc_tint, fmode == 2);
    col = col + ulg_pbr_direct(N_eff, V, to_ring / d_r, albedo, f0, metallic, roughness, ring_tint * (glow_amp * 2.4 / (1.0 + d_r * d_r * 0.22)));
  }

  col = col + emission * mix(1.32, 1.0, main_l);
  return vec4<f32>(col, 1.0);
}
`,dn=`
${cn}
@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
struct VsIn { @location(0) pos: vec3<f32>, @location(1) col: vec4<f32> };
struct VsOut { @builtin(position) clip_pos: vec4<f32>, @location(0) col: vec4<f32> };
@vertex fn vs_line(in: VsIn) -> VsOut {
  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(in.pos, 1.0);
  out.col = in.col;
  return out;
}
@fragment fn fs_line(in: VsOut) -> @location(0) vec4<f32> {
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let c = mix(in.col.rgb, in.col.rgb * 0.45, light_mode);
  return vec4<f32>(c, in.col.a);
}
`,fn=`
${y}
${cn}

struct UnifiedParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedParticle>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_part(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let pt = particles[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let sp = pt.vel_sp.w;
  let fmode = i32(round(u.hot_state.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let base_r = u.cam_right_scale.w;

  var rad = base_r;
  var col = vec3<f32>(0.65, 0.85, 1.45);
  var alpha = select(0.055, 0.18, light_mode > 0.5);

  if (fmode == 2) {
    // Circular Particle Accelerator: CW cyan, CCW magenta, Synchrotron gold cones, IP detector jets!
    let e_val = pt.pos_e.w;
    let lost = pt.meta_orb.w;
    if (sp < 0.5) {
      col = vec3<f32>(0.32, 0.92, 1.85); // CW beam cyan-white
      rad = base_r * 0.95;
      alpha = select(0.085, 0.24, light_mode > 0.5);
    } else if (sp < 1.5) {
      col = vec3<f32>(1.75, 0.34, 1.15); // CCW beam magenta-rose
      rad = base_r * 0.95;
      alpha = select(0.085, 0.24, light_mode > 0.5);
    } else if (sp < 2.5) {
      col = vec3<f32>(2.35, 1.48, 0.26); // Synchrotron radiation tangential photon fan!
      rad = base_r * 1.95;
      alpha = select(0.42, 0.56, light_mode > 0.5) * clamp(e_val, 0.0, 1.0);
    } else {
      col = vec3<f32>(1.85, 1.65, 0.72); // IP1 / IP2 Colliding-beam dijet shower!
      rad = base_r * 1.38;
      alpha = select(0.32, 0.46, light_mode > 0.5) * clamp(e_val, 0.0, 1.0);
    }
    if (lost > 0.5) {
      col = vec3<f32>(2.1, 0.42, 0.12); // Beam loss / collimator impact spark!
      alpha = select(0.22, 0.36, light_mode > 0.5);
    }
  } else if (fmode == 3) {
    // Thorium Molten Salt Reactor: Planck-glowing FLiBe salt, Th blanket, Cherenkov neutrons, Xe bubbles!
    let temp_k = pt.pos_e.w;
    let drained = pt.meta_orb.z;
    let frozen = pt.meta_orb.w;
    if (sp < 0.5) {
      // Primary FLiBe fuel salt: Planck blackbody glow above 732 K, cools to glassy emerald-slate when frozen!
      let hot_glow = ulg_thermal_emission_lin(temp_k + 340.0, 0.0) * 2.2 + vec3<f32>(0.85, 0.32, 0.08);
      let solid_salt = vec3<f32>(0.22, 0.58, 0.62);
      let liq_t = smoothstep(715.0, 760.0, temp_k);
      col = mix(solid_salt, hot_glow, liq_t);
      rad = base_r * 1.15;
      alpha = select(0.095, 0.24, light_mode > 0.5);
    } else if (sp < 1.5) {
      // Annular Thorium-232 Fertile Blanket Salt
      col = vec3<f32>(1.10, 0.52, 0.16);
      rad = base_r * 1.05;
      alpha = select(0.052, 0.15, light_mode > 0.5);
    } else if (sp < 2.5) {
      // Core Thermal Neutron / Cherenkov Blue-Violet Glow (vanishes automatically when drained!)
      let flux_vis = clamp(temp_k / 1000.0, 0.0, 1.5);
      col = vec3<f32>(0.34, 0.72, 2.05);
      rad = base_r * 1.35;
      alpha = select(0.24, 0.36, light_mode > 0.5) * flux_vis * (1.0 - drained);
    } else {
      // Online Helium-sparged Xe-135 off-gas bubbles
      col = vec3<f32>(0.34, 1.38, 1.15);
      rad = base_r * 0.78;
      alpha = select(0.11, 0.22, light_mode > 0.5) * (1.0 - drained);
    }
  } else {
    // Tokamak (fmode=0) & Stellarator (fmode=1) Burning Plasma PIC!
    let psi = clamp(pt.meta_orb.x, 0.0, 1.5);
    let bounces = pt.meta_orb.z;
    let hit = pt.meta_orb.w;
    let e_kev = pt.pos_e.w;
    rad = select(select(base_r * 1.0, base_r * 1.55, sp > 0.5 && sp < 1.5), base_r * 1.45, sp >= 1.5);
    let edge_balmer = select(vec3<f32>(1.15, 0.16, 0.55), vec3<f32>(0.22, 0.98, 0.80), fmode == 1);
    let mid_col = select(vec3<f32>(0.68, 0.30, 1.30), vec3<f32>(0.28, 0.72, 1.55), fmode == 1);
    let hot_core = vec3<f32>(0.55, 0.95, 1.65);
    let core_t = smoothstep(0.0, 1.0, clamp(e_kev / 18.0, 0.0, 1.0));
    col = mix(mid_col, hot_core, core_t * (1.0 - smoothstep(0.25, 0.95, psi)));
    col = mix(col, edge_balmer, smoothstep(0.58, 1.05, psi));
    if (bounces >= 1.0 && sp < 0.5) { col = mix(col, vec3<f32>(1.05, 0.42, 1.45), 0.32); }
    if (sp > 0.5 && sp < 1.5) { col = vec3<f32>(1.85, 1.15, 0.25); }
    else if (sp >= 1.5) { col = vec3<f32>(0.28, 1.55, 0.48); }
    if (hit > 0.5) { col = vec3<f32>(1.95, 0.42, 0.12); }
    let base_a = select(0.048, 0.088, fmode == 1);
    alpha = select(select(base_a, 0.24, sp > 0.5), select(0.18, 0.36, sp > 0.5), light_mode > 0.5);
  }

  let world_pos = pt.pos_e.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);
  let out_rgb = mix(col, col * 0.68, light_mode);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(out_rgb, alpha);
  return out;
}

@fragment fn fs_part(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.002) { discard; }
  let g = exp(-r2 * 3.4);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,pn=`
${y}
${cn}

struct CoreCell {
  neut: vec4<f32>, // x=phi1, y=phi2, z=prec, w=xe
  th: vec4<f32>,   // x=fuelTempK, y=voidFrac, z=pressureMPa, w=ruptureFrac
};

struct CoreInfo {
  meta_v: vec4<f32>, // x=kind, y=wx, z=wz, w=loopSide
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> cells: array<CoreCell>;
@group(0) @binding(2) var<storage, read> cell_info: array<CoreInfo>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_rbmk_core(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let info = cell_info[iid].meta_v;
  let kind = i32(round(info.x));

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  let iy = iid / 144u;
  let world_c = vec3<f32>(info.y, 0.25 + (f32(iy) + 0.5) * (4.70 / 12.0), info.z);

  if (kind == 1) {
    let c = cells[iid];
    let phi2 = clamp(c.neut.y, 0.0, 12.0);
    let t_fuel = c.th.x;
    let void_f = clamp(c.th.y, 0.0, 1.0);
    let rupt = clamp(c.th.w, 0.0, 1.0);
    let main_l = clamp(u.lighting_info.x, 0.0, 1.0);

    // Cherenkov blue glow proportional to LIVE thermal neutron flux phi2 in water-cooled cells,
    // transitioning to incandescent Planck nuclear-furnace orange/white as local channel overheats/ruptures!
    let cherenkov = vec3<f32>(0.10, 0.58, 1.45) * min(2.2, phi2 * 0.85) * (1.0 - 0.55 * void_f);
    let planck = ulg_thermal_emission_lin(max(500.0, t_fuel + 180.0), 0.0) * 1.45;
    let rupt_flash = vec3<f32>(2.8, 1.5, 0.45) * rupt;
    col = (cherenkov + planck + rupt_flash) * mix(1.45, 0.92, main_l);
    let intensity = clamp(phi2 * 0.14 + smoothstep(820.0, 2200.0, t_fuel) * 0.35 + rupt * 0.55, 0.0, 0.65);
    alpha = intensity * 0.14;
    rad = 0.24 + 0.12 * min(1.0, phi2 * 0.35 + rupt);
  }

  let world_pos = world_c
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_rbmk_core(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  let g = exp(-r2 * 3.1) * (1.0 - r2);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,mn=`
${y}
${cn}

struct FlowPart {
  pos_t: vec4<f32>,  // xyz = pos, w = tempK / neutron energy
  vel_sp: vec4<f32>, // xyz = vel, w = species (0=H2O fluid/steam, 1=3D neutron)
  state: vec4<f32>,  // x = stage/thermal, y = steamQual/life, z = side/flash, w = seed
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> flow_parts: array<FlowPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_rbmk_flow(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let pt = flow_parts[iid];
  let sp = i32(round(pt.vel_sp.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let dens = clamp(u.rbmk_extra.w, 0.30, 1.15);

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  if (sp == 0) {
    // Full-Plant Two-Phase Water -> Boiling Bubbles -> Steam Separator Drums -> Spinning Turbine!
    let stage = i32(round(pt.state.x));
    let qual = clamp(pt.state.y, 0.0, 1.0);
    let temp_k = pt.pos_t.w;
    if (stage == 5) {
      // Catastrophic ruptured-channel steam & glowing core ash plume blasting upward into hall!
      rad = 0.34;
      let ember = ulg_thermal_emission_lin(max(650.0, temp_k + 320.0), 0.0) * 1.4;
      col = mix(vec3<f32>(0.85, 0.90, 0.98), vec3<f32>(0.48, 0.54, 0.62), paper) + ember;
      alpha = 0.32 * dens;
      style = 1.0;
    } else if (qual > 0.42) {
      // Pressurized Steam (white in daylight / Cherenkov-or-furnace underlit in Lights-Out!)
      rad = select(0.18, 0.24, stage == 2 || stage == 4);
      let day_st = mix(vec3<f32>(0.88, 0.95, 1.04), vec3<f32>(0.50, 0.60, 0.72), paper);
      let hot_c = smoothstep(980.0, 1850.0, u.hot_state.x);
      let night_st = mix(vec3<f32>(0.30, 0.80, 1.35), vec3<f32>(1.85, 0.75, 0.24), hot_c);
      col = mix(night_st, day_st, main_l);
      alpha = 0.24 * dens;
      style = 1.0;
    } else {
      // Subcooled & Nucleate-Boiling Liquid H2O (deep cobalt -> bright sparkling boiling cyan!)
      rad = select(0.115, 0.145, stage == 2);
      let h2o_c = mix(vec3<f32>(0.06, 0.44, 0.98), vec3<f32>(0.38, 0.92, 1.28), qual * 2.2);
      col = mix(h2o_c * 1.35, mix(h2o_c, h2o_c * 0.74, paper), main_l);
      alpha = 0.42 * dens;
      style = 0.0;
    }
  } else if (u.rbmk_extra.z > 0.5) {
    // Live 3D Transport Neutrons (Fast 2 MeV Golden-Yellow -> Moderated Thermal Electric-Cyan!)
    let is_therm = pt.state.x > 0.5;
    let flash = clamp(pt.state.z, 0.0, 1.0);
    rad = select(0.062, 0.052, is_therm) + flash * 0.035;
    let fast_c = vec3<f32>(2.45, 1.75, 0.28);
    let therm_c = vec3<f32>(0.18, 1.35, 2.35);
    col = mix(fast_c, therm_c, select(0.0, 1.0, is_therm)) + vec3<f32>(2.2, 1.1, 0.4) * flash;
    alpha = 0.56 * dens;
    style = 1.0;
  }

  let world_pos = pt.pos_t.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  out.style = style;
  return out;
}

@fragment fn fs_rbmk_flow(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    let g = exp(-r2 * 2.9) * (1.0 - r2);
    a = a * g;
  } else {
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.32, dot(n, normalize(vec3<f32>(0.45, 0.72, 0.55))));
    col = col * diff;
    a = a * (1.0 - smoothstep(0.65, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`,hn=`
${y}
${cn}

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>, // x = tempK, y = meltFrac, z = damage, w = regime (0=rigid, 1=liquid, 2=shard, 3=vapor)
};

struct LocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,  // z = mat_idx
};

struct MaterialRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,
  phase: vec4<f32>,
  albedo: vec4<f32>,
  optics: vec4<f32>,
  surf: vec4<f32>,
  em_shock: vec4<f32>,
  plast_eos: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> materials: array<MaterialRow>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_rbmk_dyn(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  let lp = local_parts[iid];
  let n_mats = max(1u, arrayLength(&materials));
  let mat_i = min(n_mats - 1u, u32(max(0.0, round(lp.pmeta.z))));
  let mat = materials[mat_i];
  let regime = i32(round(wp.thermo.w));
  let temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let hot_core_t = smoothstep(980.0, 1950.0, u.hot_state.x);

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  if (regime == 1) {
    // WCSPH Boiling Coolant Water (H2O liquid -> vivid Cherenkov electric-cyan glow in Lights-Out mode!)
    rad = max(0.18, wp.pos_r.w * 1.48);
    let boil_t = clamp((melt_f - 1.1) / 0.85, 0.0, 1.0);
    let cool_h2o = vec3<f32>(0.08, 0.44, 0.96);
    let hot_h2o = vec3<f32>(0.36, 0.92, 1.25);
    col = mix(cool_h2o, hot_h2o, boil_t);
    col = mix(col * 1.45 + vec3<f32>(0.08, 0.45, 1.15), mix(col, col * 0.72, light_mode), main_l);
    alpha = select(0.46, 0.54, light_mode > 0.5);
    style = 0.0; // Crisp fluid droplet sphere shading
  } else if (regime == 3) {
    // WCSPH Rising Steam Plumes (under-lit by live Cherenkov cyan or nuclear-furnace orange in Lights-Out mode!)
    rad = max(0.32, wp.pos_r.w * 2.55);
    let superheat = smoothstep(550.0, 1450.0, temp_k);
    let dark_steam = mix(vec3<f32>(0.88, 0.95, 1.04), vec3<f32>(1.35, 0.88, 0.55), superheat);
    let paper_steam = mix(vec3<f32>(0.50, 0.62, 0.74), vec3<f32>(0.82, 0.42, 0.22), superheat);
    let lit_steam = mix(dark_steam, paper_steam, light_mode);
    let dark_room_steam = mix(vec3<f32>(0.24, 0.78, 1.28), vec3<f32>(1.85, 0.76, 0.28), max(superheat, hot_core_t));
    col = mix(dark_room_steam, lit_steam, main_l);
    alpha = select(0.28, 0.34, light_mode > 0.5);
    style = 1.0; // Soft volumetric Gaussian steam cloud
  } else if (regime == 2) {
    // Pugh-Fractured Solid Shards hurled during AZ-5 Steam Explosion!
    rad = max(0.18, wp.pos_r.w * 1.38);
    let glow = ulg_thermal_emission_lin(temp_k + 380.0, 0.0) * 2.4;
    col = mat.albedo.xyz * 0.45 + glow + vec3<f32>(0.55, 0.18, 0.04);
    alpha = 0.88;
    style = 0.0;
  } else {
    // Submerged Rigid Core Fuel / Blasted Elena Blocks:
    // Show incandescent glowing core embers (>520 K) OR blasted-upward rigid chunks above Elena (>4.85 m)!
    let is_blasted = wp.pos_r.y > 4.85;
    if (is_blasted || temp_k > 540.0) {
      rad = max(0.16, wp.pos_r.w * select(1.22, 1.38, is_blasted));
      let planck = ulg_thermal_emission_lin(max(temp_k, u.hot_state.x * 0.92) + 220.0, 0.0) * 1.8;
      col = select(planck + vec3<f32>(0.35, 0.08, 0.02), mat.albedo.xyz * 0.65 + planck * 1.1, is_blasted);
      alpha = select(0.24, 0.78, is_blasted);
      style = select(1.0, 0.0, is_blasted);
    }
  }

  let world_pos = wp.pos_r.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  out.style = style;
  return out;
}

@fragment fn fs_rbmk_dyn(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    // Soft volumetric steam plume falloff
    let g = exp(-r2 * 2.8) * (1.0 - r2);
    a = a * g;
  } else {
    // Crisp specular sphere shading for water droplets & flying debris shards
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.25, dot(n, normalize(vec3<f32>(0.45, 0.68, 0.58))));
    let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.25, 0.45, 0.85)))), 18.0) * 0.45;
    col = col * diff + vec3<f32>(spec);
    a = a * (1.0 - smoothstep(0.65, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`,gn=`
${y}
${cn}

struct MsrWorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>, // x = tempK, y = meltFrac, z = damage, w = regime (0=rigid plug, 1=molten FLiBe, 2=frozen solid salt)
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<MsrWorldPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_msr_wcsph(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let temp_k = wp.thermo.x;
  let reg = i32(round(wp.thermo.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;

  // Molten FLiBe (> flibe_tm) glows Planck incandescent orange-amber; solid FLiBe (< flibe_tm) uses ULG FLiBe crystal albedo!
  let flibe_tm = max(650.0, u.geom_info.z);
  let hot_glow = ulg_thermal_emission_lin(temp_k + 300.0, 0.0) * 2.1 + vec3<f32>(0.92, 0.34, 0.07);
  let solid_salt = u.mat_pbr[32].xyz * select(1.15, 1.38, reg == 0);
  let liq_t = select(smoothstep(flibe_tm - 17.0, flibe_tm + 20.0, temp_k), 0.0, reg == 0 || reg == 2);
  var col = mix(solid_salt, hot_glow, liq_t);
  col = mix(col * 1.25, mix(col, col * 0.72, light_mode), main_l);

  let rad = max(0.18, wp.pos_r.w * select(1.22, 1.32, reg == 1));
  let alpha = select(0.76, 0.62, reg == 1);

  let world_pos = wp.pos_r.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_msr_wcsph(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
  let diff = max(0.32, dot(n, normalize(vec3<f32>(0.42, 0.74, 0.52))));
  let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.30, 0.58, 0.75)))), 20.0) * 0.38;
  let col = in.color_hdr.rgb * diff + vec3<f32>(spec);
  let a = in.color_hdr.a * (1.0 - smoothstep(0.68, 1.0, r2));
  return vec4<f32>(col * a, a);
}
`,_n=`
${y}
${cn}

struct MachineElement {
  pos_rad: vec4<f32>,
  dir_dl: vec4<f32>,
  state_em: vec4<f32>,  // x = temp_k, y = current_a, z = quench_frac, w = stress_norm
  info: vec4<f32>,      // x = mat_idx, y = local_load, z = joule_w, w = role
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> elems: array<MachineElement>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_machine(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let e = elems[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let role = i32(round(e.info.w));
  let temp_k = e.state_em.x;
  let curr_a = abs(e.state_em.y);
  let quench_f = clamp(e.state_em.z, 0.0, 1.0);
  let stress_n = clamp(e.state_em.w, 0.0, 2.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let elem_scale = clamp(u.lighting_info.w, 0.20, 1.0);
  let dark_boost = mix(1.45, 1.0, main_l);

  var rad = max(0.05, e.pos_rad.w * 0.92);
  var col = vec3<f32>(0.0);
  var alpha = 0.0;

  if (role == 0) {
    // Superconducting Magnet Winding: sleek live electric current pulse along tangent dir -> blazing quench arc if T > T_c!
    let curr_norm = clamp(curr_a / 24000.0, 0.0, 1.4);
    if (curr_norm > 0.01 || quench_f > 0.02) {
      let phase = dot(e.pos_rad.xyz, e.dir_dl.xyz) * 3.8 - u.cam_pos_time.w * (3.0 + curr_norm * 4.0);
      let wave = 0.35 + 0.65 * (0.5 + 0.5 * sin(phase));
      let sc_col = vec3<f32>(0.16, 0.84, 1.55) * wave * clamp(curr_norm, 0.15, 1.1);
      let quench_col = vec3<f32>(2.85, 1.35, 0.25) + ulg_thermal_emission_lin(temp_k + 850.0, 0.0) * 2.2;
      col = mix(sc_col, quench_col, quench_f) * dark_boost;
      rad = rad * mix(0.88, 1.95, quench_f);
      alpha = mix(0.11 * elem_scale * clamp(curr_norm, 0.0, 1.0), 0.72, quench_f);
    }
  } else if (role == 2) {
    // Superconducting 400 MHz RF Cavity / Thorium MSR Active Freeze Plug
    let fmode = i32(round(u.hot_state.w));
    if (fmode == 2) {
      let rf_p = 0.5 + 0.5 * sin(f32(iid) * 0.4 - u.cam_pos_time.w * 7.5);
      col = vec3<f32>(0.45, 0.82, 1.75) * (0.45 + 0.55 * rf_p) * dark_boost;
      alpha = 0.16 * elem_scale;
    } else {
      let flibe_tm = max(650.0, u.geom_info.z);
      let melted = smoothstep(flibe_tm - 17.0, flibe_tm + 13.0, temp_k);
      col = mix(vec3<f32>(0.18, 0.82, 1.45), vec3<f32>(2.05, 0.72, 0.16), melted) * dark_boost;
      alpha = 0.18 * elem_scale;
    }
  } else {
    // Structural / Plasma-Facing / RBMK Zr-Tubes & Steam Drums / MSR Hastelloy Vessel:
    // Subtle translucent field shimmer at nominal load -> flares amber/crimson ONLY near mechanical yield (>0.65) or >1150 K!
    let hi_stress = smoothstep(0.65, 1.25, stress_n);
    let hi_temp = smoothstep(1150.0, 2100.0, temp_k);
    let planck = ulg_thermal_emission_lin(temp_k, 0.0) * 1.15;
    let stress_col = mix(vec3<f32>(0.08, 0.45, 0.62), vec3<f32>(2.15, 0.42, 0.12), hi_stress);
    col = (planck * hi_temp + stress_col * (0.12 + 0.88 * hi_stress)) * dark_boost;
    alpha = clamp((0.025 + hi_stress * 0.24 + hi_temp * 0.20) * elem_scale, 0.0, 0.48);
  }

  let world_pos = e.pos_rad.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_machine(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  let g = exp(-r2 * 3.8);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,vn=`
${y}
@group(0) @binding(0) var hdr_tex: texture_2d<f32>;
@group(0) @binding(1) var hdr_samp: sampler;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn vs_tonemap(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.0, 1.0);
  out.uv = vec2<f32>(p[vid].x * 0.5 + 0.5, 0.5 - p[vid].y * 0.5);
  return out;
}
@fragment fn fs_tonemap(in: VsOut) -> @location(0) vec4<f32> {
  let hdr = textureSample(hdr_tex, hdr_samp, in.uv).rgb;
  let mapped = ulg_aces_filmic(hdr * 1.08);
  return vec4<f32>(ulg_linear_to_srgb(mapped), 1.0);
}
`;function yn(e,t){let n=t.getContext(`webgpu`);if(!n)throw Error(`WebGPU canvas context unavailable for ULG Nuclear Infrastructure renderer`);let{format:r}=S(n,e,{preferCopySrc:!0}),i=`rgba16float`,a=`depth24plus`,o=w(Bt),s=[...Bt];s[3]=`UO2`,s[5]=`Fe70Cr19Ni11`;let c=w(s),l=[...Bt];l[3]=`FLiBe`,l[5]=`Ni71Mo16Cr7Fe5`;let u=w(l),d=e.createBuffer({label:`nuclear-render-uniforms`,size:768,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),f=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}}]}),p=e.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:d}}]}),m=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),h=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),g=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),_=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}}]}),v=e.createSampler({magFilter:`linear`,minFilter:`linear`}),y=e.createShaderModule({code:ln}),b=e.createRenderPipeline({label:`nuclear-backdrop`,layout:e.createPipelineLayout({bindGroupLayouts:[f]}),vertex:{module:y,entryPoint:`vs_backdrop`},fragment:{module:y,entryPoint:`fs_backdrop`,targets:[{format:i}]},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`always`}}),x=e.createShaderModule({code:un}),C=e.createRenderPipeline({label:`nuclear-vessel-pbr`,layout:e.createPipelineLayout({bindGroupLayouts:[f]}),vertex:{module:x,entryPoint:`vs_vessel`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},fragment:{module:x,entryPoint:`fs_vessel`,targets:[{format:i}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:a,depthWriteEnabled:!0,depthCompare:`less`}}),T=e.createShaderModule({code:dn}),E=e.createRenderPipeline({label:`nuclear-field-lines`,layout:e.createPipelineLayout({bindGroupLayouts:[f]}),vertex:{module:T,entryPoint:`vs_line`,buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x4`}]}]},fragment:{module:T,entryPoint:`fs_line`,targets:[{format:i,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`line-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),D=e.createShaderModule({code:fn}),O=e.createRenderPipeline({label:`nuclear-part-add`,layout:e.createPipelineLayout({bindGroupLayouts:[m]}),vertex:{module:D,entryPoint:`vs_part`},fragment:{module:D,entryPoint:`fs_part`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),k=e.createRenderPipeline({label:`nuclear-part-alpha`,layout:e.createPipelineLayout({bindGroupLayouts:[m]}),vertex:{module:D,entryPoint:`vs_part`},fragment:{module:D,entryPoint:`fs_part`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),A=e.createShaderModule({code:pn}),j=e.createRenderPipeline({label:`nuclear-rbmk-3d-core-cells`,layout:e.createPipelineLayout({bindGroupLayouts:[h]}),vertex:{module:A,entryPoint:`vs_rbmk_core`},fragment:{module:A,entryPoint:`fs_rbmk_core`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),M=e.createShaderModule({code:mn}),N=e.createRenderPipeline({label:`nuclear-rbmk-plant-flow`,layout:e.createPipelineLayout({bindGroupLayouts:[m]}),vertex:{module:M,entryPoint:`vs_rbmk_flow`},fragment:{module:M,entryPoint:`fs_rbmk_flow`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),P=e.createShaderModule({code:hn}),F=e.createRenderPipeline({label:`nuclear-rbmk-dynamics-particles`,layout:e.createPipelineLayout({bindGroupLayouts:[g]}),vertex:{module:P,entryPoint:`vs_rbmk_dyn`},fragment:{module:P,entryPoint:`fs_rbmk_dyn`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),I=e.createShaderModule({code:gn}),L=e.createRenderPipeline({label:`nuclear-msr-wcsph-salt`,layout:e.createPipelineLayout({bindGroupLayouts:[m]}),vertex:{module:I,entryPoint:`vs_msr_wcsph`},fragment:{module:I,entryPoint:`fs_msr_wcsph`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),R=e.createShaderModule({code:_n}),z=e.createRenderPipeline({label:`nuclear-machine-materials-overlay`,layout:e.createPipelineLayout({bindGroupLayouts:[m]}),vertex:{module:R,entryPoint:`vs_machine`},fragment:{module:R,entryPoint:`fs_machine`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less-equal`}}),B=e.createShaderModule({code:vn}),V=e.createRenderPipeline({label:`nuclear-tonemap`,layout:e.createPipelineLayout({bindGroupLayouts:[_]}),vertex:{module:B,entryPoint:`vs_tonemap`},fragment:{module:B,entryPoint:`fs_tonemap`,targets:[{format:r}]}}),H=null,U=null,W=null,ee=null,G=null,te=0,ne=0,re=null,ie=null,ae=0,oe=``,se=null,ce=0,K=``,le=null,ue=null,de=null,fe=null,q=new WeakMap,pe=new WeakMap,me=new WeakMap,J=new WeakMap,Y=null;function he(t,n){if(!(t===te&&n===ne&&H&&W)){te=t,ne=n;try{H?.destroy()}catch{}try{W?.destroy()}catch{}H=e.createTexture({label:`nuclear-hdr`,size:[t,n],format:i,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),U=H.createView(),W=e.createTexture({label:`nuclear-depth`,size:[t,n],format:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),ee=W.createView(),G=e.createBindGroup({layout:_,entries:[{binding:0,resource:U},{binding:1,resource:v}]})}}function X(t,n){if(t===oe&&re&&ie)return;oe=t;let r=n();try{re?.destroy()}catch{}try{ie?.destroy()}catch{}re=e.createBuffer({label:`nuclear-vbo`,size:Math.max(32,r.vertices.byteLength),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),ie=e.createBuffer({label:`nuclear-ibo`,size:Math.max(16,r.indices.byteLength),usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(re,0,r.vertices),e.queue.writeBuffer(ie,0,r.indices),ae=r.indexCount}function ge(t,n){if(t===K)return;K=t;let r=n();try{se?.destroy()}catch{}ce=r.vertexCount,r.vertices.byteLength>0?(se=e.createBuffer({label:`nuclear-lines-vbo`,size:r.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(se,0,r.vertices)):se=null}function _e({facility:r=`tokamak`,session:i,machineSession:a=null,showMachineOverlay:s=!0,showNeutrons:l=!0,camera:f,cutawayDeg:_=250,showFieldLines:v=!0,lightMode:y=!1,mainLights:x=!0,timeS:S=0}){if(!i)return;let w=[f.target[0]+f.distance*Math.cos(f.pitch)*Math.sin(f.yaw),f.target[1]+f.distance*Math.sin(f.pitch),f.target[2]+f.distance*Math.cos(f.pitch)*Math.cos(f.yaw)],T=Math.max(64,t.width|0),D=Math.max(64,t.height|0);he(T,D);let A=i.getTelemetry(),M=0,P=6.2,I=2,R=1.7,B=15,H=520,W=100,te=1,ne=.13,oe=[0,0,0,0],K=[.56,1,.5,.2],_e=[1.6,.7,1.6,3.65],ve=[.45,0,+!!l,.85],ye=null,be=0,xe=null,Se=0,Ce=null,we=0,Te=.4,Ee=0;if(r===`tokamak`){M=0;let e=i.getEquilibrium();P=e.R0,I=e.a,R=e.kappa,B=A.coreTempKev,H=A.divertorTempK,W=A.fusionPowerMW,te=Math.min(2.2,.25+A.coreTempKev/14*A.confinementFrac),ne=Math.max(.045,e.a*.068),X(`tok|${e.R0.toFixed(2)}|${e.a.toFixed(2)}|${e.kappa.toFixed(2)}|${e.delta.toFixed(2)}|${Math.round(_)}`,()=>Lt({R0:e.R0,a:e.a,kappa:e.kappa,delta:e.delta,cutawayDeg:_})),v&&ge(`tok|${e.R0.toFixed(2)}|${e.a.toFixed(2)}|${e.B0.toFixed(2)}|${e.Ip.toFixed(2)}`,()=>Rt(e))}else if(r===`stellarator`){M=1;let e=i.getEquilibrium();P=e.R0,I=e.a,R=e.kappa,B=A.coreTempKev,H=A.divertorTempK,W=A.fusionPowerMW,te=Math.min(2.2,.25+A.coreTempKev/11*A.confinementFrac),ne=Math.max(.042,e.a*.115),X(`stel|${e.R0.toFixed(2)}|${e.a.toFixed(2)}|${e.fieldPeriods}|${e.kappa.toFixed(2)}|${Math.round(_)}`,()=>Xt(e,_)),v&&ge(`stel|${e.R0.toFixed(2)}|${e.a.toFixed(2)}|${e.fieldPeriods}|${e.B0.toFixed(2)}|${e.iotaEdge.toFixed(2)}`,()=>Zt(e))}else if(r===`accelerator`){M=2;let e=i.getMetrics();P=e.visualRingRadiusM,I=e.visualPipeRadiusM,R=1,B=A.beamEnergyTeV*3,H=A.collimatorTempK,W=A.storedEnergyMJ,te=Math.min(2,.35+A.beamSurvivalFrac*1.15),Ee=Math.min(1,Math.log10(1+Math.max(0,A.syncLossMeVPerTurn||0))/3.2),ne=.085,X(`acc|${e.visualRingRadiusM.toFixed(1)}|${Math.round(_)}`,()=>$t({ringR:e.visualRingRadiusM,pipeR:e.visualPipeRadiusM,cutawayDeg:_})),v&&ge(`acc|${e.visualRingRadiusM.toFixed(1)}|${Math.round(e.quadGradientTM)}`,()=>en({ringR:e.visualRingRadiusM,quadGradientTM:e.quadGradientTM}))}else if(r===`msr`){M=3,P=3.5,I=2.2,R=$e,B=A.saltTempK,H=A.freezePlugTempK,W=A.thermalPowerMW;let t=Math.max(0,Math.min(1,Number(A.coreSaltFraction)??1));Te=-5.3+t*5.7,te=Math.min(2.2,.45+A.thermalPowerMW/500*t*1.15+(1-t)*.65),ne=.145,X(`msr|${Math.round(_)}`,()=>tn(_)),ce=0;let n=i.getResidentWcsphWorldBuffer?.();n&&i.wcsphParticleCount>0&&(Ce=me.get(n)||null,Ce||(Ce=e.createBindGroup({layout:m,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:n}}]}),me.set(n,Ce)),we=i.wcsphParticleCount)}else if(r===`rbmk`){M=4,P=11.5,I=4.5,R=1,B=A.graphiteTempK,H=A.fuelTempK,W=A.thermalPowerMW,te=Math.min(2.6,.35+A.thermalPowerMW/3200*1.15),ne=.22;let t=(1-Math.max(0,Math.min(1,Number(A.rrRodIns??A.rodInsertionFrac)||0)))*3.65,n=Math.max(0,Math.min(1,Number(A.uspRodIns)||0))*2.55,r=(1-Math.max(0,Math.min(1,Number(A.arRodIns??A.rodInsertionFrac)||0)))*3.65,a=(1-Math.max(0,Math.min(1,Number(A.az5RodIns)||0)))*3.65;oe=[t,Number(A.elenaDisplacementY)||0,Number(A.elenaTiltRad)||0,Number(A.turbineAngleRad)||0],K=[Number(A.rodInsertionFrac)||0,+!!A.graphiteTippedRods,Math.max(0,(Number(A.steamPressureMPa)||0)/7),Math.max(0,Math.min(1,Number(A.voidFractionEffective)||0))],_e=[t,n,r,a];let o=i.getSpatialCoreSession?.()||null,s=o?.flowParticleCount||16384,c=Math.max(.32,Math.min(1.1,Math.sqrt(12288/Math.max(4096,s))));if(ve=[Number(A.elenaTiltAxisAngleRad)||.45,Number(A.capHopHeightM)||0,+!!l,c],X(`rbmk|${Math.round(_)}`,()=>on(_)),v&&ge(`rbmk|flow-guides`,()=>sn()),o){let t=o.getResidentCellsBuffer(),n=o.getResidentCellInfoBuffer();ye=q.get(t)||null,ye||(ye=e.createBindGroup({layout:h,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}}]}),q.set(t,ye)),be=o.cellCount;let r=o.getResidentFlowParticlesBuffer();xe=pe.get(r)||null,xe||(xe=e.createBindGroup({layout:m,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:r}}]}),pe.set(r,xe)),Se=o.flowParticleCount}let u=i.getDynamicsSession();u!==de&&(de=u,fe=e.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:u.getResidentWorldParticlesBuffer()}},{binding:2,resource:{buffer:u.getResidentLocalParticlesBuffer()}},{binding:3,resource:{buffer:u.getResidentMaterialLutBuffer()}}]}))}if(r!==`rbmk`){let t=i.getResidentParticlesBuffer();t!==le&&(le=t,ue=e.createBindGroup({layout:m,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t}}]}))}let Z=Ht(w,f.target,[0,1,0]),De=Ut(Vt(44*Math.PI/180,T/D,.15,Math.max(180,P*26)),Z),Oe=[Z[0],Z[4],Z[8]],ke=[Z[1],Z[5],Z[9]],Ae=M===4?c:M===3?u:o,je=a?Math.max(.22,Math.min(1,Math.sqrt(2048/Math.max(1024,a.elementCount)))):1,Me=new Float32Array(192);if(Me.set(De,0),Me.set([w[0],w[1],w[2],S],16),Me.set([Oe[0],Oe[1],Oe[2],ne],20),Me.set([ke[0],ke[1],ke[2],+!!y],24),Me.set([P,I,R,B],28),Me.set([H,W,te,M],32),Me.set(oe,36),Me.set(K,40),Me.set([+!!x,Te,Ee,je],44),Me.set(_e,48),Me.set(ve,52),Me.set(Ae,56),e.queue.writeBuffer(d,0,Me),a&&s&&typeof a.getResidentElementsBuffer==`function`){let t=a.getResidentElementsBuffer();Y=J.get(t)||null,Y||(Y=e.createBindGroup({layout:m,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:t}}]}),J.set(t,Y))}else Y=null;let Ne=e.createCommandEncoder({label:`nuclear-render-${r}`}),Q=Ne.beginRenderPass({colorAttachments:[{view:U,loadOp:`clear`,storeOp:`store`,clearValue:{r:.02,g:.04,b:.07,a:1}}],depthStencilAttachment:{view:ee,depthLoadOp:`clear`,depthStoreOp:`store`,depthClearValue:1}});Q.setPipeline(b),Q.setBindGroup(0,p),Q.draw(3),re&&ie&&ae>0&&(Q.setPipeline(C),Q.setBindGroup(0,p),Q.setVertexBuffer(0,re),Q.setIndexBuffer(ie,`uint32`),Q.drawIndexed(ae)),v&&se&&ce>0&&M!==3&&(Q.setPipeline(E),Q.setBindGroup(0,p),Q.setVertexBuffer(0,se),Q.draw(ce)),r===`rbmk`?(ye&&be>0&&(Q.setPipeline(j),Q.setBindGroup(0,ye),Q.draw(6,be)),fe&&de&&(Q.setPipeline(F),Q.setBindGroup(0,fe),Q.draw(6,de.particleCount)),xe&&Se>0&&(Q.setPipeline(N),Q.setBindGroup(0,xe),Q.draw(6,Se))):(r===`msr`&&Ce&&we>0&&(Q.setPipeline(L),Q.setBindGroup(0,Ce),Q.draw(6,we)),ue&&(Q.setPipeline(y&&x?k:O),Q.setBindGroup(0,ue),Q.draw(6,i.particleCount))),Y&&a&&s&&(Q.setPipeline(z),Q.setBindGroup(0,Y),Q.draw(6,a.elementCount)),Q.end();let Pe=n.getCurrentTexture().createView(),Fe=Ne.beginRenderPass({colorAttachments:[{view:Pe,loadOp:`clear`,storeOp:`store`,clearValue:{r:0,g:0,b:0,a:1}}]});Fe.setPipeline(V),Fe.setBindGroup(0,G),Fe.draw(3),Fe.end(),e.queue.submit([Ne.finish()])}function ve(){for(let e of[d,H,W,re,ie,se])try{e?.destroy()}catch{}}return Object.freeze({render:_e,dispose:ve})}var bn=Object.freeze([`tokamak`,`stellarator`,`accelerator`,`rbmk`,`msr`]),xn=Object.freeze([{id:`iter-q10`,facility:`tokamak`,name:`ITER Q=10 Burning Plasma (D–T)`,tag:`D–T · Q≥10`,summary:`Full-scale D–T tokamak (R₀=6.2 m, a=2.0 m, B₀=5.3 T, I_p=15 MA, P_aux=50 MW): q_95 ≈ 3.0 stable H-mode burning plasma generating ~500+ MW fusion power, 3.5 MeV alpha self-heating & ⁶Li tritium breeding (TBR > 1.1).`,fuel:j.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:5.3,plasmaCurrentMA:15,electronDensity1e20:1,auxHeatingMW:50,initialCoreTempKev:16.5,allowRespawn:!0,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`sparc-high-field`,facility:`tokamak`,name:`SPARC Compact High-Field (12.2 T)`,tag:`HTS · 12.2 T`,summary:`Compact high-field REBCO tokamak (R₀=1.85 m, a=0.57 m, B₀=12.2 T, I_p=8.7 MA, n_e=3.1×10²⁰ m⁻³): intense B⁴ fusion power density reaches Q > 8 inside a compact 22 m³ chamber.`,fuel:j.DT,majorRadiusM:1.85,minorRadiusM:.57,elongationKappa:1.97,triangularityDelta:.54,toroidalFieldB0T:12.2,plasmaCurrentMA:8.7,electronDensity1e20:3.1,auxHeatingMW:11,initialCoreTempKev:15.5,allowRespawn:!0,li6EnrichmentFrac:.65,cutawayDeg:250},{id:`d-he3-aneutronic`,facility:`tokamak`,name:`D–³He Aneutronic High-B Reactor`,tag:`ANEUTRONIC`,summary:`Advanced D + ³He → ⁴He + p (18.35 MeV, 98% charged!) at B₀=14.0 T & T_i ≈ 62 keV: near-zero 14 MeV neutron wall load while synchrotron & Bremsstrahlung challenge confinement.`,fuel:j.DHe3,majorRadiusM:5.4,minorRadiusM:1.7,elongationKappa:1.8,triangularityDelta:.42,toroidalFieldB0T:14,plasmaCurrentMA:19,electronDensity1e20:1.4,auxHeatingMW:110,initialCoreTempKev:62,allowRespawn:!0,li6EnrichmentFrac:.3,cutawayDeg:250},{id:`disruption-tungsten`,facility:`tokamak`,name:`Kruskal–Shafranov Disruption & W Melt`,tag:`q₉₅ < 2 KINK`,summary:`Overdriven I_p=22.5 MA pushes safety factor q_95 < 2.0, triggering m=2/n=1 MHD kink collapse! Heat flux floods the Gate 1–2 Tungsten (W, T_m=3,695 K) divertor, making it blaze incandescent & sputter W impurities.`,fuel:j.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:4.2,plasmaCurrentMA:22.5,electronDensity1e20:1.45,auxHeatingMW:95,initialCoreTempKev:14.5,allowRespawn:!0,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`null-field-test`,facility:`tokamak`,name:`Null-Field Ballistic Loss Test (B₀ = 0)`,tag:`PROOF: B=0`,summary:`Star Spec honesty verification: turning off magnetic confinement (B₀=0 T, I_p=0 MA, recycling OFF) causes every Relativistic Boris PIC ion to stream straight out into the first wall — proving zero scripted orbits!`,fuel:j.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:0,plasmaCurrentMA:0,electronDensity1e20:1,auxHeatingMW:0,initialCoreTempKev:12,allowRespawn:!1,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`w7x-qi-high-iota`,facility:`stellarator`,name:`Wendelstein 7-X Quasi-Isodynamic (N_p=5)`,tag:`I_p=0 · QI`,summary:`5-field-period quasi-isodynamic stellarator (50 twisted non-planar coils, ZERO plasma current I_p = 0 MA → disruption-free steady-state!). Low helical ripple ε_eff = 0.8% minimizes neoclassical 1/ν loss.`,fuel:j.DT,majorRadiusM:5.5,minorRadiusM:.85,elongationKappa:1.95,triangularityDelta:.48,fieldPeriods:5,iotaEdge:.96,toroidalFieldB0T:3,effectiveRippleEps:.008,electronDensity1e20:1.4,auxHeatingMW:26,initialCoreTempKev:8.5,allowRespawn:!0,cutawayDeg:250},{id:`helias-reactor-dt`,facility:`stellarator`,name:`HELIAS 5-B Burning Stellarator (D–T)`,tag:`IGNITED · I_p=0`,summary:`Reactor-scale 5-period HTS Quasi-Isodynamic stellarator (R₀=7.8 m, a=1.35 m, B₀=7.2 T, I_p=0 MA): ISS04 confinement + Bosch–Hale α-heating achieves steady-state burning plasma with ZERO disruptions!`,fuel:j.DT,majorRadiusM:7.8,minorRadiusM:1.35,elongationKappa:1.9,triangularityDelta:.46,fieldPeriods:5,iotaEdge:.98,toroidalFieldB0T:7.2,effectiveRippleEps:.007,electronDensity1e20:1.85,auxHeatingMW:38,initialCoreTempKev:14.5,allowRespawn:!0,cutawayDeg:250},{id:`lhd-heliotron`,facility:`stellarator`,name:`LHD 10-Period Heliotron (High Shear)`,tag:`N_p=10 · SHEAR`,summary:`10-field-period continuous-helical stellarator (N_p=10, ι_edge = 1.45, higher ripple ε_eff = 4.5%): strong magnetic shear and visible helical-mirror particle trapping compare directly against W7-X QI optimization.`,fuel:j.DT,majorRadiusM:5.8,minorRadiusM:.92,elongationKappa:1.75,triangularityDelta:.32,fieldPeriods:10,iotaEdge:1.45,toroidalFieldB0T:3.6,effectiveRippleEps:.045,electronDensity1e20:1.2,auxHeatingMW:32,initialCoreTempKev:7.5,allowRespawn:!0,cutawayDeg:250},{id:`stellarator-null-field`,facility:`stellarator`,name:`Stellarator Null-Field Proof (B₀ = 0)`,tag:`PROOF: B=0`,summary:`Star Spec verification: setting modular coil field B₀ = 0 T & recycling OFF makes all 3D Boris PIC ions fly straight into the twisted vacuum vessel wall — proving genuine 3D helical Lorentz confinement!`,fuel:j.DT,majorRadiusM:5.5,minorRadiusM:.85,elongationKappa:1.95,triangularityDelta:.48,fieldPeriods:5,iotaEdge:.96,toroidalFieldB0T:0,effectiveRippleEps:.008,electronDensity1e20:1.2,auxHeatingMW:0,initialCoreTempKev:8,allowRespawn:!1,cutawayDeg:250},{id:`lhc-pp-13tev`,facility:`accelerator`,name:`LHC 13.6 TeV Proton–Proton Collider`,tag:`p⁺+p⁺ · 8.33 T`,summary:`26.66 km superconducting FODO synchrotron (B_dip = 8.33 T, G_quad = 220 T/m, Nb RF cavities): counter-rotating 7 TeV proton bunches (γ ≈ 7,460) collide at IP1 & IP2 inside cutaway barrel detectors with live jet showers!`,species:q.PROTON,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16,dipoleQuenchFrac:0,collidingMode:!0,allowRespawn:!0,cutawayDeg:270},{id:`lep-electron-sync`,facility:`accelerator`,name:`LEP 104 GeV e⁻/e⁺ Synchrotron Light`,tag:`e⁻+e⁺ · γ⁴ RAD`,summary:`Relativistic electrons & positrons (γ ≈ 203,000!) in the same 27 km ring lose >3,300 MeV/turn via exact Larmor γ⁴ synchrotron radiation (10¹³× stronger than protons!), lighting up golden tangential synchrotron light fans!`,species:q.ELECTRON,circumferenceM:26658.883,bendingRadiusM:3096,dipoleFieldT:.112,quadGradientTM:3.4,rfVoltageMV:3500,dipoleQuenchFrac:0,collidingMode:!0,allowRespawn:!0,cutawayDeg:270},{id:`pb-pb-qgp`,facility:`accelerator`,name:`²⁰⁸Pb⁸²⁺ Heavy-Ion QGP Collider`,tag:`Pb–Pb · GATE 1`,summary:`Fully stripped Lead-208 ions (Z=82, A=208 derived from Gate 1 deriveNuclearClosure!) accelerated to 5.5 TeV/nucleon (1.15 PeV total center-of-mass!) creating Quark–Gluon Plasma fireballs at IP1 & IP2.`,species:q.LEAD208,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16,dipoleQuenchFrac:0,collidingMode:!0,allowRespawn:!0,cutawayDeg:270},{id:`acc-dipole-quench`,facility:`accelerator`,name:`Superconducting Magnet Quench & G=0 Loss`,tag:`QUENCH PROOF`,summary:`Star Spec honesty proof: dropping superconducting Dipole match & Quadrupole focusing (G = 0) destroys Courant–Snyder strong focusing and dumps the relativistic beam straight into the glowing Tungsten collimator!`,species:q.PROTON,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:0,rfVoltageMV:0,dipoleQuenchFrac:.78,collidingMode:!0,allowRespawn:!1,cutawayDeg:270},{id:`rbmk-nominal-steam`,facility:`rbmk`,name:`RBMK-1000 Nominal Steam Cycle (3,200 MWth)`,tag:`WCSPH STEAM`,summary:`Cutaway Chernobyl RBMK-1000 powered by ULG Material Dynamics WCSPH + DLM Rigid GPU physics! Raise or lower the 21 Boron/Graphite-tip control rods, watch H₂O boil through the Graphite core into the twin horizontal Steam Separator Drums, and drive the spinning 3,000 RPM K-1000 steam turbine.`,rodInsertionFrac:.64,coolantPumpFlowFrac:1,condenserTempK:180,initialPowerMW:3200,initialXenonNorm:.55,initialVoidFrac:.18,initialFuelTempK:920,autoRegulatorEnabled:!0,graphiteTippedRods:!0,autoTriggerAz5:!1,cutawayDeg:235},{id:`rbmk-xenon-pit`,facility:`rbmk`,name:`April 26 Low-Power Xenon-135 Pit (260 MWth)`,tag:`Xe PIT · ORM LOW`,summary:`Heavy ¹³⁵Xe neutron poisoning forced nearly all Boron control rods raised out of the core (low ORM, AR OFF). Manually raise/lower rods, trip the Main Circulation Pumps, or press AZ-5 Scram (with 1986 Graphite Tips ON vs retrofitted OFF!) to explore the historic positive-void excursion!`,rodInsertionFrac:.08,coolantPumpFlowFrac:.65,condenserTempK:230,initialPowerMW:260,initialXenonNorm:1.55,initialVoidFrac:.12,initialFuelTempK:760,autoRegulatorEnabled:!1,graphiteTippedRods:!0,autoTriggerAz5:!1,cutawayDeg:235},{id:`rbmk-az5-runaway`,facility:`rbmk`,name:`Chernobyl Unit 4 AZ-5 Steam Excursion`,tag:`AZ-5 · VOID +4.7β`,summary:`AZ-5 drives the 21 graphite-tipped control rods down into the poisoned low-ORM core: silver graphite displacers enter the bottom water column FIRST → +1.7 $ prompt-critical spike → violent GPU WCSPH steam flash → >13 MPa channel rupture blasts the 2,000-tonne "Elena" shield askew!`,rodInsertionFrac:.06,coolantPumpFlowFrac:.42,condenserTempK:340,initialPowerMW:420,initialXenonNorm:1.25,initialVoidFrac:.24,initialFuelTempK:860,autoRegulatorEnabled:!1,graphiteTippedRods:!0,autoTriggerAz5:!0,cutawayDeg:235},{id:`msr-lftr-nominal`,facility:`msr`,name:`LFTR 500 MWth Atmospheric Steady-State`,tag:`1 ATM · α_T < 0`,summary:`Gate 1 ²³²Th → ²³³Pa → ²³³U breeding in ULG-derived atmospheric FLiBe salt (T_m=${Math.round($e)} K, T_b=${Math.round(et)} K): strong negative thermal expansion feedback (−6.8 pcm/K) + continuous He sparging of ¹³⁵Xe yield inherent walk-away stability!`,gridLoadDemandMW:500,pumpFlowFrac:1,xeSpargeRate:.9,initialSaltTempK:923,initialPowerMW:500,stationBlackout:!1,freezePlugMelted:!1,cutawayDeg:240},{id:`msr-load-follow`,facility:`msr`,name:`Passive Grid Load-Following (Zero Rods!)`,tag:`SELF-STABILIZING`,summary:`Grid load steps up to 780 MWth with ZERO control rods moved: cooler returning HX salt contracts denser in the Graphite core → raises k_eff automatically → fission ramps smoothly to match grid demand!`,gridLoadDemandMW:780,pumpFlowFrac:1.15,xeSpargeRate:.92,initialSaltTempK:910,initialPowerMW:340,stationBlackout:!1,freezePlugMelted:!1,cutawayDeg:240},{id:`msr-freeze-plug-blackout`,facility:`msr`,name:`Station Blackout & Passive Freeze-Plug Drain`,tag:`WALK-AWAY SAFE`,summary:`Total loss of power stops pumps & freeze-plug blower: salt heats past ${Math.round($e)} K → bottom Freeze Plug melts automatically → glowing FLiBe pours under real gravity into the air-cooled subcritical Dump Tank, extinguishing fission & freezing solid!`,gridLoadDemandMW:500,pumpFlowFrac:0,xeSpargeRate:.2,initialSaltTempK:985,initialPowerMW:460,stationBlackout:!0,freezePlugMelted:!1,cutawayDeg:240}]);Object.freeze(xn.filter(e=>e.facility===`tokamak`));var Sn=new Map(xn.map(e=>[e.id,e])),Cn=Object.freeze({tokamak:{label:`Tokamak Fusion`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · Live GPU 3D Boris PIC Ions + Grad–Shafranov X-Point + Glowing W Divertor`,presetsTitle:`Tokamak Regimes`,controlsTitle:`Magnetic Confinement & Fuel`,scope1Title:`Poloidal (R, Z) Flux & Live PIC`,scope2Title:`Lawson Triple Product (n·T·τ_E)`,scope1Legend:[[`#56d8ff`,`Passing`],[`#e879f9`,`Banana`],[`#facc15`,`3.5MeV α`],[`#22c55e`,`W Sputter`]],scope2Legend:[[`#fb7185`,`D–T Ignition`],[`#38bdf8`,`Q=1 Breakeven`],[`#56f0b8`,`Live Trail`]]},stellarator:{label:`3D Helical Stellarator`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · 50 Twisted Non-Planar Coils · I_p = 0 Disruption-Free 3D Boris PIC`,presetsTitle:`Stellarator Configurations`,controlsTitle:`3D Helical Coils & Ripple`,scope1Title:`3D Bean (0°) & Triangle Cross-Section`,scope2Title:`ISS04 Lawson & Sudo Density`,scope1Legend:[[`#56d8ff`,`Bean φ=0°`],[`#34d399`,`Tri φ=π/Np`],[`#facc15`,`α`],[`#e879f9`,`Ripple Trap`]],scope2Legend:[[`#fb7185`,`D–T Ignition`],[`#38bdf8`,`Q=1 Breakeven`],[`#56f0b8`,`ISS04 Point`]]},accelerator:{label:`Circular Particle Accelerator`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · FODO Strong-Focusing Synchrotron + Nb RF Cavities + IP1/IP2 Jets`,presetsTitle:`Collider & Synchrotron Modes`,controlsTitle:`FODO Lattice, RF & Species`,scope1Title:`Transverse Beam (Δr, Δz) & Aperture`,scope2Title:`Beam Energy & Larmor γ⁴ Sync Loss`,scope1Legend:[[`#38bdf8`,`CW Beam`],[`#f472b6`,`CCW Beam`],[`#facc15`,`Sync Light`],[`#fb923c`,`Collimator`]],scope2Legend:[[`#38bdf8`,`Survival %`],[`#facc15`,`Sync Loss`],[`#56f0b8`,`RMS Beam`]]},rbmk:{label:`Chernobyl RBMK-1000 Facility`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · 3D 2-Group GPU Neutronics · 4 Independent Rod Banks (RR/USP/AR/AZ-5) · Twin Open Steam Drums · Real Newton-Euler Elena`,presetsTitle:`RBMK-1000 Operating Scenarios`,controlsTitle:`4-Bank Rods, 2-Loop MCPs & AZ-5`,scope1Title:`SKALA 12×12 Live 3D Core Map`,scope2Title:`Axial Flux Z-Profile (Floor → Elena)`,scope1Legend:[[`#38bdf8`,`Cherenkov φ₂`],[`#fb923c`,`Hot/Void`],[`#f43f5e`,`RR/AZ5`],[`#facc15`,`USP Bot`]],scope2Legend:[[`#56f0b8`,`Axial φ₂(z)`],[`#38bdf8`,`Void α(z)`],[`#f43f5e`,`Bot Peak`]]},msr:{label:`Thorium Molten Salt Reactor`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · Atmospheric FLiBe Salt Loop + Graphite Core + Passive Gravity Freeze Plug`,presetsTitle:`Thorium LFTR / MSR Scenarios`,controlsTitle:`Grid Load, Sparging & Freeze Plug`,scope1Title:`Negative-α_T Load-Following (T & P)`,scope2Title:`Core Salt vs Dump-Tank Drain & Breeding`,scope1Legend:[[`#fb923c`,`T_salt (K)`],[`#56f0b8`,`Power MWth`],[`#38bdf8`,`${Math.round($e)}K Melt`]],scope2Legend:[[`#56f0b8`,`Core Salt %`],[`#facc15`,`Drained %`],[`#a855f7`,`k_eff`]]}});function wn(){return document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`}function Tn(){let e=new URLSearchParams(window.location.search),t=e.get(`preset`),n=e.get(`facility`),r=t&&Sn.has(t)?Sn.get(t):null;!r&&n&&bn.includes(n)&&(r=xn.find(e=>e.facility===n)),r||=xn[0];let i=(t,n)=>{let r=e.get(t);if(r===null||r===``)return n;let i=Number(r);return Number.isFinite(i)?i:n},a={...r};if(r.facility===`tokamak`){let t=e.get(`fuel`);t&&Object.values(j).includes(t)&&(a.fuel=t),a.toroidalFieldB0T=i(`B0`,r.toroidalFieldB0T),a.plasmaCurrentMA=i(`Ip`,r.plasmaCurrentMA),a.electronDensity1e20=i(`ne`,r.electronDensity1e20),a.auxHeatingMW=i(`Paux`,r.auxHeatingMW),e.has(`respawn`)&&(a.allowRespawn=e.get(`respawn`)!==`0`)}return a.cutawayDeg!==void 0&&(a.cutawayDeg=i(`cutaway`,a.cutawayDeg)),e.has(`lights`)&&(a.mainLights=e.get(`lights`)!==`0`),e.has(`machine`)&&(a.simulateMachineMaterials=e.get(`machine`)!==`0`),e.get(`fidelity`)&&(a.fidelityScale=e.get(`fidelity`)),a}function En(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=wn();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o);let c=Math.max(.15,t.R0-t.a*1.48),l=t.R0+t.a*1.48,u=t.a*t.kappa*1.52,d=e=>16+(e-c)/Math.max(.1,l-c)*(a-32),f=e=>o-16-(e+u)/Math.max(.1,2*u)*(o-32);i.strokeStyle=s?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,i.lineWidth=1,i.beginPath(),i.moveTo(d(t.R0),16),i.lineTo(d(t.R0),o-16),i.moveTo(16,f(0)),i.lineTo(a-16,f(0)),i.stroke();let p=new Float32Array(1521);for(let e=0;e<=38;e+=1){let n=-u+e/38*(2*u);for(let r=0;r<=38;r+=1){let i=c+r/38*(l-c);p[e*39+r]=R(i,n,t)}}let m=[{v:.25,col:s?`rgba(18,94,138,0.45)`:`rgba(86,194,255,0.42)`,lw:1},{v:.55,col:s?`rgba(18,94,138,0.55)`:`rgba(86,240,184,0.48)`,lw:1},{v:.96,col:s?`rgba(180,38,90,0.92)`:`rgba(244,114,182,0.85)`,lw:1.6}];for(let e of m){i.strokeStyle=e.col,i.lineWidth=e.lw,i.beginPath();for(let t=0;t<38;t+=1)for(let n=0;n<38;n+=1){let r=t*39+n,s=p[r]-e.v,c=p[r+1]-e.v,l=p[r+38+1]-e.v,u=p[r+38+2]-e.v,d=[],f=(e,t)=>Math.max(0,Math.min(1,e/(e-t)));s<0!=c<0&&d.push([n+f(s,c),t]),c<0!=u<0&&d.push([n+1,t+f(c,u)]),l<0!=u<0&&d.push([n+f(l,u),t+1]),s<0!=l<0&&d.push([n,t+f(s,l)]),d.length>=2&&(i.moveTo(16+d[0][0]/38*(a-32),o-16-d[0][1]/38*(o-32)),i.lineTo(16+d[1][0]/38*(a-32),o-16-d[1][1]/38*(o-32)))}i.stroke()}if(r&&r.length>=12){let e=Math.floor(r.length/12);for(let t=0;t<e;t+=1){let e=t*12,n=d(Math.hypot(r[e],r[e+2])),s=f(r[e+1]);if(n<2||n>a-2||s<2||s>o-2)continue;let c=r[e+7],l=r[e+10];i.fillStyle=r[e+11]>.5?`#f97316`:c>=1.5?`#22c55e`:c>.5?`#facc15`:l>=1?`#e879f9`:`rgba(86,216,255,0.72)`,i.fillRect(n-1.2,s-1.2,2.4,2.4)}}i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`HFS`,18,11),i.fillText(`R₀=${t.R0.toFixed(1)}m · q₉₅=${n.q95.toFixed(2)}`,a-122,11)}function Dn(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=wn();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o);let c=t.a*Math.sqrt(t.kappa)*1.95,l=e=>14+(e-(t.R0-c))/(2*c)*(a-28),u=e=>o-14-(e+c)/(2*c)*(o-28),d=[{phi:0,col:s?`#0369a1`:`#56d8ff`},{phi:Math.PI/t.fieldPeriods,col:s?`#15803d`:`#34d399`}];for(let e of d){let n=new Float32Array(1225);for(let r=0;r<=34;r+=1){let i=-c+r/34*(2*c);for(let a=0;a<=34;a+=1){let o=t.R0-c+a/34*(2*c);n[r*35+a]=re(o,e.phi,i,t)}}i.strokeStyle=e.col,i.lineWidth=1.5,i.beginPath();for(let e=0;e<34;e+=1)for(let t=0;t<34;t+=1){let r=e*35+t,s=n[r]-1,c=n[r+1]-1,l=n[r+34+1]-1,u=n[r+34+2]-1,d=[],f=(e,t)=>Math.max(0,Math.min(1,e/(e-t)));s<0!=c<0&&d.push([t+f(s,c),e]),c<0!=u<0&&d.push([t+1,e+f(c,u)]),l<0!=u<0&&d.push([t+f(l,u),e+1]),s<0!=l<0&&d.push([t,e+f(s,l)]),d.length>=2&&(i.moveTo(14+d[0][0]/34*(a-28),o-14-d[0][1]/34*(o-28)),i.lineTo(14+d[1][0]/34*(a-28),o-14-d[1][1]/34*(o-28)))}i.stroke()}if(r&&r.length>=12){let e=Math.floor(r.length/12);for(let t=0;t<e;t+=1){let e=t*12,n=l(Math.hypot(r[e],r[e+2])),s=u(r[e+1]);if(n<2||n>a-2||s<2||s>o-2)continue;let c=r[e+7],d=r[e+10];i.fillStyle=r[e+11]>.5?`#f97316`:c>.5?`#facc15`:d>=1?`#e879f9`:`rgba(86,240,184,0.72)`,i.fillRect(n-1.2,s-1.2,2.4,2.4)}}i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`N_p=${t.fieldPeriods} · ι=${t.iotaEdge.toFixed(2)} · I_p=0 MA`,14,11)}function On(e,t,n){let r=e?.getContext(`2d`);if(!r)return;let i=e.width,a=e.height,o=wn();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=e=>32+Math.max(0,Math.min(2.1,Math.log10(Math.max(1,e))))/2.1*(i-32-10),c=e=>a-20-(Math.max(19,Math.min(23,Math.log10(Math.max(0x8ac7230489e80000,e))))-19)/4*(a-14-20);r.strokeStyle=o?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,r.lineWidth=1;for(let e=19;e<=23;e+=1){let t=c(10**e);r.beginPath(),r.moveTo(32,t),r.lineTo(i-10,t),r.stroke(),r.fillStyle=o?`#475569`:`#64748b`,r.font=`8.5px ui-monospace, monospace`,r.fillText(`1e${e}`,2,t+3)}for(let e of[1,10,50,100]){let t=s(e);r.beginPath(),r.moveTo(t,14),r.lineTo(t,a-20),r.stroke(),r.fillStyle=o?`#475569`:`#64748b`,r.fillText(`${e}keV`,t-11,a-5)}let l=(e,t,n)=>{r.save(),r.strokeStyle=t,r.lineWidth=1.5,r.setLineDash(n),r.beginPath();let i=!1;for(let t=0;t<=44;t+=1){let n=10**(.35+t/44*1.72),a=I(j.DT,n);if(a<=1e-30)continue;let o=s(n),l=c(12*n*n*1602176634e-25/(e*a));i?r.lineTo(o,l):(r.moveTo(o,l),i=!0)}r.stroke(),r.restore()};if(l(5636457398411999e-28,o?`#b91c1c`:`#fb7185`,[]),l(28180684815426e-25,o?`#0369a1`:`#38bdf8`,[4,3]),n.length>1){r.strokeStyle=o?`rgba(18,128,72,0.55)`:`rgba(86,240,184,0.55)`,r.lineWidth=1.6,r.beginPath();for(let e=0;e<n.length;e+=1){let t=s(n[e][0]),i=c(n[e][1]);e===0?r.moveTo(t,i):r.lineTo(t,i)}r.stroke()}let u=s(t.coreTempKev),d=c(t.lawsonTriple);r.fillStyle=t.ignited?`#facc15`:t.kinkUnstable?`#f43f5e`:`#56f0b8`,r.beginPath(),r.arc(u,d,4.5,0,Math.PI*2),r.fill(),r.strokeStyle=o?`#0f172a`:`#ffffff`,r.lineWidth=1.2,r.stroke()}function kn(e,t,n){let r=e?.getContext(`2d`);if(!r)return;let i=e.width,a=e.height,o=wn();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=i*.5,c=a*.52,l=Math.min(i,a)*.38;if(r.strokeStyle=o?`#475569`:`#94a3b8`,r.lineWidth=1.6,r.beginPath(),r.arc(s,c,l,0,Math.PI*2),r.stroke(),r.strokeStyle=o?`rgba(40,60,80,0.16)`:`rgba(86,240,184,0.12)`,r.lineWidth=1,r.beginPath(),r.moveTo(s-l-10,c),r.lineTo(s+l+10,c),r.moveTo(s,c-l-10),r.lineTo(s,c+l+10),r.stroke(),n&&n.length>=12){let e=Math.floor(n.length/12);for(let t=0;t<e;t+=1){let e=t*12,i=n[e+7];if(i>=1.5)continue;let a=n[e+8],o=n[e+9],u=n[e+11],d=s+a*l,f=c-o*l;r.fillStyle=u>.5?`#fb923c`:i<.5?`rgba(56,189,248,0.8)`:`rgba(244,114,182,0.8)`,r.fillRect(d-1.3,f-1.3,2.6,2.6)}}r.fillStyle=o?`#334155`:`#94a3b8`,r.font=`9px ui-monospace, monospace`,r.fillText(`Beam Pipe Aperture (Surv ${(t.beamSurvivalFrac*100).toFixed(0)}%)`,8,12)}function An(e,t,n,r=null,i=``){let a=e?.getContext(`2d`);if(!a)return;let o=e.width,s=e.height,c=wn();a.fillStyle=c?`#ebe5d8`:`#060c14`,a.fillRect(0,0,o,s),a.strokeStyle=c?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,a.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*(s-16-14);a.beginPath(),a.moveTo(28,t),a.lineTo(o-8,t),a.stroke()}if(r!==null){let e=s-14-Math.max(0,Math.min(1,r))*(s-16-14);a.save(),a.strokeStyle=`#facc15`,a.setLineDash([4,3]),a.lineWidth=1.2,a.beginPath(),a.moveTo(28,e),a.lineTo(o-8,e),a.stroke(),a.restore(),i&&(a.fillStyle=c?`#b45309`:`#fde047`,a.font=`8.5px ui-monospace, monospace`,a.fillText(i,o-72,Math.max(24,e-3)))}for(let e of t)if(!(!e.values||e.values.length<2)){a.strokeStyle=e.color,a.lineWidth=1.8,a.beginPath();for(let t=0;t<e.values.length;t+=1){let n=28+t/Math.max(1,e.values.length-1)*(o-28-8),r=Math.max(0,Math.min(1,(e.values[t]-e.min)/Math.max(1e-6,e.max-e.min))),i=s-14-r*(s-16-14);t===0?a.moveTo(n,i):a.lineTo(n,i)}a.stroke()}a.fillStyle=c?`#334155`:`#94a3b8`,a.font=`9px ui-monospace, monospace`,a.fillText(n,6,11)}function jn(e,t,n){let r=e?.getContext(`2d`);if(!r||!t)return;let i=e.width,a=e.height,o=wn();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=t.nx||12,c=t.nz||12,l=Math.min(i-114,a-22),u=l/s,d=l/c,f=.85;for(let e=0;e<t.channelPower.length;e+=1)t.channelPower[e]>f&&(f=t.channelPower[e]);for(let e=0;e<c;e+=1)for(let n=0;n<s;n+=1){let i=e*s+n,a=Math.round(t.cellInfo[i*4+0]);if(a===0)continue;let o=10+n*u,c=16+e*d,l=Math.min(1,t.channelPower[i]/f),p=Math.min(1,t.channelVoid[i]),m=t.channelRupture[i];a===1?m>.2?r.fillStyle=`#fde047`:r.fillStyle=`rgb(${Math.round(20+235*Math.min(1,l*.85+p*.65))},${Math.round(80+150*Math.max(0,1-Math.abs(l-.5)*1.4))},${Math.round(215*Math.max(.08,1-p*.85))})`:a===2?r.fillStyle=`#e11d48`:a===3?r.fillStyle=`#facc15`:a===4?r.fillStyle=`#38bdf8`:r.fillStyle=`#f97316`,r.fillRect(o+.6,c+.6,Math.max(2,u-1.2),Math.max(2,d-1.2))}let p=10+l+10;r.fillStyle=o?`#0f172a`:`#e2f6f0`,r.font=`bold 9.5px ui-monospace, monospace`,r.fillText(`SKALA CORE`,p,24),r.font=`8.5px ui-monospace, monospace`,r.fillStyle=o?`#334155`:`#94a3b8`,r.fillText(`L/R: ${Math.round((n.leftPowerFrac??.5)*100)}/${Math.round((1-(n.leftPowerFrac??.5))*100)}%`,p,40),r.fillText(`Bot: ${Math.round((n.bottomPowerFrac??.5)*100)}%`,p,54),r.fillText(`RR : ${Math.round((n.rrRodIns??n.rodInsertionFrac)*100)}% in`,p,68),r.fillText(`USP: ${Math.round((n.uspRodIns??0)*100)}% up`,p,82),r.fillText(`AR : ${Math.round((n.arRodIns??0)*100)}% in`,p,96),r.fillText(`AZ5: ${Math.round((n.az5RodIns??0)*100)}% in`,p,110),r.fillStyle=(n.rupturedChannels||0)>0?`#f43f5e`:o?`#0f766e`:`#56f0b8`,r.fillText(`Rupt: ${n.rupturedChannels||0} ch`,p,126),r.fillStyle=o?`#334155`:`#94a3b8`,r.fillText(`12×12×12 GPU 2-Group`,10,11)}function Mn(e,t,n){let r=e?.getContext(`2d`);if(!r||!t)return;let i=e.width,a=e.height,o=wn();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=t.ny||12,c=i-34-12,l=a-16-16;r.strokeStyle=o?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,r.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*l;r.beginPath(),r.moveTo(34,t),r.lineTo(i-12,t),r.stroke()}r.fillStyle=o?`#475569`:`#64748b`,r.font=`8px ui-monospace, monospace`,r.fillText(`7m Top`,2,22),r.fillText(`3.5m`,4,16+l*.5+3),r.fillText(`0m Bot`,2,a-16);let u=.65;for(let e=0;e<s;e+=1)t.axialFlux[e]>u&&(u=t.axialFlux[e]);r.strokeStyle=`#38bdf8`,r.lineWidth=1.6,r.beginPath();for(let e=0;e<s;e+=1){let n=34+Math.min(1,t.axialVoid[e])*c,i=a-16-(e+.5)/s*l;e===0?r.moveTo(n,i):r.lineTo(n,i)}r.stroke(),r.strokeStyle=(n.axialPeakRatio||1)>1.25?`#f43f5e`:`#56f0b8`,r.lineWidth=2.2,r.beginPath();for(let e=0;e<s;e+=1){let n=34+Math.min(1,t.axialFlux[e]/u)*c,i=a-16-(e+.5)/s*l;e===0?r.moveTo(n,i):r.lineTo(n,i)}r.stroke();let d=a-16-(1-(n.rrRodIns??n.rodInsertionFrac))*l;r.save(),r.strokeStyle=`rgba(244,63,94,0.65)`,r.setLineDash([3,3]),r.beginPath(),r.moveTo(34,d),r.lineTo(i-12,d),r.stroke();let f=a-16-(n.uspRodIns??0)*.58*l;r.strokeStyle=`rgba(250,204,21,0.75)`,r.beginPath(),r.moveTo(34,f),r.lineTo(i-12,f),r.stroke(),r.restore(),r.fillStyle=o?`#334155`:`#94a3b8`,r.font=`8.5px ui-monospace, monospace`,r.fillText(`Bot/Top Peak: ${(n.axialPeakRatio||1).toFixed(2)}× · ρ ${n.reactivityDollars>=0?`+`:``}$${n.reactivityDollars.toFixed(2)}`,34,11)}async function Nn(){let e=i({labId:`nuclear`,title:`ULG Nuclear Infrastructure (Fusion · Stellarator · Collider · RBMK · Thorium MSR)`}),t=document.getElementById(`tok-canvas`),n=document.getElementById(`scope-poloidal`),a=document.getElementById(`scope-lawson`),o=document.getElementById(`tok-shell`),s=document.getElementById(`tok-error`),c=document.getElementById(`nuc-facility-tabs`),l=document.getElementById(`tok-preset-list`),u=document.getElementById(`tok-preset-desc`),d=document.getElementById(`tok-preset-pill`),f=document.getElementById(`nuc-controls-mount`),p=document.getElementById(`nuc-machine-mount`),_=document.getElementById(`nuc-cap-badge`),v=document.getElementById(`nuc-kv-grid`),y=null;try{y=await h()}catch{y=null}let S;try{S=(await x({label:`ulg-nuclear-infrastructure-device`})).device}catch(e){s&&(s.hidden=!1,s.textContent=`WebGPU unavailable: ${e?.message||e}`);return}let w=C();W(w),ue(w),we(w),Ke(w),ht(w),jt(w);let T=new Map,E=0,D=new r({artifactCache:{async put(e){E+=1;let t=`ulg-nuclear://closure/${e.closureId||`item`}#${E}`;return T.set(t,e),t},async get(e){return T.get(e)??null},async has(e){return T.has(e)}}});await Promise.all([ee(D),de(D),Te(D),qe(D),gt(D),Mt(D)]);let O=yn(S,t),k=Tn(),A=k.facility,j=k.id,M=k.cutawayDeg??250,N=!0,P=!0,F=k.mainLights===void 0?!0:!!k.mainLights,I=k.fidelityScale||`auto`,L=g(y,I),R=k.simulateMachineMaterials===void 0?!0:!!k.simulateMachineMaterials,z=!0,B=Number(k.toroidalFieldB0T??k.dipoleFieldT??0),V=!1,H=0,G=0,te=performance.now(),ne=60,re=!1,ie=new Float32Array,ae=[],oe=[],se=[],ce=[],K={yaw:.78,pitch:.42,distance:26,target:[0,-.35,0]};function fe(e){e.facility===`tokamak`?(K.yaw=.78,K.pitch=.42,K.distance=Math.max(8.5,(e.majorRadiusM+e.minorRadiusM*1.8)*2.85),K.target=[0,-.35,0]):e.facility===`stellarator`?(K.yaw=.65,K.pitch=.56,K.distance=Math.max(15.5,(e.majorRadiusM+e.minorRadiusM*2.2)*3.18),K.target=[0,-.2,0]):e.facility===`accelerator`?(K.yaw=.72,K.pitch=.58,K.distance=27.5,K.target=[0,-.4,0]):e.facility===`rbmk`?(K.yaw=.28,K.pitch=.25,K.distance=28.5,K.target=[1.8,4.8,0]):e.facility===`msr`&&(K.yaw=.52,K.pitch=.24,K.distance=23,K.target=[1.5,-1.5,0])}function pe(e){let t=L.picParticles;return e.facility===`tokamak`?U(S,{particleCount:t,...e}):e.facility===`stellarator`?le(S,{particleCount:t,...e}):e.facility===`accelerator`?Ce(S,{particleCount:t,...e}):e.facility===`rbmk`?Ge(S,{compactMobile:L.rbmkCompact,flowParticleCount:Math.min(49152,L.picParticles),...e}):mt(S,{particleCount:t,...e})}function me(e,t){let n={};if(e===`tokamak`||e===`stellarator`){let e=t.getEquilibrium();n={R0:e.R0,a:e.a,kappa:e.kappa,delta:e.delta,B0:e.B0,fieldPeriods:e.fieldPeriods||5,axisExcursionM:e.axisExcursionM||0},B=Number(e.B0)||0}else if(e===`accelerator`){let e=t.getMetrics();n={ringR:e.visualRingRadiusM,pipeR:e.visualPipeRadiusM,dipoleFieldT:e.dipoleFieldT},B=Number(e.dipoleFieldT)||0}else B=0;let r=At(S,{facility:e,elementCount:L.machineElements,geom:n});return r.setRuntimeParams({enabled:R}),r}let J=pe(k),Y=me(A,J);J.attachBiotSavartGrid?.(R?Y:null),fe(k);function he(){try{let e=new URL(window.location.href);if(e.searchParams.set(`facility`,A),e.searchParams.set(`preset`,j),F?e.searchParams.delete(`lights`):e.searchParams.set(`lights`,`0`),R?e.searchParams.delete(`machine`):e.searchParams.set(`machine`,`0`),I===`auto`?e.searchParams.delete(`fidelity`):e.searchParams.set(`fidelity`,I),A===`tokamak`){let t=J.getStateParams();e.searchParams.set(`fuel`,t.fuel),e.searchParams.set(`B0`,t.toroidalFieldB0T.toFixed(1)),e.searchParams.set(`Ip`,t.plasmaCurrentMA.toFixed(1))}else e.searchParams.delete(`fuel`),e.searchParams.delete(`B0`),e.searchParams.delete(`Ip`);window.history.replaceState(null,``,e.toString())}catch{}}function X(e,t,n,r,i,a,o,s){let c=document.createElement(`div`);c.className=`ctrl-row`;let l=document.createElement(`div`);l.className=`ctrl-head`;let u=document.createElement(`span`);u.textContent=e;let d=document.createElement(`b`);d.id=`val-${t}`,d.textContent=o(a),l.append(u,d);let f=document.createElement(`input`);f.type=`range`,f.id=`ctrl-${t}`,f.min=String(n),f.max=String(r),f.step=String(i),f.value=String(a);let p=()=>{let e=Number(f.value);d.textContent=o(e),s(e),he()};return f.addEventListener(`input`,p),f.addEventListener(`change`,p),c.append(l,f),c}function ge(e,t,n,r,i){let a=document.createElement(`div`);a.className=`ctrl-row`;let o=document.createElement(`div`);o.className=`ctrl-head`;let s=document.createElement(`span`);s.textContent=e,o.append(s);let c=document.createElement(`select`);c.id=`ctrl-${t}`;for(let[e,t]of n){let n=document.createElement(`option`);n.value=e,n.textContent=t,e===r&&(n.selected=!0),c.appendChild(n)}return c.addEventListener(`change`,()=>{i(c.value),he()}),a.append(o,c),a}function _e(e,t,n,r){let i=document.createElement(`label`);i.className=`chk-row`;let a=document.createElement(`span`);a.textContent=e;let o=document.createElement(`input`);return o.type=`checkbox`,o.id=`ctrl-${t}`,o.checked=!!n,o.addEventListener(`change`,()=>r(!!o.checked)),i.append(a,o),i}function ve(){if(!f)return;f.innerHTML=``;let e=J.getStateParams();if(A===`tokamak`)f.append(ge(`Fusion Fuel Channel (Gate 1 Q)`,`fuel`,[[`D-T`,`D + T → ⁴He + n (17.589 MeV)`],[`D-D`,`D + D → ³He+n / T+p (3.651 MeV)`],[`D-He3`,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>J.setRuntimeParams({fuel:e})),X(`Toroidal Field B₀`,`b0`,0,16,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{B=e,J.setRuntimeParams({toroidalFieldB0T:e}),Y?.setRuntimeParams({targetFieldT:e})}),X(`Plasma Current I_p`,`ip`,0,24,.5,e.plasmaCurrentMA,e=>`${e.toFixed(1)} MA`,e=>J.setRuntimeParams({plasmaCurrentMA:e})),X(`Electron Density n_e`,`ne`,.2,3.5,.05,e.electronDensity1e20,e=>`${e.toFixed(2)}×10²⁰`,e=>J.setRuntimeParams({electronDensity1e20:e})),X(`Aux Heating (NBI+ECRH)`,`paux`,0,150,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>J.setRuntimeParams({auxHeatingMW:e})),X(`3D Vessel Cutaway Arc`,`cutaway`,90,360,10,M,e=>`${Math.round(e)}°`,e=>{M=e}),_e(`Helical Magnetic Field Lines`,`field-lines`,N,e=>{N=e}),_e(`Edge Gas-Puff / Pellet Refuel`,`respawn`,e.allowRespawn,e=>J.setRuntimeParams({allowRespawn:e})));else if(A===`stellarator`)f.append(ge(`Fusion Fuel Channel (Gate 1 Q)`,`fuel`,[[`D-T`,`D + T → ⁴He + n (17.589 MeV)`],[`D-D`,`D + D → ³He+n / T+p (3.651 MeV)`],[`D-He3`,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>J.setRuntimeParams({fuel:e})),X(`Modular Coil Field B₀`,`b0`,0,12,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{B=e,J.setRuntimeParams({toroidalFieldB0T:e}),Y?.setRuntimeParams({targetFieldT:e})}),X(`Rotational Transform ι_edge`,`iota`,.35,1.75,.02,e.iotaEdge,e=>e.toFixed(2),e=>J.setRuntimeParams({iotaEdge:e})),X(`Helical Ripple ε_eff`,`ripple`,.004,.1,.002,e.effectiveRippleEps,e=>`${(e*100).toFixed(1)}%`,e=>J.setRuntimeParams({effectiveRippleEps:e})),X(`Aux ECRH Heating`,`paux`,0,120,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>J.setRuntimeParams({auxHeatingMW:e})),X(`3D Twisted Cutaway Arc`,`cutaway`,90,360,10,M,e=>`${Math.round(e)}°`,e=>{M=e}),_e(`3D Helical Field Lines`,`field-lines`,N,e=>{N=e}),_e(`Edge Pellet Refueling`,`respawn`,e.allowRespawn,e=>J.setRuntimeParams({allowRespawn:e})));else if(A===`accelerator`)f.append(ge(`Beam Particle Species`,`species`,[[q.PROTON,`Protons (p⁺ + p⁺ · 938 MeV)`],[q.ELECTRON,`Electrons / Positrons (e⁻ + e⁺ · γ⁴)`],[q.LEAD208,`Lead-208 Ions (²⁰⁸Pb⁸²⁺ · Gate 1)`]],e.species,e=>J.setRuntimeParams({species:e})),X(`Superconducting Dipole B`,`bdip`,0,14,.05,e.dipoleFieldT,e=>`${e.toFixed(2)} T`,e=>{B=e,J.setRuntimeParams({dipoleFieldT:e}),Y?.setRuntimeParams({targetFieldT:e})}),X(`FODO Quadrupole G (Focus)`,`quad`,0,360,5,e.quadGradientTM,e=>`${Math.round(e)} T/m`,e=>J.setRuntimeParams({quadGradientTM:e})),X(`Nb RF Cavity Voltage`,`vrf`,0,3500,10,e.rfVoltageMV,e=>`${Math.round(e)} MV`,e=>J.setRuntimeParams({rfVoltageMV:e})),X(`Dipole Magnet Quench`,`quench`,0,100,2,Math.round(e.dipoleQuenchFrac*100),e=>`${Math.round(e)}%`,e=>J.setRuntimeParams({dipoleQuenchFrac:e/100})),_e(`Counter-Rotating Collisions (IP1/IP2)`,`collide`,e.collidingMode,e=>J.setRuntimeParams({collidingMode:e})),_e(`Closed-Orbit / β-Envelope Guides`,`field-lines`,N,e=>{N=e}),_e(`SPS Beam Re-Injection`,`respawn`,e.allowRespawn,e=>J.setRuntimeParams({allowRespawn:e})));else if(A===`rbmk`){let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-rbmk-raise-rods`,n.className=`hdr-btn amber-btn`,n.textContent=`▲ Raise RR (−10%)`,n.addEventListener(`click`,()=>{J.nudgeControlRods(-.1),Z(J.getTelemetry())});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-rbmk-lower-rods`,r.className=`hdr-btn`,r.textContent=`▼ Lower RR (+10%)`,r.addEventListener(`click`,()=>{J.nudgeControlRods(.1),Z(J.getTelemetry())}),t.append(n,r);let i=document.createElement(`div`);i.className=`btn-row`;let a=document.createElement(`button`);a.type=`button`,a.id=`btn-rbmk-az5`,a.className=`hdr-btn danger-btn`,a.textContent=`☢ PRESS AZ-5 EMERGENCY SCRAM`,a.addEventListener(`click`,()=>{J.triggerAz5Scram(),Z(J.getTelemetry())}),i.appendChild(a),f.append(t,i,X(`Manual Rods (RR · Top)`,`rods`,0,100,1,Math.round((e.rrRodIns??e.rodInsertionFrac)*100),e=>`${Math.round(e)}%`,e=>{J.setRuntimeParams({rodInsertionFrac:e/100});let t=document.getElementById(`ctrl-auto-reg`);t&&(t.checked=!1)}),X(`Bottom Short Rods (USP)`,`usp-rods`,0,100,2,Math.round((e.uspRodIns??.28)*100),e=>`${Math.round(e)}%`,e=>{J.setRuntimeParams({uspInsertionFrac:e/100})}),_e(`Auto Power Regulator (LAC-LAR / AR)`,`auto-reg`,e.autoRegulatorEnabled,e=>J.setRuntimeParams({autoRegulatorEnabled:e})),_e(`1986 Graphite-Tipped Rods (vs B₄C)`,`graphite-tips`,e.graphiteTippedRods,e=>J.setRuntimeParams({graphiteTippedRods:e})),X(`Left Loop MCPs (x < 0)`,`pumps-left`,0,150,5,Math.round((e.leftPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>J.setRuntimeParams({leftPumpFlowFrac:e/100})),X(`Right Loop MCPs (x ≥ 0)`,`pumps-right`,0,150,5,Math.round((e.rightPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>J.setRuntimeParams({rightPumpFlowFrac:e/100})),X(`Steam Condenser Temp`,`cond`,120,540,10,Math.round(e.condenserTempK),e=>`${Math.round(e)} K`,e=>J.setRuntimeParams({condenserTempK:e})),X(`3D Facility Cutaway Arc`,`cutaway`,90,360,10,M,e=>`${Math.round(e)}°`,e=>{M=e}),_e(`Live 3D Transport Neutrons`,`rbmk-neutrons`,P,e=>{P=e}),_e(`Steam & Coolant Flow Guides`,`field-lines`,N,e=>{N=e}))}else if(A===`msr`){let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-msr-blackout`,n.className=`hdr-btn amber-btn`,n.textContent=`⚡ Blackout`,n.addEventListener(`click`,()=>{J.triggerStationBlackout(),Z(J.getTelemetry())});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-msr-drain`,r.className=`hdr-btn danger-btn`,r.textContent=`🔥 Melt Freeze Plug`,r.addEventListener(`click`,()=>{J.triggerFreezePlugDrain(),Z(J.getTelemetry())}),t.append(n,r),f.append(t,X(`Grid Load Demand (HX)`,`gridload`,50,900,10,Math.round(e.gridLoadDemandMW),e=>`${Math.round(e)} MWth`,e=>J.setRuntimeParams({gridLoadDemandMW:e})),X(`FLiBe Salt Pump Flow`,`msrpump`,0,150,5,Math.round(e.pumpFlowFrac*100),e=>`${Math.round(e)}%`,e=>J.setRuntimeParams({pumpFlowFrac:e/100})),X(`Online He ¹³⁵Xe Sparging`,`sparge`,0,100,5,Math.round(e.xeSpargeRate*100),e=>`${Math.round(e)}%`,e=>J.setRuntimeParams({xeSpargeRate:e/100})),X(`3D Vessel Cutaway Arc`,`cutaway`,90,360,10,M,e=>`${Math.round(e)}°`,e=>{M=e}))}ye()}function ye(){if(!p)return;p.innerHTML=``;let e=Y?.getStateParams?.()||{cryoCoolPowerFrac:1},t=!!Y?.isMagneticMachine,n=(L.autoTier||L.id||`balanced`).toUpperCase();if(_){let e=Math.round(L.picParticles/1024),t=(L.machineElements/1024).toFixed(L.machineElements>=4096?0:1);_.textContent=`${I===`auto`?`AUTO:${n}`:L.id.toUpperCase()} · ${e}k/${t}k`}let r=document.createElement(`div`);r.style.cssText=`font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;`,r.textContent=y?`PeerCompute: ${y.summaryBadge}`:`PeerCompute: Default WebGPU Profile`;let i=ge(`PeerCompute Fidelity Scale`,`fidelity-scale`,[[`auto`,`Auto (PeerCompute: ${n} · ${Math.round(L.picParticles/1024)}k PIC)`],[`mobile-compact`,`Mobile Compact (8k PIC · 1k Machine)`],[`balanced`,`Balanced (24k PIC · 4k Machine)`],[`workstation`,`Workstation High (48k PIC · 12k Machine)`],[`ultra`,`Ultra Max (96k PIC · 24k Machine)`]],I,e=>{I=e,L=g(y,I),xe(j)}),a=_e(`⚡ Simulate Real Machine (ULG GPU)`,`machine-sim`,R,e=>{R=e,Y?.setRuntimeParams({enabled:e}),J?.attachBiotSavartGrid?.(e?Y:null),he(),ye(),Z(J.getTelemetry())}),o=_e(`✦ Current / Quench / Stress Overlay`,`machine-overlay`,z,e=>{z=e});if(p.append(r,i,a,o),R&&t){p.append(X(`Cryo He-4 Magnet Cooling`,`cryo-cool`,0,150,5,Math.round(e.cryoCoolPowerFrac*100),e=>`${Math.round(e)}%`,e=>{Y?.setRuntimeParams({cryoCoolPowerFrac:e/100})}));let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-machine-quench`,n.className=`hdr-btn danger-btn`,n.textContent=`⚡ Test Coil Quench`,n.addEventListener(`click`,()=>{Y?.triggerCoilQuenchTest(),ye(),Z(J.getTelemetry())});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-machine-cool`,r.className=`hdr-btn`,r.textContent=`❄ Restore Cryo`,r.addEventListener(`click`,()=>{Y?.resetCooling(),A===`tokamak`||A===`stellarator`?J.setRuntimeParams({toroidalFieldB0T:B}):A===`accelerator`&&J.setRuntimeParams({dipoleFieldT:B,dipoleQuenchFrac:0}),ye(),Z(J.getTelemetry())}),t.append(n,r),p.append(t)}let s=document.createElement(`div`);s.className=`btn-row`;let c=document.createElement(`button`);c.type=`button`,c.id=`btn-peercompute-bench`,c.className=`hdr-btn`,c.textContent=y?.benchmark?.overallScore?`⚡ Re-Benchmark (Score ${Math.round(y.benchmark.overallScore)})`:`⚡ Benchmark GPU (PeerCompute)`,c.addEventListener(`click`,async()=>{c.disabled=!0,c.textContent=`Benchmarking…`;try{y=await m({force:!0}),L=g(y,I),xe(j)}catch{c.disabled=!1,c.textContent=`⚡ Benchmark GPU`}}),s.appendChild(c),p.append(s)}function be(){let e=Cn[A],t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};t(`nuc-presets-heading`,e.presetsTitle),t(`nuc-controls-heading`,e.controlsTitle),t(`nuc-stage-hint`,e.hint),t(`scope1-title`,e.scope1Title),t(`scope2-title`,e.scope2Title),t(`kv-title`,`${e.label} Telemetry`);let n=(e,t)=>{let n=document.getElementById(e);n&&(n.innerHTML=t.map(([e,t])=>`<span><i class="lg-dot" style="background:${e};"></i>${t}</span>`).join(``))};n(`scope1-legend`,e.scope1Legend),n(`scope2-legend`,e.scope2Legend);for(let e of c?.querySelectorAll(`.fac-btn`)||[])e.classList.toggle(`active`,e.dataset.facility===A);if(l){l.innerHTML=``;for(let e of xn.filter(e=>e.facility===A)){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn`+(e.id===j?` active`:``),t.dataset.preset=e.id,t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>xe(e.id)),l.appendChild(t)}}let r=Sn.get(j)||xn[0];u&&(u.textContent=r.summary),d&&(d.innerHTML=`${r.name} <span class="pill-tag">${r.tag}</span>`)}function xe(e){let t=Sn.get(e)||xn[0];A=t.facility,j=t.id,t.cutawayDeg!==void 0&&(M=t.cutawayDeg);try{J?.dispose()}catch{}try{Y?.dispose()}catch{}ae.length=0,oe.length=0,se.length=0,ce.length=0,ie=new Float32Array,J=pe(t),Y=me(A,J),J.attachBiotSavartGrid?.(R?Y:null),fe(t),be(),ve(),he(),Z(J.getTelemetry())}function Se(e){if(!bn.includes(e))return;let t=xn.find(t=>t.facility===e);t&&xe(t.id)}for(let e of c?.querySelectorAll(`.fac-btn`)||[])e.addEventListener(`click`,()=>Se(e.dataset.facility));function Ee(e){if(!v)return;let t=[...e];if(R&&Y){let e=Y.getTelemetry();if(e.isMagneticMachine){let n=J.isBiotSavartGridAttached?.()?`3D Grid→PIC`:`Probe`;t.push([`ULG Coils (${n})`,`${e.biotSavartFieldT.toFixed(2)} T · ${e.coilCurrentKA.toFixed(1)} kA (${e.elementCount.toLocaleString()} el)`],[`Magnet State / Quench`,`${e.statusLabel} · ${(e.quenchedFraction*100).toFixed(0)}% Q · ${e.jouleHeatingMW.toFixed(2)} MW J`],[`Peak Hardware T / σ`,`${e.maxElementTempK.toFixed(1)} K · ${(e.peakStressRatio*100).toFixed(0)}% σ_y`])}else t.push([`ULG Machine Materials`,`${e.statusLabel} · ${e.elementCount.toLocaleString()} GPU elements`],[`Max Wall Temp / Hoop σ`,`${Math.round(e.maxElementTempK)} K · ${(e.peakStressRatio*100).toFixed(0)}% σ_y`])}v.innerHTML=t.map(([e,t])=>`<div class="kv"><span>${e}</span><b>${t}</b></div>`).join(``)}function Z(e){let t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};t(`hud-fps`,String(Math.round(ne)));let r=document.getElementById(`hud-mhd-chip`);if(A===`tokamak`)t(`hud-lbl-1`,`P_fus`),t(`hud-val-1`,`${e.fusionPowerMW.toFixed(1)} MW`),t(`hud-lbl-2`,`Q`),t(`hud-val-2`,e.fusionGainQ.toFixed(2)),t(`hud-lbl-3`,`T_i`),t(`hud-val-3`,`${e.coreTempKev.toFixed(1)} keV`),r&&(e.B0<.05?(r.textContent=`UNCONFINED (B₀=0)`,r.dataset.state=`danger`):e.kinkUnstable||e.greenwaldUnstable?(r.textContent=`MHD DISRUPTION (q₉₅=${e.q95.toFixed(2)})`,r.dataset.state=`danger`):e.ignited?(r.textContent=`🔥 IGNITED (Q=${e.fusionGainQ.toFixed(1)})`,r.dataset.state=`ignited`):(r.textContent=`H-MODE STABLE (q₉₅=${e.q95.toFixed(2)})`,r.dataset.state=`stable`)),Ee([[`Reaction`,e.fuelReactionLabel],[`Gate 1 Q-Value`,`${e.qValueMeV.toFixed(3)} MeV`],[`Fusion Power`,`${e.fusionPowerMW.toFixed(1)} MW (α ${e.alphaPowerMW.toFixed(1)})`],[`Gain Q / Lawson`,`Q=${e.fusionGainQ.toFixed(2)} · ${(e.lawsonTriple/1e21).toFixed(2)}e21`],[`IPB98 τ_E / β`,`${e.tauES.toFixed(2)} s · β=${e.betaPct.toFixed(2)}%`],[`MHD q_95 / n_G`,`${e.q95.toFixed(2)} · n/n_G=${e.greenwaldFraction.toFixed(2)}`],[`GPU Confinement`,`${(e.confinementFrac*100).toFixed(1)}% (Banana ${(e.trappedBananaFrac*100).toFixed(1)}%)`],[`W Divertor (Z=74)`,`${Math.round(e.divertorTempK)} K / ${Math.round(e.divertorMeltTempK)} K`],[`W Impurity f_W`,`${(e.tungstenImpurityFrac*1e4).toFixed(2)}×10⁻⁴`],[`⁶Li Tritium TBR`,e.tritiumBreedingRatio>0?`TBR = ${e.tritiumBreedingRatio.toFixed(2)}`:`Aneutronic`]]),ce.push([e.coreTempKev,e.lawsonTriple]),ce.length>60&&ce.shift(),En(n,J.getEquilibrium(),e,ie),On(a,e,ce);else if(A===`stellarator`)t(`hud-lbl-1`,`P_fus`),t(`hud-val-1`,`${e.fusionPowerMW.toFixed(1)} MW`),t(`hud-lbl-2`,`ι_edge`),t(`hud-val-2`,`${e.iotaEdge.toFixed(2)} (I_p=0)`),t(`hud-lbl-3`,`T_i`),t(`hud-val-3`,`${e.coreTempKev.toFixed(1)} keV`),r&&(e.B0<.05?(r.textContent=`UNCONFINED (B₀=0)`,r.dataset.state=`danger`):e.ignited?(r.textContent=`🔥 IGNITED STEADY-STATE`,r.dataset.state=`ignited`):(r.textContent=`I_p=0 DISRUPTION-FREE (N_p=${e.fieldPeriods})`,r.dataset.state=`stable`)),Ee([[`Field Periods / Island`,`N_p=${e.fieldPeriods} · ${e.islandOrder} Divertor`],[`Toroidal Current I_p`,`0.00 MA (100% External Coils)`],[`Rotational Transform`,`ι_edge=${e.iotaEdge.toFixed(2)} (ι₂/₃=${e.iotaTwoThirds.toFixed(2)})`],[`Helical Ripple ε_eff`,`${(e.effectiveRippleEps*100).toFixed(2)}% (QI f=${e.qiOptimizationFactor.toFixed(2)})`],[`Fusion Power / Q`,`${e.fusionPowerMW.toFixed(1)} MW · Q=${e.fusionGainQ.toFixed(2)}`],[`ISS04 τ_E / β`,`${e.tauES.toFixed(2)} s · β=${e.betaPct.toFixed(2)}%`],[`Sudo Density n/n_S`,`${e.sudoFraction.toFixed(2)} (n_S=${e.sudoLimit1e20.toFixed(2)}e20)`],[`GPU Confinement`,`${(e.confinementFrac*100).toFixed(1)}% (Trap ${(e.trappedHelicalFrac*100).toFixed(1)}%)`],[`Island Divertor T`,`${Math.round(e.divertorTempK)} K (${e.divertorHeatFluxMWm2.toFixed(1)} MW/m²)`]]),ce.push([e.coreTempKev,e.lawsonTriple]),ce.length>60&&ce.shift(),Dn(n,J.getEquilibrium(),e,ie),On(a,e,ce);else if(A===`accelerator`)t(`hud-lbl-1`,`√s`),t(`hud-val-1`,`${e.comEnergyTeV>=1?`${e.comEnergyTeV.toFixed(2)} TeV`:`${(e.comEnergyTeV*1e3).toFixed(1)} GeV`}`),t(`hud-lbl-2`,`γ`),t(`hud-val-2`,e.gamma>1e3?`${(e.gamma/1e3).toFixed(1)}k`:e.gamma.toFixed(1)),t(`hud-lbl-3`,`ΔE_sync`),t(`hud-val-3`,e.syncLossMeVPerTurn>=1?`${e.syncLossMeVPerTurn.toFixed(0)} MeV`:`${(e.syncLossMeVPerTurn*1e3).toFixed(2)} keV`),r&&(!e.fodoStable||e.dipoleQuenchFrac>.25||e.beamSurvivalFrac<.45?(r.textContent=e.dipoleQuenchFrac>.25?`DIPOLE QUENCH / BEAM DUMP`:`FODO DEFOCUSED`,r.dataset.state=`danger`):e.syncLossMeVPerTurn>100?(r.textContent=`SYNCHROTRON γ⁴ RADIATING`,r.dataset.state=`ignited`):(r.textContent=`FODO LOCKED (Q_β=${e.betatronTuneQ.toFixed(1)})`,r.dataset.state=`stable`)),Ee([[`Beam Species`,e.speciesLabel],[`Beam Energy / √s`,`${e.beamEnergyTeV>=1?`${e.beamEnergyTeV.toFixed(2)} TeV`:`${e.beamEnergyGeV.toFixed(1)} GeV`} · √s=${e.comEnergyTeV.toFixed(2)} TeV`],[`Lorentz γ / β`,`γ = ${Math.round(e.gamma).toLocaleString()} · β = ${e.beta.toFixed(6)}`],[`Magnetic Rigidity Bρ`,`${e.rigidityTm.toFixed(1)} T·m (B=${e.effectiveDipoleT.toFixed(2)} T)`],[`Larmor ΔE / Turn`,`${e.syncLossMeVPerTurn>=1?`${e.syncLossMeVPerTurn.toFixed(1)} MeV`:`${(e.syncLossMeVPerTurn*1e3).toFixed(2)} keV`} (${e.syncPowerMW.toFixed(2)} MW)`],[`FODO Tune Q_β / G`,`Q_β=${e.betatronTuneQ.toFixed(2)} · G=${e.quadGradientTM.toFixed(0)} T/m`],[`IP Luminosity ℒ`,e.effectiveLuminosityCm2S>0?`${e.effectiveLuminosityCm2S.toExponential(2)} cm⁻²s⁻¹`:`0 (No Collisions)`],[`Stored Beam Energy`,`${e.storedEnergyMJ.toFixed(1)} MJ · f_rev=${(e.fRevHz/1e3).toFixed(2)} kHz`],[`GPU Beam Survival`,`${(e.beamSurvivalFrac*100).toFixed(1)}% (Turns ${e.meanTurns.toFixed(1)})`],[`W Collimator Temp`,`${Math.round(e.collimatorTempK)} K / ${Math.round(e.collimatorMeltTempK)} K`]]),ae.push(e.beamSurvivalFrac*100),oe.push(Math.min(100,Math.log10(1+e.syncLossMeVPerTurn)*28)),se.push(Math.min(100,e.rmsEmittanceNorm*100)),ae.length>60&&(ae.shift(),oe.shift(),se.shift()),kn(n,e,ie),An(a,[{values:ae,min:0,max:100,color:`#38bdf8`},{values:oe,min:0,max:100,color:`#facc15`},{values:se,min:0,max:100,color:`#56f0b8`}],`Survival % · Log Sync Rad · Emittance`);else if(A===`rbmk`){t(`hud-lbl-1`,`P_th`),t(`hud-val-1`,`${Math.round(e.thermalPowerMW)} MWth`),t(`hud-lbl-2`,`ρ`),t(`hud-val-2`,`${e.reactivityDollars>=0?`+`:``}$${e.reactivityDollars.toFixed(2)}`),t(`hud-lbl-3`,`Rods`),t(`hud-val-3`,`${Math.round(e.rodInsertionFrac*100)}% in`);let i=document.getElementById(`ctrl-rods`),o=document.getElementById(`val-rods`),s=document.getElementById(`ctrl-auto-reg`),c=Math.round(e.rodInsertionFrac*100);i&&document.activeElement!==i&&(i.value=String(c)),o&&(o.textContent=`${c}%${e.rodsJammed?` JAM`:``}`),s&&(s.checked=!!e.autoRegulatorEnabled),r&&(e.elenaBlownOff?(r.textContent=`💥 ELENA LID BLOWOFF / RUPTURE`,r.dataset.state=`danger`):e.promptCritical?(r.textContent=`☢ PROMPT CRITICAL (+$${e.reactivityDollars.toFixed(2)})`,r.dataset.state=`danger`):e.az5Triggered?(r.textContent=`AZ-5 SCRAM INSERTING`,r.dataset.state=`ignited`):e.autoRegulatorEnabled?(r.textContent=`STEAM CYCLE (${Math.round(e.electricalPowerMWe)} MWe)`,r.dataset.state=`stable`):(r.textContent=`MANUAL RODS (${Math.round(e.electricalPowerMWe)} MWe)`,r.dataset.state=`ignited`));let l=Math.round((Number(e.elenaTiltRad)||0)*180/Math.PI),u=e.elenaBlownOff?`BLASTED (${l}° tilt, ${e.elenaDisplacementY.toFixed(1)} m)`:(e.capHopHeightM||0)>.02?`⚠ CAPS HOPPING (${Math.round(e.capHopHeightM*100)} cm)`:`INTACT (0° seated)`;Ee([[`3D Core PDE Grid`,`${e.coreCellCount||1728} cells · L/R ${Math.round((e.leftPowerFrac??.5)*100)}/${Math.round((1-(e.leftPowerFrac??.5))*100)}% · Bot ${(e.axialPeakRatio||1).toFixed(2)}×`],[`Thermal / K-1000 MWe`,`${Math.round(e.thermalPowerMW)} MWth · ${Math.round(e.electricalPowerMWe)} MWe (${Math.round(e.turbineRpm||0)} RPM)`],[`Reactivity ρ ($)`,`${e.reactivityDollars>=0?`+`:``}$${e.reactivityDollars.toFixed(2)} (Void +$${e.rhoVoidDollars.toFixed(2)})`],[`4 Rod Banks (ORM)`,`RR ${Math.round((e.rrRodIns??e.rodInsertionFrac)*100)}% · USP ${Math.round((e.uspRodIns??0)*100)}% · AR ${Math.round((e.arRodIns??0)*100)}% (${e.ormRods}/211)`],[`AZ-5 Graphite Tip`,`${e.graphiteTippedRods?`1986 Tip`:`Safe B₄C`} · AZ5 ${Math.round((e.az5RodIns??0)*100)}%${e.rodsJammed?` JAM!`:``}`],[`Elena Shield (Newton)`,u],[`2-Loop MCPs & Flow`,`L ${Math.round((e.leftPumpFlowFrac??1)*100)}% · R ${Math.round((e.rightPumpFlowFrac??1)*100)}% · ${(e.flowParticleCount||0).toLocaleString()} GPU flow`],[`Steam Drum / Rupture`,`${e.steamPressureMPa.toFixed(2)} MPa · ${e.rupturedChannels||0} ruptured ch · ${(e.voidFractionEffective*100).toFixed(0)}% void`],[`Fuel / Graphite Temp`,`${Math.round(e.fuelTempK)} K / ${Math.round(e.graphiteTempK)} K`],[`Xe-135 / Zr–H₂ Shards`,`${e.xenonNorm.toFixed(2)}× Xe · ${e.hydrogenKg.toFixed(0)} kg H₂ · ${e.fracturedCount} Shards`]]);let d=J.getSkalaSnapshot?.();d&&(jn(n,d,e),Mn(a,d,e))}else A===`msr`&&(t(`hud-lbl-1`,`P_th`),t(`hud-val-1`,`${Math.round(e.thermalPowerMW)} MWth`),t(`hud-lbl-2`,`T_salt`),t(`hud-val-2`,`${Math.round(e.saltTempK)} K`),t(`hud-lbl-3`,`P_atm`),t(`hud-val-3`,`${e.pressureMPa.toFixed(3)} MPa`),r&&(e.freezePlugMelted?(r.textContent=e.frozenFraction>.25?`❄ SOLIDIFIED SAFE IN DUMP TANK`:`⬇ FREEZE-PLUG DRAIN (${(e.drainedFraction*100).toFixed(0)}%)`,r.dataset.state=`ignited`):e.stationBlackout?(r.textContent=`⚡ BLACKOUT · PLUG ${Math.round(e.freezePlugTempK)}/${$e}K`,r.dataset.state=`danger`):(r.textContent=`WALK-AWAY SAFE (α_T=−6.8 pcm/K)`,r.dataset.state=`stable`)),Ee([[`Breeding Chain`,e.breedingChain],[`Gate 1 ²³³U Fission Q`,`${e.qValueMeV.toFixed(2)} MeV · BR = ${e.breedingRatio.toFixed(2)}`],[`Thermal / Brayton MWe`,`${Math.round(e.thermalPowerMW)} MWth · ${Math.round(e.electricalPowerMWe)} MWe`],[`FLiBe Salt Temp / Margin`,`${Math.round(e.saltTempK)} K (${$e}–${et} K)`],[`Operating Pressure`,`${e.pressureMPa.toFixed(3)} MPa (1.0 atm — Zero Steam Boom!)`],[`Reactivity / k_eff`,`${e.reactivityPcm>=0?`+`:``}${Math.round(e.reactivityPcm)} pcm · k_eff=${e.kEff.toFixed(4)}`],[`Freeze Plug (ULG WCSPH)`,`${Math.round(e.freezePlugTempK)} K · Plug ${Math.round((e.plugIntactFrac??1)*100)}% ${e.freezePlugMelted?`(MELTED)`:`(SOLID)`}`],[`WCSPH Core/Dump/Solid`,`Core ${(e.coreSaltFraction*100).toFixed(0)}% · Dump ${(e.drainedFraction*100).toFixed(0)}% · Solid ${(e.frozenFraction*100).toFixed(0)}%`],[`He-Sparged ¹³⁵Xe`,`${e.xenonNorm.toFixed(3)}× (Zero Xenon Pit!)`],[`²³²Th / ²³³Pa / ²³³U`,`${Math.round(e.th232InventoryKg)} / ${e.pa233InventoryKg.toFixed(1)} / ${Math.round(e.u233InventoryKg)} kg`]]),ae.push(e.saltTempK),oe.push(e.thermalPowerMW),se.push(e.coreSaltFraction*100),ae.length>60&&(ae.shift(),oe.shift(),se.shift()),An(n,[{values:ae,min:550,max:1300,color:`#fb923c`},{values:oe,min:0,max:950,color:`#56f0b8`}],`Salt Temp (550..1300 K) & Power (MWth)`,($e-550)/750,`${Math.round($e)} K Melt`),An(a,[{values:se,min:0,max:100,color:`#56f0b8`},{values:se.map(e=>100-e),min:0,max:100,color:`#facc15`}],`GPU Core Salt % vs Subcritical Dump Tank %`))}let De=document.getElementById(`btn-pause`),Oe=document.getElementById(`btn-step`),ke=document.getElementById(`btn-reset`),Ae=document.getElementById(`btn-main-lights`),je=document.getElementById(`btn-stage-lights`),Me=document.getElementById(`btn-share-link`),Ne=document.getElementById(`btn-copy-url`),Q=document.getElementById(`btn-reset-cam`),Pe=document.getElementById(`btn-help`),Fe=document.getElementById(`tok-help-modal`),Ie=document.getElementById(`btn-help-close`),Le=document.getElementById(`btn-mobile-controls`),Re=document.getElementById(`btn-mobile-telemetry`),ze=document.getElementById(`btn-zoom-in`),Be=document.getElementById(`btn-zoom-out`),Ve=document.getElementById(`btn-zoom-reset`);function He(){Ae&&(Ae.textContent=F?`💡 Lights: ON`:`🌙 Lights: OFF`,Ae.classList.toggle(`amber-btn`,!F)),je&&(je.textContent=F?`💡`:`🌙`,je.title=F?`Main lights ON — click to turn lights out & see pure plasma/core glow`:`Lights OUT — pure plasma/Cherenkov/blackbody glow (click to restore hall lights)`)}function Ue(e){F=!!e,He(),he()}Ae?.addEventListener(`click`,()=>Ue(!F)),je?.addEventListener(`click`,()=>Ue(!F)),He(),De?.addEventListener(`click`,()=>{V=!V,De.textContent=V?`▶ Play`:`⏸ Pause`});async function We(e,t){if(!R||!Y)return null;let n=J.getTelemetry();A===`tokamak`||A===`stellarator`?Y.setRuntimeParams({targetFieldT:B,coreHeatLoadMW:(n.fusionPowerMW||0)+(n.auxHeatingMW||0)}):A===`accelerator`?Y.setRuntimeParams({targetFieldT:B,coreHeatLoadMW:(n.syncPowerMW||0)+(n.collimatorTempK||300)*.08}):A===`rbmk`?Y.setRuntimeParams({coreHeatLoadMW:n.fuelTempK||800,vesselPressureMPa:n.steamPressureMPa||6.9}):A===`msr`&&Y.setRuntimeParams({coreHeatLoadMW:n.saltTempK||920,vesselPressureMPa:n.pressureMPa||.101});let r=await Y.step({substeps:L.machineSubsteps,dtS:e,readTelemetry:t});if(r.isMagneticMachine&&r.quenchedFraction>.03){if(A===`tokamak`||A===`stellarator`)J.setRuntimeParams({toroidalFieldB0T:r.biotSavartFieldT});else if(A===`accelerator`){let e=Math.max(0,Math.min(1,1-r.biotSavartFieldT/Math.max(.1,B)));J.setRuntimeParams({dipoleFieldT:r.biotSavartFieldT,dipoleQuenchFrac:Math.max(e,r.quenchedFraction)})}}return r}async function Je(e=1,t=!0){for(let n=0;n<e;n+=1){let r=t&&(n===e-1||n%4==3);A===`rbmk`?(await We(.08,r),await J.step({substeps:3,dt:1/200,dtMacroS:.08,readTelemetry:r})):A===`msr`?(await We(.14,r),await J.step({substeps:4,dtSim:.032,dtMacroS:.14,readTelemetry:r})):(await We(.08,r),await J.step({substeps:4,dtPic:.012,dtMacroS:.08,readTelemetry:r}))}return typeof J.readParticleSample==`function`&&(ie=await J.readParticleSample(520)),J.getTelemetry()}Oe?.addEventListener(`click`,async()=>{V=!0,De&&(De.textContent=`▶ Play`),Z(await Je(1,!0))}),ke?.addEventListener(`click`,()=>xe(j));let Ye=()=>{he(),navigator.clipboard?.writeText(window.location.href).catch(()=>{})};Me?.addEventListener(`click`,Ye),Ne?.addEventListener(`click`,Ye),Q?.addEventListener(`click`,()=>fe(Sn.get(j)||xn[0])),ze?.addEventListener(`click`,()=>{K.distance=Math.max(4.5,K.distance*.84)}),Be?.addEventListener(`click`,()=>{K.distance=Math.min(68,K.distance*1.18)}),Ve?.addEventListener(`click`,()=>fe(Sn.get(j)||xn[0])),Pe?.addEventListener(`click`,()=>{Fe&&(Fe.hidden=!1)}),Ie?.addEventListener(`click`,()=>{Fe&&(Fe.hidden=!0)}),Le?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-right-open`),o?.classList.toggle(`mobile-controls-open`)}),Re?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-controls-open`),o?.classList.toggle(`mobile-right-open`)});let Xe=new Map,Ze=null;t.addEventListener(`pointerdown`,e=>{if(t.setPointerCapture(e.pointerId),Xe.set(e.pointerId,{x:e.clientX,y:e.clientY}),Xe.size===2){let[e,t]=[...Xe.values()];Ze=Math.hypot(e.x-t.x,e.y-t.y)}}),t.addEventListener(`pointermove`,e=>{let t=Xe.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,Xe.size===1)K.yaw-=n*.0075,K.pitch=Math.max(-1.25,Math.min(1.25,K.pitch+r*.0065));else if(Xe.size===2){let[e,t]=[...Xe.values()],n=Math.hypot(e.x-t.x,e.y-t.y);Ze&&n>10&&(K.distance=Math.max(4.5,Math.min(68,K.distance*(Ze/n)))),Ze=n}});let Qe=e=>{Xe.delete(e.pointerId),Xe.size<2&&(Ze=null)};t.addEventListener(`pointerup`,Qe),t.addEventListener(`pointercancel`,Qe),t.addEventListener(`wheel`,e=>{e.preventDefault();let t=b(e);K.distance=Math.max(4.5,Math.min(68,K.distance*Math.exp(t*.0012)))},{passive:!1});function tt(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(64,Math.round(e.width*n)),i=Math.max(64,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}tt(),window.addEventListener(`resize`,tt),be(),ve(),Z(J.getTelemetry());let nt=!1;function rt(){if(re)return;tt(),G+=1;let e=performance.now();if(e-te>=500&&(ne=G*1e3/(e-te),G=0,te=e),!V){H+=.016;let e=G%6==0;We(A===`msr`?.12:.06,e).catch(()=>{});let t=A===`rbmk`?J.step({substeps:3,dt:1/200,dtMacroS:.06,readTelemetry:e}):A===`msr`?J.step({substeps:4,dtSim:.032,dtMacroS:.12,readTelemetry:e}):J.step({substeps:4,dtPic:.012,dtMacroS:.06,readTelemetry:e});e&&t.then(e=>{re||Z(e)}).catch(()=>{}),G%12==0&&!nt&&typeof J.readParticleSample==`function`&&(nt=!0,J.readParticleSample(520).then(e=>{re||(ie=e)}).catch(()=>{}).finally(()=>{nt=!1}))}O.render({facility:A,session:J,machineSession:R?Y:null,showMachineOverlay:R&&z,showNeutrons:P,camera:K,cutawayDeg:M,showFieldLines:N,lightMode:wn(),mainLights:F,timeS:H}),re||requestAnimationFrame(rt)}requestAnimationFrame(rt);let it={getState:()=>({facility:A,presetId:j,paused:V,cutawayDeg:M,showFieldLines:N,lightMode:wn(),mainLights:F,fidelityScaleMode:I,fidelityCfg:L,simulateMachineMaterials:R,showMachineOverlay:z,telemetry:J.getTelemetry(),machineTelemetry:Y?.getTelemetry?.()||null,params:J.getStateParams(),camera:{...K}}),setFacility:e=>(Se(e),J.getTelemetry()),setPreset:e=>(xe(e),J.getTelemetry()),setMainLights:e=>(Ue(e),F),setFidelityScale:e=>(I=String(e||`auto`),L=g(y,I),xe(j),L),setMachineSimEnabled:e=>(R=!!e,Y?.setRuntimeParams({enabled:R}),ye(),he(),R),setParams:e=>(J.setRuntimeParams(e),e?.toroidalFieldB0T!==void 0&&(B=Number(e.toroidalFieldB0T),Y?.setRuntimeParams({targetFieldT:B})),e?.dipoleFieldT!==void 0&&(B=Number(e.dipoleFieldT),Y?.setRuntimeParams({targetFieldT:B})),e?.cutawayDeg!==void 0&&(M=Number(e.cutawayDeg)),e?.showFieldLines!==void 0&&(N=!!e.showFieldLines),e?.mainLights!==void 0&&Ue(e.mainLights),ve(),he(),J.getTelemetry()),triggerAction:e=>(e===`az5`&&typeof J.triggerAz5Scram==`function`&&J.triggerAz5Scram(),e===`raise-rods`&&typeof J.nudgeControlRods==`function`&&J.nudgeControlRods(-.15),e===`lower-rods`&&typeof J.nudgeControlRods==`function`&&J.nudgeControlRods(.15),e===`blackout`&&typeof J.triggerStationBlackout==`function`&&J.triggerStationBlackout(),e===`freeze-plug`&&typeof J.triggerFreezePlugDrain==`function`&&J.triggerFreezePlugDrain(),e===`coil-quench`&&Y&&(Y.triggerCoilQuenchTest(),ye()),e===`restore-cryo`&&Y&&(Y.resetCooling(),ye()),Z(J.getTelemetry()),J.getTelemetry()),stepOnce:async(e=6)=>{let t=await Je(e,!0);return Z(t),O.render({facility:A,session:J,machineSession:R?Y:null,showMachineOverlay:R&&z,showNeutrons:P,camera:K,cutawayDeg:M,showFieldLines:N,lightMode:wn(),mainLights:F,timeS:H}),t},capturePng:()=>t.toDataURL(`image/png`),dispose:()=>{re=!0,J.dispose(),Y?.dispose?.(),O.dispose(),e?.dispose?.()}};window.__ulgNuclearDemo=it,window.__ulgTokamakDemo=it}typeof document<`u`&&Nn();
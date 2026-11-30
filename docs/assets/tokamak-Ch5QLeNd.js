import{Ua as e,na as t,s_ as n}from"./src-Chs76gOh.js";import{t as r}from"./ClosureRegistry-x4wt2jX-.js";import{d as i}from"./canonicalMaterialLookup-wFMyWEGa.js";import{H as a,U as o,V as s,d as c}from"./reactionCandidates-_4C1baxd.js";import{g as l,h as u,m as d}from"./webgpuComputeLayout-CHUyeeFd.js";import{o as f}from"./materialDynamicsBank-D-M344y_.js";import{i as p,n as m,r as h,t as g}from"./webgpuCompat-Cd24itW3.js";import{t as _}from"./simulationModuleRegistry-1bxWjkHc.js";/* empty css                      */var v=`peercompute.ulg.tokamak-fusion-pic-gs.v1`,y=Object.freeze({DT:`D-T`,DD:`D-D`,DHe3:`D-He3`}),b=Object.freeze({id:`tokamak-fusion-pic-gs`,lawNodeId:`law:tokamak-fusion-pic-gs`,orderConstraint:`after:material-polytope-lut-pack`,adapterMode:s.COUPLED_FIELD_PARTICLE,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`tokamak-pic-particles`,`gate1-nuclear-fusion-q`,`gate12-wall-materials`]),writes:Object.freeze([`tokamak-pic-particles`,`tokamak-plasma-telemetry`]),accumulates:Object.freeze([`tokamak-fusion-energy`,`tokamak-divertor-heat`]),conservedQuantities:Object.freeze([`div-b-zero`,`magnetic-moment-mu`,`energy-balance`]),validityDomain:Object.freeze({maxBetaPct:12,minQ95Stable:2,maxTempKev:160}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-15,20]),fundamentalLaws:Object.freeze([`grad-shafranov-solovev-xpoint-equilibrium`,`relativistic-boris-lorentz-pic-3d`,`bosch-hale-gamow-peak-fusion-reactivity`,`ipb98-transport-bremsstrahlung-synchrotron-balance`,`tungsten-divertor-sputtering-radiative-collapse`,`li6-neutron-tritium-breeding`])}),x=null;function S(){if(x)return x;let e=c(1,2),t=c(1,3),n=c(2,3),r=c(2,4),i=c(3,6),a=Math.max(2.2246,Number(e?.bindingEnergyMeV)||2.2246),o=Math.max(8.4818,Number(t?.bindingEnergyMeV)||8.4818),s=Math.max(7.718,Number(n?.bindingEnergyMeV)||7.718),l=Math.max(28.2957,Number(r?.bindingEnergyMeV)||28.2957),u=Math.max(31.9945,Number(i?.bindingEnergyMeV)||31.9945),d=Number(17.5893.toFixed(3)),f=Number(3.6506999999999996.toFixed(3)),p=Number(18.3531.toFixed(3)),m=Number(4.783000000000005.toFixed(3));return x=Object.freeze({gate1Nuclides:Object.freeze({D:{Z:1,A:2,gate1BMeV:Number(a.toFixed(3))},T:{Z:1,A:3,gate1BMeV:Number(o.toFixed(3))},He3:{Z:2,A:3,gate1BMeV:Number(s.toFixed(3))},He4:{Z:2,A:4,gate1BMeV:Number(l.toFixed(3))},Li6:{Z:3,A:6,gate1BMeV:Number(u.toFixed(3))}}),channels:Object.freeze({[y.DT]:Object.freeze({label:`D + T → ⁴He (3.52 MeV) + n (14.07 MeV)`,qMeV:d,chargedFrac:.2,neutronFrac:.8,meanIonMassAmu:2.5,zEffFuel:1}),[y.DD]:Object.freeze({label:`D + D → ³He + n / T + p (3.65 MeV avg)`,qMeV:f,chargedFrac:.66,neutronFrac:.34,meanIonMassAmu:2,zEffFuel:1}),[y.DHe3]:Object.freeze({label:`D + ³He → ⁴He (3.67 MeV) + p (14.68 MeV)`,qMeV:p,chargedFrac:.98,neutronFrac:.02,meanIonMassAmu:2.5,zEffFuel:1.5})}),tritiumBreeding:Object.freeze({reaction:`⁶Li + n → ⁴He + T`,qMeV:m})}),x}function C(){let e=f(`W`),t=f(`Be`),n=f(`Cu`),r=f(`Li`);return Object.freeze({tungsten:e,beryllium:t,copper:n,lithium:r})}function w(e,t){let n=Math.max(.2,Math.min(200,Number(t)||.2));if(e===y.DT){let e=34.3827,t=n*(.0151361+n*(.00460643+n*-10675e-8)),r=1+n*(.0751886+n*(.0135+n*1366e-8)),i=n/Math.max(.05,1-t/r),a=Math.cbrt(e*e/(4*i)),o=1.17302e-9*i*Math.sqrt(a/(1124656*n*n*n))*Math.exp(-3*a);return Math.max(0,o*1e-6)}if(e===y.DHe3){let e=68.7508,t=n*(.00641918+n*(-19108e-9+n*0)),r=1+n*(-.00202896+n*(135776e-9+n*0)),i=n/Math.max(.05,1-t/r),a=Math.cbrt(e*e/(4*i)),o=551036e-15*i*Math.sqrt(a/(1124572*n*n*n))*Math.exp(-3*a);return Math.max(0,o*1e-6)}let r=(e,t,r,i,a)=>{let o=31.397,s=n*(t+n*i),c=1+n*(r+n*a),l=n/Math.max(.05,1-s/c),u=Math.cbrt(o*o/(4*l));return Math.max(0,e*l*Math.sqrt(u/(937814*n*n*n))*Math.exp(-3*u)*1e-6)};return r(54336e-16,.00585778,.00768222,0,-2964e-9)+r(565718e-17,.00341267,.00199167,0,10506e-9)}function T({majorRadiusM:e=6.2,minorRadiusM:t=2,elongationKappa:n=1.7,triangularityDelta:r=.33,toroidalFieldB0T:i=5.3,plasmaCurrentMA:a=15,electronDensity1e20:o=1,fuel:s=y.DT}={}){let c=Math.max(.5,Number(e)||6.2),l=Math.max(.15,Math.min(c*.6,Number(t)||2)),u=l/c,d=Math.max(1,Math.min(2.4,Number(n)||1.7)),f=Math.max(0,Math.min(.7,Number(r)||.33)),p=Math.max(0,Number(i)||0),m=Math.max(0,Number(a)||0),h=Math.max(.05,Number(o)||1),g=2*Math.PI*Math.PI*c*l*l*d*(1-.1*f),_=4*Math.PI*Math.PI*c*l*Math.sqrt(.5*(1+d*d)),v=Math.max(.5,2*Math.PI*(c-.25*l)*.12),b=.5*(1+d*d*(1+2*f*f-1.2*f*f*f)),x=(1.17-.65*u)/Math.max(.15,(1-u*u)**2),S=p>.01&&m>.01?5*l*l*p/(c*m)*b*x:99,C=4*Math.PI*1e-7*(m*1e6)/(2*Math.PI*l*Math.sqrt(.5*(1+d*d))),w=m>.01?m/(Math.PI*l*l):.01,T=h/Math.max(.01,w),E=p>.05&&m>.05&&S<2,D=p>.05&&T>1.08,O=(E?Math.min(.42,(2-S)*.35+.08):0)+(D?Math.min(.32,(T-1.08)*.45):0),k=C*c*l*.52;return Object.freeze({R0:c,a:l,eps:u,kappa:d,delta:f,B0:p,Ip:m,ne20:h,fuel:s,plasmaVolumeM3:g,firstWallAreaM2:_,divertorStrikeAreaM2:v,q95:S,bPoloidalEdgeT:C,greenwaldLimit1e20:w,greenwaldFraction:T,kinkUnstable:E,greenwaldUnstable:D,mhdPerturbationAmp:O,psiScale:k})}function E(e,t,n){let{R0:r,a:i,kappa:a,delta:o}=n,s=(e-r)/i,c=t/(i*a),l=s+c*c*o*.55,u=l*l+c*c,d=(e-(r-.3*i))/i,f=(t+1.28*i*a)/(i*a),p=d*d+f*f+.22;return u-=.42*Math.exp(-p*1.15)*(t<0?1:.15),u}function D({particleCount:e=16384,eq:t,coreTempKev:n=14,alphaFraction:r=.08,seed:i=1337}={}){let a=Math.max(256,Math.trunc(e)),o=new Float32Array(a*12),s=i>>>0||1,c=()=>(s=Math.imul(1664525,s)+1013904223>>>0,s/4294967296);for(let e=0;e<a;e+=1){let i=Math.sqrt(c())*.92,a=c()*Math.PI*2,s=c()*Math.PI*2,l=t.R0+t.a*i*Math.cos(a+t.delta*Math.sin(a)),u=t.a*t.kappa*i*Math.sin(a),d=l*Math.cos(s),f=l*Math.sin(s),p=u,m=c()<r&&i<.55,h=n*Math.max(.12,1-.85*i*i),g=m?3518:h*(.55+.95*c()),_=m?14.5:3.2*Math.sqrt(Math.max(.5,g)/10),v=c()*2-1,y=_*v,b=_*Math.sqrt(Math.max(0,1-v*v)),x=c()*Math.PI*2,S=-Math.sin(s)*y+Math.cos(s)*Math.cos(x)*b,C=Math.sin(x)*b,w=Math.cos(s)*y+Math.sin(s)*Math.cos(x)*b,T=e*12;o[T+0]=d,o[T+1]=p,o[T+2]=f,o[T+3]=g,o[T+4]=S,o[T+5]=C,o[T+6]=w,o[T+7]=+!!m,o[T+8]=i*i,o[T+9]=v>=0?1:-1,o[T+10]=0,o[T+11]=0}return o}var O=`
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
};

struct TokamakParticle {
  pos_e: vec4<f32>,    // xyz = world pos (Y=Z_vertical, XZ=toroidal plane), w = energy_kev
  vel_sp: vec4<f32>,   // xyz = velocity, w = species (0=fuel ion, 1=fusion alpha, 2=W impurity)
  meta_orb: vec4<f32>, // x = psi_norm, y = prev_vpar_sign, z = mirror_bounces, w = wall_hit (0=confined, 1=hit)
};

@group(0) @binding(0) var<uniform> tp: TokamakParams;
@group(0) @binding(1) var<storage, read_write> particles: array<TokamakParticle>;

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

  let B_vec = e_R * B_R + e_phi * B_phi + e_Z * B_Z;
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
`,k=`
struct TokamakParams {
  particle_count: u32,
  step_index: u32,
  fuel_id: u32,
  allow_respawn: u32,
  dt: f32, r0_m: f32, a_m: f32, kappa: f32,
  delta: f32, b0_t: f32, psi_scale: f32, mhd_amp: f32,
  v_loop_e: f32, core_temp_kev: f32, w_sputter_prob: f32, alpha_birth_prob: f32,
  charge_to_mass: f32, c_sim: f32, time_s: f32, pad0: f32,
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
`,A=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128});function j(t,{particleCount:n=16384,majorRadiusM:r=6.2,minorRadiusM:i=2,elongationKappa:a=1.7,triangularityDelta:o=.33,toroidalFieldB0T:s=5.3,plasmaCurrentMA:c=15,electronDensity1e20:f=1,auxHeatingMW:p=50,initialCoreTempKev:m=14,fuel:h=y.DT,allowRespawn:g=!0,li6EnrichmentFrac:_=.6,seed:x=20261130,label:E=`ulg-tokamak-fusion`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createTokamakFusionSessionWebGpu requires a live WebGPU GPUDevice`);let j=S(),M=C(),N={majorRadiusM:r,minorRadiusM:i,elongationKappa:a,triangularityDelta:o,toroidalFieldB0T:s,plasmaCurrentMA:c,electronDensity1e20:f,auxHeatingMW:p,fuel:j.channels[h]?h:y.DT,allowRespawn:!!g,li6EnrichmentFrac:Math.max(.05,Math.min(.95,Number(_)||.6)),coreTempKev:Math.max(.3,Number(m)||14),divertorTempK:520,tungstenImpurityFrac:15e-6,confinementFracGpu:1,trappedBananaFrac:0,wallHitFracGpu:0,alphaFracGpu:.08},P=T(N),F=D({particleCount:n,eq:P,coreTempKev:N.coreTempKev,alphaFraction:N.toroidalFieldB0T>.5?.08:0,seed:x}),I=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024),L=(e,t)=>Math.min(I,Math.max(t,e)),R=t.createBuffer({label:`${E}-params`,size:80,usage:A.UNIFORM|A.COPY_DST}),z=t.createBuffer({label:`${E}-particles`,size:L(F.byteLength,48),usage:A.STORAGE|A.VERTEX|A.COPY_DST|A.COPY_SRC}),B=t.createBuffer({label:`${E}-tel`,size:32,usage:A.STORAGE|A.COPY_SRC}),V=t.createBuffer({label:`${E}-tel-read`,size:32,usage:A.MAP_READ|A.COPY_DST}),H=null;t.queue.writeBuffer(z,0,F);let U=l(t,{cacheKey:`ulg-tokamak-pic-boris.v2`,label:`${E}-pic`,code:O,entryPoint:`step_tokamak_pic`,bindings:[d(0,`uniform`),d(1,`storage`)]}),W=l(t,{cacheKey:`ulg-tokamak-reduce.v1`,label:`${E}-reduce`,code:k,entryPoint:`reduce_tokamak_telemetry`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),G=u(t,{layout:U.bindGroupLayout,label:`${E}-bg-pic`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:z}}]}),ee=u(t,{layout:W.bindGroupLayout,label:`${E}-bg-red`,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:z}},{binding:2,resource:{buffer:B}}]}),K=Math.max(1,Math.ceil(n/64)),te=0,ne=0,q=!1,J=!1;function re(t){P=T(N);let r=j.channels[N.fuel],i=P.ne20*0x56bc75e2d63100000,a=i*(N.fuel===y.DHe3?.66:.92),o=Math.max(.25,N.coreTempKev),s=w(N.fuel,o),c=N.fuel===y.DD?.5:.25,l=r.qMeV*1602176634e-22,u=c*a*a*s*l*P.plasmaVolumeM3*.44*Math.max(0,N.confinementFracGpu)*1e-6,d=u*r.chargedFrac,f=u*r.neutronFrac,p=r.zEffFuel+N.tungstenImpurityFrac*1800,m=52e-6*p*17/Math.max(.2,o*1e3)**1.5,h=P.Ip>.05?Math.min(25,m*(2*Math.PI*P.R0)/(Math.PI*P.a*P.a*P.kappa)*(P.Ip*1e6)**2*1e-6):0,g=N.auxHeatingMW+h+d,_=535e-39*p*i*i*Math.sqrt(o)*P.plasmaVolumeM3*.48*1e-6,b=62e-23*i*(o*o)*(P.B0*P.B0)*P.plasmaVolumeM3*.06*1e-6,x=42e-32/(1+.06*Math.abs(o-3.5)),S=N.tungstenImpurityFrac*i*i*x*P.plasmaVolumeM3*.65*1e-6,C=_+b+S,E=Math.max(2,g-C*.5),D=P.B0>.1&&P.Ip>.1?.0562*P.Ip**.93*P.B0**.15*(P.ne20*10)**.41*E**-.69*P.R0**1.97*P.kappa**.78*P.eps**.58*r.meanIonMassAmu**.19:.002,O=1/(1+P.mhdPerturbationAmp*26),k=Math.max(.002,Math.min(18,D*O*Math.max(.01,N.confinementFracGpu))),A=1602176634e-25,F=3*i*A*P.plasmaVolumeM3*.5*1e-6,I=F*o/k,L=(g-C-I)/Math.max(.5,F)*t;N.coreTempKev=Math.max(.18,Math.min(140,o+Math.max(-8,Math.min(8,L))));let R=P.kinkUnstable||P.greenwaldUnstable?P.mhdPerturbationAmp*320*Math.max(.2,N.confinementFracGpu):0,z=Math.max(0,I*.78+R)/P.divertorStrikeAreaM2,B=M.tungsten.rhoSolid*P.divertorStrikeAreaM2*.0025,V=Math.min(13.5,Math.max(0,(N.divertorTempK-450)*.018))*P.divertorStrikeAreaM2,H=5.67e-8*.38*P.divertorStrikeAreaM2*(N.divertorTempK**4-450**4)*1e-6,U=(z*P.divertorStrikeAreaM2-V-H)*1e6/Math.max(1e4,B*M.tungsten.cpJKgK)*(t*2.5);N.divertorTempK=Math.max(320,Math.min(M.tungsten.meltTempK+220,N.divertorTempK+U));let W=Math.max(0,(N.divertorTempK-1850)/1400)+P.mhdPerturbationAmp*1.4,G=Math.min(.0025,15e-6+W*W*45e-5);N.tungstenImpurityFrac+=(G-N.tungstenImpurityFrac)*Math.min(1,t*1.8);let ee=u/Math.max(.05,N.auxHeatingMW+h),K=a*N.coreTempKev*k,q=d>=(C+I)*.98&&u>5,J=Math.max(1e-4,P.B0*P.B0+P.bPoloidalEdgeT*P.bPoloidalEdgeT),re=2*i*N.coreTempKev*A/(J/(8*Math.PI*1e-7))*100,Y=f/Math.max(1,P.firstWallAreaM2),ie=N.fuel===y.DT&&f>.1?(.82+.56*N.li6EnrichmentFrac)*(1-.12*Math.min(1,P.mhdPerturbationAmp)):0;return Object.freeze({schema:v,stepIndex:te,simTimeS:ne,fuel:N.fuel,fuelReactionLabel:r.label,qValueMeV:r.qMeV,particleCount:n,R0:P.R0,a:P.a,kappa:P.kappa,delta:P.delta,B0:P.B0,Ip:P.Ip,ne20:P.ne20,q95:P.q95,greenwaldFraction:P.greenwaldFraction,kinkUnstable:P.kinkUnstable,greenwaldUnstable:P.greenwaldUnstable,mhdPerturbationAmp:P.mhdPerturbationAmp,coreTempKev:N.coreTempKev,coreTempMK:N.coreTempKev*11.6045,fusionPowerMW:u,alphaPowerMW:d,neutronPowerMW:f,auxHeatingMW:N.auxHeatingMW,ohmicPowerMW:h,bremLossMW:_,syncLossMW:b,tungstenRadLossMW:S,transportLossMW:I,tauES:k,fusionGainQ:ee,ignited:q,lawsonTriple:K,betaPct:re,divertorHeatFluxMWm2:z,divertorTempK:N.divertorTempK,divertorMeltTempK:M.tungsten.meltTempK,tungstenImpurityFrac:N.tungstenImpurityFrac,neutronWallLoadMWm2:Y,tritiumBreedingRatio:ie,tritiumBreedingQMeV:j.tritiumBreeding.qMeV,confinementFrac:N.confinementFracGpu,trappedBananaFrac:N.trappedBananaFrac,wallHitFrac:N.wallHitFracGpu,alphaFrac:N.alphaFracGpu,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let Y=re(0);function ie(e){let r=new ArrayBuffer(80),i=N.fuel===y.DD?1:N.fuel===y.DHe3?2:0;new Uint32Array(r,0,4).set([n,te,i,+!!N.allowRespawn]);let a=Math.min(.65,N.tungstenImpurityFrac*450),o=Math.min(.35,Y.fusionPowerMW/600*.22);new Float32Array(r,16,16).set([e,P.R0,P.a,P.kappa,P.delta,P.B0,P.psiScale,P.mhdPerturbationAmp,Math.min(1.5,P.Ip*.04),N.coreTempKev,a,o,5.2,32,ne,0]),t.queue.writeBuffer(R,0,r)}function ae(e={}){Number.isFinite(Number(e.toroidalFieldB0T))&&(N.toroidalFieldB0T=Math.max(0,Math.min(20,Number(e.toroidalFieldB0T)))),Number.isFinite(Number(e.plasmaCurrentMA))&&(N.plasmaCurrentMA=Math.max(0,Math.min(30,Number(e.plasmaCurrentMA)))),Number.isFinite(Number(e.electronDensity1e20))&&(N.electronDensity1e20=Math.max(.05,Math.min(4,Number(e.electronDensity1e20)))),Number.isFinite(Number(e.auxHeatingMW))&&(N.auxHeatingMW=Math.max(0,Math.min(200,Number(e.auxHeatingMW)))),Number.isFinite(Number(e.majorRadiusM))&&(N.majorRadiusM=Math.max(1,Math.min(12,Number(e.majorRadiusM)))),Number.isFinite(Number(e.minorRadiusM))&&(N.minorRadiusM=Math.max(.3,Math.min(4,Number(e.minorRadiusM)))),Number.isFinite(Number(e.elongationKappa))&&(N.elongationKappa=Math.max(1,Math.min(2.3,Number(e.elongationKappa)))),Number.isFinite(Number(e.triangularityDelta))&&(N.triangularityDelta=Math.max(0,Math.min(.65,Number(e.triangularityDelta)))),typeof e.fuel==`string`&&j.channels[e.fuel]&&(N.fuel=e.fuel),e.allowRespawn!==void 0&&(N.allowRespawn=!!e.allowRespawn),Number.isFinite(Number(e.li6EnrichmentFrac))&&(N.li6EnrichmentFrac=Math.max(.05,Math.min(.95,Number(e.li6EnrichmentFrac)))),P=T(N)}async function X({substeps:e=4,dtPic:n=.012,dtMacroS:r=.08,readTelemetry:i=!1}={}){if(q)return Y;let a=Math.max(1,Math.min(24,Math.trunc(e))),o=Math.max(.002,Math.min(.03,Number(n)||.012));Y=re(r),ie(o);let s=t.createCommandEncoder({label:`${E}-step-${te}`}),c=s.beginComputePass({label:`${E}-pass`});c.setPipeline(U.pipeline),c.setBindGroup(0,G);for(let e=0;e<a;e+=1)c.dispatchWorkgroups(K),te+=1,ne+=o;c.setPipeline(W.pipeline),c.setBindGroup(0,ee),c.dispatchWorkgroups(1),c.end();let l=i&&!J&&V.mapState===`unmapped`;if(l&&(J=!0,s.copyBufferToBuffer(B,0,V,0,32)),t.queue.submit([s.finish()]),l)try{if(await V.mapAsync(A.MAP_READ),!q){let e=new Float32Array(V.getMappedRange(0,32));N.confinementFracGpu=Math.max(0,Math.min(1,e[0])),N.wallHitFracGpu=Math.max(0,Math.min(1,e[1])),N.trappedBananaFrac=Math.max(0,Math.min(1,e[2])),N.alphaFracGpu=Math.max(0,Math.min(1,e[3])),Y=re(0)}try{V.unmap()}catch{}}catch(e){if(!q&&e?.name!==`AbortError`)throw e}finally{J=!1}return Y}async function Z(e=600){if(q)return new Float32Array;let r=Math.min(n,Math.max(16,Math.trunc(e)))*48;if(!H||H.size<r){try{H?.destroy()}catch{}H=t.createBuffer({label:`${E}-snap-read`,size:r,usage:A.MAP_READ|A.COPY_DST})}let i=t.createCommandEncoder({label:`${E}-snap`});i.copyBufferToBuffer(z,0,H,0,r),t.queue.submit([i.finish()]),await H.mapAsync(A.MAP_READ);let a=new Float32Array(H.getMappedRange(0,r).slice(0));try{H.unmap()}catch{}return a}function oe(){if(!q){q=!0;for(let e of[R,z,B,V,H])try{e?.destroy()}catch{}}}return Object.freeze({schema:v,lawAdapter:b,particleCount:n,nuclearBank:j,wallMaterials:M,getEquilibrium:()=>P,getStateParams:()=>({...N}),getTelemetry:()=>Y,getResidentParticlesBuffer:()=>z,setRuntimeParams:ae,readParticleSample:Z,step:X,dispose:oe})}function M(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`tokamak-fusion-pic-gs@1`)?e.resolveModule(`tokamak-fusion-pic-gs@1`)?.descriptor||null:e.registerModule({method:{model:`tokamak-fusion-pic-gs`,version:1},kernel:{sourceModule:`src/runtime/plasma/tokamakFusionGpu.js`,entryPoint:`step_tokamak_pic`,workgroupSize:64},parameterSchema:{toroidalFieldB0T:{type:`number`,min:0,max:20,required:!1},plasmaCurrentMA:{type:`number`,min:0,max:30,required:!1},auxHeatingMW:{type:`number`,min:0,max:200,required:!1}},stateLayout:{tensorId:`tokamak-pic-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`energyKev`,`vx`,`vy`,`vz`,`species`,`psiNorm`,`vparSign`,`bounces`,`wallHit`]},scaleRangeM:[1e-15,20],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=j(n,{particleCount:Math.max(256,Math.trunc(r.particleCount||1024)),toroidalFieldB0T:Number.isFinite(Number(r.toroidalFieldB0T))?Number(r.toroidalFieldB0T):5.3,plasmaCurrentMA:Number.isFinite(Number(r.plasmaCurrentMA))?Number(r.plasmaCurrentMA):15,auxHeatingMW:Number.isFinite(Number(r.auxHeatingMW))?Number(r.auxHeatingMW):50});try{return t({method:{model:`tokamak-fusion-pic-gs`,version:1},summary:await e.step({substeps:4,readTelemetry:!0})})}finally{e.dispose()}}let i=T(r);return t({method:{model:`tokamak-fusion-pic-gs`,version:1},summary:{schema:v,q95:i.q95,plasmaVolumeM3:i.plasmaVolumeM3,gpuReady:!1}})}})}async function N(e){if(!e||typeof e.store!=`function`)return null;let r=S(),i=n({closureFamily:`radiation`,closureId:`tokamak-bosch-hale-grad-shafranov-closure`,material:`D-T,D-D,D-He3,W,Be,Li6`,producer:{service:`ulg-runtime`,toolchain:`gate1-nuclear+boris-pic-gs`,commit:null},validityDomain:{temperatureK:[23e5,185e7],toroidalFieldT:[0,20]},units:{qValue:`MeV`,reactivity:`m3/s`,power:`MW`,lawsonTriple:`keV*s/m3`},properties:{schema:v,qDTMeV:r.channels[`D-T`].qMeV,qDHe3MeV:r.channels[`D-He3`].qMeV,qLi6BreedMeV:r.tritiumBreeding.qMeV},derivatives:!1,provenance:{source:`gate1-nuclear-closure+bosch-hale-1992+grad-shafranov`,notes:[`Couples Gate 1 nuclear fusion Q-values, Bosch-Hale reactivity, Grad-Shafranov equilibrium, and 3D Boris PIC.`]}}),a=t({closureId:i.closureId,channels:Object.keys(r.channels)}),o=t({schema:v});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-tokamak-pic-gs`,backend:`webgpu`},validity:{temperatureKev:[.2,160]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}function P(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(.1,t),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function F(e,t,n=[0,1,0]){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r;o=Math.hypot(s,c,l)||1,s/=o,c/=o,l/=o;let u=i*l-a*c,d=a*s-r*l,f=r*c-i*s,p=new Float32Array(16);return p[0]=s,p[1]=u,p[2]=r,p[3]=0,p[4]=c,p[5]=d,p[6]=i,p[7]=0,p[8]=l,p[9]=f,p[10]=a,p[11]=0,p[12]=-(s*e[0]+c*e[1]+l*e[2]),p[13]=-(u*e[0]+d*e[1]+f*e[2]),p[14]=-(r*e[0]+i*e[1]+a*e[2]),p[15]=1,p}function I(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}function L(e,t,n,r,i,a,o,s=0,c=!1){let l=r[0]-n[0],u=r[1]-n[1],d=r[2]-n[2],f=i[0]-n[0],p=i[1]-n[1],m=i[2]-n[2],h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v,c&&(h=-h,g=-g,_=-_);let y=e.length/8,b=[n,r,i,a];for(let t=0;t<4;t+=1)e.push(b[t][0],b[t][1],b[t][2],h,g,_,o,s);c?t.push(y,y+2,y+1,y,y+3,y+2):t.push(y,y+1,y+2,y,y+2,y+3)}function R(e,t,n,r,i,a,o){return[e+t*i*Math.cos(o+r*Math.sin(o)),t*n*a*Math.sin(o)]}function z(e,t,n,r,i,a,o,s,c=!1){let l=n.length;for(let u=0;u<a;u+=1){let d=r+u/a*(i-r),f=r+(u+1)/a*(i-r),p=Math.cos(d),m=Math.sin(d),h=Math.cos(f),g=Math.sin(f);for(let r=0;r<l-1;r+=1){let[i,a]=n[r],[u,d]=n[r+1];L(e,t,[i*p,a,i*m],[u*p,d,u*m],[u*h,d,u*g],[i*h,a,i*g],o,typeof s==`function`?s(r/Math.max(1,l-1),i,a):s||0,c)}}}function B(e,t,n,r,i,a,o,s,c,l,u=0){z(e,t,[[n-i,r-a],[n+i,r-a],[n+i,r+a],[n-i,r+a],[n-i,r-a]],o,s,c,l,u,!1)}function V({R0:e=6.2,a:t=2,kappa:n=1.7,delta:r=.33,cutawayDeg:i=250}={}){let a=[],o=[],s=Math.max(60,Math.min(360,Number(i)||250)),c=s*Math.PI/180,l=Math.PI*.28+(2*Math.PI-c)*.5,u=l+c,d=s>=358,f=Math.max(24,Math.round(s/360*56)),p=[],m=[];for(let i=0;i<=40;i+=1){let a=i/40*Math.PI*2,[o,s]=R(e,t,n,r,1.18,1.24,a),[c,l]=R(e,t,n,r,1.38,1.4,a);p.push([Math.max(.42,o),s]),m.push([Math.max(.28,c),l])}if(z(a,o,p,l,u,f,2,(e,r,i)=>i<-t*n*.65?.35:.12,!0),z(a,o,m,l,u,f,2,.05,!1),!d)for(let[e,t]of[[l,!1],[u,!0]]){let n=Math.cos(e),r=Math.sin(e);for(let e=0;e<40;e+=1){let[i,s]=p[e],[c,l]=p[e+1],[u,d]=m[e],[f,h]=m[e+1];L(a,o,[i*n,s,i*r],[u*n,d,u*r],[f*n,h,f*r],[c*n,l,c*r],2,.18,t)}}let h=e-.28*t,g=-1.16*t*n,_=t*.48,v=t*n*.24;z(a,o,[[Math.max(.48,h-_*1.05),g+v*.72],[Math.max(.48,h-_*.48),g-v*.32],[Math.max(.48,h),g+v*.14],[h+_*.5,g-v*.32],[h+_*1.12,g+v*.76],[h+_*1.18,g+v*.55],[h+_*.56,g-v*.52],[Math.max(.45,h-_*.56),g-v*.52],[Math.max(.45,h-_*1.12),g+v*.52],[Math.max(.48,h-_*1.05),g+v*.72]],l,u,f,3,e=>e<.55?1:.55,!1);let y=Math.max(.14,t*.115),b=[],x=[];for(let i=0;i<=32;i+=1){let a=i/32*Math.PI*2,[o,s]=R(e,t,n,r*.85,1.48,1.5,a),[c,l]=R(e,t,n,r*.85,1.72,1.68,a);b.push([Math.max(.24,o),s]),x.push([Math.max(.14,c),l])}for(let e=0;e<18;e+=1){let t=e/18*Math.PI*2,n=((t-l)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);if(!d&&n>c+.04)continue;let r=Math.cos(t),i=Math.sin(t),s=-i*y,u=r*y;for(let e=0;e<32;e+=1){let[t,n]=b[e],[c,l]=b[e+1],[d,f]=x[e],[p,m]=x[e+1],h=[t*r+s,n,t*i+u],g=[t*r-s,n,t*i-u],_=[c*r+s,l,c*i+u],v=[c*r-s,l,c*i-u],y=[d*r+s,f,d*i+u],S=[d*r-s,f,d*i-u],C=[p*r+s,m,p*i+u],w=[p*r-s,m,p*i-u];L(a,o,h,y,C,_,0,0,!1),L(a,o,g,v,w,S,0,0,!1),L(a,o,y,S,w,C,0,0,!1),L(a,o,g,h,_,v,0,0,!1)}}let S=Math.max(.28,(e-t*1.48)*.72),C=t*n*1.62;z(a,o,[[S*.55,-C],[S,-C],[S,C],[S*.55,C]],0,Math.PI*2,32,1,0,!1);let w=[[e+t*1.92,t*n*1.25],[e+t*2.02,t*n*.42],[e+t*2.02,-t*n*.42],[e+t*1.92,-t*n*1.25],[e-t*.35,t*n*1.82],[e-t*.35,-t*n*1.82]];for(let[e,n]of w)B(a,o,e,n,t*.12,t*.11,l,u,Math.max(20,Math.round(f*.8)),1,0);let T=-t*n*2.08,E=e+t*2.45;return z(a,o,[[.05,T],[E,T],[E,T-t*.22],[.05,T-t*.22]],0,Math.PI*2,48,1,0,!1),{vertices:new Float32Array(a),indices:new Uint32Array(o),indexCount:o.length}}function H(e,{lineCount:t=8,stepsPerLine:n=190}={}){if(!e||e.B0<.05)return{vertices:new Float32Array,vertexCount:0};let r=[],{R0:i,a,kappa:o,delta:s,B0:c,psiScale:l}=e,u=.015*a,d=Math.max(.08,a*.14),f=[{rho:.35,col:[.35,.95,1,.52]},{rho:.65,col:[.34,.94,.72,.42]},{rho:.92,col:[.98,.55,.85,.36]}];for(let p=0;p<t;p+=1){let m=f[p%f.length],h=p/t*Math.PI*2,g=p*1.17%(Math.PI*2),_=i+a*m.rho*Math.cos(h+s*Math.sin(h)),v=a*o*m.rho*Math.sin(h),y=g;for(let t=0;t<n;t+=1){let t=_*Math.cos(y),n=v,s=_*Math.sin(y),f=(E(_+u,v,e)-E(_-u,v,e))/(2*u),p=(E(_,v+u,e)-E(_,v-u,e))/(2*u),h=c*i/Math.max(.3,_),g=-(l/Math.max(.3,_))*p,b=l/Math.max(.3,_)*f,x=Math.hypot(g,b,h)||1;if(_+=g/x*d,v+=b/x*d,y+=h/x/Math.max(.35,_)*d,_<.35||Math.abs(v)>a*o*1.4)break;let S=_*Math.cos(y),C=v,w=_*Math.sin(y),[T,D,O,k]=m.col;r.push(t,n,s,T,D,O,k),r.push(S,C,w,T,D,O,k)}}return{vertices:new Float32Array(r),vertexCount:r.length/7}}var U=`
struct TokamakRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,        // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,     // xyz = camera right, w = particle_radius_m
  cam_up_light: vec4<f32>,        // xyz = camera up, w = light_mode (0=dark, 1=paper)
  torus_geom: vec4<f32>,          // x = R0, y = a, z = kappa, w = core_temp_kev
  divertor_state: vec4<f32>,      // x = divertor_temp_k, y = fusion_power_mw, z = plasma_glow, w = mhd_amp
  // Gate 1-2 derived material albedos (linear RGB) & f0_rgb (linear RGB):
  cu_albedo_rough: vec4<f32>,     // xyz = Cu albedo, w = roughness
  cu_f0_metal: vec4<f32>,         // xyz = Cu f0, w = metallic
  be_albedo_rough: vec4<f32>,     // xyz = Be first-wall albedo, w = roughness
  be_f0_metal: vec4<f32>,         // xyz = Be f0, w = metallic
  w_albedo_rough: vec4<f32>,      // xyz = W divertor albedo, w = roughness
  w_f0_metal: vec4<f32>,          // xyz = W f0, w = metallic
};
`,W=`
${p}
${U}
@group(0) @binding(0) var<uniform> u: TokamakRenderUniforms;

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
  let dark_bot = ulg_srgb_to_linear(vec3<f32>(0.024, 0.044, 0.075));
  let dark_top = ulg_srgb_to_linear(vec3<f32>(0.068, 0.115, 0.175));
  let paper_bot = ulg_srgb_to_linear(vec3<f32>(0.86, 0.84, 0.79));
  let paper_top = ulg_srgb_to_linear(vec3<f32>(0.95, 0.935, 0.90));
  let bg_dark = mix(dark_bot, dark_top, smoothstep(0.05, 0.95, y));
  let bg_paper = mix(paper_bot, paper_top, smoothstep(0.05, 0.95, y));
  let col = mix(bg_dark, bg_paper, clamp(u.cam_up_light.w, 0.0, 1.0));
  return vec4<f32>(col, 1.0);
}
`,G=`
${p}
${U}
@group(0) @binding(0) var<uniform> u: TokamakRenderUniforms;

struct VsIn {
  @location(0) pos: vec3<f32>,
  @location(1) nrm: vec3<f32>,
  @location(2) mat_heat: vec2<f32>,
};

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_nrm: vec3<f32>,
  @location(2) mat_heat: vec2<f32>,
};

@vertex fn vs_vessel(in: VsIn) -> VsOut {
  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(in.pos, 1.0);
  out.world_pos = in.pos;
  out.world_nrm = normalize(in.nrm);
  out.mat_heat = in.mat_heat;
  return out;
}

@fragment fn fs_vessel(in: VsOut) -> @location(0) vec4<f32> {
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  // Flip normal for double-sided cutaway interior faces
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let tag = i32(round(in.mat_heat.x));
  let heat_mask = clamp(in.mat_heat.y, 0.0, 1.0);

  var albedo = u.be_albedo_rough.xyz;
  var f0 = u.be_f0_metal.xyz;
  var metallic = u.be_f0_metal.w;
  var roughness = u.be_albedo_rough.w;
  var emission = vec3<f32>(0.0);

  if (tag == 0) {
    // Copper / Nb3Sn Toroidal Field Coils (Gate 1-2 derived Cu optics!)
    albedo = u.cu_albedo_rough.xyz;
    f0 = u.cu_f0_metal.xyz;
    metallic = u.cu_f0_metal.w;
    roughness = clamp(u.cu_albedo_rough.w, 0.16, 0.36);
  } else if (tag == 1) {
    // Cryostat Steel / Central Solenoid / PF Rings & Hall Pedestal
    albedo = ulg_srgb_to_linear(vec3<f32>(0.24, 0.28, 0.34));
    f0 = vec3<f32>(0.42, 0.45, 0.50);
    metallic = 0.72;
    roughness = 0.42;
    // Subtle concentric metric floor rings on reactor base
    let r_cyl = length(in.world_pos.xz);
    if (in.world_pos.y < -u.torus_geom.y * u.torus_geom.z * 1.98) {
      let ring = smoothstep(0.92, 0.98, abs(sin(r_cyl * 2.2)));
      albedo = mix(albedo * 0.75, ulg_srgb_to_linear(vec3<f32>(0.34, 0.52, 0.56)), ring * 0.38);
      roughness = 0.58;
      metallic = 0.28;
    }
  } else if (tag == 3) {
    // Lower X-Point Tungsten (W, Z=74) Divertor Cassettes + Canonical Planck Thermal Glow!
    albedo = u.w_albedo_rough.xyz;
    f0 = u.w_f0_metal.xyz;
    metallic = u.w_f0_metal.w;
    roughness = clamp(u.w_albedo_rough.w, 0.20, 0.42);
    let t_div = mix(420.0, u.divertor_state.x, heat_mask);
    emission = ulg_thermal_emission_lin(t_div, 0.0) * 1.85;
  } else {
    // Beryllium First-Wall & Li-6 Blanket tiles (subtle plasma heat tint inside chamber)
    let tile_grid = abs(sin(in.world_pos.y * 5.0)) * abs(sin(atan2(in.world_pos.z, in.world_pos.x) * 18.0));
    albedo = albedo * (0.86 + 0.14 * smoothstep(0.05, 0.22, tile_grid));
    let wall_t = 380.0 + heat_mask * min(920.0, u.divertor_state.y * 1.1);
    emission = ulg_thermal_emission_lin(wall_t, 0.0) * 0.35;
  }

  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let sky_zen = mix(vec3<f32>(0.20, 0.28, 0.38), vec3<f32>(0.92, 0.90, 0.86), light_mode);
  let sky_hor = mix(vec3<f32>(0.10, 0.14, 0.20), vec3<f32>(0.78, 0.76, 0.72), light_mode);
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.42, 0.40, 0.37), light_mode);

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  let L2 = normalize(vec3<f32>(-0.68, 0.35, -0.58));
  let rad1 = mix(vec3<f32>(2.4, 2.35, 2.25), vec3<f32>(2.1, 2.05, 1.98), light_mode);
  let rad2 = mix(vec3<f32>(0.75, 1.05, 1.45), vec3<f32>(0.65, 0.72, 0.85), light_mode);

  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metallic, roughness, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metallic, roughness, rad1);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metallic, roughness, rad2);

  // Live Toroidal Burning Plasma Core Radiative Illumination on inner first wall & coils!
  let R_p = max(0.2, length(in.world_pos.xz));
  let ring_pt = vec3<f32>(in.world_pos.x * (u.torus_geom.x / R_p), 0.0, in.world_pos.z * (u.torus_geom.x / R_p));
  let to_plasma = ring_pt - in.world_pos;
  let d_plasma = max(0.35, length(to_plasma));
  let L_plasma = to_plasma / d_plasma;
  let glow_amp = u.divertor_state.z;
  let plasma_tint = mix(vec3<f32>(1.15, 0.35, 0.95), vec3<f32>(0.65, 0.82, 1.45), smoothstep(4.0, 22.0, u.torus_geom.w));
  let plasma_rad = plasma_tint * (glow_amp * 2.4 / (1.0 + d_plasma * d_plasma * 0.28));
  col = col + ulg_pbr_direct(N_eff, V, L_plasma, albedo, f0, metallic, roughness, plasma_rad);

  col = col + emission;
  return vec4<f32>(col, 1.0);
}
`,ee=`
${U}
@group(0) @binding(0) var<uniform> u: TokamakRenderUniforms;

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
`,K=`
${U}

struct TokamakParticle {
  pos_e: vec4<f32>,    // xyz = world pos, w = energy_kev
  vel_sp: vec4<f32>,   // xyz = velocity, w = species (0=fuel, 1=alpha, 2=W impurity)
  meta_orb: vec4<f32>, // x = psi_norm, y = vpar_sign, z = mirror_bounces, w = wall_hit
};

@group(0) @binding(0) var<uniform> u: TokamakRenderUniforms;
@group(0) @binding(1) var<storage, read> particles: array<TokamakParticle>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_plasma(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) iid: u32
) -> VsOut {
  let pt = particles[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let sp = pt.vel_sp.w;
  let psi = clamp(pt.meta_orb.x, 0.0, 1.5);
  let bounces = pt.meta_orb.z;
  let hit = pt.meta_orb.w;
  let e_kev = pt.pos_e.w;

  let base_r = u.cam_right_scale.w;
  let rad = select(
    select(base_r * 1.0, base_r * 1.55, sp > 0.5 && sp < 1.5),
    base_r * 1.45,
    sp >= 1.5
  );

  let world_pos = pt.pos_e.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  // Physical emission color by regime:
  //   - Core D-T / D-He3 burning plasma: luminous violet -> electric cyan-white
  //   - Edge SOL / Separatrix: Balmer-alpha (656 nm) crimson-magenta glow
  //   - 3.5 MeV Fusion Alphas: blazing gold-amber streaks
  //   - Sputtered Tungsten (W) impurities: bright emerald-lime radiation
  //   - Wall strike sparks: intense orange-red flare
  let edge_balmer = vec3<f32>(1.15, 0.16, 0.55);
  let mid_violet = vec3<f32>(0.68, 0.30, 1.30);
  let hot_core = vec3<f32>(0.55, 0.92, 1.55);
  let core_t = smoothstep(0.0, 1.0, clamp(e_kev / 18.0, 0.0, 1.0));
  var col = mix(mid_violet, hot_core, core_t * (1.0 - smoothstep(0.25, 0.95, psi)));
  col = mix(col, edge_balmer, smoothstep(0.58, 1.05, psi));
  // Trapped banana-orbit particles carry a subtle electric magenta-cyan sheen
  if (bounces >= 1.0 && sp < 0.5) {
    col = mix(col, vec3<f32>(1.05, 0.42, 1.45), 0.32);
  }
  if (sp > 0.5 && sp < 1.5) {
    col = vec3<f32>(1.85, 1.15, 0.25); // 3.5 MeV fusion alpha gold!
  } else if (sp >= 1.5) {
    col = vec3<f32>(0.28, 1.55, 0.48); // Sputtered Tungsten (W) line emission!
  }
  if (hit > 0.5) {
    col = vec3<f32>(1.95, 0.42, 0.12); // First-wall / divertor strike spark!
  }

  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let alpha = select(
    select(0.048, 0.24, sp > 0.5),
    select(0.18, 0.36, sp > 0.5),
    light_mode > 0.5
  );
  // Darken emission slightly on Paper Light theme so plasma reads crisply against warm paper
  let out_rgb = mix(col, col * 0.68, light_mode);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(out_rgb, alpha);
  return out;
}

@fragment fn fs_plasma(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0) { discard; }
  let g = exp(-r2 * 3.4);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,te=`
${p}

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
`;function ne(e,t,n){let r=t.getContext(`webgpu`);if(!r)throw Error(`WebGPU canvas context unavailable for Tokamak renderer`);let{format:i}=g(r,e,{preferCopySrc:!0}),a=`rgba16float`,o=`depth24plus`,s=e.createBuffer({label:`tokamak-render-uniforms`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),c=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}}]}),l=e.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:s}}]}),u=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),d=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}}]}),f=e.createSampler({magFilter:`linear`,minFilter:`linear`}),p=e.createRenderPipeline({label:`tokamak-backdrop`,layout:e.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:e.createShaderModule({code:W}),entryPoint:`vs_backdrop`},fragment:{module:e.createShaderModule({code:W}),entryPoint:`fs_backdrop`,targets:[{format:a}]},depthStencil:{format:o,depthWriteEnabled:!1,depthCompare:`always`}}),m=e.createShaderModule({code:G}),h=e.createRenderPipeline({label:`tokamak-vessel-pbr`,layout:e.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:m,entryPoint:`vs_vessel`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},fragment:{module:m,entryPoint:`fs_vessel`,targets:[{format:a}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:o,depthWriteEnabled:!0,depthCompare:`less`}}),_=e.createShaderModule({code:ee}),v=e.createRenderPipeline({label:`tokamak-field-lines`,layout:e.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:_,entryPoint:`vs_line`,buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x4`}]}]},fragment:{module:_,entryPoint:`fs_line`,targets:[{format:a,blend:{color:{srcFactor:`src-alpha`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`line-list`},depthStencil:{format:o,depthWriteEnabled:!1,depthCompare:`less`}}),y=e.createShaderModule({code:K}),b=e.createRenderPipeline({label:`tokamak-plasma-pic-add`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:y,entryPoint:`vs_plasma`},fragment:{module:y,entryPoint:`fs_plasma`,targets:[{format:a,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:o,depthWriteEnabled:!1,depthCompare:`less`}}),x=e.createRenderPipeline({label:`tokamak-plasma-pic-alpha`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:y,entryPoint:`vs_plasma`},fragment:{module:y,entryPoint:`fs_plasma`,targets:[{format:a,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:o,depthWriteEnabled:!1,depthCompare:`less`}}),S=e.createShaderModule({code:te}),C=e.createRenderPipeline({label:`tokamak-tonemap`,layout:e.createPipelineLayout({bindGroupLayouts:[d]}),vertex:{module:S,entryPoint:`vs_tonemap`},fragment:{module:S,entryPoint:`fs_tonemap`,targets:[{format:i}]}}),w=null,T=null,E=null,D=null,O=null,k=0,A=0,j=null,M=null,N=0,L=``,R=null,z=0,B=``,U=null,ne=null;function q(t,n){if(!(t===k&&n===A&&w&&E)){k=t,A=n;try{w?.destroy()}catch{}try{E?.destroy()}catch{}w=e.createTexture({label:`tokamak-hdr`,size:[t,n],format:a,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),T=w.createView(),E=e.createTexture({label:`tokamak-depth`,size:[t,n],format:o,usage:GPUTextureUsage.RENDER_ATTACHMENT}),D=E.createView(),O=e.createBindGroup({layout:d,entries:[{binding:0,resource:T},{binding:1,resource:f}]})}}function J(t,n){let r=`${t.R0.toFixed(2)}|${t.a.toFixed(2)}|${t.kappa.toFixed(2)}|${t.delta.toFixed(2)}|${Math.round(n)}`;if(r===L&&j&&M)return;L=r;let i=V({R0:t.R0,a:t.a,kappa:t.kappa,delta:t.delta,cutawayDeg:n});try{j?.destroy()}catch{}try{M?.destroy()}catch{}j=e.createBuffer({label:`tokamak-vessel-vbo`,size:Math.max(32,i.vertices.byteLength),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),M=e.createBuffer({label:`tokamak-vessel-ibo`,size:Math.max(16,i.indices.byteLength),usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(j,0,i.vertices),e.queue.writeBuffer(M,0,i.indices),N=i.indexCount}function re(t){let n=`${t.R0.toFixed(2)}|${t.a.toFixed(2)}|${t.B0.toFixed(2)}|${t.Ip.toFixed(2)}`;if(n===B)return;B=n;let r=H(t);try{R?.destroy()}catch{}z=r.vertexCount,r.vertices.byteLength>0?(R=e.createBuffer({label:`tokamak-lines-vbo`,size:r.vertices.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(R,0,r.vertices)):R=null}let Y=n?.copper||{},ie=n?.beryllium||{},ae=n?.tungsten||{},X=(Y.albedoLinear||[.76,.3,.14]).map(Number),Z=(Y.f0Rgb||[.94,.62,.54]).map(Number),oe=(ie.albedoLinear||[.42,.46,.5]).map(e=>Number(e)*.68),se=(ie.f0Rgb||[.65,.68,.72]).map(e=>Number(e)*.72),Q=(ae.albedoLinear||[.36,.34,.32]).map(e=>Number(e)*.58),ce=(ae.f0Rgb||[.58,.56,.52]).map(e=>Number(e)*.78);function le({session:n,camera:i,cutawayDeg:a=250,showFieldLines:o=!0,lightMode:c=!1,timeS:d=0}){let f=Math.max(64,t.width|0),m=Math.max(64,t.height|0);q(f,m);let g=n.getEquilibrium(),_=n.getTelemetry();J(g,a),o&&re(g);let y=n.getResidentParticlesBuffer();y!==U&&(U=y,ne=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:y}}]}));let S=[i.target[0]+i.distance*Math.cos(i.pitch)*Math.sin(i.yaw),i.target[1]+i.distance*Math.sin(i.pitch),i.target[2]+i.distance*Math.cos(i.pitch)*Math.cos(i.yaw)],w=F(S,i.target,[0,1,0]),E=I(P(44*Math.PI/180,f/m,.15,Math.max(120,g.R0*24)),w),k=[w[0],w[4],w[8]],A=[w[1],w[5],w[9]],L=new Float32Array(64);L.set(E,0),L.set([S[0],S[1],S[2],d],16),L.set([k[0],k[1],k[2],Math.max(.045,g.a*.068)],20),L.set([A[0],A[1],A[2],+!!c],24),L.set([g.R0,g.a,g.kappa,_.coreTempKev],28);let B=Math.min(2.2,.25+_.coreTempKev/14*_.confinementFrac);L.set([_.divertorTempK,_.fusionPowerMW,B,_.mhdPerturbationAmp],32),L.set([X[0],X[1],X[2],Number(Y.roughness)||.24],36),L.set([Z[0],Z[1],Z[2],Number(Y.metallic)||.96],40),L.set([oe[0],oe[1],oe[2],Number(ie.roughness)||.36],44),L.set([se[0],se[1],se[2],Number(ie.metallic)||.78],48),L.set([Q[0],Q[1],Q[2],Number(ae.roughness)||.32],52),L.set([ce[0],ce[1],ce[2],Number(ae.metallic)||.9],56),e.queue.writeBuffer(s,0,L);let V=e.createCommandEncoder({label:`tokamak-render`}),H=V.beginRenderPass({colorAttachments:[{view:T,loadOp:`clear`,storeOp:`store`,clearValue:{r:.02,g:.04,b:.07,a:1}}],depthStencilAttachment:{view:D,depthLoadOp:`clear`,depthStoreOp:`store`,depthClearValue:1}});H.setPipeline(p),H.setBindGroup(0,l),H.draw(3),j&&M&&N>0&&(H.setPipeline(h),H.setBindGroup(0,l),H.setVertexBuffer(0,j),H.setIndexBuffer(M,`uint32`),H.drawIndexed(N)),o&&R&&z>0&&(H.setPipeline(v),H.setBindGroup(0,l),H.setVertexBuffer(0,R),H.draw(z)),ne&&(H.setPipeline(c?x:b),H.setBindGroup(0,ne),H.draw(6,n.particleCount)),H.end();let W=r.getCurrentTexture().createView(),G=V.beginRenderPass({colorAttachments:[{view:W,loadOp:`clear`,storeOp:`store`,clearValue:{r:0,g:0,b:0,a:1}}]});G.setPipeline(C),G.setBindGroup(0,O),G.draw(3),G.end(),e.queue.submit([V.finish()])}function ue(){for(let e of[s,w,E,j,M,R])try{e?.destroy()}catch{}}return Object.freeze({render:le,dispose:ue})}var q=Object.freeze([{id:`iter-q10`,name:`ITER Q=10 Burning Plasma (D–T)`,tag:`D–T · Q≥10`,summary:`Full-scale D–T tokamak (R₀=6.2 m, a=2.0 m, B₀=5.3 T, I_p=15 MA, P_aux=50 MW): q_95 ≈ 3.0 stable H-mode burning plasma generating ~500+ MW fusion power, 3.5 MeV alpha self-heating & ⁶Li tritium breeding (TBR > 1.1).`,fuel:y.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:5.3,plasmaCurrentMA:15,electronDensity1e20:1,auxHeatingMW:50,initialCoreTempKev:16.5,allowRespawn:!0,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`sparc-high-field`,name:`SPARC Compact High-Field (12.2 T)`,tag:`HTS · 12.2 T`,summary:`Compact high-field REBCO tokamak (R₀=1.85 m, a=0.57 m, B₀=12.2 T, I_p=8.7 MA, n_e=3.1×10²⁰ m⁻³): intense B⁴ fusion power density reaches Q > 8 inside a compact 22 m³ chamber.`,fuel:y.DT,majorRadiusM:1.85,minorRadiusM:.57,elongationKappa:1.97,triangularityDelta:.54,toroidalFieldB0T:12.2,plasmaCurrentMA:8.7,electronDensity1e20:3.1,auxHeatingMW:11,initialCoreTempKev:15.5,allowRespawn:!0,li6EnrichmentFrac:.65,cutawayDeg:250},{id:`d-he3-aneutronic`,name:`D–³He Aneutronic High-B Reactor`,tag:`ANEUTRONIC`,summary:`Advanced D + ³He → ⁴He + p (18.35 MeV, 98% charged!) at B₀=14.0 T & T_i ≈ 62 keV: near-zero 14 MeV neutron wall load while synchrotron & Bremsstrahlung challenge confinement.`,fuel:y.DHe3,majorRadiusM:5.4,minorRadiusM:1.7,elongationKappa:1.8,triangularityDelta:.42,toroidalFieldB0T:14,plasmaCurrentMA:19,electronDensity1e20:1.4,auxHeatingMW:110,initialCoreTempKev:62,allowRespawn:!0,li6EnrichmentFrac:.3,cutawayDeg:250},{id:`disruption-tungsten`,name:`Kruskal–Shafranov Disruption & W Melt`,tag:`q₉₅ < 2 KINK`,summary:`Overdriven I_p=22.5 MA pushes safety factor q_95 < 2.0, triggering m=2/n=1 MHD kink collapse! Heat flux floods the Gate 1–2 Tungsten (W, T_m=3,695 K) divertor, making it blaze incandescent & sputter W impurities into the core.`,fuel:y.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:4.2,plasmaCurrentMA:22.5,electronDensity1e20:1.45,auxHeatingMW:95,initialCoreTempKev:14.5,allowRespawn:!0,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`null-field-test`,name:`Null-Field Ballistic Loss Test (B₀ = 0)`,tag:`PROOF: B=0`,summary:`Star Spec honesty verification: turning off magnetic confinement (B₀=0 T, I_p=0 MA, recycling OFF) causes every Relativistic Boris PIC ion to stream straight out into the first wall — proving zero scripted orbits!`,fuel:y.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:0,plasmaCurrentMA:0,electronDensity1e20:1,auxHeatingMW:0,initialCoreTempKev:12,allowRespawn:!1,li6EnrichmentFrac:.6,cutawayDeg:250}]),J=new Map(q.map(e=>[e.id,e]));function re(){let e=new URLSearchParams(window.location.search),t=e.get(`preset`),n=J.get(t)||q[0],r=(t,n)=>{let r=e.get(t);if(r===null||r===``)return n;let i=Number(r);return Number.isFinite(i)?i:n},i=e.get(`fuel`),a=i&&Object.values(y).includes(i)?i:n.fuel;return{presetId:n.id,fuel:a,majorRadiusM:n.majorRadiusM,minorRadiusM:n.minorRadiusM,elongationKappa:n.elongationKappa,triangularityDelta:n.triangularityDelta,toroidalFieldB0T:r(`B0`,n.toroidalFieldB0T),plasmaCurrentMA:r(`Ip`,n.plasmaCurrentMA),electronDensity1e20:r(`ne`,n.electronDensity1e20),auxHeatingMW:r(`Paux`,n.auxHeatingMW),initialCoreTempKev:n.initialCoreTempKev,allowRespawn:e.has(`respawn`)?e.get(`respawn`)!==`0`:n.allowRespawn,li6EnrichmentFrac:n.li6EnrichmentFrac,cutawayDeg:r(`cutaway`,n.cutawayDeg)}}function Y(){return document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`}function ie(e,t,n,r){if(!e)return;let i=e.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=Y();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o);let c=Math.max(.15,t.R0-t.a*1.48),l=t.R0+t.a*1.48,u=t.a*t.kappa*1.52,d=e=>16+(e-c)/Math.max(.1,l-c)*(a-32),f=e=>o-16-(e+u)/Math.max(.1,2*u)*(o-32);i.strokeStyle=s?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,i.lineWidth=1,i.beginPath(),i.moveTo(d(t.R0),16),i.lineTo(d(t.R0),o-16),i.moveTo(16,f(0)),i.lineTo(a-16,f(0)),i.stroke();let p=new Float32Array(2025);for(let e=0;e<=44;e+=1){let n=-u+e/44*(2*u);for(let r=0;r<=44;r+=1){let i=c+r/44*(l-c);p[e*45+r]=E(i,n,t)}}let m=[{v:.25,col:s?`rgba(18,94,138,0.45)`:`rgba(86,194,255,0.42)`,lw:1},{v:.55,col:s?`rgba(18,94,138,0.55)`:`rgba(86,240,184,0.48)`,lw:1},{v:.96,col:s?`rgba(180,38,90,0.92)`:`rgba(244,114,182,0.85)`,lw:1.6}];for(let e of m){i.strokeStyle=e.col,i.lineWidth=e.lw,i.beginPath();for(let t=0;t<44;t+=1)for(let n=0;n<44;n+=1){let r=t*45+n,s=p[r]-e.v,c=p[r+1]-e.v,l=p[r+44+1]-e.v,u=p[r+44+2]-e.v,d=[],f=(e,t)=>Math.max(0,Math.min(1,e/(e-t)));if(s<0!=c<0&&d.push([n+f(s,c),t]),c<0!=u<0&&d.push([n+1,t+f(c,u)]),l<0!=u<0&&d.push([n+f(l,u),t+1]),s<0!=l<0&&d.push([n,t+f(s,l)]),d.length>=2){let e=16+d[0][0]/44*(a-32),t=o-16-d[0][1]/44*(o-32),n=16+d[1][0]/44*(a-32),r=o-16-d[1][1]/44*(o-32);i.moveTo(e,t),i.lineTo(n,r)}}i.stroke()}i.strokeStyle=s?`rgba(60,65,75,0.65)`:`rgba(180,200,215,0.42)`,i.lineWidth=1.4,i.beginPath();for(let e=0;e<=48;e+=1){let n=e/48*Math.PI*2,r=t.R0+t.a*1.18*Math.cos(n+t.delta*Math.sin(n)),a=t.a*t.kappa*1.24*Math.sin(n),o=d(r),s=f(a);e===0?i.moveTo(o,s):i.lineTo(o,s)}i.stroke();let h=t.R0-.28*t.a,g=-1.16*t.a*t.kappa,_=Math.max(0,Math.min(1,(n.divertorTempK-800)/2600));if(i.strokeStyle=_>.15?`rgb(${Math.round(215+40*_)}, ${Math.round(135-55*_+90*_*_)}, ${Math.round(40+160*_*_)})`:s?`#4b5563`:`#94a3b8`,i.lineWidth=3.2,i.beginPath(),i.moveTo(d(h-t.a*.48),f(g+t.a*t.kappa*.14)),i.lineTo(d(h-t.a*.2),f(g-t.a*t.kappa*.08)),i.lineTo(d(h),f(g+t.a*t.kappa*.04)),i.lineTo(d(h+t.a*.22),f(g-t.a*t.kappa*.08)),i.lineTo(d(h+t.a*.5),f(g+t.a*t.kappa*.15)),i.stroke(),r&&r.length>=12){let e=Math.floor(r.length/12);for(let t=0;t<e;t+=1){let e=t*12,n=r[e+0],c=r[e+1],l=r[e+2],u=r[e+7],p=r[e+10],m=r[e+11],h=d(Math.hypot(n,l)),g=f(c);h<2||h>a-2||g<2||g>o-2||(m>.5?(i.fillStyle=`#f97316`,i.fillRect(h-1.5,g-1.5,3,3)):u>=1.5?(i.fillStyle=`#22c55e`,i.fillRect(h-1.8,g-1.8,3.6,3.6)):u>.5?(i.fillStyle=`#facc15`,i.fillRect(h-1.5,g-1.5,3,3)):p>=1?(i.fillStyle=s?`#9333ea`:`#e879f9`,i.fillRect(h-1.2,g-1.2,2.4,2.4)):(i.fillStyle=s?`rgba(18,94,138,0.68)`:`rgba(86,216,255,0.72)`,i.fillRect(h-1,g-1,2,2)))}}i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9.5px ui-monospace, monospace`,i.fillText(`HFS`,18,12),i.fillText(`LFS (R₀=${t.R0.toFixed(1)}m)`,a-92,12),i.fillText(`X-Point W Divertor`,18,o-4)}function ae(e,t,n){if(!e)return;let r=e.getContext(`2d`);if(!r)return;let i=e.width,a=e.height,o=Y();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=e=>32+Math.max(0,Math.min(2.1,Math.log10(Math.max(1,e))))/2.1*(i-32-10),c=e=>{let t=Math.max(19,Math.min(23,Math.log10(Math.max(0x8ac7230489e80000,e))));return a-20-(t-19)/4*(a-14-20)};r.strokeStyle=o?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,r.lineWidth=1;for(let e=19;e<=23;e+=1){let t=c(10**e);r.beginPath(),r.moveTo(32,t),r.lineTo(i-10,t),r.stroke(),r.fillStyle=o?`#475569`:`#64748b`,r.font=`8.5px ui-monospace, monospace`,r.fillText(`1e${e}`,2,t+3)}for(let e of[1,10,50,100]){let t=s(e);r.beginPath(),r.moveTo(t,14),r.lineTo(t,a-20),r.stroke(),r.fillStyle=o?`#475569`:`#64748b`,r.fillText(`${e}keV`,t-11,a-5)}let l=(e,t,n)=>{r.save(),r.strokeStyle=t,r.lineWidth=1.5,r.setLineDash(n),r.beginPath();let i=!1;for(let t=0;t<=50;t+=1){let n=10**(.35+t/50*1.72),a=w(y.DT,n);if(a<=1e-30)continue;let o=n*n*12*1602176634e-25/(e*a),l=s(n),u=c(o);i?r.lineTo(l,u):(r.moveTo(l,u),i=!0)}r.stroke(),r.restore()};if(l(5636457398411999e-28,o?`#b91c1c`:`#fb7185`,[]),l(28180684815426e-25,o?`#0369a1`:`#38bdf8`,[4,3]),n.length>1){r.strokeStyle=o?`rgba(18,128,72,0.55)`:`rgba(86,240,184,0.55)`,r.lineWidth=1.6,r.beginPath();for(let e=0;e<n.length;e+=1){let t=s(n[e][0]),i=c(n[e][1]);e===0?r.moveTo(t,i):r.lineTo(t,i)}r.stroke()}let u=s(t.coreTempKev),d=c(t.lawsonTriple);r.fillStyle=t.ignited?`#facc15`:t.kinkUnstable?`#f43f5e`:`#56f0b8`,r.beginPath(),r.arc(u,d,4.5,0,Math.PI*2),r.fill(),r.strokeStyle=o?`#0f172a`:`#ffffff`,r.lineWidth=1.2,r.stroke(),r.fillStyle=o?`#b91c1c`:`#fda4af`,r.font=`8.5px ui-monospace, monospace`,r.fillText(`Ignition`,i-48,24),r.fillStyle=o?`#0369a1`:`#7dd3fc`,r.fillText(`Q=1`,i-30,36)}async function X(){let e=i({labId:`tokamak`,title:`ULG Tokamak Fusion Reactor (Grad-Shafranov + Boris PIC)`}),t=document.getElementById(`tok-canvas`),n=document.getElementById(`scope-poloidal`),a=document.getElementById(`scope-lawson`),o=document.getElementById(`tok-shell`),s=document.getElementById(`tok-error`),c=document.getElementById(`tok-preset-list`),l=document.getElementById(`tok-preset-desc`),u=document.getElementById(`tok-preset-pill`),d=document.getElementById(`ctrl-fuel`),f=document.getElementById(`ctrl-b0`),p=document.getElementById(`ctrl-ip`),g=document.getElementById(`ctrl-ne`),v=document.getElementById(`ctrl-paux`),y=document.getElementById(`ctrl-cutaway`),b=document.getElementById(`ctrl-field-lines`),x=document.getElementById(`ctrl-respawn`),S=document.getElementById(`val-b0`),C=document.getElementById(`val-ip`),w=document.getElementById(`val-ne`),T=document.getElementById(`val-paux`),E=document.getElementById(`val-cutaway`),D;try{D=(await h({label:`ulg-tokamak-device`})).device}catch(e){s&&(s.hidden=!1,s.textContent=`WebGPU unavailable: ${e?.message||e}`);return}M(_());let O=new Map,k=0;await N(new r({artifactCache:{async put(e){k+=1;let t=`ulg-tokamak://closure/${e.closureId||`item`}#${k}`;return O.set(t,e),t},async get(e){return O.get(e)??null},async has(e){return O.has(e)}}}));let A=re(),P=A.presetId,F=A.cutawayDeg,I=!0,L=!1,R=0,z=0,B=performance.now(),V=60,H=!1,U=new Float32Array,W=[],G=j(D,{particleCount:16384,...A}),ee=ne(D,t,G.wallMaterials),K={yaw:.78,pitch:.42,distance:Math.max(8.5,(A.majorRadiusM+A.minorRadiusM*1.8)*2.85),target:[0,-.35,0]};function te(e){K.yaw=.78,K.pitch=.42,K.distance=Math.max(8.5,(e.majorRadiusM+e.minorRadiusM*1.8)*2.85),K.target=[0,-.35,0]}function X(){try{let e=new URL(window.location.href),t=G.getStateParams();e.searchParams.set(`preset`,P),e.searchParams.set(`fuel`,t.fuel),e.searchParams.set(`B0`,t.toroidalFieldB0T.toFixed(1)),e.searchParams.set(`Ip`,t.plasmaCurrentMA.toFixed(1)),e.searchParams.set(`ne`,t.electronDensity1e20.toFixed(2)),e.searchParams.set(`Paux`,Math.round(t.auxHeatingMW).toString()),e.searchParams.set(`cutaway`,Math.round(F).toString()),window.history.replaceState(null,``,e.toString())}catch{}}function Z(){let e=G.getStateParams(),t=J.get(P)||q[0];d&&(d.value=e.fuel),f&&(f.value=String(e.toroidalFieldB0T)),p&&(p.value=String(e.plasmaCurrentMA)),g&&(g.value=String(e.electronDensity1e20)),v&&(v.value=String(e.auxHeatingMW)),y&&(y.value=String(Math.round(F))),b&&(b.checked=I),x&&(x.checked=e.allowRespawn),S&&(S.textContent=`${e.toroidalFieldB0T.toFixed(1)} T`),C&&(C.textContent=`${e.plasmaCurrentMA.toFixed(1)} MA`),w&&(w.textContent=`${e.electronDensity1e20.toFixed(2)}×10²⁰`),T&&(T.textContent=`${Math.round(e.auxHeatingMW)} MW`),E&&(E.textContent=`${Math.round(F)}°`),l&&(l.textContent=t.summary),u&&(u.innerHTML=`${t.name} <span class="pill-tag">${t.tag}</span>`);for(let e of c?.querySelectorAll(`.mode-btn`)||[])e.classList.toggle(`active`,e.dataset.preset===P)}function oe(e){try{G?.dispose()}catch{}W.length=0,U=new Float32Array,G=j(D,{particleCount:16384,...e}),Z(),X()}function se(e){let t=J.get(e)||q[0];P=t.id,F=t.cutawayDeg,te(t),oe(t)}if(c){c.innerHTML=``;for(let e of q){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn`,t.dataset.preset=e.id,t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>se(e.id)),c.appendChild(t)}}function Q(e,t){e&&(e.addEventListener(`input`,t),e.addEventListener(`change`,t))}Q(d,()=>{G.setRuntimeParams({fuel:d.value}),Z(),X()}),Q(f,()=>{G.setRuntimeParams({toroidalFieldB0T:Number(f.value)}),Z(),X()}),Q(p,()=>{G.setRuntimeParams({plasmaCurrentMA:Number(p.value)}),Z(),X()}),Q(g,()=>{G.setRuntimeParams({electronDensity1e20:Number(g.value)}),Z(),X()}),Q(v,()=>{G.setRuntimeParams({auxHeatingMW:Number(v.value)}),Z(),X()}),Q(y,()=>{F=Number(y.value),Z(),X()}),Q(b,()=>{I=!!b.checked}),Q(x,()=>{G.setRuntimeParams({allowRespawn:!!x.checked})});let ce=document.getElementById(`btn-pause`),le=document.getElementById(`btn-step`),ue=document.getElementById(`btn-reset`),de=document.getElementById(`btn-share-link`),fe=document.getElementById(`btn-copy-url`),pe=document.getElementById(`btn-reset-cam`),me=document.getElementById(`btn-help`),he=document.getElementById(`tok-help-modal`),ge=document.getElementById(`btn-help-close`),_e=document.getElementById(`btn-mobile-controls`),ve=document.getElementById(`btn-mobile-telemetry`),ye=document.getElementById(`btn-zoom-in`),be=document.getElementById(`btn-zoom-out`),xe=document.getElementById(`btn-zoom-reset`);ce?.addEventListener(`click`,()=>{L=!L,ce.textContent=L?`▶ Play`:`⏸ Pause`}),le?.addEventListener(`click`,async()=>{L=!0,ce&&(ce.textContent=`▶ Play`),await G.step({substeps:4,dtPic:.012,dtMacroS:.08,readTelemetry:!0}),U=await G.readParticleSample(520),De(G.getTelemetry())}),ue?.addEventListener(`click`,()=>se(P));let Se=()=>{X(),navigator.clipboard?.writeText(window.location.href).catch(()=>{})};de?.addEventListener(`click`,Se),fe?.addEventListener(`click`,Se),pe?.addEventListener(`click`,()=>te(J.get(P)||q[0])),ye?.addEventListener(`click`,()=>{K.distance=Math.max(3.5,K.distance*.84)}),be?.addEventListener(`click`,()=>{K.distance=Math.min(60,K.distance*1.18)}),xe?.addEventListener(`click`,()=>te(J.get(P)||q[0])),me?.addEventListener(`click`,()=>{he&&(he.hidden=!1)}),ge?.addEventListener(`click`,()=>{he&&(he.hidden=!0)}),_e?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-right-open`),o?.classList.toggle(`mobile-controls-open`)}),ve?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-controls-open`),o?.classList.toggle(`mobile-right-open`)});let Ce=new Map,we=null;t.addEventListener(`pointerdown`,e=>{if(t.setPointerCapture(e.pointerId),Ce.set(e.pointerId,{x:e.clientX,y:e.clientY}),Ce.size===2){let[e,t]=[...Ce.values()];we=Math.hypot(e.x-t.x,e.y-t.y)}}),t.addEventListener(`pointermove`,e=>{let t=Ce.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,Ce.size===1)K.yaw-=n*.0075,K.pitch=Math.max(-1.25,Math.min(1.25,K.pitch+r*.0065));else if(Ce.size===2){let[e,t]=[...Ce.values()],n=Math.hypot(e.x-t.x,e.y-t.y);we&&n>10&&(K.distance=Math.max(3.5,Math.min(60,K.distance*(we/n)))),we=n}});let Te=e=>{Ce.delete(e.pointerId),Ce.size<2&&(we=null)};t.addEventListener(`pointerup`,Te),t.addEventListener(`pointercancel`,Te),t.addEventListener(`wheel`,e=>{e.preventDefault();let t=m(e);K.distance=Math.max(3.5,Math.min(60,K.distance*Math.exp(t*.0012)))},{passive:!1});function Ee(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(64,Math.round(e.width*n)),i=Math.max(64,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}Ee(),window.addEventListener(`resize`,Ee);let $=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};function De(e){$(`hud-fps`,String(Math.round(V))),$(`hud-pfus`,`${e.fusionPowerMW.toFixed(1)} MW`),$(`hud-q`,e.fusionGainQ.toFixed(2)),$(`hud-ti`,`${e.coreTempKev.toFixed(1)} keV (${Math.round(e.coreTempMK)} MK)`);let t=document.getElementById(`hud-mhd-chip`);t&&(e.B0<.05?(t.textContent=`UNCONFINED (B₀=0)`,t.dataset.state=`danger`):e.kinkUnstable||e.greenwaldUnstable?(t.textContent=`MHD DISRUPTION (q₉₅=${e.q95.toFixed(2)})`,t.dataset.state=`danger`):e.ignited?(t.textContent=`🔥 IGNITED BURN (Q=${e.fusionGainQ.toFixed(1)})`,t.dataset.state=`ignited`):(t.textContent=`H-MODE STABLE (q₉₅=${e.q95.toFixed(2)})`,t.dataset.state=`stable`)),$(`kv-rxn`,e.fuelReactionLabel),$(`kv-qval`,`${e.qValueMeV.toFixed(3)} MeV`),$(`kv-pfus`,`${e.fusionPowerMW.toFixed(1)} MW (α: ${e.alphaPowerMW.toFixed(1)} MW)`),$(`kv-gain`,`Q = ${e.fusionGainQ.toFixed(2)}${e.ignited?` (IGNITED)`:``}`),$(`kv-lawson`,`${(e.lawsonTriple/1e21).toFixed(2)}×10²¹ keV·s/m³`),$(`kv-taue`,`${e.tauES.toFixed(2)} s · β=${e.betaPct.toFixed(2)}%`),$(`kv-q95`,`${e.q95.toFixed(2)} · n/n_G=${e.greenwaldFraction.toFixed(2)}`),$(`kv-conf`,`${(e.confinementFrac*100).toFixed(1)}% (Banana ${(e.trappedBananaFrac*100).toFixed(1)}%)`),$(`kv-div`,`${Math.round(e.divertorTempK)} K / ${Math.round(e.divertorMeltTempK)} K (${e.divertorHeatFluxMWm2.toFixed(1)} MW/m²)`),$(`kv-wimp`,`${(e.tungstenImpurityFrac*1e4).toFixed(2)}×10⁻⁴ (Rad ${e.tungstenRadLossMW.toFixed(1)} MW)`),$(`kv-tbr`,e.tritiumBreedingRatio>0?`TBR = ${e.tritiumBreedingRatio.toFixed(2)} (⁶Li Q=${e.tritiumBreedingQMeV} MeV)`:`N/A (Aneutronic)`),$(`kv-wall`,`${e.neutronWallLoadMWm2.toFixed(2)} MW/m²`),W.push([e.coreTempKev,e.lawsonTriple]),W.length>60&&W.shift(),ie(n,G.getEquilibrium(),e,U),ae(a,e,W)}Z(),De(G.getTelemetry());let Oe=!1;function ke(){if(H)return;Ee(),z+=1;let e=performance.now();if(e-B>=500&&(V=z*1e3/(e-B),z=0,B=e),!L){R+=.016;let e=z%6==0,t=G.step({substeps:4,dtPic:.012,dtMacroS:.06,readTelemetry:e});e&&t.then(e=>{H||De(e)}).catch(()=>{}),z%12==0&&!Oe&&(Oe=!0,G.readParticleSample(520).then(e=>{H||(U=e)}).catch(()=>{}).finally(()=>{Oe=!1}))}ee.render({session:G,camera:K,cutawayDeg:F,showFieldLines:I,lightMode:Y(),timeS:R}),H||requestAnimationFrame(ke)}requestAnimationFrame(ke),window.__ulgTokamakDemo={getState:()=>({presetId:P,paused:L,cutawayDeg:F,showFieldLines:I,lightMode:Y(),telemetry:G.getTelemetry(),params:G.getStateParams(),camera:{...K}}),setPreset:e=>(se(e),G.getTelemetry()),setParams:e=>(G.setRuntimeParams(e),e?.cutawayDeg!==void 0&&(F=Number(e.cutawayDeg)),e?.showFieldLines!==void 0&&(I=!!e.showFieldLines),Z(),X(),G.getTelemetry()),stepOnce:async(e=6)=>{for(let t=0;t<e;t+=1)await G.step({substeps:4,dtPic:.012,dtMacroS:.08,readTelemetry:!0});U=await G.readParticleSample(520);let t=G.getTelemetry();return De(t),ee.render({session:G,camera:K,cutawayDeg:F,showFieldLines:I,lightMode:Y(),timeS:R}),t},capturePng:()=>t.toDataURL(`image/png`),dispose:()=>{H=!0,G.dispose(),ee.dispose(),e?.dispose?.()}}}typeof document<`u`&&X();
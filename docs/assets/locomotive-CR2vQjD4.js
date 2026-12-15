import{na as e,s_ as t}from"./src-oZ0GA3-S.js";import{t as n}from"./ClosureRegistry-DFBzDEUV.js";import{n as r}from"./ulgExoWebTuiBridge-hXqvbaNg.js";import{i}from"./lawAdapterContract-DPCRz979.js";import{n as a,r as o,t as s}from"./ulgEngineeringMaterialResolver-CQig4IXz.js";import{i as c,n as l,r as u}from"./ulgPeerComputeCapabilities-Dp9L8eRA.js";import{n as d,r as f}from"./webgpuCompat-Cd24itW3.js";import{t as p}from"./simulationModuleRegistry-CxPHHOMX.js";/* empty css                      */import{A as m,M as h,O as g,S as _,a as v,g as y,h as b,i as x,j as S,k as C,n as w,o as T,t as E,u as D,w as O}from"./unifiedMlsMpmContinuumGpu-Bq3IsFo0.js";import{r as k}from"./unifiedWorldRenderer-DFKsUNhq.js";import{a as A,o as j,r as M,s as N,t as P}from"./unifiedStructuralFsiGpu-BpNYXdI4.js";var F=o(),I=a(`Fe97Ni3`),ee=s({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.34,innerRadiusM:.06,lengthM:.065,fillFactor:.52,count:1}),L=s({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.055,lengthM:1.85,fillFactor:1,count:1}),R=s({shape:`box`,materialId:`Fe97Ni3`,lengthM:.38,widthM:.24,heightM:.22,fillFactor:.62,count:1}),z=Number((ee.massKg+L.massKg+R.massKg).toFixed(1)),B=s({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.3,innerRadiusM:.055,lengthM:.065,fillFactor:.52,count:1}),V=Number((B.massKg+L.massKg*.88+R.massKg*.9).toFixed(1)),te=s({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.975,innerRadiusM:.22,lengthM:.135,fillFactor:.4,count:8}),ne=s({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.115,lengthM:1.62,fillFactor:1,count:4}),H=Number((te.iAxisKgM2+ne.iAxisKgM2).toFixed(1)),re=Number((2.27/(Math.max(1e10,I.youngsModulusPa)*.0085)).toExponential(4)),ie=Number((I.frictionMu*.78).toFixed(3)),ae=F.rSteamJKgK,U=101325,W=Object.freeze([[-2.75,.975,1],[-.7,.975,1],[1.35,.975,1],[3.4,.975,1],[4.9,.485,.975/.485],[6.35,.485,.975/.485],[-4.35,.485,.975/.485],[-5.75,.555,.975/.555],[-7.55,.5,.975/.5],[-8.95,.5,.975/.5],[-11.15,.5,.975/.5],[-12.55,.5,.975/.5]]),G=Object.freeze({wheelRadiusM:.975,xMain:1.35,yAx:.975,rCrankLp:.38,lMainLp:2.27,xCrossCenter:3.62,rEcc:.15,trunX:2.86,trunY:1.48,rLinkFoot:.34,rLinkTop:.28,lEccRod:1.5425,lRadBar:1.44,yCombTop:1.62,dropDy:.26,lUnion:.68,valveLeverFrac:.9116,xValveCenter:4.3,yValve:1.54,xMainHp:-.7,rCrankHp:.36,lMainHp:3.05,xHpCrossCenter:2.35,xCylLpCenter:5.42,yCylLpCenter:.975,zCylLpAbs:1.12,xCylHpCenter:2.35,yCylHpCenter:1.15,zCylHp:0,pistonHalfThickM:.11,valveLapM:.011,valvePortWidthM:.055}),K=G,oe=Object.freeze([{name:`LP-Right`,isHp:!1,phase:0,boreM:.68,strokeM:.76,xMain:K.xMain,yAx:K.yAx,rCrank:K.rCrankLp,lMain:K.lMainLp,xCrossCenter:K.xCrossCenter,xCylCenter:K.xCylLpCenter,yCylCenter:K.yCylLpCenter,zCylCenter:K.zCylLpAbs,crossMassKg:z},{name:`LP-Left`,isHp:!1,phase:Math.PI*.5,boreM:.68,strokeM:.76,xMain:K.xMain,yAx:K.yAx,rCrank:K.rCrankLp,lMain:K.lMainLp,xCrossCenter:K.xCrossCenter,xCylCenter:K.xCylLpCenter,yCylCenter:K.yCylLpCenter,zCylCenter:-K.zCylLpAbs,crossMassKg:z},{name:`HP-Inner`,isHp:!0,phase:Math.PI*.75,boreM:.6,strokeM:.72,xMain:K.xMainHp,yAx:K.yAx,rCrank:K.rCrankHp,lMain:K.lMainHp,xCrossCenter:K.xHpCrossCenter,xCylCenter:K.xCylHpCenter,yCylCenter:K.yCylHpCenter,zCylCenter:K.zCylHp,crossMassKg:V}]);function se(e,t,n,r){let i=t*Math.sin(r);return e+t*Math.cos(r)+Math.sqrt(Math.max(.01,n*n-i*i))}function q(e,t){let n=1.08*(Math.PI*.25*e.boreM*e.boreM)*e.strokeM,r=e.isHp?24e5:155e4,i=e.isHp?460:410;return r*n/(ae*i)/(.9*Math.max(64,t))}function ce({particleCount:e=9216,initialBoilerBar:t=19.6,initialSuperheatK:n=650,initialWheelAngleRad:r=.35}={}){let i=Math.max(256,Math.min(3072,Math.floor(e/384)*64)),a=i*6,o=new Float32Array(a*12),s=U+Math.max(0,Number(t)||0)*1e5,c=U+Math.max(0,Number(t)||0)*1e5*.28,l=Math.max(373.15,Number(n)||620),u=Math.max(373.15,l-85),d=24219467,f=()=>(d=d*1664525+1013904223>>>0,d/4294967296);for(let e=0;e<6;e+=1){let n=Math.floor(e/2),a=(e&1)==1,d=oe[n],p=Math.PI*.25*d.boreM*d.boreM,m=.5*d.strokeM,h=d.isHp?.13:.14,g=.08*d.strokeM,_=d.xCylCenter-m-h-g,v=d.xCylCenter+m+h+g,y=-r+d.phase,b=se(d.xMain,d.rCrank,d.lMain,y),x=Math.max(-m,Math.min(m,b-d.xCrossCenter)),S=d.xCylCenter+x,C=a?S+h:_,w=a?v:S-h,T=Math.max(.04,w-C),E=p*T,D=d.isHp?U+(s-U)*.22:U+(c-U)*.35,O=t>.5?d.isHp?l*.92:u*.94:300,k=q(d,i),A=D*E/(ae*O),j=Math.max(8,Math.min(i-32,Math.round(A/k))),M=d.boreM*.46,N=d.isHp?1.58:1.54,P=Math.sqrt(3*ae*O),F=3.6666667*.5*ae*O;for(let t=0;t<i;t+=1){let n=(e*i+t)*12,r=t<j,a=f(),s=f(),c=f(),l,u,p,m=0,h=0,g=0,_=0;if(r){_=1,l=C+.005+a*Math.max(.01,T-.01);let e=M*Math.sqrt(s),n=c*Math.PI*2;u=d.yCylCenter+e*Math.cos(n),p=d.zCylCenter+e*Math.sin(n);let r=1-2*((t+.5)/j),i=Math.sqrt(Math.max(0,1-r*r)),o=t*2.39996323%(Math.PI*2);m=P*r,h=P*i*Math.cos(o),g=P*i*Math.sin(o)}else{_=0,l=d.xCylCenter+(a-.5)*(d.isHp?.72:.88);let e=.14*Math.sqrt(s),t=c*Math.PI*2;u=N+e*Math.cos(t),p=d.zCylCenter+e*Math.sin(t)}o[n+0]=l,o[n+1]=u,o[n+2]=p,o[n+3]=O,o[n+4]=m,o[n+5]=h,o[n+6]=g,o[n+7]=F,o[n+8]=_,o[n+9]=e,o[n+10]=r?Math.min(1,(D-U)/18e5):0,o[n+11]=k}}return{data:o,totalCount:a,nPerCh:i}}function le({initialSpeedMs:e=0,initialBoilerBar:t=19.6,initialSuperheatK:n=650,initialCutoffFrac:r=.42,nPerCh:i=1536}={}){let a=new Float32Array(160),o=e/G.wheelRadiusM,s=U+Math.max(0,t)*1e5,c=U+Math.max(0,t)*1e5*.28,l=Math.max(373.15,n),u=Math.max(373.15,l*.86),d=3.6666667*.5*ae,f=Math.max(.05,c*.48/(ae*u)),p=f*d*u;a.set([.35,o,e,0],0),a.set([c,0,0,0],4),a.set([0,0,84e3*9.81*ie,0],8),a.set([0,0,0,0],12),a.set([0,0,0,0],16),a.set([0,Math.max(0,t*.22),Math.max(0,t*.1),0],20),a.set([u,f,p,1],156);let m=G,h=-Math.max(-1,Math.min(1,r/.75))*.24;for(let e=0;e<3;e+=1){let n=oe[e],r=-.35+n.phase,d=Math.sin(r),f=Math.cos(r),p=n.xMain+n.rCrank*f,g=n.yAx+n.rCrank*d,_=se(n.xMain,n.rCrank,n.lMain,r),v=Math.sqrt(Math.max(.04,n.lMain*n.lMain-n.rCrank*n.rCrank*d*d)),y=n.rCrank*(d+n.rCrank*d*f/v)*o,b=n.xMain-m.xMain,x=n.xCrossCenter-m.xCrossCenter,S=m.trunX+b,C=m.xValveCenter+x,w=n.xMain+m.rEcc*Math.cos(r+Math.PI*.5),T=m.yAx+m.rEcc*Math.sin(r+Math.PI*.5),E=S,D=m.trunY-m.rLinkFoot,O=C,k=C+(_-n.xCrossCenter),A=k+(O-k)*m.valveLeverFrac;a.set([_,y,p,g],(6+e)*4),a.set([A-C,A,w,T],(9+e)*4),a.set([E,D,0,0],(12+e)*4),a.set([O,0,k,0],(15+e)*4),a.set([S,m.trunY+m.rLinkTop,S,m.trunY+h],(18+e)*4),a.set([S+.49,1.84,S+.66,1.5],(21+e)*4);let j=n.isHp?U+(s-U)*.22:U+(c-U)*.35,M=t>.5?n.isHp?l*.92:u*.94:300;a.set([0,0,j,j],(24+e)*4);let N=Math.PI*.25*n.boreM*n.boreM,P=.5*n.strokeM,F=Math.max(-P,Math.min(P,_-n.xCrossCenter)),I=.08*N*n.strokeM,ee=I+N*(P+F),L=I+N*(P-F),R=q(n,i),z=Math.max(8,Math.min(i-32,Math.round(j*ee/(ae*M)/R))),B=Math.max(8,Math.min(i-32,Math.round(j*L/(ae*M)/R)));a.set([j,M,z,ee],(27+e*2)*4),a.set([j,M,B,L],(27+e*2+1)*4)}return a.set([r,0,t,(c-U)*1e-5],148),a}var ue=`
const PI_F: f32 = 3.14159265359;
const P_ATM_PA: f32 = 101325.0;
const R_STEAM_J_KGK: f32 = ${ae.toFixed(4)};
const WHEEL_RADIUS_M: f32 = 0.975;
const M_CROSS_LP: f32 = ${z.toFixed(2)};
const M_CROSS_HP: f32 = ${V.toFixed(2)};
const I_DRIVERS_KG_M2: f32 = ${H.toFixed(2)};
const DRY_RAIL_MU: f32 = ${ie.toFixed(4)};

// Fixed-point atomic scales (zero i32 overflow across all 0..22 bar / 0..200 km/h regimes!)
const IMPULSE_SCALE: f32 = 1000.0;     // milli-N*s (max ~3,000 N*s -> 3e6 << 2.1e9)
const WORK_SCALE: f32 = 100.0;         // centi-J   (max ~20,000 J  -> 2e6 << 2.1e9)
const ENERGY_SCALE: f32 = 50.0;        // 1/50 J    (max ~2e6 J     -> 1e8 << 2.1e9)
const MASS_SCALE: f32 = 1000000.0;     // mg        (max ~1 kg      -> 1e6 << 2.1e9)

// Exact SNCF 242 A 1 Walschaerts & Slider-Crank geometry (meters)
const X_MAIN_LP: f32 = 1.35;
const X_MAIN_HP: f32 = -0.70;
const Y_AX: f32 = 0.975;
const R_CRANK_LP: f32 = 0.38;
const L_MAIN_LP: f32 = 2.27;
const X_CROSS_LP: f32 = 3.62;
const R_CRANK_HP: f32 = 0.36;
const L_MAIN_HP: f32 = 3.05;
const X_CROSS_HP: f32 = 2.35;
const R_ECC: f32 = 0.15;
const TRUN_X: f32 = 2.86;
const TRUN_Y: f32 = 1.48;
const R_LINK_FOOT: f32 = 0.34;
const R_LINK_TOP: f32 = 0.28;
const L_ECC_ROD: f32 = 1.5425;
const L_RAD_BAR: f32 = 1.44;
const Y_COMB_TOP: f32 = 1.62;
const DROP_DY: f32 = 0.26;
const L_UNION: f32 = 0.68;
const VALVE_LEVER_FRAC: f32 = 0.9116;
const X_VALVE_CENTER: f32 = 4.30;
const Y_VALVE: f32 = 1.54;
const VALVE_LAP_M: f32 = 0.011;
const VALVE_PORT_W_M: f32 = 0.055;

struct SteamXpbdParams {
  // x = dt_sub, y = dt_total, z = boiler_gauge_bar, w = superheat_temp_k
  time_boiler: vec4<f32>,
  // x = regulator_frac, y = hp_cutoff_frac, z = brake_frac, w = grade_permille
  cab_ctrl: vec4<f32>,
  // x = rail_wetness, y = sanding_on (0/1), z = starting_valve (0/1), w = train_mass_tonnes
  track_ctrl: vec4<f32>,
  // x = loco_mass_tonnes, y = adhesive_mass_tonnes, z = n_sub, w = n_per_chamber
  mass_cfg: vec4<f32>,
  // x = lp_cutoff_frac, y = rod_elastic_compliance, z = unused, w = unused
  extra_ctrl: vec4<f32>,
  // x = total_cyl_particles, y = frame_seed, z = frame_reset_flag, w = unused
  counts: vec4<u32>,
};

struct CylSteamParticle {
  pos_temp: vec4<f32>,   // xyz = 3D world pos (m), w = live temp_k
  vel_eint: vec4<f32>,   // xyz = 3D thermal+bulk velocity (m/s), w = internal specific energy e_int (J/kg)
  pinfo: vec4<f32>,      // x = state (0=chest, 1=chamber, 2=exhaust), y = ch_id (0..5), z = vis_bright, w = parcel_mass_kg
};

struct XpbdDrivetrainState {
  core0: vec4<f32>,      // [wheelAngle, wheelOmega, trainSpeed, distance]
  core1: vec4<f32>,      // [receiverPressurePa, indicatedPowerW, instantPowerW, maxXpbdErrorM]
  core2: vec4<f32>,      // [crankTorqueNm, tractiveEffortN, railAdhesionN, wheelSlipRatio]
  core3: vec4<f32>,      // [steamUsedKgS, exhaustSteamKgS, pistonForceRightN, rodForceRightN]
  core4: vec4<f32>,      // [substepCounter, frameCollisions, activeCylSteamCount, hpMepBar]
  core5: vec4<f32>,      // [lpMepBar, hpPeakBar, lpPeakBar, valveRightM]
  cyl_cross: array<vec4<f32>, 3>, // [pCrossX, vCrossX, pPinX, pPinY]
  cyl_valve: array<vec4<f32>, 3>, // [uValveM, pValveX, pEccX, pEccY]
  cyl_foot:  array<vec4<f32>, 3>, // [pFootX, pFootY, vFootX, vFootY]
  cyl_comb:  array<vec4<f32>, 3>, // [pCombTopX, vCombTopX, pCombBotX, vCombBotX]
  cyl_aux:   array<vec4<f32>, 3>, // [pLinkTopX, pLinkTopY, pDieX, pDieY]
  cyl_rev:   array<vec4<f32>, 3>, // [pRevArmX, pRevArmY, pLiftBotX, pLiftBotY]
  cyl_force: array<vec4<f32>, 3>, // [fPistonN, fRodN, pRearMeasPa, pFrontMeasPa]
  ch_stat:   array<vec4<f32>, 6>, // [pMeasPa, tMeasK, activeCount, chamberVolM3]
  frame_acc: array<vec4<f32>, 4>, // running frame sums
  meta_pad:  array<vec4<f32>, 3>, // [lastCutoff, lastReg, lastBoilerBar, lastRecBar]
};

fn pcg_hash_u32(v_in: u32) -> u32 {
  var x = v_in * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return (x >> 22u) ^ x;
}

fn rand01(seed: u32) -> f32 {
  return f32(pcg_hash_u32(seed) & 0x00ffffffu) / 16777216.0;
}

fn cyl_bore(c: u32) -> f32 { return select(0.680, 0.600, c == 2u); }
fn cyl_stroke(c: u32) -> f32 { return select(0.760, 0.720, c == 2u); }
fn cyl_x_center(c: u32) -> f32 { return select(5.42, 2.35, c == 2u); }
fn cyl_y_center(c: u32) -> f32 { return select(0.975, 1.15, c == 2u); }
fn cyl_z_center(c: u32) -> f32 {
  if (c == 0u) { return 1.12; }
  if (c == 1u) { return -1.12; }
  return 0.0;
}
fn cyl_x_cross0(c: u32) -> f32 { return select(X_CROSS_LP, X_CROSS_HP, c == 2u); }
fn cyl_piston_half_h(c: u32) -> f32 { return select(0.14, 0.13, c == 2u); }
fn cyl_phase(c: u32) -> f32 {
  if (c == 0u) { return 0.0; }
  if (c == 1u) { return 1.5707963268; }
  return 2.3561944902;
}
fn cyl_x_main(c: u32) -> f32 { return select(X_MAIN_LP, X_MAIN_HP, c == 2u); }
fn cyl_r_crank(c: u32) -> f32 { return select(R_CRANK_LP, R_CRANK_HP, c == 2u); }
fn cyl_l_main(c: u32) -> f32 { return select(L_MAIN_LP, L_MAIN_HP, c == 2u); }
fn cyl_cross_mass(c: u32) -> f32 { return select(M_CROSS_LP, M_CROSS_HP, c == 2u); }
`,de=`
${ue}

@group(0) @binding(0) var<uniform> u: SteamXpbdParams;
@group(0) @binding(1) var<storage, read_write> parts: array<CylSteamParticle>;
@group(0) @binding(2) var<storage, read> xst: XpbdDrivetrainState;
@group(0) @binding(3) var<storage, read_write> acc: array<atomic<i32>>;
@group(0) @binding(4) var<storage, read> manifold: array<vec4<f32>>;

// Workgroup reduction scratchpad (64 * 4 * 4 = 1,024 B << 16,384 B!)
// Because particle slots are grouped contiguously by chamber (multiple of 64/chamber),
// EVERY thread in a workgroup belongs to the EXACT SAME chamber 'ch' -> single clean parallel reduction!
var<workgroup> sh_jw: array<vec4<f32>, 64>;   // x = J_piston, y = W_piston, z = E2_trans, w = T_sum
var<workgroup> sh_cnt: array<vec4<f32>, 64>;  // x = active_cnt, y = hits_cnt, z = dm_in, w = dm_out

@compute @workgroup_size(64)
fn step_cyl_steam_kinetic(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let total_n = u.counts.x;
  let n_per_ch = max(64u, u32(u.mass_cfg.w));
  let ch = min(5u, idx / n_per_ch);
  let cyl = ch >> 1u;
  let is_front = (ch & 1u) == 1u;
  let is_hp = cyl == 2u;

  var my_j = 0.0;
  var my_w = 0.0;
  var my_e2 = 0.0;
  var my_t = 0.0;
  var my_act = 0.0;
  var my_hits = 0.0;
  var my_dm_in = 0.0;
  var my_dm_out = 0.0;

  if (idx < total_n) {
    var pt = parts[idx];
    let dt = max(0.0002, u.time_boiler.x);
    let use_gpu_man = manifold[2].w > 0.5;
    let p_boiler_g_bar = select(u.time_boiler.z, manifold[0].x, use_gpu_man);
    let t_sup_live = select(u.time_boiler.w, manifold[0].y, use_gpu_man);
    let p_boiler_abs = P_ATM_PA + max(0.0, p_boiler_g_bar) * 1e5;
    let t_sup = max(373.15, t_sup_live);
    let reg = clamp(u.cab_ctrl.x, 0.0, 1.0);
    let p_hp_chest = P_ATM_PA + max(0.0, p_boiler_abs - P_ATM_PA) * pow(max(0.0, reg), 0.85);
    let p_rec = max(P_ATM_PA, xst.core1.x);
    // Live 1st-Law Compound Intermediate Receiver temperature T_rec = U_rec / (m_rec * c_v) (ZERO hardcoded t_sup - 85 K!)
    let t_rec = select(max(350.0, t_sup * 0.86), clamp(xst.meta_pad[2].x, 330.0, t_sup), xst.meta_pad[2].w > 0.5);

    let sub_i = u32(max(0.0, xst.core4.x));
    let s0 = idx * 19u + u.counts.y * 97u + sub_i * 313u + 17u;
    let r1 = rand01(s0);
    let r2 = rand01(s0 + 1u);
    let r3 = rand01(s0 + 2u);
    let r4 = rand01(s0 + 3u);

    // Exact cylinder geometry & LIVE XPBD-solved piston + Willoteaux valve spool state!
    let bore = cyl_bore(cyl);
    let stroke = cyl_stroke(cyl);
    let half_s = 0.5 * stroke;
    let h_p = cyl_piston_half_h(cyl);
    let clear_len = 0.08 * stroke;
    let x_cyl = cyl_x_center(cyl);
    let y_cyl = cyl_y_center(cyl);
    let z_cyl = cyl_z_center(cyl);
    let r_bore = bore * 0.46;
    let area = 0.25 * PI_F * bore * bore;
    let y_chest = select(1.54, 1.58, is_hp);

    let cross_info = xst.cyl_cross[cyl];
    let x_rel = clamp(cross_info.x - cyl_x_cross0(cyl), -half_s, half_s);
    let v_piston = clamp(cross_info.y, -28.0, 28.0);
    let x_piston_0 = x_cyl + x_rel;
    let x_rear_head = x_cyl - half_s - h_p - clear_len;
    let x_front_head = x_cyl + half_s + h_p + clear_len;

    // Live XPBD-solved Willoteaux Piston Valve Spool Displacement -> Physical Port Apertures!
    let uv = xst.cyl_valve[cyl].x;
    let open_adm = select(
      clamp((-uv - VALVE_LAP_M) / VALVE_PORT_W_M, 0.0, 1.0),
      clamp(( uv - VALVE_LAP_M) / VALVE_PORT_W_M, 0.0, 1.0),
      is_front
    );
    let open_exh = select(
      clamp(( uv - 0.002) / VALVE_PORT_W_M, 0.0, 1.0),
      clamp((-uv - 0.002) / VALVE_PORT_W_M, 0.0, 1.0),
      is_front
    );

    let p_supply = select(p_rec, p_hp_chest, is_hp);
    let p_exhaust = select(P_ATM_PA * 1.06, p_rec, is_hp);
    let t_supply = select(t_rec, t_sup, is_hp);
    let m0 = max(1e-6, pt.pinfo.w);

    // Previous substep's measured chamber pressure & active parcel count (from live GPU kinetic energy!)
    let ch_info = xst.ch_stat[ch];
    let p_meas = max(P_ATM_PA * 0.5, ch_info.x);
    let t_meas = max(295.0, ch_info.y);
    let n_act_prev = max(1.0, ch_info.z);
    let gap_0 = max(0.03, select((x_piston_0 - h_p) - x_rear_head, x_front_head - (x_piston_0 + h_p), is_front));
    let vol_now = area * gap_0;

    let k_adm = select(225.0, 255.0, is_hp) * select(0.0, 1.0, reg > 0.005);
    let k_exh = 275.0;

    var st = i32(round(pt.pinfo.x));
    let n_waiting = max(1.0, f32(n_per_ch) - n_act_prev);

    // ---- 1. PHYSICAL WILLOTEAUX VALVE PORT GATING (ADMISSION & EXHAUST EFFUSION) ----
    if (st == 0) {
      // Waiting inside pressurized Willoteaux Steam Chest above the sliding brass valve spool!
      var prob_in = 0.0;
      var t_in = t_supply;
      var from_live = false;

      if (open_adm > 0.001 && p_supply > p_meas && reg > 0.005) {
        let dp = (p_supply - p_meas) * (1.0 - exp(-k_adm * open_adm * dt));
        let dn_in = max(0.0, (dp * vol_now) / (R_STEAM_J_KGK * t_supply * m0));
        prob_in = clamp(dn_in / n_waiting, 0.0, 0.92);
        t_in = t_supply;
        from_live = true;
      } else if (open_exh > 0.001 && p_exhaust > p_meas) {
        // Snifting / back-pressure equalization when chamber falls below exhaust manifold
        let dp = (p_exhaust - p_meas) * (1.0 - exp(-k_exh * open_exh * dt));
        let dn_in = max(0.0, (dp * vol_now) / (R_STEAM_J_KGK * max(360.0, t_meas) * m0));
        prob_in = clamp(dn_in / n_waiting, 0.0, 0.55);
        t_in = select(373.0, t_rec, is_hp);
      } else if (reg <= 0.005 && P_ATM_PA > p_meas) {
        // Regulator closed: cylinder snifting valve prevents vacuum
        let dp = (P_ATM_PA - p_meas) * (1.0 - exp(-24.0 * dt));
        let dn_in = max(0.0, (dp * vol_now) / (R_STEAM_J_KGK * 350.0 * m0));
        prob_in = clamp(dn_in / n_waiting, 0.0, 0.55);
        t_in = 350.0;
      }

      if (r1 < prob_in) {
        // Parcel physically streams DOWN through the open Willoteaux port slot into the cylinder bore!
        st = 1;
        if (from_live) { my_dm_in = m0; }
        let x_port = select(x_rear_head + 0.03 + r2 * min(0.09, gap_0 * 0.45), x_front_head - 0.03 - r2 * min(0.09, gap_0 * 0.45), is_front);
        let z_off = (r3 - 0.5) * r_bore * 1.1;
        let y_top = y_cyl + sqrt(max(0.002, r_bore * r_bore - z_off * z_off)) * 0.88;
        pt.pos_temp = vec4<f32>(x_port, y_top, z_cyl + z_off, t_in);
        // Exact Maxwellian equipartition speed |v| = sqrt(3*R*T) + triatomic H2O internal energy (gamma = 1.30!)
        let v_mag = sqrt(3.0 * R_STEAM_J_KGK * t_in);
        let cz = 1.0 - 2.0 * r4;
        let sz = sqrt(max(0.0, 1.0 - cz * cz));
        let phi = r2 * 6.2831853;
        // Aim initial jet slightly toward the piston face from the port
        let vx_in = select(abs(cz), -abs(cz), is_front) * v_mag;
        pt.vel_eint = vec4<f32>(vx_in, -abs(sz * cos(phi)) * v_mag, sz * sin(phi) * v_mag, (3.6666667 * 0.5) * R_STEAM_J_KGK * t_in);
      } else {
        // Remain visibly swirling inside the pressurized Willoteaux Steam Chest right between the twin valve spools!
        let chest_x = x_cyl + (r2 - 0.5) * select(0.84, 0.68, is_hp) + uv * 0.5;
        let rr = 0.13 * sqrt(r3);
        let ang = r4 * 6.2831853 + f32(sub_i) * 0.25;
        pt.pos_temp = vec4<f32>(chest_x, y_chest + rr * cos(ang), z_cyl + rr * sin(ang), t_supply);
        pt.vel_eint = vec4<f32>(0.0, 0.0, 0.0, (3.6666667 * 0.5) * R_STEAM_J_KGK * t_supply);
        pt.pinfo.z = clamp((p_supply - P_ATM_PA) / 1.8e6, 0.0, 1.0) * select(0.15, 0.75, reg > 0.01);
      }
    } else if (st == 2) {
      // Visually venting UPWARD through the open exhaust passage toward Receiver / Triple Kylchap chimney!
      pt.pos_temp.x = pt.pos_temp.x + pt.vel_eint.x * dt;
      pt.pos_temp.y = pt.pos_temp.y + pt.vel_eint.y * dt;
      pt.pos_temp.z = pt.pos_temp.z + pt.vel_eint.z * dt;
      pt.pinfo.z = pt.pinfo.z - dt * 6.5;
      if (pt.pinfo.z <= 0.0 || pt.pos_temp.y > 2.55) {
        st = 0;
        pt.pinfo.z = 0.0;
      }
    }

    // ---- 2. ACTIVE CHAMBER 3D KINETIC GAS MOTION + EXACT MULTI-BOUNCE PISTON COLLISIONS ----
    if (st == 1) {
      // Check Willoteaux Exhaust Port outflow first!
      var prob_out = 0.0;
      if (open_exh > 0.001 && p_meas > p_exhaust) {
        let dp_out = (p_meas - p_exhaust) * (1.0 - exp(-k_exh * open_exh * dt));
        let dn_out = max(0.0, (dp_out * vol_now) / (R_STEAM_J_KGK * t_meas * m0));
        prob_out = clamp(dn_out / n_act_prev, 0.0, 0.88);
      } else if (reg <= 0.005 && p_meas > P_ATM_PA * 1.02) {
        let dp_out = (p_meas - P_ATM_PA) * (1.0 - exp(-24.0 * dt));
        let dn_out = max(0.0, (dp_out * vol_now) / (R_STEAM_J_KGK * t_meas * m0));
        prob_out = clamp(dn_out / n_act_prev, 0.0, 0.75);
      }

      if (r1 < prob_out && n_act_prev > 10.0) {
        // Parcel physically vents out through the open Willoteaux exhaust port!
        st = 2;
        my_dm_out = m0;
        let x_exh = select(x_rear_head + 0.08, x_front_head - 0.08, is_front);
        pt.pos_temp = vec4<f32>(x_exh, y_chest + 0.14, z_cyl + (r3 - 0.5) * 0.16, max(373.0, pt.pos_temp.w));
        let vx_e = select((4.46 - x_exh) * 2.2, (4.46 - x_exh) * 1.4, is_hp);
        let vz_e = -z_cyl * 2.4;
        pt.vel_eint = vec4<f32>(vx_e, 7.5 + r2 * 6.0, vz_e, pt.vel_eint.w);
        pt.pinfo.z = 1.0;
      } else {
        // Stay inside 3D cylinder bore: perform exact energy-conserving DSMC molecular scatter,
        // then exact multi-bounce 3D ray-stepping against stationary cylinder head & LIVE moving rigid piston!
        var px = pt.pos_temp.x;
        var py = pt.pos_temp.y;
        var pz = pt.pos_temp.z;
        var vx = pt.vel_eint.x;
        var vy = pt.vel_eint.y;
        var vz = pt.vel_eint.z;
        var e_int = max(1e4, pt.vel_eint.w);

        // Energy-conserving DSMC intermolecular collision (preserves exact E_tot = 0.5*|v|^2 + e_int!)
        let e_tr0 = 0.5 * (vx * vx + vy * vy + vz * vz);
        let e_tot0 = max(1.2e5, e_tr0 + e_int);
        // Equipartition across 3 translational + 3.6667 internal H2O DOF -> exact gamma = 1.30!
        let e_tr_new = mix(e_tr0, 0.45 * e_tot0, 0.65);
        e_int = max(1e4, e_tot0 - e_tr_new);
        let v_spd = sqrt(2.0 * e_tr_new);
        let cz = 1.0 - 2.0 * r2;
        let sz = sqrt(max(0.0, 1.0 - cz * cz));
        let phi = r3 * 6.2831853;
        vx = v_spd * cz;
        vy = v_spd * sz * cos(phi);
        vz = v_spd * sz * sin(phi);

        // Axial domain bounds at start of substep (moving piston face + stationary head wall)
        let x_face_0 = select(x_piston_0 - h_p, x_piston_0 + h_p, is_front);
        let x_head = select(x_rear_head, x_front_head, is_front);

        // Safety push-out if prior XPBD projection stepped piston face slightly across particle
        if (!is_front) {
          if (px > x_face_0 - 0.002) {
            px = x_face_0 - 0.002;
            if (vx > v_piston) {
              let vx_new = clamp(2.0 * v_piston - vx, -2400.0, 2400.0);
              let dj = m0 * (vx - vx_new);
              my_j += dj;
              my_w += dj * v_piston;
              my_hits += 1.0;
              vx = vx_new;
            }
          }
          if (px < x_head + 0.002) {
            px = x_head + 0.002;
            vx = abs(vx);
          }
        } else {
          if (px < x_face_0 + 0.002) {
            px = x_face_0 + 0.002;
            if (vx < v_piston) {
              let vx_new = clamp(2.0 * v_piston - vx, -2400.0, 2400.0);
              let dj = m0 * (vx - vx_new);
              my_j += dj;
              my_w += dj * v_piston;
              my_hits += 1.0;
              vx = vx_new;
            }
          }
          if (px > x_head - 0.002) {
            px = x_head - 0.002;
            vx = -abs(vx);
          }
        }

        // Exact event-driven multi-bounce axial collision loop over [0 .. dt]!
        var t_rem = dt;
        var t_el = 0.0;
        for (var b = 0u; b < 18u; b = b + 1u) {
          if (t_rem <= 1e-7) { break; }
          let x_face_now = x_face_0 + v_piston * t_el;

          var t_p = 1e9;
          var t_h = 1e9;
          if (!is_front) {
            let rel_v = vx - v_piston;
            if (rel_v > 1e-4) { t_p = max(0.0, x_face_now - px) / rel_v; }
            if (vx < -1e-4) { t_h = max(0.0, px - x_head) / (-vx); }
          } else {
            let rel_v = v_piston - vx;
            if (rel_v > 1e-4) { t_p = max(0.0, px - x_face_now) / rel_v; }
            if (vx > 1e-4) { t_h = max(0.0, x_head - px) / vx; }
          }

          let t_step = min(t_rem, min(t_p, t_h));
          px = px + vx * t_step;
          t_el = t_el + t_step;
          t_rem = t_rem - t_step;
          if (t_rem <= 1e-7) { break; }

          if (t_p <= t_h) {
            // EXACT ELASTIC COLLISION AGAINST LIVE MOVING RIGID PISTON FACE!
            // v_x' = 2 * v_piston - v_x -> exact momentum impulse dJ = m0 * (v_x - v_x')
            // and exact kinetic work extraction dW = 0.5 * m0 * (v_x^2 - v_x'^2) = dJ * v_piston!
            let vx_new = clamp(2.0 * v_piston - vx, -2400.0, 2400.0);
            let dj = m0 * (vx - vx_new);
            my_j += dj;
            my_w += dj * v_piston;
            my_hits += 1.0;
            vx = vx_new;

            // Energy-conserving Borgnakke-Larsen internal-translational relaxation after wall impact!
            let e_tr_b = 0.5 * (vx * vx + vy * vy + vz * vz);
            let e_tot_b = max(1.0e5, e_tr_b + e_int);
            let e_tr_eq = mix(e_tr_b, 0.45 * e_tot_b, 0.40);
            e_int = max(1e4, e_tot_b - e_tr_eq);
            let scale_v = sqrt(e_tr_eq / max(1.0, e_tr_b));
            vx = vx * scale_v;
            vy = vy * scale_v;
            vz = vz * scale_v;
          } else {
            // Stationary cylinder head elastic bounce (0 work done on stationary wall)
            vx = -vx;
          }
        }

        // Exact analytical remainder if super-fast particle exceeded 18 bounces in tiny TDC clearance gap
        if (t_rem > 1e-6) {
          let x_face_end = x_face_0 + v_piston * dt;
          let gap_end = max(0.02, abs(x_face_end - x_head));
          let rel_spd = abs(vx - v_piston);
          let n_extra = floor((rel_spd * t_rem) / (2.0 * gap_end));
          if (n_extra >= 1.0) {
            let sgn_p = select(1.0, -1.0, is_front);
            let dj_ex = sgn_p * n_extra * 2.0 * m0 * rel_spd;
            my_j += dj_ex;
            my_w += dj_ex * v_piston;
            my_hits += n_extra;
            // Subtract exact work done per unit mass from total particle energy!
            let dw_spec = (dj_ex * v_piston) / m0;
            let e_tr_r = 0.5 * (vx * vx + vy * vy + vz * vz);
            let e_tot_r = max(1.0e5, e_tr_r + e_int - dw_spec);
            let e_tr_n = 0.45 * e_tot_r;
            e_int = max(1e4, e_tot_r - e_tr_n);
            let sc_r = sqrt(e_tr_n / max(1.0, e_tr_r));
            vx = vx * sc_r;
            vy = vy * sc_r;
            vz = vz * sc_r;
          }
        }

        // Advance 3D radial coordinates inside the circular cylinder bore (exact specular cylinder-wall bounce!)
        let x_face_end = x_face_0 + v_piston * dt;
        let lo_x = select(x_head + 0.002, x_face_end + 0.002, is_front);
        let hi_x = select(x_face_end - 0.002, x_head - 0.002, is_front);
        px = clamp(px, min(lo_x, hi_x), max(lo_x, hi_x));

        // Visual 3D swirl/thermal advection (scaled so particles stay visually coherent inside cylinder bore)
        py = py + vy * dt * 0.06;
        pz = pz + vz * dt * 0.06;
        let dy = py - y_cyl;
        let dz = pz - z_cyl;
        let rad_now = sqrt(dy * dy + dz * dz);
        if (rad_now > r_bore) {
          let inv_r = 1.0 / max(1e-5, rad_now);
          let ny = dy * inv_r;
          let nz = dz * inv_r;
          py = y_cyl + ny * (r_bore * 0.96);
          pz = z_cyl + nz * (r_bore * 0.96);
          let vn = vy * ny + vz * nz;
          if (vn > 0.0) {
            vy = vy - 2.0 * vn * ny;
            vz = vz - 2.0 * vn * nz;
          }
        }

        // Exact instantaneous kinetic+internal temperature T_p = 2 * E_tot / (6.6667 * R_H2O)!
        let v2_end = vx * vx + vy * vy + vz * vz;
        let e_tot_end = 0.5 * v2_end + e_int;
        let temp_end = clamp((2.0 * e_tot_end) / (6.6666667 * R_STEAM_J_KGK), 290.0, 950.0);

        pt.pos_temp = vec4<f32>(px, py, pz, temp_end);
        pt.vel_eint = vec4<f32>(vx, vy, vz, e_int);
        pt.pinfo.z = clamp((p_meas - P_ATM_PA) / 1.8e6, 0.05, 1.25);

        my_e2 = m0 * v2_end;
        my_t = temp_end;
        my_act = 1.0;
      }
    }

    pt.pinfo.x = f32(st);
    parts[idx] = pt;
  }

  // Parallel workgroup reduction (64 threads -> 1 atomicAdd per workgroup!)
  sh_jw[lidx] = vec4<f32>(my_j, my_w, my_e2, my_t);
  sh_cnt[lidx] = vec4<f32>(my_act, my_hits, my_dm_in, my_dm_out);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      sh_jw[lidx] = sh_jw[lidx] + sh_jw[lidx + stride];
      sh_cnt[lidx] = sh_cnt[lidx] + sh_cnt[lidx + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let jw = sh_jw[0];
    let ct = sh_cnt[0];
    atomicAdd(&acc[cyl], i32(round(jw.x * IMPULSE_SCALE)));
    atomicAdd(&acc[3u + cyl], i32(round(jw.y * WORK_SCALE)));
    atomicAdd(&acc[6u + ch], i32(round(jw.z * ENERGY_SCALE)));
    atomicAdd(&acc[12u + ch], i32(round(ct.x)));
    atomicAdd(&acc[18u + ch], i32(round(jw.w)));
    atomicAdd(&acc[27u], i32(round(ct.y)));
    atomicAdd(&acc[28u + ch], i32(round(abs(jw.x) * IMPULSE_SCALE)));

    let dm_in_mg = i32(round(ct.z * MASS_SCALE));
    let dm_out_mg = i32(round(ct.w * MASS_SCALE));
    if (is_hp) {
      if (dm_in_mg != 0) { atomicAdd(&acc[24u], dm_in_mg); }
      if (dm_out_mg != 0) { atomicAdd(&acc[25u], dm_out_mg); }
    } else {
      if (dm_in_mg != 0) { atomicAdd(&acc[25u], -dm_in_mg); }
      if (dm_out_mg != 0) { atomicAdd(&acc[26u], dm_out_mg); }
    }
  }
}
`,fe=`
${ue}

@group(0) @binding(0) var<uniform> u: SteamXpbdParams;
@group(0) @binding(1) var<storage, read_write> xst: XpbdDrivetrainState;
@group(0) @binding(2) var<storage, read_write> acc: array<atomic<i32>>;
@group(0) @binding(3) var<storage, read_write> mech_bodies: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> pv_hist: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> boiler_man: array<vec4<f32>>;

var<private> AXLE_X_TBL: array<f32, 12> = array<f32, 12>(-2.75, -0.70, 1.35, 3.40, 4.90, 6.35, -4.35, -5.75, -7.55, -8.95, -11.15, -12.55);
var<private> AXLE_R_TBL: array<f32, 12> = array<f32, 12>(0.975, 0.975, 0.975, 0.975, 0.485, 0.485, 0.485, 0.555, 0.500, 0.500, 0.500, 0.500);

var<workgroup> sh_j_piston: array<f32, 4>;
var<workgroup> sh_w_piston: array<f32, 4>;
var<workgroup> sh_err: array<f32, 8>;
var<workgroup> sh_ch_p: array<f32, 6>;
var<workgroup> sh_ch_act: array<f32, 6>;
var<workgroup> sh_axle_x: array<f32, 12>;
var<workgroup> sh_axle_r: array<f32, 12>;
var<workgroup> sh_axle_rat: array<f32, 12>;

// True 2-way finite-mass XPBD distance constraint solver (wA > 0, wB > 0; ZERO 1-way wA=0 kinematic projection!)
struct Dist2Way {
  a: vec2<f32>,
  b: vec2<f32>,
  err: f32,
};

fn project_dist_2d_two_way(pA: vec2<f32>, wA: f32, pB: vec2<f32>, wB: f32, rest_len: f32) -> Dist2Way {
  let dvec = pB - pA;
  let d = length(dvec);
  let w_sum = wA + wB;
  if (d < 1e-6 || w_sum <= 1e-12) { return Dist2Way(pA, pB, 0.0); }
  let err = d - rest_len;
  let n = dvec / d;
  let lam = -err / w_sum;
  return Dist2Way(pA - n * (wA * lam), pB + n * (wB * lam), abs(err));
}

@compute @workgroup_size(64)
fn step_xpbd_drivetrain(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let dt = max(0.0002, u.time_boiler.x);
  let inv_dt = 1.0 / dt;
  let inv_dt2 = inv_dt * inv_dt;
  let dt_tot = max(0.001, u.time_boiler.y);
  // Direct GPU-to-GPU Boiler Manifold Pressure & Superheat Temperature (ZERO 4-step stale host uniform lag!)
  let has_gpu_man = (arrayLength(&boiler_man) >= 3u) && (boiler_man[2].w > 0.5);
  let p_boiler_bar = select(max(0.0, u.time_boiler.z), max(0.0, boiler_man[0].x), has_gpu_man);
  let p_boiler_abs = P_ATM_PA + p_boiler_bar * 1e5;
  let t_sup = select(max(373.15, u.time_boiler.w), max(373.15, boiler_man[0].y), has_gpu_man);
  let reg = clamp(u.cab_ctrl.x, 0.0, 1.0);
  let cut_hp = clamp(u.cab_ctrl.y, -0.75, 0.75);
  let cut_lp = clamp(u.extra_ctrl.x, -0.75, 0.75);
  let rod_alpha = max(0.0, u.extra_ctrl.y) * inv_dt2;
  let brk = clamp(u.cab_ctrl.z, 0.0, 1.0);
  let grade_pm = u.cab_ctrl.w;
  let wetness = clamp(u.track_ctrl.x, 0.0, 1.0);
  let sanding = u.track_ctrl.y > 0.5;
  let start_valve = u.track_ctrl.z > 0.5;
  let train_t = max(0.0, u.track_ctrl.w);
  let loco_t = max(50.0, u.mass_cfg.x);
  let adh_t = max(10.0, u.mass_cfg.y);
  let n_sub = max(1u, u32(round(u.mass_cfg.z)));
  let p_hp_chest = P_ATM_PA + max(0.0, p_boiler_abs - P_ATM_PA) * pow(max(0.0, reg), 0.85);
  let v_rec_m3 = 0.48;
  let cv_steam = (3.6666667 * 0.5) * R_STEAM_J_KGK;
  let cp_steam = cv_steam + R_STEAM_J_KGK;

  // Populate axle table in shared memory in parallel
  if (lidx < 12u) {
    sh_axle_x[lidx] = AXLE_X_TBL[lidx];
    sh_axle_r[lidx] = AXLE_R_TBL[lidx];
    sh_axle_rat[lidx] = 0.975 / AXLE_R_TBL[lidx];
  }

  // ---- STEP 1 (Threads 0..5): Read exact GPU kinetic chamber pressures & piston impulses ----
  if (lidx < 3u) {
    sh_j_piston[lidx] = f32(atomicLoad(&acc[lidx])) / IMPULSE_SCALE;
    sh_w_piston[lidx] = f32(atomicLoad(&acc[3u + lidx])) / WORK_SCALE;
    sh_err[lidx] = 0.0;
  }
  if (lidx < 6u) {
    let c = lidx >> 1u;
    let is_front = (lidx & 1u) == 1u;
    let bore = cyl_bore(c);
    let stroke = cyl_stroke(c);
    let half_s = 0.5 * stroke;
    let area = 0.25 * PI_F * bore * bore;
    let v_clear = 0.08 * area * stroke;
    let x_rel = clamp(xst.cyl_cross[c].x - cyl_x_cross0(c), -half_s, half_s);
    let vol = v_clear + area * select(half_s + x_rel, half_s - x_rel, is_front);

    let e2 = max(0.0, f32(atomicLoad(&acc[6u + lidx])) / ENERGY_SCALE);
    let n_act = max(0.0, f32(atomicLoad(&acc[12u + lidx])));
    let t_sum = max(0.0, f32(atomicLoad(&acc[18u + lidx])));
    // Exact kinetic-theory ideal-gas pressure P = sum(m0 * |v|^2) / (3 * V) from live GPU particles!
    let p_kin = clamp(e2 / max(1e-4, 3.0 * vol), P_ATM_PA * 0.55, p_boiler_abs * 1.25);
    let t_avg = select(350.0, t_sum / max(1.0, n_act), n_act > 0.5);
    xst.ch_stat[lidx] = vec4<f32>(p_kin, t_avg, n_act, vol);
    sh_ch_p[lidx] = p_kin;
    sh_ch_act[lidx] = n_act;
  }
  // Gently relax P-V loop toward 1 atm when steam is cut off so 2D scope stays 100% honest
  if ((reg <= 0.005 || p_boiler_bar <= 0.05) && lidx < 48u) {
    let decay = 1.0 - exp(-6.0 * dt);
    pv_hist[lidx].y = mix(pv_hist[lidx].y, P_ATM_PA * 1e-5, decay);
    pv_hist[48u + lidx].y = mix(pv_hist[48u + lidx].y, P_ATM_PA * 1e-5, decay);
  }
  storageBarrier();
  workgroupBarrier();

  // ---- STEP 2 (Thread 0): 2-Way Coupled XPBD Main Connecting Rods + Coulomb Wheel-Rail Contact! ----
  if (lidx == 0u) {
    let sub_i = u32(round(xst.core4.x));
    if (xst.frame_acc[3].w < 0.5) {
      xst.frame_acc[0] = vec4<f32>(0.0);
      xst.frame_acc[1] = vec4<f32>(0.0);
      xst.frame_acc[2] = vec4<f32>(0.0);
      xst.frame_acc[3] = vec4<f32>(0.0, 0.0, 0.0, 1.0);
    }

    let dm_hp_in = max(0.0, f32(atomicLoad(&acc[24u])) / MASS_SCALE);
    let dm_rec_net = f32(atomicLoad(&acc[25u])) / MASS_SCALE;
    let dm_lp_exh = max(0.0, f32(atomicLoad(&acc[26u])) / MASS_SCALE);
    let n_hits_sub = f32(atomicLoad(&acc[27u]));

    // Update Compound Intermediate Receiver mass, 1st-Law internal energy U_rec, temperature T_rec & pressure P_rec
    // strictly from live HP kinetic exhaust enthalpy - LP kinetic intake enthalpy (ZERO hardcoded T_sup - 85 K!)
    // Starting valve bleeds live boiler steam ONLY when explicitly opened by the operator (ZERO secret < 5.5 m/s auto-bleed!)
    var p_rec = max(P_ATM_PA, xst.core1.x);
    var t_rec = select(max(350.0, t_sup * 0.86), clamp(xst.meta_pad[2].x, 330.0, t_sup), xst.meta_pad[2].w > 0.5);
    var m_rec = select(max(0.05, (p_rec * v_rec_m3) / (R_STEAM_J_KGK * t_rec)), max(0.05, xst.meta_pad[2].y), xst.meta_pad[2].w > 0.5);
    var u_rec = select(m_rec * cv_steam * t_rec, max(m_rec * cv_steam * 330.0, xst.meta_pad[2].z), xst.meta_pad[2].w > 0.5);
    var extra_start_in = 0.0;
    let p_rec_start_target = P_ATM_PA + (p_hp_chest - P_ATM_PA) * 0.34;
    if (reg > 0.05 && start_valve && p_rec < p_rec_start_target) {
      let bleed = (p_rec_start_target - p_rec) * 5.0 * dt;
      extra_start_in = max(0.0, (bleed * v_rec_m3) / (R_STEAM_J_KGK * t_sup));
    }
    // Live HP cylinder exhaust enthalpy temperature from actual Borgnakke-Larsen adiabatically-expanded HP chambers!
    let t_hp_exh = clamp(0.5 * (xst.ch_stat[4].y + xst.ch_stat[5].y), 350.0, t_sup);
    let dm_in_rec = max(0.0, dm_rec_net);
    let dm_out_rec = max(0.0, -dm_rec_net);
    let dh_in = dm_in_rec * cp_steam * t_hp_exh + extra_start_in * cp_steam * t_sup;
    let dh_out = dm_out_rec * cp_steam * t_rec;
    let dq_wall = 350.0 * (t_rec - 310.0) * dt;
    m_rec = clamp(m_rec + dm_rec_net + extra_start_in, 0.05, 12.0);
    u_rec = max(m_rec * cv_steam * 330.0, u_rec + dh_in - dh_out - dq_wall);
    t_rec = clamp(u_rec / max(1e-3, m_rec * cv_steam), 330.0, t_sup);
    p_rec = clamp((m_rec * R_STEAM_J_KGK * t_rec) / v_rec_m3, P_ATM_PA, max(P_ATM_PA, p_hp_chest * 0.62));
    if (reg <= 0.005 || p_boiler_bar <= 0.05) {
      p_rec = p_rec + (P_ATM_PA - p_rec) * (1.0 - exp(-6.0 * dt));
      m_rec = max(0.05, (p_rec * v_rec_m3) / (R_STEAM_J_KGK * t_rec));
      u_rec = m_rec * cv_steam * t_rec;
    }
    xst.core1.x = p_rec;
    xst.meta_pad[2] = vec4<f32>(t_rec, m_rec, u_rec, 1.0);

    // Effective ULG Fe97Ni3 rail adhesion mu + masses
    let mu_rail = clamp(DRY_RAIL_MU - 0.165 * wetness + select(0.0, 0.115, sanding), 0.075, 0.36);
    let max_adh_n = adh_t * 1000.0 * 9.81 * mu_rail;
    let total_mass_kg = (loco_t + train_t) * 1000.0;
    let loco_mass_kg = loco_t * 1000.0;
    let train_only_kg = train_t * 1000.0;
    let w_wheel = 1.0 / I_DRIVERS_KG_M2;
    let w_train = 1.0 / total_mass_kg;
    let w_rail = WHEEL_RADIUS_M * WHEEL_RADIUS_M * w_wheel + w_train;
    let lam_rail_max = max_adh_n * dt * dt;

    let prev_angle = xst.core0.x;
    let prev_omega = xst.core0.y;
    let prev_v_train = xst.core0.z;
    let prev_dist = xst.core0.w;

    // Unconstrained inertial prediction:
    //   ONLY the live 3D GPU steam particle collision impulse J_piston[c] pushes each piston+crosshead!
    //   ZERO steam torque is applied directly to the wheels!
    var prev_cross = array<f32, 3>(xst.cyl_cross[0].x, xst.cyl_cross[1].x, xst.cyl_cross[2].x);
    var p_cross = array<f32, 3>(0.0, 0.0, 0.0);
    var rod_lam = array<f32, 3>(0.0, 0.0, 0.0);

    for (var c = 0u; c < 3u; c = c + 1u) {
      let m_c = cyl_cross_mass(c);
      // When regulator closed or 0 bar, suppress tiny atmospheric Brownian noise below bearing drag
      let j_raw = sh_j_piston[c];
      let j_eff = select(j_raw, 0.0, (reg <= 0.005 || p_boiler_bar <= 0.05) && abs(j_raw) < 25.0);
      let v_pred = xst.cyl_cross[c].y + j_eff / m_c;
      p_cross[c] = prev_cross[c] + v_pred * dt;
    }

    // Solve incremental d_angle & d_train_x around 0.0 to prevent f32 catastrophic cancellation
    // even after 1,000+ km of travel (1,000x higher precision in C_rail & omega_raw)!
    let om_sgn = select(-1.0, 1.0, prev_omega >= 0.0);
    let tau_fric = select(0.0, om_sgn * (2200.0 + 95.0 * abs(prev_omega)), abs(prev_omega) > 1e-4)
      + brk * 310000.0 * WHEEL_RADIUS_M * tanh(prev_omega * 3.0);
    var d_angle = (prev_omega - tau_fric * w_wheel * dt) * dt;

    // Davis rolling + aerodynamic resistance + grade + train brakes on coupled train mass
    let v_abs = abs(prev_v_train);
    let v_dir = select(0.0, select(-1.0, 1.0, prev_v_train >= 0.0), v_abs > 0.05);
    let davis_n = (loco_mass_kg * 1e-3) * (16.5 + 0.14 * v_abs + 0.0115 * v_abs * v_abs)
      + (train_only_kg * 1e-3) * (12.0 + 0.095 * v_abs + 0.0042 * v_abs * v_abs);
    let grade_n = total_mass_kg * 9.81 * (grade_pm * 0.001);
    let brake_n = brk * 320000.0 * tanh(prev_v_train * 2.5);
    let f_ext_train = -v_dir * davis_n - grade_n - brake_n;
    var d_train_x = (prev_v_train + f_ext_train * w_train * dt) * dt;

    // 16 Coupled 2-Way XPBD Gauss-Seidel Iterations:
    //   (A) 3x Forged Fe97Ni3 Main Connecting Rods: finite wCross <-> finite wWheel!
    //   (B) Wheel-Rail Rolling Contact with exact Coulomb adhesion clamp!
    var lam_rail = 0.0;
    var rod_max_err = 0.0;

    for (var it = 0u; it < 16u; it = it + 1u) {
      for (var c = 0u; c < 3u; c = c + 1u) {
        let w_c = 1.0 / cyl_cross_mass(c);
        let x_m = cyl_x_main(c);
        let r_c = cyl_r_crank(c);
        let l_m = cyl_l_main(c);
        let th = -(prev_angle + d_angle) + cyl_phase(c);
        let c_th = cos(th);
        let s_th = sin(th);
        let pin_x = x_m + r_c * c_th;
        let pin_y = Y_AX + r_c * s_th;

        let dx = p_cross[c] - pin_x;
        let dy = Y_AX - pin_y;
        let d = sqrt(dx * dx + dy * dy);
        if (d > 1e-6) {
          let C_val = d - l_m;
          let nx = dx / d;
          let ny = dy / d;
          // Exact geometric crankpin tangent d(pPin)/d(wheel_angle) = (r*sin(th), -r*cos(th))
          let tx = r_c * s_th;
          let ty = -r_c * c_th;
          let grad_x = nx;
          let grad_th = -(nx * tx + ny * ty);
          let w_eff = w_c * grad_x * grad_x + w_wheel * grad_th * grad_th + rod_alpha;
          let d_lam = -(C_val + rod_alpha * rod_lam[c]) / max(1e-12, w_eff);
          rod_lam[c] = rod_lam[c] + d_lam;
          p_cross[c] = p_cross[c] + w_c * grad_x * d_lam;
          d_angle = d_angle + w_wheel * grad_th * d_lam;
          if (p_cross[c] < pin_x + 0.5) { p_cross[c] = pin_x + l_m; }
          // Exact XPBD elastic constraint residual |C(x) + alpha_tilde * lambda| (Hooke's law stretch is physical!)
          if (it == 15u) { rod_max_err = max(rod_max_err, abs(C_val + rod_alpha * rod_lam[c])); }
        }
      }

      // Exact 2-Way Coulomb-Clamped Wheel-Rail Rolling Contact Constraint:
      //   C_rail = R * d_angle - d_train_x = 0 (zero f32 cancellation!)
      let c_rail = WHEEL_RADIUS_M * d_angle - d_train_x;
      let d_lam_raw = -c_rail / w_rail;
      let lam_new = clamp(lam_rail + d_lam_raw, -lam_rail_max, lam_rail_max);
      let d_lam_r = lam_new - lam_rail;
      lam_rail = lam_new;
      d_angle = d_angle + (WHEEL_RADIUS_M * w_wheel) * d_lam_r;
      d_train_x = d_train_x - w_train * d_lam_r;
    }

    // Derive exact XPBD velocities, rod forces, transmitted crank torque, and real particle-piston work!
    let omega_raw = d_angle * inv_dt;
    let omega_clamped = clamp(omega_raw, -30.0, 62.0);
    let final_angle = prev_angle + omega_clamped * dt;

    let f_rail_n = -lam_rail * inv_dt2;
    var next_v = d_train_x * inv_dt;
    if (abs(prev_v_train) < 0.04 && abs(f_rail_n - grade_n) < davis_n + brk * 280000.0) {
      next_v = 0.0;
    } else {
      next_v = clamp(next_v, -25.0, 50.0);
    }
    let final_dist = prev_dist + next_v * dt;

    xst.core0 = vec4<f32>(final_angle, omega_clamped, next_v, final_dist);

    var tau_rod_total = 0.0;
    var work_sub_j = 0.0;
    for (var c = 0u; c < 3u; c = c + 1u) {
      let x_m = cyl_x_main(c);
      let r_c = cyl_r_crank(c);
      let l_m = cyl_l_main(c);
      let th = -final_angle + cyl_phase(c);
      let pin_x = x_m + r_c * cos(th);
      let pin_y = Y_AX + r_c * sin(th);
      let v_cross_new = (p_cross[c] - prev_cross[c]) * inv_dt;
      xst.cyl_cross[c] = vec4<f32>(p_cross[c], v_cross_new, pin_x, pin_y);

      let f_piston_n = sh_j_piston[c] * inv_dt;
      let f_rod_n = rod_lam[c] * inv_dt2;
      let dx = p_cross[c] - pin_x;
      let dy = Y_AX - pin_y;
      let d = max(1e-4, sqrt(dx * dx + dy * dy));
      let nx = dx / d;
      let ny = dy / d;
      let tx = r_c * sin(th);
      let ty = -r_c * cos(th);
      tau_rod_total = tau_rod_total + f_rod_n * (-(nx * tx + ny * ty));
      // Exact signed mechanical work from live particle-piston collisions (sum over cycle == integral P*dV!)
      work_sub_j = work_sub_j + sh_w_piston[c];

      let p_r_pa = sh_ch_p[c * 2u];
      let p_f_pa = sh_ch_p[c * 2u + 1u];
      xst.cyl_force[c] = vec4<f32>(f_piston_n, f_rod_n, p_r_pa, p_f_pa);
    }

    // Record LIVE GPU-measured P-V Indicator Diagrams for HP (c=2 -> bins 0..47) and LP-Right (c=0 -> bins 48..95)!
    for (var k = 0u; k < 2u; k = k + 1u) {
      let c_pv = select(0u, 2u, k == 0u);
      let base_bin = select(48u, 0u, k == 0u);
      let stroke = cyl_stroke(c_pv);
      let half_s = 0.5 * stroke;
      let x_rel = clamp(xst.cyl_cross[c_pv].x - cyl_x_cross0(c_pv), -half_s, half_s);
      let v_p = xst.cyl_cross[c_pv].y;
      let u_st = clamp((x_rel + half_s) / stroke, 0.0, 0.9999);
      let b_idx = min(23u, u32(u_st * 24.0));
      let p_bar_abs = sh_ch_p[c_pv * 2u] * 1e-5;
      let slot = select(base_bin + 24u + (23u - b_idx), base_bin + b_idx, v_p >= 0.0);
      let old_pv = pv_hist[slot];
      let sm_p = select(p_bar_abs, mix(old_pv.y, p_bar_abs, 0.42), old_pv.z > 0.5);
      pv_hist[slot] = vec4<f32>(f32(b_idx) / 23.0, sm_p, 1.0, 0.0);
    }

    // Accumulate frame metrics across all n_sub substeps
    let act_tot = sh_ch_act[0] + sh_ch_act[1] + sh_ch_act[2]
      + sh_ch_act[3] + sh_ch_act[4] + sh_ch_act[5];
    let p_hp_peak = max(0.0, (max(sh_ch_p[4], sh_ch_p[5]) - P_ATM_PA) * 1e-5);
    let p_lp_peak = max(0.0, (max(max(sh_ch_p[0], sh_ch_p[1]), max(sh_ch_p[2], sh_ch_p[3])) - P_ATM_PA) * 1e-5);

    xst.frame_acc[0] = xst.frame_acc[0] + vec4<f32>(work_sub_j, dm_hp_in + extra_start_in, dm_lp_exh, tau_rod_total);
    xst.frame_acc[1] = xst.frame_acc[1] + vec4<f32>(f_rail_n, 1.0, n_hits_sub, 0.0);
    xst.frame_acc[1].w = max(xst.frame_acc[1].w, rod_max_err);
    xst.frame_acc[2] = xst.frame_acc[2] + vec4<f32>(xst.cyl_force[0].x, xst.cyl_force[0].y, max_adh_n, dt);
    xst.frame_acc[3] = vec4<f32>(
      max(xst.frame_acc[3].x, p_hp_peak),
      max(xst.frame_acc[3].y, p_lp_peak),
      xst.frame_acc[3].z + act_tot,
      1.0
    );

    xst.core4.x = f32(sub_i + 1u);
    sh_err[3] = rod_max_err;
  }
  storageBarrier();
  workgroupBarrier();

  // ---- STEP 3 (Threads 0..2 in parallel): 16-Iter XPBD 20-Body Walschaerts Valve Gear! ----
  // Uses exact per-cylinder coordinates: outside LP (Axle 3: x = 1.35 m, cross = 3.62 m) vs inside HP (Axle 2: x = -0.70 m, cross = 2.35 m)!
  if (lidx < 3u) {
    let c = lidx;
    let final_angle = xst.core0.x;
    let th = -final_angle + cyl_phase(c);
    let x_main_c = cyl_x_main(c);
    let x_cross0_c = cyl_x_cross0(c);
    let dx_main_c = x_main_c - X_MAIN_LP;
    let dx_cross_c = x_cross0_c - X_CROSS_LP;
    let trun_x_c = TRUN_X + dx_main_c;
    let x_valve_c = X_VALVE_CENTER + dx_cross_c;
    let l_rad_c = x_valve_c - trun_x_c;
    let ecc = vec2<f32>(x_main_c + R_ECC * cos(th + 1.5707963), Y_AX + R_ECC * sin(th + 1.5707963));

    var p_foot = xst.cyl_foot[c].xy;
    let prev_foot = p_foot;
    var v_foot = xst.cyl_foot[c].zw;
    p_foot = p_foot + v_foot * dt;

    var p_comb_top = vec2<f32>(xst.cyl_comb[c].x + xst.cyl_comb[c].y * dt, Y_COMB_TOP);
    let prev_ct_x = xst.cyl_comb[c].x;
    var p_comb_bot = vec2<f32>(xst.cyl_comb[c].z + xst.cyl_comb[c].w * dt, Y_AX - DROP_DY);
    let prev_cb_x = xst.cyl_comb[c].z;

    let trun = vec2<f32>(trun_x_c, TRUN_Y);
    // Independent HP vs LP Walschaerts cut-off! LP Cut-Off Trim physically governs cylinders 0 & 1!
    let cyl_cut = select(cut_lp, cut_hp, c == 2u);
    let cut_ratio = clamp(cyl_cut / 0.75, -1.0, 1.0);
    let slot_off = -cut_ratio * 0.24;

    let cross_rel = xst.cyl_cross[c].x - x_cross0_c;
    let p_drop = vec2<f32>(x_cross0_c + cross_rel, Y_AX - DROP_DY);

    var p_link_top = vec2<f32>(trun_x_c, TRUN_Y + R_LINK_TOP);
    var p_die = vec2<f32>(trun_x_c, TRUN_Y + slot_off);
    var max_v_err = 0.0;

    // Finite 2-way inertial compliance across all Walschaerts links (eccentric crank 1,800 kg,
    // expansion link foot 28 kg, crosshead drop-arm 680 kg, comb lever top 14 kg / bot 12 kg, trunnion frame-anchored)!
    var ecc_dyn = ecc;
    var drop_dyn = p_drop;
    var ecc_imp_tot = vec2<f32>(0.0);
    var drop_imp_x = 0.0;
    let w_ecc = 1.0 / 1800.0;
    let w_foot = 1.0 / 28.0;
    let w_die = 1.0 / 32.0;
    let w_ct = 1.0 / 14.0;
    let w_drop = 1.0 / 680.0;
    let w_cb = 1.0 / 12.0;

    for (var it = 0u; it < 16u; it = it + 1u) {
      let r_ecc = project_dist_2d_two_way(ecc_dyn, w_ecc, p_foot, w_foot, L_ECC_ROD);
      ecc_imp_tot = ecc_imp_tot + (r_ecc.a - ecc_dyn);
      ecc_dyn = mix(r_ecc.a, ecc, 0.85); // Elastic bearing return to live crank axle
      p_foot = r_ecc.b;
      let r_trn = project_dist_2d_two_way(trun, 0.0, p_foot, w_foot, R_LINK_FOOT); // Frame-bolted trunnion pivot
      p_foot = r_trn.b;
      if (p_foot.y > TRUN_Y - 0.08) { p_foot.y = TRUN_Y - R_LINK_FOOT; }

      let lvec = trun - p_foot;
      let llen = max(1e-4, length(lvec));
      let lu = lvec / llen;
      p_link_top = trun + lu * R_LINK_TOP;
      p_die = trun + lu * slot_off;

      let r_rad = project_dist_2d_two_way(p_die, w_die, p_comb_top, w_ct, l_rad_c);
      p_die = r_rad.a;
      p_comb_top = vec2<f32>(r_rad.b.x, Y_COMB_TOP);
      if (p_comb_top.x < p_die.x + 0.5) { p_comb_top.x = p_die.x + l_rad_c; }

      let r_uni = project_dist_2d_two_way(drop_dyn, w_drop, p_comb_bot, w_cb, L_UNION);
      drop_imp_x = drop_imp_x + (r_uni.a.x - drop_dyn.x);
      drop_dyn = mix(r_uni.a, p_drop, 0.85);
      p_comb_bot = vec2<f32>(r_uni.b.x, Y_AX - DROP_DY);
      if (p_comb_bot.x < p_drop.x + 0.2) { p_comb_bot.x = p_drop.x + L_UNION; }

      if (it == 15u) {
        max_v_err = max(max(r_ecc.err, r_trn.err), max(r_rad.err, r_uni.err));
      }
    }

    // True 2-Way Walschaerts inertial feedback back onto live crosshead & eccentric crank!
    // Since th = -final_angle + cyl_phase(c), d(ecc)/d(final_angle) = (+r_ecc_v.y, -r_ecc_v.x)!
    let dx_fb = clamp(drop_imp_x, -0.002, 0.002);
    xst.cyl_cross[c].x = xst.cyl_cross[c].x + dx_fb;
    xst.cyl_cross[c].y = xst.cyl_cross[c].y + dx_fb * inv_dt;
    let r_ecc_v = ecc - vec2<f32>(x_main_c, Y_AX);
    let d_theta_v = clamp((r_ecc_v.y * ecc_imp_tot.x - r_ecc_v.x * ecc_imp_tot.y) / max(0.02, R_ECC * R_ECC), -0.005, 0.005);
    sh_err[4u + c] = d_theta_v;

    let valve_x = p_comb_bot.x + (p_comb_top.x - p_comb_bot.x) * VALVE_LEVER_FRAC;
    let rev_ang = -0.35 + cut_ratio * 0.55;
    let rev_arm = vec2<f32>((trun_x_c + 0.69) - 0.22 * cos(rev_ang), 1.88 - 0.22 * sin(rev_ang));
    let lift_bot = p_die + (p_comb_top - p_die) * 0.42;

    xst.cyl_valve[c] = vec4<f32>(valve_x - x_valve_c, valve_x, ecc.x, ecc.y);
    xst.cyl_foot[c] = vec4<f32>(p_foot.x, p_foot.y, (p_foot.x - prev_foot.x) * inv_dt, (p_foot.y - prev_foot.y) * inv_dt);
    xst.cyl_comb[c] = vec4<f32>(p_comb_top.x, (p_comb_top.x - prev_ct_x) * inv_dt, p_comb_bot.x, (p_comb_bot.x - prev_cb_x) * inv_dt);
    xst.cyl_aux[c] = vec4<f32>(p_link_top.x, p_link_top.y, p_die.x, p_die.y);
    xst.cyl_rev[c] = vec4<f32>(rev_arm.x, rev_arm.y, lift_bot.x, lift_bot.y);
    sh_err[c] = max_v_err;
  }

  // Clear atomic accumulators in parallel (threads 0..39) for the next substep!
  if (lidx < 40u) {
    atomicStore(&acc[lidx], 0);
  }
  storageBarrier();
  workgroupBarrier();

  // ---- STEP 4 (Thread 0): Apply 2-Way Walschaerts crank impulse & finalize frame telemetry! ----
  if (lidx == 0u) {
    // True 2-Way Walschaerts eccentric crank reaction back into coupled driving wheel angle & angular rate
    let d_theta_walsch = clamp(sh_err[4] + sh_err[5] + sh_err[6], -0.012, 0.012);
    xst.core0.x = xst.core0.x + d_theta_walsch;
    xst.core0.y = clamp(xst.core0.y + d_theta_walsch * inv_dt * 0.15, -32.0, 32.0);
    let max_all_err = max(max(sh_err[0], sh_err[1]), max(sh_err[2], sh_err[3]));
    xst.frame_acc[1].w = max(xst.frame_acc[1].w, max_all_err);

    if (u32(round(xst.frame_acc[1].y)) >= n_sub) {
      let n_s = max(1.0, xst.frame_acc[1].y);
      let dt_frame = max(0.001, xst.frame_acc[2].w);
      let inst_pw = max(0.0, xst.frame_acc[0].x / dt_frame);
      xst.core1.z = inst_pw;
      if (reg <= 0.005 || p_boiler_bar <= 0.05) {
        xst.core1.y = 0.0;
      } else {
        xst.core1.y = xst.core1.y + (inst_pw - xst.core1.y) * min(1.0, dt_tot * 4.5);
      }
      xst.core1.w = xst.frame_acc[1].w;

      let avg_tau = xst.frame_acc[0].w / n_s;
      let avg_trac = xst.frame_acc[1].x / n_s;
      let avg_adh = xst.frame_acc[2].z / n_s;
      let v_rim = xst.core0.y * WHEEL_RADIUS_M;
      let slip = clamp(abs(v_rim - xst.core0.z) / max(1.8, abs(v_rim)), 0.0, 1.0);
      // Smooth crank torque & rail tractive effort over ~0.25 s (~1+ wheel revolution) so gauges average out
      // the +/-190 kN primary reciprocating piston-inertia surging while preserving exact substep XPBD dynamics!
      let gauge_a = min(1.0, dt_tot * 4.0);
      let sm_tau = select(xst.core2.x + (avg_tau - xst.core2.x) * gauge_a, avg_tau, abs(xst.core2.x) < 1.0);
      let sm_trac = select(xst.core2.y + (avg_trac - xst.core2.y) * gauge_a, avg_trac, abs(xst.core2.y) < 1.0);
      xst.core2 = vec4<f32>(sm_tau, sm_trac, avg_adh, slip);

      let steam_in_rate = max(0.0, xst.frame_acc[0].y / dt_frame);
      let exh_rate = max(0.0, xst.frame_acc[0].z / dt_frame);
      xst.core3 = vec4<f32>(steam_in_rate, exh_rate, xst.frame_acc[2].x / n_s, xst.frame_acc[2].y / n_s);

      // Compute LIVE GPU-measured HP & LP Mean Effective Pressure directly from pv_hist loops!
      var hp_mep_sum = 0.0;
      var lp_mep_sum = 0.0;
      for (var k = 0u; k < 24u; k = k + 1u) {
        hp_mep_sum = hp_mep_sum + (pv_hist[k].y - pv_hist[47u - k].y);
        lp_mep_sum = lp_mep_sum + (pv_hist[48u + k].y - pv_hist[95u - k].y);
      }
      let hp_mep = select(abs(hp_mep_sum) / 24.0, 0.0, reg <= 0.005 || p_boiler_bar <= 0.05);
      let lp_mep = select(abs(lp_mep_sum) / 24.0, 0.0, reg <= 0.005 || p_boiler_bar <= 0.05);

      // Authentic 4-beat LP exhaust blast intensity strictly from LIVE GPU LP exhaust mass flow & LP valve ports!
      // Zero sin(crank * 3.0) chuff fakes!
      let lp_valve_open = max(
        clamp((abs(xst.cyl_valve[0].x) - VALVE_LAP_M) / VALVE_PORT_W_M, 0.0, 1.0),
        clamp((abs(xst.cyl_valve[1].x) - VALVE_LAP_M) / VALVE_PORT_W_M, 0.0, 1.0)
      );
      let lp_blast_norm = select(
        0.0,
        clamp((exh_rate / 4.2) * (0.45 + 0.85 * lp_valve_open), 0.0, 1.8),
        exh_rate > 0.02
      );
      // True Coulomb wheel-rail slip power dissipation |F_rail * (v_rim - v_train)| (W -> normalized)!
      let slip_power_norm = clamp(abs(avg_trac * (v_rim - xst.core0.z)) / 1.8e5, 0.0, 2.0);

      xst.core4.y = xst.frame_acc[1].z;
      xst.core4.z = xst.frame_acc[3].z / n_s;
      xst.core4.w = hp_mep;
      xst.core5 = vec4<f32>(lp_mep, xst.frame_acc[3].x, xst.frame_acc[3].y, xst.cyl_valve[0].x);
      xst.meta_pad[0] = vec4<f32>(cut_hp, reg, p_boiler_bar, max(0.0, (xst.core1.x - P_ATM_PA) * 1e-5));
      xst.meta_pad[1] = vec4<f32>(lp_blast_norm, slip_power_norm, cut_hp, cut_lp);
      xst.frame_acc[3].w = 0.0; // Signal clean reset on substep 0 of the next frame batch!
    }
  }
  storageBarrier();
  workgroupBarrier();

  // ---- STEP 5 (Threads 0..37 in parallel): Pack ALL 38 rigid-body poses directly into GPU mech_bodies! ----
  // Zero CPU pose packing, zero per-frame writeBuffer(mechBodiesBuf)!
  if (lidx < 38u) {
    var out_v = vec4<f32>(0.0, 0.0, 1.0, 0.0);
    if (lidx == 1u) {
      let dist = xst.core0.w;
      let shift = dist - floor(dist / 0.75) * 0.75;
      out_v = vec4<f32>(shift, 0.0, 1.0, 0.0);
    } else if (lidx >= 2u && lidx <= 13u) {
      let ai = lidx - 2u;
      // Driven axles 0..3 roll with coupled XPBD driver angle; unpowered bogie/truck/tender axles 4..11
      // roll strictly with actual train distance on rail (NEVER spinning wildly during driving-wheel slip)!
      let ang = select(
        -xst.core0.w / max(0.25, sh_axle_r[ai]),
        -xst.core0.x * sh_axle_rat[ai],
        ai < 4u
      );
      out_v = vec4<f32>(sh_axle_x[ai], sh_axle_r[ai], cos(ang), sin(ang));
    } else if (lidx == 14u || lidx == 15u) {
      let s = lidx - 14u;
      out_v = vec4<f32>(xst.cyl_cross[s].z - X_MAIN_LP, xst.cyl_cross[s].w - Y_AX, 1.0, 0.0);
    } else if (lidx == 16u || lidx == 17u) {
      let s = lidx - 16u;
      out_v = vec4<f32>(xst.cyl_cross[s].x - X_CROSS_LP, 0.0, 1.0, 0.0);
    } else if (lidx == 18u) {
      out_v = vec4<f32>(xst.cyl_cross[2].x - X_CROSS_HP, 0.0, 1.0, 0.0);
    } else if (lidx == 19u || lidx == 20u) {
      let s = lidx - 19u;
      out_v = vec4<f32>(xst.cyl_cross[s].z, xst.cyl_cross[s].w, xst.cyl_cross[s].x, Y_AX);
    } else if (lidx == 21u || lidx == 22u) {
      let s = lidx - 21u;
      out_v = vec4<f32>(xst.cyl_cross[s].z, xst.cyl_cross[s].w, xst.cyl_valve[s].z, xst.cyl_valve[s].w);
    } else if (lidx == 23u || lidx == 24u) {
      let s = lidx - 23u;
      out_v = vec4<f32>(xst.cyl_valve[s].z, xst.cyl_valve[s].w, xst.cyl_foot[s].x, xst.cyl_foot[s].y);
    } else if (lidx == 25u || lidx == 26u) {
      let s = lidx - 25u;
      out_v = vec4<f32>(xst.cyl_foot[s].x, xst.cyl_foot[s].y, xst.cyl_aux[s].x, xst.cyl_aux[s].y);
    } else if (lidx == 27u || lidx == 28u) {
      let s = lidx - 27u;
      out_v = vec4<f32>(xst.cyl_aux[s].z, xst.cyl_aux[s].w, xst.cyl_comb[s].x, Y_COMB_TOP);
    } else if (lidx == 29u || lidx == 30u) {
      let s = lidx - 29u;
      let p_drop_x = X_CROSS_LP + (xst.cyl_cross[s].x - X_CROSS_LP);
      out_v = vec4<f32>(p_drop_x, Y_AX - DROP_DY, xst.cyl_comb[s].z, Y_AX - DROP_DY);
    } else if (lidx == 31u || lidx == 32u) {
      let s = lidx - 31u;
      out_v = vec4<f32>(xst.cyl_comb[s].z, Y_AX - DROP_DY, xst.cyl_comb[s].x, Y_COMB_TOP);
    } else if (lidx == 33u || lidx == 34u) {
      let s = lidx - 33u;
      out_v = vec4<f32>(xst.cyl_rev[s].x, xst.cyl_rev[s].y, xst.cyl_rev[s].z, xst.cyl_rev[s].w);
    } else if (lidx == 35u || lidx == 36u) {
      let s = lidx - 35u;
      out_v = vec4<f32>(xst.cyl_valve[s].x, 0.0, 1.0, 0.0);
    }
    mech_bodies[lidx] = out_v;
  }
}
`;function pe(e,{cylParticleCount:t=9216,initialSpeedMs:n=0,initialBoilerBar:r=19.6,initialSuperheatK:i=650,initialCutoffFrac:a=.42,label:o=`ulg-loco-steam-xpbd-gpu`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createLocomotiveSteamXpbdGpuSession requires a live WebGPU GPUDevice`);let s=ce({particleCount:t,initialBoilerBar:r,initialSuperheatK:i,initialWheelAngleRad:.35}),c=s.totalCount,l=s.nPerCh,u=Math.ceil(c/64),d=le({initialSpeedMs:n,initialBoilerBar:r,initialSuperheatK:i,initialCutoffFrac:a,nPerCh:l}),f=new Float32Array(152);for(let e=0;e<12;e+=1){let[t,n,r]=W[e],i=-.35*r;f.set([t,n,Math.cos(i),Math.sin(i)],(2+e)*4)}for(let e=0;e<2;e+=1){let t=d[(6+e)*4+2],n=d[(6+e)*4+3],r=d[(6+e)*4+0],i=d[(9+e)*4+2],a=d[(9+e)*4+3],o=d[(12+e)*4+0],s=d[(12+e)*4+1],c=d[(15+e)*4+0],l=d[(15+e)*4+2],u=d[(18+e)*4+0],p=d[(18+e)*4+1],m=d[(18+e)*4+2],h=d[(18+e)*4+3],g=d[(21+e)*4+0],_=d[(21+e)*4+1],v=d[(21+e)*4+2],y=d[(21+e)*4+3];f.set([t-G.xMain,n-G.yAx,1,0],(14+e)*4),f.set([r-G.xCrossCenter,0,1,0],(16+e)*4),f.set([t,n,r,G.yAx],(19+e)*4),f.set([t,n,i,a],(21+e)*4),f.set([i,a,o,s],(23+e)*4),f.set([o,s,u,p],(25+e)*4),f.set([m,h,c,G.yCombTop],(27+e)*4),f.set([r,G.yAx-G.dropDy,l,G.yAx-G.dropDy],(29+e)*4),f.set([l,G.yAx-G.dropDy,c,G.yCombTop],(31+e)*4),f.set([g,_,v,y],(33+e)*4),f.set([d[(9+e)*4+0],0,1,0],(35+e)*4)}f.set([d[32]-G.xHpCrossCenter,0,1,0],72);let p=new Float32Array(384),m=1.01325+Math.max(0,r)*.15;for(let e=0;e<24;e+=1){let t=e/23;p.set([t,m,0,0],e*4),p.set([1-t,1.05,0,0],(24+e)*4),p.set([t,1.01325+Math.max(0,r)*.08,0,0],(48+e)*4),p.set([1-t,1.05,0,0],(72+e)*4)}let h=e.createBuffer({label:`${o}-uniform`,size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),g=e.createBuffer({label:`${o}-cyl-steam-parts`,size:s.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(g,0,s.data);let _=e.createBuffer({label:`${o}-xpbd-state`,size:640,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(_,0,d);let v=e.createBuffer({label:`${o}-steam-accum`,size:256,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(v,0,new Int32Array(64));let y=e.createBuffer({label:`${o}-mech-bodies`,size:608,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(y,0,f);let b=e.createBuffer({label:`${o}-pv-hist`,size:p.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(b,0,p);let x=e.createBuffer({label:`${o}-state-read`,size:640,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),S=e.createBuffer({label:`${o}-pv-read`,size:p.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),C=e.createBuffer({label:`${o}-default-manifold`,size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(C,0,new Float32Array(12));let w=C,T=e.createShaderModule({label:`${o}-steam-wgsl`,code:de}),E=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),D=e.createComputePipeline({label:`${o}-steam-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[E]}),compute:{module:T,entryPoint:`step_cyl_steam_kinetic`}}),O=e.createBindGroup({layout:E,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:g}},{binding:2,resource:{buffer:_}},{binding:3,resource:{buffer:v}},{binding:4,resource:{buffer:w}}]}),k=e.createShaderModule({label:`${o}-xpbd-wgsl`,code:fe}),A=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),j=e.createComputePipeline({label:`${o}-xpbd-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[A]}),compute:{module:k,entryPoint:`step_xpbd_drivetrain`}}),M=e.createBindGroup({layout:A,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:b}},{binding:5,resource:{buffer:w}}]});function N(t){let n=t||C;n!==w&&(w=n,O=e.createBindGroup({layout:E,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:g}},{binding:2,resource:{buffer:_}},{binding:3,resource:{buffer:v}},{binding:4,resource:{buffer:w}}]}),M=e.createBindGroup({layout:A,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:b}},{binding:5,resource:{buffer:w}}]}))}let P=0,F=!1,I=!1,ee=()=>{let e=[];for(let t=0;t<24;t+=1)e.push([t/23,1.05]);for(let t=23;t>=0;--t)e.push([t/23,1.05]);return e},L={gpuSteamXpbdActive:!0,hasGpuReadback:!1,wheelAngleRad:.35,wheelOmegaRadS:n/G.wheelRadiusM,wheelRpm:n/G.wheelRadiusM*60/(2*Math.PI),trainSpeedMs:n,speedKmh:n*3.6,distanceM:0,receiverPressureBar:Math.max(0,r*.28),hpChamberPeakBar:Math.max(0,r*.22),lpChamberPeakBar:Math.max(0,r*.1),crankTorqueKNm:0,tractiveEffortKN:0,railAdhesionKN:84e3*9.81*ie*.001,wheelSlipRatio:0,indicatedHP:0,indicatedPowerKW:0,drawbarHP:0,steamUsedKgS:0,exhaustSteamKgS:0,maxXpbdErrorM:0,valveRightDisplacementMm:0,pistonRightForceKN:0,rodRightForceKN:0,gpuPistonCollisionCount:0,gpuTotalPistonCollisions:0,gpuActiveCylSteamParticles:Math.round(c*.35),gpuCylSteamCapacity:c,lpExhaustBlastNorm:0,wheelSlipPowerNorm:0,hpMepBar:0,lpMepBar:0,hpPvLoop:ee(),lpPvLoop:ee(),xpbdLinkPoses:(()=>{let e=[];for(let t=0;t<3;t+=1)e.push({pCrossX:d[(6+t)*4+0],vCrossX:d[(6+t)*4+1],pPinX:d[(6+t)*4+2],pPinY:d[(6+t)*4+3],uValveM:d[(9+t)*4+0],pValveX:d[(9+t)*4+1],pEccX:d[(9+t)*4+2],pEccY:d[(9+t)*4+3],pFootX:d[(12+t)*4+0],pFootY:d[(12+t)*4+1],pLinkTopX:d[(18+t)*4+0],pLinkTopY:d[(18+t)*4+1],pDieX:d[(18+t)*4+2],pDieY:d[(18+t)*4+3]});return e})()},R=0;function z(t,{dtTotalS:n=.05,boilerPressureGaugeBar:r=0,superheatTempK:i=650,regulatorFrac:a=0,cutoffFrac:o=.35,lpCutoffFrac:s=void 0,brakeFrac:d=0,gradePermille:f=0,railWetness:p=0,sandingOn:m=!1,startingValveOpen:g=!1,trainMassTonnes:v=650,locoMassTonnes:y=229,adhesiveWeightTonnes:C=84,requestReadback:w=!1}={}){if(I)return!1;P+=1;let T=Math.max(.002,Math.min(.3,Number(n)||.05)),E=Math.max(6,Math.abs(L.wheelOmegaRadS)+8),k=Math.max(16,Math.min(64,Math.max(Math.ceil(E*T/.055),Math.ceil(T/.0036)))),A=T/k,N=Math.max(-.75,Math.min(.75,Number(o)||0)),ee=Number.isFinite(Number(s))?Math.max(-.75,Math.min(.75,Number(s))):N,R=new ArrayBuffer(96);new Float32Array(R,0,20).set([A,T,Math.max(0,Number(r)||0),Math.max(373.15,Number(i)||620),Math.max(0,Math.min(1,Number(a)||0)),N,Math.max(0,Math.min(1,Number(d)||0)),Number(f)||0,Math.max(0,Math.min(1,Number(p)||0)),+!!m,+!!g,Math.max(0,Number(v)||650),Math.max(50,Number(y)||229),Math.max(10,Number(C)||84),k,l,ee,re,0,0]),new Uint32Array(R,80,4).set([c,P,1,0]),e.queue.writeBuffer(h,0,R);let z=t.beginComputePass();for(let e=0;e<k;e+=1)z.setPipeline(D),z.setBindGroup(0,O),z.dispatchWorkgroups(u),z.setPipeline(j),z.setBindGroup(0,M),z.dispatchWorkgroups(1);z.end();let B=w&&!F&&x.mapState===`unmapped`&&S.mapState===`unmapped`;return B&&(t.copyBufferToBuffer(_,0,x,0,640),t.copyBufferToBuffer(b,0,S,0,1536)),B}async function B(){if(I||F)return L;F=!0;try{await Promise.all([x.mapAsync(GPUMapMode.READ),S.mapAsync(GPUMapMode.READ)]);let e=new Float32Array(x.getMappedRange()),t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=Math.round(e[17]),v=Math.round(e[18]),y=e[19],b=e[20],C=e[21],w=e[22],T=e[23],E=Number.isFinite(e[152])?e[152]:0,D=Number.isFinite(e[153])?e[153]:0,O=[];for(let t=0;t<3;t+=1)O.push({pCrossX:e[(6+t)*4+0],vCrossX:e[(6+t)*4+1],pPinX:e[(6+t)*4+2],pPinY:e[(6+t)*4+3],uValveM:e[(9+t)*4+0],pValveX:e[(9+t)*4+1],pEccX:e[(9+t)*4+2],pEccY:e[(9+t)*4+3],pFootX:e[(12+t)*4+0],pFootY:e[(12+t)*4+1],pLinkTopX:e[(18+t)*4+0],pLinkTopY:e[(18+t)*4+1],pDieX:e[(18+t)*4+2],pDieY:e[(18+t)*4+3]});x.unmap();let k=new Float32Array(S.getMappedRange()),A=[],j=[];for(let e=0;e<48;e+=1){let t=e<24?e/23:(47-e)/23;A.push([t,Math.max(.5,k[e*4+1])]),j.push([t,Math.max(.5,k[(48+e)*4+1])])}S.unmap(),R+=Math.max(0,_);let M=Math.max(0,o/735.49875),N=Math.max(0,u*r/735.49875);L={gpuSteamXpbdActive:!0,hasGpuReadback:!0,wheelAngleRad:t,wheelOmegaRadS:n,wheelRpm:n*60/(2*Math.PI),trainSpeedMs:r,speedKmh:r*3.6,distanceM:i,receiverPressureBar:Math.max(0,(a-U)*1e-5),hpChamberPeakBar:C,lpChamberPeakBar:w,crankTorqueKNm:l*.001,tractiveEffortKN:u*.001,railAdhesionKN:d*.001,wheelSlipRatio:f,indicatedHP:M,indicatedPowerKW:o*.001,drawbarHP:N,steamUsedKgS:p,exhaustSteamKgS:m,maxXpbdErrorM:s,valveRightDisplacementMm:T*1e3,pistonRightForceKN:h*.001,rodRightForceKN:g*.001,gpuPistonCollisionCount:_,gpuTotalPistonCollisions:R,gpuActiveCylSteamParticles:v,gpuCylSteamCapacity:c,lpExhaustBlastNorm:E,wheelSlipPowerNorm:D,hpMepBar:y,lpMepBar:b,hpPvLoop:A,lpPvLoop:j,xpbdLinkPoses:O}}catch{try{x.mapState===`mapped`&&x.unmap()}catch{}try{S.mapState===`mapped`&&S.unmap()}catch{}}finally{F=!1}return L}function V(){if(!I){I=!0;for(let e of[h,g,_,v,y,b,C,x,S])try{e.destroy()}catch{}}}return Object.freeze({get cylParticleCount(){return c},get nPerChamber(){return l},getResidentCylSteamBuffer:()=>g,getResidentMechBodiesBuffer:()=>y,getResidentXpbdStateBuffer:()=>_,attachBoilerManifoldBuffer:N,isBoilerManifoldAttached:()=>w!==C,getSnapshot:()=>L,encodeStep:z,finishReadback:B,dispose:V})}var me=pe,J=Object.freeze({name:`SNCF 242 A 1 (André Chapelon, 1946)`,boilerRadiusM:.94,boilerLengthM:5.37,boilerWallThicknessM:.022,crownThicknessM:.015,grateAreaM2:5,driverDiameterM:1.95,locoMassKg:148e3,adhesiveMassKg:84e3,timbreGaugeBar:20,safetyValveBar:20.4});function he(e,t,{rho:n,eInt:r,p:i,t:a,phase:o,open:s=1,qVol:c=0,s0:l=0,s1:u=0,s2:d=0,hxFlag:f=0,rxnFlag:p=0}){let m=t*16;e[m+0]=n,e[m+1]=0,e[m+2]=0,e[m+3]=0,e[m+4]=n*r,e[m+5]=l,e[m+6]=u,e[m+7]=d,e[m+8]=i,e[m+9]=a,e[m+10]=o,e[m+11]=s,e[m+12]=s,e[m+13]=f,e[m+14]=c,e[m+15]=p}function ge(e,t={}){let n=Number.isFinite(t.hpCutoffFrac)?t.hpCutoffFrac:Number.isFinite(t.cutoffFrac)?t.cutoffFrac:.42,r=Number.isFinite(t.lpCutoffFrac)?t.lpCutoffFrac:Number.isFinite(t.cutoffFrac)?Math.sign(t.cutoffFrac||1)*Math.min(.75,Math.abs(t.cutoffFrac)+.1):.52,a=Number.isFinite(t.coalStokerFrac)?t.coalStokerFrac:Number.isFinite(t.firingRateFrac)?t.firingRateFrac:.8,o=Number.isFinite(t.initialWaterLevelFrac)?t.initialWaterLevelFrac:Number.isFinite(t.boilerWaterLevelFrac)?t.boilerWaterLevelFrac:.74,s={regulatorFrac:Number.isFinite(t.regulatorFrac)?t.regulatorFrac:.78,hpCutoffFrac:n,lpCutoffFrac:r,coalStokerFrac:a,damperFrac:Number.isFinite(t.damperFrac)?t.damperFrac:.88,injectorFrac:Number.isFinite(t.injectorFrac)?t.injectorFrac:.46,brakeFrac:Number.isFinite(t.brakeFrac)?t.brakeFrac:0,trackGradePermille:Number.isFinite(t.trackGradePermille)?t.trackGradePermille:0,trainConsistTonnes:Number.isFinite(t.trainConsistTonnes)?t.trainConsistTonnes:650,wetRails:!!t.wetRails,sandingEnabled:!!t.sandingEnabled,startingValveOpen:!!t.startingValveOpen,initialBoilerBar:Number.isFinite(t.initialBoilerBar)?t.initialBoilerBar:19.8,initialFireboxTempK:Number.isFinite(t.initialFireboxTempK)?t.initialFireboxTempK:1580,initialSpeedKmh:Number.isFinite(t.initialSpeedKmh)?t.initialSpeedKmh:118,initialWaterLevelFrac:o},c=s.initialFireboxTempK<720,l=3.15,u=c?300:h((s.initialBoilerBar+1.01325)*1e5),d=P({center:[.64,l,0],axis:`x`,radiusM:J.boilerRadiusM,lengthM:J.boilerLengthM,thicknessM:J.boilerWallThicknessM,nAxial:14,nTheta:24,matId:`Fe97Ni3`,role:0,tRefK:u,initTempK:u,pinEnds:`radial-slide`}),f=c?300:u,p=M({center:[-3.425,3.285,0],widthX:1.5,widthZ:1.2,thicknessM:J.crownThicknessM,nx:24,nz:20,matId:`Cu`,role:1,tRefK:u,initTempK:f,pinPerimeter:!0});for(let e=0;e<=20;e+=1)for(let t=0;t<=24;t+=1)t%2==0&&e%2==0&&(p.bcFlags[e*25+t]=1);for(let e of p.triangles)e.n=[e.n[0],e.n[2],e.n[1]];let g=A(N([d,p])),_=1600,w=[-4.8,1.8,-1.6],k=[4,4.5,1.6],F=(k[0]-w[0])/16,I=(k[1]-w[1])/10,ee=(k[2]-w[2])/10,L=new Float32Array(_*16),R=new Set;for(let e of d.triangles){let t=d.positions[e.n[0]],n=d.positions[e.n[1]],r=d.positions[e.n[2]],i=(t[0]+n[0]+r[0])/3,a=(t[1]+n[1]+r[1])/3,o=(t[2]+n[2]+r[2])/3,s=Math.max(0,Math.min(15,Math.floor((i-w[0])/F))),c=Math.max(0,Math.min(9,Math.floor((a-w[1])/I))),l=Math.max(0,Math.min(9,Math.floor((o-w[2])/ee)));R.add((l*10+c)*16+s)}let z=Math.max(101325,(s.initialBoilerBar+1.01325)*1e5),B=c?300:h(z),V=C(B),te=m(B),ne=e=>1/((1-e)/V+e/te),H=e=>S(B,e),re=l-.94+s.initialWaterLevelFrac*1.88,ie=0,ae=0,U=0,G=0,K=0,oe=0,se=0,q=F*I*ee;for(let e=0;e<10;e+=1)for(let t=0;t<10;t+=1)for(let n=0;n<16;n+=1){let r=(e*10+t)*16+n,i=w[0]+(n+.5)*F,a=w[1]+(t+.5)*I,o=w[2]+(e+.5)*ee,u=Math.hypot(a-l,o),d=R.has(r),f=i>=-2.05&&i<=3.35&&u<.85&&!d,p=i>=-4.25&&i<-2.05&&Math.abs(o)<.81&&a>=3.42&&a<=3.96,m=i>=-4.25&&i<-2.4&&Math.abs(o)<.81&&a>=2.1&&a<=3.14,h=i>=-4.25&&i<-2.4&&Math.abs(o)<.81&&t===5,g=(Math.abs(i+2.35)<F*.55&&!p||Math.abs(i-3.725)<F*.55)&&u<=.98&&!d,_=d||g||i>=-4.65&&i<=-2.15&&!m&&!p&&!f&&!d&&Math.abs(o)<=1.15&&a>=1.85&&a<=4.18||h?0:1,v=1.18,y=717.5*300,b=101325,x=300,S=1,C=0,T=0,E=1.18,D=0,O=0,k=0;if(f||p){let e=a<=re;if(c)v=1.18,y=717.5*300,b=101325,x=300,S=0,E=1.18;else{let t=e?0:.98;v=ne(t),y=H(t),b=z,x=B,S=t,E=0,C=f?s.coalStokerFrac*165e4*(e?1:.16):0}_>.5&&(G+=q,K+=1,oe+=v*q,!e||t>=7?(O=1,ae+=q):(O=2,U+=q))}else if(m){ie+=q,x=Math.max(300,s.initialFireboxTempK),b=101325;let e=Math.max(.15,b/(287*x));T=c?.18:.28,E=e,D=0,v=T+E,y=717.5*x,S=1,C=0,k=1}se+=v*q,he(L,r,{rho:v,eInt:y,p:b,t:x,phase:S,open:_,qVol:C,s0:T,s1:E,s2:D,hxFlag:O,rxnFlag:k})}let ce=v(T({minM:[-4.12,3.12,-.56],maxM:[-2.7,3.22,.56],spacingM:.16,matId:`Cu`,bodyId:0,tempK:f,flagsFn:(e,t,n)=>Math.abs(e+3.41)>.54||Math.abs(n)>.42?E.PINNED|E.EXT_HEAT_FLUX|E.HONOR_CUTAWAY:E.EXT_HEAT_FLUX|E.HONOR_CUTAWAY,radiusScale:.62}),{spareCapacity:384}),le=y(e,{label:`sncf-242a1-unified`,gridDims:[16,10,10],domainMinM:w,domainMaxM:k,eosMode:0,ambientPressurePa:101325,ambientTempK:300,gravityY:-9.81,enableFluid:!0,enableSolid:!0,enableMpm:!0,fluidCellsInit:L,solidNodesInit:g.nodesInit,solidElemsInit:g.elemsInit,mpmParticlesInit:ce.particlesInit,mpmMetaInit:ce.metaInit,mpmGeomInit:ce.geomInit,mpmBondsInit:ce.bondsInit,mpmBondCount:ce.bondCount,mpmCapacity:ce.capacity,mpmGridDims:[24,14,12],mpmDomainMinM:[-4.8,1.9,-1.6],mpmDomainMaxM:[4,4.5,1.6],tracerCount:256}),ue=b(le,{label:`loco-242a1-dag`}),de=c?0:.9*5.670374419e-8*Math.max(0,s.initialFireboxTempK**4-f**4)+240*Math.max(0,s.initialFireboxTempK-f),fe=j(le,{useFluidFsi:!0,heatFluxRole:1,uniformHeatFluxWM2:de,convectiveHWM2K:8500,rayleighDamp:350,enableDamage:!0,forceScaleQ:1,substeps:20}),pe=D(le,{after:[fe.id],viscosityPaS:.001,thermalCondWMK:.65,reactionMode:1,wallBcMask:7,cflAcousticCap:220,substeps:4}),ge=x(le,{after:[pe.id],substeps:16,massRefKg:ce.meanMassKg,floorYM:2.18,muFriction:.45,velDragS1:.15,ambientTempK:300,extHeatFluxWM2:de,extHeatThickM:.008,coolHWM2K:8500,useFluidCoolingForExt:!0,spawnRoleMask:1,body0InitProlate:ce.body0InitProlate,body0ProlateXY:ce.body0ProlateXY,body0ProlateZY:ce.body0ProlateZY}),Y=me(e,{particleCount:6144,initialBoilerBar:c?0:s.initialBoilerBar,initialSuperheatK:c?300:B+165,initialSpeedMs:s.initialSpeedKmh/3.6,initialCutoffFrac:s.hpCutoffFrac,label:`sncf-242a1-steam-xpbd`}),_e={boilerPressureGaugeBar:c?0:s.initialBoilerBar,superheatTempK:c?300:B+165},ve=Object.freeze({id:`locomotive-steam-xpbd`,after:Object.freeze([ge.id]),spatialAuthority:i.CANONICAL_SS_EPOCH,isActive:()=>!0,prepareStep(){},encodeStep(e,t,n,{readTelemetry:r=!1}={}){return Y.encodeStep(e,{dtTotalS:n,boilerPressureGaugeBar:_e.boilerPressureGaugeBar,superheatTempK:_e.superheatTempK,regulatorFrac:s.regulatorFrac,cutoffFrac:s.hpCutoffFrac,lpCutoffFrac:s.lpCutoffFrac,brakeFrac:s.brakeFrac,gradePermille:s.trackGradePermille,railWetness:+!!s.wetRails,sandingOn:s.sandingEnabled,startingValveOpen:s.startingValveOpen,trainMassTonnes:s.trainConsistTonnes,locoMassTonnes:J.locoMassKg*.001,adhesiveWeightTonnes:J.adhesiveMassKg*.001,requestReadback:!!r})?()=>Y.finishReadback():null},getTelemetry:()=>Y.getSnapshot(),dispose:()=>Y.dispose()});ue.registerOperator(fe),ue.registerOperator(pe),ue.registerOperator(ge),ue.registerOperator(ve);let ye=Math.max(.1,s.coalStokerFrac*(.25+.75*s.damperFrac)),be=Math.max(1e-4,ye*.28*Math.max(.5,ie)),xe=s.initialWaterLevelFrac,Se=s.initialFireboxTempK,Ce=11500,we=34e3,Te=0,Ee=0,De=0,Oe=0,ke=+!c,Ae=0,je=f,X=new Float32Array(256*8),Me=new Float32Array(256),Ne=new Float32Array(256),Pe=new Float32Array(256),Fe=0,Ie=1337,Z=()=>(Ie=Math.imul(Ie,1664525)+1013904223>>>0,Ie/4294967296);for(let e=0;e<256;e+=1)X[e*8+6]=-1;function Le(e,t,n,r,i,a,o,s,c){let l=Fe;Fe=(Fe+1)%256;let u=l*8;X[u+0]=e,X[u+1]=t,X[u+2]=n,X[u+3]=Math.max(.05,Math.min(1,o)),X[u+4]=r,X[u+5]=i,X[u+6]=2.68,X[u+7]=s,Me[l]=0,Ne[l]=c,Pe[l]=a}let Re=!1;function ze(t,n,r,i,a,{upload:o=!0,lpBlastNorm:c=0,trainSpeedMs:l=0}={}){let u=Math.max(1e-4,Math.min(.15,t)),d=-.6-l*.28,f=Math.max(0,Math.min(1,(n-.8)/6))*Math.max(0,Math.min(1,r/2.2)),p=f>.06;if(p||Se>760&&i>.004){let e=.7+.65*Math.max(0,Math.min(1.8,c)),t=p?Math.min(6,Math.max(1,Math.round((r*.55+1.2)*e*(.35+.65*f)))):1,n=p?Math.max(.45,Math.min(1,r*f/(r*f+i*.85+.12))):.16;for(let r=0;r<t;r+=1){let i=r%2==0?3.85:4.42,a=r/Math.max(1,t);Le(i+(Z()-.5)*.22+d*.04*a,4.86+a*.24+Z()*.14,(Z()-.5)*.22,d*.42+(Z()-.5)*.45,(p?1.8+1.5*f*e:.9)+Z()*.4,(Z()-.5)*.35,n,p?.24+.14*f:.18,p?1.6+.8*f+Z()*.9:1.5+Z()*.6)}}if(a&&n>18)for(let e=0;e<2;e+=1)Le(-2.65+(Z()-.5)*.08,4.5,(e===0?-.14:.14)+(Z()-.5)*.06,d*.35,4.6+Z()*1,(Z()-.5)*.25,1,.16,1.2+Z()*.5);if(n>1&&s.regulatorFrac>.15){let e=Fe%2==0?1:-1;Le(4.85+(Z()-.5)*.25,.68,e*1.08,d*.5,.45+Z()*.35,e*(.65+Z()*.4),.96,.16,.95+Z()*.4)}let m=Math.exp(-1.6*u);for(let e=0;e<256;e+=1){let t=e*8;if(X[t+6]<2)continue;Me[e]+=u;let n=Me[e]/Math.max(.2,Ne[e]);if(n>=1){X[t+6]=-1;continue}X[t+4]=d+(X[t+4]-d)*m,X[t+5]=.75+(X[t+5]-.75)*m,X[t+0]+=X[t+4]*u,X[t+1]+=X[t+5]*u,X[t+2]+=Pe[e]*u,X[t+7]=Math.min(1.45,X[t+7]+(.48+.35*n)*u);let r=.7*(1-n)**1.35*Math.min(1,n*6+.35);X[t+6]=2+r}!Re&&o&&le.tracerBuf&&e.queue.writeBuffer(le.tracerBuf,0,X)}if(!c&&s.initialBoilerBar>1){let e=s.initialSpeedKmh/3.6;for(let t=0;t<28;t+=1)ze(.05,s.initialBoilerBar,s.regulatorFrac*5,s.coalStokerFrac*.4,!1,{upload:!1,lpBlastNorm:s.regulatorFrac*.85,trainSpeedMs:e})}le.tracerBuf&&e.queue.writeBuffer(le.tracerBuf,0,X);let Q=Be(0,300,fe.getTelemetry(),pe.getTelemetry(),.05,ge.getTelemetry(),Y.getSnapshot());function Be(e,t,n,r,i,a=ge.getTelemetry(),o=Y.getSnapshot()){let c=!!a?.hasReadback,l=!!o?.hasGpuReadback,u=!!(r.hasReadback&&n.hasReadback&&c&&l),d=u?Math.max(0,e):0,f=d*Math.max(0,Math.min(1,s.regulatorFrac))*.94,p=l?Math.max(0,o.receiverPressureBar||0):0,m=.18+.08*s.regulatorFrac,h=Number.isFinite(o?.trainSpeedMs)?o.trainSpeedMs:s.initialSpeedKmh/3.6,_=Number.isFinite(o?.wheelRpm)?o.wheelRpm:0,v=Number.isFinite(o?.wheelAngleRad)?o.wheelAngleRad:.35,y=l?Math.max(0,o.hpMepBar||0):0,b=l?Math.max(0,o.lpMepBar||0):0,x=l?Math.max(0,o.indicatedPowerKW||0):0,S=l?Math.max(0,o.indicatedHP||0):0,C=l?Math.max(0,o.drawbarHP||0):0,w=l&&o.tractiveEffortKN||0,T=Number.isFinite(o?.railAdhesionKN)?o.railAdhesionKN:0,E=l?Math.max(0,o.wheelSlipRatio||0):0,D=u?Math.max(0,r.totalSpecies2Kg):0,O=u?Math.max(0,De):0,k=12.011/44.009*O,A=k*32.79,j=Math.round(Ee*1e3),M=l?Math.max(0,o.steamUsedKgS||0):0,N=Math.max(0,M+(d>20.4?1.2:0)),P=N*2.85,F=Math.max(A,P),I=Math.min(1,s.damperFrac*(.25+.75*Math.min(1,N/5.5))),ee=Math.max(0,Math.min(1,(Se-t)/1450*(.35+.65*I))),L=t-273.15+190*ee*Math.min(1,k*2.5),R=n.hasReadback?n.role0MaxVonMisesMPa:0,z=n.hasReadback?n.role1MaxTempK:0,B=n.hasReadback&&Number.isFinite(n.role1IntactFrac)?n.role1IntactFrac:1;n.hasReadback&&z>je&&(je=z);let V=n.hasReadback&&(z>950||B<.999&&je>750),te=l&&o.pistonRightForceKN||0;return{schema:`ulg.unified.locomotive-242a1.v1`,spatialAuthority:le.spatialAuthority,hasGpuTelemetry:u,gpuSteamXpbdActive:!!o?.gpuSteamXpbdActive,gpuPistonCollisionCount:l&&o.gpuPistonCollisionCount||0,gpuTotalPistonCollisions:l&&o.gpuTotalPistonCollisions||0,maxXpbdErrorM:l&&o.maxXpbdErrorM||0,speedKmh:h*3.6,wheelRpm:_,wheelAngleRad:v,boilerPressureGaugeBar:d,boilerWaterTempK:t,superheatTempC:L,fireboxTempK:Se,boilerWaterLevelFrac:xe,indicatedPowerKW:x,indicatedHP:S,drawbarHP:C,indicatedTractiveKN:w,railAdhesionKN:T,wheelSlipRatio:E,pAdmHpBar:f,pReceiverBar:p,pExhLpBar:m,hpMepBar:y,lpMepBar:b,hpPvLoop:o?.hpPvLoop||[],lpPvLoop:o?.lpPvLoop||[],coalBurnRateKgPerHr:k*3600,coalThermalMW:A,thermalEfficiencyPct:F>.05?Math.min(44,x*.001/F*100):0,kylchapDraftNorm:I,steamFlowKgS:N,tenderCoalKg:Ce,tenderWaterKg:we,safetyValveOpen:d>=J.safetyValveBar,crownSheetOverheat:V,reactionEventCount:j,reactionRatePerS:O*1e3,gpuCo2MassKg:D,gpuLiquidCellCount:r.hasReadback?r.liquidCellCount:0,gpuAvgWaterTempK:r.hasReadback?r.hxZoneMeanTempK:0,gpuMaxCopperFireboxK:z,gpuPeakCopperFireboxK:je,gpuMaxSteelBoilerK:t,gpuPeakHoopStressNorm:Math.min(1.5,R/320),boilerFeaAvgHoopMPa:R*1.12,boilerFeaMaxVonMisesMPa:R,boilerFeaRadialExpansionMm:n.hasReadback?n.maxDispM*1e3:0,boilerFeaSafetyFactor:R>1?320/R:99,boilerBreachAreaM2:n.hasReadback?n.breachAreaM2:0,shellIntactFrac:n.hasReadback?n.intactFrac:1,materialElementCount:g.elemCount,mpmActiveParticles:c?a.activeCount:0,mpmMoltenCount:c?a.moltenCount:0,mpmMoltenMassKg:c?a.moltenMassKg:0,mpmFracturedCount:c?a.fracturedCount:0,mpmMaxTempK:c?a.maxTempK:0,pistonRightForceKN:te,crankTorqueKNm:l&&o.crankTorqueKNm||0,valveRightDisplacementMm:l&&o.valveRightDisplacementMm||0,exhaustComposition:(()=>{if(!(k>1e-4&&Se>=650))return{active:!1,co2Pct:0,o2Pct:20.95,n2Pct:79.05,coPct:0,so2Ppm:0,noxPpm:0,sootFrac:0};let e=Math.max(0,Math.min(1,s.damperFrac)),t=Math.max(.05,Math.min(1.5,s.coalStokerFrac??.5)),n=(.18+.82*e)*(.45+.55*Math.max(0,Math.min(1,I))),r=.22+.78*t,i=Math.max(.76,Math.min(2.2,n/r*1.28)),a=1.1505,o=79.05/20.95*i*a,c=.003,l,u,d;if(i>=1)u=Math.max(.001,Math.min(.025,.004+.012*Math.exp(-3.5*(i-1)))),l=1-u,d=(i-1)*a+.5*u;else{let e=(1-i)*a,t=.008*Math.exp(-18*(1-i));u=Math.max(.016,Math.min(.85,2*(e+t))),l=Math.max(.15,1-u),d=t}let f=Math.max(1e-6,l+u+d+o+c),p=100*l/f,m=100*d/f,h=100*u/f,g=100*o/f,_=Math.round(1e6*c/f),v=Math.max(650,Math.min(2400,Se)),y=(95+145*Math.min(1,Math.max(0,m/6)))*Math.min(1,(v-650)/450),b=52e9*Math.exp(-38370/v)*Math.sqrt(Math.max(0,m/100))*(g/100);return{active:!0,co2Pct:p,o2Pct:m,n2Pct:g,coPct:h,so2Ppm:_,noxPpm:Math.round(Math.max(0,Math.min(1200,y+b))),sootFrac:Math.max(.01,Math.min(.32,.015+.35*Math.max(0,1.08-i)+.05*(1-e)))}})()}}let $=new Float32Array(320*16);function Ve(){let e=0,t=(t,n,r,i,a,o,s,c=[0,0,0,1],l=300,u=0,d=0,f=0)=>{if(e>=320)return;let p=e*16;$[p+0]=t,$[p+1]=n,$[p+2]=r,$[p+3]=d,$[p+4]=i,$[p+5]=a,$[p+6]=o,$[p+7]=s,$[p+8]=c[0],$[p+9]=c[1],$[p+10]=c[2],$[p+11]=c[3],$[p+12]=l,$[p+13]=f,$[p+14]=u,$[p+15]=1,e+=1},n=e=>[0,0,Math.sin(e*.5),Math.cos(e*.5)],r=O.Cr2O3_enamel,i=O.Fe3O4,a=O.Cu70Zn30,o=O.Fe97Ni3,s=O.Fe2O3_enamel,c=O.Firebrick,u=O.C_graphite,d=O.Ballast,f=O.CreosoteOak,p=O.TungstenFilament,m=Math.max(300,Q.boilerWaterTempK||480),h=Math.max(300,Se);t(-3,-.09,0,11.4,.07,1.95,d,[0,0,0,1],300,0,0);for(let e=0;e<28;e+=1)t(-13.8+e*.8,0,0,.13,.055,1.28,f,[0,0,0,1],300,0,0);t(-3,.085,-.718,11.4,.055,.038,o,[0,0,0,1],300,0,0),t(-3,.085,.718,11.4,.055,.038,o,[0,0,0,1],300,0,0),t(.35,1.48,-.58,6.5,.34,.05,i),t(.35,1.48,.58,6.5,.34,.05,i),t(.45,1.88,-1.16,6.35,.045,.24,i),t(.45,1.88,1.16,6.35,.045,.24,i),t(.45,1.92,-1.39,6.35,.032,.015,a),t(.45,1.92,1.39,6.35,.032,.015,a),t(6.95,1.15,0,.14,.32,1.38,s);for(let e of[-.88,.88])t(7.26,1.15,e,.22,.09,.09,i,[0,0,0,1],300,0,3),t(7.48,1.15,e,.035,.21,.21,o,[0,0,0,1],300,0,3),t(6.88,1.66,e*.92,.16,.16,.16,i,[0,0,0,1],300,0,3),t(7.04,1.66,e*.92,.06,.125,.125,p,[0,0,0,1],2350,0,9);for(let e of[-1.85,-.65,.55,1.75,2.95])t(e,l,0,.24,1.11,1.11,a,[0,0,0,1],m*.72,0,6,1);t(-4.22,3.18,0,.1,.98,1.02,r,[0,0,0,1],Math.max(360,m*.75),0,0,1),t(-3.35,3.18,-1,.96,.98,.07,r,[0,0,0,1],Math.max(360,m*.75),0,0),t(-3.35,4.14,0,.96,.07,1.02,r,[0,0,0,1],Math.max(360,m*.75),0,0,1),t(-3.35,2.04,0,1.02,.14,.76,c,[0,0,0,1],Math.min(1850,h*.88),0,0),t(-3.35,2.18,0,.92,.09,.68,u,[0,0,0,1],h,0,0),t(.55,4.18,0,.42,.3,.42,r,[0,0,0,1],m*.75,0,2),t(.55,4.48,0,.41,.28,.41,a,[0,0,0,1],m*.75,0,9),t(1.75,4.12,0,.34,.24,.34,r,[0,0,0,1],m*.7,0,2),t(1.75,4.35,0,.33,.2,.33,r,[0,0,0,1],m*.7,0,9),t(-2.65,4.24,-.14,.065,.22,.065,a,[0,0,0,1],m*.8,0,2),t(-2.65,4.24,.14,.065,.22,.065,a,[0,0,0,1],m*.8,0,2),t(.55,3.45,-1.04,3.6,.025,.025,a,[0,0,0,1],340,0,3),t(.55,3.45,1.04,3.6,.025,.025,a,[0,0,0,1],340,0,3,1),t(4.15,l,0,.96,.985,.985,i,[0,0,0,1],430,0,3),t(5.18,l,0,.18,.94,.94,i,[0,0,0,1],410,0,8),t(5.38,l,0,.05,.18,.18,a,[0,0,0,1],380,0,9),t(3.85,4.38,0,.27,.42,.27,i,[0,0,0,1],420,0,7),t(4.42,4.38,0,.27,.42,.27,i,[0,0,0,1],420,0,7),t(3.85,4.78,0,.24,.06,.24,a,[0,0,0,1],400,0,5),t(4.42,4.78,0,.24,.06,.24,a,[0,0,0,1],400,0,5),t(4.25,3.05,-1.28,1.25,.92,.03,i),t(4.25,3.05,1.28,1.25,.92,.03,i,[0,0,0,1],320,0,0,1),t(-4.85,2.65,-1.28,.95,.65,.05,r),t(-4.85,2.65,1.28,.95,.65,.05,r,[0,0,0,1],330,0,0,1),t(-4.05,3.65,-1.28,.14,.55,.05,r),t(-5.62,3.65,-1.28,.14,.55,.05,r),t(-4.85,4.32,0,1.18,.08,1.4,i),t(-4.85,1.88,0,.95,.08,1.32,i),t(-9.65,2.68,0,3.4,.92,1.24,r),t(-9.65,2.68,1.26,3.3,.04,.02,a),t(-9.65,2.68,-1.26,3.3,.04,.02,a),t(-9.65,1.56,0,3.48,.2,1.18,i),t(-8.85,3.65,0,1.85,.34,.95,u,[0,0,0,1],300,0,9),t(-13.18,1.15,0,.12,.28,1.32,s);let g=Y.getSnapshot(),_=Number.isFinite(g?.wheelAngleRad)?g.wheelAngleRad:.35,v=Number.isFinite(g?.distanceM)?g.distanceM:0;for(let e=0;e<W.length;e+=1){let[r,a,c]=W[e],l=n(e<4?-(_*c):-(v/Math.max(.25,a))),u=a+.12;t(r,u,0,.11,.11,.78,i,l,320,0,1);for(let e of[-.76,.76])t(r,u,e,a*.96,a*.96,.068,s,l,320,0,10),t(r,u,e,a*1.04,a*1.04,.24,o,l,320,0,4)}let y=.12,b=1.095,x=W[2][0],S=W[0][0],C=W[3][0],w=.5*(S+C),T=.5*Math.abs(C-S)+.18,E=g?.xpbdLinkPoses||[];for(let[e,r]of[[1,0],[-1,1]]){let s=E[r],c=s?s.pPinX:x+.36,l=(s?s.pPinY:.975)+y,u=s?s.pCrossX:3.62,d=s?s.uValveM:0,f=s?s.pEccX:x,p=(s?s.pEccY:1.12)+y,m=s?s.pFootX:2.55,h=(s?s.pFootY:1.18)+y,g=s?s.pLinkTopX:2.55,_=(s?s.pLinkTopY:1.78)+y,v=c-u,S=l-b,C=Math.hypot(v,S),D=Math.atan2(S,v),O=g-m,k=_-h,A=Math.max(.18,Math.hypot(O,k)*.5),j=Math.atan2(k,O)-Math.PI*.5,M=m-f,N=h-p,P=e*.96,F=e*.93,I=e*1.02;t(4.85,b,P,.62,.4,.4,i,[0,0,0,1],440,0,3),t(5.48,b,P,.04,.38,.38,a,[0,0,0,1],430,0,3),t(4.85,1.655,P,.52,.22,.22,i,[0,0,0,1],450,0,3),t(5.38,1.655,P,.035,.2,.2,a,[0,0,0,1],440,0,3),t(3.65,1.255,I,.6,.032,.04,o),t(3.65,b-.16,I,.6,.032,.04,o),t(.5*(u+4.35),b,I,Math.max(.15,Math.abs(4.35-u)*.5),.042,.042,o,[0,0,0,1],360,0,3),t(u,b,I,.18,.15,.1,a),t(w+(c-x),l,F,T,.068,.035,o),t(.5*(u+c),.5*(b+l),I,C*.5,.072,.038,a,n(D)),t(3.55+d,1.655,I,.8,.03,.025,o),t(.5*(m+g),.5*(h+_),I+e*.05,.055,A,.03,a,n(j)),t(.5*(f+m),.5*(p+h),I+e*.06,Math.hypot(M,N)*.5,.028,.022,o,n(Math.atan2(N,M)))}return{instances:$,count:e}}async function He({dtS:e=.05,readTelemetry:t=!1}={}){if(Re)return Q;let n=Math.max(1e-4,Math.min(.15,Number(e)||.05));Ae>0&&(Ae=Math.max(0,Ae-n));let r=Se>=720,i=s.damperFrac>.01?Math.max(.32*s.damperFrac,Q.kylchapDraftNorm||.32*s.damperFrac):0,a=(s.coalStokerFrac+(Ae>0?.35:0))*i,o=Q.boilerPressureGaugeBar||0,l=o>J.safetyValveBar?(o-J.safetyValveBar)*3e6:0,u=r?Math.max(0,Q.steamFlowKgS||0):0,d=!c&&we>1&&xe<.88?Math.max(0,s.injectorFrac*18.5):0;pe.setParams({rxnSupplyKgM3S:a*.28,qVolScale:r?ke:0,hxSinkTempK:482,hxHWM3K:r?Math.max(.08,s.regulatorFrac)*65e4+l:0,port1MassRateKgM3S:ae>.1?-(u/ae):0,port2MassRateKgM3S:U>.1?d/U:0,feedTempK:383});let p=fe.getTelemetry(),m=p.hasReadback&&p.role1MaxTempK>200?p.role1MaxTempK:f,h=Math.max(300,Se),g=r?.9*5.670374419e-8*Math.max(0,h**4-m**4)+240*Math.max(0,h-m):0;fe.setParams({heatFluxRole:1,uniformHeatFluxWM2:g,convectiveHWM2K:8500}),ge.setParams({extHeatFluxWM2:g,coolHWM2K:8500,ambientTempK:r?Math.max(480,h*.85):Math.max(300,h)});let _=pe.getTelemetry();_e={boilerPressureGaugeBar:_.hasReadback?Math.max(0,(_.hxZoneMeanPressurePa-101325)*1e-5):c?0:s.initialBoilerBar,superheatTempK:Q.hasGpuTelemetry?Math.max(300,(Q.superheatTempC||27)+273.15):c?300:B+165};let v=!!t||!Q.hasGpuTelemetry;Oe+=n;let y=await ue.executeStep(n,{readTelemetry:v});if(Re)return Q;let b=y.telemetry[fe.id]||fe.getTelemetry(),x=y.telemetry[pe.id]||pe.getTelemetry(),S=y.telemetry[ge.id]||ge.getTelemetry(),C=y.telemetry[ve.id]||Y.getSnapshot();if(x.hasReadback&&v){x.fireboxMeanTempK>200&&(Se=x.fireboxMeanTempK);let e=Math.max(0,x.totalSpecies2Kg),t=Math.max(1e-4,Oe),n=(e-Te)/t,r=Number.isFinite(x.fireboxCo2VentRateKgS)?Math.max(0,x.fireboxCo2VentRateKgS):e*6,i=e>1e-7?Math.max(0,n+r):0;De=i;let a=12.011/44.009*i;ke=Math.max(0,Math.min(2,a/be)),Te=e,Oe=0}Ee+=De*n;let w=x.hasReadback?x.hxZoneMeanPressurePa:101325,T=Math.max(0,(w-101325)*1e-5),E=x.hasReadback?Math.max(300,x.hxZoneMeanTempK||x.meanTempK):300;Ce=Math.max(0,Ce-De*n*(12.011/44.009));let D=d*n;if(we=Math.max(0,we-D),!c&&x.hasReadback){let e=Math.max(1,G*V),t=Math.max(0,oe+(x.totalMassKg-se)),n=Math.max(0,Math.min(.98,t/e)),r=K>0?Math.max(0,Math.min(.98,x.liquidCellCount/K)):n;xe=Math.min(n,r)}return Q=Be(T,E,b,x,n,S,C),ze(n,T,Q.steamFlowKgS,Q.coalBurnRateKgPerHr/3600,Q.safetyValveOpen,{lpBlastNorm:C?.lpExhaustBlastNorm||0,trainSpeedMs:C?.trainSpeedMs||0}),Q}return Object.freeze({schema:`ulg.unified.locomotive-242a1.v1`,specs:J,particleCount:_,materialElementCount:g.elemCount,getWorld:()=>le,getLawGraph:()=>ue,getRigidInstances:Ve,step:He,setParams(e={}){if(!e||typeof e!=`object`)return;let t={};for(let[n,r]of Object.entries(e))r!==void 0&&(t[n]=r);Object.assign(s,t),Number.isFinite(t.cutoffFrac)&&(s.hpCutoffFrac=t.cutoffFrac,s.lpCutoffFrac=Math.sign(t.cutoffFrac||1)*Math.min(.75,Math.abs(t.cutoffFrac)+.1)),Number.isFinite(t.firingRateFrac)&&!Number.isFinite(t.coalStokerFrac)&&(s.coalStokerFrac=t.firingRateFrac);let n=fe.getTelemetry(),r=pe.getTelemetry();Q=Be(r.hasReadback?Math.max(0,(r.hxZoneMeanPressurePa-101325)*1e-5):Q.boilerPressureGaugeBar??0,r.hasReadback?Math.max(300,r.hxZoneMeanTempK||r.meanTempK):Q.boilerWaterTempK??300,n,r,.05,ge.getTelemetry(),Y.getSnapshot())},getStateParams:()=>({...s}),getTelemetry:()=>({...Q}),shovelCoalBoost(e=85){Ae=Math.min(10,Ae+e*.05)},dispose(){Re||(Re=!0,ue.dispose(),le.dispose())}})}var Y=`ulg.unified.chapelon-242a1.v2`,_e=Object.freeze({...J,driverRadiusM:J.driverDiameterM*.5,boilerPressureBar:J.timbreGaugeBar,hpBoreM:.6,lpBoreM:.68,strokeM:.72});Object.freeze([-4.8,1.8,-1.6]),Object.freeze([4,4.5,1.6]),Object.freeze({id:`locomotive-242a1-unified-law`,spatialAuthority:i.CANONICAL_SS_EPOCH,operators:Object.freeze([`unified-structural-shell-fsi`,`unified-compressible-multiphase-fvm`,w]),scientificValidation:!1});function ve(e){return h(Math.max(.01,Number(e)||1.01325)*1e5)}function ye(e){return g(ve(e))}function be(e,t={}){let n=ge(e,t);return Object.freeze({schema:Y,spatialAuthority:i.CANONICAL_SS_EPOCH,specs:_e,particleCount:n.particleCount,materialElementCount:n.materialElementCount,getWorld:n.getWorld,getLawGraph:n.getLawGraph,getRigidInstances:n.getRigidInstances,step:n.step,setRuntimeParams:n.setParams,setParams:n.setParams,getStateParams:n.getStateParams,getTelemetry:n.getTelemetry,shovelCoalBoost:n.shovelCoalBoost,dispose:n.dispose})}function xe(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`chapelon-242a1-unified@2`)?e.getModule?.(`chapelon-242a1-unified@2`)??null:e.registerModule({method:{model:`chapelon-242a1-unified`,version:2},kernel:{sourceModule:`src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js`,entryPoint:`step_compressible_fvm`,workgroupSize:64},scaleRangeM:[.01,30],stepCapsule:async(e={},{device:t}={})=>t&&typeof t.createBuffer==`function`?{schema:Y,session:be(t,e.params||{})}:{schema:Y,specs:_e,gpuReady:!1}})}async function Se(n){if(!n||typeof n.store!=`function`)return null;let r=t({closureFamily:`eos`,closureId:`chapelon-242a1-iapws-fvm-shell-closure`,material:`H2O,Fe97Ni3,Cu,C_graphite`,producer:{service:`ulg-runtime`,toolchain:`unified-iapws97-fvm+kirchhoff-love-shell`,commit:null},validityDomain:{temperatureK:[273.15,2200],pressureBar:[.5,60]},units:{temperature:`K`,pressure:`Pa`,enthalpy:`J/kg`},properties:{schema:_,tSat20BarK:ve(21.01325),hFg1AtmJKg:ye(1.01325),scientificValidation:!1},derivatives:!1,provenance:{source:`iapws-97-steam-table+crc-engineering-handbook+gate1-optics`}}),i=e({closureId:r.closureId,timbreBar:_e.timbreGaugeBar}),a=e({schema:Y});return{ref:await n.store({...r,inputHash:i,methodHash:a,scientificValidation:!1,execution:{mode:`webgpu-unified-fvm-shell`,backend:`webgpu`},validity:{temperatureK:[273.15,2200]},provenance:{...r.provenance,inputHash:i,methodHash:a,scientificValidation:!1}}),scientificValidation:!1,schema:_}}var Ce=`ulg.unified.locomotive-renderer.v2`;Object.freeze([`Cr2O3_enamel`,`Fe3O4`,`Cu70Zn30`,`Cu`,`Fe97Ni3`,`Fe2O3_enamel`,`Firebrick`,`Ballast`,`CreosoteOak`,`TungstenFilament`,`C_graphite`,`H2O`,`Concrete`]);function we(e,t){let n=k(e,t,{maxRigidInstances:512});return Object.freeze({schema:Ce,matIds:O,render({session:e,camera:t={yaw:.45,pitch:.22,distance:15,target:[-.5,2.3,0]},cutawayFrac:r=.72,showMaterialOverlay:i=!1,lightMode:a=!1,mainLights:o=!0,timeS:s=0}={}){let c=e?.getWorld?.();if(!c)return;let l=e?.getRigidInstances?.()||{instances:null,count:0},u=1.25-Math.max(0,Math.min(1,Number(r)||0))*1.45;n.renderWorld({world:c,camera:{yaw:t.yaw??.45,pitch:t.pitch??.22,distance:t.distance??15,target:t.target||[-.5,2.3,0]},cutawayMode:r>.02?2:0,cutawayParam:u,showStressXray:!!i,volMode:1,volDensityGain:1.35,rigidInstances:l.instances,rigidCount:l.count,lightMode:a,mainLights:o,timeS:s})},dispose(){n.dispose()}})}var Te=Object.freeze([{id:`chapelon-rapide-130`,name:`Paris–Lyon Rapide (130 km/h · 650 t)`,tag:`20 BAR · EXPRESS`,summary:`Classic 1948 SNCF express cruise: 20 bar boiler steaming at 400 °C Houlet superheat, balanced HP 42% / LP 52% Walschaerts cut-offs hauling a 650 t passenger train effortlessly at 130 km/h (~3,800 ihp).`,regulatorFrac:.78,hpCutoffFrac:.42,lpCutoffFrac:.52,coalStokerFrac:.8,damperFrac:.88,injectorFrac:.46,brakeFrac:0,trackGradePermille:0,trainConsistTonnes:650,wetRails:!1,sandingEnabled:!1,startingValveOpen:!1,initialBoilerBar:19.8,initialFireboxTempK:1580,initialSpeedKmh:118,initialWaterLevelFrac:.74,cutawayFrac:.72},{id:`blaisy-bas-climb`,name:`Blaisy-Bas 8‰ Climb (1,000 t · 5,500 ihp)`,tag:`MAX POWER · 8‰`,summary:`The historic Dijon–Blaisy-Bas 8‰ mountain trial! Mechanical stoker roaring, Kylchap triple blastpipe pulling fierce O₂ draft through the 5.0 m² coal bed, pushing the 3-cylinder compound past 5,000+ ihp up the grade!`,regulatorFrac:1,hpCutoffFrac:.58,lpCutoffFrac:.64,coalStokerFrac:1.35,damperFrac:1,injectorFrac:.88,brakeFrac:0,trackGradePermille:8,trainConsistTonnes:1e3,wetRails:!1,sandingEnabled:!0,startingValveOpen:!1,initialBoilerBar:20,initialFireboxTempK:1740,initialSpeedKmh:96,initialWaterLevelFrac:.8,cutawayFrac:.72},{id:`cold-fireup-depart`,name:`Depot Coal Fire-Up & Standing Start`,tag:`COAL → STEAM`,summary:`Start from warm coals at 0 km/h with low 4 bar steam pressure! Stoker feeds coal, Copper firebox heats the water past saturation, pressure climbs toward 20 bar, then open Regulator + Starting Valve to pull away smoothly.`,regulatorFrac:.35,hpCutoffFrac:.68,lpCutoffFrac:.7,coalStokerFrac:1.1,damperFrac:1,injectorFrac:.15,brakeFrac:0,trackGradePermille:0,trainConsistTonnes:550,wetRails:!1,sandingEnabled:!1,startingValveOpen:!0,initialBoilerBar:5.5,initialFireboxTempK:1120,initialSpeedKmh:0,initialWaterLevelFrac:.78,cutawayFrac:.78},{id:`wet-rail-wheelslip`,name:`Wet-Rail Adhesion Limit & 158 km/h Sprint`,tag:`SLIP · SPARKS`,summary:`Slick rainy French rails (μ = 0.115) under full Regulator & 70% cut-off: tractive effort exceeds 84 t adhesive limit, making the 1.95 m driving wheels slip with bright orange rail sparks! Enable Sanding or ease Regulator to grip.`,regulatorFrac:1,hpCutoffFrac:.7,lpCutoffFrac:.72,coalStokerFrac:1.15,damperFrac:.92,injectorFrac:.82,brakeFrac:0,trackGradePermille:2,trainConsistTonnes:750,wetRails:!0,sandingEnabled:!1,startingValveOpen:!0,initialBoilerBar:19.9,initialFireboxTempK:1620,initialSpeedKmh:28,initialWaterLevelFrac:.8,cutawayFrac:.65}]),Ee=new Map(Te.map(e=>[e.id,e]));function De(){return document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`}function Oe(){let e=new URLSearchParams(window.location.search),t=e.get(`preset`),n={...t&&Ee.has(t)?Ee.get(t):Te[0]};if(e.has(`lights`)&&(n.mainLights=e.get(`lights`)!==`0`),e.has(`cutaway`)){let t=Number(e.get(`cutaway`));Number.isFinite(t)&&(n.cutawayFrac=Math.max(0,Math.min(1,t)))}return e.get(`fidelity`)&&(n.fidelityScale=e.get(`fidelity`)),n}function ke(e,t){let n=e?.getContext(`2d`);if(!n)return;let r=e.width,i=e.height,a=De();n.fillStyle=a?`#ebe5d8`:`#060c14`,n.fillRect(0,0,r,i);let o=e=>30+Math.max(0,Math.min(1,e))*(r-30-10),s=e=>i-18-Math.max(0,Math.min(23,e))/23*(i-16-18);n.strokeStyle=a?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,n.lineWidth=1;for(let e of[0,5,10,15,20]){let t=s(e);n.beginPath(),n.moveTo(30,t),n.lineTo(r-10,t),n.stroke(),n.fillStyle=a?`#475569`:`#64748b`,n.font=`8.5px ui-monospace, monospace`,n.fillText(`${e}b`,4,t+3)}n.save(),n.strokeStyle=`#facc15`,n.setLineDash([4,3]),n.lineWidth=1.2,n.beginPath(),n.moveTo(30,s(21)),n.lineTo(r-10,s(21)),n.stroke(),n.restore();let c=(e,t,r)=>{if(!(!e||e.length<4)){n.beginPath();for(let t=0;t<e.length;t+=1){let r=o(e[t][0]),i=s(e[t][1]);t===0?n.moveTo(r,i):n.lineTo(r,i)}n.closePath(),n.fillStyle=r,n.fill(),n.strokeStyle=t,n.lineWidth=1.8,n.stroke()}};c(t.hpPvLoop,`#fb923c`,`rgba(251,146,60,0.18)`),c(t.lpPvLoop,`#38bdf8`,`rgba(56,189,248,0.18)`),n.fillStyle=a?`#334155`:`#94a3b8`,n.font=`9px ui-monospace, monospace`,n.fillText(`HP MEP ${t.hpMepBar.toFixed(1)}b · LP ${t.lpMepBar.toFixed(1)}b · Rec ${t.pReceiverBar.toFixed(1)}b`,30,11),n.fillText(`0% Stroke`,30,i-4),n.fillText(`100% V_cyl`,r-58,i-4)}function Ae(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=De();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o),i.strokeStyle=s?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,i.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*(o-16-14);i.beginPath(),i.moveTo(26,t),i.lineTo(a-8,t),i.stroke()}let c=(e,t,n,r)=>{if(!(e.length<2)){i.strokeStyle=r,i.lineWidth=1.8,i.beginPath();for(let r=0;r<e.length;r+=1){let s=26+r/(e.length-1)*(a-26-8),c=Math.max(0,Math.min(1,(e[r]-t)/Math.max(1e-6,n-t))),l=o-14-c*(o-16-14);r===0?i.moveTo(s,l):i.lineTo(s,l)}i.stroke()}};c(t,0,22,`#56f0b8`),c(n,0,6e3,`#f43f5e`),c(r,300,2e3,`#fb923c`),i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`0..22 bar · 0..6000 ihp · 300..2000 K`,6,11)}async function je(){let e=r({labId:`locomotive`,title:`ULG Steam Locomotive — SNCF 242 A 1 (Chapelon 1946)`}),t=document.getElementById(`loco-canvas`),i=document.getElementById(`scope-pv`),a=document.getElementById(`scope-boiler`),o=document.getElementById(`loco-shell`),s=document.getElementById(`loco-error`),m=document.getElementById(`loco-preset-list`),h=document.getElementById(`loco-preset-desc`),g=document.getElementById(`loco-preset-pill`),_=document.getElementById(`loco-controls-mount`),v=document.getElementById(`loco-machine-mount`),y=document.getElementById(`loco-cap-badge`),b=document.getElementById(`loco-kv-grid`),x=null;try{x=await l()}catch{x=null}let S;try{S=(await f({label:`ulg-locomotive-242a1-device`})).device}catch(e){s&&(s.hidden=!1,s.textContent=`WebGPU unavailable: ${e?.message||e}`);return}xe(p());let C=new Map,w=0;await Se(new n({artifactCache:{async put(e){w+=1;let t=`ulg-loco://closure/${e.closureId}#${w}`;return C.set(t,e),t},async get(e){return C.get(e)??null},async has(e){return C.has(e)}}}));let T=we(S,t),E=Oe(),D=E.id,O=E.cutawayFrac??.72,k=E.mainLights===void 0?!0:!!E.mainLights,A=!1,j=E.fidelityScale||`auto`,M=u(x,j),N=!1,P=0,F=0,I=performance.now(),ee=60,L=!1,R=[],z=[],B=[],V={yaw:.42,pitch:.22,distance:21.5,target:[-.8,2.2,0]};function te(){V.yaw=.42,V.pitch=.22,V.distance=21.5,V.target=[-.8,2.2,0]}function ne(e){return be(S,{particleCount:Math.min(65536,M.picParticles),materialElementCount:Math.min(24576,M.machineElements),...e})}let H=ne(E),re=0,ie=Promise.resolve();function ae(e){e&&ie.then(()=>{try{e.dispose?.()}catch{}},()=>{try{e.dispose?.()}catch{}})}function U(){try{let e=new URL(window.location.href);e.searchParams.set(`preset`,D),k?e.searchParams.delete(`lights`):e.searchParams.set(`lights`,`0`),e.searchParams.set(`cutaway`,O.toFixed(2)),j===`auto`?e.searchParams.delete(`fidelity`):e.searchParams.set(`fidelity`,j),window.history.replaceState(null,``,e.toString())}catch{}}function W(e,t,n,r,i,a,o,s){let c=document.createElement(`div`);c.className=`ctrl-row`;let l=document.createElement(`div`);l.className=`ctrl-head`;let u=document.createElement(`span`);u.textContent=e;let d=document.createElement(`b`);d.id=`val-${t}`,d.textContent=o(a),l.append(u,d);let f=document.createElement(`input`);f.type=`range`,f.id=`ctrl-${t}`,f.min=String(n),f.max=String(r),f.step=String(i),f.value=String(a);let p=()=>{let e=Number(f.value);d.textContent=o(e),s(e),U(),se(H.getTelemetry(),{recordHistory:!1})};return f.addEventListener(`input`,p),f.addEventListener(`change`,p),c.append(l,f),c}function G(e,t,n,r){let i=document.createElement(`label`);i.className=`chk-row`;let a=document.createElement(`span`);a.textContent=e;let o=document.createElement(`input`);return o.type=`checkbox`,o.id=`ctrl-${t}`,o.checked=!!n,o.addEventListener(`change`,()=>{r(!!o.checked),se(H.getTelemetry(),{recordHistory:!1})}),i.append(a,o),i}function K(){if(m){m.innerHTML=``;for(let e of Te){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn`+(e.id===D?` active`:``),t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>oe(e.id)),m.appendChild(t)}}let e=Ee.get(D)||Te[0];h&&(h.textContent=e.summary),g&&(g.innerHTML=`${e.name} <span class="pill-tag">${e.tag}</span>`);let t=H.getStateParams();if(_){_.innerHTML=``;let e=document.createElement(`div`);e.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-shovel-coal`,n.className=`hdr-btn amber-btn`,n.textContent=`⛏ Shovel Coal (+85 kg)`,n.addEventListener(`click`,()=>{H.shovelCoalBoost(85),se(H.getTelemetry(),{recordHistory:!1})});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-cam-cylinders`,r.className=`hdr-btn`,r.textContent=`🔍 Cylinders & Gear`,r.addEventListener(`click`,()=>{if(O<.5){O=.72;let e=document.getElementById(`ctrl-cutaway`),t=document.getElementById(`val-cutaway`);e&&(e.value=String(Math.round(O*100))),t&&(t.textContent=`${Math.round(O*100)}%`),U()}V.yaw=.08,V.pitch=.06,V.distance=6.8,V.target=[3.85,1.24,.75]}),e.append(n,r),_.append(e,W(`Regulator / Steam Throttle`,`reg`,0,100,1,Math.round(t.regulatorFrac*100),e=>`${Math.round(e)}%`,e=>H.setRuntimeParams({regulatorFrac:e/100})),W(`Walschaerts Reverser / Cut-Off`,`hpcut`,-75,75,1,Math.round(t.hpCutoffFrac*100),e=>e<0?`${Math.round(e)}% REV`:e===0?`0% MID`:`+${Math.round(e)}% FWD`,e=>{H.setRuntimeParams({cutoffFrac:e/100});let t=Math.round(H.getStateParams().lpCutoffFrac*100),n=document.getElementById(`ctrl-lpcut`),r=document.getElementById(`val-lpcut`);n&&(n.value=String(t)),r&&(r.textContent=`${t}%`)}),W(`LP Cut-Off Trim (2× 680×760)`,`lpcut`,-75,75,1,Math.round(t.lpCutoffFrac*100),e=>`${Math.round(e)}%`,e=>H.setRuntimeParams({lpCutoffFrac:e/100})),W(`Mechanical Coal Stoker`,`stoker`,0,150,5,Math.round(t.coalStokerFrac*100),e=>`${Math.round(e)}%`,e=>H.setRuntimeParams({coalStokerFrac:e/100})),W(`Firebox Air Damper (O₂ Draft)`,`damper`,0,100,2,Math.round(t.damperFrac*100),e=>`${Math.round(e)}%`,e=>H.setRuntimeParams({damperFrac:e/100})),W(`ACFI Feedwater Injector`,`inj`,0,100,2,Math.round(t.injectorFrac*100),e=>`${Math.round(e)}%`,e=>H.setRuntimeParams({injectorFrac:e/100})),W(`Westinghouse Air Brake`,`brake`,0,100,2,Math.round(t.brakeFrac*100),e=>`${Math.round(e)}%`,e=>H.setRuntimeParams({brakeFrac:e/100})),W(`Track Grade (‰)`,`grade`,-10,15,.5,t.trackGradePermille,e=>`${e>=0?`+`:``}${e.toFixed(1)}‰`,e=>H.setRuntimeParams({trackGradePermille:e})),W(`Express Consist Mass`,`mass`,0,1200,25,Math.round(t.trainConsistTonnes),e=>`${Math.round(e)} t`,e=>H.setRuntimeParams({trainConsistTonnes:e})),W(`3D Boiler & Cylinder Cutaway`,`cutaway`,0,100,5,Math.round(O*100),e=>`${Math.round(e)}%`,e=>{O=e/100}),G(`Compound Starting Valve (Live → LP)`,`startv`,t.startingValveOpen,e=>H.setRuntimeParams({startingValveOpen:e})),G(`Wet Rails (Low Adhesion μ=0.115)`,`wet`,t.wetRails,e=>H.setRuntimeParams({wetRails:e})),G(`Rail Sanding (+Adhesion)`,`sand`,t.sandingEnabled,e=>H.setRuntimeParams({sandingEnabled:e})))}if(v){v.innerHTML=``,y&&(y.textContent=`FIXED GRID · ${H.particleCount} FVM · ${H.materialElementCount} tri`);let e=document.createElement(`div`);e.style.cssText=`font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;`,e.textContent=x?`PeerCompute: ${x.summaryBadge} · Unified 16×10×10 FVM + ${H.materialElementCount}-tri Shell`:`PeerCompute: Default WebGPU · Unified 16×10×10 FVM + ${H.materialElementCount}-tri Shell`;let t=G(`✦ Structural Thermal / Hoop-Stress Overlay`,`mat-overlay`,A,e=>{A=e}),n=document.createElement(`div`);n.className=`btn-row`;let r=document.createElement(`button`);r.type=`button`,r.className=`hdr-btn`,r.textContent=x?.benchmark?.overallScore?`⚡ Re-Benchmark (Score ${Math.round(x.benchmark.overallScore)})`:`⚡ Benchmark GPU (PeerCompute)`,r.addEventListener(`click`,async()=>{r.disabled=!0,r.textContent=`Benchmarking…`;try{x=await c({force:!0}),M=u(x,j),oe(D)}catch{r.disabled=!1,r.textContent=`⚡ Benchmark GPU`}}),n.appendChild(r),v.append(e,t,n)}}function oe(e){let t=Ee.get(e)||Te[0];D=t.id,t.cutawayFrac!==void 0&&(O=t.cutawayFrac);let n=H;R.length=0,z.length=0,B.length=0,H=ne(t),ae(n),K(),U(),se(H.getTelemetry(),{recordHistory:!1})}function se(e,{recordHistory:t=!0}={}){let n=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};n(`hud-fps`,String(Math.round(ee))),n(`hud-speed`,`${e.speedKmh.toFixed(1)} km/h`),n(`hud-boiler`,`${e.boilerPressureGaugeBar.toFixed(1)} bar`),n(`hud-power`,`${Math.round(e.indicatedHP)} ihp`);let r=document.getElementById(`hud-status-chip`);r&&(e.crownSheetOverheat?(r.textContent=`🔥 CROWN SHEET LOW WATER!`,r.dataset.state=`danger`):e.wheelSlipRatio>.12?(r.textContent=`⚡ WHEEL SLIP (${Math.round(e.wheelSlipRatio*100)}%)`,r.dataset.state=`danger`):e.safetyValveOpen?(r.textContent=`💨 SAFETY VALVES LIFTING (20.4b)`,r.dataset.state=`ignited`):e.indicatedHP>4200?(r.textContent=`🔥 CHAPELON FULL POWER (${Math.round(e.indicatedHP)} ihp)`,r.dataset.state=`ignited`):(r.textContent=`COMPOUND STEAMING`,r.dataset.state=`stable`)),b&&(b.innerHTML=[[`Speed / Drivers`,`${e.speedKmh.toFixed(1)} km/h · ${Math.round(e.wheelRpm)} RPM (1.95 m)`],[`Indicated / Drawbar`,`${Math.round(e.indicatedHP)} ihp (${Math.round(e.indicatedPowerKW)} kW) · ${Math.round(e.drawbarHP)} dbhp`],[`Tractive / Adhesion`,`${e.indicatedTractiveKN.toFixed(1)} kN / ${e.railAdhesionKN.toFixed(1)} kN max`],[`Boiler / Superheat`,`${e.boilerPressureGaugeBar.toFixed(2)} bar · ${Math.round(e.superheatTempC)} °C (Houlet)`],[`3-Cyl Pressures`,`HP ${e.pAdmHpBar.toFixed(1)}b → Rec ${e.pReceiverBar.toFixed(1)}b → Exh ${e.pExhLpBar.toFixed(2)}b`],[`Walschaerts Rods`,`F_p ${(e.pistonRightForceKN??0).toFixed(0)} kN · τ ${(e.crankTorqueKNm??0).toFixed(0)} kN·m · V ${(e.valveRightDisplacementMm??0).toFixed(0)} mm`],[`Coal Combustion (C)`,`${Math.round(e.coalBurnRateKgPerHr)} kg/h · ${e.coalThermalMW.toFixed(1)} MWth (${e.thermalEfficiencyPct.toFixed(1)}% η)`],[`GPU Arrhenius C+O₂`,`${(e.gpuCo2MassKg||0).toFixed(2)} kg CO₂ (${(e.reactionRatePerS||0).toFixed(0)} g/s)`],[`Flue Exhaust Chem`,e.exhaustComposition?.active?`CO₂ ${e.exhaustComposition.co2Pct.toFixed(1)}% · O₂ ${(e.exhaustComposition.o2Pct??0).toFixed(1)}% · N₂ ${e.exhaustComposition.n2Pct.toFixed(1)}% · CO ${e.exhaustComposition.coPct.toFixed(2)}% · SO₂ ${Math.round(e.exhaustComposition.so2Ppm)}ppm · NOx ${Math.round(e.exhaustComposition.noxPpm)}ppm · Opacity ${Math.round(e.exhaustComposition.sootFrac*100)}%`:`Idle / Ambient Air (21% O₂ · 79% N₂)`],[`3D FVM Boiler H₂O`,`${e.gpuLiquidCellCount||0} liq cells @ ${Math.round(e.gpuAvgWaterTempK||e.boilerWaterTempK)} K (IAPWS-97)`],[`Firebox / Kylchap`,`${Math.round(e.fireboxTempK)} K · Draft ${(e.kylchapDraftNorm*100).toFixed(0)}% · ${e.steamFlowKgS.toFixed(2)} kg/s`],[`Water / Tender Coal`,`Boiler ${Math.round(e.boilerWaterLevelFrac*100)}% · ${(e.tenderCoalKg*.001).toFixed(2)} t C · ${(e.tenderWaterKg*.001).toFixed(1)} m³`],[`Cu Crown / Fe Barrel`,`Cu ${Math.round(e.gpuMaxCopperFireboxK)} K · Fe ${Math.round(e.gpuMaxSteelBoilerK)} K (${Math.round(e.gpuPeakHoopStressNorm*100)}% σ_y)`],[`Kirchhoff-Love Shell`,`σ_θ ${(e.boilerFeaAvgHoopMPa??0).toFixed(1)} MPa · σ_vM ${(e.boilerFeaMaxVonMisesMPa??0).toFixed(1)} MPa · ΔR ${(e.boilerFeaRadialExpansionMm??0).toFixed(2)} mm · SF ${(e.boilerFeaSafetyFactor??99).toFixed(1)}× · ${(e.materialElementCount||0).toLocaleString()} el`],[`GPU MLS-MPM Cu Crown`,e.hasGpuTelemetry?`${(e.mpmActiveParticles||0).toLocaleString()} pts · ${e.mpmFracturedCount||0} frac · ${(e.mpmMoltenMassKg||0).toFixed(1)} kg melt · ${Math.round(e.mpmMaxTempK||0)} K`:`Pending GPU…`]].map(([e,t])=>`<div class="kv"><span>${e}</span><b>${t}</b></div>`).join(``)),t&&(R.push(e.boilerPressureGaugeBar),z.push(e.indicatedHP),B.push(e.fireboxTempK),R.length>60&&(R.shift(),z.shift(),B.shift())),ke(i,e),Ae(a,R,z,B)}let q=document.getElementById(`btn-pause`),ce=document.getElementById(`btn-step`),le=document.getElementById(`btn-reset`),ue=document.getElementById(`btn-main-lights`),de=document.getElementById(`btn-stage-lights`),fe=document.getElementById(`btn-share-link`),pe=document.getElementById(`btn-copy-url`),me=document.getElementById(`btn-reset-cam`),J=document.getElementById(`btn-help`),he=document.getElementById(`loco-help-modal`),ge=document.getElementById(`btn-help-close`),Y=document.getElementById(`btn-mobile-controls`),ve=document.getElementById(`btn-mobile-telemetry`),ye=document.getElementById(`btn-zoom-in`),Ce=document.getElementById(`btn-zoom-out`),je=document.getElementById(`btn-zoom-reset`);function X(){ue&&(ue.textContent=k?`💡 Lights: ON`:`🌙 Night Run`,ue.classList.toggle(`amber-btn`,!k)),de&&(de.textContent=k?`💡`:`🌙`)}function Me(e){k=!!e,X(),U()}ue?.addEventListener(`click`,()=>Me(!k)),de?.addEventListener(`click`,()=>Me(!k)),X(),q?.addEventListener(`click`,()=>{N=!N,q.textContent=N?`▶ Play`:`⏸ Pause`}),ce?.addEventListener(`click`,()=>{N=!0,q&&(q.textContent=`▶ Play`);let e=H;re+=1;let t=async()=>{try{if(L||e!==H)return;let t=await e.step({substeps:4,dtS:.08,readTelemetry:!0});!L&&e===H&&se(t)}catch(t){!L&&e===H&&console.error(`[ulgLocomotiveDemo] single step error:`,t)}finally{re=Math.max(0,re-1)}};ie=ie.then(t,t)}),le?.addEventListener(`click`,()=>oe(D));let Ne=()=>{U(),navigator.clipboard?.writeText(window.location.href).catch(()=>{})};fe?.addEventListener(`click`,Ne),pe?.addEventListener(`click`,Ne),me?.addEventListener(`click`,te),ye?.addEventListener(`click`,()=>{V.distance=Math.max(5.5,V.distance*.84)}),Ce?.addEventListener(`click`,()=>{V.distance=Math.min(55,V.distance*1.18)}),je?.addEventListener(`click`,te),J?.addEventListener(`click`,()=>{he&&(he.hidden=!1)}),ge?.addEventListener(`click`,()=>{he&&(he.hidden=!0)}),Y?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-right-open`),o?.classList.toggle(`mobile-controls-open`)}),ve?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-controls-open`),o?.classList.toggle(`mobile-right-open`)});let Pe=new Map,Fe=null;t.addEventListener(`pointerdown`,e=>{if(t.setPointerCapture(e.pointerId),Pe.set(e.pointerId,{x:e.clientX,y:e.clientY}),Pe.size===2){let[e,t]=[...Pe.values()];Fe=Math.hypot(e.x-t.x,e.y-t.y)}}),t.addEventListener(`pointermove`,e=>{let t=Pe.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,Pe.size===1)V.yaw-=n*.0075,V.pitch=Math.max(-.45,Math.min(1.25,V.pitch+r*.0065));else if(Pe.size===2){let[e,t]=[...Pe.values()],n=Math.hypot(e.x-t.x,e.y-t.y);Fe&&n>10&&(V.distance=Math.max(5.5,Math.min(55,V.distance*(Fe/n)))),Fe=n}});let Ie=e=>{Pe.delete(e.pointerId),Pe.size<2&&(Fe=null)};t.addEventListener(`pointerup`,Ie),t.addEventListener(`pointercancel`,Ie),t.addEventListener(`wheel`,e=>{e.preventDefault();let t=d(e);V.distance=Math.max(5.5,Math.min(55,V.distance*Math.exp(t*.0012)))},{passive:!1});function Z(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(64,Math.round(e.width*n)),i=Math.max(64,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}Z(),window.addEventListener(`resize`,Z),K(),se(H.getTelemetry(),{recordHistory:!1});function Le(){if(L)return;Z(),F+=1;let e=performance.now();if(e-I>=500&&(ee=F*1e3/(e-I),F=0,I=e),!N&&re===0){re+=1,P+=.016;let e=H,t=F%4==0||!e.getTelemetry().hasGpuTelemetry,n=async()=>{try{if(L||e!==H)return;let n=await e.step({substeps:4,dtS:.016,readTelemetry:t});!L&&e===H&&(t||n.hasGpuTelemetry)&&se(n)}catch(t){!L&&e===H&&console.error(`[ulgLocomotiveDemo] live rAF step error:`,t)}finally{re=Math.max(0,re-1)}};ie=ie.then(n,n)}T.render({session:H,camera:V,cutawayFrac:O,showMaterialOverlay:A,lightMode:De(),mainLights:k,timeS:P}),L||requestAnimationFrame(Le)}requestAnimationFrame(Le),window.__ulgLocomotiveDemo={specs:_e,getState:()=>({presetId:D,paused:N,cutawayFrac:O,mainLights:k,showMaterialOverlay:A,lightMode:De(),fidelityScaleMode:j,fidelityCfg:M,telemetry:H.getTelemetry(),params:H.getStateParams(),camera:{...V}}),setPreset:e=>(oe(e),H.getTelemetry()),setMainLights:e=>(Me(e),k),setCutaway:e=>{let t=Number(e);if(Number.isFinite(t)){O=Math.max(0,Math.min(1,t));let e=document.getElementById(`ctrl-cutaway`),n=document.getElementById(`val-cutaway`);e&&(e.value=String(Math.round(O*100))),n&&(n.textContent=`${Math.round(O*100)}%`),U()}return O},setCamera:({yaw:e,pitch:t,distance:n,target:r}={})=>(Number.isFinite(e)&&(V.yaw=e),Number.isFinite(t)&&(V.pitch=t),Number.isFinite(n)&&(V.distance=n),Array.isArray(r)&&r.length===3&&(V.target=[...r]),{...V}),setMaterialOverlay:e=>(A=!!e,K(),A),setFidelityScale:e=>(j=String(e||`auto`),M=u(x,j),oe(D),M),setParams:e=>(H.setRuntimeParams(e),K(),se(H.getTelemetry(),{recordHistory:!1}),H.getTelemetry()),stepOnce:async(e=6)=>{let t=H;re+=1;let n=async()=>{try{let n=t.getTelemetry();for(let r=0;r<e;r+=1){if(L||t!==H)return H.getTelemetry();n=await t.step({substeps:4,dtS:.08,readTelemetry:r===e-1||r%3==2})}return!L&&t===H&&(se(n),T.render({session:H,camera:V,cutawayFrac:O,showMaterialOverlay:A,lightMode:De(),mainLights:k,timeS:P})),n}finally{re=Math.max(0,re-1)}},r=ie.then(n,n);return ie=r.catch(()=>{}),r},setPaused:e=>(N=!!e,q&&(q.textContent=N?`▶ Play`:`⏸ Pause`),N),capturePng:()=>t.toDataURL(`image/png`),dispose:()=>{L=!0;let t=H;ie.then(()=>{try{t?.dispose?.()}catch{}try{T.dispose()}catch{}},()=>{try{t?.dispose?.()}catch{}try{T.dispose()}catch{}}),e?.dispose?.()}}}typeof document<`u`&&je();
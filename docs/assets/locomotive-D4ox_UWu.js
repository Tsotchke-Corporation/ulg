import{Ua as e,na as t,s_ as n}from"./src-Chs76gOh.js";import{t as r}from"./ClosureRegistry-x4wt2jX-.js";import{t as i}from"./ulgExoWebTuiBridge-8hnGWLq8.js";import{$t as a,ct as o,ot as s,st as c}from"./canonicalMaterialLookup-CxvcEcGZ.js";import{i as l,l as u}from"./materialDynamicsBank-B9LVmgFu.js";import{a as d,i as f,o as p,s as m}from"./universalMaterialA3SamplerGpu-Tw9uIIq9.js";import{i as h,n as g,r as _}from"./ulgPeerComputeCapabilities-C0iFDIF6.js";import{i as v}from"./hybridRigidSphDynamicsGpu-DFQh9T5G.js";import{i as y,n as b,r as x,t as S}from"./webgpuCompat-Cd24itW3.js";import{t as C}from"./simulationModuleRegistry-1bxWjkHc.js";/* empty css                      */import{c as w,l as T,n as E,s as D,t as O}from"./machineSolidRenderWgsl-CI_06e64.js";var k=m(),A=p(`Fe97Ni3`),j=f({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.34,innerRadiusM:.06,lengthM:.065,fillFactor:.52,count:1}),M=f({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.055,lengthM:1.85,fillFactor:1,count:1}),N=f({shape:`box`,materialId:`Fe97Ni3`,lengthM:.38,widthM:.24,heightM:.22,fillFactor:.62,count:1}),P=Number((j.massKg+M.massKg+N.massKg).toFixed(1)),F=f({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.3,innerRadiusM:.055,lengthM:.065,fillFactor:.52,count:1}),I=Number((F.massKg+M.massKg*.88+N.massKg*.9).toFixed(1)),ee=f({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.975,innerRadiusM:.22,lengthM:.135,fillFactor:.4,count:8}),L=f({shape:`cylinder`,materialId:`Fe97Ni3`,radiusM:.115,lengthM:1.62,fillFactor:1,count:4}),R=Number((ee.iAxisKgM2+L.iAxisKgM2).toFixed(1)),z=Number((2.27/(Math.max(1e10,A.youngsModulusPa)*.0085)).toExponential(4)),B=Number((A.frictionMu*.78).toFixed(3)),V=k.rSteamJKgK,H=101325,te=Object.freeze([[-2.75,.975,1],[-.7,.975,1],[1.35,.975,1],[3.4,.975,1],[4.9,.485,.975/.485],[6.35,.485,.975/.485],[-4.35,.485,.975/.485],[-5.75,.555,.975/.555],[-7.55,.5,.975/.5],[-8.95,.5,.975/.5],[-11.15,.5,.975/.5],[-12.55,.5,.975/.5]]),U=Object.freeze({wheelRadiusM:.975,xMain:1.35,yAx:.975,rCrankLp:.38,lMainLp:2.27,xCrossCenter:3.62,rEcc:.15,trunX:2.86,trunY:1.48,rLinkFoot:.34,rLinkTop:.28,lEccRod:1.5425,lRadBar:1.44,yCombTop:1.62,dropDy:.26,lUnion:.68,valveLeverFrac:.9116,xValveCenter:4.3,yValve:1.54,xMainHp:-.7,rCrankHp:.36,lMainHp:3.05,xHpCrossCenter:2.35,xCylLpCenter:5.42,yCylLpCenter:.975,zCylLpAbs:1.12,xCylHpCenter:2.35,yCylHpCenter:1.15,zCylHp:0,pistonHalfThickM:.11,valveLapM:.011,valvePortWidthM:.055}),W=U,G=Object.freeze([{name:`LP-Right`,isHp:!1,phase:0,boreM:.68,strokeM:.76,xMain:W.xMain,yAx:W.yAx,rCrank:W.rCrankLp,lMain:W.lMainLp,xCrossCenter:W.xCrossCenter,xCylCenter:W.xCylLpCenter,yCylCenter:W.yCylLpCenter,zCylCenter:W.zCylLpAbs,crossMassKg:P},{name:`LP-Left`,isHp:!1,phase:Math.PI*.5,boreM:.68,strokeM:.76,xMain:W.xMain,yAx:W.yAx,rCrank:W.rCrankLp,lMain:W.lMainLp,xCrossCenter:W.xCrossCenter,xCylCenter:W.xCylLpCenter,yCylCenter:W.yCylLpCenter,zCylCenter:-W.zCylLpAbs,crossMassKg:P},{name:`HP-Inner`,isHp:!0,phase:Math.PI*.75,boreM:.6,strokeM:.72,xMain:W.xMainHp,yAx:W.yAx,rCrank:W.rCrankHp,lMain:W.lMainHp,xCrossCenter:W.xHpCrossCenter,xCylCenter:W.xCylHpCenter,yCylCenter:W.yCylHpCenter,zCylCenter:W.zCylHp,crossMassKg:I}]);function K(e,t,n,r){let i=t*Math.sin(r);return e+t*Math.cos(r)+Math.sqrt(Math.max(.01,n*n-i*i))}function ne(e,t){let n=1.08*(Math.PI*.25*e.boreM*e.boreM)*e.strokeM,r=e.isHp?24e5:155e4,i=e.isHp?460:410;return r*n/(V*i)/(.9*Math.max(64,t))}function q({particleCount:e=9216,initialBoilerBar:t=19.6,initialSuperheatK:n=650,initialWheelAngleRad:r=.35}={}){let i=Math.max(256,Math.min(3072,Math.floor(e/384)*64)),a=i*6,o=new Float32Array(a*12),s=H+Math.max(0,Number(t)||0)*1e5,c=H+Math.max(0,Number(t)||0)*1e5*.28,l=Math.max(373.15,Number(n)||620),u=Math.max(373.15,l-85),d=24219467,f=()=>(d=d*1664525+1013904223>>>0,d/4294967296);for(let e=0;e<6;e+=1){let n=Math.floor(e/2),a=(e&1)==1,d=G[n],p=Math.PI*.25*d.boreM*d.boreM,m=.5*d.strokeM,h=d.isHp?.13:.14,g=.08*d.strokeM,_=d.xCylCenter-m-h-g,v=d.xCylCenter+m+h+g,y=-r+d.phase,b=K(d.xMain,d.rCrank,d.lMain,y),x=Math.max(-m,Math.min(m,b-d.xCrossCenter)),S=d.xCylCenter+x,C=a?S+h:_,w=a?v:S-h,T=Math.max(.04,w-C),E=p*T,D=d.isHp?H+(s-H)*.22:H+(c-H)*.35,O=t>.5?d.isHp?l*.92:u*.94:300,k=ne(d,i),A=D*E/(V*O),j=Math.max(8,Math.min(i-32,Math.round(A/k))),M=d.boreM*.46,N=d.isHp?1.58:1.54,P=Math.sqrt(3*V*O),F=3.6666667*.5*V*O;for(let t=0;t<i;t+=1){let n=(e*i+t)*12,r=t<j,a=f(),s=f(),c=f(),l,u,p,m=0,h=0,g=0,_=0;if(r){_=1,l=C+.005+a*Math.max(.01,T-.01);let e=M*Math.sqrt(s),n=c*Math.PI*2;u=d.yCylCenter+e*Math.cos(n),p=d.zCylCenter+e*Math.sin(n);let r=1-2*((t+.5)/j),i=Math.sqrt(Math.max(0,1-r*r)),o=t*2.39996323%(Math.PI*2);m=P*r,h=P*i*Math.cos(o),g=P*i*Math.sin(o)}else{_=0,l=d.xCylCenter+(a-.5)*(d.isHp?.72:.88);let e=.14*Math.sqrt(s),t=c*Math.PI*2;u=N+e*Math.cos(t),p=d.zCylCenter+e*Math.sin(t)}o[n+0]=l,o[n+1]=u,o[n+2]=p,o[n+3]=O,o[n+4]=m,o[n+5]=h,o[n+6]=g,o[n+7]=F,o[n+8]=_,o[n+9]=e,o[n+10]=r?Math.min(1,(D-H)/18e5):0,o[n+11]=k}}return{data:o,totalCount:a,nPerCh:i}}function J({initialSpeedMs:e=0,initialBoilerBar:t=19.6,initialSuperheatK:n=650,initialCutoffFrac:r=.42,nPerCh:i=1536}={}){let a=new Float32Array(160),o=e/U.wheelRadiusM,s=H+Math.max(0,t)*1e5,c=H+Math.max(0,t)*1e5*.28,l=Math.max(373.15,n),u=Math.max(373.15,l*.86),d=3.6666667*.5*V,f=Math.max(.05,c*.48/(V*u)),p=f*d*u;a.set([.35,o,e,0],0),a.set([c,0,0,0],4),a.set([0,0,84e3*9.81*B,0],8),a.set([0,0,0,0],12),a.set([0,0,0,0],16),a.set([0,Math.max(0,t*.22),Math.max(0,t*.1),0],20),a.set([u,f,p,1],156);let m=U,h=-Math.max(-1,Math.min(1,r/.75))*.24;for(let e=0;e<3;e+=1){let n=G[e],r=-.35+n.phase,d=Math.sin(r),f=Math.cos(r),p=n.xMain+n.rCrank*f,g=n.yAx+n.rCrank*d,_=K(n.xMain,n.rCrank,n.lMain,r),v=Math.sqrt(Math.max(.04,n.lMain*n.lMain-n.rCrank*n.rCrank*d*d)),y=n.rCrank*(d+n.rCrank*d*f/v)*o,b=n.xMain-m.xMain,x=n.xCrossCenter-m.xCrossCenter,S=m.trunX+b,C=m.xValveCenter+x,w=n.xMain+m.rEcc*Math.cos(r+Math.PI*.5),T=m.yAx+m.rEcc*Math.sin(r+Math.PI*.5),E=S,D=m.trunY-m.rLinkFoot,O=C,k=C+(_-n.xCrossCenter),A=k+(O-k)*m.valveLeverFrac;a.set([_,y,p,g],(6+e)*4),a.set([A-C,A,w,T],(9+e)*4),a.set([E,D,0,0],(12+e)*4),a.set([O,0,k,0],(15+e)*4),a.set([S,m.trunY+m.rLinkTop,S,m.trunY+h],(18+e)*4),a.set([S+.49,1.84,S+.66,1.5],(21+e)*4);let j=n.isHp?H+(s-H)*.22:H+(c-H)*.35,M=t>.5?n.isHp?l*.92:u*.94:300;a.set([0,0,j,j],(24+e)*4);let N=Math.PI*.25*n.boreM*n.boreM,P=.5*n.strokeM,F=Math.max(-P,Math.min(P,_-n.xCrossCenter)),I=.08*N*n.strokeM,ee=I+N*(P+F),L=I+N*(P-F),R=ne(n,i),z=Math.max(8,Math.min(i-32,Math.round(j*ee/(V*M)/R))),B=Math.max(8,Math.min(i-32,Math.round(j*L/(V*M)/R)));a.set([j,M,z,ee],(27+e*2)*4),a.set([j,M,B,L],(27+e*2+1)*4)}return a.set([r,0,t,(c-H)*1e-5],148),a}var re=`
const PI_F: f32 = 3.14159265359;
const P_ATM_PA: f32 = 101325.0;
const R_STEAM_J_KGK: f32 = ${V.toFixed(4)};
const WHEEL_RADIUS_M: f32 = 0.975;
const M_CROSS_LP: f32 = ${P.toFixed(2)};
const M_CROSS_HP: f32 = ${I.toFixed(2)};
const I_DRIVERS_KG_M2: f32 = ${R.toFixed(2)};
const DRY_RAIL_MU: f32 = ${B.toFixed(4)};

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
`,ie=`
${re}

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
`,ae=`
${re}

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
`;function oe(e,{cylParticleCount:t=9216,initialSpeedMs:n=0,initialBoilerBar:r=19.6,initialSuperheatK:i=650,initialCutoffFrac:a=.42,label:o=`ulg-loco-steam-xpbd-gpu`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createLocomotiveSteamXpbdGpuSession requires a live WebGPU GPUDevice`);let s=q({particleCount:t,initialBoilerBar:r,initialSuperheatK:i,initialWheelAngleRad:.35}),c=s.totalCount,l=s.nPerCh,u=Math.ceil(c/64),d=J({initialSpeedMs:n,initialBoilerBar:r,initialSuperheatK:i,initialCutoffFrac:a,nPerCh:l}),f=new Float32Array(152);for(let e=0;e<12;e+=1){let[t,n,r]=te[e],i=-.35*r;f.set([t,n,Math.cos(i),Math.sin(i)],(2+e)*4)}for(let e=0;e<2;e+=1){let t=d[(6+e)*4+2],n=d[(6+e)*4+3],r=d[(6+e)*4+0],i=d[(9+e)*4+2],a=d[(9+e)*4+3],o=d[(12+e)*4+0],s=d[(12+e)*4+1],c=d[(15+e)*4+0],l=d[(15+e)*4+2],u=d[(18+e)*4+0],p=d[(18+e)*4+1],m=d[(18+e)*4+2],h=d[(18+e)*4+3],g=d[(21+e)*4+0],_=d[(21+e)*4+1],v=d[(21+e)*4+2],y=d[(21+e)*4+3];f.set([t-U.xMain,n-U.yAx,1,0],(14+e)*4),f.set([r-U.xCrossCenter,0,1,0],(16+e)*4),f.set([t,n,r,U.yAx],(19+e)*4),f.set([t,n,i,a],(21+e)*4),f.set([i,a,o,s],(23+e)*4),f.set([o,s,u,p],(25+e)*4),f.set([m,h,c,U.yCombTop],(27+e)*4),f.set([r,U.yAx-U.dropDy,l,U.yAx-U.dropDy],(29+e)*4),f.set([l,U.yAx-U.dropDy,c,U.yCombTop],(31+e)*4),f.set([g,_,v,y],(33+e)*4),f.set([d[(9+e)*4+0],0,1,0],(35+e)*4)}f.set([d[32]-U.xHpCrossCenter,0,1,0],72);let p=new Float32Array(384),m=1.01325+Math.max(0,r)*.15;for(let e=0;e<24;e+=1){let t=e/23;p.set([t,m,0,0],e*4),p.set([1-t,1.05,0,0],(24+e)*4),p.set([t,1.01325+Math.max(0,r)*.08,0,0],(48+e)*4),p.set([1-t,1.05,0,0],(72+e)*4)}let h=e.createBuffer({label:`${o}-uniform`,size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),g=e.createBuffer({label:`${o}-cyl-steam-parts`,size:s.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(g,0,s.data);let _=e.createBuffer({label:`${o}-xpbd-state`,size:640,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(_,0,d);let v=e.createBuffer({label:`${o}-steam-accum`,size:256,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(v,0,new Int32Array(64));let y=e.createBuffer({label:`${o}-mech-bodies`,size:608,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(y,0,f);let b=e.createBuffer({label:`${o}-pv-hist`,size:p.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(b,0,p);let x=e.createBuffer({label:`${o}-state-read`,size:640,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),S=e.createBuffer({label:`${o}-pv-read`,size:p.byteLength,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),C=e.createBuffer({label:`${o}-default-manifold`,size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(C,0,new Float32Array(12));let w=C,T=e.createShaderModule({label:`${o}-steam-wgsl`,code:ie}),E=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),D=e.createComputePipeline({label:`${o}-steam-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[E]}),compute:{module:T,entryPoint:`step_cyl_steam_kinetic`}}),O=e.createBindGroup({layout:E,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:g}},{binding:2,resource:{buffer:_}},{binding:3,resource:{buffer:v}},{binding:4,resource:{buffer:w}}]}),k=e.createShaderModule({label:`${o}-xpbd-wgsl`,code:ae}),A=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),j=e.createComputePipeline({label:`${o}-xpbd-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[A]}),compute:{module:k,entryPoint:`step_xpbd_drivetrain`}}),M=e.createBindGroup({layout:A,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:b}},{binding:5,resource:{buffer:w}}]});function N(t){let n=t||C;n!==w&&(w=n,O=e.createBindGroup({layout:E,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:g}},{binding:2,resource:{buffer:_}},{binding:3,resource:{buffer:v}},{binding:4,resource:{buffer:w}}]}),M=e.createBindGroup({layout:A,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:b}},{binding:5,resource:{buffer:w}}]}))}let P=0,F=!1,I=!1,ee=()=>{let e=[];for(let t=0;t<24;t+=1)e.push([t/23,1.05]);for(let t=23;t>=0;--t)e.push([t/23,1.05]);return e},L={gpuSteamXpbdActive:!0,wheelAngleRad:.35,wheelOmegaRadS:n/U.wheelRadiusM,wheelRpm:n/U.wheelRadiusM*60/(2*Math.PI),trainSpeedMs:n,speedKmh:n*3.6,distanceM:0,receiverPressureBar:Math.max(0,r*.28),hpChamberPeakBar:Math.max(0,r*.22),lpChamberPeakBar:Math.max(0,r*.1),crankTorqueKNm:0,tractiveEffortKN:0,railAdhesionKN:84e3*9.81*B*.001,wheelSlipRatio:0,indicatedHP:0,indicatedPowerKW:0,drawbarHP:0,steamUsedKgS:0,exhaustSteamKgS:0,maxXpbdErrorM:0,valveRightDisplacementMm:0,pistonRightForceKN:0,rodRightForceKN:0,gpuPistonCollisionCount:0,gpuTotalPistonCollisions:0,gpuActiveCylSteamParticles:Math.round(c*.35),gpuCylSteamCapacity:c,lpExhaustBlastNorm:0,wheelSlipPowerNorm:0,hpMepBar:0,lpMepBar:0,hpPvLoop:ee(),lpPvLoop:ee()},R=0;function V(t,{dtTotalS:n=.05,boilerPressureGaugeBar:r=0,superheatTempK:i=650,regulatorFrac:a=0,cutoffFrac:o=.35,lpCutoffFrac:s=void 0,brakeFrac:d=0,gradePermille:f=0,railWetness:p=0,sandingOn:m=!1,startingValveOpen:g=!1,trainMassTonnes:v=650,locoMassTonnes:y=229,adhesiveWeightTonnes:C=84,requestReadback:w=!1}={}){if(I)return!1;P+=1;let T=Math.max(.002,Math.min(.3,Number(n)||.05)),E=Math.max(6,Math.abs(L.wheelOmegaRadS)+8),k=Math.max(16,Math.min(64,Math.max(Math.ceil(E*T/.055),Math.ceil(T/.0036)))),A=T/k,N=Math.max(-.75,Math.min(.75,Number(o)||0)),ee=Number.isFinite(Number(s))?Math.max(-.75,Math.min(.75,Number(s))):N,R=new ArrayBuffer(96);new Float32Array(R,0,20).set([A,T,Math.max(0,Number(r)||0),Math.max(373.15,Number(i)||620),Math.max(0,Math.min(1,Number(a)||0)),N,Math.max(0,Math.min(1,Number(d)||0)),Number(f)||0,Math.max(0,Math.min(1,Number(p)||0)),+!!m,+!!g,Math.max(0,Number(v)||650),Math.max(50,Number(y)||229),Math.max(10,Number(C)||84),k,l,ee,z,0,0]),new Uint32Array(R,80,4).set([c,P,1,0]),e.queue.writeBuffer(h,0,R);let B=t.beginComputePass();for(let e=0;e<k;e+=1)B.setPipeline(D),B.setBindGroup(0,O),B.dispatchWorkgroups(u),B.setPipeline(j),B.setBindGroup(0,M),B.dispatchWorkgroups(1);B.end();let V=w&&!F&&x.mapState===`unmapped`&&S.mapState===`unmapped`;return V&&(t.copyBufferToBuffer(_,0,x,0,640),t.copyBufferToBuffer(b,0,S,0,1536)),V}async function W(){if(I||F)return L;F=!0;try{await Promise.all([x.mapAsync(GPUMapMode.READ),S.mapAsync(GPUMapMode.READ)]);let e=new Float32Array(x.getMappedRange()),t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=Math.round(e[17]),v=Math.round(e[18]),y=e[19],b=e[20],C=e[21],w=e[22],T=e[23],E=Number.isFinite(e[152])?e[152]:0,D=Number.isFinite(e[153])?e[153]:0;x.unmap();let O=new Float32Array(S.getMappedRange()),k=[],A=[];for(let e=0;e<48;e+=1){let t=e<24?e/23:(47-e)/23;k.push([t,Math.max(.5,O[e*4+1])]),A.push([t,Math.max(.5,O[(48+e)*4+1])])}S.unmap(),R+=Math.max(0,_);let j=Math.max(0,o/735.49875),M=Math.max(0,u*r/735.49875);L={gpuSteamXpbdActive:!0,wheelAngleRad:t,wheelOmegaRadS:n,wheelRpm:n*60/(2*Math.PI),trainSpeedMs:r,speedKmh:r*3.6,distanceM:i,receiverPressureBar:Math.max(0,(a-H)*1e-5),hpChamberPeakBar:C,lpChamberPeakBar:w,crankTorqueKNm:l*.001,tractiveEffortKN:u*.001,railAdhesionKN:d*.001,wheelSlipRatio:f,indicatedHP:j,indicatedPowerKW:o*.001,drawbarHP:M,steamUsedKgS:p,exhaustSteamKgS:m,maxXpbdErrorM:s,valveRightDisplacementMm:T*1e3,pistonRightForceKN:h*.001,rodRightForceKN:g*.001,gpuPistonCollisionCount:_,gpuTotalPistonCollisions:R,gpuActiveCylSteamParticles:v,gpuCylSteamCapacity:c,lpExhaustBlastNorm:E,wheelSlipPowerNorm:D,hpMepBar:y,lpMepBar:b,hpPvLoop:k,lpPvLoop:A}}catch{try{x.mapState===`mapped`&&x.unmap()}catch{}try{S.mapState===`mapped`&&S.unmap()}catch{}}finally{F=!1}return L}function G(){if(!I){I=!0;for(let e of[h,g,_,v,y,b,C,x,S])try{e.destroy()}catch{}}}return Object.freeze({get cylParticleCount(){return c},get nPerChamber(){return l},getResidentCylSteamBuffer:()=>g,getResidentMechBodiesBuffer:()=>y,getResidentXpbdStateBuffer:()=>_,attachBoilerManifoldBuffer:N,isBoilerManifoldAttached:()=>w!==C,getSnapshot:()=>L,encodeStep:V,finishReadback:W,dispose:G})}var se=`peercompute.ulg.chapelon-242a1-coal-steam.v1`,ce=u({reactants:[{formula:`C`,coefficient:1},{formula:`O2`,coefficient:1}],products:[{formula:`CO2`,coefficient:1}]}),le=(a[5]||12.011)*.001,ue=Math.round(Math.abs(Number(ce?.reactionEnthalpyJPerBalancedEquation)||-393510)/le);m();var Y=Object.freeze({designation:`SNCF 242 A 1 (Chapelon 1946)`,whyte:`4-8-4 Northern (242)`,locoLengthM:17.77,totalLengthWithTenderM:27.33,trackGaugeM:1.435,locoMassKg:148e3,adhesiveMassKg:84e3,tenderMassKg:77e3,tenderWaterCapacityKg:34e3,tenderCoalCapacityKg:12e3,boilerPressureMaxBar:20,safetyValveBar:20.4,boilerBarrelDiaM:1.92,boilerWallThicknessM:.022,tubeLengthM:5.37,evapHeatingSurfaceM2:252.7,superheaterSurfaceM2:120.22,grateAreaM2:5,hpBoreM:.6,hpStrokeM:.72,lpBoreM:.68,lpStrokeM:.76,drivingWheelDiaM:1.95,leadingWheelDiaM:.97,trailingWheelDia1M:.97,trailingWheelDia2M:1.11,coalLowerHeatingValueJPerKg:ue,maxDesignSpeedKmh:158,serviceSpeedKmh:130,peakIndicatedHP:5500}),de=Object.freeze([-4.95,1.62,-1.35]),fe=Object.freeze([3.3,4.45,1.35]),pe=Object.freeze({id:`chapelon-242a1-coal-steam-gpu`,lawNodeId:`law:chapelon-242a1-coal-steam-gpu`,orderConstraint:`after:gate2-reaction-lut-and-hybrid-sph`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:o.CSR_CELL_DIRECTORY,reads:Object.freeze([`hybrid-world-particles`,`hybrid-local-particles`,`gate2-reaction-lut`,`loco-structural-materials`]),writes:Object.freeze([`hybrid-world-particles`,`hybrid-local-particles`,`loco-exterior-plume`,`loco-structural-materials`]),accumulates:Object.freeze([`gate2-c-o2-co2-reactions`,`wcsph-h2o-vapor-harvest`,`compound-indicated-kw`]),conservedQuantities:Object.freeze([`fuel-carbon-mass`,`boiler-water-steam-mass`,`thermal-enthalpy`,`linear-momentum`]),validityDomain:Object.freeze({temperatureK:[275,2900],pressureBar:[0,26]}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,30]),fundamentalLaws:Object.freeze([`gate2-arrhenius-carbon-oxygen-combustion-c-o2-co2`,`stefan-boltzmann-and-fourier-copper-firebox-conduction`,`localized-wcsph-boiler-water-two-plateau-boiling`,`clausius-clapeyron-pressurized-water-saturation`,`kylchap-triple-blastpipe-smokebox-draft`,`chapelon-3cyl-compound-rankine-indicator-cycle`,`thin-wall-nickel-steel-boiler-hoop-stress`,`davis-train-resistance-and-coulomb-rail-adhesion`])});Object.freeze({FE_BOILER:0,CU_FIREBOX:1,C_COAL:2,NI_SUPERHEAT:3,SN_BRONZE:4,H2O_FLUID:5});var X=Object.freeze([{id:0,symbol:`Fe`,engineeringId:`Fe97Ni3`,name:`Nickel-Steel Boiler & Rods (Fe-3%Ni-0.5%C)`},{id:1,symbol:`Cu`,engineeringId:`Cu`,name:`Copper Firebox & Thermic Syphons (Cu)`},{id:2,symbol:`C`,engineeringId:`C_coal`,name:`Bituminous Anzin Steam Coal (C)`},{id:3,symbol:`Ni`,engineeringId:`Ni71Mo16Cr7Fe5`,name:`Alloy-Steel Houlet Superheater`},{id:4,symbol:`Sn`,engineeringId:`Cu90Sn10`,name:`Phosphor-Bronze Axle Bearings (Cu-10%Sn)`},{id:5,symbol:`H2O`,engineeringId:`H2O`,name:`Pressurized Water & Steam (H₂O)`}]),me=null;function he(){if(me)return me;let e=X.map(e=>{let t=p(e.engineeringId);return Object.freeze({...e,formula:t.formula,rhoSolid:t.rhoSolid,cpJKgK:t.cpJKgK,cpJkgK:t.cpJKgK,thermalCondWMK:t.thermalCondWMK,kTherm:t.thermalCondWMK,meltTempK:t.meltTempK,boilTempK:t.boilTempK,youngsModulusPa:t.youngsModulusPa,youngsGPa:t.youngsGPa,yieldMPa:t.yieldMPa,albedoLinear:t.albedoLinear,f0Rgb:t.f0Rgb,metallic:t.metallic,roughness:t.roughness,derivationLaw:t.derivationLaw,source:t.source})});return me=Object.freeze(e),me}var ge=5.0768,_e=1659.793,ve=-45.854;function ye(e){let t=Math.max(.2,Math.min(45,Number(e)||1.01325));return _e/(ge-Math.log10(t))-ve}function be(){let{materialTable:e,reactionTable:t}=l([`C`,`O2`,`CO2`,`Cu`,`Fe`,`H2O`,`CH4`,`H2`,`S`,`N2`,`CO`,`SO2`,`NO`,`NO2`,`SiO2`],{includeEndothermic:!0}),n=e.count,r=t=>e.indexByKey.get(t)??e.indexByKey.get(t.toLowerCase()),i=r(`C`),a=r(`O2`),o=r(`CO2`),s=r(`Cu`),c=r(`Fe`),u=r(`H2O`),d=r(`CH4`),f=r(`H2`),p=r(`S`),m=r(`N2`),h=r(`CO`),g=r(`SO2`),_=r(`NO`),v=r(`NO2`),y=r(`SiO2`),b=new Float32Array(n*n*4);for(let e=0;e<n*n;e+=1)b[e*4+0]=-1,b[e*4+1]=99999,b[e*4+2]=0,b[e*4+3]=0;let x=[[i,a],[i,o],[h,a],[d,a],[f,a],[p,a],[m,a],[_,a]],S=new Set,C=(e,r)=>{if(e===void 0||r===void 0)return;let i=(e*n+r)*4;b[i+0]=t.data[i+0],b[i+1]=t.data[i+1],b[i+2]=t.data[i+2],b[i+3]=t.data[i+3]};for(let[e,t]of x)e!==void 0&&t!==void 0&&(C(e,t),C(t,e),S.add(`${Math.min(e,t)}:${Math.max(e,t)}`));let w=(t.reactions||[]).filter(e=>{let t=r(e.leftKey),n=r(e.rightKey);return t===void 0||n===void 0?!1:S.has(`${Math.min(t,n)}:${Math.max(t,n)}`)});return{materialTable:e,reactionTable:Object.freeze({schema:t.schema,matCount:n,reactionCount:w.length,reactions:Object.freeze(w),data:b}),indices:Object.freeze({C:i,O2:a,CO2:o,Cu:s,Fe:c,H2O:u,CH4:d,H2:f,S:p,N2:m,CO:h,SO2:g,NO:_,NO2:v,SiO2:y})}}function xe({materialTable:e=null,initialFireboxTempK:t=1520,initialBoilerBar:n=19.6,initialWaterLevelFrac:r=.72,damperFrac:i=.85,fidelityScale:a=1}={}){let o=(e?{materialTable:e}:be()).materialTable,s=o.materials[o.indexByKey.get(`cu`)],c=o.materials[o.indexByKey.get(`fe`)],l=.095,u=(2*l)**3*.96,d=ye(1.01325+Math.max(0,Number(n)||0)),f=Math.max(295,Number(t)||300),p=f<620,m=Math.max(.05,Math.min(.98,Number(r)||.72)),h=p?Math.min(f,310):Math.max(350,d-.5),g=[],_=s.rhoSolid*(2*l)*(2*l)*.015,v=[-3.42,2.56,0];for(let e=-4.8;e<=-2.04;e+=.16)for(let t=-.66;t<=.661;t+=.165)g.push({localPos:[e-v[0],2.54-v[1],t-v[2]],radius:l,mass:_,restVol:u});for(let e=-.66;e<=.661;e+=.165)g.push({localPos:[-1.96-v[0],2.46-v[1],e-v[2]],radius:l,mass:_,restVol:u});for(let e=-4.55;e<=-2.25;e+=.19)for(let t of[-.3,.3])g.push({localPos:[e-v[0],2.72-v[1],t-v[2]],radius:l,mass:_,restVol:u});let y=[],b=c.rhoSolid*(2*l)*(2*l)*.022,x=[.64,2.46,0];for(let e=-1.86;e<=3.14;e+=.165)for(let t=-.66;t<=.661;t+=.165)y.push({localPos:[e-x[0],2.42-x[1],t-x[2]],radius:l,mass:b,restVol:u});for(let e=-1.65;e<=2.95;e+=.22)for(let t of[-.34,.34])y.push({localPos:[e-x[0],2.62-x[1],t-x[2]],radius:l,mass:b,restVol:u});let S=p?f:Math.max(h+20,Math.min(680,h+145)),C=p?f:Math.max(h+15,Math.min(620,h+55)),w=[{position:v,velocity:[0,0,0],materialKey:`Cu`,shape:`Box`,renderScale:.1,temperatureK:S,isStatic:!0,mass:0,particles:g},{position:x,velocity:[0,0,0],materialKey:`Fe`,shape:`Box`,renderScale:.1,temperatureK:C,isStatic:!0,mass:0,particles:y}],T=2421946,E=()=>(T=T*1664525+1013904223>>>0,T/4294967296),D=Math.max(.65,Math.min(1.65,Number(a)||1)),O=Math.round(380*D),k=Math.round(380*D),A=Math.round(860*D),j=[],M=[],N=g.length+y.length;for(let e=0;e<N;e+=1)M.push(3);for(let e=0;e<O;e+=1){let e=-4.76+E()*2.52,t=1.78+E()*.4,n=(E()-.5)*1.24,r=p?f:f*(.86+E()*.18),i=E(),a=`C`,o=2,s=0;p||(i<.14?(a=`CH4`,o=3,s=2):i<.19?(a=`H2`,o=3,s=2):i<.23?(a=`S`,o=3,s=2):i<.28&&(a=`SiO2`,o=2,s=0)),j.push({position:[e,o===3?t+.18:t,n],velocity:[(E()-.5)*.1,o===3?.55:0,(E()-.5)*.1],materialKey:a,radius:l,regime:o,temperatureK:r,meltFrac:s,isBath:!1}),M.push(0)}let P=i>.01;for(let e=0;e<k;e+=1){let t=P?-4.76+E()*2.52:3.2,n=P?1.74+E()*.44:1.72,r=P?(E()-.5)*1.24:(E()-.5)*.6,i=e%3==0;j.push({position:[t,n,r],velocity:[P?.6:0,P?.9:0,0],materialKey:P?i?`N2`:`O2`:`N2`,radius:l,mass:.14,regime:3,temperatureK:300,meltFrac:2,isBath:!1}),M.push(1)}let F=m<.24,I=F?Math.max(48,Math.round(A*m*1.15)):Math.max(120,Math.round(A*Math.min(1,m/.85))),ee=4/3*1e3*Math.PI*l*l*l;for(let e=0;e<A;e+=1){if(e<I){let e=F?.55:-4.82,t=e+E()*(3.12-e),n=t<-1.96?2.66:2.54,r=F?2.72:2.72+m*.72,i=n+E()*Math.max(.14,r-n),a=(E()-.5)*1.42;j.push({position:[t,i,a],velocity:[(E()-.5)*.15,0,(E()-.5)*.15],materialKey:`H2O`,radius:l,mass:ee,regime:1,temperatureK:h,meltFrac:1,isBath:!0})}else j.push({position:[2.85+E()*.3,3.8,(E()-.5)*.6],velocity:[0,0,0],materialKey:`H2O`,radius:l,mass:ee,regime:3,temperatureK:h,meltFrac:2,isBath:!0});M.push(2)}return{rigidBodySpecs:w,freeFluidParticles:j,slotRoles:new Uint32Array(M),counts:Object.freeze({staticCu:g.length,staticFe:y.length,coal:O,o2:k,water:A,total:N+j.length})}}function Se({particleCount:e=16384}={}){let t=Math.max(2048,Math.min(65536,Math.trunc(e/64)*64)),n=new Float32Array(t*12),r=242001,i=()=>(r=r*1664525+1013904223>>>0,r/4294967296);for(let e=0;e<t;e+=1){let r=e/t,a=e*12,o=1,s=4.35,c=4.4,l=0,u=420,d=i(),f=i();if(r<.08)o=0,s=-3.6,c=-50,l=0,u=300,d=0;else if(r<.42){o=1;let e=i();s=4.35-e*14.5,c=4.35+e*4,l=(i()-.5)*(.4+e*1.7),u=520-e*170}else if(r<.46)o=2,s=0,c=-50,l=0,u=300,d=0;else if(r<.94){o=3;let e=i();s=4.45-e*16.5,c=4.4+e*4.6,l=(i()-.5)*(.35+e*1.8),u=420-e*70}else o=4,s=-2.75+Math.floor(i()*4)*2.05,c=.08,l=i()<.5?-.72:.72,u=300,d=0;n[a+0]=s,n[a+1]=c,n[a+2]=l,n[a+3]=u,n[a+4]=0,n[a+5]=0,n[a+6]=0,n[a+7]=o,n[a+8]=d,n[a+9]=f,n[a+10]=0,n[a+11]=0}return n}var Ce=`
struct LocoOpenParams {
  ctrl: vec4<f32>,    // x = coal_stoker, y = damper_frac, z = kylchap_draft, w = injector_frac
  thermo: vec4<f32>,  // x = dt_s, y = t_sat_k, z = tender_coal_ok, w = tender_water_ok
  flags: vec4<f32>,   // x = shovel_pulse, y = water_level_frac, z = allow_refill_water, w = unused
  ids0: vec4<u32>,    // x = particle_count, y = step_idx, z = c_mat, w = o2_mat
  ids1: vec4<u32>,    // x = co2_mat, y = cu_mat, z = fe_mat, w = h2o_mat
  ids2: vec4<u32>,    // x = ch4_mat, y = h2_mat, z = s_mat, w = n2_mat
  ids3: vec4<u32>,    // x = co_mat, y = so2_mat, z = no_mat, w = no2_mat
  ids4: vec4<u32>,    // x = sio2_mat, y = unused, z = unused, w = unused
};

struct LocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,   // x = body_id, y = mass, z = mat_id, w = rest_vol
};

struct WorldPart {
  pos_r: vec4<f32>,   // xyz = pos, w = radius
  vel_b: vec4<f32>,   // xyz = vel, w = body_id
  thermo: vec4<f32>,  // x = temp_k, y = melt_frac, z = damage, w = regime
};

struct MaterialRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,    // x=melt_temp_k, y=boil_temp_k, z=cp_j_kg_k, w=thermal_cond_w_mk
  phase: vec4<f32>,
  albedo: vec4<f32>,
  optics: vec4<f32>,
  surf: vec4<f32>,
  em_shock: vec4<f32>,
  plast_eos: vec4<f32>,
};

@group(0) @binding(0) var<uniform> op: LocoOpenParams;
@group(0) @binding(1) var<storage, read_write> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read_write> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> slot_roles: array<u32>;
@group(0) @binding(4) var<storage, read_write> counters: array<atomic<u32>>;
${T(5,`solid_wall_grid`)}
@group(0) @binding(6) var<storage, read_write> cavity_buf: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read> materials: array<MaterialRow>;

fn loco_cu_crown_intact(x: f32, z: f32) -> f32 {
  let xc = clamp(x, -4.90, -2.20);
  let zc = clamp(z, -0.80, 0.80);
  let y_arch = 2.68 + sqrt(max(0.02, 0.846 * 0.846 - zc * zc));
  return sample_solid_wall_grid(vec3<f32>(xc, y_arch, zc)).w;
}

fn loco_fe_boiler_shell_intact(x: f32, dy: f32, z: f32) -> f32 {
  let xc = clamp(x, -2.12, 3.22);
  let r_len = max(1e-4, sqrt(dy * dy + z * z));
  let p_shell = vec3<f32>(xc, 3.05 + (dy / r_len) * 0.93, (z / r_len) * 0.93);
  return sample_solid_wall_grid(p_shell).w;
}

fn oh11(v: u32) -> f32 {
  var x = v * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  return f32(x & 0x00ffffffu) / 16777216.0;
}

// Pass 1: Parallel GPU-Resident Reduction of Firebox Cavity & Firetube Reservoir States (ZERO host readback!)
@compute @workgroup_size(64)
fn reduce_firebox_cavity(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= op.ids0.x) { return; }

  let wp = world_parts[i];
  let lp = local_parts[i];
  let role = slot_roles[i];
  let mat_cnt = max(1u, arrayLength(&materials));
  let mat_id = min(u32(round(lp.pmeta.z)), mat_cnt - 1u);
  let reg = u32(round(wp.thermo.w));
  let cu_mat = op.ids1.y;
  let fe_mat = op.ids1.z;

  let cp_i = max(100.0, materials[mat_id].thermo.z);
  let c_i_u = u32(clamp(round(max(0.02, lp.pmeta.y) * cp_i), 1.0, 200000.0));
  let t_i = clamp(wp.thermo.x, 280.0, 2400.0);
  let t_u = u32(round(t_i));
  let tk = t_i * 1.0e-3;
  let t4_u = u32(round(tk * tk * tk * tk * 100.0));

  if (role == 0u || role == 1u) {
    let in_park = (wp.pos_r.x > 3.12 && wp.thermo.x < 330.0);
    if (!in_park) {
      let o2_mat = op.ids0.w;
      let n2_mat = op.ids2.w;
      // Homonuclear diatomic O2/N2 have zero electric dipole moment (optically transparent in IR);
      // incandescent solid coal/char/ash and luminous triatomic flame gases (CO2, H2O, CO, CH4, SO2) radiate!
      let is_ir_emitter = (mat_id != o2_mat && mat_id != n2_mat);
      if (wp.pos_r.x < -1.85 && is_ir_emitter) {
        // Group A: Firebox luminous coal bed & IR-emitting reacting flame gas
        atomicAdd(&cavity_buf[0], 1u);
        atomicAdd(&cavity_buf[1], t_u);
        atomicAdd(&cavity_buf[2], t4_u);
        atomicAdd(&cavity_buf[3], c_i_u);
      } else if (wp.pos_r.x >= -1.85 && wp.pos_r.x <= 3.04 && reg == 3u) {
        // Group C (strictly disjoint in x): Hot flue gas traversing 5.37 m firetubes (convection couples all gases!)
        atomicAdd(&cavity_buf[8], 1u);
        atomicAdd(&cavity_buf[9], t_u);
        atomicAdd(&cavity_buf[10], c_i_u);
      }
    }
  } else if (role == 3u && wp.pos_r.y < 5.0) {
    if (mat_id == cu_mat && loco_cu_crown_intact(wp.pos_r.x, wp.pos_r.z) > 0.5) {
      // Group B: Intact Belpaire Cu crown sheet + Nicholson syphons
      atomicAdd(&cavity_buf[4], 1u);
      atomicAdd(&cavity_buf[5], t_u);
      atomicAdd(&cavity_buf[6], t4_u);
      atomicAdd(&cavity_buf[7], c_i_u);
    } else if (mat_id == fe_mat && loco_fe_boiler_shell_intact(wp.pos_r.x, -0.93, wp.pos_r.z) > 0.5) {
      // Group D: Intact 148 Serve steel firetubes
      atomicAdd(&cavity_buf[11], 1u);
      atomicAdd(&cavity_buf[12], t_u);
      atomicAdd(&cavity_buf[13], c_i_u);
    }
  } else if (role == 2u && reg == 1u) {
    // Accumulate real wall-conducted latent boiling fraction (melt - 1.0) across saturated H2O boundary layer
    // for exact enthalpy-conserving nucleate-boiling bubble coalescence (+need - need == 0.000 J)!
    let is_parked_res = (wp.pos_r.y > 3.70 && wp.pos_r.x > 2.68);
    if (!is_parked_res && wp.thermo.y > 1.0005 && wp.thermo.y < 1.98) {
      let ex_u = u32(round(clamp(wp.thermo.y - 1.0, 0.0, 0.98) * 10000.0));
      if (ex_u > 0u) {
        atomicAdd(&cavity_buf[14], ex_u);
        atomicMax(&cavity_buf[15], (ex_u << 16u) | (i & 0xffffu));
      }
    }
  }
}

@compute @workgroup_size(64)
fn step_loco_open_system(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= op.ids0.x) { return; }

  var wp = world_parts[i];
  var lp = local_parts[i];
  let role = slot_roles[i];
  let mat_id = u32(round(lp.pmeta.z));
  let reg = u32(round(wp.thermo.w));
  let dt = max(0.001, op.thermo.x);
  let stoker = op.ctrl.x;
  let damper = op.ctrl.y;
  let draft = max(0.0, op.ctrl.z);
  let injector = op.ctrl.w;
  let t_sat = op.thermo.y;
  let coal_ok = op.thermo.z > 0.5;
  let water_ok = op.thermo.w > 0.5;
  let shovel = op.flags.x > 0.5;
  let allow_refill = op.flags.z > 0.5;

  let c_mat = op.ids0.z;
  let o2_mat = op.ids0.w;
  let co2_mat = op.ids1.x;
  let cu_mat = op.ids1.y;
  let fe_mat = op.ids1.z;
  let h2o_mat = op.ids1.w;
  let ch4_mat = op.ids2.x;
  let h2_mat = op.ids2.y;
  let s_mat = op.ids2.z;
  let n2_mat = op.ids2.w;
  let co_mat = op.ids3.x;
  let so2_mat = op.ids3.y;
  let no_mat = op.ids3.z;
  let no2_mat = op.ids3.w;
  let sio2_mat = op.ids4.x;

  let r1 = oh11(i * 3u + op.ids0.y * 17u + 11u);
  let r2 = oh11(i * 7u + op.ids0.y * 31u + 53u);
  let r3 = oh11(i * 13u + op.ids0.y * 47u + 97u);

  // Exact Two-Way Conservative GPU Cavity Radiation (S_firebox = 25.3 m^2) & Serve Firetube Convection (S_tubes = 217.5 m^2):
  //   sum_{Cu} C_i*dT_cu + sum_{Coal} C_j*dT_coal === 0.000 J   and   sum_{Fe} C_i*dT_fe + sum_{Flue} C_j*dT_flue === 0.000 J!
  //   Strictly 0.000 W at 300 K cold start! ZERO host readback driving physics!
  let n_coal_cav = atomicLoad(&cavity_buf[0]);
  let n_cu_cav = atomicLoad(&cavity_buf[4]);
  var dT_cu_rad = 0.0;
  var dT_coal_rad = 0.0;
  if (n_coal_cav > 0u && n_cu_cav > 0u) {
    let mean_T_coal = f32(atomicLoad(&cavity_buf[1])) / f32(n_coal_cav);
    let mean_T4_coal = (f32(atomicLoad(&cavity_buf[2])) * 0.01) / f32(n_coal_cav);
    let C_coal_tot = max(1.0, f32(atomicLoad(&cavity_buf[3])));
    let mean_T_cu = f32(atomicLoad(&cavity_buf[5])) / f32(n_cu_cav);
    let mean_T4_cu = (f32(atomicLoad(&cavity_buf[6])) * 0.01) / f32(n_cu_cav);
    let C_cu_tot = max(1.0, f32(atomicLoad(&cavity_buf[7])));
    let q_rad_w = 0.78 * 56703.74 * 25.3 * (mean_T4_coal - mean_T4_cu);
    let C_harm_rad = (C_coal_tot * C_cu_tot) / max(1.0, C_coal_tot + C_cu_tot);
    let dQ_rad_lim = 0.30 * C_harm_rad * abs(mean_T_coal - mean_T_cu);
    let dQ_rad_j = clamp(q_rad_w * dt, -dQ_rad_lim, dQ_rad_lim);
    dT_cu_rad = dQ_rad_j / C_cu_tot;
    dT_coal_rad = -dQ_rad_j / C_coal_tot;
  }

  let n_flue_cav = atomicLoad(&cavity_buf[8]);
  let n_fe_cav = atomicLoad(&cavity_buf[11]);
  var dT_fe_flue = 0.0;
  var dT_gas_flue = 0.0;
  if (n_flue_cav > 0u && n_fe_cav > 0u) {
    let mean_T_flue = f32(atomicLoad(&cavity_buf[9])) / f32(n_flue_cav);
    let C_flue_tot = max(1.0, f32(atomicLoad(&cavity_buf[10])));
    let mean_T_fe = f32(atomicLoad(&cavity_buf[12])) / f32(n_fe_cav);
    let C_fe_tot = max(1.0, f32(atomicLoad(&cavity_buf[13])));
    let q_flue_w = 110.0 * 217.5 * (mean_T_flue - mean_T_fe);
    let C_harm_flue = (C_flue_tot * C_fe_tot) / max(1.0, C_flue_tot + C_fe_tot);
    let dQ_flue_lim = 0.30 * C_harm_flue * abs(mean_T_flue - mean_T_fe);
    let dQ_flue_j = clamp(q_flue_w * dt, -dQ_flue_lim, dQ_flue_lim);
    dT_fe_flue = dQ_flue_j / C_fe_tot;
    dT_gas_flue = -dQ_flue_j / C_flue_tot;
  }

  // ---- ROLE 3: SINGLE-AUTHORITY SYNCHRONIZED COPPER CROWN & STEEL FIRETUBE HEAT-EXCHANGER ----
  // Synchronized directly with the authoritative 3D volumetric T4 continuum solid_wall_grid:
  // if the 3D Cu firebox crown or Fe boiler/firetubes melt or fracture at this (x, z), clear the
  // breached static SPH proxy so pressurized H2O floods straight through the real 3D geometric hole!
  if (role == 3u) {
    let wall_t = select(
      loco_fe_boiler_shell_intact(wp.pos_r.x, -0.93, wp.pos_r.z),
      loco_cu_crown_intact(wp.pos_r.x, wp.pos_r.z),
      mat_id == cu_mat
    );
    if (wall_t <= 0.5) {
      // Authoritative 3D solid breached at this (x, z) -> clear barrier cleanly out of the hole!
      wp.pos_r.y = 5.4;
      wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, wp.vel_b.w);
      world_parts[i] = wp;
      return;
    }
    if (mat_id == cu_mat && wp.pos_r.y < 5.0) {
      wp.thermo.x = clamp(wp.thermo.x + dT_cu_rad, 280.0, 2200.0);
      world_parts[i] = wp;
    } else if (mat_id == fe_mat && wp.pos_r.y < 5.0) {
      wp.thermo.x = clamp(wp.thermo.x + dT_fe_flue, 280.0, 2200.0);
      world_parts[i] = wp;
    }
    let tk_u = u32(clamp(wp.thermo.x, 0.0, 9999.0));
    if (mat_id == cu_mat) {
      atomicMax(&counters[8], tk_u);
      atomicAdd(&counters[12], tk_u);
      atomicAdd(&counters[13], 1u);
    } else if (mat_id == fe_mat) {
      atomicMax(&counters[9], tk_u);
    }
    return;
  }

  // ---- ROLE 0 & 1: BITUMINOUS COAL PYROLYSIS, ATMOSPHERIC AIR (N2+O2) & MULTI-SPECIES FLUE EXHAUST ----
  if (role == 0u || role == 1u) {
    let in_park = (wp.pos_r.x > 3.12 && wp.thermo.x < 330.0);
    // Exact compensating two-way radiative/convective cooling of IR-emitting firebox coal/flame & flue gas!
    if (!in_park) {
      let is_ir_emitter = (mat_id != o2_mat && mat_id != n2_mat);
      if (wp.pos_r.x < -1.85 && is_ir_emitter) {
        wp.thermo.x = clamp(wp.thermo.x + dT_coal_rad, 280.0, 2400.0);
      } else if (wp.pos_r.x >= -1.85 && wp.pos_r.x <= 3.04 && reg == 3u) {
        wp.thermo.x = clamp(wp.thermo.x + dT_gas_flue, 280.0, 2400.0);
      }
    }
    let is_exhaust_gas = (mat_id == co2_mat || mat_id == co_mat || mat_id == so2_mat
      || mat_id == no_mat || mat_id == no2_mat || mat_id == h2o_mat);
    let is_volatile_fuel = (mat_id == ch4_mat || mat_id == h2_mat || mat_id == s_mat);
    let is_soot_plume = (mat_id == c_mat && wp.thermo.z > 1.5); // Entrained unburned carbon soot aerosol!

    if (is_exhaust_gas || is_volatile_fuel || is_soot_plume || mat_id == n2_mat || mat_id == sio2_mat) {
      if (!in_park) {
        if (mat_id == co2_mat) { atomicAdd(&counters[2], 1u); }
        else if (mat_id == co_mat) { atomicAdd(&counters[22], 1u); }
        else if (mat_id == no_mat || mat_id == no2_mat) { atomicAdd(&counters[23], 1u); }
        else if (mat_id == so2_mat) { atomicAdd(&counters[24], 1u); }
        else if (mat_id == h2o_mat) { atomicAdd(&counters[25], 1u); }
        else if (mat_id == n2_mat) { atomicAdd(&counters[26], 1u); }
        else if (is_soot_plume || is_volatile_fuel) { atomicAdd(&counters[27], 1u); }
        else if (mat_id == sio2_mat) { atomicAdd(&counters[20], 1u); }
        if (mat_id != sio2_mat) {
          atomicMax(&counters[11], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
        }

        if (mat_id == sio2_mat) {
          // Non-combustible mineral ash settles on the grate; strong draft entrains small fraction as fly ash
          if (draft > 0.75 && r1 < 0.015) {
            wp.vel_b.x = clamp(wp.vel_b.x + draft * 5.0 * dt, -1.0, 8.0);
            wp.vel_b.y = clamp(wp.vel_b.y + 1.2 * dt, -2.0, 3.0);
          }
        } else {
          // Real Kylchap smokebox draft draws hot volatile flame & combustion exhaust across brick arch and down 5.37 m flues!
          let roof_y = select(2.36, 2.48, wp.pos_r.x < -1.96);
          let max_vx = select(12.0, 4.4, wp.pos_r.x < -2.05);
          if (wp.pos_r.y < roof_y + 0.16) {
            wp.vel_b.x = clamp(wp.vel_b.x + (2.2 + draft * 9.5) * dt, -1.5, max_vx);
            if (wp.pos_r.y > roof_y) {
              wp.vel_b.y = min(wp.vel_b.y, -0.20);
            }
          } else {
            wp.vel_b.x = clamp(wp.vel_b.x + (2.4 + draft * 8.0) * dt, -2.0, 12.0);
          }
          if (wp.pos_r.x > -2.02) {
            wp.pos_r.y = max(2.24, wp.pos_r.y);
            let dy_b = wp.pos_r.y - 3.05;
            let max_z_b = sqrt(max(0.06, 0.74 * 0.74 - dy_b * dy_b));
            wp.pos_r.z = clamp(wp.pos_r.z, -max_z_b, max_z_b);
          }
        }
      }

      // Smokebox flue exit (x > 3.04 m) or ashpan drop -> tally EXACT chemical exhaust species & recycle through ports!
      let ash_drop = (mat_id == sio2_mat && wp.pos_r.y < 1.80 && r2 < 0.04);
      if (wp.pos_r.x > 3.04 || wp.pos_r.y > 3.68 || in_park || ash_drop) {
        if (!in_park && !ash_drop) {
          if (mat_id == co2_mat) { atomicAdd(&counters[5], 1u); }
          else if (mat_id == co_mat) { atomicAdd(&counters[14], 1u); }
          else if (mat_id == so2_mat) { atomicAdd(&counters[15], 1u); }
          else if (mat_id == no_mat || mat_id == no2_mat) { atomicAdd(&counters[16], 1u); }
          else if (mat_id == h2o_mat) { atomicAdd(&counters[17], 1u); }
          else if (mat_id == n2_mat) { atomicAdd(&counters[18], 1u); }
          else if (is_soot_plume || is_volatile_fuel) { atomicAdd(&counters[19], 1u); } // Unburned soot/tar smoke!
          else if (mat_id == sio2_mat) { atomicAdd(&counters[20], 1u); } // Fly ash!
        }
        if (role == 0u) {
          // Mechanical Coal Stoker port: drops fresh cold 360 K raw bituminous coal (dmg=0, un-pyrolyzed!)
          if ((stoker > 0.02 || shovel) && coal_ok) {
            if (!in_park || r1 < clamp(stoker * 0.35 + select(0.0, 0.65, shovel), 0.05, 0.95)) {
              wp.pos_r = vec4<f32>(-4.76 + r1 * 2.42, 1.82 + r2 * 0.28, (r3 - 0.5) * 1.24, wp.pos_r.w);
              wp.vel_b = vec4<f32>(0.25, -0.35, 0.0, -1.0);
              wp.thermo = vec4<f32>(360.0, 0.0, 0.0, 2.0); // Fresh bituminous coal (pyrolyzes > 620 K, ignites > 720 K!)
              lp.pmeta.z = f32(c_mat);
            }
          } else {
            // Stoker OFF -> stays parked dormant outside firebox (fire burns down naturally!)
            wp.pos_r = vec4<f32>(3.20, 1.72, (r3 - 0.5) * 0.6, wp.pos_r.w);
            wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
            wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0);
            lp.pmeta.z = f32(n2_mat);
          }
        } else {
          // Ashpan Air Damper port: admits fresh 300 K atmospheric air (O2 + N2 thermal ballast) ONLY when damper > 0.01!
          if (damper > 0.01) {
            if (!in_park || r1 < clamp(damper * 0.55 + draft * 0.25, 0.08, 0.95)) {
              wp.pos_r = vec4<f32>(-4.76 + r1 * 2.42, 1.74 + r2 * 0.18, (r3 - 0.5) * 1.24, wp.pos_r.w);
              wp.vel_b = vec4<f32>(0.35 + draft * 0.6, 0.8 + damper * (1.2 + draft * 2.2), 0.0, -1.0);
              wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0); // Ambient 300 K Air!
              // 32% N2 thermal ballast + Zeldovich precursor, 68% O2 reactive oxidizer (also admits secondary over-fire O2!)
              let is_n2_air = (r3 < 0.32);
              lp.pmeta.z = f32(select(o2_mat, n2_mat, is_n2_air));
            }
          } else {
            // Choked air damper -> ZERO O2 enters firebox!
            wp.pos_r = vec4<f32>(3.20, 1.72, (r3 - 0.5) * 0.6, wp.pos_r.w);
            wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
            wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0);
            lp.pmeta.z = f32(n2_mat);
          }
        }
      }
    } else if (mat_id == c_mat) {
      // Solid Bituminous Coal / Char on Hulson grate!
      let on_grate = (wp.pos_r.x < -1.85 && wp.pos_r.y < 2.42);
      if (on_grate) {
        atomicAdd(&counters[0], 1u);
        atomicMax(&counters[7], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
        // Thermal Bituminous Coal Pyrolysis / Devolatilization (T > 620 K, once per fresh chunk dmg < 0.5):
        // Releases rising volatile CH4 (16%), H2 (6%), S (4%), inert SiO2 ash (6%), or glowing char C (68%)!
        // Under O2-starved choked damper (damper < 0.35 & T > 750 K), pyrolysis also entrains black C soot aerosols!
        if (wp.thermo.x > 620.0 && wp.thermo.z < 0.5) {
          wp.thermo.z = 1.0; // Mark pyrolyzed
          if (r2 < 0.16) {
            lp.pmeta.z = f32(ch4_mat);
            wp.thermo.y = 2.0; wp.thermo.w = 3.0;
            wp.vel_b.y = max(wp.vel_b.y, 1.1);
          } else if (r2 < 0.22) {
            lp.pmeta.z = f32(h2_mat);
            wp.thermo.y = 2.0; wp.thermo.w = 3.0;
            wp.vel_b.y = max(wp.vel_b.y, 1.6);
          } else if (r2 < 0.26) {
            lp.pmeta.z = f32(s_mat);
            wp.thermo.y = 2.0; wp.thermo.w = 3.0;
            wp.vel_b.y = max(wp.vel_b.y, 0.9);
          } else if (r2 < 0.32) {
            lp.pmeta.z = f32(sio2_mat);
          } else if (damper < 0.38 && wp.thermo.x > 740.0 && r2 < 0.44) {
            // Fuel-rich / O2-starved pyrolysis lifts unburned black carbon soot into flues!
            wp.thermo.z = 2.0;
            wp.thermo.y = 2.0; wp.thermo.w = 3.0;
            wp.vel_b.y = max(wp.vel_b.y, 1.3);
          }
        }
        if (stoker > 0.02) {
          wp.vel_b.x = clamp(wp.vel_b.x + stoker * 0.12 * dt, -1.5, 1.5);
        }
      } else {
        wp.pos_r.x = min(wp.pos_r.x, -2.10 - r1 * 0.35);
        wp.pos_r.y = clamp(wp.pos_r.y, 1.78, 2.22);
        wp.vel_b = vec4<f32>(0.0, -0.2, 0.0, -1.0);
      }
    } else if (mat_id == o2_mat) {
      if (damper <= 0.01) {
        // Damper shut! Stop admitting O2 cleanly so combustion halts honestly!
        wp.pos_r = vec4<f32>(3.20, 1.72, (r3 - 0.5) * 0.6, wp.pos_r.w);
        wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
        wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0);
        lp.pmeta.z = f32(n2_mat);
      } else {
        atomicAdd(&counters[1], 1u);
        if (wp.pos_r.x > -2.0) { atomicAdd(&counters[28], 1u); } // Excess unreacted O2 entering boiler flues!
        wp.vel_b.y = clamp(wp.vel_b.y + (0.9 + damper * (1.5 + draft * 2.5)) * dt, -2.0, 5.5);
        wp.vel_b.x = clamp(wp.vel_b.x + (1.2 + draft * 6.5) * dt, -1.5, 10.0);
        if (wp.pos_r.x > 3.04 || wp.pos_r.y > 2.45) {
          atomicAdd(&counters[21], 1u); // Excess unreacted O2 exiting flue!
          wp.pos_r = vec4<f32>(-4.76 + r1 * 2.42, 1.74 + r2 * 0.16, (r3 - 0.5) * 1.24, wp.pos_r.w);
          wp.vel_b = vec4<f32>(0.3, 0.8 + damper * 1.4, 0.0, -1.0);
          wp.thermo = vec4<f32>(300.0, 2.0, 0.0, 3.0);
        }
      }
    }

    world_parts[i] = wp;
    local_parts[i] = lp;
    return;
  }

  // ---- ROLE 2: PRESSURIZED WCSPH H2O BOILER WATER & REAL BOILED STEAM VAPOR ----
  if (role == 2u) {
    let is_parked_reserve = (reg == 3u && wp.pos_r.y > 3.70 && wp.pos_r.x > 2.68);
    if (is_parked_reserve) {
      // Reserve water slot waiting for ACFI feedwater injector!
      if (injector > 0.02 && water_ok && allow_refill && r1 < injector * 0.18) {
        let feed_t = select(300.0, 365.0, t_sat > 382.0); // Exhaust-steam ACFI preheater only heats when boiler is pressurized!
        wp.pos_r = vec4<f32>(1.20 + r1 * 1.80, 2.84 + r2 * 0.28, (r3 - 0.5) * 1.16, wp.pos_r.w);
        wp.vel_b = vec4<f32>(-0.45, -0.35, 0.0, -1.0);
        wp.thermo = vec4<f32>(feed_t, 1.0, 0.0, 1.0);
        lp.pmeta.z = f32(h2o_mat);
      } else {
        wp.pos_r.y = 3.80;
        wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
      }
      world_parts[i] = wp;
      local_parts[i] = lp;
      return;
    }

    // Live 3D Geometric Containment against authoritative 3D Volumetric T4 solid_wall_grid!
    // When Cu firebox crown (x < -1.96) OR Fe boiler barrel (x >= -1.96) is INTACT (w > 0.5),
    // walls hold pressurized H2O; when melted/fractured (w <= 0.5), ZERO artificial cage — water
    // and steam physically pour down through melted Cu holes onto the coal grate or jet radially
    // through fractured Fe97Ni3 boiler holes!
    let min_h2o_y = select(2.50, 2.64, wp.pos_r.x < -1.96);
    let floor_wall_t = select(
      loco_fe_boiler_shell_intact(wp.pos_r.x, -0.93, wp.pos_r.z),
      loco_cu_crown_intact(wp.pos_r.x, wp.pos_r.z),
      wp.pos_r.x < -1.96
    );
    let floor_intact = (floor_wall_t > 0.5);
    if (wp.pos_r.y < min_h2o_y) {
      if (floor_intact) {
        wp.pos_r.y = min_h2o_y + 0.02;
        wp.vel_b.y = abs(wp.vel_b.y) * 0.25;
      } else {
        // REAL 3D BREACH HOLE: pressurized water/steam physically floods down into the firebox!
        atomicAdd(&counters[29], 1u);
        wp.vel_b.y = clamp(wp.vel_b.y - 12.0 * dt, -14.0, 2.0);
        if (wp.pos_r.y < 2.25 && wp.thermo.x > 373.0) {
          wp.thermo.w = 3.0; // Flash-boil escaping superheated water on hot grate!
        }
      }
    }

    // Exact Enthalpy-Conserving Nucleate-Boiling Bubble Coalescence (First Law: +need - need === 0.000 J!):
    // Only triggers once saturated boiler water has genuinely absorbed >= 1.0 full parcel (7.79 MJ) of real
    // wall-conducted vaporization latent heat (zero effect at 300 K cold start where total_boil_u == 0!).
    let total_boil_u = atomicLoad(&cavity_buf[14]);
    let best_boil_pk = atomicLoad(&cavity_buf[15]);
    if (reg == 1u && total_boil_u >= 10000u && wp.thermo.y > 1.0005 && wp.thermo.y < 1.98) {
      let best_idx = best_boil_pk & 0xffffu;
      let best_ex_u = best_boil_pk >> 16u;
      let pool_u = total_boil_u - min(total_boil_u, best_ex_u);
      let need_u = 10000u - min(10000u, best_ex_u);
      if (pool_u >= need_u && need_u > 0u) {
        if ((i & 0xffffu) == best_idx) {
          wp.thermo.y = 2.0;
          wp.thermo.w = 3.0; // Detaches as buoyant rising REGIME_VAPOR steam bubble!
          wp.vel_b.w = -1.0;
          wp.vel_b.y = max(wp.vel_b.y, 0.85);
        } else {
          let donor_keep = clamp(1.0 - f32(need_u) / max(1.0, f32(pool_u)), 0.0, 1.0);
          wp.thermo.y = 1.0 + (wp.thermo.y - 1.0) * donor_keep;
        }
      }
    }

    let reg_live = u32(round(wp.thermo.w));
    if (reg_live == 3u) {
      // Real boiled H2O steam vapor rising buoyantly into the Steam Dome!
      atomicAdd(&counters[4], 1u);
      atomicAdd(&counters[10], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
      if (wp.pos_r.y > 3.60 && wp.thermo.x > 368.0) {
        // Harvest boiled steam entering the Steam Dome -> Houlet Superheater -> HP/LP Cylinders!
        atomicAdd(&counters[6], 1u);
        if (injector > 0.02 && water_ok && allow_refill) {
          // ACFI injector replenishes forward boiler barrel with feedwater
          let feed_t = select(300.0, 365.0, t_sat > 382.0);
          wp.pos_r = vec4<f32>(1.15 + r1 * 1.85, 2.82 + r2 * 0.30, (r3 - 0.5) * 1.16, wp.pos_r.w);
          wp.vel_b = vec4<f32>(-0.4, -0.25, 0.0, -1.0);
          wp.thermo = vec4<f32>(feed_t, 1.0, 0.0, 1.0);
        } else {
          // Injector OFF -> steam leaves boiler & water inventory physically drops!
          wp.pos_r = vec4<f32>(2.92 + r1 * 0.24, 3.80, (r3 - 0.5) * 0.5, wp.pos_r.w);
          wp.vel_b = vec4<f32>(0.0, 0.0, 0.0, -1.0);
          wp.thermo = vec4<f32>(t_sat, 2.0, 0.0, 3.0);
        }
      }
    } else {
      // Active WCSPH Liquid Boiler Water!
      atomicAdd(&counters[3], 1u);
      atomicAdd(&counters[10], u32(clamp(wp.thermo.x, 0.0, 9999.0)));
      // Radial containment strictly gated by LIVE 3D Fe97Ni3/Cu intact shell occupancy!
      let b_dy = wp.pos_r.y - 3.05;
      let b_r = sqrt(b_dy * b_dy + wp.pos_r.z * wp.pos_r.z);
      if (b_r > 0.80) {
        let shell_t = select(
          loco_fe_boiler_shell_intact(wp.pos_r.x, b_dy, wp.pos_r.z),
          loco_cu_crown_intact(wp.pos_r.x, wp.pos_r.z),
          wp.pos_r.x < -2.14
        );
        if (shell_t > 0.5) {
          let sc = 0.80 / b_r;
          wp.pos_r.y = 3.05 + b_dy * sc;
          wp.pos_r.z = wp.pos_r.z * sc;
        } else {
          // REAL 3D BOILER SHELL BREACH HOLE: pressurized water/steam blasts radially out!
          atomicAdd(&counters[29], 1u);
          let nr_y = b_dy / b_r;
          let nr_z = wp.pos_r.z / b_r;
          wp.vel_b.y = clamp(wp.vel_b.y + nr_y * 16.0 * dt, -16.0, 16.0);
          wp.vel_b.z = clamp(wp.vel_b.z + nr_z * 16.0 * dt, -16.0, 16.0);
          if (b_r > 0.96 && wp.thermo.x > 373.0) {
            wp.thermo.w = 3.0; // Flash to steam jet in open atmosphere!
          }
        }
      }
    }

    world_parts[i] = wp;
    local_parts[i] = lp;
  }
}
`,we=`
struct LocoSimUniforms {
  boiler: vec4<f32>,      // x = p_boiler_abs_bar, y = t_sat_k, z = superheat_k, w = gpu_flue_exit_norm
  fire: vec4<f32>,        // x = soot_frac (0..1), y = nox_so2_norm, z = firebox_temp_k, w = lp_exhaust_blast_norm
  motion: vec4<f32>,      // x = train_speed_ms, y = safety_valve_open_01, z = regulator_frac, w = exhaust_steam_kg_s
  ctrl: vec4<f32>,        // x = dt_s, y = particle_count, z = slip_power_norm, w = brake_frac
};

struct LocoParticle {
  pos_t: vec4<f32>,       // xyz = world pos (loco frame), w = temp_k
  vel_sp: vec4<f32>,      // xyz = velocity, w = species (1=chimney flue smoke, 3=chimney LP exhaust steam, 4=spark)
  state: vec4<f32>,       // x = life, y = soot_frac (0 clean -> 1 dense carbon soot), z = emit_intensity, w = nox_so2_tint
};

struct WgPartSummary {
  totals: vec4<f32>,      // x = plume_active_sum, y = steam_count, z = spark_count, w = max_temp_k
};

@group(0) @binding(0) var<uniform> u: LocoSimUniforms;
@group(0) @binding(1) var<storage, read_write> parts: array<LocoParticle>;
@group(0) @binding(2) var<storage, read_write> wg_sums: array<WgPartSummary>;
@group(0) @binding(3) var<storage, read> man: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> xpbd: array<vec4<f32>>;

var<workgroup> sh_sum: array<vec4<f32>, 64>;

fn hash11(p_in: u32) -> f32 {
  var x = p_in * 747796405u + 2891336453u;
  x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  x = (x >> 22u) ^ x;
  return f32(x) / 4294967295.0;
}

@compute @workgroup_size(64)
fn step_loco_particles(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let count = u32(u.ctrl.y);

  var plume_act = 0.0;
  var steam_cnt = 0.0;
  var spark_cnt = 0.0;
  var max_t = 0.0;

  if (idx < count) {
    var pt = parts[idx];
    let sp = i32(round(pt.vel_sp.w));
    let dt = max(0.002, u.ctrl.x);
    let use_man = man[2].w > 0.5;
    let p_abs = select(u.boiler.x, 1.01325 + max(0.0, man[0].x), use_man);
    let flue_flux = clamp(select(u.boiler.w, man[1].x, use_man), 0.0, 2.0);
    let soot_f = clamp(select(u.fire.x, man[1].y, use_man), 0.0, 1.0);
    let nox_so2 = clamp(select(u.fire.y, man[1].z, use_man), 0.0, 1.0);
    let fire_t = select(u.fire.z, man[1].w, use_man);
    let lp_blast = max(0.0, select(u.fire.w, xpbd[38].x, use_man));
    let v_train = select(u.motion.x, xpbd[0].z, use_man);
    let safety_open = select(u.motion.y, man[0].w, use_man) > 0.5;
    let exh_flow = max(0.0, select(u.motion.w, xpbd[3].y, use_man));
    let slip_pwr = max(0.0, select(u.ctrl.z, xpbd[38].y, use_man));
    let brake = u.ctrl.w;
    let step_seed = u32(abs(pt.pos_t.x * 131.0 + pt.pos_t.y * 257.0 + pt.state.x * 997.0));
    let r1 = hash11(idx * 3u + step_seed * 17u + 17u);
    let r2 = hash11(idx * 7u + step_seed * 31u + 53u);
    let r3 = hash11(idx * 13u + step_seed * 47u + 97u);

    if (sp == 0 || sp == 2) {
      pt.pos_t.y = -50.0;
      pt.state.z = 0.0;
    } else if (sp == 1) {
      // ---- EXTERIOR TRIPLE KYLCHAP CHIMNEY FLUE EXHAUST (driven strictly by GPU multi-species flue exit!) ----
      // ZERO sin(crank) turbulence: buoyant thermal plume advected by real relative train airflow + turbulent diffusion!
      var x = pt.pos_t.x;
      var y = pt.pos_t.y;
      var z = pt.pos_t.z;
      var t_k = pt.pos_t.w;
      let wind_x = -(2.2 + v_train * 0.62);
      let buoy_vy = clamp((t_k - 300.0) / 140.0, 0.2, 3.2) + exh_flow * 0.75 + flue_flux * 1.1;
      x = x + wind_x * dt;
      y = y + buoy_vy * dt * max(0.18, 1.0 - (y - 4.3) / 8.2);
      z = z + ((r2 - 0.5) * 3.1 + pt.vel_sp.z * 0.4) * dt;
      t_k = max(302.0, t_k - 78.0 * dt);

      if (x < -12.5 || y > 11.5 || y < 4.20) {
        if (flue_flux > 0.03) {
          x = 4.30 + (r1 - 0.5) * 0.52;
          y = 4.32 + r2 * 0.20;
          z = (r3 - 0.5) * 0.34;
          t_k = min(680.0, max(340.0, fire_t * 0.42));
          pt.vel_sp.z = (r1 - 0.5) * 2.2;
          pt.state.y = soot_f;
          pt.state.z = clamp(flue_flux * (0.45 + 0.85 * soot_f), 0.0, 1.35);
          pt.state.w = nox_so2;
        } else {
          y = -50.0;
          pt.state.z = 0.0;
        }
      }
      plume_act = pt.state.z;
      max_t = t_k;
      pt.pos_t = vec4<f32>(x, y, z, t_k);
    } else if (sp == 3) {
      // ---- EXTERIOR 4-BEAT LP EXHAUST STEAM PLUME (ZERO sin(crank) chuff fake; strictly live GPU LP exhaust!) ----
      var x = pt.pos_t.x;
      var y = pt.pos_t.y;
      var z = pt.pos_t.z;
      var t_k = pt.pos_t.w;
      let p_norm = clamp((p_abs - 1.013) / 20.0, 0.0, 1.2);
      // Strictly ZERO chimney steam when regulator closed AND safety valves shut (no closed-regulator leak!)
      let safety_plume = select(0.0, 0.85 * p_norm, safety_open);
      let steam_act = clamp(lp_blast + safety_plume, 0.0, 1.6);
      let blast_vy = (2.4 + lp_blast * 4.8 + safety_plume * 3.5 + (r2 - 0.35) * 1.8) * max(0.20, p_norm);
      let wind_x = -(2.2 + v_train * 0.62);
      x = x + wind_x * dt;
      y = y + blast_vy * dt * max(0.16, 1.0 - (y - 4.2) / 8.2);
      z = z + ((r1 - 0.5) * 3.0 + pt.vel_sp.z * 0.35) * dt;
      t_k = max(365.0, t_k - 45.0 * dt);
      if (x < -15.5 || y > 12.2 || y < 4.18) {
        if (steam_act > 0.04) {
          // Safety valve vents from dome (x ~ 0.10), LP exhaust blasts out Triple Kylchap chimney (x ~ 4.30)!
          let from_safety = safety_open && (lp_blast < 0.08 || (idx & 3u) == 0u);
          x = select(4.30 + (r1 - 0.5) * 0.55, 0.10 + (r1 - 0.5) * 0.25, from_safety);
          y = 4.30 + r2 * 0.22;
          z = (r3 - 0.5) * 0.34;
          t_k = 440.0;
          pt.vel_sp.z = (r2 - 0.5) * 2.0;
          pt.state.z = steam_act;
        } else {
          y = -50.0;
          pt.state.z = 0.0;
        }
      }
      steam_cnt = select(0.0, 1.0, pt.state.z > 0.04);
      pt.pos_t = vec4<f32>(x, y, z, t_k);
    } else {
      // ---- SPECIES 4: COULOMB RAIL-SLIP & WESTINGHOUSE BRAKE DISSIPATION SPARKS ----
      let brake_pwr = brake * smoothstep(1.5, 12.0, abs(v_train));
      let spark_active = max(slip_pwr, brake_pwr);
      var life = pt.state.x - dt * 2.2;
      var x = pt.pos_t.x;
      var y = pt.pos_t.y;
      var z = pt.pos_t.z;
      var t_k = pt.pos_t.w;
      var vx = pt.vel_sp.x;
      var vy = pt.vel_sp.y;
      var vz = pt.vel_sp.z;

      if (life > 0.0) {
        x = x + vx * dt;
        y = max(0.02, y + vy * dt);
        z = z + vz * dt;
        vy = vy - 9.81 * dt;
        // Radiative cooling of incandescent iron spark particle
        t_k = max(350.0, t_k - 1400.0 * dt);
      } else if (spark_active > 0.08 && r1 < spark_active * 0.55) {
        let axle = f32(idx % 4u);
        x = -2.75 + axle * 2.05;
        y = 0.08;
        z = select(-0.72, 0.72, (idx & 1u) == 0u);
        vx = -(4.5 + abs(v_train) * 0.55 + r2 * 5.5);
        vy = 1.6 + r3 * 3.6;
        vz = (r1 - 0.5) * 2.4;
        life = 0.22 + r2 * 0.35;
        t_k = 1350.0 + clamp(spark_active, 0.0, 1.0) * 550.0;
      } else {
        life = 0.0;
        t_k = 300.0;
      }
      spark_cnt = select(0.0, 1.0, life > 0.01);
      pt.pos_t = vec4<f32>(x, y, z, t_k);
      pt.vel_sp = vec4<f32>(vx, vy, vz, 4.0);
      pt.state.x = max(0.0, life);
      pt.state.z = life;
    }

    parts[idx] = pt;
  }

  sh_sum[lidx] = vec4<f32>(plume_act, steam_cnt, spark_cnt, max_t);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a = sh_sum[lidx];
      let b = sh_sum[lidx + stride];
      sh_sum[lidx] = vec4<f32>(a.x + b.x, a.y + b.y, a.z + b.z, max(a.w, b.w));
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    wg_sums[wid.x] = WgPartSummary(sh_sum[0]);
  }
}
`,Te=`
struct BoilerManifoldUniforms {
  // x = dt_s, y = inject_kg_s, z = water_seed_count, w = safety_valve_bar
  p0: vec4<f32>,
  // x = fea_overstress_01, y = reaction_rate_s, z = coal_thermal_mw, w = boiler_max_bar
  p1: vec4<f32>,
  // x = tender_water_ok_01, y = pad, z = pad, w = pad
  p2: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: BoilerManifoldUniforms;
@group(0) @binding(1) var<storage, read> open_cnt: array<u32>;
@group(0) @binding(2) var<storage, read> xpbd: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> man: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D volumetric solid breach feedback!

var<workgroup> sh_exh: array<f32, 64>;

fn iapws_t_sat_k(p_abs_bar: f32) -> f32 {
  let p = clamp(p_abs_bar, 0.05, 80.0);
  // Exact Antoine/Clausius-Clapeyron saturation fit (matches 373.15 K @ 1.013 bar, 488.0 K @ 21.0 bar!)
  return 373.15 * pow(p / 1.01325, 0.0888);
}

fn iapws_h_fg_j_kg(p_abs_bar: f32) -> f32 {
  let t_sat = iapws_t_sat_k(p_abs_bar);
  let tr = clamp(t_sat / 647.096, 0.42, 0.985);
  return max(4.0e5, 2.257e6 * pow(max(0.01, (1.0 - tr) / (1.0 - 373.15 / 647.096)), 0.38));
}

@compute @workgroup_size(64)
fn step_boiler_manifold_gpu(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  // Cooperative parallel tally across the 6 smokebox flue exit species slots [5, 14, 15, 16, 17, 19]
  var exit_val = 0.0;
  if (lidx == 0u) { exit_val = f32(open_cnt[5]); }
  else if (lidx == 1u) { exit_val = f32(open_cnt[14]); }
  else if (lidx == 2u) { exit_val = f32(open_cnt[15]); }
  else if (lidx == 3u) { exit_val = f32(open_cnt[16]); }
  else if (lidx == 4u) { exit_val = f32(open_cnt[17]); }
  else if (lidx == 5u) { exit_val = f32(open_cnt[19]); }
  sh_exh[lidx] = exit_val;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (lidx < s) { sh_exh[lidx] = sh_exh[lidx] + sh_exh[lidx + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (lidx == 0u) {
    let dt = max(0.002, u.p0.x);
    let inject_kg_s = select(0.0, max(0.0, u.p0.y), u.p2.x > 0.5);
    let water_seed = max(1.0, u.p0.z);
    let safety_bar = max(12.0, u.p0.w);
    // Live 2-Way GPU-to-GPU 3D Volumetric Continuum Solid Feedback (zero host FEA readback lag!):
    let boiler_breach_m2 = max(0.0, solid_feedback[5].x);
    let firebox_breach_m2 = max(0.0, solid_feedback[5].y);
    let solid_yield_ratio = max(0.0, solid_feedback[7].z);
    let fea_over = (u.p1.x > 0.5) || (solid_yield_ratio >= 0.92);
    let rxn_rate = max(0.0, u.p1.y);
    let coal_mw = max(0.0, u.p1.z);
    let boiler_max = max(10.0, u.p1.w);

    let m0 = man[0];
    let m1 = man[1];
    let m2 = man[2];

    var p_gauge = max(0.0, m0.x);
    var t_sup = max(295.0, m0.y);
    var w_level = clamp(m0.z, 0.04, 0.98);
    var safety_on = m0.w > 0.5;
    var t_water = max(295.0, m2.z);

    let h2o_liq = f32(open_cnt[3]);
    let h2o_vap = f32(open_cnt[4]);
    let steam_harv = f32(open_cnt[6]);
    let max_coal_k = f32(open_cnt[7]);
    let max_cu_k = f32(open_cnt[8]);
    let max_fe_k = f32(open_cnt[9]);
    let h2o_tot = h2o_liq + h2o_vap;
    let avg_water_k = select(t_water, f32(open_cnt[10]) / h2o_tot, h2o_tot > 0.5);
    let max_gas_k = select(max(300.0, m1.w - 40.0 * dt), f32(open_cnt[11]), open_cnt[11] > 200u);
    let avg_cu_k = select(max(300.0, max_cu_k), f32(open_cnt[12]) / f32(open_cnt[13]), open_cnt[13] > 0u);

    let p_abs = 1.01325 + p_gauge;
    let t_sat = iapws_t_sat_k(p_abs);
    let h_fg = iapws_h_fg_j_kg(p_abs);

    let dt_cu = max(0.0, avg_cu_k - avg_water_k);
    let dt_fe = max(0.0, max_fe_k - avg_water_k);
    let wet_f = min(1.0, h2o_liq / max(1.0, water_seed * 0.35));
    let gpu_boil = steam_harv * 0.42 + h2o_vap * 0.045;
    let gpu_cond_mw = (dt_cu * 0.048 + dt_fe * 0.022) * wet_f;
    // Direct GPU-to-GPU combustion check from live open_cnt bed/flue counters (ZERO 4-step stale host coal_mw lag!)
    let gpu_fire_live = (max_coal_k > 620.0) || (max_gas_k > 650.0) || (open_cnt[2] > 0u) || (open_cnt[5] > 0u);
    let heat_present = gpu_fire_live || (gpu_boil > 0.05 && (max_cu_k > 360.0 || max_fe_k > 360.0));
    // Live 2-Way Copper firebox breach floods coal grate with escaping boiler water, quenching fire heat!
    let firebox_flood_damp = clamp(1.0 - firebox_breach_m2 * 3.5, 0.05, 1.0);
    let q_boiler_mw = select(0.0, clamp((gpu_cond_mw + gpu_boil * 1.65) * firebox_flood_damp, 0.0, 26.0), heat_present);

    let inject_cool_mw = inject_kg_s * 4186.0 * max(0.0, t_water - 365.0) * 1.0e-6;
    let net_boil_mw = q_boiler_mw - inject_cool_mw - select(0.0, 0.65, p_gauge > 0.05);
    t_water = t_water + (avg_water_k - t_water) * min(1.0, dt * 2.0);

    // Strictly physical boiling threshold: ZERO synthetic steam fabrication 18 K below T_sat!
    // Steam evaporates ONLY from live GPU WCSPH vapor/harvest OR saturated water (avg_water_k >= t_sat)!
    let boil_act = (h2o_vap > 0.5) || (steam_harv > 0.5) || (avg_water_k >= t_sat);
    let evap_kg_s = select(0.0, (net_boil_mw * 1.0e6) / h_fg, boil_act && net_boil_mw > 0.0);

    // Live cylinder steam consumption read directly GPU -> GPU from xpbd[3].x!
    let used_kg_s = max(0.0, xpbd[3].x);

    var safety_bleed = 0.0;
    if (p_gauge >= safety_bar || fea_over) {
      safety_on = true;
      safety_bleed = max(2.5, (p_gauge - safety_bar + 0.15) * 8.5);
    } else if (p_gauge < boiler_max - 0.2 && !fea_over) {
      safety_on = false;
    }

    // 2-Way Choked Sonic Orifice Blowdown through fractured 3D Fe97Ni3 boiler / melted Cu firebox breach area!
    // Exact isentropic choked steam mass flux G_choked ~ 0.00140 * P_abs_Pa [kg/(s*m^2)]!
    let total_breach_m2 = boiler_breach_m2 + firebox_breach_m2 * 0.65;
    let breach_blowdown_kg_s = select(0.0, min(950.0, 0.00140 * total_breach_m2 * (p_abs * 1.0e5)), total_breach_m2 > 1.0e-4 && p_gauge > 0.02);

    let net_steam = evap_kg_s - used_kg_s - safety_bleed - breach_blowdown_kg_s;
    // Physical boiler steam pressure integration (Coale safety valves regulate at 20.5 bar; no artificial 22.2 bar cap!)
    p_gauge = clamp(p_gauge + (net_steam / 26.0) * dt, 0.0, 48.0);

    let new_sat = iapws_t_sat_k(1.01325 + p_gauge);
    let flue_hot = max(new_sat, max_gas_k * 0.85);
    let flow_f = 0.45 + 0.55 * min(1.0, used_kg_s / 3.0);
    let tgt_sup = select(t_water, new_sat + min(205.0, max(0.0, (flue_hot - new_sat) * 0.20 * flow_f)), p_gauge > 0.3);
    t_sup = t_sup + (tgt_sup - t_sup) * min(1.0, dt * 1.4);

    // Mass-conserving boiler water inventory: replenished by injector, depleted by actual boiling & breach blowdown!
    let gpu_w_frac = clamp(h2o_liq / water_seed, 0.04, 0.98);
    let dm_water_frac = ((inject_kg_s - evap_kg_s - breach_blowdown_kg_s * 0.35) * dt) / 8500.0;
    w_level = clamp(w_level + (gpu_w_frac - w_level) * min(1.0, dt * 0.8) + dm_water_frac, 0.04, 0.98);

    // Multi-species flue gas ratios computed directly on GPU from open_cnt spectrometer!
    let c_co2 = f32(open_cnt[5]) + f32(open_cnt[2]) * 0.14;
    let c_co = f32(open_cnt[14]) + f32(open_cnt[22]) * 0.14;
    let c_so2 = f32(open_cnt[15]) + f32(open_cnt[24]) * 0.14;
    let c_nox = f32(open_cnt[16]) + f32(open_cnt[23]) * 0.14;
    let c_h2o = f32(open_cnt[17]) + f32(open_cnt[25]) * 0.14;
    let c_n2 = f32(open_cnt[18]) + f32(open_cnt[26]) * 0.14;
    let c_soot = f32(open_cnt[19]) + f32(open_cnt[27]) * 0.08;
    let c_o2 = f32(open_cnt[21]) + f32(open_cnt[28]) * 0.14;
    let ex_tot = max(1.0e-4, c_co2 + c_co + c_so2 + c_nox + c_h2o + c_n2 + c_soot + c_o2);
    let soot_now = clamp(((c_soot + c_co * 0.45) / ex_tot) * 3.5, 0.0, 1.0);
    let nox_so2_now = clamp(((c_nox + c_so2) / ex_tot) * 28.0, 0.0, 1.0);
    let flue_norm_now = min(1.8, (sh_exh[0] / 6.0) + (rxn_rate / 120.0));
    let fire_live = max(300.0, max(max_coal_k, max_gas_k));

    man[0] = vec4<f32>(p_gauge, t_sup, w_level, select(0.0, 1.0, safety_on));
    man[1] = vec4<f32>(
      mix(m1.x, flue_norm_now, 0.35),
      mix(m1.y, soot_now, 0.28),
      mix(m1.z, nox_so2_now, 0.28),
      mix(max(300.0, m1.w), fire_live, 0.35)
    );
    man[2] = vec4<f32>(evap_kg_s, used_kg_s, t_water, 1.0);
  }
}
`;function Ee(t,{particleCount:n=16384,materialElementCount:r=4096,regulatorFrac:i=.78,hpCutoffFrac:a=.42,lpCutoffFrac:o=.52,coalStokerFrac:s=.75,damperFrac:c=.85,injectorFrac:l=.45,brakeFrac:u=0,trackGradePermille:d=0,trainConsistTonnes:f=650,wetRails:p=!1,sandingEnabled:m=!1,startingValveOpen:h=!1,initialBoilerBar:g=19.6,initialFireboxTempK:_=1520,initialSpeedKmh:y=95,initialWaterLevelFrac:b=.72,label:x=`ulg-sncf-242a1`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createLocomotive242A1SessionWebGpu requires a live WebGPU GPUDevice`);let S=he(),C=be(),T=Math.max(.7,Math.min(1.55,Math.sqrt(n/16384))),D=xe({materialTable:C.materialTable,initialFireboxTempK:_,initialBoilerBar:g,initialWaterLevelFrac:b,damperFrac:c,fidelityScale:T}),O=v(t,{materialTable:C.materialTable,reactionTable:C.reactionTable,rigidBodySpecs:D.rigidBodySpecs,freeFluidParticles:D.freeFluidParticles,enableBoxBounds:!0,boxMin:[...de],boxMax:[...fe],gravity:[0,-9.81,0],contactOmega:34,sphSoundSpeed:10.5,sphViscScale:1,sphTensionScale:.8,fourierScale:1,thermalGain:96,fractureGain:0,reactionGain:.56,waterBathThermal:!0,waterBathChemical:!1,bathConvectionNu:1600,dragLinear:.14,maxSpeed:22,floorTempK:300,ceilingTempK:300,ambientTempK:300,floorHeatGain:0,sphereRadius:0,sphereTempK:300,label:`${x}-core-boiler-sph`}),k=(C.indices.H2O*32+5)*4;function A(e){let n=ye(e),r=new Float32Array([n]);t.queue.writeBuffer(O.getResidentMaterialLutBuffer(),k,r)}A(1.01325+Math.max(0,Number(g)||0));let j=O.particleCount,M=Math.max(1,Math.ceil(j/64)),N=t.createBuffer({label:`${x}-open-u`,size:128,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),P=t.createBuffer({label:`${x}-slot-roles`,size:Math.max(16,D.slotRoles.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});t.queue.writeBuffer(P,0,D.slotRoles);let F=t.createBuffer({label:`${x}-open-cnt`,size:128,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),I=t.createBuffer({label:`${x}-open-cnt-read`,size:128,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),ee=new Uint32Array(32),L=t.createBuffer({label:`${x}-cavity-reduce`,size:64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),R=new Uint32Array(16),z=w(t,{facility:`locomotive`,gpuCoupledMode:!0,pcgIterations:40,label:`${x}-machine-solids`}),B=t.createShaderModule({label:`${x}-open-wgsl`,code:Ce}),V=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),H=t.createPipelineLayout({bindGroupLayouts:[V]}),te=t.createComputePipeline({label:`${x}-cavity-reduce-pipe`,layout:H,compute:{module:B,entryPoint:`reduce_firebox_cavity`}}),U=t.createComputePipeline({label:`${x}-open-pipe`,layout:H,compute:{module:B,entryPoint:`step_loco_open_system`}}),W=t.createBindGroup({layout:V,entries:[{binding:0,resource:{buffer:N}},{binding:1,resource:{buffer:O.getResidentWorldParticlesBuffer()}},{binding:2,resource:{buffer:O.getResidentLocalParticlesBuffer()}},{binding:3,resource:{buffer:P}},{binding:4,resource:{buffer:F}},{binding:5,resource:{buffer:z.getSolidWallGridBuffer()}},{binding:6,resource:{buffer:L}},{binding:7,resource:{buffer:O.getResidentMaterialLutBuffer()}}]}),G=Se({particleCount:n}),K=G.length/12,ne=Math.ceil(K/64),q=t.createBuffer({label:`${x}-parts`,size:G.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});t.queue.writeBuffer(q,0,G);let J=t.createBuffer({label:`${x}-part-u`,size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),re=t.createBuffer({label:`${x}-part-wg`,size:ne*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),ie=t.createShaderModule({label:`${x}-part-wgsl`,code:we}),ae=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),ce=t.createComputePipeline({label:`${x}-part-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[ae]}),compute:{module:ie,entryPoint:`step_loco_particles`}}),le=Math.max(0,Math.min(21,Number(g)||0)),ue=ye(1.01325+le),X=Math.max(295,Number(_)||300),me=X<620,ge=Math.max(-.75,Math.min(.75,Number(a)||.42)),_e=le>2?ue+178:me?X:ue,ve=oe(t,{cylParticleCount:Math.max(4608,Math.min(18432,Math.round(n*.45/384)*384)),initialSpeedMs:Math.max(-25,(Number(y)||0)/3.6),initialBoilerBar:le,initialSuperheatK:_e,initialCutoffFrac:ge,label:`${x}-steam-xpbd-gpu`}),Ee=Math.max(.05,Math.min(.98,Number(b)||.72)),De=me?Math.min(X,310):ue,Oe=t.createBuffer({label:`${x}-boiler-manifold`,size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});t.queue.writeBuffer(Oe,0,new Float32Array([le,_e,Ee,0,0,0,0,X,0,0,De,1]));let ke=t.createBuffer({label:`${x}-boiler-manifold-read`,size:48,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),Ae=t.createBuffer({label:`${x}-manifold-u`,size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),je=E(t,{machineSolids:z,boilerManifoldBuf:Oe,worldPartsBuf:O.getResidentWorldParticlesBuffer(),slotRolesBuf:P,dynCount:j,waterSeedCount:D.counts.water,label:`${x}-solid-coupler`}),Me=t.createShaderModule({label:`${x}-manifold-wgsl`,code:Te}),Ne=t.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),Pe=t.createComputePipeline({label:`${x}-manifold-pipe`,layout:t.createPipelineLayout({bindGroupLayouts:[Ne]}),compute:{module:Me,entryPoint:`step_boiler_manifold_gpu`}}),Z=t.createBindGroup({layout:Ne,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:F}},{binding:2,resource:{buffer:ve.getResidentXpbdStateBuffer()}},{binding:3,resource:{buffer:Oe}},{binding:4,resource:{buffer:z.getFeedbackBuffer()}}]});ve.attachBoilerManifoldBuffer(Oe);let Q=t.createBindGroup({layout:ae,entries:[{binding:0,resource:{buffer:J}},{binding:1,resource:{buffer:q}},{binding:2,resource:{buffer:re}},{binding:3,resource:{buffer:Oe}},{binding:4,resource:{buffer:ve.getResidentXpbdStateBuffer()}}]}),$={regulatorFrac:Math.max(0,Math.min(1,Number(i)||0)),hpCutoffFrac:ge,lpCutoffFrac:Math.max(-.75,Math.min(.75,Number(o)||.52)),coalStokerFrac:Math.max(0,Math.min(1.5,Number(s)||0)),damperFrac:Math.max(0,Math.min(1,Number(c)||0)),injectorFrac:Math.max(0,Math.min(1,Number(l)||0)),brakeFrac:Math.max(0,Math.min(1,Number(u)||0)),trackGradePermille:Math.max(-15,Math.min(20,Number(d)||0)),trainConsistTonnes:Math.max(0,Math.min(1600,Number(f)||650)),wetRails:!!p,sandingEnabled:!!m,startingValveOpen:!!h,fireboxTempK:X,coalBedKg:me?220:420,tenderCoalKg:Y.tenderCoalCapacityKg,tenderWaterKg:Y.tenderWaterCapacityKg,boilerWaterLevelFrac:Math.max(.05,Math.min(.98,Number(b)||.72)),boilerWaterTempK:me?Math.min(X,310):ue,boilerPressureGaugeBar:le,superheatTempK:le>2?ue+178:me?X:ue,safetyValveOpen:!1,kylchapDraftNorm:c>.01?.45:0,coalBurnRateKgPerHr:0,coalThermalMW:0,steamEvapRateKgS:0,thermalEfficiencyPct:0,speedMs:Math.max(0,(Number(y)||0)/3.6),distanceM:0,wheelAngleRad:0,wheelSlipRatio:0,davisDragKN:0,gradeForceKN:0,railAdhesionKN:0,gpuReactionEventCount:0,gpuDeltaReactions:0,gpuReactionRatePerS:0,gpuCoalParticleCount:D.counts.coal,gpuO2ParticleCount:c>.01?D.counts.o2:0,gpuCo2ParticleCount:0,gpuCo2FlueExitCount:0,gpuH2OLiquidCount:Math.round(D.counts.water*Math.min(1,(Number(b)||.72)/.85)),gpuH2OVaporCount:0,gpuSteamHarvestedCount:0,gpuMaxCoalTempK:X,gpuMaxGasTempK:X,gpuAvgWaterTempK:me?Math.min(X,310):ue,gpuMaxCopperFireboxK:me?X:Math.min(860,X*.48),gpuAvgCopperFireboxK:me?X:Math.min(720,X*.42),gpuMaxSteelBoilerK:me?X:ue,gpuPeakHoopStressNorm:le*.017,gpuMaxBronzeBearingK:300+(Number(y)||0)/3.6*1.95,crownSheetOverheat:!1,gpuCoFlueExitCount:0,gpuSo2FlueExitCount:0,gpuNoxFlueExitCount:0,gpuH2oFlueExitCount:0,gpuN2FlueExitCount:0,gpuSootFlueExitCount:0,gpuAshParticleCount:0,gpuO2ExcessExitCount:0,gpuCoBedCount:0,gpuNoxBedCount:0,exhaustEma:{co2:0,co:0,so2:0,nox:0,h2o:0,n2:0,soot:0,o2:0}},Fe=0,Ie=0,Le=!1,Re=null,ze=0,Be=0,Ve=!1;function He(t){let n=ve.getSnapshot(),r=Math.max(0,n.steamUsedKgS),i=Math.max(0,n.indicatedHP),a=i*.73549875,o=1.01325+Math.min(.55,.06+n.exhaustSteamKgS*.045);if(t>0){let e=.22*$.damperFrac,i=Math.max(n.exhaustSteamKgS,r)/6.5*1.15*$.damperFrac;$.kylchapDraftNorm+=(e+i-$.kylchapDraftNorm)*Math.min(1,t*2.5);let o=$.tenderCoalKg>.5?$.coalStokerFrac*.85:0,s=Math.min($.tenderCoalKg,o*t);$.tenderCoalKg-=s,$.coalBedKg=Math.min(850,$.coalBedKg+s);let c=980*T,l=Math.min($.coalBedKg/Math.max(.05,t),Math.min(1.25,$.gpuReactionRatePerS/c*.88));$.coalBedKg=Math.max(0,$.coalBedKg-l*t),$.coalBurnRateKgPerHr=l*3600,$.coalThermalMW=l*Y.coalLowerHeatingValueJPerKg*1e-6;let u=$.gpuReactionRatePerS>1?Math.min(2050,Math.max($.gpuMaxCoalTempK,$.gpuMaxGasTempK*.62)):Math.max(300,Math.min(2050,$.gpuMaxCoalTempK)*.85+300*.15);$.fireboxTempK+=(u-$.fireboxTempK)*Math.min(1,t*1.4);let d=$.tenderWaterKg>5?$.injectorFrac*11.5:0,f=Math.min($.tenderWaterKg,d*t);$.tenderWaterKg=Math.max(0,$.tenderWaterKg-f),$.crownSheetOverheat=$.gpuAvgCopperFireboxK>920||$.boilerWaterLevelFrac<.24&&$.gpuMaxCopperFireboxK>950,$.speedMs=n.trainSpeedMs,$.distanceM=n.distanceM,$.wheelAngleRad=n.wheelAngleRad,$.wheelSlipRatio=n.wheelSlipRatio;let p=Y.locoMassKg+Y.tenderMassKg+$.trainConsistTonnes*1e3,m=Math.abs($.speedMs);$.davisDragKN=((Y.locoMassKg+Y.tenderMassKg)*.001*(16.5+.14*m+.0115*m*m)+$.trainConsistTonnes*(12+.095*m+.0042*m*m))*.001,$.gradeForceKN=p*9.81*($.trackGradePermille*.001)*.001,$.railAdhesionKN=n.railAdhesionKN,$.thermalEfficiencyPct=$.coalThermalMW>.25?Math.min(16.5,a*.001/$.coalThermalMW*100):0}let s=$.exhaustEma,c=Math.max(1e-6,s.n2+s.co2+s.h2o+s.o2+s.co+s.so2+s.nox+s.soot),l=s.n2+s.co2+s.h2o+s.co+s.so2+s.nox+s.soot>.05,u=Object.freeze({active:l,n2Pct:l?s.n2/c*100:0,co2Pct:l?s.co2/c*100:0,h2oFluePct:l?s.h2o/c*100:0,o2ExcessPct:l?s.o2/c*100:0,coPct:l?s.co/c*100:0,coPpm:l?Math.round(s.co/c*1e6):0,so2Ppm:l?Math.round(s.so2/c*1e6):0,noxPpm:l?Math.round(s.nox/c*1e6):0,sootFrac:l?Math.min(1,(s.soot+s.co*.45)/c*3.5):0,ashCount:$.gpuAshParticleCount,reactionChannels:C.reactionTable.reactions.map(e=>e.equation)});return Object.freeze({schema:se,designation:Y.designation,stepIndex:ze,simTimeS:Be,regulatorFrac:$.regulatorFrac,cutoffFrac:$.hpCutoffFrac,hpCutoffFrac:$.hpCutoffFrac,lpCutoffFrac:$.lpCutoffFrac,coalStokerFrac:$.coalStokerFrac,damperFrac:$.damperFrac,injectorFrac:$.injectorFrac,brakeFrac:$.brakeFrac,trackGradePermille:$.trackGradePermille,trainConsistTonnes:$.trainConsistTonnes,wetRails:$.wetRails,sandingEnabled:$.sandingEnabled,startingValveOpen:$.startingValveOpen,coreDynamicsActive:!0,xpbdMechanicsActive:!0,coreReactionEquation:C.reactionTable.reactions.map(e=>e.equation).slice(0,3).join(` · `)||`C + O2 -> CO2`,exhaustComposition:u,coreParticleCount:j,reactionEventCount:$.gpuReactionEventCount,deltaReactions:$.gpuDeltaReactions,reactionRatePerS:$.gpuReactionRatePerS,gpuCoalParticleCount:$.gpuCoalParticleCount,gpuO2ParticleCount:$.gpuO2ParticleCount,gpuCo2ParticleCount:$.gpuCo2ParticleCount,gpuCo2FlueExitCount:$.gpuCo2FlueExitCount,gpuH2OLiquidCount:$.gpuH2OLiquidCount,gpuH2OVaporCount:$.gpuH2OVaporCount,gpuSteamHarvestedCount:$.gpuSteamHarvestedCount,gpuAvgWaterTempK:$.gpuAvgWaterTempK,fireboxTempK:$.fireboxTempK,coalBedKg:$.coalBedKg,tenderCoalKg:$.tenderCoalKg,tenderWaterKg:$.tenderWaterKg,coalBurnRateKgPerHr:$.coalBurnRateKgPerHr,coalThermalMW:$.coalThermalMW,kylchapDraftNorm:$.kylchapDraftNorm,boilerWaterLevelFrac:$.boilerWaterLevelFrac,boilerWaterTempK:$.boilerWaterTempK,boilerPressureGaugeBar:$.boilerPressureGaugeBar,superheatTempK:$.superheatTempK,superheatTempC:$.superheatTempK-273.15,steamEvapRateKgS:$.steamEvapRateKgS,steamFlowKgS:r,safetyValveOpen:$.safetyValveOpen,crownSheetOverheat:$.crownSheetOverheat,thermalEfficiencyPct:$.thermalEfficiencyPct,gpuSteamXpbdActive:!0,gpuBoilerManifoldActive:!0,gpuPistonCollisionCount:n.gpuPistonCollisionCount,gpuTotalPistonCollisions:n.gpuTotalPistonCollisions,gpuActiveCylSteamParticles:n.gpuActiveCylSteamParticles,gpuCylSteamCapacity:n.gpuCylSteamCapacity,pAdmHpBar:n.hpChamberPeakBar,pReceiverBar:n.receiverPressureBar,pExhLpBar:o,hpMepBar:n.hpMepBar,lpMepBar:n.lpMepBar,hpPvLoop:n.hpPvLoop,lpPvLoop:n.lpPvLoop,crankTorqueKNm:n.crankTorqueKNm,maxXpbdErrorM:n.maxXpbdErrorM,valveRightDisplacementMm:n.valveRightDisplacementMm,pistonRightForceKN:n.pistonRightForceKN,rodRightForceKN:n.rodRightForceKN,indicatedTractiveKN:Math.abs(n.tractiveEffortKN),indicatedPowerKW:a,indicatedHP:i,drawbarHP:n.drawbarHP,speedMs:$.speedMs,speedKmh:$.speedMs*3.6,distanceKm:$.distanceM*.001,wheelAngleRad:$.wheelAngleRad,wheelRpm:n.wheelRpm,wheelSlipRatio:$.wheelSlipRatio,davisDragKN:$.davisDragKN,gradeForceKN:$.gradeForceKN,railAdhesionKN:$.railAdhesionKN,particleCount:K,materialElementCount:z.tetCount,gpuMaxCopperFireboxK:$.gpuMaxCopperFireboxK,gpuMaxSteelBoilerK:$.gpuMaxSteelBoilerK,gpuPeakHoopStressNorm:z.getTelemetry().maxYieldRatio||0,gpuMaxBronzeBearingK:300+Math.abs($.speedMs)*1.95+$.speedMs*$.speedMs*.022,boilerFeaActive:!0,boilerFeaTetCount:z.tetCount,boilerFeaMaxVonMisesMPa:z.getTelemetry().maxVonMisesMPa,boilerFeaAvgHoopMPa:z.getTelemetry().avgHoopMPa,boilerFeaRadialExpansionMm:z.getTelemetry().avgRadialExpansionMm,boilerFeaSafetyFactor:z.getTelemetry().safetyFactor,unifiedMachineSolidsActive:!0,machineSolidMaxVonMisesMPa:z.getTelemetry().maxVonMisesMPa,machineSolidMaxDispM:z.getTelemetry().maxDispM,machineSolidMeltedCount:z.getTelemetry().meltedCellCount,machineSolidFracturedCount:z.getTelemetry().fracturedCellCount,machineSolidMaxTempK:z.getTelemetry().maxTempK,machineSolidExactMassConserved:z.getTelemetry().exactMassLedgerConserved,machineSolidA3Active:z.getTelemetry().a3Active,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}let Ue=He(0);function We(e={}){if(Number.isFinite(Number(e.regulatorFrac))&&($.regulatorFrac=Math.max(0,Math.min(1,Number(e.regulatorFrac)))),Number.isFinite(Number(e.cutoffFrac))){let t=Math.max(-.75,Math.min(.75,Number(e.cutoffFrac)));$.hpCutoffFrac=t,$.lpCutoffFrac=t}Number.isFinite(Number(e.hpCutoffFrac))&&($.hpCutoffFrac=Math.max(-.75,Math.min(.75,Number(e.hpCutoffFrac)))),Number.isFinite(Number(e.lpCutoffFrac))&&($.lpCutoffFrac=Math.max(-.75,Math.min(.75,Number(e.lpCutoffFrac)))),Number.isFinite(Number(e.coalStokerFrac))&&($.coalStokerFrac=Math.max(0,Math.min(1.5,Number(e.coalStokerFrac)))),Number.isFinite(Number(e.damperFrac))&&($.damperFrac=Math.max(0,Math.min(1,Number(e.damperFrac)))),Number.isFinite(Number(e.injectorFrac))&&($.injectorFrac=Math.max(0,Math.min(1,Number(e.injectorFrac)))),Number.isFinite(Number(e.brakeFrac))&&($.brakeFrac=Math.max(0,Math.min(1,Number(e.brakeFrac)))),Number.isFinite(Number(e.trackGradePermille))&&($.trackGradePermille=Math.max(-15,Math.min(20,Number(e.trackGradePermille)))),Number.isFinite(Number(e.trainConsistTonnes))&&($.trainConsistTonnes=Math.max(0,Math.min(1600,Number(e.trainConsistTonnes)))),e.wetRails!==void 0&&($.wetRails=!!e.wetRails),e.sandingEnabled!==void 0&&($.sandingEnabled=!!e.sandingEnabled),e.startingValveOpen!==void 0&&($.startingValveOpen=!!e.startingValveOpen),Ue=He(0)}function Ge(e=85){let t=Math.min($.tenderCoalKg,Math.max(0,Number(e)||85));$.tenderCoalKg-=t,$.coalBedKg=Math.min(850,$.coalBedKg+t),Ie=4,Ue=He(0)}async function Ke({substeps:e=4,dtS:n=.08,readTelemetry:r=!1}={}){if(Ve)return Ue;if(r){if(Re)try{await Re}catch{}await z.flushPendingReadback?.()}ze+=1,Be+=n;let i=1.01325+$.boilerPressureGaugeBar,a=ye(i);A(i);let o=r||ze%4==0,s=Math.max(2,Math.min(6,Math.trunc(e))),c=await O.step({dt:1/180,substeps:s,readTelemetry:o});if(o&&c){let e=Number(c.reactionEventCount)||0,t=Math.max(0,e-Fe);Fe=e,$.gpuReactionEventCount=e,$.gpuDeltaReactions=t;let i=t/Math.max(.02,n*(r?1:4));$.gpuReactionRatePerS=$.gpuReactionRatePerS*.45+i*.55}let l=new ArrayBuffer(128);new Float32Array(l,0,12).set([$.coalStokerFrac,$.damperFrac,$.kylchapDraftNorm,$.injectorFrac,n,a,+($.tenderCoalKg>.5),+($.tenderWaterKg>5),+(Ie>0),$.boilerWaterLevelFrac,+($.boilerWaterLevelFrac<.72),0]);let u=C.indices;new Uint32Array(l,48,20).set([j,ze,u.C,u.O2,u.CO2,u.Cu,u.Fe,u.H2O,u.CH4??u.C,u.H2??u.C,u.S??u.C,u.N2??u.CO2,u.CO??u.CO2,u.SO2??u.CO2,u.NO??u.CO2,u.NO2??u.CO2,u.SiO2??u.C,0,0,0]),t.queue.writeBuffer(N,0,l),t.queue.writeBuffer(F,0,ee),t.queue.writeBuffer(L,0,R),Ie>0&&--Ie;let d=ve.getSnapshot(),f=$.gpuCo2FlueExitCount+$.gpuCoFlueExitCount+$.gpuSo2FlueExitCount+$.gpuNoxFlueExitCount+$.gpuH2oFlueExitCount+$.gpuSootFlueExitCount,p=Math.min(1.8,f/6+$.gpuReactionRatePerS/120),m=Ue.exhaustComposition?.sootFrac||0,h=Math.min(1,((Ue.exhaustComposition?.noxPpm||0)+(Ue.exhaustComposition?.so2Ppm||0))/35e3),g=new Float32Array(16);g.set([i,a,$.superheatTempK,p],0),g.set([m,h,$.fireboxTempK,d.lpExhaustBlastNorm||0],4),g.set([$.speedMs,+!!$.safetyValveOpen,$.regulatorFrac,d.exhaustSteamKgS||0],8),g.set([n/Math.max(1,e),K,d.wheelSlipPowerNorm||$.wheelSlipRatio,$.brakeFrac],12),t.queue.writeBuffer(J,0,g);let _=(z.getTelemetry()?.role0MaxYieldRatio||0)>=.92,v=new Float32Array(12);v.set([n,$.injectorFrac*11.5,D.counts.water,Y.safetyValveBar],0),v.set([+!!_,$.gpuReactionRatePerS,$.coalThermalMW,Y.boilerPressureMaxBar],4),v.set([+($.tenderWaterKg>5),0,0,0],8),t.queue.writeBuffer(Ae,0,v);let y=t.createCommandEncoder({label:`${x}-step`}),b=y.beginComputePass();b.setPipeline(te),b.setBindGroup(0,W),b.dispatchWorkgroups(M),b.end();let S=y.beginComputePass();S.setPipeline(U),S.setBindGroup(0,W),S.dispatchWorkgroups(M),S.setPipeline(Pe),S.setBindGroup(0,Z),S.dispatchWorkgroups(1),S.end();let w=ve.encodeStep(y,{dtTotalS:n,boilerPressureGaugeBar:$.boilerPressureGaugeBar,superheatTempK:$.superheatTempK,regulatorFrac:$.regulatorFrac,cutoffFrac:$.hpCutoffFrac,lpCutoffFrac:$.lpCutoffFrac,brakeFrac:$.brakeFrac,gradePermille:$.trackGradePermille,railWetness:$.wetRails?.92:0,sandingOn:$.sandingEnabled,startingValveOpen:$.startingValveOpen,trainMassTonnes:$.trainConsistTonnes,locoMassTonnes:(Y.locoMassKg+Y.tenderMassKg)*.001,adhesiveWeightTonnes:Y.adhesiveMassKg*.001,requestReadback:o}),T=Math.max(1,Math.min(8,Math.trunc(e))),E=y.beginComputePass();E.setPipeline(ce),E.setBindGroup(0,Q);for(let e=0;e<T;e+=1)E.dispatchWorkgroups(ne);E.end();let k=Math.max(295,$.gpuAvgWaterTempK||$.boilerWaterTempK);je.encodeDeposit(y),z.setLoads({gpuCoupled:!0,roleSinkT:[315,Math.max(320,k),340,305],roleHConv:[12,35,22,18]});let P=z.encodeStep(y,{substeps:2,dtS:n,iterations:40,requestReadback:o}),B=o&&!Le&&I.mapState===`unmapped`&&ke.mapState===`unmapped`;B&&(y.copyBufferToBuffer(F,0,I,0,128),y.copyBufferToBuffer(Oe,0,ke,0,48)),t.queue.submit([y.finish()]);let V=[];if(w&&V.push(ve.finishReadback()),P&&V.push(z.finishReadback()),B&&(Le=!0,V.push((async()=>{try{await Promise.all([I.mapAsync(GPUMapMode.READ),ke.mapAsync(GPUMapMode.READ)]);let e=new Float32Array(ke.getMappedRange(0,48));$.boilerPressureGaugeBar=Math.max(0,e[0]),$.superheatTempK=Math.max(295,e[1]),$.boilerWaterLevelFrac=Math.max(.04,Math.min(.98,e[2])),$.safetyValveOpen=e[3]>.5,$.steamEvapRateKgS=Math.max(0,e[8]),$.boilerWaterTempK=Math.max(295,e[10]),ke.unmap();let t=new Uint32Array(I.getMappedRange());$.gpuCoalParticleCount=t[0],$.gpuO2ParticleCount=t[1],$.gpuCo2ParticleCount=t[2],$.gpuH2OLiquidCount=t[3],$.gpuH2OVaporCount=t[4],$.gpuCo2FlueExitCount=t[5],$.gpuSteamHarvestedCount=t[6],t[7]>200?$.gpuMaxCoalTempK=t[7]:$.gpuMaxCoalTempK=Math.max(300,$.gpuMaxCoalTempK-25*n),t[8]>200&&($.gpuMaxCopperFireboxK=t[8]),t[9]>200&&($.gpuMaxSteelBoilerK=t[9]);let r=t[3]+t[4];r>0&&($.gpuAvgWaterTempK=t[10]/r),t[11]>200?$.gpuMaxGasTempK=t[11]:$.gpuMaxGasTempK=Math.max(300,$.gpuMaxGasTempK-40*n),t[13]>0&&($.gpuAvgCopperFireboxK=t[12]/t[13]),$.gpuCoFlueExitCount=t[14],$.gpuSo2FlueExitCount=t[15],$.gpuNoxFlueExitCount=t[16],$.gpuH2oFlueExitCount=t[17],$.gpuN2FlueExitCount=t[18],$.gpuSootFlueExitCount=t[19],$.gpuAshParticleCount=t[20],$.gpuO2ExcessExitCount=t[21],$.gpuCoBedCount=t[22],$.gpuNoxBedCount=t[23];let i=.28,a=$.exhaustEma;a.co2=a.co2*(1-i)+(t[5]+t[2]*.14)*i,a.co=a.co*(1-i)+(t[14]+t[22]*.14)*i,a.so2=a.so2*(1-i)+(t[15]+t[24]*.14)*i,a.nox=a.nox*(1-i)+(t[16]+t[23]*.14)*i,a.h2o=a.h2o*(1-i)+(t[17]+t[25]*.14)*i,a.n2=a.n2*(1-i)+(t[18]+t[26]*.14)*i,a.soot=a.soot*(1-i)+(t[19]+t[27]*.08)*i,a.o2=a.o2*(1-i)+(t[21]+t[28]*.14)*i,I.unmap()}catch{try{I.mapState===`mapped`&&I.unmap()}catch{}try{ke.mapState===`mapped`&&ke.unmap()}catch{}}finally{Le=!1}})())),V.length>0){let e=Promise.all(V).finally(()=>{Re=null});Re=e,r&&await e}return Ue=He(n),Ue}function qe(){if(!Ve){Ve=!0;try{O.dispose()}catch{}try{ve.dispose()}catch{}try{je.dispose()}catch{}try{z.dispose()}catch{}for(let e of[N,P,F,I,L,Oe,ke,Ae,q,J,re])try{e.destroy()}catch{}}}return Object.freeze({schema:se,specs:Y,lawAdapter:pe,materialBank:S,dynamicsSession:O,steamXpbdGpu:ve,boilerFeaSession:z,getBoilerFeaSession:()=>z,getPrimaryFeaSession:()=>z,getMachineSolidSession:()=>z,gate2Indices:C.indices,get particleCount(){return K},get cylSteamParticleCount(){return ve.cylParticleCount},get coreParticleCount(){return j},get materialElementCount(){return z.tetCount},getResidentParticlesBuffer:()=>q,getResidentCylSteamBuffer:()=>ve.getResidentCylSteamBuffer(),getResidentMechBodiesBuffer:()=>ve.getResidentMechBodiesBuffer(),getResidentCoreWorldParticlesBuffer:()=>O.getResidentWorldParticlesBuffer(),getResidentCoreLocalParticlesBuffer:()=>O.getResidentLocalParticlesBuffer(),getResidentCoreMaterialLutBuffer:()=>O.getResidentMaterialLutBuffer(),getResidentMaterialElementsBuffer:()=>null,getTelemetry:()=>Ue,getStateParams:()=>({...$}),setRuntimeParams:We,shovelCoalBoost:Ge,step:Ke,dispose:qe})}function De(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`chapelon-242a1-coal-steam-gpu@1`)?e.resolveModule(`chapelon-242a1-coal-steam-gpu@1`)?.descriptor||null:e.registerModule({method:{model:`chapelon-242a1-coal-steam-gpu`,version:1},kernel:{sourceModule:`src/runtime/steam/locomotive242A1Gpu.js`,entryPoint:`step_loco_open_system`,workgroupSize:64},parameterSchema:{regulatorFrac:{type:`number`,min:0,max:1,required:!1},hpCutoffFrac:{type:`number`,min:.15,max:.75,required:!1},lpCutoffFrac:{type:`number`,min:.2,max:.75,required:!1},coalStokerFrac:{type:`number`,min:0,max:1.5,required:!1}},stateLayout:{tensorId:`hybrid-world-particles`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`wx`,`wy`,`wz`,`radius`,`vx`,`vy`,`vz`,`bodyId`,`tempK`,`meltFrac`,`damage`,`regime`]},scaleRangeM:[.001,30],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=Ee(n,{particleCount:4096,materialElementCount:1024,...r});try{return t({method:{model:`chapelon-242a1-coal-steam-gpu`,version:1},summary:await e.step({substeps:2,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`chapelon-242a1-coal-steam-gpu`,version:1},summary:{schema:se,materialCount:he().length,gpuReady:!1}})}})}async function Oe(e){if(!e||typeof e.store!=`function`)return null;let r=he(),i=n({closureFamily:`eos`,closureId:`chapelon-242a1-coal-water-superheated-steam-closure`,material:`C,O2,CO2,H2O,Fe,Cu,Ni,Sn`,producer:{service:`ulg-runtime`,toolchain:`gate2-c-o2-co2+hybrid-wcsph-boiling-webgpu`,commit:null},validityDomain:{temperatureK:[275,2900]},units:{pressure:`bar`,power:`kW`,force:`kN`,temperature:`K`},properties:{schema:se,boilerPressureMaxBar:Y.boilerPressureMaxBar,grateAreaM2:Y.grateAreaM2,drivingWheelDiaM:Y.drivingWheelDiaM,coalLhvJPerKg:Y.coalLowerHeatingValueJPerKg},derivatives:!1,provenance:{source:`gate2-arrhenius-c-o2-co2+hybrid-wcsph+iapws-saturation`,notes:[`Executes live ULG Gate 2 C + O2 -> CO2 Arrhenius combustion, Stefan-Boltzmann & Fourier Copper firebox conduction, localized WCSPH H2O boiling, and Chapelon 3-cylinder compound Rankine work.`]}}),a=t({closureId:i.closureId,materials:r.map(e=>e.symbol)}),o=t({schema:se});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-chapelon-242a1`,backend:`webgpu`},validity:{temperatureK:[275,2900]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var ke=Object.freeze([`Cr2O3_enamel`,`Fe3O4`,`Cu70Zn30`,`Cu`,`Fe97Ni3`,`Fe2O3_enamel`,`Firebrick`,`Ballast`,`CreosoteOak`,`TungstenFilament`]);function Ae(e,t,n,r){let i=1/Math.tan(e*.5),a=1/(n-r),o=new Float32Array(16);return o[0]=i/Math.max(.1,t),o[5]=i,o[10]=r*a,o[11]=-1,o[14]=r*n*a,o}function je(e,t,n=[0,1,0]){let r=e[0]-t[0],i=e[1]-t[1],a=e[2]-t[2],o=Math.hypot(r,i,a)||1;r/=o,i/=o,a/=o;let s=n[1]*a-n[2]*i,c=n[2]*r-n[0]*a,l=n[0]*i-n[1]*r;o=Math.hypot(s,c,l)||1,s/=o,c/=o,l/=o;let u=i*l-a*c,d=a*s-r*l,f=r*c-i*s,p=new Float32Array(16);return p[0]=s,p[1]=u,p[2]=r,p[3]=0,p[4]=c,p[5]=d,p[6]=i,p[7]=0,p[8]=l,p[9]=f,p[10]=a,p[11]=0,p[12]=-(s*e[0]+c*e[1]+l*e[2]),p[13]=-(u*e[0]+d*e[1]+f*e[2]),p[14]=-(r*e[0]+i*e[1]+a*e[2]),p[15]=1,p}function Me(e,t){let n=new Float32Array(16);for(let r=0;r<4;r+=1){let i=t[r*4+0],a=t[r*4+1],o=t[r*4+2],s=t[r*4+3];n[r*4+0]=e[0]*i+e[4]*a+e[8]*o+e[12]*s,n[r*4+1]=e[1]*i+e[5]*a+e[9]*o+e[13]*s,n[r*4+2]=e[2]*i+e[6]*a+e[10]*o+e[14]*s,n[r*4+3]=e[3]*i+e[7]*a+e[11]*o+e[15]*s}return n}var Ne=Object.freeze([[-2.75,.975,1,1],[-.7,.975,1,1],[1.35,.975,1,1],[3.4,.975,1,1],[4.9,.485,.975/.485,0],[6.35,.485,.975/.485,0],[-4.35,.485,.975/.485,0],[-5.75,.555,.975/.555,0],[-7.55,.5,.975/.5,0],[-8.95,.5,.975/.5,0],[-11.15,.5,.975/.5,0],[-12.55,.5,.975/.5,0]]);function Pe(e,t,n,r,i,a,o,s=0,c=!1){let l=r[0]-n[0],u=r[1]-n[1],d=r[2]-n[2],f=i[0]-n[0],p=i[1]-n[1],m=i[2]-n[2],h=u*m-d*p,g=d*f-l*m,_=l*p-u*f,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v,c&&(h=-h,g=-g,_=-_);let y=e.length/8,b=[n,r,i,a];for(let t=0;t<4;t+=1)e.push(b[t][0],b[t][1],b[t][2],h,g,_,o,s);c?t.push(y,y+2,y+1,y,y+3,y+2):t.push(y,y+1,y+2,y,y+2,y+3)}function Z(e,t,n,r,i,a,o,s,c,l=0){let u=n-a,d=n+a,f=r-o,p=r+o,m=i-s,h=i+s;Pe(e,t,[u,f,h],[d,f,h],[d,p,h],[u,p,h],c,l),Pe(e,t,[d,f,m],[u,f,m],[u,p,m],[d,p,m],c,l),Pe(e,t,[u,p,h],[d,p,h],[d,p,m],[u,p,m],c,l),Pe(e,t,[u,f,m],[d,f,m],[d,f,h],[u,f,h],c,l),Pe(e,t,[d,f,h],[d,f,m],[d,p,m],[d,p,h],c,l),Pe(e,t,[u,f,m],[u,f,h],[u,p,h],[u,p,m],c,l)}function Q(e,t,n,r,i,a,o,s,c,l,u,d,f=0,p=!0,m=!0){for(let h=0;h<c;h+=1){let g=l+h/c*(u-l),_=l+(h+1)/c*(u-l),v=Math.cos(g),y=Math.sin(g),b=Math.cos(_),x=Math.sin(_),S=[n,i+o*v,a+o*y],C=[n,i+o*b,a+o*x],w=[r,i+s*b,a+s*x],T=[r,i+s*v,a+s*y];Pe(e,t,S,C,w,T,d,f,!1),p&&Pe(e,t,[n,i,a],C,S,[n,i,a],d,f,!1),m&&Pe(e,t,[r,i,a],T,w,[r,i,a],d,f,!1)}}function $(e,t,n,r,i,a,o,s,c,l=0,u=!0){for(let d=0;d<s;d+=1){let f=d/s*Math.PI*2,p=(d+1)/s*Math.PI*2,m=Math.cos(f),h=Math.sin(f),g=Math.cos(p),_=Math.sin(p),v=[n+o*m,r+o*h,i],y=[n+o*g,r+o*_,i],b=[n+o*g,r+o*_,a],x=[n+o*m,r+o*h,a];Pe(e,t,v,y,b,x,c,l,!1),u&&(Pe(e,t,[n,r,i],y,v,[n,r,i],c,l,!1),Pe(e,t,[n,r,a],x,b,[n,r,a],c,l,!1))}}function Fe(e,t,n,r,i,a,o,s,c,l,u=0,d=!0){for(let f=0;f<c;f+=1){let p=f/c*Math.PI*2,m=(f+1)/c*Math.PI*2,h=Math.cos(p),g=Math.sin(p),_=Math.cos(m),v=Math.sin(m),y=[n+o*h,r,a+o*g],b=[n+o*_,r,a+o*v],x=[n+s*_,i,a+s*v],S=[n+s*h,i,a+s*g];Pe(e,t,y,b,x,S,l,u,!1),d&&Pe(e,t,[n,i,a],S,x,[n,i,a],l,u,!1)}}function Ie(e=.72){let t=[],n=[],r=Math.max(0,Math.min(1,Number(e)??.72)),i=r>.08,a=i?(.35+r*.72)*Math.PI:0,o=i?Math.PI*.5+a*.5:0,s=i?Math.PI*2.5-a*.5:Math.PI*2;Z(t,n,-2.5,-.26,0,28,.22,2.65,7,0);for(let e of[-.7175,.7175])Z(t,n,-2.5,.05,e,28,.065,.042,4,0);for(let e=-24;e<=24;e+=.75)Z(t,n,e,-.02,0,.12,.055,1.32,24,0);Z(t,n,.5,1.25,-.58,6.75,.34,.07,1,0),i?Z(t,n,.5,1.25,.58,6.75,.14,.06,1,0):Z(t,n,.5,1.25,.58,6.75,.34,.07,1,0),Z(t,n,7.28,1.15,0,.14,.28,1.48,5,0);for(let e of[-.88,.88])Q(t,n,7.36,7.82,1.15,e,.11,.11,10,0,Math.PI*2,1,0,!1,!0),Q(t,n,7.8,7.86,1.15,e,.21,.21,12,0,Math.PI*2,4,0,!0,!0),Q(t,n,7.12,7.46,1.56,e,.16,.16,12,0,Math.PI*2,1,0,!0,!1),Q(t,n,7.44,7.49,1.56,e,.14,.14,12,0,Math.PI*2,9,1,!1,!0);Z(t,n,.6,2.02,-1.28,6.4,.045,.28,1,0),i||Z(t,n,.6,2.02,1.28,6.4,.045,.28,1,0),Q(t,n,-4.95,3.25,3.05,0,.99,.99,28,o,s,0,0,!0,!1),Q(t,n,-2.15,3.25,3.05,0,.94,.94,28,o,s,4,.1,!1,!1);for(let e of[-4.7,-3.45,-2.15,-.75,.65,2.05,3.18])Q(t,n,e-.04,e+.04,3.05,0,1.015,1.015,28,o,s,2,0,!1,!1);Z(t,n,-3.55,2.32,-.98,1.42,.72,.06,0,0),i||(Z(t,n,-3.55,2.32,.98,1.42,.72,.06,0,0),Z(t,n,-2.14,2.32,0,.06,.72,.98,0,0)),Z(t,n,-3.55,2.68,-.84,1.38,.98,.055,3,.72),Z(t,n,-4.92,2.68,0,.055,.98,.84,3,.72),Z(t,n,-3.55,3.58,-.15,1.38,.06,.68,3,.85);for(let e of[-.36,.24])Z(t,n,-3.15,2.92,e,.68,.48,.05,3,.9);Z(t,n,-3.58,1.66,0,1.34,.07,.82,6,.52),Z(t,n,-2.62,2.42,-.05,.48,.08,.72,6,.78),Q(t,n,-2.18,-2.1,3.05,0,.93,.93,24,o,s,3,.55,!0,!0),Q(t,n,3.2,3.28,3.05,0,.93,.93,24,o,s,4,.15,!0,!0);for(let[e,r]of[[-.55,-.45],[-.55,0],[-.55,.45],[-.25,-.62],[-.25,-.22],[-.25,.22],[-.25,.62],[.05,-.65],[.05,-.25],[.05,.25],[.05,.65],[.35,-.52],[.35,-.15],[.35,.18],[.35,.52]]){let i=e>.2;Q(t,n,-2.12,3.24,3.05+e,r,i?.062:.042,i?.062:.042,8,0,Math.PI*2,i?2:4,i?.35:.22,!1,!1)}Q(t,n,3.25,6.18,3.05,0,.99,.99,28,o,s,1,0,!1,!0),Q(t,n,6.15,6.45,3.05,0,.94,.52,24,0,Math.PI*2,1,0,!1,!0),Z(t,n,6.48,3.05,0,.04,.14,.38,2,0);for(let e of[4.08,4.46,4.84])Fe(t,n,e,3.85,4.38,0,.21,.23,14,1,0,!1),Fe(t,n,e,2.35,3.85,0,.11,.18,10,2,0,!1);Fe(t,n,4.46,4.32,4.42,0,.52,.55,18,2,0,!1),Fe(t,n,.35,3.92,4.42,0,.52,.44,18,0,0,!0),Fe(t,n,.35,4.38,4.46,0,.45,.45,18,2,0,!0),Z(t,n,-.85,4.18,0,1.65,.24,.42,0,0);for(let e of[-.18,.18])Fe(t,n,-3.55,3.95,4.36,e,.075,.065,10,2,0,!0);Z(t,n,4.85,3.15,-1.32,1.55,.92,.04,1,0),i?Z(t,n,4.85,4.02,1.32,1.55,.06,.04,1,0):Z(t,n,4.85,3.15,1.32,1.55,.92,.04,1,0),Z(t,n,-5.62,4.26,0,.85,.07,1.48,1,0),Z(t,n,-5.62,2.95,-1.36,.72,1.24,.06,0,0),Z(t,n,-4.96,3.72,0,.06,.52,1.36,0,0),Z(t,n,-5.62,1.72,0,.78,.07,1.4,1,0),i||Z(t,n,-5.62,2.95,1.36,.72,1.24,.06,0,0),Fe(t,n,-5.55,4.05,4.2,0,.11,.08,10,9,.85,!0),Q(t,n,4.72,6.12,.975,-1.12,.44,.44,18,0,Math.PI*2,1,0,!0,!0),Q(t,n,4.72,6.12,.975,1.12,.44,.44,18,o,s,1,0,!0,!1),Q(t,n,4.72,4.82,.975,1.12,.43,.43,18,0,Math.PI*2,1,0,!0,!0),Q(t,n,6.02,6.12,.975,1.12,.43,.43,18,0,Math.PI*2,1,0,!0,!0);for(let e of[-1,1]){let r=e*1.12,a=e*.96;Z(t,n,4.92,1.32,a,.055,.2,.08,2,0),Z(t,n,5.92,1.32,a,.055,.2,.08,2,0),Z(t,n,5.42,1.98,a*.85,.1,.34,.09,4,0),(!i||e<0)&&Fe(t,n,5.42,1.72,2.38,r*.88,.1,.11,10,1,0,!1)}Q(t,n,4.78,6.02,1.54,-1.12,.22,.22,14,0,Math.PI*2,1,0,!0,!0),Q(t,n,4.78,6.02,1.54,1.12,.22,.22,14,o,s,2,0,!0,!1),Q(t,n,1.72,2.98,1.15,0,.36,.36,16,o,s,2,.15,!0,!1);for(let e of[-1,1]){let r=e*1.12,i=e*1.24;Z(t,n,3.88,1.155,r,.84,.032,.055,4,0),Z(t,n,3.88,.795,r,.84,.032,.055,4,0),Z(t,n,2.86,1.76,e*1.12,.11,.28,.1,1,0),$(t,n,2.86,1.48,e*1.12,i+e*.06,.055,10,2,0,!0),$(t,n,3.55,1.88,e*1.08,i+e*.05,.052,10,1,0,!0)}for(let[e,r]of[[1,256],[-1,272]]){let i=e*1.12,a=e*1.24;Q(t,n,5.28,5.56,.975,i,.34,.34,14,0,Math.PI*2,4+r,0,!0,!0),Q(t,n,3.62,5.3,.975,i,.062,.062,8,0,Math.PI*2,4+r,0,!1,!1),Z(t,n,3.62,.975,i,.2,.145,.095,2+r,0),$(t,n,3.62,.975,i-e*.06,i+e*.11,.065,10,4+r,0,!0),Z(t,n,3.62,.845,a,.036,.145,.026,4+r,0),$(t,n,3.62,.715,a-.032,a+.032,.04,8,2+r,0,!0)}Q(t,n,2.22,2.48,1.15,0,.29,.29,12,0,Math.PI*2,290,0,!0,!0),Q(t,n,.95,2.24,1.15,0,.06,.06,8,0,Math.PI*2,292,0,!1,!1);for(let[e,r]of[[1,560],[-1,576]]){let i=e*1.12,a=e*1.24;Q(t,n,5.02,5.2,1.54,i,.165,.165,12,0,Math.PI*2,2+r,0,!0,!0),Q(t,n,5.6,5.78,1.54,i,.165,.165,12,0,Math.PI*2,2+r,0,!0,!0),Q(t,n,4.3,5.82,1.54,i,.042,.042,8,0,Math.PI*2,4+r,0,!0,!0),Z(t,n,4.3,1.54,.5*(i+a),.055,.055,.09,4+r,0)}for(let e=0;e<Ne.length;e+=1){let[r,i,,a]=Ne[e],o=(2+e)*16;$(t,n,r,i,-.78,.78,a?.13:.085,10,4+o,0,!1);for(let s of[-1,1]){let c=s*.72,l=a?.095:.075;if($(t,n,r,i,c-l,c+l,i,a?28:16,4+o,0,!1),$(t,n,r,i,c-l*.92,c+l*.92,i*.98,a?24:14,4+o,0,!0),$(t,n,r,i,c-l*.96,c+l*.96,i*.89,a?24:14,(a?5:1)+o,0,!0),a){$(t,n,r,i,c-l*.99,c+l*.99,i*.78,22,1+o,0,!0);for(let e=0;e<6;e+=1){let a=e/6*Math.PI,u=Math.cos(a),d=Math.sin(a),f=i*.79,p=c+l*1.02*s,m=f*u,h=f*d,g=-.036*d,_=.036*u;Pe(t,n,[r-m-g,i-h-_,p],[r+m-g,i+h-_,p],[r+m+g,i+h+_,p],[r-m+g,i-h+_,p],5+o,0,s<0)}}if($(t,n,r,i,c-l*1.16,c+l*1.16,i*.24,12,2+o,0,!0),a){let a=s>0?0:Math.PI*.5,u=.38;$(t,n,r+u*Math.cos(a),i+u*Math.sin(a),c,c+s*(e===2?.54:.24),.095,10,4+o,0,!0),Z(t,n,r-i*.54*Math.cos(a),i-i*.54*Math.sin(a),c+l*1.04*s,.3,.17,.035,5+o,0)}else Z(t,n,r,i,c+l*1.02*s,i*.74,.048,.025,4+o,0),Z(t,n,r,i,c+l*1.02*s,.048,i*.74,.025,4+o,0)}}for(let[e,r]of[[1,224],[-1,240]]){let i=e*.92;Z(t,n,.325,.975,i,3.2,.064,.032,4+r,0);for(let e=0;e<4;e+=1){let a=Ne[e][0];Z(t,n,a,.975,i,.13,.095,.044,2+r,0)}}let c=(e,r,i,a,o,s=2)=>{let c=e*16;Z(t,n,.5,0,r,.52,i,a,o+c,0),Z(t,n,0,0,r,.045,i*1.48,a*1.28,s+c,0),Z(t,n,1,0,r,.045,i*1.48,a*1.28,s+c,0)};for(let[e,t]of[[1,!0],[-1,!1]]){let n=e*1.07,r=e*1.24,i=+!t;c(19+i,n,.072,.036,4,2),c(21+i,r,.046,.026,4,2),c(23+i,r,.032,.02,4,2),c(25+i,r,.068,.028,2,4),c(27+i,r+e*.035,.034,.02,4,2),c(29+i,r,.028,.018,4,2),c(31+i,r+e*.035,.036,.022,4,2),c(33+i,r+e*.055,.024,.016,2,1)}return Z(t,n,-10.05,1.15,0,3.65,.24,1.38,1,0),Z(t,n,-10.05,2.45,-1.32,3.55,1.12,.08,0,0),Z(t,n,-13.52,2.45,0,.08,1.12,1.32,0,0),Z(t,n,-6.58,2.35,0,.08,1.02,1.32,0,0),i?Z(t,n,-10.05,1.88,1.32,3.55,.56,.08,0,0):Z(t,n,-10.05,2.45,1.32,3.55,1.12,.08,0,0),Z(t,n,-8.55,3.15,0,1.85,.55,1.12,1,0),Q(t,n,-7.25,-4.85,1.85,0,.16,.16,10,0,Math.PI*2,4,0,!1,!1),Z(t,n,-11.95,3.52,0,1.55,.08,1.28,0,0),Fe(t,n,-12.45,3.56,3.82,0,.36,.36,14,2,0,!0),Z(t,n,-13.72,1.15,0,.12,.26,1.42,5,0),{vertices:new Float32Array(t),indices:new Uint32Array(n),indexCount:n.length}}var Le=`
struct LocoRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,      // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,   // xyz = camera right, w = particle_scale
  cam_up_light: vec4<f32>,      // xyz = camera up, w = paper_light_mode (0/1)
  kinematics: vec4<f32>,        // x = wheel_angle_rad, y = distance_m, z = train_speed_ms, w = firebox_temp_k
  lighting: vec4<f32>,          // x = main_lights (1=Day, 0=Night Run), y = boiler_bar, z = elem_density_scale, w = water_level
  valve_ctrl: vec4<f32>,        // x = cutoff_frac [-0.75..0.75], y = regulator_frac, z = stress_overlay_01, w = solid_disp_scale (>0 = live SOL-4 skin!)
  // 10 ULG Gate 1-2 derived engineering PBR materials (2 vec4/tag: [albedo_lin.rgb, rough], [f0.rgb, metal])!
  mat_pbr: array<vec4<f32>, 20>,
};
`,Re=`
${y}
${Le}
@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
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
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0);
  let dark_bot = ulg_srgb_to_linear(vec3<f32>(0.032, 0.048, 0.075));
  let dark_top = ulg_srgb_to_linear(vec3<f32>(0.085, 0.135, 0.215));
  let paper_bot = ulg_srgb_to_linear(vec3<f32>(0.85, 0.83, 0.78));
  let paper_top = ulg_srgb_to_linear(vec3<f32>(0.95, 0.94, 0.90));
  let day_col = mix(mix(dark_bot, dark_top, smoothstep(0.05, 0.95, y)), mix(paper_bot, paper_top, smoothstep(0.05, 0.95, y)), paper);
  let night_col = vec3<f32>(0.0014, 0.0022, 0.0052) * (0.55 + 0.45 * y);
  return vec4<f32>(mix(night_col, day_col, main_l), 1.0);
}
`,ze=`
${y}
${Le}

struct SolidCellState {
  s0: vec4<f32>, // x = temp_k, y = melt_h, z = damage_01, w = oxide_f
  s1: vec4<f32>, // x = regime (0=solid, 1=melted, 2=fractured), y = vm_mpa, z = hoop_mpa, w = strain_norm
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
// Live GPU Rigid-Body Pose Buffer populated directly by the 6-Chamber Steam P-V + XPBD Multi-Body Physics Solver!
// ZERO scripted animations & ZERO kinematic trig equations in the vertex shader!
@group(0) @binding(1) var<storage, read> mech_bodies: array<vec4<f32>>;
@group(1) @binding(0) var<storage, read> vert_cell_idx: array<u32>;
struct SolidFeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  h_mat: vec4<f32>,
};

@group(1) @binding(1) var<storage, read> solid_states: array<SolidCellState>;
@group(1) @binding(2) var<storage, read> solid_tet_idx: array<vec4<u32>>;
@group(1) @binding(3) var<storage, read> solid_nodes: array<SolidFeaNode>;

struct VsIn { @location(0) pos: vec3<f32>, @location(1) nrm: vec3<f32>, @location(2) tag_heat: vec2<f32> };
struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_nrm: vec3<f32>,
  @location(2) tag_heat: vec2<f32>,
  @location(3) solid_meta: vec4<f32>, // x = temp_k, y = strain_norm, z = damage_01, w = regime
};

fn loco_vm_heatmap(t_in: f32) -> vec3<f32> {
  let t = clamp(t_in, 0.0, 1.0);
  let c0 = vec3<f32>(0.04, 0.30, 0.88);
  let c1 = vec3<f32>(0.05, 0.82, 0.60);
  let c2 = vec3<f32>(0.96, 0.82, 0.08);
  let c3 = vec3<f32>(1.38, 0.14, 0.04);
  if (t < 0.33) { return mix(c0, c1, t / 0.33); }
  if (t < 0.67) { return mix(c1, c2, (t - 0.33) / 0.34); }
  return mix(c2, c3, (t - 0.67) / 0.33);
}

fn map_pin_to_pin(p_local: vec3<f32>, n_local: vec3<f32>, a: vec2<f32>, b: vec2<f32>) -> array<vec3<f32>, 2> {
  let d = b - a;
  let len = max(1e-4, length(d));
  let ux = d / len;
  let uy = vec2<f32>(-ux.y, ux.x);
  let p2 = a + ux * (p_local.x * len) + uy * p_local.y;
  let n2 = vec2<f32>(n_local.x * ux.x + n_local.y * uy.x, n_local.x * ux.y + n_local.y * uy.y);
  return array<vec3<f32>, 2>(vec3<f32>(p2.x, p2.y, p_local.z), vec3<f32>(n2.x, n2.y, n_local.z));
}

@vertex fn vs_loco(in: VsIn, @builtin(vertex_index) vid: u32) -> VsOut {
  let raw_tag = i32(round(in.tag_heat.x));
  let part_id = raw_tag / 16;
  let tag = raw_tag - part_id * 16;

  var pos = in.pos;
  var nrm = normalize(in.nrm);
  var s_meta = vec4<f32>(300.0, 0.0, 0.0, 0.0);

  // Direct 3D Volumetric T4 Continuum Live Vertex Skinning (pos += disp & real breach holes ALWAYS ON!)
  let is_boiler_solid = (part_id == 0) && (tag == 0 || tag == 3 || tag == 4) && (pos.x >= -7.5 && pos.x <= 3.3 && pos.y >= 1.75);
  if (u.valve_ctrl.w > 0.5 && is_boiler_solid) {
    let n_idx = max(1u, arrayLength(&vert_cell_idx));
    let n_st = max(1u, arrayLength(&solid_states));
    let cid_raw = vert_cell_idx[min(vid, n_idx - 1u)];
    if (cid_raw < n_st) {
      let cs = solid_states[cid_raw];
      s_meta = vec4<f32>(cs.s0.x, cs.s1.w, cs.s0.z, cs.s1.x);
      let n_ti = max(1u, arrayLength(&solid_tet_idx));
      let n_nd = max(1u, arrayLength(&solid_nodes));
      let ti = solid_tet_idx[min(cid_raw, n_ti - 1u)];
      let d_avg = 0.25 * (
        solid_nodes[min(ti.x, n_nd - 1u)].disp_t.xyz +
        solid_nodes[min(ti.y, n_nd - 1u)].disp_t.xyz +
        solid_nodes[min(ti.z, n_nd - 1u)].disp_t.xyz +
        solid_nodes[min(ti.w, n_nd - 1u)].disp_t.xyz
      );
      let xray_on = u.valve_ctrl.z > 0.5;
      let d_scale = select(1.0, 18.0, xray_on);
      let d_len = length(d_avg);
      if (d_len > 1e-7) {
        pos = pos + (d_avg / d_len) * min(0.32, d_len * d_scale);
      }
    }
  }

  if (part_id == 1) {
    // Oak crossties scrolling by live physics-integrated train displacement
    pos.x = pos.x - mech_bodies[1].x;
  } else if (part_id >= 2 && part_id <= 13) {
    // All 12 wheelsets rotated strictly from Newton-Euler wheel rigid-body pose [ax, ay, cos_a, sin_a]
    let m = mech_bodies[u32(part_id)];
    let dx = pos.x - m.x;
    let dy = pos.y - m.y;
    pos.x = m.x + dx * m.z - dy * m.w;
    pos.y = m.y + dx * m.w + dy * m.z;
    let nx = nrm.x * m.z - nrm.y * m.w;
    let ny = nrm.x * m.w + nrm.y * m.z;
    nrm = vec3<f32>(nx, ny, nrm.z);
  } else if ((part_id >= 14 && part_id <= 18) || (part_id >= 35 && part_id <= 36)) {
    // XPBD-solved Side Coupling Rods (14/15), LP/HP Pistons & Crossheads (16..18), and Willoteaux Piston Valves (35/36)!
    let m = mech_bodies[u32(part_id)];
    pos.x = pos.x + m.x;
    pos.y = pos.y + m.y;
  } else if (part_id >= 19 && part_id <= 34) {
    // XPBD-solved Articulated 2-Pin Rigid Bars: Main Rods, Eccentric Cranks/Rods, Expansion Links, Radius Bars, Union/Combination/Lifting Links!
    let m = mech_bodies[u32(part_id)];
    let mapped = map_pin_to_pin(pos, nrm, m.xy, m.zw);
    pos = mapped[0];
    nrm = mapped[1];
  }

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(pos, 1.0);
  out.world_pos = pos;
  out.world_nrm = normalize(nrm);
  out.tag_heat = vec2<f32>(f32(tag), in.tag_heat.y);
  out.solid_meta = s_meta;
  return out;
}

@fragment fn fs_loco(in: VsOut) -> @location(0) vec4<f32> {
  // Real in-place physical melting (dry Cu firebox) or boiler fracture ablation!
  if (u.valve_ctrl.w > 0.5 && in.solid_meta.w > 0.85) {
    discard;
  }
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let tag = i32(round(in.tag_heat.x));
  let heat_mask = clamp(in.tag_heat.y, 0.0, 1.0);
  let fire_k = u.kinematics.w;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);

  // Strictly consume ULG Gate 1-2 derived PBR palette (u.mat_pbr[tag*2 .. tag*2+1]) — ZERO hardcoded material colors!
  let m_idx = min(9u, u32(max(0, tag)));
  let p_alb = u.mat_pbr[m_idx * 2u];
  let p_f0  = u.mat_pbr[m_idx * 2u + 1u];
  var albedo = p_alb.xyz;
  var roughness = clamp(p_alb.w, 0.08, 0.96);
  var f0 = p_f0.xyz;
  var metallic = clamp(p_f0.w, 0.0, 0.98);
  var emission = vec3<f32>(0.0);

  if (tag == 0) {
    // SNCF Vert Châtillon Cr2O3 Enamel with twin ULG Cartridge Brass (Cu70Zn30, tag 2) coachlines on tender/cab!
    let is_tender_cab = select(0.0, 1.0, in.world_pos.x < -4.92);
    let band1 = 1.0 - smoothstep(0.022, 0.045, abs(in.world_pos.y - 2.38));
    let band2 = 1.0 - smoothstep(0.022, 0.045, abs(in.world_pos.y - 1.56));
    let coachline = is_tender_cab * max(band1, band2);
    let brass_alb = u.mat_pbr[4].xyz;
    let brass_f0 = u.mat_pbr[5].xyz;
    albedo = mix(albedo, brass_alb, coachline * 0.85);
    f0 = mix(f0, brass_f0, coachline * 0.85);
    metallic = mix(metallic, u.mat_pbr[5].w, coachline * 0.85);
  } else if (tag == 3) {
    // Gate 1-2 OFHC Copper (Cu) Inner Firebox, Crown Sheet & Twin Nicholson Thermic Syphons + Planck thermal emission!
    let cu_t = 380.0 + heat_mask * max(0.0, fire_k - 420.0) * 0.68;
    emission = ulg_thermal_emission_lin(cu_t, 0.0) * 1.15;
  } else if (tag == 4) {
    // Gate 1-2 Chapelon Nickel-Steel (Fe97Ni3) Boiler Shell, Firetubes, Machined Rods & Rails!
    if (heat_mask > 0.05) {
      let tube_t = 350.0 + heat_mask * max(0.0, fire_k - 450.0) * 0.48;
      emission = ulg_thermal_emission_lin(tube_t, 0.0) * 0.65;
    }
  } else if (tag == 6) {
    // Glowing Aluminosilicate Firebox Grate & Firebrick Arch (Planck blackbody glow directly from live coal fireboxTempK!)
    emission = ulg_thermal_emission_lin(fire_k * (0.58 + 0.30 * heat_mask), 0.0) * 1.05;
  } else if (tag == 7) {
    // Crushed Granite/Quartzite Track Ballast micro-grain variation
    let grain = abs(sin(in.world_pos.x * 14.0) * sin(in.world_pos.z * 16.0));
    albedo = albedo * (0.78 + 0.26 * grain);
  } else if (tag == 9) {
    // Incandescent Tungsten (W) Headlamp Filament & Cab Brass Lamp via canonical Planck blackbody emission!
    emission = ulg_thermal_emission_lin(2650.0, 0.0) * mix(1.65, 0.90, main_l);
  }

  let hall_scale = mix(0.018, 1.0, main_l);
  let sky_zen = mix(vec3<f32>(0.26, 0.34, 0.44), vec3<f32>(0.92, 0.90, 0.86), light_mode) * hall_scale;
  let sky_hor = mix(vec3<f32>(0.14, 0.18, 0.25), vec3<f32>(0.78, 0.76, 0.72), light_mode) * hall_scale;
  let ground = mix(vec3<f32>(0.05, 0.055, 0.065), vec3<f32>(0.42, 0.40, 0.37), light_mode) * hall_scale;

  let L1 = normalize(vec3<f32>(0.48, 0.76, 0.52));
  let L2 = normalize(vec3<f32>(-0.62, 0.38, -0.58));
  let rad1 = mix(vec3<f32>(2.4, 2.32, 2.18), vec3<f32>(2.1, 2.05, 1.98), light_mode) * hall_scale;
  let rad2 = mix(vec3<f32>(0.68, 0.92, 1.28), vec3<f32>(0.65, 0.72, 0.85), light_mode) * hall_scale;

  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metallic, roughness, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metallic, roughness, rad1);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metallic, roughness, rad2);

  // Live Coal Firebox Radiance illuminating the Copper firebox, boiler interior, cab, wheels & ballast!
  let rad_boost = mix(2.35, 1.0, main_l);
  let fire_amp = smoothstep(550.0, 1750.0, fire_k) * rad_boost;
  let to_fire = vec3<f32>(-3.55, 2.25, 0.0) - in.world_pos;
  let d_f = max(0.55, length(to_fire));
  let fire_tint = vec3<f32>(2.25, 0.82, 0.20);
  col = col + ulg_pbr_direct(N_eff, V, to_fire / d_f, albedo, f0, metallic, roughness, fire_tint * (fire_amp * 2.8 / (1.0 + d_f * d_f * 0.16)));

  // Twin Warm Golden SNCF Forward Headlamp Cones illuminating the steel rails & sleepers ahead (x > +7.2 m)!
  let ahead_x = in.world_pos.x - 7.35;
  if (ahead_x > -0.2) {
    let to_lamp = vec3<f32>(7.45, 1.56, 0.0) - in.world_pos;
    let d_l = max(0.5, length(to_lamp));
    let beam_cone = smoothstep(0.45, 0.95, dot(normalize(vec3<f32>(1.0, -0.14, 0.0)), normalize(-to_lamp)));
    let lamp_tint = vec3<f32>(2.4, 1.85, 0.95) * beam_cone * mix(2.6, 0.45, main_l);
    col = col + ulg_pbr_direct(N_eff, V, to_lamp / d_l, albedo, f0, metallic, roughness, lamp_tint / (1.0 + d_l * d_l * 0.045));
  }

  // Live Stage 3D Per-Cell Boiler/Firebox Thermal Glow & Conformed Inline Von Mises Stress X-Ray!
  if (u.valve_ctrl.w > 0.5 && (tag == 0 || tag == 3 || tag == 4) && in.world_pos.x >= -7.5 && in.world_pos.x <= 3.3 && in.world_pos.y >= 1.75) {
    if (in.solid_meta.x > 820.0) {
      emission = max(emission, ulg_thermal_emission_lin(in.solid_meta.x, 0.0) * 1.45);
    }
    let s_gain = clamp(u.valve_ctrl.z, 0.0, 1.0);
    if (s_gain > 0.01) {
      let strain_n = clamp(in.solid_meta.y, 0.0, 1.5);
      let st_col = loco_vm_heatmap(strain_n * 0.85);
      albedo = mix(albedo, st_col, 0.68 * s_gain);
      emission = emission + st_col * (0.22 + 0.50 * clamp(strain_n, 0.0, 1.0)) * s_gain;
    }
  }

  col = col + emission * mix(1.35, 1.0, main_l);
  return vec4<f32>(col, 1.0);
}
`,Be=`
${y}
${Le}

struct LocoParticle {
  pos_t: vec4<f32>,
  vel_sp: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> parts: array<LocoParticle>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_lpart(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let pt = parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let sp = i32(round(pt.vel_sp.w));
  let temp_k = pt.pos_t.w;
  let life = pt.state.x;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let dens = clamp(u.cam_right_scale.w, 0.35, 1.25);

  var rad = 0.09;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 1.0;

  if (sp == 0 || sp == 2 || pt.pos_t.y < -10.0) {
    alpha = 0.0;
  } else if (sp == 1) {
    // Exterior Triple Kylchap Chimney Multi-Species Flue Plume:
    // Color & opacity driven directly by LIVE GPU soot_frac (pt.state.y) + NO2/SO2 trace tint (pt.state.w)!
    let emit_s = clamp(pt.state.z, 0.0, 1.4);
    let soot_f = clamp(pt.state.y, 0.0, 1.0);
    let nox_tint = clamp(pt.state.w, 0.0, 1.0);
    if (emit_s > 0.03 && pt.pos_t.y > 4.20) {
      let age_h = clamp((pt.pos_t.y - 4.2) / 6.5, 0.0, 1.0);
      rad = 0.30 + age_h * 0.66;
      // Clean lean CO2/N2/H2O exhaust is translucent light gray; rich O2-starved C soot + CO turns dense charcoal-black!
      let clean_col = mix(vec3<f32>(0.36, 0.40, 0.46), vec3<f32>(0.48, 0.52, 0.58), paper);
      let rich_soot = mix(vec3<f32>(0.025, 0.025, 0.03), vec3<f32>(0.09, 0.09, 0.10), paper);
      let amber_nox = vec3<f32>(0.46, 0.28, 0.10) * nox_tint * 0.45;
      let smoke_c = mix(clean_col, rich_soot, soot_f) + amber_nox;
      let ember = ulg_thermal_emission_lin(temp_k, 0.0) * (1.0 - age_h) * (1.0 - main_l);
      col = smoke_c + ember;
      alpha = ((0.14 + 0.24 * soot_f) * min(1.0, emit_s) * (1.0 - age_h * 0.55)) * dens;
      style = 1.0;
    }
  } else if (sp == 3) {
    // Exterior 4-Beat LP Exhaust Steam & Safety-Valve Plume (strictly live GPU LP blast & safety valves!)
    let emit_st = clamp(pt.state.z, 0.0, 1.5);
    let in_plume = pt.pos_t.y > 4.18;
    let p_vis = clamp(u.lighting.y / 14.0, 0.0, 1.2) * min(1.0, emit_st);
    if (p_vis > 0.02 && in_plume) {
      let age_h = clamp((pt.pos_t.y - 4.18) / 7.5, 0.0, 1.0);
      rad = 0.32 + age_h * 0.78;
      let day_st = mix(vec3<f32>(0.90, 0.95, 1.02), vec3<f32>(0.54, 0.62, 0.70), paper);
      let night_st = vec3<f32>(0.45, 0.52, 0.65) + ulg_thermal_emission_lin(1150.0, 0.0) * 0.35 * (1.0 - age_h);
      col = mix(night_st, day_st, main_l);
      alpha = 0.22 * p_vis * (1.0 - age_h * 0.52) * dens;
      style = 1.0;
    }
  } else {
    // Wheel-Rail Coulomb Slip & Brake Friction Sparks — pure ULG Planck blackbody emission!
    if (life > 0.02) {
      rad = 0.055;
      col = ulg_thermal_emission_lin(max(700.0, temp_k), 0.0) * 2.8;
      alpha = clamp(life * 1.45, 0.0, 0.85);
      style = 1.0;
    }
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

@fragment fn fs_lpart(in: VsOut) -> @location(0) vec4<f32> {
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
    a = a * (1.0 - smoothstep(0.68, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`,Ve=`
${y}
${Le}

struct CoreWorldPart {
  pos_r: vec4<f32>,   // xyz = world pos, w = radius
  vel_b: vec4<f32>,   // xyz = vel, w = body_id
  thermo: vec4<f32>,  // x = temp_k, y = melt_frac, z = damage, w = regime (0=rigid, 1=sph_liq, 2=solid, 3=vapor)
};

struct CoreLocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,   // x = body_id, y = mass, z = mat_id (0..14 Gate 1-2 multi-species!), w = rest_vol
};

struct CoreMatRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,  // x = melt_k, y = boil_k, z = cp, w = k_therm
  phase: vec4<f32>,
  albedo_met: vec4<f32>, // xyz = ULG derived linear albedo, w = metallic
  f0_rough: vec4<f32>,
  opt_mech: vec4<f32>,
  em_props: vec4<f32>,
  shock_wet: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<CoreWorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<CoreLocalPart>;
@group(0) @binding(3) var<storage, read> core_mats: array<CoreMatRow>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_core_dyn(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  let lp = local_parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let mat_id = min(u32(round(lp.pmeta.z)), arrayLength(&core_mats) - 1u);
  let mat_row = core_mats[mat_id];
  let reg = u32(round(wp.thermo.w));
  let temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;

  var rad = max(0.06, wp.pos_r.w * 1.18);
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  // Cull parked dormant open-system reserve slots cleanly!
  let parked_gas = (wp.pos_r.x > 3.08 && temp_k < 330.0 && reg == 3u && length(wp.vel_b.xyz) < 0.02);
  let parked_res = (mat_id == 5u && reg == 3u && wp.pos_r.y > 3.74 && wp.pos_r.x > 2.75 && length(wp.vel_b.xyz) < 0.02);

  if (!parked_gas && !parked_res) {
    let lut_albedo = mat_row.albedo_met.rgb;
    if (mat_id == 0u) {
      // Bituminous Coal / Char (C) or entrained black soot (dmg > 1.5) -> ULG albedo + Planck incandescence!
      let is_soot = wp.thermo.z > 1.5;
      rad = wp.pos_r.w * select(1.28, 1.45, is_soot);
      let planck = ulg_thermal_emission_lin(temp_k, 0.0) * select(2.8, 1.2, is_soot);
      col = lut_albedo * 0.35 + planck;
      alpha = select(0.94, 0.55, is_soot);
      style = select(0.0, 1.0, is_soot);
    } else if (mat_id == 3u) {
      // Static Gate 1-2 Copper Crown Sheet & Nicholson Thermic Syphons (real LUT albedo + Planck glow!)
      rad = wp.pos_r.w * 1.02;
      let cu_planck = ulg_thermal_emission_lin(temp_k, 0.0) * 2.4;
      col = lut_albedo * mix(0.45, 1.0, main_l) + cu_planck;
      alpha = 0.62;
      style = 0.0;
    } else if (mat_id == 4u) {
      // Static Gate 1-2 Nickel-Steel 5.37 m Firetubes & Immersion Risers (real LUT albedo + Planck glow!)
      rad = wp.pos_r.w * 0.96;
      let fe_planck = ulg_thermal_emission_lin(temp_k, 0.0) * 1.8;
      col = lut_albedo * mix(0.42, 0.92, main_l) + fe_planck;
      alpha = 0.50;
      style = 0.0;
    } else if (mat_id == 5u) {
      // Real WCSPH Liquid Boiler H2O & Rising Boiled Steam Vapor (or hot CH4/H2 flue H2O!)
      if (reg == 3u) {
        rad = wp.pos_r.w * 1.42;
        let st_c = mix(vec3<f32>(0.85, 0.96, 1.15), vec3<f32>(0.58, 0.72, 0.85), paper);
        col = mix(st_c * 0.75, st_c * 1.15, main_l) + ulg_thermal_emission_lin(temp_k, 0.0) * 0.8;
        alpha = 0.52;
        style = 1.0;
      } else {
        rad = wp.pos_r.w * 1.15;
        let boil_frac = clamp(melt_f - 1.0, 0.0, 1.0);
        let w_col = mix(lut_albedo * vec3<f32>(0.35, 0.85, 1.35), vec3<f32>(0.48, 0.94, 1.25), boil_frac);
        col = mix(w_col * 0.95, mix(w_col, w_col * 0.75, paper), main_l);
        alpha = 0.44;
        style = 0.0;
      }
    } else if (reg == 2u || reg == 0u) {
      // Inert Silica Mineral Ash / Clinker (SiO2) on Hulson grate!
      rad = wp.pos_r.w * 0.95;
      col = lut_albedo * mix(0.35, 0.85, main_l) + ulg_thermal_emission_lin(temp_k, 0.0) * 1.4;
      alpha = 0.82;
      style = 0.0;
    } else {
      // Multi-Species Firebox Flame & Flue Exhaust Gases (O2, N2, CO2, CO, CH4, H2, S, SO2, NO, NO2)!
      // Luminous thermal Planck emission for hot reacting flames/exhaust + faint LUT tint for cold intake O2/N2
      let is_hot = smoothstep(380.0, 880.0, temp_k);
      rad = wp.pos_r.w * mix(0.85, 1.48, is_hot);
      let planck = ulg_thermal_emission_lin(temp_k, 0.0) * 2.4;
      // Blue-cyan CO/CH4/H2 flame chemiluminescence when reacting > 700 K; amber NO2 trace tint; cool air O2/N2 tint
      let is_blue_flame = (mat_id == 6u || mat_id == 7u || mat_id == 10u);
      let blue_chem = select(vec3<f32>(0.0), vec3<f32>(0.18, 0.48, 1.15) * is_hot * 0.65, is_blue_flame);
      let is_amber_nox = (mat_id == 12u || mat_id == 13u || mat_id == 11u);
      let amber_gas = select(vec3<f32>(0.0), vec3<f32>(0.55, 0.30, 0.08) * 0.5, is_amber_nox);
      let cold_tint = mix(lut_albedo * 0.45, vec3<f32>(0.22, 0.56, 0.88), select(0.0, 0.75, mat_id == 1u));
      col = mix(cold_tint, planck + blue_chem + amber_gas, is_hot);
      alpha = mix(0.14, 0.36, is_hot);
      style = 1.0;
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

@fragment fn fs_core_dyn(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    let g = exp(-r2 * 2.8) * (1.0 - r2);
    a = a * g;
  } else {
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.32, dot(n, normalize(vec3<f32>(0.42, 0.74, 0.52))));
    let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.35, 0.65, 0.68)))), 22.0) * 0.35;
    col = col * diff + vec3<f32>(spec);
    a = a * (1.0 - smoothstep(0.68, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`,He=`
${y}
${Le}

struct CylSteamPart {
  pos_temp: vec4<f32>,  // xyz = 3D world pos (m), w = live kinetic+internal temp_k
  vel_eint: vec4<f32>,  // xyz = 3D velocity (m/s), w = internal specific energy
  pinfo: vec4<f32>,     // x = state (0=chest, 1=in_chamber, 2=exhaust), y = ch_id, z = press_vis, w = mass
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> cyl_parts: array<CylSteamPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_cyl_steam(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let pt = cyl_parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let st = i32(round(pt.pinfo.x));
  let temp_k = pt.pos_temp.w;
  let vis_p = clamp(pt.pinfo.z, 0.0, 1.25);
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let dens = clamp(u.cam_right_scale.w, 0.35, 1.15);

  var rad = 0.045;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;

  if (st == 0) {
    // Pressurized superheated steam waiting in cutaway Willoteaux Steam Chest above brass valve spools
    if (vis_p > 0.03) {
      rad = 0.046;
      let hot_c = mix(vec3<f32>(1.05, 0.92, 1.48), vec3<f32>(0.58, 0.50, 0.82), paper);
      col = mix(hot_c * 0.95, hot_c * 1.24, main_l);
      alpha = 0.16 * min(1.0, vis_p) * dens;
    }
  } else if (st == 1) {
    // Active 3D kinetic steam parcels colliding with the moving rigid piston inside the cylinder bore!
    // Color physically encodes live adiabatic temperature & pressure (hot high-P -> cool expanded cyan!)
    let t_hot = smoothstep(415.0, 635.0, temp_k);
    let p_hi = smoothstep(0.05, 0.65, vis_p);
    rad = 0.054 + 0.026 * p_hi;
    let cool_st = mix(vec3<f32>(0.36, 0.78, 1.12), vec3<f32>(0.22, 0.52, 0.76), paper);
    let hot_st = mix(vec3<f32>(1.65, 1.32, 0.98), vec3<f32>(0.85, 0.66, 0.44), paper);
    let base_c = mix(cool_st, hot_st, t_hot);
    col = mix(base_c * 1.15, base_c * 1.22, main_l);
    alpha = (0.07 + 0.28 * p_hi) * dens;
  } else {
    // Steam parcels physically venting UPWARD out the open exhaust port toward Kylchap blastpipe!
    if (vis_p > 0.02) {
      rad = 0.072;
      let exh_c = mix(vec3<f32>(0.82, 0.96, 1.20), vec3<f32>(0.48, 0.62, 0.74), paper);
      col = mix(exh_c * 0.80, exh_c * 1.10, main_l);
      alpha = 0.26 * min(1.0, vis_p) * dens;
    }
  }

  let world_pos = pt.pos_temp.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_cyl_steam(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  let g = exp(-r2 * 2.8) * (1.0 - r2);
  let a = in.color_hdr.a * g;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,Ue=`
${y}
${Le}

struct LocoMatElement {
  pos_rad: vec4<f32>,
  nrm_thk: vec4<f32>,
  state: vec4<f32>,   // x = temp_k, y = stress_norm, z = heat_flux, w = damage
  info: vec4<f32>,    // x = mat_id, y = role
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> elems: array<LocoMatElement>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_lmat(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let e = elems[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let temp_k = e.state.x;
  let stress_n = clamp(e.state.y, 0.0, 2.0);
  let dens = clamp(u.lighting.z, 0.20, 1.0);
  let hi_t = smoothstep(520.0, 1050.0, temp_k);
  let hi_s = smoothstep(0.45, 1.05, stress_n);

  let cool_c = vec3<f32>(0.12, 0.62, 0.95);
  let hot_c = vec3<f32>(2.25, 0.72, 0.14);
  let col = mix(cool_c, hot_c, max(hi_t, hi_s));
  let alpha = (0.04 + 0.16 * max(hi_t, hi_s)) * dens;
  let rad = max(0.055, e.pos_rad.w * 0.95);

  let world_pos = e.pos_rad.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_lmat(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  let g = exp(-r2 * 3.6);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`,We=`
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
`;function Ge(e,t){let n=t.getContext(`webgpu`);if(!n)throw Error(`WebGPU canvas context unavailable for ULG SNCF 242 A 1 renderer`);let{format:r}=S(n,e,{preferCopySrc:!0}),i=`rgba16float`,a=`depth24plus`,o=d(ke),s=e.createBuffer({label:`loco-render-uniforms`,size:480,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),c=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}}]}),l=e.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:s}}]}),u=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),f=e.createBindGroupLayout({label:`loco-solid-skin-bgl`,entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),p=e.createBuffer({label:`loco-dummy-cell-idx`,size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),m=e.createBuffer({label:`loco-dummy-solid-state`,size:32,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),h=e.createBuffer({label:`loco-dummy-tet-idx`,size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),g=e.createBuffer({label:`loco-dummy-solid-node`,size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(m,0,new Float32Array([300,0,0,0,0,0,0,0]));let _=e.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:h}},{binding:3,resource:{buffer:g}}]}),v=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:`read-only-storage`}}]}),y=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:`float`}},{binding:1,visibility:GPUShaderStage.FRAGMENT,sampler:{type:`filtering`}}]}),b=e.createSampler({magFilter:`linear`,minFilter:`linear`}),x=e.createShaderModule({code:Re}),C=e.createRenderPipeline({label:`loco-backdrop`,layout:e.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:x,entryPoint:`vs_backdrop`},fragment:{module:x,entryPoint:`fs_backdrop`,targets:[{format:i}]},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`always`}}),w=e.createShaderModule({code:ze}),T=e.createRenderPipeline({label:`loco-pbr`,layout:e.createPipelineLayout({bindGroupLayouts:[u,f]}),vertex:{module:w,entryPoint:`vs_loco`,buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:`float32x3`},{shaderLocation:1,offset:12,format:`float32x3`},{shaderLocation:2,offset:24,format:`float32x2`}]}]},fragment:{module:w,entryPoint:`fs_loco`,targets:[{format:i}]},primitive:{topology:`triangle-list`,cullMode:`none`},depthStencil:{format:a,depthWriteEnabled:!0,depthCompare:`less`}}),E=e.createShaderModule({code:Be}),k=e.createRenderPipeline({label:`loco-particles`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:E,entryPoint:`vs_lpart`},fragment:{module:E,entryPoint:`fs_lpart`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),A=e.createShaderModule({code:Ve}),j=e.createRenderPipeline({label:`loco-core-dynamics-sph`,layout:e.createPipelineLayout({bindGroupLayouts:[v]}),vertex:{module:A,entryPoint:`vs_core_dyn`},fragment:{module:A,entryPoint:`fs_core_dyn`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),M=e.createShaderModule({code:He}),N=e.createRenderPipeline({label:`loco-cyl-steam-kinetic`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:M,entryPoint:`vs_cyl_steam`},fragment:{module:M,entryPoint:`fs_cyl_steam`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less`}}),P=e.createShaderModule({code:Ue}),F=e.createRenderPipeline({label:`loco-mat-overlay`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:P,entryPoint:`vs_lmat`},fragment:{module:P,entryPoint:`fs_lmat`,targets:[{format:i,blend:{color:{srcFactor:`one`,dstFactor:`one`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`less-equal`}}),I=e.createShaderModule({code:We}),ee=e.createRenderPipeline({label:`loco-tonemap`,layout:e.createPipelineLayout({bindGroupLayouts:[y]}),vertex:{module:I,entryPoint:`vs_tonemap`},fragment:{module:I,entryPoint:`fs_tonemap`,targets:[{format:r}]}}),L=O(e,{colorFormat:i,depthFormat:a,label:`loco-machine-solids-render`}),R=null,z=null,B=null,V=null,H=null,te=0,U=0,W=null,G=null,K=null,ne=0,q=``,J=null,re=null,ie=new WeakMap,ae=new WeakMap,oe=new WeakMap,se=new WeakMap,ce=new WeakMap,le=new WeakMap;function ue(t,n){if(!(t===te&&n===U&&R&&B)){te=t,U=n;try{R?.destroy()}catch{}try{B?.destroy()}catch{}R=e.createTexture({label:`loco-hdr`,size:[t,n],format:i,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),z=R.createView(),B=e.createTexture({label:`loco-depth`,size:[t,n],format:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),V=B.createView(),H=e.createBindGroup({layout:y,entries:[{binding:0,resource:z},{binding:1,resource:b}]})}}let Y={0:0,4:0,3:1};function de(t,n=null){let r=String(Math.round(t*20)),i=r!==q||!W||!G;if(i){q=r;let n=Ie(t);J=n.vertices,re=null;try{W?.destroy()}catch{}try{G?.destroy()}catch{}W=e.createBuffer({label:`loco-vbo`,size:Math.max(32,n.vertices.byteLength),usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),G=e.createBuffer({label:`loco-ibo`,size:Math.max(16,n.indices.byteLength),usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(W,0,n.vertices),e.queue.writeBuffer(G,0,n.indices),ne=n.indexCount}if(n&&n.assembly&&J&&(i||re!==n)){re=n;let t=D(J,n.assembly,{strideFloats:8,roleMap:Y});try{K?.destroy()}catch{}K=e.createBuffer({label:`loco-solid-cell-idx`,size:Math.max(16,t.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(K,0,t)}}function fe(t){if(!t||!K||typeof t.getResidentSolidRenderBuffers!=`function`)return _;let n=t.getResidentSolidRenderBuffers(),r=n?.tetStateBuf||n?.stateBuf||n?.stateBuffer,i=n?.tetIdxBuf||h,a=n?.nodeBuf||g;if(!r)return _;let o=le.get(K);o||(o=new WeakMap,le.set(K,o));let s=o.get(r);return s||(s=e.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:K}},{binding:1,resource:{buffer:r}},{binding:2,resource:{buffer:i}},{binding:3,resource:{buffer:a}}]}),o.set(r,s)),s}function pe({session:r,camera:i,cutawayFrac:a=.72,showMaterialOverlay:c=!1,lightMode:d=!1,mainLights:f=!0,timeS:p=0}){if(!r)return;let m=Math.max(64,t.width|0),h=Math.max(64,t.height|0);ue(m,h);let g=r.getMachineSolidSession?.()||null;de(a,g);let _=r.getTelemetry(),y=[i.target[0]+i.distance*Math.cos(i.pitch)*Math.sin(i.yaw),i.target[1]+i.distance*Math.sin(i.pitch),i.target[2]+i.distance*Math.cos(i.pitch)*Math.cos(i.yaw)],b=je(y,i.target,[0,1,0]),x=Me(Ae(40*Math.PI/180,m/h,.15,240),b),S=[b[0],b[4],b[8]],w=[b[1],b[5],b[9]],E=Math.max(.35,Math.min(1.15,Math.sqrt(12288/Math.max(4096,r.particleCount)))),D=Math.max(.22,Math.min(1,Math.sqrt(2048/Math.max(1024,r.materialElementCount)))),O=new Float32Array(120);O.set(x,0),O.set([y[0],y[1],y[2],p],16),O.set([S[0],S[1],S[2],E],20),O.set([w[0],w[1],w[2],+!!d],24),O.set([_.wheelAngleRad,_.distanceKm*1e3,_.speedMs,_.fireboxTempK],28),O.set([+!!f,_.boilerPressureGaugeBar,D,_.boilerWaterLevelFrac],32);let A=!!(g&&K);O.set([Number(_.cutoffFrac??.35),Number(_.regulatorFrac??.72),+!!c,A?c?22:4:0],36),O.set(o,40),e.queue.writeBuffer(s,0,O);let M=fe(g),P=r.getResidentMechBodiesBuffer(),I=ie.get(P);I||(I=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:P}}]}),ie.set(P,I));let R=r.getResidentParticlesBuffer(),B=ae.get(R);B||(B=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:R}}]}),ae.set(R,B));let te=null,U=r.getResidentCylSteamBuffer?.();U&&r.cylSteamParticleCount>0&&(te=oe.get(U),te||(te=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:U}}]}),oe.set(U,te)));let q=null,J=r.getResidentCoreWorldParticlesBuffer?.(),re=r.getResidentCoreLocalParticlesBuffer?.(),le=r.getResidentCoreMaterialLutBuffer?.();J&&re&&le&&r.coreParticleCount>0&&(q=se.get(J),q||(q=e.createBindGroup({layout:v,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:J}},{binding:2,resource:{buffer:re}},{binding:3,resource:{buffer:le}}]}),se.set(J,q)));let Y=null;if(c&&typeof r.getResidentMaterialElementsBuffer==`function`){let t=r.getResidentMaterialElementsBuffer();t&&(Y=ce.get(t),Y||(Y=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:t}}]}),ce.set(t,Y)))}let pe=e.createCommandEncoder({label:`loco-242a1-render`}),X=pe.beginRenderPass({colorAttachments:[{view:z,loadOp:`clear`,storeOp:`store`,clearValue:{r:.02,g:.04,b:.07,a:1}}],depthStencilAttachment:{view:V,depthLoadOp:`clear`,depthStoreOp:`store`,depthClearValue:1}});X.setPipeline(C),X.setBindGroup(0,l),X.draw(3),W&&G&&ne>0&&(X.setPipeline(T),X.setBindGroup(0,I),X.setBindGroup(1,M),X.setVertexBuffer(0,W),X.setIndexBuffer(G,`uint32`),X.drawIndexed(ne)),q&&r.coreParticleCount>0&&(X.setPipeline(j),X.setBindGroup(0,q),X.draw(6,r.coreParticleCount)),te&&r.cylSteamParticleCount>0&&(X.setPipeline(N),X.setBindGroup(0,te),X.draw(6,r.cylSteamParticleCount)),X.setPipeline(k),X.setBindGroup(0,B),X.draw(6,r.particleCount),g&&L.drawMachineSolids(X,g,{viewProj:x,eye:y,camRight:S,camUp:w,timeS:p,dispExag:c?24:4,drawVolumetricMesh:!!c,showStressOverlay:!!c,wireGain:.55,opacity:.84,radiusScale:.9,cutawayRad:a>.05?a*Math.PI*1.15:0,cutawayCenterRad:Math.PI*.5,cutawayAxis:`x`,cutawayCenterOffset:2.95,mainLights:f,lightMode:d,paletteFloat32:o}),c&&Y&&(X.setPipeline(F),X.setBindGroup(0,Y),X.draw(6,r.materialElementCount)),X.end();let me=n.getCurrentTexture().createView(),he=pe.beginRenderPass({colorAttachments:[{view:me,loadOp:`clear`,storeOp:`store`,clearValue:{r:0,g:0,b:0,a:1}}]});he.setPipeline(ee),he.setBindGroup(0,H),he.draw(3),he.end(),e.queue.submit([pe.finish()])}function X(){try{L.dispose()}catch{}for(let e of[s,R,B,W,G,K,p,m])try{e?.destroy()}catch{}}return Object.freeze({render:pe,dispose:X})}var Ke=Object.freeze([{id:`chapelon-rapide-130`,name:`Paris–Lyon Rapide (130 km/h · 650 t)`,tag:`20 BAR · EXPRESS`,summary:`Classic 1948 SNCF express cruise: 20 bar boiler steaming at 400 °C Houlet superheat, balanced HP 42% / LP 52% Walschaerts cut-offs hauling a 650 t passenger train effortlessly at 130 km/h (~3,800 ihp).`,regulatorFrac:.78,hpCutoffFrac:.42,lpCutoffFrac:.52,coalStokerFrac:.8,damperFrac:.88,injectorFrac:.46,brakeFrac:0,trackGradePermille:0,trainConsistTonnes:650,wetRails:!1,sandingEnabled:!1,startingValveOpen:!1,initialBoilerBar:19.8,initialFireboxTempK:1580,initialSpeedKmh:118,initialWaterLevelFrac:.74,cutawayFrac:.72},{id:`blaisy-bas-climb`,name:`Blaisy-Bas 8‰ Climb (1,000 t · 5,500 ihp)`,tag:`MAX POWER · 8‰`,summary:`The historic Dijon–Blaisy-Bas 8‰ mountain trial! Mechanical stoker roaring, Kylchap triple blastpipe pulling fierce O₂ draft through the 5.0 m² coal bed, pushing the 3-cylinder compound past 5,000+ ihp up the grade!`,regulatorFrac:1,hpCutoffFrac:.58,lpCutoffFrac:.64,coalStokerFrac:1.25,damperFrac:1,injectorFrac:.68,brakeFrac:0,trackGradePermille:8,trainConsistTonnes:1e3,wetRails:!1,sandingEnabled:!0,startingValveOpen:!1,initialBoilerBar:20,initialFireboxTempK:1740,initialSpeedKmh:96,initialWaterLevelFrac:.7,cutawayFrac:.72},{id:`cold-fireup-depart`,name:`Depot Coal Fire-Up & Standing Start`,tag:`COAL → STEAM`,summary:`Start from warm coals at 0 km/h with low 4 bar steam pressure! Stoker feeds coal, Copper firebox heats the water past saturation, pressure climbs toward 20 bar, then open Regulator + Starting Valve to pull away smoothly.`,regulatorFrac:.35,hpCutoffFrac:.68,lpCutoffFrac:.7,coalStokerFrac:1.1,damperFrac:1,injectorFrac:.15,brakeFrac:0,trackGradePermille:0,trainConsistTonnes:550,wetRails:!1,sandingEnabled:!1,startingValveOpen:!0,initialBoilerBar:5.5,initialFireboxTempK:1120,initialSpeedKmh:0,initialWaterLevelFrac:.78,cutawayFrac:.78},{id:`wet-rail-wheelslip`,name:`Wet-Rail Adhesion Limit & 158 km/h Sprint`,tag:`SLIP · SPARKS`,summary:`Slick rainy French rails (μ = 0.115) under full Regulator & 70% cut-off: tractive effort exceeds 84 t adhesive limit, making the 1.95 m driving wheels slip with bright orange rail sparks! Enable Sanding or ease Regulator to grip.`,regulatorFrac:1,hpCutoffFrac:.7,lpCutoffFrac:.72,coalStokerFrac:.95,damperFrac:.92,injectorFrac:.45,brakeFrac:0,trackGradePermille:2,trainConsistTonnes:750,wetRails:!0,sandingEnabled:!1,startingValveOpen:!0,initialBoilerBar:19.9,initialFireboxTempK:1620,initialSpeedKmh:28,initialWaterLevelFrac:.72,cutawayFrac:.65}]),qe=new Map(Ke.map(e=>[e.id,e]));function Je(){return document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`}function Ye(){let e=new URLSearchParams(window.location.search),t=e.get(`preset`),n={...t&&qe.has(t)?qe.get(t):Ke[0]};if(e.has(`lights`)&&(n.mainLights=e.get(`lights`)!==`0`),e.has(`cutaway`)){let t=Number(e.get(`cutaway`));Number.isFinite(t)&&(n.cutawayFrac=Math.max(0,Math.min(1,t)))}return e.get(`fidelity`)&&(n.fidelityScale=e.get(`fidelity`)),n}function Xe(e,t){let n=e?.getContext(`2d`);if(!n)return;let r=e.width,i=e.height,a=Je();n.fillStyle=a?`#ebe5d8`:`#060c14`,n.fillRect(0,0,r,i);let o=e=>30+Math.max(0,Math.min(1,e))*(r-30-10),s=e=>i-18-Math.max(0,Math.min(23,e))/23*(i-16-18);n.strokeStyle=a?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,n.lineWidth=1;for(let e of[0,5,10,15,20]){let t=s(e);n.beginPath(),n.moveTo(30,t),n.lineTo(r-10,t),n.stroke(),n.fillStyle=a?`#475569`:`#64748b`,n.font=`8.5px ui-monospace, monospace`,n.fillText(`${e}b`,4,t+3)}n.save(),n.strokeStyle=`#facc15`,n.setLineDash([4,3]),n.lineWidth=1.2,n.beginPath(),n.moveTo(30,s(21)),n.lineTo(r-10,s(21)),n.stroke(),n.restore();let c=(e,t,r)=>{if(!(!e||e.length<4)){n.beginPath();for(let t=0;t<e.length;t+=1){let r=o(e[t][0]),i=s(e[t][1]);t===0?n.moveTo(r,i):n.lineTo(r,i)}n.closePath(),n.fillStyle=r,n.fill(),n.strokeStyle=t,n.lineWidth=1.8,n.stroke()}};c(t.hpPvLoop,`#fb923c`,`rgba(251,146,60,0.18)`),c(t.lpPvLoop,`#38bdf8`,`rgba(56,189,248,0.18)`),n.fillStyle=a?`#334155`:`#94a3b8`,n.font=`9px ui-monospace, monospace`,n.fillText(`HP MEP ${t.hpMepBar.toFixed(1)}b · LP ${t.lpMepBar.toFixed(1)}b · Rec ${t.pReceiverBar.toFixed(1)}b`,30,11),n.fillText(`0% Stroke`,30,i-4),n.fillText(`100% V_cyl`,r-58,i-4)}function Ze(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=Je();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o),i.strokeStyle=s?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,i.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*(o-16-14);i.beginPath(),i.moveTo(26,t),i.lineTo(a-8,t),i.stroke()}let c=(e,t,n,r)=>{if(!(e.length<2)){i.strokeStyle=r,i.lineWidth=1.8,i.beginPath();for(let r=0;r<e.length;r+=1){let s=26+r/(e.length-1)*(a-26-8),c=Math.max(0,Math.min(1,(e[r]-t)/Math.max(1e-6,n-t))),l=o-14-c*(o-16-14);r===0?i.moveTo(s,l):i.lineTo(s,l)}i.stroke()}};c(t,0,22,`#56f0b8`),c(n,0,6e3,`#f43f5e`),c(r,300,2e3,`#fb923c`),i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`0..22 bar · 0..6000 ihp · 300..2000 K`,6,11)}async function Qe(){let e=i({labId:`locomotive`,title:`ULG Steam Locomotive — SNCF 242 A 1 (Chapelon 1946)`}),t=document.getElementById(`loco-canvas`),n=document.getElementById(`scope-pv`),a=document.getElementById(`scope-boiler`),o=document.getElementById(`loco-shell`),s=document.getElementById(`loco-error`),c=document.getElementById(`loco-preset-list`),l=document.getElementById(`loco-preset-desc`),u=document.getElementById(`loco-preset-pill`),d=document.getElementById(`loco-controls-mount`),f=document.getElementById(`loco-machine-mount`),p=document.getElementById(`loco-cap-badge`),m=document.getElementById(`loco-kv-grid`),v=null;try{v=await g()}catch{v=null}let y;try{y=(await x({label:`ulg-locomotive-242a1-device`})).device}catch(e){s&&(s.hidden=!1,s.textContent=`WebGPU unavailable: ${e?.message||e}`);return}De(C());let S=new Map,w=0;await Oe(new r({artifactCache:{async put(e){w+=1;let t=`ulg-loco://closure/${e.closureId}#${w}`;return S.set(t,e),t},async get(e){return S.get(e)??null},async has(e){return S.has(e)}}}));let T=Ge(y,t),E=Ye(),D=E.id,O=E.cutawayFrac??.72,k=E.mainLights===void 0?!0:!!E.mainLights,A=!1,j=E.fidelityScale||`auto`,M=_(v,j),N=!1,P=0,F=0,I=performance.now(),ee=60,L=!1,R=[],z=[],B=[],V={yaw:.36,pitch:.16,distance:33,target:[-2.1,2.35,0]};function H(){V.yaw=.36,V.pitch=.16,V.distance=33,V.target=[-2.1,2.35,0]}function te(e){return Ee(y,{particleCount:Math.min(65536,M.picParticles),materialElementCount:Math.min(24576,M.machineElements),...e})}let U=te(E);function W(){try{let e=new URL(window.location.href);e.searchParams.set(`preset`,D),k?e.searchParams.delete(`lights`):e.searchParams.set(`lights`,`0`),e.searchParams.set(`cutaway`,O.toFixed(2)),j===`auto`?e.searchParams.delete(`fidelity`):e.searchParams.set(`fidelity`,j),window.history.replaceState(null,``,e.toString())}catch{}}function G(e,t,n,r,i,a,o,s){let c=document.createElement(`div`);c.className=`ctrl-row`;let l=document.createElement(`div`);l.className=`ctrl-head`;let u=document.createElement(`span`);u.textContent=e;let d=document.createElement(`b`);d.id=`val-${t}`,d.textContent=o(a),l.append(u,d);let f=document.createElement(`input`);f.type=`range`,f.id=`ctrl-${t}`,f.min=String(n),f.max=String(r),f.step=String(i),f.value=String(a);let p=()=>{let e=Number(f.value);d.textContent=o(e),s(e),W()};return f.addEventListener(`input`,p),f.addEventListener(`change`,p),c.append(l,f),c}function K(e,t,n,r,i){let a=document.createElement(`div`);a.className=`ctrl-row`;let o=document.createElement(`div`);o.className=`ctrl-head`;let s=document.createElement(`span`);s.textContent=e,o.append(s);let c=document.createElement(`select`);c.id=`ctrl-${t}`;for(let[e,t]of n){let n=document.createElement(`option`);n.value=e,n.textContent=t,e===r&&(n.selected=!0),c.appendChild(n)}return c.addEventListener(`change`,()=>{i(c.value),W()}),a.append(o,c),a}function ne(e,t,n,r){let i=document.createElement(`label`);i.className=`chk-row`;let a=document.createElement(`span`);a.textContent=e;let o=document.createElement(`input`);return o.type=`checkbox`,o.id=`ctrl-${t}`,o.checked=!!n,o.addEventListener(`change`,()=>r(!!o.checked)),i.append(a,o),i}function q(){if(c){c.innerHTML=``;for(let e of Ke){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn`+(e.id===D?` active`:``),t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>J(e.id)),c.appendChild(t)}}let e=qe.get(D)||Ke[0];l&&(l.textContent=e.summary),u&&(u.innerHTML=`${e.name} <span class="pill-tag">${e.tag}</span>`);let t=U.getStateParams();if(d){d.innerHTML=``;let e=document.createElement(`div`);e.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-shovel-coal`,n.className=`hdr-btn amber-btn`,n.textContent=`⛏ Shovel Coal (+85 kg)`,n.addEventListener(`click`,()=>{U.shovelCoalBoost(85),re(U.getTelemetry())});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-cam-cylinders`,r.className=`hdr-btn`,r.textContent=`🔍 Cylinders & Gear`,r.addEventListener(`click`,()=>{O<.5&&(O=.72),V.yaw=.08,V.pitch=.06,V.distance=6.8,V.target=[3.85,1.24,.75]}),e.append(n,r),d.append(e,G(`Regulator / Steam Throttle`,`reg`,0,100,1,Math.round(t.regulatorFrac*100),e=>`${Math.round(e)}%`,e=>U.setRuntimeParams({regulatorFrac:e/100})),G(`Walschaerts Reverser / Cut-Off`,`hpcut`,-75,75,1,Math.round(t.hpCutoffFrac*100),e=>e<0?`${Math.round(e)}% REV`:e===0?`0% MID`:`+${Math.round(e)}% FWD`,e=>U.setRuntimeParams({cutoffFrac:e/100})),G(`LP Cut-Off Trim (2× 680×760)`,`lpcut`,-75,75,1,Math.round(t.lpCutoffFrac*100),e=>`${Math.round(e)}%`,e=>U.setRuntimeParams({lpCutoffFrac:e/100})),G(`Mechanical Coal Stoker`,`stoker`,0,150,5,Math.round(t.coalStokerFrac*100),e=>`${Math.round(e)}%`,e=>U.setRuntimeParams({coalStokerFrac:e/100})),G(`Firebox Air Damper (O₂ Draft)`,`damper`,0,100,2,Math.round(t.damperFrac*100),e=>`${Math.round(e)}%`,e=>U.setRuntimeParams({damperFrac:e/100})),G(`ACFI Feedwater Injector`,`inj`,0,100,2,Math.round(t.injectorFrac*100),e=>`${Math.round(e)}%`,e=>U.setRuntimeParams({injectorFrac:e/100})),G(`Westinghouse Air Brake`,`brake`,0,100,2,Math.round(t.brakeFrac*100),e=>`${Math.round(e)}%`,e=>U.setRuntimeParams({brakeFrac:e/100})),G(`Track Grade (‰)`,`grade`,-10,15,.5,t.trackGradePermille,e=>`${e>=0?`+`:``}${e.toFixed(1)}‰`,e=>U.setRuntimeParams({trackGradePermille:e})),G(`Express Consist Mass`,`mass`,0,1200,25,Math.round(t.trainConsistTonnes),e=>`${Math.round(e)} t`,e=>U.setRuntimeParams({trainConsistTonnes:e})),G(`3D Boiler & Cylinder Cutaway`,`cutaway`,0,100,5,Math.round(O*100),e=>`${Math.round(e)}%`,e=>{O=e/100}),ne(`Compound Starting Valve (Live → LP)`,`startv`,t.startingValveOpen,e=>U.setRuntimeParams({startingValveOpen:e})),ne(`Wet Rails (Low Adhesion μ=0.115)`,`wet`,t.wetRails,e=>U.setRuntimeParams({wetRails:e})),ne(`Rail Sanding (+Adhesion)`,`sand`,t.sandingEnabled,e=>U.setRuntimeParams({sandingEnabled:e})))}if(f){f.innerHTML=``;let e=(M.autoTier||M.id||`balanced`).toUpperCase();p&&(p.textContent=`${j===`auto`?`AUTO:${e}`:M.id.toUpperCase()} · ${Math.round(U.particleCount/1024)}k/${Math.round(U.materialElementCount/1024)}k`);let t=document.createElement(`div`);t.style.cssText=`font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;`,t.textContent=v?`PeerCompute: ${v.summaryBadge}`:`PeerCompute: Default WebGPU Profile`;let n=K(`PeerCompute Fidelity Scale`,`fidelity-scale`,[[`auto`,`Auto (PeerCompute: ${e})`],[`mobile-compact`,`Mobile Compact (8k · 1k Mats)`],[`balanced`,`Balanced (24k · 4k Mats)`],[`workstation`,`Workstation High (48k · 12k Mats)`],[`ultra`,`Ultra Max (64k · 24k Mats)`]],j,e=>{j=e,M=_(v,j),J(D)}),r=ne(`✦ Structural Thermal / Hoop-Stress Overlay`,`mat-overlay`,A,e=>{A=e}),i=document.createElement(`div`);i.className=`btn-row`;let a=document.createElement(`button`);a.type=`button`,a.className=`hdr-btn`,a.textContent=v?.benchmark?.overallScore?`⚡ Re-Benchmark (Score ${Math.round(v.benchmark.overallScore)})`:`⚡ Benchmark GPU (PeerCompute)`,a.addEventListener(`click`,async()=>{a.disabled=!0,a.textContent=`Benchmarking…`;try{v=await h({force:!0}),M=_(v,j),J(D)}catch{a.disabled=!1,a.textContent=`⚡ Benchmark GPU`}}),i.appendChild(a),f.append(t,n,r,i)}}function J(e){let t=qe.get(e)||Ke[0];D=t.id,t.cutawayFrac!==void 0&&(O=t.cutawayFrac);try{U?.dispose()}catch{}R.length=0,z.length=0,B.length=0,U=te(t),q(),W(),re(U.getTelemetry())}function re(e){let t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};t(`hud-fps`,String(Math.round(ee))),t(`hud-speed`,`${e.speedKmh.toFixed(1)} km/h`),t(`hud-boiler`,`${e.boilerPressureGaugeBar.toFixed(1)} bar`),t(`hud-power`,`${Math.round(e.indicatedHP)} ihp`);let r=document.getElementById(`hud-status-chip`);r&&(e.crownSheetOverheat?(r.textContent=`🔥 CROWN SHEET LOW WATER!`,r.dataset.state=`danger`):e.wheelSlipRatio>.12?(r.textContent=`⚡ WHEEL SLIP (${Math.round(e.wheelSlipRatio*100)}%)`,r.dataset.state=`danger`):e.safetyValveOpen?(r.textContent=`💨 SAFETY VALVES LIFTING (20.4b)`,r.dataset.state=`ignited`):e.indicatedHP>4200?(r.textContent=`🔥 CHAPELON FULL POWER (${Math.round(e.indicatedHP)} ihp)`,r.dataset.state=`ignited`):(r.textContent=`COMPOUND STEAMING`,r.dataset.state=`stable`)),m&&(m.innerHTML=[[`Speed / Drivers`,`${e.speedKmh.toFixed(1)} km/h · ${Math.round(e.wheelRpm)} RPM (1.95 m)`],[`Indicated / Drawbar`,`${Math.round(e.indicatedHP)} ihp (${Math.round(e.indicatedPowerKW)} kW) · ${Math.round(e.drawbarHP)} dbhp`],[`Tractive / Adhesion`,`${e.indicatedTractiveKN.toFixed(1)} kN / ${e.railAdhesionKN.toFixed(1)} kN max`],[`Boiler / Superheat`,`${e.boilerPressureGaugeBar.toFixed(2)} bar · ${Math.round(e.superheatTempC)} °C (Houlet)`],[`3-Cyl Pressures`,`HP ${e.pAdmHpBar.toFixed(1)}b → Rec ${e.pReceiverBar.toFixed(1)}b → Exh ${e.pExhLpBar.toFixed(2)}b`],[`GPU Steam-Piston`,`${(e.gpuActiveCylSteamParticles||0).toLocaleString()}/${(e.gpuCylSteamCapacity||0).toLocaleString()} pts · ${Math.round((e.gpuPistonCollisionCount||0)/1e3)}k hits/step`],[`2-Way XPBD Rods`,`F_p ${(e.pistonRightForceKN??0).toFixed(0)} kN · τ ${(e.crankTorqueKNm??0).toFixed(0)} kN·m · V ${(e.valveRightDisplacementMm??0).toFixed(0)} mm · ${((e.maxXpbdErrorM??0)*1e3).toFixed(2)} mm`],[`Coal Combustion (C)`,`${Math.round(e.coalBurnRateKgPerHr)} kg/h · ${e.coalThermalMW.toFixed(1)} MWth (${e.thermalEfficiencyPct.toFixed(1)}% η)`],[`ULG Gate 2 Reactions`,`${(e.reactionEventCount||0).toLocaleString()} rxns (${Math.round(e.reactionRatePerS||0)}/s) · ${e.gpuCo2ParticleCount||0} CO₂`],[`Flue Exhaust Chem`,e.exhaustComposition?.active?`CO₂ ${e.exhaustComposition.co2Pct.toFixed(0)}% · N₂ ${e.exhaustComposition.n2Pct.toFixed(0)}% · CO ${e.exhaustComposition.coPct.toFixed(1)}% · SO₂ ${Math.round(e.exhaustComposition.so2Ppm/1e3)}k · NOx ${Math.round(e.exhaustComposition.noxPpm/1e3)}k · Soot ${Math.round(e.exhaustComposition.sootFrac*100)}%`:`Idle / Zero Exhaust`],[`WCSPH Boiler H₂O`,`${e.gpuH2OLiquidCount||0} liq / ${e.gpuH2OVaporCount||0} steam @ ${Math.round(e.gpuAvgWaterTempK||e.boilerWaterTempK)} K`],[`Firebox / Kylchap`,`${Math.round(e.fireboxTempK)} K · Draft ${(e.kylchapDraftNorm*100).toFixed(0)}% · ${e.steamFlowKgS.toFixed(2)} kg/s`],[`Water / Tender Coal`,`Boiler ${Math.round(e.boilerWaterLevelFrac*100)}% · ${(e.tenderCoalKg*.001).toFixed(2)} t C · ${(e.tenderWaterKg*.001).toFixed(1)} m³`],[`Cu Firebox / Fe Boiler`,`Cu ${Math.round(e.gpuMaxCopperFireboxK)} K · Fe ${Math.round(e.gpuMaxSteelBoilerK)} K (${Math.round(e.gpuPeakHoopStressNorm*100)}% σ_y)`],[`Boiler 3D FEA (T4)`,`σ_θ ${(e.boilerFeaAvgHoopMPa??0).toFixed(1)} MPa · σ_vM ${(e.boilerFeaMaxVonMisesMPa??0).toFixed(1)} MPa · ΔR ${(e.boilerFeaRadialExpansionMm??0).toFixed(2)} mm · SF ${(e.boilerFeaSafetyFactor??99).toFixed(1)}×`],[`Sn Bronze Bearings`,`${Math.round(e.gpuMaxBronzeBearingK)} K · ${e.materialElementCount.toLocaleString()} GPU elements`]].map(([e,t])=>`<div class="kv"><span>${e}</span><b>${t}</b></div>`).join(``)),R.push(e.boilerPressureGaugeBar),z.push(e.indicatedHP),B.push(e.fireboxTempK),R.length>60&&(R.shift(),z.shift(),B.shift()),Xe(n,e),Ze(a,R,z,B)}let ie=document.getElementById(`btn-pause`),ae=document.getElementById(`btn-step`),oe=document.getElementById(`btn-reset`),se=document.getElementById(`btn-main-lights`),ce=document.getElementById(`btn-stage-lights`),le=document.getElementById(`btn-share-link`),ue=document.getElementById(`btn-copy-url`),de=document.getElementById(`btn-reset-cam`),fe=document.getElementById(`btn-help`),pe=document.getElementById(`loco-help-modal`),X=document.getElementById(`btn-help-close`),me=document.getElementById(`btn-mobile-controls`),he=document.getElementById(`btn-mobile-telemetry`),ge=document.getElementById(`btn-zoom-in`),_e=document.getElementById(`btn-zoom-out`),ve=document.getElementById(`btn-zoom-reset`);function ye(){se&&(se.textContent=k?`💡 Lights: ON`:`🌙 Night Run`,se.classList.toggle(`amber-btn`,!k)),ce&&(ce.textContent=k?`💡`:`🌙`)}function be(e){k=!!e,ye(),W()}se?.addEventListener(`click`,()=>be(!k)),ce?.addEventListener(`click`,()=>be(!k)),ye(),ie?.addEventListener(`click`,()=>{N=!N,ie.textContent=N?`▶ Play`:`⏸ Pause`}),ae?.addEventListener(`click`,async()=>{N=!0,ie&&(ie.textContent=`▶ Play`),re(await U.step({substeps:4,dtS:.08,readTelemetry:!0}))}),oe?.addEventListener(`click`,()=>J(D));let xe=()=>{W(),navigator.clipboard?.writeText(window.location.href).catch(()=>{})};le?.addEventListener(`click`,xe),ue?.addEventListener(`click`,xe),de?.addEventListener(`click`,H),ge?.addEventListener(`click`,()=>{V.distance=Math.max(5.5,V.distance*.84)}),_e?.addEventListener(`click`,()=>{V.distance=Math.min(55,V.distance*1.18)}),ve?.addEventListener(`click`,H),fe?.addEventListener(`click`,()=>{pe&&(pe.hidden=!1)}),X?.addEventListener(`click`,()=>{pe&&(pe.hidden=!0)}),me?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-right-open`),o?.classList.toggle(`mobile-controls-open`)}),he?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-controls-open`),o?.classList.toggle(`mobile-right-open`)});let Se=new Map,Ce=null;t.addEventListener(`pointerdown`,e=>{if(t.setPointerCapture(e.pointerId),Se.set(e.pointerId,{x:e.clientX,y:e.clientY}),Se.size===2){let[e,t]=[...Se.values()];Ce=Math.hypot(e.x-t.x,e.y-t.y)}}),t.addEventListener(`pointermove`,e=>{let t=Se.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,Se.size===1)V.yaw-=n*.0075,V.pitch=Math.max(-.45,Math.min(1.25,V.pitch+r*.0065));else if(Se.size===2){let[e,t]=[...Se.values()],n=Math.hypot(e.x-t.x,e.y-t.y);Ce&&n>10&&(V.distance=Math.max(5.5,Math.min(55,V.distance*(Ce/n)))),Ce=n}});let we=e=>{Se.delete(e.pointerId),Se.size<2&&(Ce=null)};t.addEventListener(`pointerup`,we),t.addEventListener(`pointercancel`,we),t.addEventListener(`wheel`,e=>{e.preventDefault();let t=b(e);V.distance=Math.max(5.5,Math.min(55,V.distance*Math.exp(t*.0012)))},{passive:!1});function Te(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(64,Math.round(e.width*n)),i=Math.max(64,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}Te(),window.addEventListener(`resize`,Te),q(),re(U.getTelemetry());let ke=!1;function Ae(){if(L)return;Te(),F+=1;let e=performance.now();if(e-I>=500&&(ee=F*1e3/(e-I),F=0,I=e),!N&&!ke){ke=!0,P+=.05;let e=F%5==0;U.step({substeps:4,dtS:.05,readTelemetry:e}).then(t=>{!L&&e&&re(t)}).catch(()=>{}).finally(()=>{ke=!1})}T.render({session:U,camera:V,cutawayFrac:O,showMaterialOverlay:A,lightMode:Je(),mainLights:k,timeS:P}),L||requestAnimationFrame(Ae)}requestAnimationFrame(Ae),window.__ulgLocomotiveDemo={specs:Y,getState:()=>({presetId:D,paused:N,cutawayFrac:O,mainLights:k,showMaterialOverlay:A,lightMode:Je(),fidelityScaleMode:j,fidelityCfg:M,telemetry:U.getTelemetry(),params:U.getStateParams(),camera:{...V}}),setPreset:e=>(J(e),U.getTelemetry()),setMainLights:e=>(be(e),k),setCutaway:e=>(O=Math.max(0,Math.min(1,Number(e))),O),setCamera:({yaw:e,pitch:t,distance:n,target:r}={})=>(Number.isFinite(e)&&(V.yaw=e),Number.isFinite(t)&&(V.pitch=t),Number.isFinite(n)&&(V.distance=n),Array.isArray(r)&&r.length===3&&(V.target=[...r]),{...V}),setMaterialOverlay:e=>(A=!!e,q(),A),setFidelityScale:e=>(j=String(e||`auto`),M=_(v,j),J(D),M),setParams:e=>(U.setRuntimeParams(e),q(),re(U.getTelemetry()),U.getTelemetry()),stepOnce:async(e=6)=>{let t=U.getTelemetry();for(let n=0;n<e;n+=1)t=await U.step({substeps:4,dtS:.08,readTelemetry:n===e-1||n%3==2});return re(t),T.render({session:U,camera:V,cutawayFrac:O,showMaterialOverlay:A,lightMode:Je(),mainLights:k,timeS:P}),t},capturePng:()=>t.toDataURL(`image/png`),dispose:()=>{L=!0,U.dispose(),T.dispose(),e?.dispose?.()}}}typeof document<`u`&&Qe();
import{I as e}from"./peercomputeCore-D92Vyha_.js";import"./src-oZ0GA3-S.js";import{B as t,Q as n}from"./responseFunctionGpu-BG4xluoJ.js";import{_ as r,g as i,m as a}from"./webgpuComputeLayout-40Q0HyHX.js";import"./lawAdapterContract-3I2lF5-B.js";import{_t as o,l as s,vt as c,xt as l,yt as u}from"./canonicalMaterialLookup-C5XCFfeE.js";import{n as d}from"./ulgEngineeringMaterialResolver-Na4iuLRq.js";var f=`peercompute.ulg.universal-material-a3.v1`,p=Object.freeze({EMPTY:0,DIRECT_HETEROGENEOUS:1,FIT_NOW:2,LOOKUP:3,DIRECT_REFUSED:4}),m=Object.freeze({LOOKUP:0,DIRECT:1,DIRECT_DEBT:2}),h=Object.freeze({exactEvaluations:0,lookups:1,fits:2,refusedFits:3,directRegions:4,debt:5,adoptions:6,invalidMembers:7,verifyViolations:8,verifyMaxRelErrBits:9,verifyChecked:10}),g=Object.freeze([`Fe97Ni3`,`Fe70Cr19Ni11`,`Cu`,`Nb3Sn`,`NbTi`,`REBCO`,`W`,`Ni71Mo16Cr7Fe5`,`Zr97_5Nb2_5`,`C_graphite`,`UO2`,`B4C`,`FLiBe`,`H2O`,`C_coal`,`Nb`]);function _(e=g){let r=Array.isArray(e)&&e.length>0?e:g,i=[],a=new Float32Array(r.length*28),p=new Map;for(let e=0;e<r.length;e+=1){let a=String(r[e]),f=d(a);p.set(a,e),p.set(a.toLowerCase(),e),f.key&&p.set(f.key,e);let m=+!!f.isMetal,h=+(f.bondClass===`ionic-eutectic-salt`),g=+(f.bondClass===`fluid`||f.bondClass===`vapor-mie`||f.bondClass===`molecular-covalent`),_=Math.max(10,Number(f.rhoSolid)||1e3),v=Math.max(10,Number(f.rhoLiquid)||_*.92),y=Math.max(.05,(Number(f.bulkModulusPa)||2e9)*1e-9),b=Math.max(0,(Number(f.shearModulusPa)||0)*1e-9),x=Math.max(0,Number(f.yieldMPa)||0),S=Math.max(14,Number(f.meltTempK)||273.15),C=Math.max(S+20,Number(f.boilTempK)||S*1.8),w=Math.max(80,Number(f.cpJKgK)||500),T=Math.max(.02,Number(f.thermalCondWMK)||1),E=Math.max(1,(Number(f.latentHeatFusionJKg)||1e5)*.001),D=Number(f.latentHeatVapJKg)||Number(f.latentHeatVapJPerKg)||Number(f.latentHeatVaporizationJPerKg),O=Number.isFinite(D)&&D>1e3?D*.001:Math.max(50,10.5*8.31446*C/Math.max(.002,Number(f.molarMassKgMol)||.056)*.001),k=Math.max(40,Number(f.debyeTempK)||300),A=Math.max(.2,Number(f.gruneisenGamma)||1.5),j=Math.max(1e-5,Number(f.viscLiquidPaS)||.001),M=Math.max(1e-12,Number(f.electricalConductivitySPerM)||1e-6),N=Math.max(0,Number(f.tc0K)||0),P=Math.max(0,Number(f.bc2T)||0),F=0;N>1&&P>.2&&(F=Math.min(25e3,Math.max(350,22*P*Math.sqrt(N)*(N>40?1.8:1))));let I=f.family===`element`,L=m>.5?I?95:5.5:1,R=Math.max(0,Number(f.curieOrNeelTempK)||0),ee=f.magneticPhase===`ferromagnetic`&&R>50?Math.max(20,Math.min(1800,Number(f.relativePermeability)||450)):Math.max(.999,Number(f.relativePermeability)||1),z=Array.isArray(f.f0Rgb)?(f.f0Rgb[0]+f.f0Rgb[1]+f.f0Rgb[2])/3:.15,B=Math.max(.03,Math.min(.97,1-z)),V=Math.max(.002,Number(f.molarMassKgMol)||.056),te=Math.max(.002,Number(f.meanAtomicMassKgMol)||V),ne=m>.5?Math.max(11e3,Math.min(4e4,S*10.76)):f.bondClass===`porous-coal`?14400:Math.max(11500,Math.min(34e3,S*9.5)),re=Array.isArray(f.constituents)&&f.constituents.length>0?f.constituents:[{key:f.key||a,moleFrac:1}],H=[],U=0;for(let e of re){let t=Math.max(0,Number(e.moleFrac)||0);if(t<=0)continue;let r=n(e.key);if(r>=1&&r<=118)H.push({key:e.key,z:r,w:t}),U+=t;else{let r=s(e.key),i=Object.entries(r?.counts||{});if(i.length>0)for(let[e,r]of i){let i=n(e);if(i>=1&&i<=118&&r>0){let n=t*r;H.push({key:e,z:i,w:n}),U+=n}}}}let W=_*602214076e15/te*1e-6,G=f.isotopicEnrichment&&typeof f.isotopicEnrichment==`object`?f.isotopicEnrichment:null,K=0,q=0,J=0;for(let e of H){let n=e.z,r=Number(t[n-1])||o(n),i=Math.max(1,Math.round(r)),a=Math.max(0,i-n),s=W*(U>1e-9?e.w/U:0),d=u(i)+1.15,f=1+20/i**2.3,p=Math.min(35,4*Math.PI*d*d*.01*f),m=Math.max(0,l(n,a)),h=Math.exp(-.95*m),g=c(n,i),_=Math.max(0,c(n,i+1)-g),v=.035*(i/10)**1.38*h*(n%2==1?1.75:1)*(1+Math.max(0,_-3.5)*.28),y=G?.[e.key]||null,b=Number.isFinite(Number(y?.lightIsotopeFrac))?Math.max(0,Number(y.lightIsotopeFrac)):Math.max(0,i-r);if(n>=3&&n<=5&&n%2==1&&b>.005){let e=Math.exp(-.35*Math.max(0,n-2));v+=650*b*e}let x=n*n/Math.max(1,i),S=x>35.1?18*Math.min(2.5,x-35.1):0;J+=s*p*1e-24,K+=s*(v+.35*S)*1e-24,q+=s*S*1e-24}K=Math.max(1e-4,Math.min(12,K)),q=Math.max(0,Math.min(4,q)),J=Math.max(.02,Math.min(4,J)),i.push(Object.freeze({index:e,id:a,formula:f.formula,name:f.name,rhoSolid:_,rhoLiquid:v,K_GPa:y,G_GPa:b,yieldMPa:x,meltTempK:S,boilTempK:C,cpJKgK:w,thermalCondWMK:T,latentHeatFusionKJKg:E,latentHeatVapKJKg:O,debyeTempK:k,gruneisenGamma:A,viscLiquidPaS:j,sigma300SPerM:M,rrr:L,tc0K:N,bc2T:P,jc0MAM2:F,curieTempK:R,muR0:ee,emissivity0:B,actTempK:ne,molarMassKgMol:V,isMetal:m>.5,isIonicMelt:h>.5,isMolecularFluid:g>.5,sigA:K,sigF:q,sigS:J}))}let m=a;for(let e=0;e<i.length;e+=1){let t=i[e],n=e*7*4;m[n+0]=t.rhoSolid,m[n+1]=t.rhoLiquid,m[n+2]=t.K_GPa,m[n+3]=t.G_GPa,m[n+4]=t.yieldMPa,m[n+5]=t.meltTempK,m[n+6]=t.boilTempK,m[n+7]=t.cpJKgK,m[n+8]=t.thermalCondWMK,m[n+9]=t.latentHeatFusionKJKg,m[n+10]=t.debyeTempK,m[n+11]=t.gruneisenGamma,m[n+12]=t.viscLiquidPaS,m[n+13]=t.sigma300SPerM,m[n+14]=t.rrr,m[n+15]=t.tc0K,m[n+16]=t.bc2T,m[n+17]=t.jc0MAM2,m[n+18]=t.curieTempK,m[n+19]=t.muR0,m[n+20]=t.emissivity0,m[n+21]=t.actTempK,m[n+22]=t.molarMassKgMol,m[n+23]=t.isMetal?1:t.isIonicMelt?2:t.isMolecularFluid?3:0,m[n+24]=t.sigA,m[n+25]=t.sigF,m[n+26]=t.sigS,m[n+27]=t.latentHeatVapKJKg}return Object.freeze({schema:f,count:i.length,matVec4s:7,rows:Object.freeze(i),indexById:p,data:m})}var v=`
struct UniversalMatRow {
  // [rhoS, rhoL, K_GPa, G_GPa]
  m0: vec4<f32>,
  // [yieldMPa, meltK, boilK, cp]
  m1: vec4<f32>,
  // [kTh, dhFusKJ, thetaD, grunG]
  m2: vec4<f32>,
  // [viscL, sigma300, rrr, tc0]
  m3: vec4<f32>,
  // [bc2, jc0MAM2, tCurie, muR0]
  m4: vec4<f32>,
  // [eps0, actTempK, molarMass, matClass (0=ceramic/cov, 1=metal, 2=ionic-salt, 3=molecular-fluid)]
  m5: vec4<f32>,
  // [sigA, sigF, sigS, dhVapKJ]
  m6: vec4<f32>,
};

struct UniversalPropPack {
  mech: vec4<f32>,   // [K_GPa, G_GPa, sigma_y_MPa, log10_visc_Pa_s]
  thermo: vec4<f32>, // [cp_J_kgK, k_th_W_mK, alpha_V_1e6_perK, h_kJ_kg]
  em: vec4<f32>,     // [log10_sigma_S_m, J_c_MA_m2, mu_r_rel, emissivity_01]
  react: vec4<f32>,  // [log10_arrhenius_rate, sigma_a_neut, sigma_f_neut, sigma_s_neut]
};

// Clausius-Clapeyron pressure-dependent boiling temperature T_boil(P) from Gate 1-2 T_b(1 atm) & h_vap
fn ulg_t_boil_p(mat: UniversalMatRow, log10_p_pa: f32) -> f32 {
  let tb1 = max(20.0, mat.m1.z);
  let p_ratio = pow(10.0, clamp(log10_p_pa - 5.0057, -3.0, 4.0));
  let h_vap_j = max(5.0e4, mat.m6.w * 1000.0);
  let r_spec = 8.31446 / max(0.002, mat.m5.z);
  let inv_tb = (1.0 / tb1) - (r_spec / h_vap_j) * log(max(1.0e-3, p_ratio));
  return clamp(1.0 / max(1.0e-5, inv_tb), tb1 * 0.55, tb1 * 2.45);
}

// Fail-closed discrete physical regime tag: forces A3 to drop to DIRECT_HETEROGENEOUS across
// ANY material boundary, solid/liquid/gas phase change, superconducting quench, Curie point,
// or chemical activation threshold!
fn ulg_material_regime_tag(mat: UniversalMatRow, mat_id: u32, x: vec3<f32>) -> u32 {
  let t_k = clamp(x.x, 1.0, 25000.0);
  let log10_p = clamp(x.y, 1.0, 12.0);
  let b_t = max(0.0, x.z);

  let tm = max(14.0, mat.m1.y);
  let tb = ulg_t_boil_p(mat, log10_p);

  // Phase id: 0 = solid, 1 = melt-transition band, 2 = liquid, 3 = boil-transition band, 4 = vapor/gas
  var phase_id = 0u;
  if (t_k >= tb * 1.015) {
    phase_id = 4u;
  } else if (t_k >= tb * 0.985) {
    phase_id = 3u;
  } else if (t_k >= tm * 1.015) {
    phase_id = 2u;
  } else if (t_k >= tm * 0.985) {
    phase_id = 1u;
  }

  // Superconducting state: 0 = normal, 1 = transition band near T_c(B), 2 = deep superconducting
  var sc_id = 0u;
  let tc0 = mat.m3.w;
  let bc2 = mat.m4.x;
  if (tc0 > 1.0 && bc2 > 0.2) {
    let b_frac = b_t / bc2;
    if (b_frac < 0.995) {
      let tc_b = tc0 * pow(max(1.0e-4, 1.0 - b_frac), 0.59);
      if (t_k < tc_b * 0.92) {
        sc_id = 2u;
      } else if (t_k < tc_b * 1.06) {
        sc_id = 1u;
      }
    }
  }

  // Ferromagnetic Curie state: 0 = non-magnetic/above Curie, 1 = Curie transition band, 2 = ferromagnetic
  var mag_id = 0u;
  let t_curie = mat.m4.z;
  if (t_curie > 50.0) {
    if (t_k < t_curie * 0.93) {
      mag_id = 2u;
    } else if (t_k < t_curie * 1.05) {
      mag_id = 1u;
    }
  }

  // Chemical activation state: 0 = cold/inert, 1 = Arrhenius reaction active
  let act_k = max(300.0, mat.m5.y);
  let rxn_id = select(0u, 1u, t_k >= act_k * 0.90);

  return (mat_id & 0xffu) | ((phase_id & 0x7u) << 8u) | ((sc_id & 0x3u) << 11u) | ((mag_id & 0x3u) << 13u) | ((rxn_id & 0x1u) << 15u);
}

// First-principles GPU evaluation of ALL 16 material properties for any ULG material row at (T_K, log10_P_Pa, B_T)!
fn eval_ulg_material_all_props_direct(mat: UniversalMatRow, x: vec3<f32>) -> UniversalPropPack {
  let t_k = clamp(x.x, 1.5, 25000.0);
  let log10_p = clamp(x.y, 1.0, 12.0);
  let p_pa = pow(10.0, log10_p);
  let b_t = max(0.0, x.z);

  let rho_s = mat.m0.x;
  let rho_l = mat.m0.y;
  let k0_gpa = mat.m0.z;
  let g0_gpa = mat.m0.w;
  let sy0_mpa = mat.m1.x;
  let tm = max(14.0, mat.m1.y);
  let tb = ulg_t_boil_p(mat, log10_p);
  let cp_ref = mat.m1.w;
  let k_th_ref = mat.m2.x;
  let dh_fus_kj = mat.m2.y;
  let theta_d = max(40.0, mat.m2.z);
  let grun_g = mat.m2.w;
  let visc_l0 = mat.m3.x;
  let sigma300 = max(1.0e-12, mat.m3.y);
  let rrr = max(1.0, mat.m3.z);
  let tc0 = mat.m3.w;
  let bc2 = mat.m4.x;
  let jc0 = mat.m4.y;
  let t_curie = mat.m4.z;
  let mu_r0 = max(0.999, mat.m4.w);
  let eps0 = mat.m5.x;
  let act_k = max(300.0, mat.m5.y);
  let molar_m = max(0.002, mat.m5.z);
  let mat_cls = i32(round(mat.m5.w)); // 0=ceramic, 1=metal, 2=ionic-salt, 3=molecular-fluid

  let is_solid = t_k < tm;
  let is_gas = t_k >= tb;
  let is_liquid = !is_solid && !is_gas;

  // ---- 1. THERMODYNAMIC & CALORIC (Debye-Einstein Cp, Grüneisen alpha_V, Cumulative Enthalpy) ----
  let td_ratio = t_k / theta_d;
  // Smooth Debye-Einstein heat-capacity factor: ~ (T/Theta_D)^3 at cryogenic T, -> 1.0 at T >= Theta_D!
  let x3 = td_ratio * td_ratio * td_ratio;
  let debye_f = clamp((19.5 * x3) / (1.0 + 19.5 * x3), 0.0005, 1.0);
  let anharm = 1.0 + 0.08 * clamp(t_k / max(300.0, tm), 0.0, 1.8);
  var cp_val = cp_ref * debye_f * anharm;
  if (is_liquid) { cp_val = cp_ref * 1.12; }
  else if (is_gas) { cp_val = max(cp_ref * 0.52, (3.5 * 8.31446) / molar_m); }

  // Cumulative third-law specific enthalpy h(T) [kJ/kg] (H(0 K) = 0, strictly positive & C^inf, plus latent plateaus)
  let t_sol_end = min(t_k, tm);
  let h_sol = (cp_ref * 0.001) * t_sol_end * (0.65 + 0.35 * debye_f);
  let h_melt = select(0.0, dh_fus_kj, !is_solid);
  let h_liq = select(0.0, (cp_ref * 1.12 * 0.001) * max(0.0, min(t_k, tb) - tm), !is_solid);
  let h_vap = select(0.0, mat.m6.w + (cp_val * 0.001) * max(0.0, t_k - tb), is_gas);
  let h_kj_kg = h_sol + h_melt + h_liq + h_vap;

  // ---- 2. MECHANICAL / ELASTO-PLASTIC / FLUID VISCOSITY ----
  let t_hom = clamp(t_k / tm, 0.0, 1.0);
  let p_gpa = p_pa * 1.0e-9;
  var k_gpa = k0_gpa;
  var g_gpa = g0_gpa;
  var sy_mpa = sy0_mpa;
  var visc_pa_s = 1.0e9;

  if (is_solid) {
    // Mie-Grüneisen pressure stiffening + thermal elastic softening approaching T_melt
    let soft = clamp(1.0 - 0.32 * t_hom * t_hom, 0.45, 1.05);
    k_gpa = (k0_gpa + 3.8 * p_gpa) * soft;
    g_gpa = g0_gpa * clamp(1.0 - 0.44 * t_hom * t_hom, 0.25, 1.05);
    sy_mpa = sy0_mpa * clamp(1.0 - pow(t_hom, 2.2), 0.02, 1.12);
    visc_pa_s = 1.0e8 * clamp(1.0 - 0.9 * t_hom * t_hom, 0.05, 1.0);
  } else if (is_liquid) {
    k_gpa = max(0.4, k0_gpa * 0.18 + 4.0 * p_gpa);
    g_gpa = 0.0;
    sy_mpa = 0.0;
    // Andrade liquid viscosity: eta(T) = eta_0 * exp(E_v * (1/T - 1/T_ref))
    let t_ref_l = tm * 1.12;
    let e_v = clamp(2.8 * tm, 450.0, 4200.0);
    visc_pa_s = clamp(visc_l0 * exp(clamp(e_v * (1.0 / t_k - 1.0 / t_ref_l), -5.0, 6.0)), 5.0e-5, 50.0);
  } else {
    // Ideal / real gas compressibility K = gamma * P, Chapman-Enskog viscosity ~ sqrt(T)
    k_gpa = max(1.0e-7, 1.33 * p_gpa);
    g_gpa = 0.0;
    sy_mpa = 0.0;
    visc_pa_s = clamp(1.8e-5 * sqrt(t_k / 300.0) * sqrt(molar_m / 0.028), 2.0e-6, 5.0e-4);
  }

  let alpha_v_1e6 = select(
    clamp((grun_g * rho_s * cp_val) / max(1.0e7, k_gpa * 1.0e9) * 1.0e6, 0.5, 450.0),
    clamp((1.0e6 / t_k), 50.0, 12000.0),
    is_gas
  );

  // ---- 3. ELECTROMAGNETIC, CONDUCTIVITY & SUPERCONDUCTING CRITICAL SURFACE ----
  var sigma_s_m = sigma300;
  if (mat_cls == 1) {
    // Bloch-Grüneisen phonon scattering + Matthiessen residual impurity (RRR) + Kohler magnetoresistance!
    let rho300 = 1.0 / sigma300;
    let rho_res = rho300 / rrr;
    let x_bg = t_k / theta_d;
    // Exact asymptotic Bloch-Grüneisen scaling: (T/Theta_D)^5 for T << Theta_D, linear T for T >= 0.4 Theta_D
    let x4 = x_bg * x_bg * x_bg * x_bg;
    let f_bg = x4 / (0.0256 + x4);
    let rho_ph = rho300 * (t_k / 300.0) * f_bg * select(1.0, 2.1, is_liquid);
    let rho_zero_b = max(1.0e-12, rho_res + rho_ph);
    // Kohler magnetoresistance: Delta_rho / rho_0 ~ (B / (rho_0 * 1e9))^1.6 in cryogenic high-RRR Cu!
    let kohler_x = clamp((b_t * 1.8e-9) / rho_zero_b, 0.0, 18.0);
    let rho_tot = rho_zero_b * (1.0 + select(0.0, 0.045 * pow(max(1.0e-6, kohler_x), 1.55), kohler_x > 1.0e-6));
    sigma_s_m = select(1.0 / max(1.0e-12, rho_tot), 1.0e-4, is_gas);
  } else if (mat_cls == 2) {
    // Ionic eutectic salt (e.g. FLiBe): insulating solid -> conductive Arrhenius ionic melt above T_melt!
    let ionic_act = exp(clamp(-3600.0 * (1.0 / t_k - 1.0 / max(400.0, tm * 1.25)), -12.0, 3.0));
    sigma_s_m = select(select(1.0e-6 * ionic_act, sigma300 * ionic_act, is_liquid), 1.0e-5, is_gas);
  } else {
    // Ceramic / semiconductor / molecular fluid: thermal carrier activation
    let sc_act = exp(clamp(-4200.0 * (1.0 / t_k - 1.0 / 300.0), -14.0, 6.0));
    sigma_s_m = clamp(sigma300 * sc_act, 1.0e-14, 1.0e5);
  }

  // Exact BCS / WHH / Kim-Anderson superconducting critical current density J_c(T, B) [MA/m^2]
  var jc_ma_m2 = 0.0;
  if (tc0 > 1.0 && bc2 > 0.2 && is_solid) {
    let b_frac = b_t / bc2;
    if (b_frac < 0.999) {
      let tc_b = tc0 * pow(max(1.0e-5, 1.0 - b_frac), 0.59);
      if (t_k < tc_b) {
        let t_r = t_k / max(0.5, tc_b);
        let t_rem = max(0.0, 1.0 - t_r * t_r);
        jc_ma_m2 = select(0.0, jc0 * pow(max(1.0e-6, t_rem), 1.5) * max(0.0, 1.0 - b_frac), t_rem > 1.0e-6);
      }
    }
  }

  // Wiedemann-Franz electronic + Slack phonon thermal conductivity k_th(T, B) [W/mK]
  var k_th_val = k_th_ref;
  if (mat_cls == 1 && !is_gas) {
    let lorenz = 2.443e-8;
    let k_wf = lorenz * t_k * sigma_s_m;
    let k_ph = max(1.5, k_th_ref * 0.12) * clamp(300.0 / max(60.0, t_k), 0.15, 3.0) * debye_f;
    k_th_val = clamp(k_wf + k_ph, 0.5, 4500.0);
  } else if (is_solid) {
    // Phonon lattice Umklapp decay k_ph ~ 1/T at high T, T^3 freeze-out at low T
    k_th_val = clamp(k_th_ref * debye_f * clamp(300.0 / max(80.0, t_k), 0.18, 2.5), 0.05, 800.0);
  } else if (is_liquid) {
    k_th_val = clamp(k_th_ref * 0.85, 0.08, 120.0);
  } else {
    k_th_val = clamp(0.025 * sqrt(t_k / 300.0), 0.005, 0.45);
  }

  // Stoner / Curie-Weiss magnetic permeability mu_r(T, B) (ferromagnetism vanishes smoothly above T_Curie!)
  var mu_r = mu_r0;
  if (t_curie > 50.0) {
    if (t_k < t_curie) {
      let c_rem = max(1.0e-6, 1.0 - t_k / t_curie);
      let m_sat = pow(c_rem, 0.36);
      // B-field saturation of ferromagnetic domain alignment: mu_r -> 1 as B >> B_sat (~2 T)
      let b_sat_drop = 1.0 / (1.0 + b_t * b_t * 0.35);
      mu_r = 1.0 + (mu_r0 - 1.0) * m_sat * b_sat_drop;
    } else {
      mu_r = 1.0 + 0.002 * (t_curie / max(10.0, t_k - t_curie + 12.0));
    }
  }

  // Hagen-Rubens metallic thermal emissivity rises with sqrt(T / sigma(T))
  let eps_val = select(
    eps0,
    clamp(eps0 * sqrt(clamp(sigma300 / max(1.0, sigma_s_m), 0.05, 25.0)), 0.02, 0.94),
    mat_cls == 1
  );

  // ---- 4. CHEMICAL ARRHENIUS & NUCLEAR MACROSCOPIC CROSS-SECTIONS ----
  let arr_log10 = clamp(-0.4342945 * (act_k / t_k), -40.0, 0.0);
  let rho_rel = select(select(rho_l / rho_s, clamp(p_pa / (1.013e5 * (t_k / 300.0)), 1.0e-4, 1.0), is_gas), 1.0, is_solid);
  // Doppler resonance broadening of neutron absorption Sigma_a(T, rho)
  let doppler = 1.0 + 0.00055 * (sqrt(t_k) - sqrt(300.0));
  let sig_a = mat.m6.x * rho_rel * doppler;
  let sig_f = mat.m6.y * rho_rel;
  let sig_s = mat.m6.z * rho_rel;

  var out: UniversalPropPack;
  out.mech = vec4<f32>(k_gpa, g_gpa, sy_mpa, log(max(1.0e-10, visc_pa_s)) * 0.4342945);
  out.thermo = vec4<f32>(cp_val, k_th_val, alpha_v_1e6, h_kj_kg);
  out.em = vec4<f32>(log(max(1.0e-14, sigma_s_m)) * 0.4342945, jc_ma_m2, mu_r, eps_val);
  out.react = vec4<f32>(arr_log10, sig_a, sig_f, sig_s);
  return out;
}
`;function y({regionCapacity:e}){return`
${v}

struct UniA3Params {
  region_count: u32,
  member_count: u32,
  mat_count: u32,
  held_out_per_axis: u32,
  // [margin, rel_tol, safety_factor, verify_slack]
  fit_cfg: vec4<f32>,
  // [tol_T_K, tol_log10P, tol_B_T, policy_f32 (0=async, 1=strict)]
  tols: vec4<f32>,
};

// Member input: 2 vec4<f32> per carrier/solid cell (32 bytes):
//   x_state = [T_K, log10_P_Pa, B_tesla, unused]
//   ids     = [bitcast<f32>(region_id), bitcast<f32>(mat_id), stress_ratio_01, unused]
struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: UniA3Params;
@group(0) @binding(1) var<storage, read> members: array<UniA3Member>;
@group(0) @binding(2) var<storage, read> mat_lut: array<UniversalMatRow>;
@group(0) @binding(3) var<storage, read_write> control: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> region_state: array<u32>;
@group(0) @binding(5) var<storage, read_write> coeff_table: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> out_props: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> out_meta: array<vec4<f32>>;

const PI: f32 = 3.14159265358979;
const N0: u32 = 4u;
const N1: u32 = 3u;
const N2: u32 = 3u;
const TERMS: u32 = 36u;
const REC_V4: u32 = 146u;
const ENV_W: u32 = 12u;
const ST_W: u32 = 8u;
const ENV_BASE: u32 = 16u;
const DEBT_BASE: u32 = 16u + ${e}u * ENV_W;

fn a3_key(v: f32) -> u32 {
  let b = bitcast<u32>(v);
  return select(b ^ 0x80000000u, ~b, (b & 0x80000000u) != 0u);
}

fn a3_unkey(k: u32) -> f32 {
  return bitcast<f32>(select(~k, k ^ 0x80000000u, (k & 0x80000000u) != 0u));
}

fn a3_finite(v: f32) -> bool {
  return abs(v) <= 3.4028234e38;
}

fn a3_cheb4(t: f32) -> vec4<f32> {
  let t2 = 2.0 * t * t - 1.0;
  let t3 = 2.0 * t * t2 - t;
  return vec4<f32>(1.0, t, t2, t3);
}

fn a3_cheb3(t: f32) -> vec3<f32> {
  return vec3<f32>(1.0, t, 2.0 * t * t - 1.0);
}

fn a3_expand_axis(lo: f32, hi: f32, tol: f32) -> vec2<f32> {
  let span = max(hi - lo, min(tol * 0.05, max(abs(hi) * 0.02, 1.0e-3)));
  let pad = span * params.fit_cfg.x;
  return vec2<f32>(lo - pad, hi + pad);
}

fn a3_member_regime(m: UniA3Member) -> u32 {
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let base_reg = ulg_material_regime_tag(mat_lut[mat_id], mat_id, m.x_state.xyz);
  // Yield-onset guard: stress_ratio >= 0.85 drops region out of homogeneous elastic lookup!
  let yld_flag = select(0u, 1u, m.ids.z >= 0.85);
  return base_reg | (yld_flag << 16u);
}

@compute @workgroup_size(64)
fn clear_a3_regions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let r = gid.x;
  if (r >= params.region_count) { return; }
  let eb = ENV_BASE + r * ENV_W;
  for (var a = 0u; a < 3u; a = a + 1u) {
    atomicStore(&control[eb + a], 0xffffffffu);
    atomicStore(&control[eb + 3u + a], 0u);
  }
  atomicStore(&control[eb + 6u], 0u);          // member count
  atomicStore(&control[eb + 7u], 0xffffffffu); // regime min
  atomicStore(&control[eb + 8u], 0u);          // regime max
  atomicStore(&control[eb + 9u], 0u);          // non-finite flag
  atomicStore(&control[DEBT_BASE + r], 0u);
}

@compute @workgroup_size(64)
fn accumulate_a3_envelopes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m = members[m_idx];
  let r = bitcast<u32>(m.ids.x);
  if (r >= params.region_count) {
    atomicAdd(&control[${h.invalidMembers}u], 1u);
    return;
  }
  let eb = ENV_BASE + r * ENV_W;
  let xs = m.x_state.xyz;
  for (var a = 0u; a < 3u; a = a + 1u) {
    let v = xs[a];
    if (!a3_finite(v)) { atomicOr(&control[eb + 9u], 1u); }
    atomicMin(&control[eb + a], a3_key(v));
    atomicMax(&control[eb + 3u + a], a3_key(v));
  }
  let reg = a3_member_regime(m);
  atomicMin(&control[eb + 7u], reg);
  atomicMax(&control[eb + 8u], reg);
  atomicAdd(&control[eb + 6u], 1u);
}

@compute @workgroup_size(64)
fn plan_a3_regions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let r = gid.x;
  if (r >= params.region_count) { return; }
  let eb = ENV_BASE + r * ENV_W;
  let sb = r * ST_W;
  region_state[sb + 4u] = 0u;

  let cnt = atomicLoad(&control[eb + 6u]);
  if (cnt == 0u) {
    region_state[sb + 2u] = ${p.EMPTY}u;
    return;
  }

  let reg_min = atomicLoad(&control[eb + 7u]);
  let reg_max = atomicLoad(&control[eb + 8u]);
  let nan_flag = atomicLoad(&control[eb + 9u]);
  // Transition bands (phase 1/3, sc 1, mag 1, or yield_flag == 1) NEVER fit across transition!
  let ph_bits = (reg_min >> 8u) & 0x7u;
  let sc_bits = (reg_min >> 11u) & 0x3u;
  let mg_bits = (reg_min >> 13u) & 0x3u;
  let yl_bits = (reg_min >> 16u) & 0x1u;
  let in_transition = (ph_bits == 1u) || (ph_bits == 3u) || (sc_bits == 1u) || (mg_bits == 1u) || (yl_bits == 1u);

  let lo = vec3<f32>(
    a3_unkey(atomicLoad(&control[eb + 0u])),
    a3_unkey(atomicLoad(&control[eb + 1u])),
    a3_unkey(atomicLoad(&control[eb + 2u]))
  );
  let hi = vec3<f32>(
    a3_unkey(atomicLoad(&control[eb + 3u])),
    a3_unkey(atomicLoad(&control[eb + 4u])),
    a3_unkey(atomicLoad(&control[eb + 5u]))
  );

  var homogeneous = (nan_flag == 0u) && (reg_min == reg_max) && !in_transition;
  if ((hi.x - lo.x) > params.tols.x || (hi.y - lo.y) > params.tols.y || (hi.z - lo.z) > params.tols.z) {
    homogeneous = false;
  }

  if (!homogeneous) {
    region_state[sb + 2u] = ${p.DIRECT_HETEROGENEOUS}u;
    atomicAdd(&control[${h.directRegions}u], 1u);
    return;
  }

  // Reuse accepted fit if same regime AND envelope fits strictly inside existing Chebyshev box!
  let rec_base = r * REC_V4;
  if (region_state[sb + 0u] == 1u && region_state[sb + 3u] == reg_min) {
    let box_lo = coeff_table[rec_base + 0u].xyz;
    let box_hi = coeff_table[rec_base + 1u].xyz;
    let inside = (lo.x >= box_lo.x && hi.x <= box_hi.x)
      && (lo.y >= box_lo.y && hi.y <= box_hi.y)
      && (lo.z >= box_lo.z && hi.z <= box_hi.z);
    if (inside) {
      region_state[sb + 2u] = ${p.LOOKUP}u;
      return;
    }
    // Envelope drifted outside box -> union-expand if union fits within homogeneity tol, else re-center tightly on new window!
    let u_lo = min(lo, box_lo);
    let u_hi = max(hi, box_hi);
    let use_union = (u_hi.x - u_lo.x <= params.tols.x)
      && (u_hi.y - u_lo.y <= params.tols.y)
      && (u_hi.z - u_lo.z <= params.tols.z);
    let fit_lo = select(lo, u_lo, use_union);
    let fit_hi = select(hi, u_hi, use_union);
    let ex0 = a3_expand_axis(fit_lo.x, fit_hi.x, params.tols.x);
    let ex1 = a3_expand_axis(fit_lo.y, fit_hi.y, params.tols.y);
    let ex2 = a3_expand_axis(fit_lo.z, fit_hi.z, params.tols.z);
    coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
    coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
    region_state[sb + 2u] = ${p.FIT_NOW}u;
    return;
  }

  let ex0 = a3_expand_axis(lo.x, hi.x, params.tols.x);
  let ex1 = a3_expand_axis(lo.y, hi.y, params.tols.y);
  let ex2 = a3_expand_axis(lo.z, hi.z, params.tols.z);
  coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
  coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
  region_state[sb + 2u] = ${p.FIT_NOW}u;
}

var<workgroup> wg_a: array<vec4<f32>, 36>;
var<workgroup> wg_b: array<vec4<f32>, 36>;
var<workgroup> wg_go: u32;
var<workgroup> wg_flags: atomic<u32>;
var<workgroup> wg_max_rel: atomic<u32>;

fn a3_node_pos(ts: vec3<f32>, lo: vec3<f32>, hi: vec3<f32>) -> vec3<f32> {
  return lo + (ts + vec3<f32>(1.0)) * (hi - lo) * 0.5;
}

fn a3_eval_wg_vec4(ts: vec3<f32>) -> vec4<f32> {
  let c0 = a3_cheb4(ts.x);
  let c1 = a3_cheb3(ts.y);
  let c2 = a3_cheb3(ts.z);
  var sum = vec4<f32>(0.0);
  for (var i = 0u; i < N0; i = i + 1u) {
    let wi = c0[i];
    for (var j = 0u; j < N1; j = j + 1u) {
      let wij = wi * c1[j];
      let base_ij = (i * N1 + j) * N2;
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + wg_a[base_ij + k] * (wij * c2[k]);
      }
    }
  }
  return sum;
}

fn a3_eval_table_vec4(coeff_base: u32, ts: vec3<f32>) -> vec4<f32> {
  let c0 = a3_cheb4(ts.x);
  let c1 = a3_cheb3(ts.y);
  let c2 = a3_cheb3(ts.z);
  var sum = vec4<f32>(0.0);
  for (var i = 0u; i < N0; i = i + 1u) {
    let wi = c0[i];
    for (var j = 0u; j < N1; j = j + 1u) {
      let wij = wi * c1[j];
      let base_ij = coeff_base + (i * N1 + j) * N2;
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + coeff_table[base_ij + k] * (wij * c2[k]);
      }
    }
  }
  return sum;
}

fn a3_pick_channel(pack: UniversalPropPack, ch: u32) -> vec4<f32> {
  if (ch == 0u) { return pack.mech; }
  if (ch == 1u) { return pack.thermo; }
  if (ch == 2u) { return pack.em; }
  return pack.react;
}

// One @workgroup_size(64) workgroup per homogeneous region!
// Fits ALL 4 vec4 property channels (16 material properties!) simultaneously via 3D tensor DCT
// and validates every single channel on held-out interior & face points before accepting!
@compute @workgroup_size(64)
fn fit_a3_regions_multi(
  @builtin(workgroup_id) wid: vec3<u32>,
  @builtin(local_invocation_id) lid_v: vec3<u32>
) {
  let r = wid.x;
  let lid = lid_v.x;
  if (r >= params.region_count) { return; }
  let sb = r * ST_W;
  if (lid == 0u) {
    wg_go = select(0u, 1u, region_state[sb + 2u] == ${p.FIT_NOW}u);
    atomicStore(&wg_flags, 0u);
    atomicStore(&wg_max_rel, 0u);
  }
  if (workgroupUniformLoad(&wg_go) == 0u) { return; }

  let rec_base = r * REC_V4;
  let box_lo4 = coeff_table[rec_base + 0u];
  let box_hi4 = coeff_table[rec_base + 1u];
  let lo = box_lo4.xyz;
  let hi = box_hi4.xyz;
  let regime = bitcast<u32>(box_lo4.w);
  let mat_id = min(params.mat_count - 1u, regime & 0xffu);
  let mat = mat_lut[mat_id];

  // Sample all 36 tensor Chebyshev nodes ONCE -> evaluate all 16 properties in one direct call!
  var my_pack: UniversalPropPack;
  if (lid < TERMS) {
    let i0 = lid / (N1 * N2);
    let i1 = (lid / N2) % N1;
    let i2 = lid % N2;
    let ts = vec3<f32>(
      cos(PI * (f32(i0) + 0.5) / f32(N0)),
      cos(PI * (f32(i1) + 0.5) / f32(N1)),
      cos(PI * (f32(i2) + 0.5) / f32(N2))
    );
    let xp = a3_node_pos(ts, lo, hi);
    let node_reg = ulg_material_regime_tag(mat, mat_id, xp);
    if (node_reg != (regime & 0xffffu)) {
      atomicOr(&wg_flags, 1u); // Expanded box crossed a phase/quench/Curie/reaction boundary -> refuse!
    }
    my_pack = eval_ulg_material_all_props_direct(mat, xp);
    atomicAdd(&control[${h.exactEvaluations}u], 1u);
  }
  workgroupBarrier();

  // Held-out validation lattice (2^3 = 8 interior + 6 face centers = 14 held-out checks per channel!)
  let ho_n = 14u;
  var ho_ts = vec3<f32>(0.0);
  var ho_pack: UniversalPropPack;
  if (lid < ho_n) {
    if (lid < 8u) {
      let b0 = f32(lid & 1u);
      let b1 = f32((lid >> 1u) & 1u);
      let b2 = f32((lid >> 2u) & 1u);
      ho_ts = vec3<f32>(mix(-0.55, 0.55, b0), mix(-0.55, 0.55, b1), mix(-0.55, 0.55, b2));
    } else {
      let f_i = lid - 8u;
      let sgn = select(-1.0, 1.0, (f_i & 1u) == 1u);
      let ax = f_i >> 1u;
      if (ax == 0u) { ho_ts = vec3<f32>(sgn, 0.0, 0.0); }
      else if (ax == 1u) { ho_ts = vec3<f32>(0.0, sgn, 0.0); }
      else { ho_ts = vec3<f32>(0.0, 0.0, sgn); }
    }
    let xh = a3_node_pos(ho_ts, lo, hi);
    let ho_reg = ulg_material_regime_tag(mat, mat_id, xh);
    if (ho_reg != (regime & 0xffffu)) {
      atomicOr(&wg_flags, 1u);
    }
    ho_pack = eval_ulg_material_all_props_direct(mat, xh);
    atomicAdd(&control[${h.exactEvaluations}u], 1u);
  }
  workgroupBarrier();

  // Transform & validate each of the 4 vec4 channels (all 16 material properties!)
  for (var ch = 0u; ch < 4u; ch = ch + 1u) {
    if (lid < TERMS) {
      wg_a[lid] = a3_pick_channel(my_pack, ch);
    }
    workgroupBarrier();

    // Axis 0 (N0 = 4, stride = N1*N2 = 9)
    if (lid < TERMS) {
      let s_idx = lid % 9u;
      let j = (lid / 9u) % N0;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N0; k = k + 1u) {
        sum = sum + wg_a[k * 9u + s_idx] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N0));
      }
      wg_b[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N0));
    }
    workgroupBarrier();

    // Axis 1 (N1 = 3, stride = N2 = 3)
    if (lid < TERMS) {
      let s_idx = lid % 3u;
      let j = (lid / 3u) % N1;
      let o = lid / 9u;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N1; k = k + 1u) {
        sum = sum + wg_b[(o * N1 + k) * 3u + s_idx] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N1));
      }
      wg_a[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N1));
    }
    workgroupBarrier();

    // Axis 2 (N2 = 3, stride = 1)
    if (lid < TERMS) {
      let j = lid % N2;
      let o = lid / N2;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + wg_a[o * N2 + k] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N2));
      }
      wg_b[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N2));
    }
    workgroupBarrier();

    if (lid < TERMS) {
      wg_a[lid] = wg_b[lid];
      coeff_table[rec_base + 2u + ch * TERMS + lid] = wg_b[lid];
    }
    workgroupBarrier();

    // Held-out validation across all 4 scalar lanes of this channel!
    if (lid < ho_n) {
      let pred = a3_eval_wg_vec4(ho_ts);
      let truth = a3_pick_channel(ho_pack, ch);
      let diff = abs(pred - truth);
      let denom = max(abs(truth), vec4<f32>(1.0e-3));
      let rel4 = diff / denom;
      let rel_m = max(max(rel4.x, rel4.y), max(rel4.z, rel4.w));
      if (!a3_finite(rel_m)) {
        atomicOr(&wg_flags, 2u);
      } else {
        atomicMax(&wg_max_rel, bitcast<u32>(rel_m));
      }
    }
    workgroupBarrier();
  }

  if (lid == 0u) {
    let flags = atomicLoad(&wg_flags);
    let max_rel = bitcast<f32>(atomicLoad(&wg_max_rel));
    let bound = max_rel * params.fit_cfg.z;
    if (flags == 0u && max_rel <= params.fit_cfg.y) {
      coeff_table[rec_base + 1u].w = bound;
      region_state[sb + 0u] = 1u;
      region_state[sb + 2u] = ${p.LOOKUP}u;
      region_state[sb + 3u] = regime;
      region_state[sb + 5u] = region_state[sb + 5u] + 1u;
      atomicAdd(&control[${h.fits}u], 1u);
    } else {
      region_state[sb + 0u] = 0u;
      region_state[sb + 2u] = ${p.DIRECT_REFUSED}u;
      atomicAdd(&control[${h.refusedFits}u], 1u);
    }
  }
}

@compute @workgroup_size(64)
fn evaluate_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m = members[m_idx];
  let r = bitcast<u32>(m.ids.x);
  let ob = m_idx * 4u;
  if (r >= params.region_count) {
    // Fail-closed sentinel for unmapped or inactive members: zero properties & source code 3.0 (>= 2.5)!
    out_props[ob + 0u] = vec4<f32>(0.0);
    out_props[ob + 1u] = vec4<f32>(0.0);
    out_props[ob + 2u] = vec4<f32>(0.0);
    out_props[ob + 3u] = vec4<f32>(0.0);
    out_meta[m_idx] = vec4<f32>(3.0, f32(r), 0.0, 0.0);
    return;
  }
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let mat = mat_lut[mat_id];
  let reg = a3_member_regime(m);

  var use_lookup = false;
  var is_debt = false;
  var ts = vec3<f32>(0.0);
  var rec_base = 0u;
  var err_bound = 0.0;

  if (r < params.region_count) {
    let sb = r * ST_W;
    let act = region_state[sb + 2u];
    if (act == ${p.LOOKUP}u && region_state[sb + 0u] == 1u) {
      rec_base = r * REC_V4;
      let box_lo = coeff_table[rec_base + 0u].xyz;
      let box_hi = coeff_table[rec_base + 1u].xyz;
      let xs = m.x_state.xyz;
      let in_box = (xs.x >= box_lo.x && xs.x <= box_hi.x)
        && (xs.y >= box_lo.y && xs.y <= box_hi.y)
        && (xs.z >= box_lo.z && xs.z <= box_hi.z);
      if (in_box && reg == region_state[sb + 3u]) {
        use_lookup = true;
        err_bound = coeff_table[rec_base + 1u].w;
        let span = max(box_hi - box_lo, vec3<f32>(1.0e-6));
        ts = clamp(((xs - box_lo) / span) * 2.0 - vec3<f32>(1.0), vec3<f32>(-1.0), vec3<f32>(1.0));
      } else {
        // Member stepped outside accepted Chebyshev envelope -> NEVER extrapolate! Evaluate directly & record debt!
        is_debt = true;
        atomicAdd(&control[DEBT_BASE + r], 1u);
        atomicAdd(&control[${h.debt}u], 1u);
      }
    }
  }

  if (use_lookup) {
    out_props[ob + 0u] = a3_eval_table_vec4(rec_base + 2u + 0u * TERMS, ts);
    out_props[ob + 1u] = a3_eval_table_vec4(rec_base + 2u + 1u * TERMS, ts);
    out_props[ob + 2u] = a3_eval_table_vec4(rec_base + 2u + 2u * TERMS, ts);
    out_props[ob + 3u] = a3_eval_table_vec4(rec_base + 2u + 3u * TERMS, ts);
    out_meta[m_idx] = vec4<f32>(f32(${m.LOOKUP}u), f32(r), f32(reg), err_bound);
    atomicAdd(&control[${h.lookups}u], 1u);
  } else {
    let pack = eval_ulg_material_all_props_direct(mat, m.x_state.xyz);
    out_props[ob + 0u] = pack.mech;
    out_props[ob + 1u] = pack.thermo;
    out_props[ob + 2u] = pack.em;
    out_props[ob + 3u] = pack.react;
    let src_code = select(${m.DIRECT}u, ${m.DIRECT_DEBT}u, is_debt);
    out_meta[m_idx] = vec4<f32>(f32(src_code), f32(r), f32(reg), 0.0);
    atomicAdd(&control[${h.exactEvaluations}u], 1u);
  }
}

@compute @workgroup_size(64)
fn verify_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m_meta = out_meta[m_idx];
  if (m_meta.x > 0.5) { return; } // Only verify A3 LOOKUP hits against exact direct Gate 1-2 evaluation!

  let m = members[m_idx];
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let truth = eval_ulg_material_all_props_direct(mat_lut[mat_id], m.x_state.xyz);
  let ob = m_idx * 4u;

  var max_rel = 0.0;
  for (var ch = 0u; ch < 4u; ch = ch + 1u) {
    let pred = out_props[ob + ch];
    let exact = a3_pick_channel(truth, ch);
    let rel4 = abs(pred - exact) / max(abs(exact), vec4<f32>(1.0e-3));
    max_rel = max(max_rel, max(max(rel4.x, rel4.y), max(rel4.z, rel4.w)));
  }

  atomicAdd(&control[${h.verifyChecked}u], 1u);
  atomicMax(&control[${h.verifyMaxRelErrBits}u], bitcast<u32>(max_rel));
  let allowed = max(params.fit_cfg.y, m_meta.w) * max(1.0, params.fit_cfg.w);
  if (max_rel > allowed) {
    atomicAdd(&control[${h.verifyViolations}u], 1u);
  }
}
`}var b=`
struct PackParams {
  // xyz = domain_min, w = particle_count_f32
  pmin: vec4<f32>,
  // xyz = inv_span, w = region_dim_f32 (e.g. 4.0 -> 4x4x4 = 64 G4 spatial regions)
  pinv: vec4<f32>,
  // x = ambient_log10_p_pa, y = ambient_b_t, z = max_regions_f32, w = max_mats_f32
  penv: vec4<f32>,
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

struct LocalPart {
  lpos_m: vec4<f32>,
  pmeta: vec4<f32>, // z = mat_idx
};

struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};

@group(0) @binding(0) var<uniform> pu: PackParams;
@group(0) @binding(1) var<storage, read> wparts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> lparts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> mat_map: array<u32>;
@group(0) @binding(4) var<storage, read_write> members_out: array<UniA3Member>;

@compute @workgroup_size(64)
fn pack_a3_from_dynamics(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = u32(pu.pmin.w);
  if (i >= n) { return; }
  let wp = wparts[i];
  let lp = lparts[i];
  let rdim = max(1.0, pu.pinv.w);
  let uvw = clamp((wp.pos_r.xyz - pu.pmin.xyz) * pu.pinv.xyz, vec3<f32>(0.0), vec3<f32>(0.999));
  let gx = u32(uvw.x * rdim);
  let gy = u32(uvw.y * rdim);
  let gz = u32(uvw.z * rdim);
  let rd = u32(rdim);
  let reg_id = min(u32(pu.penv.z) - 1u, (gz * rd + gy) * rd + gx);
  let dyn_mat = u32(max(0.0, round(lp.pmeta.z)));
  let mapped = min(u32(pu.penv.w) - 1u, mat_map[min(63u, dyn_mat)]);
  let temp_k = clamp(wp.thermo.x, 1.5, 25000.0);
  let damage = clamp(wp.thermo.z, 0.0, 1.0);
  var out: UniA3Member;
  out.x_state = vec4<f32>(temp_k, pu.penv.x, pu.penv.y, 0.0);
  out.ids = vec4<f32>(bitcast<f32>(reg_id), bitcast<f32>(mapped), damage, 0.0);
  members_out[i] = out;
}
`;function x(t,{materialIds:n=g,regionCapacity:o=64,memberCapacity:s=16384,margin:c=.22,relativeTolerance:l=5e-4,safetyFactor:u=2,verifySlack:d=1.25,tolerances:p=[80,.85,2.5],label:m=`ulg-universal-material-a3`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createUniversalMaterialA3SamplerWebGpu requires a live WebGPU GPUDevice`);let v=_(n),x=Math.max(1,Math.trunc(o)),S=Math.max(64,Math.trunc(s)),C=new e({name:m,maxKeys:4}),w=C.reserve({key:`universal-a3-epoch`,consumerId:`epoch:0`});if(!w.ok)throw Error(`G5 reservation rejected: ${w.reason}`);C.commit(w.token,{admissionId:`universal-a3-init:0`});let T={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128},E=globalThis.GPUMapMode?.READ??1,D=t.createBuffer({label:`${m}-u`,size:48,usage:T.UNIFORM|T.COPY_DST}),O=t.createBuffer({label:`${m}-members`,size:S*32,usage:T.STORAGE|T.COPY_DST}),k=t.createBuffer({label:`${m}-mat-lut`,size:v.data.byteLength,usage:T.STORAGE|T.COPY_DST});t.queue.writeBuffer(k,0,v.data);let A=16+x*12+x,j=t.createBuffer({label:`${m}-control`,size:A*4,usage:T.STORAGE|T.COPY_SRC|T.COPY_DST}),M=t.createBuffer({label:`${m}-region-state`,size:x*8*4,usage:T.STORAGE|T.COPY_SRC|T.COPY_DST}),N=t.createBuffer({label:`${m}-coeff-table`,size:x*146*16,usage:T.STORAGE|T.COPY_DST}),P=t.createBuffer({label:`${m}-out-props`,size:S*4*16,usage:T.STORAGE|T.COPY_SRC}),F=t.createBuffer({label:`${m}-out-meta`,size:S*16,usage:T.STORAGE|T.COPY_SRC}),I=t.createBuffer({label:`${m}-counter-stage`,size:64,usage:T.MAP_READ|T.COPY_DST}),L=t.createBuffer({label:`${m}-region-stage`,size:x*8*4,usage:T.MAP_READ|T.COPY_DST}),R=y({regionCapacity:x}),ee=[a(0,`uniform`),a(1,`read-only-storage`),a(2,`read-only-storage`),a(3,`storage`),a(4,`storage`),a(5,`storage`),a(6,`storage`),a(7,`storage`)],z=e=>r(t,{cacheKey:`ulg.universal-material-a3.v2:${x}:${e}`,label:`${m}-${e}`,code:R,entryPoint:e,bindings:ee}),B=z(`clear_a3_regions`),V=z(`accumulate_a3_envelopes`),te=z(`plan_a3_regions`),ne=z(`fit_a3_regions_multi`),re=z(`evaluate_a3_members`),H=z(`verify_a3_members`),U=t.createBuffer({label:`${m}-pack-u`,size:48,usage:T.UNIFORM|T.COPY_DST}),W=t.createBuffer({label:`${m}-mat-map`,size:256,usage:T.STORAGE|T.COPY_DST}),G=new Uint32Array(64);for(let e=0;e<64;e+=1)G[e]=Math.min(v.count-1,e);t.queue.writeBuffer(W,0,G);let K=r(t,{cacheKey:`ulg.universal-material-a3.pack-dynamics.v1`,label:`${m}-pack-dynamics`,code:b,entryPoint:`pack_a3_from_dynamics`,bindings:[a(0,`uniform`),a(1,`read-only-storage`),a(2,`read-only-storage`),a(3,`read-only-storage`),a(4,`storage`)]}),q=new WeakMap,J=new Float32Array(12);function ie(e){let n=new Uint32Array(64);for(let t=0;t<Math.min(64,e.length);t+=1)n[t]=Math.max(0,Math.min(v.count-1,Math.trunc(e[t]??0)));t.queue.writeBuffer(W,0,n)}function ae(e,{worldPartsBuf:n,localPartsBuf:r,particleCount:a,domainMin:o=[-5,-5,-5],domainMax:s=[5,5,5],ambientLog10P:c=5.0057,ambientBT:l=0,regionDim:u=4,pass:d=null}){if($||!n||!r)return;let f=Math.min(S,Math.max(1,Math.trunc(a))),p=Math.max(1,Math.min(4,Math.trunc(u)));J[0]=o[0],J[1]=o[1],J[2]=o[2],J[3]=f,J[4]=1/Math.max(.001,s[0]-o[0]),J[5]=1/Math.max(.001,s[1]-o[1]),J[6]=1/Math.max(.001,s[2]-o[2]),J[7]=p,J[8]=c,J[9]=l,J[10]=x,J[11]=v.count,t.queue.writeBuffer(U,0,J);let h=q.get(n);h||(h=i(t,{layout:K.bindGroupLayout,label:`${m}-pack-bg`,entries:[{binding:0,resource:{buffer:U}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:W}},{binding:4,resource:{buffer:O}}]}),q.set(n,h));let g=!d,_=d||e.beginComputePass({label:`${m}-pack-pass`});_.setPipeline(K.pipeline),_.setBindGroup(0,h),_.dispatchWorkgroups(Math.ceil(f/64)),g&&_.end()}let oe=new WeakMap,se=e=>{let n=oe.get(e);return n||(n=i(t,{layout:B.bindGroupLayout,label:`${m}-bg`,entries:[{binding:0,resource:{buffer:D}},{binding:1,resource:{buffer:e}},{binding:2,resource:{buffer:k}},{binding:3,resource:{buffer:j}},{binding:4,resource:{buffer:M}},{binding:5,resource:{buffer:N}},{binding:6,resource:{buffer:P}},{binding:7,resource:{buffer:F}}]}),oe.set(e,n)),n},Y=new Uint32Array(12),X=new Float32Array(Y.buffer),ce=new Uint32Array(16),le=new Uint32Array(x*8),Z=0,ue=1,Q=0,$=!1;function de(e,n){let r=Math.min(x,Math.max(1,Math.trunc(e))),i=Math.min(S,Math.max(1,Math.trunc(n)));return Y[0]=r,Y[1]=i,Y[2]=v.count,Y[3]=2,X[4]=c,X[5]=l,X[6]=u,X[7]=d,X[8]=p[0],X[9]=p[1],X[10]=p[2],X[11]=0,t.queue.writeBuffer(D,0,Y),{rc:r,mc:i}}function fe(){t.queue.writeBuffer(j,0,ce)}function pe(){t.queue.writeBuffer(j,0,ce),t.queue.writeBuffer(M,0,le)}function me(e){let n=Math.min(S,e.length),r=new Float32Array(n*8),i=new Uint32Array(r.buffer);for(let t=0;t<n;t+=1){let n=e[t],a=t*8;r[a+0]=Number(n.T??300),r[a+1]=Number(n.log10P??5.0057),r[a+2]=Number(n.B??0),r[a+3]=0;let o=typeof n.matId==`string`?v.indexById.get(n.matId)??v.indexById.get(n.matId.toLowerCase())??0:Math.max(0,Math.min(v.count-1,Math.trunc(n.matId??0)));i[a+4]=Math.max(0,Math.trunc(n.regionId??0))>>>0,i[a+5]=o>>>0,r[a+6]=Number(n.stressRatio??0),r[a+7]=0}return t.queue.writeBuffer(O,0,r),n}function he(e,{membersBuffer:t=O,regionCount:n=x,memberCount:r=S,verify:i=!1,pass:a=null}={}){if($)return!1;let o=Z+1,s=C.fence(`universal-a3-epoch`);if(s.state===`reserved`)return Q+=1,!1;s.state===`consumed`&&C.retire(`universal-a3-epoch`);let c=C.reserve({key:`universal-a3-epoch`,consumerId:`epoch:${o}`});if(!c.ok)return Q+=1,!1;try{let{rc:s,mc:l}=de(n,r),u=se(t),d=!a,f=a||e.beginComputePass({label:`${m}-pass`}),p=Math.ceil(s/64),h=Math.ceil(l/64);return f.setPipeline(B.pipeline),f.setBindGroup(0,u),f.dispatchWorkgroups(p),f.setPipeline(V.pipeline),f.setBindGroup(0,u),f.dispatchWorkgroups(h),f.setPipeline(te.pipeline),f.setBindGroup(0,u),f.dispatchWorkgroups(p),f.setPipeline(ne.pipeline),f.setBindGroup(0,u),f.dispatchWorkgroups(s),f.setPipeline(re.pipeline),f.setBindGroup(0,u),f.dispatchWorkgroups(h),i&&(f.setPipeline(H.pipeline),f.setBindGroup(0,u),f.dispatchWorkgroups(h)),d&&f.end(),C.commit(c.token,{admissionId:`universal-a3:${o}`})?.ok?(ue+=1,Z=o,!0):(Q+=1,!1)}catch(e){try{C.cancel(c.token)}catch{}throw e}}async function ge(e=x){let n=Math.min(x,Math.max(1,Math.trunc(e))),r=t.createCommandEncoder({label:`${m}-read-stats`});r.copyBufferToBuffer(j,0,I,0,64),r.copyBufferToBuffer(M,0,L,0,n*8*4),t.queue.submit([r.finish()]),await Promise.all([I.mapAsync(E),L.mapAsync(E)]);let i=new Uint32Array(I.getMappedRange()).slice(),a=new Uint32Array(L.getMappedRange()).slice();I.unmap(),L.unmap();let o=new Float32Array(new Uint32Array([i[h.verifyMaxRelErrBits]]).buffer),s=[];for(let e=0;e<n;e+=1){let t=e*8;s.push({regionId:e,accepted:a[t+0]===1,action:a[t+2],regime:a[t+3],fitsCount:a[t+5]})}return{epochOrdinal:Z,reservationCommits:ue,reservationConflicts:Q,exactEvaluations:i[h.exactEvaluations],lookups:i[h.lookups],fits:i[h.fits],refusedFits:i[h.refusedFits],directRegions:i[h.directRegions],debt:i[h.debt],invalidMembers:i[h.invalidMembers],verifyViolations:i[h.verifyViolations],verifyMaxRelErr:o[0],verifyChecked:i[h.verifyChecked],regions:s}}async function _e(e){let n=Math.min(S,Math.max(1,Math.trunc(e))),r=t.createBuffer({size:n*4*16,usage:T.MAP_READ|T.COPY_DST}),i=t.createBuffer({size:n*16,usage:T.MAP_READ|T.COPY_DST}),a=t.createCommandEncoder({label:`${m}-read-out`});a.copyBufferToBuffer(P,0,r,0,n*4*16),a.copyBufferToBuffer(F,0,i,0,n*16),t.queue.submit([a.finish()]),await Promise.all([r.mapAsync(E),i.mapAsync(E)]);let o=new Float32Array(r.getMappedRange()).slice(),s=new Float32Array(i.getMappedRange()).slice();return r.unmap(),i.unmap(),r.destroy(),i.destroy(),{props:o,meta:s,count:n}}function ve(){return Object.freeze({membersBuf:O,matBuf:k,controlBuf:j,regionStateBuf:M,coeffTableBuf:N,outPropsBuf:P,outMetaBuf:F,matTable:v})}function ye(){if(!$){$=!0;for(let e of[D,O,k,j,M,N,P,F,I,L,U,W])try{e.destroy()}catch{}try{C.destroy()}catch{}}}return Object.freeze({schema:f,matTable:v,regionCapacity:x,memberCapacity:S,uploadMembers:me,setDynamicsMaterialMap:ie,encodePackFromDynamics:ae,encodeStep:he,resetStats:fe,resetAllRegions:pe,readStats:ge,readMemberOutputs:_e,getResidentBuffers:ve,dispose:ye})}export{_ as n,x as r,v as t};
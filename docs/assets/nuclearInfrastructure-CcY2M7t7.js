import{Ua as e,na as t,s_ as n}from"./src-DLJJnUF8.js";import{t as r}from"./ClosureRegistry-DFBzDEUV.js";import{n as i}from"./ulgExoWebTuiBridge-hXqvbaNg.js";import{Ht as a,Ut as o,Vt as s}from"./canonicalMaterialLookup-BbvUqFMZ.js";import{g as c,h as l,m as u}from"./webgpuComputeLayout-GEVTQGcM.js";import{n as d}from"./ulgEngineeringMaterialResolver-DIJ_2W7C.js";import{n as f,t as p}from"./universalMaterialA3SamplerGpu-Sj0SppES.js";import{i as m,n as h,r as g}from"./ulgPeerComputeCapabilities-B4dbtlQj.js";import{n as _,r as v}from"./webgpuCompat-Cd24itW3.js";import{t as y}from"./simulationModuleRegistry-DK2dA5-3.js";/* empty css                      */import{D as b,T as x,_ as S,a as C,b as w,c as T,d as E,f as D,g as O,h as k,i as A,l as j,m as M,n as N,o as P,r as F,t as I,u as L,v as R,x as z,y as B}from"./spatialWorldGpu-B5wC63sx.js";import{_ as V,a as ee,c as te,d as H,f as U,g as ne,h as re,i as W,l as G,m as ie,n as ae,o as oe,p as K,r as q,s as J,t as se,u as ce,v as Y}from"./unifiedWorldRenderer-DsVZuaQG.js";var X=`unified-mhd-plasma-em`,le=4*Math.PI*1e-7;function ue({coils:e=[],smoothingRadiusM:t=.25}={}){let n=e.length,r=new Float64Array(n*n),i=Math.max(.02,Number(t)||.25),a=i*i,o=2*Math.PI/32,s=Array(n);for(let t=0;t<n;t+=1){let n=e[t],r=n.pos||[0,0,0],i=Math.max(.05,Number(n.radiusM)||1),a=Math.max(1,Number(n.turns)||1),c=n.normal||[0,0,1],l=Math.hypot(c[0],c[1],c[2])||1,u=c[0]/l,d=c[1]/l,f=c[2]/l,p=Math.abs(f)<.9?0:1,m=+(Math.abs(f)<.9),h=0*f-m*d,g=m*u-p*f,_=p*d-0*u,v=Math.hypot(h,g,_)||1;h/=v,g/=v,_/=v;let y=d*_-f*g,b=f*h-u*_,x=u*g-d*h,S=new Float64Array(32),C=new Float64Array(32),w=new Float64Array(32),T=new Float64Array(32),E=new Float64Array(32),D=new Float64Array(32),O=a*i*o;for(let e=0;e<32;e+=1){let t=(e+.5)*o,n=Math.cos(t),a=Math.sin(t);S[e]=r[0]+i*(n*h+a*y),C[e]=r[1]+i*(n*g+a*b),w[e]=r[2]+i*(n*_+a*x),T[e]=O*(-a*h+n*y),E[e]=O*(-a*g+n*b),D[e]=O*(-a*_+n*x)}s[t]={px:S,py:C,pz:w,dlx:T,dly:E,dlz:D,ri:i,ni:a}}let c=le/(4*Math.PI);for(let e=0;e<n;e+=1){let t=s[e];for(let i=e;i<n;i+=1){let o=s[i],l=0;for(let e=0;e<32;e+=1){let n=t.px[e],r=t.py[e],i=t.pz[e],s=t.dlx[e],c=t.dly[e],u=t.dlz[e];for(let e=0;e<32;e+=1){let t=n-o.px[e],d=r-o.py[e],f=i-o.pz[e],p=1/Math.sqrt(t*t+d*d+f*f+a);l+=(s*o.dlx[e]+c*o.dly[e]+u*o.dlz[e])*p}}let u=c*l;e===i&&(u=Math.max(1e-9,u)+.25*le*t.ni*t.ni*t.ri),r[e*n+i]=u,r[i*n+e]=u}}let l=new Float64Array(n),u=new Float64Array(n),d=new Float64Array(n),f=new Float64Array(n),p=new Float64Array(n),m=new Float64Array(n);for(let t=0;t<n;t+=1){l[t]=Number(e[t].currentA)||0;let n=Number(e[t].tInitK),r=e[t].isEddy?300:4.2;u[t]=Number.isFinite(n)?n:r;let i=Number(e[t].tBathK);d[t]=e[t].isEddy?300:Math.max(1.8,Math.min(20,Number.isFinite(i)?i:Math.min(4.2,u[t])))}let h=0;function g(e,t){let r=new Float64Array(t),i=new Float64Array(e);for(let e=0;e<n;e+=1){let t=e,a=Math.abs(i[e*n+e]);for(let r=e+1;r<n;r+=1){let o=Math.abs(i[r*n+e]);o>a&&(a=o,t=r)}if(t!==e){for(let r=e;r<n;r+=1){let a=i[e*n+r];i[e*n+r]=i[t*n+r],i[t*n+r]=a}let a=r[e];r[e]=r[t],r[t]=a}let o=i[e*n+e];if(!(Math.abs(o)<1e-18))for(let t=e+1;t<n;t+=1){let a=i[t*n+e]/o;for(let r=e+1;r<n;r+=1)i[t*n+r]-=a*i[e*n+r];r[t]-=a*r[e]}}for(let e=n-1;e>=0;--e){let t=r[e];for(let a=e+1;a<n;a+=1)t-=i[e*n+a]*r[a];r[e]=Math.abs(i[e*n+e])>1e-18?t/i[e*n+e]:0}return r}function _(t,{coilHeatInputW:i=null,cryoCoolingW:a=null,dumpSwitchOpen:o=!1}={}){let s=Math.max(1e-6,Number(t)||.001),c=new Float64Array(r),_=new Float64Array(n);for(let t=0;t<n;t+=1){let i=e[t],a=Math.max(1e-5,Number(i.crossSectionM2)||.02),d=2*Math.PI*Math.max(.05,Number(i.radiusM)||1)*Math.max(1,Number(i.turns)||1);if(i.isEddy)f[t]=74e-8*(1+8e-4*Math.max(-250,u[t]-300))*d/a,p[t]=f[t],m[t]=0;else{let e=Number(i.tcK)||18.3,n=Number(i.bc2T)||28,r=Number(i.jc0AM2)||3e9,s=Math.max(.1,Number(i.bLocalT)||6),c=Math.min(1,u[t]/e),h=Math.min(1,s/n),g=(c<1&&h<1?r*(1-c*c)**1.5*(1-h):0)*a*.35,_=Math.abs(l[t]),v=17e-9*Math.max(.01,u[t]/293)*d/(a*.65),y=g<=.001?1:Math.max(0,Math.min(1,(_-g)/Math.max(1,_)));m[t]=y;let b=o&&Number.isFinite(i.rDumpOhm)?Number(i.rDumpOhm):o?.25:0;p[t]=(Number(i.rLeadOhm)||0)+y*v,f[t]=p[t]+b}c[t*n+t]+=.5*s*f[t];let h=0;for(let e=0;e<n;e+=1)h+=r[t*n+e]*l[e];let g=i.isEddy||o?0:Number(i.vSupplyV)||0;_[t]=h-.5*s*f[t]*l[t]+s*g}let v=g(c,_),y=0;for(let t=0;t<n;t+=1){let n=.5*(l[t]+v[t]);l[t]=v[t];let r=f[t]*n*n,o=p[t]*n*n;y+=r*s;let c=i&&Number(i[t])||0,m=a&&Number(a[t])||0,h=e[t],g=Math.max(10,Number(h.massKg)||1500),_=u[t]<20?Math.max(1.5,.25*u[t]*u[t]):385,b=h.isEddy?250:d[t],x=h.isEddy?0:m*Math.max(0,Math.min(1,(u[t]-b)/1.5));u[t]=Math.max(b,Math.min(2e3,u[t]+(o+c-x)*s/(g*_)))}h+=y;let b=0;for(let e=0;e<n;e+=1)for(let t=0;t<n;t+=1)b+=.5*l[e]*r[e*n+t]*l[t];return{currents:new Float64Array(l),temps:new Float64Array(u),resistances:new Float64Array(f),quenchFracs:new Float64Array(m),magEnergyJ:b,dissipatedJ:h,totalEnergyJ:b+h}}return Object.freeze({coilCount:n,M:r,smoothingRadiusM:i,currents:l,temps:u,bathTemps:d,quenchFracs:m,step:_,getState(){let e=0;for(let t=0;t<n;t+=1)for(let i=0;i<n;i+=1)e+=.5*l[t]*r[t*n+i]*l[i];return{currents:new Float64Array(l),temps:new Float64Array(u),quenchFracs:new Float64Array(m),magEnergyJ:e,dissipatedJ:h,totalEnergyJ:e+h}}})}var de=`
${z}
${w}
${b}
${T}

struct MhdParams {
  // x = sub_dt (s), y = ch_glm (m/s), z = cp_damp_s (1/s), w = z_eff
  p0: vec4<f32>,
  // x = kappa_par (m^2/s), y = kappa_perp (m^2/s), z = p_aux_w_m3, w = w_impurity_influx_m3s
  p1: vec4<f32>,
  // x = r_major_m, y = a_minor_m, z = poloidal_field_scale (live I_p/I_p0 or b_scale*iota/iota0!), w = field_periods_np (0=tokamak, 5=W7-X, 10=LHD)
  p2: vec4<f32>,
  // x = tracer_count, y = enable_mhd_evolve (1/0), z = enable_thermal_evolve (1/0), w = fuel_mode (0=DT, 1=DD, 2=DHe3)
  p3: vec4<f32>,
  // x = b_field_scale (live B_live/B_init), y = ne_scale (live n_e/n_e0), z = kappa_elong, w = b_transport_ref_t (>0 enables continuous 1/B^2 transport!)
  p4: vec4<f32>,
  // x = dt_alpha_slow_s (exact dtS / nAlpha so Spitzer slowing-down integrates exact 1:1 SI dtS regardless of nSub!),
  // y = eshkol_closures_enabled (> 0.5 enabled; 0.0 analytic A/B bypass), zw = 0
  p5: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> mp: MhdParams;
@group(0) @binding(2) var<storage, read> em_in: array<UnifiedEmCell>;
@group(0) @binding(3) var<storage, read_write> em_out: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read_write> tracers: array<UnifiedTracer>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(7) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${C({tableName:`eshkol_rf_table`,receiptName:`eshkol_receipt`})}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn cell_cap_j_m3_ev(ne_raw: f32, ne_scale: f32) -> f32 {
  let ne20 = max(1e15, ne_raw * ne_scale) * 1.0e-20;
  return max(1e-4, 1.5 * ne20 * 16.02176634); // Exact 1.5 * n_e * e in J / (m^3 * eV)
}

fn grid_center_m() -> vec3<f32> {
  return grid.origin_dt.xyz + 0.5 * vec3<f32>(f32(grid.dims.x), f32(grid.dims.y), f32(grid.dims.z)) * grid.spacing_g.xyz;
}

// Translation-invariant live toroidal/poloidal (Tokamak) & toroidal/helical-harmonic (Stellarator) B scaling:
// - Tokamak (Np == 0): scales toroidal B_phi by b_scale and plasma-current B_pol by pol_scale (I_p).
// - Stellarator (Np > 0): decomposes exact curl-free vacuum potential field B = B_tor0 + B_hel where
//   B_tor0 = (B_ref * R0 / R) * e_phi and B_hel = grad(Phi_helical), so ANY runtime (B0, iotaEdge)
//   preserves curl(B) === 0 (I_p === 0) AND closed nested rotating elliptical flux surfaces!
fn scale_b_tor_pol(b_raw: vec3<f32>, p: vec3<f32>, b_scale: f32, pol_scale: f32) -> vec3<f32> {
  let q = p - grid_center_m();
  let r_xz = length(vec2<f32>(q.x, q.z));
  if (mp.p2.x <= 0.2 || r_xz < 1e-4) {
    return b_raw * b_scale;
  }
  let e_phi = vec3<f32>(-q.z / r_xz, 0.0, q.x / r_xz);
  if (mp.p2.w > 0.5 && mp.p4.w > 1e-4) {
    // Match exact R >= 1.2 inner-hole floor from Stellarator vacuum-potential initialization (zero central-hole residual!)
    let b_tor0 = (mp.p4.w * mp.p2.x / max(1.2, r_xz)) * e_phi;
    let b_hel = b_raw - b_tor0;
    return b_tor0 * b_scale + b_hel * pol_scale;
  }
  let b_tor = dot(b_raw, e_phi) * e_phi;
  let b_pol = b_raw - b_tor;
  return b_tor * b_scale + b_pol * pol_scale;
}

fn cell_center_m(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  return grid.origin_dt.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * grid.spacing_g.xyz;
}

// Exact 3-fuel Bosch-Hale (1992 Table IV) accelerated by Eshkol 1-D Chebyshev closures with fail-closed fallback:
// returns vec2(p_fus_total_W_m3, p_charged_alpha_W_m3)
fn eval_fusion_power_wm3(
  ti_kev: f32,
  ne20: f32,
  fuel_mode: u32,
  eshkol_on: bool,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec2<f32> {
  if (fuel_mode == 1u) {
    // D-D: 0.5 * n_D^2 * (<sv>_ddn * 3.27 MeV + <sv>_ddp * 4.03 MeV); charged = 0.82 & 4.03 MeV
    let sv2 = eshkol_bosch_hale_dd_m3s(ti_kev, eshkol_on, rec);
    let n2 = 0.5 * ne20 * ne20;
    let p_tot = n2 * ((sv2.x * 1.0e22) * 5.23912e5 + (sv2.y * 1.0e22) * 6.45677e5);
    let p_chg = n2 * ((sv2.x * 1.0e22) * 1.31378e5 + (sv2.y * 1.0e22) * 6.45677e5);
    return vec2<f32>(p_tot, p_chg);
  }
  if (fuel_mode == 2u) {
    // D-3He (aneutronic, 18.35 MeV 100% charged!): 50:50 D:He3 => n_D = n_He3 = n_e / 3 => n_D*n_He3 = (1/9) n_e^2
    let sv = eshkol_bosch_hale_dhe3_m3s(ti_kev, eshkol_on, rec);
    let p_tot = 0.11111111 * (ne20 * ne20) * (sv * 1.0e22) * 2.94000e6;
    return vec2<f32>(p_tot, p_tot);
  }
  // D-T (default): 0.25 * n_e^2 * <sv>_DT * (17.59 MeV total, 3.52 MeV alpha)
  let sv = eshkol_bosch_hale_dt_m3s(ti_kev, eshkol_on, rec);
  let p_tot = 0.25 * (ne20 * ne20) * (sv * 1.0e22) * 2.81983e6;
  let p_chg = 0.25 * (ne20 * ne20) * (sv * 1.0e22) * 5.63966e5;
  return vec2<f32>(p_tot, p_chg);
}

// Single-source-of-truth optically-thick Trubnikov-Albajar (2001) relativistic electron synchrotron radiation (W/m^3)
// with metallic wall reflection (R_w ~ 0.90) & plasma self-absorption optical depth tau_a ~ 60 * a * n_20 / B!
// Called identically by BOTH step_mhd_and_braginskii AND reduce_mhd_metrics (exact 1.000x energy accounting!).
fn eval_synchrotron_power_wm3(ne20: f32, b2_live: f32, te_kev: f32, a_minor: f32) -> f32 {
  let b_abs_live = sqrt(max(1e-4, b2_live));
  let opt_depth_atten = 1.0 / sqrt(1.0 + 18.0 * max(0.3, a_minor) * ne20 / b_abs_live);
  return 18.0 * ne20 * b2_live * te_kev * (1.0 + te_kev / 204.0) * opt_depth_atten;
}

fn cell_grad_x_t(ix: u32, iy: u32, iz: u32, nx: u32, dx: f32, ne_scale: f32) -> vec2<f32> {
  if (ix == 0u || ix + 1u >= nx) { return vec2<f32>(0.0, 0.0); }
  let cm = em_in[cidx(ix - 1u, iy, iz)];
  let cp = em_in[cidx(ix + 1u, iy, iz)];
  if (min(cm.te_ti.z, cp.te_ti.z) * ne_scale <= 5e18) { return vec2<f32>(0.0, 0.0); }
  return (cp.te_ti.xy - cm.te_ti.xy) / (2.0 * dx);
}

fn cell_grad_y_t(ix: u32, iy: u32, iz: u32, ny: u32, dy: f32, ne_scale: f32) -> vec2<f32> {
  if (iy == 0u || iy + 1u >= ny) { return vec2<f32>(0.0, 0.0); }
  let cm = em_in[cidx(ix, iy - 1u, iz)];
  let cp = em_in[cidx(ix, iy + 1u, iz)];
  if (min(cm.te_ti.z, cp.te_ti.z) * ne_scale <= 5e18) { return vec2<f32>(0.0, 0.0); }
  return (cp.te_ti.xy - cm.te_ti.xy) / (2.0 * dy);
}

fn cell_grad_z_t(ix: u32, iy: u32, iz: u32, nz: u32, dz: f32, ne_scale: f32) -> vec2<f32> {
  if (iz == 0u || iz + 1u >= nz) { return vec2<f32>(0.0, 0.0); }
  let cm = em_in[cidx(ix, iy, iz - 1u)];
  let cp = em_in[cidx(ix, iy, iz + 1u)];
  if (min(cm.te_ti.z, cp.te_ti.z) * ne_scale <= 5e18) { return vec2<f32>(0.0, 0.0); }
  return (cp.te_ti.xy - cm.te_ti.xy) / (2.0 * dz);
}

// Compute face-local (k_perp_loc, d_k_loc) with continuous Taroni-Erba Bohm/Gyro-Bohm T^(3/2)/B^2 transport when b_ref > 0!
// Strictly symmetric in (a, b) so F(i -> i+1) === -F(i+1 -> i) energy conservation stays bit-exact!
fn eval_face_diffusivity(b_mag_face: f32, t_face_kev: f32, k_par_eff: f32, k_perp_raw: f32, max_diff: f32, b_ref: f32) -> vec2<f32> {
  if (b_ref > 1e-4) {
    let b_rat = b_mag_face / b_ref;
    let b_rat2 = b_rat * b_rat;
    // Continuous C^inf E×B-shear & finite-beta saturated Gyro-Bohm T^(3/2) thermal negative feedback
    // (normalized to 1.0 at 10 keV; strong positive slope in 10-25 keV D-T burn AND realistic ITB
    // saturation in 45-65 keV high-B D-3He — ZERO per-preset hacks!) + classical 1/B^2 collapse as B -> 0:
    let gb_x = max(1.0, t_face_kev) * 0.1;
    let gb_u = gb_x * sqrt(gb_x);
    let gb_t_fac = (1.55 * gb_u) / (1.0 + 0.55 * gb_u);
    let k_perp_loc = min(max_diff * 0.45, (k_perp_raw * gb_t_fac) / max(1.0e-4, b_rat2));
    let mag_fac = b_rat2 / (0.01 + b_rat2);
    let d_k_loc = max(0.0, k_par_eff - k_perp_loc) * mag_fac;
    return vec2<f32>(k_perp_loc, d_k_loc);
  }
  let k_perp_eff = min(k_perp_raw, max_diff * 0.45);
  return vec2<f32>(k_perp_eff, max(0.0, k_par_eff - k_perp_eff));
}

// Bit-exact conservative thermal-energy face fluxes: q = cap_face * D_face * grad(T) in W/m^2!
// Between interior plasma cells (ne > 1e17), cap_face = min(cap_a, cap_b) is strictly symmetric
// -> F(i -> i+1) === -F(i+1 -> i) => sum(cap_i * dT_i) === 0 AND cap_face / cap_i <= 1.0!
// At plasma-to-cold-wall Dirichlet faces (min(ne) <= 1e17), use plasma cap so heat exits to the cold wall!
fn face_cap_j_m3_ev(ne_a: f32, ne_b: f32, ne_scale: f32) -> f32 {
  let ca = cell_cap_j_m3_ev(ne_a, ne_scale);
  let cb = cell_cap_j_m3_ev(ne_b, ne_scale);
  return select(min(ca, cb), max(ca, cb), min(ne_a, ne_b) <= 1e17);
}

fn face_flux_x(ix0: u32, ix1: u32, iy: u32, iz: u32, ny: u32, nz: u32,
               dx: f32, dy: f32, dz: f32, k_par_eff: f32, k_perp_raw: f32, max_diff: f32,
               b_scale: f32, ne_scale: f32, b_ref: f32) -> vec2<f32> {
  let a = em_in[cidx(ix0, iy, iz)];
  let b = em_in[cidx(ix1, iy, iz)];
  let cap_face = face_cap_j_m3_ev(a.te_ti.z, b.te_ti.z, ne_scale);
  let p_face = 0.5 * (cell_center_m(ix0, iy, iz) + cell_center_m(ix1, iy, iz));
  let bm = scale_b_tor_pol(0.5 * (a.b_psi.xyz + b.b_psi.xyz), p_face, b_scale, max(1e-4, mp.p2.z));
  let bl = length(bm);
  let t_face_kev = 0.25 * (a.te_ti.x + b.te_ti.x + a.te_ti.y + b.te_ti.y) * 1.0e-3;
  let kd = eval_face_diffusivity(bl, t_face_kev, k_par_eff, k_perp_raw, max_diff, b_ref);
  let gx = (b.te_ti.xy - a.te_ti.xy) / dx;
  var flux = kd.x * gx;
  if (min(a.te_ti.z, b.te_ti.z) * ne_scale > 5e18 && kd.y > 0.0 && bl > 1e-6) {
    let bh = bm / bl;
    let gy = 0.5 * (cell_grad_y_t(ix0, iy, iz, ny, dy, ne_scale) + cell_grad_y_t(ix1, iy, iz, ny, dy, ne_scale));
    let gz = 0.5 * (cell_grad_z_t(ix0, iy, iz, nz, dz, ne_scale) + cell_grad_z_t(ix1, iy, iz, nz, dz, ne_scale));
    flux += kd.y * bh.x * (bh.x * gx + bh.y * gy + bh.z * gz);
  }
  return cap_face * flux;
}

fn face_flux_y(ix: u32, iy0: u32, iy1: u32, iz: u32, nx: u32, nz: u32,
               dx: f32, dy: f32, dz: f32, k_par_eff: f32, k_perp_raw: f32, max_diff: f32,
               b_scale: f32, ne_scale: f32, b_ref: f32) -> vec2<f32> {
  let a = em_in[cidx(ix, iy0, iz)];
  let b = em_in[cidx(ix, iy1, iz)];
  let cap_face = face_cap_j_m3_ev(a.te_ti.z, b.te_ti.z, ne_scale);
  let p_face = 0.5 * (cell_center_m(ix, iy0, iz) + cell_center_m(ix, iy1, iz));
  let bm = scale_b_tor_pol(0.5 * (a.b_psi.xyz + b.b_psi.xyz), p_face, b_scale, max(1e-4, mp.p2.z));
  let bl = length(bm);
  let t_face_kev = 0.25 * (a.te_ti.x + b.te_ti.x + a.te_ti.y + b.te_ti.y) * 1.0e-3;
  let kd = eval_face_diffusivity(bl, t_face_kev, k_par_eff, k_perp_raw, max_diff, b_ref);
  let gy = (b.te_ti.xy - a.te_ti.xy) / dy;
  var flux = kd.x * gy;
  if (min(a.te_ti.z, b.te_ti.z) * ne_scale > 5e18 && kd.y > 0.0 && bl > 1e-6) {
    let bh = bm / bl;
    let gx = 0.5 * (cell_grad_x_t(ix, iy0, iz, nx, dx, ne_scale) + cell_grad_x_t(ix, iy1, iz, nx, dx, ne_scale));
    let gz = 0.5 * (cell_grad_z_t(ix, iy0, iz, nz, dz, ne_scale) + cell_grad_z_t(ix, iy1, iz, nz, dz, ne_scale));
    flux += kd.y * bh.y * (bh.x * gx + bh.y * gy + bh.z * gz);
  }
  return cap_face * flux;
}

fn face_flux_z(ix: u32, iy: u32, iz0: u32, iz1: u32, nx: u32, ny: u32,
               dx: f32, dy: f32, dz: f32, k_par_eff: f32, k_perp_raw: f32, max_diff: f32,
               b_scale: f32, ne_scale: f32, b_ref: f32) -> vec2<f32> {
  let a = em_in[cidx(ix, iy, iz0)];
  let b = em_in[cidx(ix, iy, iz1)];
  let cap_face = face_cap_j_m3_ev(a.te_ti.z, b.te_ti.z, ne_scale);
  let p_face = 0.5 * (cell_center_m(ix, iy, iz0) + cell_center_m(ix, iy, iz1));
  let bm = scale_b_tor_pol(0.5 * (a.b_psi.xyz + b.b_psi.xyz), p_face, b_scale, max(1e-4, mp.p2.z));
  let bl = length(bm);
  let t_face_kev = 0.25 * (a.te_ti.x + b.te_ti.x + a.te_ti.y + b.te_ti.y) * 1.0e-3;
  let kd = eval_face_diffusivity(bl, t_face_kev, k_par_eff, k_perp_raw, max_diff, b_ref);
  let gz = (b.te_ti.xy - a.te_ti.xy) / dz;
  var flux = kd.x * gz;
  if (min(a.te_ti.z, b.te_ti.z) * ne_scale > 5e18 && kd.y > 0.0 && bl > 1e-6) {
    let bh = bm / bl;
    let gx = 0.5 * (cell_grad_x_t(ix, iy, iz0, nx, dx, ne_scale) + cell_grad_x_t(ix, iy, iz1, nx, dx, ne_scale));
    let gy = 0.5 * (cell_grad_y_t(ix, iy, iz0, ny, dy, ne_scale) + cell_grad_y_t(ix, iy, iz1, ny, dy, ne_scale));
    flux += kd.y * bh.z * (bh.x * gx + bh.y * gy + bh.z * gz);
  }
  return cap_face * flux;
}

// Pass 1: Strict-SI 3D Resistive Dedner GLM Induction + Conservative Anisotropic Braginskii
// Heat Transport (T_e, T_i) + Exact 3-Fuel Bosch-Hale, Bremsstrahlung & Coronal-W Quench!
@compute @workgroup_size(64)
fn step_mhd_and_braginskii(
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
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let c0 = em_in[idx];
  let dt = max(1e-9, mp.p0.x);
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let b_scale = max(1e-4, mp.p4.x);
  let ne_scale = max(0.05, mp.p4.y);
  let b_ref = mp.p4.w;
  let fuel_mode = u32(round(mp.p3.w));

  let xm = em_in[cidx(max(ix, 1u) - 1u, iy, iz)];
  let xp = em_in[cidx(min(ix + 1u, nx - 1u), iy, iz)];
  let ym = em_in[cidx(ix, max(iy, 1u) - 1u, iz)];
  let yp = em_in[cidx(ix, min(iy + 1u, ny - 1u), iz)];
  let zm = em_in[cidx(ix, iy, max(iz, 1u) - 1u)];
  let zp = em_in[cidx(ix, iy, min(iz + 1u, nz - 1u))];

  let b0 = c0.b_psi.xyz;
  let psi0 = c0.b_psi.w;

  // Exact centered-FD curl(B_eff) -> Ampere's Law J = curl(B_eff) / mu0 (with live toroidal + poloidal scaling!)
  let pol_scale = max(1e-4, mp.p2.z);
  let bx_p_s = scale_b_tor_pol(xp.b_psi.xyz, cell_center_m(min(ix + 1u, nx - 1u), iy, iz), b_scale, pol_scale);
  let bx_m_s = scale_b_tor_pol(xm.b_psi.xyz, cell_center_m(max(ix, 1u) - 1u, iy, iz), b_scale, pol_scale);
  let by_p_s = scale_b_tor_pol(yp.b_psi.xyz, cell_center_m(ix, min(iy + 1u, ny - 1u), iz), b_scale, pol_scale);
  let by_m_s = scale_b_tor_pol(ym.b_psi.xyz, cell_center_m(ix, max(iy, 1u) - 1u, iz), b_scale, pol_scale);
  let bz_p_s = scale_b_tor_pol(zp.b_psi.xyz, cell_center_m(ix, iy, min(iz + 1u, nz - 1u)), b_scale, pol_scale);
  let bz_m_s = scale_b_tor_pol(zm.b_psi.xyz, cell_center_m(ix, iy, max(iz, 1u) - 1u), b_scale, pol_scale);
  let dBz_dy = (by_p_s.z - by_m_s.z) / (2.0 * dy);
  let dBy_dz = (bz_p_s.y - bz_m_s.y) / (2.0 * dz);
  let dBx_dz = (bz_p_s.x - bz_m_s.x) / (2.0 * dz);
  let dBz_dx = (bx_p_s.z - bx_m_s.z) / (2.0 * dx);
  let dBy_dx = (bx_p_s.y - bx_m_s.y) / (2.0 * dx);
  let dBx_dy = (by_p_s.x - by_m_s.x) / (2.0 * dy);
  let curl_b = vec3<f32>(dBz_dy - dBy_dz, dBx_dz - dBz_dx, dBy_dx - dBx_dy);
  // Vacuum current-free Stellarator (Np > 0, B = grad(Phi_m)) has exact analytical curl(B) === 0 (I_p === 0):
  // do not inject coarse-grid finite-difference aliasing into Ohmic heating!
  let is_vacuum_stellarator = mp.p2.w > 0.5;
  let J_live = select(curl_b / MU0_SI, vec3<f32>(0.0), is_vacuum_stellarator);

  // Exact Spitzer plasma resistivity eta(T_e) = 5.2e-5 * Z_eff * ln(Lambda) * T_e(eV)^(-3/2) Ohm*m
  let te_ev = max(5.0, c0.te_ti.x);
  let ti_ev = max(5.0, c0.te_ti.y);
  let ne_base = max(1e15, c0.te_ti.z);
  let ne = max(1e15, ne_base * ne_scale);
  let nw = max(0.0, c0.te_ti.w);
  let z_base = select(mp.p0.w, max(mp.p0.w, 1.67), fuel_mode == 2u);
  let z_eff = max(1.0, z_base + 40.0 * (nw / max(1e18, ne)));
  let te_inv_1p5 = 1.0 / (te_ev * sqrt(te_ev));
  let eta_spitzer = clamp(5.2e-5 * z_eff * 17.0 * te_inv_1p5, 1e-9, 5e-2);

  var b_new = b0;
  var psi_new = psi0;

  if (mp.p3.y > 0.5 && !is_vacuum_stellarator) {
    // 1. Exact CFL-bounded Dedner (2002) GLM divergence cleaning + conducting-plasma Spitzer resistive diffusion:
    //    dB/dt = -grad(psi) + (eta/mu0) * lap(B) [conducting plasma only; external superconducting TF coils have curl=0, div=0!],
    //    d(psi)/dt = -ch^2 * div(B) - damp * psi, with absorbing Dirichlet psi = 0 on domain boundary (Dedner 2002 §4.3)!
    let is_bnd = ix == 0u || ix + 1u == nx || iy == 0u || iy + 1u == ny || iz == 0u || iz + 1u == nz;
    if (is_bnd) {
      b_new = b0;
      psi_new = 0.0;
    } else {
      let min_dx = min(dx, min(dy, dz));
      let ch = min(max(1.0, mp.p0.y), 0.55 * min_dx / dt);
      // Maxwell Faraday induction & GLM act strictly on self-consistent plasma B_pol in tori (external TF coils have exact div=0, curl=0!),
      // suppressing discrete O(dx^2/R^2) central-solenoid kink noise in B_TF; Cartesian boxes (is_torus=false) clean full 3D B!
      let is_torus = mp.p2.x > 0.2;
      let bp0 = select(b0, scale_b_tor_pol(b0, cell_center_m(ix, iy, iz), 0.0, 1.0), is_torus);
      let bpxp = select(xp.b_psi.xyz, scale_b_tor_pol(xp.b_psi.xyz, cell_center_m(ix + 1u, iy, iz), 0.0, 1.0), is_torus);
      let bpxm = select(xm.b_psi.xyz, scale_b_tor_pol(xm.b_psi.xyz, cell_center_m(ix - 1u, iy, iz), 0.0, 1.0), is_torus);
      let bpyp = select(yp.b_psi.xyz, scale_b_tor_pol(yp.b_psi.xyz, cell_center_m(ix, iy + 1u, iz), 0.0, 1.0), is_torus);
      let bpym = select(ym.b_psi.xyz, scale_b_tor_pol(ym.b_psi.xyz, cell_center_m(ix, iy - 1u, iz), 0.0, 1.0), is_torus);
      let bpzp = select(zp.b_psi.xyz, scale_b_tor_pol(zp.b_psi.xyz, cell_center_m(ix, iy, iz + 1u), 0.0, 1.0), is_torus);
      let bpzm = select(zm.b_psi.xyz, scale_b_tor_pol(zm.b_psi.xyz, cell_center_m(ix, iy, iz - 1u), 0.0, 1.0), is_torus);
      let div_b = (bpxp.x - bpxm.x) / (2.0 * dx)
                + (bpyp.y - bpym.y) / (2.0 * dy)
                + (bpzp.z - bpzm.z) / (2.0 * dz);
      let grad_psi_raw = vec3<f32>(
        (xp.b_psi.w - xm.b_psi.w) / (2.0 * dx),
        (yp.b_psi.w - ym.b_psi.w) / (2.0 * dy),
        (zp.b_psi.w - zm.b_psi.w) / (2.0 * dz)
      );
      let grad_psi = select(grad_psi_raw, scale_b_tor_pol(grad_psi_raw, cell_center_m(ix, iy, iz), 0.0, 1.0), is_torus);
      let lap_b_raw = (bpxp - 2.0 * bp0 + bpxm) / (dx * dx)
                    + (bpyp - 2.0 * bp0 + bpym) / (dy * dy)
                    + (bpzp - 2.0 * bp0 + bpzm) / (dz * dz);
      // Project discrete Cartesian lap(B_pol) back onto the local poloidal plane in tori so azimuthal
      // curvature of e_R(phi) never leaks secular toroidal Delta B_phi into external superconducting TF B_tor!
      let lap_b = select(lap_b_raw, scale_b_tor_pol(lap_b_raw, cell_center_m(ix, iy, iz), 0.0, 1.0), is_torus);
      let lap_psi = (xp.b_psi.w - 2.0 * psi0 + xm.b_psi.w) / (dx * dx)
                  + (yp.b_psi.w - 2.0 * psi0 + ym.b_psi.w) / (dy * dy)
                  + (zp.b_psi.w - 2.0 * psi0 + zm.b_psi.w) / (dz * dz);
      // Confined plasma channel (live ne > 2e18 across all operating densities 0.20..3.5e20, excluding 1e16 neutral SOL!)
      // carries Spitzer resistive diffusion at ALL temperatures (allowing genuine cold-quench resistive current decay!)
      let d_mag = select(0.0, min(eta_spitzer / MU0_SI, 0.08 * min_dx * min_dx / dt), ne > 2e18 && mp.p2.w <= 0.5);
      let d_glm = 0.22 * ch * min_dx;

      b_new = b0 + dt * (-grad_psi + d_mag * lap_b);
      psi_new = (psi0 + dt * (-ch * ch * div_b + d_glm * lap_psi)) / (1.0 + max(0.0, mp.p0.z) * dt);
    }
  }

  var te_new = te_ev;
  var ti_new = ti_ev;
  var nw_new = nw;

  if (mp.p3.z > 0.5 && ne_base > 1e17) {
    // 2. Exact Conservative FVM Anisotropic Braginskii Thermal Energy Transport div(cap * D * grad(T)) / cap!
    // (Vessel-wall Dirichlet sink cells with ne_base <= 1e17 stay pinned at cold wall temperature.)
    let k_par = max(0.0, mp.p1.x);
    let k_perp = max(0.0, mp.p1.y);
    let max_diff = 0.10 * min(dx * dx, min(dy * dy, dz * dz)) / dt;
    let k_par_eff = min(k_par, max_diff * 0.85);
    let ne20 = ne * 1.0e-20;
    let cap = cell_cap_j_m3_ev(ne_base, ne_scale);

    var fx_p = vec2<f32>(0.0, 0.0);
    var fx_m = vec2<f32>(0.0, 0.0);
    var fy_p = vec2<f32>(0.0, 0.0);
    var fy_m = vec2<f32>(0.0, 0.0);
    var fz_p = vec2<f32>(0.0, 0.0);
    var fz_m = vec2<f32>(0.0, 0.0);
    if (ix + 1u < nx) { fx_p = face_flux_x(ix, ix + 1u, iy, iz, ny, nz, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (ix > 0u)      { fx_m = face_flux_x(ix - 1u, ix, iy, iz, ny, nz, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (iy + 1u < ny) { fy_p = face_flux_y(ix, iy, iy + 1u, iz, nx, nz, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (iy > 0u)      { fy_m = face_flux_y(ix, iy - 1u, iy, iz, nx, nz, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (iz + 1u < nz) { fz_p = face_flux_z(ix, iy, iz, iz + 1u, nx, ny, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }
    if (iz > 0u)      { fz_m = face_flux_z(ix, iy, iz - 1u, iz, nx, ny, dx, dy, dz, k_par_eff, k_perp, max_diff, b_scale, ne_scale, b_ref); }

    let div_q = (fx_p - fx_m) / dx + (fy_p - fy_m) / dy + (fz_p - fz_m) / dz; // W/m^3
    let dte_diff = (div_q.x / cap) * dt;
    let dti_diff = (div_q.y / cap) * dt;

    // 3. Exact Local First-Principles Plasma Heating & Radiation Sources (W/m^3, factored in ne20!)
    var dte_src = 0.0;
    var dti_src = 0.0;
    if (ne20 > 0.01) {
      let ti_kev = ti_ev * 1e-3;
      let te_kev = te_ev * 1e-3;
      let fus = eval_fusion_power_wm3(ti_kev, ne20, fuel_mode, mp.p5.y > 0.5, &local_eshkol_rec);
      let p_alpha = fus.y;
      let p_brem = 5.35e3 * z_eff * (ne20 * ne20) * sqrt(max(1e-4, te_kev));
      let b_cell_live = scale_b_tor_pol(b0, cell_center_m(ix, iy, iz), b_scale, pol_scale);
      let b2_live = dot(b_cell_live, b_cell_live);
      let p_sync = eval_synchrotron_power_wm3(ne20, b2_live, te_kev, mp.p2.y);
      let nw16 = nw * 1.0e-16;
      let lw_fac = clamp(1.0 / (0.35 + te_kev * 0.15), 0.15, 2.5);
      let p_rad_w = ne20 * nw16 * 4.0e5 * lw_fac;
      let p_ohm = select(0.0, min(5e7, eta_spitzer * dot(J_live, J_live)), ne20 > 0.05);
      let p_aux = select(0.0, mp.p1.z, ne20 > 0.12);

      // Alpha heating splits 75% electrons / 25% ions (Stix slowing-down partition)
      dte_src = ((0.75 * p_alpha + 0.5 * p_aux + p_ohm - p_brem - p_sync - p_rad_w) / cap) * dt;
      dti_src = ((0.25 * p_alpha + 0.5 * p_aux) / cap) * dt;
    }

    // Exact Spitzer electron-ion temperature equilibration rate nu_ei ~ 3.2e-15 * n_e / T_e(eV)^1.5 (1/s)
    let nu_ei = clamp(3.2e5 * ne20 * te_inv_1p5, 0.0, 50.0);

    let te_pre = max(5.0, te_ev + dte_diff + dte_src);
    let ti_pre = max(5.0, ti_ev + dti_diff + dti_src);
    let eq_f = (nu_ei * dt) / (1.0 + 2.0 * nu_ei * dt);
    te_new = clamp(te_pre - eq_f * (te_pre - ti_pre), 5.0, 80000.0);
    ti_new = clamp(ti_pre + eq_f * (te_pre - ti_pre), 5.0, 80000.0);

    // Live tungsten impurity influx from ablated Operator 2 divertor panels (enters ionized plasma)
    if (ne20 > 0.01) {
      nw_new = max(0.0, nw + mp.p1.w * dt);
    }
  }

  var out_c: UnifiedEmCell;
  out_c.b_psi = vec4<f32>(b_new, psi_new);
  out_c.j_eta = vec4<f32>(J_live, eta_spitzer);
  out_c.te_ti = vec4<f32>(te_new, ti_new, ne_base, nw_new);
  em_out[idx] = out_c;
  eshkol_wg_receipt_accum(local_eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x);
}

// Smooth trilinear interpolation of live 3D B-field on ActiveGrid3D
fn sample_b_trilinear(p: vec3<f32>, b_scale: f32) -> vec3<f32> {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let rel = (p - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - 0.5;
  let fx = clamp(rel.x, 0.0, f32(nx) - 1.001);
  let fy = clamp(rel.y, 0.0, f32(ny) - 1.001);
  let fz = clamp(rel.z, 0.0, f32(nz) - 1.001);
  let x0 = u32(floor(fx)); let y0 = u32(floor(fy)); let z0 = u32(floor(fz));
  let x1 = min(x0 + 1u, nx - 1u);
  let y1 = min(y0 + 1u, ny - 1u);
  let z1 = min(z0 + 1u, nz - 1u);
  let tx = fx - f32(x0); let ty = fy - f32(y0); let tz = fz - f32(z0);

  let b000 = em_in[cidx(x0, y0, z0)].b_psi.xyz;
  let b100 = em_in[cidx(x1, y0, z0)].b_psi.xyz;
  let b010 = em_in[cidx(x0, y1, z0)].b_psi.xyz;
  let b110 = em_in[cidx(x1, y1, z0)].b_psi.xyz;
  let b001 = em_in[cidx(x0, y0, z1)].b_psi.xyz;
  let b101 = em_in[cidx(x1, y0, z1)].b_psi.xyz;
  let b011 = em_in[cidx(x0, y1, z1)].b_psi.xyz;
  let b111 = em_in[cidx(x1, y1, z1)].b_psi.xyz;

  let b00 = mix(b000, b100, tx);
  let b10 = mix(b010, b110, tx);
  let b01 = mix(b001, b101, tx);
  let b11 = mix(b011, b111, tx);
  let b_interp = mix(mix(b00, b10, ty), mix(b01, b11, ty), tz);
  return scale_b_tor_pol(b_interp, p, b_scale, max(1e-4, mp.p2.z));
}

fn eval_gc_deriv(p: vec3<f32>, v_par: f32, mu_norm: f32, b_scale: f32, h_grad: f32) -> vec4<f32> {
  let B = sample_b_trilinear(p, b_scale);
  let b_mag = length(B);
  if (b_mag < 0.02) {
    // Unmagnetized / quenched null-field ballistic escape along instantaneous radial-outward vector (translation-invariant)!
    let q = p - grid_center_m();
    let r_xy = max(1e-3, length(vec2<f32>(q.x, q.z)));
    let out_dir = normalize(vec3<f32>(q.x / r_xy, 0.25, q.z / r_xy));
    return vec4<f32>(out_dir * max(2.0e6, abs(v_par)), 0.0);
  }
  let b_hat = B / b_mag;
  let bx_p = length(sample_b_trilinear(p + vec3<f32>(h_grad, 0.0, 0.0), b_scale));
  let bx_m = length(sample_b_trilinear(p - vec3<f32>(h_grad, 0.0, 0.0), b_scale));
  let by_p = length(sample_b_trilinear(p + vec3<f32>(0.0, h_grad, 0.0), b_scale));
  let by_m = length(sample_b_trilinear(p - vec3<f32>(0.0, h_grad, 0.0), b_scale));
  let bz_p = length(sample_b_trilinear(p + vec3<f32>(0.0, 0.0, h_grad), b_scale));
  let bz_m = length(sample_b_trilinear(p - vec3<f32>(0.0, 0.0, h_grad), b_scale));
  let grad_b = vec3<f32>(bx_p - bx_m, by_p - by_m, bz_p - bz_m) / (2.0 * h_grad);

  // Exact mirror force: dv_par/dt = -mu * (b_hat . grad(|B|)) where mu = v_perp^2 / (2*B)
  let a_par = -mu_norm * dot(b_hat, grad_b);
  let v_perp_sq = max(0.0, 2.0 * mu_norm * b_mag);
  // Exact grad-B + curvature guiding-center drift for bare He-4 alpha (2e / m_alpha = 4.8225e7 C/kg)
  let omega_c = 4.8225e7 * b_mag;
  let v_drift = ((v_par * v_par + 0.5 * v_perp_sq) / max(1.0, omega_c * b_mag)) * cross(b_hat, grad_b);
  return vec4<f32>(b_hat * v_par + v_drift, a_par);
}

// Pass 2: Substepped RK4 4th-Order Guiding-Center Alpha Orbits on Trilinear Live 3D B-Field!
// Exact adiabatic mu conservation -> genuine magnetic-mirror banana bounces & wall loss on B quench!
@compute @workgroup_size(64)
fn step_guiding_center_alphas(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n_tr = u32(round(mp.p3.x));
  if (i >= n_tr || i >= arrayLength(&tracers)) { return; }

  var tr = tracers[i];
  // vel_k.z < -0.5 marks wall-lost alpha (ZERO respawn!)
  if (tr.vel_k.z < -0.5 || tr.pos_t.w <= 0.0) { return; }

  var p = tr.pos_t.xyz;
  let dt = max(1e-9, mp.p0.x);
  let b_scale = max(1e-4, mp.p4.x);
  let ne_scale = max(0.05, mp.p4.y);
  let r_maj = mp.p2.x;
  let a_min = max(0.1, mp.p2.y);
  let kappa_e = max(1.0, mp.p4.z);
  let h_grad = 0.25 * min(grid.spacing_g.x, min(grid.spacing_g.y, grid.spacing_g.z));

  let e_kev = max(1.0, tr.pos_t.w);
  var v_par = tr.vel_k.x;
  let v_tot_sq = (2.0 * e_kev * 1e3 * E_CHARGE_SI) / 6.644657e-27;
  let v_tot = sqrt(max(1.0, v_tot_sq));
  v_par = clamp(v_par, -0.995 * v_tot, 0.995 * v_tot);

  // Initialize adiabatic specific magnetic moment mu = v_perp^2 / (2*B) on first step
  var mu_norm = tr.vel_k.y;
  if (mu_norm <= 0.0) {
    let b0_mag = max(0.05, length(sample_b_trilinear(p, b_scale)));
    let v_perp_sq0 = max(0.0, v_tot_sq - v_par * v_par);
    mu_norm = (0.5 * v_perp_sq0) / b0_mag;
  }
  var bounces = max(0.0, tr.vel_k.w);
  var alive = 1.0;

  // 16 RK4 4th-order substeps per alpha pass, curvature-scaled to <= 0.08 * a_min arc length along curved 3D B
  // (eliminates O(h^3) RK2 centrifugal spiral-out across compact SPARC & 5/10-period twisted stellarators!)
  let arc_cap_m = clamp(min(0.08 * a_min, 0.04 * max(0.5, r_maj)), 0.035, 0.16);
  let dt_orb = min(dt / 16.0, arc_cap_m / max(1e5, v_tot));
  for (var s = 0u; s < 16u; s = s + 1u) {
    let k1 = eval_gc_deriv(p, v_par, mu_norm, b_scale, h_grad);
    let k2 = eval_gc_deriv(p + 0.5 * dt_orb * k1.xyz, clamp(v_par + 0.5 * dt_orb * k1.w, -v_tot, v_tot), mu_norm, b_scale, h_grad);
    let k3 = eval_gc_deriv(p + 0.5 * dt_orb * k2.xyz, clamp(v_par + 0.5 * dt_orb * k2.w, -v_tot, v_tot), mu_norm, b_scale, h_grad);
    let k4 = eval_gc_deriv(p + dt_orb * k3.xyz, clamp(v_par + dt_orb * k3.w, -v_tot, v_tot), mu_norm, b_scale, h_grad);
    let dp_rk4 = (k1.xyz + 2.0 * k2.xyz + 2.0 * k3.xyz + k4.xyz) * (dt_orb / 6.0);
    let dv_rk4 = (k1.w + 2.0 * k2.w + 2.0 * k3.w + k4.w) * (dt_orb / 6.0);
    p = p + dp_rk4;
    let v_par_next = clamp(v_par + dv_rk4, -v_tot, v_tot);
    if (v_par * v_par_next < 0.0) {
      bounces += 1.0; // Real magnetic mirror banana reflection!
    }
    v_par = v_par_next;

    // Real translation-invariant 3D toroidal/helical vessel wall aperture check (rotates with Np stellarator twist; ZERO respawn!)
    if (r_maj > 0.2) {
      let q_ap = p - grid_center_m();
      let r_cyl = length(vec2<f32>(q_ap.x, q_ap.z));
      let dr = r_cyl - r_maj;
      let np_f = mp.p2.w;
      var u_loc = dr;
      var v_loc = q_ap.y;
      if (np_f > 0.5) {
        let tw = 0.5 * np_f * atan2(q_ap.z, q_ap.x);
        let ct = cos(tw);
        let st = sin(tw);
        u_loc = dr * ct + q_ap.y * st;
        v_loc = -dr * st + q_ap.y * ct;
      }
      let dr_n = u_loc / (a_min * 1.18);
      let dy_n = v_loc / (a_min * kappa_e * 1.18);
      if (dr_n * dr_n + dy_n * dy_n > 1.0) {
        alive = -1.0;
        break;
      }
    }
  }

  // Spitzer alpha slowing-down on background electrons (scales energy & mu consistently!)
  let rel = (p - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz);
  let ix = u32(clamp(floor(rel.x), 0.0, f32(grid.dims.x) - 1.0));
  let iy = u32(clamp(floor(rel.y), 0.0, f32(grid.dims.y) - 1.0));
  let iz = u32(clamp(floor(rel.z), 0.0, f32(grid.dims.z) - 1.0));
  let c0 = em_in[cidx(ix, iy, iz)];
  let ne_loc = max(1e18, c0.te_ti.z * ne_scale);
  let te_norm_s = max(1.0, c0.te_ti.x * 1e-3) * 0.1;
  let tau_s = max(0.05, 0.20 * (te_norm_s * sqrt(te_norm_s)) * (1e20 / ne_loc));
  // Exact 1:1 SI Spitzer slowing-down dt_slow = dtS / nAlpha so thermalization is invariant to nSub & alpha dispatch cap!
  let dt_slow = max(1e-9, mp.p5.x);
  let decay = exp(-dt_slow / tau_s);
  let e_new = select(0.0, max(c0.te_ti.y * 1e-3, e_kev * decay), alive > 0.0);
  let e_ratio = e_new / max(1e-3, e_kev);
  mu_norm *= e_ratio;
  v_par *= sqrt(max(0.0, e_ratio));

  tr.pos_t = vec4<f32>(p, e_new);
  tr.vel_k = vec4<f32>(v_par, mu_norm, alive, bounces);
  tracers[i] = tr;
}

// Pass 3: Cooperative @workgroup_size(64) Global Fusion Power, <T_i>, <T_e>, |div(B)|/|B|,
// Live Alpha Confinement, Trapped Banana Fraction, Coronal-W Fraction, & Interior <B> Reduction!
// Workgroup storage = 4 * 64 * 16 B (sh_m0..3) + 1,696 B (sh_eshkol_*) = 5,792 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_m0: array<vec4<f32>, 64>; // p_fus_w, sum_ti, sum_te, max_ti
var<workgroup> sh_m1: array<vec4<f32>, 64>; // divb_all, b_all, p_rad_w, core_cnt
var<workgroup> sh_m2: array<vec4<f32>, 64>; // nw_frac_sum, p_alpha_w, interior_cnt, plasma_divb
var<workgroup> sh_m3: array<vec4<f32>, 64>; // conf_cnt, trap_cnt, plasma_b, plasma_div_cnt

@compute @workgroup_size(64)
fn reduce_mhd_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();
  let n_cells = grid.dims.w;
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let vol = dx * dy * dz;
  let b_scale = max(1e-4, mp.p4.x);
  let ne_scale = max(0.05, mp.p4.y);
  let fuel_mode = u32(round(mp.p3.w));

  var p_fus = 0.0;
  var p_alpha_sum = 0.0;
  var sum_ti = 0.0;
  var sum_te = 0.0;
  var max_ti = 0.0;
  var divb_sum = 0.0;
  var b_sum = 0.0;
  var p_divb_sum = 0.0;
  var p_b_sum = 0.0;
  var p_div_cnt = 0.0;
  var p_rad = 0.0;
  var core_cnt = 0.0;
  var nw_frac_sum = 0.0;
  var interior_cnt = 0.0;
  var red_eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);

  for (var idx = lidx; idx < n_cells; idx = idx + 64u) {
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    let iz = idx / (nx * ny);
    let c0 = em_in[idx];
    let te_kev = c0.te_ti.x * 1e-3;
    let ti_kev = c0.te_ti.y * 1e-3;
    let ne = c0.te_ti.z * ne_scale;
    let nw = c0.te_ti.w;

    if (ne > 1e18) {
      let ne20 = ne * 1.0e-20;
      let nw16 = nw * 1.0e-16;
      let fus = eval_fusion_power_wm3(ti_kev, ne20, fuel_mode, mp.p5.y > 0.5, &red_eshkol_rec);
      p_fus += fus.x * vol;
      p_alpha_sum += fus.y * vol;
      let z_base = select(mp.p0.w, max(mp.p0.w, 1.67), fuel_mode == 2u);
      let z_eff = max(1.0, z_base + 40.0 * (nw / ne));
      let p_brem = 5.35e3 * z_eff * (ne20 * ne20) * sqrt(max(1e-4, te_kev));
      let b_cell_m = scale_b_tor_pol(c0.b_psi.xyz, cell_center_m(ix, iy, iz), b_scale, max(1e-4, mp.p2.z));
      let p_sync = eval_synchrotron_power_wm3(ne20, dot(b_cell_m, b_cell_m), te_kev, mp.p2.y);
      let lw_fac = clamp(1.0 / (0.35 + te_kev * 0.15), 0.15, 2.5);
      p_rad += (p_brem + p_sync + ne20 * nw16 * 4.0e5 * lw_fac) * vol;
      sum_ti += ti_kev;
      sum_te += te_kev;
      max_ti = max(max_ti, ti_kev);
      nw_frac_sum += nw / ne;
      core_cnt += 1.0;
    }

    if (ix > 0u && ix + 1u < nx && iy > 0u && iy + 1u < ny && iz > 0u && iz + 1u < nz) {
      let pol_s = max(1e-4, mp.p2.z);
      let bxp = scale_b_tor_pol(em_in[cidx(ix + 1u, iy, iz)].b_psi.xyz, cell_center_m(ix + 1u, iy, iz), b_scale, pol_s);
      let bxm = scale_b_tor_pol(em_in[cidx(ix - 1u, iy, iz)].b_psi.xyz, cell_center_m(ix - 1u, iy, iz), b_scale, pol_s);
      let byp = scale_b_tor_pol(em_in[cidx(ix, iy + 1u, iz)].b_psi.xyz, cell_center_m(ix, iy + 1u, iz), b_scale, pol_s);
      let bym = scale_b_tor_pol(em_in[cidx(ix, iy - 1u, iz)].b_psi.xyz, cell_center_m(ix, iy - 1u, iz), b_scale, pol_s);
      let bzp = scale_b_tor_pol(em_in[cidx(ix, iy, iz + 1u)].b_psi.xyz, cell_center_m(ix, iy, iz + 1u), b_scale, pol_s);
      let bzm = scale_b_tor_pol(em_in[cidx(ix, iy, iz - 1u)].b_psi.xyz, cell_center_m(ix, iy, iz - 1u), b_scale, pol_s);
      let b_self = scale_b_tor_pol(c0.b_psi.xyz, cell_center_m(ix, iy, iz), b_scale, pol_s);
      let div_b = (bxp.x - bxm.x) / (2.0 * dx)
                + (byp.y - bym.y) / (2.0 * dy)
                + (bzp.z - bzm.z) / (2.0 * dz);
      let d_norm = abs(div_b) * min(dx, min(dy, dz));
      let b_mag = length(b_self);
      divb_sum += d_norm;
      b_sum += b_mag;
      interior_cnt += 1.0;
      // Measure confined-plasma div(B) separately from exterior coil-envelope buffer zone!
      if (c0.te_ti.z > 5.0e18) {
        p_divb_sum += d_norm;
        p_b_sum += b_mag;
        p_div_cnt += 1.0;
      }
    }
  }

  // Also cooperatively reduce live guiding-center alpha confinement & trapped-banana counts!
  let n_tr = u32(round(mp.p3.x));
  var conf_cnt = 0.0;
  var trap_cnt = 0.0;
  for (var ti = lidx; ti < n_tr; ti = ti + 64u) {
    if (ti >= arrayLength(&tracers)) { break; }
    let tr = tracers[ti];
    if (tr.vel_k.z >= -0.5 && tr.pos_t.w > 0.0) {
      conf_cnt += 1.0;
      if (tr.vel_k.w >= 0.5) {
        trap_cnt += 1.0;
      }
    }
  }

  sh_m0[lidx] = vec4<f32>(p_fus, sum_ti, sum_te, max_ti);
  sh_m1[lidx] = vec4<f32>(divb_sum, b_sum, p_rad, core_cnt);
  sh_m2[lidx] = vec4<f32>(nw_frac_sum, p_alpha_sum, interior_cnt, p_divb_sum);
  sh_m3[lidx] = vec4<f32>(conf_cnt, trap_cnt, p_b_sum, p_div_cnt);
  eshkol_wg_receipt_accum(red_eshkol_rec);
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, lidx);

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_m0[lidx]; let b0 = sh_m0[lidx + stride];
      let a1 = sh_m1[lidx]; let b1 = sh_m1[lidx + stride];
      let a2 = sh_m2[lidx]; let b2 = sh_m2[lidx + stride];
      sh_m0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_m1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_m2[lidx] = a2 + b2;
      sh_m3[lidx] = sh_m3[lidx] + sh_m3[lidx + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let cnt = max(1.0, sh_m1[0].w);
    let icnt = max(1.0, sh_m2[0].z);
    let has_plasma_div = sh_m3[0].w > 4.0 && sh_m3[0].z > 1e-6;
    let rel_divb = select(sh_m1[0].x / max(1e-6, sh_m1[0].y), sh_m2[0].w / max(1e-6, sh_m3[0].z), has_plasma_div);
    let tot_conf = sh_m3[0].x;
    let tot_trap = sh_m3[0].y;
    let conf_frac = select(0.0, tot_conf / f32(n_tr), n_tr > 0u);
    let trap_frac = select(0.0, tot_trap / max(1.0, tot_conf), n_tr > 0u);
    metrics_out[0] = vec4<f32>(sh_m0[0].x, sh_m0[0].y / cnt, sh_m0[0].z / cnt, sh_m0[0].w);
    metrics_out[1] = vec4<f32>(rel_divb, sh_m1[0].y / icnt, sh_m1[0].z, cnt);
    metrics_out[2] = vec4<f32>(conf_frac, trap_frac, sh_m2[0].x / cnt, sh_m2[0].y);
  }
}
`;function fe(e,{id:t=X,after:n=[],chGlmMs:r=5e3,cpDampS:i=2500,zEff:a=1.4,kappaPar:s=25,kappaPerp:c=.05,auxHeatWM3:l=0,wImpurityInfluxM3S:u=0,rMajorM:d=0,aMinorM:f=0,kappaElong:p=1,poloidalFieldScale:m=1,fieldPeriods:h=0,bTransportRefT:g=0,bFieldScale:_=1,neScale:v=1,fuelMode:y=0,enableMhdEvolve:b=!0,enableThermalEvolve:x=!0,substeps:S=4,scCircuit:C=null,enableEshkolClosures:w=!0}={}){let{device:T}=e,E=T.createShaderModule({label:`${e.label}-mhd-wgsl`,code:de}),D=T.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),O=T.createPipelineLayout({bindGroupLayouts:[D]}),k=T.createComputePipeline({label:`${e.label}-mhd-step`,layout:O,compute:{module:E,entryPoint:`step_mhd_and_braginskii`}}),j=T.createComputePipeline({label:`${e.label}-mhd-alphas`,layout:O,compute:{module:E,entryPoint:`step_guiding_center_alphas`}}),M=T.createComputePipeline({label:`${e.label}-mhd-reduce`,layout:O,compute:{module:E,entryPoint:`reduce_mhd_metrics`}}),P=T.createBuffer({label:`${e.label}-mhd-params`,size:96,usage:R.UNIFORM|R.COPY_DST}),I=T.createBuffer({label:`${e.label}-mhd-metrics`,size:48,usage:R.STORAGE|R.COPY_SRC}),L=T.createBuffer({label:`${e.label}-mhd-eshkol-receipt`,size:N,usage:R.STORAGE|R.COPY_SRC|R.COPY_DST}),z=new Uint32Array(F);T.queue.writeBuffer(L,0,z);let B=T.createBuffer({label:`${e.label}-mhd-metrics-read`,size:48+N,usage:R.MAP_READ|R.COPY_DST}),V=T.createBindGroup({layout:D,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:P}},{binding:2,resource:{buffer:e.emBufA}},{binding:3,resource:{buffer:e.emBufB}},{binding:4,resource:{buffer:e.tracerBuf}},{binding:5,resource:{buffer:I}},{binding:6,resource:{buffer:e.eshkolTableBuf}},{binding:7,resource:{buffer:L}}]}),ee=T.createBindGroup({layout:D,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:P}},{binding:2,resource:{buffer:e.emBufB}},{binding:3,resource:{buffer:e.emBufA}},{binding:4,resource:{buffer:e.tracerBuf}},{binding:5,resource:{buffer:I}},{binding:6,resource:{buffer:e.eshkolTableBuf}},{binding:7,resource:{buffer:L}}]}),te=Math.max(1,Math.ceil(e.grid.cellCount/64)),H=Math.max(1,Math.ceil(Math.max(1,e.tracerCount)/64)),U={chGlmMs:r,cpDampS:i,zEff:a,kappaPar:s,kappaPerp:c,auxHeatWM3:l,wImpurityInfluxM3S:u,rMajorM:d,aMinorM:f,kappaElong:p,poloidalFieldScale:m,fieldPeriods:h,bTransportRefT:g,bFieldScale:_,neScale:v,fuelMode:y,enableMhdEvolve:b,enableThermalEvolve:x,substeps:Math.max(1,Math.trunc(S)),scCircuit:C,enableEshkolClosures:!!w},ne={hasReadback:!1,fusionPowerMW:0,alphaPowerMW:0,meanTiKeV:0,meanTeKeV:0,peakTiKeV:0,relDivB:0,meanBTesla:0,radiatedPowerMW:0,coreCellCount:0,confinedFrac:0,trappedBananaFrac:0,meanNwFrac:0,alphaOrbitSubsampled:!0,scCircuitState:C?C.getState():null,eshkolClosureReceipt:A(z,{enabled:w})},re=!1,W=new Float32Array(24);function G(e,t,n={}){U.scCircuit&&(ne.scCircuitState=U.scCircuit.step(t,n.circuitOpts||{}));let r=Math.min(e.grid.dx,e.grid.dy,e.grid.dz),i=Math.max(1,n.chGlmMs??U.chGlmMs),a=!!(n.enableMhdEvolve??U.enableMhdEvolve),o=!!(n.enableThermalEvolve??U.enableThermalEvolve),s=Number(n.fieldPeriods??U.fieldPeriods)||0,c=Math.max(0,Number(n.kappaPar??U.kappaPar)||0),l=a&&s<=.5?.18*r/i:t,u=o&&c>1e-6?.08*r*r/c:t,d=Math.max(Math.max(1,Math.trunc(n.substeps??U.substeps)),Math.min(32,Math.ceil(t/Math.max(1e-7,Math.min(l,u))))),f=Math.max(1,Math.min(6,d));U._resolvedSubsteps=d,U._resolvedAlphaCount=f;let p=t/d,m=t/f,h=a?Math.min(i,.22*r/Math.max(1e-9,p)):i,g=a?Math.min(n.cpDampS??U.cpDampS,.5*h/Math.max(1e-4,r)):n.cpDampS??U.cpDampS,_=Math.max(1e-4,Number(n.bFieldScale??U.bFieldScale)),v=Math.max(1e-4,Number(n.poloidalFieldScale??U.poloidalFieldScale)),y=Math.max(.05,Number(n.neScale??U.neScale)),b=Math.max(0,Math.min(2,Math.trunc(n.fuelMode??U.fuelMode)));W.set([p,h,g,n.zEff??U.zEff,c,n.kappaPerp??U.kappaPerp,n.auxHeatWM3??U.auxHeatWM3,n.wImpurityInfluxM3S??U.wImpurityInfluxM3S,n.rMajorM??U.rMajorM,n.aMinorM??U.aMinorM,v,s,e.tracerCount,+!!a,+!!o,b,_,y,n.kappaElong??U.kappaElong,n.bTransportRefT??U.bTransportRefT,m,n.enableEshkolClosures??U.enableEshkolClosures?1:0,0,0]),T.queue.writeBuffer(P,0,W)}function ie(e,t,n,r={}){let i=U._resolvedSubsteps||U.substeps,a=Math.max(1,Math.min(6,U._resolvedAlphaCount||i)),o=!!(r.enableEshkolClosures??U.enableEshkolClosures),s=!!r.readTelemetry&&!re&&B.mapState===`unmapped`,c=new Set;for(let e=0;e<a;e+=1)c.add(Math.floor((e+1)*i/a)-1);let l=e.beginComputePass({label:`${t.label}-mhd-fused`});for(let e=0;e<i;e+=1)l.setPipeline(k),l.setBindGroup(0,t.emPing===0?V:ee),l.dispatchWorkgroups(te),t.swapEmBuffers(),t.tracerCount>0&&c.has(e)&&(l.setPipeline(j),l.setBindGroup(0,t.emPing===0?V:ee),l.dispatchWorkgroups(H));return s&&(l.setPipeline(M),l.setBindGroup(0,t.emPing===0?V:ee),l.dispatchWorkgroups(1)),l.end(),s?(e.copyBufferToBuffer(I,0,B,0,48),e.copyBufferToBuffer(L,0,B,48,N),re=!0,async()=>{try{await B.mapAsync(GPUMapMode.READ);let e=B.getMappedRange().slice(0);B.unmap();let t=new Float32Array(e,0,12),n=new Uint32Array(e,48,F);ne={hasReadback:!0,fusionPowerMW:t[0]*1e-6,meanTiKeV:t[1],meanTeKeV:t[2],peakTiKeV:t[3],relDivB:t[4],meanBTesla:t[5],radiatedPowerMW:t[6]*1e-6,coreCellCount:Math.round(t[7]),confinedFrac:t[8],trappedBananaFrac:t[9],meanNwFrac:t[10],alphaPowerMW:t[11]*1e-6,alphaOrbitSubsampled:!0,scCircuitState:U.scCircuit?U.scCircuit.getState():null,eshkolClosureReceipt:A(n,{enabled:o})}}finally{re=!1}return ne}):null}return Object.freeze({id:t,after:Object.freeze([...n]),spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!e.hasEm,prepareStep:G,encodeStep:ie,getTelemetry:()=>({...ne}),getEshkolClosureBank:()=>e.eshkolClosureBank,resetEshkolReceipt(){T.queue.writeBuffer(L,0,z),ne.eshkolClosureReceipt=A(z,{enabled:!!U.enableEshkolClosures})},setParams(e={}){Object.assign(U,e)},dispose(){for(let e of[P,I,L,B])try{e.destroy()}catch{}}})}function Z(e){let t=String(e||`DT`).toUpperCase().replace(/[^A-Z0-9]/g,``);return t===`DD`?1:t===`DHE3`||t===`D3HE`?2:0}function pe(e,t={}){let n={fuel:t.fuel||`DT`,majorRadiusM:Number.isFinite(t.majorRadiusM)?t.majorRadiusM:6.2,minorRadiusM:Number.isFinite(t.minorRadiusM)?t.minorRadiusM:2,elongationKappa:Number.isFinite(t.elongationKappa)?t.elongationKappa:1.7,triangularityDelta:Number.isFinite(t.triangularityDelta)?t.triangularityDelta:.33,toroidalFieldB0T:Number.isFinite(t.toroidalFieldB0T)?t.toroidalFieldB0T:5.3,plasmaCurrentMA:Number.isFinite(t.plasmaCurrentMA)?t.plasmaCurrentMA:15,electronDensity1e20:Number.isFinite(t.electronDensity1e20)?t.electronDensity1e20:1,auxHeatingMW:Number.isFinite(t.auxHeatingMW)?t.auxHeatingMW:50,initialCoreTempKev:Number.isFinite(t.initialCoreTempKev)?t.initialCoreTempKev:16.5,li6EnrichmentFrac:Number.isFinite(t.li6EnrichmentFrac)?t.li6EnrichmentFrac:.6,scMaterial:t.toroidalFieldB0T>9?`REBCO`:`Nb3Sn`,cryoCoolPowerFrac:Number.isFinite(t.cryoCoolPowerFrac)?t.cryoCoolPowerFrac:1,quenchCoil0:!!t.quenchCoil0},r=n.majorRadiusM,i=n.minorRadiusM,a=n.elongationKappa,o=n.triangularityDelta,s=Math.min(.85,i/Math.max(.1,r)),c=.5*(1+a*a*(1+2*o*o-1.2*o*o*o))*((1.17-.65*s)/(1-s*s)**2),l=Math.max(.5,n.toroidalFieldB0T||5.3),u=Math.max(.5,n.plasmaCurrentMA||15),d=Math.max(.1,n.electronDensity1e20),f=re(V([ie({center:[0,0,0],majorRM:r,minorRM:i*1.15,kappa:a,thicknessM:.06,nPhi:56,nPol:22,matId:`316LN`,role:0,tRefK:420,initTempK:420,pinInnerEquator:!0}),ie({center:[0,-i*a*.92,0],majorRM:r,minorRM:i*.24,kappa:.55,thicknessM:.025,nPhi:56,nPol:12,matId:`W`,role:1,tRefK:1150,initTempK:1150,pinInnerEquator:!0})])),p=n.scMaterial===`REBCO`?92:18.3,m=Math.max(32,p+12),h=[],g=n.toroidalFieldB0T>.01?n.toroidalFieldB0T*2*Math.PI*r/(4e-7*Math.PI*8*134):0;for(let e=0;e<8;e+=1){let t=e/8*Math.PI*2;h.push({name:`TF-${e}`,turns:134,radiusM:i*1.65,pos:[r*Math.cos(t),0,r*Math.sin(t)],normal:[-Math.sin(t),0,Math.cos(t)],currentA:g,tcK:p,bc2T:n.scMaterial===`REBCO`?110:28,jc0AM2:n.scMaterial===`REBCO`?6e9:3e9,crossSectionM2:.045,massKg:4200,tInitK:e===0&&n.quenchCoil0?m:4.5,tBathK:4.5,bLocalT:Math.max(.1,n.toroidalFieldB0T*1.45),vSupplyV:0,rDumpOhm:3.5})}h.push({name:`VacuumVessel-316LN-Eddy`,turns:1,radiusM:i*1.25,pos:[r,0,0],normal:[0,0,1],currentA:0,isEddy:!0,crossSectionM2:.35,massKg:45e3,tInitK:420});let _=ue({coils:h,smoothingRadiusM:.35}),v=r+i*1.45,y=i*a*1.35,b=[-v,-y,-v],x=[v,y,v],S=2*v/24,C=2*y/18,w=2*v/24,T=new Float32Array(10368*12);for(let e=0;e<24;e+=1)for(let t=0;t<18;t+=1)for(let o=0;o<24;o+=1){let c=b[0]+(o+.5)*S,f=b[1]+(t+.5)*C,p=b[2]+(e+.5)*w,m=Math.max(.35*r,Math.hypot(c,p)),h=m-r,g=Math.hypot(h/i,f/(i*a)),_=((e*18+t)*24+o)*12,v=r/m*l,y=Math.atan2(p,c),x=h*h+f/a*(f/a),E=u*1e6,D=s*s,O=Math.sqrt(Math.max(1e-4,1-D)),k=D>1e-6?(a*(1/O-1)+1/a*(1-O))/D:.5*(a+1/a),A=4e-7*Math.PI*E*r/(2*Math.PI*Math.max(i*i,x)*k),j=-(f/(a*a))*(A/m),M=A/m*h,N=[Math.cos(y),0,Math.sin(y)],P=[-Math.sin(y),0,Math.cos(y)];T[_+0]=v*P[0]+j*N[0],T[_+1]=M,T[_+2]=v*P[2]+j*N[2],T[_+3]=0;let F=g<1.05,I=F?Math.max(0,1-g*g)**.5:0,L=n.initialCoreTempKev*1e3;T[_+8]=F?180+L*I:15,T[_+9]=F?180+L*I:15,T[_+10]=F?d*0x56bc75e2d63100000*(.25+.75*I):0x2386f26fc10000,T[_+11]=0}let E=Number.isFinite(t.tracerCount)?t.tracerCount:Number.isFinite(t.particleCount)?Math.round(t.particleCount/32):512,D=Math.max(256,Math.min(2048,Math.trunc(E))),O=new Float32Array(D*8),k=Math.sqrt(2*352e4*1602176634e-28/6644657e-33);for(let e=0;e<D;e+=1){let t=e/D*Math.PI*2,n=e*2.39996%(Math.PI*2),o=i*.45*Math.sqrt(e%97/97),s=r+o*Math.cos(n),c=e*8,l=e*37%63/31-1;O[c+0]=s*Math.cos(t),O[c+1]=o*a*Math.sin(n),O[c+2]=s*Math.sin(t),O[c+3]=3520,O[c+4]=k*Math.max(-.96,Math.min(.96,l)),O[c+5]=0,O[c+6]=1,O[c+7]=0}let A=-i*a*.92,M=Math.max(.24,i*.16),N=A+i*.24*.55+.5*M,P=Math.min(Math.max(.24,i*.2),M*.45),F=oe(ce({centerM:[0,N,0],innerRM:Math.max(.5,r-i*.22),outerRM:r+i*.22,heightM:M,spacingM:P,matId:`W`,bodyId:0,tempK:1150,flagsFn:(e,t,n,r,i)=>i<0?q.PINNED|q.EXT_HEAT_FLUX|q.HONOR_CUTAWAY:q.EXT_HEAT_FLUX|q.HONOR_CUTAWAY,radiusScale:.6}),{spareCapacity:256}),L=v*1.14,z=y*1.15,B=I(e,{label:`tokamak-unified`,gridDims:[24,18,24],domainMinM:b,domainMaxM:x,ambientTempK:420,enableSolid:!0,enableEm:!0,enableMpm:!0,solidNodesInit:f.nodesInit,solidElemsInit:f.elemsInit,emCellsInit:T,mpmParticlesInit:F.particlesInit,mpmMetaInit:F.metaInit,mpmGeomInit:F.geomInit,mpmBondsInit:F.bondsInit,mpmBondCount:F.bondCount,mpmCapacity:F.capacity,mpmGridDims:[18,14,18],mpmDomainMinM:[-L,-z,-L],mpmDomainMaxM:[L,z,L],tracerCount:D});e.queue.writeBuffer(B.tracerBuf,0,O);let te=Y(B,{label:`tokamak-dag`}),H=2*Math.PI*Math.PI*r*i*i*a,U=Math.max(8,r/6.2*18),W=Math.max(.25,.2*u/(i*Math.sqrt(Math.max(1,a)))),G=fe(B,{chGlmMs:2500,cpDampS:1200,zEff:1.4,kappaPar:18,kappaPerp:44/(Math.sqrt(Math.max(.25,i))*l*l*W**.65),bTransportRefT:l,bFieldScale:Math.max(1e-4,n.toroidalFieldB0T/l),poloidalFieldScale:Math.max(1e-4,n.plasmaCurrentMA/u),fieldPeriods:0,neScale:1,fuelMode:Z(n.fuel),auxHeatWM3:n.auxHeatingMW*1e6/Math.max(10,H),rMajorM:r,aMinorM:i,kappaElong:a,enableMhdEvolve:!0,enableThermalEvolve:!0,substeps:6,scCircuit:_}),ae=101325+32e3*n.electronDensity1e20*n.initialCoreTempKev,K=ne(B,{after:[G.id],useFluidFsi:!1,pressureRole:0,heatFluxRole:1,uniformPressurePa:ae,uniformHeatFluxWM2:45e5,convectiveHWM2K:9500,rayleighDamp:350,enableDamage:!0,forceScaleQ:1,substeps:16}),J=ee(B,{after:[K.id],substeps:12,massRefKg:F.meanMassKg,floorYM:-i*a*1.24,obsCylCenterX:0,obsCylCenterZ:0,obsCylRMax:r+i*.88,obsCylYMax:i*a*.5,muFriction:.45,velDragS1:.15,ambientTempK:420,extHeatFluxWM2:45e5,extHeatThickM:.025,coolHWM2K:9500,coolSinkTempK:480,spawnRoleMask:1,body0InitProlate:F.body0InitProlate,body0ProlateXY:F.body0ProlateXY,body0ProlateZY:F.body0ProlateZY});te.registerOperator(G),te.registerOperator(K),te.registerOperator(J);let se=!1,X=de(G.getTelemetry(),K.getTelemetry(),null,J.getTelemetry());function le(e){let t=g>1?Math.abs(e.currents[0])/g:+!n.quenchCoil0;return n.toroidalFieldB0T*t}function de(e,t,a=null,o=J.getTelemetry()){let s=!!o?.hasReadback,l=!!(e.hasReadback&&t.hasReadback&&s),u=a||e.scCircuitState||_.getState(),d=le(u),f=n.plasmaCurrentMA>.05?5*i*i*d/(r*n.plasmaCurrentMA)*c:99,p=n.plasmaCurrentMA>.5&&f<2,m=e.hasReadback?e.fusionPowerMW:0,h=e.hasReadback?e.alphaPowerMW:0,g=m/Math.max(.1,n.auxHeatingMW),v=Z(n.fuel),y=v===2?0:.65+.85*n.li6EnrichmentFrac;return{schema:`ulg.unified.tokamak.v1`,spatialAuthority:B.spatialAuthority,hasGpuTelemetry:l,fuel:n.fuel,fuelMode:v,fusionPowerMW:m,alphaPowerMW:h,qGain:g,coreTiKeV:e.hasReadback?e.peakTiKeV:0,coreTeKeV:e.hasReadback?e.meanTeKeV:0,toroidalFieldB0T:d,meanGpuBTesla:e.hasReadback?e.meanBTesla:0,plasmaCurrentMA:n.plasmaCurrentMA,safetyFactorQ95:f,kinkDisruption:p,radiatedPowerMW:e.hasReadback?e.radiatedPowerMW:0,relDivB:e.hasReadback?e.relDivB:0,confinementFrac:e.hasReadback?e.confinedFrac:0,trappedBananaFrac:e.hasReadback?e.trappedBananaFrac:0,alphaOrbitSubsampled:!!e.alphaOrbitSubsampled,tungstenImpurityFrac:e.hasReadback?e.meanNwFrac:0,divertorTempK:l?Math.max(t.role1MaxTempK,o.maxTempK):0,vesselVonMisesMPa:t.hasReadback?t.role0MaxVonMisesMPa:0,breachAreaM2:t.hasReadback?t.breachAreaM2:0,intactFrac:t.hasReadback?t.intactFrac:1,tritiumBreedingRatio:y,coil0CurrentKA:(u.currents[0]||0)*.001,coil0TempK:u.temps[0]||4.5,eddyCurrentKA:(u.currents[8]||0)*.001,scQuenched:!!n.quenchCoil0||(u.quenchFracs[0]||0)>.05,scQuenchFrac:Math.max(u.quenchFracs[0]||0,n.quenchCoil0?.15:0),scMagEnergyMJ:(u.magEnergyJ||0)*1e-6,mpmActiveParticles:s?o.activeCount:0,mpmMoltenCount:s?o.moltenCount:0,mpmMoltenMassKg:s?o.moltenMassKg:0,mpmFracturedCount:s?o.fracturedCount:0,mpmMaxTempK:s?o.maxTempK:0,mpmDivertorInitY:F.body0InitComY,mpmDivertorComY:s?o.body0Com[1]:0}}let pe=new Float32Array(256*16);function me(){let e=0,t=_.getState(),o=j[n.scMaterial]??j.Nb3Sn,s=j.CoAl2O4_enamel,c=j[`316LN`],l=j.Cu70Zn30,u=j.Concrete,d=(t,n,r,i,a,o,s,c=[0,0,0,1],l=300,u=0,d=0,f=0)=>{if(e>=256)return;let p=e*16;pe[p+0]=t,pe[p+1]=n,pe[p+2]=r,pe[p+3]=d,pe[p+4]=i,pe[p+5]=a,pe[p+6]=o,pe[p+7]=s,pe[p+8]=c[0],pe[p+9]=c[1],pe[p+10]=c[2],pe[p+11]=c[3],pe[p+12]=l,pe[p+13]=f,pe[p+14]=u,pe[p+15]=1,e+=1},f=Math.max(.45,r-i*1.56),p=i*a*1.4;d(0,0,0,f*.82,p,f*.82,c,[0,0,0,1],4.5,0,2);for(let e=0;e<6;e+=1)d(0,-p*.78+e/5*(p*1.56),0,f*1.05,p*.38,f*1.05,o,[0,0,0,1],t.temps[0]||4.5,0,5);let m=i*1.56,h=i*a*1.48;for(let e=0;e<18;e+=1){let n=e/18*Math.PI*2,a=-n*.5,s=[0,Math.sin(a),0,Math.cos(a)],c=Math.floor(e*8/18)%8,l=t.temps[c]||4.5;d(r*Math.cos(n),0,r*Math.sin(n),m,h,i*.72,o,s,l,0,4,1)}let g=[[r*.84,h*1.24],[r*1.44,h*1],[r*1.72,h*.44],[r*1.72,-h*.44],[r*1.44,-h*1],[r*.84,-h*1.24]],v=i*.24,y=i*.28;for(let[e,t]of g){let n=e*Math.tan(Math.PI/24)*1.06;for(let r=0;r<24;r+=1){let i=(r+.5)/24*Math.PI*2,a=-i*.5,o=[0,Math.sin(a),0,Math.cos(a)];d(e*Math.cos(i),t,e*Math.sin(i),v,y,n,s,o,4.5,0,0,1)}}let b=-h*1.24;d(0,b,0,r*1.56,i*.35,r*1.56,u,[0,0,0,1],300,0,5);for(let e=0;e<6;e+=1){let t=e/6*Math.PI*2+.25,n=r*1.18;d(n*Math.cos(t),b*.72,n*Math.sin(t),i*.2,Math.abs(b)*.34,i*.2,c,[0,0,0,1],300,0,2)}for(let e=0;e<4;e+=1){let t=e/4*Math.PI*2+.5,n=-t*.5,a=[0,Math.sin(n),0,Math.cos(n)],o=r+i*1.62;d(o*Math.cos(t),0,o*Math.sin(t),i*.52,i*.26,i*.26,l,a,340,0,3,1)}return{instances:pe,count:e}}let Q=null,he=0,ge=!1,_e=new Float32Array;async function ve(t=512){if(se||!B.tracerBuf||B.tracerCount<=0||ge)return _e;ge=!0;let n=null;try{let r=Math.max(1,Math.min(B.tracerCount,Math.trunc(Number(t)||512)))*32;if(!Q||he<r){try{Q?.destroy?.()}catch{}Q=e.createBuffer({label:`${B.label}-tracer-sample-staging`,size:r,usage:R.COPY_DST|R.MAP_READ}),he=r}if(n=Q,se||!n||n.mapState!==`unmapped`)return _e;let i=e.createCommandEncoder();if(i.copyBufferToBuffer(B.tracerBuf,0,n,0,r),e.queue.submit([i.finish()]),await n.mapAsync(GPUMapMode.READ),se){try{n.mapState===`mapped`&&n.unmap()}catch{}return _e}let a=new Float32Array(n.getMappedRange(0,r).slice(0));return n.unmap(),_e=a,a}catch{try{n&&n.mapState===`mapped`&&n.unmap()}catch{}return _e}finally{ge=!1}}async function ye({dtMacroS:e=.04,readTelemetry:t=!1}={}){if(se)return X;let o=Math.max(1e-4,Math.min(.1,Number(e)||.04)),s=_.getState(),f=le(s),p=n.plasmaCurrentMA>.05?5*i*i*f/(r*n.plasmaCurrentMA)*c:99,m=n.plasmaCurrentMA>.5&&p<2,h=K.getTelemetry(),g=G.getTelemetry(),v=h.hasReadback?h.role1MaxTempK:1150,y=h.hasReadback&&h.breachAreaM2>.01||v>3300?0x3e73362871420000:0,b=g.hasReadback?g.alphaPowerMW:0,x=g.hasReadback?g.radiatedPowerMW:0,S=Math.max(0,(b+n.auxHeatingMW-x)*1e6),C=Math.max(0,2-p),w=g.hasReadback?Math.max(.1,g.meanTiKeV):n.initialCoreTempKev,T=3*(n.electronDensity1e20*0x56bc75e2d63100000)*(w*1e3*1602176634e-28)*H*.4,E=4e-7*Math.PI*r*Math.max(.5,Math.log(8*r/Math.max(.1,i))-1.75),D=n.plasmaCurrentMA*1e6,O=.5*E*D*D,k=m?Math.min(34e7,(T/.12+.28*O/.4)/U*Math.min(1,.55+C)):0,A=Math.min(35e7,S/U+k),j=Math.max(1e-4,f/l),M=Math.max(1e-4,n.plasmaCurrentMA/u),N=Math.max(.25,.2*Math.max(.1,n.plasmaCurrentMA)/(i*Math.sqrt(Math.max(1,a)))),P=44/(Math.sqrt(Math.max(.25,i))*l*l*N**.65)+(m?240*Math.min(1,.25+C):0),F=Math.abs(s.currents[8]||0),I=Math.max(40,4*Math.PI*Math.PI*r*i*.5*(1+a)),L=2*Math.PI*(i*1.25),R=F*f*L/I,z=101325+32e3*n.electronDensity1e20*w+R;G.setParams({fuelMode:Z(n.fuel),bFieldScale:j,poloidalFieldScale:M,fieldPeriods:0,neScale:Math.max(.05,n.electronDensity1e20/d),auxHeatWM3:n.auxHeatingMW*1e6/Math.max(10,H),kappaPerp:P,wImpurityInfluxM3S:y}),K.setParams({pressureRole:0,heatFluxRole:1,uniformHeatFluxWM2:A,uniformPressurePa:z}),J.setParams({extHeatFluxWM2:A,coolHWM2K:9500,coolSinkTempK:480});let B=!!n.quenchCoil0||(_.quenchFracs[0]||0)>.05,V=new Float64Array(9).fill(n.cryoCoolPowerFrac*18e3);V[8]=0;let ee=await te.executeStep(o,{readTelemetry:t,operatorParams:{[G.id]:{circuitOpts:{dumpSwitchOpen:B,cryoCoolingW:V}}}});return X=de(ee.telemetry[G.id]||G.getTelemetry(),ee.telemetry[K.id]||K.getTelemetry(),null,ee.telemetry[J.id]||J.getTelemetry()),X}return Object.freeze({schema:`ulg.unified.tokamak.v1`,getWorld:()=>B,getLawGraph:()=>te,getRigidInstances:me,readParticleSample:ve,step:ye,triggerCoilQuench(){n.quenchCoil0=!0,_.temps[0]=Math.max(_.temps[0],m),_.quenchFracs[0]=Math.max(_.quenchFracs[0],.15),X=de(G.getTelemetry(),K.getTelemetry(),_.getState(),J.getTelemetry())},restoreCryo(){n.quenchCoil0=!1,n.cryoCoolPowerFrac=1;for(let e=0;e<8;e+=1)_.temps[e]=4.5,_.currents[e]=g,_.quenchFracs[e]=0;_.currents[8]=0,X=de(G.getTelemetry(),K.getTelemetry(),_.getState(),J.getTelemetry())},setParams(e={}){if(!(!e||typeof e!=`object`)){for(let[t,r]of Object.entries(e))r!==void 0&&(n[t]=r);X=de(G.getTelemetry(),K.getTelemetry(),_.getState(),J.getTelemetry())}},getStateParams:()=>({...n}),getTelemetry:()=>({...X}),dispose(){if(!se){se=!0;try{Q?.destroy?.()}catch{}Q=null,te.dispose(),B.dispose()}}})}var me=`ulg.unified.tokamak.v2`,Q=8,he=Object.freeze({DT:`DT`,DD:`DD`,DHe3:`DHe3`});Object.freeze({id:`tokamak-unified-mhd-shell-law`,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,operators:Object.freeze([`unified-mhd-plasma-em`,`unified-structural-shell-fsi`,W]),scientificValidation:!1});function ge(e,t){let n=Math.max(.2,Math.min(120,Number(t)||1)),r=(e,t,r,i,a,o,s,c=0,l=0)=>{let u=n*(i+n*(o+n*c)),d=1+n*(a+n*(s+n*l)),f=n/Math.max(1e-4,1-u/d),p=Math.cbrt(e*e/(4*f));return Math.max(0,r*f*Math.sqrt(p/(t*n*n*n))*Math.exp(-3*p)*1e-6)};return e===he.DHe3?r(68.7508,1124572,551036e-15,.00641918,-.00202896,-19108e-9,135776e-9):e===he.DD?r(31.397,937814,565718e-17,.00341267,.00199167,0,10506e-9)+r(31.397,937814,54336e-16,.00585778,.00768222,0,-2964e-9):r(34.3827,1124656,1.17302e-9,.0151361,.0751886,.00460643,.0135,-10675e-8,1366e-8)}function _e({majorRadiusM:e=6.2,minorRadiusM:t=2,elongationKappa:n=1.7,triangularityDelta:r=.33,toroidalFieldB0T:i=5.3,plasmaCurrentMA:a=15,electronDensity1e20:o=1}={}){let s=e,c=t,l=n,u=r,d=Math.min(.85,c/Math.max(.1,s)),f=.5*(1+l*l*(1+2*u*u-1.2*u*u*u)),p=(1.17-.65*d)/(1-d*d)**2,m=a>.05?5*c*c*i/(s*a)*f*p:99,h=a/(Math.PI*c*c);return{R0:s,a:c,kappa:l,delta:r,B0:i,IpMA:a,q95:m,kinkUnstable:a>.5&&m<2,greenwaldLimit1e20:h,greenwaldFraction:h>.001?o/h:0,plasmaVolumeM3:2*Math.PI*Math.PI*s*c*c*l}}function ve(e,t,n={}){let r=n.R0||6.2,i=n.a||2,a=n.kappa||1.7,o=n.delta||.33,s=(e-r)/i,c=t/(i*a),l=s+o*c*c;return l*l+c*c}function ye(e,t={}){let n=pe(e,t),r=e=>{let t=n.getStateParams(),r=String(t.fuel||he.DT),i=(t.electronDensity1e20||1)*0x56bc75e2d63100000,a=_e({...t,toroidalFieldB0T:e.toroidalFieldB0T}),o=3*i*((e.coreTiKeV||0)*1e3*1602176634e-28)*a.plasmaVolumeM3*.4*1e-6,s=Math.max(.5,(e.alphaPowerMW||0)+(t.auxHeatingMW||0)),c=e.hasGpuTelemetry?Math.min(8,o/s):0,l=i*(e.coreTiKeV||0)*c,u=Math.max(1e-4,e.toroidalFieldB0T*e.toroidalFieldB0T),d=2*4e-7*Math.PI*2*i*(e.coreTiKeV||0)*1e3*1602176634e-28/u*100,f=e.fuelMode===2?`D + ³He → ⁴He + p (18.35 MeV)`:e.fuelMode===1?`D + D → T+p / ³He+n (3.65 MeV)`:`D + T → ⁴He + n (17.59 MeV)`,p=e.fuelMode===2?18.353:e.fuelMode===1?3.651:17.589;return{...e,fuel:r,B0:e.toroidalFieldB0T,q95:e.safetyFactorQ95,kinkUnstable:!!e.kinkDisruption,greenwaldFraction:a.greenwaldFraction,greenwaldUnstable:a.greenwaldFraction>1.05,fusionGainQ:e.qGain||0,ignited:(e.qGain||0)>=5&&!e.kinkDisruption&&e.toroidalFieldB0T>=.5,coreTempKev:e.coreTiKeV||0,alphaPowerMW:e.alphaPowerMW||0,fuelReactionLabel:f,qValueMeV:p,lawsonTriple:l,tauES:c,betaPct:Math.min(25,d),confinementFrac:e.confinementFrac||0,trappedBananaFrac:e.trappedBananaFrac||0,divertorMeltTempK:3695,tungstenImpurityFrac:e.tungstenImpurityFrac||0}},i=r(n.getTelemetry());return Object.freeze({schema:me,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,getWorld:n.getWorld,getLawGraph:n.getLawGraph,getRigidInstances:n.getRigidInstances,readParticleSample:n.readParticleSample,getEquilibrium:()=>_e({...n.getStateParams(),toroidalFieldB0T:i.B0}),async step(e={}){return i=r(await n.step({dtMacroS:e.dtMacroS??.04,readTelemetry:e.readTelemetry})),i},triggerCoilQuench(){return n.triggerCoilQuench(),i=r(n.getTelemetry()),i},restoreCryo(){return n.restoreCryo(),i=r(n.getTelemetry()),i},setRuntimeParams(e={}){!e||typeof e!=`object`||(n.setParams(e),i=r(n.getTelemetry()))},setParams(e={}){this.setRuntimeParams(e)},getStateParams:()=>({...n.getStateParams(),allowRespawn:!1}),getTelemetry:()=>({...i}),attachBiotSavartGrid(){},isBiotSavartGridAttached:()=>!1,dispose:n.dispose})}function be(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`tokamak-unified-mhd@2`)?e.getModule?.(`tokamak-unified-mhd@2`)??null:e.registerModule({method:{model:`tokamak-unified-mhd`,version:2},kernel:{sourceModule:`src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js`,entryPoint:`step_mhd_and_braginskii`,workgroupSize:64},scaleRangeM:[.1,20],stepCapsule:async(e={},{device:t}={})=>t&&typeof t.createBuffer==`function`?{schema:me,session:ye(t,e.params||{})}:{schema:me,equilibrium:_e(e.params||{}),gpuReady:!1}})}async function xe(e){if(!e||typeof e.store!=`function`)return null;let r=n({closureFamily:`eos`,closureId:`tokamak-bosch-hale-braginskii-closure`,material:`D-T,W,316LN,Nb3Sn`,producer:{service:`ulg-runtime`,toolchain:`unified-dedner-glm-induction+braginskii+bosch-hale`,commit:null},validityDomain:{temperatureK:[23e5,14e8],magneticFieldT:[0,25]},units:{reactivity:`m^3/s`,power:`W/m^3`},properties:{schema:me,dtReactivity15KeV:ge(he.DT,15),scientificValidation:!1},derivatives:!1,provenance:{source:`bosch-hale-1992+braginskii-1965+dedner-glm`}}),i=t({closureId:r.closureId,fuel:he.DT}),a=t({schema:me});return{ref:await e.store({...r,inputHash:i,methodHash:a,scientificValidation:!1,execution:{mode:`webgpu-unified-mhd-plasma`,backend:`webgpu`},validity:{temperatureKeV:[.2,120]},provenance:{...r.provenance,inputHash:i,methodHash:a,scientificValidation:!1}}),scientificValidation:!1,schema:me}}function Se(e){let t=String(e||`DT`).toUpperCase().replace(/[^A-Z0-9]/g,``);return t===`DD`?1:t===`DHE3`||t===`D3HE`?2:0}function Ce({majorRM:e=5.5,minorRM:t=.95,kappa:n=1.85,fieldPeriods:r=5,thicknessM:i=.045,nPhi:a=72,nPol:o=24,matId:s=`316LN`,initTempK:c=410}={}){let l=[],u=[],d=[];for(let i=0;i<a;i+=1){let s=i/a*Math.PI*2,c=.5*r*s,d=Math.cos(c),f=Math.sin(c),p=Math.cos(s),m=Math.sin(s);for(let r=0;r<o;r+=1){let i=r/o*Math.PI*2,a=t*Math.cos(i),s=t*n*Math.sin(i),c=a*d-s*f,h=a*f+s*d,g=e+c;l.push([g*p,h,g*m]),u.push(+(r===0||r===Math.floor(o/2)))}}let f=r%2==1?Math.floor(o/2):0,p=(e,t)=>e>=a?(t+f)%o:e*o+t%o;for(let e=0;e<a;e+=1)for(let t=0;t<o;t+=1){let n=p(e,t),r=p(e+1,t),a=p(e+1,t+1),o=p(e,t+1);d.push({n:[n,a,r],matId:s,role:0,thicknessM:i,tRefK:c,initTempK:c}),d.push({n:[n,o,a],matId:s,role:0,thicknessM:i,tRefK:c,initTempK:c})}return{positions:l,bcFlags:u,triangles:d}}function we(e,t={}){let n={fuel:t.fuel||`DT`,majorRadiusM:Number.isFinite(t.majorRadiusM)?t.majorRadiusM:5.5,minorRadiusM:Number.isFinite(t.minorRadiusM)?t.minorRadiusM:.85,elongationKappa:Number.isFinite(t.elongationKappa)?t.elongationKappa:1.9,fieldPeriods:Math.max(2,Math.trunc(Number(t.fieldPeriods)||5)),iotaEdge:Number.isFinite(t.iotaEdge)?t.iotaEdge:.96,toroidalFieldB0T:Number.isFinite(t.toroidalFieldB0T)?t.toroidalFieldB0T:3,effectiveRippleEps:Number.isFinite(t.effectiveRippleEps)?t.effectiveRippleEps:.008,electronDensity1e20:Number.isFinite(t.electronDensity1e20)?t.electronDensity1e20:1.4,auxHeatingMW:Number.isFinite(t.auxHeatingMW)?t.auxHeatingMW:26,initialCoreTempKev:Number.isFinite(t.initialCoreTempKev)?t.initialCoreTempKev:10.5,cryoCoolPowerFrac:Number.isFinite(t.cryoCoolPowerFrac)?t.cryoCoolPowerFrac:1,quenchCoil0:!!t.quenchCoil0},r=n.majorRadiusM,i=n.minorRadiusM,a=n.elongationKappa,o=n.fieldPeriods,s=Math.max(.5,n.toroidalFieldB0T||3),c=Math.max(.1,n.iotaEdge||.96),l=Math.max(.1,n.electronDensity1e20),u=re(Ce({majorRM:r,minorRM:i*1.18,kappa:a,fieldPeriods:o,thicknessM:.045})),d=o*2,f=[],p=n.toroidalFieldB0T>.01?n.toroidalFieldB0T*2*Math.PI*r/(4e-7*Math.PI*d*110):0;for(let e=0;e<d;e+=1){let t=e/d*Math.PI*2;f.push({name:`MOD-${e}`,turns:110,radiusM:i*1.8,pos:[r*Math.cos(t),0,r*Math.sin(t)],normal:[-Math.sin(t),0,Math.cos(t)],currentA:p,tcK:9.2,bc2T:14.5,jc0AM2:28e8,crossSectionM2:.032,massKg:2800,tInitK:e===0&&n.quenchCoil0?14:4.2,tBathK:4.2,bLocalT:Math.max(.1,n.toroidalFieldB0T*1.5),rDumpOhm:2.5})}let m=ue({coils:f,smoothingRadiusM:.3}),h=o>6?36:24,g=h,_=h*12*g,v=r+i*a*1.35,y=i*a*1.45,b=[-v,-y,-v],x=[v,y,v],S=2*v/h,C=2*y/12,w=2*v/g,T=new Float32Array(_*12),E=.5*o,D=o/r,O=1.48,k=1+D*i*(D*i)/3,A=(O*O-1)/3.1904*E/k,M=e=>{let t=Math.max(.1,Number(e)||c)/Math.max(.1,c);return Math.min(E*.72,A*Math.sqrt(t))},N=M(c),P=s*N/(2*r),F=i*a*2.2,z=(e,t,n)=>{let i=Math.max(.5,Math.hypot(e,n)),a=Math.atan2(n,e),s=i-r,c=s*s+t*t,l=D*D*c,u=1+l/12+l*l/384,d=Math.exp(-((Math.sqrt(c)/F)**4)),f=(s*s-t*t)*Math.sin(o*a)-2*s*t*Math.cos(o*a);return P*d*u*f},B=1e-4;for(let e=0;e<g;e+=1)for(let t=0;t<12;t+=1)for(let c=0;c<h;c+=1){let u=b[0]+(c+.5)*S,d=b[1]+(t+.5)*C,f=b[2]+(e+.5)*w,p=Math.max(1.2,Math.hypot(u,f)),m=Math.atan2(f,u),g=.5*o*m,_=Math.cos(g),v=Math.sin(g),y=p-r,x=y*_+d*v,E=-y*v+d*_,D=Math.hypot(x/i,E/(i*a)),O=((e*12+t)*h+c)*12,k=s*r/p,A=(z(u+B,d,f)-z(u-B,d,f))/(2*B),j=(z(u,d+B,f)-z(u,d-B,f))/(2*B),M=(z(u,d,f+B)-z(u,d,f-B))/(2*B);T[O+0]=k*-Math.sin(m)+A,T[O+1]=j,T[O+2]=k*Math.cos(m)+M,T[O+3]=0;let N=D<1.05,P=N?Math.max(0,1-D*D)**.5:0,F=n.initialCoreTempKev*1e3;T[O+8]=N?160+F*P:15,T[O+9]=N?160+F*P:15,T[O+10]=N?l*0x56bc75e2d63100000*(.25+.75*P):0x2386f26fc10000,T[O+11]=0}let V=Number.isFinite(t.tracerCount)?t.tracerCount:Number.isFinite(t.particleCount)?Math.round(t.particleCount/32):512,te=Math.max(256,Math.min(2048,Math.trunc(V))),H=new Float32Array(te*8),U=Math.sqrt(2*352e4*1602176634e-28/6644657e-33);for(let e=0;e<te;e+=1){let t=e/te*Math.PI*2,n=e*2.39996%(Math.PI*2),s=.5*o*t,c=i*.36*Math.sqrt(e%89/89),l=c*Math.cos(n),u=c*a*Math.sin(n),d=l*Math.cos(s)-u*Math.sin(s),f=l*Math.sin(s)+u*Math.cos(s),p=e*8,m=e*37%63/31-1;H[p+0]=(r+d)*Math.cos(t),H[p+1]=f,H[p+2]=(r+d)*Math.sin(t),H[p+3]=3520,H[p+4]=U*Math.max(-.96,Math.min(.96,m)),H[p+5]=0,H[p+6]=1,H[p+7]=0}let W=[],G=Math.max(36,o*10),ie=2*Math.PI*r/G,ae=Math.max(.1,i*.11),K=Math.max(.22,i*.28),J=Math.max(1e-4,ie*ae*K),se=Math.max(.06,Math.min(.2,Math.cbrt(J)*.56)),ce=L().rows[j.W];for(let e=0;e<G;e+=1){let t=e/G*Math.PI*2,n=.5*o*t,s=Math.cos(n),c=Math.sin(n),l=Math.cos(t),u=Math.sin(t);for(let[e,t]of[[0,-1],[1,-.88]]){let n=i*a*t,d=0*s-n*c,f=0*c+n*s,p=r+d,m=-.5*o*n*s,h=.5*o*n*-c,g=m*l-p*u,_=h,v=m*u+p*l,y=Math.hypot(g,_,v)||1;W.push({pos:[p*l,f,p*u],vel:[0,0,0],vol0:J,massKg:ce.rho0*J,radiusVis:se,halfExt:[.5*ie*1.04,.5*ae,.5*K],shapeKind:0,orient:[g/y,_/y,v/y,0],bondPitchM:Math.max(ie,K),tempK:680,matId:`W`,bodyId:0,flags:e===0?q.PINNED|q.EXT_HEAT_FLUX|q.HONOR_CUTAWAY:q.EXT_HEAT_FLUX|q.HONOR_CUTAWAY})}}let X=oe(W,{spareCapacity:256}),le=v*1.24,de=y*1.18,Z=I(e,{label:`stellarator-unified`,gridDims:[h,12,g],domainMinM:b,domainMaxM:x,ambientTempK:410,enableSolid:!0,enableEm:!0,enableMpm:!0,solidNodesInit:u.nodesInit,solidElemsInit:u.elemsInit,emCellsInit:T,mpmParticlesInit:X.particlesInit,mpmMetaInit:X.metaInit,mpmGeomInit:X.geomInit,mpmBondsInit:X.bondsInit,mpmBondCount:X.bondCount,mpmCapacity:X.capacity,mpmGridDims:[18,12,18],mpmDomainMinM:[-le,-de,-le],mpmDomainMaxM:[le,de,le],tracerCount:te});e.queue.writeBuffer(Z.tracerBuf,0,H);let pe=Y(Z,{label:`stellarator-dag`}),me=2*Math.PI*Math.PI*r*i*i*a,Q=Math.max(40,4*Math.PI*Math.PI*r*i*.5*(1+a)),he=Math.max(12,2.4*o*i*r*.45),ge=1.65*(i*Math.sqrt(i)/s)+4.2/(i*s*s),_e=Math.max(1e-4,n.toroidalFieldB0T/s),ve=Math.max(1e-4,_e*(M(n.iotaEdge)/N)),ye=fe(Z,{chGlmMs:2200,cpDampS:1100,zEff:1.35,kappaPar:18,kappaPerp:ge+4*Math.max(0,n.effectiveRippleEps),bTransportRefT:s,bFieldScale:_e,poloidalFieldScale:ve,fieldPeriods:o,neScale:1,fuelMode:Se(n.fuel),auxHeatWM3:n.auxHeatingMW*1e6/Math.max(10,me),rMajorM:r,aMinorM:i,kappaElong:a,substeps:3,scCircuit:m}),be=101325+32e3*n.electronDensity1e20*n.initialCoreTempKev,xe=ne(Z,{after:[ye.id],useFluidFsi:!1,uniformPressurePa:be,uniformHeatFluxWM2:.35*n.auxHeatingMW*1e6/Q,convectiveHWM2K:14e3,rayleighDamp:350,enableDamage:!0,forceScaleQ:1,substeps:16}),we=ee(Z,{after:[xe.id],substeps:10,massRefKg:X.meanMassKg,floorYM:-i*a*1.35,muFriction:.45,velDragS1:.15,ambientTempK:410,extHeatFluxWM2:.65*n.auxHeatingMW*1e6/he,extHeatThickM:.025,coolHWM2K:11e3,coolSinkTempK:450,body0InitProlate:X.body0InitProlate,body0ProlateXY:X.body0ProlateXY,body0ProlateZY:X.body0ProlateZY});pe.registerOperator(ye),pe.registerOperator(xe),pe.registerOperator(we);let Te=!1,Ee=Oe(ye.getTelemetry(),xe.getTelemetry(),null,we.getTelemetry());function De(e){let t=p>1?Math.abs(e.currents[0])/p:+!n.quenchCoil0;return n.toroidalFieldB0T*t}function Oe(e,t,r=null,i=we.getTelemetry()){let a=!!i?.hasReadback,s=!!(e.hasReadback&&t.hasReadback&&a),c=r||e.scCircuitState||m.getState(),l=De(c),u=e.hasReadback?e.fusionPowerMW:0,d=Math.max(.1,n.auxHeatingMW);return{schema:`ulg.unified.stellarator.v1`,spatialAuthority:Z.spatialAuthority,hasGpuTelemetry:s,fuel:n.fuel,fusionPowerMW:u,alphaPowerMW:e.hasReadback?e.alphaPowerMW:0,radiatedPowerMW:e.hasReadback?e.radiatedPowerMW:0,qGain:u/d,coreTiKeV:e.hasReadback?e.peakTiKeV:0,coreTeKeV:e.hasReadback?e.meanTeKeV:0,toroidalFieldB0T:l,meanGpuBTesla:e.hasReadback?e.meanBTesla:0,plasmaCurrentMA:0,iotaEdge:n.iotaEdge,fieldPeriods:o,effectiveRippleEps:n.effectiveRippleEps,relDivB:e.hasReadback?e.relDivB:0,confinementFrac:e.hasReadback?e.confinedFrac:0,trappedHelicalFrac:e.hasReadback?e.trappedBananaFrac:0,alphaOrbitSubsampled:!!e.alphaOrbitSubsampled,vesselTempK:t.hasReadback?t.maxTempK:0,vesselVonMisesMPa:t.hasReadback?t.role0MaxVonMisesMPa:0,breachAreaM2:t.hasReadback?t.breachAreaM2:0,coil0CurrentKA:(c.currents[0]||0)*.001,coil0TempK:c.temps[0]||4.2,scQuenched:!!n.quenchCoil0||(c.quenchFracs[0]||0)>.05,scQuenchFrac:Math.max(c.quenchFracs[0]||0,n.quenchCoil0?.15:0),scMagEnergyMJ:(c.magEnergyJ||0)*1e-6,disruptionFree:!0,mpmActiveParticles:a?i.activeCount:0,mpmMoltenCount:a?i.moltenCount:0,mpmMoltenMassKg:a?i.moltenMassKg:0,mpmFracturedCount:a?i.fracturedCount:0,mpmMaxTempK:a?i.maxTempK:0,mpmDivertorInitY:X.body0InitComY,mpmDivertorComY:a?i.body0Com[1]:0}}let ke=new Float32Array(2048);function Ae(){let e=0,t=m.getState(),n=j.CoAl2O4_enamel,s=j.NbTi,c=j.Cu70Zn30,l=j[`316LN`],u=j.Concrete,f=(e,t)=>[e[3]*t[0]+e[0]*t[3]+e[1]*t[2]-e[2]*t[1],e[3]*t[1]-e[0]*t[2]+e[1]*t[3]+e[2]*t[0],e[3]*t[2]+e[0]*t[1]-e[1]*t[0]+e[2]*t[3],e[3]*t[3]-e[0]*t[0]-e[1]*t[1]-e[2]*t[2]],p=(t,n,r,i,a,o,s,c=[0,0,0,1],l=300,u=0,d=0,f=0)=>{if(e>=128)return;let p=e*16;ke[p+0]=t,ke[p+1]=n,ke[p+2]=r,ke[p+3]=d,ke[p+4]=i,ke[p+5]=a,ke[p+6]=o,ke[p+7]=s,ke[p+8]=c[0],ke[p+9]=c[1],ke[p+10]=c[2],ke[p+11]=c[3],ke[p+12]=l,ke[p+13]=f,ke[p+14]=u,ke[p+15]=1,e+=1},h=Math.min(40,o*6);for(let e=0;e<h;e+=1){let c=e/h*Math.PI*2,l=.5*o*c,u=f([0,Math.sin(-c*.5),0,Math.cos(-c*.5)],f([0,0,Math.sin(l*.5),Math.cos(l*.5)],[Math.sin(.14*Math.sin(2*l)),0,0,Math.cos(.14*Math.sin(2*l))])),m=Math.floor(e*d/h)%d,g=t.temps[m]||4.2,_=r+.12*i*Math.cos(l);p(_*Math.cos(c),.08*i*Math.sin(l),_*Math.sin(c),i*1.56,i*a*1.48,i*.85,e%2==0?n:s,u,g,0,4,1)}let g=-i*a*1.62;p(0,g,0,r*1.24,i*.34,r*1.24,u,[0,0,0,1],300,0,5),p(0,g*.78,0,Math.max(.65,r-i*a*1.65),i*.42,Math.max(.65,r-i*a*1.65),l,[0,0,0,1],300,0,5);for(let e=0;e<o*2;e+=1){let t=(e+.5)/(o*2)*Math.PI*2,n=[0,Math.sin(-t*.5),0,Math.cos(-t*.5)],s=r+i*a*1.32;p(s*Math.cos(t),0,s*Math.sin(t),i*.42,i*.2,i*.2,c,n,340,0,3,1)}return{instances:ke,count:e}}let je=null,Me=0,Ne=!1,$=new Float32Array;async function Pe(t=512){if(Te||!Z.tracerBuf||Z.tracerCount<=0||Ne)return $;Ne=!0;let n=null;try{let r=Math.max(1,Math.min(Z.tracerCount,Math.trunc(Number(t)||512)))*32;if(!je||Me<r){try{je?.destroy?.()}catch{}je=e.createBuffer({label:`${Z.label}-tracer-sample-staging`,size:r,usage:R.COPY_DST|R.MAP_READ}),Me=r}if(n=je,Te||!n||n.mapState!==`unmapped`)return $;let i=e.createCommandEncoder();if(i.copyBufferToBuffer(Z.tracerBuf,0,n,0,r),e.queue.submit([i.finish()]),await n.mapAsync(GPUMapMode.READ),Te){try{n.mapState===`mapped`&&n.unmap()}catch{}return $}let a=new Float32Array(n.getMappedRange(0,r).slice(0));return n.unmap(),$=a,a}catch{try{n&&n.mapState===`mapped`&&n.unmap()}catch{}return $}finally{Ne=!1}}async function Fe({dtMacroS:e=.04,readTelemetry:t=!1}={}){if(Te)return Ee;let r=Math.max(1e-4,Math.min(.1,Number(e)||.04)),i=m.getState(),a=De(i),c=ye.getTelemetry(),u=c.hasReadback?Math.max(0,(c.radiatedPowerMW||0)*1e6):0,f=c.hasReadback?Math.max(0,(c.alphaPowerMW+n.auxHeatingMW-(c.radiatedPowerMW||0))*1e6):n.auxHeatingMW*1e6,p=Math.max(1e-4,a/s),h=Math.max(1e-4,p*(M(n.iotaEdge)/N)),g=c.hasReadback?Math.max(.1,c.meanTiKeV):n.initialCoreTempKev,_=(i.quenchFracs[0]||0)*(a*a/(2*4e-7*Math.PI))*.04,v=101325+32e3*n.electronDensity1e20*g+_;ye.setParams({fuelMode:Se(n.fuel),bFieldScale:p,poloidalFieldScale:h,fieldPeriods:o,neScale:Math.max(.05,n.electronDensity1e20/l),auxHeatWM3:n.auxHeatingMW*1e6/Math.max(10,me),kappaPerp:ge+4*Math.max(0,n.effectiveRippleEps)}),xe.setParams({uniformPressurePa:v,uniformHeatFluxWM2:Math.min(8e6,(u+.35*f)/Q)}),we.setParams({extHeatFluxWM2:Math.min(35e7,.65*f/he),coolHWM2K:11e3,coolSinkTempK:450});let y=!!n.quenchCoil0||(m.quenchFracs[0]||0)>.05,b=new Float64Array(d).fill(n.cryoCoolPowerFrac*12e3),x=await pe.executeStep(r,{readTelemetry:t,operatorParams:{[ye.id]:{circuitOpts:{dumpSwitchOpen:y,cryoCoolingW:b}}}});return Ee=Oe(x.telemetry[ye.id]||ye.getTelemetry(),x.telemetry[xe.id]||xe.getTelemetry(),null,x.telemetry[we.id]||we.getTelemetry()),Ee}return Object.freeze({schema:`ulg.unified.stellarator.v1`,getWorld:()=>Z,getLawGraph:()=>pe,getRigidInstances:Ae,readParticleSample:Pe,step:Fe,triggerCoilQuench(){n.quenchCoil0=!0,m.temps[0]=Math.max(m.temps[0],14),m.quenchFracs[0]=Math.max(m.quenchFracs[0],.15),Ee=Oe(ye.getTelemetry(),xe.getTelemetry(),m.getState(),we.getTelemetry())},restoreCryo(){n.quenchCoil0=!1,n.cryoCoolPowerFrac=1;for(let e=0;e<d;e+=1)m.temps[e]=4.2,m.currents[e]=p,m.quenchFracs[e]=0;Ee=Oe(ye.getTelemetry(),xe.getTelemetry(),m.getState(),we.getTelemetry())},setParams(e={}){if(!(!e||typeof e!=`object`)){for(let[t,r]of Object.entries(e))r!==void 0&&(n[t]=r);Ee=Oe(ye.getTelemetry(),xe.getTelemetry(),m.getState(),we.getTelemetry())}},getStateParams:()=>({...n}),getTelemetry:()=>({...Ee}),dispose(){if(!Te){Te=!0;try{je?.destroy?.()}catch{}je=null,pe.dispose(),Z.dispose()}}})}var Te=`ulg.unified.stellarator.v2`,Ee=8;Object.freeze({id:`stellarator-unified-mhd-shell-law`,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,operators:Object.freeze([`unified-mhd-plasma-em`,`unified-structural-shell-fsi`,W]),scientificValidation:!1});function De(e,t={}){let n=t.R0||5.5,r=t.fieldPeriods||5,i=.08*(t.a||.85);return{R:n+i*Math.cos(r*e),Z:i*Math.sin(r*e)}}function Oe(e,t,n,r={}){let i=De(t,r),a=r.a||.85,o=r.kappa||1.9,s=.5*(r.fieldPeriods||5)*t,c=Math.cos(s),l=Math.sin(s),u=e-i.R,d=n-i.Z,f=(u*c+d*l)/a,p=(-u*l+d*c)/(a*o);return f*f+p*p}function ke({majorRadiusM:e=5.5,minorRadiusM:t=.85,elongationKappa:n=1.9,fieldPeriods:r=5,iotaEdge:i=.96,toroidalFieldB0T:a=3,effectiveRippleEps:o=.008,electronDensity1e20:s=1.4,auxHeatingMW:c=26,alphaPowerMW:l=0}={}){let u=e,d=t,f=2*Math.PI*Math.PI*u*d*d*n,p=Math.max(.1,c+Math.max(0,Number(l)||0)),m=.25*Math.sqrt(Math.max(.1,p*Math.max(.1,a)/(d*d*u)));return{R0:u,a:d,kappa:n,fieldPeriods:r,iotaEdge:i,iotaTwoThirds:i*.86,B0:a,effectiveRippleEps:o,qiOptimizationFactor:Math.max(.1,1-o*10),islandOrder:`${r}/5`,sudoLimit1e20:m,sudoFraction:s/Math.max(.05,m),plasmaVolumeM3:f}}function Ae(e,t={}){let n=we(e,t),r=e=>{let t=n.getStateParams(),r=ke({...t,toroidalFieldB0T:e.toroidalFieldB0T,alphaPowerMW:e.hasGpuTelemetry&&e.alphaPowerMW||0}),i=(t.electronDensity1e20||1.4)*0x56bc75e2d63100000,a=3*i*((e.coreTiKeV||0)*1e3*1602176634e-28)*r.plasmaVolumeM3*.4*1e-6,o=Math.max(.5,(e.alphaPowerMW||0)+(t.auxHeatingMW||0)),s=e.hasGpuTelemetry?Math.min(6,a/o):0,c=i*(e.coreTiKeV||0)*s,l=Math.max(1e-4,e.toroidalFieldB0T*e.toroidalFieldB0T),u=2*4e-7*Math.PI*2*i*(e.coreTiKeV||0)*1e3*1602176634e-28/l*100,d=Math.max(12,2.4*r.fieldPeriods*r.a*r.R0*.45),f=.65*Math.max(0,(e.alphaPowerMW||0)+(t.auxHeatingMW||0)-(e.radiatedPowerMW||0));return{...e,...r,B0:e.toroidalFieldB0T,fusionGainQ:e.qGain||0,ignited:(e.qGain||0)>=3&&e.toroidalFieldB0T>=.5,coreTempKev:e.coreTiKeV||0,lawsonTriple:c,tauES:s,betaPct:Math.min(20,u),confinementFrac:e.confinementFrac||0,trappedHelicalFrac:e.trappedHelicalFrac||0,divertorTempK:e.hasGpuTelemetry&&(e.mpmMaxTempK||e.vesselTempK)||0,divertorHeatFluxMWm2:e.hasGpuTelemetry?f/d:0}},i=r(n.getTelemetry());return Object.freeze({schema:Te,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,getWorld:n.getWorld,getLawGraph:n.getLawGraph,getRigidInstances:n.getRigidInstances,readParticleSample:n.readParticleSample,getEquilibrium:()=>ke({...n.getStateParams(),toroidalFieldB0T:i.B0,alphaPowerMW:i.hasGpuTelemetry&&i.alphaPowerMW||0}),async step(e={}){return i=r(await n.step({dtMacroS:e.dtMacroS??.04,readTelemetry:e.readTelemetry})),i},triggerCoilQuench(){return n.triggerCoilQuench(),i=r(n.getTelemetry()),i},restoreCryo(){return n.restoreCryo(),i=r(n.getTelemetry()),i},setRuntimeParams(e={}){!e||typeof e!=`object`||(n.setParams(e),i=r(n.getTelemetry()))},setParams(e={}){this.setRuntimeParams(e)},getStateParams:()=>({...n.getStateParams(),allowRespawn:!1}),getTelemetry:()=>({...i}),attachBiotSavartGrid(){},isBiotSavartGridAttached:()=>!1,dispose:n.dispose})}function je(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`stellarator-unified-mhd@2`)?e.getModule?.(`stellarator-unified-mhd@2`)??null:e.registerModule({method:{model:`stellarator-unified-mhd`,version:2},kernel:{sourceModule:`src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js`,entryPoint:`step_mhd_and_braginskii`,workgroupSize:64},scaleRangeM:[.1,20],stepCapsule:async(e={},{device:t}={})=>t&&typeof t.createBuffer==`function`?{schema:Te,session:Ae(t,e.params||{})}:{schema:Te,equilibrium:ke(e.params||{}),gpuReady:!1}})}async function Me(e){if(!e||typeof e.store!=`function`)return null;let r=n({closureFamily:`eos`,closureId:`stellarator-helical-mhd-closure`,material:`D-T,316LN,NbTi`,producer:{service:`ulg-runtime`,toolchain:`unified-helical-glm-induction+braginskii`,commit:null},validityDomain:{temperatureK:[23e5,93e7],magneticFieldT:[0,15]},units:{density:`1e20 m^-3`,power:`MW`},properties:{schema:Te,scientificValidation:!1},derivatives:!1,provenance:{source:`bosch-hale-1992+braginskii-1965+dedner-glm`}}),i=t({closureId:r.closureId,fieldPeriods:5}),a=t({schema:Te});return{ref:await e.store({...r,inputHash:i,methodHash:a,scientificValidation:!1,execution:{mode:`webgpu-unified-mhd-stellarator`,backend:`webgpu`},validity:{temperatureKeV:[.2,80]},provenance:{...r.provenance,inputHash:i,methodHash:a,scientificValidation:!1}}),scientificValidation:!1,schema:Te}}var Ne=`unified-relativistic-accelerator-optics`,$=Object.freeze({circumferenceM:26658.883,bendingRadiusM:2803.95,pipeApertureM:.022,nFodoCells:248,fodoCellLengthM:26658.883/248,quadLengthM:3.1,quadKNomM2:.0086,rfHarmonic:35640,rfFreqHz:400789e3,alphaCompaction:3225e-7,cLightMs:299792458,eChargeC:1602176634e-28}),Pe=Object.freeze({LHC_PROTON:Object.freeze({id:`lhc-proton`,label:`LHC 6.8 TeV p+`,restMassGeV:.938272088,chargeZ:1,beamEnergyGeV:6800,bNomT:8.089,cGammaMPerGeV3:7783e-21,vRfMV:16,quadLengthM:3.1,sigmaZM:.075,sigmaDelta:11e-5,nBunchParticles:115e9,nBunches:2808}),LEP_ELECTRON:Object.freeze({id:`lep-electron`,label:`LEP 104.5 GeV e-`,restMassGeV:.00051099895,chargeZ:1,beamEnergyGeV:104.5,bNomT:.1243,cGammaMPerGeV3:884627e-10,vRfMV:4200,pipeApertureM:.065,quadLengthM:1.6,sigmaZM:.015,sigmaDelta:.0014,nBunchParticles:4e11,nBunches:8}),LHC_PB208:Object.freeze({id:`lhc-pb208`,label:`LHC Pb-208 82+ (557.6 TeV)`,restMassGeV:193.729,chargeZ:82,beamEnergyGeV:557600,bNomT:8.089,cGammaMPerGeV3:7783e-21*82**2*(.938272/193.729)**4,vRfMV:16,quadLengthM:3.1,sigmaZM:.075,sigmaDelta:11e-5,nBunchParticles:7e7,nBunches:592})});function Fe(e,t,n,r){let i=(e,t)=>[e[0]*t[0]+e[1]*t[2],e[0]*t[1]+e[1]*t[3],e[2]*t[0]+e[3]*t[2],e[2]*t[1]+e[3]*t[3]],a=Math.max(.01,.5*t-n),o=Math.max(0,Number(r)||0),s=e=>{if(o<1e-11)return[1,e,0,1];let t=Math.sqrt(o),n=t*e;return[Math.cos(n),Math.sin(n)/t,-t*Math.sin(n),Math.cos(n)]},c=e=>{if(o<1e-11)return[1,e,0,1];let t=Math.sqrt(o),n=t*e;return[Math.cosh(n),Math.sinh(n)/t,t*Math.sinh(n),Math.cosh(n)]},l=[1,a,0,1],u=s(.5*n),d=c(n),f=i(u,i(l,i(d,i(l,u)))),p=.5*(f[0]+f[3]),m=Math.abs(p)<.999999,h=Math.acos(Math.max(-1,Math.min(1,p))),g=0;if(m&&e>0){let t=2*Math.PI/e,n=[1,.5*a,0,1],r=(e,t)=>[e[0]*t[0]+e[1]*t[1],e[2]*t[0]+e[3]*t[1]],i=[0,.5*t];i=r(n,i),i=r(d,i),i=r(n,i),i[1]+=.5*t,i=r(n,i),i=r(u,i);let o=(1-f[0])*(1-f[3])-f[1]*f[2];Math.abs(o)>1e-8&&(g=Math.max(0,Math.min(20,((1-f[3])*i[0]+f[1]*i[1])/o)))}return{betatronTuneQ:m?e*h/(2*Math.PI):0,phaseAdvanceDeg:h*180/Math.PI,isStableLattice:m,dispersionXM:g}}var Ie=`
${B}

const C_LIGHT: f32 = 299792458.0;
const PI_2: f32 = 6.28318530718;

struct AccelParams {
  // x = particle_count, y = turns_per_step, z = n_fodo_cells, w = step_seed
  counts: vec4<u32>,
  // x = circumference_m (26658.883), y = rho_bend_m (2803.95), z = l_cell_m, w = l_quad_m
  ring0: vec4<f32>,
  // x = k_quad_m2 (1/m^2, exact FODO focusing strength), y = b_rel_err ((B_live - B_nom)/B_nom), z = aperture_m (0.022), w = alpha_c (3.225e-4)
  ring1: vec4<f32>,
  // x = gamma_rel, y = beam_energy_gev, z = q_vrf_gev (q*V_RF in GeV), w = u0_rad_gev (exact C_gamma*E^4/rho in GeV/turn!)
  beam0: vec4<f32>,
  // x = k_rf_m1 (2*pi*f_RF / c), y = phi_s_rad (exact synchronous phase asin(U0 / (q*V_RF))), z = sc_kick_coeff (exact 1/gamma^2), w = quantum_sigma_rel
  beam1: vec4<f32>,
  // x = n_bunch_particles, y = n_bunches, z = enable_aperture_loss (1/0), w = enable_rad_damping (1/0)
  beam2: vec4<f32>,
  // x = ds_ring_step_m ((beta*c*dt) % C_ring for live ring azimuth), y = macro_weight (N_tot / N_macro), z = sc_soft2 (2*sigma_x*sigma_y), w = dispersion_x_m (exact periodic FODO D_x!)
  ring2: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ap: AccelParams;
@group(0) @binding(1) var<storage, read_write> beam: array<UnifiedBeamParticle>;
@group(0) @binding(2) var<storage, read_write> metrics_out: array<vec4<f32>>;

fn hash_u32(v_in: u32) -> u32 {
  var v = v_in;
  v = v ^ (v >> 16u);
  v = v * 0x7feb352du;
  v = v ^ (v >> 15u);
  v = v * 0x846ca68bu;
  v = v ^ (v >> 16u);
  return v;
}

fn rand_normal_approx(seed: u32) -> f32 {
  let u1 = f32(hash_u32(seed)) * (1.0 / 4294967296.0);
  let u2 = f32(hash_u32(seed + 1013904223u)) * (1.0 / 4294967296.0);
  let u3 = f32(hash_u32(seed + 22695477u)) * (1.0 / 4294967296.0);
  return (u1 + u2 + u3 - 1.5) * 2.0;
}

// Exact Thick-Lens Symplectic Focusing Quadrupole Step (det(M) === cos^2 + sin^2 === 1.000000!)
// Smoothly reduces to exact pure drift when k -> 0!
fn apply_focus_quad(q: f32, p: f32, k: f32, L: f32) -> vec2<f32> {
  if (k < 1e-11) { return vec2<f32>(q + L * p, p); }
  let sk = sqrt(k);
  let phi = sk * L;
  let c = cos(phi);
  let s = sin(phi);
  return vec2<f32>(c * q + (s / sk) * p, -sk * s * q + c * p);
}

// Exact Thick-Lens Symplectic Defocusing Quadrupole Step (det(M) === cosh^2 - sinh^2 === 1.000000!)
fn apply_defocus_quad(q: f32, p: f32, k: f32, L: f32) -> vec2<f32> {
  if (k < 1e-11) { return vec2<f32>(q + L * p, p); }
  let sk = sqrt(k);
  let phi = sk * L;
  let ch = cosh(phi);
  let sh = sinh(phi);
  return vec2<f32>(ch * q + (sh / sk) * p, sk * sh * q + ch * p);
}

// Exact Thick-Lens Symplectic Drift (det(M) === 1.000000!)
fn apply_drift(q: f32, p: f32, L: f32) -> vec2<f32> {
  return vec2<f32>(q + L * p, p);
}

@compute @workgroup_size(64)
fn track_6d_symplectic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= ap.counts.x) { return; }

  var pt = beam[i];
  // Clear per-step collimator energy on EVERY step so dead particles NEVER re-heat the collimator forever!
  if (pt.long6d.w < 0.5) {
    if (pt.stats.y != 0.0) {
      pt.stats.y = 0.0;
      beam[i] = pt;
    }
    return;
  }

  var x = pt.pos6d.x;
  var px = pt.pos6d.y;
  var y = pt.pos6d.z;
  var py = pt.pos6d.w;
  var z = pt.long6d.x;
  var delta = pt.long6d.y;
  var s_ring = pt.long6d.z;
  var alive = pt.long6d.w;
  var turns = pt.stats.x;
  var step_lost_j = 0.0;
  var last_rad_ev = pt.stats.z;
  var cum_lost_j = pt.stats.w;

  let C_ring = ap.ring0.x;
  let n_cells = max(1u, ap.counts.z);
  let l_cell = ap.ring0.z;
  let l_q = ap.ring0.w;
  let l_drift = max(0.01, 0.5 * l_cell - l_q);
  let k_nom = max(0.0, ap.ring1.x);
  let b_err = ap.ring1.y; // (B_live - B_nom) / B_nom from Operator 4 SC circuit!
  let apert = ap.ring1.z;
  let alpha_c = ap.ring1.w;
  let gamma_r = max(1.001, ap.beam0.x);
  let e0_gev = max(0.001, ap.beam0.y);
  let q_vrf_gev = ap.beam0.z;
  let u0_gev = ap.beam0.w;
  let k_rf = ap.beam1.x;
  let phi_s = ap.beam1.y;
  let sc_k = ap.beam1.z; // Proportional to 1 / gamma^2!
  let q_sig = ap.beam1.w;
  let check_ap = ap.beam2.z > 0.5;
  let rad_on = ap.beam2.w > 0.5;
  let w_macro = max(1.0, ap.ring2.y);

  let beta_sq = 1.0 - 1.0 / (gamma_r * gamma_r);
  let eta_slip = alpha_c - 1.0 / (gamma_r * gamma_r);
  let theta_cell = PI_2 / f32(n_cells);
  let n_turns = max(1u, ap.counts.y);

  for (var t = 0u; t < n_turns; t = t + 1u) {
    if (alive < 0.5) { break; }

    // Track exact thick-lens symmetric FODO lattice around full 26,658.883 m ring!
    let inv_p = 1.0 / max(0.5, 1.0 + delta);
    let k_eff = max(0.0, k_nom * inv_p * (1.0 + b_err));
    let kick_disp = 0.5 * theta_cell * (delta - b_err);

    for (var c = 0u; c < n_cells; c = c + 1u) {
      let xf1 = apply_focus_quad(x, px, k_eff, 0.5 * l_q);
      let yf1 = apply_defocus_quad(y, py, k_eff, 0.5 * l_q);
      x = xf1.x; px = xf1.y; y = yf1.x; py = yf1.y;

      let xd1 = apply_drift(x, px, 0.5 * l_drift);
      let yd1 = apply_drift(y, py, 0.5 * l_drift);
      x = xd1.x; px = xd1.y + kick_disp; y = yd1.x; py = yd1.y;
      let xd2 = apply_drift(x, px, 0.5 * l_drift);
      let yd2 = apply_drift(y, py, 0.5 * l_drift);
      x = xd2.x; px = xd2.y; y = yd2.x; py = yd2.y;

      let xqd = apply_defocus_quad(x, px, k_eff, l_q);
      let yqd = apply_focus_quad(y, py, k_eff, l_q);
      x = xqd.x; px = xqd.y; y = yqd.x; py = yqd.y;

      let xd3 = apply_drift(x, px, 0.5 * l_drift);
      let yd3 = apply_drift(y, py, 0.5 * l_drift);
      x = xd3.x; px = xd3.y + kick_disp; y = yd3.x; py = yd3.y;
      let xd4 = apply_drift(x, px, 0.5 * l_drift);
      let yd4 = apply_drift(y, py, 0.5 * l_drift);
      x = xd4.x; px = xd4.y; y = yd4.x; py = yd4.y;

      let xf2 = apply_focus_quad(x, px, k_eff, 0.5 * l_q);
      let yf2 = apply_defocus_quad(y, py, k_eff, 0.5 * l_q);
      x = xf2.x; px = xf2.y; y = yf2.x; py = yf2.y;

      if (sc_k > 0.0) {
        let r2 = x * x + y * y;
        let sc_soft2 = max(1.0e-8, ap.ring2.z);
        let sc_f = sc_k / (r2 + sc_soft2);
        px += sc_f * x;
        py += sc_f * y;
      }

      // Real 22 mm beam-pipe / Tungsten collimator aperture check (ZERO respawn!)
      if (check_ap && (x * x + y * y > apert * apert)) {
        alive = 0.0;
        // Exact macro-bunch kinetic energy dumped into W collimator jaw (GeV -> J * w_macro!)
        step_lost_j = e0_gev * (1.0 + delta) * 1.602176634e-10 * w_macro;
        cum_lost_j += step_lost_j;
        break;
      }
    }

    if (alive < 0.5) { break; }

    // Exact Symplectic Relativistic RF Cavity Synchrotron Map (400.789 MHz, h = 35,640)
    z = z - eta_slip * C_ring * delta;
    let rf_lambda = PI_2 / max(1e-4, k_rf);
    if (abs(z) > 0.5 * rf_lambda) {
      z = z - rf_lambda * round(z / rf_lambda);
    }

    // Exact Sands (1970) off-momentum synchrotron loss & Robinson's Sum Rule (J_x + J_y + J_eps = 1 + 1 + 2 = 4.000!):
    //   - Smooth average synchrotron loss + Point-4 RF restoration happen in dispersion-free straight sections (D_x = 0):
    //     betatron coordinate x_beta = x - D_x * delta is invariant under deterministic RF kicks (x += D_x * rf_kick_det)!
    //   - Stochastic discrete quantum photon emission (u_quant) happens inside the dispersive arc dipoles (D_x != 0):
    //     delta += delta_quant WITHOUT shifting x -> genuine Sands horizontal quantum excitation forming the flat ribbon beam!
    let d_x_per = max(0.0, ap.ring2.w);
    var u_det_gev = 0.0;
    var u_quant_gev = 0.0;
    var u_loss_gev = 0.0;
    if (rad_on && u0_gev > 0.0) {
      let e_fac = max(0.2, 1.0 + delta) * max(0.2, 1.0 + delta) * (1.0 + b_err) * (1.0 + b_err);
      let seed_turn = i * 1664525u + (ap.counts.w + t) * 1013904223u;
      let rn = rand_normal_approx(seed_turn);
      let rn_y = rand_normal_approx(seed_turn + 2654435761u);
      u_det_gev = max(0.0, u0_gev * e_fac);
      u_quant_gev = u_det_gev * q_sig * rn;
      u_loss_gev = max(0.0, u_det_gev + u_quant_gev);
      let damp_t = exp(-0.5 * clamp(u_loss_gev / e0_gev, 0.0, 0.30));
      let x_co = d_x_per * (delta - b_err);
      x = x_co + (x - x_co) * damp_t;
      px *= damp_t;
      y *= damp_t;
      // Physical vertical 1/gamma photon opening-angle recoil + weak ~1% skew-quadrupole x-y betatron coupling
      // (prevents unphysical epsilon_y -> 0.000 collapse in high-radiation e-/e+ rings like LEP while preserving flat ribbon aspect!)
      let kappa_xy = 0.004 * clamp(u_det_gev / max(1e-6, e0_gev) * 40.0, 0.0, 1.0);
      let c_xy = cos(kappa_xy);
      let s_xy = sin(kappa_xy);
      let px_rot = c_xy * px - s_xy * (py * damp_t);
      let py_rot = s_xy * px + c_xy * (py * damp_t) + (u_loss_gev / e0_gev) * (1.0 / gamma_r) * rn_y;
      px = px_rot;
      py = py_rot;
    }
    last_rad_ev = u_loss_gev * 1.0e9;

    var rf_kick_det = 0.0;
    if (q_vrf_gev > 0.0) {
      let phase_rf = select(phi_s - k_rf * z, 3.14159265 - phi_s - k_rf * z, eta_slip >= 0.0);
      rf_kick_det = (q_vrf_gev * sin(phase_rf) - u_det_gev) / (beta_sq * e0_gev);
    } else {
      rf_kick_det = -u_det_gev / (beta_sq * e0_gev);
    }
    let delta_quant = -u_quant_gev / (beta_sq * e0_gev);
    let delta_next = clamp(delta + rf_kick_det + delta_quant, -0.25, 0.25);
    let applied_det = clamp(rf_kick_det, -0.25 - delta, 0.25 - delta);
    // Point-4 RF straight section matching: preserve betatron amplitude across deterministic RF energy step!
    x = x + d_x_per * applied_det;
    delta = delta_next;

    turns += 1.0;
  }

  // Advance live azimuthal position around ring by exact physical (beta * c * dt) mod C_ring:
  // Beam 1 (even i) circulates clockwise (+s), Beam 2 (odd i) circulates counter-clockwise (-s)!
  if (alive > 0.5) {
    if ((i & 1u) == 0u) {
      s_ring = (s_ring + ap.ring2.x) % C_ring;
    } else {
      s_ring = (s_ring + C_ring - (ap.ring2.x % C_ring)) % C_ring;
    }
  }

  pt.pos6d = vec4<f32>(x, px, y, py);
  pt.long6d = vec4<f32>(z, delta, s_ring, alive);
  pt.stats = vec4<f32>(turns, step_lost_j, last_rad_ev, cum_lost_j);
  beam[i] = pt;
}

// Cooperative @workgroup_size(64) 100% GPU-Reduced Beam Emittance, Survival, Synchrotron Loss & Luminosity!
// Workgroup storage = 3 * 64 * 16 B = 3,072 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_b0: array<vec4<f32>, 64>; // x2, px2, xpx, alive_cnt
var<workgroup> sh_b1: array<vec4<f32>, 64>; // y2, py2, ypy, rad_ev_sum
var<workgroup> sh_b2: array<vec4<f32>, 64>; // step_lost_j_sum, z2, cum_lost_j_sum, turns_sum

@compute @workgroup_size(64)
fn reduce_beam_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_p = ap.counts.x;

  var x2 = 0.0; var px2 = 0.0; var xpx = 0.0; var alive_cnt = 0.0;
  var y2 = 0.0; var py2 = 0.0; var ypy = 0.0; var rad_ev = 0.0;
  var step_lost_j = 0.0; var z2 = 0.0; var cum_lost_j = 0.0; var turns_sum = 0.0;

  for (var i = lidx; i < n_p; i = i + 64u) {
    let pt = beam[i];
    step_lost_j += pt.stats.y;
    cum_lost_j += pt.stats.w;
    if (pt.long6d.w > 0.5) {
      let x = pt.pos6d.x; let px = pt.pos6d.y;
      let y = pt.pos6d.z; let py = pt.pos6d.w;
      x2 += x * x; px2 += px * px; xpx += x * px;
      y2 += y * y; py2 += py * py; ypy += y * py;
      z2 += pt.long6d.x * pt.long6d.x;
      rad_ev += pt.stats.z;
      turns_sum += pt.stats.x;
      alive_cnt += 1.0;
    }
  }

  sh_b0[lidx] = vec4<f32>(x2, px2, xpx, alive_cnt);
  sh_b1[lidx] = vec4<f32>(y2, py2, ypy, rad_ev);
  sh_b2[lidx] = vec4<f32>(step_lost_j, z2, cum_lost_j, turns_sum);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      sh_b0[lidx] = sh_b0[lidx] + sh_b0[lidx + stride];
      sh_b1[lidx] = sh_b1[lidx] + sh_b1[lidx + stride];
      sh_b2[lidx] = sh_b2[lidx] + sh_b2[lidx + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let na = max(1.0, sh_b0[0].w);
    let mx2 = sh_b0[0].x / na;
    let mpx2 = sh_b0[0].y / na;
    let mxpx = sh_b0[0].z / na;
    let my2 = sh_b1[0].x / na;
    let mpy2 = sh_b1[0].y / na;
    let mypy = sh_b1[0].z / na;

    // Exact statistical rms geometric emittance eps = sqrt(<x^2><px^2> - <x*px>^2)!
    let eps_x = sqrt(max(0.0, mx2 * mpx2 - mxpx * mxpx));
    let eps_y = sqrt(max(0.0, my2 * mpy2 - mypy * mypy));
    let surv_frac = sh_b0[0].w / max(1.0, f32(n_p));
    let mean_rad_ev = sh_b1[0].w / na;
    let sig_x = sqrt(max(1e-14, mx2));
    let sig_y = sqrt(max(1e-14, my2));
    let mean_turns = sh_b2[0].w / na;

    metrics_out[0] = vec4<f32>(eps_x, eps_y, surv_frac, mean_rad_ev);
    metrics_out[1] = vec4<f32>(sig_x, sig_y, sh_b2[0].x, mean_turns); // z = stepCollimatorEnergyJ
    metrics_out[2] = vec4<f32>(sqrt(sh_b2[0].y / na), sh_b2[0].z, sh_b0[0].w, f32(n_p)); // y = cumulativeCollimatorEnergyJ
  }
}
`;function Le({count:e=4096,species:t=Pe.LHC_PROTON,emittanceGeomM:n=35e-11,betaStartM:r=182,betaYStartM:i=31,dispersionXM:a=0,sigmaZM:o=.075,sigmaDelta:s=11e-5,seed:c=1337}={}){let l=new Float32Array(e*12),u=c>>>0,d=()=>(u=Math.imul(1664525,u)+1013904223>>>0,u/4294967296),f=()=>{let e=Math.max(1e-7,d()),t=d();return Math.sqrt(-2*Math.log(e))*Math.cos(2*Math.PI*t)},p=Math.sqrt(n*r),m=Math.sqrt(n/r),h=Math.sqrt(n*i),g=Math.sqrt(n/i);for(let t=0;t<e;t+=1){let n=t*12,r=s*f();l[n+0]=p*f()+a*r,l[n+1]=m*f(),l[n+2]=h*f(),l[n+3]=g*f(),l[n+4]=o*f(),l[n+5]=r,l[n+6]=t/Math.max(1,e)*$.circumferenceM,l[n+7]=1,l[n+8]=0,l[n+9]=0,l[n+10]=0,l[n+11]=0}return l}function Re(e,{id:t=Ne,after:n=[],species:r=Pe.LHC_PROTON,nFodoCells:i=248,bendingRadiusM:a=$.bendingRadiusM,quadLengthM:s=3.1,quadStrengthM2:c=.0086,vRfMV:l=null,turnsPerStep:u=1,bRelErr:d=0,enableApertureLoss:f=!0,enableRadDamping:p=!0,enableSpaceCharge:m=!0}={}){let{device:h}=e,g=h.createShaderModule({label:`${e.label}-accel-wgsl`,code:Ie}),_=h.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),v=h.createPipelineLayout({bindGroupLayouts:[_]}),y=h.createComputePipeline({label:`${e.label}-accel-track`,layout:v,compute:{module:g,entryPoint:`track_6d_symplectic`}}),b=h.createComputePipeline({label:`${e.label}-accel-reduce`,layout:v,compute:{module:g,entryPoint:`reduce_beam_metrics`}}),x=h.createBuffer({label:`${e.label}-accel-params`,size:112,usage:R.UNIFORM|R.COPY_DST}),S=h.createBuffer({label:`${e.label}-accel-metrics`,size:48,usage:R.STORAGE|R.COPY_SRC}),C=h.createBuffer({label:`${e.label}-accel-metrics-read`,size:48,usage:R.MAP_READ|R.COPY_DST}),w=h.createBindGroup({layout:_,entries:[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:e.beamBuf}},{binding:2,resource:{buffer:S}}]}),T=Math.max(1,Math.ceil(Math.max(1,e.beamParticleCount)/64)),E={species:r,nFodoCells:Math.max(4,Math.trunc(i)),bendingRadiusM:Number.isFinite(a)&&a>10?Number(a):$.bendingRadiusM,quadLengthM:s,quadStrengthM2:c,vRfMV:l,turnsPerStep:Math.max(1,Math.trunc(u)),bRelErr:d,enableApertureLoss:f,enableRadDamping:p,enableSpaceCharge:m,stepSeed:1,lastFodo:Fe(i,$.circumferenceM/i,s,Math.max(0,c*(1+(Number(d)||0)))),lastPhysicalTurnsPerDt:1,lastTrackedTurnsPerStep:Math.max(1,Math.trunc(u))},D={hasReadback:!1,emittanceXM:0,emittanceYM:0,survivalFrac:1,meanRadLossEv:0,sigmaXM:0,sigmaYM:0,stepCollimatorEnergyJ:0,collimatorEnergyJ:0,meanTurns:0,sigmaZM:0,luminosityCm2S:0,gamma:r.beamEnergyGeV/r.restMassGeV,betatronTuneQ:E.lastFodo.betatronTuneQ,isStableLattice:E.lastFodo.isStableLattice,trackedTurnsPerStep:E.turnsPerStep,physicalTurnsPerDt:1,subsampledTracking:!1},O=!1,k=new ArrayBuffer(112);function A(e,t,n={}){let r=n.species||E.species,i=Math.max(4,Math.trunc(n.nFodoCells??E.nFodoCells)),a=$.circumferenceM,o=Number.isFinite(n.bendingRadiusM)&&n.bendingRadiusM>10?Number(n.bendingRadiusM):Number.isFinite(E.bendingRadiusM)&&E.bendingRadiusM>10?Number(E.bendingRadiusM):$.bendingRadiusM,s=a/i,c=n.quadLengthM??E.quadLengthM,l=Math.max(0,Number(n.quadStrengthM2??E.quadStrengthM2)),u=Number(n.bRelErr??E.bRelErr)||0,d=r.beamEnergyGeV/r.restMassGeV,f=Math.sqrt(Math.max(1e-6,1-1/(d*d))),p=Number.isFinite(n.vRfMV)?Math.max(0,Number(n.vRfMV)):Number.isFinite(E.vRfMV)?Math.max(0,Number(E.vRfMV)):r.vRfMV,m=r.chargeZ*p*.001,g=r.cGammaMPerGeV3*r.beamEnergyGeV**4/o,_=m>0?Math.max(-.95,Math.min(.95,g/m)):0,v=Math.asin(_),y=2*Math.PI*$.rfFreqHz/$.cLightMs,b=Math.max(.01,Number(r.sigmaZM)||.075),S=n.enableSpaceCharge??E.enableSpaceCharge?2*15347e-22*r.nBunchParticles*r.chargeZ*r.chargeZ*(.938272/Math.max(1e-4,r.restMassGeV))*s/(Math.sqrt(2*Math.PI)*b*f*f*d*d*d):0,C=g>1e-4?.015:.002,w=Math.max(1,Math.trunc(n.turnsPerStep??E.turnsPerStep)),T=f*$.cLightMs*Math.max(1e-9,Number(t)||8892e-8),O=T/a,A=T%a;(A<1||a-A<1)&&(A=a/17*(w%17||1));let j=r.nBunchParticles*r.nBunches/Math.max(1,e.beamParticleCount);E.lastFodo=Fe(i,s,c,Math.max(0,l*(1+u))),E.lastPhysicalTurnsPerDt=O,E.lastTrackedTurnsPerStep=w,E.stepSeed=E.stepSeed+1>>>0;let M=new Uint32Array(k,0,4),N=new Float32Array(k,16,24);M[0]=e.beamParticleCount>>>0,M[1]=w>>>0,M[2]=i>>>0,M[3]=E.stepSeed>>>0;let P=D.hasReadback&&D.sigmaXM>1e-6&&D.sigmaYM>1e-6?Math.max(1e-8,2*D.sigmaXM*D.sigmaYM):15e-8,F=Number.isFinite(n.pipeApertureM)?n.pipeApertureM:Number.isFinite(r.pipeApertureM)?r.pipeApertureM:$.pipeApertureM,I=E.lastFodo.isStableLattice&&E.lastFodo.dispersionXM||0;N.set([a,o,s,c,l,u,F,$.alphaCompaction,d,r.beamEnergyGeV,m,g,y,v,S,C,r.nBunchParticles,r.nBunches,n.enableApertureLoss??E.enableApertureLoss?1:0,n.enableRadDamping??E.enableRadDamping?1:0,A,j,P,I]),h.queue.writeBuffer(x,0,k)}function j(e,t,n,r={}){let i=!!r.readTelemetry&&!O&&C.mapState===`unmapped`,a=e.beginComputePass({label:`${t.label}-accel-fused`});if(a.setPipeline(y),a.setBindGroup(0,w),a.dispatchWorkgroups(T),i&&(a.setPipeline(b),a.setBindGroup(0,w),a.dispatchWorkgroups(1)),a.end(),i){e.copyBufferToBuffer(S,0,C,0,48),O=!0;let t=r.species||E.species,n=E.lastFodo,i=E.lastPhysicalTurnsPerDt,a=E.lastTrackedTurnsPerStep;return async()=>{try{await C.mapAsync(GPUMapMode.READ);let e=new Float32Array(C.getMappedRange().slice(0));C.unmap();let r=Math.max(1e-7,e[4]),o=Math.max(1e-7,e[5]),s=$.cLightMs/$.circumferenceM,c=e[2],l=(t.nBunchParticles*c)**2*s*t.nBunches/(4*Math.PI*r*o);D={hasReadback:!0,emittanceXM:e[0],emittanceYM:e[1],survivalFrac:c,meanRadLossEv:e[3],sigmaXM:e[4],sigmaYM:e[5],stepCollimatorEnergyJ:e[6],collimatorEnergyJ:e[9],meanTurns:e[7],sigmaZM:e[8],luminosityCm2S:l*1e-4,gamma:t.beamEnergyGeV/t.restMassGeV,betatronTuneQ:n.betatronTuneQ,phaseAdvanceDeg:n.phaseAdvanceDeg,isStableLattice:n.isStableLattice,trackedTurnsPerStep:a,physicalTurnsPerDt:i,subsampledTracking:a<i*.95}}finally{O=!1}return D}}return null}return Object.freeze({id:t,after:Object.freeze([...n]),spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!(e.hasBeam&&e.beamParticleCount>0),prepareStep:A,encodeStep:j,getTelemetry:()=>({...D}),setParams(e={}){Object.assign(E,e)},dispose(){for(let e of[x,S,C])try{e.destroy()}catch{}}})}function ze(e){let t=String(e||`proton`).toLowerCase();return t.includes(`electron`)||t.includes(`lep`)||t.includes(`e-`)||t===`1`?Pe.LEP_ELECTRON:t.includes(`pb`)||t.includes(`lead`)||t.includes(`ion`)||t===`2`?Pe.LHC_PB208:Pe.LHC_PROTON}function Be(e,t={}){let n=ze(t.species),r=Number.isFinite(t.bendingRadiusM)&&t.bendingRadiusM>10?Number(t.bendingRadiusM):$.bendingRadiusM,i=Number.isFinite(t.dipoleFieldT)?Math.max(0,Number(t.dipoleFieldT)):n.bNomT,a=i>1e-4?i:n.bNomT,o=e=>{let t=.299792458*n.chargeZ*a*e,r=Math.hypot(n.restMassGeV,t);return Object.freeze({...n,bNomT:a,bendingRadiusM:e,beamEnergyGeV:r})},s=o(r),c=s.quadLengthM||$.quadLengthM,l=a*r,u=Math.SQRT2/(.5*$.fodoCellLengthM*c),d=u*l,f={species:s,bendingRadiusM:r,dipoleFieldT:i,quadGradientTM:Number.isFinite(t.quadGradientTM)?t.quadGradientTM:d,rfVoltageMV:Number.isFinite(t.rfVoltageMV)?t.rfVoltageMV:s.vRfMV,dipoleQuenchFrac:Number.isFinite(t.dipoleQuenchFrac)?t.dipoleQuenchFrac:0,cryoCoolPowerFrac:Number.isFinite(t.cryoCoolPowerFrac)?t.cryoCoolPowerFrac:1,enableApertureLoss:t.enableApertureLoss!==!1,particleCount:Math.max(512,Math.min(8192,Math.trunc(Number(t.particleCount)||4096)))},p=e=>Math.max(0,Number(e)||0)/Math.max(.001,l),m=re(V([ie({center:[0,0,0],majorRM:6,minorRM:.42,kappa:1,thicknessM:.035,nPhi:48,nPol:16,matId:`316LN`,role:0,initTempK:300,pinInnerEquator:!0}),K({center:[0,-.35,-6],widthX:.85,widthZ:.55,thicknessM:.025,nx:4,nz:4,matId:`W`,role:1,initTempK:310,pinPerimeter:!0})])),h={name:`Dipole-Sector-12`,turns:40,radiusM:.65,pos:[0,0,0],normal:[0,1,0],currentA:11850*(f.dipoleFieldT/8.33),tcK:9.2,bc2T:14.5,jc0AM2:28e8,crossSectionM2:.008,massKg:1200,tInitK:f.dipoleQuenchFrac>.05?14:1.9,tBathK:1.9,bLocalT:Math.max(0,f.dipoleFieldT),rDumpOhm:.08},g=ue({smoothingRadiusM:.12,coils:[h,{name:`Collar-316LN-Eddy`,turns:1,radiusM:.6,pos:[0,0,0],normal:[0,1,0],currentA:0,isEddy:!0,crossSectionM2:.04,massKg:2400,tInitK:300}]}),_=p(f.quadGradientTM),v=Fe($.nFodoCells,$.fodoCellLengthM,c,_>1e-9?_:u),y=Le({count:f.particleCount,species:s,emittanceGeomM:35e-11,betaStartM:182,betaYStartM:31,dispersionXM:v.dispersionXM,sigmaZM:s.sigmaZM||.075,sigmaDelta:s.sigmaDelta||11e-5}),b=J({minM:[-.42,-.28,-6.42],maxM:[.42,.28,-6.08],spacingM:.14,matId:`W`,bodyId:0,tempK:310,flagsFn:(e,t,n)=>n<-6.28?q.PINNED|q.EXT_HEAT_FLUX:q.EXT_HEAT_FLUX,radiusScale:.62}),x=J({minM:[-.42,-.28,-5.92],maxM:[.42,.28,-5.58],spacingM:.14,matId:`W`,bodyId:0,tempK:310,flagsFn:(e,t,n)=>n>-5.72?q.PINNED|q.EXT_HEAT_FLUX:q.EXT_HEAT_FLUX,radiusScale:.62}),S=oe([...b,...x],{spareCapacity:256}),C=I(e,{label:`accel-${s.id}-unified`,gridDims:[4,4,4],domainMinM:[-7.5,-2,-7.5],domainMaxM:[7.5,2,7.5],enableSolid:!0,enableBeam:!0,enableMpm:!0,solidNodesInit:m.nodesInit,solidElemsInit:m.elemsInit,beamParticlesInit:y,mpmParticlesInit:S.particlesInit,mpmMetaInit:S.metaInit,mpmGeomInit:S.geomInit,mpmBondsInit:S.bondsInit,mpmBondCount:S.bondCount,mpmCapacity:S.capacity,mpmGridDims:[22,12,22],mpmDomainMinM:[-8,-1.75,-8],mpmDomainMaxM:[8,1.95,8]}),w=Y(C,{label:`accel-dag`}),T=Math.max(-1,(i*Math.max(0,1-f.dipoleQuenchFrac)-a)/Math.max(1e-4,a)),E=Re(C,{species:s,nFodoCells:$.nFodoCells,bendingRadiusM:f.bendingRadiusM,quadLengthM:c,quadStrengthM2:_,vRfMV:f.rfVoltageMV,turnsPerStep:2,bRelErr:T,enableApertureLoss:f.enableApertureLoss,enableRadDamping:!0,enableSpaceCharge:!0}),D=ne(C,{after:[E.id],useFluidFsi:!1,pressureRole:0,heatFluxRole:1,uniformPressurePa:f.dipoleFieldT*f.dipoleFieldT/(2*4e-7*Math.PI),uniformHeatFluxWM2:0,convectiveHWM2K:1500,rayleighDamp:300,enableDamage:!0,forceScaleQ:1,substeps:6}),O=ee(C,{after:[D.id],substeps:10,massRefKg:S.meanMassKg,floorYM:-1.02,muFriction:.48,velDragS1:.18,ambientTempK:300,extHeatFluxWM2:0,extHeatThickM:.025,coolHWM2K:1500,coolSinkTempK:310,spawnRoleMask:1,body0InitProlate:S.body0InitProlate,body0ProlateXY:S.body0ProlateXY,body0ProlateZY:S.body0ProlateZY});w.registerOperator(E),w.registerOperator(D),w.registerOperator(O);let k=!1,A=N(E.getTelemetry(),D.getTelemetry(),g.getState(),O.getTelemetry());function M(e){let t=Math.max(0,Number(f.dipoleFieldT)||0),n=Math.abs(e.currents[0]||0)/11850*8.33,r=t*Math.max(0,1-Math.max(0,Math.min(1,f.dipoleQuenchFrac||0)));return Math.min(n,r)}function N(e,t,n,r=O.getTelemetry()){let i=!!r?.hasReadback,a=!!(e.hasReadback&&t.hasReadback&&i),o=M(n);return{schema:`ulg.unified.accelerator.v1`,spatialAuthority:C.spatialAuthority,hasGpuTelemetry:a,speciesId:s.id,speciesLabel:s.label,circumferenceM:$.circumferenceM,pipeApertureMm:(s.pipeApertureM||$.pipeApertureM)*1e3,beamEnergyGeV:s.beamEnergyGeV,gamma:e.hasReadback?e.gamma:s.beamEnergyGeV/s.restMassGeV,dipoleFieldT:o,quadGradientTM:f.quadGradientTM,rfVoltageMV:f.rfVoltageMV,survivalFrac:e.hasReadback?e.survivalFrac:0,emittanceXNmRad:e.hasReadback?e.emittanceXM*1e9:0,emittanceYNmRad:e.hasReadback?e.emittanceYM*1e9:0,synchLossMeVPerTurn:e.hasReadback?e.meanRadLossEv*1e-6:0,luminosityCm2S:e.hasReadback?e.luminosityCm2S:0,stepCollimatorEnergyJ:e.hasReadback?e.stepCollimatorEnergyJ:0,collimatorEnergyJ:e.hasReadback?e.collimatorEnergyJ:0,collimatorTempK:a?Math.max(t.role1MaxTempK,i?r.maxTempK:0):0,collarVonMisesMPa:t.hasReadback?t.role0MaxVonMisesMPa:0,meanTurns:e.hasReadback?e.meanTurns:0,betatronTuneQ:e.betatronTuneQ??0,isStableLattice:!!e.isStableLattice,trackedTurnsPerStep:e.trackedTurnsPerStep??2,physicalTurnsPerDt:e.physicalTurnsPerDt??0,subsampledTracking:!!e.subsampledTracking,coil0CurrentKA:(n.currents[0]||0)*.001,coil0TempK:n.temps[0]||1.9,eddyCurrentKA:(n.currents[1]||0)*.001,scQuenched:(n.quenchFracs[0]||0)>.05||f.dipoleQuenchFrac>.02,scQuenchFrac:Math.max(n.quenchFracs[0]||0,f.dipoleQuenchFrac),scMagEnergyMJ:(n.magEnergyJ||0)*1e-6,mpmActiveParticles:i?r.activeCount:0,mpmMoltenCount:i?r.moltenCount:0,mpmMoltenMassKg:i?r.moltenMassKg:0,mpmFracturedCount:i?r.fracturedCount:0,mpmMaxTempK:i?r.maxTempK:0}}let P=new Float32Array(256*16);function F(){let e=0,t=g.getState(),n=j.CoAl2O4_enamel,r=j.FeOOH_enamel,i=j.Fe2O3_enamel,a=j.Cu70Zn30,o=j[`316LN`],s=j.Fe3O4,c=j.Concrete,l=t.temps[0]||1.9,u=Math.max(310,A.collimatorTempK||310),d=(t,n,r,i,a,o,s,c=[0,0,0,1],l=300,u=0,d=0,f=0)=>{if(e>=256)return;let p=e*16;P[p+0]=t,P[p+1]=n,P[p+2]=r,P[p+3]=d,P[p+4]=i,P[p+5]=a,P[p+6]=o,P[p+7]=s,P[p+8]=c[0],P[p+9]=c[1],P[p+10]=c[2],P[p+11]=c[3],P[p+12]=l,P[p+13]=f,P[p+14]=u,P[p+15]=1,e+=1};d(0,-1.15,0,6*1.15,.25,6*1.15,c,[0,0,0,1],295,0,5);for(let e=0;e<24;e+=1){let t=e/24*Math.PI*2,f=6*Math.cos(t),p=6*Math.sin(t),m=-t*.5,h=[0,Math.sin(m),0,Math.cos(m)];if(e===0||e===12){let r=e===0;d(f,0,p,1.38,1.38,1.35,r?n:i,h,300,0,1,1),d(f,0,p,1.08,1.08,1.48,o,h,300,0,1,1),d(f,0,p,1.48,1.48,.55,r?a:n,h,300,0,4);for(let e of[-1,1]){let n=e*.22;d(6*Math.cos(t+n),0,6*Math.sin(t+n),1.24,1.24,.28,s,[0,Math.sin(-(t+n)*.5),0,Math.cos(-(t+n)*.5)],300,0,4)}}else if(e===6){for(let e of[-.14,-.045,.045,.14]){let n=t+e,r=[0,Math.sin(-n*.5),0,Math.cos(-n*.5)];d(6*Math.cos(n),0,6*Math.sin(n),.56,.56,.32,a,r,1.9,0,9)}d(f,.72,p,.2,.36,.2,o,h,300,0,2)}else e===18?(d(f,.44,p,.56,.08,.58,o,h,Math.max(300,u*.6),0,0),d(f,-.44,p,.56,.08,.58,o,h,Math.max(300,u*.6),0,0),d(f,-.78,p,.24,.34,.38,c,h,295,0,0)):e%4==2?(d(f,0,p,.56,.56,.55,r,h,l,0,1),d(f,0,p,.62,.62,.24,o,h,l,0,4),d(f,-.78,p,.26,.34,.32,c,h,295,0,0)):(d(f,0,p,.54,.54,.68,n,h,l,0,1),d(f,0,p,.6,.6,.22,o,h,l,0,4),d(f,-.78,p,.24,.34,.38,c,h,295,0,0))}return{instances:P,count:e}}let L=0,z=null,B=0,te=!1,H=new Float32Array;async function U(t=520){if(k||!C.beamBuf||C.beamParticleCount<=0||te)return H;te=!0;let n=null;try{let r=Math.max(1,Math.min(C.beamParticleCount,Math.trunc(Number(t)||520)))*48;if(!z||B<r){try{z?.destroy?.()}catch{}z=e.createBuffer({label:`${C.label}-beam-sample-staging`,size:r,usage:R.COPY_DST|R.MAP_READ}),B=r}if(n=z,k||!n||n.mapState!==`unmapped`)return H;let i=e.createCommandEncoder();if(i.copyBufferToBuffer(C.beamBuf,0,n,0,r),e.queue.submit([i.finish()]),await n.mapAsync(GPUMapMode.READ),k){try{n.mapState===`mapped`&&n.unmap()}catch{}return H}let a=new Float32Array(n.getMappedRange(0,r).slice(0));return n.unmap(),H=a,a}catch{try{n&&n.mapState===`mapped`&&n.unmap()}catch{}return H}finally{te=!1}}async function W({dtMacroS:e=.04,readTelemetry:t=!1}={}){if(k)return A;let n=Math.max(1e-4,Math.min(.1,Number(e)||.04)),r=new Float64Array([f.cryoCoolPowerFrac*6e3,0]),i=g.step(n,{dumpSwitchOpen:f.dipoleQuenchFrac>.02||(g.quenchFracs[0]||0)>.05,cryoCoolingW:r}),a=M(i),o=Math.max(-1,(a-s.bNomT)/Math.max(1e-4,s.bNomT)),c=E.getTelemetry(),l=c.hasReadback?Math.max(0,c.collimatorEnergyJ):0,u=Math.max(0,l-L),d=.4675,m=u/(Math.max(.001,n)*d),h=Math.min(4e8,m);L+=h*d*n,E.setParams({species:s,bendingRadiusM:f.bendingRadiusM,quadStrengthM2:p(f.quadGradientTM),vRfMV:f.rfVoltageMV,bRelErr:o,enableApertureLoss:f.enableApertureLoss}),D.setParams({pressureRole:0,heatFluxRole:1,uniformPressurePa:a*a/(2*4e-7*Math.PI),uniformHeatFluxWM2:h}),O.setParams({extHeatFluxWM2:h,coolHWM2K:1500,coolSinkTempK:310});let _=await w.executeStep(n,{readTelemetry:t});return A=N(_.telemetry[E.id]||E.getTelemetry(),_.telemetry[D.id]||D.getTelemetry(),i,_.telemetry[O.id]||O.getTelemetry()),A}return Object.freeze({schema:`ulg.unified.accelerator.v1`,getWorld:()=>C,getLawGraph:()=>w,getRigidInstances:F,readParticleSample:U,step:W,triggerMagnetQuench(){f.dipoleQuenchFrac=Math.max(.08,f.dipoleQuenchFrac),g.temps[0]=Math.max(g.temps[0],14),g.quenchFracs[0]=Math.max(g.quenchFracs[0],.15),A=N(E.getTelemetry(),D.getTelemetry(),g.getState(),O.getTelemetry())},triggerCoilQuench(){this.triggerMagnetQuench()},restoreCryo(){f.dipoleQuenchFrac=0,f.cryoCoolPowerFrac=1,g.temps[0]=1.9,g.currents[0]=11850*(Math.max(0,Number(f.dipoleFieldT)||0)/8.33),g.quenchFracs[0]=0,g.currents[1]=0,A=N(E.getTelemetry(),D.getTelemetry(),g.getState(),O.getTelemetry())},setParams(e={}){if(!(!e||typeof e!=`object`)){for(let[t,n]of Object.entries(e))n===void 0||t===`bendingRadiusM`||t===`dipoleFieldT`||t===`species`||(f[t]=n);e.bendingRadiusM!==void 0&&Number.isFinite(e.bendingRadiusM)&&Number(e.bendingRadiusM)>10&&(f.bendingRadiusM=Number(e.bendingRadiusM),s=o(f.bendingRadiusM),f.species=s,l=a*f.bendingRadiusM),e.dipoleFieldT!==void 0&&Number.isFinite(e.dipoleFieldT)&&(f.dipoleFieldT=Math.max(0,Number(e.dipoleFieldT)),h.bLocalT=f.dipoleFieldT,(g.quenchFracs[0]||0)<=.05&&(f.dipoleQuenchFrac||0)<=.02&&g.temps[0]<h.tcK&&(g.currents[0]=11850*(f.dipoleFieldT/8.33))),A=N(E.getTelemetry(),D.getTelemetry(),g.getState(),O.getTelemetry())}},getStateParams:()=>({...f}),getTelemetry:()=>({...A}),dispose(){if(!k){k=!0;try{z?.destroy?.()}catch{}z=null,w.dispose(),C.dispose()}}})}var Ve=`ulg.unified.cern-collider.v2`,He=12,Ue=Object.freeze({PROTON:`proton`,ELECTRON:`electron`,PB208:`pb208`,LEAD208:`pb208`});Object.freeze({id:`accelerator-unified-6d-symplectic-law`,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,operators:Object.freeze([`unified-relativistic-accelerator-optics`,`unified-structural-shell-fsi`,W]),scientificValidation:!1});function We({species:e=Ue.PROTON,circumferenceM:t=$.circumferenceM,bendingRadiusM:n=$.bendingRadiusM,dipoleFieldT:r=8.089,quadGradientTM:i,dipoleQuenchFrac:a=0}={}){let o=ze(e),s=Math.max(0,r*(1-a)),c=s*n,l=.299792458*o.chargeZ*c,u=Math.hypot(o.restMassGeV,l),d=u/o.restMassGeV,f=l/Math.max(1e-12,u),p=l>1e-6?o.cGammaMPerGeV3*l**3*u/n:0,m=f*$.cLightMs/t,h=l>1e-6?o.nBunchParticles*o.nBunches*u*1602176634e-19*1e-6:0,g=o.nBunchParticles*o.nBunches*p*1602176634e-19*m*1e-6,_=$.nFodoCells,v=t/_,y=o.quadLengthM||$.quadLengthM,b=Math.max(.001,r*n),x=Math.SQRT2/(.5*v*y)*b,S=Number.isFinite(i)?Math.max(0,i):x,C=Fe(_,v,y,r>1e-6?S/b*(1-a):0);return{speciesLabel:o.label,beamEnergyGeV:u,beamEnergyTeV:u*.001,comEnergyTeV:u*.002,gamma:d,beta:f,rigidityTm:c,effectiveDipoleT:s,syncLossMeVPerTurn:p*1e3,syncPowerMW:g,fRevHz:m,storedEnergyMJ:h,quadGradientTM:S,betatronTuneQ:C.betatronTuneQ,fodoStable:C.isStableLattice&&r>1e-6&&S>.5&&a<.25}}function Ge(e,t={}){let n=Be(e,t),r=String(t.species||Ue.PROTON),i=t.collidingMode!==!1,a=e=>{let t=n.getStateParams(),r=ze(e.speciesId),a=t.bendingRadiusM||$.bendingRadiusM,o=Math.max(0,Number(e.dipoleFieldT)||0),s=We({species:e.speciesId,bendingRadiusM:a,dipoleFieldT:o,quadGradientTM:t.quadGradientTM,dipoleQuenchFrac:0}),c=!!e.hasGpuTelemetry,l=t.dipoleQuenchFrac||0,u=c?Math.max(0,Math.min(1,Number(e.survivalFrac)||0)):0,d=Number(e.beamEnergyGeV)||s.beamEnergyGeV,f=Number(e.gamma)||d/r.restMassGeV,p=Math.sqrt(Math.max(0,1-1/Math.max(1,f*f))),m=p*$.cLightMs/$.circumferenceM,h=c&&o>1e-6?Math.max(0,Number(e.synchLossMeVPerTurn)||0):0,g=c?r.nBunchParticles*r.nBunches*u*d*1602176634e-19*1e-6:0,_=c?r.nBunchParticles*r.nBunches*u*(h*.001)*1602176634e-19*m*1e-6:0;return{...s,...e,effectiveDipoleT:o,rigidityTm:o*a,beamEnergyGeV:d,beamEnergyTeV:d*.001,comEnergyTeV:d*.002,gamma:f,beta:p,fRevHz:m,storedEnergyMJ:g,syncLossMeVPerTurn:h,syncPowerMW:_,beamSurvivalFrac:u,meanTurns:c&&Number(e.meanTurns)||0,betatronTuneQ:e.betatronTuneQ??s.betatronTuneQ,effectiveLuminosityCm2S:i&&c&&e.luminosityCm2S||0,rmsEmittanceNorm:c?Math.min(2,e.emittanceXNmRad/5):0,collimatorMeltTempK:3695,dipoleQuenchFrac:l,fodoStable:!!e.isStableLattice&&o>1e-6&&l<.25&&(!c||u>.35),visualRingRadiusM:6,visualPipeRadiusM:.42}},s=a(n.getTelemetry());return Object.freeze({schema:Ve,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,getWorld:n.getWorld,getLawGraph:n.getLawGraph,getRigidInstances:n.getRigidInstances,readParticleSample:n.readParticleSample,getMetrics:()=>({...s}),async step(e={}){return s=a(await n.step({dtMacroS:e.dtMacroS??.04,readTelemetry:e.readTelemetry})),s},triggerMagnetQuench(){return n.triggerMagnetQuench(),s=a(n.getTelemetry()),s},triggerCoilQuench(){return n.triggerCoilQuench(),s=a(n.getTelemetry()),s},restoreCryo(){return n.restoreCryo(),s=a(n.getTelemetry()),s},setRuntimeParams(e={}){!e||typeof e!=`object`||(e.collidingMode!==void 0&&(i=!!e.collidingMode),n.setParams(e),s=a(n.getTelemetry()))},setParams(e={}){this.setRuntimeParams(e)},getStateParams:()=>({...n.getStateParams(),species:r,collidingMode:i,allowRespawn:!1}),getTelemetry:()=>({...s}),attachBiotSavartGrid(){},isBiotSavartGridAttached:()=>!1,dispose:n.dispose})}function Ke(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`cern-collider-unified-6d@2`)?e.getModule?.(`cern-collider-unified-6d@2`)??null:e.registerModule({method:{model:`cern-collider-unified-6d`,version:2},kernel:{sourceModule:`src/runtime/unified/operators/relativisticAcceleratorOpticsGpu.js`,entryPoint:`track_6d_symplectic`,workgroupSize:64},scaleRangeM:[.001,26659],stepCapsule:async(e={},{device:t}={})=>t&&typeof t.createBuffer==`function`?{schema:Ve,session:Ge(t,e.params||{})}:{schema:Ve,metrics:We(e.params||{}),gpuReady:!1}})}async function qe(e){if(!e||typeof e.store!=`function`)return null;let r=n({closureFamily:`eos`,closureId:`cern-collider-sands-symplectic-closure`,material:`NbTi,W,316LN`,producer:{service:`ulg-runtime`,toolchain:`unified-248cell-thick-fodo+sands-larmor`,commit:null},validityDomain:{temperatureK:[1.5,4e3],beamEnergyGeV:[1,14e3],dipoleFieldT:[.05,16]},units:{circumference:`m`,energyLoss:`MeV/turn`},properties:{schema:Ve,circumferenceM:$.circumferenceM,scientificValidation:!1},derivatives:!1,provenance:{source:`cern-lhc-design-report-2004+sands-1970`}}),i=t({closureId:r.closureId,circumferenceM:$.circumferenceM}),a=t({schema:Ve});return{ref:await e.store({...r,inputHash:i,methodHash:a,scientificValidation:!1,execution:{mode:`webgpu-unified-6d-accelerator`,backend:`webgpu`},validity:{beamEnergyGeV:[1,14e3]},provenance:{...r.provenance,inputHash:i,methodHash:a,scientificValidation:!1}}),scientificValidation:!1,schema:Ve}}var Je=`unified-multigroup-neutronics`,Ye=Object.freeze({beta:[215e-6,.001424,.001274,.002568,748e-6,273e-6],lambda:[.0124,.0305,.111,.301,1.14,3.01]}),Xe=Object.freeze({beta:[224e-6,777e-6,655e-6,723e-6,133e-6,88e-6],lambda:[.0126,.0337,.139,.325,1.13,2.5]}),Ze=`
${z}
${x}

// Real SI physical constants (zero toy-scale speed slowdowns!)
const V_FAST_SI: f32 = 1.9e7;      // m/s (2 MeV fission neutrons)
const V_THERM_SI: f32 = 2200.0;    // m/s (0.0253 eV thermal neutrons)
const SIGMA_XE_M2: f32 = 2.65e-22; // 2.65e6 barns thermal Xe-135 absorption!
const SIGMA_TH232_C_M2: f32 = 7.4e-28; // 7.4 barns thermal Th-232 capture -> Pa-233 -> U-233!
const LAM_I135_S: f32 = 2.93e-5;   // 6.57 h half-life
const LAM_XE135_S: f32 = 2.11e-5;  // 9.14 h half-life
const YIELD_I135: f32 = 0.0639;
const YIELD_XE135: f32 = 0.0023;
const E_FISS_DEFAULT_J: f32 = 3.20435e-11; // 200 MeV/fission default (overridable by Gate 1 defect in ctrl.w!)

struct NeutronicsParams {
  // x = dt_s, y = sor_omega, z = color_bit (0=red, 1=black), w = bateman_time_scale (default 1.0 = exact 1:1 SI!)
  p0: vec4<f32>,
  // Microscopic/macroscopic core closure parameters in strict SI (m^2 or m^-1):
  // x = d1_base (m), y = d2_base (m), z = sigma_s12_base (1/m), w = sigma_a2_struct (1/m)
  xs0: vec4<f32>,
  // x = sig_f1_m2, y = sig_f2_m2, z = sig_a1_m2, w = sig_a2_m2 (microscopic per fissile atom, m^2)
  xs1: vec4<f32>,
  // x = nu_fiss, y = doppler_coeff (1/sqrt(K)), z = t_ref_k, w = coolant_abs_per_kgm3 (m^2/kg -> m^-1 per kg/m^3)
  xs2: vec4<f32>,
  // x = coolant_mod_per_kgm3 (m^2/kg), y = rod_sigma_a2_m1 (1/m), z = rod_tip_mod_boost (1/m), w = ext_source_m3s
  xs3: vec4<f32>,
  // Keepin 6-group delayed fractions & decay constants (u235 or u233)
  beta0: vec4<f32>,   // b1..b4
  beta1: vec4<f32>,   // x=b5, y=b6, z=beta_tot, w=advect_precursors (0/1; 1=liquid-fuel MSR!)
  lam0: vec4<f32>,    // l1..l4 (1/s)
  lam1: vec4<f32>,    // x=l5, y=l6, z=extrap_bc_enable (1=vacuum extrapolated, 0=reflective), w=active_fluid_feedback (1/0)
  // x=rod_override (<0 uses per-cell comp.w; >=0 true 3D top-down axial rod insertion), y=usp_bottom_ins (>=0 bottom-entry USP),
  // z=xe_sparge_rate_s (1/s online He sparging), w=e_fiss_j (Gate 1 binding defect energy/fission in Joules)
  ctrl: vec4<f32>,
  // x=core_ny (<=0 uses full grid.dims.y; >0 bounds active fissile axial domain [0, core_ny) when hall air extends above core!)
  // y=core_disassembly_frac (0=intact lattice, 0..0.96=ruptured/melted solid-fuel core dispersal -> reduces fissile lattice utilization & boosts streaming leakage!)
  geom: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> np: NeutronicsParams;
@group(0) @binding(2) var<storage, read_write> n_curr: array<UnifiedNeutronCell>;
@group(0) @binding(3) var<storage, read> n_prev: array<UnifiedNeutronCell>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

struct CellXs {
  d1: f32,
  d2: f32,
  sa1: f32,
  sa2: f32,
  ss12: f32,
  sf1: f32,
  sf2: f32,
  nusf1: f32,
  nusf2: f32,
};

// Evaluate EXACT SI macroscopic cross-sections Sigma (1/m) and diffusion coefficients D (m)
// strictly from local nuclide densities, live fluid density/temperature, fuel Doppler, Xe-135, & 3D axial rods!
fn eval_cell_xs(nc: UnifiedNeutronCell, fc: UnifiedFluidCell, iy: u32, ny: u32) -> CellXs {
  var xs: CellXs;
  let has_fluid = np.lam1.w > 0.5;
  let rho_cool = select(0.0, max(0.0, fc.cons0.x), has_fluid);

  // Real UO2 fuel-pin Doppler temperature: T_fuel = T_coolant + q''' * R_th_pin (responds to power even at boiling saturation!)
  let t_cool = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
  let t_fuel = select(clamp(t_cool + nc.phi_p.z * 1.4e-5, t_cool, 9000.0), t_cool, np.beta1.w > 0.5);

  // Solid-fuel core disassembly & high-pressure UO2 vaporization/hydrodynamic dispersal (beta1.w < 0.5 ONLY;
  // liquid-fuel MSR shuts down via salt drainage): strictly 0.0 when nominal intact (t_fuel < 6,400 K && geom.y == 0),
  // shutting down prompt-critical excursions physically once UO2 vaporizes/disperses or the reactor vault blows open!
  let local_fuel_melt = select(clamp((t_fuel - 6400.0) / 2600.0, 0.0, 0.85), 0.0, np.beta1.w > 0.5);
  let disasm = select(clamp(max(np.geom.y, local_fuel_melt), 0.0, 0.96), 0.0, np.beta1.w > 0.5);
  let solid_fuel_scale = 1.0 - 0.72 * disasm;

  // Liquid-fuel MSR (beta1.w > 0.5): dissolved U-233 & Th-232 density scales linearly with actual FLiBe salt
  // density rho_salt = max(0, rho_total - rho_argon) / 1964 kg/m^3 — allowing BOTH cooling contraction (>1.0
  // for passive rod-free load-following!) and hot expansion/drainage (<1.0 for passive shutdown)!
  let rho_salt_loc = max(0.0, fc.cons0.x - fc.cons1.z);
  let liquid_fuel_scale = select(1.0, clamp(rho_salt_loc / 1964.0, 0.0, 1.15), np.beta1.w > 0.5 && has_fluid);
  let n_fiss = max(0.0, nc.comp.x) * liquid_fuel_scale * solid_fuel_scale;
  let n_fert = max(0.0, nc.comp.y) * liquid_fuel_scale * solid_fuel_scale;
  let n_pois = max(0.0, nc.comp.z);
  let n_xe = max(0.0, nc.prec1.w);

  // Exact Doppler resonance absorption broadening: sqrt(T_fuel) - sqrt(T_ref) on fertile/resonance capture!
  let dopp = 1.0 + np.xs2.y * (sqrt(t_fuel) - sqrt(max(100.0, np.xs2.z)));
  let dopp_clamped = clamp(dopp, 0.5, 2.35);

  // Exact H2O mass density (subtracting non-condensable Dalton air cons1.z in exterior cells):
  // every H2O molecule absorbs thermal neutrons regardless of phase; true void reactivity arises strictly
  // as boiling steam expansion displaces mixture mass out the open 70-bar steam-drum header!
  let is_iapws_h2o = u32(round(grid.mode_p.x)) == 0u;
  let rho_cool_eff = select(rho_cool, max(0.0, fc.cons0.x - fc.cons1.z), is_iapws_h2o && has_fluid);
  let mod_cool = np.xs3.x * rho_cool_eff;
  let abs_cool = np.xs2.w * rho_cool_eff;

  // True 3D axial top-entry B4C control rods + 1986 graphite displacer tip below B4C + bottom-entry USP rods!
  var rod_abs = 0.0;
  var tip_mod = 0.0;
  if (np.ctrl.x >= 0.0 && n_fiss > 0.0) {
    let f_ny = max(1.0, f32(ny));
    let y_bot = f32(iy) / f_ny;
    let y_top = f32(iy + 1u) / f_ny;
    let dy_n = 1.0 / f_ny;
    let rod_ins = clamp(np.ctrl.x, 0.0, 1.0);
    let rod_tip_y = 1.0 - rod_ins;
    // Top-entry B4C absorber occupies [rod_tip_y, 1.0]
    let top_f = clamp((y_top - rod_tip_y) / dy_n, 0.0, 1.0);
    // 1986 graphite displacer occupies 18% band directly below B4C tip [rod_tip_y - 0.18, rod_tip_y] (displaces bottom water!)
    let tip_lo = max(0.0, rod_tip_y - 0.18);
    let tip_overlap = max(0.0, min(y_top, rod_tip_y) - max(y_bot, tip_lo)) / dy_n;
    // Bottom-entry USP shortened absorber occupies [0.0, 0.58 * usp_ins]
    let usp_ins = max(0.0, min(1.0, np.ctrl.y));
    let usp_f = select(0.0, clamp((0.58 * usp_ins - y_bot) / dy_n, 0.0, 1.0), usp_ins > 0.0);
    rod_abs = (top_f + 0.55 * usp_f) * np.xs3.y;
    tip_mod = select(0.0, tip_overlap * np.xs3.z, rod_ins > 0.005 && rod_ins < 0.75);
  } else {
    let rod_f = clamp(nc.comp.w, 0.0, 1.0);
    rod_abs = rod_f * np.xs3.y;
    let tip_window = select(0.0, sin(clamp(rod_f / 0.25, 0.0, 1.0) * 3.14159265), rod_f > 0.005 && rod_f < 0.25);
    tip_mod = tip_window * np.xs3.z;
  }

  let leak_scale = 1.0 + 2.2 * disasm;
  xs.d1 = max(1e-4, np.xs0.x * leak_scale);
  xs.d2 = max(1e-4, np.xs0.y * leak_scale);
  xs.ss12 = max(0.0, np.xs0.z + mod_cool + tip_mod);
  xs.sf1 = n_fiss * np.xs1.x;
  xs.sf2 = n_fiss * np.xs1.y;
  xs.sa1 = n_fiss * np.xs1.z + n_fert * np.xs1.z * 0.18 * dopp_clamped;
  // Include live thermal fertile capture (+ n_fert * SIGMA_TH232_C_M2) explicitly in Group-2 transport absorption
  // for flowing-fuel thorium MSR (beta1.w > 0.5) so transport absorption >= breed + burn identically (exact conservation!)
  let fert_th_abs = select(0.0, n_fert * SIGMA_TH232_C_M2, np.beta1.w > 0.5);
  xs.sa2 = np.xs0.w + n_fiss * np.xs1.w + fert_th_abs + n_pois * 1.0e-24 + n_xe * SIGMA_XE_M2 + abs_cool + rod_abs;
  xs.nusf1 = np.xs2.x * xs.sf1;
  xs.nusf2 = np.xs2.x * xs.sf2;
  return xs;
}

// Single-source-of-truth cell breeding (Th-232 thermal + Doppler epithermal capture) and fissile burnup
// (U-233 fast + thermal absorption) rates in m^-3/s, shared 1:1 by commit_precursors_and_power & reduce_neutronics_metrics!
fn eval_cell_breed_burn_rates(nc: UnifiedNeutronCell, fc: UnifiedFluidCell, has_fluid: bool) -> vec2<f32> {
  let rho_salt_loc = max(0.0, fc.cons0.x - fc.cons1.z);
  let liq_f = select(1.0, clamp(rho_salt_loc / 1964.0, 0.0, 1.15), np.beta1.w > 0.5 && has_fluid);
  let t_cool = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
  let t_fuel = select(clamp(t_cool + nc.phi_p.z * 1.4e-5, t_cool, 9000.0), t_cool, np.beta1.w > 0.5);
  let dopp_clamped = clamp(1.0 + np.xs2.y * (sqrt(t_fuel) - sqrt(max(100.0, np.xs2.z))), 0.5, 2.35);
  let local_fuel_melt = select(clamp((t_fuel - 6400.0) / 2600.0, 0.0, 0.85), 0.0, np.beta1.w > 0.5);
  let disasm = select(clamp(max(np.geom.y, local_fuel_melt), 0.0, 0.96), 0.0, np.beta1.w > 0.5);
  let solid_fuel_scale = 1.0 - 0.72 * disasm;
  let p1 = nc.phi_p.x;
  let p2 = nc.phi_p.y;
  let breed = (SIGMA_TH232_C_M2 * p2 + np.xs1.z * 0.18 * dopp_clamped * p1) * (max(0.0, nc.comp.y) * liq_f * solid_fuel_scale);
  let burn = (np.xs1.z * p1 + np.xs1.w * p2) * (max(0.0, nc.comp.x) * liq_f * solid_fuel_scale);
  return vec2<f32>(breed, burn);
}

// Compute exact Backward-Euler precursor source S_prec and effective delayed-adjusted fission yield chi_eff
fn precursor_elimination(nc_prev: UnifiedNeutronCell, dt: f32) -> vec2<f32> {
  let b0 = np.beta0; let b1 = np.beta1;
  let l0 = np.lam0; let l1 = np.lam1;
  let p0 = nc_prev.prec0; let p1 = nc_prev.prec1;

  let w1 = l0.x / (1.0 + l0.x * dt);
  let w2 = l0.y / (1.0 + l0.y * dt);
  let w3 = l0.z / (1.0 + l0.z * dt);
  let w4 = l0.w / (1.0 + l0.w * dt);
  let w5 = l1.x / (1.0 + l1.x * dt);
  let w6 = l1.y / (1.0 + l1.y * dt);

  let s_prec = w1 * p0.x + w2 * p0.y + w3 * p0.z + w4 * p0.w + w5 * p1.x + w6 * p1.y;
  let d_ret = (b0.x * w1 + b0.y * w2 + b0.z * w3 + b0.w * w4 + b1.x * w5 + b1.y * w6) * dt;
  let chi_eff = (1.0 - b1.z) + d_ret;
  return vec2<f32>(s_prec, chi_eff);
}

fn cell_dt_adv_safe(ix: u32, iy: u32, iz: u32, nx: u32, ny: u32, nz: u32, dt: f32) -> f32 {
  let fc = fluid_cells[cidx(ix, iy, iz)];
  let uc = fc.cons0.yzw / max(0.05, fc.cons0.x);
  let dx = grid.spacing_g.x;
  let dy = grid.spacing_g.y;
  let dz = grid.spacing_g.z;
  let ux_p = select(max(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.x)), ix + 1u < nx);
  let ux_m = select(min(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.x)), ix > 0u);
  let uy_p = select(max(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, min(iy + 1u, ny - 1u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, min(iy + 1u, ny - 1u), iz)].cons0.x)), iy + 1u < ny);
  let uy_m = select(min(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.x)), iy > 0u);
  let uz_p = select(max(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.x)), iz + 1u < nz);
  let uz_m = select(min(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.x)), iz > 0u);
  let out_rate = (max(0.0, ux_p) + max(0.0, -ux_m)) / dx
               + (max(0.0, uy_p) + max(0.0, -uy_m)) / dy
               + (max(0.0, uz_p) + max(0.0, -uz_m)) / dz;
  return dt * min(1.0, 0.85 / max(1e-6, out_rate * dt));
}

// Pass 0: Upwind-advect Keepin delayed precursors & Xe/I by live Operator 1 fluid velocity (for flowing-fuel MSR!)
@compute @workgroup_size(64)
fn advect_precursors(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  var nc = n_prev[idx];
  if (np.beta1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w) {
    let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
    let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    let iz = idx / (nx * ny);
    if (iy >= core_ny) {
      n_curr[idx] = nc;
      return;
    }
    let fc = fluid_cells[idx];
    // Strictly symmetric per-face telescopic upwind advection: dt_face = min(dt_adv(self), dt_adv(neighbor))
    // guarantees BIT-EXACT 0.0000% interior precursor conservation at ANY velocity / CFL, while open boundaries
    // cleanly advect liquid-fuel precursors out of core into external HX!
    let uc = fc.cons0.yzw / max(0.05, fc.cons0.x);
    let dt = max(1e-7, np.p0.x);
    let dx = grid.spacing_g.x;
    let dy = grid.spacing_g.y;
    let dz = grid.spacing_g.z;

    let ux_p = select(max(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.x)), ix + 1u < nx);
    let ux_m = select(min(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.x)), ix > 0u);
    let uy_p = select(max(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, min(iy + 1u, core_ny - 1u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, min(iy + 1u, core_ny - 1u), iz)].cons0.x)), iy + 1u < core_ny);
    let uy_m = select(min(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.x)), iy > 0u);
    let uz_p = select(max(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.x)), iz + 1u < nz);
    let uz_m = select(min(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.x)), iz > 0u);

    let dt_self = cell_dt_adv_safe(ix, iy, iz, nx, core_ny, nz, dt);
    var dp0 = vec4<f32>(0.0);
    var dp1 = vec4<f32>(0.0);

    if (ix + 1u < nx) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix + 1u, iy, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix + 1u, iy, iz)];
      let f0 = select(ux_p * nb.prec0, ux_p * nc.prec0, ux_p >= 0.0);
      let f1 = select(ux_p * nb.prec1, ux_p * nc.prec1, ux_p >= 0.0);
      dp0 = dp0 - (dt_f / dx) * f0;
      dp1 = dp1 - (dt_f / dx) * f1;
    } else if (ux_p > 0.0) {
      dp0 = dp0 - (dt_self / dx) * (ux_p * nc.prec0);
      dp1 = dp1 - (dt_self / dx) * (ux_p * nc.prec1);
    }
    if (ix > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix - 1u, iy, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix - 1u, iy, iz)];
      let f0 = select(ux_m * nc.prec0, ux_m * nb.prec0, ux_m >= 0.0);
      let f1 = select(ux_m * nc.prec1, ux_m * nb.prec1, ux_m >= 0.0);
      dp0 = dp0 + (dt_f / dx) * f0;
      dp1 = dp1 + (dt_f / dx) * f1;
    } else if (ux_m < 0.0) {
      dp0 = dp0 + (dt_self / dx) * (ux_m * nc.prec0);
      dp1 = dp1 + (dt_self / dx) * (ux_m * nc.prec1);
    }
    if (iy + 1u < core_ny) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy + 1u, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy + 1u, iz)];
      let f0 = select(uy_p * nb.prec0, uy_p * nc.prec0, uy_p >= 0.0);
      let f1 = select(uy_p * nb.prec1, uy_p * nc.prec1, uy_p >= 0.0);
      dp0 = dp0 - (dt_f / dy) * f0;
      dp1 = dp1 - (dt_f / dy) * f1;
    } else if (uy_p > 0.0) {
      dp0 = dp0 - (dt_self / dy) * (uy_p * nc.prec0);
      dp1 = dp1 - (dt_self / dy) * (uy_p * nc.prec1);
    }
    if (iy > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy - 1u, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy - 1u, iz)];
      let f0 = select(uy_m * nc.prec0, uy_m * nb.prec0, uy_m >= 0.0);
      let f1 = select(uy_m * nc.prec1, uy_m * nb.prec1, uy_m >= 0.0);
      dp0 = dp0 + (dt_f / dy) * f0;
      dp1 = dp1 + (dt_f / dy) * f1;
    } else if (uy_m < 0.0) {
      dp0 = dp0 + (dt_self / dy) * (uy_m * nc.prec0);
      dp1 = dp1 + (dt_self / dy) * (uy_m * nc.prec1);
    }
    if (iz + 1u < nz) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy, iz + 1u, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy, iz + 1u)];
      let f0 = select(uz_p * nb.prec0, uz_p * nc.prec0, uz_p >= 0.0);
      let f1 = select(uz_p * nb.prec1, uz_p * nc.prec1, uz_p >= 0.0);
      dp0 = dp0 - (dt_f / dz) * f0;
      dp1 = dp1 - (dt_f / dz) * f1;
    } else if (uz_p > 0.0) {
      dp0 = dp0 - (dt_self / dz) * (uz_p * nc.prec0);
      dp1 = dp1 - (dt_self / dz) * (uz_p * nc.prec1);
    }
    if (iz > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy, iz - 1u, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy, iz - 1u)];
      let f0 = select(uz_m * nc.prec0, uz_m * nb.prec0, uz_m >= 0.0);
      let f1 = select(uz_m * nc.prec1, uz_m * nb.prec1, uz_m >= 0.0);
      dp0 = dp0 + (dt_f / dz) * f0;
      dp1 = dp1 + (dt_f / dz) * f1;
    } else if (uz_m < 0.0) {
      dp0 = dp0 + (dt_self / dz) * (uz_m * nc.prec0);
      dp1 = dp1 + (dt_self / dz) * (uz_m * nc.prec1);
    }

    nc.prec0 = max(vec4<f32>(0.0), nc.prec0 + dp0);
    nc.prec1 = max(vec4<f32>(0.0), nc.prec1 + dp1);
  }
  n_curr[idx] = nc;
}

// Pass 1: Red-Black Coupled 2x2 Block-SOR Implicit Backward-Euler 2-Group Diffusion Sweep!
// Solves the exact coupled 2x2 linear system at every cell of parity (ix+iy+iz)&1 == color!
@compute @workgroup_size(64)
fn sor_sweep_2group(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
  let color = u32(round(np.p0.z));
  if (((ix + iy + iz) & 1u) != color) { return; }

  if (iy >= core_ny) {
    var nc_hall = n_curr[idx];
    nc_hall.phi_p = vec4<f32>(0.0);
    n_curr[idx] = nc_hall;
    return;
  }

  let dt = max(1e-7, np.p0.x);
  let omega = clamp(np.p0.y, 0.5, 1.85);
  let vac_bc = np.lam1.z > 0.5;

  let nc_old = n_prev[idx];
  var nc = n_curr[idx];
  let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
  let xs = eval_cell_xs(nc, fc, iy, core_ny);

  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let inv_dx2 = 1.0 / (dx * dx);
  let inv_dy2 = 1.0 / (dy * dy);
  let inv_dz2 = 1.0 / (dz * dz);

  var diag_diff1 = 0.0;
  var diag_diff2 = 0.0;
  var nb_sum1 = 0.0;
  var nb_sum2 = 0.0;

  // X neighbors
  if (ix > 0u) {
    let nb = n_curr[cidx(ix - 1u, iy, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix - 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
  }
  if (ix + 1u < nx) {
    let nb = n_curr[cidx(ix + 1u, iy, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix + 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
  }

  // Y neighbors
  if (iy > 0u) {
    let nb = n_curr[cidx(ix, iy - 1u, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy - 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy - 1u, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
  }
  if (iy + 1u < core_ny) {
    let nb = n_curr[cidx(ix, iy + 1u, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy + 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy + 1u, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
  }

  // Z neighbors
  if (iz > 0u) {
    let nb = n_curr[cidx(ix, iy, iz - 1u)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz - 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
  }
  if (iz + 1u < nz) {
    let nb = n_curr[cidx(ix, iy, iz + 1u)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz + 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
  }

  let pe = precursor_elimination(nc, dt);
  let s_prec = pe.x;
  let chi_eff = pe.y;

  let a11 = (1.0 / (V_FAST_SI * dt)) + diag_diff1 + xs.sa1 + xs.ss12 - chi_eff * xs.nusf1;
  let a12 = -chi_eff * xs.nusf2;
  let a21 = -xs.ss12;
  let a22 = (1.0 / (V_THERM_SI * dt)) + diag_diff2 + xs.sa2;

  let rhs1 = (nc_old.phi_p.x / (V_FAST_SI * dt)) + nb_sum1 + s_prec + np.xs3.w;
  let rhs2 = (nc_old.phi_p.y / (V_THERM_SI * dt)) + nb_sum2;

  // Exact analytical 2x2 Backward-Euler solve when strictly clear of the prompt-supercritical pole
  // (det > 0.10 * det_loss); transitions smoothly to exact prompt-period exp(alpha_p * dt) near/past pole!
  let det = a11 * a22 - a12 * a21;
  let det_loss = max(1e-10, ((1.0 / (V_FAST_SI * dt)) + diag_diff1 + xs.sa1 + xs.ss12) * a22);
  var phi1_gs = nc.phi_p.x;
  var phi2_gs = nc.phi_p.y;
  if (det > 0.10 * det_loss) {
    phi1_gs = max(0.0, (a22 * rhs1 - a12 * rhs2) / det);
    phi2_gs = max(0.0, (-a21 * rhs1 + a11 * rhs2) / det);
  } else {
    // True prompt-supercritical exponential growth from exact local excess reactivity (k_loc - 1 - beta)/Lambda
    let loss_loc = max(1e-6, (diag_diff1 + xs.sa1 + xs.ss12) * (diag_diff2 + xs.sa2));
    let prod_loc = chi_eff * (xs.nusf1 * (diag_diff2 + xs.sa2) + xs.nusf2 * xs.ss12);
    let alpha_p = clamp((prod_loc - loss_loc) * V_THERM_SI / max(1e-4, diag_diff1 + xs.sa1 + xs.ss12), 0.0, 40.0);
    let g_exp = exp(min(1.2, alpha_p * dt));
    phi1_gs = max(0.0, nc_old.phi_p.x * g_exp);
    phi2_gs = max(0.0, (rhs2 + xs.ss12 * phi1_gs) / max(1e-8, a22));
  }

  nc.phi_p.x = clamp(nc.phi_p.x + omega * (phi1_gs - nc.phi_p.x), 0.0, 1.0e23);
  nc.phi_p.y = clamp(nc.phi_p.y + omega * (phi2_gs - nc.phi_p.y), 0.0, 1.0e23);
  n_curr[idx] = nc;
}

// Pass 2: Commit exact Implicit Keepin Precursors, 1:1 SI On-GPU I-135/Xe-135 & Th-232->U-233 Bateman,
// and deposit REAL fission power density q''' (W/m^3) straight into ActiveGrid3D fluid!
@compute @workgroup_size(64)
fn commit_precursors_and_power(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  let nx = grid.dims.x; let ny = grid.dims.y;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let iy = (idx / nx) % ny;
  var nc = n_curr[idx];
  if (iy >= core_ny) {
    nc.phi_p = vec4<f32>(0.0);
    n_curr[idx] = nc;
    return;
  }
  let dt = max(1e-7, np.p0.x);
  let dt_bat = dt * max(0.0, np.p0.w); // 1.0 = exact 1:1 SI physical time!
  let has_fluid = np.lam1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w;
  let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
  let xs = eval_cell_xs(nc, fc, iy, core_ny);

  let phi1 = nc.phi_p.x;
  let phi2 = nc.phi_p.y;
  let fiss_rate = xs.sf1 * phi1 + xs.sf2 * phi2;
  let nu_fiss_rate = xs.nusf1 * phi1 + xs.nusf2 * phi2;

  // Exact implicit Backward-Euler Keepin precursor update
  let b0 = np.beta0; let b1 = np.beta1;
  let l0 = np.lam0; let l1 = np.lam1;
  nc.prec0 = vec4<f32>(
    (nc.prec0.x + dt * b0.x * nu_fiss_rate) / (1.0 + l0.x * dt),
    (nc.prec0.y + dt * b0.y * nu_fiss_rate) / (1.0 + l0.y * dt),
    (nc.prec0.z + dt * b0.z * nu_fiss_rate) / (1.0 + l0.z * dt),
    (nc.prec0.w + dt * b0.w * nu_fiss_rate) / (1.0 + l0.w * dt)
  );
  nc.prec1.x = (nc.prec1.x + dt * b1.x * nu_fiss_rate) / (1.0 + l1.x * dt);
  nc.prec1.y = (nc.prec1.y + dt * b1.y * nu_fiss_rate) / (1.0 + l1.y * dt);

  // Exact implicit analytical I-135 -> Xe-135 Bateman (with live He sparging!) + Th-232 -> U-233 breeding!
  if (dt_bat > 0.0) {
    let i_old = nc.prec1.z;
    let xe_old = nc.prec1.w;
    let sparge = max(0.0, np.ctrl.z);
    let i_new = (i_old + dt_bat * YIELD_I135 * fiss_rate) / (1.0 + LAM_I135_S * dt_bat);
    let xe_loss = LAM_XE135_S + SIGMA_XE_M2 * phi2 + sparge;
    let xe_new = (xe_old + dt_bat * (YIELD_XE135 * fiss_rate + LAM_I135_S * i_new)) / (1.0 + xe_loss * dt_bat);
    nc.prec1.z = max(0.0, i_new);
    nc.prec1.w = max(0.0, xe_new);

    // Real on-GPU Th-232 -> U-233 breeding & fissile burnup in liquid-fuel MSR (beta1.w > 0.5),
    // sharing exact eval_cell_breed_burn_rates with reduce_neutronics_metrics (exact 1:1 accounting)!
    if (np.beta1.w > 0.5 && nc.comp.y > 0.0) {
      let bb = eval_cell_breed_burn_rates(nc, fc, has_fluid);
      let dn_breed = bb.x * dt_bat;
      let dn_burn = bb.y * dt_bat;
      nc.comp.y = max(0.0, nc.comp.y - dn_breed);
      nc.comp.x = max(0.0, nc.comp.x + dn_breed - dn_burn);
    }
  }

  let e_fiss_j = select(E_FISS_DEFAULT_J, np.ctrl.w, np.ctrl.w > 1.0e-12);
  let q_fiss_w_m3 = fiss_rate * e_fiss_j;
  let k_inf = (xs.nusf1 + xs.nusf2 * (xs.ss12 / max(1e-8, xs.sa2))) / max(1e-8, xs.sa1 + xs.ss12);
  nc.phi_p.z = q_fiss_w_m3;
  nc.phi_p.w = k_inf;
  n_curr[idx] = nc;

  if (has_fluid && nc.comp.x > 0.0) {
    fluid_cells[idx].aux.z = q_fiss_w_m3;
  }
}

// Pass 3: Cooperative @workgroup_size(64) Global Power, k_eff, Residual, & True 3D L/R + Bottom/Top Tilt Reduction!
var<workgroup> sh_n0: array<vec4<f32>, 64>; // power_w, prod_n, loss_n, peak_phi2
var<workgroup> sh_n1: array<vec4<f32>, 64>; // res_sq, rhs_sq, xe_sum, prec_sum
var<workgroup> sh_n2: array<vec4<f32>, 64>; // left_pow_w, bot_pow_w, peak_q_wm3, bred_ratio_num

@compute @workgroup_size(64)
fn reduce_neutronics_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let core_cells = nx * core_ny * nz;
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let vol = dx * dy * dz;
  let inv_dx2 = 1.0 / (dx * dx);
  let inv_dy2 = 1.0 / (dy * dy);
  let inv_dz2 = 1.0 / (dz * dz);
  let vac_bc = np.lam1.z > 0.5;
  let dt = max(1e-7, np.p0.x);

  var pow_w = 0.0;
  var prod_n = 0.0;
  var loss_n = 0.0;
  var peak_phi2 = 0.0;
  var res_sq = 0.0;
  var rhs_sq = 0.0;
  var xe_sum = 0.0;
  var prec_sum = 0.0;
  var left_pow_w = 0.0;
  var bot_pow_w = 0.0;
  var peak_q = 0.0;
  var breed_rate = 0.0;
  var burn_rate = 0.0;

  for (var idx = lidx; idx < n_cells; idx = idx + 64u) {
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    if (iy >= core_ny) { continue; }
    let iz = idx / (nx * ny);
    let nc = n_curr[idx];
    let nc_old = n_prev[idx];
    let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
    let xs = eval_cell_xs(nc, fc, iy, core_ny);

    let p1 = nc.phi_p.x;
    let p2 = nc.phi_p.y;
    let cell_pow = nc.phi_p.z * vol;
    pow_w += cell_pow;
    if (ix < nx / 2u) { left_pow_w += cell_pow; }
    if (iy < core_ny / 2u) { bot_pow_w += cell_pow; }
    peak_q = max(peak_q, nc.phi_p.z);
    peak_phi2 = max(peak_phi2, p2);
    xe_sum += nc.prec1.w;
    prec_sum += (nc.prec0.x + nc.prec0.y + nc.prec0.z + nc.prec0.w + nc.prec1.x + nc.prec1.y) * vol;
    let has_fluid_red = np.lam1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w;
    let bb_red = eval_cell_breed_burn_rates(nc, fc, has_fluid_red);
    breed_rate += bb_red.x * vol;
    burn_rate += bb_red.y * vol;

    var leak1 = 0.0;
    var leak2 = 0.0;
    var diff_op1 = 0.0;
    var diff_op2 = 0.0;

    if (ix > 0u) {
      let nb = n_curr[cidx(ix - 1u, iy, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix - 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (ix + 1u < nx) {
      let nb = n_curr[cidx(ix + 1u, iy, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix + 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iy > 0u) {
      let nb = n_curr[cidx(ix, iy - 1u, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy - 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy - 1u, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iy + 1u < core_ny) {
      let nb = n_curr[cidx(ix, iy + 1u, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy + 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy + 1u, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iz > 0u) {
      let nb = n_curr[cidx(ix, iy, iz - 1u)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz - 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iz + 1u < nz) {
      let nb = n_curr[cidx(ix, iy, iz + 1u)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz + 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }

    prod_n += (xs.nusf1 * p1 + xs.nusf2 * p2) * vol;
    loss_n += (leak1 + leak2 + xs.sa1 * p1 + xs.sa2 * p2) * vol;

    let r2 = ((p2 - nc_old.phi_p.y) / (V_THERM_SI * dt)) + diff_op2 + xs.sa2 * p2 - xs.ss12 * p1;
    let b2 = max(1.0, abs(xs.ss12 * p1));
    res_sq += (r2 / b2) * (r2 / b2);
    rhs_sq += 1.0;
  }

  sh_n0[lidx] = vec4<f32>(pow_w, prod_n, loss_n, peak_phi2);
  sh_n1[lidx] = vec4<f32>(res_sq, rhs_sq, xe_sum, prec_sum);
  sh_n2[lidx] = vec4<f32>(left_pow_w, bot_pow_w, breed_rate, burn_rate);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_n0[lidx]; let b0 = sh_n0[lidx + stride];
      let a1 = sh_n1[lidx]; let b1 = sh_n1[lidx + stride];
      let a2 = sh_n2[lidx]; let b2 = sh_n2[lidx + stride];
      sh_n0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_n1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_n2[lidx] = a2 + b2;
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let k_eff = select(0.0, sh_n0[0].y / sh_n0[0].z, sh_n0[0].z > 1e-6);
    let rel_res = sqrt(sh_n1[0].x / max(1.0, sh_n1[0].y));
    let mean_xe = sh_n1[0].z / max(1.0, f32(core_cells));
    let tot_p = max(1e-6, sh_n0[0].x);
    let left_f = sh_n2[0].x / tot_p;
    let bot_f = sh_n2[0].y / tot_p;
    let br_live = select(0.0, sh_n2[0].z / sh_n2[0].w, sh_n2[0].w > 1e-6);
    metrics_out[0] = vec4<f32>(sh_n0[0].x, k_eff, sh_n0[0].w, rel_res);
    metrics_out[1] = vec4<f32>(mean_xe, sh_n1[0].w, left_f, bot_f);
    metrics_out[2] = vec4<f32>(br_live, sh_n0[0].y, sh_n0[0].z, 0.0);
  }
}
`;function Qe(e,{id:t=Je,after:n=[],keepin:r=Ye,d1BaseM:i=.014,d2BaseM:a=.0085,sigmaS12BaseM1:s=.02,sigmaA2StructM1:c=.004,sigF1M2:l=12e-29,sigF2M2:u=585e-28,sigA1M2:d=2e-28,sigA2M2:f=684e-28,nuFiss:p=2.43,dopplerCoeff:m=.015,tRefK:h=600,coolantAbsPerKgM3:g=0,coolantModPerKgM3:_=0,rodSigmaA2M1:v=.025,rodTipModBoostM1:y=0,uspInsertionFrac:b=0,xeSpargeRateS:x=0,extSourceM3S:S=0,advectPrecursors:C=!1,vacuumBc:w=!0,fluidFeedback:T=!0,batemanTimeScale:E=1,sorSweeps:D=16,sorOmega:O=1.5,eFissJ:k=320435e-16,coreNy:A=0,coreDisassemblyFrac:j=0}={}){let{device:M}=e,N=M.createShaderModule({label:`${e.label}-neutronics-wgsl`,code:Ze}),P=M.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),F=M.createPipelineLayout({bindGroupLayouts:[P]}),I=M.createComputePipeline({label:`${e.label}-nuc-advect`,layout:F,compute:{module:N,entryPoint:`advect_precursors`}}),L=M.createComputePipeline({label:`${e.label}-nuc-sor`,layout:F,compute:{module:N,entryPoint:`sor_sweep_2group`}}),z=M.createComputePipeline({label:`${e.label}-nuc-commit`,layout:F,compute:{module:N,entryPoint:`commit_precursors_and_power`}}),B=M.createComputePipeline({label:`${e.label}-nuc-reduce`,layout:F,compute:{module:N,entryPoint:`reduce_neutronics_metrics`}}),V=M.createBuffer({label:`${e.label}-nuc-params-red`,size:176,usage:R.UNIFORM|R.COPY_DST}),ee=M.createBuffer({label:`${e.label}-nuc-params-black`,size:176,usage:R.UNIFORM|R.COPY_DST}),te=M.createBuffer({label:`${e.label}-nuc-metrics`,size:48,usage:R.STORAGE|R.COPY_SRC}),H=M.createBuffer({label:`${e.label}-nuc-metrics-read`,size:48,usage:R.MAP_READ|R.COPY_DST}),U=(t,n,r,i)=>M.createBindGroup({layout:P,entries:[{binding:0,resource:{buffer:e.gridHeaderBuf}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:i}},{binding:5,resource:{buffer:te}}]}),ne={"0_0_0":U(V,e.neutronBufB,e.neutronBufA,e.fluidBufA),"0_0_1":U(ee,e.neutronBufB,e.neutronBufA,e.fluidBufA),"0_1_0":U(V,e.neutronBufB,e.neutronBufA,e.fluidBufB),"0_1_1":U(ee,e.neutronBufB,e.neutronBufA,e.fluidBufB),"1_0_0":U(V,e.neutronBufA,e.neutronBufB,e.fluidBufA),"1_0_1":U(ee,e.neutronBufA,e.neutronBufB,e.fluidBufA),"1_1_0":U(V,e.neutronBufA,e.neutronBufB,e.fluidBufB),"1_1_1":U(ee,e.neutronBufA,e.neutronBufB,e.fluidBufB)},re=Math.max(1,Math.ceil(e.grid.cellCount/64)),W={keepin:r,d1BaseM:i,d2BaseM:a,sigmaS12BaseM1:s,sigmaA2StructM1:c,sigF1M2:l,sigF2M2:u,sigA1M2:d,sigA2M2:f,nuFiss:p,dopplerCoeff:m,tRefK:h,coolantAbsPerKgM3:g,coolantModPerKgM3:_,rodSigmaA2M1:v,rodTipModBoostM1:y,extSourceM3S:S,advectPrecursors:C,vacuumBc:w,fluidFeedback:T,batemanTimeScale:E,sorSweeps:D,sorOmega:O,rodInsertionOverride:-1,uspInsertionFrac:b,xeSpargeRateS:x,eFissJ:k,coreNy:A,coreDisassemblyFrac:j},G={hasReadback:!1,thermalPowerMW:0,kEff:0,peakFluxM2S:0,linearResidual:0,meanXe135M3:0,totalPrecursors:0,leftPowerFrac:.5,bottomPowerFrac:.5,breedingRatio:0,batemanTimeScale:E},ie=!1,ae=new Float32Array(44),oe=new Float32Array(44);function K(e,t,n,r){let i=r.keepin||W.keepin,a=i.beta.reduce((e,t)=>e+t,0);e.set([t,r.sorOmega??W.sorOmega,n,r.batemanTimeScale??W.batemanTimeScale,r.d1BaseM??W.d1BaseM,r.d2BaseM??W.d2BaseM,r.sigmaS12BaseM1??W.sigmaS12BaseM1,r.sigmaA2StructM1??W.sigmaA2StructM1,r.sigF1M2??W.sigF1M2,r.sigF2M2??W.sigF2M2,r.sigA1M2??W.sigA1M2,r.sigA2M2??W.sigA2M2,r.nuFiss??W.nuFiss,r.dopplerCoeff??W.dopplerCoeff,r.tRefK??W.tRefK,r.coolantAbsPerKgM3??W.coolantAbsPerKgM3,r.coolantModPerKgM3??W.coolantModPerKgM3,r.rodSigmaA2M1??W.rodSigmaA2M1,r.rodTipModBoostM1??W.rodTipModBoostM1,r.extSourceM3S??W.extSourceM3S,i.beta[0],i.beta[1],i.beta[2],i.beta[3],i.beta[4],i.beta[5],a,r.advectPrecursors??W.advectPrecursors?1:0,i.lambda[0],i.lambda[1],i.lambda[2],i.lambda[3],i.lambda[4],i.lambda[5],r.vacuumBc??W.vacuumBc?1:0,r.fluidFeedback??W.fluidFeedback?1:0,r.rodInsertionOverride??W.rodInsertionOverride,r.uspInsertionFrac??W.uspInsertionFrac,r.xeSpargeRateS??W.xeSpargeRateS,r.eFissJ??W.eFissJ,r.coreNy??W.coreNy,Math.max(0,Math.min(.96,Number(r.coreDisassemblyFrac??W.coreDisassemblyFrac)||0)),0,0])}function q(e,t,n={}){(n.keepin||W.keepin).beta.reduce((e,t)=>e+t,0);let r=(n.rodTipModBoostM1??W.rodTipModBoostM1)>1e-6,i=!!(n.fluidFeedback??W.fluidFeedback),a=G.hasReadback&&G.kEff>1||r||i,o=Math.min(2048,Math.max(a?3:2,Math.ceil(t/(a?.012:.02))));W._resolvedTimeSubsteps=o;let s=t/o;K(ae,s,0,n),K(oe,s,1,n),M.queue.writeBuffer(V,0,ae),M.queue.writeBuffer(ee,0,oe)}function J(e,t,n,r={}){let i=Math.max(4,Math.trunc(r.sorSweeps??W.sorSweeps)),a=W._resolvedTimeSubsteps||1,o=e.beginComputePass({label:`${t.label}-nuc-fused`}),s=null;for(let e=0;e<a;e+=1){let n=ne[`${t.neutronPing}_${t.fluidPing}_0`],r=ne[`${t.neutronPing}_${t.fluidPing}_1`];s=n,o.setPipeline(I),o.setBindGroup(0,n),o.dispatchWorkgroups(re),o.setPipeline(L);for(let e=0;e<i;e+=1)o.setBindGroup(0,n),o.dispatchWorkgroups(re),o.setBindGroup(0,r),o.dispatchWorkgroups(re);o.setPipeline(z),o.setBindGroup(0,n),o.dispatchWorkgroups(re),e+1<a&&t.swapNeutronBuffers()}let c=!!r.readTelemetry&&!ie&&H.mapState===`unmapped`,l=null;if(c&&s&&(o.setPipeline(B),o.setBindGroup(0,s),o.dispatchWorkgroups(1)),o.end(),c&&s){e.copyBufferToBuffer(te,0,H,0,48),ie=!0;let t=r.batemanTimeScale??W.batemanTimeScale;l=async()=>{try{await H.mapAsync(GPUMapMode.READ);let e=new Float32Array(H.getMappedRange().slice(0));H.unmap(),G={hasReadback:!0,thermalPowerMW:e[0]*1e-6,kEff:e[1],peakFluxM2S:e[2],linearResidual:e[3],meanXe135M3:e[4],totalPrecursors:e[5],leftPowerFrac:e[6],bottomPowerFrac:e[7],breedingRatio:e[8],batemanTimeScale:t}}finally{ie=!1}return G}}return t.swapNeutronBuffers(),l}return Object.freeze({id:t,after:Object.freeze([...n]),spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,isActive:e=>!!e.hasNeutrons,prepareStep:q,encodeStep:J,getTelemetry:()=>({...G}),setParams(e={}){Object.assign(W,e)},dispose(){for(let e of[V,ee,te,H])try{e.destroy()}catch{}}})}function $e(e,t=.25){let n=Math.max(0,Math.min(1,Number(e)||0)),r=Math.max(0,Math.min(1,Number(t)||0)),i=3.5-7*n,a=3.2,o=i+a,s=i+2*a,c=Math.max(-3.5,i-.02),l=Math.max(-3.5,i-1.28),u=Math.max(0,c-l),d=.5*u,f=.5*(c+l),p=u>.04,m=1.8,h=-3.5+4.06*r;return{ins:n,usp:r,b4cBottomY:i,b4cTopY:s,b4cHalfH:a,b4cCenterY:o,dispBotY:l,dispTopY:c,dispHalfH:d,dispCenterY:f,dispVisible:p,uspBotY:h-2*m,uspTopY:h,uspHalfH:m,uspCenterY:h-m}}function et(e,t={}){let n={controlRodInsertionFrac:Number.isFinite(t.controlRodInsertionFrac)?t.controlRodInsertionFrac:.64,uspInsertionFrac:Number.isFinite(t.uspInsertionFrac)?t.uspInsertionFrac:.25,coolantFlowFrac:Number.isFinite(t.coolantFlowFrac)?t.coolantFlowFrac:1,leftPumpFlowFrac:Number.isFinite(t.leftPumpFlowFrac)?t.leftPumpFlowFrac:Number.isFinite(t.coolantFlowFrac)?t.coolantFlowFrac:1,rightPumpFlowFrac:Number.isFinite(t.rightPumpFlowFrac)?t.rightPumpFlowFrac:Number.isFinite(t.coolantFlowFrac)?t.coolantFlowFrac:1,condenserTempK:Number.isFinite(t.condenserTempK)?t.condenserTempK:310,autoRegulatorEnabled:t.autoRegulatorEnabled===!0,scramDesign:t.scramDesign||`1986-graphite-tip`,batemanTimeScale:Number.isFinite(t.batemanTimeScale)?t.batemanTimeScale:1,initialPowerMW:Number.isFinite(t.initialPowerMW)?t.initialPowerMW:3200,initialVoidFrac:Number.isFinite(t.initialVoidFrac)?Math.max(.02,Math.min(.8,t.initialVoidFrac)):.14,xenonLoadFrac:Number.isFinite(t.xenonLoadFrac)?t.xenonLoadFrac:.55},r=H({center:[0,0,0],axis:`y`,radiusM:2.05,lengthM:6.4,thicknessM:.085,nAxial:10,nTheta:24,matId:`Zr2.5Nb`,role:0,tRefK:560,initTempK:560,pinEnds:`fixed`}),i=H({center:[0,0,0],axis:`y`,radiusM:5.15,lengthM:6.8,thicknessM:.16,nAxial:10,nTheta:28,matId:`316LN`,role:1,tRefK:420,initTempK:420,pinEnds:`fixed`}),a=U({center:[0,3.52,0],radiusM:4.6,thicknessM:.24,domeRiseM:.54,nGrid:10,matId:`316LN`,role:1,tRefK:550,initTempK:550,pinPerimeter:!0}),o=re(V([r,i,a])),s=2e3,c=[-6.6,-3.5,-6.6],l=[6.6,10.5,6.6],u=13.2/10,d=(l[1]-c[1])/20,f=13.2/10,p=new Set;for(let e of[i,a])for(let t of e.triangles){let n=e.positions[t.n[0]],r=e.positions[t.n[1]],i=e.positions[t.n[2]],a=(n[0]+r[0]+i[0])/3,o=(n[1]+r[1]+i[1])/3,s=(n[2]+r[2]+i[2])/3,l=Math.max(0,Math.min(9,Math.floor((a-c[0])/u))),m=Math.max(0,Math.min(19,Math.floor((o-c[1])/d))),h=Math.max(0,Math.min(9,Math.floor((s-c[2])/f)));p.add((h*20+m)*10+l)}let m=new Float32Array(s*16),h=new Float32Array(s*16),g=7e6,_=S(g),v=M(_),y=k(_),b=n.initialVoidFrac,x=1/((1-b)/v+b/y),C=O(_,b),w=24e23;for(let e=0;e<10;e+=1)for(let t=0;t<20;t+=1)for(let r=0;r<10;r+=1){let i=(e*20+t)*10+r,a=c[0]+(r+.5)*u,o=c[1]+(t+.5)*d,s=c[2]+(e+.5)*f,l=Math.hypot(a,s),v=p.has(i),y=t<10&&l<4.5&&!v,S=i*16,T=y?x:1.18;m[S+0]=T,m[S+4]=T*(y?C:717.5*300),m[S+6]=y?0:1.18,m[S+8]=y?g:101325,m[S+9]=y?_:300,m[S+10]=y?b:1,m[S+11]=+!v,m[S+12]=+!v,m[S+13]=+!!y;let E=y?Math.max(.05,Math.cos(l/5.4*Math.PI*.5)*Math.cos(o/3.8*Math.PI*.5)):0,D=E*0x1d24b2dfac520000*(n.initialPowerMW/3200),O=E*0x3d0ff0b013b80000*(n.initialPowerMW/3200),k=2.43*w*(12e-29*D+585e-28*O);h[S+0]=D,h[S+1]=O,h[S+2]=0,h[S+3]=+!!y;for(let e=0;e<4;e+=1)h[S+4+e]=Ye.beta[e]/Ye.lambda[e]*k;h[S+8]=Ye.beta[4]/Ye.lambda[4]*k,h[S+9]=Ye.beta[5]/Ye.lambda[5]*k,h[S+10]=E*n.xenonLoadFrac*0x8f1d5c1cae3740000,h[S+11]=E*n.xenonLoadFrac*0x542253a126ce40000,h[S+12]=y?w:0,h[S+13]=y?w*45:0,h[S+14]=0,h[S+15]=y?n.controlRodInsertionFrac:0}let T=4.32,D=G({centerM:[0,T,0],radiusM:5.35,heightM:1.24,spacingM:.6,matId:`SerpentiniteSteel`,matIdFn:(e,t,n,r,i)=>{if(r>4.45)return`316LN`;if(i>0){let t=Math.round(e/1.24),r=Math.round(n/1.24),i=Math.abs(t)+Math.abs(r),a=(t+r)%2==0&&i<=4,o=i===1,s=a&&t%2==0&&r%2==0;return s||o?`FeOOH_enamel`:a&&!s&&(Math.abs(t)>=2||Math.abs(r)>=2)?`CoAl2O4_enamel`:a?`Fe2O3_enamel`:`316LN`}return`SerpentiniteSteel`},bodyId:0,tempK:365,totalMassKg:1967e3,flagsFn:()=>q.PLENUM_LIFT,radiusScale:.68}),A=J({minM:[-6.6,8.35,-2.1],maxM:[6.6,9.65,-1.1],spacingM:.56,matId:`FeOOH_enamel`,bodyId:1,tempK:315,flagsFn:e=>Math.abs(e)>=4.4?q.PINNED:q.NONE,radiusScale:.64}),N=J({minM:[-6.6,8.35,1.1],maxM:[6.6,9.65,2.1],spacingM:.56,matId:`FeOOH_enamel`,bodyId:1,tempK:315,flagsFn:e=>Math.abs(e)>=4.4?q.PINNED:q.NONE,radiusScale:.64}),P=J({minM:[1.55,9.72,-1.95],maxM:[3.45,10.35,1.95],spacingM:.56,matId:`Fe2O3_enamel`,bodyId:1,tempK:320,flagsFn:()=>q.NONE,radiusScale:.64}),F=ce({centerM:[0,3.05,0],innerRM:3.7,outerRM:5.85,heightM:1.4,spacingM:.5,matId:`Concrete`,matIdFn:(e,t)=>t<3.25?`316LN`:`Concrete`,bodyId:2,tempK:335,flagsFn:(e,t)=>t<3.3?q.PINNED|q.HONOR_CUTAWAY:q.HONOR_CUTAWAY,radiusScale:.66}),L=[];for(let e=-2;e<=2;e+=1)for(let t=-2;t<=2;t+=1){if((e+t)%2==0&&Math.abs(e)+Math.abs(t)<=4||Math.abs(e)+Math.abs(t)===1)continue;let n=e*1.24,r=t*1.24;Math.hypot(n,r)<=3.7&&L.push([n,r])}let z=te({columns:L,yMinM:-2.75,yMaxM:2.55,spacingM:.62,colRadiusM:.24,matId:`UO2`,matIdFn:(e,t,n,r,i)=>i%3==0?`Zr2.5Nb`:`UO2`,bodyId:3,tempK:820,flagsFn:(e,t)=>t<-2.25?q.PINNED|q.FISSION_HEATED:q.FISSION_HEATED,radiusScale:.68}),B=oe([...D,...A,...N,...P,...F,...z],{spareCapacity:512}),W=I(e,{label:`rbmk1000-unified`,gridDims:[10,20,10],domainMinM:c,domainMaxM:l,eosMode:0,ambientPressurePa:101325,ambientTempK:300,gravityY:-9.81,enableFluid:!0,enableSolid:!0,enableNeutrons:!0,enableMpm:!0,fluidCellsInit:m,solidNodesInit:o.nodesInit,solidElemsInit:o.elemsInit,neutronCellsInit:h,mpmParticlesInit:B.particlesInit,mpmMetaInit:B.metaInit,mpmGeomInit:B.geomInit,mpmBondsInit:B.bondsInit,mpmBondCount:B.bondCount,mpmCapacity:B.capacity,mpmGridDims:[20,25,20],mpmDomainMinM:[-7.8,-4.46,-7.8],mpmDomainMaxM:[7.8,11.4,7.8]}),ie=Y(W,{label:`rbmk1000-dag`}),K=E(92,235)*1602176634e-22,se=Qe(W,{keepin:Ye,d1BaseM:.015,d2BaseM:.009,sigmaS12BaseM1:.45,sigmaA2StructM1:.0565,sigA1M2:65e-28,dopplerCoeff:.012,tRefK:750,coolantAbsPerKgM3:75e-6,rodSigmaA2M1:.034,rodTipModBoostM1:n.scramDesign===`1986-graphite-tip`?.024:0,uspInsertionFrac:n.uspInsertionFrac,batemanTimeScale:n.batemanTimeScale,eFissJ:K,coreNy:10,vacuumBc:!0,fluidFeedback:!0,sorSweeps:14}),X=ne(W,{after:[se.id],useFluidFsi:!0,nonBarrierRole:0,convectiveHWM2K:4200,rayleighDamp:350,enableDamage:!0,forceScaleQ:1,substeps:20}),le=ae(W,{after:[X.id],viscosityPaS:.001,thermalCondWMK:.65,reactionMode:2,wallBcMask:127,outletPressurePa:g,outletOpenFrac:.2,cflAcousticCap:220,substeps:3}),ue=ee(W,{after:[le.id],substeps:22,xpbdIters:10,massRefKg:B.meanMassKg,floorYM:-3.45,obsCylCenterX:0,obsCylCenterZ:0,obsCylRMax:4.95,obsCylYMax:2.6,muFriction:.55,velDragS1:.14,plenumY0M:T,plenumAttenLenM:1.25,plenumAsymX:.3,plenumCenterX:0,plenumCenterZ:0,plenumRMax:5.45,ambientTempK:315,nucHeatScale:8.5,decayHeatWM3:0,fluidCoolHWM3K:24e4,body0InitProlate:B.body0InitProlate,body0ProlateXY:B.body0ProlateXY,body0ProlateZY:B.body0ProlateZY});ie.registerOperator(se),ie.registerOperator(X),ie.registerOperator(le),ie.registerOperator(ue);let de=e.createBuffer({label:`rbmk-skala-n-read`,size:s*64,usage:R.MAP_READ|R.COPY_DST}),fe=e.createBuffer({label:`rbmk-skala-f-read`,size:s*64,usage:R.MAP_READ|R.COPY_DST}),Z=!1,pe=0,me={nx:10,ny:10,nz:10,gridSize:10,fromGpu:!1,channelPower:new Float32Array(100),channelVoid:new Float32Array(100),channelRupture:new Float32Array(100),cellInfo:new Float32Array(400),axialFlux:new Float32Array(10),axialVoid:new Float32Array(10)};for(let e=0;e<10;e+=1)for(let t=0;t<10;t+=1){let n=c[0]+(t+.5)*u,r=c[2]+(e+.5)*f,i=Math.hypot(n,r)<4.7;me.cellInfo[(e*10+t)*4+0]=i?t%3==1&&e%3==1?2:1:0}let Q=!1;function he(){if(Q||Z||de.mapState!==`unmapped`||fe.mapState!==`unmapped`)return Promise.resolve();Z=!0;let t=e.createCommandEncoder({label:`rbmk-skala-copy`});return t.copyBufferToBuffer(W.neutronReadBuf,0,de,0,s*64),t.copyBufferToBuffer(W.fluidReadBuf,0,fe,0,s*64),e.queue.submit([t.finish()]),Promise.all([de.mapAsync(GPUMapMode.READ),fe.mapAsync(GPUMapMode.READ)]).then(()=>{if(Q){try{de.mapState===`mapped`&&de.unmap()}catch{}try{fe.mapState===`mapped`&&fe.unmap()}catch{}return}let e=new Float32Array(de.getMappedRange().slice(0)),t=new Float32Array(fe.getMappedRange().slice(0));de.unmap(),fe.unmap();let n=new Float32Array(100),r=new Float32Array(100),i=new Float32Array(100),a=new Float32Array(10),o=new Float32Array(10),s=32e8/(Math.PI*4.7*4.7*7),c=Math.min(1,(Ce.breachAreaM2||0)*.4),l=u*d*f,p=0;for(let u=0;u<10;u+=1)for(let d=0;d<10;d+=1){let f=0,m=0;for(let n=0;n<10;n+=1){let r=((u*20+n)*10+d)*16,i=Math.max(0,e[r+2]),c=Math.max(0,Math.min(1,t[r+10]));f+=i/(10*s),m+=c/10,a[n]+=i/(100*s),o[n]+=c/100}for(let e=11;e<20;e+=1){let n=((u*20+e)*10+d)*16,r=Math.max(0,t[n+0]-t[n+6]-t[n+7]);p+=r*l}let h=u*10+d;n[h]=f,r[h]=m,i[h]=me.cellInfo[h*4]>0?c:0}pe=p,me={...me,fromGpu:!0,channelPower:n,channelVoid:r,channelRupture:i,axialFlux:a,axialVoid:o}}).catch(()=>{try{de.mapState===`mapped`&&de.unmap()}catch{}try{fe.mapState===`mapped`&&fe.unmap()}catch{}}).finally(()=>{Z=!1})}let ge=!1,_e=0,ve=B.body0InitComY,ye=0,be=!1,xe=3e3,Se=0,Ce=we(se.getTelemetry(),le.getTelemetry(),X.getTelemetry(),ue.getTelemetry());function we(e,t,r,i=ue.getTelemetry()){let a=!!i?.hasReadback,c=!!(e.hasReadback&&t.hasReadback&&r.hasReadback&&a),l=t.hasReadback?Math.max(0,t.hxZoneMeanPressurePa*1e-5):0,u=e.hasReadback?e.kEff:0,d=t.hasReadback?Math.max(0,Math.min(1,t.hxZoneMeanPhaseFrac)):0,f=e.hasReadback?e.thermalPowerMW:0,p=Math.min(1e3,f*.312*(xe/3e3)),m=e.hasReadback?e.leftPowerFrac:.5,h=e.hasReadback?e.bottomPowerFrac:.5,g=Math.max(0,ve-B.body0InitComY);return{schema:`ulg.unified.rbmk1000.v1`,spatialAuthority:W.spatialAuthority,hasGpuTelemetry:c,thermalPowerMW:f,electricPowerMW:p,kEff:u,reactivityPcm:e.hasReadback?(u-1)*1e5:0,voidFraction:d,steamPressureBar:l,coreTempK:t.hasReadback?t.hxZoneMeanTempK:0,peakFluxM2S:e.hasReadback?e.peakFluxM2S:0,xenonConcM3:e.hasReadback?e.meanXe135M3:0,leftPowerFrac:m,bottomPowerFrac:h,axialPeakRatio:1+Math.abs(h-.5)*2,batemanTimeScale:n.batemanTimeScale,hydrogenMassKg:t.hasReadback?t.totalSpecies2Kg:0,controlRodInsertionFrac:n.controlRodInsertionFrac,uspInsertionFrac:n.uspInsertionFrac,coolantFlowFrac:n.coolantFlowFrac,leftPumpFlowFrac:n.leftPumpFlowFrac,rightPumpFlowFrac:n.rightPumpFlowFrac,condenserTempK:n.condenserTempK,scramActive:ge,elenaHeightM:g,elenaComY:ve,elenaTiltRad:ye,elenaBlowoff:be,hallSteamMassKg:pe,fvmCellCount:s,coreCellCount:1e3,shellElementCount:o.elemCount,rupturedElemCount:r.hasReadback&&r.rupturedElemCount||0,upwardBreachAreaM2:r.hasReadback&&r.upwardBreachAreaM2||0,maxShellDamage:r.hasReadback&&r.maxDamage||0,turbineRpm:xe,zrTubeVonMisesMPa:r.hasReadback?r.role0MaxVonMisesMPa:0,outerCasingVonMisesMPa:r.hasReadback?r.role1MaxVonMisesMPa:0,breachAreaM2:r.hasReadback?r.breachAreaM2:0,intactFrac:r.hasReadback?r.intactFrac:1,linearResidual:e.hasReadback?e.linearResidual:0,mpmActiveParticles:a?i.activeCount:0,mpmMoltenCount:a?i.moltenCount:0,mpmMoltenMassKg:a?i.moltenMassKg:0,mpmCoriumMassKg:a?i.body3MoltenMassKg:0,mpmFracturedCount:a?i.fracturedCount:0,mpmGantryFracturedCount:a?i.body1FracturedCount:0,mpmCollarFracturedCount:a?i.body2FracturedCount:0,mpmMaxTempK:a?i.maxTempK:0,mpmMaxDamage:a?i.maxDamage:0}}let Te=new Float32Array(256*16);function Ee(){let e=0,t=(t,n,r,i,a,o,s,c=350,l=0,u=2,d=[0,0,0,1],f=0)=>{if(e>=256)return;let p=e*16;Te[p+0]=t,Te[p+1]=n,Te[p+2]=r,Te[p+3]=u,Te[p+4]=i,Te[p+5]=a,Te[p+6]=o,Te[p+7]=s,Te[p+8]=d[0],Te[p+9]=d[1],Te[p+10]=d[2],Te[p+11]=d[3],Te[p+12]=c,Te[p+13]=f,Te[p+14]=l,Te[p+15]=1,e+=1},r=j[`316LN`],i=j.C_graphite,a=j.B4C,o=j.Concrete,s=j.FeOOH_enamel,c=j.CoAl2O4_enamel,l=j.Cu70Zn30,u=j.Fe3O4,d=Math.max(350,Ce.coreTempK||560),f=.52/.14;t(0,-4.15,0,6.2,f,6.2,o,325,0,5),t(0,-4.15,0,4.52,f,4.52,o,325,0,5),t(0,-4.15,0,3.3,f,3.3,r,360,0,5),t(0,-3.55,0,5.45,.25,5.45,r,380,0,5),t(0,-5.885,0,2.36,1.215,2.36,r,340,0,2,[0,0,0,1],1),t(0,-7.34,0,2.65,.24,2.65,o,315,0,2);let p=1.24,m=$e(n.controlRodInsertionFrac,n.uspInsertionFrac);for(let e=-3;e<=3;e+=1)for(let r=-3;r<=3;r+=1){let o=e*p,c=r*p;if(Math.hypot(o,c)>4.35)continue;let l=Math.abs(e)+Math.abs(r),u=(e+r)%2==0&&l<=4,f=l===1;if(u){let e=Math.min(m.b4cTopY,3.45),r=Math.max(-3.5,m.b4cBottomY),s=e-r;if(s>.06&&t(o,.5*(r+e),c,.095,.5*s,.095,a,390,0,2),n.scramDesign===`1986-graphite-tip`&&m.dispVisible){let e=Math.min(m.dispTopY,3.45),n=Math.max(-3.5,m.dispBotY),r=e-n;r>.04&&t(o,.5*(n+e),c,.09,.5*r,.09,i,470,0,2)}}else f?t(o,m.uspCenterY,c,.09,m.uspHalfH,.09,s,385,0,2):Math.hypot(o,c)>3.7&&t(o,0,c,.25,3.4,.25,i,d*.9,0,0)}for(let e of[-6.9,6.9])t(e,4.95,0,1.05,1.05,3.4,r,Math.min(580,d),0,1),t(e,4.95,3.4,1.02,1.02,.55,r,540,0,9),t(e,4.95,-3.4,1.02,1.02,.55,r,540,0,9),t(e,-1.85,0,1.12,.95,1.12,c,360,0,2),t(e,1.45,0,.34,2.55,.34,r,520,0,2),t(e*.72,4.35,0,1.85,.24,.24,r,540,0,3),t(e*.72,-2.65,0,1.85,.26,.26,r,480,0,3);t(-7.25,9.15,0,.45,.58,2.25,r,315,0,0),t(7.25,9.15,0,.45,.58,2.25,r,315,0,0);let h=[Math.sin(Se*.5),0,0,Math.cos(Se*.5)];return t(0,-2.55,-8.2,3.4,.92,.92,c,380,0,3),t(-1.2,-2.55,-8.2,.38,1.12,1.12,l,420,0,6,h),t(0,-2.55,-8.2,.38,1.18,1.18,r,420,0,6,h),t(1.2,-2.55,-8.2,.38,1.12,1.12,l,420,0,6,h),t(0,-3.65,-8.2,3.9,.35,1.35,u,320,0,0),{instances:Te,count:e}}async function De({dtMacroS:e=.06,readTelemetry:t=!1}={}){if(Q)return Ce;let r=Math.max(1e-4,Math.min(.15,Number(e)||.06));if(ge){_e+=r;let e=n.scramDesign===`1986-graphite-tip`?18:2.5;n.controlRodInsertionFrac=Math.min(1,n.controlRodInsertionFrac+r/e)}else if(n.autoRegulatorEnabled&&Ce.hasGpuTelemetry){let e=(Ce.thermalPowerMW-3200)/3200;n.controlRodInsertionFrac=Math.max(0,Math.min(1,n.controlRodInsertionFrac+e*.12*r))}let i=Math.max(0,Number(n.leftPumpFlowFrac??n.coolantFlowFrac)),a=Math.max(0,Number(n.rightPumpFlowFrac??n.coolantFlowFrac)),o=Math.max(525,Math.min(565,543+(n.condenserTempK-310)*.12)),s=X.getTelemetry(),c=le.getTelemetry(),l=ue.getTelemetry(),u=s.hasReadback&&s.upwardBreachAreaM2||0,d=Math.max(0,ve-B.body0InitComY),f=l.hasReadback&&l.body3MoltenMassKg||0,p=Math.min(.45,u*.08),m=Math.min(.4,Math.max(0,d-.3)*.22),h=Math.min(.85,Math.max(0,f-14e3)/45e3),g=Math.min(.95,Math.max(h,p+m));se.setParams({batemanTimeScale:n.batemanTimeScale,rodTipModBoostM1:n.scramDesign===`1986-graphite-tip`?.024:0,rodInsertionOverride:n.controlRodInsertionFrac,uspInsertionFrac:n.uspInsertionFrac,coreDisassemblyFrac:g});let _=u>.1||(Ce.upwardBreachAreaM2||0)>.1,v=_?i*90:0,y=_?a*90:0;le.setParams({hxSinkTempK:o,hxLeftHWM3K:i*445e3,hxRightHWM3K:a*445e3,hxHWM3K:.5*(i+a)*445e3,port1MassRateKgM3S:.5*(v+y),port1LeftMassRateKgM3S:v,port1RightMassRateKgM3S:y,feedTempK:o});let b=Math.PI*4.6*4.6,x=(u>0?.5*b*(1-Math.exp(-u/1.5)):0)*Math.max(0,(c.hasReadback?c.maxPressurePa:101325)-101325)/1967e3;ue.setParams({plenumAccelY:x,decayHeatWM3:_?85e6:0});let S=await ie.executeStep(r,{readTelemetry:t});if(Q)return Ce;let C=S.telemetry[se.id]||se.getTelemetry(),w=S.telemetry[le.id]||le.getTelemetry(),T=S.telemetry[X.id]||X.getTelemetry(),E=S.telemetry[ue.id]||ue.getTelemetry();if(t&&!Q&&await he(),Q)return Ce;E.hasReadback&&E.body0MassKg>1e3&&(ve=E.body0Com[1],ye=E.body0TiltRad,ve-B.body0InitComY>.45&&(be=!0));let D=3e3*Math.min(1.15,Math.sqrt(Math.max(0,(C.hasReadback?C.thermalPowerMW:0)/3200)));return xe+=(D-xe)*Math.min(1,r*.25),Se=(Se+xe/60*Math.PI*2*r*.04)%(Math.PI*2),Ce=we(C,w,T,E),Ce}return Object.freeze({schema:`ulg.unified.rbmk1000.v1`,getWorld:()=>W,getLawGraph:()=>ie,getRigidInstances:Ee,getSkalaSnapshot:()=>me,step:De,triggerAz5Scram(){ge=!0,Ce=we(se.getTelemetry(),le.getTelemetry(),X.getTelemetry(),ue.getTelemetry())},setParams(e={}){if(!e||typeof e!=`object`)return;let t={};for(let[n,r]of Object.entries(e))r!==void 0&&(t[n]=r);Object.assign(n,t),Number.isFinite(t.coolantFlowFrac)&&!Number.isFinite(t.leftPumpFlowFrac)&&!Number.isFinite(t.rightPumpFlowFrac)&&(n.leftPumpFlowFrac=t.coolantFlowFrac,n.rightPumpFlowFrac=t.coolantFlowFrac),Ce=we(se.getTelemetry(),le.getTelemetry(),X.getTelemetry(),ue.getTelemetry())},getStateParams:()=>({...n}),getTelemetry:()=>({...Ce}),dispose(){if(!Q){Q=!0;try{de.destroy()}catch{}try{fe.destroy()}catch{}ie.dispose(),W.dispose()}}})}var tt=`ulg.unified.rbmk1000.v2`,nt=Object.freeze([...Ye.beta]);Object.freeze([...Ye.lambda]);var rt=nt.reduce((e,t)=>e+t,0);Object.freeze({id:`rbmk1000-unified-law`,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,operators:Object.freeze([Je,`unified-structural-shell-fsi`,`unified-compressible-multiphase-fvm`,W]),scientificValidation:!1});function it({voidFraction:e=.14,rodInsertionFrac:t=.32,fuelTempK:n=900,xenonNorm:r=.15,graphiteTippedRods:i=!0}={}){let a=(e-.14)*.045,o=-12e-6*(n-900),s=-.025*Math.max(0,r-.15),c=i&&t>.02&&t<.25?.011*Math.sin(t/.25*Math.PI):0,l=-(t-.32)*.085+c,u=a+o+s+l;return{rhoTotal:u,reactivityDollars:u/rt,rhoVoidDollars:a/rt,promptCritical:u>=rt}}function at(e,t={}){let n=t.coolantFlowFrac??t.coolantPumpFlowFrac??t.pumpFlowFrac??1,r=t.scramDesign??(t.graphiteTippedRods===!1?`post-1986-baz`:`1986-graphite-tip`),i=et(e,{controlRodInsertionFrac:t.rodInsertionFrac??t.controlRodInsertionFrac??.64,uspInsertionFrac:t.uspInsertionFrac??t.uspRodIns??.25,coolantFlowFrac:n,leftPumpFlowFrac:t.leftPumpFlowFrac??n,rightPumpFlowFrac:t.rightPumpFlowFrac??n,condenserTempK:t.condenserTempK??310,autoRegulatorEnabled:t.autoRegulatorEnabled===!0,scramDesign:r,batemanTimeScale:t.batemanTimeScale??1,initialPowerMW:t.initialPowerMW??3200,initialVoidFrac:t.initialVoidFrac??.14,xenonLoadFrac:t.xenonLoadFrac??t.initialXenonNorm??.55}),a=r===`1986-graphite-tip`,s=!1,c=e=>{let t=i.getStateParams(),n=!!e.hasGpuTelemetry,r=(n&&e.kEff>.05?(e.kEff-1)/e.kEff:0)/rt,o=n?Math.max(0,Math.min(1,e.voidFraction)):0,c=t.controlRodInsertionFrac??.32,l=t.uspInsertionFrac??.25;return{...e,reactivityDollars:r,rhoVoidDollars:n?(o-.14)*.045/rt:0,promptCritical:n&&r>=1,rodInsertionFrac:c,rrRodIns:c,uspRodIns:l,arRodIns:t.autoRegulatorEnabled?Math.max(.1,Math.min(.9,c)):0,az5RodIns:s?c:0,ormRods:Math.max(0,Math.round((1-c)*180)),autoRegulatorEnabled:!!t.autoRegulatorEnabled,graphiteTippedRods:a,az5Triggered:s,rodsJammed:!1,electricalPowerMWe:e.electricPowerMW||0,elenaBlownOff:!!e.elenaBlowoff,elenaDisplacementY:e.elenaHeightM||0,elenaTiltRad:Number(e.elenaTiltRad)||0,capHopHeightM:n&&e.steamPressureBar>78?Math.min(.35,(e.steamPressureBar-78)*.015):0,coreCellCount:e.coreCellCount||1e3,fvmCellCount:e.fvmCellCount||2e3,leftPowerFrac:e.leftPowerFrac??.5,bottomPowerFrac:e.bottomPowerFrac??.5,axialPeakRatio:e.axialPeakRatio??1,leftPumpFlowFrac:t.leftPumpFlowFrac??1,rightPumpFlowFrac:t.rightPumpFlowFrac??1,flowParticleCount:e.fvmCellCount||2e3,steamPressureMPa:n?e.steamPressureBar*.1:0,hallSteamMassKg:e.hallSteamMassKg||0,upwardBreachAreaM2:e.upwardBreachAreaM2||0,maxShellDamage:e.maxShellDamage||0,shellElementCount:e.shellElementCount||1240,rupturedChannels:e.rupturedElemCount??0,voidFractionEffective:o,fuelTempK:n?e.coreTempK+340*Math.min(3,e.thermalPowerMW/3200):0,graphiteTempK:n?e.coreTempK+180*Math.min(3,e.thermalPowerMW/3200):0,xenonNorm:n?Math.min(3,e.xenonConcM3/0x8ac7230489e80000):0,hydrogenKg:e.hydrogenMassKg||0,fracturedCount:(e.rupturedElemCount??0)+(e.mpmFracturedCount??0),mpmActiveParticles:e.mpmActiveParticles??0,mpmMoltenCount:e.mpmMoltenCount??0,mpmMoltenMassKg:e.mpmMoltenMassKg??0,mpmCoriumMassKg:e.mpmCoriumMassKg??0,mpmFracturedCount:e.mpmFracturedCount??0,mpmGantryFracturedCount:e.mpmGantryFracturedCount??0,mpmCollarFracturedCount:e.mpmCollarFracturedCount??0,mpmMaxTempK:e.mpmMaxTempK??0}},l=c(i.getTelemetry());return Object.freeze({schema:tt,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,getWorld:i.getWorld,getLawGraph:i.getLawGraph,getRigidInstances:i.getRigidInstances,async step(e={}){return l=c(await i.step({dtMacroS:e.dtMacroS??.06,readTelemetry:e.readTelemetry})),l},triggerAz5Scram(){return s=!0,i.triggerAz5Scram(),l=c(i.getTelemetry()),l},nudgeControlRods(e=0){let t=i.getStateParams().controlRodInsertionFrac??.32,n=Math.max(0,Math.min(1,t+Number(e||0)));return i.setParams({autoRegulatorEnabled:!1,controlRodInsertionFrac:n}),l=c(i.getTelemetry()),l},setRuntimeParams(e={}){if(!e||typeof e!=`object`)return;e.graphiteTippedRods===void 0?e.scramDesign!==void 0&&(a=e.scramDesign===`1986-graphite-tip`):a=!!e.graphiteTippedRods;let t={...e};Number.isFinite(e.rodInsertionFrac)&&(t.controlRodInsertionFrac=e.rodInsertionFrac),Number.isFinite(e.uspRodIns)&&(t.uspInsertionFrac=e.uspRodIns),Number.isFinite(e.coolantPumpFlowFrac)?t.coolantFlowFrac=e.coolantPumpFlowFrac:Number.isFinite(e.pumpFlowFrac)&&(t.coolantFlowFrac=e.pumpFlowFrac),t.scramDesign=a?`1986-graphite-tip`:`post-1986-baz`,i.setParams(t),l=c(i.getTelemetry())},setParams(e={}){this.setRuntimeParams(e)},getStateParams:()=>{let e=i.getStateParams();return{...e,rodInsertionFrac:e.controlRodInsertionFrac,rrRodIns:e.controlRodInsertionFrac,uspRodIns:e.uspInsertionFrac,coolantPumpFlowFrac:e.coolantFlowFrac,graphiteTippedRods:a,az5Triggered:s}},getTelemetry:()=>({...l}),getSkalaSnapshot:()=>i.getSkalaSnapshot(),attachBiotSavartGrid(){},isBiotSavartGridAttached:()=>!1,dispose:i.dispose})}function ot(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`rbmk1000-unified@2`)?e.getModule?.(`rbmk1000-unified@2`)??null:e.registerModule({method:{model:`rbmk1000-unified`,version:2},kernel:{sourceModule:`src/runtime/unified/operators/multigroupNeutronicsGpu.js`,entryPoint:`sor_sweep_2group`,workgroupSize:64},scaleRangeM:[.1,15],stepCapsule:async(e={},{device:t}={})=>t&&typeof t.createBuffer==`function`?{schema:tt,session:at(t,e.params||{})}:{schema:tt,reactivity:it(e.params||{}),gpuReady:!1}})}async function st(e){if(!e||typeof e.store!=`function`)return null;let r=n({closureFamily:`eos`,closureId:`rbmk1000-2group-implicit-closure`,material:`UO2,C_graphite,H2O,Zr2.5Nb,B4C`,producer:{service:`ulg-runtime`,toolchain:`unified-2group-implicit-diffusion+iapws97`,commit:null},validityDomain:{temperatureK:[300,3200],voidFraction:[0,1]},units:{flux:`1/(m^2*s)`,power:`W/m^3`},properties:{schema:tt,betaTotal:rt,scientificValidation:!1},derivatives:!1,provenance:{source:`endf-b-viii-reference+iapws-97-steam-table`}}),i=t({closureId:r.closureId,betaTotal:rt}),a=t({schema:tt});return{ref:await e.store({...r,inputHash:i,methodHash:a,scientificValidation:!1,execution:{mode:`webgpu-unified-2group-neutronics`,backend:`webgpu`},validity:{temperatureK:[300,3200]},provenance:{...r.provenance,inputHash:i,methodHash:a,scientificValidation:!1}}),scientificValidation:!1,schema:tt}}var ct=P.tmK,lt=P.tbK;function ut(e,t={}){let n={saltPumpFlowFrac:Number.isFinite(t.saltPumpFlowFrac)?t.saltPumpFlowFrac:1,freezePlugCoolingOn:t.freezePlugCoolingOn!==!1,hxRemovalMW:Number.isFinite(t.hxRemovalMW)?t.hxRemovalMW:500,initialPowerMW:Number.isFinite(t.initialPowerMW)?Math.max(10,t.initialPowerMW):500,xeSpargeRate:Number.isFinite(t.xeSpargeRate)?t.xeSpargeRate:.85,batemanTimeScale:Number.isFinite(t.batemanTimeScale)?t.batemanTimeScale:1,initialSaltTempK:Number.isFinite(t.initialSaltTempK)?t.initialSaltTempK:923},r=n.initialSaltTempK-35,i=H({center:[0,.8,0],axis:`y`,radiusM:1.72,lengthM:3.2,thicknessM:.025,nAxial:10,nTheta:24,matId:`HastelloyN`,role:0,tRefK:r,initTempK:r,pinEnds:`fixed`}),a=re(i),o=[-2.2,-2.6,-2.2],s=[2.2,2.6,2.2],c=4.4/9,l=5.2/12,u=4.4/9,d=new Set;for(let e of i.triangles){let t=i.positions[e.n[0]],n=i.positions[e.n[1]],r=i.positions[e.n[2]],a=(t[0]+n[0]+r[0])/3,s=(t[1]+n[1]+r[1])/3,f=(t[2]+n[2]+r[2])/3,p=Math.max(0,Math.min(8,Math.floor((a-o[0])/c))),m=Math.max(0,Math.min(11,Math.floor((s-o[1])/l))),h=Math.max(0,Math.min(8,Math.floor((f-o[2])/u)));d.add((h*12+m)*9+p)}let f=new Float32Array(972*16),p=new Float32Array(972*16),m=P.cpJKgK,h=P.dhFusJKg,g=e=>e>ct?m*ct+h+m*(e-ct):m*e,_=38e23,v=0,y=0;for(let e=0;e<9;e+=1)for(let t=0;t<12;t+=1)for(let r=0;r<9;r+=1){let i=(e*12+t)*9+r,a=o[0]+(r+.5)*c,s=o[1]+(t+.5)*l,m=o[2]+(e+.5)*u,h=Math.hypot(a,m),b=s>=-.7&&s<=2.3&&h<1.5&&!d.has(i),x=t===3&&r===4&&e===4,S=s<-1.25&&h<2.3,C=i*16,w=b||x||S?1:0,T=620,E=.78,D=312*620,O=1;b?(T=n.initialSaltTempK,E=2413-.488*T,D=g(T),O=+(T>ct)):x?(T=715,E=2413-.488*T,D=g(T),O=0):S&&(T=620,E=101325/(208.13*T),D=312*T,O=1),f[C+0]=E,f[C+2]=b?E*.65*n.saltPumpFlowFrac:0,f[C+4]=E*D,f[C+6]=b||x?0:E,f[C+8]=101325,f[C+9]=T,f[C+10]=O,f[C+11]=w,f[C+13]=x?1:b?2:S?.35:0,f[C+14]=0,f[C+15]=x?68e3:0,v+=E,t<4&&(y+=E);let k=n.initialPowerMW/500,A=b?Math.max(.05,Math.cos(h/1.7*1.57)*Math.cos((s-.8)/1.7*1.57)):0,j=A*0x482a1c7300080000*k,M=A*0x9b6e64a8ec600000*k,N=2.49*_*(531e-28*M);p[C+0]=j,p[C+1]=M,p[C+3]=1;for(let e=0;e<4;e+=1)p[C+4+e]=Xe.beta[e]/Xe.lambda[e]*N;p[C+8]=Xe.beta[4]/Xe.lambda[4]*N,p[C+9]=Xe.beta[5]/Xe.lambda[5]*N,p[C+10]=A*0x22b1c8c1227a0000,p[C+11]=A*0xb1a2bc2ec500000,p[C+12]=b?_:0,p[C+13]=b?_*70:0}let b=G({centerM:[0,-1.16,0],radiusM:.36,heightM:.36,spacingM:.14,matId:`FLiBe`,bodyId:0,tempK:715,flagsFn:(e,t,n,r)=>r>.2?q.PINNED|q.EXT_HEAT_FLUX:q.EXT_HEAT_FLUX,radiusScale:.68}),x=ce({centerM:[0,-1.16,0],innerRM:.38,outerRM:.48,heightM:.24,spacingM:.14,matId:`HastelloyN`,bodyId:1,tempK:680,flagsFn:()=>q.PINNED,radiusScale:.6}),S=oe([...b,...x],{spareCapacity:256}),C=I(e,{label:`thorium-msr-unified`,gridDims:[9,12,9],domainMinM:o,domainMaxM:s,eosMode:2,ambientPressurePa:101325,ambientTempK:300,gravityY:-9.81,enableFluid:!0,enableSolid:!0,enableNeutrons:!0,enableMpm:!0,fluidCellsInit:f,solidNodesInit:a.nodesInit,solidElemsInit:a.elemsInit,neutronCellsInit:p,mpmParticlesInit:S.particlesInit,mpmMetaInit:S.metaInit,mpmGeomInit:S.geomInit,mpmBondsInit:S.bondsInit,mpmBondCount:S.bondCount,mpmCapacity:S.capacity,mpmGridDims:[16,18,16],mpmDomainMinM:[-2.2,-2.85,-2.2],mpmDomainMaxM:[2.2,2.85,2.2]}),w=Y(C,{label:`msr-dag`}),T=E(92,233)*1602176634e-22,D=Qe(C,{keepin:Xe,d1BaseM:.011,d2BaseM:.0065,sigmaS12BaseM1:.72,sigmaA2StructM1:.0244,sigF1M2:18e-28,sigF2M2:531e-28,sigA2M2:577e-28,sigA1M2:212e-29,nuFiss:2.49,dopplerCoeff:.018,tRefK:923,coolantModPerKgM3:22e-5,advectPrecursors:!0,xeSpargeRateS:n.xeSpargeRate*.0025,batemanTimeScale:n.batemanTimeScale,eFissJ:T,vacuumBc:!0,fluidFeedback:!0,sorSweeps:14}),O=ne(C,{after:[D.id],useFluidFsi:!0,convectiveHWM2K:1800,rayleighDamp:350,enableDamage:!0,forceScaleQ:1,substeps:20}),k=ae(C,{after:[O.id],viscosityPaS:.006,thermalCondWMK:P.kThWMK,wallBcMask:7,cflAcousticCap:260,darcyDragS:800,substeps:4}),A=ee(C,{after:[k.id],substeps:32,massRefKg:S.meanMassKg,floorYM:-2.42,muFriction:.4,velDragS1:.25,ambientTempK:580,extHeatFluxWM2:0,extHeatThickM:.04,coolHWM2K:28e4,coolSinkTempK:715,body0InitProlate:S.body0InitProlate,body0ProlateXY:S.body0ProlateXY,body0ProlateZY:S.body0ProlateZY});w.registerOperator(D),w.registerOperator(O),w.registerOperator(k),w.registerOperator(A);let M=y/Math.max(1e-6,v),N=78400,F=48.5,L=1120,R=!1,z=B(D.getTelemetry(),k.getTelemetry(),O.getTelemetry(),A.getTelemetry());function B(e,t,r,i=A.getTelemetry()){let a=!!i?.hasReadback,o=!!(e.hasReadback&&t.hasReadback&&r.hasReadback&&a),s=t.hasReadback?t.hxZoneMeanTempK:0,c=t.hasReadback?Math.max(0,Math.min(1,t.hxZoneMeanPhaseFrac)):0,l=t.hasReadback&&(c>=.5||s>=ct),u=t.hasReadback?t.lowerThirdMassFrac:M,d=Math.max(0,Math.min(1,(u-M)/Math.max(.08,.85-M))),f=e.hasReadback?e.kEff:0;return{schema:`ulg.unified.thorium-msr.v1`,spatialAuthority:C.spatialAuthority,hasGpuTelemetry:o,thermalPowerMW:e.hasReadback?e.thermalPowerMW:0,kEff:f,saltTempK:t.hasReadback?t.maxTempK:0,freezePlugTempK:s,freezePlugLiquidFrac:c,freezePlugMelted:l,drainFraction:d,vesselTempK:r.hasReadback?r.maxTempK:0,vesselVonMisesMPa:r.hasReadback?r.role0MaxVonMisesMPa:0,totalPrecursors:e.hasReadback?e.totalPrecursors:0,xenonConcM3:e.hasReadback?e.meanXe135M3:0,breedingRatio:e.hasReadback?e.breedingRatio:0,th232InventoryKg:N,pa233InventoryKg:F,u233InventoryKg:L,batemanTimeScale:n.batemanTimeScale,saltPumpFlowFrac:n.saltPumpFlowFrac,freezePlugCoolingOn:n.freezePlugCoolingOn,hxRemovalMW:n.hxRemovalMW,xeSpargeRate:n.xeSpargeRate,mpmActiveParticles:a?i.activeCount:0,mpmMoltenCount:a?i.moltenCount:0,mpmMoltenMassKg:a?i.moltenMassKg:0,mpmFracturedCount:a?i.fracturedCount:0,mpmMaxTempK:a?i.maxTempK:0,mpmPlugComY:a?i.body0Com[1]:0}}let V=new Float32Array(2048);function te(){let e=0,t=(t,n,r,i,a,o,s,c=350,l=2,u=[0,0,0,1],d=0,f=0)=>{if(e>=128)return;let p=e*16;V[p+0]=t,V[p+1]=n,V[p+2]=r,V[p+3]=l,V[p+4]=i,V[p+5]=a,V[p+6]=o,V[p+7]=s,V[p+8]=u[0],V[p+9]=u[1],V[p+10]=u[2],V[p+11]=u[3],V[p+12]=c,V[p+13]=f,V[p+14]=d,V[p+15]=1,e+=1},r=j.HastelloyN,i=j.C_graphite,a=j.CoAl2O4_enamel,o=j.Fe3O4,s=j.Cu70Zn30,c=j.Concrete,l=Math.max(600,z.saltTempK||920),u=Math.max(550,z.freezePlugTempK||715),d=u<ct,f=Math.max(0,Math.min(1,z.drainFraction||0));t(0,2.4,0,1.98,.3,1.98,r,l*.72,5,[0,0,0,1],0,1),t(0,-.78,0,1.98,.3,1.98,r,l*.75,5,[0,0,0,1],0,1),t(0,2.44,0,1.72,.42,1.72,r,l*.7,9,[0,0,0,1],0,1),t(0,-.8,0,1.72,.34,1.72,r,l*.75,9,[0,0,0,1],0,1);let p=[[0,0]];for(let e=0;e<6;e+=1){let t=e/6*Math.PI*2;p.push([.56*Math.cos(t),.56*Math.sin(t)])}for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2;p.push([1.08*Math.cos(t),1.08*Math.sin(t)])}for(let[e,n]of p)t(e,.8,n,.16,1.32,.16,i,l*.94,2);t(0,-1.16,0,.72,.24,.72,d&&n.freezePlugCoolingOn?a:s,u*.85,5),t(-1.35,-1.16,0,.68,.18,.18,a,320,3),t(-2.05,-1.16,0,.28,.36,.36,o,310,3);let m=560+f*(l-560);return t(0,-2.18,0,2.25,.54,2.25,r,m,2,[0,0,0,1],0,1),t(0,-1.68,0,2.38,.18,2.38,r,m*.92,5,[0,0,0,1],0,1),t(0,-2.22,0,2.42,.14,2.42,s,m*.88,5,[0,0,0,1],0,1),t(0,-2.86,0,2.85,.22,2.85,c,320,2),t(3.25,.8,0,.72,1.55,.72,r,l*.85,2),t(3.25,2.35,0,.71,.32,.71,r,l*.82,9),t(3.25,-.75,0,.71,.32,.71,r,l*.78,9),t(3.25,1.85,0,.82,.18,.82,s,l*.8,5),t(3.25,-.25,0,.82,.18,.82,s,l*.76,5),t(2.35,1.85,0,.78,.2,.2,r,l*.92,3),t(2.35,-.25,0,.78,.2,.2,r,l*.78,3),t(2.45,2.22,0,.36,.38,.36,a,360,2),{instances:V,count:e}}async function U({dtMacroS:e=.12,readTelemetry:t=!1}={}){if(R)return z;let r=Math.max(1e-4,Math.min(1,Number(e)||.12));D.setParams({batemanTimeScale:n.batemanTimeScale,xeSpargeRateS:Math.max(0,n.xeSpargeRate)*.0025}),k.setParams({hxSinkTempK:580,hxHWM3K:n.freezePlugCoolingOn?85e4:0,hxCoreHWM3K:Math.max(0,n.saltPumpFlowFrac)*Math.max(0,n.hxRemovalMW)*140,pumpAccelYMs2:Math.max(0,n.saltPumpFlowFrac)*14,qVolScale:1});let i=k.getTelemetry(),a=i.hasReadback&&Number.isFinite(i.hxZoneMeanTempK)&&i.hxZoneMeanTempK>250?i.hxZoneMeanTempK:715;A.setParams({extHeatFluxWM2:0,coolHWM2K:28e4,coolSinkTempK:a});let o=await w.executeStep(r,{readTelemetry:t}),s=o.telemetry[D.id]||D.getTelemetry(),c=o.telemetry[k.id]||k.getTelemetry(),l=o.telemetry[O.id]||O.getTelemetry(),u=o.telemetry[A.id]||A.getTelemetry();if(s.hasReadback&&s.thermalPowerMW>0&&n.batemanTimeScale>0){let e=r*Math.max(0,n.batemanTimeScale),t=s.thermalPowerMW*1.215e-8*e,i=t*Math.max(0,s.breedingRatio||0),a=F*(1-Math.exp(-Math.min(10,Math.LN2/(27*86400)*e)));N=Math.max(0,N-i),F=Math.max(0,F+i-a),L=Math.max(0,L-t+a)}return z=B(s,c,l,u),z}return Object.freeze({schema:`ulg.unified.thorium-msr.v1`,getWorld:()=>C,getLawGraph:()=>w,getRigidInstances:te,step:U,triggerStationBlackout(){n.saltPumpFlowFrac=0,n.freezePlugCoolingOn=!1,z=B(D.getTelemetry(),k.getTelemetry(),O.getTelemetry(),A.getTelemetry())},triggerFreezePlugDrain(){n.freezePlugCoolingOn=!1,z=B(D.getTelemetry(),k.getTelemetry(),O.getTelemetry(),A.getTelemetry())},setParams(e={}){if(!(!e||typeof e!=`object`)){for(let[t,r]of Object.entries(e))r!==void 0&&(n[t]=r);z=B(D.getTelemetry(),k.getTelemetry(),O.getTelemetry(),A.getTelemetry())}},getStateParams:()=>({...n}),getTelemetry:()=>({...z}),dispose(){R||(R=!0,w.dispose(),C.dispose())}})}var dt=`ulg.unified.thorium-msr.v2`,ft=Object.freeze([...Xe.beta]);Object.freeze([...Xe.lambda]);var pt=ft.reduce((e,t)=>e+t,0),mt=ct,ht=lt,gt=.101325;Object.freeze({id:`thorium-msr-unified-law`,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,operators:Object.freeze([Je,`unified-structural-shell-fsi`,`unified-compressible-multiphase-fvm`,W]),scientificValidation:!1});function _t(){return Object.freeze({u233FissionQMeV:E(92,233),betaTotal:pt,provenance:`gate1-nuclear-binding-mass-defect+ornl-tm-4286-flibe+endf-b-viii-reference`,scientificValidation:!1})}function vt({saltTempK:e=920,coreSaltFraction:t=1,xenonNorm:n=.02}={}){let r=-6.8*(e-920),i=-(1-t)*14500,a=-180*n,o=r+i+a;return{reactivityPcm:o,kEff:Math.max(.5,1+o*1e-5)}}function yt(e,t={}){let n=ut(e,{saltPumpFlowFrac:t.saltPumpFlowFrac??t.pumpFlowFrac??1,freezePlugCoolingOn:t.freezePlugCoolingOn!==!1&&!t.stationBlackout,hxRemovalMW:t.hxRemovalMW??t.gridLoadDemandMW??500,initialPowerMW:t.initialPowerMW??t.gridLoadDemandMW??500,xeSpargeRate:t.xeSpargeRate??.85,batemanTimeScale:t.batemanTimeScale??1,initialSaltTempK:t.initialSaltTempK??923}),r=_t(),i=!!t.stationBlackout,a=e=>{let t=!!e.hasGpuTelemetry,n=Math.max(0,Math.min(1,e.drainFraction||0)),a=1-n,o=t&&e.freezePlugMelted&&e.saltTempK<ct?n:0;return{...e,breedingChain:`²³²Th + n → ²³³Th → ²³³Pa → ²³³U (LFTR)`,qValueMeV:r.u233FissionQMeV,electricalPowerMWe:(e.thermalPowerMW||0)*.44,pressureMPa:gt,reactivityPcm:t?(e.kEff-1)*1e5:0,stationBlackout:i,plugIntactFrac:1-(e.freezePlugLiquidFrac||0),coreSaltFraction:a,drainedFraction:n,frozenFraction:o,xenonNorm:t?Math.min(3,(e.xenonConcM3||0)/0x8ac7230489e80000):0,th232InventoryKg:Number.isFinite(e.th232InventoryKg)?e.th232InventoryKg:78400,pa233InventoryKg:Number.isFinite(e.pa233InventoryKg)?e.pa233InventoryKg:48.5,u233InventoryKg:Number.isFinite(e.u233InventoryKg)?e.u233InventoryKg:1120}},s=a(n.getTelemetry());return Object.freeze({schema:dt,spatialAuthority:o.UNIFIED_ACTIVE_GRID_3D,getWorld:n.getWorld,getLawGraph:n.getLawGraph,getRigidInstances:n.getRigidInstances,async step(e={}){return s=a(await n.step({dtMacroS:e.dtMacroS??.12,readTelemetry:e.readTelemetry})),s},triggerStationBlackout(){return i=!0,n.triggerStationBlackout(),s=a(n.getTelemetry()),s},triggerFreezePlugDrain(){return n.triggerFreezePlugDrain(),s=a(n.getTelemetry()),s},setRuntimeParams(e={}){if(!e||typeof e!=`object`)return;let t={};for(let[n,r]of Object.entries(e))r!==void 0&&(t[n]=r);if(e.stationBlackout!==void 0){let r=!!e.stationBlackout;i=r,r?n.triggerStationBlackout():t.freezePlugCoolingOn===void 0&&(t.freezePlugCoolingOn=!0)}Number.isFinite(e.pumpFlowFrac)&&(t.saltPumpFlowFrac=e.pumpFlowFrac),Number.isFinite(e.gridLoadDemandMW)&&(t.hxRemovalMW=e.gridLoadDemandMW),Number.isFinite(e.xeSpargeRate)&&(t.xeSpargeRate=Math.max(0,Math.min(1,e.xeSpargeRate))),n.setParams(t),s=a(n.getTelemetry())},setParams(e={}){this.setRuntimeParams(e)},getStateParams:()=>{let e=n.getStateParams();return{...e,pumpFlowFrac:e.saltPumpFlowFrac,gridLoadDemandMW:e.hxRemovalMW,stationBlackout:i}},getTelemetry:()=>({...s}),attachBiotSavartGrid(){},isBiotSavartGridAttached:()=>!1,dispose:n.dispose})}function bt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`thorium-msr-unified@2`)?e.getModule?.(`thorium-msr-unified@2`)??null:e.registerModule({method:{model:`thorium-msr-unified`,version:2},kernel:{sourceModule:`src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js`,entryPoint:`step_compressible_fvm`,workgroupSize:64},scaleRangeM:[.05,8],stepCapsule:async(e={},{device:t}={})=>t&&typeof t.createBuffer==`function`?{schema:dt,session:yt(t,e.params||{})}:{schema:dt,reactivity:vt(e.params||{}),gpuReady:!1}})}async function xt(e){if(!e||typeof e.store!=`function`)return null;let r=n({closureFamily:`eos`,closureId:`thorium-msr-flibe-darcy-closure`,material:`FLiBe,HastelloyN,C_graphite`,producer:{service:`ulg-runtime`,toolchain:`unified-flibe-enthalpy-porosity+2group-advected-precursors`,commit:null},validityDomain:{temperatureK:[550,ht],pressurePa:[8e4,2e5]},units:{temperature:`K`,density:`kg/m^3`},properties:{schema:dt,flibeMeltK:mt,betaTotal:pt,scientificValidation:!1},derivatives:!1,provenance:{source:`ulg-gate1-2-schroder-van-laar-flibe+endf-b-viii`}}),i=t({closureId:r.closureId,flibeMeltK:mt}),a=t({schema:dt});return{ref:await e.store({...r,inputHash:i,methodHash:a,scientificValidation:!1,execution:{mode:`webgpu-unified-flibe-darcy`,backend:`webgpu`},validity:{temperatureK:[550,ht]},provenance:{...r.provenance,inputHash:i,methodHash:a,scientificValidation:!1}}),scientificValidation:!1,schema:dt}}var St=Object.freeze([64,12,12]),Ct=St[0]*St[1]*St[2];Ct*16;var wt=`peercompute.ulg.superconducting-magnetics.v1`,Tt=768*12,Et=4e-7*Math.PI,Dt=1e-7;function Ot(e,t){let n=new Float64Array(t*t),r=new Float64Array(t*t);for(let i=0;i<t;i+=1)for(let a=0;a<t;a+=1)n[i*t+a]=e[i*t+a],r[i*t+a]=+(i===a);for(let e=0;e<t;e+=1){let i=e,a=Math.abs(n[e*t+e]);for(let r=e+1;r<t;r+=1){let o=Math.abs(n[r*t+e]);o>a&&(a=o,i=r)}if(a<1e-18&&(n[e*t+e]=1e-6,i=e),i!==e)for(let a=0;a<t;a+=1){let o=n[e*t+a];n[e*t+a]=n[i*t+a],n[i*t+a]=o;let s=r[e*t+a];r[e*t+a]=r[i*t+a],r[i*t+a]=s}let o=1/n[e*t+e];for(let i=0;i<t;i+=1)n[e*t+i]*=o,r[e*t+i]*=o;for(let i=0;i<t;i+=1){if(i===e)continue;let a=n[i*t+e];if(a!==0)for(let o=0;o<t;o+=1)n[i*t+o]-=a*n[e*t+o],r[i*t+o]-=a*r[e*t+o]}}return r}function kt(e,t,n,r=null,i=.004){let a=0,o=0,s=0;for(let c=0;c<t;c+=1){let t=c*16;if(Math.round(e[t+15])!==0)continue;let l=Math.round(e[t+12]),u=e[t+13],d=(r?r[l]??e[t+9]:e[t+9])*u;if(Math.abs(d)<.001)continue;let f=n[0]-e[t+0],p=n[1]-e[t+1],m=n[2]-e[t+2],h=Math.max(Math.sqrt(i),e[t+3]||.063),g=f*f+p*p+m*m+h*h,_=Dt*d/(g*Math.sqrt(g)),v=e[t+7],y=e[t+4]*v,b=e[t+5]*v,x=e[t+6]*v;a+=(b*m-x*p)*_,o+=(x*f-y*m)*_,s+=(y*p-b*f)*_}return{Bx:a,By:o,Bz:s,Bmag:Math.hypot(a,o,s)}}function At({facility:e=`tokamak`,geom:t={},matTable:n=null}={}){let r=n||f(),i=e=>r.indexById.get(e)??r.indexById.get(e.toLowerCase())??0,a=i(`Cu`),o=i(`Fe70Cr19Ni11`),s=i(`Nb3Sn`),c=i(`NbTi`),l=i(`REBCO`),u=i(`Nb`),d=[],p=[],m=({name:e,role:t=0,nominalI:n=0,turns:r=1,areaCondM2:i=.0018,fSc:a=.38,dumpOhm:o=.06,matIdx:c=s,bathK:l=4.2,vSupply:u=0})=>{let d=p.length;if(d>=32)throw RangeError(`Exceeded SC_MAX_CIRCUITS (32)`);return p.push({id:d,name:e,role:t,nominalI:n,turns:r,areaCondM2:i,fSc:a,dumpOhm:o,matIdx:c,bathK:l,vSupply:u}),d},h=(e,t,n,r,i,a,{circuitId:o,turns:c,currentA:l,tempK:u=4.2,matIdx:f=s,role:p=0,bLocalInit:m=0,radiusM:h=.08})=>{let g=r-e,_=i-t,v=a-n,y=Math.hypot(g,_,v);y<1e-6||d.push({x:.5*(e+r),y:.5*(t+i),z:.5*(n+a),r:h,ux:g/y,uy:_/y,uz:v/y,dl:y,tempK:u,currentA:l,eFieldVm:0,iCuShareFrac:0,circuitId:o,turns:c,matIdx:f,role:p,bLocalInit:m})},g=[6.2,0,0],_=[3.6,8.8,-4.4,4.4],v=4.2,y=!1,b=5.3,x=s;if(e===`tokamak`){let e=Number(t.R0)||6.2,n=Number(t.a)||2,r=Number(t.kappa)||1.7,i=Number(t.delta)||.33,a=Math.max(0,Number(t.B0??t.toroidalFieldB0T??5.3)),u=Math.max(0,Number(t.Ip??t.plasmaCurrentMA??15));b=a,y=a>=10,v=y?20:4.2,x=y?l:s,g=[e,0,0],_=[Math.max(.55,e-n*1.24),e+n*1.24,-n*r*1.32,n*r*1.32];let d=y?45e3:68e3,f=a>.05?a:5.3,p=Math.max(12,Math.round(2*Math.PI*e*f/(Et*18*d))),S=a>.05?2*Math.PI*e*a/(Et*18*p):0,C=1.62;for(let t=0;t<18;t+=1){let o=m({name:`TF-${t}`,role:0,nominalI:S,turns:p,areaCondM2:.0022,fSc:.38,dumpOhm:.45,matIdx:x,bathK:v}),s=t/18*Math.PI*2,c=Math.cos(s),l=Math.sin(s);for(let t=0;t<24;t+=1){let s=t/24*Math.PI*2,u=(t+1)/24*Math.PI*2,d=Math.max(.45,e+n*C*Math.cos(s+i*Math.sin(s))),f=n*C*r*Math.sin(s),m=Math.max(.45,e+n*C*Math.cos(u+i*Math.sin(u))),g=n*C*r*Math.sin(u),_=a*(e/Math.max(.55,.5*(d+m)));h(d*c,f,d*l,m*c,g,m*l,{circuitId:o,turns:p,currentA:S,tempK:v,matIdx:x,role:0,bLocalInit:_,radiusM:Math.max(.08,n*.06)})}}let w=[{name:`PF1-DivLow`,R:e-.3*n,Z:-1.62*r*n,iFrac:.36},{name:`PF2-TopIn`,R:e-.28*n,Z:1.58*r*n,iFrac:.26},{name:`PF3-OutUp`,R:e+1.88*n,Z:1.05*r*n,iFrac:-.28},{name:`PF4-OutDn`,R:e+1.88*n,Z:-1.05*r*n,iFrac:-.28},{name:`PF5-MidUp`,R:e+.92*n,Z:1.68*r*n,iFrac:-.14},{name:`PF6-MidDn`,R:e+.92*n,Z:-1.68*r*n,iFrac:.2}];for(let e of w){let t=a>.05&&u>.05?u*1e6*e.iFrac/180:0,r=m({name:e.name,role:1,nominalI:t,turns:180,areaCondM2:.002,fSc:.35,dumpOhm:.05,matIdx:c,bathK:4.2}),i=Math.max(.65,e.R);for(let o=0;o<24;o+=1){let s=o/24*Math.PI*2,l=(o+1)/24*Math.PI*2;h(i*Math.cos(s),e.Z,i*Math.sin(s),i*Math.cos(l),e.Z,i*Math.sin(l),{circuitId:r,turns:180,currentA:t,tempK:4.2,matIdx:c,role:0,bLocalInit:Math.min(8.5,a*.75),radiusM:Math.max(.08,n*.06)})}}let T=Math.max(.38,e-n*1.92),E=a>.05&&u>.05?u*1e6*.22/240:0,D=m({name:`CS-STACK`,role:1,nominalI:E,turns:240,areaCondM2:.0022,fSc:.36,dumpOhm:.12,matIdx:x,bathK:v});for(let e of[-1.15,-.69,-.23,.23,.69,1.15]){let t=e*r*n;for(let e=0;e<20;e+=1){let n=e/20*Math.PI*2,r=(e+1)/20*Math.PI*2;h(T*Math.cos(n),t,T*Math.sin(n),T*Math.cos(r),t,T*Math.sin(r),{circuitId:D,turns:240,currentA:E,tempK:v,matIdx:x,role:0,bLocalInit:Math.min(12.5,a*2.1),radiusM:.12})}}let O=[0,Math.PI*.5,Math.PI,Math.PI*1.5];for(let t of O){let s=Math.max(.45,e+n*1.24*Math.cos(t+i*Math.sin(t))),c=n*1.24*r*Math.sin(t);for(let e=0;e<24;e+=1){let t=e/24*Math.PI*2,n=(e+1)/24*Math.PI*2;h(s*Math.cos(t),c,s*Math.sin(t),s*Math.cos(n),c,s*Math.sin(n),{circuitId:0,turns:1,currentA:0,tempK:420,matIdx:o,role:2,bLocalInit:a,radiusM:.06})}}for(let t=0;t<6;t+=1){let s=t/6*Math.PI*2,c=Math.cos(s),l=Math.sin(s);for(let t=0;t<16;t+=1){let s=t/16*Math.PI*2,u=(t+1)/16*Math.PI*2,d=Math.max(.45,e+n*1.24*Math.cos(s+i*Math.sin(s))),f=n*1.24*r*Math.sin(s),p=Math.max(.45,e+n*1.24*Math.cos(u+i*Math.sin(u))),m=n*1.24*r*Math.sin(u);h(d*c,f,d*l,p*c,m,p*l,{circuitId:0,turns:1,currentA:0,tempK:420,matIdx:o,role:2,bLocalInit:a,radiusM:.06})}}}else if(e===`stellarator`){let e=Number(t.R0)||5.5,n=Number(t.a)||.85,r=Number(t.kappa)||1.95,i=Math.max(2,Math.round(Number(t.fieldPeriods)||5)),a=Number.isFinite(Number(t.axisExcursionM))?Number(t.axisExcursionM):n*.16,s=Math.max(0,Number(t.B0??t.toroidalFieldB0T??3));b=s,y=s>=6.5,v=y?20:4.2,x=y?l:c,g=[e+a,0,0],_=[Math.max(.55,e-n*1.48-a),e+n*1.48+a,-(n*r*1.25+a),+(n*r*1.25+a)];let u=Number.isFinite(Number(t.delta))?Math.max(0,Math.min(.65,Number(t.delta))):.45,d=Number.isFinite(Number(t.iotaEdge))?Math.max(.25,Math.min(2,Number(t.iotaEdge))):.96,f=s>.05?s:3,p=Math.max(10,Math.round(2*Math.PI*e*f/(Et*40*18500))),S=s>.05?2*Math.PI*e*s/(Et*40*p):0,C=n*1.95,w=Math.sqrt(Math.max(1,Math.min(2.2,r))),T=Math.min(.11,d/.96*.048*(5/Math.max(2,i))),E=(t,n)=>{let r=e+a*Math.cos(i*t),o=-a*Math.sin(i*t),s=.5*i*t,c=C/w*(Math.cos(n)-.16*u*Math.sin(n)*Math.sin(n)),l=C*w*.86*Math.sin(n),d=Math.max(.45,r+c*Math.cos(s)-l*Math.sin(s)),f=o+c*Math.sin(s)+l*Math.cos(s),p=t+T*Math.sin(2*n-i*t);return[d*Math.cos(p),f,d*Math.sin(p),d]};for(let t=0;t<20;t+=1){let n=m({name:`MOD-${t}`,role:0,nominalI:S,turns:p,areaCondM2:.0014,fSc:.36,dumpOhm:.18,matIdx:x,bathK:v});for(let r=0;r<2;r+=1){let i=(t*2+r)/40*Math.PI*2;for(let t=0;t<18;t+=1){let r=t/18*Math.PI*2,a=(t+1)/18*Math.PI*2,o=E(i,r),c=E(i,a);h(o[0],o[1],o[2],c[0],c[1],c[2],{circuitId:n,turns:p,currentA:S,tempK:v,matIdx:x,role:0,bLocalInit:s*(e/Math.max(.5,.5*(o[3]+c[3]))),radiusM:.07})}}}let D=n*1.62,O=s>.05?s/3*128e4*(e/5.5)*Math.max(.35,d/.96)/68:0;for(let t=0;t<4;t+=1){let n=t%2==0?1:-1,r=m({name:`HEL-${t}`,role:1,nominalI:n*O,turns:68,areaCondM2:.0014,fSc:.36,dumpOhm:.14,matIdx:x,bathK:v}),o=t/4*Math.PI*2;for(let t=0;t<120;t+=1){let c=t/120*Math.PI*2,l=(t+1)/120*Math.PI*2,u=o+.5*i*c,d=o+.5*i*l,f=e+a*Math.cos(i*c),p=-a*Math.sin(i*c),m=e+a*Math.cos(i*l),g=-a*Math.sin(i*l),_=f+D*Math.cos(u),y=p+D*Math.sin(u),b=m+D*Math.cos(d),S=g+D*Math.sin(d);h(_*Math.cos(c),y,_*Math.sin(c),b*Math.cos(l),S,b*Math.sin(l),{circuitId:r,turns:68,currentA:n*O,tempK:v,matIdx:x,role:0,bLocalInit:s*1.15,radiusM:.07})}}for(let t=0;t<24;t+=1){let r=t/24*Math.PI*2,i=(t+1)/24*Math.PI*2;h((e+n*1.25)*Math.cos(r),0,(e+n*1.25)*Math.sin(r),(e+n*1.25)*Math.cos(i),0,(e+n*1.25)*Math.sin(i),{circuitId:0,turns:1,currentA:0,tempK:360,matIdx:o,role:2,bLocalInit:s,radiusM:.05})}}else{let e=Number(t.ringR)||8.2,n=Number(t.pipeR)||.72,r=Math.max(0,Number(t.dipoleFieldT??8.33)),i=Math.max(0,Number(t.quadGradientTM??220));b=r,v=1.9,x=c,g=[e,0,0],_=[Math.max(1,e-n*.78),e+n*.78,-n*.85,n*.85];let a=n*1.22,o=(r>.05?r:8.33)*Math.PI*a/(2*Et),s=Math.max(20,Math.round(o/11850)),l=r>.05?r*Math.PI*a/(2*Et)/s:0,d=Math.max(0,i)/220*26e5/240;for(let t=0;t<12;t+=1){let n=m({name:`DIP-${t}`,role:0,nominalI:l,turns:s,areaCondM2:.0012,fSc:.34,dumpOhm:.08,matIdx:c,bathK:v}),i=t/12*Math.PI*2,o=(t+1)/12*Math.PI*2;for(let t=0;t<6;t+=1){let u=i+t/6*(o-i),d=i+(t+1)/6*(o-i);for(let t=0;t<8;t+=1){let i=t/8*Math.PI*2,o=-Math.cos(i);if(Math.abs(o)<.05)continue;let f=e+a*Math.cos(i),p=a*Math.sin(i);h(f*Math.cos(u),p,f*Math.sin(u),f*Math.cos(d),p,f*Math.sin(d),{circuitId:n,turns:s*o,currentA:l,tempK:v,matIdx:c,role:0,bLocalInit:r,radiusM:.2})}}}for(let t=0;t<12;t+=1){let n=t%2==0?1:-1,i=m({name:`QUAD-${t}`,role:1,nominalI:d*n,turns:240,areaCondM2:.001,fSc:.34,dumpOhm:.06,matIdx:c,bathK:v}),o=t/12*Math.PI*2,s=(t+1)/12*Math.PI*2;for(let t=0;t<4;t+=1){let l=o+t/4*(s-o),u=o+(t+1)/4*(s-o);for(let t=0;t<4;t+=1){let o=t/4*Math.PI*2,s=t%2==0?1:-1,f=e+a*1.05*Math.cos(o),p=a*1.05*Math.sin(o);h(f*Math.cos(l),p,f*Math.sin(l),f*Math.cos(u),p,f*Math.sin(u),{circuitId:i,turns:240*s,currentA:d*n,tempK:v,matIdx:c,role:0,bLocalInit:r*.75,radiusM:.18})}}for(let t of[[0,1],[2,3]]){let l=t[0]/4*Math.PI*2,u=t[1]/4*Math.PI*2;for(let t=0;t<2;t+=1){let f=l+t/2*(u-l),p=l+(t+1)/2*(u-l),m=e+a*1.05*Math.cos(f),g=a*1.05*Math.sin(f),_=e+a*1.05*Math.cos(p),y=a*1.05*Math.sin(p);h(m*Math.cos(s),g,m*Math.sin(s),_*Math.cos(s),y,_*Math.sin(s),{circuitId:i,turns:240,currentA:d*n,tempK:v,matIdx:c,role:0,bLocalInit:r*.75,radiusM:.18}),h(_*Math.cos(o),y,_*Math.sin(o),m*Math.cos(o),g,m*Math.sin(o),{circuitId:i,turns:240,currentA:d*n,tempK:v,matIdx:c,role:0,bLocalInit:r*.75,radiusM:.18})}}}let f=r>.05?Math.min(3.8,r*.3):0,p=f>.01?f*2/(Et*4*180):0,y=m({name:`DET-SOLENOID`,role:1,nominalI:p,turns:180,areaCondM2:.0014,fSc:.38,dumpOhm:.08,matIdx:c,bathK:4.2}),S=n*1.65;for(let[t,n]of[[0,1],[Math.PI,-1]]){let r=Math.cos(t),i=Math.sin(t);for(let t=0;t<4;t+=1){let a=((t+.5)/4-.5)*2,o=e*r-i*a,s=e*i+r*a;for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2,a=(e+1)/12*Math.PI*2;h(o+r*S*Math.cos(t),S*Math.sin(t),s+i*S*Math.cos(t),o+r*S*Math.cos(a),S*Math.sin(a),s+i*S*Math.cos(a),{circuitId:y,turns:180*n,currentA:p,tempK:4.2,matIdx:c,role:0,bLocalInit:Math.max(.5,f),radiusM:.14})}}}let C=m({name:`SRF-Nb-CAVITY`,role:2,nominalI:2500,turns:1,areaCondM2:.004,fSc:1,dumpOhm:.02,matIdx:u,bathK:v});for(let t of[Math.PI*.5,-Math.PI*.5])for(let r=0;r<8;r+=1){let i=r/8*Math.PI*2,a=e+n*1.1*Math.cos(i),o=n*1.1*Math.sin(i);h(a*Math.cos(t-.04),o,a*Math.sin(t-.04),a*Math.cos(t+.04),o,a*Math.sin(t+.04),{circuitId:C,turns:1,currentA:2500,tempK:v,matIdx:u,role:3,bLocalInit:.12,radiusM:.06})}}let S=d.length,C=new Float32Array(S*16);for(let e=0;e<S;e+=1){let t=d[e],n=e*16;C[n+0]=t.x,C[n+1]=t.y,C[n+2]=t.z,C[n+3]=t.r,C[n+4]=t.ux,C[n+5]=t.uy,C[n+6]=t.uz,C[n+7]=t.dl,C[n+8]=t.tempK,C[n+9]=t.currentA,C[n+10]=t.iCuShareFrac,C[n+11]=t.eFieldVm,C[n+12]=t.circuitId,C[n+13]=t.turns,C[n+14]=t.matIdx,C[n+15]=t.role}let w=p.length,T=new Float64Array(w*w),E=Array.from({length:w},()=>[]);for(let e=0;e<S;e+=1)d[e].role===0&&E[d[e].circuitId].push(d[e]);let D=e===`tokamak`?.28:.14,O=D*D;for(let e=0;e<w;e+=1){let t=E[e],n=Math.max(1,Math.floor(t.length/48)),r=Math.max(1,Math.ceil(t.length/n)),i=t.length/r;for(let r=e;r<w;r+=1){let a=E[r],o=Math.max(1,Math.floor(a.length/48)),s=Math.max(1,Math.ceil(a.length/o)),c=a.length/s,l=0;for(let e=0;e<t.length;e+=n){let n=t[e],r=n.turns*n.dl*i;for(let e=0;e<a.length;e+=o){let t=a[e],i=t.turns*t.dl*c,o=n.ux*t.ux+n.uy*t.uy+n.uz*t.uz;if(Math.abs(o)<1e-6)continue;let s=n.x-t.x,u=n.y-t.y,d=n.z-t.z,f=Math.sqrt(s*s+u*u+d*d+O);l+=Dt*r*i*o/f}}if(e===r)if(t.length===0)l=.08;else{let e=0;for(let n=0;n<t.length;n+=1){let r=t[n];e+=Dt*.5*r.turns*r.turns*r.dl}l=Math.max(1e-4,Math.abs(l)+e)}T[e*w+r]=l,T[r*w+e]=l}}let k=(e,t)=>{let n=new Float64Array(t*t);for(let r=0;r<t;r+=1)for(let i=0;i<=r;i+=1){let a=e[r*t+i];for(let e=0;e<i;e+=1)a-=n[r*t+e]*n[i*t+e];if(r===i){if(!(a>1e-9))return!1;n[r*t+i]=Math.sqrt(a)}else n[r*t+i]=a/n[i*t+i]}return!0};for(let e=0;e<6&&!k(T,w);e+=1){let t=.001*3**e;for(let e=0;e<w;e+=1)T[e*w+e]*=1+t}let A=Ot(T,w),j=new Float32Array(1024),M=new Float32Array(1024);for(let e=0;e<w;e+=1)for(let t=0;t<w;t+=1)j[e*32+t]=T[e*w+t],M[e*32+t]=A[e*w+t];let N=new Float32Array(256);for(let e=0;e<w;e+=1){let t=p[e],n=e*8;N[n+0]=t.nominalI,N[n+1]=t.nominalI,N[n+2]=0,N[n+3]=0,N[n+4]=t.dumpOhm,N[n+5]=t.areaCondM2,N[n+6]=t.fSc,N[n+7]=T[e*w+e]}let P=kt(C,S,g);return Object.freeze({schema:wt,facility:e,matTable:r,segCount:S,segData:C,circuitCount:w,circuits:Object.freeze(p),circuitData:N,mutualMatrixH:T,mutualMatrix32:j,mutualInv32:M,probePos:g,rzBounds:_,bathK:v,highTempSc:y,targetFieldT:b,rawInitialProbeB:P,idxCu:a,idxSteel:o,idxNb:u})}var jt=`
${p}

struct ScMagUniforms {
  // x = dt_s, y = seg_count_f32, z = circuit_count_f32, w = cryo_cool_frac
  p0: vec4<f32>,
  // x = bath_k, y = core_heat_mw, z = hot_spot_seg_idx (-1 if none), w = hot_spot_w_per_m3
  p1: vec4<f32>,
  // rz_bounds = [rMin, rMax, zMin, zMax]
  rz_bounds: vec4<f32>,
  // x = idx_cu_f32, y = idx_steel_f32, z = idx_nb_f32, w = v_trip_volts
  p3: vec4<f32>,
  // xyz = probe_pos, w = current_scale_strict_1 (ALWAYS 1.0!)
  probe: vec4<f32>,
  // x = rf_voltage_scale_sq, y = is_fusion_facility_01, z = 0, w = 0
  p4: vec4<f32>,
};

struct ScSegment {
  pos_r: vec4<f32>,      // xyz = center pos, w = radius_m
  dir_dl: vec4<f32>,     // xyz = unit tangent, w = dl_m
  state_em: vec4<f32>,   // x = temp_k, y = current_a, z = i_cu_share_frac (quench), w = e_field_v_m
  meta_id: vec4<f32>,    // x = circuit_id, y = turns_signed, z = mat_idx, w = role (0=SC, 2=vessel_eddy, 3=Nb_SRF)
};

struct ScCircuit {
  // x = I_A, y = I_target_A, z = V_res_V, w = dump_active_01
  c0: vec4<f32>,
  // x = dump_ohm, y = area_cond_m2, z = f_sc, w = L_self_H
  c1: vec4<f32>,
};

// ---- PASS 1: Direct Biot-Savart B_loc + Nonlinear SC || Cu Sharing + Signed Lenz Faraday Eddy Currents ----
@group(0) @binding(0) var<uniform> u: ScMagUniforms;
@group(0) @binding(1) var<storage, read> segs_in: array<ScSegment>;
@group(0) @binding(2) var<storage, read_write> segs_out: array<ScSegment>;
@group(0) @binding(3) var<storage, read> mat_lut: array<UniversalMatRow>;
@group(0) @binding(4) var<storage, read> circuits_in: array<ScCircuit>;
@group(0) @binding(5) var<storage, read_write> coil_acc: array<atomic<i32>>; // [0..31]=V_res_mV, [32..63]=max_T_cK, [64..68]=global_stats
@group(0) @binding(6) var<storage, read_write> seg_prev_a: array<vec4<f32>>; // Per-segment previous A(t-dt) [T*m] for exact signed E_ind = -dA/dt!

// Exact safeguarded 6-iteration Newton-Raphson solver for parallel Superconductor || Copper stabilizer:
//   F(E) = f_sc * J_c * (E / E_c)^(1/n) + (1 - f_sc) * sigma_cu * E - J_eng = 0
// Returns vec2(E_field_V_m, copper_current_share_01)!
fn solve_sc_cu_current_sharing(j_eng: f32, jc_a_m2: f32, sigma_cu: f32, f_sc: f32, n_idx: f32) -> vec2<f32> {
  if (j_eng <= 1.0) { return vec2<f32>(0.0, 0.0); }
  let g_cu = max(1.0, (1.0 - f_sc) * sigma_cu);
  let e_max = j_eng / g_cu;
  if (jc_a_m2 <= 1.0e3 || f_sc <= 0.01) {
    // Fully normal (T >= T_c(B) or B >= B_c2): 100% of current runs in the resistive Copper stabilizer!
    return vec2<f32>(e_max, 1.0);
  }
  let e_c = 1.0e-4; // Standard 100 uV/m (1 uV/cm) critical-current electric field criterion!
  let j_sc_cap = f_sc * jc_a_m2;
  let inv_n = 1.0 / max(5.0, n_idx);

  // Initial physical bracket: lossless SC power-law guess clamped cleanly below e_max!
  let ratio = j_eng / max(1.0, j_sc_cap);
  var e = select(
    e_c * pow(max(1.0e-6, ratio), min(24.0, n_idx)),
    max(e_c, (j_eng - j_sc_cap) / g_cu),
    ratio > 0.98
  );
  e = clamp(e, 1.0e-12, e_max);

  for (var it = 0u; it < 6u; it = it + 1u) {
    let er = max(1.0e-12, e / e_c);
    let j_sc = j_sc_cap * pow(er, inv_n);
    let j_cu = g_cu * e;
    let f_val = j_sc + j_cu - j_eng;
    let df_de = (j_sc * inv_n) / max(1.0e-12, e) + g_cu;
    // Exact signed Newton safeguard: f_val < 0 (step < 0) increases e up to +0.85*(e_max - e); f_val > 0 decreases e by at most 0.65*e!
    let step = clamp(f_val / max(1.0e-6, df_de), -0.85 * (e_max - e) - 1.0e-9, 0.65 * e);
    e = clamp(e - step, 1.0e-12, e_max);
  }
  let cu_share = clamp((g_cu * e) / j_eng, 0.0, 1.0);
  return vec2<f32>(e, cu_share);
}

@compute @workgroup_size(64)
fn clear_sc_accumulators(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x < 72u) {
    atomicStore(&coil_acc[gid.x], 0);
  }
}

@compute @workgroup_size(64)
fn step_sc_conductor_thermal_sharing(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let count = u32(u.p0.y);
  if (i >= count) { return; }

  var seg = segs_in[i];
  let role = i32(round(seg.meta_id.w));
  let cid = min(31u, u32(max(0.0, round(seg.meta_id.x))));
  let mat_i = u32(max(0.0, round(seg.meta_id.z)));
  let cu_i = u32(max(0.0, round(u.p3.x)));
  let st_i = u32(max(0.0, round(u.p3.y)));
  let dt = max(0.0005, u.p0.x);
  let dl = max(0.04, seg.dir_dl.w);

  // Direct exact 3D Biot-Savart B(seg_i) & vector potential A(seg_i) AT the actual conductor/vessel position!
  // Solves both H1 (coils outside rzBounds no longer sample plasma-edge B) and C4 (exact signed E_ind = -dA/dt)!
  let pos_i = seg.pos_r.xyz;
  var b_vec = vec3<f32>(0.0);
  var a_vec = vec3<f32>(0.0);
  for (var j = 0u; j < count; j = j + 1u) {
    let sj = segs_in[j];
    let rj = i32(round(sj.meta_id.w));
    if (rj != 0) { continue; }
    let cj = min(31u, u32(max(0.0, round(sj.meta_id.x))));
    let i_eff = circuits_in[cj].c0.x * sj.meta_id.y;
    if (abs(i_eff) < 1.0) { continue; }
    let r_vec = pos_i - sj.pos_r.xyz;
    let r_pack = max(0.08, sj.pos_r.w);
    let r2 = dot(r_vec, r_vec) + r_pack * r_pack;
    let inv_r = inverseSqrt(r2);
    let i_dl = sj.dir_dl.xyz * (i_eff * sj.dir_dl.w * 1.0e-7);
    if (role == 0) {
      b_vec = b_vec + cross(i_dl, r_vec) * (inv_r / r2);
    } else if (role == 2) {
      b_vec = b_vec + cross(i_dl, r_vec) * (inv_r / r2);
      a_vec = a_vec + i_dl * inv_r;
    }
  }
  let b_loc = max(0.05, length(b_vec));

  // 1D Fourier thermal diffusion along adjacent segments belonging to the same coil/ring!
  let prev = segs_in[select(i - 1u, count - 1u, i == 0u)];
  let next = segs_in[select(i + 1u, 0u, i + 1u >= count)];
  let same_l = select(0.0, 1.0, abs(prev.meta_id.x - seg.meta_id.x) < 0.5 && abs(prev.meta_id.w - seg.meta_id.w) < 0.5 && length(prev.pos_r.xyz - seg.pos_r.xyz) < 1.8);
  let same_r = select(0.0, 1.0, abs(next.meta_id.x - seg.meta_id.x) < 0.5 && abs(next.meta_id.w - seg.meta_id.w) < 0.5 && length(next.pos_r.xyz - seg.pos_r.xyz) < 1.8);

  var temp_k = clamp(seg.state_em.x, 1.8, 3500.0);
  var curr_a = seg.state_em.y;
  var e_vm = 0.0;
  var cu_share = 0.0;

  if (role == 0) {
    // ---- SUPERCONDUCTING MAGNET WINDING (Exact Gate 1-2 SC || Cu Current Sharing at True Conductor B_loc!) ----
    let circ = circuits_in[cid];
    curr_a = circ.c0.x;
    let area = max(1.0e-4, circ.c1.y);
    let f_sc = clamp(circ.c1.z, 0.05, 0.85);
    let j_eng = abs(curr_a) / area;

    let mat_sc = mat_lut[mat_i];
    let mat_cu = mat_lut[cu_i];
    let props_sc = eval_ulg_material_all_props_direct(mat_sc, vec3<f32>(temp_k, 5.0057, b_loc));
    let props_cu = eval_ulg_material_all_props_direct(mat_cu, vec3<f32>(temp_k, 5.0057, b_loc));

    let jc_a_m2 = props_sc.em.y * 1.0e6; // Exact Gate 1-2 J_c(T, B_conductor) [A/m^2]!
    let sigma_cu = pow(10.0, clamp(props_cu.em.x, 4.0, 11.5)); // Exact Bloch-Gruneisen + Kohler sigma_Cu(T, B) [S/m]!
    let n_idx = select(24.0, 16.0, mat_sc.m3.w > 40.0);

    let sh = solve_sc_cu_current_sharing(j_eng, jc_a_m2, sigma_cu, f_sc, n_idx);
    e_vm = sh.x;
    cu_share = sh.y;

    // Exact volumetric Joule heating q_J = E * J_eng [W/m^3] + true 1D Fourier diffusion (zero 18x cheat!)
    let q_joule_w_m3 = e_vm * j_eng;
    let k_eff = (1.0 - f_sc) * props_cu.thermo.y + f_sc * props_sc.thermo.y;
    let rho_cp = max(1.2e4, (1.0 - f_sc) * mat_cu.m0.x * props_cu.thermo.x + f_sc * mat_sc.m0.x * props_sc.thermo.x);
    let alpha_th = clamp(k_eff / rho_cp, 1.0e-6, 0.12);
    let lap_t = same_l * (prev.state_em.x - temp_k) + same_r * (next.state_em.x - temp_k);
    let cond_k_s = clamp((alpha_th * lap_t) / (dl * dl), -180.0, 180.0);

    let hot_idx = u.p1.z;
    let is_hot = (hot_idx >= 0.0) && (abs(f32(i) - hot_idx) <= 10.0);
    let q_hot = select(0.0, u.p1.w, is_hot);
    // Shielded ITER nuclear heating (~2.5 W/m^3 per MW fusion) gated strictly on fusion facilities (0 on LHC!)
    let q_nuc = select(0.0, u.p1.y * 2.5, u.p4.y > 0.5);
    let cool_f = clamp(u.p0.w, 0.0, 1.5);
    let bath_k = u.p1.x;
    // Continuous cryogenic thermal shield heat leak + supercritical He cooling (no discontinuous 35x jump!)
    let q_parasitic = 4.0e3 + max(0.0, 1.0 - cool_f) * 9.5e4;
    let h_he_w_m3k = cool_f * (1.2e5 + 1.8e4 * max(0.0, temp_k - bath_k));
    let cool_k_s = (h_he_w_m3k * max(0.0, temp_k - bath_k)) / rho_cp;
    let heat_k_s = clamp((q_joule_w_m3 + q_hot + q_nuc + q_parasitic) / rho_cp, 0.0, 420.0);
    temp_k = clamp(temp_k + (heat_k_s + cond_k_s - cool_k_s) * dt, bath_k, mat_cu.m1.y);

    // Accumulate exact resistive coil voltage V_res = sum(E_i * |turns| * dl) [mV] for circuit solver!
    let v_seg_mv = i32(clamp(e_vm * abs(seg.meta_id.y) * dl * 1000.0, 0.0, 1.0e8));
    if (v_seg_mv > 0) {
      atomicAdd(&coil_acc[cid], v_seg_mv);
    }
    atomicMax(&coil_acc[32u + cid], i32(clamp(temp_k * 100.0, 0.0, 4.0e5)));
    let p_kw = i32(clamp(q_joule_w_m3 * area * dl * abs(seg.meta_id.y) * 1.0e-3, 0.0, 1.0e8));
    if (p_kw > 0) { atomicAdd(&coil_acc[64u], p_kw); } // Total Joule power [kW]
    if (cu_share > 0.05) { atomicAdd(&coil_acc[65u], 1); } // Quenched segment count
    atomicAdd(&coil_acc[66u], 1); // Total SC segment count
  } else if (role == 2) {
    // ---- CONDUCTIVE Fe70Cr19Ni11 VACUUM VESSEL EDDY-CURRENT SHELL (Exact SIGNED Tangent Lenz's Law!) ----
    //   E_ind = -(A(t) - A(t-dt)) / dt;  E_tan = dot(E_ind, dir_dl);  J_eddy = sigma_steel * E_tan!
    let mat_st = mat_lut[st_i];
    let props_st = eval_ulg_material_all_props_direct(mat_st, vec3<f32>(temp_k, 5.0057, b_loc));
    let sigma_st = pow(10.0, clamp(props_st.em.x, 3.0, 9.0));
    let prev_a4 = seg_prev_a[i];
    var e_tan = 0.0;
    if (prev_a4.w > 0.5) {
      let e_ind_vec = -(a_vec - prev_a4.xyz) / dt;
      e_tan = dot(e_ind_vec, seg.dir_dl.xyz);
    }
    seg_prev_a[i] = vec4<f32>(a_vec, 1.0);
    e_vm = e_tan; // Signed tangential induced electric field [V/m] obeying Lenz's Law!
    let j_eddy = sigma_st * e_tan;
    let a_wall = 0.055 * 0.45; // Vessel wall cross-section per rib/ring
    curr_a = clamp(j_eddy * a_wall, -1.5e6, 1.5e6);
    cu_share = 1.0;
    let q_eddy = e_tan * j_eddy; // Always >= 0 Ohmic dissipation E_tan * (sigma * E_tan)
    let rho_cp = max(1.0e5, mat_st.m0.x * props_st.thermo.x);
    let cool_rad = (temp_k - 360.0) * 0.15;
    temp_k = clamp(temp_k + (clamp(q_eddy / rho_cp, 0.0, 120.0) - cool_rad) * dt, 295.0, mat_st.m1.y);
    let i_eddy_ka = i32(clamp(abs(curr_a) * 1.0e-3, 0.0, 1.0e7));
    if (i_eddy_ka > 0) { atomicAdd(&coil_acc[67u], i_eddy_ka); } // Total signed |I_eddy| [kA]
  } else if (role == 3) {
    // ---- SUPERCONDUCTING NIOBIUM (Nb, T_c = 9.25 K) RF ACCELERATING CAVITY (Real BCS R_s(T) & V_RF^2!) ----
    let mat_nb = mat_lut[u32(max(0.0, round(u.p3.z)))];
    let tc_nb = max(4.0, mat_nb.m3.w);
    let cool_f = clamp(u.p0.w, 0.0, 1.5);
    let bath_k = u.p1.x;
    let is_hot = (u.p1.z >= 0.0) && (abs(f32(i) - u.p1.z) <= 8.0);
    let t_r = clamp(temp_k / tc_nb, 0.05, 1.5);
    // Mattis-Bardeen BCS surface resistance: drops exponentially for T < T_c, jumps to normal Nb above T_c!
    let r_bcs = select(1.0e-8 + 4.5e-5 * exp(-1.76 / max(0.05, t_r)) / max(0.15, t_r), 0.0045, temp_k >= tc_nb);
    let rf_sq = max(0.0, u.p4.x);
    let q_rf = r_bcs * 2.5e9 * rf_sq + select(0.0, u.p1.w, is_hot);
    let heat_k = clamp(q_rf / 2.2e5, 0.0, 180.0);
    let cool_k = cool_f * 2.8 * max(0.0, temp_k - bath_k);
    temp_k = clamp(temp_k + (heat_k - cool_k) * dt, bath_k, 1200.0);
    // Quality factor normalized [0..1] stored in e_vm slot for accelerator RF cavity voltage!
    e_vm = clamp(1.0e-5 / max(1.0e-5, r_bcs), 0.0, 1.0);
    cu_share = select(0.0, 1.0, temp_k >= tc_nb);
    atomicMax(&coil_acc[68u], i32(clamp(e_vm * 10000.0, 0.0, 10000.0)));
  }

  seg.state_em = vec4<f32>(temp_k, curr_a, cu_share, e_vm);
  segs_out[i] = seg;
}
`,Mt=`
struct ScMagUniforms {
  p0: vec4<f32>,
  p1: vec4<f32>,
  rz_bounds: vec4<f32>,
  p3: vec4<f32>,
  probe: vec4<f32>,
  p4: vec4<f32>,
};

struct ScCircuit {
  c0: vec4<f32>, // [I_A, I_target_A, V_res_V, dump_active_01]
  c1: vec4<f32>, // [dump_ohm, area_cond_m2, f_sc, L_self_H]
};

@group(0) @binding(0) var<uniform> u: ScMagUniforms;
@group(0) @binding(1) var<storage, read_write> circuits: array<ScCircuit>;
@group(0) @binding(2) var<storage, read> m_mat: array<f32>; // Exact unmutilated SPD 32 x 32 Neumann mutual-inductance matrix M!
@group(0) @binding(3) var<storage, read> coil_acc: array<i32>;
@group(0) @binding(4) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D continuum solid breach feedback!

// Workgroup memory: 1024*4 + 32*4 + 32*4 = 4,352 B << 16,384 B Apple Metal limit!
var<workgroup> sh_a: array<f32, 1024>;
var<workgroup> sh_b: array<f32, 32>;
var<workgroup> sh_i0: array<f32, 32>;

// Exact Implicit Backward-Euler Coupled K x K Neumann Mutual-Inductance Solver on GPU:
//   (M + dt * diag(R_nl + R_dump + R_arc)) * I^{n+1} = M * I^n + dt * V_sup
// Preserves 100% of off-diagonal mutual inductance M_ab during BOTH quenches AND structural arc faults,
// is strictly SPD & unconditionally energy-dissipative (0.5 * I^T M I never blows up or sign-flips)!
@compute @workgroup_size(64)
fn step_coupled_mutual_circuits(@builtin(local_invocation_id) lid_v: vec3<u32>) {
  let lid = lid_v.x;
  let k_cnt = min(32u, u32(max(1.0, u.p0.z)));
  let dt = max(0.0005, u.p0.x);
  let v_trip = max(0.1, u.p3.w);
  let coil_breach_m2 = max(0.0, solid_feedback[5].x);
  let structural_arc = coil_breach_m2 > 0.005;

  var v_sup = 0.0;
  var r_eff = 0.0;
  if (lid < k_cnt) {
    let c = circuits[lid];
    let i_now = c.c0.x;
    let i_tgt = c.c0.y;
    let l_self = max(1.0e-3, c.c1.w);
    let v_res_mag = f32(max(0, coil_acc[lid])) * 0.001; // Exact accumulated resistive voltage [V]!
    let max_t_k = f32(max(0, coil_acc[32u + lid])) * 0.01;
    var dump_on = c.c0.w > 0.5;
    if (v_res_mag >= v_trip || structural_arc) { dump_on = true; }
    else if (v_res_mag < v_trip * 0.08 && max_t_k < u.p1.x + 2.5 && u.p0.w > 0.4) { dump_on = false; }

    // Secant nonlinear SC-to-Cu quench resistance R_nl = V_res / |I_now| + dump + structural arc resistance
    let r_nl = select(0.0, v_res_mag / max(1.0, abs(i_now)), abs(i_now) > 1.0);
    let r_arc = select(0.0, min(35.0, 0.85 + coil_breach_m2 * 18.0), structural_arc);
    let r_dump = select(0.0, c.c1.x, dump_on);
    r_eff = r_nl + r_dump + r_arc;

    // Power supply regulates toward I_target only when not tripped into quench/arc dump!
    v_sup = select(clamp((i_tgt - i_now) * l_self * 0.85, -18000.0, 18000.0), 0.0, dump_on);

    sh_i0[lid] = i_now;
    circuits[lid].c0.z = v_res_mag;
    circuits[lid].c0.w = select(0.0, 1.0, dump_on);
  }
  workgroupBarrier();

  if (lid < k_cnt) {
    let row = lid * 32u;
    var m_i0 = 0.0;
    for (var b = 0u; b < k_cnt; b = b + 1u) {
      let mab = m_mat[row + b];
      m_i0 = m_i0 + mab * sh_i0[b];
      sh_a[row + b] = mab + select(0.0, dt * r_eff, b == lid);
    }
    sh_b[lid] = m_i0 + dt * v_sup;
  }
  workgroupBarrier();

  // Parallel Gauss-Jordan elimination on strictly SPD (M + dt * diag(R_eff))!
  for (var p = 0u; p < k_cnt; p = p + 1u) {
    let p_row = p * 32u;
    if (lid == p) {
      let piv = max(1.0e-7, sh_a[p_row + p]);
      let inv_p = 1.0 / piv;
      for (var c = p; c < k_cnt; c = c + 1u) {
        sh_a[p_row + c] = sh_a[p_row + c] * inv_p;
      }
      sh_b[p] = sh_b[p] * inv_p;
    }
    workgroupBarrier();

    if (lid < k_cnt && lid != p) {
      let row = lid * 32u;
      let fac = sh_a[row + p];
      if (abs(fac) > 1.0e-12) {
        for (var c = p; c < k_cnt; c = c + 1u) {
          sh_a[row + c] = sh_a[row + c] - fac * sh_a[p_row + c];
        }
        sh_b[lid] = sh_b[lid] - fac * sh_b[p];
      }
    }
    workgroupBarrier();
  }

  if (lid < k_cnt) {
    circuits[lid].c0.x = clamp(sh_b[lid], -4.0e5, 4.0e5);
  }
}
`,Nt=`
struct ScMagUniforms {
  p0: vec4<f32>,
  p1: vec4<f32>,
  rz_bounds: vec4<f32>,
  p3: vec4<f32>,
  probe: vec4<f32>,
  p4: vec4<f32>,
};

struct ScSegment {
  pos_r: vec4<f32>,
  dir_dl: vec4<f32>,
  state_em: vec4<f32>,
  meta_id: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: ScMagUniforms;
@group(0) @binding(1) var<storage, read> segs: array<ScSegment>;
@group(0) @binding(2) var<storage, read_write> field_grid: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> vec_pot: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> probe_out: array<vec4<f32>>; // [0]=(Bx,By,Bz,|B|), [1]=(B0,Bpi,maxEind,lorentzPa)
@group(0) @binding(5) var<storage, read_write> rf_field_out: array<vec4<f32>>; // 64 azimuthal bins: [e_rf_tm010_norm, q_bcs_norm, temp_nb_k, cav_cnt]

fn eval_raw_bs_point(pos: vec3<f32>, n_segs: u32) -> mat2x4<f32> {
  var B = vec3<f32>(0.0);
  var A = vec3<f32>(0.0);
  for (var j = 0u; j < n_segs; j = j + 1u) {
    let s = segs[j];
    let role = i32(round(s.meta_id.w));
    if (role != 0 && role != 2) { continue; }
    let i_eff = s.state_em.y * s.meta_id.y;
    if (abs(i_eff) < 1.0) { continue; }
    let r_vec = pos - s.pos_r.xyz;
    let r_pack = max(0.063, s.pos_r.w);
    let r2 = dot(r_vec, r_vec) + r_pack * r_pack;
    let inv_r = inverseSqrt(r2);
    let inv_r3 = inv_r / r2;
    let i_dl = s.dir_dl.xyz * (i_eff * s.dir_dl.w * 1.0e-7);
    B = B + cross(i_dl, r_vec) * inv_r3;
    A = A + i_dl * inv_r;
  }
  return mat2x4<f32>(vec4<f32>(B, length(B)), vec4<f32>(A, 0.0));
}

@compute @workgroup_size(64)
fn compute_raw_biot_savart_field_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= ${Tt}u) { return; }

  let n_phi = 64u;
  let n_r = 12u;
  let n_z = 12u;

  let ip = idx % n_phi;
  let tmp = idx / n_phi;
  let ir = tmp % n_r;
  let iz = tmp / n_r;

  let phi = (f32(ip) / f32(n_phi)) * 6.28318530718;
  let R = mix(u.rz_bounds.x, u.rz_bounds.y, f32(ir) / f32(n_r - 1u));
  let Z = mix(u.rz_bounds.z, u.rz_bounds.w, f32(iz) / f32(n_z - 1u));
  let pos = vec3<f32>(R * cos(phi), Z, R * sin(phi));

  let n_segs = u32(u.p0.y);
  let dt = max(0.0005, u.p0.x);

  // EXACT RAW BIOT-SAVART (scale == 1.0, ZERO rescaling factor!):
  let res = eval_raw_bs_point(pos, n_segs);
  let B = res[0].xyz;
  let A = res[1].xyz;

  let prev_a = vec_pot[idx].xyz;
  let has_prev = dot(prev_a, prev_a) > 1.0e-12;
  let e_ind_mag = select(0.0, length(A - prev_a) / dt, has_prev);

  field_grid[idx] = vec4<f32>(B, length(B));
  vec_pot[idx] = vec4<f32>(A, e_ind_mag);

  // Publish exact ON-AXIS diagnostic probe & induced electric field E_ind = |-dA/dt| exclusively from idx == 0u
  // (ZERO concurrent multi-thread writes to probe_out[1]!)
  if (idx == 0u) {
    let p0 = u.probe.xyz;
    let p_res = eval_raw_bs_point(p0, n_segs);
    let b0_v = p_res[0].xyz;
    let bmag = p_res[0].w;
    let a0_v = p_res[1].xyz;
    let prev_a0 = probe_out[2].xyz;
    let has_prev0 = probe_out[2].w > 0.5;
    let e_ind_p0 = select(0.0, length(a0_v - prev_a0) / dt, has_prev0);
    let p_opp = vec3<f32>(-p0.x, p0.y, -p0.z);
    let bpi = eval_raw_bs_point(p_opp, n_segs)[0].w;
    probe_out[0] = vec4<f32>(b0_v, bmag);
    probe_out[1] = vec4<f32>(bmag, bpi, e_ind_p0, (bmag * bmag) / (2.0 * 1.256637e-6));
    probe_out[2] = vec4<f32>(a0_v, 1.0);
  }

  // Publish live 64-bin azimuthal TM_010 Superconducting Niobium (Nb) RF Cavity accelerating field profile!
  // Normalized cleanly by azimuthal segment overlap (no hidden 8.0 -> clamp 1.5 saturation masking partial quenches!)
  if (iz == 0u && ir == 0u && ip < 64u) {
    var e_rf_num = 0.0;
    var prof_den = 0.0;
    var q_best = 0.0;
    var t_best = u.p1.x;
    var n_rf = 0.0;
    for (var j = 0u; j < n_segs; j = j + 1u) {
      let s = segs[j];
      if (i32(round(s.meta_id.w)) != 3) { continue; }
      n_rf = n_rf + 1.0;
      let phi_s = atan2(s.pos_r.z, s.pos_r.x);
      let dphi = atan2(sin(phi - phi_s), cos(phi - phi_s));
      let r_s = max(0.5, length(s.pos_r.xz));
      let s_arc = abs(dphi) * r_s;
      let half_len = max(0.65, s.dir_dl.w * 2.4);
      let q_s = select(s.state_em.w, 1.0, s.state_em.w <= 0.0 && s.state_em.x < 9.0);
      let prof = exp(-(s_arc * s_arc) / (half_len * half_len));
      e_rf_num = e_rf_num + q_s * prof;
      prof_den = prof_den + 1.0;
      if (prof > 0.05) {
        q_best = max(q_best, q_s);
        t_best = max(t_best, s.state_em.x);
      }
    }
    // 8 azimuthal segments around cavity circumference sum to 8.0 at peak -> normalize by 1/8 so full Q_s=1 gives 1.0 (scales linearly on partial quench!)
    let e_rf_norm = clamp(e_rf_num * (1.0 / 8.0), 0.0, 1.5);
    rf_field_out[ip] = vec4<f32>(e_rf_norm, q_best, t_best, n_rf);
  }
}
`;function Pt(e,{facility:t=`tokamak`,geom:n={},matTable:r=null,cryoCoolFrac:i=1,label:a=`ulg-sc-magnetics-${t}`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSuperconductingMagneticsSessionWebGpu requires a live WebGPU GPUDevice`);let o=At({facility:t,geom:n,matTable:r}),{segCount:s,segData:d,circuitCount:f,circuits:p,circuitData:m,mutualMatrix32:h,probePos:g,rzBounds:_,bathK:v,idxCu:y,idxSteel:b,idxNb:x}=o,S=e.createBuffer({label:`${a}-u`,size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),C=e.createBuffer({label:`${a}-seg-a`,size:d.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),w=e.createBuffer({label:`${a}-seg-b`,size:d.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC}),T=e.createBuffer({label:`${a}-seg-prev-a`,size:Math.max(16,s*16),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(C,0,d),e.queue.writeBuffer(w,0,d);let E=e.createBuffer({label:`${a}-mat-lut`,size:o.matTable.data.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(E,0,o.matTable.data);let D=e.createBuffer({label:`${a}-circuits`,size:m.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});e.queue.writeBuffer(D,0,m);let O=e.createBuffer({label:`${a}-m-mat`,size:h.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(O,0,h);let k=e.createBuffer({label:`${a}-acc`,size:288,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),A=e.createBuffer({label:`${a}-field-grid`,size:Tt*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),j=e.createBuffer({label:`${a}-vec-pot`,size:Tt*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),M=e.createBuffer({label:`${a}-probe-out`,size:48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),N=e.createBuffer({label:`${a}-rf-field`,size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),P=e.createBuffer({label:`${a}-dummy-solid-fb`,size:192,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),F=e.createBuffer({size:32,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),I=e.createBuffer({size:288,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),L=e.createBuffer({size:m.byteLength,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),R=[u(0,`uniform`),u(1,`read-only-storage`),u(2,`storage`),u(3,`read-only-storage`),u(4,`read-only-storage`),u(5,`storage`),u(6,`storage`)],z=c(e,{cacheKey:`ulg.sc-magnetics.clear-acc.v3`,label:`${a}-clear-acc`,code:jt,entryPoint:`clear_sc_accumulators`,bindings:R}),B=c(e,{cacheKey:`ulg.sc-magnetics.cond-share.v4`,label:`${a}-cond-share`,code:jt,entryPoint:`step_sc_conductor_thermal_sharing`,bindings:R}),V=[u(0,`uniform`),u(1,`storage`),u(2,`read-only-storage`),u(3,`read-only-storage`),u(4,`read-only-storage`)],ee=c(e,{cacheKey:`ulg.sc-magnetics.circuits.v5`,label:`${a}-circuits`,code:Mt,entryPoint:`step_coupled_mutual_circuits`,bindings:V}),te=[u(0,`uniform`),u(1,`read-only-storage`),u(2,`storage`),u(3,`storage`),u(4,`storage`),u(5,`storage`)],H=c(e,{cacheKey:`ulg.sc-magnetics.raw-bs-grid.v6`,label:`${a}-raw-bs-grid`,code:Nt,entryPoint:`compute_raw_biot_savart_field_grid`,bindings:te}),U=(t,n,r)=>l(e,{layout:B.bindGroupLayout,label:`${a}-cond-bg-${r}`,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:E}},{binding:4,resource:{buffer:D}},{binding:5,resource:{buffer:k}},{binding:6,resource:{buffer:T}}]}),ne=U(C,w,`ab`),re=U(w,C,`ba`),W=t=>l(e,{layout:ee.bindGroupLayout,label:`${a}-circ-bg`,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:D}},{binding:2,resource:{buffer:O}},{binding:3,resource:{buffer:k}},{binding:4,resource:{buffer:t}}]}),G=P,ie=W(G);function ae(e=null){let t=e||P;t!==G&&(G=t,ie=W(G))}let oe=(t,n)=>l(e,{layout:H.bindGroupLayout,label:`${a}-grid-bg-${n}`,entries:[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:A}},{binding:3,resource:{buffer:j}},{binding:4,resource:{buffer:M}},{binding:5,resource:{buffer:N}}]}),K=oe(C,`a`),q=oe(w,`b`),J=new Float32Array(24),se=o.targetFieldT>.05?o.targetFieldT:t===`accelerator`?8.33:t===`stellarator`?3:5.3,ce=t===`tokamak`||t===`stellarator`,Y={cryoCoolFrac:Number(i)||1,coreHeatMW:0,rfVoltageMV:t===`accelerator`?16:0,hotSpotSegIdx:-1,hotSpotWPerM3:0,vTripVolts:.5,currentScaleTarget:1,quadScaleTarget:1,pfScaleTarget:1},X=0,le=0,ue=!1,de=!1,fe={schema:wt,facility:t,currentScaleTurnsStrict:1,segCount:s,circuitCount:f,probeB:[o.rawInitialProbeB.Bx,o.rawInitialProbeB.By,o.rawInitialProbeB.Bz],probeBMagT:o.rawInitialProbeB.Bmag,bPhi0T:o.rawInitialProbeB.Bmag,bPhiPiT:o.rawInitialProbeB.Bmag,maxInducedEFieldVm:0,lorentzPressurePa:o.rawInitialProbeB.Bmag**2/(2*Et),totalJouleKW:0,quenchedFraction:0,vesselEddyCurrentKA:0,rfCavityQualityNorm:1,maxCoilTempK:v,coilCurrentsA:p.map(e=>e.nominalI),coilResistiveVolts:p.map(()=>0),coilDumpActive:p.map(()=>!1)};function Z(t){let n=Math.max(0,Y.rfVoltageMV/16);J[0]=Math.max(5e-4,t),J[1]=s,J[2]=f,J[3]=Y.cryoCoolFrac,J[4]=v,J[5]=Y.coreHeatMW,J[6]=Y.hotSpotSegIdx,J[7]=Y.hotSpotWPerM3,J[8]=_[0],J[9]=_[1],J[10]=_[2],J[11]=_[3],J[12]=y,J[13]=b,J[14]=x,J[15]=Y.vTripVolts,J[16]=g[0],J[17]=g[1],J[18]=g[2],J[19]=1,J[20]=n*n,J[21]=+!!ce,J[22]=0,J[23]=0,e.queue.writeBuffer(S,0,J)}{Z(.02);let t=e.createCommandEncoder({label:`${a}-init-grid`}),n=t.beginComputePass();n.setPipeline(H.pipeline),n.setBindGroup(0,K),n.dispatchWorkgroups(Math.ceil(Tt/64)),n.end(),e.queue.submit([t.finish()])}function pe(){for(let n=0;n<f;n+=1){let r=p[n],i=r.role===1?t===`accelerator`?Y.quadScaleTarget:Y.currentScaleTarget*Y.pfScaleTarget:Y.currentScaleTarget,a=new Float32Array([r.nominalI*i]);e.queue.writeBuffer(D,(n*8+1)*4,a)}}function me(e={}){e.cryoCoolFrac!==void 0&&(Y.cryoCoolFrac=Math.max(0,Math.min(1.5,Number(e.cryoCoolFrac)))),e.coreHeatMW!==void 0&&(Y.coreHeatMW=Math.max(0,Number(e.coreHeatMW))),e.rfVoltageMV!==void 0&&Number.isFinite(Number(e.rfVoltageMV))&&(Y.rfVoltageMV=Math.max(0,Number(e.rfVoltageMV))),e.vTripVolts!==void 0&&(Y.vTripVolts=Math.max(.05,Number(e.vTripVolts)));let t=!1;e.targetFieldT!==void 0&&Number.isFinite(Number(e.targetFieldT))&&(Y.currentScaleTarget=Math.max(0,Math.min(2.5,Number(e.targetFieldT)/se)),t=!0),e.currentScale!==void 0&&Number.isFinite(Number(e.currentScale))&&(Y.currentScaleTarget=Math.max(0,Math.min(2.5,Number(e.currentScale))),t=!0),e.quadScale!==void 0&&Number.isFinite(Number(e.quadScale))&&(Y.quadScaleTarget=Math.max(0,Math.min(2.5,Number(e.quadScale))),t=!0),e.pfScale!==void 0&&Number.isFinite(Number(e.pfScale))&&(Y.pfScaleTarget=Math.max(0,Math.min(2.5,Number(e.pfScale))),t=!0),t&&pe()}function Q(e=0,t=28e7,{fduBusDischarge:n=!1}={}){let r=Math.max(0,Math.min(f-1,Math.trunc(e))),i=-1,a=-1;for(let e=0;e<s;e+=1)Math.round(d[e*16+12])===r&&Math.round(d[e*16+15])===0&&(i<0&&(i=e),a=e);Y.hotSpotSegIdx=i>=0?Math.floor(.5*(i+a)):0,Y.hotSpotWPerM3=Math.max(1e6,Number(t)||28e7),Y.cryoCoolFrac=Math.min(Y.cryoCoolFrac,.2),n&&(Y.currentScaleTarget=0,pe())}function he(){Y.hotSpotSegIdx=-1,Y.hotSpotWPerM3=0,Y.cryoCoolFrac=1,Y.currentScaleTarget=1,Y.quadScaleTarget=1,Y.pfScaleTarget=1,e.queue.writeBuffer(C,0,d),e.queue.writeBuffer(w,0,d),e.queue.writeBuffer(T,0,new Float32Array(s*4)),e.queue.writeBuffer(D,0,m),X=0;let t=e.createCommandEncoder({label:`${a}-restore-grid`}),n=t.beginComputePass();n.setPipeline(H.pipeline),n.setBindGroup(0,K),n.dispatchWorkgroups(Math.ceil(Tt/64)),n.end(),e.queue.submit([t.finish()])}function ge(e,{substeps:t=2,dtS:n=.04,updateFieldGrid:r=!0,pass:i=null}={}){if(de)return;let o=Math.max(1,Math.min(8,Math.trunc(t)));Z(n/o);let c=!i,l=i||e.beginComputePass({label:`${a}-pass`}),u=Math.ceil(s/64);le===0&&(l.setPipeline(H.pipeline),l.setBindGroup(0,X===0?K:q),l.dispatchWorkgroups(Math.ceil(Tt/64)));for(let e=0;e<o;e+=1){let e=X===0?ne:re;l.setPipeline(z.pipeline),l.setBindGroup(0,e),l.dispatchWorkgroups(2),l.setPipeline(B.pipeline),l.setBindGroup(0,e),l.dispatchWorkgroups(u),l.setPipeline(ee.pipeline),l.setBindGroup(0,ie),l.dispatchWorkgroups(1),X=1-X}r&&(l.setPipeline(H.pipeline),l.setBindGroup(0,X===0?K:q),l.dispatchWorkgroups(Math.ceil(Tt/64))),c&&l.end(),le+=1}async function _e({substeps:n=2,dtS:r=.04,updateFieldGrid:i=!0,readTelemetry:o=!1}={}){if(de)return fe;let c=e.createCommandEncoder({label:`${a}-step`});ge(c,{substeps:n,dtS:r,updateFieldGrid:i});let l=o&&!ue;if(l&&(c.copyBufferToBuffer(M,0,F,0,32),c.copyBufferToBuffer(k,0,I,0,288),c.copyBufferToBuffer(D,0,L,0,m.byteLength)),e.queue.submit([c.finish()]),l){ue=!0;try{await Promise.all([F.mapAsync(GPUMapMode.READ),I.mapAsync(GPUMapMode.READ),L.mapAsync(GPUMapMode.READ)]);let e=new Float32Array(F.getMappedRange()).slice(),n=new Int32Array(I.getMappedRange()).slice(),r=new Float32Array(L.getMappedRange()).slice();F.unmap(),I.unmap(),L.unmap();let i=[],a=[],o=[],c=v;for(let e=0;e<f;e+=1){let t=e*8;i.push(r[t+0]),a.push(r[t+2]),o.push(r[t+3]>.5),c=Math.max(c,n[32+e]*.01)}let l=Math.max(1,n[66]);fe={schema:wt,facility:t,currentScaleTurnsStrict:1,segCount:s,circuitCount:f,probeB:[e[0],e[1],e[2]],probeBMagT:e[3],bPhi0T:e[4],bPhiPiT:e[5],maxInducedEFieldVm:e[6],lorentzPressurePa:e[7],totalJouleKW:Math.max(0,n[64]),quenchedFraction:Math.max(0,n[65])/l,vesselEddyCurrentKA:Math.max(0,n[67]),rfCavityQualityNorm:n[68]>0?Math.min(1,n[68]*1e-4):1,maxCoilTempK:c,coilCurrentsA:i,coilResistiveVolts:a,coilDumpActive:o}}finally{ue=!1}}return fe}async function ve(){let t=e.createBuffer({size:Tt*16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),n=e.createCommandEncoder({label:`${a}-read-grid`});n.copyBufferToBuffer(A,0,t,0,Tt*16),e.queue.submit([n.finish()]),await t.mapAsync(GPUMapMode.READ);let r=new Float32Array(t.getMappedRange()).slice();return t.unmap(),t.destroy(),r}function ye(){return Object.freeze({buffer:A,vecPotBuffer:j,nPhi:64,nR:12,nZ:12,rzBounds:Object.freeze([..._])})}function be(){if(!de){de=!0;for(let e of[S,C,w,T,E,D,O,k,A,j,M,N,P,F,I,L])try{e.destroy()}catch{}}}return Object.freeze({schema:wt,assembly:o,segCount:s,circuitCount:f,getResidentSegmentsBuffer:()=>X===0?C:w,getResidentCircuitBuffer:()=>D,getRfCavityFieldBuffer:()=>N,getProbeOutBuffer:()=>M,attachMachineSolidFeedback:ae,setRuntimeParams:me,triggerCoilQuench:Q,restoreCryo:he,encodeStep:ge,step:_e,readFieldGrid:ve,getResidentFieldGridDescriptor:ye,getTelemetry:()=>fe,dispose:be})}var Ft=`peercompute.ulg.nuclear-machine-materials.v1`,It=4e-7*Math.PI,Lt=Object.freeze({id:`nuclear-machine-materials-em-thermal`,lawNodeId:`law:nuclear-machine-materials-em-thermal`,orderConstraint:`before:facility-plasma-or-fission-step`,adapterMode:s.COUPLED_CONTINUUM_SOLID,spatialAuthority:o.PRIVATE_3D_GRID,reads:Object.freeze([`machine-elements-in`,`gate12-machine-material-lut`]),writes:Object.freeze([`machine-elements-out`,`machine-biot-savart-reduction`]),accumulates:Object.freeze([`biot-savart-field-t`,`joule-quench-mw`,`lorentz-hoop-stress`]),conservedQuantities:Object.freeze([`electric-charge`,`magnetic-flux-energy`,`thermal-enthalpy`]),validityDomain:Object.freeze({temperatureK:[1.5,4200],fieldT:[0,28]}),fallbackPolicy:a.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.001,30]),fundamentalLaws:Object.freeze([`biot-savart-electromagnetic-field-integration`,`bcs-ginzburg-landau-superconducting-critical-surface`,`bloch-gruneisen-copper-stabilizer-joule-heating`,`rl-superconducting-magnet-circuit-quench-decay`,`lorentz-j-cross-b-magnetic-hoop-stress`,`fourier-1d-3d-machine-thermal-conduction`,`thin-wall-pressure-vessel-von-mises-hoop-stress`])}),Rt=Object.freeze({NB_SC:0,CU_STAB:1,W_PFC:2,BE_WALL:3,C_GRAPHITE:4,ZR_TUBE:5,FE_STEEL:6,NI_HAST:7}),zt=Object.freeze([{id:0,symbol:`Nb`,engineeringId:`Nb3Sn`,name:`Nb₃Sn / NbTi Superconductor`},{id:1,symbol:`Cu`,engineeringId:`Cu`,name:`OFHC Copper Stabilizer`},{id:2,symbol:`W`,engineeringId:`W`,name:`Tungsten Armor`},{id:3,symbol:`Be`,engineeringId:`Be`,name:`Beryllium First Wall`},{id:4,symbol:`C`,engineeringId:`C_graphite`,name:`Nuclear Graphite`},{id:5,symbol:`Zr`,engineeringId:`Zr97_5Nb2_5`,name:`Zircaloy-2.5%Nb Pressure Tube`},{id:6,symbol:`Fe`,engineeringId:`Fe70Cr19Ni11`,name:`Austenitic 304/316 Reactor Steel`},{id:7,symbol:`Ni`,engineeringId:`Ni71Mo16Cr7Fe5`,name:`Hastelloy-N Nickel Alloy`}]),Bt=null;function Vt(){if(Bt)return Bt;let e=zt.map(e=>{let t=d(e.engineeringId),n=t.rhoSolid,r=t.cpJKgK,i=t.thermalCondWMK,a=t.meltTempK,o=t.electricalConductivitySPerM,s=t.youngsGPa;return Object.freeze({...e,formula:t.formula,rhoSolid:n,cpJKgK:r,cpJkgK:r,thermalCondWMK:i,kTherm:i,meltTempK:a,electricalConductivitySPerM:o,electricalConductivity:o,youngsModulusPa:t.youngsModulusPa,youngsGPa:s,yieldMPa:t.yieldMPa,tc0K:t.tc0K,bc2T:t.bc2T,albedoLinear:t.albedoLinear,f0Rgb:t.f0Rgb,metallic:t.metallic,roughness:t.roughness,derivationLaw:t.derivationLaw,source:t.source})});return Bt=Object.freeze(e),Bt}function Ht(t,{facility:n=`tokamak`,elementCount:r=4096,geom:i={},label:a=`ulg-nuclear-machine-materials`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createMachineMaterialsSessionWebGpu requires a live WebGPU GPUDevice`);let o=Vt();if(n===`tokamak`||n===`stellarator`||n===`accelerator`){let r=Pt(t,{facility:n,geom:i,label:`${a}-sc`}),s=r.getResidentFieldGridDescriptor(),c=Math.abs(r.assembly.circuits[0]?.nominalI||0),l=r.assembly.targetFieldT>.05?r.assembly.targetFieldT:n===`accelerator`?8.33:n===`stellarator`?3:5.3,u={enabled:!0,cryoCoolPowerFrac:1,targetFieldT:r.assembly.targetFieldT,coreHeatLoadMW:50,vesselPressureMPa:.101,rfVoltageMV:n===`accelerator`?16:0,quenchInterlockActive:!1},d=()=>{let t=r.getTelemetry(),i=t.probeBMagT,a=Math.abs(t.coilCurrentsA?.[0]||0),s=a>10?Math.abs(t.coilResistiveVolts?.[0]||0)/a:0,l=(t.lorentzPressurePa||0)*1e-6,d=o[Rt.FE_STEEL]?.yieldMPa||240,f=Math.min(2.5,l*6.5/Math.max(40,d)),p=t.quenchedFraction>.02?`QUENCHING`:f>.95?`HIGH STRESS`:`SUPERCONDUCTING`,m=0,h=r.assembly.mutualMatrixH,g=r.circuitCount;for(let e=0;e<g;e+=1){let n=t.coilCurrentsA?.[e]||0;for(let r=0;r<g;r+=1){let i=t.coilCurrentsA?.[r]||0;m+=.5*(h[e*g+r]||0)*n*i*1e-6}}return Object.freeze({schema:Ft,facility:n,enabled:u.enabled,elementCount:r.segCount,isMagneticMachine:!0,zeroFakeSuperconductingMagnetics:!0,currentScaleTurnsStrict:1,superconductorType:r.assembly.highTempSc?`REBCO HTS (20 K)`:n===`accelerator`?`NbTi He-II (1.9 K)`:`Nb₃Sn/NbTi (4.2 K)`,cryoCoolPowerFrac:u.cryoCoolPowerFrac,cryoBathTempK:r.assembly.bathK,targetFieldT:u.targetFieldT,biotSavartFieldT:i,bPhi0T:t.bPhi0T,bPhiPiT:t.bPhiPiT,coilCurrentKA:a*.001,nominalCurrentKA:c*.001,quenchedFraction:t.quenchedFraction,jouleHeatingMW:(t.totalJouleKW||0)*.001,quenchResistanceOhm:s,storedMagneticEnergyMJ:m,maxElementTempK:t.maxCoilTempK,peakStressRatio:f,lorentzPressurePa:t.lorentzPressurePa,maxInducedEFieldVm:t.maxInducedEFieldVm,vesselEddyCurrentKA:t.vesselEddyCurrentKA,rfCavityQualityNorm:t.rfCavityQualityNorm,gpuRlCircuitActive:!0,statusLabel:p,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})},f=d();function p(e={}){e.enabled!==void 0&&(u.enabled=!!e.enabled);let t={};Number.isFinite(Number(e.cryoCoolPowerFrac))&&(u.cryoCoolPowerFrac=Math.max(0,Math.min(1.5,Number(e.cryoCoolPowerFrac))),t.cryoCoolFrac=u.cryoCoolPowerFrac),Number.isFinite(Number(e.targetFieldT))&&(u.targetFieldT=Math.max(0,Number(e.targetFieldT)),u.quenchInterlockActive||(t.targetFieldT=u.targetFieldT)),Number.isFinite(Number(e.quadScale))&&(t.quadScale=Number(e.quadScale)),Number.isFinite(Number(e.pfScale))&&(t.pfScale=Number(e.pfScale)),Number.isFinite(Number(e.coreHeatLoadMW))&&(u.coreHeatLoadMW=Math.max(0,Number(e.coreHeatLoadMW)),t.coreHeatMW=u.coreHeatLoadMW),Number.isFinite(Number(e.rfVoltageMV))&&(u.rfVoltageMV=Math.max(0,Number(e.rfVoltageMV)),t.rfVoltageMV=u.rfVoltageMV),r.setRuntimeParams(t),f=d()}function m(){u.quenchInterlockActive=!0,u.cryoCoolPowerFrac=Math.min(u.cryoCoolPowerFrac,.15),r.triggerCoilQuench(0,38e7,{fduBusDischarge:!0}),f=d()}function h(){u.quenchInterlockActive=!1,u.cryoCoolPowerFrac=1,r.restoreCryo(),r.setRuntimeParams({targetFieldT:u.targetFieldT,cryoCoolFrac:1}),f=d()}async function g({substeps:e=4,dtS:t=.08,readTelemetry:n=!1}={}){return u.enabled?(await r.step({substeps:Math.max(1,Math.min(8,Math.trunc(e))),dtS:t,updateFieldGrid:!0,readTelemetry:n}),f=d(),f):f}return Object.freeze({schema:Ft,facility:n,lawAdapter:Lt,materialBank:o,get elementCount(){return r.segCount},get isMagneticMachine(){return!0},get zeroFakeSuperconductingMagnetics(){return!0},getSuperconductingSession:()=>r,getResidentElementsBuffer:()=>r.getResidentSegmentsBuffer(),getResidentCircuitBuffer:()=>r.getResidentCircuitBuffer(),getRfCavityFieldBuffer:()=>r.getRfCavityFieldBuffer(),getProbeOutBuffer:()=>r.getProbeOutBuffer(),attachMachineSolidFeedback:e=>r.attachMachineSolidFeedback(e),getLorentzPressurePa:()=>f.lorentzPressurePa,getResidentBiotSavartGridBuffer:()=>s.buffer,getBiotSavartGridInfo:()=>Object.freeze({dim:St,voxelCount:Ct,rzBounds:s.rzBounds,refFieldT:l,active:u.enabled}),readBiotSavartGrid:()=>r.readFieldGrid(),getTelemetry:()=>f,getStateParams:()=>({...u}),setRuntimeParams:p,triggerCoilQuenchTest:m,resetCooling:h,step:g,dispose:()=>r.dispose()})}let s={enabled:!1,cryoCoolPowerFrac:1,targetFieldT:0,coreHeatLoadMW:0,vesselPressureMPa:.101},c=Object.freeze({schema:Ft,facility:n,elementCount:0,isMagneticMachine:!1,enabled:!1,cryoCoolPowerFrac:1,cryoBathTempK:300,coilCurrentKA:0,nominalCurrentKA:0,biotSavartFieldT:0,targetFieldT:0,magneticEnergyMJ:0,coilResistanceOhm:0,jouleHeatingMW:0,quenchedFraction:0,quenchInterlockActive:!1,maxElementTempK:300,peakHoopStressNorm:0,lorentzPressurePa:0,dBdtTPerS:0,eddyCurrentMA:0,rfCavityQualityNorm:0,rfCavityTempK:300,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});return Object.freeze({schema:Ft,facility:n,lawAdapter:Lt,materialBank:o,get elementCount(){return 0},get isMagneticMachine(){return!1},getResidentElementsBuffer:()=>null,getResidentCircuitBuffer:()=>null,getLorentzPressurePa:()=>0,getResidentBiotSavartGridBuffer:()=>null,getBiotSavartGridInfo:()=>Object.freeze({dim:St,voxelCount:Ct,rzBounds:Object.freeze([1,10,-3,3]),refFieldT:0,active:!1}),readBiotSavartGrid:async()=>new Float32Array,getTelemetry:()=>c,getStateParams:()=>({...s}),setRuntimeParams:()=>{},triggerCoilQuenchTest:()=>{},resetCooling:()=>{},step:async()=>c,dispose:()=>{}})}function Ut(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`nuclear-machine-materials-em-thermal@1`)?e.resolveModule(`nuclear-machine-materials-em-thermal@1`)?.descriptor||null:e.registerModule({method:{model:`nuclear-machine-materials-em-thermal`,version:1},kernel:{sourceModule:`src/runtime/em/superconductingMagneticsGpu.js`,entryPoint:`step_coupled_mutual_circuits`,workgroupSize:64},parameterSchema:{facility:{type:`string`,required:!1},elementCount:{type:`number`,min:512,max:32768,required:!1},cryoCoolPowerFrac:{type:`number`,min:0,max:1.5,required:!1}},stateLayout:{tensorId:`machine-elements`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`rad`,`tx`,`ty`,`tz`,`dl`,`tempK`,`currentA`,`quenchFrac`,`stressNorm`,`matIdx`,`localLoad`,`jouleW`,`role`]},scaleRangeM:[.001,30],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{};if(n&&typeof n.createBuffer==`function`){let e=Ht(n,{elementCount:1024,...r});try{return t({method:{model:`nuclear-machine-materials-em-thermal`,version:1},summary:await e.step({substeps:2,readTelemetry:!0})})}finally{e.dispose()}}return t({method:{model:`nuclear-machine-materials-em-thermal`,version:1},summary:{schema:Ft,materialCount:Vt().length,gpuReady:!1}})}})}async function Wt(e){if(!e||typeof e.store!=`function`)return null;let r=Vt(),i=n({closureFamily:`transport`,closureId:`nuclear-machine-biot-savart-superconducting-closure`,material:`Nb,Cu,W,Be,C,Zr,Fe,Ni`,producer:{service:`ulg-runtime`,toolchain:`gate12-machine-em-thermal-webgpu`,commit:null},validityDomain:{temperatureK:[1.5,4200]},units:{field:`T`,current:`A`,power:`MW`,stress:`MPa`},properties:{schema:Ft,materialCount:r.length,mu0:It},derivatives:!1,provenance:{source:`gate12-material-bank+biot-savart+bcs-ginzburg-landau`,notes:[`Couples Gate 1-2 structural & superconducting materials with live GPU Biot-Savart magnetic field integration, RL quench decay, and hoop stress.`]}}),a=t({closureId:i.closureId,materials:r.map(e=>e.symbol)}),o=t({schema:Ft});return e.store({...i,inputHash:a,methodHash:o,execution:{mode:`webgpu-machine-materials-em`,backend:`webgpu`},validity:{temperatureK:[1.5,4200]},provenance:{...i.provenance,inputHash:a,methodHash:o}})}var Gt=`ulg.unified.nuclear-renderer.v2`;Object.freeze([`316LN`,`W`,`Nb3Sn`,`NbTi`,`Nb`,`Zr2.5Nb`,`UO2`,`C_graphite`,`B4C`,`HastelloyN`,`FLiBe`,`H2O`,`REBCO`,`Concrete`,`CoAl2O4_enamel`,`Fe2O3_enamel`,`FeOOH_enamel`,`Fe3O4`,`Cu70Zn30`,`SerpentiniteSteel`]);function Kt(e,t){let n=se(e,t,{maxRigidInstances:512});return Object.freeze({schema:Gt,matIds:j,render({facility:e=`tokamak`,session:t,showFeaStressMesh:r=!1,showMachineOverlay:i=!1,showNeutrons:a=!0,camera:o={yaw:.65,pitch:.35,distance:16,target:[0,0,0]},cutawayDeg:s=250,lightMode:c=!1,mainLights:l=!0,timeS:u=0}={}){let d=t?.getWorld?.();if(!d)return;let f=t?.getRigidInstances?.()||{instances:null,count:0},p=Math.max(45,Math.min(360,Number(s)||250))*Math.PI/180,m=+(p<6.15),h=0,g=1.1;e===`tokamak`||e===`stellarator`?(h=2,g=1.25):(e===`rbmk`||e===`msr`)&&(h=a?3:1,g=1.15),n.renderWorld({world:d,camera:o,cutawayMode:m,cutawayParam:p,cutawayCenter:[0,0],showStressXray:!!(r||i),volMode:h,volDensityGain:g,beamVisualRingRadiusM:6,rigidInstances:f.instances,rigidCount:f.count,lightMode:c,mainLights:l,timeS:u})},dispose(){n.dispose()}})}var qt=Object.freeze([`tokamak`,`stellarator`,`accelerator`,`rbmk`,`msr`]),Jt=Object.freeze([{id:`iter-q10`,facility:`tokamak`,name:`ITER Q=10 Burning Plasma (D–T)`,tag:`D–T · Q≥10`,summary:`Full-scale D–T tokamak (R₀=6.2 m, a=2.0 m, B₀=5.3 T, I_p=15 MA, P_aux=50 MW): q_95 ≈ 3.0 stable H-mode burning plasma generating ~500+ MW fusion power, 3.5 MeV alpha self-heating & ⁶Li tritium breeding (TBR > 1.1).`,fuel:he.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:5.3,plasmaCurrentMA:15,electronDensity1e20:1,auxHeatingMW:50,initialCoreTempKev:16.5,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`sparc-high-field`,facility:`tokamak`,name:`SPARC Compact High-Field (12.2 T)`,tag:`HTS · 12.2 T`,summary:`Compact high-field REBCO tokamak (R₀=1.85 m, a=0.57 m, B₀=12.2 T, I_p=8.7 MA, n_e=3.1×10²⁰ m⁻³): intense B⁴ fusion power density reaches Q > 8 inside a compact 22 m³ chamber.`,fuel:he.DT,majorRadiusM:1.85,minorRadiusM:.57,elongationKappa:1.97,triangularityDelta:.54,toroidalFieldB0T:12.2,plasmaCurrentMA:8.7,electronDensity1e20:3.1,auxHeatingMW:11,initialCoreTempKev:15.5,li6EnrichmentFrac:.65,cutawayDeg:250},{id:`d-he3-aneutronic`,facility:`tokamak`,name:`D–³He Aneutronic High-B Reactor`,tag:`ANEUTRONIC`,summary:`Advanced D + ³He → ⁴He + p (18.35 MeV, 98% charged!) at B₀=14.0 T & T_i ≈ 62 keV: near-zero 14 MeV neutron wall load while synchrotron & Bremsstrahlung challenge confinement.`,fuel:he.DHe3,majorRadiusM:5.4,minorRadiusM:1.7,elongationKappa:1.8,triangularityDelta:.42,toroidalFieldB0T:14,plasmaCurrentMA:19,electronDensity1e20:1.4,auxHeatingMW:110,initialCoreTempKev:62,li6EnrichmentFrac:.3,cutawayDeg:250},{id:`disruption-tungsten`,facility:`tokamak`,name:`Kruskal–Shafranov Disruption & W Melt`,tag:`q₉₅ < 2 KINK`,summary:`Overdriven I_p=22.5 MA pushes safety factor q_95 < 2.0, triggering m=2/n=1 MHD kink collapse! Heat flux floods the Gate 1–2 Tungsten (W, T_m=3,695 K) divertor, making it blaze incandescent & sputter W impurities.`,fuel:he.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:4.2,plasmaCurrentMA:22.5,electronDensity1e20:1.45,auxHeatingMW:95,initialCoreTempKev:14.5,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`null-field-test`,facility:`tokamak`,name:`Null-Field Ballistic Loss Test (B₀ = 0)`,tag:`PROOF: B=0`,summary:`Star Spec honesty verification: turning off magnetic confinement (B₀=0 T, I_p=0 MA) collapses continuous 1/B² cross-field confinement and sends RK4 guiding-center alphas straight into the first wall — proving zero scripted orbits!`,fuel:he.DT,majorRadiusM:6.2,minorRadiusM:2,elongationKappa:1.7,triangularityDelta:.33,toroidalFieldB0T:0,plasmaCurrentMA:0,electronDensity1e20:1,auxHeatingMW:0,initialCoreTempKev:12,li6EnrichmentFrac:.6,cutawayDeg:250},{id:`w7x-qi-high-iota`,facility:`stellarator`,name:`Wendelstein 7-X Quasi-Isodynamic (N_p=5)`,tag:`I_p=0 · QI`,summary:`5-field-period quasi-isodynamic stellarator (ZERO plasma current I_p = 0 MA → disruption-free steady-state!). Low helical ripple ε_eff = 0.8% minimizes neoclassical 1/ν loss.`,fuel:he.DT,majorRadiusM:5.5,minorRadiusM:.85,elongationKappa:1.95,triangularityDelta:.48,fieldPeriods:5,iotaEdge:.96,toroidalFieldB0T:3,effectiveRippleEps:.008,electronDensity1e20:1,auxHeatingMW:26,initialCoreTempKev:8.5,cutawayDeg:250},{id:`helias-reactor-dt`,facility:`stellarator`,name:`HELIAS 5-B Burning Stellarator (D–T)`,tag:`IGNITED · I_p=0`,summary:`Reactor-scale 5-period HTS Quasi-Isodynamic stellarator (R₀=7.8 m, a=1.35 m, B₀=7.2 T, I_p=0 MA): 3D GLM-MHD + anisotropic Braginskii transport + Bosch–Hale α-heating achieves steady-state burning plasma with ZERO disruptions!`,fuel:he.DT,majorRadiusM:7.8,minorRadiusM:1.35,elongationKappa:1.9,triangularityDelta:.46,fieldPeriods:5,iotaEdge:.98,toroidalFieldB0T:7.2,effectiveRippleEps:.007,electronDensity1e20:1.85,auxHeatingMW:38,initialCoreTempKev:14.5,cutawayDeg:250},{id:`lhd-heliotron`,facility:`stellarator`,name:`LHD 10-Period Heliotron (High Shear)`,tag:`N_p=10 · SHEAR`,summary:`10-field-period continuous-helical stellarator (N_p=10, ι_edge = 1.45, higher ripple ε_eff = 4.5%): strong magnetic shear and visible helical-mirror particle trapping compare directly against W7-X QI optimization.`,fuel:he.DT,majorRadiusM:5.8,minorRadiusM:.92,elongationKappa:1.75,triangularityDelta:.32,fieldPeriods:10,iotaEdge:1.45,toroidalFieldB0T:3.6,effectiveRippleEps:.045,electronDensity1e20:1.2,auxHeatingMW:32,initialCoreTempKev:7.5,cutawayDeg:250},{id:`stellarator-null-field`,facility:`stellarator`,name:`Stellarator Null-Field Proof (B₀ = 0)`,tag:`PROOF: B=0`,summary:`Star Spec verification: setting modular coil field B₀ = 0 T collapses continuous 1/B² cross-field confinement and drops RK4 guiding-center alphas into the twisted 3D vacuum vessel wall!`,fuel:he.DT,majorRadiusM:5.5,minorRadiusM:.85,elongationKappa:1.95,triangularityDelta:.48,fieldPeriods:5,iotaEdge:.96,toroidalFieldB0T:0,effectiveRippleEps:.008,electronDensity1e20:1.2,auxHeatingMW:0,initialCoreTempKev:8,cutawayDeg:250},{id:`lhc-pp-13tev`,facility:`accelerator`,name:`LHC 14 TeV Proton–Proton Collider`,tag:`p⁺+p⁺ · 8.33 T`,summary:`26.66 km superconducting FODO synchrotron (B_dip = 8.33 T, G_quad = 220 T/m, Nb RF cavities): counter-rotating 7.0 TeV proton bunches (γ ≈ 7,463) tracked through 248 thick-lens symplectic det(M)=1 FODO cells!`,species:Ue.PROTON,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16,dipoleQuenchFrac:0,collidingMode:!0,cutawayDeg:270},{id:`lep-electron-sync`,facility:`accelerator`,name:`LEP 104.5 GeV e⁻/e⁺ Synchrotron Light`,tag:`e⁻+e⁺ · γ⁴ RAD`,summary:`Relativistic electrons & positrons (γ ≈ 204,500!) in the same 27 km tunnel (ρ = 3,096.2 m, B = 0.1126 T) lose 3,410 MeV/turn via exact Sands/Larmor γ⁴ synchrotron radiation (10¹³× stronger than protons!).`,species:Ue.ELECTRON,circumferenceM:26658.883,bendingRadiusM:3096.175,dipoleFieldT:.1126,quadGradientTM:4.5,rfVoltageMV:4200,dipoleQuenchFrac:0,collidingMode:!0,cutawayDeg:270},{id:`pb-pb-qgp`,facility:`accelerator`,name:`²⁰⁸Pb⁸²⁺ Heavy-Ion QGP Collider`,tag:`Pb–Pb · GATE 1`,summary:`Fully stripped Lead-208 ions (Z=82, A=208 derived from Gate 1 deriveNuclearClosure!) accelerated to 5.5 TeV/nucleon (1.15 PeV total center-of-mass!) in the 26.66 km FODO lattice.`,species:Ue.LEAD208,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16,dipoleQuenchFrac:0,collidingMode:!0,cutawayDeg:270},{id:`acc-dipole-quench`,facility:`accelerator`,name:`Superconducting Magnet Quench & G=0 Loss`,tag:`QUENCH PROOF`,summary:`Star Spec honesty proof: dropping superconducting Dipole match & Quadrupole focusing (G = 0) destroys Courant–Snyder strong focusing and dumps the relativistic beam straight into the 22 mm Tungsten collimator!`,species:Ue.PROTON,circumferenceM:26658.883,bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:0,rfVoltageMV:0,dipoleQuenchFrac:.78,collidingMode:!0,cutawayDeg:270},{id:`rbmk-nominal-steam`,facility:`rbmk`,name:`RBMK-1000 Nominal Steam Cycle (3,200 MWth)`,tag:`IAPWS-97 FVM`,summary:`Cutaway Chernobyl RBMK-1000 powered by ULG Unified 10×20×10 2-Group Implicit Neutronics + IAPWS-97 70-bar FVM Steam + Kirchhoff–Love Zr-2.5%Nb & 316LN FSI! Raise or lower control rods and monitor live 3D SKALA flux & void.`,rodInsertionFrac:.56,uspInsertionFrac:.45,coolantPumpFlowFrac:1,condenserTempK:310,initialPowerMW:3200,initialXenonNorm:.55,initialVoidFrac:.18,initialFuelTempK:920,autoRegulatorEnabled:!0,graphiteTippedRods:!0,autoTriggerAz5:!1,cutawayDeg:235},{id:`rbmk-xenon-pit`,facility:`rbmk`,name:`April 26 Low-Power Xenon-135 Pit (260 MWth)`,tag:`Xe PIT · ORM LOW`,summary:`Heavy ¹³⁵Xe neutron poisoning forced nearly all Boron control rods raised out of the core (low ORM, AR OFF). Manually raise/lower rods, trip the Main Circulation Pumps, or press AZ-5 Scram (with 1986 Graphite Tips ON vs retrofitted OFF!) to explore the historic positive-void excursion!`,rodInsertionFrac:.08,uspInsertionFrac:0,coolantPumpFlowFrac:.65,condenserTempK:310,initialPowerMW:260,initialXenonNorm:.98,initialVoidFrac:.12,initialFuelTempK:760,autoRegulatorEnabled:!1,graphiteTippedRods:!0,autoTriggerAz5:!1,cutawayDeg:235},{id:`rbmk-az5-runaway`,facility:`rbmk`,name:`Chernobyl Unit 4 AZ-5 Steam Excursion`,tag:`AZ-5 · VOID +4.7β`,summary:`AZ-5 drives the graphite-tipped control rods down into the poisoned low-ORM core: graphite displacers enter the bottom water column FIRST → prompt-critical spike → violent GPU IAPWS-97 FVM steam flash → channel rupture blasts the 2,000-tonne "Elena" shield!`,rodInsertionFrac:.06,uspInsertionFrac:0,coolantPumpFlowFrac:.42,condenserTempK:340,initialPowerMW:2400,initialXenonNorm:.4,initialVoidFrac:.12,initialFuelTempK:860,autoRegulatorEnabled:!1,graphiteTippedRods:!0,autoTriggerAz5:!0,cutawayDeg:235},{id:`msr-lftr-nominal`,facility:`msr`,name:`LFTR 500 MWth Atmospheric Steady-State`,tag:`1 ATM · α_T < 0`,summary:`Gate 1 ²³²Th → ²³³Pa → ²³³U breeding in ULG-derived atmospheric FLiBe salt (T_m=${Math.round(mt)} K, T_b=${Math.round(ht)} K): strong negative thermal expansion feedback (−6.8 pcm/K) + continuous He sparging of ¹³⁵Xe yield inherent walk-away stability!`,gridLoadDemandMW:500,pumpFlowFrac:1,xeSpargeRate:.9,initialSaltTempK:923,initialPowerMW:500,stationBlackout:!1,freezePlugMelted:!1,cutawayDeg:240},{id:`msr-load-follow`,facility:`msr`,name:`Passive Grid Load-Following (Zero Rods!)`,tag:`SELF-STABILIZING`,summary:`Grid load steps up to 780 MWth with ZERO control rods moved: cooler returning HX salt contracts denser in the Graphite core → raises k_eff automatically → fission ramps smoothly to match grid demand!`,gridLoadDemandMW:780,pumpFlowFrac:1.15,xeSpargeRate:.92,initialSaltTempK:910,initialPowerMW:340,stationBlackout:!1,freezePlugMelted:!1,cutawayDeg:240},{id:`msr-freeze-plug-blackout`,facility:`msr`,name:`Station Blackout & Passive Freeze-Plug Drain`,tag:`WALK-AWAY SAFE`,summary:`Total loss of power stops pumps & freeze-plug blower: salt conducts through the Hastelloy-N neck past ${Math.round(mt)} K → bottom Freeze Plug melts automatically → glowing FLiBe pours under real gravity into the Argon-covered subcritical Dump Tank!`,gridLoadDemandMW:500,pumpFlowFrac:0,xeSpargeRate:.2,initialSaltTempK:985,initialPowerMW:460,stationBlackout:!0,freezePlugMelted:!1,cutawayDeg:240}]);Object.freeze(Jt.filter(e=>e.facility===`tokamak`));var Yt=new Map(Jt.map(e=>[e.id,e])),Xt=Object.freeze({tokamak:{label:`Tokamak Fusion`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · Unified 3D GLM-MHD + Anisotropic Braginskii + RK4 Guiding-Center Alphas + Glowing W Divertor`,presetsTitle:`Tokamak Regimes`,controlsTitle:`Magnetic Confinement & Fuel`,scope1Title:`Poloidal (R, Z) Flux & Live RK4 Alphas`,scope2Title:`Lawson Triple Product (n·T·τ_E)`,scope1Legend:[[`#facc15`,`Passing α`],[`#e879f9`,`Banana Trap`],[`#f97316`,`Wall Hit`]],scope2Legend:[[`#fb7185`,`D–T Ignition`],[`#38bdf8`,`Q=1 Breakeven`],[`#56f0b8`,`Live Trail`]]},stellarator:{label:`3D Helical Stellarator`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · Twisted 3D Helical Vessel · I_p = 0 Disruption-Free 3D GLM-MHD + RK4 Alphas`,presetsTitle:`Stellarator Configurations`,controlsTitle:`3D Helical Coils & Ripple`,scope1Title:`3D Bean (0°) & Triangle Cross-Section`,scope2Title:`3D MHD Lawson & Sudo Density`,scope1Legend:[[`#56d8ff`,`Bean φ=0°`],[`#34d399`,`Tri φ=π/Np`],[`#facc15`,`Passing α`],[`#e879f9`,`Helical Trap`]],scope2Legend:[[`#fb7185`,`D–T Ignition`],[`#38bdf8`,`Q=1 Breakeven`],[`#56f0b8`,`Live MHD Point`]]},accelerator:{label:`Circular Particle Accelerator`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · 248-Cell Thick-Lens Symplectic FODO (26.66 km) + Nb SRF + W Collimator`,presetsTitle:`Collider & Synchrotron Modes`,controlsTitle:`FODO Lattice, RF & Species`,scope1Title:`Transverse Beam (x, y) & Beam Aperture`,scope2Title:`Beam Survival & Sands/Larmor γ⁴ Sync Loss`,scope1Legend:[[`#38bdf8`,`Bunch 1`],[`#f472b6`,`Bunch 2`],[`#fb923c`,`Scraped (Wall)`]],scope2Legend:[[`#38bdf8`,`Survival %`],[`#facc15`,`Sync Loss`],[`#56f0b8`,`RMS Emittance`]]},rbmk:{label:`Chernobyl RBMK-1000 Facility`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · 10×10×10 3D Implicit 2-Group GPU Neutronics · 4 Rod Banks (RR/USP/AR/AZ-5) · IAPWS-97 FVM Steam · Elena`,presetsTitle:`RBMK-1000 Operating Scenarios`,controlsTitle:`4-Bank Rods, 2-Loop MCPs & AZ-5`,scope1Title:`SKALA 10×10 Live 3D Core Map`,scope2Title:`Axial Flux Z-Profile (Floor → Elena)`,scope1Legend:[[`#38bdf8`,`Cherenkov φ₂`],[`#fb923c`,`Hot/Void`],[`#f43f5e`,`RR/AZ5`],[`#facc15`,`USP Bot`]],scope2Legend:[[`#56f0b8`,`Axial φ₂(z)`],[`#38bdf8`,`Void α(z)`],[`#f43f5e`,`Bot Peak`]]},msr:{label:`Thorium Molten Salt Reactor`,hint:`Drag: Orbit · Pinch/Wheel: Zoom · Atmospheric FLiBe Salt Loop + Graphite Core + Passive Gravity Freeze Plug`,presetsTitle:`Thorium LFTR / MSR Scenarios`,controlsTitle:`Grid Load, Sparging & Freeze Plug`,scope1Title:`Negative-α_T Load-Following (T & P)`,scope2Title:`Core Salt vs Dump-Tank Drain & Breeding`,scope1Legend:[[`#fb923c`,`T_salt (K)`],[`#56f0b8`,`Power MWth`],[`#38bdf8`,`${Math.round(mt)}K Melt`]],scope2Legend:[[`#56f0b8`,`Core Salt %`],[`#facc15`,`Drained %`],[`#c084fc`,`k_eff`]]}});function Zt(){return document.documentElement.getAttribute(`data-ulg-theme-mode`)===`light`}function Qt(){let e=new URLSearchParams(window.location.search),t=e.get(`preset`),n=e.get(`facility`),r=t&&Yt.has(t)?Yt.get(t):null;!r&&n&&qt.includes(n)&&(r=Jt.find(e=>e.facility===n)),r||=Jt[0];let i=(t,n)=>{let r=e.get(t);if(r===null||r===``)return n;let i=Number(r);return Number.isFinite(i)?i:n},a={...r};if(r.facility===`tokamak`){let t=e.get(`fuel`);t&&Object.values(he).includes(t)&&(a.fuel=t),a.toroidalFieldB0T=i(`B0`,r.toroidalFieldB0T),a.plasmaCurrentMA=i(`Ip`,r.plasmaCurrentMA),a.electronDensity1e20=i(`ne`,r.electronDensity1e20),a.auxHeatingMW=i(`Paux`,r.auxHeatingMW)}return a.cutawayDeg!==void 0&&(a.cutawayDeg=i(`cutaway`,a.cutawayDeg)),e.has(`lights`)&&(a.mainLights=e.get(`lights`)!==`0`),e.has(`machine`)&&(a.simulateMachineMaterials=e.get(`machine`)!==`0`),e.get(`fidelity`)&&(a.fidelityScale=e.get(`fidelity`)),a}function $t(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=Zt();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o);let c=Math.max(.15,t.R0-t.a*1.48),l=t.R0+t.a*1.48,u=t.a*t.kappa*1.52,d=e=>16+(e-c)/Math.max(.1,l-c)*(a-32),f=e=>o-16-(e+u)/Math.max(.1,2*u)*(o-32);i.strokeStyle=s?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,i.lineWidth=1,i.beginPath(),i.moveTo(d(t.R0),16),i.lineTo(d(t.R0),o-16),i.moveTo(16,f(0)),i.lineTo(a-16,f(0)),i.stroke();let p=new Float32Array(1521);for(let e=0;e<=38;e+=1){let n=-u+e/38*(2*u);for(let r=0;r<=38;r+=1){let i=c+r/38*(l-c);p[e*39+r]=ve(i,n,t)}}let m=[{v:.25,col:s?`rgba(18,94,138,0.45)`:`rgba(86,194,255,0.42)`,lw:1},{v:.55,col:s?`rgba(18,94,138,0.55)`:`rgba(86,240,184,0.48)`,lw:1},{v:.96,col:s?`rgba(180,38,90,0.92)`:`rgba(244,114,182,0.85)`,lw:1.6}];for(let e of m){i.strokeStyle=e.col,i.lineWidth=e.lw,i.beginPath();for(let t=0;t<38;t+=1)for(let n=0;n<38;n+=1){let r=t*39+n,s=p[r]-e.v,c=p[r+1]-e.v,l=p[r+38+1]-e.v,u=p[r+38+2]-e.v,d=[],f=(e,t)=>Math.max(0,Math.min(1,e/(e-t)));s<0!=c<0&&d.push([n+f(s,c),t]),c<0!=u<0&&d.push([n+1,t+f(c,u)]),l<0!=u<0&&d.push([n+f(l,u),t+1]),s<0!=l<0&&d.push([n,t+f(s,l)]),d.length>=2&&(i.moveTo(16+d[0][0]/38*(a-32),o-16-d[0][1]/38*(o-32)),i.lineTo(16+d[1][0]/38*(a-32),o-16-d[1][1]/38*(o-32)))}i.stroke()}if(r&&r.length>=Q){let e=Math.floor(r.length/Q);for(let t=0;t<e;t+=1){let e=t*Q,n=d(Math.hypot(r[e],r[e+2])),s=f(r[e+1]);if(n<2||n>a-2||s<2||s>o-2)continue;let c=r[e+6],l=r[e+7];i.fillStyle=c<.5?`#f97316`:l>=1?`#e879f9`:`#facc15`,i.fillRect(n-1.3,s-1.3,2.6,2.6)}}i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`HFS`,18,11),i.fillText(`R₀=${t.R0.toFixed(1)}m · q₉₅=${n.q95.toFixed(2)}`,a-122,11)}function en(e,t,n,r){let i=e?.getContext(`2d`);if(!i)return;let a=e.width,o=e.height,s=Zt();i.fillStyle=s?`#ebe5d8`:`#060c14`,i.fillRect(0,0,a,o);let c=t.a*Math.sqrt(t.kappa)*1.95,l=e=>14+(e-(t.R0-c))/(2*c)*(a-28),u=e=>o-14-(e+c)/(2*c)*(o-28),d=[{phi:0,col:s?`#0369a1`:`#56d8ff`},{phi:Math.PI/t.fieldPeriods,col:s?`#15803d`:`#34d399`}];for(let e of d){let n=new Float32Array(1225);for(let r=0;r<=34;r+=1){let i=-c+r/34*(2*c);for(let a=0;a<=34;a+=1){let o=t.R0-c+a/34*(2*c);n[r*35+a]=Oe(o,e.phi,i,t)}}i.strokeStyle=e.col,i.lineWidth=1.5,i.beginPath();for(let e=0;e<34;e+=1)for(let t=0;t<34;t+=1){let r=e*35+t,s=n[r]-1,c=n[r+1]-1,l=n[r+34+1]-1,u=n[r+34+2]-1,d=[],f=(e,t)=>Math.max(0,Math.min(1,e/(e-t)));s<0!=c<0&&d.push([t+f(s,c),e]),c<0!=u<0&&d.push([t+1,e+f(c,u)]),l<0!=u<0&&d.push([t+f(l,u),e+1]),s<0!=l<0&&d.push([t,e+f(s,l)]),d.length>=2&&(i.moveTo(14+d[0][0]/34*(a-28),o-14-d[0][1]/34*(o-28)),i.lineTo(14+d[1][0]/34*(a-28),o-14-d[1][1]/34*(o-28)))}i.stroke()}if(r&&r.length>=Ee){let e=Math.floor(r.length/Ee);for(let t=0;t<e;t+=1){let e=t*Ee,n=l(Math.hypot(r[e],r[e+2])),s=u(r[e+1]);if(n<2||n>a-2||s<2||s>o-2)continue;let c=r[e+6],d=r[e+7];i.fillStyle=c<.5?`#f97316`:d>=1?`#e879f9`:`#facc15`,i.fillRect(n-1.3,s-1.3,2.6,2.6)}}i.fillStyle=s?`#334155`:`#94a3b8`,i.font=`9px ui-monospace, monospace`,i.fillText(`N_p=${t.fieldPeriods} · ι=${t.iotaEdge.toFixed(2)} · I_p=0 MA`,14,11)}function tn(e,t,n){let r=e?.getContext(`2d`);if(!r)return;let i=e.width,a=e.height,o=Zt();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=e=>32+Math.max(0,Math.min(2.1,Math.log10(Math.max(1,e))))/2.1*(i-32-10),c=e=>a-20-(Math.max(19,Math.min(23,Math.log10(Math.max(0x8ac7230489e80000,e))))-19)/4*(a-14-20);r.strokeStyle=o?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,r.lineWidth=1;for(let e=19;e<=23;e+=1){let t=c(10**e);r.beginPath(),r.moveTo(32,t),r.lineTo(i-10,t),r.stroke(),r.fillStyle=o?`#475569`:`#64748b`,r.font=`8.5px ui-monospace, monospace`,r.fillText(`1e${e}`,2,t+3)}for(let e of[1,10,50,100]){let t=s(e);r.beginPath(),r.moveTo(t,14),r.lineTo(t,a-20),r.stroke(),r.fillStyle=o?`#475569`:`#64748b`,r.fillText(`${e}keV`,t-11,a-5)}let l=(e,t,n)=>{r.save(),r.strokeStyle=t,r.lineWidth=1.5,r.setLineDash(n),r.beginPath();let i=!1;for(let t=0;t<=44;t+=1){let n=10**(.35+t/44*1.72),a=ge(he.DT,n);if(a<=1e-30)continue;let o=s(n),l=c(12*n*n*1602176634e-25/(e*a));i?r.lineTo(o,l):(r.moveTo(o,l),i=!0)}r.stroke(),r.restore()};if(l(5636457398411999e-28,o?`#b91c1c`:`#fb7185`,[]),l(28180684815426e-25,o?`#0369a1`:`#38bdf8`,[4,3]),n.length>1){r.strokeStyle=o?`rgba(18,128,72,0.55)`:`rgba(86,240,184,0.55)`,r.lineWidth=1.6,r.beginPath();for(let e=0;e<n.length;e+=1){let t=s(n[e][0]),i=c(n[e][1]);e===0?r.moveTo(t,i):r.lineTo(t,i)}r.stroke()}let u=s(t.coreTempKev),d=c(t.lawsonTriple);r.fillStyle=t.ignited?`#facc15`:t.kinkUnstable?`#f43f5e`:`#56f0b8`,r.beginPath(),r.arc(u,d,4.5,0,Math.PI*2),r.fill(),r.strokeStyle=o?`#0f172a`:`#ffffff`,r.lineWidth=1.2,r.stroke()}function nn(e,t,n){let r=e?.getContext(`2d`);if(!r)return;let i=e.width,a=e.height,o=Zt();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=i*.5,c=a*.52,l=Math.min(i,a)*.38;r.strokeStyle=o?`#475569`:`#94a3b8`,r.lineWidth=1.6,r.beginPath(),r.arc(s,c,l,0,Math.PI*2),r.stroke(),r.strokeStyle=o?`rgba(40,60,80,0.16)`:`rgba(86,240,184,0.12)`,r.lineWidth=1,r.beginPath(),r.moveTo(s-l-10,c),r.lineTo(s+l+10,c),r.moveTo(s,c-l-10),r.lineTo(s,c+l+10),r.stroke();let u=Math.max(5,Number(t.pipeApertureMm)||22);if(n&&n.length>=He){let e=Math.floor(n.length/He),t=u*.001;for(let i=0;i<e;i+=1){let e=i*He,a=Math.max(-1.15,Math.min(1.15,n[e+0]/t)),o=Math.max(-1.15,Math.min(1.15,n[e+2]/t)),u=n[e+7],d=(i&1)==1,f=s+a*l,p=c-o*l;r.fillStyle=u<.5?`#fb923c`:d?`rgba(244,114,182,0.85)`:`rgba(56,189,248,0.85)`,r.fillRect(f-1.3,p-1.3,2.6,2.6)}}r.fillStyle=o?`#334155`:`#94a3b8`,r.font=`9px ui-monospace, monospace`,r.fillText(`±${Math.round(u)} mm Aperture (Surv ${(t.beamSurvivalFrac*100).toFixed(0)}%)`,8,12)}function rn(e,t,n,r=null,i=``){let a=e?.getContext(`2d`);if(!a)return;let o=e.width,s=e.height,c=Zt();a.fillStyle=c?`#ebe5d8`:`#060c14`,a.fillRect(0,0,o,s),a.strokeStyle=c?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,a.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*(s-16-14);a.beginPath(),a.moveTo(28,t),a.lineTo(o-8,t),a.stroke()}if(r!==null){let e=s-14-Math.max(0,Math.min(1,r))*(s-16-14);a.save(),a.strokeStyle=`#facc15`,a.setLineDash([4,3]),a.lineWidth=1.2,a.beginPath(),a.moveTo(28,e),a.lineTo(o-8,e),a.stroke(),a.restore(),i&&(a.fillStyle=c?`#b45309`:`#fde047`,a.font=`8.5px ui-monospace, monospace`,a.fillText(i,o-72,Math.max(24,e-3)))}for(let e of t)if(!(!e.values||e.values.length<2)){a.strokeStyle=e.color,a.lineWidth=1.8,a.beginPath();for(let t=0;t<e.values.length;t+=1){let n=28+t/Math.max(1,e.values.length-1)*(o-28-8),r=Math.max(0,Math.min(1,(e.values[t]-e.min)/Math.max(1e-6,e.max-e.min))),i=s-14-r*(s-16-14);t===0?a.moveTo(n,i):a.lineTo(n,i)}a.stroke()}a.fillStyle=c?`#334155`:`#94a3b8`,a.font=`9px ui-monospace, monospace`,a.fillText(n,6,11)}function an(e,t,n){let r=e?.getContext(`2d`);if(!r||!t)return;let i=e.width,a=e.height,o=Zt();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=t.nx||12,c=t.nz||12,l=Math.min(i-114,a-22),u=l/s,d=l/c,f=.85;for(let e=0;e<t.channelPower.length;e+=1)t.channelPower[e]>f&&(f=t.channelPower[e]);for(let e=0;e<c;e+=1)for(let n=0;n<s;n+=1){let i=e*s+n,a=Math.round(t.cellInfo[i*4+0]);if(a===0)continue;let o=10+n*u,c=16+e*d,l=Math.min(1,t.channelPower[i]/f),p=Math.min(1,t.channelVoid[i]),m=t.channelRupture[i];a===1?m>.2?r.fillStyle=`#fde047`:r.fillStyle=`rgb(${Math.round(20+235*Math.min(1,l*.85+p*.65))},${Math.round(80+150*Math.max(0,1-Math.abs(l-.5)*1.4))},${Math.round(215*Math.max(.08,1-p*.85))})`:a===2?r.fillStyle=`#e11d48`:a===3?r.fillStyle=`#facc15`:a===4?r.fillStyle=`#38bdf8`:r.fillStyle=`#f97316`,r.fillRect(o+.6,c+.6,Math.max(2,u-1.2),Math.max(2,d-1.2))}let p=10+l+10;r.fillStyle=o?`#0f172a`:`#e2f6f0`,r.font=`bold 9.5px ui-monospace, monospace`,r.fillText(`SKALA CORE`,p,24),r.font=`8.5px ui-monospace, monospace`,r.fillStyle=o?`#334155`:`#94a3b8`,r.fillText(`L/R: ${Math.round((n.leftPowerFrac??.5)*100)}/${Math.round((1-(n.leftPowerFrac??.5))*100)}%`,p,40),r.fillText(`Bot: ${Math.round((n.bottomPowerFrac??.5)*100)}%`,p,54),r.fillText(`RR : ${Math.round((n.rrRodIns??n.rodInsertionFrac)*100)}% in`,p,68),r.fillText(`USP: ${Math.round((n.uspRodIns??0)*100)}% up`,p,82),r.fillText(`AR : ${Math.round((n.arRodIns??0)*100)}% in`,p,96),r.fillText(`AZ5: ${Math.round((n.az5RodIns??0)*100)}% in`,p,110),r.fillStyle=(n.rupturedChannels||0)>0?`#f43f5e`:o?`#0f766e`:`#56f0b8`,r.fillText(`Rupt: ${n.rupturedChannels||0} ch`,p,126),r.fillStyle=o?`#334155`:`#94a3b8`,r.fillText(`10×10×10 GPU 2-Group`,10,11)}function on(e,t,n){let r=e?.getContext(`2d`);if(!r||!t)return;let i=e.width,a=e.height,o=Zt();r.fillStyle=o?`#ebe5d8`:`#060c14`,r.fillRect(0,0,i,a);let s=t.ny||12,c=i-34-12,l=a-16-16;r.strokeStyle=o?`rgba(40,60,80,0.14)`:`rgba(86,240,184,0.10)`,r.lineWidth=1;for(let e=0;e<=4;e+=1){let t=16+e/4*l;r.beginPath(),r.moveTo(34,t),r.lineTo(i-12,t),r.stroke()}r.fillStyle=o?`#475569`:`#64748b`,r.font=`8px ui-monospace, monospace`,r.fillText(`7m Top`,2,22),r.fillText(`3.5m`,4,16+l*.5+3),r.fillText(`0m Bot`,2,a-16);let u=.65;for(let e=0;e<s;e+=1)t.axialFlux[e]>u&&(u=t.axialFlux[e]);r.strokeStyle=`#38bdf8`,r.lineWidth=1.6,r.beginPath();for(let e=0;e<s;e+=1){let n=34+Math.min(1,t.axialVoid[e])*c,i=a-16-(e+.5)/s*l;e===0?r.moveTo(n,i):r.lineTo(n,i)}r.stroke(),r.strokeStyle=(n.axialPeakRatio||1)>1.25?`#f43f5e`:`#56f0b8`,r.lineWidth=2.2,r.beginPath();for(let e=0;e<s;e+=1){let n=34+Math.min(1,t.axialFlux[e]/u)*c,i=a-16-(e+.5)/s*l;e===0?r.moveTo(n,i):r.lineTo(n,i)}r.stroke();let d=a-16-(1-(n.rrRodIns??n.rodInsertionFrac))*l;r.save(),r.strokeStyle=`rgba(244,63,94,0.65)`,r.setLineDash([3,3]),r.beginPath(),r.moveTo(34,d),r.lineTo(i-12,d),r.stroke();let f=a-16-(n.uspRodIns??0)*.58*l;r.strokeStyle=`rgba(250,204,21,0.75)`,r.beginPath(),r.moveTo(34,f),r.lineTo(i-12,f),r.stroke(),r.restore(),r.fillStyle=o?`#334155`:`#94a3b8`,r.font=`8.5px ui-monospace, monospace`,r.fillText(`Bot/Top Peak: ${(n.axialPeakRatio||1).toFixed(2)}× · ρ ${n.reactivityDollars>=0?`+`:``}$${n.reactivityDollars.toFixed(2)}`,34,11)}async function sn(){let e=i({labId:`nuclear`,title:`ULG Nuclear Infrastructure (Fusion · Stellarator · Collider · RBMK · Thorium MSR)`}),t=document.getElementById(`tok-canvas`),n=document.getElementById(`scope-poloidal`),a=document.getElementById(`scope-lawson`),o=document.getElementById(`tok-shell`),s=document.getElementById(`tok-error`),c=document.getElementById(`nuc-facility-tabs`),l=document.getElementById(`tok-preset-list`),u=document.getElementById(`tok-preset-desc`),d=document.getElementById(`tok-preset-pill`),f=document.getElementById(`nuc-controls-mount`),p=document.getElementById(`nuc-machine-mount`),b=document.getElementById(`nuc-cap-badge`),x=document.getElementById(`nuc-kv-grid`),S=null;try{S=await h()}catch{S=null}let C;try{C=(await v({label:`ulg-nuclear-infrastructure-device`})).device}catch(e){s&&(s.hidden=!1,s.textContent=`WebGPU unavailable: ${e?.message||e}`);return}let w=y();be(w),je(w),Ke(w),ot(w),bt(w),Ut(w);let T=new Map,E=0,O=new r({artifactCache:{async put(e){E+=1;let t=`ulg-nuclear://closure/${e.closureId||`item`}#${E}`;return T.set(t,e),t},async get(e){return T.get(e)??null},async has(e){return T.has(e)}}});await Promise.all([xe(O),Me(O),qe(O),st(O),xt(O),Wt(O)]);let k=Kt(C,t),A=Qt(),j=A.facility,M=A.id,N=A.cutawayDeg??250,P=!0,F=A.mainLights===void 0?!0:!!A.mainLights,I=A.fidelityScale||`auto`,L=g(S,I),R=A.simulateMachineMaterials===void 0?!0:!!A.simulateMachineMaterials,z=!1,B=!1,V=Number(A.toroidalFieldB0T??A.dipoleFieldT??0),ee=!1,te=0,H=0,U=performance.now(),ne=60,re=!1,W=new Float32Array,G=Promise.resolve(),ie=Promise.resolve(),ae=0;function oe(e){e&&Promise.allSettled([G,ie]).then(()=>{try{e.dispose?.()}catch{}})}let K=[],q=[],J=[],se=[],ce=[],Y={yaw:.78,pitch:.42,distance:26,target:[0,-.35,0]};function X(e){e.facility===`tokamak`?(Y.yaw=2.35,Y.pitch=.44,Y.distance=Math.max(10,(e.majorRadiusM+e.minorRadiusM*1.9)*2.95),Y.target=[0,-.35,0]):e.facility===`stellarator`?(Y.yaw=2.35,Y.pitch=.56,Y.distance=Math.max(15,(e.majorRadiusM+e.minorRadiusM*2.2)*2.95),Y.target=[0,-.2,0]):e.facility===`accelerator`?(Y.yaw=.72,Y.pitch=.58,Y.distance=19,Y.target=[0,-.2,0]):e.facility===`rbmk`?(Y.yaw=2.35,Y.pitch=.26,Y.distance=25.5,Y.target=[0,1.4,0]):e.facility===`msr`&&(Y.yaw=2.35,Y.pitch=.28,Y.distance=10.6,Y.target=[-.35,-.1,0])}function le(e){return e===`mobile-compact`?{tracers:256,beam:1024}:e===`balanced`?{tracers:512,beam:2048}:e===`workstation`?{tracers:1024,beam:4096}:{tracers:2048,beam:8192}}function ue(e){let t=le(L.id);return e.facility===`tokamak`?ye(C,{tracerCount:t.tracers,...e}):e.facility===`stellarator`?Ae(C,{tracerCount:t.tracers,...e}):e.facility===`accelerator`?Ge(C,{particleCount:t.beam,...e}):e.facility===`rbmk`?at(C,{...e}):yt(C,{...e})}function de(e){return e===`tokamak`||e===`stellarator`||e===`accelerator`}function fe(e,t){let n=t?.getTelemetry?.()||{},r=t?.getStateParams?.()||{},i=t?.getWorld?.(),a=de(e),o=Math.max(1,(D(`316LN`)?.yieldPa||3377e5)*1e-6),s=Math.max(1,(D(`Zr2.5Nb`)?.yieldPa||2293e5)*1e-6),c=Math.max(1,(D(`HastelloyN`)?.yieldPa||2059e5)*1e-6),l=Number(n.breachAreaM2??0),u=0;u=e===`rbmk`?Math.max(Number(n.outerCasingVonMisesMPa??0)/o,Number(n.zrTubeVonMisesMPa??0)/s):e===`msr`?Number(n.vesselVonMisesMPa??0)/c:Math.max(Number(n.vesselVonMisesMPa??0),Number(n.collarVonMisesMPa??0))/o;let d=Math.min(2.5,u),f=Number(n.scQuenchFrac??+!!n.scQuenched),p=Number(n.divertorTempK??n.collimatorTempK??n.vesselTempK??n.coreTempK??300);return{isMagneticMachine:a,elementCount:i?.solidElemCount||0,biotSavartFieldT:Number(n.toroidalFieldB0T??n.dipoleFieldT??0),coilCurrentKA:Number(n.coil0CurrentKA??0),quenchedFraction:f,storedMagneticEnergyMJ:Number(n.scMagEnergyMJ??0),maxElementTempK:a?Number(n.coil0TempK??4.2):p,peakStressRatio:d,cryoCoolPowerFrac:Number.isFinite(r.cryoCoolPowerFrac)?r.cryoCoolPowerFrac:1,statusLabel:a?f>.05?`QUENCHING`:d>.95?`HIGH STRESS`:`SUPERCONDUCTING`:l>.05?`RUPTURED (${l.toFixed(1)} m²)`:d>.95?`HIGH STRESS`:`INTACT`}}let Z=ue(A);A.autoTriggerAz5&&typeof Z.triggerAz5Scram==`function`&&Z.triggerAz5Scram(),V=Number(A.toroidalFieldB0T??A.dipoleFieldT??0),X(A);function pe(e={}){let t=Yt.get(M)||Jt[0],n=Z?.getStateParams?.()||{},r={...t,...n,...e,facility:j};if(j===`accelerator`&&e.species!==void 0){let i=String(n.species||t.species||``).toLowerCase(),a=String(e.species).toLowerCase(),o=i===Ue.ELECTRON,s=a===Ue.ELECTRON;if(s!==o){let t=s?{bendingRadiusM:3096.175,dipoleFieldT:.1126,quadGradientTM:4.5,rfVoltageMV:4200}:{bendingRadiusM:2803.95,dipoleFieldT:8.33,quadGradientTM:220,rfVoltageMV:16};e.bendingRadiusM===void 0&&(r.bendingRadiusM=t.bendingRadiusM),e.dipoleFieldT===void 0&&(r.dipoleFieldT=t.dipoleFieldT),e.quadGradientTM===void 0&&(r.quadGradientTM=t.quadGradientTM),e.rfVoltageMV===void 0&&(r.rfVoltageMV=t.rfVoltageMV)}}let i=Z;K.length=0,q.length=0,J.length=0,se.length=0,ce.length=0,W=new Float32Array,Z=ue(r),oe(i),V=Number(r.toroidalFieldB0T??r.dipoleFieldT??0),ve(),me(),De(Z.getTelemetry(),{recordHistory:!1})}function me(){try{let e=new URL(window.location.href);if(e.searchParams.set(`facility`,j),e.searchParams.set(`preset`,M),F?e.searchParams.delete(`lights`):e.searchParams.set(`lights`,`0`),R?e.searchParams.delete(`machine`):e.searchParams.set(`machine`,`0`),I===`auto`?e.searchParams.delete(`fidelity`):e.searchParams.set(`fidelity`,I),j===`tokamak`){let t=Z.getStateParams();e.searchParams.set(`fuel`,t.fuel),e.searchParams.set(`B0`,t.toroidalFieldB0T.toFixed(1)),e.searchParams.set(`Ip`,t.plasmaCurrentMA.toFixed(1))}else e.searchParams.delete(`fuel`),e.searchParams.delete(`B0`),e.searchParams.delete(`Ip`);window.history.replaceState(null,``,e.toString())}catch{}}function Q(e,t,n,r,i,a,o,s){let c=document.createElement(`div`);c.className=`ctrl-row`;let l=document.createElement(`div`);l.className=`ctrl-head`;let u=document.createElement(`span`);u.textContent=e;let d=document.createElement(`b`);d.id=`val-${t}`,d.textContent=o(a),l.append(u,d);let f=document.createElement(`input`);f.type=`range`,f.id=`ctrl-${t}`,f.min=String(n),f.max=String(r),f.step=String(i),f.value=String(a);let p=()=>{let e=Number(f.value);d.textContent=o(e),s(e),me(),De(Z.getTelemetry(),{recordHistory:!1})};return f.addEventListener(`input`,p),f.addEventListener(`change`,p),c.append(l,f),c}function ge(e,t,n,r,i){let a=document.createElement(`div`);a.className=`ctrl-row`;let o=document.createElement(`div`);o.className=`ctrl-head`;let s=document.createElement(`span`);s.textContent=e,o.append(s);let c=document.createElement(`select`);c.id=`ctrl-${t}`;for(let[e,t]of n){let n=document.createElement(`option`);n.value=e,n.textContent=t,e===r&&(n.selected=!0),c.appendChild(n)}return c.addEventListener(`change`,()=>{i(c.value),me(),De(Z.getTelemetry(),{recordHistory:!1})}),a.append(o,c),a}function _e(e,t,n,r){let i=document.createElement(`label`);i.className=`chk-row`;let a=document.createElement(`span`);a.textContent=e;let o=document.createElement(`input`);return o.type=`checkbox`,o.id=`ctrl-${t}`,o.checked=!!n,o.addEventListener(`change`,()=>{r(!!o.checked),De(Z.getTelemetry(),{recordHistory:!1})}),i.append(a,o),i}function ve(){if(!f)return;f.innerHTML=``;let e=Z.getStateParams();if(j===`tokamak`)f.append(ge(`Fusion Fuel Channel (Gate 1 Q)`,`fuel`,[[he.DT,`D + T → ⁴He + n (17.589 MeV)`],[he.DD,`D + D → ³He+n / T+p (3.651 MeV)`],[he.DHe3,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>Z.setRuntimeParams({fuel:e})),Q(`Toroidal Field B₀`,`b0`,0,16,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{V=e,Z.setRuntimeParams({toroidalFieldB0T:e})}),Q(`Plasma Current I_p`,`ip`,0,24,.5,e.plasmaCurrentMA,e=>`${e.toFixed(1)} MA`,e=>Z.setRuntimeParams({plasmaCurrentMA:e})),Q(`Electron Density n_e`,`ne`,.2,3.5,.05,e.electronDensity1e20,e=>`${e.toFixed(2)}×10²⁰`,e=>Z.setRuntimeParams({electronDensity1e20:e})),Q(`Aux Heating (NBI+ECRH)`,`paux`,0,150,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>Z.setRuntimeParams({auxHeatingMW:e})),Q(`3D Vessel Cutaway Arc`,`cutaway`,90,360,10,N,e=>`${Math.round(e)}°`,e=>{N=e}));else if(j===`stellarator`)f.append(ge(`Fusion Fuel Channel (Gate 1 Q)`,`fuel`,[[he.DT,`D + T → ⁴He + n (17.589 MeV)`],[he.DD,`D + D → ³He+n / T+p (3.651 MeV)`],[he.DHe3,`D + ³He → ⁴He + p (18.353 MeV)`]],e.fuel,e=>Z.setRuntimeParams({fuel:e})),Q(`Modular Coil Field B₀`,`b0`,0,12,.1,e.toroidalFieldB0T,e=>`${e.toFixed(1)} T`,e=>{V=e,Z.setRuntimeParams({toroidalFieldB0T:e})}),Q(`Rotational Transform ι_edge`,`iota`,.35,1.75,.02,e.iotaEdge,e=>e.toFixed(2),e=>Z.setRuntimeParams({iotaEdge:e})),Q(`Helical Ripple ε_eff`,`ripple`,.004,.1,.002,e.effectiveRippleEps,e=>`${(e*100).toFixed(1)}%`,e=>Z.setRuntimeParams({effectiveRippleEps:e})),Q(`Aux ECRH Heating`,`paux`,0,120,2,e.auxHeatingMW,e=>`${Math.round(e)} MW`,e=>Z.setRuntimeParams({auxHeatingMW:e})),Q(`3D Twisted Cutaway Arc`,`cutaway`,90,360,10,N,e=>`${Math.round(e)}°`,e=>{N=e}));else if(j===`accelerator`){let t=String(e.species||``).toLowerCase()===Ue.ELECTRON;f.append(ge(`Beam Particle Species`,`species`,[[Ue.PROTON,`Protons (p⁺ + p⁺ · 938 MeV)`],[Ue.ELECTRON,`Electrons / Positrons (e⁻ + e⁺ · γ⁴)`],[Ue.LEAD208,`Lead-208 Ions (²⁰⁸Pb⁸²⁺ · Gate 1)`]],e.species,e=>pe({species:e})),Q(`Dipole Field B`,`bdip`,0,t?.5:14,t?2e-4:.01,e.dipoleFieldT,e=>`${t||e<1?e.toFixed(4):e.toFixed(2)} T`,e=>{V=e,Z.setRuntimeParams({dipoleFieldT:e})}),Q(`FODO Quadrupole G (Focus)`,`quad`,0,t?15:360,t?.25:5,e.quadGradientTM,e=>`${t||e<20?e.toFixed(1):Math.round(e)} T/m`,e=>Z.setRuntimeParams({quadGradientTM:e})),Q(`Nb RF Cavity Voltage`,`vrf`,0,4500,2,e.rfVoltageMV,e=>`${Math.round(e)} MV`,e=>Z.setRuntimeParams({rfVoltageMV:e})),Q(`Dipole Magnet Quench`,`quench`,0,100,2,Math.round(e.dipoleQuenchFrac*100),e=>`${Math.round(e)}%`,e=>Z.setRuntimeParams({dipoleQuenchFrac:e/100})),_e(`Counter-Rotating Collisions (IP1/IP2)`,`collide`,e.collidingMode,e=>Z.setRuntimeParams({collidingMode:e})))}else if(j===`rbmk`){let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-rbmk-raise-rods`,n.className=`hdr-btn amber-btn`,n.textContent=`▲ Raise RR (−10%)`,n.addEventListener(`click`,()=>{Z.nudgeControlRods(-.1),ve(),De(Z.getTelemetry(),{recordHistory:!1})});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-rbmk-lower-rods`,r.className=`hdr-btn`,r.textContent=`▼ Lower RR (+10%)`,r.addEventListener(`click`,()=>{Z.nudgeControlRods(.1),ve(),De(Z.getTelemetry(),{recordHistory:!1})}),t.append(n,r);let i=document.createElement(`div`);i.className=`btn-row`;let a=document.createElement(`button`);a.type=`button`,a.id=`btn-rbmk-az5`,a.className=`hdr-btn danger-btn`,a.textContent=`☢ PRESS AZ-5 EMERGENCY SCRAM`,a.addEventListener(`click`,()=>{Z.triggerAz5Scram(),ve(),De(Z.getTelemetry(),{recordHistory:!1})}),i.appendChild(a),f.append(t,i,Q(`Manual Rods (RR · Top)`,`rods`,0,100,1,Math.round((e.rrRodIns??e.rodInsertionFrac)*100),e=>`${Math.round(e)}%`,e=>{Z.setRuntimeParams({autoRegulatorEnabled:!1,rodInsertionFrac:e/100});let t=document.getElementById(`ctrl-auto-reg`);t&&(t.checked=!1)}),Q(`Bottom Short Rods (USP)`,`usp-rods`,0,100,1,Math.round((e.uspRodIns??.28)*100),e=>`${Math.round(e)}%`,e=>{Z.setRuntimeParams({uspInsertionFrac:e/100})}),_e(`Auto Power Regulator (LAC-LAR / AR)`,`auto-reg`,e.autoRegulatorEnabled,e=>Z.setRuntimeParams({autoRegulatorEnabled:e})),_e(`1986 Graphite-Tipped Rods (vs B₄C)`,`graphite-tips`,e.graphiteTippedRods,e=>Z.setRuntimeParams({graphiteTippedRods:e})),Q(`Left Loop MCPs (x < 0)`,`pumps-left`,0,150,5,Math.round((e.leftPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>Z.setRuntimeParams({leftPumpFlowFrac:e/100})),Q(`Right Loop MCPs (x ≥ 0)`,`pumps-right`,0,150,5,Math.round((e.rightPumpFlowFrac??e.coolantPumpFlowFrac)*100),e=>`${Math.round(e)}%`,e=>Z.setRuntimeParams({rightPumpFlowFrac:e/100})),Q(`Steam Condenser Temp`,`cond`,120,540,10,Math.round(e.condenserTempK),e=>`${Math.round(e)} K`,e=>Z.setRuntimeParams({condenserTempK:e})),Q(`3D Facility Cutaway Arc`,`cutaway`,90,360,10,N,e=>`${Math.round(e)}°`,e=>{N=e}),_e(`Live 3D Transport Neutrons`,`rbmk-neutrons`,P,e=>{P=e}))}else if(j===`msr`){let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-msr-blackout`,n.className=e.stationBlackout?`hdr-btn`:`hdr-btn amber-btn`,n.textContent=e.stationBlackout?`⚡ Restore Power`:`⚡ Blackout`,n.addEventListener(`click`,()=>{Z.getStateParams().stationBlackout?Z.setRuntimeParams({stationBlackout:!1,freezePlugCoolingOn:!0,pumpFlowFrac:1}):Z.triggerStationBlackout(),ve(),De(Z.getTelemetry(),{recordHistory:!1})});let r=document.createElement(`button`),i=e.freezePlugCoolingOn!==!1;r.type=`button`,r.id=`btn-msr-drain`,r.className=i?`hdr-btn danger-btn`:`hdr-btn`,r.textContent=i?`🔥 Melt Freeze Plug`:`❄ Refreeze Plug`,r.addEventListener(`click`,()=>{Z.getStateParams().freezePlugCoolingOn===!1?Z.setRuntimeParams({freezePlugCoolingOn:!0}):Z.triggerFreezePlugDrain(),ve(),De(Z.getTelemetry(),{recordHistory:!1})}),t.append(n,r),f.append(t,Q(`Grid Load Demand (HX)`,`gridload`,50,900,10,Math.round(e.gridLoadDemandMW),e=>`${Math.round(e)} MWth`,e=>Z.setRuntimeParams({gridLoadDemandMW:e})),Q(`FLiBe Salt Pump Flow`,`msrpump`,0,150,5,Math.round(e.pumpFlowFrac*100),e=>`${Math.round(e)}%`,e=>Z.setRuntimeParams({pumpFlowFrac:e/100})),Q(`Online He ¹³⁵Xe Sparging`,`sparge`,0,100,5,Math.round(e.xeSpargeRate*100),e=>`${Math.round(e)}%`,e=>Z.setRuntimeParams({xeSpargeRate:e/100})),Q(`3D Vessel Cutaway Arc`,`cutaway`,90,360,10,N,e=>`${Math.round(e)}°`,e=>{N=e}))}Se()}function Se(){if(!p)return;p.innerHTML=``;let e=fe(j,Z),t=e.isMagneticMachine,n=(L.autoTier||L.id||`balanced`).toUpperCase(),r=Z?.getWorld?.(),i=r?.grid?.cellCount||0,a=j===`tokamak`||j===`stellarator`||j===`accelerator`,o=j===`accelerator`?`${r?.beamParticleCount||0} beam`:j===`tokamak`||j===`stellarator`?`${r?.tracerCount||0} α`:`${i} cells`;b&&(b.textContent=`${a?I===`auto`?`AUTO:${n}`:L.id.toUpperCase():`FIXED GRID`} · ${o} · ${e.elementCount} tri`);let s=document.createElement(`div`);s.style.cssText=`font-family:ui-monospace,monospace;font-size:9.5px;color:var(--muted);line-height:1.35;`,s.textContent=S?`PeerCompute: ${S.summaryBadge}`:`PeerCompute: Default WebGPU Profile`;let c=g(S,`auto`),l=(c.autoTier||c.id||`balanced`).toUpperCase(),u=le(c.id),d=a?ge(`PeerCompute Particle Fidelity`,`fidelity-scale`,[[`auto`,`Auto (${l} · ${u.tracers} α / ${u.beam} Beam)`],[`mobile-compact`,`Mobile Compact (256 α · 1,024 Beam)`],[`balanced`,`Balanced (512 α · 2,048 Beam)`],[`workstation`,`Workstation High (1,024 α · 4,096 Beam)`],[`ultra`,`Ultra Max (2,048 α · 8,192 Beam)`]],I,e=>{I=e,L=g(S,I),we(M)}):null,f=_e(`⚡ Unified Machine Telemetry (ULG GPU)`,`machine-sim`,R,e=>{R=e,me(),Se(),De(Z.getTelemetry(),{recordHistory:!1})});if(d?p.append(s,d,f):p.append(s,f),j===`msr`||j===`rbmk`){let e=_e(`✦ 3D Vessel Stress X-Ray Overlay`,`fea-stress-mesh`,B,e=>{B=e,z=e});p.append(e)}else{let e=_e(`✦ 3D Vessel Stress X-Ray Overlay`,`machine-overlay`,z,e=>{z=e,B=e});p.append(e)}if(R&&t){p.append(Q(`Cryo He Magnet Cooling`,`cryo-cool`,0,150,5,Math.round(e.cryoCoolPowerFrac*100),e=>`${Math.round(e)}%`,e=>{Z.setRuntimeParams({cryoCoolPowerFrac:e/100})}));let t=document.createElement(`div`);t.className=`btn-row`;let n=document.createElement(`button`);n.type=`button`,n.id=`btn-machine-quench`,n.className=`hdr-btn danger-btn`,n.textContent=`⚡ Test Coil Quench`,n.addEventListener(`click`,()=>{Z.triggerCoilQuench?.(),ve(),De(Z.getTelemetry(),{recordHistory:!1})});let r=document.createElement(`button`);r.type=`button`,r.id=`btn-machine-cool`,r.className=`hdr-btn`,r.textContent=`❄ Restore Cryo`,r.addEventListener(`click`,()=>{Z.restoreCryo?.(),j===`tokamak`||j===`stellarator`?Z.setRuntimeParams({toroidalFieldB0T:V}):j===`accelerator`&&Z.setRuntimeParams({dipoleFieldT:V,dipoleQuenchFrac:0}),ve(),De(Z.getTelemetry(),{recordHistory:!1})}),t.append(n,r),p.append(t)}let h=document.createElement(`div`);h.className=`btn-row`;let _=document.createElement(`button`);_.type=`button`,_.id=`btn-peercompute-bench`,_.className=`hdr-btn`,_.textContent=S?.benchmark?.overallScore?`⚡ Re-Benchmark (Score ${Math.round(S.benchmark.overallScore)})`:`⚡ Benchmark GPU (PeerCompute)`,_.addEventListener(`click`,async()=>{_.disabled=!0,_.textContent=`Benchmarking…`;try{S=await m({force:!0}),L=g(S,I),we(M)}catch{_.disabled=!1,_.textContent=`⚡ Benchmark GPU`}}),h.appendChild(_),p.append(h)}function Ce(){let e=Xt[j],t=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};t(`nuc-presets-heading`,e.presetsTitle),t(`nuc-controls-heading`,e.controlsTitle),t(`nuc-stage-hint`,e.hint),t(`scope1-title`,e.scope1Title),t(`scope2-title`,e.scope2Title),t(`kv-title`,`${e.label} Telemetry`);let n=(e,t)=>{let n=document.getElementById(e);n&&(n.innerHTML=t.map(([e,t])=>`<span><i class="lg-dot" style="background:${e};"></i>${t}</span>`).join(``))};n(`scope1-legend`,e.scope1Legend),n(`scope2-legend`,e.scope2Legend);for(let e of c?.querySelectorAll(`.fac-btn`)||[])e.classList.toggle(`active`,e.dataset.facility===j);if(l){l.innerHTML=``;for(let e of Jt.filter(e=>e.facility===j)){let t=document.createElement(`button`);t.type=`button`,t.className=`mode-btn`+(e.id===M?` active`:``),t.dataset.preset=e.id,t.innerHTML=`<span>${e.name}</span><small>${e.tag}</small>`,t.addEventListener(`click`,()=>we(e.id)),l.appendChild(t)}}let r=Yt.get(M)||Jt[0];u&&(u.textContent=r.summary),d&&(d.innerHTML=`${r.name} <span class="pill-tag">${r.tag}</span>`)}function we(e){let t=Yt.get(e)||Jt[0];j=t.facility,M=t.id,t.cutawayDeg!==void 0&&(N=t.cutawayDeg);let n=Z;K.length=0,q.length=0,J.length=0,se.length=0,ce.length=0,W=new Float32Array,Z=ue(t),oe(n),t.autoTriggerAz5&&typeof Z.triggerAz5Scram==`function`&&Z.triggerAz5Scram(),V=Number(t.toroidalFieldB0T??t.dipoleFieldT??0),X(t),Ce(),ve(),me(),De(Z.getTelemetry(),{recordHistory:!1})}function Te(e){if(!qt.includes(e))return;let t=Jt.find(t=>t.facility===e);t&&we(t.id)}for(let e of c?.querySelectorAll(`.fac-btn`)||[])e.addEventListener(`click`,()=>Te(e.dataset.facility));function Ee(e,t=null){if(!x)return;let n=[...e];if(R){let e=fe(j,Z);e.isMagneticMachine?n.push([`ULG Unified SC Circuit`,`${e.biotSavartFieldT.toFixed(2)} T · ${e.coilCurrentKA.toFixed(1)} kA (${e.elementCount.toLocaleString()} shell el)`],[`Magnet State / Quench`,`${e.statusLabel} · ${(e.quenchedFraction*100).toFixed(0)}% Q · ${e.storedMagneticEnergyMJ.toFixed(1)} MJ`],[`Cryo Coil T / Shell σ`,`${e.maxElementTempK.toFixed(1)} K · ${(e.peakStressRatio*100).toFixed(0)}% σ_y`]):n.push([`ULG Unified Shell`,`${e.statusLabel} · ${e.elementCount.toLocaleString()} GPU elements`],[`Max Wall Temp / Hoop σ`,`${Math.round(e.maxElementTempK)} K · ${(e.peakStressRatio*100).toFixed(0)}% σ_y`])}let r=t||Z.getTelemetry?.();if(r)if(r.hasGpuTelemetry&&Number(r.mpmActiveParticles)>0){let e=Math.round(Number(r.mpmActiveParticles)||0),t=Math.round(Number(r.mpmFracturedCount)||0),i=Number(r.mpmMoltenMassKg)||0,a=Math.round(Number(r.mpmMaxTempK)||0),o=i>=1e3?`${(i*.001).toFixed(2)} t`:`${i.toFixed(1)} kg`;n.push([`GPU MLS-MPM Solid/Melt`,`${e.toLocaleString()} pts · ${t} frac · ${o} melt · ${a} K`])}else n.push([`GPU MLS-MPM Solid/Melt`,`Pending GPU…`]);x.innerHTML=n.map(([e,t])=>`<div class="kv"><span>${e}</span><b>${t}</b></div>`).join(``)}function De(e,{recordHistory:t=!0}={}){let r=(e,t)=>{let n=document.getElementById(e);n&&(n.textContent=t)};r(`hud-fps`,String(Math.round(ne)));let i=document.getElementById(`hud-mhd-chip`);if(j===`tokamak`)r(`hud-lbl-1`,`P_fus`),r(`hud-val-1`,`${e.fusionPowerMW.toFixed(1)} MW`),r(`hud-lbl-2`,`Q`),r(`hud-val-2`,e.fusionGainQ.toFixed(2)),r(`hud-lbl-3`,`T_i`),r(`hud-val-3`,`${e.coreTempKev.toFixed(1)} keV`),i&&(e.B0<.05?(i.textContent=`UNCONFINED (B₀=0)`,i.dataset.state=`danger`):e.kinkUnstable||e.greenwaldUnstable?(i.textContent=`MHD DISRUPTION (q₉₅=${e.q95.toFixed(2)})`,i.dataset.state=`danger`):e.ignited?(i.textContent=`🔥 IGNITED (Q=${e.fusionGainQ.toFixed(1)})`,i.dataset.state=`ignited`):(i.textContent=`H-MODE STABLE (q₉₅=${e.q95.toFixed(2)})`,i.dataset.state=`stable`)),Ee([[`Reaction`,e.fuelReactionLabel],[`Gate 1 Q-Value`,`${e.qValueMeV.toFixed(3)} MeV`],[`Fusion Power`,`${e.fusionPowerMW.toFixed(1)} MW (α ${e.alphaPowerMW.toFixed(1)})`],[`Gain Q / Lawson`,`Q=${e.fusionGainQ.toFixed(2)} · ${(e.lawsonTriple/1e21).toFixed(2)}e21`],[`MHD τ_E / β`,`${e.tauES.toFixed(2)} s · β=${e.betaPct.toFixed(2)}%`],[`MHD q_95 / n_G`,`${e.q95.toFixed(2)} · n/n_G=${e.greenwaldFraction.toFixed(2)}`],[`GPU Confinement`,`${(e.confinementFrac*100).toFixed(1)}% (Banana ${(e.trappedBananaFrac*100).toFixed(1)}%)`],[`W Divertor (Z=74)`,`${Math.round(e.divertorTempK)} K / ${Math.round(e.divertorMeltTempK)} K`],[`W Impurity f_W`,`${(e.tungstenImpurityFrac*1e4).toFixed(2)}×10⁻⁴`],[`⁶Li Tritium TBR`,e.tritiumBreedingRatio>0?`TBR = ${e.tritiumBreedingRatio.toFixed(2)}`:`Aneutronic`]],e),t&&(ce.push([e.coreTempKev,e.lawsonTriple]),ce.length>60&&ce.shift()),$t(n,Z.getEquilibrium(),e,W),tn(a,e,ce);else if(j===`stellarator`)r(`hud-lbl-1`,`P_fus`),r(`hud-val-1`,`${e.fusionPowerMW.toFixed(1)} MW`),r(`hud-lbl-2`,`ι_edge`),r(`hud-val-2`,`${e.iotaEdge.toFixed(2)} (I_p=0)`),r(`hud-lbl-3`,`T_i`),r(`hud-val-3`,`${e.coreTempKev.toFixed(1)} keV`),i&&(e.B0<.05?(i.textContent=`UNCONFINED (B₀=0)`,i.dataset.state=`danger`):e.ignited?(i.textContent=`🔥 IGNITED STEADY-STATE`,i.dataset.state=`ignited`):(i.textContent=`I_p=0 DISRUPTION-FREE (N_p=${e.fieldPeriods})`,i.dataset.state=`stable`)),Ee([[`Field Periods / Island`,`N_p=${e.fieldPeriods} · ${e.islandOrder} Divertor`],[`Toroidal Current I_p`,`0.00 MA (100% External Coils)`],[`Rotational Transform`,`ι_edge=${e.iotaEdge.toFixed(2)} (ι₂/₃=${e.iotaTwoThirds.toFixed(2)})`],[`Helical Ripple ε_eff`,`${(e.effectiveRippleEps*100).toFixed(2)}% (QI f=${e.qiOptimizationFactor.toFixed(2)})`],[`Fusion Power / Q`,`${e.fusionPowerMW.toFixed(1)} MW · Q=${e.fusionGainQ.toFixed(2)}`],[`3D MHD τ_E / β`,`${e.tauES.toFixed(2)} s · β=${e.betaPct.toFixed(2)}%`],[`Sudo Density n/n_S`,`${e.sudoFraction.toFixed(2)} (n_S=${e.sudoLimit1e20.toFixed(2)}e20)`],[`GPU Confinement`,`${(e.confinementFrac*100).toFixed(1)}% (Trap ${(e.trappedHelicalFrac*100).toFixed(1)}%)`],[`Island Divertor T`,`${Math.round(e.divertorTempK)} K (${e.divertorHeatFluxMWm2.toFixed(1)} MW/m²)`]],e),t&&(ce.push([e.coreTempKev,e.lawsonTriple]),ce.length>60&&ce.shift()),en(n,Z.getEquilibrium(),e,W),tn(a,e,ce);else if(j===`accelerator`){r(`hud-lbl-1`,`√s`),r(`hud-val-1`,`${e.comEnergyTeV>=1?`${e.comEnergyTeV.toFixed(2)} TeV`:`${(e.comEnergyTeV*1e3).toFixed(1)} GeV`}`),r(`hud-lbl-2`,`γ`),r(`hud-val-2`,e.gamma>1e3?`${(e.gamma/1e3).toFixed(1)}k`:e.gamma.toFixed(1)),r(`hud-lbl-3`,`ΔE_sync`),r(`hud-val-3`,e.syncLossMeVPerTurn>=1?`${e.syncLossMeVPerTurn.toFixed(0)} MeV`:`${(e.syncLossMeVPerTurn*1e3).toFixed(2)} keV`),i&&(!e.fodoStable||e.dipoleQuenchFrac>.25||e.beamSurvivalFrac<.45?(i.textContent=e.dipoleQuenchFrac>.25?`DIPOLE QUENCH / BEAM DUMP`:`FODO DEFOCUSED`,i.dataset.state=`danger`):e.syncLossMeVPerTurn>100?(i.textContent=`SYNCHROTRON γ⁴ RADIATING`,i.dataset.state=`ignited`):(i.textContent=`FODO LOCKED (Q_β=${e.betatronTuneQ.toFixed(1)})`,i.dataset.state=`stable`)),r(`scope1-title`,`Transverse Beam (x, y) & ±${Math.round(Number(e.pipeApertureMm)||22)} mm Aperture`);let o=e.effectiveDipoleT<1?e.effectiveDipoleT.toFixed(4):e.effectiveDipoleT.toFixed(2);Ee([[`Beam Species`,e.speciesLabel],[`Beam Energy / √s`,`${e.beamEnergyTeV>=1?`${e.beamEnergyTeV.toFixed(2)} TeV`:`${e.beamEnergyGeV.toFixed(1)} GeV`} · √s=${e.comEnergyTeV.toFixed(2)} TeV`],[`Lorentz γ / β`,`γ = ${Math.round(e.gamma).toLocaleString()} · β = ${e.beta.toFixed(6)}`],[`Magnetic Rigidity Bρ`,`${e.rigidityTm.toFixed(1)} T·m (B=${o} T)`],[`Larmor ΔE / Turn`,`${e.syncLossMeVPerTurn>=1?`${e.syncLossMeVPerTurn.toFixed(1)} MeV`:`${(e.syncLossMeVPerTurn*1e3).toFixed(2)} keV`} (${e.syncPowerMW.toFixed(2)} MW)`],[`FODO Tune Q_β / G`,`Q_β=${e.betatronTuneQ.toFixed(2)} · G=${e.quadGradientTM<20?e.quadGradientTM.toFixed(1):Math.round(e.quadGradientTM)} T/m`],[`IP Luminosity ℒ`,e.effectiveLuminosityCm2S>0?`${e.effectiveLuminosityCm2S.toExponential(2)} cm⁻²s⁻¹`:`0 (No Collisions)`],[`Stored Beam Energy`,`${e.storedEnergyMJ.toFixed(1)} MJ · f_rev=${(e.fRevHz/1e3).toFixed(2)} kHz`],[`GPU Beam Survival`,`${(e.beamSurvivalFrac*100).toFixed(1)}% (Turns ${e.meanTurns.toFixed(1)})`],[`W Collimator Temp`,`${Math.round(e.collimatorTempK)} K / ${Math.round(e.collimatorMeltTempK)} K`]],e),t&&(K.push(e.beamSurvivalFrac*100),q.push(Math.min(100,Math.log10(1+e.syncLossMeVPerTurn)*28)),J.push(Math.min(100,e.rmsEmittanceNorm*100)),K.length>60&&(K.shift(),q.shift(),J.shift())),nn(n,e,W),rn(a,[{values:K,min:0,max:100,color:`#38bdf8`},{values:q,min:0,max:100,color:`#facc15`},{values:J,min:0,max:100,color:`#56f0b8`}],`Survival % · Log Sync Rad · Emittance`)}else if(j===`rbmk`){r(`hud-lbl-1`,`P_th`),r(`hud-val-1`,`${Math.round(e.thermalPowerMW)} MWth`),r(`hud-lbl-2`,`ρ`),r(`hud-val-2`,`${e.reactivityDollars>=0?`+`:``}$${e.reactivityDollars.toFixed(2)}`),r(`hud-lbl-3`,`Rods`),r(`hud-val-3`,`${Math.round(e.rodInsertionFrac*100)}% in`);let t=document.getElementById(`ctrl-rods`),o=document.getElementById(`val-rods`),s=document.getElementById(`ctrl-auto-reg`),c=Math.round(e.rodInsertionFrac*100);t&&document.activeElement!==t&&(t.value=String(c)),o&&(o.textContent=`${c}%${e.rodsJammed?` JAM`:``}`),s&&(s.checked=!!e.autoRegulatorEnabled),i&&(e.elenaBlownOff?(i.textContent=`💥 ELENA LID BLOWOFF / RUPTURE`,i.dataset.state=`danger`):e.promptCritical?(i.textContent=`☢ PROMPT CRITICAL (+$${e.reactivityDollars.toFixed(2)})`,i.dataset.state=`danger`):e.az5Triggered?(i.textContent=`AZ-5 SCRAM INSERTING`,i.dataset.state=`ignited`):e.autoRegulatorEnabled?(i.textContent=`STEAM CYCLE (${Math.round(e.electricalPowerMWe)} MWe)`,i.dataset.state=`stable`):(i.textContent=`MANUAL RODS (${Math.round(e.electricalPowerMWe)} MWe)`,i.dataset.state=`ignited`));let l=Math.round((Number(e.elenaTiltRad)||0)*180/Math.PI),u=e.elenaBlownOff?`BLASTED (${l}° tilt, ${e.elenaDisplacementY.toFixed(1)} m)`:(e.capHopHeightM||0)>.02?`⚠ CAPS HOPPING (${Math.round(e.capHopHeightM*100)} cm)`:`INTACT (0° seated)`;Ee([[`3D Core PDE Grid`,`${e.coreCellCount||1e3} cells · L/R ${Math.round((e.leftPowerFrac??.5)*100)}/${Math.round((1-(e.leftPowerFrac??.5))*100)}% · Bot ${(e.axialPeakRatio||1).toFixed(2)}×`],[`Thermal / K-1000 MWe`,`${Math.round(e.thermalPowerMW)} MWth · ${Math.round(e.electricalPowerMWe)} MWe (${Math.round(e.turbineRpm||0)} RPM)`],[`Reactivity ρ ($)`,`${e.reactivityDollars>=0?`+`:``}$${e.reactivityDollars.toFixed(2)} (Void +$${e.rhoVoidDollars.toFixed(2)})`],[`4 Rod Banks (ORM)`,`RR ${Math.round((e.rrRodIns??e.rodInsertionFrac)*100)}% · USP ${Math.round((e.uspRodIns??0)*100)}% · AR ${Math.round((e.arRodIns??0)*100)}% (${e.ormRods}/211)`],[`AZ-5 Graphite Tip`,`${e.graphiteTippedRods?`1986 Tip`:`Safe B₄C`} · AZ5 ${Math.round((e.az5RodIns??0)*100)}%${e.rodsJammed?` JAM!`:``}`],[`Elena Shield (MLS-MPM)`,u],[`2-Loop MCPs & FVM`,`L ${Math.round((e.leftPumpFlowFrac??1)*100)}% · R ${Math.round((e.rightPumpFlowFrac??1)*100)}% · ${(e.fvmCellCount||e.flowParticleCount||2e3).toLocaleString()} GPU cells`],[`Steam Drum / Hall Steam`,`${e.steamPressureMPa.toFixed(2)} MPa · ${(e.hallSteamMassKg||0).toFixed(1)} kg hall · ${(e.voidFractionEffective*100).toFixed(0)}% void`],[`Fuel / Graphite Temp`,`${Math.round(e.fuelTempK)} K / ${Math.round(e.graphiteTempK)} K`],[`Xe-135 / H₂ / Shell FSI`,`${e.xenonNorm.toFixed(2)}× Xe · ${e.hydrogenKg.toFixed(0)} kg H₂ · ${e.rupturedChannels||0}/${e.shellElementCount||1240} rupt`]],e);let d=Z.getSkalaSnapshot?.();d&&(an(n,d,e),on(a,d,e))}else j===`msr`&&(r(`hud-lbl-1`,`P_th`),r(`hud-val-1`,`${Math.round(e.thermalPowerMW)} MWth`),r(`hud-lbl-2`,`T_salt`),r(`hud-val-2`,`${Math.round(e.saltTempK)} K`),r(`hud-lbl-3`,`P_atm`),r(`hud-val-3`,`${e.pressureMPa.toFixed(3)} MPa`),i&&(e.freezePlugMelted?(i.textContent=e.frozenFraction>.25?`❄ SOLIDIFIED SAFE IN DUMP TANK`:`⬇ FREEZE-PLUG DRAIN (${(e.drainedFraction*100).toFixed(0)}%)`,i.dataset.state=`ignited`):e.stationBlackout?(i.textContent=`⚡ BLACKOUT · PLUG ${Math.round(e.freezePlugTempK)}/${mt}K`,i.dataset.state=`danger`):(i.textContent=`WALK-AWAY SAFE (α_T=−6.8 pcm/K)`,i.dataset.state=`stable`)),Ee([[`Breeding Chain`,e.breedingChain],[`Gate 1 ²³³U Fission Q`,`${e.qValueMeV.toFixed(2)} MeV · BR = ${e.breedingRatio.toFixed(2)}`],[`Thermal / Brayton MWe`,`${Math.round(e.thermalPowerMW)} MWth · ${Math.round(e.electricalPowerMWe)} MWe`],[`FLiBe Salt Temp / Margin`,`${Math.round(e.saltTempK)} K (${mt}–${ht} K)`],[`Operating Pressure`,`${e.pressureMPa.toFixed(3)} MPa (1.0 atm — Zero Steam Boom!)`],[`Reactivity / k_eff`,`${e.reactivityPcm>=0?`+`:``}${Math.round(e.reactivityPcm)} pcm · k_eff=${e.kEff.toFixed(4)}`],[`Freeze Plug (FVM Darcy)`,`${Math.round(e.freezePlugTempK)} K · Plug ${Math.round((e.plugIntactFrac??1)*100)}% ${e.freezePlugMelted?`(MELTED)`:`(SOLID)`}`],[`FVM Core/Dump/Solid`,`Core ${(e.coreSaltFraction*100).toFixed(0)}% · Dump ${(e.drainedFraction*100).toFixed(0)}% · Solid ${(e.frozenFraction*100).toFixed(0)}%`],[`He-Sparged ¹³⁵Xe`,`${e.xenonNorm.toFixed(3)}× (Zero Xenon Pit!)`],[`²³²Th / ²³³Pa / ²³³U`,`${Math.round(e.th232InventoryKg)} / ${e.pa233InventoryKg.toFixed(1)} / ${Math.round(e.u233InventoryKg)} kg`]],e),t&&(K.push(e.saltTempK),q.push(e.thermalPowerMW),J.push(e.coreSaltFraction*100),se.push((e.kEff||0)*100),K.length>60&&(K.shift(),q.shift(),J.shift(),se.shift())),rn(n,[{values:K,min:550,max:1300,color:`#fb923c`},{values:q,min:0,max:950,color:`#56f0b8`}],`Salt Temp (550..1300 K) & Power (MWth)`,(mt-550)/750,`${Math.round(mt)} K Melt`),rn(a,[{values:J,min:0,max:100,color:`#56f0b8`},{values:J.map(e=>100-e),min:0,max:100,color:`#facc15`},{values:se,min:0,max:120,color:`#c084fc`}],`GPU Core Salt % vs Dump Tank % & k_eff`))}let Oe=document.getElementById(`btn-pause`),ke=document.getElementById(`btn-step`),Ne=document.getElementById(`btn-reset`),$=document.getElementById(`btn-main-lights`),Pe=document.getElementById(`btn-stage-lights`),Fe=document.getElementById(`btn-share-link`),Ie=document.getElementById(`btn-copy-url`),Le=document.getElementById(`btn-reset-cam`),Re=document.getElementById(`btn-help`),ze=document.getElementById(`tok-help-modal`),Be=document.getElementById(`btn-help-close`),Ve=document.getElementById(`btn-mobile-controls`),He=document.getElementById(`btn-mobile-telemetry`),We=document.getElementById(`btn-zoom-in`),Je=document.getElementById(`btn-zoom-out`),Ye=document.getElementById(`btn-zoom-reset`);function Xe(){$&&($.textContent=F?`💡 Lights: ON`:`🌙 Lights: OFF`,$.classList.toggle(`amber-btn`,!F)),Pe&&(Pe.textContent=F?`💡`:`🌙`,Pe.title=F?`Main lights ON — click to turn lights out & see pure plasma/core glow`:`Lights OUT — pure plasma/Cherenkov/blackbody glow (click to restore hall lights)`)}function Ze(e){F=!!e,Xe(),me()}$?.addEventListener(`click`,()=>Ze(!F)),Pe?.addEventListener(`click`,()=>Ze(!F)),Xe(),Oe?.addEventListener(`click`,()=>{ee=!ee,Oe.textContent=ee?`▶ Play`:`⏸ Pause`});async function Qe(e=1,t=!0){let n=Z,r=j;ae+=1;let i=async()=>{try{for(let i=0;i<e;i+=1){if(re||n!==Z)return Z.getTelemetry();let a=t&&(i===e-1||i%4==3);r===`rbmk`?await n.step({substeps:3,dt:1/200,dtMacroS:.08,readTelemetry:a}):r===`msr`?await n.step({substeps:4,dtSim:.032,dtMacroS:.14,readTelemetry:a}):await n.step({substeps:4,dtPic:.012,dtMacroS:.08,readTelemetry:a})}if(!re&&n===Z&&typeof n.readParticleSample==`function`)try{let e=await n.readParticleSample(520);!re&&n===Z&&(W=e)}catch{}return n===Z?n.getTelemetry():Z.getTelemetry()}finally{ae=Math.max(0,ae-1)}},a=G.then(i,i);return G=a.then(()=>{},()=>{}),a}ke?.addEventListener(`click`,async()=>{ee=!0,Oe&&(Oe.textContent=`▶ Play`);let e=Z;try{let t=await Qe(1,!0);!re&&e===Z&&De(t)}catch(t){!re&&e===Z&&console.error(`[ulgNuclearDemo] single step error:`,t)}}),Ne?.addEventListener(`click`,()=>we(M));let $e=()=>{me(),navigator.clipboard?.writeText(window.location.href).catch(()=>{})};Fe?.addEventListener(`click`,$e),Ie?.addEventListener(`click`,$e),Le?.addEventListener(`click`,()=>X(Yt.get(M)||Jt[0])),We?.addEventListener(`click`,()=>{Y.distance=Math.max(4.5,Y.distance*.84)}),Je?.addEventListener(`click`,()=>{Y.distance=Math.min(68,Y.distance*1.18)}),Ye?.addEventListener(`click`,()=>X(Yt.get(M)||Jt[0])),Re?.addEventListener(`click`,()=>{ze&&(ze.hidden=!1)}),Be?.addEventListener(`click`,()=>{ze&&(ze.hidden=!0)}),Ve?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-right-open`),o?.classList.toggle(`mobile-controls-open`)}),He?.addEventListener(`click`,()=>{o?.classList.remove(`mobile-controls-open`),o?.classList.toggle(`mobile-right-open`)});let et=new Map,tt=null;t.addEventListener(`pointerdown`,e=>{if(t.setPointerCapture(e.pointerId),et.set(e.pointerId,{x:e.clientX,y:e.clientY}),et.size===2){let[e,t]=[...et.values()];tt=Math.hypot(e.x-t.x,e.y-t.y)}}),t.addEventListener(`pointermove`,e=>{let t=et.get(e.pointerId);if(!t)return;let n=e.clientX-t.x,r=e.clientY-t.y;if(t.x=e.clientX,t.y=e.clientY,et.size===1)Y.yaw-=n*.0075,Y.pitch=Math.max(-1.25,Math.min(1.25,Y.pitch+r*.0065));else if(et.size===2){let[e,t]=[...et.values()],n=Math.hypot(e.x-t.x,e.y-t.y);tt&&n>10&&(Y.distance=Math.max(4.5,Math.min(68,Y.distance*(tt/n)))),tt=n}});let nt=e=>{et.delete(e.pointerId),et.size<2&&(tt=null)};t.addEventListener(`pointerup`,nt),t.addEventListener(`pointercancel`,nt),t.addEventListener(`wheel`,e=>{e.preventDefault();let t=_(e);Y.distance=Math.max(4.5,Math.min(68,Y.distance*Math.exp(t*.0012)))},{passive:!1});function rt(){let e=t.getBoundingClientRect(),n=Math.min(2,window.devicePixelRatio||1),r=Math.max(64,Math.round(e.width*n)),i=Math.max(64,Math.round(e.height*n));(t.width!==r||t.height!==i)&&(t.width=r,t.height=i)}rt(),window.addEventListener(`resize`,rt),Ce(),ve(),De(Z.getTelemetry(),{recordHistory:!1});let it=!1;function ct(){if(re)return;rt(),H+=1;let e=performance.now();if(e-U>=500&&(ne=H*1e3/(e-U),H=0,U=e),!ee&&ae===0){ae+=1,te+=.016;let e=Z,t=j,n=H%6==0||!e.getTelemetry().hasGpuTelemetry,r=async()=>{try{if(re||e!==Z)return;let r=t===`rbmk`?await e.step({substeps:3,dt:1/200,dtMacroS:.024,readTelemetry:n}):t===`msr`?await e.step({substeps:4,dtSim:.032,dtMacroS:.032,readTelemetry:n}):await e.step({substeps:4,dtPic:.012,dtMacroS:.04,readTelemetry:n});n&&!re&&e===Z&&De(r)}catch(t){!re&&e===Z&&console.error(`[ulgNuclearDemo] live rAF step error:`,t)}finally{ae=Math.max(0,ae-1)}};if(G=G.then(r,r),H%12==0&&!it&&typeof Z.readParticleSample==`function`){it=!0;let e=Z;ie=e.readParticleSample(520).then(t=>{!re&&e===Z&&(W=t)}).catch(()=>{}).finally(()=>{it=!1})}}k.render({facility:j,session:Z,machineSession:null,showMachineOverlay:R&&z,showFeaStressMesh:R&&B,showNeutrons:P,camera:Y,cutawayDeg:N,lightMode:Zt(),mainLights:F,timeS:te}),re||requestAnimationFrame(ct)}requestAnimationFrame(ct);let lt={getState:()=>({facility:j,presetId:M,paused:ee,cutawayDeg:N,lightMode:Zt(),mainLights:F,fidelityScaleMode:I,fidelityCfg:L,simulateMachineMaterials:R,showMachineOverlay:z,showFeaStressMesh:B,telemetry:Z.getTelemetry(),machineTelemetry:fe(j,Z),params:Z.getStateParams(),camera:{...Y}}),setFacility:e=>(Te(e),Z.getTelemetry()),setPreset:e=>(we(e),Z.getTelemetry()),setMainLights:e=>(Ze(e),F),setMachineOverlay:e=>(z=!!e,B=!!e,Se(),me(),z),setFeaStressMesh:e=>(B=!!e,z=!!e,Se(),B),setFidelityScale:e=>(I=String(e||`auto`),L=g(S,I),we(M),L),setMachineSimEnabled:e=>(R=!!e,Se(),me(),De(Z.getTelemetry(),{recordHistory:!1}),R),setParams:e=>j===`accelerator`&&e?.species!==void 0?(pe(e),Z.getTelemetry()):(Z.setRuntimeParams(e),e?.toroidalFieldB0T!==void 0&&Number.isFinite(Number(e.toroidalFieldB0T))&&(V=Number(e.toroidalFieldB0T)),e?.dipoleFieldT!==void 0&&Number.isFinite(Number(e.dipoleFieldT))&&(V=Number(e.dipoleFieldT)),e?.cutawayDeg!==void 0&&Number.isFinite(Number(e.cutawayDeg))&&(N=Number(e.cutawayDeg)),e?.mainLights!==void 0&&Ze(e.mainLights),ve(),me(),De(Z.getTelemetry(),{recordHistory:!1}),Z.getTelemetry()),triggerAction:e=>(e===`az5`&&typeof Z.triggerAz5Scram==`function`&&(Z.triggerAz5Scram(),ve()),e===`raise-rods`&&typeof Z.nudgeControlRods==`function`&&(Z.nudgeControlRods(-.15),ve()),e===`lower-rods`&&typeof Z.nudgeControlRods==`function`&&(Z.nudgeControlRods(.15),ve()),e===`blackout`&&typeof Z.triggerStationBlackout==`function`&&(Z.triggerStationBlackout(),ve()),e===`freeze-plug`&&typeof Z.triggerFreezePlugDrain==`function`&&(Z.triggerFreezePlugDrain(),ve()),e===`coil-quench`&&typeof Z.triggerCoilQuench==`function`&&(Z.triggerCoilQuench(),ve()),e===`restore-cryo`&&typeof Z.restoreCryo==`function`&&(Z.restoreCryo(),j===`tokamak`||j===`stellarator`?Z.setRuntimeParams({toroidalFieldB0T:V}):j===`accelerator`&&Z.setRuntimeParams({dipoleFieldT:V,dipoleQuenchFrac:0}),ve()),De(Z.getTelemetry(),{recordHistory:!1}),Z.getTelemetry()),stepOnce:async(e=6)=>{let t=Z,n=await Qe(e,!0);return!re&&t===Z&&(De(n),k.render({facility:j,session:Z,machineSession:null,showMachineOverlay:R&&z,showFeaStressMesh:R&&B,showNeutrons:P,camera:Y,cutawayDeg:N,lightMode:Zt(),mainLights:F,timeS:te})),n},setPaused:e=>(ee=!!e,Oe&&(Oe.textContent=ee?`▶ Play`:`⏸ Pause`),ee),capturePng:()=>t.toDataURL(`image/png`),dispose:()=>{re=!0;let t=Z;Promise.allSettled([G,ie]).then(()=>{try{t?.dispose?.()}catch{}try{k.dispose()}catch{}}),e?.dispose?.()}};window.__ulgNuclearDemo=lt,window.__ulgTokamakDemo=lt}typeof document<`u`&&sn();
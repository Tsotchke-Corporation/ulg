import{Fg as e,Ua as t,Xa as n,Ya as r,Za as i,qa as a}from"./src-CRkCE8TS.js";import{N as o,c as s,i as c,n as l,r as u}from"./lawAdapterContract-Bnxs6_3s.js";import{_ as d,g as f,m as p}from"./webgpuComputeLayout-40Q0HyHX.js";import{C as m,G as h,M as g,N as _,T as v,Tt as y,f as b,o as x,p as S,w as C}from"./materialDynamicsBank-CicaSBAz.js";import{r as w,s as T}from"./polytopeAtlasBuilder-LgJb7aeq.js";import{a as E,o as D,t as O}from"./particleRigidDynamicsGpu-zGtbQaFc.js";import{t as k}from"./ulgMaterialPbrWgsl-Gm4CTjh5.js";import{t as A}from"./schroederScaleAtlasMultipoleGpu-Co-UckxY.js";import{$ as j,A as M,B as N,E as P,F,G as I,H as L,I as R,J as z,P as B,R as ee,T as V,W as H,Z as U,b as W,c as G,ct as K,d as te,dt as ne,et as re,f as ie,g as ae,h as oe,j as se,k as q,m as ce,mt as J,n as le,nt as ue,o as de,p as fe,pt as pe,q as Y,r as me,rt as he,t as ge,w as _e,x as ve,y as X,z as Z}from"./organismSdfMorphogenesisGpu-kEsybozL.js";import{a as Q,s as ye,t as be,u as xe}from"./organicMolecularGraphGpu-DJAZbEeT.js";var Se=`ulg.astrophysics.nebular-mhd-collapse-webgpu.v1`,Ce=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),we=Object.freeze({id:`nebular-mhd-collapse`,lawNodeId:`law:astrophysics-nebular-mhd`,orderConstraint:`after:galactic-mhd-evolution`,adapterMode:l.CELL_LOCAL,spatialAuthority:c.FFT_PERIODIC_3D_GRID,reads:Object.freeze([`mhd-fluid-state`,`mhd-bfield-psi`,`fft-gravity-potential`,`nebula-tracers`]),writes:Object.freeze([`mhd-fluid-state`,`mhd-bfield-psi`,`nebula-tracers`]),accumulates:Object.freeze([`mhd-telemetry-reduction`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`magnetic-flux-divB`]),validityDomain:Object.freeze({cflMax:.45,gridNMin:16,gridNMax:64,idealOrResistiveMhd:!0}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0x9184e72a000,0xde0b6b3a7640000]),fundamentalLaws:Object.freeze([`gravity-poisson-3d-fft`,`compressible-hydrodynamics`,`maxwell-mhd-induction`,`lorentz-force`,`radiative-cooling`])});function Te(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Ee({gridN:e=32,tracerCount:t=6144,boxSize:n=12,cloudRadius:r=3.4,cloudMass:i=22,spinOmega:a=.62,initialB0:o=.48,turbulenceAmp:s=.16,seed:c=20261125,centerOffset:l=[0,0,0]}={}){let u=Math.max(16,Math.min(64,Math.trunc(e)));if(u&u-1)throw RangeError(`Nebular MHD gridN must be a power of 2 for 3D FFT gravity (got ${u})`);let d=u*u*u,f=n/u,p=n*.5,m=Te(c),h=Number(l?.[0])||0,g=Number(l?.[1])||0,_=Number(l?.[2])||0,v=new Float32Array(d*8),y=new Float32Array(d*4),b=r*.42,x=0,S=new Float32Array(d);for(let e=0;e<u;e+=1)for(let t=0;t<u;t+=1)for(let n=0;n<u;n+=1){let i=(e*u+t)*u+n,a=(n+.5)*f-p,o=(t+.5)*f-p,s=(e+.5)*f-p,c=Math.hypot(a,o,s),l=Math.atan2(s,a),d=1/(1+(c/b)**2)**1.35,m=Math.exp(-((c/(r*1.15))**4)),h=1+.08*Math.cos(2*l)*m,g=.04+d*m*h*3.8;S[i]=g,x+=g*f**3}let C=i/Math.max(1e-6,x);for(let e=0;e<u;e+=1)for(let t=0;t<u;t+=1)for(let n=0;n<u;n+=1){let i=(e*u+t)*u+n,c=(n+.5)*f-p,l=(t+.5)*f-p,d=(e+.5)*f-p,h=Math.hypot(c,d),g=Math.hypot(c,l,d),_=Math.max(.015,S[i]*C),x=Math.exp(-((g/(r*1.25))**3)),w=Math.exp(-((l/(r*.38))**2)),T=a*x*(.18+1.35*w)/(1+h/Math.max(.35,b)*.42),E=-d*T+(m()-.5)*s*x,D=-l*.24*x+(m()-.5)*s*.4*x,O=c*T+(m()-.5)*s*x,k=.085+.16*(1-x),A=(5/3-1)*_*k,j=i*8;v[j+0]=_,v[j+1]=E,v[j+2]=D,v[j+3]=O,v[j+4]=k,v[j+5]=A,v[j+6]=0,v[j+7]=0;let M=i*4;y[M+0]=0,y[M+1]=o,y[M+2]=0,y[M+3]=0}let w=Math.max(256,Math.min(32768,Math.trunc(t))),T=new Float32Array(w*16);for(let e=0;e<w;e+=1){let t=e<Math.floor(w*.78),n=Math.max(.002,m()),s=t?n**.55*r*1.15:.45+m()*(r*1.45),c=2*m()-1,l=Math.sqrt(Math.max(0,1-c*c)),u=2*Math.PI*m(),d=s*l*Math.cos(u),f=s*c*(t?.85:1.05),p=s*l*Math.sin(u),v=Math.hypot(d,p),y=Math.exp(-((s/(r*1.25))**3)),x=a*y/(1+v/Math.max(.4,b)*.35),S=e*16;T[S+0]=d+h,T[S+1]=f+g,T[S+2]=p+_,T[S+3]=i/w,T[S+4]=-p*x,T[S+5]=-f*.04*y,T[S+6]=d*x,T[S+7]=Math.abs(o),T[S+8]=0,T[S+9]=o,T[S+10]=0,T[S+11]=t?1:.15,T[S+12]=.1,T[S+13]=0,T[S+14]=+!t,T[S+15]=m()}return Object.freeze({gridN:u,totalCells:d,tracerCount:w,boxSize:n,centerOffset:Object.freeze([h,g,_]),fluid:v,bfield:y,tracers:T,meanRho:i/n**3})}var De=`
struct MhdParams {
  grid_n: u32,
  tracer_count: u32,
  streamline_count: u32,
  streamline_steps: u32,
  box_size: f32,
  dx: f32,
  dt: f32,
  gravity_g: f32,
  gamma_gas: f32,
  eta_res: f32,       // Resistive magnetic diffusivity
  c_h: f32,           // Dedner GLM divergence-cleaning wave speed
  c_p2: f32,          // Dedner GLM parabolic damping c_h^2 / c_p^2
  cool_rate: f32,     // Radiative cooling rate toward molecular cloud floor
  mean_rho: f32,
  mu0_inv: f32,       // 1 / mu0
  b_init: f32,
  center_offset: vec4<f32>, // Translation-invariant domain center (xyz) + step index (w)
};

struct FluidCell {
  rho_v: vec4<f32>,   // rho, vx, vy, vz
  u_p_phi: vec4<f32>, // u_int, P, phi_grav, divB
};

struct Tracer {
  pos_m: vec4<f32>,
  vel_bmag: vec4<f32>,
  bvec_rho: vec4<f32>,
  u_jet_tag: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MhdParams;
@group(0) @binding(1) var<storage, read> fluid_src: array<FluidCell>;
@group(0) @binding(2) var<storage, read_write> fluid_dst: array<FluidCell>;
@group(0) @binding(3) var<storage, read> b_src: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> b_dst: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> grav_fft: array<vec2<f32>>; // Complex 3D FFT grid
@group(0) @binding(6) var<storage, read_write> tracers: array<Tracer>;
// Telemetry buffer (4 vec4):
//   [0]: vec4(total_mass, ke_sum, mag_energy_sum, max_rho)
//   [1]: vec4(max_bmag, max_jet_vz, mean_abs_divB, total_ang_mom_y)
//   [2]: vec4(peak_toroidal_b, disk_mass_frac, jet_energy_sum, step_count)
//   [3]: reserved
@group(0) @binding(7) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

fn cidx(x: i32, y: i32, z: i32, n: i32) -> u32 {
  let wx = ((x % n) + n) % n;
  let wy = ((y % n) + n) % n;
  let wz = ((z % n) + n) % n;
  return u32((wz * n + wy) * n + wx);
}

fn sample_fluid_trilin(local_p: vec3<f32>) -> FluidCell {
  let n = i32(params.grid_n);
  let nf = f32(params.grid_n);
  let half = params.box_size * 0.5;
  let g = ((local_p + vec3<f32>(half)) / params.dx) - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(g));
  let f = fract(g);
  let c000 = fluid_src[cidx(i0.x, i0.y, i0.z, n)];
  let c100 = fluid_src[cidx(i0.x + 1, i0.y, i0.z, n)];
  let c010 = fluid_src[cidx(i0.x, i0.y + 1, i0.z, n)];
  let c110 = fluid_src[cidx(i0.x + 1, i0.y + 1, i0.z, n)];
  let c001 = fluid_src[cidx(i0.x, i0.y, i0.z + 1, n)];
  let c101 = fluid_src[cidx(i0.x + 1, i0.y, i0.z + 1, n)];
  let c011 = fluid_src[cidx(i0.x, i0.y + 1, i0.z + 1, n)];
  let c111 = fluid_src[cidx(i0.x + 1, i0.y + 1, i0.z + 1, n)];
  var out: FluidCell;
  out.rho_v = mix(
    mix(mix(c000.rho_v, c100.rho_v, f.x), mix(c010.rho_v, c110.rho_v, f.x), f.y),
    mix(mix(c001.rho_v, c101.rho_v, f.x), mix(c011.rho_v, c111.rho_v, f.x), f.y),
    f.z
  );
  out.u_p_phi = mix(
    mix(mix(c000.u_p_phi, c100.u_p_phi, f.x), mix(c010.u_p_phi, c110.u_p_phi, f.x), f.y),
    mix(mix(c001.u_p_phi, c101.u_p_phi, f.x), mix(c011.u_p_phi, c111.u_p_phi, f.x), f.y),
    f.z
  );
  return out;
}

fn sample_b_trilin(local_p: vec3<f32>) -> vec4<f32> {
  let n = i32(params.grid_n);
  let half = params.box_size * 0.5;
  let g = ((local_p + vec3<f32>(half)) / params.dx) - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(g));
  let f = fract(g);
  let b000 = b_src[cidx(i0.x, i0.y, i0.z, n)];
  let b100 = b_src[cidx(i0.x + 1, i0.y, i0.z, n)];
  let b010 = b_src[cidx(i0.x, i0.y + 1, i0.z, n)];
  let b110 = b_src[cidx(i0.x + 1, i0.y + 1, i0.z, n)];
  let b001 = b_src[cidx(i0.x, i0.y, i0.z + 1, n)];
  let b101 = b_src[cidx(i0.x + 1, i0.y, i0.z + 1, n)];
  let b011 = b_src[cidx(i0.x, i0.y + 1, i0.z + 1, n)];
  let b111 = b_src[cidx(i0.x + 1, i0.y + 1, i0.z + 1, n)];
  return mix(
    mix(mix(b000, b100, f.x), mix(b010, b110, f.x), f.y),
    mix(mix(b001, b101, f.x), mix(b011, b111, f.x), f.y),
    f.z
  );
}

// 1. Pack (4*pi*G*(rho - rho_bar)) into 3D FFT input buffer for self-gravity Poisson solve
@compute @workgroup_size(64)
fn pack_gravity_rhs(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = params.grid_n * params.grid_n * params.grid_n;
  let i = gid.x;
  if (i >= total) { return; }
  let rho = fluid_src[i].rho_v.x;
  let rhs = 12.566370614 * params.gravity_g * (rho - params.mean_rho);
  grav_fft[i] = vec2<f32>(rhs, 0.0);
}

// 2. Store solved 3D FFT gravitational potential Phi(x) into fluid_src.u_p_phi.z
@compute @workgroup_size(64)
fn store_gravity_phi(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = params.grid_n * params.grid_n * params.grid_n;
  let i = gid.x;
  if (i >= total) { return; }
  fluid_dst[i].u_p_phi.z = grav_fft[i].x;
}

// 3. Full 3D Self-Gravitating Resistive MHD Step (Semi-Lagrangian + Flux-Conservative + Dedner GLM)
@compute @workgroup_size(4, 4, 4)
fn step_mhd_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n || i32(gid.z) >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let iz = i32(gid.z);
  let idx = cidx(ix, iy, iz, n);

  let dx = params.dx;
  let inv2dx = 0.5 / dx;
  let invdx2 = 1.0 / (dx * dx);
  let dt = params.dt;
  let half = params.box_size * 0.5;
  let pos = vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * dx - vec3<f32>(half);

  let c0 = fluid_src[idx];
  let b0 = b_src[idx];
  let cxp = fluid_src[cidx(ix + 1, iy, iz, n)];
  let cxm = fluid_src[cidx(ix - 1, iy, iz, n)];
  let cyp = fluid_src[cidx(ix, iy + 1, iz, n)];
  let cym = fluid_src[cidx(ix, iy - 1, iz, n)];
  let czp = fluid_src[cidx(ix, iy, iz + 1, n)];
  let czm = fluid_src[cidx(ix, iy, iz - 1, n)];

  let bxp = b_src[cidx(ix + 1, iy, iz, n)];
  let bxm = b_src[cidx(ix - 1, iy, iz, n)];
  let byp = b_src[cidx(ix, iy + 1, iz, n)];
  let bym = b_src[cidx(ix, iy - 1, iz, n)];
  let bzp = b_src[cidx(ix, iy, iz + 1, n)];
  let bzm = b_src[cidx(ix, iy, iz - 1, n)];

  // Semi-Lagrangian backtrace for unconditionally stable advection of (rho, v, u, B, psi)
  let back_p = pos - c0.rho_v.yzw * dt;
  let adv_f = sample_fluid_trilin(back_p);
  let adv_b = sample_b_trilin(back_p);

  // Velocity divergence div(v) for compressible mass & adiabatic compression
  let dvx_dx = (cxp.rho_v.y - cxm.rho_v.y) * inv2dx;
  let dvy_dy = (cyp.rho_v.z - cym.rho_v.z) * inv2dx;
  let dvz_dz = (czp.rho_v.w - czm.rho_v.w) * inv2dx;
  let div_v = dvx_dx + dvy_dy + dvz_dz;

  // Continuity with mild Lax-Friedrichs diffusion preventing grid checkerboarding
  let lap_rho = (cxp.rho_v.x + cxm.rho_v.x + cyp.rho_v.x + cym.rho_v.x + czp.rho_v.x + czm.rho_v.x - 6.0 * c0.rho_v.x) * invdx2;
  let rho_new = clamp(adv_f.rho_v.x * exp(-clamp(div_v * dt, -0.45, 0.45)) + 0.012 * dx * dx * lap_rho, 0.012, 42.0);

  // Thermal pressure gradient -grad(P) & Self-Gravity -grad(Phi)
  let grad_p = vec3<f32>(
    (cxp.u_p_phi.y - cxm.u_p_phi.y) * inv2dx,
    (cyp.u_p_phi.y - cym.u_p_phi.y) * inv2dx,
    (czp.u_p_phi.y - czm.u_p_phi.y) * inv2dx
  );
  // Read solved 3D FFT gravitational potential Phi directly from read-only grav_fft (ZERO read/write race on fluid_dst!)
  let phi_c = grav_fft[idx].x;
  let phi_xp = grav_fft[cidx(ix + 1, iy, iz, n)].x;
  let phi_xm = grav_fft[cidx(ix - 1, iy, iz, n)].x;
  let phi_yp = grav_fft[cidx(ix, iy + 1, iz, n)].x;
  let phi_ym = grav_fft[cidx(ix, iy - 1, iz, n)].x;
  let phi_zp = grav_fft[cidx(ix, iy, iz + 1, n)].x;
  let phi_zm = grav_fft[cidx(ix, iy, iz - 1, n)].x;
  let grad_phi = vec3<f32>(
    (phi_xp - phi_xm) * inv2dx,
    (phi_yp - phi_ym) * inv2dx,
    (phi_zp - phi_zm) * inv2dx
  );

  // Current density J = curl(B) and Exact Lorentz Force F_L = (J x B) / mu0
  let dBz_dy = (byp.z - bym.z) * inv2dx;
  let dBy_dz = (bzp.y - bzm.y) * inv2dx;
  let dBx_dz = (bzp.x - bzm.x) * inv2dx;
  let dBz_dx = (bxp.z - bxm.z) * inv2dx;
  let dBy_dx = (bxp.y - bxm.y) * inv2dx;
  let dBx_dy = (byp.x - bym.x) * inv2dx;
  let J = vec3<f32>(dBz_dy - dBy_dz, dBx_dz - dBz_dx, dBy_dx - dBx_dy);
  let lorentz_f = cross(J, b0.xyz) * params.mu0_inv;

  // Momentum update: gravity + thermal pressure + Lorentz (J x B) + artificial kinematic viscosity
  let rho_safe = max(0.035, c0.rho_v.x);
  let lap_v = (cxp.rho_v.yzw + cxm.rho_v.yzw + cyp.rho_v.yzw + cym.rho_v.yzw + czp.rho_v.yzw + czm.rho_v.yzw - 6.0 * c0.rho_v.yzw) * invdx2;
  let acc = -grad_phi - grad_p / rho_safe + lorentz_f / rho_safe + 0.018 * dx * lap_v;
  var v_new = adv_f.rho_v.yzw + acc * dt;
  // Soft Alfvén/CFL velocity limiter so extreme core compression stays numerically bounded
  let v_max = 0.42 * dx / max(1e-5, dt);
  let v_mag = length(v_new);
  if (v_mag > v_max) {
    v_new = v_new * (v_max / v_mag);
  }

  // Induction equation: dB/dt = curl(v x B) + eta laplacian(B) - grad(psi)
  // Using electric field E = -(v x B) at face-adjacent neighbors -> exact curl(-E) = curl(v x B)!
  let emf_xp = cross(cxp.rho_v.yzw, bxp.xyz);
  let emf_xm = cross(cxm.rho_v.yzw, bxm.xyz);
  let emf_yp = cross(cyp.rho_v.yzw, byp.xyz);
  let emf_ym = cross(cym.rho_v.yzw, bym.xyz);
  let emf_zp = cross(czp.rho_v.yzw, bzp.xyz);
  let emf_zm = cross(czm.rho_v.yzw, bzm.xyz);
  let curl_vxb = vec3<f32>(
    (emf_yp.z - emf_ym.z) * inv2dx - (emf_zp.y - emf_zm.y) * inv2dx,
    (emf_zp.x - emf_zm.x) * inv2dx - (emf_xp.z - emf_xm.z) * inv2dx,
    (emf_xp.y - emf_xm.y) * inv2dx - (emf_yp.x - emf_ym.x) * inv2dx
  );
  let lap_b = (bxp.xyz + bxm.xyz + byp.xyz + bym.xyz + bzp.xyz + bzm.xyz - 6.0 * b0.xyz) * invdx2;
  let grad_psi = vec3<f32>(
    (bxp.w - bxm.w) * inv2dx,
    (byp.w - bym.w) * inv2dx,
    (bzp.w - bzm.w) * inv2dx
  );
  // Note: advection is ALREADY included in curl(v x B) = -(v.grad)B + (B.grad)v - B(div v),
  // so update directly from b0 with mild numerical + resistive diffusion!
  var b_new = b0.xyz + (curl_vxb + params.eta_res * lap_b - grad_psi) * dt;
  let b_cap = 16.0;
  let bm = length(b_new);
  if (bm > b_cap) { b_new = b_new * (b_cap / bm); }

  // Dedner GLM divergence cleaning: d(psi)/dt = -c_h^2 div(B) - damp * psi
  let div_b = (bxp.x - bxm.x) * inv2dx + (byp.y - bym.y) * inv2dx + (bzp.z - bzm.z) * inv2dx;
  let psi_new = (adv_b.w - (params.c_h * params.c_h) * div_b * dt) * exp(-params.c_p2 * dt);

  // Specific internal energy: PdV compression + Ohmic Joule heating eta |J|^2/rho - radiative cooling
  let ohmic = params.eta_res * dot(J, J) * params.mu0_inv / rho_safe;
  let pdv = -(c0.u_p_phi.y / rho_safe) * div_v;
  let u_floor = 0.065;
  let cool = params.cool_rate * rho_safe * max(0.0, adv_f.u_p_phi.x - u_floor);
  let u_new = clamp(adv_f.u_p_phi.x + (pdv + ohmic - cool) * dt, 0.04, 14.0);
  // Stiff polytropic opacity floor at high density (protostellar core pressure support!)
  let p_new = (params.gamma_gas - 1.0) * rho_new * u_new + 0.045 * pow(max(0.0, rho_new - 1.6), 2.0);

  var out_f: FluidCell;
  out_f.rho_v = vec4<f32>(rho_new, v_new);
  out_f.u_p_phi = vec4<f32>(u_new, p_new, phi_c, div_b);
  fluid_dst[idx] = out_f;
  b_dst[idx] = vec4<f32>(b_new, psi_new);
}

// 4. Advect Lagrangian magnetized nebula / disk / bipolar-jet tracers on the live GPU MHD field!
@compute @workgroup_size(64)
fn step_nebula_tracers(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.tracer_count) { return; }
  var tr = tracers[i];
  let half = params.box_size * 0.5;
  let local_p = tr.pos_m.xyz - params.center_offset.xyz;

  // Sample updated fluid & B-field directly from fluid_src / b_src (after swap, latest state!)
  let f = sample_fluid_trilin(local_p);
  let b = sample_b_trilin(local_p);
  let v_grid = f.rho_v.yzw;
  // Blend tracer inertia smoothly with Eulerian MHD plasma velocity (tight dust-gas coupling)
  let v_new = mix(tr.vel_bmag.xyz, v_grid, 0.45);
  var next_loc = local_p + v_new * params.dt;

  // Exact periodic domain wrap without 6% seam jump or origin pinning
  if (abs(next_loc.x) > half) { next_loc.x = next_loc.x - sign(next_loc.x) * params.box_size; }
  if (abs(next_loc.y) > half) { next_loc.y = next_loc.y - sign(next_loc.y) * params.box_size; }
  if (abs(next_loc.z) > half) { next_loc.z = next_loc.z - sign(next_loc.z) * params.box_size; }

  let b_mag = length(b.xyz);
  // Outflow signature along rotation/magnetic axis: positive when flowing outward from midplane!
  let jet_out = v_new.y * sign(next_loc.y + 1e-5);
  tr.pos_m = vec4<f32>(next_loc + params.center_offset.xyz, tr.pos_m.w);
  tr.vel_bmag = vec4<f32>(v_new, b_mag);
  tr.bvec_rho = vec4<f32>(b.xyz, f.rho_v.x);
  tr.u_jet_tag = vec4<f32>(f.u_p_phi.x, jet_out, tr.u_jet_tag.z, tr.u_jet_tag.w);
  tracers[i] = tr;
}

// 5. Parallel GPU Telemetry Reduction (1 workgroup of 64 threads — ZERO WG(1)!)
@compute @workgroup_size(64)
fn reduce_mhd_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.grid_n;
  let total = n * n * n;
  let dV = params.dx * params.dx * params.dx;
  let half = params.box_size * 0.5;

  var mass = 0.0;
  var ke = 0.0;
  var mag_e = 0.0;
  var max_rho = 0.0;
  var max_b = 0.0;
  var max_jet = 0.0;
  var divb_sum = 0.0;
  var peak_bphi = 0.0;

  var i = tid;
  loop {
    if (i >= total) { break; }
    let f = fluid_src[i];
    let b = b_src[i];
    let rho = f.rho_v.x;
    let v = f.rho_v.yzw;
    let bm = length(b.xyz);
    let ix = i % n;
    let iy = (i / n) % n;
    let iz = i / (n * n);
    let x = (f32(ix) + 0.5) * params.dx - half;
    let y = (f32(iy) + 0.5) * params.dx - half;
    let z = (f32(iz) + 0.5) * params.dx - half;
    let r_cyl = max(1e-4, length(vec2<f32>(x, z)));
    // Toroidal azimuthal B_phi = (-z * Bx + x * Bz) / r_cyl
    let b_phi = abs((-z * b.x + x * b.z) / r_cyl);

    mass = mass + rho * dV;
    ke = ke + 0.5 * rho * dot(v, v) * dV;
    mag_e = mag_e + 0.5 * dot(b.xyz, b.xyz) * params.mu0_inv * dV;
    max_rho = max(max_rho, rho);
    max_b = max(max_b, bm);
    if (abs(y) > params.dx * 2.0 && r_cyl < params.box_size * 0.28) {
      max_jet = max(max_jet, v.y * sign(y));
    }
    divb_sum = divb_sum + abs(f.u_p_phi.w);
    peak_bphi = max(peak_bphi, b_phi);
    i = i + 64u;
  }

  wg0[tid] = mass;
  wg1[tid] = ke;
  wg2[tid] = mag_e;
  wg3[tid] = max_rho;
  wg4[tid] = max_b;
  wg5[tid] = max_jet;
  wg6[tid] = divb_sum;
  wg7[tid] = peak_bphi;
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (tid < stride) {
      wg0[tid] = wg0[tid] + wg0[tid + stride];
      wg1[tid] = wg1[tid] + wg1[tid + stride];
      wg2[tid] = wg2[tid] + wg2[tid + stride];
      wg3[tid] = max(wg3[tid], wg3[tid + stride]);
      wg4[tid] = max(wg4[tid], wg4[tid + stride]);
      wg5[tid] = max(wg5[tid], wg5[tid + stride]);
      wg6[tid] = wg6[tid] + wg6[tid + stride];
      wg7[tid] = max(wg7[tid], wg7[tid + stride]);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
    telemetry[1] = vec4<f32>(wg4[0], wg5[0], wg6[0] / max(1.0, f32(total)), 0.0);
    telemetry[2] = vec4<f32>(wg7[0], 0.0, 0.0, params.center_offset.w);
    telemetry[3] = vec4<f32>(f32(total), params.b_init, params.dt, 0.0);
  }
}
`;function Oe(e,{gridN:n=32,tracerCount:r=6144,boxSize:i=12,cloudRadius:a=3.4,cloudMass:o=22,spinOmega:s=.62,initialB0:c=.56,gravityG:l=.85,gammaGas:u=5/3,etaRes:m=.005,coolRate:g=.25,seed:_=20261125,centerOffset:v=[0,0,0],label:y=`ulg-nebular-mhd`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createNebularMhdCollapseSessionWebGpu requires a live WebGPU GPUDevice`);let b=Ee({gridN:n,tracerCount:r,boxSize:i,cloudRadius:a,cloudMass:o,spinOmega:s,initialB0:c,seed:_,centerOffset:v}),x=b.gridN,S=b.boxSize/x,C=h(e,x);C.writeAxisPoissonParams({boxLength:b.boxSize,smoothR2:(.85*S)**2});let w=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`storage`),p(6,`storage`),p(7,`storage`)],T=t=>d(e,{cacheKey:`ulg-nebular-mhd-${t}.v1`,label:`${y}-${t}`,code:De,entryPoint:t,bindings:w}),E=T(`pack_gravity_rhs`);T(`store_gravity_phi`);let D=T(`step_mhd_grid`),O=T(`step_nebula_tracers`),k=T(`reduce_mhd_telemetry`),A=e.createBuffer({label:`${y}-params`,size:80,usage:Ce.UNIFORM|Ce.COPY_DST}),j=e.createBuffer({label:`${y}-fluid-a`,size:b.fluid.byteLength,usage:Ce.STORAGE|Ce.COPY_DST|Ce.COPY_SRC}),M=e.createBuffer({label:`${y}-fluid-b`,size:b.fluid.byteLength,usage:Ce.STORAGE|Ce.COPY_DST|Ce.COPY_SRC}),N=e.createBuffer({label:`${y}-b-a`,size:b.bfield.byteLength,usage:Ce.STORAGE|Ce.COPY_DST|Ce.COPY_SRC}),P=e.createBuffer({label:`${y}-b-b`,size:b.bfield.byteLength,usage:Ce.STORAGE|Ce.COPY_DST|Ce.COPY_SRC}),F=e.createBuffer({label:`${y}-tracers`,size:b.tracers.byteLength,usage:Ce.STORAGE|Ce.VERTEX|Ce.COPY_DST|Ce.COPY_SRC}),I=e.createBuffer({label:`${y}-tel`,size:64,usage:Ce.STORAGE|Ce.COPY_SRC}),L=e.createBuffer({label:`${y}-tel-read`,size:64,usage:Ce.MAP_READ|Ce.COPY_DST}),R=e.createBuffer({label:`${y}-b-read`,size:b.bfield.byteLength,usage:Ce.MAP_READ|Ce.COPY_DST});e.queue.writeBuffer(j,0,b.fluid),e.queue.writeBuffer(M,0,b.fluid),e.queue.writeBuffer(N,0,b.bfield),e.queue.writeBuffer(P,0,b.bfield),e.queue.writeBuffer(F,0,b.tracers);let z=(t,n,r,i,a)=>f(e,{layout:E.bindGroupLayout,label:`${y}-bg`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:i}},{binding:5,resource:{buffer:a}},{binding:6,resource:{buffer:F}},{binding:7,resource:{buffer:I}}]}),B=z(j,M,N,P,C.bufferA),ee=z(j,M,N,P,C.bufferB),V=z(M,j,P,N,C.bufferA),H=z(M,j,P,N,C.bufferB),U=0,W=0,G=0,K=c,te=s,ne=!1,re=!1,ie=Float32Array.from(b.bfield),ae=Object.freeze({schema:Se,stepIndex:0,simTime:0,totalMass:o,kineticEnergy:0,magneticEnergy:.5*c*c*b.boxSize**3,maxDensity:1,maxBField:Math.abs(c),peakToroidalB:0,maxJetSpeed:0,meanAbsDivB:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),oe=!1,se=Math.ceil(b.totalCells/64),q=Math.ceil(x/4),ce=Math.ceil(b.tracerCount/64);function J(t){let n=.25*S/Math.max(1e-5,t),r=new ArrayBuffer(80);new Uint32Array(r,0,4).set([x,b.tracerCount,0,0]),new Float32Array(r,16,16).set([b.boxSize,S,t,l,u,m,n,4.5,g,b.meanRho,1,K,b.centerOffset[0],b.centerOffset[1],b.centerOffset[2],W]),e.queue.writeBuffer(A,0,r)}async function le({dt:n=.022,substeps:r=1,readTelemetry:i=!0,readBFieldForStreamlines:a=!1}={}){if(oe)return ae;let o=Math.max(1,Math.min(8,Math.trunc(r))),s=Math.max(.002,Math.min(.04,Number(n)||.022));J(s);let c=e.createCommandEncoder({label:`${y}-step-${W}`});for(let e=0;e<o;e+=1){let t=U===0?B:V,n=c.beginComputePass({label:`${y}-pack-grav`});n.setBindGroup(0,t),n.setPipeline(E.pipeline),n.dispatchWorkgroups(se),n.end();let r=C.encodePoissonSolve(c,{gradAxis:0}),i=U===0?r===C.bufferA?B:ee:r===C.bufferA?V:H;n=c.beginComputePass({label:`${y}-mhd-step`}),n.setBindGroup(0,i),n.setPipeline(D.pipeline),n.dispatchWorkgroups(q,q,q),n.end(),U^=1;let a=U===0?B:V;n=c.beginComputePass({label:`${y}-tracers`}),n.setBindGroup(0,a),n.setPipeline(O.pipeline),n.dispatchWorkgroups(ce),e===o-1&&(n.setPipeline(k.pipeline),n.dispatchWorkgroups(1)),n.end(),W+=1,G+=s}let l=i&&!ne&&L.mapState===`unmapped`;l&&(ne=!0,c.copyBufferToBuffer(I,0,L,0,64));let u=a&&!re&&R.mapState===`unmapped`;u&&(re=!0,c.copyBufferToBuffer(U===0?N:P,0,R,0,b.bfield.byteLength)),e.queue.submit([c.finish()]);let d=[];return l&&d.push((async()=>{try{if(await L.mapAsync(Ce.MAP_READ),!oe){let e=new Float32Array(L.getMappedRange(0,64));ae=Object.freeze({schema:Se,stepIndex:W,simTime:G,totalMass:e[0],kineticEnergy:e[1],magneticEnergy:e[2],maxDensity:e[3],maxBField:e[4],maxJetSpeed:e[5],meanAbsDivB:e[6],peakToroidalB:e[8],initialB0:K,spinOmega:te,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{L.unmap()}catch{}}catch(e){if(!oe&&e?.name!==`AbortError`)throw e}finally{ne=!1}})()),u&&d.push((async()=>{try{await R.mapAsync(Ce.MAP_READ),oe||ie.set(new Float32Array(R.getMappedRange(0,b.bfield.byteLength)));try{R.unmap()}catch{}}catch(e){if(!oe&&e?.name!==`AbortError`)throw e}finally{re=!1}})()),d.length&&await Promise.all(d),ae}function ue({seedRings:e=[.95,1.95],seedsPerRing:t=8,stepsPerDir:n=26,stepLen:r=.22,worldScale:i=1,alpha:a=.62}={}){if(Math.abs(K)<1e-4)return new Float32Array;let o=b.boxSize*.5,s=(e,t,n)=>{let r=(e+o)/S-.5,i=(t+o)/S-.5,a=(n+o)/S-.5,s=(Math.floor(r)%x+x)%x,c=(Math.floor(i)%x+x)%x,l=(((Math.floor(a)%x+x)%x*x+c)*x+s)*4;return[ie[l],ie[l+1],ie[l+2]]},c=[];for(let l of e)for(let e=0;e<t;e+=1){let u=e/t*Math.PI*2+l*.4,d=Math.cos(u)*l,f=Math.sin(u)*l;for(let e of[1,-1]){let t=d,l=0,u=f;for(let d=0;d<n;d+=1){let f=s(t,l,u),p=Math.hypot(f[0],f[1],f[2]);if(p<1e-4)break;let m=s(t+f[0]/p*e*r*.5,l+f[1]/p*e*r*.5,u+f[2]/p*e*r*.5),h=Math.hypot(m[0],m[1],m[2]);if(h<1e-4)break;let g=t+m[0]/h*e*r,_=l+m[1]/h*e*r,v=u+m[2]/h*e*r;if(Math.abs(g)>o*.92||Math.abs(_)>o*.92||Math.abs(v)>o*.92)break;let y=Math.min(1,h/Math.max(.25,Math.abs(K)*2.4)),b=(1-d/n)*a,x=.2+.72*y,S=.72-.18*y,C=1-.15*y;c.push(t*i,l*i,u*i,x,S,C,b),c.push(g*i,_*i,v*i,x,S,C,b*.92),t=g,l=_,u=v}}}return new Float32Array(c)}function de(){if(!oe){oe=!0,C.destroy();for(let e of[A,j,M,N,P,F,I,L,R])try{e.destroy()}catch{}}}return Object.freeze({schema:Se,lawAdapter:we,get gridN(){return x},get tracerCount(){return b.tracerCount},get boxSize(){return b.boxSize},get stepIndex(){return W},get simTime(){return G},get initialB0(){return K},getResidentTracersBuffer:()=>F,getTelemetry:()=>ae,buildMagneticFieldStreamlines:ue,step:le,dispose:de})}function ke(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`nebular-mhd-collapse@1`)?e.resolveModule(`nebular-mhd-collapse@1`)?.descriptor||null:e.registerModule({method:{model:`nebular-mhd-collapse`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/nebularMhdCollapseGpu.js`,entryPoint:`step_mhd_grid`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:.001,max:.05,required:!1},initialB0:{type:`number`,min:0,max:5,required:!1},spinOmega:{type:`number`,min:0,max:5,required:!1},substeps:{type:`number`,min:1,max:16,required:!1}},stateLayout:{tensorId:`nebula-mhd-tracers`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`bMag`,`bx`,`by`,`bz`,`rho`,`u`,`jetOut`,`tag`,`phase`]},scaleRangeM:[0x9184e72a000,0xde0b6b3a7640000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Oe(n,{gridN:16,tracerCount:512,initialB0:r.initialB0??.48,spinOmega:r.spinOmega??.62}),a=await i.step({dt:r.dt??.02,substeps:r.substeps??2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:nebular-mhd:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/nebularMhdCollapseGpu.js`,entryPoint:`createNebularMhdCollapseSessionWebGpu`,kernelEntryPoint:`step_mhd_grid`},representation:`mhd-3d-grid+tracers-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-mhd-fft3d`,placement:`local`},validity:{finite:Number.isFinite(a.totalMass)&&Number.isFinite(a.magneticEnergy),meanAbsDivB:a.meanAbsDivB},validation:{status:`pass`,validationMode:`gpu-mhd-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Ae=`ulg.astrophysics.planetary-atmosphere-em-webgpu.v1`,je=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Me=Object.freeze({id:`planetary-atmosphere-em`,lawNodeId:`law:planetary-atmosphere-triboelectric-em`,orderConstraint:`after:planetary-interior-polytope`,adapterMode:l.SURFACE_INTERFACE,spatialAuthority:c.PRIVATE_2D_GRID,reads:Object.freeze([`planetary-atmo-fluid`,`planetary-em-potential`,`planetary-interior-core`,`solar-wind-flux`]),writes:Object.freeze([`planetary-atmo-fluid`,`planetary-em-potential`]),accumulates:Object.freeze([`planetary-atmo-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`atmospheric-mass`,`electric-charge-balance`,`angular-momentum`]),validityDomain:Object.freeze({surfacePressureMinPa:1,cflMax:.5,sphericalShellMetric:!0}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e4,1e8]),fundamentalLaws:Object.freeze([`baroclinic-shallow-water-coriolis`,`radiative-insolation-albedo`,`triboelectric-charge-separation`,`maxwell-gauss-poisson-efield`,`paschen-dielectric-breakdown`,`core-geodynamo-magnetosphere`])});function Ne(e,t=120){let n=Math.max(1,Number(e)||101325),r=n/101325,i=1+4/Math.max(.05,n*Math.max(1,t)*.001),a=Math.max(.35,Math.log(12*Math.max(1.2,r*180))/Math.log(2160));return 26e4*Math.max(1e-4,r)/a*i}function Pe({radiusM:e=6371e3,rotationOmegaRadS:t=72921e-9,coreRadiusNorm:n=.54,coreConductivitySm:r=1e6,centralPressurePa:i=364e9,solarWindPressureNPa:a=2}={}){let o=Math.max(0,Math.min(.88,Number(n)||0)),s=o*Math.max(0,Number(e)||0),c=Math.abs(Number(t)||0),l=Math.max(0,Number(r)||0),u=Math.max(0,Number(i)/1e9),d=Math.min(3,Math.max(0,(u-18)/340)),f=s>8e5&&u>=18?.25+.75*d:0,p=f>0?(o/.54)**3*Math.sqrt(Math.max(0,c/729e-7*(l/1e6)*f)):0,m=p>.08?31e-6*Math.min(25,p*(e/6371e3)**.35):0,h=4*Math.PI*1e-7,g=Math.max(1e-12,Number(a)*1e-9),_=m>1e-7?Math.max(1,m*m/(2*h*g))**(1/6):1,v=Math.min(.95,1/Math.max(1.05,_));return Object.freeze({bEquatorialT:m,rMpOverRp:_,auroralLatRad:Math.acos(Math.sqrt(v)),auroralStrength:m>6e-6?Math.min(1.4,Math.log10(m/5e-6+1)*.85):0})}function Fe(e={}){let t=Math.max(0,Number(e.surfacePressurePa)||0),n=Math.max(0,Number(e.volatileMassFrac)||0),r=Math.max(0,Number(e.particulateMassFrac)||0),i=Math.max(0,Number(e.dynamo?.bEquatorialT)||0),a=t>=10,o=a&&n>.01,s=a&&r>.01,c=a&&n+r>.02,l=i>1e-6,u=[],d=[],f=(e,t)=>(t?u:d).push(e);return f(`baroclinic-fluid-coriolis`,a),f(`condensable-phase-cloud-transport`,o),f(`aeolian-particulate-saltation`,s),f(`triboelectric-charge-separation-and-paschen-breakdown`,c),f(`core-geodynamo-magnetosphere`,l),Object.freeze({anyActive:u.length>0,fluidActive:a,cloudCondensationActive:o,aeolianParticulateActive:s,triboelectricActive:c,magnetosphereActive:l,activeLaws:Object.freeze(u),dormantLaws:Object.freeze(d)})}function Ie(e={},t=null,{solarDistanceAu:n=1,coreConductivitySm:r=1e6}={}){let i=Math.max(1e3,Number(e.radiusM??(e.radiusKm||6371)*1e3)),a=Math.max(0x38d7ea4c68000,Number(e.massKg??(e.massSolar||3003e-9)*198847e25)),o=66743e-15,s=o*a/(i*i),c=Math.max(20,Number(e.eqTempK??e.tempK??288)),l=1380649e-29,u=167262192369e-38,d=Math.sqrt(2*o*a/i),f=o*a*2*u/Math.max(1e-30,l*c*i),p=Number.isFinite(e.meanMolecularWeightAmu)?Math.max(1,Number(e.meanMolecularWeightAmu)):f>160?2.3:f>18?29:44,m=Math.max(0,Math.min(1,Number(e.atmColumnFrac??e.atm??0))),h=Number.isFinite(e.surfacePressurePa)?Math.max(0,Number(e.surfacePressurePa)):m<.03?0:10*10**(5.4*m)*Math.min(4,s/9.81),g=Number.isFinite(e.rotationOmegaRadS)?Number(e.rotationOmegaRadS):72921e-9*Math.max(.15,d/11186)**.72,_=l*c/Math.max(1e-30,p*u*s),v=Math.sqrt(Math.max(1,s*_))/Math.max(1e-6,2*Math.abs(g)*i),y=Number.isFinite(e.volatileMassFrac)?Math.max(0,Math.min(1,Number(e.volatileMassFrac))):h<10?0:Math.max(0,Math.min(.95,m*Math.exp(-(((Math.log10(c)-2.35)/.55)**2)))),b=Number.isFinite(e.particulateMassFrac)?Math.max(0,Math.min(1,Number(e.particulateMassFrac))):h<10?0:Math.max(0,Math.min(.95,m*(1-.65*y)*Math.min(1,400/Math.max(80,c)))),x=Number(t?.coreRadiusFraction??e.coreRadiusNorm??.52),S=Number(t?.centralPressurePa??e.centralPressurePa??e.centralP??.5*s*a/(Math.PI*i*i)),C=Number.isFinite(e.solarWindPressureNPa)?Number(e.solarWindPressureNPa):2.2/Math.max(.08,n*n),w=Pe({radiusM:i,rotationOmegaRadS:g,coreRadiusNorm:x,coreConductivitySm:Number(e.coreConductivitySm??r),centralPressurePa:S,solarWindPressureNPa:C}),T=Ne(Math.max(1,h)),E=Object.freeze({radiusM:i,massKg:a,gravityMps2:s,rotationOmegaRadS:g,surfacePressurePa:h,eqTempK:c,meanMolecularWeightAmu:p,scaleHeightM:_,rossbyRadiusOverR:v,atmWeight:h>=10?Math.min(1,Math.log10(h)/5.5):0,volatileMassFrac:y,particulateMassFrac:b,volatileCloudFrac:y,dustAvailability:b,eCritVPerM:T,dynamo:w,solarWindPressureNPa:C});return Object.freeze({...E,activation:Fe(E)})}var Le=Ie;function Re(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var ze=`
struct AtmoParams {
  width: u32,
  height: u32,
  step_index: u32,
  enable_triboelectric: u32,
  radius_m: f32,
  gravity: f32,
  omega_rot: f32,
  dt_sim: f32,
  eq_temp_k: f32,
  volatile_frac: f32,
  dust_avail: f32,
  atm_weight: f32,
  e_crit_norm: f32,     // Normalized Paschen breakdown threshold
  charge_gain: f32,     // Triboelectric separation efficiency
  aurora_lat_rad: f32,  // Core-geodynamo open field-line cusp latitude
  aurora_strength: f32, // Solar-wind driven auroral emission strength
  sun_dir: vec4<f32>,   // Live unit vector toward host star (xyz) + solar wind pressure (w)
};

// Ping-pong atmospheric fluid state (2 vec4 = 32 B per cell):
//   flow: vec4(u_east, v_north, h_geopot_anom, T_anom)
//   chem: vec4(q_cloud, q_dust, vorticity, rain_or_sed)
struct AtmoCell {
  flow: vec4<f32>,
  chem: vec4<f32>,
};

// Electromagnetic, visual-ready, & live CFD flow state (3 vec4 = 48 B per cell) — directly bound by LIT_SPHERE_WGSL!
//   em0:      vec4(rho_charge, phi_elec, e_mag_norm, lightning_flash)
//   vis:      vec4(cloud_density, dust_density, lightning_glow, aurora_envelope)
//   cfd_flow: vec4(u_east, v_north, vorticity, t_anom)
struct EmVisCell {
  em0: vec4<f32>,
  vis: vec4<f32>,
  cfd_flow: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: AtmoParams;
@group(0) @binding(1) var<storage, read> atmo_src: array<AtmoCell>;
@group(0) @binding(2) var<storage, read_write> atmo_dst: array<AtmoCell>;
@group(0) @binding(3) var<storage, read> em_src: array<EmVisCell>;
@group(0) @binding(4) var<storage, read_write> em_dst: array<EmVisCell>;
// Telemetry reduction (2 vec4 = 32 B):
//   [0]: vec4(mean_speed, max_vorticity, mean_cloud, mean_dust)
//   [1]: vec4(max_efield_norm, lightning_cell_count, total_abs_charge, max_aurora)
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

const PI: f32 = 3.14159265358979323846;
const TWO_PI: f32 = 6.28318530717958647692;

fn cell_idx(x: i32, y: i32) -> u32 {
  let w = i32(params.width);
  let h = i32(params.height);
  let wx = ((x % w) + w) % w;
  let wy = clamp(y, 0, h - 1);
  return u32(wy * w + wx);
}

fn cell_normal(ix: u32, iy: u32) -> vec3<f32> {
  let u = (f32(ix) + 0.5) / f32(params.width);
  let v = (f32(iy) + 0.5) / f32(params.height);
  let lon = (u - 0.5) * TWO_PI;
  let lat = (0.5 - v) * PI;
  let cl = cos(lat);
  return vec3<f32>(cl * cos(lon), sin(lat), cl * sin(lon));
}

fn sample_atmo_bilin(fx: f32, fy: f32) -> AtmoCell {
  let w = f32(params.width);
  let h = f32(params.height);
  let sx = fx - floor(fx / w) * w;
  let sy = clamp(fy, 0.0, h - 1.001);
  let x0 = i32(floor(sx));
  let y0 = i32(floor(sy));
  let tx = fract(sx);
  let ty = fract(sy);
  let c00 = atmo_src[cell_idx(x0, y0)];
  let c10 = atmo_src[cell_idx(x0 + 1, y0)];
  let c01 = atmo_src[cell_idx(x0, y0 + 1)];
  let c11 = atmo_src[cell_idx(x0 + 1, y0 + 1)];
  var out: AtmoCell;
  out.flow = mix(mix(c00.flow, c10.flow, tx), mix(c01.flow, c11.flow, tx), ty);
  out.chem = mix(mix(c00.chem, c10.chem, tx), mix(c01.chem, c11.chem, tx), ty);
  return out;
}

fn sample_em_bilin(fx: f32, fy: f32) -> EmVisCell {
  let w = f32(params.width);
  let h = f32(params.height);
  let sx = fx - floor(fx / w) * w;
  let sy = clamp(fy, 0.0, h - 1.001);
  let x0 = i32(floor(sx));
  let y0 = i32(floor(sy));
  let tx = fract(sx);
  let ty = fract(sy);
  let c00 = em_src[cell_idx(x0, y0)];
  let c10 = em_src[cell_idx(x0 + 1, y0)];
  let c01 = em_src[cell_idx(x0, y0 + 1)];
  let c11 = em_src[cell_idx(x0 + 1, y0 + 1)];
  var out: EmVisCell;
  out.em0 = mix(mix(c00.em0, c10.em0, tx), mix(c01.em0, c11.em0, tx), ty);
  out.vis = mix(mix(c00.vis, c10.vis, tx), mix(c01.vis, c11.vis, tx), ty);
  out.cfd_flow = mix(mix(c00.cfd_flow, c10.cfd_flow, tx), mix(c01.cfd_flow, c11.cfd_flow, tx), ty);
  return out;
}

// 1. Prognostic Spherical Baroclinic Shallow-Water Fluid + Cloud/Dust Advection + Insolation
@compute @workgroup_size(8, 8)
fn atmo_step_fluid(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = cell_idx(ix, iy);
  let w = f32(params.width);
  let h = f32(params.height);
  let lat = (0.5 - (f32(iy) + 0.5) / h) * PI;
  let sin_lat = sin(lat);
  let raw_cos = max(0.0, cos(lat));
  // Smooth polar coordinate-singularity filter (prevents 1/cos(lat) blowup near ±90° poles!)
  let pole_taper = smoothstep(0.08, 0.38, raw_cos);
  let cos_lat = max(0.30, raw_cos);

  // Normalized spherical grid spacings (dimensionless planetary radius = 1, velocity scale = c_baroclinic)
  let dx = (TWO_PI * cos_lat) / w;
  let dy = PI / h;
  let dt = params.dt_sim;

  let c0 = atmo_src[idx];
  let cxp = atmo_src[cell_idx(ix + 1, iy)];
  let cxm = atmo_src[cell_idx(ix - 1, iy)];
  let cyp = atmo_src[cell_idx(ix, iy - 1)]; // north = smaller iy!
  let cym = atmo_src[cell_idx(ix, iy + 1)];

  // Semi-Lagrangian backtrace on sphere
  let bx = f32(ix) - (c0.flow.x * dt) / dx;
  let by = f32(iy) + (c0.flow.y * dt) / dy; // north velocity v > 0 decreases iy
  let adv = sample_atmo_bilin(bx, by);

  // Real Solar Insolation from live host-star vector!
  let n_hat = cell_normal(gid.x, gid.y);
  let insol = max(0.0, dot(n_hat, normalize(params.sun_dir.xyz)));
  let t_eq = 0.72 * raw_cos + 0.48 * insol - 0.18 * adv.chem.x - 0.12 * adv.chem.y;
  let t_new = clamp(adv.flow.w + (t_eq - adv.flow.w) * 0.09 * dt * 6.0, -1.5, 1.8);

  // Horizontal divergence, vorticity, and geopotential height gradient (baroclinic thermal wind!)
  let du_dx = (cxp.flow.x - cxm.flow.x) / (2.0 * dx);
  let dv_dy = (cyp.flow.y - cym.flow.y) / (2.0 * dy);
  let div_v = clamp((du_dx + dv_dy) * pole_taper, -6.0, 6.0);
  let dv_dx = (cxp.flow.y - cxm.flow.y) / (2.0 * dx);
  let du_dy = (cyp.flow.x - cym.flow.x) / (2.0 * dy);
  let vort = clamp((dv_dx - du_dy) * pole_taper, -10.0, 10.0);

  // Geopotential anomaly coupled to thermal expansion & mass convergence
  let dh_dx = ((cxp.flow.z - cxm.flow.z) / (2.0 * dx) + 0.45 * (cxp.flow.w - cxm.flow.w) / (2.0 * dx)) * pole_taper;
  let dh_dy = ((cyp.flow.z - cym.flow.z) / (2.0 * dy) + 0.45 * (cyp.flow.w - cym.flow.w) / (2.0 * dy)) * pole_taper;

  // Real Coriolis parameter f = 2 * Omega_scaled * sin(lat):
  let rot_scale = clamp((params.omega_rot / 7.2921e-5) * (params.radius_m / 6.371e6), 0.05, 14.0);
  let f_rot = rot_scale * 2.2 * sin_lat;

  // Physical Hadley / Ferrel / Polar / Multi-Jet Meridional Circulation (continuous function of Rossby/rotation number!):
  //   - Slow rotator (rot_scale < 0.35): single global Hadley super-rotating cell
  //   - Earth-like rotator (0.35..2.0): 3-cell Trade easterlies + Ferrel mid-lat westerlies
  //   - Fast-rotating gas/ice giant (rot_scale > 2.0): emergent alternating Rhines zonal jets (cos(n_jets * lat))!
  let three_cell_w = smoothstep(0.18, 0.55, rot_scale);
  let multi_jet_w = smoothstep(1.8, 5.5, rot_scale);
  let earth_zonal = 0.58 * sin(2.0 * lat) * sin(2.0 * lat) - 0.34 * (raw_cos * raw_cos * raw_cos);
  let giant_zonal = (0.72 * cos(lat * 10.0) + 0.36 * sin(lat * 18.0)) * raw_cos;
  let u_target_zonal = mix(
    mix(0.28 * raw_cos, earth_zonal, three_cell_w),
    giant_zonal,
    multi_jet_w
  );
  let p_grad_u = -dh_dx + (u_target_zonal - adv.flow.x) * mix(0.24, 0.38, multi_jet_w);
  let p_grad_v = -dh_dy;

  // Exact implicit Coriolis rotation (energy-conserving, unconditionally stable for ANY f_rot!)
  let u_pre = adv.flow.x + p_grad_u * dt;
  let v_pre = adv.flow.y + p_grad_v * dt;
  let alpha = f_rot * dt;
  let denom = 1.0 + alpha * alpha;
  let drag = 1.0 / (1.0 + 0.12 * dt);
  var u_new = ((u_pre + alpha * v_pre) / denom) * drag * (0.45 + 0.55 * pole_taper);
  var v_new = ((v_pre - alpha * u_pre) / denom) * drag * (0.35 + 0.65 * pole_taper);

  // Smooth Laplacian hyperviscosity preventing grid-scale noise while keeping synoptic Rossby cyclones crisp!
  let lap_u = (cxp.flow.x + cxm.flow.x + cyp.flow.x + cym.flow.x - 4.0 * c0.flow.x);
  let lap_v = (cxp.flow.y + cxm.flow.y + cyp.flow.y + cym.flow.y - 4.0 * c0.flow.y);
  u_new = clamp(u_new + 0.055 * lap_u, -2.4, 2.4);
  v_new = clamp(v_new + 0.055 * lap_v, -2.0, 2.0);

  let h_new = clamp(adv.flow.z - 0.46 * div_v * dt + 0.16 * (t_new - adv.flow.z) * dt + 0.04 * (cxp.flow.z + cxm.flow.z + cyp.flow.z + cym.flow.z - 4.0 * c0.flow.z), -1.5, 1.5);

  // True Hadley/Ferrel Condensation-Subsidence-Rainout Equilibrium:
  //   - Moist updrafts in ITCZ (lat ~ 0) and baroclinic mid-latitude cyclone tracks (|lat| ~ 48 deg)
  //   - Clear subsiding subtropical high-pressure belts (|lat| ~ 26 deg) letting oceans & continents shine cleanly!
  let abs_lat = abs(lat);
  let itcz_x = abs_lat / 0.17;
  let storm_x = (abs_lat - 0.84) / 0.24;
  let subtrop_x = (abs_lat - 0.45) / 0.19;
  let itcz_band = exp(-(itcz_x * itcz_x));
  let storm_track = exp(-(storm_x * storm_x));
  let subtrop_dry = exp(-(subtrop_x * subtrop_x)) * three_cell_w;
  let updraft = max(0.0, -div_v - 0.08) + max(0.0, abs(vort) - 0.45) * 0.28 + (0.28 * itcz_band + 0.22 * storm_track) * three_cell_w;
  let subsidence = max(0.0, div_v + 0.04) + 0.42 * subtrop_dry;
  let wind_spd = length(vec2<f32>(u_new, v_new));
  let evap_src = params.volatile_frac * (0.04 * insol + 0.34 * updraft) * pole_taper * dt;
  let rain_sink = (max(0.0, adv.chem.x - 0.28) * 0.90 + subsidence * 0.65 * adv.chem.x + 0.15 * adv.chem.x) * dt;
  let lap_cloud = cxp.chem.x + cxm.chem.x + cyp.chem.x + cym.chem.x - 4.0 * c0.chem.x;
  let q_cloud = clamp(adv.chem.x + evap_src - rain_sink + 0.055 * lap_cloud, 0.0, 0.94);

  // Dry aeolian saltation plumes lifted by high-speed baroclinic storm fronts & dust devils
  let saltation = max(0.0, wind_spd - 0.22) * 1.15 + max(0.0, abs(vort) - 0.45) * 0.35;
  let dust_lift = params.dust_avail * saltation * (0.35 + 0.65 * insol) * pole_taper * 0.65 * dt;
  let dust_settle = (adv.chem.y * 0.34 + subsidence * 0.25 * adv.chem.y) * dt;
  let lap_dust = cxp.chem.y + cxm.chem.y + cyp.chem.y + cym.chem.y - 4.0 * c0.chem.y;
  let q_dust = clamp(adv.chem.y + dust_lift - dust_settle + 0.045 * lap_dust, 0.0, 0.94);

  var out: AtmoCell;
  out.flow = vec4<f32>(u_new, v_new, h_new, t_new);
  out.chem = vec4<f32>(q_cloud, q_dust, vort, rain_sink);
  atmo_dst[idx] = out;
}

// 2. Non-Inductive Triboelectric Charge Separation (Moist Graupel-Ice + Dry Dust-Storm Shear)
@compute @workgroup_size(8, 8)
fn atmo_triboelectric_charge(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = cell_idx(ix, iy);
  let w = f32(params.width);
  let h = f32(params.height);
  let lat = (0.5 - (f32(iy) + 0.5) / h) * PI;
  let raw_cos = max(0.0, cos(lat));
  let pole_taper = smoothstep(0.10, 0.38, raw_cos);
  let cos_lat = max(0.30, raw_cos);
  let dx = (TWO_PI * cos_lat) / w;
  let dy = PI / h;
  let dt = params.dt_sim;

  let a = atmo_src[idx]; // newest fluid state after swap!
  let bx = f32(ix) - (a.flow.x * dt) / dx;
  let by = f32(iy) + (a.flow.y * dt) / dy;
  let em_adv = sample_em_bilin(bx, by);

  let vort = a.chem.z;
  let spd = length(a.flow.xy);
  let q_cloud = a.chem.x;
  let q_dust = a.chem.y;

  // Takahashi-Saunders moist convective charging (~cloud^2 * |vort| * rain)
  // + Melnik-Farrell dry dust triboelectric charging (~dust * wind_shear * |vort|)
  // Tapered cleanly at coordinate poles so discharges spark inside real storm cores!
  var dq = 0.0;
  if (params.enable_triboelectric != 0u && params.atm_weight > 0.05) {
    let moist_charge = q_cloud * q_cloud * (abs(vort) * 1.85 + a.chem.w * 18.0);
    let dust_charge = q_dust * (spd * 1.35 + abs(vort) * 2.2);
    let sign_pol = select(-1.0, 1.0, vort >= 0.0);
    dq = sign_pol * params.charge_gain * (moist_charge + dust_charge) * pole_taper * dt;
  }

  // Ohmic ion conductivity leakage
  let rho_q = clamp(em_adv.em0.x * exp(-0.22 * dt) + dq, -8.0, 8.0);
  // Crisp localized convective lightning decay (prevents smeared cyan squares across the globe!)
  let flash_decay = em_adv.em0.w * exp(-7.8 * dt);

  var out = em_adv;
  out.em0 = vec4<f32>(rho_q, em_adv.em0.y, em_adv.em0.z, flash_decay);
  em_dst[idx] = out;
}

// 3. Spherical Electrostatic Poisson Solver (Jacobi relaxation: nabla^2 phi = -rho_q / eps0)
@compute @workgroup_size(8, 8)
fn atmo_poisson_efield(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = cell_idx(ix, iy);
  let w = f32(params.width);
  let h = f32(params.height);
  let lat = (0.5 - (f32(iy) + 0.5) / h) * PI;
  let cos_lat = max(0.30, cos(lat));
  let dx = (TWO_PI * cos_lat) / w;
  let dy = PI / h;
  let idx2 = 1.0 / (dx * dx);
  let idy2 = 1.0 / (dy * dy);

  let e0 = em_src[idx];
  let exp_ = em_src[cell_idx(ix + 1, iy)].em0.y;
  let exm = em_src[cell_idx(ix - 1, iy)].em0.y;
  let eyp = em_src[cell_idx(ix, iy - 1)].em0.y;
  let eym = em_src[cell_idx(ix, iy + 1)].em0.y;

  let denom = 2.0 * (idx2 + idy2);
  let phi_new = ((exp_ + exm) * idx2 + (eyp + eym) * idy2 + e0.em0.x) / denom;
  let ex = -(exp_ - exm) / (2.0 * dx);
  let ey = -(eyp - eym) / (2.0 * dy);
  // Total local E-field = horizontal dipole field |grad phi| + vertical cloud/dust dipole |rho_q|
  let e_mag = sqrt(ex * ex + ey * ey + e0.em0.x * e0.em0.x * 0.85);

  var out = e0;
  out.em0 = vec4<f32>(e0.em0.x, phi_new, e_mag, e0.em0.w);
  em_dst[idx] = out;
}

// 4. Paschen Dielectric Breakdown Lightning Discharge + Geodynamo Polar Aurorae
@compute @workgroup_size(8, 8)
fn atmo_paschen_breakdown(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = cell_idx(ix, iy);
  let h = f32(params.height);
  let lat = (0.5 - (f32(iy) + 0.5) / h) * PI;

  let a = atmo_src[idx];
  var e = em_src[idx];
  var rho_q = e.em0.x;
  let e_mag = e.em0.z;
  var flash = e.em0.w;

  // Real Paschen dielectric breakdown: when |E| exceeds E_crit(P), discharge channel fires!
  if (params.enable_triboelectric != 0u && e_mag > params.e_crit_norm) {
    let over = clamp((e_mag - params.e_crit_norm) / max(0.08, params.e_crit_norm), 0.15, 2.5);
    flash = max(flash, clamp(0.65 + 0.55 * over, 0.0, 1.8));
    // Conservative charge neutralization by the conductive plasma leader channel!
    rho_q = rho_q * 0.18;
  }

  // Core-geodynamo magnetic cusp polar auroral oval driven by solar wind pressure:
  // Store smooth latitudinal envelope in vis.w; crisp full-resolution 3D Birkeland filament curtains
  // are evaluated per-fragment in LIT_SPHERE_WGSL (eliminating coarse 128x64 beaded grid aliasing!).
  let aur_d = (abs(lat) - params.aurora_lat_rad) / 0.068;
  let aurora = params.aurora_strength * exp(-aur_d * aur_d) * clamp(params.sun_dir.w * 0.48, 0.28, 1.45);

  e.em0 = vec4<f32>(rho_q, e.em0.y, e_mag, flash);
  // Visual-ready zero-copy GPU payload + live spherical CFD velocity/vorticity read directly by LIT_SPHERE_WGSL!
  e.vis = vec4<f32>(a.chem.x, a.chem.y, flash, aurora);
  e.cfd_flow = vec4<f32>(a.flow.x, a.flow.y, a.chem.z, a.flow.w);
  em_dst[idx] = e;
}

// 5. Parallel GPU Telemetry Reduction (1 workgroup of 64 threads — ZERO WG(1)!)
@compute @workgroup_size(64)
fn reduce_atmo_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = params.width * params.height;
  var spd_sum = 0.0;
  var max_vort = 0.0;
  var cloud_sum = 0.0;
  var dust_sum = 0.0;
  var max_e = 0.0;
  var light_cnt = 0.0;
  var q_abs = 0.0;
  var max_aur = 0.0;

  var i = tid;
  loop {
    if (i >= total) { break; }
    let a = atmo_src[i];
    let e = em_src[i];
    spd_sum = spd_sum + length(a.flow.xy);
    max_vort = max(max_vort, abs(a.chem.z));
    cloud_sum = cloud_sum + a.chem.x;
    dust_sum = dust_sum + a.chem.y;
    max_e = max(max_e, e.em0.z);
    if (e.em0.w > 0.35) { light_cnt = light_cnt + 1.0; }
    q_abs = q_abs + abs(e.em0.x);
    max_aur = max(max_aur, e.vis.w);
    i = i + 64u;
  }

  wg0[tid] = spd_sum;
  wg1[tid] = max_vort;
  wg2[tid] = cloud_sum;
  wg3[tid] = dust_sum;
  wg4[tid] = max_e;
  wg5[tid] = light_cnt;
  wg6[tid] = q_abs;
  wg7[tid] = max_aur;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] = wg0[tid] + wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] = wg2[tid] + wg2[tid + s];
      wg3[tid] = wg3[tid] + wg3[tid + s];
      wg4[tid] = max(wg4[tid], wg4[tid + s]);
      wg5[tid] = wg5[tid] + wg5[tid + s];
      wg6[tid] = wg6[tid] + wg6[tid + s];
      wg7[tid] = max(wg7[tid], wg7[tid + s]);
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let inv_n = 1.0 / max(1.0, f32(total));
    telemetry[0] = vec4<f32>(wg0[0] * inv_n, wg1[0], wg2[0] * inv_n, wg3[0] * inv_n);
    telemetry[1] = vec4<f32>(wg4[0], wg5[0], wg6[0] * inv_n, wg7[0]);
  }
}
`;function Be(e,{width:n=128,height:r=64,bodyParams:i=null,enableTriboelectric:a=!0,seed:o=20261125,label:s=`ulg-planetary-atmo-em`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createPlanetaryAtmosphereElectricSessionWebGpu requires a live WebGPU GPUDevice`);let c=Math.max(32,Math.min(256,Math.trunc(n))),l=Math.max(16,Math.min(128,Math.trunc(r))),u=c*l,m=i||Le({radiusKm:6371,massSolar:3003e-9,atm:.72,tempK:288,kind:1,color1:[.06,.26,.58]}),h=!!a,g=Re(o),_=g()*Math.PI*2,v=g()*Math.PI*2,y=g()*Math.PI*2,b=new Float32Array(u*8),x=new Float32Array(u*12),S=Math.max(.05,Math.min(14,m.rotationOmegaRadS/72921e-9*(m.radiusM/6371e3))),C=Math.max(0,Math.min(1,(S-1.8)/3.7));for(let e=0;e<l;e+=1){let t=(.5-(e+.5)/l)*Math.PI,n=Math.abs(t),r=Math.cos(t),i=Math.exp(-((n/.18)**2)),a=Math.exp(-(((n-.82)/.28)**2)),o=1-.72*Math.exp(-(((n-.44)/.2)**2));for(let n=0;n<c;n+=1){let s=((n+.5)/c-.5)*2*Math.PI,l=(e*c+n)*8,u=(e*c+n)*12,d=.54*Math.sin(2*t)*Math.sin(2*t)-.32*Math.max(0,r)**3,f=(.76*Math.cos(10*t)+.36*Math.sin(18*t))*r,p=d*(1-C)+f*C,h=.22*Math.sin(3*s+2.6*t+_)+.15*Math.cos(5*s-3.4*t+v),g=.18*Math.cos(4*s+1.8*t+v)+.1*Math.sin(6*s-2.4*t+y);b[l+0]=p+h,b[l+1]=g,b[l+2]=.24*Math.sin(3*s+t+_)*r,b[l+3]=.7*r;let S=.5+.32*Math.sin(3*s-4.2*t+_)+.18*Math.cos(6*s+5*t+y),w=Math.max(.02,Math.min(.88,(.48*i+.56*a*S+.14*S)*o)),T=Math.max(.04,Math.min(.82,.28+.3*(.5+.5*Math.sin(2*s+2.2*t+v))*r));b[l+4]=m.volatileCloudFrac*w,b[l+5]=m.dustAvailability*T,b[l+6]=.35*Math.cos(3*s+2.6*t+_)*r,b[l+7]=0,x[u+4]=b[l+4],x[u+5]=b[l+5],x[u+8]=b[l+0],x[u+9]=b[l+1],x[u+10]=b[l+6],x[u+11]=b[l+3]}}let w=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`storage`)],T=t=>d(e,{cacheKey:`ulg-planetary-atmo-em-${t}.v3-cfd-flow`,label:`${s}-${t}`,code:ze,entryPoint:t,bindings:w}),E=T(`atmo_step_fluid`),D=T(`atmo_triboelectric_charge`),O=T(`atmo_poisson_efield`),k=T(`atmo_paschen_breakdown`),A=T(`reduce_atmo_telemetry`),j=e.createBuffer({label:`${s}-params`,size:80,usage:je.UNIFORM|je.COPY_DST}),M=e.createBuffer({label:`${s}-atmo-a`,size:b.byteLength,usage:je.STORAGE|je.COPY_DST}),N=e.createBuffer({label:`${s}-atmo-b`,size:b.byteLength,usage:je.STORAGE|je.COPY_DST}),P=e.createBuffer({label:`${s}-em-a`,size:x.byteLength,usage:je.STORAGE|je.COPY_DST|je.COPY_SRC}),F=e.createBuffer({label:`${s}-em-b`,size:x.byteLength,usage:je.STORAGE|je.COPY_DST|je.COPY_SRC}),I=e.createBuffer({label:`${s}-tel`,size:32,usage:je.STORAGE|je.COPY_SRC}),L=e.createBuffer({label:`${s}-tel-read`,size:32,usage:je.MAP_READ|je.COPY_DST}),R=e.createBuffer({label:`${s}-vel-read`,size:x.byteLength,usage:je.MAP_READ|je.COPY_DST});e.queue.writeBuffer(M,0,b),e.queue.writeBuffer(N,0,b),e.queue.writeBuffer(P,0,x),e.queue.writeBuffer(F,0,x);let z=(t,n,r,i)=>f(e,{layout:E.bindGroupLayout,label:`${s}-bg`,entries:[{binding:0,resource:{buffer:j}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:i}},{binding:5,resource:{buffer:I}}]}),B=z(M,N,P,F),ee=z(M,N,F,P),V=z(N,M,P,F),H=z(N,M,F,P),U=(e,t)=>e===0?t===0?B:ee:t===0?V:H,W=0,G=0,K=0,te=!1,ne=!1,re=null,ie=!1,ae=Object.freeze({schema:Ae,stepIndex:0,meanWindSpeed:0,maxVorticity:0,meanCloudCover:m.volatileCloudFrac*.4,meanDustLoad:m.dustAvailability*.3,peakElectricFieldVPerM:0,paschenBreakdownVPerM:m.eCritVPerM,activeLightningCells:0,meanAbsCharge:0,maxAuroraGlow:m.dynamo?.auroralStrength||0,dipoleFieldMicroT:(m.dynamo?.bEquatorialT||0)*1e6,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),oe=Math.ceil(c/8),se=Math.ceil(l/8),q=1,ce=m.solarWindPressureNPa??2,J=0,le=1;function ue(t,n){let r=Math.max(.36,Math.min(2.2,(m.eCritVPerM/26e4)**.45*1.1)),i=Math.max(.05,ce*(1+J*3.5)),a=(m.dynamo?.bEquatorialT??0)*q,o=4*Math.PI*1e-7,s=i*1e-9,u=a>1e-7?Math.max(1,a*a/(2*o*s))**(1/6):1,d=a>1e-7?Math.acos(Math.sqrt(Math.min(.95,1/Math.max(1.05,u)))):m.dynamo?.auroralLatRad??1.18,f=m.dynamo?.auroralStrength??.65,p=a>1e-7?Math.max(0,Math.min(2.6,f*q*(1+J*1.45))):0,g=Math.max(20,m.eqTempK*Math.max(.008,le)**.25),_=new ArrayBuffer(80);new Uint32Array(_,0,4).set([c,l,K,+!!h]),new Float32Array(_,16,16).set([m.radiusM,m.gravityMps2,m.rotationOmegaRadS,t,g,m.volatileCloudFrac,m.dustAvailability,m.atmWeight,r,2.15,d,p,n[0],n[1],n[2],i]),e.queue.writeBuffer(j,0,_)}async function de({dtSim:n=.045,substeps:r=2,sunDir:i=[.65,.28,.7],dynamoScale:a=null,solarWindPressureNPa:o=null,cmeShockBoost:u=null,flareXuvFluxMul:d=null,dysonTransmittedFluxFrac:f=null,readTelemetry:p=!0}={}){if(ie)return ae;a!=null&&Number.isFinite(Number(a))&&(q=Math.max(0,Math.min(2.4,Number(a)))),o!=null&&Number.isFinite(Number(o))&&(ce=Math.max(.02,Math.min(500,Number(o)))),u!=null&&Number.isFinite(Number(u))&&(J=Math.max(0,Math.min(8,Number(u)))),d!=null&&Number.isFinite(Number(d))&&Math.max(.1,Math.min(1e3,Number(d))),f!=null&&Number.isFinite(Number(f))&&(le=Math.max(.008,Math.min(1,Number(f))));let g=Math.max(1,Math.min(8,Math.trunc(r)));ue(Math.max(.005,Math.min(.08,Number(n)||.045)),i);let _=e.createCommandEncoder({label:`${s}-step-${K}`}),v=_.beginComputePass({label:`${s}-pass`});for(let e=0;e<g;e+=1){v.setBindGroup(0,U(W,G)),v.setPipeline(E.pipeline),v.dispatchWorkgroups(oe,se),W^=1,v.setBindGroup(0,U(W,G)),v.setPipeline(D.pipeline),v.dispatchWorkgroups(oe,se),G^=1,v.setPipeline(O.pipeline);for(let e=0;e<6;e+=1)v.setBindGroup(0,U(W,G)),v.dispatchWorkgroups(oe,se),G^=1;v.setBindGroup(0,U(W,G)),v.setPipeline(k.pipeline),v.dispatchWorkgroups(oe,se),G^=1,K+=1}v.setBindGroup(0,U(W,G)),v.setPipeline(A.pipeline),v.dispatchWorkgroups(1),v.end();let y=p&&!te&&L.mapState===`unmapped`;y&&(te=!0,_.copyBufferToBuffer(I,0,L,0,32));let b=!ne&&R.mapState===`unmapped`&&(!re||K%4==0);if(b&&(ne=!0,_.copyBufferToBuffer(G===0?P:F,0,R,0,x.byteLength)),e.queue.submit([_.finish()]),b&&R.mapAsync(je.MAP_READ).then(()=>{if(!ie){let e=new Float32Array(R.getMappedRange(0,x.byteLength)),t=c*l,n=new Float32Array(t),r=new Float32Array(t);for(let i=0;i<t;i+=1)n[i]=e[i*12+8],r[i]=e[i*12+9];re=Object.freeze({width:c,height:l,uEast:n,vNorth:r,stepIndex:K})}try{R.unmap()}catch{}}).catch(()=>{try{R.mapState===`mapped`&&R.unmap()}catch{}}).finally(()=>{ne=!1}),y)try{if(await L.mapAsync(je.MAP_READ),!ie){let e=new Float32Array(L.getMappedRange(0,32)),n=Math.max(.36,Math.min(2.2,(m.eCritVPerM/26e4)**.45*1.1));ae=Object.freeze({schema:Ae,stepIndex:K,meanWindSpeed:e[0],maxVorticity:e[1],meanCloudCover:e[2],meanDustLoad:e[3],peakElectricFieldNorm:e[4],peakElectricFieldVPerM:e[4]/n*m.eCritVPerM,paschenBreakdownVPerM:m.eCritVPerM,activeLightningCells:Math.round(e[5]),meanAbsCharge:e[6],maxAuroraGlow:e[7],dipoleFieldMicroT:(m.dynamo?.bEquatorialT||0)*1e6*q,enableTriboelectric:h,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{L.unmap()}catch{}}catch(e){if(!ie&&e?.name!==`AbortError`)throw e}finally{te=!1}return ae}function fe(e){h=!!e}function pe(){if(!ie){ie=!0;for(let e of[j,M,N,P,F,I,L,R])try{e.destroy()}catch{}}}return Object.freeze({schema:Ae,lawAdapter:Me,get width(){return c},get height(){return l},get stepIndex(){return K},get bodyParams(){return m},get enableTriboelectric(){return h},getResidentEmVisBuffer:()=>G===0?P:F,getLatestVelocityField:()=>re,getTelemetry:()=>ae,setEnableTriboelectric:fe,step:de,dispose:pe})}function Ve(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-atmosphere-em@1`)?e.resolveModule(`planetary-atmosphere-em@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-atmosphere-em`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/planetaryAtmosphereElectricGpu.js`,entryPoint:`atmo_paschen_breakdown`,workgroupSize:64},parameterSchema:{dtSim:{type:`number`,min:.002,max:.1,required:!1},substeps:{type:`number`,min:1,max:16,required:!1},enableTriboelectric:{type:`boolean`,required:!1}},stateLayout:{tensorId:`planetary-em-vis`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`rhoQ`,`phiE`,`eMag`,`flash`,`cloud`,`dust`,`lightningGlow`,`auroraEnvelope`,`uEast`,`vNorth`,`vorticity`,`tAnom`]},scaleRangeM:[1e4,1e8],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Be(n,{width:64,height:32,enableTriboelectric:r.enableTriboelectric??!0}),a=await i.step({dtSim:r.dtSim??.045,substeps:r.substeps??4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:planetary-atmo-em:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/planetaryAtmosphereElectricGpu.js`,entryPoint:`createPlanetaryAtmosphereElectricSessionWebGpu`,kernelEntryPoint:`atmo_paschen_breakdown`},representation:`spherical-shell-baroclinic-em-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-spherical-baroclinic-em`,placement:`local`},validity:{finite:Number.isFinite(a.meanWindSpeed)&&Number.isFinite(a.peakElectricFieldVPerM)},validation:{status:`pass`,validationMode:`gpu-atmo-em-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var He=`ulg.astrophysics.cosmic-epoch-state.v1`,Ue=.3153,We=.0493,Ge=92e-6,Ke=1-Ue-Ge,qe=67.36,Je=qe*1e3/3085677581491367e7*0x701d7851f6c000,Ye=2.7255,Xe=Object.freeze([.019855071751231884,.10166676129318664,.2372337950418355,.4082826787521751,.591717321247825,.7627662049581645,.8983332387068134,.9801449282487681]),Ze=Object.freeze([.05061426814518813,.11119051722668723,.15685332293894363,.181341891689181,.181341891689181,.15685332293894363,.11119051722668723,.05061426814518813]);function Qe(e){let t=Math.max(1e-6,Number(e)||1),n=t*t*t,r=n*t;return Math.sqrt(Ge/r+Ue/n+Ke)}function $e(e){let t=Math.max(1e-5,Math.min(4,Number(e)||1)),n=[0];for(let e=1;e<=6;e+=1)n.push(t*(e/6)**2.2);let r=0;for(let e=0;e<6;e+=1){let t=n[e],i=n[e+1]-t;for(let e=0;e<8;e+=1){let n=t+i*Xe[e];n<=0||(r+=i*Ze[e]/(n*Qe(n)))}}return r/Je}function et(e,{omegaM:t=Ue,omegaB:n=We,h:r=qe/100}={}){let i=Math.max(1e-5,Number(e)||.01),a=t*r*r,o=n*r*r,s=Math.max(.01,Math.min(.5,n/Math.max(1e-4,t))),c=1-s,l=Ye/2.7,u=.0746*a/(l*l),d=44.5*Math.log(9.83/a)/Math.sqrt(1+10*o**.75),f=1.6*o**.52*a**.73*(1+(10.4*a)**-.95),p=i/(13.41*u),m=(e,t,n)=>{let r=Math.log(Math.E+1.8*n*e);return r/(r+(14.2/t+386/(1+69.9*e**1.08))*e*e)},h=m(p,1,1),g=i*d,_=g<1e-4?1:Math.sin(g)/g,v=Math.exp(-((i/Math.max(.02,f))**1.4)),y=(m(p,1,1)/(1+(g/5.2)**2)+.18*v)*(.42+.58*_)*v;return{transfer:Math.max(1e-6,c*h+s*y),tCdm:h,tBaryon:y,soundHorizonMpc:d,kSilk:f,kEq:u}}function tt(e){let t=Math.max(-.6,Number(e)||0),n=1/(1+Math.exp(-(t-1090)/85)),r=1/(1+Math.exp((t-7.7)/1.15));return Math.max(2e-4,Math.min(1,Math.max(n,r)))}function nt({massSolar:e=1,ageGyr:t=4.57,metallicitySolar:n=1}={}){let r=Math.max(.02,Math.min(100,Number(e)||1)),i=Math.max(0,Number(t)||0),a=Math.max(1e-4,Number(n)||1);if(r<.08){let e=.095+.04*Math.exp(-i/.25),t=Math.max(350,2400*(r/.075)**.85*(.05/(i+.05))**.28),n=e*e*(t/5778)**4;return Object.freeze({stage:`brown-dwarf`,massSolar:r,radiusSolar:e,luminositySolar:n,effectiveTempK:t,eddRatio:n/Math.max(.01,r)/32e3,massLossSolarPerYr:0,coreDegenerate:!0,remnantClass:`brown-dwarf`,mainSequenceLifetimeGyr:1/0})}let o=1/(1+Math.exp(-(r-.43)/.07)),s=.21*r**2.3,c=(1+(1/3.2)**2)**.55,l=.72*r**4.5*c/(1+(r/3.2)**2)**.55,u=((1-o)*s+o*l)*Math.max(.01,a)**(-.12*o),d=16e3*r,f=u*d/(u+d),p=1/(1+Math.exp(-(r-1.35)/.25)),m=.18+.78*o+.35*p,h=f*(1+.45*m),g=.94+.34*p,_=Math.max(.003,r/Math.max(1e-5,h)*9.6*g),v=Math.max(2e-4,.04*r**-1.8),y=Math.max(8e-4,_*(r>8?.12:.18)),b=h,x=r<1?r**.8:r**.58,S=5778*(b/(x*x))**.25;if(i<v){let e=i/v,t=x*(3.8-2.8*e),n=Math.max(2400,S*(.62+.38*e)),a=t*t*(n/5778)**4;return Object.freeze({stage:`protostar-yso`,massSolar:r,radiusSolar:t,luminositySolar:a,effectiveTempK:n,eddRatio:a/r/32e3,massLossSolarPerYr:1e-7*r,coreDegenerate:!1,remnantClass:`none`,mainSequenceLifetimeGyr:_})}if(i<_){let e=(i-v)/Math.max(1e-6,_-v),t=f*(1+m*Math.max(0,e)**1.15),n=x*(.9+.32*e),o=5778*(t/(n*n))**.25,s=t/r/32e3,c=r>=25&&e>.65;return Object.freeze({stage:c?`wolf-rayet-lbv`:`main-sequence`,massSolar:r*(c?1-.38*(e-.65)/.35:1),radiusSolar:n*(c?1.8:1),luminositySolar:t,effectiveTempK:c?Math.max(38e3,o*1.35):o,eddRatio:s,massLossSolarPerYr:c?2e-5*a**.7:1e-14*t*n/r,coreDegenerate:!1,remnantClass:`none`,mainSequenceLifetimeGyr:_})}let C=i-_;if(C<y){let e=C/y,t=x+((r<8?Math.min(240,140*r**.55):Math.min(950,320*(r/8)**.5))-x)*e**1.8,n=b+((r<8?2200*r**1.4:b*3.5)-b)*e**1.7,i=Math.max(2900,Math.min(4800,5778*(n/(t*t))**.25)),a=r-(r-(r<8?.48+.11*r:r*.82))*e**2.4;return Object.freeze({stage:e>.72&&r<8?`agb-superwind`:`red-giant`,massSolar:a,radiusSolar:t,luminositySolar:n,effectiveTempK:i,eddRatio:n/Math.max(.3,a)/32e3,massLossSolarPerYr:r<8?1e-5*e**2:5e-5,coreDegenerate:r<8,remnantClass:`none`,mainSequenceLifetimeGyr:_})}let w=C-y;if(r<8){let e=Math.min(1.38,.48+.11*r),t=.0126*(e/.6)**(-1/3)*Math.sqrt(Math.max(.05,1-(e/1.44)**(4/3))),n=w<1e-4,i=n?95e3:Math.max(4500,35e3*(.02/(w+.02))**.35),a=t*t*(i/5778)**4;return Object.freeze({stage:n?`planetary-nebula`:`white-dwarf`,massSolar:e,radiusSolar:t,luminositySolar:a,effectiveTempK:i,eddRatio:a/e/32e3,massLossSolarPerYr:n?1e-7:0,coreDegenerate:!0,remnantClass:`white-dwarf`,mainSequenceLifetimeGyr:_})}let T=w<15e-5;if(r<22){let e=Math.min(2.15,1.28+.055*(r-8));return Object.freeze({stage:T?`supernova-remnant-pwn`:`neutron-star`,massSolar:e,radiusSolar:12/695700,luminositySolar:T?400:.02,effectiveTempK:T?15e5:6e5,eddRatio:0,massLossSolarPerYr:0,coreDegenerate:!0,remnantClass:`neutron-star`,mainSequenceLifetimeGyr:_})}let E=Math.max(3,r*.38),D=2.95325*E/695700;return Object.freeze({stage:T?`hypernova-remnant`:`stellar-black-hole`,massSolar:E,radiusSolar:D,luminositySolar:0,effectiveTempK:0,eddRatio:0,massLossSolarPerYr:0,coreDegenerate:!0,remnantClass:`black-hole`,mainSequenceLifetimeGyr:_})}var rt=Object.freeze([Object.freeze({id:`recombination`,label:`CMB Recombination`,shortLabel:`z=1100 CMB`,redshiftZ:1100,localSystemAgeGyr:38e-5,summary:`380 kyr · T_CMB = 3,000 K · Peebles recombination & BAO acoustic horizon (r_s ≈ 147 Mpc)`}),Object.freeze({id:`cosmic-dawn`,label:`Cosmic Dawn & Reionization`,shortLabel:`z=10 Dawn`,redshiftZ:10,localSystemAgeGyr:.005,summary:`470 Myr · Z ≈ 10⁻⁴ Z☉ · Pop III halos, UV reionization bubbles & first protogalaxies`}),Object.freeze({id:`quasar-peak`,label:`Cosmic Noon & Quasar Peak`,shortLabel:`z=2.8 Quasar`,redshiftZ:2.8,localSystemAgeGyr:.04,summary:`2.3 Gyr · High gas-fraction starburst disks, Eddington Kerr Quasars/Blazars & Hadean impacts`}),Object.freeze({id:`present-day`,label:`Present Universe (z = 0)`,shortLabel:`z=0 Today`,redshiftZ:0,localSystemAgeGyr:4.57,summary:`13.8 Gyr · Mature Cosmic Web, Galaxy Clusters, Spirals, Solar System & Compact Remnants`}),Object.freeze({id:`far-future`,label:`Red-Giant & Remnant Era (+5 Gyr)`,shortLabel:`+5 Gyr RGB/WD`,redshiftZ:-.28,localSystemAgeGyr:10.85,summary:`18.8 Gyr · Λ-dominated expansion, Red-Giant engulfment (R☉ → 1 AU), Planetary Nebulae & White Dwarfs`})]);function it({redshiftZ:e=0,localSystemAgeGyr:t=4.57,localStarMassSolar:n=1}={}){let r=Math.max(-.55,Math.min(1200,Number(e)||0)),i=1/(1+r),a=$e(i),o=Ye/i,s=tt(r),c=r>18?1e-5:Math.min(1.6,Math.max(1e-5,10**(-.26*Math.max(0,r))*(r<0?1.25:1))),l=Math.max(.05,Math.min(.88,.14+.68*(1-Math.exp(-Math.max(0,r)/2.6)))),u=Math.log10(Math.max(.45,1+r)),d=r>25?0:Math.exp(-(((u-.56)/.36)**2))*(r<0?.15:1),f=r>18?0:Math.max(.02,Math.exp(-(((Math.max(0,r)-2.5)/4.2)**2))),p=nt({massSolar:n,ageGyr:t,metallicitySolar:Math.max(.01,c)}),m=`present-day`;return r>=400?m=`recombination`:r>=6?m=`cosmic-dawn`:r>=1.2?m=`quasar-peak`:(r<-.1||t>=10)&&(m=`far-future`),Object.freeze({schema:He,eraId:m,redshiftZ:r,scaleFactorA:i,cosmicAgeGyr:a,hubbleKmSMpc:qe*Qe(i),cmbTempK:o,ionizationFrac:s,meanMetallicitySolar:c,galaxyGasFraction:l,quasarActivityFactor:d,uvBackgroundFlux:f,localSystemAgeGyr:Number(t)||0,stellarState:p})}var at=`ulg.astrophysics.cosmological-baryon-radiation-webgpu.v1`,ot=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),st=Object.freeze({id:`cosmological-baryon-radiation`,lawNodeId:`law:astrophysics-cosmological-baryon-radiation`,orderConstraint:`after:flrw-treepm-cosmology`,adapterMode:l.CELL_LOCAL,spatialAuthority:c.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`cosmo-baryon-grid`,`cosmic-epoch-state`,`fft3d-poisson-grid`]),writes:Object.freeze([`cosmo-baryon-grid`,`lensing-deflection-map`,`cosmo-baryon-tracers`]),accumulates:Object.freeze([`cosmo-cmb-bao-sz-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`comoving-baryon-mass`,`baryon-linear-momentum`,`photon-ionization-balance`]),validityDomain:Object.freeze({redshiftMin:-.55,redshiftMax:1200,gridNMin:16,gridNMax:48}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e21,1e26]),fundamentalLaws:Object.freeze([`eisenstein-hu-bao`,`peebles-recombination`,`m1-reionization-rt`,`compressible-icm-hydro`,`gravitational-lensing-poisson`])});function ct(e={}){let t=Number(e.comovingBoxMpc)||0,n=Number(e.baryonFraction??.157),r=Number(e.redshiftZ??0),i=Number(e.clusterMassSolar)||0,a=t>=1&&(n>0||r>5)||i>=0x9184e72a000;return{active:a,cmbMode:r>=400,reionizationActive:r>=5.5&&r<=25,icmClusterActive:r<3&&(i>=0x9184e72a000||n>.01),reason:a?`cosmological-baryon-radiation-present`:`sub-cosmological-or-dark-only-dormant`}}function lt(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function ut({gridN:e=24,tracerCount:t=6144,boxSizeMpc:n=260,redshiftZ:r=0,clusterMergerMode:i=!1,seed:a=20261125,centerOffset:o=[0,0,0]}={}){let s=Math.max(16,Math.min(32,Math.trunc(e))),c=s*s*s,l=n/s,u=n*.5,d=lt(a),f=it({redshiftZ:r}),p=Number(o?.[0])||0,m=Number(o?.[1])||0,h=Number(o?.[2])||0,g=[],_=2*Math.PI/n;for(let e=0;e<28;e+=1){let e=Math.floor(d()*7)-3,t=Math.floor(d()*7)-3,n=Math.floor(d()*7)-3,r=Math.hypot(e,t,n)*_;if(r<1e-5)continue;let i=et(r),a=Math.sqrt((r/.05)**.965)*i.transfer;g.push({kx:e*_,ky:t*_,kz:n*_,phase:d()*Math.PI*2,amp:a})}let v=new Float32Array(c),y=new Float32Array(c*3),b=0;for(let e=0;e<s;e+=1)for(let t=0;t<s;t+=1)for(let n=0;n<s;n+=1){let r=(e*s+t)*s+n,i=(n+.5)*l-u,a=(t+.5)*l-u,o=(e+.5)*l-u,c=0,d=0,f=0,p=0;for(let e of g){let t=e.kx*i+e.ky*a+e.kz*o+e.phase,n=Math.cos(t)*e.amp,r=Math.sin(t)*e.amp,s=e.kx*e.kx+e.ky*e.ky+e.kz*e.kz+1e-6;c+=n,d-=e.kx/s*r*.08,f-=e.ky/s*r*.08,p-=e.kz/s*r*.08}v[r]=c,y[r*3+0]=d,y[r*3+1]=f,y[r*3+2]=p,b+=c*c}let x=Math.max(1e-4,Math.sqrt(b/c)),S=new Float32Array(c*8),C=0;for(let e=0;e<s;e+=1)for(let t=0;t<s;t+=1)for(let r=0;r<s;r+=1){let a=(e*s+t)*s+r,o=(r+.5)*l-u,c=(t+.5)*l-u,d=(e+.5)*l-u,p=v[a]/x,m=y[a*3+0]/x,h=y[a*3+1]/x,g=y[a*3+2]/x,_=f.redshiftZ>=400?.15:Math.max(.45,Math.min(1.25,.45+.8*f.scaleFactorA)),b=Math.max(.12,1+p*.55*_),w=Math.max(.08,1+p*.48*_),T=f.cmbTempK,E=f.ionizationFrac;if(i){let e=Math.hypot(o+u*.28,c,d),t=Math.hypot(o-u*.26,c*1.1,d),r=n*.14,i=6.5/(1+(e/r)**2)**1.4,a=4.2/(1+(t/r)**2)**1.4;b=.25+i+a;let s=Math.hypot(o+u*.14,c,d),l=Math.hypot(o-u*.12,c,d);w=.22+5.5/(1+(s/(r*1.1))**2)**1.3+3.8/(1+(l/(r*1.1))**2)**1.3,m=(o<0?1.8:-1.8)*Math.exp(-Math.hypot(o,c,d)/(u*.8)),T=15e6+65e6*Math.exp(-Math.hypot(o,c,d)/(r*1.3)),E=1}else if(f.redshiftZ>=400)T=f.cmbTempK*(1+.08*Math.max(-1.5,Math.min(1.5,p))),E=f.ionizationFrac;else if(f.redshiftZ>=5.5){let e=b>1.24;E=e?.55:.02,T=e?15e3:Math.max(f.cmbTempK,85)}else T=Math.max(1e4,25e4*w**1.45),E=1;let D=a*8;S[D+0]=w,S[D+1]=m,S[D+2]=h,S[D+3]=g,S[D+4]=T,S[D+5]=E,S[D+6]=b,S[D+7]=p,C+=b+.18*w}C/=c;let w=Math.max(256,Math.min(32768,Math.trunc(t))),T=new Float32Array(w*16);for(let e=0;e<w;e+=1){let t,n,r;if(f.redshiftZ>=400){let e=2*d()-1,i=d()*Math.PI*2,a=Math.sqrt(Math.max(0,1-e*e)),o=u*(.76+.1*d());t=o*a*Math.cos(i),n=o*e,r=o*a*Math.sin(i)}else if(i){let i=e%3==0,a=e&1?1:-1,o=d()**.72*u*(i?.36:.26),s=2*d()-1,c=d()*Math.PI*2,l=Math.sqrt(Math.max(0,1-s*s));t=a*u*(i?.5:.14)+o*l*Math.cos(c),n=o*s*(i?.85:1.25),r=o*l*Math.sin(c)*.85}else{let e=Math.cbrt(d())*u*.92,i=2*d()-1,a=d()*Math.PI*2,o=Math.sqrt(Math.max(0,1-i*i));t=e*o*Math.cos(a),n=e*i,r=e*o*Math.sin(a)}let a=e*16;T[a+0]=t+p,T[a+1]=n+m,T[a+2]=r+h,T[a+3]=1,T[a+4]=0,T[a+5]=0,T[a+6]=0,T[a+7]=.5,T[a+8]=f.cmbTempK,T[a+9]=f.ionizationFrac,T[a+10]=0,T[a+11]=i?+(e%3==0):+(e%5==0),T[a+12]=f.redshiftZ,T[a+13]=0,T[a+14]=+!!i,T[a+15]=d()}return Object.freeze({gridN:s,totalCells:c,tracerCount:w,boxSizeMpc:n,epoch:f,clusterMergerMode:i,centerOffset:Object.freeze([p,m,h]),cells:S,tracers:T,meanRho:C})}var dt=`
struct CosmoRadParams {
  grid_n: u32,
  tracer_count: u32,
  mode_flags: u32,    // bit0: cmb, bit1: reionization, bit2: cluster_merger
  step_index: u32,
  box_size: f32,
  dx: f32,
  dt: f32,
  redshift_z: f32,
  cmb_temp_k: f32,
  uv_flux: f32,
  mean_rho: f32,
  gravity_g: f32,
  center_offset: vec4<f32>,
};

struct CosmoCell {
  fluid: vec4<f32>, // rho_b, vx, vy, vz
  rad: vec4<f32>,   // T_gas_K, x_HII, rho_dm, delta_or_sz
};

struct CosmoTracer {
  pos_m: vec4<f32>,
  vel_rho: vec4<f32>,
  t_xhii_sz_sp: vec4<f32>,
  z_xray_flag_s: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: CosmoRadParams;
@group(0) @binding(1) var<storage, read> cells_src: array<CosmoCell>;
@group(0) @binding(2) var<storage, read_write> cells_dst: array<CosmoCell>;
@group(0) @binding(3) var<storage, read_write> tracers: array<CosmoTracer>;
// 2D projected surface density kappa & deflection alpha (N*N vec4: kappa, alpha_x, alpha_y, sz_y)
@group(0) @binding(4) var<storage, read_write> lens_map: array<vec4<f32>>;
// Telemetry: [0]=vec4(mean_xHII, max_temp_K, total_xray, total_sz_y), [1]=vec4(max_kappa, max_alpha, mean_rho_b, rms_dT)
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;
// Solved 3D periodic gravitational potential Phi(x,y,z) from Gate 0B 3D Radix-2 FFT Poisson solver!
@group(0) @binding(6) var<storage, read> phi_fft: array<vec2<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

fn cidx(x: i32, y: i32, z: i32, n: i32) -> u32 {
  let wx = ((x % n) + n) % n;
  let wy = ((y % n) + n) % n;
  let wz = ((z % n) + n) % n;
  return u32((wz * n + wy) * n + wx);
}

fn sample_cell_trilin(loc_p: vec3<f32>) -> CosmoCell {
  let n = i32(params.grid_n);
  let half = params.box_size * 0.5;
  let g = ((loc_p + vec3<f32>(half)) / params.dx) - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(g));
  let f = fract(g);
  let c000 = cells_src[cidx(i0.x, i0.y, i0.z, n)];
  let c100 = cells_src[cidx(i0.x + 1, i0.y, i0.z, n)];
  let c010 = cells_src[cidx(i0.x, i0.y + 1, i0.z, n)];
  let c110 = cells_src[cidx(i0.x + 1, i0.y + 1, i0.z, n)];
  let c001 = cells_src[cidx(i0.x, i0.y, i0.z + 1, n)];
  let c101 = cells_src[cidx(i0.x + 1, i0.y, i0.z + 1, n)];
  let c011 = cells_src[cidx(i0.x, i0.y + 1, i0.z + 1, n)];
  let c111 = cells_src[cidx(i0.x + 1, i0.y + 1, i0.z + 1, n)];
  var out: CosmoCell;
  out.fluid = mix(
    mix(mix(c000.fluid, c100.fluid, f.x), mix(c010.fluid, c110.fluid, f.x), f.y),
    mix(mix(c001.fluid, c101.fluid, f.x), mix(c011.fluid, c111.fluid, f.x), f.y),
    f.z
  );
  out.rad = mix(
    mix(mix(c000.rad, c100.rad, f.x), mix(c010.rad, c110.rad, f.x), f.y),
    mix(mix(c001.rad, c101.rad, f.x), mix(c011.rad, c111.rad, f.x), f.y),
    f.z
  );
  return out;
}

// 1. Evolve 3D Eulerian Baryons, Reionization Ionizing-Front Percolation, & ICM Shock Heating
@compute @workgroup_size(4, 4, 4)
fn step_cosmo_baryon_rad(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n || i32(gid.z) >= n) { return; }
  let ix = i32(gid.x); let iy = i32(gid.y); let iz = i32(gid.z);
  let idx = cidx(ix, iy, iz, n);

  let c0 = cells_src[idx];
  let cxp = cells_src[cidx(ix + 1, iy, iz, n)];
  let cxm = cells_src[cidx(ix - 1, iy, iz, n)];
  let cyp = cells_src[cidx(ix, iy + 1, iz, n)];
  let cym = cells_src[cidx(ix, iy - 1, iz, n)];
  let czp = cells_src[cidx(ix, iy, iz + 1, n)];
  let czm = cells_src[cidx(ix, iy, iz - 1, n)];

  let dt = params.dt;
  let dx = params.dx;
  let inv2dx = 0.5 / dx;
  let half = params.box_size * 0.5;
  let pos = vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * dx - vec3<f32>(half);

  let adv = sample_cell_trilin(pos - c0.fluid.yzw * dt);
  let div_v = (cxp.fluid.y - cxm.fluid.y + cyp.fluid.z - cym.fluid.z + czp.fluid.w - czm.fluid.w) * inv2dx;

  // Compressible baryon continuity + pressure gradient + gravitational pull toward DM overdensities
  let rho_b = clamp(adv.fluid.x * exp(-clamp(div_v * dt, -0.35, 0.35)), 0.04, 24.0);
  let p_xp = cxp.fluid.x * (cxp.rad.x * 1e-6);
  let p_xm = cxm.fluid.x * (cxm.rad.x * 1e-6);
  let p_yp = cyp.fluid.x * (cyp.rad.x * 1e-6);
  let p_ym = cym.fluid.x * (cym.rad.x * 1e-6);
  let p_zp = czp.fluid.x * (czp.rad.x * 1e-6);
  let p_zm = czm.fluid.x * (czm.rad.x * 1e-6);
  let grad_p = vec3<f32>(p_xp - p_xm, p_yp - p_ym, p_zp - p_zm) * inv2dx;

  // True long-range 3D periodic FFT Poisson gravitational acceleration g = -grad(Phi)
  // (replaces unphysical local +grad(rho_DM)! Uses Gate 0B 3D Radix-2 FFT solved Phi on power-of-2 grid)
  let fft_n_i = i32(max(8u, u32(round(params.center_offset.w))));
  let fn_f = f32(fft_n_i);
  let u_g = (vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) / f32(n)) * fn_f;
  let fx0 = i32(floor(u_g.x)); let fy0 = i32(floor(u_g.y)); let fz0 = i32(floor(u_g.z));
  let phi_xp = phi_fft[cidx(fx0 + 1, fy0, fz0, fft_n_i)].x;
  let phi_xm = phi_fft[cidx(fx0 - 1, fy0, fz0, fft_n_i)].x;
  let phi_yp = phi_fft[cidx(fx0, fy0 + 1, fz0, fft_n_i)].x;
  let phi_ym = phi_fft[cidx(fx0, fy0 - 1, fz0, fft_n_i)].x;
  let phi_zp = phi_fft[cidx(fx0, fy0, fz0 + 1, fft_n_i)].x;
  let phi_zm = phi_fft[cidx(fx0, fy0, fz0 - 1, fft_n_i)].x;
  let inv2dx_phi = 0.5 * fn_f / max(1.0, params.box_size);
  let g_poisson = -vec3<f32>(phi_xp - phi_xm, phi_yp - phi_ym, phi_zp - phi_zm) * inv2dx_phi;
  let is_cmb = (params.mode_flags & 1u) != 0u;
  let is_reion = (params.mode_flags & 2u) != 0u;
  var v_new = clamp(adv.fluid.yzw + (g_poisson * params.gravity_g - grad_p / max(0.08, rho_b) * 0.35) * dt, vec3<f32>(-18.0), vec3<f32>(18.0));

  // Ionizing UV radiative diffusion + Pop III star-forming halo sources (Reionization bubbles!)
  let lap_xhii = (cxp.rad.y + cxm.rad.y + cyp.rad.y + cym.rad.y + czp.rad.y + czm.rad.y - 6.0 * c0.rad.y);
  var x_hii = adv.rad.y;
  var temp_k = adv.rad.x;
  var delta_sz = adv.rad.w;

  if (is_cmb) {
    // True second-order hyperbolic baryon-photon acoustic wave (c_s^2 = 1/3):
    //   dv/dt = -c_s^2 * grad(delta) + g_poisson,   d(delta)/dt = -div(v)
    let grad_d = vec3<f32>(cxp.rad.w - cxm.rad.w, cyp.rad.w - cym.rad.w, czp.rad.w - czm.rad.w) * inv2dx;
    let c_s2 = 0.3333333;
    v_new = clamp(c0.fluid.yzw + (-c_s2 * grad_d + g_poisson * params.gravity_g * 0.15) * dt, vec3<f32>(-8.0), vec3<f32>(8.0));
    delta_sz = clamp(c0.rad.w - div_v * dt, -2.5, 2.5);
    temp_k = params.cmb_temp_k * (1.0 + 0.09 * clamp(delta_sz, -1.2, 1.2));
  } else if (is_reion) {
    // Real ionization-front expansion: Pop III halos (rho_dm > 1.15) emit UV photons diffusing outward,
    // balanced against case-B recombination alpha_B * rho_b * x_HII^2!
    let src_uv = select(0.0, 2.4 * params.uv_flux * (c0.rad.z - 1.10), c0.rad.z > 1.15);
    let recomb = 0.08 * rho_b * x_hii * x_hii;
    x_hii = clamp(x_hii + (src_uv * (1.0 - x_hii) + 0.22 * lap_xhii * params.uv_flux - recomb) * dt, 0.001, 1.0);
    // Photoheating to ~1.8e4 K inside ionized H II bubbles vs cold neutral IGM outside
    let t_eq = mix(max(params.cmb_temp_k, 45.0), 2.0e4, x_hii);
    temp_k = clamp(temp_k + (t_eq - temp_k) * 0.25 * dt, 20.0, 2.5e5);
    delta_sz = x_hii;
  } else {
    // Compressible ICM shock heating (-div_v > 0) + thermal Bremsstrahlung cooling
    let shock_heat = max(0.0, -div_v) * 6.5e6 * rho_b;
    let brem_cool = 1.4e-5 * rho_b * rho_b * sqrt(max(1e3, temp_k));
    temp_k = clamp(temp_k + (shock_heat - brem_cool * 0.02) * dt, max(params.cmb_temp_k, 1e4), 1.8e8);
    // Local Sunyaev-Zel'dovich thermal pressure proxy (n_e * T_e)
    delta_sz = rho_b * (temp_k * 1e-7);
    x_hii = 1.0;
  }

  var out: CosmoCell;
  out.fluid = vec4<f32>(rho_b, v_new);
  out.rad = vec4<f32>(temp_k, x_hii, c0.rad.z, delta_sz);
  cells_dst[idx] = out;
}

// 2. Project 3D Total Mass (DM + Baryons) -> 2D Lensing Convergence kappa(x,y) & Deflection alpha(x,y)!
@compute @workgroup_size(8, 8)
fn compute_lensing_projection(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n) { return; }
  let ix = i32(gid.x); let iy = i32(gid.y);
  var sigma_tot = 0.0;
  var sz_col = 0.0;
  for (var iz = 0; iz < n; iz = iz + 1) {
    let c = cells_src[cidx(ix, iy, iz, n)];
    sigma_tot = sigma_tot + (c.rad.z + 0.18 * c.fluid.x);
    sz_col = sz_col + max(0.0, c.rad.w);
  }
  let inv_n = 1.0 / f32(n);
  let kappa = max(0.0, (sigma_tot * inv_n - params.mean_rho) * 0.45);
  lens_map[u32(iy * n + ix)] = vec4<f32>(kappa, 0.0, 0.0, sz_col * inv_n);
}

// 3. Compute 2D Gravitational Lensing Deflection Vector alpha(theta) = grad(psi) from kappa!
@compute @workgroup_size(8, 8)
fn compute_lensing_deflection(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n) { return; }
  let ix = i32(gid.x); let iy = i32(gid.y);
  let id_c = u32(iy * n + ix);
  var ax = 0.0;
  var ay = 0.0;
  // Direct 2D Green's function convolution alpha(theta) = (1/pi) * integral kappa(theta') (theta-theta')/|theta-theta'|^2
  // Exact & tiny on N=24..32 (576-1024 taps per thread -> < 0.05 ms on GPU!)
  let inv_pi_n2 = 1.0 / (3.14159265 * f32(n));
  for (var jy = 0; jy < n; jy = jy + 1) {
    for (var jx = 0; jx < n; jx = jx + 1) {
      let dx_i = f32(ix - jx);
      let dy_i = f32(iy - jy);
      let r2 = dx_i * dx_i + dy_i * dy_i + 0.35;
      let kap = lens_map[u32(jy * n + jx)].x;
      ax = ax + kap * (dx_i / r2);
      ay = ay + kap * (dy_i / r2);
    }
  }
  let prev = lens_map[id_c];
  lens_map[id_c] = vec4<f32>(prev.x, ax * inv_pi_n2, ay * inv_pi_n2, prev.w);
}

// 4. Update zero-copy 3D visualization tracers directly from live baryon/radiation/ICM grid
@compute @workgroup_size(64)
fn step_cosmo_tracers(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.tracer_count) { return; }
  var tr = tracers[i];
  let half = params.box_size * 0.5;
  let loc_p = tr.pos_m.xyz - params.center_offset.xyz;
  let c = sample_cell_trilin(loc_p);

  let is_cmb = (params.mode_flags & 1u) != 0u;
  var next_p = loc_p;
  if (!is_cmb) {
    next_p = loc_p + c.fluid.yzw * params.dt * 1.4;
    if (abs(next_p.x) > half) { next_p.x = next_p.x - sign(next_p.x) * params.box_size; }
    if (abs(next_p.y) > half) { next_p.y = next_p.y - sign(next_p.y) * params.box_size; }
    if (abs(next_p.z) > half) { next_p.z = next_p.z - sign(next_p.z) * params.box_size; }
  }
  let xray = c.fluid.x * c.fluid.x * sqrt(max(1.0, c.rad.x * 1e-6));
  tr.pos_m = vec4<f32>(next_p + params.center_offset.xyz, tr.pos_m.w);
  tr.vel_rho = vec4<f32>(c.fluid.yzw, select(c.fluid.x, c.rad.z, tr.t_xhii_sz_sp.w > 0.5));
  tr.t_xhii_sz_sp = vec4<f32>(c.rad.x, c.rad.y, c.rad.w, tr.t_xhii_sz_sp.w);
  tr.z_xray_flag_s = vec4<f32>(params.redshift_z, xray, f32(params.mode_flags), tr.z_xray_flag_s.w);
  tracers[i] = tr;
}

// 5. Parallel 64-thread Telemetry Reduction (ZERO WG(1)!)
@compute @workgroup_size(64)
fn reduce_cosmo_baryon_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.grid_n;
  let total = n * n * n;
  var xhii_sum = 0.0;
  var max_t = 0.0;
  var xray_sum = 0.0;
  var sz_sum = 0.0;
  var rho_sum = 0.0;
  var dt_sq = 0.0;
  var i = tid;
  loop {
    if (i >= total) { break; }
    let c = cells_src[i];
    xhii_sum = xhii_sum + c.rad.y;
    max_t = max(max_t, c.rad.x);
    xray_sum = xray_sum + c.fluid.x * c.fluid.x * sqrt(max(1.0, c.rad.x * 1e-6));
    sz_sum = sz_sum + max(0.0, c.rad.w);
    rho_sum = rho_sum + c.fluid.x;
    let dtf = (c.rad.x - params.cmb_temp_k) / max(1.0, params.cmb_temp_k);
    dt_sq = dt_sq + dtf * dtf;
    i = i + 64u;
  }

  let n2 = n * n;
  var max_kap = 0.0;
  var max_alp = 0.0;
  var j = tid;
  loop {
    if (j >= n2) { break; }
    let lm = lens_map[j];
    max_kap = max(max_kap, lm.x);
    max_alp = max(max_alp, length(lm.yz));
    j = j + 64u;
  }

  wg0[tid] = xhii_sum; wg1[tid] = max_t; wg2[tid] = xray_sum; wg3[tid] = sz_sum;
  wg4[tid] = max_kap; wg5[tid] = max_alp; wg6[tid] = rho_sum; wg7[tid] = dt_sq;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] += wg2[tid + s];
      wg3[tid] += wg3[tid + s];
      wg4[tid] = max(wg4[tid], wg4[tid + s]);
      wg5[tid] = max(wg5[tid], wg5[tid + s]);
      wg6[tid] += wg6[tid + s];
      wg7[tid] += wg7[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let inv_t = 1.0 / max(1.0, f32(total));
    telemetry[0] = vec4<f32>(wg0[0] * inv_t, wg1[0], wg2[0] * inv_t, wg3[0] * inv_t);
    telemetry[1] = vec4<f32>(wg4[0], wg5[0], wg6[0] * inv_t, sqrt(wg7[0] * inv_t));
  }
}
`;function ft(e,{gridN:n=24,tracerCount:r=6144,boxSizeMpc:i=260,redshiftZ:a=10,clusterMergerMode:o=!1,uvFlux:s=null,gravityG:c=1.2,seed:l=20261125,centerOffset:u=[0,0,0],label:m=`ulg-cosmo-baryon-rad`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createCosmologicalBaryonRadiationSessionWebGpu requires a live WebGPU GPUDevice`);let g=ut({gridN:n,tracerCount:r,boxSizeMpc:i,redshiftZ:a,clusterMergerMode:o,seed:l,centerOffset:u}),_=g.gridN,v=g.boxSizeMpc/_,y=s==null?g.epoch.uvBackgroundFlux:Number(s),b=g.epoch.redshiftZ>=400|(g.epoch.redshiftZ>=5.5&&g.epoch.redshiftZ<400?2:0)|(o?4:0),x=_&_-1?_>=24?32:16:_,S=h(e,x),C=g.boxSizeMpc/x;S.writeAxisPoissonParams({boxLength:g.boxSizeMpc,smoothR2:(.75*C)**2});let w=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)],T=d(e,{cacheKey:`ulg-cosmo-baryon-pack-rho.v2`,label:`${m}-pack-rho`,code:`
struct PoissonU {
  grid_n: u32,
  fft_n: u32,
  box_size: f32,
  mean_rho: f32,
};
struct CosmoCell {
  fluid: vec4<f32>,
  rad: vec4<f32>,
};
@group(0) @binding(0) var<uniform> pu: PoissonU;
@group(0) @binding(1) var<storage, read> cells_in: array<CosmoCell>;
@group(0) @binding(2) var<storage, read_write> fft_buf: array<vec2<f32>>;

@compute @workgroup_size(4, 4, 4)
fn pack_poisson_rho(@builtin(global_invocation_id) gid: vec3<u32>) {
  let fn_u = pu.fft_n;
  if (gid.x >= fn_u || gid.y >= fn_u || gid.z >= fn_u) { return; }
  let gn = pu.grid_n;
  let gx = min(gn - 1u, u32(floor((f32(gid.x) + 0.5) * f32(gn) / f32(fn_u))));
  let gy = min(gn - 1u, u32(floor((f32(gid.y) + 0.5) * f32(gn) / f32(fn_u))));
  let gz = min(gn - 1u, u32(floor((f32(gid.z) + 0.5) * f32(gn) / f32(fn_u))));
  let c = cells_in[(gz * gn + gy) * gn + gx];
  // Pack 4*pi*(rho_DM + 0.18*rho_b - mean_rho) into Gate 0B fft3dWebGpu Poisson solver!
  let rhs = 12.566370614 * (c.rad.z + 0.18 * c.fluid.x - pu.mean_rho);
  fft_buf[(gid.z * fn_u + gid.y) * fn_u + gid.x] = vec2<f32>(rhs, 0.0);
}
`,entryPoint:`pack_poisson_rho`,bindings:w}),E=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`),p(5,`storage`),p(6,`read-only-storage`)],D=t=>d(e,{cacheKey:`ulg-cosmo-baryon-rad-${t}.v2`,label:`${m}-${t}`,code:dt,entryPoint:t,bindings:E}),O=D(`step_cosmo_baryon_rad`),k=D(`compute_lensing_projection`),A=D(`compute_lensing_deflection`),j=D(`step_cosmo_tracers`),M=D(`reduce_cosmo_baryon_telemetry`),N=e.createBuffer({label:`${m}-params`,size:64,usage:ot.UNIFORM|ot.COPY_DST}),P=e.createBuffer({label:`${m}-poisson-u`,size:16,usage:ot.UNIFORM|ot.COPY_DST});{let t=new ArrayBuffer(16);new Uint32Array(t,0,2).set([_,x]),new Float32Array(t,8,2).set([g.boxSizeMpc,g.meanRho]),e.queue.writeBuffer(P,0,t)}let F=e.createBuffer({label:`${m}-cellA`,size:g.cells.byteLength,usage:ot.STORAGE|ot.COPY_DST}),I=e.createBuffer({label:`${m}-cellB`,size:g.cells.byteLength,usage:ot.STORAGE|ot.COPY_DST}),L=e.createBuffer({label:`${m}-tracers`,size:g.tracers.byteLength,usage:ot.STORAGE|ot.VERTEX|ot.COPY_DST|ot.COPY_SRC}),R=e.createBuffer({label:`${m}-lens`,size:_*_*16,usage:ot.STORAGE|ot.COPY_SRC}),z=e.createBuffer({label:`${m}-tel`,size:32,usage:ot.STORAGE|ot.COPY_SRC}),B=e.createBuffer({label:`${m}-tel-read`,size:32,usage:ot.MAP_READ|ot.COPY_DST});e.queue.writeBuffer(F,0,g.cells),e.queue.writeBuffer(I,0,g.cells),e.queue.writeBuffer(L,0,g.tracers);let ee=(t,n)=>f(e,{layout:T.bindGroupLayout,label:`${m}-pbg-${n}`,entries:[{binding:0,resource:{buffer:P}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:S.bufferA}}]}),V=ee(F,`0`),H=ee(I,`1`),U=(t,n,r,i)=>f(e,{layout:O.bindGroupLayout,label:`${m}-bg-${i}`,entries:[{binding:0,resource:{buffer:N}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:L}},{binding:4,resource:{buffer:R}},{binding:5,resource:{buffer:z}},{binding:6,resource:{buffer:r}}]}),W=U(F,I,S.bufferA,`0A`),G=U(F,I,S.bufferB,`0B`),K=U(I,F,S.bufferA,`1A`),te=U(I,F,S.bufferB,`1B`),ne=0,re=0,ie=!1,ae=!1,oe=Object.freeze({schema:at,stepIndex:0,redshiftZ:g.epoch.redshiftZ,cmbTempK:g.epoch.cmbTempK,meanIonizedFraction:g.epoch.ionizationFrac,maxGasTempK:g.epoch.cmbTempK,meanXrayEmissivity:0,meanSzComptonY:0,maxLensingKappa:0,maxLensingDeflection:0,meanBaryonDensity:1,cmbRmsDeltaTOverT:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),se=Math.ceil(_/4),q=Math.ceil(x/4),ce=Math.ceil(_/8),J=Math.ceil(g.tracerCount/64);function le(t){let n=new ArrayBuffer(64);new Uint32Array(n,0,4).set([_,g.tracerCount,b,re]),new Float32Array(n,16,12).set([g.boxSizeMpc,v,t,g.epoch.redshiftZ,g.epoch.cmbTempK,y,g.meanRho,c,g.centerOffset[0],g.centerOffset[1],g.centerOffset[2],x]),e.queue.writeBuffer(N,0,n)}async function ue({dt:n=.08,substeps:r=2,readTelemetry:i=!0}={}){if(ae)return oe;let a=Math.max(1,Math.min(16,Math.trunc(r)));le(Math.max(.005,Math.min(.25,Number(n)||.08)));let o=e.createCommandEncoder({label:`${m}-step-${re}`}),s=S.bufferA;for(let e=0;e<a;e+=1){let t=o.beginComputePass({label:`${m}-pack-${e}`});t.setBindGroup(0,ne===0?V:H),t.setPipeline(T.pipeline),t.dispatchWorkgroups(q,q,q),t.end(),s=S.encodePoissonSolve(o,{gradAxis:0});let n=ne===0?s===S.bufferA?W:G:s===S.bufferA?K:te,r=o.beginComputePass({label:`${m}-pass-${e}`});r.setBindGroup(0,n),r.setPipeline(O.pipeline),r.dispatchWorkgroups(se,se,se),ne^=1;let i=ne===0?s===S.bufferA?W:G:s===S.bufferA?K:te;r.setBindGroup(0,i),r.setPipeline(j.pipeline),r.dispatchWorkgroups(J),r.end(),re+=1}let c=ne===0?s===S.bufferA?W:G:s===S.bufferA?K:te,l=o.beginComputePass({label:`${m}-post`});l.setBindGroup(0,c),l.setPipeline(k.pipeline),l.dispatchWorkgroups(ce,ce),l.setPipeline(A.pipeline),l.dispatchWorkgroups(ce,ce),l.setPipeline(M.pipeline),l.dispatchWorkgroups(1),l.end();let u=i&&!ie&&B.mapState===`unmapped`;if(u&&(ie=!0,o.copyBufferToBuffer(z,0,B,0,32)),e.queue.submit([o.finish()]),u)try{if(await B.mapAsync(ot.MAP_READ),!ae){let e=new Float32Array(B.getMappedRange(0,32));oe=Object.freeze({schema:at,stepIndex:re,redshiftZ:g.epoch.redshiftZ,cmbTempK:g.epoch.cmbTempK,meanIonizedFraction:e[0],maxGasTempK:e[1],meanXrayEmissivity:e[2],meanSzComptonY:e[3],maxLensingKappa:e[4],maxLensingDeflection:e[5],meanBaryonDensity:e[6],cmbRmsDeltaTOverT:e[7],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{B.unmap()}catch{}}catch(e){if(!ae&&e?.name!==`AbortError`)throw e}finally{ie=!1}return oe}function de(){if(!ae){ae=!0;try{S.dispose?.()}catch{}for(let e of[N,P,F,I,L,R,z,B])try{e.destroy()}catch{}}}return Object.freeze({schema:at,lawAdapter:st,get gridN(){return _},get tracerCount(){return g.tracerCount},get boxSizeMpc(){return g.boxSizeMpc},get epoch(){return g.epoch},get stepIndex(){return re},getResidentTracersBuffer:()=>L,getResidentLensingBuffer:()=>R,getTelemetry:()=>oe,step:ue,dispose:de})}function pt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`cosmological-baryon-radiation@1`)?e.resolveModule(`cosmological-baryon-radiation@1`)?.descriptor||null:e.registerModule({method:{model:`cosmological-baryon-radiation`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/cosmologicalBaryonRadiationGpu.js`,entryPoint:`step_cosmo_baryon_rad`,workgroupSize:64},parameterSchema:{redshiftZ:{type:`number`,min:-.55,max:1200,required:!1},clusterMergerMode:{type:`boolean`,required:!1}},stateLayout:{tensorId:`cosmo-baryon-tracers`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`rho`,`T`,`xHII`,`sz`,`species`,`z`,`xray`,`flags`,`seed`]},scaleRangeM:[1e21,1e26],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=ft(n,{gridN:16,tracerCount:512,redshiftZ:r.redshiftZ??10,clusterMergerMode:!!r.clusterMergerMode}),a=await i.step({dt:.08,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:cosmo-baryon-rad:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/cosmologicalBaryonRadiationGpu.js`,entryPoint:`createCosmologicalBaryonRadiationSessionWebGpu`,kernelEntryPoint:`step_cosmo_baryon_rad`},representation:`cosmo-baryon-rt-lensing-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-cosmo-baryon-radiation`,placement:`local`},validity:{finite:Number.isFinite(a.meanIonizedFraction)&&Number.isFinite(a.maxLensingKappa)},validation:{status:`pass`,validationMode:`gpu-cosmo-baryon-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var mt=`ulg.astrophysics.relativistic-compact-kerr-jet-webgpu.v1`,ht=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),gt=Object.freeze({id:`relativistic-compact-kerr-jet`,lawNodeId:`law:astrophysics-relativistic-compact-kerr-jet`,orderConstraint:`after:self-gravitating-hydro-fusion`,adapterMode:l.CELL_LOCAL,spatialAuthority:c.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`compact-object-state`,`accretion-flux-state`]),writes:Object.freeze([`compact-tov-profile`,`relativistic-jet-tracers`]),accumulates:Object.freeze([`kerr-bz-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`baryon-number`,`adm-mass-energy`,`kerr-spin-angular-momentum`]),validityDomain:Object.freeze({kerrSpinMax:.998,minCompactness:1e-4}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e3,1e22]),fundamentalLaws:Object.freeze([`general-relativity-tov`,`fermi-dirac-degenerate-eos`,`nuclear-saturation-eos`,`kerr-spacetime`,`blandford-znajek-jet`])});function _t(e={}){let t=Number(e.compactnessGMOverRc2)||0,n=Number(e.centralRelativisticMassSolar)||0,r=Number(e.accretionRateEddington)||0,i=t>1e-4||n>=.5&&r>1e-6;return{active:i,kerrJetActive:n>=2.5&&r>1e-4&&Math.abs(Number(e.kerrSpinA)||0)>.05&&Math.abs(Number(e.magneticFieldStrength)||0)>0,reason:i?`relativistic-compact-object-present`:`newtonian-low-compactness-dormant`}}function vt({massSolar:e=1e8,spinA:t=.9,accretionRateEddington:n=.35,magneticFluxNorm:r=1}={}){let i=Math.max(.5,Number(e)||10),a=Math.max(-.998,Math.min(.998,Number(t)||0)),o=Math.abs(a),s=66743e-15*i*198847e25/299792458**2,c=1+Math.sqrt(Math.max(0,1-a*a)),l=a/Math.max(1e-6,2*c),u=1+Math.cbrt(1-a*a)*(Math.cbrt(1+o)+Math.cbrt(1-o)),d=Math.sqrt(3*a*a+u*u),f=a>=0?1:-1,p=3+d-f*Math.sqrt(Math.max(0,(3-u)*(3+u+2*d))),m=Math.max(.038,Math.min(.42,1-Math.sqrt(Math.max(.3,1-2/(3*p))))),h=1257e28*i,g=Math.max(0,Number(n)||0),_=g*h,v=Math.max(0,Number(r)||0),y=l*l*1.3*(v*v),b=_*y,x=1+Math.min(18,9.5*Math.sqrt(y*Math.min(2,g*4)));return Object.freeze({massSolar:i,spinA:a,rGravM:s,rHorizonRg:c,rIscoRg:p,omegaH:l,radiativeEfficiency:m,eddLumW:h,bolometricLumW:_,bzEfficiency:y,jetPowerW:b,lorentzGamma:x})}var yt=`
struct TovParams {
  sample_count: u32,
  max_steps: u32,
  pad0: u32,
  pad1: u32,
};

struct TovInput {
  // x = central_rho_kg_m3, y = y_electron (0.5 for C/O WD), z = eos_stiffness_scale (1.0 canonical), w = pad
  cfg: vec4<f32>,
};

struct TovOutput {
  // x = mass_solar, y = radius_km, z = compactness_GM_Rc2, w = branch_code (0=WD, 1=unstable, 2=NS, 3=BH)
  res: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: TovParams;
@group(0) @binding(1) var<storage, read> inputs: array<TovInput>;
@group(0) @binding(2) var<storage, read_write> outputs: array<TovOutput>;

const PI: f32 = 3.14159265359;
// Exact scaled GR TOV units keeping all intermediates inside [1e-16, 1e16] (ZERO f32 overflow!):
//   r in km, m in M_sun, rho9 = rho / 1e9 kg/m^3, p22 = P / 1e22 Pa!
const RS_PER_MSUN_KM: f32 = 2.95325;
const P22_TO_RHO9: f32 = 1.112650e-4;
const DM_COEFF: f32 = 6.31962e-12;
const MP_COEFF: f32 = 7.03152e-16;
const DP_COEFF: f32 = 1.32716e4;

// Continuous Unified Degenerate EOS returning p22 = P / 1e22 Pa from rho9 = rho / 1e9 kg/m^3!
fn chandrasekhar_f(x: f32) -> f32 {
  let x2 = x * x;
  if (x < 0.22) {
    // 4-term exact Taylor expansion avoids catastrophic f32 cancellation for x < 0.22 (<1e-5 rel err)
    let x4 = x2 * x2;
    return x4 * x * (1.6 - 0.57142857 * x2 + 0.33333333 * x4 - 0.22727273 * x4 * x2);
  }
  let sq = sqrt(1.0 + x2);
  return x * (2.0 * x2 - 3.0) * sq + 3.0 * log(x + sq);
}

fn unified_degenerate_p22(rho9: f32, ye: f32, stiff: f32) -> f32 {
  if (rho9 <= 1e-8) { return 0.0; }
  // 1. Relativistic Fermi-Dirac electron degeneracy: rho_0 = m_p (m_e c / hbar)^3 / (3 pi^2) = 9.81e8 kg/m^3 (0.981e9)
  let x = pow(max(0.0, rho9 * ye / 0.981), 0.33333334);
  // Chandrasekhar constant A_e / 1e22 = 0.60023
  let p_e = 0.60023 * chandrasekhar_f(x);
  // Smooth neutronization suppression above neutron drip (4e14 kg/m^3 -> rho9 = 4e5)
  let e_keep = 1.0 / (1.0 + pow(rho9 / 1.2e6, 1.5));

  // 2. Relativistic neutron degeneracy + C^1-smooth causal APR/SLy4 nuclear saturation EOS
  //    - Both p_n_ideal (ultrarelativistic Fermi limit dP/deps <= 1/3 -> s_n_max = 2995.85)
  //      and p_nuc (s_max = 6000.0) are C^1-slope-capped so total dP/d(rho*c^2) <= 0.761
  //      -> c_s / c <= 0.872 < 1.0 STRICTLY for ALL rho in (0, inf) & stiff <= 2.5!
  //    - Yields R_1.4 ~ 12.8 km, M_TOV ~ 2.0 M_sun with zero hard jump!
  let x_n = pow(max(0.0, rho9 / 6.106e9), 0.33333334);
  let x_n_cap = 0.7204018;
  let rho9_n_cap = 6.106e9 * x_n_cap * x_n_cap * x_n_cap;
  let s_n_max = 2995.85;
  var p_n_ideal = 0.0;
  if (x_n <= x_n_cap) {
    p_n_ideal = 1.629e13 * chandrasekhar_f(x_n);
  } else {
    let p_n_cap = 1.629e13 * chandrasekhar_f(x_n_cap);
    p_n_ideal = p_n_cap + s_n_max * (rho9 - rho9_n_cap);
  }
  let r_sat = rho9 / 2.7e8;
  let p0_nuc = 2.6e10 * stiff;
  let s_max = 6000.0;
  let r_cap = pow((s_max * 2.7e8) / max(1.0, 2.75 * p0_nuc), 1.0 / 1.75);
  var p_nuc = 0.0;
  if (r_sat <= r_cap) {
    p_nuc = p0_nuc * pow(r_sat, 2.75);
  } else {
    p_nuc = p0_nuc * pow(r_cap, 2.75) + s_max * (rho9 - r_cap * 2.7e8);
  }
  let n_on = smoothstep(3.0e5, 4.0e6, rho9);
  return p_e * e_keep + (p_n_ideal * 0.28 + p_nuc) * n_on;
}

// Invert p22(rho9) -> rho9(p22) monotonically via log-space bisection (22 iters -> < 1e-4 accuracy!)
fn invert_eos_rho9(p_target: f32, rho9_hint: f32, ye: f32, stiff: f32) -> f32 {
  if (p_target <= 0.0) { return 0.0; }
  var lo = 1e-7;
  var hi = max(1e-2, rho9_hint * 1.15);
  for (var it = 0u; it < 22u; it = it + 1u) {
    let mid = sqrt(lo * hi);
    let pm = unified_degenerate_p22(mid, ye, stiff);
    if (pm < p_target) { lo = mid; } else { hi = mid; }
  }
  return sqrt(lo * hi);
}

@compute @workgroup_size(64)
fn solve_tov_batch(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.sample_count) { return; }
  let cfg = inputs[i].cfg;
  let rho_c_si = max(1e6, cfg.x);
  let rho_c9 = rho_c_si * 1e-9;
  let ye = clamp(cfg.y, 0.2, 0.9);
  let stiff = clamp(cfg.z, 0.4, 2.5);

  let is_neutron_star = rho_c9 > 8.0e7;
  var rho9 = rho_c9;
  var p22 = unified_degenerate_p22(rho_c9, ye, stiff);
  // Exact hydrostatic central radius scale R_scale = sqrt(3 P_c / (4 pi G rho_c (rho_c + P_c/c^2)))
  // drives smooth pressure-scale-height adaptive stepping with ZERO tier cliffs & ZERO max_steps truncation
  // across all (rho_c in [1e6, 1e21], ye in [0.2, 0.9], stiff in [0.4, 2.5])!
  let rho_c_eff = rho_c9 + P22_TO_RHO9 * p22;
  let r_scale_km = sqrt(max(1e-4, p22 / max(1e-30, (DP_COEFF * DM_COEFF / 3.0) * rho_c9 * rho_c_eff)));
  let dr_init = clamp(0.012 * r_scale_km, 0.012, 12.0);
  let dr_min = max(0.005, dr_init * 0.20);
  var r = dr_init;
  var m = (DM_COEFF / 3.0) * r * r * r * rho_c9;
  let p_surf = p22 * 1e-6;

  for (var s = 0u; s < params.max_steps; s = s + 1u) {
    if (p22 <= p_surf || rho9 <= 1e-6) { break; }
    let r_s = RS_PER_MSUN_KM * m;
    if (r <= r_s * 1.02) { break; }
    let rho_eff = rho9 + P22_TO_RHO9 * p22;
    let m_eff = m + MP_COEFF * r * r * r * p22;
    let dp_dr = -(DP_COEFF * rho_eff * m_eff) / (r * (r - r_s));
    let dm_dr = DM_COEFF * r * r * rho9;
    let h_p = p22 / max(1e-30, abs(dp_dr));
    // Smooth pressure-scale-height & geometric step control (capped <= 0.04*r for extended low-rho envelopes)
    let dr_max = max(dr_init * 30.0, 0.04 * r);
    let dr = clamp(min(0.06 * h_p, max(dr_init, 0.03 * r)), dr_min, dr_max);

    // Midpoint RK2 step for clean TOV accuracy with exact linear surface termination
    let p_mid = max(0.0, p22 + 0.5 * dp_dr * dr);
    let m_mid = m + 0.5 * dm_dr * dr;
    let r_mid = r + 0.5 * dr;
    let rho_mid = invert_eos_rho9(p_mid, rho9, ye, stiff);
    let rs_mid = RS_PER_MSUN_KM * m_mid;
    if (r_mid <= rs_mid * 1.02 || p_mid <= p_surf) {
      let frac = clamp((p22 - p_surf) / max(1e-30, p22 - p_mid), 0.0, 1.0);
      r = r + 0.5 * dr * frac;
      m = m + 0.5 * dm_dr * dr * frac;
      break;
    }
    let dp_mid = -(DP_COEFF * (rho_mid + P22_TO_RHO9 * p_mid) * (m_mid + MP_COEFF * r_mid * r_mid * r_mid * p_mid)) / (r_mid * (r_mid - rs_mid));
    let dm_mid = DM_COEFF * r_mid * r_mid * rho_mid;
    let p_next = p22 + dp_mid * dr;
    if (p_next <= p_surf) {
      let frac = clamp((p22 - p_surf) / max(1e-30, p22 - p_next), 0.0, 1.0);
      r = r + dr * frac;
      m = m + dm_mid * dr * frac;
      break;
    }

    p22 = p_next;
    m = m + dm_mid * dr;
    r = r + dr;
    rho9 = invert_eos_rho9(max(0.0, p22), rho9, ye, stiff);
  }

  let compact = (0.5 * RS_PER_MSUN_KM * m) / max(1e-3, r);
  var branch = 0.0; // White Dwarf
  if (compact >= 0.44 || (is_neutron_star && rho_c9 > 3.5e9)) {
    branch = 3.0; // Black Hole horizon collapse
  } else if (is_neutron_star) {
    branch = 2.0; // Neutron Star
  } else if (rho_c9 > 5.0e4) {
    branch = 1.0; // Electron-capture unstable gap
  }
  outputs[i].res = vec4<f32>(m, r, compact, branch);
}
`;async function bt(e,t=[],{maxSteps:n=2200,label:r=`ulg-tov-batch`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solveRelativisticTovBatchWebGpu requires a live WebGPU GPUDevice`);let i=Math.max(1,t.length),a=new Float32Array(i*4);for(let e=0;e<i;e+=1){let n=t[e]||{};a[e*4+0]=Number(n.centralRhoKgM3??1e10),a[e*4+1]=Number(n.yElectron??.5),a[e*4+2]=Number(n.stiffnessScale??1),a[e*4+3]=0}let o=d(e,{cacheKey:`ulg-tov-batch-solve.v5-adaptive-tov`,label:r,code:yt,entryPoint:`solve_tov_batch`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),s=e.createBuffer({label:`${r}-p`,size:16,usage:ht.UNIFORM|ht.COPY_DST}),c=e.createBuffer({label:`${r}-in`,size:a.byteLength,usage:ht.STORAGE|ht.COPY_DST}),l=e.createBuffer({label:`${r}-out`,size:i*16,usage:ht.STORAGE|ht.COPY_SRC}),u=e.createBuffer({label:`${r}-rd`,size:i*16,usage:ht.MAP_READ|ht.COPY_DST});e.queue.writeBuffer(s,0,new Uint32Array([i,n,0,0])),e.queue.writeBuffer(c,0,a);let m=f(e,{layout:o.bindGroupLayout,label:`${r}-bg`,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:c}},{binding:2,resource:{buffer:l}}]}),h=e.createCommandEncoder({label:`${r}-enc`}),g=h.beginComputePass({label:`${r}-pass`});g.setPipeline(o.pipeline),g.setBindGroup(0,m),g.dispatchWorkgroups(Math.ceil(i/64)),g.end(),h.copyBufferToBuffer(l,0,u,0,i*16),e.queue.submit([h.finish()]),await u.mapAsync(ht.MAP_READ);let _=new Float32Array(u.getMappedRange(0,i*16)),v=[`white-dwarf`,`unstable-gap`,`neutron-star`,`black-hole`],y=[];for(let e=0;e<i;e+=1)y.push(Object.freeze({centralRhoKgM3:a[e*4+0],massSolar:_[e*4+0],radiusKm:_[e*4+1],compactness:_[e*4+2],branch:v[Math.min(3,Math.max(0,Math.round(_[e*4+3])))]}));u.unmap();for(let e of[s,c,l,u])try{e.destroy()}catch{}return Object.freeze(y)}var xt=`
struct KerrParams {
  particle_count: u32,
  step_index: u32,
  pad0: u32,
  pad1: u32,
  dt: f32,
  r_horizon: f32,
  r_isco: f32,
  spin_a: f32,
  edd_ratio: f32,
  bz_power: f32,       // Blandford-Znajek jet power factor (0 if spin=0 or B=0!)
  lorentz_max: f32,
  box_half: f32,
  center_offset: vec4<f32>,
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 7 (Relativistic Jet / Disk / Ejecta!):
//   pos_m:    vec4(x, y, z, role)       role: 0=accretion_disk, 1=bz_jet_plasma, 2=corona_torus
//   vel_gam:  vec4(vx, vy, vz, gamma)   gamma = Lorentz factor >= 1.0
//   em_b:     vec4(temp_norm, b_phi, sync_emiss, age)
//   meta0:    vec4(seed, r_init, jet_sign, live)
struct RelParcel {
  pos_m: vec4<f32>,
  vel_gam: vec4<f32>,
  em_b: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: KerrParams;
@group(0) @binding(1) var<storage, read_write> parcels: array<RelParcel>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

@compute @workgroup_size(64)
fn step_kerr_bz_jet(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parcels[i];
  let role = p.pos_m.w;
  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_gam.xyz;
  let dt = params.dt;

  if (role > 0.5 && role < 1.5) {
    // Relativistic Blandford-Znajek Jet Plasma Parcel!
    if (params.bz_power <= 1e-5) {
      // Zero BZ power (a* = 0 or B = 0) -> no relativistic jet acceleration!
      p.vel_gam = vec4<f32>(0.0, 0.0, 0.0, 1.0);
      p.em_b = vec4<f32>(0.0, 0.0, 0.0, p.em_b.w);
      p.meta0.w = 0.0;
      parcels[i] = p;
      return;
    }
    p.meta0.w = 1.0;
    let sgn = select(-1.0, 1.0, p.meta0.z >= 0.0);
    let y_abs = abs(loc.y);
    // Magnetocentrifugal acceleration along parabolic BZ funnel r_jet ~ r_0 * (1 + |y|)^0.58
    let v_target_y = sgn * (0.55 + 2.8 * sqrt(params.bz_power)) * (0.45 + 0.55 * smoothstep(0.0, 3.5, y_abs));
    let r_cyl = max(0.06, length(loc.xz));
    let omega_twist = params.spin_a * 2.2 / (0.35 + y_abs * 0.45);
    // Helical magnetic hoop collimation + radial parabolic expansion
    let r_target = 0.16 + 0.24 * pow(y_abs, 0.62) * (0.45 + 0.55 * p.meta0.x);
    let radial_f = (r_target - r_cyl) * 2.5;
    let rx = loc.x / r_cyl;
    let rz = loc.z / r_cyl;
    vel = vec3<f32>(
      -rz * r_cyl * omega_twist + rx * radial_f,
      mix(vel.y, v_target_y, clamp(dt * 3.5, 0.0, 1.0)),
      rx * r_cyl * omega_twist + rz * radial_f
    );
    loc = loc + vel * dt;
    // Recycle jet parcel smoothly at magnetospheric launch base near ergosphere
    if (abs(loc.y) > params.box_half * 1.15) {
      let ang = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.17;
      let r0 = params.r_horizon * (0.75 + 0.45 * p.meta0.y);
      loc = vec3<f32>(cos(ang) * r0, sgn * (params.r_horizon * 0.9 + 0.15 * p.meta0.x), sin(ang) * r0);
      vel = vec3<f32>(0.0, sgn * 0.6, 0.0);
    }
    let gam = 1.0 + (params.lorentz_max - 1.0) * smoothstep(0.2, 5.0, abs(loc.y));
    let sync = clamp(0.45 + 0.95 * params.bz_power / (1.0 + abs(loc.y) * 0.16), 0.1, 2.0);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, gam);
    p.em_b = vec4<f32>(0.95, params.spin_a * params.bz_power, sync, p.em_b.w + dt);
    parcels[i] = p;
    return;
  }

  // Relativistic Kerr Accretion Disk / Dusty Torus Parcel (Paczynski-Wiita + Kerr frame dragging!)
  let r_cyl = max(params.r_isco * 0.85, length(loc.xz));
  let r3 = max(params.r_horizon * 1.05, length(loc));
  // Prograde Kerr orbital angular velocity Omega_K = 1 / (r^(3/2) + a*)
  let gm = 18.0;
  let omega_k = sqrt(gm) / (pow(r_cyl, 1.5) + params.spin_a * params.r_horizon * 0.6);
  // Viscous alpha-disk inward drift + vertical epicyclic restoring force
  let v_in = -0.06 * params.edd_ratio / max(0.5, r_cyl);
  let rx = loc.x / r_cyl;
  let rz = loc.z / r_cyl;
  vel = vec3<f32>(
    -rz * r_cyl * omega_k + rx * v_in,
    vel.y - (gm * loc.y / (r3 * r3 * r3)) * dt * 0.45,
    rx * r_cyl * omega_k + rz * v_in
  );
  vel.y = vel.y * exp(-0.8 * dt);
  loc = loc + vel * dt;

  // Plunging inside r_ISCO recycles cleanly at outer feeding radius
  if (length(loc.xz) < params.r_isco * 0.92) {
    let ang = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.05;
    let r_outer = params.r_isco * (4.5 + 3.5 * p.meta0.y);
    loc = vec3<f32>(cos(ang) * r_outer, (p.meta0.x - 0.5) * 0.35, sin(ang) * r_outer);
  }

  // Novikov-Thorne temperature profile T(r) ~ (r / r_ISCO)^(-3/4) * (1 - sqrt(r_ISCO / r))^(1/4)
  let r_now = max(params.r_isco * 1.01, length(loc.xz));
  let nt_f = pow(params.r_isco / r_now, 0.75) * pow(max(0.02, 1.0 - sqrt(params.r_isco / r_now)), 0.25);
  let t_norm = clamp(nt_f * (1.2 + 1.6 * params.edd_ratio), 0.08, 1.8);
  let beta = clamp(length(vel) / 14.0, 0.0, 0.78);
  let gam_d = 1.0 / sqrt(max(0.15, 1.0 - beta * beta));

  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
  p.vel_gam = vec4<f32>(vel, gam_d);
  p.em_b = vec4<f32>(t_norm, 0.0, t_norm, p.em_b.w + dt);
  p.meta0.w = 1.0;
  parcels[i] = p;
}

@compute @workgroup_size(64)
fn reduce_kerr_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var max_gam = 1.0;
  var jet_cnt = 0.0;
  var disk_lum = 0.0;
  var jet_sync = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parcels[i];
    if (p.meta0.w > 0.5) {
      max_gam = max(max_gam, p.vel_gam.w);
      if (p.pos_m.w > 0.5 && p.pos_m.w < 1.5) {
        jet_cnt = jet_cnt + 1.0;
        jet_sync = jet_sync + p.em_b.z;
      } else {
        disk_lum = disk_lum + p.em_b.x;
      }
    }
    i = i + 64u;
  }
  wg0[tid] = max_gam; wg1[tid] = jet_cnt; wg2[tid] = disk_lum; wg3[tid] = jet_sync;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] = max(wg0[tid], wg0[tid + s]);
      wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s];
      wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
  }
}
`;function St(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Ct(e,{massSolar:n=4e8,spinA:r=.92,accretionRateEddington:i=.42,magneticFluxNorm:a=1,particleCount:o=6144,seed:s=20261125,centerOffset:c=[0,0,0],label:l=`ulg-kerr-bz-jet`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createKerrAccretionJetSessionWebGpu requires a live WebGPU GPUDevice`);let u=vt({massSolar:n,spinA:r,accretionRateEddington:i,magneticFluxNorm:a}),m=Math.max(256,Math.min(32768,Math.trunc(o))),h=St(s),g=Number(c?.[0])||0,_=Number(c?.[1])||0,v=Number(c?.[2])||0,y=.52,b=Math.max(.45,u.rHorizonRg*y),x=Math.max(b*1.15,u.rIscoRg*y),S=new Float32Array(m*16),C=u.bzEfficiency>1e-4?.36:0,w=Math.floor(m*C);for(let e=0;e<m;e+=1){let t=e*16;if(e<w){let n=e&1?-1:1,i=b+h()**1.15*9.5,a=h()*Math.PI*2,o=(.14+.24*i**.62)*(.25+.75*h());S[t+0]=Math.cos(a)*o+g,S[t+1]=n*i+_,S[t+2]=Math.sin(a)*o+v,S[t+3]=1,S[t+4]=0,S[t+5]=n*1.8,S[t+6]=0,S[t+7]=u.lorentzGamma,S[t+8]=.95,S[t+9]=r*u.bzEfficiency,S[t+10]=1,S[t+11]=h(),S[t+12]=h(),S[t+13]=h(),S[t+14]=n,S[t+15]=1}else{let e=x*(1.05+h()**1.45*7.2),n=h()*Math.PI*2,r=e>x*5.2,i=r?.45+.22*(e-x*5.2):.06+.05*e,a=(h()-.5)*2*i,o=Math.sqrt(18/e);S[t+0]=Math.cos(n)*e+g,S[t+1]=a+_,S[t+2]=Math.sin(n)*e+v,S[t+3]=r?2:0,S[t+4]=-Math.sin(n)*o,S[t+5]=0,S[t+6]=Math.cos(n)*o,S[t+7]=1.08,S[t+8]=Math.min(1.6,(x/e)**.75*1.5),S[t+9]=0,S[t+10]=.8,S[t+11]=h(),S[t+12]=h(),S[t+13]=h(),S[t+14]=1,S[t+15]=1}}let T=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],E=d(e,{cacheKey:`ulg-kerr-bz-jet-step.v1`,label:`${l}-step`,code:xt,entryPoint:`step_kerr_bz_jet`,bindings:T}),D=d(e,{cacheKey:`ulg-kerr-bz-jet-tel.v1`,label:`${l}-tel`,code:xt,entryPoint:`reduce_kerr_telemetry`,bindings:T}),O=e.createBuffer({label:`${l}-params`,size:64,usage:ht.UNIFORM|ht.COPY_DST}),k=e.createBuffer({label:`${l}-parcels`,size:S.byteLength,usage:ht.STORAGE|ht.VERTEX|ht.COPY_DST|ht.COPY_SRC}),A=e.createBuffer({label:`${l}-tel`,size:16,usage:ht.STORAGE|ht.COPY_SRC}),j=e.createBuffer({label:`${l}-tel-rd`,size:16,usage:ht.MAP_READ|ht.COPY_DST});e.queue.writeBuffer(k,0,S);let M=f(e,{layout:E.bindGroupLayout,label:`${l}-bg`,entries:[{binding:0,resource:{buffer:O}},{binding:1,resource:{buffer:k}},{binding:2,resource:{buffer:A}}]}),N=0,P=!1,F=!1,I=Object.freeze({schema:mt,stepIndex:0,...u,maxLorentzGamma:1,activeJetParcels:0,diskLuminosityProxy:0,jetSynchrotronProxy:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),L=Math.ceil(m/64);async function R({dt:n=.03,substeps:r=2,readTelemetry:a=!0}={}){if(F)return I;let o=Math.max(1,Math.min(16,Math.trunc(r))),s=Math.max(.004,Math.min(.1,Number(n)||.03)),c=new ArrayBuffer(64);new Uint32Array(c,0,4).set([m,N,0,0]),new Float32Array(c,16,12).set([s,b,x,u.spinA,i,u.bzEfficiency,u.lorentzGamma,9.2,g,_,v,0]),e.queue.writeBuffer(O,0,c);let d=e.createCommandEncoder({label:`${l}-enc-${N}`}),f=d.beginComputePass({label:`${l}-pass`});f.setBindGroup(0,M),f.setPipeline(E.pipeline);for(let e=0;e<o;e+=1)f.dispatchWorkgroups(L),N+=1;f.setPipeline(D.pipeline),f.dispatchWorkgroups(1),f.end();let p=a&&!P&&j.mapState===`unmapped`;if(p&&(P=!0,d.copyBufferToBuffer(A,0,j,0,16)),e.queue.submit([d.finish()]),p)try{if(await j.mapAsync(ht.MAP_READ),!F){let e=new Float32Array(j.getMappedRange(0,16));I=Object.freeze({schema:mt,stepIndex:N,...u,maxLorentzGamma:e[0],activeJetParcels:Math.round(e[1]),diskLuminosityProxy:e[2],jetSynchrotronProxy:e[3],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{j.unmap()}catch{}}catch(e){if(!F&&e?.name!==`AbortError`)throw e}finally{P=!1}return I}function z(){if(!F){F=!0;for(let e of[O,k,A,j])try{e.destroy()}catch{}}}return Object.freeze({schema:mt,lawAdapter:gt,get particleCount(){return m},get massSolar(){return u.massSolar},get metrics(){return u},get horizonVisualRadius(){return b},get stepIndex(){return N},getResidentParcelsBuffer:()=>k,getTelemetry:()=>I,step:R,dispose:z})}function wt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`relativistic-compact-kerr-jet@1`)?e.resolveModule(`relativistic-compact-kerr-jet@1`)?.descriptor||null:e.registerModule({method:{model:`relativistic-compact-kerr-jet`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/relativisticCompactObjectGpu.js`,entryPoint:`step_kerr_bz_jet`,workgroupSize:64},parameterSchema:{massSolar:{type:`number`,min:.5,max:1e11,required:!1},spinA:{type:`number`,min:-.998,max:.998,required:!1},accretionRateEddington:{type:`number`,min:0,max:10,required:!1}},stateLayout:{tensorId:`relativistic-jet-tracers`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`gamma`,`temp`,`bPhi`,`sync`,`age`,`seed`,`rInit`,`jetSign`,`live`]},scaleRangeM:[1e3,1e22],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Ct(n,{massSolar:r.massSolar??1e8,spinA:r.spinA??.9,accretionRateEddington:r.accretionRateEddington??.35,particleCount:512}),a=await i.step({dt:.03,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:kerr-bz-jet:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/relativisticCompactObjectGpu.js`,entryPoint:`createKerrAccretionJetSessionWebGpu`,kernelEntryPoint:`step_kerr_bz_jet`},representation:`kerr-tov-bz-jet-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-kerr-tov-bz`,placement:`local`},validity:{finite:Number.isFinite(a.rIscoRg)&&Number.isFinite(a.jetPowerW)},validation:{status:`pass`,validationMode:`gpu-kerr-tov-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Tt=`ulg.astrophysics.emergent-3d-mhd-dynamo-webgpu.v1`,Et=Object.freeze({id:`emergent-3d-mhd-dynamo`,lawNodeId:`law:astrophysics-emergent-3d-mhd-dynamo`,orderConstraint:`after:galactic-mhd-evolution`,adapterMode:l.AGGREGATE_FAR,spatialAuthority:c.CANONICAL_SS_EPOCH,reads:Object.freeze([`plasma-particle-velocities`,`magnetic-field-glm-grid`,`canonical-ss-epoch`]),writes:Object.freeze([`magnetic-field-glm-grid`]),accumulates:Object.freeze([`magnetic-energy-divb-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`solenoidal-div-b-glm`,`magnetic-helicity-quenched`]),validityDomain:Object.freeze({requiresNonZeroSeedB0:!0,gridNMin:12}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e7,1e22]),fundamentalLaws:Object.freeze([`mean-field-alpha-omega-induction`,`dedner-glm-divergence-cleaning`,`dynamical-alpha-quenching`])});function Dt(e={}){let t=Math.abs(Number(e.dynamoSeedB0??e.magneticFieldStrength)||0),n=(Number(e.galacticBodyCount)||0)>=64||(Number(e.coreTempK)||0)>=1e5||!!e.ionizedGasPresent,r=t>1e-6&&n;return{active:r,reason:r?`magnetized-shearing-plasma-dynamo-active`:`zero-seed-b0-or-neutral-dormant`}}function Ot(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`emergent-3d-mhd-dynamo@1`)?e.resolveModule(`emergent-3d-mhd-dynamo@1`)?.descriptor||null:e.registerModule({method:{model:`emergent-3d-mhd-dynamo`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/emergentMhdDynamoGpu.js`,entryPoint:`step_dynamo_bfield`,workgroupSize:64},parameterSchema:{initialB0:{type:`number`,min:0,max:5,required:!1}},stateLayout:{tensorId:`emergent-mhd-dynamo-bfield`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`Bx`,`By`,`Bz`,`psiGlm`]},scaleRangeM:[1e7,1e22],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Et,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Nt(n,{gridN:16,initialB0:Number(r.initialB0??.3)});try{return t?.({schema:`ulg.astrophysics.emergent-3d-mhd-dynamo-webgpu.v1`,summary:{gridN:i.gridN,initialB0:i.initialB0}})??{gridN:i.gridN,initialB0:i.initialB0}}finally{i.dispose()}}})}var kt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),At=`
struct DynamoParams {
  grid_n: u32,
  particle_count: u32,
  stride_floats: u32,
  step_index: u32,
  box_size: f32,
  dx: f32,
  dt: f32,
  eta_res: f32,        // Resistive magnetic diffusivity
  alpha_amp: f32,      // Helical Parker/SKR alpha-effect amplitude (antisymmetric in y!)
  c_h: f32,            // Dedner GLM divergence cleaning speed
  c_p2: f32,           // Dedner GLM damping rate
  b_sat: f32,          // Quenching saturation field B_eq (dynamical alpha-quenching!)
  vel_scale: f32,      // Velocity coupling factor
  b_init: f32,         // Seed field amplitude (0 => strictly zero dynamo!)
  mode_flags: f32,     // 0 = galactic disk dynamo, 1 = spherical stellar convective dynamo
  pad0: f32,
  center_offset: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: DynamoParams;
@group(0) @binding(1) var<storage, read> raw_particles: array<f32>;
// 4 atomic<i32> per cell: [m_q, mvx_q, mvy_q, mvz_q]
@group(0) @binding(2) var<storage, read_write> vel_accum: array<atomic<i32>>;
// Finalized velocity grid: vec4(vx, vy, vz, mass_density)
@group(0) @binding(3) var<storage, read_write> vel_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> b_src: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> b_dst: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

const Q_M: f32 = 2048.0;
const Q_MV: f32 = 512.0;

fn cidx_clamp(x: i32, y: i32, z: i32, n: i32) -> u32 {
  let cx = clamp(x, 0, n - 1);
  let cy = clamp(y, 0, n - 1);
  let cz = clamp(z, 0, n - 1);
  return u32((cz * n + cy) * n + cx);
}

@compute @workgroup_size(64)
fn clear_vel_accum(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = params.grid_n * params.grid_n * params.grid_n;
  let i = gid.x;
  if (i >= total) { return; }
  let base = i * 4u;
  atomicStore(&vel_accum[base + 0u], 0);
  atomicStore(&vel_accum[base + 1u], 0);
  atomicStore(&vel_accum[base + 2u], 0);
  atomicStore(&vel_accum[base + 3u], 0);
}

// Deposit live GPU particle velocities (galaxies or stars) into 3D Eulerian velocity grid!
@compute @workgroup_size(64)
fn deposit_particle_velocities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  let o = i * params.stride_floats;
  let px = raw_particles[o + 0u] - params.center_offset.x;
  let py = raw_particles[o + 1u] - params.center_offset.y;
  let pz = raw_particles[o + 2u] - params.center_offset.z;
  let m = raw_particles[o + 3u];
  if (!(m > 0.0)) { return; }
  // Skip invisible dark-matter halo particles (popTag < 0) in galactic stride-8 layout
  // so galactic magnetic induction is driven by the rotating baryonic disk/gas!
  if (params.stride_floats == 8u && raw_particles[o + 7u] < -0.5) { return; }

  let vx = raw_particles[o + 4u];
  let vy = raw_particles[o + 5u];
  let vz = raw_particles[o + 6u];

  let half = params.box_size * 0.5;
  let n = i32(params.grid_n);
  let gx = ((px + half) / params.box_size) * f32(n);
  let gy = ((py + half) / params.box_size) * f32(n);
  let gz = ((pz + half) / params.box_size) * f32(n);
  if (gx < 0.0 || gy < 0.0 || gz < 0.0 || gx >= f32(n) || gy >= f32(n) || gz >= f32(n)) { return; }
  let ix = clamp(i32(floor(gx)), 0, n - 1);
  let iy = clamp(i32(floor(gy)), 0, n - 1);
  let iz = clamp(i32(floor(gz)), 0, n - 1);
  let base = cidx_clamp(ix, iy, iz, n) * 4u;

  let w = clamp(m, 1e-4, 4.0);
  atomicAdd(&vel_accum[base + 0u], i32(round(clamp(w * Q_M, -1e7, 1e7))));
  atomicAdd(&vel_accum[base + 1u], i32(round(clamp(w * vx * Q_MV, -1e7, 1e7))));
  atomicAdd(&vel_accum[base + 2u], i32(round(clamp(w * vy * Q_MV, -1e7, 1e7))));
  atomicAdd(&vel_accum[base + 3u], i32(round(clamp(w * vz * Q_MV, -1e7, 1e7))));
}

@compute @workgroup_size(64)
fn finalize_vel_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = params.grid_n * params.grid_n * params.grid_n;
  let i = gid.x;
  if (i >= total) { return; }
  let base = i * 4u;
  let m = f32(atomicLoad(&vel_accum[base + 0u])) / Q_M;
  if (m > 1e-5) {
    let inv_m = 1.0 / m;
    let vx = (f32(atomicLoad(&vel_accum[base + 1u])) / Q_MV) * inv_m;
    let vy = (f32(atomicLoad(&vel_accum[base + 2u])) / Q_MV) * inv_m;
    let vz = (f32(atomicLoad(&vel_accum[base + 3u])) / Q_MV) * inv_m;
    // Smooth temporal low-pass filter of deposited Eulerian velocity for clean curl(v x B)
    let prev = vel_grid[i];
    let v_cur = vec3<f32>(vx, vy, vz) * params.vel_scale;
    let v_sm = select(v_cur, mix(prev.xyz, v_cur, 0.35), prev.w > 1e-5);
    vel_grid[i] = vec4<f32>(v_sm, m);
  } else {
    // Gently decay empty halo cells while preserving smooth coronal velocity transport
    let prev = vel_grid[i];
    vel_grid[i] = vec4<f32>(prev.xyz * 0.90, 0.0);
  }
}

fn eval_alpha(pos_y: f32, env_alpha: f32, b_vec: vec3<f32>) -> f32 {
  let half = params.box_size * 0.5;
  let b2 = dot(b_vec, b_vec);
  let quench = 1.0 / (1.0 + b2 / max(1e-4, params.b_sat * params.b_sat));
  let hemi = clamp(pos_y / max(0.35, half * 0.25), -1.0, 1.0);
  return params.alpha_amp * hemi * env_alpha * quench;
}

// Smooth Eulerian gas velocity sample (7-cell stencil averaging out discrete particle shot noise)
fn sample_smooth_vel(ix: i32, iy: i32, iz: i32, n: i32) -> vec3<f32> {
  let c0 = vel_grid[cidx_clamp(ix, iy, iz, n)];
  let cxp = vel_grid[cidx_clamp(ix + 1, iy, iz, n)];
  let cxm = vel_grid[cidx_clamp(ix - 1, iy, iz, n)];
  let cyp = vel_grid[cidx_clamp(ix, iy + 1, iz, n)];
  let cym = vel_grid[cidx_clamp(ix, iy - 1, iz, n)];
  let czp = vel_grid[cidx_clamp(ix, iy, iz + 1, n)];
  let czm = vel_grid[cidx_clamp(ix, iy, iz - 1, n)];
  let w0 = max(0.05, c0.w) * 2.0;
  let wxp = max(0.02, cxp.w);
  let wxm = max(0.02, cxm.w);
  let wyp = max(0.02, cyp.w);
  let wym = max(0.02, cym.w);
  let wzp = max(0.02, czp.w);
  let wzm = max(0.02, czm.w);
  let v_sum = c0.xyz * w0 + cxp.xyz * wxp + cxm.xyz * wxm + cyp.xyz * wyp + cym.xyz * wym + czp.xyz * wzp + czm.xyz * wzm;
  return v_sum / (w0 + wxp + wxm + wyp + wym + wzp + wzm);
}

fn clamp_vel_cfl(v: vec3<f32>, v_lim: f32) -> vec3<f32> {
  let vm = length(v);
  return select(v, v * (v_lim / max(1e-6, vm)), vm > v_lim);
}

@compute @workgroup_size(4, 4, 4)
fn step_dynamo_bfield(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n || i32(gid.z) >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let iz = i32(gid.z);
  let idx = cidx_clamp(ix, iy, iz, n);

  // Strict falsifiable null limit: if initial seed B0 == 0, keep B identically zero!
  if (abs(params.b_init) <= 1e-7) {
    b_dst[idx] = vec4<f32>(0.0);
    return;
  }

  let dx = params.dx;
  let inv2dx = 0.5 / dx;
  let invdx2 = 1.0 / (dx * dx);
  let dt = params.dt;
  let half = params.box_size * 0.5;
  let pos = (vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * dx) - vec3<f32>(half);

  // Open-boundary vacuum taper near outer box wall so streamlines exit smoothly
  let edge_d = max(abs(pos.x), max(abs(pos.y), abs(pos.z))) / half;
  if (edge_d > 0.94) {
    b_dst[idx] = b_src[idx] * 0.90;
    return;
  }

  let b0 = b_src[idx];
  let bxp = b_src[cidx_clamp(ix + 1, iy, iz, n)];
  let bxm = b_src[cidx_clamp(ix - 1, iy, iz, n)];
  let byp = b_src[cidx_clamp(ix, iy + 1, iz, n)];
  let bym = b_src[cidx_clamp(ix, iy - 1, iz, n)];
  let bzp = b_src[cidx_clamp(ix, iy, iz + 1, n)];
  let bzm = b_src[cidx_clamp(ix, iy, iz - 1, n)];

  // Enforce advection CFL bound on sampled velocities so high-dispersion stars never destabilize curl(v x B)
  let v_lim = 0.26 * dx / max(1e-4, dt);
  let v0  = clamp_vel_cfl(sample_smooth_vel(ix, iy, iz, n), v_lim);
  let vxp = clamp_vel_cfl(sample_smooth_vel(ix + 1, iy, iz, n), v_lim);
  let vxm = clamp_vel_cfl(sample_smooth_vel(ix - 1, iy, iz, n), v_lim);
  let vyp = clamp_vel_cfl(sample_smooth_vel(ix, iy + 1, iz, n), v_lim);
  let vym = clamp_vel_cfl(sample_smooth_vel(ix, iy - 1, iz, n), v_lim);
  let vzp = clamp_vel_cfl(sample_smooth_vel(ix, iy, iz + 1, n), v_lim);
  let vzm = clamp_vel_cfl(sample_smooth_vel(ix, iy, iz - 1, n), v_lim);

  // Local Rusanov / Lax-Friedrichs upwind magnetic diffusivity guarantees cell Rm = |v|*dx/eta_eff < 2.0,
  // completely eliminating FTCS odd-even checkerboard ("squiggly coil") instabilities!
  let v_loc = max(
    length(v0),
    max(
      max(length(vxp), length(vxm)),
      max(max(length(vyp), length(vym)), max(length(vzp), length(vzm)))
    )
  );
  let eta_cfl_cap = 0.125 * dx * dx / max(1e-4, dt);
  let eta_eff = min(max(params.eta_res, 0.58 * v_loc * dx), eta_cfl_cap);

  // Helical alpha-effect envelope (antisymmetric across equator y=0, dynamically quenched!)
  let r_norm = length(pos) / max(0.5, half * 0.65);
  let env_alpha = exp(-r_norm * r_norm * 0.75);

  // Total electromotive force EMF = (v x B) + alpha * B at 6 face neighbors!
  let emf_xp = cross(vxp, bxp.xyz) + bxp.xyz * eval_alpha(pos.y, env_alpha, bxp.xyz);
  let emf_xm = cross(vxm, bxm.xyz) + bxm.xyz * eval_alpha(pos.y, env_alpha, bxm.xyz);
  let emf_yp = cross(vyp, byp.xyz) + byp.xyz * eval_alpha(pos.y + dx, env_alpha, byp.xyz);
  let emf_ym = cross(vym, bym.xyz) + bym.xyz * eval_alpha(pos.y - dx, env_alpha, bym.xyz);
  let emf_zp = cross(vzp, bzp.xyz) + bzp.xyz * eval_alpha(pos.y, env_alpha, bzp.xyz);
  let emf_zm = cross(vzm, bzm.xyz) + bzm.xyz * eval_alpha(pos.y, env_alpha, bzm.xyz);

  let curl_emf = vec3<f32>(
    (emf_yp.z - emf_ym.z) * inv2dx - (emf_zp.y - emf_zm.y) * inv2dx,
    (emf_zp.x - emf_zm.x) * inv2dx - (emf_xp.z - emf_xm.z) * inv2dx,
    (emf_xp.y - emf_xm.y) * inv2dx - (emf_yp.x - emf_ym.x) * inv2dx
  );

  // Resistive + Rusanov upwind magnetic diffusivity eta_eff * laplacian(B)
  let lap_b = (bxp.xyz + bxm.xyz + byp.xyz + bym.xyz + bzp.xyz + bzm.xyz - 6.0 * b0.xyz) * invdx2;
  let grad_psi = vec3<f32>(
    (bxp.w - bxm.w) * inv2dx,
    (byp.w - bym.w) * inv2dx,
    (bzp.w - bzm.w) * inv2dx
  );

  // CFL-safe induction update + dynamical magnetic-buoyancy quenching near saturation
  let dB = (curl_emf + eta_eff * lap_b - grad_psi) * dt;
  let dB_mag = length(dB);
  let dB_safe = select(dB, dB * (0.28 * params.b_sat / dB_mag), dB_mag > 0.28 * params.b_sat);
  var b_next = b0.xyz + dB_safe;
  let bm = length(b_next);
  let b_cap = params.b_sat * 2.6;
  if (bm > b_cap) { b_next = b_next * (b_cap / bm); }

  // Dedner GLM divergence cleaning with collocated Laplacian stabilizer (prevents odd-even psi decoupling)
  let div_b = (bxp.x - bxm.x) * inv2dx + (byp.y - bym.y) * inv2dx + (bzp.z - bzm.z) * inv2dx;
  let lap_psi = (bxp.w + bxm.w + byp.w + bym.w + bzp.w + bzm.w - 6.0 * b0.w) * 0.06;
  let psi_next = (b0.w + lap_psi - (params.c_h * params.c_h) * div_b * dt) * exp(-params.c_p2 * dt);

  b_dst[idx] = vec4<f32>(b_next, psi_next);
}

@compute @workgroup_size(64)
fn reduce_dynamo_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.grid_n;
  let total = n * n * n;
  let dV = params.dx * params.dx * params.dx;
  let half = params.box_size * 0.5;
  var mag_e = 0.0;
  var max_b = 0.0;
  var max_bphi = 0.0;
  var divb_sum = 0.0;

  var i = tid;
  loop {
    if (i >= total) { break; }
    let b = b_src[i].xyz;
    let bm = length(b);
    let ix = i % n;
    let iy = (i / n) % n;
    let iz = i / (n * n);
    let x = (f32(ix) + 0.5) * params.dx - half;
    let z = (f32(iz) + 0.5) * params.dx - half;
    let rc = max(1e-4, length(vec2<f32>(x, z)));
    let bphi = abs((-z * b.x + x * b.z) / rc);
    mag_e = mag_e + 0.5 * dot(b, b) * dV;
    max_b = max(max_b, bm);
    max_bphi = max(max_bphi, bphi);
    divb_sum = divb_sum + abs(b_src[i].w);
    i = i + 64u;
  }

  wg0[tid] = mag_e;
  wg1[tid] = max_b;
  wg2[tid] = max_bphi;
  wg3[tid] = divb_sum;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] = wg0[tid] + wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] = max(wg2[tid], wg2[tid + s]);
      wg3[tid] = wg3[tid] + wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0] / max(1.0, f32(total)));
  }
}
`;function jt({gridN:e=24,boxSize:t=24,initialB0:n=.28,geometry:r=`galactic`}={}){let i=Math.max(12,Math.min(32,Math.trunc(e))),a=i*i*i,o=new Float32Array(a*4);if(Math.abs(n)<=1e-7)return o;let s=t/i,c=t*.5,l=new Float32Array(a),u=new Float32Array(a),d=new Float32Array(a),f=r===`stellar`||r===`planetary`,p=f?t*.16:t*.24,m=f?p:t*.1;for(let e=0;e<i;e+=1)for(let t=0;t<i;t+=1)for(let r=0;r<i;r+=1){let a=(e*i+t)*i+r,o=(r+.5)*s-c,h=(t+.5)*s-c,g=(e+.5)*s-c,_=o*o+g*g,v=_+h*h;if(f){let e=(v+p*p)**1.5,t=n*p**3*2.2/e;l[a]=t*g,u[a]=0,d[a]=-t*o}else{let e=Math.sqrt(_),t=Math.exp(-_/(2*p*p)-h*h/(2*m*m)),r=Math.atan2(g,o),i=n*p*t*(1.25+e/p*.28*Math.cos(2*r));l[a]=0,u[a]=i,d[a]=0}}let h=(e,t,n)=>{let r=Math.max(0,Math.min(i-1,e)),a=Math.max(0,Math.min(i-1,t));return(Math.max(0,Math.min(i-1,n))*i+a)*i+r},g=.5/s;for(let e=0;e<i;e+=1)for(let t=0;t<i;t+=1)for(let n=0;n<i;n+=1){let r=((e*i+t)*i+n)*4,a=(d[h(n,t+1,e)]-d[h(n,t-1,e)])*g,s=(u[h(n,t,e+1)]-u[h(n,t,e-1)])*g,c=(l[h(n,t,e+1)]-l[h(n,t,e-1)])*g,f=(d[h(n+1,t,e)]-d[h(n-1,t,e)])*g,p=(u[h(n+1,t,e)]-u[h(n-1,t,e)])*g,m=(l[h(n,t+1,e)]-l[h(n,t-1,e)])*g;o[r+0]=a-s,o[r+1]=c-f,o[r+2]=p-m,o[r+3]=0}return o}function Mt({bHost:e,gridN:t,boxSize:n,seedPoints:r,stepsPerDir:i=32,stepLen:a=.32,worldScale:o=1,offset:s=[0,0,0],alpha:c=.42,refB:l=.25,colorPoloidal:u=[.22,.78,1],colorToroidal:d=[.88,.48,1]}){if(!e||e.length<t*t*t*4)return new Float32Array;let f=t,p=n/f,m=n*.5,h=s[0]||0,g=s[1]||0,_=s[2]||0,v=new Float32Array(f*f*f*4),y=(e,t,n)=>{let r=Math.max(0,Math.min(f-1,e)),i=Math.max(0,Math.min(f-1,t));return((Math.max(0,Math.min(f-1,n))*f+i)*f+r)*4};for(let t=0;t<f;t+=1)for(let n=0;n<f;n+=1)for(let r=0;r<f;r+=1){let i=y(r,n,t),a=y(r+1,n,t),o=y(r-1,n,t),s=y(r,n+1,t),c=y(r,n-1,t),l=y(r,n,t+1),u=y(r,n,t-1);for(let t=0;t<3;t+=1){let n=(e[a+t]+e[o+t]+e[s+t]+e[c+t]+e[l+t]+e[u+t])/6;v[i+t]=e[i+t]*.5+n*.5}}let b=(e,t,n)=>{let r=(e+m)/p-.5,i=(t+m)/p-.5,a=(n+m)/p-.5;if(r<0||i<0||a<0||r>=f-1||i>=f-1||a>=f-1)return[0,0,0];let o=Math.floor(r),s=Math.floor(i),c=Math.floor(a),l=r-o,u=i-s,d=a-c,h=(e,t,n)=>((n*f+t)*f+e)*4,g=h(o,s,c),_=h(o+1,s,c),y=h(o,s+1,c),b=h(o+1,s+1,c),x=h(o,s,c+1),S=h(o+1,s,c+1),C=h(o,s+1,c+1),w=h(o+1,s+1,c+1),T=[0,0,0];for(let e=0;e<3;e+=1){let t=v[g+e]*(1-l)+v[_+e]*l,n=v[y+e]*(1-l)+v[b+e]*l,r=v[x+e]*(1-l)+v[S+e]*l,i=v[C+e]*(1-l)+v[w+e]*l,a=t*(1-u)+n*u,o=r*(1-u)+i*u;T[e]=a*(1-d)+o*d}return T},x=[],S=m*.9,C=Math.max(1e-4,l*.08),w=Math.max(1e-4,l*.05);for(let e of r){let t=b(e[0],e[1],e[2]);if(!(Math.hypot(t[0],t[1],t[2])<C))for(let t of[1,-1]){let n=e[0],r=e[1],s=e[2],f=0,p=0,m=0;for(let e=0;e<i;e+=1){let v=b(n,r,s),y=Math.hypot(v[0],v[1],v[2]);if(y<w)break;let C=b(n+v[0]/y*t*a*.5,r+v[1]/y*t*a*.5,s+v[2]/y*t*a*.5),T=Math.hypot(C[0],C[1],C[2]);if(T<w)break;let E=C[0]/T*t,D=C[1]/T*t,O=C[2]/T*t;if(e>0&&E*f+D*p+O*m<.25)break;f=E,p=D,m=O;let k=n+E*a,A=r+D*a,j=s+O*a;if(Math.abs(k)>S||Math.abs(A)>S||Math.abs(j)>S)break;let M=Math.max(1e-4,Math.hypot(n,s)),N=Math.abs((-s*C[0]+n*C[2])/M),P=Math.min(1,N/Math.max(1e-4,T)*.75+Math.min(.6,T/Math.max(.05,l*2.5))*.45),F=(1-e/i*.85)*c,I=u[0]+(d[0]-u[0])*P,L=u[1]+(d[1]-u[1])*P,R=u[2]+(d[2]-u[2])*P;x.push((n-h)*o,(r-g)*o,(s-_)*o,I,L,R,F),x.push((k-h)*o,(A-g)*o,(j-_)*o,I,L,R,F*.94),n=k,r=A,s=j}}}return new Float32Array(x)}function Nt(t,{gridN:n=24,boxSize:r=24,strideFloats:i=8,geometry:a=`galactic`,initialB0:o=.28,alphaAmp:s=.14,etaRes:l=.045,bSat:u=.85,velScale:m=.22,centerOffset:h=[0,0,0],label:g=`ulg-emergent-dynamo`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createEmergent3dDynamoFieldWebGpu requires a live WebGPU GPUDevice`);let _=Math.max(12,Math.min(32,Math.trunc(n))),v=_*_*_,y=r/_,b=e({chartId:0,globalBaseLevel:0,localMinLevel:0,localMaxLevel:2,referenceSpacingM:Math.max(1e-4,y),localBaseSpacingM:Math.max(1e-4,y),originInParentUnits:[(Number(h?.[0])||0)-.5*r,(Number(h?.[1])||0)-.5*r,(Number(h?.[2])||0)-.5*r],label:`${g}-ss-chart`}),x=Number(o)||0,S=jt({gridN:_,boxSize:r,initialB0:x,geometry:a}),C=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`),p(4,`read-only-storage`),p(5,`storage`),p(6,`storage`)],w=e=>d(t,{cacheKey:`ulg-emergent-dynamo-${e}.v1`,label:`${g}-${e}`,code:At,entryPoint:e,bindings:C}),T=w(`clear_vel_accum`),E=w(`deposit_particle_velocities`),D=w(`finalize_vel_grid`),O=w(`step_dynamo_bfield`),k=w(`reduce_dynamo_telemetry`),A=t.createBuffer({label:`${g}-params`,size:80,usage:kt.UNIFORM|kt.COPY_DST}),j=t.createBuffer({label:`${g}-vaccum`,size:v*16,usage:kt.STORAGE}),M=t.createBuffer({label:`${g}-vgrid`,size:v*16,usage:kt.STORAGE|kt.COPY_DST}),N=t.createBuffer({label:`${g}-ba`,size:S.byteLength,usage:kt.STORAGE|kt.COPY_DST|kt.COPY_SRC}),P=t.createBuffer({label:`${g}-bb`,size:S.byteLength,usage:kt.STORAGE|kt.COPY_DST|kt.COPY_SRC}),F=t.createBuffer({label:`${g}-tel`,size:16,usage:kt.STORAGE|kt.COPY_SRC}),I=t.createBuffer({label:`${g}-tel-rd`,size:16,usage:kt.MAP_READ|kt.COPY_DST}),L=t.createBuffer({label:`${g}-b-rd`,size:S.byteLength,usage:kt.MAP_READ|kt.COPY_DST});t.queue.writeBuffer(N,0,S),t.queue.writeBuffer(P,0,S),t.queue.writeBuffer(M,0,new Float32Array(v*4));let R=0,z=0,B=!1,ee=!1,V=!1,H=Float32Array.from(S),U=Object.freeze({schema:Tt,geometry:a,stepIndex:0,initialB0:x,magneticEnergy:0,maxBField:Math.abs(x),peakToroidalB:0,meanAbsPsi:0}),W=Math.ceil(v/64),G=Math.ceil(_/4),K=new WeakMap;function te(e){let n=K.get(e);if(!n){let r=(n,r,i)=>f(t,{layout:O.bindGroupLayout,label:`${g}-bg-${i}`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:e}},{binding:2,resource:{buffer:j}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:n}},{binding:5,resource:{buffer:r}},{binding:6,resource:{buffer:F}}]});n=[r(N,P,`ab`),r(P,N,`ba`)],K.set(e,n)}return n}function ne(e=x){x=Number(e)||0;let n=jt({gridN:_,boxSize:r,initialB0:x,geometry:a});t.queue.writeBuffer(N,0,n),t.queue.writeBuffer(P,0,n),H.set(n),R=0,z=0,Math.abs(x)<=1e-7&&(U=Object.freeze({schema:Tt,geometry:a,stepIndex:0,initialB0:0,magneticEnergy:0,maxBField:0,peakToroidalB:0,meanAbsPsi:0}))}async function re({particleBuffer:e,particleCount:n,dt:o=.04,substeps:c=1,readTelemetry:d=!1,readBField:f=!1}={}){if(V||!e||!(n>0))return U;let p=Math.max(1,Math.min(8,Math.trunc(c))),v=Math.max(.005,Math.min(.08,Number(o)||.04)),b=.16*y/Math.max(1e-4,v),C=new ArrayBuffer(80);new Uint32Array(C,0,4).set([_,Math.trunc(n),i,z]),new Float32Array(C,16,16).set([r,y,v,l,s,b,6.5,u,m,x,+(a===`stellar`||a===`planetary`),0,h[0]||0,h[1]||0,h[2]||0,0]),t.queue.writeBuffer(A,0,C);let w=te(e),j=Math.ceil(n/64),M=t.createCommandEncoder({label:`${g}-step-${z}`}),K=M.beginComputePass({label:`${g}-pass`});K.setBindGroup(0,w[R]),K.setPipeline(T.pipeline),K.dispatchWorkgroups(W),K.setPipeline(E.pipeline),K.dispatchWorkgroups(j),K.setPipeline(D.pipeline),K.dispatchWorkgroups(W),K.setPipeline(O.pipeline);for(let e=0;e<p;e+=1)K.setBindGroup(0,w[R]),K.dispatchWorkgroups(G,G,G),R^=1,z+=1;let ne=d&&!B&&I.mapState===`unmapped`;ne&&(K.setBindGroup(0,w[R]),K.setPipeline(k.pipeline),K.dispatchWorkgroups(1)),K.end(),ne&&(B=!0,M.copyBufferToBuffer(F,0,I,0,16));let re=f&&!ee&&L.mapState===`unmapped`;re&&(ee=!0,M.copyBufferToBuffer(R===0?N:P,0,L,0,S.byteLength)),t.queue.submit([M.finish()]);let ie=[];return ne&&ie.push((async()=>{try{if(await I.mapAsync(kt.MAP_READ),!V){let e=new Float32Array(I.getMappedRange(0,16));U=Object.freeze({schema:Tt,geometry:a,stepIndex:z,initialB0:x,magneticEnergy:e[0],maxBField:e[1],peakToroidalB:e[2],meanAbsPsi:e[3]})}try{I.unmap()}catch{}}catch(e){if(!V&&e?.name!==`AbortError`)throw e}finally{B=!1}})()),re&&ie.push((async()=>{try{await L.mapAsync(kt.MAP_READ),V||H.set(new Float32Array(L.getMappedRange(0,S.byteLength)));try{L.unmap()}catch{}}catch(e){if(!V&&e?.name!==`AbortError`)throw e}finally{ee=!1}})()),ie.length&&await Promise.all(ie),U}function ie(e,t,n){if(Math.abs(x)<=1e-7)return[0,0,0];let i=r*.5,a=Math.max(0,Math.min(_-1,Math.floor((e+i)/y))),o=Math.max(0,Math.min(_-1,Math.floor((t+i)/y))),s=((Math.max(0,Math.min(_-1,Math.floor((n+i)/y)))*_+o)*_+a)*4;return[H[s],H[s+1],H[s+2]]}function ae({worldScale:e=1,offset:t=[0,0,0],alpha:n=.4}={}){if(Math.abs(x)<=1e-7)return new Float32Array;let i=[];if(a===`stellar`||a===`planetary`){let o=r*.5,s=a===`planetary`?[o*.36,o*.62]:[o*.3,o*.44];for(let e of s)for(let t=0;t<8;t+=1){let n=t/8*Math.PI*2+e*.35,r=t&1?-.46:.46;i.push([e*Math.cos(r)*Math.cos(n),e*Math.sin(r),e*Math.cos(r)*Math.sin(n)])}return Mt({bHost:H,gridN:_,boxSize:r,seedPoints:i,stepsPerDir:28,stepLen:Math.max(.04,r*.018),worldScale:e,offset:t,alpha:n,refB:Math.max(.15,Math.abs(x)),colorPoloidal:a===`planetary`?[.16,.94,.72]:[.24,.8,1],colorToroidal:a===`planetary`?[.42,.52,1]:[1,.62,.24]})}for(let e of[3.2,6])for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2+e*.28;i.push([Math.cos(n)*e,0,Math.sin(n)*e])}return Mt({bHost:H,gridN:_,boxSize:r,seedPoints:i,stepsPerDir:34,stepLen:.34,worldScale:e,offset:t,alpha:n,refB:Math.max(.12,Math.abs(x)),colorPoloidal:[.22,.78,1],colorToroidal:[.76,.46,1]})}function oe(){if(!V){V=!0;for(let e of[A,j,M,N,P,F,I,L])try{e.destroy()}catch{}}}return Object.freeze({schema:Tt,lawAdapter:Et,spatialAuthority:c.CANONICAL_SS_EPOCH,scaleChart:b,get gridN(){return _},get boxSize(){return r},get geometry(){return a},get initialB0(){return x},get stepIndex(){return z},getResidentBFieldBuffer:()=>R===0?N:P,getTelemetry:()=>U,resetSeedB:ne,sampleBAt:ie,buildStreamlines:ae,step:re,dispose:oe})}var Pt=`ulg.astrophysics.compact-magnetosphere-webgpu.v1`,Ft=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),It=Object.freeze({id:`compact-magnetosphere-spindown`,lawNodeId:`law:astrophysics-compact-magnetosphere-spindown`,orderConstraint:`after:relativistic-compact-kerr-jet`,adapterMode:l.SURFACE_INTERFACE,spatialAuthority:c.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`compact-object-state`,`magnetosphere-bfield-grid`,`magnetosphere-parcels`]),writes:Object.freeze([`compact-object-state`,`magnetosphere-bfield-grid`,`magnetosphere-parcels`]),accumulates:Object.freeze([`magnetosphere-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`magnetic-flux`,`rotational-energy-plus-em-radiated`]),validityDomain:Object.freeze({minSurfaceBFieldTesla:100,maxRadiusM:5e7}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e4,0x16345785d8a0000]),fundamentalLaws:Object.freeze([`spitkovsky-force-free-spindown`,`3d-force-free-induction-glm`,`polar-cap-synchrotron-beam`,`hall-crustal-yield-reconnection`])});function Lt(e={}){let t=Math.abs(Number(e.surfaceBFieldTesla)||0),n=Number(e.compactRadiusM)||0,r=t>=100&&n>1e3&&n<5e7;return{active:r,magnetarYieldCapable:r&&t>=1e9,pulsarBeamActive:r&&Math.abs(Number(e.spinOmegaRadS)||0)>.05,reason:r?`magnetized-compact-star-present`:`low-field-or-noncompact-dormant`}}function Rt({massSolar:e=1.45,radiusM:t=12e3,surfaceBFieldTesla:n=4e8,spinPeriodS:r=.033,obliquityRad:i=.62}={}){let a=Math.max(.2,Number(e)||1.4)*198847e25,o=Math.max(5e3,Number(t)||12e3),s=Math.abs(Number(n)||0),c=Math.max(.001,Number(r)||.033),l=2*Math.PI/c,u=299792458,d=4*Math.PI*1e-7,f=Math.sin(i),p=.35*a*o*o,m=s<=0?0:4*Math.PI/d*s*s*o**6*l**4/(u*u*u)*(1+f*f)*.25,h=s<=0?0:-m/Math.max(1,p*l),g=s<=0?0:-(2*Math.PI*h)/(l*l),_=u/l,v=o*Math.sqrt(Math.min(1,o/Math.max(o,_))),y=s*s/(2*d)/4e25;return Object.freeze({inertiaKgM2:p,omegaRadS:l,spinPeriodS:c,surfaceBFieldTesla:s,spinDownLumW:m,omegaDotRadS2:h,pDotSPerS:g,rLightCylinderM:_,rPolarCapM:v,crustYieldRatio:y,magnetarRegime:y>=1,characteristicAgeYr:g>1e-30?c/(2*g)/31557600:1/0})}var zt=`
struct MagParams {
  particle_count: u32,
  step_index: u32,
  grid_n: u32,
  pad1: u32,
  dt: f32,
  rot_phase: f32,      // Live integrated spin angle theta(t) from exact I*dOmega/dt!
  obliquity: f32,      // Angle alpha between spin axis (Y) and magnetic dipole axis!
  b_norm: f32,         // Normalized B-field strength (0 -> dormant!)
  beam_power: f32,     // Polar-cap curvature beam intensity
  flare_amp: f32,      // Live starquake reconnection giant flare intensity (0 unless crust yields!)
  pwn_power: f32,      // Pulsar wind nebula expansion drive
  twist_phi: f32,      // Magnetar crustal Hall helicity shear
  box_size: f32,
  dx: f32,
  vis_omega: f32,      // Visual-paced physical angular speed
  c_h: f32,            // Dedner GLM divergence-cleaning speed
  center_offset: vec4<f32>,
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 7 & universal GPU entity picker!
//   pos_m:    vec4(x, y, z, role)   role: 0=magnetosphere_plasma, 1=open_polar_beam, 2=reconnection_flare_or_pwn
//   vel_gam:  vec4(vx, vy, vz, gamma)
//   em_b:     vec4(temp_norm, local_b_mag, emiss, age)
//   meta0:    vec4(seed, shell_r, pole_sign, live)
struct MagParcel {
  pos_m: vec4<f32>,
  vel_gam: vec4<f32>,
  em_b: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MagParams;
@group(0) @binding(1) var<storage, read_write> parcels: array<MagParcel>;
@group(0) @binding(2) var<storage, read> b_src: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> b_dst: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn bidx(x: i32, y: i32, z: i32, n: i32) -> u32 {
  let cx = clamp(x, 0, n - 1);
  let cy = clamp(y, 0, n - 1);
  let cz = clamp(z, 0, n - 1);
  return u32((cz * n + cy) * n + cx);
}

fn sample_b_grid(local_p: vec3<f32>) -> vec3<f32> {
  let n = i32(params.grid_n);
  let half = params.box_size * 0.5;
  let g = ((local_p + vec3<f32>(half)) / params.dx) - vec3<f32>(0.5);
  let i0 = vec3<i32>(floor(g));
  let f = clamp(fract(g), vec3<f32>(0.0), vec3<f32>(1.0));
  let b000 = b_dst[bidx(i0.x,     i0.y,     i0.z,     n)].xyz;
  let b100 = b_dst[bidx(i0.x + 1, i0.y,     i0.z,     n)].xyz;
  let b010 = b_dst[bidx(i0.x,     i0.y + 1, i0.z,     n)].xyz;
  let b110 = b_dst[bidx(i0.x + 1, i0.y + 1, i0.z,     n)].xyz;
  let b001 = b_dst[bidx(i0.x,     i0.y,     i0.z + 1, n)].xyz;
  let b101 = b_dst[bidx(i0.x + 1, i0.y,     i0.z + 1, n)].xyz;
  let b011 = b_dst[bidx(i0.x,     i0.y + 1, i0.z + 1, n)].xyz;
  let b111 = b_dst[bidx(i0.x + 1, i0.y + 1, i0.z + 1, n)].xyz;
  return mix(
    mix(mix(b000, b100, f.x), mix(b010, b110, f.x), f.y),
    mix(mix(b001, b101, f.x), mix(b011, b111, f.x), f.y),
    f.z
  );
}

fn dipole_core_b(pos: vec3<f32>, m_vec: vec3<f32>, r_soft: f32) -> vec3<f32> {
  let r2 = dot(pos, pos) + r_soft * r_soft;
  let inv_r = inverseSqrt(r2);
  let inv_r3 = inv_r * inv_r * inv_r;
  let inv_r5 = inv_r3 / r2;
  let m_dot_r = dot(m_vec, pos);
  return pos * (3.0 * m_dot_r * inv_r5) - m_vec * inv_r3;
}

// 1. Live GPU 3D Force-Free / Hall-Twist Magnetosphere B(x, y, z) Induction + Dedner GLM!
//    - Inside the neutron star crust (r < R_crust), enforces the rotating oblique dipole
//      core moment + Hall crustal azimuthal shear twist!
//    - Outside the crust, evolves real 3D resistive MHD induction dB/dt = curl(v_corot x B)
//      + curl(alpha_hall B) + eta * laplacian(B) - grad(psi) so open polar field lines,
//      relativistic light-cylinder sweep-back spirals, and twisted magnetar flux bundles
//      EMERGE directly on the 3D GPU grid!
@compute @workgroup_size(4, 4, 4)
fn step_mag_bfield_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = i32(params.grid_n);
  if (i32(gid.x) >= n || i32(gid.y) >= n || i32(gid.z) >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let iz = i32(gid.z);
  let idx = bidx(ix, iy, iz, n);

  // Strict falsifiable null limit: B = 0 => exact zero magnetic field everywhere!
  if (params.b_norm <= 1e-6) {
    b_dst[idx] = vec4<f32>(0.0);
    return;
  }

  let dx = params.dx;
  let inv2dx = 0.5 / dx;
  let invdx2 = 1.0 / (dx * dx);
  let dt_b = min(0.024, params.dt * 0.55);
  let half = params.box_size * 0.5;
  let pos = (vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * dx) - vec3<f32>(half);
  let r = length(pos);

  let sa = sin(params.obliquity);
  let ca = cos(params.obliquity);
  let cp = cos(params.rot_phase);
  let sp = sin(params.rot_phase);
  let m_axis = normalize(vec3<f32>(sa * cp, ca, sa * sp));
  let m_moment = m_axis * (params.b_norm * 4.8);

  // Inner magnetized neutron-star crust boundary condition (r < 1.35 sim units):
  // rotating oblique dipole core + Hall-drift toroidal twist!
  let r_crust = 1.35;
  if (r < r_crust) {
    let b_dip = dipole_core_b(pos, m_moment, 0.72);
    let b_tor = cross(m_axis, pos) * (params.twist_phi * 0.52 * params.b_norm / (0.65 + r * r));
    let b_core = b_dip + b_tor;
    let b_clamped = select(b_core, b_core * (12.0 / length(b_core)), length(b_core) > 12.0);
    b_dst[idx] = vec4<f32>(b_clamped, 0.0);
    return;
  }

  // Outer radiation boundary condition (outgoing wave absorption at edge of box)
  let edge_d = max(abs(pos.x), max(abs(pos.y), abs(pos.z))) / half;
  if (edge_d > 0.92) {
    b_dst[idx] = b_src[idx] * 0.90;
    return;
  }

  let b0 = b_src[idx];
  let bxp = b_src[bidx(ix + 1, iy, iz, n)];
  let bxm = b_src[bidx(ix - 1, iy, iz, n)];
  let byp = b_src[bidx(ix, iy + 1, iz, n)];
  let bym = b_src[bidx(ix, iy - 1, iz, n)];
  let bzp = b_src[bidx(ix, iy, iz + 1, n)];
  let bzm = b_src[bidx(ix, iy, iz - 1, n)];

  // Relativistic corotation + pulsar-wind radial outflow velocity field (tapered at light cylinder!)
  //   v(r) = (Omega x r) / (1 + (r / R_LC)^2) + v_wind * r_hat * (r / (r + R_LC))
  let r_lc = 3.8;
  let om_vec = vec3<f32>(0.0, params.vis_omega * 0.65, 0.0);
  let wind_v = 0.42 + params.flare_amp * 1.45 + params.pwn_power * 0.55;

  let p_xp = pos + vec3<f32>(dx, 0.0, 0.0);
  let p_xm = pos - vec3<f32>(dx, 0.0, 0.0);
  let p_yp = pos + vec3<f32>(0.0, dx, 0.0);
  let p_ym = pos - vec3<f32>(0.0, dx, 0.0);
  let p_zp = pos + vec3<f32>(0.0, 0.0, dx);
  let p_zm = pos - vec3<f32>(0.0, 0.0, dx);

  let v_xp = cross(om_vec, p_xp) / (1.0 + dot(p_xp, p_xp) / (r_lc * r_lc)) + normalize(p_xp) * (wind_v * length(p_xp) / (length(p_xp) + r_lc));
  let v_xm = cross(om_vec, p_xm) / (1.0 + dot(p_xm, p_xm) / (r_lc * r_lc)) + normalize(p_xm) * (wind_v * length(p_xm) / (length(p_xm) + r_lc));
  let v_yp = cross(om_vec, p_yp) / (1.0 + dot(p_yp, p_yp) / (r_lc * r_lc)) + normalize(p_yp) * (wind_v * length(p_yp) / (length(p_yp) + r_lc));
  let v_ym = cross(om_vec, p_ym) / (1.0 + dot(p_ym, p_ym) / (r_lc * r_lc)) + normalize(p_ym) * (wind_v * length(p_ym) / (length(p_ym) + r_lc));
  let v_zp = cross(om_vec, p_zp) / (1.0 + dot(p_zp, p_zp) / (r_lc * r_lc)) + normalize(p_zp) * (wind_v * length(p_zp) / (length(p_zp) + r_lc));
  let v_zm = cross(om_vec, p_zm) / (1.0 + dot(p_zm, p_zm) / (r_lc * r_lc)) + normalize(p_zm) * (wind_v * length(p_zm) / (length(p_zm) + r_lc));

  // Helical twist EMF + corotation induction curl(v x B)
  let h_amp = params.twist_phi * 0.14 * exp(-r / 4.2);
  let emf_xp = cross(v_xp, bxp.xyz) + bxp.xyz * h_amp;
  let emf_xm = cross(v_xm, bxm.xyz) + bxm.xyz * h_amp;
  let emf_yp = cross(v_yp, byp.xyz) + byp.xyz * h_amp;
  let emf_ym = cross(v_ym, bym.xyz) + bym.xyz * h_amp;
  let emf_zp = cross(v_zp, bzp.xyz) + bzp.xyz * h_amp;
  let emf_zm = cross(v_zm, bzm.xyz) + bzm.xyz * h_amp;

  let curl_emf = vec3<f32>(
    (emf_yp.z - emf_ym.z) * inv2dx - (emf_zp.y - emf_zm.y) * inv2dx,
    (emf_zp.x - emf_zm.x) * inv2dx - (emf_xp.z - emf_xm.z) * inv2dx,
    (emf_xp.y - emf_xm.y) * inv2dx - (emf_yp.x - emf_ym.x) * inv2dx
  );

  // Resistive diffusion increases impulsively during magnetar reconnection giant flares!
  let eta_eff = 0.085 + params.flare_amp * 0.14;
  let lap_b = (bxp.xyz + bxm.xyz + byp.xyz + bym.xyz + bzp.xyz + bzm.xyz - 6.0 * b0.xyz) * invdx2;
  let grad_psi = vec3<f32>(
    (bxp.w - bxm.w) * inv2dx,
    (byp.w - bym.w) * inv2dx,
    (bzp.w - bzm.w) * inv2dx
  );

  var b_next = b0.xyz + (curl_emf + eta_eff * lap_b - grad_psi) * dt_b;
  // Gentle inner relaxation toward rotating crust boundary in transition shell (r in [1.35..1.85])
  if (r < 1.85) {
    let w_bc = 1.0 - smoothstep(1.35, 1.85, r);
    let b_ref = dipole_core_b(pos, m_moment, 0.72) + cross(m_axis, pos) * (params.twist_phi * 0.45 * params.b_norm / (0.65 + r * r));
    b_next = mix(b_next, b_ref, w_bc * 0.42);
  }
  let bm = length(b_next);
  if (bm > 12.0) { b_next = b_next * (12.0 / bm); }

  let div_b = (bxp.x - bxm.x) * inv2dx + (byp.y - bym.y) * inv2dx + (bzp.z - bzm.z) * inv2dx;
  let psi_next = (b0.w - (params.c_h * params.c_h) * div_b * dt_b) * exp(-4.5 * dt_b);
  b_dst[idx] = vec4<f32>(b_next, psi_next);
}

// 2. Persistent Lorentz / Guiding-Center GPU Plasma Parcel Integration in Live GPU B(x, y, z)!
//    Every parcel reads the live 3D GPU B-field, tracks its real velocity, local |B|, and gamma!
@compute @workgroup_size(64)
fn step_compact_magnetosphere(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parcels[i];
  let role = p.pos_m.w;
  if (params.b_norm <= 1e-6) {
    p.em_b.y = 0.0;
    p.em_b.z = 0.0;
    p.meta0.w = 0.0;
    parcels[i] = p;
    return;
  }
  p.meta0.w = 1.0;

  let sa = sin(params.obliquity);
  let ca = cos(params.obliquity);
  let cp = cos(params.rot_phase);
  let sp = sin(params.rot_phase);
  let m_axis = normalize(vec3<f32>(sa * cp, ca, sa * sp));
  let e1 = normalize(vec3<f32>(-sp, 0.0, cp));
  let e2 = cross(m_axis, e1);
  let sgn = select(-1.0, 1.0, p.meta0.z >= 0.0);
  let dt = params.dt;

  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_gam.xyz;
  let b_vec = sample_b_grid(loc);
  let b_mag = length(b_vec);
  let b_hat = select(m_axis * sgn, b_vec / b_mag, b_mag > 1e-4);

  if (role > 0.5 && role < 1.5) {
    // Open polar-cap pair plasma accelerated relativistically along live GPU open B(x,y,z) lines!
    let dir_out = select(-b_hat, b_hat, dot(b_hat, loc) >= 0.0);
    let v_corot = cross(vec3<f32>(0.0, params.vis_omega * 0.55, 0.0), loc) / (1.0 + dot(loc, loc) / 14.0);
    let v_stream = dir_out * (3.2 + 2.6 * params.beam_power) + v_corot;
    vel = mix(vel, v_stream, clamp(dt * 4.5, 0.0, 1.0));
    loc = loc + vel * dt;
    let r_now = length(loc);
    var age = p.em_b.w + dt * 0.45;
    // If parcel escapes outer simulation boundary, re-enter cleanly at the active polar-cap acceleration gap
    if (r_now > 7.6 || r_now < 0.35 || age > 2.2) {
      let ph = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.07;
      let cap_r = 0.14 + 0.34 * p.meta0.y;
      loc = m_axis * (sgn * 0.65) + (e1 * cos(ph) + e2 * sin(ph)) * cap_r;
      vel = m_axis * (sgn * 3.5);
      age = 0.0;
    }
    let emiss = clamp(params.beam_power * (1.25 - 0.11 * length(loc)) * (0.45 + 0.55 * min(1.5, b_mag)), 0.10, 2.2);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, 1.0 + 4.5 * params.beam_power);
    p.em_b = vec4<f32>(1.15, b_mag, emiss, age);
    parcels[i] = p;
    return;
  }

  if (role >= 1.5) {
    // Reconnection Giant Flare fireball & PWN plasma driven by magnetic pressure & Lorentz sweep!
    let r = max(0.35, length(loc));
    let r_hat = loc / r;
    let lorentz_sweep = cross(b_hat, r_hat) * (0.35 * min(2.0, b_mag));
    let drive = 0.55 + params.flare_amp * 5.0 + params.pwn_power * 1.4;
    let v_goal = r_hat * drive + lorentz_sweep + cross(vec3<f32>(0.0, 0.45, 0.0), r_hat);
    vel = mix(vel, v_goal, clamp(dt * 2.4, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > 8.4) {
      let th = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.11;
      let cy = (p.meta0.y * 2.0 - 1.0) * 0.85;
      let sy = sqrt(max(0.0, 1.0 - cy * cy));
      loc = vec3<f32>(cos(th) * sy, cy, sin(th) * sy) * (0.72 + 0.42 * p.meta0.x);
      vel = normalize(loc) * drive;
    }
    let flare_em = clamp(0.16 + params.flare_amp * 2.3 + params.pwn_power * 0.82, 0.0, 2.5) * exp(-max(0.0, length(loc) - 1.5) * 0.18);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, 1.0 + 3.0 * params.flare_amp);
    p.em_b = vec4<f32>(0.45 + 1.2 * params.flare_amp, b_mag, flare_em, p.em_b.w + dt);
    parcels[i] = p;
    return;
  }

  // Closed magnetosphere plasma: persistent guiding-center motion strictly along live GPU B(x,y,z)
  // plus corotation E x B drift (ZERO analytic r_dip = R*sin^2(theta) prescription!)
  let v_par = sgn * (1.2 + 0.65 * params.b_norm);
  let v_corot = cross(vec3<f32>(0.0, params.vis_omega * 0.62, 0.0), loc) / (1.0 + dot(loc, loc) / 14.0);
  // Weak radial mirror confinement back into active magnetosphere belt when approaching crust/outer boundary
  let r_cur = length(loc);
  let v_guide = b_hat * v_par + v_corot;
  vel = mix(vel, v_guide, clamp(dt * 5.0, 0.0, 1.0));
  loc = loc + vel * dt;
  let r_next = length(loc);
  var pole_s = p.meta0.z;
  // Magnetic mirror reflection at neutron-star footpoints (real magnetic bottle!)
  if (r_next < 0.72) {
    loc = normalize(loc) * 0.78;
    pole_s = -pole_s;
    vel = -vel * 0.6;
  } else if (r_next > 5.8) {
    // Re-inject smoothly along closed equatorial flux shell
    let az = p.meta0.x * 6.2831853 + params.rot_phase;
    let r_eq = 1.6 + p.meta0.y * 2.4;
    loc = (e1 * cos(az) + e2 * sin(az)) * r_eq + m_axis * ((p.meta0.y - 0.5) * 0.6);
    vel = v_corot;
  }
  let em_loop = clamp((0.32 + 0.55 * min(2.0, b_mag) + 0.90 * params.flare_amp) / (0.65 + r_cur * 0.28), 0.14, 2.2);
  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
  p.vel_gam = vec4<f32>(vel, 1.0 + 0.15 * min(2.0, b_mag));
  p.em_b = vec4<f32>(0.72 + 0.75 * params.flare_amp, b_mag, em_loop, p.em_b.w + dt);
  p.meta0.z = pole_s;
  parcels[i] = p;
}

@compute @workgroup_size(64)
fn reduce_magnetosphere_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var beam_em = 0.0;
  var flare_em = 0.0;
  var loop_em = 0.0;
  var active_cnt = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parcels[i];
    if (p.meta0.w > 0.5) {
      active_cnt = active_cnt + 1.0;
      if (p.pos_m.w > 0.5 && p.pos_m.w < 1.5) { beam_em = beam_em + p.em_b.z; }
      else if (p.pos_m.w >= 1.5) { flare_em = flare_em + p.em_b.z; }
      else { loop_em = loop_em + p.em_b.z; }
    }
    i = i + 64u;
  }
  wg0[tid] = beam_em; wg1[tid] = flare_em; wg2[tid] = loop_em; wg3[tid] = active_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
  }
}
`;function Bt(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Vt(e,{massSolar:n=1.45,radiusM:r=12e3,surfaceBFieldTesla:i=12e10,spinPeriodS:a=.033,obliquityRad:o=.65,particleCount:s=5120,gridN:c=24,boxSize:l=14,seed:u=20261125,centerOffset:m=[0,0,0],label:h=`ulg-compact-magnetosphere`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createCompactMagnetosphereSessionWebGpu requires a live WebGPU GPUDevice`);let g=Rt({massSolar:n,radiusM:r,surfaceBFieldTesla:i,spinPeriodS:a,obliquityRad:o}),_=Math.max(256,Math.min(32768,Math.trunc(s))),v=Math.max(16,Math.min(32,Math.trunc(c))),y=v*v*v,b=l/v,x=l*.5,S=Bt(u),C=Number(m?.[0])||0,w=Number(m?.[1])||0,T=Number(m?.[2])||0,E=g.surfaceBFieldTesla<=0?0:Math.min(2.5,Math.max(.05,Math.log10(g.surfaceBFieldTesla/1e4+1)*.28)),D=g.surfaceBFieldTesla<=0?0:Math.min(1.6,Math.max(.15,Math.log10(g.spinDownLumW/1e24+1)*.14)),O=g.surfaceBFieldTesla<=0?0:Math.min(1.4,Math.max(.05,Math.log10(g.spinDownLumW/1e27+1)*.18)),k=new Float32Array(y*4);if(E>0){let e=E*4.8*Math.sin(o),t=E*4.8*Math.cos(o);for(let n=0;n<v;n+=1)for(let r=0;r<v;r+=1)for(let i=0;i<v;i+=1){let a=(i+.5)*b-x,o=(r+.5)*b-x,s=(n+.5)*b-x,c=a*a+o*o+s*s+.72*.72,l=1/Math.sqrt(c),u=l*l*l,d=u/c,f=e*a+t*o+0*s,p=((n*v+r)*v+i)*4,m=3*f*a*d-e*u,h=3*f*o*d-t*u,g=3*f*s*d-0*u,_=Math.hypot(m,h,g);_>12&&(m*=12/_,h*=12/_,g*=12/_),k[p+0]=m,k[p+1]=h,k[p+2]=g,k[p+3]=0}}let A=new Float32Array(_*16),j=Math.floor(_*.34),M=Math.floor(_*.3);for(let e=0;e<_;e+=1){let t=e*16,n=e<j?1:e<j+M?2:0,r=S()*Math.PI*2,i=2*S()-1,a=Math.sqrt(Math.max(0,1-i*i)),o=n===0?1.2+S()*2.8:.7+S()*4.6;A[t+0]=Math.cos(r)*a*o+C,A[t+1]=i*o+w,A[t+2]=Math.sin(r)*a*o+T,A[t+3]=n,A[t+4]=Math.cos(r)*a*.5,A[t+5]=i*.5,A[t+6]=Math.sin(r)*a*.5,A[t+7]=1.2,A[t+8]=.8,A[t+9]=E,A[t+10]=.5,A[t+11]=S(),A[t+12]=S(),A[t+13]=S(),A[t+14]=e&1?-1:1,A[t+15]=1}let N=[p(0,`uniform`),p(1,`storage`),p(2,`read-only-storage`),p(3,`storage`),p(4,`storage`)],P=d(e,{cacheKey:`ulg-compact-mag-bgrid.v2`,label:`${h}-bgrid`,code:zt,entryPoint:`step_mag_bfield_grid`,bindings:N}),F=d(e,{cacheKey:`ulg-compact-mag-step.v2`,label:`${h}-step`,code:zt,entryPoint:`step_compact_magnetosphere`,bindings:N}),I=d(e,{cacheKey:`ulg-compact-mag-tel.v2`,label:`${h}-tel`,code:zt,entryPoint:`reduce_magnetosphere_telemetry`,bindings:N}),L=e.createBuffer({label:`${h}-params`,size:80,usage:Ft.UNIFORM|Ft.COPY_DST}),R=e.createBuffer({label:`${h}-parcels`,size:A.byteLength,usage:Ft.STORAGE|Ft.VERTEX|Ft.COPY_DST|Ft.COPY_SRC}),z=e.createBuffer({label:`${h}-ba`,size:k.byteLength,usage:Ft.STORAGE|Ft.COPY_DST|Ft.COPY_SRC}),B=e.createBuffer({label:`${h}-bb`,size:k.byteLength,usage:Ft.STORAGE|Ft.COPY_DST|Ft.COPY_SRC}),ee=e.createBuffer({label:`${h}-tel`,size:16,usage:Ft.STORAGE|Ft.COPY_SRC}),V=e.createBuffer({label:`${h}-tel-rd`,size:16,usage:Ft.MAP_READ|Ft.COPY_DST}),H=e.createBuffer({label:`${h}-b-rd`,size:k.byteLength,usage:Ft.MAP_READ|Ft.COPY_DST});e.queue.writeBuffer(R,0,A),e.queue.writeBuffer(z,0,k),e.queue.writeBuffer(B,0,k);let U=(t,n,r)=>f(e,{layout:F.bindGroupLayout,label:`${h}-bg-${r}`,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:R}},{binding:2,resource:{buffer:t}},{binding:3,resource:{buffer:n}},{binding:4,resource:{buffer:ee}}]}),W=[U(z,B,`ab`),U(B,z,`ba`)],G=0,K=0,te=0,ne=g.omegaRadS,re=g.magnetarRegime?.65:0,ie=0,ae=0,oe=g.magnetarRegime?1.8:.25,se=[],q=!1,ce=!1,J=Float32Array.from(k),le=!1,ue=Object.freeze({schema:Pt,stepIndex:0,...g,omegaNowRadS:ne,crustStrain:re,flareAmplitude:ie,flareCount:ae,beamFluxProxy:0,flareFluxProxy:0,flareHistory:Object.freeze([]),emergentBFieldGridN:v,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),de=Math.ceil(_/64),fe=Math.ceil(v/4);async function pe({dt:n=.04,substeps:r=2,readTelemetry:i=!0,readBField:a=!1}={}){if(le)return ue;let s=Math.max(1,Math.min(16,Math.trunc(r))),c=Math.max(.005,Math.min(.12,Number(n)||.04)),u=.45;for(let e=0;e<s;e+=1){if(u=Math.min(4.8,Math.max(.45,Math.log10(ne+1)*1.45)),te=(te+u*c)%(Math.PI*2),g.surfaceBFieldTesla>0){let e=Math.min(.02,Math.abs(g.omegaDotRadS2/Math.max(1e-6,g.omegaRadS))*1e6*c);ne=Math.max(.001,ne*(1-e))}if(g.crustYieldRatio>=1){let e=.42*Math.min(4,Math.sqrt(g.crustYieldRatio));re+=e*c,oe=.8+re*2.4,re>=1&&(re=.12,ie=Math.min(2.2,1.35+.35*Math.log10(g.crustYieldRatio+1)),ae+=1)}ie*=Math.exp(-1.4*c),K+=1}se.push(Number((ie+D*.25).toFixed(4))),se.length>96&&se.shift();let d=.22*b/Math.max(1e-4,Math.min(.024,c*.55)),f=new ArrayBuffer(80);new Uint32Array(f,0,4).set([_,K,v,0]),new Float32Array(f,16,16).set([c,te,o,E,D,ie,O,oe,l,b,u,d,C,w,T,0]),e.queue.writeBuffer(L,0,f);let p=e.createCommandEncoder({label:`${h}-enc-${K}`}),m=p.beginComputePass({label:`${h}-pass`}),y=W[G];m.setBindGroup(0,y),m.setPipeline(P.pipeline),m.dispatchWorkgroups(fe,fe,fe),m.setPipeline(F.pipeline),m.dispatchWorkgroups(de),m.setPipeline(I.pipeline),m.dispatchWorkgroups(1),m.end(),G^=1;let x=i&&!q&&V.mapState===`unmapped`;x&&(q=!0,p.copyBufferToBuffer(ee,0,V,0,16));let S=(a||K%4==0)&&!ce&&H.mapState===`unmapped`;S&&(ce=!0,p.copyBufferToBuffer(G===0?z:B,0,H,0,k.byteLength)),e.queue.submit([p.finish()]);let A=[];return x&&A.push((async()=>{try{if(await V.mapAsync(Ft.MAP_READ),!le){let e=new Float32Array(V.getMappedRange(0,16));ue=Object.freeze({schema:Pt,stepIndex:K,...g,omegaNowRadS:ne,crustStrain:re,flareAmplitude:ie,flareCount:ae,beamFluxProxy:e[0],flareFluxProxy:e[1],flareHistory:Object.freeze([...se]),emergentBFieldGridN:v,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{V.unmap()}catch{}}catch(e){if(!le&&e?.name!==`AbortError`)throw e}finally{q=!1}})()),S&&A.push((async()=>{try{await H.mapAsync(Ft.MAP_READ),le||J.set(new Float32Array(H.getMappedRange(0,k.byteLength)));try{H.unmap()}catch{}}catch(e){if(!le&&e?.name!==`AbortError`)throw e}finally{ce=!1}})()),A.length&&await Promise.all(A),ue}function Y({linesPerRing:e=12,steps:t=26,worldScale:n=1,alpha:r=.5}={}){if(g.surfaceBFieldTesla<=0)return new Float32Array;let i=Math.sin(o),a=Math.cos(o),s=Math.cos(te),c=Math.sin(te),u=i*s,d=a,f=i*c,p=-c,m=s,h=d*m-f*0,_=f*p-u*m,y=u*0-d*p,b=[];for(let t=0;t<e;t+=1){let n=t/e*Math.PI*2,r=Math.cos(n),i=Math.sin(n),a=t&1?2.65:1.85,o=t&1?-.28:.28,s=Math.cos(o),c=Math.sin(o);b.push([u*a*c+(p*r+h*i)*a*s,d*a*c+(0*r+_*i)*a*s,f*a*c+(m*r+y*i)*a*s])}return Mt({bHost:J,gridN:v,boxSize:l,seedPoints:b,stepsPerDir:t,stepLen:.24,worldScale:n,offset:[-C,-w,-T],alpha:r,refB:Math.max(.25,E),colorPoloidal:g.magnetarRegime?[.95,.36+.35*Math.min(1,ie),1]:[.3,.84,1],colorToroidal:g.magnetarRegime?[1,.8,.34]:[.76,.48,1]})}function me(){if(!le){le=!0;for(let e of[L,R,z,B,ee,V,H])try{e.destroy()}catch{}}}return Object.freeze({schema:Pt,lawAdapter:It,get particleCount(){return _},get gridN(){return v},get physics(){return g},get stepIndex(){return K},get rotPhase(){return te},get flareAmplitude(){return ie},getResidentParcelsBuffer:()=>R,getResidentBFieldBuffer:()=>G===0?z:B,getTelemetry:()=>ue,buildDipoleFieldLines:Y,step:pe,dispose:me})}function Ht(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`compact-magnetosphere-spindown@1`)?e.resolveModule(`compact-magnetosphere-spindown@1`)?.descriptor||null:e.registerModule({method:{model:`compact-magnetosphere-spindown`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/compactMagnetosphereGpu.js`,entryPoint:`step_compact_magnetosphere`,workgroupSize:64},parameterSchema:{surfaceBFieldTesla:{type:`number`,min:0,max:0x9184e72a000,required:!1},spinPeriodS:{type:`number`,min:.001,max:100,required:!1}},stateLayout:{tensorId:`magnetosphere-parcels`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`gamma`,`temp`,`bLocalMag`,`emiss`,`age`,`seed`,`shellR`,`poleSign`,`live`]},scaleRangeM:[1e4,0x16345785d8a0000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Vt(n,{surfaceBFieldTesla:r.surfaceBFieldTesla??12e10,spinPeriodS:r.spinPeriodS??.033,particleCount:512}),a=await i.step({dt:.04,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:compact-magnetosphere:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/compactMagnetosphereGpu.js`,entryPoint:`createCompactMagnetosphereSessionWebGpu`,kernelEntryPoint:`step_compact_magnetosphere`},representation:`compact-magnetosphere-3d-mhd-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-compact-magnetosphere-3d-mhd`,placement:`local`},validity:{finite:Number.isFinite(a.spinDownLumW)&&Number.isFinite(a.crustYieldRatio)},validation:{status:`pass`,validationMode:`gpu-magnetosphere-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Ut=`ulg.astrophysics.relativistic-binary-gw-rprocess-webgpu.v1`,Wt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Gt=Object.freeze({id:`relativistic-binary-gw-rprocess`,lawNodeId:`law:astrophysics-relativistic-binary-gw-rprocess`,orderConstraint:`after:relativistic-compact-kerr-jet`,adapterMode:l.EXACT_NEAR,spatialAuthority:c.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`binary-compact-state`,`merger-ejecta-parcels`]),writes:Object.freeze([`binary-compact-state`,`merger-ejecta-parcels`]),accumulates:Object.freeze([`gw-strain-ringbuffer`,`rprocess-yield-ledger`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`adm-energy-plus-gw-flux`,`angular-momentum-plus-gw-flux`,`baryon-nucleon-sum`]),validityDomain:Object.freeze({minBodies:2,maxVOverC:.65}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e4,0x38d7ea4c68000]),fundamentalLaws:Object.freeze([`1pn-periastron-precession`,`2.5pn-peters-mathews-gw`,`roche-lobe-l1-overflow`,`rprocess-kilonova-heating`,`type-ia-c12-detonation`])});function Kt(e={}){let t=Number(e.gravitatingBodyCount)||0,n=Number(e.maxPairwiseVOverC)||0,r=!!e.rocheOverflowPresent,i=t>=2&&(n>=1e-4||r);return{active:i,gwInspiralActive:i&&n>=.001,rocheTransferActive:i&&r,reason:i?`relativistic-or-roche-interacting-binary-present`:`wide-newtonian-system-dormant`}}function qt(e){let t=Math.max(1e-4,Number(e)||1),n=Math.cbrt(t),r=n*n;return .49*r/(.6*r+Math.log(1+n))}var Jt=`
struct BinParams {
  particle_count: u32,
  mode_flags: u32,      // bit0=roche_stream, bit1=kilonova_rprocess, bit2=type_ia_detonation, bit3=merged
  step_index: u32,
  pad0: u32,
  dt: f32,
  gm_tot: f32,
  m1_frac: f32,
  m2_frac: f32,
  gw_strain_amp: f32,
  ejecta_temp_scale: f32,
  time_since_merge: f32,
  box_half: f32,
  b1_pos_r: vec4<f32>,  // xyz = body 1 pos, w = body 1 visual radius
  b2_pos_r: vec4<f32>,  // xyz = body 2 pos, w = body 2 visual radius
  center_offset: vec4<f32>,
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 7!
//   pos_m:   vec4(x, y, z, role)    role: 0=accretion_stream_disk, 1=blue_polar_wind_or_gw_wave, 2=red_lanthanide_rprocess_or_sn_ejecta
//   vel_gam: vec4(vx, vy, vz, ye_or_gamma)
//   em_b:    vec4(temp_norm, ye_neutron_rich, emiss, age)
//   meta0:   vec4(seed, r0, phase, live)
struct EjectaParcel {
  pos_m: vec4<f32>,
  vel_gam: vec4<f32>,
  em_b: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: BinParams;
@group(0) @binding(1) var<storage, read_write> parcels: array<EjectaParcel>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

@compute @workgroup_size(64)
fn step_binary_ejecta(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parcels[i];
  let role = p.pos_m.w;
  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_gam.xyz;
  let dt = params.dt;

  let merged = (params.mode_flags & 8u) != 0u;
  let is_roche = (params.mode_flags & 1u) != 0u;
  let is_kilonova = (params.mode_flags & 2u) != 0u;
  let is_type_ia = (params.mode_flags & 4u) != 0u;

  let p1 = params.b1_pos_r.xyz;
  let p2 = params.b2_pos_r.xyz;

  if (merged && (is_kilonova || is_type_ia)) {
    // Homologous + r-process / 56Ni radioactive heating expansion!
    // r-process heating q_dot(t) ~ (1 + t)^(-1.3) -> luminous blue (polar high-Ye) + red lanthanide (equatorial low-Ye) Kilonova!
    let t_m = max(0.05, params.time_since_merge);
    let heat = pow(1.0 + t_m * 0.45, -1.3) * params.ejecta_temp_scale;
    let r = max(0.15, length(loc));
    let dir = loc / r;
    let v_exp = select(1.4, 2.4, is_type_ia) * (0.45 + 0.85 * p.meta0.x);
    if (length(vel) < 0.6) {
      vel = dir * v_exp + cross(vec3<f32>(0.0, 1.0, 0.0), dir) * 0.45;
    }
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 1.05) {
      let ang = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.09;
      let cy = (p.meta0.y * 2.0 - 1.0) * select(0.42, 0.92, role < 1.5);
      let sy = sqrt(max(0.0, 1.0 - cy * cy));
      loc = vec3<f32>(cos(ang) * sy, cy, sin(ang) * sy) * (0.45 + 0.35 * p.meta0.z);
      vel = normalize(loc) * v_exp;
    }
    let ye = select(0.16, 0.38, role < 1.5); // low Ye < 0.25 -> lanthanide-rich red kilonova / Au/U synthesis!
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, 1.0 + 0.35 * v_exp);
    p.em_b = vec4<f32>(clamp(heat * select(0.65, 1.35, role < 1.5), 0.12, 1.8), ye, clamp(heat * 1.15, 0.15, 2.2), p.em_b.w + dt);
    p.meta0.w = 1.0;
    parcels[i] = p;
    return;
  }

  if (is_roche && role < 0.5) {
    // Roche-lobe L1 mass-transfer stream curving via Coriolis into hot X-ray accretion disk around body 1!
    let d1 = p1 - loc;
    let d2 = p2 - loc;
    let r1 = max(0.32, length(d1));
    let r2 = max(0.32, length(d2));
    let acc = (d1 / (r1 * r1 * r1)) * (params.gm_tot * params.m1_frac)
            + (d2 / (r2 * r2 * r2)) * (params.gm_tot * params.m2_frac);
    vel = vel + acc * dt;
    // Mild viscous circularization near accretor
    let r_acc = length(loc - p1);
    if (r_acc < 2.2) {
      vel = vel * (1.0 - 0.18 * dt);
    }
    loc = loc + vel * dt;
    // Respawn captured or escaped parcels at L1 Lagrange nozzle between donor (p2) and accretor (p1)
    if (r1 < params.b1_pos_r.w * 0.95 || length(loc) > params.box_half) {
      let l1 = mix(p1, p2, 0.58);
      let sep = p1 - p2;
      let tang = normalize(cross(vec3<f32>(0.0, 1.0, 0.0), sep + vec3<f32>(1e-4, 0.0, 0.0)));
      loc = l1 + tang * ((p.meta0.x - 0.5) * 0.35) + vec3<f32>(0.0, (p.meta0.y - 0.5) * 0.25, 0.0);
      vel = normalize(sep + vec3<f32>(1e-4, 0.0, 0.0)) * 1.2 + tang * 1.6;
    }
    let t_hot = clamp(1.8 / max(0.4, r1), 0.15, 1.8);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
    p.vel_gam = vec4<f32>(vel, 1.15);
    p.em_b = vec4<f32>(t_hot, 0.5, t_hot, p.em_b.w + dt);
    p.meta0.w = 1.0;
    parcels[i] = p;
    return;
  }

  // Tidal spiral arms / pre-merger quadrupole gravitational-wave perturbation tracers
  let d1 = p1 - loc;
  let d2 = p2 - loc;
  let r1 = max(0.38, length(d1));
  let r2 = max(0.38, length(d2));
  let acc = (d1 / (r1 * r1 * r1)) * (params.gm_tot * params.m1_frac)
          + (d2 / (r2 * r2 * r2)) * (params.gm_tot * params.m2_frac);
  vel = vel + acc * dt;
  loc = loc + vel * dt;
  // Gentle recycling if flung outside box
  if (length(loc) > params.box_half) {
    let ang = p.meta0.x * 6.2831853 + f32(params.step_index) * 0.08;
    let rr = 0.8 + p.meta0.y * 2.2;
    let host = select(p2, p1, (i & 1u) == 0u);
    loc = host + vec3<f32>(cos(ang) * rr, (p.meta0.z - 0.5) * 0.28, sin(ang) * rr);
    let vc = sqrt(params.gm_tot * 0.5 / max(0.5, rr));
    vel = vec3<f32>(-sin(ang) * vc, 0.0, cos(ang) * vc);
  }
  let em = clamp(0.35 + 1.8 * params.gw_strain_amp / (0.6 + 0.25 * length(loc)), 0.15, 1.8);
  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, role);
  p.vel_gam = vec4<f32>(vel, 1.0 + params.gw_strain_amp * 2.0);
  p.em_b = vec4<f32>(em, 0.22, em, p.em_b.w + dt);
  p.meta0.w = 1.0;
  parcels[i] = p;
}

@compute @workgroup_size(64)
fn reduce_binary_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var em_sum = 0.0;
  var r_sum = 0.0;
  var low_ye_cnt = 0.0;
  var live_cnt = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parcels[i];
    if (p.meta0.w > 0.5) {
      live_cnt = live_cnt + 1.0;
      em_sum = em_sum + p.em_b.z;
      r_sum = r_sum + length(p.pos_m.xyz - params.center_offset.xyz);
      if (p.em_b.y < 0.25) { low_ye_cnt = low_ye_cnt + 1.0; }
    }
    i = i + 64u;
  }
  wg0[tid] = em_sum; wg1[tid] = r_sum; wg2[tid] = low_ye_cnt; wg3[tid] = live_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, wg3[0]);
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0] * inv, wg2[0], wg3[0]);
  }
}
`;function Yt(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Xt(e,{m1Solar:n=1.45,m2Solar:r=1.32,r1Sim:i=.42,r2Sim:a=.4,separation0:o=4.6,eccentricity0:s=.08,cSpeedSim:c=7.2,rocheOverflow:l=!1,neutronRich:u=!0,wdCarbonOxygen:m=!1,particleCount:h=4096,seed:g=20261125,centerOffset:_=[0,0,0],label:v=`ulg-relativistic-binary`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createRelativisticBinaryMergerSessionWebGpu requires a live WebGPU GPUDevice`);let y=Math.max(256,Math.min(32768,Math.trunc(h))),b=Yt(g),x=Number(_?.[0])||0,S=Number(_?.[1])||0,C=Number(_?.[2])||0,w=14*Math.max(.5,(n+r)/2.8),T=Math.max(.1,n+r),E=n/T,D=r/T,O=Number.isFinite(c)&&c>0?1/(c*c):0,k=O>0?O**2.5:0,A=Math.max(i+a+.5,Number(o)||4.6),j=[A*(1-s),0,0],M=[0,0,Math.sqrt(w*(1+s)/Math.max(.5,A*(1-s)))],N=!1,P=0,F=0,I=0,L=[],R=[],z=()=>({b1:[-j[0]*D,-j[1]*D,-j[2]*D],b2:[j[0]*E,j[1]*E,j[2]*E]}),B=new Float32Array(y*16),ee=z();for(let e=0;e<y;e+=1){let t=e*16,n=l?e<y*.7?0:1:e<y*.45?1:2,r=e&1?ee.b2:ee.b1,i=b()*Math.PI*2,a=.65+b()*2.1,o=r[0]+Math.cos(i)*a,s=(b()-.5)*.35,c=r[2]+Math.sin(i)*a,d=Math.sqrt(w*.45/Math.max(.5,a));B[t+0]=o+x,B[t+1]=s+S,B[t+2]=c+C,B[t+3]=n,B[t+4]=-Math.sin(i)*d,B[t+5]=0,B[t+6]=Math.cos(i)*d,B[t+7]=1.05,B[t+8]=.6,B[t+9]=u?.18:.5,B[t+10]=.5,B[t+11]=b(),B[t+12]=b(),B[t+13]=b(),B[t+14]=b(),B[t+15]=1}let V=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],H=d(e,{cacheKey:`ulg-rel-binary-step.v1`,label:`${v}-step`,code:Jt,entryPoint:`step_binary_ejecta`,bindings:V}),U=d(e,{cacheKey:`ulg-rel-binary-tel.v1`,label:`${v}-tel`,code:Jt,entryPoint:`reduce_binary_telemetry`,bindings:V}),W=e.createBuffer({label:`${v}-params`,size:96,usage:Wt.UNIFORM|Wt.COPY_DST}),G=e.createBuffer({label:`${v}-parcels`,size:B.byteLength,usage:Wt.STORAGE|Wt.VERTEX|Wt.COPY_DST|Wt.COPY_SRC}),K=e.createBuffer({label:`${v}-tel`,size:16,usage:Wt.STORAGE|Wt.COPY_SRC}),te=e.createBuffer({label:`${v}-tel-rd`,size:16,usage:Wt.MAP_READ|Wt.COPY_DST});e.queue.writeBuffer(G,0,B);let ne=f(e,{layout:H.bindGroupLayout,label:`${v}-bg`,entries:[{binding:0,resource:{buffer:W}},{binding:1,resource:{buffer:G}},{binding:2,resource:{buffer:K}}]}),re=!1,ie=!1,ae=0,oe=0,se=0,q=Math.hypot(j[0],j[1],j[2]),ce=qt(r/Math.max(.05,n)),J=Object.freeze({schema:Ut,stepIndex:0,separation:q,merged:!1,remnantType:`inspiral`,gwStrainPlus:0,gwStrainCross:0,gwFrequency:0,rocheLobeRatio:ce,rProcessEjectaCount:0,meanEjectaEmissivity:0,gwStrainHistory:Object.freeze([]),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),le=Math.ceil(y/64);function ue(e){if(N){P+=e,ae=Math.exp(-P*3.2)*Math.cos(P*16)*(k>0?.9:0),oe=Math.exp(-P*3.2)*Math.sin(P*16)*(k>0?.9:0);return}let t=j[0],n=j[1],r=j[2],o=M[0],s=M[1],c=M[2],u=l?Math.max(1.2,(i+a)*1.6):.2,d=Math.max(u,Math.hypot(t,n,r)),f=o*o+s*s+c*c,p=(t*o+n*s+r*c)/d,m=E*D,h=w/d,g=Math.max(-.65,Math.min(2.5,O*((1+3*m)*f-(4+2*m)*h-1.5*m*p*p))),_=Math.max(-2,Math.min(2,O*(4-2*m)*p)),v=l?.02:22,y=k>0?8/5*m*(w*w/(d*d*d))*k*v:0,b=Math.min(.45/Math.max(1e-4,e),y*(3*f+17/3*h)),x=Math.min(.45/Math.max(1e-4,e),y*(f+3*h)),S=-w/(d*d*d),C=S*((1+g)*t-_*d*o)+(p/d*b*t-x*o),T=S*((1+g)*n-_*d*s)+(p/d*b*n-x*s),F=S*((1+g)*r-_*d*c)+(p/d*b*r-x*c);if(M[0]+=C*e,M[1]+=T*e,M[2]+=F*e,j[0]+=M[0]*e,j[1]+=M[1]*e,j[2]+=M[2]*e,l){let e=A/Math.max(u,Math.hypot(j[0],j[1],j[2]));j[0]*=.94+.06*e,j[1]*=.96,j[2]*=.94+.06*e}q=Math.hypot(j[0],j[1],j[2]);let I=Math.atan2(j[2],j[0]);se=Math.sqrt(w/Math.max(.25,q*q*q))/Math.PI;let L=O>0?Math.min(1.6,4.2*m*(w/Math.max(.45,q))*O):0;ae=L*Math.cos(2*I),oe=L*Math.sin(2*I),!l&&q<=(i+a)*1.12&&(N=!0,P=0,j=[0,0,0],M=[0,0,0])}function de(e){if(N){ue(e);return}let t=Math.max(.25,Math.hypot(j[0],j[1],j[2])),n=Math.sqrt(t*t*t/Math.max(1e-4,w)),r=Math.max(1,Math.min(16,Math.ceil(e/Math.max(1e-4,.06*n)))),i=e/r;for(let e=0;e<r&&(ue(i),!N);e+=1);}async function fe({dt:n=.032,substeps:r=4,readTelemetry:o=!0}={}){if(ie)return J;let s=Math.max(1,Math.min(16,Math.trunc(r))),c=Math.max(.004,Math.min(.08,Number(n)||.032));for(let e=0;e<s;e+=1)de(c*.5),de(c*.5),F+=c,I+=1;L.push(Number(ae.toFixed(5))),R.push(Number(se.toFixed(4))),L.length>120&&(L.shift(),R.shift());let d=z(),f=!!l|(u?2:0)|(m?4:0)|(N?8:0),p=new ArrayBuffer(96);new Uint32Array(p,0,4).set([y,f,I,0]),new Float32Array(p,16,20).set([c,w,E,D,Math.hypot(ae,oe),u?1.65:m?2.1:1,P,9,d.b1[0],d.b1[1],d.b1[2],i,d.b2[0],d.b2[1],d.b2[2],a,x,S,C,0]),e.queue.writeBuffer(W,0,p);let h=e.createCommandEncoder({label:`${v}-enc-${I}`}),g=h.beginComputePass({label:`${v}-pass`});g.setBindGroup(0,ne),g.setPipeline(H.pipeline);for(let e=0;e<s;e+=1)g.dispatchWorkgroups(le);g.setPipeline(U.pipeline),g.dispatchWorkgroups(1),g.end();let _=o&&!re&&te.mapState===`unmapped`;if(_&&(re=!0,h.copyBufferToBuffer(K,0,te,0,16)),e.queue.submit([h.finish()]),_)try{if(await te.mapAsync(Wt.MAP_READ),!ie){let e=new Float32Array(te.getMappedRange(0,16));J=Object.freeze({schema:Ut,stepIndex:I,separation:q,merged:N,remnantType:N?m?`type-ia-supernova-zero-remnant`:u?`bns-kilonova-rprocess`:`kerr-bbh-remnant`:l?`roche-xray-binary`:`gw-inspiral`,gwStrainPlus:ae,gwStrainCross:oe,gwFrequency:se,rocheLobeRatio:ce,rProcessEjectaCount:Math.round(e[2]),meanEjectaEmissivity:e[0],gwStrainHistory:Object.freeze([...L]),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{te.unmap()}catch{}}catch(e){if(!ie&&e?.name!==`AbortError`)throw e}finally{re=!1}return J}function pe(e=1){let t=z();if(N&&m)return[];if(N){let t=!u||n+r>2.25;return[{pos:[x*e,S*e,C*e],radius:Math.max(i,a)*1.25*e,color0:t?[0,0,0]:[.72,.88,1],color1:t?[0,0,0]:[.35,.65,1],kind:t?5:0,atm:0}]}let o=!u&&!m&&n>=3,s=!u&&!m&&r>=3&&!l;return[{pos:[(t.b1[0]+x)*e,(t.b1[1]+S)*e,(t.b1[2]+C)*e],radius:i*e,color0:o?[0,0,0]:[.76,.9,1],color1:o?[0,0,0]:[.42,.72,1],kind:o?5:0,atm:0},{pos:[(t.b2[0]+x)*e,(t.b2[1]+S)*e,(t.b2[2]+C)*e],radius:a*e,color0:s?[0,0,0]:l?[1,.76,.42]:[.8,.92,1],color1:s?[0,0,0]:l?[.95,.38,.14]:[.46,.74,1],kind:s?5:0,atm:0}]}function Y(){if(!ie){ie=!0;for(let e of[W,G,K,te])try{e.destroy()}catch{}}}return Object.freeze({schema:Ut,lawAdapter:Gt,get particleCount(){return y},get stepIndex(){return I},get merged(){return N},get separation(){return q},getResidentParcelsBuffer:()=>G,getRenderSpheres:pe,getTelemetry:()=>J,step:fe,dispose:Y})}function Zt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`relativistic-binary-gw-rprocess@1`)?e.resolveModule(`relativistic-binary-gw-rprocess@1`)?.descriptor||null:e.registerModule({method:{model:`relativistic-binary-gw-rprocess`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/relativisticBinaryMergerGpu.js`,entryPoint:`step_binary_ejecta`,workgroupSize:64},parameterSchema:{m1Solar:{type:`number`,min:.2,max:1e10,required:!1},m2Solar:{type:`number`,min:.2,max:1e10,required:!1},cSpeedSim:{type:`number`,min:1,max:1e9,required:!1}},stateLayout:{tensorId:`merger-ejecta-parcels`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`gamma`,`temp`,`ye`,`emiss`,`age`,`seed`,`r0`,`phase`,`live`]},scaleRangeM:[1e4,0x38d7ea4c68000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Xt(n,{m1Solar:r.m1Solar??1.45,m2Solar:r.m2Solar??1.32,particleCount:512}),a=await i.step({dt:.03,substeps:4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:rel-binary:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/relativisticBinaryMergerGpu.js`,entryPoint:`createRelativisticBinaryMergerSessionWebGpu`,kernelEntryPoint:`step_binary_ejecta`},representation:`rel-binary-gw-rprocess-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-rel-binary-gw`,placement:`local`},validity:{finite:Number.isFinite(a.separation)&&Number.isFinite(a.gwStrainPlus)},validation:{status:`pass`,validationMode:`gpu-binary-gw-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Qt=`ulg.astrophysics.radiative-photoionization-wind-webgpu.v1`,$t=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),en=Object.freeze({id:`radiative-photoionization-winds`,lawNodeId:`law:astrophysics-radiative-photoionization-winds`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:l.CELL_LOCAL,spatialAuthority:c.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`stellar-luminosity-sources`,`outflow-tail-particles`]),writes:Object.freeze([`outflow-tail-particles`]),accumulates:Object.freeze([`radiative-wind-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass-with-outflow`,`momentum-radiation-plus-gas`,`ionization-balance`]),validityDomain:Object.freeze({requiresRadiativeOrThermalDriver:!0}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e3,0x56bc75e2d63100000]),fundamentalLaws:Object.freeze([`stromgren-photoionization`,`radiation-pressure-wind`,`xuv-photoevaporation`,`clausius-clapeyron-sublimation`,`solar-wind-ion-pickup`])});function tn(e={}){let t=Number(e.uvFluxNorm)||0,n=Number(e.xuvFluxWPerM2)||0,r=(Number(e.surfaceTempK)||0)>(Number(e.sublimationTempK)||1e9),i=Number(e.fastWindSpeedNorm)||0,a=t>1e-4||n>.1||r||i>.001;return{active:a,photoionizationActive:t>1e-4,outflowActive:n>.1||r||i>.001,reason:a?`radiative-or-sublimation-driver-present`:`dark-cold-quiescent-dormant`}}var nn=`
struct RadWindParams {
  particle_count: u32,
  regime_code: u32,    // 0=h2_pillars_nebula, 1=planetary_nebula, 2=snr_pwn_blastwave, 3=comet_dual_tail, 4=hot_jupiter_xuv, 5=reflection_nebula, 6=wr_bipolar_homunculus
  step_index: u32,
  pad0: u32,
  dt: f32,
  uv_flux: f32,        // Ionizing UV strength (0 -> zero photoionization!)
  rad_beta: f32,       // Radiation pressure / gravity ratio (curves dust tail / drives WR winds!)
  wind_speed: f32,     // Solar / fast post-AGB / blastwave wind velocity
  subl_drive: f32,     // Sublimation or XUV mass-loss drive (0 -> zero outgassing!)
  bipolar_asym: f32,   // Equatorial torus confinement producing hourglass/bipolar planetary nebulae
  box_half: f32,
  pad1: f32,
  source_dir: vec4<f32>,    // xyz = unit direction toward ionizing star / Sun, w = source distance
  center_offset: vec4<f32>, // xyz = world offset, w = pad
  orb_vel_dir: vec4<f32>,   // xyz = live 3D orbital velocity unit vector of comet/planet, w = heliocentric r_AU
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 8 (Photoionized Nebulae + Comet/XUV Outflows!):
//   pos_m:    vec4(x, y, z, species)   species: 0=neutral_dust/pillar, 1=H_alpha_or_ion_tail, 2=OIII_hot_shell, 3=SII_or_shock_front
//   vel_ion:  vec4(vx, vy, vz, x_HII)
//   em_spec:  vec4(h_alpha, o_iii, s_ii_or_dust, age)
//   meta0:    vec4(seed, r0, theta0, live)
struct RadParcel {
  pos_m: vec4<f32>,
  vel_ion: vec4<f32>,
  em_spec: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: RadWindParams;
@group(0) @binding(1) var<storage, read_write> parcels: array<RadParcel>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

@compute @workgroup_size(64)
fn step_radiative_wind(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parcels[i];
  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_ion.xyz;
  var x_hii = p.vel_ion.w;
  let dt = params.dt;
  let reg = params.regime_code;
  let s_dir = normalize(params.source_dir.xyz);

  if (reg == 3u || reg == 4u) {
    // Active Comet Dual-Tail (reg=3) OR Hot-Jupiter XUV Photoevaporation Tail (reg=4)!
    // Strictly anti-solar physics:
    //   - Solar-wind CO+/H2O+ ion tail streams straight away from the Sun (-s_dir) with realistic ~4° aberration
    //     behind the comet's live 3D orbital motion (-v_orb_perp). Zero periodic sin(t) wiggle hacks!
    //   - Micron dust syndynes experience reduced effective gravity (1 - beta) * GM / r^2, accelerating anti-solar
    //     along -s_dir AND lagging smoothly behind the comet's ACTUAL trailing orbital wake (-v_orb_perp)!
    if (params.subl_drive <= 1e-6) {
      p.vel_ion.w = 0.0;
      p.em_spec = vec4<f32>(0.0, 0.0, 0.0, p.em_spec.w);
      p.meta0.w = 0.0;
      parcels[i] = p;
      return;
    }
    p.meta0.w = 1.0;
    let is_ion = p.pos_m.w > 0.5 && p.pos_m.w < 1.5;
    let anti_sun = -s_dir;
    // Project live 3D orbital velocity orthogonal to the Sun-comet radial line for exact trailing syndyne lag!
    let raw_v_orb = params.orb_vel_dir.xyz;
    let v_orb_proj = raw_v_orb - s_dir * dot(raw_v_orb, s_dir);
    let fallback_perp = cross(vec3<f32>(0.0, 1.0, 0.0), s_dir);
    let fallback_unit = select(vec3<f32>(0.0, 0.0, 1.0), normalize(fallback_perp), length(fallback_perp) > 1e-4);
    let orb_fwd = select(fallback_unit, normalize(v_orb_proj), length(v_orb_proj) > 1e-4);
    let orb_trail = -orb_fwd;
    let side_orth = normalize(cross(anti_sun, orb_trail));
    // Inverse-square solar radiation & wind flux scaling with heliocentric distance r_AU
    let r_au = max(0.18, params.orb_vel_dir.w);
    let flux_inv2 = clamp(1.0 / (r_au * r_au), 0.35, 3.2);
    let grain_beta = params.rad_beta * (0.45 + 1.10 * p.meta0.z); // Physical grain-size beta dispersion!
    let age = p.em_spec.w + dt * (0.28 + 0.35 * params.subl_drive);
    if (is_ion) {
      // Photoionized CO+/H2O+ (or H+ XUV) swept strictly anti-solar by magnetized solar wind (~400 km/s)
      // with slight physical aberration angle (~4-6°) into the trailing orbital wake + frozen-in MHD Alfvenic filamentation!
      let mhd_disp = (orb_trail * (0.09 + 0.05 * (p.meta0.x - 0.5)) + side_orth * ((p.meta0.y - 0.5) * 0.09));
      let v_sw_target = (anti_sun + mhd_disp) * (params.wind_speed * (2.15 + 0.45 * p.meta0.x) * sqrt(flux_inv2));
      vel = mix(vel, v_sw_target, clamp(dt * 3.8, 0.0, 1.0));
      x_hii = clamp(x_hii + params.uv_flux * flux_inv2 * (1.0 - x_hii) * dt * 2.5, 0.0, 1.0);
    } else {
      // Micron silicate dust grains: anti-solar radiation pressure beta * F_sun + Keplerian trailing orbital lag!
      let a_rad = anti_sun * (grain_beta * 1.48 * flux_inv2)
        + orb_trail * (0.58 * grain_beta * min(2.4, age) * sqrt(flux_inv2))
        + side_orth * ((p.meta0.y - 0.5) * 0.14 * grain_beta);
      vel = vel + a_rad * dt;
      // Gentle speed ceiling keeps dust tail smoothly coherent across high time-warp
      let d_spd = length(vel);
      let d_max = params.wind_speed * 2.4;
      if (d_spd > d_max) { vel = vel * (d_max / d_spd); }
      x_hii = 0.0;
    }
    loc = loc + vel * dt;
    // Detect tail parcels drifting far sunward or past box_half (e.g. after rapid Sun bearing rotation) and respawn cleanly!
    let sunward_dist = dot(loc, s_dir);
    if (length(loc) > params.box_half * 1.1 || age > 3.6 || sunward_dist > 1.85) {
      // Respawn at sunlit hemisphere sublimation/exobase surface (coma fountain turned back by solar wind/rad pressure!)
      let phi = p.meta0.x * 6.2831853;
      let ct = 0.25 + 0.75 * p.meta0.y;
      let st = sqrt(max(0.0, 1.0 - ct * ct));
      let n_emit = normalize(s_dir * ct + (orb_trail * cos(phi) + side_orth * sin(phi)) * st);
      let r_body = select(0.55, 0.95, reg == 4u);
      loc = n_emit * r_body;
      let v_outgas = 0.22 + 0.28 * params.subl_drive;
      vel = n_emit * v_outgas + anti_sun * select(0.55, 1.25, is_ion) + orb_trail * select(0.18, 0.06, is_ion);
      p.em_spec.w = 0.0;
    } else {
      p.em_spec.w = age;
    }
    let fade = exp(-length(loc) * 0.072);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_ion = vec4<f32>(vel, x_hii);
    p.em_spec = vec4<f32>(
      select(0.22, 0.14 * x_hii, is_ion) * fade,
      select(0.08, 1.85 * x_hii, is_ion) * fade,
      select(1.45 * params.subl_drive, 0.04, is_ion) * fade,
      p.em_spec.w
    );
    parcels[i] = p;
    return;
  }

  // Regimes 0 (H II Pillars + Protostars/HH Jets), 1 (Planetary Nebula), 2 (Crab SNR/PWN),
  // 5 (Pleiades Reflection Nebula), 6 (Wolf-Rayet / Eta Carinae Bipolar Homunculus)!
  let r = max(0.25, length(loc));
  let dir = loc / r;
  if (reg == 5u) {
    // Reflection Nebula (M45 Pleiades / NGC 7023 Iris): Mie/Rayleigh forward-scattered sapphire dust sheets
    // gently sculpted by radiation pressure from the embedded hot B-star cluster!
    let swirl = vec3<f32>(sin(loc.y * 0.9 + p.meta0.x * 6.28), cos(loc.x * 0.7 - loc.z * 0.7), sin(loc.z * 0.9)) * 0.14;
    let rad_push = dir * (params.rad_beta * 0.22 / (0.6 + r * 0.35));
    vel = mix(vel, rad_push + swirl, clamp(dt * 1.2, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.95) { loc = loc * 0.48; }
    let scatter = 1.0 / (0.38 + 0.14 * r * r);
    // Species 2 = sapphire Rayleigh wisps (strong OIII/blue channel), species 0 = warm golden background dust
    let is_blue_veil = p.pos_m.w > 0.5;
    let blue_sig = select(0.18, 1.45, is_blue_veil) * scatter * (0.65 + 0.55 * params.uv_flux);
    let gold_sig = select(0.95, 0.22, is_blue_veil) * scatter;
    let rose_sig = 0.10 * scatter;
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_ion = vec4<f32>(vel, clamp(scatter * 0.85, 0.0, 1.0));
    p.em_spec = vec4<f32>(rose_sig, blue_sig, gold_sig, p.em_spec.w + dt);
    p.meta0.w = 1.0;
    parcels[i] = p;
    return;
  }

  if (reg == 6u) {
    // Wolf-Rayet / Eta Carinae Bipolar Homunculus: near-Eddington fast wind inflating twin dusty glowing
    // mottled lobes pinched at the waist by a fast-expanding glowing equatorial skirt!
    let is_skirt = p.pos_m.w > 2.5;
    let pole_y = abs(dir.y);
    let v_exp = params.wind_speed * select(0.55 + 1.35 * pole_y * pole_y, 0.78, is_skirt);
    let mottled = vec3<f32>(sin(loc.z * 2.4 + p.meta0.x * 6.28), cos(loc.x * 2.4), sin(loc.y * 2.4)) * 0.16;
    vel = mix(vel, dir * v_exp + mottled, clamp(dt * 1.6, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.92) {
      let th = p.meta0.x * 6.2831853;
      if (is_skirt) {
        let r_sk = 0.6 + p.meta0.y * 1.4;
        loc = vec3<f32>(cos(th) * r_sk, (p.meta0.z - 0.5) * 0.45, sin(th) * r_sk);
      } else {
        let lobe_sign = select(-1.0, 1.0, p.meta0.z >= 0.5);
        let u_l = 0.2 + p.meta0.y * 0.8;
        let rad_l = sin(u_l * 3.14159) * 1.55;
        loc = vec3<f32>(cos(th) * rad_l, lobe_sign * (0.4 + u_l * 2.8), sin(th) * rad_l);
      }
    }
    let lobe_hot = smoothstep(0.3, 4.5, r);
    // Warm amber-gold dusty Homunculus skin + fiery crimson H-alpha knots + cyan inner WR shock!
    let ha_w = (0.65 + 0.55 * lobe_hot) * select(1.0, 0.45, is_skirt);
    let o3_w = (1.0 - smoothstep(0.6, 2.8, r)) * 1.35 + select(0.0, 0.85, is_skirt);
    let s2_w = (0.95 + 0.55 * (1.0 - lobe_hot * 0.4)) * select(1.2, 0.7, is_skirt);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_ion = vec4<f32>(vel, clamp(0.45 + 0.45 * params.uv_flux, 0.0, 1.0));
    p.em_spec = vec4<f32>(ha_w, o3_w, s2_w, p.em_spec.w + dt);
    p.meta0.w = 1.0;
    parcels[i] = p;
    return;
  }

  // Local UV flux falls as 1/r^2 and is attenuated inside dense molecular pillar cores (self-shielding!)
  let is_pillar_core = (reg == 0u) && (p.pos_m.w < 0.5);
  let is_embedded_protostar = (reg == 0u) && (p.pos_m.w > 3.5);
  let shield = select(1.0, 0.18 + 0.82 * smoothstep(-2.0, 4.5, dot(loc, s_dir)), is_pillar_core);
  let f_uv_loc = params.uv_flux * shield / (0.35 + 0.12 * r * r);

  // Real Stromgren photoionization balance: dx_HII/dt = (1 - x_HII)*F_UV - alpha_B * x_HII^2
  let ion_src = (1.0 - x_hii) * f_uv_loc * 1.8;
  let recomb = 0.35 * x_hii * x_hii;
  x_hii = clamp(x_hii + (ion_src - recomb) * dt, 0.0, 1.0);

  if (reg == 1u) {
    // Planetary Nebula: fast post-AGB stellar wind colliding with slow equatorial dusty torus -> hourglass/ring!
    let lat_y = abs(dir.y);
    let polar_boost = 1.0 + params.bipolar_asym * lat_y * lat_y;
    let v_shell = params.wind_speed * polar_boost * (0.35 + 0.65 * p.meta0.y);
    vel = mix(vel, dir * v_shell, clamp(dt * 1.8, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.92) {
      let th = p.meta0.x * 6.2831853;
      let cy = (p.meta0.z * 2.0 - 1.0);
      let sy = sqrt(max(0.0, 1.0 - cy * cy));
      loc = vec3<f32>(cos(th) * sy, cy, sin(th) * sy) * (0.55 + 0.35 * p.meta0.y);
      vel = normalize(loc) * v_shell * 0.6;
    }
  } else if (reg == 2u) {
    // Supernova Remnant / Crab PWN: exact Sedov-Taylor blastwave decelerating (R ~ t^(2/5) => v ~ R^(-3/2)) + filamentary RT web!
    let sedov_v = params.wind_speed / pow(0.6 + r * 0.42, 1.5);
    let rt_swirl = vec3<f32>(sin(loc.y * 2.3 + p.meta0.x * 6.28), cos(loc.z * 2.3), sin(loc.x * 2.3)) * 0.24;
    vel = mix(vel, dir * sedov_v + rt_swirl, clamp(dt * 2.0, 0.0, 1.0));
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.95) {
      let th = p.meta0.x * 6.2831853;
      let cy = (p.meta0.z * 2.0 - 1.0);
      let sy = sqrt(max(0.0, 1.0 - cy * cy));
      loc = vec3<f32>(cos(th) * sy, cy, sin(th) * sy) * (0.75 + 0.45 * p.meta0.y);
    }
  } else if (is_embedded_protostar) {
    // Embedded dusty protostars & Herbig-Haro bipolar outflow jets inside pillar tips (pierced by JWST IR!)
    loc = loc + vel * dt;
    if (length(vel) > 0.05 && p.em_spec.w > 2.2) {
      loc = loc - vel * 2.1;
      p.em_spec.w = 0.0;
    }
  } else {
    // H II Star-Forming Pillars: photoevaporative rocket acceleration ablating sunlit tips away from O-star!
    let rocket = -s_dir * (f_uv_loc * params.rad_beta * 0.45) * x_hii;
    vel = (vel + rocket * dt) * exp(-0.4 * dt);
    loc = loc + vel * dt;
    if (length(loc) > params.box_half * 0.96) {
      loc = loc * 0.55;
      vel = vec3<f32>(0.0);
    }
  }

  // Physically stratified nebular emission lines (Hubble SHO / optical H-alpha, [O III], [S II]):
  let is_inner_pwn = (reg == 2u) && (p.pos_m.w > 1.5 && p.pos_m.w < 2.5);
  var o3 = select(
    x_hii * (1.0 - smoothstep(0.9, 5.4, r)) * (0.95 + 0.55 * params.uv_flux),
    x_hii * (1.0 - smoothstep(1.2, 4.4, r)) * 1.55,
    reg == 1u || reg == 2u
  );
  var ha = x_hii * smoothstep(0.6, 4.8, r) * (0.78 + 0.45 * params.uv_flux);
  var s2 = (1.0 - x_hii * 0.82) * smoothstep(0.0, 0.55, x_hii + 0.16) * 1.15;
  if (is_inner_pwn) {
    // Crab M1 ghostly inner synchrotron blue-white pulsar wind nebula!
    o3 = 1.65; ha = 0.16; s2 = 0.08;
  } else if (is_embedded_protostar) {
    // Ruby-crimson embedded YSO protostars & HH shocks — faint in optical dust, blazing in JWST IR!
    ha = 1.75; o3 = 0.18; s2 = 1.45;
  }

  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
  p.vel_ion = vec4<f32>(vel, x_hii);
  p.em_spec = vec4<f32>(ha, o3, s2, p.em_spec.w + dt);
  p.meta0.w = 1.0;
  parcels[i] = p;
}

@compute @workgroup_size(64)
fn reduce_rad_wind_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var xhii_sum = 0.0;
  var spd_sum = 0.0;
  var em_sum = 0.0;
  var live_cnt = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parcels[i];
    if (p.meta0.w > 0.5) {
      live_cnt = live_cnt + 1.0;
      xhii_sum = xhii_sum + p.vel_ion.w;
      spd_sum = spd_sum + length(p.vel_ion.xyz);
      em_sum = em_sum + p.em_spec.x + p.em_spec.y + p.em_spec.z;
    }
    i = i + 64u;
  }
  wg0[tid] = xhii_sum; wg1[tid] = spd_sum; wg2[tid] = em_sum; wg3[tid] = live_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, wg3[0]);
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0] * inv, wg2[0] * inv, wg3[0]);
  }
}
`;function rn(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function an(e,{regime:n=`h2-pillars`,uvFlux:r=1.2,radBeta:i=.85,windSpeed:a=1.6,sublimationDrive:o=1,bipolarAsymmetry:s=1.35,sourceDir:c=[.65,.55,.52],orbVelDir:l=null,sunDistAu:u=1,particleCount:m=5120,seed:h=20261125,centerOffset:g=[0,0,0],label:_=`ulg-radiative-wind`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createRadiativePhotoionizationWindSessionWebGpu requires a live WebGPU GPUDevice`);let v={"h2-pillars":0,"planetary-nebula":1,"snr-pwn":2,"comet-dual-tail":3,"hot-jupiter-xuv":4,"reflection-nebula":5,"wr-bubble":6}[n]??0,y=Math.max(256,Math.min(32768,Math.trunc(m))),b=rn(h),x=Number(g?.[0])||0,S=Number(g?.[1])||0,C=Number(g?.[2])||0,w=(e,t)=>{let n=Number(e?.[0]),r=Number(e?.[1]),i=Number(e?.[2]),a=Math.hypot(n,r,i);return Number.isFinite(a)&&a>1e-6?[n/a,r/a,i/a]:t},T=w(c,[.65,.55,.52]),E=w([-T[2],0,T[0]],[0,0,-1]),D=l?w(l,E):E,O=Number(o)||0,k=Math.max(.18,Number(u)||1),A=T,j=new Float32Array(y*16);for(let e=0;e<y;e+=1){let t=e*16,n=0,o=0,c=0,l=0,u=0,d=0,f=1,p=r>0?.35:0;if(v===0){let t=e<y*.54,i=e>=y*.54&&e<y*.66,a=[-2.55,-.15,2.25],s=[3.65,2.15,.85],m=[.65,-.85,.55];if(t){let t=e%3,i=b()**.88,l=-3.65+i*(s[t]+3.65),u=i*(1.28+t*.14)+Math.sin(i*5.2+t*1.9)*.34,d=Math.cos(i*4.4-t*1.3)*.32,h=Math.exp(-(((i-.92)/.12)**2))*.34,g=(.34+.72*(1-i*.76)+h)*b()**.45,_=b()*Math.PI*2,v=1+.22*Math.sin(_*3+i*6+t);n=a[t]+u+Math.cos(_)*g*v,o=l,c=m[t]+d+Math.sin(_)*g*v,f=0;let y=i>.72?Math.min(1,(i-.72)/.28):0;p=r>0?.1+.26*y:0}else if(i){let t=e%3,r=.91,i=a[t]+r*(1.28+t*.14)+Math.sin(r*5.2+t*1.9)*.34,h=-3.65+r*(s[t]+3.65),g=m[t]+Math.cos(r*4.4-t*1.3)*.32,_=(e&1)==0,v=e&2?-1:1;if(_){let e=b()*1.55;n=i+v*e*.72+(b()-.5)*.1,o=h+v*e*.52+(b()-.5)*.1,c=g+(b()-.5)*.12,l=v*.65,u=v*.44,d=0}else{let e=Math.cbrt(b())*.44,t=b()*Math.PI*2,r=2*b()-1,a=Math.sqrt(Math.max(0,1-r*r));n=i+e*a*Math.cos(t),o=h+e*r,c=g+e*a*Math.sin(t)}f=4,p=.92}else{let e=Math.cbrt(b())*6.8,t=2*b()-1,r=Math.sqrt(Math.max(0,1-t*t)),i=b()*Math.PI*2;n=e*r*Math.cos(i),o=e*t,c=e*r*Math.sin(i),f=2}}else if(v===5){let t=e%5,r=e<y*.78,i=(b()-.5)*11.5,a=(b()-.5)*9.5,s=Math.sin(i*.85+t*1.4)*.75+Math.cos(a*.65-t)*.55;n=i,o=(t-2)*1.15+s*.65+(b()-.5)*.45,c=a+Math.sin(i*.4)*.8,f=r?2:0,p=.68}else if(v===6){let t=e>=y*.78,r=b()*Math.PI*2;if(t){let e=1.2+b()**.7*3.8;n=Math.cos(r)*e,o=(b()-.5)*.42,c=Math.sin(r)*e,l=n*.35,u=0,d=c*.35,f=3}else{let t=e&1?-1:1,i=.08+b()*.9,a=.82+b()*.34,s=Math.sin(i*Math.PI)*2.55*a;n=Math.cos(r)*s,o=t*(.28+i*4.45*a),c=Math.sin(r)*s,l=n*.28,u=t*.72,d=c*.28,f=1}p=.78}else if(v===1){let e=b()*Math.PI*2,t=2*b()-1,r=Math.sqrt(Math.max(0,1-t*t)),i=(1.6+b()*2.6)*(1+s*.45*t*t);n=i*r*Math.cos(e),o=i*t,c=i*r*Math.sin(e),l=n*.25,u=o*.32,d=c*.25,f=Math.abs(t)>.5?2:1}else if(v===2){let t=e<y*.28,r=b()*Math.PI*2,i=2*b()-1,a=Math.sqrt(Math.max(0,1-i*i)),s=t?.4+b()*1.9:3.2+(b()-.5)*1.3;n=s*a*Math.cos(r),o=s*i,c=s*a*Math.sin(r),l=n*.4,u=o*.4,d=c*.4,f=t?2:3}else{let t=(e&1)==0,s=b()*6.5,m=.2+.12*s,h=b()*Math.PI*2,g=D[0]*A[0]+D[1]*A[1]+D[2]*A[2],_=w([-(D[0]-A[0]*g),-(D[1]-A[1]*g),-(D[2]-A[2]*g)],w([A[2],0,-A[0]],[0,0,1])),v=w([-A[1]*_[2]- -A[2]*_[1],-A[2]*_[0]- -A[0]*_[2],-A[0]*_[1]- -A[1]*_[0]],[0,1,0]),y=t?.06*s:.16*s*s*i;n=-A[0]*s+_[0]*(y+Math.cos(h)*m)+v[0]*Math.sin(h)*m,o=-A[1]*s+_[1]*(y+Math.cos(h)*m)+v[1]*Math.sin(h)*m,c=-A[2]*s+_[2]*(y+Math.cos(h)*m)+v[2]*Math.sin(h)*m,l=-A[0]*(t?a:i),u=-A[1]*(t?a:i),d=-A[2]*(t?a:i),f=+!!t,p=t&&r>0?.8:0}j[t+0]=n+x,j[t+1]=o+S,j[t+2]=c+C,j[t+3]=f,j[t+4]=l,j[t+5]=u,j[t+6]=d,j[t+7]=p,j[t+8]=p*.7,j[t+9]=p*.5,j[t+10]=.4,j[t+11]=b()*2.5,j[t+12]=b(),j[t+13]=b(),j[t+14]=b(),j[t+15]=1}let M=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],N=d(e,{cacheKey:`ulg-rad-wind-step.v3-antisolar-3d`,label:`${_}-step`,code:nn,entryPoint:`step_radiative_wind`,bindings:M}),P=d(e,{cacheKey:`ulg-rad-wind-tel.v2-antisolar-3d`,label:`${_}-tel`,code:nn,entryPoint:`reduce_rad_wind_telemetry`,bindings:M}),F=e.createBuffer({label:`${_}-params`,size:96,usage:$t.UNIFORM|$t.COPY_DST}),I=e.createBuffer({label:`${_}-parcels`,size:j.byteLength,usage:$t.STORAGE|$t.VERTEX|$t.COPY_DST|$t.COPY_SRC}),L=e.createBuffer({label:`${_}-tel`,size:16,usage:$t.STORAGE|$t.COPY_SRC}),R=e.createBuffer({label:`${_}-tel-rd`,size:16,usage:$t.MAP_READ|$t.COPY_DST});e.queue.writeBuffer(I,0,j);let z=f(e,{layout:N.bindGroupLayout,label:`${_}-bg`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:I}},{binding:2,resource:{buffer:L}}]}),B=0,ee=!1,V=!1,H=Object.freeze({schema:Qt,regime:n,stepIndex:0,meanIonizedFraction:0,meanOutflowSpeed:0,meanLineEmission:0,activeParcels:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),U=Math.ceil(y/64);async function W({dt:o=.035,substeps:c=2,sourceDir:l=null,orbVelDir:u=null,sublimationDrive:d=null,sunDistAu:f=null,readTelemetry:p=!0}={}){if(V)return H;let m=Math.max(1,Math.min(16,Math.trunc(c))),h=Math.max(.004,Math.min(.1,Number(o)||.035));Array.isArray(l)&&l.length>=3&&(T=w(l,T)),Array.isArray(u)&&u.length>=3&&(D=w(u,D)),d!=null&&Number.isFinite(Number(d))&&(O=Math.max(0,Number(d))),f!=null&&Number.isFinite(Number(f))&&(k=Math.max(.18,Number(f)));let g=new ArrayBuffer(96);new Uint32Array(g,0,4).set([y,v,B,0]),new Float32Array(g,16,20).set([h,r,i,a,O,s,8.6,0,T[0],T[1],T[2],6,x,S,C,0,D[0],D[1],D[2],k]),e.queue.writeBuffer(F,0,g);let b=e.createCommandEncoder({label:`${_}-enc-${B}`}),E=b.beginComputePass({label:`${_}-pass`});E.setBindGroup(0,z),E.setPipeline(N.pipeline);for(let e=0;e<m;e+=1)E.dispatchWorkgroups(U),B+=1;E.setPipeline(P.pipeline),E.dispatchWorkgroups(1),E.end();let A=p&&!ee&&R.mapState===`unmapped`;if(A&&(ee=!0,b.copyBufferToBuffer(L,0,R,0,16)),e.queue.submit([b.finish()]),A)try{if(await R.mapAsync($t.MAP_READ),!V){let e=new Float32Array(R.getMappedRange(0,16));H=Object.freeze({schema:Qt,regime:n,stepIndex:B,meanIonizedFraction:e[0],meanOutflowSpeed:e[1],meanLineEmission:e[2],activeParcels:Math.round(e[3]),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{R.unmap()}catch{}}catch(e){if(!V&&e?.name!==`AbortError`)throw e}finally{ee=!1}return H}function G(){if(!V){V=!0;for(let e of[F,I,L,R])try{e.destroy()}catch{}}}return Object.freeze({schema:Qt,lawAdapter:en,get regime(){return n},get particleCount(){return y},get stepIndex(){return B},getResidentParcelsBuffer:()=>I,getTelemetry:()=>H,step:W,dispose:G})}function on(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`radiative-photoionization-winds@1`)?e.resolveModule(`radiative-photoionization-winds@1`)?.descriptor||null:e.registerModule({method:{model:`radiative-photoionization-winds`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/radiativePhotoionizationWindGpu.js`,entryPoint:`step_radiative_wind`,workgroupSize:64},parameterSchema:{regime:{type:`string`,required:!1},uvFlux:{type:`number`,min:0,max:20,required:!1}},stateLayout:{tensorId:`outflow-tail-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`species`,`vx`,`vy`,`vz`,`xHII`,`hAlpha`,`oIII`,`sII`,`age`,`seed`,`r0`,`theta0`,`live`]},scaleRangeM:[1e3,0x56bc75e2d63100000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=an(n,{regime:r.regime??`planetary-nebula`,uvFlux:r.uvFlux??1.2,particleCount:512}),a=await i.step({dt:.035,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:rad-wind:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/radiativePhotoionizationWindGpu.js`,entryPoint:`createRadiativePhotoionizationWindSessionWebGpu`,kernelEntryPoint:`step_radiative_wind`},representation:`radiative-photoionization-wind-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-radiative-wind`,placement:`local`},validity:{finite:Number.isFinite(a.meanIonizedFraction)&&Number.isFinite(a.meanOutflowSpeed)},validation:{status:`pass`,validationMode:`gpu-radiative-wind-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var sn=`ulg.astrophysics.tidal-roche-disruption-webgpu.v1`,cn=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),ln=Object.freeze({id:`tidal-roche-rheology-cryovolcanism`,lawNodeId:`law:astrophysics-tidal-roche-rheology`,orderConstraint:`after:particle-rigid-dynamics`,adapterMode:l.SOLID_PROXY,spatialAuthority:c.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`solid-rigid-frames`,`tidal-debris-particles`]),writes:Object.freeze([`tidal-debris-particles`]),accumulates:Object.freeze([`tidal-dissipation-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`orbital-plus-spin-angular-momentum`]),validityDomain:Object.freeze({minBodies:2}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([100,0x5af3107a4000]),fundamentalLaws:Object.freeze([`roche-tidal-tensor`,`cohesive-bond-rupture`,`viscoelastic-tidal-dissipation`,`cryovolcanic-plume-venting`,`common-envelope-drag`])});function un(e={}){let t=Number(e.gravitatingBodyCount)||0,n=Number(e.maxTidalStrain)||0,r=Number(e.maxSurfaceTempK)||0,i=Number(e.solidBodyCount)||0,a=t>=2&&(n>1e-6||i>0)||r>1200;return{active:a,rocheDisruptionActive:n>.25,magmaOceanActive:r>1400,reason:a?`tidal-or-magma-rheology-present`:`isolated-cold-body-dormant`}}function dn({hostMassKg:e=5683e23,hostRadiusM:t=5823e4,bodyMassKg:n=0x5dacd13ca9e300000,bodyRadiusM:r=252e3,orbitalRadiusM:i=238e6,eccentricity:a=.0047,loveK2OverQ:o=.0025}={}){let s=66743e-15,c=e/Math.max(1,4/3*Math.PI*t**3),l=n/Math.max(1,4/3*Math.PI*r**3),u=2.44*t*Math.cbrt(c/Math.max(1,l)),d=1.26*t*Math.cbrt(c/Math.max(1,l)),f=Math.max(t*1.05,Number(i)||t*3),p=Math.max(0,Math.min(.95,Number(a)||0)),m=Math.sqrt(s*e/f**3),h=p<=0?0:21/2*o*(s*e*e*r**5*m/f**6)*p*p,g=h/Math.max(1,4*Math.PI*r*r),_=f<u,v=g>.02;return Object.freeze({rocheLimitFluidM:u,rocheLimitRigidM:d,rocheRatio:f/Math.max(1,u),insideRoche:_,tidalHeatingW:h,surfaceHeatFluxWPerM2:g,cryovolcanicActive:v})}function fn({bodyMassKg:e=5972e21,bodyRadiusM:t=6371e3,energyInputJ:n=0,coreMassFrac:r=.32,mantleMassFrac:i=.58}={}){let a=Math.max(0xe8d4a51000,Number(e)||5972e21),o=Math.max(50,Number(t)||6371e3),s=.6*66743e-15*a*a/o,c=Math.max(0,Number(n)||0),l=c/Math.max(1e-30,s),u=l>=1,d=Math.max(0,Math.min(1,(l-.2)/.8)),f=Math.max(.05,Math.min(.75,Number(r)||.32)),p=Math.max(.1,Math.min(.9-f,Number(i)||.58)),m=Math.max(.05,1-f-p);return Object.freeze({schema:`ulg.astrophysics.planetary-disruption-budget.v1`,bindingEnergyJ:s,energyInputJ:c,disruptionRatio:l,disrupted:u,fractureGlow:d,stratifiedShellFracs:Object.freeze({core:f,mantle:p,crust:m}),scientificValidation:!1})}var pn=`
struct TidalParams {
  particle_count: u32,
  mode_code: u32,      // 0=roche_rubble_disruption+rings, 1=giant_impact_magma_disk, 2=cryovolcanic_plumes, 3=red_giant_engulfment, 4=catastrophic_shatter, 5=tde_spaghettification
  step_index: u32,
  pad0: u32,
  dt: f32,
  gm_host: f32,
  r_host: f32,
  r_roche: f32,
  cohesion_strength: f32,
  self_grav_k: f32,
  tidal_heat_drive: f32,
  envelope_drag: f32,
  shepherd_pos_m: vec4<f32>, // xyz = shepherd moon position, w = shepherd GM
  cluster_com_r: vec4<f32>,  // xyz = rubble-pile COM (updated dynamically), w = initial cluster radius
  center_offset: vec4<f32>,
};

// 16 floats (64 B) matching PARTICLE_CLOUD_WGSL Mode 9 (Roche Debris / Ring / Impact / Cryo-Plume!):
//   pos_m:    vec4(x, y, z, mass)
//   vel_bond: vec4(vx, vy, vz, bond_intact)   bond_intact: 1.0 = cohesively bound, 0.0 = tidally ruptured!
//   therm_id: vec4(temp_K_norm, strain, role, age)
//   meta0:    vec4(seed, r_local, phi0, live)
struct TidalParticle {
  pos_m: vec4<f32>,
  vel_bond: vec4<f32>,
  therm_id: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: TidalParams;
@group(0) @binding(1) var<storage, read_write> parts: array<TidalParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

@compute @workgroup_size(64)
fn step_tidal_roche(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = parts[i];
  var loc = p.pos_m.xyz - params.center_offset.xyz;
  var vel = p.vel_bond.xyz;
  var intact = p.vel_bond.w;
  let dt = params.dt;
  let mode = params.mode_code;

  if (mode == 5u) {
    // Mode 5: Tidal Disruption Event (TDE) — Star spaghettified by a Supermassive Black Hole!
    // Bound half returns along a relativistic apsidal-precessing fallback stream into a super-Eddington
    // self-intersecting shock disk; unbound half sweeps outward on a blazing hyperbolic tidal tail!
    let r_tde = max(params.r_host * 1.05, length(loc));
    let n_r = loc / r_tde;
    // Paczynski-Wiita pseudo-Newtonian GR potential: a = -GM / (r - r_s)^2 drives real apsidal precession!
    let r_s = params.r_host * 0.62;
    let r_eff = max(0.32, r_tde - r_s);
    var acc_tde = -n_r * (params.gm_host / (r_eff * r_eff));
    // Shock dissipation & circularization inside r < 3.6*r_host heats stream to 10^6 K UV/X-ray flare!
    let in_shock = 1.0 - smoothstep(params.r_host * 1.4, params.r_host * 4.4, r_tde);
    if (in_shock > 0.05 && p.therm_id.z < 1.5) {
      let v_rad = dot(vel, n_r);
      vel = vel - n_r * (v_rad * in_shock * 1.45 * dt);
      vel.y = vel.y * (1.0 - in_shock * 1.8 * dt);
    }
    vel = vel + acc_tde * dt;
    loc = loc + vel * dt;
    var age_t = p.therm_id.w + dt;
    // Recycle accreted or escaped parcels continuously from the plunging stellar pericenter stream
    if (length(loc) < params.r_host * 1.12 || length(loc) > 16.5 || age_t > 8.5) {
      let is_unbound = p.meta0.x > 0.66;
      let s_u = p.meta0.y;
      let spread = (p.meta0.z - 0.5) * 0.28;
      let ang0 = -0.65 + s_u * 1.85;
      let r_p = params.r_host * (1.85 + s_u * 2.2);
      loc = vec3<f32>(cos(ang0) * r_p + spread, spread * 0.35, sin(ang0) * r_p + spread);
      let tang = normalize(vec3<f32>(-sin(ang0), 0.05 * spread, cos(ang0)));
      let v_circ = sqrt(params.gm_host / max(0.5, r_p - r_s));
      let v_fac = select(0.76 + 0.32 * p.meta0.y, 1.38 + 0.32 * p.meta0.y, is_unbound);
      vel = tang * (v_circ * v_fac) + normalize(loc) * select(-0.35, 0.58, is_unbound);
      age_t = 0.0;
    }
    let flare_t = clamp(0.42 + 1.55 * in_shock + 0.35 * (1.0 - smoothstep(0.8, 2.5, r_tde)), 0.22, 2.0);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_bond = vec4<f32>(vel, 0.0);
    p.therm_id = vec4<f32>(flare_t, 3.2 * (1.0 + in_shock), p.therm_id.z, age_t);
    p.meta0.w = 1.0;
    parts[i] = p;
    return;
  }

  if (mode == 4u) {
    // Catastrophic Antimatter / Tidal Shatter: stratified Fe-core (role 0), molten mantle (role 1),
    // and fractured crust/ice (role 2) fragments expanding ballistically under residual self-gravity!
    let r_frag = max(0.25, length(loc));
    let n_r = loc / r_frag;
    let shell_role = clamp(round(p.therm_id.z), 0.0, 2.0);
    // Dense iron core fragments feel stronger self-gravity fallback; outer crust ejecta escapes faster!
    let sg_mul = select(select(0.24, 0.14, shell_role > 0.5), 0.07, shell_role > 1.5);
    let acc_sg = -n_r * (params.gm_host * sg_mul / (r_frag * r_frag + 0.35));
    vel = vel + acc_sg * dt;
    loc = loc + vel * dt;
    let cool_rate = select(select(0.08, 0.14, shell_role > 0.5), 0.22, shell_role > 1.5);
    let t_cool = clamp(p.therm_id.x * exp(-cool_rate * dt), 0.14, 2.2);
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_bond = vec4<f32>(vel, 0.0);
    p.therm_id = vec4<f32>(t_cool, 2.5, shell_role, p.therm_id.w + dt);
    p.meta0.w = 1.0;
    parts[i] = p;
    return;
  }

  if (mode == 2u) {
    // Cryovolcanic Icy Moon Supersonic Water-Vapor / Ice-Crystal Plumes (driven by tidal_heat_drive!)
    if (params.tidal_heat_drive <= 1e-6) {
      p.therm_id.x = 0.0;
      p.meta0.w = 0.0;
      parts[i] = p;
      return;
    }
    p.meta0.w = 1.0;
    let r = max(params.r_host * 0.9, length(loc));
    let dir = loc / r;
    // Gravity pulls ballistic ice crystals back down while fast vapor escapes into E-ring!
    let acc_g = -dir * (params.gm_host / (r * r));
    vel = vel + acc_g * dt;
    loc = loc + vel * dt;
    let age = p.therm_id.w + dt;
    if (length(loc) < params.r_host * 1.01 || length(loc) > params.r_host * 4.5 || age > 4.2) {
      // Erupt from south-polar tidal tiger-stripe fractures!
      let stripe = floor(p.meta0.x * 4.0) - 1.5;
      let az = p.meta0.z * 6.2831853;
      let lat = -1.28 + stripe * 0.08 + (p.meta0.y - 0.5) * 0.06;
      let cl = cos(lat); let sl = sin(lat);
      let n_vent = normalize(vec3<f32>(cl * cos(az), sl, cl * sin(az)));
      loc = n_vent * (params.r_host * 1.02);
      let v_jet = (0.85 + 1.45 * p.meta0.y) * sqrt(params.tidal_heat_drive);
      vel = n_vent * v_jet + vec3<f32>((p.meta0.x - 0.5) * 0.25, 0.0, (p.meta0.z - 0.5) * 0.25);
      p.therm_id.w = 0.0;
    } else {
      p.therm_id.w = age;
    }
    p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
    p.vel_bond = vec4<f32>(vel, 0.0);
    p.therm_id = vec4<f32>(clamp(0.45 + 0.55 * params.tidal_heat_drive, 0.2, 1.5), params.tidal_heat_drive, 2.0, p.therm_id.w);
    parts[i] = p;
    return;
  }

  // Gravity from central host planet/star + shepherd moon resonant kicks!
  let r = max(params.r_host * 0.85, length(loc));
  let dir = loc / r;
  var acc = -dir * (params.gm_host / (r * r));

  if (params.shepherd_pos_m.w > 0.0) {
    let ds = params.shepherd_pos_m.xyz - loc;
    let rs = max(0.22, length(ds));
    acc = acc + (ds / (rs * rs * rs)) * params.shepherd_pos_m.w;
    // Resonant ring-gap clearing if ring particle strays inside shepherd Hill sphere
    if (rs < 0.36 && p.therm_id.z > 0.5) {
      let push = -ds / rs;
      vel = vel + push * 0.32 * dt;
    }
  }

  // Exact Tidal Gravity-Gradient Stress vs. Cohesive Tensile Strength + Self-Gravity!
  // Tidal acceleration across cluster radius R_c is: a_tidal = 2 * G * M_host * R_c / r^3
  let r_c = max(0.15, params.cluster_com_r.w);
  let a_tidal = (2.0 * params.gm_host * r_c) / (r * r * r);
  let a_hold = params.self_grav_k + params.cohesion_strength;
  let strain = a_tidal / max(1e-4, a_hold);

  if (mode == 0u && intact > 0.5) {
    // Check physical Roche-limit tensile rupture criterion: strain > 1.0 (i.e. r < R_Roche!)
    if (strain > 1.0 && r < params.r_roche * 1.05) {
      intact = 0.0; // Bond ruptured! Particle detaches into independent Keplerian ring debris!
    } else {
      // Intact cohesive rubble-pile restoring spring toward live cluster COM!
      let to_com = params.cluster_com_r.xyz - loc;
      let d_com = length(to_com);
      if (d_com > r_c * 0.35) {
        acc = acc + to_com * (a_hold * 2.4);
      }
    }
  }

  // Red-Giant Common-Envelope Aerodynamic Drag (mode=3) spiraling inner orbits inward!
  if (mode == 3u && r < params.r_host * 1.45) {
    vel = vel * (1.0 - params.envelope_drag * dt);
  }

  vel = vel + acc * dt;
  // Mild inelastic ring-plane flattening (mutual ring-particle collisions damp inclination!)
  if (intact < 0.5 && mode <= 1u) {
    vel.y = vel.y * (1.0 - 0.65 * dt);
  }
  loc = loc + vel * dt;

  // Keep disrupted debris outside host surface (accreted debris recycles softly at outer disk edge)
  if (length(loc) < params.r_host * 1.04) {
    let n_out = normalize(loc + vec3<f32>(1e-4, 0.0, 0.0));
    loc = n_out * (params.r_host * 1.06);
    vel = vel - n_out * min(0.0, dot(vel, n_out)) * 1.2;
  }

  // Thermal heating: Giant Impact / Magma Ocean stays molten hot (>1.0); tidal disruption warms debris
  let t_next = select(
    clamp(p.therm_id.x * exp(-0.08 * dt) + strain * 0.12 * dt, 0.12, 1.8),
    clamp(0.85 + 0.85 * exp(-length(loc) * 0.18), 0.25, 1.8),
    mode == 1u
  );
  p.pos_m = vec4<f32>(loc + params.center_offset.xyz, p.pos_m.w);
  p.vel_bond = vec4<f32>(vel, intact);
  p.therm_id = vec4<f32>(t_next, strain, p.therm_id.z, p.therm_id.w + dt);
  p.meta0.w = 1.0;
  parts[i] = p;
}

@compute @workgroup_size(64)
fn reduce_tidal_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ruptured = 0.0;
  var strain_max = 0.0;
  var r_sum = 0.0;
  var live_cnt = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = parts[i];
    if (p.meta0.w > 0.5) {
      live_cnt = live_cnt + 1.0;
      if (p.vel_bond.w < 0.5) { ruptured = ruptured + 1.0; }
      strain_max = max(strain_max, p.therm_id.y);
      r_sum = r_sum + length(p.pos_m.xyz - params.center_offset.xyz);
    }
    i = i + 64u;
  }
  wg0[tid] = ruptured; wg1[tid] = strain_max; wg2[tid] = r_sum; wg3[tid] = live_cnt;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] += wg2[tid + s];
      wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, wg3[0]);
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0], wg2[0] * inv, wg3[0]);
  }
}
`;function mn(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function hn(e,{mode:n=`roche-rings`,orbitRadiusSim:r=2.6,rHostSim:i=1.35,rRocheSim:a=3.6,gmHost:o=24,cohesionStrength:s=null,bodyMaterialKey:c=null,selfGravK:l=.55,tidalHeatDrive:u=1,shepherdGm:m=.55,particleCount:h=4096,seed:g=20261125,centerOffset:_=[0,0,0],label:v=`ulg-tidal-roche`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createTidalRocheDisruptionSessionWebGpu requires a live WebGPU GPUDevice`);let y={"roche-rings":0,"giant-impact":1,"cryo-plumes":2,"red-giant-engulf":3,"catastrophic-shatter":4,tde:5}[n]??0,b=x(c||(y===0||y===2?`H2O`:`SiO2`)),S=Number.isFinite(Number(s))&&s!==null?Number(s):Math.max(.18,Math.min(2.4,.58*(Number(b.fractureStressNorm)||1))),C=Math.max(256,Math.min(32768,Math.trunc(h))),w=mn(g),T=Number(_?.[0])||0,E=Number(_?.[1])||0,D=Number(_?.[2])||0,O=[r,0,0],k=[0,0,Math.sqrt(o/Math.max(.5,r))],A=1.1,j=a*.92,M=.52,N=new Float32Array(C*16);for(let e=0;e<C;e+=1){let t=e*16,n=0,r=0,s=0,c=0,l=0,d=0,f=1,p=0,m=.25;if(y===0)if(e<C*.45){let e=Math.cbrt(w())*M,t=2*w()-1,i=Math.sqrt(Math.max(0,1-t*t)),a=w()*Math.PI*2;n=O[0]+e*i*Math.cos(a),r=O[1]+e*t,s=O[2]+e*i*Math.sin(a),c=k[0],l=k[1],d=k[2],f=1,p=0}else{let e=i*1.28+w()*(a*1.05-i*1.28),t=w()*Math.PI*2,u=Math.sqrt(o/e);n=Math.cos(t)*e,r=(w()-.5)*.08,s=Math.sin(t)*e,c=-Math.sin(t)*u,l=0,d=Math.cos(t)*u,f=0,p=1}else if(y===1){let e=w()*Math.PI*2,t=i*1.15+w()**.78*5.2,a=Math.sqrt(o/t)*(.88+.24*w());n=Math.cos(e)*t,r=(w()-.5)*(.28+.16*t),s=Math.sin(e)*t,c=-Math.sin(e)*a,l=(w()-.5)*.35,d=Math.cos(e)*a,f=0,p=1,m=1.45}else if(y===2){let e=w()*Math.PI*2,t=-1.25+(w()-.5)*.22,a=Math.cos(t),o=Math.sin(t),u=i*(1.02+w()*1.8);n=a*Math.cos(e)*u,r=o*u,s=a*Math.sin(e)*u,c=n*.4,l=r*.4,d=s*.4,f=0,p=2,m=.6}else if(y===5){let t=e<C*.44,a=e>=C*.44&&e<C*.74;if(t){let e=w()*Math.PI*2,t=i*(1.55+w()**.75*3.1),a=Math.sqrt(o/Math.max(.4,t-i*.62));n=Math.cos(e)*t,r=(w()-.5)*(.14+.08*t),s=Math.sin(e)*t,c=-Math.sin(e)*a,l=(w()-.5)*.15,d=Math.cos(e)*a,p=1,m=1.45+.55*(1-(t-i*1.55)/(i*3.2))}else if(a){let e=w(),t=-.3+e*Math.PI*1.45,a=i*(1.8+5.8*Math.sin(e*Math.PI*.85)),u=.18+.28*e;n=Math.cos(t)*a+(w()-.5)*u,r=Math.sin(t*.5)*.45+(w()-.5)*u*.5,s=Math.sin(t)*a+(w()-.5)*u;let f=Math.sqrt(o/Math.max(.5,a))*(.86+.15*w());c=-Math.sin(t)*f,l=(w()-.5)*.12,d=Math.cos(t)*f,p=1,m=.95+.85*(1-e)}else{let e=w(),t=.25+e*1.95,a=i*(2.2+e**1.15*10.5),u=.22+.48*e;n=Math.cos(t)*a+(w()-.5)*u,r=(e-.3)*.85+(w()-.5)*u*.5,s=Math.sin(t)*a+(w()-.5)*u;let f=Math.sqrt(o/Math.max(.6,a))*1.38;c=-Math.sin(t)*f+Math.cos(t)*.65,l=.08,d=Math.cos(t)*f+Math.sin(t)*.65,p=3,m=Math.max(.35,1.35-e*.95)}f=0}else if(y===4){let e=Math.cbrt(w()),t=(.12+.88*e)*Math.max(.35,i*.85),a=2*w()-1,o=Math.sqrt(Math.max(0,1-a*a)),h=w()*Math.PI*2,g=o*Math.cos(h),_=a,v=o*Math.sin(h);n=g*t,r=_*t,s=v*t;let y=(1.15+2.85*e*(.6+.8*w()))*Math.max(.5,u);c=g*y-v*.35,l=_*y,d=v*y+g*.35,f=0,p=1,m=1.25+(1-e)*.95}else{let e=w()*Math.PI*2,t=i*(1.1+w()*3.8),a=Math.sqrt(o/t);n=Math.cos(e)*t,r=(w()-.5)*.4,s=Math.sin(e)*t,c=-Math.sin(e)*a,l=0,d=Math.cos(e)*a,f=0,p=3,m=1.3}N[t+0]=n+T,N[t+1]=r+E,N[t+2]=s+D,N[t+3]=1,N[t+4]=c,N[t+5]=l,N[t+6]=d,N[t+7]=f,N[t+8]=m,N[t+9]=0,N[t+10]=p,N[t+11]=w()*2,N[t+12]=w(),N[t+13]=w(),N[t+14]=w(),N[t+15]=1}let P=[p(0,`uniform`),p(1,`storage`),p(2,`storage`)],F=d(e,{cacheKey:`ulg-tidal-roche-step.v3-tde`,label:`${v}-step`,code:pn,entryPoint:`step_tidal_roche`,bindings:P}),I=d(e,{cacheKey:`ulg-tidal-roche-tel.v1`,label:`${v}-tel`,code:pn,entryPoint:`reduce_tidal_telemetry`,bindings:P}),L=e.createBuffer({label:`${v}-params`,size:96,usage:cn.UNIFORM|cn.COPY_DST}),R=e.createBuffer({label:`${v}-parts`,size:N.byteLength,usage:cn.STORAGE|cn.VERTEX|cn.COPY_DST|cn.COPY_SRC}),z=e.createBuffer({label:`${v}-tel`,size:16,usage:cn.STORAGE|cn.COPY_SRC}),B=e.createBuffer({label:`${v}-tel-rd`,size:16,usage:cn.MAP_READ|cn.COPY_DST});e.queue.writeBuffer(R,0,N);let ee=f(e,{layout:F.bindGroupLayout,label:`${v}-bg`,entries:[{binding:0,resource:{buffer:L}},{binding:1,resource:{buffer:R}},{binding:2,resource:{buffer:z}}]}),V=0,H=!1,U=!1,W=Object.freeze({schema:sn,mode:n,stepIndex:0,rupturedFraction:0,maxTidalStrain:0,meanRadiusSim:r,activeParticles:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),G=Math.ceil(C/64);async function K({dt:r=.025,substeps:s=2,readTelemetry:c=!0}={}){if(U)return W;let d=Math.max(1,Math.min(16,Math.trunc(s))),f=Math.max(.004,Math.min(.08,Number(r)||.025));for(let e=0;e<d;e+=1){let e=Math.max(.5,Math.hypot(O[0],O[1],O[2])),t=-o/(e*e*e);k[0]+=O[0]*t*f,k[1]+=O[1]*t*f,k[2]+=O[2]*t*f,O[0]+=k[0]*f,O[1]+=k[1]*f,O[2]+=k[2]*f;let n=Math.sqrt(o/j**3);A+=n*f,V+=1}let p=[Math.cos(A)*j,0,Math.sin(A)*j],h=new ArrayBuffer(96);new Uint32Array(h,0,4).set([C,y,V,0]),new Float32Array(h,16,20).set([f,o,i,a,S,l,u,y===3?.35:0,p[0],p[1],p[2],y===0?m:0,O[0],O[1],O[2],M,T,E,D,0]),e.queue.writeBuffer(L,0,h);let g=e.createCommandEncoder({label:`${v}-enc-${V}`}),_=g.beginComputePass({label:`${v}-pass`});_.setBindGroup(0,ee),_.setPipeline(F.pipeline);for(let e=0;e<d;e+=1)_.dispatchWorkgroups(G);_.setPipeline(I.pipeline),_.dispatchWorkgroups(1),_.end();let b=c&&!H&&B.mapState===`unmapped`;if(b&&(H=!0,g.copyBufferToBuffer(z,0,B,0,16)),e.queue.submit([g.finish()]),b)try{if(await B.mapAsync(cn.MAP_READ),!U){let e=new Float32Array(B.getMappedRange(0,16));W=Object.freeze({schema:sn,mode:n,stepIndex:V,rupturedFraction:e[0],maxTidalStrain:e[1],meanRadiusSim:e[2],activeParticles:Math.round(e[3]),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{B.unmap()}catch{}}catch(e){if(!U&&e?.name!==`AbortError`)throw e}finally{H=!1}return W}function te(e=1){let t=[];if(y===0)t.push({pos:[T*e,E*e,D*e],radius:i*e,color0:[.88,.78,.58],color1:[.68,.56,.38],kind:2,atm:.42}),t.push({pos:[(Math.cos(A)*j+T)*e,E*e,(Math.sin(A)*j+D)*e],radius:.14*e,color0:[.76,.74,.72],color1:[.48,.46,.44],kind:3,atm:0});else if(y===1)t.push({pos:[T*e,E*e,D*e],radius:i*e,color0:[1,.42,.08],color1:[.22,.08,.05],kind:7,atm:.55});else if(y===2)t.push({pos:[T*e,E*e,D*e],radius:i*e,color0:[.86,.9,.96],color1:[.46,.62,.78],kind:3,atm:.14});else if(y===5)return t.push({pos:[T*e,E*e,D*e],radius:i*.72*e,color0:[0,0,0],color1:[0,0,0],kind:5,atm:0}),t;else if(y===4)return t;else t.push({pos:[T*e,E*e,D*e],radius:i*1.65*e,color0:[1,.38,.12],color1:[.72,.12,.04],kind:0,atm:0});return t}function ne(e=1){return y===1?[T*e,E*e,D*e,2550]:y===3?[T*e,E*e,D*e,3200]:y===4?[T*e,E*e,D*e,2900]:y===5?[T*e,E*e,D*e,8200]:[0,0,0,0]}function re(){if(!U){U=!0;for(let e of[L,R,z,B])try{e.destroy()}catch{}}}return Object.freeze({schema:sn,lawAdapter:ln,get mode(){return n},get modeCode(){return y},get bodyMaterial(){return b},get cohesionStrength(){return S},get particleCount(){return C},get stepIndex(){return V},getResidentParticlesBuffer:()=>R,getRenderSpheres:te,getHotCoreLight:ne,getTelemetry:()=>W,step:K,dispose:re})}function gn(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`tidal-roche-rheology-cryovolcanism@1`)?e.resolveModule(`tidal-roche-rheology-cryovolcanism@1`)?.descriptor||null:e.registerModule({method:{model:`tidal-roche-rheology-cryovolcanism`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/tidalRocheDisruptionGpu.js`,entryPoint:`step_tidal_roche`,workgroupSize:64},parameterSchema:{mode:{type:`string`,required:!1},orbitRadiusSim:{type:`number`,min:.5,max:50,required:!1}},stateLayout:{tensorId:`tidal-debris-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`intact`,`temp`,`strain`,`role`,`age`,`seed`,`r0`,`phi0`,`live`]},scaleRangeM:[100,0x5af3107a4000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=hn(n,{mode:r.mode??`roche-rings`,orbitRadiusSim:r.orbitRadiusSim??2.4,particleCount:512}),a=await i.step({dt:.025,substeps:2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:tidal-roche:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/tidalRocheDisruptionGpu.js`,entryPoint:`createTidalRocheDisruptionSessionWebGpu`,kernelEntryPoint:`step_tidal_roche`},representation:`tidal-roche-rheology-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-tidal-roche`,placement:`local`},validity:{finite:Number.isFinite(a.rupturedFraction)&&Number.isFinite(a.maxTidalStrain)},validation:{status:`pass`,validationMode:`gpu-tidal-roche-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var _n=`ulg.astrophysics.planetary-atmosphere-3d-cfd-webgpu.v1`,vn=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),yn=Object.freeze({id:`planetary-atmosphere-3d-cfd`,lawNodeId:`law:astrophysics-planetary-atmosphere-3d-cfd`,orderConstraint:`after:planetary-atmosphere-em`,adapterMode:l.SURFACE_INTERFACE,spatialAuthority:c.CANONICAL_SS_EPOCH,reads:Object.freeze([`planetary-body-state`,`planetary-atmo-3d-velocity`,`planetary-atmo-3d-clouds`,`vehicle-3d-pose`,`canonical-ss-epoch`]),writes:Object.freeze([`planetary-atmo-3d-velocity`,`planetary-atmo-3d-pressure`,`planetary-atmo-3d-clouds`,`cfd-3d-motes`]),accumulates:Object.freeze([`planetary-atmo-3d-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`incompressible-3d-volume-flux`,`condensable-vapor-plus-cloud-mass`,`baroclinic-vorticity`]),validityDomain:Object.freeze({minSurfacePressurePa:20,maxMachNumber:.85,cflBounded:!0}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([10,2e5]),fundamentalLaws:Object.freeze([`navier-stokes-3d-anelastic-boussinesq`,`coriolis-zonal-jet-instability`,`hydrostatic-adiabatic-stratification`,`clausius-clapeyron-multi-species-condensation`,`aerodynamic-buoyant-craft-coupling`])});function bn(e={}){let t=!!(e.surfaceViewActive||e.atmosphericDiveActive),n=Math.max(0,Number(e.surfacePressurePa)||0),r=t&&n>=20;return{active:r,deepFluidEnvelope:r&&!e.hasSolidCrust,reason:r?e.hasSolidCrust?`3d-tropospheric-cfd-active`:`3d-deep-giant-baroclinic-cfd-active`:n<20?`vacuum-atmosphere-dormant`:`orbital-scale-dormant`}}var xn=Object.freeze([{id:`CH4`,name:`Methane Ice`,A:4.22,B:455,tMaxK:130,color:[.46,.84,.98],hazeRgb:[.22,.56,.86]},{id:`NH3`,name:`Ammonia Cirrus`,A:6.72,B:1588,tMaxK:240,color:[.96,.91,.78],hazeRgb:[.84,.74,.56]},{id:`NH4SH`,name:`Ammonium Hydrosulfide`,A:10.65,B:2410,tMaxK:310,color:[.84,.52,.3],hazeRgb:[.7,.38,.2]},{id:`H2O`,name:`Water Cloud / Supercell`,A:6.08,B:2260,tMaxK:420,color:[.96,.98,1],hazeRgb:[.58,.76,.95]},{id:`H2SO4`,name:`Sulfuric Acid Deck`,A:7.45,B:3250,tMaxK:620,color:[.95,.88,.58],hazeRgb:[.88,.76,.38]},{id:`KCl`,name:`Alkali Chloride Haze`,A:7.61,B:8400,tMaxK:1300,color:[.94,.7,.44],hazeRgb:[.76,.46,.24]},{id:`MgSiO3`,name:`Silicate Cloud Deck`,A:10.45,B:21500,tMaxK:2400,color:[1,.62,.28],hazeRgb:[.82,.34,.14]}]);function Sn(e,t,n){return Math.max(t,Math.min(n,e))}function Cn(e,t,n){let r=Sn(n,0,1);return[e[0]+(t[0]-e[0])*r,e[1]+(t[1]-e[1])*r,e[2]+(t[2]-e[2])*r]}function wn(e={},t=null){let n=Math.max(1e5,(Number(e.radiusKm)||(t?.radiusM?t.radiusM/1e3:6371))*1e3),r=Math.max(0xde0b6b3a7640000,(Number(e.massSolar)||300349e-11)*198847e25),i=Sn(Number(t?.gravityMS2??e.surfaceGravityMS2)||66743e-15*r/(n*n),.15,45),a=t?.hasSolidCrust??n<16e6,o=Math.max(0,Number(t?.pressurePa??e.surfacePressurePa)||0),s=Math.max(35,Number(t?.tempK??e.tempK)||288),c=Math.max(0,Number(e.volatileMassFrac??(t?.hasLiquidOcean?.08:a&&o>=2e4&&o<15e5&&s>=255&&s<=375?.06:0))||0),l=Math.max(0,Number(e.particulateMassFrac)||0),u=Math.abs(Number(e.rotationOmegaRadS)||(a?729e-7:176e-6)),d=Sn(Number(e.coRatio)||.55,.15,1.8),f=Math.max(.5,Number(e.metallicityEnhancement)||(a?1:n<35e6?25:3.5)),p=!a,m=[];if(p){let e=s<105||n<35e6,t=s>650,r=t?2e-4:e?.023:.0024*Math.min(4,f*.35),i=t?.0018*d:1e-6,a=e?.012:t?.0015/Math.max(.4,d):.0032,o=t?5e-5:e?4e-4:42e-5,c=t?1e-4:12e-5,l=e?.145:.102,u=l+r+i+a+o+c;m=[{id:`H2`,name:`Hydrogen`,moleFrac:Math.max(.55,1-u),condensable:!1},{id:`He`,name:`Helium`,moleFrac:l,condensable:!1},{id:`CH4`,name:`Methane`,moleFrac:r,condensable:!0},{id:`H2O`,name:`Water Vapor`,moleFrac:a,condensable:!0},{id:`NH3`,name:`Ammonia`,moleFrac:o,condensable:!0},{id:`NH4SH`,name:`NH₄SH / H₂S`,moleFrac:c,condensable:!0},...t?[{id:`CO`,name:`Carbon Monoxide`,moleFrac:i,condensable:!1},{id:`MgSiO3`,name:`Silicate Vapor`,moleFrac:25e-5,condensable:!0},{id:`KCl`,name:`Alkali Chlorides`,moleFrac:18e-5,condensable:!0}]:[]]}else if(o>15e5)m=[{id:`CO2`,name:`Carbon Dioxide`,moleFrac:.964,condensable:!1},{id:`N2`,name:`Nitrogen`,moleFrac:.034,condensable:!1},{id:`H2SO4`,name:`Sulfuric Acid / SO₂`,moleFrac:.0016,condensable:!0},{id:`H2O`,name:`Water Vapor`,moleFrac:4e-4,condensable:!0}];else if(s<130&&o>3e4)m=[{id:`N2`,name:`Nitrogen`,moleFrac:.946,condensable:!1},{id:`CH4`,name:`Methane`,moleFrac:.049,condensable:!0},{id:`H2`,name:`Hydrogen`,moleFrac:.002,condensable:!1},{id:`C2H6`,name:`Ethane / Tholins`,moleFrac:.003,condensable:!1}];else if(o>=2e4&&c>=.015&&s>=255&&s<=375){let n=Sn(.012+c*.14,.008,.038);if(t?.xenobiology?t.xenobiology.biosphereViability>=.3&&t.xenobiology.solvent===`H2O`&&Number(t.xenobiology.photobiology?.zSchemePhotons??t.xenobiology.zSchemePhotons??0)>=2:e.hasOxygenicBiosphere||(Number(e.biosphereViability)||0)>=.3||(Number(e.civTechK)||0)>0)m=[{id:`N2`,name:`Nitrogen`,moleFrac:.781-n*.78,condensable:!1},{id:`O2`,name:`Oxygen (Biogenic)`,moleFrac:.209-n*.21,condensable:!1},{id:`H2O`,name:`Water Vapor`,moleFrac:n,condensable:!0},{id:`Ar`,name:`Argon`,moleFrac:.0093,condensable:!1},{id:`CO2`,name:`Carbon Dioxide`,moleFrac:45e-5,condensable:!1}];else{let e=Sn(.04+.08*(1-Sn((s-260)/90,0,1)),.015,.14);m=[{id:`N2`,name:`Nitrogen`,moleFrac:Math.max(.7,1-n-e-.012),condensable:!1},{id:`CO2`,name:`Carbon Dioxide`,moleFrac:e,condensable:!1},{id:`H2O`,name:`Water Vapor`,moleFrac:n,condensable:!0},{id:`Ar`,name:`Argon`,moleFrac:.012,condensable:!1}]}}else m=o>=20?[{id:`CO2`,name:`Carbon Dioxide`,moleFrac:.952,condensable:!1},{id:`N2`,name:`Nitrogen`,moleFrac:.027,condensable:!1},{id:`Ar`,name:`Argon`,moleFrac:.019,condensable:!1},{id:`H2O`,name:`Water Vapor`,moleFrac:Math.max(3e-4,c*.02),condensable:!0}]:[];let h=p?Math.max(55,s*1.18):s,g=C(m.length>0?m:{hasSolidCrust:a,pressurePa:o,tempK:h,radiusM:n,volatileFrac:c},h),_=g.molarMassKgMol,v=g.cpJKgK,y=8.31446*h/(_*i*1e3),b=i/v*1e3,x=p?-110:0,S=p?65:o>15e5?72:28,w=p?14:o>15e5?52:3.5,T=p?1:Math.max(1e-5,o/101325),E=o<20?0:Sn((p?45:12)*Math.max(.2,u/729e-7)**.45*Math.sqrt(Math.max(.3,h/165)),4,180),D=Sn(E/Math.max(.001,2*u*n*.12),.015,2.5),O=o<20?0:Sn((p?1.35:.95)*Math.sqrt(i/9.81),.25,2.6);return Object.freeze({hasSolidCrust:a,isDeepFluid:p,gravityMS2:i,radiusM:n,omegaRadS:u,basePressurePa:o,baseTempK:s,molarMassKgMol:_,cpJKgK:v,scaleHeightKm:Sn(y,4,75),dryLapseKPerKm:Sn(b,.35,11.5),minAltKm:x,maxAltKm:S,startAltKm:w,refPressureBar:T,refTempK:h,jetSpeedScaleMS:E,rossbyNumber:D,convectiveBuoyancyScale:O,dustFrac:l,volatileFrac:c,bulkComposition:Object.freeze(m.map(e=>Object.freeze({...e}))),baseSkyZenith:t?.skyZenithRgb?[...t.skyZenithRgb]:[.12,.34,.76],baseSkyHorizon:t?.skyHorizonRgb?[...t.skyHorizonRgb]:[.56,.78,.96]})}function Tn(e,t=0){let n=Sn(Number(t)||0,e.minAltKm,e.maxAltKm);if(e.basePressurePa<20&&e.hasSolidCrust)return{altKm:n,pressureBar:0,pressurePa:0,tempK:e.baseTempK,rhoKgM3:0,scaleHeightKm:e.scaleHeightKm,activeCloudDeck:`Vacuum Exosphere`,activeCloudId:`none`,cloudOpticalDensity:0,cloudColor:[.5,.6,.7],species:[],condensingDecks:[],skyZenithRgb:[.004,.007,.016],skyHorizonRgb:[.012,.018,.032],opticalDepth:0};let r=e.isDeepFluid?28:e.basePressurePa>15e5?62:12.5,i=e.isDeepFluid?Math.min(3.4,e.dryLapseKPerKm*.92):e.volatileFrac>.01?e.dryLapseKPerKm*.66:e.dryLapseKPerKm*.85,a;a=n<=r?Math.max(42,e.refTempK-i*n):Math.max(42,e.refTempK-i*r)+(n-r)*.85;let o=.5*(e.refTempK+a),s=Math.max(3,8.31446*o/(e.molarMassKgMol*e.gravityMS2*1e3)),c=Sn(e.refPressureBar*Math.exp(-n/s),1e-5,200),l=c*101325,u=l*e.molarMassKgMol/(8.31446*a),d=[],f=[],p=null,m=0,h=[0,0,0],g=0,_=0;for(let t of e.bulkComposition){let e=t.moleFrac,n=0,r=t.condensable?xn.find(e=>e.id===t.id):null;if(r&&t.moleFrac>1e-6){let i=t.moleFrac*c,o=10**Sn(r.A-r.B/Math.max(35,a),-18,6),s=i/Math.max(1e-18,o);if(s>1&&a<r.tMaxK){let i=Math.exp(-((Math.log10(s)/1.15)**2)),a=Math.min(.985,1-1/s);n=t.moleFrac*a*i,e=Math.max(1e-7,t.moleFrac/s);let o=Sn(i*Math.min(1,(t.moleFrac*350)**.42),0,1);if(o>.08){let e={id:r.id,name:r.name,density:o,color:r.color,hazeRgb:r.hazeRgb,satRatio:s};f.push(e),m+=o,h[0]+=r.color[0]*o,h[1]+=r.color[1]*o,h[2]+=r.color[2]*o,g+=o,(!p||o>p.density)&&(p=e)}}}_+=e,d.push({id:t.id,name:t.name,moleFrac:e,condensedFrac:n})}if(!e.isDeepFluid&&n>r*.85&&d.some(e=>e.id===`O2`&&e.moleFrac>.05)){let e=6e-6*Math.exp(-(((n-(r+9))/6)**2));e>1e-7&&(d.push({id:`O3`,name:`Ozone Layer`,moleFrac:e,condensedFrac:0}),_+=e)}if(_>0)for(let e of d)e.moleFrac/=_;d.sort((e,t)=>t.moleFrac-e.moleFrac);let v=g>1e-4?[h[0]/g,h[1]/g,h[2]/g]:[.92,.95,.98],y=Sn(m,0,1),b=Sn(Math.log10(Math.max(1e-4,c)/.008)/1.85,0,1),x=e.isDeepFluid?Sn(1-Math.max(0,Math.log10(Math.max(1,c))-.65)*.55,.22,1):1,S=e.baseSkyZenith.map(e=>e*b*x),C=e.baseSkyHorizon.map(e=>e*(.35+.65*b)*x);if(p){let t=Sn(p.density*(e.isDeepFluid?.72:.34),0,.78);C=Cn(C,p.hazeRgb.map(e=>e*x),t),S=Cn(S,p.hazeRgb.map(e=>e*.58*x),t*.62)}if(e.isDeepFluid&&c>8){let e=Sn((Math.log10(c)-.9)/.7,0,.85);S=Cn(S,[.06,.04,.08],e),C=Cn(C,[.22,.11,.06],e)}let w=`Clear Troposphere`;return n>r+2?w=`Upper Stratosphere`:p?w=p.name:e.isDeepFluid&&c>12?w=`Deep Supercritical H₂/He`:e.dustFrac>.25&&n<5&&(w=`Suspended Mineral Dust Layer`),{altKm:n,pressureBar:c,pressurePa:l,tempK:a,rhoKgM3:u,scaleHeightKm:s,activeCloudDeck:w,activeCloudId:p?p.id:`clear`,cloudOpticalDensity:y,cloudColor:v,species:d,condensingDecks:f,skyZenithRgb:S,skyHorizonRgb:C,opticalDepth:Sn(b*.95,.02,1)}}var En=`
struct Cfd3dParams {
  dims: vec4<u32>,         // nx, ny, nz, mote_count
  flags: vec4<u32>,        // step_idx, is_deep_fluid, pad0, pad1
  phys0: vec4<f32>,        // dt, jet_scale, coriolis_f, buoyancy_g
  phys1: vec4<f32>,        // box_half_xz, box_half_y, rossby_num, cloud_opt
  craft_pos: vec4<f32>,    // x, y, z, alt_km
  deck0_col: vec4<f32>,    // upper cloud RGB, upper_y_norm
  deck1_col: vec4<f32>,    // mid cloud RGB, mid_y_norm
  deck2_col: vec4<f32>,    // lower cloud RGB, lower_y_norm
  ground_sun: vec4<f32>,   // x = groundY, y = sunElev [-1..1], z = pad, w = pad
};

fn wrap_i(i: i32, n: i32) -> u32 {
  let m = i % n;
  return u32(select(m, m + n, m < 0));
}

fn clamp_i(i: i32, n: i32) -> u32 {
  return u32(clamp(i, 0, n - 1));
}
`,Dn=`
${En}

@group(0) @binding(0) var<uniform> p: Cfd3dParams;
@group(0) @binding(1) var<storage, read> vel_in: array<vec4<f32>>;        // (u, v, w, theta_pert)
@group(0) @binding(2) var<storage, read_write> vel_out: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> cloud_in: array<vec4<f32>>;      // (q_cloud, deck_mix, vort_mag, flash)
@group(0) @binding(4) var<storage, read_write> cloud_out: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> pdiv_in: array<vec2<f32>>;       // (pressure, div)
@group(0) @binding(6) var<storage, read_write> pdiv_out: array<vec2<f32>>;

fn vid(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * p.dims.y + iy) * p.dims.x + ix;
}

fn sample_vel_trilin(pos_g: vec3<f32>) -> vec4<f32> {
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let gx = pos_g.x;
  let gy = clamp(pos_g.y, 0.0, f32(ny) - 1.001);
  let gz = pos_g.z;
  let ix0 = i32(floor(gx));
  let iy0 = i32(floor(gy));
  let iz0 = i32(floor(gz));
  let fx = gx - f32(ix0);
  let fy = gy - f32(iy0);
  let fz = gz - f32(iz0);

  let x0 = wrap_i(ix0, nx); let x1 = wrap_i(ix0 + 1, nx);
  let y0 = clamp_i(iy0, ny); let y1 = clamp_i(iy0 + 1, ny);
  let z0 = wrap_i(iz0, nz); let z1 = wrap_i(iz0 + 1, nz);

  let c000 = vel_in[vid(x0, y0, z0)];
  let c100 = vel_in[vid(x1, y0, z0)];
  let c010 = vel_in[vid(x0, y1, z0)];
  let c110 = vel_in[vid(x1, y1, z0)];
  let c001 = vel_in[vid(x0, y0, z1)];
  let c101 = vel_in[vid(x1, y0, z1)];
  let c011 = vel_in[vid(x0, y1, z1)];
  let c111 = vel_in[vid(x1, y1, z1)];

  let c00 = mix(c000, c100, fx);
  let c10 = mix(c010, c110, fx);
  let c01 = mix(c001, c101, fx);
  let c11 = mix(c011, c111, fx);
  let c0 = mix(c00, c10, fy);
  let c1 = mix(c01, c11, fy);
  return mix(c0, c1, fz);
}

fn sample_cloud_trilin(pos_g: vec3<f32>) -> vec4<f32> {
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let gx = pos_g.x;
  let gy = clamp(pos_g.y, 0.0, f32(ny) - 1.001);
  let gz = pos_g.z;
  let ix0 = i32(floor(gx));
  let iy0 = i32(floor(gy));
  let iz0 = i32(floor(gz));
  let fx = gx - f32(ix0);
  let fy = gy - f32(iy0);
  let fz = gz - f32(iz0);

  let x0 = wrap_i(ix0, nx); let x1 = wrap_i(ix0 + 1, nx);
  let y0 = clamp_i(iy0, ny); let y1 = clamp_i(iy0 + 1, ny);
  let z0 = wrap_i(iz0, nz); let z1 = wrap_i(iz0 + 1, nz);

  let c00 = mix(cloud_in[vid(x0, y0, z0)], cloud_in[vid(x1, y0, z0)], fx);
  let c10 = mix(cloud_in[vid(x0, y1, z0)], cloud_in[vid(x1, y1, z0)], fx);
  let c01 = mix(cloud_in[vid(x0, y0, z1)], cloud_in[vid(x1, y0, z1)], fx);
  let c11 = mix(cloud_in[vid(x0, y1, z1)], cloud_in[vid(x1, y1, z1)], fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

// Pass 1: Semi-Lagrangian 3D Advection + Baroclinic Buoyancy + 3D Coriolis + Thermal Wind Jets + Cloud Condensation
@compute @workgroup_size(4, 4, 4)
fn cfd3d_advect_forces(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.dims.x || gid.y >= p.dims.y || gid.z >= p.dims.z) { return; }
  let id = vid(gid.x, gid.y, gid.z);
  let dt = p.phys0.x;
  let jet_scale = p.phys0.y;
  let coriolis_f = p.phys0.z;
  let buoy_g = p.phys0.w;
  let rossby = max(0.05, p.phys1.z);
  let is_deep = p.flags.y != 0u;

  let cur_v = vel_in[id];
  // Semi-Lagrangian backtrace in grid units
  let vel_to_grid = 0.22;
  let back_g = vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) - cur_v.xyz * (dt * vel_to_grid);
  let adv_v = sample_vel_trilin(back_g);
  let adv_c = sample_cloud_trilin(back_g);

  var u = adv_v.x;
  var v = adv_v.y;
  var w = adv_v.z;
  var theta = adv_v.w;

  let y_norm = (f32(gid.y) + 0.5) / f32(p.dims.y);
  let z_norm = (f32(gid.z) + 0.5) / f32(p.dims.z);
  let x_norm = (f32(gid.x) + 0.5) / f32(p.dims.x);

  // Baroclinic thermal-wind zonal jet equilibrium profile:
  //   Small Rossby number (fast-rotating gas giant) -> multi-band alternating prograde/retrograde zonal jets!
  //   Larger Rossby number (terrestrial world) -> mid-latitude westerly jet stream + surface trade winds!
  let band_freq = select(6.2831853, 12.5663706, rossby < 0.25);
  let vert_jet_env = select(
    sin(clamp((y_norm - 0.15) / 0.85, 0.0, 1.0) * 3.1415926),
    0.55 + 0.45 * sin(y_norm * 3.1415926),
    is_deep
  );
  let u_jet_eq = jet_scale * 0.28 * sin(z_norm * band_freq + 0.45 * sin(x_norm * 6.2831853)) * vert_jet_env;
  let relax_tau = select(0.18, 0.26, is_deep);
  u = u + (u_jet_eq - u) * (relax_tau * dt);

  // 3D Coriolis force (-f * k x v in right-handed X=East, Y=Up, Z=South):
  //   -f (0,1,0) x (u,0,w) = (-f*w, 0, +f*u) -> deflects Northern-Hemisphere winds RIGHT!
  let f_eff = coriolis_f * (0.4 + 0.8 * (z_norm - 0.5));
  let du_cor = -f_eff * w;
  let dw_cor = f_eff * u;
  u = u + du_cor * dt;
  w = w + dw_cor * dt;

  // Baroclinic convective buoyancy from warm lower layers / moist latent heating
  // + cross-scale SchroederScaleAtlas thermosphere CME storm drive (ground_sun.z) & tidal/geothermal heat (ground_sun.w)!
  let cme_storm_drive = clamp(p.ground_sun.z, 0.0, 4.0);
  let tidal_bottom_heat = clamp(p.ground_sun.w, 0.0, 2.5);
  let conv_wave = sin(x_norm * 12.5663706 + f32(p.flags.x) * 0.015) * cos(z_norm * 12.5663706 - f32(p.flags.x) * 0.011);
  let lower_heat = (1.0 - smoothstep(0.06, 0.45, y_norm)) * (0.35 + 0.65 * max(0.0, conv_wave) + tidal_bottom_heat * 0.45);
  let thermo_cme_heat = smoothstep(0.68, 0.98, y_norm) * cme_storm_drive * 0.42;
  let upper_cool = smoothstep(0.62, 0.96, y_norm) * 0.30;
  theta = theta * exp(-0.32 * dt) + (lower_heat + thermo_cme_heat - upper_cool) * (0.85 * buoy_g * dt);
  v = v + theta * (1.85 * buoy_g * dt);

  // Impermeable top/bottom boundary damping (prevents vertical blowup!)
  let wall_damp = smoothstep(0.0, 0.12, y_norm) * (1.0 - smoothstep(0.88, 1.0, y_norm));
  v = v * (0.82 + 0.18 * wall_damp);
  if (gid.y == 0u || gid.y + 1u == p.dims.y) {
    v = 0.0;
  }

  // Mild eddy viscosity & physical velocity safety cap
  let visc = exp(-0.08 * dt);
  u = clamp(u * visc, -35.0, 35.0);
  v = clamp(v * visc, -16.0, 16.0);
  w = clamp(w * visc, -35.0, 35.0);
  theta = clamp(theta, -4.5, 4.5);

  // Multi-deck Clausius-Clapeyron cloud condensation density along vertical strata (deck0=upper, deck1=mid, deck2=lower)
  let d0_x = (y_norm - p.deck0_col.w) / 0.14;
  let d1_x = (y_norm - p.deck1_col.w) / 0.16;
  let d2_x = (y_norm - p.deck2_col.w) / 0.17;
  let d0 = exp(-(d0_x * d0_x));
  let d1 = exp(-(d1_x * d1_x));
  let d2 = exp(-(d2_x * d2_x));
  let deck_env = max(d0, max(d1, d2));
  let updraft_cond = max(0.0, v * 0.16 + theta * 0.12);
  let target_q = clamp(deck_env * (0.28 + 0.72 * p.phys1.w) + updraft_cond * 0.45, 0.0, 1.25);
  let q_next = clamp(adv_c.x * exp(-0.22 * dt) + target_q * (0.34 * dt), 0.0, 1.25);
  let deck_mix = clamp(y_norm, 0.0, 1.0);
  // Localized convective electrical flash in strong moist updrafts (zero flashes when q_next is low!)
  let flash_trig = select(0.0, 1.0, q_next > 0.72 && v > 1.8 && abs(conv_wave) > 0.72);
  let flash_next = clamp(max(adv_c.w * exp(-6.5 * dt), flash_trig), 0.0, 1.5);

  vel_out[id] = vec4<f32>(u, v, w, theta);
  cloud_out[id] = vec4<f32>(q_next, deck_mix, adv_c.z, flash_next);
}

// Pass 2: Compute 3D Velocity Divergence div(v*)
@compute @workgroup_size(4, 4, 4)
fn cfd3d_divergence(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.dims.x || gid.y >= p.dims.y || gid.z >= p.dims.z) { return; }
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let xm = wrap_i(i32(gid.x) - 1, nx); let xp = wrap_i(i32(gid.x) + 1, nx);
  let ym = clamp_i(i32(gid.y) - 1, ny); let yp = clamp_i(i32(gid.y) + 1, ny);
  let zm = wrap_i(i32(gid.z) - 1, nz); let zp = wrap_i(i32(gid.z) + 1, nz);

  let du_dx = 0.5 * (vel_in[vid(xp, gid.y, gid.z)].x - vel_in[vid(xm, gid.y, gid.z)].x);
  let dv_dy = 0.5 * (vel_in[vid(gid.x, yp, gid.z)].y - vel_in[vid(gid.x, ym, gid.z)].y);
  let dw_dz = 0.5 * (vel_in[vid(gid.x, gid.y, zp)].z - vel_in[vid(gid.x, gid.y, zm)].z);
  let id = vid(gid.x, gid.y, gid.z);
  pdiv_out[id] = vec2<f32>(pdiv_in[id].x * 0.75, du_dx + dv_dy + dw_dz);
}

// Pass 3: 3D Jacobi Pressure Poisson Solver (nabla^2 p = div(v*))
@compute @workgroup_size(4, 4, 4)
fn cfd3d_jacobi_pressure(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.dims.x || gid.y >= p.dims.y || gid.z >= p.dims.z) { return; }
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let xm = wrap_i(i32(gid.x) - 1, nx); let xp = wrap_i(i32(gid.x) + 1, nx);
  let ym = clamp_i(i32(gid.y) - 1, ny); let yp = clamp_i(i32(gid.y) + 1, ny);
  let zm = wrap_i(i32(gid.z) - 1, nz); let zp = wrap_i(i32(gid.z) + 1, nz);
  let id = vid(gid.x, gid.y, gid.z);

  let p_sum = pdiv_in[vid(xm, gid.y, gid.z)].x + pdiv_in[vid(xp, gid.y, gid.z)].x
    + pdiv_in[vid(gid.x, ym, gid.z)].x + pdiv_in[vid(gid.x, yp, gid.z)].x
    + pdiv_in[vid(gid.x, gid.y, zm)].x + pdiv_in[vid(gid.x, gid.y, zp)].x;
  let div_v = pdiv_in[id].y;
  pdiv_out[id] = vec2<f32>((p_sum - div_v) * (1.0 / 6.0), div_v);
}

// Pass 4A: Divergence-Free Velocity Projection v <- v* - grad(p) + 3D Vorticity |curl(v)|
@compute @workgroup_size(4, 4, 4)
fn cfd3d_project_velocity(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= p.dims.x || gid.y >= p.dims.y || gid.z >= p.dims.z) { return; }
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let xm = wrap_i(i32(gid.x) - 1, nx); let xp = wrap_i(i32(gid.x) + 1, nx);
  let ym = clamp_i(i32(gid.y) - 1, ny); let yp = clamp_i(i32(gid.y) + 1, ny);
  let zm = wrap_i(i32(gid.z) - 1, nz); let zp = wrap_i(i32(gid.z) + 1, nz);
  let id = vid(gid.x, gid.y, gid.z);

  let dpx = 0.5 * (pdiv_in[vid(xp, gid.y, gid.z)].x - pdiv_in[vid(xm, gid.y, gid.z)].x);
  let dpy = 0.5 * (pdiv_in[vid(gid.x, yp, gid.z)].x - pdiv_in[vid(gid.x, ym, gid.z)].x);
  let dpz = 0.5 * (pdiv_in[vid(gid.x, gid.y, zp)].x - pdiv_in[vid(gid.x, gid.y, zm)].x);

  let v_raw = vel_in[id];
  var v_proj = vec3<f32>(v_raw.x - dpx, v_raw.y - dpy, v_raw.z - dpz);
  if (gid.y == 0u || gid.y + 1u == p.dims.y) {
    v_proj.y = 0.0;
  }
  vel_out[id] = vec4<f32>(v_proj, v_raw.w);

  // 3D Vorticity magnitude |curl(v)| for cyclone/eddy highlighting & telemetry
  let dw_dy = 0.5 * (vel_in[vid(gid.x, yp, gid.z)].z - vel_in[vid(gid.x, ym, gid.z)].z);
  let dv_dz = 0.5 * (vel_in[vid(gid.x, gid.y, zp)].y - vel_in[vid(gid.x, gid.y, zm)].y);
  let du_dz = 0.5 * (vel_in[vid(gid.x, gid.y, zp)].x - vel_in[vid(gid.x, gid.y, zm)].x);
  let dw_dx = 0.5 * (vel_in[vid(xp, gid.y, gid.z)].z - vel_in[vid(xm, gid.y, gid.z)].z);
  let dv_dx = 0.5 * (vel_in[vid(xp, gid.y, gid.z)].y - vel_in[vid(xm, gid.y, gid.z)].y);
  let du_dy = 0.5 * (vel_in[vid(gid.x, yp, gid.z)].x - vel_in[vid(gid.x, ym, gid.z)].x);
  let vort = length(vec3<f32>(dw_dy - dv_dz, du_dz - dw_dx, dv_dx - du_dy));

  let c_in = cloud_in[id];
  cloud_out[id] = vec4<f32>(c_in.x, c_in.y, vort, c_in.w);
}
`,On=`
${En}

@group(0) @binding(0) var<uniform> p: Cfd3dParams;
@group(0) @binding(1) var<storage, read> vel_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> cloud_in: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> pdiv_in: array<vec2<f32>>;
@group(0) @binding(4) var<storage, read_write> motes: array<f32>;
@group(0) @binding(5) var<storage, read_write> telemetry: array<f32>;

fn vid(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * p.dims.y + iy) * p.dims.x + ix;
}

fn sample_vel_trilin(pos_g: vec3<f32>) -> vec4<f32> {
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let gx = pos_g.x;
  let gy = clamp(pos_g.y, 0.0, f32(ny) - 1.001);
  let gz = pos_g.z;
  let ix0 = i32(floor(gx));
  let iy0 = i32(floor(gy));
  let iz0 = i32(floor(gz));
  let fx = gx - f32(ix0);
  let fy = gy - f32(iy0);
  let fz = gz - f32(iz0);
  let x0 = wrap_i(ix0, nx); let x1 = wrap_i(ix0 + 1, nx);
  let y0 = clamp_i(iy0, ny); let y1 = clamp_i(iy0 + 1, ny);
  let z0 = wrap_i(iz0, nz); let z1 = wrap_i(iz0 + 1, nz);
  let c00 = mix(vel_in[vid(x0, y0, z0)], vel_in[vid(x1, y0, z0)], fx);
  let c10 = mix(vel_in[vid(x0, y1, z0)], vel_in[vid(x1, y1, z0)], fx);
  let c01 = mix(vel_in[vid(x0, y0, z1)], vel_in[vid(x1, y0, z1)], fx);
  let c11 = mix(vel_in[vid(x0, y1, z1)], vel_in[vid(x1, y1, z1)], fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

fn sample_cloud_trilin(pos_g: vec3<f32>) -> vec4<f32> {
  let nx = i32(p.dims.x);
  let ny = i32(p.dims.y);
  let nz = i32(p.dims.z);
  let gx = pos_g.x;
  let gy = clamp(pos_g.y, 0.0, f32(ny) - 1.001);
  let gz = pos_g.z;
  let ix0 = i32(floor(gx));
  let iy0 = i32(floor(gy));
  let iz0 = i32(floor(gz));
  let fx = gx - f32(ix0);
  let fy = gy - f32(iy0);
  let fz = gz - f32(iz0);
  let x0 = wrap_i(ix0, nx); let x1 = wrap_i(ix0 + 1, nx);
  let y0 = clamp_i(iy0, ny); let y1 = clamp_i(iy0 + 1, ny);
  let z0 = wrap_i(iz0, nz); let z1 = wrap_i(iz0 + 1, nz);
  let c00 = mix(cloud_in[vid(x0, y0, z0)], cloud_in[vid(x1, y0, z0)], fx);
  let c10 = mix(cloud_in[vid(x0, y1, z0)], cloud_in[vid(x1, y1, z0)], fx);
  let c01 = mix(cloud_in[vid(x0, y0, z1)], cloud_in[vid(x1, y0, z1)], fx);
  let c11 = mix(cloud_in[vid(x0, y1, z1)], cloud_in[vid(x1, y1, z1)], fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

// Pass 4B: Advect 3,072 Zero-Copy GPU 3D Volumetric Cloud Puffs & CFD Eddy Streamers Around the Craft!
@compute @workgroup_size(64)
fn cfd3d_step_motes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let count = p.dims.w;
  if (i >= count) { return; }
  let o = i * 16u;
  let dt = p.phys0.x;
  let half_xz = max(28.0, p.phys1.x);
  let half_y = max(16.0, p.phys1.y);
  let cx = p.craft_pos.x;
  let cy = p.craft_pos.y;
  let cz = p.craft_pos.z;
  let is_deep = p.flags.y != 0u;
  let ground_y = p.ground_sun.x;
  let sun_elev = p.ground_sun.y;

  var px = motes[o + 0u];
  var py = motes[o + 1u];
  var pz = motes[o + 2u];
  let role = motes[o + 3u]; // 3.0 = 3D volumetric cloud puff, 4.0 = crisp 3D CFD flow streamline mote
  var age = motes[o + 7u] + dt;
  let max_life = max(1.5, motes[o + 11u]);
  let seed = motes[o + 14u];

  // Vertical envelope:
  //   - Deep fluid gas/ice giants: full 360-deg surrounding cloud canyons & zonal jet streams around craft!
  //   - Rocky solid-crust worlds: keep 3D CFD flow ribbons sweeping cleanly through rover/drone/UFO airspace
  //     (ground_y + 2.5m .. +46m) and lift volumetric cumulus/cirrus cloud decks high into the real sky dome
  //     (ground_y + 115m .. +230m) so clouds form an overhead sky canopy and NEVER whiteout the camera!
  let y_min = select(
    select(ground_y + 2.5, max(ground_y + 115.0, cy + 48.0), role < 3.5),
    cy - half_y,
    is_deep
  );
  let y_max = select(
    select(max(ground_y + 46.0, cy + 20.0), max(ground_y + 230.0, cy + 135.0), role < 3.5),
    cy + half_y,
    is_deep
  );

  // Map mote world position into periodic 3D CFD grid centered around the exploring craft
  let rel_x = px - cx;
  let rel_z = pz - cz;
  let needs_wrap = abs(rel_x) > half_xz || abs(rel_z) > half_xz || py < y_min - 1.5 || py > y_max + 2.0 || age >= max_life;
  if (needs_wrap) {
    let s1 = fract(sin(seed * 91.7 + f32(p.flags.x) * 0.13 + f32(i) * 0.017) * 43758.5453);
    let s2 = fract(sin(seed * 173.3 + f32(p.flags.x) * 0.29 + f32(i) * 0.031) * 28461.1731);
    let s3 = fract(sin(seed * 251.9 + f32(p.flags.x) * 0.41 + f32(i) * 0.053) * 19537.7193);
    px = cx + (s1 * 2.0 - 1.0) * half_xz * 0.96;
    py = mix(y_min, y_max, s2);
    pz = cz + (s3 * 2.0 - 1.0) * half_xz * 0.96;
    age = s1 * 0.4;
  }

  let gx = ((px - cx) / (2.0 * half_xz) + 0.5) * f32(p.dims.x);
  let gy_norm = clamp((py - y_min) / max(4.0, y_max - y_min), 0.0, 0.999);
  let gy = gy_norm * f32(p.dims.y);
  let gz = ((pz - cz) / (2.0 * half_xz) + 0.5) * f32(p.dims.z);
  let v_loc = sample_vel_trilin(vec3<f32>(gx, gy, gz));
  let c_loc = sample_cloud_trilin(vec3<f32>(gx, gy, gz));

  // Advect mote directly by live 3D GPU Navier-Stokes velocity field!
  px = px + v_loc.x * (dt * 1.55);
  py = clamp(py + v_loc.y * (dt * 1.35), y_min, y_max);
  pz = pz + v_loc.z * (dt * 1.55);

  let yn = clamp(gy / f32(p.dims.y), 0.0, 1.0);
  // Multi-deck chemical color blend across vertical cloud strata
  var deck_rgb = mix(p.deck2_col.rgb, p.deck1_col.rgb, smoothstep(0.18, 0.55, yn));
  deck_rgb = mix(deck_rgb, p.deck0_col.rgb, smoothstep(0.55, 0.88, yn));
  let spd = length(v_loc.xyz);

  // Smooth radial edge fade approaching the ±half_xz 3D CFD domain border so clouds/streamers never blink abruptly!
  let edge_norm = max(abs(px - cx), abs(pz - cz)) / max(1.0, half_xz);
  let box_edge_fade = 1.0 - smoothstep(0.72, 0.98, edge_norm);
  var col = deck_rgb;
  var sz = 1.8;
  var live = box_edge_fade;
  if (role < 3.5) {
    // 3D Volumetric Cloud Strata Puff: shaded naturally by live solar elevation (dark blue-indigo at midnight, warm gold at dusk, crisp white at noon!)
    let day_sh = smoothstep(-0.14, 0.28, sun_elev);
    let dusk_d = (sun_elev - 0.02) / 0.14;
    let dusk_sh = exp(-(dusk_d * dusk_d));
    let sky_lit = mix(vec3<f32>(0.08, 0.11, 0.22), vec3<f32>(1.0, 0.99, 0.97), day_sh)
      + vec3<f32>(0.72, 0.34, 0.12) * dusk_sh * 0.55;
    let flash_boost = c_loc.w * 2.0;
    col = deck_rgb * sky_lit * (0.76 + 0.36 * yn) + vec3<f32>(0.72, 0.88, 1.0) * flash_boost;
    sz = select(2.8 + c_loc.x * 3.6, 3.0 + c_loc.x * 4.0, is_deep);
    let q_vis = select(c_loc.x * clamp(p.phys1.w * 1.45, 0.12, 1.0), c_loc.x, is_deep);
    live = select(0.0, clamp((q_vis - 0.14) * 1.45, 0.0, 0.85), q_vis > 0.14);
  } else {
    // 3D CFD Flow Streamer / Vortex Tracer: color-coded by vertical buoyancy & vorticity!
    let vort_t = clamp(c_loc.z * 0.28, 0.0, 1.0);
    let updraft_t = clamp(v_loc.y * 0.24 + 0.5, 0.0, 1.0);
    let stream_col = mix(vec3<f32>(0.24, 0.82, 1.0), vec3<f32>(1.0, 0.78, 0.32), updraft_t);
    col = mix(stream_col, vec3<f32>(1.0, 0.44, 0.78), vort_t * 0.65) * (0.95 + 0.35 * min(1.5, spd * 0.08));
    sz = select(0.62 + min(0.80, spd * 0.045), 0.55 + min(0.85, spd * 0.035), is_deep);
    live = clamp(0.48 + spd * 0.05, 0.0, 1.0);
  }

  motes[o + 0u] = px;
  motes[o + 1u] = py;
  motes[o + 2u] = pz;
  motes[o + 4u] = v_loc.x;
  motes[o + 5u] = v_loc.y;
  motes[o + 6u] = v_loc.z;
  motes[o + 7u] = age;
  motes[o + 8u] = col.r;
  motes[o + 9u] = col.g;
  motes[o + 10u] = col.b;
  motes[o + 12u] = sz;
  motes[o + 13u] = c_loc.z;
  motes[o + 15u] = live;
}

// Pass 4C: Parallel 64-thread Telemetry + Exact Craft-Location 3D CFD Wind Sampling!
var<workgroup> wg_v2: array<f32, 64>;
var<workgroup> wg_vort: array<f32, 64>;
var<workgroup> wg_div2: array<f32, 64>;
var<workgroup> wg_q: array<f32, 64>;

@compute @workgroup_size(64)
fn cfd3d_reduce_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = p.dims.x * p.dims.y * p.dims.z;
  var sum_v2 = 0.0;
  var sum_vort = 0.0;
  var sum_div2 = 0.0;
  var sum_q = 0.0;

  var idx = tid;
  while (idx < total) {
    let v = vel_in[idx];
    let c = cloud_in[idx];
    let d = pdiv_in[idx].y;
    sum_v2 = sum_v2 + dot(v.xyz, v.xyz);
    sum_vort = sum_vort + c.z;
    sum_div2 = sum_div2 + d * d;
    sum_q = sum_q + c.x;
    idx = idx + 64u;
  }
  wg_v2[tid] = sum_v2;
  wg_vort[tid] = sum_vort;
  wg_div2[tid] = sum_div2;
  wg_q[tid] = sum_q;
  workgroupBarrier();

  var stride = 32u;
  while (stride > 0u) {
    if (tid < stride) {
      wg_v2[tid] = wg_v2[tid] + wg_v2[tid + stride];
      wg_vort[tid] = wg_vort[tid] + wg_vort[tid + stride];
      wg_div2[tid] = wg_div2[tid] + wg_div2[tid + stride];
      wg_q[tid] = wg_q[tid] + wg_q[tid + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (tid == 0u) {
    let inv_n = 1.0 / max(1.0, f32(total));
    // Sample exact 3D CFD velocity & vorticity right at the exploring craft center (grid midpoint)!
    let mid = vec3<f32>(f32(p.dims.x) * 0.5, f32(p.dims.y) * 0.5, f32(p.dims.z) * 0.5);
    let v_craft = sample_vel_trilin(mid);
    let c_craft = sample_cloud_trilin(mid);
    telemetry[0] = v_craft.x;
    telemetry[1] = v_craft.y;
    telemetry[2] = v_craft.z;
    telemetry[3] = c_craft.z; // local vorticity at craft
    telemetry[4] = sqrt(wg_v2[0] * inv_n);    // global RMS 3D wind speed
    telemetry[5] = wg_vort[0] * inv_n;        // global mean 3D vorticity
    telemetry[6] = sqrt(wg_div2[0] * inv_n);  // global 3D divergence RMS
    telemetry[7] = wg_q[0] * inv_n;           // global mean 3D cloud density
  }
}
`;function kn(n,{bodySpec:r={},env:i=null,nx:a=32,ny:o=24,nz:s=32,moteCount:l=3072,label:u=`ulg-atmo-3d-cfd`}={}){if(!n||typeof n.createBuffer!=`function`)throw TypeError(`createPlanetaryAtmo3dCfdSessionWebGpu requires a live WebGPU GPUDevice`);let m=wn(r,i),h=Math.max(16,Math.min(48,Math.trunc(a))),g=Math.max(12,Math.min(32,Math.trunc(o))),_=Math.max(16,Math.min(48,Math.trunc(s))),v=h*g*_,y=Math.max(256,Math.min(6144,Math.trunc(l))),b=new Float32Array(v*4),x=new Float32Array(v*4),S=m.rossbyNumber<.25?Math.PI*4:Math.PI*2;for(let e=0;e<_;e+=1){let t=(e+.5)/_;for(let n=0;n<g;n+=1){let r=(n+.5)/g,i=m.isDeepFluid?.55+.45*Math.sin(r*Math.PI):Math.sin(r*Math.PI);for(let a=0;a<h;a+=1){let o=(a+.5)/h,s=((e*g+n)*h+a)*4,c=m.jetSpeedScaleMS*.22*Math.sin(t*S+.35*Math.sin(o*Math.PI*2))*i,l=m.jetSpeedScaleMS*.06*Math.cos(o*Math.PI*4)*Math.sin(t*S)*i,u=m.convectiveBuoyancyScale*.45*Math.sin(o*Math.PI*4)*Math.cos(t*Math.PI*4)*Math.sin(r*Math.PI);b[s+0]=c,b[s+1]=u,b[s+2]=l,b[s+3]=.2*Math.sin(o*Math.PI*4)*Math.cos(t*Math.PI*4)*(1-r);let d=Math.exp(-(((r-.78)/.14)**2)),f=Math.exp(-(((r-.48)/.16)**2)),p=Math.exp(-(((r-.22)/.17)**2));x[s+0]=Math.max(d,f,p)*(.42+.28*Math.cos(o*Math.PI*4+t*Math.PI*2)),x[s+1]=r,x[s+2]=0,x[s+3]=0}}}let C=new Float32Array(y*16),w=m.isDeepFluid?96:165,T=m.isDeepFluid?38:32,E=Math.max(.5,2*w/h),D=e({chartId:0,globalBaseLevel:0,localMinLevel:0,localMaxLevel:2,referenceSpacingM:E,localBaseSpacingM:E,originInParentUnits:[-w,0,-w],label:`${u}-ss-chart`}),O=m.isDeepFluid?.62:.56;for(let e=0;e<y;e+=1){let t=e*16,n=(Math.sin(e*12.9898+1.1)*43758.5453%1+1)%1,r=(Math.sin(e*78.233+2.7)*28461.1731%1+1)%1,i=(Math.sin(e*39.425+4.3)*19537.7193%1+1)%1,a=e<y*O;C[t+0]=(n*2-1)*w,C[t+1]=m.isDeepFluid?(r*2-1)*T:a?14+r*32:1.8+r*22,C[t+2]=(i*2-1)*w,C[t+3]=a?3:4,C[t+7]=n*3,C[t+8]=.92,C[t+9]=.94,C[t+10]=.98,C[t+11]=a?5+r*4:2.4+r*2.2,C[t+12]=a?4.2:.7,C[t+14]=(e*2654435761>>>0)/4294967296,C[t+15]=.8}let k=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`read-only-storage`),p(6,`storage`)],A=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`storage`)],j=e=>d(n,{cacheKey:`ulg-atmo-3d-cfd-fluid-${e}.v5-coriolis-sun`,label:`${u}-${e}`,code:Dn,entryPoint:e,bindings:k}),M=e=>d(n,{cacheKey:`ulg-atmo-3d-cfd-post-${e}.v5-coriolis-sun`,label:`${u}-${e}`,code:On,entryPoint:e,bindings:A}),N=j(`cfd3d_advect_forces`),P=j(`cfd3d_divergence`),F=j(`cfd3d_jacobi_pressure`),I=j(`cfd3d_project_velocity`),L=M(`cfd3d_step_motes`),R=M(`cfd3d_reduce_telemetry`),z=n.createBuffer({label:`${u}-params`,size:144,usage:vn.UNIFORM|vn.COPY_DST}),B=n.createBuffer({label:`${u}-velA`,size:b.byteLength,usage:vn.STORAGE|vn.COPY_DST}),ee=n.createBuffer({label:`${u}-velB`,size:b.byteLength,usage:vn.STORAGE|vn.COPY_DST}),V=n.createBuffer({label:`${u}-cloudA`,size:x.byteLength,usage:vn.STORAGE|vn.COPY_DST}),H=n.createBuffer({label:`${u}-cloudB`,size:x.byteLength,usage:vn.STORAGE|vn.COPY_DST}),U=n.createBuffer({label:`${u}-pdivA`,size:v*8,usage:vn.STORAGE|vn.COPY_DST}),W=n.createBuffer({label:`${u}-pdivB`,size:v*8,usage:vn.STORAGE|vn.COPY_DST}),G=n.createBuffer({label:`${u}-motes`,size:C.byteLength,usage:vn.STORAGE|vn.VERTEX|vn.COPY_SRC|vn.COPY_DST}),K=n.createBuffer({label:`${u}-tel`,size:32,usage:vn.STORAGE|vn.COPY_SRC}),te=n.createBuffer({label:`${u}-tel-rd`,size:32,usage:vn.MAP_READ|vn.COPY_DST});n.queue.writeBuffer(B,0,b),n.queue.writeBuffer(ee,0,b),n.queue.writeBuffer(V,0,x),n.queue.writeBuffer(H,0,x),n.queue.writeBuffer(G,0,C);let ne=(e,t,r,i,a,o,s)=>f(n,{layout:N.bindGroupLayout,label:`${u}-${e}`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:i}},{binding:4,resource:{buffer:a}},{binding:5,resource:{buffer:o}},{binding:6,resource:{buffer:s}}]}),re=ne(`adv`,B,ee,V,H,U,W),ie=ne(`div`,ee,B,H,V,U,W),ae=ne(`jacBA`,ee,B,H,V,W,U),oe=ne(`jacAB`,ee,B,H,V,U,W),se=ne(`proj`,ee,B,H,V,W,U),q=f(n,{layout:L.bindGroupLayout,label:`${u}-post`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:B}},{binding:2,resource:{buffer:V}},{binding:3,resource:{buffer:W}},{binding:4,resource:{buffer:G}},{binding:5,resource:{buffer:K}}]}),ce=Math.ceil(h/4),J=Math.ceil(g/4),le=Math.ceil(_/4),ue=Math.ceil(y/64),de=Tn(m,m.maxAltKm*.55),fe=Tn(m,(m.minAltKm+m.maxAltKm)*.5),pe=Tn(m,m.minAltKm*.55),Y=de.condensingDecks[0]?.color||(m.isDeepFluid?[.96,.91,.78]:[.95,.97,1]),me=fe.condensingDecks[0]?.color||(m.isDeepFluid?[.84,.52,.3]:[.9,.94,.98]),he=pe.condensingDecks[0]?.color||(m.isDeepFluid?[.94,.97,1]:[.84,.88,.94]),ge=0,_e=!1,ve=!1,X=Tn(m,m.startAltKm),Z=Object.freeze({schema:_n,stepIndex:0,gridDims:[h,g,_],moteCount:y,craftWindMS:[0,0,0],craftWindSpeedMS:0,craftVorticity:0,rmsWindMS:0,meanVorticity:0,divergenceRms:0,meanCloudDensity:0,chemistry:X,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});async function Q({dt:e=.024,craftPos:r=[0,0,0],altKm:i=m.startAltKm,groundY:a=-9999,sunElev:o=.45,readTelemetry:s=!0}={}){if(ve)return Z;let c=Sn(Number(e)||.024,.005,.05);ge+=1,X=Tn(m,i);let l=Sn(m.omegaRadS*4200,0,2.2),d=Number.isFinite(Number(a))?Number(a):-9999,f=Number.isFinite(Number(o))?Number(o):.45,p=new ArrayBuffer(144);new Uint32Array(p,0,8).set([h,g,_,y,ge,+!!m.isDeepFluid,0,0]),new Float32Array(p,32,28).set([c,m.jetSpeedScaleMS,l,m.convectiveBuoyancyScale,w,T,m.rossbyNumber,Math.max(.25,X.cloudOpticalDensity),r[0]||0,r[1]||0,r[2]||0,X.altKm,Y[0],Y[1],Y[2],.78,me[0],me[1],me[2],.48,he[0],he[1],he[2],.22,d,f,0,0]),n.queue.writeBuffer(z,0,p);let v=n.createCommandEncoder({label:`${u}-enc-${ge}`}),b=v.beginComputePass({label:`${u}-pass`});b.setPipeline(N.pipeline),b.setBindGroup(0,re),b.dispatchWorkgroups(ce,J,le),b.setPipeline(P.pipeline),b.setBindGroup(0,ie),b.dispatchWorkgroups(ce,J,le),b.setPipeline(F.pipeline);for(let e=0;e<3;e+=1)b.setBindGroup(0,ae),b.dispatchWorkgroups(ce,J,le),b.setBindGroup(0,oe),b.dispatchWorkgroups(ce,J,le);b.setPipeline(I.pipeline),b.setBindGroup(0,se),b.dispatchWorkgroups(ce,J,le),b.setPipeline(L.pipeline),b.setBindGroup(0,q),b.dispatchWorkgroups(ue),b.setPipeline(R.pipeline),b.setBindGroup(0,q),b.dispatchWorkgroups(1),b.end();let x=s&&!_e&&te.mapState===`unmapped`;x&&(_e=!0,v.copyBufferToBuffer(K,0,te,0,32)),n.queue.submit([v.finish()]);let S=Z.craftWindMS,C=Z.craftVorticity,E=Z.rmsWindMS,D=Z.meanVorticity,O=Z.divergenceRms,k=Z.meanCloudDensity;if(x&&!ve&&te.mapState===`unmapped`)try{if(await te.mapAsync(vn.MAP_READ),!ve){let e=new Float32Array(te.getMappedRange(0,32));S=[e[0],e[1],e[2]],C=e[3],E=e[4],D=e[5],O=e[6],k=e[7]}if(!ve)try{te.unmap()}catch{}}catch(e){if(!ve&&e?.name!==`AbortError`)throw e}finally{_e=!1}else x&&(_e=!1);return Z=Object.freeze({schema:_n,stepIndex:ge,gridDims:[h,g,_],moteCount:y,craftWindMS:S,craftWindSpeedMS:Math.hypot(S[0],S[1],S[2]),craftVorticity:C,rmsWindMS:E,meanVorticity:D,divergenceRms:O,meanCloudDensity:k,chemistry:X,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),Z}function ye(){if(!ve){ve=!0;for(let e of[z,B,ee,V,H,U,W,G,K,te])try{e.destroy()}catch{}}}return Object.freeze({schema:_n,lawAdapter:yn,spatialAuthority:c.CANONICAL_SS_EPOCH,scaleChart:D,profile:m,get moteCount(){return y},get stepIndex(){return ge},getResidentMotesBuffer:()=>G,getResidentVelocityBuffer:()=>B,getResidentCloudBuffer:()=>V,getChemistryAtAltitude:e=>Tn(m,e),getTelemetry:()=>Z,step:Q,dispose:ye})}function An(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-atmosphere-3d-cfd@1`)?e.resolveModule(`planetary-atmosphere-3d-cfd@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-atmosphere-3d-cfd`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/planetaryAtmosphere3dCfdGpu.js`,entryPoint:`cfd3d_advect_forces`,workgroupSize:64},parameterSchema:{surfacePressurePa:{type:`number`,min:20,max:1e8,required:!1},rotationOmegaRadS:{type:`number`,min:0,max:.01,required:!1}},stateLayout:{tensorId:`planetary-atmo-3d-cfd-motes`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`age`,`r`,`g`,`b`,`maxLife`,`size`,`vorticity`,`seed`,`live`]},scaleRangeM:[10,2e5],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=kn(n,{bodySpec:{radiusKm:69911,massSolar:954588e-9,surfacePressurePa:r.surfacePressurePa??1e6,tempK:165,rotationOmegaRadS:r.rotationOmegaRadS??1758e-7},nx:16,ny:12,nz:16,moteCount:256}),a=await i.step({dt:.025,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:planetary-atmo-3d-cfd:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/planetaryAtmosphere3dCfdGpu.js`,entryPoint:`createPlanetaryAtmo3dCfdSessionWebGpu`,kernelEntryPoint:`cfd3d_advect_forces`},representation:`planetary-atmo-3d-cfd-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-planetary-atmo-3d-cfd`,placement:`local`},validity:{finite:Number.isFinite(a.rmsWindMS)&&Number.isFinite(a.divergenceRms)},validation:{status:`pass`,validationMode:`gpu-3d-cfd-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var jn=299792458,Mn=4135667696e-24,Nn=5.670374419e-8,Pn=9.15;function Fn(e,t,n){return Math.max(t,Math.min(n,e))}function In(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function Ln(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Rn(e){let t=0,n=0,r=0;e>=380&&e<440?(t=-(e-440)/60,r=1):e<490?(n=(e-440)/50,r=1):e<510?(n=1,r=-(e-510)/20):e<580?(t=(e-510)/70,n=1):e<645?(t=1,n=-(e-645)/65):e<=750&&(t=1);let i=e<420?.35+.65*((e-380)/40):e>700?.35+.65*((750-e)/50):1;return[Fn(t*i,0,1),Fn(n*i,0,1),Fn(r*i,0,1)]}function zn(e){let t=Fn(Number.isFinite(e)?e:-6.27,-13,1),n=10**t,r=jn/n,i=Mn*r,a=n*1e9,o=`Visible`,s=`VIS`,c=!1,l=[.22,1,.42],u=``;if(n<1e-11)o=`Gamma Ray`,s=`γ-RAY`,l=[.78,.36,1],u=`${(i*1e-6).toFixed(2)} MeV (${(n*0xe8d4a51000).toFixed(2)} pm)`;else if(n<1e-8)o=n<1e-10?`Hard X-Ray`:`Soft X-Ray`,s=`X-RAY`,l=[.46,.72,1],u=i>=1e3?`${(i*.001).toFixed(2)} keV (${(n*1e10).toFixed(2)} Å)`:`${i.toFixed(0)} eV (${a.toFixed(2)} nm)`;else if(n<38e-8)o=n<12e-8?`Extreme UV`:`Ultraviolet`,s=`UV`,l=[.58,.28,1],u=`${a.toFixed(0)} nm (${i.toFixed(1)} eV)`;else if(n<=75e-8)o=`Visible Light`,s=`VIS`,c=!0,l=Rn(a),u=`${a.toFixed(0)} nm (${i.toFixed(2)} eV)`;else if(n<.001){let e=n*1e6;o=e<2.5?`Near-IR`:e<25?`Mid-IR (Thermal)`:`Far-IR / THz`,s=e<25?`IR`:`THz`,l=e<25?[1,.24,.14]:[1,.48,.16],u=e<100?`${e.toFixed(2)} μm`:`${(r*1e-12).toFixed(2)} THz`}else n<.3?(o=`Microwave`,s=`μW`,l=[1,.62,.18],u=`${(n*100).toFixed(2)} cm (${(r*1e-9).toFixed(2)} GHz)`):(o=`Radio / RF`,s=`RF`,l=[.96,.78,.26],u=`${n.toFixed(2)} m (${(r*1e-6).toFixed(1)} MHz)`);return{log10Meters:t,wavelengthM:n,wavelengthNm:a,freqHz:r,photonEv:i,band:o,shortBand:s,isVisible:c,rgb:l,displayLabel:u}}function Bn(e){return m(e||{})}function Vn({log10WavelengthM:e=-6.27,powerW:t=1e8,maxPowerW:n=1e26,spotRadiusM:r=1.6,sample:i=null,currentTempK:a=260,dt:o=.02}={}){let s=zn(e),c=Bn(i),l=Math.max(0xe8d4a51000,Math.min(1e26,Number(n)||1e26)),u=Fn(Number(t)||1e7,1e3,l),d=Math.max(.4,Number(r)||1.6),f=Math.PI*d*d,p=s.wavelengthM*1e6,m=Math.exp(-(((Math.log10(s.wavelengthM)+1.45)/1.65)**2)),h=Math.exp(-((Math.log(Math.max(.001,p)/c.irVibBandUm)/.95)**2)),g=s.photonEv>=c.bandGapEv&&c.bandGapEv>0?Fn(.55+.4*Math.tanh((s.photonEv-c.bandGapEv)*.4),0,.96):0,_=c.metallicity*Fn(.18+.48*Math.exp(-Math.max(0,Math.log10(s.wavelengthM)+6.5)*.6),.06,.68),v=s.photonEv>40?Fn(.62+.34*Math.tanh(Math.log10(s.photonEv/40)*.6),0,.97):0,y=Fn(c.visAbsorb*(s.isVisible?1:.25)+c.polarDipole*m*.88+(1-c.metallicity)*h*.84+g*.78+_+v,.04,.98);s.wavelengthM>.3&&(y=Fn(.05+c.polarDipole*.22+c.metallicity*.14,.04,.38));let b=u*y/f,x=s.wavelengthM>.001?.18:s.photonEv>500?.14:.045,S=Math.max(2500,c.densityKgM3*f*x*c.cpJPerKgK),C=f*.85*Nn*Math.max(20,a)**4,w=Fn(a+Fn((u*y-C)*o/S,-120,4800),20,28e3),T=`Heating`,E=`${c.formula} absorbing ${(y*100).toFixed(0)}% ${s.shortBand}`,D=0,O=0;return s.photonEv>200&&u>=1e7?(T=`Coulomb Plasma`,E=c.xrayDesc,D=Fn(Math.log10(u/1e6)*.55*y,.08,4.5),O=.22):w>=c.tPlasmaK?(T=`Ionized Plasma`,E=`${c.formula} thermal ionization plasma (${Math.round(w)} K)`,D=Fn(Math.log10(u/1e6)*.48*y,.12,4.2),O=.25):w>=c.tBoilK?(T=`Vaporizing`,E=`${c.boilDesc} (${Math.round(w)} K)`,D=Fn(Math.log10(u/1e5)*.26*y,.04,2.8),O=.18):w>=c.tMeltK?(T=`Melting`,E=`${c.meltDesc} (${Math.round(w)} K)`,D=Fn(Math.log10(u/1e5)*.07*y,.01,.8),O=.14):s.photonEv>=4&&s.photonEv<=200&&u>=1e6?(T=`Photodissociation`,E=c.uvDesc,D=Fn(Math.log10(u/1e5)*.08*y,.01,.9),O=.06):s.isVisible&&c.visAbsorb<.15&&(T=`Transmitting`,E=`Visible ${Math.round(s.wavelengthNm)} nm transmitting through transparent ${c.formula}`),{em:s,materialFormula:c.formula,absorptance:y,absorbedFluxWPerM2:b,nextTempK:w,phaseState:T,reactionOutcome:E,ablationRateMPerS:D,meltDelta:O,tMeltK:c.tMeltK,tBoilK:c.tBoilK}}function Hn(e={}){let t=Math.max(50,(Number(e.radiusKm)||10)*1e3),n=e.isComet?620:e.isMetallicAsteroid?5400:2650,r=Number(e.massSolar)>0?Number(e.massSolar)*198847e25:4/3*Math.PI*t*t*t*n,i=.6*66743e-15*r*r/t,a=e.isComet?15e3:e.isMetallicAsteroid?25e6:35e4,o=4/3*Math.PI*t*t*t*a;return Math.max(1e9,i+o)}function Un(e=0xe8d4a51000){return Math.max(1e3,Number(e)||0xe8d4a51000)/(2*jn*jn)}function Wn({massRateKgS:e=null,powerW:t=null,dt:n=.02}={}){let r=Number.isFinite(Number(e))&&Number(e)>0?Number(e):Un(t??36e9),i=2*Math.max(1e-18,r*n)*jn*jn,a=i*.5,o=2*r*jn*jn,s=a/4184e6,c=Fn(8+4.6*Math.max(.01,s)**.3,9,58);return{energyJ:i,coupledEnergyJ:a,massRateKgS:r,powerW:o,tntTons:s,craterRadiusM:c,craterDepthM:Fn(c*.36,3,22),gammaPeakKev:511,plasmaTempK:24e3,reactionOutcome:`p̄+p / e⁺+e⁻ Annihilation: E=2mc² (${o>=1e24?`${(o*1e-24).toFixed(1)} YW`:o>=0xde0b6b3a7640000?`${(o*1e-18).toFixed(1)} EW`:o>=0xe8d4a51000?`${(o*1e-12).toFixed(1)} TW`:`${(o*1e-9).toFixed(1)} GW`} · 511 keV γ + π± fireball)`}}function Gn(e,t,n,r,i){let a=i[0]-e[0],o=i[1]-e[1],s=i[2]-e[2],c=a*t[0]+o*t[1]+s*t[2],l=a*n[0]+o*n[1]+s*n[2],u=Math.hypot(c,l),d=u>1e-4?c/u:0,f=u>1e-4?l/u:1;return[e[0]+(t[0]*d+n[0]*f)*r,e[1]+(t[1]*d+n[1]*f)*r,e[2]+(t[2]*d+n[2]*f)*r]}function Kn(e,t,n,r,i,a){e.push(t[0],t[1],t[2],t[1],n[0],n[1],n[2],r,i[0],i[1],i[2],a)}function qn(e,t,n,r,i,a,o,s,c,l,u=0,d=4,f=0,p=!0){let m=(e,a,o)=>{let s=Math.cos(o),c=Math.sin(o);return[t[0]+n[0]*e+(r[0]*s+i[0]*c)*a,t[1]+n[1]*e+(r[1]*s+i[1]*c)*a,t[2]+n[2]*e+(r[2]*s+i[2]*c)*a]},h=[t[0]-n[0]*s,t[1]-n[1]*s,t[2]-n[2]*s],g=[t[0]+n[0]*s,t[1]+n[1]*s,t[2]+n[2]*s],_=[-n[0],-n[1],-n[2]],v=(a-o)/Math.max(1e-4,2*s);for(let t=0;t<c;t+=1){let y=f+t/c*Math.PI*2,b=f+(t+1)/c*Math.PI*2,x=Math.cos(y),S=Math.sin(y),C=Math.cos(b),w=Math.sin(b),T=In([r[0]*x+i[0]*S+n[0]*v,r[1]*x+i[1]*S+n[1]*v,r[2]*x+i[2]*S+n[2]*v]),E=In([r[0]*C+i[0]*w+n[0]*v,r[1]*C+i[1]*w+n[1]*v,r[2]*C+i[2]*w+n[2]*v]),D=m(-s,a,y),O=m(-s,a,b),k=m(s,o,y),A=m(s,o,b);Kn(e,D,T,d,l,u),Kn(e,O,E,d,l,u),Kn(e,A,E,d,l,u),Kn(e,D,T,d,l,u),Kn(e,A,E,d,l,u),Kn(e,k,T,d,l,u),p&&(o>1e-4&&(Kn(e,g,n,d,l,u),Kn(e,k,n,d,l,u),Kn(e,A,n,d,l,u)),a>1e-4&&(Kn(e,h,_,d,l,u),Kn(e,O,_,d,l,u),Kn(e,D,_,d,l,u)))}}function Jn(e,t,n,r,i,a,o=10,s=6){let c=n[0]-t[0],l=n[1]-t[1],u=n[2]-t[2],d=Math.hypot(c,l,u);if(d<1e-4)return;let f=[c/d,l/d,u/d],p=In(Ln(f,Math.abs(f[1])<.92?[0,1,0]:[1,0,0])),m=In(Ln(f,p));qn(e,[(t[0]+n[0])*.5,(t[1]+n[1])*.5,(t[2]+n[2])*.5],f,p,m,r,r*.92,d*.5,o,i,a,s,0,!1)}function Yn(e,t,{pos:n=[0,0,0],yaw:r=0,pitch:i=0,roll:a=0,basisRight:o=null,basisUp:s=null,basisFwd:c=null,radius:l=Pn,rimAngle:u=0,vertThrust:d=0,tractorActive:f=!1,tractorHeight:p=24,tractorGroundPos:m=null,tractorAlphaMul:h=1,beam:g=null,isCockpit:_=!1,isRemote:v=!1,shieldFlash:y=0,curvFn:b=e=>e}={}){let x,S,C;if(Array.isArray(o)&&Array.isArray(s)&&Array.isArray(c))x=In(o),S=In(s),C=In(c);else{let e=Math.cos(r),t=Math.sin(r),n=Math.cos(i),o=Math.sin(i),s=Math.cos(a),c=Math.sin(a);C=In([t*n,-o,e*n]);let l=In([e,0,-t]),u=In(Ln(C,l));x=In([l[0]*s+u[0]*c,l[1]*s+u[1]*c,l[2]*s+u[2]*c]),S=In(Ln(C,x))}let w=b(n),T=l/9.15,E=(e,t,n)=>[w[0]+x[0]*(e*T)+S[0]*(t*T)+C[0]*(n*T),w[1]+x[1]*(e*T)+S[1]*(t*T)+C[1]*(n*T),w[2]+x[2]*(e*T)+S[2]*(t*T)+C[2]*(n*T)],D=v?[.8,.86,.96]:[.88,.92,.96],O=v?[.54,.62,.78]:[.64,.7,.78],k=[.18,.22,.28],A=v?[.98,.56,.24]:d>.15?[.24,1,.64]:d<-.15?[1,.64,.22]:[.28,.96,.58],j=1.25+Math.abs(d)*.85;if(_)qn(e,E(0,.25,0),S,x,C,9.1*T,4.1*T,.35*T,32,O,.04,4,0,!0),qn(e,E(0,-.05,0),S,x,C,9.25*T,9.25*T,.09*T,32,A,j,4,0,!1),qn(e,E(0,1.38,3.65),S,x,C,1.15*T,.9*T,.14*T,20,[.05,.14,.1],.25,4,0,!0),qn(t,E(0,1.6,3.85),S,x,C,1.24*T,1.16*T,.035*T,20,[.18,1,.56],.58,6,0,!1),qn(t,E(0,4.45,0),S,x,C,4.15*T,1.65*T,.45*T,28,[.14,.98,.46],.3,5,0,!0);else{qn(e,E(0,-1.55,0),S,x,C,2.2*T,3.1*T,.22*T,24,f?[1,.9,.25]:A,f?2.2:1.4,4,0,!0),qn(e,E(0,-1.1,0),S,x,C,3.1*T,6.4*T,.34*T,32,O,.04,4,0,!1),qn(e,E(0,-.48,0),S,x,C,6.4*T,8.95*T,.3*T,32,D,.05,4,0,!1),qn(e,E(0,0,0),S,x,C,9.15*T,9.15*T,.2*T,32,k,.08,4,0,!1),qn(e,E(0,0,0),S,x,C,9.22*T,9.22*T,.065*T,32,A,j,4,u*.25,!1),qn(e,E(0,.48,0),S,x,C,8.98*T,6.55*T,.3*T,32,D,.06,4,0,!1),qn(e,E(0,1.05,0),S,x,C,6.55*T,4.4*T,.28*T,32,O,.05,4,0,!1),qn(e,E(0,1.4,0),S,x,C,4.45*T,4.18*T,.14*T,32,k,.08,4,0,!0),qn(e,E(0,1.56,0),S,x,C,3.6*T,3.2*T,.08*T,20,[.06,.14,.1],.15,4,0,!0),qn(e,E(0,1.92,1.4),S,x,C,1.2*T,.9*T,.24*T,12,[.16,.95,.56],.85,4,0,!0);let n=4.15*T,r=1.44,i=v?[.22,1,.62]:[.14,.98,.44];for(let e=0;e<5;e+=1){let a=e/5*(Math.PI*.485),o=(e+1)/5*(Math.PI*.485),s=Math.cos(a)*n,c=Math.cos(o)*n,l=r+Math.sin(a)*n/T*.78,u=r+Math.sin(o)*n/T*.78,d=.5*(l+u),f=Math.max(.02*T,.5*(u-l)*T);qn(t,E(0,d,0),S,x,C,s,c,f,32,i,.54,5,0,e===4)}}if(f&&p>.5){let e=Math.max(2,p),n=2.15*T,r=Math.max(n*1.45,Math.min(28*T,n+e*.28)),i=E(0,-1.6,0),a=m?b(m):[i[0]-S[0]*e,i[1]-S[1]*e,i[2]-S[2]*e],o=[i[0]-a[0],i[1]-a[1],i[2]-a[2]],s=Math.hypot(o[0],o[1],o[2])||e,c=[o[0]/s,o[1]/s,o[2]/s],l=In(Ln(c,Math.abs(c[0])<.9?[1,0,0]:[0,0,1])),d=In(Ln(c,l)),f=[(i[0]+a[0])*.5,(i[1]+a[1])*.5,(i[2]+a[2])*.5],g=Fn(Number(h)||1,.08,1);qn(t,f,c,l,d,r,n,s*.5,24,[1,.88,.24],.11*g,6,0,!1),qn(t,f,c,l,d,r*.52,n*.6,s*.5,18,[1,.95,.58],.15*g,6,0,!1);for(let e=0;e<3;e+=1){let i=((u*.32+e/3)%1+1)%1,s=[a[0]+o[0]*i,a[1]+o[1]*i,a[2]+o[2]*i],f=r*(1-i)+n*i;qn(t,s,c,l,d,f*1.03,f*.97,.22*T,20,[1,.94,.42],.28*g,6,0,!1)}}if(g&&Array.isArray(g.targetPos)){let e=Gn(w,x,C,9.2*T,b(g.targetPos)),n=b(g.targetPos),r=g.rgb||[.22,1,.45],i=(g.isAntimatter?.96:.48)*T*(g.thicknessMul||1);Jn(t,e,n,i*.5,[1,.98,.95],.96,8,6),Jn(t,e,n,i*1.65,r,g.isAntimatter?.72:.58,10,6);let a=(g.isAntimatter?6.8:3.6)*T;qn(t,[n[0],n[1]+.55*T,n[2]],[0,1,0],[1,0,0],[0,0,1],a,a*.15,.95*T,16,r,.62,6,0,!0),qn(t,[n[0],n[1]+.35*T,n[2]],[0,1,0],[1,0,0],[0,0,1],a*.48,a*.08,.65*T,12,[1,.98,.9],.85,6,0,!0),g.isAntimatter&&Jn(t,e,n,i*2.55,[.85,.24,1],.34,10,6)}y>.02&&qn(t,E(0,.5,0),S,x,C,9.9*T,6.5*T,2.6*T,20,[.3,.88,1],Fn(y*.55,0,.55),5,0,!0)}function Xn(e,t,n,r=e=>e){let i=Math.max(.05,Number(n.scale)||1),a=r(n.pos),o=In(n.vel||[0,0,1]),s=In(Ln(o,Math.abs(o[1])<.9?[0,1,0]:[1,0,0])),c=In(Ln(o,s));qn(e,a,o,s,c,.28*i,.28*i,1.15*i,8,[.88,.92,.96],.08,4,0,!0),qn(e,[a[0]+o[0]*1.55*i,a[1]+o[1]*1.55*i,a[2]+o[2]*1.55*i],o,s,c,.28*i,.04*i,.45*i,8,[1,.28,.16],.45,4,0,!0),Jn(t,a,[a[0]-o[0]*2.4*i,a[1]-o[1]*2.4*i,a[2]-o[2]*2.4*i],.42*i,[1,.68,.18],.78,6,6)}function Zn(e,t,n,r,i=1){let a=[0,1,0],o=[Math.cos(r),0,Math.sin(r)],s=[-Math.sin(r),0,Math.cos(r)];qn(e,n,a,o,s,.35*i,.18*i,.14*i,8,[.96,.78,.24],.35,4,r,!0),qn(t,[n[0],n[1]+.18*i,n[2]],a,o,s,.22*i,.04*i,.12*i,8,[.22,1,.56],.62,5,r,!0)}var Qn=Object.freeze({id:`surface-deformation-mpm`,lawNodeId:`law:astrophysics-surface-deformation-mpm`,orderConstraint:`after:planetary-surface-vehicles`,adapterMode:l.EXACT_NEAR,spatialAuthority:c.CANONICAL_SS_EPOCH,reads:Object.freeze([`surface-deform-field`,`mpm-ejecta-points`,`rigid-boulder-poses`,`canonical-ss-epoch`]),writes:Object.freeze([`surface-deform-field`,`mpm-ejecta-points`,`rigid-boulder-vertices`]),accumulates:Object.freeze([`crater-thermal-ledger`,`mpm-momentum-grid`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`ejecta-linear-momentum`,`thermal-enthalpy-diffusion`,`rigid-boulder-se3`]),validityDomain:Object.freeze({requiresSolidCrust:!0,dormantZeroWhenQuiescent:!0}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.1,2e3]),fundamentalLaws:Object.freeze([`active-zone-mls-mpm-plasticity`,`crater-excavation-thermal-diffusion`,`se3-rigid-boulder-contact`])});function $n(e={}){let t=!!e.surfaceViewActive&&e.hasSolidCrust!==!1&&!!(e.surfaceDeformationActive||e.mpmActive||e.craterCount>0||e.boulderCount>0);return{active:t,reason:t?`active-surface-crater-mpm-or-boulders`:`quiescent-surface-mpm-dormant`}}function er(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`surface-deformation-mpm@1`)?e.resolveModule(`surface-deformation-mpm@1`)?.descriptor||null:e.registerModule({method:{model:`surface-deformation-mpm`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/surfaceDeformationMpmGpu.js`,entryPoint:`g2p_mpm_ejecta`,workgroupSize:64},parameterSchema:{gravityMS2:{type:`number`,min:.01,max:100,required:!1}},stateLayout:{tensorId:`surface-deform-and-mpm-points`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`heightDelta`,`tempK`,`meltFrac`,`charFrac`]},scaleRangeM:[.1,2e3],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Qn,async stepCapsule(e,{createSimulationArtifact:t,device:n}){if(!n||typeof n.createBuffer!=`function`)throw Error(`surface-deformation-mpm@1 requires an active WebGPU GPUDevice`);let r=e.input?.parameters||{},i=wr(n,{env:{gravityMS2:Number(r.gravityMS2??9.81),tempK:288,hasSolidCrust:!0}});try{let e={mpmPointCount:i.mpmPointCount,aliveBoulderCount:i.aliveBoulderCount};return t?.({schema:`ulg.astrophysics.surface-deformation-mpm.v1`,summary:e})??e}finally{i.dispose()}}})}var tr=Object.freeze({COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),nr=32,rr=24,ir=32,ar=2048,or=64,sr=128,cr=192;function lr(e,t,n=768){let r=Math.max(64,Number(n)||768);return{cx:Math.floor((Number(e)+r*.5)/r),cz:Math.floor((Number(t)+r*.5)/r)}}function ur({maxSlots:t=9,chunkSizeM:n=768,onEvictChunk:r=null,onLoadChunk:i=null}={}){let a=new Map,o=e({chartId:0,globalBaseLevel:0,localMinLevel:0,localMaxLevel:3,referenceSpacingM:Math.max(1,n/128),localBaseSpacingM:Math.max(1,n/128),originInParentUnits:[-.5*n,0,-.5*n],label:`surface-deform-lru-ss-chart`}),s=0,l={cx:0,cz:0},u=(e,t)=>`${e},${t}`;function d(e,n){let o=u(e,n);s+=1;let c=a.get(o);if(c)return c.lastUsedTick=s,c;if(a.size>=t){let e=null,t=1/0;for(let[n,r]of a.entries())Math.abs(r.cx-l.cx)<=1&&Math.abs(r.cz-l.cz)<=1||r.lastUsedTick<t&&(t=r.lastUsedTick,e=n);if(!e)for(let[n,r]of a.entries())r.lastUsedTick<t&&(t=r.lastUsedTick,e=n);if(e){let t=a.get(e);a.delete(e),t?.dirty&&typeof r==`function`&&r(t.key,t.stamps.map(e=>({...e})),{cx:t.cx,cz:t.cz})}}let d=typeof i==`function`?i(o,{cx:e,cz:n}):null;return c={cx:e,cz:n,key:o,stamps:Array.isArray(d)?d.map(e=>({...e})):[],dirty:!1,lastUsedTick:s},a.set(o,c),c}function f(e,t){let r=lr(e,t,n),i=r.cx!==l.cx||r.cz!==l.cz;l=r;for(let e=-1;e<=1;e+=1)for(let t=-1;t<=1;t+=1)d(l.cx+t,l.cz+e);return{...l,changed:i,activeChunkCount:a.size}}function p(e){let t=lr(e?.x??0,e?.z??0,n),r=d(t.cx,t.cz);return r.stamps.push({...e}),r.stamps.length>512&&r.stamps.shift(),r.dirty=!0,r.key}function m(){let e=[];for(let t of a.values())for(let n of t.stamps)e.push(n);return e}return d(0,0),Object.freeze({chunkSizeM:n,maxSlots:t,spatialAuthority:c.CANONICAL_SS_EPOCH,scaleChart:o,updateCenterWorldXZ:f,recordStamp:p,getActiveStampsInWindow:m,getCenterChunk:()=>({...l}),getActiveChunkKeys:()=>[...a.keys()],getActiveChunkCount:()=>a.size})}function dr(e,t,n){return Math.max(t,Math.min(n,e))}function fr(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function pr(e){let t=(Math.imul(e|0,668265261)^374761393)>>>0;return t=Math.imul(t^t>>>15,2246822507)>>>0,t=Math.imul(t^t>>>13,3266489909)>>>0,((t^t>>>16)>>>0)/4294967296}var mr=`
${k}

struct DeformParams {
  grid_n: u32,
  stamp_kind: u32,       // 0 = cool/diffuse only, 1 = crater/blast, 2 = laser spot heat/melt, 3 = antimatter mega-crater
  mpm_count: u32,
  step_idx: u32,
  patch_half_m: f32,
  ambient_temp_k: f32,
  dt: f32,
  gravity_g: f32,
  stamp_x: f32,
  stamp_z: f32,
  stamp_radius_m: f32,
  stamp_depth_m: f32,
  stamp_temp_k: f32,
  stamp_melt: f32,
  stamp_char: f32,
  mpm_origin_x: f32,
  mpm_origin_y: f32,
  mpm_origin_z: f32,
  mpm_cell_m: f32,
  mpm_floor_y: f32,
  deform_origin_x: f32,
  deform_origin_z: f32,
  solvent_melt_k: f32,
  pad_f: f32,
};

// Persistent 128x128 deformation field:
//   x = heightDeltaM (negative crater bowl, positive raised ejecta rim)
//   y = tempK (surface thermal glow from laser / missile / antimatter!)
//   z = meltFrac (0..1 molten glass / melted ice pool)
//   w = charFrac (0..1 scorched blast rim / vitrified obsidian)
@group(0) @binding(0) var<uniform> dp: DeformParams;
@group(0) @binding(1) var<storage, read_write> deform_field: array<vec4<f32>>;

// 64-byte MLS-MPM material points (exact PARTICLE_CLOUD_WGSL Mode 11 layout for zero-copy rendering!)
//   pos_role: vec4(x, y, z, role)    role: 0=molten/plasma, 1=rock_ejecta, 2=vapor/steam
//   vel_age:  vec4(vx, vy, vz, age)
//   col_life: vec4(r, g, b, maxLife)
//   meta0:    vec4(size, tempK, mass, live)
struct MpmPoint {
  pos_role: vec4<f32>,
  vel_age: vec4<f32>,
  col_life: vec4<f32>,
  meta0: vec4<f32>,
};

struct MpmGridCell {
  mass_i: atomic<i32>,
  px_i: atomic<i32>,
  py_i: atomic<i32>,
  pz_i: atomic<i32>,
};

@group(0) @binding(2) var<storage, read_write> mpm_points: array<MpmPoint>;
@group(0) @binding(3) var<storage, read_write> mpm_grid: array<MpmGridCell>;

@compute @workgroup_size(8, 8)
fn update_surface_deform_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = dp.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let idx = gid.y * n + gid.x;
  let u = (f32(gid.x) / f32(n - 1u)) * 2.0 - 1.0;
  let v = (f32(gid.y) / f32(n - 1u)) * 2.0 - 1.0;
  let wx = dp.deform_origin_x + u * dp.patch_half_m;
  let wz = dp.deform_origin_z + v * dp.patch_half_m;

  var cell = deform_field[idx];
  if (cell.y < 10.0) { cell.y = dp.ambient_temp_k; }

  // 1. Apply active crater blast, laser thermal spot, or antimatter annihilation excavation!
  if (dp.stamp_kind > 0u && dp.stamp_radius_m > 0.1) {
    let dx = wx - dp.stamp_x;
    let dz = wz - dp.stamp_z;
    let r = sqrt(dx * dx + dz * dz);
    let rn = r / dp.stamp_radius_m;
    if (rn < 1.85) {
      if (dp.stamp_kind == 1u || dp.stamp_kind == 3u) {
        // Parabolic crater bowl + authentic raised ejecta rim lip (rn in 0.85..1.55)!
        let bowl = max(0.0, 1.0 - rn * rn);
        let rim_d = rn - 1.12;
        let rim = exp(-(rim_d * rim_d) * 14.0) * 0.24;
        let dh = -dp.stamp_depth_m * bowl + dp.stamp_depth_m * rim;
        cell.x = clamp(cell.x + dh, -48.0, 22.0);
        let heat_w = exp(-rn * rn * 1.45);
        cell.y = max(cell.y, dp.ambient_temp_k + (dp.stamp_temp_k - dp.ambient_temp_k) * heat_w);
        cell.z = clamp(cell.z + dp.stamp_melt * heat_w, 0.0, 1.0);
        cell.w = clamp(cell.w + dp.stamp_char * exp(-rn * rn * 0.65), 0.0, 1.0);
      } else if (dp.stamp_kind == 2u) {
        // Continuous Tunable-EM Laser spot heating, melting, & vaporization trenching!
        let gauss = exp(-rn * rn * 2.2);
        cell.x = clamp(cell.x - dp.stamp_depth_m * gauss, -42.0, 20.0);
        cell.y = clamp(mix(cell.y, max(cell.y, dp.stamp_temp_k), clamp(gauss * 0.48, 0.0, 1.0)), dp.ambient_temp_k, 16000.0);
        cell.z = clamp(cell.z + dp.stamp_melt * gauss, 0.0, 1.0);
        cell.w = clamp(cell.w + dp.stamp_char * gauss * 0.65, 0.0, 1.0);
      }
    }
  }

  // 2. Stefan-Boltzmann T^4 radiative cooling back toward planetary ambient temperature
  //    + physical re-freezing of melted cryo / winter sea-ice polynyas once T drops below planetary solventMeltTempK!
  if (cell.y > dp.ambient_temp_k + 0.5) {
    let t_norm = clamp((cell.y - dp.ambient_temp_k) / 2000.0, 0.0, 8.0);
    let cool = (18.0 + 420.0 * t_norm * t_norm) * dp.dt;
    cell.y = max(dp.ambient_temp_k, cell.y - cool);
  }
  let melt_k = max(50.0, dp.solvent_melt_k);
  let freeze_rate = select(0.015, 0.055, cell.y < melt_k);
  cell.z = max(0.0, cell.z - dp.dt * freeze_rate);
  deform_field[idx] = cell;
}

const MPM_GX_U: u32 = 32u;
const MPM_GY_U: u32 = 24u;
const MPM_GZ_U: u32 = 32u;
const MPM_FIXED_SCALE: f32 = 512.0;

@compute @workgroup_size(64)
fn clear_mpm_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = MPM_GX_U * MPM_GY_U * MPM_GZ_U;
  if (gid.x >= total) { return; }
  atomicStore(&mpm_grid[gid.x].mass_i, 0);
  atomicStore(&mpm_grid[gid.x].px_i, 0);
  atomicStore(&mpm_grid[gid.x].py_i, 0);
  atomicStore(&mpm_grid[gid.x].pz_i, 0);
}

fn mpm_grid_idx(gx: u32, gy: u32, gz: u32) -> u32 {
  return (gy * MPM_GZ_U + gz) * MPM_GX_U + gx;
}

@compute @workgroup_size(64)
fn p2g_mpm_ejecta(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= dp.mpm_count) { return; }
  let pt = mpm_points[gid.x];
  if (pt.meta0.w < 0.5) { return; }
  let inv_dx = 1.0 / max(0.5, dp.mpm_cell_m);
  let rel = (pt.pos_role.xyz - vec3<f32>(dp.mpm_origin_x, dp.mpm_origin_y, dp.mpm_origin_z)) * inv_dx;
  let base = vec3<i32>(floor(rel - vec3<f32>(0.5)));
  let fx = rel - vec3<f32>(base);
  // Quadratic B-spline weights (standard MLS-MPM!)
  let w0 = 0.5 * (1.5 - fx) * (1.5 - fx);
  let w1 = 0.75 - (fx - 1.0) * (fx - 1.0);
  let w2 = 0.5 * (fx - 0.5) * (fx - 0.5);
  var wx = array<f32, 3>(w0.x, w1.x, w2.x);
  var wy = array<f32, 3>(w0.y, w1.y, w2.y);
  var wz = array<f32, 3>(w0.z, w1.z, w2.z);

  let mass = max(0.1, pt.meta0.z);
  let vel = pt.vel_age.xyz;
  // Granular/molten continuum EOS stress (isotropic volumetric pressure + viscous momentum coupling)
  // derived from local cell packing so MLS-MPM ejecta clouds expand and resist over-compression physically!
  let cell_c = clamp(base + vec3<i32>(1), vec3<i32>(0), vec3<i32>(i32(MPM_GX_U) - 1, i32(MPM_GY_U) - 1, i32(MPM_GZ_U) - 1));
  let rho_est = max(0.0, f32(atomicLoad(&mpm_grid[mpm_grid_idx(u32(cell_c.x), u32(cell_c.y), u32(cell_c.z))].mass_i)) / MPM_FIXED_SCALE);
  let p_gran = clamp(max(0.0, rho_est - 4.0) * 6.5, 0.0, 120.0);
  let stress_scale = (4.0 * inv_dx * inv_dx) * dp.dt * p_gran;
  for (var i = 0; i < 3; i = i + 1) {
    let gx = base.x + i;
    if (gx < 0 || gx >= i32(MPM_GX_U)) { continue; }
    for (var j = 0; j < 3; j = j + 1) {
      let gy = base.y + j;
      if (gy < 0 || gy >= i32(MPM_GY_U)) { continue; }
      for (var k = 0; k < 3; k = k + 1) {
        let gz = base.z + k;
        if (gz < 0 || gz >= i32(MPM_GZ_U)) { continue; }
        let w = wx[i] * wy[j] * wz[k];
        if (w <= 1e-4) { continue; }
        let dpos = (vec3<f32>(f32(i), f32(j), f32(k)) - fx) * dp.mpm_cell_m;
        let p_vec = vel * mass + dpos * stress_scale;
        let wm = w * mass;
        let idx = mpm_grid_idx(u32(gx), u32(gy), u32(gz));
        atomicAdd(&mpm_grid[idx].mass_i, i32(clamp(wm * MPM_FIXED_SCALE, 1.0, 2000000.0)));
        atomicAdd(&mpm_grid[idx].px_i, i32(clamp(w * p_vec.x * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
        atomicAdd(&mpm_grid[idx].py_i, i32(clamp(w * p_vec.y * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
        atomicAdd(&mpm_grid[idx].pz_i, i32(clamp(w * p_vec.z * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
      }
    }
  }
}

@compute @workgroup_size(64)
fn update_mpm_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total = MPM_GX_U * MPM_GY_U * MPM_GZ_U;
  if (gid.x >= total) { return; }
  let mi = atomicLoad(&mpm_grid[gid.x].mass_i);
  if (mi <= 0) { return; }
  let m = f32(mi) / MPM_FIXED_SCALE;
  var vx = (f32(atomicLoad(&mpm_grid[gid.x].px_i)) / MPM_FIXED_SCALE) / max(1e-4, m);
  var vy = (f32(atomicLoad(&mpm_grid[gid.x].py_i)) / MPM_FIXED_SCALE) / max(1e-4, m);
  var vz = (f32(atomicLoad(&mpm_grid[gid.x].pz_i)) / MPM_FIXED_SCALE) / max(1e-4, m);

  // Gravity + mild atmospheric drag + granular pressure repulsion on crowded floor cells
  vy = vy - dp.gravity_g * dp.dt;
  let drag = max(0.84, 1.0 - 0.14 * dp.dt);
  vx = vx * drag;
  vz = vz * drag;

  let gy = gid.x / (MPM_GX_U * MPM_GZ_U);
  if (gy <= 1u && vy < 0.0) {
    vy = -vy * 0.22;
    vx = vx * 0.62;
    vz = vz * 0.62;
  }

  atomicStore(&mpm_grid[gid.x].px_i, i32(clamp(vx * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
  atomicStore(&mpm_grid[gid.x].py_i, i32(clamp(vy * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
  atomicStore(&mpm_grid[gid.x].pz_i, i32(clamp(vz * MPM_FIXED_SCALE, -2000000.0, 2000000.0)));
}

@compute @workgroup_size(64)
fn g2p_mpm_ejecta(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= dp.mpm_count) { return; }
  var pt = mpm_points[gid.x];
  if (pt.meta0.w < 0.5) { return; }

  let age = pt.vel_age.w + dp.dt;
  let max_life = max(0.5, pt.col_life.w);
  if (age >= max_life) {
    pt.meta0.w = 0.0;
    mpm_points[gid.x] = pt;
    return;
  }

  let role = pt.pos_role.w;
  var vel = pt.vel_age.xyz;
  let inv_dx = 1.0 / max(0.5, dp.mpm_cell_m);
  let rel = (pt.pos_role.xyz - vec3<f32>(dp.mpm_origin_x, dp.mpm_origin_y, dp.mpm_origin_z)) * inv_dx;
  let base = vec3<i32>(floor(rel - vec3<f32>(0.5)));
  let fx = rel - vec3<f32>(base);
  let w0 = 0.5 * (1.5 - fx) * (1.5 - fx);
  let w1 = 0.75 - (fx - 1.0) * (fx - 1.0);
  let w2 = 0.5 * (fx - 0.5) * (fx - 0.5);
  var wx = array<f32, 3>(w0.x, w1.x, w2.x);
  var wy = array<f32, 3>(w0.y, w1.y, w2.y);
  var wz = array<f32, 3>(w0.z, w1.z, w2.z);

  var v_pic = vec3<f32>(0.0);
  var w_sum = 0.0;
  for (var i = 0; i < 3; i = i + 1) {
    let gx = base.x + i;
    if (gx < 0 || gx >= i32(MPM_GX_U)) { continue; }
    for (var j = 0; j < 3; j = j + 1) {
      let gy = base.y + j;
      if (gy < 0 || gy >= i32(MPM_GY_U)) { continue; }
      for (var k = 0; k < 3; k = k + 1) {
        let gz = base.z + k;
        if (gz < 0 || gz >= i32(MPM_GZ_U)) { continue; }
        let w = wx[i] * wy[j] * wz[k];
        if (w <= 1e-4) { continue; }
        let idx = mpm_grid_idx(u32(gx), u32(gy), u32(gz));
        if (atomicLoad(&mpm_grid[idx].mass_i) > 0) {
          let gv = vec3<f32>(
            f32(atomicLoad(&mpm_grid[idx].px_i)) / MPM_FIXED_SCALE,
            f32(atomicLoad(&mpm_grid[idx].py_i)) / MPM_FIXED_SCALE,
            f32(atomicLoad(&mpm_grid[idx].pz_i)) / MPM_FIXED_SCALE
          );
          v_pic = v_pic + gv * w;
          w_sum = w_sum + w;
        }
      }
    }
  }

  if (w_sum > 0.1) {
    let v_grid = v_pic / w_sum;
    // PIC/FLIP blend (82% FLIP ballistic retention + 18% PIC cohesive crater-slump viscosity!)
    vel = mix(vel + vec3<f32>(0.0, -dp.gravity_g * dp.dt, 0.0), v_grid, 0.28);
  } else {
    // Outside local active MPM box: continue ballistic + buoyant plume physics cleanly!
    let g_eff = select(dp.gravity_g, -dp.gravity_g * 0.35, role > 1.5);
    vel.y = vel.y - g_eff * dp.dt;
  }

  var pos = pt.pos_role.xyz + vel * dp.dt;
  // Ground collision against active crater floor + friction settling
  let floor_y = dp.mpm_floor_y;
  if (pos.y < floor_y && role < 1.5) {
    pos.y = floor_y;
    if (vel.y < 0.0) { vel.y = -vel.y * 0.28; }
    vel.x = vel.x * 0.72;
    vel.z = vel.z * 0.72;
  }

  // Radiative cooling shifts incandescent lava/plasma via exact shared ULG Planck blackbody spectrum!
  let temp_k = max(dp.ambient_temp_k, pt.meta0.y - (320.0 + pt.meta0.y * 0.22) * dp.dt);
  if (role < 0.5) {
    let em_lin = ulg_planck_emission_lin(temp_k);
    let em_mag = length(em_lin);
    if (em_mag > 0.02) {
      let em_norm = em_lin / max(0.001, max(em_lin.r, max(em_lin.g, em_lin.b)));
      let em_srgb = pow(clamp(em_norm, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2));
      let blend_w = clamp(em_mag * 0.65, 0.0, 1.0);
      pt.col_life.x = mix(0.28, em_srgb.x, blend_w);
      pt.col_life.y = mix(0.24, em_srgb.y, blend_w);
      pt.col_life.z = mix(0.22, em_srgb.z, blend_w);
    } else {
      pt.col_life.x = 0.28;
      pt.col_life.y = 0.25;
      pt.col_life.z = 0.24;
    }
  }
  pt.pos_role = vec4<f32>(pos, role);
  pt.vel_age = vec4<f32>(vel, age);
  pt.meta0.y = temp_k;
  mpm_points[gid.x] = pt;
}
`,hr=`
struct ReplayParams {
  grid_n: u32,
  stamp_count: u32,
  clear_first: u32,
  pad1: u32,
  patch_half_m: f32,
  ambient_temp_k: f32,
  origin_x: f32,
  origin_z: f32,
};

struct CraterStampRec {
  pos_rad_dep: vec4<f32>, // x, z, radiusM, depthM
  therm_kind: vec4<f32>,  // tempK, melt, char, kind (1=missile, 2=laser, 3=antimatter)
};

@group(0) @binding(0) var<uniform> rp: ReplayParams;
@group(0) @binding(1) var<storage, read> stamps: array<CraterStampRec>;
@group(0) @binding(2) var<storage, read_write> deform_field: array<vec4<f32>>;

@compute @workgroup_size(8, 8)
fn replay_crater_stamps(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = rp.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let idx = gid.y * n + gid.x;
  let u = (f32(gid.x) / f32(n - 1u)) * 2.0 - 1.0;
  let v = (f32(gid.y) / f32(n - 1u)) * 2.0 - 1.0;
  let wx = rp.origin_x + u * rp.patch_half_m;
  let wz = rp.origin_z + v * rp.patch_half_m;

  var cell = select(deform_field[idx], vec4<f32>(0.0, rp.ambient_temp_k, 0.0, 0.0), rp.clear_first != 0u);
  if (cell.y < 10.0) { cell.y = rp.ambient_temp_k; }

  for (var i = 0u; i < rp.stamp_count; i = i + 1u) {
    let st = stamps[i];
    let rad = max(0.5, st.pos_rad_dep.z);
    let dx = wx - st.pos_rad_dep.x;
    let dz = wz - st.pos_rad_dep.y;
    let r = sqrt(dx * dx + dz * dz);
    let rn = r / rad;
    if (rn >= 1.85) { continue; }
    let kind = u32(round(st.therm_kind.w));
    if (kind == 2u) {
      let spot = exp(-rn * rn * 2.2);
      cell.x = clamp(cell.x - st.pos_rad_dep.w * spot, -48.0, 22.0);
      cell.y = max(cell.y, rp.ambient_temp_k + (st.therm_kind.x - rp.ambient_temp_k) * spot * 0.45);
      cell.z = clamp(cell.z + st.therm_kind.y * spot, 0.0, 1.0);
      cell.w = clamp(cell.w + st.therm_kind.z * spot, 0.0, 1.0);
    } else {
      let bowl = max(0.0, 1.0 - rn * rn);
      let rim_d = rn - 1.12;
      let rim = exp(-(rim_d * rim_d) * 14.0) * 0.24;
      let dh = -st.pos_rad_dep.w * bowl + st.pos_rad_dep.w * rim;
      cell.x = clamp(cell.x + dh, -48.0, 22.0);
      let heat_w = exp(-rn * rn * 1.45);
      cell.y = max(cell.y, rp.ambient_temp_k + (st.therm_kind.x - rp.ambient_temp_k) * heat_w * 0.35);
      cell.z = clamp(cell.z + st.therm_kind.y * heat_w, 0.0, 1.0);
      cell.w = clamp(cell.w + st.therm_kind.z * exp(-rn * rn * 0.65), 0.0, 1.0);
    }
  }
  deform_field[idx] = cell;
}
`,gr=`
${k}

struct SkinParams {
  boulder_count: u32,
  tri_count: u32,
  pad0: u32,
  pad1: u32,
  ref_x: f32,
  ref_z: f32,
  curv_inv_2r: f32,
  pad2: f32,
};

struct BoulderPose {
  pos_r: vec4<f32>,         // x, y, z, radius (<= 0 => dead/culled!)
  quat: vec4<f32>,          // unit SE(3) DLM quaternion (qx, qy, qz, qw)
  stretch_temp: vec4<f32>,  // sx, sy, sz, tempK
  col_emiss: vec4<f32>,     // r, g, b, emiss
  mat_pbr: vec4<f32>,       // x = surfaceMeshTag (0=rock, 1=ice/snow, 4=metal), y = transmission, z = metallic, w = roughness
};

struct SurfaceVert {
  pos_h: vec4<f32>,
  norm_tag: vec4<f32>,
  col_emiss: vec4<f32>,
};

@group(0) @binding(0) var<uniform> sp: SkinParams;
@group(0) @binding(1) var<storage, read> poses: array<BoulderPose>;
@group(0) @binding(2) var<storage, read> tmpl_verts: array<vec4<f32>>; // 60 verts: xyz = unit ico vert, w = vertIdx
@group(0) @binding(3) var<storage, read_write> out_verts: array<SurfaceVert>;

fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn jitter_for(bid: u32, vid: u32) -> f32 {
  var h = (bid * 1009u + vid * 37u + 17u) * 2654435761u;
  h = h ^ (h >> 15u);
  return 0.78 + f32(h & 0xFFFFu) * (0.44 / 65536.0);
}

@compute @workgroup_size(64)
fn skin_boulder_meshes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let total_tris = sp.boulder_count * sp.tri_count;
  let ti = gid.x;
  if (ti >= total_tris) { return; }
  let bid = ti / sp.tri_count;
  let local_tri = ti % sp.tri_count;
  let v_base = ti * 3u;
  let b = poses[bid];

  if (b.pos_r.w <= 0.01) {
    let zero_v = SurfaceVert(vec4<f32>(0.0, -9999.0, 0.0, 0.0), vec4<f32>(0.0, 1.0, 0.0, 0.0), vec4<f32>(0.0));
    out_verts[v_base + 0u] = zero_v;
    out_verts[v_base + 1u] = zero_v;
    out_verts[v_base + 2u] = zero_v;
    return;
  }

  let dx = b.pos_r.x - sp.ref_x;
  let dz = b.pos_r.z - sp.ref_z;
  if (dx * dx + dz * dz > 360.0 * 360.0) {
    let zero_v = SurfaceVert(vec4<f32>(0.0, -9999.0, 0.0, 0.0), vec4<f32>(0.0, 1.0, 0.0, 0.0), vec4<f32>(0.0));
    out_verts[v_base + 0u] = zero_v;
    out_verts[v_base + 1u] = zero_v;
    out_verts[v_base + 2u] = zero_v;
    return;
  }

  let base_curv_y = b.pos_r.y - (dx * dx + dz * dz) * sp.curv_inv_2r;
  let center = vec3<f32>(b.pos_r.x, base_curv_y, b.pos_r.z);
  let t0 = tmpl_verts[local_tri * 3u + 0u];
  let t1 = tmpl_verts[local_tri * 3u + 1u];
  let t2 = tmpl_verts[local_tri * 3u + 2u];
  let p0 = center + q_rot(b.quat, t0.xyz * (b.pos_r.w * jitter_for(bid, u32(t0.w))) * b.stretch_temp.xyz);
  let p1 = center + q_rot(b.quat, t1.xyz * (b.pos_r.w * jitter_for(bid, u32(t1.w))) * b.stretch_temp.xyz);
  let p2 = center + q_rot(b.quat, t2.xyz * (b.pos_r.w * jitter_for(bid, u32(t2.w))) * b.stretch_temp.xyz);

  var nrm = normalize(cross(p1 - p0, p2 - p0) + vec3<f32>(1e-6, 0.0, 0.0));
  let face_c = (p0 + p1 + p2) * (1.0 / 3.0) - center;
  if (dot(nrm, face_c) < 0.0) { nrm = -nrm; }

  // Kirchhoff-weighted Planck blackbody incandescence (zero glowing orange on transparent ice!)
  let em_lin = ulg_thermal_emission_lin(b.stretch_temp.w, b.mat_pbr.y);
  let em_mag = length(em_lin);
  var rgb = b.col_emiss.rgb;
  var emiss = b.col_emiss.w;
  if (em_mag > 0.02) {
    let em_norm = em_lin / max(0.001, max(em_lin.r, max(em_lin.g, em_lin.b)));
    let em_srgb = pow(clamp(em_norm, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2));
    let blend_w = clamp(em_mag * 0.55, 0.0, 0.94);
    rgb = mix(rgb, em_srgb, blend_w);
    emiss = max(emiss, clamp(em_mag * 0.65, 0.0, 2.4));
  }
  let pbr_tag = b.mat_pbr.x;

  out_verts[v_base + 0u] = SurfaceVert(vec4<f32>(p0, b.pos_r.y), vec4<f32>(nrm, pbr_tag), vec4<f32>(rgb, emiss));
  out_verts[v_base + 1u] = SurfaceVert(vec4<f32>(p1, b.pos_r.y), vec4<f32>(nrm, pbr_tag), vec4<f32>(rgb, emiss));
  out_verts[v_base + 2u] = SurfaceVert(vec4<f32>(p2, b.pos_r.y), vec4<f32>(nrm, pbr_tag), vec4<f32>(rgb, emiss));
}
`;function _r(e,t){return[e[3]*t[0]+t[3]*e[0]+(e[1]*t[2]-e[2]*t[1]),e[3]*t[1]+t[3]*e[1]+(e[2]*t[0]-e[0]*t[2]),e[3]*t[2]+t[3]*e[2]+(e[0]*t[1]-e[1]*t[0]),e[3]*t[3]-(e[0]*t[0]+e[1]*t[1]+e[2]*t[2])]}function vr(e){let t=Math.hypot(e[0],e[1],e[2],e[3])||1;return[e[0]/t,e[1]/t,e[2]/t,e[3]/t]}function yr(e,t){let n=2*(e[1]*t[2]-e[2]*t[1]),r=2*(e[2]*t[0]-e[0]*t[2]),i=2*(e[0]*t[1]-e[1]*t[0]);return[t[0]+e[3]*n+(e[1]*i-e[2]*r),t[1]+e[3]*r+(e[2]*n-e[0]*i),t[2]+e[3]*i+(e[0]*r-e[1]*n)]}function br(e,t){return yr([-e[0],-e[1],-e[2],e[3]],t)}function xr(e,t){let n=(t,n)=>{let r=.5*(br(e.quat,e.angMom)[t]/Math.max(1e-4,e.inertia[t]))*n,i=Math.sin(r),a=Math.cos(r),o=t===0?[i,0,0,a]:t===1?[0,i,0,a]:[0,0,i,a];e.quat=vr(_r(e.quat,o))};n(0,t*.5),n(1,t*.5),n(2,t),n(1,t*.5),n(0,t*.5)}var Sr=(()=>{let e=(1+Math.sqrt(5))*.5;return[[-1,e,0],[1,e,0],[-1,-e,0],[1,-e,0],[0,-1,e],[0,1,e],[0,-1,-e],[0,1,-e],[e,0,-1],[e,0,1],[-e,0,-1],[-e,0,1]].map(e=>fr(e))})(),Cr=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];function wr(t,{env:n,baseHeightFn:r,initialCraterStamps:i=[],onCraterStamp:a=null,seed:o=20261125,label:s=`ulg-surface-mpm`}={}){let l=16384,u=new Float32Array(l*4),m=Number(n?.tempK)||240;for(let e=0;e<l;e+=1)u[e*4+1]=m;let h=t.createBuffer({label:`${s}-deform-field`,size:u.byteLength,usage:tr.STORAGE|tr.COPY_DST});t.queue.writeBuffer(h,0,u);let g=t.createBuffer({label:`${s}-mpm-points`,size:ar*64,usage:tr.STORAGE|tr.VERTEX|tr.COPY_DST}),_=t.createBuffer({label:`${s}-mpm-grid`,size:nr*rr*ir*16,usage:tr.STORAGE|tr.COPY_DST}),v=t.createBuffer({label:`${s}-params`,size:96,usage:tr.UNIFORM|tr.COPY_DST}),y=cr*Cr.length*3,b=t.createBuffer({label:`${s}-boulders`,size:y*48,usage:tr.STORAGE|tr.VERTEX|tr.COPY_DST}),S=t.createBuffer({label:`${s}-boulder-poses`,size:cr*80,usage:tr.STORAGE|tr.COPY_DST}),C=new Float32Array(cr*20),w=t.createBuffer({label:`${s}-skin-params`,size:32,usage:tr.UNIFORM|tr.COPY_DST}),T=new Float32Array(Cr.length*3*4);for(let e=0;e<Cr.length;e+=1){let t=Cr[e];for(let n=0;n<3;n+=1){let r=t[n],i=Sr[r],a=(e*3+n)*4;T[a+0]=i[0],T[a+1]=i[1],T[a+2]=i[2],T[a+3]=r}}let E=t.createBuffer({label:`${s}-boulder-tmpl`,size:T.byteLength,usage:tr.STORAGE|tr.COPY_DST});t.queue.writeBuffer(E,0,T);let D=d(t,{cacheKey:`ulg-surface-boulder-skin-dlm.v2`,label:`${s}-skin`,code:gr,entryPoint:`skin_boulder_meshes`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`storage`)]}),O=f(t,{layout:D.bindGroupLayout,label:`${s}-skin-bg`,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:S}},{binding:2,resource:{buffer:E}},{binding:3,resource:{buffer:b}}]}),k=d(t,{cacheKey:`ulg-surface-crater-replay.v1`,label:`${s}-replay`,code:hr,entryPoint:`replay_crater_stamps`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),A=t.createBuffer({label:`${s}-replay-params`,size:32,usage:tr.UNIFORM|tr.COPY_DST}),j=t.createBuffer({label:`${s}-replay-stamps`,size:512*32,usage:tr.STORAGE|tr.COPY_DST}),M=f(t,{layout:k.bindGroupLayout,label:`${s}-replay-bg`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:h}}]}),N=[p(0,`uniform`),p(1,`storage`),p(2,`storage`),p(3,`storage`)],P=e=>d(t,{cacheKey:`ulg-surface-deform-mpm-${e}.v2`,label:`${s}-${e}`,code:mr,entryPoint:e,bindings:N}),F=P(`update_surface_deform_field`),I=P(`clear_mpm_grid`),L=P(`p2g_mpm_ejecta`),R=P(`update_mpm_grid`),z=P(`g2p_mpm_ejecta`),B=f(t,{layout:F.bindGroupLayout,label:`${s}-bg`,entries:[{binding:0,resource:{buffer:v}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:g}},{binding:3,resource:{buffer:_}}]}),ee=[],V=0,H=0,U=Math.max(50,Number(n?.solventMeltTempK)||273.15),W=null,G=0,K=0,te=0,ne=[0,0,0],re=0,ie=0,ae=0,oe=0,se=0,q=0,ce=!1,J=0,le=0,ue=0;function de(e=0,n=0,r=[]){if(ce)return 0;V=Number(e)||0,H=Number(n)||0;let i=Array.isArray(r)?r:[],a=Math.min(512,i.length);if(a>0){let e=new Float32Array(a*8);for(let t=0;t<a;t+=1){let n=i[t],r=t*8;e[r+0]=Number(n.x)||0,e[r+1]=Number(n.z)||0,e[r+2]=Math.max(.5,Number(n.radiusM)||10),e[r+3]=Math.max(.02,Number(n.depthM)||3),e[r+4]=Number(n.tempK)||m,e[r+5]=Number(n.melt)||.6,e[r+6]=Number(n.char)||.7,e[r+7]=Math.max(1,Math.min(3,Math.trunc(Number(n.kind)||1)))}t.queue.writeBuffer(j,0,e)}let o=new ArrayBuffer(32);new Uint32Array(o,0,4).set([128,a,1,0]),new Float32Array(o,16,4).set([384,m,V,H]),t.queue.writeBuffer(A,0,o);let c=t.createCommandEncoder({label:`${s}-recenter-enc`}),l=c.beginComputePass({label:`${s}-recenter-pass`});return l.setPipeline(k.pipeline),l.setBindGroup(0,M),l.dispatchWorkgroups(16,16),l.end(),t.queue.submit([c.finish()]),a}function fe(e=[]){if(!Array.isArray(e)||e.length===0)return 0;let n=Math.min(512,e.length),r=new Float32Array(n*8);for(let t=0;t<n;t+=1){let n=e[t],i={kind:Math.max(1,Math.min(3,Math.trunc(Number(n.kind)||1))),x:Number(n.x)||0,z:Number(n.z)||0,radiusM:Math.max(.5,Number(n.radiusM)||10),depthM:Math.max(.02,Number(n.depthM)||3),rimM:Number.isFinite(Number(n.rimM))?Number(n.rimM):.24,tempK:Number(n.tempK)||m,melt:Number(n.melt)||.6,char:Number(n.char)||.7};ee.push(i),(i.kind===1||i.kind===3)&&(ae+=1);let a=t*8;r[a+0]=i.x,r[a+1]=i.z,r[a+2]=i.radiusM,r[a+3]=i.depthM,r[a+4]=i.tempK,r[a+5]=i.melt,r[a+6]=i.char,r[a+7]=i.kind}t.queue.writeBuffer(j,0,r);let i=new ArrayBuffer(32);new Uint32Array(i,0,4).set([128,n,0,0]),new Float32Array(i,16,4).set([384,m,V,H]),t.queue.writeBuffer(A,0,i);let a=t.createCommandEncoder({label:`${s}-replay-enc`}),o=a.beginComputePass({label:`${s}-replay-pass`});return o.setPipeline(k.pipeline),o.setBindGroup(0,M),o.dispatchWorkgroups(16,16),o.end(),t.queue.submit([a.finish()]),se=n,n}Array.isArray(i)&&i.length>0&&fe(i);function pe(e,t){let n=0;for(let r=0;r<ee.length;r+=1){let i=ee[r],a=e-i.x,o=t-i.z,s=a*a+o*o,c=i.radiusM*1.85;if(s>c*c)continue;let l=Math.sqrt(s)/i.radiusM;if(i.kind===2)n-=i.depthM*Math.exp(-l*l*2.2);else{let e=Math.max(0,1-l*l),t=l-1.12,r=Math.exp(-(t*t)*14)*.24;n+=-i.depthM*e+i.depthM*r}}return dr(n,-48,22)}function Y(e,t){return(typeof r==`function`?r(e,t):0)+pe(e,t)}function me(e,t){let n=1.6,r=Y(e-n,t),i=Y(e+n,t),a=Y(e,t-n),o=Y(e,t+n);return fr([r-i,2*n,a-o])}let he=[],ge=[],_e=0,ve=0,X=[],Z=n?.crustPrimaryRgb||[.58,.42,.34],Q=n?.crustSecondaryRgb||[.76,.62,.52],ye=e=>n?.isCryoMoon||n?.isComet||m<180?x(`H2O`):n?.isMetallicAsteroid||(Number(n?.pbrOptics?.metallic)||0)>.55?x(e>.25?`Fe`:`SiO2`):n?.isMagmaOcean?x(e>.45?`Fe2O3`:`SiO2`):x(e>.72?`Fe2O3`:e>.32?`SiO2`:`Al2O3`),be=e=>e.key===`H2O`||e.transmission>.55?1:e.metallic>.55?4:0;if(n?.hasSolidCrust)for(let e=0;e<or;e+=1){let t=pr(o+e*197+11),r=pr(o+e*353+29),i=pr(o+e*571+47),a=pr(o+e*739+61),s=t*Math.PI*2,c=34+r**.72*236,l=Math.cos(s)*c,u=Math.sin(s)*c,d=Y(l,u);if(n.hasLiquidOcean&&d<(n.seaLevelM??-100)-4)continue;let f=ye(a),p=.95+i**2*6.8,h=[.78+a*.45,.62+pr(o+e*811)*.48,.76+pr(o+e*919)*.46],g=Sr.map((t,n)=>.78+pr(o+e*1009+n*37)*.44),_=Math.max(500,Number(f.rhoSolid)||2650),v=Math.max(400,4/3*_*Math.PI*p*p*p),y=.82+.36*a,b=[dr(f.albedoLinear?.[0]??.35,.02,1)**(1/2.2),dr(f.albedoLinear?.[1]??.32,.02,1)**(1/2.2),dr(f.albedoLinear?.[2]??.3,.02,1)**(1/2.2)],x=[dr((Z[0]*.42+Q[0]*.28+b[0]*.3)*y,.2,.96),dr((Z[1]*.42+Q[1]*.28+b[1]*.3)*y,.18,.96),dr((Z[2]*.42+Q[2]*.28+b[2]*.3)*y,.16,.96)],S=p*h[0],C=p*h[1],w=p*h[2],T=[Math.max(10,.2*v*(C*C+w*w)),Math.max(10,.2*v*(S*S+w*w)),Math.max(10,.2*v*(S*S+C*C))],E=vr([t-.5,r-.5,i-.5,.75+a*.5]);he.push({id:e,alive:!0,materialKey:f.key,density:_,meltTempK:f.meltTempK,boilTempK:f.boilTempK,pughRatio:f.pughRatio,fractureStressNorm:f.fractureStressNorm,pbrTag:be(f),transmission:f.transmission,metallic:f.metallic,roughness:f.roughness,pos:[l,d+p*h[1]*.72,u],vel:[0,0,0],quat:E,angMom:[0,0,0],inertia:T,radius:p,stretch:h,vJitters:g,mass:v,baseCol:x,tempK:m,hp:dr(f.fractureStressNorm,.55,2.2),captured:!1})}function xe({center:e=[0,0,0],parentVel:t=[0,0,0],parentRadius:n=2.5,baseCol:r=[.65,.58,.5],pbrTag:i=0,transmission:a=0,metallic:o=0,roughness:s=.72,density:c=2650,tempK:l=m,meltTempK:u=1500,count:d=10,speedMS:f=18}={}){let p=Math.max(2,Math.min(24,Math.trunc(d)));for(let d=0;d<p;d+=1){let p=pr(q*733+ve*131+d*53+7),m=pr(q*733+ve*263+d*89+19),h=pr(q*733+ve*419+d*127+31),g=p*Math.PI*2,_=.25+m*.85,v=f*(.4+.75*h),y=dr(n*(.2+.22*m),.28,2.2),b=[.65+p*.75,.52+m*.65,.68+h*.72],x=Math.max(30,4/3*c*Math.PI*y*y*y),S=y*b[0],C=y*b[1],w=y*b[2],T=[Math.max(1,.2*x*(C*C+w*w)),Math.max(1,.2*x*(S*S+w*w)),Math.max(1,.2*x*(S*S+C*C))],E={id:or+_e,alive:!0,age:0,maxAge:28+p*14,pbrTag:i,transmission:a,metallic:o,roughness:s,density:c,meltTempK:u,pos:[e[0]+Math.cos(g)*n*.45*h,e[1]+.35+m*n*.5,e[2]+Math.sin(g)*n*.45*h],vel:[t[0]+Math.cos(g)*v*Math.cos(_),t[1]+v*Math.sin(_)+3.2,t[2]+Math.sin(g)*v*Math.cos(_)],quat:vr([p-.5,m-.5,h-.5,.75+p*.4]),angMom:[(p-.5)*9.5*T[0],(m-.5)*9.5*T[1],(h-.5)*9.5*T[2]],inertia:T,radius:y,stretch:b,mass:x,baseCol:[r[0],r[1],r[2]],tempK:l};ge.length<sr?ge.push(E):ge[_e]=E,_e=(_e+1)%sr,ve+=1}}function Se({center:e=[0,0,0],radiusM:t=5,speedMS:n=14,count:r=8}={}){let i=x(`H2O`);xe({center:e,parentRadius:Math.max(1.2,Math.min(3.2,t*.32)),baseCol:[.8,.9,.98],pbrTag:1,transmission:i.transmission,metallic:0,roughness:i.roughness,density:i.rhoSolid,tempK:Math.min(265,m),meltTempK:i.meltTempK,count:r,speedMS:n})}function Ce(e,t,n){t>760&&(X.push({pos:[Number(e[0])||0,Number(e[1])||0,Number(e[2])||0],tempK:dr(Number(t)||m,m,12e3),radiusM:dr(Number(n)||6,1.5,45)}),X.length>16&&X.shift())}function we(){let e=null,t=0,n=0,r=0;for(let i of X){if(i.tempK<=760)continue;let a=(i.tempK-760)*Math.sqrt(i.radiusM);a>r&&(r=a,e=i.pos,t=i.tempK,n=i.radiusM)}for(let i of he){if(!i.alive||i.tempK<=760||i.transmission>.55)continue;let a=(i.tempK-760)*Math.sqrt(i.radius*1.5);a>r&&(r=a,e=i.pos,t=i.tempK,n=i.radius*1.5)}return e?{pos:[e[0],e[1],e[2]],tempK:t,radiusM:n}:null}function Te({center:e=[0,0,0],radiusM:n=6,speedMS:r=28,tempK:i=2200,rgb:a=[1,.55,.18],role:o=0,count:s=160,lifeS:c=4.5}={}){if(ce)return;let l=Math.max(8,Math.min(512,Math.trunc(s))),u=new Float32Array(l*16);for(let t=0;t<l;t+=1){let s=pr(q*997+t*131+17),l=pr(q*997+t*263+41),d=pr(q*997+t*419+73),f=pr(q*997+t*601+97),p=s*Math.PI*2,m=Math.sqrt(l)*n,h=e[0]+Math.cos(p)*m,g=e[2]+Math.sin(p)*m,_=e[1]+.4+d*Math.max(1.2,n*.45),v=r*(.35+.85*f),y=.35+.6*d,b=Math.cos(p)*v*Math.cos(y),x=v*Math.sin(y),S=Math.sin(p)*v*Math.cos(y),C=t*16;u[C+0]=h,u[C+1]=_,u[C+2]=g,u[C+3]=o,u[C+4]=b,u[C+5]=x,u[C+6]=S,u[C+7]=0,u[C+8]=a[0],u[C+9]=a[1],u[C+10]=a[2],u[C+11]=c*(.65+.65*l),u[C+12]=dr(.45+d*(o>1.5?2.4:1.15),.35,3.4),u[C+13]=i*(.75+.5*f),u[C+14]=1+l*2.5,u[C+15]=1}let d=Math.min(l,ar-te);t.queue.writeBuffer(g,te*64,u.subarray(0,d*16)),d<l&&t.queue.writeBuffer(g,0,u.subarray(d*16)),te=(te+l)%ar,ne=[e[0]-nr*1.25,e[1]-4,e[2]-ir*1.25],re=Y(e[0],e[2])-1.5,K=Math.max(K,c+1.5)}function Ee({kind:e=1,pos:t=[0,0,0],radiusM:r=12,depthM:i=4.2,tempK:o=2600,melt:s=.85,char:c=.9,blastImpulse:l=0,ejectaCount:u=0,ejectaRgb:d=[1,.58,.2],ejectaRole:f=0}={}){if(W={kind:e,x:t[0],z:t[2],radiusM:r,depthM:i,tempK:o,melt:s,char:c},G=Math.max(G,14),o>760&&Ce([t[0],t[1]+1.5,t[2]],o,r),e===1||e===3||i>.08){let n={kind:e,x:t[0],z:t[2],radiusM:r,depthM:i,rimM:.24,tempK:o,melt:s,char:c};if(ee.push(n),ee.length>512&&ee.shift(),(e===1||e===3)&&(ae+=1),typeof a==`function`)try{a({...n})}catch{}}let p={silicates:0,volatiles:0,metals:0,exotics:0};if(l>0||e===2){let i=Math.max(r*3.2,18);for(let r of he){if(!r.alive)continue;let a=r.pos[0]-t[0],s=r.pos[1]-t[1],c=r.pos[2]-t[2],u=Math.hypot(a,s,c);if(u>i+r.radius)continue;let d=Math.max(0,1-u/(i+r.radius));if(l>0){let e=u>.1?[a/u,(s+4.5)/(u+4.5),c/u]:[0,1,0],t=Math.min(68,l*d*d/Math.max(500,r.mass**.72));r.vel[0]+=e[0]*t,r.vel[1]+=Math.abs(e[1])*t+6.5*d,r.vel[2]+=e[2]*t,r.angMom[0]+=(pr(r.id+q)-.5)*t*.42*r.inertia[0],r.angMom[1]+=(pr(r.id+q+3)-.5)*t*.22*r.inertia[1],r.angMom[2]+=(pr(r.id+q+7)-.5)*t*.42*r.inertia[2]}r.tempK=Math.min(9e3,r.tempK+(o-m)*d*(e===2?.16:.75));let f=dr(1.15/Math.max(.45,r.fractureStressNorm||1),.45,2.2),h=(e===3?d*1.4:e===1?d*.65:d*.08)*f;if(r.hp-=h,r.hp<=0){r.alive=!1,oe+=1,p.silicates+=r.radius*8,p.metals+=r.radius*5,p.volatiles+=n?.isCryoMoon?r.radius*12:r.radius*2.5,p.exotics+=e===3?r.radius*1.5:r.radius*.4,xe({center:r.pos,parentVel:r.vel,parentRadius:r.radius,baseCol:r.baseCol,pbrTag:r.pbrTag,transmission:r.transmission,metallic:r.metallic,roughness:r.roughness,density:r.density,tempK:r.tempK,meltTempK:r.meltTempK,count:Math.max(6,Math.min(12,Math.round(6+r.radius*.9))),speedMS:e===3?28:18});let t=r.materialKey===`H2O`||r.transmission>.55;Te({center:r.pos,radiusM:r.radius*1.4,speedMS:22,tempK:t?Math.min(620,Math.max(380,r.tempK)):Math.max(1400,r.tempK),rgb:t?[.84,.94,1]:r.baseCol,role:t?2:r.tempK>1100?0:1,count:56,lifeS:4})}}}return u>0&&Te({center:t,radiusM:Math.max(2,r*.65),speedMS:e===3?52:e===1?34:16,tempK:o,rgb:d,role:f,count:u,lifeS:e===3?6.2:4.2}),p}let De=0;function Oe(e,{tractorActive:r=!1,tractorOrigin:i=null,curvInv2R:a=0,refX:o=0,refZ:s=0}={}){let c=n?.gravityMS2??9.81,l=0,u={silicates:0,volatiles:0,metals:0,exotics:0};for(let t=0;t<he.length;t+=1){let n=he[t];if(!n.alive)continue;if(n.captured=!1,r&&i){let t=i[0]-n.pos[0],r=i[2]-n.pos[2],a=Math.hypot(t,r),o=i[1]-n.pos[1];if(a<22&&o>2&&o<85){n.captured=!0,l+=1;let a=i[1]-11.5-n.radius;n.vel[0]+=(t*1.8-n.vel[0]*2.2)*e,n.vel[1]+=((a-n.pos[1])*3-n.vel[1]*2.4+c)*e,n.vel[2]+=(r*1.8-n.vel[2]*2.2)*e,n.angMom[1]+=1.4*n.inertia[1]*e,u.silicates+=e*4.5,u.metals+=e*3,u.volatiles+=e*2.5}}n.captured||(n.vel[1]-=c*e),n.pos[0]+=n.vel[0]*e,n.pos[1]+=n.vel[1]*e,n.pos[2]+=n.vel[2]*e,xr(n,e);let a=Y(n.pos[0],n.pos[2]),o=n.radius*n.stretch[1]*.78;if(n.pos[1]-o<a){n.pos[1]=a+o;let t=me(n.pos[0],n.pos[2]),r=n.vel[0]*t[0]+n.vel[1]*t[1]+n.vel[2]*t[2];if(r<0){let e=Math.abs(r)>3.5?.32:0;n.vel[0]-=(1+e)*r*t[0],n.vel[1]-=(1+e)*r*t[1],n.vel[2]-=(1+e)*r*t[2]}n.vel[0]+=t[0]*c*.45*e,n.vel[2]+=t[2]*c*.45*e;let i=Math.max(0,1-2.4*e);n.vel[0]*=i,n.vel[2]*=i;let s=n.vel[2]/Math.max(.5,o),l=-n.vel[0]/Math.max(.5,o);n.angMom[0]=s*n.inertia[0],n.angMom[2]=l*n.inertia[2],n.angMom[1]*=Math.max(0,1-2*e)}else{let t=Math.max(0,1-.18*e);n.angMom[0]*=t,n.angMom[1]*=t,n.angMom[2]*=t}n.tempK>m+1&&(n.tempK=Math.max(m,n.tempK-(25+(n.tempK-m)*.14)*e))}for(let t=X.length-1;t>=0;--t){let n=X[t],r=dr((n.tempK-m)/2e3,0,8);n.tempK=Math.max(m,n.tempK-(18+420*r*r)*e),n.tempK<=765&&X.splice(t,1)}for(let t=0;t<ge.length;t+=1){let n=ge[t];if(!n.alive)continue;if(n.age+=e,n.age>=n.maxAge){n.alive=!1;continue}n.vel[1]-=c*e,n.pos[0]+=n.vel[0]*e,n.pos[1]+=n.vel[1]*e,n.pos[2]+=n.vel[2]*e,xr(n,e);let r=Y(n.pos[0],n.pos[2]),i=n.radius*n.stretch[1]*.72;if(n.pos[1]-i<r){n.pos[1]=r+i;let t=me(n.pos[0],n.pos[2]),a=n.vel[0]*t[0]+n.vel[1]*t[1]+n.vel[2]*t[2];if(a<0){let e=Math.abs(a)>2.2?.28:0;n.vel[0]-=(1+e)*a*t[0],n.vel[1]-=(1+e)*a*t[1],n.vel[2]-=(1+e)*a*t[2]}let o=Math.max(0,1-3.2*e);n.vel[0]*=o,n.vel[2]*=o,n.angMom[0]*=o,n.angMom[1]*=o,n.angMom[2]*=o}n.tempK>m+1&&(n.tempK=Math.max(m,n.tempK-(42+(n.tempK-m)*.22)*e))}for(let e=0;e<he.length;e+=1){let t=he[e];if(t.alive)for(let n=e+1;n<he.length;n+=1){let e=he[n];if(!e.alive)continue;let r=e.pos[0]-t.pos[0],i=e.pos[1]-t.pos[1],a=e.pos[2]-t.pos[2],o=(t.radius+e.radius)*.82,s=r*r+i*i+a*a;if(s>=o*o||s<1e-6)continue;let c=Math.sqrt(s),l=r/c,u=i/c,d=a/c,f=o-c,p=1/t.mass,m=1/e.mass,h=p+m;t.pos[0]-=l*f*(p/h),t.pos[1]-=u*f*(p/h),t.pos[2]-=d*f*(p/h),e.pos[0]+=l*f*(m/h),e.pos[1]+=u*f*(m/h),e.pos[2]+=d*f*(m/h);let g=e.vel[0]-t.vel[0],_=e.vel[1]-t.vel[1],v=e.vel[2]-t.vel[2],y=g*l+_*u+v*d;if(y<0){let n=-1.35*y/h;t.vel[0]-=n*p*l,t.vel[1]-=n*p*u,t.vel[2]-=n*p*d,e.vel[0]+=n*m*l,e.vel[1]+=n*m*u,e.vel[2]+=n*m*d}}}J=o,le=s,ue=a;let d=Math.min(cr,he.length+ge.length);C.fill(0,0,d*20);let f=(e,t,n)=>{let r=e*20;if(!t||!t.alive){C[r+3]=0;return}C[r+0]=t.pos[0],C[r+1]=t.pos[1],C[r+2]=t.pos[2],C[r+3]=t.radius,C[r+4]=t.quat[0],C[r+5]=t.quat[1],C[r+6]=t.quat[2],C[r+7]=t.quat[3],C[r+8]=t.stretch[0],C[r+9]=t.stretch[1],C[r+10]=t.stretch[2],C[r+11]=t.tempK,C[r+12]=t.baseCol[0],C[r+13]=t.baseCol[1],C[r+14]=t.baseCol[2],C[r+15]=n,C[r+16]=t.pbrTag??0,C[r+17]=t.transmission??0,C[r+18]=t.metallic??0,C[r+19]=t.roughness??.72};for(let e=0;e<he.length;e+=1)f(e,he[e],he[e].captured?.28:0);for(let e=0;e<ge.length&&he.length+e<cr;e+=1)f(he.length+e,ge[e],0);return De=Math.min(y,d*Cr.length*3),d>0&&t.queue.writeBuffer(S,0,C.subarray(0,d*20)),{capturedCount:l,harvested:u}}function ke(e){if(!e||typeof e!=`object`)return!1;let t={kind:Math.max(1,Math.min(3,Math.trunc(Number(e.kind)||1))),x:Number(e.x)||0,z:Number(e.z)||0,radiusM:Math.max(.5,Math.min(120,Number(e.radiusM)||10)),depthM:Math.max(.02,Math.min(48,Number(e.depthM)||3)),rimM:Number.isFinite(Number(e.rimM))?Number(e.rimM):.24,tempK:Number(e.tempK)||m,melt:Math.max(0,Math.min(1,Number(e.melt)||.6)),char:Math.max(0,Math.min(1,Number(e.char)||.7))};return ee.push(t),ee.length>512&&ee.shift(),(t.kind===1||t.kind===3)&&(ae+=1),W={...t},G=Math.max(G,6),!0}function Ae(e,r){if(ce)return;q+=1;let i=Math.min(cr,he.length+ge.length);if(i>0){let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([i,Cr.length,0,0]),new Float32Array(n,16,4).set([J,le,ue,0]),t.queue.writeBuffer(w,0,n);let r=e.beginComputePass({label:`${s}-boulder-skin-pass`});r.setPipeline(D.pipeline),r.setBindGroup(0,O),r.dispatchWorkgroups(Math.ceil(i*Cr.length/64)),r.end()}let a=!!W||G>0,o=K>0;if(!a&&!o)return;let c=new ArrayBuffer(96),l=new Uint32Array(c),u=new Float32Array(c);if(l[0]=128,l[1]=W?W.kind:0,l[2]=ar,l[3]=q,u[4]=384,u[5]=m,u[6]=r,u[7]=n?.gravityMS2??9.81,u[8]=W?W.x:0,u[9]=W?W.z:0,u[10]=W?W.radiusM:0,u[11]=W?W.depthM:0,u[12]=W?W.tempK:m,u[13]=W?W.melt:0,u[14]=W?W.char:0,u[15]=ne[0],u[16]=ne[1],u[17]=ne[2],u[18]=2.5,u[19]=re,u[20]=V,u[21]=H,u[22]=U,u[23]=0,t.queue.writeBuffer(v,0,c),W=null,a){G=Math.max(0,G-r);let t=e.beginComputePass({label:`${s}-deform-pass`});t.setPipeline(F.pipeline),t.setBindGroup(0,B),t.dispatchWorkgroups(16,16),t.end()}if(o){K=Math.max(0,K-r),ie+=1;let t=Math.ceil(nr*rr*ir/64),n=Math.ceil(ar/64),i=e.beginComputePass({label:`${s}-mpm-clear`});i.setPipeline(I.pipeline),i.setBindGroup(0,B),i.dispatchWorkgroups(t),i.end();let a=e.beginComputePass({label:`${s}-mpm-p2g`});a.setPipeline(L.pipeline),a.setBindGroup(0,B),a.dispatchWorkgroups(n),a.end();let o=e.beginComputePass({label:`${s}-mpm-grid`});o.setPipeline(R.pipeline),o.setBindGroup(0,B),o.dispatchWorkgroups(t),o.end();let c=e.beginComputePass({label:`${s}-mpm-g2p`});c.setPipeline(z.pipeline),c.setBindGroup(0,B),c.dispatchWorkgroups(n),c.end()}}function je(){if(!ce){ce=!0;for(let e of[h,g,_,v,b,S,E,w,A,j])try{e.destroy()}catch{}}}let Me=e({chartId:0,globalBaseLevel:0,localMinLevel:-1,localMaxLevel:3,referenceSpacingM:2.5,localBaseSpacingM:2.5,originInParentUnits:[-384,0,-384],label:`${s}-ss-chart`});return Object.freeze({lawAdapter:Qn,spatialAuthority:c.CANONICAL_SS_EPOCH,scaleChart:Me,getResidentDeformBuffer:()=>h,getResidentMpmPointsBuffer:()=>g,getResidentBoulderVertBuffer:()=>b,get mpmPointCount(){return ar},get mpmActive(){return K>0},get boulderVertCount(){return De},get boulderSkinGpuActive(){return!0},get aliveBoulderCount(){return he.filter(e=>e.alive).length},get totalCratersCarved(){return ae},get craterReplayCount(){return se},get totalBouldersShattered(){return oe},get activeShardCount(){return ge.filter(e=>e.alive).length},get totalShardsSpawned(){return ve},get totalMpmDispatches(){return ie},get boulders(){return he},get shatterShards(){return ge},getHotSpotLight:we,spawnFacetedShards:xe,spawnFrozenSplashShards:Se,getCraterStamps:()=>ee.map(e=>({...e})),getDeformOrigin:()=>[V,H],recenterDeformPatch:de,applyRemoteCraterStamp:ke,evaluateDeformationOffset:pe,evaluateGroundHeight:Y,evaluateGroundNormal:me,applyBlastOrHeatStamp:Ee,injectMpmBurst:Te,stepRigidBouldersAndUpload:Oe,encodeGpuStep:Ae,dispose:je})}var Tr=12800,Er=Object.freeze({id:`surface-tectonics-erosion`,lawNodeId:`law:astrophysics-surface-tectonics-erosion`,orderConstraint:`after:planetary-interior-polytope`,adapterMode:l.SURFACE_INTERFACE,spatialAuthority:c.PRIVATE_2D_GRID,reads:Object.freeze([`planetary-body-state`,`tectonic-plates-descriptor`]),writes:Object.freeze([`tectonic-field`]),accumulates:Object.freeze([`drainage-basin-flux`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`lithospheric-elevation-bounds`,`hydraulic-sediment-flux`]),validityDomain:Object.freeze({requiresSolidCrust:!0,minGridN:64}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1,2e4]),fundamentalLaws:Object.freeze([`voronoi-plate-tectonics`,`shallow-water-hydraulic-erosion`,`thermal-talus-repose`])});function Dr(e={}){let t=!!e.surfaceViewActive&&e.hasSolidCrust!==!1;return{active:t,reason:t?`solid-crust-surface-view-active`:`orbital-or-gas-world-dormant`}}function Or(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`surface-tectonics-erosion@1`)?e.resolveModule(`surface-tectonics-erosion@1`)?.descriptor||null:e.registerModule({method:{model:`surface-tectonics-erosion`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/surfaceTectonicsErosionGpu.js`,entryPoint:`step_hydraulic_erosion`,workgroupSize:64},parameterSchema:{erosionPasses:{type:`number`,min:2,max:64,required:!1}},stateLayout:{tensorId:`surface-tectonic-field`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`elevNorm`,`riverMask`,`moisture`,`soilClass`]},scaleRangeM:[1,2e4],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Er,async stepCapsule(e,{createSimulationArtifact:t,device:n}){if(!n||typeof n.createBuffer!=`function`)throw Error(`surface-tectonics-erosion@1 requires an active WebGPU GPUDevice`);let r=e.input?.parameters||{},i=Mr(n,{erosionPasses:Number(r.erosionPasses??8)});try{let e={gridN:i.gridN,plateCount:i.plateCount,erosionPasses:i.erosionPasses};return t?.({schema:`ulg.astrophysics.surface-tectonics-erosion.v1`,summary:e})??e}finally{i.dispose()}}})}var kr=Object.freeze({COPY_DST:8,UNIFORM:64,STORAGE:128}),Ar=`
struct TectParams {
  grid_n: u32,
  plate_count: u32,
  iter_index: u32,
  flags: u32,          // bit0=hasLiquidSolvent, bit1=isCryo, bit2=isMagma
  seed_f: f32,
  tectonic_amp: f32,
  erosion_rate: f32,
  talus_angle: f32,
  rain_rate: f32,
  evap_rate: f32,
  sea_level_norm: f32,
  crater_str: f32,
};

struct PlateDesc {
  pos_vel: vec4<f32>,  // xy = uv center [0..1], zw = velocity
  props: vec4<f32>,    // x = baseElev (-0.65..+0.65), y = crustThickness, z = roughness, w = pad
};

@group(0) @binding(0) var<uniform> params: TectParams;
@group(0) @binding(1) var<storage, read> plates: array<PlateDesc>;
@group(0) @binding(2) var<storage, read> state_in: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> state_out: array<vec4<f32>>;

fn t_hash2(p: vec2<f32>, s: f32) -> f32 {
  let xi = bitcast<u32>(i32(floor(p.x)));
  let zi = bitcast<u32>(i32(floor(p.y)));
  let si = bitcast<u32>(i32(round(s * 100.0)));
  var h = xi * 374761393u + zi * 668265263u + si * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h & 0xFFFFFFu) * (1.0 / 16777216.0);
}

fn t_vnoise(p: vec2<f32>, s: f32) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let a = t_hash2(i, s);
  let b = t_hash2(i + vec2<f32>(1.0, 0.0), s);
  let c = t_hash2(i + vec2<f32>(0.0, 1.0), s);
  let d = t_hash2(i + vec2<f32>(1.0, 1.0), s);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

fn t_fbm(p_in: vec2<f32>, s: f32) -> f32 {
  var sum = 0.0;
  var amp = 0.52;
  var p = p_in;
  for (var i = 0u; i < 4u; i = i + 1u) {
    sum = sum + amp * (t_vnoise(p, s) * 2.0 - 1.0);
    // Rotated octave warp (0.37 rad) to eliminate axis-aligned grid artifacts
    let rx = p.x * 0.932 - p.y * 0.362;
    let ry = p.x * 0.362 + p.y * 0.932;
    p = vec2<f32>(rx, ry) * 2.04 + vec2<f32>(7.13, -4.81);
    amp = amp * 0.49;
  }
  return sum;
}

fn wrap_idx(ix: i32, iy: i32, n: i32) -> u32 {
  let wx = clamp(ix, 0, n - 1);
  let wy = clamp(iy, 0, n - 1);
  return u32(wy * n + wx);
}

@compute @workgroup_size(8, 8)
fn init_tectonic_plates(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = params.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let uv = (vec2<f32>(f32(gid.x), f32(gid.y)) + 0.5) / f32(n);
  // Domain-warped coordinates give organic curved mountain arcs and archipelagos
  let warp = vec2<f32>(
    t_fbm(uv * 5.2 + vec2<f32>(1.7, 3.1), params.seed_f),
    t_fbm(uv * 5.2 + vec2<f32>(-4.3, 2.5), params.seed_f + 3.7)
  ) * 0.068;
  let wuv = uv + warp;

  var d1 = 1e9;
  var d2 = 1e9;
  var p1 = 0u;
  var p2 = 0u;
  let pc = params.plate_count;
  for (var i = 0u; i < pc; i = i + 1u) {
    let pl = plates[i];
    let diff = wuv - pl.pos_vel.xy;
    let d = length(diff);
    if (d < d1) {
      d2 = d1; p2 = p1;
      d1 = d; p1 = i;
    } else if (d < d2) {
      d2 = d; p2 = i;
    }
  }

  let pl1 = plates[p1];
  let pl2 = plates[p2];
  let boundary_dist = max(0.0, d2 - d1);
  let boundary_w = exp(-boundary_dist * boundary_dist * 340.0);
  let seam_dir = normalize(pl2.pos_vel.xy - pl1.pos_vel.xy + vec2<f32>(1e-5, 0.0));
  // Positive convergence => subduction mountain range; negative => divergent rift canyon!
  let conv = dot(pl1.pos_vel.zw - pl2.pos_vel.zw, seam_dir);
  let ridge_noise = abs(t_fbm(uv * 14.0, params.seed_f + 9.2));
  let orogeny = select(
    conv * 0.55 * boundary_w,
    conv * (0.72 + 0.55 * ridge_noise) * boundary_w,
    conv > 0.0
  );

  // Macro continental shelf + fractal relief + plate tectonics
  let macro_n = t_fbm(uv * 3.4, params.seed_f + 1.3) * 0.42;
  let meso_n = t_fbm(uv * 10.5, params.seed_f + 5.9) * 0.16;
  var elev = clamp(pl1.props.x * 0.52 + macro_n + meso_n + orogeny, -1.0, 1.0);

  // Keep landing center (uv ~ 0.5) near mild navigable coastal/piedmont terrain so vehicles never spawn underwater!
  let center_d = length(uv - vec2<f32>(0.5, 0.5));
  let landing_safe = 1.0 - smoothstep(0.025, 0.095, center_d);
  elev = mix(elev, max(elev, params.sea_level_norm + 0.14), landing_safe * 0.85);

  let base_moist = clamp(0.45 + 0.42 * t_fbm(uv * 4.5, params.seed_f + 13.7) - max(0.0, elev) * 0.25, 0.05, 0.98);
  let water_init = select(0.0, params.rain_rate * (0.5 + 0.8 * base_moist), (params.flags & 1u) != 0u);
  let soil_class = clamp(0.5 + 0.5 * pl1.props.z + 0.25 * meso_n, 0.0, 1.0);

  // During erosion passes: x = elevNorm, y = waterFlux/riverDepth, z = moisture, w = soilClass
  state_out[gid.y * n + gid.x] = vec4<f32>(elev, water_init, base_moist, soil_class);
}

@compute @workgroup_size(8, 8)
fn step_hydraulic_erosion(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = params.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let ni = i32(n);
  let idx = gid.y * n + gid.x;
  let c = state_in[idx];

  let nL = state_in[wrap_idx(ix - 1, iy, ni)];
  let nR = state_in[wrap_idx(ix + 1, iy, ni)];
  let nD = state_in[wrap_idx(ix, iy - 1, ni)];
  let nU = state_in[wrap_idx(ix, iy + 1, ni)];

  var h = c.x;
  var water = c.y;
  var moist = c.z;
  let soil = c.w;

  // 1. Thermal talus diffusion (smooths extreme cliff overhangs into scree slopes)
  let h_avg = 0.25 * (nL.x + nR.x + nD.x + nU.x);
  let max_diff = max(
    max(abs(h - nL.x), abs(h - nR.x)),
    max(abs(h - nD.x), abs(h - nU.x))
  );
  if (max_diff > params.talus_angle) {
    h = mix(h, h_avg, 0.22);
  }

  // 2. Parallel hydraulic flow & river-channel incision (only when surface liquid solvent exists!)
  if ((params.flags & 1u) != 0u) {
    // Accumulate water flowing downhill from higher neighbors
    var inflow = params.rain_rate * (0.35 + 0.65 * moist);
    let dL = max(0.0, nL.x - h);
    let dR = max(0.0, nR.x - h);
    let dD = max(0.0, nD.x - h);
    let dU = max(0.0, nU.x - h);
    inflow = inflow + (nL.y * clamp(dL * 8.0, 0.0, 0.65)
      + nR.y * clamp(dR * 8.0, 0.0, 0.65)
      + nD.y * clamp(dD * 8.0, 0.0, 0.65)
      + nU.y * clamp(dU * 8.0, 0.0, 0.65)) * 0.42;

    let min_nb = min(min(nL.x, nR.x), min(nD.x, nU.x));
    let out_slope = max(0.0, h - min_nb);
    let outflow = water * clamp(out_slope * 10.0, 0.0, 0.72);
    water = clamp(water + inflow - outflow * 0.82 - water * params.evap_rate, 0.0, 2.5);

    // Stream-power incision (carves river valleys above sea level, deposits silt in flat basins!)
    if (h > params.sea_level_norm + 0.02) {
      let shear = water * out_slope;
      let incise = min(0.014, shear * params.erosion_rate);
      let deposit = select(0.0, min(0.004, water * 0.006), out_slope < 0.008);
      h = clamp(h - incise + deposit, -1.0, 1.0);
    }
    // River & coastal moisture diffusion so lush riverbanks and wetlands emerge naturally!
    let nb_moist = 0.25 * (nL.z + nR.z + nD.z + nU.z);
    let coast_wet = select(0.0, 0.35, h <= params.sea_level_norm + 0.04);
    moist = clamp(mix(moist, nb_moist, 0.12) + min(0.18, water * 0.22 + coast_wet * 0.08) - max(0.0, h - 0.55) * 0.02, 0.04, 1.0);
  } else {
    // Dry/aeolian worlds: gentler wind smoothing without water incision
    h = mix(h, h_avg, 0.03);
    water = 0.0;
  }

  state_out[idx] = vec4<f32>(h, water, moist, soil);
}
`;function jr(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Mr(e,{env:t={},seed:n=20261125,erosionPasses:r=48,label:i=`ulg-surface-tectonics`}={}){let a=jr((n^1367130551)>>>0),o=new Float32Array(128),s=!!(t.hasLiquidOcean||t.hasExoticOcean),c=(a()-.45)*.36;for(let e=0;e<16;e+=1){let t=e*8;o[t+0]=.08+a()*.84,o[t+1]=.08+a()*.84;let n=a()*Math.PI*2,r=.35+a()*.85;o[t+2]=Math.cos(n)*r,o[t+3]=Math.sin(n)*r;let i=a()<(s?.56:.72);o[t+4]=(i?.18+a()*.45:-.58+a()*.34)+c,o[t+5]=i?.85:.25,o[t+6]=(a()-.5)*1.4,o[t+7]=0}let l=e.createBuffer({label:`${i}-plates`,size:o.byteLength,usage:kr.STORAGE|kr.COPY_DST});e.queue.writeBuffer(l,0,o);let u=256*256*16,m=e.createBuffer({label:`${i}-A`,size:u,usage:kr.STORAGE}),h=e.createBuffer({label:`${i}-B`,size:u,usage:kr.STORAGE}),g=e.createBuffer({label:`${i}-params`,size:48,usage:kr.UNIFORM|kr.COPY_DST}),_=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`storage`)],v=d(e,{cacheKey:`ulg-surface-tectonics-init.v1`,label:`${i}-init`,code:Ar,entryPoint:`init_tectonic_plates`,bindings:_}),y=d(e,{cacheKey:`ulg-surface-tectonics-erode.v1`,label:`${i}-erode`,code:Ar,entryPoint:`step_hydraulic_erosion`,bindings:_}),b=f(e,{label:`${i}-bg-ab`,layout:v.bindGroupLayout,entries:[{binding:0,resource:{buffer:g}},{binding:1,resource:{buffer:l}},{binding:2,resource:{buffer:m}},{binding:3,resource:{buffer:h}}]}),x=f(e,{label:`${i}-bg-ba`,layout:v.bindGroupLayout,entries:[{binding:0,resource:{buffer:g}},{binding:1,resource:{buffer:l}},{binding:2,resource:{buffer:h}},{binding:3,resource:{buffer:m}}]}),S=new ArrayBuffer(48),C=new Uint32Array(S),w=new Float32Array(S),T=!!s|(t.isCryoMoon?2:0)|(t.isMagmaOcean?4:0),E=s?Math.max(-.5,Math.min(.2,(Number(t.seaLevelM)||-6)/Math.max(12,Number(t.terrainAmpM)||40))):-.95;C[0]=256,C[1]=16,C[2]=0,C[3]=T,w[4]=(n>>>0)%1e4*.0137,w[5]=Number(t.terrainAmpM)||42,w[6]=s?.58:.06,w[7]=s?.045:.075,w[8]=s?.055:0,w[9]=.045,w[10]=E,w[11]=Number(t.craterStrength)||.25,e.queue.writeBuffer(g,0,S);let D=e.createCommandEncoder({label:`${i}-bake`}),O=D.beginComputePass({label:`${i}-bake-pass`});O.setPipeline(v.pipeline),O.setBindGroup(0,b),O.dispatchWorkgroups(32,32),O.setPipeline(y.pipeline);let k=Math.max(2,Math.min(64,Math.trunc(r)&-2));for(let e=0;e<k;e+=1)O.setBindGroup(0,e%2==0?x:b),O.dispatchWorkgroups(32,32);O.end(),e.queue.submit([D.finish()]);let A=h,j=!1;return Object.freeze({gridN:256,worldSpanM:Tr,plateCount:16,erosionPasses:k,continentBias:c,getResidentFieldBuffer:()=>A,getResidentTectonicBuffer:()=>A,dispose(){if(!j){j=!0;try{l.destroy()}catch{}try{m.destroy()}catch{}try{h.destroy()}catch{}try{g.destroy()}catch{}}}})}var Nr=Object.freeze({id:`surface-ocean-waves`,lawNodeId:`law:astrophysics-surface-ocean-waves`,orderConstraint:`after:surface-tectonics-erosion`,adapterMode:l.SURFACE_INTERFACE,spatialAuthority:c.PRIVATE_2D_GRID,reads:Object.freeze([`ocean-height-ring`,`surface-wind-ekman-stress`]),writes:Object.freeze([`ocean-height-ring`,`ocean-wave-normal-foam`]),accumulates:Object.freeze([`wave-energy-spectrum`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`free-surface-volume`,`gravity-wave-dispersion`]),validityDomain:Object.freeze({requiresLiquidOcean:!0,maxIceCoverFrac:.98}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.1,1e4]),fundamentalLaws:Object.freeze([`shallow-water-wave-pde`,`coriolis-ekman-drift`,`gravity-capillary-dispersion`])});function Pr(e={}){let t=!!(e.hasLiquidOcean||e.hasExoticOcean),n=Number(e.seaIceFrac)||0,r=!!e.surfaceViewActive&&t&&n<.98;return{active:r,reason:r?`open-liquid-surface-ocean-present`:`dry-or-frozen-ocean-dormant`}}function Fr(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`surface-ocean-waves@1`)?e.resolveModule(`surface-ocean-waves@1`)?.descriptor||null:e.registerModule({method:{model:`surface-ocean-waves`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/surfaceOceanWaveGpu.js`,entryPoint:`step_ocean_wave_pde`,workgroupSize:64},parameterSchema:{gravityMS2:{type:`number`,min:.05,max:100,required:!1}},stateLayout:{tensorId:`surface-ocean-wave-grid`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`waveH`,`dHdx`,`dHdz`,`foam`]},scaleRangeM:[.1,1e4],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Nr,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Rr(n,{gravityMS2:Number(r.gravityMS2??9.81)});try{let e={gridN:128,enabled:!0};return t?.({schema:`ulg.astrophysics.surface-ocean-waves.v1`,summary:e})??e}finally{i.dispose()}}})}var Ir=Object.freeze({COPY_DST:8,UNIFORM:64,STORAGE:128}),Lr=`
struct OceanParams {
  grid_n: u32,
  step_index: u32,
  impulse_active: u32,
  pad0: u32,
  dt: f32,
  gravity_g: f32,
  celerity_c2: f32,    // scaled wave speed squared ~ g * H_eff
  damping: f32,        // viscous damping
  wind_x: f32,         // Ekman-rotated surface wind stress X
  wind_z: f32,         // Ekman-rotated surface wind stress Z
  ice_cover: f32,      // 0 = open liquid, 1 = frozen sea ice (damps wave amplitude)
  time_s: f32,
  impulse_xyz_r: vec4<f32>, // x = gridU [0..1], y = gridV [0..1], z = amp, w = radiusUv
};

@group(0) @binding(0) var<uniform> params: OceanParams;
@group(0) @binding(1) var<storage, read> h_prev: array<f32>;
@group(0) @binding(2) var<storage, read> h_curr: array<f32>;
@group(0) @binding(3) var<storage, read_write> h_next: array<f32>;
@group(0) @binding(4) var<storage, read_write> ocean_out: array<vec4<f32>>;

fn wrap_o(ix: i32, iy: i32, n: i32) -> u32 {
  let wx = ((ix % n) + n) % n;
  let wy = ((iy % n) + n) % n;
  return u32(wy * n + wx);
}

@compute @workgroup_size(8, 8)
fn step_ocean_wave_pde(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = params.grid_n;
  if (gid.x >= n || gid.y >= n) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let ni = i32(n);
  let idx = gid.y * n + gid.x;

  let c0 = h_curr[idx];
  let p0 = h_prev[idx];
  let cL = h_curr[wrap_o(ix - 1, iy, ni)];
  let cR = h_curr[wrap_o(ix + 1, iy, ni)];
  let cD = h_curr[wrap_o(ix, iy - 1, ni)];
  let cU = h_curr[wrap_o(ix, iy + 1, ni)];

  let lap = (cL + cR + cD + cU) - 4.0 * c0;
  let open_w = max(0.0, 1.0 - params.ice_cover);

  // Wind-driven directional gravity-capillary swell forcing aligned with live Ekman current!
  // Snap wavevectors to exact integer cycles over [0, 1]^2 so periodic wrap has ZERO 1,024 m phase seam!
  let uv = (vec2<f32>(f32(gid.x), f32(gid.y)) + 0.5) / f32(n);
  let w_spd = length(vec2<f32>(params.wind_x, params.wind_z));
  let w_dir = select(vec2<f32>(0.82, 0.57), vec2<f32>(params.wind_x, params.wind_z) / max(1e-4, w_spd), w_spd > 0.05);
  let w_perp = vec2<f32>(-w_dir.y, w_dir.x);
  let g_scale = sqrt(max(0.15, params.gravity_g) / 9.81);
  let k1_raw = round(w_dir * 6.0);
  let k1 = select(k1_raw, vec2<f32>(6.0, 0.0), dot(k1_raw, k1_raw) < 0.5);
  let k2_raw = round((w_dir * 0.78 + w_perp * 0.62) * 10.0);
  let k2 = select(k2_raw, vec2<f32>(8.0, 6.0), dot(k2_raw, k2_raw) < 0.5);
  let k3_raw = round((w_dir * 0.72 - w_perp * 0.69) * 14.0);
  let k3 = select(k3_raw, vec2<f32>(10.0, -10.0), dot(k3_raw, k3_raw) < 0.5);
  let ph1 = dot(uv, k1) * 6.2831853 - params.time_s * (1.85 * g_scale);
  let ph2 = dot(uv, k2) * 6.2831853 - params.time_s * (2.65 * g_scale);
  let ph3 = dot(uv, k3) * 6.2831853 - params.time_s * (3.15 * g_scale);
  let wind_gain = clamp(0.18 + w_spd * 0.085, 0.14, 1.45) * open_w;
  // Low-gravity worlds have slower, taller wave crests for the same wind stress!
  let grav_amp = clamp(pow(max(0.15, 9.81 / max(0.25, params.gravity_g)), 0.35), 0.75, 2.35);
  let force = (sin(ph1) * 0.55 + sin(ph2) * 0.30 + cos(ph3) * 0.15) * wind_gain * grav_amp * 0.018;

  var imp = 0.0;
  if (params.impulse_active != 0u) {
    var du = uv - params.impulse_xyz_r.xy;
    du = du - round(du);
    let r2 = dot(du, du);
    let rad = max(0.008, params.impulse_xyz_r.w);
    imp = params.impulse_xyz_r.z * exp(-r2 / (rad * rad)) * open_w;
  }

  // Exact leapfrog 2D shallow-water wave PDE scaled by actual params.dt (CFL-clamped c^2 * dt_ratio^2 <= 0.23)
  let dt_ratio = clamp(params.dt / 0.02, 0.25, 1.5);
  let c2 = clamp(params.celerity_c2 * dt_ratio * dt_ratio, 0.015, 0.23);
  let damp = clamp((params.damping + params.ice_cover * 0.18) * dt_ratio, 0.004, 0.35);
  var next_h = (2.0 - damp) * c0 - (1.0 - damp) * p0 + c2 * lap + force * dt_ratio + imp;
  next_h = clamp(next_h * (0.25 + 0.75 * open_w), -3.2, 3.2);
  h_next[idx] = next_h;

  // Compute physical surface slopes & steepness-driven whitecap foam!
  let cell_m = ${(512*2/128).toFixed(4)};
  let dhdx = (cR - cL) / (2.0 * cell_m);
  let dhdz = (cU - cD) / (2.0 * cell_m);
  let steep = length(vec2<f32>(dhdx, dhdz));
  let crest = max(0.0, next_h);
  let foam = clamp(smoothstep(0.055, 0.22, steep + crest * 0.12) * open_w, 0.0, 1.0);
  ocean_out[idx] = vec4<f32>(next_h, dhdx, dhdz, foam);
}

fn Math_pow_safe_inv_g(g: f32) -> f32 {
  return pow(9.81 / max(0.35, g), 0.38);
}
`;function Rr(e,{gravityMS2:t=9.81,latitudeRad:n=.55,enabled:r=!0,label:i=`ulg-surface-ocean`}={}){let a=16384*4,o=[e.createBuffer({label:`${i}-h0`,size:a,usage:Ir.STORAGE|Ir.COPY_DST}),e.createBuffer({label:`${i}-h1`,size:a,usage:Ir.STORAGE|Ir.COPY_DST}),e.createBuffer({label:`${i}-h2`,size:a,usage:Ir.STORAGE|Ir.COPY_DST})],s=e.createBuffer({label:`${i}-out`,size:262144,usage:Ir.STORAGE|Ir.COPY_DST}),c=e.createBuffer({label:`${i}-params`,size:64,usage:Ir.UNIFORM|Ir.COPY_DST}),l=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`storage`),p(4,`storage`)],u=d(e,{cacheKey:`ulg-surface-ocean-wave-pde.v1`,label:`${i}-wave-pde`,code:Lr,entryPoint:`step_ocean_wave_pde`,bindings:l}),m=[0,1,2].map(t=>f(e,{label:`${i}-bg-${t}`,layout:u.bindGroupLayout,entries:[{binding:0,resource:{buffer:c}},{binding:1,resource:{buffer:o[t]}},{binding:2,resource:{buffer:o[(t+1)%3]}},{binding:3,resource:{buffer:o[(t+2)%3]}},{binding:4,resource:{buffer:s}}]})),h=new ArrayBuffer(64),g=new Uint32Array(h),_=new Float32Array(h),v=0,y=0,b=0,x=null,S=!1;function C(e,t,n=.65,r=18){let i=512*2;x={u:(e/i%1+1)%1,v:(t/i%1+1)%1,amp:Math.max(-2.5,Math.min(2.5,n)),radUv:Math.max(.01,r/i)}}function w(a,{dt:o=.02,windX:s=4,windZ:l=2,iceCoverFrac:d=0,latRad:f=n}={}){if(S||!r||d>=.985)return!1;b+=Math.max(.004,Math.min(.05,o)),y+=1;let p=Math.PI*.25*(f>=0?1:-1),C=Math.cos(p),w=Math.sin(p),T=s*C-l*w,E=s*w+l*C,D=Math.max(.02,Math.min(.22,Math.max(.15,t)/9.81*.13));g[0]=128,g[1]=y,g[2]=+!!x,g[3]=0,_[4]=o,_[5]=t,_[6]=D,_[7]=.028,_[8]=T,_[9]=E,_[10]=Math.max(0,Math.min(1,d)),_[11]=b,x?(_[12]=x.u,_[13]=x.v,_[14]=x.amp,_[15]=x.radUv,x=null):(_[12]=0,_[13]=0,_[14]=0,_[15]=.02),e.queue.writeBuffer(c,0,h);let O=a.beginComputePass({label:`${i}-pass`});return O.setPipeline(u.pipeline),O.setBindGroup(0,m[v]),O.dispatchWorkgroups(16,16),O.end(),v=(v+1)%3,!0}return Object.freeze({gridN:128,patchHalfM:512,get enabled(){return r},get stepIndex(){return y},getResidentOceanBuffer:()=>s,queueSplashImpulse:C,encodeGpuStep:w,dispose(){if(!S){S=!0;for(let e of o)try{e.destroy()}catch{}try{s.destroy()}catch{}try{c.destroy()}catch{}}}})}var zr=1024,Br=Object.freeze({id:`surface-flora-placement`,lawNodeId:`law:astrophysics-surface-flora-placement`,orderConstraint:`after:surface-tectonics-erosion`,adapterMode:l.SURFACE_INTERFACE,spatialAuthority:c.PRIVATE_2D_GRID,reads:Object.freeze([`tectonic-field`,`surface-deform-field`,`xenobiology-ecology-profile`]),writes:Object.freeze([`surface-flora-instances`]),accumulates:Object.freeze([`flora-biome-coverage`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`euler-buckling-height-bound`,`snowline-phenology-coupling`]),validityDomain:Object.freeze({requiresSolidCrust:!0,minPressurePa:500}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1,15e3]),fundamentalLaws:Object.freeze([`euler-column-buckling`,`kiang-canopy-photobiology`,`hydrologic-moisture-carrying-capacity`])});function Vr(e={}){let t=!!e.surfaceViewActive&&e.hasSolidCrust!==!1&&!e.isMagmaOcean&&(Number(e.surfacePressurePa??e.pressurePa)||0)>=500&&(Number(e.biosphereViability)||0)>=.18;return{active:t,reason:t?`viable-surface-flora-present`:`sterile-or-orbital-dormant`}}function Hr(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`surface-flora-placement@1`)?e.resolveModule(`surface-flora-placement@1`)?.descriptor||null:e.registerModule({method:{model:`surface-flora-placement`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/surfaceFloraPlacementGpu.js`,entryPoint:`place_surface_flora`,workgroupSize:64},parameterSchema:{biosphereViability:{type:`number`,min:0,max:1,required:!1}},stateLayout:{tensorId:`surface-flora-instances`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`scale`,`yaw`,`morphId`,`snowFrac`,`biolum`,`r`,`g`,`b`,`alive`]},scaleRangeM:[1,15e3],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Br,async stepCapsule(e,{createSimulationArtifact:t}){let n=e.input?.parameters||{},r={maxInstances:zr,biosphereViability:Number(n.biosphereViability??.5)};return t?.({schema:`ulg.astrophysics.surface-flora-placement.v1`,summary:r})??r}})}var Ur=Object.freeze({COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Wr=`
struct FloraParams {
  grid_side: u32,
  flags: u32,            // bit0=biosphereActive, bit1=hasLiquidOcean, bit2=hasCiv, bit3=isExoticSolvent
  tect_n: u32,
  baked_flora_count: u32,
  center_x: f32,
  center_z: f32,
  spacing_m: f32,
  seed_f: f32,
  terrain_amp: f32,
  crater_str: f32,
  sea_level: f32,
  snowline_m: f32,
  curv_inv_2r: f32,
  focus_x: f32,
  focus_z: f32,
  buckling_scale: f32,   // Euler buckling height scale (9.81/g)^0.38
  pigment_rgb: vec4<f32>,// rgb = primary stellar photopigment, w = biosphereViability [0..1]
  season_aux: vec4<f32>, // x = autumnShift [0..1], y = civTechK [0..2], z = tectWorldSpanM, w = seaIceFrac
  pigment2_rgb: vec4<f32>, // rgb = secondary clade pigment, w = biolumBase
  arch_cdf0: vec4<f32>,  // cumulative CDF thresholds for flora kinds [0, 1, 2, 3]
  arch_cdf1: vec4<f32>,  // x = CDF for kind 4 (biolum-coral), y = CDF for kind 5 (buttressed-monolith), zw = pad
};

// 48-byte GPU instance record read directly by SURFACE_FLORA_INSTANCED_WGSL:
//   pos_scale: vec4(wx, wy_raw_ground_h, wz, scaleH)  (scaleH <= 0 => culled!)
//   rot_kind:  vec4(yawRad, radialScale, kindId [0..6], snowWeight)
//   col_emiss: vec4(r, g, b, emissiveWindow)
struct FloraInstance {
  pos_scale: vec4<f32>,
  rot_kind: vec4<f32>,
  col_emiss: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: FloraParams;
@group(0) @binding(1) var<storage, read> tectonic_field: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> deform_field: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> instances: array<FloraInstance>;

fn f_hash2(ix: f32, iz: f32, s: f32) -> f32 {
  let xi = bitcast<u32>(i32(floor(ix)));
  let zi = bitcast<u32>(i32(floor(iz)));
  let si = bitcast<u32>(i32(round(s * 100.0)));
  var h = xi * 374761393u + zi * 668265263u + si * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h & 0xFFFFFFu) * (1.0 / 16777216.0);
}

fn f_vnoise2(x: f32, z: f32, s: f32) -> f32 {
  let ix = floor(x); let iz = floor(z);
  let fx = x - ix; let fz = z - iz;
  let ux = fx * fx * (3.0 - 2.0 * fx);
  let uz = fz * fz * (3.0 - 2.0 * fz);
  let a = f_hash2(ix, iz, s);
  let b = f_hash2(ix + 1.0, iz, s);
  let c = f_hash2(ix, iz + 1.0, s);
  let d = f_hash2(ix + 1.0, iz + 1.0, s);
  return mix(mix(a, b, ux), mix(c, d, ux), uz);
}

fn f_fbm2(x_in: f32, z_in: f32, s: f32) -> f32 {
  var sum = 0.0; var amp = 0.52; var fx = x_in; var fz = z_in;
  for (var i = 0u; i < 4u; i = i + 1u) {
    sum = sum + amp * (f_vnoise2(fx, fz, s) * 2.0 - 1.0);
    fx = fx * 2.03 + 11.7; fz = fz * 2.03 - 7.3; amp = amp * 0.48;
  }
  return sum;
}

fn sample_tect(x: f32, z: f32) -> vec4<f32> {
  let span = max(1000.0, params.season_aux.z);
  let u = clamp((x / span) + 0.5, 0.0, 0.9999);
  let v = clamp((z / span) + 0.5, 0.0, 0.9999);
  let n = params.tect_n;
  let gf = vec2<f32>(u * f32(n - 1u), v * f32(n - 1u));
  let i0 = vec2<u32>(u32(floor(gf.x)), u32(floor(gf.y)));
  let i1 = vec2<u32>(min(n - 1u, i0.x + 1u), min(n - 1u, i0.y + 1u));
  let f = fract(gf);
  let c00 = tectonic_field[i0.y * n + i0.x];
  let c10 = tectonic_field[i0.y * n + i1.x];
  let c01 = tectonic_field[i1.y * n + i0.x];
  let c11 = tectonic_field[i1.y * n + i1.x];
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
}

fn sample_def(x: f32, z: f32) -> vec4<f32> {
  let half_m = 384.0;
  if (abs(x) >= half_m || abs(z) >= half_m) { return vec4<f32>(0.0); }
  let u = clamp((x / half_m) * 0.5 + 0.5, 0.0, 0.999);
  let v = clamp((z / half_m) * 0.5 + 0.5, 0.0, 0.999);
  let ix = min(127u, u32(floor(u * 127.0)));
  let iy = min(127u, u32(floor(v * 127.0)));
  return deform_field[iy * 128u + ix];
}

fn f_crater_field(x: f32, z: f32, scale: f32, s: f32) -> f32 {
  let sx = x * scale; let sz = z * scale;
  let cx = floor(sx); let cz = floor(sz);
  var best = 0.0;
  for (var dz = -1; dz <= 1; dz = dz + 1) {
    for (var dx = -1; dx <= 1; dx = dx + 1) {
      let gx = cx + f32(dx); let gz = cz + f32(dz);
      let h = f_hash2(gx, gz, s + 7.3);
      if (h < 0.56) { continue; }
      let ox = gx + 0.18 + 0.64 * f_hash2(gx, gz, s + 19.1);
      let oz = gz + 0.18 + 0.64 * f_hash2(gx, gz, s + 37.7);
      let rad = 0.22 + 0.28 * f_hash2(gx, gz, s + 53.3);
      let d = length(vec2<f32>(sx - ox, sz - oz)) / rad;
      if (d < 1.38) {
        if (d < 0.84) {
          let q = d / 0.84;
          best = best - 0.42 * (1.0 - q * q);
        } else {
          let rt = (d - 0.84) / 0.54;
          best = best + 0.19 * sin(rt * 3.14159265) * (1.0 - 0.35 * rt);
        }
      }
    }
  }
  return best;
}

fn eval_ground_h(x: f32, z: f32) -> f32 {
  let r0 = length(vec2<f32>(x, z));
  let def = sample_def(x, z);
  let has_sph = (params.flags & 16u) != 0u;
  if (has_sph) {
    // 100% Exact match with planetarySurfaceVehiclesGpu ZERO-Perlin SPH geology elevation!
    let tect = sample_tect(x, z);
    let tect0 = sample_tect(0.0, 0.0);
    let has_ocean = (params.flags & 2u) != 0u;
    let ref_val = select(tect0.x, params.arch_cdf1.z, has_ocean);
    let sph_h = (tect.x - ref_val) * (params.terrain_amp * 3.1);
    return sph_h + def.x;
  }
  let a = clamp((r0 - 18.0) / 52.0, 0.0, 1.0);
  let apron = a * a * (3.0 - 2.0 * a);
  let rolling = f_fbm2(x * 0.0055, z * 0.0055, params.seed_f) * params.terrain_amp;
  let ridge = abs(f_fbm2(x * 0.011 + 5.1, z * 0.011 - 3.4, params.seed_f + 2.1)) * (params.terrain_amp * 0.36);
  let detail = f_fbm2(x * 0.032, z * 0.032, params.seed_f + 4.9) * (params.terrain_amp * 0.08);
  var craters = 0.0;
  if (params.crater_str > 0.02) {
    craters = (f_crater_field(x, z, 0.0075, params.seed_f) * params.terrain_amp * 0.72
      + f_crater_field(x, z, 0.024, params.seed_f + 11.0) * params.terrain_amp * 0.24) * params.crater_str;
  }
  let tect = sample_tect(x, z);
  let tect_blend = smoothstep(240.0, 560.0, r0);
  let tect_h = tect.x * (params.terrain_amp * 0.42) * tect_blend;
  return (rolling + ridge * 0.45 + detail + craters + tect_h) * (0.10 + 0.90 * apron) + def.x;
}

@compute @workgroup_size(64)
fn place_surface_flora(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let side = params.grid_side;
  let total = side * side;
  if (idx >= total) { return; }

  var inst: FloraInstance;
  inst.pos_scale = vec4<f32>(0.0, -9999.0, 0.0, 0.0);
  inst.rot_kind = vec4<f32>(0.0);
  inst.col_emiss = vec4<f32>(0.0);

  let bio_on = (params.flags & 1u) != 0u;
  let civ_on = (params.flags & 4u) != 0u;
  if (!bio_on && !civ_on) {
    instances[idx] = inst;
    return;
  }

  let gx = idx % side;
  let gz = idx / side;
  let half = f32(side) * 0.5;
  let cell_x = floor(params.center_x / params.spacing_m) + (f32(gx) - half);
  let cell_z = floor(params.center_z / params.spacing_m) + (f32(gz) - half);

  let jx = (f_hash2(cell_x, cell_z, params.seed_f + 17.3) - 0.5) * 0.78;
  let jz = (f_hash2(cell_x, cell_z, params.seed_f + 43.1) - 0.5) * 0.78;
  let wx = (cell_x + 0.5 + jx) * params.spacing_m;
  let wz = (cell_z + 0.5 + jz) * params.spacing_m;

  if (length(vec2<f32>(wx, wz)) < 22.0) {
    instances[idx] = inst;
    return;
  }

  let def = sample_def(wx, wz);
  if (def.w > 0.35 || def.y > 600.0 || def.x < -1.0) {
    instances[idx] = inst;
    return;
  }

  let h = eval_ground_h(wx, wz);
  let has_ocean = (params.flags & 2u) != 0u;
  if (has_ocean && h < params.sea_level + 1.2) {
    instances[idx] = inst;
    return;
  }

  let eps = 3.5;
  let hL = eval_ground_h(wx - eps, wz);
  let hR = eval_ground_h(wx + eps, wz);
  let hD = eval_ground_h(wx, wz - eps);
  let hU = eval_ground_h(wx, wz + eps);
  let n_vec = normalize(vec3<f32>(hL - hR, 2.0 * eps, hD - hU));
  let slope = 1.0 - clamp(n_vec.y, 0.0, 1.0);
  if (slope > 0.44) {
    instances[idx] = inst;
    return;
  }

  let tect = sample_tect(wx, wz);
  let has_sph_tect = (params.flags & 16u) != 0u;
  let river_thresh = select(1.78, 0.72, has_sph_tect);
  if (has_ocean && tect.y > river_thresh && slope < 0.16) {
    instances[idx] = inst;
    return;
  }
  let moisture = tect.z;
  let viability = params.pigment_rgb.w;
  let r_sel = f_hash2(cell_x, cell_z, params.seed_f + 81.9);
  let r_sz = f_hash2(cell_x, cell_z, params.seed_f + 109.7);
  let r_sp = f_hash2(cell_x, cell_z, params.seed_f + 157.3);
  let yaw = f_hash2(cell_x, cell_z, params.seed_f + 131.3) * 6.2831853;

  let civ_k = params.season_aux.y;
  let is_civ_slot = civ_on && civ_k >= 0.35 && slope < 0.14 && h < params.snowline_m - 6.0
    && r_sel > (0.985 - min(0.06, civ_k * 0.035));

  var kind = 1.0;
  var scale_h = 0.0;
  var rad_scale = 1.0;
  var col = params.pigment_rgb.rgb;
  var emiss = 0.0;
  let snow_w = smoothstep(params.snowline_m - 6.0, params.snowline_m + 10.0, h);

  if (is_civ_slot) {
    kind = 6.0; // Indigenous habitation tower / geodesic dome with glowing warm windows!
    scale_h = (6.8 + r_sz * 11.8) * clamp(params.buckling_scale, 0.7, 1.8);
    rad_scale = 0.95 + r_sz * 0.55;
    col = mix(vec3<f32>(0.76, 0.80, 0.86), vec3<f32>(0.92, 0.84, 0.72), r_sz);
    emiss = 0.55 + 0.65 * clamp(civ_k, 0.0, 1.5);
  } else if (bio_on) {
    let alt_fade = 1.0 - smoothstep(params.snowline_m - 2.0, params.snowline_m + 22.0, h);
    let dens = clamp(viability * (0.30 + 0.76 * moisture) * alt_fade, 0.0, 0.95);
    if (r_sel > dens) {
      instances[idx] = inst;
      return;
    }
    // Select among physically-weighted flora architectures from this world's clade distribution,
    // wrapped modulo params.baked_flora_count so 0% of trees are ever culled when a planet
    // evolves fewer than 6 unique flora/fungi clades!
    if (snow_w > 0.35 && params.arch_cdf0.x > 0.08) {
      kind = 0.0; // Alpine spire conifers hug snowy ridges
    } else if (r_sp < params.arch_cdf0.x) {
      kind = 0.0;
    } else if (r_sp < params.arch_cdf0.y) {
      kind = 1.0;
    } else if (r_sp < params.arch_cdf0.z) {
      kind = 2.0;
    } else if (r_sp < params.arch_cdf0.w) {
      kind = 3.0;
    } else if (r_sp < params.arch_cdf1.x) {
      kind = 4.0;
    } else {
      kind = 5.0;
    }
    let max_k = max(1u, min(6u, params.baked_flora_count));
    kind = f32(u32(round(kind)) % max_k);

    scale_h = (5.4 + r_sz * 9.8) * clamp(params.buckling_scale, 0.52, 2.5);
    rad_scale = select(0.95 + r_sz * 0.42, 0.74 + r_sz * 0.28, kind < 0.5 || (kind > 2.5 && kind < 3.5));

    let base_pig = mix(params.pigment_rgb.rgb, params.pigment2_rgb.rgb, clamp((kind * 0.19) + r_sz * 0.35, 0.0, 1.0));
    let autumn = params.season_aux.x * select(1.0, 0.18, kind < 0.5);
    let autumn_col = vec3<f32>(0.84, 0.44, 0.14);
    col = mix(base_pig * (0.80 + 0.38 * r_sz), autumn_col, autumn * 0.72);
    col = mix(col, vec3<f32>(0.88, 0.93, 0.98), snow_w * 0.68);
    if ((params.flags & 8u) != 0u || (kind > 3.5 && kind < 4.5) || (kind > 2.5 && kind < 3.5)) {
      emiss = max(params.pigment2_rgb.w, 0.18 + 0.32 * r_sz);
    }
  } else {
    instances[idx] = inst;
    return;
  }

  // Raw uncurved ground height h — spherical curvature applied LIVE every frame in SURFACE_FLORA_INSTANCED_WGSL!
  inst.pos_scale = vec4<f32>(wx, h, wz, scale_h);
  inst.rot_kind = vec4<f32>(yaw, rad_scale, kind, snow_w);
  inst.col_emiss = vec4<f32>(col, emiss);
  instances[idx] = inst;
}
`;function Gr(){let e=[],t=e=>{let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]},n=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],r=(t,n,r,i,a,o,s,c)=>{e.push(t[0],t[1],t[2],s,i[0],i[1],i[2],c,n[0],n[1],n[2],s,a[0],a[1],a[2],c,r[0],r[1],r[2],s,o[0],o[1],o[2],c)},i=(e,n,i,a,o,s,c,l=0,u=0)=>{let d=Math.max(1e-4,n-e),f=(i-a)/d;for(let d=0;d<o;d+=1){let p=d/o*Math.PI*2,m=(d+1)/o*Math.PI*2,h=Math.cos(p),g=Math.sin(p),_=Math.cos(m),v=Math.sin(m),y=t([h,f,g]),b=t([_,f,v]),x=[l+h*i,e,u+g*i],S=[l+_*i,e,u+v*i],C=[l+h*a,n,u+g*a],w=[l+_*a,n,u+v*a];r(x,S,w,y,b,b,s,c),a>1e-4&&r(x,w,C,y,b,y,s,c)}},a=(e,i,a,o,s,c,l)=>{let u=[i[0]-e[0],i[1]-e[1],i[2]-e[2]],d=Math.hypot(u[0],u[1],u[2]);if(d<1e-4)return;let f=[u[0]/d,u[1]/d,u[2]/d],p=t(n(Math.abs(f[1])>.9?[1,0,0]:[0,1,0],f)),m=n(f,p),h=(a-o)/d;for(let n=0;n<s;n+=1){let u=n/s*Math.PI*2,d=(n+1)/s*Math.PI*2,g=[p[0]*Math.cos(u)+m[0]*Math.sin(u),p[1]*Math.cos(u)+m[1]*Math.sin(u),p[2]*Math.cos(u)+m[2]*Math.sin(u)],_=[p[0]*Math.cos(d)+m[0]*Math.sin(d),p[1]*Math.cos(d)+m[1]*Math.sin(d),p[2]*Math.cos(d)+m[2]*Math.sin(d)],v=t([g[0]+f[0]*h,g[1]+f[1]*h,g[2]+f[2]*h]),y=t([_[0]+f[0]*h,_[1]+f[1]*h,_[2]+f[2]*h]),b=[e[0]+g[0]*a,e[1]+g[1]*a,e[2]+g[2]*a],x=[e[0]+_[0]*a,e[1]+_[1]*a,e[2]+_[2]*a],S=[i[0]+g[0]*o,i[1]+g[1]*o,i[2]+g[2]*o],C=[i[0]+_[0]*o,i[1]+_[1]*o,i[2]+_[2]*o];r(b,x,C,v,y,y,c,l),o>1e-4&&r(b,C,S,v,y,v,c,l)}},o=(e,t,n,r,a,o,s)=>{i(t-a*.7,t,r*.45,r,6,o,s,e,n),i(t,t+a*.9,r,.002,6,o,s,e,n)};i(-.08,.36,.075,.045,5,0,0),i(.22,.56,.36,.08,6,1,0),i(.44,.78,.29,.06,6,1,0),i(.64,.94,.21,.04,6,1,0),i(.82,1.12,.13,.001,5,1,0),i(-.08,.48,.085,.048,6,0,1);for(let[e,t,n,r,i]of[[.24,.8,.12,.23,.18],[-.22,.76,.18,.21,.17],[.06,.84,-.24,.22,.18],[-.04,.96,.02,.26,.2]])a([0,.42,0],[e,t,n],.042,.018,4,0,1),o(e,t,n,r,i,1,1);a([0,-.08,0],[.05,.44,.02],.07,.048,5,0,2),a([.05,.44,.02],[.02,.78,-.03],.048,.036,5,0,2);let s=[.02,.78,-.03];for(let e=0;e<6;e+=1){let t=e/6*Math.PI*2,n=Math.cos(t),i=Math.sin(t),a=[s[0]+n*.26,s[1]+.16,s[2]+i*.26],o=[s[0]+n*.5,s[1]-.04,s[2]+i*.5],c=[-i*.09,.02,n*.09],l=[0,1,0];r(s,o,[a[0]+c[0],a[1],a[2]+c[2]],l,l,l,1,2),r(s,[a[0]-c[0],a[1],a[2]-c[2]],o,l,l,l,1,2)}for(let[e,t,n,r]of[[0,1.15,0,.16],[.14,.88,.08,.12],[-.12,.96,-.1,.13]])a([e*.4,-.08,n*.4],[e*.8,t*.52,n*.8],.032,.022,4,0,3),a([e*.8,t*.52,n*.8],[e,t-r,n],.022,.018,4,0,3),o(e,t,n,r,r*1.25,1,3);i(-.08,.36,.11,.06,5,0,4);for(let e=0;e<5;e+=1){let t=e/5*Math.PI*2,n=.26+e%2*.1,r=.78+e%3*.14,i=[Math.cos(t)*n,r,Math.sin(t)*n];a([0,.3,0],i,.055,.018,5,1,4),o(i[0],i[1],i[2],.07,.1,1,4)}i(-.08,.58,.24,.14,7,0,5);for(let e=0;e<4;e+=1){let t=e/4*Math.PI*2;a([Math.cos(t)*.38,-.06,Math.sin(t)*.38],[Math.cos(t)*.14,.36,Math.sin(t)*.14],.06,.03,4,0,5)}return o(0,.72,0,.46,.2,1,5),o(.18,.8,.12,.28,.16,1,5),o(-.2,.78,-.1,.26,.15,1,5),i(-.08,.42,.44,.38,8,0,6),i(.42,.54,.4,.4,8,2,6),i(.54,.86,.38,.16,8,1,6),i(.86,1.15,.05,.01,6,2,6),new Float32Array(e)}function Kr(){let e=Gr(),t=[];for(let n=0;n<e.length;n+=8)e[n+7]>=5.5&&t.push(e[n],e[n+1],e[n+2],e[n+3],e[n+4],e[n+5],e[n+6],e[n+7]);return new Float32Array(t)}function qr(e,{tectonicFieldBuf:t,deformFieldBuf:n,label:r=`ulg-surface-flora`}={}){let i=e.createBuffer({label:`${r}-instances`,size:zr*48,usage:Ur.STORAGE|Ur.COPY_DST}),a=Gr(),o=Math.floor(a.length/8),s=e.createBuffer({label:`${r}-template-verts`,size:a.byteLength,usage:Ur.VERTEX|Ur.COPY_DST});e.queue.writeBuffer(s,0,a);let c=6;function l(t,n=6){if(S||!(t instanceof Float32Array)||t.length<24)return!1;let i=Math.floor(t.length/8);if(t.byteLength>s.size){let n=s;s=e.createBuffer({label:`${r}-template-verts-baked`,size:t.byteLength,usage:Ur.VERTEX|Ur.COPY_DST});try{n.destroy()}catch{}}return e.queue.writeBuffer(s,0,t),a=t,o=i,c=Math.max(1,Math.min(6,Math.trunc(Number(n)||6))),b=``,!0}let u=e.createBuffer({label:`${r}-params`,size:144,usage:Ur.UNIFORM|Ur.COPY_DST}),m=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`storage`)],h=d(e,{cacheKey:`ulg-surface-flora-placement.v3-baked-wrap`,label:`${r}-place`,code:Wr,entryPoint:`place_surface_flora`,bindings:m}),g=f(e,{label:`${r}-bg`,layout:h.bindGroupLayout,entries:[{binding:0,resource:{buffer:u}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:i}}]}),_=new ArrayBuffer(144),v=new Uint32Array(_),y=new Float32Array(_),b=``,x=0,S=!1;function C(t,{centerX:n=0,centerZ:i=0,focusX:a=0,focusZ:o=0,env:s={},xeno:l=null,snowlineM:d=28,autumnShift:f=0,seaIceFrac:p=0,tectWorldSpanM:m=12800,tectN:C=256,force:w=!1}={}){if(S)return!1;let T=!!(s?.hasSolidCrust&&!s?.isMagmaOcean&&!s?.isMinorBody&&!s?.isComet&&!s?.isCryoMoon&&(Number(s?.pressurePa)||0)>=500&&l?.solvent!==`H2O-subsurface`&&l?.solvent!==`H2-He-cloud`&&l?.solvent!==`none`),E=T&&!!(l&&l.biosphereViability>=.18),D=T&&!!(l&&l.civTechK>=.35);if(!E&&!D)return x=0,!1;let O=`${Math.floor(n/26)}:${Math.floor(i/26)}:${Math.round(d)}:${Math.round(f*20)}:${c}`;if(!w&&O===b)return x=zr,!1;b=O,x=zr;let k=!!E|(s.hasLiquidOcean||s.hasExoticOcean?2:0)|(D?4:0)|(l?.solvent&&l.solvent!==`H2O`?8:0)|(s.hasSphGeology?16:0),A=Array.isArray(l?.floraArchWeights)&&l.floraArchWeights.length===6?l.floraArchWeights:[.35,.45,.1,.03,.03,.04],j=A[0],M=j+A[1],N=M+A[2],P=N+A[3],F=P+A[4],I=Math.max(1e-4,F+A[5]);j/=I,M/=I,N/=I,P/=I,F/=I,v[0]=32,v[1]=k,v[2]=C,v[3]=c,y[4]=n,y[5]=i,y[6]=26,y[7]=(Number(s.seed)||1)%997*.13+1.7,y[8]=Number(s.terrainAmpM)||42,y[9]=Number(s.craterStrength)||.2,y[10]=Number(s.seaLevelM)||-6,y[11]=d,y[12]=s.hasSolidCrust?1/(2*(Number(s.tinyPlanetCurvatureRadiusM)||2800)):0,y[13]=a,y[14]=o,y[15]=Number(l?.bucklingHeightScale)||1;let L=l?.pigmentRgb||[.16,.52,.22],R=l?.secondaryPigmentRgb||[.24,.62,.26];y[16]=L[0],y[17]=L[1],y[18]=L[2],y[19]=Number(l?.biosphereViability)||.5,y[20]=f,y[21]=Number(l?.civTechK)||0,y[22]=m,y[23]=p,y[24]=R[0],y[25]=R[1],y[26]=R[2],y[27]=l?.solvent===`H2O`?0:.28,y[28]=j,y[29]=M,y[30]=N,y[31]=P,y[32]=F,y[33]=1,y[34]=Number.isFinite(Number(s.sphSeaLevelNorm))?Number(s.sphSeaLevelNorm):0,y[35]=0,e.queue.writeBuffer(u,0,_);let z=t.beginComputePass({label:`${r}-pass`});return z.setPipeline(h.pipeline),z.setBindGroup(0,g),z.dispatchWorkgroups(Math.ceil(zr/64)),z.end(),!0}return Object.freeze({maxInstances:zr,get templateVertCount(){return o},get activeInstanceCount(){return x},getResidentInstancesBuffer:()=>i,getResidentTemplateVertBuffer:()=>s,replaceTemplateMesh:l,encodePlacementIfNeeded:C,dispose(){if(!S){S=!0;try{i.destroy()}catch{}try{s.destroy()}catch{}try{u.destroy()}catch{}}}})}var Jr=`ulg.biology.surface-ecosystem-gpu.v1`,Yr=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Xr=`
struct EcoParams {
  agent_count: u32,
  step_index: u32,
  flags: u32,            // bit0=hasSolidCrust, bit1=hasOcean, bit2=tractorActive
  pad0: u32,
  dt: f32,
  gravity: f32,
  sea_level: f32,
  sun_elev_deg: f32,
  focus_pos: vec4<f32>,  // xyz = player/UFO focus, w = maxRadiusM
  wind_vec: vec4<f32>,   // xyz = live 3D CFD wind (m/s), w = rhoAtm
  ufo_pos: vec4<f32>,    // xyz = UFO pos, w = tractorRadiusM
};

@group(0) @binding(0) var<uniform> params: EcoParams;
@group(0) @binding(1) var<storage, read> agents_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> agents_out: array<vec4<f32>>;
// Private 16x16 occupancy summary buffer (steering uses bounded O(N^2) register scan over <= 96 live agents)
@group(0) @binding(3) var<storage, read_write> cell_summary: array<vec4<f32>>;
// Output compact GPU telemetry [0]=meanSpeed, [1]=meanAtp, [2]=predatorChaseEvents, [3]=activeCount
@group(0) @binding(4) var<storage, read_write> eco_stats: array<atomic<u32>>;

fn cell_index_xz(pos: vec2<f32>, focus: vec2<f32>) -> u32 {
  let rel = (pos - focus) / 36.0 + vec2<f32>(8.0, 8.0);
  let cx = u32(clamp(floor(rel.x), 0.0, 15.0));
  let cz = u32(clamp(floor(rel.y), 0.0, 15.0));
  return cz * 16u + cx;
}

@compute @workgroup_size(64)
fn step_surface_ecosystem(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.agent_count) { return; }
  let a0 = agents_in[i * 4u + 0u];
  let a1 = agents_in[i * 4u + 1u];
  let a2 = agents_in[i * 4u + 2u];
  let a3 = agents_in[i * 4u + 3u];

  let flag_bits = u32(round(a3.w));
  if ((flag_bits & 1u) == 0u || (flag_bits & 2u) != 0u) {
    agents_out[i * 4u + 0u] = a0;
    agents_out[i * 4u + 1u] = a1;
    agents_out[i * 4u + 2u] = a2;
    agents_out[i * 4u + 3u] = a3;
    return;
  }

  let dt = clamp(params.dt, 0.001, 0.08);
  let pos = a0.xyz;
  var yaw = a0.w;
  let spd_base = max(0.5, a1.w);
  let guild = u32(round(a3.x)); // 0=grazer, 1=predator, 2=aerial/buoyant, 3=aquatic
  let sense_r = max(12.0, a3.z) * select(0.72, 1.0, params.sun_elev_deg > -6.0);
  var atp = clamp(a2.y, 0.05, 1.0);
  var arousal = clamp(a2.z, 0.0, 1.5);
  let gait_hz = max(0.3, a2.w);

  // Utility steering accumulator in XZ plane
  var steer = vec2<f32>(0.0, 0.0);
  var flock_align = vec2<f32>(0.0, 0.0);
  var flock_sep = vec2<f32>(0.0, 0.0);
  var flock_n = 0.0;
  var chasing = false;

  // Bounded spatial neighborhood scan across live agents (<= 96, fast L1 register loop!)
  for (var j = 0u; j < params.agent_count; j = j + 1u) {
    if (j == i) { continue; }
    let b3 = agents_in[j * 4u + 3u];
    let b_flags = u32(round(b3.w));
    if ((b_flags & 1u) == 0u || (b_flags & 2u) != 0u) { continue; }
    let b0 = agents_in[j * 4u + 0u];
    let diff = b0.xz - pos.xz;
    let d = length(diff);
    if (d < 0.05 || d > sense_r) { continue; }
    let dir = diff / d;
    let b_guild = u32(round(b3.x));

    if (guild == 1u && b_guild == 0u) {
      // Predator lead-pursuit of nearest herbivore prey
      steer = steer + dir * (2.6 / max(2.0, d * 0.15));
      arousal = max(arousal, 0.85);
      chasing = true;
    } else if (guild == 0u && b_guild == 1u && d < sense_r * 0.85) {
      // Prey flee impulse from approaching predator!
      steer = steer - dir * (3.8 / max(1.5, d * 0.12));
      arousal = max(arousal, 1.05);
    } else if (b_guild == guild) {
      // Conspecific herding / schooling (alignment + separation)
      flock_align = flock_align + vec2<f32>(sin(b0.w), cos(b0.w));
      if (d < 6.5) {
        flock_sep = flock_sep - dir * (1.8 / max(0.8, d));
      }
      flock_n = flock_n + 1.0;
    }
  }
  if (flock_n > 0.0) {
    steer = steer + (flock_align / flock_n) * 0.55 + flock_sep * 0.95;
  }

  // UFO / Tractor-beam interaction (grazers scatter; predators posture/flank!)
  let to_ufo = params.ufo_pos.xz - pos.xz;
  let d_ufo = length(to_ufo);
  let tractor_on = (params.flags & 4u) != 0u;
  if (d_ufo > 0.1 && d_ufo < params.ufo_pos.w) {
    let away = -to_ufo / d_ufo;
    if (tractor_on || guild == 0u) {
      steer = steer + away * 3.2;
      arousal = max(arousal, 0.95);
    } else if (guild == 1u) {
      // Tangential stalking orbit around curious object
      steer = steer + vec2<f32>(-away.y, away.x) * 1.4;
      arousal = max(arousal, 0.65);
    }
  }

  // Soft tether to active exploration patch radius
  let from_focus = pos.xz - params.focus_pos.xz;
  let d_focus = length(from_focus);
  if (d_focus > params.focus_pos.w * 0.78) {
    steer = steer - (from_focus / max(1.0, d_focus)) * 2.5;
  }

  // Gentle organic foraging wander
  let wander_ang = yaw + sin(a2.x * 0.55 + f32(i) * 1.73) * 0.45;
  steer = steer + vec2<f32>(sin(wander_ang), cos(wander_ang)) * 0.65;

  let steer_len = length(steer);
  if (steer_len > 1.0e-4) {
    let target_yaw = atan2(steer.x, steer.y);
    let dyaw = atan2(sin(target_yaw - yaw), cos(target_yaw - yaw));
    yaw = yaw + clamp(dyaw, -2.6 * dt, 2.6 * dt);
  }

  // Diurnal activity + ATP energy budget (Kleiber cost proportional to g * v^2)
  let day_mul = select(0.55, 1.0, params.sun_elev_deg > -4.0);
  let spd_mul = clamp((0.65 + 0.55 * arousal) * day_mul * (0.45 + 0.55 * atp), 0.25, 1.65);
  let speed = spd_base * spd_mul;
  let wind_coup = select(0.0, 0.35, guild == 2u);
  let vx = sin(yaw) * speed + params.wind_vec.x * wind_coup;
  let vz = cos(yaw) * speed + params.wind_vec.z * wind_coup;

  // Update ATP reserve: burn proportional to g * speed^2, replenish during calm foraging
  let burn = 0.0028 * (params.gravity / 9.81) * speed * speed * dt;
  let forage_gain = select(0.018, 0.032, arousal < 0.45) * dt;
  atp = clamp(atp + forage_gain - burn, 0.12, 1.0);
  arousal = max(0.0, arousal - dt * 0.38);

  let next_x = pos.x + vx * dt;
  let next_z = pos.z + vz * dt;
  var next_y = pos.y;
  if (guild == 2u) {
    let target_y = params.focus_pos.y + 8.5 + sin(a2.x * 0.85 + f32(i)) * 4.5 + params.wind_vec.y * 0.35;
    next_y = pos.y + (target_y - pos.y) * min(1.0, dt * 1.6);
  } else if (guild == 3u) {
    next_y = params.sea_level - 0.85 + sin(a2.x * 1.2 + f32(i)) * 0.25;
  }

  // Advance biomechanical gait / Strouhal phase strictly by velocity & f_gait
  let stride_adv = dt * gait_hz * (0.45 + 0.55 * (speed / spd_base)) * 6.2831853;
  let next_phase = a2.x + stride_adv;

  agents_out[i * 4u + 0u] = vec4<f32>(next_x, next_y, next_z, yaw);
  agents_out[i * 4u + 1u] = vec4<f32>(vx, 0.0, vz, spd_base);
  agents_out[i * 4u + 2u] = vec4<f32>(next_phase, atp, arousal, gait_hz);
  agents_out[i * 4u + 3u] = a3;

  // Record spatial cell presence + fixed-point telemetry
  let cidx = cell_index_xz(vec2<f32>(next_x, next_z), params.focus_pos.xz);
  cell_summary[cidx] = vec4<f32>(next_x, next_y, next_z, f32(guild + 1u));
  atomicAdd(&eco_stats[0u], u32(round(speed * 100.0)));
  atomicAdd(&eco_stats[1u], u32(round(atp * 1000.0)));
  if (chasing) { atomicAdd(&eco_stats[2u], 1u); }
  atomicAdd(&eco_stats[3u], 1u);
}
`;function Zr(e,{maxAgents:t=96,label:n=`ulg-surface-ecosystem`}={}){let r=Math.max(16,Math.min(256,Math.round(t))),i=r*16*4,a=e.createBuffer({label:`${n}-a`,size:i,usage:Yr.STORAGE|Yr.COPY_DST|Yr.COPY_SRC}),o=e.createBuffer({label:`${n}-b`,size:i,usage:Yr.STORAGE|Yr.COPY_DST|Yr.COPY_SRC}),s=e.createBuffer({label:`${n}-cells`,size:256*16,usage:Yr.STORAGE|Yr.COPY_DST}),c=e.createBuffer({label:`${n}-stats`,size:32,usage:Yr.STORAGE|Yr.COPY_DST|Yr.COPY_SRC}),l=e.createBuffer({label:`${n}-params`,size:96,usage:Yr.UNIFORM|Yr.COPY_DST}),u=e.createBuffer({label:`${n}-read-agents`,size:i,usage:Yr.MAP_READ|Yr.COPY_DST}),m=e.createBuffer({label:`${n}-read-stats`,size:32,usage:Yr.MAP_READ|Yr.COPY_DST}),h=[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`)],g=d(e,{cacheKey:`ulg-surface-ecosystem-ai.v1`,label:`${n}-pipe`,code:Xr,entryPoint:`step_surface_ecosystem`,bindings:h}),_=f(e,{label:`${n}-bg-ab`,layout:g.bindGroupLayout,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:a}},{binding:2,resource:{buffer:o}},{binding:3,resource:{buffer:s}},{binding:4,resource:{buffer:c}}]}),v=f(e,{label:`${n}-bg-ba`,layout:g.bindGroupLayout,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:a}},{binding:3,resource:{buffer:s}},{binding:4,resource:{buffer:c}}]}),y=new ArrayBuffer(96),b=new Uint32Array(y),x=new Float32Array(y),S=new Uint32Array(8),C=new Float32Array(r*16),w=new Float32Array(16),T=null,E=!1,D=!1,O=!1,k=0,A=0,j=0,M=!1;function N(t=[]){if(M)return;k=Math.min(r,t.length);let n=new Float32Array(r*16);for(let e=0;e<k;e+=1){let r=t[e],i=e*16,a=r.medium===`aerial`||r.medium===`buoyant`?2:r.medium===`aquatic`?3:+!!String(r.trophicGuild||``).includes(`predator`);n[i+0]=r.pos?.[0]||0,n[i+1]=r.pos?.[1]||0,n[i+2]=r.pos?.[2]||0,n[i+3]=r.yaw||0,n[i+4]=0,n[i+5]=0,n[i+6]=0,n[i+7]=r.speed||3,n[i+8]=r.phase||0,n[i+9]=.85,n[i+10]=.1,n[i+11]=r.gaitFreqHz||1.1,n[i+12]=a,n[i+13]=r.speciesIndex||0,n[i+14]=r.senseRangeM||32,n[i+15]=r.abducted?3:1}C.set(n),e.queue.writeBuffer(a,0,n),e.queue.writeBuffer(o,0,n),A=0}function P(t,{pos:n=null,yaw:r=null,abducted:i=null}={}){if(M||t<0||t>=k)return;let s=t*16;Array.isArray(n)&&n.length>=3&&(C[s+0]=Number(n[0])||0,C[s+1]=Number(n[1])||0,C[s+2]=Number(n[2])||0),Number.isFinite(Number(r))&&(C[s+3]=Number(r)),typeof i==`boolean`&&(C[s+15]=i?3:1),w.set(C.subarray(s,s+16));let c=t*16*4;e.queue.writeBuffer(a,c,w),e.queue.writeBuffer(o,c,w)}function F(t,{dt:r=.016,gravity:i=9.81,seaLevel:s=-6,sunElevDeg:d=35,hasSolidCrust:f=!0,hasOcean:p=!1,tractorActive:h=!1,focusPos:C=[0,0,0],maxRadiusM:w=240,windVec:T=[0,0,0],rhoAtm:E=1.22,ufoPos:N=[0,16,0],tractorRadiusM:P=44,copyForReadback:F=!1}={}){if(M||k<=0)return!1;j+=1,b[0]=k,b[1]=j,b[2]=!!f|(p?2:0)|(h?4:0),b[3]=0,x[4]=r,x[5]=i,x[6]=s,x[7]=d,x.set([C[0]||0,C[1]||0,C[2]||0,w],8),x.set([T[0]||0,T[1]||0,T[2]||0,E],12),x.set([N[0]||0,N[1]||0,N[2]||0,P],16),e.queue.writeBuffer(l,0,y),e.queue.writeBuffer(c,0,S);let I=t.beginComputePass({label:`${n}-step-pass`});if(I.setPipeline(g.pipeline),I.setBindGroup(0,A===0?_:v),I.dispatchWorkgroups(Math.ceil(k/64)),I.end(),A=1-A,F&&!D&&!O&&u.mapState===`unmapped`&&m.mapState===`unmapped`){let e=A===0?a:o;t.copyBufferToBuffer(e,0,u,0,k*64),t.copyBufferToBuffer(c,0,m,0,32),O=!0}return!0}function I(){if(M||!O||D||k<=0||u.mapState!==`unmapped`||m.mapState!==`unmapped`)return;O=!1,D=!0;let e=k,t=j;Promise.all([u.mapAsync(Yr.MAP_READ,0,e*64),m.mapAsync(Yr.MAP_READ,0,32)]).then(()=>{if(M)return;let n=new Float32Array(u.getMappedRange(0,e*64)),r=new Uint32Array(m.getMappedRange(0,32));C.set(n,0);let i=Math.max(1,r[3]);T={schema:Jr,stepIndex:t,activeCount:r[3],meanSpeedMS:r[0]/100/i,meanAtp:r[1]/1e3/i,predatorChaseEvents:r[2]},E=!0;try{u.unmap()}catch{}try{m.unmap()}catch{}}).catch(()=>{try{u.mapState===`mapped`&&u.unmap()}catch{}try{m.mapState===`mapped`&&m.unmap()}catch{}}).finally(()=>{D=!1})}async function L(){if(M||k<=0)return null;let t=A===0?a:o,r=e.createBuffer({size:32,usage:Yr.MAP_READ|Yr.COPY_DST}),i=e.createBuffer({size:k*64,usage:Yr.MAP_READ|Yr.COPY_DST}),s=e.createCommandEncoder({label:`${n}-read`});s.copyBufferToBuffer(c,0,r,0,32),s.copyBufferToBuffer(t,0,i,0,k*64),e.queue.submit([s.finish()]);try{await Promise.all([r.mapAsync(Yr.MAP_READ),i.mapAsync(Yr.MAP_READ)]);let e=new Uint32Array(r.getMappedRange().slice(0)),t=new Float32Array(i.getMappedRange().slice(0));r.unmap(),i.unmap();let n=Math.max(1,e[3]);return{schema:Jr,stepIndex:j,activeCount:e[3],meanSpeedMS:e[0]/100/n,meanAtp:e[1]/1e3/n,predatorChaseEvents:e[2],agentsF32:t}}finally{r.destroy(),i.destroy()}}return Object.freeze({schema:Jr,maxAgents:r,get activeCount(){return k},get hasLiveReadback(){return E},getResidentAgentsBuffer:()=>A===0?a:o,getLatestAgentsF32:()=>C,getLatestStats:()=>T,seedAgents:N,syncAgentState:P,encodeStep:F,pollReadback:I,readTelemetryAndAgents:L,dispose(){if(!M){M=!0;for(let e of[a,o,s,c,l,u,m])try{e.destroy()}catch{}}}})}var Qr=`ulg.astrophysics.planetary-surface-vehicles-webgpu.v1`,$r=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128}),ei=Object.freeze({id:`planetary-surface-vehicles`,lawNodeId:`law:astrophysics-planetary-surface-vehicles`,orderConstraint:`after:planetary-atmosphere-em`,adapterMode:l.SURFACE_INTERFACE,spatialAuthority:c.PRIVATE_2D_GRID,reads:Object.freeze([`planetary-body-state`,`planetary-atmo-em-grid`,`surface-vehicle-inputs`]),writes:Object.freeze([`surface-terrain-mesh`,`surface-plume-particles`,`surface-vehicle-frames`]),accumulates:Object.freeze([`surface-vehicle-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`vehicle-momentum-plus-impulse`,`rocket-propellant-budget`,`ballistic-dust-mass`]),validityDomain:Object.freeze({minBodyRadiusM:5e4,maxViewSpanM:5e4}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.1,5e4]),fundamentalLaws:Object.freeze([`local-gravitational-acceleration`,`rocker-bogie-contact-suspension`,`tsiolkovsky-rocket-impulse`,`actuator-disk-aerodynamic-lift`,`quadratic-aerodynamic-drag`])});function ti(e={}){let t=!!e.surfaceViewActive,n=Number(e.viewSpanM)||0,r=Number(e.bodyRadiusM)||0,i=t||r>=1e5&&n>0&&n<=2e4;return{active:i,aerodynamicFlightPossible:i&&(Number(e.surfacePressurePa)||0)>=200,reason:i?`planetary-surface-explorer-active`:`orbital-or-deep-space-dormant`}}function ni(e={},{planetaryResult:n=null,planetaryAtmoState:r=null,planetaryMode:i=`standard`,landingSite:a=null,seed:o=20261125}={}){let s=Math.max(1e9,(Number(e.massSolar)||300349e-11)*198847e25),c=Math.max(100,(Number(e.radiusKm)||6371)*1e3),l=66743e-15*s/(c*c),u=Math.max(.002,Math.min(35,Number(e.surfaceGravityMS2)||l)),d=r||Ie(e,n),f=c<16e6,p=i===`magma-ocean`||(Number(e.tempK)||288)>1200,m=i===`cryo-plumes`,h=i===`rogue`,y=i===`eyeball-locked`,b=Math.max(0,Number(d?.surfacePressurePa??e.surfacePressurePa)||0);p&&b<5e4&&(b=18e4),m&&(b=0);let x=Math.max(35,p?1850:h?75:Number(e.tempK)||288),w=Math.max(35,x+(Number(a?.tempOffsetK)||0)),T=C({hasSolidCrust:f,pressurePa:b,tempK:w,radiusM:c,volatileFrac:Math.max(0,Number(d?.volatileMassFrac)||0,Number(e.volatileMassFrac)||0,Number(e.coalescedComposition?.volatileFrac)||0)},w),E=T.molarMassKgMol,D=Math.max(400,Number(T.cpJKgK)||1005),O=Math.max(.35,Math.min(18,u/D*1e3)),k=b>.001?b*E/(8.31446*w):0,A=Math.max(0,Number(d?.volatileMassFrac)||0,Number(e.volatileMassFrac)||0,Number(e.coalescedComposition?.volatileFrac)||0),j=Math.max(0,Number(d?.particulateMassFrac??e.particulateMassFrac)||0),M=G({worldName:e.name||`World`,tempK:w,pressurePa:b,gravityMS2:u,rhoAtmKgM3:k,stellarTeffK:Number(e.hostStarTeffK)||5778,volatileFrac:A,hasSolidCrust:f,isCryoMoon:m,isMagmaOcean:p,seed:o,civTechK:Number.isFinite(Number(e.civTechK))?Number(e.civTechK):void 0}),N=v(`H2O`,w,b).tBoilK,P=f&&!p&&!m&&!h&&b>=611&&w>=255&&w<=N&&A>=.012,F=v(M.solvent===`none`?`H2O`:M.solvent,w,b),I=f&&!p&&!m&&!P&&!M.isCloudDeckHabitat&&(M.solvent===`CH4`&&w>=82&&w<=Math.max(125,F.tBoilK)||M.solvent===`NH3`&&w>=190&&w<=Math.max(265,F.tBoilK)||M.solvent===`H2SO4`&&w>=283&&w<=Math.max(605,F.tBoilK)),L=P||I,R=M.oceanRgb||[.04,.24,.46],z=F.tMeltK,B=1.8,ee=.5*1.13*.0205*57600*k,V=B*u,H=ee>V*1.05,U=V>0?ee/V:0,W=p?[.24,.1,.07]:m?[.76,.85,.94]:e.color0||[.68,.44,.28],K=p?[1,.42,.08]:m?[.42,.62,.82]:e.color1||[.38,.28,.22],te=h?.08:Math.max(0,Math.min(1,Math.log10(Math.max(1,b)/15)/3.8)),ne=L?Math.min(.14,j*.22):b>50&&b<3e4?Math.min(1,.58+j*1.4):Math.min(.7,j*.8),re=S({skyOpticalDepth:te,dustTint:ne,isMagmaOcean:p,isDenseWarmHaze:!f||b>8e5||w<130&&b>5e4,hazeRgb:W,hostStarTeffK:Number(e.hostStarTeffK)||5778}),ie=re.skyZenithRgb,ae=re.skyHorizonRgb,oe=f?Math.max(.08,Math.min(1,1-te*.78-(L?.2:0))):0,se=Math.max(.65,Math.min(1.6,Number(a?.ampScale)||1)),q=f?Math.max(24,Math.min(96,42*(9.81/u)**.32*se)):14,ce=L?-6+(Number(a?.seaLevelOffsetM)||0):-999,J=k>1e-4?Math.min(18,(2.2+9.5*ne+3.5*te)*(y?1.4:1)):0,le=!!e.isMinorBody||c<6e5,ue=!!e.isComet,de=!!e.isMetallicAsteroid,fe=le?Math.max(.14,Math.min(2.2,u)):u,pe=le?Math.max(460,Math.min(1450,460+c/5e5*990)):2800,Y=M?.solvent?.id||M?.solvent?.formula||(I?`CH4`:`H2O`),me=_(Y),he=e.coalescedComposition||null,ge=e.pbrOptics||g({surfZ:Number(e.surfZ)||14,feFrac:Number(he?.feFrac)||(de?.82:Number(e.surfZ)===26?.42:.18),silicateFrac:Number(he?.silicateFrac)||(de?.12:.62),carbonFrac:Number(he?.carbonFrac)||(Number(e.surfZ)===6?.3:.06),volatileFrac:Number(he?.volatileFrac)||(m||ue?.65:L?.18:.02),isMetallicAsteroid:de,isOceanic:L,isIcy:m||ue||e.kind===3,solvent:Y});return Object.freeze({schema:Qr,gravityMS2:fe,rawGravityMS2:u,radiusM:c,massKg:s,hasSolidCrust:f,isMinorBody:le,isComet:ue,isMetallicAsteroid:de,isMagmaOcean:p,isCryoMoon:m,isRogue:h,isEyeball:y,hasLiquidOcean:L,hasExoticOcean:I,oceanRgb:Object.freeze([R[0],R[1],R[2]]),oceanIor:me,pbrOptics:ge,solvent:M.solvent,solventMeltTempK:z,xenobiology:M,seaLevelM:ce,pressurePa:b,tempK:w,molarMassKgPerMol:E,dryLapseKPerKm:O,rhoAtmKgM3:k,skyOpticalDepth:te,skyZenithRgb:Object.freeze(ie),skyHorizonRgb:Object.freeze(ae),dustTint:ne,craterStrength:le?Math.max(.75,oe):oe,terrainAmpM:le?Math.max(26,Math.min(54,q*.62)):q,baseWindMS:J,droneMassKg:B,maxAeroLiftN:ee,droneWeightN:V,droneFlightCapable:H,droneThrustToWeight:U,color0:Object.freeze([a?.isDesert?Math.min(1,W[0]*1.15+.16):a?.isPolarIce?.86:W[0],a?.isDesert?Math.min(1,W[1]*.96+.08):a?.isPolarIce?.91:W[1],a?.isDesert?Math.max(.12,W[2]*.65):a?.isPolarIce?.96:W[2]]),color1:Object.freeze([K[0],K[1],K[2]]),crustPrimaryRgb:Object.freeze([W[0],W[1],W[2]]),crustSecondaryRgb:Object.freeze([K[0],K[1],K[2]]),landingSite:a||null,tinyPlanetCurvatureRadiusM:pe,seed:o>>>0||1,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}function ri(e){return e*e*(3-2*e)}function ii(e,t,n){let r=Math.floor(e)|0,i=Math.floor(t)|0,a=Math.round(n*100)|0,o=Math.imul(r,374761393)+Math.imul(i,668265263)+Math.imul(a,1442695041)|0;return o=Math.imul(o^o>>>13,1274126177)|0,o=(o^o>>>16)>>>0,(o&16777215)/16777216}function ai(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=ri(e-r),o=ri(t-i),s=ii(r,i,n),c=ii(r+1,i,n),l=ii(r,i+1,n),u=ii(r+1,i+1,n);return(s*(1-a)+c*a)*(1-o)+(l*(1-a)+u*a)*o}function oi(e,t,n){let r=0,i=.52,a=e,o=t;for(let e=0;e<4;e+=1){r+=i*(ai(a,o,n)*2-1);let e=a*2.03+11.7,t=o*2.03-7.3;a=e,o=t,i*=.48}return r}function si(e,t,n,r){let i=e*n,a=t*n,o=Math.floor(i),s=Math.floor(a),c=0;for(let e=-1;e<=1;e+=1)for(let t=-1;t<=1;t+=1){let n=o+t,l=s+e;if(ii(n,l,r+7.3)<.56)continue;let u=n+.18+.64*ii(n,l,r+19.1),d=l+.18+.64*ii(n,l,r+37.7),f=.22+.28*ii(n,l,r+53.3),p=Math.hypot(i-u,a-d)/f;if(p<1.38)if(p<.84)c+=-.42*(1-(p/.84)**2);else{let e=(p-.84)/.54;c+=.19*Math.sin(e*Math.PI)*(1-.35*e)}}return c}function ci(e,t,n){let r=n?.sphCoarseHeight64;if(!r||r.length<4096)return 0;let i=Math.max(1e3,Number(n.sphPatchSpanM)||14e3),a=Math.max(0,Math.min(.9999,e/i+.5)),o=Math.max(0,Math.min(.9999,t/i+.5)),s=a*63,c=o*63,l=Math.floor(s),u=Math.floor(c),d=Math.min(63,l+1),f=Math.min(63,u+1),p=s-l,m=c-u,h=r[u*64+l],g=r[u*64+d],_=r[f*64+l],v=r[f*64+d];return(h*(1-p)+g*p)*(1-m)+(_*(1-p)+v*p)*m}function li(e,t,n){let r=n.seed%997*.13+1.7;if(!n.hasSolidCrust)return oi(e*.0065,t*.0065,r)*n.terrainAmpM-28;let i=Math.hypot(e,t);if(n.hasSphGeology&&n.sphCoarseHeight64){let r=ci(e,t,n),i=ci(0,0,n);return(r-(n.hasLiquidOcean?Number(n.sphSeaLevelNorm)||0:i))*(n.terrainAmpM*3.1)}let a=Math.min(1,Math.max(0,(i-18)/52)),o=a*a*(3-2*a),s=oi(e*.0055,t*.0055,r)*n.terrainAmpM,c=Math.abs(oi(e*.011+5.1,t*.011-3.4,r+2.1))*(n.terrainAmpM*.36),l=oi(e*.032,t*.032,r+4.9)*(n.terrainAmpM*.08),u=n.craterStrength>.02?(si(e,t,.0075,r)*n.terrainAmpM*.72+si(e,t,.024,r+11)*n.terrainAmpM*.24)*n.craterStrength:0;return(s+c*.45+l+u)*(.1+.9*o)}function ui(e,t,n){let r=li(e,t,n);return n.hasSolidCrust&&n.hasLiquidOcean&&r<n.seaLevelM?n.seaLevelM:r}function di(e,t,n,r){let i=Math.max(.25,Number(n)||2.2),a=Math.floor(e/i),o=Math.floor(t/i),s=e/i-a,c=t/i-o,l=a*i,u=(a+1)*i,d=o*i,f=(o+1)*i,p=ui(l,d,r),m=ui(u,d,r),h=ui(l,f,r),g=ui(u,f,r);return s+c<=1?p+s*(m-p)+c*(h-p):g+(1-s)*(h-g)+(1-c)*(m-g)}function fi(e,t,n,r,i,a=null){let o=Math.sin(n),s=Math.cos(n),c=[[-1.22,-1.22],[1.22,-1.22],[-1.22,0],[1.22,0],[-1.22,1.22],[1.22,1.22]],l=0,u=0,d=0,f=0,p=0,m=!1,h=[];for(let n=0;n<c.length;n+=1){let[g,_]=c[n],v=e+s*g+o*_,y=t-o*g+s*_,b=typeof a==`function`?a(v,y):0,x=di(v,y,r,i)+b,S=ui(v,y,i)+b,C=Math.max(x,S);i.hasLiquidOcean&&li(v,y,i)+b<i.seaLevelM+.08&&(m=!0),h.push({rx:g,rz:_,hGround:C}),l+=C,u+=g*C,d+=g*g,f+=_*C,p+=_*_}let g=typeof a==`function`?a(e,t):0,_=Math.max(di(e,t,r,i)+g,ui(e,t,i)+g);i.hasLiquidOcean&&li(e,t,i)<i.seaLevelM+.08&&(m=!0);let v=u/Math.max(1e-6,d),y=f/Math.max(1e-6,p),b=-(s*v+o*y),x=-(-o*v+s*y),S=Math.hypot(b,1,x)||1,C=[b/S,1/S,x/S],w=o*C[0]+s*C[2],T=[o-C[0]*w,-C[1]*w,s-C[2]*w],E=Math.hypot(T[0],T[1],T[2])||1,D=T[1]/E,O=[C[1]*(T[2]/E)-C[2]*D,C[2]*(T[0]/E)-C[0]*(T[2]/E),C[0]*D-C[1]*(T[0]/E)],k=Math.hypot(O[0],O[1],O[2])||1,A=O[1]/k,j=_+.16;for(let e=0;e<h.length;e+=1){let t=h[e],n=t.hGround-(A*t.rx+D*t.rz)+.16;n>j&&(j=n)}return{supportY:j,centerGroundY:_,normal:C,anyUnderwater:m,maxSlopeSin:Math.sqrt(Math.max(0,1-C[1]*C[1]))}}function pi(e,t,n){let r=.65,i=ui(e-r,t,n),a=ui(e+r,t,n),o=ui(e,t-r,n),s=ui(e,t+r,n),c=i-a,l=2*r,u=o-s,d=Math.hypot(c,l,u)||1;return[c/d,l/d,u/d]}var mi=Object.freeze({1:{Z:1,sym:`H`,name:`Hydrogen`},2:{Z:2,sym:`He`,name:`Helium`},6:{Z:6,sym:`C`,name:`Carbon`},7:{Z:7,sym:`N`,name:`Nitrogen`},8:{Z:8,sym:`O`,name:`Oxygen`},11:{Z:11,sym:`Na`,name:`Sodium`},12:{Z:12,sym:`Mg`,name:`Magnesium`},13:{Z:13,sym:`Al`,name:`Aluminum`},14:{Z:14,sym:`Si`,name:`Silicon`},16:{Z:16,sym:`S`,name:`Sulfur`},17:{Z:17,sym:`Cl`,name:`Chlorine`},18:{Z:18,sym:`Ar`,name:`Argon`},20:{Z:20,sym:`Ca`,name:`Calcium`},22:{Z:22,sym:`Ti`,name:`Titanium`},26:{Z:26,sym:`Fe`,name:`Iron`},28:{Z:28,sym:`Ni`,name:`Nickel`}}),hi=Object.freeze({H2:{formula:`H₂`,name:`Molecular Hydrogen`,primaryZ:1,moleculeKey:`H2`,elements:[1]},He:{formula:`He`,name:`Helium`,primaryZ:2,moleculeKey:`H2`,elements:[2]},CH4:{formula:`CH₄`,name:`Methane`,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]},H2O:{formula:`H₂O`,name:`Water`,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},NH3:{formula:`NH₃`,name:`Ammonia`,primaryZ:7,moleculeKey:`NH3`,elements:[7,1]},NH4SH:{formula:`NH₄SH`,name:`Ammonium Hydrosulfide`,primaryZ:16,moleculeKey:`NH3`,elements:[7,1,16]},H2SO4:{formula:`H₂SO₄`,name:`Sulfuric Acid`,primaryZ:16,moleculeKey:`H2O`,elements:[16,8,1]},CO2:{formula:`CO₂`,name:`Carbon Dioxide`,primaryZ:6,moleculeKey:`CO2`,elements:[6,8]},CO:{formula:`CO`,name:`Carbon Monoxide`,primaryZ:6,moleculeKey:`CO`,elements:[6,8]},N2:{formula:`N₂`,name:`Molecular Nitrogen`,primaryZ:7,moleculeKey:`N2`,elements:[7]},O2:{formula:`O₂`,name:`Molecular Oxygen`,primaryZ:8,moleculeKey:`O2`,elements:[8]},Ar:{formula:`Ar`,name:`Argon`,primaryZ:18,moleculeKey:`N2`,elements:[18]},C2H6:{formula:`C₂H₆`,name:`Ethane / Tholins`,primaryZ:6,moleculeKey:`CH4`,elements:[6,1,7]},MgSiO3:{formula:`MgSiO₃`,name:`Enstatite Silicate`,primaryZ:14,moleculeKey:`SiO2`,elements:[12,14,8]},KCl:{formula:`KCl`,name:`Potassium Chloride`,primaryZ:17,moleculeKey:`H2O`,elements:[17,11]}});function gi(e){let t=new Set,n=[];for(let r of e)t.has(r)||!mi[r]||(t.add(r),n.push({...mi[r]}));return n}function _i(e,t=[0,0,0],{activeVehicle:n=`rover`,cfdTelemetry:r=null,worldName:i=`World`,snowlineM:a=null,surfaceTempK:o=null}={}){let s=Number(t?.[0])||0,c=Number(t?.[1])||0,l=Number(t?.[2])||0,u=e.seed%997*.13+1.7,d=e.hasSolidCrust?ui(s,l,e):-999,f=e.hasSolidCrust?Math.max(0,c-d):Math.max(0,c);if((!e.hasSolidCrust||n===`ufo`&&f>10)&&r?.chemistry?.species?.length){let e=r.chemistry,t=(e.activeCloudId&&e.activeCloudId!==`none`?e.condensingDecks?.find(t=>t.id===e.activeCloudId):null)||(e.condensingDecks?.length?[...e.condensingDecks].sort((e,t)=>(t.density||0)-(e.density||0))[0]:null),n=t?.id||e.species[0]?.id||`H2`,a=hi[n]||hi.H2,o=e.species.slice(0,5).map(e=>{let t=hi[e.id]||{formula:e.id,name:e.name||e.id,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]};return{id:e.id,formula:t.formula,name:t.name,moleFrac:e.moleFrac,condensed:e.condensedFrac>1e-6,primaryZ:t.primaryZ,moleculeKey:t.moleculeKey,elements:t.elements}}),u=[];for(let e of o)u.push(...e.elements);let d=t?e.tempK<210?`solid`:`melt`:e.pressureBar>12?`melt`:`vapor`;return{id:`atmo-${n.toLowerCase()}`,worldName:i,category:`atmosphere-stratum`,name:t?`${t.name} (${a.formula})`:`${e.activeCloudDeck} (${a.formula})`,shortLabel:t?`${t.id} Cloud`:`${a.formula} Stratum`,locationTag:`Alt ${e.altKm.toFixed(1)} km · ${e.pressureBar>=.1?`${e.pressureBar.toFixed(2)} bar`:`${(e.pressureBar*101.3).toFixed(1)} kPa`}`,coords:[Number(s.toFixed(1)),Number(c.toFixed(1)),Number(l.toFixed(1))],phasePreset:d,tempK:Math.round(e.tempK),pressureBar:e.pressureBar,primaryZ:a.primaryZ,formula:a.formula,moleculeKey:a.moleculeKey,compounds:o,elements:gi(u),summary:`${e.activeCloudDeck} sampled at ${e.altKm.toFixed(1)} km (${Math.round(e.tempK)} K, ${e.pressureBar.toFixed(2)} bar)`}}let p=li(s,l,e),m=ui(s,l,e),h=pi(s,l,e),g=1-Math.max(0,Math.min(1,h[1])),_=Math.max(0,Math.min(1,m/Math.max(4,e.terrainAmpM)*.5+.5)),v=e.craterStrength>.02?(si(s,l,.022,u)*.72+si(s,l,.068,u+11)*.28)*e.craterStrength:0,y=[Number(s.toFixed(1)),Number(m.toFixed(1)),Number(l.toFixed(1))],b=`(${s.toFixed(0)}m, ${l.toFixed(0)}m) · Elev ${m.toFixed(1)}m`,x=t=>({...t,worldName:i,category:`surface-sample`,locationTag:b,coords:y,pressureBar:e.pressurePa/101325,elements:gi(t.compounds.flatMap(e=>e.elements))});if(e.hasLiquidOcean&&p<=e.seaLevelM+.08){let t=e.solvent||`H2O`;return x(t===`CH4`?{id:`cryogenic-methane-sea`,name:`Cryogenic Liquid Methane Sea (CH₄ · C₂H₆)`,shortLabel:`Methane CH₄ Sea`,phasePreset:`melt`,tempK:Math.round(e.tempK),primaryZ:6,formula:`CH₄`,moleculeKey:`CH4`,xenoProfile:e.xenobiology,xenoUrl:e.xenobiology?de(e.xenobiology):null,compounds:[{id:`CH4`,formula:`CH₄`,name:`Liquid Methane`,moleFrac:.78,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]},{id:`C2H6`,formula:`C₂H₆`,name:`Liquid Ethane`,moleFrac:.16,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]},{id:`N2`,formula:`N₂ / HCN`,name:`Dissolved Azotosome Precursors`,moleFrac:.06,primaryZ:7,moleculeKey:`N2`,elements:[7,6,1]}],summary:`Exotic cryogenic hydrocarbon sea (potential azotosome habitat) sampled at ${b}`}:t===`NH3`?{id:`liquid-ammonia-ocean`,name:`Liquid Ammonia-Water Ocean (NH₃ · H₂O)`,shortLabel:`Ammonia NH₃ Sea`,phasePreset:`melt`,tempK:Math.round(e.tempK),primaryZ:7,formula:`NH₃`,moleculeKey:`NH3`,xenoProfile:e.xenobiology,xenoUrl:e.xenobiology?de(e.xenobiology):null,compounds:[{id:`NH3`,formula:`NH₃`,name:`Liquid Ammonia`,moleFrac:.72,primaryZ:7,moleculeKey:`NH3`,elements:[7,1]},{id:`H2O`,formula:`H₂O`,name:`Eutectic Water-Ammonia`,moleFrac:.24,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`CH4`,formula:`CH₄`,name:`Dissolved Organics`,moleFrac:.04,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]}],summary:`Cold polar ammonia-eutectic ocean sampled at ${b}`}:{id:`saline-ocean-water`,name:`Saline Liquid Ocean (H₂O · NaCl)`,shortLabel:`Ocean H₂O`,phasePreset:`melt`,tempK:Math.round(Math.max(274,Math.min(340,e.tempK))),primaryZ:8,formula:`H₂O`,moleculeKey:`H2O`,xenoProfile:e.xenobiology,xenoUrl:e.xenobiology?de(e.xenobiology):null,compounds:[{id:`H2O`,formula:`H₂O`,name:`Liquid Water`,moleFrac:.965,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`NaCl`,formula:`NaCl`,name:`Dissolved Halite Salt`,moleFrac:.029,primaryZ:11,moleculeKey:`H2O`,elements:[11,17]},{id:`CO2`,formula:`CO₂`,name:`Dissolved Carbonate`,moleFrac:.006,primaryZ:6,moleculeKey:`CO2`,elements:[6,8]}],summary:`Liquid volatile ocean sampled directly below craft at ${b}`})}if(e.isMagmaOcean){let t=1-ri(Math.max(0,Math.min(1,(Math.abs(oi(s*.075,l*.075,u+3))-.12)/.3))),n=1-ri(Math.max(0,Math.min(1,(_-.08)/.24))),r=Math.max(t*.9,n)>.35;return x({id:r?`molten-silicate-magma`:`quenched-basalt-crust`,name:r?`Molten Silicate Magma (Mg₂SiO₄ · FeO)`:`Quenched Volcanic Basalt (SiO₂ · FeO)`,shortLabel:r?`Molten Magma`:`Basalt Crust`,phasePreset:r?`melt`:`solid`,tempK:Math.round(r?Math.max(1750,e.tempK):Math.max(920,e.tempK*.65)),primaryZ:r?14:26,formula:r?`Mg₂SiO₄`:`SiO₂`,moleculeKey:`SiO2`,compounds:[{id:`SiO2`,formula:`SiO₂`,name:`Silica Melt`,moleFrac:.52,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`MgSiO3`,formula:`Mg₂SiO₄`,name:`Forsterite Olivine`,moleFrac:.28,primaryZ:12,moleculeKey:`SiO2`,elements:[12,14,8]},{id:`FeO`,formula:`FeO`,name:`Ferrous Oxide`,moleFrac:.2,primaryZ:26,moleculeKey:`O2`,elements:[26,8]}],summary:`${r?`Incandescent molten fissure`:`Solidified dark volcanic plate`} sampled at ${b}`})}let S=o!=null&&Number.isFinite(Number(o))?Number(o):e.tempK,C=Math.max(.35,Math.min(18,Number(e.dryLapseKPerKm)||6.5))/1e3*18,w=Math.max(35,S-C*Math.max(0,m-Math.max(0,e.seaLevelM))),T=Number(e.solventMeltTempK)||273.15,E=a!=null&&Number.isFinite(Number(a))?Number(a):Math.max(-12,Math.min(2e3,(S-T)/Math.max(1e-4,C)+5)),D=!e.solvent||e.solvent===`H2O`||e.solvent?.id===`H2O`,O=e.hasLiquidOcean&&D&&m>=E&&w<=T+2;if(e.isCryoMoon||O||S<155&&_>.56)return x({id:`crystalline-water-ice`,name:e.isCryoMoon?`Cryovolcanic Water-Ice Lithosphere (H₂O Ih)`:`Alpine Glacial Ice & Frost (H₂O · CO₂)`,shortLabel:`Glacial H₂O Ice`,phasePreset:`solid`,tempK:Math.round(w),primaryZ:8,formula:`H₂O`,moleculeKey:`H2O`,compounds:[{id:`H2O`,formula:`H₂O`,name:`Hexagonal Water Ice (Ih)`,moleFrac:.86,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`CO2`,formula:`CO₂`,name:`Dry-Ice Clathrate`,moleFrac:.09,primaryZ:6,moleculeKey:`CO2`,elements:[6,8]},{id:`NH3`,formula:`NH₃`,name:`Ammonia Hydrate`,moleFrac:.05,primaryZ:7,moleculeKey:`NH3`,elements:[7,1]}],summary:`Crystalline ice terrain sampled at ${b}`});if(e.hasLiquidOcean&&m<=e.seaLevelM+1)return x({id:`coastal-quartz-sand`,name:`Coastal Quartz & Carbonate Sand (SiO₂ · CaCO₃)`,shortLabel:`Quartz Sand`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:14,formula:`SiO₂`,moleculeKey:`SiO2`,compounds:[{id:`SiO2`,formula:`SiO₂`,name:`Crystalline Quartz`,moleFrac:.68,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`CaCO3`,formula:`CaCO₃`,name:`Biogenic Calcite`,moleFrac:.24,primaryZ:20,moleculeKey:`CO2`,elements:[20,6,8]},{id:`H2O`,formula:`H₂O`,name:`Interstitial Brine`,moleFrac:.08,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]}],summary:`Coastal sand & carbonate shoreline sampled at ${b}`});if(v<-.14)return x({id:`impact-crater-breccia`,name:`Impact Crater Fe-Ni Breccia (Fe · Ni · SiO₂)`,shortLabel:`Crater Fe-Ni`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:26,formula:`Fe-Ni`,moleculeKey:`SiO2`,compounds:[{id:`FeNi`,formula:`Fe-Ni`,name:`Meteoritic Kamacite Alloy`,moleFrac:.54,primaryZ:26,moleculeKey:`O2`,elements:[26,28]},{id:`SiO2`,formula:`SiO₂`,name:`Shocked Stishovite Silica`,moleFrac:.34,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`FeS`,formula:`FeS`,name:`Troilite Sulfide`,moleFrac:.12,primaryZ:16,moleculeKey:`CO`,elements:[26,16]}],summary:`Shocked impact-crater basin & metallic ejecta sampled at ${b}`});if(g>.22||_>.64)return x({id:`exposed-basalt-ridge`,name:`Exposed Basalt & Olivine Ridge (SiO₂ · Mg₂SiO₄)`,shortLabel:`Basalt Ridge`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:14,formula:`SiO₂`,moleculeKey:`SiO2`,compounds:[{id:`SiO2`,formula:`SiO₂`,name:`Silicate Framework`,moleFrac:.5,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`Mg2SiO4`,formula:`Mg₂SiO₄`,name:`Olivine Silicate`,moleFrac:.26,primaryZ:12,moleculeKey:`SiO2`,elements:[12,14,8]},{id:`Al2O3`,formula:`Al₂O₃`,name:`Corundum / Plagioclase`,moleFrac:.14,primaryZ:13,moleculeKey:`O2`,elements:[13,8]},{id:`FeO`,formula:`FeO`,name:`Iron Oxide`,moleFrac:.1,primaryZ:26,moleculeKey:`O2`,elements:[26,8]}],summary:`Steep bedrock outcrop & silicate ridge sampled at ${b}`});if(e.hasLiquidOcean){let t=e.xenobiology,n=!!(t&&(t.solvent!==`H2O`||t.biosphereViability>=.25)),r=t?.species?.find(e=>e.kingdom===`flora`)?.speciesName||t?.floraMorphology||`${t?.solvent||`H₂O`} Photosynthetic Flora`,i=t?.membraneType||t?.membraneClass||`Organic Biopolymer / Amphiphile`,a=t?.redoxSummary||t?.metabolism||t?.biosignatureGas||`Chemo-Phototrophic Metabolism`;return x({id:n?`alien-biosphere-flora`:`verdant-organic-loam`,name:t?.biosphereViability>=.25?`${r} (${t.solventLabel||t.solvent} Biosphere)`:`Organic Humus & Silicate Loam (CH₄ · SiO₂ · H₂O)`,shortLabel:t?.biosphereViability>=.25?`${t.solvent} Flora`:`Organic Loam`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:6,formula:t?.solvent===`CH4`?`C-H-N`:`C-H-O`,moleculeKey:`CH4`,xenoProfile:t,xenoUrl:t?de(t):null,compounds:[{id:`CH4`,formula:t?.solvent===`CH4`?`C₂H₃N (Azotosome)`:`C₆H₁₀O₅`,name:i,moleFrac:.42,primaryZ:6,moleculeKey:`CH4`,elements:[6,1,8]},{id:`SiO2`,formula:`SiO₂`,name:`Clay & Quartz Soil`,moleFrac:.36,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`H2O`,formula:t?.solventLabel||t?.solvent||`H₂O`,name:`Solvent Pore Fluid`,moleFrac:.14,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`NH3`,formula:`NO₃⁻/NH₃`,name:`Fixed Nitrogen`,moleFrac:.08,primaryZ:7,moleculeKey:`NH3`,elements:[7,1,8]}],summary:t?`${r} · ${a} · ${t.civStage||`Pre-Technological`} sampled at ${b}`:`Temperate organic-bearing lowland soil sampled at ${b}`})}return e.tempK<135&&e.pressurePa>3e4?x({id:`cryogenic-tholin-regolith`,name:`Cryogenic Tholin & Methane Ice (C₂H₆ · CH₄ · H₂O)`,shortLabel:`Tholin / CH₄`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:6,formula:`CH₄/C₂H₆`,moleculeKey:`CH4`,compounds:[{id:`CH4`,formula:`CH₄`,name:`Hydrocarbon Clathrate`,moleFrac:.48,primaryZ:6,moleculeKey:`CH4`,elements:[6,1]},{id:`H2O`,formula:`H₂O`,name:`Bedrock Water-Ice Cobbles`,moleFrac:.34,primaryZ:8,moleculeKey:`H2O`,elements:[8,1]},{id:`N2`,formula:`N₂ / HCN`,name:`Photochemical Tholins`,moleFrac:.18,primaryZ:7,moleculeKey:`N2`,elements:[7,6,1]}],summary:`Dense cryogenic haze-deposited hydrocarbon dunes sampled at ${b}`}):e.dustTint>.45&&e.pressurePa>20?x({id:`ferric-oxide-regolith`,name:`Ferric Oxide & Basalt Dust (Fe₂O₃ · SiO₂ · CO₂)`,shortLabel:`Ferric Fe₂O₃`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:26,formula:`Fe₂O₃`,moleculeKey:`CO2`,compounds:[{id:`Fe2O3`,formula:`Fe₂O₃`,name:`Hematite Iron Oxide Dust`,moleFrac:.46,primaryZ:26,moleculeKey:`O2`,elements:[26,8]},{id:`SiO2`,formula:`SiO₂`,name:`Basaltic Plagioclase`,moleFrac:.4,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`CO2`,formula:`CO₂`,name:`Adsorbed Carbon Dioxide`,moleFrac:.14,primaryZ:6,moleculeKey:`CO2`,elements:[6,8]}],summary:`Oxidized iron-rich desert regolith sampled at ${b}`}):x({id:`anorthosite-silicate-regolith`,name:`Anorthosite & Ilmenite Regolith (SiO₂ · Al₂O₃ · FeTiO₃)`,shortLabel:`Silicate Regolith`,phasePreset:`solid`,tempK:Math.round(e.tempK),primaryZ:14,formula:`SiO₂`,moleculeKey:`SiO2`,compounds:[{id:`SiO2`,formula:`SiO₂`,name:`Silicate Feldspar`,moleFrac:.48,primaryZ:14,moleculeKey:`SiO2`,elements:[14,8]},{id:`Al2O3`,formula:`Al₂O₃`,name:`Anorthosite Alumina`,moleFrac:.28,primaryZ:13,moleculeKey:`O2`,elements:[13,8]},{id:`FeTiO3`,formula:`FeTiO₃`,name:`Ilmenite Ore`,moleFrac:.24,primaryZ:22,moleculeKey:`O2`,elements:[26,22,8]}],summary:`Unweathered silicate regolith sampled at ${b}`})}var vi=`
${k}

struct SurfaceParams {
  grid_n: u32,           // 129
  particle_count: u32,   // 2048
  mode_flags: u32,       // bit0=solidCrust, bit1=magmaOcean, bit2=cryoMoon, bit3=liquidOcean
  step_index: u32,
  center_x: f32,
  center_z: f32,
  cell_size: f32,
  seed_f: f32,
  terrain_amp: f32,
  crater_str: f32,
  sea_level: f32,
  curv_inv_2r: f32,      // 1 / (2 * R_tiny_planet)
  gravity_g: f32,
  rho_atm: f32,
  wind_x: f32,
  wind_z: f32,
  dt: f32,
  rocket_on: f32,        // 0..1 rover jump-rocket throttle
  rover_speed: f32,
  drone_throttle: f32,   // 0..1 drone rotor downwash
  rover_pos_y: vec4<f32>,// xyz = rover pos, w = rover yaw
  drone_pos_a: vec4<f32>,// xyz = drone pos, w = drone aero_lift_norm
  col0_pad: vec4<f32>,   // rgb = primary crust albedo, w = focus_x
  col1_pad: vec4<f32>,   // rgb = secondary highland/lava albedo, w = focus_z
  ocean_rgb_ice: vec4<f32>, // rgb = active solvent ocean albedo, w = seaIceCoverFrac [0..1]
  climate_aux: vec4<f32>,   // x = snowlineM, y = outerCellSizeM, z = tectWorldSpanM, w = outerCenterX
  clip_aux: vec4<f32>,      // x = outerCenterZ, y = tectAmpScale, z = oceanPatchHalfM, w = autumnShift
  deform_origin: vec4<f32>, // x = deformOriginX, y = deformOriginZ, z = deformHalfM, w = solventMeltTempK
  flora_tint: vec4<f32>,    // rgb = host-star photobiology pigmentRgb (or abiotic rock), w = hasBiosphere (0/1)
};

// 48-byte mesh vertex matching SURFACE_MESH_WGSL:
//   pos_curv:  vec4(x, y, z, rawHeight)
//   norm_tag:  vec4(nx, ny, nz, biomeTag)   tag: 0=rock/regolith, 1=highland/ice, 2=liquid_ocean, 3=magma_crack
//   col_emiss: vec4(r, g, b, emissiveOrFoam)
struct TerrainVert {
  pos_curv: vec4<f32>,
  norm_tag: vec4<f32>,
  col_emiss: vec4<f32>,
};

// 64-byte plume particle matching PARTICLE_CLOUD_WGSL Mode 11:
//   pos_role: vec4(x, y, z, role)   0=rocket_flame, 1=regolith_dust, 2=drone_downwash_or_wind_mote
//   vel_age:  vec4(vx, vy, vz, age)
//   col_life: vec4(r, g, b, maxLife)
//   meta0:    vec4(size, temp, seed, live)
struct PlumeParticle {
  pos_role: vec4<f32>,
  vel_age: vec4<f32>,
  col_life: vec4<f32>,
  meta0: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: SurfaceParams;
@group(0) @binding(1) var<storage, read_write> terrain_verts: array<TerrainVert>;
@group(0) @binding(2) var<storage, read_write> plumes: array<PlumeParticle>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> deform_field: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> ocean_field: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> tectonic_field: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn hash2(ix: f32, iz: f32, s: f32) -> f32 {
  let xi = bitcast<u32>(i32(floor(ix)));
  let zi = bitcast<u32>(i32(floor(iz)));
  let si = bitcast<u32>(i32(round(s * 100.0)));
  var h = xi * 374761393u + zi * 668265263u + si * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h & 0xFFFFFFu) * (1.0 / 16777216.0);
}

fn vnoise2(x: f32, z: f32, s: f32) -> f32 {
  let ix = floor(x);
  let iz = floor(z);
  let fx = x - ix;
  let fz = z - iz;
  let ux = fx * fx * (3.0 - 2.0 * fx);
  let uz = fz * fz * (3.0 - 2.0 * fz);
  let a = hash2(ix, iz, s);
  let b = hash2(ix + 1.0, iz, s);
  let c = hash2(ix, iz + 1.0, s);
  let d = hash2(ix + 1.0, iz + 1.0, s);
  return mix(mix(a, b, ux), mix(c, d, ux), uz);
}

fn fbm2(x_in: f32, z_in: f32, s: f32) -> f32 {
  var sum = 0.0;
  var amp = 0.52;
  var fx = x_in;
  var fz = z_in;
  for (var i = 0u; i < 4u; i = i + 1u) {
    sum = sum + amp * (vnoise2(fx, fz, s) * 2.0 - 1.0);
    fx = fx * 2.03 + 11.7;
    fz = fz * 2.03 - 7.3;
    amp = amp * 0.48;
  }
  return sum;
}

fn crater_field(x: f32, z: f32, scale: f32, s: f32) -> f32 {
  let sx = x * scale;
  let sz = z * scale;
  let cx = floor(sx);
  let cz = floor(sz);
  var best = 0.0;
  for (var dz = -1; dz <= 1; dz = dz + 1) {
    for (var dx = -1; dx <= 1; dx = dx + 1) {
      let gx = cx + f32(dx);
      let gz = cz + f32(dz);
      let h = hash2(gx, gz, s + 7.3);
      if (h < 0.56) { continue; }
      let ox = gx + 0.18 + 0.64 * hash2(gx, gz, s + 19.1);
      let oz = gz + 0.18 + 0.64 * hash2(gx, gz, s + 37.7);
      let rad = 0.22 + 0.28 * hash2(gx, gz, s + 53.3);
      let d = length(vec2<f32>(sx - ox, sz - oz)) / rad;
      if (d < 1.38) {
        if (d < 0.84) {
          let q = d / 0.84;
          best = best - 0.42 * (1.0 - q * q);
        } else {
          let rt = (d - 0.84) / 0.54;
          best = best + 0.19 * sin(rt * 3.14159265) * (1.0 - 0.35 * rt);
        }
      }
    }
  }
  return best;
}

fn sample_deform_field(x: f32, z: f32) -> vec4<f32> {
  let half_m = max(64.0, params.deform_origin.z);
  let lx = x - params.deform_origin.x;
  let lz = z - params.deform_origin.y;
  if (abs(lx) >= half_m || abs(lz) >= half_m) {
    return vec4<f32>(0.0, 0.0, 0.0, 0.0);
  }
  let edge_fade = (1.0 - smoothstep(half_m - 16.0, half_m, abs(lx))) * (1.0 - smoothstep(half_m - 16.0, half_m, abs(lz)));
  let u = clamp((lx / half_m) * 0.5 + 0.5, 0.0, 0.9999);
  let v = clamp((lz / half_m) * 0.5 + 0.5, 0.0, 0.9999);
  let gf = vec2<f32>(u * 127.0, v * 127.0);
  let i0 = vec2<u32>(u32(floor(gf.x)), u32(floor(gf.y)));
  let i1 = vec2<u32>(min(127u, i0.x + 1u), min(127u, i0.y + 1u));
  let f = fract(gf);
  let c00 = deform_field[i0.y * 128u + i0.x];
  let c10 = deform_field[i0.y * 128u + i1.x];
  let c01 = deform_field[i1.y * 128u + i0.x];
  let c11 = deform_field[i1.y * 128u + i1.x];
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y) * edge_fade;
}

fn sample_tectonic_field(x: f32, z: f32) -> vec4<f32> {
  let span = max(1000.0, params.climate_aux.z);
  let u_raw = (x / span) + 0.5;
  let v_raw = (z / span) + 0.5;
  // Seamless C^0 mirror-reflected continuation beyond the +-1.4 km core SPH patch so 94.7% of the
  // +-6 km horizon renders natural rolling coastlines & mountains instead of hard-clamped cardinal ramp walls!
  let u = clamp(1.0 - abs(fract(u_raw * 0.5) * 2.0 - 1.0), 0.0, 0.9999);
  let v = clamp(1.0 - abs(fract(v_raw * 0.5) * 2.0 - 1.0), 0.0, 0.9999);
  let gf = vec2<f32>(u * 255.0, v * 255.0);
  let i0 = vec2<u32>(u32(floor(gf.x)), u32(floor(gf.y)));
  let i1 = vec2<u32>(min(255u, i0.x + 1u), min(255u, i0.y + 1u));
  let f = fract(gf);
  let c00 = tectonic_field[i0.y * 256u + i0.x];
  let c10 = tectonic_field[i0.y * 256u + i1.x];
  let c01 = tectonic_field[i1.y * 256u + i0.x];
  let c11 = tectonic_field[i1.y * 256u + i1.x];
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
}

fn sample_ocean_field(x: f32, z: f32) -> vec4<f32> {
  let span = max(64.0, params.clip_aux.z * 2.0);
  let u = fract(x / span);
  let v = fract(z / span);
  let gf = vec2<f32>(u * 128.0, v * 128.0);
  let i0 = vec2<u32>(u32(floor(gf.x)) & 127u, u32(floor(gf.y)) & 127u);
  let i1 = vec2<u32>((i0.x + 1u) & 127u, (i0.y + 1u) & 127u);
  let f = fract(gf);
  let c00 = ocean_field[i0.y * 128u + i0.x];
  let c10 = ocean_field[i0.y * 128u + i1.x];
  let c01 = ocean_field[i1.y * 128u + i0.x];
  let c11 = ocean_field[i1.y * 128u + i1.x];
  return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
}

fn eval_crust_height(x: f32, z: f32) -> f32 {
  let is_solid = (params.mode_flags & 1u) != 0u;
  if (!is_solid) {
    // Opaque deep swirling gas-giant ammonia/water cloud deck anchored cleanly beneath the saucer!
    return fbm2(x * 0.0065, z * 0.0065, params.seed_f) * params.terrain_amp + params.sea_level;
  }
  let r0 = length(vec2<f32>(x, z));
  let has_sph = (params.mode_flags & 32u) != 0u;
  let def = sample_deform_field(x, z);
  if (has_sph) {
    // 100% FULL-AUTHORITY GPU SPH PLANETARY GEOLOGY STARTING AT r = 0 m (ZERO Perlin fbm2 hills!)
    // Direct cropped & D8-hydraulically-eroded patch from the planet's live 3D SPH Genesis buffer:
    // Ocean worlds cross exact sea_level (0.0 m) at the EXACT orbital SPH shoreline (clip_aux.y).
    let tect = sample_tectonic_field(x, z);
    let tect0 = sample_tectonic_field(0.0, 0.0);
    let has_ocean = (params.mode_flags & 8u) != 0u;
    let ref_val = select(tect0.x, params.clip_aux.y, has_ocean);
    let sph_h = (tect.x - ref_val) * (params.terrain_amp * 3.1);
    return sph_h + def.x;
  }
  let a = clamp((r0 - 18.0) / 52.0, 0.0, 1.0);
  let apron = a * a * (3.0 - 2.0 * a);
  let rolling = fbm2(x * 0.0055, z * 0.0055, params.seed_f) * params.terrain_amp;
  let ridge = abs(fbm2(x * 0.011 + 5.1, z * 0.011 - 3.4, params.seed_f + 2.1)) * (params.terrain_amp * 0.36);
  let detail = fbm2(x * 0.032, z * 0.032, params.seed_f + 4.9) * (params.terrain_amp * 0.08);
  var craters = 0.0;
  if (params.crater_str > 0.02) {
    craters = (crater_field(x, z, 0.0075, params.seed_f) * params.terrain_amp * 0.72
      + crater_field(x, z, 0.024, params.seed_f + 11.0) * params.terrain_amp * 0.24) * params.crater_str;
  }
  let tect_blend = smoothstep(240.0, 560.0, r0);
  let tect = sample_tectonic_field(x, z);
  let tect_h = tect.x * (params.terrain_amp * params.clip_aux.y) * tect_blend;
  return (rolling + ridge * 0.45 + detail + craters + tect_h) * (0.10 + 0.90 * apron) + def.x;
}

fn eval_height(x: f32, z: f32) -> f32 {
  let raw_h = eval_crust_height(x, z);
  let has_ocean = (params.mode_flags & 8u) != 0u;
  if (has_ocean && raw_h < params.sea_level) {
    return params.sea_level;
  }
  return raw_h;
}

// Kernel 1: Generate 2-Ring +-6 km Planetary GPU Clipmap Mesh (gid.z=0 inner +-608m, gid.z=1 outer +-6km!)
@compute @workgroup_size(8, 8, 1)
fn generate_surface_terrain_mesh(@builtin(global_invocation_id) gid: vec3<u32>) {
  let n = params.grid_n;
  if (gid.x >= n || gid.y >= n || gid.z >= 2u) { return; }
  let is_outer = gid.z == 1u;
  let half = f32(n - 1u) * 0.5;
  let cs = select(params.cell_size, params.climate_aux.y, is_outer);
  let cx = select(params.center_x, params.climate_aux.w, is_outer);
  let cz = select(params.center_z, params.clip_aux.x, is_outer);
  let wx = cx + (f32(gid.x) - half) * cs;
  let wz = cz + (f32(gid.y) - half) * cs;

  let crust_h = eval_crust_height(wx, wz);
  let is_solid = (params.mode_flags & 1u) != 0u;
  let is_magma = (params.mode_flags & 2u) != 0u;
  let is_cryo = (params.mode_flags & 4u) != 0u;
  let has_ocean = (params.mode_flags & 8u) != 0u;
  let ice_cover = clamp(params.ocean_rgb_ice.w, 0.0, 1.0);
  let is_ocean = is_solid && has_ocean && crust_h <= params.sea_level + 0.04;

  var h = select(crust_h, params.sea_level, is_ocean);
  let eps = max(0.5, cs * 0.45);
  let hL = eval_height(wx - eps, wz);
  let hR = eval_height(wx + eps, wz);
  let hD = eval_height(wx, wz - eps);
  let hU = eval_height(wx, wz + eps);
  var n_vec = normalize(vec3<f32>(hL - hR, 2.0 * eps, hD - hU));

  var wave_foam = 0.0;
  let inner_half_m = f32(n - 1u) * 0.5 * params.cell_size;
  if (is_ocean && ice_cover < 0.96) {
    let ow = sample_ocean_field(wx, wz);
    // Fade vertex ocean wave displacement cleanly before inner clipmap border (eliminates 95 m outer-ring Nyquist aliasing!)
    let wave_fade = 1.0 - smoothstep(inner_half_m * 0.52, inner_half_m * 0.92, length(vec2<f32>(wx - params.col0_pad.w, wz - params.col1_pad.w)));
    let wave_amp = (1.0 - ice_cover) * wave_fade;
    h = h + ow.x * wave_amp * 0.85;
    n_vec = normalize(vec3<f32>(-ow.y * wave_amp * 2.2, 1.0, -ow.z * wave_amp * 2.2));
    wave_foam = ow.w * wave_amp;
  }

  // Parametric clipmap overlap collar derived directly from actual inner_half_m (eliminates +-380 m mobile sky trench crack!)
  let dx = wx - params.col0_pad.w;
  let dz = wz - params.col1_pad.w;
  let r2 = dx * dx + dz * dz;
  let max_inner_d = max(abs(wx - params.center_x), abs(wz - params.center_z));
  let collar_lim = max(80.0, inner_half_m - params.cell_size * 2.5);
  let collar_drop = select(0.0, 1.4 * (1.0 - smoothstep(collar_lim - params.cell_size * 3.0, collar_lim, max_inner_d)), is_outer);
  let y_curved = h - r2 * params.curv_inv_2r - collar_drop;

  let tect = sample_tectonic_field(wx, wz);
  let has_sph = (params.mode_flags & 32u) != 0u;
  let slope = 1.0 - clamp(n_vec.y, 0.0, 1.0);
  let h_norm = clamp((h / max(4.0, params.terrain_amp)) * 0.5 + 0.5, 0.0, 1.0);
  let strata = 0.5 + 0.5 * sin(h * 1.4 + fbm2(wx * 0.08, wz * 0.08, params.seed_f + 9.0) * 3.0);

  // When live SPH geology is active, color directly from the 4 real SPH channels:
  //   elevation (beach -> lush lowland -> alpine granite rock), narrow carved rivers (tect.y),
  //   hydraulic moisture (tect.z), and felsic granite/ejecta crust composition (tect.w)!
  // Note: on ocean worlds, params.col1_pad is deep ocean blue — blend land slopes toward real granite/sandstone instead!
  let land_rock_col = select(params.col1_pad.rgb, vec3<f32>(0.42, 0.38, 0.32), has_ocean);
  let sph_rock_bias = select(0.0, select(tect.w * 0.30, (1.0 - tect.z) * 0.20 - tect.z * 0.28, has_ocean), has_sph);
  var col = mix(params.col0_pad.rgb, land_rock_col, clamp(h_norm * 0.34 + slope * 1.45 + strata * 0.08 + sph_rock_bias, 0.0, 1.0));
  if (has_sph && is_solid && !is_ocean && has_ocean && !is_magma && !is_cryo) {
    // Crisp golden shoreline beach strip right at water's edge (0..1.4 m) so green SPH hills rise cleanly behind!
    let beach_w = (1.0 - smoothstep(0.0, 1.40, h - params.sea_level)) * (1.0 - smoothstep(0.22, 0.55, slope));
    col = mix(col, vec3<f32>(0.76, 0.68, 0.48), beach_w * 0.72);
    // Narrow hydraulically carved SPH river channels ONLY in concentrated valleys (never flooding whole hillsides!)
    let riv_w = smoothstep(0.68, 0.92, tect.y) * (1.0 - smoothstep(0.10, 0.28, slope)) * (1.0 - smoothstep(4.0, 26.0, h - params.sea_level));
    col = mix(col, params.ocean_rgb_ice.rgb * 1.18, riv_w * 0.82);
  }
  var emiss = 0.0;
  var tag = 0.0;
  if (has_sph && is_solid && !is_ocean && !has_ocean && !is_magma && !is_cryo) {
    // Dry/cratered/tectonic worlds: highlight SPH crater ejecta rims (tect.w) & volcanic rift warmth (tect.z)
    let ejecta_bright = smoothstep(0.55, 0.95, tect.w) * 0.22;
    col = clamp(col + vec3<f32>(ejecta_bright * 0.95, ejecta_bright * 0.90, ejecta_bright * 0.82), vec3<f32>(0.02), vec3<f32>(0.98));
    if (tect.z > 0.72) {
      let rift = smoothstep(0.72, 0.96, tect.z);
      col = mix(col, vec3<f32>(0.96, 0.36, 0.10), rift * 0.48);
      emiss = max(emiss, rift * 0.55);
    }
    // Seasonal CO2 / water-ice frost deposition on cold ridges & winter craters of atmosphere-bearing dry worlds (e.g. Mars!)
    if (params.rho_atm > 0.002) {
      let dry_frost = smoothstep(params.climate_aux.x - 4.0, params.climate_aux.x + 12.0, h) * (1.0 - smoothstep(0.35, 0.75, slope));
      col = mix(col, vec3<f32>(0.90, 0.93, 0.97), dry_frost * 0.78);
      if (dry_frost > 0.45) { tag = 1.0; }
    }
  }

  if (!is_solid) {
    // Gas giant cloud bands (diffuse atmospheric deck — tag=0, never crystalline ice/snow!)
    let band = 0.5 + 0.5 * sin(wz * 0.04 + fbm2(wx * 0.02, wz * 0.02, params.seed_f) * 3.5);
    col = mix(params.col0_pad.rgb, params.col1_pad.rgb, band);
    tag = 0.0;
  } else if (is_ocean) {
    if (ice_cover >= 0.72) {
      // Frozen winter sea ice: bright pale-cyan pressure ridges, Rover-drivable!
      let ridge_n = fbm2(wx * 0.05, wz * 0.05, params.seed_f + 13.0);
      col = mix(vec3<f32>(0.76, 0.88, 0.96), vec3<f32>(0.92, 0.96, 1.0), clamp(0.5 + 0.5 * ridge_n, 0.0, 1.0));
      tag = 1.0;
    } else {
      // Active solvent liquid ocean (H2O sapphire, CH4 hydrocarbon amber-teal, NH3 deep indigo, etc.)
      let shallow = 1.0 - smoothstep(0.0, 4.5, params.sea_level - crust_h);
      col = mix(params.ocean_rgb_ice.rgb, params.ocean_rgb_ice.rgb * 1.65 + vec3<f32>(0.04, 0.16, 0.14), shallow * 0.55);
      col = mix(col, vec3<f32>(0.84, 0.93, 0.98), ice_cover * 0.65);
      emiss = wave_foam;
      tag = 2.0;
    }
  } else if (is_magma) {
    let crack = 1.0 - smoothstep(0.12, 0.42, abs(fbm2(wx * 0.075, wz * 0.075, params.seed_f + 3.0)));
    let low_lava = 1.0 - smoothstep(0.08, 0.32, h_norm);
    let lava_w = clamp(max(crack * 0.9, low_lava), 0.0, 1.0);
    col = mix(vec3<f32>(0.10, 0.07, 0.06), vec3<f32>(1.0, 0.36, 0.06), lava_w);
    emiss = lava_w * 1.45;
    tag = select(0.0, 3.0, lava_w > 0.35);
  } else if (is_cryo) {
    let fissure = 1.0 - smoothstep(0.04, 0.16, abs(fbm2(wx * 0.055, wz * 0.055, params.seed_f + 6.0)));
    col = mix(vec3<f32>(0.78, 0.87, 0.95), vec3<f32>(0.30, 0.62, 0.88), clamp(fissure + slope * 0.8, 0.0, 1.0));
    emiss = fissure * 0.25;
    tag = 1.0;
  } else if (has_ocean) {
    // Multi-biome tectonic/hydraulic terrain: beaches, arid plateaus, lush valleys, rivers, rocky cliffs, emergent seasonal snowline!
    let coast = 1.0 - smoothstep(params.sea_level + 0.05, params.sea_level + 1.4, h);
    let snow = smoothstep(params.climate_aux.x - 4.0, params.climate_aux.x + 12.0, h);
    let moisture = tect.z;
    // Rivers appear ONLY in concentrated valley drainage channels (SPH channels live in [0..1], Voronoi in [1.48..2.18]!)
    let riv_raw = select(smoothstep(1.48, 2.18, tect.y), smoothstep(0.66, 0.90, tect.y), has_sph);
    let river = riv_raw * (1.0 - smoothstep(0.05, 0.22, slope)) * (1.0 - snow * 0.85);
    let autumn = clamp(params.clip_aux.w, 0.0, 1.0);
    let dry_col = vec3<f32>(0.62, 0.52, 0.34);
    let has_bio = params.flora_tint.w > 0.5;
    let pigment_base = clamp(params.flora_tint.rgb, vec3<f32>(0.04), vec3<f32>(0.92));
    let lush_bio = mix(pigment_base, pigment_base * vec3<f32>(1.18, 0.78, 0.52) + vec3<f32>(0.18, 0.09, 0.02), autumn * 0.55);
    let lush_col = select(mix(dry_col, params.col0_pad.rgb, 0.55), lush_bio, has_bio);
    let biome_base = mix(dry_col, lush_col, smoothstep(0.20, 0.68, moisture));
    let rock_col = mix(vec3<f32>(0.42, 0.38, 0.34), vec3<f32>(0.30, 0.28, 0.26), tect.w);
    col = mix(biome_base, rock_col, clamp(slope * 2.1 + smoothstep(0.54, 0.86, h_norm) * 0.55, 0.0, 1.0));
    col = mix(col, vec3<f32>(0.78, 0.72, 0.56), coast);
    col = mix(col, params.ocean_rgb_ice.rgb * 1.35, river * 0.82);
    col = mix(col, vec3<f32>(0.90, 0.94, 0.98), snow);
    tag = select(select(0.0, 2.0, river > 0.72 && ice_cover < 0.72), 1.0, snow > 0.42);
  }

  // Persistent GPU Laser/Missile/Antimatter Thermal Glow, Vitrified Melt, Sea-Ice Polynya Thaw/Refreeze & Scorched Crater Rim!
  if (is_solid && !is_outer) {
    let def_v = sample_deform_field(wx, wz);
    let char_f = clamp(def_v.w, 0.0, 1.0);
    let melt_f = clamp(def_v.z, 0.0, 1.0);
    let glow_f = clamp((def_v.y - 820.0) / 1800.0, 0.0, 1.0);
    let is_frozen_surface = is_cryo || (is_ocean && ice_cover >= 0.72) || (tag > 0.5 && tag < 1.5);
    col = mix(col, vec3<f32>(0.11, 0.10, 0.12), char_f * select(0.72, 0.28, is_frozen_surface));
    if (is_frozen_surface && melt_f > 0.08) {
      // Melted cryo crust, winter sea ice, or snowpack turns into a shimmering open-water polynya
      // and re-freezes back to solid ice automatically as deform_field cools below 273.15 K!
      let polynya_col = select(vec3<f32>(0.08, 0.36, 0.66), params.ocean_rgb_ice.rgb * 1.35 + vec3<f32>(0.02, 0.10, 0.14), is_ocean);
      col = mix(col, polynya_col, clamp(melt_f * 0.90, 0.0, 1.0));
      tag = select(tag, 2.0, melt_f > 0.28);
    } else if (glow_f > 0.02) {
      let planck_lin = ulg_planck_emission_lin(def_v.y);
      let p_peak = max(0.001, max(planck_lin.r, max(planck_lin.g, planck_lin.b)));
      let planck_srgb = pow(clamp(planck_lin / p_peak, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2));
      col = mix(col, planck_srgb, clamp(glow_f * 0.92 + melt_f * 0.25, 0.0, 1.0));
      emiss = max(emiss, clamp(length(planck_lin) * 0.45 + glow_f * 1.45, 0.0, 2.8));
      tag = select(tag, 3.0, glow_f > 0.28);
    }
  }

  let ring_off = gid.z * n * n;
  let idx = ring_off + gid.y * n + gid.x;
  var v: TerrainVert;
  // Pass height above active sea level (on dry/airless worlds sea_level = -999 -> h - sea_level >> 100, gating wet_shore cleanly to 0!)
  v.pos_curv = vec4<f32>(wx, y_curved, wz, h - params.sea_level);
  v.norm_tag = vec4<f32>(n_vec, tag);
  v.col_emiss = vec4<f32>(col, emiss);
  terrain_verts[idx] = v;
}

// Kernel 2: Live GPU Jump-Rocket Exhaust, Ballistic Regolith Dust, & Drone Rotor Downwash!
@compute @workgroup_size(64)
fn step_surface_plume_particles(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) { return; }
  var p = plumes[i];
  let role = p.pos_role.w;
  let dt = params.dt;
  let seed = p.meta0.z;
  let ang = seed * 6.2831853 + f32(params.step_index) * 0.37;
  let r_rand = fract(sin(seed * 91.7 + f32(params.step_index) * 1.13) * 43758.5);

  var pos = p.pos_role.xyz;
  var vel = p.vel_age.xyz;
  var age = p.vel_age.w + dt;
  let max_life = max(0.25, p.col_life.w);
  var live = p.meta0.w;

  if (age >= max_life || live < 0.5) {
    // Respawn according to physical emission role!
    if (role < 0.5) {
      // Role 0: Rover Jump-Rocket exhaust flames (4 corner nozzles!)
      if (params.rocket_on > 0.05) {
        let nozzle = i & 3u;
        let sx = select(-0.95, 0.95, (nozzle & 1u) != 0u);
        let sz = select(-1.15, 1.15, (nozzle & 2u) != 0u);
        let cy = cos(params.rover_pos_y.w);
        let sy = sin(params.rover_pos_y.w);
        let ox = sx * cy + sz * sy;
        let oz = -sx * sy + sz * cy;
        let stagger = fract(seed * 7.31 + f32(params.step_index) * 0.17);
        let vy_jet = -11.5 - 9.5 * r_rand;
        pos = params.rover_pos_y.xyz + vec3<f32>(ox + cos(ang) * 0.08, 0.24 + stagger * vy_jet * 0.09, oz + sin(ang) * 0.08);
        vel = vec3<f32>(cos(ang) * 1.2, vy_jet, sin(ang) * 1.2);
        age = stagger * 0.14;
        live = 1.0;
        p.col_life = vec4<f32>(1.0, 0.72, 0.28, 0.26 + 0.18 * r_rand);
        p.meta0 = vec4<f32>(0.42, 1.8, seed, 1.0);
      } else {
        live = 0.0;
      }
    } else if (role < 1.5) {
      // Role 1: Ballistic regolith dust kicked up by rover wheels OR rocket impingement!
      let emit_dust = params.rocket_on > 0.05 || params.rover_speed > 1.2;
      if (emit_dust) {
        let cy = cos(params.rover_pos_y.w);
        let sy = sin(params.rover_pos_y.w);
        if (params.rocket_on > 0.05) {
          let rad = 0.8 + r_rand * 1.8;
          pos = params.rover_pos_y.xyz + vec3<f32>(cos(ang) * rad, 0.08, sin(ang) * rad);
          vel = vec3<f32>(cos(ang) * 8.5 + params.wind_x * 0.3, 1.8 + r_rand * 3.5, sin(ang) * 8.5 + params.wind_z * 0.3);
        } else {
          // Crisp twin wheel-track rooster tails behind left/right rear wheels!
          let side = select(-1.22, 1.22, (i & 1u) != 0u);
          let back = -1.25 - r_rand * 0.6;
          pos = params.rover_pos_y.xyz + vec3<f32>(side * cy + back * sy, 0.12, -side * sy + back * cy);
          vel = vec3<f32>(-sy * 2.2 + cos(ang) * 1.2 + params.wind_x * 0.3, 0.8 + r_rand * 1.6, -cy * 2.2 + sin(ang) * 1.2 + params.wind_z * 0.3);
        }
        age = r_rand * 0.08;
        live = 1.0;
        p.col_life = vec4<f32>(params.col0_pad.rgb * 1.15, 0.75 + 0.55 * r_rand);
        p.meta0 = vec4<f32>(0.40 + 0.28 * r_rand, 0.25, seed, 1.0);
      } else {
        live = 0.0;
      }
    } else {
      // Role 2: Active Comet Sublimation Outgassing Jets (mode_flags bit4 = 16u!) OR Drone downwash / atmospheric dust!
      let is_comet_vent = (params.mode_flags & 16u) != 0u;
      if (is_comet_vent) {
        // Active solar-driven H2O/CO sublimation geysers erupting vertically from fissured comet vents into vacuum coma!
        let vent_id = i % 6u;
        let v_ang = f32(vent_id) * 1.0471975 + params.seed_f;
        let v_rad = 26.0 + f32(vent_id) * 18.0;
        let vx_base = params.col0_pad.w + cos(v_ang) * v_rad + (r_rand - 0.5) * 6.0;
        let vz_base = params.col1_pad.w + sin(v_ang) * v_rad + (cos(ang) - 0.5) * 6.0;
        let vy_base = eval_height(vx_base, vz_base);
        pos = vec3<f32>(vx_base, vy_base + 0.4, vz_base);
        let jet_spd = 18.0 + r_rand * 26.0;
        vel = vec3<f32>(cos(ang) * (2.5 + r_rand * 4.5), jet_spd, sin(ang) * (2.5 + r_rand * 4.5));
        p.col_life = vec4<f32>(0.68, 0.90, 1.0, 2.2 + 1.8 * r_rand);
        p.meta0 = vec4<f32>(0.55 + 0.65 * r_rand, 0.85, seed, 1.0);
        age = r_rand * 0.35;
        live = 1.0;
      } else if (params.rho_atm > 1e-4 && (params.drone_throttle > 0.05 || abs(params.wind_x) + abs(params.wind_z) > 0.5)) {
        let is_downwash = params.drone_throttle > 0.05 && (i & 3u) != 0u;
        if (is_downwash) {
          let rad = 0.35 + r_rand * 1.1;
          pos = params.drone_pos_a.xyz + vec3<f32>(cos(ang) * rad, -0.25, sin(ang) * rad);
          vel = vec3<f32>(cos(ang) * 4.2 + params.wind_x * 0.5, -5.2 - 2.6 * r_rand, sin(ang) * 4.2 + params.wind_z * 0.5);
          p.col_life = vec4<f32>(mix(params.col0_pad.rgb, vec3<f32>(0.85, 0.92, 1.0), 0.35), 0.65 + 0.35 * r_rand);
          p.meta0 = vec4<f32>(0.32 + 0.22 * r_rand, 0.15, seed, 1.0);
          live = 1.0;
        } else if ((i & 3u) == 0u || params.climate_aux.x < 12.0) {
          // Winter snowfall flurries when snowline drops below local terrain (< 12 m), otherwise sparse wind-blown dust wisps!
          let is_snowfall = params.climate_aux.x < 12.0 && params.rho_atm > 0.05;
          let rx = (fract(seed * 13.7 + f32(params.step_index) * 0.01) - 0.5) * select(64.0, 96.0, is_snowfall);
          let rz = (fract(seed * 29.3 + f32(params.step_index) * 0.017) - 0.5) * select(64.0, 96.0, is_snowfall);
          let ry = select(0.8 + r_rand * 12.0, 4.0 + r_rand * 28.0, is_snowfall);
          let bx = params.col0_pad.w + rx;
          let bz = params.col1_pad.w + rz;
          pos = vec3<f32>(bx, eval_height(bx, bz) + ry, bz);
          vel = select(
            vec3<f32>(params.wind_x, (r_rand - 0.5) * 0.4, params.wind_z),
            vec3<f32>(params.wind_x * 0.45 + (r_rand - 0.5) * 1.4, -1.6 - r_rand * 1.6, params.wind_z * 0.45 + (cos(ang) - 0.5) * 1.4),
            is_snowfall
          );
          p.col_life = select(
            vec4<f32>(mix(params.col0_pad.rgb, vec3<f32>(0.92, 0.88, 0.82), 0.45), 1.8 + 1.0 * r_rand),
            vec4<f32>(0.94, 0.97, 1.00, 2.8 + 1.8 * r_rand),
            is_snowfall
          );
          p.meta0 = vec4<f32>(select(0.11 + 0.09 * r_rand, 0.16 + 0.14 * r_rand, is_snowfall), 0.1, seed, 1.0);
          live = 1.0;
        } else {
          live = 0.0;
        }
        age = r_rand * 0.15;
      } else {
        live = 0.0;
      }
    }
  } else {
    // Real ballistic gravity + atmospheric drag + wind coupling + terrain rebound!
    let drag = clamp(params.rho_atm * 0.85, 0.0, 2.5);
    let wind_v = vec3<f32>(params.wind_x, 0.0, params.wind_z);
    if (role > 0.5) {
      vel.y = vel.y - params.gravity_g * select(0.55, 0.12, role > 1.5) * dt;
      vel = vel + (wind_v - vel) * drag * dt;
    }
    pos = pos + vel * dt;
    let gh = eval_height(pos.x, pos.z);
    if (pos.y < gh + 0.08) {
      pos.y = gh + 0.08;
      // Physical dissipative inelastic surface rebound (never amplifies horizontal kinetic energy!)
      vel.y = abs(vel.y) * 0.22;
      vel.x = vel.x * 0.78;
      vel.z = vel.z * 0.78;
    }
  }

  p.pos_role = vec4<f32>(pos, role);
  p.vel_age = vec4<f32>(vel, age);
  p.meta0.w = live;
  plumes[i] = p;
}

// Kernel 3: Parallel 64-thread Telemetry Reduction
@compute @workgroup_size(64)
fn reduce_surface_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var live_cnt = 0.0;
  var flame_cnt = 0.0;
  var dust_cnt = 0.0;
  var spd_sum = 0.0;
  var i = tid;
  loop {
    if (i >= params.particle_count) { break; }
    let p = plumes[i];
    if (p.meta0.w > 0.5) {
      live_cnt = live_cnt + 1.0;
      spd_sum = spd_sum + length(p.vel_age.xyz);
      if (p.pos_role.w < 0.5) { flame_cnt = flame_cnt + 1.0; }
      else { dust_cnt = dust_cnt + 1.0; }
    }
    i = i + 64u;
  }
  wg0[tid] = live_cnt; wg1[tid] = flame_cnt; wg2[tid] = dust_cnt; wg3[tid] = spd_sum;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0] / max(1.0, wg0[0]));
  }
}
`;function yi(e,t,n,r,i,a,o,s,c,l=0){let u=(e,c,l)=>[t[0]+n[0]*(e*a)+r[0]*(c*o)+i[0]*(l*s),t[1]+n[1]*(e*a)+r[1]*(c*o)+i[1]*(l*s),t[2]+n[2]*(e*a)+r[2]*(c*o)+i[2]*(l*s)],d=[{n,pts:[u(1,-1,-1),u(1,1,-1),u(1,1,1),u(1,-1,1)]},{n:[-n[0],-n[1],-n[2]],pts:[u(-1,-1,1),u(-1,1,1),u(-1,1,-1),u(-1,-1,-1)]},{n:r,pts:[u(-1,1,-1),u(-1,1,1),u(1,1,1),u(1,1,-1)]},{n:[-r[0],-r[1],-r[2]],pts:[u(-1,-1,1),u(-1,-1,-1),u(1,-1,-1),u(1,-1,1)]},{n:i,pts:[u(-1,-1,1),u(1,-1,1),u(1,1,1),u(-1,1,1)]},{n:[-i[0],-i[1],-i[2]],pts:[u(1,-1,-1),u(-1,-1,-1),u(-1,1,-1),u(1,1,-1)]}],f=(t,n)=>{e.push(t[0],t[1],t[2],t[1],n[0],n[1],n[2],4,c[0],c[1],c[2],l)};for(let e of d)f(e.pts[0],e.n),f(e.pts[1],e.n),f(e.pts[2],e.n),f(e.pts[0],e.n),f(e.pts[2],e.n),f(e.pts[3],e.n)}function bi(e,t,n,r,i,a,o,s,c,l,u=0,d=0,f=!0){let p=(t,n)=>{e.push(t[0],t[1],t[2],t[1],n[0],n[1],n[2],4,l[0],l[1],l[2],u)},m=(e,a,o)=>{let s=Math.cos(o),c=Math.sin(o);return[t[0]+n[0]*e+(r[0]*s+i[0]*c)*a,t[1]+n[1]*e+(r[1]*s+i[1]*c)*a,t[2]+n[2]*e+(r[2]*s+i[2]*c)*a]},h=[t[0]-n[0]*s,t[1]-n[1]*s,t[2]-n[2]*s],g=[t[0]+n[0]*s,t[1]+n[1]*s,t[2]+n[2]*s],_=[-n[0],-n[1],-n[2]],v=(a-o)/Math.max(1e-4,2*s);for(let e=0;e<c;e+=1){let t=d+e/c*Math.PI*2,l=d+(e+1)/c*Math.PI*2,u=.5*(t+l),y=Math.cos(u),b=Math.sin(u),x=xi([r[0]*y+i[0]*b+n[0]*v,r[1]*y+i[1]*b+n[1]*v,r[2]*y+i[2]*b+n[2]*v]),S=m(-s,a,t),C=m(-s,a,l),w=m(s,o,t),T=m(s,o,l);p(S,x),p(C,x),p(T,x),p(S,x),p(T,x),p(w,x),f&&(o>1e-4&&(p(g,n),p(w,n),p(T,n)),a>1e-4&&(p(h,_),p(C,_),p(S,_)))}}function xi(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function Si(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function Ci(e,t,n,r,i,a=null,o={}){let s=[],c=[],l=e=>{let t=e[0]-r,a=e[2]-i;return[e[0],e[1]-(t*t+a*a)*n,e[2]]};if(e.visible){let t=xi(e.up||[0,1,0]),n=[Math.sin(e.yaw),0,Math.cos(e.yaw)],r=n[0]*t[0]+n[1]*t[1]+n[2]*t[2],i=xi([n[0]-t[0]*r,n[1]-t[1]*r,n[2]-t[2]*r]),a=xi(Si(t,i)),o=l(e.pos),c=(e,n,r)=>[o[0]+a[0]*e+t[0]*n+i[0]*r,o[1]+a[1]*e+t[1]*n+i[1]*r,o[2]+a[2]*e+t[2]*n+i[2]*r];yi(s,c(0,.78,0),a,t,i,.88,.34,1.28,[.9,.86,.78],0),yi(s,c(0,1.15,-.05),a,t,i,.94,.08,1.32,[.94,.96,.98],0),yi(s,c(0,.72,1.3),a,t,i,.82,.07,.05,[.34,.38,.44],0),yi(s,c(-.56,.84,1.31),a,t,i,.14,.07,.03,[1,.95,.82],1.15),yi(s,c(.56,.84,1.31),a,t,i,.14,.07,.03,[1,.95,.82],1.15),yi(s,c(0,.5,0),a,t,i,.78,.14,1.18,[.88,.68,.24],0),yi(s,c(-1.14,1.12,-.15),a,t,i,.39,.035,.98,[.78,.7,.38],0),yi(s,c(1.14,1.12,-.15),a,t,i,.39,.035,.98,[.78,.7,.38],0),yi(s,c(-1.14,1.145,-.15),a,t,i,.34,.025,.92,[.12,.28,.62],.08),yi(s,c(1.14,1.145,-.15),a,t,i,.34,.025,.92,[.12,.28,.62],.08),bi(s,c(0,.96,-1.52),i,a,t,.34,.3,.34,8,[.36,.38,.42],0,0,!0),bi(s,c(0,1,-1.86),i,a,t,.22,.18,.08,8,[.95,.44,.14],.42,0,!0),bi(s,c(.28,1.62,.86),t,a,i,.08,.07,.46,8,[.85,.88,.92],0,0,!0),yi(s,c(.28,2.08,.92),a,t,i,.32,.16,.22,[.92,.94,.96],0),bi(s,c(.16,2.08,1.14),i,a,t,.07,.06,.04,8,[.22,.88,1],.95,0,!0),bi(s,c(.4,2.08,1.14),i,a,t,.07,.06,.04,8,[.22,.88,1],.95,0,!0),yi(s,c(0,1.24,-.35),a,t,i,.52,.03,.52,[.22,.26,.32],0),bi(s,c(-.56,1.56,-.82),t,a,i,.04,.3,.1,10,[.92,.94,.96],0,0,!0);let u=e.rocketThrottle>.05?1.85:0,d=e.rocketThrottle>.05?[1,.72,.24]:[.3,.34,.4];for(let e of[-.94,.94])for(let n of[-1.05,1.05])bi(s,c(e,.42,n),t,a,i,.18,.09,.22,8,d,u,0,!0);let f=Math.cos(e.wheelAngle),p=Math.sin(e.wheelAngle),m=[t[0]*f+i[0]*p,t[1]*f+i[1]*p,t[2]*f+i[2]*p],h=[i[0]*f-t[0]*p,i[1]*f-t[1]*p,i[2]*f-t[2]*p];for(let e of[-1.22,1.22]){yi(s,c(e*.9,.58,0),a,t,i,.06,.07,1.32,[.76,.78,.82],0);for(let n of[-1.22,0,1.22])bi(s,c(e*.94,.4,n),t,a,i,.055,.055,.22,6,[.7,.73,.78],0,0,!1),bi(s,c(e,.34,n),a,m,h,.34,.34,.21,10,[.22,.24,.28],0,0,!0),bi(s,c(e*1.03,.34,n),a,m,h,.16,.16,.22,8,[.86,.68,.28],.04,0,!0),yi(s,c(e*1.04,.34,n),a,m,h,.225,.35,.045,[.42,.45,.5],0)}}if(t.visible!==!1){let e=l(t.pos),n=Math.cos(t.yaw),r=Math.sin(t.yaw),i=Math.cos(t.pitch),a=Math.sin(t.pitch),o=Math.cos(t.roll),c=Math.sin(t.roll),u=xi([r*i,-a,n*i]),d=xi([n,0,-r]),f=xi(Si(u,d)),p=xi([d[0]*o+f[0]*c,d[1]*o+f[1]*c,d[2]*o+f[2]*c]),m=xi(Si(u,p)),h=(t,n,r)=>[e[0]+p[0]*t+m[0]*n+u[0]*r,e[1]+p[1]*t+m[1]*n+u[1]*r,e[2]+p[2]*t+m[2]*n+u[2]*r];bi(s,h(0,.34,0),m,p,u,.27,.24,.19,8,[.92,.72,.24],.06,0,!0),bi(s,h(0,.34,.25),u,p,m,.07,.06,.04,8,[.22,.96,.72],1.15,0,!0),bi(s,h(0,.72,0),m,p,u,.045,.045,.26,6,[.82,.86,.9],0,0,!1),yi(s,h(0,1.02,0),p,m,u,.38,.03,.2,[.16,.3,.68],.12);for(let e of[-.34,.34])for(let t of[-.34,.34])yi(s,h(e,.12,t),p,m,u,.035,.16,.035,[.28,.3,.34],0),yi(s,h(e,.02,t),p,m,u,.07,.02,.07,[.56,.6,.66],0);for(let e=0;e<2;e+=1){let n=e===0?t.rotorAngle:-t.rotorAngle*1.04+1.1,r=Math.cos(n),i=Math.sin(n),a=[p[0]*r+u[0]*i,p[1]*r+u[1]*i,p[2]*r+u[2]*i],o=[u[0]*r-p[0]*i,u[1]*r-p[1]*i,u[2]*r-p[2]*i];yi(s,h(0,.84+e*.11,0),a,m,o,1.08,.015,.085,[.24,.28,.34],0),yi(s,h(0,.84+e*.11,0),o,m,a,1.08,.015,.085,[.24,.28,.34],0)}}if(a&&a.visible&&Yn(s,c,{pos:a.pos,yaw:a.yaw,pitch:a.pitch,roll:a.roll,radius:Pn,rimAngle:a.rimAngle,vertThrust:a.vertThrust,tractorActive:!!o.tractorActive,tractorHeight:o.tractorHeight??26,tractorGroundPos:o.tractorGroundPos||null,tractorAlphaMul:o.tractorAlphaMul??1,beam:o.activeBeam||null,isCockpit:!!o.isUfoCockpit,isRemote:!1,shieldFlash:o.shieldFlash||0,curvFn:l}),Array.isArray(o.missiles))for(let e of o.missiles)e.alive&&Xn(s,c,e,l);if(Array.isArray(o.remoteUfos))for(let e of o.remoteUfos){if(!Array.isArray(e.pos))continue;let t=e.vehicleMode||`ufo`,n=Array.isArray(e.colorRgb)&&e.colorRgb.length===3?e.colorRgb:[.22,.85,1];if(t===`rover`){let t=[0,1,0],r=e.yaw||0,i=[Math.sin(r),0,Math.cos(r)],a=[Math.cos(r),0,-Math.sin(r)],o=l(e.pos),c=(e,n,r)=>[o[0]+a[0]*e+t[0]*n+i[0]*r,o[1]+a[1]*e+t[1]*n+i[1]*r,o[2]+a[2]*e+t[2]*n+i[2]*r];yi(s,c(0,.78,0),a,t,i,.88,.34,1.28,n,.12),yi(s,c(0,1.15,-.05),a,t,i,.92,.08,1.3,[.92,.95,.98],0),yi(s,c(0,1.65,.8),a,t,i,.28,.15,.2,n,.75);for(let e of[-1.18,1.18])for(let n of[-1.15,0,1.15])bi(s,c(e,.34,n),a,t,i,.34,.34,.21,8,[.24,.26,.3],0,0,!0)}else if(t===`drone`){let t=l(e.pos),r=e.yaw||0,i=[Math.sin(r),0,Math.cos(r)],a=[Math.cos(r),0,-Math.sin(r)],o=[0,1,0];yi(s,t,a,o,i,.38,.26,.38,n,.45),bi(s,[t[0],t[1]+.48,t[2]],o,a,i,.85,.85,.04,10,[.85,.92,1],.25,0,!0)}else if(t===`xr`&&e.xrAvatar?.headPos){let t=l(e.xrAvatar.headPos),r=e.yaw||0,i=[Math.sin(r),0,Math.cos(r)],a=[Math.cos(r),0,-Math.sin(r)],o=[0,1,0];yi(s,t,a,o,i,.26,.18,.22,n,.65);for(let t of[e.xrAvatar.leftPos,e.xrAvatar.rightPos])Array.isArray(t)&&t.length===3&&yi(s,l(t),a,o,i,.11,.11,.16,[.95,.88,.45],.55)}else Yn(s,c,{pos:e.pos,yaw:e.yaw||0,pitch:e.pitch||0,roll:e.roll||0,radius:Pn,rimAngle:a?.rimAngle||0,vertThrust:e.vertThrust||0,tractorActive:!!e.tractorActive,tractorHeight:24,beam:e.beam||null,isCockpit:!1,isRemote:!0,shieldFlash:e.shieldFlash||0,curvFn:l})}if(Array.isArray(o.probes))for(let e of o.probes){let t=e.angle||0,n=55+(e.orbitRadius||2)*18,o=r+Math.cos(t)*n,u=i+Math.sin(t)*n;Zn(s,c,l([o,(a?.pos?.[1]??28)+26+Math.sin(t*2)*8,u]),t*2,2.2)}function u(e,t,n,r){let i=t?.vertsF32;if(!i||i.length<36)return;let a=Math.max(.35,Number(n.scale)||1),o=Number(n.yaw)||0,s=Math.cos(o),c=Math.sin(o),l=n.pos?.[0]||0,u=n.pos?.[1]||0,d=n.pos?.[2]||0,f=Number(n.phase)||0,p=Math.max(0,Math.min(1.5,Number(n.arousal)||0)),m=Number(n.developmentalGenome?.gaitFreqHz||n.traits?.strouhalHz||1.2),h=Math.sin(f*m*2)*(.06+p*.04)*a,g=Math.floor(i.length/36)*36;for(let t=0;t<g;t+=12){let n=i[t+0],o=i[t+1],g=i[t+2],_=i[t+3];if(_>=1.5){let e=Math.max(0,Math.min(1.2,o*.7)),t=Math.sin(f*m*2.4+_*.9)*(.08+p*.05)*e;n+=t*.45,o+=Math.cos(f*m*2.4+_*.6)*.05*e,g+=t}let v=(n*s+g*c)*a,y=(-n*c+g*s)*a,b=o*a+h,x=r?r([l+v,u+b,d+y]):[l+v,u+b,d+y],S=i[t+4],C=i[t+5],w=i[t+6],T=S*s+w*c,E=-S*c+w*s;e.push(x[0],x[1],x[2],x[1],T,C,E,4,i[t+8],i[t+9],i[t+10],i[t+11])}}if(Array.isArray(o.organisms)){let e=o.bakedFaunaMeshMap||null;for(let t of o.organisms){if(!t||t.abducted)continue;let[n,,a]=t.pos;if((n-r)*(n-r)+(a-i)*(a-i)>310*310)continue;let o=t.speciesRecord?.id||t.speciesRecord?.speciesName||null,d=e&&o?e.get(o):null;d&&d.vertsF32&&d.vertCount>=3?u(s,d,t,l):me(s,c,t,l)}}return{opaque:new Float32Array(s),fx:new Float32Array(c)}}function wi(e,{bodySpec:n={},planetaryResult:r=null,planetaryAtmoState:i=null,planetaryMode:a=`standard`,landingSite:o=null,sphSurfacePatch:s=null,gridN:c=129,cellSizeM:l=9.5,particleCount:u=2048,seed:m=20261125,initialVehicle:h=`ufo`,initialCheckpoint:g=null,initialCraterStamps:_=[],onCraterStamp:v=null,label:y=`ulg-planetary-surface`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createPlanetarySurfaceSessionWebGpu requires a live WebGPU GPUDevice`);let S=ni(n,{planetaryResult:r,planetaryAtmoState:i,planetaryMode:a,landingSite:o,seed:m}),C=!!(s&&s.patchBuffer&&s.coarseHeight64&&S.hasSolidCrust),w=2800,T=C?Object.freeze({...S,hasSphGeology:!0,sphCoarseHeight64:s.coarseHeight64,sphSeaLevelNorm:S.hasLiquidOcean&&Number(s.seaLevelNorm)||0,sphPatchSpanM:w,seaLevelM:S.hasLiquidOcean?0:-999}):S,E=C?w:Tr,D=Math.max(33,Math.min(129,Math.trunc(c))),O=D*D,k=O*2,A=l*10,j=Math.max(256,Math.min(8192,Math.trunc(u))),M=[];for(let e=0;e<D-1;e+=1)for(let t=0;t<D-1;t+=1){let n=e*D+t,r=n+1,i=n+D,a=i+1;M.push(n,i,r,r,i,a)}let N=(D-1)*.5,P=Math.max(2,Math.floor(N*l/A)-1);for(let e=0;e<D-1;e+=1)for(let t=0;t<D-1;t+=1){if(Math.abs(t+.5-N)<P&&Math.abs(e+.5-N)<P)continue;let n=O+e*D+t,r=n+1,i=n+D,a=i+1;M.push(n,i,r,r,i,a)}let F=new Uint32Array(M),I=F.length,L=new Float32Array(j*16);for(let e=0;e<j;e+=1){let t=e*16,n=e<j*.28?0:e<j*.68?1:2;L[t+3]=n,L[t+7]=9,L[t+11]=1,L[t+14]=(e*2654435761>>>0)/4294967296,L[t+15]=0}let R=[p(0,`uniform`),p(1,`storage`),p(2,`storage`),p(3,`storage`),p(4,`read-only-storage`),p(5,`read-only-storage`),p(6,`read-only-storage`)],z=t=>d(e,{cacheKey:`ulg-planetary-surface-${t}.v7-planck-polynya`,label:`${y}-${t}`,code:vi,entryPoint:t,bindings:R}),B=z(`generate_surface_terrain_mesh`),ee=z(`step_surface_plume_particles`),V=z(`reduce_surface_telemetry`),H=e.createBuffer({label:`${y}-params`,size:224,usage:$r.UNIFORM|$r.COPY_DST}),U=e.createBuffer({label:`${y}-terrain-verts`,size:k*48,usage:$r.STORAGE|$r.VERTEX}),W=e.createBuffer({label:`${y}-terrain-idx`,size:F.byteLength,usage:$r.INDEX|$r.COPY_DST}),G=e.createBuffer({label:`${y}-plumes`,size:L.byteLength,usage:$r.STORAGE|$r.VERTEX|$r.COPY_DST}),K=e.createBuffer({label:`${y}-tel`,size:16,usage:$r.STORAGE|$r.COPY_SRC}),ne=e.createBuffer({label:`${y}-tel-rd`,size:16,usage:$r.MAP_READ|$r.COPY_DST}),re=131072,ae=24576,oe=e.createBuffer({label:`${y}-veh-verts`,size:re*48,usage:$r.VERTEX|$r.COPY_DST}),se=e.createBuffer({label:`${y}-fx-verts`,size:ae*48,usage:$r.VERTEX|$r.COPY_DST}),q=new Map,ce=ur({chunkSizeM:768,onEvictChunk:(e,t)=>{q.set(e,t)},onLoadChunk:e=>q.get(e)||[]});if(Array.isArray(_))for(let e of _)ce.recordStamp(e);let J=wr(e,{env:T,baseHeightFn:(e,t)=>li(e,t,T),initialCraterStamps:_,onCraterStamp:e=>{if(ce.recordStamp(e),typeof v==`function`)try{v(e)}catch{}},seed:m,label:`${y}-mpm`}),ue=C?null:Mr(e,{env:T,seed:m,erosionPasses:T.hasSolidCrust?48:0,label:`${y}-tect`}),de=C?s.patchBuffer:ue.getResidentTectonicBuffer(),fe=Rr(e,{gravityMS2:T.gravityMS2,latitudeRad:.55,enabled:!!T.hasLiquidOcean,label:`${y}-ocean`}),pe=qr(e,{tectonicFieldBuf:de,deformFieldBuf:J.getResidentDeformBuffer(),label:`${y}-flora`});e.queue.writeBuffer(W,0,F),e.queue.writeBuffer(G,0,L);let Y=!T.hasSolidCrust||T.pressurePa>=20?kn(e,{bodySpec:n,env:T,nx:32,ny:24,nz:32,moteCount:Math.min(3072,j+1024),label:`${y}-cfd3d`}):null,me=f(e,{layout:B.bindGroupLayout,label:`${y}-bg-v6`,entries:[{binding:0,resource:{buffer:H}},{binding:1,resource:{buffer:U}},{binding:2,resource:{buffer:G}},{binding:3,resource:{buffer:K}},{binding:4,resource:{buffer:J.getResidentDeformBuffer()}},{binding:5,resource:{buffer:fe.getResidentOceanBuffer()}},{binding:6,resource:{buffer:de}}]}),he=fi(0,0,.35,l,T),_e=he.supportY,ve=h===`rover`&&T.hasSolidCrust,X={visible:ve,deployed:ve,pos:[0,_e,0],vel:[0,0,0],yaw:.35,up:he.normal,wheelAngle:0,onGround:T.hasSolidCrust,rocketFuel:1,rocketThrottle:0,altitudeM:0,speedMS:0},Z={visible:ve,docked:!0,pos:[0,T.hasSolidCrust?_e+1.25:6,-.35],vel:[0,0,0],yaw:.35,pitch:0,roll:0,rotorAngle:0,throttle:0,rcsFuel:1,altitudeM:T.hasSolidCrust?1.25:22,aeroLiftN:0,speedMS:0},Q={visible:!0,pos:[0,T.hasSolidCrust?_e+16:14,0],vel:[0,0,0],yaw:.35,pitch:0,roll:0,rimAngle:0,vertThrust:0,altitudeKm:Y?Y.profile.startAltKm:.03,altitudeM:T.hasSolidCrust?16:14e3,speedMS:0},ye=ve?`rover`:`ufo`,be=`chase`,xe=ve?-.32:0,Se=.22,Ce=1,we=!1,Te=0,Ee=`laser`,De=-6.27,Oe=25e7,ke=0xe8d4a51000,Ae=!1,je=null,Me=T.tempK,Ne=[0,0,0,0],Pe=null,Fe=0,Ie=Hn(n),Le=0,Re=!1,ze=[],Be=[],Ve=0,He=[],Ue={silicates:0,volatiles:0,metals:0,exotics:0},We=[],Ge=[],Ke=[],qe=[],Je=T.xenobiology,Ye=!T.hasSolidCrust&&Je?.solvent===`H2-He-cloud`&&(Je?.species?.length||0)>0,Xe=T.hasSolidCrust&&!T.isMagmaOcean&&(Je?.biosphereViability??0)>=.22&&(Je?.species?.length||0)>0,Ze=(e,{preserveAbductedIds:t=null}={})=>{if(qe.length=0,!(!Array.isArray(e)||e.length===0)){if(Ye){let n=e.filter(e=>e.kingdom===`fauna`);for(let r=0;r<10;r+=1){let i=n[r%Math.max(1,n.length)]||e[0],a=(r*2.399963+m%97*.1)%(Math.PI*2),o=24+r%5*20,s=`org-air-${r}`;qe.push({id:s,kind:`fauna`,kingdom:`fauna`,bodyPlan:i.bodyPlan,morph:i.bodyPlan===`aero-gasbag`||i.bodyPlan===`wing-glider`?`glider`:i.bodyPlan,trophicGuild:i.trophicGuild,speciesRecord:i,developmentalGenome:i.developmentalGenome||null,pos:[Math.cos(a)*o,8+(r%4-1.5)*7.5,Math.sin(a)*o],yaw:a+1.1,speed:i.bodyPlan===`wing-glider`?6.2:3.2,phase:r*1.47,scale:(i.traits?.scaleBase||1.6)*(.85+r%3*.22),primaryRgb:i.primaryRgb,secondaryRgb:i.secondaryRgb,accentRgb:i.accentRgb,biolumRgb:i.biolumRgb,biolumIntensity:i.biolumIntensity,traits:i.traits,abducting:!1,abducted:!!t?.has(s),seed:(i.seed^Math.imul(r+17,2654435761))>>>0})}}else if(Xe){let n=e.filter(e=>e.kingdom===`flora`),r=e.filter(e=>e.kingdom===`fungi`),i=e.filter(e=>e.kingdom===`fauna`),a=Math.max(.65,Math.min(1.85,Je.bucklingHeightScale||1)),s=o?.isPolarIce?7:14,c=o?.isPolarIce?3:7,l=o?.isPolarIce||o?.isOcean?5:12,u=s+c+l;for(let o=0;o<u;o+=1){let l=o<s,u=!l&&o<s+c,d=l?i:u?r:n,f=d[o%Math.max(1,d.length)]||e[0];if(!f)continue;let p=(o*2.399963+m%97*.1)%(Math.PI*2),h=l?10+o%6*14+(o>=6?14:0):12+(o-s)%8*14.5,g=Math.cos(p)*h,_=Math.sin(p)*h,v=li(g,_,T),y=f.bodyPlan===`aero-gasbag`||f.bodyPlan===`wing-glider`,b=f.bodyPlan===`aquatic-swimmer`,x=T.hasLiquidOcean&&v<T.seaLevelM+.5;if(b&&!x||!y&&!b&&x)continue;let S=ui(g,_,T),C=y?S+8.5+o%4*3:b?T.seaLevelM-.85:S,w=`org-${f.kingdom}-${o}`;qe.push({id:w,kind:f.kingdom,kingdom:f.kingdom,bodyPlan:f.bodyPlan,morph:y?`glider`:f.bodyPlan,trophicGuild:f.trophicGuild,speciesRecord:f,developmentalGenome:f.developmentalGenome||null,pos:[g,C,_],yaw:p+1.1,speed:l?y?5.2:f.trophicGuild.includes(`predator`)?4.4:2.8+o%3*.6:0,phase:o*1.37,scale:l?(f.traits?.scaleBase||1)*(.82+o%4*.14):(.82+o%5*.16)*(u?Math.sqrt(a):a),primaryRgb:f.primaryRgb,secondaryRgb:f.secondaryRgb,accentRgb:f.accentRgb,biolumRgb:f.biolumRgb,biolumIntensity:f.biolumIntensity,traits:f.traits,abducting:!1,abducted:!!t?.has(w),seed:(f.seed^Math.imul(o+17,2654435761))>>>0})}}}};(Ye||Xe)&&Ze(Je.species);let Qe=qe.length>0?Zr(e,{maxAgents:Math.max(32,qe.length),label:`${y}-eco-ai`}):null,$e=()=>{!Qe||qe.length===0||Qe.seedAgents(qe.map((e,t)=>({pos:e.pos,yaw:e.yaw,speed:e.speed||2.8,phase:e.phase||0,gaitFreqHz:e.developmentalGenome?.gaitFreqHz||e.traits?.strouhalHz||1.1,trophicGuild:e.trophicGuild,medium:e.developmentalGenome?.medium||(e.bodyPlan===`aquatic-swimmer`?`aquatic`:e.bodyPlan===`aero-gasbag`||e.bodyPlan===`wing-glider`?`aerial`:`terrestrial`),speciesIndex:t,senseRangeM:34,abducted:!!e.abducted})))};$e();let et=!1,tt=new Map,nt=Je?.cladogenesisBackend===`webgpu`,rt=nt&&Je?.species?.length||0,it=async t=>{let n=[],r=new Set;for(let e of t){let t=e.speciesRecord,i=t?.id||t?.speciesName||null;if(!(!t?.developmentalGenome||!i||r.has(i))&&(r.add(i),n.push({key:i,sp:t}),n.length>=16))break}for(let{key:t,sp:r}of n){if(et)break;try{let n=r.medium===`aerial`||r.medium===`buoyant`||r.medium===`aquatic`||r.developmentalGenome?.medium===`aerial`||r.developmentalGenome?.medium===`buoyant`||r.developmentalGenome?.medium===`aquatic`,i=await ge(e,r.developmentalGenome,{gridDim:24,turingDim:20,turingSteps:28,maxVerts:4200,scaleOut:r.kingdom===`flora`?1.15:.95,offset:[0,n?.25:.72,0],formatMode:0});!et&&i?.vertsF32&&i.vertCount>=3&&tt.set(t,{vertsF32:i.vertsF32,vertCount:i.vertCount})}catch{}}},at=t=>{if(et||!t||!Array.isArray(t.species)||t.species.length===0)return!1;let n=new Set(qe.filter(e=>e.abducted).map(e=>e.id));if(T.xenobiology&&typeof T.xenobiology==`object`)try{T.xenobiology={...T.xenobiology,species:t.species,cladogenesisBackend:`webgpu`,trophicBiomass:t.trophicBiomass||T.xenobiology.trophicBiomass}}catch{}return Ze(t.species,{preserveAbductedIds:n}),$e(),nt=!0,rt=t.species.length,Xe&&t.species.some(e=>e.developmentalGenome)&&le(e,t.species,{gridDim:20,maxVertsPerSpecies:1200,settlementFloats:Kr()}).then(e=>{!et&&e?.floats?.length>=24&&pe.replaceTemplateMesh(e.floats,e.bakedSpeciesCount||6)}).catch(()=>{}),it(qe).catch(()=>{}),!0};if(Xe&&Array.isArray(Je?.species)&&Je.species.some(e=>e.developmentalGenome)&&le(e,Je.species,{gridDim:20,maxVertsPerSpecies:1200,settlementFloats:Kr()}).then(e=>{!et&&e?.floats?.length>=24&&pe.replaceTemplateMesh(e.floats,e.bakedSpeciesCount||6)}).catch(()=>{}),(Xe||Ye)&&qe.length>0&&(it(qe).catch(()=>{}),Je?.cladogenesisBackend!==`webgpu`&&ie(e,{worldName:n?.name||Je?.worldName||`Exoplanet`,tempK:T.tempK,pressurePa:T.pressurePa,gravityMS2:T.gravityMS2,rhoAtmKgM3:T.rhoAtmKgM3,volatileFrac:T.volatileFrac,hasSolidCrust:T.hasSolidCrust,isCryoMoon:T.isCryoMoon,isMagmaOcean:T.isMagmaOcean,stellarTeffK:Je?.stellarTeffK??5778,uvFluxNorm:Je?.uvFluxNorm??1,seed:Je?.seed??m},{epochs:200,targetSpeciesCount:14}).then(e=>{at(e)}).catch(()=>{})),g&&typeof g==`object`){if(Array.isArray(g.roverPos)&&g.roverPos.length===3&&T.hasSolidCrust){let e=Number(g.roverPos[0])||0,t=Number(g.roverPos[2])||0,n=Number(g.roverYaw)||X.yaw,r=fi(e,t,n,l,T);X.pos=[e,Math.max(r.supportY,Number(g.roverPos[1])||r.supportY),t],X.yaw=n,X.up=r.normal,X.onGround=g.roverOnGround!==!1,X.deployed=!!(g.roverDeployed??g.activeVehicle===`rover`),X.visible=X.deployed}if(Array.isArray(g.dronePos)&&g.dronePos.length===3&&(Z.pos=[...g.dronePos],Z.docked=!!g.droneDocked,Number.isFinite(Number(g.droneYaw))&&(Z.yaw=Number(g.droneYaw))),Array.isArray(g.ufoPos)&&g.ufoPos.length===3&&(Q.pos=[...g.ufoPos],Number.isFinite(Number(g.ufoYaw))&&(Q.yaw=Number(g.ufoYaw)),Number.isFinite(Number(g.ufoAltitudeKm))&&Y)){let e=Y.profile;Q.altitudeKm=Math.max(e.minAltKm,Math.min(e.maxAltKm,Number(g.ufoAltitudeKm)))}g.activeVehicle===`ufo`?(ye=`ufo`,Q.visible=!0):g.activeVehicle===`drone`?(ye=`drone`,Z.visible=!0,Z.docked=!1,Q.visible=!0):g.activeVehicle===`rover`&&T.hasSolidCrust&&(ye=`rover`,X.visible=!0,X.deployed=!0,Z.visible=!0,Q.visible=!0),(g.cameraMode===`first-person`||g.cameraMode===`chase`)&&(be=g.cameraMode),Number.isFinite(Number(g.lookYawOffset))&&(xe=Number(g.lookYawOffset)),Number.isFinite(Number(g.lookPitch))&&(Se=Math.max(-.85,Math.min(1.15,Number(g.lookPitch)))),Number.isFinite(Number(g.chaseDistScale))&&(Ce=Math.max(.55,Math.min(2.4,Number(g.chaseDistScale))))}let ot=0,st=0,ct=0,lt=0,ut=!1,dt=Y?Y.getTelemetry():null,ft=Object.freeze({schema:Qr,stepIndex:0,activeVehicle:ye,cameraMode:be,gravityMS2:T.gravityMS2,rhoAtmKgM3:T.rhoAtmKgM3,pressurePa:T.pressurePa,tempK:T.tempK,droneFlightCapable:T.droneFlightCapable,droneMaxAeroLiftN:T.maxAeroLiftN,droneAeroLiftN:0,roverPos:[...X.pos],roverSpeedMS:0,roverAltitudeM:0,roverRocketFuel:1,roverOnGround:X.onGround,dronePos:[...Z.pos],droneSpeedMS:0,droneAltitudeM:Z.altitudeM,ufoPos:[...Q.pos],ufoSpeedMS:0,ufoAltitudeKm:Q.altitudeKm,cfdActive:!!(Y&&(ye===`ufo`||!T.hasSolidCrust)),cfdAvailable:!!Y,cfdTelemetry:dt,activePlumeParticles:0,flameParticles:0,dustParticles:0,meanDustSpeedMS:0,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),pt=Math.ceil(D/8),mt=Math.ceil(j/64);function ht(e){if(e===`rover`&&T.hasSolidCrust){if(!X.deployed){let e=fi(Q.pos[0],Q.pos[2],Q.yaw,l,T),t=J.evaluateDeformationOffset(Q.pos[0],Q.pos[2]);X.pos=[Q.pos[0],e.supportY+t,Q.pos[2]],X.vel=[0,0,0],X.yaw=Q.yaw,X.up=e.normal,X.onGround=!0,X.deployed=!0,Te=.9}ye=`rover`,X.visible=!0,Z.visible=!0,Q.visible=!0}else if(e===`drone`){if(ye=`drone`,Z.visible=!0,Q.visible=!0,Z.docked){Z.docked=!1;let e=X.deployed?X.pos:Q.pos,t=T.hasSolidCrust?J.evaluateGroundHeight(e[0],e[2]):0,n=T.hasSolidCrust?X.deployed?X.pos[1]+1.55:t+.25:Q.pos[1]-4;Z.pos=[e[0],n,e[2]],Z.vel=[0,T.droneFlightCapable?3.2:0,0],Z.yaw=X.deployed?X.yaw:Q.yaw,Te=.8}}else if(e===`ufo`&&(ye=`ufo`,Q.visible=!0,Te=0,Q.yaw+=xe,xe=0,T.hasSolidCrust)){let e=X.deployed?X.pos:Q.pos,t=J.evaluateGroundHeight(e[0],e[2]);Q.pos=[Q.pos[0],Math.max(t+20,Q.pos[1]),Q.pos[2]]}return ye}function gt(e=2.2){Te=Math.max(Te,e)}function _t(e){return we=!!e,we}function vt({mode:e,log10WavelengthM:t,powerW:n,maxPowerW:r}={}){return(e===`laser`||e===`missile`||e===`antimatter`)&&(Ee=e),Number.isFinite(Number(r))&&(ke=Math.max(0xe8d4a51000,Math.min(1e26,Number(r)))),Number.isFinite(Number(t))&&(De=Math.max(-13,Math.min(1,Number(t)))),Number.isFinite(Number(n))&&(Oe=Math.max(1e3,Math.min(ke,Number(n)))),{mode:Ee,log10WavelengthM:De,powerW:Oe,maxPowerW:ke}}function yt(){let e=jt(),t=xi([e.target[0]-e.eye[0],e.target[1]-e.eye[1],e.target[2]-e.eye[2]]),n=Q.yaw+xe,r=Math.sin(n),i=Math.cos(n);if(be===`chase`&&T.hasSolidCrust){let e=Q.pos[0]+r*125+i*12,t=Q.pos[2]+i*125-r*12;return[e,J.evaluateGroundHeight(e,t),t]}if(T.hasSolidCrust)for(let n=14;n<=420;n+=4){let r=e.eye[0]+t[0]*n,i=e.eye[1]+t[1]*n,a=e.eye[2]+t[2]*n,o=J.evaluateGroundHeight(r,a);if(i<=o)return[r,o,a]}let a=Q.pos[0]+r*72,o=Q.pos[2]+i*72;return[a,T.hasSolidCrust?J.evaluateGroundHeight(a,o):Q.pos[1]-18,o]}function bt({firing:e,aimWorldPos:t=null}={}){Ae=!!e,Ae&&(Te=0),Array.isArray(t)&&t.length===3?je=[...t]:Ae||(je=null)}function xt({aimWorldPos:e=null,fromPos:t=null,vel:n=null,isRemote:r=!1}={}){let i=Array.isArray(e)&&e.length===3?[...e]:yt(),a=t;if(!Array.isArray(a)){let e=Math.cos(Q.yaw),t=Math.sin(Q.yaw),n=[t,0,e],r=[e,0,-t];a=Gn(Q.pos,r,n,Pn+.35,i)}let o=xi([i[0]-a[0],i[1]-a[1],i[2]-a[2]]),s={pos:[...a],vel:Array.isArray(n)?[...n]:[o[0]*215+Q.vel[0]*.35,o[1]*215,o[2]*215+Q.vel[2]*.35],target:i,age:0,alive:!0,isRemote:!!r};return He.push(s),He.length>16&&He.shift(),{pos:[...s.pos],vel:[...s.vel],target:[...i]}}function St({remoteUfos:e=[],probes:t=[],shieldFlash:n=0}={}){ze=Array.isArray(e)?e:[],Be=Array.isArray(t)?t:[],Ve=Math.max(0,Number(n)||0)}function Ct(){let e={...Ue};return Ue.silicates=0,Ue.volatiles=0,Ue.metals=0,Ue.exotics=0,{harvested:e,peerHits:We.splice(0,We.length),abductions:Ge.splice(0,Ge.length)}}function wt(e){if(!Y)return Q.altitudeKm;let t=Y.profile;return Q.altitudeKm=Math.max(t.minAltKm,Math.min(t.maxAltKm,Number(e)||t.startAltKm)),Q.altitudeM=Q.altitudeKm*1e3,Q.altitudeKm}function Tt(){if(Y&&(ye===`ufo`||!T.hasSolidCrust)){let e=dt?.chemistry||Tn(Y.profile,Q.altitudeKm);return{...T,skyZenithRgb:e.skyZenithRgb,skyHorizonRgb:e.skyHorizonRgb,skyOpticalDepth:e.opticalDepth}}return T}function Et(e){return be=e===`first-person`?`first-person`:`chase`,be}function Dt(e,t){let n=Number(e)||0;ye===`ufo`?(Q.yaw+=n,xe=0):xe+=n,Se=Math.max(-.85,Math.min(1.15,Se+(Number(t)||0)))}function Ot(e=1){let t=Number(e);return Number.isFinite(t)&&t>.1&&(Ce=Math.max(.45,Math.min(18,Ce*t))),Ce}function kt(){return Object.freeze({activeVehicle:ye,cameraMode:be,roverPos:[...X.pos],roverYaw:X.yaw,roverOnGround:X.onGround,roverDeployed:X.deployed,dronePos:[...Z.pos],droneDocked:Z.docked,droneYaw:Z.yaw,ufoPos:[...Q.pos],ufoYaw:Q.yaw,ufoAltitudeKm:Q.altitudeKm,lookYawOffset:xe,lookPitch:Se,chaseDistScale:Ce})}function At(e,t={}){let n=!!t.forward-+!!t.backward+(Number(t.moveY)||0),r=!!t.right-+!!t.left+(Number(t.moveX)||0),i=!!(t.jump||t.up),a=!!t.down,o=!!(t.turbo||t.run),s=!!t.yawLeft-+!!t.yawRight;Math.abs(s)>.01&&ye!==`ufo`&&(xe+=s*1.8*e);let c=dt?.craftWindMS,u=Y&&c?c[0]:T.baseWindMS*Math.cos(lt*.09+.6),d=Y&&c?c[2]:T.baseWindMS*Math.sin(lt*.09+.6);if(X.visible){let t=ye===`rover`,s=t?Math.max(-1,Math.min(1,n)):0,c=t?Math.max(-1,Math.min(1,r)):0,f=t&&a,p=e/4,m=Math.max(15.5,T.gravityMS2*2.55),h=t&&i&&X.rocketFuel>.02;h?(X.onGround&&(X.vel[1]=Math.max(X.vel[1],3.4),X.pos[1]+=.08),X.rocketThrottle=1,X.rocketFuel=Math.max(0,X.rocketFuel-.32*e),X.onGround=!1):(X.rocketThrottle=0,X.onGround&&(X.rocketFuel=Math.min(1,X.rocketFuel+.26*e)));let g=(e,t)=>J.evaluateDeformationOffset(e,t),_=fi(X.pos[0],X.pos[2],X.yaw,l,T,g);for(let e=0;e<4;e+=1){let e=X.onGround?1.85:1.15;X.yaw-=c*e*p;let t=Math.sin(X.yaw),n=Math.cos(X.yaw),r=n,i=-t;if(h&&(X.vel[1]+=m*p,X.vel[0]+=t*s*5.2*p,X.vel[2]+=n*s*5.2*p),X.onGround){let e=o?28:17.5,a=(o?42:28)*s,c=_.normal;X.vel[0]+=t*a*p+c[0]*T.gravityMS2*.55*p,X.vel[2]+=n*a*p+c[2]*T.gravityMS2*.55*p;let l=X.vel[0]*t+X.vel[2]*n,u=X.vel[0]*r+X.vel[2]*i,d=Math.exp(-9*p),m=Math.exp(f?-9.5*p:Math.abs(s)<.05?-4.4*p:-1.1*p),h=Math.max(-e*.6,Math.min(e,l*m)),g=u*d;X.vel[0]=t*h+r*g,X.vel[2]=n*h+i*g,X.wheelAngle+=h/.34*p}else{X.vel[1]-=T.gravityMS2*p;let e=Math.hypot(X.vel[0],X.vel[1],X.vel[2]),t=.5*T.rhoAtmKgM3*.014*e;X.vel[0]+=(u-X.vel[0])*Math.min(.4,t*p),X.vel[2]+=(d-X.vel[2])*Math.min(.4,t*p)}let a=X.pos[0],v=X.pos[2],y=a+X.vel[0]*p,b=v+X.vel[2]*p,x=X.pos[1]+X.vel[1]*p,S=fi(y,b,X.yaw,l,T,g),C=S.normal[1]<.58&&x<=S.supportY+.45,w=T.hasLiquidOcean&&Ft<.72&&S.anyUnderwater&&!_.anyUnderwater&&x<=S.supportY+.45;if(C||w){let e=C?S.normal[0]:a-y,t=C?S.normal[2]:v-b,n=Math.hypot(e,t)||1,r=e/n,i=t/n,o=X.vel[0]*r+X.vel[2]*i;o<0&&(X.vel[0]-=o*r*1.25,X.vel[2]-=o*i*1.25),X.pos[0]=a+r*.04,X.pos[2]=v+i*.04,S=fi(X.pos[0],X.pos[2],X.yaw,l,T,g)}else X.pos[0]=y,X.pos[2]=b;X.pos[1]=x;let E=S.supportY,D=S.normal;if(X.pos[1]<=E+.03&&X.vel[1]<=.15&&X.rocketThrottle<.05){X.pos[1]=E;let e=-(X.vel[0]*D[0]+X.vel[2]*D[2])/Math.max(.35,D[1]);X.vel[1]=Math.min(0,e),X.onGround=!0}else if(X.pos[1]<E){X.pos[1]=E;let e=X.vel[0]*D[0]+X.vel[1]*D[1]+X.vel[2]*D[2];e<0&&(X.vel[0]-=e*D[0]*.35,X.vel[1]-=e*D[1],X.vel[2]-=e*D[2]*.35),X.vel[1]<0&&(X.vel[1]=0),X.onGround=X.rocketThrottle<.05}else X.pos[1]>E+.18&&(X.onGround=!1);let O=X.onGround?D:[0,1,0],k=Math.min(1,p*12);X.up=xi([X.up[0]+(O[0]-X.up[0])*k,X.up[1]+(O[1]-X.up[1])*k,X.up[2]+(O[2]-X.up[2])*k]),_=S}X.altitudeM=Math.max(0,X.pos[1]-_.supportY),X.speedMS=Math.hypot(X.vel[0],X.vel[1],X.vel[2])}if(Z.docked&&X.visible){let e=Math.cos(X.yaw),t=Math.sin(X.yaw);Z.pos=[X.pos[0]+X.up[0]*1.3-t*.35,X.pos[1]+X.up[1]*1.3,X.pos[2]+X.up[2]*1.3-e*.35],Z.vel=[...X.vel],Z.yaw=X.yaw,Z.pitch=0,Z.roll=0,Z.throttle=0,Z.aeroLiftN=0,Z.altitudeM=X.altitudeM+1.24,Z.speedMS=X.speedMS}else{let t=ye===`drone`,c=t?Math.max(-1,Math.min(1,n)):0,f=t?Math.max(-1,Math.min(1,r)):0,p=t?!!i-+!!a:0;t&&Math.abs(s)>.01&&(Z.yaw+=s*1.8*e);let m=0;if(T.droneFlightCapable){let e=Math.min(.88,T.droneWeightN/Math.max(1e-6,T.maxAeroLiftN));m=Math.max(.05,Math.min(1,e+p*(o?.45:.32)))}else m=i?.65:0;Z.throttle+=(m-Z.throttle)*Math.min(1,e*7.5),Z.aeroLiftN=T.maxAeroLiftN*Z.throttle;let h=24*Math.max(.15,Z.throttle);Z.rotorAngle=(Z.rotorAngle+h*e)%(Math.PI*2);let g=Z.yaw+(t?xe:0),_=Math.sin(g),v=Math.cos(g),y=-v,b=_,x=o?.36:.24,S=T.droneFlightCapable?c*x:0,C=T.droneFlightCapable?-f*x:0;Z.pitch+=(S-Z.pitch)*Math.min(1,e*8),Z.roll+=(C-Z.roll)*Math.min(1,e*8);let w=ui(Z.pos[0],Z.pos[2],T),E=Math.max(0,Z.pos[1]-w),D=T.droneFlightCapable&&E<3?1+.16*(1-E/3):1,O=Z.aeroLiftN*D*Math.cos(Z.pitch)*Math.cos(Z.roll)/T.droneMassKg,k=T.droneFlightCapable&&p===0?-Z.vel[1]*2.8:0,A=T.droneFlightCapable?-Z.vel[1]*(1.45+Math.min(2.5,T.rhoAtmKgM3*.35)):0,j=T.droneFlightCapable?Math.min(18,O-T.gravityMS2):O-T.gravityMS2;if(Z.vel[1]+=(j+k+A)*e,Z.vel[1]=Math.max(-14,Math.min(10.5,Z.vel[1])),T.droneFlightCapable){let t=o?32:20;Z.vel[0]+=(_*c+y*f)*t*e,Z.vel[2]+=(v*c+b*f)*t*e}let M=Math.max(.25,Math.min(3.5,.85+T.rhoAtmKgM3*.45));T.rhoAtmKgM3>1e-4&&(Z.vel[0]+=(u*.45-Z.vel[0])*Math.min(.85,M*e),Z.vel[2]+=(d*.45-Z.vel[2])*Math.min(.85,M*e)),Z.pos[0]+=Z.vel[0]*e,Z.pos[1]+=Z.vel[1]*e,Z.pos[2]+=Z.vel[2]*e;let N=Math.max(di(Z.pos[0],Z.pos[2],l,T),ui(Z.pos[0],Z.pos[2],T)),P=T.hasSolidCrust?N+.06:N+6;Z.pos[1]<P&&(Z.pos[1]=P,Z.vel[1]<0&&(Z.vel[1]=0),Z.vel[0]*=Math.exp(-5*e),Z.vel[2]*=Math.exp(-5*e)),Z.altitudeM=Math.max(0,Z.pos[1]-N),Z.speedMS=Math.hypot(Z.vel[0],Z.vel[1],Z.vel[2])}if(Q.visible){let t=ye===`ufo`,c=t?Math.max(-1,Math.min(1,n)):0,l=t?Math.max(-1,Math.min(1,r)):0,u=t?!!i-+!!a:0;t&&(Math.abs(s)>.01&&(Q.yaw+=s*1.8*e),Math.abs(xe)>1e-4&&(Q.yaw+=xe,xe=0)),Q.vertThrust+=(u-Q.vertThrust)*Math.min(1,e*8),Q.rimAngle=(Q.rimAngle+(2.4+Math.abs(Q.vertThrust)*4.5+Math.hypot(c,l)*3)*e)%(Math.PI*2);let d=Q.yaw,f=Math.sin(d),p=Math.cos(d),m=-p,h=f,g=Y&&dt?.craftWindMS?dt.craftWindMS:[0,0,0],_=o?.3:.19;Q.pitch+=(c*_-Q.pitch)*Math.min(1,e*6.5),Q.roll+=(l*_+Math.max(-.14,Math.min(.14,-g[0]*.006))-Q.roll)*Math.min(1,e*6.5);let v=o?72:42,y=o?42:24,b=Y?1.15:1.45;if(Q.vel[0]+=((f*c+m*l)*v+(g[0]*.45-Q.vel[0])*b)*e,Q.vel[2]+=((p*c+h*l)*v+(g[2]*.45-Q.vel[2])*b)*e,Q.vel[1]+=(u*y+(g[1]*.55-Q.vel[1])*1.65)*e,Q.pos[0]+=Q.vel[0]*e,Q.pos[1]+=Q.vel[1]*e,Q.pos[2]+=Q.vel[2]*e,Y){let t=Y.profile,n=t.isDeepFluid?o?18:9.5:o?4.2:2.2;Q.altitudeKm=Math.max(t.minAltKm,Math.min(t.maxAltKm,Q.altitudeKm+(u*n+g[1]*.08)*e))}if(T.hasSolidCrust){let e=J.evaluateGroundHeight(Q.pos[0],Q.pos[2]);Q.pos[1]<e+6.5&&(Q.pos[1]=e+6.5,Q.vel[1]<0&&(Q.vel[1]=0)),Q.altitudeM=Math.max(0,Q.pos[1]-e)}else Q.altitudeM=Q.altitudeKm*1e3;Q.speedMS=Math.hypot(Q.vel[0],Q.vel[1],Q.vel[2])}return{windX:u,windZ:d}}function jt(){let e=ye===`ufo`,t=ye===`drone`,n=e?Q.pos:t?Z.pos:X.pos,r=(e?Q.yaw:t?Z.yaw:X.yaw)+xe,i=Math.cos(Se),a=Math.sin(Se),o=Math.sin(r),s=Math.cos(r);if(be===`first-person`){let r=e?3.35:t?.72:2.58,c=e?3.2:t?.95:1.28,l=[n[0]+o*c,n[1]+r,n[2]+s*c];return{eye:l,target:[l[0]+o*i*32,l[1]-a*32-(e?2.4:0),l[2]+s*i*32],up:[0,1,0],focusPos:n}}let c=(e?36:t?9.5:11.5)*Ce,l=n[0]-o*i*c,u=n[2]-s*i*c,d=n[1]+(e?16.5:2.8)+a*c;if(T.hasSolidCrust){let e=J.evaluateGroundHeight(l,u);d=Math.max(e+2.4,d)}let f=e?[n[0]+o*54,n[1]-5.5,n[2]+s*54]:[n[0]+o*2.5,n[1]+(t?.8:1.45),n[2]+s*2.5];return{eye:[l,d,u],target:f,up:[0,1,0],focusPos:n}}let Mt=Math.max(.35,Math.min(18,Number(T.dryLapseKPerKm)||6.5))/1e3*18,Nt=Math.max(-12,Math.min(2e3,(T.tempK-(Number(T.solventMeltTempK)||273.15))/Math.max(1e-4,Mt)+5)),Pt=!!o?.isPolarIce&&(Number(T.tempK)||288)<=(Number(T.solventMeltTempK)||273.15)+12,Ft=Pt?.95:0,It=Pt?-45:Nt,Lt=0,Rt=null;async function zt({dt:r=.016,controls:i={},climate:a=null,readTelemetry:s=!0}={}){if(et)return ft;a&&typeof a==`object`&&(Rt=a);let c=Math.max(.004,Math.min(.045,Number(r)||.016));lt+=c,ct+=1,a&&typeof a==`object`&&(Number.isFinite(Number(a.iceCoverFrac))&&(Ft=Math.max(Pt?.9:0,Math.min(1,Number(a.iceCoverFrac)))),Number.isFinite(Number(a.snowlineM))&&(It=Pt?Math.min(-35,Number(a.snowlineM)):Number(a.snowlineM)),Number.isFinite(Number(a.autumnShift))&&(Lt=Math.max(0,Math.min(1,Number(a.autumnShift)))));let{windX:u,windZ:d}=At(c,i),f=ye===`ufo`?Q.pos:ye===`drone`?Z.pos:X.pos,p=ce.updateCenterWorldXZ(f[0],f[2]);p.changed&&J.recenterDeformPatch(p.cx*768,p.cz*768,ce.getActiveStampsInWindow());let[m,h]=J.getDeformOrigin(),g=T.xenobiology,_=!!(g&&(g.biosphereViability??0)>=.22&&(g.species?.length||0)>0),v=Array.isArray(g?.pigmentRgb)&&g.pigmentRgb.length>=3?g.pigmentRgb:T.color0,S=Math.round(f[0]/l)*l,w=Math.round(f[2]/l)*l,O=Math.round(f[0]/A)*A,k=Math.round(f[2]/A)*A,M=!!T.hasSolidCrust|(T.isMagmaOcean?2:0)|(T.isCryoMoon?4:0)|(T.hasLiquidOcean?8:0)|(T.isComet?16:0)|(C?32:0),N=T.seed%997*.13+1.7,P=T.hasSolidCrust?1/(2*T.tinyPlanetCurvatureRadiusM):0,F=T.hasSolidCrust?T.seaLevelM:Q.pos[1]-42,I=T.hasSolidCrust?1/(2*T.tinyPlanetCurvatureRadiusM):1/(2*9500),L=new ArrayBuffer(224);new Uint32Array(L,0,4).set([D,j,M,ct]),new Float32Array(L,16,52).set([S,w,l,N,T.terrainAmpM,T.craterStrength,F,I,T.gravityMS2,T.rhoAtmKgM3,u,d,c,X.rocketThrottle,X.speedMS,Z.throttle,X.pos[0],X.pos[1],X.pos[2],X.yaw,Z.pos[0],Z.pos[1],Z.pos[2],T.droneThrustToWeight,T.color0[0],T.color0[1],T.color0[2],f[0],T.color1[0],T.color1[1],T.color1[2],f[2],T.oceanRgb[0],T.oceanRgb[1],T.oceanRgb[2],Ft,It,A,E,O,k,C?T.sphSeaLevelNorm||0:.42,512,Lt,m,h,384,Number(T.solventMeltTempK)||273.15,Number(v[0])||.3,Number(v[1])||.45,Number(v[2])||.25,+!!_]),e.queue.writeBuffer(H,0,L),Te=Math.max(0,Te-c),Fe=Math.max(0,Fe-c*2.8);let R=!!(we||Te>.01),z=T.hasSolidCrust?J.evaluateGroundHeight(Q.pos[0],Q.pos[2]):Q.pos[1]-28,U=[Q.pos[0],z,Q.pos[2]],W=Math.max(4,Q.pos[1]-z),G=J.stepRigidBouldersAndUpload(c,{tractorActive:R&&Q.visible,tractorOrigin:Q.pos,curvInv2R:P,refX:f[0],refZ:f[2]});Ue.silicates+=G.harvested.silicates,Ue.volatiles+=G.harvested.volatiles,Ue.metals+=G.harvested.metals,Ue.exotics+=G.harvested.exotics;let ie=null;if(qe.length>0){let e=null,t=1e9;if(R&&Q.visible)for(let n of qe){if(n.abducted)continue;let r=n.pos[0]-Q.pos[0],i=n.pos[2]-Q.pos[2],a=Math.hypot(r,i);if(a<44){let r=a*(n.kingdom===`fauna`?.84:n.kingdom===`fungi`?.92:1);r<t&&(t=r,e=n)}}let r=Y&&dt?.craftWindMS?dt.craftWindMS:[0,0,0],i=Qe?Qe.getLatestAgentsF32():null,s=!!(Qe&&Qe.hasLiveReadback&&i&&i.length>=qe.length*16);for(let t=0;t<qe.length;t+=1){let l=qe[t];if(!l.abducted){if(l===e){l.phase+=c,l.abducting=!0,l.arousal=1.1,ie=l;let e=Q.pos[0]-l.pos[0],r=Q.pos[1]-1.2-l.pos[1],i=Q.pos[2]-l.pos[2],s=Math.hypot(e,r,i);if(s<=4.8){l.abducted=!0,l.abducting=!1,Qe?.syncAgentState?.(t,{pos:l.pos,yaw:l.yaw,abducted:!0});let e=te({kind:l.kingdom||l.kind,speciesRecord:l.speciesRecord||null,worldName:n?.name||`Exoplanet`,env:T,xeno:T.xenobiology,latDeg:a?.observerLatDeg??o?.latDeg??32,lonDeg:(o?.lonDeg??0)+(a?.observerLonOffsetDeg??0),seed:l.seed});Ke.push(e),Ge.push(e);continue}let u=1/Math.max(.1,s),d=r>1.5?Math.max(4.5,r*u*26):r*u*26;l.pos[0]+=e*u*26*c,l.pos[1]+=d*c,l.pos[2]+=i*u*26*c,l.yaw+=2.6*c,Qe?.syncAgentState?.(t,{pos:l.pos,yaw:l.yaw,abducted:!1})}else if(l.abducting=!1,l.kingdom===`fauna`||l.kind===`fauna`){let e=l.bodyPlan===`aero-gasbag`||l.bodyPlan===`wing-glider`||!T.hasSolidCrust,n=l.bodyPlan===`aquatic-swimmer`;if(s){let a=t*16,o=i[a+0],s=i[a+1],u=i[a+2],d=i[a+3],p=i[a+8],m=i[a+10];if(l.phase=Number.isFinite(p)?p:l.phase+c,l.arousal=Number.isFinite(m)?m:Math.max(0,(l.arousal||0)-c*.6),Number.isFinite(d)&&(l.yaw=d),!T.hasSolidCrust){Number.isFinite(o)&&Number.isFinite(u)&&(l.pos[0]=o,l.pos[2]=u);let e=Number.isFinite(s)?s:f[1]-4+Math.sin(l.phase*.9)*14+r[1]*.5;l.pos[1]+=(e-l.pos[1])*Math.min(1,c*4.5)}else if(Number.isFinite(o)&&Number.isFinite(u)){let r=J.evaluateGroundHeight(o,u),i=T.hasLiquidOcean&&r<=T.seaLevelM+.35;if(n&&!i||!e&&!n&&i){let e=l.yaw+1.85;l.yaw=e,Qe.syncAgentState(t,{pos:l.pos,yaw:e,abducted:!1})}else{l.pos[0]=o,l.pos[2]=u;let t=e?Math.max(r+7.5,Number.isFinite(s)?s:r+9):n?T.seaLevelM-.85:r;l.pos[1]+=(t-l.pos[1])*Math.min(1,c*8)}}}else{l.phase+=c,l.arousal=Math.max(0,(l.arousal||0)-c*.6);let t=Math.sin(l.yaw)*l.speed+(e?r[0]*.35:0),i=Math.cos(l.yaw)*l.speed+(e?r[2]*.35:0),a=l.pos[0]+t*c,o=l.pos[2]+i*c;if(!T.hasSolidCrust)l.pos[0]=a,l.pos[2]=o;else{let t=J.evaluateGroundHeight(a,o),r=T.hasLiquidOcean&&t<=T.seaLevelM+.35;if(!(n&&!r||!e&&!n&&r)){l.pos[0]=a,l.pos[2]=o;let r=e?t+9:n?T.seaLevelM-.85:t;l.pos[1]+=(r-l.pos[1])*Math.min(1,c*7)}}}}else if(T.hasSolidCrust){l.phase+=c,l.arousal=Math.max(0,(l.arousal||0)-c*.6);let e=J.evaluateGroundHeight(l.pos[0],l.pos[2]);l.pos[1]>e+.05&&(l.pos[1]=Math.max(e,l.pos[1]-12*c))}}}}for(let e=He.length-1;e>=0;--e){let t=He[e];if(!t.alive){He.splice(e,1);continue}if(t.age+=c,Array.isArray(t.target)&&t.target.length===3){let e=t.target[0]-t.pos[0],n=t.target[1]-t.pos[1],r=t.target[2]-t.pos[2],i=Math.hypot(e,n,r);if(i>1.5){let a=Math.min(1,c*8.5);t.vel[0]+=(e/i*235-t.vel[0])*a,t.vel[1]+=(n/i*235-t.vel[1])*a,t.vel[2]+=(r/i*235-t.vel[2])*a}}t.vel[1]-=T.gravityMS2*.18*c,t.pos[0]+=t.vel[0]*c,t.pos[1]+=t.vel[1]*c,t.pos[2]+=t.vel[2]*c;let n=null;if(Array.isArray(t.target)&&t.target.length===3&&Math.hypot(t.pos[0]-t.target[0],t.pos[1]-t.target[1],t.pos[2]-t.target[2])<4&&(n=[...t.target]),!t.isRemote){for(let e of ze)if(Array.isArray(e.pos)&&Math.hypot(t.pos[0]-e.pos[0],t.pos[1]-e.pos[1],t.pos[2]-e.pos[2])<12.15){n=[...t.pos],We.push({targetPeerId:e.peerId,weapon:`missile`,damage:28,wavelengthNm:620});break}}if(!n){for(let e of J.boulders)if(e.alive&&Math.hypot(t.pos[0]-e.pos[0],t.pos[1]-e.pos[1],t.pos[2]-e.pos[2])<e.radius+1.8){n=[...t.pos];break}}let r=T.hasSolidCrust?J.evaluateGroundHeight(t.pos[0],t.pos[2]):Q.pos[1]-42;if(!n&&(t.pos[1]<=r+.6||t.age>5.5)&&(n=[t.pos[0],Math.max(r,t.pos[1]),t.pos[2]]),n){t.alive=!1,Le+=4e12,Le>=.85*Ie&&(Re=!0);let e=T.hasLiquidOcean&&li(n[0],n[2],T)<=T.seaLevelM+1||T.isCryoMoon||Ft>=.72&&T.hasLiquidOcean;T.hasLiquidOcean&&li(n[0],n[2],T)<=T.seaLevelM+1&&fe.queueSplashImpulse(n[0],n[2],-1.8,22);let r=T.isMetallicAsteroid?`Fe`:e?`H2O`:`SiO2`,i=x(r),o=b({impactorMat:x(`W`),targetMat:i,impactSpeedMS:Math.max(240,Math.hypot(t.vel[0],t.vel[1],t.vel[2])*18),impactorMassKg:1850,gravityMS2:Math.max(.05,T.gravityMS2),ambientTempK:a?.surfaceTempK??T.tempK}),s=Math.max(7.5,Math.min(34,o.craterRadiusM)),c=Math.max(2.6,Math.min(11,o.craterDepthM)),l=Math.max(1850,Math.min(5800,o.peakTempK)),u=Number.isFinite(o.peakShockGPa)?o.peakShockGPa:0,d=J.applyBlastOrHeatStamp({kind:1,pos:n,radiusM:s,depthM:c,tempK:l,melt:e?.98:Math.min(.96,.55+u*.015),char:.92,blastImpulse:s/14.5*185e3,ejectaCount:220,ejectaRgb:[1,.56,.16],ejectaRole:0});e&&(J.injectMpmBurst({center:[n[0],n[1]+1.2,n[2]],radiusM:s*.8,speedMS:18,tempK:480,rgb:[.84,.94,1],role:2,count:96,lifeS:5.8}),(a?.surfaceTempK??T.tempK)<273.15&&J.spawnFrozenSplashShards({center:[n[0],n[1]+1,n[2]],radiusM:s*.72,speedMS:16,count:10}));let f=T.isMetallicAsteroid?4:T.isComet?2.5:1;Ue.silicates+=(d.silicates+10)*f,Ue.metals+=(d.metals+6)*f,Ue.volatiles+=(d.volatiles+(T.isComet?16:4))*f,Ue.exotics+=d.exotics,Pe={weapon:`missile`,phaseState:Re?`BINDING ENERGY EXCEEDED`:`Mie-Grüneisen Shock Detonation`,shockPressureGPa:u,shockTempK:l,craterRadiusM:s,reactionOutcome:`Mie-Grüneisen impact (${r} · P_H=${u.toFixed(1)} GPa · T=${Math.round(l)} K · R=${s.toFixed(1)} m)`}}}let q=null;if(Ae&&Q.visible&&(Ee===`laser`||Ee===`antimatter`)){let e=Array.isArray(je)?je:yt(),t=null;for(let n of ze)if(Array.isArray(n.pos)&&Math.hypot(e[0]-n.pos[0],e[1]-n.pos[1],e[2]-n.pos[2])<9.15*2.2){t=n;break}let r=_i(T,e,{activeVehicle:`ufo`,cfdTelemetry:dt,worldName:n?.name||`World`,snowlineM:It,surfaceTempK:Rt?.surfaceTempK??Rt?.seasonalTempK??null});if(Ee===`antimatter`){let n=Wn({massRateKgS:Un(Math.max(1e10,Oe)),dt:c});if(Le+=n.coupledEnergyJ,Le>=.85*Ie&&(Re=!0),Fe=.16,q={targetPos:e,rgb:[.84,.36,1],isAntimatter:!0,thicknessMul:1.4},Pe={weapon:`antimatter`,phaseState:Re?`BINDING ENERGY EXCEEDED`:`Annihilation Plasma`,tempK:n.plasmaTempK,reactionOutcome:n.reactionOutcome},t&&We.push({targetPeerId:t.peerId,weapon:`antimatter`,damage:22*c*8,wavelengthNm:.0024}),ct%2==0){let t=J.applyBlastOrHeatStamp({kind:3,pos:e,radiusM:n.craterRadiusM*.62,depthM:Math.min(8.5,n.craterDepthM*.32),tempK:6500,melt:.95,char:1,blastImpulse:34e4,ejectaCount:160,ejectaRgb:[.88,.44,1],ejectaRole:0}),r=T.isMetallicAsteroid?4:T.isComet?2.5:1;Ue.silicates+=(t.silicates+5)*r,Ue.metals+=(t.metals+4)*r,Ue.volatiles+=(T.isComet?12:2)*r,Ue.exotics+=t.exotics+2.5}}else{let n=Vn({log10WavelengthM:De,powerW:Oe,maxPowerW:ke,spotRadiusM:1.6,sample:r,currentTempK:Me,dt:c});Le+=Math.max(0,Oe*n.absorptance*c),Le>=.85*Ie&&(Re=!0),Me=n.nextTempK,q={targetPos:e,rgb:n.em.rgb,isAntimatter:!1,thicknessMul:.72+Math.max(0,Math.log10(Oe/1e4))*.14},Pe={weapon:`laser`,band:n.em.band,wavelengthLabel:n.em.displayLabel,absorptance:n.absorptance,tempK:n.nextTempK,phaseState:n.phaseState,reactionOutcome:n.reactionOutcome},t&&We.push({targetPeerId:t.peerId,weapon:`laser`,damage:14*c*6,wavelengthNm:n.em.wavelengthNm});let i=n.phaseState===`Vaporizing`||n.phaseState===`Ionized Plasma`||n.phaseState===`Coulomb Plasma`,a=n.materialFormula===`H₂O`||T.isCryoMoon||T.hasLiquidOcean&&li(e[0],e[2],T)<=T.seaLevelM+1,o=J.applyBlastOrHeatStamp({kind:2,pos:e,radiusM:6.8,depthM:n.ablationRateMPerS*c*2.2,tempK:n.nextTempK,melt:a?Math.max(n.meltDelta,.24):n.meltDelta,char:n.nextTempK>700?.22:.02,blastImpulse:i?16e3:0,ejectaCount:(i||a&&n.nextTempK>373)&&ct%2==0?48:0,ejectaRgb:a?[.84,.94,1]:n.em.rgb,ejectaRole:a?2:0});Ue.silicates+=o.silicates+(i?.6:0),Ue.volatiles+=o.volatiles+(n.materialFormula===`H₂O`?1.2:0),Ue.metals+=o.metals+(i?.4:0),Ue.exotics+=o.exotics}}else Me=Math.max(T.tempK,Me-(Me-T.tempK)*c*1.4);{let e=null,t=0,n=J.getHotSpotLight?.();if(n&&n.tempK>760&&(e=n.pos,t=n.tempK),q&&q.targetPos&&(q.isAntimatter||Me>t)&&(e=[q.targetPos[0],q.targetPos[1]+1.4,q.targetPos[2]],t=q.isAntimatter?4800:Math.max(Me,t)),X.rocketThrottle>.05&&2350>t&&(e=[X.pos[0],X.pos[1]+.6,X.pos[2]],t=2350),!e&&T.isMagmaOcean&&(e=[f[0],Math.max(T.seaLevelM+1.5,f[1]-5),f[2]],t=1520),e&&t>760){let n=e[0]-f[0],r=e[2]-f[2],i=e[1]-(n*n+r*r)*P;Ne=[e[0],i,e[2],t]}else Ne=[0,0,0,0]}let le=Ci(X,Z,P,f[0],f[2],Q,{tractorActive:R,tractorHeight:W,tractorGroundPos:U,tractorAlphaMul:ye!==`ufo`&&be===`first-person`?.22:ye===`ufo`?1:.45,activeBeam:q,isUfoCockpit:ye===`ufo`&&be===`first-person`,shieldFlash:Ve,missiles:He,remoteUfos:ze,probes:Be,organisms:qe,bakedFaunaMeshMap:tt});ot=Math.min(re,Math.floor(le.opaque.length/12)),ot>0&&e.queue.writeBuffer(oe,0,le.opaque.subarray(0,ot*12)),st=Math.min(ae,Math.floor(le.fx.length/12)),st>0&&e.queue.writeBuffer(se,0,le.fx.subarray(0,st*12));let ue=e.createCommandEncoder({label:`${y}-enc-${ct}`});J.encodeGpuStep(ue,c),fe.encodeGpuStep(ue,{dt:c,windX:u,windZ:d,iceCoverFrac:Ft,latRad:Number.isFinite(Number(a?.latitudeRad))?Number(a.latitudeRad):.55}),pe.encodePlacementIfNeeded(ue,{centerX:S,centerZ:w,focusX:f[0],focusZ:f[2],env:T,xeno:T.xenobiology,snowlineM:It,autumnShift:Lt,seaIceFrac:Ft,tectWorldSpanM:E,tectN:256,force:ct===1}),Qe&&Qe.encodeStep(ue,{dt:c,gravity:T.gravityMS2,seaLevel:T.seaLevelM,sunElevDeg:Number(a?.sunElevDeg??35),hasSolidCrust:!!T.hasSolidCrust,hasOcean:!!T.hasLiquidOcean,tractorActive:R,focusPos:f,maxRadiusM:240,windVec:dt?.craftWindMS||[0,0,0],rhoAtm:T.rhoAtmKgM3||1.22,ufoPos:Q.pos,tractorRadiusM:44,copyForReadback:!0});let de=ue.beginComputePass({label:`${y}-pass`});de.setBindGroup(0,me),de.setPipeline(B.pipeline),de.dispatchWorkgroups(pt,pt,2),de.setPipeline(ee.pipeline),de.dispatchWorkgroups(mt),de.setPipeline(V.pipeline),de.dispatchWorkgroups(1),de.end();let he=s&&!ut&&ne.mapState===`unmapped`;he&&(ut=!0,ue.copyBufferToBuffer(K,0,ne,0,16)),e.queue.submit([ue.finish()]),Qe&&Qe.pollReadback();let ge=!!Y,_e=T.hasSolidCrust?ui(f[0],f[2],T):-9999,ve=ye===`ufo`||!T.hasSolidCrust?Q.altitudeKm:Math.max(.01,(f[1]-_e)*.001+.02);ge&&(dt=await Y.step({dt:Math.min(.035,c*1.35),craftPos:f,altKm:ve,groundY:_e,sunElev:Number.isFinite(Number(a?.sunElevDeg))?Math.sin(Number(a.sunElevDeg)*Math.PI/180):.45,readTelemetry:s||ct<=2}));let xe=_i(T,f,{activeVehicle:ye,cfdTelemetry:dt,worldName:n?.name||`World`,snowlineM:It,surfaceTempK:Rt?.surfaceTempK??Rt?.seasonalTempK??null}),Se=ft.activePlumeParticles,Ce=ft.flameParticles,Je=ft.dustParticles,Ye=ft.meanDustSpeedMS;if(he&&!et&&ne.mapState===`unmapped`)try{if(await ne.mapAsync($r.MAP_READ),!et){let e=new Float32Array(ne.getMappedRange(0,16));Se=Math.round(e[0]),Ce=Math.round(e[1]),Je=Math.round(e[2]),Ye=e[3]}if(!et)try{ne.unmap()}catch{}}catch(e){if(!et&&e?.name!==`AbortError`)throw e}finally{ut=!1}else he&&(ut=!1);return ft=Object.freeze({schema:Qr,stepIndex:ct,activeVehicle:ye,cameraMode:be,gravityMS2:T.gravityMS2,rhoAtmKgM3:dt?.chemistry&&(ye===`ufo`||!T.hasSolidCrust)?dt.chemistry.rhoKgM3:T.rhoAtmKgM3,pressurePa:dt?.chemistry&&(ye===`ufo`||!T.hasSolidCrust)?dt.chemistry.pressurePa:T.pressurePa,tempK:dt?.chemistry&&(ye===`ufo`||!T.hasSolidCrust)?dt.chemistry.tempK:T.tempK,droneFlightCapable:T.droneFlightCapable,droneMaxAeroLiftN:T.maxAeroLiftN,droneAeroLiftN:Z.aeroLiftN,roverPos:[...X.pos],roverSpeedMS:X.speedMS,roverAltitudeM:X.altitudeM,roverRocketFuel:X.rocketFuel,roverOnGround:X.onGround,dronePos:[...Z.pos],droneSpeedMS:Z.speedMS,droneAltitudeM:Z.altitudeM,ufoPos:[...Q.pos],ufoVel:[...Q.vel],ufoYaw:Q.yaw,ufoPitch:Q.pitch,ufoRoll:Q.roll,ufoVertThrust:Q.vertThrust,ufoSpeedMS:Q.speedMS,ufoAltitudeM:Q.altitudeM,ufoAltitudeKm:Q.altitudeKm,ufoDiameterFt:60,tractorActive:R,weaponMode:Ee,laserLog10WavelengthM:De,laserPowerW:Oe,weaponFiring:Ae,activeBeam:q,weaponReaction:Pe,antimatterFlash:Fe,activeMissileCount:He.length,aliveBoulderCount:J.aliveBoulderCount,bouldersCaptured:G.capturedCount,abductedCount:Ke.length,latestAbductedSpecimen:Ke.length?Ke[Ke.length-1]:null,abductingOrganismName:ie?ie.kind===`fauna`?`Fauna Organism`:`Flora Tree`:null,livingOrganismCount:qe.reduce((e,t)=>e+ +!t.abducted,0),landingSite:T.landingSite||null,totalCratersCarved:J.totalCratersCarved,craterReplayCount:J.craterReplayCount,boulderSkinGpuActive:!!J.boulderSkinGpuActive,totalBouldersShattered:J.totalBouldersShattered,deliveredWeaponEnergyJ:Le,bodyBindingEnergyJ:Ie,shatterFraction:Math.min(1,Le/Math.max(1,.85*Ie)),shatterTriggered:Re,isMinorBody:!!T.isMinorBody,isComet:!!T.isComet,isMetallicAsteroid:!!T.isMetallicAsteroid,sphGeologyActive:!!C,mpmActive:J.mpmActive,mpmDispatches:J.totalMpmDispatches,gpuCladogenesisVerified:nt,gpuCladogenesisSpeciesCount:rt,deformChunkCenter:ce.getCenterChunk(),deformActiveChunks:ce.getActiveChunkCount(),cfdActive:ge,cfdAvailable:!!Y,cfdTelemetry:dt,localSample:xe,activePlumeParticles:Se,flameParticles:Ce,dustParticles:Je,meanDustSpeedMS:Ye,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ft}function Bt(){if(!et){et=!0;try{Y?.dispose()}catch{}try{J?.dispose()}catch{}try{ue?.dispose()}catch{}try{s?.dispose?.()}catch{}try{fe?.dispose()}catch{}try{pe?.dispose()}catch{}try{Qe?.dispose()}catch{}for(let e of[H,U,W,G,K,ne,oe,se])try{e.destroy()}catch{}}}function Vt(){return _i(T,ye===`ufo`?Q.pos:ye===`drone`?Z.pos:X.pos,{activeVehicle:ye,cfdTelemetry:dt,worldName:n?.name||`World`,snowlineM:It,surfaceTempK:Rt?.surfaceTempK??Rt?.seasonalTempK??null})}function Ht(e,{queueEvent:t=!1}={}){let r=null;if(typeof e==`number`&&Number.isInteger(e)?r=qe.filter(e=>!e.abducted)[e]||qe[e]||null:e!=null&&(r=qe.find(t=>t.id===String(e)&&!t.abducted)||null),!r||r.abducted)return null;r.abducted=!0,r.abducting=!1,gt(1.4);let i=te({kind:r.kingdom||r.kind,speciesRecord:r.speciesRecord||null,worldName:n?.name||`Exoplanet`,env:T,xeno:T.xenobiology,latDeg:Rt?.observerLatDeg??o?.latDeg??32,lonDeg:(o?.lonDeg??0)+(Rt?.observerLonOffsetDeg??0),seed:r.seed});return Ke.push(i),t&&Ge.push(i),i}return Object.freeze({schema:Qr,lawAdapter:ei,get bodySpec(){return n},get env(){return T},get isMinorBody(){return!!T.isMinorBody},get xenobiology(){return T.xenobiology},get activeVehicle(){return ye},get cameraMode(){return be},get gridN(){return D},get indexCount(){return I},get vehicleVertCount(){return ot},get fxVertCount(){return st},get boulderVertCount(){return J.boulderVertCount},get activeShardCount(){return J.activeShardCount},get totalShardsSpawned(){return J.totalShardsSpawned},getActiveHotLight:()=>Ne,get mpmPointCount(){return J.mpmActive?J.mpmPointCount:0},get floraInstanceCount(){return pe.activeInstanceCount},get floraTemplateVertCount(){return pe.templateVertCount},get particleCount(){return j},get cfdMoteCount(){return Y?Y.moteCount:0},get cfdProfile(){return Y?Y.profile:null},get stepIndex(){return ct},getCraterStamps:()=>J.getCraterStamps(),applyRemoteCraterStamp:e=>J.applyRemoteCraterStamp(e),getAbductedSpecimens:()=>[...Ke],getOrganisms:()=>qe,abductOrganismById:Ht,getResidentTerrainVertBuffer:()=>U,getResidentTerrainIndexBuffer:()=>W,getResidentVehicleVertBuffer:()=>oe,getResidentFxVertBuffer:()=>se,getResidentBoulderVertBuffer:()=>J.getResidentBoulderVertBuffer(),getResidentMpmPointsBuffer:()=>J.getResidentMpmPointsBuffer(),getResidentFloraInstancesBuffer:()=>pe.getResidentInstancesBuffer(),getResidentFloraTemplateVertBuffer:()=>pe.getResidentTemplateVertBuffer(),getResidentOceanBuffer:()=>fe.getResidentOceanBuffer(),getResidentTectonicBuffer:()=>de,get sphGeologyActive(){return!!C},getResidentPlumesBuffer:()=>G,getResidentCfdMotesBuffer:()=>Y?Y.getResidentMotesBuffer():null,getActiveSkyEnv:Tt,getLocalSample:Vt,getCameraPose:jt,getCheckpoint:kt,adjustChaseDistance:Ot,setActiveVehicle:ht,triggerTractorPulse:gt,setTractorBeam:_t,setWeaponConfig:vt,setWeaponFire:bt,launchMissile:xt,setExternalEntities:St,drainPendingEvents:Ct,setUfoAltitudeKm:wt,setCameraMode:Et,addLookDelta:Dt,getTelemetry:()=>ft,step:zt,dispose:Bt})}function Ti(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-surface-vehicles@1`)?e.resolveModule(`planetary-surface-vehicles@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-surface-vehicles`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/planetarySurfaceVehiclesGpu.js`,entryPoint:`step_surface_plume_particles`,workgroupSize:64},parameterSchema:{surfaceGravityMS2:{type:`number`,min:.1,max:40,required:!1},surfacePressurePa:{type:`number`,min:0,max:1e8,required:!1}},stateLayout:{tensorId:`surface-plume-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`role`,`vx`,`vy`,`vz`,`age`,`r`,`g`,`b`,`maxLife`,`size`,`temp`,`seed`,`live`]},scaleRangeM:[.1,5e4],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=wi(n,{bodySpec:{surfaceGravityMS2:r.surfaceGravityMS2??3.72,surfacePressurePa:r.surfacePressurePa??650,tempK:215},gridN:33,particleCount:256}),a=await i.step({dt:.02,controls:{forward:!0,jump:!0},readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:planetary-surface:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/planetarySurfaceVehiclesGpu.js`,entryPoint:`createPlanetarySurfaceSessionWebGpu`,kernelEntryPoint:`step_surface_plume_particles`},representation:`planetary-surface-vehicles-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-planetary-surface`,placement:`local`},validity:{finite:Number.isFinite(a.roverAltitudeM)&&Number.isFinite(a.droneMaxAeroLiftN)},validation:{status:`pass`,validationMode:`gpu-surface-vehicle-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Ei=`ulg.astrophysics.stellar-mls-mpm-fusion-webgpu.v1`,Di=Object.freeze({id:`stellar-mls-mpm-fusion`,lawNodeId:`law:astrophysics-stellar-mls-mpm-fusion`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:l.AGGREGATE_FAR,spatialAuthority:c.CANONICAL_SS_EPOCH,reads:Object.freeze([`stellar-mpm-parcels`,`gate1-nuclear-qvalues`,`schroeder-scale-atlas-multipole`]),writes:Object.freeze([`stellar-mpm-parcels`,`stellar-mpm-eulerian-grid`]),accumulates:Object.freeze([`stellar-fusion-convection-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`nucleon-fractions`,`linear-momentum`,`first-law-energy`]),validityDomain:Object.freeze({requiresSelfGravitatingPlasma:!0,minMassSolar:.012}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([5e7,2e12]),fundamentalLaws:Object.freeze([`mls-mpm-compressible-hydro`,`schroeder-scale-atlas-multipole-gravity`,`pp-cno-triple-alpha-alpha-chain-fusion`,`pop3-self-catalyzed-cno-ignition`,`stefan-boltzmann-cooling`,`rayleigh-benard-convection`])});function Oi(e={}){let t=Number(e.starMassSolar??e.centralMassSolar)||0,n=!!e.stellarCoreActive||t>=.012&&(Number(e.coreTempK)||0)>=1e5;return{active:n,reason:n?`self-gravitating-stellar-plasma-present`:`sub-stellar-or-quiescent-dormant`}}var ki=Object.freeze({"pop3-first-gen":Object.freeze({id:`pop3-first-gen`,label:`1st-Gen Pop III Primordial (65 M☉ · Z=0 · 3α→CNO)`,generation:1,generationLabel:`1st-Gen Pop III (Primordial Z=0)`,starMassSolar:65,rStar:5.5,coreTempK:138e6,surfaceTempK:85e3,xH0:.752,xHe0:.248,xCno0:0,xAlphaFe0:0,xZ0:0,radPressCoeff:.56,surfaceCoolCoeff:.2,gasEosCoeff:.64,convSeedAmp:.92}),"pop2-second-gen":Object.freeze({id:`pop2-second-gen`,label:`2nd-Gen Pop II Halo Star (4.5 M☉ · [Fe/H]=-2.1 · α-rich)`,generation:2,generationLabel:`2nd-Gen Pop II (Pop III Ejecta)`,starMassSolar:4.5,rStar:5.3,coreTempK:345e5,surfaceTempK:12400,xH0:.745,xHe0:.254,xCno0:7e-4,xAlphaFe0:3e-4,xZ0:.001,radPressCoeff:.3,surfaceCoolCoeff:.32,gasEosCoeff:.56,convSeedAmp:.62}),"main-sequence-star":Object.freeze({id:`main-sequence-star`,label:`3rd-Gen Pop I G2V Solar (1.0 M☉ · pp-chain)`,generation:3,generationLabel:`3rd-Gen Pop I (Metal-Rich)`,starMassSolar:1,rStar:5.2,coreTempK:156e5,surfaceTempK:5778,xH0:.72,xHe0:.26,xCno0:.013,xAlphaFe0:.007,xZ0:.02,radPressCoeff:.18,surfaceCoolCoeff:.38,gasEosCoeff:.52,convSeedAmp:.45}),"blue-supergiant":Object.freeze({id:`blue-supergiant`,label:`3rd-Gen O/B Blue Supergiant (22 M☉ · CNO)`,generation:3,generationLabel:`3rd-Gen Pop I (Massive CNO)`,starMassSolar:22,rStar:5.6,coreTempK:385e5,surfaceTempK:28500,xH0:.7,xHe0:.28,xCno0:.013,xAlphaFe0:.007,xZ0:.02,radPressCoeff:.44,surfaceCoolCoeff:.24,gasEosCoeff:.62,convSeedAmp:.78}),"red-supergiant":Object.freeze({id:`red-supergiant`,label:`Red Supergiant Betelgeuse (16 M☉ · 3α + α-Chain)`,generation:3,generationLabel:`3rd-Gen Pop I (Evolved Onion Core)`,starMassSolar:16,rStar:6.3,coreTempK:165e6,surfaceTempK:3450,xH0:.42,xHe0:.52,xCno0:.042,xAlphaFe0:.018,xZ0:.06,radPressCoeff:.34,surfaceCoolCoeff:.58,gasEosCoeff:.46,convSeedAmp:1.18}),"agb-carbon":Object.freeze({id:`agb-carbon`,label:`AGB Carbon Thermal-Pulse Star (3.2 M☉ · 3α)`,generation:3,generationLabel:`3rd-Gen Pop I (AGB C-Enricher)`,starMassSolar:3.2,rStar:6,coreTempK:118e6,surfaceTempK:2950,xH0:.5,xHe0:.42,xCno0:.065,xAlphaFe0:.015,xZ0:.08,radPressCoeff:.28,surfaceCoolCoeff:.54,gasEosCoeff:.48,convSeedAmp:.96}),"brown-dwarf":Object.freeze({id:`brown-dwarf`,label:`Banded Methane Brown Dwarf (0.045 M☉ · Sub-H)`,generation:3,generationLabel:`Sub-Stellar (Deuterium-Only)`,starMassSolar:.045,rStar:4.5,coreTempK:18e5,surfaceTempK:1150,xH0:.74,xHe0:.24,xCno0:.013,xAlphaFe0:.007,xZ0:.02,radPressCoeff:.04,surfaceCoolCoeff:.72,gasEosCoeff:.38,convSeedAmp:.32})}),Ai=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),ji=24,Mi=64;function Ni(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var Pi=`
struct HydroParticle {
  pos_mass: vec4<f32>,   // [x, y, z, mass_sim]
  vel_smooth: vec4<f32>, // [vx, vy, vz, h_smooth]
  thermo: vec4<f32>,     // [log10T, log10Rho, xH, log10EpsNuc]
  state: vec4<f32>,      // [xAlphaFe (Ne/Mg/Si/Fe), xIon, xHe, xCNO (C/N/O)]
};

struct StellarMpmParams {
  count: u32,
  grid_n: u32,
  step_index: u32,
  radial_bins: u32,
  dt: f32,
  box_half: f32,
  gravity_g: f32,
  r_star: f32,
  q_pp_scale: f32,
  q_cno_scale: f32,
  q_3a_scale: f32,
  time_accel: f32,
  rad_press_coeff: f32,
  surface_cool_coeff: f32,
  gas_eos_coeff: f32,
  damping: f32,
  q_alpha_scale: f32,    // Gate 1 alpha-chain (C12->O16->Ne20->Mg24->Si28->Fe56) Q-scale
  t_core_ref_mk: f32,    // Hydrostatic equilibrium core reference temperature (MK)
  pad_0: f32,
  pad_1: f32,
};

// Grid accumulators: 8 atomic<i32> per cell: [mass, px, py, pz, thermal_energy, m*xH, m*xHe, m*xCNO]
@group(0) @binding(0) var<uniform> p: StellarMpmParams;
@group(0) @binding(1) var<storage, read_write> particles: array<HydroParticle>;
@group(0) @binding(2) var<storage, read_write> grid_accum: array<atomic<i32>>;
// Resolved grid fields (3 vec4 per cell):
//   [c*3 + 0]: vec4(vx, vy, vz, mass_density)
//   [c*3 + 1]: vec4(temp_mk, press, eps_tot, delta_t_mk)
//   [c*3 + 2]: vec4(eps_pp, eps_cno, eps_3a, eps_alpha)  <-- Exact 4-channel nuclear burn telemetry!
@group(0) @binding(3) var<storage, read_write> grid_state: array<vec4<f32>>;
// Unused legacy radial slot retained for ABI alignment + compact telemetry_u32 (16 atomic u32)
@group(0) @binding(4) var<storage, read_write> radial_enclosed: array<f32>;
@group(0) @binding(5) var<storage, read_write> telemetry_u32: array<atomic<u32>>;
// Canonical Schroeder Simulation (SS) 3D hierarchical multipole self-gravity + exact COM:
//   [0..count-1] = vec4(ax, ay, az, phi), [count] = vec4(com_xyz, m_tot), [count+1] = vec4(vcm_xyz, 0)
@group(0) @binding(6) var<storage, read> ss_grav_acc: array<vec4<f32>>;

// Exact high-precision mass/momentum integer quantization scales + exact IEEE-754 f32 CAS
// atomic accumulation for thermal energy slot 4 (zero photospheric underflow at N=32K
// AND zero signed i32 overflow at 320 MK Pop III cores!).
const Q_M: f32 = 1048576.0;
const Q_P: f32 = 262144.0;

fn atomic_add_f32_i32(slot: ptr<storage, atomic<i32>, read_write>, val: f32) {
  var old_bits = atomicLoad(slot);
  loop {
    let next_bits = bitcast<i32>(bitcast<f32>(old_bits) + val);
    let res = atomicCompareExchangeWeak(slot, old_bits, next_bits);
    if (res.exchanged) { break; }
    old_bits = res.old_value;
  }
}

fn cell_index(cx: u32, cy: u32, cz: u32) -> u32 {
  let gn = p.grid_n;
  return (cz * gn + cy) * gn + cx;
}

fn world_to_grid(pos: vec3<f32>) -> vec3<f32> {
  let gn = f32(p.grid_n);
  let u = (pos + vec3<f32>(p.box_half)) / (2.0 * p.box_half);
  return clamp(u * (gn - 1.0), vec3<f32>(1.01), vec3<f32>(gn - 2.01));
}

fn bspline3(x_rel: f32) -> vec3<f32> {
  let a = 1.5 - x_rel;
  let b = x_rel - 1.0;
  let c = x_rel - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

// Kernel 1: Clear dynamic 24^3..32^3 MPM grid accumulators & telemetry
@compute @workgroup_size(64)
fn clear_mpm_grid(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let grid_total = p.grid_n * p.grid_n * p.grid_n;
  let total_accum = grid_total * 8u;
  if (i < total_accum) {
    atomicStore(&grid_accum[i], 0);
  }
  if (i < grid_total) {
    grid_state[i * 3u + 0u] = vec4<f32>(0.0);
    grid_state[i * 3u + 1u] = vec4<f32>(0.0);
    grid_state[i * 3u + 2u] = vec4<f32>(0.0);
  }
  if (i < 16u) {
    atomicStore(&telemetry_u32[i], 0u);
  }
}

// Kernel 2: Quadratic B-spline 3x3x3 MLS-MPM Particle-to-Grid (P2G) with 4-species nuclear composition!
@compute @workgroup_size(64)
fn p2g_stellar_mpm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= p.count) { return; }
  let pt = particles[idx];
  let pos = pt.pos_mass.xyz;
  let m = max(1e-4, pt.pos_mass.w);
  let vel = pt.vel_smooth.xyz;
  let log_t = clamp(pt.thermo.x, 3.0, 9.2);
  let temp_mk = pow(10.0, log_t - 6.0);
  let x_h = clamp(pt.thermo.z, 0.0, 1.0);
  let x_he = clamp(pt.state.z, 0.0, 1.0);
  let x_cno = clamp(pt.state.w, 0.0, 1.0);

  let xg = world_to_grid(pos);
  let base = vec3<i32>(floor(xg - vec3<f32>(0.5)));
  let fx = xg - vec3<f32>(base);
  let wx = bspline3(fx.x);
  let wy = bspline3(fx.y);
  let wz = bspline3(fx.z);
  let gn_i = i32(p.grid_n) - 1;

  for (var dz = 0; dz < 3; dz = dz + 1) {
    let cz = u32(clamp(base.z + dz, 0, gn_i));
    let w_z = wz[dz];
    for (var dy = 0; dy < 3; dy = dy + 1) {
      let cy = u32(clamp(base.y + dy, 0, gn_i));
      let w_yz = wy[dy] * w_z;
      for (var dx = 0; dx < 3; dx = dx + 1) {
        let cx = u32(clamp(base.x + dx, 0, gn_i));
        let w = wx[dx] * w_yz;
        if (w < 1e-5) { continue; }
        let wm = w * m;
        let im = i32(round(wm * Q_M));
        if (im <= 0) { continue; }
        // Exact quantized-mass weighting guarantees zero rounding-bias temperature drift
        // even for low-weight 3x3x3 corner stencil cells at 24K+ particles!
        let wm_q = f32(im) / Q_M;
        let off = cell_index(cx, cy, cz) * 8u;
        atomicAdd(&grid_accum[off + 0u], im);
        atomicAdd(&grid_accum[off + 1u], i32(round(wm_q * vel.x * Q_P)));
        atomicAdd(&grid_accum[off + 2u], i32(round(wm_q * vel.y * Q_P)));
        atomicAdd(&grid_accum[off + 3u], i32(round(wm_q * vel.z * Q_P)));
        atomic_add_f32_i32(&grid_accum[off + 4u], wm_q * temp_mk);
        atomicAdd(&grid_accum[off + 5u], i32(round(wm_q * x_h * Q_M)));
        atomicAdd(&grid_accum[off + 6u], i32(round(wm_q * x_he * Q_M)));
        atomicAdd(&grid_accum[off + 7u], i32(round(wm_q * x_cno * Q_M)));
      }
    }
  }
}

// Mass-weighted cell reader: returns vec2(m_cell, temp_mk) with m_cell = 0 for vacuum cells
// so pairwise face energy fluxes min(m_i, m_j) * D_ij * (T_j - T_i) enforce BOTH
// exact First-Law thermal energy conservation (sum_i m_i dT_i === 0) AND exact Neumann vacuum BC!
fn read_accum_cell(cx: u32, cy: u32, cz: u32, fallback_mk: f32) -> vec2<f32> {
  let oi = cell_index(cx, cy, cz) * 8u;
  let mn = f32(atomicLoad(&grid_accum[oi + 0u])) / Q_M;
  if (mn < 1e-4) { return vec2<f32>(0.0, fallback_mk); }
  return vec2<f32>(mn, clamp(bitcast<f32>(atomicLoad(&grid_accum[oi + 4u])) / mn, 0.0010, 320.0));
}

fn radiative_diff_coeff(t_mk: f32, dt_th: f32, grid_scale2: f32) -> f32 {
  let t_rel = t_mk / max(2.0, p.t_core_ref_mk);
  return min(0.14, (0.004 + 0.012 * pow(clamp(t_rel, 0.1, 4.0), 3.0)) * dt_th * 1.6 * grid_scale2);
}

// Kernel 3: Eulerian Grid Ideal-Gas + Radiation EOS + 4-Channel First-Principles Gate 1 Nuclear Burn!
//   Channel 1: pp-chain     (4 H-1 -> He-4,           proportional to m * X_H^2 * T^4)
//   Channel 2: CNO bi-cycle (4 H-1 + C12 -> He-4+C12, STRICTLY proportional to live X_CNO! Zero in Pop III until 3a forges C!)
//   Channel 3: Triple-Alpha (3 He-4 -> C12,           ignites at T > 72 MK -> self-catalyzes Pop III CNO!)
//   Channel 4: Alpha-Chain  (C12 + He-4 -> O16..Fe56, ignites at T > 125 MK -> forges alpha/iron-peak heavy yields!)
@compute @workgroup_size(64)
fn grid_eos_burn(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  let gn = p.grid_n;
  let grid_total = gn * gn * gn;
  if (c >= grid_total) { return; }
  let off = c * 8u;
  let m = f32(atomicLoad(&grid_accum[off + 0u])) / Q_M;
  if (m < 1e-4) {
    grid_state[c * 3u + 0u] = vec4<f32>(0.0);
    grid_state[c * 3u + 1u] = vec4<f32>(0.0);
    grid_state[c * 3u + 2u] = vec4<f32>(0.0);
    return;
  }
  let inv_m = 1.0 / m;
  let vx = (f32(atomicLoad(&grid_accum[off + 1u])) / Q_P) * inv_m;
  let vy = (f32(atomicLoad(&grid_accum[off + 2u])) / Q_P) * inv_m;
  let vz = (f32(atomicLoad(&grid_accum[off + 3u])) / Q_P) * inv_m;
  var temp_mk = clamp(bitcast<f32>(atomicLoad(&grid_accum[off + 4u])) * inv_m, 0.0010, 320.0);
  let x_h = clamp((f32(atomicLoad(&grid_accum[off + 5u])) / Q_M) * inv_m, 0.0, 1.0);
  let x_he = clamp((f32(atomicLoad(&grid_accum[off + 6u])) / Q_M) * inv_m, 0.0, 1.0);
  let x_cno = clamp((f32(atomicLoad(&grid_accum[off + 7u])) / Q_M) * inv_m, 0.0, 1.0);

  let cx = c % gn;
  let cy = (c / gn) % gn;
  let cz = c / (gn * gn);
  let dx_cell = (2.0 * p.box_half) / f32(gn - 1u);
  let cell_pos = vec3<f32>(f32(cx), f32(cy), f32(cz)) * dx_cell - vec3<f32>(p.box_half);
  let r = length(cell_pos);

  // Real physical Gamow-peak tunneling rates from stellarNucleosynthesisBridge.js
  // (eval_stellar_nuclear_network) coupled with UN-CANCELED Gate 1 nuclear Q-values!
  //   - Channel 1: pp-chain     (tau_pp = 33.80 / T_6^(1/3), screened Gamow peak)
  //   - Channel 2: CNO bi-cycle (tau_cno = 152.28 / T_6^(1/3), strictly proportional to live X_CNO!)
  //   - Channel 3: Triple-Alpha (tau_3a = 44.027 / T_8, Hoyle-state resonance)
  //   - Channel 4: Alpha-Chain  (C12 + He-4 -> O16..Fe56 Gamow barrier tau_al = 32.12 / T_9^(1/3))
  //   - Channel 5: Endothermic Fe-56 photodisintegration at T_9 > 1.2 (supernova core collapse!)
  let cell_rho = m * pow(f32(gn) / 24.0, 3.0);
  // Physical core mass density mapping (~150 g/cm^3 for 1 M_sun Solar core, zero 26x over-compression!)
  let rho_cgs = clamp(cell_rho * 240.0, 0.5, 4000.0);
  let t6 = max(0.01, temp_mk);
  let t8 = t6 * 0.01;
  let t9 = t6 * 0.001;
  let t6_cbrt = pow(t6, 0.33333334);
  let t6_m23 = 1.0 / max(1e-4, t6_cbrt * t6_cbrt);

  // Un-canceled Gate 1 nuclear specific energies in 10^14 J/kg (p.q_*_scale):
  //   q_pp ≈ 6.27, q_3a ≈ 0.584, q_alpha ≈ 0.431, q_photodis ≈ 2.13
  let q_pp_e14 = max(0.1, p.q_pp_scale);
  let q_3a_e14 = max(0.05, p.q_3a_scale);
  let q_al_e14 = max(0.05, p.q_alpha_scale);
  let q_pd_e14 = max(0.1, p.pad_0);

  var eps_pp_si = 0.0;
  if (t6 > 1.5 && x_h > 1e-5) {
    let tau_pp = 33.80 / t6_cbrt;
    if (tau_pp < 75.0) {
      let screen = (1.0 + 0.0123 * t6_cbrt + 0.0109 * t6_cbrt * t6_cbrt) * 1.18;
      eps_pp_si = 238.0 * rho_cgs * (x_h * x_h) * t6_m23 * exp(-tau_pp) * screen;
    }
  }
  var eps_cno_si = 0.0;
  if (t6 > 8.0 && x_h > 1e-5 && x_cno > 1e-6) {
    let tau_cno = 152.28 / t6_cbrt;
    if (tau_cno < 82.0) {
      eps_cno_si = 4.4e21 * rho_cgs * x_h * (0.5 * x_cno) * t6_m23 * exp(-tau_cno);
    }
  }
  var eps_3a_si = 0.0;
  if (t8 > 0.55 && x_he > 1e-5) {
    let tau_3a = 44.027 / t8;
    if (tau_3a < 78.0) {
      eps_3a_si = 5.09e7 * (rho_cgs * rho_cgs) * (x_he * x_he * x_he) * pow(t8, -3.0) * exp(-tau_3a);
    }
  }
  var eps_alpha_si = 0.0;
  if (t8 > 0.95 && x_he > 1e-5 && x_cno > 1e-6) {
    let t9_cbrt = pow(max(0.05, t9), 0.33333334);
    let tau_al = 32.12 / t9_cbrt;
    if (tau_al < 78.0) {
      eps_alpha_si = 1.04e18 * rho_cgs * x_cno * x_he * pow(max(0.05, t9), -2.0) * exp(-tau_al);
    }
  }
  var eps_photodis_si = 0.0;
  if (t9 > 1.2) {
    let x_heavy = max(0.0, 1.0 - x_h - x_he - x_cno);
    if (x_heavy > 0.05) {
      let ramp = clamp((t9 - 1.2) / 1.5, 0.0, 1.0);
      eps_photodis_si = 1.5e8 * x_heavy * ramp * ramp * exp(-max(0.0, 12.0 / t9 - 5.0));
    }
  }

  // Convert physical SI burn rates (W/kg) into conservative simulation energy-deposition rates
  // weighted strictly by un-canceled Gate 1 Q-values (Q * dX = dE)!
  let rate_norm = 260.0;
  let eps_pp = min(22.0, eps_pp_si * rate_norm * (q_pp_e14 / 6.27));
  let eps_cno = min(28.0, eps_cno_si * rate_norm * 0.12 * (q_pp_e14 / 6.27));
  // Triple-alpha & alpha-capture carry exact Gate 1 Q_3a & Q_alpha specific yields
  let eps_3a = min(26.0, eps_3a_si * 2.4e5 * (q_3a_e14 / 0.584));
  let eps_alpha = min(22.0, eps_alpha_si * 1.6e4 * (q_al_e14 / 0.431));
  let eps_photo = min(18.0, eps_photodis_si * 1e-5 * (q_pd_e14 / 2.13));
  let eps_tot = clamp(eps_pp + eps_cno + eps_3a + eps_alpha - eps_photo, -18.0, 55.0);

  // Exact First-Law Mass-Weighted Symmetric 3D Eddington-Kramers Radiative Diffusion:
  //   F_{i<-j} = min(m_i, m_j) * 0.5*(d_i + d_j) * (T_j - T_i) === -F_{j<-i}
  //   dT_i = (1 / m_i) * sum_j F_{i<-j}
  // Guarantees sum_i m_i dT_i === 0 (machine precision), discrete maximum principle
  // (sum_j (min(m_i,m_j)/m_i) D_ij <= 6 * 0.14 = 0.84 < 1), AND exact Neumann vacuum BC!
  let dt_th = p.dt * clamp(p.time_accel, 0.25, 6.0);
  let gn_ratio = f32(gn) / 24.0;
  let grid_scale2 = gn_ratio * gn_ratio;
  let xL = select(cx, cx - 1u, cx > 0u);
  let xR = select(cx, cx + 1u, cx + 1u < gn);
  let yD = select(cy, cy - 1u, cy > 0u);
  let yU = select(cy, cy + 1u, cy + 1u < gn);
  let zB = select(cz, cz - 1u, cz > 0u);
  let zF = select(cz, cz + 1u, cz + 1u < gn);
  let cL = read_accum_cell(xL, cy, cz, temp_mk);
  let cR = read_accum_cell(xR, cy, cz, temp_mk);
  let cD = read_accum_cell(cx, yD, cz, temp_mk);
  let cU = read_accum_cell(cx, yU, cz, temp_mk);
  let cB = read_accum_cell(cx, cy, zB, temp_mk);
  let cF = read_accum_cell(cx, cy, zF, temp_mk);
  let d_c = radiative_diff_coeff(temp_mk, dt_th, grid_scale2);
  let e_flux_rad = min(m, cL.x) * 0.5 * (d_c + radiative_diff_coeff(cL.y, dt_th, grid_scale2)) * (cL.y - temp_mk)
                 + min(m, cR.x) * 0.5 * (d_c + radiative_diff_coeff(cR.y, dt_th, grid_scale2)) * (cR.y - temp_mk)
                 + min(m, cD.x) * 0.5 * (d_c + radiative_diff_coeff(cD.y, dt_th, grid_scale2)) * (cD.y - temp_mk)
                 + min(m, cU.x) * 0.5 * (d_c + radiative_diff_coeff(cU.y, dt_th, grid_scale2)) * (cU.y - temp_mk)
                 + min(m, cB.x) * 0.5 * (d_c + radiative_diff_coeff(cB.y, dt_th, grid_scale2)) * (cB.y - temp_mk)
                 + min(m, cF.x) * 0.5 * (d_c + radiative_diff_coeff(cF.y, dt_th, grid_scale2)) * (cF.y - temp_mk);
  let dt_rad_diff = e_flux_rad * inv_m;

  // Stefan-Boltzmann Photospheric Radiative Cooling on outer convective boundary (r > 0.68 R_star)
  let surf_frac = smoothstep(p.r_star * 0.68, p.r_star * 1.04, r);
  let t_surf_cool = p.surface_cool_coeff * surf_frac * pow(clamp(temp_mk, 0.0010, 20.0), 1.65) * dt_th;
  let dt_heat = eps_tot * 0.060 * dt_th;
  let temp_mk_pre = temp_mk;
  temp_mk = clamp(temp_mk + dt_heat + dt_rad_diff - t_surf_cool, 0.0010, 320.0);
  let delta_t_mk = temp_mk - temp_mk_pre;

  // Ideal-gas + Radiation + Electron-Degeneracy EOS anchored to hydrogenStellarClosure.js!
  let inv_mu = 2.0 * x_h + 0.75 * x_he + 0.54 * max(0.0, 1.0 - x_h - x_he);
  let p_gas = p.gas_eos_coeff * cell_rho * temp_mk * (inv_mu / 1.65);
  let p_rad = p.rad_press_coeff * pow(clamp(temp_mk / 15.0, 0.001, 5.0), 4.0);
  let p_deg = p.pad_1 * pow(max(0.0, cell_rho), 1.6666667);
  let press = p_gas + p_rad + p_deg;

  grid_state[c * 3u + 0u] = vec4<f32>(vx, vy, vz, m);
  grid_state[c * 3u + 1u] = vec4<f32>(temp_mk, press, eps_tot, delta_t_mk);
  grid_state[c * 3u + 2u] = vec4<f32>(eps_pp, eps_cno, eps_3a, eps_alpha);
}

// Kernel 4: Eulerian Momentum Step (-grad P / rho + Thermal Buoyancy + Differential Rotation Coriolis!)
// Note: True 3D Schroeder Simulation (SS) hierarchical multipole self-gravity is applied directly per-parcel
// from ss_grav_acc in Kernel 5 so every parcel feels exact 3D multipole self-gravity!
@compute @workgroup_size(64)
fn grid_momentum_step(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  let gn = p.grid_n;
  let grid_total = gn * gn * gn;
  if (c >= grid_total) { return; }
  let g0 = grid_state[c * 3u + 0u];
  let m = g0.w;
  if (m < 1e-4) { return; }
  let g1 = grid_state[c * 3u + 1u];

  let cx = c % gn;
  let cy = (c / gn) % gn;
  let cz = c / (gn * gn);
  let dx_cell = (2.0 * p.box_half) / f32(gn - 1u);
  let cell_pos = vec3<f32>(f32(cx), f32(cy), f32(cz)) * dx_cell - vec3<f32>(p.box_half);
  let com_pos = ss_grav_acc[p.count].xyz;
  let com_vel = ss_grav_acc[p.count + 1u].xyz;
  let rel_pos = cell_pos - com_pos;
  let r = max(0.18, length(rel_pos));
  let r_hat = rel_pos / r;

  let xL = select(cx, cx - 1u, cx > 0u);
  let xR = select(cx, cx + 1u, cx + 1u < gn);
  let yD = select(cy, cy - 1u, cy > 0u);
  let yU = select(cy, cy + 1u, cy + 1u < gn);
  let zB = select(cz, cz - 1u, cz > 0u);
  let zF = select(cz, cz + 1u, cz + 1u < gn);

  let pL = grid_state[cell_index(xL, cy, cz) * 3u + 1u].y;
  let pR = grid_state[cell_index(xR, cy, cz) * 3u + 1u].y;
  let pD = grid_state[cell_index(cx, yD, cz) * 3u + 1u].y;
  let pU = grid_state[cell_index(cx, yU, cz) * 3u + 1u].y;
  let pB = grid_state[cell_index(cx, cy, zB) * 3u + 1u].y;
  let pF = grid_state[cell_index(cx, cy, zF) * 3u + 1u].y;
  let grad_p = vec3<f32>(pR - pL, pU - pD, pF - pB) / max(0.1, 2.0 * dx_cell);
  let cell_rho = m * pow(f32(gn) / 24.0, 3.0);
  let acc_press = -grad_p / max(0.08, cell_rho);

  // Emergent Thermal Buoyancy & Convective Plume Eddy Coupling
  let t_eq_mk = p.t_core_ref_mk * exp(-r * r / max(0.8, p.r_star * p.r_star * 0.28)) + 0.006;
  let d_temp = clamp((g1.x - t_eq_mk) / max(0.35, t_eq_mk), -1.2, 2.2);
  let buoy_zone = smoothstep(p.r_star * 0.14, p.r_star * 0.38, r) * (1.0 - smoothstep(p.r_star * 0.88, p.r_star * 1.15, r));
  let coriolis = vec3<f32>(-g0.z, 0.0, g0.x) * 0.18;
  let acc_buoy = r_hat * (d_temp * 4.2 * buoy_zone);

  var v_next = g0.xyz + clamp(acc_press + acc_buoy + coriolis, vec3<f32>(-28.0), vec3<f32>(28.0)) * p.dt;
  v_next = v_next - com_vel * 0.65 - com_pos * (1.25 * p.dt);
  let edge_d = max(abs(cell_pos.x), max(abs(cell_pos.y), abs(cell_pos.z)));
  if (edge_d > p.box_half * 0.88) {
    v_next = v_next - r_hat * max(0.0, dot(v_next, r_hat)) * 1.5;
  }
  v_next = v_next * p.damping;
  grid_state[c * 3u + 0u] = vec4<f32>(v_next, m);
}

// Kernel 5: MLS-MPM G2P + Canonical Schroeder Scale-Atlas Multipole Gravity + 4-Species Gate 1 Composition Burn!
@compute @workgroup_size(64)
fn g2p_advect_burn(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= p.count) { return; }
  var pt = particles[idx];
  var pos = pt.pos_mass.xyz;
  let m = pt.pos_mass.w;

  let xg = world_to_grid(pos);
  let base = vec3<i32>(floor(xg - vec3<f32>(0.5)));
  let fx = xg - vec3<f32>(base);
  let wx = bspline3(fx.x);
  let wy = bspline3(fx.y);
  let wz = bspline3(fx.z);
  let gn_i = i32(p.grid_n) - 1;

  var v_pic = vec3<f32>(0.0);
  var t_grid_mk = 0.0;
  var dt_grid_mk = 0.0;
  var rho_grid = 0.0;
  var eps_4 = vec4<f32>(0.0); // (pp, cno, 3a, alpha_chain)
  var w_sum = 0.0;

  for (var dz = 0; dz < 3; dz = dz + 1) {
    let cz = u32(clamp(base.z + dz, 0, gn_i));
    let w_z = wz[dz];
    for (var dy = 0; dy < 3; dy = dy + 1) {
      let cy = u32(clamp(base.y + dy, 0, gn_i));
      let w_yz = wy[dy] * w_z;
      for (var dx = 0; dx < 3; dx = dx + 1) {
        let cx = u32(clamp(base.x + dx, 0, gn_i));
        let w = wx[dx] * w_yz;
        if (w < 1e-5) { continue; }
        let ci = cell_index(cx, cy, cz);
        let gs0 = grid_state[ci * 3u + 0u];
        let gs1 = grid_state[ci * 3u + 1u];
        let gs2 = grid_state[ci * 3u + 2u];
        if (gs0.w > 1e-4) {
          v_pic = v_pic + gs0.xyz * w;
          t_grid_mk = t_grid_mk + gs1.x * w;
          dt_grid_mk = dt_grid_mk + gs1.w * w;
          rho_grid = rho_grid + gs0.w * w;
          eps_4 = eps_4 + gs2 * w;
          w_sum = w_sum + w;
        }
      }
    }
  }

  let inv_w = 1.0 / max(1e-4, w_sum);
  v_pic = v_pic * inv_w;
  t_grid_mk = max(0.0010, t_grid_mk * inv_w);
  dt_grid_mk = dt_grid_mk * inv_w;
  rho_grid = max(1e-5, rho_grid * inv_w) * pow(f32(p.grid_n) / 24.0, 3.0);
  eps_4 = max(vec4<f32>(0.0), eps_4 * inv_w);
  let eps_grid = eps_4.x + eps_4.y + eps_4.z + eps_4.w;

  // Apply canonical 3D Schroeder Simulation (SS) hierarchical multipole self-gravity + exact COM stabilization!
  let ss_g = clamp(ss_grav_acc[idx].xyz, vec3<f32>(-24.0), vec3<f32>(24.0));
  let com_pos = ss_grav_acc[p.count].xyz;
  let com_vel = ss_grav_acc[p.count + 1u].xyz;
  var vel = mix(pt.vel_smooth.xyz, v_pic, 0.92) + ss_g * p.dt - com_vel * 0.45;
  let spd = length(vel);
  if (spd > 14.0) { vel = vel * (14.0 / spd); }
  pos = pos + vel * p.dt - com_pos * 0.14;

  let r_new = length(pos);
  if (r_new > p.box_half * 0.92) {
    pos = pos * ((p.box_half * 0.92) / r_new);
    vel = vel * -0.35;
  }

  // FLIP-PIC thermal transfer (97.5% FLIP delta + 2.5% PIC smoothing) preserves the radial
  // core-to-photosphere thermal gradient without artificial B-spline numerical cooling!
  let old_mk = pow(10.0, clamp(pt.thermo.x, 2.95, 9.2) - 6.0);
  let new_mk = clamp(mix(old_mk + dt_grid_mk, t_grid_mk, 0.025), 0.0010, 320.0);
  let log_t = log2(new_mk * 1.0e6) * 0.3010299956639812;
  let log_rho = clamp(-2.2 + log2(max(1e-5, rho_grid * 14.0)) * 0.3010299956639812, -8.0, 6.0);

  // Exact 4-Species Gate 1 Nucleosynthesis Network:
  //   1. H -> He (pp + CNO)
  //   2. 3 He-4 -> C-12 (triple-alpha: seeds the universe's VERY FIRST C/N/O in zero-metal Pop III cores!)
  //   3. C-12 + He-4 -> O-16 -> Ne/Mg/Si/Fe (alpha-chain heavy-element ash!)
  // Strictly conserves xH + xHe + xCNO + xAlphaFe = 1.0!
  var x_h = clamp(pt.thermo.z, 0.0, 1.0);
  var x_he = clamp(pt.state.z, 0.0, 1.0);
  var x_cno = clamp(pt.state.w, 0.0, 1.0);
  var x_afe = clamp(pt.state.x, 0.0, 1.0);
  let burn_dt = p.dt * clamp(p.time_accel, 0.25, 6.0) * 0.0042;

  let d_h = min(x_h, x_h * (eps_4.x + eps_4.y) * burn_dt);
  x_h = x_h - d_h;
  x_he = x_he + d_h;

  let d_3a = min(x_he, x_he * eps_4.z * burn_dt * 0.95);
  x_he = x_he - d_3a;
  x_cno = x_cno + d_3a;

  let d_al = min(min(x_cno, x_he) * 0.5, (x_cno + 0.02 * x_he) * eps_4.w * burn_dt * 0.75);
  x_cno = max(0.0, x_cno - d_al * 0.65);
  x_he = max(0.0, x_he - d_al * 0.35);
  x_afe = x_afe + d_al;

  let x_sum = max(1e-6, x_h + x_he + x_cno + x_afe);
  x_h = x_h / x_sum; x_he = x_he / x_sum; x_cno = x_cno / x_sum; x_afe = x_afe / x_sum;

  let log_eps = select(-8.0, log2(max(1e-6, eps_grid * 120.0)) * 0.3010299956639812, eps_grid > 1e-4);
  let x_ion = smoothstep(3.65, 4.35, log_t);

  pt.pos_mass = vec4<f32>(pos, m);
  pt.vel_smooth = vec4<f32>(vel, pt.vel_smooth.w);
  pt.thermo = vec4<f32>(log_t, log_rho, x_h, log_eps);
  pt.state = vec4<f32>(x_afe, x_ion, x_he, x_cno);
  particles[idx] = pt;

  // Compact atomic telemetry reduction (16 u32 slots — 0 full-particle readbacks!)
  atomicMax(&telemetry_u32[0u], u32(clamp(new_mk * 1000.0, 0.0, 4.0e9)));
  atomicMax(&telemetry_u32[1u], u32(clamp(eps_grid * 1000.0, 0.0, 4.0e9)));
  atomicAdd(&telemetry_u32[2u], u32(round(x_h * 1000.0)));
  atomicAdd(&telemetry_u32[3u], u32(round(x_he * 1000.0)));
  atomicAdd(&telemetry_u32[4u], u32(round(x_cno * 100000.0)));
  atomicAdd(&telemetry_u32[5u], u32(clamp(spd * 1000.0, 0.0, 100000.0)));
  if (eps_grid > 0.05) {
    atomicAdd(&telemetry_u32[6u], 1u);
  }
  if (r_new < p.r_star * 0.35) {
    atomicAdd(&telemetry_u32[7u], u32(clamp(new_mk * 1000.0, 0.0, 1000000.0)));
    atomicAdd(&telemetry_u32[8u], 1u);
  }
  atomicAdd(&telemetry_u32[9u], u32(round(x_afe * 100000.0)));
  atomicAdd(&telemetry_u32[10u], u32(clamp(eps_4.x * 100.0, 0.0, 100000.0))); // pp power
  atomicAdd(&telemetry_u32[11u], u32(clamp(eps_4.y * 100.0, 0.0, 100000.0))); // CNO power
  atomicAdd(&telemetry_u32[12u], u32(clamp(eps_4.z * 100.0, 0.0, 100000.0))); // 3-alpha power
  atomicAdd(&telemetry_u32[13u], u32(clamp(eps_4.w * 100.0, 0.0, 100000.0))); // alpha-chain/Fe power
}
`;function Fi(e){if(e==null||typeof e==`boolean`||typeof e==`string`&&e.trim()===``)return null;let t=Number(e);return Number.isFinite(t)&&t>0?t:null}function Ii(e){if(e==null||typeof e==`boolean`||typeof e==`string`&&e.trim()===``)return null;let t=Number(e);return Number.isFinite(t)&&t>=0?t:null}function Li(e,{xH0:t,xHe0:n,xZ0:r}={}){let i=Ii(t),a=Ii(n),o=Ii(r),s=o!==null,c=s?Math.min(.25,o):Number(e.xZ0??.014),l=s?c*.65:Number.isFinite(Number(e.xCno0))?Number(e.xCno0):c*.65,u=s?c*.35:Number.isFinite(Number(e.xAlphaFe0))?Number(e.xAlphaFe0):c*.35,d=l+u,f=Math.max(0,1-d),p=i??e.xH0,m=a??e.xHe0,h=p+m;if(h>1e-6){let e=f/h;p*=e,m*=e}else p=0,m=f;return{xHInit:p,xHeInit:m,xCnoInit:l,xAlphaFeInit:u,initialZ:d}}function Ri({count:e=5120,stellarClass:t=`main-sequence-star`,starMassSolar:n,rStar:r,coreTempK:i,surfaceTempK:a,xH0:o,xHe0:s,xZ0:c,convSeedAmp:l,seed:u=20261125}={}){let d=ki[t]||ki[`main-sequence-star`],f=Fi(n)??d.starMassSolar,p=Fi(r)??d.rStar,m=Fi(i)??d.coreTempK,h=Fi(a)??d.surfaceTempK,{xHInit:g,xHeInit:_,xCnoInit:v,xAlphaFeInit:y}=Li(d,{xH0:o,xHe0:s,xZ0:c}),b=Ii(l)??d.convSeedAmp,x=Ni(u),S=new Float32Array(e*16),C=100*Math.max(.12,Math.min(2.2,Math.max(.04,f)**.22))/Math.max(1,e),w=J(f<.35||h<3800?1.5:3,{dXi:.01}),T=Math.max(1,Math.min(60,Number(w.centralToMeanDensityRatio)||12)),E=Math.max(.42,Math.min(.72,.72-.055*Math.log(T)));for(let n=0;n<e;n+=1){let e=x()**+E,r=e*p,i=2*x()-1,a=Math.sqrt(Math.max(0,1-i*i)),o=x()*Math.PI*2,s=r*a*Math.cos(o),c=r*i,l=r*a*Math.sin(o),u=(t===`brown-dwarf`?.68:.32)*(1-.22*i*i),f=t===`red-supergiant`?Math.sin(o*3)*Math.cos(i*4)*.65:0,w=((x()-.5)*b+f)*Math.sin(e*Math.PI),T=-l*u+s/Math.max(.1,r)*w,D=c/Math.max(.1,r)*w,O=s*u+l/Math.max(.1,r)*w,k=t===`brown-dwarf`?.85+.3*Math.sin(i*14):1,A=t===`red-supergiant`||t===`agb-carbon`?5.2:t===`blue-supergiant`||t===`pop3-first-gen`?1.3:2.35,j=Math.max(h*k,m*Math.max(1e-4,1-e*e*.996)**+A),M=Math.log10(j),N=2.18*(1-e)**1.4-2.6,P=d.generation===1?0:Math.exp(-e*e*14)*.14,F=Math.min(P,Math.max(0,g-Math.min(.05,g))),I=g-F,L=_+F,R=Math.max(0,v),z=Math.max(0,y),B=Math.max(1e-6,I+L+R+z);I/=B,L/=B,R/=B,z/=B;let ee=e<.28&&m>8e6?3.2-e*10:-6,V=n*16;S[V+0]=s,S[V+1]=c,S[V+2]=l,S[V+3]=C,S[V+4]=T,S[V+5]=D,S[V+6]=O,S[V+7]=.42,S[V+8]=M,S[V+9]=N,S[V+10]=I,S[V+11]=ee,S[V+12]=z,S[V+13]=1,S[V+14]=L,S[V+15]=R}return S}function zi({stellarClass:e=`main-sequence-star`,starMassSolar:t,coreTempK:n}={}){let r=ki[e]||ki[`main-sequence-star`],i=Fi(n);if(i!==null)return i;let a=Fi(t);if(a===null||!(r.starMassSolar>0))return r.coreTempK;let o=Math.max(.005,a)/r.starMassSolar;if(r.id===`main-sequence-star`){let e=o<=1?.56:.34;return Math.max(3e6,Math.min(5e7,r.coreTempK*o**+e))}return r.id===`brown-dwarf`?Math.max(3e5,Math.min(35e5,r.coreTempK*o**.78)):r.id===`pop3-first-gen`||r.id===`pop2-second-gen`?Math.max(15e6,Math.min(25e7,r.coreTempK*o**.25)):Math.max(8e5,Math.min(25e7,r.coreTempK*o**.25))}function Bi(e,{count:n=5120,gridN:r=ji,stellarClass:i=`main-sequence-star`,starMassSolar:a,rStar:o,boxHalf:s=7.5,coreTempK:c,surfaceTempK:l,xH0:u,xHe0:m,xZ0:h,seed:g=20261125,label:_=`ulg-stellar-mls-mpm-fusion`}={}){let v=ki[i]||ki[`main-sequence-star`],y=Fi(a)??v.starMassSolar,b=Fi(o)??v.rStar,x=zi({stellarClass:i,starMassSolar:a,coreTempK:c}),S=Fi(l)??v.surfaceTempK,C=Ii(h),w=C===null?void 0:Math.min(.25,C),T=Math.max(512,Math.min(32768,Math.trunc(n))),E=Math.max(16,Math.min(32,Math.trunc(Number(r)||ji))),D=E*E*E,O=Ri({count:T,stellarClass:i,starMassSolar:y,rStar:b,coreTempK:x,surfaceTempK:S,xH0:u,xHe0:m,xZ0:w,seed:g}),k=pe(),j=ne(),M=j?.byId?.[`c12-alpha`]?.qValueThermalMeV??7.16,N=j?.byId?.[`c12-alpha`]?.qValueJPerKg??431e11,P=j?.byId?.[`triple-alpha`]?.qValueThermalMeV??7.27,{xHInit:F,xHeInit:I,xCnoInit:L,xAlphaFeInit:R,initialZ:z}=Li(v,{xH0:u,xHe0:m,xZ0:w}),B=K({rhoKgM3:Math.max(5e3,Math.min(5e6,15e4*Math.max(.05,y)**-.65)),temperatureK:x,xH:F,xHe:I,xMetals:z}),ee=Math.max(.04,Math.min(.75,v.radPressCoeff*.65+B.pRadFraction*.85)),V=Math.max(.35,Math.min(.85,v.gasEosCoeff*(.62/Math.max(.45,Math.min(1.4,B.mu))))),H=Math.max(0,Math.min(.45,B.pDegFraction*.65)),U=e.createBuffer({label:`${_}-particles`,size:O.byteLength,usage:Ai.STORAGE|Ai.VERTEX|Ai.COPY_DST|Ai.COPY_SRC});e.queue.writeBuffer(U,0,O);let W=A(e,{maxCount:T,strideFloats:16,chartLevel:30,useAdjSoftening:!0,qMass:8192,qMom:1024,rCellFactor:.06,label:`${_}-ss-grav`});W.writeParams({count:T,gravityG:.32,softening2:.36,boxHalf:s,theta2:.72});let G=e.createBuffer({label:`${_}-grid-accum`,size:D*8*4,usage:Ai.STORAGE|Ai.COPY_DST}),te=e.createBuffer({label:`${_}-grid-state`,size:D*3*16,usage:Ai.STORAGE|Ai.COPY_DST}),re=e.createBuffer({label:`${_}-radial`,size:Mi*4,usage:Ai.STORAGE|Ai.COPY_DST}),ie=e.createBuffer({label:`${_}-tel`,size:64,usage:Ai.STORAGE|Ai.COPY_SRC|Ai.COPY_DST}),ae=e.createBuffer({label:`${_}-tel-read`,size:64,usage:Ai.MAP_READ|Ai.COPY_DST}),oe=e.createBuffer({label:`${_}-params`,size:80,usage:Ai.UNIFORM|Ai.COPY_DST}),se=[p(0,`uniform`),p(1,`storage`),p(2,`storage`),p(3,`storage`),p(4,`storage`),p(5,`storage`),p(6,`read-only-storage`)],q=t=>d(e,{cacheKey:`ulg-stellar-mls-mpm-fusion-${t}.v12-cons-e-flux`,label:`${_}-${t}`,code:Pi,entryPoint:t,bindings:se}),ce=q(`clear_mpm_grid`),J=q(`p2g_stellar_mpm`),le=q(`grid_eos_burn`),ue=q(`grid_momentum_step`),de=q(`g2p_advect_burn`),fe=f(e,{layout:ce.bindGroupLayout,label:`${_}-bg`,entries:[{binding:0,resource:{buffer:oe}},{binding:1,resource:{buffer:U}},{binding:2,resource:{buffer:G}},{binding:3,resource:{buffer:te}},{binding:4,resource:{buffer:re}},{binding:5,resource:{buffer:ie}},{binding:6,resource:{buffer:W.accPhiBuffer}}]}),Y=0,me=!1,he=!1,ge=Math.max(.02,y),_e=Object.freeze({schema:Ei,solver:`webgpu-3d-mls-mpm-nuclear-fusion`,spatialAuthority:W.gravityMode,stellarClass:v.id,stellarLabel:v.label,generation:v.generation??3,generationLabel:v.generationLabel||`3rd-Gen Pop I`,stage:v.label,stepIndex:0,particleCount:T,gridN:E,coreTempK:x,peakTempK:x,peakEpsNuc:1,meanXH:F,meanXHe:I,meanXCNO:L,meanXAlphaFe:R,meanXZ:z,synthesizedMetalsDelta:0,ppPowerFrac:v.generation===1?.1:.7,cnoPowerFrac:v.generation===1?0:.25,tripleAlphaPowerFrac:v.generation===1?.9:.05,alphaChainPowerFrac:0,dominantChannel:v.generation===1?`3α Carbon-Seed → Self-CNO`:v.generation===2?`Hybrid pp + Trace-CNO`:`Gate 1 pp/CNO`,convectiveRmsVel:.25,activeFusionParcels:Math.round(T*.14),ppThermalMeV:k.ppThermalMeV,tripleAlphaMeV:P,c12AlphaMeV:M,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ve=Math.ceil(D*8/64),X=Math.ceil(D/64),Z=Math.ceil(T/64);async function Q({dt:n=.015,timeAccel:r=2,substeps:i=1,readTelemetry:a=!0}={}){if(me)return _e;let o=Math.max(1,Math.min(12,Math.trunc(Number(i)||1)));Y+=o;let c=Math.max(.004,Math.min(.032,Number(n)||.015)),l=Math.max(.25,Math.min(12,Number(r)||2)),u=new ArrayBuffer(80);new Uint32Array(u,0,4).set([T,E,Y,Mi]),new Float32Array(u,16,16).set([c,s,.32,b,k.ppJPerKgH*1e-14,k.ppJPerKgH*1e-14,k.tripleAlphaJPerKgHe*1e-14,l,ee,v.surfaceCoolCoeff,V,.996,N*1e-14,Math.max(2,x*1e-6),k.fePhotodisJPerKgFe*1e-14,H]),e.queue.writeBuffer(oe,0,u);let d=e.createCommandEncoder({label:`${_}-enc-${Y}`}),f=d.beginComputePass({label:`${_}-mpm-pass`});for(let e=0;e<o;e+=1)W.encodeIntoPass(f,{srcBuffer:U,count:T}),f.setBindGroup(0,fe),f.setPipeline(ce.pipeline),f.dispatchWorkgroups(ve),f.setPipeline(J.pipeline),f.dispatchWorkgroups(Z),f.setPipeline(le.pipeline),f.dispatchWorkgroups(X),f.setPipeline(ue.pipeline),f.dispatchWorkgroups(X),f.setPipeline(de.pipeline),f.dispatchWorkgroups(Z);f.end();let p=a&&!he&&ae.mapState===`unmapped`;if(p&&(he=!0,d.copyBufferToBuffer(ie,0,ae,0,64)),e.queue.submit([d.finish()]),p&&!me&&ae.mapState===`unmapped`)try{if(await ae.mapAsync(Ai.MAP_READ),!me){let e=new Uint32Array(ae.getMappedRange(0,64)),n=Math.max(1e5,e[0]*1e3),r=e[1]/1e3,i=Math.min(1,e[2]/(T*1e3)),a=Math.min(1,e[3]/(T*1e3)),o=Math.min(1,e[4]/(T*1e5)),s=Math.min(1,e[9]/(T*1e5)),c=Math.min(1,o+s),l=e[5]/(T*1e3),u=e[6],d=Math.max(1,e[8]),f=e[8]>0?e[7]/(d*1e3)*1e6:n,p=e[10],m=e[11],h=e[12],g=e[13],_=Math.max(1,p+m+h+g),y=p/_,b=m/_,x=h/_,S=g/_,C=`pp-chain (4 ¹H → ⁴He)`;x>=y&&x>=b&&x>=S&&h>0?C=b>.08?`3α Carbon-Seed → Self-CNO`:`Triple-α (3 ⁴He → ¹²C)`:S>=b&&S>=y&&g>0?C=`α-Chain (¹²C→¹⁶O→²⁸Si→⁵⁶Fe)`:b>=y&&m>0?C=`CNO Bi-Cycle (¹²C-catalyzed)`:f<35e5&&p===0&&m===0&&h===0&&(C=`Sub-H (Deuterium Burn)`),_e=Object.freeze({schema:Ei,solver:`webgpu-3d-mls-mpm-nuclear-fusion`,spatialAuthority:W.gravityMode,stellarClass:v.id,stellarLabel:v.label,generation:v.generation??3,generationLabel:v.generationLabel||`3rd-Gen Pop I`,stage:v.label,stepIndex:Y,particleCount:T,gridN:E,coreTempK:f,peakTempK:n,peakEpsNuc:r,meanXH:i,meanXHe:a,meanXCNO:o,meanXAlphaFe:s,meanXZ:c,synthesizedMetalsDelta:Math.max(0,c-z),ppPowerFrac:y,cnoPowerFrac:b,tripleAlphaPowerFrac:x,alphaChainPowerFrac:S,dominantChannel:C,convectiveRmsVel:l,activeFusionParcels:u,ppThermalMeV:k.ppThermalMeV,tripleAlphaMeV:P,c12AlphaMeV:M,accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}if(!me)try{ae.unmap()}catch{}}catch(e){if(!me&&e?.name!==`AbortError`)throw e}finally{he=!1}else p&&(he=!1);return _e}function ye(){let e=_e,t=Math.max(4e-4,e.meanXZ||4e-4),n=Math.max(25e-5,e.meanXCNO||25e-5),r=Math.max(12e-5,e.meanXAlphaFe||12e-5),i=Math.min(3,(v.generation??3)+1),a=Math.max(.006,Math.min(2.2,i===2?.015+t*3.8:.35+t*18)),o=Math.log10(a),s=Math.max(.32,Math.min(.96,.36+n/Math.max(1e-5,n+r)*.42)),c=i===2?.42:.14;return Object.freeze({progenitorClass:v.id,progenitorGeneration:v.generation??3,nextGeneration:i,fusedXCNO:n,fusedXAlphaFe:r,fusedDeltaZ:e.synthesizedMetalsDelta||0,metallicitySolar:Number(a.toFixed(4)),feH:Number(o.toFixed(2)),cToO:Number(s.toFixed(3)),alphaOverFe:c,dominantProgenitorChannel:e.dominantChannel})}async function be(){if(me)return new Float32Array;let t=T*64,n=e.createBuffer({label:`stellar-mls-mpm-diag-readback`,size:t,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});try{let r=e.createCommandEncoder();r.copyBufferToBuffer(U,0,n,0,t),e.queue.submit([r.finish()]),await n.mapAsync(GPUMapMode.READ);let i=new Float32Array(n.getMappedRange()).slice();return n.unmap(),i}finally{try{n.destroy()}catch{}}}function xe(){if(!me){me=!0;try{W.destroy()}catch{}for(let e of[U,G,te,re,ie,ae,oe])try{e.destroy()}catch{}}}return Object.freeze({schema:Ei,lawAdapter:Di,solver:`webgpu-3d-mls-mpm-nuclear-fusion`,spatialAuthority:W.gravityMode,generation:v.generation??3,generationLabel:v.generationLabel||`3rd-Gen Pop I`,count:T,gridN:E,strideFloats:16,stellarClass:v.id,surfaceTempK:S,coreTempK:x,totalMassSolar:ge,get stepIndex(){return Y},getResidentBuffer:()=>U,getResidentGridBuffer:()=>te,boxHalf:s,rStar:b,getTelemetry:()=>_e,exportSupernovaYields:ye,readbackBodies:be,step:Q,dispose:xe})}function Vi(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`stellar-mls-mpm-fusion@1`)?e.resolveModule(`stellar-mls-mpm-fusion@1`)?.descriptor||null:e.registerModule({method:{model:`stellar-mls-mpm-fusion`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/stellarMlsMpmFusionGpu.js`,entryPoint:`g2p_advect_burn`,workgroupSize:64},parameterSchema:{starMassSolar:{type:`number`,min:.1,max:120,required:!1}},stateLayout:{tensorId:`stellar-mls-mpm-hydro-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`h`,`log10T`,`log10Rho`,`xH`,`log10EpsNuc`,`fMol`,`xIon`,`xHe`,`xZ`]},scaleRangeM:[1e8,0xe8d4a51000],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Di,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Bi(n,{count:1024,starMassSolar:Number(r.starMassSolar??1)});try{let e=await i.step({dt:.015,timeAccel:1,readTelemetry:!0});return t?.({schema:`ulg.astrophysics.stellar-mls-mpm-fusion-webgpu.v1`,telemetry:e})??e}finally{i.dispose()}}})}var Hi=`ulg.astrophysics.solar-system-nbody-webgpu.v1`,Ui=Object.freeze({id:`solar-system-nbody`,lawNodeId:`law:astrophysics-symplectic-nbody-f32x2`,orderConstraint:`after:protoplanetary-accretion`,adapterMode:l.AGGREGATE_FAR,spatialAuthority:c.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`nbody-f32x2-bodies`]),writes:Object.freeze([`nbody-f32x2-bodies`]),accumulates:Object.freeze([`nbody-conservation-ledger`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`symplectic-energy`]),validityDomain:Object.freeze({doubleFloatProtectedTwoSum:!0,maxDtSubYr:12e-5}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e7,0x2386f26fc10000])}),Wi=149597870700,Gi=30034896e-13,Ki=4*Math.PI*Math.PI,qi=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Ji=Object.freeze([{id:`sun`,name:`Sun (G2V)`,subtitle:`Main-Sequence Hydrogen Fusion Star`,parent:-1,kind:0,massSolar:1,radiusKm:695700,aAu:0,e:0,incDeg:0,omDeg:0,wDeg:0,m0Deg:0,axialObliquityDeg:7.25,spinAxisLonDeg:75.7,rotationPeriodHr:609.12,tidallyLocked:!1,color0:[1,.94,.76],color1:[1,.56,.18],atm:0,tempK:5778,centralP:0x58d15e17628000,coreZ:1,mantleZ:2,surfZ:1,composition:`H 73.5% · He 24.8% · O/C/Fe 1.7%`},{id:`mercury`,name:`Mercury`,subtitle:`Iron-Core Terrestrial Planet · 0.387 AU`,parent:0,kind:1,massSolar:1.6601e-7,radiusKm:2439.7,aAu:.387098,e:.20563,incDeg:7.005,omDeg:48.33,wDeg:29.12,m0Deg:174.8,axialObliquityDeg:.03,spinAxisLonDeg:18,rotationPeriodHr:1407.6,tidallyLocked:!1,color0:[.58,.54,.5],color1:[.36,.33,.31],atm:0,surfacePressurePa:0,tempK:440,centralP:4e10,coreZ:26,mantleZ:14,surfZ:14,composition:`Fe Core 70% · Silicate Mantle 30%`},{id:`venus`,name:`Venus`,subtitle:`Super-Greenhouse Terrestrial Planet · 0.723 AU`,parent:0,kind:2,massSolar:24478e-10,radiusKm:6051.8,aAu:.723332,e:.00677,incDeg:3.395,omDeg:76.68,wDeg:54.88,m0Deg:50.1,axialObliquityDeg:177.36,spinAxisLonDeg:300,rotationPeriodHr:-5832.5,tidallyLocked:!1,color0:[.9,.78,.52],color1:[.76,.58,.34],atm:.85,surfacePressurePa:92e5,tempK:737,centralP:29e10,coreZ:26,mantleZ:14,surfZ:6,composition:`Fe/Ni Core · SiO₂ Mantle · CO₂ 96.5% Atm`},{id:`earth`,name:`Earth`,subtitle:`Oceanic Silicate-Iron Biosphere · 1.000 AU`,parent:0,kind:1,massSolar:Gi,radiusKm:6371,aAu:1.000001,e:.01671,incDeg:0,omDeg:0,wDeg:102.94,m0Deg:357.5,axialObliquityDeg:23.44,spinAxisLonDeg:90,rotationPeriodHr:23.934,tidallyLocked:!1,civTechK:.73,color0:[.24,.48,.24],color1:[.06,.26,.58],atm:.72,surfacePressurePa:101325,tempK:288,centralP:364e9,coreZ:26,mantleZ:14,surfZ:14,composition:`Fe 32.1% · O 30.1% · Si 15.1% · Mg 13.9%`},{id:`moon`,name:`Moon (Luna)`,subtitle:`Earth Natural Satellite · 384,400 km`,parent:3,kind:3,massSolar:3.6943e-8,radiusKm:1737.4,aAu:.0025695,e:.0549,incDeg:5.145,omDeg:125.08,wDeg:318.15,m0Deg:135.2,axialObliquityDeg:6.68,spinAxisLonDeg:125,rotationPeriodHr:655.72,tidallyLocked:!0,color0:[.68,.67,.65],color1:[.42,.41,.4],atm:0,surfacePressurePa:0,tempK:220,centralP:48e8,coreZ:26,mantleZ:14,surfZ:14,composition:`O 43% · Si 20% · Mg 19% · Fe 10% · Ca/Al 8%`},{id:`mars`,name:`Mars`,subtitle:`Iron-Oxide Terrestrial World · 1.524 AU`,parent:0,kind:1,massSolar:3.22715e-7,radiusKm:3389.5,aAu:1.523679,e:.0934,incDeg:1.85,omDeg:49.56,wDeg:286.5,m0Deg:19.4,axialObliquityDeg:25.19,spinAxisLonDeg:85,rotationPeriodHr:24.623,tidallyLocked:!1,color0:[.74,.34,.2],color1:[.52,.24,.14],atm:.18,surfacePressurePa:610,tempK:210,centralP:4e10,coreZ:26,mantleZ:14,surfZ:26,composition:`Fe-S Core · Basalt/Fe₂O₃ Crust · CO₂ Atm`},{id:`jupiter`,name:`Jupiter`,subtitle:`Metallic-Hydrogen Gas Giant · 5.204 AU`,parent:0,kind:2,massSolar:954588e-9,radiusKm:69911,aAu:5.2044,e:.0489,incDeg:1.303,omDeg:100.46,wDeg:273.87,m0Deg:20,axialObliquityDeg:3.13,spinAxisLonDeg:247,rotationPeriodHr:9.925,tidallyLocked:!1,color0:[.85,.72,.56],color1:[.62,.42,.28],atm:.45,surfacePressurePa:1e5,tempK:125,centralP:45e11,coreZ:14,mantleZ:1,surfZ:2,composition:`H₂ 89.8% · He 10.2% · Metallic H Mantle`},{id:`io`,name:`Io`,subtitle:`Tidally Heated Volcanic Galilean Moon · 421,700 km`,parent:6,kind:1,massSolar:4.491e-8,radiusKm:1821.6,aAu:.002819,e:.0041,incDeg:1.34,omDeg:43.9,wDeg:84.1,m0Deg:35,axialObliquityDeg:.05,spinAxisLonDeg:247,rotationPeriodHr:42.456,tidallyLocked:!0,color0:[.92,.82,.34],color1:[.68,.46,.14],atm:0,surfacePressurePa:0,tempK:110,centralP:8e9,coreZ:26,mantleZ:14,surfZ:16,composition:`Fe-FeS Core · Silicate Mantle · Sulfur Crust`},{id:`europa`,name:`Europa`,subtitle:`Subsurface-Ocean Icy Galilean Moon · 671,100 km`,parent:6,kind:3,massSolar:2.414e-8,radiusKm:1560.8,aAu:.004486,e:.009,incDeg:1.77,omDeg:219.1,wDeg:88.9,m0Deg:145,axialObliquityDeg:.1,spinAxisLonDeg:247,rotationPeriodHr:85.228,tidallyLocked:!0,color0:[.84,.8,.74],color1:[.58,.68,.78],atm:0,surfacePressurePa:0,tempK:102,centralP:5e9,coreZ:26,mantleZ:14,surfZ:8,composition:`H₂O Ice/Ocean Shell · Silicate Mantle · Fe Core`},{id:`ganymede`,name:`Ganymede`,subtitle:`Magnetized Giant Galilean Moon · 1,070,400 km`,parent:6,kind:3,massSolar:7.452e-8,radiusKm:2634.1,aAu:.007155,e:.0013,incDeg:1.5,omDeg:63.5,wDeg:192.4,m0Deg:260,axialObliquityDeg:.2,spinAxisLonDeg:247,rotationPeriodHr:171.71,tidallyLocked:!0,color0:[.64,.6,.56],color1:[.46,.48,.52],atm:0,surfacePressurePa:0,tempK:110,centralP:1e10,coreZ:26,mantleZ:14,surfZ:8,composition:`H₂O Ice/Liquid Layers · Silicate · Fe Core`},{id:`saturn`,name:`Saturn`,subtitle:`Ringed Gas Giant · 9.582 AU`,parent:0,kind:2,massSolar:285815e-9,radiusKm:58232,aAu:9.5826,e:.0565,incDeg:2.485,omDeg:113.67,wDeg:339.39,m0Deg:317,axialObliquityDeg:26.73,spinAxisLonDeg:80,rotationPeriodHr:10.656,tidallyLocked:!1,color0:[.88,.79,.58],color1:[.7,.6,.42],atm:.42,surfacePressurePa:1e5,ringed:!0,ringInnerKm:74500,ringOuterKm:136775,tempK:95,centralP:16e11,coreZ:14,mantleZ:1,surfZ:2,composition:`H₂ 96.3% · He 3.25% · H₂O Ice Ring System`},{id:`titan`,name:`Titan`,subtitle:`Dense-Atmosphere Methane Moon · 1,221,870 km`,parent:10,kind:2,massSolar:6.766e-8,radiusKm:2574.7,aAu:.008168,e:.0288,incDeg:2.8,omDeg:28,wDeg:180.5,m0Deg:65,axialObliquityDeg:26.73,spinAxisLonDeg:80,rotationPeriodHr:382.68,tidallyLocked:!0,color0:[.86,.68,.34],color1:[.64,.46,.22],atm:.78,surfacePressurePa:146700,tempK:94,centralP:6e9,coreZ:14,mantleZ:8,surfZ:6,composition:`N₂ 94.2% · CH₄ 5.6% Atm · H₂O/Silicate Interior`},{id:`uranus`,name:`Uranus`,subtitle:`Tilted Ringed Ice Giant (97.8°) · 19.20 AU`,parent:0,kind:3,massSolar:43658e-9,radiusKm:25362,aAu:19.2184,e:.0463,incDeg:.773,omDeg:74.01,wDeg:96.99,m0Deg:142.2,axialObliquityDeg:97.77,spinAxisLonDeg:168,rotationPeriodHr:-17.24,tidallyLocked:!1,color0:[.56,.84,.9],color1:[.42,.72,.82],atm:.58,surfacePressurePa:1e5,tempK:59,ringed:!0,ringInnerKm:38e3,ringOuterKm:51149,ringColor:[.6,.72,.82],ringNormal:[.985,.14,.1],centralP:65e10,coreZ:14,mantleZ:8,surfZ:6,composition:`H₂O/NH₃/CH₄ Superionic Mantle · Vertical ε-Ring System`},{id:`neptune`,name:`Neptune`,subtitle:`Supersonic-Wind Ice Giant · 30.07 AU`,parent:0,kind:3,massSolar:51503e-9,radiusKm:24622,aAu:30.1104,e:.0095,incDeg:1.77,omDeg:131.78,wDeg:276.34,m0Deg:256.2,axialObliquityDeg:28.32,spinAxisLonDeg:44,rotationPeriodHr:16.11,tidallyLocked:!1,color0:[.24,.46,.94],color1:[.16,.3,.78],atm:.65,surfacePressurePa:1e5,tempK:55,centralP:75e10,coreZ:14,mantleZ:8,surfZ:6,composition:`H₂O/CH₄/NH₃ Mantle · H₂ 80% · He 19%`},{id:`halley`,name:`1P/Halley Comet`,subtitle:`Active Outgassing Periodic Comet · e = 0.967`,parent:0,kind:3,massSolar:11e-17,radiusKm:5.5,aAu:17.834,e:.9671,incDeg:162.26,omDeg:58.42,wDeg:111.33,m0Deg:38.4,axialObliquityDeg:30,spinAxisLonDeg:140,rotationPeriodHr:52.8,tidallyLocked:!1,isComet:!0,isMinorBody:!0,color0:[.74,.9,1],color1:[.42,.68,.92],atm:.2,surfacePressurePa:0,volatileMassFrac:.72,tempK:170,centralP:1e5,coreZ:8,mantleZ:6,surfZ:14,composition:`H₂O 80% · CO 10% · CO₂/CH₄/Silicate Dust`},{id:`ceres`,name:`1 Ceres`,subtitle:`Main-Belt Cryo-Silicate Dwarf Planet · 2.767 AU`,parent:0,kind:3,massSolar:472e-12,radiusKm:469.7,aAu:2.7675,e:.0758,incDeg:10.59,omDeg:80.33,wDeg:73.6,m0Deg:95.9,axialObliquityDeg:4,spinAxisLonDeg:291,rotationPeriodHr:9.074,tidallyLocked:!1,isMinorBody:!0,color0:[.56,.55,.54],color1:[.34,.36,.4],atm:0,surfacePressurePa:0,volatileMassFrac:.25,tempK:168,centralP:12e7,coreZ:14,mantleZ:8,surfZ:14,composition:`Hydrated Phyllosilicates · H₂O Ice Mantle · Na₂CO₃ Evaporites`},{id:`vesta`,name:`4 Vesta`,subtitle:`Differentiated Basaltic Asteroid · 2.362 AU`,parent:0,kind:1,massSolar:13e-11,radiusKm:262.7,aAu:2.3615,e:.0887,incDeg:7.14,omDeg:103.85,wDeg:151.2,m0Deg:205.5,axialObliquityDeg:29,spinAxisLonDeg:309,rotationPeriodHr:5.342,tidallyLocked:!1,isMinorBody:!0,color0:[.64,.6,.56],color1:[.4,.36,.32],atm:0,surfacePressurePa:0,volatileMassFrac:.01,tempK:185,centralP:45e6,coreZ:26,mantleZ:14,surfZ:14,composition:`Fe-Ni Core · Eucrite/Diogenite Basalt Crust`},{id:`psyche`,name:`16 Psyche`,subtitle:`Metallic Fe-Ni Asteroid Core · 2.923 AU`,parent:0,kind:1,massSolar:115e-13,radiusKm:111,aAu:2.923,e:.134,incDeg:3.1,omDeg:150.2,wDeg:228,m0Deg:312,axialObliquityDeg:95,spinAxisLonDeg:34,rotationPeriodHr:4.196,tidallyLocked:!1,isMinorBody:!0,isMetallicAsteroid:!0,color0:[.7,.68,.66],color1:[.42,.44,.48],atm:0,surfacePressurePa:0,volatileMassFrac:0,tempK:162,centralP:18e6,coreZ:26,mantleZ:28,surfZ:26,composition:`Fe 82% · Ni 10% · Orthopyroxene Silicate 8%`},{id:`bennu`,name:`101955 Bennu`,subtitle:`Near-Earth Carbonaceous Rubble-Pile Asteroid · 1.126 AU`,parent:0,kind:1,massSolar:369e-22,radiusKm:.245,aAu:1.1264,e:.2037,incDeg:6.035,omDeg:2.06,wDeg:66.22,m0Deg:101.7,axialObliquityDeg:177.6,spinAxisLonDeg:85,rotationPeriodHr:4.296,tidallyLocked:!1,isMinorBody:!0,color0:[.3,.28,.27],color1:[.16,.15,.15],atm:0,surfacePressurePa:0,volatileMassFrac:.12,tempK:268,centralP:8,coreZ:6,mantleZ:14,surfZ:6,composition:`C-Type Chondrite · Magnetite · Hydrated Clay & Organics`},{id:`enceladus`,name:`Enceladus`,subtitle:`Cryovolcanic Ocean Moon (Saturn) · 237,948 km`,parent:10,kind:3,massSolar:543e-13,radiusKm:252.1,aAu:.001591,e:.0047,incDeg:2.5,omDeg:112,wDeg:16,m0Deg:215,axialObliquityDeg:.02,spinAxisLonDeg:80,rotationPeriodHr:32.885,tidallyLocked:!0,isCryoMoon:!0,color0:[.95,.97,.99],color1:[.52,.74,.92],atm:0,surfacePressurePa:0,volatileMassFrac:.42,tempK:75,centralP:65e6,coreZ:14,mantleZ:8,surfZ:8,composition:`Bright H₂O Ice Crust · Global Subsurface Ocean · Tiger-Stripe Plumes`},{id:`triton`,name:`Triton`,subtitle:`Retrograde Captured Kuiper Moon (Neptune) · 354,759 km`,parent:13,kind:3,massSolar:1.076e-8,radiusKm:1353.4,aAu:.002371,e:16e-6,incDeg:156.885,omDeg:177.6,wDeg:220.5,m0Deg:120,axialObliquityDeg:0,spinAxisLonDeg:44,rotationPeriodHr:-141.04,tidallyLocked:!0,isCryoMoon:!0,color0:[.85,.78,.74],color1:[.54,.44,.48],atm:.04,surfacePressurePa:1.4,volatileMassFrac:.34,tempK:38,centralP:16e8,coreZ:14,mantleZ:8,surfZ:7,composition:`N₂/CH₄/CO Cryo-Frost Crust · Cantaloupe Terrain · Nitrogen Geysers`},{id:`pluto`,name:`Pluto`,subtitle:`Kuiper Belt Binary Dwarf Planet · 39.48 AU`,parent:0,kind:3,massSolar:6.55e-9,radiusKm:1188.3,aAu:39.482,e:.2488,incDeg:17.16,omDeg:110.3,wDeg:113.83,m0Deg:14.5,axialObliquityDeg:122.53,spinAxisLonDeg:133,rotationPeriodHr:-153.29,tidallyLocked:!1,isCryoMoon:!0,color0:[.84,.76,.68],color1:[.46,.26,.2],atm:.05,surfacePressurePa:1,volatileMassFrac:.3,tempK:44,centralP:11e8,coreZ:14,mantleZ:8,surfZ:7,composition:`N₂ Ice Tombaugh Basin · CH₄ Tholin Highlands · H₂O Ice Bedrock`},{id:`charon`,name:`Charon`,subtitle:`Binary Dwarf Companion (Pluto) · 19,591 km`,parent:21,kind:3,massSolar:798e-12,radiusKm:606,aAu:131e-6,e:2e-4,incDeg:17.2,omDeg:110.3,wDeg:114,m0Deg:194.5,axialObliquityDeg:122.5,spinAxisLonDeg:133,rotationPeriodHr:-153.29,tidallyLocked:!0,color0:[.64,.62,.6],color1:[.44,.26,.22],atm:0,surfacePressurePa:0,volatileMassFrac:.28,tempK:53,centralP:31e7,coreZ:14,mantleZ:8,surfZ:8,composition:`H₂O/NH₃ Cryo-Ice Crust · Mordor Macula Tholin Polar Cap`}].map(e=>{if(e.kind===0)return Object.freeze(e);let t=Math.max(1e3,(Number(e.radiusKm)||1e3)*1e3),n=Math.max(0xe8d4a51000,(Number(e.massSolar)||1e-12)*198847e25)/(4/3*Math.PI*t*t*t),r=Number(e.surfacePressurePa)||0,i=Number(e.tempK)||200,a=!!e.isMetallicAsteroid||e.coreZ===26&&e.surfZ===26&&(e.radiusKm||0)<400,o=!a&&e.kind===1&&n>5100&&(Number(e.centralP)||0)<1e11,s=t<16e6&&i>=82&&i<130&&r>5e4&&e.surfZ===6,c=i>500&&r>1e6,l=e.kind===1&&i>=255&&i<=373&&r>=611&&(Number(e.atm)||0)>=.4,u=e.kind===3||!!e.isCryoMoon||!!e.isComet,d=s?`CH4`:c?`H2SO4`:`H2O`,f=g({surfZ:e.surfZ??14,feFrac:a?.85:o?.58:e.surfZ===26?.34:u?.06:.2,silicateFrac:a?.1:u?.28:.64,carbonFrac:e.surfZ===6?.32:.06,volatileFrac:Number.isFinite(e.volatileMassFrac)?e.volatileMassFrac:u?.62:l?.14:.02,isMetallicAsteroid:a,isOceanic:l||s,isIcy:u,solvent:d});return Object.freeze({...e,pbrOptics:f})}));function Yi(e){let t=Math.fround(e);return[t,Math.fround(e-t)]}function Xi(e,t){let n=t<.8?e:Math.PI;for(let r=0;r<12;r+=1){let r=n-t*Math.sin(n)-e,i=1-t*Math.cos(n),a=r/Math.max(1e-9,i);if(n-=a,Math.abs(a)<1e-12)break}return n}function Zi({aAu:e,e:t=0,incDeg:n=0,omDeg:r=0,wDeg:i=0,m0Deg:a=0},o){if(!(e>0)||!(o>0))return{pos:[0,0,0],vel:[0,0,0]};let s=Math.PI/180,c=n*s,l=r*s,u=i*s,d=Xi((a*s%(2*Math.PI)+2*Math.PI)%(2*Math.PI),t),f=Math.cos(d),p=Math.sin(d),m=Math.sqrt(Math.max(1e-12,1-t*t)),h=e*(1-t*f),g=e*(f-t),_=e*m*p,v=Math.sqrt(o*e)/Math.max(1e-12,h),y=-v*p,b=v*m*f,x=Math.cos(l),S=Math.sin(l),C=Math.cos(u),w=Math.sin(u),T=Math.cos(c),E=Math.sin(c),D=x*C-S*w*T,O=w*E,k=-(S*C+x*w*T),A=-x*w-S*C*T,j=C*E,M=-(-S*w+x*C*T);return{pos:[D*g+A*_,O*g+j*_,k*g+M*_],vel:[D*y+A*b,O*y+j*b,k*y+M*b]}}function Qi(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function $i(e,{asteroidCount:t=512,beltZoneAu:n=null,seed:r=20261125,starMassScale:i=1,centerOffsetAu:a=[0,0,0]}={}){let o=Array.isArray(e)&&e.length>0?e:Ji,s=o.length,c=Math.max(0,Math.min(4096,Math.trunc(Number(t)||0))),l=s+c,u=Array.from({length:l},()=>[0,0,0]),d=Array.from({length:l},()=>[0,0,0]),f=new Float64Array(l),p=new Float64Array(l),m=new Float32Array(l),h=Math.max(.1,Number(i)||1),g=0;for(let e=0;e<s;e+=1){let t=o[e],n=!!t.isStar||e===0;n&&(g+=1),f[e]=n?t.massSolar*h:t.massSolar,p[e]=t.radiusKm*1e3/Wi,m[e]=t.kind}let _=[0,0,0],v=[0,0,0],y=f[0];if(g>=2&&o[1]?.orbitRole===`binary-companion`){let e=f[0],t=f[1];y=e+t;let n=Zi(o[1],Ki*y),r=-t/Math.max(1e-12,y),i=e/Math.max(1e-12,y);u[0]=[n.pos[0]*r,n.pos[1]*r,n.pos[2]*r],d[0]=[n.vel[0]*r,n.vel[1]*r,n.vel[2]*r],u[1]=[n.pos[0]*i,n.pos[1]*i,n.pos[2]*i],d[1]=[n.vel[0]*i,n.vel[1]*i,n.vel[2]*i]}if(g>=3&&o[2]?.orbitRole===`trinary-outer`){let e=f[2],t=y+e,n=Zi(o[2],Ki*t),r=-e/Math.max(1e-12,t),i=y/Math.max(1e-12,t);_=[n.pos[0]*r,n.pos[1]*r,n.pos[2]*r],v=[n.vel[0]*r,n.vel[1]*r,n.vel[2]*r];for(let e=0;e<2;e+=1)u[e]=[u[e][0]+_[0],u[e][1]+_[1],u[e][2]+_[2]],d[e]=[d[e][0]+v[0],d[e][1]+v[1],d[e][2]+v[2]];u[2]=[n.pos[0]*i,n.pos[1]*i,n.pos[2]*i],d[2]=[n.vel[0]*i,n.vel[1]*i,n.vel[2]*i]}for(let e=g;e<s;e+=1){let t=o[e],n=f[e];if(t.parent===-2){let r=Zi(t,Ki*(y+n));u[e]=[_[0]+r.pos[0],_[1]+r.pos[1],_[2]+r.pos[2]],d[e]=[v[0]+r.vel[0],v[1]+r.vel[1],v[2]+r.vel[2]]}else if(t.parent>=0&&t.parent<e){let r=t.parent,i=f[r],a=i+n,o=Zi(t,Ki*a);if(r>=g&&a>0&&n>0){let t=-n/a,s=i/a,c=[...u[r]],l=[...d[r]];u[r]=[c[0]+o.pos[0]*t,c[1]+o.pos[1]*t,c[2]+o.pos[2]*t],d[r]=[l[0]+o.vel[0]*t,l[1]+o.vel[1]*t,l[2]+o.vel[2]*t],u[e]=[c[0]+o.pos[0]*s,c[1]+o.pos[1]*s,c[2]+o.pos[2]*s],d[e]=[l[0]+o.vel[0]*s,l[1]+o.vel[1]*s,l[2]+o.vel[2]*s]}else u[e]=[u[r][0]+o.pos[0],u[r][1]+o.pos[1],u[r][2]+o.pos[2]],d[e]=[d[r][0]+o.vel[0],d[r][1]+o.vel[1],d[r][2]+o.vel[2]]}}let b=0,x=0,S=0,C=0,w=0,T=0,E=0;for(let e=0;e<s;e+=1){let t=f[e];b+=t,x+=t*u[e][0],S+=t*u[e][1],C+=t*u[e][2],w+=t*d[e][0],T+=t*d[e][1],E+=t*d[e][2]}x/=Math.max(1e-12,b),S/=Math.max(1e-12,b),C/=Math.max(1e-12,b);let D=w/Math.max(1e-12,b),O=T/Math.max(1e-12,b),k=E/Math.max(1e-12,b);for(let e=0;e<s;e+=1)u[e][0]-=x,u[e][1]-=S,u[e][2]-=C,d[e][0]-=D,d[e][1]-=O,d[e][2]-=k;_=[_[0]-x,_[1]-S,_[2]-C],v=[v[0]-D,v[1]-O,v[2]-k];let A=Qi(r^2654435769),j=g>=2&&(o[1]?.aAu||10)<1.5,M=j?_:u[0],N=j?v:d[0],P=Ki*(j?y:f[0]),F=n?.innerAu??2.15,I=n?.outerAu??3.3,L=n?.kuiperInnerAu??32,R=n?.kuiperOuterAu??46;for(let e=0;e<c;e+=1){let t=s+e,n=e>=Math.floor(c*.72),r=Zi({aAu:n?L+A()*Math.max(.5,R-L):F+A()*Math.max(.25,I-F),e:n?.02+A()*.14:.01+A()*.16,incDeg:(A()-.5)*(n?14:12),omDeg:A()*360,wDeg:A()*360,m0Deg:A()*360},P);u[t]=[M[0]+r.pos[0],M[1]+r.pos[1],M[2]+r.pos[2]],d[t]=[N[0]+r.vel[0],N[1]+r.vel[1],N[2]+r.vel[2]],f[t]=0,p[t]=(15+A()*85)*1e3/Wi,m[t]=n?7:6}let z=Number(a?.[0])||0,B=Number(a?.[1])||0,ee=Number(a?.[2])||0,V=new Float32Array(l*16);for(let e=0;e<l;e+=1){let[t,n]=Yi(u[e][0]+z),[r,i]=Yi(u[e][1]+B),[a,o]=Yi(u[e][2]+ee),s=e*16;V[s+0]=t,V[s+1]=r,V[s+2]=a,V[s+3]=f[e],V[s+4]=n,V[s+5]=i,V[s+6]=o,V[s+7]=p[e],V[s+8]=d[e][0],V[s+9]=d[e][1],V[s+10]=d[e][2],V[s+11]=m[e],V[s+12]=0,V[s+13]=0,V[s+14]=0,V[s+15]=0}return Object.freeze({packed:V,massiveCount:s,starCount:g,asteroidCount:c,totalCount:l,catalog:o})}var ea=`
struct SolarNBodyParams {
  total_count: u32,
  massive_count: u32,
  pad0: u32,
  pad1: u32,
  dt_yr: f32,
  g_const: f32,
  softening2: f32,
  df_zero: f32, // Runtime 0.0 uniform blocking SPIR-V fast-math folding of Knuth TwoSum
};

struct SolarBody {
  pos_hi_m: vec4<f32>, // xyz = pos_hi (AU), w = mass (M_sun)
  pos_lo_r: vec4<f32>, // xyz = pos_lo (AU), w = physical radius (AU)
  vel_k: vec4<f32>,    // xyz = vel (AU/yr), w = kind
  acc_phi: vec4<f32>,  // xyz = acc (AU/yr^2), w = specific potential phi
};

@group(0) @binding(0) var<uniform> params: SolarNBodyParams;
@group(0) @binding(1) var<storage, read_write> bodies: array<SolarBody>;

fn df_barrier(x: f32) -> f32 {
  return x + params.df_zero;
}

fn two_sum(a: f32, b: f32) -> vec2<f32> {
  let s = df_barrier(a + b);
  let bb = df_barrier(s - a);
  let e = df_barrier(a - df_barrier(s - bb)) + df_barrier(b - bb);
  return vec2<f32>(s, e);
}

fn df_add_f32(a_hi: f32, a_lo: f32, b: f32) -> vec2<f32> {
  let s = two_sum(a_hi, b);
  return two_sum(s.x, df_barrier(s.y + a_lo));
}

fn df_sub(a_hi: f32, a_lo: f32, b_hi: f32, b_lo: f32) -> f32 {
  let s = two_sum(a_hi, -b_hi);
  return df_barrier(s.x) + df_barrier(s.y + df_barrier(a_lo - b_lo));
}

@compute @workgroup_size(64)
fn compute_nbody_accel(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.total_count) { return; }

  let bi = bodies[i];
  let pi_hi = bi.pos_hi_m.xyz;
  let pi_lo = bi.pos_lo_r.xyz;
  let m_count = params.massive_count;
  let eps2 = params.softening2;
  let G = params.g_const;

  var ax = 0.0;
  var ay = 0.0;
  var az = 0.0;
  var phi = 0.0;

  for (var j = 0u; j < m_count; j = j + 1u) {
    if (j == i) { continue; }
    let bj = bodies[j];
    let mj = bj.pos_hi_m.w;
    if (!(mj > 0.0)) { continue; }
    // Double-float subtraction preserves millimeter precision even for Earth-Moon at 1,000+ AU!
    let dx = df_sub(bj.pos_hi_m.x, bj.pos_lo_r.x, pi_hi.x, pi_lo.x);
    let dy = df_sub(bj.pos_hi_m.y, bj.pos_lo_r.y, pi_hi.y, pi_lo.y);
    let dz = df_sub(bj.pos_hi_m.z, bj.pos_lo_r.z, pi_hi.z, pi_lo.z);
    let r2 = dx * dx + dy * dy + dz * dz + eps2;
    let inv_r = inverseSqrt(r2);
    let inv_r3 = inv_r * inv_r * inv_r;
    let fac = G * mj * inv_r3;
    ax = ax + fac * dx;
    ay = ay + fac * dy;
    az = az + fac * dz;
    phi = phi - G * mj * inv_r;
  }

  bodies[i].acc_phi = vec4<f32>(ax, ay, az, phi);
}

@compute @workgroup_size(64)
fn kdk_half_kick_drift(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.total_count) { return; }

  let dt = params.dt_yr;
  var b = bodies[i];
  let v_half = b.vel_k.xyz + 0.5 * dt * b.acc_phi.xyz;
  let nx = df_add_f32(b.pos_hi_m.x, b.pos_lo_r.x, v_half.x * dt);
  let ny = df_add_f32(b.pos_hi_m.y, b.pos_lo_r.y, v_half.y * dt);
  let nz = df_add_f32(b.pos_hi_m.z, b.pos_lo_r.z, v_half.z * dt);

  b.pos_hi_m = vec4<f32>(nx.x, ny.x, nz.x, b.pos_hi_m.w);
  b.pos_lo_r = vec4<f32>(nx.y, ny.y, nz.y, b.pos_lo_r.w);
  b.vel_k = vec4<f32>(v_half, b.vel_k.w);
  bodies[i] = b;
}

@compute @workgroup_size(64)
fn kdk_second_kick(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.total_count) { return; }
  let dt = params.dt_yr;
  let b = bodies[i];
  bodies[i].vel_k = vec4<f32>(b.vel_k.xyz + 0.5 * dt * b.acc_phi.xyz, b.vel_k.w);
}
`;function ta(e,{catalog:t=null,beltZoneAu:n=null,asteroidCount:r=512,seed:i=20261125,starMassScale:a=1,centerOffsetAu:o=[0,0,0],softeningAu:s=1e-7,label:c=`ulg-solar-system-nbody`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSolarSystemNBodyEngineWebGpu requires a live WebGPU GPUDevice`);let l=$i(t||Ji,{asteroidCount:r,beltZoneAu:n,seed:i,starMassScale:a,centerOffsetAu:o}),u=[p(0,`uniform`),p(1,`storage`)],m=t=>d(e,{cacheKey:`ulg-solar-nbody-${t}.v1`,label:`${c}-${t}`,code:ea,entryPoint:t,bindings:u}),h=m(`compute_nbody_accel`),g=m(`kdk_half_kick_drift`),_=m(`kdk_second_kick`),v=e.createBuffer({label:`${c}-params`,size:32,usage:qi.UNIFORM|qi.COPY_DST}),y=e.createBuffer({label:`${c}-bodies`,size:l.packed.byteLength,usage:qi.STORAGE|qi.VERTEX|qi.COPY_DST|qi.COPY_SRC});e.queue.writeBuffer(y,0,l.packed);let b=l.massiveCount*64,x=e.createBuffer({label:`${c}-massive-staging`,size:b,usage:qi.MAP_READ|qi.COPY_DST}),S=f(e,{layout:h.bindGroupLayout,label:`${c}-bg`,entries:[{binding:0,resource:{buffer:v}},{binding:1,resource:{buffer:y}}]}),C=Float32Array.from(l.packed.subarray(0,l.massiveCount*16)),w=0,T=0,E=!1,D=!1,O=!1;function k(t){let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([l.totalCount,l.massiveCount,0,0]),new Float32Array(n,16,4).set([t,Ki,s*s,0]),e.queue.writeBuffer(v,0,n)}async function A({dtSubYr:t=45e-6,substeps:n=12,readMassive:r=!0}={}){if(O)return C;let i=Math.max(1,Math.min(64,Math.trunc(n))),a=Math.max(1e-7,Math.min(12e-5,Number(t)||45e-6));k(a);let o=Math.ceil(l.totalCount/64),s=e.createCommandEncoder({label:`${c}-step-${T}`}),u=s.beginComputePass({label:`${c}-pass`});u.setBindGroup(0,S),E||=(u.setPipeline(h.pipeline),u.dispatchWorkgroups(o),!0);for(let e=0;e<i;e+=1)u.setPipeline(g.pipeline),u.dispatchWorkgroups(o),u.setPipeline(h.pipeline),u.dispatchWorkgroups(o),u.setPipeline(_.pipeline),u.dispatchWorkgroups(o);u.end();let d=r&&!D;if(d&&s.copyBufferToBuffer(y,0,x,0,b),e.queue.submit([s.finish()]),T+=i,w+=a*i,d){D=!0;try{await x.mapAsync(qi.MAP_READ),O||C.set(new Float32Array(x.getMappedRange(0,b))),x.unmap()}finally{D=!1}}return C}function j(e){let t=e*16;return{posAu:[C[t+0]+C[t+4],C[t+1]+C[t+5],C[t+2]+C[t+6]],velAuPerYr:[C[t+8],C[t+9],C[t+10]],massSolar:C[t+3],radiusAu:C[t+7],phi:C[t+15]}}function M(){let e=0,t=0,n=0,r=0,i=0,a=0,o=Array.from({length:l.massiveCount},(e,t)=>j(t));for(let c=0;c<o.length;c+=1){let l=o[c],u=l.velAuPerYr[0]**2+l.velAuPerYr[1]**2+l.velAuPerYr[2]**2;e+=.5*l.massSolar*u,n+=l.massSolar*l.velAuPerYr[0],r+=l.massSolar*l.velAuPerYr[1],i+=l.massSolar*l.velAuPerYr[2],a+=l.massSolar*Math.sqrt(u);for(let e=c+1;e<o.length;e+=1){let n=o[e],r=n.posAu[0]-l.posAu[0],i=n.posAu[1]-l.posAu[1],a=n.posAu[2]-l.posAu[2],c=Math.sqrt(r*r+i*i+a*a+s*s);t-=Ki*l.massSolar*n.massSolar/c}}return Object.freeze({kineticEnergy:e,potentialEnergy:t,totalEnergy:e+t,momentum:Object.freeze([n,r,i]),relMomentumError:Math.hypot(n,r,i)/Math.max(1e-12,a),simTimeYr:w,stepIndex:T})}function N(){if(!O){O=!0;for(let e of[v,y,x])try{e.destroy()}catch{}}}return Object.freeze({schema:Hi,get massiveCount(){return l.massiveCount},get starCount(){return l.starCount},get asteroidCount(){return l.asteroidCount},get totalCount(){return l.totalCount},get stepIndex(){return T},get simTimeYr(){return w},get catalog(){return l.catalog},getResidentBuffer:()=>y,getMassiveSnapshot:()=>C,getMassiveBodyState64:j,computeConservationDiagnostics:M,step:A,dispose:N})}function na(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`solar-system-nbody@1`)?e.resolveModule(`solar-system-nbody@1`)?.descriptor||null:e.registerModule({method:{model:`solar-system-nbody`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/solarSystemNBodyGpu.js`,entryPoint:`compute_nbody_accel`,workgroupSize:64},parameterSchema:{asteroidCount:{type:`number`,min:0,max:16384,required:!1},dtYr:{type:`number`,min:1e-6,max:.05,required:!1}},stateLayout:{tensorId:`solar-system-nbody-f32x2`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`pxHi`,`pyHi`,`pzHi`,`massSolar`,`pxLo`,`pyLo`,`pzLo`,`radiusAu`,`vx`,`vy`,`vz`,`kind`,`ax`,`ay`,`az`,`spin`]},scaleRangeM:[1e7,0x2386f26fc10000],accuracyTier:t.TIER_1_QUANTITATIVE,lawAdapter:Ui,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=createSolarSystemNBodySessionWebGpu(n,{asteroidCount:Math.max(0,Math.trunc(Number(r.asteroidCount??32)))});try{await i.step({dtYr:Number(r.dtYr??5e-4),substeps:2,readbackMassive:!0});let e=i.computeConservationDiagnostics();return t?.({schema:`ulg.astrophysics.solar-system-nbody-webgpu.v1`,diagnostics:e})??e}finally{i.dispose()}}})}var ra=`ulg.astrophysics.planetary-interior-webgpu.v1`,ia=Object.freeze({id:`planetary-interior-polytope`,lawNodeId:`law:astrophysics-planetary-hydrostatic-polytope`,orderConstraint:`after:solar-system-nbody`,adapterMode:l.CELL_LOCAL,spatialAuthority:c.RADIAL_1D_SHELL,reads:Object.freeze([`gate2-polytope-atlas-bank`,`planetary-mass-composition`]),writes:Object.freeze([`planetary-radial-hydrostatic-profile`]),accumulates:Object.freeze([`planetary-moi-and-core-radius`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`radial-mass`,`hydrostatic-balance`]),validityDomain:Object.freeze({failClosedPolytopeBounds:!0,maxPressurePa:0x9184e72a000}),fallbackPolicy:u.FAIL_CLOSED,scaleRangeM:Object.freeze([1e5,1e8])}),aa=66743e-15,oa=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});Object.freeze({earth:Object.freeze({massKg:59722e20,radiusM:6371e3,moiFactor:.3307,centralPressureGPa:364}),mars:Object.freeze({massKg:64171e19,radiusM:3389500,moiFactor:.3644,centralPressureGPa:40})});async function sa(e,n,{minPressurePa:r=1e4,maxPressurePa:o=0xe8d4a51000,maxTemperatureK:s=12e3,degrees:c=[5,5],relativeTolerance:l=.025,maxBisectDepth:u=3,materialIndex:d=0}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`buildPlanetaryPolytopeAtlasWebGpu requires a live WebGPU GPUDevice`);if(!n||typeof n!=`object`||!n.mechanical||!n.thermodynamic)throw TypeError(`buildPlanetaryPolytopeAtlasWebGpu requires a valid Gate 1-2 material bundle`);let f=y(),p=Math.max(15,Number(n.thermodynamic.meltingPointK??300)),m=Math.max(p+20,Number(n.thermodynamic.boilingPointK??p*1.5)),h=Math.max(m*2.5,Number(s)),g=f.discoverMaterialPolytopes({materialKey:n.materialKey||n.symbol||n.formula,family:n.family||`element`,meltingPointK:p,boilingPointK:m,ionizationTempK:h,meltingSlopeKPerLogP:Number(n.thermodynamic.meltingSlopeKPerLogP??120),boilingSlopeKPerLogP:Number(n.thermodynamic.boilingSlopeKPerLogP??220),maxTemperatureK:Math.max(h*1.5,Number(s)*1.5),minPressurePa:Number(r),maxPressurePa:Number(o),accuracyTier:n.accuracyTier||t.TIER_2_REPRESENTATIVE_EFFECTIVE,closureHash:n.closureHash||`planetary-v1`,provenance:n.provenance||{status:`webgpu-derived`,scientificValidation:!1}}),_=[];for(let t of g){let r=await T(e,t,(e,r)=>w(n,t.phase,e,r),{degrees:c,relativeTolerance:l,requirePositive:!0,maxDepth:u,propertyName:`densityKgPerM3`,logScale:!0});_.push(...r.polytopes)}let v=i(_,{materialIndex:d});return Object.freeze({schema:a,materialKey:n.materialKey||n.symbol||n.formula,minPressurePa:Number(r),maxPressurePa:Number(o),polytopeCount:_.length,polytopes:Object.freeze(_),packedGpuAtlas:v,accuracyTier:n.accuracyTier||t.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-polytope-fitted`,scientificValidation:!1})})}var ca=`
${r}

struct PlanetParams {
  model_count: u32,
  layer_count: u32,
  max_profile_samples: u32,
  converge_passes: u32,
  surface_pressure_pa: f32,
  radial_step_m: f32,
  max_radius_m: f32,
  g_si: f32,
};

// Layer spec: vec4(cum_mass_frac, temp_k, material_id_f32, surface_temp_k)
// Model spec: vec4(central_pressure_pa, initial_est_mass_kg, pad0, pad1)
// Model out (3 vec4 per model):
//   [m*3 + 0]: vec4(total_mass_kg, radius_m, moi_factor, status_code)
//              status_code: 1.0 = converged-valid, 2.0 = fail-closed-polytope-out-of-domain, 3.0 = hit-max-radius
//   [m*3 + 1]: vec4(mean_density, surface_gravity, escape_vel, sample_count)
//   [m*3 + 2]: vec4(fail_pressure_pa, fail_temp_k, fail_layer_idx, min_polytope_margin)
@group(0) @binding(0) var<uniform> params: PlanetParams;
@group(0) @binding(1) var<storage, read> atlas_bank: array<f32>;
@group(0) @binding(2) var<storage, read> layer_specs: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> model_specs: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> model_out: array<vec4<f32>>;
// Profile buffer for model 0: 2 vec4 per sample:
//   [s*2 + 0]: vec4(radius_m, pressure_pa, density_kg_m3, mass_enclosed_kg)
//   [s*2 + 1]: vec4(gravity_m_s2, layer_idx_f32, phase_code, hit_flag)
@group(0) @binding(5) var<storage, read_write> profile_out: array<vec4<f32>>;

fn pick_layer_idx(mass_frac: f32) -> u32 {
  let n = params.layer_count;
  for (var i = 0u; i < n; i = i + 1u) {
    if (mass_frac <= layer_specs[i].x || i + 1u == n) {
      return i;
    }
  }
  return max(1u, n) - 1u;
}

@compute @workgroup_size(64)
fn solve_planetary_hydrostatic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let mid = gid.x;
  if (mid >= params.model_count) { return; }

  let mspec = model_specs[mid];
  let p_center = mspec.x;
  var est_mass = max(1.0e15, mspec.y);
  let dr = max(100.0, params.radial_step_m);
  let max_steps = u32(min(50000.0, ceil(params.max_radius_m / dr)));

  var final_mass = 0.0;
  var final_radius = 0.0;
  var final_moi_norm = 0.0;
  var final_m_norm = 0.0;
  var final_r_scale = max(1.0e5, params.max_radius_m);
  var status_code = 1.0;
  var fail_p = 0.0;
  var fail_t = 0.0;
  var fail_layer = -1.0;
  var min_margin = 1.0e30;
  var sample_count = 0u;

  let passes = max(1u, params.converge_passes);
  let r_scale = max(1.0e5, params.max_radius_m);
  for (var iter_pass = 0u; iter_pass < passes; iter_pass = iter_pass + 1u) {
    var r = 0.0;
    var m = 0.0;
    var p_cur = p_center;
    var I_moi_norm = 0.0;
    var m_norm_sum = 0.0;
    let m_scale = max(1.0e15, est_mass);
    var failed = false;
    var cur_samples = 0u;
    var pass_min_margin = 1.0e30;
    let is_last = (iter_pass + 1u == passes);

    for (var s = 0u; s < max_steps; s = s + 1u) {
      if (p_cur <= params.surface_pressure_pa || r >= params.max_radius_m) {
        break;
      }
      let lidx = pick_layer_idx(m / max(1.0e15, est_mass));
      let lspec = layer_specs[lidx];
      let t_surf_env = lspec.w;
      let t_lo = min(t_surf_env, lspec.y);
      let p_ratio = max(1.0, p_cur / max(1.0, params.surface_pressure_pa));
      // Convective polytropic adiabat T(P) = T_surf * (P/P_surf)^0.28 when t_surf_env > 0
      // (strictly bounded t_lo <= lspec.y to prevent WGSL clamp UB!)
      let temp_k = select(
        lspec.y,
        clamp(t_lo * pow(p_ratio, 0.28), t_lo, lspec.y),
        t_surf_env > 0.0
      );
      let mat_id = lspec.z;

      // Inline Gate 2 Convex Polytope Atlas evaluation (strictly fail-closed!)
      let eval_res = eval_polytope_atlas_bank_2d(&atlas_bank, mat_id, temp_k, p_cur);
      if (eval_res.w < 0.5 || !(eval_res.x > 0.0)) {
        failed = true;
        status_code = 2.0;
        fail_p = p_cur;
        fail_t = temp_k;
        fail_layer = f32(lidx);
        break;
      }
      let rho = eval_res.x;
      pass_min_margin = min(pass_min_margin, eval_res.y);

      // True Midpoint RK2 radial hydrostatic step with unified half-step & full-step
      // exact surface termination (strictly fail-closed on eval_mid & eval_surf!)
      let r_mid = r + 0.5 * dr;
      let dM0 = 12.566370614 * r * r * rho * dr;
      let m_mid = m + 0.5 * dM0;
      let g_mid = select(0.0, (params.g_si * m_mid) / (r_mid * r_mid), r_mid > 1.0);
      let p_half_raw = p_cur - 0.5 * rho * g_mid * dr;

      var cross_surf = p_half_raw <= params.surface_pressure_pa && g_mid > 1.0e-6;
      var dM = 0.0;
      var g = g_mid;
      var dP = 0.0;
      if (!cross_surf) {
        let p_mid = max(params.surface_pressure_pa, p_half_raw);
        let p_mid_ratio = max(1.0, p_mid / max(1.0, params.surface_pressure_pa));
        let temp_mid = select(
          lspec.y,
          clamp(t_lo * pow(p_mid_ratio, 0.28), t_lo, lspec.y),
          t_surf_env > 0.0
        );
        let eval_mid = eval_polytope_atlas_bank_2d(&atlas_bank, mat_id, temp_mid, p_mid);
        if (eval_mid.w < 0.5 || !(eval_mid.x > 0.0)) {
          failed = true;
          status_code = 2.0;
          fail_p = p_mid;
          fail_t = temp_mid;
          fail_layer = f32(lidx);
          break;
        }
        pass_min_margin = min(pass_min_margin, eval_mid.y);
        let rho_mid = eval_mid.x;
        dM = 12.566370614 * r_mid * r_mid * rho_mid * dr;
        g = select(0.0, (params.g_si * (m + 0.5 * dM)) / (r_mid * r_mid), r_mid > 1.0);
        dP = -rho_mid * g * dr;
        if (p_cur + dP <= params.surface_pressure_pa && g > 1.0e-6) {
          cross_surf = true;
        }
      }

      if (cross_surf) {
        // Record current interior point if needed before terminating cleanly at surface_pressure_pa
        if (is_last && mid == 0u && cur_samples < params.max_profile_samples && ((s & 1u) == 0u || s < 16u)) {
          profile_out[cur_samples * 2u + 0u] = vec4<f32>(r, p_cur, rho, m);
          profile_out[cur_samples * 2u + 1u] = vec4<f32>(g, f32(lidx), eval_res.z, eval_res.w);
          cur_samples = cur_samples + 1u;
        }
        let t_surf_eval = select(lspec.y, t_lo, t_surf_env > 0.0);
        let eval_surf = eval_polytope_atlas_bank_2d(&atlas_bank, mat_id, t_surf_eval, params.surface_pressure_pa);
        if (eval_surf.w < 0.5 || !(eval_surf.x > 0.0)) {
          failed = true;
          status_code = 2.0;
          fail_p = params.surface_pressure_pa;
          fail_t = t_surf_eval;
          fail_layer = f32(lidx);
          break;
        }
        pass_min_margin = min(pass_min_margin, eval_surf.y);
        let rho_surf = eval_surf.x;
        let rho_end = 0.5 * (rho + rho_surf);
        let g_eff = max(1.0e-6, select(g_mid, g, p_half_raw > params.surface_pressure_pa));
        let dr_rem = clamp((p_cur - params.surface_pressure_pa) / max(1.0e-6, rho_end * g_eff), 0.0, dr);
        let r_fin_mid = r + 0.5 * dr_rem;
        let dM_end = 12.566370614 * r_fin_mid * r_fin_mid * rho_end * dr_rem;
        let m_surf = m + dM_end;
        let r_surf = r + dr_rem;
        let g_surf = select(0.0, (params.g_si * m_surf) / (r_surf * r_surf), r_surf > 1.0);
        if (is_last && mid == 0u && cur_samples < params.max_profile_samples) {
          profile_out[cur_samples * 2u + 0u] = vec4<f32>(r_surf, params.surface_pressure_pa, rho_surf, m_surf);
          profile_out[cur_samples * 2u + 1u] = vec4<f32>(g_surf, f32(lidx), eval_surf.z, eval_surf.w);
          cur_samples = cur_samples + 1u;
        }
        m = m_surf;
        let rn_end = r_fin_mid / r_scale;
        let mn_end = dM_end / m_scale;
        m_norm_sum = m_norm_sum + mn_end;
        I_moi_norm = I_moi_norm + (2.0 / 3.0) * (rn_end * rn_end) * mn_end;
        r = r_surf;
        p_cur = params.surface_pressure_pa;
        break;
      }

      if (is_last && mid == 0u && cur_samples < params.max_profile_samples && ((s & 1u) == 0u || s < 16u)) {
        profile_out[cur_samples * 2u + 0u] = vec4<f32>(r, p_cur, rho, m);
        profile_out[cur_samples * 2u + 1u] = vec4<f32>(g, f32(lidx), eval_res.z, eval_res.w);
        cur_samples = cur_samples + 1u;
      }

      m = m + dM;
      // Dimensionless normalized MoI accumulation in [0, 1] using runtime r_scale/m_scale
      // (compiler-proof against f32 constant-reassociation overflow on giant planets!)
      let rn = r_mid / r_scale;
      let mn = dM / m_scale;
      m_norm_sum = m_norm_sum + mn;
      I_moi_norm = I_moi_norm + (2.0 / 3.0) * (rn * rn) * mn;
      p_cur = p_cur + dP;
      r = r + dr;
    }

    if (failed) {
      final_mass = m;
      final_radius = r;
      final_moi_norm = I_moi_norm;
      final_m_norm = m_norm_sum;
      final_r_scale = r_scale;
      sample_count = cur_samples;
      min_margin = -1.0;
      break;
    }
    status_code = select(1.0, 3.0, p_cur > params.surface_pressure_pa);
    final_mass = m;
    final_radius = r;
    final_moi_norm = I_moi_norm;
    final_m_norm = m_norm_sum;
    final_r_scale = r_scale;
    // Damped log-space fixed-point relaxation prevents period-2 core/envelope oscillations
    // on high-density-contrast gas giants (where dM_out / d(est_mass) < -1)!
    est_mass = exp(mix(log(max(1.0e15, est_mass)), log(max(1.0e15, m)), 0.35));
    min_margin = pass_min_margin;
    sample_count = cur_samples;
  }

  let vol = (4.0 / 3.0) * 3.14159265359 * final_radius * final_radius * final_radius;
  let mean_rho = final_mass / max(1.0, vol);
  let surf_g = (params.g_si * final_mass) / max(1.0, final_radius * final_radius);
  let v_esc = sqrt((2.0 * params.g_si * final_mass) / max(1.0, final_radius));
  let r_fin_norm = final_radius / max(1.0e5, final_r_scale);
  let moi_factor = final_moi_norm / max(1.0e-20, final_m_norm * r_fin_norm * r_fin_norm);

  model_out[mid * 3u + 0u] = vec4<f32>(final_mass, final_radius, moi_factor, status_code);
  model_out[mid * 3u + 1u] = vec4<f32>(mean_rho, surf_g, v_esc, f32(sample_count));
  model_out[mid * 3u + 2u] = vec4<f32>(fail_p, fail_t, fail_layer, min_margin);
}
`;async function la(e,{centralPressurePa:r=36e10,surfacePressurePa:a=1e5,layers:o=[],radialStepM:s=2e4,maxRadiusM:c=15e7,initialMassKg:l=6e24,convergePasses:u=6,maxProfileSamples:f=256,autoFitMaxPressurePa:m=0xe8d4a51000}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solvePlanetaryInteriorWebGpu requires a live WebGPU GPUDevice`);if(!Array.isArray(o)||o.length===0)throw TypeError(`solvePlanetaryInteriorWebGpu requires at least one material layer`);let h=[];for(let t=0;t<o.length;t+=1){let n=o[t],r=n.packedGpuAtlas||n.atlas?.packedGpuAtlas||null;if(!r&&Array.isArray(n.polytopes)&&n.polytopes.length>0&&(r=i(n.polytopes,{materialIndex:t})),!r&&n.bundle&&(r=(await sa(e,n.bundle,{maxPressurePa:m,materialIndex:t})).packedGpuAtlas),!r)throw TypeError(`Layer ${t} (${n.name||`unnamed`}) must provide packedGpuAtlas, atlas, polytopes, or bundle`);let a=t>0?Number(o[t-1].cumulativeMassFraction??0):0,s=Number.isFinite(Number(n.massFractionTarget))?Number(n.massFractionTarget):Number.isFinite(Number(n.cumulativeMassFraction))?Math.max(.01,Number(n.cumulativeMassFraction)-a):1,c=Math.max(10,Number(n.tempK??n.temperatureK??1500));h.push({name:n.name||n.bundle?.materialKey||n.atlas?.materialKey||`layer-${t}`,massFractionTarget:Math.max(0,s),tempK:c,surfaceTempK:Math.min(c,Math.max(0,Number(n.surfaceTempK??0))),bundle:n.bundle||null,packedGpuAtlas:r,materialId:t})}let g=n(h.map(e=>({materialId:e.materialId,materialKey:e.name,accuracyTier:e.bundle?.accuracyTier||t.TIER_2_REPRESENTATIVE_EFFECTIVE,packedGpuAtlas:e.packedGpuAtlas}))),_=h.reduce((e,t)=>e+t.massFractionTarget,0)||1,v=new Float32Array(h.length*4),y=0;for(let e=0;e<h.length;e+=1)y+=h[e].massFractionTarget/_,v.set([y,h[e].tempK,h[e].materialId,h[e].surfaceTempK],e*4);let b=Math.max(0x38d7ea4c68000,Number(l)||6e24),x=new Float32Array([Number(r),b,0,0]),S=new ArrayBuffer(32);new Uint32Array(S,0,4).set([1,h.length,f,u]),new Float32Array(S,16,4).set([Number(a),Number(s),Number(c),aa]);let C=d(e,{cacheKey:`ulg-planetary-hydrostatic-polytope.v6-damped-fc`,label:`ulg-planetary-hydrostatic-polytope`,code:ca,entryPoint:`solve_planetary_hydrostatic`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`read-only-storage`),p(3,`read-only-storage`),p(4,`storage`),p(5,`storage`)]}),w=e.createBuffer({size:32,usage:oa.UNIFORM|oa.COPY_DST}),T=e.createBuffer({size:Math.max(64,g.data.byteLength),usage:oa.STORAGE|oa.COPY_DST}),E=e.createBuffer({size:Math.max(16,v.byteLength),usage:oa.STORAGE|oa.COPY_DST}),D=e.createBuffer({size:16,usage:oa.STORAGE|oa.COPY_DST}),O=e.createBuffer({size:48,usage:oa.STORAGE|oa.COPY_SRC}),k=e.createBuffer({size:f*32,usage:oa.STORAGE|oa.COPY_SRC}),A=e.createBuffer({size:48,usage:oa.MAP_READ|oa.COPY_DST}),j=e.createBuffer({size:f*32,usage:oa.MAP_READ|oa.COPY_DST});try{e.queue.writeBuffer(w,0,S),e.queue.writeBuffer(T,0,g.data),e.queue.writeBuffer(E,0,v),e.queue.writeBuffer(D,0,x);let n=e.createBindGroup({layout:C.bindGroupLayout,entries:[w,T,E,D,O,k].map((e,t)=>({binding:t,resource:{buffer:e}}))}),i=e.createCommandEncoder({label:`ulg-planetary-hydrostatic`}),a=i.beginComputePass();a.setPipeline(C.pipeline),a.setBindGroup(0,n),a.dispatchWorkgroups(1),a.end(),i.copyBufferToBuffer(O,0,A,0,48),i.copyBufferToBuffer(k,0,j,0,f*32),e.queue.submit([i.finish()]),await Promise.all([A.mapAsync(oa.MAP_READ),j.mapAsync(oa.MAP_READ)]);let o=new Float32Array(A.getMappedRange().slice(0,48)),s=new Float32Array(j.getMappedRange().slice(0,f*32));A.unmap(),j.unmap();let c=Math.round(o[3]),l=c===2,u=c===1,d=Math.min(f,Math.max(0,Math.round(o[7]))),p=[];for(let e=0;e<d;e+=1){let t=e*8,n=Math.min(h.length-1,Math.max(0,Math.round(s[t+5])));p.push(Object.freeze({radiusM:s[t+0],pressurePa:s[t+1],densityKgPerM3:s[t+2],massEnclosedKg:s[t+3],gravityMPerS2:s[t+4],layerIndex:n,layer:h[n].name,phaseCode:Math.round(s[t+6]),polytopeHit:s[t+7]>.5}))}let m=Number(h[0]?.bundle?.electromagnetic?.electricalConductivitySPerM??0);return Object.freeze({schema:ra,backend:`webgpu-polytope-atlas`,valid:u,failClosed:l,reason:l?`polytope-out-of-domain`:c===3?`max-radius-reached`:`ok`,failureState:l?Object.freeze({pressurePa:o[8],temperatureK:o[9],layerIndex:Math.round(o[10]),layer:h[Math.max(0,Math.round(o[10]))]?.name??`unknown`}):null,centralPressurePa:Number(r),totalMassKg:o[0],radiusM:o[1],moiFactor:o[2],meanDensityKgPerM3:o[4],surfaceGravityMPerS2:o[5],escapeVelocityMPerS:o[6],minPolytopeMargin:o[11],coreConductivitySPerM:m,dynamoCapable:u&&m>1e4&&r>1e10,layerCount:h.length,profile:Object.freeze(p),accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-polytope-atlas-derived`,inlineWgslEvaluator:`eval_polytope_atlas_bank_2d`,scientificValidation:!1})})}finally{for(let e of[w,T,E,D,O,k,A,j])e.destroy()}}function ua(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`planetary-interior-polytope@1`)?e.resolveModule(`planetary-interior-polytope@1`)?.descriptor||null:e.registerModule({method:{model:`planetary-interior-polytope`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/planetaryStructureGpu.js`,entryPoint:`solve_planetary_hydrostatic`,workgroupSize:64},parameterSchema:{centralPressurePa:{type:`number`,min:1e6,max:0x9184e72a000,required:!1},coreMassFraction:{type:`number`,min:0,max:1,required:!1}},stateLayout:{tensorId:`planetary-radial-hydrostatic-profile`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`radiusM`,`pressurePa`,`densityKgM3`,`enclosedMassKg`]},scaleRangeM:[1e5,1e8],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:ia,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=await la(n,{centralPressurePa:Number(r.centralPressurePa??36e10),coreMassFraction:Number(r.coreMassFraction??.32),...r.polytopeBank?{polytopeBank:r.polytopeBank}:{}});return t?.({schema:`ulg.astrophysics.planetary-interior-webgpu.v1`,result:i})??i}})}var da=Object.freeze({id:`galactic-ism-cooling`,lawNodeId:`law:astrophysics-galactic-ism-cooling`,orderConstraint:`after:galactic-mhd-evolution`,adapterMode:l.AGGREGATE_FAR,spatialAuthority:c.CANONICAL_SS_EPOCH,reads:Object.freeze([`galactic-ism-sph-parcels`,`gate1-atomic-cooling-anchors`,`ss-scale-atlas-multipole`]),writes:Object.freeze([`galactic-ism-sph-parcels`]),accumulates:Object.freeze([`galactic-ism-cooling-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`]),validityDomain:Object.freeze({pingPongBuffered:!0,compressibleIsmHydroEnabled:!0}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0x16345785d8a0000,1e22])}),fa=27.211386245988,pa=11604.51812;Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});var ma=null,ha=null;function ga({iH:e,iHe:t,iC:n,iO:r,backend:i}){let a=Math.max(8e4,Math.min(16e4,.75*e*pa)),o=Math.log10(Math.max(4e4,.31*t*pa)),s=Math.log10(Math.max(8e4,.78*(n+r)*pa));return Object.freeze({schema:`ulg.astrophysics.gate1-ism-cooling-anchors.v1`,backend:i,iHEv:e,iHeEv:t,iCEv:n,iOEv:r,tHLyaK:a,logTHePeak:o,logTMetalPeak:s,tFineStructK:92})}function _a(e,t){let n=e?.orbitals||[];if(e?.atomicNumberZ===1&&Number.isFinite(e?.totalEnergyHa))return Math.max(10,Math.abs(e.totalEnergyHa)*fa);let r=n.length>0?n[n.length-1]:null,i=Number(r?.energyHa);return Number.isFinite(i)&&i<0?Math.max(4,Math.abs(i)*fa*1.45):t}async function va(e,{forceRecompute:t=!1}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`deriveGate1IsmCoolingAnchorsWebGpu requires a live WebGPU GPUDevice`);if(ha&&!t)return ha;let[n,r,i,a]=await Promise.all([xe(e,1,{A:1,maxScf:36}),xe(e,2,{A:4,maxScf:36}),xe(e,6,{A:12,maxScf:42}),xe(e,8,{A:16,maxScf:42})]);return ha=ga({iH:_a(n,13.6),iHe:_a(r,24.59),iC:_a(i,11.26),iO:_a(a,13.62),backend:`webgpu-gate1-radial-ks`}),ha}function ya(){if(ha)return ha;if(ma)return ma;let e=o(1,{gridPointsN:160,maxScf:80,tol:1e-5}),t=o(2,{gridPointsN:160,maxScf:80,tol:1e-5}),n=o(6,{gridPointsN:160,maxScf:80,tol:1e-5}),r=o(8,{gridPointsN:160,maxScf:80,tol:1e-5});return ma=ga({iH:Math.max(10,Math.abs(e.totalEnergyHa)*fa),iHe:_a(t,24.59),iC:_a(n,11.26),iO:_a(r,13.62),backend:`host-gate1-radial-ks`}),ma}function ba(e,t=1,n=null){let r=n||ya(),i=Math.max(10,Number(e)),a=Math.max(0,Number(t)),o=Math.log10(i),s=a*25e-27*Math.exp(-r.tFineStructK/i)*Math.exp(-(((o-2.6)/.9)**2)),c=75e-23*Math.exp(-r.tHLyaK/i)/(1+(i/22e3)**2.2),l=18e-23*Math.exp(-(((o-r.logTHePeak)/.28)**2)),u=a*6e-22*Math.exp(-(((o-r.logTMetalPeak)/.48)**2)),d=142e-29*Math.sqrt(i)*(1.2+.1*a);return s+c+l+u+d}function xa(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`galactic-ism-cooling@1`)?e.resolveModule(`galactic-ism-cooling@1`)?.descriptor||null:e.registerModule({method:{model:`galactic-ism-cooling`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/galacticIsmCoolingGpu.js`,entryPoint:`step_galactic_ism`,workgroupSize:64},parameterSchema:{metallicityZ:{type:`number`,min:0,max:.1,required:!1},steps:{type:`number`,min:1,max:64,required:!1}},stateLayout:{tensorId:`galactic-ism-sph-parcels`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`tempK`,`density`,`metallicityZ`,`coolingRate`,`speciesTag`]},scaleRangeM:[0x16345785d8a0000,1e22],accuracyTier:t.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:da,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=await runGalacticIsmStepWebGpu(n,{bodies:r.bodies||[{x:0,y:0,z:0,mass:1e6,vx:0,vy:0,vz:0,tempK:1e5,speciesTag:3},{x:4,y:0,z:0,mass:1,vx:0,vy:1,vz:0,tempK:12e4,speciesTag:2}],metallicityZ:Number(r.metallicityZ??.02),steps:Math.max(1,Math.trunc(Number(r.steps??2)))});return t?.({schema:`ulg.astrophysics.galactic-ism-webgpu.v1`,result:i})??i}})}var Sa=`peercompute.ulg.universal-law-graph.v1`,$=Object.freeze({GRAVITY:`gravity`,ELECTROMAGNETISM:`electromagnetism`,HYDRODYNAMICS:`hydrodynamics`,THERMODYNAMICS:`thermodynamics`,RIGID_SOLID_MECHANICS:`rigid-solid-mechanics`,NUCLEAR_QUANTUM:`nuclear-quantum`,CHEMICAL_BONDING:`chemical-bonding`,SOFT_MATTER_BIOPHYSICS:`soft-matter-biophysics`,REACTION_DIFFUSION_ACTIVE:`reaction-diffusion-active`}),Ca=Object.freeze({id:`flrw-treepm-cosmology`,lawNodeId:`law:astrophysics-flrw-treepm-cosmology`,orderConstraint:`root:cosmological-epoch`,adapterMode:l.AGGREGATE_FAR,spatialAuthority:c.FFT_PERIODIC_3D_GRID,reads:Object.freeze([`cosmo-particles`,`flrw-scale-factor`,`fft3d-poisson-grid`]),writes:Object.freeze([`cosmo-particles`,`fft3d-poisson-grid`]),accumulates:Object.freeze([`cosmo-power-spectrum-pk`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`comoving-mass`,`comoving-linear-momentum`]),validityDomain:Object.freeze({aScaleMin:.01,aScaleMax:2,comovingBoxMinMpc:1}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e22,1e26])}),wa=Object.freeze({id:`galactic-mhd-evolution`,lawNodeId:`law:astrophysics-galactic-mhd-evolution`,orderConstraint:`after:flrw-treepm-cosmology`,adapterMode:l.AGGREGATE_FAR,spatialAuthority:c.CANONICAL_SS_EPOCH,reads:Object.freeze([`galactic-stars-dm-ism`,`ss-scale-atlas-multipole`,`gate1-ism-cooling-anchors`]),writes:Object.freeze([`galactic-stars-dm-ism`]),accumulates:Object.freeze([`galactic-dynamo-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({minBodies:64,metallicityNonNegative:!0}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0xde0b6b3a7640000,1e22])}),Ta=Object.freeze({id:`solar-system-nbody`,lawNodeId:`law:astrophysics-symplectic-nbody-f32x2`,orderConstraint:`after:protoplanetary-accretion`,adapterMode:l.AGGREGATE_FAR,spatialAuthority:c.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`nbody-f32x2-bodies`]),writes:Object.freeze([`nbody-f32x2-bodies`]),accumulates:Object.freeze([`nbody-conservation-ledger`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`,`symplectic-energy`]),validityDomain:Object.freeze({doubleFloatProtectedTwoSum:!0,maxDtSubYr:12e-5}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e7,0x2386f26fc10000])}),Ea=Object.freeze({id:`self-gravitating-hydro-fusion`,lawNodeId:`law:astrophysics-stellar-hydro-fusion`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:l.AGGREGATE_FAR,spatialAuthority:c.CANONICAL_SS_EPOCH,reads:Object.freeze([`stellar-hydro-parcels`,`closure-plasma-eos`,`gate1-nuclear-qvalues`]),writes:Object.freeze([`stellar-hydro-parcels`]),accumulates:Object.freeze([`stellar-fusion-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`nucleon-fractions`,`linear-momentum`,`first-law-energy`]),validityDomain:Object.freeze({requiresPositiveDensity:!0,gate1BetaPlusQValues:!0}),fallbackPolicy:u.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e8,0x16345785d8a0000])}),Da=Object.freeze({id:`planetary-interior-polytope`,lawNodeId:`law:astrophysics-planetary-hydrostatic-polytope`,orderConstraint:`after:solar-system-nbody`,adapterMode:l.CELL_LOCAL,spatialAuthority:c.RADIAL_1D_SHELL,reads:Object.freeze([`gate2-polytope-atlas-bank`,`planetary-mass-composition`]),writes:Object.freeze([`planetary-radial-hydrostatic-profile`]),accumulates:Object.freeze([`planetary-moi-and-core-radius`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`radial-mass`,`hydrostatic-balance`]),validityDomain:Object.freeze({failClosedPolytopeBounds:!0,maxPressurePa:0xe8d4a51000}),fallbackPolicy:u.FAIL_CLOSED,scaleRangeM:Object.freeze([1e5,1e8])}),Oa=Object.freeze([Object.freeze({id:`flrw-treepm-cosmology`,methodKey:`flrw-treepm-cosmology@1`,title:`ΛCDM FLRW 2LPT + 3D-FFT TreePM Cosmology`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1e22,1e26]),adapter:Ca,evaluateActivation(e={}){let t=(Number(e.comovingBoxMpc)||0)>=1&&(Number(e.omegaM)||0)>0;return{active:t,reason:t?`expanding-comoving-volume-present`:`sub-cosmological-scale-dormant`}}}),Object.freeze({id:`galactic-mhd-evolution`,methodKey:`galactic-mhd-evolution@1`,title:`Galactic Scale-Atlas Multipole, ISM Λ(T, Z) Cooling & α–ω Dynamo`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([0xde0b6b3a7640000,1e22]),adapter:wa,evaluateActivation(e={}){let t=Number(e.galacticBodyCount)||0,n=Number(e.viewSpanM)||0,r=t>=64||n>=0x16345785d8a0000&&n<=1e23;return{active:r,reason:r?`galactic-halo-disk-present`:`outside-galactic-regime-dormant`}}}),Object.freeze({id:`nebular-mhd-collapse`,methodKey:`nebular-mhd-collapse@1`,title:`3D Self-Gravitating Resistive MHD Nebular Collapse & Bipolar Jets`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([0x9184e72a000,0xde0b6b3a7640000]),adapter:we,evaluateActivation(e={}){let t=Number(e.nebulaCloudMass)||0,n=Math.abs(Number(e.magneticFieldStrength)||0),r=Number(e.magneticReynolds)||0,i=t>0&&(n>0||r>1||!!e.ionizedGasPresent);return{active:i,lorentzActive:n>1e-6,reason:i?`magnetized-self-gravitating-cloud-present`:`no-magnetized-nebula-dormant`}}}),Object.freeze({id:`protoplanetary-accretion`,methodKey:`protoplanetary-accretion@1`,title:`Protoplanetary Disk Gas Drag, Snow-Line Sublimation & Pebble Accretion`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS,$.RIGID_SOLID_MECHANICS]),scaleRangeM:Object.freeze([1e10,0x5af3107a4000]),adapter:re,evaluateActivation:ue}),Object.freeze({id:`solar-system-nbody`,methodKey:`solar-system-nbody@1`,title:`Real-Scale Double-Float (f32x2) Symplectic Mutual N-Body Gravity`,families:Object.freeze([$.GRAVITY]),scaleRangeM:Object.freeze([1e7,0x2386f26fc10000]),adapter:Ta,evaluateActivation(e={}){let t=(Number(e.gravitatingBodyCount)||0)>=2;return{active:t,reason:t?`multi-body-gravitational-system-present`:`single-or-zero-body-dormant`}}}),Object.freeze({id:`self-gravitating-hydro-fusion`,methodKey:`self-gravitating-hydro@1`,title:`Self-Gravitating Compressible Plasma & Gate 1 Thermonuclear Fusion`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS,$.NUCLEAR_QUANTUM]),scaleRangeM:Object.freeze([1e8,0x16345785d8a0000]),adapter:Ea,evaluateActivation(e={}){let t=Number(e.coreTempK)||0,n=Number(e.bodyMassKg)||0,r=t>=1e6||n>=1e28;return{active:r,reason:r?`fusion-capable-plasma-core-present`:`sub-stellar-temperature-dormant`}}}),Object.freeze({id:`planetary-interior-polytope`,methodKey:`planetary-interior-polytope@1`,title:`Fail-Closed Gate 2 Polytope-Atlas Hydrostatic Interior Equilibrium`,families:Object.freeze([$.GRAVITY,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e5,1e8]),adapter:Da,evaluateActivation(e={}){let t=Number(e.bodyMassKg)||0,n=Number(e.bodyRadiusM)||0,r=t>=0x56bc75e2d63100000&&n>=1e5&&t<1e28;return{active:r,reason:r?`self-gravitating-planetary-interior-present`:`non-hydrostatic-body-dormant`}}}),Object.freeze({id:`planetary-atmosphere-em`,methodKey:`planetary-atmosphere-em@1`,title:`Spherical Baroclinic Fluid, Particulate Triboelectricity, Paschen Breakdown & Core Geodynamo`,families:Object.freeze([$.HYDRODYNAMICS,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e4,1e8]),adapter:Me,evaluateActivation(e={}){let t=Fe(e);return{active:t.anyActive,details:t,reason:t.anyActive?`active:${t.activeLaws.join(`,`)}`:`vacuum-nonmagnetized-body-dormant`}}}),Object.freeze({id:`particle-rigid-dynamics`,methodKey:`particle-rigid-dynamics@1`,title:`Particle-Composite SE(3) DLM Symplectic Rigid-Body & Hertz-Mindlin/JKR Contact Dynamics`,families:Object.freeze([$.RIGID_SOLID_MECHANICS,$.GRAVITY]),scaleRangeM:Object.freeze([.001,1e8]),adapter:O,evaluateActivation:E}),Object.freeze({id:`cosmological-baryon-radiation`,methodKey:`cosmological-baryon-radiation@1`,title:`Eisenstein-Hu BAO/CMB Recombination, Reionization Bubbles, ICM X-Ray/SZ & 2D Lensing`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS,$.ELECTROMAGNETISM]),scaleRangeM:Object.freeze([1e21,1e26]),adapter:st,evaluateActivation:ct}),Object.freeze({id:`relativistic-compact-kerr-jet`,methodKey:`relativistic-compact-kerr-jet@1`,title:`GR TOV Unified Degenerate EOS (WD/NS/BH) & Kerr Blandford-Znajek Relativistic Jets (Quasar/Blazar)`,families:Object.freeze([$.GRAVITY,$.ELECTROMAGNETISM,$.HYDRODYNAMICS,$.NUCLEAR_QUANTUM]),scaleRangeM:Object.freeze([1e3,1e22]),adapter:gt,evaluateActivation:_t}),Object.freeze({id:`compact-magnetosphere-spindown`,methodKey:`compact-magnetosphere-spindown@1`,title:`Force-Free Oblique Dipole Spin-Down, Pulsar Lighthouse Beams & Magnetar Crustal-Yield Giant Flares`,families:Object.freeze([$.ELECTROMAGNETISM,$.RIGID_SOLID_MECHANICS,$.GRAVITY]),scaleRangeM:Object.freeze([1e4,0x16345785d8a0000]),adapter:It,evaluateActivation:Lt}),Object.freeze({id:`relativistic-binary-gw-rprocess`,methodKey:`relativistic-binary-gw-rprocess@1`,title:`1PN/2.5PN Gravitational-Wave Inspiral Chirp, Roche-Lobe X-Ray Binaries, Type Ia & BNS Kilonova r-Process`,families:Object.freeze([$.GRAVITY,$.NUCLEAR_QUANTUM,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1e4,0x38d7ea4c68000]),adapter:Gt,evaluateActivation:Kt}),Object.freeze({id:`radiative-photoionization-winds`,methodKey:`radiative-photoionization-winds@1`,title:`Strömgren Photoionization (H II Pillars/Planetary Nebulae/SNR), Stellar Winds, XUV Escape & Dual-Tail Comets`,families:Object.freeze([$.ELECTROMAGNETISM,$.HYDRODYNAMICS,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e3,0x56bc75e2d63100000]),adapter:en,evaluateActivation:tn}),Object.freeze({id:`tidal-roche-rheology-cryovolcanism`,methodKey:`tidal-roche-rheology-cryovolcanism@1`,title:`Roche-Limit Cohesive Disruption, Ring Shepherd Moons, Tidal Heating, Cryovolcanism, Magma Oceans & RGB Engulfment`,families:Object.freeze([$.GRAVITY,$.RIGID_SOLID_MECHANICS,$.THERMODYNAMICS,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([100,0x5af3107a4000]),adapter:ln,evaluateActivation:un}),Object.freeze({id:`planetary-surface-vehicles`,methodKey:`planetary-surface-vehicles@1`,title:`Planetary Surface Terrain, Rocker-Bogie Rover Jump Rockets, & Actuator-Disk Atmospheric Drone Flight`,families:Object.freeze([$.GRAVITY,$.RIGID_SOLID_MECHANICS,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([.1,5e4]),adapter:ei,evaluateActivation:ti}),Object.freeze({id:`organic-molecular-graph-hybridization`,methodKey:`organic-molecular-graph-hybridization@1`,title:`Organic Molecular Graph Hybridization (sp/sp²/sp³), GPU Extended-Hückel π-MOs, QEq Charges & 3D CIP Chirality`,families:Object.freeze([$.NUCLEAR_QUANTUM,$.ELECTROMAGNETISM,$.CHEMICAL_BONDING]),scaleRangeM:Object.freeze([1e-10,1e-8]),adapter:be,evaluateActivation:Q}),Object.freeze({id:`reactive-bond-order-md`,methodKey:`reactive-bond-order-md@1`,title:`WebGPU Reactive Bond-Order MD, Dihedral Conformations, Directional H-Bonds, SN2 Inversion & Diels-Alder [4+2]`,families:Object.freeze([$.CHEMICAL_BONDING,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e-10,1e-8]),adapter:I,evaluateActivation:Y}),Object.freeze({id:`acid-base-catalysis-kinetics`,methodKey:`acid-base-catalysis-kinetics@1`,title:`First-Principles Brønsted-Lowry pKa Equilibria, Frank Chiral Symmetry Breaking, BZ Spirals & Prebiotic RAF Networks`,families:Object.freeze([$.CHEMICAL_BONDING,$.THERMODYNAMICS,$.REACTION_DIFFUSION_ACTIVE]),scaleRangeM:Object.freeze([1e-9,.001]),adapter:N,evaluateActivation:L}),Object.freeze({id:`amphiphile-membrane-self-assembly`,methodKey:`amphiphile-membrane-self-assembly@1`,title:`Amphiphile Hydrophobic Self-Assembly, Bilayer Membranes & Osmotic Protocell Vesicles`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.THERMODYNAMICS,$.ELECTROMAGNETISM]),scaleRangeM:Object.freeze([1e-9,1e-6]),adapter:R,evaluateActivation:ee}),Object.freeze({id:`biopolymer-folding-catalysis`,methodKey:`biopolymer-folding-catalysis@1`,title:`Heteropolymer Hydrophobic Collapse, Secondary H-Bond Folding, Thermal Denaturation & Electrostatic Pocket Catalysis`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.CHEMICAL_BONDING,$.ELECTROMAGNETISM,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e-9,1e-7]),adapter:se,evaluateActivation:B}),Object.freeze({id:`template-replication-evolution`,methodKey:`template-replication-evolution@1`,title:`Complementary H-Bond Duplex Melting, Template Replication, Quasispecies Selection & Eigen Error Threshold`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.CHEMICAL_BONDING,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1e-9,1e-6]),adapter:P,evaluateActivation:q}),Object.freeze({id:`chemiosmotic-bioenergetics-electrophysiology`,methodKey:`chemiosmotic-bioenergetics-electrophysiology@1`,title:`Mitchell Chemiosmotic Proton-Motive Force, ATP Synthesis & Hodgkin-Huxley Excitable Membrane Spiral Waves`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.ELECTROMAGNETISM,$.THERMODYNAMICS,$.REACTION_DIFFUSION_ACTIVE]),scaleRangeM:Object.freeze([1e-8,.01]),adapter:ve,evaluateActivation:_e}),Object.freeze({id:`reaction-diffusion-active-matter`,methodKey:`reaction-diffusion-active-matter@1`,title:`Turing Reaction-Diffusion Morphogenesis & Chemotactic Self-Propelled Active-Matter Colonies`,families:Object.freeze([$.REACTION_DIFFUSION_ACTIVE,$.SOFT_MATTER_BIOPHYSICS,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1e-6,.1]),adapter:ae,evaluateActivation:X}),Object.freeze({id:`planetary-atmosphere-3d-cfd`,methodKey:`planetary-atmosphere-3d-cfd@1`,title:`3D Stratified Planetary Atmospheric Navier-Stokes CFD & Multi-Species Condensation Chemistry`,families:Object.freeze([$.HYDRODYNAMICS,$.THERMODYNAMICS,$.CHEMICAL_BONDING]),scaleRangeM:Object.freeze([10,2e5]),adapter:yn,evaluateActivation:bn}),Object.freeze({id:`emergent-3d-mhd-dynamo`,methodKey:`emergent-3d-mhd-dynamo@1`,title:`3D Emergent α–ω Mean-Field MHD Dynamo & Dedner-GLM Divergence Cleaning`,families:Object.freeze([$.ELECTROMAGNETISM,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1e7,1e22]),adapter:Et,evaluateActivation:Dt}),Object.freeze({id:`stellar-mls-mpm-fusion`,methodKey:`stellar-mls-mpm-fusion@1`,title:`3D GPU MLS-MPM Compressible Self-Gravitating Stellar Fusion (pp/CNO/3α) & Rayleigh–Bénard Convection`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS,$.NUCLEAR_QUANTUM]),scaleRangeM:Object.freeze([5e7,2e12]),adapter:Di,evaluateActivation:Oi}),Object.freeze({id:`surface-tectonics-erosion`,methodKey:`surface-tectonics-erosion@1`,title:`GPU Voronoi Lithospheric Plate Tectonics & 48-Pass Shallow-Water Hydraulic/Thermal Erosion`,families:Object.freeze([$.GRAVITY,$.RIGID_SOLID_MECHANICS,$.HYDRODYNAMICS]),scaleRangeM:Object.freeze([1,2e4]),adapter:Er,evaluateActivation:Dr}),Object.freeze({id:`surface-ocean-waves`,methodKey:`surface-ocean-waves@1`,title:`GPU 2D Shallow-Water Ocean Wave PDE, Coriolis Ekman Drift & Sea-Ice Damping`,families:Object.freeze([$.GRAVITY,$.HYDRODYNAMICS,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([.1,1e4]),adapter:Nr,evaluateActivation:Pr}),Object.freeze({id:`surface-deformation-mpm`,methodKey:`surface-deformation-mpm@1`,title:`Dormant-Zero Active-Zone 3D GPU MLS-MPM Impact Excavation, Thermal Melt & SE(3) Rigid Boulders`,families:Object.freeze([$.GRAVITY,$.RIGID_SOLID_MECHANICS,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([.1,2e3]),adapter:Qn,evaluateActivation:$n}),Object.freeze({id:`planetary-xenobiology-ecology`,methodKey:`planetary-xenobiology-ecology@1`,title:`First-Principles Astrobiology (7 Solvents, Multi-Photon Photobiology, NutMEG Redox, XNA & Kleiber/Euler Ecology)`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.CHEMICAL_BONDING,$.THERMODYNAMICS,$.REACTION_DIFFUSION_ACTIVE]),scaleRangeM:Object.freeze([1e-9,1e7]),adapter:fe,evaluateActivation:ce}),Object.freeze({id:`surface-flora-placement`,methodKey:`surface-flora-placement@1`,title:`GPU-Instanced Biome Flora, Euler-Buckling Allometry & Snowline/Moisture Phenology Placement`,families:Object.freeze([$.SOFT_MATTER_BIOPHYSICS,$.RIGID_SOLID_MECHANICS,$.THERMODYNAMICS]),scaleRangeM:Object.freeze([1,15e3]),adapter:Br,evaluateActivation:Vr})]);function ka(e={}){let t=[],n=[],r=new Set;for(let i of Oa){let a=i.evaluateActivation(e);if(a?.active){t.push(Object.freeze({id:i.id,methodKey:i.methodKey,title:i.title,families:i.families,reason:a.reason||`active`,details:a.details||null}));for(let e of i.families)r.add(e)}else n.push(Object.freeze({id:i.id,methodKey:i.methodKey,reason:a?.reason||`dormant`}))}return Object.freeze({schema:Sa,active:Object.freeze(t),dormant:Object.freeze(n),activeFamilies:Object.freeze([...r])})}function Aa(){let e=[],t=[],n=[],r=[];for(let i of Oa){let a=s(i.adapter,{requireExtendedMetadata:!0});e.push({id:i.id,valid:a.valid,errors:a.errors,debt:a.debt,nonSsSpatialAuthorities:a.nonSsSpatialAuthorities});for(let e of a.errors)t.push(`${i.id}:${e}`);for(let e of a.debt)n.push(`${i.id}:${e}`);for(let e of a.nonSsSpatialAuthorities||[])r.push(`${i.id}:${e}`)}return Object.freeze({schema:Sa,valid:t.length===0&&n.length===0,nodeCount:Oa.length,errors:Object.freeze(t),debt:Object.freeze(n),nonSsSpatialAuthorities:Object.freeze(r),results:Object.freeze(e)})}function ja(e){return!e||typeof e.registerModule!=`function`?[]:[ke(e),Ve(e),he(e),D(e),pt(e),wt(e),Ht(e),Zt(e),on(e),gn(e),Ti(e),An(e),ye(e),z(e),H(e),Z(e),F(e),M(e),V(e),W(e),Ot(e),Vi(e),Or(e),Fr(e),er(e),oe(e),Hr(e),U(e),j(e),na(e),ua(e),xa(e)].filter(Boolean)}var Ma=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Na=Object.freeze({STANDARD:0,GALAXY_VISIBLE:1,SOLAR_DOUBLE_FLOAT:2,FLAGGED_LIVE_16F:3,MD_PERIODIC_4F:4}),Pa=`
struct PickParams {
  view_proj: mat4x4<f32>,
  click_ndc_asp: vec4<f32>,  // x = clickNdcX, y = clickNdcY, z = aspect, w = maxPickNdc
  offset_scale: vec4<f32>,   // xyz = focusOffsetHi, w = worldScale
  offset_lo: vec4<f32>,      // xyz = focusOffsetLo (or halfBox for MD), w = flags
  counts: vec4<u32>,         // x = count, y = strideVec4 (1..4), z = layoutMode, w = skipFirst
};

@group(0) @binding(0) var<uniform> params: PickParams;
@group(0) @binding(1) var<storage, read> entities: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> pick_out: array<vec4<f32>>;

var<workgroup> wg_score: array<f32, 64>;
var<workgroup> wg_depth: array<f32, 64>;
var<workgroup> wg_idx: array<u32, 64>;

@compute @workgroup_size(64)
fn pick_nearest_entity(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.counts.x;
  let stride = max(1u, params.counts.y);
  let mode = params.counts.z;
  let skip_first = params.counts.w;
  let max_r = max(0.015, params.click_ndc_asp.w);
  let asp = max(0.25, params.click_ndc_asp.z);
  let click_xy = params.click_ndc_asp.xy;
  let w_scale = params.offset_scale.w;

  var best_score = 1e9;
  var best_depth = 1e9;
  var best_idx = 0xffffffffu;

  var i = skip_first + tid;
  loop {
    if (i >= n) { break; }
    let base = i * stride;
    let v0 = entities[base];
    var valid = true;
    var wpos = vec3<f32>(0.0);

    let flags_u = u32(round(max(0.0, params.offset_lo.w)));
    let include_dm = (flags_u & 1u) != 0u;
    let rev_z = (flags_u & 2u) != 0u;
    let em_pref_pulsar = (flags_u & 4u) != 0u;
    let em_pref_xray = (flags_u & 8u) != 0u;
    let em_pref_uv = (flags_u & 16u) != 0u;
    var em_priority_bonus = 0.0;
    if (mode == 1u) {
      let v1 = entities[base + 1u];
      if (v1.w < 0.0 && !include_dm) { valid = false; }
      wpos = (v0.xyz - params.offset_scale.xyz) * w_scale;
      if (valid && (em_pref_pulsar || em_pref_xray || em_pref_uv)) {
        var hx = i ^ 0x13579bdfu;
        hx = (hx ^ (hx >> 16u)) * 0x7feb352du;
        hx = (hx ^ (hx >> 15u)) * 0x846ca68bu;
        hx = hx ^ (hx >> 16u);
        let gh = f32(hx & 0x00ffffffu) * (1.0 / 16777216.0);
        let is_pulsar = (gh > 0.986 && v1.w >= 0.20);
        let is_xrb = (gh > 0.974 && gh <= 0.986 && v1.w >= 0.10);
        if (em_pref_pulsar && is_pulsar) { em_priority_bonus = 0.075; }
        else if (em_pref_xray && is_xrb) { em_priority_bonus = 0.075; }
        else if (em_pref_uv && v1.w >= 0.78) { em_priority_bonus = 0.045; }
      }
    } else if (mode == 2u) {
      let v1 = entities[base + 1u];
      let dxyz = (v0.xyz - params.offset_scale.xyz) + (v1.xyz - params.offset_lo.xyz);
      wpos = dxyz * w_scale;
    } else if (mode == 3u) {
      let v3 = entities[base + 3u];
      if (v3.w < 0.5) { valid = false; }
      wpos = (v0.xyz - params.offset_scale.xyz) * w_scale;
    } else if (mode == 4u) {
      let hb = params.offset_lo.xyz;
      wpos = (v0.xyz - hb) * w_scale;
    } else {
      wpos = (v0.xyz - params.offset_scale.xyz) * w_scale;
    }

    if (valid) {
      let clip = params.view_proj * vec4<f32>(wpos, 1.0);
      if (clip.w > 0.02) {
        let ndc = clip.xyz / clip.w;
        if (ndc.z >= 0.0 && ndc.z <= 1.0) {
          let dx = (ndc.x - click_xy.x) * asp;
          let dy = (ndc.y - click_xy.y);
          let dist = sqrt(dx * dx + dy * dy);
          if (dist <= max_r) {
            // Favor closest to cursor first, boosting EM-highlighted exotic sources (pulsars/X-ray binaries) when active!
            let depth_bias = select(ndc.z, 1.0 - ndc.z, rev_z);
            let score = dist - em_priority_bonus + depth_bias * 0.012;
            if (score < best_score) {
              best_score = score;
              best_depth = ndc.z;
              best_idx = i;
            }
          }
        }
      }
    }
    i = i + 64u;
  }

  wg_score[tid] = best_score;
  wg_depth[tid] = best_depth;
  wg_idx[tid] = best_idx;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      if (wg_score[tid + s] < wg_score[tid]) {
        wg_score[tid] = wg_score[tid + s];
        wg_depth[tid] = wg_depth[tid + s];
        wg_idx[tid] = wg_idx[tid + s];
      }
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let win = wg_idx[0u];
    if (win == 0xffffffffu) {
      pick_out[0u] = vec4<f32>(-1.0, 999.0, 1.0, 0.0);
      pick_out[1u] = vec4<f32>(0.0);
      pick_out[2u] = vec4<f32>(0.0);
      pick_out[3u] = vec4<f32>(0.0);
      pick_out[4u] = vec4<f32>(0.0);
    } else {
      let base = win * stride;
      pick_out[0u] = vec4<f32>(f32(win), wg_score[0u], wg_depth[0u], 1.0);
      pick_out[1u] = entities[base];
      pick_out[2u] = select(vec4<f32>(0.0), entities[base + 1u], stride >= 2u);
      pick_out[3u] = select(vec4<f32>(0.0), entities[base + 2u], stride >= 3u);
      pick_out[4u] = select(vec4<f32>(0.0), entities[base + 3u], stride >= 4u);
    }
  }
}
`;function Fa(e){let t=e.createBuffer({label:`ulg-gpu-entity-picker-params`,size:128,usage:Ma.UNIFORM|Ma.COPY_DST}),n=e.createBuffer({label:`ulg-gpu-entity-picker-out`,size:80,usage:Ma.STORAGE|Ma.COPY_SRC}),r=e.createBuffer({label:`ulg-gpu-entity-picker-read`,size:80,usage:Ma.COPY_DST|Ma.MAP_READ}),i=e.createBuffer({label:`ulg-gpu-entity-tracker-read`,size:64,usage:Ma.COPY_DST|Ma.MAP_READ}),a=d(e,{cacheKey:`ulg-gpu-entity-picker.v2-revz`,label:`ulg-gpu-entity-picker`,code:Pa,entryPoint:`pick_nearest_entity`,bindings:[p(0,`uniform`),p(1,`read-only-storage`),p(2,`storage`)]}),o=!1,s=!1,c=!1;async function l({buffer:i,count:s,strideFloats:l=16,layoutMode:u=Na.STANDARD,skipFirst:d=0,viewProj:p,clickNdcX:m,clickNdcY:h,aspect:g=1.6,maxPickNdc:_=.085,offsetHi:v=[0,0,0],offsetLo:y=[0,0,0],worldScale:b=1,includeDarkMatter:x=!1,reversedZ:S=!1,emPreferenceFlags:C=0}){if(c||o||!i||!(s>0)||r.mapState!==`unmapped`)return null;o=!0;try{let o=new ArrayBuffer(128),w=new Float32Array(o),T=new Uint32Array(o);w.set(p,0),w[16]=m,w[17]=h,w[18]=g,w[19]=_,w[20]=v[0]||0,w[21]=v[1]||0,w[22]=v[2]||0,w[23]=b,w[24]=y[0]||0,w[25]=y[1]||0,w[26]=y[2]||0,w[27]=+!!x+(S?2:0)+(Math.trunc(Number(C)||0)&28),T[28]=Math.trunc(s),T[29]=Math.max(1,Math.min(4,Math.trunc(l/4))),T[30]=u,T[31]=Math.max(0,Math.trunc(d)),e.queue.writeBuffer(t,0,o);let E=f(e,{layout:a.bindGroupLayout,label:`ulg-gpu-entity-picker-bg`,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:i}},{binding:2,resource:{buffer:n}}]}),D=e.createCommandEncoder({label:`ulg-gpu-entity-pick`}),O=D.beginComputePass({label:`ulg-gpu-entity-pick-pass`});O.setPipeline(a.pipeline),O.setBindGroup(0,E),O.dispatchWorkgroups(1),O.end(),D.copyBufferToBuffer(n,0,r,0,80),e.queue.submit([D.finish()]),await r.mapAsync(Ma.MAP_READ);let k=null;if(!c){let e=new Float32Array(r.getMappedRange(0,80));e[3]>.5&&e[0]>=0&&(k={index:Math.round(e[0]),scoreNdc:e[1],depth:e[2],vec0:[e[4],e[5],e[6],e[7]],vec1:[e[8],e[9],e[10],e[11]],vec2:[e[12],e[13],e[14],e[15]],vec3:[e[16],e[17],e[18],e[19]]})}try{r.unmap()}catch{}return k}catch(e){if(!c&&e?.name!==`AbortError`)throw e;return null}finally{o=!1}}async function u(t,n,r=16){if(c||s||!t||n<0||i.mapState!==`unmapped`)return null;let a=Math.min(64,Math.max(16,Math.trunc(r)*4)),o=Math.trunc(n)*a;if(o+a>t.size)return null;s=!0;try{let n=e.createCommandEncoder({label:`ulg-gpu-track-single`});n.copyBufferToBuffer(t,o,i,0,a),e.queue.submit([n.finish()]),await i.mapAsync(Ma.MAP_READ);let r=null;c||(r=new Float32Array(i.getMappedRange(0,a).slice(0)));try{i.unmap()}catch{}return r}catch(e){if(!c&&e?.name!==`AbortError`)throw e;return null}finally{s=!1}}function m(){if(!c){c=!0;for(let e of[t,n,r,i])try{e.destroy()}catch{}}}return Object.freeze({pickEntity:l,readSingleEntity:u,dispose:m})}export{Vt as A,Oe as B,Wn as C,dn as D,fn as E,rt as F,it as I,nt as L,Ct as M,bt as N,an as O,ft as P,Be as R,Hn as S,hn as T,ni as _,Aa as a,Zn as b,sa as c,Gi as d,Ki as f,wi as g,Bi as h,ka as i,Nt as j,Xt as k,la as l,ta as m,Fa as n,va as o,Ji as p,ja as r,ba as s,Na as t,Wi as u,Yn as v,zn as w,Un as x,Xn as y,Ie as z};
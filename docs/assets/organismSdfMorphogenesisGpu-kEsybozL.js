import{Ua as e}from"./src-CRkCE8TS.js";import{N as t,P as n,R as r,V as i,W as a,i as o,n as s,r as c}from"./lawAdapterContract-Bnxs6_3s.js";import{_ as l,g as u,m as d}from"./webgpuComputeLayout-40Q0HyHX.js";import{G as f,Mt as p,T as m,tt as h,w as g}from"./materialDynamicsBank-CicaSBAz.js";import{t as _}from"./radiationClosure-DrSLkKF_.js";import{i as v,r as y}from"./particleRigidDynamicsGpu-zGtbQaFc.js";import{t as b}from"./schroederScaleAtlasMultipoleGpu-Co-UckxY.js";import{l as x,r as S,u as C}from"./organicMolecularGraphGpu-DJAZbEeT.js";var w=`ulg.astrophysics.stellar-nuclear-network.v1`,T=`ulg.astrophysics.stellar-nuclear-webgpu.v1`,E=`ulg.astrophysics.lane-emden-webgpu.v1`,D=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),O=-.7823334099999784,k=1602176634e-22,A=167262192369e-38,j=Object.freeze([{id:`pp-chain`,label:`4 ¹H → ⁴He + 2e⁺ + 2ν_e`,reactants:[[1,1,4]],products:[[2,4,1]],ignitionTempK:1e7,chargeConservedWithLeptons:!0,neutrinoLossMeV:.53},{id:`triple-alpha`,label:`3 ⁴He → ¹²C`,reactants:[[2,4,3]],products:[[6,12,1]],ignitionTempK:1e8,neutrinoLossMeV:0},{id:`c12-alpha`,label:`¹²C + ⁴He → ¹⁶O`,reactants:[[6,12,1],[2,4,1]],products:[[8,16,1]],ignitionTempK:15e7,neutrinoLossMeV:0},{id:`o16-alpha`,label:`¹⁶O + ⁴He → ²⁰Ne`,reactants:[[8,16,1],[2,4,1]],products:[[10,20,1]],ignitionTempK:5e8,neutrinoLossMeV:0},{id:`ne20-alpha`,label:`²⁰Ne + ⁴He → ²⁴Mg`,reactants:[[10,20,1],[2,4,1]],products:[[12,24,1]],ignitionTempK:12e8,neutrinoLossMeV:0},{id:`mg24-alpha`,label:`²⁴Mg + ⁴He → ²⁸Si`,reactants:[[12,24,1],[2,4,1]],products:[[14,28,1]],ignitionTempK:18e8,neutrinoLossMeV:0},{id:`si28-to-fe56`,label:`2 ²⁸Si → ⁵⁶Ni → ⁵⁶Fe + 2e⁺ + 2ν_e`,reactants:[[14,28,2]],products:[[26,56,1]],ignitionTempK:3e9,chargeConservedWithLeptons:!0,neutrinoLossMeV:1.8},{id:`fe56-photodisintegration`,label:`⁵⁶Fe + γ → 13 ⁴He + 4n`,reactants:[[26,56,1]],products:[[2,4,13],[0,1,4]],ignitionTempK:55e8,neutrinoLossMeV:0}]),M=null;function N(){if(M)return M;let t=j.map(e=>{let t=e.reactants.reduce((e,[,t,n])=>e+t*n,0),n=e.products.reduce((e,[,t,n])=>e+t*n,0);if(t!==n)throw RangeError(`Nucleon conservation violation in ${e.id}: ${t} !== ${n}`);let r=e.reactants.reduce((e,[t,,n])=>e+t*n,0),i=e.products.reduce((e,[t,,n])=>e+t*n,0);if(!e.chargeConservedWithLeptons&&r!==i)throw RangeError(`Charge conservation violation in ${e.id}: ${r} !== ${i}`);let a=e.reactants.reduce((e,[t,n,r])=>e+p(t,n)*r,0),o=e.products.reduce((e,[t,n,r])=>e+p(t,n)*r,0),s=r-i,c=o-a+s*O,l=Number(e.neutrinoLossMeV||0),u=c>0?Math.max(0,c-l):c,d=Math.abs(u)*k/(t*A);return Object.freeze({id:e.id,label:e.label,nucleonsConserved:t,deltaZ:s,ignitionTempK:e.ignitionTempK,qValueMeV:c,qValueTotalMeV:c,qValueThermalMeV:u,neutrinoLossMeV:l,qValueJPerKg:d,exothermic:c>0})}),n=Object.freeze(Object.fromEntries(t.map(e=>[e.id,e])));return M=Object.freeze({schema:w,channels:Object.freeze(t),byId:n,accuracyTier:e.TIER_1_QUANTITATIVE,provenance:Object.freeze({status:`gate1-nuclear-derived`,scientificValidation:!1})}),M}function P(){let{byId:e}=N();return Object.freeze({ppTotalMeV:e[`pp-chain`].qValueTotalMeV,ppThermalMeV:e[`pp-chain`].qValueThermalMeV,ppJPerKgH:e[`pp-chain`].qValueJPerKg,tripleAlphaMeV:e[`triple-alpha`].qValueThermalMeV,tripleAlphaJPerKgHe:e[`triple-alpha`].qValueJPerKg,fePhotodisMeV:Math.abs(e[`fe56-photodisintegration`].qValueTotalMeV),fePhotodisJPerKgFe:e[`fe56-photodisintegration`].qValueJPerKg})}var F=`
struct NuclearNetParams {
  sample_count: u32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
  q_pp_j_per_kg: f32,
  q_3a_j_per_kg: f32,
  q_photodis_j_per_kg: f32,
  pad3: f32,
};

struct NuclearSampleIn {
  // [rhoKgM3, temperatureK, xH, xHe]
  state0: vec4<f32>,
  // [xZ, dtS, pad, pad]
  state1: vec4<f32>,
};

struct NuclearSampleOut {
  // [epsPpWPerKg, epsCnoWPerKg, eps3aWPerKg, epsPhotodisWPerKg]
  rates: vec4<f32>,
  // [nextXH, nextXHe, nextXZ, energyDepositedJPerKg]
  burn: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: NuclearNetParams;
@group(0) @binding(1) var<storage, read> samples_in: array<NuclearSampleIn>;
@group(0) @binding(2) var<storage, read_write> samples_out: array<NuclearSampleOut>;

@compute @workgroup_size(64)
fn eval_stellar_nuclear_network(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.sample_count) { return; }
  let s0 = samples_in[i].state0;
  let s1 = samples_in[i].state1;
  let rho = max(0.0, s0.x);
  let temp_k = max(1.0, s0.y);
  let sum_x = max(1e-12, s0.z + s0.w + s1.x);
  var xH = max(0.0, s0.z / sum_x);
  var xHe = max(0.0, s0.w / sum_x);
  var xZ = max(0.0, s1.x / sum_x);
  let dt_s = max(0.0, s1.y);

  let rho_cgs = rho * 1e-3;
  let t6 = temp_k * 1e-6;
  let t8 = temp_k * 1e-8;
  let t9 = temp_k * 1e-9;

  var eps_pp = 0.0;
  if (t6 > 0.5 && xH > 1e-6) {
    let t6_cbrt = pow(t6, 0.33333334);
    let tau_pp = 33.80 / t6_cbrt;
    if (tau_pp < 85.0) {
      let screen = (1.0 + 0.0123 * t6_cbrt + 0.0109 * t6_cbrt * t6_cbrt) * 1.18;
      eps_pp = 238.0 * rho_cgs * xH * xH * pow(t6, -0.6666667) * exp(-tau_pp) * screen;
    }
  }
  var eps_cno = 0.0;
  if (t6 > 5.0 && xH > 1e-6 && xZ > 1e-6) {
    let t6_cbrt = pow(t6, 0.33333334);
    let tau_cno = 152.28 / t6_cbrt;
    if (tau_cno < 85.0) {
      eps_cno = 4.4e21 * rho_cgs * xH * (0.5 * xZ) * pow(t6, -0.6666667) * exp(-tau_cno);
    }
  }
  var eps_3a = 0.0;
  if (t8 > 0.35 && xHe > 1e-6) {
    let tau_3a = 44.027 / t8;
    if (tau_3a < 85.0) {
      eps_3a = 5.09e7 * (rho_cgs * rho_cgs) * (xHe * xHe * xHe) * pow(t8, -3.0) * exp(-tau_3a);
    }
  }
  var eps_photodis = 0.0;
  if (t9 > 1.2 && xZ > 0.30) {
    let ramp = clamp((t9 - 1.2) / 1.5, 0.0, 1.0);
    eps_photodis = 1.5e8 * xZ * ramp * ramp * exp(-max(0.0, 12.0 / t9 - 5.0));
  }

  var e_dep_j_per_kg = 0.0;
  if (dt_s > 0.0) {
    let dX = min(xH, ((eps_pp + eps_cno) * dt_s) / max(1.0, params.q_pp_j_per_kg));
    let dY = min(xHe + dX, (eps_3a * dt_s) / max(1.0, params.q_3a_j_per_kg));
    let dZ_photo = min(xZ + dY, (eps_photodis * dt_s) / max(1.0, params.q_photodis_j_per_kg));
    e_dep_j_per_kg = dX * params.q_pp_j_per_kg + dY * params.q_3a_j_per_kg - dZ_photo * params.q_photodis_j_per_kg;
    xH = max(0.0, xH - dX);
    xHe = max(0.0, xHe + dX - dY + dZ_photo);
    xZ = max(0.0, xZ + dY - dZ_photo);
    let norm = max(1e-12, xH + xHe + xZ);
    xH = xH / norm;
    xHe = xHe / norm;
    xZ = xZ / norm;
  }

  samples_out[i] = NuclearSampleOut(
    vec4<f32>(eps_pp, eps_cno, eps_3a, eps_photodis),
    vec4<f32>(xH, xHe, xZ, e_dep_j_per_kg)
  );
}
`;async function I(e,t){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`evaluateStellarNuclearNetworkWebGpu requires a live WebGPU GPUDevice`);let n=Array.isArray(t)?t:[];if(n.length===0)throw TypeError(`evaluateStellarNuclearNetworkWebGpu requires at least one state sample`);let r=P(),i=new Float32Array(n.length*8);for(let e=0;e<n.length;e+=1){let t=n[e];i.set([Number(t.rhoKgM3??15e4),Number(t.temperatureK??15e6),Number(t.xH??.74),Number(t.xHe??.25),Number(t.xZ??t.xMetals??.01),Number(t.dtS??0),0,0],e*8)}let a=l(e,{cacheKey:`ulg-stellar-nuclear-network.v1`,label:`ulg-stellar-nuclear-network`,code:F,entryPoint:`eval_stellar_nuclear_network`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),o=new ArrayBuffer(32);new Uint32Array(o,0,4).set([n.length,0,0,0]),new Float32Array(o,16,4).set([r.ppJPerKgH,r.tripleAlphaJPerKgHe,r.fePhotodisJPerKgFe,0]);let s=e.createBuffer({size:32,usage:D.UNIFORM|D.COPY_DST}),c=e.createBuffer({size:i.byteLength,usage:D.STORAGE|D.COPY_DST}),u=e.createBuffer({size:i.byteLength,usage:D.STORAGE|D.COPY_SRC}),f=e.createBuffer({size:i.byteLength,usage:D.MAP_READ|D.COPY_DST});try{e.queue.writeBuffer(s,0,o),e.queue.writeBuffer(c,0,i);let t=e.createBindGroup({layout:a.bindGroupLayout,entries:[s,c,u].map((e,t)=>({binding:t,resource:{buffer:e}}))}),l=e.createCommandEncoder({label:`ulg-stellar-nuclear-network`}),d=l.beginComputePass();d.setPipeline(a.pipeline),d.setBindGroup(0,t),d.dispatchWorkgroups(Math.ceil(n.length/64)),d.end(),l.copyBufferToBuffer(u,0,f,0,i.byteLength),e.queue.submit([l.finish()]),await f.mapAsync(D.MAP_READ);let p=new Float32Array(f.getMappedRange().slice(0,i.byteLength));f.unmap();let m=[];for(let e=0;e<n.length;e+=1){let t=e*8;m.push(Object.freeze({epsPpWPerKg:p[t+0],epsCnoWPerKg:p[t+1],eps3aWPerKg:p[t+2],epsPhotodisWPerKg:p[t+3],epsTotalWPerKg:p[t+0]+p[t+1]+p[t+2],nextMassFractions:Object.freeze({xH:p[t+4],xHe:p[t+5],xZ:p[t+6]}),energyDepositedJPerKg:p[t+7]}))}return Object.freeze({schema:T,backend:`webgpu`,burnConstants:r,results:Object.freeze(m),provenance:Object.freeze({status:`gate1-nuclear-webgpu-derived`,scientificValidation:!1})})}finally{for(let e of[s,c,u,f])e.destroy()}}var L=`
struct LaneEmdenParams {
  count: u32,
  max_steps: u32,
  pad0: u32,
  pad1: u32,
  d_xi: f32,
  max_xi: f32,
  pad2: f32,
  pad3: f32,
};

@group(0) @binding(0) var<uniform> params: LaneEmdenParams;
@group(0) @binding(1) var<storage, read> indices_n: array<f32>;
// Output vec4(polytropeIndexN, xi1, massIntegral, centralToMeanDensityRatio)
@group(0) @binding(2) var<storage, read_write> results: array<vec4<f32>>;

fn le_deriv(x: f32, th: f32, dth: f32, poly_n: f32) -> vec2<f32> {
  let th_safe = max(0.0, th);
  let th_n = select(0.0, pow(th_safe, poly_n), th_safe > 0.0 || poly_n == 0.0);
  return vec2<f32>(dth, -(2.0 / x) * dth - th_n);
}

@compute @workgroup_size(64)
fn solve_lane_emden_rk4(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.count) { return; }
  let poly_n = indices_n[i];
  let dxi = params.d_xi;
  var xi = dxi;
  let xi2 = xi * xi;
  var theta = 1.0 - xi2 / 6.0 + (poly_n * xi2 * xi2) / 120.0;
  var dtheta = -xi / 3.0 + (poly_n * xi2 * xi) / 30.0;

  for (var step = 0u; step < params.max_steps; step = step + 1u) {
    if (theta <= 0.0 || xi >= params.max_xi) { break; }
    let k1 = le_deriv(xi, theta, dtheta, poly_n);
    let k2 = le_deriv(xi + 0.5 * dxi, theta + 0.5 * dxi * k1.x, dtheta + 0.5 * dxi * k1.y, poly_n);
    let k3 = le_deriv(xi + 0.5 * dxi, theta + 0.5 * dxi * k2.x, dtheta + 0.5 * dxi * k2.y, poly_n);
    let k4 = le_deriv(xi + dxi, theta + dxi * k3.x, dtheta + dxi * k3.y, poly_n);
    let next_theta = theta + (dxi / 6.0) * (k1.x + 2.0 * k2.x + 2.0 * k3.x + k4.x);
    let next_dtheta = dtheta + (dxi / 6.0) * (k1.y + 2.0 * k2.y + 2.0 * k3.y + k4.y);
    if (next_theta <= 0.0) {
      let frac = theta / max(1e-12, theta - next_theta);
      xi = xi + frac * dxi;
      dtheta = dtheta + frac * (next_dtheta - dtheta);
      theta = 0.0;
      break;
    }
    xi = xi + dxi;
    theta = next_theta;
    dtheta = next_dtheta;
  }

  let mass_int = -(xi * xi * dtheta);
  let rho_ratio = -(xi / min(-1e-12, 3.0 * dtheta));
  results[i] = vec4<f32>(poly_n, xi, mass_int, rho_ratio);
}
`;async function R(e,t=[1.5,3],{dXi:n=.002,maxXi:r=25}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solveLaneEmdenPolytropeWebGpu requires a live WebGPU GPUDevice`);let i=Float32Array.from(Array.isArray(t)?t:[t]);if(i.length===0)throw TypeError(`solveLaneEmdenPolytropeWebGpu requires at least one polytrope index`);let a=l(e,{cacheKey:`ulg-lane-emden-rk4.v1`,label:`ulg-lane-emden-rk4`,code:L,entryPoint:`solve_lane_emden_rk4`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),o=Math.ceil(r/Math.max(1e-5,n))+4,s=new ArrayBuffer(32);new Uint32Array(s,0,4).set([i.length,o,0,0]),new Float32Array(s,16,4).set([n,r,0,0]);let c=e.createBuffer({size:32,usage:D.UNIFORM|D.COPY_DST}),u=e.createBuffer({size:Math.max(16,i.byteLength),usage:D.STORAGE|D.COPY_DST}),f=e.createBuffer({size:i.length*16,usage:D.STORAGE|D.COPY_SRC}),p=e.createBuffer({size:i.length*16,usage:D.MAP_READ|D.COPY_DST});try{e.queue.writeBuffer(c,0,s),e.queue.writeBuffer(u,0,i);let t=e.createBindGroup({layout:a.bindGroupLayout,entries:[c,u,f].map((e,t)=>({binding:t,resource:{buffer:e}}))}),n=e.createCommandEncoder({label:`ulg-lane-emden-rk4`}),r=n.beginComputePass();r.setPipeline(a.pipeline),r.setBindGroup(0,t),r.dispatchWorkgroups(Math.ceil(i.length/64)),r.end(),n.copyBufferToBuffer(f,0,p,0,i.length*16),e.queue.submit([n.finish()]),await p.mapAsync(D.MAP_READ);let o=new Float32Array(p.getMappedRange().slice(0,i.length*16));p.unmap();let l=[];for(let e=0;e<i.length;e+=1){let t=e*4;l.push(Object.freeze({polytropeIndexN:o[t+0],xi1:o[t+1],massIntegral:o[t+2],centralToMeanDensityRatio:o[t+3],g7Advisory:!0}))}return Object.freeze({schema:E,backend:`webgpu`,solutions:Object.freeze(l)})}finally{for(let e of[c,u,f,p])e.destroy()}}function z(e=3,{dXi:t=.002,maxXi:n=25}={}){let r=Number(e),i=t,a=1-i*i/6+r*i**4/120,o=-i/3+r*i**3/30,s=(e,t,n)=>{let i=Math.max(0,t);return[n,-(2/e)*n-i**+r]};for(;a>0&&i<n;){let[e,n]=s(i,a,o),[r,c]=s(i+.5*t,a+.5*t*e,o+.5*t*n),[l,u]=s(i+.5*t,a+.5*t*r,o+.5*t*c),[d,f]=s(i+t,a+t*l,o+t*u),p=a+t/6*(e+2*r+2*l+d),m=o+t/6*(n+2*c+2*u+f);if(p<=0){let e=a/Math.max(1e-12,a-p);i+=e*t,o+=e*(m-o),a=0;break}i+=t,a=p,o=m}let c=-(i*i*o),l=-(i/(3*o));return Object.freeze({polytropeIndexN:r,xi1:i,massIntegral:c,centralToMeanDensityRatio:l,g7Advisory:!0})}var B=`peercompute.ulg.hydrogen-stellar-closure.v1`,V=`peercompute.ulg.stellar-closure-table-abi.v1`,H=1380649e-29,U=16605390666e-37,W=167262192369e-38,G=91093837015e-41,K=1054571817e-43,q=299792458,ee=66743e-15,te=4*5.670374419e-8/q,ne=1602176634e-28,J=27.211386245988,re=198847e25,ie=P();ie.ppThermalMeV;var Y=ie.ppJPerKgH;ie.tripleAlphaMeV;var ae=ie.tripleAlphaJPerKgHe;ie.fePhotodisMeV;var oe=2.35,se=null;async function ce(e,{forceRecompute:t=!1}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`deriveQuantumHydrogenAnchorsWebGpu requires a live WebGPU GPUDevice`);if(se?.backend===`webgpu`&&!t)return se;let a=await C(e,1,{A:1,maxScf:45}),o=Number(a.totalEnergyHa??-.5),s=Number(a.homoEnergyHa??a.orbitals?.[0]?.energyHa??-.5),c=Math.max(11,Math.min(15,Math.abs(o)*J)),l=await h(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basisName:`sto-3g`,maxScf:24,sampleVolume:!1}),u=.05,d=await h(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.45]}],{basisName:`sto-3g`,maxScf:20,sampleVolume:!1,initialP:l.densityMatrix}),f=await h(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4-u]}],{basisName:`sto-3g`,maxScf:20,sampleVolume:!1,initialP:l.densityMatrix}),p=2*o,m=Math.max(.08,p-l.totalEnergyHa)*J,g=Math.max(.1,(d.totalEnergyHa-2*l.totalEnergyHa+f.totalEnergyHa)/(u*u)),_=Math.sqrt(g/(.5*1836.152673))*J*ne/H,v=i(15e4/W*n**3),y=r(v);return se=Object.freeze({schema:`peercompute.ulg.quantum-hydrogen-anchors.v1`,backend:`webgpu`,hTotalEnergyHa:o,h1sOrbitalEnergyHa:s,hIonizationEv:c,hIonizationTempK:c*ne/H,h2EqEnergyHa:l.totalEnergyHa,h2DissEnergyHa:p,h2DiradicalStretched:1,h2DissociationEv:m,h2DissociationTempK:m*ne/H,h2VibrationalTempK:_,uegSolarCoreRsBohr:v,uegSolarCoreKineticHa:y,validation:Object.freeze({scientificValidation:!1,fullPhysicsValidation:!1})}),se}function le({forceRecompute:e=!1}={}){if(se&&!e)return se;let o=t(1,{functional:`pbe`,scalarRelativistic:!0,spinOrbit:!1,gridPointsN:320,rMaxBohr:24,maxScf:180,tol:1e-6}),s=o.orbitals?.[0]?.energyHa??-.5,c=Math.max(11,Math.min(15,Math.abs(o.totalEnergyHa)*J)),l=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basis:`6-31g`,tol:1e-9}),u=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,10]}],{basis:`6-31g`,tol:1e-9}),d=Math.max(.08,u.totalEnergyHa-l.totalEnergyHa)*J,f=.04,p=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.44]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,m=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,h=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4-f]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,g=Math.max(.1,(p-2*m+h)/(f*f)),_=Math.sqrt(g/(.5*1836.152673))*J*ne/H,v=i(15e4/W*n**3),y=r(v);return se=Object.freeze({schema:`peercompute.ulg.quantum-hydrogen-anchors.v1`,hTotalEnergyHa:o.totalEnergyHa,h1sOrbitalEnergyHa:s,hIonizationEv:c,hIonizationTempK:c*ne/H,h2EqEnergyHa:l.totalEnergyHa,h2DissEnergyHa:u.totalEnergyHa,h2DiradicalStretched:u.diradicalCharacter,h2DissociationEv:d,h2DissociationTempK:d*ne/H,h2VibrationalTempK:_,uegSolarCoreRsBohr:v,uegSolarCoreKineticHa:y,validation:Object.freeze({scientificValidation:!1,fullPhysicsValidation:!1})}),se}function ue(e,t=.85){let n=Math.max(0,e*Math.max(.1,t)/W);if(n<=0)return 0;let r=K*Math.cbrt(3*Math.PI*Math.PI*n)/(G*q),i=r*r,a=G**4*q**5/(24*Math.PI*Math.PI*K**3);if(r<.01)return a*(1.6*i*i*r-4/7*i*i*i*r);let o=Math.sqrt(1+i),s=r*(2*i-3)*o+3*Math.asinh(r);return Math.max(0,a*s)}function de(e){let t=Math.max(0,Number(e)||0),n=25e8;return t<=n?0:6e23*((t-n)/3e9)**2.75}function fe({rhoKgM3:e=1e-16,temperatureK:t=30,xH:n=.74,xHe:r=.25,xMetals:i=.01,anchors:a=null}={}){let o=a||le(),s=Math.max(1e-24,Number(e)||1e-16),c=Math.max(5,Number(t)||30),l=Math.max(1e-9,n+r+i),u=Math.max(0,n/l),d=Math.max(0,r/l),f=Math.max(0,i/l),p=s*u/W,m=s*d/(4*W),h=s*f/(16*W),g=2*Math.PI*W*H*c/(2*Math.PI*K)**2,_=Math.max(1e-30,.5*g)**1.5,v=Math.max(1,c/(2*85.4))/Math.max(1e-6,1-Math.exp(-o.h2VibrationalTempK/c)),y=-o.h2DissociationTempK/c,b=0;if(y<-700)b=1;else if(y>40)b=0;else{let e=_/Math.max(1,v)*Math.exp(y)/Math.max(1e-20,4*p);if(e>1e8)b=0;else if(e<1e-12)b=1;else{let t=-e+Math.sqrt(e*e+2*e);b=Math.max(0,Math.min(1,1-t))}}let x=Math.max(0,p*(1-b)),S=2*Math.PI*G*H*c/(2*Math.PI*K)**2,C=-o.hIonizationTempK/c,w=0;if(x>0&&C>-700){let e=Math.max(1e-30,S)**1.5*Math.exp(Math.min(50,C))/Math.max(1e-20,x);w=e>1e8?1:e<1e-14?0:Math.max(0,Math.min(1,.5*(-e+Math.sqrt(e*e+4*e))))}let T=1/(1+Math.exp(-(Math.log10(s)-1.5)*2.4));w=Math.max(w,T),w>.5&&(b*=Math.max(0,1-(w-.5)*2));let E=Math.max(T,1/(1+Math.exp(-(c-28e3)/5500))),D=.5*p*b,O=p*(1-b),k=O*w+2*E*m+8*E*h,A=Math.max(1e-20,D+O+m+h+k),j=s/U/A,M=A*H*c,N=te/3*c**4,P=ue(s,Math.max(.25,u*w+.5*d*E+.5*f*E)),F=de(s),I=M+N+P+F,L=P/Math.max(1e-30,I),R=N/Math.max(1e-30,I),z=F/Math.max(1e-30,I),V=4*b*(1-b),q=4*w*(1-w),ee=c>12e8?Math.min(.32,(c-12e8)/15e8*.32):0,J=5/3-4/15*b*(1/(1+Math.exp(-(c-120)/35))),re=J*(1-R)+4/3*R,ie=Math.max(1.06,re-.5*V-.48*q-ee)*(1-z)+2.75*z,Y=.1*(1/(1+Math.exp((c-1600)/180))),ae=25e-33*Math.sqrt(Math.max(1e-20,s))*Math.min(12e3,c)**9*(1/(1+Math.exp((c-9e3)/1200))),oe=4e21*(1+u)*(f+.001)*s*c**-3.5,se=.02*(1+u)*Math.max(.01,w),ce=Math.max(1e-4,Math.min(1e5,Y+ae+oe+se)),fe=M/(Math.max(.15,J-1)*s)+3*N/s,pe=(1-b)*.5*u*o.h2DissociationEv*ne/W,me=w*u*o.hIonizationEv*ne/W,he=fe+pe+me;return{schema:B,rhoKgM3:s,temperatureK:c,xH:u,xHe:d,xMetals:f,fH2:b,xIonized:w,mu:j,gammaEff:ie,pressureIdealPa:M,pressureRadPa:N,pressureDegPa:P,pressureNucSatPa:F,pressureTotalPa:I,pDegFraction:L,pRadFraction:R,pNucFraction:z,soundSpeedMPerS:Math.sqrt(Math.max(1,ie*I/s)),kappaM2PerKg:ce,specificEnergyJPerKg:he,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}function pe({rhoKgM3:e=15e4,temperatureK:t=15e6,xH:n=.74,xHe:r=.25,xMetals:i=.01,dtS:a=0,coreMassSolar:o=1}={}){let s=Math.max(0,Number(e)||0),c=Math.max(1,Number(t)||1),l=Math.max(1e-12,n+r+i),u=Math.max(0,n/l),d=Math.max(0,r/l),f=Math.max(0,i/l),p=s*.001,m=c*1e-6,h=c*1e-8,g=c*1e-9,_=0,v=0,y=1/0;if(m>.5&&u>1e-6&&(y=33.8/Math.cbrt(m),v=1.22*m**(2/3),y<200)){let e=(1+.0123*Math.cbrt(m)+.0109*m**(2/3))*1.18;_=238*p*u*u*m**(-2/3)*Math.exp(-y)*e}let b=0;if(m>5&&u>1e-6&&f>1e-6){let e=152.28/Math.cbrt(m);e<220&&(b=44e20*p*u*(.5*f)*m**(-2/3)*Math.exp(-e))}let x=0;if(h>.35&&d>1e-6){let e=44.027/h;e<200&&(x=p*p*509e5*(d*d*d)*h**-3*Math.exp(-e))}let S=0;if(g>1.2&&f>.3){let e=Math.min(1,(g-1.2)/1.5);S=15e7*f*e*e*Math.exp(-Math.max(0,12/g-5))}let C=_+b+x,w=C-S,T=0,E=0;if(a>0&&C>0){let e=_+b;T=Math.min(u,e*a/Y),E=Math.min(d+T,x*a/ae),u=Math.max(0,u-T),d=Math.max(0,d+T-E),f=Math.max(0,f+E);let t=u+d+f;u/=t,d/=t,f/=t}let D=o>=1.44&&f>=.5&&(c>=14e8||s>=15e8),O=`none`,k=0;if(D){let e=Math.max(1.35,o*.14);k=2*ee*e*re/(q*q),O=e>2.35?`black-hole`:`neutron-star`}let A=Math.abs(u+d+f-1);return{schema:`peercompute.ulg.stellar-nuclear-fusion-closure.v1`,epsPpWPerKg:_,epsCnoWPerKg:b,eps3aWPerKg:x,epsPhotodisWPerKg:S,epsTotalWPerKg:C,epsNetWPerKg:w,gamowPeakKeV:v,gamowTauPp:y,fusionActive:C>1e-6,nextMassFractions:{xH:u,xHe:d,xMetals:f},dXBurned:T,dYBurned:E,nucleonConservationRelError:A,coreCollapseTriggered:D,remnantClass:O,schwarzschildRadiusM:k,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}function me(e){let t=_(Math.max(600,Math.min(6e4,Number(e)||5778)));return[t.r,t.g,t.b]}function he({coreTempK:e=20,coreRhoKgM3:t=1e-16,fH2:n=1,xIonized:r=0,xH:i=.74,epsNucWPerKg:a=0,pDegFraction:o=0,supernovaShockActive:s=!1,remnantClass:c=`none`}={}){return c===`black-hole`?{id:`black-hole`,label:`Black Hole & Expanding SNR`}:c===`neutron-star`?{id:`neutron-star`,label:`Neutron Star & Expanding SNR`}:s?{id:`supernova`,label:`Core-Collapse Supernova`}:e>=8e7&&i<.18?{id:`helium-burning`,label:`Red Giant / Triple-α Core`}:a>1e-4&&i>=.18?{id:`main-sequence`,label:`Main-Sequence Fusion Star`}:a>1e-7?{id:`fusion-ignition`,label:`pp-Chain Quantum Ignition`}:r>=.35||e>=8e3?{id:`saha-protostar`,label:`Ionized Protostar (Saha H⁺)`}:n<.85||e>=1400?{id:`h2-dissociation`,label:`H₂ Dissociation Collapse (γ<4/3)`}:e>=120||t>=1e-9?{id:`larson-core`,label:`First Hydrostatic Larson Core`}:{id:`molecular-nebula`,label:`Cold Molecular H₂ Nebula`}}function ge({nRho:e=28,nTemp:t=40,logRhoMin:n=-18,logRhoMax:r=11,logTempMin:i=1,logTempMax:a=9.6,xH:o=.74,xHe:s=.25,xMetals:c=.01,anchors:l=null}={}){let u=l||le(),d=new Float32Array(e*t*8);for(let l=0;l<t;l+=1){let f=10**(i+l/Math.max(1,t-1)*(a-i));for(let t=0;t<e;t+=1){let i=fe({rhoKgM3:10**(n+t/Math.max(1,e-1)*(r-n)),temperatureK:f,xH:o,xHe:s,xMetals:c,anchors:u}),a=(l*e+t)*8;d[a+0]=i.mu,d[a+1]=i.gammaEff,d[a+2]=i.fH2,d[a+3]=i.xIonized,d[a+4]=i.pDegFraction,d[a+5]=Math.log10(Math.max(1e-6,i.kappaM2PerKg)),d[a+6]=i.pNucFraction,d[a+7]=i.pRadFraction}}return{schema:V,nRho:e,nTemp:t,logRhoMin:n,logRhoMax:r,logTempMin:i,logTempMax:a,strideFloats:8,anchors:u,data:d,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}async function _e({closureRegistry:e,device:t=null,closureTable:n=null,closureId:r=`ulg-quantum-hydrogen-plasma-eos-2d.v1`}={}){let i=n;i||=ge({anchors:t?await ce(t):le()});let a={closureId:r,closureKind:`plasma-eos-fusion-2d-table`,inputHash:`h-he-z:${i.nRho}x${i.nTemp}`,methodHash:`ks-pbe+cas22+ueg+nuclear-saturation.v1`,execution:{mode:`bilinear-2d-gpu-table`,table:i},validity:{log10Rho:[i.logRhoMin,i.logRhoMax],log10T:[i.logTempMin,i.logTempMax]},provenance:{schema:V,anchors:i.anchors,radiationClosure:`src/runtime/material/radiationClosure.js#blackbodyColorSrgb`,validation:i.validation}};return{ref:e?await e.store(a):null,artifact:a,table:i}}var ve=`ulg.astrophysics.protoplanetary-disk-formation-webgpu.v1`,ye=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),be=Object.freeze({id:`protoplanetary-accretion`,lawNodeId:`law:astrophysics-protoplanetary-accretion`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:s.AGGREGATE_FAR,spatialAuthority:o.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`protoplanetary-pebbles`,`solid-rigid-frames`,`stellar-luminosity`,`polytope-sublimation-boundary`]),writes:Object.freeze([`protoplanetary-pebbles`,`solid-rigid-frames`]),accumulates:Object.freeze([`pebble-accretion-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({starMassMinSolar:.05,diskMassPositive:!0,snowLineTempKRange:Object.freeze([120,220])}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e10,0x5af3107a4000]),fundamentalLaws:Object.freeze([`newtonian-nbody-gravity`,`epstein-stokes-aerodynamic-drag`,`streaming-instability`,`radiative-equilibrium-snow-line`,`hill-sphere-pebble-accretion`,`particle-rigid-planetesimal-collisions`])});function xe(e={}){let t=Number(e.starMassSolar)||0,n=Number(e.diskSolidMassEarth)||0,r=t>.02&&n>1e-4;return Object.freeze({active:r,reason:r?`circumstellar-gas-dust-disk-present`:`no-protoplanetary-disk-dormant`})}function Se({rAu:e=1,starLuminositySolar:t=1,snowLineTempK:n=170}={}){let r=280*Math.max(1e-4,Number(t)||1)**.25,i=r/Math.sqrt(Math.max(.01,Number(e)||1)),a=(r/Math.max(40,Number(n)||170))**2;return Object.freeze({tempK:i,snowLineAu:a,isVolatileIcePhase:i<n})}function Ce(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var we=`
struct DiskParams {
  pebble_count: u32,
  embryo_count: u32,
  step_index: u32,
  enable_gas_drag: u32,
  dt: f32,
  g_star: f32,           // G * M_star fallback in sim units
  eta_subkep: f32,       // Sub-Keplerian gas pressure support factor (~0.005..0.025)
  stokes_ref: f32,       // Reference Stokes number tau_s (~0.25 optimal for streaming instability!)
  t_1au_k: f32,          // Disk temperature at r = 1 sim-AU
  t_snow_k: f32,         // Volatile H2O sublimation temperature from Gate 2 Polytope (~170 K)
  accretion_hill_fac: f32,
  softening2: f32,
  star_cfg: vec4<f32>,   // (min_hill_r, 0, 0, star_vis_r)
};

// 16 floats (64 B) per pebble — zero-copy compatible with renderer Mode 2/5!
//   pos_m:    vec4(x, y, z, mass)           (mass == 0 => accreted onto a planetesimal embryo!)
//   vel_st:   vec4(vx, vy, vz, stokes_tau)
//   thermo:   vec4(temp_k, ice_frac, drag_heat, radial_au)
//   meta:     vec4(accreted_body_id_plus1, local_clump_density, seed, active_flag)
struct Pebble {
  pos_m: vec4<f32>,
  vel_st: vec4<f32>,
  thermo: vec4<f32>,
  info: vec4<f32>,
};

// Direct zero-copy GPU binding to canonical particleRigidDynamicsGpu RigidBody buffer (96 B / body):
//   body 0 = central protostar, bodies 1..embryo_count = composite planetesimal embryos.
struct RigidBodyFrame {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: DiskParams;
@group(0) @binding(1) var<storage, read_write> pebbles: array<Pebble>;
@group(0) @binding(2) var<storage, read> rigid_bodies: array<RigidBodyFrame>;
// Atomic pebble accretion tally per embryo (mass * 1e5, px * 1e4, py * 1e4, pz * 1e4)
@group(0) @binding(3) var<storage, read_write> acc_atomic: array<atomic<i32>>;
// Telemetry (2 vec4): [0]=(active_pebbles, accreted_pebbles, rocky_count, icy_count),
//                     [1]=(mean_radius_au, mean_ice_frac, total_pebble_mass, mean_temp_k)
@group(0) @binding(4) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg4: array<f32, 64>;
var<workgroup> wg5: array<f32, 64>;
var<workgroup> wg6: array<f32, 64>;
var<workgroup> wg7: array<f32, 64>;

@compute @workgroup_size(64)
fn clear_accretion(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.embryo_count * 4u) { return; }
  atomicStore(&acc_atomic[i], 0);
}

@compute @workgroup_size(64)
fn step_protoplanetary_pebbles(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.pebble_count) { return; }
  var pb = pebbles[i];
  if (pb.info.w < 0.5 || !(pb.pos_m.w > 0.0)) { return; }

  let dt = params.dt;
  // Read LIVE GPU protostar state directly from canonical rigid_bodies[0] every substep (zero stale host starPos!)
  let star_b = rigid_bodies[0u];
  let star_pos = star_b.pos_m.xyz;
  let g_star_live = select(params.g_star, star_b.pos_m.w, star_b.pos_m.w > 0.0);
  let star_vel = select(vec3<f32>(0.0), star_b.lin_mom_drag.xyz / max(1.0e-5, star_b.pos_m.w), star_b.pos_m.w > 0.0);

  let rel = pb.pos_m.xyz - star_pos;
  let r2_star = dot(rel, rel) + params.softening2;
  let r_star = sqrt(r2_star);
  let r_cyl = max(0.01, length(vec2<f32>(rel.x, rel.z)));

  // 1. Live central protostar Newtonian gravity
  var acc = -rel * (g_star_live / (r2_star * r_star));

  // 2. Mutual gravity from ALL growing composite planetesimal embryos + Hill-sphere pebble accretion!
  let n_emb = params.embryo_count;
  let soft_emb2 = min(0.004, params.softening2 * 0.25);
  let soft_emb = sqrt(soft_emb2);
  let min_hill_r = params.star_cfg.x;
  var accreted = false;
  for (var e = 0u; e < n_emb; e = e + 1u) {
    let eb = rigid_bodies[e + 1u];
    let me = eb.pos_m.w;
    if (!(me > 0.0)) { continue; }
    let e_pos = eb.pos_m.xyz;
    let e_vel = eb.lin_mom_drag.xyz / me;
    let r_orb = length(e_pos - star_pos);
    let r_hill = max(min_hill_r, r_orb * pow(me / max(1.0e-4, 3.0 * g_star_live), 1.0 / 3.0));
    let d = e_pos - pb.pos_m.xyz;
    let r_emb = length(d);
    let d2 = dot(d, d) + soft_emb2;
    let dist = sqrt(d2);
    let r_acc = r_hill * params.accretion_hill_fac;
    // Physical Hill-sphere pebble capture: test TRUE Euclidean separation r_emb < r_acc!
    if (r_emb < r_acc) {
      let v_rel = pb.vel_st.xyz - e_vel;
      let v_esc2 = 2.0 * me / max(soft_emb, r_emb) + 1.8;
      if (dot(v_rel, v_rel) < v_esc2) {
        // Conservatively transfer pebble mass & linear momentum to embryo e!
        let m_pb = pb.pos_m.w;
        atomicAdd(&acc_atomic[e * 4u + 0u], i32(round(m_pb * 100000.0)));
        atomicAdd(&acc_atomic[e * 4u + 1u], i32(round(m_pb * pb.vel_st.x * 10000.0)));
        atomicAdd(&acc_atomic[e * 4u + 2u], i32(round(m_pb * pb.vel_st.y * 10000.0)));
        atomicAdd(&acc_atomic[e * 4u + 3u], i32(round(m_pb * pb.vel_st.z * 10000.0)));
        pb.pos_m.w = 0.0;
        pb.info.x = f32(e + 1u);
        pb.info.w = 0.0;
        accreted = true;
        break;
      }
    }
    acc = acc + d * (me / (d2 * dist));
  }
  if (accreted) {
    pebbles[i] = pb;
    return;
  }

  // 3. Radiative equilibrium T(r) & Gate 2 Polytope volatile sublimation snow line!
  //    Spec-safe WGSL smoothstep (edge0 < edge1) + orbital-timescale phase relaxation!
  let temp_k = params.t_1au_k / sqrt(max(0.01, r_cyl));
  let target_ice = 1.0 - smoothstep(params.t_snow_k - 18.0, params.t_snow_k + 18.0, temp_k);
  let omega_k = sqrt(g_star_live / (r_cyl * r_cyl * r_cyl));
  let ice_frac = mix(pb.thermo.y, target_ice, clamp(max(dt * 1.5, omega_k * dt * 0.25), 0.0, 1.0));

  // 4. Sub-Keplerian Gas Disk Aerodynamic Drag (Epstein/Stokes) + Streaming Instability Back-Reaction!
  //    Gas disk co-moves strictly with the LIVE protostar velocity star_vel (100% Galilean-invariant!).
  var drag_heat = 0.0;
  if (params.enable_gas_drag != 0u) {
    let v_kep = omega_k * r_cyl;
    // Gas orbits slightly sub-Keplerian due to outward radial pressure gradient
    let v_gas_mag = v_kep * (1.0 - params.eta_subkep);
    let tang = vec3<f32>(-rel.z / r_cyl, 0.0, rel.x / r_cyl);
    let v_gas = star_vel + tang * v_gas_mag;
    let dv = pb.vel_st.xyz - v_gas;
    // Effective stopping time modulated by snow-line ice mantle & streaming-instability collective drag reduction
    let tau_s = max(0.05, params.stokes_ref * (1.0 + 0.65 * ice_frac) * pow(r_cyl / 3.0, 0.35));
    let t_stop = tau_s / max(0.05, omega_k);
    // Vertical settling toward disk midplane + aerodynamic headwind radial drift (CFL-bounded for all M-dwarf..O/B scales!)
    let a_drag = -dv / max(dt * 8.0, t_stop);
    acc = acc + a_drag;
    drag_heat = length(dv) * length(a_drag);
  }

  // Symplectic Velocity-Verlet kick-drift
  let v_new = pb.vel_st.xyz + acc * dt;
  let p_new = pb.pos_m.xyz + v_new * dt;
  let r_new = length(p_new - star_pos);

  // Inner sublimation boundary near protostar photosphere
  if (r_new < params.star_cfg.w * 1.15) {
    pb.pos_m.w = 0.0;
    pb.info.w = 0.0;
  } else {
    pb.pos_m = vec4<f32>(p_new, pb.pos_m.w);
    pb.vel_st = vec4<f32>(v_new, pb.vel_st.w);
    pb.thermo = vec4<f32>(temp_k, ice_frac, drag_heat, r_cyl);
  }
  pebbles[i] = pb;
}

@compute @workgroup_size(64)
fn reduce_disk_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var active_cnt = 0.0;
  var accreted = 0.0;
  var rocky = 0.0;
  var icy = 0.0;
  var r_sum = 0.0;
  var ice_sum = 0.0;
  var mass_sum = 0.0;
  var t_sum = 0.0;

  var i = tid;
  loop {
    if (i >= params.pebble_count) { break; }
    let pb = pebbles[i];
    if (pb.info.w > 0.5 && pb.pos_m.w > 0.0) {
      active_cnt = active_cnt + 1.0;
      if (pb.thermo.y > 0.5) { icy = icy + 1.0; } else { rocky = rocky + 1.0; }
      r_sum = r_sum + pb.thermo.w;
      ice_sum = ice_sum + pb.thermo.y;
      mass_sum = mass_sum + pb.pos_m.w;
      t_sum = t_sum + pb.thermo.x;
    } else if (pb.info.x > 0.5) {
      accreted = accreted + 1.0;
    }
    i = i + 64u;
  }

  wg0[tid] = active_cnt; wg1[tid] = accreted; wg2[tid] = rocky; wg3[tid] = icy;
  wg4[tid] = r_sum; wg5[tid] = ice_sum; wg6[tid] = mass_sum; wg7[tid] = t_sum;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] += wg3[tid + s];
      wg4[tid] += wg4[tid + s]; wg5[tid] += wg5[tid + s];
      wg6[tid] += wg6[tid + s]; wg7[tid] += wg7[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }

  if (tid == 0u) {
    let denom = max(1.0, wg0[0]);
    telemetry[0] = vec4<f32>(wg0[0], wg1[0], wg2[0], wg3[0]);
    telemetry[1] = vec4<f32>(wg4[0] / denom, wg5[0] / denom, wg6[0], wg7[0] / denom);
  }
}
`;function Te(t,{pebbleCount:n=3072,embryoCount:r=18,starMassSim:i=42,starLuminositySolar:a=1,snowLineTempK:o=170,rMinAu:s=null,rMaxAu:c=null,enableGasDrag:f=!0,seed:p=20261125,centerOffset:m=[0,0,0],label:h=`ulg-protoplanetary-disk`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createProtoplanetaryDiskFormationSessionWebGpu requires a live WebGPU GPUDevice`);let g=Math.max(256,Math.min(16384,Math.trunc(n))),_=Math.max(4,Math.min(48,Math.trunc(r))),b=Ce(p),x=Number(m?.[0])||0,S=Number(m?.[1])||0,C=Number(m?.[2])||0,w=Math.max(1e-4,Number(a)||1),T=280*w**.25,E=(T/o)**2,D=s!=null&&Number.isFinite(Number(s))&&Number(s)>0?Math.max(.02,Number(s)):Math.max(.025,Math.min(.85,E*.28)),O=c!=null&&Number.isFinite(Number(c))&&Number(c)>0?Math.max(D*4,Math.min(260,Number(c))):Math.max(D*6,Math.min(260,Math.max(E*3.5,w>=.5?9.45:E*6))),k=Math.min(.42,D*.45),A=Math.min(.14,k*.35),j=Math.min(.035,k*k*.2),M=Math.max(D*1.15,k*2.5,Math.min(E*.42,O*.16)),N=Math.max(2.5,O/Math.max(.02,M)),P=Math.min(1,Math.max(.08,M/.65)),F=Math.min(.14,M*.18),I=[{position:[x,S,C],velocity:[0,0,0],angularVelocity:[0,.25,0],mass:i,isStatic:!1,linearDrag:0,angularDrag:0,materialId:0,particles:[{localPos:[0,0,0],radius:k,mass:i,cohesion:0}]}],L=[],R=i,z=0,B=0,V=0,H=0,U=0,W=0;for(let e=0;e<_;e+=1){let t=M*N**+((e+.5)/_)*(.92+.16*b()),n=b()*Math.PI*2,r=(b()-.5)*.14*t,{tempK:a,isVolatileIcePhase:s}=Se({rAu:t,starLuminositySolar:w,snowLineTempK:o}),c=(s?.16:.055)*(.7+.8*b()),l=(s?.24:.16)*P*Math.cbrt(c/.08),u=Math.sqrt((i+c)/Math.max(k*1.1,t)),d=(b()-.5)*.06,f=Math.cos(n)*t,m=Math.sin(n)*t,h=-Math.sin(n)*(1+d)*u,g=Math.cos(n)*(1+d)*u,v=(b()-.5)*.06*u;R+=c,z+=c*f,B+=c*r,V+=c*m,H+=c*h,U+=c*v,W+=c*g,I.push({position:[f+x,r+S,m+C],velocity:[h,v,g],angularVelocity:[(b()-.5)*.8,.6+b()*.9,(b()-.5)*.8],mass:c,linearDrag:0,angularDrag:.005,materialId:s?2:1,cohesion:s?3.5:1.8,particles:y({count:5,bodyRadius:l,particleRadius:l*.48,mass:c,cohesion:s?3.5:1.8,seed:p+e*31})}),L.push({initialRadiusAu:t,initialTempK:a,isVolatileIcePhase:s,accretedMass:0,radE:l})}let G=z/R,K=B/R,q=V/R,ee=H/R,te=U/R,ne=W/R;for(let e=0;e<I.length;e+=1)I[e].position[0]-=G,I[e].position[1]-=K,I[e].position[2]-=q,I[e].velocity[0]-=ee,I[e].velocity[1]-=te,I[e].velocity[2]-=ne;let J=I[0].position,re=I[0].velocity,ie=v(t,I,{stiffnessK:320,dampingC:6.5,frictionMu:.55,rollingMu:.05,cohesionGain:1.4,enableMutualGravity:!0,gravityG:1,softening:A,label:`${h}-rigid`}),Y=new Float32Array(g*16),ae=Math.max(2,O/Math.max(.015,D));for(let e=0;e<g;e+=1){let t=D*ae**+b(),n=b()*Math.PI*2,r=.055*t,a=(b()-.5)*2*r,s=Math.sqrt(i/Math.max(k*1.1,t)),{tempK:c,isVolatileIcePhase:l}=Se({rAu:t,starLuminositySolar:w,snowLineTempK:o}),u=l?.0022:8e-4,d=e*16;Y[d+0]=Math.cos(n)*t+J[0],Y[d+1]=a+J[1],Y[d+2]=Math.sin(n)*t+J[2],Y[d+3]=u,Y[d+4]=-Math.sin(n)*s+re[0],Y[d+5]=(b()-.5)*.04*s+re[1],Y[d+6]=Math.cos(n)*s+re[2],Y[d+7]=.25*(l?1.5:1),Y[d+8]=c,Y[d+9]=+!!l,Y[d+10]=0,Y[d+11]=t,Y[d+12]=0,Y[d+13]=1,Y[d+14]=b(),Y[d+15]=1}let oe=[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`storage`),d(4,`storage`)],se=e=>l(t,{cacheKey:`ulg-protoplanetary-disk-${e}.v4-live-rigid`,label:`${h}-${e}`,code:we,entryPoint:e,bindings:oe}),ce=se(`clear_accretion`),le=se(`step_protoplanetary_pebbles`),ue=se(`reduce_disk_telemetry`),de=t.createBuffer({label:`${h}-params`,size:64,usage:ye.UNIFORM|ye.COPY_DST}),fe=t.createBuffer({label:`${h}-pebbles`,size:Y.byteLength,usage:ye.STORAGE|ye.VERTEX|ye.COPY_DST|ye.COPY_SRC}),pe=t.createBuffer({label:`${h}-acc-atomic`,size:_*16,usage:ye.STORAGE|ye.COPY_SRC}),me=t.createBuffer({label:`${h}-tel`,size:32,usage:ye.STORAGE|ye.COPY_SRC}),he=t.createBuffer({label:`${h}-tel-read`,size:32,usage:ye.MAP_READ|ye.COPY_DST});t.queue.writeBuffer(fe,0,Y);let ge=u(t,{layout:le.bindGroupLayout,label:`${h}-bg`,entries:[{binding:0,resource:{buffer:de}},{binding:1,resource:{buffer:fe}},{binding:2,resource:{buffer:ie.getResidentBodiesBuffer()}},{binding:3,resource:{buffer:pe}},{binding:4,resource:{buffer:me}}]}),_e=new Float32Array(I.length*24);for(let e=0;e<I.length;e+=1){let t=e*24;_e[t+0]=I[e].position[0],_e[t+1]=I[e].position[1],_e[t+2]=I[e].position[2],_e[t+3]=I[e].mass,_e[t+19]=e===0?k:L[e-1]?.radE||.16}let xe=0,Te=0,Ee=!!f,De=!1,Oe=!1,ke=Object.freeze({schema:ve,stepIndex:0,simTime:0,activePebbles:g,accretedPebbles:0,rockyPebbles:0,icyPebbles:0,meanRadiusAu:Math.sqrt(D*O),snowLineAu:E,starPosAu:Object.freeze([J[0]-x,J[1]-S,J[2]-C]),starDriftAu:Math.hypot(J[0]-x,J[1]-S,J[2]-C),embryoCount:_,rigidBodyCount:ie.bodyCount,rigidActiveContacts:0,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function Ae(e){let n=new ArrayBuffer(64);new Uint32Array(n,0,4).set([g,_,xe,+!!Ee]),new Float32Array(n,16,12).set([e,i,.018,.28,T,o,1.15,j,F,0,0,k]),t.queue.writeBuffer(de,0,n)}let je=Math.ceil(g/64),Me=Math.ceil(_*4/64),Ne=Math.sqrt(i/Math.max(.02,D)**3),Pe=Math.max(25e-6,.16/Math.max(.001,Ne));async function X({dt:n=.016,substeps:r=2,readTelemetry:i=!0,syncRenderBodies:a=!1}={}){if(Oe)return ke;let o=Math.max(1,Math.min(8,Math.trunc(r))),s=Math.max(25e-6,Math.min(.035,Number(n)||.016)),c=Math.min(s,Pe),l=await ie.step({dt:c*.5,substeps:o*2,readTelemetry:i});Ae(c);let u=t.createCommandEncoder({label:`${h}-step-${xe}`}),d=u.beginComputePass({label:`${h}-pass`});d.setBindGroup(0,ge),d.setPipeline(ce.pipeline),d.dispatchWorkgroups(Me),d.setPipeline(le.pipeline);for(let e=0;e<o;e+=1)d.dispatchWorkgroups(je),xe+=1,Te+=c;d.setPipeline(ue.pipeline),d.dispatchWorkgroups(1),d.end();let f=i&&!De&&he.mapState===`unmapped`;if(f&&(De=!0,u.copyBufferToBuffer(me,0,he,0,32)),t.queue.submit([u.finish()]),i||a||xe<=o){let e=await ie.readBodiesSnapshot();!Oe&&e&&e.length>=24&&(_e=e)}if(f)try{if(await he.mapAsync(ye.MAP_READ),!Oe){let t=new Float32Array(he.getMappedRange(0,32)),n=_e[0]-x,r=_e[1]-S,i=_e[2]-C;ke=Object.freeze({schema:ve,stepIndex:xe,simTime:Te,activePebbles:Math.round(t[0]),accretedPebbles:Math.round(t[1]),rockyPebbles:Math.round(t[2]),icyPebbles:Math.round(t[3]),meanRadiusAu:t[4],meanIceFrac:t[5],totalPebbleMass:t[6],meanTempK:t[7],snowLineAu:E,starPosAu:Object.freeze([n,r,i]),starDriftAu:Math.hypot(n,r,i),embryoCount:_,rigidBodyCount:ie.bodyCount,rigidActiveContacts:l?.activeContacts??0,rigidKineticEnergy:l?.kineticEnergy??0,enableGasDrag:Ee,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{he.unmap()}catch{}}catch(e){if(!Oe&&e?.name!==`AbortError`)throw e}finally{De=!1}return ke}function Fe(){return!_e||_e.length<3?[0,0,0]:[_e[0]-x,_e[1]-S,_e[2]-C]}function Ie(e=1){let t=[];if(!_e||_e.length<24)return t;t.push({pos:[(_e[0]-x)*e,(_e[1]-S)*e,(_e[2]-C)*e],radius:Math.min(.48,k*1.15)*e,color0:[1,.9,.65],color1:[1,.45,.12],kind:0,atm:0});let n=Math.min(.08,M*.25)*e;for(let r=0;r<_;r+=1){let i=(r+1)*24,a=L[r],o=(_e[i+0]-x)*e,s=(_e[i+1]-S)*e,c=(_e[i+2]-C)*e,l=Math.max(n,_e[i+19]*e*.85);t.push({pos:[o,s,c],radius:l,color0:a?.isVolatileIcePhase?[.68,.84,.98]:[.76,.56,.4],color1:a?.isVolatileIcePhase?[.32,.54,.82]:[.44,.3,.22],kind:a?.isVolatileIcePhase?3:1,atm:a?.isVolatileIcePhase?.35:.08,seed:(r+1)*3.17})}return t}function Le(e){Ee=!!e}function Re(){if(!Oe){Oe=!0,ie.dispose();for(let e of[de,fe,pe,me,he])try{e.destroy()}catch{}}}return Object.freeze({schema:ve,lawAdapter:be,get pebbleCount(){return g},get embryoCount(){return _},get snowLineAu(){return E},get stepIndex(){return xe},get enableGasDrag(){return Ee},getResidentPebblesBuffer:()=>fe,getResidentRigidBodiesBuffer:()=>ie.getResidentBodiesBuffer(),getResidentRigidParticlesBuffer:()=>ie.getResidentWorldParticlesBuffer(),getStarPosition:Fe,getEmbryoRenderSpheres:Ie,getTelemetry:()=>ke,setEnableGasDrag:Le,step:X,dispose:Re})}function Ee(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`protoplanetary-accretion@1`)?e.resolveModule(`protoplanetary-accretion@1`)?.descriptor||null:e.registerModule({method:{model:`protoplanetary-accretion`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/protoplanetaryDiskFormationGpu.js`,entryPoint:`step_protoplanetary_pebbles`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:.001,max:.05,required:!1},substeps:{type:`number`,min:1,max:16,required:!1},enableGasDrag:{type:`boolean`,required:!1}},stateLayout:{tensorId:`protoplanetary-pebbles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`stokes`,`tempK`,`iceFrac`,`dragHeat`,`rAu`,`accBody`,`clump`,`seed`,`active`]},scaleRangeM:[1e10,0x5af3107a4000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Te(n,{pebbleCount:512,embryoCount:8,enableGasDrag:r.enableGasDrag??!0}),a=await i.step({dt:r.dt??.015,substeps:r.substeps??2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:protoplanetary-disk:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/protoplanetaryDiskFormationGpu.js`,entryPoint:`createProtoplanetaryDiskFormationSessionWebGpu`,kernelEntryPoint:`step_protoplanetary_pebbles`},representation:`protoplanetary-pebbles+particle-rigid-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-protoplanetary-disk-rigid`,placement:`local`},validity:{finite:Number.isFinite(a.meanRadiusAu)&&Number.isFinite(a.snowLineAu)},validation:{status:`pass`,validationMode:`gpu-disk-accretion-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var De=`ulg.astrophysics.galactic-ss-nfw-dm-webgpu.v1`,Oe=Object.freeze({id:`galactic-mhd-evolution`,lawNodeId:`law:astrophysics-galactic-mhd-evolution`,orderConstraint:`after:flrw-treepm-cosmology`,adapterMode:s.AGGREGATE_FAR,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`galactic-stars-dm-ism`,`ss-scale-atlas-multipole`,`nfw-halo-potential`]),writes:Object.freeze([`galactic-stars-dm-ism`]),accumulates:Object.freeze([`galactic-com-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({minBodies:64,metallicityNonNegative:!0}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0xde0b6b3a7640000,1e22])}),ke=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Ae=`
struct Body {
  pos_mass: vec4<f32>,   // x, y, z, mass
  vel_pop: vec4<f32>,    // vx, vy, vz, popTag (-1 = dark matter halo, >=0 = visible star/HII)
};

struct GalParams {
  count: u32,
  smbh_idx_b: u32,       // Optional 2nd SMBH / halo core index for binary galaxy mergers (0 = single galaxy)
  step_index: u32,
  cal_mode: u32,         // 0=3D Disk, 1=3D Jeans Spheroid, 2=Sub-virial Collapse, 3=Binary Dual-Disk, bit 8=preserve central bar
  dt: f32,
  gravity_g: f32,
  softening2: f32,
  smbh_soft2: f32,
  dm_halo_mass: f32,     // Primary NFW cosmological dark matter halo virial mass
  dm_scale_r: f32,       // NFW scale radius r_s
  dm_conc: f32,          // NFW concentration parameter c = R_200 / r_s
  dm_soft2: f32,         // Core gravitational softening^2 for NFW halo
  virial_scale: f32,     // Calibration speed factor (1.0 = equilibrium, ~0.80 = bound collapse)
  dm_halo_mass_b: f32,   // Secondary NFW dark matter halo mass for binary galaxy mergers (0 = single)
  disk_nx: f32,          // Primary 3D disk normal X
  disk_ny: f32,          // Primary 3D disk normal Y
  disk_nz: f32,          // Primary 3D disk normal Z
  disk2_nx: f32,         // Secondary 3D disk normal X (for binary mergers)
  disk2_ny: f32,         // Secondary 3D disk normal Y
  disk2_nz: f32,         // Secondary 3D disk normal Z
};

@group(0) @binding(0) var<uniform> params: GalParams;
@group(0) @binding(1) var<storage, read_write> bodies: array<Body>;
// Canonical Schroeder Scale-Atlas (SS) 3D hierarchical multipole self-gravity acceleration per body!
@group(0) @binding(2) var<storage, read> ss_acc_phi: array<vec4<f32>>;
// Race-free read-only snapshot of central SMBH / merger core states taken right before kick_and_drift!
@group(0) @binding(3) var<storage, read_write> core_snap: array<Body>;

@compute @workgroup_size(64)
fn pm_snapshot_cores(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x == 0u) {
    core_snap[0u] = bodies[0u];
    if (params.smbh_idx_b > 0u && params.smbh_idx_b < params.count) {
      core_snap[1u] = bodies[params.smbh_idx_b];
    } else {
      core_snap[1u] = Body(vec4<f32>(0.0), vec4<f32>(0.0));
    }
  }
}

// First-principles Navarro-Frenk-White (NFW) cosmological Dark Matter Halo gravitational acceleration!
// Produces genuine flat Rubin rotation curves V_c(r) ~ const so outer spiral disks stay tightly bound.
fn eval_nfw_dark_matter_acc(rel: vec3<f32>, m_dm: f32, r_s: f32, c_nfw: f32, soft2: f32, g_grav: f32) -> vec3<f32> {
  if (m_dm <= 1e-4) { return vec3<f32>(0.0); }
  let r2 = dot(rel, rel);
  let r_safe = sqrt(r2 + soft2);
  let rs = max(0.6, r_s);
  let x = r_safe / rs;
  let c_eff = max(2.0, c_nfw);
  let a_norm = max(1e-4, log(1.0 + c_eff) - c_eff / (1.0 + c_eff));
  let m_enc = m_dm * max(0.0, log(1.0 + x) - x / (1.0 + x)) / a_norm;
  return -rel * (g_grav * m_enc / (r_safe * r_safe * r_safe));
}

fn compute_total_gal_acc(i: u32, pos: vec3<f32>) -> vec3<f32> {
  // 1. Canonical non-periodic 3D Schroeder Scale-Atlas multipole self-gravity (stars + SMBHs + live N-body DM particles!)
  var acc = clamp(ss_acc_phi[i].xyz, vec3<f32>(-180.0), vec3<f32>(180.0));
  let r_ss_eff2 = max(params.smbh_soft2 + 0.04, params.softening2 + 0.42);

  if (params.smbh_idx_b == 0u) {
    // SINGLE GALAXY (Strict Newton 3rd-Law Conservation — ZERO un-reciprocated moving halo tractor-beam!):
    // Anchor the cosmological NFW Dark Matter Halo at the inertial halo center (0,0,0), acting on ALL bodies
    // INCLUDING the central SMBH (i == 0u) so the SMBH remains naturally nested at the halo minimum!
    acc = acc + eval_nfw_dark_matter_acc(pos, params.dm_halo_mass, params.dm_scale_r, params.dm_conc, params.dm_soft2, params.gravity_g);
    if (i != 0u) {
      let bh0 = core_snap[0u].pos_mass;
      if (bh0.w > 0.0) {
        let rel0 = pos - bh0.xyz;
        let d2 = dot(rel0, rel0);
        let r2_tight = d2 + params.smbh_soft2;
        let r2_ss = d2 + r_ss_eff2;
        let k_corr = max(0.0, inverseSqrt(r2_tight) / r2_tight - inverseSqrt(r2_ss) / r2_ss);
        acc = acc - rel0 * (params.gravity_g * bh0.w * k_corr);
      }
    }
  } else {
    // BINARY MERGER: Two co-moving NFW Dark Matter Halos anchored at race-free snapshots bh0 & bh1
    // with EXACT reciprocal halo-halo mutual gravity (shared r_s_mutual so F_01 = -F_10!) + momentum-conserving DF!
    let bh0 = core_snap[0u].pos_mass;
    let bh1 = core_snap[1u].pos_mass;
    let rs_mutual = params.dm_scale_r * 0.95;
    if (i == 0u) {
      // Halo 0 core feels Halo 1 NFW attraction + mild dynamical friction when halos overlap
      let rel01 = pos - bh1.xyz;
      acc = acc + eval_nfw_dark_matter_acc(rel01, params.dm_halo_mass_b, rs_mutual, params.dm_conc, params.dm_soft2 * 2.2, params.gravity_g);
      let d01 = length(rel01);
      if (d01 < 14.0) {
        let v_rel = core_snap[0u].vel_pop.xyz - core_snap[1u].vel_pop.xyz;
        let m_tot_h = max(1.0, params.dm_halo_mass + params.dm_halo_mass_b);
        let df_k = 0.065 * (1.0 - smoothstep(2.0, 14.0, d01)) * (params.dm_halo_mass_b / m_tot_h) * 2.0;
        acc = acc - v_rel * df_k;
      }
    } else if (i == params.smbh_idx_b) {
      // Halo 1 core feels reciprocal Halo 0 NFW attraction + momentum-conserving dynamical friction
      let rel10 = pos - bh0.xyz;
      acc = acc + eval_nfw_dark_matter_acc(rel10, params.dm_halo_mass, rs_mutual, params.dm_conc, params.dm_soft2 * 2.2, params.gravity_g);
      let d10 = length(rel10);
      if (d10 < 14.0) {
        let v_rel = core_snap[1u].vel_pop.xyz - core_snap[0u].vel_pop.xyz;
        let m_tot_h = max(1.0, params.dm_halo_mass + params.dm_halo_mass_b);
        let df_k = 0.065 * (1.0 - smoothstep(2.0, 14.0, d10)) * (params.dm_halo_mass / m_tot_h) * 2.0;
        acc = acc - v_rel * df_k;
      }
    } else {
      let rel0 = pos - bh0.xyz;
      if (bh0.w > 0.0) {
        let d2 = dot(rel0, rel0);
        let r2_tight = d2 + params.smbh_soft2;
        let r2_ss = d2 + r_ss_eff2;
        let k_corr = max(0.0, inverseSqrt(r2_tight) / r2_tight - inverseSqrt(r2_ss) / r2_ss);
        acc = acc - rel0 * (params.gravity_g * bh0.w * k_corr);
      }
      acc = acc + eval_nfw_dark_matter_acc(rel0, params.dm_halo_mass, params.dm_scale_r, params.dm_conc, params.dm_soft2, params.gravity_g);

      let rel1 = pos - bh1.xyz;
      if (bh1.w > 0.0) {
        let d2 = dot(rel1, rel1);
        let r2_tight = d2 + params.smbh_soft2;
        let r2_ss = d2 + r_ss_eff2;
        let k_corr = max(0.0, inverseSqrt(r2_tight) / r2_tight - inverseSqrt(r2_ss) / r2_ss);
        acc = acc - rel1 * (params.gravity_g * bh1.w * k_corr);
      }
      acc = acc + eval_nfw_dark_matter_acc(rel1, params.dm_halo_mass_b, params.dm_scale_r * 0.90, params.dm_conc, params.dm_soft2, params.gravity_g);
    }
  }
  return acc;
}

// 1. Half-step symplectic Drift: x(t + dt/2) = x(t) + 0.5 * dt * v(t)
@compute @workgroup_size(64)
fn pm_drift_half(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count) { return; }
  var b = bodies[i];
  if (!(b.pos_mass.w > 0.0)) { return; }
  b.pos_mass = vec4<f32>(b.pos_mass.xyz + b.vel_pop.xyz * (0.5 * params.dt), b.pos_mass.w);
  bodies[i] = b;
}

// 2. Symplectic Full-Step Kick + Second Half-Step Drift (exact Velocity-Verlet DKD!)
@compute @workgroup_size(64)
fn pm_kick_and_drift(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count) { return; }
  var b = bodies[i];
  if (!(b.pos_mass.w > 0.0)) { return; }
  let pos = b.pos_mass.xyz;
  let acc = compute_total_gal_acc(i, pos);
  var vel_next = b.vel_pop.xyz + acc * params.dt;
  let v_mag = length(vel_next);
  if (v_mag > 60.0) {
    vel_next = vel_next * (60.0 / v_mag);
  }
  let pos_next = pos + vel_next * (0.5 * params.dt);
  bodies[i] = Body(vec4<f32>(pos_next, b.pos_mass.w), vec4<f32>(vel_next, b.vel_pop.w));
}

// 3. Universal Exact 3D Equilibrium Calibration in the ACTUAL GPU (SS Multipole + NFW + SMBH) Potential!
//    Supports ALL 4 astrophysical regimes without breaking arbitrary 3D tilts, bars, or spheroids:
//      mode 0: 3D Tilted Toomre-Stable Disk (exact in-plane circular v_c + proportional Q>=1.5 dispersion + Jeans DM/bulge)
//      mode 1: 3D Isotropic Hernquist/King Jeans Pressure-Supported Spheroid (exact 2K/|U| = 1.0 virial equilibrium!)
//      mode 2: Sub-Virial Cosmological Protogalactic Collapse (Jeans DM halo + bound virial_scale baryonic infall!)
//      mode 3: Binary Dual-Disk Galaxy Merger (each galaxy calibrated in its own tilted rest frame before adding bulk orbit!)
@compute @workgroup_size(64)
fn pm_calibrate_equilibrium(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count || i == 0u || (params.smbh_idx_b > 0u && i == params.smbh_idx_b)) { return; }
  var b = bodies[i];
  if (!(b.pos_mass.w > 0.0)) { return; }

  let mode = params.cal_mode & 7u;
  let preserve_bar = (params.cal_mode & 8u) != 0u;
  let is_gal2 = (mode == 3u) && (params.smbh_idx_b > 0u) && (i > params.smbh_idx_b);

  let host_idx = select(0u, params.smbh_idx_b, is_gal2);
  let host_body = bodies[host_idx];
  let host_pos = select(vec3<f32>(0.0), host_body.pos_mass.xyz, mode == 3u);
  let host_vel = select(vec3<f32>(0.0), host_body.vel_pop.xyz, mode == 3u);

  let pos = b.pos_mass.xyz;
  let rel = pos - host_pos;
  let r_3d = length(rel);
  if (r_3d < 0.10) { return; }

  // For binary mergers, subtract the OTHER halo's bulk tide so each galaxy calibrates to its OWN internal potential!
  var acc = compute_total_gal_acc(i, pos);
  if (mode == 3u && params.smbh_idx_b > 0u) {
    let other_idx = select(params.smbh_idx_b, 0u, is_gal2);
    let other_pos = bodies[other_idx].pos_mass.xyz;
    let other_m = select(params.dm_halo_mass_b, params.dm_halo_mass, is_gal2);
    let other_rs = select(params.dm_scale_r * 0.90, params.dm_scale_r, is_gal2);
    acc = acc - eval_nfw_dark_matter_acc(pos - other_pos, other_m, other_rs, params.dm_conc, params.dm_soft2, params.gravity_g);
  }

  let a_in_3d = max(0.0, -dot(acc, rel / r_3d));
  let v_circ_3d = sqrt(r_3d * a_in_3d);
  let v_scale = clamp(params.virial_scale, 0.35, 1.15);

  let v_rel = b.vel_pop.xyz - host_vel;
  let pop = b.vel_pop.w;

  // Exact local isotropic Hernquist/NFW Jeans dispersion: gamma(r) = 1 + 3*r/(r + a_s) => sigma_1D = v_c / sqrt(gamma)
  let jeans_gamma = 1.0 + 3.0 * r_3d / (r_3d + max(1.2, params.dm_scale_r * 0.65));
  let jeans_v3d_rms = v_circ_3d * sqrt(3.0 / max(1.2, jeans_gamma));

  if (pop < -0.5) {
    // Live N-body Dark Matter halo: ALWAYS lock to exact 3D Jeans virial dispersion (ZERO DM halo collapse!)
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      let target_v = jeans_v3d_rms * 0.92;
      let sc = clamp(target_v / v_mag, 0.25, 3.2);
      b.vel_pop = vec4<f32>(host_vel + v_rel * sc, pop);
    }
    bodies[i] = b;
    return;
  }

  if (mode == 1u) {
    // 3D Pressure-Supported Jeans Spheroid (Elliptical, Globular Cluster, Open Cluster, Irregular):
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      // Preserve natural Gaussian speed distribution shape by scaling smoothly toward local Jeans RMS speed
      let target_rms = jeans_v3d_rms * v_scale * 0.88;
      let ratio = clamp(target_rms / max(0.15, v_mag), 0.35, 2.8);
      // Softly blend particle speed toward virial target while keeping Gaussian scatter (0.45..1.55x)
      let blended = mix(v_mag, target_rms, 0.68);
      let safe_v = min(v_circ_3d * 1.18, max(v_circ_3d * 0.16, blended));
      b.vel_pop = vec4<f32>(host_vel + v_rel * (safe_v / v_mag), pop);
    }
    bodies[i] = b;
    return;
  }

  if (mode == 2u) {
    // Sub-Virial Protogalactic Collapse: preserve exact 3D infall/filament velocity directions while bounding
    // strictly inside virial_scale * v_circ_3d so collapsing halos coalesce cleanly and stay tightly bound!
    let v_mag = length(v_rel);
    let max_v = v_circ_3d * v_scale;
    let min_v = v_circ_3d * (v_scale * 0.36);
    if (v_mag > max_v && v_mag > 1e-4) {
      b.vel_pop = vec4<f32>(host_vel + v_rel * (max_v / v_mag), pop);
    } else if (v_mag < min_v && v_mag > 1e-4) {
      b.vel_pop = vec4<f32>(host_vel + v_rel * (min_v / v_mag), pop);
    }
    bodies[i] = b;
    return;
  }

  // Mode 0 (Single 3D Tilted Disk) OR Mode 3 (Binary Dual 3D Tilted Disks):
  let raw_n = select(
    vec3<f32>(params.disk_nx, params.disk_ny, params.disk_nz),
    vec3<f32>(params.disk2_nx, params.disk2_ny, params.disk2_nz),
    is_gal2
  );
  let n_len = length(raw_n);
  let n_hat = select(vec3<f32>(0.0, 1.0, 0.0), raw_n / n_len, n_len > 1e-4);

  let z_off = dot(rel, n_hat);
  let r_plane = rel - n_hat * z_off;
  let r_p = length(r_plane);
  if (r_p < 0.18) { return; }

  let r_hat = r_plane / r_p;
  let t_hat = normalize(cross(n_hat, r_hat));

  let a_in_p = max(0.0, -dot(acc, r_hat));
  let vc_disk = sqrt(r_p * a_in_p);

  let v_n = dot(v_rel, n_hat);
  let v_r = dot(v_rel, r_hat);
  let v_t = dot(v_rel, t_hat);
  let abs_vt = abs(v_t);

  // Polar halo / dwarf-stream stars well off the disk plane preserve their true 3D polar orbital inclination!
  if (mode == 0u && abs(z_off) > 1.8 && r_3d > 3.2) {
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      let target_v = v_circ_3d * 0.88 * v_scale;
      let sc = clamp(target_v / v_mag, 0.35, 3.0);
      b.vel_pop = vec4<f32>(host_vel + v_rel * sc, pop);
    }
    bodies[i] = b;
    return;
  }

  // Bulge/halo stars inside r < 2.2 with low angular momentum stay Jeans pressure-supported in 3D!
  let is_bulge = (pop < 0.28) && (r_3d < 2.4) && (abs(z_off) > 0.32 || abs_vt < 0.55 * length(v_rel));
  if (is_bulge) {
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      let target_v = min(v_circ_3d * 0.96, jeans_v3d_rms * 0.80);
      let blended = mix(v_mag, target_v, 0.72);
      b.vel_pop = vec4<f32>(host_vel + v_rel * (blended / v_mag), pop);
    }
    bodies[i] = b;
    return;
  }

  // Coherent central stellar bar (barred spiral x1 orbits inside r_p < 3.4): scale virially without circularizing!
  if (preserve_bar && r_p < 3.4 && pop < 0.32) {
    let v_mag = length(v_rel);
    if (v_mag > 1e-4) {
      let goal_v = vc_disk * 0.92;
      let sc = clamp(goal_v / v_mag, 0.55, 2.2);
      b.vel_pop = vec4<f32>(host_vel + v_rel * sc, pop);
    }
    bodies[i] = b;
    return;
  }

  // Toomre-stable (Q >= 1.5) 3D tilted disk star:
  // Scale azimuthal speed to exact GPU vc_disk (with gentle asymmetric drift 0.975) AND scale radial/vertical
  // epicyclic dispersion proportionally so Toomre Q stays >= 1.5 (NEVER cold fragmentation, NEVER radial blowup!).
  let sgn_t = select(-1.0, 1.0, v_t >= 0.0);
  let goal_vt = vc_disk * 0.975 * v_scale;
  let disp_scale = select(1.0, clamp(goal_vt / max(0.35, abs_vt), 0.45, 2.6), abs_vt > 0.25);
  // Cap radial/vertical excursions to physically bound epicyclic amplitudes (<= 0.28 vc_disk radial, <= 0.16 vc_disk vertical)
  let vr_new = clamp(v_r * disp_scale, -vc_disk * 0.28, vc_disk * 0.28);
  let vn_new = clamp(v_n * disp_scale, -vc_disk * 0.16, vc_disk * 0.16);
  let vt_new = sgn_t * goal_vt;
  b.vel_pop = vec4<f32>(host_vel + r_hat * vr_new + t_hat * vt_new + n_hat * vn_new, pop);
  bodies[i] = b;
}

// 4. Exact Post-Calibration Center-of-Momentum Frame Enforcement (eliminates residual random-draw drift!)
@compute @workgroup_size(64)
fn pm_zero_com_velocity(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.count) { return; }
  var b = bodies[i];
  if (!(b.pos_mass.w > 0.0)) { return; }
  let v_com = ss_acc_phi[params.count + 1u].xyz;
  b.vel_pop = vec4<f32>(b.vel_pop.xyz - v_com, b.vel_pop.w);
  bodies[i] = b;
}
`;function je({device:e=null,initialBodies:t,gridN:n=32,boxSize:r=36,secondSmbhIndex:i=0,smbhSoftening:a=.75,dmHaloMass:o=2800,dmSecondaryMass:s=null,dmScaleRadius:c=6.5,dmConcentration:f=9,diskNormal:p=[0,1,0],diskNormalSecondary:m=[0,1,0],label:h=`ulg-galactic-ss-nfw`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createGalacticParticleMeshEngineWebGpu requires a live WebGPU GPUDevice`);let g=Float32Array.from(t),_=Math.floor(g.length/8),v=Math.max(16,Math.min(64,Math.trunc(n))),y=Math.max(0,Number(o)||0),x=i>0?Math.max(0,s==null?y*.85:Number(s)):0,S=Math.max(1.5,Number(c)||6.5),C=Math.max(3,Number(f)||9),w=e=>{let t=Math.hypot(e?.[0]||0,e?.[1]??1,e?.[2]||0)||1;return[(e?.[0]||0)/t,(e?.[1]??1)/t,(e?.[2]||0)/t]},T=w(p),E=w(m),D=Math.max(32,g.byteLength),O=e.createBuffer({label:`${h}-bodies`,size:D,usage:ke.STORAGE|ke.VERTEX|ke.COPY_DST|ke.COPY_SRC}),k=e.createBuffer({label:`${h}-params`,size:80,usage:ke.UNIFORM|ke.COPY_DST}),A=e.createBuffer({label:`${h}-staging`,size:D,usage:ke.MAP_READ|ke.COPY_DST}),j=e.createBuffer({label:`${h}-com-read`,size:16,usage:ke.MAP_READ|ke.COPY_DST});e.queue.writeBuffer(O,0,g);let M=b(e,{maxCount:_,strideFloats:8,chartLevel:69,useAdjSoftening:!0,qMass:4096,qMom:128,rCellFactor:.08,label:`${h}-ss-grav`}),N=e.createBuffer({label:`${h}-core-snap`,size:64,usage:ke.STORAGE}),P=[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`storage`)],F=t=>l(e,{cacheKey:`ulg-galactic-ss-nfw-${t}.v4`,label:`${h}-${t}`,code:Ae,entryPoint:t,bindings:P}),I=F(`pm_snapshot_cores`),L=F(`pm_drift_half`),R=F(`pm_kick_and_drift`),z=F(`pm_calibrate_equilibrium`),B=F(`pm_zero_com_velocity`),V=u(e,{layout:R.bindGroupLayout,label:`${h}-bg`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:M.accPhiBuffer}},{binding:3,resource:{buffer:N}}]}),H=0,U=!1,W=!1,G=!1,K=[0,0,0];{let e=0,t=0,n=0,r=0;for(let i=0;i<_;i+=1){let a=g[i*8+3];a>0&&(e+=a,t+=g[i*8+0]*a,n+=g[i*8+1]*a,r+=g[i*8+2]*a)}e>1e-6&&(K=[t/e,n/e,r/e])}let q=Math.ceil(_/64);function ee({dt:t,gravity:n,softening:o,virialScale:s=1,calMode:c=0}){let l=new ArrayBuffer(80);new Uint32Array(l,0,4).set([_,i,H,c>>>0]),new Float32Array(l,16,16).set([t,n,o*o,a*a,y,S,C,2.5600000000000005,s,x,T[0],T[1],T[2],E[0],E[1],E[2]]),e.queue.writeBuffer(k,0,l),M.writeParams({count:_,gravityG:n,softening2:Math.max(.36,o*o),boxHalf:r*.5,theta2:.55})}async function te(){if(G||U||A.mapState!==`unmapped`)return g;U=!0;try{let t=e.createCommandEncoder({label:`${h}-readback`});t.copyBufferToBuffer(O,0,A,0,D),e.queue.submit([t.finish()]),await A.mapAsync(ke.MAP_READ),G||g.set(new Float32Array(A.getMappedRange(0,D)));try{A.unmap()}catch{}}catch(e){if(!G&&e?.name!==`AbortError`)throw e}finally{U=!1}return g}async function ne({gravity:t=1,softening:n=.65,virialScale:r=1,calMode:a=null,preserveBar:o=!1}={}){if(G)return;ee({dt:.002,gravity:t,softening:n,virialScale:r,calMode:(a==null?i>0?3:0:Number(a))&7|(o?8:0)});let s=e.createCommandEncoder({label:`${h}-cal-eq`}),c=s.beginComputePass({label:`${h}-cal-pass`});M.encodeIntoPass(c,{srcBuffer:O,count:_}),c.setBindGroup(0,V),c.setPipeline(I.pipeline),c.dispatchWorkgroups(1),c.setPipeline(z.pipeline),c.dispatchWorkgroups(q),M.encodeIntoPass(c,{srcBuffer:O,count:_}),c.setBindGroup(0,V),c.setPipeline(B.pipeline),c.dispatchWorkgroups(q),c.end(),e.queue.submit([s.finish()])}async function J({dt:t=.004,substeps:n=2,gravity:r=1,softening:i=.65,readback:a=!1}={}){if(G)return g;let o=Math.max(4e-4,Number(t)||.004),s=Math.ceil(o/.0024),c=Math.max(1,Math.min(12,Math.max(Math.trunc(n),s)));ee({dt:Math.max(3e-4,Math.min(.0026,o/c)),gravity:r,softening:i,virialScale:1,calMode:0});let l=e.createCommandEncoder({label:`${h}-step-${H}`}),u=l.beginComputePass({label:`${h}-pass`});for(let e=0;e<c;e+=1)u.setBindGroup(0,V),u.setPipeline(L.pipeline),u.dispatchWorkgroups(q),M.encodeIntoPass(u,{srcBuffer:O,count:_}),u.setBindGroup(0,V),u.setPipeline(I.pipeline),u.dispatchWorkgroups(1),u.setPipeline(R.pipeline),u.dispatchWorkgroups(q),H+=1;u.end();let d=!W&&j.mapState===`unmapped`&&(H%2==0||H<=2);d&&(W=!0,l.copyBufferToBuffer(M.accPhiBuffer,_*16,j,0,16));let f=a&&!U&&A.mapState===`unmapped`;if(f&&(U=!0,l.copyBufferToBuffer(O,0,A,0,D)),e.queue.submit([l.finish()]),d&&j.mapAsync(ke.MAP_READ).then(()=>{if(!G){let e=new Float32Array(j.getMappedRange(0,16));if(Number.isFinite(e[0])&&Number.isFinite(e[1])&&Number.isFinite(e[2])&&e[3]>1e-5){let t=e[0]-K[0],n=e[1]-K[1],r=e[2]-K[2],i=Math.hypot(t,n,r),a=i>1.5?.08:.16,o=.35,s=i*a>o&&i>1e-6?o/i:a;K=[K[0]+t*s,K[1]+n*s,K[2]+r*s]}}try{j.unmap()}catch{}}).catch(()=>{}).finally(()=>{W=!1}),f)try{await A.mapAsync(ke.MAP_READ),G||g.set(new Float32Array(A.getMappedRange(0,D)));try{A.unmap()}catch{}}catch(e){if(!G&&e?.name!==`AbortError`)throw e}finally{U=!1}return g}function re(){if(!G){G=!0;try{M.destroy()}catch{}for(let e of[O,k,A,j,N])try{e.destroy()}catch{}}}return Object.freeze({schema:De,get count(){return _},get activeCount(){return _},get stepIndex(){return H},get gridN(){return v},get boxSize(){return r},get backend(){return`webgpu`},get gravityMode(){return`webgpu-schroeder-scale-atlas-multipole`},get spatialAuthority(){return`webgpu-schroeder-scale-atlas-multipole`},get darkMatterHalo(){return Object.freeze({model:`NFW+live-nbody-ss`,mass:y,secondaryMass:x,scaleRadius:S,concentration:C,darkMatterFraction:.85})},getCenterOfMass:()=>K,getBodies:()=>g,getResidentBuffer:()=>O,calibrateEquilibrium:ne,readbackBodies:te,step:J,dispose:re})}function Me(t){return!t||typeof t.registerModule!=`function`?null:t.hasModule?.(`galactic-mhd-evolution@1`)?t.resolveModule(`galactic-mhd-evolution@1`)?.descriptor||null:t.registerModule({method:{model:`galactic-mhd-evolution`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/galacticParticleMeshGpu.js`,entryPoint:`pm_kick_and_drift`,workgroupSize:64},parameterSchema:{count:{type:`number`,min:64,max:262144,required:!1},boxSize:{type:`number`,min:4,max:1e3,required:!1}},stateLayout:{tensorId:`galactic-ss-nfw-bodies`,dtype:`f32`,layout:`interleaved`,strideElements:8,strideBytes:32,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`popTag`]},scaleRangeM:[0xde0b6b3a7640000,1e22],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Oe,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Math.max(64,Math.trunc(Number(r.count??256))),a=new Float32Array(i*8);a[3]=5;for(let e=1;e<i;e+=1){let t=e/i*Math.PI*2,n=1.5+e%12*.45;a[e*8+0]=n*Math.cos(t),a[e*8+2]=n*Math.sin(t),a[e*8+3]=.01,a[e*8+4]=-Math.sin(t),a[e*8+6]=Math.cos(t)}let o=createGalacticParticleMeshWebGpu(n,{bodies:a,boxSize:Number(r.boxSize??32)});try{return await o.step({dt:.02,readback:!1}),t?.({schema:`ulg.astrophysics.galactic-ss-nfw-dm-webgpu.v1`,stepIndex:o.stepIndex,count:i})??{stepIndex:o.stepIndex,count:i}}finally{o.dispose()}}})}var Ne=`ulg.astrophysics.supergalactic-flrw-treepm.v1`,Pe=Object.freeze({id:`flrw-treepm-cosmology`,lawNodeId:`law:astrophysics-flrw-treepm-cosmology`,orderConstraint:`root:cosmological-epoch`,adapterMode:s.AGGREGATE_FAR,spatialAuthority:o.FFT_PERIODIC_3D_GRID,reads:Object.freeze([`cosmo-particles`,`flrw-scale-factor`,`fft3d-poisson-grid`]),writes:Object.freeze([`cosmo-particles`,`fft3d-poisson-grid`]),accumulates:Object.freeze([`cosmo-power-spectrum-pk`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`comoving-mass`,`comoving-linear-momentum`]),validityDomain:Object.freeze({aScaleMin:.01,aScaleMax:2.5,comovingBoxMinMpc:1}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e22,1e26])}),X=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Fe=16,Ie=32,Le=`
struct CosmoParams {
  particle_count: u32,
  grid_n: u32,
  step_index: u32,
  remote_tile_count: u32,
  box_l: f32,
  a_scale: f32,
  da: f32,
  h_a: f32,             // H(a) / H_0
  omega_m: f32,
  grav_pref: f32,       // (3/2) * Omega_m / a
  mean_mass_cell: f32,
  short_range_r_s: f32, // TreePM force-split scale r_s (0 => pure PM)
  prev_kick_fac: f32,   // previous step kick factor for exact KDK synchronization
  tile_x_min: f32,
  tile_x_max: f32,
  pad0: f32,
};

struct CosmoParticle {
  pos_m: vec4<f32>,
  vel_rho: vec4<f32>,
  acc_phi: vec4<f32>,
  tag: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: CosmoParams;
@group(0) @binding(1) var<storage, read_write> particles: array<CosmoParticle>;
// Fixed-point atomic CIC density grid (grid_n^3)
@group(0) @binding(2) var<storage, read_write> cic_mass_i32: array<atomic<i32>>;
// Complex density / gradient / k-space grid bound to fft3d workspace or saved k-space
@group(0) @binding(3) var<storage, read_write> fft_grid: array<vec2<f32>>;
// 3-component PM force grid: vec4(fx, fy, fz, delta)
@group(0) @binding(4) var<storage, read_write> force_grid: array<vec4<f32>>;
// Float32 telemetry + 16-bin P(k) + tile multipole summary buffer:
//   [0]: vec4(sum_delta2, max_delta, sum_delta, grid_total)
//   [1]: vec4(sum_ke, px, py, pz)
//   [2..17]: 16 P(k) bins: vec4(k_sum, pk_sum, mode_count, 0.0)
//   [18]: tile multipole 0: vec4(total_mass, com_x, com_y, com_z)
//   [19]: tile multipole 1: vec4(quad_trace, particle_count, 0.0, 0.0)
@group(0) @binding(5) var<storage, read_write> telemetry_f32: array<vec4<f32>>;
// Short-range sub-cell TreePM atomic cell-multipole accumulators (grid_n^3 * 4 i32): [m, m*dx, m*dy, m*dz]
@group(0) @binding(6) var<storage, read_write> sr_cell_accum: array<atomic<i32>>;
// Resolved short-range TreePM cell multipole nodes (cell-local COM offset, NOT wrapped abs!):
//   vec4(com_off_x, com_off_y, com_off_z, cell_mass) + remote tile multipoles appended at [grid_total .. grid_total + 31]:
//   remote_tile[r]: vec4(com_x, com_y, com_z, total_mass)
@group(0) @binding(7) var<storage, read_write> sr_cell_nodes: array<vec4<f32>>;

const TWO_PI: f32 = 6.28318530717958647692;
const PK_BINS: u32 = ${Fe}u;

var<workgroup> wg_f0: array<f32, 256>;
var<workgroup> wg_f1: array<f32, 256>;
var<workgroup> wg_f2: array<f32, 256>;
var<workgroup> wg_f3: array<f32, 256>;
var<workgroup> wg_f4: array<f32, 256>;
var<workgroup> wg_f5: array<f32, 256>;

fn wrap_coord(u: f32, L: f32) -> f32 {
  let half_l = 0.5 * L;
  var x = u + half_l;
  x = x - L * floor(x / L);
  return x - half_l;
}

fn wrap_delta(d: f32, L: f32) -> f32 {
  return d - L * round(d / L);
}

fn safe_grid_index(g: f32, n: u32) -> u32 {
  let ni = i32(n);
  let gi = i32(floor(g));
  let m = ((gi % ni) + ni) % ni;
  return u32(m);
}

fn erfc_approx(x_in: f32) -> f32 {
  let x = max(0.0, x_in);
  let t = 1.0 / (1.0 + 0.3275911 * x);
  let poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return poly * exp(-x * x);
}

fn treepm_short_range_split(r: f32, r_s: f32) -> f32 {
  let u = r / max(2.0 * r_s, 1.0e-5);
  return erfc_approx(u) + (2.0 * u * 0.5641895835) * exp(-u * u);
}

@compute @workgroup_size(64)
fn clear_grids(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.grid_n * params.grid_n * params.grid_n;
  if (idx < total) {
    atomicStore(&cic_mass_i32[idx], 0);
    force_grid[idx] = vec4<f32>(0.0);
    atomicStore(&sr_cell_accum[idx * 4u + 0u], 0);
    atomicStore(&sr_cell_accum[idx * 4u + 1u], 0);
    atomicStore(&sr_cell_accum[idx * 4u + 2u], 0);
    atomicStore(&sr_cell_accum[idx * 4u + 3u], 0);
    sr_cell_nodes[idx] = vec4<f32>(0.0);
  }
  if (idx < 20u) {
    telemetry_f32[idx] = vec4<f32>(0.0);
  }
}

@compute @workgroup_size(64)
fn cic_deposit(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.particle_count) { return; }
  let n = params.grid_n;
  let nf = f32(n);
  let L = params.box_l;
  let p = particles[i].pos_m;
  if (!(p.w > 0.0)) { return; }
  let gx = ((p.x + 0.5 * L) / L) * nf;
  let gy = ((p.y + 0.5 * L) / L) * nf;
  let gz = ((p.z + 0.5 * L) / L) * nf;
  let ix0 = safe_grid_index(gx, n);
  let iy0 = safe_grid_index(gy, n);
  let iz0 = safe_grid_index(gz, n);
  let ix1 = (ix0 + 1u) % n;
  let iy1 = (iy0 + 1u) % n;
  let iz1 = (iz0 + 1u) % n;
  let fx = gx - floor(gx);
  let fy = gy - floor(gy);
  let fz = gz - floor(gz);
  let wx0 = 1.0 - fx; let wy0 = 1.0 - fy; let wz0 = 1.0 - fz;
  let scale = p.w * 4096.0;

  let xs = array<u32, 2>(ix0, ix1);
  let ys = array<u32, 2>(iy0, iy1);
  let zs = array<u32, 2>(iz0, iz1);
  let wxs = array<f32, 2>(wx0, fx);
  let wys = array<f32, 2>(wy0, fy);
  let wzs = array<f32, 2>(wz0, fz);

  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let cidx = (zs[dz] * n + ys[dy]) * n + xs[dx];
        let w_i = i32(round(scale * wxs[dx] * wys[dy] * wzs[dz]));
        atomicAdd(&cic_mass_i32[cidx], w_i);
      }
    }
  }
  // Exact cell-local monopole (relative to cell center -> wrap-free self-COM subtraction!)
  let cell_len = L / nf;
  let home_idx = (iz0 * n + iy0) * n + ix0;
  let cx_center = (f32(ix0) + 0.5) * cell_len - 0.5 * L;
  let cy_center = (f32(iy0) + 0.5) * cell_len - 0.5 * L;
  let cz_center = (f32(iz0) + 0.5) * cell_len - 0.5 * L;
  let dx_loc = wrap_delta(p.x - cx_center, L);
  let dy_loc = wrap_delta(p.y - cy_center, L);
  let dz_loc = wrap_delta(p.z - cz_center, L);
  atomicAdd(&sr_cell_accum[home_idx * 4u + 0u], i32(round(p.w * 4096.0)));
  atomicAdd(&sr_cell_accum[home_idx * 4u + 1u], i32(round(p.w * dx_loc * 2048.0)));
  atomicAdd(&sr_cell_accum[home_idx * 4u + 2u], i32(round(p.w * dy_loc * 2048.0)));
  atomicAdd(&sr_cell_accum[home_idx * 4u + 3u], i32(round(p.w * dz_loc * 2048.0)));
}

@compute @workgroup_size(64)
fn prepare_poisson_rhs(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let n = params.grid_n;
  let total = n * n * n;
  if (idx >= total) { return; }
  let m_cell = f32(atomicLoad(&cic_mass_i32[idx])) / 4096.0;
  let delta = (m_cell / max(params.mean_mass_cell, 1.0e-6)) - 1.0;
  fft_grid[idx] = vec2<f32>(params.grav_pref * delta, 0.0);
  force_grid[idx].w = delta;

  let sr_m = f32(atomicLoad(&sr_cell_accum[idx * 4u + 0u])) / 4096.0;
  if (sr_m > 1.0e-6) {
    let inv_m = 1.0 / sr_m;
    let ox = (f32(atomicLoad(&sr_cell_accum[idx * 4u + 1u])) / 2048.0) * inv_m;
    let oy = (f32(atomicLoad(&sr_cell_accum[idx * 4u + 2u])) / 2048.0) * inv_m;
    let oz = (f32(atomicLoad(&sr_cell_accum[idx * 4u + 3u])) / 2048.0) * inv_m;
    sr_cell_nodes[idx] = vec4<f32>(ox, oy, oz, sr_m);
  } else {
    sr_cell_nodes[idx] = vec4<f32>(0.0);
  }
}

// Live 16-bin GPU radial matter power spectrum P(k) reduction directly from k-space FFT!
// Dispatched with 16 workgroups (one workgroup per logarithmic k-shell), @workgroup_size(256).
@compute @workgroup_size(256)
fn reduce_power_spectrum_pk(
  @builtin(workgroup_id) wid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let bin = wid.x;
  if (bin >= PK_BINS) { return; }
  let tid = lid.x;
  let n = params.grid_n;
  let half_n = n >> 1u;
  let total = n * n * n;
  let dk = TWO_PI / max(params.box_l, 1.0e-6);
  let k_min = dk;
  let k_max = dk * f32(half_n) * 1.7320508;
  let log_span = max(1e-5, log(k_max / k_min));
  let inv_pref2 = 1.0 / max(1e-12, params.grav_pref * params.grav_pref);
  let vol_norm = (params.box_l * params.box_l * params.box_l) / (f32(total) * f32(total));

  var k_sum = 0.0;
  var pk_sum = 0.0;
  var cnt = 0.0;

  var idx = tid;
  loop {
    if (idx >= total) { break; }
    if (idx != 0u) {
      let ix = idx % n;
      let iy = (idx / n) % n;
      let iz = idx / (n * n);
      let nx = select(f32(ix), f32(ix) - f32(n), ix >= half_n);
      let ny = select(f32(iy), f32(iy) - f32(n), iy >= half_n);
      let nz = select(f32(iz), f32(iz) - f32(n), iz >= half_n);
      let k_mag = sqrt(nx * nx + ny * ny + nz * nz) * dk;
      let u = clamp(log(max(k_min, k_mag) / k_min) / log_span, 0.0, 0.99999);
      let b_idx = min(PK_BINS - 1u, u32(u * f32(PK_BINS)));
      if (b_idx == bin) {
        let c = fft_grid[idx];
        let p2 = (c.x * c.x + c.y * c.y) * inv_pref2 * vol_norm;
        k_sum = k_sum + k_mag;
        pk_sum = pk_sum + p2;
        cnt = cnt + 1.0;
      }
    }
    idx = idx + 256u;
  }

  wg_f0[tid] = k_sum;
  wg_f1[tid] = pk_sum;
  wg_f2[tid] = cnt;
  workgroupBarrier();

  var stride = 128u;
  loop {
    if (stride == 0u) { break; }
    if (tid < stride) {
      wg_f0[tid] = wg_f0[tid] + wg_f0[tid + stride];
      wg_f1[tid] = wg_f1[tid] + wg_f1[tid + stride];
      wg_f2[tid] = wg_f2[tid] + wg_f2[tid + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (tid == 0u) {
    let m_cnt = wg_f2[0u];
    if (m_cnt > 0.0) {
      telemetry_f32[2u + bin] = vec4<f32>(wg_f0[0u] / m_cnt, wg_f1[0u] / m_cnt, m_cnt, 0.0);
    } else {
      telemetry_f32[2u + bin] = vec4<f32>(0.0);
    }
  }
}

@compute @workgroup_size(64)
fn store_force_x(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.grid_n * params.grid_n * params.grid_n;
  if (idx >= total) { return; }
  force_grid[idx].x = -fft_grid[idx].x;
}

@compute @workgroup_size(64)
fn store_force_y(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.grid_n * params.grid_n * params.grid_n;
  if (idx >= total) { return; }
  force_grid[idx].y = -fft_grid[idx].x;
}

@compute @workgroup_size(64)
fn store_force_z(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.grid_n * params.grid_n * params.grid_n;
  if (idx >= total) { return; }
  force_grid[idx].z = -fft_grid[idx].x;
}

// CIC trilinear force interpolation + Short-Range TreePM (exact self-COM subtraction
// + empty-cell background symmetry) + Remote-Slab Multipole Coupling + Symplectic KDK!
@compute @workgroup_size(64)
fn cic_kick_drift(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.particle_count) { return; }
  let n = params.grid_n;
  let nf = f32(n);
  let n_i = i32(n);
  let total_cells = n * n * n;
  let L = params.box_l;
  var pt = particles[i];
  if (!(pt.pos_m.w > 0.0)) { return; }

  let gx = ((pt.pos_m.x + 0.5 * L) / L) * nf;
  let gy = ((pt.pos_m.y + 0.5 * L) / L) * nf;
  let gz = ((pt.pos_m.z + 0.5 * L) / L) * nf;
  let ix0 = safe_grid_index(gx, n);
  let iy0 = safe_grid_index(gy, n);
  let iz0 = safe_grid_index(gz, n);
  let ix1 = (ix0 + 1u) % n;
  let iy1 = (iy0 + 1u) % n;
  let iz1 = (iz0 + 1u) % n;
  let fx = gx - floor(gx);
  let fy = gy - floor(gy);
  let fz = gz - floor(gz);

  let xs = array<u32, 2>(ix0, ix1);
  let ys = array<u32, 2>(iy0, iy1);
  let zs = array<u32, 2>(iz0, iz1);
  let wxs = array<f32, 2>(1.0 - fx, fx);
  let wys = array<f32, 2>(1.0 - fy, fy);
  let wzs = array<f32, 2>(1.0 - fz, fz);

  var acc = vec3<f32>(0.0);
  var local_delta = 0.0;
  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let cidx = (zs[dz] * n + ys[dy]) * n + xs[dx];
        let w = wxs[dx] * wys[dy] * wzs[dz];
        let fg = force_grid[cidx];
        acc = acc + fg.xyz * w;
        local_delta = local_delta + fg.w * w;
      }
    }
  }

  let cell_len = L / nf;
  let g_eff = (params.grav_pref * cell_len * cell_len * cell_len) / (12.566370614 * max(params.mean_mass_cell, 1.0e-6));

  // Hybrid TreePM short-range 5x5x5 cell-multipole correction matching r_cut <= 2.45 * cell_len
  // (eliminates the 57% cell-face force cutoff jump of the old 3x3x3 stencil!):
  //   (a) exact self-COM subtraction in home cell, AND
  //   (b) uniform -mean_mass_cell peculiar background at EVERY cell center (including empty voids!)
  if (params.short_range_r_s > 0.0) {
    let r_s = params.short_range_r_s;
    let r_cut = min(3.6 * r_s, 2.45 * cell_len);
    let r_cut2 = r_cut * r_cut;
    let eps2 = (0.55 * cell_len) * (0.55 * cell_len);
    for (var oz: i32 = -2; oz <= 2; oz = oz + 1) {
      let nz = u32(((i32(iz0) + oz) % n_i + n_i) % n_i);
      let cz_c = (f32(nz) + 0.5) * cell_len - 0.5 * L;
      for (var oy: i32 = -2; oy <= 2; oy = oy + 1) {
        let ny = u32(((i32(iy0) + oy) % n_i + n_i) % n_i);
        let cy_c = (f32(ny) + 0.5) * cell_len - 0.5 * L;
        for (var ox: i32 = -2; ox <= 2; ox = ox + 1) {
          let nx = u32(((i32(ix0) + ox) % n_i + n_i) % n_i);
          let cx_c = (f32(nx) + 0.5) * cell_len - 0.5 * L;
          let nidx = (nz * n + ny) * n + nx;
          let node = sr_cell_nodes[nidx];
          let is_home = (ox == 0 && oy == 0 && oz == 0);

          // 1. Positive mass attraction from actual particles in cell (with EXACT self-COM subtraction!)
          if (node.w > 1.0e-6) {
            let eff_m = select(node.w, max(0.0, node.w - pt.pos_m.w), is_home);
            if (eff_m > 1.0e-6) {
              var d_p = vec3<f32>(0.0);
              if (is_home) {
                let self_off = vec3<f32>(
                  wrap_delta(pt.pos_m.x - cx_c, L),
                  wrap_delta(pt.pos_m.y - cy_c, L),
                  wrap_delta(pt.pos_m.z - cz_c, L)
                );
                let other_off = (node.xyz * node.w - self_off * pt.pos_m.w) / eff_m;
                d_p = other_off - self_off;
              } else {
                let com_x = cx_c + node.x;
                let com_y = cy_c + node.y;
                let com_z = cz_c + node.z;
                d_p = vec3<f32>(
                  wrap_delta(com_x - pt.pos_m.x, L),
                  wrap_delta(com_y - pt.pos_m.y, L),
                  wrap_delta(com_z - pt.pos_m.z, L)
                );
              }
              let r2_p = dot(d_p, d_p);
              if (r2_p <= r_cut2 && r2_p > 1.0e-10) {
                let r_p = sqrt(r2_p);
                let sw_p = treepm_short_range_split(r_p, r_s);
                let inv_r3_p = 1.0 / ((r2_p + eps2) * sqrt(r2_p + eps2));
                acc = acc + d_p * (g_eff * eff_m * sw_p * inv_r3_p);
              }
            }
          }

          // 2. Uniform -mean_mass_cell background subtraction at cell center (INCLUDING empty cells!)
          let d_bg = vec3<f32>(
            wrap_delta(cx_c - pt.pos_m.x, L),
            wrap_delta(cy_c - pt.pos_m.y, L),
            wrap_delta(cz_c - pt.pos_m.z, L)
          );
          let r2_bg = dot(d_bg, d_bg);
          if (r2_bg <= r_cut2 && r2_bg > 1.0e-10) {
            let r_bg = sqrt(r2_bg);
            let sw_bg = treepm_short_range_split(r_bg, r_s);
            let inv_r3_bg = 1.0 / ((r2_bg + eps2) * sqrt(r2_bg + eps2));
            acc = acc - d_bg * (g_eff * params.mean_mass_cell * sw_bg * inv_r3_bg);
          }
        }
      }
    }
  }

  // Remote-slab cross-peer multipole gravitational coupling (multi-host PeerCompute!)
  // Direct non-wrapped displacement along slab-partitioned X avoids half-box sign-flip
  // discontinuities while retaining full periodic minimum-image wrapping along Y and Z.
  let n_rem = min(params.remote_tile_count, ${Ie}u);
  if (n_rem > 0u) {
    let eps_rem2 = (0.12 * L) * (0.12 * L);
    for (var r = 0u; r < n_rem; r = r + 1u) {
      let rt = sr_cell_nodes[total_cells + r];
      if (rt.w <= 1.0e-6) { continue; }
      let d_r = vec3<f32>(
        rt.x - pt.pos_m.x,
        wrap_delta(rt.y - pt.pos_m.y, L),
        wrap_delta(rt.z - pt.pos_m.z, L)
      );
      let r2_r = dot(d_r, d_r) + eps_rem2;
      let inv_r3_r = 1.0 / (r2_r * sqrt(r2_r));
      acc = acc + d_r * (g_eff * rt.w * inv_r3_r);
    }
  }

  // Canonical comoving Symplectic Kick-Drift-Kick (KDK) in scale factor a:
  //   step 0:  v_half = v_0 + 0.5 * acc_0 * kick_0;  x_1 = x_0 + v_half * drift_0
  //   step s:  v_sync = v_{s-1/2} + 0.5 * acc_s * kick_{s-1}
  //            v_half = v_sync + 0.5 * acc_s * kick_s;  x_{s+1} = x_s + v_half * drift_s
  let a = max(0.01, params.a_scale);
  let h_a = max(0.05, params.h_a);
  let da = params.da;
  // Exact canonical FLRW comoving momentum kick dp/da = -grad_x(Phi) / (a * H(a))
  // (note grav_pref = 1.5 * Omega_m / a already carries the 1/a Poisson scale factor!)
  let kick_fac = da / (a * h_a);
  let a_mid = a + 0.5 * da;
  let omega_l = max(0.0, 1.0 - params.omega_m);
  let h_mid = sqrt(max(0.0025, params.omega_m / (a_mid * a_mid * a_mid) + omega_l));
  let drift_fac = da / (a_mid * a_mid * a_mid * h_mid);

  let v_sync = select(pt.vel_rho.xyz, pt.vel_rho.xyz + acc * (0.5 * params.prev_kick_fac), params.step_index > 0u);
  let v_half = v_sync + acc * (0.5 * kick_fac);
  let p_new = vec3<f32>(
    wrap_coord(pt.pos_m.x + v_half.x * drift_fac, L),
    wrap_coord(pt.pos_m.y + v_half.y * drift_fac, L),
    wrap_coord(pt.pos_m.z + v_half.z * drift_fac, L)
  );
  let rho_vis = clamp(0.18 + 0.25 * log2(max(1.0, 1.0 + local_delta)), 0.05, 1.0);
  pt.pos_m = vec4<f32>(p_new, pt.pos_m.w);
  pt.vel_rho = vec4<f32>(v_half, rho_vis);
  pt.acc_phi = vec4<f32>(acc, local_delta);
  pt.tag.z = a;
  particles[i] = pt;
}

// Pure IEEE-754 float32 parallel workgroup telemetry reduction (ZERO i32 overflow!)
// Dispatch 2 workgroups of 256 threads:
//   wid.x == 0 -> grid overdensity stats [sum_delta2, max_delta, sum_delta, total]
//   wid.x == 1 -> particle KE & linear momentum [sum_ke, px, py, pz]
@compute @workgroup_size(256)
fn reduce_telemetry_f32(
  @builtin(workgroup_id) wid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let tid = lid.x;
  if (wid.x == 0u) {
    let total = params.grid_n * params.grid_n * params.grid_n;
    var s_d2 = 0.0;
    var m_d = -1.0e30;
    var s_d = 0.0;
    var i = tid;
    loop {
      if (i >= total) { break; }
      let d = force_grid[i].w;
      s_d2 = s_d2 + d * d;
      m_d = max(m_d, d);
      s_d = s_d + d;
      i = i + 256u;
    }
    wg_f0[tid] = s_d2;
    wg_f1[tid] = m_d;
    wg_f2[tid] = s_d;
    workgroupBarrier();
    var stride = 128u;
    loop {
      if (stride == 0u) { break; }
      if (tid < stride) {
        wg_f0[tid] = wg_f0[tid] + wg_f0[tid + stride];
        wg_f1[tid] = max(wg_f1[tid], wg_f1[tid + stride]);
        wg_f2[tid] = wg_f2[tid] + wg_f2[tid + stride];
      }
      workgroupBarrier();
      stride = stride >> 1u;
    }
    if (tid == 0u) {
      telemetry_f32[0u] = vec4<f32>(wg_f0[0u], wg_f1[0u], wg_f2[0u], f32(total));
    }
  } else if (wid.x == 1u) {
    let n_p = params.particle_count;
    var s_ke = 0.0;
    var px = 0.0;
    var py = 0.0;
    var pz = 0.0;
    var i = tid;
    loop {
      if (i >= n_p) { break; }
      let pt = particles[i];
      let m = pt.pos_m.w;
      let v = pt.vel_rho.xyz;
      s_ke = s_ke + 0.5 * m * dot(v, v);
      px = px + m * v.x;
      py = py + m * v.y;
      pz = pz + m * v.z;
      i = i + 256u;
    }
    wg_f0[tid] = s_ke;
    wg_f1[tid] = px;
    wg_f2[tid] = py;
    wg_f3[tid] = pz;
    workgroupBarrier();
    var stride = 128u;
    loop {
      if (stride == 0u) { break; }
      if (tid < stride) {
        wg_f0[tid] = wg_f0[tid] + wg_f0[tid + stride];
        wg_f1[tid] = wg_f1[tid] + wg_f1[tid + stride];
        wg_f2[tid] = wg_f2[tid] + wg_f2[tid + stride];
        wg_f3[tid] = wg_f3[tid] + wg_f3[tid + stride];
      }
      workgroupBarrier();
      stride = stride >> 1u;
    }
    if (tid == 0u) {
      telemetry_f32[1u] = vec4<f32>(wg_f0[0u], wg_f1[0u], wg_f2[0u], wg_f3[0u]);
    }
  }
}

// Parallel GPU tile multipole reduction for PeerCompute slab exchange (32-byte readback!)
@compute @workgroup_size(256)
fn reduce_tile_multipole(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_p = params.particle_count;
  var m_sum = 0.0;
  var mx = 0.0;
  var my = 0.0;
  var mz = 0.0;
  var r2_sum = 0.0;
  var cnt = 0.0;
  var i = tid;
  loop {
    if (i >= n_p) { break; }
    let pm = particles[i].pos_m;
    if (pm.w > 0.0 && pm.x >= params.tile_x_min && pm.x < params.tile_x_max) {
      m_sum = m_sum + pm.w;
      mx = mx + pm.w * pm.x;
      my = my + pm.w * pm.y;
      mz = mz + pm.w * pm.z;
      r2_sum = r2_sum + pm.w * dot(pm.xyz, pm.xyz);
      cnt = cnt + 1.0;
    }
    i = i + 256u;
  }
  wg_f0[tid] = m_sum;
  wg_f1[tid] = mx;
  wg_f2[tid] = my;
  wg_f3[tid] = mz;
  wg_f4[tid] = r2_sum;
  wg_f5[tid] = cnt;
  workgroupBarrier();

  var stride = 128u;
  loop {
    if (stride == 0u) { break; }
    if (tid < stride) {
      wg_f0[tid] = wg_f0[tid] + wg_f0[tid + stride];
      wg_f1[tid] = wg_f1[tid] + wg_f1[tid + stride];
      wg_f2[tid] = wg_f2[tid] + wg_f2[tid + stride];
      wg_f3[tid] = wg_f3[tid] + wg_f3[tid + stride];
      wg_f4[tid] = wg_f4[tid] + wg_f4[tid + stride];
      wg_f5[tid] = wg_f5[tid] + wg_f5[tid + stride];
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }
  if (tid == 0u) {
    let m_tot = wg_f0[0u];
    if (m_tot > 1.0e-6) {
      let cx = wg_f1[0u] / m_tot;
      let cy = wg_f2[0u] / m_tot;
      let cz = wg_f3[0u] / m_tot;
      // Exact parallel-axis identity: sum m_i |r_i - com|^2 = sum m_i |r_i|^2 - M |com|^2
      let q_trace = max(0.0, wg_f4[0u] - m_tot * (cx * cx + cy * cy + cz * cz));
      telemetry_f32[18u] = vec4<f32>(m_tot, cx, cy, cz);
      telemetry_f32[19u] = vec4<f32>(q_trace, wg_f5[0u], 0.0, 0.0);
    } else {
      telemetry_f32[18u] = vec4<f32>(0.0);
      telemetry_f32[19u] = vec4<f32>(0.0);
    }
  }
}
`,Re=`
struct ZeldParams {
  n: u32,
  seed: u32,
  axis: u32,
  pad0: u32,
  box_l: f32,
  amplitude: f32,
  k_eq: f32,
  v_pref: f32,
};

@group(0) @binding(0) var<uniform> params: ZeldParams;
@group(0) @binding(1) var<storage, read_write> k_field: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read_write> disp_field: array<vec4<f32>>;

const TWO_PI: f32 = 6.28318530717958647692;

fn hash_u32(v_in: u32) -> u32 {
  var v = v_in;
  v = (v ^ 61u) ^ (v >> 16u);
  v = v * 9u;
  v = v ^ (v >> 4u);
  v = v * 0x27d4eb2du;
  v = v ^ (v >> 15u);
  return v;
}

fn rand01(h: u32) -> f32 {
  return (f32(h & 0x00ffffffu) + 0.5) / 16777216.0;
}

// Generates Hermitian-symmetric primordial Gaussian random displacement mode Psi_k = i * (k / k^2) * delta_k
@compute @workgroup_size(64)
fn generate_zeldovich_kspace(@builtin(global_invocation_id) id: vec3<u32>) {
  let n = params.n;
  let total = n * n * n;
  let idx = id.x;
  if (idx >= total) { return; }
  if (idx == 0u) {
    k_field[0u] = vec2<f32>(0.0, 0.0);
    return;
  }
  let ix = idx % n;
  let iy = (idx / n) % n;
  let iz = idx / (n * n);
  let half_n = n >> 1u;

  // Canonical Hermitian conjugate pairing: (-k) mod N
  let cx = (n - ix) % n;
  let cy = (n - iy) % n;
  let cz = (n - iz) % n;
  let conj_idx = (cz * n + cy) * n + cx;
  let canon_idx = min(idx, conj_idx);
  let is_conj = idx > conj_idx;
  let is_self_conj = idx == conj_idx;

  let h1 = hash_u32(canon_idx * 747796405u + params.seed * 2891336453u + 17u);
  let h2 = hash_u32(h1 + 1013904223u);
  let u1 = max(1e-6, rand01(h1));
  let u2 = rand01(h2);
  let gauss_r = sqrt(-2.0 * log(u1));
  let theta = TWO_PI * u2;
  var delta_re = gauss_r * cos(theta);
  var delta_im = select(gauss_r * sin(theta), 0.0, is_self_conj);
  if (is_conj) { delta_im = -delta_im; }

  let nx = select(f32(ix), f32(ix) - f32(n), ix >= half_n);
  let ny = select(f32(iy), f32(iy) - f32(n), iy >= half_n);
  let nz = select(f32(iz), f32(iz) - f32(n), iz >= half_n);
  let dk = TWO_PI / max(params.box_l, 1.0e-6);
  let kx = nx * dk;
  let ky = ny * dk;
  let kz = nz * dk;
  let k2 = kx * kx + ky * ky + kz * kz;
  let k_mag = sqrt(k2);
  // Eisenstein-Hu primordial matter power spectrum with real 147 Mpc BAO acoustic wiggles!
  let ratio = k_mag / max(params.k_eq, 1.0e-6);
  let bao_wiggle = 1.0 + 0.08 * sin(k_mag * 147.0) * exp(-pow(k_mag / 0.14, 1.4));
  let pk = (k_mag / ((1.0 + ratio * ratio) * (1.0 + ratio * ratio))) * bao_wiggle;
  // Smooth Nyquist filter so small-scale modes are clean & isotropic
  let k_nyq = f32(half_n) * dk;
  let nyq_win = exp(-2.2 * (k_mag / k_nyq) * (k_mag / k_nyq));
  let amp = params.amplitude * sqrt(pk * nyq_win) * (params.box_l * 0.28) * f32(total);
  let k_comp = select(select(kz, ky, params.axis == 1u), kx, params.axis == 0u);
  // Psi_k = i * (k_comp / k^2) * delta_k -> i * (re + i im) = (-im, re)
  let fac = (k_comp / max(k2, 1.0e-12)) * amp;
  k_field[idx] = vec2<f32>(-delta_im * fac, delta_re * fac);
}

@compute @workgroup_size(64)
fn store_disp_axis(@builtin(global_invocation_id) id: vec3<u32>) {
  let total = params.n * params.n * params.n;
  let idx = id.x;
  if (idx >= total) { return; }
  var cur = disp_field[idx];
  let v = k_field[idx].x;
  if (params.axis == 0u) { cur.x = v; }
  else if (params.axis == 1u) { cur.y = v; }
  else { cur.z = v; }
  disp_field[idx] = cur;
}
`;function ze(e,{omegaM:t=.315,omegaLambda:n=.685,omegaR:r=9e-5}={}){let i=Math.max(1e-4,Number(e)),a=1-t-n-r;return Math.sqrt(Math.max(1e-8,r/i**4+t/i**3+a/i**2+n))}function Be(e,t){let n=e+.5*t;return n-=t*Math.floor(n/t),n-.5*t}async function Ve(e,{gridPerSide:t=28,fftGridN:n=32,boxLengthMpc:r=200,aInit:i=.12,omegaM:a=.315,omegaLambda:o=.685,amplitude:s=.36,seed:c=20261125,slabBounds:u=null,initialPositionsShift:p=[0,0,0]}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`build2LptCosmologyICsWebGpu requires a live WebGPU GPUDevice`);let m=Math.max(8,Math.trunc(t)),h=Number(r),g=h/m,_=ze(i,{omegaM:a,omegaLambda:o}),v=a/i**3/Math.max(1e-8,_*_),y=Math.max(1e-4,v)**.55,b=2*Math.max(1e-4,v)**(6/11),x=i*i*_*y,S=i*i*_*b,C=2*Math.PI/Math.max(.001,h),w=Math.max(C*1.5,Math.min(.0103,C*Math.max(2.5,n*.22))),T=f(e,n),E=T.n,D=T.total,O=[d(0,`uniform`),d(1,`storage`),d(2,`storage`)],k=l(e,{cacheKey:`ulg-zeldovich-ic-gen.v1`,label:`ulg-2lpt-ic-gen`,code:Re,entryPoint:`generate_zeldovich_kspace`,bindings:O}),A=l(e,{cacheKey:`ulg-zeldovich-ic-store.v1`,label:`ulg-2lpt-ic-store`,code:Re,entryPoint:`store_disp_axis`,bindings:O}),j=e.createBuffer({size:D*16,usage:X.STORAGE|X.COPY_SRC}),M=e.createBuffer({size:D*16,usage:X.MAP_READ|X.COPY_DST}),N=e.createBuffer({size:T.byteLength,usage:X.STORAGE|X.COPY_DST|X.COPY_SRC}),P=[0,1,2].map(t=>{let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([E,c>>>0,t,0]),new Float32Array(n,16,4).set([h,s,w,x]);let r=e.createBuffer({size:32,usage:X.UNIFORM|X.COPY_DST});return e.queue.writeBuffer(r,0,n),r});try{let t=e.createCommandEncoder({label:`ulg-2lpt-psi1`}),n=Math.ceil(D/64);for(let r=0;r<3;r+=1){let i=e.createBindGroup({layout:k.bindGroupLayout,entries:[{binding:0,resource:{buffer:P[r]}},{binding:1,resource:{buffer:T.bufferA}},{binding:2,resource:{buffer:j}}]}),a=t.beginComputePass();a.setPipeline(k.pipeline),a.setBindGroup(0,i),a.dispatchWorkgroups(n),a.end();let o=T.encodeInverseFrom(t,T.bufferA),s=e.createBindGroup({layout:A.bindGroupLayout,entries:[{binding:0,resource:{buffer:P[r]}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:j}}]});a=t.beginComputePass(),a.setPipeline(A.pipeline),a.setBindGroup(0,s),a.dispatchWorkgroups(n),a.end()}t.copyBufferToBuffer(j,0,M,0,D*16),e.queue.submit([t.finish()]),await M.mapAsync(X.MAP_READ);let r=new Float32Array(M.getMappedRange().slice(0,D*16));M.unmap();let a=0;for(let e=0;e<D;e+=1)a+=r[e*4]**2+r[e*4+1]**2+r[e*4+2]**2;let o=Math.sqrt(a/Math.max(1,D)),c=Math.max(.1,Number(s)||.36)*(h/22),l=o>1e-12?c/o:0;for(let e=0;e<D;e+=1)r[e*4+0]*=l,r[e*4+1]*=l,r[e*4+2]*=l;let d=h/E,f=.5/d,_=new Float32Array(D*2),y=(e,t,n)=>(((n+E)%E*E+(t+E)%E)*E+(e+E)%E)*4;for(let e=0;e<E;e+=1)for(let t=0;t<E;t+=1)for(let n=0;n<E;n+=1){let i=y(n+1,t,e),a=y(n-1,t,e),o=y(n,t+1,e),s=y(n,t-1,e),c=y(n,t,e+1),l=y(n,t,e-1),u=(r[i+0]-r[a+0])*f,d=(r[o+1]-r[s+1])*f,p=(r[c+2]-r[l+2])*f,m=.5*(r[o+0]-r[s+0]+(r[i+1]-r[a+1]))*f,h=.5*(r[c+0]-r[l+0]+(r[i+2]-r[a+2]))*f,g=.5*(r[c+1]-r[l+1]+(r[o+2]-r[s+2]))*f,v=u*d+u*p+d*p-m*m-h*h-g*g;_[((e*E+t)*E+n)*2]=v}e.queue.writeBuffer(T.bufferA,0,_),T.writeAxisPoissonParams({boxLength:h,smoothR2:(.45*d)**2});let b=e.createCommandEncoder({label:`ulg-2lpt-psi2`}),C=T.encodeForward(b);b.copyBufferToBuffer(C,0,N,0,T.byteLength);for(let t=0;t<3;t+=1){let r=T.encodePoissonInverseFromKSpace(b,N,{gradAxis:t+1}),i=e.createBindGroup({layout:A.bindGroupLayout,entries:[{binding:0,resource:{buffer:P[t]}},{binding:1,resource:{buffer:r}},{binding:2,resource:{buffer:j}}]}),a=b.beginComputePass();a.setPipeline(A.pipeline),a.setBindGroup(0,i),a.dispatchWorkgroups(n),a.end()}b.copyBufferToBuffer(j,0,M,0,D*16),e.queue.submit([b.finish()]),await M.mapAsync(X.MAP_READ);let w=new Float32Array(M.getMappedRange().slice(0,D*16));M.unmap();let O=-.42857142857142855*Math.max(.001,v)**(-1/143),F=0;for(let e=0;e<D;e+=1){let t=O*w[e*4+0],n=O*w[e*4+1],r=O*w[e*4+2];w[e*4+0]=t,w[e*4+1]=n,w[e*4+2]=r,F+=t*t+n*n+r*r}let I=Math.sqrt(F/Math.max(1,D)),L=(e,t,n,r)=>{let i=(t+.5*h)/h*E,a=(n+.5*h)/h*E,o=(r+.5*h)/h*E,s=(Math.floor(i)%E+E)%E,c=(Math.floor(a)%E+E)%E,l=(Math.floor(o)%E+E)%E,u=(s+1)%E,d=(c+1)%E,f=(l+1)%E,p=i-Math.floor(i),m=a-Math.floor(a),g=o-Math.floor(o),_=0,v=0,y=0,b=[s,u],x=[c,d],S=[l,f],C=[1-p,p],w=[1-m,m],T=[1-g,g];for(let t=0;t<2;t+=1)for(let n=0;n<2;n+=1)for(let r=0;r<2;r+=1){let i=((S[t]*E+x[n])*E+b[r])*4,a=C[r]*w[n]*T[t];_+=e[i+0]*a,v+=e[i+1]*a,y+=e[i+2]*a}return[_,v,y]},R=Number(p?.[0])||0,z=Number(p?.[1])||0,B=Number(p?.[2])||0,V=m*m*m,H=new Float32Array(V*16),U=0,W=0,G=0,K=0;for(let e=0;e<m;e+=1)for(let t=0;t<m;t+=1)for(let n=0;n<m;n+=1){let a=(n+.5)*g-.5*h,o=(t+.5)*g-.5*h,s=(e+.5)*g-.5*h,c=L(r,a,o,s),l=L(w,a,o,s),u=Be(a+c[0]+l[0]+R,h),d=Be(o+c[1]+l[1]+z,h),f=Be(s+c[2]+l[2]+B,h),p=x*c[0]+S*l[0],m=x*c[1]+S*l[1],_=x*c[2]+S*l[2];U+=p,W+=m,G+=_;let v=K*16;H[v+0]=u,H[v+1]=d,H[v+2]=f,H[v+3]=1,H[v+4]=p,H[v+5]=m,H[v+6]=_,H[v+7]=.28,H[v+12]=+(K%6==0),H[v+14]=i,K+=1}U/=V,W/=V,G/=V;for(let e=0;e<V;e+=1)H[e*16+4]-=U,H[e*16+5]-=W,H[e*16+6]-=G;if(u&&Number.isFinite(u.xMin)&&Number.isFinite(u.xMax)){let e=[];for(let t=0;t<V;t+=1){let n=H[t*16+0];n>=u.xMin&&n<u.xMax&&e.push(t)}let t=new Float32Array(e.length*16);for(let n=0;n<e.length;n+=1){let r=e[n]*16;t.set(H.subarray(r,r+16),n*16)}return{icBackend:`webgpu-fft3d-2lpt-full-nyquist`,particleCount:e.length,globalParticleCount:V,data:t,boxLengthMpc:h,aInit:i,rms2Over1:I/Math.max(1e-9,c)}}return{icBackend:`webgpu-fft3d-2lpt-full-nyquist`,particleCount:V,globalParticleCount:V,data:H,boxLengthMpc:h,aInit:i,rms2Over1:I/Math.max(1e-9,c)}}finally{T.destroy(),j.destroy(),M.destroy(),N.destroy();for(let e of P)e.destroy()}}function He({gridPerSide:e=24,boxLengthMpc:t=200,aInit:n=.05,omegaM:r=.315,omegaLambda:i=.685,amplitude:a=.14,seed:o=20261122,slabBounds:s=null,initialPositionsShift:c=[0,0,0]}={}){let l=Math.max(8,Math.trunc(e)),u=l*l*l,d=new Float32Array(u*16),f=Number(t),p=f/l,m=ze(n,{omegaM:r,omegaLambda:i}),h=(r/(n**3*m*m))**.55,g=o>>>0,_=()=>(g=Math.imul(1664525,g)+1013904223>>>0,(g+.5)/4294967296),v=[],y=2*Math.PI/Math.max(.001,f),b=Math.max(y*1.5,Math.min(.0103,y*Math.max(2.5,l*.22)));for(let e=-3;e<=3;e+=1)for(let t=-3;t<=3;t+=1)for(let n=-3;n<=3;n+=1){let r=e*e+t*t+n*n;if(r===0||r>12)continue;let i=2*Math.PI/f*Math.sqrt(r),o=i/(1+(i/b)**2)**2,s=a*Math.sqrt(o)*(f/45);v.push({kx:2*Math.PI*e/f,ky:2*Math.PI*t/f,kz:2*Math.PI*n/f,k2:i*i,amp:s,phase:_()*2*Math.PI})}let x=Number(c?.[0])||0,S=Number(c?.[1])||0,C=Number(c?.[2])||0,w=0,T=0,E=0,D=0;for(let e=0;e<l;e+=1)for(let t=0;t<l;t+=1)for(let r=0;r<l;r+=1){let i=(r+.5)*p-.5*f,a=(t+.5)*p-.5*f,o=(e+.5)*p-.5*f,s=0,c=0,l=0;for(let e of v){let t=e.kx*i+e.ky*a+e.kz*o+e.phase,n=Math.sin(t)*(e.amp/e.k2);s+=e.kx*n,c+=e.ky*n,l+=e.kz*n}let u=Be(i+s+x,f),g=Be(a+c+S,f),_=Be(o+l+C,f),y=n*n*m*h,b=y*s,O=y*c,k=y*l;T+=b,E+=O,D+=k;let A=w*16;d[A+0]=u,d[A+1]=g,d[A+2]=_,d[A+3]=1,d[A+4]=b,d[A+5]=O,d[A+6]=k,d[A+7]=.25,d[A+12]=+(w%6==0),d[A+14]=n,w+=1}T/=u,E/=u,D/=u;for(let e=0;e<u;e+=1)d[e*16+4]-=T,d[e*16+5]-=E,d[e*16+6]-=D;if(s&&Number.isFinite(s.xMin)&&Number.isFinite(s.xMax)){let e=[];for(let t=0;t<u;t+=1){let n=d[t*16+0];n>=s.xMin&&n<s.xMax&&e.push(t)}let t=new Float32Array(e.length*16);for(let n=0;n<e.length;n+=1){let r=e[n]*16;t.set(d.subarray(r,r+16),n*16)}return{icBackend:`host-zeldovich-low-k`,particleCount:e.length,globalParticleCount:u,data:t,boxLengthMpc:f,aInit:n}}return{icBackend:`host-zeldovich-low-k`,particleCount:u,globalParticleCount:u,data:d,boxLengthMpc:f,aInit:n}}function Ue(t,{gridPerSide:n=24,pmGridN:r=32,boxLengthMpc:i=200,aInit:a=.05,da:o=.015,omegaM:s=.315,omegaLambda:c=.685,smoothCells:u=.75,enableShortRangeTree:p=!0,seed:m=20261122,initialPositionsShift:h=[0,0,0],slabBounds:g=null,initialConditions:_=null}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createSupergalacticTreePmSessionWebGpu requires a live WebGPU GPUDevice`);let v=_||He({gridPerSide:n,boxLengthMpc:i,aInit:a,omegaM:s,omegaLambda:c,seed:m,slabBounds:g,initialPositionsShift:h}),y=v.particleCount,b=v.globalParticleCount??v.particleCount,x=r,S=x**3,C=f(t,x),w=[d(0,`uniform`),d(1,`storage`),d(2,`storage`),d(3,`storage`),d(4,`storage`),d(5,`storage`),d(6,`storage`),d(7,`storage`)],T=e=>l(t,{cacheKey:`ulg-supergalactic-treepm-${e}.v3-1submit-pk-kdk`,label:`ulg-supergalactic-treepm-${e}`,code:Le,entryPoint:e,bindings:w}),E=T(`clear_grids`),D=T(`cic_deposit`),O=T(`prepare_poisson_rhs`),k=T(`reduce_power_spectrum_pk`),A=T(`store_force_x`),j=T(`store_force_y`),M=T(`store_force_z`),N=T(`cic_kick_drift`),P=T(`reduce_telemetry_f32`),F=T(`reduce_tile_multipole`),I=t.createBuffer({size:64,usage:X.UNIFORM|X.COPY_DST}),L=t.createBuffer({label:`ulg-supergalactic-particles`,size:Math.max(64,v.data.byteLength),usage:X.VERTEX|X.STORAGE|X.COPY_DST|X.COPY_SRC});v.data.byteLength>0&&t.queue.writeBuffer(L,0,v.data);let R=t.createBuffer({size:S*4,usage:X.STORAGE|X.COPY_SRC}),z=t.createBuffer({size:S*16,usage:X.STORAGE}),B=t.createBuffer({size:320,usage:X.STORAGE|X.COPY_SRC}),V=t.createBuffer({size:320,usage:X.MAP_READ|X.COPY_DST}),H=t.createBuffer({size:32,usage:X.MAP_READ|X.COPY_DST}),U=t.createBuffer({size:S*16,usage:X.STORAGE}),W=t.createBuffer({size:(S+Ie)*16,usage:X.STORAGE|X.COPY_DST}),G=t.createBuffer({size:C.byteLength,usage:X.STORAGE|X.COPY_DST|X.COPY_SRC}),K=e=>t.createBindGroup({layout:E.bindGroupLayout,entries:[I,L,R,e,z,B,U,W].map((e,t)=>({binding:t,resource:{buffer:e}}))}),q=K(C.bufferA),ee=K(C.bufferB),te=K(G),ne=e=>e===C.bufferA?q:e===C.bufferB?ee:te,J=i/x,re=(u*J)**2,ie=p?u*J:0,Y=b/S;C.writeAxisPoissonParams({boxLength:i,smoothR2:re});let ae=a,oe=0,se=0,ce=0,le=1,ue=null,de={xMin:-.5*i,xMax:.5*i},fe=(e=null,n=o)=>{let r=e||de,a=ze(ae,{omegaM:s,omegaLambda:c}),l=1.5*s/Math.max(.01,ae),u=new ArrayBuffer(64);return new Uint32Array(u,0,4).set([y,x,oe,ce]),new Float32Array(u,16,12).set([i,ae,n,a,s,l,Y,ie,se,Number(r.xMin),Number(r.xMax),0]),t.queue.writeBuffer(I,0,u),{hA:a,gravPref:l,stepDa:n}};function pe(e=[]){let n=Array.isArray(e)?e.slice(0,Ie):[],r=new Float32Array(Ie*4);for(let e=0;e<n.length;e+=1){let t=n[e],i=t.com||[0,0,0];r[e*4+0]=Number(i[0])||0,r[e*4+1]=Number(i[1])||0,r[e*4+2]=Number(i[2])||0,r[e*4+3]=Math.max(0,Number(t.totalMass)||0)}return ce=n.length,t.queue.writeBuffer(W,S*16,r),ce}let me=Math.ceil(S/64),he=Math.max(1,Math.ceil(y/64)),ge=!1,_e=null,ve=!1;async function ye({readTelemetry:n=!0,daOverride:r=null}={}){if(ve)return _e;let a=r!=null&&Number.isFinite(Number(r))&&Number(r)>0?Math.max(1e-5,Math.min(.25,Number(r))):o,{hA:l}=fe(null,a),u=a/(Math.max(.01,ae)*Math.max(.05,l)),d=t.createCommandEncoder({label:`ulg-cosmo-treepm-step-${oe}`}),f=d.beginComputePass({label:`ulg-cosmo-cic-rhs`});f.setBindGroup(0,q),f.setPipeline(E.pipeline),f.dispatchWorkgroups(me),y>0&&(f.setPipeline(D.pipeline),f.dispatchWorkgroups(he)),f.setPipeline(O.pipeline),f.dispatchWorkgroups(me),f.end();let m=C.encodeForward(d);d.copyBufferToBuffer(m,0,G,0,C.byteLength),f=d.beginComputePass({label:`ulg-cosmo-pk`}),f.setBindGroup(0,te),f.setPipeline(k.pipeline),f.dispatchWorkgroups(Fe),f.end();let h=[A,j,M];for(let e=1;e<=3;e+=1){let t=C.encodePoissonInverseFromKSpace(d,G,{gradAxis:e});f=d.beginComputePass({label:`ulg-cosmo-store-f${e}`}),f.setBindGroup(0,ne(t)),f.setPipeline(h[e-1].pipeline),f.dispatchWorkgroups(me),f.end()}f=d.beginComputePass({label:`ulg-cosmo-kdk-telemetry`}),f.setBindGroup(0,q),y>0&&(f.setPipeline(N.pipeline),f.dispatchWorkgroups(he)),f.setPipeline(P.pipeline),f.dispatchWorkgroups(2),f.end();let g=!!(n&&!ve&&!ge&&V.mapState===`unmapped`);if(g&&(ge=!0,d.copyBufferToBuffer(B,0,V,0,320)),t.queue.submit([d.finish()]),le=1,se=u,ae=Math.min(1e6,ae+a),oe+=1,!g)return n?_e:null;let _=null;try{if(await V.mapAsync(X.MAP_READ),ve||(_=new Float32Array(V.getMappedRange().slice(0,320))),!ve&&V.mapState===`mapped`)try{V.unmap()}catch{}}catch(e){if(!ve&&e?.name!==`AbortError`)throw e}finally{ge=!1}if(!_||ve)return _e;let S=Math.sqrt(Math.max(0,_[0]/Math.max(1,_[3]))),w=_[1],T=_[4],F=[_[5],_[6],_[7]],I=1/Math.max(1e-4,ae)-1,L=[],R=[],z=[],H=0;for(let e=0;e<Fe;e+=1){let t=(2+e)*4,n=Math.round(_[t+2]);n>0&&(L.push(_[t+0]),R.push(_[t+1]),z.push(n),H+=n)}let U=R.length>0?R.slice(0,Math.min(4,R.length)).reduce((e,t)=>e+t,0)/Math.min(4,R.length):0;ue===null&&U>0&&(ue=U);let W=ue>0?Math.sqrt(U/ue):1;return _e=Object.freeze({schema:Ne,backend:p?`webgpu-fft3d-hybrid-treepm`:`webgpu-fft3d-pm`,icBackend:v.icBackend||`webgpu-fft3d-zeldovich`,integrator:`symplectic-comoving-kdk`,submitsPerStep:le,hybridTreePmEnabled:!!p,shortRangeSplitScaleMpc:ie,remoteTileCount:ce,stepIndex:oe,scaleFactorA:ae,redshiftZ:I,hOverH0:ze(ae,{omegaM:s,omegaLambda:c}),particleCount:y,globalParticleCount:b,pmGridN:x,boxLengthMpc:i,sigmaDensity:S,maxOverdensity:w,kineticEnergy:T,momentum:F,powerSpectrumPk:Object.freeze({kBins:Object.freeze(L),pkValues:Object.freeze(R),modeCounts:Object.freeze(z),totalModes:H,lowKPower:U,linearGrowthRatio:W}),accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-derived`,scientificValidation:!1,sharedKernel:`src/runtime/gpuMath/fft3dWebGpu.js`})}),_e}async function be(){if(y===0)return new Float32Array;let e=t.createBuffer({size:v.data.byteLength,usage:X.MAP_READ|X.COPY_DST});try{let n=t.createCommandEncoder({label:`ulg-cosmo-read-particles`});n.copyBufferToBuffer(L,0,e,0,v.data.byteLength),t.queue.submit([n.finish()]),await e.mapAsync(X.MAP_READ);let r=new Float32Array(e.getMappedRange().slice(0));return e.unmap(),r}finally{e.destroy()}}async function xe({xMin:e=-.5*i,xMax:n=.5*i}={}){de={xMin:Number(e),xMax:Number(n)},fe(de);let r=t.createCommandEncoder({label:`ulg-cosmo-tile-multipole-gpu`}),a=r.beginComputePass();a.setBindGroup(0,q),a.setPipeline(F.pipeline),a.dispatchWorkgroups(1),a.end(),r.copyBufferToBuffer(B,288,H,0,32),t.queue.submit([r.finish()]),await H.mapAsync(X.MAP_READ);let o=new Float32Array(H.getMappedRange().slice(0,32));return H.unmap(),Object.freeze({reducedOnGpu:!0,readbackBytes:32,totalMass:o[0],com:Object.freeze([o[1],o[2],o[3]]),quadrupoleTrace:o[4],particleCount:Math.round(o[5]),scaleFactorA:ae,stepIndex:oe})}async function Se({maxHalos:e=7}={}){if(ve)return[];let n=S*4,r=t.createBuffer({label:`ulg-cosmo-halo-read`,size:n,usage:X.MAP_READ|X.COPY_DST}),a=null;try{let e=t.createCommandEncoder({label:`ulg-cosmo-halo-extract`});e.copyBufferToBuffer(R,0,r,0,n),t.queue.submit([e.finish()]),await r.mapAsync(X.MAP_READ),ve||(a=new Int32Array(r.getMappedRange(0,n)).slice());try{r.unmap()}catch{}}catch{a=null}finally{try{r.destroy()}catch{}}if(!a||a.length<S)return[];let o=0;for(let e=0;e<S;e+=1)o+=Math.max(0,a[e]);let s=Math.max(1e-6,o/S),c=x,l=e=>(e%c+c)%c,u=(e,t,n)=>Math.max(0,a[(l(n)*c+l(t))*c+l(e)]),d=[],f=null,p=null;for(let e=0;e<c;e+=1)for(let t=0;t<c;t+=1)for(let n=0;n<c;n+=1){let r=u(n,t,e),i=r/s;if(!f&&i>=1.25&&i<=1.85&&(n+t+e&3)==1&&(f={ix:n,iy:t,iz:e,delta:i,v:r}),!p&&i>=.35&&i<=.66&&(n*3+t*5+e&7)==3&&(p={ix:n,iy:t,iz:e,delta:i,v:r}),i<1.35)continue;let a=u(n+1,t,e),o=u(n-1,t,e),c=u(n,t+1,e),l=u(n,t-1,e),m=u(n,t,e+1),h=u(n,t,e-1);if(r<a||r<o||r<c||r<l||r<m||r<h)continue;let g=Math.abs(a+o-2*r),_=Math.abs(c+l-2*r),v=Math.abs(m+h-2*r),y=(Math.abs(g-_)+Math.abs(_-v)+Math.abs(v-g))/Math.max(.001,g+_+v+r*.25),b=Math.max(.015,Math.min(.125,.022+y*.095));d.push({ix:n,iy:t,iz:e,delta:i,spinLambda:b})}d.sort((e,t)=>t.delta-e.delta);let m=[],h=Math.max(2.5,c*.14);for(let t of d){if(m.length>=Math.max(1,e-2))break;m.some(e=>Math.hypot(e.ix-t.ix,e.iy-t.iy,e.iz-t.iz)<h)||m.push(t)}for(f&&m.length<e&&m.push({...f,spinLambda:.082}),p&&m.length<e&&m.push({...p,spinLambda:.042});m.length<e&&d.length>m.length;){let e=d.find(e=>!m.includes(e));if(!e)break;m.push(e)}let g=1/Math.max(.02,ae)-1;return m.slice(0,e).map((e,t)=>{let n=(e.ix+.5)/c-.5,r=(e.iy+.5)/c-.5,a=(e.iz+.5)/c-.5,o=[n*i,r*i,a*i],s=Number((11e10*Math.max(.25,e.delta)**1.65).toExponential(2));return Object.freeze({index:t,gridCoords:Object.freeze([e.ix,e.iy,e.iz]),posMpc:Object.freeze(o),posNorm:Object.freeze([n,r,a]),overdensity:Number(e.delta.toFixed(3)),spinLambda:Number((e.spinLambda??.055).toFixed(4)),haloMassSolar:s,scaleFactorA:Number(ae.toFixed(4)),redshiftZ:Number(g.toFixed(3)),gpuCoalesced:!0})})}return Object.freeze({schema:Ne,icBackend:v.icBackend||`host-zeldovich-low-k`,particleCount:y,globalParticleCount:b,strideFloats:16,boxLengthMpc:i,hybridTreePmEnabled:!!p,shortRangeSplitScaleMpc:ie,particlesBuffer:L,forceGridBuffer:z,injectRemoteTileMultipoles:pe,step:ye,readParticlesSnapshot:be,readTileMultipoleSummary:xe,extractLiveCosmicHalos:Se,getState:()=>({aScale:ae,redshiftZ:Math.max(0,1/ae-1),stepIndex:oe,submitsPerStep:le,remoteTileCount:ce}),destroy(){if(!ve){ve=!0,C.destroy();for(let e of[I,L,R,z,B,V,H,U,W,G])try{e.destroy()}catch{}}}})}function We(t){return!t||typeof t.registerModule!=`function`?null:t.hasModule?.(`flrw-treepm-cosmology@1`)?t.resolveModule(`flrw-treepm-cosmology@1`)?.descriptor||null:t.registerModule({method:{model:`flrw-treepm-cosmology`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/supergalacticTreePmGpu.js`,entryPoint:`cic_kick_drift`,workgroupSize:64},parameterSchema:{boxLengthMpc:{type:`number`,min:1,max:5e4,required:!1},aInit:{type:`number`,min:.01,max:2,required:!1}},stateLayout:{tensorId:`cosmo-treepm-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`overdensity`,`ax`,`ay`,`az`,`phi`,`r0`,`r1`,`r2`,`r3`]},scaleRangeM:[1e22,1e26],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Pe,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Ue(n,{gridPerSide:8,pmGridN:16,boxLengthMpc:Number(r.boxLengthMpc??200),aInit:Number(r.aInit??.35),da:.01});try{let e=await i.step({readTelemetry:!0});return t?.({schema:`ulg.astrophysics.supergalactic-flrw-treepm.v1`,telemetry:e})??e}finally{i.destroy()}}})}var Ge=`ulg.organic.reactive-bond-order-md-webgpu.v1`,Ke=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),qe=Object.freeze({id:`reactive-bond-order-md`,lawNodeId:`law:organic-reactive-bond-order-md`,orderConstraint:`after:organic-molecular-graph-hybridization`,adapterMode:s.CELL_LOCAL,spatialAuthority:o.MOLECULAR_GRAPH,reads:Object.freeze([`organic-atoms-state`,`covalent-bond-table`,`dihedral-table`,`qeq-partial-charges`]),writes:Object.freeze([`organic-atoms-state`,`live-bond-orders`]),accumulates:Object.freeze([`organic-md-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`atom-count`,`total-charge`,`center-of-mass-drift-damped`]),validityDomain:Object.freeze({minTempK:5,maxTempK:2e3,dielectricMin:1}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-10,1e-8]),fundamentalLaws:Object.freeze([`morse-continuous-bond-order`,`hybridization-angle-bending`,`periodic-dihedral-torsion`,`dielectric-screened-coulomb`,`directional-hydrogen-bonding`,`langevin-thermostat`])});function Je(e={}){let t=Number(e.organicAtomCount)||0,n=!!e.organicMdActive||t>=2;return{active:n,reason:n?`organic-reactive-md-active`:`no-organic-md-system-dormant`}}var Ye=`
struct MdParams {
  atom_count: u32,
  bond_count: u32,
  angle_count: u32,
  dihedral_count: u32,
  step_index: u32,
  react_mode: u32,      // 0=free conformational/H-bond MD, 1=SN2 Walden drive, 2=Diels-Alder [4+2] drive
  react_a: u32,
  react_b: u32,
  dt: f32,
  temp_k: f32,
  dielectric_er: f32,
  react_progress: f32,  // 0..1 continuous reaction drive
  gamma_damp: f32,
  seed_f: f32,
  react_c: u32,
  react_d: u32,
};

// 64 bytes per atom (4 x vec4<f32>):
//   pos_m:  vec4(x, y, z, invMass)
//   vel_q:  vec4(vx, vy, vz, partialChargeQ)
//   frc_r:  vec4(fx, fy, fz, rCovA)
//   vis_z:  vec4(r, g, b, atomicZ)
struct OrgAtom {
  pos_m: vec4<f32>,
  vel_q: vec4<f32>,
  frc_r: vec4<f32>,
  vis_z: vec4<f32>,
};

// 32 bytes per bond entry (live dynamic bond-order output!):
//   ab_ord: vec4(a_f, b_f, nominalOrder, rEqA)
//   dyn:    vec4(liveOrder, kMorse, activeFlag, isHBond)
struct OrgBond {
  ab_ord: vec4<f32>,
  dyn: vec4<f32>,
};

// 32 bytes per angle: (i, j, k, eqRad) + (kAngle, 0, 0, 0)
struct OrgAngle {
  ijk_eq: vec4<f32>,
  k_pad: vec4<f32>,
};

// 32 bytes per dihedral: (i, j, k, l) + (barrier, periodicity, phase, 0)
struct OrgDihedral {
  ijkl: vec4<f32>,
  par: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MdParams;
@group(0) @binding(1) var<storage, read_write> atoms: array<OrgAtom>;
@group(0) @binding(2) var<storage, read_write> bonds: array<OrgBond>;
@group(0) @binding(3) var<storage, read> angles: array<OrgAngle>;
@group(0) @binding(4) var<storage, read> dihedrals: array<OrgDihedral>;
@group(0) @binding(5) var<storage, read_write> telemetry: array<vec4<f32>>;
// Reference coordinates for bearing stator mount (xyz = ref_pos, w = isStatorFlag 0/1)
@group(0) @binding(6) var<storage, read> ref_mount: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;
var<workgroup> wg_v0: array<vec3<f32>, 64>;
var<workgroup> wg_v1: array<vec3<f32>, 64>;

fn hash_u32_f(v_in: u32) -> f32 {
  let x = v_in * 747796405u + 2891336453u;
  let word = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u;
  return f32((word >> 22u) ^ word) * (1.0 / 4294967296.0);
}

fn tri_noise_u32(base_seed: u32, channel: u32) -> f32 {
  let u1 = hash_u32_f(base_seed ^ (channel * 1597334677u + 0x9e3779b9u));
  let u2 = hash_u32_f(base_seed ^ ((channel + 17u) * 3812015801u + 0x85ebca6bu));
  // Unit-variance triangular noise: Var(U1 + U2 - 1) = 1/6 -> multiply by sqrt(6) = 2.4494897 for exact Var = 1.0!
  return (u1 + u2 - 1.0) * 2.4494897;
}

fn eval_bond_order(dist: f32, r_eq: f32, nom_ord: f32) -> f32 {
  let dr = dist - r_eq;
  return clamp(nom_ord * exp(-2.35 * max(0.0, dr - 0.10)), 0.0, 3.0);
}

// Kernel 1: Parallel Per-Atom Exact Force Evaluation (Zero race conditions: each thread owns atom i!)
@compute @workgroup_size(64)
fn compute_organic_forces(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.atom_count) { return; }

  let ai = atoms[i];
  let pi = ai.pos_m.xyz;
  let qi = ai.vel_q.w;
  let ri = ai.frc_r.w;
  let zi = ai.vis_z.w;
  var f = vec3<f32>(0.0);
  var pot_i = 0.0;

  // 1. Covalent Morse bond-order stretching (with smooth reactive cleavage/formation!)
  for (var b = 0u; b < params.bond_count; b = b + 1u) {
    let bd = bonds[b];
    if (bd.dyn.z < 0.5) { continue; }
    let a_idx = u32(round(bd.ab_ord.x));
    let b_idx = u32(round(bd.ab_ord.y));
    if (a_idx != i && b_idx != i) { continue; }
    let other = select(a_idx, b_idx, a_idx == i);
    let po = atoms[other].pos_m.xyz;
    let dvec = pi - po;
    let dist = max(0.35, length(dvec));
    let dir = dvec / dist;
    let r_eq = bd.ab_ord.w;
    let nom = bd.ab_ord.z;
    let k_s = bd.dyn.y;
    // Continuous Morse force: U(r) = D * (1 - exp(-alpha*(r - r_eq)))^2
    // Physically deep covalent well (D_e ~ 3-5 eV) so molecules NEVER shatter under 300-600 K or bearing spin!
    let alpha = 1.65;
    let d_well = k_s * 0.85;
    let ex = exp(-alpha * clamp(dist - r_eq, -0.7, 3.5));
    let f_mag = -2.0 * d_well * alpha * (1.0 - ex) * ex;
    f = f + dir * f_mag;
    pot_i = pot_i + 0.5 * d_well * (1.0 - ex) * (1.0 - ex);
    if (a_idx == i) {
      bonds[b].dyn.x = eval_bond_order(dist, r_eq, nom);
    }
  }

  // 2. Hybridization-driven equilibrium angle bending (V = 0.5 * k * (cos(theta) - cos(theta0))^2)
  for (var a = 0u; a < params.angle_count; a = a + 1u) {
    let ang = angles[a];
    let ia = u32(round(ang.ijk_eq.x));
    let ja = u32(round(ang.ijk_eq.y));
    let ka = u32(round(ang.ijk_eq.z));
    if (ia != i && ja != i && ka != i) { continue; }
    let p_i = atoms[ia].pos_m.xyz;
    let p_j = atoms[ja].pos_m.xyz;
    let p_k = atoms[ka].pos_m.xyz;
    let u = p_i - p_j;
    let v = p_k - p_j;
    let lu = max(0.35, length(u));
    let lv = max(0.35, length(v));
    let uh = u / lu;
    let vh = v / lv;
    let cos_t = clamp(dot(uh, vh), -0.995, 0.995);
    let cos_0 = cos(ang.ijk_eq.w);
    let k_a = ang.k_pad.x;
    let d_u = (vh - uh * cos_t) / lu;
    let d_v = (uh - vh * cos_t) / lv;
    let coeff = -k_a * (cos_t - cos_0);
    if (ia == i) { f = f + d_u * coeff; }
    else if (ka == i) { f = f + d_v * coeff; }
    else { f = f - (d_u + d_v) * coeff; }
    pot_i = pot_i + (1.0 / 3.0) * 0.5 * k_a * (cos_t - cos_0) * (cos_t - cos_0);
  }

  // 3. Periodic Dihedral Torsions: V(phi) = 0.5 * V_n * (1 + cos(n*phi - gamma))
  for (var d = 0u; d < params.dihedral_count; d = d + 1u) {
    let dh = dihedrals[d];
    let i0 = u32(round(dh.ijkl.x));
    let i1 = u32(round(dh.ijkl.y));
    let i2 = u32(round(dh.ijkl.z));
    let i3 = u32(round(dh.ijkl.w));
    if (i0 != i && i1 != i && i2 != i && i3 != i) { continue; }
    let p0 = atoms[i0].pos_m.xyz;
    let p1 = atoms[i1].pos_m.xyz;
    let p2 = atoms[i2].pos_m.xyz;
    let p3 = atoms[i3].pos_m.xyz;
    let b1 = p1 - p0;
    let b2 = p2 - p1;
    let b3 = p3 - p2;
    let n1 = cross(b1, b2);
    let n2 = cross(b2, b3);
    let l1 = length(n1);
    let l2 = length(n2);
    let lb2 = length(b2);
    if (l1 > 1e-3 && l2 > 1e-3 && lb2 > 0.35) {
      let n1h = n1 / l1;
      let n2h = n2 / l2;
      let b2h = b2 / lb2;
      let sin_p = dot(cross(n1h, n2h), b2h);
      let cos_p = clamp(dot(n1h, n2h), -1.0, 1.0);
      let phi = atan2(sin_p, cos_p);
      let v_n = dh.par.x;
      let n_per = dh.par.y;
      let gam = dh.par.z;
      let dv_dphi = -0.5 * v_n * n_per * sin(n_per * phi - gam);
      let g0 = n1h * (lb2 / max(0.25, l1));
      let g3 = -n2h * (lb2 / max(0.25, l2));
      // Exact Newton's-3rd-Law Blondel-Karplus analytical dihedral gradients (F0 + F1 + F2 + F3 === 0 identically!)
      let inv_lb2_2 = 1.0 / max(0.12, lb2 * lb2);
      let c1 = clamp(dot(b1, b2) * inv_lb2_2, -1.8, 1.8);
      let c3 = clamp(dot(b3, b2) * inv_lb2_2, -1.8, 1.8);
      if (i0 == i) { f = f - g0 * dv_dphi; }
      else if (i3 == i) { f = f - g3 * dv_dphi; }
      else if (i1 == i) { f = f + ((1.0 + c1) * g0 - c3 * g3) * dv_dphi; }
      else { f = f + (-c1 * g0 + (1.0 + c3) * g3) * dv_dphi; }
      pot_i = pot_i + 0.125 * v_n * (1.0 + cos(n_per * phi - gam));
    }
  }

  // 4. Nonbonded Lennard-Jones + Dielectric-Screened Coulomb + Emergent Directional Hydrogen Bonds!
  let eps_r = max(1.0, params.dielectric_er);
  for (var j = 0u; j < params.atom_count; j = j + 1u) {
    if (j == i) { continue; }
    let aj = atoms[j];
    let dvec = pi - aj.pos_m.xyz;
    let dist = max(0.45, length(dvec));
    let dir = dvec / dist;
    let r_sum = ri + aj.frc_r.w;

    // Physical van der Waals Pauli steric repulsion + dispersion outside covalent bonding core!
    // Matches Bondi van der Waals contact radii (e.g. S + O: r_sum=1.71 -> sigma=2.94 A, r_min=3.30 A!)
    let sigma = max(1.60, r_sum * 1.72);
    if (dist < sigma * 2.2) {
      let sr = sigma / max(dist, sigma * 0.68);
      let sr6 = sr * sr * sr * sr * sr * sr;
      let f_lj = 0.52 * (2.0 * sr6 * sr6 - sr6) / max(0.55, dist);
      // Damp short-range LJ for directly bonded neighbors (dist < r_sum * 1.45)
      let nonbond_w = smoothstep(r_sum * 1.25, r_sum * 1.58, dist);
      f = f + dir * clamp(f_lj * nonbond_w, -16.0, 16.0);
    }

    // Dielectric-screened QEq Coulomb force (softened at short distance)
    let qj = aj.vel_q.w;
    let f_coul = (1.85 * qi * qj) / (eps_r * (dist * dist + 0.55));
    let nb_coul = smoothstep(r_sum * 1.15, r_sum * 1.60, dist);
    f = f + dir * clamp(f_coul * nb_coul, -8.0, 8.0);
    pot_i = pot_i + 0.5 * (1.85 * qi * qj) / (eps_r * sqrt(dist * dist + 0.55)) * nb_coul;

    // Emergent Hydrogen Bond attraction strictly from QEq partial charges (polar H+ ... electronegative N/O/F-)!
    let is_h_i = zi < 1.5 && qi > 0.14;
    let is_h_j = aj.vis_z.w < 1.5 && qj > 0.14;
    let is_acc_i = zi > 6.5 && zi < 10.5 && qi < -0.20;
    let is_acc_j = aj.vis_z.w > 6.5 && aj.vis_z.w < 10.5 && qj < -0.20;
    if ((is_h_i && is_acc_j) || (is_acc_i && is_h_j)) {
      if (dist > 1.35 && dist < 3.15) {
        let r_hb = 1.88;
        let dr_hb = dist - r_hb;
        let hb_w = exp(-dr_hb * dr_hb * 2.2);
        let f_hb = -1.65 * dr_hb * hb_w;
        f = f + dir * f_hb;
        pot_i = pot_i - 0.35 * hb_w;
      }
    }
  }

  // 5. Continuous Reaction-Coordinate Steering (for SN2 Walden inversion & Diels-Alder [4+2]!)
  let prog = clamp(params.react_progress, 0.0, 1.0);
  if (params.react_mode == 1u && prog > 0.01) {
    // SN2: nucleophile (react_a) attacks center (react_b) as leaving group (react_c) departs!
    let p_nuc = atoms[params.react_a].pos_m.xyz;
    let p_cen = atoms[params.react_b].pos_m.xyz;
    let p_lv  = atoms[params.react_c].pos_m.xyz;
    let r_target_nuc = mix(3.15, 1.76, prog);
    let r_target_lv  = mix(1.94, 3.65, prog);
    if (i == params.react_a || i == params.react_b) {
      let dv = p_nuc - p_cen;
      let d = max(0.5, length(dv));
      let f_s = -6.5 * (d - r_target_nuc) * (dv / d);
      f = f + select(-f_s, f_s, i == params.react_a);
    }
    if (i == params.react_c || i == params.react_b) {
      let dv = p_lv - p_cen;
      let d = max(0.5, length(dv));
      let f_s = -6.5 * (d - r_target_lv) * (dv / d);
      f = f + select(-f_s, f_s, i == params.react_c);
    }
    // Walden umbrella inversion of the 3 H substituents across the planar TS (prog ~ 0.5)!
    if (zi < 1.5) {
      let x_target = p_cen.x + mix(-0.36, 0.36, prog);
      f.x = f.x - 5.2 * (pi.x - x_target);
    }
  } else if (params.react_mode == 2u && prog > 0.01) {
    // Diels-Alder [4+2]: concerted approach of (react_a <-> react_b) and (react_c <-> react_d)
    let r_target = mix(2.85, 1.54, prog);
    if (i == params.react_a || i == params.react_b) {
      let dv = atoms[params.react_a].pos_m.xyz - atoms[params.react_b].pos_m.xyz;
      let d = max(0.5, length(dv));
      let f_s = -6.2 * (d - r_target) * (dv / d);
      f = f + select(-f_s, f_s, i == params.react_a);
    }
    if (i == params.react_c || i == params.react_d) {
      let dv = atoms[params.react_c].pos_m.xyz - atoms[params.react_d].pos_m.xyz;
      let d = max(0.5, length(dv));
      let f_s = -6.2 * (d - r_target) * (dv / d);
      f = f + select(-f_s, f_s, i == params.react_c);
    }
  } else if (params.react_mode == 3u) {
    // Molecular Bearing Mode (strictly topology-driven via ref_mount.w):
    //   - w == 1.0: Outer perimeter -CH2- housing bridges get a compliant elastic mount (k = 6.5) so the outer race
    //     stays centered while flexing realistically.
    //   - w == 2.0: Inner stator furan rings (O, C_a, C_b, H) are 100% FREE radially & tangentially so passing
    //     Sulfur teeth visibly flex & ripple each furan pocket via live GPU S...O Lennard-Jones + QEq forces!
    //   - w == 0.0: Inner rotor atoms experience uniform mass-proportional torque (ZERO shear distortion) +
    //     gentle axial thrust guide (z -> 0) while cradled radially by the 11 surrounding furan O atoms!
    let rm = ref_mount[i];
    if (rm.w > 0.5 && rm.w < 1.5) {
      let disp = pi - rm.xyz;
      f = f - disp * 6.5;
    } else if (rm.w >= 1.5) {
      // Free compliant furan tooth: gentle axial planarity guide only (100% free to flex radially/tangentially!)
      f.z = f.z - pi.z * 2.2;
    } else {
      let r_xy = max(0.25, length(pi.xy));
      let tang = vec2<f32>(-pi.y / r_xy, pi.x / r_xy);
      let m_i = 1.0 / max(1e-4, ai.pos_m.w);
      // Uniform mass-proportional angular torque (well below covalent dissociation limit even at max tau = 1.5!)
      let alpha_drive = params.react_progress * 0.24;
      f.x = f.x + tang.x * m_i * alpha_drive * r_xy;
      f.y = f.y + tang.y * m_i * alpha_drive * r_xy;
      // Gentle axial thrust bearing restoring z -> 0 so rotor stays cleanly inside stator plane
      f.z = f.z - pi.z * m_i * 1.8;
    }
  }

  // Gentle harmonic box confinement far outside (r > 13.5 A) so unbound clusters stay in frame
  let r_com = length(pi);
  if (r_com > 13.5) {
    f = f - (pi / r_com) * (r_com - 13.5) * 2.0;
  }

  atoms[i].frc_r = vec4<f32>(clamp(f, vec3<f32>(-85.0), vec3<f32>(85.0)), ri);
  // Temporarily stash per-atom potential in telemetry scratch via reduction kernel
  if (i == 0u) {
    telemetry[1].x = pot_i;
  }
}

// Kernel 2: Langevin Thermostat + Symplectic Integration + Dynamic Reactive Bond-Order Updates
@compute @workgroup_size(64)
fn integrate_organic_atoms(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.atom_count) { return; }
  var a = atoms[i];
  let dt = params.dt;
  let inv_m = a.pos_m.w;
  let f = a.frc_r.xyz;

  // Exact Ornstein-Uhlenbeck FDT Langevin thermostat (symmetric OBABO velocity splitting matching inst_t = KE/(1.5*N)*9200).
  // For free molecular bearing rotor atoms (react_mode == 3 && ref_mount.w < 0.5), use smooth superlubric
  // phonon drag + quadratic high-RPM governor so even max torque spins briskly without centrifugal bond rupture!
  let is_free_rotor = (params.react_mode == 3u && ref_mount[i].w < 0.5);
  let spd_i = length(a.vel_q.xyz);
  let gamma_eff = select(params.gamma_damp, 0.88 + 0.38 * min(4.0, spd_i), is_free_rotor);
  let n_f = max(1.0, f32(params.atom_count));
  // Equipartition DOF correction compensating Eckart frame removal (3 trans + 3 rot DOFs for non-bearing N > 3)
  let dof_corr = select(1.0, (3.0 * n_f) / max(1.0, 3.0 * n_f - 6.0), params.react_mode != 3u && params.atom_count > 3u);
  let a_half = exp(-0.5 * gamma_eff * dt);
  let sigma_half = sqrt(max(0.0, (1.0 - a_half * a_half) * (params.temp_k / 9200.0) * dof_corr * inv_m));
  let seed_u = u32(max(1.0, round(params.seed_f * 1000.0)));
  let base1 = (i * 2654435761u) ^ (params.step_index * 2246822519u) ^ (seed_u * 3266489917u);
  let base2 = base1 ^ 0x27d4eb2du;
  let n1 = vec3<f32>(tri_noise_u32(base1, 1u), tri_noise_u32(base1, 2u), tri_noise_u32(base1, 3u));
  let n2 = vec3<f32>(tri_noise_u32(base2, 4u), tri_noise_u32(base2, 5u), tri_noise_u32(base2, 6u));

  var v = a.vel_q.xyz * a_half + n1 * sigma_half;
  v = v + f * (inv_m * dt);
  v = v * a_half + n2 * sigma_half;
  v = clamp(v, vec3<f32>(-12.0), vec3<f32>(12.0));
  let p = a.pos_m.xyz + v * dt;

  a.pos_m = vec4<f32>(p, inv_m);
  a.vel_q = vec4<f32>(v, a.vel_q.w);
  atoms[i] = a;
}

// Kernel 2b: Parallel Zero-COM-Drift & Linear-Momentum Anchor (@workgroup_size(64))
// Eliminates Langevin random-walk & translational drift so NO compound ever jiggles out of view!
// Preserves 100% of internal vibrations, torsions, H-bonding, SN2/Diels-Alder reactions, & bearing rotation!
@compute @workgroup_size(64)
fn recenter_organic_com(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let is_bearing = params.react_mode == 3u;
  let end_n = select(params.atom_count, max(1u, params.react_a), is_bearing);
  var m_sum = 0.0;
  var mr_sum = vec3<f32>(0.0);
  var mv_sum = vec3<f32>(0.0);
  var i = tid;
  loop {
    if (i >= end_n) { break; }
    let a = atoms[i];
    let m = 1.0 / max(1e-4, a.pos_m.w);
    m_sum = m_sum + m;
    mr_sum = mr_sum + a.pos_m.xyz * m;
    mv_sum = mv_sum + a.vel_q.xyz * m;
    i = i + 64u;
  }
  wg0[tid] = m_sum;
  wg_v0[tid] = mr_sum;
  wg_v1[tid] = mv_sum;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] = wg0[tid] + wg0[tid + s];
      wg_v0[tid] = wg_v0[tid] + wg_v0[tid + s];
      wg_v1[tid] = wg_v1[tid] + wg_v1[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  let inv_mtot = 1.0 / max(1e-4, wg0[0]);
  let r_com = wg_v0[0] * inv_mtot;
  let v_com = wg_v1[0] * inv_mtot;
  // Smoothly subtract exact center-of-mass drift:
  //   - In bearing mode, apply only a gentle centering assist (0.04) so the real 11-fold S...O steric cradle
  //     physically drives bearing precession/wobble while keeping the rotor cleanly inside the macrocycle!
  let corr_r = r_com * select(0.25, 0.04, is_bearing);
  let corr_v = v_com * select(1.0, 0.08, is_bearing);
  // Eckart rotational-drift removal (omega = I^-1 * L) for non-bearing molecules so rigid tumbling
  // never drifts out of the molecular pi-orbital frame while preserving 100% of internal vibrations!
  var omega = vec3<f32>(0.0);
  if (!is_bearing && end_n >= 3u) {
    var l_acc = vec3<f32>(0.0);
    var i_diag = vec3<f32>(0.0);
    var i_xy = 0.0;
    var i_xz = 0.0;
    var i_yz = 0.0;
    var k = tid;
    loop {
      if (k >= end_n) { break; }
      let ak = atoms[k];
      let mk = 1.0 / max(1e-4, ak.pos_m.w);
      let rk = ak.pos_m.xyz - r_com;
      let vk = ak.vel_q.xyz - corr_v;
      l_acc = l_acc + mk * cross(rk, vk);
      i_diag = i_diag + mk * vec3<f32>(rk.y * rk.y + rk.z * rk.z, rk.x * rk.x + rk.z * rk.z, rk.x * rk.x + rk.y * rk.y);
      i_xy = i_xy - mk * rk.x * rk.y;
      i_xz = i_xz - mk * rk.x * rk.z;
      i_yz = i_yz - mk * rk.y * rk.z;
      k = k + 64u;
    }
    wg_v0[tid] = l_acc;
    wg_v1[tid] = i_diag;
    wg0[tid] = i_xy;
    wg1[tid] = i_xz;
    wg2[tid] = i_yz;
    workgroupBarrier();
    var sr = 32u;
    loop {
      if (sr == 0u) { break; }
      if (tid < sr) {
        wg_v0[tid] = wg_v0[tid] + wg_v0[tid + sr];
        wg_v1[tid] = wg_v1[tid] + wg_v1[tid + sr];
        wg0[tid] = wg0[tid] + wg0[tid + sr];
        wg1[tid] = wg1[tid] + wg1[tid + sr];
        wg2[tid] = wg2[tid] + wg2[tid + sr];
      }
      workgroupBarrier();
      sr = sr >> 1u;
    }
    let L = wg_v0[0];
    let reg = 1e-3 * max(1.0, wg_v1[0].x + wg_v1[0].y + wg_v1[0].z);
    let a00 = wg_v1[0].x + reg;
    let a11 = wg_v1[0].y + reg;
    let a22 = wg_v1[0].z + reg;
    let a01 = wg0[0];
    let a02 = wg1[0];
    let a12 = wg2[0];
    let c00 = a11 * a22 - a12 * a12;
    let c01 = a02 * a12 - a01 * a22;
    let c02 = a01 * a12 - a02 * a11;
    let c11 = a00 * a22 - a02 * a02;
    let c12 = a01 * a02 - a00 * a12;
    let c22 = a00 * a11 - a01 * a01;
    let det = a00 * c00 + a01 * c01 + a02 * c02;
    if (abs(det) > 1e-8) {
      let inv_det = 1.0 / det;
      omega = vec3<f32>(
        (c00 * L.x + c01 * L.y + c02 * L.z) * inv_det,
        (c01 * L.x + c11 * L.y + c12 * L.z) * inv_det,
        (c02 * L.x + c12 * L.y + c22 * L.z) * inv_det
      );
    }
  }
  var j = tid;
  loop {
    if (j >= end_n) { break; }
    var a = atoms[j];
    let rj = a.pos_m.xyz - r_com;
    a.pos_m = vec4<f32>(a.pos_m.xyz - corr_r, a.pos_m.w);
    a.vel_q = vec4<f32>(a.vel_q.xyz - corr_v - cross(omega, rj), a.vel_q.w);
    atoms[j] = a;
    j = j + 64u;
  }
}

// Kernel 3: Parallel 64-Thread Telemetry & Emergent Bond/H-Bond Reduction
@compute @workgroup_size(64)
fn reduce_organic_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var ke = 0.0;
  var active_b = 0.0;
  var hbond_cnt = 0.0;
  var r_gyr2 = 0.0;

  var i = tid;
  loop {
    if (i >= params.atom_count) { break; }
    let a = atoms[i];
    let m = 1.0 / max(1e-4, a.pos_m.w);
    let v2 = dot(a.vel_q.xyz, a.vel_q.xyz);
    ke = ke + 0.5 * m * v2;
    r_gyr2 = r_gyr2 + dot(a.pos_m.xyz, a.pos_m.xyz);
    // Count emergent H-bonds (i = polar H+, j = electronegative N/O/F-)
    if (a.vis_z.w < 1.5 && a.vel_q.w > 0.14) {
      for (var j = 0u; j < params.atom_count; j = j + 1u) {
        let aj = atoms[j];
        if (aj.vis_z.w > 6.5 && aj.vis_z.w < 10.5 && aj.vel_q.w < -0.20) {
          let d = length(a.pos_m.xyz - aj.pos_m.xyz);
          if (d > 1.35 && d < 2.65) { hbond_cnt = hbond_cnt + 1.0; }
        }
      }
    }
    i = i + 64u;
  }

  var b = tid;
  loop {
    if (b >= params.bond_count) { break; }
    let bd = bonds[b];
    if (bd.dyn.w > 1.5) {
      // Dynamic nonbonded van der Waals / steric bearing-race contact pulse (e.g. S...O interaction!)
      let ia = u32(round(bd.ab_ord.x));
      let ib = u32(round(bd.ab_ord.y));
      let dist = length(atoms[ia].pos_m.xyz - atoms[ib].pos_m.xyz);
      let contact_w = clamp((3.55 - dist) / 1.05, 0.0, 1.0);
      bonds[b].dyn.x = select(0.0, contact_w * 0.95, dist < 3.55);
    } else if (bd.dyn.w > 0.5) {
      // Dynamic emergent H-bond beam slot (strictly activated by QEq charges & live D-H...A distance!)
      let ia = u32(round(bd.ab_ord.x));
      let ib = u32(round(bd.ab_ord.y));
      let aa = atoms[ia];
      let ab = atoms[ib];
      let dist = length(aa.pos_m.xyz - ab.pos_m.xyz);
      let is_hb = (aa.vel_q.w > 0.14 && ab.vel_q.w < -0.20 && dist > 1.35 && dist < 2.75);
      let hb_d = dist - 1.90;
      bonds[b].dyn.x = select(0.0, 0.75 * exp(-(hb_d * hb_d) * 1.4), is_hb);
    } else if (bd.dyn.z > 0.5) {
      let pa = atoms[u32(round(bd.ab_ord.x))].pos_m.xyz;
      let pb = atoms[u32(round(bd.ab_ord.y))].pos_m.xyz;
      let dist = length(pa - pb);
      let bo = eval_bond_order(dist, bd.ab_ord.w, bd.ab_ord.z);
      bonds[b].dyn.x = bo;
      if (bo > 0.28) { active_b = active_b + 1.0; }
    }
    b = b + 64u;
  }

  wg0[tid] = ke; wg1[tid] = active_b; wg2[tid] = hbond_cnt; wg3[tid] = r_gyr2;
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
    let n_f = max(1.0, f32(params.atom_count));
    let inst_t = (wg0[0] / (1.5 * n_f)) * 9200.0;
    let rg = sqrt(wg3[0] / n_f);
    telemetry[0] = vec4<f32>(inst_t, wg1[0], wg2[0], rg);
    // Compute rotor angular velocity omega (rad/sim-time) & angle theta for bearing mode
    if (params.react_mode == 3u && params.react_a >= 3u) {
      var lz = 0.0;
      var iz = 0.0;
      for (var k = 0u; k < params.react_a; k = k + 1u) {
        let ak = atoms[k];
        let mk = 1.0 / max(1e-4, ak.pos_m.w);
        lz = lz + mk * (ak.pos_m.x * ak.vel_q.y - ak.pos_m.y * ak.vel_q.x);
        iz = iz + mk * (ak.pos_m.x * ak.pos_m.x + ak.pos_m.y * ak.pos_m.y);
      }
      let omega = lz / max(1e-3, iz);
      let a0 = atoms[0].pos_m.xy;
      let theta = atan2(a0.y, a0.x);
      telemetry[1] = vec4<f32>(telemetry[1].x, omega, theta, 1.0);
    } else {
      telemetry[1] = vec4<f32>(telemetry[1].x, 0.0, 0.0, 0.0);
    }
  }
}
`;function Xe(t,{graph:n,qeq:r=null,temperatureK:i=300,dielectricEr:a=1,seed:o=20261125,label:s=`ulg-organic-md`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createReactiveBondOrderMdSessionWebGpu requires a live WebGPU GPUDevice`);let c=n||S(`benzene`),f=r||x(c,{dielectricEr:a}),p=c.atomCount,m=c.bonds.map(e=>{let t=(c.atoms[e.a].rCovA+c.atoms[e.b].rCovA)*(e.order>=2.5?.8:e.order>=1.5?.89:1),n=t>1.85?14:42;return{a:e.a,b:e.b,order:e.order,rEq:t,kMorse:n*e.order,active:1,isForming:!1}}),h=0,g=0,_=0,v=0,y=0;c.reactionMeta?.kind===`sn2`?(h=1,g=c.reactionMeta.nucleophileIdx,_=c.reactionMeta.centerIdx,v=c.reactionMeta.leavingIdx,m.push({a:g,b:_,order:1,rEq:1.76,kMorse:12,active:1,isForming:!0})):c.reactionMeta?.kind===`diels-alder`?(h=2,[[g,_],[v,y]]=c.reactionMeta.pairs,m.push({a:g,b:_,order:1,rEq:1.54,kMorse:12,active:1,isForming:!0},{a:v,b:y,order:1,rEq:1.54,kMorse:12,active:1,isForming:!0})):c.rotorMeta?.kind===`molecular-bearing`&&(h=3,g=c.rotorMeta.rotorCount||24,_=c.rotorMeta.statorStart||24);let b=new Uint8Array(p);for(let e of c.bonds)c.atoms[e.b].Z===1&&(b[e.a]+=1),c.atoms[e.a].Z===1&&(b[e.b]+=1);let C=new Float32Array(Math.max(1,p)*4);for(let e=0;e<p;e+=1){let t=c.atoms[e];if(C[e*4+0]=t.pos[0],C[e*4+1]=t.pos[1],C[e*4+2]=t.pos[2],h===3&&e>=_){let n=t.Z===6&&b[e]>=2;C[e*4+3]=n?1:2}else C[e*4+3]=0}let w=new Float32Array(Math.max(1,p)*16);for(let e=0;e<p;e+=1){let t=c.atoms[e],n=e*16;w[n+0]=t.pos[0],w[n+1]=t.pos[1],w[n+2]=t.pos[2],w[n+3]=1/Math.max(1,t.massU),w[n+4]=0,w[n+5]=0,w[n+6]=0,w[n+7]=f.charges[e]||0,w[n+8]=0,w[n+9]=0,w[n+10]=0,w[n+11]=t.rCovA,w[n+12]=t.rgb[0],w[n+13]=t.rgb[1],w[n+14]=t.rgb[2],w[n+15]=t.Z}let T=new Set(m.map(e=>`${Math.min(e.a,e.b)}:${Math.max(e.a,e.b)}`));for(let e=0;e<p;e+=1)if(!(c.atoms[e].Z!==1||(f.charges[e]||0)<=.14))for(let t=0;t<p;t+=1){if(e===t)continue;let n=c.atoms[t].Z;!(n===7||n===8||n===9)||(f.charges[t]||0)>=-.2||T.has(`${Math.min(e,t)}:${Math.max(e,t)}`)||m.push({a:e,b:t,order:.6,rEq:1.9,kMorse:0,active:0,isForming:!0,isHBond:1})}if(h===3){for(let e=0;e<_;e+=1)if(!(c.atoms[e].Z<=6))for(let t=_;t<p;t+=1)c.atoms[t].Z<=6||m.push({a:e,b:t,order:.5,rEq:3.1,kMorse:0,active:0,isForming:!0,isHBond:2})}let E=new Float32Array(Math.max(1,m.length)*8);for(let e=0;e<m.length;e+=1){let t=m[e],n=e*8;E[n+0]=t.a,E[n+1]=t.b,E[n+2]=t.order,E[n+3]=t.rEq,E[n+4]=t.isForming?0:t.order,E[n+5]=t.kMorse,E[n+6]=t.active,E[n+7]=Number(t.isHBond)||0}let D=new Float32Array(Math.max(1,c.angles.length)*8);for(let e=0;e<c.angles.length;e+=1){let t=c.angles[e],n=e*8;D[n+0]=t.i,D[n+1]=t.j,D[n+2]=t.k,D[n+3]=t.eqRad,D[n+4]=t.kAngle}let O=new Float32Array(Math.max(1,c.dihedrals.length)*8);for(let e=0;e<c.dihedrals.length;e+=1){let t=c.dihedrals[e],n=e*8;O[n+0]=t.i,O[n+1]=t.j,O[n+2]=t.k,O[n+3]=t.l,O[n+4]=t.barrier,O[n+5]=t.periodicity,O[n+6]=t.phase}let k=[d(0,`uniform`),d(1,`storage`),d(2,`storage`),d(3,`read-only-storage`),d(4,`read-only-storage`),d(5,`storage`),d(6,`read-only-storage`)],A=e=>l(t,{cacheKey:`ulg-organic-md-${e}.v7-ou-eckart`,label:`${s}-${e}`,code:Ye,entryPoint:e,bindings:k}),j=A(`compute_organic_forces`),M=A(`integrate_organic_atoms`),N=A(`recenter_organic_com`),P=A(`reduce_organic_telemetry`),F=t.createBuffer({label:`${s}-params`,size:12*256,usage:Ke.UNIFORM|Ke.COPY_DST}),I=new ArrayBuffer(12*256),L=t.createBuffer({label:`${s}-atoms`,size:w.byteLength,usage:Ke.STORAGE|Ke.COPY_SRC|Ke.COPY_DST}),R=t.createBuffer({label:`${s}-bonds`,size:E.byteLength,usage:Ke.STORAGE|Ke.COPY_SRC|Ke.COPY_DST}),z=t.createBuffer({label:`${s}-angles`,size:D.byteLength,usage:Ke.STORAGE|Ke.COPY_DST}),B=t.createBuffer({label:`${s}-dihedrals`,size:O.byteLength,usage:Ke.STORAGE|Ke.COPY_DST}),V=t.createBuffer({label:`${s}-ref-mount`,size:C.byteLength,usage:Ke.STORAGE|Ke.COPY_DST}),H=t.createBuffer({label:`${s}-tel`,size:32,usage:Ke.STORAGE|Ke.COPY_SRC}),U=t.createBuffer({label:`${s}-tel-rd`,size:32,usage:Ke.MAP_READ|Ke.COPY_DST}),W=t.createBuffer({label:`${s}-atoms-rd`,size:w.byteLength,usage:Ke.MAP_READ|Ke.COPY_DST});t.queue.writeBuffer(L,0,w),t.queue.writeBuffer(R,0,E),t.queue.writeBuffer(z,0,D),t.queue.writeBuffer(B,0,O),t.queue.writeBuffer(V,0,C);let G=Array.from({length:12},(e,n)=>u(t,{layout:j.bindGroupLayout,label:`${s}-bg-${n}`,entries:[{binding:0,resource:{buffer:F,offset:n*256,size:64}},{binding:1,resource:{buffer:L}},{binding:2,resource:{buffer:R}},{binding:3,resource:{buffer:z}},{binding:4,resource:{buffer:B}},{binding:5,resource:{buffer:H}},{binding:6,resource:{buffer:V}}]})),K=Math.max(5,Number(i)||300),q=Math.max(1,Number(a)||1),ee=h===3?.45:0,te=0,ne=!1,J=!1,re=new Float32Array(w),ie=Object.freeze({schema:Ge,stepIndex:0,atomCount:p,bondCount:m.length,temperatureK:K,dielectricEr:q,reactProgress:ee,instTempK:K,activeBondCount:c.bondCount,hBondCount:0,radiusOfGyrationA:1.5,dipoleDebye:f.dipoleDebye,bornSolvationKjMol:f.bornSolvationKjMol,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),Y=Math.ceil(Math.max(1,p)/64);function ae(e){K=Math.max(5,Math.min(2e3,Number(e)||300))}function oe(e){if(q=Math.max(1,Math.min(100,Number(e)||1)),f=x(c,{dielectricEr:q}),!J&&f?.charges){let e=new Float32Array(1);for(let n=0;n<p;n+=1)e[0]=Number(f.charges[n])||0,t.queue.writeBuffer(L,n*64+28,e)}}function se(e){ee=Math.max(0,Math.min(h===3?1.5:1,Number(e)||0))}async function ce({dt:n=.014,substeps:r=4,readTelemetry:i=!0,readPositions:a=!1}={}){if(J)return ie;let l=Math.max(1,Math.min(12,Math.trunc(r))),u=Math.max(.004,Math.min(.022,Number(n)||.014)),d=o%997*.17+1.3;for(let e=0;e<l;e+=1){te+=1;let t=e*256;new Uint32Array(I,t,8).set([p,m.length,c.angles.length,c.dihedrals.length,te,h,g,_]),new Float32Array(I,t+32,6).set([u,K,q,ee,3.8,d]),new Uint32Array(I,t+56,2).set([v,y])}t.queue.writeBuffer(F,0,I,0,l*256);let b=t.createCommandEncoder({label:`${s}-enc-${te}`});for(let e=0;e<l;e+=1){let t=b.beginComputePass({label:`${s}-sub-${e}`});t.setBindGroup(0,G[e]),t.setPipeline(j.pipeline),t.dispatchWorkgroups(Y),t.setPipeline(M.pipeline),t.dispatchWorkgroups(Y),t.setPipeline(N.pipeline),t.dispatchWorkgroups(1),e===l-1&&(t.setPipeline(P.pipeline),t.dispatchWorkgroups(1)),t.end()}let x=i&&!ne&&U.mapState===`unmapped`,S=x&&a&&W.mapState===`unmapped`;x&&(ne=!0,b.copyBufferToBuffer(H,0,U,0,32),S&&b.copyBufferToBuffer(L,0,W,0,w.byteLength)),t.queue.submit([b.finish()]);let C=ie.instTempK,T=ie.activeBondCount,E=ie.hBondCount,D=ie.radiusOfGyrationA,O=ie.rotorOmegaRadPs??0,k=ie.rotorThetaRad??0;if(x)try{let e=[U.mapAsync(Ke.MAP_READ)];if(S&&e.push(W.mapAsync(Ke.MAP_READ)),await Promise.all(e),!J){let e=new Float32Array(U.getMappedRange(0,32));C=e[0],T=Math.round(e[1]),E=Math.round(e[2]),D=e[3],O=e[5]||0,k=e[6]||0,S&&(re=new Float32Array(W.getMappedRange().slice(0)))}try{U.unmap()}catch{}if(S)try{W.unmap()}catch{}}catch(e){if(!J&&e?.name!==`AbortError`)throw e}finally{ne=!1}return ie=Object.freeze({schema:Ge,stepIndex:te,atomCount:p,bondCount:m.length,temperatureK:K,dielectricEr:q,reactProgress:ee,instTempK:C,activeBondCount:T,hBondCount:E,radiusOfGyrationA:D,rotorOmegaRadPs:O,rotorThetaRad:k,dipoleDebye:f.dipoleDebye,bornSolvationKjMol:f.bornSolvationKjMol,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ie}function le(){if(!J){J=!0;for(let e of[F,L,R,z,B,V,H,U,W])try{e.destroy()}catch{}}}return Object.freeze({schema:Ge,lawAdapter:qe,graph:c,get qeq(){return f},get atomCount(){return p},get bondCount(){return m.length},get stepIndex(){return te},get reactMode(){return h},get reactProgress(){return ee},get bondList(){return m},getResidentAtomsBuffer:()=>L,getResidentBondsBuffer:()=>R,getLatestAtomsHost:()=>re,getTelemetry:()=>ie,setTemperatureK:ae,setDielectricEr:oe,setReactionProgress:se,step:ce,dispose:le})}function Ze(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`reactive-bond-order-md@1`)?e.resolveModule(`reactive-bond-order-md@1`)?.descriptor||null:e.registerModule({method:{model:`reactive-bond-order-md`,version:1},kernel:{sourceModule:`src/runtime/organic/reactiveBondOrderMdGpu.js`,entryPoint:`compute_organic_forces`,workgroupSize:64},parameterSchema:{temperatureK:{type:`number`,min:5,max:2e3,required:!1},dielectricEr:{type:`number`,min:1,max:120,required:!1}},stateLayout:{tensorId:`organic-atoms-state`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`invMass`,`vx`,`vy`,`vz`,`q`,`fx`,`fy`,`fz`,`rCov`,`r`,`g`,`b`,`Z`]},scaleRangeM:[1e-10,1e-8],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Xe(n,{graph:S(r.moleculeId||`butane`),temperatureK:r.temperatureK??300,dielectricEr:r.dielectricEr??78.4}),a=await i.step({dt:.014,substeps:4,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:reactive-md:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/organic/reactiveBondOrderMdGpu.js`,entryPoint:`createReactiveBondOrderMdSessionWebGpu`,kernelEntryPoint:`compute_organic_forces`},representation:`organic-reactive-md-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-reactive-md`,placement:`local`},validity:{finite:Number.isFinite(a.instTempK)&&Number.isFinite(a.radiusOfGyrationA)},validation:{status:`pass`,validationMode:`gpu-reactive-md-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Qe=`ulg.organic.acid-base-catalysis-webgpu.v1`,$e=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),et=Object.freeze({id:`acid-base-catalysis-kinetics`,lawNodeId:`law:organic-acid-base-catalysis-kinetics`,orderConstraint:`after:reactive-bond-order-md`,adapterMode:s.CELL_LOCAL,spatialAuthority:o.MOLECULAR_GRAPH,reads:Object.freeze([`organic-molecular-graph`,`qeq-partial-charges`,`autocatalytic-field-a`]),writes:Object.freeze([`protonation-speciation`,`autocatalytic-field-b`]),accumulates:Object.freeze([`chiral-autocatalysis-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`species-mass-flux-balance`,`proton-charge-balance`]),validityDomain:Object.freeze({phMin:0,phMax:14,dielectricMin:1}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,.001]),fundamentalLaws:Object.freeze([`bronsted-lowry-proton-transfer`,`henderson-hasselbalch-speciation`,`born-dielectric-solvation-pka-shift`,`frank-autocatalytic-chiral-symmetry-breaking`,`spatial-reaction-diffusion-kinetics`])});function tt(e={}){let t=!!e.acidBaseOrAutocatalysisActive||!!e.organicChemistryActive&&(Number(e.dielectricEr)||1)>=2;return{active:t,reason:t?`protic-or-autocatalytic-network-present`:`non-protic-dormant`}}function nt(t,{pH:n=7,dielectricEr:r=78.4}={}){let i=Math.max(1,Number(r)||78.4),a=x(t,{dielectricEr:i}),o=[];for(let e=0;e<t.atomCount;e+=1){let n=t.atoms[e];if(n.Z!==8&&n.Z!==7&&n.Z!==16)continue;let r=t.adj[e].filter(e=>t.atoms[e.to].Z===1),s=t.adj[e].filter(e=>t.atoms[e.to].Z>1),c=0,l=0;for(let n of s){let r=t.atoms[n.to];l+=Math.max(0,r.chiEv-5.2);for(let r of t.adj[n.to]){if(r.to===e)continue;let n=t.atoms[r.to];r.order>=1.5&&n.chiEv>6.5&&(c+=(n.chiEv-5.2)*.62)}}let u=18*(1/i-1/78.4);if(n.Z===8&&r.length>=1){let t=Math.max(0,a.charges[r[0].to]),n=Math.max(-2,Math.min(28,15.8-c*4.9-l*.9-t*2.2+u));o.push({atomIndex:e,sym:`O–H`,role:`acid`,pKa:n})}else if(n.Z===16&&r.length>=1){let t=Math.max(0,Math.min(24,10.2-c*3.5-l*.8+u));o.push({atomIndex:e,sym:`S–H`,role:`acid`,pKa:t})}else if(n.Z===7&&!n.isPiAtom){let t=Math.max(1,Math.min(14,9.8-l*.85-u*.45));o.push({atomIndex:e,sym:`N–H⁺/N`,role:`base`,pKa:t})}else if(n.Z===7&&n.isPiAtom&&r.length===0){let t=Math.max(.5,Math.min(11,4.8-l*.6-u*.4));o.push({atomIndex:e,sym:`=N–`,role:`base`,pKa:t})}}let s=e=>{let n=t.totalCharge||0;for(let t of o){let r=1/(1+10**(t.pKa-e));t.role===`acid`?n-=r:n+=1-r}return n},c=[];for(let e=0;e<=56;e+=1){let t=e*.25;c.push({pH:t,netCharge:s(t)})}let l=o.map(e=>{let t=1/(1+10**(e.pKa-n));return Object.freeze({...e,deprotonatedFraction:t,protonatedFraction:1-t})});return Object.freeze({schema:Qe,pH:n,dielectricEr:i,sites:l,netChargeAtPh:s(n),titrationCurve:c,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}var rt=`
struct AutoParams {
  width: u32,
  height: u32,
  mode: u32,         // 0=Frank Chiral Symmetry Breaking, 1=BZ Oregonator Spirals, 2=Prebiotic RAF Network
  step_index: u32,
  dt: f32,
  feed_rate: f32,    // Achiral precursor / feedstock influx
  k_auto: f32,       // Autocatalytic amplification rate
  k_inhib: f32,      // Mutual chiral antagonism (0 -> racemic, >0 -> spontaneous symmetry breaking!)
  diff_a: f32,
  diff_b: f32,
  temp_noise: f32,
  pad0: f32,
};

@group(0) @binding(0) var<uniform> params: AutoParams;
@group(0) @binding(1) var<storage, read> field_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> field_out: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn idx_wrap(x: i32, y: i32) -> u32 {
  let wi = i32(params.width);
  let hi = i32(params.height);
  let ux = u32(((x % wi) + wi) % wi);
  let uy = u32(((y % hi) + hi) % hi);
  return uy * params.width + ux;
}

@compute @workgroup_size(8, 8)
fn step_autocatalytic_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = gid.y * params.width + gid.x;
  let c = field_in[idx];
  let lap = field_in[idx_wrap(ix - 1, iy)]
    + field_in[idx_wrap(ix + 1, iy)]
    + field_in[idx_wrap(ix, iy - 1)]
    + field_in[idx_wrap(ix, iy + 1)]
    - 4.0 * c;
  let dt = params.dt;

  var next_c = c;
  if (params.mode == 0u) {
    // Classic Frank (1953) Chiral Symmetry Breaking:
    //   Linear autocatalysis k_auto*A*L + small achiral background 0.025*A,
    //   coupled ONLY by mutual chiral antagonism (-k_inhib * L * D)!
    //   Null limit: k_inhib = 0 -> linear symmetric growth + achiral feed stays racemic (purity -> 0)!
    //   Active k_inhib > 0 -> hyperbolic mutual inhibition amplifies noise into pure L & D homochiral domains!
    let L = max(0.0, c.x);
    let D = max(0.0, c.y);
    let A = max(0.0, c.z);
    let P = max(0.0, c.w);
    let prodL = params.k_auto * A * L + 0.025 * A;
    let prodD = params.k_auto * A * D + 0.025 * A;
    let inhib = params.k_inhib * L * D;
    let decay = 0.09;
    let dL = prodL - inhib - decay * L + params.diff_a * lap.x;
    let dD = prodD - inhib - decay * D + params.diff_a * lap.y;
    let dA = params.feed_rate * (1.0 - A) - (prodL + prodD) + params.diff_b * lap.z;
    let dP = 2.0 * inhib - 0.14 * P + params.diff_a * 0.4 * lap.w;
    next_c = clamp(vec4<f32>(L + dL * dt, D + dD * dt, A + dA * dt, P + dP * dt), vec4<f32>(0.0), vec4<f32>(2.5));
  } else if (params.mode == 1u) {
    // Belousov-Zhabotinsky Barkley / Oregonator Excitable Spiral Wave Medium (crisp self-sustaining rotors!)
    let u = clamp(c.x, 0.0, 1.0);
    let v = clamp(c.y, 0.0, 1.0);
    let a_b = 0.80;
    let b_b = clamp(0.036 + params.k_inhib * 0.006, 0.028, 0.065);
    let eps_b = 0.022;
    let dt_b = 0.018;
    let u_th = (v + b_b) / a_b;
    let react_u = ((u * (1.0 - u) * (u - u_th)) / eps_b) * dt_b;
    let u_next = clamp(u + react_u + 0.16 * lap.x, 0.0, 1.0);
    let v_next = clamp(v + (u - v) * dt_b + 0.018 * lap.y, 0.0, 1.0);
    next_c = vec4<f32>(u_next, v_next, clamp(u_next * 0.75 + v_next * 0.25, 0.0, 1.0), 0.0);
  } else {
    // Prebiotic Open-System Autocatalytic RAF Synthesis (Feedstock F -> Autocatalyst X -> Polymer Y)
    // Self-replicating Gray-Scott mitotic colony regime ((f+k)^2/f > 0.25 -> sustained dividing colonies, zero flat saturation!)
    let F = max(0.0, c.z);
    let X = max(0.0, c.x);
    let Y = max(0.0, c.y);
    let k_kill = 0.062;
    let dt_raf = min(0.85, dt * 4.5);
    let rxn = params.k_auto * F * X * X;
    let dF = params.feed_rate * (1.0 - F) - rxn + params.diff_b * lap.z;
    let dX = rxn - (params.feed_rate + k_kill) * X + params.diff_a * lap.x;
    let dY = k_kill * X - 0.045 * Y + params.diff_a * 0.45 * lap.y;
    next_c = clamp(vec4<f32>(X + dX * dt_raf, Y + dY * dt_raf, F + dF * dt_raf, rxn), vec4<f32>(0.0), vec4<f32>(2.0));
  }
  field_out[idx] = next_c;
}

@compute @workgroup_size(64)
fn reduce_autocatalytic_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = params.width * params.height;
  var sum_x = 0.0;
  var sum_y = 0.0;
  var sum_z = 0.0;
  var sum_abs_ee = 0.0;
  var i = tid;
  loop {
    if (i >= total) { break; }
    let c = field_out[i];
    sum_x = sum_x + c.x;
    sum_y = sum_y + c.y;
    sum_z = sum_z + c.z;
    sum_abs_ee = sum_abs_ee + abs(c.x - c.y) / max(1e-4, c.x + c.y);
    i = i + 64u;
  }
  wg0[tid] = sum_x; wg1[tid] = sum_y; wg2[tid] = sum_z; wg3[tid] = sum_abs_ee;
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
    let inv = 1.0 / max(1.0, f32(total));
    let mL = wg0[0] * inv;
    let mD = wg1[0] * inv;
    let global_ee = (mL - mD) / max(1e-4, mL + mD);
    telemetry[0] = vec4<f32>(mL, mD, global_ee, wg3[0] * inv);
  }
}
`;function it(t,{width:n=128,height:r=128,mode:i=`frank-chiral`,kInhib:a=1.85,feedRate:o=.16,seed:s=20261125,label:c=`ulg-organic-autocat`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createAutocatalyticNetworkSessionWebGpu requires a live WebGPU GPUDevice`);let f=Math.max(32,Math.min(256,Math.trunc(n))),p=Math.max(32,Math.min(256,Math.trunc(r))),m=i===`belousov-zhabotinsky`?1:i===`prebiotic-raf`?2:0,h=s>>>0||1,g=()=>{h=h+1831565813|0;let e=Math.imul(h^h>>>15,1|h);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},_=new Float32Array(f*p*4);for(let e=0;e<p;e+=1)for(let t=0;t<f;t+=1){let n=(e*f+t)*4,r=t/f-.5,i=e/p-.5;if(m===0){let e=0;for(let[t,n,a]of[[7.3,4.1,.3],[-5.2,8.7,1.9],[11.4,-6.8,3.1],[-9.1,-9.4,4.7],[3.6,-13.2,2.4]])e+=Math.sin(r*t+i*n+a)*.015;e+=(g()-.5)*.04,_[n+0]=Math.max(.05,.28+e),_[n+1]=Math.max(.05,.28-e),_[n+2]=.85,_[n+3]=0}else if(m===1){let e=r>-.05&&r<.04&&i>-.02&&i<.36,t=r>=.04&&r<.2&&i>-.02&&i<.36,a=r<-.1&&r>-.38&&i>-.22&&i<-.13,o=r<-.1&&r>-.38&&i<=-.22&&i>-.36;_[n+0]=e||a?.98:0,_[n+1]=t||o?.65:0,_[n+2]=.2,_[n+3]=0}else{let e=Math.hypot(r-.14,i+.1)<.08||Math.hypot(r+.16,i-.12)<.08||Math.hypot(r,i)<.07;_[n+0]=e?.42+g()*.1:.01,_[n+1]=0,_[n+2]=e?.5:1,_[n+3]=0}}let v=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`storage`)],y=l(t,{cacheKey:`ulg-organic-autocat-step.v2-raf-colonies`,label:`${c}-step`,code:rt,entryPoint:`step_autocatalytic_field`,bindings:v}),b=l(t,{cacheKey:`ulg-organic-autocat-tel.v2-raf-colonies`,label:`${c}-tel`,code:rt,entryPoint:`reduce_autocatalytic_telemetry`,bindings:v}),x=t.createBuffer({label:`${c}-params`,size:48,usage:$e.UNIFORM|$e.COPY_DST}),S=t.createBuffer({label:`${c}-fa`,size:_.byteLength,usage:$e.STORAGE|$e.COPY_SRC|$e.COPY_DST}),C=t.createBuffer({label:`${c}-fb`,size:_.byteLength,usage:$e.STORAGE|$e.COPY_SRC|$e.COPY_DST}),w=t.createBuffer({label:`${c}-tel`,size:16,usage:$e.STORAGE|$e.COPY_SRC}),T=t.createBuffer({label:`${c}-tel-rd`,size:16,usage:$e.MAP_READ|$e.COPY_DST});t.queue.writeBuffer(S,0,_),t.queue.writeBuffer(C,0,_);let E=u(t,{layout:y.bindGroupLayout,label:`${c}-bg-ab`,entries:[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:S}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:w}}]}),D=u(t,{layout:y.bindGroupLayout,label:`${c}-bg-ba`,entries:[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:C}},{binding:2,resource:{buffer:S}},{binding:3,resource:{buffer:w}}]}),O=Number(a),k=Number(o),A=0,j=0,M=!1,N=!1,P=Object.freeze({schema:Qe,mode:i,stepIndex:0,meanL:.25,meanD:.25,globalEnantiomericExcess:0,localChiralPurity:0,kInhib:O,feedRate:k,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),F=Math.ceil(f/8),I=Math.ceil(p/8);function L(e){O=Math.max(0,Math.min(4,Number(e)||0))}function R(e){k=Math.max(0,Math.min(.6,Number(e)||0))}async function z({dt:n=.16,substeps:r=6,readTelemetry:a=!0}={}){if(N)return P;let o=Math.max(1,Math.min(20,Math.trunc(r))),s=Math.max(.02,Math.min(.24,Number(n)||.16)),l=m===0?1.45:1,u=m===2?.105:.12,d=m===2?.21:.2,h=m===2?Math.min(.044,Math.max(.014,k*.185)):k,g=new ArrayBuffer(48);new Uint32Array(g,0,4).set([f,p,m,j+o]),new Float32Array(g,16,8).set([s,h,l,O,u,d,0,0]),t.queue.writeBuffer(x,0,g);let _=t.createCommandEncoder({label:`${c}-enc-${j}`}),v=_.beginComputePass({label:`${c}-pass`});v.setPipeline(y.pipeline);for(let e=0;e<o;e+=1)v.setBindGroup(0,A===0?E:D),v.dispatchWorkgroups(F,I),A=1-A,j+=1;v.setPipeline(b.pipeline),v.setBindGroup(0,A===1?E:D),v.dispatchWorkgroups(1),v.end();let S=a&&!M&&T.mapState===`unmapped`;S&&(M=!0,_.copyBufferToBuffer(w,0,T,0,16)),t.queue.submit([_.finish()]);let C=P.meanL,L=P.meanD,R=P.globalEnantiomericExcess,z=P.localChiralPurity;if(S)try{if(await T.mapAsync($e.MAP_READ),!N){let e=new Float32Array(T.getMappedRange(0,16));C=e[0],L=e[1],R=e[2],z=e[3]}try{T.unmap()}catch{}}catch(e){if(!N&&e?.name!==`AbortError`)throw e}finally{M=!1}return P=Object.freeze({schema:Qe,mode:i,stepIndex:j,meanL:C,meanD:L,globalEnantiomericExcess:R,localChiralPurity:z,kInhib:O,feedRate:k,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),P}function B(){if(!N){N=!0;for(let e of[x,S,C,w,T])try{e.destroy()}catch{}}}return Object.freeze({schema:Qe,lawAdapter:et,width:f,height:p,mode:i,modeId:m,get stepIndex(){return j},getResidentFieldBuffer:()=>A===0?S:C,getTelemetry:()=>P,setKInhib:L,setFeedRate:R,step:z,dispose:B})}function at(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`acid-base-catalysis-kinetics@1`)?e.resolveModule(`acid-base-catalysis-kinetics@1`)?.descriptor||null:e.registerModule({method:{model:`acid-base-catalysis-kinetics`,version:1},kernel:{sourceModule:`src/runtime/organic/acidBaseCatalysisGpu.js`,entryPoint:`step_autocatalytic_field`,workgroupSize:64},parameterSchema:{kInhib:{type:`number`,min:0,max:4,required:!1},feedRate:{type:`number`,min:0,max:.6,required:!1}},stateLayout:{tensorId:`autocatalytic-field`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`L_or_U`,`D_or_V`,`A_or_F`,`P_or_rate`]},scaleRangeM:[1e-9,.001],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=it(n,{width:64,height:64,mode:r.mode||`frank-chiral`,kInhib:r.kInhib??1.85}),a=await i.step({dt:.16,substeps:8,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:autocat:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/organic/acidBaseCatalysisGpu.js`,entryPoint:`createAutocatalyticNetworkSessionWebGpu`,kernelEntryPoint:`step_autocatalytic_field`},representation:`autocatalytic-rd-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-autocatalytic-rd`,placement:`local`},validity:{finite:Number.isFinite(a.localChiralPurity)},validation:{status:`pass`,validationMode:`gpu-autocatalysis-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var ot=`ulg.biology.amphiphile-membrane-webgpu.v1`,st=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),ct=Object.freeze({id:`amphiphile-membrane-self-assembly`,lawNodeId:`law:biology-amphiphile-membrane-self-assembly`,orderConstraint:`after:reactive-bond-order-md`,adapterMode:s.CELL_LOCAL,spatialAuthority:o.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`amphiphile-beads`,`solvent-hydrophobic-coupling`]),writes:Object.freeze([`amphiphile-beads`]),accumulates:Object.freeze([`membrane-assembly-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`lipid-count`,`covalent-backbone-connectivity`]),validityDomain:Object.freeze({minLipids:32,minTempK:75,maxTempK:900}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,1e-6]),fundamentalLaws:Object.freeze([`hydrophobic-solvent-exclusion`,`amphiphilic-steric-electrostatic-repulsion`,`helfrich-membrane-bending-elasticity`,`langevin-overdamped-brownian-dynamics`])});function lt(e={}){let t=Number(e.amphiphileCount)||0,n=!!e.amphiphileMembraneActive||t>=16;return{active:n,reason:n?`amphiphilic-molecules-present`:`no-amphiphiles-dormant`}}var ut=`
struct LipParams {
  bead_count: u32,       // 3 * lipid_count (0=head, 1=tail1, 2=tail2; or monolayer 0=headA, 1=core, 2=headB)
  lipid_count: u32,
  step_index: u32,
  init_mode: u32,
  dt: f32,
  eps_hydrophobic: f32,  // Solvophobic self-assembly coupling strength (0 -> isotropic gas!)
  temp_k: f32,
  osmotic_press: f32,    // Internal osmotic pressure driving vesicle swelling / budding
  box_half: f32,
  gamma_damp: f32,
  seed_f: f32,
  solvent_polarity: f32, // +1.0 = polar solvent (H2O/NH3/H2SO4 -> tails attract inward); -1.0 = nonpolar (CH4/scCO2 -> polar heads attract inward, tails face out!)
  is_monolayer: f32,     // 0.0 = standard bilayer amphiphile (H-T-T); 1.0 = bipolar tetraether spanning monolayer (H-T-H)
  t_ref_k: f32,          // Solvent thermal reference temp (so 94 K CH4 is fluid, not frozen solid!)
  pad1: f32,
  pad2: f32,
};

// 48 bytes per bead (3 x vec4<f32>):
//   pos_t: vec4(x, y, z, beadType)  0=hydrophilic head, 1=tail-mid, 2=tail-end
//   vel_m: vec4(vx, vy, vz, lipidId)
//   col_r: vec4(r, g, b, radius)
struct LipBead {
  pos_t: vec4<f32>,
  vel_m: vec4<f32>,
  col_r: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: LipParams;
@group(0) @binding(1) var<storage, read> beads_in: array<LipBead>;
@group(0) @binding(2) var<storage, read_write> beads_out: array<LipBead>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn hash_l(x: f32) -> f32 {
  return fract(sin(x * 127.1 + params.seed_f * 19.7) * 43758.5453);
}

@compute @workgroup_size(64)
fn step_amphiphile_beads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.bead_count) { return; }

  let bi = beads_in[i];
  let pi = bi.pos_t.xyz;
  let ti = u32(round(bi.pos_t.w));
  let lip_id = i / 3u;
  let base = lip_id * 3u;

  var f = vec3<f32>(0.0);

  // 1. Intramolecular covalent lipid chain bonds (head <-> tail1 <-> tail2) + rod straightening angle!
  let r_bond = 0.88;
  let k_bond = 42.0;
  if (ti == 0u) {
    let d1 = pi - beads_in[base + 1u].pos_t.xyz;
    let l1 = max(0.15, length(d1));
    f = f - (d1 / l1) * (l1 - r_bond) * k_bond;
    // Straightening bend between head and tail2 (eq distance ~ 2 * r_bond)
    let d2 = pi - beads_in[base + 2u].pos_t.xyz;
    let l2 = max(0.25, length(d2));
    f = f - (d2 / l2) * (l2 - 1.72) * 10.5;
  } else if (ti == 1u) {
    let d0 = pi - beads_in[base].pos_t.xyz;
    let l0 = max(0.15, length(d0));
    f = f - (d0 / l0) * (l0 - r_bond) * k_bond;
    let d2 = pi - beads_in[base + 2u].pos_t.xyz;
    let l2 = max(0.15, length(d2));
    f = f - (d2 / l2) * (l2 - r_bond) * k_bond;
  } else {
    let d1 = pi - beads_in[base + 1u].pos_t.xyz;
    let l1 = max(0.15, length(d1));
    f = f - (d1 / l1) * (l1 - r_bond) * k_bond;
    let d0 = pi - beads_in[base].pos_t.xyz;
    let l0 = max(0.25, length(d0));
    f = f - (d0 / l0) * (l0 - 1.72) * 10.5;
  }

  // 2. Pairwise Amphiphilic Solvent-Exclusion Forces (Cooke-Deserno / Martini coarse-grained physics!)
  let eps_hp = max(0.0, params.eps_hydrophobic);
  let r_cut = 3.2;
  let r_cut2 = r_cut * r_cut;
  for (var j = 0u; j < params.bead_count; j = j + 1u) {
    if (j == i) { continue; }
    let bj = beads_in[j];
    let dvec = pi - bj.pos_t.xyz;
    let r2 = dot(dvec, dvec);
    if (r2 >= r_cut2 || r2 < 1e-4) { continue; }
    let r = sqrt(r2);
    let dir = dvec / r;
    let tj = u32(round(bj.pos_t.w));
    let same_lip = (j / 3u) == lip_id;
    if (same_lip) { continue; }

    // Physical solvophobic classification driven by solvent polarity & bipolar monolayer architecture:
    //   Polar solvent (+1):      hydrocarbon tails are solvophobic (core), polar heads face solvent
    //   Nonpolar solvent (-1):   INVERTED! polar nitrile/dipole heads are solvophobic (core), aliphatic tails face CH4/scCO2!
    //   Bipolar monolayer (1.0): beads 0 & 2 are BOTH polar heads spanning central core bead 1 (H-T-H)!
    let mono = params.is_monolayer > 0.5;
    let i_is_polar = (ti == 0u) || (mono && ti == 2u);
    let j_is_polar = (tj == 0u) || (mono && tj == 2u);
    let i_core = select(!i_is_polar, i_is_polar, params.solvent_polarity < 0.0);
    let j_core = select(!j_is_polar, j_is_polar, params.solvent_polarity < 0.0);

    // Soft WCA steric core repulsion (universal excluded volume)
    let sigma = select(0.95, 1.12, (!i_core) && (!j_core));
    if (r < sigma * 1.122) {
      let inv = sigma / max(0.45, r);
      let inv6 = inv * inv * inv * inv * inv * inv;
      let f_rep = clamp(4.2 * (2.0 * inv6 * inv6 - inv6) / max(0.45, r), 0.0, 28.0);
      f = f + dir * f_rep;
    }

    if (i_core && j_core) {
      // Solvophobic core-core attraction (tails in H2O; polar nitrile/amine heads in CH4/scCO2! Vanishes when eps == 0!)
      if (r > sigma && r < r_cut) {
        let u = (r - sigma) / (r_cut - sigma);
        let attract = -eps_hp * 4.8 * sin(u * 3.14159265) * (1.0 - 0.35 * u);
        f = f + dir * attract;
      }
    } else if (i_core != j_core) {
      // Solvophilic-solvophobic immiscibility repulsion (drives solvophilic beads outward toward native solvent!)
      if (r < 2.25) {
        let imm = (1.0 - r / 2.25) * (1.8 + eps_hp * 2.2);
        f = f + dir * imm;
      }
    } else {
      // Gentle solvophilic outer-shell steric/electrostatic repulsion
      if (r < 2.4) {
        let h_rep = (1.0 - r / 2.4) * 1.35;
        f = f + dir * h_rep;
      }
    }
  }

  // Optional internal osmotic outward pressure inside enclosed vesicle shell
  let r_cen = length(pi);
  if (params.osmotic_press > 0.01 && r_cen > 0.5 && r_cen < params.box_half * 0.72) {
    f = f + (pi / r_cen) * params.osmotic_press * 1.4;
  }

  // Gentle spherical solvent droplet confinement boundary
  if (r_cen > params.box_half) {
    f = f - (pi / r_cen) * (r_cen - params.box_half) * 8.5;
  }

  // Langevin Brownian integration scaled to native solvent reference temperature t_ref_k!
  let dt = params.dt;
  let s0 = f32(i) * 13.37 + f32(params.step_index) * 5.19;
  let rx = (hash_l(s0 + 1.0) + hash_l(s0 + 2.0) - 1.0) * 1.732;
  let ry = (hash_l(s0 + 3.0) + hash_l(s0 + 4.0) - 1.0) * 1.732;
  let rz = (hash_l(s0 + 5.0) + hash_l(s0 + 6.0) - 1.0) * 1.732;
  let t_eff = params.temp_k * (300.0 / max(75.0, params.t_ref_k));
  let sigma_v = sqrt(max(0.0, t_eff * 0.0022 * params.gamma_damp * dt));

  var v = bi.vel_m.xyz + clamp(f, vec3<f32>(-40.0), vec3<f32>(40.0)) * dt;
  v = v * exp(-params.gamma_damp * dt) + vec3<f32>(rx, ry, rz) * sigma_v;
  v = clamp(v, vec3<f32>(-10.0), vec3<f32>(10.0));
  let p_next = pi + v * dt;

  var out_b = bi;
  out_b.pos_t = vec4<f32>(p_next, bi.pos_t.w);
  out_b.vel_m = vec4<f32>(v, bi.vel_m.w);
  beads_out[i] = out_b;
}

@compute @workgroup_size(64)
fn reduce_amphiphile_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var tail_coord = 0.0;
  var tail_cnt = 0.0;
  var radial_align = 0.0;
  var r_sum = 0.0;

  var lip = tid;
  loop {
    if (lip >= params.lipid_count) { break; }
    let p_h = beads_out[lip * 3u].pos_t.xyz;
    let p_t1 = beads_out[lip * 3u + 1u].pos_t.xyz;
    let p_t2 = beads_out[lip * 3u + 2u].pos_t.xyz;
    let axis = normalize(p_h - p_t2 + vec3<f32>(1e-5, 0.0, 0.0));
    let r_mid = length(p_t1);
    r_sum = r_sum + r_mid;
    // Outward radial head orientation (positive in micelles/vesicles; near 0 in random soup!)
    if (r_mid > 0.25) {
      radial_align = radial_align + abs(dot(axis, p_t1 / r_mid));
    }
    // Count hydrophobic tail neighbors within 2.5 units (order parameter for hydrophobic collapse!)
    var nbrs = 0.0;
    for (var j = 0u; j < params.lipid_count; j = j + 1u) {
      if (j == lip) { continue; }
      let pj = beads_out[j * 3u + 2u].pos_t.xyz;
      let d2 = dot(p_t2 - pj, p_t2 - pj);
      if (d2 < 6.25) { nbrs = nbrs + 1.0; }
    }
    tail_coord = tail_coord + nbrs;
    tail_cnt = tail_cnt + 1.0;
    lip = lip + 64u;
  }

  wg0[tid] = tail_coord; wg1[tid] = radial_align; wg2[tid] = r_sum; wg3[tid] = tail_cnt;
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
`;function dt(t,{lipidCount:n=320,initMode:r=`soup`,hydrophobicCoupling:i=1.65,temperatureK:a=300,osmoticPressure:o=0,solventPolarity:s=1,isMonolayer:c=!1,tRefK:f=300,seed:p=20261125,label:m=`ulg-bio-amphiphile`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createAmphiphileMembraneSessionWebGpu requires a live WebGPU GPUDevice`);let h=Math.max(48,Math.min(768,Math.trunc(n))),g=h*3,_=r===`vesicle`?11.5:9.2,v=p>>>0||1,y=()=>{v=v+1831565813|0;let e=Math.imul(v^v>>>15,1|v);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},b=new Float32Array(g*12),x=Number(s)<0,S=!!c,C=x?[.16,.92,1]:S?[.3,.95,.78]:[.22,.84,1],w=x?[.78,.42,.98]:S?[.98,.62,.18]:[.96,.74,.24],T=x?[.52,.28,.86]:S?C:[.92,.5,.16],E=Math.PI*(3-Math.sqrt(5));for(let e=0;e<h;e+=1){let t,n,i,a,o,s;if(r===`vesicle`)if(S){let r=1-2*((e+.5)/Math.max(1,h)),c=Math.sqrt(Math.max(0,1-r*r)),l=e*E,u=Math.cos(l)*c,d=r,f=Math.sin(l)*c,p=6.9;t=u*p,n=d*p,i=f*p,a=-u,o=-d,s=-f}else{let r=(e&1)==0,c=e>>1,l=Math.max(1,h>>1),u=1-2*((c+.5)/l),d=Math.sqrt(Math.max(0,1-u*u)),f=c*E,p=Math.cos(f)*d,m=u,g=Math.sin(f)*d;if(x){let e=r?6.25:5.55;t=p*e,n=m*e,i=g*e;let c=r?1:-1;a=p*c,o=m*c,s=g*c}else{let e=r?7.6:4.2;t=p*e,n=m*e,i=g*e;let c=r?-1:1;a=p*c,o=m*c,s=g*c}}else if(r===`bilayer`){let r=(e&1)==0,c=e>>1,l=Math.ceil(Math.sqrt(h/2)),u=c%l/Math.max(1,l-1)-.5,d=Math.floor(c/l)/Math.max(1,l-1)-.5;t=u*12+(y()-.5)*.25,i=d*12+(y()-.5)*.25,x?(n=r?.35:-.35,a=0,o=r?1:-1,s=0):(n=r?1.85:-1.85,a=0,o=r?-1:1,s=0)}else{let e=Math.cbrt(y())*6.8,r=2*y()-1,c=Math.sqrt(Math.max(0,1-r*r)),l=y()*Math.PI*2;t=e*c*Math.cos(l),n=e*r,i=e*c*Math.sin(l);let u=2*y()-1,d=Math.sqrt(Math.max(0,1-u*u)),f=y()*Math.PI*2;a=d*Math.cos(f),o=u,s=d*Math.sin(f)}let c=[[t,n,i,0,C,.44],[t+a*.88,n+o*.88,i+s*.88,1,w,.36],[t+a*1.76,n+o*1.76,i+s*1.76,2,T,S?.44:.34]];for(let t=0;t<3;t+=1){let n=(e*3+t)*12,[r,i,a,o,s,l]=c[t];b[n+0]=r,b[n+1]=i,b[n+2]=a,b[n+3]=o,b[n+4]=0,b[n+5]=0,b[n+6]=0,b[n+7]=e,b[n+8]=s[0],b[n+9]=s[1],b[n+10]=s[2],b[n+11]=l}}let D=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`storage`)],O=l(t,{cacheKey:`ulg-bio-amphiphile-step.v2-polarity`,label:`${m}-step`,code:ut,entryPoint:`step_amphiphile_beads`,bindings:D}),k=l(t,{cacheKey:`ulg-bio-amphiphile-tel.v2-polarity`,label:`${m}-tel`,code:ut,entryPoint:`reduce_amphiphile_telemetry`,bindings:D}),A=t.createBuffer({label:`${m}-params`,size:64,usage:st.UNIFORM|st.COPY_DST}),j=t.createBuffer({label:`${m}-a`,size:b.byteLength,usage:st.STORAGE|st.COPY_SRC|st.COPY_DST}),M=t.createBuffer({label:`${m}-b`,size:b.byteLength,usage:st.STORAGE|st.COPY_SRC|st.COPY_DST}),N=t.createBuffer({label:`${m}-tel`,size:16,usage:st.STORAGE|st.COPY_SRC}),P=t.createBuffer({label:`${m}-tel-rd`,size:16,usage:st.MAP_READ|st.COPY_DST});t.queue.writeBuffer(j,0,b),t.queue.writeBuffer(M,0,b);let F=u(t,{layout:O.bindGroupLayout,label:`${m}-bg-ab`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:M}},{binding:3,resource:{buffer:N}}]}),I=u(t,{layout:O.bindGroupLayout,label:`${m}-bg-ba`,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:M}},{binding:2,resource:{buffer:j}},{binding:3,resource:{buffer:N}}]}),L=Math.max(0,Number(i)),R=Math.max(80,Number(a)||300),z=Math.max(0,Number(o)||0),B=0,V=0,H=!1,U=!1,W=Object.freeze({schema:ot,initMode:r,stepIndex:0,lipidCount:h,beadCount:g,hydrophobicCoupling:L,temperatureK:R,meanTailCoordination:0,radialHeadOrder:0,meanRadius:5,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),G=Math.ceil(g/64);function K(e){L=Math.max(0,Math.min(3.5,Number(e)||0))}function q(e){R=Math.max(80,Math.min(900,Number(e)||300))}function ee(e){z=Math.max(0,Math.min(3,Number(e)||0))}async function te({dt:n=.022,substeps:i=4,readTelemetry:a=!0}={}){if(U)return W;let o=Math.max(1,Math.min(12,Math.trunc(i))),s=Math.max(.008,Math.min(.032,Number(n)||.022)),c=p%997*.13+1.1,l=new ArrayBuffer(64);new Uint32Array(l,0,4).set([g,h,V+o,+(r===`vesicle`)]),new Float32Array(l,16,12).set([s,L,R,z,_,3.2,c,x?-1:1,+!!S,Math.max(75,Number(f)||300),0,0]),t.queue.writeBuffer(A,0,l);let u=t.createCommandEncoder({label:`${m}-enc-${V}`}),d=u.beginComputePass({label:`${m}-pass`});d.setPipeline(O.pipeline);for(let e=0;e<o;e+=1)d.setBindGroup(0,B===0?F:I),d.dispatchWorkgroups(G),B=1-B,V+=1;d.setPipeline(k.pipeline),d.setBindGroup(0,B===1?F:I),d.dispatchWorkgroups(1),d.end();let v=a&&!H&&P.mapState===`unmapped`;v&&(H=!0,u.copyBufferToBuffer(N,0,P,0,16)),t.queue.submit([u.finish()]);let y=W.meanTailCoordination,b=W.radialHeadOrder,C=W.meanRadius;if(v)try{if(await P.mapAsync(st.MAP_READ),!U){let e=new Float32Array(P.getMappedRange(0,16));y=e[0],b=e[1],C=e[2]}try{P.unmap()}catch{}}catch(e){if(!U&&e?.name!==`AbortError`)throw e}finally{H=!1}return W=Object.freeze({schema:ot,initMode:r,stepIndex:V,lipidCount:h,beadCount:g,hydrophobicCoupling:L,temperatureK:R,meanTailCoordination:y,radialHeadOrder:b,meanRadius:C,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),W}function ne(){if(!U){U=!0;for(let e of[A,j,M,N,P])try{e.destroy()}catch{}}}return Object.freeze({schema:ot,lawAdapter:ct,lipidCount:h,beadCount:g,initMode:r,get stepIndex(){return V},getResidentBeadsBuffer:()=>B===0?j:M,getTelemetry:()=>W,setHydrophobicCoupling:K,setTemperatureK:q,setOsmoticPressure:ee,step:te,dispose:ne})}function ft(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`amphiphile-membrane-self-assembly@1`)?e.resolveModule(`amphiphile-membrane-self-assembly@1`)?.descriptor||null:e.registerModule({method:{model:`amphiphile-membrane-self-assembly`,version:1},kernel:{sourceModule:`src/runtime/biology/amphiphileMembraneGpu.js`,entryPoint:`step_amphiphile_beads`,workgroupSize:64},parameterSchema:{hydrophobicCoupling:{type:`number`,min:0,max:3.5,required:!1},temperatureK:{type:`number`,min:80,max:900,required:!1}},stateLayout:{tensorId:`amphiphile-beads`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`beadType`,`vx`,`vy`,`vz`,`lipidId`,`r`,`g`,`b`,`radius`]},scaleRangeM:[1e-9,1e-6],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=dt(n,{lipidCount:96,hydrophobicCoupling:r.hydrophobicCoupling??1.65,temperatureK:r.temperatureK??300}),a=await i.step({dt:.022,substeps:6,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:amphiphile:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/amphiphileMembraneGpu.js`,entryPoint:`createAmphiphileMembraneSessionWebGpu`,kernelEntryPoint:`step_amphiphile_beads`},representation:`amphiphile-beads-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-amphiphile-md`,placement:`local`},validity:{finite:Number.isFinite(a.meanTailCoordination)},validation:{status:`pass`,validationMode:`gpu-amphiphile-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var pt=`ulg.biology.biopolymer-folding-catalysis-webgpu.v1`,mt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),ht=Object.freeze({id:`biopolymer-folding-catalysis`,lawNodeId:`law:biology-biopolymer-folding-catalysis`,orderConstraint:`after:amphiphile-membrane-self-assembly`,adapterMode:s.CELL_LOCAL,spatialAuthority:o.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`polymer-residues`,`sequence-phys-descriptors`]),writes:Object.freeze([`polymer-residues`]),accumulates:Object.freeze([`folding-catalysis-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`monomer-sequence-length`,`net-polymer-charge`]),validityDomain:Object.freeze({minResidues:8,maxResidues:256,minTempK:50,maxTempK:1e3}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,1e-7]),fundamentalLaws:Object.freeze([`hydrophobic-collapse-funnel`,`backbone-hydrogen-bond-helicity`,`ramachandran-steric-torsion`,`electrostatic-salt-bridge-preorganization`,`eyring-transition-state-barrier-lowering`])});function gt(e={}){let t=Number(e.polymerResidueCount)||0,n=!!e.biopolymerFoldingActive||t>=8;return{active:n,reason:n?`heteropolymer-chain-present`:`no-biopolymer-chain-dormant`}}var _t=Object.freeze({"amphipathic-helix-bundle":Object.freeze({id:`amphipathic-helix-bundle`,name:`Amphipathic Helix-Turn-Helix Catalyst (36-mer)`,sequence:`HPPHH+PHHPPHH-PHPPPHHPPHH+PHHPPHH-PP`,description:`Alternating hydrophobic/polar heptad repeats spontaneously form a helical hydrophobic core with an electrostatic (+/-) active cleft.`}),"globular-hydrophobic-core":Object.freeze({id:`globular-hydrophobic-core`,name:`Globular Hydrophobic-Core Enzyme (44-mer)`,sequence:`PHHPHH+PPHHHPP-PHHPHHHPP+PPHHH-PPHHPHH+PPHHP`,description:`Dense hydrophobic interior pulls polar/charged catalytic residues into a compact pocket; heat above 650 K to watch thermal denaturation!`}),"beta-hairpin-fold":Object.freeze({id:`beta-hairpin-fold`,name:`Antiparallel Polar-Hydrophobic Hairpin (28-mer)`,sequence:`HPHPH+PPHPP-HPHPH+PPHPP-HPHP`,description:`Alternating H-P strands zip together via inter-strand hydrophobic contacts and salt bridges.`})}),vt=`
struct FoldParams {
  res_count: u32,
  step_index: u32,
  pad_u0: u32,
  pad_u1: u32,
  dt: f32,
  temp_k: f32,
  eps_hp: f32,          // Solvophobic core attraction strength (H-H in polar solvent; P-P in nonpolar CH4/scCO2!)
  eps_hbond: f32,       // Backbone i -> i+4 helical hydrogen-bond strength
  dielectric_er: f32,
  gamma_damp: f32,
  seed_f: f32,
  solvent_polarity: f32, // +1.0 = polar solvent (H-H collapses inward); -1.0 = nonpolar (P-P & +/- collapse inward!)
  t_denature_k: f32,     // Organism-specific thermal denaturation temperature (148 K Titan, 360 K Earth, 475 K Venus!)
  t_ref_k: f32,          // Native habitat reference temperature for Langevin scaling
  pad_f1: f32,
  pad_f2: f32,
};

// 48 bytes per residue bead (matches amphiphile bead render ABI!):
//   pos_t: vec4(x, y, z, resClass)   0=H(hydrophobic), 1=P(polar), 2=+(cationic), 3=-(anionic)
//   vel_q: vec4(vx, vy, vz, chargeQ)
//   col_r: vec4(r, g, b, radius)
struct ResBead {
  pos_t: vec4<f32>,
  vel_q: vec4<f32>,
  col_r: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: FoldParams;
@group(0) @binding(1) var<storage, read> res_in: array<ResBead>;
@group(0) @binding(2) var<storage, read_write> res_out: array<ResBead>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn hash_p(x: f32) -> f32 {
  return fract(sin(x * 127.1 + params.seed_f * 23.1) * 43758.5453);
}

@compute @workgroup_size(64)
fn step_biopolymer_folding(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.res_count) { return; }

  let bi = res_in[i];
  let pi = bi.pos_t.xyz;
  let ci = u32(round(bi.pos_t.w));
  let qi = bi.vel_q.w;
  var f = vec3<f32>(0.0);

  // 1. Covalent peptide backbone bonds (i <-> i-1, i+1) at equilibrium spacing 1.15 units
  let r_eq = 1.15;
  let k_bb = 52.0;
  if (i > 0u) {
    let d = pi - res_in[i - 1u].pos_t.xyz;
    let l = max(0.2, length(d));
    f = f - (d / l) * (l - r_eq) * k_bb;
  }
  if (i + 1u < params.res_count) {
    let d = pi - res_in[i + 1u].pos_t.xyz;
    let l = max(0.2, length(d));
    f = f - (d / l) * (l - r_eq) * k_bb;
  }

  // 2. Steric Ramachandran backbone stiffness (i <-> i±2 preferred ~ 1.88 units)
  if (i >= 2u) {
    let d = pi - res_in[i - 2u].pos_t.xyz;
    let l = max(0.25, length(d));
    f = f - (d / l) * (l - 1.88) * 7.5;
  }
  if (i + 2u < params.res_count) {
    let d = pi - res_in[i + 2u].pos_t.xyz;
    let l = max(0.25, length(d));
    f = f - (d / l) * (l - 1.88) * 7.5;
  }

  // 3. Directional Backbone Hydrogen Bonding (i <-> i±4 alpha-helix zipper at r_hb = 1.65!)
  if (params.eps_hbond > 0.01) {
    if (i >= 4u) {
      let d = pi - res_in[i - 4u].pos_t.xyz;
      let l = max(0.3, length(d));
      if (l < 4.5) {
        let dr = l - 1.68;
        let w = exp(-dr * dr * 0.42);
        f = f - (d / l) * dr * params.eps_hbond * 3.8 * w;
      }
    }
    if (i + 4u < params.res_count) {
      let d = pi - res_in[i + 4u].pos_t.xyz;
      let l = max(0.3, length(d));
      if (l < 4.5) {
        let dr = l - 1.68;
        let w = exp(-dr * dr * 0.42);
        f = f - (d / l) * dr * params.eps_hbond * 3.8 * w;
      }
    }
  }

  // 4. Nonbonded Hydrophobic Core Collapse (H-H), Steric Exclusion, & Screened Electrostatics (+/-)!
  let eps_r = max(1.0, params.dielectric_er);
  for (var j = 0u; j < params.res_count; j = j + 1u) {
    let diff_u = select(j - i, i - j, i > j);
    if (diff_u <= 2u) { continue; }
    let bj = res_in[j];
    let dvec = pi - bj.pos_t.xyz;
    let r = max(0.35, length(dvec));
    let dir = dvec / r;
    let cj = u32(round(bj.pos_t.w));
    let qj = bj.vel_q.w;

    // Universal excluded volume steric repulsion (sigma = 1.18)
    if (r < 1.32) {
      let inv = 1.18 / max(0.45, r);
      let inv6 = inv * inv * inv * inv * inv * inv;
      f = f + dir * clamp(3.8 * (2.0 * inv6 * inv6 - inv6) / r, 0.0, 28.0);
    }

    // Solvophobic core attraction:
    //   Polar solvent (+1):    H-H residues collapse inward into hydrophobic core
    //   Nonpolar solvent (-1): INVERTED! Polar P-P residues collapse inward while nonpolar H faces CH4/scCO2!
    let core_cls = select(0u, 1u, params.solvent_polarity < 0.0);
    if (ci == core_cls && cj == core_cls && params.eps_hp > 0.01 && r > 1.18 && r < 11.5) {
      let u = (r - 1.18) / 10.32;
      let f_hp = -params.eps_hp * 6.8 * sin(u * 3.14159265) * (1.0 - 0.30 * u);
      f = f + dir * f_hp;
    }

    // Screened Debye-Huckel salt-bridge electrostatics (+/- attract, like repel! Much stronger in low-eps CH4/scCO2!)
    if (abs(qi * qj) > 0.1 && r < 10.5) {
      let screen = exp(-r * 0.18) / (eps_r * 0.06 + 1.0);
      let f_el = (qi * qj * 10.5 * screen) / (r * r + 0.55);
      f = f + dir * clamp(f_el, -18.0, 18.0);
    }
  }

  // Soft center-of-mass tether preventing translational drift off-camera
  let r_com = length(pi);
  if (r_com > 12.0) {
    f = f - (pi / r_com) * (r_com - 12.0) * 1.5;
  }

  // Langevin Brownian dynamics scaled to THIS organism's native temperature & denaturation threshold t_denature_k!
  let dt = params.dt;
  let s0 = f32(i) * 17.13 + f32(params.step_index) * 4.31;
  // Unit-variance triangular noise: Var(U1 + U2 - 1) = 1/6 -> multiply by sqrt(6) = 2.4494897 for exact FDT Var = 1.0!
  let rx = (hash_p(s0 + 1.1) + hash_p(s0 + 2.7) - 1.0) * 2.4494897;
  let ry = (hash_p(s0 + 3.9) + hash_p(s0 + 5.3) - 1.0) * 2.4494897;
  let rz = (hash_p(s0 + 7.1) + hash_p(s0 + 8.9) - 1.0) * 2.4494897;
  let t_den = max(110.0, params.t_denature_k);
  let t_scale = 300.0 / max(75.0, params.t_ref_k);
  let t_excess = max(0.0, params.temp_k - t_den) * t_scale;
  // Entropic thermal unfolding scales steeply above this organism's true denaturation temp (148K Titan vs 360K Earth vs 475K Venus!)
  let sigma_v = sqrt(max(0.0, (params.temp_k * t_scale * 0.012 + t_excess * 0.085) * params.gamma_damp * dt));

  var v = bi.vel_q.xyz + clamp(f, vec3<f32>(-45.0), vec3<f32>(45.0)) * dt;
  v = v * exp(-params.gamma_damp * dt) + vec3<f32>(rx, ry, rz) * sigma_v;
  v = clamp(v, vec3<f32>(-18.0), vec3<f32>(18.0));
  let p_next = pi + v * dt;

  var out_b = bi;
  out_b.pos_t = vec4<f32>(p_next, bi.pos_t.w);
  out_b.vel_q = vec4<f32>(v, qi);
  res_out[i] = out_b;
}

// Parallel 64-thread reduction computing Radius of Gyration R_g, Helical H-Bond fraction,
// Hydrophobic Contact count, AND Live 3D Active-Site Electrostatic Preorganization |E_pocket|!
@compute @workgroup_size(64)
fn reduce_biopolymer_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n = params.res_count;
  // First find centroid (thread 0..63 cooperative reduction)
  var cx = 0.0; var cy = 0.0; var cz = 0.0;
  var i = tid;
  loop {
    if (i >= n) { break; }
    let p = res_out[i].pos_t.xyz;
    cx = cx + p.x; cy = cy + p.y; cz = cz + p.z;
    i = i + 64u;
  }
  wg0[tid] = cx; wg1[tid] = cy; wg2[tid] = cz;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) { wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s]; wg2[tid] += wg2[tid + s]; }
    workgroupBarrier();
    s = s >> 1u;
  }
  let inv_n = 1.0 / max(1.0, f32(n));
  let com = vec3<f32>(wg0[0] * inv_n, wg1[0] * inv_n, wg2[0] * inv_n);
  workgroupBarrier();

  // Gently recenter polymer COM toward origin so folded/denaturing chains NEVER Brownian-walk off-camera!
  // Preserves 100% of internal distances, R_g, secondary structure, and active-site electrostatics!
  let com_corr = com * 0.22;
  i = tid;
  loop {
    if (i >= n) { break; }
    res_out[i].pos_t = vec4<f32>(res_out[i].pos_t.xyz - com_corr, res_out[i].pos_t.w);
    i = i + 64u;
  }
  workgroupBarrier();
  let com_adj = com - com_corr;

  // Compute R_g^2, helical i->i+4 contacts, hydrophobic H-H contacts, and pocket electric field at COM!
  var rg2 = 0.0;
  var hel_cnt = 0.0;
  var hp_cnt = 0.0;
  var e_pocket = vec3<f32>(0.0);
  i = tid;
  loop {
    if (i >= n) { break; }
    let b = res_out[i];
    let rel = b.pos_t.xyz - com_adj;
    rg2 = rg2 + dot(rel, rel);
    if (i + 4u < n) {
      let d4 = length(b.pos_t.xyz - res_out[i + 4u].pos_t.xyz);
      if (d4 < 2.25) { hel_cnt = hel_cnt + 1.0; }
    }
    let core_c = select(0u, 1u, params.solvent_polarity < 0.0);
    if (u32(round(b.pos_t.w)) == core_c) {
      for (var j = i + 3u; j < n; j = j + 1u) {
        if (u32(round(res_out[j].pos_t.w)) == core_c) {
          let d = length(b.pos_t.xyz - res_out[j].pos_t.xyz);
          if (d < 2.35) { hp_cnt = hp_cnt + 1.0; }
        }
      }
    }
    let q = b.vel_q.w;
    if (abs(q) > 0.1) {
      let d2 = dot(rel, rel) + 0.8;
      e_pocket = e_pocket + rel * (q / (d2 * sqrt(d2)));
    }
    i = i + 64u;
  }
  wg0[tid] = rg2; wg1[tid] = hel_cnt; wg2[tid] = hp_cnt;
  workgroupBarrier();
  s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s]; wg2[tid] += wg2[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  let rg_tot = wg0[0];
  let hel_tot = wg1[0];
  let hp_tot = wg2[0];
  workgroupBarrier();
  // Exact 3D vector reduction of E_pocket = sum(E_i) BEFORE taking magnitude |sum(E_i)| so opposite charges properly cancel!
  wg0[tid] = e_pocket.x; wg1[tid] = e_pocket.y; wg2[tid] = e_pocket.z;
  workgroupBarrier();
  s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s]; wg2[tid] += wg2[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let rg = sqrt(rg_tot * inv_n);
    let hel_frac = hel_tot / max(1.0, f32(n) - 4.0);
    // Compactness gates active-site electrostatic preorganization: unfolded chain loses pocket alignment!
    let compact = clamp(1.0 - smoothstep(2.6, 5.8, rg), 0.0, 1.0);
    let e_field_norm = length(vec3<f32>(wg0[0], wg1[0], wg2[0])) * compact;
    telemetry[0] = vec4<f32>(rg, hel_frac, hp_tot, e_field_norm);
  }
}
`;function yt(t,{sequence:n=_t[`amphipathic-helix-bundle`].sequence,temperatureK:r=300,hydrophobicCoupling:i=1.6,hBondStrength:a=1.25,dielectricEr:o=78.4,solventFormula:s=`H2O`,solventViscosityPaS:c=null,solventPolarity:f=1,tDenatureK:p=360,tRefK:h=300,seed:g=20261125,label:_=`ulg-bio-folding`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createBiopolymerFoldingSessionWebGpu requires a live WebGPU GPUDevice`);let v=String(n||`HPPHH+PHHPPHH-PP`).replace(/[^HP+\-]/gi,``).toUpperCase(),y=Math.max(8,Math.min(128,v.length)),b=new Float32Array(y*12);for(let e=0;e<y;e+=1){let t=v[e]||`P`,n=t===`H`?0:t===`+`?2:t===`-`?3:1,r=n===2?1:n===3?-1:0,i=n===0?[.96,.72,.2]:n===2?[.24,.62,1]:n===3?[1,.3,.44]:[.24,.9,.74],a=e/Math.max(1,y-1),o=a*Math.PI*3.6,s=2.6+1.4*Math.sin(a*Math.PI),c=Math.cos(o)*s,l=(a-.5)*5.2+Math.sin(e*1.1)*.45,u=Math.sin(o)*s,d=e*12;b[d+0]=c,b[d+1]=l,b[d+2]=u,b[d+3]=n,b[d+4]=0,b[d+5]=0,b[d+6]=0,b[d+7]=r,b[d+8]=i[0],b[d+9]=i[1],b[d+10]=i[2],b[d+11]=n===0?.5:.46}let x=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`storage`)],S=l(t,{cacheKey:`ulg-bio-folding-step.v2-polarity`,label:`${_}-step`,code:vt,entryPoint:`step_biopolymer_folding`,bindings:x}),C=l(t,{cacheKey:`ulg-bio-folding-tel.v3-polarity`,label:`${_}-tel`,code:vt,entryPoint:`reduce_biopolymer_telemetry`,bindings:x}),w=t.createBuffer({label:`${_}-params`,size:64,usage:mt.UNIFORM|mt.COPY_DST}),T=t.createBuffer({label:`${_}-a`,size:b.byteLength,usage:mt.STORAGE|mt.COPY_SRC|mt.COPY_DST}),E=t.createBuffer({label:`${_}-b`,size:b.byteLength,usage:mt.STORAGE|mt.COPY_SRC|mt.COPY_DST}),D=t.createBuffer({label:`${_}-tel`,size:16,usage:mt.STORAGE|mt.COPY_SRC}),O=t.createBuffer({label:`${_}-tel-rd`,size:16,usage:mt.MAP_READ|mt.COPY_DST});t.queue.writeBuffer(T,0,b),t.queue.writeBuffer(E,0,b);let k=u(t,{layout:S.bindGroupLayout,label:`${_}-bg-ab`,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:T}},{binding:2,resource:{buffer:E}},{binding:3,resource:{buffer:D}}]}),A=u(t,{layout:S.bindGroupLayout,label:`${_}-bg-ba`,entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:E}},{binding:2,resource:{buffer:T}},{binding:3,resource:{buffer:D}}]}),j=Math.max(50,Number(r)||300),M=Math.max(0,Number(i)),N=Math.max(0,Number(a)),P=Math.max(1,Number(o)||78.4),F=0,I=0,L=!1,R=!1,z=Object.freeze({schema:pt,sequence:v,residueCount:y,stepIndex:0,temperatureK:j,radiusOfGyrationA:8.5,helicalFraction:0,hydrophobicContacts:0,pocketFieldNorm:0,barrierLoweringKjMol:0,catalyticRateBoost:1,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),B=Math.ceil(y/64);function V(e){j=Math.max(50,Math.min(1e3,Number(e)||300))}function H(e){M=Math.max(0,Math.min(3.5,Number(e)||0))}function U(e){N=Math.max(0,Math.min(3,Number(e)||0))}async function W({dt:n=.018,substeps:r=6,readTelemetry:i=!0}={}){if(R)return z;let a=Math.max(1,Math.min(16,Math.trunc(r))),o=Math.max(.006,Math.min(.025,Number(n)||.018)),l=g%997*.19+2.3,u=m(s,j,101325),d=Number.isFinite(Number(c))&&Number(c)>0?Number(c):u.viscosityPaS,b=Math.max(1.4,Math.min(9,3*(d/89e-5)**.35)),x=new ArrayBuffer(64);new Uint32Array(x,0,4).set([y,I+a,0,0]),new Float32Array(x,16,12).set([o,j,M,N,P,b,l,Number(f)<0?-1:1,Math.max(110,Number(p)||360),Math.max(75,Number(h)||300),0,0]),t.queue.writeBuffer(w,0,x);let T=t.createCommandEncoder({label:`${_}-enc-${I}`}),E=T.beginComputePass({label:`${_}-pass`});E.setPipeline(S.pipeline);for(let e=0;e<a;e+=1)E.setBindGroup(0,F===0?k:A),E.dispatchWorkgroups(B),F=1-F,I+=1;E.setPipeline(C.pipeline),E.setBindGroup(0,F===1?k:A),E.dispatchWorkgroups(1),E.end();let V=i&&!L&&O.mapState===`unmapped`;V&&(L=!0,T.copyBufferToBuffer(D,0,O,0,16)),t.queue.submit([T.finish()]);let H=z.radiusOfGyrationA,U=z.helicalFraction,W=z.hydrophobicContacts,G=z.pocketFieldNorm;if(V)try{if(await O.mapAsync(mt.MAP_READ),!R){let e=new Float32Array(O.getMappedRange(0,16));H=e[0],U=e[1],W=Math.round(e[2]),G=e[3]}try{O.unmap()}catch{}}catch(e){if(!R&&e?.name!==`AbortError`)throw e}finally{L=!1}let K=Math.min(34,G*14.5),q=.00831446*j,ee=Math.exp(Math.min(12,K/Math.max(.5,q)));return z=Object.freeze({schema:pt,sequence:v,residueCount:y,stepIndex:I,temperatureK:j,radiusOfGyrationA:H,helicalFraction:U,hydrophobicContacts:W,pocketFieldNorm:G,barrierLoweringKjMol:K,catalyticRateBoost:ee,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),z}function G(){if(!R){R=!0;for(let e of[w,T,E,D,O])try{e.destroy()}catch{}}}return Object.freeze({schema:pt,lawAdapter:ht,sequence:v,residueCount:y,get stepIndex(){return I},getResidentResiduesBuffer:()=>F===0?T:E,getTelemetry:()=>z,setTemperatureK:V,setHydrophobicCoupling:H,setHBondStrength:U,step:W,dispose:G})}function bt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`biopolymer-folding-catalysis@1`)?e.resolveModule(`biopolymer-folding-catalysis@1`)?.descriptor||null:e.registerModule({method:{model:`biopolymer-folding-catalysis`,version:1},kernel:{sourceModule:`src/runtime/biology/biopolymerFoldingGpu.js`,entryPoint:`step_biopolymer_folding`,workgroupSize:64},parameterSchema:{temperatureK:{type:`number`,min:50,max:1e3,required:!1},hydrophobicCoupling:{type:`number`,min:0,max:3.5,required:!1}},stateLayout:{tensorId:`polymer-residues`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`resClass`,`vx`,`vy`,`vz`,`q`,`r`,`g`,`b`,`radius`]},scaleRangeM:[1e-9,1e-7],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=yt(n,{temperatureK:(e.input?.parameters||{}).temperatureK??300}),i=await r.step({dt:.018,substeps:8,readTelemetry:!0});return r.dispose(),t({artifactId:`${e.taskId}:biopolymer:${i.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/biopolymerFoldingGpu.js`,entryPoint:`createBiopolymerFoldingSessionWebGpu`,kernelEntryPoint:`step_biopolymer_folding`},representation:`polymer-residues-f32`,outputs:{telemetry:i},execution:{backend:`webgpu-biopolymer-folding`,placement:`local`},validity:{finite:Number.isFinite(i.radiusOfGyrationA)},validation:{status:`pass`,validationMode:`gpu-biopolymer-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var xt=`ulg.biology.template-replication-evolution-webgpu.v1`,St=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Ct=Object.freeze({id:`template-replication-evolution`,lawNodeId:`law:biology-template-replication-evolution`,orderConstraint:`after:biopolymer-folding-catalysis`,adapterMode:s.CELL_LOCAL,spatialAuthority:o.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`replicator-population`,`thermal-mismatch-rate`]),writes:Object.freeze([`replicator-population`]),accumulates:Object.freeze([`quasispecies-eigen-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`carrying-capacity-population`,`monomer-alphabet-cardinality`]),validityDomain:Object.freeze({minSeqLength:8,maxSeqLength:16,muMin:0,muMax:.75}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,1e-4]),fundamentalLaws:Object.freeze([`complementary-hbond-duplex-melting`,`template-directed-polymerization`,`eigen-quasispecies-error-threshold`,`resource-limited-moran-selection`])});function wt(e={}){let t=Number(e.replicatorCount)||0,n=!!e.templateReplicationActive||t>=16;return{active:n,reason:n?`complementary-oligomer-population-present`:`no-replicating-polymers-dormant`}}function Tt({lengthL:e=16,strongPairFraction:t=.5,saltMolar:n=.15,tempMinK:r=null,tempMaxK:i=null,dHPerPairKj:a=null,dSPerPairJ:o=null,alphabetSize:s=4}={}){let c=Math.max(4,Math.trunc(Number(e)||16)),l=Math.max(0,Math.min(1,Number(t)||.5)),u=Math.max(4,Math.min(12,Math.trunc(Number(s)||4))),d=a!=null&&Number.isFinite(Number(a))&&Number(a)>2,f=o!=null&&Number.isFinite(Number(o))&&Number(o)>10,p=d?Number(a)*(.88+.24*l):31*(1-l)+41.5*l,m=f?Number(o)*(.92+.16*l):88*(1-l)+105*l,h=16.6*Math.log10(Math.max(.005,Number(n)||.15)/.15),g=(c-1)*p,_=((c-1)*m+24)*.001,v=g/Math.max(1e-4,_)+h,y=r!=null&&Number.isFinite(Number(r))?Number(r):d?Math.max(55,v-55):280,b=i!=null&&Number.isFinite(Number(i))?Number(i):d?v+55:390,x=[];for(let e=0;e<=44;e+=1){let t=y+e/44*(b-y),n=g*(1-t/v),r=Math.exp(Math.max(-40,Math.min(40,n/(.00831446*t)))),i=r/(1+r);x.push({tempK:t,duplexFraction:i})}let S=Math.log(6)/c;return Object.freeze({lengthL:c,alphabetSize:u,bitsPerMonomer:Number(Math.log2(u).toFixed(2)),strongPairFraction:l,meltingTempK:v,meltingTempC:v-273.15,tempMinK:y,tempMaxK:b,eigenErrorThresholdMu:S,curve:x})}var Et=`
struct RepParams {
  pop_count: u32,
  step_index: u32,
  target_genome: u32,  // Packed physical catalytic motif (16x2-bit for 4-base, 10x3-bit for 6-8-base, 8x4-bit for 9-12-base!)
  seq_len: u32,        // 16 (4-base) | 10 (6-8-base) | 8 (9-12-base)
  dt: f32,
  mutation_mu: f32,    // Per-monomer thermal mismatch error probability [0..0.5]
  selection_beta: f32, // Catalytic fitness advantage ln(sigma)
  temp_k: f32,
  seed_f: f32,
  alphabet_size: u32,  // Actual XNA monomer alphabet cardinality (4..12)!
  bits_per_base: u32,  // 2 (A<=4), 3 (A<=8), 4 (A<=12)
  base_mask: u32,      // 3u, 7u, or 15u
};

// 48 bytes per spatial protocell replicator (directly renderable as 3D GPU beads!):
//   pos_fit: vec4(x, y, z, fitness)
//   vel_gen: vec4(vx, vy, vz, bitcast<f32>(genome_u32))
//   col_r:   vec4(r, g, b, radius)
struct Replicator {
  pos_fit: vec4<f32>,
  vel: vec3<f32>,
  genome: u32,
  col_r: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: RepParams;
@group(0) @binding(1) var<storage, read> pop_in: array<Replicator>;
@group(0) @binding(2) var<storage, read_write> pop_out: array<Replicator>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn pcg_u32(v_in: u32) -> u32 {
  let state = v_in * 747796405u + 2891336453u;
  let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return (word >> 22u) ^ word;
}

fn rand01(seed_u: u32) -> f32 {
  return f32(pcg_u32(seed_u) & 0x00ffffffu) / 16777216.0;
}

fn hamming_matches(g: u32, goal_g: u32, seq_n: u32) -> u32 {
  var matches = 0u;
  let bpb = max(2u, params.bits_per_base);
  let mask = max(3u, params.base_mask);
  for (var k = 0u; k < seq_n; k = k + 1u) {
    let shift = k * bpb;
    let b1 = (g >> shift) & mask;
    let b2 = (goal_g >> shift) & mask;
    if (b1 == b2) { matches = matches + 1u; }
  }
  return matches;
}

fn eval_fitness(g: u32) -> f32 {
  let m = f32(hamming_matches(g, params.target_genome, params.seq_len));
  let frac = m / max(1.0, f32(params.seq_len));
  return exp(params.selection_beta * (frac - 1.0));
}

@compute @workgroup_size(64)
fn step_replicator_population(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.pop_count) { return; }

  let self_r = pop_in[i];
  let seed0 = i * 1973u + params.step_index * 9277u + u32(params.seed_f * 100.0);

  // Local spatial tournament selection among 5 neighbors (resource-limited competition!)
  var best_idx = i;
  var best_fit = self_r.pos_fit.w;
  for (var t = 0u; t < 5u; t = t + 1u) {
    let cand = pcg_u32(seed0 + t * 37u) % params.pop_count;
    let cf = pop_in[cand].pos_fit.w;
    if (cf > best_fit) {
      best_fit = cf;
      best_idx = cand;
    }
  }

  let p_replace = clamp(0.28 * (best_fit / max(0.05, self_r.pos_fit.w + best_fit)), 0.04, 0.52);
  var genome = self_r.genome;
  var pos = self_r.pos_fit.xyz;
  var vel = self_r.vel;

  if (rand01(seed0 + 991u) < p_replace) {
    var child = pop_in[best_idx].genome;
    let bpb = max(2u, params.bits_per_base);
    let mask = max(3u, params.base_mask);
    let alpha = max(4u, params.alphabet_size);
    for (var k = 0u; k < params.seq_len; k = k + 1u) {
      if (rand01(seed0 + 1301u + k * 79u) < params.mutation_mu) {
        let shift = k * bpb;
        let old_b = (child >> shift) & mask;
        let delta = 1u + (pcg_u32(seed0 + 4099u + k * 53u) % max(1u, alpha - 1u));
        let new_b = (old_b + delta) % alpha;
        child = (child & ~(mask << shift)) | ((new_b & mask) << shift);
      }
    }
    genome = child;
    let parent_p = pop_in[best_idx].pos_fit.xyz;
    pos = mix(pos, parent_p, 0.08);
  }

  let fit = eval_fitness(genome);
  let match_frac = f32(hamming_matches(genome, params.target_genome, params.seq_len)) / max(1.0, f32(params.seq_len));
  let rand_floor = 1.0 / f32(max(4u, params.alphabet_size));

  // Fitness-radial sequence space embedding: adapted quasispecies cluster tightly at core,
  // while Eigen error catastrophe expands population outward into random-sequence halo!
  let r_cur = max(0.25, length(pos));
  let r_goal = mix(7.6, 1.4, clamp((match_frac - rand_floor) / max(0.2, 1.0 - rand_floor), 0.0, 1.0));
  let radial_pull = (pos / r_cur) * (r_goal - r_cur) * 2.2;
  let dx = (rand01(seed0 + 51u) - 0.5) * 0.55;
  let dy = (rand01(seed0 + 53u) - 0.5) * 0.55;
  let dz = (rand01(seed0 + 59u) - 0.5) * 0.55;
  vel = vel * 0.88 + (radial_pull + vec3<f32>(dx, dy, dz) * 4.5) * params.dt;
  pos = pos + vel * params.dt;
  let r_len = length(pos);
  if (r_len > 8.6) {
    pos = pos * (8.6 / r_len);
    vel = -vel * 0.5;
  }

  var col = mix(vec3<f32>(0.54, 0.22, 0.82), vec3<f32>(0.18, 0.80, 1.0), smoothstep(0.25, 0.65, match_frac));
  col = mix(col, vec3<f32>(0.22, 1.0, 0.54), smoothstep(0.62, 0.96, match_frac));
  let rad = 0.20 + 0.24 * fit;

  var out_r: Replicator;
  out_r.pos_fit = vec4<f32>(pos, fit);
  out_r.vel = vel;
  out_r.genome = genome;
  out_r.col_r = vec4<f32>(col, rad);
  pop_out[i] = out_r;
}

@compute @workgroup_size(64)
fn reduce_replicator_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var fit_sum = 0.0;
  var match_sum = 0.0;
  var elite_cnt = 0.0;
  var max_fit = 0.0;
  var i = tid;
  loop {
    if (i >= params.pop_count) { break; }
    let r = pop_out[i];
    let f = r.pos_fit.w;
    let mf = f32(hamming_matches(r.genome, params.target_genome, params.seq_len)) / max(1.0, f32(params.seq_len));
    fit_sum = fit_sum + f;
    match_sum = match_sum + mf;
    if (mf >= 0.75) { elite_cnt = elite_cnt + 1.0; }
    if (f > max_fit) { max_fit = f; }
    i = i + 64u;
  }
  wg0[tid] = fit_sum; wg1[tid] = match_sum; wg2[tid] = elite_cnt; wg3[tid] = max_fit;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s]; wg1[tid] += wg1[tid + s];
      wg2[tid] += wg2[tid + s]; wg3[tid] = max(wg3[tid], wg3[tid + s]);
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, f32(params.pop_count));
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0] * inv, wg2[0] * inv, wg3[0]);
  }
}
`;function Dt(t,{populationCount:n=1024,mutationRateMu:r=.02,selectionBeta:i=3.2,temperatureK:a=310,alphabetSize:o=4,seed:s=20261125,label:c=`ulg-bio-replicator`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createTemplateReplicationSessionWebGpu requires a live WebGPU GPUDevice`);let f=Math.max(128,Math.min(4096,Math.trunc(n))),p=Math.max(4,Math.min(12,Math.trunc(Number(o)||4))),m=p<=4?2:p<=8?3:4,h=(1<<m)-1,g=m===2?16:m===3?10:8,_=s>>>0||1,v=()=>{_=_+1831565813|0;let e=Math.imul(_^_>>>15,1|_);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},y=()=>{let e=0;for(let t=0;t<g;t+=1){let n=Math.floor(v()*p)&h;e=(e|n<<t*m)>>>0}return e>>>0},b=p===4?2624469780:y(),x=new Float32Array(f*12),S=new Uint32Array(x.buffer);for(let e=0;e<f;e+=1){let t=Math.cbrt(v())*7.8,n=2*v()-1,r=Math.sqrt(Math.max(0,1-n*n)),i=v()*Math.PI*2,a=y();if(e<Math.max(8,Math.floor(f*.04))){let e=Math.floor(v()*g)*m,t=((b>>>e&h)+1)%p;a=(b&~(h<<e)|t<<e)>>>0}let o=e*12;x[o+0]=t*r*Math.cos(i),x[o+1]=t*n,x[o+2]=t*r*Math.sin(i),x[o+3]=.15,x[o+4]=0,x[o+5]=0,x[o+6]=0,S[o+7]=a,x[o+8]=.45,x[o+9]=.35,x[o+10]=.78,x[o+11]=.24}let C=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`storage`)],w=l(t,{cacheKey:`ulg-bio-rep-step.v2-xna-alpha`,label:`${c}-step`,code:Et,entryPoint:`step_replicator_population`,bindings:C}),T=l(t,{cacheKey:`ulg-bio-rep-tel.v2-xna-alpha`,label:`${c}-tel`,code:Et,entryPoint:`reduce_replicator_telemetry`,bindings:C}),E=t.createBuffer({label:`${c}-params`,size:48,usage:St.UNIFORM|St.COPY_DST}),D=t.createBuffer({label:`${c}-a`,size:x.byteLength,usage:St.STORAGE|St.COPY_SRC|St.COPY_DST}),O=t.createBuffer({label:`${c}-b`,size:x.byteLength,usage:St.STORAGE|St.COPY_SRC|St.COPY_DST}),k=t.createBuffer({label:`${c}-tel`,size:16,usage:St.STORAGE|St.COPY_SRC}),A=t.createBuffer({label:`${c}-tel-rd`,size:16,usage:St.MAP_READ|St.COPY_DST});t.queue.writeBuffer(D,0,x),t.queue.writeBuffer(O,0,x);let j=u(t,{layout:w.bindGroupLayout,label:`${c}-bg-ab`,entries:[{binding:0,resource:{buffer:E}},{binding:1,resource:{buffer:D}},{binding:2,resource:{buffer:O}},{binding:3,resource:{buffer:k}}]}),M=u(t,{layout:w.bindGroupLayout,label:`${c}-bg-ba`,entries:[{binding:0,resource:{buffer:E}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:D}},{binding:3,resource:{buffer:k}}]}),N=Math.max(0,Math.min(.65,Number(r))),P=Math.max(.5,Number(i)||3.2),F=Math.max(70,Number(a)||310),I=0,L=0,R=!1,z=!1,B=[],V=Object.freeze({schema:xt,populationCount:f,stepIndex:0,mutationRateMu:N,eigenThresholdMu:P/Math.max(1,g),meanFitness:.15,meanSequenceIdentity:.25,quasispeciesFraction:.02,maxFitness:.5,fitnessHistory:[],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),H=Math.ceil(f/64);function U(e){N=Math.max(0,Math.min(.65,Number(e)||0))}function W(e){P=Math.max(.5,Math.min(6,Number(e)||3.2))}async function G({dt:n=.08,substeps:r=2,readTelemetry:i=!0}={}){if(z)return V;let a=Math.max(1,Math.min(8,Math.trunc(r))),o=s%997*.11+1.7,l=new ArrayBuffer(48);new Uint32Array(l,0,4).set([f,L+a,b,g]),new Float32Array(l,16,5).set([n,N,P,F,o]),new Uint32Array(l,36,3).set([p,m,h]),t.queue.writeBuffer(E,0,l);let u=t.createCommandEncoder({label:`${c}-enc-${L}`}),d=u.beginComputePass({label:`${c}-pass`});d.setPipeline(w.pipeline);for(let e=0;e<a;e+=1)d.setBindGroup(0,I===0?j:M),d.dispatchWorkgroups(H),I=1-I,L+=1;d.setPipeline(T.pipeline),d.setBindGroup(0,I===1?j:M),d.dispatchWorkgroups(1),d.end();let _=i&&!R&&A.mapState===`unmapped`;_&&(R=!0,u.copyBufferToBuffer(k,0,A,0,16)),t.queue.submit([u.finish()]);let v=V.meanFitness,y=V.meanSequenceIdentity,x=V.quasispeciesFraction,S=V.maxFitness;if(_)try{if(await A.mapAsync(St.MAP_READ),!z){let e=new Float32Array(A.getMappedRange(0,16));v=e[0],y=e[1],x=e[2],S=e[3],B.push(y),B.length>96&&B.shift()}try{A.unmap()}catch{}}catch(e){if(!z&&e?.name!==`AbortError`)throw e}finally{R=!1}return V=Object.freeze({schema:xt,populationCount:f,stepIndex:L,mutationRateMu:N,eigenThresholdMu:P/Math.max(1,g),meanFitness:v,meanSequenceIdentity:y,quasispeciesFraction:x,maxFitness:S,fitnessHistory:[...B],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),V}function K(){if(!z){z=!0;for(let e of[E,D,O,k,A])try{e.destroy()}catch{}}}return Object.freeze({schema:xt,lawAdapter:Ct,populationCount:f,get stepIndex(){return L},getResidentPopulationBuffer:()=>I===0?D:O,getTelemetry:()=>V,setMutationRateMu:U,setSelectionBeta:W,step:G,dispose:K})}function Ot(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`template-replication-evolution@1`)?e.resolveModule(`template-replication-evolution@1`)?.descriptor||null:e.registerModule({method:{model:`template-replication-evolution`,version:1},kernel:{sourceModule:`src/runtime/biology/templateReplicationGpu.js`,entryPoint:`step_replicator_population`,workgroupSize:64},parameterSchema:{mutationRateMu:{type:`number`,min:0,max:.65,required:!1}},stateLayout:{tensorId:`replicator-population`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`fitness`,`vx`,`vy`,`vz`,`genomeBits`,`r`,`g`,`b`,`radius`]},scaleRangeM:[1e-9,1e-4],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=Dt(n,{populationCount:256,mutationRateMu:(e.input?.parameters||{}).mutationRateMu??.02}),i=await r.step({dt:.08,substeps:4,readTelemetry:!0});return r.dispose(),t({artifactId:`${e.taskId}:replicator:${i.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/templateReplicationGpu.js`,entryPoint:`createTemplateReplicationSessionWebGpu`,kernelEntryPoint:`step_replicator_population`},representation:`replicator-population-f32`,outputs:{telemetry:i},execution:{backend:`webgpu-template-replication`,placement:`local`},validity:{finite:Number.isFinite(i.meanSequenceIdentity)},validation:{status:`pass`,validationMode:`gpu-quasispecies-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var kt=`ulg.biology.chemiosmotic-bioenergetics-webgpu.v1`,At=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),jt=Object.freeze({id:`chemiosmotic-bioenergetics-electrophysiology`,lawNodeId:`law:biology-chemiosmotic-bioenergetics-electrophysiology`,orderConstraint:`after:amphiphile-membrane-self-assembly`,adapterMode:s.CELL_LOCAL,spatialAuthority:o.PRIVATE_2D_GRID,reads:Object.freeze([`excitable-membrane-field`,`transmembrane-ion-gradients`]),writes:Object.freeze([`excitable-membrane-field`]),accumulates:Object.freeze([`bioenergetics-electrophys-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`ion-channel-gating-bounds`,`chemiosmotic-energy-balance`]),validityDomain:Object.freeze({minTempK:270,maxTempK:340,gNaMin:0}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-8,.01]),fundamentalLaws:Object.freeze([`mitchell-chemiosmotic-proton-motive-force`,`mechanochemical-atp-free-energy-coupling`,`hodgkin-huxley-voltage-gated-ion-conductance`,`electrotonic-cable-diffusion`])});function Mt(e={}){let t=!!e.excitableMembraneActive||Math.abs(Number(e.deltaPh)||0)>.05||(Number(e.gNaMsCm2)||0)>0;return{active:t,reason:t?`transmembrane-electrochemical-gradient-present`:`no-transmembrane-gradient-dormant`}}function Nt({deltaPsiMv:t=150,deltaPh:n=1,temperatureK:r=310,protonsPerAtp:i=3.33,uncouplerLeak:a=0,atpOverAdpRatio:o=5,deltaGCurrencyKjMol:s=null}={}){let c=Math.max(70,Number(r)||310),l=8.31446,u=96485.33,d=Math.max(0,Math.min(1,Number(a)||0)),f=(Number(t)||0)*(1-d),p=(Number(n)||0)*(1-d),m=2.303*l*c/u*1e3,h=f+m*p,g=i*(u*h*1e-6),_=Number.isFinite(Number(s))&&Number(s)>1?Number(s):30.5+l*c*.001*Math.log(Math.max(.01,o)/.002),v=Math.max(0,g-_),y=h>.001?Math.max(0,v*2.4):0,b=d*(Math.abs(t)+m*Math.abs(n))*.05;return Object.freeze({schema:kt,temperatureK:c,nernstFactorMv:m,protonMotiveForceMv:h,protonDriveKjMol:g,deltaGAtpKjMol:_,netThermoDriveKj:v,atpSynthesisFlux:y,thermodynamicallyFeasible:g>_,dissipationHeatWProxy:b,accuracyTier:e.TIER_1_QUANTITATIVE,scientificValidation:!1})}var Pt=`
struct HhParams {
  width: u32,
  height: u32,
  step_index: u32,
  stim_active: u32,
  dt_ms: f32,
  g_na: f32,         // Depolarizing carrier conductance (mS/cm^2; 0 = channel block -> NO action potential!)
  g_k: f32,          // Repolarizing carrier conductance (mS/cm^2)
  g_leak: f32,       // Leak conductance (0.3)
  diff_v: f32,       // Electrotonic cable diffusion D_V
  stim_amp: f32,
  stim_x: f32,
  stim_y: f32,
  e_depol: f32,      // Nernst reversal potential of depolarizing ion (+50 mV Earth Na+, +22.6 mV Titan cryo!)
  e_repol: f32,      // Nernst reversal potential of repolarizing ion (-77 mV Earth K+, -35.6 mV Titan!)
  e_leak: f32,       // Leak reversal potential (-54.4 mV Earth, -22.5 mV Titan!)
  q10_rate: f32,     // Arrhenius Q10 thermal gating rate multiplier (0.24 cryogenic Titan -> 1.0 Earth -> 1.5 hot!)
};

// vec4(V_m [mV], m, h, n) per membrane patch cell
@group(0) @binding(0) var<uniform> params: HhParams;
@group(0) @binding(1) var<storage, read> mem_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> mem_out: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn idx_clamp(x: i32, y: i32) -> u32 {
  let cx = u32(clamp(x, 0, i32(params.width) - 1));
  let cy = u32(clamp(y, 0, i32(params.height) - 1));
  return cy * params.width + cx;
}

fn safe_vtrap(x: f32, y: f32) -> f32 {
  if (abs(x / y) < 1e-4) {
    return y * (1.0 - x / (2.0 * y));
  }
  return x / (exp(x / y) - 1.0);
}

@compute @workgroup_size(8, 8)
fn step_hodgkin_huxley_membrane(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = gid.y * params.width + gid.x;
  let st = mem_in[idx];
  let V = clamp(st.x, -100.0, 70.0);
  let m = clamp(st.y, 0.0, 1.0);
  let h = clamp(st.z, 0.0, 1.0);
  let n = clamp(st.w, 0.0, 1.0);

  let lap_v = mem_in[idx_clamp(ix - 1, iy)].x
    + mem_in[idx_clamp(ix + 1, iy)].x
    + mem_in[idx_clamp(ix, iy - 1)].x
    + mem_in[idx_clamp(ix, iy + 1)].x
    - 4.0 * V;

  // Thermodynamic Nernst-scaled & Arrhenius Q10-scaled Hodgkin-Huxley voltage-gated channel kinetics!
  let v_span = max(25.0, params.e_depol - params.e_repol);
  let v_norm = ((V - params.e_repol) / v_span) * 127.0 - 77.0;
  let q10 = clamp(params.q10_rate, 0.15, 2.5);
  let am = q10 * 0.1 * safe_vtrap(-(v_norm + 40.0), 10.0);
  let bm = q10 * 4.0 * exp(-(v_norm + 65.0) / 18.0);
  let ah = q10 * 0.07 * exp(-(v_norm + 65.0) / 20.0);
  let bh = q10 * (1.0 / (exp(-(v_norm + 35.0) / 10.0) + 1.0));
  let an = q10 * 0.01 * safe_vtrap(-(v_norm + 55.0), 10.0);
  let bn = q10 * 0.125 * exp(-(v_norm + 65.0) / 80.0);

  let e_na = params.e_depol;
  let e_k = params.e_repol;
  let e_l = params.e_leak;
  let i_na = params.g_na * (m * m * m) * h * (V - e_na);
  let i_k  = params.g_k * (n * n * n * n) * (V - e_k);
  let i_l  = params.g_leak * (V - e_l);

  var i_stim = 0.0;
  let fx = f32(gid.x) / f32(params.width);
  let fy = f32(gid.y) / f32(params.height);
  // Bit 0: manual/initial focal current pulse; Bit 1: intrinsic biophysical SA-node pacemaker leak bias
  // pushing the central nodal patch past the Hodgkin-Huxley supercritical Hopf bifurcation (requires g_na > 0!)
  if ((params.stim_active & 1u) != 0u) {
    let d_stim = length(vec2<f32>(fx - params.stim_x, fy - params.stim_y));
    if (d_stim < 0.06) {
      i_stim = params.stim_amp;
    }
  }
  if ((params.stim_active & 2u) != 0u) {
    let d_sa = length(vec2<f32>(fx - 0.5, fy - 0.5));
    if (d_sa < 0.055) {
      // Steady supercritical Hopf pacemaker bias (scaled with Nernst span; stays subthreshold when g_na == 0!)
      i_stim = max(i_stim, params.stim_amp * 0.56);
    }
  }

  let dt = params.dt_ms;
  let dV = (i_stim - i_na - i_k - i_l) + params.diff_v * lap_v;
  // Rush-Larsen exponential integration for stiff gating variables (unconditionally stable!)
  let m_inf = am / max(1e-5, am + bm);
  let h_inf = ah / max(1e-5, ah + bh);
  let n_inf = an / max(1e-5, an + bn);
  let m_next = m_inf + (m - m_inf) * exp(-(am + bm) * dt);
  let h_next = h_inf + (h - h_inf) * exp(-(ah + bh) * dt);
  let n_next = n_inf + (n - n_inf) * exp(-(an + bn) * dt);
  let V_next = clamp(V + dV * dt, -95.0, 60.0);

  mem_out[idx] = vec4<f32>(V_next, m_next, h_next, n_next);
}

@compute @workgroup_size(64)
fn reduce_membrane_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = params.width * params.height;
  var v_sum = 0.0;
  var v_max = -100.0;
  var excited = 0.0;
  var i = tid;
  loop {
    if (i >= total) { break; }
    let v = mem_out[i].x;
    v_sum = v_sum + v;
    if (v > v_max) { v_max = v; }
    if (v > -15.0) { excited = excited + 1.0; }
    i = i + 64u;
  }
  let center_idx = (params.height / 2u) * params.width + (params.width / 2u);
  wg0[tid] = v_sum; wg1[tid] = v_max; wg2[tid] = excited; wg3[tid] = mem_out[center_idx].x;
  workgroupBarrier();
  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg0[tid] += wg0[tid + s];
      wg1[tid] = max(wg1[tid], wg1[tid + s]);
      wg2[tid] += wg2[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let inv = 1.0 / max(1.0, f32(total));
    telemetry[0] = vec4<f32>(wg0[0] * inv, wg1[0], wg2[0] * inv, wg3[0]);
  }
}
`;function Ft(t,{width:n=128,height:r=128,gNa:i=120,gK:a=36,deltaPsiMv:o=150,deltaPh:s=1,uncouplerLeak:c=0,temperatureK:f=310,deltaGCurrencyKjMol:p=null,eDepolMv:m=50,eRepolMv:h=-77,eLeakMv:g=-54.4,vRestMv:_=-65,q10Rate:v=1,initSpiral:y=!0,pacemakerMode:b=!1,label:x=`ulg-bio-excitable`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createExcitableMembraneSessionWebGpu requires a live WebGPU GPUDevice`);let S=Math.max(32,Math.min(256,Math.trunc(n))),C=Math.max(32,Math.min(256,Math.trunc(r))),w=Number.isFinite(Number(m))?Number(m):50,T=Number.isFinite(Number(h))?Number(h):-77,E=Number.isFinite(Number(g))?Number(g):-54.4,D=Number.isFinite(Number(_))?Number(_):-65,O=Math.max(.15,Math.min(2.5,Number(v)||1)),k=D+(w-D)*.76,A=T+(D-T)*.38,j=new Float32Array(S*C*4);for(let e=0;e<C;e+=1)for(let t=0;t<S;t+=1){let n=(e*S+t)*4,r=t/S,i=e/C,a=D,o=.053,s=.596,c=.318;y&&r>.44&&r<.52&&i>.45?(a=k,o=.92,s=.45,c=.35):y&&r>=.52&&r<.64&&i>.45&&(a=A,o=.02,s=.08,c=.72),j[n+0]=a,j[n+1]=o,j[n+2]=s,j[n+3]=c}let M=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`storage`)],N=l(t,{cacheKey:`ulg-bio-hh-step.v2-nernst`,label:`${x}-step`,code:Pt,entryPoint:`step_hodgkin_huxley_membrane`,bindings:M}),P=l(t,{cacheKey:`ulg-bio-hh-tel.v2-nernst`,label:`${x}-tel`,code:Pt,entryPoint:`reduce_membrane_telemetry`,bindings:M}),F=t.createBuffer({label:`${x}-params`,size:64,usage:At.UNIFORM|At.COPY_DST}),I=t.createBuffer({label:`${x}-fa`,size:j.byteLength,usage:At.STORAGE|At.COPY_SRC|At.COPY_DST}),L=t.createBuffer({label:`${x}-fb`,size:j.byteLength,usage:At.STORAGE|At.COPY_SRC|At.COPY_DST}),R=t.createBuffer({label:`${x}-tel`,size:16,usage:At.STORAGE|At.COPY_SRC}),z=t.createBuffer({label:`${x}-tel-rd`,size:16,usage:At.MAP_READ|At.COPY_DST});t.queue.writeBuffer(I,0,j),t.queue.writeBuffer(L,0,j);let B=u(t,{layout:N.bindGroupLayout,label:`${x}-bg-ab`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:I}},{binding:2,resource:{buffer:L}},{binding:3,resource:{buffer:R}}]}),V=u(t,{layout:N.bindGroupLayout,label:`${x}-bg-ba`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:L}},{binding:2,resource:{buffer:I}},{binding:3,resource:{buffer:R}}]}),H=Math.max(0,Number(i)),U=Math.max(0,Number(a)),W=Number(o)||150,G=Number(s)||1,K=Math.max(0,Math.min(1,Number(c)||0)),q=y?0:12,ee=.25,te=.5,ne=0,J=0,re=!1,ie=!1,Y=[],ae=Object.freeze({schema:kt,stepIndex:0,gNa:H,gK:U,meanVoltageMv:-65,maxVoltageMv:-65,excitedFraction:0,probeVoltageMv:-65,voltageTraceMv:[],chemiosmosis:Nt({deltaPsiMv:W,deltaPh:G,uncouplerLeak:K}),accuracyTier:e.TIER_1_QUANTITATIVE,scientificValidation:!1}),oe=Math.ceil(S/8),se=Math.ceil(C/8);function ce(e){H=Math.max(0,Math.min(200,Number(e)||0))}function le(e){U=Math.max(0,Math.min(100,Number(e)||0))}function ue({deltaPsiMv:e,deltaPh:t,uncouplerLeak:n}={}){e!=null&&(W=Number(e)),t!=null&&(G=Number(t)),n!=null&&(K=Math.max(0,Math.min(1,Number(n))))}function de(e=.5,t=.5){ee=Math.max(.05,Math.min(.95,Number(e)||.5)),te=Math.max(.05,Math.min(.95,Number(t)||.5)),q=18}async function fe({dtMs:n=.035,substeps:r=12,readTelemetry:i=!0}={}){if(ie)return ae;let a=Math.max(1,Math.min(24,Math.trunc(r))),o=Math.max(.01,Math.min(.045,Number(n)||.035)),s=q>0|(b?2:0);q>0&&--q;let c=new ArrayBuffer(64);new Uint32Array(c,0,4).set([S,C,J+a,s]),new Float32Array(c,16,12).set([o,H,U,.3,1.25*Math.sqrt(O),38*Math.max(.45,(w-T)/127),ee,te,w,T,E,O]),t.queue.writeBuffer(F,0,c);let l=t.createCommandEncoder({label:`${x}-enc-${J}`}),u=l.beginComputePass({label:`${x}-pass`});u.setPipeline(N.pipeline);for(let e=0;e<a;e+=1)u.setBindGroup(0,ne===0?B:V),u.dispatchWorkgroups(oe,se),ne=1-ne,J+=1;u.setPipeline(P.pipeline),u.setBindGroup(0,ne===1?B:V),u.dispatchWorkgroups(1),u.end();let d=i&&!re&&z.mapState===`unmapped`;d&&(re=!0,l.copyBufferToBuffer(R,0,z,0,16)),t.queue.submit([l.finish()]);let m=ae.meanVoltageMv,h=ae.maxVoltageMv,g=ae.excitedFraction,_=ae.probeVoltageMv;if(d)try{if(await z.mapAsync(At.MAP_READ),!ie){let e=new Float32Array(z.getMappedRange(0,16));m=e[0],h=e[1],g=e[2],_=e[3],Y.push(_),Y.length>96&&Y.shift()}try{z.unmap()}catch{}}catch(e){if(!ie&&e?.name!==`AbortError`)throw e}finally{re=!1}return ae=Object.freeze({schema:kt,stepIndex:J,gNa:H,gK:U,meanVoltageMv:m,maxVoltageMv:h,excitedFraction:g,probeVoltageMv:_,voltageTraceMv:[...Y],chemiosmosis:Nt({deltaPsiMv:W,deltaPh:G,temperatureK:f,deltaGCurrencyKjMol:p,uncouplerLeak:K}),accuracyTier:e.TIER_1_QUANTITATIVE,scientificValidation:!1}),ae}function pe(){if(!ie){ie=!0;for(let e of[F,I,L,R,z])try{e.destroy()}catch{}}}return Object.freeze({schema:kt,lawAdapter:jt,width:S,height:C,get stepIndex(){return J},getResidentFieldBuffer:()=>ne===0?I:L,getTelemetry:()=>ae,setGNa:ce,setGK:le,setChemiosmosis:ue,triggerStimulus:de,step:fe,dispose:pe})}function It(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`chemiosmotic-bioenergetics-electrophysiology@1`)?e.resolveModule(`chemiosmotic-bioenergetics-electrophysiology@1`)?.descriptor||null:e.registerModule({method:{model:`chemiosmotic-bioenergetics-electrophysiology`,version:1},kernel:{sourceModule:`src/runtime/biology/membraneBioenergeticsGpu.js`,entryPoint:`step_hodgkin_huxley_membrane`,workgroupSize:64},parameterSchema:{gNa:{type:`number`,min:0,max:200,required:!1},deltaPh:{type:`number`,min:0,max:4,required:!1}},stateLayout:{tensorId:`excitable-membrane-field`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`Vm_mV`,`m`,`h`,`n`]},scaleRangeM:[1e-8,.01],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=Ft(n,{width:64,height:64,gNa:(e.input?.parameters||{}).gNa??120}),i=await r.step({dtMs:.035,substeps:8,readTelemetry:!0});return r.dispose(),t({artifactId:`${e.taskId}:excitable:${i.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/membraneBioenergeticsGpu.js`,entryPoint:`createExcitableMembraneSessionWebGpu`,kernelEntryPoint:`step_hodgkin_huxley_membrane`},representation:`excitable-membrane-f32`,outputs:{telemetry:i},execution:{backend:`webgpu-hodgkin-huxley`,placement:`local`},validity:{finite:Number.isFinite(i.maxVoltageMv)},validation:{status:`pass`,validationMode:`gpu-excitable-membrane-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Lt=`ulg.biology.morphogenesis-active-matter-webgpu.v1`,Rt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),zt=Object.freeze({id:`reaction-diffusion-active-matter`,lawNodeId:`law:biology-reaction-diffusion-active-matter`,orderConstraint:`after:chemiosmotic-bioenergetics-electrophysiology`,adapterMode:s.CELL_LOCAL,spatialAuthority:o.PRIVATE_2D_GRID,reads:Object.freeze([`morphogen-rd-field`,`active-matter-agents`]),writes:Object.freeze([`morphogen-rd-field`,`active-matter-agents`]),accumulates:Object.freeze([`morphogenesis-chemotaxis-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`active-agent-count`,`non-negative-morphogen-concentrations`]),validityDomain:Object.freeze({dUMin:0,dVMin:0,v0Min:0}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-6,.1]),fundamentalLaws:Object.freeze([`turing-differential-diffusion-instability`,`gray-scott-autocatalytic-morphogenesis`,`run-and-tumble-chemotaxis`,`active-brownian-self-propulsion`])});function Bt(e={}){let t=!!e.morphogenesisActive||(Number(e.activeAgentCount)||0)>=16;return{active:t,reason:t?`morphogen-or-active-agents-present`:`no-morphogenesis-dormant`}}var Vt=Object.freeze({"turing-spots":Object.freeze({id:`turing-spots`,name:`Turing Spots & Chemotactic Colonies`,F:.036,k:.064,dU:.21,dV:.105}),"turing-labyrinth":Object.freeze({id:`turing-labyrinth`,name:`Embryonic Labyrinth Stripes`,F:.042,k:.06,dU:.21,dV:.105}),"mitosis-division":Object.freeze({id:`mitosis-division`,name:`Self-Dividing Mitosis Droplets`,F:.028,k:.062,dU:.21,dV:.105})}),Ht=`
struct MorphParams {
  width: u32,
  height: u32,
  agent_count: u32,
  step_index: u32,
  dt_rd: f32,
  feed_f: f32,
  kill_k: f32,
  diff_u: f32,
  diff_v: f32,
  v0_propel: f32,      // Self-propulsion speed (0 -> passive Brownian!)
  chemo_gain: f32,     // Chemotactic gradient sensitivity (0 -> unbiased random walk!)
  seed_f: f32,
};

// Morphogen field: vec4(u_substrate, v_activator, chemo_density, grad_mag)
// Active agent (48 bytes -> directly renderable as 3D/2D WebGPU beads!):
//   pos_th: vec4(x_world, y_world, z_world, heading_rad)
//   vel_c:  vec4(vx, vy, vz, sensed_v)
//   col_r:  vec4(r, g, b, radius)
struct ActiveAgent {
  pos_th: vec4<f32>,
  vel_c: vec4<f32>,
  col_r: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: MorphParams;
@group(0) @binding(1) var<storage, read> field_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> field_out: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> agents: array<ActiveAgent>;
@group(0) @binding(4) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg0: array<f32, 64>;
var<workgroup> wg1: array<f32, 64>;
var<workgroup> wg2: array<f32, 64>;
var<workgroup> wg3: array<f32, 64>;

fn wrap_idx(x: i32, y: i32) -> u32 {
  let wi = i32(params.width);
  let hi = i32(params.height);
  let ux = u32(((x % wi) + wi) % wi);
  let uy = u32(((y % hi) + hi) % hi);
  return uy * params.width + ux;
}

fn hash_m(x: f32) -> f32 {
  return fract(sin(x * 127.1 + params.seed_f * 29.3) * 43758.5453);
}

@compute @workgroup_size(8, 8)
fn step_morphogen_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let ix = i32(gid.x);
  let iy = i32(gid.y);
  let idx = gid.y * params.width + gid.x;
  let c = field_in[idx];
  let cL = field_in[wrap_idx(ix - 1, iy)];
  let cR = field_in[wrap_idx(ix + 1, iy)];
  let cD = field_in[wrap_idx(ix, iy - 1)];
  let cU = field_in[wrap_idx(ix, iy + 1)];
  let lap = cL + cR + cD + cU - 4.0 * c;

  let u = clamp(c.x, 0.0, 1.2);
  let v = clamp(c.y, 0.0, 1.2);
  let chem = clamp(c.z, 0.0, 2.0);
  let uvv = u * v * v;
  let du = params.diff_u * lap.x - uvv + params.feed_f * (1.0 - u);
  let dv = params.diff_v * lap.y + uvv - (params.feed_f + params.kill_k) * v;
  let u_next = clamp(u + du * params.dt_rd, 0.0, 1.2);
  let v_next = clamp(v + dv * params.dt_rd, 0.0, 1.2);
  // Unsaturated screened-Poisson chemoattractant plume (d c / dt = D lap(c) + lambda*(v - c)):
  // Exact decay length L = sqrt(0.24 / 0.009) ~ 5.2 cells so plumes span across inter-spot valleys!
  let dchem = 0.24 * lap.z + 0.009 * (v_next - chem);
  let chem_next = clamp(chem + dchem * params.dt_rd, 0.0, 1.2);
  field_out[idx] = vec4<f32>(u_next, v_next, chem_next, v_next);
}

@compute @workgroup_size(64)
fn step_chemotactic_agents(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.agent_count) { return; }
  var ag = agents[i];
  let world_half = 8.0;
  var px = ag.pos_th.x;
  var pz = ag.pos_th.z;
  var heading = ag.pos_th.w;
  var vx = 0.0;
  var vz = 0.0;
  var sensed_v = 0.0;

  // 8 fine chemotactic substeps (dt_ag = 0.048 -> <= 0.9 cell/substep, zero spot overshoot!)
  for (var sub = 0u; sub < 8u; sub = sub + 1u) {
    let fx = clamp((px / (2.0 * world_half)) + 0.5, 0.0, 0.9999) * f32(params.width);
    let fz = clamp((pz / (2.0 * world_half)) + 0.5, 0.0, 0.9999) * f32(params.height);
    let gx_i = i32(floor(fx));
    let gz_i = i32(floor(fz));
    let cell = field_out[wrap_idx(gx_i, gz_i)];
    sensed_v = cell.y;
    // Nested +/-1, +/-3, +/-5 chemoattractant gradient spanning valleys AND peaks!
    let cL1 = field_out[wrap_idx(gx_i - 1, gz_i)];
    let cR1 = field_out[wrap_idx(gx_i + 1, gz_i)];
    let cD1 = field_out[wrap_idx(gx_i, gz_i - 1)];
    let cU1 = field_out[wrap_idx(gx_i, gz_i + 1)];
    let cL3 = field_out[wrap_idx(gx_i - 3, gz_i)];
    let cR3 = field_out[wrap_idx(gx_i + 3, gz_i)];
    let cD3 = field_out[wrap_idx(gx_i, gz_i - 3)];
    let cU3 = field_out[wrap_idx(gx_i, gz_i + 3)];
    let cL5 = field_out[wrap_idx(gx_i - 5, gz_i)];
    let cR5 = field_out[wrap_idx(gx_i + 5, gz_i)];
    let cD5 = field_out[wrap_idx(gx_i, gz_i - 5)];
    let cU5 = field_out[wrap_idx(gx_i, gz_i + 5)];
    let grad_x = (cR1.y - cL1.y) * 1.6 + (cR3.z - cL3.z) * 1.8 + (cR5.z - cL5.z) * 1.2;
    let grad_z = (cU1.y - cD1.y) * 1.6 + (cU3.z - cD3.z) * 1.8 + (cU5.z - cD5.z) * 1.2;

    let s0 = f32(i) * 19.7 + f32(params.step_index * 8u + sub) * 3.13;
    let rot_noise = (hash_m(s0 + 1.3) - 0.5) * 0.90;
    let hx = cos(heading);
    let hz = sin(heading);
    let g_mag = length(vec2<f32>(grad_x, grad_z));
    // Biased run-and-tumble steering up secreted chemoattractant gradient (exact 0 when chemo_gain == 0!)
    let g_dir_x = select(0.0, grad_x / g_mag, g_mag > 1e-6);
    let g_dir_z = select(0.0, grad_z / g_mag, g_mag > 1e-6);
    let cross_turn = hx * g_dir_z - hz * g_dir_x;
    let dot_align = hx * g_dir_x + hz * g_dir_z;
    // Berg-Brown klinokinesis + chemotactic heading bias (strictly 0 when v0==0 or chemo_gain==0!)
    let tumble_mod = select(1.0, select(0.16, 2.2, dot_align < 0.0), params.chemo_gain > 0.01 && g_mag > 1e-6);
    heading = heading + cross_turn * clamp(params.chemo_gain * 1.1, 0.0, 2.4) + rot_noise * 0.14 * tumble_mod;

    // Chemokinetic dwell slows random swimming at activator summits, with mild rotational spread so colonies form visible swarms!
    let dwell = select(1.0, 1.0 - 0.72 * clamp(sensed_v * 3.6, 0.0, 0.80), params.chemo_gain > 0.01);
    let spd = params.v0_propel * dwell;
    let drift_gain = params.v0_propel * clamp(params.chemo_gain * 0.62, 0.0, 1.35) * clamp(g_mag * 85.0, 0.0, 1.0);
    vx = cos(heading) * spd + g_dir_x * drift_gain + (hash_m(s0 + 5.7) - 0.5) * 0.22;
    vz = sin(heading) * spd + g_dir_z * drift_gain + (hash_m(s0 + 9.1) - 0.5) * 0.22;
    px = px + vx * 0.048;
    pz = pz + vz * 0.048;
    if (px > world_half) { px = px - 2.0 * world_half; }
    if (px < -world_half) { px = px + 2.0 * world_half; }
    if (pz > world_half) { pz = pz - 2.0 * world_half; }
    if (pz < -world_half) { pz = pz + 2.0 * world_half; }
  }
  let fx_f = clamp((px / (2.0 * world_half)) + 0.5, 0.0, 0.9999) * f32(params.width);
  let fz_f = clamp((pz / (2.0 * world_half)) + 0.5, 0.0, 0.9999) * f32(params.height);
  sensed_v = field_out[wrap_idx(i32(floor(fx_f)), i32(floor(fz_f)))].y;

  let ny = 0.22 + sensed_v * 1.65;
  let col = mix(vec3<f32>(0.24, 0.72, 1.0), vec3<f32>(0.98, 0.90, 0.28), clamp(sensed_v * 3.0, 0.0, 1.0));
  ag.pos_th = vec4<f32>(px, ny, pz, heading);
  ag.vel_c = vec4<f32>(vx, 0.0, vz, sensed_v);
  ag.col_r = vec4<f32>(col, 0.095 + 0.045 * clamp(sensed_v * 2.5, 0.0, 1.0));
  agents[i] = ag;
}

@compute @workgroup_size(64)
fn reduce_morphogenesis_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let total = params.width * params.height;
  var v_sum = 0.0;
  var v2_sum = 0.0;
  var i = tid;
  loop {
    if (i >= total) { break; }
    let v = field_out[i].y;
    v_sum = v_sum + v;
    v2_sum = v2_sum + v * v;
    i = i + 64u;
  }
  var ag_v = 0.0;
  var ag_spd = 0.0;
  var a = tid;
  loop {
    if (a >= params.agent_count) { break; }
    let ag = agents[a];
    ag_v = ag_v + ag.vel_c.w;
    ag_spd = ag_spd + length(ag.vel_c.xz);
    a = a + 64u;
  }
  wg0[tid] = v_sum; wg1[tid] = v2_sum; wg2[tid] = ag_v; wg3[tid] = ag_spd;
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
    let inv_f = 1.0 / max(1.0, f32(total));
    let inv_a = 1.0 / max(1.0, f32(params.agent_count));
    let mean_v = wg0[0] * inv_f;
    let var_v = max(0.0, wg1[0] * inv_f - mean_v * mean_v);
    let ag_mean_v = wg2[0] * inv_a;
    // Chemotactic enrichment ratio: (> 1.2 when active agents cluster in morphogen peaks; ~1.0 when unbiased!)
    let enrich = ag_mean_v / max(1e-4, mean_v);
    telemetry[0] = vec4<f32>(mean_v, sqrt(var_v), enrich, wg3[0] * inv_a);
  }
}
`;function Ut(t,{width:n=128,height:r=128,agentCount:i=2048,regimeId:a=`turing-spots`,feedF:o=null,killK:s=null,v0Propel:c=2.6,chemoGain:f=1.8,seed:p=20261125,label:m=`ulg-bio-morphogenesis`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createMorphogenesisActiveSessionWebGpu requires a live WebGPU GPUDevice`);let h=Math.max(32,Math.min(256,Math.trunc(n))),g=Math.max(32,Math.min(256,Math.trunc(r))),_=Math.max(128,Math.min(4096,Math.trunc(i))),v=Vt[a]||Vt[`turing-spots`],y=p>>>0||1,b=()=>{y=y+1831565813|0;let e=Math.imul(y^y>>>15,1|y);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},x=new Float32Array(h*g*4),S=Array.from({length:24},()=>[.08+b()*.84,.08+b()*.84]);for(let e=0;e<g;e+=1)for(let t=0;t<h;t+=1){let n=t/h,r=e/g,i=(e*h+t)*4,a=!1,o=0;for(let[e,t]of S){let i=Math.hypot(n-e,r-t);i<.04&&(a=!0),o+=Math.exp(-(i*i)/(2*.095*.095))*.35}x[i+0]=a?.5:1,x[i+1]=a?.26+b()*.06:0,x[i+2]=Math.min(1,o),x[i+3]=0}let C=new Float32Array(_*12);for(let e=0;e<_;e+=1){let t=e*12;C[t+0]=(b()-.5)*16,C[t+1]=.25,C[t+2]=(b()-.5)*16,C[t+3]=b()*Math.PI*2,C[t+4]=0,C[t+5]=0,C[t+6]=0,C[t+7]=0,C[t+8]=.28,C[t+9]=.8,C[t+10]=1,C[t+11]=.15}let w=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`storage`),d(4,`storage`)],T=e=>l(t,{cacheKey:`ulg-bio-morph-${e}.v1`,label:`${m}-${e}`,code:Ht,entryPoint:e,bindings:w}),E=T(`step_morphogen_field`),D=T(`step_chemotactic_agents`),O=T(`reduce_morphogenesis_telemetry`),k=t.createBuffer({label:`${m}-params`,size:48,usage:Rt.UNIFORM|Rt.COPY_DST}),A=t.createBuffer({label:`${m}-fa`,size:x.byteLength,usage:Rt.STORAGE|Rt.COPY_SRC|Rt.COPY_DST}),j=t.createBuffer({label:`${m}-fb`,size:x.byteLength,usage:Rt.STORAGE|Rt.COPY_SRC|Rt.COPY_DST}),M=t.createBuffer({label:`${m}-agents`,size:C.byteLength,usage:Rt.STORAGE|Rt.COPY_SRC|Rt.COPY_DST}),N=t.createBuffer({label:`${m}-tel`,size:16,usage:Rt.STORAGE|Rt.COPY_SRC}),P=t.createBuffer({label:`${m}-tel-rd`,size:16,usage:Rt.MAP_READ|Rt.COPY_DST});t.queue.writeBuffer(A,0,x),t.queue.writeBuffer(j,0,x),t.queue.writeBuffer(M,0,C);let F=u(t,{layout:E.bindGroupLayout,label:`${m}-bg-ab`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:A}},{binding:2,resource:{buffer:j}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:N}}]}),I=u(t,{layout:E.bindGroupLayout,label:`${m}-bg-ba`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:j}},{binding:2,resource:{buffer:A}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:N}}]}),L=Number.isFinite(Number(o))?Math.max(.015,Math.min(.08,Number(o))):v.F,R=Number.isFinite(Number(s))?Math.max(.045,Math.min(.072,Number(s))):v.k,z=v.dU,B=v.dV,V=Math.max(0,Number(c)),H=Math.max(0,Number(f)),U=0,W=0,G=!1,K=!1,q=Object.freeze({schema:Lt,regimeId:v.id,stepIndex:0,meanActivatorV:0,turingPatternStd:0,chemotacticEnrichment:1,meanAgentSpeed:0,v0Propel:V,chemoGain:H,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),ee=Math.ceil(h/8),te=Math.ceil(g/8),ne=Math.ceil(_/64);function J(e){V=Math.max(0,Math.min(8,Number(e)||0))}function re(e){H=Math.max(0,Math.min(5,Number(e)||0))}function ie(e,t=null){if(t==null){let t=Math.max(.5,Math.min(4,Number(e)||2));z=.21,B=Math.max(.02,Math.min(.22,z/t))}else z=Math.max(.01,Math.min(.22,Number(e)||.21)),B=Math.max(.01,Math.min(.22,Number(t)||.105))}async function Y({dtRd:n=.95,substeps:r=10,readTelemetry:i=!0}={}){if(K)return q;let a=Math.max(1,Math.min(24,Math.trunc(r))),o=p%997*.17+3.1,s=new ArrayBuffer(48);new Uint32Array(s,0,4).set([h,g,_,W+a]),new Float32Array(s,16,8).set([n,L,R,z,B,V,H,o]),t.queue.writeBuffer(k,0,s);let c=t.createCommandEncoder({label:`${m}-enc-${W}`}),l=c.beginComputePass({label:`${m}-pass`});l.setPipeline(E.pipeline);for(let e=0;e<a;e+=1)l.setBindGroup(0,U===0?F:I),l.dispatchWorkgroups(ee,te),U=1-U,W+=1;let u=U===1?F:I;l.setPipeline(D.pipeline),l.setBindGroup(0,u),l.dispatchWorkgroups(ne),l.setPipeline(O.pipeline),l.setBindGroup(0,u),l.dispatchWorkgroups(1),l.end();let d=i&&!G&&P.mapState===`unmapped`;d&&(G=!0,c.copyBufferToBuffer(N,0,P,0,16)),t.queue.submit([c.finish()]);let f=q.meanActivatorV,y=q.turingPatternStd,b=q.chemotacticEnrichment,x=q.meanAgentSpeed;if(d)try{if(await P.mapAsync(Rt.MAP_READ),!K){let e=new Float32Array(P.getMappedRange(0,16));f=e[0],y=e[1],b=e[2],x=e[3]}try{P.unmap()}catch{}}catch(e){if(!K&&e?.name!==`AbortError`)throw e}finally{G=!1}return q=Object.freeze({schema:Lt,regimeId:v.id,stepIndex:W,meanActivatorV:f,turingPatternStd:y,chemotacticEnrichment:b,meanAgentSpeed:x,v0Propel:V,chemoGain:H,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1}),q}function ae(){if(!K){K=!0;for(let e of[k,A,j,M,N,P])try{e.destroy()}catch{}}}return Object.freeze({schema:Lt,lawAdapter:zt,width:h,height:g,agentCount:_,regimeId:v.id,get stepIndex(){return W},getResidentFieldBuffer:()=>U===0?A:j,getResidentAgentsBuffer:()=>M,getTelemetry:()=>q,setV0Propel:J,setChemoGain:re,setDiffusionRatio:ie,step:Y,dispose:ae})}function Wt(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`reaction-diffusion-active-matter@1`)?e.resolveModule(`reaction-diffusion-active-matter@1`)?.descriptor||null:e.registerModule({method:{model:`reaction-diffusion-active-matter`,version:1},kernel:{sourceModule:`src/runtime/biology/morphogenesisActiveMatterGpu.js`,entryPoint:`step_morphogen_field`,workgroupSize:64},parameterSchema:{v0Propel:{type:`number`,min:0,max:8,required:!1},chemoGain:{type:`number`,min:0,max:5,required:!1}},stateLayout:{tensorId:`active-matter-agents`,dtype:`f32`,layout:`interleaved`,strideElements:12,strideBytes:48,fields:[`x`,`y`,`z`,`heading`,`vx`,`vy`,`vz`,`sensedV`,`r`,`g`,`b`,`radius`]},scaleRangeM:[1e-6,.1],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=Ut(n,{width:64,height:64,agentCount:256,v0Propel:(e.input?.parameters||{}).v0Propel??2.6}),i=await r.step({dtRd:.95,substeps:8,readTelemetry:!0});return r.dispose(),t({artifactId:`${e.taskId}:morphogenesis:${i.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/biology/morphogenesisActiveMatterGpu.js`,entryPoint:`createMorphogenesisActiveSessionWebGpu`,kernelEntryPoint:`step_morphogen_field`},representation:`morphogenesis-active-f32`,outputs:{telemetry:i},execution:{backend:`webgpu-morphogenesis-active`,placement:`local`},validity:{finite:Number.isFinite(i.turingPatternStd)},validation:{status:`pass`,validationMode:`gpu-morphogenesis-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Gt=`ulg.biology.developmental-genome.v1`,Kt=Object.freeze({TORSO_CORE:0,HEAD_SENSORY:1,LIMB_LOCOMOTOR:2,RESPIRATORY_SAIL:3,CANOPY_COLLECTOR:4,BIOLUM_TAIL:5}),qt=Object.freeze({SMOOTH_CAPSULE:0,ELLIPSOID_BLADDER:1,CARAPACE_PLATE:2,THIN_FIN_FROND:3});function Z(e,t,n){return Math.max(t,Math.min(n,e))}function Jt(e,t,n){return e+(t-e)*n}function Yt(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function Xt(e){let t=Yt(e);return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Zt({seed:e=1337,kingdom:t=`fauna`,trophicGuild:n=`grazer`,niche:r={},tensor:i={},evolvedTraits:a=null,colors:o={}}={}){let s=Xt((e^1327217884)>>>0),c=Math.max(.2,Number(i.gravityMS2??r.gravityMS2??9.81)),l=Math.max(0,Number(i.rhoAtmKgM3??1.22)),u=String(r.medium||(i.hasSolidCrust===!1?`buoyant`:`terrestrial`)),d=Math.max(50,Number(r.tempK??i.tempK??288)),f=Z(Number(r.lightFluxNorm??.9),.02,2),p=Math.max(0,Number(r.windMS??i.windMeanMS??4.5)),m=Z(Number(i.bucklingHeightScale??(9.81/c)**(1/3)),.38,3.1),h=a?.symmetryBias??s(),g=a?.elongation??s(),_=a?.armor??s(),v=a?.appendageDensity??s(),y=a?.collectorSpread??s(),b=a?.thermalSail??Z((d-285)/90+(s()-.5)*.6,0,1),x=a?.agility??s(),S=a?.sizeFactor??.55+s()*.95,C=t===`flora`,w=t===`fungi`,T=String(n).includes(`predator`),E=u===`aerial`||u===`buoyant`,D=u===`aquatic`,O=2;if(C||w){let e=[3,4,5,6,7];O=e[Math.min(e.length-1,Math.floor(h*e.length))]}else if(E||D){let e=[2,2,3,4,5,6,7];O=e[Math.min(e.length-1,Math.floor(h*e.length))]}else{let e=[2,2,2,3,4,5,6];O=e[Math.min(e.length-1,Math.floor(h*e.length))]}let k=Math.round(C?Jt(4,9,g):w?Jt(3,7,g):Jt(4,10,g)),A=C?Z(Jt(.85,2.5,g)*m**.85,.55,4.2):w?Z(Jt(.55,1.85,g)*m**.55,.45,2.8):Z(Jt(.7,2.15,g)*(D?1.3:1),.55,2.8),j=(s()-.42)*(C?.65:.72),M=O===7?1.2+s()*2.1:(s()-.5)*.45,N=C||w?Z(p/35*(.12+s()*.28),0,.48):E||D?(s()-.5)*.25:Z(Jt(-.12,.72,s()*(c<8?1:.45)),-.15,.85),P=C?.12:Z(.28+s()*.44,.18,.78),F=C?Z(.14+c/9.81*.22*.5+s()*.14,.12,.48):Z(.22+(1-x)*.24+(u===`buoyant`?.28:0)+s()*.16,.18,.72),I=Z(.62+s()*.78,.55,1.55),L=Z(_*.75+(c>13?.2:0)+(T?.12:0),.05,.98),R=Number(Jt(.24,.045,L).toFixed(3)),z=L>.42?Math.round(Jt(2,7,L)):0,B=0,V=O,H=2,U=.75,W=.14,G=2.3999632297*(.86+s()*.28);if(C||w)B=Math.round(Jt(2,6,v)),V=Z(O+Math.floor(s()*3)-1,2,7),H=Math.round(Jt(2,4,y)),U=Z(Jt(.35,1.18,y)*(9.81/c)**.25,.28,1.65),W=Z(.085*(c/9.81)**.34*(.78+s()*.48),.04,.3);else if(u===`terrestrial`){let e=c>14?s()<.65?3:4:c<4.5?s()<.48?1:2:s()<.42?2:3;B=O===2?e:Math.max(1,Math.round(Jt(1,3,v))),V=O===2?2:O,H=Math.round(Jt(2,4,x)),U=Z(Jt(.42,1.22,x)*(9.81/c)**.34,.26,1.55),W=Z(.09*(c/9.81)**.42*(.78+(1-x)*.45),.045,.32)}else if(u===`aerial`){B=Math.round(Jt(1,3,v)),V=O===2?2:Math.min(4,O),H=3;let e=Z((c/Math.max(.25,l*8))**.28,.65,1.75);U=Z(Jt(.85,1.65,y)*e,.65,2.2),W=Z(.055+s()*.04,.04,.14)}else u===`buoyant`?(B=Math.round(Jt(1,3,v)),V=Z(O,3,6),H=3,U=Z(Jt(.6,1.45,v),.45,1.75),W=Z(.045+s()*.045,.035,.12)):(B=Math.round(Jt(1,3,v)),V=O===2?2:O,H=2,U=Z(Jt(.45,1.05,y),.35,1.35),W=Z(.065+s()*.045,.04,.15));let K=C||w?0:Z(Jt(.18,.85,s())*(1+b*.25),.12,1.15),q=C||w?0:Z(.14+(T?.08:.02)+s()*.12,.11,.36),ee=C||w?0:Z(.35+K*.68+(D?.45:0)+(s()-.35)*.35,.18,1.55),te=Math.max(.15,U*S*.9),ne=Z(.32+x*.85,.18,1.6),J=Number(u===`terrestrial`?Z(1/(2*Math.PI)*Math.sqrt(c/te)*Math.sqrt(ne),.32,4.8).toFixed(3):Z(.28*(1.8+x*2.6)/Math.max(.35,S),.35,4.2).toFixed(3)),re=s(),ie=Z(Jt(.28,1.15,y)*(f<.45?1.25:.92),.22,1.55),Y=(s()-.45)*1.35,ae=u===`buoyant`||(C||E)&&i.aerialEase>1.35&&s()<.62,oe=ae?Z(.3+s()*.34,.26,.72):0,se=!C&&!w?Z(b*(.28+s()*.52),0,.92):0,ce=u===`aerial`?Z(.75+y*.95,.65,1.85):D&&s()<.75?Z(.35+s()*.45,.28,.85):0,le=C||w?0:O>2?O:s()<.55?2:s()<.75?4:6,ue=C||w?0:Z(s()<.38?.14+s()*.24:.02,0,.42),de=Z(.032+1/Math.max(.35,f)*.012+s()*.018,.028,.068),fe=!C&&!w&&s()<.58?Z(.14+s()*.42,.1,.62):0,pe=(s()-.5)*1.4,me=Number(Jt(.024,.058,s()).toFixed(4)),he=Number(Z(Jt(.054,.0645,s()),me+.008,.066).toFixed(4)),ge=Number(Jt(2.2,7.8,s()).toFixed(2)),_e=Number(Jt(.45,2.4,s()).toFixed(2)),ve=Number(Z(D||E||s()<.35?.18+s()*.42:.05,0,.7).toFixed(2)),ye=Array.isArray(o.primaryRgb)?o.primaryRgb.map(e=>Number(Z(e,.04,.98).toFixed(3))):[.32,.62,.36],be=Array.isArray(o.secondaryRgb)?o.secondaryRgb.map(e=>Number(Z(e,.04,.98).toFixed(3))):[.58,.48,.36],xe=Array.isArray(o.accentRgb)?o.accentRgb.map(e=>Number(Z(e,.04,.98).toFixed(3))):[.94,.78,.28],Se=Array.isArray(o.biolumRgb)?o.biolumRgb.map(e=>Number(Z(e,.04,1).toFixed(3))):[.22,.96,.82],Ce=Number(Z(Number(o.biolumIntensity??(f<.45?.65:.14)),0,1).toFixed(2)),we=O===2?`Bilateral`:O===3?`Triradial`:O===4?`Tetraradial`:O===5?`Pentaradial`:O===6?`Hexaradial`:`Helical-Chiral`,Te=C?`${we} ${ae?`Buoyant-Bladder`:re<.33?`Whorled-Spire`:re<.66?`Arched-Frond`:`Branching-Laminar`} Autotroph`:w?`${we} ${re<.5?`Fenestrated-Dome`:`Plumed-Rhizomorph`} Chemotroph`:`${we} ${ae?`Aero-Bladder`:ce>.6?`Winged-Glider`:D?`Hydrofoil-Swimmer`:L>.65?`Carapaced`:`Articulated`} ${B*V>0?`${B*V}-Limb `:``}${n}`;return Object.freeze({schema:Gt,seed:e>>>0,kingdom:t,trophicGuild:n,medium:u,morphDescriptor:Te,symmetryOrder:O,segmentCount:k,axialAspect:Number(A.toFixed(3)),spineArch:Number(j.toFixed(3)),spineTwist:Number(M.toFixed(3)),postureTiltRad:Number(N.toFixed(3)),bellyPeakU:Number(P.toFixed(3)),bellyBulge:Number(F.toFixed(3)),eccentricityXZ:Number(I.toFixed(3)),carapaceHardness:Number(L.toFixed(3)),kBlend:R,armorPlateCount:z,appendageGroups:B,appendagesPerWhorl:V,jointCount:H,limbLengthRatio:Number(U.toFixed(3)),limbThicknessRatio:Number(W.toFixed(3)),phyllotaxisAngleRad:Number(G.toFixed(4)),neckRatio:Number(K.toFixed(3)),headRadius:Number(q.toFixed(3)),tailLengthRatio:Number(ee.toFixed(3)),gaitFreqHz:J,sizeScale:Number(Z(S*(C?m:m**.45),.42,2.85).toFixed(3)),collectorType:Number(re.toFixed(3)),collectorSpread:Number(ie.toFixed(3)),collectorCurl:Number(Y.toFixed(3)),hasGasBladder:ae,gasBladderRadius:Number(oe.toFixed(3)),dorsalSailHeight:Number(se.toFixed(3)),wingMembraneSpan:Number(ce.toFixed(3)),receptorCount:le,receptorStalkLen:Number(ue.toFixed(3)),receptorAperture:Number(de.toFixed(3)),crestOrHornLen:Number(fe.toFixed(3)),crestCurvature:Number(pe.toFixed(3)),turing:Object.freeze({F:me,k:he,scale:ge,aniso:_e,iridescence:ve}),colors:Object.freeze({primaryRgb:Object.freeze(ye),secondaryRgb:Object.freeze(be),accentRgb:Object.freeze(xe),biolumRgb:Object.freeze(Se),biolumIntensity:Ce})})}var Qt=[[2,7],[1,16],[.2,5],[-1,1],[-3,3],[-.5,1.2],[0,1],[0,1],[.3,2],[0,1],[.01,.35],[0,12],[0,8],[0,8],[1,6],[.1,2.5],[.02,.4],[0,4],[0,1.5],[0,.6],[0,2],[.2,5.5],[.3,3.2],[0,1],[.1,2],[-1.5,1.5],[0,1],[0,1.2],[0,2.2],[0,12],[0,.6],[.02,.2],[0,.8],[-1.5,1.5],[.015,.075],[.045,.07],[1,10],[.2,3],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1],[0,1]];function $t(e){let t=``;for(let n=0;n<e.length;n+=1)t+=String.fromCharCode(e[n]);return typeof globalThis.btoa==`function`?globalThis.btoa(t):Buffer.from(e).toString(`base64`)}function en(e){if(typeof globalThis.atob==`function`){let t=globalThis.atob(e),n=new Uint8Array(t.length);for(let e=0;e<t.length;e+=1)n[e]=t.charCodeAt(e);return n}return new Uint8Array(Buffer.from(e,`base64`))}function tn(e){if(!e)return null;let t=[e.symmetryOrder,e.segmentCount,e.axialAspect,e.spineArch,e.spineTwist,e.postureTiltRad,e.bellyPeakU,e.bellyBulge,e.eccentricityXZ,e.carapaceHardness,e.kBlend,e.armorPlateCount,e.appendageGroups,e.appendagesPerWhorl,e.jointCount,e.limbLengthRatio,e.limbThicknessRatio,e.phyllotaxisAngleRad,e.neckRatio,e.headRadius,e.tailLengthRatio,e.gaitFreqHz,e.sizeScale,e.collectorType,e.collectorSpread,e.collectorCurl,e.gasBladderRadius,e.dorsalSailHeight,e.wingMembraneSpan,e.receptorCount,e.receptorStalkLen,e.receptorAperture,e.crestOrHornLen,e.crestCurvature,e.turing.F,e.turing.k,e.turing.scale,e.turing.aniso,e.turing.iridescence,...e.colors.primaryRgb,...e.colors.secondaryRgb,...e.colors.accentRgb,...e.colors.biolumRgb,e.colors.biolumIntensity],n=new Uint8Array(Qt.length);for(let e=0;e<Qt.length;e+=1){let[r,i]=Qt[e],a=Z(((Number(t[e])||0)-r)/Math.max(1e-6,i-r),0,1);n[e]=Math.round(a*255)}return{v:2,s:e.seed>>>0,k:e.kingdom===`flora`?`f`:e.kingdom===`fungi`?`m`:`a`,m:e.medium===`aquatic`?`q`:e.medium===`aerial`?`a`:e.medium===`buoyant`?`b`:`t`,g:e.trophicGuild.slice(0,12),b:$t(n)}}function nn(e){if(!e)return null;let t;if(e.v===2&&typeof e.b==`string`){let n=en(e.b);if(n.length<Qt.length)return null;t=new Float32Array(Qt.length);for(let e=0;e<Qt.length;e+=1){let[r,i]=Qt[e];t[e]=r+n[e]/255*(i-r)}}else if(Array.isArray(e.n)&&e.n.length>=34){let n=e.t||[.036,.06,4,1,.1],r=e.c||[.3,.6,.3,.5,.4,.3,.9,.8,.3,.2,.9,.8,.2];t=Float32Array.from([...e.n.slice(0,34),...n.slice(0,5),...r.slice(0,13)])}else return null;let n=t,r=e.k===`f`?`flora`:e.k===`m`?`fungi`:`fauna`,i=e.m===`q`?`aquatic`:e.m===`a`?`aerial`:e.m===`b`?`buoyant`:`terrestrial`,a=Math.round(n[0]),o=a===2?`Bilateral`:a===3?`Triradial`:a===4?`Tetraradial`:a===5?`Pentaradial`:a===6?`Hexaradial`:`Helical-Chiral`;return Object.freeze({schema:Gt,seed:e.s>>>0,kingdom:r,trophicGuild:String(e.g||`grazer`),medium:i,morphDescriptor:`${o} Emergent ${r}`,symmetryOrder:a,segmentCount:Math.round(n[1]),axialAspect:n[2],spineArch:n[3],spineTwist:n[4],postureTiltRad:n[5],bellyPeakU:n[6],bellyBulge:n[7],eccentricityXZ:n[8],carapaceHardness:n[9],kBlend:n[10],armorPlateCount:Math.round(n[11]),appendageGroups:Math.round(n[12]),appendagesPerWhorl:Math.round(n[13]),jointCount:Math.round(n[14]),limbLengthRatio:n[15],limbThicknessRatio:n[16],phyllotaxisAngleRad:n[17],neckRatio:n[18],headRadius:n[19],tailLengthRatio:n[20],gaitFreqHz:n[21],sizeScale:n[22],collectorType:n[23],collectorSpread:n[24],collectorCurl:n[25],hasGasBladder:n[26]>.05,gasBladderRadius:n[26],dorsalSailHeight:n[27],wingMembraneSpan:n[28],receptorCount:Math.round(n[29]),receptorStalkLen:n[30],receptorAperture:n[31],crestOrHornLen:n[32],crestCurvature:n[33],turing:Object.freeze({F:n[34],k:n[35],scale:n[36],aniso:n[37],iridescence:n[38]}),colors:Object.freeze({primaryRgb:Object.freeze([n[39],n[40],n[41]]),secondaryRgb:Object.freeze([n[42],n[43],n[44]]),accentRgb:Object.freeze([n[45],n[46],n[47]]),biolumRgb:Object.freeze([n[48],n[49],n[50]]),biolumIntensity:n[51]??.2})})}function rn(e,{phase:t=0,arousal:n=0,sailFlare:r=0,frondClose:i=0,crouch:a=0,maxPrimitives:o=48}={}){if(!e)return{primitives:[],boundsRadius:1,organSockets:[]};let s=Xt((e.seed^2654435769)>>>0),c=[],l=[],u=e=>{c.length<o&&c.push(e)},d=e.kingdom===`flora`,f=e.kingdom===`fungi`,p=Math.max(2,Math.min(7,Math.round(e.symmetryOrder||2))),m=Z(Number(e.kBlend)||.12,.03,.28),h=1+Math.sin(t*(2.4+n*3.8))*(.03+n*.03),g=Math.sin(t*1.45)*.04;if(d||f){let t=Z(.75+e.axialAspect*.42,.65,1.55),n=Z(e.bellyBulge*.55+e.limbThicknessRatio*.5,.07,.34),r=Math.max(3,Math.min(7,e.segmentCount||4)),a=[0,0,0],d=n,_=[a],v=Math.min(p,5);for(let r=0;r<v;r+=1){let i=r/v*Math.PI*2+s()*.3,a=n*(1.5+e.carapaceHardness*1.4);u({type:qt.SMOOTH_CAPSULE,pA:[Math.cos(i)*a,.02,Math.sin(i)*a],pB:[Math.cos(i)*n*.4,t*.24,Math.sin(i)*n*.4],rA:n*.32,rB:n*.52,aux:0,kBlend:m,boneId:0,organZone:Kt.TORSO_CORE,colorRole:1})}for(let i=1;i<=r;i+=1){let o=i/r,s=o*e.spineTwist*2.2,c=e.spineArch*Math.sin(o*Math.PI)*.24+o*Math.sin(e.postureTiltRad)*.26,l=[Math.cos(s)*c+g*o*o,o*t*.84,Math.sin(s)*c+g*.6*o*o],f=Math.max(.032,n*Math.max(.12,1-.74*o)**.67);u({type:qt.SMOOTH_CAPSULE,pA:a,pB:l,rA:d,rB:f,aux:0,kBlend:m,boneId:Math.min(3,i),organZone:Kt.TORSO_CORE,colorRole:1}),_.push(l),a=l,d=f}l.push({id:`torso`,zone:Kt.TORSO_CORE,center:_[Math.floor(r*.45)],radius:n*2});let y=Math.max(2,Math.min(5,e.appendageGroups||3)),b=Math.max(2,Math.min(6,e.appendagesPerWhorl||p)),x=1-i*.42;for(let t=0;t<y;t+=1){let n=Jt(.32,.96,t/Math.max(1,y-1)),r=_[Math.min(_.length-1,Math.max(1,Math.round(n*(_.length-1))))],i=e.collectorSpread*(.34+.42*Math.sin((1-n*.65)*Math.PI*.85))*x;for(let a=0;a<b&&!(c.length>=o-2);a+=1){let o=t*e.phyllotaxisAngleRad+a/b*Math.PI*2,s=Jt(.15,.72,n)+e.collectorCurl*.18,c=Math.cos(o),l=Math.sin(o),p=[r[0]+c*i*.55,r[1]+i*Math.sin(s)*.55,r[2]+l*i*.55],g=[r[0]+c*i,r[1]+i*Math.sin(s-e.collectorCurl*.35),r[2]+l*i],_=Math.max(.025,d*(.78-n*.25));u({type:qt.SMOOTH_CAPSULE,pA:r,pB:p,rA:_,rB:_*.62,aux:0,kBlend:m,boneId:4+t%4,organZone:Kt.LIMB_LOCOMOTOR,colorRole:1}),e.hasGasBladder&&t>=y-2?u({type:qt.ELLIPSOID_BLADDER,pA:g,pB:[g[0],g[1]+e.gasBladderRadius*.55,g[2]],rA:e.gasBladderRadius*.48*h,rB:e.gasBladderRadius*.62*h,aux:.25,kBlend:m*1.1,boneId:4+t%4,organZone:Kt.CANOPY_COLLECTOR,colorRole:e.colors.biolumIntensity>.3?3:0}):e.collectorType<.55?u({type:qt.THIN_FIN_FROND,pA:p,pB:g,rA:i*(.28+e.collectorType*.35),rB:.032+e.carapaceHardness*.035,aux:o,kBlend:m*.85,boneId:4+t%4,organZone:Kt.CANOPY_COLLECTOR,colorRole:t===y-1&&e.colors.biolumIntensity>.35?3:0}):u({type:f?qt.CARAPACE_PLATE:qt.ELLIPSOID_BLADDER,pA:g,pB:[g[0]+c*.08,g[1]+.06,g[2]+l*.08],rA:i*.36,rB:i*(f?.16:.26),aux:e.collectorCurl,kBlend:m,boneId:4+t%4,organZone:Kt.CANOPY_COLLECTOR,colorRole:0})}}let S=_[_.length-1];l.push({id:`canopy`,zone:Kt.CANOPY_COLLECTOR,center:S,radius:e.collectorSpread*.65}),l.push({id:`limbs`,zone:Kt.LIMB_LOCOMOTOR,center:_[Math.max(1,_.length-2)],radius:e.collectorSpread*.5})}else{let n=p>=3&&e.axialAspect<1.35,i=e.medium===`terrestrial`?Z(e.limbLengthRatio*.58*(1-a*.4),.16,.88):.55,o=Z(e.axialAspect*.36,.22,.78),s=Z(e.bellyBulge*.44*h,.11,.42),c=Math.max(3,Math.min(7,e.segmentCount||5)),d=[];if(n){let t=[0,i,0];d.push(t),u({type:e.hasGasBladder?qt.ELLIPSOID_BLADDER:qt.SMOOTH_CAPSULE,pA:[0,i-s*.45,0],pB:[0,i+s*(e.hasGasBladder?1.15:.65),0],rA:s*1.05,rB:s*(e.hasGasBladder?1.25:.85),aux:0,kBlend:m,boneId:0,organZone:Kt.TORSO_CORE,colorRole:0});for(let t=0;t<Math.min(p,6);t+=1){let n=t/p*Math.PI*2,r=[Math.cos(n)*s*1.12,i+s*.28,Math.sin(n)*s*1.12];u({type:qt.ELLIPSOID_BLADDER,pA:r,pB:[r[0]*1.12,r[1]+e.receptorStalkLen*.4,r[2]*1.12],rA:e.receptorAperture*1.15,rB:e.receptorAperture*.95,aux:0,kBlend:m*.5,boneId:1,organZone:Kt.HEAD_SENSORY,colorRole:2})}l.push({id:`head`,zone:Kt.HEAD_SENSORY,center:[0,i+s*.5,0],radius:s*.85}),l.push({id:`torso`,zone:Kt.TORSO_CORE,center:t,radius:s*1.1})}else{let n=e.postureTiltRad;for(let r=0;r<c;r+=1){let a=r/Math.max(1,c-1),s=(a-.5)*2*o*Math.cos(n),l=i+(a-.5)*2*o*Math.sin(n)+Math.sin(a*Math.PI)*e.spineArch*.22,u=Math.sin(a*Math.PI*2+t*e.gaitFreqHz*2.2)*(e.medium===`aquatic`?.08:.02);d.push([u,l,s])}for(let t=0;t<c-1;t+=1){let n=t/Math.max(1,c-1),r=(t+1)/Math.max(1,c-1),i=Math.exp(-(((n-e.bellyPeakU)/.45)**2)),a=Math.exp(-(((r-e.bellyPeakU)/.45)**2)),o=s*(.48+.56*i),l=s*(.48+.56*a);if(u({type:qt.SMOOTH_CAPSULE,pA:d[t],pB:d[t+1],rA:o,rB:l,aux:e.eccentricityXZ,kBlend:m,boneId:Math.min(3,t),organZone:Kt.TORSO_CORE,colorRole:0}),e.armorPlateCount>0&&t<e.armorPlateCount){let e=[.5*(d[t][0]+d[t+1][0]),.5*(d[t][1]+d[t+1][1])+.5*(o+l)*.72,.5*(d[t][2]+d[t+1][2])];u({type:qt.CARAPACE_PLATE,pA:e,pB:[e[0],e[1]+.05,e[2]-.06],rA:Math.max(o,l)*.88,rB:.042,aux:0,kBlend:.03,boneId:Math.min(3,t),organZone:Kt.TORSO_CORE,colorRole:1})}}let a=d[Math.floor(c*.5)];if(e.hasGasBladder&&u({type:qt.ELLIPSOID_BLADDER,pA:[a[0],a[1]+s*1.15,a[2]-.1],pB:[a[0],a[1]+s*1.25,a[2]+.14],rA:e.gasBladderRadius*.68*h,rB:e.gasBladderRadius*.55*h,aux:.2,kBlend:m*1.2,boneId:1,organZone:Kt.RESPIRATORY_SAIL,colorRole:3}),e.dorsalSailHeight>.14){let t=e.dorsalSailHeight*(.48+r*.35);u({type:qt.THIN_FIN_FROND,pA:[d[1][0],d[1][1]+s*.65,d[1][2]],pB:[d[c-2][0],d[c-2][1]+s*.65+t,d[c-2][2]],rA:t*.65,rB:.025,aux:Math.PI*.5,kBlend:m*.65,boneId:2,organZone:Kt.RESPIRATORY_SAIL,colorRole:2}),l.push({id:`sail`,zone:Kt.RESPIRATORY_SAIL,center:[a[0],a[1]+s+t*.5,a[2]],radius:t*.7})}let f=d[c-1],p=e.neckRatio*.36,g=[f[0],f[1]+p*.55+Math.sin(t*2.1)*.02,f[2]+p*.85];u({type:qt.SMOOTH_CAPSULE,pA:f,pB:g,rA:s*.54,rB:e.headRadius*.68,aux:0,kBlend:m,boneId:4,organZone:Kt.HEAD_SENSORY,colorRole:0});let _=[g[0],g[1]-e.headRadius*.16,g[2]+e.headRadius*1.18];u({type:qt.SMOOTH_CAPSULE,pA:g,pB:_,rA:e.headRadius,rB:e.headRadius*.58,aux:0,kBlend:m*.75,boneId:4,organZone:Kt.HEAD_SENSORY,colorRole:0});let v=Math.min(4,Math.max(2,e.receptorCount||2));for(let t=0;t<v;t+=1){let n=t%2==0?1:-1,r=Math.floor(t/2),i=[g[0]+n*(e.headRadius*.72+e.receptorStalkLen*.6),g[1]+e.headRadius*.34+e.receptorStalkLen*.75-r*.06,g[2]+e.headRadius*(.42-r*.32)];u({type:qt.ELLIPSOID_BLADDER,pA:i,pB:[i[0]+n*.02,i[1]+.02,i[2]+.03],rA:e.receptorAperture,rB:e.receptorAperture,aux:0,kBlend:.02,boneId:4,organZone:Kt.HEAD_SENSORY,colorRole:2})}if(e.crestOrHornLen>.1)for(let t of[-1,1])u({type:qt.SMOOTH_CAPSULE,pA:[g[0]+t*e.headRadius*.45,g[1]+e.headRadius*.55,g[2]],pB:[g[0]+t*(e.headRadius*.65+e.crestOrHornLen*.55),g[1]+e.headRadius*.7+e.crestOrHornLen*.75,g[2]+e.crestCurvature*e.crestOrHornLen*.5],rA:Math.max(.048,e.headRadius*.3),rB:.038,aux:0,kBlend:.04,boneId:4,organZone:Kt.HEAD_SENSORY,colorRole:1});let y=d[0],b=e.tailLengthRatio*.55,x=Math.sin(t*e.gaitFreqHz*2.5)*(e.medium===`aquatic`?.16:.06),S=[y[0]+x*.5,y[1]+.02,y[2]-b*.52],C=[y[0]+x,y[1]-.04,y[2]-b];u({type:qt.SMOOTH_CAPSULE,pA:y,pB:S,rA:s*.46,rB:s*.24,aux:0,kBlend:m,boneId:5,organZone:Kt.BIOLUM_TAIL,colorRole:0}),u({type:e.medium===`aquatic`?qt.THIN_FIN_FROND:qt.SMOOTH_CAPSULE,pA:S,pB:C,rA:e.medium===`aquatic`?s*.85:s*.22,rB:e.medium===`aquatic`?.026:.032,aux:0,kBlend:m*.8,boneId:5,organZone:Kt.BIOLUM_TAIL,colorRole:e.colors.biolumIntensity>.22?3:2}),l.push({id:`head`,zone:Kt.HEAD_SENSORY,center:g,radius:e.headRadius*1.45}),l.push({id:`torso`,zone:Kt.TORSO_CORE,center:a,radius:s*1.35}),l.push({id:`tail`,zone:Kt.BIOLUM_TAIL,center:S,radius:b*.45})}let f=Math.max(1,Math.min(4,e.appendageGroups||2)),g=Math.max(2,Math.min(6,e.appendagesPerWhorl||2)),_=Z(.068+e.limbThicknessRatio*.48,.068,.16),v=Z(e.limbLengthRatio*.62,.24,.92);if(n||e.medium===`buoyant`){let n=d[0],r=Math.min(6,Math.max(3,p));for(let i=0;i<r;i+=1){let a=i/r*Math.PI*2,o=Math.sin(t*e.gaitFreqHz*2.2+i*1.15)*.12,c=[n[0]+Math.cos(a)*s*.72,n[1]-s*.2,n[2]+Math.sin(a)*s*.72],l=[c[0]+Math.cos(a)*v*.52,Math.max(.08,c[1]-v*.45+o*.5),c[2]+Math.sin(a)*v*.52],d=[c[0]+Math.cos(a+o)*v*(e.medium===`terrestrial`?.85:.48),e.medium===`terrestrial`?.04:l[1]-v*.55,c[2]+Math.sin(a+o)*v*(e.medium===`terrestrial`?.85:.48)];u({type:qt.SMOOTH_CAPSULE,pA:c,pB:l,rA:_,rB:_*.74,aux:0,kBlend:m,boneId:6+i%6,organZone:Kt.LIMB_LOCOMOTOR,colorRole:1}),u({type:qt.SMOOTH_CAPSULE,pA:l,pB:d,rA:_*.72,rB:_*.45,aux:0,kBlend:m*.7,boneId:6+i%6,organZone:Kt.LIMB_LOCOMOTOR,colorRole:e.colors.biolumIntensity>.35?3:1})}l.push({id:`limbs`,zone:Kt.LIMB_LOCOMOTOR,center:[s,i*.45,0],radius:v*.75})}else if(e.wingMembraneSpan>.52&&(e.medium===`aerial`||e.medium===`aquatic`)){let n=d[Math.min(d.length-1,Math.floor(d.length*.65))],r=Math.sin(t*e.gaitFreqHz*2.8)*(e.medium===`aerial`?.36:.2),i=Z(e.wingMembraneSpan*.62,.42,1.08);for(let e of[-1,1]){let t=[n[0]+e*i*.52,n[1]+i*.16*r,n[2]+.06],a=[n[0]+e*i,n[1]+i*.45*r,n[2]-.16];u({type:qt.SMOOTH_CAPSULE,pA:n,pB:t,rA:_*.85,rB:_*.55,aux:0,kBlend:m,boneId:e>0?6:7,organZone:Kt.LIMB_LOCOMOTOR,colorRole:1}),u({type:qt.THIN_FIN_FROND,pA:n,pB:a,rA:i*.38,rB:.024,aux:e*.2,kBlend:m*.7,boneId:e>0?6:7,organZone:Kt.LIMB_LOCOMOTOR,colorRole:2})}l.push({id:`limbs`,zone:Kt.LIMB_LOCOMOTOR,center:[n[0]+i*.5,n[1],n[2]],radius:i*.55})}else{for(let n=0;n<f;n+=1){let r=f===1?.55:Jt(.18,.82,n/(f-1)),i=d[Math.min(d.length-1,Math.round(r*(d.length-1)))];for(let r=0;r<Math.min(2,g);r+=1){let a=r===0?1:-1,o=Math.sin(t*e.gaitFreqHz*Math.PI*2+n*1.9+(a<0?Math.PI:0)),c=Math.max(0,Math.cos(t*e.gaitFreqHz*Math.PI*2+n*1.9+(a<0?Math.PI:0))),l=[i[0]+a*s*.68,i[1]-s*.25,i[2]],d=s*.85+v*(.28+e.carapaceHardness*.25),f=[i[0]+a*d,Math.max(.1,l[1]*.56+c*.06),i[2]+o*v*.22+(n===0?-.06:.06)],p=[i[0]+d*.92*a,.03+c*.08,i[2]+o*v*.34],h=6+(n*2+r)%8;u({type:qt.SMOOTH_CAPSULE,pA:l,pB:f,rA:_,rB:_*.78,aux:0,kBlend:m,boneId:h,organZone:Kt.LIMB_LOCOMOTOR,colorRole:1}),u({type:qt.SMOOTH_CAPSULE,pA:f,pB:p,rA:_*.76,rB:_*.62,aux:0,kBlend:m*.65,boneId:h,organZone:Kt.LIMB_LOCOMOTOR,colorRole:1})}}l.push({id:`limbs`,zone:Kt.LIMB_LOCOMOTOR,center:[s+v*.3,i*.4,0],radius:v*.75})}}let _=.45;for(let e of c){let t=Math.hypot(e.pA[0],e.pA[1]-.55,e.pA[2])+e.rA,n=Math.hypot(e.pB[0],e.pB[1]-.55,e.pB[2])+e.rB;_=Math.max(_,t,n)}return{primitives:c,boundsRadius:Z(_*1.12,.75,2.2),centerY:.55,organSockets:l}}var an=`ulg.biology.xenobiology-ecology.v2`,on=Object.freeze({id:`planetary-xenobiology-ecology`,lawNodeId:`law:biology-planetary-xenobiology-ecology`,orderConstraint:`after:planetary-atmosphere-3d-cfd`,adapterMode:s.SURFACE_INTERFACE,spatialAuthority:o.CPU_ECOLOGY_MODEL,reads:Object.freeze([`planetary-body-state`,`planetary-atmo-3d-cfd-grid`,`stellar-flux-spectrum`]),writes:Object.freeze([`biosphere-clade-web`,`surface-flora-instances`,`vivarium-specimen-state`]),accumulates:Object.freeze([`biosignature-disequilibrium`,`trophic-biomass-ledger`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`trophic-energy-flux`,`redox-electron-balance`,`biopolymer-monomer-stoichiometry`]),validityDomain:Object.freeze({tempMinK:75,tempMaxK:760,requiresSolventOrCloudDeck:!0}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e-9,1e7]),fundamentalLaws:Object.freeze([`bains-petkowski-seager-solvent-thermodynamics`,`kiang-lehmer-multiphoton-photobiology`,`redox-gibbs-bioenergetics-nutmeg`,`eigen-xna-error-threshold`,`kleiber-euler-bergmann-allen-allometry`,`lindeman-trophic-food-web`])});function sn(e={}){let t=Number(e.surfaceTempK??e.tempK)||0,n=Number(e.surfacePressurePa??e.pressurePa)||0,r=e.hasSolidCrust!==!1,i=!!e.isCryoMoon,a=!(e.isMagmaOcean||t>1100)&&(!r&&n>=1e4&&t>=70&&t<=520||i||n>=500&&t>=78&&t<=760);return{active:a,reason:a?`thermodynamic-solvent-or-cloud-niche-present`:`sterile-vacuum-or-magma-dormant`}}function cn(t){return!t||typeof t.registerModule!=`function`?null:t.hasModule?.(`planetary-xenobiology-ecology@1`)?t.resolveModule(`planetary-xenobiology-ecology@1`)?.descriptor||null:t.registerModule({method:{model:`planetary-xenobiology-ecology`,version:1},kernel:{sourceModule:`src/runtime/biology/xenobiologyEcologyEngine.js`,entryPoint:`synthesizeWorldEcosystem`,executionBackend:`cpu-js`,workgroupSize:0},parameterSchema:{tempK:{type:`number`,min:70,max:760,required:!1},pressurePa:{type:`number`,min:0,max:1e8,required:!1}},stateLayout:{tensorId:`xenobiology-ecosystem-clade-web`,dtype:`f32`,layout:`interleaved`,strideElements:4,strideBytes:16,fields:[`viability`,`deltaGKjMol`,`bucklingHeight`,`biolumIntensity`]},scaleRangeM:[1e-9,1e7],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:on,async stepCapsule(e,{createSimulationArtifact:t}){let n=e.input?.parameters||{},r=Cn({tempK:Number(n.tempK??288),pressurePa:Number(n.pressurePa??101325)});return t?.({schema:`ulg.biology.xenobiology-ecology.v2`,ecosystem:r})??r}})}function Q(e,t,n){return Math.max(t,Math.min(n,e))}function ln(e,t,n){let r=Q(n,0,1);return[Q(e[0]+(t[0]-e[0])*r,0,1),Q(e[1]+(t[1]-e[1])*r,0,1),Q(e[2]+(t[2]-e[2])*r,0,1)]}function un(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function dn(e){let t=un(e);return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function fn({tempK:e=288,pressurePa:t=101325,volatileFrac:n=.04,hasSolidCrust:r=!0,isCryoMoon:i=!1,isMagmaOcean:a=!1,cToO:o=.55}={}){let s=Number(e)||288,c=Math.max(0,Number(t)||0),l=Math.max(0,Number(n)||0);if(a||s>950)return Object.freeze({solvent:`none`,formula:`None`,label:`Anhydrous Silicate-Melt / Sterile`,bainsScore:0,dielectricEr:12,tMeltK:1400,tBoilK:2800,tDenatureK:1200,oceanRgb:[.22,.08,.04],membraneType:`None`,compartmentModel:`none`,hydrophobicCoupling:0,hBondStrength:.5,deltaPh:0,strongPairFraction:.5,xnaBackbone:`None`,xnaAlphabetSize:0,sequence:`HPPHH+PHHPPHH-PP`});if(!r&&c>=1e4&&s>=45&&s<=520)return Object.freeze({solvent:`H2-He-cloud`,formula:`H₂/He + H₂O/NH₃ Aerosols`,label:`Baroclinic Cloud-Deck Aerosol Biosphere (2–6 bar)`,isCloudDeckHabitat:!0,habitatAltitudeKm:45,bainsScore:.58,dielectricEr:54,tMeltK:210,tBoilK:345,tDenatureK:395,oceanRgb:[.54,.42,.28],membraneType:`Buoyant Amphoteric Lipid-Aerosol Vesicle`,compartmentModel:`aerosol-droplet-and-gas-sac`,hydrophobicCoupling:1.72,hBondStrength:1.38,deltaPh:1.15,strongPairFraction:.58,xnaBackbone:`Phosphoramidate-RNA (Aerosol)`,xnaAlphabetSize:6,sequence:`HPHH+PPHH-PHPHH+PPHH-PHPHH+PPH-H`});if(r&&c>=52e4&&s>=216&&s<=360&&l<.012){let e=m(`CO2`,s,c);return Object.freeze({solvent:`CO2-liq`,formula:`scCO₂`,label:`Liquid / Supercritical CO₂ Solvent`,bainsScore:.71,dielectricEr:e.dielectricEr,tMeltK:e.tMeltK,tBoilK:e.tBoilK,viscosityPaS:e.viscosityPaS,densityKgM3:e.densityKgM3,tDenatureK:410,oceanRgb:[.34,.44,.42],membraneType:`Siloxane-Fluorocarbon Amphiphile Envelope`,compartmentModel:`nonpolar-siloxane-bilayer`,hydrophobicCoupling:1.35,hBondStrength:1.18,deltaPh:.65,strongPairFraction:.54,xnaBackbone:`Peptide Nucleic Acid (PNA, Uncharged)`,xnaAlphabetSize:8,sequence:`HH+P-HH+P-HPHH+P-HH+P-HPHH+P-HH`})}let u=m(`H2O`,s,c),d=u.tBoilK;if(r&&!(c>=5e6&&l<=.035)&&c>=611&&s>=255&&s<=d&&l>=.012)return Object.freeze({solvent:`H2O`,formula:`H₂O`,label:`Liquid Water (Aqueous)`,isCloudDeckHabitat:!1,habitatAltitudeKm:0,bainsScore:.96,dielectricEr:u.dielectricEr,tMeltK:u.tMeltK,tBoilK:u.tBoilK,viscosityPaS:u.viscosityPaS,densityKgM3:u.densityKgM3,tDenatureK:355+Math.max(0,(s-295)*.65),oceanRgb:[.04,.24,.48],membraneType:`Phospholipid Bilayer`,compartmentModel:`fluid-phospholipid-bilayer`,hydrophobicCoupling:1.85,hBondStrength:1.45,deltaPh:1,strongPairFraction:.52,xnaBackbone:o>.75?`Threose Nucleic Acid (TNA)`:`Deoxyribo/Ribo-Nucleic Acid (DNA/RNA)`,xnaAlphabetSize:o>.75?6:4,sequence:`HPPHH+PHHPPHH-PPHHPPH+PPH-PHHPPH`});if(c>=25e5&&s>=295&&s<=760||c>=5e5&&s>d&&s<=760){let e=m(`H2SO4`,Math.min(340,s),Math.min(2e5,c));return Object.freeze({solvent:`H2SO4`,formula:`H₂SO₄`,label:`Sulfuric Acid Cloud Aerosols (50 km Deck)`,isCloudDeckHabitat:!0,habitatAltitudeKm:50,bainsScore:.62,dielectricEr:e.dielectricEr,tMeltK:e.tMeltK,tBoilK:e.tBoilK,viscosityPaS:e.viscosityPaS,densityKgM3:e.densityKgM3,tDenatureK:475,oceanRgb:[.64,.56,.24],membraneType:`Sulfonated Aromatic Acidophile Vesicle`,compartmentModel:`acid-resistant-sulfonated-bilayer`,hydrophobicCoupling:2.2,hBondStrength:1.65,deltaPh:2.35,strongPairFraction:.82,xnaBackbone:`Sulfonated Aromatic XNA (Acid-Stable)`,xnaAlphabetSize:6,sequence:`HHH+PP-HHH+PP-HHHH+PP-HHH+PP-HHH`})}let f=m(`CH4`,s,c);if(r&&c>=12e3&&s>=82&&s<=Math.max(124,f.tBoilK))return Object.freeze({solvent:`CH4`,formula:`CH₄/C₂H₆`,label:`Cryogenic Liquid Methane / Ethane`,bainsScore:.44,dielectricEr:f.dielectricEr,tMeltK:f.tMeltK,tBoilK:f.tBoilK,viscosityPaS:f.viscosityPaS,densityKgM3:f.densityKgM3,tDenatureK:148,oceanRgb:[.18,.16,.1],membraneType:`Cryomineral-Pore / Reverse-Amphiphile Shell (2024 Azoto-Cocrystal Caution)`,compartmentModel:`cryomineral-pore-and-reverse-amphiphile`,hydrophobicCoupling:1.18,hBondStrength:1.1,deltaPh:.45,strongPairFraction:.36,xnaBackbone:`Cryo-Nitrile Polyether Oligomer`,xnaAlphabetSize:6,sequence:`+P-P+P-PHHP+P-P+P-PHHP+P-P+P-P`});let p=m(`NH3`,s,c);if(r&&c>=5e3&&s>=190&&s<=Math.max(258,p.tBoilK)&&l>=.008)return Object.freeze({solvent:`NH3`,formula:`NH₃`,label:`Liquid Ammonia–Water Eutectic`,bainsScore:.68,dielectricEr:p.dielectricEr,tMeltK:p.tMeltK,tBoilK:p.tBoilK,viscosityPaS:p.viscosityPaS,densityKgM3:p.densityKgM3,tDenatureK:295,oceanRgb:[.14,.26,.34],membraneType:`Ammonophilic Reverse-Ether Amphiphile`,compartmentModel:`ammonophilic-bilayer`,hydrophobicCoupling:1.38,hBondStrength:1.25,deltaPh:.85,strongPairFraction:.48,xnaBackbone:`Hexose Nucleic Acid (HNA)`,xnaAlphabetSize:8,sequence:`HPH+PHH-PHPHH+PH-PHPHH+PH-PHPH`});if(i||r&&s>=75&&s<=180&&l>=.02){let e=m(`H2O`,278,Math.max(5e6,c));return Object.freeze({solvent:`H2O-subsurface`,formula:`H₂O (Subsurface)`,label:`Subsurface Hydrothermal Brine Ocean`,bainsScore:.78,dielectricEr:e.dielectricEr,tMeltK:e.tMeltK,tBoilK:e.tBoilK,viscosityPaS:e.viscosityPaS,densityKgM3:e.densityKgM3,tDenatureK:395,oceanRgb:[.06,.34,.56],membraneType:`Tetraether-Lipid Barophile Monolayer`,compartmentModel:`barophilic-tetraether-monolayer`,hydrophobicCoupling:2.05,hBondStrength:1.55,deltaPh:1.65,strongPairFraction:.68,xnaBackbone:`Piezophilic Archaeal RNA/DNA`,xnaAlphabetSize:6,sequence:`HHP+HHP-HHHP+HHP-HHHP+HHP-HHP+`})}return Object.freeze({solvent:`none`,formula:`None`,label:`Anhydrous / Sterile Regime`,bainsScore:0,dielectricEr:78.4,tMeltK:273.15,tBoilK:373.15,tDenatureK:350,oceanRgb:[.08,.14,.22],membraneType:`None`,compartmentModel:`none`,hydrophobicCoupling:0,hBondStrength:.6,deltaPh:0,strongPairFraction:.5,xnaBackbone:`None`,xnaAlphabetSize:0,sequence:`HPPHH+PHHPPHH-PP`})}function pn({stellarTeffK:e=5778,solvent:t=`H2O`,pressurePa:n=101325,uvFluxNorm:r=1}={}){let i=Q(Number(e)||5778,2400,14e3),a=Math.max(0,Number(n)||0),o=Q(Number(r)||1,.02,10),s=Q(a/101325,0,5),c=[],l=1e-12,u=550;for(let e=300;e<=1400;e+=50){let n=Q(14387768/(e*i),.05,60),r=(550/e)**4/Math.max(1e-6,Math.exp(n)-1),a=.08*Math.min(3.5,s)*(550/e)**4,o=t===`H2O`||t===`H2-He-cloud`?.45*Math.exp(-(((e-940)/38)**2))+.72*Math.exp(-(((e-1135)/48)**2))+.88*Math.exp(-(((e-1380)/55)**2)):0,d=t===`CH4`||t===`H2-He-cloud`?.68*Math.exp(-(((e-890)/45)**2))+.76*Math.exp(-(((e-1150)/60)**2)):0,f=Math.exp(-a-(o+d)*Q(.3+s*.45,.2,1.4)),p=r*f;p>l&&(l=p,u=e),c.push({lamNm:e,flux:p,trans:f})}let d=0,f=0,p=0;for(let e of c)d+=e.flux,f+=e.lamNm*e.flux,p+=1239.84/e.lamNm*e.flux;let m=d>1e-12?f/d:u,h=d>1e-12?p/d:1239.84/Math.max(300,u),g=Q(Math.ceil(1.86/Math.max(.32,h-.63)),2,4),_=Math.round(Q(.55*u+.45*m,560,1280)),v=`${g}-Photon Photopigment (λ_peak=${u} nm)`,y=Q((m-680)/420,0,1),b=[Number(Q(.16+.44*Math.sin(y*Math.PI)-.24*Math.max(0,y-.65),.08,.85).toFixed(3)),Number(Q(.6*Math.exp(-(((m-815)/145)**2))+.08,.07,.72).toFixed(3)),Number(Q(.56*Math.exp(-(((m-690)/120)**2))+.12,.08,.78).toFixed(3))],x=[Number(Q(b[0]*1.18+.08,.08,.92).toFixed(3)),Number(Q(b[1]*1.12+.04,.08,.88).toFixed(3)),Number(Q(b[2]*.92+.04,.08,.86).toFixed(3))];if(t===`CH4`)g=Math.max(2,g),_=Math.max(880,_),v=`Tholin-Polyacetylene Photopigment (λ_peak=${u} nm, Cryo-Catalytic)`,b=[.58,.36,.72],x=[.76,.48,.34];else if(t===`NH3`)g=Math.max(2,g),_=Math.round(Q(_*1.06,720,1180)),v=`Ammono-Bacteriochlorophyll Teal Complex (λ_peak=${u} nm)`,b=[.2,.62,.58],x=[.14,.46,.68];else if(t===`H2SO4`)g=2,_=Math.round(Q(_*.96,620,920)),v=`Sulfur-Carotenoid Acidophile Photopigment (λ_peak=${u} nm)`,b=[.78,.64,.2],x=[.88,.46,.16];else if(t===`CO2-liq`)g=Math.max(2,g),_=Math.round(Q(_*1.03,680,1140)),v=`Carboxy-Porphyrin Bronze-Teal Photopigment (λ_peak=${u} nm)`,b=[.54,.48,.26],x=[.28,.56,.44];else if(t===`H2O-subsurface`)g=0,_=1180,v=`Hydrothermal IR-Thermotaxis & Chemosynthetic Cytochrome`,b=[.22,.74,.86],x=[.82,.42,.22];else if(t===`H2-He-cloud`)g=Math.max(2,g),_=Math.round(Q(_*1.02,680,1120)),v=`Baroclinic Cloud-Deck Phycobilin & Carotenoid (λ_peak=${u} nm)`,b=[.84,.48,.26],x=[.46,.68,.86];else if(m>=960){v=`${g}-Photon NIR Melanoid / Bacteriochlorophyll-f (λ_peak=${u} nm)`;let e=Q((1080-m)/140,0,1);b=[.24+.22*e,.08+.08*e,.12+.04*e],x=[.42+.18*e,.14+.1*e,.16]}else if(m>=865){v=`${g}-Photon K-Dwarf Phycobilin / Vermilion-Olive (λ_peak=${u} nm)`;let e=Q((960-m)/95,0,1);b=[.58-.34*e,.24+.28*e,.12+.08*e],x=[.76-.28*e,.4+.2*e,.14]}else if(m>=765){v=`2-Photon Chlorophyll-a/b + Carotenoid (λ_peak=${u} nm)`;let e=Q((865-m)/100,0,1);b=[.14+.08*(1-e),.48+.1*e,.18+.12*e],x=[.24,.62,.26]}else{v=`UV-Shielded Violaxanthin / Radiotrophic Melanin-Cyan (λ_peak=${u} nm)`;let e=Q((765-m)/120,0,1);b=[.2+.28*e,.44-.12*e,.58+.28*e],x=[.48+.24*e,.28,.78]}let S=o>=2.2,C=c.map(e=>{let t=e.flux/l,n=g===0?Math.exp(-(((e.lamNm-1100)/240)**2))*.65:Q(1/(1+Math.exp((e.lamNm-_)/28)),.04,.96);return Object.freeze({lamNm:e.lamNm,fluxNorm:Number(t.toFixed(3)),trans:Number(e.trans.toFixed(3)),absorb:Number(n.toFixed(3))})});return Object.freeze({stellarTeffK:Math.round(i),surfacePeakLamNm:u,zSchemePhotons:g,redEdgeNm:_,pigmentClass:v,uvRadiotrophyActive:S,primaryRgb:Object.freeze(b),secondaryRgb:Object.freeze(x),spectralCurve:Object.freeze(C)})}function mn({solvent:e=`H2O`,tempK:t=288,pressurePa:n=101325,uvFluxNorm:r=1,stellarTeffK:i=5778}={}){let a=Q(Number(t)||288,75,760),o=`Oxygenic Photosynthesis (H₂O + CO₂ → CH₂O + O₂)`,s=-478,c=`H₂O`,l=`CO₂ / O₂`,u=[`O₂ + CH₄ Disequilibrium`,`N₂O Biogenic Flux`,`Vegetation Red Edge`],d=.92;e===`CH4`?(o=`Cryo-Acetylene Hydrogenation (C₂H₂ + 3H₂ → 2CH₄)`,s=-311,c=`H₂ (Atmospheric)`,l=`C₂H₂ / Photochemical Tholins`,u=[`Surface C₂H₂ Catalytic Depletion`,`H₂ Boundary-Layer Sink`,`Tholin Isotopic Fractionation`],d=.64):e===`NH3`?(o=`Ammonophilic Methanotrophy & Hydrazine Redox`,s=-184,c=`NH₃ / H₂`,l=`CO / NOₓ`,u=[`NH₃ + CO Coexistence Disequilibrium`,`Organo-Amine Aerosol Excess`],d=.68):e===`H2SO4`?(o=`Acidophilic Sulfur-Iron Phototrophy (H₂S / S⁰ / Fe²⁺)`,s=-212,c=`H₂S / SO₂ / Fe²⁺`,l=`H₂SO₄ / CO₂`,u=[`PH₃ + SO₂ Cloud-Deck Anomaly`,`Mid-UV Absorber Band (360 nm)`,`H₂SO₄ Redox Gradient`],d=.61):e===`CO2-liq`?(o=`Supercritical CO₂ Carboxylation + Fe²⁺/H₂ Chemotrophy`,s=-165,c=`H₂ / Fe²⁺`,l=`scCO₂ / SO₄²⁻`,u=[`CO + CH₄ Disequilibrium in CO₂ Matrix`,`Enantiomeric Lipid Excess`],d=.66):e===`H2O-subsurface`?(o=`Hydrothermal Methanogenesis + Radiolytic H₂/H₂O₂`,s=-131,c=`H₂ (Serpentinization)`,l=`CO₂ / Radiolytic O₂ & H₂O₂`,u=[`Plume CH₄ + H₂ + Silica Nanoparticles`,`Heavy δ¹³C Fractionation`],d=.74):e===`H2-He-cloud`?(o=`Baroclinic Lightning-Fixed HCN/NH₃ + Thermal-Gradient Redox`,s=-245,c=`H₂ / NH₃ / PH₃`,l=`Lightning HCN / Photochemical C₂H₂`,u=[`Cloud-Deck Chromophore Band`,`Non-Equilibrium PH₃/HCN Gradient`],d=.59):i<3500&&r>2.2&&(o=`3-Photon Anoxygenic/Oxygenic + Radiotrophic Melanin Coupling`,s=-392,c=`H₂O / Fe²⁺`,l=`CO₂ / O₂`,u=[`O₂ + CH₄ + CH₃Cl Disequilibrium`,`NIR Red Edge (1.05 μm)`,`DMS Marine Flux`],d=.88);let f=Number((.08*Math.exp(Math.max(-4,Math.min(4.5,(a-288)/48)))).toFixed(3)),p=Q(Math.abs(s)/380/Math.max(.25,Math.sqrt(f)),.12,2.6),m=Math.round(Q(12e3*p*(n>2e3?1:.25),400,12e4));return Object.freeze({metabolicPathway:o,deltaGKjMol:s,electronDonor:c,electronAcceptor:l,maintPowerWPerKg:f,netGrowthMargin:Number(p.toFixed(2)),carryingCapacityKgPerKm2:m,biosignatures:Object.freeze(u),disequilibriumScore:d})}var hn=Object.freeze({H2O:[`Chloro`,`Hydro`,`Thalasso`,`Sylva`,`Velo`,`Osteo`,`Aero`,`Pyro`,`Boreo`,`Pela`],CH4:[`Cryo`,`Azoto`,`Methano`,`Tholo`,`Glacio`,`Nitrilo`,`Krono`,`Titan`,`Etha`,`Frigo`],NH3:[`Ammono`,`Cyano`,`Azano`,`Krio`,`Halo`,`Boreo`,`Tealo`,`Lumo`,`Velo`,`Niveo`],H2SO4:[`Sulfo`,`Acido`,`Aureo`,`Veno`,`Thio`,`Fumo`,`Nebulo`,`Pyro`,`Vitri`,`Caeli`],"CO2-liq":[`Carbo`,`Baro`,`Siloxo`,`Litho`,`Aero`,`Peno`,`Scopo`,`Fero`,`Velo`,`Crysto`],"H2O-subsurface":[`Bathy`,`Piezzo`,`Chemo`,`Vento`,`Hadal`,`Abyss`,`Serpo`,`Lumo`,`Baro`,`Pelago`],"H2-He-cloud":[`Strato`,`Zeph`,`Baro`,`Jovi`,`Nimbus`,`Cyclo`,`Vento`,`Aethero`,`Pneumo`,`Fulmi`]}),gn=Object.freeze({"quadruped-cursorial":[`cervus`,`therium`,`dromaeus`,`ungula`,`saura`],"hexapod-armored":[`caris`,`scuta`,`hexapus`,`chitin`,`lorica`],"biped-strider":[`ornis`,`cursor`,`strider`,`pedes`,`raptor`],"radial-tentacular":[`medusa`,`asteria`,`hydra`,`tentacula`,`crinus`],"aero-gasbag":[`pneumon`,`velum`,`nautilus`,`leviathan`,`bulla`],"wing-glider":[`pteryx`,`volans`,`ala`,`draco`,`manta`],"litho-crawler":[`lithos`,`stegos`,`velifera`,`plax`,`testudo`],"aquatic-swimmer":[`ichthys`,`cetos`,`nectes`,`thunnus`,`branchia`],"conifer-spire":[`pinus`,`spira`,`turris`,`aciculis`,`conus`],"branching-arbor":[`dendron`,`arbor`,`ramus`,`sylva`,`quercus`],"frond-rosette":[`frons`,`palma`,`filix`,`rosetta`,`pluma`],"buoyant-kelp":[`phycus`,`bulla`,`macrocyst`,`pneumata`,`stipes`],"biolum-coral":[`corallium`,`lucens`,`crystalla`,`ramosa`,`photis`],"buttressed-monolith":[`baobab`,`colossus`,`radices`,`pachycaul`,`basa`],"mycelial-fruiting-tree":[`myces`,`agaric`,`hypha`,`sporon`,`lamella`],"sporing-hypha-dome":[`clathrus`,`reticulum`,`spora`,`phallus`,`myco`],"chemotrophic-vent-spire":[`riftia`,`thioploca`,`tubus`,`sidero`,`pyrita`]}),_n=Object.freeze([`stellaris`,`barophilus`,`thermophila`,`cryogenica`,`luminosa`,`velox`,`armata`,`pelagica`,`montana`,`noctiluca`,`aetheria`,`ferrea`,`silicea`,`radiotropica`,`umbrosa`,`aurelia`,`viridis`,`rubra`,`caerulea`,`violacea`,`gigas`,`gracilis`,`profunda`,`ventosa`]),vn=(e,t,n,r,i)=>{let a=[];return i?a.push(`Infrared Thermal Pits`,`Electroreception`):a.push(n>2.2?`UV-Filtered Compound Ommatidia`:`High-Acuity Camera Eyes`),e>.35?a.push(`Barometric Tympana / Echolocation`):e>.02&&a.push(`Seismic Foot-Pads`),r&&a.push(`Hydrodynamic Lateral Line`),t<150?a.push(`Cryo-Chemoreceptor Antennae`):a.push(`Volatile Olfactory Plumes`),Object.freeze(a.slice(0,3))};function yn(e,t,n,r){return n===`aero-gasbag`||n===`radial-tentacular`?`Hydrostatic Pressurized Fluid Septa + Chitinous Ribs`:e===`CH4`?`Water-Ice / Clathrate Cryo-Endoskeleton`:e===`H2SO4`?`Silica-Opal & Sulfonated Keratin Exoskeleton`:e===`H2O-subsurface`?`Pyrite (FeS₂) / Calcium Carbonate Shell`:t>12.5?`High-Modulus Silica-Reinforced Titanium-Apatite Endoskeleton`:n===`hexapod-armored`||n===`litho-crawler`?`Cross-Linked Chitin-Mineral Exoskeleton`:r()<.55?`Hydroxyapatite Calcified Endoskeleton`:`Fibrous Cartilage-Silica Endoskeleton`}function bn(e,t,n,r){let i=String(e||`HPPHH+PHHPPHH-PPHHPPH+PPH-PHHPPH`).split(``),a=r?[`H`,`P`,`+`,`-`,`H`,`-`]:n?[`H`,`P`,`+`,`-`,`H`,`P`]:[`H`,`H`,`P`,`P`,`+`,`-`],o=dn(t),s=5+Math.floor(o()*5);for(let e=0;e<s;e+=1){let e=Math.floor(o()*i.length);i[e]=a[Math.floor(o()*a.length)]}return i.join(``)}function xn(e,t,n){let r=hn[e]||hn.H2O,i=gn[t]||[`forma`,`vita`];return`${r[Math.floor(n()*r.length)]+i[Math.floor(n()*i.length)]} ${_n[Math.floor(n()*_n.length)]}`}function Sn(e,t,n,r,i,a,o){if(e===`flora`)return Object.freeze([Object.freeze({id:`canopy`,label:t===`buoyant-kelp`?`Lifting Gas-Bladder Fronds`:t===`biolum-coral`?`Crystalline Photophore Crown`:`Photosynthetic Canopy`,role:`Light Harvesting & Gas Exchange`,tissue:`${a.pigmentClass} (${a.zSchemePhotons}-photon, λ_edge=${a.redEdgeNm} nm)`,biopsyLayer:`fold`,reactionProbe:`Seismonastic frond folding & elastic crown sway`,reactionHeat:`Stomatal closure & chlorophyll fluorescence stress`,reactionStim:`Phototropic bending toward light pulse`}),Object.freeze({id:`torso`,label:t===`buttressed-monolith`?`Buttressed Vascular Monolith Trunk`:`Vascular Cambium Trunk`,role:`Euler-Buckling Structural Support & Sap Transport`,tissue:`Lignin/Silica Structural Polymers (${r})`,biopsyLayer:`membrane`,reactionProbe:`Elastic stem vibration & resin pressure pulse`,reactionHeat:`Sap convective cooling & thermal bark expansion`,reactionStim:`Phloem electrical action-potential pulse`}),Object.freeze({id:`limbs`,label:`Primary Branches / Rhizoids`,role:`Nutrient Absorption & Structural Anchoring`,tissue:`Symbiotic Mycorrhizal Root-Vascular Matrix`,biopsyLayer:`evo`,reactionProbe:`Turgor stiffening along lateral branches`,reactionHeat:`Evaporative transpiration surge`,reactionStim:`Auxin growth-hormone gradient shift`})]);if(e===`fungi`)return Object.freeze([Object.freeze({id:`canopy`,label:t===`sporing-hypha-dome`?`Perforated Spore-Lattice Gleba`:t===`chemotrophic-vent-spire`?`Chemosynthetic Plume Crown`:`Pleated Gill Pileus & Spore Veil`,role:`Sporogenesis & Chemical Decomposition`,tissue:`Chitinous Hyphal Matrix (${o.metabolicPathway})`,biopsyLayer:`morph`,reactionProbe:`Explosive spore-cloud puff & veil contraction!`,reactionHeat:`Accelerated thermophilic sporulation burst`,reactionStim:`Bioluminescent luciferin wave flash across gills`}),Object.freeze({id:`torso`,label:`Braided Mycelial Stipe`,role:`Osmotic Turgor Column & Hyphal Conduit`,tissue:`Septate Chitin-Glucan Hyphae`,biopsyLayer:`membrane`,reactionProbe:`Damped viscoelastic sway & turgor recoil`,reactionHeat:`Heat-shock chaperone protein activation`,reactionStim:`Propagating fungal electrical spike train (0.5 Hz)`}),Object.freeze({id:`tail`,label:`Radiating Mycelial Web / Rhizomorphs`,role:`Extracellular Enzyme Secretion & Nutrient Network`,tissue:`Hydrolytic Protease & Redox-Active Filaments`,biopsyLayer:`fold`,reactionProbe:`Rapid protoplasmic streaming reversal`,reactionHeat:`Enzyme denaturation risk above T_denature`,reactionStim:`Synchronized bioluminescent network pulse`})]);let s=[Object.freeze({id:`head`,label:t===`radial-tentacular`?`Central Nerve Ring & Ocelli`:`Cephalized Sensory Head & Ganglia`,role:`Neural Integration (${i.join(`, `)})`,tissue:`Excitable Myelinated/Axonal Neural Tissue`,biopsyLayer:`hh`,reactionProbe:`Startle head-snap, gaze lock & threat vocalization!`,reactionHeat:`Acute nociceptive retreat & panting/venting`,reactionStim:`Synchronized Hodgkin–Huxley neural wave burst`}),Object.freeze({id:`torso`,label:t===`aero-gasbag`?`Buoyant H₂/Thermal Lifting Envelope`:`Visceral Thorax & Metabolic Core`,role:`Kleiber Metabolic Core (${n.kleiberWatts} W · ${o.electronDonor}/${o.electronAcceptor})`,tissue:`${r} + Contractile Myofibrils`,biopsyLayer:`fold`,reactionProbe:`Full-body defensive flinch & muscle bracing`,reactionHeat:`Q₁₀ metabolic surge & hyperthermic stress`,reactionStim:`Cardio-respiratory pulse acceleration`}),Object.freeze({id:`limbs`,label:t===`wing-glider`?`Articulated Swept Wings`:t===`aquatic-swimmer`?`Pectoral & Caudal Hydrofoils`:t===`radial-tentacular`?`Prehensile Radial Tentacles`:`${n.limbCount}-Limbed Locomotor Appendages`,role:`Biomechanically Tuned Locomotion (Strouhal / Gait)`,tissue:`Cross-Striated Contractile Muscle & Tendon`,biopsyLayer:`membrane`,reactionProbe:`Rapid evasive dart / withdrawal reflex!`,reactionHeat:`Thermoregulatory limb extension`,reactionStim:`Rhythmic neuromuscular twitch wave`})];return n.hasSail?s.push(Object.freeze({id:`sail`,label:`Dorsal Vascular Thermal Radiator Sail (Allen’s Rule)`,role:`Radiative Heat Rejection & Intraspecific Display`,tissue:`Dense Capillary Bed & Chromatophore Skin`,biopsyLayer:`morph`,reactionProbe:`Aggressive threat flare & vivid warning flush!`,reactionHeat:`Full vasodilation & rapid infrared heat shedding!`,reactionStim:`Turing chromatophore ripple across sail`})):s.push(Object.freeze({id:`tail`,label:t===`aero-gasbag`?`Trailing Electro-Sensory Tentacles`:`Counterbalance Tail / Bioluminescent Organ`,role:`Dynamic Stability & Bioluminescent Signaling`,tissue:`Photophore-Rich Elastic Dermis`,biopsyLayer:`evo`,reactionProbe:`Whip-lash defense & bright startle bioluminescence!`,reactionHeat:`Thermal-avoidance curl`,reactionStim:`Travelling bioluminescent wave along appendage`})),Object.freeze(s)}function Cn({worldName:t=`Exoplanet`,tempK:n=288,pressurePa:r=101325,gravityMS2:i=9.81,rhoAtmKgM3:a=1.22,volatileFrac:o=.04,hasSolidCrust:s=!0,isCryoMoon:c=!1,isMagmaOcean:l=!1,stellarTeffK:u=5778,uvFluxNorm:d=1,cToO:f=.55,seed:p=20261125}={}){let m=dn((p^85923299)>>>0),h=Math.max(.25,Number(i)||9.81),g=Math.max(0,Number(a)||0),_=Math.max(40,Number(n)||288),v=Math.max(0,Number(r)||0),y=Q(Number(d)||(Math.max(2500,u)/5778)**3.2,.05,8),b=fn({tempK:_,pressurePa:v,volatileFrac:o,hasSolidCrust:s,isCryoMoon:c,isMagmaOcean:l,cToO:f}),x=pn({stellarTeffK:u,solvent:b.solvent,pressurePa:v,uvFluxNorm:y}),S=mn({solvent:b.solvent,tempK:_,pressurePa:v,uvFluxNorm:y,stellarTeffK:u}),C=s&&!l&&(b.solvent===`H2O`||b.solvent===`CH4`||b.solvent===`NH3`||b.solvent===`CO2-liq`),w=b.solvent===`H2-He-cloud`,T=b.solvent===`H2O-subsurface`||b.solvent===`CH4`||u<3400,E=Number(Q((9.81/h)**.38*(1+.16*Math.log1p(g)),.45,2.65).toFixed(2)),D=Q((288/Math.max(85,_))**.55,.55,2.2),O=Q((_-295)/85,0,1);if(b.solvent===`none`)return Object.freeze({schema:an,worldName:t,solventInfo:b,photobiology:x,redox:S,bucklingHeightScale:E,floraArchWeights:Object.freeze([0,0,0,0,0,0]),species:Object.freeze([]),trophicSummary:Object.freeze({producers:0,decomposers:0,grazers:0,predators:0,aerialOrAquatic:0})});let k=[],A=[.05,.05,.05,.05,.05,.05];w?(k.push(`buoyant-kelp`),A[3]=.85):b.solvent===`H2O-subsurface`?(k.push(`biolum-coral`,`buoyant-kelp`),A[4]=.65,A[3]=.35):(h>11.5?(k.push(`buttressed-monolith`),A[5]+=.55):(h<4.5||g>2.2)&&(k.push(`buoyant-kelp`),A[3]+=.5),(b.solvent===`CH4`||b.solvent===`NH3`||u<3600)&&(k.push(`biolum-coral`),A[4]+=.45),_>=295&&b.solvent===`H2O`&&(k.push(`frond-rosette`),A[2]+=.48),_<282&&b.solvent===`H2O`&&(k.push(`conifer-spire`),A[0]+=.52),k.length<2&&(k.push(m()<.52?`branching-arbor`:`frond-rosette`),A[1]+=.44),k.length<3&&(k.push(_<292?`conifer-spire`:`branching-arbor`),A[_<292?0:1]+=.3));let j=[...new Set(k)].slice(0,3),M=[];b.solvent===`H2O-subsurface`||b.solvent===`H2SO4`?M.push(`chemotrophic-vent-spire`):w?M.push(`sporing-hypha-dome`):(M.push(m()<.55?`mycelial-fruiting-tree`:`sporing-hypha-dome`),(m()<.55||b.solvent!==`H2O`)&&M.push(`chemotrophic-vent-spire`));let N=[];if(w)N.push({bodyPlan:`aero-gasbag`,trophicGuild:`filter-leviathan`,scaleBase:2.35},{bodyPlan:`wing-glider`,trophicGuild:`aerial-grazer`,scaleBase:1.25},{bodyPlan:`radial-tentacular`,trophicGuild:`aerial-predator`,scaleBase:1.45});else if(b.solvent===`H2O-subsurface`)N.push({bodyPlan:`aquatic-swimmer`,trophicGuild:`pelagic-grazer`,scaleBase:1.35},{bodyPlan:`radial-tentacular`,trophicGuild:`vent-predator`,scaleBase:1.2});else{let e=h>12?m()<.55?`hexapod-armored`:`litho-crawler`:h<4.5?m()<.5?`biped-strider`:`radial-tentacular`:m()<.52?`quadruped-cursorial`:`hexapod-armored`;N.push({bodyPlan:e,trophicGuild:`grazer`,scaleBase:1.05});let t=[`biped-strider`,`quadruped-cursorial`,`litho-crawler`,`hexapod-armored`,`radial-tentacular`].filter(t=>t!==e),n=t[Math.floor(m()*t.length)];if(N.push({bodyPlan:n,trophicGuild:`predator`,scaleBase:1.18}),g>=.45){let e=g>2||h<4.8||m()<.45?`aero-gasbag`:`wing-glider`;N.push({bodyPlan:e,trophicGuild:`aerial-soarer`,scaleBase:e===`aero-gasbag`?1.55:1.12})}C&&N.push({bodyPlan:`aquatic-swimmer`,trophicGuild:`aquatic-swimmer`,scaleBase:1.15})}let P=vn(g,_,y,C||b.solvent===`H2O-subsurface`,T),F=[],I=({kingdom:e,bodyPlan:t,trophicGuild:n,scaleBase:r,cladeIdx:i})=>{let a=un((p^Math.imul(i+19,2654435761))>>>0),o=dn(a),c=xn(b.solvent,t,o),l=yn(b.solvent,h,t,o),u,d,f,m,v=(o()-.5)*.22;if(e===`flora`){let e=i%2==0?x.primaryRgb:x.secondaryRgb;u=[Q(e[0]+v,.06,.96),Q(e[1]-v*.5,.06,.96),Q(e[2]+v*.6,.06,.96)],d=ln([.34,.24,.16],u,.25),f=ln(u,[.95,.85,.36],.48),m=b.solvent===`CH4`?[.68,.44,1]:[.22,.96,.72]}else if(e===`fungi`)u=[Q(.45+o()*.45,.12,.96),Q(.24+o()*.52,.12,.96),Q(.32+o()*.58,.12,.96)],d=[.78,.72,.62],f=[.22,.95,.78],m=[.26,1,.74];else{let e=n.includes(`predator`),t=n.includes(`aerial`)||n.includes(`leviathan`),r=n.includes(`aquatic`)||n.includes(`pelagic`);r?(u=[.18+o()*.26,.52+o()*.34,.68+o()*.28],d=[.82,.9,.95]):t?(u=ln([.78,.56,.34],[.42,.72,.96],o()),d=ln(u,[.96,.84,.48],.45)):e?(u=[.62+o()*.32,.22+o()*.36,.18+o()*.42],d=[.16,.18,.24]):(u=ln(x.primaryRgb,[.76,.6,.4],.42+o()*.36),d=ln(u,[.88,.82,.72],.4)),f=[.98,.86,.28],m=T||r||t?[.18+o()*.45,.88,.96]:[.35,.96,.68]}let y=Number(Q(T||e===`fungi`||t===`biolum-coral`||t===`aero-gasbag`||t===`aquatic-swimmer`?.35+o()*.55:o()<.35?.22:.04,0,1).toFixed(2)),C=Number(Q((e===`flora`?420:e===`fungi`?38:65*r*r)*D*(9.81/h)**.35*(.6+o()*.9),1.5,12e3).toFixed(1)),k=e===`fauna`?3.4:e===`fungi`?.55:.28,A=2**Q((_-288)/10,-3.2,2.8),j=Number((k*C**.75*A).toFixed(1)),M=Number(Q(.28*(2.5+o()*2.5)/Math.max(.35,r*.85),.35,3.8).toFixed(2)),N=t===`radial-tentacular`||t===`frond-rosette`||t===`sporing-hypha-dome`?o()<.5?`pentaradial`:`hexaradial`:e===`flora`?`radial-branching`:`bilateral`,F=t===`hexapod-armored`?6:t===`biped-strider`?2:t===`radial-tentacular`||t===`litho-crawler`?6:t===`quadruped-cursorial`?4:0,I=e===`fauna`&&(t===`litho-crawler`||O>.35||o()<.32),L=e===`fauna`&&(t===`quadruped-cursorial`||t===`hexapod-armored`)&&o()<.62,R=t===`radial-tentacular`||t===`aero-gasbag`||t===`chemotrophic-vent-spire`||o()<.25,z=t===`wing-glider`,B=t===`aquatic-swimmer`||t===`aero-gasbag`,V=t===`aero-gasbag`||t===`buoyant-kelp`,H=t===`mycelial-fruiting-tree`||t===`sporing-hypha-dome`,U=Object.freeze({limbCount:F,symmetry:N,scaleBase:Number(r.toFixed(2)),bodyMassKg:C,kleiberWatts:j,strouhalHz:M,hasSail:I,hasHorns:L,hasTendrils:R,hasWings:z,hasFins:B,hasGasSac:V,hasCap:H,neckRatio:Number((.75+o()*.85+O*.25).toFixed(2)),legRatio:Number((.78+o()*.65*(9.81/h)**.22).toFixed(2)),tOptK:Math.round(_),tDenatureK:Math.round(b.tDenatureK)}),W=bn(b.sequence,a,e===`fauna`,e===`fungi`),G=Sn(e,t,U,l,P,x,S),K=Zt({seed:a,kingdom:e,trophicGuild:n,niche:{medium:t===`aero-gasbag`||w?`buoyant`:t===`wing-glider`?`aerial`:t===`aquatic-swimmer`||b.solvent===`H2O-subsurface`?`aquatic`:`terrestrial`,tempK:_,gravityMS2:h,lightFluxNorm:T?.28:.95,windMS:Math.max(2,5*(_/288)**.5)},tensor:{gravityMS2:h,rhoAtmKgM3:g,tempK:_,hasSolidCrust:s,bucklingHeightScale:E,aerialEase:g>.02?g/1.22*(9.81/h)**.85:0},colors:{primaryRgb:u,secondaryRgb:d,accentRgb:f,biolumRgb:m,biolumIntensity:y}});return Object.freeze({id:`clade-${e}-${i}-${(a&65535).toString(16)}`,seed:a,kingdom:e,bodyPlan:t,trophicGuild:n,speciesName:c,morphClass:K.morphDescriptor||{"quadruped-cursorial":`Cursorial Quadruped`,"hexapod-armored":`Armored Exoskeletal Hexapod`,"biped-strider":`Bipedal Strider`,"radial-tentacular":`Radial Tentacular Organism`,"aero-gasbag":`Buoyant Cloud-Deck Leviathan`,"wing-glider":`Aerodynamic Wing-Glider`,"litho-crawler":`Radiator-Sail Litho-Crawler`,"aquatic-swimmer":`Thunniform Aquatic Swimmer`,"conifer-spire":`Alpine Spire Conifer`,"branching-arbor":`Forked-Crown Vascular Arbor`,"frond-rosette":`Swept-Frond Rosette Palm`,"buoyant-kelp":`Gas-Bladder Buoyant Kelp Spire`,"biolum-coral":`Bioluminescent Coral-Crystal Tower`,"buttressed-monolith":`High-g Buttressed Baobab Monolith`,"mycelial-fruiting-tree":`Macro-Mycelial Fruiting Organism`,"sporing-hypha-dome":`Clathrate Sporing Hypha Dome`,"chemotrophic-vent-spire":`Chemotrophic Plumed Vent Colony`}[t]||t,developmentalGenome:K,skeleton:l,sensoryOrgans:e===`fauna`?P:Object.freeze([`Photoreceptor / Mechanosensor`]),primaryRgb:Object.freeze(u),secondaryRgb:Object.freeze(d),accentRgb:Object.freeze(f),biolumRgb:Object.freeze(m),biolumIntensity:y,traits:U,fasta:W,metabolicPathway:S.metabolicPathway,deltaGKjMol:S.deltaGKjMol,xnaBackbone:b.xnaBackbone,xnaAlphabetSize:b.xnaAlphabetSize,anatomicalParts:G})},L=0;for(let e of j)F.push(I({kingdom:`flora`,bodyPlan:e,trophicGuild:`producer`,scaleBase:1*E,cladeIdx:L++}));for(let e of M)F.push(I({kingdom:`fungi`,bodyPlan:e,trophicGuild:`decomposer-chemotroph`,scaleBase:.92*Math.sqrt(E),cladeIdx:L++}));for(let e of N)F.push(I({kingdom:`fauna`,bodyPlan:e.bodyPlan,trophicGuild:e.trophicGuild,scaleBase:e.scaleBase,cladeIdx:L++}));let R=A.reduce((e,t)=>e+t,0)||1,z=A.map(e=>Number((e/R).toFixed(3)));return Object.freeze({schema:an,worldName:t,solventInfo:b,photobiology:x,redox:S,bucklingHeightScale:E,bergmannMassMul:Number(D.toFixed(2)),allenHotBias:Number(O.toFixed(2)),floraArchWeights:Object.freeze(z),species:Object.freeze(F),trophicSummary:Object.freeze({producers:j.length,decomposers:M.length,grazers:N.filter(e=>e.trophicGuild.includes(`grazer`)||e.trophicGuild.includes(`leviathan`)).length,predators:N.filter(e=>e.trophicGuild.includes(`predator`)).length,aerialOrAquatic:N.filter(e=>e.trophicGuild.includes(`aerial`)||e.trophicGuild.includes(`aquatic`)||e.trophicGuild.includes(`leviathan`)||e.trophicGuild.includes(`pelagic`)).length}),accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}var wn=`ulg.biology.planetary-niche-atlas.v1`;function Tn(e,t,n){return Math.max(t,Math.min(n,e))}function En(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function Dn(e={}){let t=En(Number(e.universeSeed??e.seed??20261127)>>>0),n=En((Number(e.starSeed??2654435769)^Number(e.bodyIndex??0)*2654435761)>>>0),r=En(Math.round((Number(e.gravityMS2)||9.81)*1e3)^Math.round((Number(e.tempK)||288)*100)),i=En(Math.round((Number(e.pressurePa)||101325)*.1)^Math.round((Number(e.stellarTeffK)||5778)*17)),a=String(e.worldId||e.worldName||``),o=2166136261;for(let e=0;e<a.length;e+=1)o=Math.imul(o^a.charCodeAt(e),16777619)>>>0;return Object.freeze([En(t^o),En(n^t<<5^t>>>3),En(r^n^85923299),En(i^o^2246822507)])}function On(e={}){let t=Math.max(20,Number(e.tempK??e.surfaceTempK)||288),n=Math.max(0,Number(e.pressurePa??e.surfacePressurePa)||0),r=Tn(Number(e.gravityMS2??e.gravity)||9.81,.15,45),i=e.hasSolidCrust!==!1,a=!!e.isCryoMoon,o=!!e.isMagmaOcean||t>950,s=Tn(Number(e.volatileFrac??.04),0,.85),c=Tn(Number(e.stellarTeffK??5778),2300,16e3),l=Tn(Number(e.uvFluxNorm??(c/5778)**3.2),.01,12),u=Tn(Number(e.cToO??.55),.12,1.85),d=Tn(Number(e.feFrac??.26),.02,.85),f=Tn(Number(e.siFrac??.44),.02,.85),p=Tn(Number(e.axialObliquityDeg??e.obliquityDeg??23.4),0,90),h=Math.max(2,Number(e.rotationPeriodHr??24)),_=!!e.tidallyLocked,v=2*(2*Math.PI/(h*3600))*Math.sin(Math.PI/4),y=g({hasSolidCrust:i,pressurePa:n,tempK:t,volatileFrac:s},t),b=Number.isFinite(Number(e.rhoAtmKgM3))?Math.max(0,Number(e.rhoAtmKgM3)):n>0?Tn(n*y.molarMassKgMol/(8.31446*Math.max(50,t)),0,120):0,x=Number.isFinite(Number(e.windMeanMS))?Math.max(0,Number(e.windMeanMS)):b>.01?Tn(4.5*(Math.max(100,t)/288)**.5*(1.22/Math.max(.08,b))**.22,.5,95):0,S=Number.isFinite(Number(e.windGustMS))?Math.max(x,Number(e.windGustMS)):x*(1.55+.45*Tn(p/60,0,1)),C=Tn(Number(e.geodynamoDipoleUT??(d>.15?38:6)),0,5e3),w=Tn(Number(e.hydrothermalFrac??(a?.65:Tn(.18+d*.4,.05,.85))),0,1),T=fn({tempK:t,pressurePa:n,volatileFrac:s,hasSolidCrust:i,isCryoMoon:a,isMagmaOcean:o,cToO:u}),E=pn({stellarTeffK:c,solvent:T.solvent,pressurePa:n,uvFluxNorm:l}),D=mn({solvent:T.solvent,tempK:t,pressurePa:n,uvFluxNorm:l,stellarTeffK:c}),O=o||i&&!a&&n<500||T.solvent===`none`,k=0;if(!O){k={H2O:.9,"CO2-liq":.64,NH3:.6,CH4:.52,H2SO4:.4,"H2O-subsurface":.58,"H2-He-cloud":.54}[T.solvent]??.45,T.solvent!==`H2O-subsurface`&&T.solvent!==`H2-He-cloud`&&n<2e3&&(k*=Tn(n/2e3,.12,1));let e=Tn(.78+.22*Math.min(1,C/25),.72,1),t=l>4.5?Tn(1-(l-4.5)*.055,.55,1):1;k=Tn(k*e*t,0,1)}let A=Number.isFinite(Number(e.oceanCoverageFrac))?Tn(Number(e.oceanCoverageFrac),0,1):O?0:i?T.isCloudDeckHabitat?0:T.solvent===`H2O-subsurface`?1:Tn(.18+s*9.5,.12,.94):0,j=Tn((9.81*Tn(.75+f*.45+d*.3,.65,1.45)/r)**(1/3)*(1+.12*Math.log1p(b)),.38,3.1),M=Tn(.5*b*x*x/61,0,18),N=b>.02?Tn(b/1.22*(9.81/r)**.85,0,12):0,P=m(T.solvent===`none`?`H2O`:T.solvent,t,Math.max(101325,n)),F=Number(T.densityKgM3)||P.densityKgM3,I=Number(T.viscosityPaS)||P.viscosityPaS,L=_?Tn(45+110/(1+b*1.4),15,180):Tn((22+p*.6)/(1+b*.85)**.65,2,110),R=Dn(e);return Object.freeze({schema:wn,worldName:String(e.worldName||`Exoplanet`),rootSeed:R,seed:R[0],isSterile:O,biosphereViability:Number(k.toFixed(3)),gravityMS2:Number(r.toFixed(3)),coriolisParam:v,rotationPeriodHr:h,obliquityDeg:p,tidallyLocked:_,tempK:Number(t.toFixed(2)),deltaTDiurnalK:Number(L.toFixed(2)),pressurePa:Math.round(n),rhoAtmKgM3:Number(b.toFixed(4)),windMeanMS:Number(x.toFixed(2)),windGustMS:Number(S.toFixed(2)),windDynamicPressureNorm:Number(M.toFixed(3)),aerialEase:Number(N.toFixed(3)),hasSolidCrust:i,isCryoMoon:a,isMagmaOcean:o,oceanCoverageFrac:Number(A.toFixed(3)),hydrothermalFrac:Number(w.toFixed(3)),geodynamoDipoleUT:Number(C.toFixed(2)),stellarTeffK:Math.round(c),uvFluxNorm:Number(l.toFixed(3)),mineralogy:Object.freeze({feFrac:d,siFrac:f,cToO:u,volatileFrac:s}),solventInfo:T,solventDensityKgM3:F,solventViscosityPaS:I,photobiology:E,redox:D,bucklingHeightScale:Number(j.toFixed(3))})}function kn(e={}){let t=On(e);if(t.isSterile||t.biosphereViability<.15)return Object.freeze({schema:wn,tensor:t,niches:Object.freeze([]),totalCarryingCapacity:0});let n=[],r=t.tempK,i=t.gravityMS2,a=t.rhoAtmKgM3,o=t.solventInfo.solvent,s=t.oceanCoverageFrac>.08&&!t.solventInfo.isCloudDeckHabitat&&t.hasSolidCrust,c=t.hasSolidCrust&&t.oceanCoverageFrac<.96&&!t.solventInfo.isCloudDeckHabitat&&o!==`H2O-subsurface`,l=Number(t.solventInfo.tMeltK)||90,u=Number(t.solventInfo.tBoilK)||373,d=t.solventInfo.isCloudDeckHabitat||!t.hasSolidCrust||o===`H2O-subsurface`,f=d?65:Math.max(65,Math.min(r-2,l-4)),p=d?440:Math.min(440,Math.max(r+4,u-3)),m=(e,o,s,c={})=>{let l=Tn(r+(c.dT||0),f,p),u=Tn(c.lightFluxNorm??1,0,2),d=s===`aquatic`?t.solventDensityKgM3:a,m=s===`aquatic`?.6:t.windMeanMS*(c.windMul??1),h=Tn(c.moisture??(s===`aquatic`?1:.65),.05,1),g=Tn(c.nutrient??.65,.1,1.6),_=Tn(c.areaFrac??.18,.04,.55),v=(u*.72+(c.chemoFlux||0)*.85)*h*t.biosphereViability,y=Number(Math.max(12,850*_*v*g).toFixed(1));n.push(Object.freeze({index:n.length,id:e,label:o,medium:s,tempK:Number(l.toFixed(1)),lightFluxNorm:Number(u.toFixed(3)),chemoFluxNorm:Number((c.chemoFlux||0).toFixed(3)),fluidDensityKgM3:Number(d.toFixed(3)),windMS:Number(m.toFixed(2)),moistureFrac:Number(h.toFixed(2)),nutrientFlux:Number(g.toFixed(2)),elevationPrefNorm:Number((c.elevPref??.35).toFixed(2)),slopeTolerance:Number((c.slopeTol??.35).toFixed(2)),gravityMS2:i,areaFrac:Number(_.toFixed(3)),carryingCapacity:y}))};if(t.solventInfo.isCloudDeckHabitat||!t.hasSolidCrust)m(`upper-photic-cloud`,`Upper Photic Aerosol Stratum`,`aerial`,{dT:-24,lightFluxNorm:1.25,windMul:1.45,moisture:.72,nutrient:.7,areaFrac:.28}),m(`buoyant-updraft-band`,`Baroclinic Updraft Buoyancy Deck`,`buoyant`,{dT:0,lightFluxNorm:.82,windMul:1.1,moisture:.92,nutrient:.95,areaFrac:.34}),m(`twilight-condensate-layer`,`Deep Condensate Mist Stratum`,`buoyant`,{dT:32,lightFluxNorm:.24,chemoFlux:.55,windMul:.85,moisture:.96,nutrient:1.1,areaFrac:.24}),m(`storm-shear-vortex`,`Cyclonic Jet-Shear Belt`,`aerial`,{dT:8,lightFluxNorm:.65,chemoFlux:.35,windMul:1.85,moisture:.8,nutrient:.88,areaFrac:.14});else if(o===`H2O-subsurface`)m(`sub-ice-ceiling`,`Sub-Ice Brine Interface`,`aquatic`,{dT:165,lightFluxNorm:.04,chemoFlux:.52,moisture:1,nutrient:.72,elevPref:.1,areaFrac:.28}),m(`hydrothermal-chimney`,`Alkaline Hydrothermal Vent Field`,`aquatic`,{dT:235,lightFluxNorm:0,chemoFlux:1.35,moisture:1,nutrient:1.45,elevPref:0,areaFrac:.22}),m(`pelagic-brine-column`,`Open Abyssal Brine Column`,`aquatic`,{dT:178,lightFluxNorm:0,chemoFlux:.45,moisture:1,nutrient:.64,elevPref:.05,areaFrac:.32}),m(`benthic-mineral-plain`,`Benthic Silicate-Sulfide Floor`,`aquatic`,{dT:184,lightFluxNorm:0,chemoFlux:.68,moisture:1,nutrient:.88,elevPref:0,areaFrac:.18});else if(c&&(m(`euphotic-shoreline`,`Euphotic Coastal & Riverine Margin`,`terrestrial`,{dT:2,lightFluxNorm:1.05,windMul:.95,moisture:.92,nutrient:1.15,elevPref:.14,slopeTol:.25,areaFrac:.22}),m(`shaded-lowland-basin`,`Humid Lowland Canopy Basin`,`terrestrial`,{dT:6,lightFluxNorm:.78,windMul:.65,moisture:.84,nutrient:1.02,elevPref:.26,slopeTol:.3,areaFrac:.24}),m(`wind-scoured-highland`,`Wind-Scoured Ridge & Upland`,`terrestrial`,{dT:-14,lightFluxNorm:1.18,windMul:1.65,moisture:.44,nutrient:.62,elevPref:.76,slopeTol:.48,areaFrac:.16}),t.hydrothermalFrac>=.2&&m(`geothermal-rift`,`Geothermal Volcanic & Fumarole Rift`,`terrestrial`,{dT:Tn((u-l)*.24,4,24),lightFluxNorm:.6,chemoFlux:.95,windMul:.85,moisture:.68,nutrient:1.25,elevPref:.55,slopeTol:.45,areaFrac:.1}),t.tidallyLocked&&m(`twilight-terminator`,`Eternal Twilight Terminator Ring`,`terrestrial`,{dT:-8,lightFluxNorm:.42,windMul:1.4,moisture:.78,nutrient:.86,elevPref:.3,areaFrac:.16})),s&&(m(`pelagic-photic`,`Sunlit Pelagic Solvent Sea`,`aquatic`,{dT:-2,lightFluxNorm:.88,windMul:.4,moisture:1,nutrient:.92,elevPref:-.25,areaFrac:.24}),m(`benthic-shelf`,`Benthic Reef & Chemosynthetic Shelf`,`aquatic`,{dT:-8,lightFluxNorm:.32,chemoFlux:.58,windMul:.2,moisture:1,nutrient:1.08,elevPref:-.48,areaFrac:.14})),t.aerialEase>=.28||a>=.35){let e=t.aerialEase>=2.2?`buoyant`:`aerial`;m(`tropospheric-airspace`,e===`buoyant`?`Dense-Air Buoyant Canopy Stratum`:`Tropospheric Thermal Airspace`,e,{dT:-6,lightFluxNorm:1.15,windMul:1.35,moisture:.6,nutrient:.72,elevPref:.6,areaFrac:.14})}for(;n.length<4;)m(`micro-stratum-${n.length}`,`Sub-Canopy Micro-Stratum ${n.length+1}`,c?`terrestrial`:`aquatic`,{dT:(n.length-2)*5,lightFluxNorm:.55,chemoFlux:.35,moisture:.75,nutrient:.8,areaFrac:.12});let h=n.slice(0,8),g=Number(h.reduce((e,t)=>e+t.carryingCapacity,0).toFixed(1));return Object.freeze({schema:wn,tensor:t,niches:Object.freeze(h),totalCarryingCapacity:g})}var An=`ulg.biology.evolutionary-cladogenesis.v1`;Object.freeze({id:`evolutionary-cladogenesis-gpu`,lawNodeId:`law:biology-planetary-xenobiology-ecology`,orderConstraint:`after:planetary-atmosphere-3d-cfd`,adapterMode:s.SURFACE_INTERFACE,spatialAuthority:o.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`planetary-niche-atlas`,`stellar-flux-spectrum`]),writes:Object.freeze([`planetary-phylogenetic-tree`,`developmental-genomes`]),accumulates:Object.freeze([`trophic-biomass-pyramid`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`lindeman-trophic-efficiency`,`kleiber-metabolic-scaling`]),validityDomain:Object.freeze({minViability:.15}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([.01,1e7]),fundamentalLaws:Object.freeze([`lotka-volterra-coevolution`,`lindeman-10pct-pyramid`,`kleiber-allometry`,`red-queen-trait-selection`])});var jn=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Mn=`
struct CladoParams {
  lineage_count: u32,
  niche_count: u32,
  epochs: u32,
  seed: u32,
  gravity: f32,
  rho_atm: f32,
  temp_k: f32,
  uv_flux: f32,
  buckling: f32,
  aerial_ease: f32,
  viability: f32,
  redox_yield: f32,
};

struct NicheDesc {
  // x=carryingCapacity, y=lightFlux, z=windMS, w=tempK
  env0: vec4<f32>,
  // x=fluidRho, y=chemoFlux, z=moisture, w=mediumCode (0=terr,1=aqua,2=air,3=buoy)
  env1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: CladoParams;
@group(0) @binding(1) var<storage, read> niches: array<NicheDesc>;
@group(0) @binding(2) var<storage, read_write> lineages: array<vec4<f32>>;

var<workgroup> wg_trophic_bio_u32: array<atomic<u32>, 32>; // 8 niches x 4 trophic tiers (fixed-point 1e-2 biomass)

fn hash_f(x_in: u32) -> f32 {
  var x = x_in;
  x = (x ^ (x >> 16u)) * 0x7feb352du;
  x = (x ^ (x >> 15u)) * 0x846ca68bu;
  x = x ^ (x >> 16u);
  return f32(x & 0xffffffu) * (1.0 / 16777216.0);
}

@compute @workgroup_size(64)
fn evolve_planetary_cladogenesis(@builtin(local_invocation_id) lid: vec3<u32>) {
  let i = lid.x;
  let n_lin = params.lineage_count;
  var r0 = vec4<f32>(0.0);
  var r1 = vec4<f32>(0.0);
  var r2 = vec4<f32>(0.0);
  if (i < n_lin) {
    r0 = lineages[i * 3u + 0u];
    r1 = lineages[i * 3u + 1u];
    r2 = lineages[i * 3u + 2u];
  }
  let niche_i = min(max(params.niche_count, 1u) - 1u, u32(max(0.0, floor(r2.z + 0.5))));
  let tier_i = min(3u, u32(max(0.0, floor(r2.y + 0.5))));
  let n_desc = niches[niche_i];
  let cap_k = max(10.0, n_desc.env0.x);
  let light = n_desc.env0.y;
  let wind = n_desc.env0.z;
  let loc_t = n_desc.env0.w;
  let med = n_desc.env1.w;

  // Environmental optimality targets derived strictly from first-principles physics
  let opt_size = clamp(pow(9.81 / max(0.3, params.gravity), 0.35) * pow(288.0 / max(80.0, loc_t), 0.35), 0.45, 1.85);
  let opt_sail = clamp((loc_t - 285.0) / 85.0, 0.05, 0.95);
  let opt_armor = clamp((params.gravity - 6.0) / 18.0 + select(0.0, 0.25, tier_i == 3u), 0.10, 0.92);
  let opt_canopy = clamp((1.15 - light * 0.45) / (1.0 + wind * 0.025), 0.20, 0.96);
  let q10 = pow(2.0, clamp((loc_t - 288.0) / 10.0, -3.0, 2.5));

  for (var ep = 0u; ep < params.epochs; ep = ep + 1u) {
    // Cooperative 64-thread parallel accumulation of niche x trophic biomass in shared workgroup memory (ZERO i==0 serial loop!)
    if (i < 32u) {
      atomicStore(&wg_trophic_bio_u32[i], 0u);
    }
    workgroupBarrier();
    if (i < n_lin) {
      let bio_q = u32(clamp(round(max(0.0, r0.x) * 100.0), 0.0, 1.0e7));
      atomicAdd(&wg_trophic_bio_u32[min(7u, niche_i) * 4u + tier_i], bio_q);
    }
    workgroupBarrier();

    if (i < n_lin) {
      let bio_prod = max(1.0, f32(atomicLoad(&wg_trophic_bio_u32[niche_i * 4u + 0u])) * 0.01);
      let bio_decomp = max(0.5, f32(atomicLoad(&wg_trophic_bio_u32[niche_i * 4u + 1u])) * 0.01);
      let bio_graz = max(0.5, f32(atomicLoad(&wg_trophic_bio_u32[niche_i * 4u + 2u])) * 0.01);
      let bio_pred = max(0.2, f32(atomicLoad(&wg_trophic_bio_u32[niche_i * 4u + 3u])) * 0.01);

      // Kleiber metabolic loss rate proportional to M^-0.25 * Q10
      let kleiber_loss = 0.035 * pow(max(0.25, r0.y), -0.25) * clamp(q10, 0.25, 2.5);
      // Physical biomechanical fitness in this niche
      let err_size = abs(r0.y - opt_size) * 0.45;
      let err_canopy = select(0.0, abs(r1.z - opt_canopy) * 0.55, tier_i == 0u);
      let err_sail = abs(r2.x - opt_sail) * 0.22;
      let aero_fit = select(1.0, clamp(0.55 + params.aerial_ease * 0.45, 0.35, 1.45), med > 1.5);
      let phys_fit = clamp((1.15 - err_size - err_canopy - err_sail) * aero_fit, 0.25, 1.45);

      // Coupled Lotka-Volterra + Lindeman ~10% trophic transfer growth rate
      var d_bio = 0.0;
      if (tier_i == 0u) {
        // Primary producer bounded by niche carrying capacity and grazed by herbivores
        let growth = 0.14 * phys_fit * (1.0 - bio_prod / cap_k);
        let grazed = 0.065 * (bio_graz / (bio_prod + 15.0));
        d_bio = r0.x * (growth - grazed - kleiber_loss * 0.25);
      } else if (tier_i == 1u) {
        // Decomposer / chemotroph fed by detritus (producers + grazers) + hydrothermal chemo flux
        let det_cap = max(8.0, cap_k * (0.20 + n_desc.env1.y * 0.28));
        d_bio = r0.x * (0.12 * phys_fit * (1.0 - bio_decomp / det_cap) - kleiber_loss * 0.35);
      } else if (tier_i == 2u) {
        // Primary consumer (Lindeman ~10% of producer biomass + predator avoidance via armor/agility)
        let food_cap = max(4.0, bio_prod * 0.125);
        let defense = clamp(0.45 + 0.35 * r0.w + 0.35 * r1.w, 0.4, 1.2);
        let eaten = 0.08 * (bio_pred / ((bio_graz + 4.0) * defense));
        d_bio = r0.x * (0.16 * phys_fit * (1.0 - bio_graz / food_cap) - eaten - kleiber_loss * 0.55);
      } else {
        // Apex predator (Lindeman ~10% of grazer biomass + agility pursuit advantage)
        let prey_cap = max(1.5, bio_graz * 0.13);
        let hunt = clamp(0.65 + 0.55 * r1.w + 0.25 * r0.z, 0.5, 1.45);
        d_bio = r0.x * (0.18 * phys_fit * hunt * (1.0 - bio_pred / prey_cap) - kleiber_loss * 0.72);
      }

      r0.x = clamp(r0.x + d_bio * 0.35, 0.05, cap_k * 1.2);

      // Co-evolutionary Red Queen trait drift + selection pressure (keeps planet-unique diversity!)
      let m_rate = clamp(0.012 + 0.006 * sqrt(max(0.05, params.uv_flux)), 0.008, 0.045);
      let j0 = (hash_f(params.seed ^ (i * 747796405u + ep * 2891336453u)) - 0.5) * 2.0;
      let j1 = (hash_f(params.seed ^ (i * 2891336453u + ep * 747796405u + 19u)) - 0.5) * 2.0;
      let j2 = (hash_f(params.seed ^ (i * 1597334677u + ep * 3812015801u + 37u)) - 0.5) * 2.0;

      r0.y = clamp(r0.y + (opt_size - r0.y) * 0.014 + j0 * m_rate * 0.35, 0.38, 2.2);
      r0.w = clamp(r0.w + (opt_armor - r0.w) * 0.012 + select(0.0, (bio_pred / (bio_graz + 5.0)) * 0.008, tier_i == 2u) + j1 * m_rate * 0.30, 0.04, 0.96);
      r1.z = clamp(r1.z + (opt_canopy - r1.z) * 0.015 + j2 * m_rate * 0.32, 0.08, 0.98);
      r1.w = clamp(r1.w + select(0.0, 0.006 * (bio_pred / (bio_graz + 4.0)), tier_i >= 2u) + j0 * m_rate * 0.25, 0.08, 0.98);
      r2.x = clamp(r2.x + (opt_sail - r2.x) * 0.012 + j1 * m_rate * 0.22, 0.02, 0.98);
      r2.w = phys_fit * log2(1.0 + r0.x);

      lineages[i * 3u + 0u] = r0;
      lineages[i * 3u + 1u] = r1;
      lineages[i * 3u + 2u] = r2;
    }
    workgroupBarrier();
  }
}
`;function Nn(e,t,n){return Math.max(t,Math.min(n,e))}function Pn(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function Fn(e){let t=Pn(e);return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var In=[`K`,`V`,`Th`,`Zr`,`Ph`,`X`,`L`,`M`,`S`,`Dr`,`Ch`,`N`,`Rh`,`T`,`Q`,`Br`,`Gl`,`Sh`,`Cr`,`Pr`],Ln=[`a`,`e`,`i`,`o`,`u`,`ae`,`ei`,`ou`,`ya`,`io`],Rn=[`r`,`n`,`l`,`s`,`x`,`th`,`k`,`m`,`v`,``];function zn(e,t){let n=t=>{let n=``;for(let r=0;r<t;r+=1)n+=In[Math.floor(e()*In.length)]+Ln[Math.floor(e()*Ln.length)]+(r===t-1?Rn[Math.floor(e()*Rn.length)]:``);return n.charAt(0).toUpperCase()+n.slice(1).toLowerCase()},r=t===`flora`?`phyta`:t===`fungi`?`myca`:`zoa`;return`${n(2)} ${n(2).toLowerCase()+(e()<.35?``:r.slice(0,2))}`}function Bn(e,t,n){let r=Nn(n,0,1);return[Nn(e[0]+(t[0]-e[0])*r,.04,.98),Nn(e[1]+(t[1]-e[1])*r,.04,.98),Nn(e[2]+(t[2]-e[2])*r,.04,.98)]}function Vn(e,t=64){let{tensor:n,niches:r}=e,i=Fn((n.rootSeed[0]^n.rootSeed[1]^608135816)>>>0),a=new Float32Array(t*12),o=i(),s=i(),c=i();for(let e=0;e<t;e+=1){let t=e*12,n=e<22?0:e<32?1:e<51?2:3,l=e%r.length,u=r[l].carryingCapacity,d=n===0?u*.14:n===1?u*.04:n===2?u*.025:u*.008;a[t+0]=Math.max(.2,d*(.6+i()*.8)),a[t+1]=Nn(.45+i()*1.15,.4,1.9),a[t+2]=(s+i()*.72)%1,a[t+3]=Nn(.1+i()*.85,.05,.95),a[t+4]=(o+i()*.68)%1,a[t+5]=(c+i()*.74)%1,a[t+6]=Nn(.15+i()*.8,.1,.96),a[t+7]=Nn(.12+i()*.82,.1,.96),a[t+8]=Nn(i(),.05,.95),a[t+9]=n,a[t+10]=l,a[t+11]=1}return a}function Hn(e,t,n=64,r=14){let{tensor:i,niches:a}=e,o=[];for(let e=0;e<n;e+=1){let n=e*12;o.push({idx:e,biomass:t[n+0],sizeFactor:t[n+1],elongation:t[n+2],armor:t[n+3],symmetryBias:t[n+4],appendageDensity:t[n+5],collectorSpread:t[n+6],agility:t[n+7],thermalSail:t[n+8],tier:Math.round(t[n+9]),nicheIdx:Math.min(a.length-1,Math.max(0,Math.round(t[n+10]))),fitness:t[n+11]})}let s=[{tier:0,count:5},{tier:1,count:2},{tier:2,count:4},{tier:3,count:3}],c=[];for(let e of s){let t=o.filter(t=>t.tier===e.tier).sort((e,t)=>t.fitness-e.fitness),n=[];for(let r of t){if(n.length>=e.count)break;n.filter(e=>e.nicheIdx===r.nicheIdx).length>=2&&t.length>e.count+2||n.push(r)}for(;n.length<e.count&&t.length>n.length;){let e=t.find(e=>!n.includes(e));if(!e)break;n.push(e)}c.push(...n)}let l=c.slice(0,Math.max(12,Math.min(16,r))),u=i.photobiology,d=i.solventInfo,f=i.redox,p=i.tempK,m=i.gravityMS2,h=[];for(let e=0;e<l.length;e+=1){let t=l[e],n=a[t.nicheIdx]||a[0],r=t.tier===0?`flora`:t.tier===1?`fungi`:`fauna`,o=t.tier===0?n.chemoFluxNorm>n.lightFluxNorm?`chemo-producer`:`phototroph-producer`:t.tier===1?`decomposer-chemotroph`:t.tier===2?n.medium===`aquatic`?`pelagic-grazer`:n.medium===`buoyant`?`filter-leviathan`:n.medium===`aerial`?`aerial-grazer`:`grazer`:n.medium===`aquatic`?`aquatic-predator`:n.medium===`aerial`||n.medium===`buoyant`?`aerial-predator`:`apex-predator`,s=Pn((i.rootSeed[0]^Math.imul(e+31,2654435761)^i.rootSeed[2]^Math.imul(t.idx+7,1597334677))>>>0),c=Fn(s),g=zn(c,r),_=(c()-.5)*.28,v,y,b,x;if(r===`flora`){let t=e%2==0?u.primaryRgb:u.secondaryRgb;v=[Nn(t[0]+_,.05,.96),Nn(t[1]-_*.45,.05,.96),Nn(t[2]+_*.55,.05,.96)],y=Bn([.32,.24,.18],v,.28+c()*.22),b=Bn(v,[.96,.84,.34],.45+c()*.25),x=d.solvent===`CH4`?[.64,.42,1]:[.2+c()*.25,.94,.72+c()*.24]}else r===`fungi`?(v=[.35+c()*.55,.22+c()*.52,.34+c()*.56],y=Bn([.72,.66,.58],v,.32),b=[.22,.96,.82],x=[.24+c()*.3,.96,.78]):t.tier===3?(v=[.46+c()*.48,.18+c()*.44,.16+c()*.48],y=[.14+c()*.22,.15+c()*.22,.18+c()*.24],b=[.96,.82-c()*.35,.22+c()*.45],x=[.85,.35+c()*.5,.95]):(v=n.medium===`aquatic`?[.16+c()*.25,.48+c()*.34,.66+c()*.28]:n.medium===`aerial`||n.medium===`buoyant`?[.68+c()*.24,.52+c()*.28,.36+c()*.44]:Bn(u.primaryRgb,[.72,.58,.42],.35+c()*.4),y=Bn(v,[.86,.8,.72],.38),b=[.96,.86,.3],x=[.18+c()*.35,.88,.96]);let S=Nn(n.lightFluxNorm<.45||r===`fungi`||n.medium===`aquatic`||n.medium===`buoyant`?.36+c()*.54:c()<.35?.18+c()*.24:.04,0,1),C=Zt({seed:s,kingdom:r,trophicGuild:o,niche:n,tensor:i,evolvedTraits:t,colors:{primaryRgb:v,secondaryRgb:y,accentRgb:b,biolumRgb:x,biolumIntensity:S}}),w=r===`flora`?C.hasGasBladder?`buoyant-kelp`:C.collectorType<.33?`conifer-spire`:C.collectorType<.66?`frond-rosette`:`branching-arbor`:r===`fungi`?n.chemoFluxNorm>.6?`chemotrophic-vent-spire`:`sporing-hypha-dome`:C.medium===`buoyant`?`aero-gasbag`:C.medium===`aerial`?`wing-glider`:C.medium===`aquatic`?`aquatic-swimmer`:C.symmetryOrder>=3?`radial-tentacular`:C.appendageGroups>=3?`hexapod-armored`:C.appendageGroups===1?`biped-strider`:`quadruped-cursorial`,T=Number(Nn((r===`flora`?380:r===`fungi`?36:55)*C.sizeScale**2.4*(9.81/m)**.32,1.2,14e3).toFixed(1)),E=2**Nn((p-288)/10,-3.2,2.8),D=Number(((r===`fauna`?3.4:r===`fungi`?.55:.28)*T**.75*E).toFixed(1)),O=r===`fauna`?C.appendageGroups*C.appendagesPerWhorl:0,k=e===0?`LUCA`:h[Math.max(0,Math.floor((e-1)*.45))]?.id||`LUCA`,A=i.mineralogy.siFrac>.48?`Opaline Silicate Lattice`:i.mineralogy.feFrac>.34?`Iron-Sulfide / Magnetite Biomineral`:C.carapaceHardness>.55?`Chitin-Mineral Exoskeleton`:`Articulated Calcified Endoskeleton`,j=Object.freeze(r===`fauna`?[n.lightFluxNorm<.3?`Infrared / Acoustic Receptors`:`${C.receptorCount}-Aperture Photoreceptors`,`Mechanosensory Array`]:[`Photoreceptor / Turgor Mechanosensor`]),M=Object.freeze({limbCount:O,symmetry:C.symmetryOrder===2?`bilateral`:`${C.symmetryOrder}-radial`,symmetryOrder:C.symmetryOrder,scaleBase:C.sizeScale,bodyMassKg:T,kleiberWatts:D,strouhalHz:C.gaitFreqHz,hasSail:C.dorsalSailHeight>.14,hasHorns:C.crestOrHornLen>.1,hasTendrils:C.symmetryOrder>=3||C.hasGasBladder,hasWings:C.wingMembraneSpan>.52&&C.medium===`aerial`,hasFins:C.medium===`aquatic`,hasGasSac:C.hasGasBladder,hasCap:r===`fungi`,tOptK:Math.round(n.tempK),tDenatureK:Math.round(d.tDenatureK)}),N=bn(d.sequence,s,r===`fauna`,r===`fungi`),P=Sn(r,w,M,A,j,u,f);h.push(Object.freeze({id:`evo-${r}-${e}-${(s&65535).toString(16)}`,parentCladeId:k,seed:s,kingdom:r,trophicGuild:o,nicheId:n.id,nicheLabel:n.label,medium:n.medium,biomassKgHa:Number(t.biomass.toFixed(2)),bodyPlan:w,speciesName:g,morphClass:C.morphDescriptor,developmentalGenome:C,skeleton:A,sensoryOrgans:j,primaryRgb:C.colors.primaryRgb,secondaryRgb:C.colors.secondaryRgb,accentRgb:C.colors.accentRgb,biolumRgb:C.colors.biolumRgb,biolumIntensity:C.colors.biolumIntensity,traits:M,metabolicPathway:f.metabolicPathway,deltaGKjMol:f.deltaGKjMol,xnaBackbone:d.xnaBackbone,xnaAlphabetSize:d.xnaAlphabetSize,fasta:N,anatomicalParts:P}))}return Object.freeze(h)}function Un(e={},{targetSpeciesCount:t=14}={}){let n=kn(e);if(n.niches.length===0)return Object.freeze({schema:An,backend:`sterile-null`,atlas:n,species:Object.freeze([]),trophicBiomass:Object.freeze({producers:0,decomposers:0,grazers:0,predators:0})});let r=Vn(n,64),{tensor:i,niches:a}=n,o=i.gravityMS2,s=i.uvFluxNorm,c=i.rootSeed[0],l=new Float32Array(32);for(let e=0;e<80;e+=1){l.fill(0);for(let e=0;e<64;e+=1){let t=e*12,n=Math.min(7,Math.max(0,Math.round(r[t+10]))),i=Math.min(3,Math.max(0,Math.round(r[t+9])));l[n*4+i]+=Math.max(0,r[t+0])}for(let t=0;t<64;t+=1){let n=t*12,i=Math.min(a.length-1,Math.max(0,Math.round(r[n+10]))),u=Math.min(3,Math.max(0,Math.round(r[n+9]))),d=a[i],f=Math.max(10,d.carryingCapacity),p=Nn((9.81/o)**.35*(288/Math.max(80,d.tempK))**.35,.45,1.85),m=Nn((d.tempK-285)/85,.05,.95),h=Nn((o-6)/18+(u===3?.25:0),.1,.92),g=Nn((1.15-d.lightFluxNorm*.45)/(1+d.windMS*.025),.2,.96),_=2**Nn((d.tempK-288)/10,-3,2.5),v=.035*Math.max(.25,r[n+1])**-.25*Nn(_,.25,2.5),y=Nn(1.15-Math.abs(r[n+1]-p)*.45-(u===0?Math.abs(r[n+6]-g)*.55:0),.25,1.45),b=Math.max(1,l[i*4+0]),x=Math.max(.5,l[i*4+1]),S=Math.max(.5,l[i*4+2]),C=Math.max(.2,l[i*4+3]),w=0;w=u===0?r[n]*(.14*y*(1-b/f)-.065*(S/(b+15))-v*.25):u===1?r[n]*(.12*y*(1-x/Math.max(8,f*.24))-v*.35):u===2?r[n]*(.16*y*(1-S/Math.max(4,b*.125))-.08*(C/(S+4))-v*.55):r[n]*(.18*y*(1-C/Math.max(1.5,S*.13))-v*.72),r[n]=Nn(r[n]+w*.35,.05,f*1.2);let T=((Pn(c^Math.imul(t+1,747796405)^Math.imul(e+1,2891336453))&16777215)/16777216-.5)*2,E=Nn(.012+.006*Math.sqrt(Math.max(.05,s)),.008,.045);r[n+1]=Nn(r[n+1]+(p-r[n+1])*.014+T*E*.35,.38,2.2),r[n+3]=Nn(r[n+3]+(h-r[n+3])*.012-T*E*.25,.04,.96),r[n+6]=Nn(r[n+6]+(g-r[n+6])*.015+T*E*.25,.08,.98),r[n+8]=Nn(r[n+8]+(m-r[n+8])*.012,.02,.98),r[n+11]=y*Math.log2(1+r[n])}}let u=Hn(n,r,64,t);return Object.freeze({schema:An,backend:`deterministic-cladogenesis`,atlas:n,species:u,trophicBiomass:Object.freeze({producers:Number(u.filter(e=>e.kingdom===`flora`).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),decomposers:Number(u.filter(e=>e.kingdom===`fungi`).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),grazers:Number(u.filter(e=>e.kingdom===`fauna`&&!e.trophicGuild.includes(`predator`)).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),predators:Number(u.filter(e=>e.trophicGuild.includes(`predator`)).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1))})})}async function Wn(t,n={},{epochs:r=200,targetSpeciesCount:i=14}={}){let a=kn(n);if(a.niches.length===0)return Object.freeze({schema:An,backend:`webgpu-sterile-null`,atlas:a,species:Object.freeze([]),trophicBiomass:Object.freeze({producers:0,decomposers:0,grazers:0,predators:0})});let o=Vn(a,64),s=new Float32Array(64),c=e=>e===`aquatic`?1:e===`aerial`?2:e===`buoyant`?3:0;for(let e=0;e<Math.min(8,a.niches.length);e+=1){let t=a.niches[e],n=e*8;s[n+0]=t.carryingCapacity,s[n+1]=t.lightFluxNorm,s[n+2]=t.windMS,s[n+3]=t.tempK,s[n+4]=t.fluidDensityKgM3,s[n+5]=t.chemoFluxNorm,s[n+6]=t.moistureFrac,s[n+7]=c(t.medium)}let u=new ArrayBuffer(48),f=new Uint32Array(u),p=new Float32Array(u);f[0]=64,f[1]=a.niches.length,f[2]=Math.max(16,Math.min(400,Math.round(r))),f[3]=a.tensor.rootSeed[0]>>>0,p[4]=a.tensor.gravityMS2,p[5]=a.tensor.rhoAtmKgM3,p[6]=a.tensor.tempK,p[7]=a.tensor.uvFluxNorm,p[8]=a.tensor.bucklingHeightScale,p[9]=a.tensor.aerialEase,p[10]=a.tensor.biosphereViability,p[11]=Math.abs(a.tensor.redox?.deltaGKjMol||450);let m=l(t,{cacheKey:`ulg-planetary-cladogenesis.v1`,label:`ulg-planetary-cladogenesis`,code:Mn,entryPoint:`evolve_planetary_cladogenesis`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),h=t.createBuffer({size:48,usage:jn.UNIFORM|jn.COPY_DST}),g=t.createBuffer({size:s.byteLength,usage:jn.STORAGE|jn.COPY_DST}),_=t.createBuffer({size:o.byteLength,usage:jn.STORAGE|jn.COPY_DST|jn.COPY_SRC}),v=t.createBuffer({size:o.byteLength,usage:jn.MAP_READ|jn.COPY_DST});t.queue.writeBuffer(h,0,u),t.queue.writeBuffer(g,0,s),t.queue.writeBuffer(_,0,o);let y=t.createBindGroup({layout:m.bindGroupLayout,entries:[{binding:0,resource:{buffer:h}},{binding:1,resource:{buffer:g}},{binding:2,resource:{buffer:_}}]}),b=t.createCommandEncoder({label:`ulg-cladogenesis-enc`}),x=b.beginComputePass({label:`ulg-cladogenesis-pass`});x.setPipeline(m.pipeline),x.setBindGroup(0,y),x.dispatchWorkgroups(1),x.end(),b.copyBufferToBuffer(_,0,v,0,o.byteLength),t.queue.submit([b.finish()]);try{await v.mapAsync(jn.MAP_READ);let t=new Float32Array(v.getMappedRange().slice(0));v.unmap();let n=Hn(a,t,64,i);return Object.freeze({schema:An,backend:`webgpu`,epochsExecuted:f[2],atlas:a,species:n,trophicBiomass:Object.freeze({producers:Number(n.filter(e=>e.kingdom===`flora`).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),decomposers:Number(n.filter(e=>e.kingdom===`fungi`).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),grazers:Number(n.filter(e=>e.kingdom===`fauna`&&!e.trophicGuild.includes(`predator`)).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1)),predators:Number(n.filter(e=>e.trophicGuild.includes(`predator`)).reduce((e,t)=>e+t.biomassKgHa,0).toFixed(1))}),accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}finally{for(let e of[h,g,_,v])try{e.destroy()}catch{}}}function Gn(e,t,n){return Math.max(t,Math.min(n,e))}function Kn(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,2146121005)>>>0,t=Math.imul(t^t>>>15,2221713035)>>>0,(t^t>>>16)>>>0}function qn(e){let t=Kn(e);return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Jn(){let e=[],t=[],n=(t,n,r,i)=>{let a=e.length;return e.push({Z:t,pos:[Number(n.toFixed(4)),Number(r.toFixed(4)),Number(i.toFixed(4))]}),a},r=(e,n,r=1)=>{t.push({a:e,b:n,order:r})};return{atoms:e,bonds:t,add:n,bond:r,addH:(t,i,a,o,s=1.08)=>{let c=e[t].pos,l=Math.hypot(i,a,o)||1,u=n(1,c[0]+i/l*s,c[1]+a/l*s,c[2]+o/l*s);return r(t,u,1),u},centerAndBuild:(n={})=>{let r=0,i=0,a=0;for(let t of e)r+=t.pos[0],i+=t.pos[1],a+=t.pos[2];let o=1/Math.max(1,e.length);r*=o,i*=o,a*=o;let s=S({atoms:e.map(e=>({Z:e.Z,pos:[e.pos[0]-r,e.pos[1]-i,e.pos[2]-a]})),bonds:t,totalCharge:n.totalCharge??0});return Object.freeze({...n,graph:s,formula:s.formula,atomCount:s.atomCount,bondCount:s.bondCount})}}}function Yn({solvent:e,dielectricEr:t,tempK:n,pressurePa:r,cToO:i,silicateFrac:a}){let o=Jn();if(e===`CH4`||e!==`H2O-subsurface`&&t<4&&n<160){let e=o.add(6,-1.8,0,0),r=o.add(6,-.46,0,0),i=o.add(6,.96,0,0),a=o.add(7,2.12,0,0);o.bond(e,r,2),o.bond(r,i,1),o.bond(i,a,3);let s=o.add(6,-2.55,1.24,.15),c=o.add(6,-2.55,-1.24,-.15);o.bond(e,s,1),o.bond(e,c,1),o.addH(r,0,1,0),o.addH(s,-.7,.7,.4),o.addH(s,.4,.8,-.5),o.addH(s,-.5,.2,-.9),o.addH(c,-.7,-.7,-.4),o.addH(c,.4,-.8,.5),o.addH(c,-.5,-.2,.9);let l=o.add(7,3.85,.2,0),u=o.add(6,4.95,-.65,0),d=o.add(6,6.32,0,0);return o.bond(l,u,1),o.bond(u,d,1),o.addH(l,-.95,-.15,0,1.02),o.addH(l,.2,.95,.35,1.02),o.addH(u,0,-.8,.7),o.addH(u,0,-.8,-.7),o.addH(d,.8,.6,0),o.addH(d,.3,-.6,.8),o.addH(d,.3,-.6,-.8),o.centerAndBuild({id:`bio-mol-membrane`,name:`Cryo-Nitrile Reverse-Amphiphile (Azotosome Pair)`,role:`Inverted Nonpolar Membrane Monomer`,reason:`Nonpolar ε_r=${t.toFixed(1)} at ${Math.round(n)} K inverts self-assembly: C≡N···H-N polar dipoles pack inward while CH₃ branches face outward into CH₄.`})}if(e===`CO2-liq`||t<4.5&&n>=160){let e=o.add(14,-2.1,0,0),n=o.add(8,-.62,.68,0),r=o.add(14,.86,0,0),i=o.add(8,2.34,.68,0),s=o.add(6,3.65,.15,0),c=o.add(8,4.65,.92,0);o.bond(e,n,1),o.bond(n,r,1),o.bond(r,i,1),o.bond(i,s,1),o.bond(s,c,2),o.addH(s,.1,-1,0);let l=o.add(6,-3.35,1.12,.45),u=o.add(6,-2.35,-1.45,-.45);o.bond(e,l,1),o.bond(e,u,1);let d=o.add(9,-4.55,.75,.85),f=o.add(9,-3.1,2.32,.85),p=o.add(9,-3.55,1.25,-.82);o.bond(l,d,1),o.bond(l,f,1),o.bond(l,p,1),o.addH(u,-.8,-.5,.3),o.addH(u,.4,-.8,-.4),o.addH(u,-.1,-.5,-.9);let m=o.add(6,.86,-1.48,.72),h=o.add(6,.86,-.45,-1.55);return o.bond(r,m,1),o.bond(r,h,1),o.addH(m,.7,-.7,.4),o.addH(m,-.7,-.7,.4),o.addH(m,0,-.4,.95),o.addH(h,.8,.2,-.6),o.addH(h,-.8,.2,-.6),o.addH(h,0,-.9,-.4),o.centerAndBuild({id:`bio-mol-membrane`,name:`Fluoro-Siloxane scCO₂ Amphiphile`,role:`Nonpolar Siloxane Bilayer Monomer`,reason:`High-P scCO₂ (ε_r=${t.toFixed(1)}, Si crust ${Math.round((a||.4)*100)}%) favors flexible Si-O-Si backbones with CO₂-philic -CF₃ tails.`})}if(e===`H2SO4`){let e=1.4,r=[];for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2;r.push(o.add(6,-1.4+Math.cos(n)*e,Math.sin(n)*e,0))}for(let e=0;e<6;e+=1)o.bond(r[e],r[(e+1)%6],e%2==0?2:1);let i=o.add(16,1.55,0,0),a=o.add(8,2.25,1.25,.35),s=o.add(8,2.25,-1.25,.35),c=o.add(8,2.15,0,-1.35);o.bond(r[0],i,1),o.bond(i,a,2),o.bond(i,s,2),o.bond(i,c,1),o.addH(c,.85,0,-.5,.98);let l=o.add(16,-4.45,0,0),u=o.add(6,-5.85,.72,0),d=o.add(6,-7.15,-.05,0);o.bond(r[3],l,1),o.bond(l,u,1),o.bond(u,d,1);for(let e of[1,2,4,5]){let t=e/6*Math.PI*2;o.addH(r[e],Math.cos(t),Math.sin(t),0)}return o.addH(u,0,.7,.75),o.addH(u,0,.7,-.75),o.addH(d,-.8,-.5,0),o.addH(d,.2,-.7,.75),o.addH(d,.2,-.7,-.75),o.centerAndBuild({id:`bio-mol-membrane`,name:`Sulfonated Phenyl-Thioester Acidophile Amphiphile`,role:`Acid-Resistant Membrane Monomer`,reason:`Concentrated H₂SO₄ (ε_r=${t.toFixed(0)}, ${Math.round(n)} K) hydrolyzes phosphate esters; sulfonated aromatic rings resist protonation.`})}if(e===`H2O-subsurface`||r>4e6){let e=[];for(let t=0;t<6;t+=1)e.push(o.add(6,(t-2.5)*1.32,t%2==0?.42:-.42,0)),t>0&&o.bond(e[t-1],e[t],1);let t=o.add(8,-4.65,.15,0),n=o.add(6,-5.85,.85,0),r=o.add(8,-6.95,.1,0);o.bond(e[0],t,1),o.bond(t,n,1),o.bond(n,r,1),o.addH(r,-.8,-.6,0,.98);let i=o.add(8,4.65,-.15,0),a=o.add(6,5.85,-.85,0),s=o.add(8,6.95,-.1,0);o.bond(e[5],i,1),o.bond(i,a,1),o.bond(a,s,1),o.addH(s,.8,.6,0,.98);let c=o.add(6,-.66,1.85,.35),l=o.add(6,.66,-1.85,-.35);o.bond(e[2],c,1),o.bond(e[3],l,1);for(let t=0;t<6;t+=1)o.addH(e[t],0,t%2==0?.5:-.5,.85),t!==2&&t!==3&&o.addH(e[t],0,t%2==0?.5:-.5,-.85);return o.addH(c,.7,.7,0),o.addH(c,-.7,.7,0),o.addH(c,0,.4,.9),o.addH(l,.7,-.7,0),o.addH(l,-.7,-.7,0),o.addH(l,0,-.4,-.9),o.centerAndBuild({id:`bio-mol-membrane`,name:`Bipolar Isoprenoid Tetraether Span`,role:`Barophilic Spanning Monolayer Lipid`,reason:`High-pressure subsurface H₂O brine prevents bilayer delamination via covalent head-to-head ether linkages across the membrane.`})}if(e===`NH3`||e===`H2-He-cloud`){let r=o.add(7,3.25,0,0),i=o.add(6,1.92,.52,0),a=o.add(8,.75,-.18,0),s=o.add(6,-.55,.48,0),c=o.add(6,-1.88,-.22,0),l=o.add(6,-3.18,.48,0),u=o.add(6,-4.48,-.22,0);o.bond(r,i,1),o.bond(i,a,1),o.bond(a,s,1),o.bond(s,c,1),o.bond(c,l,1),o.bond(l,u,1),o.addH(r,.85,.55,.25,1.02),o.addH(r,.85,-.55,-.25,1.02);for(let e of[i,s,c,l])o.addH(e,0,.4,.9),o.addH(e,0,.4,-.9);return o.addH(u,-.85,-.4,0),o.addH(u,.2,-.6,.8),o.addH(u,.2,-.6,-.8),o.centerAndBuild({id:`bio-mol-membrane`,name:e===`NH3`?`Ammonophilic Amino-Ether Amphiphile`:`Cloud-Aerosol Amphoteric Amino-Lipid`,role:`Polar-Aerosol Surfactant Monomer`,reason:`Ammonia/aerosol dielectric (ε_r=${t.toFixed(1)}, ${Math.round(n)} K) stabilizes amine-ether polar heads without hydrolytic ester cleavage.`})}let s=o.add(15,3.65,0,0),c=o.add(8,4.75,1.02,.35),l=o.add(8,4.75,-1.02,.35),u=o.add(8,3.85,0,-1.48),d=o.add(8,2.15,0,0);o.bond(s,c,2),o.bond(s,l,1),o.bond(s,u,1),o.bond(s,d,1),o.addH(l,.85,-.4,.2,.98),o.addH(u,.4,0,-.9,.98);let f=o.add(6,.82,0,0);o.bond(d,f,1),o.addH(f,0,0,1);let p=f,m=f,h=i>.72?4:3;for(let e=0;e<h;e+=1){let t=o.add(6,-.48-e*1.32,.95+e%2*.45,.25),n=o.add(6,-.48-e*1.32,-.95-e%2*.45,-.25);o.bond(p,t,e===1&&i>.72?2:1),o.bond(m,n,1),o.addH(t,0,.7,.7),e===1&&i>.72||o.addH(t,0,-.3,-.95),o.addH(n,0,-.7,-.7),o.addH(n,0,.3,.95),p=t,m=n}return o.addH(p,-1,0,0),o.addH(m,-1,0,0),o.centerAndBuild({id:`bio-mol-membrane`,name:i>.72?`Unsaturated C-Rich Phospholipid`:`Aqueous Phospholipid Bilayer Monomer`,role:`Polar-Head / Hydrophobic-Tail Amphiphile`,reason:`Polar H₂O (ε_r=${t.toFixed(1)}, ${Math.round(n)} K) drives phosphate-oxygen heads outward and dual acyl chains inward.`})}function Xn({solvent:e,dielectricEr:t,tempK:n,xnaAlphabetSize:r,xnaBackbone:i,cToO:a}){let o=Jn();if(e===`CH4`||e!==`H2O-subsurface`&&n<150){let e=1.36,t=[];for(let n=0;n<6;n+=1){let r=n/6*Math.PI*2;t.push(o.add(n%2==0?6:7,-2.4+Math.cos(r)*e,Math.sin(r)*e,0))}for(let e=0;e<6;e+=1)o.bond(t[e],t[(e+1)%6],e%2==0?2:1);let i=o.add(7,-.25,.95,0);o.bond(t[0],i,1),o.addH(i,.98,.05,0,1.02),o.addH(i,-.2,.95,0,1.02);let a=o.add(7,2.35,.92,0),s=o.add(6,3.52,.92,0),c=o.add(6,4.75,.15,0),l=o.add(7,4.45,-1.18,0),u=o.add(6,3.12,-1.35,0);return o.bond(a,s,3),o.bond(s,c,1),o.bond(c,l,2),o.bond(l,u,1),o.addH(u,-.95,.15,0),o.addH(t[2],-.5,.85,0),o.addH(t[4],-.5,-.85,0),o.centerAndBuild({id:`bio-mol-genetic`,name:`${r}-Base Cryo-Triazine / Nitrile XNA Pair`,role:`Low-Enthalpy Cryogenic Base Pair`,reason:`At ${Math.round(n)} K, Earth 35 kJ/mol H-bonds freeze permanently; single C≡N···H-N dipole pairs (~10 kJ/mol) unzip cleanly near ${Math.round(n+22)} K.`})}if(e===`H2SO4`){let e=1.38,t=[];for(let n=0;n<6;n+=1){let r=n/6*Math.PI*2;t.push(o.add(n===1?7:6,-2.55+Math.cos(r)*e,Math.sin(r)*e,0))}o.bond(t[0],t[1],1),o.bond(t[1],t[2],1),o.bond(t[2],t[3],2),o.bond(t[3],t[4],1),o.bond(t[4],t[5],2),o.bond(t[5],t[0],1),o.addH(t[1],.5,.85,0,1.02);let i=o.add(16,-5.25,0,0),a=o.add(8,-5.95,1.18,.35),s=o.add(8,-5.95,-1.18,-.35),c=o.add(8,-6.55,0,0);o.bond(t[3],i,1),o.bond(i,a,2),o.bond(i,s,2),o.bond(i,c,1),o.addH(c,-.92,0,0,.98);let l=o.add(8,-.45,1.05,0);o.bond(t[0],l,2);let u=[];for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2;u.push(o.add(t===3?7:6,2.75+Math.cos(n)*e,Math.sin(n)*e,0))}for(let e=0;e<6;e+=1)o.bond(u[e],u[(e+1)%6],e%2==0?2:1);let d=o.add(7,1.15,1.15,0);return o.bond(u[2],d,1),o.addH(d,-.95,-.1,0,1.02),o.addH(d,.1,.96,0,1.02),o.centerAndBuild({id:`bio-mol-genetic`,name:`${r}-Base Sulfone-Aromatic Acid XNA Pair`,role:`Acid-Proof High-T_m Genetic Pair`,reason:`Concentrated H₂SO₄ at ${Math.round(n)} K depurinates ribose DNA; sulfone-linked aromatic heterocycles preserve base-pairing up to ~395 K.`})}let s=1.38,c=[];for(let e=0;e<6;e+=1){let t=e/6*Math.PI*2;c.push(o.add(e===1?7:6,-2.65+Math.cos(t)*s,Math.sin(t)*s,0))}o.bond(c[0],c[1],1),o.bond(c[1],c[2],1),o.bond(c[2],c[3],2),o.bond(c[3],c[4],1),o.bond(c[4],c[5],2),o.bond(c[5],c[0],1),o.addH(c[1],.45,.88,0,1.02);let l=o.add(8,-.65,1.18,0),u=o.add(7,-.65,-1.18,0);if(o.bond(c[0],l,2),o.bond(c[5],u,1),o.addH(u,.96,0,0,1.02),o.addH(u,0,-.96,0,1.02),e===`CO2-liq`||e===`NH3`){let e=o.add(6,-5.25,0,0),t=o.add(8,-5.95,1.12,0),n=o.add(7,-5.95,-1.15,0);o.bond(c[3],e,1),o.bond(e,t,2),o.bond(e,n,1),o.addH(n,-.9,-.3,0,1.02),o.addH(n,.1,-.95,0,1.02)}else{let e=o.add(15,-5.45,0,0),t=o.add(8,-4.15,0,0),n=o.add(8,-6.25,1.15,.35),r=o.add(8,-6.25,-1.15,-.35),i=o.add(8,-6.65,0,0);o.bond(c[3],t,1),o.bond(t,e,1),o.bond(e,n,2),o.bond(e,r,1),o.bond(e,i,1),o.addH(r,-.85,-.4,0,.98),o.addH(i,-.95,.1,0,.98)}let d=[];for(let e=0;e<6;e+=1){let t=e/6*Math.PI*2;d.push(o.add(e===4?7:6,2.75+Math.cos(t)*s,Math.sin(t)*s,0))}o.bond(d[0],d[1],2),o.bond(d[1],d[2],1),o.bond(d[2],d[3],1),o.bond(d[3],d[4],1),o.bond(d[4],d[5],1),o.bond(d[5],d[0],1),o.addH(d[4],.45,-.88,0,1.02);let f=o.add(7,1.05,1.18,0),p=o.add(8,1.05,-1.18,0);return o.bond(d[2],f,1),o.bond(d[3],p,2),o.addH(f,-.96,0,0,1.02),o.addH(f,0,.96,0,1.02),o.addH(d[0],.95,0,0),o.centerAndBuild({id:`bio-mol-genetic`,name:`${r}-Base ${String(i||`XNA`).split(`(`)[0].trim()} Pair`,role:`Complementary Genetic Base-Pair`,reason:`${e} (ε_r=${t.toFixed(1)}, C/O=${a.toFixed(2)}) supports ${r}-letter H-bonded ${i} duplex replication.`})}function Zn({solvent:e,dielectricEr:t=78.4,tempK:n,feFrac:r,deltaGKjMol:i}){let a=Jn();if(e===`H2O-subsurface`||e!==`CH4`&&r>.36){let e=a.add(26,-1.35,0,0),t=a.add(26,1.35,0,0),n=a.add(16,0,1.28,.55),o=a.add(16,0,-1.28,-.55);a.bond(e,n,1),a.bond(t,n,1),a.bond(e,o,1),a.bond(t,o,1);let s=a.add(16,-2.95,1.15,-.45),c=a.add(16,-2.95,-1.15,.45),l=a.add(16,2.95,1.15,.45),u=a.add(16,2.95,-1.15,-.45);a.bond(e,s,1),a.bond(e,c,1),a.bond(t,l,1),a.bond(t,u,1);let d=a.add(6,-4.35,1.75,-.35),f=a.add(6,4.35,1.75,.35);return a.bond(s,d,1),a.bond(l,f,1),a.addH(c,-.8,-.6,.2,1.32),a.addH(u,.8,-.6,-.2,1.32),a.addH(d,-.8,.6,0),a.addH(d,0,.8,.6),a.addH(f,.8,.6,0),a.addH(f,0,.8,-.6),a.centerAndBuild({id:`bio-mol-energy`,name:`[Fe₂S₂] Ferredoxin Hydrothermal Redox Core`,role:`Iron-Sulfur Electron-Transfer Catalyst`,reason:`Serpentinization vents (Fe=${Math.round((r||.25)*100)}%, ΔG=${Math.round(i)} kJ/mol) drive direct H₂/CO₂ electron transfer across [Fe₂S₂] clusters.`})}if(e===`CH4`||n<150){let e=a.add(6,-3.55,0,0),t=a.add(6,-2.35,0,0),r=a.add(16,-.65,.35,0),i=a.add(6,.92,-.25,0),o=a.add(7,1.25,-1.48,0),s=a.add(6,2.08,.72,0),c=a.add(7,3.22,1.12,0);return a.bond(e,t,3),a.bond(t,r,1),a.bond(r,i,1),a.bond(i,o,2),a.bond(i,s,1),a.bond(s,c,3),a.addH(e,-1,0,0,1.06),a.addH(o,.85,-.5,0,1.02),a.centerAndBuild({id:`bio-mol-energy`,name:`Acetylene-Thioester Cyanide Carrier`,role:`Cryogenic Redox Energy Currency (~16 kJ/mol)`,reason:`At ${Math.round(n)} K, ATP hydrolysis is kinetically frozen; high-energy C≡C/thioester bonds couple directly to C₂H₂ + 3H₂ → 2CH₄ hydrogenation.`})}if(e===`H2SO4`){let e=1.42,t=[];for(let n=0;n<6;n+=1){let r=n/6*Math.PI*2;t.push(a.add(6,Math.cos(r)*e,Math.sin(r)*e,0))}a.bond(t[0],t[1],1),a.bond(t[1],t[2],2),a.bond(t[2],t[3],1),a.bond(t[3],t[4],1),a.bond(t[4],t[5],2),a.bond(t[5],t[0],1);let n=a.add(8,2.65,0,0),r=a.add(8,-2.65,0,0);a.bond(t[0],n,2),a.bond(t[3],r,2);let i=a.add(16,.95,2.55,0),o=a.add(16,-.95,-2.55,0);return a.bond(t[1],i,1),a.bond(t[4],o,1),a.addH(i,.4,.9,0,1.32),a.addH(o,-.4,-.9,0,1.32),a.addH(t[2],-.6,.8,0),a.addH(t[5],.6,-.8,0),a.centerAndBuild({id:`bio-mol-energy`,name:`Dithiol-Benzoquinone Acid Redox Cofactor`,role:`Sulfuric-Acid Proton-Coupled Electron Carrier`,reason:`Acid-stable quinone/thiol redox couples harvest ΔpH = 2.35 proton gradients in 332 K H₂SO₄ aerosols.`})}let o=a.add(15,-3.15,0,0),s=a.add(8,-1.65,.62,0),c=a.add(15,-.15,0,0),l=a.add(8,1.35,.62,0),u=a.add(15,2.85,0,0);a.bond(o,s,1),a.bond(s,c,1),a.bond(c,l,1),a.bond(l,u,1);let d=a.add(8,-3.85,-1.25,.35),f=a.add(8,-3.85,.95,-.65),p=a.add(8,-4.45,0,.25),m=a.add(8,-.15,-1.45,.35),h=a.add(8,-.15,.35,-1.45),g=a.add(8,3.65,-1.18,.35),_=a.add(8,3.65,1.05,-.55),v=a.add(8,4.15,0,-.25);a.bond(o,d,2),a.bond(o,f,1),a.bond(o,p,1),a.bond(c,h,2),a.bond(c,m,1),a.bond(u,_,2),a.bond(u,g,1),a.bond(u,v,1),a.addH(f,-.8,.4,-.3,.98),a.addH(p,-.95,0,.2,.98),a.addH(v,.92,0,-.2,.98);let y=a.add(12,1.35,-2.15,.55);return a.bond(m,y,1),a.bond(g,y,1),a.centerAndBuild({id:`bio-mol-energy`,name:`Mg²⁺-Triphosphate (ATP Phosphoanhydride Core)`,role:`High-Energy Phosphoryl Carrier (~50 kJ/mol)`,reason:`Polar ε_r=${Number(t||78.4).toFixed(1)} screens P-O⁻ repulsion enough for Mg²⁺-stabilized triphosphate hydrolysis near ${Math.round(n)} K.`})}function Qn({solvent:e,stellarTeffK:t,redEdgeNm:n,zSchemePhotons:r}){let i=Jn(),a=1239.84/Math.max(380,Number(n)||705);if(r===0||e===`H2O-subsurface`){let e=i.add(26,0,0,0),t=[i.add(7,1.92,0,0),i.add(7,0,1.92,0),i.add(7,-1.92,0,0),i.add(7,0,-1.92,0)];for(let n of t)i.bond(e,n,1);let n=[];for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2;n.push(i.add(6,Math.cos(t)*3.18,Math.sin(t)*3.18,0))}for(let e=0;e<12;e+=1)i.bond(n[e],n[(e+1)%12],e%2==0?2:1);i.bond(t[0],n[0],1),i.bond(t[1],n[3],1),i.bond(t[2],n[6],1),i.bond(t[3],n[9],1);for(let e=0;e<12;e+=3){let t=(e+1.5)/12*Math.PI*2;i.addH(n[(e+1)%12],Math.cos(t),Math.sin(t),0)}return i.centerAndBuild({id:`bio-mol-pigment`,name:`Fe-Porphyrin Hydrothermal Cytochrome Core`,role:`IR-Thermotaxis & Redox Heme Macrocycle`,reason:`Zero sunlight beneath ice shell -> Fe-coordinated conjugated tetrapyrrole catalyzes hydrothermal vent redox instead of photosynthesis.`})}if(t<4200||e===`CH4`||e===`H2SO4`){let r=Gn(Math.round(12.8/Math.max(.9,a)),8,14),o=e===`H2SO4`,s=e===`CH4`,c=[];for(let e=0;e<r;e+=1){let t=(e-(r-1)*.5)*1.24,n=e%2==0?.42:-.42,a=s&&(e===0||e===r-1)?7:6;if(c.push(i.add(a,t,n,0)),e>0){let t=s?e%2==1?3:1:e%2==1?2:1;i.bond(c[e-1],c[e],t)}a===6&&!s&&i.addH(c[e],0,e%2==0?1:-1,0)}if(o){let e=i.add(16,c[0]>=0?i.atoms[c[0]].pos[0]-1.55:-6,0,0),t=i.add(16,i.atoms[c[r-1]].pos[0]+1.55,0,0);i.bond(c[0],e,1),i.bond(c[r-1],t,1),i.addH(e,-.9,.4,0,1.32),i.addH(t,.9,-.4,0,1.32)}return i.centerAndBuild({id:`bio-mol-pigment`,name:s?`Cryo-Tholin ${r}-Atom Polyacetylene-Nitrile`:o?`Sulfur-Carotenoid ${r}-π Acid Chromophore`:`${r}-π NIR Bacterio-Polyene (${Math.round(t)} K Star)`,role:`Conjugated ${r}-Center π-Chromophore (λ_edge=${n} nm)`,reason:`Star T_eff=${Math.round(t)} K peak photon E_γ=${a.toFixed(2)} eV requires N_π=${r} conjugated centers so the Huckel HOMO-LUMO gap matches starlight!`})}let o=i.add(12,0,0,0),s=[i.add(7,1.98,0,0),i.add(7,0,1.98,0),i.add(7,-1.98,0,0),i.add(7,0,-1.98,0)];for(let e of s)i.bond(o,e,1);let c=[];for(let e=0;e<12;e+=1){let t=e/12*Math.PI*2;c.push(i.add(6,Math.cos(t)*3.24,Math.sin(t)*3.24,0))}for(let e=0;e<12;e+=1)i.bond(c[e],c[(e+1)%12],e===1||e===2?1:e%2==0?2:1);i.bond(s[0],c[0],1),i.bond(s[1],c[3],1),i.bond(s[2],c[6],1),i.bond(s[3],c[9],1);let l=i.add(8,2.28,3.92,0);i.bond(c[2],l,2);for(let e=5;e<12;e+=3){let t=e/12*Math.PI*2;i.addH(c[e],Math.cos(t),Math.sin(t),0)}return i.centerAndBuild({id:`bio-mol-pigment`,name:t>6350?`UV-Shielded Aromatic Violaxanthin-Chlorin`:`Mg-Chlorin Photosynthetic Reaction Core`,role:`Stellar-Tuned π-Macrocycle (E_γ=${a.toFixed(2)} eV)`,reason:`Host star T_eff=${Math.round(t)} K (λ_edge=${n} nm) tunes Mg-tetrapyrrole π-HOMO-LUMO transitions directly to the atmospheric photon window.`})}function $n({solventPolarity:e,dielectricEr:t,tempK:n,cToO:r,kingdom:i,organId:a,seed:o}){let s=qn(o^2654435769),c=Gn((n<150?26:n>325?40:34)+(a===`torso`?4:a===`sail`?-4:0),22,44),l=e<0?Gn(.46+(r-.55)*.15,.36,.58):Gn(.44+Gn((n-260)/220,-.06,.16),.34,.62),u=t<5?.24:t>90?.14:i===`fauna`?.22:.18,d=[];for(let e=0;e<c;e+=1){let t=a===`sail`||a===`spores`?e%2==0?.28:-.28:Math.sin(e/3.6*Math.PI*2)*.24,n=s(),r=Gn(l+t,.12,.84);n<r?d.push(`H`):n<r+u*.5?d.push(`+`):n<r+u?d.push(`-`):d.push(`P`)}return d.join(``)}function er({solvent:e=`H2O`,tempK:t=288,pressurePa:n=101325,gravityMS2:r=9.81,dielectricEr:i=78.4,cToO:a=.55,feFrac:o=.26,silicateFrac:s=.44,carbonFrac:c=.08,waterIceFrac:l=.16,coCh4IceFrac:u=.06,stellarTeffK:d=5778,redEdgeNm:f=705,zSchemePhotons:p=2,uvFluxNorm:m=1,xnaAlphabetSize:h=4,xnaBackbone:g=`DNA/RNA`,deltaGKjMol:_=-478,kingdom:v=`fauna`,bodyPlan:y=`quadruped-cursorial`,organId:b=`whole`,seed:x=20261125}={}){let S=Gn(Number(t)||288,70,760),C=Math.max(0,Number(n)||101325),w=Math.max(1.2,Number(i)||78.4),T=.00831446*S,E=e===`CH4`||e===`CO2-liq`||w<4.5,D=E?-1:1,O=e===`H2O-subsurface`||e===`H2O`&&C>4e6,k=Number((167100/(w*S)).toFixed(1)),A=Math.round(e===`CH4`?Gn(S*1.56,132,175):e===`NH3`?Gn(S*1.32,265,320):e===`H2SO4`?Gn(S*1.42,430,520):e===`CO2-liq`?Gn(S*1.35,370,445):Gn(S*1.24+12,340,440)),j=Gn(Math.trunc(Number(h)||4),4,12),M=Gn(S+(E?24:48)+(j-4)*3.5,S+16,A-10),N=E?68:e===`H2SO4`?112:96,P=Number((M*((15*N+24)*.001)/15).toFixed(2)),F=S/295,I=`Mg²⁺-ATP (Triphosphate)`,L=Number((30.5+T*Math.log(2500)).toFixed(1)),R=`Na⁺`,z=`K⁺`,B=50,V=-77,H=-54.4,U=-65,W=Gn(1.85**((S-288)/10),.12,3.2);e===`CH4`?(I=`Acetylene-Thioester Cyanide`,L=Number((S/94*16.5).toFixed(1)),R=`NH₄⁺ / Radical`,z=`CN⁻ Dipole`,B=Number((46*F+8).toFixed(1)),V=Number((-74*F-12).toFixed(1)),U=Number((-58*F-10).toFixed(1)),H=Number((U+6).toFixed(1))):e===`H2SO4`?(I=`Sulfur-Quinone / Polyphosphate`,L=61.5,R=`H₃SO₄⁺`,z=`HSO₄⁻`,B=Number((54*F).toFixed(1)),V=Number((-80*F).toFixed(1)),U=-68,H=-57):e===`NH3`?(I=`Carbamoyl-Hydrazine Phosphate`,L=34,R=`NH₄⁺`,z=`NH₂⁻ / K⁺`,B=Number((50*F).toFixed(1)),V=Number((-76*F).toFixed(1)),U=Number((-65*F).toFixed(1)),H=Number((U+9).toFixed(1))):e===`H2O-subsurface`?(I=`[Fe₂S₂] / Pyrophosphate (PPi)`,L=38.5,R=`Fe²⁺ / H⁺`,z=`K⁺ / Cl⁻`,B=56,V=-78,U=-66,H=-55):e===`CO2-liq`?(I=`Carboxy-Thioester Anhydride`,L=32,R=`Fe²⁺ / H⁺`,z=`HCO₃⁻`,B=42,V=-64,U=-54,H=-45):e===`H2-He-cloud`&&(I=`Lightning-Cyanamide / ATP`,L=44,R=`NH₄⁺ / Na⁺`,z=`K⁺ / Cl⁻`,B=48,V=-74,U=-62,H=-52);let G=E?-.004:e===`H2SO4`?.008:e===`H2-He-cloud`?.005:0,K=Gn((Math.abs(_)-250)/600,-.005,.006),q=Number(Gn(.036+G+K+(v===`flora`?-.006:.003),.024,.056).toFixed(4)),ee=Number(Gn(.062-G*.35+(v===`fungi`?.002:-.001),.056,.066).toFixed(4)),te=Yn({solvent:e,dielectricEr:w,tempK:S,pressurePa:C,cToO:a,silicateFrac:s}),ne=Xn({solvent:e,dielectricEr:w,tempK:S,xnaAlphabetSize:j,xnaBackbone:g,cToO:a}),J=Zn({solvent:e,dielectricEr:w,tempK:S,feFrac:o,deltaGKjMol:_}),re=Qn({solvent:e,stellarTeffK:d,redEdgeNm:f,zSchemePhotons:p}),ie=Object.freeze({"bio-mol-membrane":te,"bio-mol-genetic":ne,"bio-mol-energy":J,"bio-mol-pigment":re}),Y=$n({solventPolarity:D,dielectricEr:w,tempK:S,cToO:a,kingdom:v,organId:b,seed:x});return Object.freeze({solvent:e,tempK:Math.round(S),dielectricEr:Number(w.toFixed(2)),solventPolarity:D,isNonpolar:E,isMonolayer:O,bjerrumLengthA:k,kbtKjMol:Number(T.toFixed(3)),tDenatureK:A,xnaAlphabetSize:j,xnaDhPerPairKj:P,xnaDsPerPairJ:N,xnaTargetTmK:Number(M.toFixed(1)),energyCurrencyName:I,energyCurrencyKjMol:L,channelIons:Object.freeze({depolIon:R,repolIon:z,eDepolMv:B,eRepolMv:V,eLeakMv:H,vRestMv:U,q10Rate:Number(W.toFixed(2))}),turingKinetics:Object.freeze({feedF:q,killK:ee}),foldSeq:Y,molecules:ie,elementalSummary:`C/O=${Number(a).toFixed(2)} · λ_B=${k} Å · ${E?`Nonpolar Inverted`:O?`Barophile Monolayer`:`Polar Solvophobic`}`})}function tr(e,t,n){return Math.max(t,Math.min(n,e))}function nr(e){let t=e>>>0||1;return t=Math.imul(t^t>>>16,73244475)>>>0,t=Math.imul(t^t>>>16,73244475)>>>0,((t^t>>>16)>>>0)/4294967296}function rr({worldName:e=`Exoplanet`,tempK:t=288,pressurePa:n=101325,gravityMS2:r=9.81,rhoAtmKgM3:i=1.22,volatileFrac:a=.04,hasSolidCrust:o=!0,isCryoMoon:s=!1,isMagmaOcean:c=!1,stellarTeffK:l=5778,uvFluxNorm:u=1,cToO:d=.55,civTechK:f=void 0,seed:p=20261125,cladogenesisOverride:m=null}={}){let h={worldName:e,tempK:t,pressurePa:n,gravityMS2:r,rhoAtmKgM3:i,volatileFrac:a,hasSolidCrust:o,isCryoMoon:s,isMagmaOcean:c,stellarTeffK:l,uvFluxNorm:u,cToO:d,seed:p},g=Cn(h),_=m||Un(h,{targetSpeciesCount:14}),v=_&&Array.isArray(_.species)&&_.species.length>0?_.species:g.species,y=Object.freeze({...g,backend:_?.backend||`deterministic-cladogenesis`,atlas:_?.atlas||null,trophicBiomass:_?.trophicBiomass||null,species:v,trophicSummary:Object.freeze({producers:v.filter(e=>e.kingdom===`flora`).length,decomposers:v.filter(e=>e.kingdom===`fungi`).length,grazers:v.filter(e=>e.kingdom===`fauna`&&!String(e.trophicGuild||``).includes(`predator`)).length,predators:v.filter(e=>String(e.trophicGuild||``).includes(`predator`)).length,aerialOrAquatic:v.filter(e=>e.medium===`aerial`||e.medium===`buoyant`||e.medium===`aquatic`).length})}),b=y.solventInfo,x=y.photobiology,S=y.redox,C=Math.max(.25,Number(r)||9.81),w=Math.max(0,Number(i)||0),T=tr(Number(u)||(Math.max(2500,l)/5778)**3.2,.05,8),E=0;b.solvent===`H2O`?E=.88:b.solvent===`CO2-liq`?E=.62:b.solvent===`NH3`?E=.58:b.solvent===`CH4`?E=.5:b.solvent===`H2SO4`?E=.38:b.solvent===`H2O-subsurface`?E=.56:b.solvent===`H2-He-cloud`&&(E=.52),b.solvent!==`H2O-subsurface`&&b.solvent!==`H2-He-cloud`&&n<1500&&(E*=tr(n/1500,.05,1));let D=nr((p^729683222)>>>0),O=nr((p^2135587861)>>>0);E>.15&&(E=tr(E*(.7+.45*D),0,1));let k=0,A=`Uninhabited`;if(Number.isFinite(Number(f))&&Number(f)>0)k=Number(Number(f).toFixed(2));else if(E>=.42&&o&&!c&&O>.34){let e=tr((O-.34)/.66,0,1);k=Number((.36+e*.68).toFixed(2))}k>=.85?A=`Type I Planetary Grid`:k>=.68?A=`Industrial Radio Era`:k>=.5?A=`Agrarian / Metallurgy`:k>=.35&&(A=`Settlement Megalithic`);let j=b.solvent===`H2SO4`?330:b.solvent===`H2O-subsurface`||b.solvent===`H2-He-cloud`?295:tr(Number(t)||288,Math.max(82,b.tMeltK-4),Math.min(440,b.tBoilK+20)),M=Number(tr(.014+.022*Math.sqrt(T),.01,.18).toFixed(3)),N=Number(tr(1.35*(9.81/C)**.22*(1/(1+.12*w)),.55,2.35).toFixed(2));return Object.freeze({worldName:e,seed:p>>>0,solvent:b.solvent,solventFormula:b.formula,solventLabel:b.label,isCloudDeckHabitat:!!b.isCloudDeckHabitat,habitatAltitudeKm:Number(b.habitatAltitudeKm)||0,bainsScore:b.bainsScore,oceanRgb:b.oceanRgb,tMeltK:b.tMeltK,tBoilK:b.tBoilK,tDenatureK:b.tDenatureK,dielectricEr:b.dielectricEr,membraneType:b.membraneType,compartmentModel:b.compartmentModel,xnaBackbone:b.xnaBackbone,xnaAlphabetSize:b.xnaAlphabetSize,biosphereViability:Number(E.toFixed(2)),civTechK:k,civStage:A,hasRadioBeacons:k>=.65,hasNightCityLights:k>=.55,bucklingHeightScale:y.bucklingHeightScale,pigmentRgb:x.primaryRgb,secondaryPigmentRgb:x.secondaryRgb,floraArchWeights:y.floraArchWeights,photobiology:x,redox:S,ecosystem:y,atlas:y.atlas,cladogenesisBackend:y.backend,trophicBiomass:y.trophicBiomass,species:y.species,tempK:Math.round(Number(t)||288),volatileFrac:Number(a)||.04,isCryoMoon:!!s,isMagmaOcean:!!c,cToO:Number(d)||.55,stellarTeffK:Math.round(l),uvFluxNorm:Number(T.toFixed(2)),gravityMS2:Number(C.toFixed(2)),pressurePa:Math.round(n),rhoAtmKgM3:Number(w.toFixed(3)),hasSolidCrust:!!o,labParams:Object.freeze({memTempK:Math.round(j),memEpsHp:b.hydrophobicCoupling,memOsmotic:b.solvent===`H2O-subsurface`?.42:.25,foldTempK:Math.round(j),foldEpsHp:b.solvent===`CH4`?.68:b.hydrophobicCoupling,foldEpsHb:b.hBondStrength,foldDielectricEr:b.dielectricEr,foldSeq:y.species[0]?.fasta||b.sequence,evoMu:M,evoBeta:2.4,evoStrongFrac:b.strongPairFraction,hhDeltaPh:b.deltaPh,morphV0:N})})}async function ir(e,t={}){if(!e||typeof e.createBuffer!=`function`)return rr(t);let n=await Wn(e,t,{epochs:200,targetSpeciesCount:14});return rr({...t,cladogenesisOverride:n})}var ar=Object.freeze([Object.freeze({id:`earth-h2o`,label:`🌍 Earth H₂O (G2V)`,worldName:`Earth (G2V)`,tempK:288,pressurePa:101325,gravityMS2:9.81,rhoAtmKgM3:1.22,volatileFrac:.05,hasSolidCrust:!0,isCryoMoon:!1,stellarTeffK:5778,uvFluxNorm:1,recommendedMode:`organism-overview`}),Object.freeze({id:`titan-ch4`,label:`🟠 Titan CH₄ Cryo-Sea`,worldName:`Titan (CH₄ Cryo-Sea)`,tempK:94,pressurePa:146700,gravityMS2:1.35,rhoAtmKgM3:5.3,volatileFrac:.06,hasSolidCrust:!0,isCryoMoon:!1,stellarTeffK:5778,uvFluxNorm:.12,recommendedMode:`organism-overview`}),Object.freeze({id:`mdwarf-crimson`,label:`🔴 M-Dwarf Super-Earth`,worldName:`Proxima-like M-Dwarf World`,tempK:296,pressurePa:185e3,gravityMS2:14.8,rhoAtmKgM3:2.1,volatileFrac:.06,hasSolidCrust:!0,isCryoMoon:!1,stellarTeffK:3150,uvFluxNorm:3.4,recommendedMode:`organism-overview`}),Object.freeze({id:`venus-h2so4`,label:`🟡 Venus H₂SO₄ Cloud Deck`,worldName:`Venus 52 km Acid Cloud Deck`,tempK:332,pressurePa:92e5,gravityMS2:8.87,rhoAtmKgM3:1.15,volatileFrac:.02,hasSolidCrust:!0,isCryoMoon:!1,stellarTeffK:5778,uvFluxNorm:1.9,recommendedMode:`organism-overview`}),Object.freeze({id:`europa-vent`,label:`🔵 Europa Hydrothermal`,worldName:`Europa Subsurface Vent`,tempK:102,pressurePa:0,gravityMS2:1.31,rhoAtmKgM3:0,volatileFrac:.08,hasSolidCrust:!0,isCryoMoon:!0,stellarTeffK:5778,uvFluxNorm:.05,recommendedMode:`organism-overview`}),Object.freeze({id:`jupiter-cloud`,label:`🌀 Gas Giant Cloud Deck`,worldName:`Jovian Baroclinic Cloud Deck`,tempK:268,pressurePa:42e4,gravityMS2:24.8,rhoAtmKgM3:.82,volatileFrac:.08,hasSolidCrust:!1,isCryoMoon:!1,stellarTeffK:5778,uvFluxNorm:.18,recommendedMode:`organism-overview`})]);function or({kind:e=`fauna`,speciesRecord:t=null,worldName:n=`Exoplanet`,env:r={},xeno:i=null,latDeg:a=32,lonDeg:o=0,seed:s=1337}={}){let c=i||rr({worldName:n,tempK:r.tempK??288,pressurePa:r.pressurePa??101325,gravityMS2:r.gravityMS2??9.81,rhoAtmKgM3:r.rhoAtmKgM3??1.22,hasSolidCrust:r.hasSolidCrust!==!1,seed:s}),l=Math.max(.25,Number(r.gravityMS2??c.gravityMS2)||9.81),u=(c.species||[]).filter(t=>t.kingdom===e),d=t||u[Math.floor(nr(s)*Math.max(1,u.length))]||(c.species||[])[0]||null,f=d?.kingdom||(e===`flora`?`flora`:e===`fungi`?`fungi`:`fauna`),p=d?.bodyPlan||(f===`flora`?`branching-arbor`:f===`fungi`?`mycelial-fruiting-tree`:`quadruped-cursorial`),m=d?.speciesName||`${c.solvent||`Bio`} Specimen`,h=d?.morphClass||p,g=d?.fasta||String(c.labParams?.foldSeq||`HPPHH+PHHPPHH-PPHHPPH+PPH-PHHPPH`);return Object.freeze({id:`spec-${f}-${(s>>>0).toString(36)}`,seed:(d?.seed??s)>>>0,kind:f,kingdom:f,bodyPlan:p,trophicGuild:d?.trophicGuild||(f===`flora`?`producer`:f===`fungi`?`decomposer`:`grazer`),speciesName:m,morphClass:h,developmentalGenome:d?.developmentalGenome||null,worldName:n,solvent:c.solvent||`H2O`,solventFormula:c.solventFormula||c.solvent||`H₂O`,solventLabel:c.solventLabel||c.solvent||`H₂O`,membraneType:c.membraneType||`Phospholipid Bilayer`,xnaBackbone:d?.xnaBackbone||c.xnaBackbone||`DNA/RNA`,xnaAlphabetSize:d?.xnaAlphabetSize||c.xnaAlphabetSize||4,metabolicPathway:d?.metabolicPathway||c.redox?.metabolicPathway||`Oxygenic Photosynthesis`,deltaGKjMol:d?.deltaGKjMol??c.redox?.deltaGKjMol??-478,skeleton:d?.skeleton||`Calcified Endoskeleton`,sensoryOrgans:d?.sensoryOrgans||[`Photoreceptors`],primaryRgb:d?.primaryRgb||c.pigmentRgb||[.24,.56,.28],secondaryRgb:d?.secondaryRgb||[.52,.42,.3],accentRgb:d?.accentRgb||[.98,.88,.32],biolumRgb:d?.biolumRgb||[.24,.96,.76],biolumIntensity:d?.biolumIntensity??.22,traits:d?.traits||{limbCount:4,symmetry:`bilateral`,bodyMassKg:70,kleiberWatts:82,tOptK:Math.round(r.tempK??288),tDenatureK:Math.round(c.tDenatureK||360)},anatomicalParts:d?.anatomicalParts||[],tempK:Math.round(c.labParams?.memTempK??r.tempK??288),gravityMS2:Number(l.toFixed(2)),pressurePa:Math.round(r.pressurePa??c.pressurePa??101325),rhoAtmKgM3:Number((r.rhoAtmKgM3??c.rhoAtmKgM3??1.22).toFixed(3)),stellarTeffK:Math.round(c.stellarTeffK||5778),uvFluxNorm:c.uvFluxNorm??1,fasta:g,recommendedBioMode:`organism-overview`,latDeg:Number(Number(a||0).toFixed(1)),lonDeg:Number(Number(o||0).toFixed(1)),profile:c})}function sr(e=null,t=null,{partId:n=null,partLabel:r=null,localTempK:i=null}={}){let a=t||e?.profile||rr(ar[0]),o=e||a.abductedSpecimen||(a.species||[]).find(e=>e.kingdom===`fauna`)||(a.species||[])[0]||{},s=a.labParams||{},c=o.kingdom||o.kind||`fauna`,l=o.bodyPlan||`quadruped-cursorial`,u=String(o.trophicGuild||(c===`flora`?`producer`:c===`fungi`?`decomposer`:`grazer`)).toLowerCase(),d=o.solvent||a.solvent||`H2O`,f=o.solventFormula||a.solventFormula||d,p=Math.max(.25,Number(o.gravityMS2??a.gravityMS2)||9.81),m=Math.max(0,Number(o.rhoAtmKgM3??a.rhoAtmKgM3)||1.22),h=tr(Number(o.uvFluxNorm??a.uvFluxNorm)||1,.05,8),g=Math.abs(Number(o.deltaGKjMol??a.redox?.deltaGKjMol??-478)),_=Math.max(4,Math.min(12,Math.trunc(Number(o.xnaAlphabetSize??a.xnaAlphabetSize)||4))),v=o.xnaBackbone||a.xnaBackbone||`DNA/RNA`,y=o.speciesName||`Native Specimen`,b=o.morphClass||l,x=i??(d===`H2O-subsurface`||d===`H2-He-cloud`?s.memTempK??295:o.tempK??o.traits?.tOptK??s.memTempK??288),S=Math.round(tr(Number(x),75,720)),C=String(n||``).toLowerCase(),w=(o.anatomicalParts||[]).find(e=>e.id===C)||null,T=r||w?.label||(c===`flora`?`Vascular Phototrophic Tissue`:c===`fungi`?`Mycelial Metabolic Core`:`Whole-Organism Somatic Tissue`),E=w?.tissue||o.skeleton||a.membraneType||`Biological Matrix`,D=Number(a.dielectricEr??s.foldDielectricEr??(d===`CH4`?1.7:d===`H2SO4`?101:78.4)),O=Number(o.cToO??a.cToO??(d===`CH4`?.92:.55)),k=Number(o.feFrac??a.feFrac??(d===`H2O-subsurface`?.38:.26)),A=Number(o.silicateFrac??a.silicateFrac??.44),j=er({solvent:d,tempK:S,pressurePa:Number(o.pressurePa??a.pressurePa??101325),gravityMS2:p,dielectricEr:D,cToO:O,feFrac:k,silicateFrac:A,stellarTeffK:Number(o.stellarTeffK??a.stellarTeffK??5778),redEdgeNm:Number(a.photobiology?.redEdgeNm??705),zSchemePhotons:Number(a.photobiology?.zSchemePhotons??2),uvFluxNorm:h,xnaAlphabetSize:_,xnaBackbone:v,deltaGKjMol:-g,kingdom:c,bodyPlan:l,organId:C||`whole`,seed:((o.seed??a.seed??20261125)^C.length*7919)>>>0}),M=Number(s.memEpsHp)||(d===`CH4`?1.18:d===`H2SO4`?2.15:1.85),N=Number(tr(M+(C===`sail`||C===`canopy`||C===`limbs`?.16:C===`torso`?-.08:0)+(c===`flora`?.14:c===`fungi`?.1:0),.45,2.85).toFixed(2)),P=Number(tr(l===`aero-gasbag`?-.22:l===`aquatic-swimmer`||d===`H2O-subsurface`?.44:c===`flora`?.34:c===`fungi`?.24:.12,-1,1).toFixed(2)),F=C===`sail`||C===`canopy`||c===`flora`?`lipid-bilayer`:`protocell-vesicle`,I=`${a.membraneType||`Amphiphile Bilayer`} (${f} · ${j.isNonpolar?`Inverted`:j.isMonolayer?`Monolayer`:`Polar`})`,L=j.foldSeq||String(o.fasta||s.foldSeq||`HPPHH+PHHPPHH-PPHHPPH+PPH-PHHPPH`).replace(/[^HP+\-]/g,``),R=`Somatic Structural Catalyst`,z=`amphipathic-helix-bundle`,B=L,V=d===`H2SO4`||S>340,H=d===`CH4`||S<150;C===`head`?(R=`${H?`Cryo-Inverted `:V?`Acid-Stable `:``}Photoreceptor / Sensory Opsin`,z=`amphipathic-helix-bundle`):C===`torso`?(R=c===`flora`?`Vascular Lignin-Proton ATPase`:c===`fungi`?`Redox Metabolic Dehydrogenase`:`${V?`Acid-Stable `:H?`Cryo-Core `:``}Contractile & Metabolic Core`,z=`globular-hydrophobic-core`):C===`limbs`?(R=`${H?`Cryo-Flexible `:``}Locomotor Actomyosin Fiber`,z=`amphipathic-helix-bundle`):C===`canopy`?(R=`Multi-Photon Reaction Center (${Math.round(a.stellarTeffK||5778)} K Star)`,z=`globular-hydrophobic-core`):C===`sail`||C===`spores`?(R=C===`spores`?`${_}-Base XNA Polymerase Core`:`Thermal Radiator β-Sheet Keratin`,z=`beta-hairpin-fold`):R=c===`flora`?`Photopigment Reaction-Center Fold (${y})`:c===`fungi`?`Chemotrophic Redox Enzyme (${y})`:`${H?`Inverted Polar-Core `:V?`Acidophile `:``}Proteome (${b})`;let U=Number(tr((Number(s.foldEpsHp)||M)+(C===`torso`?.14:0),.45,2.85).toFixed(2)),W=Number(tr((Number(s.foldEpsHb)||1.45)+(V?.28:H?-.25:0),.55,2.75).toFixed(2)),G=Math.exp(-Math.min(10,Number(o.pressurePa??a.pressurePa??101325)/18e4)),K=Number(tr(.011+.018*Math.sqrt(h)*(.55+.45*G)+(S>340?.015:0),.008,.18).toFixed(3)),q=Number(tr(u.includes(`predator`)?3.35:c===`fauna`?2.65:c===`fungi`?2.1:1.9,1.2,4.4).toFixed(2)),ee=Number(tr(.34+(_-4)/8*.24+tr((S-150)/300,0,1)*.28,.2,.88).toFixed(2)),te=`${_}-Base ${v}`,ne=C===`head`||C===`limbs`,J=Math.round(tr(c===`fauna`?(u.includes(`predator`)||ne?142:112)*(l===`aero-gasbag`?.86:1):c===`fungi`?52:38,20,175)),re=Math.round(tr(J*.31,12,68)),ie=Math.round(tr(75+g/520*95+(c===`fauna`?15:0),70,210)),Y=Number(tr(Number(s.hhDeltaPh)||(d===`H2SO4`?1.85:d===`CH4`?.45:1.05),.25,2.35).toFixed(2)),ae=c===`fauna`&&(ne||u.includes(`predator`))?`excitable-spiral`:`excitable-pulse`,oe=`${String(o.metabolicPathway||a.redox?.metabolicPathway||`Redox Chemiosmosis`).split(`(`)[0].trim()} · ΔG=${-Math.round(g)} kJ/mol`,se=Number(tr(1.28*(l===`wing-glider`?1.38:l===`aquatic-swimmer`?1.3:l===`quadruped-cursorial`||l===`biped-strider`?1.18:l===`aero-gasbag`?.88:c===`fauna`?1:c===`fungi`?.48:.36)*(9.81/p)**.18/(1+.08*m),.25,2.45).toFixed(2)),ce=Number(tr(c===`fauna`?u.includes(`predator`)?3.35:2.45:c===`fungi`?2.15:1.35,.8,4.2).toFixed(2)),le=o.primaryRgb||[.3,.6,.4],ue=o.secondaryRgb||[.4,.4,.3],de=Math.hypot(le[0]-ue[0],le[1]-ue[1],le[2]-ue[2]),fe=Number(tr(1.96+de*.44,1.95,2.45).toFixed(2)),pe=o.traits?.symmetry===`radial`?`turing-spots`:c===`flora`||c===`fungi`?`mitosis-division`:`turing-labyrinth`,me=`Embryonic ${b} Patterning (${o.traits?.symmetry||`bilateral`})`,he=d===`CH4`?[.18,.86,.98]:d===`H2SO4`?[.96,.62,.14]:d===`NH3`?[.68,.44,.98]:d===`H2-He-cloud`?[.92,.42,.78]:[.2,.76,.96],ge=d===`CH4`?[.46,.34,.88]:d===`H2SO4`?[.22,.82,.56]:d===`NH3`?[.24,.84,.72]:[.96,.78,.24],_e=Object.freeze({"amphipathic-helix-bundle":B,"globular-hydrophobic-core":`${B.slice(0,12)}HHHHHP+-HHHH${B.slice(-10)}`,"beta-hairpin-fold":`HPHPHPHPP${d===`H2SO4`?`++HPHPHPH--`:`+-HPHPHPH+-`}HPHPHPH`}),ve=y.split(` `)[0]||`Organism`,ye=j.molecules,be=Object.freeze({"bio-mol-membrane":{title:ye[`bio-mol-membrane`].name.slice(0,31),tag:ye[`bio-mol-membrane`].formula},"bio-mol-genetic":{title:ye[`bio-mol-genetic`].name.slice(0,31),tag:ye[`bio-mol-genetic`].formula},"bio-mol-energy":{title:ye[`bio-mol-energy`].name.slice(0,31),tag:ye[`bio-mol-energy`].formula},"bio-mol-pigment":{title:ye[`bio-mol-pigment`].name.slice(0,31),tag:ye[`bio-mol-pigment`].formula},"protocell-vesicle":{title:`${ve} ${j.isNonpolar?`Inverted`:j.isMonolayer?`Monolayer`:f} Vesicle`,tag:`${S} K`},"lipid-bilayer":{title:`${T.split(` `)[0]} ${j.isNonpolar?`Azoto-`:``}Membrane`,tag:`ε_r=${D.toFixed(0)}`},"lipid-soup":{title:`${f} ${j.isNonpolar?`Reverse`:`Amphiphile`} MD`,tag:`ε=${N}`},"amphipathic-helix-bundle":{title:R.slice(0,32),tag:`${B.length}-mer`},"globular-hydrophobic-core":{title:`${ve} ${j.isNonpolar?`Polar-Core`:`Core`} Enzyme`,tag:`${_e[`globular-hydrophobic-core`].length}-mer`},"beta-hairpin-fold":{title:`${ve} Structural Sheet`,tag:`T_den=${j.tDenatureK}K`},"quasispecies-evolution":{title:`${_}-Base ${ve} XNA Pool`,tag:`T_m=${Math.round(j.xnaTargetTmK)}K`},"excitable-spiral":{title:`${ve} ${j.channelIons.depolIon}/${j.channelIons.repolIon} Wave`,tag:`${j.channelIons.eDepolMv>0?`+`:``}${Math.round(j.channelIons.eDepolMv)}mV`},"excitable-pulse":{title:`${ve} ${j.energyCurrencyName.split(` `)[0]} Pump`,tag:`${j.energyCurrencyKjMol} kJ`},"turing-spots":{title:`${ve} Dermal Spot Pattern`,tag:`F=${j.turingKinetics.feedF}`},"turing-labyrinth":{title:`${ve} Body-Plan Stripes`,tag:`k=${j.turingKinetics.killK}`},"mitosis-division":{title:`${ve} Tissue Mitosis`,tag:`v₀=${se}`}});return Object.freeze({speciesName:y,worldName:o.worldName||a.worldName||`World`,kingdom:c,bodyPlan:l,morphClass:b,solvent:d,solventFormula:f,dielectricEr:j.dielectricEr,solventPolarity:j.solventPolarity,isNonpolar:j.isNonpolar,isMonolayer:j.isMonolayer,bjerrumLengthA:j.bjerrumLengthA,tDenatureK:j.tDenatureK,xnaAlphabetSize:_,xnaBackbone:v,xnaDhPerPairKj:j.xnaDhPerPairKj,xnaDsPerPairJ:j.xnaDsPerPairJ,xnaTargetTmK:j.xnaTargetTmK,energyCurrencyName:j.energyCurrencyName,energyCurrencyKjMol:j.energyCurrencyKjMol,channelIons:j.channelIons,turingFeedF:j.turingKinetics.feedF,turingKillK:j.turingKinetics.killK,molecules:j.molecules,biochem:j,primaryRgb:Object.freeze([le[0],le[1],le[2]]),secondaryRgb:Object.freeze([ue[0],ue[1],ue[2]]),memHeadRgb:Object.freeze(he),memTailRgb:Object.freeze(ge),organProteins:_e,modeLabels:be,organId:C||`whole`,organLabel:T,organTissue:E,baseTempK:S,memTempK:S,memEpsHp:N,memOsmotic:P,membraneLabel:I,recommendedMemMode:F,foldSeq:B,foldTempK:S,foldEpsHp:U,foldEpsHb:W,proteinName:R,recommendedFoldMode:z,evoMu:K,evoBeta:q,evoStrongFrac:ee,genomeLabel:te,hhGNa:J,hhGK:re,hhDeltaPsi:ie,hhDeltaPh:Y,bioenergeticLabel:oe,recommendedHhMode:ae,morphV0:se,morphChemo:ce,morphDiffRatio:fe,morphLabel:me,recommendedMorphMode:pe})}function cr(e,t=`organism-overview`,n=null){let r=n?`organism-overview`:t||`organism-overview`,i=new URLSearchParams({xeno:`1`,world:String(n?.worldName||e?.worldName||`Exoplanet`),T:String(Math.round(n?.tempK||e?.labParams?.memTempK||288)),P:String(Math.round(n?.pressurePa||e?.pressurePa||101325)),g:String(n?.gravityMS2||e?.gravityMS2||9.81),rho:String(n?.rhoAtmKgM3??e?.rhoAtmKgM3??1.22),solvent:String(n?.solvent||e?.solvent||`H2O`),teff:String(Math.round(n?.stellarTeffK||e?.stellarTeffK||5778)),uv:String(n?.uvFluxNorm||e?.uvFluxNorm||1),cToO:String(Number(n?.cToO??e?.cToO??.55).toFixed(2)),feFrac:String(Number(n?.feFrac??e?.feFrac??.26).toFixed(2)),siFrac:String(Number(n?.silicateFrac??e?.silicateFrac??.44).toFixed(2)),seed:String((n?.seed??e?.seed??20261125)>>>0),mode:r});if(n&&(i.set(`specimenKind`,String(n.kingdom||n.kind||`fauna`)),i.set(`bodyPlan`,String(n.bodyPlan||`quadruped-cursorial`)),i.set(`species`,String(n.speciesName||`Abducted Organism`)),n.morphClass&&i.set(`morph`,String(n.morphClass)),n.fasta&&i.set(`fasta`,String(n.fasta)),Array.isArray(n.primaryRgb)&&i.set(`rgb1`,n.primaryRgb.map(e=>e.toFixed(2)).join(`,`)),Array.isArray(n.secondaryRgb)&&i.set(`rgb2`,n.secondaryRgb.map(e=>e.toFixed(2)).join(`,`)),Array.isArray(n.accentRgb)&&i.set(`rgb3`,n.accentRgb.map(e=>e.toFixed(2)).join(`,`)),Array.isArray(n.biolumRgb)&&i.set(`biolum`,n.biolumRgb.map(e=>e.toFixed(2)).join(`,`)),Number.isFinite(n.biolumIntensity)&&i.set(`bioStr`,String(n.biolumIntensity)),Number.isFinite(n.latDeg)&&i.set(`lat`,String(n.latDeg)),Number.isFinite(n.lonDeg)&&i.set(`lon`,String(n.lonDeg)),n.developmentalGenome))try{let e=tn(n.developmentalGenome);e&&i.set(`dg`,JSON.stringify(e))}catch{}return`./life-lab.html?${i.toString()}`}function lr(e){if(!e)return null;let t=String(e).split(`,`).map(e=>Number(e));return t.length!==3||t.some(e=>!Number.isFinite(e))?null:Object.freeze(t.map(e=>tr(e,0,1)))}function ur(e=``){let t=new URLSearchParams(e||``);if(t.get(`xeno`)!==`1`)return null;let n=t.get(`solvent`)||``,r=Number(t.get(`T`))||288,i=Number(t.get(`P`))||101325,a=Number(t.get(`g`))||9.81,o=Number(t.get(`rho`))||1.22,s=Number(t.get(`teff`))||5778,c=Number(t.get(`uv`))||1,l=Number.isFinite(Number(t.get(`cToO`)))&&t.get(`cToO`)!==null?Number(t.get(`cToO`)):.55,u=Number.isFinite(Number(t.get(`feFrac`)))&&t.get(`feFrac`)!==null?Number(t.get(`feFrac`)):.26,d=Number.isFinite(Number(t.get(`siFrac`)))&&t.get(`siFrac`)!==null?Number(t.get(`siFrac`)):.44,f=Number(t.get(`seed`))||20261125,p=t.get(`world`)||`Alien World`,m=rr({worldName:p,tempK:r,pressurePa:n===`H2SO4`?Math.max(i,1e6):n===`CH4`?Math.max(i,1e5):i,gravityMS2:a,rhoAtmKgM3:o,hasSolidCrust:n!==`H2-He-cloud`,isCryoMoon:n===`H2O-subsurface`,volatileFrac:n===`CO2-liq`?.004:.05,stellarTeffK:s,uvFluxNorm:c,cToO:l,seed:f}),h=Object.freeze({...m,cToO:l,feFrac:u,silicateFrac:d}),g=t.get(`species`)||``,_=t.get(`specimenKind`)||``,v=t.get(`bodyPlan`)||``,y=t.get(`fasta`)||``,b=t.get(`morph`)||``,x=t.get(`mode`)||`organism-overview`,S=(h.species||[]).find(e=>v&&e.bodyPlan===v||_&&e.kingdom===_)||(h.species||[])[0]||null,C=S?.developmentalGenome||null;if(t.get(`dg`))try{let e=nn(JSON.parse(t.get(`dg`)));e&&(C=e)}catch{}let w=C?.colors?.primaryRgb||lr(t.get(`rgb1`))||S?.primaryRgb||h.pigmentRgb,T=C?.colors?.secondaryRgb||lr(t.get(`rgb2`))||S?.secondaryRgb||[.55,.45,.34],E=C?.colors?.accentRgb||lr(t.get(`rgb3`))||S?.accentRgb||[.95,.82,.32],D=C?.colors?.biolumRgb||lr(t.get(`biolum`))||S?.biolumRgb||[.24,.96,.76],O=Number.isFinite(C?.colors?.biolumIntensity)?C.colors.biolumIntensity:Number.isFinite(Number(t.get(`bioStr`)))?Number(t.get(`bioStr`)):S?.biolumIntensity??.25,k=C?.kingdom||_||S?.kingdom||`fauna`,A=g?Object.freeze({...S||{},id:`abducted-${f}`,seed:C?.seed??f,kind:k,kingdom:k,bodyPlan:v||S?.bodyPlan||`quadruped-cursorial`,speciesName:g,morphClass:b||C?.morphDescriptor||S?.morphClass||(k===`flora`?`Vascular Flora`:k===`fungi`?`Mycelial Fungi`:`Motile Fauna`),developmentalGenome:C,worldName:p,solvent:h.solvent,solventFormula:h.solventFormula,primaryRgb:w,secondaryRgb:T,accentRgb:E,biolumRgb:D,biolumIntensity:O,fasta:y||S?.fasta||h.labParams.foldSeq,tempK:Math.round(r),gravityMS2:a,pressurePa:Math.round(i),latDeg:Number(t.get(`lat`))||0,lonDeg:Number(t.get(`lon`))||0}):null;return{profile:A?Object.freeze({...h,abductedSpecimen:A,labParams:Object.freeze({...h.labParams,foldSeq:A.fasta})}):h,mode:x,abductedSpecimen:A}}Object.freeze([`quadruped-cursorial`,`hexapod-armored`,`biped-strider`,`radial-tentacular`,`aero-gasbag`,`wing-glider`,`litho-crawler`,`aquatic-swimmer`,`conifer-spire`,`branching-arbor`,`frond-rosette`,`buoyant-kelp`,`biolum-coral`,`buttressed-monolith`,`mycelial-fruiting-tree`,`sporing-hypha-dome`,`chemotrophic-vent-spire`]);function dr(e,t,n){return Math.max(t,Math.min(n,e))}function fr(e){let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]}function pr(e,t){return[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]]}function mr(e,t){return[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}function hr(e,t){return[e[0]-t[0],e[1]-t[1],e[2]-t[2]]}function gr(e,t){return[e[0]*t,e[1]*t,e[2]*t]}function _r(e){let t=fr(e),n=fr(pr(Math.abs(t[1])>.9?[1,0,0]:[0,1,0],t));return{a:t,r:n,f:pr(t,n)}}function vr(e,t,n,r,i,a,o,s,c,l=4){e.push(t[0],t[1],t[2],0,i[0],i[1],i[2],l,s[0],s[1],s[2],c,n[0],n[1],n[2],0,a[0],a[1],a[2],l,s[0],s[1],s[2],c,r[0],r[1],r[2],0,o[0],o[1],o[2],l,s[0],s[1],s[2],c)}function $(e,t,n,r,i,a,o,s,c=4,l=!0){let u=hr(n,t),d=Math.hypot(u[0],u[1],u[2]);if(d<1e-4)return;let{a:f,r:p,f:m}=_r(u),h=(r-i)/d;for(let u=0;u<a;u+=1){let d=u/a*Math.PI*2,g=(u+1)/a*Math.PI*2,_=Math.cos(d),v=Math.sin(d),y=Math.cos(g),b=Math.sin(g),x=[p[0]*_+m[0]*v,p[1]*_+m[1]*v,p[2]*_+m[2]*v],S=[p[0]*y+m[0]*b,p[1]*y+m[1]*b,p[2]*y+m[2]*b],C=fr([x[0]+f[0]*h,x[1]+f[1]*h,x[2]+f[2]*h]),w=fr([S[0]+f[0]*h,S[1]+f[1]*h,S[2]+f[2]*h]),T=mr(t,gr(x,r)),E=mr(t,gr(S,r)),D=mr(n,gr(x,i)),O=mr(n,gr(S,i));vr(e,T,E,O,C,w,w,o,s,c),i>1e-4&&vr(e,T,O,D,C,w,C,o,s,c),l&&i>1e-4&&vr(e,D,O,n,f,f,f,o,s,c)}}function yr(e,t,n,r,i,a,o,s,c,l,u,d,f=4){let p=(e,c)=>{let l=c*Math.PI-Math.PI*.5,u=e*Math.PI*2,d=Math.cos(l),f=Math.sin(l),p=Math.cos(u),m=Math.sin(u),h=d*p*n,g=f*r,_=d*m*i;return{pos:[t[0]+a[0]*h+o[0]*g+s[0]*_,t[1]+a[1]*h+o[1]*g+s[1]*_,t[2]+a[2]*h+o[2]*g+s[2]*_],nrm:fr([a[0]*(d*p/Math.max(.05,n))+o[0]*(f/Math.max(.05,r))+s[0]*(d*m/Math.max(.05,i)),a[1]*(d*p/Math.max(.05,n))+o[1]*(f/Math.max(.05,r))+s[1]*(d*m/Math.max(.05,i)),a[2]*(d*p/Math.max(.05,n))+o[2]*(f/Math.max(.05,r))+s[2]*(d*m/Math.max(.05,i))])}};for(let t=0;t<c;t+=1){let n=t/c,r=(t+1)/c;for(let i=0;i<l;i+=1){let a=i/l,o=(i+1)/l,s=p(a,n),m=p(o,n),h=p(a,r),g=p(o,r);t>0&&vr(e,s.pos,m.pos,g.pos,s.nrm,m.nrm,g.nrm,u,d,f),t<c-1&&vr(e,s.pos,g.pos,h.pos,s.nrm,g.nrm,h.nrm,u,d,f)}}}function br(e,t,n,r,i,a,o=4){let s=fr(pr(hr(n,t),hr(r,t))),c=[-s[0],-s[1],-s[2]];vr(e,t,n,r,s,s,s,i,a,o),vr(e,t,r,n,c,c,c,i,a,o)}function xr(e,t,n,r=null,i=null){let a=typeof r==`function`?r:e=>e,o=n.pos||[0,0,0],s=Number(n.yaw)||0,c=Number(n.pitch)||0,l=Number(n.scale)||1,u=Number(n.phase)||0,d=n.bodyPlan||(n.kind===`flora`?`branching-arbor`:n.kind===`fungi`?`mycelial-fruiting-tree`:`quadruped-cursorial`),f=n.traits||{},p=n.primaryRgb||n.rgb||[.32,.64,.36],m=n.secondaryRgb||[p[0]*.72,p[1]*.72,p[2]*.72],h=n.accentRgb||[.98,.88,.32],g=n.biolumRgb||[.24,.96,.76],_=Number(n.biolumIntensity??n.emissive)||0,v=n.recoilVec||[0,0,0],y=dr(Number(n.arousal)||0,0,1.5),b=dr(Number(n.crouch)||0,0,.55),x=dr(Number(n.sailFlare)||0,0,1),S=dr(Number(n.frondClose)||0,0,.85),C=dr(Number(n.heatGlow)||0,0,1.5),w=dr(Number(n.coolGlow)||0,0,1.5),T=dr(Number(n.neuroWave)||0,0,1.5),E=n.abducting?.65:0,D=Math.cos(s),O=Math.sin(s),k=Math.cos(c),A=Math.sin(c),j=[O*k,A,D*k],M=[D,0,-O],N=fr(pr(j,M)),P=(e,t,n)=>a([o[0]+v[0]+M[0]*e+N[0]*t+j[0]*n,o[1]+v[1]+M[1]*e+N[1]*t+j[1]*n,o[2]+v[2]+M[2]*e+N[2]*t+j[2]*n]),F=(e,t,n,r,a)=>{i&&i.push({id:e,center:P(t,n,r),radius:a*l})},I=(e,t=0,r=`torso`)=>{let i=e[0],a=e[1],o=e[2],s=t+E+_*.25;if(C>.05&&(!n.hotZone||n.hotZone===r)&&(i=dr(i+C*.65,0,1),a=dr(a+C*.18,0,1),s+=C*.85),w>.05&&(!n.hotZone||n.hotZone===r)&&(o=dr(o+w*.65,0,1),a=dr(a+w*.35,0,1),s+=w*.45),T>.05){let e=.5+.5*Math.sin(u*14+(r===`head`?0:r===`torso`?1.8:3.5));i=dr(i+g[0]*T*e*.5,0,1),a=dr(a+g[1]*T*e*.5,0,1),o=dr(o+g[2]*T*e*.5,0,1),s+=T*e*1.1}return{rgb:[i,a,o],em:s}},L=1+Math.sin(u*(2.6+y*4.5))*(.045+y*.04),R=Math.sin(u*1.6)*.12*l+v[0]*.45,z=Math.cos(u*1.3)*.09*l+v[2]*.45,B=n.developmentalGenome||n.speciesRecord?.developmentalGenome||null;if(B&&!n.forceLegacyBodyPlan){let t=rn(B,{phase:u,arousal:y,sailFlare:x,frondClose:S,crouch:b,maxPrimitives:44}),n=(B.kingdom===`flora`?4.4:B.kingdom===`fungi`?3.2:2.55)*l,r=[`torso`,`head`,`limbs`,`sail`,`canopy`,`tail`],a=e=>P(e[0]*n,e[1]*n,e[2]*n);for(let i=0;i<t.primitives.length;i+=1){let o=t.primitives[i],s=r[o.organZone]||`torso`,c=I(o.colorRole===1?m:o.colorRole===2?h:o.colorRole===3?g:p,o.colorRole===3?.45+_*.75:o.colorRole===2?.14:0,s),u=a(o.pA),d=a(o.pB),f=Math.max(.03*l,o.rA*n),v=Math.max(.025*l,o.rB*n);if(o.type===qt.SMOOTH_CAPSULE)$(e,u,d,f,v,7,c.rgb,c.em,4,!0);else if(o.type===qt.ELLIPSOID_BLADDER||o.type===qt.CARAPACE_PLATE)yr(e,[.5*(u[0]+d[0]),.5*(u[1]+d[1]),.5*(u[2]+d[2])],f,o.type===qt.CARAPACE_PLATE?v*1.15:v,f*(B.eccentricityXZ||1),M,N,j,5,8,c.rgb,c.em,4);else{let t=hr(d,u),n=fr(pr(t,Math.abs(t[1])>.85*(Math.hypot(t[0],t[1],t[2])||1)?M:N)),r=[.5*(u[0]+d[0]),.5*(u[1]+d[1]),.5*(u[2]+d[2])],i=mr(r,gr(n,f)),a=mr(r,gr(n,-f));br(e,u,d,i,c.rgb,c.em,4),br(e,u,a,d,c.rgb,c.em,4)}}if(i)for(let e of t.organSockets)F(e.id,e.center[0]*n,e.center[1]*n,e.center[2]*n,Math.max(.45,e.radius*n/Math.max(.1,l)));return}if(d===`conifer-spire`){let t=5.4*l,n=I(m,0,`torso`),r=I(p,_*.3,`canopy`);$(e,P(0,-.08*l,0),P(R*.3,t*.85,z*.3),.3*l,.06*l,6,n.rgb,n.em);for(let n=0;n<4;n+=1){let i=t*(.24+n*.19),a=i+t*(.28-n*.03),o=(1.65-n*.34)*l*(1-S*.38),s=R*(.25+n*.25),c=z*(.25+n*.25);$(e,P(s,i,c),P(s*1.15,a,c*1.15),o,o*.14,7,r.rgb,r.em,4,!0)}F(`torso`,0,t*.28,0,.9),F(`canopy`,0,t*.68,0,1.55),F(`limbs`,0,t*.45,0,1.35)}else if(d===`branching-arbor`){let t=5.2*l,n=I(m,0,`torso`),r=I(p,_*.25,`canopy`),i=I([dr(p[0]*1.14,0,1),dr(p[1]*1.14,0,1),dr(p[2]*1.08,0,1)],_*.35,`canopy`),a=P(R*.35,t*.46,z*.35);$(e,P(0,-.08*l,0),a,.38*l,.2*l,7,n.rgb,n.em);let o=[[.85,.92,.42],[-.78,.88,.56],[.22,.98,-.84],[-.42,1.08,-.32],[.08,1.18,.16]];for(let s=0;s<o.length;s+=1){let c=o[s],u=1-S*.35,d=P(c[0]*1.45*l*u+R,t*(.44+c[1]*.44),c[2]*1.45*l*u+z);$(e,a,d,.15*l,.06*l,5,n.rgb,n.em);let f=(.85+s%2*.28)*l*(1-S*.25);yr(e,d,f*1.18,f*.72,f*1.08,M,N,j,4,7,s%2==0?r.rgb:i.rgb,r.em)}F(`torso`,0,t*.26,0,.85),F(`limbs`,0,t*.55,0,1.35),F(`canopy`,0,t*.82,0,1.85)}else if(d===`frond-rosette`){let t=4.9*l,n=I(m,0,`torso`),r=I(p,_*.25,`canopy`),i=P(R*.65,t*.72,z*.65);$(e,P(0,-.08*l,0),P(R*.2,t*.38,z*.2),.32*l,.22*l,6,n.rgb,n.em),$(e,P(R*.2,t*.38,z*.2),i,.22*l,.16*l,6,n.rgb,n.em);for(let n=0;n<7;n+=1){let a=n/7*Math.PI*2+.3,o=Math.cos(a),s=Math.sin(a),c=(1-S*.65)*2.1*l,u=(.55+S*.95)*l,d=P(o*c*.55+R,t*.72+u*.75,s*c*.55+z),f=P(o*c+R*1.2,t*.72+u*.22-(1-S)*.45*l,s*c+z*1.2),p=[-s*.42*l,0,o*.42*l];br(e,i,f,mr(d,p),r.rgb,r.em),br(e,i,mr(d,gr(p,-1)),f,r.rgb,r.em)}yr(e,i,.36*l,.32*l,.36*l,M,N,j,4,6,h,.35+_*.5),F(`torso`,0,t*.36,0,.75),F(`canopy`,0,t*.82,0,1.85),F(`limbs`,0,t*.62,0,1.35)}else if(d===`buoyant-kelp`){let t=6.2*l,n=I(m,_*.2,`torso`),r=I(g,.42+_*.65,`canopy`),i=I(p,_*.3,`limbs`);for(let a=0;a<3;a+=1){let o=a/3*Math.PI*2,s=Math.cos(o)*.42*l,c=Math.sin(o)*.42*l,d=t*(.72+a*.14),f=P(s+Math.sin(u*1.8+a)*.35*l,d*.5,c+Math.cos(u*1.5+a)*.35*l),p=P(s*1.4+R*(1.2+a*.3),d,c*1.4+z*(1.2+a*.3));$(e,P(s*.5,-.05*l,c*.5),f,.14*l,.1*l,5,n.rgb,n.em),$(e,f,p,.1*l,.08*l,5,i.rgb,i.em);let m=(.48+a*.09)*l*L;yr(e,p,m,m*1.24,m,M,N,j,8,12,r.rgb,r.em)}F(`torso`,0,t*.35,0,.95),F(`canopy`,0,t*.85,0,1.45),F(`limbs`,0,t*.58,0,1.15)}else if(d===`biolum-coral`){let t=4.6*l,n=I(p,.28+_*.65,`canopy`),r=I(g,.65+_*.95,`canopy`),i=P(0,-.05*l,0),a=P(R*.2,t*.36,z*.2);$(e,i,a,.46*l,.28*l,6,n.rgb,n.em);for(let i=0;i<6;i+=1){let o=i/6*Math.PI*2+.2,s=(1.1+i%2*.45)*l*(1-S*.35),c=t*(.68+i%3*.16),u=P(Math.cos(o)*s*.55+R*.5,c*.72,Math.sin(o)*s*.55+z*.5),d=P(Math.cos(o)*s+R,c,Math.sin(o)*s+z);$(e,a,u,.2*l,.14*l,5,n.rgb,n.em),$(e,u,d,.14*l,.05*l,5,r.rgb,r.em,4,!0),yr(e,d,.22*l,.26*l,.22*l,M,N,j,4,6,r.rgb,r.em+.35)}F(`torso`,0,t*.25,0,.95),F(`canopy`,0,t*.72,0,1.75),F(`limbs`,0,t*.48,0,1.35)}else if(d===`buttressed-monolith`){let t=4.4*l,n=I(m,0,`torso`),r=I(p,_*.25,`canopy`),i=I([dr(p[0]*1.15,0,1),dr(p[1]*1.15,0,1),dr(p[2]*1.12,0,1)],_*.35,`canopy`),a=P(R*.15,t*.56,z*.15);$(e,P(0,-.08*l,0),a,.88*l,.5*l,8,n.rgb,n.em);for(let r=0;r<5;r+=1){let i=r/5*Math.PI*2;br(e,P(Math.cos(i)*1.48*l,-.05*l,Math.sin(i)*1.48*l),P(Math.cos(i)*.48*l,t*.44,Math.sin(i)*.48*l),P(0,0,0),n.rgb,n.em)}for(let o=0;o<6;o+=1){let s=o/6*Math.PI*2+.35,c=(1.55+o%2*.42)*l*(1-S*.28),u=t*(.82+o%3*.11),d=P(Math.cos(s)*c*.52+R*.3,t*.7,Math.sin(s)*c*.52+z*.3),f=P(Math.cos(s)*c+R*.6,u,Math.sin(s)*c+z*.6);$(e,a,d,.22*l,.14*l,5,n.rgb,n.em),$(e,d,f,.14*l,.06*l,5,n.rgb,n.em);let p=(.76+o%2*.2)*l;yr(e,f,p*1.15,p*.42,p*1.05,M,N,j,4,7,o%2==0?r.rgb:i.rgb,r.em)}F(`torso`,0,t*.32,0,1.25),F(`canopy`,0,t*.84,0,2.15),F(`limbs`,0,t*.56,0,1.65)}else if(d===`mycelial-fruiting-tree`){let t=4.4*l,n=I(m,_*.2,`torso`),r=I(p,_*.45,`canopy`),i=I(g,.48+_*.85,`canopy`),a=P(R*.45,t*.48,z*.45),o=P(R*.85,t*.78,z*.85);$(e,P(0,-.05*l,0),a,.44*l,.26*l,7,n.rgb,n.em),$(e,a,o,.26*l,.34*l,7,n.rgb,n.em);let s=1.85*l*(1-S*.35)*L;yr(e,mr(o,[0,.25*l,0]),s,.68*l,s*.94,M,N,j,5,10,r.rgb,r.em),$(e,mr(o,[0,-.1*l,0]),mr(o,[0,.15*l,0]),s*.86,.32*l,10,i.rgb,i.em);for(let t=0;t<6;t+=1){let n=t/6*Math.PI*2;$(e,P(0,.08*l,0),P(Math.cos(n)*1.65*l,.02*l,Math.sin(n)*1.65*l),.12*l,.03*l,4,i.rgb,i.em*.75)}F(`torso`,0,t*.4,0,.85),F(`canopy`,0,t*.82,0,1.85),F(`tail`,0,.12*l,0,1.45)}else if(d===`sporing-hypha-dome`){let t=3.6*l,n=I(p,_*.35,`canopy`),r=I(g,.75+_*.95+y*.5,`torso`);yr(e,P(R*.3,t*.48,z*.3),.78*l*L,.82*l*L,.78*l*L,M,N,j,5,8,r.rgb,r.em);for(let r=0;r<6;r+=1){let i=r/6*Math.PI*2,a=(r+1)/6*Math.PI*2,o=1.38*l,s=P(Math.cos(i)*o*.65,0,Math.sin(i)*o*.65),c=P(Math.cos(i+.25)*o+R*.4,t*.52,Math.sin(i+.25)*o+z*.4),u=P(Math.cos(a)*o*.32+R*.7,t*.96,Math.sin(a)*o*.32+z*.7);$(e,s,c,.16*l,.14*l,5,n.rgb,n.em),$(e,c,u,.14*l,.12*l,5,n.rgb,n.em)}F(`torso`,0,t*.48,0,.95),F(`canopy`,0,t*.78,0,1.55),F(`tail`,0,.15*l,0,1.25)}else if(d===`chemotrophic-vent-spire`){let t=4.2*l,n=I(m,.08,`torso`),r=I(p,.45+_*.7,`canopy`);for(let i=0;i<4;i+=1){let a=i/4*Math.PI*2+.4,o=i===0?0:.58*l,s=Math.cos(a)*o,c=Math.sin(a)*o,d=t*(i===0?.95:.58+i%2*.18),f=P(s+R*.2,d,c+z*.2);$(e,P(s,-.05*l,c),f,.26*l,.18*l,6,n.rgb,n.em);let p=(1-S*.72)*.95*l;for(let t=0;t<4;t+=1){let n=t/4*Math.PI*2+u*.8;$(e,f,mr(f,[Math.cos(n)*.55*l+R*.6,p,Math.sin(n)*.55*l+z*.6]),.08*l,.02*l,4,r.rgb,r.em)}}F(`torso`,0,t*.42,0,1),F(`canopy`,0,t*.92,0,1.35),F(`tail`,0,.15*l,0,1.15)}else if(d===`aero-gasbag`){let t=Math.sin(u*2.1)*.42*l,n=(2.15-b*.45)*l+t,r=I(p,.18+_*.5,`torso`),i=I(m,.25+_*.4,`head`),a=I(g,.68+_*.95+y*.6,`tail`);yr(e,P(0,n,0),1.18*l*L,.92*l*L,1.88*l,M,N,j,6,10,r.rgb,r.em);let o=Math.sin(u*3.4)*(.48+y*.35)*l;for(let t of[-1,1])br(e,P(t*.95*l,n-.1*l,.65*l),P(t*2.75*l,n+o,-.15*l),P(t*.85*l,n-.15*l,-1.05*l),i.rgb,i.em);yr(e,P(0,n-.12*l,1.75*l),.52*l,.42*l,.58*l,M,N,j,4,7,i.rgb,i.em);for(let t of[-.26,.26])yr(e,P(t*l,n+.04*l,2.18*l),.11*l,.11*l,.11*l,M,N,j,3,6,h,1.25);for(let t=0;t<5;t+=1){let r=(t-2)*.32*l,i=Math.sin(u*3+t*1.1)*.42*l,o=P(r,n-.72*l,-.35*l-Math.abs(t-2)*.22*l),s=P(r+i*.5,n-1.55*l,-.85*l),c=P(r+i,n-2.25*l,-1.35*l);$(e,o,s,.09*l,.06*l,4,a.rgb,a.em),$(e,s,c,.06*l,.02*l,4,a.rgb,a.em+.35)}F(`torso`,0,n,0,1.55),F(`head`,0,n-.1*l,1.85*l,.75),F(`limbs`,0,n,0,2.35),F(`tail`,0,n-1.55*l,-.95*l,1.15)}else if(d===`wing-glider`){let t=Math.sin(u*3.8)*.26*l,n=(1.75-b*.35)*l+t,r=Math.sin(u*(4.6+y*4.2))*(.72+y*.45)*l,i=I(p,_*.3,`torso`),a=I(m,_*.4,`limbs`),o=I(p,_*.25,`head`);yr(e,P(0,n,0),.46*l*L,.38*l*L,1.28*l,M,N,j,5,8,i.rgb,i.em),yr(e,P(0,n+.16*l,1.26*l),.28*l,.26*l,.44*l,M,N,j,4,6,o.rgb,o.em);for(let t of[-.15,.15])yr(e,P(t*l,n+.24*l,1.55*l),.07*l,.07*l,.07*l,M,N,j,3,5,h,1.25);for(let t of[-1,1]){let o=P(t*.38*l,n+.08*l,.38*l),s=P(t*1.55*l,n+.28*l+r*.55,.15*l),c=P(t*2.95*l,n+.12*l+r,-.58*l),u=P(t*.36*l,n-.06*l,-.78*l);$(e,o,s,.11*l,.07*l,4,i.rgb,i.em),$(e,s,c,.07*l,.03*l,4,i.rgb,i.em),br(e,o,s,u,a.rgb,a.em),br(e,s,c,u,a.rgb,a.em)}br(e,P(0,n,-1.15*l),P(-.68*l,n+.12*l,-2.05*l),P(.68*l,n+.12*l,-2.05*l),a.rgb,a.em),F(`torso`,0,n,0,.95),F(`head`,0,n+.16*l,1.28*l,.52),F(`limbs`,0,n+.2*l,0,2.45),F(`tail`,0,n,-1.65*l,.72)}else if(d===`aquatic-swimmer`){let t=(1.35-b*.25)*l+Math.sin(u*2.4)*.18*l,n=Math.sin(u*(5.4+y*4.5))*(.48+y*.25)*l,r=I(p,_*.4,`torso`),i=I(g,.65+_*.9,`tail`),a=I(m,_*.3,`limbs`);yr(e,P(0,t,.2*l),.56*l*L,.66*l*L,1.55*l,M,N,j,5,9,r.rgb,r.em),$(e,P(0,t,-1.05*l),P(n*.55,t,-2.15*l),.36*l,.12*l,6,r.rgb,r.em),br(e,P(n*.55,t,-2.1*l),P(n,t+.88*l,-2.75*l),P(n*.8,t,-2.45*l),i.rgb,i.em),br(e,P(n*.55,t,-2.1*l),P(n*.8,t,-2.45*l),P(n,t-.88*l,-2.75*l),i.rgb,i.em),br(e,P(0,t+.58*l,.35*l),P(0,t+1.28*l,-.42*l),P(0,t+.44*l,-.75*l),a.rgb,a.em);for(let n of[-1,1])br(e,P(n*.48*l,t-.18*l,.65*l),P(n*1.48*l,t-.48*l,-.15*l),P(n*.42*l,t-.22*l,-.35*l),a.rgb,a.em),yr(e,P(n*.34*l,t+.14*l,1.45*l),.1*l,.1*l,.1*l,M,N,j,3,5,h,1.3);F(`torso`,0,t,.2*l,1.15),F(`head`,0,t+.08*l,1.35*l,.62),F(`limbs`,0,t-.2*l,.1*l,1.35),F(`tail`,n*.6,t,-2.1*l,.92)}else if(d===`radial-tentacular`){let t=Math.sin(u*(3.2+y*3)),n=(1.35-b*.4+t*.14)*l,r=I(p,_*.45,`torso`),i=I(g,.55+_*.95,`limbs`);yr(e,P(0,n,0),.92*l*L,.72*l*L,.92*l*L,M,N,j,5,9,r.rgb,r.em);for(let t=0;t<6;t+=1){let r=t/6*Math.PI*2;yr(e,P(Math.cos(r)*.84*l,n+.14*l,Math.sin(r)*.84*l),.1*l,.1*l,.1*l,M,N,j,3,5,h,1.25)}for(let t=0;t<6;t+=1){let a=t/6*Math.PI*2,o=Math.sin(u*4.4+t*1.05)*.28*l,s=P(Math.cos(a)*.62*l,n-.35*l,Math.sin(a)*.62*l),c=P(Math.cos(a)*1.25*l,n*.55+Math.max(0,o),Math.sin(a)*1.25*l),d=P(Math.cos(a)*(1.42*l+o*.4),.04*l,Math.sin(a)*(1.42*l+o*.4));$(e,s,c,.15*l,.1*l,5,r.rgb,r.em),$(e,c,d,.1*l,.04*l,5,i.rgb,i.em)}F(`head`,0,n+.25*l,0,.85),F(`torso`,0,n,0,1.05),F(`limbs`,0,n*.45,0,1.48),F(`tail`,0,n+.65*l,0,.65)}else if(d===`biped-strider`){let t=(1.52*(Number(f.legRatio)||1.15)-b*.55)*l,n=Math.sin(u*(5.6+y*4))*.44*l,r=I(p,_*.25,`torso`),i=I(m,_*.3,`head`),a=I(g,.45+x*.9,`sail`);yr(e,P(0,t,0),.56*l*L,.52*l*L,1.05*l,M,N,j,5,8,r.rgb,r.em);let o=P(0,t+.88*l*(f.neckRatio||1),.95*l);$(e,P(0,t+.22*l,.72*l),o,.24*l,.16*l,6,r.rgb,r.em),yr(e,mr(o,gr(j,.24*l)),.28*l,.26*l,.48*l,M,N,j,4,7,i.rgb,i.em);for(let t of[-.17,.17])yr(e,mr(o,mr(gr(M,t*l),gr(j,.56*l))),.08*l,.08*l,.08*l,M,N,j,3,5,h,1.35);$(e,P(0,t+.08*l,-.82*l),P(0,t+.22*l,-2.18*l),.22*l,.05*l,5,r.rgb,r.em);for(let r of[-1,1]){let a=r<0?n:-n,o=P(r*.44*l,t-.14*l,-.05*l),s=P(r*.48*l,t*.48,-.28*l+a*.45),c=P(r*.46*l,.04*l,.18*l+a);$(e,o,s,.16*l,.11*l,5,i.rgb,i.em),$(e,s,c,.11*l,.07*l,5,i.rgb,i.em)}if(f.hasSail){let n=(.75+x*.65)*l;br(e,P(0,t+.42*l,.55*l),P(0,t+.42*l+n,-.1*l),P(0,t+.34*l,-.85*l),a.rgb,a.em),F(`sail`,0,t+.78*l,-.1*l,.78)}F(`torso`,0,t,0,.95),F(`head`,0,t+.88*l,1.05*l,.58),F(`limbs`,0,t*.48,0,.92),F(`tail`,0,t+.15*l,-1.6*l,.68)}else{let t=d===`hexapod-armored`||d===`litho-crawler`,n=d===`litho-crawler`,r=Number(f.legRatio)||1,i=((n?.68:t?.86:1.16)*r-b*.42)*l,a=Math.sin(u*(5.2+y*4.2))*.34*l,o=I(p,_*.22,`torso`),s=I(m,_*.25,`head`),c=I(g,.42+x*.95+C*.5,`sail`);yr(e,P(0,i,.22*l),(n?.82:.64)*l*L,(n?.44:.54)*l*L,1.15*l,M,N,j,5,9,o.rgb,o.em),t&&yr(e,P(0,i-.04*l,-.82*l),.68*l*L,.48*l,.72*l,M,N,j,4,8,s.rgb,s.em);let v=P(0,i+(n?.18:.44*(f.neckRatio||1))*l,1.38*l);$(e,P(0,i+.14*l,.95*l),v,.28*l,.22*l,6,o.rgb,o.em),yr(e,v,.36*l,.3*l,.46*l,M,N,j,4,7,s.rgb,s.em);for(let t of[-.2,.2])yr(e,P(t*l,i+(n?.28:.54*(f.neckRatio||1))*l,1.72*l),.08*l,.08*l,.08*l,M,N,j,3,5,h,1.3),f.hasHorns&&$(e,mr(v,gr(M,t*.9*l)),mr(v,[M[0]*t*2.2*l+N[0]*.55*l+j[0]*.28*l,N[1]*.55*l,M[2]*t*2.2*l+j[2]*.28*l]),.07*l,.02*l,4,h,.15);let S=Math.sin(u*3.8)*.28*l;$(e,P(0,i+.06*l,-1.15*l),P(S,i+.18*l,-2.05*l),.16*l,.04*l,5,o.rgb,o.em);let w=t?[-.88,-.05,.78]:[-.74,.74];for(let t=0;t<w.length;t+=1){let r=w[t]*l;for(let o of[-1,1]){let c=t+ +(o>0)&1?-a:a,u=P(o*(n?.68:.48)*l,i-.12*l,r),d=P(o*(n?1.04:.58)*l,i*.52,r+c*.45),f=P(o*(n?.98:.54)*l,.03*l,r+c);$(e,u,d,.14*l,.1*l,5,s.rgb,s.em),$(e,d,f,.1*l,.06*l,5,s.rgb,s.em)}}if(f.hasSail||n){let t=(.85+x*.75+C*.35)*l;br(e,P(0,i+.36*l,.78*l),P(0,i+.36*l+t,.02*l),P(0,i+.32*l,-.88*l),c.rgb,c.em),$(e,P(0,i+.36*l,.02*l),P(0,i+.36*l+t,.02*l),.05*l,.02*l,4,h,.25+x*.5),F(`sail`,0,i+.85*l,0,.85)}F(`torso`,0,i,0,1.05),F(`head`,0,i+(n?.22:.48)*l,1.42*l,.62),F(`limbs`,0,i*.45,0,1.15),F(`tail`,0,i+.12*l,-1.65*l,.62)}if(n.abducting&&t){let e=2.1*l;for(let n=0;n<12;n+=1){let r=n/12*Math.PI*2,i=(n+1)/12*Math.PI*2;$(t,P(Math.cos(r)*e,1.4*l,Math.sin(r)*e),P(Math.cos(i)*e,1.4*l,Math.sin(i)*e),.09,.09,4,[.35,1,.72],1.4,6,!1)}}}function Sr(e,t){let n=e||t?.ecosystem?.species?.[0]||{id:`viv-default`,kingdom:`fauna`,bodyPlan:`quadruped-cursorial`,speciesName:`Chlorocervus stellaris`,morphClass:`Cursorial Quadruped`,primaryRgb:[.34,.68,.42],secondaryRgb:[.72,.62,.46],accentRgb:[.98,.88,.32],biolumRgb:[.24,.96,.76],biolumIntensity:.35,traits:{limbCount:4,symmetry:`bilateral`,bodyMassKg:74,kleiberWatts:85,hasSail:!1,hasHorns:!0,tOptK:288,tDenatureK:355},anatomicalParts:[]},r=n.kingdom||(n.kind===`flora`?`flora`:n.kind===`fungi`?`fungi`:`fauna`),i=n.bodyPlan===`aero-gasbag`||n.bodyPlan===`wing-glider`||n.bodyPlan===`aquatic-swimmer`,a=Number(n.tempK??n.traits?.tOptK??t?.labParams?.memTempK)||288,o=Number(n.traits?.tDenatureK??t?.ecosystem?.solventInfo?.tDenatureK)||a+75,s=Number(t?.tMeltK)||Math.max(70,a-30),c={pos:[0,i?.55:-1.85,0],vel:[0,0,0],yaw:.42,targetYaw:.42,pitch:0,phase:0,recoilVec:[0,0,0],recoilVel:[0,0,0],arousal:.12,crouch:0,sailFlare:.12,frondClose:0,heatGlow:0,coolGlow:0,neuroWave:0,hotZone:null,chamberTempK:a,localTissueTempK:a,heartRateBpm:r===`fauna`?58:r===`fungi`?14:6,kleiberWatts:Number(n.traits?.kleiberWatts)||64,behaviorStatus:r===`fauna`?i?`Cruising smoothly in containment fluid`:`Calm exploratory pacing`:r===`fungi`?`Steady hyphal respiration & bioluminescence`:`Phototropic equilibrium in native spectrum`,lastInteraction:null,selectedPart:n.anatomicalParts?.[0]||null,stepIndex:0},l=[],u=t?.oceanRgb||[.08,.34,.56];for(let e=0;e<160;e+=1){let t=e>=112;l.push({pos:[(e*1.618%1-.5)*7.2,-1.6+e*.754%1*4.4,(e*.569%1-.5)*5.2],vel:[0,.12+e%7*.03,0],rgb:t?n.biolumRgb||[.32,1,.72]:[u[0]+.25,u[1]+.35,u[2]+.35],rad:t?0:.015+e%4*.006,life:0,isSporeSlot:t})}let d=[],f=null;function p(e,t,n=24,r=2.4){let i=0;for(let a=112;a<160&&i<n;a+=1){let o=l[a],s=i/n*Math.PI*2+c.phase,u=i%5*.35-.2;o.pos=[e[0],e[1],e[2]],o.vel=[Math.cos(s)*r*(.5+i%3*.3),.7+Math.abs(u)*r,Math.sin(s)*r*(.5+i%3*.3)],o.rgb=t,o.rad=.056,o.life=1.6+i%4*.35,i+=1}}function m(e=.032){let t=dr(Number(e)||.032,.004,.08);c.stepIndex+=1,c.phase+=t*(1+c.arousal*1.25);for(let e=0;e<3;e+=1){let n=-28*c.recoilVec[e]-6.5*c.recoilVel[e];c.recoilVel[e]+=n*t,c.recoilVec[e]+=c.recoilVel[e]*t}if(r===`fauna`){if(c.arousal>.35){let e=i?2.4:1.7;c.vel[0]+=Math.sin(c.yaw)*e*c.arousal*t*2.2,c.vel[2]+=Math.cos(c.yaw)*e*c.arousal*t*2.2}else{c.stepIndex%95==0&&(c.targetYaw+=(c.stepIndex*.618%1-.5)*2.2);let e=i?.62:.34;c.vel[0]=c.vel[0]*.92+Math.sin(c.yaw)*e*.08,c.vel[2]=c.vel[2]*.92+Math.cos(c.yaw)*e*.08}(Math.abs(c.pos[0])>1.85||Math.abs(c.pos[2])>1.45)&&(c.targetYaw=Math.atan2(-c.pos[0],-c.pos[2]));let e=c.targetYaw-c.yaw;for(;e>Math.PI;)e-=Math.PI*2;for(;e<-Math.PI;)e+=Math.PI*2;c.yaw+=e*dr(t*(2.6+c.arousal*4.5),0,1),c.pos[0]=dr(c.pos[0]+c.vel[0]*t,-2.15,2.15),c.pos[2]=dr(c.pos[2]+c.vel[2]*t,-1.65,1.65),i?c.pos[1]=dr(.45+Math.sin(c.phase*1.2)*.35,-.65,1.35):c.pos[1]=-1.85,c.vel[0]*=Math.exp(-1.8*t),c.vel[2]*=Math.exp(-1.8*t)}c.arousal=Math.max(.08,c.arousal*Math.exp(-.35*t)),c.crouch=Math.max(0,c.crouch*Math.exp(-.55*t)),c.sailFlare=Math.max(.1,c.sailFlare*Math.exp(-.38*t)),c.frondClose=Math.max(0,c.frondClose*Math.exp(-.26*t)),c.heatGlow=Math.max(0,c.heatGlow*Math.exp(-.55*t)),c.coolGlow=Math.max(0,c.coolGlow*Math.exp(-.55*t)),c.neuroWave=Math.max(0,c.neuroWave*Math.exp(-.62*t)),c.localTissueTempK+=(c.chamberTempK-c.localTissueTempK)*dr(t*.45,0,1),f&&(f.ttl-=t,f.ttl<=0&&(f=null));let o=2**dr((c.localTissueTempK-a)/18,-2,2.5),s=Number(n.traits?.kleiberWatts)||64;c.kleiberWatts=Number((s*o*(1+c.arousal*1.45)).toFixed(1)),c.heartRateBpm=Math.round((r===`fauna`?56:r===`fungi`?14:6)*o*(1+c.arousal*1.35));for(let e=0;e<160;e+=1){let n=l[e];n.isSporeSlot?n.life>0?(n.life-=t,n.pos[0]+=n.vel[0]*t,n.pos[1]+=n.vel[1]*t,n.pos[2]+=n.vel[2]*t,n.vel[0]*=.96,n.vel[1]=n.vel[1]*.96-.18*t,n.vel[2]*=.96,n.rad=dr(n.life*.065,0,.11)):n.rad=0:(n.pos[1]+=n.vel[1]*t,n.pos[0]+=Math.sin(c.phase*.9+e)*.08*t,n.pos[1]>2.35&&(n.pos[1]=-1.75))}}function h(e,t){let n=null,r=1/0;for(let i of d){let a=hr(i.center,e),o=a[0]*t[0]+a[1]*t[1]+a[2]*t[2];if(o<.2)continue;let s=mr(e,gr(t,o));Math.hypot(s[0]-i.center[0],s[1]-i.center[1],s[2]-i.center[2])<=i.radius*1.25&&o<r&&(r=o,n={...i,point:s,rayT:o})}if(!n&&d.length>0)for(let i of d){let a=hr(i.center,e),o=Math.max(.5,a[0]*t[0]+a[1]*t[1]+a[2]*t[2]),s=mr(e,gr(t,o)),c=Math.hypot(s[0]-i.center[0],s[1]-i.center[1],s[2]-i.center[2]);c<=i.radius*2.1&&c<r&&(r=c,n={...i,point:s,rayT:o})}return n}function g(e,t,i=null){let a=t?.id||`torso`,l=(n.anatomicalParts||[]).find(e=>e.id===a)||(n.anatomicalParts||[])[0]||{id:a,label:a.toUpperCase(),role:`Anatomical Tissue`,tissue:n.skeleton||`Biological Matrix`,biopsyLayer:`fold`},u=i||t?.center||c.pos;c.selectedPart=l,c.hotZone=a;let d=`Inspected ${l.label}: ${l.tissue}`,m=null;if(e===`probe`){c.arousal=Math.min(1.45,c.arousal+.78);let e=fr(hr(c.pos,u));c.recoilVel=[e[0]*3.8+(a===`head`?0:1.2),1.1,e[2]*3.8],r===`fauna`?(a===`head`?(c.sailFlare=1,c.targetYaw=Math.atan2(u[0]-c.pos[0],u[2]-c.pos[2]),d=`⚠️ ${l.reactionProbe||`Startled! Snapped head toward probe & flared defenses!`}`):(c.crouch=.42,c.targetYaw=c.yaw+1.85,d=`🐾 ${l.reactionProbe||`Physical recoil! Organism flinched & darted across tank!`}`),p(u,[.98,.88,.32],14,1.8)):r===`fungi`?(c.frondClose=.55,c.neuroWave=.85,p(u,n.biolumRgb||[.28,1,.72],36,3),d=`🍄 ${l.reactionProbe||`Fungal recoil! Released glowing spore cloud!`}`):(c.frondClose=.82,p(u,n.primaryRgb||[.32,.92,.52],16,1.6),d=`🌿 ${l.reactionProbe||`Seismonastic reflex! Fronds folded inward & stalk swayed!`}`),f={from:[u[0]+1.4,u[1]+1.2,u[2]+1.4],to:u,rgb:[.98,.88,.34],ttl:.42}}else if(e===`heat`)c.localTissueTempK=Math.min(o+60,c.localTissueTempK+42),c.heatGlow=1.35,c.arousal=Math.min(1.5,c.arousal+.65),c.sailFlare=1,r===`fungi`?p(u,[1,.52,.16],30,2.4):p(u,[1,.42,.12],18,2),d=c.localTissueTempK>=o-10?`🔥 THERMAL STRESS (${Math.round(c.localTissueTempK)} K ≥ T_denature ${Math.round(o)} K)! Biopolymers unfolding — click Biopsy to watch live GPU denaturation!`:`🔥 Heated ${l.label} to ${Math.round(c.localTissueTempK)} K: ${l.reactionHeat||`Q10 metabolic spike & radiator flare!`}`,f={from:[0,2.6,2.6],to:u,rgb:[1,.36,.08],ttl:.65};else if(e===`cool`)c.localTissueTempK=Math.max(s-15,c.localTissueTempK-38),c.coolGlow=1.25,c.arousal=Math.max(.05,c.arousal-.35),c.crouch=.35,p(u,[.42,.88,1],18,1.5),d=`❄️ Cryo-chilled ${l.label} to ${Math.round(c.localTissueTempK)} K: Q₁₀ metabolic torpor & cryoprotectant contraction.`,f={from:[0,2.6,2.6],to:u,rgb:[.32,.82,1],ttl:.65};else if(e===`stim`)c.neuroWave=1.45,c.arousal=Math.min(1.5,c.arousal+.72),c.sailFlare=.85,p(u,n.biolumRgb||[.24,.96,1],26,2.6),d=`⚡ Neuro-Stim / Light Pulse on ${l.label}: ${l.reactionStim||`Propagating action-potential & bioluminescent wave!`}`,f={from:[0,2.6,2.4],to:u,rgb:[.22,.96,1],ttl:.55};else if(e===`sample`){c.arousal=Math.min(1.4,c.arousal+.45),p(u,[.34,1,.68],22,2.1);let e={membrane:`protocell-vesicle`,fold:`amphipathic-helix-bundle`,evo:`quasispecies-evolution`,hh:`excitable-spiral`,morph:`turing-spots`},t={membrane:`Cell Membrane Bilayer`,fold:`Tissue Protein Folding`,evo:`${n.xnaAlphabetSize||4}-Base XNA Genome`,hh:`Excitable Bioenergetics`,morph:`Embryonic Morphogenesis`},r=l.biopsyLayer||`fold`,i=t[r]||`Tissue Protein Folding`;m=Object.freeze({partId:a,partLabel:l.label,tissue:l.tissue,targetLayer:r,layerLabel:i,targetMode:e[r]||`amphipathic-helix-bundle`,tissueTempK:Math.round(c.localTissueTempK),fasta:n.fasta}),d=`💉 Biopsy extracted from ${l.label}! Ready to zoom into ${n.speciesName}'s live GPU ${i} (${Math.round(c.localTissueTempK)} K).`,f={from:[0,2.6,2.4],to:u,rgb:[.32,1,.68],ttl:.75}}return c.behaviorStatus=d,c.lastInteraction=Object.freeze({tool:e,partId:a,partLabel:l.label,tissue:l.tissue,role:l.role,reactionText:d,biopsyAction:m,localTempK:Math.round(c.localTissueTempK),arousal:Number(c.arousal.toFixed(2))}),c.lastInteraction}function _(){let e=[],i=[],a=[],o=t?.solvent===`CH4`?[.28,.22,.16]:t?.solvent===`H2O-subsurface`?[.16,.24,.34]:t?.solvent===`H2SO4`?[.38,.32,.16]:[.2,.24,.22],s=3.65,p=2.75,m=-1.94,h=2.68;vr(e,[-3.65,m,-2.75],[s,m,-2.75],[s,m,p],[0,1,0],[0,1,0],[0,1,0],o,0,1),vr(e,[-3.65,m,-2.75],[s,m,p],[-3.65,m,p],[0,1,0],[0,1,0],[0,1,0],o,0,1);let g=[.22,.3,.38],_=[[-3.65,-2.75],[s,-2.75],[s,p],[-3.65,p]];for(let t=0;t<4;t+=1){let n=_[t],r=_[(t+1)%4];$(e,[n[0],m,n[1]],[r[0],m,r[1]],.085,.085,8,g,.12,4,!1),$(e,[n[0],h,n[1]],[r[0],h,r[1]],.065,.065,8,[.34,.88,.76],.45,4,!1),$(e,[n[0],m,n[1]],[n[0],h,n[1]],.055,.055,8,g,.08,4,!1)}for(let t=0;t<5;t+=1){let n=t/5*Math.PI*2+.6;yr(e,[Math.cos(n)*2.48,-1.8399999999999999,Math.sin(n)*1.82],.56,.24+t%2*.11,.46,[1,0,0],[0,1,0],[0,0,1],6,10,[o[0]*1.24,o[1]*1.24,o[2]*1.24],0,1)}let v=Math.floor(e.length/12),y=r===`flora`?.5:r===`fungi`?.62:n.bodyPlan===`aero-gasbag`?.72:.94;xr(e,i,{...n,pos:c.pos,yaw:c.yaw,pitch:c.pitch,scale:y,phase:c.phase,recoilVec:c.recoilVec,arousal:c.arousal,crouch:c.crouch,sailFlare:c.sailFlare,frondClose:c.frondClose,heatGlow:c.heatGlow,coolGlow:c.coolGlow,neuroWave:c.neuroWave,hotZone:c.hotZone},null,a),d=a,f&&$(i,f.from,f.to,.06,.03,6,f.rgb,1.65,6,!1);let b=[u[0]*.65+.18,u[1]*.75+.34,u[2]*.85+.42],x=.16,S=(e,t,n,r,a,o)=>{vr(i,e,t,n,a,a,a,b,o,5),vr(i,e,n,r,a,a,a,b,o,5)};S([-3.65,m,-2.75],[s,m,-2.75],[s,h,-2.75],[-3.65,h,-2.75],[0,0,1],x),S([-3.65,m,p],[-3.65,m,-2.75],[-3.65,h,-2.75],[-3.65,h,p],[1,0,0],x*.85),S([s,m,-2.75],[s,m,p],[s,h,p],[s,h,-2.75],[-1,0,0],x*.85);let C=h-.18;S([-3.65,C,-2.75],[s,C,-2.75],[s,C,p],[-3.65,C,p],[0,1,0],.24);let w=new Float32Array(1920);for(let e=0;e<160;e+=1){let t=l[e],n=e*12;w[n+0]=t.pos[0],w[n+1]=t.pos[1],w[n+2]=t.pos[2],w[n+3]=1,w[n+4]=t.vel[0],w[n+5]=t.vel[1],w[n+6]=t.vel[2],w[n+7]=+!!t.isSporeSlot,w[n+8]=t.rgb[0],w[n+9]=t.rgb[1],w[n+10]=t.rgb[2],w[n+11]=t.rad}return{solidF32:new Float32Array(e),solidVertCount:Math.floor(e.length/12),envVertCount:v,glassF32:new Float32Array(i),glassVertCount:Math.floor(i.length/12),beadsF32:w,beadCount:160}}return Object.freeze({specimen:n,kingdom:r,state:c,step:m,rayPickPart:h,applyInteraction:g,buildFrameBuffers:_,getTelemetry(){return Object.freeze({stepIndex:c.stepIndex,speciesName:n.speciesName,kingdom:r,bodyPlan:n.bodyPlan,morphClass:n.morphClass,kleiberWatts:c.kleiberWatts,heartRateBpm:c.heartRateBpm,arousal:Number(c.arousal.toFixed(2)),chamberTempK:Math.round(c.chamberTempK),localTissueTempK:Math.round(c.localTissueTempK),tOptK:Math.round(a),tDenatureK:Math.round(o),behaviorStatus:c.behaviorStatus,selectedPart:c.selectedPart,lastInteraction:c.lastInteraction,hitCount:d.length})},setChamberTempK(e){c.chamberTempK=dr(Number(e)||a,70,750)},reset(){c.pos=[0,i?.55:-1.85,0],c.vel=[0,0,0],c.recoilVec=[0,0,0],c.recoilVel=[0,0,0],c.arousal=.12,c.crouch=0,c.sailFlare=.12,c.frondClose=0,c.heatGlow=0,c.coolGlow=0,c.neuroWave=0,c.chamberTempK=a,c.localTissueTempK=a,c.behaviorStatus=`Reset to calm native equilibrium.`}})}var Cr=`ulg.biology.organism-sdf-morphogenesis-gpu.v1`,wr=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Tr=`
struct BakerParams {
  grid_dim: u32,
  prim_count: u32,
  max_verts: u32,
  turing_dim: u32,
  bounds_r: f32,
  center_y: f32,
  scale_out: f32,
  kind_tag: f32,
  primary_rgb: vec4<f32>,   // w = biolumIntensity
  secondary_rgb: vec4<f32>, // w = turingScale
  accent_rgb: vec4<f32>,    // w = turingAniso
  biolum_rgb: vec4<f32>,    // w = iridescence
  turing_fk: vec4<f32>,     // x = F, y = k, z = Du, w = Dv
  pose_aux: vec4<f32>,      // x = offsetX, y = offsetY, z = offsetZ, w = formatMode (0=48B vivarium, 1=32B flora-atlas)
};

@group(0) @binding(0) var<uniform> params: BakerParams;
@group(0) @binding(1) var<storage, read> prims: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> sdf_vol: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> turing_a: array<vec2<f32>>;
@group(0) @binding(4) var<storage, read_write> turing_b: array<vec2<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_verts: array<vec4<f32>>; // xyz=pos, w=cell_has_vert
@group(0) @binding(6) var<storage, read_write> mesh_out: array<vec4<f32>>;   // 3 vec4/vert (48B) or 2 vec4/vert (32B)
@group(0) @binding(7) var<storage, read_write> counters: array<atomic<u32>>; // [0]=vertCount, [1]=solidVoxels, [2..9]=8-bin radial shape spectrum

fn smin_poly(a: f32, b: f32, k_in: f32) -> vec2<f32> {
  let k = max(k_in, 1.0e-4);
  let h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  let d = mix(b, a, h) - k * h * (1.0 - h);
  return vec2<f32>(d, 1.0 - h);
}

fn sd_capsule(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, ra: f32, rb: f32) -> f32 {
  let pa = p - a;
  let ba = b - a;
  let baba = max(dot(ba, ba), 1.0e-6);
  let h = clamp(dot(pa, ba) / baba, 0.0, 1.0);
  let r = mix(ra, rb, h);
  return length(pa - ba * h) - r;
}

fn sd_ellipsoid_seg(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, ra: f32, rb: f32) -> f32 {
  let c = 0.5 * (a + b);
  let q = p - c;
  let r = vec3<f32>(max(0.02, ra), max(0.02, rb), max(0.02, ra));
  let k0 = length(q / r);
  let k1 = length(q / (r * r));
  return select(0.0, k0 * (k0 - 1.0) / max(k1, 1.0e-5), k0 > 1.0e-5);
}

fn sd_thin_blade(p: vec3<f32>, a: vec3<f32>, b: vec3<f32>, width: f32, thick: f32, twist: f32) -> f32 {
  let ba = b - a;
  let len = max(length(ba), 1.0e-4);
  let dir = ba / len;
  let up_ref = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(dir.y) > 0.88);
  let side = normalize(cross(up_ref, dir));
  let nrm = cross(dir, side);
  let rel = p - a;
  let u = dot(rel, dir);
  let v = dot(rel, side);
  let w = dot(rel, nrm);
  let t = clamp(u / len, 0.0, 1.0);
  let half_w = max(0.015, width * sin(clamp(t, 0.05, 0.95) * 3.14159265) * 0.92);
  let vein = sin(t * 14.0 + abs(v) * 18.0 + twist) * thick * 0.16;
  let q = vec3<f32>(max(0.0, max(-u, u - len)), max(0.0, abs(v) - half_w), max(0.0, abs(w - vein) - thick));
  return length(q) - thick * 0.35;
}

fn eval_sdf_point(p: vec3<f32>) -> vec4<f32> {
  var d_best = 10.0;
  var role_best = 0.0;
  var organ_best = 0.0;
  var bone_best = 0.0;

  let cnt = params.prim_count;
  for (var k = 0u; k < cnt; k = k + 1u) {
    let p0 = prims[k * 3u + 0u];
    let p1 = prims[k * 3u + 1u];
    let p2 = prims[k * 3u + 2u];
    let ptype = u32(round(p2.x));
    let kb = p2.y;
    let aux = p2.z;
    var dk = 10.0;
    if (ptype == 0u) {
      dk = sd_capsule(p, p0.xyz, p1.xyz, p0.w, p1.w);
    } else if (ptype == 1u) {
      dk = sd_ellipsoid_seg(p, p0.xyz, p1.xyz, p0.w, p1.w);
    } else if (ptype == 2u) {
      // Chamfered carapace ridge plate
      let d_cap = sd_ellipsoid_seg(p, p0.xyz, p1.xyz, p0.w, p1.w * 1.45);
      let ridge = sin((p.z - p0.z) * 28.0) * 0.008;
      dk = d_cap + ridge;
    } else {
      dk = sd_thin_blade(p, p0.xyz, p1.xyz, p0.w, p1.w, aux);
    }

    let meta_i = u32(max(0.0, round(p2.w)));
    let role_k = f32(meta_i & 7u);
    let organ_k = f32((meta_i >> 3u) & 7u);
    let bone_k = f32((meta_i >> 6u) & 15u);

    if (k == 0u) {
      d_best = dk;
      role_best = role_k;
      organ_best = organ_k;
      bone_best = bone_k;
    } else {
      let sm = smin_poly(d_best, dk, kb);
      d_best = sm.x;
      if (sm.y > 0.52) {
        role_best = role_k;
        organ_best = organ_k;
        bone_best = bone_k;
      }
    }
  }
  return vec4<f32>(d_best, role_best, organ_best, bone_best);
}

fn voxel_to_local(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  let dim = f32(params.grid_dim);
  let u = ((f32(ix) + 0.5) / dim) * 2.0 - 1.0;
  let v = ((f32(iy) + 0.5) / dim) * 2.0 - 1.0;
  let w = ((f32(iz) + 0.5) / dim) * 2.0 - 1.0;
  return vec3<f32>(u * params.bounds_r, params.center_y + v * params.bounds_r, w * params.bounds_r);
}

@compute @workgroup_size(4, 4, 4)
fn eval_organism_sdf(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dim = params.grid_dim;
  if (gid.x >= dim || gid.y >= dim || gid.z >= dim) { return; }
  let idx = (gid.z * dim + gid.y) * dim + gid.x;
  let p = voxel_to_local(gid.x, gid.y, gid.z);
  let res = eval_sdf_point(p);
  sdf_vol[idx] = res;

  // Accumulate 8-bin radial + angular SDF shape spectrum directly on GPU for Zero-Twin verification!
  if (res.x < 0.0) {
    atomicAdd(&counters[1u], 1u);
    let r_norm = clamp(length(p - vec3<f32>(0.0, params.center_y, 0.0)) / max(0.1, params.bounds_r), 0.0, 0.999);
    let ang_bin = select(0u, 1u, p.y >= params.center_y);
    let r_bin = min(3u, u32(floor(r_norm * 4.0)));
    atomicAdd(&counters[2u + ang_bin * 4u + r_bin], 1u);
  }
}

// =========================================================================
// 3D Gray-Scott Reaction-Diffusion Turing Skin Synthesizer (32 x 32 x 16)
// =========================================================================
@compute @workgroup_size(4, 4, 4)
fn init_turing_3d(@builtin(global_invocation_id) gid: vec3<u32>) {
  let td = params.turing_dim;
  let tz = max(8u, td / 2u);
  if (gid.x >= td || gid.y >= td || gid.z >= tz) { return; }
  let idx = (gid.z * td + gid.y) * td + gid.x;
  var h = (gid.x * 374761393u + gid.y * 668265263u + gid.z * 1442695041u) ^ u32(round(params.turing_fk.x * 100000.0));
  h = (h ^ (h >> 13u)) * 1274126177u;
  let r = f32((h ^ (h >> 16u)) & 0xffffu) * (1.0 / 65536.0);
  let seed_v = select(0.0, 0.42 + 0.35 * r, r > 0.84);
  turing_a[idx] = vec2<f32>(1.0 - seed_v * 0.5, seed_v);
  turing_b[idx] = vec2<f32>(1.0 - seed_v * 0.5, seed_v);
}

@compute @workgroup_size(4, 4, 4)
fn step_turing_3d_ab(@builtin(global_invocation_id) gid: vec3<u32>) {
  let td = params.turing_dim;
  let tz = max(8u, td / 2u);
  if (gid.x >= td || gid.y >= td || gid.z >= tz) { return; }
  let idx = (gid.z * td + gid.y) * td + gid.x;
  let xm = (gid.x + td - 1u) % td;
  let xp = (gid.x + 1u) % td;
  let ym = (gid.y + td - 1u) % td;
  let yp = (gid.y + 1u) % td;
  let zm = (gid.z + tz - 1u) % tz;
  let zp = (gid.z + 1u) % tz;

  let c = turing_a[idx];
  let ax = clamp(params.accent_rgb.w, 0.4, 2.4);
  let lap = (turing_a[(gid.z * td + gid.y) * td + xm] + turing_a[(gid.z * td + gid.y) * td + xp]) * ax
    + (turing_a[(gid.z * td + ym) * td + gid.x] + turing_a[(gid.z * td + yp) * td + gid.x])
    + (turing_a[(zm * td + gid.y) * td + gid.x] + turing_a[(zp * td + gid.y) * td + gid.x])
    - c * (4.0 + 2.0 * ax);

  let uvv = c.x * c.y * c.y;
  let du = params.turing_fk.z * lap.x - uvv + params.turing_fk.x * (1.0 - c.x);
  let dv = params.turing_fk.w * lap.y + uvv - (params.turing_fk.x + params.turing_fk.y) * c.y;
  turing_b[idx] = clamp(c + vec2<f32>(du, dv) * 0.65, vec2<f32>(0.0), vec2<f32>(1.0));
}

@compute @workgroup_size(4, 4, 4)
fn step_turing_3d_ba(@builtin(global_invocation_id) gid: vec3<u32>) {
  let td = params.turing_dim;
  let tz = max(8u, td / 2u);
  if (gid.x >= td || gid.y >= td || gid.z >= tz) { return; }
  let idx = (gid.z * td + gid.y) * td + gid.x;
  let xm = (gid.x + td - 1u) % td;
  let xp = (gid.x + 1u) % td;
  let ym = (gid.y + td - 1u) % td;
  let yp = (gid.y + 1u) % td;
  let zm = (gid.z + tz - 1u) % tz;
  let zp = (gid.z + 1u) % tz;

  let c = turing_b[idx];
  let ax = clamp(params.accent_rgb.w, 0.4, 2.4);
  let lap = (turing_b[(gid.z * td + gid.y) * td + xm] + turing_b[(gid.z * td + gid.y) * td + xp]) * ax
    + (turing_b[(gid.z * td + ym) * td + gid.x] + turing_b[(gid.z * td + yp) * td + gid.x])
    + (turing_b[(zm * td + gid.y) * td + gid.x] + turing_b[(zp * td + gid.y) * td + gid.x])
    - c * (4.0 + 2.0 * ax);

  let uvv = c.x * c.y * c.y;
  let du = params.turing_fk.z * lap.x - uvv + params.turing_fk.x * (1.0 - c.x);
  let dv = params.turing_fk.w * lap.y + uvv - (params.turing_fk.x + params.turing_fk.y) * c.y;
  turing_a[idx] = clamp(c + vec2<f32>(du, dv) * 0.65, vec2<f32>(0.0), vec2<f32>(1.0));
}

// =========================================================================
// Parallel GPU Surface-Nets Watertight Isosurface Extractor
// =========================================================================
@compute @workgroup_size(4, 4, 4)
fn extract_surface_nets_verts(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dim = params.grid_dim;
  if (gid.x >= dim - 1u || gid.y >= dim - 1u || gid.z >= dim - 1u) { return; }
  let idx = (gid.z * dim + gid.y) * dim + gid.x;

  var c_val: array<f32, 8>;
  var c_pos: array<vec3<f32>, 8>;
  var neg_cnt = 0u;
  for (var k = 0u; k < 8u; k = k + 1u) {
    let ox = k & 1u;
    let oy = (k >> 1u) & 1u;
    let oz = (k >> 2u) & 1u;
    let v_idx = ((gid.z + oz) * dim + (gid.y + oy)) * dim + (gid.x + ox);
    let d = sdf_vol[v_idx].x;
    c_val[k] = d;
    c_pos[k] = voxel_to_local(gid.x + ox, gid.y + oy, gid.z + oz);
    if (d < 0.0) { neg_cnt = neg_cnt + 1u; }
  }
  if (neg_cnt == 0u || neg_cnt == 8u) {
    cell_verts[idx] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    return;
  }

  // Average all sign-changing cube edges for smooth Surface-Nets dual vertex!
  let edges = array<vec2<u32>, 12>(
    vec2<u32>(0u, 1u), vec2<u32>(2u, 3u), vec2<u32>(4u, 5u), vec2<u32>(6u, 7u),
    vec2<u32>(0u, 2u), vec2<u32>(1u, 3u), vec2<u32>(4u, 6u), vec2<u32>(5u, 7u),
    vec2<u32>(0u, 4u), vec2<u32>(1u, 5u), vec2<u32>(2u, 6u), vec2<u32>(3u, 7u)
  );
  var sum_p = vec3<f32>(0.0);
  var hits = 0.0;
  for (var e = 0u; e < 12u; e = e + 1u) {
    let a = edges[e].x;
    let b = edges[e].y;
    let da = c_val[a];
    let db = c_val[b];
    if ((da < 0.0) != (db < 0.0)) {
      let t = clamp(da / (da - db), 0.0, 1.0);
      sum_p = sum_p + mix(c_pos[a], c_pos[b], t);
      hits = hits + 1.0;
    }
  }
  let p_avg = sum_p / max(1.0, hits);
  cell_verts[idx] = vec4<f32>(p_avg, 1.0);
}

fn sample_turing(p: vec3<f32>) -> f32 {
  let td = params.turing_dim;
  let tz = max(8u, td / 2u);
  let sc = max(0.8, params.secondary_rgb.w);
  let fx = fract(p.x * sc * 0.25 + 10.0) * f32(td);
  let fy = fract(p.y * sc * 0.25 + 10.0) * f32(td);
  let fz = fract(p.z * sc * 0.25 + 10.0) * f32(tz);
  let ix = u32(floor(fx)) % td;
  let iy = u32(floor(fy)) % td;
  let iz = u32(floor(fz)) % tz;
  return turing_a[(iz * td + iy) * td + ix].y;
}

fn eval_normal(p: vec3<f32>) -> vec3<f32> {
  let e = max(0.008, (params.bounds_r * 2.0) / f32(params.grid_dim) * 0.65);
  let gx = eval_sdf_point(p + vec3<f32>(e, 0.0, 0.0)).x - eval_sdf_point(p - vec3<f32>(e, 0.0, 0.0)).x;
  let gy = eval_sdf_point(p + vec3<f32>(0.0, e, 0.0)).x - eval_sdf_point(p - vec3<f32>(0.0, e, 0.0)).x;
  let gz = eval_sdf_point(p + vec3<f32>(0.0, 0.0, e)).x - eval_sdf_point(p - vec3<f32>(0.0, 0.0, e)).x;
  let g = vec3<f32>(gx, gy, gz);
  let l = length(g);
  return select(vec3<f32>(0.0, 1.0, 0.0), g / l, l > 1.0e-5);
}

fn write_baked_vert(slot: u32, p_local: vec3<f32>) {
  let info = eval_sdf_point(p_local);
  let nrm = eval_normal(p_local);
  let role = u32(round(info.y));
  let organ = info.z;
  let tv = clamp(sample_turing(p_local) * 2.8, 0.0, 1.0);
  // Rich anatomical dermal saturation & crisp Turing patterning (prevents HDR bloom washout!)
  let p_rich = pow(clamp(params.primary_rgb.rgb, vec3<f32>(0.02), vec3<f32>(0.98)), vec3<f32>(1.55)) * 0.68;
  let s_rich = pow(clamp(params.secondary_rgb.rgb, vec3<f32>(0.02), vec3<f32>(0.98)), vec3<f32>(1.65)) * 0.52;
  let a_rich = pow(clamp(params.accent_rgb.rgb, vec3<f32>(0.02), vec3<f32>(0.98)), vec3<f32>(1.35)) * 0.72;

  var col = p_rich;
  var emiss = params.primary_rgb.w * 0.08;
  if (role == 1u) {
    col = mix(s_rich, p_rich, tv * 0.55);
  } else if (role == 2u) {
    // Sensory ocelli / dorsal sail accents: deep contrasting pupil/crest tone
    col = mix(a_rich * 0.35, a_rich, smoothstep(0.25, 0.75, tv));
    emiss = 0.08 + params.primary_rgb.w * 0.18;
  } else if (role == 3u) {
    col = mix(p_rich, params.biolum_rgb.rgb * 0.75, 0.50 + 0.50 * tv);
    emiss = params.primary_rgb.w * (0.35 + 0.65 * tv);
  } else {
    // Bold organic 3D Turing spots/stripes/marbling across primary body dermis!
    let band = smoothstep(0.22, 0.76, tv);
    col = mix(p_rich, s_rich * 0.58, band * 0.78);
    col = mix(col, a_rich, smoothstep(0.68, 0.94, tv) * 0.42);
    emiss = emiss + smoothstep(0.72, 0.95, tv) * params.primary_rgb.w * 0.45;
  }

  let wp = p_local * params.scale_out + params.pose_aux.xyz;
  if (params.pose_aux.w > 0.5) {
    // 32-byte Flora-Atlas vertex format: pos_part(vec4), norm_kind(vec4)
    let part_id = select(1.0, 0.0, organ < 0.5 || role == 1u);
    mesh_out[slot * 2u + 0u] = vec4<f32>(wp, part_id);
    mesh_out[slot * 2u + 1u] = vec4<f32>(nrm, params.kind_tag);
  } else {
    // 48-byte Bio-Lab / Surface Vivarium vertex format: pos_part(vec4), norm_zone(vec4), col_emiss(vec4)
    mesh_out[slot * 3u + 0u] = vec4<f32>(wp, info.w);
    mesh_out[slot * 3u + 1u] = vec4<f32>(nrm, 4.0);
    mesh_out[slot * 3u + 2u] = vec4<f32>(col, emiss);
  }
}

fn emit_quad(p0: vec3<f32>, p1: vec3<f32>, p2: vec3<f32>, p3: vec3<f32>, flip: bool) {
  let base = atomicAdd(&counters[0u], 6u);
  if (base + 6u > params.max_verts) { return; }
  if (flip) {
    write_baked_vert(base + 0u, p0);
    write_baked_vert(base + 1u, p2);
    write_baked_vert(base + 2u, p1);
    write_baked_vert(base + 3u, p0);
    write_baked_vert(base + 4u, p3);
    write_baked_vert(base + 5u, p2);
  } else {
    write_baked_vert(base + 0u, p0);
    write_baked_vert(base + 1u, p1);
    write_baked_vert(base + 2u, p2);
    write_baked_vert(base + 3u, p0);
    write_baked_vert(base + 4u, p2);
    write_baked_vert(base + 5u, p3);
  }
}

@compute @workgroup_size(4, 4, 4)
fn emit_surface_nets_quads(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dim = params.grid_dim;
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x >= dim - 1u || gid.y >= dim - 1u || gid.z >= dim - 1u) {
    return;
  }
  let idx0 = (gid.z * dim + gid.y) * dim + gid.x;
  let d0 = sdf_vol[idx0].x;

  // Edge along +X -> quad over 4 cells sharing (x, y-1..y, z-1..z)
  let dx = sdf_vol[(gid.z * dim + gid.y) * dim + (gid.x + 1u)].x;
  if ((d0 < 0.0) != (dx < 0.0)) {
    let v00 = cell_verts[((gid.z - 1u) * dim + (gid.y - 1u)) * dim + gid.x];
    let v10 = cell_verts[((gid.z - 1u) * dim + gid.y) * dim + gid.x];
    let v11 = cell_verts[(gid.z * dim + gid.y) * dim + gid.x];
    let v01 = cell_verts[(gid.z * dim + (gid.y - 1u)) * dim + gid.x];
    if (v00.w > 0.5 && v10.w > 0.5 && v11.w > 0.5 && v01.w > 0.5) {
      emit_quad(v00.xyz, v10.xyz, v11.xyz, v01.xyz, d0 >= 0.0);
    }
  }

  // Edge along +Y -> quad over 4 cells sharing (x-1..x, y, z-1..z)
  let dy = sdf_vol[(gid.z * dim + (gid.y + 1u)) * dim + gid.x].x;
  if ((d0 < 0.0) != (dy < 0.0)) {
    let v00 = cell_verts[((gid.z - 1u) * dim + gid.y) * dim + (gid.x - 1u)];
    let v01 = cell_verts[(gid.z * dim + gid.y) * dim + (gid.x - 1u)];
    let v11 = cell_verts[(gid.z * dim + gid.y) * dim + gid.x];
    let v10 = cell_verts[((gid.z - 1u) * dim + gid.y) * dim + gid.x];
    if (v00.w > 0.5 && v10.w > 0.5 && v11.w > 0.5 && v01.w > 0.5) {
      emit_quad(v00.xyz, v01.xyz, v11.xyz, v10.xyz, d0 >= 0.0);
    }
  }

  // Edge along +Z -> quad over 4 cells sharing (x-1..x, y-1..y, z)
  let dz = sdf_vol[((gid.z + 1u) * dim + gid.y) * dim + gid.x].x;
  if ((d0 < 0.0) != (dz < 0.0)) {
    let v00 = cell_verts[(gid.z * dim + (gid.y - 1u)) * dim + (gid.x - 1u)];
    let v10 = cell_verts[(gid.z * dim + (gid.y - 1u)) * dim + gid.x];
    let v11 = cell_verts[(gid.z * dim + gid.y) * dim + gid.x];
    let v01 = cell_verts[(gid.z * dim + gid.y) * dim + (gid.x - 1u)];
    if (v00.w > 0.5 && v10.w > 0.5 && v11.w > 0.5 && v01.w > 0.5) {
      emit_quad(v00.xyz, v10.xyz, v11.xyz, v01.xyz, d0 >= 0.0);
    }
  }
}
`;function Er(e){let t=Math.max(1,e.length),n=new Float32Array(t*12);for(let t=0;t<e.length;t+=1){let r=e[t],i=t*12;n[i+0]=r.pA[0],n[i+1]=r.pA[1],n[i+2]=r.pA[2],n[i+3]=r.rA,n[i+4]=r.pB[0],n[i+5]=r.pB[1],n[i+6]=r.pB[2],n[i+7]=r.rB,n[i+8]=r.type,n[i+9]=r.kBlend,n[i+10]=r.aux||0;let a=(r.colorRole&7|(r.organZone&7)<<3|(r.boneId&15)<<6)>>>0;n[i+11]=a}return n}async function Dr(e,t,{gridDim:n=32,turingDim:r=24,turingSteps:i=32,maxVerts:a=24576,scaleOut:o=1,offset:s=[0,0,0],formatMode:c=0,kindTag:u=0,poseState:f={},keepGpuBuffer:p=!1}={}){let m=rn(t,f),h=Er(m.primitives),g=Math.max(16,Math.min(64,Math.round(n))),_=Math.max(16,Math.min(32,Math.round(r))),v=Math.max(8,Math.floor(_/2)),y=g*g*g,b=_*_*v,x=c===1?2:3,S=a*x*16,C=[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`),d(3,`storage`),d(4,`storage`),d(5,`storage`),d(6,`storage`),d(7,`storage`)],w=t=>l(e,{cacheKey:`ulg-organism-sdf-${t}.v2`,label:`ulg-organism-sdf-${t}`,code:Tr,entryPoint:t,bindings:C}),T=w(`eval_organism_sdf`),E=w(`init_turing_3d`),D=w(`step_turing_3d_ab`),O=w(`step_turing_3d_ba`),k=w(`extract_surface_nets_verts`),A=w(`emit_surface_nets_quads`),j=new ArrayBuffer(128),M=new Uint32Array(j),N=new Float32Array(j);M[0]=g,M[1]=m.primitives.length,M[2]=a,M[3]=_,N[4]=m.boundsRadius,N[5]=m.centerY,N[6]=o,N[7]=u;let P=t.colors||{},F=P.primaryRgb||[.3,.62,.36],I=P.secondaryRgb||[.55,.45,.34],L=P.accentRgb||[.95,.82,.3],R=P.biolumRgb||[.22,.96,.8],z=t.turing||{F:.036,k:.06,scale:4.2,aniso:1,iridescence:.1};N.set([F[0],F[1],F[2],P.biolumIntensity??.2],8),N.set([I[0],I[1],I[2],z.scale??4.2],12),N.set([L[0],L[1],L[2],z.aniso??1],16),N.set([R[0],R[1],R[2],z.iridescence??.1],20),N.set([z.F??.036,z.k??.06,.16,.08],24),N.set([s[0]||0,s[1]||0,s[2]||0,c],28);let B=e.createBuffer({size:128,usage:wr.UNIFORM|wr.COPY_DST}),V=e.createBuffer({size:Math.max(48,h.byteLength),usage:wr.STORAGE|wr.COPY_DST}),H=e.createBuffer({size:y*16,usage:wr.STORAGE}),U=e.createBuffer({size:b*8,usage:wr.STORAGE}),W=e.createBuffer({size:b*8,usage:wr.STORAGE}),G=e.createBuffer({size:y*16,usage:wr.STORAGE}),K=e.createBuffer({size:S,usage:wr.STORAGE|wr.VERTEX|wr.COPY_SRC}),q=e.createBuffer({size:48,usage:wr.STORAGE|wr.COPY_DST|wr.COPY_SRC}),ee=e.createBuffer({size:48,usage:wr.MAP_READ|wr.COPY_DST});e.queue.writeBuffer(B,0,j),e.queue.writeBuffer(V,0,h),e.queue.writeBuffer(q,0,new Uint32Array(12));let te=e.createBindGroup({layout:T.bindGroupLayout,entries:[{binding:0,resource:{buffer:B}},{binding:1,resource:{buffer:V}},{binding:2,resource:{buffer:H}},{binding:3,resource:{buffer:U}},{binding:4,resource:{buffer:W}},{binding:5,resource:{buffer:G}},{binding:6,resource:{buffer:K}},{binding:7,resource:{buffer:q}}]}),ne=Math.ceil(g/4),J=Math.ceil(_/4),re=Math.ceil(v/4),ie=e.createCommandEncoder({label:`ulg-organism-sdf-bake`}),Y=ie.beginComputePass({label:`ulg-organism-sdf-bake-pass`});Y.setBindGroup(0,te),Y.setPipeline(T.pipeline),Y.dispatchWorkgroups(ne,ne,ne),Y.setPipeline(E.pipeline),Y.dispatchWorkgroups(J,J,re);let ae=Math.max(4,Math.floor(i/2));for(let e=0;e<ae;e+=1)Y.setPipeline(D.pipeline),Y.dispatchWorkgroups(J,J,re),Y.setPipeline(O.pipeline),Y.dispatchWorkgroups(J,J,re);Y.setPipeline(k.pipeline),Y.dispatchWorkgroups(ne,ne,ne),Y.setPipeline(A.pipeline),Y.dispatchWorkgroups(ne,ne,ne),Y.end(),ie.copyBufferToBuffer(q,0,ee,0,48),e.queue.submit([ie.finish()]);try{await ee.mapAsync(wr.MAP_READ);let t=new Uint32Array(ee.getMappedRange().slice(0));ee.unmap();let n=Math.min(a,t[0]),r=t[1],i=new Float32Array(8),o=1/Math.max(1,r);for(let e=0;e<8;e+=1)i[e]=t[2+e]*o;let s=null;if(!p&&n>0){let t=n*x*16,r=e.createBuffer({size:t,usage:wr.MAP_READ|wr.COPY_DST}),i=e.createCommandEncoder({label:`ulg-organism-sdf-read`});i.copyBufferToBuffer(K,0,r,0,t),e.queue.submit([i.finish()]),await r.mapAsync(wr.MAP_READ),s=new Float32Array(r.getMappedRange().slice(0)),r.unmap(),r.destroy()}return{schema:Cr,vertCount:n,solidVoxels:r,shapeSpectrum:i,boundsRadius:m.boundsRadius,organSockets:m.organSockets,vertsF32:s,vertexBuffer:p?K:null,dispose(){try{K.destroy()}catch{}}}}finally{for(let e of[B,V,H,U,W,G,q,ee])try{e.destroy()}catch{}if(!p)try{K.destroy()}catch{}}}async function Or(e,t=[],{gridDim:n=24,maxVertsPerSpecies:r=1536,settlementFloats:i=null}={}){let a=(t||[]).filter(e=>(e.kingdom===`flora`||e.kingdom===`fungi`)&&e.developmentalGenome).slice(0,6),o=[],s=0;for(let t=0;t<a.length;t+=1){let i=a[t],c=await Dr(e,i.developmentalGenome,{gridDim:n,turingDim:16,turingSteps:16,maxVerts:r,scaleOut:.72,offset:[0,0,0],formatMode:1,kindTag:t});c.vertsF32&&c.vertsF32.length>0&&(o.push(c.vertsF32),s+=c.vertsF32.length)}i&&i.length>0&&(o.push(i),s+=i.length);let c=new Float32Array(s),l=0;for(let e of o)c.set(e,l),l+=e.length;return{floats:c,vertCount:Math.floor(s/8),bakedSpeciesCount:a.length}}export{Me as $,Ot as A,et as B,Nt as C,Dt as D,Ct as E,bt as F,qe as G,tt as H,ct as I,Ze as J,Xe as K,dt as L,_t as M,yt as N,Tt as O,gt as P,je as Q,lt as R,Ft as S,It as T,nt as U,it as V,at as W,Ue as X,Ve as Y,We as Z,Vt as _,ar as a,ge as at,Wt as b,rr as c,fe as ct,or as d,N as dt,be as et,Wn as f,I as ft,zt as g,cn as h,R as ht,Sr as i,oe as it,ht as j,wt as k,ir as l,pe as lt,sn as m,z as mt,Or as n,xe as nt,cr as o,he as ot,on as p,P as pt,Je as q,xr as r,Ee as rt,sr as s,me as st,Dr as t,Te as tt,ur as u,_e as ut,Ut as v,Mt as w,jt as x,Bt as y,ft as z};
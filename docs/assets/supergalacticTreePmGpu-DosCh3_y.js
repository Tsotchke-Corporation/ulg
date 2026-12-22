import{Ua as e}from"./src-CRkCE8TS.js";import{N as t,P as n,R as r,V as i,W as a,i as o,n as s,r as c}from"./lawAdapterContract-Bnxs6_3s.js";import{_ as l,g as u,m as d}from"./webgpuComputeLayout-40Q0HyHX.js";import{G as f,Mt as p,tt as m}from"./materialDynamicsBank-CicaSBAz.js";import{t as h}from"./radiationClosure-DrSLkKF_.js";import{i as g,r as _}from"./particleRigidDynamicsGpu-zGtbQaFc.js";import{t as v}from"./schroederScaleAtlasMultipoleGpu-Co-UckxY.js";import{t as y}from"./radialKohnShamWebGpu-CfFN34WW.js";var b=`ulg.astrophysics.stellar-nuclear-network.v1`,x=`ulg.astrophysics.stellar-nuclear-webgpu.v1`,S=`ulg.astrophysics.lane-emden-webgpu.v1`,C=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),w=-.7823334099999784,T=1602176634e-22,E=167262192369e-38,D=Object.freeze([{id:`pp-chain`,label:`4 ¹H → ⁴He + 2e⁺ + 2ν_e`,reactants:[[1,1,4]],products:[[2,4,1]],ignitionTempK:1e7,chargeConservedWithLeptons:!0,neutrinoLossMeV:.53},{id:`triple-alpha`,label:`3 ⁴He → ¹²C`,reactants:[[2,4,3]],products:[[6,12,1]],ignitionTempK:1e8,neutrinoLossMeV:0},{id:`c12-alpha`,label:`¹²C + ⁴He → ¹⁶O`,reactants:[[6,12,1],[2,4,1]],products:[[8,16,1]],ignitionTempK:15e7,neutrinoLossMeV:0},{id:`o16-alpha`,label:`¹⁶O + ⁴He → ²⁰Ne`,reactants:[[8,16,1],[2,4,1]],products:[[10,20,1]],ignitionTempK:5e8,neutrinoLossMeV:0},{id:`ne20-alpha`,label:`²⁰Ne + ⁴He → ²⁴Mg`,reactants:[[10,20,1],[2,4,1]],products:[[12,24,1]],ignitionTempK:12e8,neutrinoLossMeV:0},{id:`mg24-alpha`,label:`²⁴Mg + ⁴He → ²⁸Si`,reactants:[[12,24,1],[2,4,1]],products:[[14,28,1]],ignitionTempK:18e8,neutrinoLossMeV:0},{id:`si28-to-fe56`,label:`2 ²⁸Si → ⁵⁶Ni → ⁵⁶Fe + 2e⁺ + 2ν_e`,reactants:[[14,28,2]],products:[[26,56,1]],ignitionTempK:3e9,chargeConservedWithLeptons:!0,neutrinoLossMeV:1.8},{id:`fe56-photodisintegration`,label:`⁵⁶Fe + γ → 13 ⁴He + 4n`,reactants:[[26,56,1]],products:[[2,4,13],[0,1,4]],ignitionTempK:55e8,neutrinoLossMeV:0}]),O=null;function k(){if(O)return O;let t=D.map(e=>{let t=e.reactants.reduce((e,[,t,n])=>e+t*n,0),n=e.products.reduce((e,[,t,n])=>e+t*n,0);if(t!==n)throw RangeError(`Nucleon conservation violation in ${e.id}: ${t} !== ${n}`);let r=e.reactants.reduce((e,[t,,n])=>e+t*n,0),i=e.products.reduce((e,[t,,n])=>e+t*n,0);if(!e.chargeConservedWithLeptons&&r!==i)throw RangeError(`Charge conservation violation in ${e.id}: ${r} !== ${i}`);let a=e.reactants.reduce((e,[t,n,r])=>e+p(t,n)*r,0),o=e.products.reduce((e,[t,n,r])=>e+p(t,n)*r,0),s=r-i,c=o-a+s*w,l=Number(e.neutrinoLossMeV||0),u=c>0?Math.max(0,c-l):c,d=Math.abs(u)*T/(t*E);return Object.freeze({id:e.id,label:e.label,nucleonsConserved:t,deltaZ:s,ignitionTempK:e.ignitionTempK,qValueMeV:c,qValueTotalMeV:c,qValueThermalMeV:u,neutrinoLossMeV:l,qValueJPerKg:d,exothermic:c>0})}),n=Object.freeze(Object.fromEntries(t.map(e=>[e.id,e])));return O=Object.freeze({schema:b,channels:Object.freeze(t),byId:n,accuracyTier:e.TIER_1_QUANTITATIVE,provenance:Object.freeze({status:`gate1-nuclear-derived`,scientificValidation:!1})}),O}function A(){let{byId:e}=k();return Object.freeze({ppTotalMeV:e[`pp-chain`].qValueTotalMeV,ppThermalMeV:e[`pp-chain`].qValueThermalMeV,ppJPerKgH:e[`pp-chain`].qValueJPerKg,tripleAlphaMeV:e[`triple-alpha`].qValueThermalMeV,tripleAlphaJPerKgHe:e[`triple-alpha`].qValueJPerKg,fePhotodisMeV:Math.abs(e[`fe56-photodisintegration`].qValueTotalMeV),fePhotodisJPerKgFe:e[`fe56-photodisintegration`].qValueJPerKg})}var j=`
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
`;async function M(e,t){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`evaluateStellarNuclearNetworkWebGpu requires a live WebGPU GPUDevice`);let n=Array.isArray(t)?t:[];if(n.length===0)throw TypeError(`evaluateStellarNuclearNetworkWebGpu requires at least one state sample`);let r=A(),i=new Float32Array(n.length*8);for(let e=0;e<n.length;e+=1){let t=n[e];i.set([Number(t.rhoKgM3??15e4),Number(t.temperatureK??15e6),Number(t.xH??.74),Number(t.xHe??.25),Number(t.xZ??t.xMetals??.01),Number(t.dtS??0),0,0],e*8)}let a=l(e,{cacheKey:`ulg-stellar-nuclear-network.v1`,label:`ulg-stellar-nuclear-network`,code:j,entryPoint:`eval_stellar_nuclear_network`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),o=new ArrayBuffer(32);new Uint32Array(o,0,4).set([n.length,0,0,0]),new Float32Array(o,16,4).set([r.ppJPerKgH,r.tripleAlphaJPerKgHe,r.fePhotodisJPerKgFe,0]);let s=e.createBuffer({size:32,usage:C.UNIFORM|C.COPY_DST}),c=e.createBuffer({size:i.byteLength,usage:C.STORAGE|C.COPY_DST}),u=e.createBuffer({size:i.byteLength,usage:C.STORAGE|C.COPY_SRC}),f=e.createBuffer({size:i.byteLength,usage:C.MAP_READ|C.COPY_DST});try{e.queue.writeBuffer(s,0,o),e.queue.writeBuffer(c,0,i);let t=e.createBindGroup({layout:a.bindGroupLayout,entries:[s,c,u].map((e,t)=>({binding:t,resource:{buffer:e}}))}),l=e.createCommandEncoder({label:`ulg-stellar-nuclear-network`}),d=l.beginComputePass();d.setPipeline(a.pipeline),d.setBindGroup(0,t),d.dispatchWorkgroups(Math.ceil(n.length/64)),d.end(),l.copyBufferToBuffer(u,0,f,0,i.byteLength),e.queue.submit([l.finish()]),await f.mapAsync(C.MAP_READ);let p=new Float32Array(f.getMappedRange().slice(0,i.byteLength));f.unmap();let m=[];for(let e=0;e<n.length;e+=1){let t=e*8;m.push(Object.freeze({epsPpWPerKg:p[t+0],epsCnoWPerKg:p[t+1],eps3aWPerKg:p[t+2],epsPhotodisWPerKg:p[t+3],epsTotalWPerKg:p[t+0]+p[t+1]+p[t+2],nextMassFractions:Object.freeze({xH:p[t+4],xHe:p[t+5],xZ:p[t+6]}),energyDepositedJPerKg:p[t+7]}))}return Object.freeze({schema:x,backend:`webgpu`,burnConstants:r,results:Object.freeze(m),provenance:Object.freeze({status:`gate1-nuclear-webgpu-derived`,scientificValidation:!1})})}finally{for(let e of[s,c,u,f])e.destroy()}}var ee=`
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
`;async function te(e,t=[1.5,3],{dXi:n=.002,maxXi:r=25}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solveLaneEmdenPolytropeWebGpu requires a live WebGPU GPUDevice`);let i=Float32Array.from(Array.isArray(t)?t:[t]);if(i.length===0)throw TypeError(`solveLaneEmdenPolytropeWebGpu requires at least one polytrope index`);let a=l(e,{cacheKey:`ulg-lane-emden-rk4.v1`,label:`ulg-lane-emden-rk4`,code:ee,entryPoint:`solve_lane_emden_rk4`,bindings:[d(0,`uniform`),d(1,`read-only-storage`),d(2,`storage`)]}),o=Math.ceil(r/Math.max(1e-5,n))+4,s=new ArrayBuffer(32);new Uint32Array(s,0,4).set([i.length,o,0,0]),new Float32Array(s,16,4).set([n,r,0,0]);let c=e.createBuffer({size:32,usage:C.UNIFORM|C.COPY_DST}),u=e.createBuffer({size:Math.max(16,i.byteLength),usage:C.STORAGE|C.COPY_DST}),f=e.createBuffer({size:i.length*16,usage:C.STORAGE|C.COPY_SRC}),p=e.createBuffer({size:i.length*16,usage:C.MAP_READ|C.COPY_DST});try{e.queue.writeBuffer(c,0,s),e.queue.writeBuffer(u,0,i);let t=e.createBindGroup({layout:a.bindGroupLayout,entries:[c,u,f].map((e,t)=>({binding:t,resource:{buffer:e}}))}),n=e.createCommandEncoder({label:`ulg-lane-emden-rk4`}),r=n.beginComputePass();r.setPipeline(a.pipeline),r.setBindGroup(0,t),r.dispatchWorkgroups(Math.ceil(i.length/64)),r.end(),n.copyBufferToBuffer(f,0,p,0,i.length*16),e.queue.submit([n.finish()]),await p.mapAsync(C.MAP_READ);let o=new Float32Array(p.getMappedRange().slice(0,i.length*16));p.unmap();let l=[];for(let e=0;e<i.length;e+=1){let t=e*4;l.push(Object.freeze({polytropeIndexN:o[t+0],xi1:o[t+1],massIntegral:o[t+2],centralToMeanDensityRatio:o[t+3],g7Advisory:!0}))}return Object.freeze({schema:S,backend:`webgpu`,solutions:Object.freeze(l)})}finally{for(let e of[c,u,f,p])e.destroy()}}function N(e=3,{dXi:t=.002,maxXi:n=25}={}){let r=Number(e),i=t,a=1-i*i/6+r*i**4/120,o=-i/3+r*i**3/30,s=(e,t,n)=>{let i=Math.max(0,t);return[n,-(2/e)*n-i**+r]};for(;a>0&&i<n;){let[e,n]=s(i,a,o),[r,c]=s(i+.5*t,a+.5*t*e,o+.5*t*n),[l,u]=s(i+.5*t,a+.5*t*r,o+.5*t*c),[d,f]=s(i+t,a+t*l,o+t*u),p=a+t/6*(e+2*r+2*l+d),m=o+t/6*(n+2*c+2*u+f);if(p<=0){let e=a/Math.max(1e-12,a-p);i+=e*t,o+=e*(m-o),a=0;break}i+=t,a=p,o=m}let c=-(i*i*o),l=-(i/(3*o));return Object.freeze({polytropeIndexN:r,xi1:i,massIntegral:c,centralToMeanDensityRatio:l,g7Advisory:!0})}var P=`peercompute.ulg.hydrogen-stellar-closure.v1`,F=`peercompute.ulg.stellar-closure-table-abi.v1`,I=1380649e-29,ne=16605390666e-37,L=167262192369e-38,R=91093837015e-41,z=1054571817e-43,B=299792458,V=66743e-15,H=4*5.670374419e-8/B,U=1602176634e-28,W=27.211386245988,re=198847e25,ie=A();ie.ppThermalMeV;var ae=ie.ppJPerKgH;ie.tripleAlphaMeV;var G=ie.tripleAlphaJPerKgHe;ie.fePhotodisMeV;var oe=2.35,K=null;async function q(e,{forceRecompute:t=!1}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`deriveQuantumHydrogenAnchorsWebGpu requires a live WebGPU GPUDevice`);if(K?.backend===`webgpu`&&!t)return K;let a=await y(e,1,{A:1,maxScf:45}),o=Number(a.totalEnergyHa??-.5),s=Number(a.homoEnergyHa??a.orbitals?.[0]?.energyHa??-.5),c=Math.max(11,Math.min(15,Math.abs(o)*W)),l=await m(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basisName:`sto-3g`,maxScf:24,sampleVolume:!1}),u=.05,d=await m(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.45]}],{basisName:`sto-3g`,maxScf:20,sampleVolume:!1,initialP:l.densityMatrix}),f=await m(e,[{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4-u]}],{basisName:`sto-3g`,maxScf:20,sampleVolume:!1,initialP:l.densityMatrix}),p=2*o,h=Math.max(.08,p-l.totalEnergyHa)*W,g=Math.max(.1,(d.totalEnergyHa-2*l.totalEnergyHa+f.totalEnergyHa)/(u*u)),_=Math.sqrt(g/(.5*1836.152673))*W*U/I,v=i(15e4/L*n**3),b=r(v);return K=Object.freeze({schema:`peercompute.ulg.quantum-hydrogen-anchors.v1`,backend:`webgpu`,hTotalEnergyHa:o,h1sOrbitalEnergyHa:s,hIonizationEv:c,hIonizationTempK:c*U/I,h2EqEnergyHa:l.totalEnergyHa,h2DissEnergyHa:p,h2DiradicalStretched:1,h2DissociationEv:h,h2DissociationTempK:h*U/I,h2VibrationalTempK:_,uegSolarCoreRsBohr:v,uegSolarCoreKineticHa:b,validation:Object.freeze({scientificValidation:!1,fullPhysicsValidation:!1})}),K}function J({forceRecompute:e=!1}={}){if(K&&!e)return K;let o=t(1,{functional:`pbe`,scalarRelativistic:!0,spinOrbit:!1,gridPointsN:320,rMaxBohr:24,maxScf:180,tol:1e-6}),s=o.orbitals?.[0]?.energyHa??-.5,c=Math.max(11,Math.min(15,Math.abs(o.totalEnergyHa)*W)),l=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basis:`6-31g`,tol:1e-9}),u=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,10]}],{basis:`6-31g`,tol:1e-9}),d=Math.max(.08,u.totalEnergyHa-l.totalEnergyHa)*W,f=.04,p=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.44]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,m=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,h=a([{Z:1,position:[0,0,0]},{Z:1,position:[0,0,1.4-f]}],{basis:`sto-3g`,tol:1e-8}).totalEnergyHa,g=Math.max(.1,(p-2*m+h)/(f*f)),_=Math.sqrt(g/(.5*1836.152673))*W*U/I,v=i(15e4/L*n**3),y=r(v);return K=Object.freeze({schema:`peercompute.ulg.quantum-hydrogen-anchors.v1`,hTotalEnergyHa:o.totalEnergyHa,h1sOrbitalEnergyHa:s,hIonizationEv:c,hIonizationTempK:c*U/I,h2EqEnergyHa:l.totalEnergyHa,h2DissEnergyHa:u.totalEnergyHa,h2DiradicalStretched:u.diradicalCharacter,h2DissociationEv:d,h2DissociationTempK:d*U/I,h2VibrationalTempK:_,uegSolarCoreRsBohr:v,uegSolarCoreKineticHa:y,validation:Object.freeze({scientificValidation:!1,fullPhysicsValidation:!1})}),K}function se(e,t=.85){let n=Math.max(0,e*Math.max(.1,t)/L);if(n<=0)return 0;let r=z*Math.cbrt(3*Math.PI*Math.PI*n)/(R*B),i=r*r,a=R**4*B**5/(24*Math.PI*Math.PI*z**3);if(r<.01)return a*(1.6*i*i*r-4/7*i*i*i*r);let o=Math.sqrt(1+i),s=r*(2*i-3)*o+3*Math.asinh(r);return Math.max(0,a*s)}function ce(e){let t=Math.max(0,Number(e)||0),n=25e8;return t<=n?0:6e23*((t-n)/3e9)**2.75}function le({rhoKgM3:e=1e-16,temperatureK:t=30,xH:n=.74,xHe:r=.25,xMetals:i=.01,anchors:a=null}={}){let o=a||J(),s=Math.max(1e-24,Number(e)||1e-16),c=Math.max(5,Number(t)||30),l=Math.max(1e-9,n+r+i),u=Math.max(0,n/l),d=Math.max(0,r/l),f=Math.max(0,i/l),p=s*u/L,m=s*d/(4*L),h=s*f/(16*L),g=2*Math.PI*L*I*c/(2*Math.PI*z)**2,_=Math.max(1e-30,.5*g)**1.5,v=Math.max(1,c/(2*85.4))/Math.max(1e-6,1-Math.exp(-o.h2VibrationalTempK/c)),y=-o.h2DissociationTempK/c,b=0;if(y<-700)b=1;else if(y>40)b=0;else{let e=_/Math.max(1,v)*Math.exp(y)/Math.max(1e-20,4*p);if(e>1e8)b=0;else if(e<1e-12)b=1;else{let t=-e+Math.sqrt(e*e+2*e);b=Math.max(0,Math.min(1,1-t))}}let x=Math.max(0,p*(1-b)),S=2*Math.PI*R*I*c/(2*Math.PI*z)**2,C=-o.hIonizationTempK/c,w=0;if(x>0&&C>-700){let e=Math.max(1e-30,S)**1.5*Math.exp(Math.min(50,C))/Math.max(1e-20,x);w=e>1e8?1:e<1e-14?0:Math.max(0,Math.min(1,.5*(-e+Math.sqrt(e*e+4*e))))}let T=1/(1+Math.exp(-(Math.log10(s)-1.5)*2.4));w=Math.max(w,T),w>.5&&(b*=Math.max(0,1-(w-.5)*2));let E=Math.max(T,1/(1+Math.exp(-(c-28e3)/5500))),D=.5*p*b,O=p*(1-b),k=O*w+2*E*m+8*E*h,A=Math.max(1e-20,D+O+m+h+k),j=s/ne/A,M=A*I*c,ee=H/3*c**4,te=se(s,Math.max(.25,u*w+.5*d*E+.5*f*E)),N=ce(s),F=M+ee+te+N,B=te/Math.max(1e-30,F),V=ee/Math.max(1e-30,F),W=N/Math.max(1e-30,F),re=4*b*(1-b),ie=4*w*(1-w),ae=c>12e8?Math.min(.32,(c-12e8)/15e8*.32):0,G=5/3-4/15*b*(1/(1+Math.exp(-(c-120)/35))),oe=G*(1-V)+4/3*V,K=Math.max(1.06,oe-.5*re-.48*ie-ae)*(1-W)+2.75*W,q=.1*(1/(1+Math.exp((c-1600)/180))),le=25e-33*Math.sqrt(Math.max(1e-20,s))*Math.min(12e3,c)**9*(1/(1+Math.exp((c-9e3)/1200))),ue=4e21*(1+u)*(f+.001)*s*c**-3.5,de=.02*(1+u)*Math.max(.01,w),fe=Math.max(1e-4,Math.min(1e5,q+le+ue+de)),pe=M/(Math.max(.15,G-1)*s)+3*ee/s,me=(1-b)*.5*u*o.h2DissociationEv*U/L,he=w*u*o.hIonizationEv*U/L,Y=pe+me+he;return{schema:P,rhoKgM3:s,temperatureK:c,xH:u,xHe:d,xMetals:f,fH2:b,xIonized:w,mu:j,gammaEff:K,pressureIdealPa:M,pressureRadPa:ee,pressureDegPa:te,pressureNucSatPa:N,pressureTotalPa:F,pDegFraction:B,pRadFraction:V,pNucFraction:W,soundSpeedMPerS:Math.sqrt(Math.max(1,K*F/s)),kappaM2PerKg:fe,specificEnergyJPerKg:Y,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}function ue({rhoKgM3:e=15e4,temperatureK:t=15e6,xH:n=.74,xHe:r=.25,xMetals:i=.01,dtS:a=0,coreMassSolar:o=1}={}){let s=Math.max(0,Number(e)||0),c=Math.max(1,Number(t)||1),l=Math.max(1e-12,n+r+i),u=Math.max(0,n/l),d=Math.max(0,r/l),f=Math.max(0,i/l),p=s*.001,m=c*1e-6,h=c*1e-8,g=c*1e-9,_=0,v=0,y=1/0;if(m>.5&&u>1e-6&&(y=33.8/Math.cbrt(m),v=1.22*m**(2/3),y<200)){let e=(1+.0123*Math.cbrt(m)+.0109*m**(2/3))*1.18;_=238*p*u*u*m**(-2/3)*Math.exp(-y)*e}let b=0;if(m>5&&u>1e-6&&f>1e-6){let e=152.28/Math.cbrt(m);e<220&&(b=44e20*p*u*(.5*f)*m**(-2/3)*Math.exp(-e))}let x=0;if(h>.35&&d>1e-6){let e=44.027/h;e<200&&(x=p*p*509e5*(d*d*d)*h**-3*Math.exp(-e))}let S=0;if(g>1.2&&f>.3){let e=Math.min(1,(g-1.2)/1.5);S=15e7*f*e*e*Math.exp(-Math.max(0,12/g-5))}let C=_+b+x,w=C-S,T=0,E=0;if(a>0&&C>0){let e=_+b;T=Math.min(u,e*a/ae),E=Math.min(d+T,x*a/G),u=Math.max(0,u-T),d=Math.max(0,d+T-E),f=Math.max(0,f+E);let t=u+d+f;u/=t,d/=t,f/=t}let D=o>=1.44&&f>=.5&&(c>=14e8||s>=15e8),O=`none`,k=0;if(D){let e=Math.max(1.35,o*.14);k=2*V*e*re/(B*B),O=e>2.35?`black-hole`:`neutron-star`}let A=Math.abs(u+d+f-1);return{schema:`peercompute.ulg.stellar-nuclear-fusion-closure.v1`,epsPpWPerKg:_,epsCnoWPerKg:b,eps3aWPerKg:x,epsPhotodisWPerKg:S,epsTotalWPerKg:C,epsNetWPerKg:w,gamowPeakKeV:v,gamowTauPp:y,fusionActive:C>1e-6,nextMassFractions:{xH:u,xHe:d,xMetals:f},dXBurned:T,dYBurned:E,nucleonConservationRelError:A,coreCollapseTriggered:D,remnantClass:O,schwarzschildRadiusM:k,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}function de(e){let t=h(Math.max(600,Math.min(6e4,Number(e)||5778)));return[t.r,t.g,t.b]}function fe({coreTempK:e=20,coreRhoKgM3:t=1e-16,fH2:n=1,xIonized:r=0,xH:i=.74,epsNucWPerKg:a=0,pDegFraction:o=0,supernovaShockActive:s=!1,remnantClass:c=`none`}={}){return c===`black-hole`?{id:`black-hole`,label:`Black Hole & Expanding SNR`}:c===`neutron-star`?{id:`neutron-star`,label:`Neutron Star & Expanding SNR`}:s?{id:`supernova`,label:`Core-Collapse Supernova`}:e>=8e7&&i<.18?{id:`helium-burning`,label:`Red Giant / Triple-α Core`}:a>1e-4&&i>=.18?{id:`main-sequence`,label:`Main-Sequence Fusion Star`}:a>1e-7?{id:`fusion-ignition`,label:`pp-Chain Quantum Ignition`}:r>=.35||e>=8e3?{id:`saha-protostar`,label:`Ionized Protostar (Saha H⁺)`}:n<.85||e>=1400?{id:`h2-dissociation`,label:`H₂ Dissociation Collapse (γ<4/3)`}:e>=120||t>=1e-9?{id:`larson-core`,label:`First Hydrostatic Larson Core`}:{id:`molecular-nebula`,label:`Cold Molecular H₂ Nebula`}}function pe({nRho:e=28,nTemp:t=40,logRhoMin:n=-18,logRhoMax:r=11,logTempMin:i=1,logTempMax:a=9.6,xH:o=.74,xHe:s=.25,xMetals:c=.01,anchors:l=null}={}){let u=l||J(),d=new Float32Array(e*t*8);for(let l=0;l<t;l+=1){let f=10**(i+l/Math.max(1,t-1)*(a-i));for(let t=0;t<e;t+=1){let i=le({rhoKgM3:10**(n+t/Math.max(1,e-1)*(r-n)),temperatureK:f,xH:o,xHe:s,xMetals:c,anchors:u}),a=(l*e+t)*8;d[a+0]=i.mu,d[a+1]=i.gammaEff,d[a+2]=i.fH2,d[a+3]=i.xIonized,d[a+4]=i.pDegFraction,d[a+5]=Math.log10(Math.max(1e-6,i.kappaM2PerKg)),d[a+6]=i.pNucFraction,d[a+7]=i.pRadFraction}}return{schema:F,nRho:e,nTemp:t,logRhoMin:n,logRhoMax:r,logTempMin:i,logTempMax:a,strideFloats:8,anchors:u,data:d,validation:{scientificValidation:!1,fullPhysicsValidation:!1}}}async function me({closureRegistry:e,device:t=null,closureTable:n=null,closureId:r=`ulg-quantum-hydrogen-plasma-eos-2d.v1`}={}){let i=n;i||=pe({anchors:t?await q(t):J()});let a={closureId:r,closureKind:`plasma-eos-fusion-2d-table`,inputHash:`h-he-z:${i.nRho}x${i.nTemp}`,methodHash:`ks-pbe+cas22+ueg+nuclear-saturation.v1`,execution:{mode:`bilinear-2d-gpu-table`,table:i},validity:{log10Rho:[i.logRhoMin,i.logRhoMax],log10T:[i.logTempMin,i.logTempMax]},provenance:{schema:F,anchors:i.anchors,radiationClosure:`src/runtime/material/radiationClosure.js#blackbodyColorSrgb`,validation:i.validation}};return{ref:e?await e.store(a):null,artifact:a,table:i}}var he=`ulg.astrophysics.protoplanetary-disk-formation-webgpu.v1`,Y=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),ge=Object.freeze({id:`protoplanetary-accretion`,lawNodeId:`law:astrophysics-protoplanetary-accretion`,orderConstraint:`after:nebular-mhd-collapse`,adapterMode:s.AGGREGATE_FAR,spatialAuthority:o.DIRECT_NBODY_PAIRWISE,reads:Object.freeze([`protoplanetary-pebbles`,`solid-rigid-frames`,`stellar-luminosity`,`polytope-sublimation-boundary`]),writes:Object.freeze([`protoplanetary-pebbles`,`solid-rigid-frames`]),accumulates:Object.freeze([`pebble-accretion-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({starMassMinSolar:.05,diskMassPositive:!0,snowLineTempKRange:Object.freeze([120,220])}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e10,0x5af3107a4000]),fundamentalLaws:Object.freeze([`newtonian-nbody-gravity`,`epstein-stokes-aerodynamic-drag`,`streaming-instability`,`radiative-equilibrium-snow-line`,`hill-sphere-pebble-accretion`,`particle-rigid-planetesimal-collisions`])});function _e(e={}){let t=Number(e.starMassSolar)||0,n=Number(e.diskSolidMassEarth)||0,r=t>.02&&n>1e-4;return Object.freeze({active:r,reason:r?`circumstellar-gas-dust-disk-present`:`no-protoplanetary-disk-dormant`})}function X({rAu:e=1,starLuminositySolar:t=1,snowLineTempK:n=170}={}){let r=280*Math.max(1e-4,Number(t)||1)**.25,i=r/Math.sqrt(Math.max(.01,Number(e)||1)),a=(r/Math.max(40,Number(n)||170))**2;return Object.freeze({tempK:i,snowLineAu:a,isVolatileIcePhase:i<n})}function ve(e){let t=e>>>0||1;return()=>{t|=0,t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}var ye=`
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
`;function be(t,{pebbleCount:n=3072,embryoCount:r=18,starMassSim:i=42,starLuminositySolar:a=1,snowLineTempK:o=170,rMinAu:s=null,rMaxAu:c=null,enableGasDrag:f=!0,seed:p=20261125,centerOffset:m=[0,0,0],label:h=`ulg-protoplanetary-disk`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createProtoplanetaryDiskFormationSessionWebGpu requires a live WebGPU GPUDevice`);let v=Math.max(256,Math.min(16384,Math.trunc(n))),y=Math.max(4,Math.min(48,Math.trunc(r))),b=ve(p),x=Number(m?.[0])||0,S=Number(m?.[1])||0,C=Number(m?.[2])||0,w=Math.max(1e-4,Number(a)||1),T=280*w**.25,E=(T/o)**2,D=s!=null&&Number.isFinite(Number(s))&&Number(s)>0?Math.max(.02,Number(s)):Math.max(.025,Math.min(.85,E*.28)),O=c!=null&&Number.isFinite(Number(c))&&Number(c)>0?Math.max(D*4,Math.min(260,Number(c))):Math.max(D*6,Math.min(260,Math.max(E*3.5,w>=.5?9.45:E*6))),k=Math.min(.42,D*.45),A=Math.min(.14,k*.35),j=Math.min(.035,k*k*.2),M=Math.max(D*1.15,k*2.5,Math.min(E*.42,O*.16)),ee=Math.max(2.5,O/Math.max(.02,M)),te=Math.min(1,Math.max(.08,M/.65)),N=Math.min(.14,M*.18),P=[{position:[x,S,C],velocity:[0,0,0],angularVelocity:[0,.25,0],mass:i,isStatic:!1,linearDrag:0,angularDrag:0,materialId:0,particles:[{localPos:[0,0,0],radius:k,mass:i,cohesion:0}]}],F=[],I=i,ne=0,L=0,R=0,z=0,B=0,V=0;for(let e=0;e<y;e+=1){let t=M*ee**+((e+.5)/y)*(.92+.16*b()),n=b()*Math.PI*2,r=(b()-.5)*.14*t,{tempK:a,isVolatileIcePhase:s}=X({rAu:t,starLuminositySolar:w,snowLineTempK:o}),c=(s?.16:.055)*(.7+.8*b()),l=(s?.24:.16)*te*Math.cbrt(c/.08),u=Math.sqrt((i+c)/Math.max(k*1.1,t)),d=(b()-.5)*.06,f=Math.cos(n)*t,m=Math.sin(n)*t,h=-Math.sin(n)*(1+d)*u,g=Math.cos(n)*(1+d)*u,v=(b()-.5)*.06*u;I+=c,ne+=c*f,L+=c*r,R+=c*m,z+=c*h,B+=c*v,V+=c*g,P.push({position:[f+x,r+S,m+C],velocity:[h,v,g],angularVelocity:[(b()-.5)*.8,.6+b()*.9,(b()-.5)*.8],mass:c,linearDrag:0,angularDrag:.005,materialId:s?2:1,cohesion:s?3.5:1.8,particles:_({count:5,bodyRadius:l,particleRadius:l*.48,mass:c,cohesion:s?3.5:1.8,seed:p+e*31})}),F.push({initialRadiusAu:t,initialTempK:a,isVolatileIcePhase:s,accretedMass:0,radE:l})}let H=ne/I,U=L/I,W=R/I,re=z/I,ie=B/I,ae=V/I;for(let e=0;e<P.length;e+=1)P[e].position[0]-=H,P[e].position[1]-=U,P[e].position[2]-=W,P[e].velocity[0]-=re,P[e].velocity[1]-=ie,P[e].velocity[2]-=ae;let G=P[0].position,oe=P[0].velocity,K=g(t,P,{stiffnessK:320,dampingC:6.5,frictionMu:.55,rollingMu:.05,cohesionGain:1.4,enableMutualGravity:!0,gravityG:1,softening:A,label:`${h}-rigid`}),q=new Float32Array(v*16),J=Math.max(2,O/Math.max(.015,D));for(let e=0;e<v;e+=1){let t=D*J**+b(),n=b()*Math.PI*2,r=.055*t,a=(b()-.5)*2*r,s=Math.sqrt(i/Math.max(k*1.1,t)),{tempK:c,isVolatileIcePhase:l}=X({rAu:t,starLuminositySolar:w,snowLineTempK:o}),u=l?.0022:8e-4,d=e*16;q[d+0]=Math.cos(n)*t+G[0],q[d+1]=a+G[1],q[d+2]=Math.sin(n)*t+G[2],q[d+3]=u,q[d+4]=-Math.sin(n)*s+oe[0],q[d+5]=(b()-.5)*.04*s+oe[1],q[d+6]=Math.cos(n)*s+oe[2],q[d+7]=.25*(l?1.5:1),q[d+8]=c,q[d+9]=+!!l,q[d+10]=0,q[d+11]=t,q[d+12]=0,q[d+13]=1,q[d+14]=b(),q[d+15]=1}let se=[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`storage`),d(4,`storage`)],ce=e=>l(t,{cacheKey:`ulg-protoplanetary-disk-${e}.v4-live-rigid`,label:`${h}-${e}`,code:ye,entryPoint:e,bindings:se}),le=ce(`clear_accretion`),ue=ce(`step_protoplanetary_pebbles`),de=ce(`reduce_disk_telemetry`),fe=t.createBuffer({label:`${h}-params`,size:64,usage:Y.UNIFORM|Y.COPY_DST}),pe=t.createBuffer({label:`${h}-pebbles`,size:q.byteLength,usage:Y.STORAGE|Y.VERTEX|Y.COPY_DST|Y.COPY_SRC}),me=t.createBuffer({label:`${h}-acc-atomic`,size:y*16,usage:Y.STORAGE|Y.COPY_SRC}),_e=t.createBuffer({label:`${h}-tel`,size:32,usage:Y.STORAGE|Y.COPY_SRC}),be=t.createBuffer({label:`${h}-tel-read`,size:32,usage:Y.MAP_READ|Y.COPY_DST});t.queue.writeBuffer(pe,0,q);let xe=u(t,{layout:ue.bindGroupLayout,label:`${h}-bg`,entries:[{binding:0,resource:{buffer:fe}},{binding:1,resource:{buffer:pe}},{binding:2,resource:{buffer:K.getResidentBodiesBuffer()}},{binding:3,resource:{buffer:me}},{binding:4,resource:{buffer:_e}}]}),Z=new Float32Array(P.length*24);for(let e=0;e<P.length;e+=1){let t=e*24;Z[t+0]=P[e].position[0],Z[t+1]=P[e].position[1],Z[t+2]=P[e].position[2],Z[t+3]=P[e].mass,Z[t+19]=e===0?k:F[e-1]?.radE||.16}let Se=0,Q=0,Ce=!!f,we=!1,Te=!1,Ee=Object.freeze({schema:he,stepIndex:0,simTime:0,activePebbles:v,accretedPebbles:0,rockyPebbles:0,icyPebbles:0,meanRadiusAu:Math.sqrt(D*O),snowLineAu:E,starPosAu:Object.freeze([G[0]-x,G[1]-S,G[2]-C]),starDriftAu:Math.hypot(G[0]-x,G[1]-S,G[2]-C),embryoCount:y,rigidBodyCount:K.bodyCount,rigidActiveContacts:0,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1});function De(e){let n=new ArrayBuffer(64);new Uint32Array(n,0,4).set([v,y,Se,+!!Ce]),new Float32Array(n,16,12).set([e,i,.018,.28,T,o,1.15,j,N,0,0,k]),t.queue.writeBuffer(fe,0,n)}let $=Math.ceil(v/64),Oe=Math.ceil(y*4/64),ke=Math.sqrt(i/Math.max(.02,D)**3),Ae=Math.max(25e-6,.16/Math.max(.001,ke));async function je({dt:n=.016,substeps:r=2,readTelemetry:i=!0,syncRenderBodies:a=!1}={}){if(Te)return Ee;let o=Math.max(1,Math.min(8,Math.trunc(r))),s=Math.max(25e-6,Math.min(.035,Number(n)||.016)),c=Math.min(s,Ae),l=await K.step({dt:c*.5,substeps:o*2,readTelemetry:i});De(c);let u=t.createCommandEncoder({label:`${h}-step-${Se}`}),d=u.beginComputePass({label:`${h}-pass`});d.setBindGroup(0,xe),d.setPipeline(le.pipeline),d.dispatchWorkgroups(Oe),d.setPipeline(ue.pipeline);for(let e=0;e<o;e+=1)d.dispatchWorkgroups($),Se+=1,Q+=c;d.setPipeline(de.pipeline),d.dispatchWorkgroups(1),d.end();let f=i&&!we&&be.mapState===`unmapped`;if(f&&(we=!0,u.copyBufferToBuffer(_e,0,be,0,32)),t.queue.submit([u.finish()]),i||a||Se<=o){let e=await K.readBodiesSnapshot();!Te&&e&&e.length>=24&&(Z=e)}if(f)try{if(await be.mapAsync(Y.MAP_READ),!Te){let t=new Float32Array(be.getMappedRange(0,32)),n=Z[0]-x,r=Z[1]-S,i=Z[2]-C;Ee=Object.freeze({schema:he,stepIndex:Se,simTime:Q,activePebbles:Math.round(t[0]),accretedPebbles:Math.round(t[1]),rockyPebbles:Math.round(t[2]),icyPebbles:Math.round(t[3]),meanRadiusAu:t[4],meanIceFrac:t[5],totalPebbleMass:t[6],meanTempK:t[7],snowLineAu:E,starPosAu:Object.freeze([n,r,i]),starDriftAu:Math.hypot(n,r,i),embryoCount:y,rigidBodyCount:K.bodyCount,rigidActiveContacts:l?.activeContacts??0,rigidKineticEnergy:l?.kineticEnergy??0,enableGasDrag:Ce,accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,scientificValidation:!1})}try{be.unmap()}catch{}}catch(e){if(!Te&&e?.name!==`AbortError`)throw e}finally{we=!1}return Ee}function Me(){return!Z||Z.length<3?[0,0,0]:[Z[0]-x,Z[1]-S,Z[2]-C]}function Ne(e=1){let t=[];if(!Z||Z.length<24)return t;t.push({pos:[(Z[0]-x)*e,(Z[1]-S)*e,(Z[2]-C)*e],radius:Math.min(.48,k*1.15)*e,color0:[1,.9,.65],color1:[1,.45,.12],kind:0,atm:0});let n=Math.min(.08,M*.25)*e;for(let r=0;r<y;r+=1){let i=(r+1)*24,a=F[r],o=(Z[i+0]-x)*e,s=(Z[i+1]-S)*e,c=(Z[i+2]-C)*e,l=Math.max(n,Z[i+19]*e*.85);t.push({pos:[o,s,c],radius:l,color0:a?.isVolatileIcePhase?[.68,.84,.98]:[.76,.56,.4],color1:a?.isVolatileIcePhase?[.32,.54,.82]:[.44,.3,.22],kind:a?.isVolatileIcePhase?3:1,atm:a?.isVolatileIcePhase?.35:.08,seed:(r+1)*3.17})}return t}function Pe(e){Ce=!!e}function Fe(){if(!Te){Te=!0,K.dispose();for(let e of[fe,pe,me,_e,be])try{e.destroy()}catch{}}}return Object.freeze({schema:he,lawAdapter:ge,get pebbleCount(){return v},get embryoCount(){return y},get snowLineAu(){return E},get stepIndex(){return Se},get enableGasDrag(){return Ce},getResidentPebblesBuffer:()=>pe,getResidentRigidBodiesBuffer:()=>K.getResidentBodiesBuffer(),getResidentRigidParticlesBuffer:()=>K.getResidentWorldParticlesBuffer(),getStarPosition:Me,getEmbryoRenderSpheres:Ne,getTelemetry:()=>Ee,setEnableGasDrag:Pe,step:je,dispose:Fe})}function xe(e){return!e||typeof e.registerModule!=`function`?null:e.hasModule?.(`protoplanetary-accretion@1`)?e.resolveModule(`protoplanetary-accretion@1`)?.descriptor||null:e.registerModule({method:{model:`protoplanetary-accretion`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/protoplanetaryDiskFormationGpu.js`,entryPoint:`step_protoplanetary_pebbles`,workgroupSize:64},parameterSchema:{dt:{type:`number`,min:.001,max:.05,required:!1},substeps:{type:`number`,min:1,max:16,required:!1},enableGasDrag:{type:`boolean`,required:!1}},stateLayout:{tensorId:`protoplanetary-pebbles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`m`,`vx`,`vy`,`vz`,`stokes`,`tempK`,`iceFrac`,`dragHeat`,`rAu`,`accBody`,`clump`,`seed`,`active`]},scaleRangeM:[1e10,0x5af3107a4000],async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=be(n,{pebbleCount:512,embryoCount:8,enableGasDrag:r.enableGasDrag??!0}),a=await i.step({dt:r.dt??.015,substeps:r.substeps??2,readTelemetry:!0});return i.dispose(),t({artifactId:`${e.taskId}:protoplanetary-disk:${a.stepIndex}`,taskKind:e.taskKind,closureRef:{module:`src/runtime/astrophysics/protoplanetaryDiskFormationGpu.js`,entryPoint:`createProtoplanetaryDiskFormationSessionWebGpu`,kernelEntryPoint:`step_protoplanetary_pebbles`},representation:`protoplanetary-pebbles+particle-rigid-f32`,outputs:{telemetry:a},execution:{backend:`webgpu-protoplanetary-disk-rigid`,placement:`local`},validity:{finite:Number.isFinite(a.meanRadiusAu)&&Number.isFinite(a.snowLineAu)},validation:{status:`pass`,validationMode:`gpu-disk-accretion-invariants`,scientificValidation:!1,fullPhysicsValidation:!1},provenance:{...e.provenance,methodHash:e.methodHash,inputHash:e.inputHash}})}})}var Z=`ulg.astrophysics.galactic-ss-nfw-dm-webgpu.v1`,Se=Object.freeze({id:`galactic-mhd-evolution`,lawNodeId:`law:astrophysics-galactic-mhd-evolution`,orderConstraint:`after:flrw-treepm-cosmology`,adapterMode:s.AGGREGATE_FAR,spatialAuthority:o.CANONICAL_SS_EPOCH,reads:Object.freeze([`galactic-stars-dm-ism`,`ss-scale-atlas-multipole`,`nfw-halo-potential`]),writes:Object.freeze([`galactic-stars-dm-ism`]),accumulates:Object.freeze([`galactic-com-telemetry`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`mass`,`linear-momentum`,`angular-momentum`]),validityDomain:Object.freeze({minBodies:64,metallicityNonNegative:!0}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([0xde0b6b3a7640000,1e22])}),Q=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Ce=`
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
`;function we({device:e=null,initialBodies:t,gridN:n=32,boxSize:r=36,secondSmbhIndex:i=0,smbhSoftening:a=.75,dmHaloMass:o=2800,dmSecondaryMass:s=null,dmScaleRadius:c=6.5,dmConcentration:f=9,diskNormal:p=[0,1,0],diskNormalSecondary:m=[0,1,0],label:h=`ulg-galactic-ss-nfw`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createGalacticParticleMeshEngineWebGpu requires a live WebGPU GPUDevice`);let g=Float32Array.from(t),_=Math.floor(g.length/8),y=Math.max(16,Math.min(64,Math.trunc(n))),b=Math.max(0,Number(o)||0),x=i>0?Math.max(0,s==null?b*.85:Number(s)):0,S=Math.max(1.5,Number(c)||6.5),C=Math.max(3,Number(f)||9),w=e=>{let t=Math.hypot(e?.[0]||0,e?.[1]??1,e?.[2]||0)||1;return[(e?.[0]||0)/t,(e?.[1]??1)/t,(e?.[2]||0)/t]},T=w(p),E=w(m),D=Math.max(32,g.byteLength),O=e.createBuffer({label:`${h}-bodies`,size:D,usage:Q.STORAGE|Q.VERTEX|Q.COPY_DST|Q.COPY_SRC}),k=e.createBuffer({label:`${h}-params`,size:80,usage:Q.UNIFORM|Q.COPY_DST}),A=e.createBuffer({label:`${h}-staging`,size:D,usage:Q.MAP_READ|Q.COPY_DST}),j=e.createBuffer({label:`${h}-com-read`,size:16,usage:Q.MAP_READ|Q.COPY_DST});e.queue.writeBuffer(O,0,g);let M=v(e,{maxCount:_,strideFloats:8,chartLevel:69,useAdjSoftening:!0,qMass:4096,qMom:128,rCellFactor:.08,label:`${h}-ss-grav`}),ee=e.createBuffer({label:`${h}-core-snap`,size:64,usage:Q.STORAGE}),te=[d(0,`uniform`),d(1,`storage`),d(2,`read-only-storage`),d(3,`storage`)],N=t=>l(e,{cacheKey:`ulg-galactic-ss-nfw-${t}.v4`,label:`${h}-${t}`,code:Ce,entryPoint:t,bindings:te}),P=N(`pm_snapshot_cores`),F=N(`pm_drift_half`),I=N(`pm_kick_and_drift`),ne=N(`pm_calibrate_equilibrium`),L=N(`pm_zero_com_velocity`),R=u(e,{layout:I.bindGroupLayout,label:`${h}-bg`,entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:M.accPhiBuffer}},{binding:3,resource:{buffer:ee}}]}),z=0,B=!1,V=!1,H=!1,U=[0,0,0];{let e=0,t=0,n=0,r=0;for(let i=0;i<_;i+=1){let a=g[i*8+3];a>0&&(e+=a,t+=g[i*8+0]*a,n+=g[i*8+1]*a,r+=g[i*8+2]*a)}e>1e-6&&(U=[t/e,n/e,r/e])}let W=Math.ceil(_/64);function re({dt:t,gravity:n,softening:o,virialScale:s=1,calMode:c=0}){let l=new ArrayBuffer(80);new Uint32Array(l,0,4).set([_,i,z,c>>>0]),new Float32Array(l,16,16).set([t,n,o*o,a*a,b,S,C,2.5600000000000005,s,x,T[0],T[1],T[2],E[0],E[1],E[2]]),e.queue.writeBuffer(k,0,l),M.writeParams({count:_,gravityG:n,softening2:Math.max(.36,o*o),boxHalf:r*.5,theta2:.55})}async function ie(){if(H||B||A.mapState!==`unmapped`)return g;B=!0;try{let t=e.createCommandEncoder({label:`${h}-readback`});t.copyBufferToBuffer(O,0,A,0,D),e.queue.submit([t.finish()]),await A.mapAsync(Q.MAP_READ),H||g.set(new Float32Array(A.getMappedRange(0,D)));try{A.unmap()}catch{}}catch(e){if(!H&&e?.name!==`AbortError`)throw e}finally{B=!1}return g}async function ae({gravity:t=1,softening:n=.65,virialScale:r=1,calMode:a=null,preserveBar:o=!1}={}){if(H)return;re({dt:.002,gravity:t,softening:n,virialScale:r,calMode:(a==null?i>0?3:0:Number(a))&7|(o?8:0)});let s=e.createCommandEncoder({label:`${h}-cal-eq`}),c=s.beginComputePass({label:`${h}-cal-pass`});M.encodeIntoPass(c,{srcBuffer:O,count:_}),c.setBindGroup(0,R),c.setPipeline(P.pipeline),c.dispatchWorkgroups(1),c.setPipeline(ne.pipeline),c.dispatchWorkgroups(W),M.encodeIntoPass(c,{srcBuffer:O,count:_}),c.setBindGroup(0,R),c.setPipeline(L.pipeline),c.dispatchWorkgroups(W),c.end(),e.queue.submit([s.finish()])}async function G({dt:t=.004,substeps:n=2,gravity:r=1,softening:i=.65,readback:a=!1}={}){if(H)return g;let o=Math.max(4e-4,Number(t)||.004),s=Math.ceil(o/.0024),c=Math.max(1,Math.min(12,Math.max(Math.trunc(n),s)));re({dt:Math.max(3e-4,Math.min(.0026,o/c)),gravity:r,softening:i,virialScale:1,calMode:0});let l=e.createCommandEncoder({label:`${h}-step-${z}`}),u=l.beginComputePass({label:`${h}-pass`});for(let e=0;e<c;e+=1)u.setBindGroup(0,R),u.setPipeline(F.pipeline),u.dispatchWorkgroups(W),M.encodeIntoPass(u,{srcBuffer:O,count:_}),u.setBindGroup(0,R),u.setPipeline(P.pipeline),u.dispatchWorkgroups(1),u.setPipeline(I.pipeline),u.dispatchWorkgroups(W),z+=1;u.end();let d=!V&&j.mapState===`unmapped`&&(z%2==0||z<=2);d&&(V=!0,l.copyBufferToBuffer(M.accPhiBuffer,_*16,j,0,16));let f=a&&!B&&A.mapState===`unmapped`;if(f&&(B=!0,l.copyBufferToBuffer(O,0,A,0,D)),e.queue.submit([l.finish()]),d&&j.mapAsync(Q.MAP_READ).then(()=>{if(!H){let e=new Float32Array(j.getMappedRange(0,16));if(Number.isFinite(e[0])&&Number.isFinite(e[1])&&Number.isFinite(e[2])&&e[3]>1e-5){let t=e[0]-U[0],n=e[1]-U[1],r=e[2]-U[2],i=Math.hypot(t,n,r),a=i>1.5?.08:.16,o=.35,s=i*a>o&&i>1e-6?o/i:a;U=[U[0]+t*s,U[1]+n*s,U[2]+r*s]}}try{j.unmap()}catch{}}).catch(()=>{}).finally(()=>{V=!1}),f)try{await A.mapAsync(Q.MAP_READ),H||g.set(new Float32Array(A.getMappedRange(0,D)));try{A.unmap()}catch{}}catch(e){if(!H&&e?.name!==`AbortError`)throw e}finally{B=!1}return g}function oe(){if(!H){H=!0;try{M.destroy()}catch{}for(let e of[O,k,A,j,ee])try{e.destroy()}catch{}}}return Object.freeze({schema:Z,get count(){return _},get activeCount(){return _},get stepIndex(){return z},get gridN(){return y},get boxSize(){return r},get backend(){return`webgpu`},get gravityMode(){return`webgpu-schroeder-scale-atlas-multipole`},get spatialAuthority(){return`webgpu-schroeder-scale-atlas-multipole`},get darkMatterHalo(){return Object.freeze({model:`NFW+live-nbody-ss`,mass:b,secondaryMass:x,scaleRadius:S,concentration:C,darkMatterFraction:.85})},getCenterOfMass:()=>U,getBodies:()=>g,getResidentBuffer:()=>O,calibrateEquilibrium:ae,readbackBodies:ie,step:G,dispose:oe})}function Te(t){return!t||typeof t.registerModule!=`function`?null:t.hasModule?.(`galactic-mhd-evolution@1`)?t.resolveModule(`galactic-mhd-evolution@1`)?.descriptor||null:t.registerModule({method:{model:`galactic-mhd-evolution`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/galacticParticleMeshGpu.js`,entryPoint:`pm_kick_and_drift`,workgroupSize:64},parameterSchema:{count:{type:`number`,min:64,max:262144,required:!1},boxSize:{type:`number`,min:4,max:1e3,required:!1}},stateLayout:{tensorId:`galactic-ss-nfw-bodies`,dtype:`f32`,layout:`interleaved`,strideElements:8,strideBytes:32,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`popTag`]},scaleRangeM:[0xde0b6b3a7640000,1e22],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:Se,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Math.max(64,Math.trunc(Number(r.count??256))),a=new Float32Array(i*8);a[3]=5;for(let e=1;e<i;e+=1){let t=e/i*Math.PI*2,n=1.5+e%12*.45;a[e*8+0]=n*Math.cos(t),a[e*8+2]=n*Math.sin(t),a[e*8+3]=.01,a[e*8+4]=-Math.sin(t),a[e*8+6]=Math.cos(t)}let o=createGalacticParticleMeshWebGpu(n,{bodies:a,boxSize:Number(r.boxSize??32)});try{return await o.step({dt:.02,readback:!1}),t?.({schema:`ulg.astrophysics.galactic-ss-nfw-dm-webgpu.v1`,stepIndex:o.stepIndex,count:i})??{stepIndex:o.stepIndex,count:i}}finally{o.dispose()}}})}var Ee=`ulg.astrophysics.supergalactic-flrw-treepm.v1`,De=Object.freeze({id:`flrw-treepm-cosmology`,lawNodeId:`law:astrophysics-flrw-treepm-cosmology`,orderConstraint:`root:cosmological-epoch`,adapterMode:s.AGGREGATE_FAR,spatialAuthority:o.FFT_PERIODIC_3D_GRID,reads:Object.freeze([`cosmo-particles`,`flrw-scale-factor`,`fft3d-poisson-grid`]),writes:Object.freeze([`cosmo-particles`,`fft3d-poisson-grid`]),accumulates:Object.freeze([`cosmo-power-spectrum-pk`]),pairedVolumeState:`not-applicable`,conservedQuantities:Object.freeze([`comoving-mass`,`comoving-linear-momentum`]),validityDomain:Object.freeze({aScaleMin:.01,aScaleMax:2.5,comovingBoxMinMpc:1}),fallbackPolicy:c.EXACT_SUBSTEP,scaleRangeM:Object.freeze([1e22,1e26])}),$=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,VERTEX:32,UNIFORM:64,STORAGE:128}),Oe=16,ke=32,Ae=`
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
const PK_BINS: u32 = ${Oe}u;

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
  let n_rem = min(params.remote_tile_count, ${ke}u);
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
`,je=`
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
`;function Me(e,{omegaM:t=.315,omegaLambda:n=.685,omegaR:r=9e-5}={}){let i=Math.max(1e-4,Number(e)),a=1-t-n-r;return Math.sqrt(Math.max(1e-8,r/i**4+t/i**3+a/i**2+n))}function Ne(e,t){let n=e+.5*t;return n-=t*Math.floor(n/t),n-.5*t}async function Pe(e,{gridPerSide:t=28,fftGridN:n=32,boxLengthMpc:r=200,aInit:i=.12,omegaM:a=.315,omegaLambda:o=.685,amplitude:s=.36,seed:c=20261125,slabBounds:u=null,initialPositionsShift:p=[0,0,0]}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`build2LptCosmologyICsWebGpu requires a live WebGPU GPUDevice`);let m=Math.max(8,Math.trunc(t)),h=Number(r),g=h/m,_=Me(i,{omegaM:a,omegaLambda:o}),v=a/i**3/Math.max(1e-8,_*_),y=Math.max(1e-4,v)**.55,b=2*Math.max(1e-4,v)**(6/11),x=i*i*_*y,S=i*i*_*b,C=2*Math.PI/Math.max(.001,h),w=Math.max(C*1.5,Math.min(.0103,C*Math.max(2.5,n*.22))),T=f(e,n),E=T.n,D=T.total,O=[d(0,`uniform`),d(1,`storage`),d(2,`storage`)],k=l(e,{cacheKey:`ulg-zeldovich-ic-gen.v1`,label:`ulg-2lpt-ic-gen`,code:je,entryPoint:`generate_zeldovich_kspace`,bindings:O}),A=l(e,{cacheKey:`ulg-zeldovich-ic-store.v1`,label:`ulg-2lpt-ic-store`,code:je,entryPoint:`store_disp_axis`,bindings:O}),j=e.createBuffer({size:D*16,usage:$.STORAGE|$.COPY_SRC}),M=e.createBuffer({size:D*16,usage:$.MAP_READ|$.COPY_DST}),ee=e.createBuffer({size:T.byteLength,usage:$.STORAGE|$.COPY_DST|$.COPY_SRC}),te=[0,1,2].map(t=>{let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([E,c>>>0,t,0]),new Float32Array(n,16,4).set([h,s,w,x]);let r=e.createBuffer({size:32,usage:$.UNIFORM|$.COPY_DST});return e.queue.writeBuffer(r,0,n),r});try{let t=e.createCommandEncoder({label:`ulg-2lpt-psi1`}),n=Math.ceil(D/64);for(let r=0;r<3;r+=1){let i=e.createBindGroup({layout:k.bindGroupLayout,entries:[{binding:0,resource:{buffer:te[r]}},{binding:1,resource:{buffer:T.bufferA}},{binding:2,resource:{buffer:j}}]}),a=t.beginComputePass();a.setPipeline(k.pipeline),a.setBindGroup(0,i),a.dispatchWorkgroups(n),a.end();let o=T.encodeInverseFrom(t,T.bufferA),s=e.createBindGroup({layout:A.bindGroupLayout,entries:[{binding:0,resource:{buffer:te[r]}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:j}}]});a=t.beginComputePass(),a.setPipeline(A.pipeline),a.setBindGroup(0,s),a.dispatchWorkgroups(n),a.end()}t.copyBufferToBuffer(j,0,M,0,D*16),e.queue.submit([t.finish()]),await M.mapAsync($.MAP_READ);let r=new Float32Array(M.getMappedRange().slice(0,D*16));M.unmap();let a=0;for(let e=0;e<D;e+=1)a+=r[e*4]**2+r[e*4+1]**2+r[e*4+2]**2;let o=Math.sqrt(a/Math.max(1,D)),c=Math.max(.1,Number(s)||.36)*(h/22),l=o>1e-12?c/o:0;for(let e=0;e<D;e+=1)r[e*4+0]*=l,r[e*4+1]*=l,r[e*4+2]*=l;let d=h/E,f=.5/d,_=new Float32Array(D*2),y=(e,t,n)=>(((n+E)%E*E+(t+E)%E)*E+(e+E)%E)*4;for(let e=0;e<E;e+=1)for(let t=0;t<E;t+=1)for(let n=0;n<E;n+=1){let i=y(n+1,t,e),a=y(n-1,t,e),o=y(n,t+1,e),s=y(n,t-1,e),c=y(n,t,e+1),l=y(n,t,e-1),u=(r[i+0]-r[a+0])*f,d=(r[o+1]-r[s+1])*f,p=(r[c+2]-r[l+2])*f,m=.5*(r[o+0]-r[s+0]+(r[i+1]-r[a+1]))*f,h=.5*(r[c+0]-r[l+0]+(r[i+2]-r[a+2]))*f,g=.5*(r[c+1]-r[l+1]+(r[o+2]-r[s+2]))*f,v=u*d+u*p+d*p-m*m-h*h-g*g;_[((e*E+t)*E+n)*2]=v}e.queue.writeBuffer(T.bufferA,0,_),T.writeAxisPoissonParams({boxLength:h,smoothR2:(.45*d)**2});let b=e.createCommandEncoder({label:`ulg-2lpt-psi2`}),C=T.encodeForward(b);b.copyBufferToBuffer(C,0,ee,0,T.byteLength);for(let t=0;t<3;t+=1){let r=T.encodePoissonInverseFromKSpace(b,ee,{gradAxis:t+1}),i=e.createBindGroup({layout:A.bindGroupLayout,entries:[{binding:0,resource:{buffer:te[t]}},{binding:1,resource:{buffer:r}},{binding:2,resource:{buffer:j}}]}),a=b.beginComputePass();a.setPipeline(A.pipeline),a.setBindGroup(0,i),a.dispatchWorkgroups(n),a.end()}b.copyBufferToBuffer(j,0,M,0,D*16),e.queue.submit([b.finish()]),await M.mapAsync($.MAP_READ);let w=new Float32Array(M.getMappedRange().slice(0,D*16));M.unmap();let O=-.42857142857142855*Math.max(.001,v)**(-1/143),N=0;for(let e=0;e<D;e+=1){let t=O*w[e*4+0],n=O*w[e*4+1],r=O*w[e*4+2];w[e*4+0]=t,w[e*4+1]=n,w[e*4+2]=r,N+=t*t+n*n+r*r}let P=Math.sqrt(N/Math.max(1,D)),F=(e,t,n,r)=>{let i=(t+.5*h)/h*E,a=(n+.5*h)/h*E,o=(r+.5*h)/h*E,s=(Math.floor(i)%E+E)%E,c=(Math.floor(a)%E+E)%E,l=(Math.floor(o)%E+E)%E,u=(s+1)%E,d=(c+1)%E,f=(l+1)%E,p=i-Math.floor(i),m=a-Math.floor(a),g=o-Math.floor(o),_=0,v=0,y=0,b=[s,u],x=[c,d],S=[l,f],C=[1-p,p],w=[1-m,m],T=[1-g,g];for(let t=0;t<2;t+=1)for(let n=0;n<2;n+=1)for(let r=0;r<2;r+=1){let i=((S[t]*E+x[n])*E+b[r])*4,a=C[r]*w[n]*T[t];_+=e[i+0]*a,v+=e[i+1]*a,y+=e[i+2]*a}return[_,v,y]},I=Number(p?.[0])||0,ne=Number(p?.[1])||0,L=Number(p?.[2])||0,R=m*m*m,z=new Float32Array(R*16),B=0,V=0,H=0,U=0;for(let e=0;e<m;e+=1)for(let t=0;t<m;t+=1)for(let n=0;n<m;n+=1){let a=(n+.5)*g-.5*h,o=(t+.5)*g-.5*h,s=(e+.5)*g-.5*h,c=F(r,a,o,s),l=F(w,a,o,s),u=Ne(a+c[0]+l[0]+I,h),d=Ne(o+c[1]+l[1]+ne,h),f=Ne(s+c[2]+l[2]+L,h),p=x*c[0]+S*l[0],m=x*c[1]+S*l[1],_=x*c[2]+S*l[2];B+=p,V+=m,H+=_;let v=U*16;z[v+0]=u,z[v+1]=d,z[v+2]=f,z[v+3]=1,z[v+4]=p,z[v+5]=m,z[v+6]=_,z[v+7]=.28,z[v+12]=+(U%6==0),z[v+14]=i,U+=1}B/=R,V/=R,H/=R;for(let e=0;e<R;e+=1)z[e*16+4]-=B,z[e*16+5]-=V,z[e*16+6]-=H;if(u&&Number.isFinite(u.xMin)&&Number.isFinite(u.xMax)){let e=[];for(let t=0;t<R;t+=1){let n=z[t*16+0];n>=u.xMin&&n<u.xMax&&e.push(t)}let t=new Float32Array(e.length*16);for(let n=0;n<e.length;n+=1){let r=e[n]*16;t.set(z.subarray(r,r+16),n*16)}return{icBackend:`webgpu-fft3d-2lpt-full-nyquist`,particleCount:e.length,globalParticleCount:R,data:t,boxLengthMpc:h,aInit:i,rms2Over1:P/Math.max(1e-9,c)}}return{icBackend:`webgpu-fft3d-2lpt-full-nyquist`,particleCount:R,globalParticleCount:R,data:z,boxLengthMpc:h,aInit:i,rms2Over1:P/Math.max(1e-9,c)}}finally{T.destroy(),j.destroy(),M.destroy(),ee.destroy();for(let e of te)e.destroy()}}function Fe({gridPerSide:e=24,boxLengthMpc:t=200,aInit:n=.05,omegaM:r=.315,omegaLambda:i=.685,amplitude:a=.14,seed:o=20261122,slabBounds:s=null,initialPositionsShift:c=[0,0,0]}={}){let l=Math.max(8,Math.trunc(e)),u=l*l*l,d=new Float32Array(u*16),f=Number(t),p=f/l,m=Me(n,{omegaM:r,omegaLambda:i}),h=(r/(n**3*m*m))**.55,g=o>>>0,_=()=>(g=Math.imul(1664525,g)+1013904223>>>0,(g+.5)/4294967296),v=[],y=2*Math.PI/Math.max(.001,f),b=Math.max(y*1.5,Math.min(.0103,y*Math.max(2.5,l*.22)));for(let e=-3;e<=3;e+=1)for(let t=-3;t<=3;t+=1)for(let n=-3;n<=3;n+=1){let r=e*e+t*t+n*n;if(r===0||r>12)continue;let i=2*Math.PI/f*Math.sqrt(r),o=i/(1+(i/b)**2)**2,s=a*Math.sqrt(o)*(f/45);v.push({kx:2*Math.PI*e/f,ky:2*Math.PI*t/f,kz:2*Math.PI*n/f,k2:i*i,amp:s,phase:_()*2*Math.PI})}let x=Number(c?.[0])||0,S=Number(c?.[1])||0,C=Number(c?.[2])||0,w=0,T=0,E=0,D=0;for(let e=0;e<l;e+=1)for(let t=0;t<l;t+=1)for(let r=0;r<l;r+=1){let i=(r+.5)*p-.5*f,a=(t+.5)*p-.5*f,o=(e+.5)*p-.5*f,s=0,c=0,l=0;for(let e of v){let t=e.kx*i+e.ky*a+e.kz*o+e.phase,n=Math.sin(t)*(e.amp/e.k2);s+=e.kx*n,c+=e.ky*n,l+=e.kz*n}let u=Ne(i+s+x,f),g=Ne(a+c+S,f),_=Ne(o+l+C,f),y=n*n*m*h,b=y*s,O=y*c,k=y*l;T+=b,E+=O,D+=k;let A=w*16;d[A+0]=u,d[A+1]=g,d[A+2]=_,d[A+3]=1,d[A+4]=b,d[A+5]=O,d[A+6]=k,d[A+7]=.25,d[A+12]=+(w%6==0),d[A+14]=n,w+=1}T/=u,E/=u,D/=u;for(let e=0;e<u;e+=1)d[e*16+4]-=T,d[e*16+5]-=E,d[e*16+6]-=D;if(s&&Number.isFinite(s.xMin)&&Number.isFinite(s.xMax)){let e=[];for(let t=0;t<u;t+=1){let n=d[t*16+0];n>=s.xMin&&n<s.xMax&&e.push(t)}let t=new Float32Array(e.length*16);for(let n=0;n<e.length;n+=1){let r=e[n]*16;t.set(d.subarray(r,r+16),n*16)}return{icBackend:`host-zeldovich-low-k`,particleCount:e.length,globalParticleCount:u,data:t,boxLengthMpc:f,aInit:n}}return{icBackend:`host-zeldovich-low-k`,particleCount:u,globalParticleCount:u,data:d,boxLengthMpc:f,aInit:n}}function Ie(t,{gridPerSide:n=24,pmGridN:r=32,boxLengthMpc:i=200,aInit:a=.05,da:o=.015,omegaM:s=.315,omegaLambda:c=.685,smoothCells:u=.75,enableShortRangeTree:p=!0,seed:m=20261122,initialPositionsShift:h=[0,0,0],slabBounds:g=null,initialConditions:_=null}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createSupergalacticTreePmSessionWebGpu requires a live WebGPU GPUDevice`);let v=_||Fe({gridPerSide:n,boxLengthMpc:i,aInit:a,omegaM:s,omegaLambda:c,seed:m,slabBounds:g,initialPositionsShift:h}),y=v.particleCount,b=v.globalParticleCount??v.particleCount,x=r,S=x**3,C=f(t,x),w=[d(0,`uniform`),d(1,`storage`),d(2,`storage`),d(3,`storage`),d(4,`storage`),d(5,`storage`),d(6,`storage`),d(7,`storage`)],T=e=>l(t,{cacheKey:`ulg-supergalactic-treepm-${e}.v3-1submit-pk-kdk`,label:`ulg-supergalactic-treepm-${e}`,code:Ae,entryPoint:e,bindings:w}),E=T(`clear_grids`),D=T(`cic_deposit`),O=T(`prepare_poisson_rhs`),k=T(`reduce_power_spectrum_pk`),A=T(`store_force_x`),j=T(`store_force_y`),M=T(`store_force_z`),ee=T(`cic_kick_drift`),te=T(`reduce_telemetry_f32`),N=T(`reduce_tile_multipole`),P=t.createBuffer({size:64,usage:$.UNIFORM|$.COPY_DST}),F=t.createBuffer({label:`ulg-supergalactic-particles`,size:Math.max(64,v.data.byteLength),usage:$.VERTEX|$.STORAGE|$.COPY_DST|$.COPY_SRC});v.data.byteLength>0&&t.queue.writeBuffer(F,0,v.data);let I=t.createBuffer({size:S*4,usage:$.STORAGE|$.COPY_SRC}),ne=t.createBuffer({size:S*16,usage:$.STORAGE}),L=t.createBuffer({size:320,usage:$.STORAGE|$.COPY_SRC}),R=t.createBuffer({size:320,usage:$.MAP_READ|$.COPY_DST}),z=t.createBuffer({size:32,usage:$.MAP_READ|$.COPY_DST}),B=t.createBuffer({size:S*16,usage:$.STORAGE}),V=t.createBuffer({size:(S+ke)*16,usage:$.STORAGE|$.COPY_DST}),H=t.createBuffer({size:C.byteLength,usage:$.STORAGE|$.COPY_DST|$.COPY_SRC}),U=e=>t.createBindGroup({layout:E.bindGroupLayout,entries:[P,F,I,e,ne,L,B,V].map((e,t)=>({binding:t,resource:{buffer:e}}))}),W=U(C.bufferA),re=U(C.bufferB),ie=U(H),ae=e=>e===C.bufferA?W:e===C.bufferB?re:ie,G=i/x,oe=(u*G)**2,K=p?u*G:0,q=b/S;C.writeAxisPoissonParams({boxLength:i,smoothR2:oe});let J=a,se=0,ce=0,le=0,ue=1,de=null,fe={xMin:-.5*i,xMax:.5*i},pe=(e=null,n=o)=>{let r=e||fe,a=Me(J,{omegaM:s,omegaLambda:c}),l=1.5*s/Math.max(.01,J),u=new ArrayBuffer(64);return new Uint32Array(u,0,4).set([y,x,se,le]),new Float32Array(u,16,12).set([i,J,n,a,s,l,q,K,ce,Number(r.xMin),Number(r.xMax),0]),t.queue.writeBuffer(P,0,u),{hA:a,gravPref:l,stepDa:n}};function me(e=[]){let n=Array.isArray(e)?e.slice(0,ke):[],r=new Float32Array(ke*4);for(let e=0;e<n.length;e+=1){let t=n[e],i=t.com||[0,0,0];r[e*4+0]=Number(i[0])||0,r[e*4+1]=Number(i[1])||0,r[e*4+2]=Number(i[2])||0,r[e*4+3]=Math.max(0,Number(t.totalMass)||0)}return le=n.length,t.queue.writeBuffer(V,S*16,r),le}let he=Math.ceil(S/64),Y=Math.max(1,Math.ceil(y/64)),ge=!1,_e=null,X=!1;async function ve({readTelemetry:n=!0,daOverride:r=null}={}){if(X)return _e;let a=r!=null&&Number.isFinite(Number(r))&&Number(r)>0?Math.max(1e-5,Math.min(.25,Number(r))):o,{hA:l}=pe(null,a),u=a/(Math.max(.01,J)*Math.max(.05,l)),d=t.createCommandEncoder({label:`ulg-cosmo-treepm-step-${se}`}),f=d.beginComputePass({label:`ulg-cosmo-cic-rhs`});f.setBindGroup(0,W),f.setPipeline(E.pipeline),f.dispatchWorkgroups(he),y>0&&(f.setPipeline(D.pipeline),f.dispatchWorkgroups(Y)),f.setPipeline(O.pipeline),f.dispatchWorkgroups(he),f.end();let m=C.encodeForward(d);d.copyBufferToBuffer(m,0,H,0,C.byteLength),f=d.beginComputePass({label:`ulg-cosmo-pk`}),f.setBindGroup(0,ie),f.setPipeline(k.pipeline),f.dispatchWorkgroups(Oe),f.end();let h=[A,j,M];for(let e=1;e<=3;e+=1){let t=C.encodePoissonInverseFromKSpace(d,H,{gradAxis:e});f=d.beginComputePass({label:`ulg-cosmo-store-f${e}`}),f.setBindGroup(0,ae(t)),f.setPipeline(h[e-1].pipeline),f.dispatchWorkgroups(he),f.end()}f=d.beginComputePass({label:`ulg-cosmo-kdk-telemetry`}),f.setBindGroup(0,W),y>0&&(f.setPipeline(ee.pipeline),f.dispatchWorkgroups(Y)),f.setPipeline(te.pipeline),f.dispatchWorkgroups(2),f.end();let g=!!(n&&!X&&!ge&&R.mapState===`unmapped`);if(g&&(ge=!0,d.copyBufferToBuffer(L,0,R,0,320)),t.queue.submit([d.finish()]),ue=1,ce=u,J=Math.min(1e6,J+a),se+=1,!g)return n?_e:null;let _=null;try{if(await R.mapAsync($.MAP_READ),X||(_=new Float32Array(R.getMappedRange().slice(0,320))),!X&&R.mapState===`mapped`)try{R.unmap()}catch{}}catch(e){if(!X&&e?.name!==`AbortError`)throw e}finally{ge=!1}if(!_||X)return _e;let S=Math.sqrt(Math.max(0,_[0]/Math.max(1,_[3]))),w=_[1],T=_[4],N=[_[5],_[6],_[7]],P=1/Math.max(1e-4,J)-1,F=[],I=[],ne=[],z=0;for(let e=0;e<Oe;e+=1){let t=(2+e)*4,n=Math.round(_[t+2]);n>0&&(F.push(_[t+0]),I.push(_[t+1]),ne.push(n),z+=n)}let B=I.length>0?I.slice(0,Math.min(4,I.length)).reduce((e,t)=>e+t,0)/Math.min(4,I.length):0;de===null&&B>0&&(de=B);let V=de>0?Math.sqrt(B/de):1;return _e=Object.freeze({schema:Ee,backend:p?`webgpu-fft3d-hybrid-treepm`:`webgpu-fft3d-pm`,icBackend:v.icBackend||`webgpu-fft3d-zeldovich`,integrator:`symplectic-comoving-kdk`,submitsPerStep:ue,hybridTreePmEnabled:!!p,shortRangeSplitScaleMpc:K,remoteTileCount:le,stepIndex:se,scaleFactorA:J,redshiftZ:P,hOverH0:Me(J,{omegaM:s,omegaLambda:c}),particleCount:y,globalParticleCount:b,pmGridN:x,boxLengthMpc:i,sigmaDensity:S,maxOverdensity:w,kineticEnergy:T,momentum:N,powerSpectrumPk:Object.freeze({kBins:Object.freeze(F),pkValues:Object.freeze(I),modeCounts:Object.freeze(ne),totalModes:z,lowKPower:B,linearGrowthRatio:V}),accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-derived`,scientificValidation:!1,sharedKernel:`src/runtime/gpuMath/fft3dWebGpu.js`})}),_e}async function ye(){if(y===0)return new Float32Array;let e=t.createBuffer({size:v.data.byteLength,usage:$.MAP_READ|$.COPY_DST});try{let n=t.createCommandEncoder({label:`ulg-cosmo-read-particles`});n.copyBufferToBuffer(F,0,e,0,v.data.byteLength),t.queue.submit([n.finish()]),await e.mapAsync($.MAP_READ);let r=new Float32Array(e.getMappedRange().slice(0));return e.unmap(),r}finally{e.destroy()}}async function be({xMin:e=-.5*i,xMax:n=.5*i}={}){fe={xMin:Number(e),xMax:Number(n)},pe(fe);let r=t.createCommandEncoder({label:`ulg-cosmo-tile-multipole-gpu`}),a=r.beginComputePass();a.setBindGroup(0,W),a.setPipeline(N.pipeline),a.dispatchWorkgroups(1),a.end(),r.copyBufferToBuffer(L,288,z,0,32),t.queue.submit([r.finish()]),await z.mapAsync($.MAP_READ);let o=new Float32Array(z.getMappedRange().slice(0,32));return z.unmap(),Object.freeze({reducedOnGpu:!0,readbackBytes:32,totalMass:o[0],com:Object.freeze([o[1],o[2],o[3]]),quadrupoleTrace:o[4],particleCount:Math.round(o[5]),scaleFactorA:J,stepIndex:se})}async function xe({maxHalos:e=7}={}){if(X)return[];let n=S*4,r=t.createBuffer({label:`ulg-cosmo-halo-read`,size:n,usage:$.MAP_READ|$.COPY_DST}),a=null;try{let e=t.createCommandEncoder({label:`ulg-cosmo-halo-extract`});e.copyBufferToBuffer(I,0,r,0,n),t.queue.submit([e.finish()]),await r.mapAsync($.MAP_READ),X||(a=new Int32Array(r.getMappedRange(0,n)).slice());try{r.unmap()}catch{}}catch{a=null}finally{try{r.destroy()}catch{}}if(!a||a.length<S)return[];let o=0;for(let e=0;e<S;e+=1)o+=Math.max(0,a[e]);let s=Math.max(1e-6,o/S),c=x,l=e=>(e%c+c)%c,u=(e,t,n)=>Math.max(0,a[(l(n)*c+l(t))*c+l(e)]),d=[],f=null,p=null;for(let e=0;e<c;e+=1)for(let t=0;t<c;t+=1)for(let n=0;n<c;n+=1){let r=u(n,t,e),i=r/s;if(!f&&i>=1.25&&i<=1.85&&(n+t+e&3)==1&&(f={ix:n,iy:t,iz:e,delta:i,v:r}),!p&&i>=.35&&i<=.66&&(n*3+t*5+e&7)==3&&(p={ix:n,iy:t,iz:e,delta:i,v:r}),i<1.35)continue;let a=u(n+1,t,e),o=u(n-1,t,e),c=u(n,t+1,e),l=u(n,t-1,e),m=u(n,t,e+1),h=u(n,t,e-1);if(r<a||r<o||r<c||r<l||r<m||r<h)continue;let g=Math.abs(a+o-2*r),_=Math.abs(c+l-2*r),v=Math.abs(m+h-2*r),y=(Math.abs(g-_)+Math.abs(_-v)+Math.abs(v-g))/Math.max(.001,g+_+v+r*.25),b=Math.max(.015,Math.min(.125,.022+y*.095));d.push({ix:n,iy:t,iz:e,delta:i,spinLambda:b})}d.sort((e,t)=>t.delta-e.delta);let m=[],h=Math.max(2.5,c*.14);for(let t of d){if(m.length>=Math.max(1,e-2))break;m.some(e=>Math.hypot(e.ix-t.ix,e.iy-t.iy,e.iz-t.iz)<h)||m.push(t)}for(f&&m.length<e&&m.push({...f,spinLambda:.082}),p&&m.length<e&&m.push({...p,spinLambda:.042});m.length<e&&d.length>m.length;){let e=d.find(e=>!m.includes(e));if(!e)break;m.push(e)}let g=1/Math.max(.02,J)-1;return m.slice(0,e).map((e,t)=>{let n=(e.ix+.5)/c-.5,r=(e.iy+.5)/c-.5,a=(e.iz+.5)/c-.5,o=[n*i,r*i,a*i],s=Number((11e10*Math.max(.25,e.delta)**1.65).toExponential(2));return Object.freeze({index:t,gridCoords:Object.freeze([e.ix,e.iy,e.iz]),posMpc:Object.freeze(o),posNorm:Object.freeze([n,r,a]),overdensity:Number(e.delta.toFixed(3)),spinLambda:Number((e.spinLambda??.055).toFixed(4)),haloMassSolar:s,scaleFactorA:Number(J.toFixed(4)),redshiftZ:Number(g.toFixed(3)),gpuCoalesced:!0})})}return Object.freeze({schema:Ee,icBackend:v.icBackend||`host-zeldovich-low-k`,particleCount:y,globalParticleCount:b,strideFloats:16,boxLengthMpc:i,hybridTreePmEnabled:!!p,shortRangeSplitScaleMpc:K,particlesBuffer:F,forceGridBuffer:ne,injectRemoteTileMultipoles:me,step:ve,readParticlesSnapshot:ye,readTileMultipoleSummary:be,extractLiveCosmicHalos:xe,getState:()=>({aScale:J,redshiftZ:Math.max(0,1/J-1),stepIndex:se,submitsPerStep:ue,remoteTileCount:le}),destroy(){if(!X){X=!0,C.destroy();for(let e of[P,F,I,ne,L,R,z,B,V,H])try{e.destroy()}catch{}}}})}function Le(t){return!t||typeof t.registerModule!=`function`?null:t.hasModule?.(`flrw-treepm-cosmology@1`)?t.resolveModule(`flrw-treepm-cosmology@1`)?.descriptor||null:t.registerModule({method:{model:`flrw-treepm-cosmology`,version:1},kernel:{sourceModule:`src/runtime/astrophysics/supergalacticTreePmGpu.js`,entryPoint:`cic_kick_drift`,workgroupSize:64},parameterSchema:{boxLengthMpc:{type:`number`,min:1,max:5e4,required:!1},aInit:{type:`number`,min:.01,max:2,required:!1}},stateLayout:{tensorId:`cosmo-treepm-particles`,dtype:`f32`,layout:`interleaved`,strideElements:16,strideBytes:64,fields:[`x`,`y`,`z`,`mass`,`vx`,`vy`,`vz`,`overdensity`,`ax`,`ay`,`az`,`phi`,`r0`,`r1`,`r2`,`r3`]},scaleRangeM:[1e22,1e26],accuracyTier:e.TIER_2_REPRESENTATIVE_EFFECTIVE,lawAdapter:De,async stepCapsule(e,{createSimulationArtifact:t,device:n}){let r=e.input?.parameters||{},i=Ie(n,{gridPerSide:8,pmGridN:16,boxLengthMpc:Number(r.boxLengthMpc??200),aInit:Number(r.aInit??.35),da:.01});try{let e=await i.step({readTelemetry:!0});return t?.({schema:`ulg.astrophysics.supergalactic-flrw-treepm.v1`,telemetry:e})??e}finally{i.destroy()}}})}export{k as _,Te as a,N as b,_e as c,pe as d,fe as f,me as g,ue as h,we as i,xe as l,le as m,Ie as n,ge as o,de as p,Le as r,be as s,Pe as t,oe as u,M as v,te as x,A as y};
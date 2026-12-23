var e=`ulg.magnetic.spin-lattice-llg-webgpu.v1`,t=8617333262e-14,n=5788381806e-14,r=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function i(e={},r={}){let i=String(e?.magneticPhase||`diamagnetic`),a=Math.max(4,Math.min(12,Number(r?.coordinationNumber)||6)),o=Number(e?.magneticMomentMuB)||0,s=Math.max(0,Number(e?.curieOrNeelTempK)||0),c=Number(e?.magneticSusceptibilitySi)||-1e-5,l=Number(e?.stonerProduct)||0,u=0,d=Math.max(.5,o),f=0,p=1;i===`ferromagnetic`?(u=.693*t*Math.max(25,s||500),d=Math.max(.6,o||2),f=.08*u):i===`antiferromagnetic`?(u=-.693*t*Math.max(25,s||180),d=Math.max(.6,o||1.2),f=.055*Math.abs(u)):i===`paramagnetic`?(u=0,d=Math.max(1,o||1.73),f=0):(u=0,d=.35,f=0,p=-1);let m=Math.max(.008,Math.abs(u),d*n*5);return Object.freeze({magneticPhase:i,exchangeJEv:u,momentMuB:d,anisotropyEv:f,diamagneticSign:p,curieOrNeelTempK:s,stonerProduct:l,magneticSusceptibilitySi:c,coordinationNumber:a,refEnergyEv:m})}var a=`
struct SpinParams {
  // x=nx, y=ny, z=nz, w=step_index
  dims: vec4<u32>,
  // x=j_over_eref, y=k_anis_over_eref, z=bz_mu_over_eref, w=temp_over_eref
  ham: vec4<f32>,
  // x=alpha_damping, y=dt_dimless, z=dia_sign (+1 or -1), w=collect_obs (0/1)
  ctrl: vec4<f32>,
};

@group(0) @binding(0) var<uniform> p: SpinParams;
// spins: vec4(sx, sy, sz, local_energy_norm)
@group(0) @binding(1) var<storage, read> spins_in: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> spins_out: array<vec4<f32>>;
// obs fixed-point atomic i32 (scale 1e4):
// [0]=sum_mx, [1]=sum_my, [2]=sum_mz, [3]=sum_stag_x, [4]=sum_stag_y, [5]=sum_stag_z,
// [6]=sum_energy, [7]=sum_domain_align
@group(0) @binding(3) var<storage, read_write> obs: array<atomic<i32>>;

fn hash_u32(v_in: u32) -> u32 {
  var v = v_in;
  v = v ^ (v >> 16u);
  v = v * 0x7feb352du;
  v = v ^ (v >> 15u);
  v = v * 0x846ca68bu;
  v = v ^ (v >> 16u);
  return v;
}

fn rand_normal_pair(seed0: u32, seed1: u32) -> vec2<f32> {
  let u1 = max(1.0e-5, f32(hash_u32(seed0) & 0x00ffffffu) / 16777216.0);
  let u2 = f32(hash_u32(seed1) & 0x00ffffffu) / 16777216.0;
  let r = sqrt(-2.0 * log(u1));
  let th = 6.283185307 * u2;
  return vec2<f32>(r * cos(th), r * sin(th));
}

fn idx3(x: u32, y: u32, z: u32) -> u32 {
  return (z * p.dims.y + y) * p.dims.x + x;
}

fn llg_rhs(s: vec3<f32>, h: vec3<f32>, alpha: f32) -> vec3<f32> {
  let sxh = cross(s, h);
  let sx_sxh = cross(s, sxh);
  return -(sxh + alpha * sx_sxh) / (1.0 + alpha * alpha);
}

@compute @workgroup_size(64)
fn reset_spin_obs(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x < 8u) {
    atomicStore(&obs[gid.x], 0);
  }
}

@compute @workgroup_size(64)
fn step_spin_llg(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = p.dims.x;
  let ny = p.dims.y;
  let nz = p.dims.z;
  let n_tot = nx * ny * nz;
  let idx = gid.x;
  if (idx >= n_tot) { return; }

  let x = idx % nx;
  let y = (idx / nx) % ny;
  let z = idx / (nx * ny);

  let xm = (x + nx - 1u) % nx;
  let xp = (x + 1u) % nx;
  let ym = (y + ny - 1u) % ny;
  let yp = (y + 1u) % ny;
  let zm = (z + nz - 1u) % nz;
  let zp = (z + 1u) % nz;

  let s0 = normalize(spins_in[idx].xyz);
  let sum_nn =
    spins_in[idx3(xm, y, z)].xyz + spins_in[idx3(xp, y, z)].xyz +
    spins_in[idx3(x, ym, z)].xyz + spins_in[idx3(x, yp, z)].xyz +
    spins_in[idx3(x, y, zm)].xyz + spins_in[idx3(x, y, zp)].xyz;

  // Stochastic thermal Langevin field satisfying Fluctuation-Dissipation Theorem:
  //   Var(h_th) = 2 * alpha * (k_B T / E_ref) / dt
  let step_i = p.dims.w;
  let base_seed = ((idx + 1u) * 747796405u) ^ ((step_i + 1u) * 2891336453u);
  let g01 = rand_normal_pair(base_seed, base_seed + 17u);
  let g23 = rand_normal_pair(base_seed + 31u, base_seed + 53u);
  let alpha = p.ctrl.x;
  let dt = p.ctrl.y;
  let temp_norm = max(0.0, p.ham.w);
  let sigma_th = sqrt(max(0.0, (2.0 * alpha * temp_norm) / max(1.0e-4, dt)));
  let h_th = vec3<f32>(g01.x, g01.y, g23.x) * sigma_th;

  let j_n = p.ham.x;
  let k_anis = p.ham.y;
  // External Zeeman field along Z (+ 4.5-degree polycrystal canting so unstable collinear poles nucleate domain reversal!)
  let bz_eff = p.ham.z * p.ctrl.z;
  let b_vec = vec3<f32>(bz_eff * 0.08, 0.0, bz_eff);

  // Predictor-corrector (Heun) sLLG step preserving |s_i| = 1 strictly
  let h0 = j_n * sum_nn + b_vec + vec3<f32>(0.0, 0.0, 2.0 * k_anis * s0.z) + h_th;
  let k1 = llg_rhs(s0, h0, alpha);
  let s_pred = normalize(s0 + dt * k1);

  let h1 = j_n * sum_nn + b_vec + vec3<f32>(0.0, 0.0, 2.0 * k_anis * s_pred.z) + h_th;
  let k2 = llg_rhs(s_pred, h1, alpha);
  let s_next = normalize(s0 + 0.5 * dt * (k1 + k2));

  // Local dimensionless Heisenberg + Zeeman energy per spin
  let e_loc = -0.5 * j_n * dot(s_next, sum_nn) - dot(s_next, b_vec) - k_anis * s_next.z * s_next.z;
  let align = dot(s_next, sum_nn) / 6.0;
  spins_out[idx] = vec4<f32>(s_next, align);

  if (p.ctrl.w > 0.5) {
    let parity = select(-1.0, 1.0, ((x + y + z) & 1u) == 0u);
    atomicAdd(&obs[0], i32(clamp(s_next.x * 1.0e4, -2.0e6, 2.0e6)));
    atomicAdd(&obs[1], i32(clamp(s_next.y * 1.0e4, -2.0e6, 2.0e6)));
    atomicAdd(&obs[2], i32(clamp(s_next.z * 1.0e4, -2.0e6, 2.0e6)));
    atomicAdd(&obs[3], i32(clamp(s_next.x * parity * 1.0e4, -2.0e6, 2.0e6)));
    atomicAdd(&obs[4], i32(clamp(s_next.y * parity * 1.0e4, -2.0e6, 2.0e6)));
    atomicAdd(&obs[5], i32(clamp(s_next.z * parity * 1.0e4, -2.0e6, 2.0e6)));
    atomicAdd(&obs[6], i32(clamp(e_loc * 1.0e4, -2.0e7, 2.0e7)));
    atomicAdd(&obs[7], i32(clamp(align * 1.0e4, -2.0e6, 2.0e6)));
  }
}
`,o=new WeakMap;function s(e){let t=o.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-spin-llg-wgsl`,code:a}),r=e.createBindGroupLayout({label:`ulg-spin-llg-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`storage`}},{binding:3,visibility:4,buffer:{type:`storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]});return t={bgl:r,resetPipe:e.createComputePipeline({label:`ulg-spin-reset-obs`,layout:i,compute:{module:n,entryPoint:`reset_spin_obs`}}),stepPipe:e.createComputePipeline({label:`ulg-spin-step-llg`,layout:i,compute:{module:n,entryPoint:`step_spin_llg`}})},o.set(e,t),t}function c(a,o={},c={},{nx:l=10,ny:u=10,nz:d=10,temperatureK:f=300,fieldBZTesla:p=0,alphaDamping:m=.5,seed:h=1337}={}){if(!a||typeof a.createComputePipeline!=`function`)throw TypeError(`createSpinLatticeSessionWebGpu requires a valid WebGPU GPUDevice.`);let{bgl:g,resetPipe:_,stepPipe:v}=s(a),y=i(o,c),b=l*u*d,x=b*16,S=a.createBuffer({label:`ulg-spin-buf-a`,size:x,usage:r.STORAGE|r.COPY_DST|r.COPY_SRC}),C=a.createBuffer({label:`ulg-spin-buf-b`,size:x,usage:r.STORAGE|r.COPY_DST|r.COPY_SRC}),w=a.createBuffer({label:`ulg-spin-obs`,size:32,usage:r.STORAGE|r.COPY_SRC}),T=a.createBuffer({label:`ulg-spin-obs-read`,size:32,usage:r.MAP_READ|r.COPY_DST}),E=Array.from({length:24},()=>a.createBuffer({size:48,usage:r.UNIFORM|r.COPY_DST})),D=E.map(e=>a.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:e}},{binding:1,resource:{buffer:S}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:w}}]})),O=E.map(e=>a.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:e}},{binding:1,resource:{buffer:C}},{binding:2,resource:{buffer:S}},{binding:3,resource:{buffer:w}}]})),k=0,A=0,j=Math.max(1,Number(f)||300),M=Number(p)||0,N=null,P=!1;function F({orderedBias:e=0,initSeed:t=h}={}){let n=new Float32Array(b*4),r=t>>>0||1,i=()=>(r=Math.imul(1664525,r)+1013904223>>>0,r/4294967296);for(let t=0;t<b;t+=1){let r=2*i()-1+e,a=2*Math.PI*i(),o=Math.sqrt(Math.max(.01,1-Math.max(-.98,Math.min(.98,r))**2)),s=o*Math.cos(a),c=o*Math.sin(a),l=Math.max(-.99,Math.min(.99,r)),u=1/Math.hypot(s,c,l);n[t*4+0]=s*u,n[t*4+1]=c*u,n[t*4+2]=l*u,n[t*4+3]=0}a.queue.writeBuffer(S,0,n),a.queue.writeBuffer(C,0,n),k=0,A=0}F({orderedBias:y.magneticPhase===`ferromagnetic`?.35:0});function I(e,r,i,o=1){let s=Math.max(.05,Math.min(1,Number(o)||1)),c=y.refEnergyEv,f=y.exchangeJEv/c,p=y.anisotropyEv/c,h=y.magneticPhase===`ferromagnetic`||y.magneticPhase===`antiferromagnetic`?Math.max(n*y.momentMuB,.62*Math.abs(y.exchangeJEv)):Math.max(n*y.momentMuB*40,.004),g=M*h/c,_=t*j/c,v=Math.max(1,6*Math.abs(f)+Math.abs(g)+2*Math.abs(p)),b=Math.min(.095,.26/v)*s,x=new ArrayBuffer(48);new Uint32Array(x,0,4).set([l,u,d,r>>>0]),new Float32Array(x,16,4).set([f,p,g,_]),new Float32Array(x,32,4).set([m,b,y.diamagneticSign,+!!i]),a.queue.writeBuffer(e,0,x)}function L(e=8,{temperatureK:t=null,fieldBZTesla:n=null,collectObsOnLast:r=!1,dtScale:i=1}={}){if(P)return;t!=null&&Number.isFinite(Number(t))&&(j=Math.max(1,Number(t))),n!=null&&Number.isFinite(Number(n))&&(M=Number(n));let o=Math.max(1,Math.min(24,Math.trunc(e)));for(let e=0;e<o;e+=1)I(E[e],A+e,r&&e===o-1,i);let s=Math.ceil(b/64),c=a.createCommandEncoder({label:`ulg-spin-llg-batch`}),l=c.beginComputePass({label:`ulg-spin-llg-pass`});for(let e=0;e<o;e+=1){let t=k===0?D[e]:O[e];r&&e===o-1&&(l.setPipeline(_),l.setBindGroup(0,t),l.dispatchWorkgroups(1)),l.setPipeline(v),l.setBindGroup(0,t),l.dispatchWorkgroups(s),k^=1}l.end(),a.queue.submit([c.finish()]),A+=o}async function R({nonBlocking:t=!1}={}){if(P)return null;if(N){if(t)return null;try{await N}catch{}if(P)return null}let n=(async()=>{if(P)return null;let t=a.createCommandEncoder({label:`ulg-spin-read-obs`});if(t.copyBufferToBuffer(w,0,T,0,32),a.queue.submit([t.finish()]),await T.mapAsync(r.MAP_READ),P){try{T.unmap()}catch{}return null}let n=new Int32Array(T.getMappedRange().slice(0,32));T.unmap();let i=1/(b*1e4),o=n[0]*i,s=n[1]*i,c=n[2]*i,f=Math.hypot(o,s,c),p=n[3]*i,m=n[4]*i,h=n[5]*i,g=Math.hypot(p,m,h),_=n[6]*i*y.refEnergyEv,v=n[7]*i,x=y.diamagneticSign<0?c*Math.min(.25,Math.abs(M)*.04):c;return Object.freeze({schema:e,stepIndex:A,spinCount:b,dims:Object.freeze([l,u,d]),magneticPhase:y.magneticPhase,temperatureK:j,fieldBZTesla:M,curieOrNeelTempK:y.curieOrNeelTempK,exchangeJEv:y.exchangeJEv,momentMuB:y.momentMuB,magnetizationVec:Object.freeze([o,s,x]),magnetizationZ:x,magnetizationMag:y.diamagneticSign<0?Math.abs(x):f,staggeredOrderMag:g,neighborAlign:v,energyPerSpinEv:_})})();N=n;try{return await n}finally{N===n&&(N=null)}}async function z(e=16,{temperatureK:t=null,fieldBZTesla:n=null,readObs:r=!0,nonBlocking:i=!1,dtScale:a=1}={}){let o=Math.max(1,Math.trunc(e));for(;o>0;){let e=Math.min(24,o);L(e,{temperatureK:t,fieldBZTesla:n,collectObsOnLast:r&&o===e,dtScale:a}),o-=e}return r?R({nonBlocking:i}):null}function B(){P=!0;for(let e of[S,C,w,T,...E])try{e.destroy()}catch{}}return Object.freeze({schema:e,dims:Object.freeze([l,u,d]),spinCount:b,params:y,getActiveSpinsBuffer:()=>k===0?S:C,getStepIndex:()=>A,getTemperatureK:()=>j,getFieldBZTesla:()=>M,resetDomains:(e={})=>F(e),stepSync:L,stepBatch:z,readTelemetry:R,destroy:B})}async function l({closureRegistry:t,materialKey:n=`unknown`,electromagnetic:r={},mechanical:a={},telemetry:o=null}={}){let s=i(r,a),c={closureId:`ulg-spin-lattice-llg:${n}.v1`,closureKind:`magnetic-spin-lattice-llg`,inputHash:`${n}:phase=${s.magneticPhase}:J=${s.exchangeJEv.toFixed(5)}:mu=${s.momentMuB.toFixed(2)}`,methodHash:`stochastic-llg-heun-3d-webgpu.v1`,execution:{mode:`webgpu-3d-sllg`,params:s,telemetry:o},validity:{temperatureK:[1,1e4],fieldTesla:[-20,20]},provenance:{schema:e,sourceModule:`src/runtime/material/spinLatticeMagnetismWebGpu.js`,scientificValidation:!1}};return{ref:t?await t.store(c):null,artifact:c}}function u(e){return!e||typeof e.registerModule!=`function`?null:e.registerModule({method:{model:`spin-lattice-llg`,version:`1`},kernel:{sourceModule:`src/runtime/material/spinLatticeMagnetismWebGpu.js`,entryPoint:`step_spin_llg`,workgroupSize:64,wgsl:a},parameterSchema:{temperatureK:{type:`number`,min:1,max:1e4},fieldBZTesla:{type:`number`,min:-20,max:20},steps:{type:`number`,min:1,max:4096}},stateLayout:{tensorId:`spin_lattice_3d_unit_vectors`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`spin-lattice-llg@1 requires a WebGPU device`);let r=e?.parameters||{},i=c(n,r.electromagnetic||{},r.mechanical||{},{temperatureK:r.temperatureK??300,fieldBZTesla:r.fieldBZTesla??0});try{return{status:`ok`,telemetry:await i.stepBatch(r.steps??64,{readObs:!0})}}finally{i.destroy()}}})}export{l as n,u as r,c as t};
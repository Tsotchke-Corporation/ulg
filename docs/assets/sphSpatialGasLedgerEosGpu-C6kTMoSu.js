import{E as e,J as t}from"./sphPhaseCarrierTransferGpu-CfUIbwhh.js";import{$ as n,Ec as r,Hc as i,Mf as a,Of as o,Q as s,Rc as c,Vc as l,Ya as u,gc as d,hd as f,kf as p,ot as m,wc as h,zc as g}from"./src-2xesb1qk.js";import"./schroederSpatialMechanicsFieldView-BjyFDLz8.js";import{It as _,Lt as v,Mt as y,k as b,l as x,p as S,z as ee}from"./sphGpuBuffers-DxFOp2d7.js";import{c as C,i as w,l as te,o as T,s as ne,t as re}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{C as E,E as D,S as ie,_ as ae,c as O,d as oe,f as k,j as se,n as ce,o as le,u as ue,w as A}from"./webgpuComputeLayout-DJ1yNp0p.js";import{I as de,c as j}from"./sphRetiredExactStubs-Bmw2yqhI.js";import{p as fe}from"./sphReactionResidualHistoryGpu-BBKrxM0g.js";import{i as pe,r as me}from"./sphGpuReadbackTelemetry-C5LssH1n.js";import{C as M,E as he,M as N,S as P,_ as F,a as I,b as ge,c as L,g as R,k as _e,l as z,n as ve,o as ye,r as B,u as be,w as V,x as xe,y as Se}from"./schroederSpatialEpochGpu-BtQAvPyx.js";import{c as Ce,f as we,o as Te,r as Ee}from"./sphResidentProductHistoryGpu-zEPGkRta.js";import{C as De,T as Oe,h as ke,x as Ae}from"./sphAerosolParcelGpu-IwZO3ROw.js";import{t as je}from"./sphConservativeTransferPacketWgsl-BPKFSh_4.js";import{d as Me,h as Ne,i as Pe,l as Fe,n as Ie}from"./schroederSpatialSuccessorSourceFamily-cyugGxzc.js";function Le({phaseMoments:e=!1}={}){if(typeof e!=`boolean`)throw TypeError(`phaseMoments must be explicit boolean`);let t=e?4:1,n=(t,n)=>e?`vec4<f32>(bitcast<f32>(${t}[${n}]),bitcast<f32>(${t}[${n}+1u]),bitcast<f32>(${t}[${n}+2u]),bitcast<f32>(${t}[${n}+3u]))`:`bitcast<f32>(${t}[${n}])`;return`
struct Params { words: array<vec4<u32>, 8> };
@group(0) @binding(0) var<storage,read> topology:array<u32>;
@group(0) @binding(1) var<storage,read> source_keys:array<u32>;
@group(0) @binding(2) var<storage,read> source_control:array<u32>;
@group(0) @binding(3) var<storage,read> source_rows:array<u32>;
@group(0) @binding(4) var<storage,read> native_control:array<u32>;
@group(0) @binding(5) var<storage,read> native_rows:array<u32>;
@group(0) @binding(6) var<storage,read_write> output:array<atomic<u32>>;
@group(0) @binding(7) var<uniform> params:Params;
const MAGIC:u32=${e?`0x53435031`:`0x53435631`}u;
const ROW_WORDS:u32=${t}u;
alias Value = ${e?`vec4<f32>`:`f32`};
fn p(i:u32)->u32 { return params.words[i/4u][i%4u]; }
fn finite(v:f32)->bool { return (bitcast<u32>(v)&0x7f800000u)!=0x7f800000u; }
fn valid_value(v:Value)->bool { return ${e?`finite(v.x) && finite(v.y) && finite(v.z) && finite(v.w) && v.x>=0.0 && (v.x>0.0 || all(v.yzw==vec3<f32>(0.0)))`:`finite(v) && v>=0.0`}; }
fn fits(offset:u32,count:u32,stride:u32,size:u32)->bool {
  return offset<=size && count<=(size-offset)/stride;
}
fn fail(mask:u32) { atomicOr(&output[3],mask); }
fn inherited()->bool { return p(0)>0u; }
fn condensed(family:u32)->bool { return family==1u || family==2u; }
fn count()->u32 { if(inherited()){return source_control[5];} return source_control[18]; }
fn key(i:u32)->vec4<u32> {
  var offset=i*12u;
  if(inherited()){offset=source_keys[48]+i*4u;}
  return vec4<u32>(source_keys[offset],source_keys[offset+1u],source_keys[offset+2u],source_keys[offset+3u]);
}
fn native_key(i:u32)->vec4<u32> {
  let offset=i*12u;
  return vec4<u32>(native_rows[offset],native_rows[offset+1u],native_rows[offset+2u],native_rows[offset+3u]);
}
fn less(a:vec4<u32>,b:vec4<u32>)->bool {
  for(var i=0u;i<4u;i++){if(a[i]!=b[i]){return a[i]<b[i];}}return false;
}
fn find_source(k:vec4<u32>)->u32 {
  var lo=0u;var hi=count();
  while(lo<hi){let mid=lo+(hi-lo)/2u;if(less(key(mid),k)){lo=mid+1u;}else{hi=mid;}}
  if(lo<count() && all(key(lo)==k)){return lo;}return 0xffffffffu;
}
fn find_native(k:vec4<u32>)->u32 {
  var lo=0u;var hi=native_control[18];
  while(lo<hi){let mid=lo+(hi-lo)/2u;if(less(native_key(mid),k)){lo=mid+1u;}else{hi=mid;}}
  if(lo<native_control[18] && all(native_key(lo)==k)){return lo;}return 0xffffffffu;
}
fn moment_ready(c:ptr<storage,array<u32>,read>,capacity:u32,ordinal:u32,level:u32)->bool {
  if(arrayLength(c)<64u){return false;}
  if((*c)[0]!=0x53505631u || (*c)[1]!=1u || (*c)[2]!=3u || (*c)[18]>capacity
    || (*c)[19]!=capacity || (*c)[20]!=level || (*c)[23]!=ordinal
    || (*c)[28]!=0u || (*c)[29]!=12u || (*c)[37]!=0u || (*c)[38]!=0u){return false;}
  for(var w=3u;w<=15u;w++){if((*c)[w]!=p(w+5u)){return false;}}
  return true;
}
@compute @workgroup_size(1)
fn initialize_volume(){
  atomicStore(&output[0],MAGIC);atomicStore(&output[1],1u);atomicStore(&output[2],1u);
  atomicStore(&output[4],p(1));atomicStore(&output[6],p(2));
  atomicStore(&output[21],p(21));atomicStore(&output[22],p(3));
  for(var w=8u;w<=20u;w++){atomicStore(&output[w],p(w));}
  ${e?`atomicStore(&output[23],ROW_WORDS);`:``}
  if(arrayLength(&topology)<80u || arrayLength(&output)<64u+p(1)*ROW_WORDS
    || !moment_ready(&native_control,p(7),p(5),p(21))
    || !fits(0u,native_control[18],12u,arrayLength(&native_rows))){fail(1u);return;}
  if(inherited()){
    if(arrayLength(&source_keys)<80u || arrayLength(&source_control)<64u
      || source_keys[0]!=0x53504631u || source_keys[2]!=3u || source_keys[44]!=p(4)
      || source_control[0]!=MAGIC || source_control[1]!=1u || source_control[2]!=3u
      || source_control[3]!=0u || source_control[4]!=p(6) || source_control[5]!=source_keys[37]
      || source_control[6]!=p(2) || source_control[21]!=p(22) || source_control[22]!=p(4)
      ${e?`|| source_control[23]!=ROW_WORDS`:``}
      || !fits(64u,source_control[5],ROW_WORDS,arrayLength(&source_rows))
      || !fits(source_keys[48],source_control[5],4u,arrayLength(&source_keys))){fail(2u);return;}
    for(var w=8u;w<=20u;w++){if(source_control[w]!=p(w) || source_keys[w-5u]!=p(w)){fail(2u);}}
  }else{
    if(!moment_ready(&source_control,p(6),p(4),p(22))
      || !fits(0u,source_control[18],12u,arrayLength(&source_rows))){fail(2u);return;}
  }
  let n=arrayLength(&topology);
  if(topology[0]!=0x53504631u || topology[1]!=1u || topology[2]!=3u
    || topology[16]!=p(22) || topology[17]!=p(21) || p(21)!=p(22)+1u
    || bitcast<f32>(topology[29])!=2.0*bitcast<f32>(topology[28])
    || topology[33]!=p(1) || topology[37]>p(1) || topology[35]!=count()
    || topology[36]!=native_control[18] || topology[44]!=p(3) || topology[67]!=2u
    || !fits(topology[48],topology[37],4u,n) || !fits(topology[50],count(),1u,n)
    || !fits(topology[51],count()+1u,1u,n) || !fits(topology[52],topology[38],1u,n)
    || !fits(topology[53],topology[38],1u,n) || !fits(topology[54],native_control[18],1u,n)){
    fail(4u);return;
  }
  for(var w=3u;w<=15u;w++){if(topology[w]!=p(w+5u)){fail(4u);}}
  atomicStore(&output[5],topology[37]);
}
fn source_volume(i:u32)->Value {
  if(inherited()){return ${n(`source_rows`,`64u+i*ROW_WORDS`)};}
  if(source_rows[i*12u+9u]!=3u){fail(8u);return Value(-1.0);}
  ${e?``:`if(!condensed(source_rows[i*12u+1u])){return 0.0;}`}
  return ${n(`source_rows`,`i*12u+4u`)};
}
@compute @workgroup_size(64)
fn restrict_volume(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  let destination=id.x+id.y*groups.x*64u;
  if(atomicLoad(&output[3])!=0u || destination>=atomicLoad(&output[5])){return;}
  let offset=topology[48]+destination*4u;
  let k=vec4<u32>(topology[offset],topology[offset+1u],topology[offset+2u],topology[offset+3u]);
  let dims=vec3<u32>(topology[23],topology[24],topology[25]);
  let fine_dims=vec3<i32>(i32(topology[20]),i32(topology[21]),i32(topology[22]));
  if(any(dims==vec3<u32>(0u)) || any(fine_dims<=vec3<i32>(0))){fail(4u);return;}
  let coarse=vec3<i32>(i32(k.x/(dims.y*dims.z)),i32((k.x/dims.z)%dims.y),i32(k.x%dims.z));
  let center=2*(coarse-vec3<i32>(i32(topology[27])))+vec3<i32>(i32(topology[26]));
  var volume=Value(0.0);
  for(var x=-1;x<=1;x++){for(var y=-1;y<=1;y++){for(var z=-1;z<=1;z++){
    let coord=center+vec3<i32>(x,y,z);
    if(any(coord<vec3<i32>(0)) || any(coord>=fine_dims)){continue;}
    let dense=u32((coord.x*fine_dims.y+coord.y)*fine_dims.z+coord.z);
    let source=find_source(vec4<u32>(dense,k.yzw));if(source==0xffffffffu){continue;}
    let begin=topology[topology[51]+source];let end=topology[topology[51]+source+1u];
    if(end<=begin || end>topology[38] || end-begin>8u || end-begin!=topology[topology[50]+source]){fail(16u);return;}
    var weight=0.0;var sum=0.0;
    for(var e=begin;e<end;e++){
      let parent=topology[topology[52]+e];let w=bitcast<f32>(topology[topology[53]+e]);
      if(parent>=topology[37] || !finite(w) || !(w>0.0) || w>1.0){fail(16u);return;}
      sum+=w;if(parent==destination){weight+=w;}
    }
    if(abs(sum-1.0)>4e-6){fail(16u);return;}
    let v=source_volume(source);if(!valid_value(v)){fail(8u);return;}
    volume+=weight*v;
  }}}
  let native=find_native(k);
  if(native!=0xffffffffu){
    if(topology[topology[54]+native]!=destination || native_rows[native*12u+9u]!=3u){fail(32u);return;}
    if(${e?`true`:`condensed(k.y)`}){
      let v=${n(`native_rows`,`native*12u+4u`)};if(!valid_value(v)){fail(8u);return;}volume+=v;
    }
  }
  if(!valid_value(volume)){fail(8u);return;}
  ${e?`for(var axis=0u;axis<ROW_WORDS;axis++){atomicStore(&output[64u+destination*ROW_WORDS+axis],bitcast<u32>(volume[axis]));}`:`atomicStore(&output[64u+destination],bitcast<u32>(volume));`}
}
@compute @workgroup_size(1)
fn seal_volume(){atomicStore(&output[2],select(3u,5u,atomicLoad(&output[3])!=0u));}
`}Le();function H({phaseMoments:e=!1}={}){if(typeof e!=`boolean`)throw TypeError(`phaseMoments must be explicit boolean`);return`
struct Params { words:array<vec4<u32>,8> };
@group(0) @binding(0) var<storage,read> topology:array<u32>;
@group(0) @binding(1) var<storage,read> volume:array<u32>;
@group(0) @binding(2) var<storage,read> coarse:array<u32>;
@group(0) @binding(3) var<storage,read_write> fine:array<atomic<u32>>;
@group(0) @binding(4) var<storage,read_write> native:array<atomic<u32>>;
@group(0) @binding(5) var<storage,read_write> admission:array<atomic<u32>>;
@group(0) @binding(6) var<uniform> params:Params;
const MAGIC:u32=${e?`0x53435031`:`0x53435631`}u;
const ROW_WORDS:u32=${e?4:1}u;
fn p(i:u32)->u32{return params.words[i/4u][i%4u];}
fn finite(v:f32)->bool{return (bitcast<u32>(v)&0x7f800000u)!=0x7f800000u;}
fn fail(mask:u32){atomicOr(&admission[3],mask);}
@compute @workgroup_size(1)
fn initialize_adjoint(){
  if(volume[0]!=MAGIC || volume[2]!=3u || volume[3]!=0u || volume[6]!=p(2)
    || volume[22]!=p(3) || topology[2]!=3u || topology[44]!=p(3)
    || topology[37]!=volume[5] || arrayLength(&coarse)<p(24)+topology[37]*ROW_WORDS
    ${e?`|| volume[23]!=ROW_WORDS`:``}){fail(1u);return;}
  if(p(25)==0u && (coarse[0]!=MAGIC || coarse[2]!=3u || coarse[3]!=0u
    || coarse[5]!=topology[37] || coarse[6]!=p(2)
    ${e?`|| coarse[23]!=ROW_WORDS`:``})){fail(2u);return;}
  atomicStore(&fine[0],MAGIC);atomicStore(&fine[1],1u);atomicStore(&fine[2],1u);
  atomicStore(&fine[5],topology[35]);atomicStore(&fine[6],p(2));atomicStore(&fine[7],1u);
  atomicStore(&native[0],MAGIC);atomicStore(&native[1],1u);atomicStore(&native[2],1u);
  atomicStore(&native[5],topology[36]);atomicStore(&native[6],p(2));atomicStore(&native[7],1u);
  ${e?`atomicStore(&fine[23],ROW_WORDS);atomicStore(&native[23],ROW_WORDS);`:``}
}
@compute @workgroup_size(64)
fn pullback(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  if(atomicLoad(&admission[3])!=0u){return;}
  let i=id.x+id.y*groups.x*64u;
  if(i<topology[35]){
    let begin=topology[topology[51]+i];let end=topology[topology[51]+i+1u];
    if(end<=begin || end>topology[38] || end-begin>8u){fail(4u);return;}
    for(var component=0u;component<ROW_WORDS;component++){
      var value=0.0;
      for(var e=begin;e<end;e++){
        let parent=topology[topology[52]+e];let w=bitcast<f32>(topology[topology[53]+e]);
        if(parent>=topology[37] || !finite(w) || !(w>0.0) || w>1.0){fail(4u);return;}
        let v=bitcast<f32>(coarse[p(24)+parent*ROW_WORDS+component]);if(!finite(v)){fail(8u);return;}value+=w*v;
      }
      if(!finite(value)){fail(8u);return;}atomicStore(&fine[64u+i*ROW_WORDS+component],bitcast<u32>(value));
    }
  }
  if(i<topology[36]){
    let parent=topology[topology[54]+i];if(parent>=topology[37]){fail(4u);return;}
    for(var component=0u;component<ROW_WORDS;component++){
      let value=bitcast<f32>(coarse[p(24)+parent*ROW_WORDS+component]);if(!finite(value)){fail(8u);return;}
      atomicStore(&native[64u+i*ROW_WORDS+component],bitcast<u32>(value));
    }
  }
}
@compute @workgroup_size(1)
fn seal_adjoint(){
  let error=atomicLoad(&admission[3]);
  atomicStore(&fine[3],error);atomicStore(&native[3],error);
  atomicStore(&fine[2],select(3u,5u,error!=0u));atomicStore(&native[2],select(3u,5u,error!=0u));
  if(p(0)==0u){atomicStore(&admission[0],MAGIC);atomicStore(&admission[2],select(3u,5u,error!=0u));}
}
`}H();const U=[`generationId`,`deviceOrdinal`,`laneOrdinal`,`leaseToken`,`sourceFamilyId`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`],Re=new WeakMap;function ze(e,t){let n=se(e),r=Re.get(n),i=t?`phaseMoments`:`scalar`;if(r?.[i])return r[i];let a=(t,n,r)=>{let i=e.createShaderModule({code:t}),a=e.createBindGroupLayout({entries:n.map((e,t)=>({binding:t,visibility:4,buffer:{type:e}}))}),o=e.createPipelineLayout({bindGroupLayouts:[a]});return{layout:a,pipelines:r.map(t=>e.createComputePipeline({layout:o,compute:{module:i,entryPoint:t}}))}},o=Object.freeze({up:a(Le({phaseMoments:t}),[...[,,,,,,].fill(`read-only-storage`),`storage`,`uniform`],[`initialize_volume`,`restrict_volume`,`seal_volume`]),down:a(H({phaseMoments:t}),[...[,,,].fill(`read-only-storage`),...[,,,].fill(`storage`),`uniform`],[`initialize_adjoint`,`pullback`,`seal_adjoint`])});return r||(r=Object.create(null),Re.set(n,r)),r[i]=o,o}function Be(e,{parentFieldCapacities:t,nativeFieldCapacities:n,arenaCount:r=2,retirementOwner:i=null,phaseMoments:a=!1}={}){if(typeof a!=`boolean`)throw TypeError(`Chain phase moments require an explicit boolean`);let s=a?4:1;if(!Array.isArray(n)||n.length<2||n.length>16||!Array.isArray(t)||t.length!==n.length-1||[...n,...t].some(e=>!Number.isSafeInteger(e)||e<1)||!Number.isInteger(r)||r<1||r>8)throw RangeError(`Chain volume requires exact bounded native and parent capacities`);let c=[...t],l=[...n],u=Math.min(e.limits?.maxStorageBufferBindingSize??134217728,e.limits?.maxBufferSize??268435456);if((e.limits?.maxStorageBuffersPerShaderStage??8)<7||[...c,...l].some(e=>(64+e*s)*4>u))throw RangeError(`Chain volume exceeds device storage limits`);let{up:d,down:f}=ze(e,a),p=[],m=se(e),h=typeof globalThis.GPUDevice==`function`&&m instanceof globalThis.GPUDevice&&m===e,g=new Set,_=(e,{allowPool:t=!1}={})=>{g.has(e)||(g.add(e),t&&h?A(e,{allowPool:!0}):A(e,{allowPool:!1}))},v=(t,n=140)=>{let r=`ulg-chain-volume`,i=h?E(ce(e,{bucketKey:r,label:`ulg-chain-volume`,size:t,usage:n}),e,{bucketKey:r,size:t,usage:n}):e.createBuffer({size:t,usage:n,label:`ulg-chain-volume`});return p.push(i),w(i,e)},y;try{y=Array.from({length:r},()=>({owner:null,control:v(64),up:c.map(e=>v((64+e*s)*4)),down:c.map((e,t)=>v((64+(t?c[t-1]:l[0])*s)*4)),native:l.slice(1).map(e=>v((64+e*s)*4)),params:c.map(()=>v(128,72)),adjointParams:c.map(()=>v(128,72))}))}catch(e){throw p.forEach(e=>_(e,{allowPool:!1})),e}let b=0,x=!1,S=new WeakMap;function ee(t){let n=t?.generation;if(!R(t,n)||n.ready!==!0||n.selected!==!0)throw TypeError(`Chain volume requires a live original generation lease`);let r=he(t,e),i=n.mechanicsLevelViews,a=n.mechanicsAdjacentLevelPairs;if(!Array.isArray(i)||i.length!==l.length||!Array.isArray(a)||a.length!==c.length)throw TypeError(`Chain volume requires every original adjacent pair`);let s=i.map(e=>e.phaseVolumeMoment);for(let[t,n]of s.entries()){let a=i[t].mechanicsFieldView;if(!n||n.ownerRuntime?.ownsExecution(n)!==!0||n.released||n.releaseScheduled||n.submitPerformed!==!0||n.mechanicsFieldView!==a||n.fieldCapacity!==l[t]||n.spatialExecution!==r||a.spatialExecution!==r||n.selectedLevel!==i[t].selectedLevel||a.ownerRuntime?.ownsExecution(a)!==!0||!ne(n.controlBuffer,e)||!ne(n.momentBuffer,e)||U.some(e=>n[e]!==s[0][e]))throw TypeError(`Chain volume moment provenance changed`)}let u=a.map((t,n)=>{let r=t.parentFieldView;if(o(r).admitted!==!0||r.ownerRuntime?.ownsExecution(r)!==!0||r.parentFieldCapacity!==c[n]||r.fineFieldView!==i[n].mechanicsFieldView||r.coarseFieldView!==i[n+1].mechanicsFieldView||r.inheritedFineParentView!==(n?a[n-1].parentFieldView:null)||r.fineLevel!==i[n].selectedLevel||r.coarseLevel!==i[n+1].selectedLevel||r.coarseLevel!==r.fineLevel+1||Math.fround(r.coarseGrid.gridSpacingM)!==Math.fround(r.fineGrid.gridSpacingM*2)||!ne(r.parentFieldViewBuffer,e)||U.some(e=>r[e]!==s[0][e]))throw TypeError(`Chain volume adjacent topology provenance changed`);return r});return{generation:n,moments:s,topology:u,identity:Object.freeze(U.map(e=>s[0][e])),ordinals:Object.freeze([...s,...u].map(e=>e.completionOrdinal))}}function C(e){let t=S.get(e);if(x||!t||t.arena.owner!==t||t.released)return!1;try{let e=ee(t.lease);return e.generation===t.source.generation&&e.identity.every((e,n)=>Object.is(e,t.source.identity[n]))&&e.ordinals.every((e,n)=>Object.is(e,t.source.ordinals[n]))&&e.moments.every((e,n)=>e===t.source.moments[n]&&e.controlBuffer===t.controls[n]&&e.momentBuffer===t.rows[n])&&e.topology.every((e,n)=>e===t.source.topology[n]&&e.parentFieldViewBuffer===t.topologyBuffers[n])}catch{return!1}}function te(t,n,r,i,a=null){let o=ue(e,{label:`ulg-chain-volume-bg`,layout:n.layout,entries:r.map((e,t)=>({binding:t,resource:{buffer:e}}))}),s=t.beginComputePass();s.setBindGroup(0,o),s.setPipeline(n.pipelines[0]),s.dispatchWorkgroups(1),s.setPipeline(n.pipelines[1]);let c=globalThis.__ulgForceIndirectFieldConsumers!==!0&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,l=Math.max(1,Math.ceil(Math.max(1,Number(i)||0)/64)),u=e.limits?.maxComputeWorkgroupsPerDimension??65535;a&&!(c&&l<=u)?s.dispatchWorkgroupsIndirect(a,240):s.dispatchWorkgroups(Math.min(l,u),Math.ceil(l/u)),s.setPipeline(n.pipelines[2]),s.dispatchWorkgroups(1),s.end()}function T(t,{generationReadFamily:n}={}){if(x||!t?.beginComputePass||!t.clearBuffer)throw TypeError(`Chain volume requires a live caller encoder`);let r=ee(n),i=y.find(e=>e.owner==null&&!e.retired);if(!i)throw Error(`Chain volume arena backpressure`);if(b===4294967295)throw RangeError(`Chain volume serial exhausted`);let o=++b,u={arena:i,source:r,lease:n,ordinal:o,released:!1,submitted:!1,pullback:!1,controls:r.moments.map(e=>e.controlBuffer),rows:r.moments.map(e=>e.momentBuffer),topologyBuffers:r.topology.map(e=>e.parentFieldViewBuffer)},f=Object.freeze({schema:a?`peercompute.ulg.schroeder-spatial-chain-phase-moments.v1`:`peercompute.ulg.schroeder-spatial-chain-volume.v1`,generation:r.generation,completionOrdinal:o,phaseMoments:a,rowStrideWords:s,coarseVolumeBuffer:a?null:i.up.at(-1),coarsePhaseMomentBuffer:a?i.up.at(-1):null,volumeBuffers:a?null:Object.freeze([...i.up]),phaseMomentBuffers:a?Object.freeze([...i.up]):null,nativeAdjointBuffers:Object.freeze([i.down[0],...i.native]),controlBuffer:i.control,rowOffsetWords:64,publicationAuthority:!1,get released(){return u.released}});i.owner=u,S.set(f,u);try{return t.clearBuffer(i.control),r.topology.forEach((n,a)=>{let s=new Uint32Array(32);s.set([+!!a,c[a],o,n.completionOrdinal,a?r.topology[a-1].completionOrdinal:r.moments[0].completionOrdinal,r.moments[a+1].completionOrdinal,a?c[a-1]:l[0],l[a+1]]),s.set(U.map(e=>n[e]),8),s.set([n.coarseLevel,n.fineLevel],21),e.queue.writeBuffer(i.params[a],0,s),t.clearBuffer(i.up[a]),te(t,d,[u.topologyBuffers[a],a?u.topologyBuffers[a-1]:u.rows[0],a?i.up[a-1]:u.controls[0],a?i.up[a-1]:u.rows[0],u.controls[a+1],u.rows[a+1],i.up[a],i.params[a]],c[a],u.topologyBuffers[a])}),f}catch(e){throw e.chainVolumeExecution=f,e}}function re(t,n,{coarseValuesBuffer:r,offsetWords:a=0,coarseRecord:o=!1,ownerToken:u=null}={}){if(!C(n))throw TypeError(`Chain volume execution is foreign or stale`);let d=S.get(n),{arena:m,source:h}=d;if(d.pullback||d.submitted&&(i==null||u!==i)||o&&a!==64||!Number.isSafeInteger(a)||a<0||!ne(r,e)||r.size<(a+c.at(-1)*s)*4||p.includes(r))throw TypeError(`Chain adjoint requires one separate bounded coarse scalar input`);d.pullback=!0;for(let n=c.length-1;n>=0;n--){let i=h.topology[n],s=new Uint32Array(32);s.set([+!!n,c[n],d.ordinal,i.completionOrdinal]),s[24]=n===c.length-1?a:64,s[25]=Number(n===c.length-1&&!o),e.queue.writeBuffer(m.adjointParams[n],0,s),t.clearBuffer(m.down[n]),t.clearBuffer(m.native[n]),te(t,f,[d.topologyBuffers[n],m.up[n],n===c.length-1?r:m.down[n+1],m.down[n],m.native[n],m.control,m.adjointParams[n]],Math.max(n?c[n-1]:l[0],l[n+1]))}return n}return Object.freeze({encode:T,encodePullback:re,ownsExecution:C,retainedGpuBufferBytes:p.reduce((e,t)=>e+t.size,0),retainedGpuBufferCount:p.length,retireWithOwner(e,t,{retireArena:n=!1}={}){if(i==null||t!==i)throw TypeError(`Chain volume retirement requires its original composing owner`);let r=S.get(e);if(!r||r.released)return!1;if(r.released=!0,r.arena.owner=null,n){r.arena.retired=!0;let e=r.arena;for(let t of[e.control,...e.up,...e.down,...e.native,...e.params,...e.adjointParams])_(t,{allowPool:!1})}return!0},markSubmitted(e,t=null){let n=S.get(e);if(i!=null&&t===i){if(!n||n.released||n.arena.owner!==n)return!1}else if(!C(e))throw TypeError(`Stale chain volume submit`);return n.submitted=!0,!0},async releaseAfter(t,n=null){let r=S.get(t);if(!r||r.released)return!1;if(!r.submitted)throw TypeError(`Chain volume release needs a submitted execution`);if(!r.releasePromise){let t=n&&typeof n.then==`function`?n:e.queue.onSubmittedWorkDone();r.releasePromise=Promise.resolve(t).then(()=>r.released||r.arena.owner!==r?!1:(r.released=!0,r.arena.owner=null,!0),e=>{throw r.releasePromise=null,e})}return r.releasePromise},discard(e,{discardedEncoder:t=!1}={}){let n=S.get(e);if(!n||n.released||n.submitted||!t)throw TypeError(`Chain volume discard requires its unsubmitted discarded encoder`);n.released=!0,n.arena.owner=null},destroy(){if(y.some(e=>e.owner))throw Error(`Chain volume still has live consumers`);x=!0;for(let e of y){let t=h&&!e.retired;for(let n of[e.control,...e.up,...e.down,...e.native,...e.params,...e.adjointParams])_(n,{allowPool:t})}p.forEach(e=>_(e,{allowPool:!1}))}})}const Ve=Object.freeze({READY:1,INVALID_MEMBER:2,ACCUMULATION_OVERFLOW:4});function He(e){if(!(e instanceof Float32Array)||e.length%8!=0)throw TypeError(`Mixture moments require complete eight-float rows`);let t=[];for(let n=0;n<e.length;n+=8){let r=e[n+7]===Ve.READY;t.push(Object.freeze({cellIndex:n/8,ready:r,statusFlags:e[n+7],massKg:r?e[n]:null,internalEnergyJ:r?e[n+1]:null,moles:r?e[n+2]:null,moleTemperatureK:r?e[n+3]:null,minTemperatureK:r?e[n+4]:null,maxTemperatureK:r?e[n+5]:null,memberCount:r?e[n+6]:null,caloricClosureAdmitted:!1,exchangeAuthority:!1}))}return Object.freeze(t)}function Ue(e){return h(e)+`
@group(0) @binding(9) var<storage,read> chain_volume:array<u32>;
@group(0) @binding(10) var<storage,read> chain_topology:array<u32>;
@group(0) @binding(11) var<uniform> chain_params:vec4<u32>;

@compute @workgroup_size(1)
fn validate_chain_gas_free_volume_authority() {
  if(params.exact_level_count<3u || params.exact_level_count>16u
    || !control_volume_geometry_ready()){fail(INVALID_GEOMETRY,19u);return;}
  if(!directory_ready()){fail(INVALID_DIRECTORY,16u);return;}
  if((params.aerosol_enabled==0u && (params.aerosol_family_id!=0u
      || params.aerosol_generation!=0u || params.aerosol_capacity!=0u || params.aerosol_version!=0u))
    || (params.aerosol_enabled!=0u && (params.aerosol_enabled!=1u
      || params.aerosol_family_id==0u || params.aerosol_capacity==0u || params.aerosol_version!=AEROSOL_VERSION))){
    fail(INVALID_AEROSOL,41u);return;
  }
  if(arrayLength(&chain_volume)<64u || arrayLength(&chain_topology)<80u){fail(INVALID_PARENT,18u);return;}
  let capacity=chain_params.x;let count=chain_volume[5];
  if(chain_volume[0]!=0x53435631u || chain_volume[1]!=1u || chain_volume[2]!=3u || chain_volume[3]!=0u
    || chain_volume[4]!=capacity || count>capacity || capacity>arrayLength(&chain_volume)-64u
    || chain_volume[6]!=chain_params.y || chain_volume[7]!=0u
    || chain_volume[21]!=bitcast<u32>(params.selected_level)
    || chain_volume[22]!=params.parent_completion_ordinal
    || chain_topology[0]!=0x53504631u || chain_topology[1]!=1u || chain_topology[2]!=3u
    || chain_topology[17]!=bitcast<u32>(params.selected_level) || chain_topology[33]!=capacity
    || chain_topology[37]!=count || chain_topology[44]!=params.parent_completion_ordinal
    || chain_topology[23]!=params.nx || chain_topology[24]!=params.ny || chain_topology[25]!=params.nz
    || chain_topology[27]!=bitcast<u32>(params.grid_shift)
    || bitcast<f32>(chain_topology[29])!=params.grid_spacing_m
    || chain_topology[48]>arrayLength(&chain_topology)) {fail(INVALID_PARENT,18u);return;}
  if(count>(arrayLength(&chain_topology)-chain_topology[48])/4u){fail(INVALID_PARENT,18u);return;}
  let identity=array<u32,13>(params.source_generation,params.source_device_ordinal,
    params.source_lane_ordinal,params.source_lease_token,params.source_family_id,
    params.storage_generation,params.source_physics_tick,params.source_physics_substep,
    params.source_position_epoch,params.source_topology_epoch,params.source_chart_epoch,
    params.source_level_epoch,params.source_support_epoch);
  for(var i=0u;i<13u;i++){
    if(chain_volume[8u+i]!=identity[i] || chain_topology[3u+i]!=identity[i]){fail(INVALID_PARENT,18u);return;}
  }
}

@compute @workgroup_size(64)
fn scatter_chain_condensed_volume(@builtin(global_invocation_id) id:vec3<u32>,
  @builtin(num_workgroups) groups:vec3<u32>) {
  if(atomicLoad(&output_control[3u])!=0u){return;}
  let field=id.x+id.y*groups.x*64u;
  if(field>=chain_volume[5] || field>=chain_params.x){return;}
  let key=chain_topology[48]+field*4u;
  let volume=bitcast<f32>(chain_volume[64u+field]);
  if(!finite_f32(volume) || volume<0.0){fail(NONFINITE_VOLUME,21u);return;}
  if(!condensed_family(chain_topology[key+1u])){
    if(volume!=0.0){fail(INVALID_MOMENT,17u);}return;
  }
  if(chain_topology[key]>=params.coarse_grid_node_count
    || !scatter_to_gas_cell(chain_topology[key],volume)){fail(INVALID_PARENT,18u);}
}
`}const We=f+`
@group(0) @binding(9) var<storage,read_write> chain_pressure:array<atomic<u32>>;
@group(0) @binding(10) var<uniform> chain_pressure_params:vec4<u32>;
@compute @workgroup_size(1)
fn initialize_chain_pressure(){
  atomicStore(&chain_pressure[0],0x53435631u);atomicStore(&chain_pressure[1],1u);
  atomicStore(&chain_pressure[2],1u);atomicStore(&chain_pressure[6],chain_pressure_params.y);
  if(!gas_inputs_admitted() || !gas_control_volume_params_admitted()
    || arrayLength(&parent_field_view)<80u || parent_field_view[0]!=0x53504631u
    || parent_field_view[2]!=3u || parent_field_view[3]!=params.generation_id
    || parent_field_view[17]!=bitcast<u32>(params.gas_selected_level)
    || parent_field_view[33]!=chain_pressure_params.x || parent_field_view[37]>chain_pressure_params.x
    || arrayLength(&chain_pressure)<64u+chain_pressure_params.x
    || parent_field_view[48]>arrayLength(&parent_field_view)){
    atomicStore(&chain_pressure[3],1u);return;
  }
  if(parent_field_view[37]>(arrayLength(&parent_field_view)-parent_field_view[48])/4u){
    atomicStore(&chain_pressure[3],1u);return;
  }
  atomicStore(&chain_pressure[5],parent_field_view[37]);
}
@compute @workgroup_size(64)
fn project_chain_pressure(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  let i=id.x+id.y*groups.x*64u;
  if(atomicLoad(&chain_pressure[3])!=0u || i>=atomicLoad(&chain_pressure[5])){return;}
  let node=parent_field_view[parent_field_view[48]+i*4u];
  if(node>=params.gas_grid_node_count){atomicOr(&chain_pressure[3],2u);return;}
  let sample=projected_node_gauge(parent_node_cell_key(node));
  if(sample.z==0.0 || !finite_f32(sample.x)){atomicOr(&chain_pressure[3],4u);return;}
  atomicStore(&chain_pressure[64u+i],bitcast<u32>(sample.x));
}
@compute @workgroup_size(1)
fn seal_chain_pressure(){atomicStore(&chain_pressure[2],select(3u,5u,atomicLoad(&chain_pressure[3])!=0u));}
`,W=Uint32Array.BYTES_PER_ELEMENT,G={COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,INDIRECT:globalThis.GPUBufferUsage?.INDIRECT??256},Ge=`peercompute.ulg.sph-spatial-gas-free-volume-eos-receipt.v1`,Ke=Object.freeze([`aggregate`,`gradient`,`finalize`]),qe=new WeakMap,Je=new WeakMap,K=new WeakMap,Ye=new WeakMap,Xe=new WeakMap,Ze=new WeakMap,Qe=new WeakMap,$e=new WeakMap;function et(e,t){let n=se(e),r=Ze.get(n);if(r)return r;let i=e.createShaderModule({label:`ulg-sph-spatial-gas-history-volume-shader`,code:j(t)}),a=t=>e.createComputePipeline({layout:`auto`,label:`ulg-sph-spatial-gas-history-${t}`,compute:{module:i,entryPoint:t}}),o=Object.freeze({scatter:a(`scatter_history_condensed_volume`),build:a(`build_gas_free_volume`),finalize:a(`finalize_gas_free_volume`)});return Ze.set(n,o),o}function tt(e,t){let n=se(e),r=Xe.get(n);if(r)return r;let i=e.createShaderModule({label:`ulg-sph-spatial-gas-free-volume-aerosol-shader`,code:h(t,{aerosols:!0})}),a=e.createComputePipeline({label:`ulg-sph-spatial-gas-free-volume-scatter-aerosol-pipeline`,layout:`auto`,compute:{module:i,entryPoint:`scatter_aerosol_condensed_volume`}});return Xe.set(n,a),a}function nt(e,t){let n=se(e),r=h(t),i=Ye.get(n),a=i?.get(r);if(a)return a;let o=`ulg-sph-spatial-gas-free-volume`,s=e.createShaderModule({label:`${o}-shader`,code:r}),c=t=>e.createComputePipeline({label:`${o}-${t.replaceAll(`_`,`-`)}-pipeline`,layout:`auto`,compute:{module:s,entryPoint:t}}),l=Object.freeze({validate:c(`validate_gas_free_volume_authority`),scatterFine:c(`scatter_fine_condensed_volume`),scatterCoarse:c(`scatter_coarse_condensed_volume`),build:c(`build_gas_free_volume`),finalize:c(`finalize_gas_free_volume`)});return i||(i=new Map,Ye.set(n,i)),i.set(r,l),l}function rt(e,t){let n=se(e),r=Ue(t),i=Qe.get(n),a=i?.get(r);if(a)return a;let o=e.createShaderModule({code:r}),s=t=>e.createComputePipeline({layout:`auto`,compute:{module:o,entryPoint:t}}),c=Object.freeze({validate:s(`validate_chain_gas_free_volume_authority`),scatter:s(`scatter_chain_condensed_volume`)});return i||(i=new Map,Qe.set(n,i)),i.set(r,c),c}function it(e){let t=se(e),n=$e.get(t);if(n)return n;let r=e.createShaderModule({code:We}),i=e.createBindGroupLayout({entries:[3,4,6,7,8,9,10].map(e=>({binding:e,visibility:4,buffer:{type:e===7||e===10?`uniform`:e===9?`storage`:`read-only-storage`}}))}),a=e.createPipelineLayout({bindGroupLayouts:[i]}),o=Object.freeze({bindGroupLayout:i,pipelines:[`initialize_chain_pressure`,`project_chain_pressure`,`seal_chain_pressure`].map(t=>e.createComputePipeline({layout:a,compute:{module:r,entryPoint:t}}))});return $e.set(t,o),o}function at(e,t,n=Error){let r=new n(t);return r.code=e,r}function ot(e){let t=qe.get(e);return t?.runtime===e?t:null}function st(e){let t=Je.get(e);return t?.execution===e?t:null}function q(e,t,n=Error){return at(e,t,n)}function J(e,t,n=null){let r=q(e,t);return n!=null&&(r.cause=n),r}function ct(e,t,n,r){let i;try{i=Object.getOwnPropertyDescriptor(e,t)}catch(e){throw J(r,`${n} could not be inspected`,e)}if(!i||!Object.hasOwn(i,`value`))throw J(r,`${n} must be an own data property`);return i}function lt(e,t){let n=`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_ENTRIES_INVALID`;if(!Array.isArray(e))throw J(n,`publicEntries must be a dense Array`);let r=ct(e,`length`,`publicEntries.length`,n).value;if(!Number.isSafeInteger(r)||r<0||r>64)throw J(n,`publicEntries length is invalid`);let i;try{i=Reflect.ownKeys(e)}catch(e){throw J(n,`publicEntries keys could not be inspected`,e)}let a=new Set([`length`,...Array.from({length:r},(e,t)=>String(t))]);if(i.some(e=>!a.has(e)))throw J(n,`publicEntries must not contain extra properties`);let o=new Set,s=[];for(let i=0;i<r;i+=1){let r=ct(e,String(i),`publicEntries[${i}]`,n).value;if(!r||typeof r!=`object`||Array.isArray(r))throw J(n,`publicEntries[${i}] must be an object`);let a;try{a=Reflect.ownKeys(r)}catch(e){throw J(n,`publicEntries[${i}] keys could not be inspected`,e)}if(a.length!==2||!a.includes(`binding`)||!a.includes(`resource`))throw J(n,`publicEntries[${i}] must contain only binding and resource`);let c=ct(r,`binding`,`publicEntries[${i}].binding`,n).value;if(!Number.isInteger(c)||c<0||c>4294967295)throw J(n,`publicEntries[${i}].binding must be a u32`);if(c===5||c===6)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_RESERVED_BINDING`,`Gas free-volume authority privately owns binding ${c}`);if(o.has(c))throw J(n,`publicEntries repeats binding ${c}`);o.add(c);let l=ct(r,`resource`,`publicEntries[${i}].resource`,n).value;if(!l||typeof l!=`object`||Array.isArray(l))throw J(n,`publicEntries[${i}].resource must be a buffer binding object`);let u;try{u=Reflect.ownKeys(l)}catch(e){throw J(n,`publicEntries[${i}].resource keys could not be inspected`,e)}if(!u.includes(`buffer`)||u.some(e=>e!==`buffer`&&e!==`offset`&&e!==`size`))throw J(n,`publicEntries[${i}].resource is not a canonical buffer binding`);let d=ct(l,`buffer`,`publicEntries[${i}].resource.buffer`,n).value;if(!d||typeof d!=`object`&&typeof d!=`function`||!ne(d,t))throw J(n,`publicEntries[${i}].resource.buffer is not a same-device buffer`);let f={buffer:d};if(u.includes(`offset`)){let e=ct(l,`offset`,`publicEntries[${i}].resource.offset`,n).value;if(!Number.isSafeInteger(e)||e<0)throw J(n,`publicEntries[${i}].resource.offset must be a non-negative safe integer`);f.offset=e}if(u.includes(`size`)){let e=ct(l,`size`,`publicEntries[${i}].resource.size`,n).value;if(!Number.isSafeInteger(e)||e<1)throw J(n,`publicEntries[${i}].resource.size must be a positive safe integer`);f.size=e}s.push(Object.freeze({binding:c,resource:Object.freeze(f)}))}return Object.freeze(s)}function ut(e,t,n=4294967295){let r=Number(e);if(!Number.isInteger(r)||r<1||r>n)throw RangeError(`${t} must be an integer in [1, ${n}]`);return r}function dt(e){if(!e?.createBuffer||!e?.createShaderModule||!e?.createComputePipeline||!e?.createBindGroup||!e?.queue?.writeBuffer)throw TypeError(`gas free-volume runtime requires a WebGPU-like device`)}function ft(e){if(!e?.clearBuffer||!e?.beginComputePass)throw TypeError(`gas free-volume encode requires a caller-owned GPUCommandEncoder-like object`)}function pt(e,t,n,r,i){let a=e.createBuffer({label:n,size:r,usage:i});return t.push(a),w(a,e)}function mt(e,t=new Set){for(let n of e)if(!(n==null||t.has(n))){t.add(n);try{n.destroy?.()}catch{}}return t}function ht(e,t,n){let r=Number(e?.size);if(Number.isFinite(r)&&r<t)throw RangeError(`${n} has ${r} bytes; ${t} required`)}function gt(e,t,n,r){if(e===0)return Object.freeze({x:0,y:0,z:1,workgroupCount:0});let i=Math.ceil(e/t),a=Math.min(i,n),o=Math.ceil(i/a);if(o>n)throw RangeError(`${r} exceeds two-dimensional WebGPU dispatch limits`);return Object.freeze({x:a,y:o,z:1,workgroupCount:i})}function _t(e,t){return e?.gridNodeCount===t?.gridNodeCount&&e?.gridShift===t?.gridShift&&e?.gridSpacingM===t?.gridSpacingM&&Array.isArray(e?.gridDims)&&Array.isArray(t?.gridDims)&&e.gridDims.length===3&&t.gridDims.length===3&&e.gridDims.every((e,n)=>e===t.gridDims[n])}function vt(e,t){let n=!1;try{n=e?.ownerRuntime?.ownsExecution?.(e)===!0}catch{n=!1}return!!(e?.schema===`peercompute.ulg.schroeder-spatial-phase-volume-moment.v1`&&e.status===`schroeder-spatial-phase-volume-moment-gpu-build-submitted`&&e.submitPerformed===!0&&e.released!==!0&&e.releaseScheduled!==!0&&n&&e.controlBuffer&&e.momentBuffer&&e.mechanicsFieldView&&ne(e.controlBuffer,t)&&ne(e.momentBuffer,t))}function yt(e,t){let n=!1;try{n=e?.ownerRuntime?.ownsExecution?.(e)===!0}catch{n=!1}return!!(e?.schema===`peercompute.ulg.schroeder-spatial-parent-field-view.v1`&&e.status===`schroeder-spatial-parent-field-view-gpu-build-submitted`&&e.submitPerformed===!0&&e.released!==!0&&n&&e.parentFieldViewBuffer&&ne(e.parentFieldViewBuffer,t))}function bt(e,t,{fineFieldCapacity:n,coarseFieldCapacity:r,nativeFieldCapacities:i=null}){let a=e?.generation;if(!a||!R(e,a)||e.released===!0||a.ready!==!0||a.selected!==!0)throw TypeError(`gas free-volume requires one exact active spatial-generation consumer lease`);let o=Array.isArray(a.mechanicsLevelViews)?a.mechanicsLevelViews:[{selectedLevel:a.phaseVolumeMoment?.selectedLevel,mechanicsGrid:a.phaseVolumeMoment?.mechanicsFieldView?{gridNodeCount:a.phaseVolumeMoment.mechanicsFieldView.gridNodeCount,gridDims:a.phaseVolumeMoment.mechanicsFieldView.gridDims,gridShift:a.phaseVolumeMoment.mechanicsFieldView.gridShift,gridSpacingM:a.phaseVolumeMoment.mechanicsFieldView.gridSpacingM}:null,phaseVolumeMoment:a.phaseVolumeMoment}];if(o.length<1||o.length>16)throw RangeError(`gas free-volume requires one through 16 mechanics levels`);let s=o.map(e=>e.phaseVolumeMoment);if(s.some(e=>!vt(e,t)))throw TypeError(`gas free-volume requires live submitted phase-volume moments`);if(s[0].fieldCapacity!==n||s.length>1&&s.at(-1).fieldCapacity!==r)throw RangeError(`gas free-volume moment capacities do not match the retained runtime tier`);if(s.length>2&&(!i||i.length!==s.length||s.some((e,t)=>e.fieldCapacity!==i[t])))throw RangeError(`gas free-volume requires the complete native capacity tier`);let c=[`generationId`,`deviceOrdinal`,`laneOrdinal`,`leaseToken`,`sourceFamilyId`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`];if(s.some(e=>c.some(t=>e[t]!==s[0][t])))throw TypeError(`gas free-volume moments have torn generation identity`);let l=o.map((e,t)=>{let n=s[t].mechanicsFieldView,r=e.mechanicsGrid??{gridNodeCount:n.gridNodeCount,gridDims:n.gridDims,gridShift:n.gridShift,gridSpacingM:n.gridSpacingM};if(!_t(r,{gridNodeCount:n.gridNodeCount,gridDims:n.gridDims,gridShift:n.gridShift,gridSpacingM:n.gridSpacingM})||s[t].selectedLevel!==o[t].selectedLevel)throw TypeError(`gas free-volume moment lost its exact mechanics grid lineage`);return r}),u=a.mechanicsAdjacentLevelPairs,d=s.length>2?u?.at(-1)?.parentFieldView:a.parentFieldView??null;if(s.length>2){if(!Array.isArray(u)||u.length!==s.length-1||u.some((e,n)=>{let r=e.parentFieldView;return!yt(r,t)||r.fineFieldView!==s[n].mechanicsFieldView||r.coarseFieldView!==s[n+1].mechanicsFieldView||r.inheritedFineParentView!==(n?u[n-1].parentFieldView:null)||c.some(e=>r[e]!==s[0][e])||!_t(r.fineGrid,l[n])||!_t(r.coarseGrid,l[n+1])}))throw TypeError(`gas free-volume requires every original adjacent projection`)}else if(s.length===2){if(!yt(d,t)||d.fineFieldView!==s[0].mechanicsFieldView||d.coarseFieldView!==s[1].mechanicsFieldView||d.generationId!==s[0].generationId||d.storageGeneration!==s[0].storageGeneration||!_t(d.fineGrid,l[0])||!_t(d.coarseGrid,l[1]))throw TypeError(`gas free-volume requires the exact immutable two-level parent projection`)}else if(d!=null)throw TypeError(`single-level gas free-volume forbids a parent-field projection`);return{generation:a,levelViews:o,moments:s,grids:l,parent:d,identity:Object.fromEntries(c.map(e=>[e,s[0][e]]))}}function xt(e,t,n,r){let i=e?.execution??e;if(i?.schema!==`peercompute.ulg.schroeder-spatial-epoch.v1`||i.abiVersion!==1||i.submitPerformed!==!0||i.released===!0||i.directoryBuffer==null||i.consumerDispatchBuffer==null||i.cellCapacity!==n||i.storageGeneration!==r.storageGeneration||i.physicsTick!==r.physicsTick||i.physicsSubstep!==r.physicsSubstep||i.positionEpoch!==r.positionEpoch||i.topologyEpoch!==r.topologyEpoch||i.chartEpoch!==r.chartEpoch||i.levelEpoch!==r.levelEpoch||i.supportEpoch!==r.supportEpoch||!ne(i.directoryBuffer,t)||!ne(i.consumerDispatchBuffer,t))throw TypeError(`gas free-volume requires an exact same-epoch submitted gas directory-v1`);if(ht(i.directoryBuffer,i.layout?.byteLength??48*W,`gas free-volume directory`),ht(i.consumerDispatchBuffer,3*W,`gas free-volume consumer dispatch`),Number.isFinite(Number(i.consumerDispatchBuffer.usage))&&(Number(i.consumerDispatchBuffer.usage)&G.INDIRECT)===0)throw TypeError(`gas free-volume consumer dispatch buffer lacks INDIRECT usage`);return i}function St(e,t,n,r,i,a,o,s,c,l){let u=new ArrayBuffer(288),d=new DataView(u),f=(e,t)=>d.setUint32(e*W,Number(t)>>>0,!0),p=(e,t)=>d.setInt32(e*W,Number(t),!0),m=(e,t)=>d.setFloat32(e*W,Number(t),!0);return f(0,e.cellCapacity),f(1,e.fineFieldCapacity),f(2,e.coarseFieldCapacity),f(3,e.exactLevelCount),f(4,e.gasFreeVolumeGeneration),f(5,e.sourceGeneration),f(6,e.directoryGeneration),f(7,e.storageGeneration),f(8,e.grid.chartId),p(9,e.grid.selectedLevel),f(10,e.grid.gridDims[0]),f(11,e.grid.gridDims[1]),f(12,e.grid.gridDims[2]),p(13,e.grid.gridShift),m(14,e.grid.gridSpacingM),m(15,e.overfillToleranceRelative),m(16,e.overfillToleranceAbsoluteM3),e.boxMinM.forEach((e,t)=>m(17+t,e)),e.boxMaxM.forEach((e,t)=>m(20+t,e)),f(23,e.fineMomentGeneration),f(24,e.coarseMomentGeneration),f(25,e.parentCompletionOrdinal),f(26,i.layout.wordLength),f(27,i.layout.cellKeysOffsetWords),f(28,a[0].fieldCapacity),f(29,a.length>1?a.at(-1).fieldCapacity:0),f(30,e.exactLevelCount>1?e.parentCapacityWords:48),f(31,n.gridNodeCount),m(32,n.gridSpacingM),f(33,r?.gridNodeCount??n.gridNodeCount),m(34,r?.gridSpacingM??n.gridSpacingM),[t.deviceOrdinal,t.laneOrdinal,t.leaseToken,t.sourceFamilyId,t.physicsTick,t.physicsSubstep,t.positionEpoch,t.topologyEpoch,t.chartEpoch,t.levelEpoch,t.supportEpoch,a[0].completionOrdinal,a.length>1?a.at(-1).completionOrdinal:0].forEach((e,t)=>f(35+t,e)),f(48,o.x),f(49,o.y),f(50,s.x),f(51,s.y),f(52,c),f(53,e.gasControlVolumeDescriptor.version),f(54,e.gasControlVolumeDescriptor.seal),e.gasControlVolumeDescriptor.boundsWords.forEach((e,t)=>{f(55+t,e)}),l&&(f(67,1),f(68,l.familyId),f(69,l.generation),f(70,l.capacity),f(71,1)),u}function Ct(e,{cellCapacity:t,fineFieldCapacity:n,coarseFieldCapacity:a=0,nativeFieldCapacities:o=null,parentFieldCapacities:s=null,arenaCount:u=2,label:d=`ulg-sph-spatial-gas-free-volume`}={}){dt(e);let f=ut(t,`cellCapacity`),p=ut(n,`fineFieldCapacity`),m=Number(a)===0?0:ut(a,`coarseFieldCapacity`),h=ut(u,`arenaCount`,8),y=l({cellCapacity:f});if(ut(e.limits?.maxStorageBuffersPerShaderStage??8,`device.limits.maxStorageBuffersPerShaderStage`)<8)throw RangeError(`gas free-volume requires eight storage bindings`);let b=ut(e.limits?.maxComputeWorkgroupsPerDimension??65535,`device.limits.maxComputeWorkgroupsPerDimension`),x=gt(p,64,b,`gas free-volume fine scatter`),S=gt(m,64,b,`gas free-volume coarse scatter`),ee=Math.ceil(Math.log2(f+1))+1,w=ut(e.limits?.maxBufferSize??256*1024*1024,`device.limits.maxBufferSize`,2**53-1),te=ut(e.limits?.maxStorageBufferBindingSize??w,`device.limits.maxStorageBufferBindingSize`,2**53-1);if(y.rowsByteLength>w||y.rowsByteLength>te)throw RangeError(`gas free-volume rows exceed WebGPU buffer limits`);let T=[],re=Object.freeze({}),E=o?Object.freeze([...o]):null,D=null;try{if(E){if(E.length<3||E[0]!==p||E.at(-1)!==m)throw RangeError(`Invalid gas chain capacity tier`);D=Be(e,{nativeFieldCapacities:E,parentFieldCapacities:s,arenaCount:h,retirementOwner:re})}let t=D?rt(e,y):null,n=D?it(e):null,a=nt(e,y),o=[];for(let t=0;t<h;t+=1)o.push({arenaIndex:t,inUse:!1,retired:!1,token:null,destroyedOwnedBuffers:new Set,aerosolGeometryBuffer:null,historyParamsBuffer:null,chainParamsBuffer:D?pt(e,T,`${d}-arena-${t}-chain-params`,16,G.UNIFORM|G.COPY_DST):null,chainPressureBuffer:D?pt(e,T,`${d}-arena-${t}-chain-pressure`,(64+s.at(-1))*4,G.STORAGE|G.COPY_SRC|G.COPY_DST):null,paramsBuffer:pt(e,T,`${d}-arena-${t}-params`,288,G.UNIFORM|G.COPY_DST),controlBuffer:pt(e,T,`${d}-arena-${t}-control`,y.controlByteLength,G.STORAGE|G.COPY_SRC|G.COPY_DST),rowsBuffer:pt(e,T,`${d}-arena-${t}-rows`,y.rowsByteLength,G.STORAGE|G.COPY_SRC|G.COPY_DST)});let l=C(e),u=0,w=!1,te=null,ie=new WeakMap,O=new WeakSet,oe=new WeakSet,k=new WeakMap,se=e=>[e.paramsBuffer,e.controlBuffer,e.rowsBuffer,e.aerosolGeometryBuffer,e.historyParamsBuffer,e.chainParamsBuffer,e.chainPressureBuffer].filter(Boolean),ce=e=>mt(se(e),e.destroyedOwnedBuffers);function le(){if(w)throw at(`ERR_SPH_GAS_FREE_VOLUME_RUNTIME_DESTROYED`,`gas free-volume runtime is destroyed`);let e=o.find(e=>!e.inUse&&!e.retired);if(!e)throw at(`ERR_SPH_GAS_FREE_VOLUME_ARENA_EXHAUSTED`,`gas free-volume arenas are under backpressure`);let t=Object.freeze({serial:++u,arenaIndex:e.arenaIndex});return e.inUse=!0,e.token=t,{arena:e,token:t}}function A(e){let t=ie.get(e);if(!t||t.execution!==e||t.runtime!==te||Je.get(e)!==t||oe.has(e)||t.arena.inUse!==!0||t.arena.token!==t.token)throw at(`ERR_SPH_GAS_FREE_VOLUME_FOREIGN_EXECUTION`,`gas free-volume execution is not owned by this runtime`);return t}function de(e){try{return A(e),!0}catch{return!1}}function j(e,t,n=t?.token){return!!(t&&t.execution===e&&t.runtime===te&&Je.get(e)===t&&ie.get(e)===t&&!oe.has(e)&&t.token===n&&t.arena.inUse===!0&&t.arena.token===n)}function fe(e,t){let n;try{n=e?.then}catch(e){throw e}if(typeof n!=`function`)throw TypeError(`${t} requires a thenable`);return new Promise((t,r)=>{try{Reflect.apply(n,e,[t,r])}catch(e){r(e)}})}function pe(o,{gasDirectory:C,generationReadFamily:w,grid:O,boxMinM:oe,boxMaxM:k,gasControlVolumeDescriptor:A,aerosolFamily:de=void 0,retainedHistoryInput:fe=null,chartId:pe=0,overfillToleranceRelative:M=1e-5,overfillToleranceAbsoluteM3:he=1e-12}={}){ft(o);let N=bt(w,e,{fineFieldCapacity:p,coarseFieldCapacity:m,nativeFieldCapacities:E}),P=xt(C,e,f,N.identity),F=v(fe,{device:e,generation:N.generation,encoder:o,gasDirectory:C}),I=N.moments.length,ge=N.grids.at(-1),L={...O,chartId:pe,selectedLevel:N.levelViews.at(-1).selectedLevel};if(!_t(L,ge))throw TypeError(`gas free-volume grid must be the exact selected occupancy grid`);for(let e=1;e<I;e++)if(N.levelViews[e].selectedLevel!==N.levelViews[e-1].selectedLevel+1||N.grids[e].gridSpacingM!==Math.fround(N.grids[e-1].gridSpacingM*2))throw RangeError(`gas free-volume requires adjacent exact 2:1 levels`);if(I>2&&!D)throw RangeError(`gas free-volume lacks its complete chain tier`);let R=N.parent?.layout?.wordLength??0,_e=i({cellCapacity:f,fineFieldCapacity:p,coarseFieldCapacity:I>1?m:0,exactLevelCount:I,grid:L,boxMinM:oe,boxMaxM:k,gasControlVolumeDescriptor:A,gasFreeVolumeGeneration:u+1,sourceGeneration:N.identity.generationId,directoryGeneration:P.generationId,storageGeneration:N.identity.storageGeneration,fineMomentGeneration:N.moments[0].generationId,coarseMomentGeneration:I>1?N.moments.at(-1).generationId:0,parentCompletionOrdinal:N.parent?.completionOrdinal??0,parentCapacityWords:R,overfillToleranceRelative:M,overfillToleranceAbsoluteM3:he}),{arena:z,token:ve}=le(),ye=!1,B=null,be=0,V=null;try{B=ke({device:e,generation:N.generation,aerosolFamily:de});let i=null,u=null,p=null,m=null;if(F){let t=F.descriptor;m=gt(t.rowCapacity,64,b,`gas free-volume retained history scatter`),p=et(e,y),z.historyParamsBuffer||(z.historyParamsBuffer=pt(e,T,`${d}-arena-${z.arenaIndex}-history-params`,16,G.UNIFORM|G.COPY_DST),be++),e.queue.writeBuffer(z.historyParamsBuffer,0,new Uint32Array([t.rowCapacity,t.generation,t.seal,t.rowStrideFloats/4]))}if(B&&(ht(B.buffer,B.capacity*96,`gas free-volume aerosol parcels`),u=gt(B.capacity,64,b,`gas free-volume aerosol scatter`),i=tt(e,y)),B||F){z.aerosolGeometryBuffer||(z.aerosolGeometryBuffer=pt(e,T,`${d}-arena-${z.arenaIndex}-aerosol-geometry`,r,G.UNIFORM|G.COPY_DST),be++);let t=N.grids[0],n=new Int32Array(r/4);n.set([...t.gridDims,t.gridShift]),N.grids.forEach((e,t)=>n.set([...e.gridDims,e.gridShift],4+t*4)),e.queue.writeBuffer(z.aerosolGeometryBuffer,0,n)}let v=N.moments[0],E=N.moments.at(-1),O=N.parent?.parentFieldViewBuffer??P.directoryBuffer;ht(v.controlBuffer,64*W,`fine gas free-volume moment control`),ht(v.momentBuffer,v.layout.momentByteLength,`fine gas free-volume moment rows`),I===2&&(ht(E.controlBuffer,64*W,`coarse gas free-volume moment control`),ht(E.momentBuffer,E.layout.momentByteLength,`coarse gas free-volume moment rows`),ht(O,R*W,`gas free-volume parent field view`)),e.queue.writeBuffer(z.paramsBuffer,0,St(_e,N.identity,N.grids[0],I>1?N.grids.at(-1):null,P,N.moments,x,S,ee,B)),ye=!0,o.clearBuffer(z.controlBuffer),o.clearBuffer(z.rowsBuffer),D&&(V=D.encode(o,{generationReadFamily:w}),e.queue.writeBuffer(z.chainParamsBuffer,0,new Uint32Array([N.parent.parentFieldCapacity,V.completionOrdinal,0,0])));let oe=new Map([[0,P.directoryBuffer],[1,v.controlBuffer],[2,v.momentBuffer],[3,E.controlBuffer],[4,E.momentBuffer],[5,O],[6,z.controlBuffer],[7,z.rowsBuffer]]),k=(t,n,r=oe)=>ue(e,{label:`${d}-arena-${z.arenaIndex}-${n}-bindings`,layout:ae(t,0),entries:[...Array.from(r,([e,t])=>({binding:e,resource:e===12&&F?{buffer:t,offset:F.descriptor.controlOffsetBytes,size:64}:{buffer:t}})),{binding:8,resource:{buffer:z.paramsBuffer,offset:0,size:288}}]});if(V){let e=new Map([[0,P.directoryBuffer],[6,z.controlBuffer],[9,V.coarseVolumeBuffer],[10,O],[11,z.chainParamsBuffer]]),n=o.beginComputePass({label:`${d}ValidateChain`});n.setPipeline(t.validate),n.setBindGroup(0,k(t.validate,`validate-chain`,e)),n.dispatchWorkgroups(1),n.end(),e.set(7,z.rowsBuffer);let r=o.beginComputePass({label:`${d}ScatterChain`});r.setPipeline(t.scatter),r.setBindGroup(0,k(t.scatter,`scatter-chain`,e));let i=gt(N.parent.parentFieldCapacity,64,b,`gas chain scatter`);r.dispatchWorkgroups(i.x,i.y,i.z),r.end()}else{let e=k(a.validate,`validate`,new Map([[0,P.directoryBuffer],[1,v.controlBuffer],[3,E.controlBuffer],[5,O],[6,z.controlBuffer]])),t=o.beginComputePass({label:`${d}ValidateAuthority`});t.setPipeline(a.validate),t.setBindGroup(0,e),t.dispatchWorkgroups(1,1,1),t.end();let n=k(a.scatterFine,`scatter-fine`,new Map([[0,P.directoryBuffer],[1,v.controlBuffer],[2,v.momentBuffer],[5,O],[6,z.controlBuffer],[7,z.rowsBuffer]])),r=o.beginComputePass({label:`${d}ScatterFine`});if(r.setPipeline(a.scatterFine),r.setBindGroup(0,n),r.dispatchWorkgroups(x.x,x.y,x.z),r.end(),I===2){let e=k(a.scatterCoarse,`scatter-coarse`,new Map([[0,P.directoryBuffer],[3,E.controlBuffer],[4,E.momentBuffer],[5,O],[6,z.controlBuffer],[7,z.rowsBuffer]])),t=o.beginComputePass({label:`${d}ScatterCoarse`});t.setPipeline(a.scatterCoarse),t.setBindGroup(0,e),t.dispatchWorkgroups(S.x,S.y,S.z),t.end()}}if(B){let e=k(i,`scatter-aerosol`,new Map([[0,P.directoryBuffer],[6,z.controlBuffer],[7,z.rowsBuffer],[9,B.buffer],[10,z.aerosolGeometryBuffer]])),t=o.beginComputePass({label:`${d}ScatterAerosol`});t.setPipeline(i),t.setBindGroup(0,e),t.dispatchWorkgroups(u.x,u.y,u.z),t.end()}let ce=F?[[11,F.buffer],[12,F.descriptor.controlBuffer],[13,F.validationBuffer],[14,z.historyParamsBuffer]]:[];if(F){F.validate();let e=k(p.scatter,`scatter-history`,new Map([[0,P.directoryBuffer],[6,z.controlBuffer],[7,z.rowsBuffer],[10,z.aerosolGeometryBuffer],...ce])),t=o.beginComputePass({label:`${d}ScatterHistory`});t.setPipeline(p.scatter),t.setBindGroup(0,e),t.dispatchWorkgroups(m.x,m.y,m.z),t.end()}let le=k(p?.build??a.build,`build`,new Map([[0,P.directoryBuffer],[6,z.controlBuffer],[7,z.rowsBuffer],...ce])),A=o.beginComputePass({label:`${d}Build`});A.setPipeline(p?.build??a.build),A.setBindGroup(0,le);let fe=Math.ceil(f/64);fe<=(Number(e?.limits?.maxComputeWorkgroupsPerDimension)||65535)&&globalThis.__ulgForceIndirectFieldConsumers!==!0?A.dispatchWorkgroups(fe):A.dispatchWorkgroupsIndirect(P.consumerDispatchBuffer,0),A.end();let pe=k(p?.finalize??a.finalize,`finalize`,new Map([[0,P.directoryBuffer],[6,z.controlBuffer],...ce])),M=o.beginComputePass({label:`${d}Finalize`});M.setPipeline(p?.finalize??a.finalize),M.setBindGroup(0,pe),M.dispatchWorkgroups(1,1,1),M.end();let he=Object.freeze({schema:c,status:`sph-spatial-gas-free-volume-gpu-encoded`,ready:!0,deviceId:l,arenaIndex:z.arenaIndex,arenaGeneration:ve.serial,gasFreeVolumeSchema:g,gasFreeVolumeGeneration:_e.gasFreeVolumeGeneration,sourceGeneration:_e.sourceGeneration,directoryGeneration:_e.directoryGeneration,storageGeneration:_e.storageGeneration,gasFreeVolumeCellCapacity:f,gasFreeVolumeRowStrideFloats:4,exactLevelCount:I,retainedHistory:F?Object.freeze({generation:F.descriptor.generation,seal:F.descriptor.seal,capacity:F.descriptor.rowCapacity,sourceStrideFloats:F.descriptor.rowStrideFloats,viewVersion:1,dispatchCount:1}):null,aerosol:B?Object.freeze({version:1,familyId:B.familyId,generation:B.generation,capacity:B.capacity,projection:I>2?`quadratic-B-adjacent-chain-A-QCV-W`:I===2?`quadratic-B-geometric-A-QCV-W`:`quadratic-B-QCV-W`,dispatchCount:1}):null,gasControlVolumeDescriptor:_e.gasControlVolumeDescriptor,reductionVersion:3,reductionAlgorithm:`quadratic-capacity-overlap-keyed-atomic-f32-scatter`,reductionWorkComplexity:`O(C + (F + E + K) log C)`,keyedLookupMaxSteps:ee,encodedComputePassCount:(I===2?5:4)+(V?I-1:0)+Number(!!B)+Number(!!F),encodedDispatchCount:(I===2?5:4)+(V?3*(I-1):0)+Number(!!B)+Number(!!F),indirectDispatchOffsetBytes:0,retainedGpuBufferBytes:se(z).reduce((e,t)=>e+Number(t?.size??0),0)+(V?D.retainedGpuBufferBytes/h:0),gpuBufferCreationCountDuringEncode:be,bufferAllocationCountDuringEncode:be,readbackPerformed:!1,fullParticleReadbackPerformed:!1,submissionOwnership:`producer-issued-eos-authority-action`}),ge={execution:he,runtime:te,device:e,deviceId:l,encoder:o,label:d,arena:z,token:ve,generationReadFamily:w,chainExecution:V,chainSourceLive:()=>!V||D.ownsExecution(V),acquireChainPressure(t){let r=_(t,{device:e,execution:he}),i=()=>{if(r.validate(),!j(he,ge)||!V||!D.ownsExecution(V))throw TypeError(`Gas pressure lost its original volume chain`)};i();let a=!1;return Object.freeze({nativeBuffers:V.nativeAdjointBuffers,completionOrdinal:V.completionOrdinal,validate:i,encode(t,o){if(i(),a||!ne(o,e))throw TypeError(`Gas pressure chain requires one original encoding`);a=!0;let c=new Map([[3,r.pressureBuffer],[4,r.directoryBuffer],[6,r.controlBuffer],[7,o],[8,O],[9,z.chainPressureBuffer],[10,z.chainParamsBuffer]]),l=ue(e,{label:`ulg-sph-gas-chain-pressure`,layout:n.bindGroupLayout,entries:[...c].map(([e,t])=>({binding:e,resource:{buffer:t}}))});t.clearBuffer(z.chainPressureBuffer);let u=t.beginComputePass();u.setBindGroup(0,l),u.setPipeline(n.pipelines[0]),u.dispatchWorkgroups(1);let d=Math.ceil(s.at(-1)/64),f=e.limits?.maxComputeWorkgroupsPerDimension??65535;u.setPipeline(n.pipelines[1]),u.dispatchWorkgroups(Math.min(d,f),Math.ceil(d/f)),u.setPipeline(n.pipelines[2]),u.dispatchWorkgroups(1),u.end(),D.encodePullback(t,V,{coarseValuesBuffer:z.chainPressureBuffer,offsetWords:64,coarseRecord:!0,ownerToken:re});for(let e of V.nativeAdjointBuffers)t.copyBufferToBuffer(V.controlBuffer,0,e,128,64)}})},aerosolRead:B,aerosolSourceLive:()=>Oe(B,{device:e,generation:N.generation,aerosolFamily:de}),historySourceLive:()=>{try{return F==null||F.validate()===!0}catch{return!1}},gasDirectory:C,activeEosReceipt:null,consumerSubmitted:!1,consumerDiscardRequired:!1,consumerBindCount:0,consumerSubmitCount:0,consumerAbandonCount:0,released:!1,isLive:()=>j(he,ge),markSubmitted:()=>me(he)};return ie.set(he,ge),Je.set(he,ge),he}catch(e){Ae(B);let t=V??e.chainVolumeExecution;throw t&&D.retireWithOwner(t,re,{retireArena:!0}),ye&&(z.retired=!0,ce(z)),z.inUse=!1,z.token=null,e}}function me(e){let t=A(e);return O.has(e)?!1:(t.chainExecution&&D.markSubmitted(t.chainExecution,re),O.add(e),!0)}function M(e,t,{deviceLost:n=!1,token:r=t?.token}={}){if(!j(e,t,r))return!1;k.delete(e),t.chainExecution&&D.retireWithOwner(t.chainExecution,re,{retireArena:n}),n&&(t.arena.retired=!0,ce(t.arena)),t.arena.inUse=!1,t.arena.token=null;let i=K.get(t.activeEosReceipt);return i?.record===t&&(i.state=`terminal`),t.activeEosReceipt=null,Ae(t.aerosolRead),t.released=!0,oe.add(e),O.delete(e),ie.delete(e),!0}function he(e,{discardedEncoder:t=!1}={}){if(t!==!0)throw TypeError(`gas free-volume release requires { discardedEncoder: true }`);let n=A(e);if(n.activeEosReceipt)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_BORROWED`,`gas free-volume execution has an outstanding EOS consumer receipt`);if(O.has(e))throw Error(`submitted gas free-volume execution requires a queue fence`);return M(e,n)}function N(e,t){let n=A(e);if(!O.has(e))throw Error(`unsubmitted gas free-volume execution requires discarded release`);let r=k.get(e);if(r){if(r.kind===`submission-fence`&&r.evidence===t)return r.promise;throw at(`ERR_SPH_GAS_FREE_VOLUME_RELEASE_ALREADY_PENDING`,`gas free-volume execution already has a different pending release`)}let i=fe(t,`gas free-volume queue release`),a={kind:`submission-fence`,evidence:t,record:n,token:n.token,promise:null};return a.promise=i.then(()=>k.get(e)===a?(k.delete(e),M(e,n,{token:a.token})):!1,t=>{throw k.get(e)===a&&k.delete(e),t}),k.set(e,a),a.promise}function P(e){let t=A(e);if(!j(e,t)||t.activeEosReceipt||k.has(e)||!O.has(e)||t.consumerSubmitted!==!0||t.released)throw q(`ERR_SPH_GAS_FREE_VOLUME_QUEUE_ORDERED_RELEASE_STALE`,`queue-ordered gas free-volume release requires one exact submitted idle execution`);return t}function F(e){try{return P(e),!0}catch{return!1}}function I(e){return M(e,P(e))}function ge(t,n){if(n!==e.lost)throw TypeError(`gas free-volume device-loss release requires the exact GPUDevice.lost promise`);let r=A(t),i=k.get(t);if(i?.kind===`device-loss`&&i.evidence===n)return i.promise;let a=fe(n,`gas free-volume device-loss release`),o={kind:`device-loss`,evidence:n,record:r,token:r.token,promise:null},s=()=>k.get(t)===o?(k.delete(t),M(t,r,{deviceLost:!0,token:o.token})):!1;return o.promise=a.then(s,s),k.set(t,o),o.promise}function L(){return o.reduce((e,t)=>e+ +!!t.inUse,0)}function R(){if(w)return!1;if(L()>0)throw Error(`gas free-volume runtime still has active executions`);w=!0,D?.destroy();for(let e of o)ce(e);return!0}let _e=o.reduce((e,t)=>e+se(t).reduce((e,t)=>e+Number(t?.size??0),0),0);return te=Object.freeze({schema:g,status:`sph-spatial-gas-free-volume-gpu-runtime-ready`,deviceId:l,cellCapacity:f,fineFieldCapacity:p,coarseFieldCapacity:m,arenaCount:h,pipelineCount:Object.keys(a).length,reductionVersion:3,reductionAlgorithm:`quadratic-capacity-overlap-keyed-atomic-f32-scatter`,reductionWorkComplexity:`O(C + (F + E + K) log C)`,keyedLookupMaxSteps:ee,retainedGpuBufferCount:h*(D?5:3)+(D?.retainedGpuBufferCount??0),retainedGpuBufferBytes:_e+(D?.retainedGpuBufferBytes??0)}),qe.set(te,{runtime:te,device:e,deviceId:l,encode:pe,ownsExecution:de,isExecutionSubmitted:e=>O.has(e)&&de(e),releaseExecution:he,releaseExecutionAfter:N,releaseExecutionAfterDeviceLoss:ge,canReleaseExecutionQueueOrdered:F,releaseExecutionQueueOrdered:I,activeExecutionCount:L,destroy:R}),te}catch(e){throw D?.destroy(),mt(T),e}}function wt(e){let t=ot(e);if(!t)throw at(`ERR_SPH_GAS_FREE_VOLUME_FOREIGN_RUNTIME`,`gas free-volume operation requires the exact producer-issued runtime`);return t}function Tt(e,t,n){return wt(e).encode(t,n)}function Et(e,t){return ot(e)?.isExecutionSubmitted(t)===!0}function Dt(e){return wt(e).activeExecutionCount()}function Ot(e,t,n){return wt(e).releaseExecution(t,n)}function kt(e,t,n){return wt(e).releaseExecutionAfter(t,n)}function At(e,t,n){return wt(e).releaseExecutionAfterDeviceLoss(t,n)}function jt(e,t){return ot(e)?.canReleaseExecutionQueueOrdered(t)===!0}function Mt(e,t){return wt(e).releaseExecutionQueueOrdered(t)}function Nt(e){let t=ot(e);return t?t.destroy():!1}function Pt(e,t){let n=st(e);if(!n?.chainExecution||!n.isLive())throw TypeError(`Gas pressure requires its live multilevel free-volume owner`);return n.acquireChainPressure(t)}function Ft(e,t={}){let n=st(e);if(!n)return null;let r=t?.device===n.device,i={schema:`peercompute.ulg.sph-spatial-gas-free-volume-telemetry.v1`,status:`sph-spatial-gas-free-volume-telemetry-only`,telemetryOnly:!0,bindable:!1,exactExecutionObserved:!0,deviceAuthenticated:r,liveObserved:n.isLive(),submittedObserved:n.consumerSubmitted,consumerBorrowedObserved:!!n.activeEosReceipt,discardRequiredObserved:n.consumerDiscardRequired,releasedObserved:n.released};return r&&Object.assign(i,{deviceId:n.deviceId,arenaIndex:e.arenaIndex,arenaGeneration:e.arenaGeneration,gasFreeVolumeGeneration:e.gasFreeVolumeGeneration,sourceGeneration:e.sourceGeneration,directoryGeneration:e.directoryGeneration,storageGeneration:e.storageGeneration,gasFreeVolumeCellCapacity:e.gasFreeVolumeCellCapacity,gasFreeVolumeRowStrideFloats:e.gasFreeVolumeRowStrideFloats,aerosol:e.aerosol}),Object.freeze(i)}function It(e){let t=st(e);if(!t)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_UNBRANDED`,`Gas free-volume EOS encoding requires the exact producer-issued execution`);if(t.released||!t.isLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_TERMINAL`,`Gas free-volume execution is released or no longer owns its arena`);if(!t.chainSourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_CHAIN_SOURCE_STALE`,`Gas free-volume lost its original adjacent-chain source`);if(!t.aerosolSourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_AEROSOL_SOURCE_STALE`,`Gas free-volume EOS authority lost its exact sealed aerosol source`);if(!t.historySourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_HISTORY_SOURCE_STALE`,`Gas free-volume EOS authority lost its original retained history`);if(t.consumerSubmitted)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_CONSUMED`,`Gas free-volume execution was already submitted by its EOS consumer`);if(t.consumerDiscardRequired)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_DISCARD_REQUIRED`,`Gas free-volume execution must be discarded after its abandoned encoder mutation`);return t}function Lt(e){let t=Object.freeze({schema:Ge,status:`sph-spatial-gas-free-volume-eos-consumer-borrowed`,deviceId:e.deviceId,gasFreeVolumeGeneration:e.execution.gasFreeVolumeGeneration,sourceGeneration:e.execution.sourceGeneration,directoryGeneration:e.execution.directoryGeneration,storageGeneration:e.execution.storageGeneration,aerosol:e.execution.aerosol,expectedPassCount:Ke.length}),n={receipt:t,action:Object.freeze({schema:Ge,status:`sph-spatial-gas-free-volume-eos-authority-encoded`,receipt:t,gasFreeVolumeGeneration:e.execution.gasFreeVolumeGeneration,sourceGeneration:e.execution.sourceGeneration,directoryGeneration:e.execution.directoryGeneration,storageGeneration:e.execution.storageGeneration,gasFreeVolumeCellCapacity:e.execution.gasFreeVolumeCellCapacity,gasFreeVolumeRowStrideFloats:e.execution.gasFreeVolumeRowStrideFloats,aerosol:e.execution.aerosol}),record:e,execution:e.execution,state:`borrowed`,nextPassIndex:0,encoderMutationStarted:!1};return K.set(t,n),e.activeEosReceipt=t,n}function Rt(e){let t=K.get(e),n=t?.record;return!n||t.receipt!==e||t.state!==`borrowed`||n.activeEosReceipt!==e?!1:(t.state=`abandoned`,n.activeEosReceipt=null,n.consumerDiscardRequired||=t.encoderMutationStarted||t.nextPassIndex>0,n.consumerAbandonCount+=1,!0)}function zt(e,t,n){let r=It(e),i;if(t==null){if(r.activeEosReceipt)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_BORROWED`,`Gas free-volume execution already has an outstanding EOS receipt`);i=Lt(r)}else if(i=K.get(t),!i||i.receipt!==t||i.execution!==e||i.record!==r||i.state!==`borrowed`||r.activeEosReceipt!==t)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_RECEIPT_INVALID`,`Gas free-volume EOS encoding requires the exact active receipt`);try{let e=`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_OPTIONS_INVALID`;if(!n||typeof n!=`object`||Array.isArray(n))throw J(e,`Gas free-volume EOS options must be an object`);let t;try{t=Reflect.ownKeys(n)}catch(t){throw J(e,`Gas free-volume EOS options could not be inspected`,t)}let a=new Set([`device`,`encoder`,`pass`,`passEncoder`,`bindGroupLayout`,`bindGroupIndex`,`publicEntries`]);if(t.some(e=>!a.has(e)))throw J(e,`Gas free-volume EOS options contain an unsupported property`);let o=t=>ct(n,t,`gas free-volume EOS options.${t}`,e).value,s=o(`device`),c=o(`encoder`),l=o(`pass`),u=o(`passEncoder`),d=o(`bindGroupLayout`),f=o(`publicEntries`),p=t.includes(`bindGroupIndex`)?o(`bindGroupIndex`):0;if(s!==r.device)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_DEVICE_MISMATCH`,`Gas free-volume execution belongs to another WebGPU device`);if(c!==r.encoder)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_ENCODER_MISMATCH`,`Gas free-volume EOS binding requires its exact producing encoder`);let m=Ke.indexOf(l);if(m<0)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_PASS_INVALID`,`Gas free-volume EOS pass must be aggregate, gradient, or finalize`);if(m<i.nextPassIndex)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_PASS_REPLAY`,`Gas free-volume EOS pass ${l} was already encoded`);if(m!==i.nextPassIndex)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_PASS_ORDER`,`Gas free-volume EOS pass ${l} is out of order`);if(!Number.isInteger(p)||p<0||p>4294967295)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_BIND_GROUP_INDEX_INVALID`,`Gas free-volume EOS bindGroupIndex must be a u32`);let h=lt(f,s),g=s?.createBindGroup,_=u?.setBindGroup;if(typeof g!=`function`)throw TypeError(`device.createBindGroup must be a function`);if(typeof _!=`function`)throw TypeError(`passEncoder.setBindGroup must be a function`);if(!d||typeof d!=`object`&&typeof d!=`function`)throw TypeError(`bindGroupLayout must be a WebGPU layout object`);let v=l===`finalize`?`finalizer`:l,y=ue(s,{label:`${r.label}-eos-${v}-bind-group`,layout:d,entries:[...h,{binding:5,resource:{buffer:r.arena.rowsBuffer}},{binding:6,resource:{buffer:r.arena.controlBuffer}}]});return i.encoderMutationStarted=!0,_.call(u,p,y),i.nextPassIndex+=1,r.consumerBindCount+=1,i.action}catch(e){throw Rt(i.receipt),e}}function Bt(e,t){let n=K.get(e),r=n?.record;if(!r||n.receipt!==e||n.state!==`borrowed`||r.activeEosReceipt!==e)return!1;if(t!==r.device)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_DEVICE_MISMATCH`,`Gas free-volume EOS submission requires its exact WebGPU device`);if(!r.isLive()||r.released||r.consumerDiscardRequired)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_TERMINAL`,`Gas free-volume EOS submission lost its live execution owner`);if(!r.chainSourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_CHAIN_SOURCE_STALE`,`Gas free-volume lost its original adjacent-chain source`);if(!r.aerosolSourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_AEROSOL_SOURCE_STALE`,`Gas free-volume EOS submission lost its exact sealed aerosol source`);if(!r.historySourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_HISTORY_SOURCE_STALE`,`Gas free-volume EOS submission lost its original retained history`);if(n.nextPassIndex!==Ke.length)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_PASSES_INCOMPLETE`,`Gas free-volume EOS submission requires all three declared passes`);let i=r.encoder?.finish,a=r.device?.queue?.submit;if(typeof i!=`function`||typeof a!=`function`)throw TypeError(`Gas free-volume EOS submission requires encoder.finish and queue.submit`);try{let e=i.call(r.encoder);a.call(r.device.queue,[e])}catch(t){throw Rt(e),t}if(r.markSubmitted()!==!0)throw n.state=`terminal`,r.activeEosReceipt=null,r.consumerDiscardRequired=!0,q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_SUBMIT_TRANSITION`,`Gas free-volume EOS queue submitted but owner transition was inconsistent`);return n.state=`submitted`,r.activeEosReceipt=null,r.consumerSubmitted=!0,r.consumerSubmitCount+=1,!0}const Vt=Object.freeze({INITIALIZED:1,SOURCE_READY:2,CELL_PRESENT:4,SPECIES_PRESENT:8,PARTIAL_PRESSURE_READY:16,CELL_ISOTHERMAL:32,SPECIES_ISOTHERMAL:64,REDUCED_LAW_READY:128,SATURATION_READY:256,SPECIES_ABSENT:512,CELL_ABSENT:1024,SOURCE_UNAVAILABLE:2048,INVALID_MEMBER:4096,TEMPERATURE_FALLBACK:8192,MIXED_CELL_TEMPERATURE:16384,MIXED_SPECIES_TEMPERATURE:32768,LAW_UNAVAILABLE:65536,LAW_AMBIGUOUS:1<<17,NUMERIC_UNDERFLOW:1<<18,NUMERIC_OVERFLOW:1<<19,NUMERIC_INVALID:1<<20,PARAMETERS_INVALID:1<<21,PROVENANCE_INVALID:1<<22,SOURCE_EMPTY:1<<23});Object.freeze({MAGIC:0,VERSION:1,STATUS_FLAGS:2,EXECUTION_GENERATION:3,SOURCE_STORAGE_GENERATION:4,DIRECTORY_GENERATION:5,CONTROL_VOLUME_GEOMETRY_SEAL:6,CELL_INDEX:7,MATERIAL_ID:8,SPECIES_MOLES:9,SPECIES_MOLE_TEMPERATURE_K:10,SPECIES_PARTIAL_PRESSURE_PA:11,TOTAL_CELL_PRESSURE_PA:12,FREE_VOLUME_M3:13,SPECIES_MIN_TEMPERATURE_K:14,SPECIES_MAX_TEMPERATURE_K:15,CELL_MIN_TEMPERATURE_K:16,CELL_MAX_TEMPERATURE_K:17,SATURATION_PRESSURE_PA:18,SUPERSATURATION_RATIO:19,LOG_SATURATION_OVER_REFERENCE:20,SPECIES_PRODUCT_ROW_COUNT:21,SPECIES_PARTICLE_ROW_COUNT:22});const Ht=`
${Object.entries(Vt).map(([e,t])=>`const SGD_${e}: u32 = ${t}u;`).join(`
`)}

struct SpeciesDiagnosticParams {
  material_id: f32,
  material_record_count: u32,
  thermal_segment_count: u32,
  thermal_offset_floats: u32,
  product_event_capacity: u32,
  product_event_stride: u32,
  particle_count: u32,
  reserved: u32,
};
@group(0) @binding(7) var<uniform> species_params: SpeciesDiagnosticParams;
@group(0) @binding(8) var<storage, read> species_thermal: array<f32>;
@group(0) @binding(9) var<storage, read> species_product_events: array<f32>;
@group(0) @binding(10) var<storage, read_write> species_diagnostics: array<u32>;

fn sgd_positive(value: f32) -> bool {
  return finite_f32(value) && value > 0.0;
}
fn sgd_index(value: f32) -> bool {
  return finite_f32(value) && value >= 0.0 && value <= 16777215.0
    && floor(value) == value;
}
fn sgd_range(offset: u32, count: u32, length: u32) -> bool {
  return offset <= length && count <= length - offset;
}
fn sgd_source_ready() -> bool {
  if (arrayLength(&authority) < 34u || arrayLength(&directory) < 48u
    || params.compact_stride != 16u || params.pressure_stride != 12u
    || params.directory_capacity_words > arrayLength(&directory)
    || params.source_capacity > arrayLength(&compact_rows) / 16u
    || params.cell_capacity > arrayLength(&pressure_cells) / 12u
    || params.cell_capacity > params.source_capacity
    || !sgd_positive(params.gas_constant_j_per_mol_k)) { return false; }
  let live_count = atomicLoad(&authority[8u]);
  let cell_count = directory[18u];
  if (cell_count > params.cell_capacity
    || !sgd_range(params.cell_keys_offset_words, cell_count * 5u,
      params.directory_capacity_words)
    || !sgd_range(params.cell_offsets_offset_words, cell_count + 1u,
      params.directory_capacity_words)
    || !sgd_range(params.cell_members_offset_words, live_count,
      params.directory_capacity_words)
    || !sgd_range(params.particle_to_cell_offset_words, live_count,
      params.directory_capacity_words)) { return false; }
  return directory_ready()
    && params.execution_generation != 0u
    && atomicLoad(&authority[5u]) == params.execution_generation
    && atomicLoad(&authority[6u]) == params.free_volume_storage_generation
    && atomicLoad(&authority[9u]) == params.directory_generation_id
    && atomicLoad(&authority[10u]) == cell_count
    && atomicLoad(&authority[11u]) == cell_count
    && atomicLoad(&authority[31u]) == cell_count
    && params.free_volume_directory_generation == params.directory_generation_id
    && params.free_volume_cell_capacity == params.cell_capacity
    && (atomicLoad(&authority[2u]) & (CONTROL_STATUS_DIRECTORY_READY
      | CONTROL_STATUS_EOS_READY | CONTROL_STATUS_PRESSURE_READY))
      == (CONTROL_STATUS_DIRECTORY_READY | CONTROL_STATUS_EOS_READY
        | CONTROL_STATUS_PRESSURE_READY);
}

struct SpeciesReducedLaw {
  flags: u32,
  reference_temperature_k: f32,
  reference_pressure_pa: f32,
  beta: f32,
};
fn sgd_reduced_law() -> SpeciesReducedLaw {
  var law = SpeciesReducedLaw(SGD_LAW_UNAVAILABLE, 0.0, 0.0, 0.0);
  let length = arrayLength(&species_thermal);
  if (species_params.material_record_count > length / 8u
    || species_params.thermal_offset_floats
      != species_params.material_record_count * 8u
    || species_params.thermal_offset_floats > length
    || species_params.thermal_segment_count
      > (length - species_params.thermal_offset_floats) / 12u) { return law; }
  var found = 0u;
  var record = 0u;
  for (var i = 0u; i < species_params.material_record_count; i = i + 1u) {
    if (species_thermal[i * 8u] == species_params.material_id) {
      found = found + 1u;
      record = i * 8u;
    }
  }
  if (found > 1u) { law.flags = law.flags | SGD_LAW_AMBIGUOUS; }
  if (found != 1u || species_thermal[record + 3u] != 1.0
    || species_thermal[record + 5u] != 1.0
    || !sgd_positive(species_thermal[record + 6u])
    || !sgd_positive(species_thermal[record + 7u])) { return law; }
  let start_f = species_thermal[record + 1u];
  let count_f = species_thermal[record + 2u];
  if (!sgd_index(start_f) || !sgd_index(count_f)
    || !sgd_range(u32(start_f), u32(count_f),
      species_params.thermal_segment_count)) { return law; }
  var plateau_count = 0u;
  var valid = true;
  var reference_temperature = 0.0;
  for (var i = 0u; i < u32(count_f); i = i + 1u) {
    let segment = species_params.thermal_offset_floats + (u32(start_f) + i) * 12u;
    if (species_thermal[segment] != species_params.material_id
      || species_thermal[segment + 10u] != 1.0) { valid = false; }
    if (species_thermal[segment + 1u] == 2.0
      && species_thermal[segment + 2u] == 2.0
      && species_thermal[segment + 3u] == 3.0) {
      plateau_count = plateau_count + 1u;
      reference_temperature = species_thermal[segment + 6u];
      let e0 = species_thermal[segment + 4u];
      let e1 = species_thermal[segment + 5u];
      if (!finite_f32(e0) || !finite_f32(e1) || !sgd_positive(e1 - e0)
        || !sgd_positive(reference_temperature)
        || species_thermal[segment + 7u] != reference_temperature) { valid = false; }
    }
  }
  if (plateau_count > 1u) { law.flags = law.flags | SGD_LAW_AMBIGUOUS; }
  if (plateau_count != 1u || !valid) { return law; }
  return SpeciesReducedLaw(SGD_REDUCED_LAW_READY, reference_temperature,
    species_thermal[record + 6u], species_thermal[record + 7u]);
}

@compute @workgroup_size(64)
fn diagnose_species_cells(
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(num_workgroups) dispatch: vec3<u32>
) {
  let cell_index = linear_cell_index(local_id, workgroup_id, dispatch.x);
  if (cell_index >= params.cell_capacity
    || cell_index >= arrayLength(&species_diagnostics) / 32u) { return; }
  let output = cell_index * 32u;
  for (var word = 0u; word < 32u; word = word + 1u) {
    species_diagnostics[output + word] = 0u;
  }
  species_diagnostics[output] = 0x53474431u;
  species_diagnostics[output + 1u] = 1u;
  species_diagnostics[output + 3u] = params.execution_generation;
  species_diagnostics[output + 4u] = params.free_volume_storage_generation;
  species_diagnostics[output + 5u] = params.directory_generation_id;
  species_diagnostics[output + 6u] = params.geometry_seal;
  species_diagnostics[output + 7u] = cell_index;
  species_diagnostics[output + 8u] = bitcast<u32>(species_params.material_id);
  var flags = SGD_INITIALIZED;
  if (!sgd_positive(species_params.material_id) || !sgd_index(species_params.material_id)
    || species_params.reserved != 0u) {
    species_diagnostics[output + 2u] = flags | SGD_PARAMETERS_INVALID;
    return;
  }
  if (!sgd_source_ready()) {
    species_diagnostics[output + 2u] = flags | SGD_SOURCE_UNAVAILABLE;
    return;
  }
  flags = flags | SGD_SOURCE_READY;
  if (atomicLoad(&authority[8u]) == 0u) { flags = flags | SGD_SOURCE_EMPTY; }
  if (cell_index >= directory[18u]) {
    species_diagnostics[output + 2u] = flags | SGD_CELL_ABSENT;
    return;
  }
  flags = flags | SGD_CELL_PRESENT;
  let pressure_row = cell_index * 12u;
  let total_pressure = pressure_cells[pressure_row + 7u];
  let free_volume = pressure_cells[pressure_row + 11u];
  if (pressure_cells[pressure_row + 3u] != 1.0
    || !finite_f32(total_pressure) || total_pressure < 0.0
    || !sgd_positive(free_volume)
    || key_word(cell_index, 0u) != params.chart_id
    || key_word(cell_index, 1u) != params.level_order_key) {
    species_diagnostics[output + 2u] = flags | SGD_SOURCE_UNAVAILABLE;
    return;
  }
  let begin = directory[params.cell_offsets_offset_words + cell_index];
  let end = directory[params.cell_offsets_offset_words + cell_index + 1u];
  let live_count = atomicLoad(&authority[8u]);
  if (begin >= end || end > live_count) {
    species_diagnostics[output + 2u] = flags | SGD_INVALID_MEMBER;
    return;
  }
  var moles = 0.0;
  var mole_temperature = 0.0;
  var species_min_t = 3.402823466e+38;
  var species_max_t = 0.0;
  var cell_min_t = 3.402823466e+38;
  var cell_max_t = 0.0;
  var product_count = 0u;
  var particle_count = 0u;
  var species_fallback = false;
  for (var member = begin; member < end; member = member + 1u) {
    let source_index = directory[params.cell_members_offset_words + member];
    if (source_index >= live_count
      || directory[params.particle_to_cell_offset_words + source_index] != cell_index) {
      species_diagnostics[output + 2u] = flags | SGD_INVALID_MEMBER;
      return;
    }
    let row = source_index * params.compact_stride;
    let material = compact_rows[row + 3u];
    let n = compact_rows[row + 5u];
    let temperature = compact_rows[row + 6u];
    let provenance = compact_rows[row + 8u];
    let source_row = compact_rows[row + 9u];
    if (compact_rows[row + 10u] != 1.0
      || !finite_f32(compact_rows[row + 11u])
      || compact_rows[row + 11u] <= 0.5 || compact_rows[row + 11u] >= 1.5
      || !sgd_positive(material) || !sgd_index(material) || !sgd_positive(n)
      || !sgd_positive(compact_rows[row + 4u]) || !sgd_positive(temperature)
      || !finite_f32(compact_rows[row]) || !finite_f32(compact_rows[row + 1u])
      || !finite_f32(compact_rows[row + 2u]) || !sgd_index(source_row)) {
      species_diagnostics[output + 2u] = flags | SGD_INVALID_MEMBER;
      return;
    }
    var fallback = false;
    if (provenance == -1.0) {
      if (u32(source_row) >= species_params.particle_count) {
        species_diagnostics[output + 2u] = flags | SGD_PROVENANCE_INVALID;
        return;
      }
    } else {
      if (!sgd_index(provenance) || species_params.product_event_stride != 32u
        || u32(source_row) >= species_params.product_event_capacity
        || u32(source_row) >= arrayLength(&species_product_events) / 32u) {
        species_diagnostics[output + 2u] = flags | SGD_PROVENANCE_INVALID;
        return;
      }
      let product = u32(source_row) * 32u;
      let source_t = species_product_events[product + 16u];
      fallback = !sgd_positive(source_t);
      let expected_t = select(source_t, params.fallback_temperature_k, fallback);
      if (species_product_events[product + 4u] != material
        || species_product_events[product + 5u] != provenance
        || bitcast<u32>(expected_t) != bitcast<u32>(temperature)
        || !finite_f32(species_product_events[product + 18u])
        || species_product_events[product + 18u] <= 0.5
        || species_product_events[product + 10u] != compact_rows[row + 11u]) {
        species_diagnostics[output + 2u] = flags | SGD_PROVENANCE_INVALID;
        return;
      }
    }
    cell_min_t = min(cell_min_t, temperature);
    cell_max_t = max(cell_max_t, temperature);
    if (fallback) { flags = flags | SGD_TEMPERATURE_FALLBACK; }
    if (material == species_params.material_id) {
      moles = moles + n;
      mole_temperature = mole_temperature + n * temperature;
      species_min_t = min(species_min_t, temperature);
      species_max_t = max(species_max_t, temperature);
      species_fallback = species_fallback || fallback;
      if (provenance == -1.0) { particle_count = particle_count + 1u; }
      else { product_count = product_count + 1u; }
    }
  }
  let partial_pressure = mole_temperature * params.gas_constant_j_per_mol_k / free_volume;
  if (!finite_f32(moles) || !finite_f32(mole_temperature)
    || !finite_f32(partial_pressure) || partial_pressure < 0.0) {
    species_diagnostics[output + 2u] = flags | SGD_NUMERIC_INVALID;
    return;
  }
  if (product_count + particle_count > 0u
    && (!(mole_temperature > 0.0) || !(partial_pressure > 0.0))) {
    species_diagnostics[output + 2u] = flags | SGD_NUMERIC_UNDERFLOW;
    return;
  }
  flags = flags | SGD_PARTIAL_PRESSURE_READY;
  if (product_count + particle_count == 0u) {
    flags = flags | SGD_SPECIES_ABSENT;
    species_min_t = 0.0;
  } else {
    flags = flags | SGD_SPECIES_PRESENT;
    if (species_min_t != species_max_t) { flags = flags | SGD_MIXED_SPECIES_TEMPERATURE; }
    else if (!species_fallback) { flags = flags | SGD_SPECIES_ISOTHERMAL; }
  }
  if (cell_min_t != cell_max_t) { flags = flags | SGD_MIXED_CELL_TEMPERATURE; }
  else if ((flags & SGD_TEMPERATURE_FALLBACK) == 0u) { flags = flags | SGD_CELL_ISOTHERMAL; }
  species_diagnostics[output + 9u] = bitcast<u32>(moles);
  species_diagnostics[output + 10u] = bitcast<u32>(mole_temperature);
  species_diagnostics[output + 11u] = bitcast<u32>(partial_pressure);
  species_diagnostics[output + 12u] = bitcast<u32>(total_pressure);
  species_diagnostics[output + 13u] = bitcast<u32>(free_volume);
  species_diagnostics[output + 14u] = bitcast<u32>(species_min_t);
  species_diagnostics[output + 15u] = bitcast<u32>(species_max_t);
  species_diagnostics[output + 16u] = bitcast<u32>(cell_min_t);
  species_diagnostics[output + 17u] = bitcast<u32>(cell_max_t);
  species_diagnostics[output + 21u] = product_count;
  species_diagnostics[output + 22u] = particle_count;
  let law = sgd_reduced_law();
  flags = flags | law.flags;
  if ((flags & (SGD_REDUCED_LAW_READY | SGD_CELL_ISOTHERMAL))
    != (SGD_REDUCED_LAW_READY | SGD_CELL_ISOTHERMAL)) {
    species_diagnostics[output + 2u] = flags;
    return;
  }
  let log_ratio = (1.0 / law.reference_temperature_k - 1.0 / cell_min_t) / law.beta;
  species_diagnostics[output + 20u] = bitcast<u32>(log_ratio);
  let log_pressure = log(law.reference_pressure_pa) + log_ratio;
  // Restrict to normal f32 outputs: WebGPU may flush subnormals to zero.
  if (!finite_f32(log_ratio) || !finite_f32(log_pressure)) {
    flags = flags | SGD_NUMERIC_INVALID;
  } else if (log_pressure < -87.33654475) {
    flags = flags | SGD_NUMERIC_UNDERFLOW;
  } else if (log_pressure > 88.72283905) {
    flags = flags | SGD_NUMERIC_OVERFLOW;
  } else {
    var saturation = law.reference_pressure_pa;
    if (cell_min_t != law.reference_temperature_k) { saturation = exp(log_pressure); }
    let ratio = partial_pressure / saturation;
    if (!finite_f32(saturation) || !finite_f32(ratio)) {
      flags = flags | SGD_NUMERIC_OVERFLOW;
    } else if (saturation < 1.175494351e-38
      || (partial_pressure > 0.0 && ratio < 1.175494351e-38)) {
      flags = flags | SGD_NUMERIC_UNDERFLOW;
    } else {
      species_diagnostics[output + 18u] = bitcast<u32>(saturation);
      species_diagnostics[output + 19u] = bitcast<u32>(ratio);
      flags = flags | SGD_SATURATION_READY;
    }
  }
  species_diagnostics[output + 2u] = flags;
}
`,Ut=globalThis.GPUBufferUsage?.STORAGE??128,Wt=globalThis.GPUBufferUsage?.UNIFORM??64,Gt=globalThis.GPUBufferUsage?.COPY_SRC??4,Kt=globalThis.GPUBufferUsage?.COPY_DST??8;function qt(e,t,n){if(e==null)return null;let r=e.materialId,i=e.thermalMaterialTable;if(!Number.isInteger(r)||r<1||r>16777215)throw TypeError(`Species diagnostic requires an exact f32 material ID`);if(i?.schema!==`peercompute.ulg.sph-gpu-thermal-material-table.v1`||!(i.records instanceof Float32Array)||!(i.segments instanceof Float32Array)||i.records.length%8!=0||i.segments.length%12!=0)throw TypeError(`Species diagnostic requires the packed thermal material/segment table`);let a=new Float32Array(Math.max(1,i.records.length+i.segments.length));a.set(i.records),a.set(i.segments,i.records.length);let o=2166136261;for(let e of new Uint8Array(a.buffer))o=Math.imul(o^e,16777619)>>>0;let s=2**Math.ceil(Math.log2(Math.max(4,a.byteLength))),c=Math.min(t.limits?.maxBufferSize??1/0,t.limits?.maxStorageBufferBindingSize??1/0);if(!Number.isSafeInteger(n)||n<1||n*128>c||s>c)throw RangeError(`Species diagnostic exceeds the device storage-buffer limit`);return Object.freeze({materialId:r,materialRecordCount:i.records.length/8,thermalSegmentCount:i.segments.length/12,thermalOffsetFloats:i.records.length,closureFingerprint:`fnv1a32:${o.toString(16).padStart(8,`0`)}`,values:a,closureCapacityBytes:s})}function Jt({device:e,slot:t,allocate:n,encoder:r,eosEntries:i,eosWgsl:a,options:o,productBuffer:s,productByteLength:c,productCapacity:l,productStride:u,particleCount:d,dispatch:f}){if(!o)return null;let p=(r,i,a)=>{let o=n(e,{label:`${t.label}-species-${r}`,size:i,usage:a});return t.speciesDiagnosticBuffers.push(o),o};t.speciesDiagnosticParamsBuffer??=p(`params`,32,Wt|Kt),t.speciesDiagnosticRowsBuffer??=p(`rows`,t.capacity*128,Ut|Gt|Kt),(!t.speciesDiagnosticClosureBuffer||t.speciesDiagnosticClosureBuffer.size<o.closureCapacityBytes)&&(t.speciesDiagnosticClosureBuffer=p(`closure`,o.closureCapacityBytes,Ut|Kt));let m=new ArrayBuffer(32),h=new DataView(m);h.setFloat32(0,o.materialId,!0),[o.materialRecordCount,o.thermalSegmentCount,o.thermalOffsetFloats,l,u,d].forEach((e,t)=>h.setUint32(4+t*4,e,!0)),e.queue.writeBuffer(t.speciesDiagnosticParamsBuffer,0,m),e.queue.writeBuffer(t.speciesDiagnosticClosureBuffer,0,o.values);let g=oe(e,{cacheKey:`ulg-sph-spatial-gas-species-diagnostic.v2`,label:`ulg-sph-spatial-gas-species-diagnostic`,code:`${a}\n${Ht}`,entryPoint:`diagnose_species_cells`,bindings:[O(0,`read-only-storage`),O(1,`read-only-storage`),O(2,`storage`),O(3,`uniform`),O(4,`storage`),O(7,`uniform`),O(8,`read-only-storage`),O(9,`read-only-storage`),O(10,`storage`)]}),_=e.createBindGroup({label:`${t.label}-species-diagnostic-bind-group`,layout:g.bindGroupLayout,entries:[...i,{binding:7,resource:{buffer:t.speciesDiagnosticParamsBuffer}},{binding:8,resource:{buffer:t.speciesDiagnosticClosureBuffer}},{binding:9,resource:{buffer:s,offset:0,size:c}},{binding:10,resource:{buffer:t.speciesDiagnosticRowsBuffer}}]}),v=r.beginComputePass({label:`${t.label}-species-diagnostic-pass`});return v.setPipeline(g.pipeline),v.setBindGroup(0,_),v.dispatchWorkgroups(f,1,1),v.end(),Object.freeze({schema:`peercompute.ulg.sph-spatial-gas-species-diagnostic.v1`,status:`gpu-submitted-diagnostic-only`,materialId:o.materialId,closureFingerprint:o.closureFingerprint,materialRecordCount:o.materialRecordCount,thermalSegmentCount:o.thermalSegmentCount,cellCapacity:t.capacity,rowWords:32,diagnosticOnly:!0,authoritativeStateMutation:!1,saturationModel:`reduced-constant-latent-heat-carrier-inverse`,scientificValidation:!1,dispatchCount:1,readbackPerformed:!1})}function Yt(e,t,n){let r=new Uint32Array(e),i=new Float32Array(e);if(r.length!==32||r[0]!==1397179441||r[1]!==1||r[3]!==t.executionGeneration||r[4]!==t.storageGeneration||r[5]!==t.spatialGenerationId||r[6]!==t.gasControlVolumeDescriptor.seal||r[7]!==n||i[8]!==t.speciesDiagnostics.materialId)throw Error(`Species diagnostic packet does not match its retained source identity`);return Object.freeze({...t.speciesDiagnostics,status:`observed-diagnostic-snapshot`,statusFlags:r[2],partialPressureReady:(r[2]&Vt.PARTIAL_PRESSURE_READY)!==0,saturationReady:(r[2]&Vt.SATURATION_READY)!==0,executionGeneration:r[3],storageGeneration:r[4],spatialGenerationId:r[5],geometrySeal:r[6],cellIndex:n,speciesMoles:i[9],speciesMoleTemperatureK:i[10],speciesPartialPressurePa:i[11],totalCellPressurePa:i[12],freeVolumeM3:i[13],speciesTemperatureMinK:i[14],speciesTemperatureMaxK:i[15],cellTemperatureMinK:i[16],cellTemperatureMaxK:i[17],saturationPressurePa:i[18],supersaturationRatio:i[19],logSaturationOverReference:i[20],productSourceCount:r[21],particleSourceCount:r[22],rawWords:Object.freeze(Array.from(r)),readbackPerformed:!0,readbackByteLength:128,mapAsyncCount:1,hostMaterializedRowCount:0})}var Xt=t({SPH_SPATIAL_GAS_ACTIVE_NODE_ROW_FLOATS:()=>16,SPH_SPATIAL_GAS_AUTHORITY_CONTROL_BYTES:()=>bn,SPH_SPATIAL_GAS_AUTHORITY_CONTROL_MAGIC:()=>yn,SPH_SPATIAL_GAS_AUTHORITY_CONTROL_OFFSETS:()=>Y,SPH_SPATIAL_GAS_AUTHORITY_CONTROL_VERSION:()=>4,SPH_SPATIAL_GAS_AUTHORITY_CONTROL_WORDS:()=>36,SPH_SPATIAL_GAS_AUTHORITY_ERROR:()=>Sn,SPH_SPATIAL_GAS_AUTHORITY_STATUS:()=>xn,SPH_SPATIAL_GAS_DIAGNOSTICS_FULL_ORACLE:()=>wn,SPH_SPATIAL_GAS_DIAGNOSTICS_NONE:()=>Cn,SPH_SPATIAL_GAS_LEDGER_COMPACT_ROW_FLOATS:()=>vn,SPH_SPATIAL_GAS_LEDGER_EOS_ARENA_COUNT:()=>3,SPH_SPATIAL_GAS_LEDGER_EOS_DIRECTORY_ABI:()=>Hi,SPH_SPATIAL_GAS_LEDGER_EOS_WORKGROUP_SIZE:()=>64,SPH_SPATIAL_GAS_PRESSURE_CELL_ROW_FLOATS:()=>12,ULG_SPH_GAS_PRESSURE_AUTHORITY_TELEMETRY_SCHEMA:()=>hn,ULG_SPH_GAS_PRESSURE_CONSUMER_RECEIPT_SCHEMA:()=>gn,ULG_SPH_GAS_PRESSURE_MECHANICS_BINDING_SCHEMA:()=>_n,ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA:()=>pn,ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V1:()=>Qt,ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V2:()=>tn,ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V3:()=>an,ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V4:()=>un,ULG_SPH_RETAINED_SPATIAL_GAS_LEDGER_SOURCE_SCHEMA:()=>fn,ULG_SPH_RETAINED_SPATIAL_GAS_LEDGER_SOURCE_SCHEMA_V1:()=>Zt,ULG_SPH_RETAINED_SPATIAL_GAS_LEDGER_SOURCE_SCHEMA_V2:()=>en,ULG_SPH_RETAINED_SPATIAL_GAS_LEDGER_SOURCE_SCHEMA_V3:()=>rn,ULG_SPH_RETAINED_SPATIAL_GAS_LEDGER_SOURCE_SCHEMA_V4:()=>sn,ULG_SPH_RETAINED_SPATIAL_GAS_LEDGER_SOURCE_SCHEMA_V5:()=>ln,ULG_SPH_SPATIAL_GAS_LEDGER_EOS_EXECUTION_SCHEMA:()=>mn,ULG_SPH_SPATIAL_GAS_LEDGER_EOS_EXECUTION_SCHEMA_V1:()=>$t,ULG_SPH_SPATIAL_GAS_LEDGER_EOS_EXECUTION_SCHEMA_V2:()=>nn,ULG_SPH_SPATIAL_GAS_LEDGER_EOS_EXECUTION_SCHEMA_V3:()=>on,ULG_SPH_SPATIAL_GAS_LEDGER_EOS_EXECUTION_SCHEMA_V4:()=>cn,ULG_SPH_SPATIAL_GAS_LEDGER_EOS_EXECUTION_SCHEMA_V5:()=>dn,abandonSphSpatialGasPressureAuthority:()=>Ci,abortSphSpatialGasPressureMechanicsFamily:()=>Kn,acquireSphSpatialVaporAerosolProducerRead:()=>Di,beginSphSpatialGasPressureMechanicsFamily:()=>Wn,bindSphSpatialGasPressureMechanicsAuthority:()=>yi,createSphSpatialGasLedgerCandidateUnionAdapterWgsl:()=>Lr,createSphSpatialGasPressureMechanicsAuthorityBinding:()=>vi,describeSphSpatialGasPressureAuthority:()=>ei,destroySphSpatialGasLedgerEosGpu:()=>Vi,encodeSphSpatialGasPressureAuthority:()=>oi,encodeSphSpatialGasPressureMechanicsChainProjection:()=>qn,finishSphSpatialGasPressureMechanicsFamily:()=>Gn,forkSphSpatialVaporAerosolProducerRead:()=>ki,isExactSphSpatialGasPressureAuthoritySource:()=>$r,markSphSpatialGasPressureAuthoritySubmitted:()=>Si,observeSphSpatialGasLedgerEosOracle:()=>Ri,observeSphSpatialGasSpeciesDiagnostics:()=>zi,observeSphSpatialVaporAerosolExchangeCandidate:()=>ji,quarantineSphSpatialGasPressureAuthorityAfterSubmitFailure:()=>wi,releaseSphSpatialGasLedgerEosAfterQueue:()=>Ni,releaseSphSpatialVaporAerosolExchangeCandidate:()=>Mi,releaseSphSpatialVaporAerosolProducerRead:()=>Ai,resolveSphSpatialGasChainPressureInput:()=>Un,resolveSphSpatialGasHistoryVolumeInput:()=>In,resolveSphSpatialVaporAerosolProducerRead:()=>Oi,retireSphSpatialGasPressureAuthorityQueueOrdered:()=>xi,runSphSpatialGasLedgerEosRetainedWebGpu:()=>Ti,runSphSpatialVaporAerosolExchangeCandidate:()=>Ei,sphSpatialGasLedgerCandidateUnionAdapterWgsl:()=>Rr,sphSpatialGasLedgerEosArenaStats:()=>Bi,sphSpatialGasLedgerEosDispatchWorkgroups:()=>ur,sphSpatialGasLedgerEosPolytopeWgsl:()=>Hr,sphSpatialGasLedgerEosWgsl:()=>Vr,sphSpatialGasLedgerProductEventAdapterWgsl:()=>zr,sphSpatialGasPressureAuthorityQueueOrderedClaim:()=>bi});const Zt=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v1`,Qt=`peercompute.ulg.sph-retained-gas-cell-eos-source.v1`,$t=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v1`,en=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v2`,tn=`peercompute.ulg.sph-retained-gas-cell-eos-source.v2`,nn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v2`,rn=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v3`,an=`peercompute.ulg.sph-retained-gas-cell-eos-source.v3`,on=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v3`,sn=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v4`,cn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v4`,ln=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v5`,un=`peercompute.ulg.sph-retained-gas-cell-eos-source.v4`,dn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v5`,fn=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v7`,pn=`peercompute.ulg.sph-retained-gas-cell-eos-source.v5`,mn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v7`,hn=`peercompute.ulg.sph-gas-pressure-authority-telemetry.v1`,gn=`peercompute.ulg.sph-gas-pressure-consumer-receipt.v1`,_n=`peercompute.ulg.sph-gas-pressure-mechanics-binding.v2`,vn=d,yn=1397178675,bn=36*Uint32Array.BYTES_PER_ELEMENT,xn=Object.freeze({INITIALIZED:1,COMPACT_READY:2,DIRECTORY_READY:4,EOS_READY:8,PRESSURE_READY:16,EMPTY:32,FAILED:2147483648}),Sn=Object.freeze({INVALID_CANDIDATE:1,CONSERVATION:2,COMPACTION_OVERFLOW:4,DIRECTORY_REJECTED:8,EOS_INVALID:16,COUNT_MISMATCH:32,GENERATION_MISMATCH:64,CAPACITY_OVERFLOW:128,FREE_VOLUME_INVALID:256,PRODUCT_HISTORY_AUTHORITY_INVALID:512}),Y=Object.freeze({MAGIC:0,VERSION:1,STATUS_FLAGS:2,ERROR_FLAGS:3,EXECUTION_GENERATION:4,COMPLETION_GENERATION:5,SOURCE_STORAGE_GENERATION:6,SOURCE_CAPACITY:7,LIVE_RESIDUAL_COUNT:8,DIRECTORY_GENERATION:9,DIRECTORY_CELL_COUNT:10,READY_PRESSURE_COUNT:11,INVALID_CANDIDATE_COUNT:12,COMPACTION_OVERFLOW_COUNT:13,DIRECTORY_ERROR_COUNT:14,EOS_ERROR_COUNT:15,SS_KEY_DISPATCH_X:16,SS_KEY_DISPATCH_Y:17,SS_KEY_DISPATCH_Z:18,SS_ASSEMBLE_DISPATCH_X:19,SS_ASSEMBLE_DISPATCH_Y:20,SS_ASSEMBLE_DISPATCH_Z:21,EOS_AGGREGATE_DISPATCH_X:22,EOS_AGGREGATE_DISPATCH_Y:23,EOS_AGGREGATE_DISPATCH_Z:24,EOS_GRADIENT_DISPATCH_X:25,EOS_GRADIENT_DISPATCH_Y:26,EOS_GRADIENT_DISPATCH_Z:27,COMPACT_STRIDE:28,ACTIVE_NODE_STRIDE:29,PRESSURE_STRIDE:30,FREE_VOLUME_READY_COUNT:31,PROJECTION_VERSION:32,CONTROL_VOLUME_GEOMETRY_SEAL:33,POLYTOPE_HIT_COUNT:34,POLYTOPE_MISS_COUNT:35}),Cn=`none`,wn=`full-spatial-gas-oracle`,Tn=`particle-xn-or-reaction-product-event-birth-position`,En=`sph-particle-and-reaction-residual-gas-ledger`,Dn=s.length,On=n.length,kn=m.length,An=16777215,jn=Uint32Array.BYTES_PER_ELEMENT,X=Float32Array.BYTES_PER_ELEMENT,Z={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},Mn={READ:globalThis.GPUMapMode?.READ??1},Nn=new WeakMap,Pn=new WeakMap,Fn=new WeakMap;function In(e,{device:t,generation:n,encoder:r,gasDirectory:i}={}){if(e==null)return null;let a=Fn.get(e);if(!a||a.device!==t||a.generation!==n||a.encoder!==r||a.gasDirectory!==i)throw TypeError(`Gas occupied volume requires the original EOS history input and encoder`);return a.validate(),a}const Ln=new WeakMap,Rn=new WeakMap,zn=new WeakMap,Bn=new WeakMap,Vn=new WeakMap,Hn=new WeakMap;function Un(e,{device:t,execution:n}={}){let r=Hn.get(e);if(!r||r.device!==t||r.execution!==n)throw TypeError(`Chain pressure requires its original EOS-issued input`);return r.validate(),r}function Wn(e,{device:t,generation:n,ambientPressurePa:r}={}){let i=ti(e),a=n?.mechanicsLevelViews;if(t!==i.device||n!==i.schroederSpatialEpochGeneration||!Array.isArray(a)||a.length<3||a.length>ve||a.length!==n.mechanicsLevelCount||i.pressureMechanicsFamily||!Number.isFinite(r)||r<0)throw $(`Multilevel pressure requires one complete original native family and common ambient pressure`);let o=Object.freeze({}),s=Object.freeze({}),c={handle:o,input:s,record:i,fields:Object.freeze(a.map(e=>e.mechanicsFieldView)),ambientPressurePa:Math.fround(r),completed:0,closed:!1,projectionEncoded:!1,projection:null};i.pressureMechanicsFamily=c,Hn.set(s,Object.freeze({device:t,execution:i.gasFreeVolumeExecution,validate:()=>{if(i.pressureMechanicsFamily!==c||c.closed||i.terminal||i.released||i.releasePromise||i.releaseAttempted||i.slot.retainedExecution!==i.execution||i.slot.ownerToken!==i.ownerToken||!R(i.generationConsumerLease,n))throw $(`Multilevel pressure family lost its original owner`)},pressureBuffer:i.slot.gasPressureCellsBuffer,controlBuffer:i.slot.controlBuffer,directoryBuffer:i.spatialGeneration.execution.directoryBuffer}));try{return c.projection=Pt(i.gasFreeVolumeExecution,s),Vn.set(o,c),o}catch(e){throw i.pressureMechanicsFamily=null,Hn.delete(s),e}}function Gn(e){let t=Vn.get(e);if(!t||t.closed||t.completed!==t.fields.length||!t.record.released)throw $(`Every native pressure consumer must submit before family completion`);return t.closed=!0,Hn.delete(t.input),!0}function Kn(e){let t=Vn.get(e);if(!t||t.closed)return!1;let n=t.record;return n.activePressureConsumerReceipt&&Ci(n.activePressureConsumerReceipt),t.closed=!0,Hn.delete(t.input),n.terminal||n.released||Ni(n.execution)}function qn(e,{device:t,encoder:n,ambientPressurePa:r}={}){let i=Bn.get(e);if(!i||i.device!==t||i.record.activePressureConsumerReceipt!==i.receipt)throw $(`Pressure projection requires the exact borrowed mechanics binding`);let a=i.record.pressureMechanicsFamily;if(!a)return!1;let o=zn.get(i.receipt);if(a.closed||o.state!==`borrowed`||o.familyIndex!==a.completed||!Object.is(Math.fround(r),a.ambientPressurePa))throw $(`Native pressure must use the original family order and ambient pressure`);if(a.projection.validate(),!a.projectionEncoded){if(a.completed!==0)throw $(`Pressure transpose must precede every native consumer`);a.projection.encode(n,i.paramsBuffer),a.projectionEncoded=!0}return o.projectionPrepared=!0,!0}const Jn=new WeakMap,Yn=new WeakSet,Xn=new WeakMap,Zn=new WeakMap;let Qn=null;const $n=()=>Qn??=import(`./sphSpatialGasCaloricAdmission-NybAVoPP.js`),er=`sph-spatial-gas-ledger-eos-v5-pressure-authority`,tr=k({producerFamily:er});function Q(e,t){let n=Error(t);return n.code=e,n}function nr(e){let t=Rn.get(e);return t?.gasCellSource===e?t:null}function rr(e){let t=e.activePressureConsumerReceipt,n=zn.get(t);n?.record===e&&n.state===`borrowed`&&(n.state=`terminal`),e.activePressureConsumerReceipt=null}function ir(e,t,{positive:n=!1}={}){let r=e;if(typeof r!=`number`||!Number.isInteger(r)||r<+!!n||r>4294967295)throw RangeError(`${t} must be an integer in [${+!!n}, 4294967295]`);return r}function ar(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n)||!(n>0))throw RangeError(`${t} must be a positive finite f32`);return n}function or(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n)||n<0)throw RangeError(`${t} must be a non-negative finite f32`);return n}function sr(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n))throw RangeError(`${t} must be a finite f32`);return n}function cr(e){let t=1;for(;t<e;)t*=2;return t}function lr(e){return Math.max(4,Math.ceil(e/4)*4)}function ur(e,t){let n=ir(t,`spatial gas rowCount`,{positive:!0}),r=Math.max(1,Math.ceil(n/64)),i=Number(e?.limits?.maxComputeWorkgroupsPerDimension??65535),a=Number.isInteger(i)&&i>0?i:65535;if(r>a){let e=RangeError(`spatial gas/EOS dispatch requires ${r} x-workgroups; device limit is ${a}`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DISPATCH_LIMIT`,e.requiredWorkgroups=r,e.maxComputeWorkgroupsPerDimension=a,e}return r}function dr(e){return((e|0)^2147483648)>>>0}function fr(e,t){let n=e.createBuffer(t);try{return w(n,e)}catch(e){try{n?.destroy?.()}catch{}throw e}}function pr(e,t){return!t||e.destroyedBuffers.has(t)?!1:(e.destroyedBuffers.add(t),t.destroy?.(),!0)}function mr(e){if(e.destroyed)return!1;e.destroyed=!0;let t=null;for(let n of[e.compactRowsBuffer,e.activeNodeBuffer,e.gasPressureCellsBuffer,e.gasMixtureMomentsBuffer,...e.caloricBuffers,e.candidateFlagsBuffer,e.candidateOffsetsBuffer,e.controlBuffer,e.paramsBuffer,...e.speciesDiagnosticBuffers])try{pr(e,n)}catch(e){t??=e}if(!e.compactionScanDestroyed&&e.compactionScan){e.compactionScanDestroyed=!0;try{e.compactionScan.destroy?.()}catch(e){t??=e}}if(t)throw t;return!0}function hr(e){if(e==null||typeof e!=`object`&&typeof e!=`function`)return null;let t;try{t=e.then}catch{return null}return typeof t==`function`?new Promise((n,r)=>{try{t.call(e,n,r)}catch(e){r(e)}}):null}function gr(e,t,n){return e.releaseAttempted=!0,e.quarantined=!0,e.terminal=!0,e.status=t,e.slot.terminal=!0,n&&e.deferredCleanupReadbackTelemetry.markUnknown(n),!1}function _r(e,t,n){let r=`ulg-sph-spatial-gas-ledger-eos-${t}-arena-${n}`,i={arenaIndex:n,label:r,capacity:t,inUse:!1,terminal:!1,destroyed:!1,executionSerial:0,ownerToken:null,releasePromise:null,retainedExecution:null,pendingFailure:null,destroyedBuffers:new Set,compactionScanDestroyed:!1,candidateFlagsBuffer:null,candidateOffsetsBuffer:null,controlBuffer:null,compactionScan:null,compactRowsBuffer:null,activeNodeBuffer:null,gasPressureCellsBuffer:null,gasMixtureMomentsBuffer:null,caloricBuffers:[],caloricRowsBuffer:null,caloricTableBuffer:null,caloricTableByteLength:0,paramsBuffer:null,speciesDiagnosticBuffers:[],speciesDiagnosticParamsBuffer:null,speciesDiagnosticRowsBuffer:null,speciesDiagnosticClosureBuffer:null},a=[],o=t=>{let n=e.createBuffer(t);return a.push(n),w(n,e)};try{return i.candidateFlagsBuffer=o({label:`${r}-candidate-flags`,size:lr(t*jn),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.candidateOffsetsBuffer=o({label:`${r}-candidate-offsets`,size:lr(t*jn),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.controlBuffer=o({label:`${r}-authority-control`,size:bn,usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.compactionScan=fe(e,{maxElementCount:t,fixedElementCount:t,retainParamsBuffer:!0,label:`${r}-candidate-scan`}),i.compactRowsBuffer=o({label:`${r}-compact-rows`,size:lr(t*vn*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.activeNodeBuffer=o({label:`${r}-active-node-adapter`,size:lr(t*16*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.gasPressureCellsBuffer=o({label:`${r}-gas-pressure-cells`,size:lr(t*12*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.gasMixtureMomentsBuffer=o({label:`${r}-gas-mixture-moments`,size:lr(t*8*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.paramsBuffer=o({label:`${r}-params`,size:256,usage:Z.UNIFORM|Z.COPY_DST}),i}catch(e){if(i.compactionScan){i.compactionScanDestroyed=!0;try{i.compactionScan.destroy?.()}catch{}}for(let e=a.length-1;e>=0;--e){let t=a[e];if(!i.destroyedBuffers.has(t)){i.destroyedBuffers.add(t);try{t.destroy?.()}catch{}}}throw i.destroyed=!0,e}}function vr(e){if(e.terminal)return!1;e.terminal=!0,Yn.add(e.device);let t=new Set,n=n=>{let r=n?.gasFreeVolumeExecution,i=n?.gasFreeVolumeRuntime;if(!r||!i||t.has(r))return!1;t.add(r);try{return At(i,r,e.device.lost).then(()=>{if(Dt(i)===0)try{Nt(i)}catch{}}).catch(()=>{}),!0}catch{return!1}};for(let t of e.slots){t.terminal=!0;let r=t.pendingFailure;r&&r.ownerToken===t.ownerToken&&(r.terminal=!0,r.status=`spatial-gas-ledger-eos-failure-device-lost`,r.releaseSourceBorrow(),r.spatialGeneration&&F(r.spatialGeneration,e.device),r.schroederSpatialEpochGeneration&&F(r.schroederSpatialEpochGeneration,e.device),n(r),t.pendingFailure=null);let i=t.retainedExecution;if(i){let t=Pn.get(i);t&&(t.terminal||(t.terminal=!0,t.status=`spatial-gas-ledger-eos-device-lost`),rr(t),t.releaseSourceBorrow(),t.spatialGeneration&&F(t.spatialGeneration,e.device),t.schroederSpatialEpochGeneration&&F(t.schroederSpatialEpochGeneration,e.device),n(t))}mr(t)}for(let t of e.gasFreeVolumeRuntimes.values())if(Dt(t)===0)try{Nt(t)}catch{}return!0}function yr(e,t){if(Yn.has(e)){let e=Error(`spatial gas ledger/EOS device is lost`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DEVICE_LOST`,e}let n=Nn.get(e),r=n?.get(t);if(r)return r;let i=[];try{for(let n=0;n<3;n+=1)i.push(_r(e,t,n));r={schema:`peercompute.ulg.sph-spatial-gas-ledger-eos-arena.v1`,status:`spatial-gas-ledger-eos-arena-ready`,device:e,deviceId:C(e),capacity:t,terminal:!1,acquireCount:0,reuseCount:0,gasFreeVolumeRuntimes:new Map,slots:i};let a=e?.lost,o=a?.then;if(typeof o==`function`&&o.call(a,()=>vr(r),()=>vr(r)),r.terminal||Yn.has(e)){let e=Error(`spatial gas ledger/EOS device was lost during arena construction`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DEVICE_LOST`,e}n||(n=new Map,Nn.set(e,n)),n.set(t,r)}catch(e){for(let e=i.length-1;e>=0;--e)try{mr(i[e])}catch{}throw e}return r}function br({runtime:e,device:t,cellCapacity:n,fineFieldCapacity:r,coarseFieldCapacity:i,nativeFieldCapacities:a=null,parentFieldCapacities:o=null,label:s}){let c=`${n}:${r}:${i}:${a?.join(`,`)??``}:${o?.join(`,`)??``}`,l=e.gasFreeVolumeRuntimes.get(c);return l||(l=Ct(t,{cellCapacity:n,fineFieldCapacity:r,coarseFieldCapacity:i,nativeFieldCapacities:a,parentFieldCapacities:o,arenaCount:3,label:s}),e.gasFreeVolumeRuntimes.set(c,l),l)}async function xr(e,t,{onBeforeBackpressureAwait:n=null}={}){let r=cr(t),i=yr(e,r),a=0;for(;;){if(i.terminal){let e=Error(`spatial gas ledger/EOS arena is terminal`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_ARENA_TERMINAL`,e}let e=i.slots.find(e=>!e.inUse&&!e.terminal&&!e.destroyed);if(e)return e.inUse=!0,e.executionSerial+=1,e.ownerToken=Object.freeze({arenaIndex:e.arenaIndex,serial:e.executionSerial}),e.releasePromise=null,i.acquireCount+=1,(a>0||e.executionSerial>1)&&(i.reuseCount+=1),{runtime:i,slot:e,capacity:r,backpressureWaited:a>0,backpressureWaitCount:a};let t=i.slots.map(e=>e.releasePromise).filter(e=>typeof e?.then==`function`);if(t.length===0){let e=Error(`spatial gas ledger/EOS arena exhausted without a scheduled final-consumer release`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_ARENA_BACKPRESSURE`,e.capacity=r,e.arenaCount=i.slots.length,e}a+=1,n?.(a),await Promise.any(t.map(e=>Promise.resolve(e).then(e=>{if(e===!0)return!0;throw Error(`spatial gas arena release was not confirmed`)})))}}function Sr(e,t){return e.slot.ownerToken!==e.ownerToken||e.slot.retainedExecution!==e.execution?!1:(e.slot.releasePromise=null,e.status=t?`spatial-gas-ledger-eos-released-after-final-consumer`:`spatial-gas-ledger-eos-release-unconfirmed`,t===!0?(rr(e),e.releaseSourceBorrow(),e.slot.retainedExecution=null,e.slot.ownerToken=null,e.slot.inUse=!1,e.released=!0,e.quarantined=!1,e.terminal=!0,!0):(e.quarantined=!0,e.terminal=!0,e.slot.terminal=!0,e.deferredCleanupReadbackTelemetry.markUnknown(`spatial-gas-final-consumer-cleanup-fence-unconfirmed`),!1))}function Cr(e){let t;try{t=e&&Object.getOwnPropertyDescriptor(e,`__ulgActiveBorrowCount`)}catch{return null}if(!t)return null;let n=()=>{try{return typeof t.get==`function`?t.get.call(e)|0:Reflect.get(e,`__ulgActiveBorrowCount`)|0}catch{return Object.hasOwn(t,`value`)?t.value|0:0}},r=n=>{try{if(typeof t.set==`function`)return t.set.call(e,n),!0;if(Object.hasOwn(t,`value`))return Reflect.set(e,`__ulgActiveBorrowCount`,n)}catch{return!1}return!1},i=Jn.get(e);if(i||(i={activeCount:0},Jn.set(e,i)),i.activeCount+=1,!r(Math.max(0,n())+1))return--i.activeCount,null;let a=!1,o=()=>a?!1:(a=!0,i.activeCount=Math.max(0,i.activeCount-1),r(Math.max(0,n()-1)),!0);return o.canRelease=()=>a===!1,o.isReleased=()=>a===!0,o.activeCount=()=>i.activeCount,o}function wr(e){let t=[],n=[...new Set(e.filter(Boolean))];for(let e of n){let n=Cr(e);if(typeof n!=`function`){for(let e of t.reverse())e();return null}t.push(n)}let r=!1,i=()=>{if(r)return!1;r=!0;let e=!0;for(let n of[...t].reverse())e=n()===!0&&e;return e};return i.canRelease=()=>r===!1&&t.every(e=>e.canRelease?.()===!0),i.isReleased=()=>r===!0&&t.every(e=>e.isReleased?.()===!0),i.activeCount=()=>t.reduce((e,t)=>e+Math.max(0,t.activeCount?.()??0),0),i}function Tr({device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,residentProductMass:r,consumerLease:i,epochIdentity:a,required:o,particleCount:s}){let c=Pe({device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,residentProductMass:r,consumerLease:i,consumerStage:`retained-spatial-gas-mixture`,required:o});if(!c)return null;let l=!1,u=()=>l?!1:(l=Fe(c.sourceFamily,c.ownerReadToken,{device:e}).released===!0,l),d=()=>{if(l||c.particleCount!==s||!Ne(c,{device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,residentProductMass:r})||Object.keys(a).some(e=>c.epochIdentity[e]!==a[e]))throw TypeError(`Gas mixture lost its exact published particle/product source epoch`)},f=()=>{if(l||!i)return!1;try{return d(),Me(c.sourceFamily,{device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,consumerLease:i}),!0}catch{return!1}};try{d()}catch(e){throw u(),e}return{validate:d,release:u,canReleaseQueueOrdered:f,acquireAerosolRead:()=>(d(),Ie({device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,consumerLease:c.ownerReadToken})),isReleased:()=>l,read:c,sphParticleUpload:t,mlsMpmParticleUpload:n,residentProductMass:r}}function Er(e,t){if(!t)return e;let n=()=>{let n=t.isReleased()||t.release(),r=e.isReleased()||e();return n&&r};return n.canRelease=()=>e.canRelease()&&t.canReleaseQueueOrdered(),n.releaseQueueOrdered=()=>n.canRelease()?n():!1,n.isReleased=()=>e.isReleased()&&t.isReleased(),n.activeCount=()=>e.activeCount()+ +!t.isReleased(),n}function Dr(e,t){if(!t)return e;let n=!1,r=()=>(n||(n=!0,t.release()),e.isReleased()||e());return r.canRelease=()=>!n&&e.canRelease(),r.releaseQueueOrdered=()=>r.canRelease()?r():!1,r.isReleased=()=>n&&e.isReleased(),r.activeCount=()=>e.activeCount()+ +!n,r}function Or(e,t,n){if(!t.caloricRowsBuffer){let n=e.createBuffer({label:`${t.label}-caloric-cells`,size:lr(t.capacity*8*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST});t.caloricBuffers.push(n),t.caloricRowsBuffer=w(n,e)}if(!t.caloricTableBuffer||t.caloricTableByteLength!==n.byteLength){let r=e.createBuffer({label:`${t.label}-caloric-materials`,size:n.byteLength,usage:Z.STORAGE|Z.COPY_DST});t.caloricBuffers.push(r);let i=w(r,e);t.caloricTableBuffer&&(pr(t,t.caloricTableBuffer),t.caloricBuffers=t.caloricBuffers.filter(e=>e!==t.caloricTableBuffer)),t.caloricTableBuffer=i,t.caloricTableByteLength=n.byteLength}e.queue.writeBuffer(t.caloricTableBuffer,0,n)}function kr(e,t,n={}){return{schema:mn,status:e,reason:t,ready:!1,selected:!1,backend:`webgpu-rejected`,failClosed:!0,normalHotLoopReadbackFree:!0,mapAsyncCount:0,hostMaterializedRowCount:0,queueCompletionFenceWaited:!1,...n}}function Ar(e=null){try{return{storageGeneration:ir(e?.storageGeneration,`epochIdentity.storageGeneration`,{positive:!0}),physicsTick:ir(e?.physicsTick,`epochIdentity.physicsTick`),physicsSubstep:ir(e?.physicsSubstep,`epochIdentity.physicsSubstep`),positionEpoch:ir(e?.positionEpoch,`epochIdentity.positionEpoch`),topologyEpoch:ir(e?.topologyEpoch,`epochIdentity.topologyEpoch`),chartEpoch:ir(e?.chartEpoch,`epochIdentity.chartEpoch`),levelEpoch:ir(e?.levelEpoch,`epochIdentity.levelEpoch`),supportEpoch:ir(e?.supportEpoch,`epochIdentity.supportEpoch`)}}catch(e){return{error:e}}}function jr(e,t){try{if(t?.ready!==!0||t?.selected!==!0)throw TypeError(`retained gas EOS requires one live selected Schroeder generation`);let n=Array.isArray(t.mechanicsLevelViews)?t.mechanicsLevelViews:[];if(n.length<1||n.length>ve)throw RangeError(`retained gas EOS supports one through ${ve} mechanics levels`);let r=n[n.length-1],i=r?.mechanicsFieldView,a=Array.from(e?.gridDims||[]),o=Array.from(i?.gridDims||[]),s=ir(e?.gridNodeCount,`spatialGasGrid.gridNodeCount`,{positive:!0}),c=ir(e?.gridShift,`spatialGasGrid.gridShift`),l=ar(e?.gridSpacingM,`spatialGasGrid.gridSpacingM`),u=Number(e?.selectedLevel);if(a.length!==3||a.some(e=>!Number.isSafeInteger(e)||e<1)||a.reduce((e,t)=>e*t,1)!==s||o.length!==3||o.some((e,t)=>e!==a[t])||i?.gridNodeCount!==s||i?.gridShift!==c||!Object.is(Math.fround(i?.gridSpacingM),l)||i?.selectedLevel!==u||r?.selectedLevel!==u)throw TypeError(`spatialGasGrid must be the exact selected mechanics occupancy grid`);return Object.freeze({selectedLevel:u,gridDims:Object.freeze(a),gridNodeCount:s,gridShift:c,gridSpacingM:l,levelCount:n.length})}catch(e){return{error:e}}}async function Mr({device:e,retainedProductEventSource:t=null,residentProductMass:n=null,productEventBuffer:r=null,productEventRowCount:i=null,productEventStrideFloats:a=null}){let o=t||n||null,s=r||o?.productEventBuffer||null,c=null;if(o&&`exactProductHistoryLayout`in o?c=(await import(`./sphMlsMpmGpuStep-ConGDtFx.js`).then(e=>e.S)).resolveResidentProductExactHistoryLayout(o,{device:e}):S({productEventBuffer:s},`Spatial gas product events`),!(o||r||i!=null||a!=null))return{present:!1,source:null,buffer:null,rowCount:0,strideFloats:kn,requiredBytes:0,liveCountDescriptor:null,liveRowCountUpperBound:0};let l=Number(i??o?.productEventRowCount),u=Number(a??o?.productEventStrideFloats??kn);if(!o||o.productEventBufferRetained!==!0)return{error:kr(`spatial-gas-ledger-eos-rejected-unretained-source`,`A retained product-event source is required`)};if(!s||s!==o.productEventBuffer)return{error:kr(`spatial-gas-ledger-eos-rejected-source-buffer`,`The exact retained product-event buffer was not provided`)};if(!Number.isInteger(l)||l<1||l>An)return{error:kr(`spatial-gas-ledger-eos-rejected-source-count`,`Product-event row count must be in [1, ${An}]`,{productEventRowCount:Number.isFinite(l)?l:null})};let d=c?.rowWords??kn;if(u!==d)return{error:kr(`spatial-gas-ledger-eos-rejected-source-stride`,`Product-event stride must be ${d} words`,{productEventStrideFloats:u})};let f=l*u*X;if(Number.isFinite(Number(s.size))&&Number(s.size)<f)return{error:kr(`spatial-gas-ledger-eos-rejected-source-byte-length`,`Product-event buffer has ${s.size} bytes; ${f} required`,{requiredProductEventByteLength:f})};if(Number.isFinite(Number(s.usage))&&(Number(s.usage)&Z.STORAGE)===0)return{error:kr(`spatial-gas-ledger-eos-rejected-source-usage`,`The retained product-event buffer is not storage-bindable`)};if(Number.isFinite(Number(e?.limits?.maxStorageBufferBindingSize))&&f>Number(e.limits.maxStorageBufferBindingSize))return{error:kr(`spatial-gas-ledger-eos-rejected-source-binding-size`,`Product-event binding requires ${f} bytes beyond maxStorageBufferBindingSize`,{requiredProductEventByteLength:f})};let p=te({buffer:s,residentProductMass:o,device:e}),m=re(o)||T(s)||o.productEventDevice||null;if(p.mismatch||m!==e)return{error:kr(m?`spatial-gas-ledger-eos-rejected-cross-device-source`:`spatial-gas-ledger-eos-rejected-unknown-source-device`,m?`The retained product-event source belongs to another WebGPU device`:`The retained product-event source has no exact WebGPU device provenance`,{sourceDeviceId:m?C(m):null,consumerDeviceId:C(e)})};let h=Te(o,e);if((o.productEventLiveCountAuthority||Ce(o))&&!h)return{error:kr(`spatial-gas-ledger-eos-rejected-torn-live-count-authority`,`The retained product-event source has a torn GPU live-count authority`)};if(h&&(!we(h,{handle:o,device:e})||h.controlBuffer!==h.buffer||h.controlPrefixByteLength!==Ee||h.expectedMagic!==1346914097||h.expectedVersion!==1||h.expectedReadyStatus!==1||h.expectedFailedStatus!==2147483648||h.expectedGeneration!==h.generation||h.expectedSeal!==h.seal||h.expectedRowCapacity!==h.rowCapacity||h.expectedRowStrideVec4*4!==h.rowStrideFloats||h.hostObserved!==!1||h.rowCapacity!==l||h.rowStrideFloats!==u||h.expectedRowCapacity!==l||h.expectedRowStrideVec4!==u/4||!Number.isInteger(h.controlOffsetBytes)||h.controlOffsetBytes<0||Number(h.controlBuffer?.size)<h.controlOffsetBytes+Ee||Number.isFinite(Number(h.controlBuffer?.usage))&&(Number(h.controlBuffer.usage)&Z.COPY_SRC)===0))return{error:kr(`spatial-gas-ledger-eos-rejected-live-count-abi`,`The GPU live-count authority does not match the retained product-event capacity and row ABI`)};if(!Object.hasOwn(o,`__ulgActiveBorrowCount`))return{error:kr(`spatial-gas-ledger-eos-rejected-source-lifecycle`,`The retained product-event source does not expose its exact consumer-borrow lifecycle`)};let g=Number(o.productEventLiveRowCountUpperBound);return{present:!0,source:o,buffer:s,rowCount:l,strideFloats:u,requiredBytes:f,liveCountDescriptor:h,liveRowCountUpperBound:h&&Number.isInteger(g)&&g>=1?Math.min(l,g):l,exactHistoryLayout:c}}function Nr({device:e,sphParticleUpload:t=null,mlsMpmParticleUpload:n=null,particleStateBuffer:r=null,particleThermoBuffer:i=null,particleCount:a=null,particleStateStrideFloats:o=null,particleThermoStrideFloats:s=null,schroederSpatialEpochGeneration:c=null,schroederLevelAssignment:l=null,deferLifecycleToCurrentPair:u=!1}){if(!(t||r||i||a!=null||o!=null||s!=null))return{present:!1,source:null,stateBuffer:null,thermoBuffer:null,particleCount:0,stateStrideFloats:Dn,thermoStrideFloats:On,stateRequiredBytes:0,thermoRequiredBytes:0};let d=t,f=r||d?.stateBuffer||null,p=i||d?.thermoBuffer||null,m=Number(a??d?.particleCount),h=Number(o??(Number.isFinite(Number(d?.stateStrideBytes))?Number(d.stateStrideBytes)/X:Dn)),g=Number(s??(Number.isFinite(Number(d?.thermoStrideBytes))?Number(d.thermoStrideBytes)/X:On)),_=(e,t,n={})=>({error:kr(e,t,n)});if(!d||d.schema!==`peercompute.ulg.sph-gpu-particle-buffer-set.v0`||d.status!==`webgpu-uploaded`||d.destroyed===!0)return _(`spatial-gas-ledger-eos-rejected-particle-source`,`An exact live SPH particle-buffer-set source is required`);if(!f||!p||f!==d.stateBuffer||p!==d.thermoBuffer)return _(`spatial-gas-ledger-eos-rejected-particle-source-buffer`,`The exact retained SPH state and thermo buffers were not provided`);if(f===p)return _(`spatial-gas-ledger-eos-rejected-particle-buffer-alias`,`Particle state and thermo buffers must be distinct exact ABI families`);if(!Number.isInteger(m)||m<1||m>An)return _(`spatial-gas-ledger-eos-rejected-particle-count`,`Particle count must be in [1, ${An}]`,{particleCount:Number.isFinite(m)?m:null});if(h!==Dn||g!==On||d.stateStrideBytes!==Dn*X||d.thermoStrideBytes!==On*X)return _(`spatial-gas-ledger-eos-rejected-particle-stride`,`Particle state/thermo strides must be ${Dn}/${On} floats`,{particleStateStrideFloats:h,particleThermoStrideFloats:g});let v=m*h*X,y=m*g*X;for(let[t,n,r,i]of[[`state`,f,v,d.stateBufferByteLength],[`thermo`,p,y,d.thermoBufferByteLength]]){let a=Number(i),o=t===`state`?h*X:g*X;if(!Number.isSafeInteger(a)||a<r||a%o!==0||Number.isFinite(Number(n.size))&&Number(n.size)<a)return _(`spatial-gas-ledger-eos-rejected-particle-byte-length`,`Particle ${t} buffer cannot expose its exact live ABI prefix from the declared allocation`,{particleBufferFamily:t,requiredParticleByteLength:r,declaredParticleByteLength:Number.isFinite(a)?a:null});if(Number.isFinite(Number(n.usage))&&(Number(n.usage)&Z.STORAGE)===0)return _(`spatial-gas-ledger-eos-rejected-particle-usage`,`Particle ${t} buffer is not storage-bindable`,{particleBufferFamily:t});if(Number.isFinite(Number(e?.limits?.maxStorageBufferBindingSize))&&r>Number(e.limits.maxStorageBufferBindingSize))return _(`spatial-gas-ledger-eos-rejected-particle-binding-size`,`Particle ${t} binding exceeds maxStorageBufferBindingSize`,{particleBufferFamily:t,requiredParticleByteLength:r});if(T(n)!==e){let r=T(n);return _(r?`spatial-gas-ledger-eos-rejected-cross-device-particle-source`:`spatial-gas-ledger-eos-rejected-unknown-particle-source-device`,r?`Particle ${t} buffer belongs to another WebGPU device`:`Particle ${t} buffer has no exact WebGPU device provenance`,{particleBufferFamily:t,sourceDeviceId:r?C(r):null,consumerDeviceId:C(e)})}}if(!N(c,{device:e,levelAssignment:l,sphParticleUpload:d,mlsMpmParticleUpload:n}))return _(`spatial-gas-ledger-eos-rejected-particle-generation`,`Particle state/thermo buffers are not the exact source of the selected spatial generation`);try{if(!u&&!b(d))return _(`spatial-gas-ledger-eos-rejected-particle-source-lifecycle`,`Particle source cannot publish the required retained borrow lifecycle`)}catch{return _(`spatial-gas-ledger-eos-rejected-particle-source-lifecycle`,`Particle source cannot publish the required retained borrow lifecycle`)}return{present:!0,source:d,stateBuffer:f,thermoBuffer:p,particleCount:m,stateStrideFloats:h,thermoStrideFloats:g,stateRequiredBytes:v,thermoRequiredBytes:y}}function Pr({rowCount:e,sourceCapacity:t,strideFloats:n,productSourcePresent:r,productCandidateCapacity:i,particleCount:a,particleStateStrideFloats:o,particleThermoStrideFloats:s,candidateCount:c,cellSizeM:l,chartId:u,level:d,executionGeneration:f,fallbackTemperatureK:p,liveCountDescriptor:m=null,requireCompleteOccupancy:h=!1}){let g=m?.expectedMagic??1346914097,_=m?.expectedVersion??1,v=m?.expectedReadyStatus??1,y=m?.expectedFailedStatus??2147483648,b=m?.expectedGeneration??1,x=m?.expectedSeal??1,S=m?.expectedRowCapacity??e,ee=m?.expectedRowStrideVec4??n/4,C=new ArrayBuffer(256),w=new DataView(C);return w.setUint32(0,g,!0),w.setUint32(4,_,!0),w.setUint32(8,v,!0),w.setUint32(12,e,!0),w.setUint32(16,S,!0),w.setUint32(20,ee,!0),w.setUint32(24,b,!0),w.setUint32(28,x,!0),w.setUint32(32,g,!0),w.setUint32(36,_,!0),w.setUint32(40,v,!0),w.setUint32(44,y,!0),w.setUint32(48,b,!0),w.setUint32(52,x,!0),w.setUint32(56,S,!0),w.setUint32(60,ee,!0),w.setUint32(64,t,!0),w.setUint32(68,n,!0),w.setUint32(72,vn,!0),w.setUint32(76,16,!0),w.setUint32(80,f,!0),w.setUint32(84,u,!0),w.setInt32(88,d,!0),w.setFloat32(92,l,!0),w.setFloat32(96,p,!0),w.setUint32(100,+!!r,!0),w.setUint32(104,i,!0),w.setUint32(108,a,!0),w.setUint32(112,o,!0),w.setUint32(116,s,!0),w.setUint32(120,c,!0),w.setUint32(124,+!!h,!0),new Uint8Array(C)}function Fr({executionGeneration:e,storageGeneration:t,sourceCapacity:n,gasControlVolumeDescriptor:r}){let i=new Uint32Array(36);return i[Y.MAGIC]=yn,i[Y.VERSION]=4,i[Y.STATUS_FLAGS]=xn.INITIALIZED,i[Y.EXECUTION_GENERATION]=e,i[Y.SOURCE_STORAGE_GENERATION]=t,i[Y.SOURCE_CAPACITY]=n,i[Y.COMPACT_STRIDE]=vn,i[Y.ACTIVE_NODE_STRIDE]=16,i[Y.PRESSURE_STRIDE]=12,i[Y.PROJECTION_VERSION]=r.version,i[Y.CONTROL_VOLUME_GEOMETRY_SEAL]=r.seal,i}function Ir({sourceCapacity:e,executionGeneration:t,generation:n,gasFreeVolume:r,gasConstantJPerMolK:i,cellSizeM:a,fallbackTemperatureK:o,ambientPressurePa:s=0,chartId:c,level:l,gasControlVolumeDescriptor:u}){let d=n.execution,f=d.layout,p=new ArrayBuffer(256),m=new DataView(p);return m.setUint32(0,e,!0),m.setUint32(4,vn,!0),m.setUint32(8,12,!0),m.setUint32(12,d.generationId,!0),m.setUint32(16,f.wordLength,!0),m.setUint32(20,f.cellCapacity,!0),m.setUint32(24,f.cellKeysOffsetWords,!0),m.setUint32(28,f.cellOffsetsOffsetWords,!0),m.setUint32(32,f.cellMembersOffsetWords,!0),m.setUint32(36,f.particleToCellOffsetWords,!0),m.setUint32(40,c,!0),m.setUint32(44,dr(l),!0),m.setFloat32(48,i,!0),m.setFloat32(52,a,!0),m.setFloat32(56,o,!0),m.setUint32(60,t,!0),m.setUint32(64,r.gasFreeVolumeGeneration,!0),m.setUint32(68,r.sourceGeneration,!0),m.setUint32(72,r.directoryGeneration,!0),m.setUint32(76,r.storageGeneration,!0),m.setUint32(80,r.gasFreeVolumeCellCapacity,!0),m.setUint32(84,r.gasFreeVolumeRowStrideFloats,!0),u.boundsWords.forEach((e,t)=>{m.setUint32(88+t*4,e,!0)}),m.setUint32(136,u.version,!0),m.setUint32(140,u.seal,!0),m.setInt32(144,u.gridShift,!0),u.gridDims.forEach((e,t)=>{m.setUint32(148+t*4,e,!0)}),m.setUint32(160,u.gridNodeCount,!0),r.aerosol&&(m.setUint32(164,1,!0),m.setUint32(168,r.aerosol.familyId,!0),m.setUint32(172,r.aerosol.generation,!0),m.setUint32(176,r.aerosol.capacity,!0),m.setUint32(180,r.aerosol.version,!0)),m.setFloat32(184,Number.isFinite(s)&&s>0?s:0,!0),new Uint8Array(p)}function Lr({exactHistory:e=!1}={}){return`
struct SpatialGasAdapterParams {
  product_history_magic: u32,
  product_history_version: u32,
  product_history_status: u32,
  source_row_count: u32,
  product_history_row_capacity: u32,
  product_history_row_stride_vec4: u32,
  product_history_generation: u32,
  product_history_seal: u32,
  expected_product_history_magic: u32,
  expected_product_history_version: u32,
  expected_product_history_ready_status: u32,
  expected_product_history_failed_status: u32,
  expected_product_history_generation: u32,
  expected_product_history_seal: u32,
  expected_product_history_row_capacity: u32,
  expected_product_history_row_stride_vec4: u32,
  source_capacity: u32,
  product_event_stride: u32,
  compact_stride: u32,
  active_node_stride: u32,
  execution_generation: u32,
  chart_id: u32,
  level: i32,
  cell_size_m: f32,
  fallback_temperature_k: f32,
  product_source_present: u32,
  product_candidate_capacity: u32,
  particle_count: u32,
  particle_state_stride: u32,
  particle_thermo_stride: u32,
  candidate_count: u32,
  require_complete_occupancy: u32,
};

@group(0) @binding(0) var<storage, read> product_events: array<f32>;
@group(0) @binding(1) var<storage, read_write> candidate_flags: array<u32>;
@group(0) @binding(2) var<storage, read> candidate_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> compact_rows: array<f32>;
@group(0) @binding(4) var<storage, read_write> active_nodes: array<f32>;
@group(0) @binding(5) var<storage, read_write> authority: array<atomic<u32>>;
@group(0) @binding(6) var<uniform> params: SpatialGasAdapterParams;
@group(0) @binding(7) var<storage, read> particle_state: array<f32>;
@group(0) @binding(8) var<storage, read> particle_thermo: array<f32>;

${e?`@group(0) @binding(9) var<storage, read> exact_history_validation: array<u32>;
`:``}const CONTROL_MAGIC: u32 = 0x53474133u;
const CONTROL_VERSION: u32 = 4u;
const STATUS_INITIALIZED: u32 = 1u;
const STATUS_COMPACT_READY: u32 = 2u;
const STATUS_EMPTY: u32 = 32u;
const STATUS_FAILED: u32 = 0x80000000u;
const ERROR_INVALID_CANDIDATE: u32 = 1u;
const ERROR_CONSERVATION: u32 = 2u;
const ERROR_COMPACTION_OVERFLOW: u32 = 4u;
const ERROR_PRODUCT_HISTORY_AUTHORITY_INVALID: u32 = 512u;
const AVOGADRO_ENTITIES_PER_MOL: f32 = 6.02214076e23;
const PARTICLE_PHASE_GAS: f32 = 3.0;
const PARTICLE_PHASE_FRACTION_TOLERANCE: f32 = 1.0e-5;

fn finite_f32(value: f32) -> bool {
  return (bitcast<u32>(value) & 0x7f800000u) != 0x7f800000u;
}

fn product_history_authority_ready() -> bool {
${e?`  if (exact_history_validation[0u] != 0u || exact_history_validation[1u] != 0x48503247u) { return false; }
`:``}  return params.product_source_present == 0u || (
    params.product_history_magic
      == params.expected_product_history_magic
    && params.product_history_version
      == params.expected_product_history_version
    && params.product_history_status
      == params.expected_product_history_ready_status
    && (
      params.product_history_status
      & params.expected_product_history_failed_status
    ) == 0u
    && params.source_row_count <= params.product_history_row_capacity
    && params.product_history_row_capacity
      == params.expected_product_history_row_capacity
    && params.product_history_row_stride_vec4
      == params.expected_product_history_row_stride_vec4
    && params.product_history_generation
      == params.expected_product_history_generation
    && params.product_history_seal == params.expected_product_history_seal
  );
}

fn zero_publication_outputs() {
  atomicStore(&authority[5u], 0u);
  atomicStore(&authority[8u], 0u);
  atomicStore(&authority[9u], 0u);
  atomicStore(&authority[10u], 0u);
  atomicStore(&authority[11u], 0u);
  for (var word = 16u; word < 28u; word = word + 1u) {
    atomicStore(&authority[word], 0u);
  }
  atomicStore(&authority[31u], 0u);
}

@compute @workgroup_size(64)
fn classify_gas_candidates(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let candidate_index = global_id.x;
  if (candidate_index >= params.source_capacity) {
    return;
  }
  candidate_flags[candidate_index] = 0u;
  if (!product_history_authority_ready()) {
    atomicOr(
      &authority[3u],
      ERROR_PRODUCT_HISTORY_AUTHORITY_INVALID
    );
    return;
  }
  if (candidate_index >= params.candidate_count) { return; }
  if (candidate_index >= params.product_candidate_capacity) {
    let particle_index = candidate_index - params.product_candidate_capacity;
    if (particle_index >= params.particle_count) { return; }
    let state = particle_index * params.particle_state_stride;
    let thermo = particle_index * params.particle_thermo_stride;
    let mass = particle_state[state + 3u];
    // A fixed-capacity row may retain its former phase after its inventory is
    // consumed. Exactly zero mass owns no gas moles or volume, so it is inert
    // regardless of historical status. Negative/non-finite masses still
    // reach the gas-indication validation below and fail closed.
    if (finite_f32(mass) && mass == 0.0) { return; }
    let phase = particle_thermo[thermo + 1u];
    let solid_fraction = particle_thermo[thermo + 4u];
    let liquid_fraction = particle_thermo[thermo + 5u];
    let gas_fraction = particle_thermo[thermo + 6u];
    let plasma_fraction = particle_thermo[thermo + 7u];
    let status = particle_thermo[thermo + 10u];
    let gas_phase_declared = finite_f32(phase)
      && phase > PARTICLE_PHASE_GAS - 0.5
      && phase < PARTICLE_PHASE_GAS + 0.5;
    let one_hot_gas_fraction_declared = finite_f32(solid_fraction)
      && abs(solid_fraction) <= PARTICLE_PHASE_FRACTION_TOLERANCE
      && finite_f32(liquid_fraction)
      && abs(liquid_fraction) <= PARTICLE_PHASE_FRACTION_TOLERANCE
      && finite_f32(gas_fraction)
      && abs(gas_fraction - 1.0) <= PARTICLE_PHASE_FRACTION_TOLERANCE
      && finite_f32(plasma_fraction)
      && abs(plasma_fraction) <= PARTICLE_PHASE_FRACTION_TOLERANCE;
    if (!gas_phase_declared && !one_hot_gas_fraction_declared) { return; }
    let position = vec3<f32>(
      particle_state[state + 0u],
      particle_state[state + 1u],
      particle_state[state + 2u]
    );
    let material_id = particle_thermo[thermo + 0u];
    let temperature = particle_thermo[thermo + 2u];
    let rest_density = particle_thermo[thermo + 3u];
    let represented_entities = particle_thermo[thermo + 9u];
    let active_status = finite_f32(status) && status > 0.5 && status < 3.5;
    let pure_gas = gas_phase_declared
      && finite_f32(solid_fraction)
      && abs(solid_fraction) <= PARTICLE_PHASE_FRACTION_TOLERANCE
      && finite_f32(liquid_fraction)
      && liquid_fraction >= -PARTICLE_PHASE_FRACTION_TOLERANCE
      && finite_f32(gas_fraction)
      && gas_fraction > PARTICLE_PHASE_FRACTION_TOLERANCE
      && abs(liquid_fraction + gas_fraction - 1.0) <= PARTICLE_PHASE_FRACTION_TOLERANCE
      && finite_f32(plasma_fraction)
      && abs(plasma_fraction) <= PARTICLE_PHASE_FRACTION_TOLERANCE;
    let particle_valid = pure_gas && active_status
      && all(vec3<bool>(
        finite_f32(position.x),
        finite_f32(position.y),
        finite_f32(position.z)
      ))
      && finite_f32(mass) && mass > 0.0
      && finite_f32(material_id) && material_id > 0.0
      && finite_f32(temperature) && temperature > 0.0
      && finite_f32(rest_density) && rest_density > 0.0
      && finite_f32(represented_entities) && represented_entities > 0.0;
    if (!particle_valid) {
      atomicOr(&authority[3u], ERROR_INVALID_CANDIDATE);
      atomicAdd(&authority[12u], 1u);
      return;
    }
    candidate_flags[candidate_index] = 1u;
    return;
  }
  let row_index = candidate_index;
  if (params.product_source_present == 0u) { return; }
  if (row_index >= params.source_row_count) { return; }
  let source = row_index * params.product_event_stride;
  let routing = product_events[source + 10u];
  let source_status = product_events[source + 18u];
  let gas_routed_ready = finite_f32(routing)
    && routing > 0.5 && routing < 1.5
    && finite_f32(source_status) && source_status > 0.5;
  if (!gas_routed_ready) {
    // Current-stage free volume includes carrier V0*J and retained parcels,
    // but not independent unplaced condensed products. Reject that domain;
    // silently omitting its occupied volume would overstate the gas space.
    if (${e?`params.require_complete_occupancy != 0u && !(routing == 0.0 && source_status == 1.0 && (product_events[source + 11u] == 1.0 || product_events[source + 11u] == 2.0))`:`params.require_complete_occupancy != 0u`}) {
      let residual_mass = product_events[source + 13u];
      if (!finite_f32(residual_mass) || residual_mass != 0.0) {
        atomicOr(&authority[3u], ERROR_INVALID_CANDIDATE);
        atomicAdd(&authority[12u], 1u);
      }
    }
    return;
  }

  let total_mass = product_events[source + 3u];
  let total_moles = product_events[source + 9u];
  let placed_mass = product_events[source + 12u];
  let unplaced_mass = product_events[source + 13u];
  let density = product_events[source + 17u];
  let scalars_valid = finite_f32(total_mass) && total_mass >= 0.0
    && finite_f32(total_moles) && total_moles >= 0.0
    && finite_f32(placed_mass) && placed_mass >= 0.0
    && finite_f32(unplaced_mass) && unplaced_mass >= 0.0
    && finite_f32(density) && density > 0.0;
  if (!scalars_valid) {
    atomicOr(&authority[3u], ERROR_INVALID_CANDIDATE);
    atomicAdd(&authority[12u], 1u);
    return;
  }
  let partition_mass = placed_mass + unplaced_mass;
  let conservation_tolerance = max(1.0e-7, max(total_mass, partition_mass) * 1.0e-4);
  if (
    !finite_f32(partition_mass)
    || !finite_f32(conservation_tolerance)
    || abs(total_mass - partition_mass) > conservation_tolerance
  ) {
    atomicOr(&authority[3u], ERROR_CONSERVATION);
    atomicAdd(&authority[12u], 1u);
    return;
  }
  if (unplaced_mass == 0.0) { return; }

  let position = vec3<f32>(
    product_events[source + 0u],
    product_events[source + 1u],
    product_events[source + 2u]
  );
  let material_id = product_events[source + 4u];
  let product_term = product_events[source + 5u];
  let residual_fraction = ${e?`select(-1.0, 1.0, unplaced_mass == total_mass)`:`unplaced_mass / total_mass`};
  let residual_moles = total_moles * residual_fraction;
  let residual_volume = ${e?`product_events[source + 23u]`:`unplaced_mass / density`};
  let candidate_valid = total_mass > 0.0 && total_moles > 0.0
    && all(vec3<bool>(
      finite_f32(position.x),
      finite_f32(position.y),
      finite_f32(position.z)
    ))
    && finite_f32(material_id) && material_id > 0.0
    && finite_f32(product_term) && product_term >= 0.0
    && finite_f32(residual_fraction) && residual_fraction > 0.0
    && residual_fraction <= 1.0001
    && finite_f32(residual_moles) && residual_moles > 0.0
    && finite_f32(residual_volume) && residual_volume > 0.0;
  if (!candidate_valid) {
    atomicOr(&authority[3u], ERROR_INVALID_CANDIDATE);
    atomicAdd(&authority[12u], 1u);
    return;
  }
  candidate_flags[candidate_index] = 1u;
}

@compute @workgroup_size(1)
fn finalize_compaction() {
  if (!product_history_authority_ready()) {
    atomicOr(
      &authority[3u],
      ERROR_PRODUCT_HISTORY_AUTHORITY_INVALID
    );
  }
  if (
    atomicLoad(&authority[0u]) != CONTROL_MAGIC
    || atomicLoad(&authority[1u]) != CONTROL_VERSION
    || atomicLoad(&authority[4u]) != params.execution_generation
    || atomicLoad(&authority[7u]) != params.source_capacity
  ) {
    atomicOr(&authority[3u], ERROR_INVALID_CANDIDATE);
  }
  if (
    params.product_source_present != 0u
    && params.source_row_count > params.product_candidate_capacity
  ) {
    atomicOr(&authority[3u], ERROR_COMPACTION_OVERFLOW);
    atomicStore(
      &authority[13u],
      params.source_row_count - params.product_candidate_capacity
    );
  }
  if (
    params.candidate_count > params.source_capacity
    || params.product_candidate_capacity + params.particle_count
      != params.candidate_count
  ) {
    atomicOr(&authority[3u], ERROR_COMPACTION_OVERFLOW);
    atomicStore(
      &authority[13u],
      max(1u, params.candidate_count - min(
        params.candidate_count,
        params.source_capacity
      ))
    );
  }
  var live_count = 0u;
  if (params.source_capacity > 0u) {
    let last = params.source_capacity - 1u;
    live_count = candidate_offsets[last] + candidate_flags[last];
  }
  if (live_count > params.source_capacity) {
    atomicOr(&authority[3u], ERROR_COMPACTION_OVERFLOW);
    atomicStore(&authority[13u], live_count - params.source_capacity);
  }
  let errors = atomicLoad(&authority[3u]);
  if (errors != 0u) {
    zero_publication_outputs();
    atomicStore(&authority[2u], STATUS_INITIALIZED | STATUS_FAILED);
    return;
  }
  var status = STATUS_INITIALIZED | STATUS_COMPACT_READY;
  if (live_count == 0u) { status = status | STATUS_EMPTY; }
  atomicStore(&authority[2u], status);
  atomicStore(&authority[8u], live_count);
  let dispatch_x = (live_count + 63u) / 64u;
  atomicStore(&authority[16u], dispatch_x);
  atomicStore(&authority[17u], select(1u, 0u, dispatch_x == 0u));
  atomicStore(&authority[18u], select(1u, 0u, dispatch_x == 0u));
  atomicStore(&authority[19u], dispatch_x);
  atomicStore(&authority[20u], select(1u, 0u, dispatch_x == 0u));
  atomicStore(&authority[21u], select(1u, 0u, dispatch_x == 0u));
}

@compute @workgroup_size(64)
fn scatter_compact_rows(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let source_index = global_id.x;
  if (
    source_index >= params.source_capacity
    || candidate_flags[source_index] == 0u
    || atomicLoad(&authority[3u]) != 0u
    || (atomicLoad(&authority[2u]) & STATUS_COMPACT_READY) == 0u
  ) { return; }
  let output_index = candidate_offsets[source_index];
  let live_count = atomicLoad(&authority[8u]);
  if (output_index >= live_count || output_index >= params.source_capacity) {
    atomicOr(&authority[3u], ERROR_COMPACTION_OVERFLOW);
    atomicAdd(&authority[13u], 1u);
    atomicOr(&authority[2u], STATUS_FAILED);
    atomicStore(&authority[8u], 0u);
    return;
  }
  let compact = output_index * params.compact_stride;
  let active_base = output_index * params.active_node_stride;
  for (var word = 0u; word < params.active_node_stride; word = word + 1u) {
    active_nodes[active_base + word] = 0.0;
  }
  for (var word = 0u; word < params.compact_stride; word = word + 1u) {
    compact_rows[compact + word] = 0.0;
  }

  var position = vec3<f32>(0.0);
  var material_id = 0.0;
  var mass_kg = 0.0;
  var moles = 0.0;
  var temperature_k = params.fallback_temperature_k;
  var support_volume_m3 = 0.0;
  var source_discriminant = -1.0;
  var source_row_index = 0.0;
  var routing = 1.0;
  var source_specific_u = 0.0;
  var source_temperature_k = 0.0;
  var source_phase_id = 0.0;
  if (source_index < params.product_candidate_capacity) {
    let source = source_index * params.product_event_stride;
    let total_mass = product_events[source + 3u];
    let unplaced_mass = product_events[source + 13u];
    let residual_fraction = ${e?`select(-1.0, 1.0, unplaced_mass == total_mass)`:`clamp(unplaced_mass / total_mass, 0.0, 1.0)`};
    let residual_moles = product_events[source + 9u] * residual_fraction;
    let residual_volume = ${e?`product_events[source + 23u]`:`unplaced_mass / product_events[source + 17u]`};
    if (
      !finite_f32(residual_fraction) || !(residual_fraction > 0.0)
      || !finite_f32(residual_moles) || !(residual_moles > 0.0)
      || !finite_f32(residual_volume) || !(residual_volume > 0.0)
    ) {
      atomicOr(&authority[3u], ERROR_INVALID_CANDIDATE);
      atomicAdd(&authority[12u], 1u);
      atomicOr(&authority[2u], STATUS_FAILED);
      atomicStore(&authority[8u], 0u);
      return;
    }
    let source_temperature = product_events[source + 16u];
    position = vec3<f32>(
      product_events[source + 0u],
      product_events[source + 1u],
      product_events[source + 2u]
    );
    material_id = product_events[source + 4u];
    mass_kg = unplaced_mass;
    moles = residual_moles;
    temperature_k = select(
      params.fallback_temperature_k,
      source_temperature,
      finite_f32(source_temperature) && source_temperature > 0.0
    );
    support_volume_m3 = residual_volume;
    source_discriminant = product_events[source + 5u];
    source_row_index = f32(source_index);
    routing = product_events[source + 10u];
    source_specific_u = product_events[source + 19u];
    source_temperature_k = source_temperature;
    source_phase_id = product_events[source + 11u];
  } else {
    let particle_index = source_index - params.product_candidate_capacity;
    let state = particle_index * params.particle_state_stride;
    let thermo = particle_index * params.particle_thermo_stride;
    position = vec3<f32>(
      particle_state[state + 0u],
      particle_state[state + 1u],
      particle_state[state + 2u]
    );
    let vapor_fraction = clamp(particle_thermo[thermo + 6u], 0.0, 1.0);
    material_id = particle_thermo[thermo + 0u];
    mass_kg = particle_state[state + 3u] * vapor_fraction;
    moles = (particle_thermo[thermo + 9u] * vapor_fraction) / AVOGADRO_ENTITIES_PER_MOL;
    temperature_k = particle_thermo[thermo + 2u];
    support_volume_m3 = mass_kg / particle_thermo[thermo + 3u];
    source_discriminant = -1.0;
    source_row_index = f32(particle_index);
    routing = 1.0;
    source_specific_u = particle_state[state + 7u];
    source_temperature_k = temperature_k;
    source_phase_id = particle_thermo[thermo + 1u];
    if (
      !finite_f32(moles) || !(moles > 0.0)
      || !finite_f32(support_volume_m3) || !(support_volume_m3 > 0.0)
    ) {
      atomicOr(&authority[3u], ERROR_INVALID_CANDIDATE);
      atomicAdd(&authority[12u], 1u);
      atomicOr(&authority[2u], STATUS_FAILED);
      atomicStore(&authority[8u], 0u);
      return;
    }
  }
  compact_rows[compact + 0u] = position.x;
  compact_rows[compact + 1u] = position.y;
  compact_rows[compact + 2u] = position.z;
  compact_rows[compact + 3u] = material_id;
  compact_rows[compact + 4u] = mass_kg;
  compact_rows[compact + 5u] = moles;
  compact_rows[compact + 6u] = temperature_k;
  compact_rows[compact + 7u] = support_volume_m3;
  compact_rows[compact + 8u] = source_discriminant;
  compact_rows[compact + 9u] = source_row_index;
  compact_rows[compact + 10u] = 1.0;
  compact_rows[compact + 11u] = routing;
  compact_rows[compact + 12u] = source_specific_u;
  compact_rows[compact + 13u] = source_temperature_k;
  compact_rows[compact + 14u] = source_phase_id;

  active_nodes[active_base + 0u] = f32(params.level);
  active_nodes[active_base + 8u] = params.cell_size_m;
  active_nodes[active_base + 10u] = f32(output_index);
  active_nodes[active_base + 11u] = 1.0;
  active_nodes[active_base + 12u] = position.x;
  active_nodes[active_base + 13u] = position.y;
  active_nodes[active_base + 14u] = position.z;
  active_nodes[active_base + 15u] = f32(params.chart_id);
}
`}const Rr=Lr({exactHistory:!1}),zr=Rr;function Br(e=null,t=!1){return`
${p}
${t?u:``}

struct SpatialGasEosParams {
  source_capacity: u32,
  compact_stride: u32,
  pressure_stride: u32,
  directory_generation_id: u32,
  directory_capacity_words: u32,
  cell_capacity: u32,
  cell_keys_offset_words: u32,
  cell_offsets_offset_words: u32,
  cell_members_offset_words: u32,
  particle_to_cell_offset_words: u32,
  chart_id: u32,
  level_order_key: u32,
  gas_constant_j_per_mol_k: f32,
  cell_size_m: f32,
  fallback_temperature_k: f32,
  execution_generation: u32,
  free_volume_generation: u32,
  free_volume_source_generation: u32,
  free_volume_directory_generation: u32,
  free_volume_storage_generation: u32,
  free_volume_cell_capacity: u32,
  free_volume_row_words: u32,
  lower_cell_x: i32,
  lower_fraction_x: f32,
  upper_cell_x: i32,
  upper_fraction_x: f32,
  lower_cell_y: i32,
  lower_fraction_y: f32,
  upper_cell_y: i32,
  upper_fraction_y: f32,
  lower_cell_z: i32,
  lower_fraction_z: f32,
  upper_cell_z: i32,
  upper_fraction_z: f32,
  projection_version: u32,
  geometry_seal: u32,
  grid_shift: i32,
  grid_nx: u32,
  grid_ny: u32,
  grid_nz: u32,
  grid_node_count: u32,
  aerosol_enabled: u32,
  aerosol_family_id: u32,
  aerosol_generation: u32,
  aerosol_capacity: u32,
  aerosol_version: u32,
  ambient_pressure_pa: f32,
};

@group(0) @binding(0) var<storage, read> compact_rows: array<f32>;
@group(0) @binding(1) var<storage, read> directory: array<u32>;
@group(0) @binding(2) var<storage, read_write> pressure_cells: array<f32>;
@group(0) @binding(3) var<uniform> params: SpatialGasEosParams;
@group(0) @binding(4) var<storage, read_write> authority: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read> gas_free_volume: array<u32>;
@group(0) @binding(6) var<storage, read> gas_free_volume_control: array<u32>;


@group(0) @binding(11) var<storage, read_write> gas_mixture_moments: array<f32>;
struct GasMixtureMoments {
  mass_kg: f32,
  internal_energy_j: f32,
  moles: f32,
  mole_temperature_k: f32,
  min_temperature_k: f32,
  max_temperature_k: f32,
  member_count: u32,
  errors: u32,
};
fn gas_mixture_empty() -> GasMixtureMoments {
  return GasMixtureMoments(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0u, 0u);
}
fn gas_mixture_add(acc: GasMixtureMoments, row: u32) -> GasMixtureMoments {
  var next = acc;
  let material = compact_rows[row + 3u];
  let mass = compact_rows[row + 4u];
  let moles = compact_rows[row + 5u];
  let u = compact_rows[row + 12u];
  let temperature = compact_rows[row + 13u];
  if (params.compact_stride != 16u || !finite_f32(material)
    || !(material >= 1.0 && material <= 16777215.0) || floor(material) != material
    || !finite_f32(mass) || !(mass > 0.0)
    || !finite_f32(moles) || !(moles > 0.0)
    || !finite_f32(u) || !finite_f32(temperature) || !(temperature > 0.0)
    || compact_rows[row + 14u] != 3.0 || compact_rows[row + 15u] != 0.0) {
    next.errors = next.errors | 2u;
    return next;
  }
  // Residual-event mass is already unplaced mass, never total event mass.
  // Source U can be signed: neither clamp it nor add another latent credit.
  let energy = mass * u;
  let nT = moles * temperature;
  next.mass_kg = acc.mass_kg + mass;
  next.internal_energy_j = acc.internal_energy_j + energy;
  next.moles = acc.moles + moles;
  next.mole_temperature_k = acc.mole_temperature_k + nT;
  next.min_temperature_k = select(min(acc.min_temperature_k, temperature),
    temperature, acc.member_count == 0u);
  next.max_temperature_k = max(acc.max_temperature_k, temperature);
  next.member_count = acc.member_count + 1u;
  if (!finite_f32(energy) || !finite_f32(nT) || !finite_f32(next.mass_kg)
    || !finite_f32(next.internal_energy_j) || !finite_f32(next.moles)
    || !finite_f32(next.mole_temperature_k)) {
    next.errors = next.errors | 4u;
  }
  return next;
}
fn gas_mixture_write(cell_index: u32, acc: GasMixtureMoments) {
  let row = cell_index * 8u;
  // Clear failed cells, including when an arena is reused. The status, not
  // zero mass/energy, is the meaning of a rejected inventory observation.
  for (var i = 0u; i < 8u; i = i + 1u) { gas_mixture_moments[row + i] = 0.0; }
  if (acc.errors != 0u || acc.member_count == 0u) {
    gas_mixture_moments[row + 7u] = f32(acc.errors | 2u);
    return;
  }
  gas_mixture_moments[row] = acc.mass_kg;
  gas_mixture_moments[row + 1u] = acc.internal_energy_j;
  gas_mixture_moments[row + 2u] = acc.moles;
  gas_mixture_moments[row + 3u] = acc.mole_temperature_k;
  gas_mixture_moments[row + 4u] = acc.min_temperature_k;
  gas_mixture_moments[row + 5u] = acc.max_temperature_k;
  gas_mixture_moments[row + 6u] = f32(acc.member_count);
  gas_mixture_moments[row + 7u] = 1.0;
}

${e?.sphSpatialGasCaloricAdmissionWgsl??``}
${t?`@group(0) @binding(10) var<storage, read> polytope_atlas: array<f32>;`:``}

const SPATIAL_MAGIC: u32 = 0x53534531u;
const SPATIAL_VERSION: u32 = 1u;
const SPATIAL_STATUS_READY: u32 = 1u;
const SPATIAL_STATUS_ADMITTED: u32 = 2u;
const SPATIAL_STATUS_REJECT_MASK: u32 = 28u;
const SPATIAL_SORT_LEXICOGRAPHIC: u32 = 2u;
const SPATIAL_ACTIVE_NODE_ADAPTER: u32 = 1u;
const CONTROL_MAGIC: u32 = 0x53474133u;
const CONTROL_VERSION: u32 = 4u;
const CONTROL_STATUS_INITIALIZED: u32 = 1u;
const CONTROL_STATUS_COMPACT_READY: u32 = 2u;
const CONTROL_STATUS_DIRECTORY_READY: u32 = 4u;
const CONTROL_STATUS_EOS_READY: u32 = 8u;
const CONTROL_STATUS_PRESSURE_READY: u32 = 16u;
const CONTROL_STATUS_EMPTY: u32 = 32u;
const CONTROL_STATUS_FAILED: u32 = 0x80000000u;
const CONTROL_ERROR_DIRECTORY_REJECTED: u32 = 8u;
const CONTROL_ERROR_EOS_INVALID: u32 = 16u;
const CONTROL_ERROR_COUNT_MISMATCH: u32 = 32u;
const CONTROL_ERROR_GENERATION_MISMATCH: u32 = 64u;
const CONTROL_ERROR_FREE_VOLUME_INVALID: u32 = 256u;
const FREE_VOLUME_ROW_STRIDE: u32 = 4u;
const FREE_VOLUME_STATUS_READY: u32 = 1u;
const FREE_VOLUME_STATUS_ADMITTED: u32 = 2u;
const FREE_VOLUME_STATUS_FAIL_CLOSED: u32 = 4u;
const FREE_VOLUME_MAGIC: u32 = 0x53474631u;
const FREE_VOLUME_VERSION: u32 = 3u;

fn finite_f32(value: f32) -> bool {
  return (bitcast<u32>(value) & 0x7f800000u) != 0x7f800000u;
}

fn control_volume_projection_ready() -> bool {
  let bounds = array<u32, 12>(
    bitcast<u32>(params.lower_cell_x), bitcast<u32>(params.lower_fraction_x),
    bitcast<u32>(params.upper_cell_x), bitcast<u32>(params.upper_fraction_x),
    bitcast<u32>(params.lower_cell_y), bitcast<u32>(params.lower_fraction_y),
    bitcast<u32>(params.upper_cell_y), bitcast<u32>(params.upper_fraction_y),
    bitcast<u32>(params.lower_cell_z), bitcast<u32>(params.lower_fraction_z),
    bitcast<u32>(params.upper_cell_z), bitcast<u32>(params.upper_fraction_z)
  );
  return params.projection_version == 1u
    && atomicLoad(&authority[32u]) == params.projection_version
    && atomicLoad(&authority[33u]) == params.geometry_seal
    && qcv_descriptor_seal(
      params.projection_version,
      params.cell_size_m,
      vec3<i32>(-params.grid_shift),
      vec3<u32>(params.grid_nx, params.grid_ny, params.grid_nz),
      params.grid_node_count,
      params.chart_id,
      bitcast<i32>(params.level_order_key ^ 0x80000000u),
      bounds
    ) == params.geometry_seal;
}

fn authority_identity_ready() -> bool {
  let control_status = atomicLoad(&authority[2u]);
  return atomicLoad(&authority[0u]) == CONTROL_MAGIC
    && atomicLoad(&authority[1u]) == CONTROL_VERSION
    && atomicLoad(&authority[4u]) == params.execution_generation
    && atomicLoad(&authority[7u]) == params.source_capacity
    && atomicLoad(&authority[8u]) <= params.source_capacity
    && atomicLoad(&authority[28u]) == params.compact_stride
    && atomicLoad(&authority[30u]) == params.pressure_stride
    && control_volume_projection_ready()
    && (control_status & (
      CONTROL_STATUS_INITIALIZED | CONTROL_STATUS_COMPACT_READY
    )) == (CONTROL_STATUS_INITIALIZED | CONTROL_STATUS_COMPACT_READY)
    && (control_status & CONTROL_STATUS_FAILED) == 0u;
}

fn directory_contract_ready() -> bool {
  let status = directory[2u];
  let live_count = atomicLoad(&authority[8u]);
  return authority_identity_ready()
    && directory[0u] == SPATIAL_MAGIC
    && directory[1u] == SPATIAL_VERSION
    && (status & (SPATIAL_STATUS_READY | SPATIAL_STATUS_ADMITTED))
      == (SPATIAL_STATUS_READY | SPATIAL_STATUS_ADMITTED)
    && (status & SPATIAL_STATUS_REJECT_MASK) == 0u
    && directory[3u] == params.directory_generation_id
    && directory[8u] == atomicLoad(&authority[6u])
    && directory[16u] == live_count
    && directory[17u] == params.source_capacity
    && directory[18u] <= live_count
    && directory[19u] == params.cell_capacity
    && directory[22u] == params.directory_capacity_words
    && directory[23u] == 0u
    && directory[24u] == 0u
    && directory[25u] == 5u
    && directory[26u] == 5u
    && directory[27u] == SPATIAL_SORT_LEXICOGRAPHIC
    && directory[28u] == 48u
    && directory[29u] == params.cell_keys_offset_words
    && directory[30u] == params.cell_offsets_offset_words
    && directory[31u] == params.cell_members_offset_words
    && directory[32u] == params.particle_to_cell_offset_words
    && directory[33u] == directory[35u]
    && directory[35u] != 0u
    && directory[36u] == params.directory_generation_id
    && directory[37u] == live_count
    && directory[38u] == directory[18u]
    && directory[39u] == 1u
    && directory[40u] == 0u
    && directory[41u] == 1u
    && directory[42u] == atomicLoad(&authority[22u])
    && directory[43u] == atomicLoad(&authority[23u])
    && directory[44u] == atomicLoad(&authority[24u])
    && directory[42u] == atomicLoad(&authority[25u])
    && directory[43u] == atomicLoad(&authority[26u])
    && directory[44u] == atomicLoad(&authority[27u])
    && directory[46u] == SPATIAL_ACTIVE_NODE_ADAPTER;
}

fn directory_ready() -> bool {
  return directory_contract_ready() && atomicLoad(&authority[3u]) == 0u;
}

fn free_volume_contract_ready() -> bool {
  let status = gas_free_volume_control[2u];
  // Absence is part of the exact source contract too: an enabled volume
  // header cannot be consumed by an EOS call which omitted that reservoir.
  let aerosol_matches = gas_free_volume_control[35u] == params.aerosol_enabled
    && gas_free_volume_control[36u] == params.aerosol_family_id
    && gas_free_volume_control[37u] == params.aerosol_generation
    && gas_free_volume_control[38u] == params.aerosol_capacity
    && gas_free_volume_control[42u] == params.aerosol_version;
  let aerosol_ready = select(
    params.aerosol_enabled == 0u && params.aerosol_family_id == 0u
      && params.aerosol_generation == 0u && params.aerosol_capacity == 0u
      && params.aerosol_version == 0u && gas_free_volume_control[39u] == 0u
      && gas_free_volume_control[40u] == 0u && gas_free_volume_control[43u] == 0u,
    params.aerosol_enabled == 1u && params.aerosol_family_id != 0u
      && params.aerosol_capacity > 0u && params.aerosol_version == 1u
      && gas_free_volume_control[39u] == params.aerosol_capacity
      && gas_free_volume_control[40u] <= params.aerosol_capacity
      && gas_free_volume_control[43u] == params.free_volume_generation,
    params.aerosol_enabled != 0u);
  return gas_free_volume_control[0u] == FREE_VOLUME_MAGIC
    && gas_free_volume_control[1u] == FREE_VOLUME_VERSION
    && (status & (
      FREE_VOLUME_STATUS_READY | FREE_VOLUME_STATUS_ADMITTED
    )) == (FREE_VOLUME_STATUS_READY | FREE_VOLUME_STATUS_ADMITTED)
    && (status & FREE_VOLUME_STATUS_FAIL_CLOSED) == 0u
    && gas_free_volume_control[3u] == 0u
    && gas_free_volume_control[41u] == 0u
    && aerosol_matches && aerosol_ready
    && gas_free_volume_control[4u] == params.free_volume_generation
    && gas_free_volume_control[5u] == params.free_volume_source_generation
    && gas_free_volume_control[6u] == params.free_volume_directory_generation
    && gas_free_volume_control[7u] == params.free_volume_storage_generation
    && gas_free_volume_control[8u] == params.free_volume_cell_capacity
    && gas_free_volume_control[9u] == params.free_volume_row_words
    && gas_free_volume_control[33u] == params.projection_version
    && gas_free_volume_control[34u] == params.geometry_seal
    && gas_free_volume_control[15u] == directory[18u]
    && gas_free_volume_control[22u] == directory[18u];
}

fn record_eos_error(error_flag: u32) {
  atomicOr(&authority[3u], error_flag);
  atomicAdd(&authority[15u], 1u);
}

fn linear_cell_index(
  local_id: vec3<u32>,
  workgroup_id: vec3<u32>,
  dispatch_x: u32
) -> u32 {
  let linear_group = workgroup_id.x
    + workgroup_id.y * max(dispatch_x, 1u);
  return linear_group * 64u + local_id.x;
}

const STAGED_DISPATCH_EXCLUDED: u32 = 0xffffffffu;

// A1: the cell index under the staged consumer dispatch words (x, y, z at
// authority[word..word+2], copied from the directory's consumer dispatch in
// this encoder). The launch's own linear group is admitted only if the staged
// indirect launch would have run it, so an indirect launch (shape x, y, 1)
// and a direct 1D launch over a host ceiling run exactly the same groups with
// the same cell indices. Workgroup-uniform.
fn staged_linear_cell_index(
  local_id: vec3<u32>,
  workgroup_id: vec3<u32>,
  num_workgroups: vec3<u32>,
  snapshot_word: u32
) -> u32 {
  let staged_x = atomicLoad(&authority[snapshot_word]);
  let staged_y = atomicLoad(&authority[snapshot_word + 1u]);
  let staged_z = atomicLoad(&authority[snapshot_word + 2u]);
  let linear_group = workgroup_id.x
    + workgroup_id.y * num_workgroups.x
    + workgroup_id.z * num_workgroups.x * num_workgroups.y;
  if (staged_z == 0u || linear_group >= staged_x * staged_y) {
    return STAGED_DISPATCH_EXCLUDED;
  }
  return linear_group * 64u + local_id.x;
}

fn key_word(cell_index: u32, word: u32) -> u32 {
  return directory[params.cell_keys_offset_words + cell_index * 5u + word];
}

fn decoded_signed_order_key(value: u32) -> i32 {
  return bitcast<i32>(value ^ 0x80000000u);
}

fn compare_cell_key(cell_index: u32, sought_key: array<u32, 5>) -> i32 {
  for (var word = 0u; word < 5u; word = word + 1u) {
    let actual = key_word(cell_index, word);
    if (actual < sought_key[word]) { return -1; }
    if (actual > sought_key[word]) { return 1; }
  }
  return 0;
}

fn find_cell(sought_key: array<u32, 5>) -> u32 {
  var low = 0u;
  var high = directory[18u];
  loop {
    if (low >= high) { break; }
    let middle = low + (high - low) / 2u;
    let comparison = compare_cell_key(middle, sought_key);
    if (comparison < 0) {
      low = middle + 1u;
    } else {
      high = middle;
    }
  }
  if (low < directory[18u] && compare_cell_key(low, sought_key) == 0) {
    return low;
  }
  return 0xffffffffu;
}

@compute @workgroup_size(64)
fn aggregate_cells(
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  let cell_index = staged_linear_cell_index(
    local_id,
    workgroup_id,
    num_workgroups,
    22u
  );
  if (cell_index == STAGED_DISPATCH_EXCLUDED) { return; }
  if (
    !directory_ready()
    || !free_volume_contract_ready()
    || cell_index >= directory[18u]
  ) {
    return;
  }
  let output = cell_index * params.pressure_stride;
  for (var word = 0u; word < params.pressure_stride; word = word + 1u) {
    pressure_cells[output + word] = 0.0;
  }
  if (
    key_word(cell_index, 0u) != params.chart_id
    || key_word(cell_index, 1u) != params.level_order_key
  ) {
    record_eos_error(CONTROL_ERROR_EOS_INVALID);
    return;
  }
  let member_begin = directory[params.cell_offsets_offset_words + cell_index];
  let member_end = directory[params.cell_offsets_offset_words + cell_index + 1u];
  let live_count = atomicLoad(&authority[8u]);
  if (member_begin > member_end || member_end > live_count) {
    record_eos_error(CONTROL_ERROR_EOS_INVALID);
    return;
  }

  let free_volume_row = cell_index * FREE_VOLUME_ROW_STRIDE;
  let geometric_volume_m3 = bitcast<f32>(
    gas_free_volume[free_volume_row + 0u]
  );
  let condensed_volume_m3 = bitcast<f32>(
    gas_free_volume[free_volume_row + 1u]
  );
  let free_volume_m3 = bitcast<f32>(
    gas_free_volume[free_volume_row + 2u]
  );
  let free_volume_status = gas_free_volume[free_volume_row + 3u];

  var total_moles = 0.0;
  var total_mass_kg = 0.0;
  var mole_temperature_k = 0.0;
  var in_cell_mole_temperature_k = 0.0;
  var total_in_cell_support_volume_m3 = 0.0;
  var dominant_moles = 0.0;
  var dominant_material_id = 0.0;
  var mixture = gas_mixture_empty();
  ${e?`var caloric = gas_caloric_empty();`:``}
  for (var member = member_begin; member < member_end; member = member + 1u) {
    let source_index = directory[params.cell_members_offset_words + member];
    if (source_index >= live_count) {
      record_eos_error(CONTROL_ERROR_EOS_INVALID);
      return;
    }
    let row = source_index * params.compact_stride;
    let status = compact_rows[row + 10u];
    let routing = compact_rows[row + 11u];
    let moles = compact_rows[row + 5u];
    let position_m = vec3<f32>(
      compact_rows[row + 0u],
      compact_rows[row + 1u],
      compact_rows[row + 2u]
    );
    let row_ready = status > 0.5
      && routing > 0.5
      && routing < 1.5
      && finite_f32(moles)
      && moles > 0.0
      && all(vec3<bool>(
        finite_f32(position_m.x),
        finite_f32(position_m.y),
        finite_f32(position_m.z)
      ));
    let source_mass_kg = compact_rows[row + 4u];
    if (!row_ready || !finite_f32(source_mass_kg) || !(source_mass_kg > 0.0)) {
      record_eos_error(CONTROL_ERROR_EOS_INVALID);
      return;
    }
    let source_temperature = compact_rows[row + 6u];
    let temperature_k = select(
      params.fallback_temperature_k,
      source_temperature,
      finite_f32(source_temperature) && source_temperature > 0.0
    );
    if (moles > dominant_moles) {
      dominant_moles = moles;
      dominant_material_id = compact_rows[row + 3u];
    }
    let member_support_volume_m3 = compact_rows[row + 7u];
    // Point-binned coarse gas parcels whose physical support volume spans multiple
    // SS cells (support_volume_m3 > geometric_volume_m3) occupy only the fraction
    // (free_volume_m3 / support_volume_m3) inside this single cell's available gas
    // void (displaced gas expands into neighboring free cells rather than compressing
    // into one partially occupied cell corner); fine parcels (support_volume_m3 <=
    // geometric_volume_m3) keep fraction = 1.0 identically (exact trapped Boyle's law).
    let in_cell_fraction = select(
      1.0,
      clamp(free_volume_m3 / member_support_volume_m3, 0.0, 1.0),
      finite_f32(member_support_volume_m3)
        && finite_f32(geometric_volume_m3)
        && finite_f32(free_volume_m3)
        && geometric_volume_m3 > 0.0
        && free_volume_m3 > 0.0
        && member_support_volume_m3 > geometric_volume_m3
    );
    total_moles = total_moles + moles;
    total_mass_kg = total_mass_kg + source_mass_kg;
    mole_temperature_k = mole_temperature_k + moles * temperature_k;
    in_cell_mole_temperature_k = in_cell_mole_temperature_k + (moles * in_cell_fraction) * temperature_k;
    if (finite_f32(member_support_volume_m3) && member_support_volume_m3 > 0.0) {
      total_in_cell_support_volume_m3 =
        total_in_cell_support_volume_m3 + member_support_volume_m3 * in_cell_fraction;
    }
    mixture = gas_mixture_add(mixture, row);
    ${e?`caloric = gas_caloric_add(caloric, row);`:``}
  }
  let free_volume_ready =
    (free_volume_status & (
      FREE_VOLUME_STATUS_READY | FREE_VOLUME_STATUS_ADMITTED
    )) == (FREE_VOLUME_STATUS_READY | FREE_VOLUME_STATUS_ADMITTED)
    && (free_volume_status & FREE_VOLUME_STATUS_FAIL_CLOSED) == 0u
    && finite_f32(geometric_volume_m3)
    && geometric_volume_m3 > 0.0
    && finite_f32(condensed_volume_m3)
    && condensed_volume_m3 >= 0.0
    && condensed_volume_m3 <= geometric_volume_m3
    && finite_f32(free_volume_m3)
    && free_volume_m3 > 0.0
    && abs(
      (geometric_volume_m3 - condensed_volume_m3) - free_volume_m3
    ) <= max(1e-7, geometric_volume_m3 * 1e-5);
  if (!(total_moles > 0.0) || !free_volume_ready) {
    record_eos_error(CONTROL_ERROR_FREE_VOLUME_INVALID);
    return;
  }
  if (!finite_f32(total_mass_kg) || !(total_mass_kg > 0.0)) {
    record_eos_error(CONTROL_ERROR_EOS_INVALID);
    return;
  }
  // Volume-weighted open-atmosphere closure for partially-filled coarse cells:
  // when ambient_pressure_pa > 0 and binned gas parcels occupy less than the
  // cell's available free_volume_m3 (e.g. a newly nucleated sub-cell vapor bubble
  // or a body-carved air parcel), the remaining unbinned void is at ambient
  // pressure rather than 0 Pa hard vacuum (which otherwise creates a discontinuous
  // -P_amb suction cliff upon the first 10^-6 kg vapor nucleation). Trapped/compressed
  // gas (total_in_cell_support_volume_m3 >= free_volume_m3) and vacuum runs
  // (ambient_pressure_pa == 0) yield unbinned_void_m3 = 0 identically (exact Boyle's law).
  let unbinned_void_m3 = select(
    0.0,
    max(free_volume_m3 - total_in_cell_support_volume_m3, 0.0),
    params.ambient_pressure_pa > 0.0
      && finite_f32(params.ambient_pressure_pa)
      && finite_f32(total_in_cell_support_volume_m3)
      && total_in_cell_support_volume_m3 > 0.0
  );
  var gas_pressure_pa = in_cell_mole_temperature_k
    * params.gas_constant_j_per_mol_k / free_volume_m3;
  let ambient_void_pressure_pa =
    params.ambient_pressure_pa * (unbinned_void_m3 / free_volume_m3);
  var pressure_pa = gas_pressure_pa + ambient_void_pressure_pa;
  ${t?`let cell_mean_t = mole_temperature_k / max(total_moles, 1.0e-30);
  let p_eval = max(pressure_pa, 1.0);
  // Continuous Dalton-Amagat mole-weighted mixture compressibility Z_mix = sum_i (n_i * Z_i(T, P)) / n_tot.
  // Compute each species' dimensionless real-gas compressibility factor directly from the atlas's own
  // ideal-gas limit P_ref = 1 kPa: Z_i(T, P) = ((P / P_ref) * rho_poly(T, P_ref)) / rho_poly(T, P).
  // The atlas molar mass cancels identically, preserving exact high-pressure virial/covolume Z(T, P)
  // while eliminating the spurious 2.0x atomic-vs-diatomic pressure jump on F2/H2/O2/N2/Cl2/Br2/I2.
  var z_weighted_sum = 0.0;
  var z_weighted_moles = 0.0;
  var cell_hit = false;
  let p_ideal_ref = min(p_eval, 1000.0);
  for (var m_z = member_begin; m_z < member_end; m_z = m_z + 1u) {
    let s_idx_z = directory[params.cell_members_offset_words + m_z];
    let row_z = s_idx_z * params.compact_stride;
    let mat_id_z = compact_rows[row_z + 3u];
    let moles_z = compact_rows[row_z + 5u];
    let pa_z = eval_polytope_atlas_bank_2d(&polytope_atlas, mat_id_z, cell_mean_t, p_eval);
    if (pa_z.w >= 0.5 && pa_z.x > 0.0 && finite_f32(pa_z.x)) {
      cell_hit = true;
      var z_i = 1.0;
      if (pa_z.z >= 1.5 && p_eval > p_ideal_ref) {
        let pa_ref = eval_polytope_atlas_bank_2d(&polytope_atlas, mat_id_z, cell_mean_t, p_ideal_ref);
        if (pa_ref.w >= 0.5 && pa_ref.z >= 1.5 && pa_ref.x > 0.0 && finite_f32(pa_ref.x)) {
          z_i = clamp(((p_eval / p_ideal_ref) * pa_ref.x) / pa_z.x, 0.5, 2.0);
        }
      }
      if (finite_f32(z_i)) {
        z_weighted_sum = z_weighted_sum + moles_z * z_i;
        z_weighted_moles = z_weighted_moles + moles_z;
      }
    }
  }
  if (cell_hit) {
    atomicAdd(&authority[34u], 1u);
    if (z_weighted_moles > 0.0) {
      let z_mix = clamp(
        (z_weighted_sum + max(0.0, total_moles - z_weighted_moles)) / max(total_moles, 1.0e-30),
        0.5,
        2.0
      );
      if (finite_f32(z_mix)) {
        gas_pressure_pa = gas_pressure_pa * z_mix;
        pressure_pa = gas_pressure_pa + ambient_void_pressure_pa;
      }
    }
  } else {
    atomicAdd(&authority[35u], 1u);
  }`:``}
  let cell = vec3<i32>(
    decoded_signed_order_key(key_word(cell_index, 2u)),
    decoded_signed_order_key(key_word(cell_index, 3u)),
    decoded_signed_order_key(key_word(cell_index, 4u))
  );
  let extent = vec3<f32>(
    qcv_primal_axis_extent(cell.x, params.lower_cell_x, params.lower_fraction_x,
      params.upper_cell_x, params.upper_fraction_x),
    qcv_primal_axis_extent(cell.y, params.lower_cell_y, params.lower_fraction_y,
      params.upper_cell_y, params.upper_fraction_y),
    qcv_primal_axis_extent(cell.z, params.lower_cell_z, params.lower_fraction_z,
      params.upper_cell_z, params.upper_fraction_z)
  ) * params.cell_size_m;
  let descriptor_volume_m3 = extent.x * extent.y * extent.z;
  if (any(extent <= vec3<f32>(0.0))
    || !finite_f32(descriptor_volume_m3)
    || bitcast<u32>(descriptor_volume_m3) != gas_free_volume[free_volume_row]) {
    record_eos_error(CONTROL_ERROR_FREE_VOLUME_INVALID);
    return;
  }
  // Only the final display/gradient position is world f32. Clipping and
  // volume arithmetic above remain in canonical cell-local coordinates.
  let center_fraction = vec3<f32>(
    qcv_primal_axis_center_fraction(cell.x, params.lower_cell_x, params.lower_fraction_x,
      params.upper_cell_x, params.upper_fraction_x),
    qcv_primal_axis_center_fraction(cell.y, params.lower_cell_y, params.lower_fraction_y,
      params.upper_cell_y, params.upper_fraction_y),
    qcv_primal_axis_center_fraction(cell.z, params.lower_cell_z, params.lower_fraction_z,
      params.upper_cell_z, params.upper_fraction_z)
  );
  let center_m = (vec3<f32>(cell) + center_fraction) * params.cell_size_m;
  if (
    !finite_f32(pressure_pa)
    || pressure_pa < 0.0
    || !all(vec3<bool>(
      finite_f32(center_m.x),
      finite_f32(center_m.y),
      finite_f32(center_m.z)
    ))
  ) {
    record_eos_error(CONTROL_ERROR_EOS_INVALID);
    return;
  }
  pressure_cells[output + 0u] = f32(decoded_signed_order_key(key_word(cell_index, 2u)));
  pressure_cells[output + 1u] = f32(decoded_signed_order_key(key_word(cell_index, 3u)));
  pressure_cells[output + 2u] = f32(decoded_signed_order_key(key_word(cell_index, 4u)));
  pressure_cells[output + 3u] = 1.0;
  pressure_cells[output + 4u] = center_m.x;
  pressure_cells[output + 5u] = center_m.y;
  pressure_cells[output + 6u] = center_m.z;
  pressure_cells[output + 7u] = pressure_pa;
  pressure_cells[output + 8u] = 0.0;
  pressure_cells[output + 9u] = 0.0;
  pressure_cells[output + 10u] = 0.0;
  pressure_cells[output + 11u] = free_volume_m3;
  gas_mixture_write(cell_index, mixture);
  ${e?`gas_caloric_write(cell_index, caloric);`:``}
  atomicAdd(&authority[11u], 1u);
  atomicAdd(&authority[31u], 1u);
}

fn ready_neighbor(cell_index: u32) -> bool {
  if (cell_index == 0xffffffffu || cell_index >= directory[18u]) {
    return false;
  }
  let row = cell_index * params.pressure_stride;
  return pressure_cells[row + 3u] > 0.5
    && finite_f32(pressure_cells[row + 7u])
    && pressure_cells[row + 7u] >= 0.0;
}

fn neighbor_key(cell_index: u32, axis: u32, positive: bool) -> array<u32, 5> {
  var key: array<u32, 5>;
  for (var word = 0u; word < 5u; word = word + 1u) {
    key[word] = key_word(cell_index, word);
  }
  let component = 2u + axis;
  if (positive) {
    if (key[component] == 0xffffffffu) {
      key[0u] = 0xffffffffu;
      key[1u] = 0xffffffffu;
      return key;
    }
    key[component] = key[component] + 1u;
  } else {
    if (key[component] == 0u) {
      key[0u] = 0xffffffffu;
      key[1u] = 0xffffffffu;
      return key;
    }
    key[component] = key[component] - 1u;
  }
  return key;
}

@compute @workgroup_size(64)
fn derive_gradients(
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  let cell_index = staged_linear_cell_index(
    local_id,
    workgroup_id,
    num_workgroups,
    25u
  );
  if (cell_index == STAGED_DISPATCH_EXCLUDED) { return; }
  if (
    !directory_ready()
    || cell_index >= directory[18u]
  ) {
    return;
  }
  let output = cell_index * params.pressure_stride;
  if (pressure_cells[output + 3u] <= 0.5) {
    record_eos_error(CONTROL_ERROR_EOS_INVALID);
    return;
  }
  let center_pressure = pressure_cells[output + 7u];
  var gradient = vec3<f32>(0.0);
  for (var axis = 0u; axis < 3u; axis = axis + 1u) {
    let plus_index = find_cell(neighbor_key(cell_index, axis, true));
    let minus_index = find_cell(neighbor_key(cell_index, axis, false));
    let plus_ready = ready_neighbor(plus_index);
    let minus_ready = ready_neighbor(minus_index);
    var component = 0.0;
    if (plus_ready && minus_ready) {
      let plus = plus_index * params.pressure_stride;
      let minus = minus_index * params.pressure_stride;
      let distance_m = 2.0 * params.cell_size_m;
      if (distance_m != 0.0) {
        component = (pressure_cells[plus + 7u] - pressure_cells[minus + 7u])
          / distance_m;
      }
    } else if (plus_ready) {
      let plus = plus_index * params.pressure_stride;
      let distance_m = params.cell_size_m;
      if (distance_m != 0.0) {
        component = (pressure_cells[plus + 7u] - center_pressure) / distance_m;
      }
    } else if (minus_ready) {
      let minus = minus_index * params.pressure_stride;
      let distance_m = params.cell_size_m;
      if (distance_m != 0.0) {
        component = (center_pressure - pressure_cells[minus + 7u]) / distance_m;
      }
    }
    if (finite_f32(component)) {
      gradient[axis] = component;
    }
  }
  pressure_cells[output + 8u] = gradient.x;
  pressure_cells[output + 9u] = gradient.y;
  pressure_cells[output + 10u] = gradient.z;
}

@compute @workgroup_size(1)
fn finalize_eos() {
  let identity_ready = authority_identity_ready();
  let directory_ready_for_eos = directory_contract_ready();
  let free_volume_ready_for_eos = free_volume_contract_ready();
  let live_count = atomicLoad(&authority[8u]);
  let directory_cell_count = select(0u, directory[18u], directory_ready_for_eos);
  if (!identity_ready) {
    atomicOr(&authority[3u], CONTROL_ERROR_GENERATION_MISMATCH);
    atomicAdd(&authority[15u], 1u);
  } else if (!directory_ready_for_eos) {
    atomicOr(&authority[3u], CONTROL_ERROR_DIRECTORY_REJECTED);
    atomicAdd(&authority[14u], 1u);
  } else if (!free_volume_ready_for_eos) {
    atomicOr(&authority[3u], CONTROL_ERROR_FREE_VOLUME_INVALID);
    atomicAdd(&authority[15u], 1u);
  } else if (atomicLoad(&authority[11u]) != directory_cell_count) {
    atomicOr(&authority[3u], CONTROL_ERROR_COUNT_MISMATCH);
    atomicAdd(&authority[15u], 1u);
  } else if (atomicLoad(&authority[31u]) != directory_cell_count) {
    atomicOr(&authority[3u], CONTROL_ERROR_FREE_VOLUME_INVALID);
    atomicAdd(&authority[15u], 1u);
  }

  let errors = atomicLoad(&authority[3u]);
  if (errors == 0u) {
    atomicStore(&authority[9u], directory[3u]);
    atomicStore(&authority[10u], directory_cell_count);
    atomicStore(&authority[5u], params.execution_generation);
    var status = atomicLoad(&authority[2u])
      | CONTROL_STATUS_DIRECTORY_READY
      | CONTROL_STATUS_EOS_READY
      | CONTROL_STATUS_PRESSURE_READY;
    if (live_count == 0u) { status = status | CONTROL_STATUS_EMPTY; }
    atomicStore(&authority[2u], status);
  } else {
    atomicOr(&authority[2u], CONTROL_STATUS_FAILED);
    atomicStore(&authority[5u], 0u);
    atomicStore(&authority[8u], 0u);
    atomicStore(&authority[9u], 0u);
    atomicStore(&authority[10u], 0u);
    atomicStore(&authority[11u], 0u);
    for (var word = 16u; word < 28u; word = word + 1u) {
      atomicStore(&authority[word], 0u);
    }
    atomicStore(&authority[31u], 0u);
  }
}
`}const Vr=Br(),Hr=Br(null,!0);function Ur(e,t=!1){let n=Lr({exactHistory:t}),r=t?`exact-history.v3`:`v6`,i=t?[O(9,`read-only-storage`)]:[];return{classify:oe(e,{cacheKey:`ulg-sph-spatial-gas-ledger-candidate-union-classify.${r}`,label:`ulg-sph-spatial-gas-ledger-candidate-union-classify`,code:n,entryPoint:`classify_gas_candidates`,bindings:[O(0,`read-only-storage`),O(1,`storage`),O(5,`storage`),O(6,`uniform`),O(7,`read-only-storage`),O(8,`read-only-storage`),...i]}),finalize:oe(e,{cacheKey:`ulg-sph-spatial-gas-ledger-candidate-union-finalize.${r}`,label:`ulg-sph-spatial-gas-ledger-candidate-union-finalize`,code:n,entryPoint:`finalize_compaction`,bindings:[O(1,`storage`),O(2,`read-only-storage`),O(5,`storage`),O(6,`uniform`),...i]}),scatter:oe(e,{cacheKey:`ulg-sph-spatial-gas-ledger-candidate-union-scatter.${r}`,label:`ulg-sph-spatial-gas-ledger-candidate-union-scatter`,code:n,entryPoint:`scatter_compact_rows`,bindings:[O(0,`read-only-storage`),O(1,`storage`),O(2,`read-only-storage`),O(3,`storage`),O(4,`storage`),O(5,`storage`),O(6,`uniform`),O(7,`read-only-storage`),O(8,`read-only-storage`),...i]})}}function Wr(e,t=null,n=!1){let r=t||n?Br(t,n):Vr,i=`${t?`caloric.v2`:`v5`}${n?`-polytope-t1-v2`:``}`,a=[O(0,`read-only-storage`),O(1,`read-only-storage`),O(2,`storage`),O(3,`uniform`),O(4,`storage`),O(5,`read-only-storage`),O(6,`read-only-storage`),...n?[O(10,`read-only-storage`)]:[],O(11,`storage`)];return t&&a.push(O(12,`read-only-storage`),O(13,`storage`)),{aggregate:oe(e,{cacheKey:`ulg-sph-spatial-gas-ledger-eos-aggregate.${i}`,label:`ulg-sph-spatial-gas-ledger-eos-aggregate`,code:r,entryPoint:`aggregate_cells`,bindings:a}),gradient:oe(e,{cacheKey:`ulg-sph-spatial-gas-ledger-eos-gradient.${i}`,label:`ulg-sph-spatial-gas-ledger-eos-gradient`,code:r,entryPoint:`derive_gradients`,bindings:a}),finalize:oe(e,{cacheKey:`ulg-sph-spatial-gas-ledger-eos-finalize.${i}`,label:`ulg-sph-spatial-gas-ledger-eos-finalize`,code:r,entryPoint:`finalize_eos`,bindings:a})}}function Gr(e,t,n,r){return ue(e,{label:t,layout:n,entries:r})}function Kr({slot:e,capacity:t,executionGeneration:n,epochIdentity:r,cellSizeM:i,chartId:a,level:o}){let s=Object.freeze({schema:I,status:`schroeder-spatial-gpu-logical-count-source-ready`,ready:!0,buffer:e.controlBuffer,byteOffset:Y.LIVE_RESIDUAL_COUNT*jn,sourceCapacity:t,storageGeneration:r.storageGeneration,executionGeneration:n});return{schema:`peercompute.ulg.sph-spatial-gas-active-node-adapter.v2`,status:`sph-spatial-gas-active-node-adapter-submitted`,spatialDirectorySourceSchema:B,spatialDirectorySourceStatus:`schroeder-spatial-directory-source-ready`,spatialDirectorySourceReady:!0,spatialEpochSourceSchema:`peercompute.ulg.sph-gas-candidate-union-spatial-source.v1`,spatialEpochSourceStatus:`sph-gas-candidate-union-spatial-source-ready`,spatialEpochSourceReady:!0,spatialEpochPositionAuthority:Tn,spatialEpochLevelSpacingMode:`uniform-gas-cell-size`,spatialEpochBaseGridSpacingM:i,spatialEpochMinLevel:o,spatialEpochMaxLevel:o,spatialEpochChartId:a,activeCandidateCount:t,activeNodeCount:t,activeNodeStrideFloats:16,activeNodeBuffer:e.activeNodeBuffer,buffer:e.activeNodeBuffer,logicalSourceCountAuthority:s,logicalSourceCountGpuAuthored:!0,spatialEpochStorageGeneration:r.storageGeneration,spatialEpochPhysicsTick:r.physicsTick,spatialEpochPhysicsSubstep:r.physicsSubstep,spatialEpochPositionEpoch:r.positionEpoch,spatialEpochTopologyEpoch:r.topologyEpoch,spatialEpochChartEpoch:r.chartEpoch,spatialEpochLevelEpoch:r.levelEpoch,spatialEpochSupportEpoch:r.supportEpoch,phaseVolumeAssignmentOverlayEnabled:!1,sourceValidityAuthority:`stable-gpu-candidate-union-compaction-with-authenticated-logical-prefix-count`}}function qr({device:e,slot:t,ownerToken:n,spatialGeneration:r=null,schroederSpatialEpochGeneration:i=null,generationConsumerLease:a=null,gasFreeVolumeRuntime:o=null,gasFreeVolumeExecution:s=null,releaseSourceBorrow:c,readbackTelemetry:l=null,workSubmitted:u=!1}){if(u!==!0)return c(),a&&ge(a,{discardedEncoder:!0}),o&&s&&!Et(o,s)&&Ot(o,s,{discardedEncoder:!0}),t.ownerToken===n&&(t.pendingFailure=null,t.retainedExecution=null,t.releasePromise=null,t.ownerToken=null,t.inUse=!1),Promise.resolve(!0);let d={ownerToken:n,spatialGeneration:r,schroederSpatialEpochGeneration:i,generationConsumerLease:a,gasFreeVolumeRuntime:o,gasFreeVolumeExecution:s,releaseSourceBorrow:c,released:!1,terminal:!1,status:`spatial-gas-ledger-eos-submit-failure-awaiting-retirement`};t.pendingFailure=d;let f=null,p=null,m=e.queue?.onSubmittedWorkDone;if(typeof m==`function`){let t=null,n=!1;try{t=m.call(e.queue),n=!0}catch{l?.markUnknown(`spatial-gas-submit-failure-cleanup-fence-provider-error`)}p=hr(t),p?l?.recordDeferredCleanupHostQueueFence(1,`spatial-gas-submit-failure-cleanup`):n&&l?.markUnknown(`spatial-gas-submit-failure-cleanup-fence-provider-nonthenable`)}else l?.markUnknown(`spatial-gas-submit-failure-cleanup-fence-provider-missing`);if(r?.ready!==!0&&r?.releaseScheduled===!0&&typeof r?.releasePromise?.then==`function`)l?.recordDeferredCleanupHostQueueFence(1,`spatial-gas-submit-failure-spatial-generation-cleanup`),f=r.releasePromise;else if(r?.selected===!0)try{let t=!1;r.ready===!0?t=V(r,e):(l?.recordDeferredCleanupHostQueueFence(1,`spatial-gas-submit-failure-spatial-generation-cleanup`),t=Se(r,e)),t||r.releaseScheduled===!0?f=r.releasePromise:l?.markUnknown(`spatial-gas-submit-failure-spatial-generation-cleanup-result`)}catch{try{l?.recordDeferredCleanupHostQueueFence(1,`spatial-gas-submit-failure-spatial-generation-cleanup`),Se(r,e)||r.releaseScheduled===!0?f=r.releasePromise:l?.markUnknown(`spatial-gas-submit-failure-spatial-generation-cleanup-result`)}catch{f=null,l?.markUnknown(`spatial-gas-submit-failure-spatial-generation-cleanup-error`)}}if(!f&&p&&(f=Promise.resolve(p).then(()=>!0)),!f||!p){t.terminal=!0,d.terminal=!0,d.status=`spatial-gas-ledger-eos-submit-failure-quarantined-no-fence`;let e=Promise.resolve(!1);return t.releasePromise=e,e}let h=[Promise.resolve(f)];a&&h.push(xe(a,p)),o&&s&&(Et(o,s)?h.push(kt(o,s,p)):Ot(o,s,{discardedEncoder:!0}));let g=Promise.all(h).then(e=>{let r=e.every(e=>e===!0);if(t.ownerToken!==n||t.pendingFailure!==d)return!1;if(t.releasePromise=null,r){d.releaseSourceBorrow(),d.released=!0,d.status=`spatial-gas-ledger-eos-submit-failure-retired`;let e=t.retainedExecution,r=Pn.get(e);return r?.ownerToken===n&&(r.terminal=!0,r.status=`spatial-gas-ledger-eos-submit-failure-retired`),t.pendingFailure=null,t.retainedExecution=null,t.ownerToken=null,t.inUse=!1,!0}let i=Pn.get(t.retainedExecution);return i?.ownerToken===n&&(i.terminal=!0,i.status=`spatial-gas-ledger-eos-submit-failure-unconfirmed`),d.terminal=!0,d.status=`spatial-gas-ledger-eos-submit-failure-unconfirmed`,t.terminal=!0,!1},()=>{let e=Pn.get(t.retainedExecution);return e?.ownerToken===n&&(e.terminal=!0,e.status=`spatial-gas-ledger-eos-submit-failure-unconfirmed`),d.terminal=!0,d.status=`spatial-gas-ledger-eos-submit-failure-unconfirmed`,t.terminal=!0,t.releasePromise=null,!1});return t.releasePromise=g,g}function Jr(e,t){Object.defineProperties(e,{releaseStatus:{enumerable:!0,get(){return t.status}},releaseError:{enumerable:!0,get(){return t.releaseError}},releaseAttempted:{enumerable:!0,get(){return t.releaseAttempted}},releaseScheduled:{enumerable:!0,get(){return!!t.releasePromise}},releasePromise:{enumerable:!0,get(){return t.releasePromise}},released:{enumerable:!0,get(){return t.released}},releaseQuarantined:{enumerable:!0,get(){return t.quarantined}},terminal:{enumerable:!0,get(){return t.terminal}},gasPressureAuthorityConsumerSubmitted:{enumerable:!0,get(){return t.pressureConsumerSubmitted}},gasPressureAuthorityConsumerBorrowed:{enumerable:!0,get(){return!!t.activePressureConsumerReceipt}},deferredCleanupReadbackTelemetrySnapshot:{enumerable:!0,value:()=>t.deferredCleanupReadbackTelemetry.snapshot()}})}function Yr(e,t,n,r){Pn.set(e,r),Ln.set(t,r),Rn.set(n,r),Jr(e,r),Jr(t,r),Jr(n,r),Object.defineProperties(e,{oracleDiagnostics:{enumerable:!0,get(){return r.oracleDiagnostics}}})}function Xr(e){if(!e||e.terminal||e.released||e.releasePromise||e.releaseAttempted||e.pressureConsumerSubmitted||e.activeExchangeOperation||e.execution!==e.slot.retainedExecution||e.slot.ownerToken!==e.ownerToken||e.slot.terminal||e.slot.destroyed||e.queueOrderedCleanupClaim==null||typeof e.queueOrderedCleanup!=`function`||e.releaseSourceBorrow?.canRelease?.()!==!0)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_STALE`,`queue-ordered gas pressure retirement requires one exact live retained owner`);if(!jt(e.gasFreeVolumeRuntime,e.gasFreeVolumeExecution))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_FREE_VOLUME_BUSY`,`queue-ordered gas pressure retirement requires its exact submitted free-volume execution`);if(!be(e.spatialGeneration,e.device))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_GAS_SPATIAL_BUSY`,`queue-ordered gas pressure retirement requires its exact idle gas spatial generation`);if(!(e.queueOrderedRetirementMode===`source-consumer-lease-only`?z(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device):e.queueOrderedRetirementMode===`source-consumer-lease-and-generation`&&L(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device)))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_SOURCE_SPATIAL_BUSY`,e.queueOrderedRetirementMode===`source-consumer-lease-only`?`queue-ordered gas pressure mechanics retirement requires its exact live source-generation consumer lease`:`queue-ordered gas pressure retirement requires its exact sole source-generation consumer lease`);return e}function Zr(e,t,n){let r,i=null;try{r=t()}catch(e){i=e instanceof Error?e:Error(String(e))}let a=!1;try{a=n(r)===!0}catch(e){i||=e instanceof Error?e:Error(String(e))}return!a&&!i&&(i=Error(`queue-ordered gas pressure owner ${e} did not confirm release`)),{result:{owner:e,status:i?`rejected`:`fulfilled`,confirmed:a,reason:i?.message??null},failure:a?null:i}}function Qr(e){Xr(e),e.releaseAttempted=!0,e.status=`spatial-gas-ledger-eos-queue-ordered-final-consumer-retirement`;let t=[Zr(`gas-free-volume-execution`,()=>Mt(e.gasFreeVolumeRuntime,e.gasFreeVolumeExecution),()=>Ft(e.gasFreeVolumeExecution,{device:e.device})?.releasedObserved===!0),Zr(`gas-spatial-generation`,()=>V(e.spatialGeneration,e.device),e=>e===!0),Zr(e.queueOrderedRetirementMode===`source-consumer-lease-only`?`source-spatial-generation-consumer-lease`:`source-spatial-generation-and-consumer-lease`,()=>e.queueOrderedRetirementMode===`source-consumer-lease-only`?M(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device):P(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device),t=>t===!0&&!R(e.generationConsumerLease,e.schroederSpatialEpochGeneration)),Zr(`retained-product-source-borrow`,()=>e.releaseSourceBorrow.releaseQueueOrdered?e.releaseSourceBorrow.releaseQueueOrdered():e.releaseSourceBorrow(),()=>e.releaseSourceBorrow.isReleased?.()===!0)],n=Object.freeze(t.map(({result:e})=>Object.freeze(e)));if(e.queueOrderedRetirementOperationResults=n,rr(e),t.every(({result:e})=>e.confirmed===!0))return e.slot.releasePromise=null,e.slot.retainedExecution=null,e.slot.ownerToken=null,e.slot.inUse=!1,e.released=!0,e.quarantined=!1,e.terminal=!0,e.status=`spatial-gas-ledger-eos-released-queue-ordered-after-pressure-consumer`,!0;let r=AggregateError(t.map(({failure:e})=>e).filter(Boolean),`queue-ordered gas pressure retirement quarantined one or more still-live owners`);throw r.code=`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_RETIREMENT_TERMINAL`,r.operationResults=n,e.releaseError=r.message,e.quarantined=!0,e.terminal=!0,e.slot.releasePromise=null,e.slot.terminal=!0,e.status=`spatial-gas-ledger-eos-queue-ordered-retirement-quarantined`,r}function $r(e){return nr(e)!==null}function ei(e,t={}){let n=nr(e);if(!n)return null;let r=t?.device===n.device,i={schema:hn,status:`gas-pressure-authority-telemetry-only`,telemetryOnly:!0,bindable:!1,sourceSchema:pn,sourceStatusObserved:`retained-gas-cell-eos-source-submitted`,readyObserved:!0,exactSourceObserved:!0,deviceAuthenticated:r,releaseStatusObserved:n.status,releaseScheduledObserved:!!n.releasePromise,releasedObserved:n.released,terminalObserved:n.terminal,consumerBorrowedObserved:!!n.activePressureConsumerReceipt,consumerSubmittedObserved:n.pressureConsumerSubmitted,sourceBorrowReleasedObserved:n.releaseSourceBorrow?.isReleased?.()===!0,sourceBorrowPrivateActiveCountObserved:n.releaseSourceBorrow?.activeCount?.()??null,queueOrderedRetirementOperationResults:n.queueOrderedRetirementOperationResults};return r&&Object.assign(i,{executionGeneration:n.executionGeneration,storageGeneration:n.storageGeneration,spatialGenerationId:n.spatialGenerationId,pressureCellCapacity:n.capacity,pressureCellStrideFloats:12,epochIdentity:n.epochIdentity}),Object.freeze(i)}function ti(e){let t=nr(e);if(!t)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_UNBRANDED`,`Gas pressure encoding requires the exact producer-issued v4 source`);if(t.terminal||t.released||t.releasePromise||t.slot.terminal||t.slot.destroyed||t.spatialGeneration?.releaseScheduled===!0||t.spatialGeneration?.released===!0)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_TERMINAL`,`Gas pressure authority is releasing, released, or terminal`);if(t.execution!==t.slot.retainedExecution||t.slot.ownerToken!==t.ownerToken||t.spatialGeneration?.selected!==!0||t.spatialGeneration?.execution?.generationId!==t.spatialGenerationId)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_OWNER_MISMATCH`,`Gas pressure authority no longer matches its live arena generation`);if(t.activePressureConsumerReceipt||t.activeExchangeOperation)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_BORROWED`,`Gas pressure authority already has an outstanding consumer receipt`);if(t.pressureConsumerSubmitted)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_CONSUMED`,`Gas pressure authority has already been submitted by its pressure consumer`);return t}function ni(e){return Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_ENTRIES_INVALID`,e)}function ri(e,t,n){let r;try{r=Object.getOwnPropertyDescriptor(e,t)}catch(e){let t=ni(`${n} could not be inspected`);throw t.cause=e,t}if(!r||!Object.hasOwn(r,`value`))throw ni(`${n} must be an own data property`);return r}function ii(e,t,n=Object.freeze([3,6])){if(!Array.isArray(e))throw ni(`publicEntries must be a dense Array`);let r=ri(e,`length`,`publicEntries.length`).value;if(!Number.isSafeInteger(r)||r<0||r>64)throw ni(`publicEntries length is invalid`);let i;try{i=Reflect.ownKeys(e)}catch(e){let t=ni(`publicEntries keys could not be inspected`);throw t.cause=e,t}let a=new Set([`length`,...Array.from({length:r},(e,t)=>String(t))]);if(i.some(e=>!a.has(e)))throw ni(`publicEntries must not contain extra properties`);let o=new Set,s=[];for(let i=0;i<r;i+=1){let r=ri(e,String(i),`publicEntries[${i}]`).value;if(!r||typeof r!=`object`||Array.isArray(r))throw ni(`publicEntries[${i}] must be an object`);let a;try{a=Reflect.ownKeys(r)}catch(e){let t=ni(`publicEntries[${i}] keys could not be inspected`);throw t.cause=e,t}if(a.length!==2||!a.includes(`binding`)||!a.includes(`resource`))throw ni(`publicEntries[${i}] must contain only binding and resource`);let c=ri(r,`binding`,`publicEntries[${i}].binding`).value;if(!Number.isInteger(c)||c<0||c>4294967295)throw ni(`publicEntries[${i}].binding must be a u32`);if(n.includes(c))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_RESERVED_BINDING`,`Gas pressure authority privately owns binding ${c}`);if(o.has(c))throw ni(`publicEntries repeats binding ${c}`);o.add(c);let l=ri(r,`resource`,`publicEntries[${i}].resource`).value;if(!l||typeof l!=`object`||Array.isArray(l))throw ni(`publicEntries[${i}].resource must be a buffer binding object`);let u;try{u=Reflect.ownKeys(l)}catch(e){let t=ni(`publicEntries[${i}].resource keys could not be inspected`);throw t.cause=e,t}if(!u.includes(`buffer`)||u.some(e=>e!==`buffer`&&e!==`offset`&&e!==`size`))throw ni(`publicEntries[${i}].resource is not a canonical buffer binding`);let d=ri(l,`buffer`,`publicEntries[${i}].resource.buffer`).value,f=T(d);if(!d||typeof d!=`object`&&typeof d!=`function`||f&&f!==t)throw ni(`publicEntries[${i}].resource.buffer is not a same-device buffer`);let p={buffer:d};if(u.includes(`offset`)){let e=ri(l,`offset`,`publicEntries[${i}].resource.offset`).value;if(!Number.isSafeInteger(e)||e<0)throw ni(`publicEntries[${i}].resource.offset must be a non-negative safe integer`);p.offset=e}if(u.includes(`size`)){let e=ri(l,`size`,`publicEntries[${i}].resource.size`).value;if(!Number.isSafeInteger(e)||e<1)throw ni(`publicEntries[${i}].resource.size must be a positive safe integer`);p.size=e}s.push(Object.freeze({binding:c,resource:Object.freeze(p)}))}return Object.freeze(s)}function ai(e,t=`pressure-interface`){let n=t===`schroeder-spatial-gas-pressure-boundary`?`source-consumer-lease-only`:t===`pressure-interface`?`source-consumer-lease-and-generation`:null;if(n==null||e.queueOrderedRetirementMode!=null||e.pressureMechanicsFamily&&(e.pressureMechanicsFamily.closed||e.pressureMechanicsFamily.failed||t!==`schroeder-spatial-gas-pressure-boundary`))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_CONSUMER_KIND_INVALID`,`Gas pressure authority requires one exact supported consumer kind`);let r=Object.freeze({schema:gn,status:`gas-pressure-authority-consumer-borrowed`,consumerKind:t,deviceId:e.deviceId,executionGeneration:e.executionGeneration,storageGeneration:e.storageGeneration,pressureCellCapacity:e.capacity,pressureCellStrideFloats:12}),i={receipt:r,record:e,state:`borrowed`,consumerKind:t,bindCount:0};return zn.set(r,i),e.activePressureConsumerReceipt=r,e.queueOrderedRetirementMode=n,e.pressureConsumerBindCount+=1,r}function oi(e,t={}){let n=ti(e),r=ai(n);try{if(!t||typeof t!=`object`||Array.isArray(t))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_OPTIONS_INVALID`,`Gas pressure encoding options must be an object`);let e;try{e=Reflect.ownKeys(t)}catch(e){let t=Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_OPTIONS_INVALID`,`Gas pressure encoding options could not be inspected`);throw t.cause=e,t}let i=new Set([`device`,`passEncoder`,`bindGroupLayout`,`bindGroupIndex`,`publicEntries`]);if(e.some(e=>!i.has(e)))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_OPTIONS_INVALID`,`Gas pressure encoding options contain an unsupported property`);let a=ri(t,`device`,`gas pressure options.device`).value,o=ri(t,`passEncoder`,`gas pressure options.passEncoder`).value,s=ri(t,`bindGroupLayout`,`gas pressure options.bindGroupLayout`).value,c=ri(t,`publicEntries`,`gas pressure options.publicEntries`).value,l=e.includes(`bindGroupIndex`)?ri(t,`bindGroupIndex`,`gas pressure options.bindGroupIndex`).value:0;if(n.device!==a)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_DEVICE_MISMATCH`,`Gas pressure authority belongs to another WebGPU device`);if(!Number.isInteger(l)||l<0||l>4294967295)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_BIND_GROUP_INDEX_INVALID`,`Gas pressure bindGroupIndex must be a u32`);let u=ii(c,a),d=a?.createBindGroup,f=o?.setBindGroup;if(typeof d!=`function`)throw TypeError(`device.createBindGroup must be a function`);if(typeof f!=`function`)throw TypeError(`passEncoder.setBindGroup must be a function`);if(!s||typeof s!=`object`&&typeof s!=`function`)throw TypeError(`bindGroupLayout must be a WebGPU layout object`);let p=ue(a,{label:typeof globalThis.GPUDevice==`function`&&a instanceof globalThis.GPUDevice?`ulg-sph-gas-pressure-authority-cached`:`ulg-sph-gas-pressure-authority-${n.executionGeneration}`,layout:s,entries:[...u,{binding:3,resource:{buffer:n.slot.gasPressureCellsBuffer}},{binding:6,resource:{buffer:n.slot.controlBuffer}}]});f.call(o,l,p);let m=zn.get(r);m?.state===`borrowed`&&(m.bindCount+=1)}catch(e){throw Ci(r),e}return Object.freeze({receipt:r,executionGeneration:n.executionGeneration,storageGeneration:n.storageGeneration,gasPressureCellRowCapacity:n.capacity,pressureInterfaceGasPressureCellRowStrideFloats:12})}const si=Object.freeze([0,1,2,5,7]),ci=Object.freeze([3,4,6,8]),li=Object.freeze([`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`]);function $(e,t=null){let n=Q(`ERR_SPH_GAS_PRESSURE_MECHANICS_AUTHORITY_ADMISSION`,e);return t!=null&&(n.cause=t),n}function ui(e,t){let n;try{n=Object.getOwnPropertyDescriptor(e,t)}catch(e){throw $(`Gas pressure mechanics options.${t} could not be inspected`,e)}if(!n||!Object.hasOwn(n,`value`))throw $(`Gas pressure mechanics options.${t} must be an own data property`);return n.value}function di(e){if(!e||typeof e!=`object`||Array.isArray(e))throw $(`Gas pressure mechanics binding options must be an object`);let t;try{t=Reflect.ownKeys(e)}catch(e){throw $(`Gas pressure mechanics binding options could not be inspected`,e)}let n=new Set([`device`,`bindGroupLayout`,`publicEntries`,`phaseVolumeAuthority`,`chartId`]);if(t.some(e=>!n.has(e)))throw $(`Gas pressure mechanics binding options contain an unsupported property`);return Object.freeze({device:ui(e,`device`),bindGroupLayout:ui(e,`bindGroupLayout`),publicEntries:ui(e,`publicEntries`),phaseVolumeAuthority:ui(e,`phaseVolumeAuthority`),chartId:ui(e,`chartId`)})}function fi(e,t){let n=t?.epochIdentity;return li.every(r=>Object.is(n?.[r],e.epochIdentity[r])&&Object.is(t?.mechanicsFieldView?.[r],e.epochIdentity[r]))}function pi(e,t,n){let r=Array.from(e?.gridDims||[]);return r.length===3&&r.every((e,n)=>Object.is(e,t.gridDims[n]))&&Object.is(e?.gridNodeCount,t.gridNodeCount)&&Object.is(e?.gridShift,t.gridShift)&&Object.is(Math.fround(e?.gridSpacingM),t.gridSpacingM)&&Object.is(e?.selectedLevel,n)}function mi(e,t){let n=t?.mechanicsFieldView??null,r=e.selectedMechanicsFieldView??null,i=e.schroederSpatialEpochGeneration??null,a=Array.isArray(i?.mechanicsLevelViews)?i.mechanicsLevelViews:[],s=e.pressureMechanicsFamily;if(s){let e=s.fields.indexOf(n);if(s.closed||e!==s.completed||e<0||t.selectedLevel!==n.selectedLevel||r!==s.fields.at(-1))throw $(`Pressure family requires each original native S9 consumer exactly once in order`);return s.projection.validate(),Object.freeze({mode:`chain-adjoint`,targetField:n,gasField:r,parentFieldView:null,familyIndex:e,coefficientBuffer:s.projection.nativeBuffers[e],completionOrdinal:s.projection.completionOrdinal})}if(n===r&&Object.is(t?.selectedLevel,e.level)&&pi(n,e.spatialGasGrid,e.level))return Object.freeze({mode:`same-level`,targetField:n,gasField:r,parentFieldView:null});let c=i?.parentFieldView??null,l=a[0]??null,u=a[1]??null,d=o(c);if(i?.ready!==!0||i?.selected!==!0||a.length!==2||i?.mechanicsLevelCount!==2||l?.mechanicsFieldView!==n||u?.mechanicsFieldView!==r||n!==c?.fineFieldView||r!==c?.coarseFieldView||c?.schema!==`peercompute.ulg.schroeder-spatial-parent-field-view.v1`||d?.admitted!==!0||!ne(c?.parentFieldViewBuffer,e.device)||!Object.is(n?.selectedLevel+1,r?.selectedLevel)||!Object.is(t?.selectedLevel,n?.selectedLevel)||!Object.is(e.level,r?.selectedLevel)||!pi(n,c?.fineGrid??{},n?.selectedLevel)||!pi(r,e.spatialGasGrid,e.level)||!Object.is(Math.fround(Number(n?.gridSpacingM)*2),Math.fround(Number(r?.gridSpacingM)))||!Object.is(c?.fineLevel,n?.selectedLevel)||!Object.is(c?.coarseLevel,r?.selectedLevel)||!Object.is(c?.fineFieldCapacity,n?.fieldCapacity)||!Object.is(c?.coarseFieldCapacity,r?.fieldCapacity)||!Object.is(c?.fineFieldView?.completionOrdinal,n?.completionOrdinal)||!Object.is(c?.coarseFieldView?.completionOrdinal,r?.completionOrdinal))throw $(`Gas pressure mechanics fine target requires the exact live two-level parent-field CSR joining its S9 field to the producer coarse field`);return Object.freeze({mode:`fine-to-coarse-parent-adjoint`,targetField:n,gasField:r,parentFieldView:c})}function hi(e,t,n){let r=t?.mechanicsFieldView??null;if(t?.schema!==`peercompute.ulg.schroeder-spatial-phase-volume-surface-stress-authority.v1`||t?.status!==`schroeder-spatial-phase-volume-surface-stress-authority-ready`||t?.generation!==e.schroederSpatialEpochGeneration||t?.mechanicsFieldViewBuffer!==r?.fieldViewBuffer||t?.phaseVolumeReceiptControlBuffer==null||t?.phaseVolumeMomentBuffer==null||t?.phaseVolumeReceipt?.mechanicsFieldView!==r||t?.phaseVolumeMoment?.mechanicsFieldView!==r||t?.phaseVolumeReceipt?.phaseVolumeMoment!==t.phaseVolumeMoment||t?.phaseVolumeReceipt?.controlBuffer!==t.phaseVolumeReceiptControlBuffer||t?.phaseVolumeMoment?.momentBuffer!==t.phaseVolumeMomentBuffer||!Number.isSafeInteger(t?.fieldCapacity)||t.fieldCapacity<1||t.fieldCapacity!==t.phaseVolumeReceipt?.fieldCapacity||t.fieldCapacity!==r?.fieldCapacity||!fi(e,t)||!Object.is(n,e.chartId)||!R(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device))throw $(`Gas pressure mechanics binding requires the exact live S9-A/S9-B field, epoch, chart, level, and grid used by its v4 producer`);return mi(e,t)}function gi(e){let t=e.spatialGeneration?.execution,n=t?.layout;if(t?.generationId!==e.spatialGenerationId||t?.directoryBuffer==null||!n||!Number.isSafeInteger(n.wordLength)||n.wordLength<1||!Number.isSafeInteger(n.cellCapacity)||n.cellCapacity<1)throw $(`Gas pressure mechanics binding lost its exact sorted gas directory`);return Object.freeze({schema:t.directorySchema??n.schema??null,abiVersion:t.directoryAbiVersion??t.abiVersion??null,generationId:e.spatialGenerationId,capacityWords:n.wordLength,byteLength:n.byteLength,cellCapacity:n.cellCapacity,cellKeysOffsetWords:n.cellKeysOffsetWords,cellOffsetsOffsetWords:n.cellOffsetsOffsetWords,cellMembersOffsetWords:n.cellMembersOffsetWords,memberToCellOffsetWords:n.particleToCellOffsetWords??n.physicalToCellPlusOneOffsetWords??null})}function _i(e,t){if(e.length!==si.length||e.some((e,t)=>e.binding!==si[t]||Reflect.ownKeys(e.resource).length!==1||!Object.hasOwn(e.resource,`buffer`)))return!1;let n=new Map(e.map(e=>[e.binding,e.resource.buffer]));return n.get(0)===t.mechanicsFieldViewBuffer&&n.get(1)===t.phaseVolumeReceiptControlBuffer&&n.get(2)===t.phaseVolumeMomentBuffer}function vi(e,t={}){let n=ti(e),r=ai(n,`schroeder-spatial-gas-pressure-boundary`);try{let{device:e,bindGroupLayout:i,publicEntries:a,phaseVolumeAuthority:o,chartId:s}=di(t);if(e!==n.device)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_DEVICE_MISMATCH`,`Gas pressure mechanics authority belongs to another WebGPU device`);if(!Number.isInteger(s)||s<0||s>An)throw $(`Gas pressure mechanics chartId must be an exact non-negative f32 integer`);let c=hi(n,o,s),l=ii(a,e,ci).slice().sort((e,t)=>e.binding-t.binding);if(!_i(l,o))throw $(`Gas pressure mechanics public bindings must be exactly 0/1/2/5/7 with the admitted mechanics field and S9-A/S9-B buffers`);if(!i||typeof i!=`object`&&typeof i!=`function`)throw TypeError(`bindGroupLayout must be a WebGPU layout object`);if(typeof e?.createBindGroup!=`function`)throw TypeError(`device.createBindGroup must be a function`);let u=gi(n),d=zn.get(r);if(c.mode===`chain-adjoint`){let t=n.pressureMechanicsFamily;d.familyIndex=c.familyIndex,c.familyIndex<t.fields.length-1&&(d.queueOrderedCleanup=()=>{if(t.closed||t.failed||t.completed!==c.familyIndex||n.activePressureConsumerReceipt!==r||d.state!==`borrowed`||d.projectionPrepared!==!0)throw $(`Pressure family member retirement is stale`);return!0},d.queueOrderedCleanupClaim=ie(tr,e,{producerOutput:r,cleanup:d.queueOrderedCleanup}))}let f=c.coefficientBuffer??c.parentFieldView?.parentFieldViewBuffer??n.spatialGeneration.execution.directoryBuffer,p=ue(e,{label:typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?`ulg-sph-gas-pressure-mechanics-cached`:`ulg-sph-gas-pressure-mechanics-${n.executionGeneration}`,layout:i,entries:[...l,{binding:3,resource:{buffer:n.slot.gasPressureCellsBuffer}},{binding:4,resource:{buffer:n.spatialGeneration.execution.directoryBuffer,offset:0,size:n.spatialGeneration.execution.layout.byteLength}},{binding:6,resource:{buffer:n.slot.controlBuffer}},{binding:8,resource:c.parentFieldView?{buffer:f,offset:0,size:c.parentFieldView.layout.byteLength}:{buffer:f}}].sort((e,t)=>e.binding-t.binding)}),m=Object.freeze({schema:_n,status:`gas-pressure-mechanics-authority-borrowed`,receipt:r,deviceId:n.deviceId,executionGeneration:n.executionGeneration,storageGeneration:n.storageGeneration,epochIdentity:n.epochIdentity,chartId:n.chartId,level:c.targetField.selectedLevel,targetLevel:c.targetField.selectedLevel,gasLevel:n.level,crossLevelMappingMode:c.mode,fieldCapacity:o.fieldCapacity,gasPressureCellRowCapacity:n.capacity,gasPressureCellRowStrideFloats:12,gasDirectory:u,gasGridDims:n.spatialGasGrid.gridDims,gasGridNodeCount:n.spatialGasGrid.gridNodeCount,gasGridShift:n.spatialGasGrid.gridShift,gasGridSpacingM:n.spatialGasGrid.gridSpacingM,gasGridOriginM:n.boxMinM,gasGridMaxM:n.boxMaxM,gasControlVolumeDescriptor:n.gasControlVolumeDescriptor,targetGridDims:Object.freeze([...Array.from(c.targetField.gridDims||[])]),targetGridNodeCount:c.targetField.gridNodeCount,targetGridShift:c.targetField.gridShift,targetGridSpacingM:Math.fround(c.targetField.gridSpacingM),parentGenerationId:c.mode===`chain-adjoint`?o.generationId:c.parentFieldView?.generationId??0,parentCompletionOrdinal:c.completionOrdinal??c.parentFieldView?.completionOrdinal??0,parentFieldCapacity:c.mode===`chain-adjoint`?o.fieldCapacity:c.parentFieldView?.parentFieldCapacity??0,parentFieldWordCapacity:c.mode===`chain-adjoint`?64+o.fieldCapacity:c.parentFieldView?.capacityWords??0});return Bn.set(m,{binding:m,receipt:r,record:n,device:e,bindGroup:p,paramsBuffer:l.find(e=>e.binding===7).resource.buffer,bindCount:0}),m}catch(e){throw Ci(r),e}}function yi(e,{device:t,passEncoder:n,bindGroupIndex:r=0}={}){let i=Bn.get(e),a=zn.get(i?.receipt);if(!i||i.binding!==e||i.device!==t||a?.record!==i.record||a?.receipt!==i.receipt||a?.consumerKind!==`schroeder-spatial-gas-pressure-boundary`||a?.state!==`borrowed`||i.record.activePressureConsumerReceipt!==i.receipt)throw Q(`ERR_SPH_GAS_PRESSURE_MECHANICS_AUTHORITY_BINDING_INVALID`,`Gas pressure mechanics binding requires its exact live same-device handle`);if(!Number.isInteger(r)||r<0||r>4294967295)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_BIND_GROUP_INDEX_INVALID`,`Gas pressure mechanics bindGroupIndex must be a u32`);let o=n?.setBindGroup;if(typeof o!=`function`)throw TypeError(`passEncoder.setBindGroup must be a function`);return o.call(n,r,i.bindGroup),i.bindCount+=1,a.bindCount+=1,!0}function bi(e,t){let n=zn.get(e),r=n?.record;if(!r||n.receipt!==e||n.state!==`borrowed`||n.bindCount<1||r.activePressureConsumerReceipt!==e||r.device!==t)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_RECEIPT_INVALID`,`Gas pressure queue claim requires its exact borrowed receipt and device`);if(Xr(r),r.pressureMechanicsFamily&&(n.projectionPrepared!==!0||r.pressureMechanicsFamily.failed||r.pressureMechanicsFamily.closed||n.familyIndex!==r.pressureMechanicsFamily.completed))throw $(`Pressure family member lacks its original prepared projection`);return n.queueOrderedCleanupClaim??r.queueOrderedCleanupClaim}function xi(e,t,n){let r=zn.get(e),i=r?.record;if(!i||r.receipt!==e||r.state!==`borrowed`||i.activePressureConsumerReceipt!==e||i.device!==t)return!1;Xr(i);try{D(t,r.queueOrderedCleanup??i.queueOrderedCleanup,{queueOrderedFinalConsumer:n,producerClaim:r.queueOrderedCleanupClaim??i.queueOrderedCleanupClaim,producerOutput:r.queueOrderedCleanupClaim?e:i.gasCellSource,producerFamily:er})}catch(e){throw i.terminal&&(r.state=`terminal`),e}r.state=`submitted`,i.activePressureConsumerReceipt=null;let a=i.pressureMechanicsFamily;return a&&(a.completed++,i.queueOrderedRetirementMode=null),i.pressureConsumerSubmitted=!a||a.completed===a.fields.length,i.pressureConsumerSubmitCount+=1,!0}function Si(e){let t=zn.get(e),n=t?.record;return!n||n.pressureMechanicsFamily||t.receipt!==e||t.state!==`borrowed`||n.activePressureConsumerReceipt!==e||n.terminal||n.released||n.releasePromise||n.slot.ownerToken!==n.ownerToken||n.slot.retainedExecution!==n.execution?!1:(t.state=`submitted`,n.activePressureConsumerReceipt=null,n.pressureConsumerSubmitted=!0,n.pressureConsumerSubmitCount+=1,!0)}function Ci(e){let t=zn.get(e),n=t?.record;return!n||t.receipt!==e||t.state!==`borrowed`||n.activePressureConsumerReceipt!==e?!1:(t.state=`abandoned`,t.queueOrderedCleanupClaim&&le(t.queueOrderedCleanupClaim,n.device,{producerOutput:e,cleanup:t.queueOrderedCleanup}),n.pressureMechanicsFamily&&(n.pressureMechanicsFamily.failed=!0),n.activePressureConsumerReceipt=null,n.queueOrderedRetirementMode=null,n.pressureConsumerAbandonCount+=1,!0)}function wi(e,t,n=null){let r=zn.get(e),i=r?.record;return!i||r.receipt!==e||r.state!==`borrowed`||i.activePressureConsumerReceipt!==e||i.device!==t?!1:(r.state=`terminal`,i.activePressureConsumerReceipt=null,i.pressureConsumerSubmitted=!0,i.pressureConsumerSubmitCount+=1,i.releaseError=typeof n==`string`&&n.length>0?n:`queue.submit failed with unknown acceptance`,i.quarantined=!0,i.terminal=!0,i.slot.terminal=!0,i.status=`spatial-gas-ledger-eos-pressure-consumer-submit-failure-quarantined`,!0)}async function Ti({device:t,retainedProductEventSource:n=null,residentProductMass:r=null,productEventBuffer:i=null,productEventRowCount:o=null,productEventStrideFloats:s=null,sphParticleUpload:c=null,mlsMpmParticleUpload:l=null,particleStateBuffer:u=null,particleThermoBuffer:d=null,particleCount:f=null,particleStateStrideFloats:p=null,particleThermoStrideFloats:m=null,schroederLevelAssignment:h=null,epochIdentity:g=null,schroederSpatialEpochGeneration:_=null,aerosolFamily:v=void 0,spatialGasGrid:y=null,boxMinM:b=[0,0,0],boxMaxM:x=null,spatialGasCellSizeM:S=null,spatialGasSupportVolumeFallbackM3:ee=0,fallbackTemperatureK:w=293.15,ambientPressurePa:te=0,gasConstantJPerMolK:T=8.31446261815324,chartId:ne=0,level:re=0,laneId:E=`sph-spatial-gas-ledger-eos`,diagnosticsMode:D=Cn,speciesDiagnostics:ae=null,authenticateParticleProductSource:O=!1,sourceFamilyConsumerLease:oe=null,postMechanicsGasSource:k=null,schroederParticleContinuation:se=null,caloricAuthority:ce=null,caloricThermalMaterialTable:ue=null}={}){if(!t?.createBuffer||!t?.createCommandEncoder||!t?.queue?.writeBuffer||!t?.queue?.submit)throw TypeError(`runSphSpatialGasLedgerEosRetainedWebGpu requires a WebGPU-like device and queue`);let A=me({scope:`sph-spatial-gas-ledger-eos-retained`}),j=null,fe=!1,M=null,he=()=>{M&&=(M.release(),null)},P=()=>pe([{source:`retained-spatial-gas-eos`,telemetry:A.snapshot()},...j?[{source:`schroeder-spatial-generation`,telemetry:j}]:[]],{scope:`sph-spatial-gas-ledger-eos-retained`}),F=(e,t,n={})=>(he(),{...kr(e,t,n),...P()}),I=v;try{if(c!=null){let e=De(c);if(v!==void 0&&v!==e)throw TypeError(`EOS aerosol input conflicts with the supplied particle upload family`);I=e}}catch(e){return F(`spatial-gas-ledger-eos-rejected-aerosol-source`,e.message)}if(D!==`none`&&D!==`full-spatial-gas-oracle`)return F(`spatial-gas-ledger-eos-rejected-diagnostics-mode`,`Unsupported diagnostics mode: ${D}`);let L=Ar(g);if(L.error)return F(`spatial-gas-ledger-eos-rejected-epoch-identity`,L.error.message);let R=await Mr({device:t,retainedProductEventSource:n,residentProductMass:r,productEventBuffer:i,productEventRowCount:o,productEventStrideFloats:s});if(R.error)return{...R.error,...P()};if(se!=null&&k==null&&c!=null)try{M=(await import(`./schroederFusedFineSubstepGpu-sH3IqOZn.js`).then(e=>e.U)).acquireSchroederCanonicalParticleExactMassRead(t,se,{sphParticleUpload:c,mlsMpmParticleUpload:l})}catch(e){return F(`spatial-gas-ledger-eos-rejected-particle-source-lifecycle`,e instanceof Error?e.message:String(e))}let z=Nr({device:t,sphParticleUpload:c,mlsMpmParticleUpload:l,particleStateBuffer:u,particleThermoBuffer:d,particleCount:f,particleStateStrideFloats:p,particleThermoStrideFloats:m,schroederSpatialEpochGeneration:_,schroederLevelAssignment:h,deferLifecycleToCurrentPair:k!=null||M!=null});if(z.error)return he(),{...z.error,...P()};if(R.present!==!0&&z.present!==!0)return F(`spatial-gas-ledger-eos-rejected-empty-source-domain`,`At least one exact product-event or particle candidate source is required`);if(R.present===!0&&z.present===!0&&(R.buffer===z.stateBuffer||R.buffer===z.thermoBuffer))return F(`spatial-gas-ledger-eos-rejected-cross-family-buffer-alias`,`Product-event, particle-state, and particle-thermo sources must use distinct exact ABI buffers`);let ve=R.present===!0?Math.min(R.rowCount,Math.max(4096,R.liveRowCountUpperBound)):0,B=ve+z.particleCount;if(!Number.isSafeInteger(B)||B<1||B>An)return F(`spatial-gas-ledger-eos-rejected-union-capacity`,`Combined gas candidate count must be in [1, ${An}]`,{productCandidateCapacity:ve,particleCount:z.particleCount,candidateCount:Number.isFinite(B)?B:null});let be=B,V;try{V=qt(ae,t,cr(be))}catch(e){return F(`spatial-gas-ledger-eos-rejected-species-diagnostic`,e.message)}let xe=jr(y,_);if(xe.error)return F(`spatial-gas-ledger-eos-rejected-spatial-grid`,xe.error.message);let Se,Ce,we,Te,Ee,Oe,ke,Ae,je,Me;try{if(Ce=or(ee,`spatialGasSupportVolumeFallbackM3`),Se=ar(S??xe.gridSpacingM,`spatialGasCellSizeM`),!Object.is(Se,xe.gridSpacingM))throw TypeError(`spatialGasCellSizeM must equal the selected SS occupancy spacing`);if(we=ar(w,`fallbackTemperatureK`),Te=ar(T,`gasConstantJPerMolK`),Ee=ir(ne,`chartId`),Ee>An)throw RangeError(`chartId exceeds exact f32 integer identity`);if(Oe=Number(re),!Number.isInteger(Oe)||Oe<-16777215||Oe>An)throw RangeError(`level exceeds exact f32 signed integer identity`);if(Oe!==xe.selectedLevel)throw TypeError(`spatial gas level must equal the selected SS occupancy level`);if(!Array.isArray(b)&&!ArrayBuffer.isView(b)||!Array.isArray(x)&&!ArrayBuffer.isView(x)||b.length!==3||x.length!==3)throw TypeError(`boxMinM and boxMaxM must be array-like vec3 values`);if(ke=Object.freeze(Array.from(b,(e,t)=>(sr(e,`boxMinM[${t}]`),Number(e)))),Ae=Object.freeze(Array.from(x,(e,t)=>(sr(e,`boxMaxM[${t}]`),Number(e)))),Ae.some((e,t)=>!(e>ke[t])))throw RangeError(`boxMaxM must be strictly greater than boxMinM on every axis`);je=a({...xe,chartId:Ee,selectedLevel:Oe,boxMinM:ke,boxMaxM:Ae}),Me=ur(t,cr(be))}catch(e){return F(e?.code===`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DISPATCH_LIMIT`?`spatial-gas-ledger-eos-rejected-dispatch-limit`:`spatial-gas-ledger-eos-rejected-grid-contract`,e.message,e?.code===`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DISPATCH_LIMIT`?{errorCode:e.code,requiredWorkgroups:e.requiredWorkgroups,maxComputeWorkgroupsPerDimension:e.maxComputeWorkgroupsPerDimension}:{})}let Ne=wr([...R.present===!0?[R.source]:[],...z.present===!0&&k==null&&M==null?[z.source]:[]]);if(typeof Ne!=`function`)return F(`spatial-gas-ledger-eos-rejected-source-lifecycle`,`Unable to acquire every exact retained gas-candidate source borrow`);M&&=(Ne=Dr(Ne,M),null);let Pe=null;try{if(typeof O!=`boolean`||oe!=null&&!O&&!ce)throw TypeError(`Gas source-pair admission requires an explicit complete-source request`);if(O||ce!=null||k!=null){if(!z.present)throw TypeError(`A complete gas mixture must include its exact particle source`);if(R.present&&(R.rowCount!==R.source.productEventRowCount||R.strideFloats!==R.source.productEventStrideFloats||R.buffer!==R.source.productEventBuffer))throw TypeError(`A complete gas mixture cannot truncate or substitute its retained product history`);let e={device:t,sphParticleUpload:c,mlsMpmParticleUpload:l,residentProductMass:R.source,consumerLease:oe,epochIdentity:L,required:ce!=null,particleCount:z.particleCount};if(k!=null){if(oe!=null)throw TypeError(`A current private gas source cannot use a published source-family lease`);Pe=(await import(`./sphPostMechanicsGasStateGpu-BYmK4nx1.js`)).retainSphPostMechanicsGasSourcePair(k,{...e,generation:_,levelAssignment:h})}else Pe=Tr(e);Ne=Er(Ne,Pe)}}catch(e){return Ne(),F(`spatial-gas-ledger-eos-rejected-particle-product-pair`,e.message,{errorCode:e.code??null})}let Fe;try{Fe=ye(_,{consumerId:`${E}:gas-free-volume`})}catch(e){return Ne(),F(`spatial-gas-ledger-eos-rejected-spatial-generation-lease`,e instanceof Error?e.message:String(e),{errorCode:e?.code??null})}let Ie;try{Ie=await xr(t,be,{onBeforeBackpressureAwait:()=>{A.recordAwaitedBackpressureHostQueueFence(1,`spatial-gas-arena-release-backpressure`)}})}catch(e){return Ne(),ge(Fe,{discardedEncoder:!0}),F(e.code===`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_ARENA_BACKPRESSURE`?`spatial-gas-ledger-eos-backpressure`:`spatial-gas-ledger-eos-rejected-arena`,e.message,{errorCode:e.code??null})}let{runtime:Le,slot:H,capacity:U,backpressureWaited:Re,backpressureWaitCount:ze}=Ie,Be=H.ownerToken,Ve=ir(Be.serial,`spatial gas execution generation`,{positive:!0}),He=!1,Ue=!1,We=null,W=null,G=null,Ge=0,Ke=null,qe=null,Je=null,K=null,Ye=null;try{if(Pe?.validate(),R.exactHistoryLayout){if(!c?.identityBuffer)throw TypeError(`Exact gas history requires its associated particle identity`);let e=(await import(`./sphMlsMpmGpuStep-ConGDtFx.js`).then(e=>e.S)).acquireResidentProductExactHistoryRead(R.source,{device:t,identityBuffer:c.identityBuffer}),n=new Set,r=!1;Ne=Er(Ne,{isReleased:()=>r,canReleaseQueueOrdered:()=>(e.validate(),!0),release:()=>{if(r)return!0;Ye&&Fn.delete(Ye);for(let e of n)e.destroy(),n.delete(e);return e.release(),r=!0,!0}}),K=await de({device:t,source:e,allocate:e=>{let r=t.createBuffer(e);return n.add(r),r}})}ce!=null&&(qe=await $n(),Pe.validate(),Je=qe.resolveSphSpatialGasCaloricAuthority(ce,{thermalMaterialTable:ue}),Or(t,H,Je.records));let n=Ur(t,K!=null),r=K?.outputBuffer??(R.present===!0?R.buffer:z.stateBuffer),i=K?.outputBuffer.size??(R.present===!0?R.requiredBytes:z.stateRequiredBytes),a=K?kn:R.strideFloats,o=K?[{binding:9,resource:{buffer:K.validationBuffer}}]:[],s=z.present===!0?z.stateBuffer:R.buffer,u=z.present===!0?z.stateRequiredBytes:R.requiredBytes,d=z.present===!0?z.thermoBuffer:R.buffer,f=z.present===!0?z.thermoRequiredBytes:R.requiredBytes;t.queue.writeBuffer(H.controlBuffer,0,Fr({executionGeneration:Ve,storageGeneration:L.storageGeneration,sourceCapacity:U,gasControlVolumeDescriptor:je})),t.queue.writeBuffer(H.paramsBuffer,0,Pr({rowCount:R.rowCount,sourceCapacity:U,strideFloats:a,productSourcePresent:R.present===!0,productCandidateCapacity:ve,particleCount:z.particleCount,particleStateStrideFloats:z.stateStrideFloats,particleThermoStrideFloats:z.thermoStrideFloats,candidateCount:B,cellSizeM:Se,chartId:Ee,level:Oe,executionGeneration:Ve,fallbackTemperatureK:we,liveCountDescriptor:R.liveCountDescriptor,requireCompleteOccupancy:k!=null||K!=null}));let p=Gr(t,`${H.label}-adapter-classify-bind-group`,n.classify.bindGroupLayout,[...o,{binding:0,resource:{buffer:r,offset:0,size:i}},{binding:1,resource:{buffer:H.candidateFlagsBuffer}},{binding:5,resource:{buffer:H.controlBuffer}},{binding:6,resource:{buffer:H.paramsBuffer}},{binding:7,resource:{buffer:s,offset:0,size:u}},{binding:8,resource:{buffer:d,offset:0,size:f}}]),m=Gr(t,`${H.label}-adapter-finalize-bind-group`,n.finalize.bindGroupLayout,[...o,{binding:1,resource:{buffer:H.candidateFlagsBuffer}},{binding:2,resource:{buffer:H.candidateOffsetsBuffer}},{binding:5,resource:{buffer:H.controlBuffer}},{binding:6,resource:{buffer:H.paramsBuffer}}]),g=Gr(t,`${H.label}-adapter-scatter-bind-group`,n.scatter.bindGroupLayout,[...o,{binding:0,resource:{buffer:r,offset:0,size:i}},{binding:1,resource:{buffer:H.candidateFlagsBuffer}},{binding:2,resource:{buffer:H.candidateOffsetsBuffer}},{binding:3,resource:{buffer:H.compactRowsBuffer}},{binding:4,resource:{buffer:H.activeNodeBuffer}},{binding:5,resource:{buffer:H.controlBuffer}},{binding:6,resource:{buffer:H.paramsBuffer}},{binding:7,resource:{buffer:s,offset:0,size:u}},{binding:8,resource:{buffer:d,offset:0,size:f}}]),v=t.createCommandEncoder({label:`${H.label}-adapter-encoder`});if(K?.encode(v),R.liveCountDescriptor){if(typeof v.copyBufferToBuffer!=`function`)throw Error(`GPU-count product history requires device-side gas source-count propagation`);v.copyBufferToBuffer(R.liveCountDescriptor.controlBuffer,R.liveCountDescriptor.controlOffsetBytes,H.paramsBuffer,0,R.liveCountDescriptor.controlPrefixByteLength)}let y=v.beginComputePass({label:`${H.label}-adapter-classify-pass`});y.setPipeline(n.classify.pipeline),y.setBindGroup(0,p),y.dispatchWorkgroups(Me),y.end();let b=H.compactionScan.prepare({inputBuffer:H.candidateFlagsBuffer,outputBuffer:H.candidateOffsetsBuffer,elementCount:U});H.compactionScan.encodePrepared(v,b,{labelPrefix:`${H.label}-adapter-candidate`}),Ge=b.encodedDispatchCount;let x=v.beginComputePass({label:`${H.label}-adapter-finalize-pass`});x.setPipeline(n.finalize.pipeline),x.setBindGroup(0,m),x.dispatchWorkgroups(1),x.end();let S=v.beginComputePass({label:`${H.label}-adapter-scatter-pass`});S.setPipeline(n.scatter.pipeline),S.setBindGroup(0,g),S.dispatchWorkgroups(Me),S.end();let ee=v.finish();K?.validate(),Pe?.validate(),He=!0,t.queue.submit([ee]),Ue=!0;let w=Kr({slot:H,capacity:U,executionGeneration:Ve,epochIdentity:L,cellSizeM:Se,chartId:Ee,level:Oe});if(fe=!0,j=await _e({device:t,activeNodeList:w,particleCount:U,laneId:E,sourceFamily:En,allowPhaseVolumeOverlay:!1}),Pe?.validate(),qe&&!qe.validateSphSpatialGasCaloricAuthority(ce,{thermalMaterialTable:ue}))throw TypeError(`Gas caloric table changed during retained source construction`);if(j?.ready!==!0||j?.selected!==!0||j?.execution?.sourceBuffer!==H.activeNodeBuffer||j?.execution?.directoryBuffer==null||j?.execution?.logicalSourceCountAuthority!==w.logicalSourceCountAuthority||j?.source?.logicalSourceCountAuthority!==w.logicalSourceCountAuthority||j?.source?.positionEpoch!==L.positionEpoch||j?.source?.topologyEpoch!==L.topologyEpoch)return F(`spatial-gas-ledger-eos-rejected-spatial-generation`,j?.reason||`The gas source-family SS directory was not retained and generation-bound`,{cleanupScheduled:!0,cleanupPromise:qr({device:t,slot:H,ownerToken:Be,spatialGeneration:j,schroederSpatialEpochGeneration:_,generationConsumerLease:Fe,gasFreeVolumeRuntime:We,gasFreeVolumeExecution:W,releaseSourceBorrow:Ne,readbackTelemetry:A,workSubmitted:He}),spatialGenerationStatus:j?.status??null});let T=_.mechanicsLevelViews,ne=T[0].mechanicsFieldView.fieldCapacity,re=T.length>1?T.at(-1).mechanicsFieldView.fieldCapacity:0;We=br({runtime:Le,device:t,cellCapacity:j.execution.layout.cellCapacity,fineFieldCapacity:ne,coarseFieldCapacity:re,nativeFieldCapacities:T.length>2?T.map(e=>e.mechanicsFieldView.fieldCapacity):null,parentFieldCapacities:T.length>2?_.mechanicsAdjacentLevelPairs.map(e=>e.parentFieldView.parentFieldCapacity):null,label:`${H.label}-gas-free-volume`});let ae=t.createCommandEncoder({label:`${H.label}-eos-encoder`});K&&(Ye=Object.freeze({}),Fn.set(Ye,Object.freeze({device:t,generation:_,encoder:ae,gasDirectory:j.execution,buffer:K.outputBuffer,validationBuffer:K.validationBuffer,descriptor:R.liveCountDescriptor,validate:()=>{if(!Fn.has(Ye))throw TypeError(`Gas history input retired`);if(K.validate(),Pe?.validate(),!N(_,{device:t,levelAssignment:h,sphParticleUpload:c,mlsMpmParticleUpload:l}))throw TypeError(`Gas history input lost its original particle occupancy generation`);return!0}}))),W=Tt(We,ae,{gasDirectory:j.execution,generationReadFamily:Fe,aerosolFamily:I,retainedHistoryInput:Ye,grid:{...xe,chartId:Ee},chartId:Ee,boxMinM:ke,boxMaxM:Ae,gasControlVolumeDescriptor:je});let O=e(t),oe=typeof t?.limits?.maxStorageBuffersPerShaderStage==`number`?t.limits.maxStorageBuffersPerShaderStage:0,se=!!(O.active&&O.atlasBuffer&&oe>=(qe?10:8)),le=Wr(t,qe,se);t.queue.writeBuffer(H.paramsBuffer,0,Ir({sourceCapacity:U,executionGeneration:Ve,generation:j,gasFreeVolume:W,gasConstantJPerMolK:Te,cellSizeM:Se,fallbackTemperatureK:we,ambientPressurePa:Number.isFinite(Number(te))&&Number(te)>0?Number(te):0,chartId:Ee,level:Oe,gasControlVolumeDescriptor:je}));let pe=[{binding:0,resource:{buffer:H.compactRowsBuffer}},{binding:1,resource:{buffer:j.execution.directoryBuffer}},{binding:2,resource:{buffer:H.gasPressureCellsBuffer}},{binding:3,resource:{buffer:H.paramsBuffer}},{binding:4,resource:{buffer:H.controlBuffer}},...se?[{binding:10,resource:{buffer:O.atlasBuffer}}]:[],{binding:11,resource:{buffer:H.gasMixtureMomentsBuffer}}];qe&&pe.push({binding:12,resource:{buffer:H.caloricTableBuffer}},{binding:13,resource:{buffer:H.caloricRowsBuffer}}),ae.copyBufferToBuffer(j.execution.consumerDispatchBuffer,0,H.controlBuffer,Y.EOS_AGGREGATE_DISPATCH_X*jn,3*jn),ae.copyBufferToBuffer(j.execution.consumerDispatchBuffer,0,H.controlBuffer,Y.EOS_GRADIENT_DISPATCH_X*jn,3*jn);let M=Math.ceil(Math.max(0,Number(j.execution.cellCapacity)||0)/64),he=M>0&&M<=(Number(t?.limits?.maxComputeWorkgroupsPerDimension)||65535)&&globalThis.__ulgForceIndirectFieldConsumers!==!0,ge=e=>he?e.dispatchWorkgroups(M):e.dispatchWorkgroupsIndirect(j.execution.consumerDispatchBuffer,0),ye=ae.beginComputePass({label:`${H.label}-eos-aggregate-pass`});ye.setPipeline(le.aggregate.pipeline),G=zt(W,null,{device:t,encoder:ae,pass:`aggregate`,passEncoder:ye,bindGroupLayout:le.aggregate.bindGroupLayout,bindGroupIndex:0,publicEntries:pe}).receipt,ge(ye),ye.end();let be=ae.beginComputePass({label:`${H.label}-eos-gradient-pass`});be.setPipeline(le.gradient.pipeline),zt(W,G,{device:t,encoder:ae,pass:`gradient`,passEncoder:be,bindGroupLayout:le.gradient.bindGroupLayout,bindGroupIndex:0,publicEntries:pe}),ge(be),be.end();let De=ae.beginComputePass({label:`${H.label}-eos-finalizer-pass`});De.setPipeline(le.finalize.pipeline),zt(W,G,{device:t,encoder:ae,pass:`finalize`,passEncoder:De,bindGroupLayout:le.finalize.bindGroupLayout,bindGroupIndex:0,publicEntries:pe}),De.dispatchWorkgroups(1),De.end();let Ie=Jt({device:t,slot:H,allocate:fr,encoder:ae,eosEntries:pe.filter(e=>e.binding<10),eosWgsl:Vr,options:V,productBuffer:r,productByteLength:i,productCapacity:ve,productStride:a,particleCount:z.particleCount,dispatch:Me});if(Bt(G,t)!==!0)throw Error(`gas free-volume EOS authority did not submit its exact execution`);let Xe=C(t),Ze=U*vn*X,Qe=U*12*X,$e=Object.freeze({...L}),et=R.present===!0?z.present===!0?`mixed`:`product-event-only`:`particle-only`,tt={schema:fn,status:`retained-spatial-gas-ledger-source-submitted`,ready:!0,deviceId:Xe,sourceFamily:En,sourceMode:et,particleProductSourcePaired:Pe!=null,caloricMemberAdmissionEnabled:qe!=null,exchangeIntervalAdmitted:!1,positionAuthority:Tn,sourceProductEventRowCount:R.rowCount,sourceProductEventCandidateCapacity:ve,sourceProductEventStrideFloats:R.strideFloats,sourceParticleCount:z.particleCount,sourceParticleStateStrideFloats:z.stateStrideFloats,sourceParticleThermoStrideFloats:z.thermoStrideFloats,gasCandidateUnionCount:B,gasCandidateUnionOrder:`unplaced-product-event-prefix-then-phase-pure-particle-prefix`,compactSpatialGasRowCapacity:U,compactSpatialGasRowCountHostKnown:!1,compactSpatialGasRowStrideFloats:vn,compactSpatialGasRowByteLength:Ze,activeNodeRowCapacity:U,activeNodeRowStrideFloats:16,gasAuthorityControlSchema:`peercompute.ulg.sph-spatial-gas-authority-control.v4`,gasAuthorityControlByteLength:bn,gasAuthorityControlMagic:yn,gasAuthorityControlVersion:4,gasAuthorityControlOffsets:Y,gasControlVolumeDescriptor:je,executionGeneration:Ve,storageGeneration:L.storageGeneration,spatialEpochGenerationId:j.execution.generationId,spatialEpochDirectoryByteLength:j.execution.layout.byteLength,gasFreeVolumeSchema:W.gasFreeVolumeSchema,gasFreeVolumeAerosol:W.aerosol,gasFreeVolumeGeneration:W.gasFreeVolumeGeneration,gasFreeVolumeCellCapacity:W.gasFreeVolumeCellCapacity,gasFreeVolumeRowStrideFloats:W.gasFreeVolumeRowStrideFloats,epochIdentity:$e,spatialGasCellSizeM:Se,spatialGasSupportVolumeFallbackM3:Ce,sourceValidityAuthority:`gpu-compacted-logical-prefix-inside-authenticated-capacity-allocation`,consumerAccessProtocol:`same-device-exact-opaque-retained-gpu-authority.v6`,lifecycleOwner:`spatial-gas-ledger-eos-final-consumer-owner`,finalConsumerReleaseRequired:!0,diagnosticsMode:D},nt={schema:pn,status:`retained-gas-cell-eos-source-submitted`,ready:!0,deviceId:Xe,gasPressureCellRowCapacity:U,pressureInterfaceGasPressureCellRowCapacity:U,pressureInterfaceGasPressureCellRowStrideFloats:12,pressureInterfaceGasPressureCellRowByteLength:Qe,pressureInterfaceGasPressureCellRowsBufferRetained:!0,gasPressureCellRowsBufferBorrowed:!1,gasAuthorityControlSchema:`peercompute.ulg.sph-spatial-gas-authority-control.v4`,gasAuthorityControlByteLength:bn,gasAuthorityControlMagic:yn,gasAuthorityControlVersion:4,gasAuthorityControlOffsets:Y,gasPressureCellLogicalCountAuthority:`gas-authority-control-ready-pressure-count-u32`,gasControlVolumeDescriptor:je,executionGeneration:Ve,storageGeneration:L.storageGeneration,epochIdentity:$e,gasPressureCellCountAuthority:`gpu-authenticated-directory-header-cell-count-with-zero-sealed-capacity-tail`,sourceSpatialGasLedgerGenerationId:j.execution.generationId,gasFreeVolumeSchema:W.gasFreeVolumeSchema,gasFreeVolumeGeneration:W.gasFreeVolumeGeneration,gasFreeVolumeSourceGeneration:W.sourceGeneration,gasFreeVolumeStorageGeneration:W.storageGeneration,gasFreeVolumePressureDenominatorAuthority:`same-generation-condensed-occupancy-free-volume-sidecar`,gasFreeVolumeAerosol:W.aerosol,pressureInterfaceGasPressureCellVolumeWord11Authority:`free-volume-m3-not-parcel-represented-volume`,pressureFieldMode:`local-gas-cell-pressure-gradient`,pressureFieldResolution:`schroeder-spatial-directory-cells`,localPressureGradientReady:!1,localPressureGradientStatus:`gpu-authenticated-readiness-in-authority-control-buffer`,gasCellFieldSnapshot:null,hostMaterialized:!1,eosPressureClosure:`ideal-gas-law-per-directory-cell-authoritative-free-volume`,scientificValidation:!1,gasValidation:!1,fullPhysicsValidation:!1,consumerAccessProtocol:`same-device-exact-opaque-retained-gpu-authority.v6`,finalConsumerReleaseRequired:!0},rt={schema:mn,status:`spatial-gas-ledger-eos-gpu-submitted`,reason:null,ready:!0,selected:!0,backend:`webgpu-retained-same-device`,deviceId:Xe,sourceMode:et,particleProductSourcePaired:Pe!=null,caloricMemberAdmissionEnabled:qe!=null,exchangeIntervalAdmitted:!1,productEventRowCount:R.rowCount,productEventCandidateCapacity:ve,productEventStrideFloats:R.strideFloats,particleCount:z.particleCount,particleStateStrideFloats:z.stateStrideFloats,particleThermoStrideFloats:z.thermoStrideFloats,gasCandidateUnionCount:B,compactSpatialGasRowCapacity:U,compactSpatialGasRowCountHostKnown:!1,compactSpatialGasRowStrideFloats:vn,compactSpatialGasRowByteLength:Ze,spatialGasLedgerRowsBufferRetained:!0,spatialGasLedgerRowsBufferBorrowed:!1,spatialGenerationId:j.execution.generationId,gasPressureCellRowCapacity:U,pressureInterfaceGasPressureCellRowCapacity:U,pressureInterfaceGasPressureCellRowStrideFloats:12,pressureInterfaceGasPressureCellRowByteLength:Qe,pressureInterfaceGasPressureCellRowsBufferRetained:!0,gasAuthorityControlSchema:`peercompute.ulg.sph-spatial-gas-authority-control.v4`,gasAuthorityControlByteLength:bn,gasAuthorityControlMagic:yn,gasAuthorityControlVersion:4,gasAuthorityControlOffsets:Y,executionGeneration:Ve,storageGeneration:L.storageGeneration,epochIdentity:$e,retainedSpatialGasLedgerSourceSchema:fn,retainedSpatialGasLedgerSourceStatus:tt.status,retainedSpatialGasLedgerSourceReady:!0,retainedSpatialGasLedgerSource:tt,retainedGasCellFieldSourceSchema:pn,retainedGasCellFieldSourceStatus:nt.status,retainedGasCellFieldSourceReady:!0,retainedGasCellFieldSource:nt,spatialGasSpeciesLedger:null,speciesDiagnostics:Ie,gasCellFieldSnapshot:null,normalHotLoopReadbackFree:!0,compactSpatialGasReadbackPerformed:!1,compactSpatialGasReadbackByteLength:0,gasCellEosReadbackPerformed:!1,gasCellEosReadbackByteLength:0,mapAsyncCount:0,hostMaterializedRowCount:0,queueCompletionFenceWaited:!1,queueCompletionStatus:`queue-submitted-no-host-wait`,queueCompletionMethod:`same-device-queue-order`,adapterDispatchCount:3+Ge,adapterDirectDispatchCount:3,adapterScanDispatchCount:Ge,spatialDirectoryBuildCount:1,gasFreeVolumeBuildCount:1,gasFreeVolumeAerosol:W.aerosol,gasControlVolumeDescriptor:je,gasFreeVolumeProjectionScaling:`quadratic-capacity-node-scatter-at-most-eight-primal-cell-targets`,privateSpatialLookupBuildCount:0,exhaustiveSpatialScanCount:0,eosDispatchCount:3,eosIndirectDispatchCount:2,eosFinalizerDispatchCount:1,arenaCapacity:U,arenaIndex:H.arenaIndex,arenaBackpressureWaited:Re,arenaBackpressureWaitCount:ze,arenaBufferReuseCount:Le.reuseCount,diagnosticsMode:D,failClosed:!0,...P()},it=me({scope:`sph-spatial-gas-ledger-eos-final-consumer-cleanup`}),at={execution:rt,spatialSource:tt,gasCellSource:nt,device:t,deviceId:Xe,runtime:Le,slot:H,ownerToken:Be,spatialGeneration:j,schroederSpatialEpochGeneration:_,generationConsumerLease:Fe,gasFreeVolumeRuntime:We,gasFreeVolumeExecution:W,capacity:U,executionGeneration:Ve,spatialGenerationId:j.execution.generationId,storageGeneration:L.storageGeneration,epochIdentity:$e,chartId:Ee,level:Oe,spatialGasGrid:xe,gasConstantJPerMolK:Te,boxMinM:ke,boxMaxM:Ae,gasControlVolumeDescriptor:je,productSource:R.source,particleSource:z.source,selectedMechanicsFieldView:T[T.length-1].mechanicsFieldView,releaseSourceBorrow:Ne,deferredCleanupReadbackTelemetry:it,particleProductSourcePair:Pe,caloricModule:qe,caloricAuthority:ce,caloricThermalMaterialTable:ue,productEventLiveCountDescriptor:R.liveCountDescriptor??null,activeExchangeOperation:null,exchangeCandidateIssued:!1,releaseAttempted:!1,releaseError:null,queueOrderedRetirementOperationResults:Object.freeze([]),releasePromise:null,released:!1,quarantined:!1,terminal:!1,oracleDiagnostics:null,speciesDiagnostics:Ie,activePressureConsumerReceipt:null,pressureMechanicsFamily:null,pressureConsumerSubmitted:!1,pressureConsumerBindCount:0,pressureConsumerSubmitCount:0,pressureConsumerAbandonCount:0,queueOrderedRetirementMode:null,queueOrderedCleanupClaim:null,queueOrderedCleanup:null,status:`spatial-gas-ledger-eos-retained-for-final-consumer`};return at.queueOrderedCleanup=()=>Qr(at),at.queueOrderedCleanupClaim=ie(tr,t,{producerOutput:nt,cleanup:at.queueOrderedCleanup}),Ke=at,H.pendingFailure=null,H.retainedExecution=rt,Yr(rt,tt,nt,at),Object.freeze(tt),Object.freeze(nt),D===`full-spatial-gas-oracle`&&(at.oracleDiagnostics=await Ri(rt)),Object.freeze(rt)}catch(e){if(Ke?.queueOrderedCleanupClaim)try{le(Ke.queueOrderedCleanupClaim,t,{producerOutput:Ke.gasCellSource,cleanup:Ke.queueOrderedCleanup})}catch{}G&&Rt(G),fe&&!j&&A.markUnknown(`schroeder-spatial-generation-result-missing`);let n=qr({device:t,slot:H,ownerToken:Be,spatialGeneration:j,schroederSpatialEpochGeneration:_,generationConsumerLease:Fe,gasFreeVolumeRuntime:We,gasFreeVolumeExecution:W,releaseSourceBorrow:Ne,readbackTelemetry:A,workSubmitted:He});return F(`spatial-gas-ledger-eos-rejected-submit`,e instanceof Error?e.message:String(e),{errorCode:e?.code??null,adapterSubmissionAttempted:He,adapterSubmitted:Ue,spatialGenerationStatus:j?.status??null,cleanupScheduled:!0,cleanupPromise:n})}}async function Ei(e,t={}){let n=Pn.get(e);if(!n||n.execution!==e||!n.particleProductSourcePair||!n.caloricModule||n.exchangeCandidateIssued)throw TypeError(`Vapor/aerosol exchange requires an unused exact paired caloric EOS`);if(ti(n.gasCellSource),n.pressureMechanicsFamily)throw TypeError(`Vapor exchange cannot borrow a native pressure consumer family`);let r=Object.freeze({});n.activeExchangeOperation=r;let i=null,a=null,o=null,s=null,c=null,l=null,u=()=>{if(n.activeExchangeOperation!==r||n.terminal||n.released||n.releaseAttempted||n.releasePromise||n.slot.destroyed||n.slot.terminal||n.slot.ownerToken!==n.ownerToken||n.slot.retainedExecution!==e||n.pressureConsumerSubmitted||n.activePressureConsumerReceipt||n.spatialGeneration?.releaseScheduled||n.spatialGeneration?.released)throw TypeError(`Vapor/aerosol exchange lost its retained EOS owner`);n.particleProductSourcePair.validate(),n.caloricModule.validateSphSpatialGasCaloricAuthority(n.caloricAuthority,{thermalMaterialTable:n.caloricThermalMaterialTable})};try{if(u(),!t||Object.getPrototypeOf(t)!==Object.prototype||Reflect.ownKeys(t).some(e=>![`surfaceModels`,`edges`,`pressureWorkMode`,`rateModels`,`rateIntegration`,`rateSubsteps`,`transportPacketMode`].includes(e)))throw TypeError(`Exchange accepts only explicit surfaceModels and prescribed edges`);let e=e=>{let n=Object.getOwnPropertyDescriptor(t,e);if(!n||!Object.hasOwn(n,`value`))throw TypeError(`Exchange inputs must be own data properties`);return n.value},r=n.caloricModule.resolveSphSpatialGasExchangeMaterials(n.caloricAuthority,{thermalMaterialTable:n.caloricThermalMaterialTable,surfaceModels:e(`surfaceModels`)}),d=Object.hasOwn(t,`pressureWorkMode`)?e(`pressureWorkMode`):`prescribed`;if(![`prescribed`,`initial-cell-pressure`].includes(d))throw TypeError(`Unknown vapor exchange pressure-work mode`);let f=Object.hasOwn(t,`rateModels`)?n.caloricModule.resolveSphSpatialGasExchangeRates(n.caloricAuthority,{thermalMaterialTable:n.caloricThermalMaterialTable,surfaceModels:e(`surfaceModels`),rateModels:e(`rateModels`)}):null;if(f&&d!==`initial-cell-pressure`)throw TypeError(`State-derived rates require original-cell pressure work`);let p=Object.hasOwn(t,`rateIntegration`)?e(`rateIntegration`):`initial-rate`;if(![`initial-rate`,`midpoint`].includes(p)||!f&&p!==`initial-rate`)throw TypeError(`Rate integration requires state-derived rates and a supported method`);let m=Object.hasOwn(t,`rateSubsteps`)?e(`rateSubsteps`):1;if(!Number.isSafeInteger(m)||m<1||m>1024||m&m-1||m!==1&&p!==`midpoint`)throw TypeError(`Rate substeps require midpoint and a power of two from 1 through 1024`);let h=je(Object.hasOwn(t,`transportPacketMode`)?e(`transportPacketMode`):`exact-rational`),g=e(`edges`);if(!Array.isArray(g)||Object.getPrototypeOf(g)!==Array.prototype)throw TypeError(`Exchange requires an ordinary explicit edge array`);let _=[`gasKind`,`gasIndex`,`parcelIndex`,`materialRow`,`deltaMassKg`,`transportEnthalpyCorrectionJ`,`conductiveHeatJ`,`pressureWorkIntoLiquidJ`],v=[];for(let e=0;e<g.length;e++){let t=Object.getOwnPropertyDescriptor(g,String(e)),n=t&&Object.hasOwn(t,`value`)?t.value:null;if(!n||Object.getPrototypeOf(n)!==Object.prototype||Reflect.ownKeys(n).some(e=>!_.includes(e)))throw TypeError(`Exchange edges must be complete ordinary data, without accessors`);let r={};for(let e of _){let t=Object.getOwnPropertyDescriptor(n,e);if(!t||!Object.hasOwn(t,`value`)||typeof t.value!=`number`)throw TypeError(`Exchange edge lanes must be own numeric data`);r[e]=t.value}v.push(Object.freeze(r))}let[y,b]=await Promise.all([import(`./sphVaporAerosolExchangeGpu-B1B0sVwI.js`),import(`./sphAerosolParcelGpu-IwZO3ROw.js`).then(e=>e.p)]);u();let S=n.particleProductSourcePair;if(c=b.releaseSphAerosolParcelRead,i=S.acquireAerosolRead(),!i)throw TypeError(`Exchange requires an existing exact retained aerosol population`);i.exactQuantities&&(S.acquireExactQuantityRead&&(s=await import(`./sphMlsMpmPostMechanicsClosure-c06Ulew9.js`).then(e=>e.w),u(),o=S.acquireExactQuantityRead()),o||(a=x(S.sphParticleUpload,n.device,{mlsMpmParticleUpload:S.mlsMpmParticleUpload}))),u();let ee=null;if(d===`initial-cell-pressure`){let e=n.schroederSpatialEpochGeneration.mechanicsLevelViews[0].mechanicsFieldView,t=n.spatialGasGrid;ee=new Uint32Array(24),ee.set([n.gasFreeVolumeExecution.exactLevelCount,0,e.gridShift,0,...e.gridDims,t.gridShift,...t.gridDims,0,...n.gasControlVolumeDescriptor.boundsWords]),new Float32Array(ee.buffer)[1]=e.gridSpacingM}if(l=await y.runSphVaporAerosolExchangeCandidateGpu({device:n.device,sourceStateBuffer:S.sphParticleUpload.stateBuffer,sourceThermoBuffer:S.sphParticleUpload.thermoBuffer,sourceMechanicsBuffer:S.mlsMpmParticleUpload.mechanicsBuffer,particleCount:S.read.particleCount,residentProductMass:S.residentProductMass,productEventLiveCountDescriptor:n.productEventLiveCountDescriptor,aerosolRead:i,exactParticleRead:a,exactPostMechanicsRead:o,eosControlBuffer:n.slot.controlBuffer,compactRowsBuffer:n.slot.compactRowsBuffer,caloricRowsBuffer:n.slot.caloricRowsBuffer,pressureCellsBuffer:n.slot.gasPressureCellsBuffer,pressureWorkMode:d,pressureGeometryWords:ee,compactCapacity:n.capacity,cellCapacity:n.capacity,spatialGasCellSizeM:n.spatialGasGrid.gridSpacingM,spatialGasConstantJPerMolK:n.gasConstantJPerMolK,executionGeneration:n.executionGeneration,materialRows:r.records,rateRows:f?.records??null,rateIntegration:p,rateSubsteps:m,transportPacketMode:h,edges:v}),u(),!l.ready){let e=Object.freeze({ready:!1,status:l.status,receipt:l.receipt,kineticAuthorization:!1,exchangeIntervalAdmitted:!1,outerPublicationAdmitted:!1,sourceMutation:!1});return await l.release(),l=null,e}let C=Object.freeze({schema:`peercompute.ulg.spatial-vapor-aerosol-candidate.v1`,ready:!0,status:`conservative-candidate-only`,conservativeTransferAdmitted:!0,kineticAuthorization:!1,exchangeIntervalAdmitted:!1,outerPublicationAdmitted:!1,mechanicsContinuationAdmitted:!1,pressureRequiresRefresh:!0,scientificValidation:!1,sourceMutation:!1,epochIdentity:n.epochIdentity,rateModel:f?.model??null,rateIntervalSeconds:l.rateIntervalSeconds,rateIntegration:l.rateIntegration,rateSubsteps:l.rateSubsteps,transportPacketMode:l.transportPacketMode,executionGeneration:n.executionGeneration,sourceFamily:S.read.sourceFamily,materialNames:r.materials,receipt:l.receipt}),w=null;return o&&(w=s.resolveMlsMpmPostMechanicsExactGasRead(o,{device:n.device})),Xn.set(C,{owner:l,busy:!1,releaseRequested:!1,releasePromise:null,producerIssued:!1,device:n.device,sourcePair:S,currentExactSource:w,edges:Object.freeze(v)}),n.exchangeCandidateIssued=!0,l=null,C}finally{try{l&&await l.release()}finally{i&&c(i),a&&await ee(a),o&&s.releaseMlsMpmPostMechanicsExactGasRead(o),n.activeExchangeOperation===r&&(n.activeExchangeOperation=null)}}}function Di(e,{device:t,closure:n}={}){let r=Xn.get(e);if(!r||r.device!==t||r.busy||r.releaseRequested||r.producerIssued||!r.currentExactSource||!n||r.sourcePair.sourceClosure!==n)throw TypeError(`Exchange producer capture requires its original current closure and unused candidate`);r.sourcePair.validate();let i=r.sourcePair.sourcePacket,a=r.currentExactSource,o=r.owner.retainProducer(),s=Object.freeze({device:t,closure:n,sourcePacket:i,sourceHistory:i.residentProductMass,sourceInventoryGeneration:a.massRead.generation,sourceParticleRead:a.sourceParticleRead,particleCount:i.particleCount,stateBuffer:o.stateBuffer,thermoBuffer:o.thermoBuffer,mechanicsBuffer:o.mechanicsBuffer,parcelBuffer:o.parcelBuffer,endpoints:o.exactQuantities.endpoints,format:o.exactQuantities.format,edges:r.edges}),c=Object.freeze({schema:`peercompute.ulg.exact-vapor-exchange-producer-read.v1`});return Zn.set(c,{candidate:e,record:r,hold:o,value:s,closed:!1}),r.producerIssued=!0,c}function Oi(e,{device:t}={}){let n=Zn.get(e);if(!n||n.closed||n.value.device!==t)throw TypeError(`Unknown, copied, released or foreign exact exchange producer read`);return n.hold.validate(),n.value}function ki(e,{device:t}={}){let n=Oi(e,{device:t}),r=Zn.get(e),i=r.hold.retain(),a=Object.freeze({schema:`peercompute.ulg.exact-vapor-exchange-producer-read.v1`});return Zn.set(a,{candidate:r.candidate,record:r.record,hold:i,value:n,closed:!1}),a}function Ai(e){let t=Zn.get(e);if(!t)throw TypeError(`Unknown exact exchange producer read release`);return t.closed?!1:(t.closed=!0,t.hold.release())}async function ji(e){let t=Xn.get(e);if(!t||t.busy||t.releaseRequested)throw TypeError(`Unissued, busy or retiring vapor/aerosol candidate`);t.busy=!0;try{return await t.owner.observe()}finally{t.busy=!1}}function Mi(e){let t=Xn.get(e);return!t||t.busy?!1:t.releaseRequested?t.releasePromise:(t.releaseRequested=!0,t.releasePromise=t.owner.release(),t.releasePromise)}function Ni(e,t=null){let n=Pn.get(e);if(!n||n.terminal||n.released||n.releasePromise||n.releaseAttempted)return!1;if(n.activePressureConsumerReceipt||n.activeExchangeOperation||n.pressureMechanicsFamily&&!n.pressureMechanicsFamily.closed)return n.status=`spatial-gas-ledger-eos-release-blocked-active-pressure-consumer`,!1;if(n.execution!==e||n.slot.ownerToken!==n.ownerToken||n.slot.retainedExecution!==e)return n.status=`spatial-gas-ledger-eos-release-owner-mismatch`,!1;n.releaseAttempted=!0;let r;if(t&&typeof t.then==`function`)r=t;else{let e=n.device.queue?.onSubmittedWorkDone;if(typeof e!=`function`)return gr(n,`spatial-gas-ledger-eos-release-quarantined-fence-provider-missing`,`spatial-gas-final-consumer-cleanup-fence-provider-missing`);try{r=e.call(n.device.queue)}catch(e){return n.releaseError=e instanceof Error?e.message:String(e),gr(n,`spatial-gas-ledger-eos-release-quarantined-fence-provider-error`,`spatial-gas-final-consumer-cleanup-fence-provider-error`)}}let i=hr(r);if(!i)return gr(n,`spatial-gas-ledger-eos-release-quarantined-fence-provider-nonthenable`,`spatial-gas-final-consumer-cleanup-fence-provider-nonthenable`);n.deferredCleanupReadbackTelemetry.recordDeferredCleanupHostQueueFence(1,`spatial-gas-final-consumer-cleanup`);let a=!1;try{a=V(n.spatialGeneration,n.device)}catch(e){return n.status=`spatial-gas-ledger-eos-release-queue-ordered-child-error`,n.deferredCleanupReadbackTelemetry.markUnknown(`spatial-generation-queue-ordered-release-error:${e instanceof Error?e.message:String(e)}`),gr(n,`spatial-gas-ledger-eos-release-quarantined-child-error`,`spatial-gas-final-consumer-cleanup-child-error`)}if(a!==!0&&n.spatialGeneration.releaseScheduled!==!0)return gr(n,n.spatialGeneration.releaseStatus||`spatial-gas-ledger-eos-release-quarantined-child-rejected`,`spatial-gas-final-consumer-cleanup-child-result-unconfirmed`);n.status=`spatial-gas-ledger-eos-release-scheduled-after-final-consumer`;let o=hr(n.spatialGeneration.releasePromise);if(!o)return gr(n,`spatial-gas-ledger-eos-release-quarantined-child-promise-missing`,`spatial-gas-final-consumer-cleanup-child-promise-missing`);let s=[i.then(()=>!0),o];return n.generationConsumerLease&&s.push(xe(n.generationConsumerLease,i)),n.gasFreeVolumeRuntime&&n.gasFreeVolumeExecution&&s.push(kt(n.gasFreeVolumeRuntime,n.gasFreeVolumeExecution,i)),n.releasePromise=Promise.all(s).then(e=>Sr(n,e.every(e=>e===!0)),()=>Sr(n,!1)),n.slot.releasePromise=n.releasePromise,!0}async function Pi(e,t,n,r,i=0){let a=lr(n),o=fr(e,{label:r,size:a,usage:Z.MAP_READ|Z.COPY_DST});try{let s=e.createCommandEncoder({label:`${r}-encoder`});s.copyBufferToBuffer(t,i,o,0,a),e.queue.submit([s.finish()]),await o.mapAsync(Mn.READ,0,a);let c=o.getMappedRange(0,a).slice(0,n);return o.unmap(),c}finally{o.destroy?.()}}function Fi(e){let t=[];for(let n=0;n+vn<=e.length;n+=vn){if(!(e[n+10]>.5))continue;let r=e[n+8],i=Object.is(r,-1);t.push({positionM:Array.from(e.slice(n,n+3)),materialId:e[n+3],massKg:e[n+4],moles:e[n+5],temperatureK:e[n+6],supportVolumeM3:e[n+7],sourceKind:i?`particle`:`product-event`,sourceDiscriminant:r,productTermIndex:i?null:r,particleIndex:i?e[n+9]:null,sourceRowIndex:e[n+9],status:e[n+10],routingId:e[n+11],sourceSpecificInternalEnergyJPerKg:e[n+12],sourceTemperatureK:e[n+13],sourcePhaseId:e[n+14]})}return t}function Ii(e){let t=[];for(let n=0;n+12<=e.length;n+=12)e[n+3]>.5&&t.push({index:n/12,gridIndex:Array.from(e.slice(n,n+3)),centerM:Array.from(e.slice(n+4,n+7)),pressurePa:e[n+7],pressureGradientPaPerM:Array.from(e.slice(n+8,n+11)),volumeM3:e[n+11],status:`local-gas-pressure-cell-ready`});return t}function Li(e,t){let n=new Uint32Array(e),r=Y,i=n[r.STATUS_FLAGS]>>>0,a=n[r.ERROR_FLAGS]>>>0,o=xn.INITIALIZED|xn.COMPACT_READY|xn.DIRECTORY_READY|xn.EOS_READY|xn.PRESSURE_READY,s=n[r.MAGIC]!==1397178675||n[r.VERSION]!==4||n[r.EXECUTION_GENERATION]!==t.executionGeneration||n[r.COMPLETION_GENERATION]!==t.executionGeneration||n[r.SOURCE_STORAGE_GENERATION]!==t.storageGeneration||n[r.SOURCE_CAPACITY]!==t.capacity||n[r.COMPACT_STRIDE]!==vn||n[r.ACTIVE_NODE_STRIDE]!==16||n[r.PRESSURE_STRIDE]!==12||n[r.PROJECTION_VERSION]!==t.gasControlVolumeDescriptor.version||n[r.CONTROL_VOLUME_GEOMETRY_SEAL]!==t.gasControlVolumeDescriptor.seal||a!==0||(i&xn.FAILED)!==0||(i&o)!==o,c=n[r.LIVE_RESIDUAL_COUNT]>>>0,l=n[r.DIRECTORY_CELL_COUNT]>>>0,u=n[r.READY_PRESSURE_COUNT]>>>0;if(s||c>t.capacity||l>c||u!==l){let e=Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_CONTROL_INVALID`,`Gas authority control did not publish one complete authenticated prefix`);throw e.controlWords=Object.freeze(Array.from(n,e=>e>>>0)),e}return{words:n,status:i,errors:a,liveResidualCount:c,directoryGeneration:n[r.DIRECTORY_GENERATION]>>>0,directoryCellCount:l,readyPressureCount:u,empty:(i&xn.EMPTY)!==0}}async function Ri(e){let t=Pn.get(e);if(!t||t.terminal||t.released||t.releasePromise||t.slot.ownerToken!==t.ownerToken||t.slot.retainedExecution!==e||t.execution!==e)throw Error(`spatial gas ledger/EOS oracle requires a live retained execution`);let n=Li(await Pi(t.device,t.slot.controlBuffer,bn,`ulg-sph-spatial-gas-ledger-full-oracle-control`),t);if(t.terminal||t.released||t.releasePromise||t.releaseAttempted||t.quarantined||t.slot.ownerToken!==t.ownerToken||t.slot.retainedExecution!==e)throw Error(`spatial gas ledger/EOS oracle lost its retained owner during control observation`);t.particleProductSourcePair?.validate();let r=n.liveResidualCount*vn*X,i=n.readyPressureCount*12*X,a=48*jn,o=n.readyPressureCount*8*X,s=t.caloricModule?n.readyPressureCount*8*X:0,[c,l,u,d,f]=await Promise.all([Pi(t.device,t.slot.compactRowsBuffer,r,`ulg-sph-spatial-gas-ledger-full-oracle-compact`),Pi(t.device,t.slot.gasPressureCellsBuffer,i,`ulg-sph-spatial-gas-ledger-full-oracle-pressure`),Pi(t.device,t.spatialGeneration.execution.directoryBuffer,a,`ulg-sph-spatial-gas-ledger-full-oracle-directory-header`),Pi(t.device,t.slot.gasMixtureMomentsBuffer,o,`ulg-sph-spatial-gas-ledger-full-oracle-mixture`),t.caloricModule?Pi(t.device,t.slot.caloricRowsBuffer,s,`ulg-sph-spatial-gas-ledger-full-oracle-caloric`):null]);t.particleProductSourcePair?.validate();let p=new Float32Array(c),m=new Float32Array(l),h=new Uint32Array(u);if(h[0]!==1397966129||h[1]!==1||h[3]!==n.directoryGeneration||h[16]!==n.liveResidualCount||h[17]!==t.capacity||h[18]!==n.directoryCellCount||h[37]!==n.liveResidualCount||h[38]!==n.directoryCellCount)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_DIRECTORY_INVALID`,`Gas authority directory header disagrees with its sealed control record`);let g=Fi(p),_=Ii(m),v=t.caloricModule?t.caloricModule.decodeSphSpatialGasCaloricAdmissionRows(new Float32Array(f)):null;return{schema:`peercompute.ulg.sph-spatial-gas-ledger-eos-oracle.v4`,status:`spatial-gas-ledger-eos-full-oracle-observed`,explicitDiagnostic:!0,diagnosticsMode:wn,mapAsyncCount:t.caloricModule?6:5,readbackByteLength:bn+r+i+a+o+s,hostMaterializedRowCount:g.length+_.length+n.readyPressureCount+(v?.length??0),mixtureMoments:He(new Float32Array(d)),caloricCells:v,particleProductSourcePaired:t.particleProductSourcePair!=null,mixtureCaloricClosureAdmitted:!!(v?.length&&v.every(e=>e.ready)),exchangeIntervalAdmitted:!1,compactValues:p,compactRows:g,pressureValues:m,pressureCells:_,controlWords:n.words,polytopeHitCount:(n.words[Y.POLYTOPE_HIT_COUNT]??0)>>>0,polytopeMissCount:(n.words[Y.POLYTOPE_MISS_COUNT]??0)>>>0,controlStatusFlags:n.status,controlErrorFlags:n.errors,liveGasCandidateCount:n.liveResidualCount,liveResidualCount:n.liveResidualCount,readyPressureCount:n.readyPressureCount,empty:n.empty,directoryHeader:h,directoryCellCount:n.directoryCellCount,directoryStatusFlags:h[2]??0,directoryGenerationId:h[3]??0,scientificValidation:!1,gasValidation:!1,fullPhysicsValidation:!1}}async function zi(e,{cellIndex:t=0}={}){let n=Pn.get(e);if(!n||!n.speciesDiagnostics||n.terminal||n.released||n.releasePromise||n.releaseAttempted||n.quarantined||n.slot.ownerToken!==n.ownerToken||n.slot.retainedExecution!==e||n.execution!==e)throw Error(`Species diagnostic requires an enabled live retained EOS execution`);if(!Number.isInteger(t)||t<0||t>=n.capacity)throw RangeError(`Species diagnostic cellIndex exceeds the retained capacity`);let r=n.speciesDiagnostics.rowWords*jn;return Yt(await Pi(n.device,n.slot.speciesDiagnosticRowsBuffer,r,`ulg-sph-spatial-gas-species-diagnostic-packet`,t*r),n,t)}function Bi(e){let t=Nn.get(e),n=t?[...t.values()]:[],r=n.flatMap(e=>[...e.gasFreeVolumeRuntimes.values()]),i=r.reduce((e,t)=>e+t.retainedGpuBufferCount,0),a=r.reduce((e,t)=>e+t.retainedGpuBufferBytes,0);return Object.freeze({schema:`peercompute.ulg.sph-spatial-gas-ledger-eos-arena-stats.v1`,status:n.length?`spatial-gas-ledger-eos-arena-stats-ready`:`spatial-gas-ledger-eos-arena-uninitialized`,deviceId:e?C(e):null,runtimeCount:n.length,capacities:Object.freeze(n.map(e=>e.capacity)),retainedBufferCount:n.reduce((e,t)=>e+t.slots.reduce((e,t)=>e+8+t.speciesDiagnosticBuffers.length+t.caloricBuffers.length+t.compactionScan.allocationEntries().length,0),0)+i,retainedBufferByteLength:n.reduce((e,t)=>e+t.slots.reduce((e,t)=>{let n=[t.compactRowsBuffer,t.activeNodeBuffer,t.gasPressureCellsBuffer,t.gasMixtureMomentsBuffer,...t.caloricBuffers,t.candidateFlagsBuffer,t.candidateOffsetsBuffer,t.controlBuffer,t.paramsBuffer,...t.speciesDiagnosticBuffers],r=t.compactionScan.allocationEntries().map(e=>e.buffer);return e+[...n,...r].reduce((e,t)=>e+Math.max(0,Number(t?.size)||0),0)},0),0)+a,inUseSlotCount:n.reduce((e,t)=>e+t.slots.filter(e=>e.inUse).length,0),acquireCount:n.reduce((e,t)=>e+t.acquireCount,0),reuseCount:n.reduce((e,t)=>e+t.reuseCount,0),terminal:Yn.has(e)})}function Vi(e){let t=Nn.get(e);if(!t||[...t.values()].some(e=>e.slots.some(e=>e.inUse)||[...e.gasFreeVolumeRuntimes.values()].some(e=>Dt(e)>0)))return!1;for(let e of t.values()){e.terminal=!0;for(let t of e.slots)t.terminal=!0,mr(t);for(let t of e.gasFreeVolumeRuntimes.values())Nt(t)}return Nn.delete(e),!0}const Hi=Object.freeze({schema:mn,productEventRowStrideFloats:kn,particleStateRowStrideFloats:Dn,particleThermoRowStrideFloats:On,compactRowStrideFloats:vn,compactRowLayout:Object.freeze([`positionXM:f32`,`positionYM:f32`,`positionZM:f32`,`materialId:f32`,`massKg:f32`,`moles:f32`,`temperatureK:f32`,`supportVolumeM3:f32`,`sourceDiscriminant:f32(-1=particle,nonnegative=productTermIndex)`,`sourceRowOrParticleIndex:f32`,`ready:f32`,`gasRoutingId:f32`]),activeNodeRowStrideFloats:16,pressureCellRowStrideFloats:12,pressureCellLayout:Object.freeze([`cellX:f32`,`cellY:f32`,`cellZ:f32`,`ready:f32`,`centerXM:f32`,`centerYM:f32`,`centerZM:f32`,`pressurePa:f32`,`gradientXPaPerM:f32`,`gradientYPaPerM:f32`,`gradientZPaPerM:f32`,`freeVolumeM3:f32`]),sourcePositionAuthority:Tn,sourceFamily:En,candidateUnionOrder:`unplaced-product-event-prefix-then-phase-pure-particle-prefix`,directoryAuthority:`generic-schroeder-spatial-epoch-v1`,sparseSourcePolicy:`stable-gpu-compacted-logical-prefix-with-capacity-sized-allocation`,normalReadbackPolicy:`none`,diagnosticReadbackPolicy:wn,retirementPolicy:`final-consumer-queue-fence-generation-owner`,scientificValidation:!1});y({resolveSphSpatialGasHistoryVolumeInput:In,resolveSphSpatialGasChainPressureInput:Un});export{Ai as C,Xt as D,Ti as E,bi as O,Ni as S,xi as T,qn as _,Qt as a,$r as b,un as c,Kn as d,Wn as f,oi as g,ei as h,pn as i,Be as k,fn as l,vi as m,vn as n,tn as o,yi as p,hn as r,an as s,Cn as t,Ci as u,Gn as v,Oi as w,wi as x,ki as y};
import{t as e}from"./preload-helper-CwQZjUKM.js";import{$ as t,Ec as n,Hc as r,Mf as i,Of as a,Q as o,Rc as s,Vc as c,Ya as l,gc as u,hd as d,kf as f,ot as p,wc as m,zc as h}from"./src-oZ0GA3-S.js";import"./schroederSpatialMechanicsFieldView-CoHsl554.js";import{Ht as g,Rt as _,Ut as v,k as y,l as b,p as x,z as S}from"./sphGpuBuffers-HE4x33dB.js";import{A as C,M as w,P as T,_ as E,c as ee,f as te,g as ne,j as D,m as O,w as re,y as ie,z as k}from"./webgpuComputeLayout-40Q0HyHX.js";import{p as A}from"./sphReactionResidualHistoryGpu-CMk8GajV.js";import{c as ae,i as oe,l as se,o as ce,s as le,t as j}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{I as ue,c as M}from"./sphRetiredExactStubs-BQvXWzbB.js";import{C as de,E as fe,M as pe,S as me,_ as N,a as P,b as F,c as I,g as L,k as he,l as R,n as z,o as ge,r as B,u as _e,w as ve,x as V,y as ye}from"./schroederSpatialEpochGpu-DxJRe_kP.js";import{i as H,r as be}from"./sphGpuReadbackTelemetry-Df-9bovo.js";import{r as xe}from"./foundationPolytopeAtlasGpuBridge-1rxu6fWj.js";import{c as Se,f as Ce,o as we,r as Te}from"./sphResidentProductHistoryGpu-Dp6rUrwU.js";import{t as Ee}from"./sphConservativeTransferPacketWgsl-BPKFSh_4.js";import{A as De,E as Oe,O as ke,b as Ae}from"./sphAerosolParcelGpu-DprrApSF.js";import{A as je,H as Me,O as Ne,_ as Pe,y as Fe}from"./schroederSpatialSuccessorSourceFamily-D2xOtSWL.js";function Ie({phaseMoments:e=!1}={}){if(typeof e!=`boolean`)throw TypeError(`phaseMoments must be explicit boolean`);let t=e?4:1,n=(t,n)=>e?`vec4<f32>(bitcast<f32>(${t}[${n}]),bitcast<f32>(${t}[${n}+1u]),bitcast<f32>(${t}[${n}+2u]),bitcast<f32>(${t}[${n}+3u]))`:`bitcast<f32>(${t}[${n}])`;return`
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
`}Ie();function Le({phaseMoments:e=!1}={}){if(typeof e!=`boolean`)throw TypeError(`phaseMoments must be explicit boolean`);return`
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
`}Le();var U=[`generationId`,`deviceOrdinal`,`laneOrdinal`,`leaseToken`,`sourceFamilyId`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`],W=64,Re=new WeakMap;function ze(e,t){let n=k(e),r=Re.get(n),i=t?`phaseMoments`:`scalar`;if(r?.[i])return r[i];let a=(t,n,r)=>{let i=e.createShaderModule({code:t}),a=e.createBindGroupLayout({entries:n.map((e,t)=>({binding:t,visibility:4,buffer:{type:e}}))}),o=e.createPipelineLayout({bindGroupLayouts:[a]});return{layout:a,pipelines:r.map(t=>e.createComputePipeline({layout:o,compute:{module:i,entryPoint:t}}))}},o=Object.freeze({up:a(Ie({phaseMoments:t}),[...[,,,,,,].fill(`read-only-storage`),`storage`,`uniform`],[`initialize_volume`,`restrict_volume`,`seal_volume`]),down:a(Le({phaseMoments:t}),[...[,,,].fill(`read-only-storage`),...[,,,].fill(`storage`),`uniform`],[`initialize_adjoint`,`pullback`,`seal_adjoint`])});return r||(r=Object.create(null),Re.set(n,r)),r[i]=o,o}function Be(e,{parentFieldCapacities:t,nativeFieldCapacities:n,arenaCount:r=2,retirementOwner:i=null,phaseMoments:o=!1}={}){if(typeof o!=`boolean`)throw TypeError(`Chain phase moments require an explicit boolean`);let s=o?4:1;if(!Array.isArray(n)||n.length<2||n.length>16||!Array.isArray(t)||t.length!==n.length-1||[...n,...t].some(e=>!Number.isSafeInteger(e)||e<1)||!Number.isInteger(r)||r<1||r>8)throw RangeError(`Chain volume requires exact bounded native and parent capacities`);let c=[...t],l=[...n],u=Math.min(e.limits?.maxStorageBufferBindingSize??134217728,e.limits?.maxBufferSize??268435456);if((e.limits?.maxStorageBuffersPerShaderStage??8)<7||[...c,...l].some(e=>(64+e*s)*4>u))throw RangeError(`Chain volume exceeds device storage limits`);let{up:d,down:f}=ze(e,o),p=[],m=k(e),h=typeof globalThis.GPUDevice==`function`&&m instanceof globalThis.GPUDevice&&m===e,g=new Set,_=(e,{allowPool:t=!1}={})=>{g.has(e)||(g.add(e),t&&h?w(e,{allowPool:!0}):w(e,{allowPool:!1}))},v=(t,n=140)=>{let r=`ulg-chain-volume`,i=h?D(ee(e,{bucketKey:r,label:`ulg-chain-volume`,size:t,usage:n}),e,{bucketKey:r,size:t,usage:n}):e.createBuffer({size:t,usage:n,label:`ulg-chain-volume`});return p.push(i),oe(i,e)},y;try{y=Array.from({length:r},()=>({owner:null,control:v(64),up:c.map(e=>v((64+e*s)*4)),down:c.map((e,t)=>v((64+(t?c[t-1]:l[0])*s)*4)),native:l.slice(1).map(e=>v((64+e*s)*4)),params:c.map(()=>v(128,72)),adjointParams:c.map(()=>v(128,72))}))}catch(e){throw p.forEach(e=>_(e,{allowPool:!1})),e}let b=0,x=!1,S=new WeakMap;function C(t){let n=t?.generation;if(!L(t,n)||n.ready!==!0||n.selected!==!0)throw TypeError(`Chain volume requires a live original generation lease`);let r=fe(t,e),i=n.mechanicsLevelViews,o=n.mechanicsAdjacentLevelPairs;if(!Array.isArray(i)||i.length!==l.length||!Array.isArray(o)||o.length!==c.length)throw TypeError(`Chain volume requires every original adjacent pair`);let s=i.map(e=>e.phaseVolumeMoment);for(let[t,n]of s.entries()){let a=i[t].mechanicsFieldView;if(!n||n.ownerRuntime?.ownsExecution(n)!==!0||n.released||n.releaseScheduled||n.submitPerformed!==!0||n.mechanicsFieldView!==a||n.fieldCapacity!==l[t]||n.spatialExecution!==r||a.spatialExecution!==r||n.selectedLevel!==i[t].selectedLevel||a.ownerRuntime?.ownsExecution(a)!==!0||!le(n.controlBuffer,e)||!le(n.momentBuffer,e)||U.some(e=>n[e]!==s[0][e]))throw TypeError(`Chain volume moment provenance changed`)}let u=o.map((t,n)=>{let r=t.parentFieldView;if(a(r).admitted!==!0||r.ownerRuntime?.ownsExecution(r)!==!0||r.parentFieldCapacity!==c[n]||r.fineFieldView!==i[n].mechanicsFieldView||r.coarseFieldView!==i[n+1].mechanicsFieldView||r.inheritedFineParentView!==(n?o[n-1].parentFieldView:null)||r.fineLevel!==i[n].selectedLevel||r.coarseLevel!==i[n+1].selectedLevel||r.coarseLevel!==r.fineLevel+1||Math.fround(r.coarseGrid.gridSpacingM)!==Math.fround(r.fineGrid.gridSpacingM*2)||!le(r.parentFieldViewBuffer,e)||U.some(e=>r[e]!==s[0][e]))throw TypeError(`Chain volume adjacent topology provenance changed`);return r});return{generation:n,moments:s,topology:u,identity:Object.freeze(U.map(e=>s[0][e])),ordinals:Object.freeze([...s,...u].map(e=>e.completionOrdinal))}}function T(e){let t=S.get(e);if(x||!t||t.arena.owner!==t||t.released)return!1;try{let e=C(t.lease);return e.generation===t.source.generation&&e.identity.every((e,n)=>Object.is(e,t.source.identity[n]))&&e.ordinals.every((e,n)=>Object.is(e,t.source.ordinals[n]))&&e.moments.every((e,n)=>e===t.source.moments[n]&&e.controlBuffer===t.controls[n]&&e.momentBuffer===t.rows[n])&&e.topology.every((e,n)=>e===t.source.topology[n]&&e.parentFieldViewBuffer===t.topologyBuffers[n])}catch{return!1}}function E(t,n,r,i,a=null){let o=ne(e,{label:`ulg-chain-volume-bg`,layout:n.layout,entries:r.map((e,t)=>({binding:t,resource:{buffer:e}}))}),s=t.beginComputePass();s.setBindGroup(0,o),s.setPipeline(n.pipelines[0]),s.dispatchWorkgroups(1),s.setPipeline(n.pipelines[1]);let c=globalThis.__ulgForceIndirectFieldConsumers!==!0&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,l=Math.max(1,Math.ceil(Math.max(1,Number(i)||0)/64)),u=e.limits?.maxComputeWorkgroupsPerDimension??65535;a&&!(c&&l<=u)?s.dispatchWorkgroupsIndirect(a,240):s.dispatchWorkgroups(Math.min(l,u),Math.ceil(l/u)),s.setPipeline(n.pipelines[2]),s.dispatchWorkgroups(1),s.end()}function te(t,{generationReadFamily:n}={}){if(x||!t?.beginComputePass||!t.clearBuffer)throw TypeError(`Chain volume requires a live caller encoder`);let r=C(n),i=y.find(e=>e.owner==null&&!e.retired);if(!i)throw Error(`Chain volume arena backpressure`);if(b===4294967295)throw RangeError(`Chain volume serial exhausted`);let a=++b,u={arena:i,source:r,lease:n,ordinal:a,released:!1,submitted:!1,pullback:!1,controls:r.moments.map(e=>e.controlBuffer),rows:r.moments.map(e=>e.momentBuffer),topologyBuffers:r.topology.map(e=>e.parentFieldViewBuffer)},f=Object.freeze({schema:o?`peercompute.ulg.schroeder-spatial-chain-phase-moments.v1`:`peercompute.ulg.schroeder-spatial-chain-volume.v1`,generation:r.generation,completionOrdinal:a,phaseMoments:o,rowStrideWords:s,coarseVolumeBuffer:o?null:i.up.at(-1),coarsePhaseMomentBuffer:o?i.up.at(-1):null,volumeBuffers:o?null:Object.freeze([...i.up]),phaseMomentBuffers:o?Object.freeze([...i.up]):null,nativeAdjointBuffers:Object.freeze([i.down[0],...i.native]),controlBuffer:i.control,rowOffsetWords:W,publicationAuthority:!1,get released(){return u.released}});i.owner=u,S.set(f,u);try{return t.clearBuffer(i.control),r.topology.forEach((n,o)=>{let s=new Uint32Array(32);s.set([+!!o,c[o],a,n.completionOrdinal,o?r.topology[o-1].completionOrdinal:r.moments[0].completionOrdinal,r.moments[o+1].completionOrdinal,o?c[o-1]:l[0],l[o+1]]),s.set(U.map(e=>n[e]),8),s.set([n.coarseLevel,n.fineLevel],21),e.queue.writeBuffer(i.params[o],0,s),t.clearBuffer(i.up[o]),E(t,d,[u.topologyBuffers[o],o?u.topologyBuffers[o-1]:u.rows[0],o?i.up[o-1]:u.controls[0],o?i.up[o-1]:u.rows[0],u.controls[o+1],u.rows[o+1],i.up[o],i.params[o]],c[o],u.topologyBuffers[o])}),f}catch(e){throw e.chainVolumeExecution=f,e}}function O(t,n,{coarseValuesBuffer:r,offsetWords:a=0,coarseRecord:o=!1,ownerToken:u=null}={}){if(!T(n))throw TypeError(`Chain volume execution is foreign or stale`);let d=S.get(n),{arena:m,source:h}=d;if(d.pullback||d.submitted&&(i==null||u!==i)||o&&a!==64||!Number.isSafeInteger(a)||a<0||!le(r,e)||r.size<(a+c.at(-1)*s)*4||p.includes(r))throw TypeError(`Chain adjoint requires one separate bounded coarse scalar input`);d.pullback=!0;for(let n=c.length-1;n>=0;n--){let i=h.topology[n],s=new Uint32Array(32);s.set([+!!n,c[n],d.ordinal,i.completionOrdinal]),s[24]=n===c.length-1?a:64,s[25]=Number(n===c.length-1&&!o),e.queue.writeBuffer(m.adjointParams[n],0,s),t.clearBuffer(m.down[n]),t.clearBuffer(m.native[n]),E(t,f,[d.topologyBuffers[n],m.up[n],n===c.length-1?r:m.down[n+1],m.down[n],m.native[n],m.control,m.adjointParams[n]],Math.max(n?c[n-1]:l[0],l[n+1]))}return n}return Object.freeze({encode:te,encodePullback:O,ownsExecution:T,retainedGpuBufferBytes:p.reduce((e,t)=>e+t.size,0),retainedGpuBufferCount:p.length,retireWithOwner(e,t,{retireArena:n=!1}={}){if(i==null||t!==i)throw TypeError(`Chain volume retirement requires its original composing owner`);let r=S.get(e);if(!r||r.released)return!1;if(r.released=!0,r.arena.owner=null,n){r.arena.retired=!0;let e=r.arena;for(let t of[e.control,...e.up,...e.down,...e.native,...e.params,...e.adjointParams])_(t,{allowPool:!1})}return!0},markSubmitted(e,t=null){let n=S.get(e);if(i!=null&&t===i){if(!n||n.released||n.arena.owner!==n)return!1}else if(!T(e))throw TypeError(`Stale chain volume submit`);return n.submitted=!0,!0},async releaseAfter(t,n=null){let r=S.get(t);if(!r||r.released)return!1;if(!r.submitted)throw TypeError(`Chain volume release needs a submitted execution`);if(!r.releasePromise){let t=n&&typeof n.then==`function`?n:e.queue.onSubmittedWorkDone();r.releasePromise=Promise.resolve(t).then(()=>r.released||r.arena.owner!==r?!1:(r.released=!0,r.arena.owner=null,!0),e=>{throw r.releasePromise=null,e})}return r.releasePromise},discard(e,{discardedEncoder:t=!1}={}){let n=S.get(e);if(!n||n.released||n.submitted||!t)throw TypeError(`Chain volume discard requires its unsubmitted discarded encoder`);n.released=!0,n.arena.owner=null},destroy(){if(y.some(e=>e.owner))throw Error(`Chain volume still has live consumers`);x=!0;for(let e of y){let t=h&&!e.retired;for(let n of[e.control,...e.up,...e.down,...e.native,...e.params,...e.adjointParams])_(n,{allowPool:t})}p.forEach(e=>_(e,{allowPool:!1}))}})}var Ve=Object.freeze({READY:1,INVALID_MEMBER:2,ACCUMULATION_OVERFLOW:4}),He=`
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
`;function Ue(e){if(!(e instanceof Float32Array)||e.length%8!=0)throw TypeError(`Mixture moments require complete eight-float rows`);let t=[];for(let n=0;n<e.length;n+=8){let r=e[n+7]===Ve.READY;t.push(Object.freeze({cellIndex:n/8,ready:r,statusFlags:e[n+7],massKg:r?e[n]:null,internalEnergyJ:r?e[n+1]:null,moles:r?e[n+2]:null,moleTemperatureK:r?e[n+3]:null,minTemperatureK:r?e[n+4]:null,maxTemperatureK:r?e[n+5]:null,memberCount:r?e[n+6]:null,caloricClosureAdmitted:!1,exchangeAuthority:!1}))}return Object.freeze(t)}function We(e){return m(e)+`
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
`}var G=d+`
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
`,Ge=Uint32Array.BYTES_PER_ELEMENT,K={COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,INDIRECT:globalThis.GPUBufferUsage?.INDIRECT??256},Ke=`peercompute.ulg.sph-spatial-gas-free-volume-eos-receipt.v1`,qe=`peercompute.ulg.sph-spatial-gas-free-volume-telemetry.v1`,Je=Object.freeze([`aggregate`,`gradient`,`finalize`]),Ye=new WeakMap,Xe=new WeakMap,Ze=new WeakMap,Qe=new WeakMap,$e=new WeakMap,et=new WeakMap,tt=new WeakMap,nt=new WeakMap;function rt(e,t){let n=k(e),r=et.get(n);if(r)return r;let i=e.createShaderModule({label:`ulg-sph-spatial-gas-history-volume-shader`,code:M(t)}),a=t=>e.createComputePipeline({layout:`auto`,label:`ulg-sph-spatial-gas-history-${t}`,compute:{module:i,entryPoint:t}}),o=Object.freeze({scatter:a(`scatter_history_condensed_volume`),build:a(`build_gas_free_volume`),finalize:a(`finalize_gas_free_volume`)});return et.set(n,o),o}function it(e,t){let n=k(e),r=$e.get(n);if(r)return r;let i=e.createShaderModule({label:`ulg-sph-spatial-gas-free-volume-aerosol-shader`,code:m(t,{aerosols:!0})}),a=e.createComputePipeline({label:`ulg-sph-spatial-gas-free-volume-scatter-aerosol-pipeline`,layout:`auto`,compute:{module:i,entryPoint:`scatter_aerosol_condensed_volume`}});return $e.set(n,a),a}function at(e,t){let n=k(e),r=m(t),i=Qe.get(n),a=i?.get(r);if(a)return a;let o=`ulg-sph-spatial-gas-free-volume`,s=e.createShaderModule({label:`${o}-shader`,code:r}),c=t=>e.createComputePipeline({label:`${o}-${t.replaceAll(`_`,`-`)}-pipeline`,layout:`auto`,compute:{module:s,entryPoint:t}}),l=Object.freeze({validate:c(`validate_gas_free_volume_authority`),scatterFine:c(`scatter_fine_condensed_volume`),scatterCoarse:c(`scatter_coarse_condensed_volume`),build:c(`build_gas_free_volume`),finalize:c(`finalize_gas_free_volume`)});return i||(i=new Map,Qe.set(n,i)),i.set(r,l),l}function ot(e,t){let n=k(e),r=We(t),i=tt.get(n),a=i?.get(r);if(a)return a;let o=e.createShaderModule({code:r}),s=t=>e.createComputePipeline({layout:`auto`,compute:{module:o,entryPoint:t}}),c=Object.freeze({validate:s(`validate_chain_gas_free_volume_authority`),scatter:s(`scatter_chain_condensed_volume`)});return i||(i=new Map,tt.set(n,i)),i.set(r,c),c}function st(e){let t=k(e),n=nt.get(t);if(n)return n;let r=e.createShaderModule({code:G}),i=e.createBindGroupLayout({entries:[3,4,6,7,8,9,10].map(e=>({binding:e,visibility:4,buffer:{type:e===7||e===10?`uniform`:e===9?`storage`:`read-only-storage`}}))}),a=e.createPipelineLayout({bindGroupLayouts:[i]}),o=Object.freeze({bindGroupLayout:i,pipelines:[`initialize_chain_pressure`,`project_chain_pressure`,`seal_chain_pressure`].map(t=>e.createComputePipeline({layout:a,compute:{module:r,entryPoint:t}}))});return nt.set(t,o),o}function ct(e,t,n=Error){let r=new n(t);return r.code=e,r}function lt(e){let t=Ye.get(e);return t?.runtime===e?t:null}function ut(e){let t=Xe.get(e);return t?.execution===e?t:null}function q(e,t,n=Error){return ct(e,t,n)}function J(e,t,n=null){let r=q(e,t);return n!=null&&(r.cause=n),r}function dt(e,t,n,r){let i;try{i=Object.getOwnPropertyDescriptor(e,t)}catch(e){throw J(r,`${n} could not be inspected`,e)}if(!i||!Object.hasOwn(i,`value`))throw J(r,`${n} must be an own data property`);return i}function ft(e,t){let n=`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_ENTRIES_INVALID`;if(!Array.isArray(e))throw J(n,`publicEntries must be a dense Array`);let r=dt(e,`length`,`publicEntries.length`,n).value;if(!Number.isSafeInteger(r)||r<0||r>64)throw J(n,`publicEntries length is invalid`);let i;try{i=Reflect.ownKeys(e)}catch(e){throw J(n,`publicEntries keys could not be inspected`,e)}let a=new Set([`length`,...Array.from({length:r},(e,t)=>String(t))]);if(i.some(e=>!a.has(e)))throw J(n,`publicEntries must not contain extra properties`);let o=new Set,s=[];for(let i=0;i<r;i+=1){let r=dt(e,String(i),`publicEntries[${i}]`,n).value;if(!r||typeof r!=`object`||Array.isArray(r))throw J(n,`publicEntries[${i}] must be an object`);let a;try{a=Reflect.ownKeys(r)}catch(e){throw J(n,`publicEntries[${i}] keys could not be inspected`,e)}if(a.length!==2||!a.includes(`binding`)||!a.includes(`resource`))throw J(n,`publicEntries[${i}] must contain only binding and resource`);let c=dt(r,`binding`,`publicEntries[${i}].binding`,n).value;if(!Number.isInteger(c)||c<0||c>4294967295)throw J(n,`publicEntries[${i}].binding must be a u32`);if(c===5||c===6)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_RESERVED_BINDING`,`Gas free-volume authority privately owns binding ${c}`);if(o.has(c))throw J(n,`publicEntries repeats binding ${c}`);o.add(c);let l=dt(r,`resource`,`publicEntries[${i}].resource`,n).value;if(!l||typeof l!=`object`||Array.isArray(l))throw J(n,`publicEntries[${i}].resource must be a buffer binding object`);let u;try{u=Reflect.ownKeys(l)}catch(e){throw J(n,`publicEntries[${i}].resource keys could not be inspected`,e)}if(!u.includes(`buffer`)||u.some(e=>e!==`buffer`&&e!==`offset`&&e!==`size`))throw J(n,`publicEntries[${i}].resource is not a canonical buffer binding`);let d=dt(l,`buffer`,`publicEntries[${i}].resource.buffer`,n).value;if(!d||typeof d!=`object`&&typeof d!=`function`||!le(d,t))throw J(n,`publicEntries[${i}].resource.buffer is not a same-device buffer`);let f={buffer:d};if(u.includes(`offset`)){let e=dt(l,`offset`,`publicEntries[${i}].resource.offset`,n).value;if(!Number.isSafeInteger(e)||e<0)throw J(n,`publicEntries[${i}].resource.offset must be a non-negative safe integer`);f.offset=e}if(u.includes(`size`)){let e=dt(l,`size`,`publicEntries[${i}].resource.size`,n).value;if(!Number.isSafeInteger(e)||e<1)throw J(n,`publicEntries[${i}].resource.size must be a positive safe integer`);f.size=e}s.push(Object.freeze({binding:c,resource:Object.freeze(f)}))}return Object.freeze(s)}function pt(e,t,n=4294967295){let r=Number(e);if(!Number.isInteger(r)||r<1||r>n)throw RangeError(`${t} must be an integer in [1, ${n}]`);return r}function mt(e){if(!e?.createBuffer||!e?.createShaderModule||!e?.createComputePipeline||!e?.createBindGroup||!e?.queue?.writeBuffer)throw TypeError(`gas free-volume runtime requires a WebGPU-like device`)}function ht(e){if(!e?.clearBuffer||!e?.beginComputePass)throw TypeError(`gas free-volume encode requires a caller-owned GPUCommandEncoder-like object`)}function gt(e,t,n,r,i){let a=e.createBuffer({label:n,size:r,usage:i});return t.push(a),oe(a,e)}function _t(e,t=new Set){for(let n of e)if(!(n==null||t.has(n))){t.add(n);try{n.destroy?.()}catch{}}return t}function vt(e,t,n){let r=Number(e?.size);if(Number.isFinite(r)&&r<t)throw RangeError(`${n} has ${r} bytes; ${t} required`)}function yt(e,t,n,r){if(e===0)return Object.freeze({x:0,y:0,z:1,workgroupCount:0});let i=Math.ceil(e/t),a=Math.min(i,n),o=Math.ceil(i/a);if(o>n)throw RangeError(`${r} exceeds two-dimensional WebGPU dispatch limits`);return Object.freeze({x:a,y:o,z:1,workgroupCount:i})}function bt(e,t){return e?.gridNodeCount===t?.gridNodeCount&&e?.gridShift===t?.gridShift&&e?.gridSpacingM===t?.gridSpacingM&&Array.isArray(e?.gridDims)&&Array.isArray(t?.gridDims)&&e.gridDims.length===3&&t.gridDims.length===3&&e.gridDims.every((e,n)=>e===t.gridDims[n])}function xt(e,t){let n=!1;try{n=e?.ownerRuntime?.ownsExecution?.(e)===!0}catch{n=!1}return!!(e?.schema===`peercompute.ulg.schroeder-spatial-phase-volume-moment.v1`&&e.status===`schroeder-spatial-phase-volume-moment-gpu-build-submitted`&&e.submitPerformed===!0&&e.released!==!0&&e.releaseScheduled!==!0&&n&&e.controlBuffer&&e.momentBuffer&&e.mechanicsFieldView&&le(e.controlBuffer,t)&&le(e.momentBuffer,t))}function St(e,t){let n=!1;try{n=e?.ownerRuntime?.ownsExecution?.(e)===!0}catch{n=!1}return!!(e?.schema===`peercompute.ulg.schroeder-spatial-parent-field-view.v1`&&e.status===`schroeder-spatial-parent-field-view-gpu-build-submitted`&&e.submitPerformed===!0&&e.released!==!0&&n&&e.parentFieldViewBuffer&&le(e.parentFieldViewBuffer,t))}function Ct(e,t,{fineFieldCapacity:n,coarseFieldCapacity:r,nativeFieldCapacities:i=null}){let a=e?.generation;if(!a||!L(e,a)||e.released===!0||a.ready!==!0||a.selected!==!0)throw TypeError(`gas free-volume requires one exact active spatial-generation consumer lease`);let o=Array.isArray(a.mechanicsLevelViews)?a.mechanicsLevelViews:[{selectedLevel:a.phaseVolumeMoment?.selectedLevel,mechanicsGrid:a.phaseVolumeMoment?.mechanicsFieldView?{gridNodeCount:a.phaseVolumeMoment.mechanicsFieldView.gridNodeCount,gridDims:a.phaseVolumeMoment.mechanicsFieldView.gridDims,gridShift:a.phaseVolumeMoment.mechanicsFieldView.gridShift,gridSpacingM:a.phaseVolumeMoment.mechanicsFieldView.gridSpacingM}:null,phaseVolumeMoment:a.phaseVolumeMoment}];if(o.length<1||o.length>16)throw RangeError(`gas free-volume requires one through 16 mechanics levels`);let s=o.map(e=>e.phaseVolumeMoment);if(s.some(e=>!xt(e,t)))throw TypeError(`gas free-volume requires live submitted phase-volume moments`);if(s[0].fieldCapacity!==n||s.length>1&&s.at(-1).fieldCapacity!==r)throw RangeError(`gas free-volume moment capacities do not match the retained runtime tier`);if(s.length>2&&(!i||i.length!==s.length||s.some((e,t)=>e.fieldCapacity!==i[t])))throw RangeError(`gas free-volume requires the complete native capacity tier`);let c=[`generationId`,`deviceOrdinal`,`laneOrdinal`,`leaseToken`,`sourceFamilyId`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`];if(s.some(e=>c.some(t=>e[t]!==s[0][t])))throw TypeError(`gas free-volume moments have torn generation identity`);let l=o.map((e,t)=>{let n=s[t].mechanicsFieldView,r=e.mechanicsGrid??{gridNodeCount:n.gridNodeCount,gridDims:n.gridDims,gridShift:n.gridShift,gridSpacingM:n.gridSpacingM};if(!bt(r,{gridNodeCount:n.gridNodeCount,gridDims:n.gridDims,gridShift:n.gridShift,gridSpacingM:n.gridSpacingM})||s[t].selectedLevel!==o[t].selectedLevel)throw TypeError(`gas free-volume moment lost its exact mechanics grid lineage`);return r}),u=a.mechanicsAdjacentLevelPairs,d=s.length>2?u?.at(-1)?.parentFieldView:a.parentFieldView??null;if(s.length>2){if(!Array.isArray(u)||u.length!==s.length-1||u.some((e,n)=>{let r=e.parentFieldView;return!St(r,t)||r.fineFieldView!==s[n].mechanicsFieldView||r.coarseFieldView!==s[n+1].mechanicsFieldView||r.inheritedFineParentView!==(n?u[n-1].parentFieldView:null)||c.some(e=>r[e]!==s[0][e])||!bt(r.fineGrid,l[n])||!bt(r.coarseGrid,l[n+1])}))throw TypeError(`gas free-volume requires every original adjacent projection`)}else if(s.length===2){if(!St(d,t)||d.fineFieldView!==s[0].mechanicsFieldView||d.coarseFieldView!==s[1].mechanicsFieldView||d.generationId!==s[0].generationId||d.storageGeneration!==s[0].storageGeneration||!bt(d.fineGrid,l[0])||!bt(d.coarseGrid,l[1]))throw TypeError(`gas free-volume requires the exact immutable two-level parent projection`)}else if(d!=null)throw TypeError(`single-level gas free-volume forbids a parent-field projection`);return{generation:a,levelViews:o,moments:s,grids:l,parent:d,identity:Object.fromEntries(c.map(e=>[e,s[0][e]]))}}function wt(e,t,n,r){let i=e?.execution??e;if(i?.schema!==`peercompute.ulg.schroeder-spatial-epoch.v1`||i.abiVersion!==1||i.submitPerformed!==!0||i.released===!0||i.directoryBuffer==null||i.consumerDispatchBuffer==null||i.cellCapacity!==n||i.storageGeneration!==r.storageGeneration||i.physicsTick!==r.physicsTick||i.physicsSubstep!==r.physicsSubstep||i.positionEpoch!==r.positionEpoch||i.topologyEpoch!==r.topologyEpoch||i.chartEpoch!==r.chartEpoch||i.levelEpoch!==r.levelEpoch||i.supportEpoch!==r.supportEpoch||!le(i.directoryBuffer,t)||!le(i.consumerDispatchBuffer,t))throw TypeError(`gas free-volume requires an exact same-epoch submitted gas directory-v1`);if(vt(i.directoryBuffer,i.layout?.byteLength??48*Ge,`gas free-volume directory`),vt(i.consumerDispatchBuffer,3*Ge,`gas free-volume consumer dispatch`),Number.isFinite(Number(i.consumerDispatchBuffer.usage))&&(Number(i.consumerDispatchBuffer.usage)&K.INDIRECT)===0)throw TypeError(`gas free-volume consumer dispatch buffer lacks INDIRECT usage`);return i}function Tt(e,t,n,r,i,a,o,s,c,l){let u=new ArrayBuffer(288),d=new DataView(u),f=(e,t)=>d.setUint32(e*Ge,Number(t)>>>0,!0),p=(e,t)=>d.setInt32(e*Ge,Number(t),!0),m=(e,t)=>d.setFloat32(e*Ge,Number(t),!0);return f(0,e.cellCapacity),f(1,e.fineFieldCapacity),f(2,e.coarseFieldCapacity),f(3,e.exactLevelCount),f(4,e.gasFreeVolumeGeneration),f(5,e.sourceGeneration),f(6,e.directoryGeneration),f(7,e.storageGeneration),f(8,e.grid.chartId),p(9,e.grid.selectedLevel),f(10,e.grid.gridDims[0]),f(11,e.grid.gridDims[1]),f(12,e.grid.gridDims[2]),p(13,e.grid.gridShift),m(14,e.grid.gridSpacingM),m(15,e.overfillToleranceRelative),m(16,e.overfillToleranceAbsoluteM3),e.boxMinM.forEach((e,t)=>m(17+t,e)),e.boxMaxM.forEach((e,t)=>m(20+t,e)),f(23,e.fineMomentGeneration),f(24,e.coarseMomentGeneration),f(25,e.parentCompletionOrdinal),f(26,i.layout.wordLength),f(27,i.layout.cellKeysOffsetWords),f(28,a[0].fieldCapacity),f(29,a.length>1?a.at(-1).fieldCapacity:0),f(30,e.exactLevelCount>1?e.parentCapacityWords:48),f(31,n.gridNodeCount),m(32,n.gridSpacingM),f(33,r?.gridNodeCount??n.gridNodeCount),m(34,r?.gridSpacingM??n.gridSpacingM),[t.deviceOrdinal,t.laneOrdinal,t.leaseToken,t.sourceFamilyId,t.physicsTick,t.physicsSubstep,t.positionEpoch,t.topologyEpoch,t.chartEpoch,t.levelEpoch,t.supportEpoch,a[0].completionOrdinal,a.length>1?a.at(-1).completionOrdinal:0].forEach((e,t)=>f(35+t,e)),f(48,o.x),f(49,o.y),f(50,s.x),f(51,s.y),f(52,c),f(53,e.gasControlVolumeDescriptor.version),f(54,e.gasControlVolumeDescriptor.seal),e.gasControlVolumeDescriptor.boundsWords.forEach((e,t)=>{f(55+t,e)}),l&&(f(67,1),f(68,l.familyId),f(69,l.generation),f(70,l.capacity),f(71,1)),u}function Et(e,{cellCapacity:t,fineFieldCapacity:i,coarseFieldCapacity:a=0,nativeFieldCapacities:o=null,parentFieldCapacities:l=null,arenaCount:u=2,label:d=`ulg-sph-spatial-gas-free-volume`}={}){mt(e);let f=pt(t,`cellCapacity`),p=pt(i,`fineFieldCapacity`),m=Number(a)===0?0:pt(a,`coarseFieldCapacity`),_=pt(u,`arenaCount`,8),y=c({cellCapacity:f});if(pt(e.limits?.maxStorageBuffersPerShaderStage??8,`device.limits.maxStorageBuffersPerShaderStage`)<8)throw RangeError(`gas free-volume requires eight storage bindings`);let b=pt(e.limits?.maxComputeWorkgroupsPerDimension??65535,`device.limits.maxComputeWorkgroupsPerDimension`),x=yt(p,64,b,`gas free-volume fine scatter`),S=yt(m,64,b,`gas free-volume coarse scatter`),C=Math.ceil(Math.log2(f+1))+1,w=pt(e.limits?.maxBufferSize??256*1024*1024,`device.limits.maxBufferSize`,2**53-1),T=pt(e.limits?.maxStorageBufferBindingSize??w,`device.limits.maxStorageBufferBindingSize`,2**53-1);if(y.rowsByteLength>w||y.rowsByteLength>T)throw RangeError(`gas free-volume rows exceed WebGPU buffer limits`);let E=[],ee=Object.freeze({}),te=o?Object.freeze([...o]):null,D=null;try{if(te){if(te.length<3||te[0]!==p||te.at(-1)!==m)throw RangeError(`Invalid gas chain capacity tier`);D=Be(e,{nativeFieldCapacities:te,parentFieldCapacities:l,arenaCount:_,retirementOwner:ee})}let t=D?ot(e,y):null,i=D?st(e):null,a=at(e,y),o=[];for(let t=0;t<_;t+=1)o.push({arenaIndex:t,inUse:!1,retired:!1,token:null,destroyedOwnedBuffers:new Set,aerosolGeometryBuffer:null,historyParamsBuffer:null,chainParamsBuffer:D?gt(e,E,`${d}-arena-${t}-chain-params`,16,K.UNIFORM|K.COPY_DST):null,chainPressureBuffer:D?gt(e,E,`${d}-arena-${t}-chain-pressure`,(64+l.at(-1))*4,K.STORAGE|K.COPY_SRC|K.COPY_DST):null,paramsBuffer:gt(e,E,`${d}-arena-${t}-params`,288,K.UNIFORM|K.COPY_DST),controlBuffer:gt(e,E,`${d}-arena-${t}-control`,y.controlByteLength,K.STORAGE|K.COPY_SRC|K.COPY_DST),rowsBuffer:gt(e,E,`${d}-arena-${t}-rows`,y.rowsByteLength,K.STORAGE|K.COPY_SRC|K.COPY_DST)});let c=ae(e),u=0,w=!1,T=null,O=new WeakMap,ie=new WeakSet,k=new WeakSet,A=new WeakMap,oe=e=>[e.paramsBuffer,e.controlBuffer,e.rowsBuffer,e.aerosolGeometryBuffer,e.historyParamsBuffer,e.chainParamsBuffer,e.chainPressureBuffer].filter(Boolean),se=e=>_t(oe(e),e.destroyedOwnedBuffers);function ce(){if(w)throw ct(`ERR_SPH_GAS_FREE_VOLUME_RUNTIME_DESTROYED`,`gas free-volume runtime is destroyed`);let e=o.find(e=>!e.inUse&&!e.retired);if(!e)throw ct(`ERR_SPH_GAS_FREE_VOLUME_ARENA_EXHAUSTED`,`gas free-volume arenas are under backpressure`);let t=Object.freeze({serial:++u,arenaIndex:e.arenaIndex});return e.inUse=!0,e.token=t,{arena:e,token:t}}function j(e){let t=O.get(e);if(!t||t.execution!==e||t.runtime!==T||Xe.get(e)!==t||k.has(e)||t.arena.inUse!==!0||t.arena.token!==t.token)throw ct(`ERR_SPH_GAS_FREE_VOLUME_FOREIGN_EXECUTION`,`gas free-volume execution is not owned by this runtime`);return t}function ue(e){try{return j(e),!0}catch{return!1}}function M(e,t,n=t?.token){return!!(t&&t.execution===e&&t.runtime===T&&Xe.get(e)===t&&O.get(e)===t&&!k.has(e)&&t.token===n&&t.arena.inUse===!0&&t.arena.token===n)}function de(e,t){let n;try{n=e?.then}catch(e){throw e}if(typeof n!=`function`)throw TypeError(`${t} requires a thenable`);return new Promise((t,r)=>{try{Reflect.apply(n,e,[t,r])}catch(e){r(e)}})}function fe(o,{gasDirectory:w,generationReadFamily:ie,grid:k,boxMinM:A,boxMaxM:ae,gasControlVolumeDescriptor:j,aerosolFamily:ue=void 0,retainedHistoryInput:de=null,chartId:fe=0,overfillToleranceRelative:me=1e-5,overfillToleranceAbsoluteM3:N=1e-12}={}){ht(o);let P=Ct(ie,e,{fineFieldCapacity:p,coarseFieldCapacity:m,nativeFieldCapacities:te}),F=wt(w,e,f,P.identity),I=v(de,{device:e,generation:P.generation,encoder:o,gasDirectory:w}),L=P.moments.length,he=P.grids.at(-1),R={...k,chartId:fe,selectedLevel:P.levelViews.at(-1).selectedLevel};if(!bt(R,he))throw TypeError(`gas free-volume grid must be the exact selected occupancy grid`);for(let e=1;e<L;e++)if(P.levelViews[e].selectedLevel!==P.levelViews[e-1].selectedLevel+1||P.grids[e].gridSpacingM!==Math.fround(P.grids[e-1].gridSpacingM*2))throw RangeError(`gas free-volume requires adjacent exact 2:1 levels`);if(L>2&&!D)throw RangeError(`gas free-volume lacks its complete chain tier`);let z=P.parent?.layout?.wordLength??0,ge=r({cellCapacity:f,fineFieldCapacity:p,coarseFieldCapacity:L>1?m:0,exactLevelCount:L,grid:R,boxMinM:A,boxMaxM:ae,gasControlVolumeDescriptor:j,gasFreeVolumeGeneration:u+1,sourceGeneration:P.identity.generationId,directoryGeneration:F.generationId,storageGeneration:P.identity.storageGeneration,fineMomentGeneration:P.moments[0].generationId,coarseMomentGeneration:L>1?P.moments.at(-1).generationId:0,parentCompletionOrdinal:P.parent?.completionOrdinal??0,parentCapacityWords:z,overfillToleranceRelative:me,overfillToleranceAbsoluteM3:N}),{arena:B,token:_e}=ce(),ve=!1,V=null,ye=0,H=null;try{V=Ae({device:e,generation:P.generation,aerosolFamily:ue});let r=null,u=null,p=null,m=null;if(I){let t=I.descriptor;m=yt(t.rowCapacity,64,b,`gas free-volume retained history scatter`),p=rt(e,y),B.historyParamsBuffer||(B.historyParamsBuffer=gt(e,E,`${d}-arena-${B.arenaIndex}-history-params`,16,K.UNIFORM|K.COPY_DST),ye++),e.queue.writeBuffer(B.historyParamsBuffer,0,new Uint32Array([t.rowCapacity,t.generation,t.seal,t.rowStrideFloats/4]))}if(V&&(vt(V.buffer,V.capacity*96,`gas free-volume aerosol parcels`),u=yt(V.capacity,64,b,`gas free-volume aerosol scatter`),r=it(e,y)),V||I){B.aerosolGeometryBuffer||(B.aerosolGeometryBuffer=gt(e,E,`${d}-arena-${B.arenaIndex}-aerosol-geometry`,n,K.UNIFORM|K.COPY_DST),ye++);let t=P.grids[0],r=new Int32Array(n/4);r.set([...t.gridDims,t.gridShift]),P.grids.forEach((e,t)=>r.set([...e.gridDims,e.gridShift],4+t*4)),e.queue.writeBuffer(B.aerosolGeometryBuffer,0,r)}let v=P.moments[0],te=P.moments.at(-1),k=P.parent?.parentFieldViewBuffer??F.directoryBuffer;vt(v.controlBuffer,64*Ge,`fine gas free-volume moment control`),vt(v.momentBuffer,v.layout.momentByteLength,`fine gas free-volume moment rows`),L===2&&(vt(te.controlBuffer,64*Ge,`coarse gas free-volume moment control`),vt(te.momentBuffer,te.layout.momentByteLength,`coarse gas free-volume moment rows`),vt(k,z*Ge,`gas free-volume parent field view`)),e.queue.writeBuffer(B.paramsBuffer,0,Tt(ge,P.identity,P.grids[0],L>1?P.grids.at(-1):null,F,P.moments,x,S,C,V)),ve=!0,o.clearBuffer(B.controlBuffer),o.clearBuffer(B.rowsBuffer),D&&(H=D.encode(o,{generationReadFamily:ie}),e.queue.writeBuffer(B.chainParamsBuffer,0,new Uint32Array([P.parent.parentFieldCapacity,H.completionOrdinal,0,0])));let A=new Map([[0,F.directoryBuffer],[1,v.controlBuffer],[2,v.momentBuffer],[3,te.controlBuffer],[4,te.momentBuffer],[5,k],[6,B.controlBuffer],[7,B.rowsBuffer]]),ae=(t,n,r=A)=>ne(e,{label:`${d}-arena-${B.arenaIndex}-${n}-bindings`,layout:re(t,0),entries:[...Array.from(r,([e,t])=>({binding:e,resource:e===12&&I?{buffer:t,offset:I.descriptor.controlOffsetBytes,size:64}:{buffer:t}})),{binding:8,resource:{buffer:B.paramsBuffer,offset:0,size:288}}]});if(H){let e=new Map([[0,F.directoryBuffer],[6,B.controlBuffer],[9,H.coarseVolumeBuffer],[10,k],[11,B.chainParamsBuffer]]),n=o.beginComputePass({label:`${d}ValidateChain`});n.setPipeline(t.validate),n.setBindGroup(0,ae(t.validate,`validate-chain`,e)),n.dispatchWorkgroups(1),n.end(),e.set(7,B.rowsBuffer);let r=o.beginComputePass({label:`${d}ScatterChain`});r.setPipeline(t.scatter),r.setBindGroup(0,ae(t.scatter,`scatter-chain`,e));let i=yt(P.parent.parentFieldCapacity,64,b,`gas chain scatter`);r.dispatchWorkgroups(i.x,i.y,i.z),r.end()}else{let e=ae(a.validate,`validate`,new Map([[0,F.directoryBuffer],[1,v.controlBuffer],[3,te.controlBuffer],[5,k],[6,B.controlBuffer]])),t=o.beginComputePass({label:`${d}ValidateAuthority`});t.setPipeline(a.validate),t.setBindGroup(0,e),t.dispatchWorkgroups(1,1,1),t.end();let n=ae(a.scatterFine,`scatter-fine`,new Map([[0,F.directoryBuffer],[1,v.controlBuffer],[2,v.momentBuffer],[5,k],[6,B.controlBuffer],[7,B.rowsBuffer]])),r=o.beginComputePass({label:`${d}ScatterFine`});if(r.setPipeline(a.scatterFine),r.setBindGroup(0,n),r.dispatchWorkgroups(x.x,x.y,x.z),r.end(),L===2){let e=ae(a.scatterCoarse,`scatter-coarse`,new Map([[0,F.directoryBuffer],[3,te.controlBuffer],[4,te.momentBuffer],[5,k],[6,B.controlBuffer],[7,B.rowsBuffer]])),t=o.beginComputePass({label:`${d}ScatterCoarse`});t.setPipeline(a.scatterCoarse),t.setBindGroup(0,e),t.dispatchWorkgroups(S.x,S.y,S.z),t.end()}}if(V){let e=ae(r,`scatter-aerosol`,new Map([[0,F.directoryBuffer],[6,B.controlBuffer],[7,B.rowsBuffer],[9,V.buffer],[10,B.aerosolGeometryBuffer]])),t=o.beginComputePass({label:`${d}ScatterAerosol`});t.setPipeline(r),t.setBindGroup(0,e),t.dispatchWorkgroups(u.x,u.y,u.z),t.end()}let se=I?[[11,I.buffer],[12,I.descriptor.controlBuffer],[13,I.validationBuffer],[14,B.historyParamsBuffer]]:[];if(I){I.validate();let e=ae(p.scatter,`scatter-history`,new Map([[0,F.directoryBuffer],[6,B.controlBuffer],[7,B.rowsBuffer],[10,B.aerosolGeometryBuffer],...se])),t=o.beginComputePass({label:`${d}ScatterHistory`});t.setPipeline(p.scatter),t.setBindGroup(0,e),t.dispatchWorkgroups(m.x,m.y,m.z),t.end()}let ce=ae(p?.build??a.build,`build`,new Map([[0,F.directoryBuffer],[6,B.controlBuffer],[7,B.rowsBuffer],...se])),j=o.beginComputePass({label:`${d}Build`});j.setPipeline(p?.build??a.build),j.setBindGroup(0,ce);let de=Math.ceil(f/64);de<=(Number(e?.limits?.maxComputeWorkgroupsPerDimension)||65535)&&globalThis.__ulgForceIndirectFieldConsumers!==!0?j.dispatchWorkgroups(de):j.dispatchWorkgroupsIndirect(F.consumerDispatchBuffer,0),j.end();let fe=ae(p?.finalize??a.finalize,`finalize`,new Map([[0,F.directoryBuffer],[6,B.controlBuffer],...se])),me=o.beginComputePass({label:`${d}Finalize`});me.setPipeline(p?.finalize??a.finalize),me.setBindGroup(0,fe),me.dispatchWorkgroups(1,1,1),me.end();let N=Object.freeze({schema:s,status:`sph-spatial-gas-free-volume-gpu-encoded`,ready:!0,deviceId:c,arenaIndex:B.arenaIndex,arenaGeneration:_e.serial,gasFreeVolumeSchema:h,gasFreeVolumeGeneration:ge.gasFreeVolumeGeneration,sourceGeneration:ge.sourceGeneration,directoryGeneration:ge.directoryGeneration,storageGeneration:ge.storageGeneration,gasFreeVolumeCellCapacity:f,gasFreeVolumeRowStrideFloats:4,exactLevelCount:L,retainedHistory:I?Object.freeze({generation:I.descriptor.generation,seal:I.descriptor.seal,capacity:I.descriptor.rowCapacity,sourceStrideFloats:I.descriptor.rowStrideFloats,viewVersion:1,dispatchCount:1}):null,aerosol:V?Object.freeze({version:1,familyId:V.familyId,generation:V.generation,capacity:V.capacity,projection:L>2?`quadratic-B-adjacent-chain-A-QCV-W`:L===2?`quadratic-B-geometric-A-QCV-W`:`quadratic-B-QCV-W`,dispatchCount:1}):null,gasControlVolumeDescriptor:ge.gasControlVolumeDescriptor,reductionVersion:3,reductionAlgorithm:`quadratic-capacity-overlap-keyed-atomic-f32-scatter`,reductionWorkComplexity:`O(C + (F + E + K) log C)`,keyedLookupMaxSteps:C,encodedComputePassCount:(L===2?5:4)+(H?L-1:0)+Number(!!V)+Number(!!I),encodedDispatchCount:(L===2?5:4)+(H?3*(L-1):0)+Number(!!V)+Number(!!I),indirectDispatchOffsetBytes:0,retainedGpuBufferBytes:oe(B).reduce((e,t)=>e+Number(t?.size??0),0)+(H?D.retainedGpuBufferBytes/_:0),gpuBufferCreationCountDuringEncode:ye,bufferAllocationCountDuringEncode:ye,readbackPerformed:!1,fullParticleReadbackPerformed:!1,submissionOwnership:`producer-issued-eos-authority-action`}),he={execution:N,runtime:T,device:e,deviceId:c,encoder:o,label:d,arena:B,token:_e,generationReadFamily:ie,chainExecution:H,chainSourceLive:()=>!H||D.ownsExecution(H),acquireChainPressure(t){let n=g(t,{device:e,execution:N}),r=()=>{if(n.validate(),!M(N,he)||!H||!D.ownsExecution(H))throw TypeError(`Gas pressure lost its original volume chain`)};r();let a=!1;return Object.freeze({nativeBuffers:H.nativeAdjointBuffers,completionOrdinal:H.completionOrdinal,validate:r,encode(t,o){if(r(),a||!le(o,e))throw TypeError(`Gas pressure chain requires one original encoding`);a=!0;let s=new Map([[3,n.pressureBuffer],[4,n.directoryBuffer],[6,n.controlBuffer],[7,o],[8,k],[9,B.chainPressureBuffer],[10,B.chainParamsBuffer]]),c=ne(e,{label:`ulg-sph-gas-chain-pressure`,layout:i.bindGroupLayout,entries:[...s].map(([e,t])=>({binding:e,resource:{buffer:t}}))});t.clearBuffer(B.chainPressureBuffer);let u=t.beginComputePass();u.setBindGroup(0,c),u.setPipeline(i.pipelines[0]),u.dispatchWorkgroups(1);let d=Math.ceil(l.at(-1)/64),f=e.limits?.maxComputeWorkgroupsPerDimension??65535;u.setPipeline(i.pipelines[1]),u.dispatchWorkgroups(Math.min(d,f),Math.ceil(d/f)),u.setPipeline(i.pipelines[2]),u.dispatchWorkgroups(1),u.end(),D.encodePullback(t,H,{coarseValuesBuffer:B.chainPressureBuffer,offsetWords:64,coarseRecord:!0,ownerToken:ee});for(let e of H.nativeAdjointBuffers)t.copyBufferToBuffer(H.controlBuffer,0,e,128,64)}})},aerosolRead:V,aerosolSourceLive:()=>De(V,{device:e,generation:P.generation,aerosolFamily:ue}),historySourceLive:()=>{try{return I==null||I.validate()===!0}catch{return!1}},gasDirectory:w,activeEosReceipt:null,consumerSubmitted:!1,consumerDiscardRequired:!1,consumerBindCount:0,consumerSubmitCount:0,consumerAbandonCount:0,released:!1,isLive:()=>M(N,he),markSubmitted:()=>pe(N)};return O.set(N,he),Xe.set(N,he),N}catch(e){Oe(V);let t=H??e.chainVolumeExecution;throw t&&D.retireWithOwner(t,ee,{retireArena:!0}),ve&&(B.retired=!0,se(B)),B.inUse=!1,B.token=null,e}}function pe(e){let t=j(e);return ie.has(e)?!1:(t.chainExecution&&D.markSubmitted(t.chainExecution,ee),ie.add(e),!0)}function me(e,t,{deviceLost:n=!1,token:r=t?.token}={}){if(!M(e,t,r))return!1;A.delete(e),t.chainExecution&&D.retireWithOwner(t.chainExecution,ee,{retireArena:n}),n&&(t.arena.retired=!0,se(t.arena)),t.arena.inUse=!1,t.arena.token=null;let i=Ze.get(t.activeEosReceipt);return i?.record===t&&(i.state=`terminal`),t.activeEosReceipt=null,Oe(t.aerosolRead),t.released=!0,k.add(e),ie.delete(e),O.delete(e),!0}function N(e,{discardedEncoder:t=!1}={}){if(t!==!0)throw TypeError(`gas free-volume release requires { discardedEncoder: true }`);let n=j(e);if(n.activeEosReceipt)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_BORROWED`,`gas free-volume execution has an outstanding EOS consumer receipt`);if(ie.has(e))throw Error(`submitted gas free-volume execution requires a queue fence`);return me(e,n)}function P(e,t){let n=j(e);if(!ie.has(e))throw Error(`unsubmitted gas free-volume execution requires discarded release`);let r=A.get(e);if(r){if(r.kind===`submission-fence`&&r.evidence===t)return r.promise;throw ct(`ERR_SPH_GAS_FREE_VOLUME_RELEASE_ALREADY_PENDING`,`gas free-volume execution already has a different pending release`)}let i=de(t,`gas free-volume queue release`),a={kind:`submission-fence`,evidence:t,record:n,token:n.token,promise:null};return a.promise=i.then(()=>A.get(e)===a?(A.delete(e),me(e,n,{token:a.token})):!1,t=>{throw A.get(e)===a&&A.delete(e),t}),A.set(e,a),a.promise}function F(e){let t=j(e);if(!M(e,t)||t.activeEosReceipt||A.has(e)||!ie.has(e)||t.consumerSubmitted!==!0||t.released)throw q(`ERR_SPH_GAS_FREE_VOLUME_QUEUE_ORDERED_RELEASE_STALE`,`queue-ordered gas free-volume release requires one exact submitted idle execution`);return t}function I(e){try{return F(e),!0}catch{return!1}}function L(e){return me(e,F(e))}function he(t,n){if(n!==e.lost)throw TypeError(`gas free-volume device-loss release requires the exact GPUDevice.lost promise`);let r=j(t),i=A.get(t);if(i?.kind===`device-loss`&&i.evidence===n)return i.promise;let a=de(n,`gas free-volume device-loss release`),o={kind:`device-loss`,evidence:n,record:r,token:r.token,promise:null},s=()=>A.get(t)===o?(A.delete(t),me(t,r,{deviceLost:!0,token:o.token})):!1;return o.promise=a.then(s,s),A.set(t,o),o.promise}function R(){return o.reduce((e,t)=>e+ +!!t.inUse,0)}function z(){if(w)return!1;if(R()>0)throw Error(`gas free-volume runtime still has active executions`);w=!0,D?.destroy();for(let e of o)se(e);return!0}let ge=o.reduce((e,t)=>e+oe(t).reduce((e,t)=>e+Number(t?.size??0),0),0);return T=Object.freeze({schema:h,status:`sph-spatial-gas-free-volume-gpu-runtime-ready`,deviceId:c,cellCapacity:f,fineFieldCapacity:p,coarseFieldCapacity:m,arenaCount:_,pipelineCount:Object.keys(a).length,reductionVersion:3,reductionAlgorithm:`quadratic-capacity-overlap-keyed-atomic-f32-scatter`,reductionWorkComplexity:`O(C + (F + E + K) log C)`,keyedLookupMaxSteps:C,retainedGpuBufferCount:_*(D?5:3)+(D?.retainedGpuBufferCount??0),retainedGpuBufferBytes:ge+(D?.retainedGpuBufferBytes??0)}),Ye.set(T,{runtime:T,device:e,deviceId:c,encode:fe,ownsExecution:ue,isExecutionSubmitted:e=>ie.has(e)&&ue(e),releaseExecution:N,releaseExecutionAfter:P,releaseExecutionAfterDeviceLoss:he,canReleaseExecutionQueueOrdered:I,releaseExecutionQueueOrdered:L,activeExecutionCount:R,destroy:z}),T}catch(e){throw D?.destroy(),_t(E),e}}function Dt(e){let t=lt(e);if(!t)throw ct(`ERR_SPH_GAS_FREE_VOLUME_FOREIGN_RUNTIME`,`gas free-volume operation requires the exact producer-issued runtime`);return t}function Ot(e,t,n){return Dt(e).encode(t,n)}function kt(e,t){return lt(e)?.isExecutionSubmitted(t)===!0}function At(e){return Dt(e).activeExecutionCount()}function jt(e,t,n){return Dt(e).releaseExecution(t,n)}function Mt(e,t,n){return Dt(e).releaseExecutionAfter(t,n)}function Nt(e,t,n){return Dt(e).releaseExecutionAfterDeviceLoss(t,n)}function Pt(e,t){return lt(e)?.canReleaseExecutionQueueOrdered(t)===!0}function Ft(e,t){return Dt(e).releaseExecutionQueueOrdered(t)}function It(e){let t=lt(e);return t?t.destroy():!1}function Lt(e,t){let n=ut(e);if(!n?.chainExecution||!n.isLive())throw TypeError(`Gas pressure requires its live multilevel free-volume owner`);return n.acquireChainPressure(t)}function Rt(e,t={}){let n=ut(e);if(!n)return null;let r=t?.device===n.device,i={schema:qe,status:`sph-spatial-gas-free-volume-telemetry-only`,telemetryOnly:!0,bindable:!1,exactExecutionObserved:!0,deviceAuthenticated:r,liveObserved:n.isLive(),submittedObserved:n.consumerSubmitted,consumerBorrowedObserved:!!n.activeEosReceipt,discardRequiredObserved:n.consumerDiscardRequired,releasedObserved:n.released};return r&&Object.assign(i,{deviceId:n.deviceId,arenaIndex:e.arenaIndex,arenaGeneration:e.arenaGeneration,gasFreeVolumeGeneration:e.gasFreeVolumeGeneration,sourceGeneration:e.sourceGeneration,directoryGeneration:e.directoryGeneration,storageGeneration:e.storageGeneration,gasFreeVolumeCellCapacity:e.gasFreeVolumeCellCapacity,gasFreeVolumeRowStrideFloats:e.gasFreeVolumeRowStrideFloats,aerosol:e.aerosol}),Object.freeze(i)}function zt(e){let t=ut(e);if(!t)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_UNBRANDED`,`Gas free-volume EOS encoding requires the exact producer-issued execution`);if(t.released||!t.isLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_TERMINAL`,`Gas free-volume execution is released or no longer owns its arena`);if(!t.chainSourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_CHAIN_SOURCE_STALE`,`Gas free-volume lost its original adjacent-chain source`);if(!t.aerosolSourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_AEROSOL_SOURCE_STALE`,`Gas free-volume EOS authority lost its exact sealed aerosol source`);if(!t.historySourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_HISTORY_SOURCE_STALE`,`Gas free-volume EOS authority lost its original retained history`);if(t.consumerSubmitted)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_CONSUMED`,`Gas free-volume execution was already submitted by its EOS consumer`);if(t.consumerDiscardRequired)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_DISCARD_REQUIRED`,`Gas free-volume execution must be discarded after its abandoned encoder mutation`);return t}function Bt(e){let t=Object.freeze({schema:Ke,status:`sph-spatial-gas-free-volume-eos-consumer-borrowed`,deviceId:e.deviceId,gasFreeVolumeGeneration:e.execution.gasFreeVolumeGeneration,sourceGeneration:e.execution.sourceGeneration,directoryGeneration:e.execution.directoryGeneration,storageGeneration:e.execution.storageGeneration,aerosol:e.execution.aerosol,expectedPassCount:Je.length}),n={receipt:t,action:Object.freeze({schema:Ke,status:`sph-spatial-gas-free-volume-eos-authority-encoded`,receipt:t,gasFreeVolumeGeneration:e.execution.gasFreeVolumeGeneration,sourceGeneration:e.execution.sourceGeneration,directoryGeneration:e.execution.directoryGeneration,storageGeneration:e.execution.storageGeneration,gasFreeVolumeCellCapacity:e.execution.gasFreeVolumeCellCapacity,gasFreeVolumeRowStrideFloats:e.execution.gasFreeVolumeRowStrideFloats,aerosol:e.execution.aerosol}),record:e,execution:e.execution,state:`borrowed`,nextPassIndex:0,encoderMutationStarted:!1};return Ze.set(t,n),e.activeEosReceipt=t,n}function Vt(e){let t=Ze.get(e),n=t?.record;return!n||t.receipt!==e||t.state!==`borrowed`||n.activeEosReceipt!==e?!1:(t.state=`abandoned`,n.activeEosReceipt=null,n.consumerDiscardRequired||=t.encoderMutationStarted||t.nextPassIndex>0,n.consumerAbandonCount+=1,!0)}function Ht(e,t,n){let r=zt(e),i;if(t==null){if(r.activeEosReceipt)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_BORROWED`,`Gas free-volume execution already has an outstanding EOS receipt`);i=Bt(r)}else if(i=Ze.get(t),!i||i.receipt!==t||i.execution!==e||i.record!==r||i.state!==`borrowed`||r.activeEosReceipt!==t)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_RECEIPT_INVALID`,`Gas free-volume EOS encoding requires the exact active receipt`);try{let e=`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_OPTIONS_INVALID`;if(!n||typeof n!=`object`||Array.isArray(n))throw J(e,`Gas free-volume EOS options must be an object`);let t;try{t=Reflect.ownKeys(n)}catch(t){throw J(e,`Gas free-volume EOS options could not be inspected`,t)}let a=new Set([`device`,`encoder`,`pass`,`passEncoder`,`bindGroupLayout`,`bindGroupIndex`,`publicEntries`]);if(t.some(e=>!a.has(e)))throw J(e,`Gas free-volume EOS options contain an unsupported property`);let o=t=>dt(n,t,`gas free-volume EOS options.${t}`,e).value,s=o(`device`),c=o(`encoder`),l=o(`pass`),u=o(`passEncoder`),d=o(`bindGroupLayout`),f=o(`publicEntries`),p=t.includes(`bindGroupIndex`)?o(`bindGroupIndex`):0;if(s!==r.device)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_DEVICE_MISMATCH`,`Gas free-volume execution belongs to another WebGPU device`);if(c!==r.encoder)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_ENCODER_MISMATCH`,`Gas free-volume EOS binding requires its exact producing encoder`);let m=Je.indexOf(l);if(m<0)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_PASS_INVALID`,`Gas free-volume EOS pass must be aggregate, gradient, or finalize`);if(m<i.nextPassIndex)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_PASS_REPLAY`,`Gas free-volume EOS pass ${l} was already encoded`);if(m!==i.nextPassIndex)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_PASS_ORDER`,`Gas free-volume EOS pass ${l} is out of order`);if(!Number.isInteger(p)||p<0||p>4294967295)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_BIND_GROUP_INDEX_INVALID`,`Gas free-volume EOS bindGroupIndex must be a u32`);let h=ft(f,s),g=s?.createBindGroup,_=u?.setBindGroup;if(typeof g!=`function`)throw TypeError(`device.createBindGroup must be a function`);if(typeof _!=`function`)throw TypeError(`passEncoder.setBindGroup must be a function`);if(!d||typeof d!=`object`&&typeof d!=`function`)throw TypeError(`bindGroupLayout must be a WebGPU layout object`);let v=l===`finalize`?`finalizer`:l,y=ne(s,{label:`${r.label}-eos-${v}-bind-group`,layout:d,entries:[...h,{binding:5,resource:{buffer:r.arena.rowsBuffer}},{binding:6,resource:{buffer:r.arena.controlBuffer}}]});return i.encoderMutationStarted=!0,_.call(u,p,y),i.nextPassIndex+=1,r.consumerBindCount+=1,i.action}catch(e){throw Vt(i.receipt),e}}function Ut(e,t){let n=Ze.get(e),r=n?.record;if(!r||n.receipt!==e||n.state!==`borrowed`||r.activeEosReceipt!==e)return!1;if(t!==r.device)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_DEVICE_MISMATCH`,`Gas free-volume EOS submission requires its exact WebGPU device`);if(!r.isLive()||r.released||r.consumerDiscardRequired)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_TERMINAL`,`Gas free-volume EOS submission lost its live execution owner`);if(!r.chainSourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_CHAIN_SOURCE_STALE`,`Gas free-volume lost its original adjacent-chain source`);if(!r.aerosolSourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_AEROSOL_SOURCE_STALE`,`Gas free-volume EOS submission lost its exact sealed aerosol source`);if(!r.historySourceLive())throw q(`ERR_SPH_GAS_FREE_VOLUME_HISTORY_SOURCE_STALE`,`Gas free-volume EOS submission lost its original retained history`);if(n.nextPassIndex!==Je.length)throw q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_PASSES_INCOMPLETE`,`Gas free-volume EOS submission requires all three declared passes`);let i=r.encoder?.finish,a=r.device?.queue?.submit;if(typeof i!=`function`||typeof a!=`function`)throw TypeError(`Gas free-volume EOS submission requires encoder.finish and queue.submit`);try{let e=i.call(r.encoder);a.call(r.device.queue,[e])}catch(t){throw Vt(e),t}if(r.markSubmitted()!==!0)throw n.state=`terminal`,r.activeEosReceipt=null,r.consumerDiscardRequired=!0,q(`ERR_SPH_GAS_FREE_VOLUME_AUTHORITY_SUBMIT_TRANSITION`,`Gas free-volume EOS queue submitted but owner transition was inconsistent`);return n.state=`submitted`,r.activeEosReceipt=null,r.consumerSubmitted=!0,r.consumerSubmitCount+=1,!0}var Wt=`peercompute.ulg.sph-spatial-gas-species-diagnostic.v1`,Gt=Object.freeze({INITIALIZED:1,SOURCE_READY:2,CELL_PRESENT:4,SPECIES_PRESENT:8,PARTIAL_PRESSURE_READY:16,CELL_ISOTHERMAL:32,SPECIES_ISOTHERMAL:64,REDUCED_LAW_READY:128,SATURATION_READY:256,SPECIES_ABSENT:512,CELL_ABSENT:1024,SOURCE_UNAVAILABLE:2048,INVALID_MEMBER:4096,TEMPERATURE_FALLBACK:8192,MIXED_CELL_TEMPERATURE:16384,MIXED_SPECIES_TEMPERATURE:32768,LAW_UNAVAILABLE:65536,LAW_AMBIGUOUS:1<<17,NUMERIC_UNDERFLOW:1<<18,NUMERIC_OVERFLOW:1<<19,NUMERIC_INVALID:1<<20,PARAMETERS_INVALID:1<<21,PROVENANCE_INVALID:1<<22,SOURCE_EMPTY:1<<23});Object.freeze({MAGIC:0,VERSION:1,STATUS_FLAGS:2,EXECUTION_GENERATION:3,SOURCE_STORAGE_GENERATION:4,DIRECTORY_GENERATION:5,CONTROL_VOLUME_GEOMETRY_SEAL:6,CELL_INDEX:7,MATERIAL_ID:8,SPECIES_MOLES:9,SPECIES_MOLE_TEMPERATURE_K:10,SPECIES_PARTIAL_PRESSURE_PA:11,TOTAL_CELL_PRESSURE_PA:12,FREE_VOLUME_M3:13,SPECIES_MIN_TEMPERATURE_K:14,SPECIES_MAX_TEMPERATURE_K:15,CELL_MIN_TEMPERATURE_K:16,CELL_MAX_TEMPERATURE_K:17,SATURATION_PRESSURE_PA:18,SUPERSATURATION_RATIO:19,LOG_SATURATION_OVER_REFERENCE:20,SPECIES_PRODUCT_ROW_COUNT:21,SPECIES_PARTICLE_ROW_COUNT:22});var Kt=`
${Object.entries(Gt).map(([e,t])=>`const SGD_${e}: u32 = ${t}u;`).join(`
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
`,qt=globalThis.GPUBufferUsage?.STORAGE??128,Jt=globalThis.GPUBufferUsage?.UNIFORM??64,Yt=globalThis.GPUBufferUsage?.COPY_SRC??4,Xt=globalThis.GPUBufferUsage?.COPY_DST??8,Zt=128;function Qt(e,t,n){if(e==null)return null;let r=e.materialId,i=e.thermalMaterialTable;if(!Number.isInteger(r)||r<1||r>16777215)throw TypeError(`Species diagnostic requires an exact f32 material ID`);if(i?.schema!==`peercompute.ulg.sph-gpu-thermal-material-table.v1`||!(i.records instanceof Float32Array)||!(i.segments instanceof Float32Array)||i.records.length%8!=0||i.segments.length%12!=0)throw TypeError(`Species diagnostic requires the packed thermal material/segment table`);let a=new Float32Array(Math.max(1,i.records.length+i.segments.length));a.set(i.records),a.set(i.segments,i.records.length);let o=2166136261;for(let e of new Uint8Array(a.buffer))o=Math.imul(o^e,16777619)>>>0;let s=2**Math.ceil(Math.log2(Math.max(4,a.byteLength))),c=Math.min(t.limits?.maxBufferSize??1/0,t.limits?.maxStorageBufferBindingSize??1/0);if(!Number.isSafeInteger(n)||n<1||n*Zt>c||s>c)throw RangeError(`Species diagnostic exceeds the device storage-buffer limit`);return Object.freeze({materialId:r,materialRecordCount:i.records.length/8,thermalSegmentCount:i.segments.length/12,thermalOffsetFloats:i.records.length,closureFingerprint:`fnv1a32:${o.toString(16).padStart(8,`0`)}`,values:a,closureCapacityBytes:s})}function $t({device:e,slot:t,allocate:n,encoder:r,eosEntries:i,eosWgsl:a,options:o,productBuffer:s,productByteLength:c,productCapacity:l,productStride:u,particleCount:d,dispatch:f}){if(!o)return null;let p=(r,i,a)=>{let o=n(e,{label:`${t.label}-species-${r}`,size:i,usage:a});return t.speciesDiagnosticBuffers.push(o),o};t.speciesDiagnosticParamsBuffer??=p(`params`,32,Jt|Xt),t.speciesDiagnosticRowsBuffer??=p(`rows`,t.capacity*Zt,qt|Yt|Xt),(!t.speciesDiagnosticClosureBuffer||t.speciesDiagnosticClosureBuffer.size<o.closureCapacityBytes)&&(t.speciesDiagnosticClosureBuffer=p(`closure`,o.closureCapacityBytes,qt|Xt));let m=new ArrayBuffer(32),h=new DataView(m);h.setFloat32(0,o.materialId,!0),[o.materialRecordCount,o.thermalSegmentCount,o.thermalOffsetFloats,l,u,d].forEach((e,t)=>h.setUint32(4+t*4,e,!0)),e.queue.writeBuffer(t.speciesDiagnosticParamsBuffer,0,m),e.queue.writeBuffer(t.speciesDiagnosticClosureBuffer,0,o.values);let g=E(e,{cacheKey:`ulg-sph-spatial-gas-species-diagnostic.v2`,label:`ulg-sph-spatial-gas-species-diagnostic`,code:`${a}\n${Kt}`,entryPoint:`diagnose_species_cells`,bindings:[O(0,`read-only-storage`),O(1,`read-only-storage`),O(2,`storage`),O(3,`uniform`),O(4,`storage`),O(7,`uniform`),O(8,`read-only-storage`),O(9,`read-only-storage`),O(10,`storage`)]}),_=e.createBindGroup({label:`${t.label}-species-diagnostic-bind-group`,layout:g.bindGroupLayout,entries:[...i,{binding:7,resource:{buffer:t.speciesDiagnosticParamsBuffer}},{binding:8,resource:{buffer:t.speciesDiagnosticClosureBuffer}},{binding:9,resource:{buffer:s,offset:0,size:c}},{binding:10,resource:{buffer:t.speciesDiagnosticRowsBuffer}}]}),v=r.beginComputePass({label:`${t.label}-species-diagnostic-pass`});return v.setPipeline(g.pipeline),v.setBindGroup(0,_),v.dispatchWorkgroups(f,1,1),v.end(),Object.freeze({schema:Wt,status:`gpu-submitted-diagnostic-only`,materialId:o.materialId,closureFingerprint:o.closureFingerprint,materialRecordCount:o.materialRecordCount,thermalSegmentCount:o.thermalSegmentCount,cellCapacity:t.capacity,rowWords:32,diagnosticOnly:!0,authoritativeStateMutation:!1,saturationModel:`reduced-constant-latent-heat-carrier-inverse`,scientificValidation:!1,dispatchCount:1,readbackPerformed:!1})}function en(e,t,n){let r=new Uint32Array(e),i=new Float32Array(e);if(r.length!==32||r[0]!==1397179441||r[1]!==1||r[3]!==t.executionGeneration||r[4]!==t.storageGeneration||r[5]!==t.spatialGenerationId||r[6]!==t.gasControlVolumeDescriptor.seal||r[7]!==n||i[8]!==t.speciesDiagnostics.materialId)throw Error(`Species diagnostic packet does not match its retained source identity`);return Object.freeze({...t.speciesDiagnostics,status:`observed-diagnostic-snapshot`,statusFlags:r[2],partialPressureReady:(r[2]&Gt.PARTIAL_PRESSURE_READY)!==0,saturationReady:(r[2]&Gt.SATURATION_READY)!==0,executionGeneration:r[3],storageGeneration:r[4],spatialGenerationId:r[5],geometrySeal:r[6],cellIndex:n,speciesMoles:i[9],speciesMoleTemperatureK:i[10],speciesPartialPressurePa:i[11],totalCellPressurePa:i[12],freeVolumeM3:i[13],speciesTemperatureMinK:i[14],speciesTemperatureMaxK:i[15],cellTemperatureMinK:i[16],cellTemperatureMaxK:i[17],saturationPressurePa:i[18],supersaturationRatio:i[19],logSaturationOverReference:i[20],productSourceCount:r[21],particleSourceCount:r[22],rawWords:Object.freeze(Array.from(r)),readbackPerformed:!0,readbackByteLength:Zt,mapAsyncCount:1,hostMaterializedRowCount:0})}var tn=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v1`,nn=`peercompute.ulg.sph-retained-gas-cell-eos-source.v1`,rn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v1`,an=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v2`,on=`peercompute.ulg.sph-retained-gas-cell-eos-source.v2`,sn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v2`,cn=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v3`,ln=`peercompute.ulg.sph-retained-gas-cell-eos-source.v3`,un=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v3`,dn=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v4`,fn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v4`,pn=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v5`,mn=`peercompute.ulg.sph-retained-gas-cell-eos-source.v4`,hn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v5`,gn=`peercompute.ulg.sph-retained-spatial-gas-ledger-source.v7`,_n=`peercompute.ulg.sph-retained-gas-cell-eos-source.v5`,vn=`peercompute.ulg.sph-spatial-gas-ledger-eos-execution.v7`,yn=`peercompute.ulg.sph-gas-pressure-authority-telemetry.v1`,bn=`peercompute.ulg.sph-gas-pressure-consumer-receipt.v1`,xn=`peercompute.ulg.sph-gas-pressure-mechanics-binding.v2`,Sn=u,Cn=16,wn=12,Tn=64,En=3,Dn=1397178675,On=4,kn=36,An=36*Uint32Array.BYTES_PER_ELEMENT,jn=Object.freeze({INITIALIZED:1,COMPACT_READY:2,DIRECTORY_READY:4,EOS_READY:8,PRESSURE_READY:16,EMPTY:32,FAILED:2147483648}),Mn=Object.freeze({INVALID_CANDIDATE:1,CONSERVATION:2,COMPACTION_OVERFLOW:4,DIRECTORY_REJECTED:8,EOS_INVALID:16,COUNT_MISMATCH:32,GENERATION_MISMATCH:64,CAPACITY_OVERFLOW:128,FREE_VOLUME_INVALID:256,PRODUCT_HISTORY_AUTHORITY_INVALID:512}),Y=Object.freeze({MAGIC:0,VERSION:1,STATUS_FLAGS:2,ERROR_FLAGS:3,EXECUTION_GENERATION:4,COMPLETION_GENERATION:5,SOURCE_STORAGE_GENERATION:6,SOURCE_CAPACITY:7,LIVE_RESIDUAL_COUNT:8,DIRECTORY_GENERATION:9,DIRECTORY_CELL_COUNT:10,READY_PRESSURE_COUNT:11,INVALID_CANDIDATE_COUNT:12,COMPACTION_OVERFLOW_COUNT:13,DIRECTORY_ERROR_COUNT:14,EOS_ERROR_COUNT:15,SS_KEY_DISPATCH_X:16,SS_KEY_DISPATCH_Y:17,SS_KEY_DISPATCH_Z:18,SS_ASSEMBLE_DISPATCH_X:19,SS_ASSEMBLE_DISPATCH_Y:20,SS_ASSEMBLE_DISPATCH_Z:21,EOS_AGGREGATE_DISPATCH_X:22,EOS_AGGREGATE_DISPATCH_Y:23,EOS_AGGREGATE_DISPATCH_Z:24,EOS_GRADIENT_DISPATCH_X:25,EOS_GRADIENT_DISPATCH_Y:26,EOS_GRADIENT_DISPATCH_Z:27,COMPACT_STRIDE:28,ACTIVE_NODE_STRIDE:29,PRESSURE_STRIDE:30,FREE_VOLUME_READY_COUNT:31,PROJECTION_VERSION:32,CONTROL_VOLUME_GEOMETRY_SEAL:33,POLYTOPE_HIT_COUNT:34,POLYTOPE_MISS_COUNT:35}),Nn=`none`,Pn=`full-spatial-gas-oracle`,Fn=`particle-xn-or-reaction-product-event-birth-position`,In=`sph-particle-and-reaction-residual-gas-ledger`,Ln=8.31446261815324,Rn=293.15,zn=4096,Bn=o.length,Vn=t.length,Hn=p.length,Un=16777215,Wn=Uint32Array.BYTES_PER_ELEMENT,X=Float32Array.BYTES_PER_ELEMENT,Gn=256,Z={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},Kn={READ:globalThis.GPUMapMode?.READ??1},qn=new WeakMap,Jn=new WeakMap,Yn=new WeakMap;function Xn(e,{device:t,generation:n,encoder:r,gasDirectory:i}={}){if(e==null)return null;let a=Yn.get(e);if(!a||a.device!==t||a.generation!==n||a.encoder!==r||a.gasDirectory!==i)throw TypeError(`Gas occupied volume requires the original EOS history input and encoder`);return a.validate(),a}var Zn=new WeakMap,Qn=new WeakMap,$n=new WeakMap,er=new WeakMap,tr=new WeakMap,nr=new WeakMap;function rr(e,{device:t,execution:n}={}){let r=nr.get(e);if(!r||r.device!==t||r.execution!==n)throw TypeError(`Chain pressure requires its original EOS-issued input`);return r.validate(),r}function ir(e,{device:t,generation:n,ambientPressurePa:r}={}){let i=hi(e),a=n?.mechanicsLevelViews;if(t!==i.device||n!==i.schroederSpatialEpochGeneration||!Array.isArray(a)||a.length<3||a.length>z||a.length!==n.mechanicsLevelCount||i.pressureMechanicsFamily||!Number.isFinite(r)||r<0)throw $(`Multilevel pressure requires one complete original native family and common ambient pressure`);let o=Object.freeze({}),s=Object.freeze({}),c={handle:o,input:s,record:i,fields:Object.freeze(a.map(e=>e.mechanicsFieldView)),ambientPressurePa:Math.fround(r),completed:0,closed:!1,projectionEncoded:!1,projection:null};i.pressureMechanicsFamily=c,nr.set(s,Object.freeze({device:t,execution:i.gasFreeVolumeExecution,validate:()=>{if(i.pressureMechanicsFamily!==c||c.closed||i.terminal||i.released||i.releasePromise||i.releaseAttempted||i.slot.retainedExecution!==i.execution||i.slot.ownerToken!==i.ownerToken||!L(i.generationConsumerLease,n))throw $(`Multilevel pressure family lost its original owner`)},pressureBuffer:i.slot.gasPressureCellsBuffer,controlBuffer:i.slot.controlBuffer,directoryBuffer:i.spatialGeneration.execution.directoryBuffer}));try{return c.projection=Lt(i.gasFreeVolumeExecution,s),tr.set(o,c),o}catch(e){throw i.pressureMechanicsFamily=null,nr.delete(s),e}}function ar(e){let t=tr.get(e);if(!t||t.closed||t.completed!==t.fields.length||!t.record.released)throw $(`Every native pressure consumer must submit before family completion`);return t.closed=!0,nr.delete(t.input),!0}function or(e){let t=tr.get(e);if(!t||t.closed)return!1;let n=t.record;return n.activePressureConsumerReceipt&&Li(n.activePressureConsumerReceipt),t.closed=!0,nr.delete(t.input),n.terminal||n.released||qi(n.execution)}function sr(e,{device:t,encoder:n,ambientPressurePa:r}={}){let i=er.get(e);if(!i||i.device!==t||i.record.activePressureConsumerReceipt!==i.receipt)throw $(`Pressure projection requires the exact borrowed mechanics binding`);let a=i.record.pressureMechanicsFamily;if(!a)return!1;let o=$n.get(i.receipt);if(a.closed||o.state!==`borrowed`||o.familyIndex!==a.completed||!Object.is(Math.fround(r),a.ambientPressurePa))throw $(`Native pressure must use the original family order and ambient pressure`);if(a.projection.validate(),!a.projectionEncoded){if(a.completed!==0)throw $(`Pressure transpose must precede every native consumer`);a.projection.encode(n,i.paramsBuffer),a.projectionEncoded=!0}return o.projectionPrepared=!0,!0}var cr=new WeakMap,lr=new WeakSet,ur=new WeakMap,dr=new WeakMap,fr=null,pr=()=>fr??=e(()=>import(`./sphSpatialGasCaloricAdmission-BihLUvAI.js`),[],import.meta.url),mr=`sph-spatial-gas-ledger-eos-v5-pressure-authority`,hr=ie({producerFamily:mr});function Q(e,t){let n=Error(t);return n.code=e,n}function gr(e){let t=Qn.get(e);return t?.gasCellSource===e?t:null}function _r(e){let t=e.activePressureConsumerReceipt,n=$n.get(t);n?.record===e&&n.state===`borrowed`&&(n.state=`terminal`),e.activePressureConsumerReceipt=null}function vr(e,t,{positive:n=!1}={}){let r=e;if(typeof r!=`number`||!Number.isInteger(r)||r<+!!n||r>4294967295)throw RangeError(`${t} must be an integer in [${+!!n}, 4294967295]`);return r}function yr(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n)||!(n>0))throw RangeError(`${t} must be a positive finite f32`);return n}function br(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n)||n<0)throw RangeError(`${t} must be a non-negative finite f32`);return n}function xr(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n))throw RangeError(`${t} must be a finite f32`);return n}function Sr(e){let t=1;for(;t<e;)t*=2;return t}function Cr(e){return Math.max(4,Math.ceil(e/4)*4)}function wr(e,t){let n=vr(t,`spatial gas rowCount`,{positive:!0}),r=Math.max(1,Math.ceil(n/64)),i=Number(e?.limits?.maxComputeWorkgroupsPerDimension??65535),a=Number.isInteger(i)&&i>0?i:65535;if(r>a){let e=RangeError(`spatial gas/EOS dispatch requires ${r} x-workgroups; device limit is ${a}`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DISPATCH_LIMIT`,e.requiredWorkgroups=r,e.maxComputeWorkgroupsPerDimension=a,e}return r}function Tr(e){return((e|0)^2147483648)>>>0}function Er(e,t){let n=e.createBuffer(t);try{return oe(n,e)}catch(e){try{n?.destroy?.()}catch{}throw e}}function Dr(e,t){return!t||e.destroyedBuffers.has(t)?!1:(e.destroyedBuffers.add(t),t.destroy?.(),!0)}function Or(e){if(e.destroyed)return!1;e.destroyed=!0;let t=null;for(let n of[e.compactRowsBuffer,e.activeNodeBuffer,e.gasPressureCellsBuffer,e.gasMixtureMomentsBuffer,...e.caloricBuffers,e.candidateFlagsBuffer,e.candidateOffsetsBuffer,e.controlBuffer,e.paramsBuffer,...e.speciesDiagnosticBuffers])try{Dr(e,n)}catch(e){t??=e}if(!e.compactionScanDestroyed&&e.compactionScan){e.compactionScanDestroyed=!0;try{e.compactionScan.destroy?.()}catch(e){t??=e}}if(t)throw t;return!0}function kr(e){if(e==null||typeof e!=`object`&&typeof e!=`function`)return null;let t;try{t=e.then}catch{return null}return typeof t==`function`?new Promise((n,r)=>{try{t.call(e,n,r)}catch(e){r(e)}}):null}function Ar(e,t,n){return e.releaseAttempted=!0,e.quarantined=!0,e.terminal=!0,e.status=t,e.slot.terminal=!0,n&&e.deferredCleanupReadbackTelemetry.markUnknown(n),!1}function jr(e,t,n){let r=`ulg-sph-spatial-gas-ledger-eos-${t}-arena-${n}`,i={arenaIndex:n,label:r,capacity:t,inUse:!1,terminal:!1,destroyed:!1,executionSerial:0,ownerToken:null,releasePromise:null,retainedExecution:null,pendingFailure:null,destroyedBuffers:new Set,compactionScanDestroyed:!1,candidateFlagsBuffer:null,candidateOffsetsBuffer:null,controlBuffer:null,compactionScan:null,compactRowsBuffer:null,activeNodeBuffer:null,gasPressureCellsBuffer:null,gasMixtureMomentsBuffer:null,caloricBuffers:[],caloricRowsBuffer:null,caloricTableBuffer:null,caloricTableByteLength:0,paramsBuffer:null,speciesDiagnosticBuffers:[],speciesDiagnosticParamsBuffer:null,speciesDiagnosticRowsBuffer:null,speciesDiagnosticClosureBuffer:null},a=[],o=t=>{let n=e.createBuffer(t);return a.push(n),oe(n,e)};try{return i.candidateFlagsBuffer=o({label:`${r}-candidate-flags`,size:Cr(t*Wn),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.candidateOffsetsBuffer=o({label:`${r}-candidate-offsets`,size:Cr(t*Wn),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.controlBuffer=o({label:`${r}-authority-control`,size:An,usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.compactionScan=A(e,{maxElementCount:t,fixedElementCount:t,retainParamsBuffer:!0,label:`${r}-candidate-scan`}),i.compactRowsBuffer=o({label:`${r}-compact-rows`,size:Cr(t*Sn*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.activeNodeBuffer=o({label:`${r}-active-node-adapter`,size:Cr(t*16*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.gasPressureCellsBuffer=o({label:`${r}-gas-pressure-cells`,size:Cr(t*12*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.gasMixtureMomentsBuffer=o({label:`${r}-gas-mixture-moments`,size:Cr(t*8*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST}),i.paramsBuffer=o({label:`${r}-params`,size:Gn,usage:Z.UNIFORM|Z.COPY_DST}),i}catch(e){if(i.compactionScan){i.compactionScanDestroyed=!0;try{i.compactionScan.destroy?.()}catch{}}for(let e=a.length-1;e>=0;--e){let t=a[e];if(!i.destroyedBuffers.has(t)){i.destroyedBuffers.add(t);try{t.destroy?.()}catch{}}}throw i.destroyed=!0,e}}function Mr(e){if(e.terminal)return!1;e.terminal=!0,lr.add(e.device);let t=new Set,n=n=>{let r=n?.gasFreeVolumeExecution,i=n?.gasFreeVolumeRuntime;if(!r||!i||t.has(r))return!1;t.add(r);try{return Nt(i,r,e.device.lost).then(()=>{if(At(i)===0)try{It(i)}catch{}}).catch(()=>{}),!0}catch{return!1}};for(let t of e.slots){t.terminal=!0;let r=t.pendingFailure;r&&r.ownerToken===t.ownerToken&&(r.terminal=!0,r.status=`spatial-gas-ledger-eos-failure-device-lost`,r.releaseSourceBorrow(),r.spatialGeneration&&N(r.spatialGeneration,e.device),r.schroederSpatialEpochGeneration&&N(r.schroederSpatialEpochGeneration,e.device),n(r),t.pendingFailure=null);let i=t.retainedExecution;if(i){let t=Jn.get(i);t&&(t.terminal||(t.terminal=!0,t.status=`spatial-gas-ledger-eos-device-lost`),_r(t),t.releaseSourceBorrow(),t.spatialGeneration&&N(t.spatialGeneration,e.device),t.schroederSpatialEpochGeneration&&N(t.schroederSpatialEpochGeneration,e.device),n(t))}Or(t)}for(let t of e.gasFreeVolumeRuntimes.values())if(At(t)===0)try{It(t)}catch{}return!0}function Nr(e,t){if(lr.has(e)){let e=Error(`spatial gas ledger/EOS device is lost`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DEVICE_LOST`,e}let n=qn.get(e),r=n?.get(t);if(r)return r;let i=[];try{for(let n=0;n<3;n+=1)i.push(jr(e,t,n));r={schema:`peercompute.ulg.sph-spatial-gas-ledger-eos-arena.v1`,status:`spatial-gas-ledger-eos-arena-ready`,device:e,deviceId:ae(e),capacity:t,terminal:!1,acquireCount:0,reuseCount:0,gasFreeVolumeRuntimes:new Map,slots:i};let a=e?.lost,o=a?.then;if(typeof o==`function`&&o.call(a,()=>Mr(r),()=>Mr(r)),r.terminal||lr.has(e)){let e=Error(`spatial gas ledger/EOS device was lost during arena construction`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DEVICE_LOST`,e}n||(n=new Map,qn.set(e,n)),n.set(t,r)}catch(e){for(let e=i.length-1;e>=0;--e)try{Or(i[e])}catch{}throw e}return r}function Pr({runtime:e,device:t,cellCapacity:n,fineFieldCapacity:r,coarseFieldCapacity:i,nativeFieldCapacities:a=null,parentFieldCapacities:o=null,label:s}){let c=`${n}:${r}:${i}:${a?.join(`,`)??``}:${o?.join(`,`)??``}`,l=e.gasFreeVolumeRuntimes.get(c);return l||(l=Et(t,{cellCapacity:n,fineFieldCapacity:r,coarseFieldCapacity:i,nativeFieldCapacities:a,parentFieldCapacities:o,arenaCount:3,label:s}),e.gasFreeVolumeRuntimes.set(c,l),l)}async function Fr(e,t,{onBeforeBackpressureAwait:n=null}={}){let r=Sr(t),i=Nr(e,r),a=0;for(;;){if(i.terminal){let e=Error(`spatial gas ledger/EOS arena is terminal`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_ARENA_TERMINAL`,e}let e=i.slots.find(e=>!e.inUse&&!e.terminal&&!e.destroyed);if(e)return e.inUse=!0,e.executionSerial+=1,e.ownerToken=Object.freeze({arenaIndex:e.arenaIndex,serial:e.executionSerial}),e.releasePromise=null,i.acquireCount+=1,(a>0||e.executionSerial>1)&&(i.reuseCount+=1),{runtime:i,slot:e,capacity:r,backpressureWaited:a>0,backpressureWaitCount:a};let t=i.slots.map(e=>e.releasePromise).filter(e=>typeof e?.then==`function`);if(t.length===0){let e=Error(`spatial gas ledger/EOS arena exhausted without a scheduled final-consumer release`);throw e.code=`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_ARENA_BACKPRESSURE`,e.capacity=r,e.arenaCount=i.slots.length,e}a+=1,n?.(a),await Promise.any(t.map(e=>Promise.resolve(e).then(e=>{if(e===!0)return!0;throw Error(`spatial gas arena release was not confirmed`)})))}}function Ir(e,t){return e.slot.ownerToken!==e.ownerToken||e.slot.retainedExecution!==e.execution?!1:(e.slot.releasePromise=null,e.status=t?`spatial-gas-ledger-eos-released-after-final-consumer`:`spatial-gas-ledger-eos-release-unconfirmed`,t===!0?(_r(e),e.releaseSourceBorrow(),e.slot.retainedExecution=null,e.slot.ownerToken=null,e.slot.inUse=!1,e.released=!0,e.quarantined=!1,e.terminal=!0,!0):(e.quarantined=!0,e.terminal=!0,e.slot.terminal=!0,e.deferredCleanupReadbackTelemetry.markUnknown(`spatial-gas-final-consumer-cleanup-fence-unconfirmed`),!1))}function Lr(e){let t;try{t=e&&Object.getOwnPropertyDescriptor(e,`__ulgActiveBorrowCount`)}catch{return null}if(!t)return null;let n=()=>{try{return typeof t.get==`function`?t.get.call(e)|0:Reflect.get(e,`__ulgActiveBorrowCount`)|0}catch{return Object.hasOwn(t,`value`)?t.value|0:0}},r=n=>{try{if(typeof t.set==`function`)return t.set.call(e,n),!0;if(Object.hasOwn(t,`value`))return Reflect.set(e,`__ulgActiveBorrowCount`,n)}catch{return!1}return!1},i=cr.get(e);if(i||(i={activeCount:0},cr.set(e,i)),i.activeCount+=1,!r(Math.max(0,n())+1))return--i.activeCount,null;let a=!1,o=()=>a?!1:(a=!0,i.activeCount=Math.max(0,i.activeCount-1),r(Math.max(0,n()-1)),!0);return o.canRelease=()=>a===!1,o.isReleased=()=>a===!0,o.activeCount=()=>i.activeCount,o}function Rr(e){let t=[],n=[...new Set(e.filter(Boolean))];for(let e of n){let n=Lr(e);if(typeof n!=`function`){for(let e of t.reverse())e();return null}t.push(n)}let r=!1,i=()=>{if(r)return!1;r=!0;let e=!0;for(let n of[...t].reverse())e=n()===!0&&e;return e};return i.canRelease=()=>r===!1&&t.every(e=>e.canRelease?.()===!0),i.isReleased=()=>r===!0&&t.every(e=>e.isReleased?.()===!0),i.activeCount=()=>t.reduce((e,t)=>e+Math.max(0,t.activeCount?.()??0),0),i}function zr({device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,residentProductMass:r,consumerLease:i,epochIdentity:a,required:o,particleCount:s}){let c=Fe({device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,residentProductMass:r,consumerLease:i,consumerStage:`retained-spatial-gas-mixture`,required:o});if(!c)return null;let l=!1,u=()=>l?!1:(l=Ne(c.sourceFamily,c.ownerReadToken,{device:e}).released===!0,l),d=()=>{if(l||c.particleCount!==s||!Me(c,{device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,residentProductMass:r})||Object.keys(a).some(e=>c.epochIdentity[e]!==a[e]))throw TypeError(`Gas mixture lost its exact published particle/product source epoch`)},f=()=>{if(l||!i)return!1;try{return d(),je(c.sourceFamily,{device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,consumerLease:i}),!0}catch{return!1}};try{d()}catch(e){throw u(),e}return{validate:d,release:u,canReleaseQueueOrdered:f,acquireAerosolRead:()=>(d(),Pe({device:e,sphParticleUpload:t,mlsMpmParticleUpload:n,consumerLease:c.ownerReadToken})),isReleased:()=>l,read:c,sphParticleUpload:t,mlsMpmParticleUpload:n,residentProductMass:r}}function Br(e,t){if(!t)return e;let n=()=>{let n=t.isReleased()||t.release(),r=e.isReleased()||e();return n&&r};return n.canRelease=()=>e.canRelease()&&t.canReleaseQueueOrdered(),n.releaseQueueOrdered=()=>n.canRelease()?n():!1,n.isReleased=()=>e.isReleased()&&t.isReleased(),n.activeCount=()=>e.activeCount()+ +!t.isReleased(),n}function Vr(e,t){if(!t)return e;let n=!1,r=()=>(n||(n=!0,t.release()),e.isReleased()||e());return r.canRelease=()=>!n&&e.canRelease(),r.releaseQueueOrdered=()=>r.canRelease()?r():!1,r.isReleased=()=>n&&e.isReleased(),r.activeCount=()=>e.activeCount()+ +!n,r}function Hr(e,t,n){if(!t.caloricRowsBuffer){let n=e.createBuffer({label:`${t.label}-caloric-cells`,size:Cr(t.capacity*8*X),usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST});t.caloricBuffers.push(n),t.caloricRowsBuffer=oe(n,e)}if(!t.caloricTableBuffer||t.caloricTableByteLength!==n.byteLength){let r=e.createBuffer({label:`${t.label}-caloric-materials`,size:n.byteLength,usage:Z.STORAGE|Z.COPY_DST});t.caloricBuffers.push(r);let i=oe(r,e);t.caloricTableBuffer&&(Dr(t,t.caloricTableBuffer),t.caloricBuffers=t.caloricBuffers.filter(e=>e!==t.caloricTableBuffer)),t.caloricTableBuffer=i,t.caloricTableByteLength=n.byteLength}e.queue.writeBuffer(t.caloricTableBuffer,0,n)}function Ur(e,t,n={}){return{schema:vn,status:e,reason:t,ready:!1,selected:!1,backend:`webgpu-rejected`,failClosed:!0,normalHotLoopReadbackFree:!0,mapAsyncCount:0,hostMaterializedRowCount:0,queueCompletionFenceWaited:!1,...n}}function Wr(e=null){try{return{storageGeneration:vr(e?.storageGeneration,`epochIdentity.storageGeneration`,{positive:!0}),physicsTick:vr(e?.physicsTick,`epochIdentity.physicsTick`),physicsSubstep:vr(e?.physicsSubstep,`epochIdentity.physicsSubstep`),positionEpoch:vr(e?.positionEpoch,`epochIdentity.positionEpoch`),topologyEpoch:vr(e?.topologyEpoch,`epochIdentity.topologyEpoch`),chartEpoch:vr(e?.chartEpoch,`epochIdentity.chartEpoch`),levelEpoch:vr(e?.levelEpoch,`epochIdentity.levelEpoch`),supportEpoch:vr(e?.supportEpoch,`epochIdentity.supportEpoch`)}}catch(e){return{error:e}}}function Gr(e,t){try{if(t?.ready!==!0||t?.selected!==!0)throw TypeError(`retained gas EOS requires one live selected Schroeder generation`);let n=Array.isArray(t.mechanicsLevelViews)?t.mechanicsLevelViews:[];if(n.length<1||n.length>z)throw RangeError(`retained gas EOS supports one through ${z} mechanics levels`);let r=n[n.length-1],i=r?.mechanicsFieldView,a=Array.from(e?.gridDims||[]),o=Array.from(i?.gridDims||[]),s=vr(e?.gridNodeCount,`spatialGasGrid.gridNodeCount`,{positive:!0}),c=vr(e?.gridShift,`spatialGasGrid.gridShift`),l=yr(e?.gridSpacingM,`spatialGasGrid.gridSpacingM`),u=Number(e?.selectedLevel);if(a.length!==3||a.some(e=>!Number.isSafeInteger(e)||e<1)||a.reduce((e,t)=>e*t,1)!==s||o.length!==3||o.some((e,t)=>e!==a[t])||i?.gridNodeCount!==s||i?.gridShift!==c||!Object.is(Math.fround(i?.gridSpacingM),l)||i?.selectedLevel!==u||r?.selectedLevel!==u)throw TypeError(`spatialGasGrid must be the exact selected mechanics occupancy grid`);return Object.freeze({selectedLevel:u,gridDims:Object.freeze(a),gridNodeCount:s,gridShift:c,gridSpacingM:l,levelCount:n.length})}catch(e){return{error:e}}}async function Kr({device:t,retainedProductEventSource:n=null,residentProductMass:r=null,productEventBuffer:i=null,productEventRowCount:a=null,productEventStrideFloats:o=null}){let s=n||r||null,c=i||s?.productEventBuffer||null,l=null;if(s&&`exactProductHistoryLayout`in s?l=(await e(()=>import(`./sphMlsMpmGpuStep.js`),[],import.meta.url)).resolveResidentProductExactHistoryLayout(s,{device:t}):x({productEventBuffer:c},`Spatial gas product events`),!(s||i||a!=null||o!=null))return{present:!1,source:null,buffer:null,rowCount:0,strideFloats:Hn,requiredBytes:0,liveCountDescriptor:null,liveRowCountUpperBound:0};let u=Number(a??s?.productEventRowCount),d=Number(o??s?.productEventStrideFloats??Hn);if(!s||s.productEventBufferRetained!==!0)return{error:Ur(`spatial-gas-ledger-eos-rejected-unretained-source`,`A retained product-event source is required`)};if(!c||c!==s.productEventBuffer)return{error:Ur(`spatial-gas-ledger-eos-rejected-source-buffer`,`The exact retained product-event buffer was not provided`)};if(!Number.isInteger(u)||u<1||u>Un)return{error:Ur(`spatial-gas-ledger-eos-rejected-source-count`,`Product-event row count must be in [1, ${Un}]`,{productEventRowCount:Number.isFinite(u)?u:null})};let f=l?.rowWords??Hn;if(d!==f)return{error:Ur(`spatial-gas-ledger-eos-rejected-source-stride`,`Product-event stride must be ${f} words`,{productEventStrideFloats:d})};let p=u*d*X;if(Number.isFinite(Number(c.size))&&Number(c.size)<p)return{error:Ur(`spatial-gas-ledger-eos-rejected-source-byte-length`,`Product-event buffer has ${c.size} bytes; ${p} required`,{requiredProductEventByteLength:p})};if(Number.isFinite(Number(c.usage))&&(Number(c.usage)&Z.STORAGE)===0)return{error:Ur(`spatial-gas-ledger-eos-rejected-source-usage`,`The retained product-event buffer is not storage-bindable`)};if(Number.isFinite(Number(t?.limits?.maxStorageBufferBindingSize))&&p>Number(t.limits.maxStorageBufferBindingSize))return{error:Ur(`spatial-gas-ledger-eos-rejected-source-binding-size`,`Product-event binding requires ${p} bytes beyond maxStorageBufferBindingSize`,{requiredProductEventByteLength:p})};let m=se({buffer:c,residentProductMass:s,device:t}),h=j(s)||ce(c)||s.productEventDevice||null;if(m.mismatch||h!==t)return{error:Ur(h?`spatial-gas-ledger-eos-rejected-cross-device-source`:`spatial-gas-ledger-eos-rejected-unknown-source-device`,h?`The retained product-event source belongs to another WebGPU device`:`The retained product-event source has no exact WebGPU device provenance`,{sourceDeviceId:h?ae(h):null,consumerDeviceId:ae(t)})};let g=we(s,t);if((s.productEventLiveCountAuthority||Se(s))&&!g)return{error:Ur(`spatial-gas-ledger-eos-rejected-torn-live-count-authority`,`The retained product-event source has a torn GPU live-count authority`)};if(g&&(!Ce(g,{handle:s,device:t})||g.controlBuffer!==g.buffer||g.controlPrefixByteLength!==Te||g.expectedMagic!==1346914097||g.expectedVersion!==1||g.expectedReadyStatus!==1||g.expectedFailedStatus!==2147483648||g.expectedGeneration!==g.generation||g.expectedSeal!==g.seal||g.expectedRowCapacity!==g.rowCapacity||g.expectedRowStrideVec4*4!==g.rowStrideFloats||g.hostObserved!==!1||g.rowCapacity!==u||g.rowStrideFloats!==d||g.expectedRowCapacity!==u||g.expectedRowStrideVec4!==d/4||!Number.isInteger(g.controlOffsetBytes)||g.controlOffsetBytes<0||Number(g.controlBuffer?.size)<g.controlOffsetBytes+Te||Number.isFinite(Number(g.controlBuffer?.usage))&&(Number(g.controlBuffer.usage)&Z.COPY_SRC)===0))return{error:Ur(`spatial-gas-ledger-eos-rejected-live-count-abi`,`The GPU live-count authority does not match the retained product-event capacity and row ABI`)};if(!Object.hasOwn(s,`__ulgActiveBorrowCount`))return{error:Ur(`spatial-gas-ledger-eos-rejected-source-lifecycle`,`The retained product-event source does not expose its exact consumer-borrow lifecycle`)};let _=Number(s.productEventLiveRowCountUpperBound);return{present:!0,source:s,buffer:c,rowCount:u,strideFloats:d,requiredBytes:p,liveCountDescriptor:g,liveRowCountUpperBound:g&&Number.isInteger(_)&&_>=1?Math.min(u,_):u,exactHistoryLayout:l}}function qr({device:e,sphParticleUpload:t=null,mlsMpmParticleUpload:n=null,particleStateBuffer:r=null,particleThermoBuffer:i=null,particleCount:a=null,particleStateStrideFloats:o=null,particleThermoStrideFloats:s=null,schroederSpatialEpochGeneration:c=null,schroederLevelAssignment:l=null,deferLifecycleToCurrentPair:u=!1}){if(!(t||r||i||a!=null||o!=null||s!=null))return{present:!1,source:null,stateBuffer:null,thermoBuffer:null,particleCount:0,stateStrideFloats:Bn,thermoStrideFloats:Vn,stateRequiredBytes:0,thermoRequiredBytes:0};let d=t,f=r||d?.stateBuffer||null,p=i||d?.thermoBuffer||null,m=Number(a??d?.particleCount),h=Number(o??(Number.isFinite(Number(d?.stateStrideBytes))?Number(d.stateStrideBytes)/X:Bn)),g=Number(s??(Number.isFinite(Number(d?.thermoStrideBytes))?Number(d.thermoStrideBytes)/X:Vn)),_=(e,t,n={})=>({error:Ur(e,t,n)});if(!d||d.schema!==`peercompute.ulg.sph-gpu-particle-buffer-set.v0`||d.status!==`webgpu-uploaded`||d.destroyed===!0)return _(`spatial-gas-ledger-eos-rejected-particle-source`,`An exact live SPH particle-buffer-set source is required`);if(!f||!p||f!==d.stateBuffer||p!==d.thermoBuffer)return _(`spatial-gas-ledger-eos-rejected-particle-source-buffer`,`The exact retained SPH state and thermo buffers were not provided`);if(f===p)return _(`spatial-gas-ledger-eos-rejected-particle-buffer-alias`,`Particle state and thermo buffers must be distinct exact ABI families`);if(!Number.isInteger(m)||m<1||m>Un)return _(`spatial-gas-ledger-eos-rejected-particle-count`,`Particle count must be in [1, ${Un}]`,{particleCount:Number.isFinite(m)?m:null});if(h!==Bn||g!==Vn||d.stateStrideBytes!==Bn*X||d.thermoStrideBytes!==Vn*X)return _(`spatial-gas-ledger-eos-rejected-particle-stride`,`Particle state/thermo strides must be ${Bn}/${Vn} floats`,{particleStateStrideFloats:h,particleThermoStrideFloats:g});let v=m*h*X,b=m*g*X;for(let[t,n,r,i]of[[`state`,f,v,d.stateBufferByteLength],[`thermo`,p,b,d.thermoBufferByteLength]]){let a=Number(i),o=t===`state`?h*X:g*X;if(!Number.isSafeInteger(a)||a<r||a%o!==0||Number.isFinite(Number(n.size))&&Number(n.size)<a)return _(`spatial-gas-ledger-eos-rejected-particle-byte-length`,`Particle ${t} buffer cannot expose its exact live ABI prefix from the declared allocation`,{particleBufferFamily:t,requiredParticleByteLength:r,declaredParticleByteLength:Number.isFinite(a)?a:null});if(Number.isFinite(Number(n.usage))&&(Number(n.usage)&Z.STORAGE)===0)return _(`spatial-gas-ledger-eos-rejected-particle-usage`,`Particle ${t} buffer is not storage-bindable`,{particleBufferFamily:t});if(Number.isFinite(Number(e?.limits?.maxStorageBufferBindingSize))&&r>Number(e.limits.maxStorageBufferBindingSize))return _(`spatial-gas-ledger-eos-rejected-particle-binding-size`,`Particle ${t} binding exceeds maxStorageBufferBindingSize`,{particleBufferFamily:t,requiredParticleByteLength:r});if(ce(n)!==e){let r=ce(n);return _(r?`spatial-gas-ledger-eos-rejected-cross-device-particle-source`:`spatial-gas-ledger-eos-rejected-unknown-particle-source-device`,r?`Particle ${t} buffer belongs to another WebGPU device`:`Particle ${t} buffer has no exact WebGPU device provenance`,{particleBufferFamily:t,sourceDeviceId:r?ae(r):null,consumerDeviceId:ae(e)})}}if(!pe(c,{device:e,levelAssignment:l,sphParticleUpload:d,mlsMpmParticleUpload:n}))return _(`spatial-gas-ledger-eos-rejected-particle-generation`,`Particle state/thermo buffers are not the exact source of the selected spatial generation`);try{if(!u&&!y(d))return _(`spatial-gas-ledger-eos-rejected-particle-source-lifecycle`,`Particle source cannot publish the required retained borrow lifecycle`)}catch{return _(`spatial-gas-ledger-eos-rejected-particle-source-lifecycle`,`Particle source cannot publish the required retained borrow lifecycle`)}return{present:!0,source:d,stateBuffer:f,thermoBuffer:p,particleCount:m,stateStrideFloats:h,thermoStrideFloats:g,stateRequiredBytes:v,thermoRequiredBytes:b}}function Jr({rowCount:e,sourceCapacity:t,strideFloats:n,productSourcePresent:r,productCandidateCapacity:i,particleCount:a,particleStateStrideFloats:o,particleThermoStrideFloats:s,candidateCount:c,cellSizeM:l,chartId:u,level:d,executionGeneration:f,fallbackTemperatureK:p,liveCountDescriptor:m=null,requireCompleteOccupancy:h=!1}){let g=m?.expectedMagic??1346914097,_=m?.expectedVersion??1,v=m?.expectedReadyStatus??1,y=m?.expectedFailedStatus??2147483648,b=m?.expectedGeneration??1,x=m?.expectedSeal??1,S=m?.expectedRowCapacity??e,C=m?.expectedRowStrideVec4??n/4,w=new ArrayBuffer(Gn),T=new DataView(w);return T.setUint32(0,g,!0),T.setUint32(4,_,!0),T.setUint32(8,v,!0),T.setUint32(12,e,!0),T.setUint32(16,S,!0),T.setUint32(20,C,!0),T.setUint32(24,b,!0),T.setUint32(28,x,!0),T.setUint32(32,g,!0),T.setUint32(36,_,!0),T.setUint32(40,v,!0),T.setUint32(44,y,!0),T.setUint32(48,b,!0),T.setUint32(52,x,!0),T.setUint32(56,S,!0),T.setUint32(60,C,!0),T.setUint32(64,t,!0),T.setUint32(68,n,!0),T.setUint32(72,Sn,!0),T.setUint32(76,16,!0),T.setUint32(80,f,!0),T.setUint32(84,u,!0),T.setInt32(88,d,!0),T.setFloat32(92,l,!0),T.setFloat32(96,p,!0),T.setUint32(100,+!!r,!0),T.setUint32(104,i,!0),T.setUint32(108,a,!0),T.setUint32(112,o,!0),T.setUint32(116,s,!0),T.setUint32(120,c,!0),T.setUint32(124,+!!h,!0),new Uint8Array(w)}function Yr({executionGeneration:e,storageGeneration:t,sourceCapacity:n,gasControlVolumeDescriptor:r}){let i=new Uint32Array(36);return i[Y.MAGIC]=Dn,i[Y.VERSION]=4,i[Y.STATUS_FLAGS]=jn.INITIALIZED,i[Y.EXECUTION_GENERATION]=e,i[Y.SOURCE_STORAGE_GENERATION]=t,i[Y.SOURCE_CAPACITY]=n,i[Y.COMPACT_STRIDE]=Sn,i[Y.ACTIVE_NODE_STRIDE]=16,i[Y.PRESSURE_STRIDE]=12,i[Y.PROJECTION_VERSION]=r.version,i[Y.CONTROL_VOLUME_GEOMETRY_SEAL]=r.seal,i}function Xr({sourceCapacity:e,executionGeneration:t,generation:n,gasFreeVolume:r,gasConstantJPerMolK:i,cellSizeM:a,fallbackTemperatureK:o,ambientPressurePa:s=0,chartId:c,level:l,gasControlVolumeDescriptor:u}){let d=n.execution,f=d.layout,p=new ArrayBuffer(Gn),m=new DataView(p);return m.setUint32(0,e,!0),m.setUint32(4,Sn,!0),m.setUint32(8,12,!0),m.setUint32(12,d.generationId,!0),m.setUint32(16,f.wordLength,!0),m.setUint32(20,f.cellCapacity,!0),m.setUint32(24,f.cellKeysOffsetWords,!0),m.setUint32(28,f.cellOffsetsOffsetWords,!0),m.setUint32(32,f.cellMembersOffsetWords,!0),m.setUint32(36,f.particleToCellOffsetWords,!0),m.setUint32(40,c,!0),m.setUint32(44,Tr(l),!0),m.setFloat32(48,i,!0),m.setFloat32(52,a,!0),m.setFloat32(56,o,!0),m.setUint32(60,t,!0),m.setUint32(64,r.gasFreeVolumeGeneration,!0),m.setUint32(68,r.sourceGeneration,!0),m.setUint32(72,r.directoryGeneration,!0),m.setUint32(76,r.storageGeneration,!0),m.setUint32(80,r.gasFreeVolumeCellCapacity,!0),m.setUint32(84,r.gasFreeVolumeRowStrideFloats,!0),u.boundsWords.forEach((e,t)=>{m.setUint32(88+t*4,e,!0)}),m.setUint32(136,u.version,!0),m.setUint32(140,u.seal,!0),m.setInt32(144,u.gridShift,!0),u.gridDims.forEach((e,t)=>{m.setUint32(148+t*4,e,!0)}),m.setUint32(160,u.gridNodeCount,!0),r.aerosol&&(m.setUint32(164,1,!0),m.setUint32(168,r.aerosol.familyId,!0),m.setUint32(172,r.aerosol.generation,!0),m.setUint32(176,r.aerosol.capacity,!0),m.setUint32(180,r.aerosol.version,!0)),m.setFloat32(184,Number.isFinite(s)&&s>0?s:0,!0),new Uint8Array(p)}function Zr({exactHistory:e=!1}={}){return`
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
`}var Qr=Zr({exactHistory:!1}),$r=Qr;function ei(e=null,t=!1){return`
${f}
${t?l:``}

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

${He}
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
`}var ti=ei(),ni=ei(null,!0);function ri(e,t=!1){let n=Zr({exactHistory:t}),r=t?`exact-history.v3`:`v6`,i=t?[O(9,`read-only-storage`)]:[];return{classify:E(e,{cacheKey:`ulg-sph-spatial-gas-ledger-candidate-union-classify.${r}`,label:`ulg-sph-spatial-gas-ledger-candidate-union-classify`,code:n,entryPoint:`classify_gas_candidates`,bindings:[O(0,`read-only-storage`),O(1,`storage`),O(5,`storage`),O(6,`uniform`),O(7,`read-only-storage`),O(8,`read-only-storage`),...i]}),finalize:E(e,{cacheKey:`ulg-sph-spatial-gas-ledger-candidate-union-finalize.${r}`,label:`ulg-sph-spatial-gas-ledger-candidate-union-finalize`,code:n,entryPoint:`finalize_compaction`,bindings:[O(1,`storage`),O(2,`read-only-storage`),O(5,`storage`),O(6,`uniform`),...i]}),scatter:E(e,{cacheKey:`ulg-sph-spatial-gas-ledger-candidate-union-scatter.${r}`,label:`ulg-sph-spatial-gas-ledger-candidate-union-scatter`,code:n,entryPoint:`scatter_compact_rows`,bindings:[O(0,`read-only-storage`),O(1,`storage`),O(2,`read-only-storage`),O(3,`storage`),O(4,`storage`),O(5,`storage`),O(6,`uniform`),O(7,`read-only-storage`),O(8,`read-only-storage`),...i]})}}function ii(e,t=null,n=!1){let r=t||n?ei(t,n):ti,i=`${t?`caloric.v2`:`v5`}${n?`-polytope-t1-v2`:``}`,a=[O(0,`read-only-storage`),O(1,`read-only-storage`),O(2,`storage`),O(3,`uniform`),O(4,`storage`),O(5,`read-only-storage`),O(6,`read-only-storage`),...n?[O(10,`read-only-storage`)]:[],O(11,`storage`)];return t&&a.push(O(12,`read-only-storage`),O(13,`storage`)),{aggregate:E(e,{cacheKey:`ulg-sph-spatial-gas-ledger-eos-aggregate.${i}`,label:`ulg-sph-spatial-gas-ledger-eos-aggregate`,code:r,entryPoint:`aggregate_cells`,bindings:a}),gradient:E(e,{cacheKey:`ulg-sph-spatial-gas-ledger-eos-gradient.${i}`,label:`ulg-sph-spatial-gas-ledger-eos-gradient`,code:r,entryPoint:`derive_gradients`,bindings:a}),finalize:E(e,{cacheKey:`ulg-sph-spatial-gas-ledger-eos-finalize.${i}`,label:`ulg-sph-spatial-gas-ledger-eos-finalize`,code:r,entryPoint:`finalize_eos`,bindings:a})}}function ai(e,t,n,r){return ne(e,{label:t,layout:n,entries:r})}function oi({slot:e,capacity:t,executionGeneration:n,epochIdentity:r,cellSizeM:i,chartId:a,level:o}){let s=Object.freeze({schema:P,status:`schroeder-spatial-gpu-logical-count-source-ready`,ready:!0,buffer:e.controlBuffer,byteOffset:Y.LIVE_RESIDUAL_COUNT*Wn,sourceCapacity:t,storageGeneration:r.storageGeneration,executionGeneration:n});return{schema:`peercompute.ulg.sph-spatial-gas-active-node-adapter.v2`,status:`sph-spatial-gas-active-node-adapter-submitted`,spatialDirectorySourceSchema:B,spatialDirectorySourceStatus:`schroeder-spatial-directory-source-ready`,spatialDirectorySourceReady:!0,spatialEpochSourceSchema:`peercompute.ulg.sph-gas-candidate-union-spatial-source.v1`,spatialEpochSourceStatus:`sph-gas-candidate-union-spatial-source-ready`,spatialEpochSourceReady:!0,spatialEpochPositionAuthority:Fn,spatialEpochLevelSpacingMode:`uniform-gas-cell-size`,spatialEpochBaseGridSpacingM:i,spatialEpochMinLevel:o,spatialEpochMaxLevel:o,spatialEpochChartId:a,activeCandidateCount:t,activeNodeCount:t,activeNodeStrideFloats:16,activeNodeBuffer:e.activeNodeBuffer,buffer:e.activeNodeBuffer,logicalSourceCountAuthority:s,logicalSourceCountGpuAuthored:!0,spatialEpochStorageGeneration:r.storageGeneration,spatialEpochPhysicsTick:r.physicsTick,spatialEpochPhysicsSubstep:r.physicsSubstep,spatialEpochPositionEpoch:r.positionEpoch,spatialEpochTopologyEpoch:r.topologyEpoch,spatialEpochChartEpoch:r.chartEpoch,spatialEpochLevelEpoch:r.levelEpoch,spatialEpochSupportEpoch:r.supportEpoch,phaseVolumeAssignmentOverlayEnabled:!1,sourceValidityAuthority:`stable-gpu-candidate-union-compaction-with-authenticated-logical-prefix-count`}}function si({device:e,slot:t,ownerToken:n,spatialGeneration:r=null,schroederSpatialEpochGeneration:i=null,generationConsumerLease:a=null,gasFreeVolumeRuntime:o=null,gasFreeVolumeExecution:s=null,releaseSourceBorrow:c,readbackTelemetry:l=null,workSubmitted:u=!1}){if(u!==!0)return c(),a&&F(a,{discardedEncoder:!0}),o&&s&&!kt(o,s)&&jt(o,s,{discardedEncoder:!0}),t.ownerToken===n&&(t.pendingFailure=null,t.retainedExecution=null,t.releasePromise=null,t.ownerToken=null,t.inUse=!1),Promise.resolve(!0);let d={ownerToken:n,spatialGeneration:r,schroederSpatialEpochGeneration:i,generationConsumerLease:a,gasFreeVolumeRuntime:o,gasFreeVolumeExecution:s,releaseSourceBorrow:c,released:!1,terminal:!1,status:`spatial-gas-ledger-eos-submit-failure-awaiting-retirement`};t.pendingFailure=d;let f=null,p=null,m=e.queue?.onSubmittedWorkDone;if(typeof m==`function`){let t=null,n=!1;try{t=m.call(e.queue),n=!0}catch{l?.markUnknown(`spatial-gas-submit-failure-cleanup-fence-provider-error`)}p=kr(t),p?l?.recordDeferredCleanupHostQueueFence(1,`spatial-gas-submit-failure-cleanup`):n&&l?.markUnknown(`spatial-gas-submit-failure-cleanup-fence-provider-nonthenable`)}else l?.markUnknown(`spatial-gas-submit-failure-cleanup-fence-provider-missing`);if(r?.ready!==!0&&r?.releaseScheduled===!0&&typeof r?.releasePromise?.then==`function`)l?.recordDeferredCleanupHostQueueFence(1,`spatial-gas-submit-failure-spatial-generation-cleanup`),f=r.releasePromise;else if(r?.selected===!0)try{let t=!1;r.ready===!0?t=ve(r,e):(l?.recordDeferredCleanupHostQueueFence(1,`spatial-gas-submit-failure-spatial-generation-cleanup`),t=ye(r,e)),t||r.releaseScheduled===!0?f=r.releasePromise:l?.markUnknown(`spatial-gas-submit-failure-spatial-generation-cleanup-result`)}catch{try{l?.recordDeferredCleanupHostQueueFence(1,`spatial-gas-submit-failure-spatial-generation-cleanup`),ye(r,e)||r.releaseScheduled===!0?f=r.releasePromise:l?.markUnknown(`spatial-gas-submit-failure-spatial-generation-cleanup-result`)}catch{f=null,l?.markUnknown(`spatial-gas-submit-failure-spatial-generation-cleanup-error`)}}if(!f&&p&&(f=Promise.resolve(p).then(()=>!0)),!f||!p){t.terminal=!0,d.terminal=!0,d.status=`spatial-gas-ledger-eos-submit-failure-quarantined-no-fence`;let e=Promise.resolve(!1);return t.releasePromise=e,e}let h=[Promise.resolve(f)];a&&h.push(V(a,p)),o&&s&&(kt(o,s)?h.push(Mt(o,s,p)):jt(o,s,{discardedEncoder:!0}));let g=Promise.all(h).then(e=>{let r=e.every(e=>e===!0);if(t.ownerToken!==n||t.pendingFailure!==d)return!1;if(t.releasePromise=null,r){d.releaseSourceBorrow(),d.released=!0,d.status=`spatial-gas-ledger-eos-submit-failure-retired`;let e=t.retainedExecution,r=Jn.get(e);return r?.ownerToken===n&&(r.terminal=!0,r.status=`spatial-gas-ledger-eos-submit-failure-retired`),t.pendingFailure=null,t.retainedExecution=null,t.ownerToken=null,t.inUse=!1,!0}let i=Jn.get(t.retainedExecution);return i?.ownerToken===n&&(i.terminal=!0,i.status=`spatial-gas-ledger-eos-submit-failure-unconfirmed`),d.terminal=!0,d.status=`spatial-gas-ledger-eos-submit-failure-unconfirmed`,t.terminal=!0,!1},()=>{let e=Jn.get(t.retainedExecution);return e?.ownerToken===n&&(e.terminal=!0,e.status=`spatial-gas-ledger-eos-submit-failure-unconfirmed`),d.terminal=!0,d.status=`spatial-gas-ledger-eos-submit-failure-unconfirmed`,t.terminal=!0,t.releasePromise=null,!1});return t.releasePromise=g,g}function ci(e,t){Object.defineProperties(e,{releaseStatus:{enumerable:!0,get(){return t.status}},releaseError:{enumerable:!0,get(){return t.releaseError}},releaseAttempted:{enumerable:!0,get(){return t.releaseAttempted}},releaseScheduled:{enumerable:!0,get(){return!!t.releasePromise}},releasePromise:{enumerable:!0,get(){return t.releasePromise}},released:{enumerable:!0,get(){return t.released}},releaseQuarantined:{enumerable:!0,get(){return t.quarantined}},terminal:{enumerable:!0,get(){return t.terminal}},gasPressureAuthorityConsumerSubmitted:{enumerable:!0,get(){return t.pressureConsumerSubmitted}},gasPressureAuthorityConsumerBorrowed:{enumerable:!0,get(){return!!t.activePressureConsumerReceipt}},deferredCleanupReadbackTelemetrySnapshot:{enumerable:!0,value:()=>t.deferredCleanupReadbackTelemetry.snapshot()}})}function li(e,t,n,r){Jn.set(e,r),Zn.set(t,r),Qn.set(n,r),ci(e,r),ci(t,r),ci(n,r),Object.defineProperties(e,{oracleDiagnostics:{enumerable:!0,get(){return r.oracleDiagnostics}}})}function ui(e){if(!e||e.terminal||e.released||e.releasePromise||e.releaseAttempted||e.pressureConsumerSubmitted||e.activeExchangeOperation||e.execution!==e.slot.retainedExecution||e.slot.ownerToken!==e.ownerToken||e.slot.terminal||e.slot.destroyed||e.queueOrderedCleanupClaim==null||typeof e.queueOrderedCleanup!=`function`||e.releaseSourceBorrow?.canRelease?.()!==!0)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_STALE`,`queue-ordered gas pressure retirement requires one exact live retained owner`);if(!Pt(e.gasFreeVolumeRuntime,e.gasFreeVolumeExecution))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_FREE_VOLUME_BUSY`,`queue-ordered gas pressure retirement requires its exact submitted free-volume execution`);if(!_e(e.spatialGeneration,e.device))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_GAS_SPATIAL_BUSY`,`queue-ordered gas pressure retirement requires its exact idle gas spatial generation`);if(!(e.queueOrderedRetirementMode===`source-consumer-lease-only`?R(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device):e.queueOrderedRetirementMode===`source-consumer-lease-and-generation`&&I(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device)))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_SOURCE_SPATIAL_BUSY`,e.queueOrderedRetirementMode===`source-consumer-lease-only`?`queue-ordered gas pressure mechanics retirement requires its exact live source-generation consumer lease`:`queue-ordered gas pressure retirement requires its exact sole source-generation consumer lease`);return e}function di(e,t,n){let r,i=null;try{r=t()}catch(e){i=e instanceof Error?e:Error(String(e))}let a=!1;try{a=n(r)===!0}catch(e){i||=e instanceof Error?e:Error(String(e))}return!a&&!i&&(i=Error(`queue-ordered gas pressure owner ${e} did not confirm release`)),{result:{owner:e,status:i?`rejected`:`fulfilled`,confirmed:a,reason:i?.message??null},failure:a?null:i}}function fi(e){ui(e),e.releaseAttempted=!0,e.status=`spatial-gas-ledger-eos-queue-ordered-final-consumer-retirement`;let t=[di(`gas-free-volume-execution`,()=>Ft(e.gasFreeVolumeRuntime,e.gasFreeVolumeExecution),()=>Rt(e.gasFreeVolumeExecution,{device:e.device})?.releasedObserved===!0),di(`gas-spatial-generation`,()=>ve(e.spatialGeneration,e.device),e=>e===!0),di(e.queueOrderedRetirementMode===`source-consumer-lease-only`?`source-spatial-generation-consumer-lease`:`source-spatial-generation-and-consumer-lease`,()=>e.queueOrderedRetirementMode===`source-consumer-lease-only`?de(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device):me(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device),t=>t===!0&&!L(e.generationConsumerLease,e.schroederSpatialEpochGeneration)),di(`retained-product-source-borrow`,()=>e.releaseSourceBorrow.releaseQueueOrdered?e.releaseSourceBorrow.releaseQueueOrdered():e.releaseSourceBorrow(),()=>e.releaseSourceBorrow.isReleased?.()===!0)],n=Object.freeze(t.map(({result:e})=>Object.freeze(e)));if(e.queueOrderedRetirementOperationResults=n,_r(e),t.every(({result:e})=>e.confirmed===!0))return e.slot.releasePromise=null,e.slot.retainedExecution=null,e.slot.ownerToken=null,e.slot.inUse=!1,e.released=!0,e.quarantined=!1,e.terminal=!0,e.status=`spatial-gas-ledger-eos-released-queue-ordered-after-pressure-consumer`,!0;let r=AggregateError(t.map(({failure:e})=>e).filter(Boolean),`queue-ordered gas pressure retirement quarantined one or more still-live owners`);throw r.code=`ERR_SPH_GAS_PRESSURE_AUTHORITY_QUEUE_ORDERED_RETIREMENT_TERMINAL`,r.operationResults=n,e.releaseError=r.message,e.quarantined=!0,e.terminal=!0,e.slot.releasePromise=null,e.slot.terminal=!0,e.status=`spatial-gas-ledger-eos-queue-ordered-retirement-quarantined`,r}function pi(e){return gr(e)!==null}function mi(e,t={}){let n=gr(e);if(!n)return null;let r=t?.device===n.device,i={schema:yn,status:`gas-pressure-authority-telemetry-only`,telemetryOnly:!0,bindable:!1,sourceSchema:_n,sourceStatusObserved:`retained-gas-cell-eos-source-submitted`,readyObserved:!0,exactSourceObserved:!0,deviceAuthenticated:r,releaseStatusObserved:n.status,releaseScheduledObserved:!!n.releasePromise,releasedObserved:n.released,terminalObserved:n.terminal,consumerBorrowedObserved:!!n.activePressureConsumerReceipt,consumerSubmittedObserved:n.pressureConsumerSubmitted,sourceBorrowReleasedObserved:n.releaseSourceBorrow?.isReleased?.()===!0,sourceBorrowPrivateActiveCountObserved:n.releaseSourceBorrow?.activeCount?.()??null,queueOrderedRetirementOperationResults:n.queueOrderedRetirementOperationResults};return r&&Object.assign(i,{executionGeneration:n.executionGeneration,storageGeneration:n.storageGeneration,spatialGenerationId:n.spatialGenerationId,pressureCellCapacity:n.capacity,pressureCellStrideFloats:12,epochIdentity:n.epochIdentity}),Object.freeze(i)}function hi(e){let t=gr(e);if(!t)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_UNBRANDED`,`Gas pressure encoding requires the exact producer-issued v4 source`);if(t.terminal||t.released||t.releasePromise||t.slot.terminal||t.slot.destroyed||t.spatialGeneration?.releaseScheduled===!0||t.spatialGeneration?.released===!0)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_TERMINAL`,`Gas pressure authority is releasing, released, or terminal`);if(t.execution!==t.slot.retainedExecution||t.slot.ownerToken!==t.ownerToken||t.spatialGeneration?.selected!==!0||t.spatialGeneration?.execution?.generationId!==t.spatialGenerationId)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_OWNER_MISMATCH`,`Gas pressure authority no longer matches its live arena generation`);if(t.activePressureConsumerReceipt||t.activeExchangeOperation)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_BORROWED`,`Gas pressure authority already has an outstanding consumer receipt`);if(t.pressureConsumerSubmitted)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_CONSUMED`,`Gas pressure authority has already been submitted by its pressure consumer`);return t}function gi(e){return Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_ENTRIES_INVALID`,e)}function _i(e,t,n){let r;try{r=Object.getOwnPropertyDescriptor(e,t)}catch(e){let t=gi(`${n} could not be inspected`);throw t.cause=e,t}if(!r||!Object.hasOwn(r,`value`))throw gi(`${n} must be an own data property`);return r}function vi(e,t,n=Object.freeze([3,6])){if(!Array.isArray(e))throw gi(`publicEntries must be a dense Array`);let r=_i(e,`length`,`publicEntries.length`).value;if(!Number.isSafeInteger(r)||r<0||r>64)throw gi(`publicEntries length is invalid`);let i;try{i=Reflect.ownKeys(e)}catch(e){let t=gi(`publicEntries keys could not be inspected`);throw t.cause=e,t}let a=new Set([`length`,...Array.from({length:r},(e,t)=>String(t))]);if(i.some(e=>!a.has(e)))throw gi(`publicEntries must not contain extra properties`);let o=new Set,s=[];for(let i=0;i<r;i+=1){let r=_i(e,String(i),`publicEntries[${i}]`).value;if(!r||typeof r!=`object`||Array.isArray(r))throw gi(`publicEntries[${i}] must be an object`);let a;try{a=Reflect.ownKeys(r)}catch(e){let t=gi(`publicEntries[${i}] keys could not be inspected`);throw t.cause=e,t}if(a.length!==2||!a.includes(`binding`)||!a.includes(`resource`))throw gi(`publicEntries[${i}] must contain only binding and resource`);let c=_i(r,`binding`,`publicEntries[${i}].binding`).value;if(!Number.isInteger(c)||c<0||c>4294967295)throw gi(`publicEntries[${i}].binding must be a u32`);if(n.includes(c))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_RESERVED_BINDING`,`Gas pressure authority privately owns binding ${c}`);if(o.has(c))throw gi(`publicEntries repeats binding ${c}`);o.add(c);let l=_i(r,`resource`,`publicEntries[${i}].resource`).value;if(!l||typeof l!=`object`||Array.isArray(l))throw gi(`publicEntries[${i}].resource must be a buffer binding object`);let u;try{u=Reflect.ownKeys(l)}catch(e){let t=gi(`publicEntries[${i}].resource keys could not be inspected`);throw t.cause=e,t}if(!u.includes(`buffer`)||u.some(e=>e!==`buffer`&&e!==`offset`&&e!==`size`))throw gi(`publicEntries[${i}].resource is not a canonical buffer binding`);let d=_i(l,`buffer`,`publicEntries[${i}].resource.buffer`).value,f=ce(d);if(!d||typeof d!=`object`&&typeof d!=`function`||f&&f!==t)throw gi(`publicEntries[${i}].resource.buffer is not a same-device buffer`);let p={buffer:d};if(u.includes(`offset`)){let e=_i(l,`offset`,`publicEntries[${i}].resource.offset`).value;if(!Number.isSafeInteger(e)||e<0)throw gi(`publicEntries[${i}].resource.offset must be a non-negative safe integer`);p.offset=e}if(u.includes(`size`)){let e=_i(l,`size`,`publicEntries[${i}].resource.size`).value;if(!Number.isSafeInteger(e)||e<1)throw gi(`publicEntries[${i}].resource.size must be a positive safe integer`);p.size=e}s.push(Object.freeze({binding:c,resource:Object.freeze(p)}))}return Object.freeze(s)}function yi(e,t=`pressure-interface`){let n=t===`schroeder-spatial-gas-pressure-boundary`?`source-consumer-lease-only`:t===`pressure-interface`?`source-consumer-lease-and-generation`:null;if(n==null||e.queueOrderedRetirementMode!=null||e.pressureMechanicsFamily&&(e.pressureMechanicsFamily.closed||e.pressureMechanicsFamily.failed||t!==`schroeder-spatial-gas-pressure-boundary`))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_CONSUMER_KIND_INVALID`,`Gas pressure authority requires one exact supported consumer kind`);let r=Object.freeze({schema:bn,status:`gas-pressure-authority-consumer-borrowed`,consumerKind:t,deviceId:e.deviceId,executionGeneration:e.executionGeneration,storageGeneration:e.storageGeneration,pressureCellCapacity:e.capacity,pressureCellStrideFloats:12}),i={receipt:r,record:e,state:`borrowed`,consumerKind:t,bindCount:0};return $n.set(r,i),e.activePressureConsumerReceipt=r,e.queueOrderedRetirementMode=n,e.pressureConsumerBindCount+=1,r}function bi(e,t={}){let n=hi(e),r=yi(n);try{if(!t||typeof t!=`object`||Array.isArray(t))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_OPTIONS_INVALID`,`Gas pressure encoding options must be an object`);let e;try{e=Reflect.ownKeys(t)}catch(e){let t=Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_OPTIONS_INVALID`,`Gas pressure encoding options could not be inspected`);throw t.cause=e,t}let i=new Set([`device`,`passEncoder`,`bindGroupLayout`,`bindGroupIndex`,`publicEntries`]);if(e.some(e=>!i.has(e)))throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_OPTIONS_INVALID`,`Gas pressure encoding options contain an unsupported property`);let a=_i(t,`device`,`gas pressure options.device`).value,o=_i(t,`passEncoder`,`gas pressure options.passEncoder`).value,s=_i(t,`bindGroupLayout`,`gas pressure options.bindGroupLayout`).value,c=_i(t,`publicEntries`,`gas pressure options.publicEntries`).value,l=e.includes(`bindGroupIndex`)?_i(t,`bindGroupIndex`,`gas pressure options.bindGroupIndex`).value:0;if(n.device!==a)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_DEVICE_MISMATCH`,`Gas pressure authority belongs to another WebGPU device`);if(!Number.isInteger(l)||l<0||l>4294967295)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_BIND_GROUP_INDEX_INVALID`,`Gas pressure bindGroupIndex must be a u32`);let u=vi(c,a),d=a?.createBindGroup,f=o?.setBindGroup;if(typeof d!=`function`)throw TypeError(`device.createBindGroup must be a function`);if(typeof f!=`function`)throw TypeError(`passEncoder.setBindGroup must be a function`);if(!s||typeof s!=`object`&&typeof s!=`function`)throw TypeError(`bindGroupLayout must be a WebGPU layout object`);let p=ne(a,{label:typeof globalThis.GPUDevice==`function`&&a instanceof globalThis.GPUDevice?`ulg-sph-gas-pressure-authority-cached`:`ulg-sph-gas-pressure-authority-${n.executionGeneration}`,layout:s,entries:[...u,{binding:3,resource:{buffer:n.slot.gasPressureCellsBuffer}},{binding:6,resource:{buffer:n.slot.controlBuffer}}]});f.call(o,l,p);let m=$n.get(r);m?.state===`borrowed`&&(m.bindCount+=1)}catch(e){throw Li(r),e}return Object.freeze({receipt:r,executionGeneration:n.executionGeneration,storageGeneration:n.storageGeneration,gasPressureCellRowCapacity:n.capacity,pressureInterfaceGasPressureCellRowStrideFloats:12})}var xi=Object.freeze([0,1,2,5,7]),Si=Object.freeze([3,4,6,8]),Ci=Object.freeze([`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`]);function $(e,t=null){let n=Q(`ERR_SPH_GAS_PRESSURE_MECHANICS_AUTHORITY_ADMISSION`,e);return t!=null&&(n.cause=t),n}function wi(e,t){let n;try{n=Object.getOwnPropertyDescriptor(e,t)}catch(e){throw $(`Gas pressure mechanics options.${t} could not be inspected`,e)}if(!n||!Object.hasOwn(n,`value`))throw $(`Gas pressure mechanics options.${t} must be an own data property`);return n.value}function Ti(e){if(!e||typeof e!=`object`||Array.isArray(e))throw $(`Gas pressure mechanics binding options must be an object`);let t;try{t=Reflect.ownKeys(e)}catch(e){throw $(`Gas pressure mechanics binding options could not be inspected`,e)}let n=new Set([`device`,`bindGroupLayout`,`publicEntries`,`phaseVolumeAuthority`,`chartId`]);if(t.some(e=>!n.has(e)))throw $(`Gas pressure mechanics binding options contain an unsupported property`);return Object.freeze({device:wi(e,`device`),bindGroupLayout:wi(e,`bindGroupLayout`),publicEntries:wi(e,`publicEntries`),phaseVolumeAuthority:wi(e,`phaseVolumeAuthority`),chartId:wi(e,`chartId`)})}function Ei(e,t){let n=t?.epochIdentity;return Ci.every(r=>Object.is(n?.[r],e.epochIdentity[r])&&Object.is(t?.mechanicsFieldView?.[r],e.epochIdentity[r]))}function Di(e,t,n){let r=Array.from(e?.gridDims||[]);return r.length===3&&r.every((e,n)=>Object.is(e,t.gridDims[n]))&&Object.is(e?.gridNodeCount,t.gridNodeCount)&&Object.is(e?.gridShift,t.gridShift)&&Object.is(Math.fround(e?.gridSpacingM),t.gridSpacingM)&&Object.is(e?.selectedLevel,n)}function Oi(e,t){let n=t?.mechanicsFieldView??null,r=e.selectedMechanicsFieldView??null,i=e.schroederSpatialEpochGeneration??null,o=Array.isArray(i?.mechanicsLevelViews)?i.mechanicsLevelViews:[],s=e.pressureMechanicsFamily;if(s){let e=s.fields.indexOf(n);if(s.closed||e!==s.completed||e<0||t.selectedLevel!==n.selectedLevel||r!==s.fields.at(-1))throw $(`Pressure family requires each original native S9 consumer exactly once in order`);return s.projection.validate(),Object.freeze({mode:`chain-adjoint`,targetField:n,gasField:r,parentFieldView:null,familyIndex:e,coefficientBuffer:s.projection.nativeBuffers[e],completionOrdinal:s.projection.completionOrdinal})}if(n===r&&Object.is(t?.selectedLevel,e.level)&&Di(n,e.spatialGasGrid,e.level))return Object.freeze({mode:`same-level`,targetField:n,gasField:r,parentFieldView:null});let c=i?.parentFieldView??null,l=o[0]??null,u=o[1]??null,d=a(c);if(i?.ready!==!0||i?.selected!==!0||o.length!==2||i?.mechanicsLevelCount!==2||l?.mechanicsFieldView!==n||u?.mechanicsFieldView!==r||n!==c?.fineFieldView||r!==c?.coarseFieldView||c?.schema!==`peercompute.ulg.schroeder-spatial-parent-field-view.v1`||d?.admitted!==!0||!le(c?.parentFieldViewBuffer,e.device)||!Object.is(n?.selectedLevel+1,r?.selectedLevel)||!Object.is(t?.selectedLevel,n?.selectedLevel)||!Object.is(e.level,r?.selectedLevel)||!Di(n,c?.fineGrid??{},n?.selectedLevel)||!Di(r,e.spatialGasGrid,e.level)||!Object.is(Math.fround(Number(n?.gridSpacingM)*2),Math.fround(Number(r?.gridSpacingM)))||!Object.is(c?.fineLevel,n?.selectedLevel)||!Object.is(c?.coarseLevel,r?.selectedLevel)||!Object.is(c?.fineFieldCapacity,n?.fieldCapacity)||!Object.is(c?.coarseFieldCapacity,r?.fieldCapacity)||!Object.is(c?.fineFieldView?.completionOrdinal,n?.completionOrdinal)||!Object.is(c?.coarseFieldView?.completionOrdinal,r?.completionOrdinal))throw $(`Gas pressure mechanics fine target requires the exact live two-level parent-field CSR joining its S9 field to the producer coarse field`);return Object.freeze({mode:`fine-to-coarse-parent-adjoint`,targetField:n,gasField:r,parentFieldView:c})}function ki(e,t,n){let r=t?.mechanicsFieldView??null;if(t?.schema!==`peercompute.ulg.schroeder-spatial-phase-volume-surface-stress-authority.v1`||t?.status!==`schroeder-spatial-phase-volume-surface-stress-authority-ready`||t?.generation!==e.schroederSpatialEpochGeneration||t?.mechanicsFieldViewBuffer!==r?.fieldViewBuffer||t?.phaseVolumeReceiptControlBuffer==null||t?.phaseVolumeMomentBuffer==null||t?.phaseVolumeReceipt?.mechanicsFieldView!==r||t?.phaseVolumeMoment?.mechanicsFieldView!==r||t?.phaseVolumeReceipt?.phaseVolumeMoment!==t.phaseVolumeMoment||t?.phaseVolumeReceipt?.controlBuffer!==t.phaseVolumeReceiptControlBuffer||t?.phaseVolumeMoment?.momentBuffer!==t.phaseVolumeMomentBuffer||!Number.isSafeInteger(t?.fieldCapacity)||t.fieldCapacity<1||t.fieldCapacity!==t.phaseVolumeReceipt?.fieldCapacity||t.fieldCapacity!==r?.fieldCapacity||!Ei(e,t)||!Object.is(n,e.chartId)||!L(e.generationConsumerLease,e.schroederSpatialEpochGeneration,e.device))throw $(`Gas pressure mechanics binding requires the exact live S9-A/S9-B field, epoch, chart, level, and grid used by its v4 producer`);return Oi(e,t)}function Ai(e){let t=e.spatialGeneration?.execution,n=t?.layout;if(t?.generationId!==e.spatialGenerationId||t?.directoryBuffer==null||!n||!Number.isSafeInteger(n.wordLength)||n.wordLength<1||!Number.isSafeInteger(n.cellCapacity)||n.cellCapacity<1)throw $(`Gas pressure mechanics binding lost its exact sorted gas directory`);return Object.freeze({schema:t.directorySchema??n.schema??null,abiVersion:t.directoryAbiVersion??t.abiVersion??null,generationId:e.spatialGenerationId,capacityWords:n.wordLength,byteLength:n.byteLength,cellCapacity:n.cellCapacity,cellKeysOffsetWords:n.cellKeysOffsetWords,cellOffsetsOffsetWords:n.cellOffsetsOffsetWords,cellMembersOffsetWords:n.cellMembersOffsetWords,memberToCellOffsetWords:n.particleToCellOffsetWords??n.physicalToCellPlusOneOffsetWords??null})}function ji(e,t){if(e.length!==xi.length||e.some((e,t)=>e.binding!==xi[t]||Reflect.ownKeys(e.resource).length!==1||!Object.hasOwn(e.resource,`buffer`)))return!1;let n=new Map(e.map(e=>[e.binding,e.resource.buffer]));return n.get(0)===t.mechanicsFieldViewBuffer&&n.get(1)===t.phaseVolumeReceiptControlBuffer&&n.get(2)===t.phaseVolumeMomentBuffer}function Mi(e,t={}){let n=hi(e),r=yi(n,`schroeder-spatial-gas-pressure-boundary`);try{let{device:e,bindGroupLayout:i,publicEntries:a,phaseVolumeAuthority:o,chartId:s}=Ti(t);if(e!==n.device)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_DEVICE_MISMATCH`,`Gas pressure mechanics authority belongs to another WebGPU device`);if(!Number.isInteger(s)||s<0||s>Un)throw $(`Gas pressure mechanics chartId must be an exact non-negative f32 integer`);let c=ki(n,o,s),l=vi(a,e,Si).slice().sort((e,t)=>e.binding-t.binding);if(!ji(l,o))throw $(`Gas pressure mechanics public bindings must be exactly 0/1/2/5/7 with the admitted mechanics field and S9-A/S9-B buffers`);if(!i||typeof i!=`object`&&typeof i!=`function`)throw TypeError(`bindGroupLayout must be a WebGPU layout object`);if(typeof e?.createBindGroup!=`function`)throw TypeError(`device.createBindGroup must be a function`);let u=Ai(n),d=$n.get(r);if(c.mode===`chain-adjoint`){let t=n.pressureMechanicsFamily;d.familyIndex=c.familyIndex,c.familyIndex<t.fields.length-1&&(d.queueOrderedCleanup=()=>{if(t.closed||t.failed||t.completed!==c.familyIndex||n.activePressureConsumerReceipt!==r||d.state!==`borrowed`||d.projectionPrepared!==!0)throw $(`Pressure family member retirement is stale`);return!0},d.queueOrderedCleanupClaim=C(hr,e,{producerOutput:r,cleanup:d.queueOrderedCleanup}))}let f=c.coefficientBuffer??c.parentFieldView?.parentFieldViewBuffer??n.spatialGeneration.execution.directoryBuffer,p=ne(e,{label:typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?`ulg-sph-gas-pressure-mechanics-cached`:`ulg-sph-gas-pressure-mechanics-${n.executionGeneration}`,layout:i,entries:[...l,{binding:3,resource:{buffer:n.slot.gasPressureCellsBuffer}},{binding:4,resource:{buffer:n.spatialGeneration.execution.directoryBuffer,offset:0,size:n.spatialGeneration.execution.layout.byteLength}},{binding:6,resource:{buffer:n.slot.controlBuffer}},{binding:8,resource:c.parentFieldView?{buffer:f,offset:0,size:c.parentFieldView.layout.byteLength}:{buffer:f}}].sort((e,t)=>e.binding-t.binding)}),m=Object.freeze({schema:xn,status:`gas-pressure-mechanics-authority-borrowed`,receipt:r,deviceId:n.deviceId,executionGeneration:n.executionGeneration,storageGeneration:n.storageGeneration,epochIdentity:n.epochIdentity,chartId:n.chartId,level:c.targetField.selectedLevel,targetLevel:c.targetField.selectedLevel,gasLevel:n.level,crossLevelMappingMode:c.mode,fieldCapacity:o.fieldCapacity,gasPressureCellRowCapacity:n.capacity,gasPressureCellRowStrideFloats:12,gasDirectory:u,gasGridDims:n.spatialGasGrid.gridDims,gasGridNodeCount:n.spatialGasGrid.gridNodeCount,gasGridShift:n.spatialGasGrid.gridShift,gasGridSpacingM:n.spatialGasGrid.gridSpacingM,gasGridOriginM:n.boxMinM,gasGridMaxM:n.boxMaxM,gasControlVolumeDescriptor:n.gasControlVolumeDescriptor,targetGridDims:Object.freeze([...Array.from(c.targetField.gridDims||[])]),targetGridNodeCount:c.targetField.gridNodeCount,targetGridShift:c.targetField.gridShift,targetGridSpacingM:Math.fround(c.targetField.gridSpacingM),parentGenerationId:c.mode===`chain-adjoint`?o.generationId:c.parentFieldView?.generationId??0,parentCompletionOrdinal:c.completionOrdinal??c.parentFieldView?.completionOrdinal??0,parentFieldCapacity:c.mode===`chain-adjoint`?o.fieldCapacity:c.parentFieldView?.parentFieldCapacity??0,parentFieldWordCapacity:c.mode===`chain-adjoint`?64+o.fieldCapacity:c.parentFieldView?.capacityWords??0});return er.set(m,{binding:m,receipt:r,record:n,device:e,bindGroup:p,paramsBuffer:l.find(e=>e.binding===7).resource.buffer,bindCount:0}),m}catch(e){throw Li(r),e}}function Ni(e,{device:t,passEncoder:n,bindGroupIndex:r=0}={}){let i=er.get(e),a=$n.get(i?.receipt);if(!i||i.binding!==e||i.device!==t||a?.record!==i.record||a?.receipt!==i.receipt||a?.consumerKind!==`schroeder-spatial-gas-pressure-boundary`||a?.state!==`borrowed`||i.record.activePressureConsumerReceipt!==i.receipt)throw Q(`ERR_SPH_GAS_PRESSURE_MECHANICS_AUTHORITY_BINDING_INVALID`,`Gas pressure mechanics binding requires its exact live same-device handle`);if(!Number.isInteger(r)||r<0||r>4294967295)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_BIND_GROUP_INDEX_INVALID`,`Gas pressure mechanics bindGroupIndex must be a u32`);let o=n?.setBindGroup;if(typeof o!=`function`)throw TypeError(`passEncoder.setBindGroup must be a function`);return o.call(n,r,i.bindGroup),i.bindCount+=1,a.bindCount+=1,!0}function Pi(e,t){let n=$n.get(e),r=n?.record;if(!r||n.receipt!==e||n.state!==`borrowed`||n.bindCount<1||r.activePressureConsumerReceipt!==e||r.device!==t)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_RECEIPT_INVALID`,`Gas pressure queue claim requires its exact borrowed receipt and device`);if(ui(r),r.pressureMechanicsFamily&&(n.projectionPrepared!==!0||r.pressureMechanicsFamily.failed||r.pressureMechanicsFamily.closed||n.familyIndex!==r.pressureMechanicsFamily.completed))throw $(`Pressure family member lacks its original prepared projection`);return n.queueOrderedCleanupClaim??r.queueOrderedCleanupClaim}function Fi(e,t,n){let r=$n.get(e),i=r?.record;if(!i||r.receipt!==e||r.state!==`borrowed`||i.activePressureConsumerReceipt!==e||i.device!==t)return!1;ui(i);try{T(t,r.queueOrderedCleanup??i.queueOrderedCleanup,{queueOrderedFinalConsumer:n,producerClaim:r.queueOrderedCleanupClaim??i.queueOrderedCleanupClaim,producerOutput:r.queueOrderedCleanupClaim?e:i.gasCellSource,producerFamily:mr})}catch(e){throw i.terminal&&(r.state=`terminal`),e}r.state=`submitted`,i.activePressureConsumerReceipt=null;let a=i.pressureMechanicsFamily;return a&&(a.completed++,i.queueOrderedRetirementMode=null),i.pressureConsumerSubmitted=!a||a.completed===a.fields.length,i.pressureConsumerSubmitCount+=1,!0}function Ii(e){let t=$n.get(e),n=t?.record;return!n||n.pressureMechanicsFamily||t.receipt!==e||t.state!==`borrowed`||n.activePressureConsumerReceipt!==e||n.terminal||n.released||n.releasePromise||n.slot.ownerToken!==n.ownerToken||n.slot.retainedExecution!==n.execution?!1:(t.state=`submitted`,n.activePressureConsumerReceipt=null,n.pressureConsumerSubmitted=!0,n.pressureConsumerSubmitCount+=1,!0)}function Li(e){let t=$n.get(e),n=t?.record;return!n||t.receipt!==e||t.state!==`borrowed`||n.activePressureConsumerReceipt!==e?!1:(t.state=`abandoned`,t.queueOrderedCleanupClaim&&te(t.queueOrderedCleanupClaim,n.device,{producerOutput:e,cleanup:t.queueOrderedCleanup}),n.pressureMechanicsFamily&&(n.pressureMechanicsFamily.failed=!0),n.activePressureConsumerReceipt=null,n.queueOrderedRetirementMode=null,n.pressureConsumerAbandonCount+=1,!0)}function Ri(e,t,n=null){let r=$n.get(e),i=r?.record;return!i||r.receipt!==e||r.state!==`borrowed`||i.activePressureConsumerReceipt!==e||i.device!==t?!1:(r.state=`terminal`,i.activePressureConsumerReceipt=null,i.pressureConsumerSubmitted=!0,i.pressureConsumerSubmitCount+=1,i.releaseError=typeof n==`string`&&n.length>0?n:`queue.submit failed with unknown acceptance`,i.quarantined=!0,i.terminal=!0,i.slot.terminal=!0,i.status=`spatial-gas-ledger-eos-pressure-consumer-submit-failure-quarantined`,!0)}async function zi({device:t,retainedProductEventSource:n=null,residentProductMass:r=null,productEventBuffer:a=null,productEventRowCount:o=null,productEventStrideFloats:s=null,sphParticleUpload:c=null,mlsMpmParticleUpload:l=null,particleStateBuffer:u=null,particleThermoBuffer:d=null,particleCount:f=null,particleStateStrideFloats:p=null,particleThermoStrideFloats:m=null,schroederLevelAssignment:h=null,epochIdentity:g=null,schroederSpatialEpochGeneration:_=null,aerosolFamily:v=void 0,spatialGasGrid:y=null,boxMinM:b=[0,0,0],boxMaxM:x=null,spatialGasCellSizeM:S=null,spatialGasSupportVolumeFallbackM3:w=0,fallbackTemperatureK:T=Rn,ambientPressurePa:E=0,gasConstantJPerMolK:ee=Ln,chartId:ne=0,level:D=0,laneId:O=`sph-spatial-gas-ledger-eos`,diagnosticsMode:re=Nn,speciesDiagnostics:ie=null,authenticateParticleProductSource:k=!1,sourceFamilyConsumerLease:A=null,postMechanicsGasSource:oe=null,schroederParticleContinuation:se=null,caloricAuthority:ce=null,caloricThermalMaterialTable:le=null}={}){if(!t?.createBuffer||!t?.createCommandEncoder||!t?.queue?.writeBuffer||!t?.queue?.submit)throw TypeError(`runSphSpatialGasLedgerEosRetainedWebGpu requires a WebGPU-like device and queue`);let j=be({scope:`sph-spatial-gas-ledger-eos-retained`}),M=null,de=!1,fe=null,me=()=>{fe&&=(fe.release(),null)},N=()=>H([{source:`retained-spatial-gas-eos`,telemetry:j.snapshot()},...M?[{source:`schroeder-spatial-generation`,telemetry:M}]:[]],{scope:`sph-spatial-gas-ledger-eos-retained`}),P=(e,t,n={})=>(me(),{...Ur(e,t,n),...N()}),I=v;try{if(c!=null){let e=ke(c);if(v!==void 0&&v!==e)throw TypeError(`EOS aerosol input conflicts with the supplied particle upload family`);I=e}}catch(e){return P(`spatial-gas-ledger-eos-rejected-aerosol-source`,e.message)}if(re!==`none`&&re!==`full-spatial-gas-oracle`)return P(`spatial-gas-ledger-eos-rejected-diagnostics-mode`,`Unsupported diagnostics mode: ${re}`);let L=Wr(g);if(L.error)return P(`spatial-gas-ledger-eos-rejected-epoch-identity`,L.error.message);let R=await Kr({device:t,retainedProductEventSource:n,residentProductMass:r,productEventBuffer:a,productEventRowCount:o,productEventStrideFloats:s});if(R.error)return{...R.error,...N()};if(se!=null&&oe==null&&c!=null)try{fe=(await e(()=>import(`./schroederFusedFineSubstepGpu-DH8aSpMg.js`),[],import.meta.url)).acquireSchroederCanonicalParticleExactMassRead(t,se,{sphParticleUpload:c,mlsMpmParticleUpload:l})}catch(e){return P(`spatial-gas-ledger-eos-rejected-particle-source-lifecycle`,e instanceof Error?e.message:String(e))}let z=qr({device:t,sphParticleUpload:c,mlsMpmParticleUpload:l,particleStateBuffer:u,particleThermoBuffer:d,particleCount:f,particleStateStrideFloats:p,particleThermoStrideFloats:m,schroederSpatialEpochGeneration:_,schroederLevelAssignment:h,deferLifecycleToCurrentPair:oe!=null||fe!=null});if(z.error)return me(),{...z.error,...N()};if(R.present!==!0&&z.present!==!0)return P(`spatial-gas-ledger-eos-rejected-empty-source-domain`,`At least one exact product-event or particle candidate source is required`);if(R.present===!0&&z.present===!0&&(R.buffer===z.stateBuffer||R.buffer===z.thermoBuffer))return P(`spatial-gas-ledger-eos-rejected-cross-family-buffer-alias`,`Product-event, particle-state, and particle-thermo sources must use distinct exact ABI buffers`);let B=R.present===!0?Math.min(R.rowCount,Math.max(zn,R.liveRowCountUpperBound)):0,_e=B+z.particleCount;if(!Number.isSafeInteger(_e)||_e<1||_e>Un)return P(`spatial-gas-ledger-eos-rejected-union-capacity`,`Combined gas candidate count must be in [1, ${Un}]`,{productCandidateCapacity:B,particleCount:z.particleCount,candidateCount:Number.isFinite(_e)?_e:null});let ve=_e,V;try{V=Qt(ie,t,Sr(ve))}catch(e){return P(`spatial-gas-ledger-eos-rejected-species-diagnostic`,e.message)}let ye=Gr(y,_);if(ye.error)return P(`spatial-gas-ledger-eos-rejected-spatial-grid`,ye.error.message);let Se,Ce,we,Te,Ee,De,Oe,Ae,je,Me;try{if(Ce=br(w,`spatialGasSupportVolumeFallbackM3`),Se=yr(S??ye.gridSpacingM,`spatialGasCellSizeM`),!Object.is(Se,ye.gridSpacingM))throw TypeError(`spatialGasCellSizeM must equal the selected SS occupancy spacing`);if(we=yr(T,`fallbackTemperatureK`),Te=yr(ee,`gasConstantJPerMolK`),Ee=vr(ne,`chartId`),Ee>Un)throw RangeError(`chartId exceeds exact f32 integer identity`);if(De=Number(D),!Number.isInteger(De)||De<-16777215||De>Un)throw RangeError(`level exceeds exact f32 signed integer identity`);if(De!==ye.selectedLevel)throw TypeError(`spatial gas level must equal the selected SS occupancy level`);if(!Array.isArray(b)&&!ArrayBuffer.isView(b)||!Array.isArray(x)&&!ArrayBuffer.isView(x)||b.length!==3||x.length!==3)throw TypeError(`boxMinM and boxMaxM must be array-like vec3 values`);if(Oe=Object.freeze(Array.from(b,(e,t)=>(xr(e,`boxMinM[${t}]`),Number(e)))),Ae=Object.freeze(Array.from(x,(e,t)=>(xr(e,`boxMaxM[${t}]`),Number(e)))),Ae.some((e,t)=>!(e>Oe[t])))throw RangeError(`boxMaxM must be strictly greater than boxMinM on every axis`);je=i({...ye,chartId:Ee,selectedLevel:De,boxMinM:Oe,boxMaxM:Ae}),Me=wr(t,Sr(ve))}catch(e){return P(e?.code===`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DISPATCH_LIMIT`?`spatial-gas-ledger-eos-rejected-dispatch-limit`:`spatial-gas-ledger-eos-rejected-grid-contract`,e.message,e?.code===`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_DISPATCH_LIMIT`?{errorCode:e.code,requiredWorkgroups:e.requiredWorkgroups,maxComputeWorkgroupsPerDimension:e.maxComputeWorkgroupsPerDimension}:{})}let Ne=Rr([...R.present===!0?[R.source]:[],...z.present===!0&&oe==null&&fe==null?[z.source]:[]]);if(typeof Ne!=`function`)return P(`spatial-gas-ledger-eos-rejected-source-lifecycle`,`Unable to acquire every exact retained gas-candidate source borrow`);fe&&=(Ne=Vr(Ne,fe),null);let Pe=null;try{if(typeof k!=`boolean`||A!=null&&!k&&!ce)throw TypeError(`Gas source-pair admission requires an explicit complete-source request`);if(k||ce!=null||oe!=null){if(!z.present)throw TypeError(`A complete gas mixture must include its exact particle source`);if(R.present&&(R.rowCount!==R.source.productEventRowCount||R.strideFloats!==R.source.productEventStrideFloats||R.buffer!==R.source.productEventBuffer))throw TypeError(`A complete gas mixture cannot truncate or substitute its retained product history`);let n={device:t,sphParticleUpload:c,mlsMpmParticleUpload:l,residentProductMass:R.source,consumerLease:A,epochIdentity:L,required:ce!=null,particleCount:z.particleCount};if(oe!=null){if(A!=null)throw TypeError(`A current private gas source cannot use a published source-family lease`);Pe=(await e(()=>import(`./sphPostMechanicsGasStateGpu-DEfJBqm8.js`),[],import.meta.url)).retainSphPostMechanicsGasSourcePair(oe,{...n,generation:_,levelAssignment:h})}else Pe=zr(n);Ne=Br(Ne,Pe)}}catch(e){return Ne(),P(`spatial-gas-ledger-eos-rejected-particle-product-pair`,e.message,{errorCode:e.code??null})}let Fe;try{Fe=ge(_,{consumerId:`${O}:gas-free-volume`})}catch(e){return Ne(),P(`spatial-gas-ledger-eos-rejected-spatial-generation-lease`,e instanceof Error?e.message:String(e),{errorCode:e?.code??null})}let Ie;try{Ie=await Fr(t,ve,{onBeforeBackpressureAwait:()=>{j.recordAwaitedBackpressureHostQueueFence(1,`spatial-gas-arena-release-backpressure`)}})}catch(e){return Ne(),F(Fe,{discardedEncoder:!0}),P(e.code===`ERR_SPH_SPATIAL_GAS_LEDGER_EOS_ARENA_BACKPRESSURE`?`spatial-gas-ledger-eos-backpressure`:`spatial-gas-ledger-eos-rejected-arena`,e.message,{errorCode:e.code??null})}let{runtime:Le,slot:U,capacity:W,backpressureWaited:Re,backpressureWaitCount:ze}=Ie,Be=U.ownerToken,Ve=vr(Be.serial,`spatial gas execution generation`,{positive:!0}),He=!1,Ue=!1,We=null,G=null,Ge=null,K=0,Ke=null,qe=null,Je=null,Ye=null,Xe=null;try{if(Pe?.validate(),R.exactHistoryLayout){if(!c?.identityBuffer)throw TypeError(`Exact gas history requires its associated particle identity`);let n=(await e(()=>import(`./sphMlsMpmGpuStep.js`),[],import.meta.url)).acquireResidentProductExactHistoryRead(R.source,{device:t,identityBuffer:c.identityBuffer}),r=new Set,i=!1;Ne=Br(Ne,{isReleased:()=>i,canReleaseQueueOrdered:()=>(n.validate(),!0),release:()=>{if(i)return!0;Xe&&Yn.delete(Xe);for(let e of r)e.destroy(),r.delete(e);return n.release(),i=!0,!0}}),Ye=await ue({device:t,source:n,allocate:e=>{let n=t.createBuffer(e);return r.add(n),n}})}ce!=null&&(qe=await pr(),Pe.validate(),Je=qe.resolveSphSpatialGasCaloricAuthority(ce,{thermalMaterialTable:le}),Hr(t,U,Je.records));let n=ri(t,Ye!=null),r=Ye?.outputBuffer??(R.present===!0?R.buffer:z.stateBuffer),i=Ye?.outputBuffer.size??(R.present===!0?R.requiredBytes:z.stateRequiredBytes),a=Ye?Hn:R.strideFloats,o=Ye?[{binding:9,resource:{buffer:Ye.validationBuffer}}]:[],s=z.present===!0?z.stateBuffer:R.buffer,u=z.present===!0?z.stateRequiredBytes:R.requiredBytes,d=z.present===!0?z.thermoBuffer:R.buffer,f=z.present===!0?z.thermoRequiredBytes:R.requiredBytes;t.queue.writeBuffer(U.controlBuffer,0,Yr({executionGeneration:Ve,storageGeneration:L.storageGeneration,sourceCapacity:W,gasControlVolumeDescriptor:je})),t.queue.writeBuffer(U.paramsBuffer,0,Jr({rowCount:R.rowCount,sourceCapacity:W,strideFloats:a,productSourcePresent:R.present===!0,productCandidateCapacity:B,particleCount:z.particleCount,particleStateStrideFloats:z.stateStrideFloats,particleThermoStrideFloats:z.thermoStrideFloats,candidateCount:_e,cellSizeM:Se,chartId:Ee,level:De,executionGeneration:Ve,fallbackTemperatureK:we,liveCountDescriptor:R.liveCountDescriptor,requireCompleteOccupancy:oe!=null||Ye!=null}));let p=ai(t,`${U.label}-adapter-classify-bind-group`,n.classify.bindGroupLayout,[...o,{binding:0,resource:{buffer:r,offset:0,size:i}},{binding:1,resource:{buffer:U.candidateFlagsBuffer}},{binding:5,resource:{buffer:U.controlBuffer}},{binding:6,resource:{buffer:U.paramsBuffer}},{binding:7,resource:{buffer:s,offset:0,size:u}},{binding:8,resource:{buffer:d,offset:0,size:f}}]),m=ai(t,`${U.label}-adapter-finalize-bind-group`,n.finalize.bindGroupLayout,[...o,{binding:1,resource:{buffer:U.candidateFlagsBuffer}},{binding:2,resource:{buffer:U.candidateOffsetsBuffer}},{binding:5,resource:{buffer:U.controlBuffer}},{binding:6,resource:{buffer:U.paramsBuffer}}]),g=ai(t,`${U.label}-adapter-scatter-bind-group`,n.scatter.bindGroupLayout,[...o,{binding:0,resource:{buffer:r,offset:0,size:i}},{binding:1,resource:{buffer:U.candidateFlagsBuffer}},{binding:2,resource:{buffer:U.candidateOffsetsBuffer}},{binding:3,resource:{buffer:U.compactRowsBuffer}},{binding:4,resource:{buffer:U.activeNodeBuffer}},{binding:5,resource:{buffer:U.controlBuffer}},{binding:6,resource:{buffer:U.paramsBuffer}},{binding:7,resource:{buffer:s,offset:0,size:u}},{binding:8,resource:{buffer:d,offset:0,size:f}}]),v=t.createCommandEncoder({label:`${U.label}-adapter-encoder`});if(Ye?.encode(v),R.liveCountDescriptor){if(typeof v.copyBufferToBuffer!=`function`)throw Error(`GPU-count product history requires device-side gas source-count propagation`);v.copyBufferToBuffer(R.liveCountDescriptor.controlBuffer,R.liveCountDescriptor.controlOffsetBytes,U.paramsBuffer,0,R.liveCountDescriptor.controlPrefixByteLength)}let y=v.beginComputePass({label:`${U.label}-adapter-classify-pass`});y.setPipeline(n.classify.pipeline),y.setBindGroup(0,p),y.dispatchWorkgroups(Me),y.end();let b=U.compactionScan.prepare({inputBuffer:U.candidateFlagsBuffer,outputBuffer:U.candidateOffsetsBuffer,elementCount:W});U.compactionScan.encodePrepared(v,b,{labelPrefix:`${U.label}-adapter-candidate`}),K=b.encodedDispatchCount;let x=v.beginComputePass({label:`${U.label}-adapter-finalize-pass`});x.setPipeline(n.finalize.pipeline),x.setBindGroup(0,m),x.dispatchWorkgroups(1),x.end();let S=v.beginComputePass({label:`${U.label}-adapter-scatter-pass`});S.setPipeline(n.scatter.pipeline),S.setBindGroup(0,g),S.dispatchWorkgroups(Me),S.end();let w=v.finish();Ye?.validate(),Pe?.validate(),He=!0,t.queue.submit([w]),Ue=!0;let T=oi({slot:U,capacity:W,executionGeneration:Ve,epochIdentity:L,cellSizeM:Se,chartId:Ee,level:De});if(de=!0,M=await he({device:t,activeNodeList:T,particleCount:W,laneId:O,sourceFamily:In,allowPhaseVolumeOverlay:!1}),Pe?.validate(),qe&&!qe.validateSphSpatialGasCaloricAuthority(ce,{thermalMaterialTable:le}))throw TypeError(`Gas caloric table changed during retained source construction`);if(M?.ready!==!0||M?.selected!==!0||M?.execution?.sourceBuffer!==U.activeNodeBuffer||M?.execution?.directoryBuffer==null||M?.execution?.logicalSourceCountAuthority!==T.logicalSourceCountAuthority||M?.source?.logicalSourceCountAuthority!==T.logicalSourceCountAuthority||M?.source?.positionEpoch!==L.positionEpoch||M?.source?.topologyEpoch!==L.topologyEpoch)return P(`spatial-gas-ledger-eos-rejected-spatial-generation`,M?.reason||`The gas source-family SS directory was not retained and generation-bound`,{cleanupScheduled:!0,cleanupPromise:si({device:t,slot:U,ownerToken:Be,spatialGeneration:M,schroederSpatialEpochGeneration:_,generationConsumerLease:Fe,gasFreeVolumeRuntime:We,gasFreeVolumeExecution:G,releaseSourceBorrow:Ne,readbackTelemetry:j,workSubmitted:He}),spatialGenerationStatus:M?.status??null});let ee=_.mechanicsLevelViews,te=ee[0].mechanicsFieldView.fieldCapacity,ne=ee.length>1?ee.at(-1).mechanicsFieldView.fieldCapacity:0;We=Pr({runtime:Le,device:t,cellCapacity:M.execution.layout.cellCapacity,fineFieldCapacity:te,coarseFieldCapacity:ne,nativeFieldCapacities:ee.length>2?ee.map(e=>e.mechanicsFieldView.fieldCapacity):null,parentFieldCapacities:ee.length>2?_.mechanicsAdjacentLevelPairs.map(e=>e.parentFieldView.parentFieldCapacity):null,label:`${U.label}-gas-free-volume`});let D=t.createCommandEncoder({label:`${U.label}-eos-encoder`});Ye&&(Xe=Object.freeze({}),Yn.set(Xe,Object.freeze({device:t,generation:_,encoder:D,gasDirectory:M.execution,buffer:Ye.outputBuffer,validationBuffer:Ye.validationBuffer,descriptor:R.liveCountDescriptor,validate:()=>{if(!Yn.has(Xe))throw TypeError(`Gas history input retired`);if(Ye.validate(),Pe?.validate(),!pe(_,{device:t,levelAssignment:h,sphParticleUpload:c,mlsMpmParticleUpload:l}))throw TypeError(`Gas history input lost its original particle occupancy generation`);return!0}}))),G=Ot(We,D,{gasDirectory:M.execution,generationReadFamily:Fe,aerosolFamily:I,retainedHistoryInput:Xe,grid:{...ye,chartId:Ee},chartId:Ee,boxMinM:Oe,boxMaxM:Ae,gasControlVolumeDescriptor:je});let ie=xe(t),k=typeof t?.limits?.maxStorageBuffersPerShaderStage==`number`?t.limits.maxStorageBuffersPerShaderStage:0,A=!!(ie.active&&ie.atlasBuffer&&k>=(qe?10:8)),se=ii(t,qe,A);t.queue.writeBuffer(U.paramsBuffer,0,Xr({sourceCapacity:W,executionGeneration:Ve,generation:M,gasFreeVolume:G,gasConstantJPerMolK:Te,cellSizeM:Se,fallbackTemperatureK:we,ambientPressurePa:Number.isFinite(Number(E))&&Number(E)>0?Number(E):0,chartId:Ee,level:De,gasControlVolumeDescriptor:je}));let fe=[{binding:0,resource:{buffer:U.compactRowsBuffer}},{binding:1,resource:{buffer:M.execution.directoryBuffer}},{binding:2,resource:{buffer:U.gasPressureCellsBuffer}},{binding:3,resource:{buffer:U.paramsBuffer}},{binding:4,resource:{buffer:U.controlBuffer}},...A?[{binding:10,resource:{buffer:ie.atlasBuffer}}]:[],{binding:11,resource:{buffer:U.gasMixtureMomentsBuffer}}];qe&&fe.push({binding:12,resource:{buffer:U.caloricTableBuffer}},{binding:13,resource:{buffer:U.caloricRowsBuffer}}),D.copyBufferToBuffer(M.execution.consumerDispatchBuffer,0,U.controlBuffer,Y.EOS_AGGREGATE_DISPATCH_X*Wn,3*Wn),D.copyBufferToBuffer(M.execution.consumerDispatchBuffer,0,U.controlBuffer,Y.EOS_GRADIENT_DISPATCH_X*Wn,3*Wn);let me=Math.ceil(Math.max(0,Number(M.execution.cellCapacity)||0)/64),F=me>0&&me<=(Number(t?.limits?.maxComputeWorkgroupsPerDimension)||65535)&&globalThis.__ulgForceIndirectFieldConsumers!==!0,ge=e=>F?e.dispatchWorkgroups(me):e.dispatchWorkgroupsIndirect(M.execution.consumerDispatchBuffer,0),ve=D.beginComputePass({label:`${U.label}-eos-aggregate-pass`});ve.setPipeline(se.aggregate.pipeline),Ge=Ht(G,null,{device:t,encoder:D,pass:`aggregate`,passEncoder:ve,bindGroupLayout:se.aggregate.bindGroupLayout,bindGroupIndex:0,publicEntries:fe}).receipt,ge(ve),ve.end();let H=D.beginComputePass({label:`${U.label}-eos-gradient-pass`});H.setPipeline(se.gradient.pipeline),Ht(G,Ge,{device:t,encoder:D,pass:`gradient`,passEncoder:H,bindGroupLayout:se.gradient.bindGroupLayout,bindGroupIndex:0,publicEntries:fe}),ge(H),H.end();let ke=D.beginComputePass({label:`${U.label}-eos-finalizer-pass`});ke.setPipeline(se.finalize.pipeline),Ht(G,Ge,{device:t,encoder:D,pass:`finalize`,passEncoder:ke,bindGroupLayout:se.finalize.bindGroupLayout,bindGroupIndex:0,publicEntries:fe}),ke.dispatchWorkgroups(1),ke.end();let Ie=$t({device:t,slot:U,allocate:Er,encoder:D,eosEntries:fe.filter(e=>e.binding<10),eosWgsl:ti,options:V,productBuffer:r,productByteLength:i,productCapacity:B,productStride:a,particleCount:z.particleCount,dispatch:Me});if(Ut(Ge,t)!==!0)throw Error(`gas free-volume EOS authority did not submit its exact execution`);let Ze=ae(t),Qe=W*Sn*X,$e=W*12*X,et=Object.freeze({...L}),tt=R.present===!0?z.present===!0?`mixed`:`product-event-only`:`particle-only`,nt={schema:gn,status:`retained-spatial-gas-ledger-source-submitted`,ready:!0,deviceId:Ze,sourceFamily:In,sourceMode:tt,particleProductSourcePaired:Pe!=null,caloricMemberAdmissionEnabled:qe!=null,exchangeIntervalAdmitted:!1,positionAuthority:Fn,sourceProductEventRowCount:R.rowCount,sourceProductEventCandidateCapacity:B,sourceProductEventStrideFloats:R.strideFloats,sourceParticleCount:z.particleCount,sourceParticleStateStrideFloats:z.stateStrideFloats,sourceParticleThermoStrideFloats:z.thermoStrideFloats,gasCandidateUnionCount:_e,gasCandidateUnionOrder:`unplaced-product-event-prefix-then-phase-pure-particle-prefix`,compactSpatialGasRowCapacity:W,compactSpatialGasRowCountHostKnown:!1,compactSpatialGasRowStrideFloats:Sn,compactSpatialGasRowByteLength:Qe,activeNodeRowCapacity:W,activeNodeRowStrideFloats:16,gasAuthorityControlSchema:`peercompute.ulg.sph-spatial-gas-authority-control.v4`,gasAuthorityControlByteLength:An,gasAuthorityControlMagic:Dn,gasAuthorityControlVersion:4,gasAuthorityControlOffsets:Y,gasControlVolumeDescriptor:je,executionGeneration:Ve,storageGeneration:L.storageGeneration,spatialEpochGenerationId:M.execution.generationId,spatialEpochDirectoryByteLength:M.execution.layout.byteLength,gasFreeVolumeSchema:G.gasFreeVolumeSchema,gasFreeVolumeAerosol:G.aerosol,gasFreeVolumeGeneration:G.gasFreeVolumeGeneration,gasFreeVolumeCellCapacity:G.gasFreeVolumeCellCapacity,gasFreeVolumeRowStrideFloats:G.gasFreeVolumeRowStrideFloats,epochIdentity:et,spatialGasCellSizeM:Se,spatialGasSupportVolumeFallbackM3:Ce,sourceValidityAuthority:`gpu-compacted-logical-prefix-inside-authenticated-capacity-allocation`,consumerAccessProtocol:`same-device-exact-opaque-retained-gpu-authority.v6`,lifecycleOwner:`spatial-gas-ledger-eos-final-consumer-owner`,finalConsumerReleaseRequired:!0,diagnosticsMode:re},rt={schema:_n,status:`retained-gas-cell-eos-source-submitted`,ready:!0,deviceId:Ze,gasPressureCellRowCapacity:W,pressureInterfaceGasPressureCellRowCapacity:W,pressureInterfaceGasPressureCellRowStrideFloats:12,pressureInterfaceGasPressureCellRowByteLength:$e,pressureInterfaceGasPressureCellRowsBufferRetained:!0,gasPressureCellRowsBufferBorrowed:!1,gasAuthorityControlSchema:`peercompute.ulg.sph-spatial-gas-authority-control.v4`,gasAuthorityControlByteLength:An,gasAuthorityControlMagic:Dn,gasAuthorityControlVersion:4,gasAuthorityControlOffsets:Y,gasPressureCellLogicalCountAuthority:`gas-authority-control-ready-pressure-count-u32`,gasControlVolumeDescriptor:je,executionGeneration:Ve,storageGeneration:L.storageGeneration,epochIdentity:et,gasPressureCellCountAuthority:`gpu-authenticated-directory-header-cell-count-with-zero-sealed-capacity-tail`,sourceSpatialGasLedgerGenerationId:M.execution.generationId,gasFreeVolumeSchema:G.gasFreeVolumeSchema,gasFreeVolumeGeneration:G.gasFreeVolumeGeneration,gasFreeVolumeSourceGeneration:G.sourceGeneration,gasFreeVolumeStorageGeneration:G.storageGeneration,gasFreeVolumePressureDenominatorAuthority:`same-generation-condensed-occupancy-free-volume-sidecar`,gasFreeVolumeAerosol:G.aerosol,pressureInterfaceGasPressureCellVolumeWord11Authority:`free-volume-m3-not-parcel-represented-volume`,pressureFieldMode:`local-gas-cell-pressure-gradient`,pressureFieldResolution:`schroeder-spatial-directory-cells`,localPressureGradientReady:!1,localPressureGradientStatus:`gpu-authenticated-readiness-in-authority-control-buffer`,gasCellFieldSnapshot:null,hostMaterialized:!1,eosPressureClosure:`ideal-gas-law-per-directory-cell-authoritative-free-volume`,scientificValidation:!1,gasValidation:!1,fullPhysicsValidation:!1,consumerAccessProtocol:`same-device-exact-opaque-retained-gpu-authority.v6`,finalConsumerReleaseRequired:!0},it={schema:vn,status:`spatial-gas-ledger-eos-gpu-submitted`,reason:null,ready:!0,selected:!0,backend:`webgpu-retained-same-device`,deviceId:Ze,sourceMode:tt,particleProductSourcePaired:Pe!=null,caloricMemberAdmissionEnabled:qe!=null,exchangeIntervalAdmitted:!1,productEventRowCount:R.rowCount,productEventCandidateCapacity:B,productEventStrideFloats:R.strideFloats,particleCount:z.particleCount,particleStateStrideFloats:z.stateStrideFloats,particleThermoStrideFloats:z.thermoStrideFloats,gasCandidateUnionCount:_e,compactSpatialGasRowCapacity:W,compactSpatialGasRowCountHostKnown:!1,compactSpatialGasRowStrideFloats:Sn,compactSpatialGasRowByteLength:Qe,spatialGasLedgerRowsBufferRetained:!0,spatialGasLedgerRowsBufferBorrowed:!1,spatialGenerationId:M.execution.generationId,gasPressureCellRowCapacity:W,pressureInterfaceGasPressureCellRowCapacity:W,pressureInterfaceGasPressureCellRowStrideFloats:12,pressureInterfaceGasPressureCellRowByteLength:$e,pressureInterfaceGasPressureCellRowsBufferRetained:!0,gasAuthorityControlSchema:`peercompute.ulg.sph-spatial-gas-authority-control.v4`,gasAuthorityControlByteLength:An,gasAuthorityControlMagic:Dn,gasAuthorityControlVersion:4,gasAuthorityControlOffsets:Y,executionGeneration:Ve,storageGeneration:L.storageGeneration,epochIdentity:et,retainedSpatialGasLedgerSourceSchema:gn,retainedSpatialGasLedgerSourceStatus:nt.status,retainedSpatialGasLedgerSourceReady:!0,retainedSpatialGasLedgerSource:nt,retainedGasCellFieldSourceSchema:_n,retainedGasCellFieldSourceStatus:rt.status,retainedGasCellFieldSourceReady:!0,retainedGasCellFieldSource:rt,spatialGasSpeciesLedger:null,speciesDiagnostics:Ie,gasCellFieldSnapshot:null,normalHotLoopReadbackFree:!0,compactSpatialGasReadbackPerformed:!1,compactSpatialGasReadbackByteLength:0,gasCellEosReadbackPerformed:!1,gasCellEosReadbackByteLength:0,mapAsyncCount:0,hostMaterializedRowCount:0,queueCompletionFenceWaited:!1,queueCompletionStatus:`queue-submitted-no-host-wait`,queueCompletionMethod:`same-device-queue-order`,adapterDispatchCount:3+K,adapterDirectDispatchCount:3,adapterScanDispatchCount:K,spatialDirectoryBuildCount:1,gasFreeVolumeBuildCount:1,gasFreeVolumeAerosol:G.aerosol,gasControlVolumeDescriptor:je,gasFreeVolumeProjectionScaling:`quadratic-capacity-node-scatter-at-most-eight-primal-cell-targets`,privateSpatialLookupBuildCount:0,exhaustiveSpatialScanCount:0,eosDispatchCount:3,eosIndirectDispatchCount:2,eosFinalizerDispatchCount:1,arenaCapacity:W,arenaIndex:U.arenaIndex,arenaBackpressureWaited:Re,arenaBackpressureWaitCount:ze,arenaBufferReuseCount:Le.reuseCount,diagnosticsMode:re,failClosed:!0,...N()},at=be({scope:`sph-spatial-gas-ledger-eos-final-consumer-cleanup`}),ot={execution:it,spatialSource:nt,gasCellSource:rt,device:t,deviceId:Ze,runtime:Le,slot:U,ownerToken:Be,spatialGeneration:M,schroederSpatialEpochGeneration:_,generationConsumerLease:Fe,gasFreeVolumeRuntime:We,gasFreeVolumeExecution:G,capacity:W,executionGeneration:Ve,spatialGenerationId:M.execution.generationId,storageGeneration:L.storageGeneration,epochIdentity:et,chartId:Ee,level:De,spatialGasGrid:ye,gasConstantJPerMolK:Te,boxMinM:Oe,boxMaxM:Ae,gasControlVolumeDescriptor:je,productSource:R.source,particleSource:z.source,selectedMechanicsFieldView:ee[ee.length-1].mechanicsFieldView,releaseSourceBorrow:Ne,deferredCleanupReadbackTelemetry:at,particleProductSourcePair:Pe,caloricModule:qe,caloricAuthority:ce,caloricThermalMaterialTable:le,productEventLiveCountDescriptor:R.liveCountDescriptor??null,activeExchangeOperation:null,exchangeCandidateIssued:!1,releaseAttempted:!1,releaseError:null,queueOrderedRetirementOperationResults:Object.freeze([]),releasePromise:null,released:!1,quarantined:!1,terminal:!1,oracleDiagnostics:null,speciesDiagnostics:Ie,activePressureConsumerReceipt:null,pressureMechanicsFamily:null,pressureConsumerSubmitted:!1,pressureConsumerBindCount:0,pressureConsumerSubmitCount:0,pressureConsumerAbandonCount:0,queueOrderedRetirementMode:null,queueOrderedCleanupClaim:null,queueOrderedCleanup:null,status:`spatial-gas-ledger-eos-retained-for-final-consumer`};return ot.queueOrderedCleanup=()=>fi(ot),ot.queueOrderedCleanupClaim=C(hr,t,{producerOutput:rt,cleanup:ot.queueOrderedCleanup}),Ke=ot,U.pendingFailure=null,U.retainedExecution=it,li(it,nt,rt,ot),Object.freeze(nt),Object.freeze(rt),re===`full-spatial-gas-oracle`&&(ot.oracleDiagnostics=await Qi(it)),Object.freeze(it)}catch(e){if(Ke?.queueOrderedCleanupClaim)try{te(Ke.queueOrderedCleanupClaim,t,{producerOutput:Ke.gasCellSource,cleanup:Ke.queueOrderedCleanup})}catch{}Ge&&Vt(Ge),de&&!M&&j.markUnknown(`schroeder-spatial-generation-result-missing`);let n=si({device:t,slot:U,ownerToken:Be,spatialGeneration:M,schroederSpatialEpochGeneration:_,generationConsumerLease:Fe,gasFreeVolumeRuntime:We,gasFreeVolumeExecution:G,releaseSourceBorrow:Ne,readbackTelemetry:j,workSubmitted:He});return P(`spatial-gas-ledger-eos-rejected-submit`,e instanceof Error?e.message:String(e),{errorCode:e?.code??null,adapterSubmissionAttempted:He,adapterSubmitted:Ue,spatialGenerationStatus:M?.status??null,cleanupScheduled:!0,cleanupPromise:n})}}async function Bi(t,n={}){let r=Jn.get(t);if(!r||r.execution!==t||!r.particleProductSourcePair||!r.caloricModule||r.exchangeCandidateIssued)throw TypeError(`Vapor/aerosol exchange requires an unused exact paired caloric EOS`);if(hi(r.gasCellSource),r.pressureMechanicsFamily)throw TypeError(`Vapor exchange cannot borrow a native pressure consumer family`);let i=Object.freeze({});r.activeExchangeOperation=i;let a=null,o=null,s=null,c=null,l=null,u=null,d=()=>{if(r.activeExchangeOperation!==i||r.terminal||r.released||r.releaseAttempted||r.releasePromise||r.slot.destroyed||r.slot.terminal||r.slot.ownerToken!==r.ownerToken||r.slot.retainedExecution!==t||r.pressureConsumerSubmitted||r.activePressureConsumerReceipt||r.spatialGeneration?.releaseScheduled||r.spatialGeneration?.released)throw TypeError(`Vapor/aerosol exchange lost its retained EOS owner`);r.particleProductSourcePair.validate(),r.caloricModule.validateSphSpatialGasCaloricAuthority(r.caloricAuthority,{thermalMaterialTable:r.caloricThermalMaterialTable})};try{if(d(),!n||Object.getPrototypeOf(n)!==Object.prototype||Reflect.ownKeys(n).some(e=>![`surfaceModels`,`edges`,`pressureWorkMode`,`rateModels`,`rateIntegration`,`rateSubsteps`,`transportPacketMode`].includes(e)))throw TypeError(`Exchange accepts only explicit surfaceModels and prescribed edges`);let t=e=>{let t=Object.getOwnPropertyDescriptor(n,e);if(!t||!Object.hasOwn(t,`value`))throw TypeError(`Exchange inputs must be own data properties`);return t.value},i=r.caloricModule.resolveSphSpatialGasExchangeMaterials(r.caloricAuthority,{thermalMaterialTable:r.caloricThermalMaterialTable,surfaceModels:t(`surfaceModels`)}),f=Object.hasOwn(n,`pressureWorkMode`)?t(`pressureWorkMode`):`prescribed`;if(![`prescribed`,`initial-cell-pressure`].includes(f))throw TypeError(`Unknown vapor exchange pressure-work mode`);let p=Object.hasOwn(n,`rateModels`)?r.caloricModule.resolveSphSpatialGasExchangeRates(r.caloricAuthority,{thermalMaterialTable:r.caloricThermalMaterialTable,surfaceModels:t(`surfaceModels`),rateModels:t(`rateModels`)}):null;if(p&&f!==`initial-cell-pressure`)throw TypeError(`State-derived rates require original-cell pressure work`);let m=Object.hasOwn(n,`rateIntegration`)?t(`rateIntegration`):`initial-rate`;if(![`initial-rate`,`midpoint`].includes(m)||!p&&m!==`initial-rate`)throw TypeError(`Rate integration requires state-derived rates and a supported method`);let h=Object.hasOwn(n,`rateSubsteps`)?t(`rateSubsteps`):1;if(!Number.isSafeInteger(h)||h<1||h>1024||h&h-1||h!==1&&m!==`midpoint`)throw TypeError(`Rate substeps require midpoint and a power of two from 1 through 1024`);let g=Ee(Object.hasOwn(n,`transportPacketMode`)?t(`transportPacketMode`):`exact-rational`),_=t(`edges`);if(!Array.isArray(_)||Object.getPrototypeOf(_)!==Array.prototype)throw TypeError(`Exchange requires an ordinary explicit edge array`);let v=[`gasKind`,`gasIndex`,`parcelIndex`,`materialRow`,`deltaMassKg`,`transportEnthalpyCorrectionJ`,`conductiveHeatJ`,`pressureWorkIntoLiquidJ`],y=[];for(let e=0;e<_.length;e++){let t=Object.getOwnPropertyDescriptor(_,String(e)),n=t&&Object.hasOwn(t,`value`)?t.value:null;if(!n||Object.getPrototypeOf(n)!==Object.prototype||Reflect.ownKeys(n).some(e=>!v.includes(e)))throw TypeError(`Exchange edges must be complete ordinary data, without accessors`);let r={};for(let e of v){let t=Object.getOwnPropertyDescriptor(n,e);if(!t||!Object.hasOwn(t,`value`)||typeof t.value!=`number`)throw TypeError(`Exchange edge lanes must be own numeric data`);r[e]=t.value}y.push(Object.freeze(r))}let[x,S]=await Promise.all([e(()=>import(`./sphVaporAerosolExchangeGpu-DRS0ofPr.js`),[],import.meta.url),e(()=>import(`./sphAerosolParcelGpu-B9BpC8nS.js`),[],import.meta.url)]);d();let C=r.particleProductSourcePair;if(l=S.releaseSphAerosolParcelRead,a=C.acquireAerosolRead(),!a)throw TypeError(`Exchange requires an existing exact retained aerosol population`);a.exactQuantities&&(C.acquireExactQuantityRead&&(c=await e(()=>import(`./sphMlsMpmPostMechanicsClosure-W4tuV0ba.js`),[],import.meta.url),d(),s=C.acquireExactQuantityRead()),s||(o=b(C.sphParticleUpload,r.device,{mlsMpmParticleUpload:C.mlsMpmParticleUpload}))),d();let w=null;if(f===`initial-cell-pressure`){let e=r.schroederSpatialEpochGeneration.mechanicsLevelViews[0].mechanicsFieldView,t=r.spatialGasGrid;w=new Uint32Array(24),w.set([r.gasFreeVolumeExecution.exactLevelCount,0,e.gridShift,0,...e.gridDims,t.gridShift,...t.gridDims,0,...r.gasControlVolumeDescriptor.boundsWords]),new Float32Array(w.buffer)[1]=e.gridSpacingM}if(u=await x.runSphVaporAerosolExchangeCandidateGpu({device:r.device,sourceStateBuffer:C.sphParticleUpload.stateBuffer,sourceThermoBuffer:C.sphParticleUpload.thermoBuffer,sourceMechanicsBuffer:C.mlsMpmParticleUpload.mechanicsBuffer,particleCount:C.read.particleCount,residentProductMass:C.residentProductMass,productEventLiveCountDescriptor:r.productEventLiveCountDescriptor,aerosolRead:a,exactParticleRead:o,exactPostMechanicsRead:s,eosControlBuffer:r.slot.controlBuffer,compactRowsBuffer:r.slot.compactRowsBuffer,caloricRowsBuffer:r.slot.caloricRowsBuffer,pressureCellsBuffer:r.slot.gasPressureCellsBuffer,pressureWorkMode:f,pressureGeometryWords:w,compactCapacity:r.capacity,cellCapacity:r.capacity,spatialGasCellSizeM:r.spatialGasGrid.gridSpacingM,spatialGasConstantJPerMolK:r.gasConstantJPerMolK,executionGeneration:r.executionGeneration,materialRows:i.records,rateRows:p?.records??null,rateIntegration:m,rateSubsteps:h,transportPacketMode:g,edges:y}),d(),!u.ready){let e=Object.freeze({ready:!1,status:u.status,receipt:u.receipt,kineticAuthorization:!1,exchangeIntervalAdmitted:!1,outerPublicationAdmitted:!1,sourceMutation:!1});return await u.release(),u=null,e}let T=Object.freeze({schema:`peercompute.ulg.spatial-vapor-aerosol-candidate.v1`,ready:!0,status:`conservative-candidate-only`,conservativeTransferAdmitted:!0,kineticAuthorization:!1,exchangeIntervalAdmitted:!1,outerPublicationAdmitted:!1,mechanicsContinuationAdmitted:!1,pressureRequiresRefresh:!0,scientificValidation:!1,sourceMutation:!1,epochIdentity:r.epochIdentity,rateModel:p?.model??null,rateIntervalSeconds:u.rateIntervalSeconds,rateIntegration:u.rateIntegration,rateSubsteps:u.rateSubsteps,transportPacketMode:u.transportPacketMode,executionGeneration:r.executionGeneration,sourceFamily:C.read.sourceFamily,materialNames:i.materials,receipt:u.receipt}),E=null;return s&&(E=c.resolveMlsMpmPostMechanicsExactGasRead(s,{device:r.device})),ur.set(T,{owner:u,busy:!1,releaseRequested:!1,releasePromise:null,producerIssued:!1,device:r.device,sourcePair:C,currentExactSource:E,edges:Object.freeze(y)}),r.exchangeCandidateIssued=!0,u=null,T}finally{try{u&&await u.release()}finally{a&&l(a),o&&await S(o),s&&c.releaseMlsMpmPostMechanicsExactGasRead(s),r.activeExchangeOperation===i&&(r.activeExchangeOperation=null)}}}function Vi(e,{device:t,closure:n}={}){let r=ur.get(e);if(!r||r.device!==t||r.busy||r.releaseRequested||r.producerIssued||!r.currentExactSource||!n||r.sourcePair.sourceClosure!==n)throw TypeError(`Exchange producer capture requires its original current closure and unused candidate`);r.sourcePair.validate();let i=r.sourcePair.sourcePacket,a=r.currentExactSource,o=r.owner.retainProducer(),s=Object.freeze({device:t,closure:n,sourcePacket:i,sourceHistory:i.residentProductMass,sourceInventoryGeneration:a.massRead.generation,sourceParticleRead:a.sourceParticleRead,particleCount:i.particleCount,stateBuffer:o.stateBuffer,thermoBuffer:o.thermoBuffer,mechanicsBuffer:o.mechanicsBuffer,parcelBuffer:o.parcelBuffer,endpoints:o.exactQuantities.endpoints,format:o.exactQuantities.format,edges:r.edges}),c=Object.freeze({schema:`peercompute.ulg.exact-vapor-exchange-producer-read.v1`});return dr.set(c,{candidate:e,record:r,hold:o,value:s,closed:!1}),r.producerIssued=!0,c}function Hi(e,{device:t}={}){let n=dr.get(e);if(!n||n.closed||n.value.device!==t)throw TypeError(`Unknown, copied, released or foreign exact exchange producer read`);return n.hold.validate(),n.value}function Ui(e,{device:t}={}){let n=Hi(e,{device:t}),r=dr.get(e),i=r.hold.retain(),a=Object.freeze({schema:`peercompute.ulg.exact-vapor-exchange-producer-read.v1`});return dr.set(a,{candidate:r.candidate,record:r.record,hold:i,value:n,closed:!1}),a}function Wi(e){let t=dr.get(e);if(!t)throw TypeError(`Unknown exact exchange producer read release`);return t.closed?!1:(t.closed=!0,t.hold.release())}async function Gi(e){let t=ur.get(e);if(!t||t.busy||t.releaseRequested)throw TypeError(`Unissued, busy or retiring vapor/aerosol candidate`);t.busy=!0;try{return await t.owner.observe()}finally{t.busy=!1}}function Ki(e){let t=ur.get(e);return!t||t.busy?!1:t.releaseRequested?t.releasePromise:(t.releaseRequested=!0,t.releasePromise=t.owner.release(),t.releasePromise)}function qi(e,t=null){let n=Jn.get(e);if(!n||n.terminal||n.released||n.releasePromise||n.releaseAttempted)return!1;if(n.activePressureConsumerReceipt||n.activeExchangeOperation||n.pressureMechanicsFamily&&!n.pressureMechanicsFamily.closed)return n.status=`spatial-gas-ledger-eos-release-blocked-active-pressure-consumer`,!1;if(n.execution!==e||n.slot.ownerToken!==n.ownerToken||n.slot.retainedExecution!==e)return n.status=`spatial-gas-ledger-eos-release-owner-mismatch`,!1;n.releaseAttempted=!0;let r;if(t&&typeof t.then==`function`)r=t;else{let e=n.device.queue?.onSubmittedWorkDone;if(typeof e!=`function`)return Ar(n,`spatial-gas-ledger-eos-release-quarantined-fence-provider-missing`,`spatial-gas-final-consumer-cleanup-fence-provider-missing`);try{r=e.call(n.device.queue)}catch(e){return n.releaseError=e instanceof Error?e.message:String(e),Ar(n,`spatial-gas-ledger-eos-release-quarantined-fence-provider-error`,`spatial-gas-final-consumer-cleanup-fence-provider-error`)}}let i=kr(r);if(!i)return Ar(n,`spatial-gas-ledger-eos-release-quarantined-fence-provider-nonthenable`,`spatial-gas-final-consumer-cleanup-fence-provider-nonthenable`);n.deferredCleanupReadbackTelemetry.recordDeferredCleanupHostQueueFence(1,`spatial-gas-final-consumer-cleanup`);let a=!1;try{a=ve(n.spatialGeneration,n.device)}catch(e){return n.status=`spatial-gas-ledger-eos-release-queue-ordered-child-error`,n.deferredCleanupReadbackTelemetry.markUnknown(`spatial-generation-queue-ordered-release-error:${e instanceof Error?e.message:String(e)}`),Ar(n,`spatial-gas-ledger-eos-release-quarantined-child-error`,`spatial-gas-final-consumer-cleanup-child-error`)}if(a!==!0&&n.spatialGeneration.releaseScheduled!==!0)return Ar(n,n.spatialGeneration.releaseStatus||`spatial-gas-ledger-eos-release-quarantined-child-rejected`,`spatial-gas-final-consumer-cleanup-child-result-unconfirmed`);n.status=`spatial-gas-ledger-eos-release-scheduled-after-final-consumer`;let o=kr(n.spatialGeneration.releasePromise);if(!o)return Ar(n,`spatial-gas-ledger-eos-release-quarantined-child-promise-missing`,`spatial-gas-final-consumer-cleanup-child-promise-missing`);let s=[i.then(()=>!0),o];return n.generationConsumerLease&&s.push(V(n.generationConsumerLease,i)),n.gasFreeVolumeRuntime&&n.gasFreeVolumeExecution&&s.push(Mt(n.gasFreeVolumeRuntime,n.gasFreeVolumeExecution,i)),n.releasePromise=Promise.all(s).then(e=>Ir(n,e.every(e=>e===!0)),()=>Ir(n,!1)),n.slot.releasePromise=n.releasePromise,!0}async function Ji(e,t,n,r,i=0){let a=Cr(n),o=Er(e,{label:r,size:a,usage:Z.MAP_READ|Z.COPY_DST});try{let s=e.createCommandEncoder({label:`${r}-encoder`});s.copyBufferToBuffer(t,i,o,0,a),e.queue.submit([s.finish()]),await o.mapAsync(Kn.READ,0,a);let c=o.getMappedRange(0,a).slice(0,n);return o.unmap(),c}finally{o.destroy?.()}}function Yi(e){let t=[];for(let n=0;n+Sn<=e.length;n+=Sn){if(!(e[n+10]>.5))continue;let r=e[n+8],i=Object.is(r,-1);t.push({positionM:Array.from(e.slice(n,n+3)),materialId:e[n+3],massKg:e[n+4],moles:e[n+5],temperatureK:e[n+6],supportVolumeM3:e[n+7],sourceKind:i?`particle`:`product-event`,sourceDiscriminant:r,productTermIndex:i?null:r,particleIndex:i?e[n+9]:null,sourceRowIndex:e[n+9],status:e[n+10],routingId:e[n+11],sourceSpecificInternalEnergyJPerKg:e[n+12],sourceTemperatureK:e[n+13],sourcePhaseId:e[n+14]})}return t}function Xi(e){let t=[];for(let n=0;n+12<=e.length;n+=12)e[n+3]>.5&&t.push({index:n/12,gridIndex:Array.from(e.slice(n,n+3)),centerM:Array.from(e.slice(n+4,n+7)),pressurePa:e[n+7],pressureGradientPaPerM:Array.from(e.slice(n+8,n+11)),volumeM3:e[n+11],status:`local-gas-pressure-cell-ready`});return t}function Zi(e,t){let n=new Uint32Array(e),r=Y,i=n[r.STATUS_FLAGS]>>>0,a=n[r.ERROR_FLAGS]>>>0,o=jn.INITIALIZED|jn.COMPACT_READY|jn.DIRECTORY_READY|jn.EOS_READY|jn.PRESSURE_READY,s=n[r.MAGIC]!==1397178675||n[r.VERSION]!==4||n[r.EXECUTION_GENERATION]!==t.executionGeneration||n[r.COMPLETION_GENERATION]!==t.executionGeneration||n[r.SOURCE_STORAGE_GENERATION]!==t.storageGeneration||n[r.SOURCE_CAPACITY]!==t.capacity||n[r.COMPACT_STRIDE]!==Sn||n[r.ACTIVE_NODE_STRIDE]!==16||n[r.PRESSURE_STRIDE]!==12||n[r.PROJECTION_VERSION]!==t.gasControlVolumeDescriptor.version||n[r.CONTROL_VOLUME_GEOMETRY_SEAL]!==t.gasControlVolumeDescriptor.seal||a!==0||(i&jn.FAILED)!==0||(i&o)!==o,c=n[r.LIVE_RESIDUAL_COUNT]>>>0,l=n[r.DIRECTORY_CELL_COUNT]>>>0,u=n[r.READY_PRESSURE_COUNT]>>>0;if(s||c>t.capacity||l>c||u!==l){let e=Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_CONTROL_INVALID`,`Gas authority control did not publish one complete authenticated prefix`);throw e.controlWords=Object.freeze(Array.from(n,e=>e>>>0)),e}return{words:n,status:i,errors:a,liveResidualCount:c,directoryGeneration:n[r.DIRECTORY_GENERATION]>>>0,directoryCellCount:l,readyPressureCount:u,empty:(i&jn.EMPTY)!==0}}async function Qi(e){let t=Jn.get(e);if(!t||t.terminal||t.released||t.releasePromise||t.slot.ownerToken!==t.ownerToken||t.slot.retainedExecution!==e||t.execution!==e)throw Error(`spatial gas ledger/EOS oracle requires a live retained execution`);let n=Zi(await Ji(t.device,t.slot.controlBuffer,An,`ulg-sph-spatial-gas-ledger-full-oracle-control`),t);if(t.terminal||t.released||t.releasePromise||t.releaseAttempted||t.quarantined||t.slot.ownerToken!==t.ownerToken||t.slot.retainedExecution!==e)throw Error(`spatial gas ledger/EOS oracle lost its retained owner during control observation`);t.particleProductSourcePair?.validate();let r=n.liveResidualCount*Sn*X,i=n.readyPressureCount*12*X,a=48*Wn,o=n.readyPressureCount*8*X,s=t.caloricModule?n.readyPressureCount*8*X:0,[c,l,u,d,f]=await Promise.all([Ji(t.device,t.slot.compactRowsBuffer,r,`ulg-sph-spatial-gas-ledger-full-oracle-compact`),Ji(t.device,t.slot.gasPressureCellsBuffer,i,`ulg-sph-spatial-gas-ledger-full-oracle-pressure`),Ji(t.device,t.spatialGeneration.execution.directoryBuffer,a,`ulg-sph-spatial-gas-ledger-full-oracle-directory-header`),Ji(t.device,t.slot.gasMixtureMomentsBuffer,o,`ulg-sph-spatial-gas-ledger-full-oracle-mixture`),t.caloricModule?Ji(t.device,t.slot.caloricRowsBuffer,s,`ulg-sph-spatial-gas-ledger-full-oracle-caloric`):null]);t.particleProductSourcePair?.validate();let p=new Float32Array(c),m=new Float32Array(l),h=new Uint32Array(u);if(h[0]!==1397966129||h[1]!==1||h[3]!==n.directoryGeneration||h[16]!==n.liveResidualCount||h[17]!==t.capacity||h[18]!==n.directoryCellCount||h[37]!==n.liveResidualCount||h[38]!==n.directoryCellCount)throw Q(`ERR_SPH_GAS_PRESSURE_AUTHORITY_DIRECTORY_INVALID`,`Gas authority directory header disagrees with its sealed control record`);let g=Yi(p),_=Xi(m),v=t.caloricModule?t.caloricModule.decodeSphSpatialGasCaloricAdmissionRows(new Float32Array(f)):null;return{schema:`peercompute.ulg.sph-spatial-gas-ledger-eos-oracle.v4`,status:`spatial-gas-ledger-eos-full-oracle-observed`,explicitDiagnostic:!0,diagnosticsMode:Pn,mapAsyncCount:t.caloricModule?6:5,readbackByteLength:An+r+i+a+o+s,hostMaterializedRowCount:g.length+_.length+n.readyPressureCount+(v?.length??0),mixtureMoments:Ue(new Float32Array(d)),caloricCells:v,particleProductSourcePaired:t.particleProductSourcePair!=null,mixtureCaloricClosureAdmitted:!!(v?.length&&v.every(e=>e.ready)),exchangeIntervalAdmitted:!1,compactValues:p,compactRows:g,pressureValues:m,pressureCells:_,controlWords:n.words,polytopeHitCount:(n.words[Y.POLYTOPE_HIT_COUNT]??0)>>>0,polytopeMissCount:(n.words[Y.POLYTOPE_MISS_COUNT]??0)>>>0,controlStatusFlags:n.status,controlErrorFlags:n.errors,liveGasCandidateCount:n.liveResidualCount,liveResidualCount:n.liveResidualCount,readyPressureCount:n.readyPressureCount,empty:n.empty,directoryHeader:h,directoryCellCount:n.directoryCellCount,directoryStatusFlags:h[2]??0,directoryGenerationId:h[3]??0,scientificValidation:!1,gasValidation:!1,fullPhysicsValidation:!1}}async function $i(e,{cellIndex:t=0}={}){let n=Jn.get(e);if(!n||!n.speciesDiagnostics||n.terminal||n.released||n.releasePromise||n.releaseAttempted||n.quarantined||n.slot.ownerToken!==n.ownerToken||n.slot.retainedExecution!==e||n.execution!==e)throw Error(`Species diagnostic requires an enabled live retained EOS execution`);if(!Number.isInteger(t)||t<0||t>=n.capacity)throw RangeError(`Species diagnostic cellIndex exceeds the retained capacity`);let r=n.speciesDiagnostics.rowWords*Wn;return en(await Ji(n.device,n.slot.speciesDiagnosticRowsBuffer,r,`ulg-sph-spatial-gas-species-diagnostic-packet`,t*r),n,t)}function ea(e){let t=qn.get(e),n=t?[...t.values()]:[],r=n.flatMap(e=>[...e.gasFreeVolumeRuntimes.values()]),i=r.reduce((e,t)=>e+t.retainedGpuBufferCount,0),a=r.reduce((e,t)=>e+t.retainedGpuBufferBytes,0);return Object.freeze({schema:`peercompute.ulg.sph-spatial-gas-ledger-eos-arena-stats.v1`,status:n.length?`spatial-gas-ledger-eos-arena-stats-ready`:`spatial-gas-ledger-eos-arena-uninitialized`,deviceId:e?ae(e):null,runtimeCount:n.length,capacities:Object.freeze(n.map(e=>e.capacity)),retainedBufferCount:n.reduce((e,t)=>e+t.slots.reduce((e,t)=>e+8+t.speciesDiagnosticBuffers.length+t.caloricBuffers.length+t.compactionScan.allocationEntries().length,0),0)+i,retainedBufferByteLength:n.reduce((e,t)=>e+t.slots.reduce((e,t)=>{let n=[t.compactRowsBuffer,t.activeNodeBuffer,t.gasPressureCellsBuffer,t.gasMixtureMomentsBuffer,...t.caloricBuffers,t.candidateFlagsBuffer,t.candidateOffsetsBuffer,t.controlBuffer,t.paramsBuffer,...t.speciesDiagnosticBuffers],r=t.compactionScan.allocationEntries().map(e=>e.buffer);return e+[...n,...r].reduce((e,t)=>e+Math.max(0,Number(t?.size)||0),0)},0),0)+a,inUseSlotCount:n.reduce((e,t)=>e+t.slots.filter(e=>e.inUse).length,0),acquireCount:n.reduce((e,t)=>e+t.acquireCount,0),reuseCount:n.reduce((e,t)=>e+t.reuseCount,0),terminal:lr.has(e)})}function ta(e){let t=qn.get(e);if(!t||[...t.values()].some(e=>e.slots.some(e=>e.inUse)||[...e.gasFreeVolumeRuntimes.values()].some(e=>At(e)>0)))return!1;for(let e of t.values()){e.terminal=!0;for(let t of e.slots)t.terminal=!0,Or(t);for(let t of e.gasFreeVolumeRuntimes.values())It(t)}return qn.delete(e),!0}var na=Object.freeze({schema:vn,productEventRowStrideFloats:Hn,particleStateRowStrideFloats:Bn,particleThermoRowStrideFloats:Vn,compactRowStrideFloats:Sn,compactRowLayout:Object.freeze([`positionXM:f32`,`positionYM:f32`,`positionZM:f32`,`materialId:f32`,`massKg:f32`,`moles:f32`,`temperatureK:f32`,`supportVolumeM3:f32`,`sourceDiscriminant:f32(-1=particle,nonnegative=productTermIndex)`,`sourceRowOrParticleIndex:f32`,`ready:f32`,`gasRoutingId:f32`]),activeNodeRowStrideFloats:16,pressureCellRowStrideFloats:12,pressureCellLayout:Object.freeze([`cellX:f32`,`cellY:f32`,`cellZ:f32`,`ready:f32`,`centerXM:f32`,`centerYM:f32`,`centerZM:f32`,`pressurePa:f32`,`gradientXPaPerM:f32`,`gradientYPaPerM:f32`,`gradientZPaPerM:f32`,`freeVolumeM3:f32`]),sourcePositionAuthority:Fn,sourceFamily:In,candidateUnionOrder:`unplaced-product-event-prefix-then-phase-pure-particle-prefix`,directoryAuthority:`generic-schroeder-spatial-epoch-v1`,sparseSourcePolicy:`stable-gpu-compacted-logical-prefix-with-capacity-sized-allocation`,normalReadbackPolicy:`none`,diagnosticReadbackPolicy:Pn,retirementPolicy:`final-consumer-queue-fence-generation-owner`,scientificValidation:!1});_({resolveSphSpatialGasHistoryVolumeInput:Xn,resolveSphSpatialGasChainPressureInput:rr});export{Gi as $,vn as A,Ni as B,mn as C,cn as D,an as E,hn as F,bi as G,Mi as H,Li as I,Ui as J,sr as K,or as L,sn as M,un as N,dn as O,fn as P,$i as Q,Vi as R,ln as S,tn as T,mi as U,Zr as V,ta as W,Ii as X,pi as Y,Qi as Z,bn as _,Be as _t,On as a,Xn as at,nn as b,jn as c,zi as ct,Sn as d,ea as dt,Ri as et,En as f,wr as ft,yn as g,Pi as gt,wn as h,$r as ht,Y as i,rr as it,rn as j,pn as k,Pn as l,Bi as lt,Tn as m,ti as mt,An as n,Ki as nt,kn as o,Hi as ot,na as p,ni as pt,ar as q,Dn as r,Wi as rt,Mn as s,Fi as st,Cn as t,qi as tt,Nn as u,Qr as ut,xn as v,gn as w,on as x,_n as y,ir as z};
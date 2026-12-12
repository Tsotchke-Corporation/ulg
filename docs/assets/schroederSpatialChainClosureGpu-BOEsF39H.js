import{t as e}from"./sphExactMassWgsl-quqzAZyn.js";import{b as t,c as n,l as r,n as i,o as a,y as o}from"./webgpuComputeLayout-BsXzVqBb.js";import{a as s,i as c,n as l,r as u}from"./sphReactionResidualHistoryGpu-DUITPg1S.js";import{i as d}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{_ as f,a as p,n as m,r as h}from"./sphExactThermalEnergyWgsl-WLJ1mXCn.js";import{h as g}from"./sphExactMassInventoryGpu-BdLJC8kh.js";import{r as _}from"./sphResidentClockGpu-Dr5uSxC8.js";import{f as v,o as y}from"./sphResidentProductHistoryGpu-zEPGkRta.js";import{n as b,r as x}from"./sphReactionLineageGpu-5Zy_TSbE.js";import{n as S,r as C}from"./sphExactFiniteWallGpu-Bjrgen7t.js";const w=[`read-only-storage`,`read-only-storage`,`storage`,`storage`,`uniform`].map((e,t)=>a(t,e));function T(t){return{code:`
${e(s.format)}
${f(s.format)}
@group(0) @binding(0) var<storage,read> before:array<u32>;
@group(0) @binding(1) var<storage,read> after:array<u32>;
@group(0) @binding(2) var<storage,read_write> output:array<u32>;
@group(0) @binding(3) var<storage,read_write> control:array<atomic<u32>>;
struct Params { shape:vec4<u32>, identity:vec4<u32>, reserved:vec4<u32> };
@group(0) @binding(4) var<uniform> cfg:Params;
var<workgroup> bm:array<ExactMass,64>;
var<workgroup> am:array<ExactMass,64>;
var<workgroup> be:array<ExactMass,64>;
var<workgroup> ae:array<ExactMass,64>;
fn header_valid(after_side:bool)->bool {
  if(after_side) {
    return after[0]==0x50484731u && after[1]==${s.version}u && after[2]==1u && after[3]<=cfg.shape.z
      && after[4]==cfg.shape.z && after[5]==${s.rowWords/4}u && after[6]==cfg.identity.z && after[7]==cfg.identity.w
      && after[8]==(after[3]+63u)/64u && after[9]==1u && after[10]==1u && after[11]==0u;
  }
  return before[0]==0x50484731u && before[1]==${s.version}u && before[2]==1u && before[3]<=cfg.shape.y
    && before[4]==cfg.shape.y && before[5]==${s.rowWords/4}u && before[6]==cfg.identity.x && before[7]==cfg.identity.y
    && before[8]==(before[3]+63u)/64u && before[9]==1u && before[10]==1u && before[11]==0u;
}
@compute @workgroup_size(64) fn reduce(@builtin(global_invocation_id) id:vec3<u32>,
  @builtin(local_invocation_index) lane:u32,@builtin(workgroup_id) group:vec3<u32>) {
  var m0=ExactMass();var m1=ExactMass();var e0=ExactMass();var e1=ExactMass();
  if(${t} && id.x==0u) {
    if(!header_valid(true) || (cfg.shape.w!=0u && !header_valid(false))) {
      atomicOr(&control[2],${c}u);
    }
  }
  if(id.x<cfg.shape.x) {
    if(${t}) {
      var s0=ExactMass();var s1=ExactMass();
      let base=${s.headerWords}u+id.x*${s.rowWords}u;
      for(var w=0u;w<EM_WORDS;w++) {
        if(cfg.shape.w!=0u && id.x<min(before[3],cfg.shape.y)) {
          m0.words[w]=before[base+${s.massOffset}u+w];
          e0.words[w]=before[base+${s.energyOffset}u+w];
          s0.words[w]=before[base+${s.sourceOffset}u+w];
        }
        if(id.x<min(after[3],cfg.shape.z)) {
          m1.words[w]=after[base+${s.massOffset}u+w];
          e1.words[w]=after[base+${s.energyOffset}u+w];
          s1.words[w]=after[base+${s.sourceOffset}u+w];
        }
      }
      let a=el_subtract(e0,s0);let b=el_subtract(e1,s1);e0=a.value;e1=b.value;
      if((a.error|b.error)!=0u){atomicOr(&control[2],2048u);}
    } else {
      for(var w=0u;w<EM_WORDS;w++) {
        m0.words[w]=before[id.x*4u*EM_WORDS+w];m1.words[w]=before[(id.x*4u+1u)*EM_WORDS+w];
        e0.words[w]=before[(id.x*4u+2u)*EM_WORDS+w];e1.words[w]=before[(id.x*4u+3u)*EM_WORDS+w];
      }
    }
  }
  bm[lane]=m0;am[lane]=m1;be[lane]=e0;ae[lane]=e1;workgroupBarrier();
  for(var stride=32u;stride>0u;stride>>=1u) {
    if(lane<stride) {
      let a=em_add(bm[lane],bm[lane+stride]);let b=em_add(am[lane],am[lane+stride]);
      let c=el_add(be[lane],be[lane+stride]);let d=el_add(ae[lane],ae[lane+stride]);
      bm[lane]=a.value;am[lane]=b.value;be[lane]=c.value;ae[lane]=d.value;
      if((a.error|b.error)!=0u){atomicOr(&control[2],1024u);}
      if((c.error|d.error)!=0u){atomicOr(&control[2],2048u);}
    }
    workgroupBarrier();
  }
  if(lane==0u) {
    for(var w=0u;w<EM_WORDS;w++) {
      output[group.x*4u*EM_WORDS+w]=bm[0].words[w];output[(group.x*4u+1u)*EM_WORDS+w]=am[0].words[w];
      output[(group.x*4u+2u)*EM_WORDS+w]=be[0].words[w];output[(group.x*4u+3u)*EM_WORDS+w]=ae[0].words[w];
    }
  }
}`,entryPoint:`reduce`,cacheKey:`ulg-residual-inventory-v${s.version}-${t}`,label:`ulg-residual-inventory`,bindings:w}}function E({device:e,history:t,allocate:i,controlBuffer:a}){let o=()=>u(t,e);o();let c=[],l=Math.max(t.capacity,t.beforeCapacity),d=null;do{let o=d===null,u=Math.ceil(l/64);if(u>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Residual inventory reduction exceeds dispatch capacity`);let f=i(`ulg-residual-inventory-reduction`,u*s.format.wordCount*16,128),p=i(`ulg-residual-inventory-identities`,48,72);e.queue.writeBuffer(p,0,new Uint32Array([l,t.beforeCapacity,t.capacity,+!!t.beforeBuffer,t.beforeGeneration,t.beforeSeal,t.generation,t.seal,0,0,0,0]));let m=r(e,T(o)),h=[o?t.beforeBuffer??t.buffer:d,o?t.buffer:d,f,a,p],g=n(e,{label:`ulg-residual-inventory-bg`,layout:m.bindGroupLayout,entries:h.map((e,t)=>({binding:t,resource:{buffer:e}}))});c.push({pipeline:m.pipeline,group:g,groups:u}),d=f,l=u}while(l>1);return{buffer:d,encode(e){o();for(let t of c){let n=e.beginComputePass({label:`ulg-residual-inventory`});n.setPipeline(t.pipeline),n.setBindGroup(0,t.group),n.dispatchWorkgroups(t.groups),n.end()}}}}function D({first:t,hasReaction:n,hasParcels:r,hasHistory:i}){return{code:`
${e(m)}
${f(m)}
@group(0) @binding(0) var<storage,read> before_mass:array<u32>;
@group(0) @binding(1) var<storage,read> after_mass:array<u32>;
@group(0) @binding(2) var<storage,read> before_energy:array<u32>;
@group(0) @binding(3) var<storage,read> after_energy:array<u32>;
@group(0) @binding(4) var<storage,read_write> out:array<u32>;
@group(0) @binding(5) var<storage,read_write> control:array<atomic<u32>>;
struct Params { counts:vec4<u32>, parcels:vec4<u32> };
@group(0) @binding(6) var<uniform> params:Params;
${r?`@group(0) @binding(8) var<storage,read> before_parcels:array<u32>;
@group(0) @binding(9) var<storage,read> after_parcels:array<u32>;
@group(0) @binding(10) var<storage,read> before_sinks:array<u32>;
@group(0) @binding(11) var<storage,read> after_sinks:array<u32>;
`:``}
@group(0) @binding(7) var<storage,read> reaction:array<u32>;
var<workgroup> bm:array<ExactMass,64>;
var<workgroup> am:array<ExactMass,64>;
var<workgroup> be:array<ExactMass,64>;
var<workgroup> ae:array<ExactMass,64>;
@compute @workgroup_size(64) fn reduce(@builtin(global_invocation_id) id:vec3<u32>,
  @builtin(local_invocation_index) lane:u32, @builtin(workgroup_id) group:vec3<u32>) {
  let cfg=params.counts;
  var m0=ExactMass(); var m1=ExactMass(); var e0=ExactMass(); var e1=ExactMass();
  if(id.x<cfg.x) {
    if(${t}) {
      if(id.x<cfg.y) {
      var s0=ExactMass(); var s1=ExactMass();
      for(var w=0u;w<EM_WORDS;w++) {
        m0.words[w]=before_mass[cfg.z+id.x*EM_WORDS+w];
        m1.words[w]=after_mass[cfg.w+id.x*EM_WORDS+w];
        e0.words[w]=before_energy[id.x*EM_WORDS+w];
        e1.words[w]=after_energy[id.x*EM_WORDS+w];
        s0.words[w]=before_energy[(id.x+cfg.y)*EM_WORDS+w];
        s1.words[w]=after_energy[(id.x+cfg.y)*EM_WORDS+w];
      }
      let a=el_subtract(e0,s0);let b=el_subtract(e1,s1);
      e0=a.value;e1=b.value;
      if((a.error|b.error)!=0u) {atomicOr(&control[2],2048u);}
      } ${r?`else {
        let p=id.x-cfg.y;var d0=ExactMass();var d1=ExactMass();
        for(var w=0u;w<EM_WORDS;w++) {
          if(p<params.parcels.x) {
            m0.words[w]=before_parcels[p*3u*EM_WORDS+w];
            m1.words[w]=after_parcels[p*3u*EM_WORDS+w];
            d0.words[w]=before_parcels[(p*3u+1u)*EM_WORDS+w];
            d1.words[w]=after_parcels[(p*3u+1u)*EM_WORDS+w];
            e0.words[w]=before_parcels[(p*3u+2u)*EM_WORDS+w];
            e1.words[w]=after_parcels[(p*3u+2u)*EM_WORDS+w];
          } else {
            m0.words[w]=before_sinks[w];m1.words[w]=after_sinks[w];
            d0.words[w]=before_sinks[2u*EM_WORDS+w];d1.words[w]=after_sinks[2u*EM_WORDS+w];
            e0.words[w]=before_sinks[EM_WORDS+w];e1.words[w]=after_sinks[EM_WORDS+w];
          }
        }
        let a=em_add(m0,d0);let b=em_add(m1,d1);m0=a.value;m1=b.value;
        if((a.error|b.error)!=0u) {atomicOr(&control[2],1024u);}
      }
`:``}
    } else {
      for(var w=0u;w<EM_WORDS;w++) {
        m0.words[w]=before_mass[id.x*4u*EM_WORDS+w];
        m1.words[w]=before_mass[(id.x*4u+1u)*EM_WORDS+w];
        e0.words[w]=before_mass[(id.x*4u+2u)*EM_WORDS+w];
        e1.words[w]=before_mass[(id.x*4u+3u)*EM_WORDS+w];
      }
    }
  }
  bm[lane]=m0;am[lane]=m1;be[lane]=e0;ae[lane]=e1;
  workgroupBarrier();
  for(var stride=32u;stride>0u;stride>>=1u) {
    if(lane<stride) {
      let a=em_add(bm[lane],bm[lane+stride]);let b=em_add(am[lane],am[lane+stride]);
      let c=el_add(be[lane],be[lane+stride]);let d=el_add(ae[lane],ae[lane+stride]);
      bm[lane]=a.value;am[lane]=b.value;be[lane]=c.value;ae[lane]=d.value;
      if((a.error|b.error)!=0u) {atomicOr(&control[2],1024u);}
      if((c.error|d.error)!=0u) {atomicOr(&control[2],2048u);}
    }
    workgroupBarrier();
  }
  if(lane==0u) {
    for(var w=0u;w<EM_WORDS;w++) {
      out[group.x*4u*EM_WORDS+w]=bm[0].words[w];
      out[(group.x*4u+1u)*EM_WORDS+w]=am[0].words[w];
      out[(group.x*4u+2u)*EM_WORDS+w]=be[0].words[w];
      out[(group.x*4u+3u)*EM_WORDS+w]=ae[0].words[w];
    }
    if(cfg.x<=64u) {
      if(${n}) {
      atomicStore(&control[17],reaction[2]);atomicStore(&control[18],reaction[3]);
      for(var w=4u;w<8u;w++) {atomicStore(&control[15u+w],reaction[w]);}
      if(reaction[0]!=0x524c4731u || reaction[1]!=1u || reaction[2]!=1u) {atomicOr(&control[2],4096u);}
      }
      if(${!i}) {
        if(em_compare(bm[0],am[0])!=0) {atomicOr(&control[2],1024u);}
        if(el_compare(be[0],ae[0])!=0) {atomicOr(&control[2],2048u);}
      }
    }
  }
}`,entryPoint:`reduce`,cacheKey:`ulg-chain-inventory-v4-history-${t}-${n}-${r}-${i}`,label:`ulg-chain-inventory`,bindings:[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`uniform`,`read-only-storage`,...r?[,,,,].fill(`read-only-storage`):[]].map((e,t)=>a(t,e))}}const O=Object.freeze({code:`
${e(m)}
${f(m)}
@group(0) @binding(0) var<storage,read> particles:array<u32>;
@group(0) @binding(1) var<storage,read> history:array<u32>;
@group(0) @binding(2) var<storage,read_write> control:array<atomic<u32>>;
@compute @workgroup_size(1) fn compare() {
  var totals:array<ExactMass,4>;
  for(var row=0u;row<4u;row++) {
    var a=ExactMass();var b=ExactMass();
    for(var w=0u;w<EM_WORDS;w++){a.words[w]=particles[row*EM_WORDS+w];b.words[w]=history[row*EM_WORDS+w];}
    if(row<2u) {let sum=em_add(a,b);totals[row]=sum.value;if(sum.error!=0u){atomicOr(&control[2],1024u);}}
    else {let sum=el_add(a,b);totals[row]=sum.value;if(sum.error!=0u){atomicOr(&control[2],2048u);}}
  }
  if(em_compare(totals[0],totals[1])!=0){atomicOr(&control[2],1024u);}
  if(el_compare(totals[2],totals[3])!=0){atomicOr(&control[2],2048u);}
}`,entryPoint:`compare`,cacheKey:`ulg-chain-inventory-history-compare-v1`,label:`ulg-chain-complete-inventory`,bindings:[`read-only-storage`,`read-only-storage`,`storage`].map((e,t)=>a(t,e))});function k({device:e,allocate:t,controlBuffer:i,originalMassRead:a,candidateMassRead:o,originalEnergy:s,candidateEnergy:c,reactionValidationBuffer:l=null,originalParcels:u=null,candidateParcels:d=null,residualHistory:f=null}){let p=o.rowCount,h=[],g=d?.count??0,_=f?E({device:e,history:f,allocate:t,controlBuffer:i}):null,v=p+(g?g+1:0),y=null;do{let f=y===null,b=Math.ceil(v/64);if(b>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Chain inventory reduction exceeds dispatch capacity`);let x=t(`ulg-chain-inventory-reduction`,b*m.wordCount*16,128),S=t(`ulg-chain-inventory-params`,32,72);e.queue.writeBuffer(S,0,new Uint32Array([v,p,a.byteOffset/4,o.byteOffset/4,g,0,0,0]));let C=r(e,D({first:f,hasReaction:!!l,hasParcels:!!g,hasHistory:!!_})),w=[f?a.buffer:y,f?o.buffer:y,f?s.energyBuffer:y,f?c.energyBuffer:y,x,i,S,l??o.buffer,...g?[u.ledgerBuffer,d.ledgerBuffer,u.sinkBuffer,d.sinkBuffer]:[]],T=n(e,{label:`ulg-chain-inventory-bg`,layout:C.bindGroupLayout,entries:w.map((e,t)=>({binding:t,resource:{buffer:e}}))});h.push({pipeline:C.pipeline,bindGroup:T,groups:b}),y=x,v=b}while(v>1);if(_){let t=r(e,O),a=n(e,{label:`ulg-chain-complete-inventory-bg`,layout:t.bindGroupLayout,entries:[y,_.buffer,i].map((e,t)=>({binding:t,resource:{buffer:e}}))});h.push({pipeline:t.pipeline,bindGroup:a,groups:1})}return e=>{_?.encode(e);for(let t of h){let n=e.beginComputePass({label:`ulg-chain-inventory`});n.setPipeline(t.pipeline),n.setBindGroup(0,t.bindGroup),n.dispatchWorkgroups(t.groups),n.end()}}}function A({hasBefore:e,hasSource:t=e,sameCount:n,sameData:r}){let i=[],o=[],s=(e,t,n=`array<u32>`)=>{i.push(`@group(0) @binding(${o.length}) var<${t===`uniform`?`uniform`:`storage,${t===`storage`?`read_write`:`read`}`}> ${e}:${n};`),o.push(t)};s(`history`,`storage`),s(`after_count`,`storage`),s(`control`,`storage`,`array<atomic<u32>>`),e&&!n&&s(`before_count`,`read-only-storage`),t&&!r&&s(`source`,`read-only-storage`),s(`cfg`,`uniform`,`Expected`);let c=n?`after_count`:`before_count`,l=r?`history`:`source`,u=(e,t)=>`${e}[0]==cfg.${t}[0].x && ${e}[1]==cfg.${t}[0].y
    && ${e}[2]==cfg.${t}[0].z && ${e}[3]<=cfg.${t}[1].x
    && ${e}[4]==cfg.${t}[1].x && ${e}[5]==cfg.${t}[1].y
    && ${e}[6]==cfg.${t}[1].z && ${e}[7]==cfg.${t}[1].w
    && ${e}[8]==(${e}[3]+63u)/64u && ${e}[9]==1u && ${e}[10]==1u && ${e}[11]==0u`,d=`struct Expected { before:array<vec4<u32>,2>, after:array<vec4<u32>,2> };
${i.join(`
`)}
fn source_count()->u32 {return ${e?`min(${c}[3],cfg.before[1].x)`:`0u`};}
@compute @workgroup_size(64) fn check(@builtin(global_invocation_id) id:vec3<u32>) {
  let row=id.x;
  if(row==0u && (!(${u(`after_count`,`after`)}) ${e?`|| !(${u(c,`before`)})`:``})) {
    atomicOr(&control[2],524288u);
  }
  if(row<min(after_count[3],cfg.after[1].x) && (history[row*32u+3u]&0x7fffffffu)!=0u) {
    atomicOr(&control[2],524288u);
  }
  ${e?`if(row<source_count() && (${l}[row*32u+3u]&0x7fffffffu)!=0u) {
    atomicOr(&control[2],524288u);
  }`:``}
}
@compute @workgroup_size(64) fn restore_rows(@builtin(global_invocation_id) id:vec3<u32>) {
  let row=id.x;
  if(atomicLoad(&control[2])==0u || row>=cfg.after[1].x) {return;}
  ${n?`return;`:`if(row<source_count()) {
    ${r?`// The genuine tail-append producer retains the predecessor prefix.`:t?`for(var w=0u;w<32u;w++) {history[row*32u+w]=source[row*32u+w];}`:``}
  } else {for(var w=0u;w<32u;w++) {history[row*32u+w]=0u;}}`}
}
@compute @workgroup_size(1) fn restore_count() {
  if(atomicLoad(&control[2])==0u) {return;}
  ${n?`return;`:`let count=source_count();
  after_count[0]=cfg.after[0].x;after_count[1]=cfg.after[0].y;
  after_count[2]=cfg.after[0].z;after_count[3]=count;
  after_count[4]=cfg.after[1].x;after_count[5]=cfg.after[1].y;
  after_count[6]=cfg.after[1].z;after_count[7]=cfg.after[1].w;
  after_count[8]=(count+63u)/64u;after_count[9]=1u;after_count[10]=1u;after_count[11]=0u;`}
}`,f=o.map((e,t)=>a(t,e));return[`check`,`restore_rows`,`restore_count`].map(t=>({code:d,entryPoint:t,label:`ulg-chain-history-${t}`,cacheKey:`ulg-chain-history-v2-${t}-${!!e}-${!!n}-${r}`,bindings:f}))}function ee({device:e,sourceRead:t=null,candidate:i=null,controlBuffer:a,allocate:o}){if(!i){if(t)throw TypeError(`Chain cannot discard retained product history`);return null}let s=i.productEventBuffer,c=y(i,e),l=t?.descriptor??null,u=t?.buffer??null,d=()=>{if(t?.validate(),!c||!v(c,{handle:i,device:e})||i.productEventBuffer!==s||[l,c].filter(Boolean).some(e=>e.rowStrideFloats!==32)||c.rowCapacity*128>s.size||l&&(l.rowCapacity*128>u.size||l.rowCapacity>c.rowCapacity))throw TypeError(`Canonical reaction history requires genuine bounded legacy count owners`)};d();let f=u===s,p=!!(l&&l.controlBuffer===c.controlBuffer&&l.controlOffsetBytes===c.controlOffsetBytes);if(p&&!f)throw TypeError(`History count cannot name different storage`);let m=Math.max(1,c.rowCapacity);if(Math.ceil(m/64)>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Reaction history exceeds admission dispatch capacity`);let h=[{buffer:s},{buffer:c.controlBuffer,offset:c.controlOffsetBytes,size:48},{buffer:a}],g=l&&!p?o(`ulg-chain-history-source-count`,48,140):null;l&&!p&&h.push({buffer:g}),u&&!f&&h.push({buffer:u});let _=o(`ulg-chain-history-identities`,64,72),b=e=>e?[e.expectedMagic,e.expectedVersion,e.expectedReadyStatus,0,e.rowCapacity,e.expectedRowStrideVec4,e.expectedGeneration,e.expectedSeal]:Array(8).fill(0);e.queue.writeBuffer(_,0,new Uint32Array([...b(l),...b(c)])),h.push({buffer:_});let x=A({hasBefore:!!l,hasSource:!!u,sameCount:p,sameData:f}),S=Object.fromEntries(x.map(t=>{let{entryPoint:i}=t,a=r(e,t),o=n(e,{label:`ulg-chain-history-${i}-bg`,layout:a.bindGroupLayout,entries:h.map((e,t)=>({binding:t,resource:e}))});return[i,(e,t)=>{let n=e.beginComputePass();n.setPipeline(a.pipeline),n.setBindGroup(0,o),n.dispatchWorkgroups(t),n.end()}]}));return Object.freeze({check(e){d(),g&&e.copyBufferToBuffer(l.controlBuffer,l.controlOffsetBytes,g,0,48),S.check(e,Math.ceil(m/64))},restore(e){d(),S.restore_rows(e,Math.ceil(m/64)),S.restore_count(e,1)}})}const j=`
${e(m)}
struct Params { step:vec4<u32>, mass:vec4<u32>, phase_mass:vec4<u32> };
@group(0) @binding(0) var<storage, read> upstream: array<u32>;
@group(0) @binding(1) var<storage, read> refresh: array<u32>;
@group(0) @binding(2) var<storage, read> thermal: array<u32>;
@group(0) @binding(3) var<storage, read> s: array<f32>;
@group(0) @binding(4) var<storage, read> t: array<f32>;
@group(0) @binding(5) var<storage, read> m: array<f32>;
@group(0) @binding(6) var<storage, read_write> control: array<atomic<u32>>;
@group(0) @binding(7) var<uniform> cfg: Params;
@group(0) @binding(8) var<storage, read> original_s: array<u32>;
@group(0) @binding(9) var<storage, read> original_energy: array<u32>;
@group(0) @binding(10) var<storage, read> mass:array<u32>;
@group(0) @binding(12) var<storage, read> phase:array<u32>;
fn mass_row(row:u32)->ExactMass {
  var value:ExactMass;
  for(var i=0u;i<EM_WORDS;i++) {
    value.words[i]=mass[cfg.mass.x+row*EM_WORDS+i];
  }
  return value;
}
@compute @workgroup_size(64) fn check(@builtin(global_invocation_id) id: vec3<u32>) {
  let row = id.x; let params = cfg.step;
  if (row == 0u) {
    atomicStore(&control[0], 0x53434331u);
    for (var i=3u; i<16u; i++) { atomicStore(&control[i], upstream[i]); }
    atomicStore(&control[16], params.y);
    if (upstream[0]!=0x53475031u || upstream[1]!=3u || upstream[2]!=0u || upstream[16]!=params.y) {
      atomicOr(&control[2], 1u);
    }
    if (refresh[0]!=0u) { atomicOr(&control[2], 2u); }
    if (thermal[params.z]!=0u) { atomicOr(&control[2], 4u); }
    // A rejected canonical header records skipped particle-steps instead of
    // an arithmetic error. Do not admit an interval that omitted pair laws.
    if (params.w!=0u && thermal[params.z+2u]!=original_energy[params.z+2u]) {
      atomicOr(&control[2], 4u);
    }
  }
    if (cfg.mass.z>0u && row==0u) {
      if (phase[0]!=0x50544631u || phase[1]!=1u || phase[2]!=0u
        || phase[3]!=cfg.mass.z || phase[6]!=0u) {atomicOr(&control[2],256u);}
    }
  if (row >= params.x) { return; }
  if (cfg.mass.w!=0u) {
    let projected=em_project_f32_bits(mass_row(row));
    if(projected.error!=0u || projected.bits!=bitcast<u32>(s[row*8u+3u])) {atomicOr(&control[2],512u);}
  } else if (bitcast<u32>(s[row*8u+3u])!=original_s[row*8u+3u]) { atomicOr(&control[2],128u); }
  for (var i=0u; i<8u; i++) { if (!(abs(s[row*8u+i])<=3.402823e38)) { atomicOr(&control[2],8u); } }
  for (var i=0u; i<12u; i++) { if (!(abs(t[row*12u+i])<=3.402823e38)) { atomicOr(&control[2],16u); } }
  for (var i=0u; i<32u; i++) { if (!(abs(m[row*32u+i])<=3.402823e38)) { atomicOr(&control[2],32u); } }
  if (s[row*8u+3u]>0.0 && (t[row*12u+10u]!=1.0 || t[row*12u+2u]<0.0)) { atomicOr(&control[2],64u); }
}
@compute @workgroup_size(1) fn finalize() {
  atomicStore(&control[1], select(5u,3u,atomicLoad(&control[2])==0u));
}`,M=[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`],te=`
${e(m)}
@group(0) @binding(0) var<storage,read> before:array<u32>;
@group(0) @binding(1) var<storage,read> after:array<u32>;
@group(0) @binding(2) var<storage,read_write> control:array<atomic<u32>>;
struct Params { step:vec4<u32>, mass:vec4<u32>, phase_mass:vec4<u32> };
@group(0) @binding(3) var<uniform> cfg:Params;
@compute @workgroup_size(64) fn check(@builtin(global_invocation_id) id:vec3<u32>) {
  if(id.x>=cfg.mass.z) {return;}
  var a:ExactMass;var b:ExactMass;
  for(var lane=0u;lane<4u;lane++) {
    let row=id.x+lane*cfg.mass.z;var x:ExactMass;var y:ExactMass;
    for(var w=0u;w<EM_WORDS;w++) {
      x.words[w]=before[cfg.mass.y+row*EM_WORDS+w];
      y.words[w]=after[cfg.phase_mass.x+row*EM_WORDS+w];
    }
    let aa=em_add(a,x);let bb=em_add(b,y);a=aa.value;b=bb.value;
    if((aa.error|bb.error)!=0u) {atomicOr(&control[2],512u);}
  }
  if(em_compare(a,b)!=0) {atomicOr(&control[2],512u);}
}`,N=`
@group(0) @binding(0) var<storage, read> source: array<u32>;
@group(0) @binding(1) var<storage, read_write> output: array<u32>;
@group(0) @binding(2) var<storage, read> control: array<u32>;
@compute @workgroup_size(64) fn restore(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x<arrayLength(&output) && control[2]!=0u) { output[id.x]=source[id.x]; }
}`,ne=N.replace(`@compute @workgroup_size(64)`,`@group(0) @binding(3) var<uniform> offsets:vec4<u32>;
@compute @workgroup_size(64)`).replace(`id.x<arrayLength(&output)`,`id.x<offsets.z`).replace(`output[id.x]=source[id.x]`,`output[offsets.y+id.x]=source[offsets.x+id.x]`);function re(e,t,n,r){return{code:e,entryPoint:t,cacheKey:`ulg-chain-closure-v6-refinement-${r}`,label:`ulg-chain-closure-${t}`,bindings:n.map((e,t)=>a(t,e))}}function P({device:e,capture:a,original:s,candidate:c,refreshValidationBuffer:u,thermalValidationBuffer:f=u,originalQuantities:v=null,candidateQuantities:y=null,originalEnergy:w=null,candidateEnergy:T=null,originalMassRead:E=null,candidateMassRead:D=null,phaseValidationBuffer:O=null,phaseLineageCount:A=0,phasePredecessorMassRead:P=E,phaseCandidateMassRead:F=D,refinementValidationBuffer:I=null,reactionValidationBuffer:L=null,sourceHistoryRead:R=null,candidateHistory:ie=null,parcelRecord:z=null,wallRecord:B=null,lineageRecord:V=null,sourceResidualHistory:ae=null,emittedResidualLedger:oe=null,residualSourceControlBuffer:H=null,clockOrigin:U,sourceClock:se=null}){a.validate();let W=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,G=[],K=(t,n,r)=>{let a=d(W?o(i(e,{bucketKey:t,label:t,size:n,usage:r}),e,{bucketKey:t,size:n,usage:r}):e.createBuffer({label:t,size:n,usage:r}),e);return G.push(a),a},q=null,J=null,Y=()=>{J?.destroy(),q?.destroy();for(let e of G.splice(0))t(e)};try{let t=K(`ulg-chain-closure-control`,128,140),i=ee({device:e,sourceRead:R,candidate:ie,controlBuffer:t,allocate:K});if(J=l({device:e,source:ae,emitted:oe,controlBuffer:t}),!U)throw TypeError(`Chain closure requires its original source clock`);q=_({device:e,source:se,...U,dt:a.dt,controlBuffer:t});let o=K(`ulg-chain-closure-params`,48,72),d=[`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`].map(e=>[s[e],c[e]]);if(V&&(x(V,e),d.push([V.beforeBuffer,V.buffer])),B){if(C(B,e),!T||B.particleCount!==a.particleCount)throw TypeError(`Finite wall closure requires its matching canonical carrier energy`);d.push([B.originalBuffer,B.buffer])}if(v||y){if(!v||!y)throw TypeError(`Chain closure lost exact quantities`);d.push([v.quantityBuffer,y.quantityBuffer])}if(z){if(!z.validationBuffer||!T||!D||z.carrierMassRead!==D||z.exactEnergy!==T||z.originalParcels.count!==z.parcels.count||z.parcels.count<1||z.parcels.device!==e)throw TypeError(`Chain parcel closure requires its complete captured successor`);for(let e of[`paramsBuffer`,`ledgerBuffer`,`sinkBuffer`]){if(z.originalParcels[e]===z.parcels[e])throw TypeError(`Chain parcel candidate aliases its accepted source`);d.push([z.originalParcels[e],z.parcels[e]])}}let W=0;if(w||T){if(v||y||!w||!T)throw TypeError(`Chain closure requires one complete exact energy representation`);for(let e of[w,T])if(e.rowCount!==a.particleCount||e.format?.wordCount!==h||e.format?.quantumExponent!==m.quantumExponent||e.energyBuffer?.size!==4*p(a.particleCount))throw TypeError(`Chain closure requires aligned canonical energy records`);W=2*a.particleCount*h,f=T.energyBuffer,d.push([w.energyBuffer,T.energyBuffer])}let G=!!(D&&D===E&&!O&&!L&&!I&&!z&&A===0),X=()=>{if(!D&&!E&&!O&&!L&&!I&&A===0)return;let t=O&&O.size>=64&&Number.isSafeInteger(A)&&A>0&&A*4===a.particleCount;if(!T||!t&&!L&&!G||L&&L.size<32||I&&(!t||I.size<32)||(O||A!==0)&&!t||!G&&D?.buffer===E?.buffer||![E,D,...t?[P,F]:[]].every(t=>g(t,{device:e,family:t?.family,expectedGeneration:t?.generation,rowCount:a.particleCount,format:T.format})))throw TypeError(`Chain reaction/phase closure requires genuine aligned successor mass and validation`)};X(),e.queue.writeBuffer(o,0,new Uint32Array([a.particleCount,a.levelCount,W,+!!T,D?.byteOffset/4||0,P?.byteOffset/4||0,A,+!!D,F?.byteOffset/4||0,z?.parcels?.count||0,0,0]));for(let[t,n]of d)if(!t||!n||t.size!==n.size||Math.ceil(n.size/256)>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Chain closure requires aligned bounded output families`);let Z=[a.controlBuffer,u,f,c.stateBuffer,c.thermoBuffer,c.mechanicsBuffer,t,o,s.stateBuffer,w?.energyBuffer??u,D?.buffer??u,P?.buffer??u,O??u],Q=(t,i,a,o,s)=>{let c=r(e,re(t,i,a,s)),l=n(e,{label:`ulg-chain-closure-${i}-bg`,layout:c.bindGroupLayout,entries:o.map((e,t)=>({binding:t,resource:{buffer:e}}))});return(e,t)=>{let n=e.beginComputePass();n.setPipeline(c.pipeline),n.setBindGroup(0,l),n.dispatchWorkgroups(t),n.end()}},ce=Q(j,`check`,M,Z,`check`),le=Q(j,`finalize`,M,Z,`finalize`),ue=A?Q(te,`check`,[`read-only-storage`,`read-only-storage`,`storage`,`uniform`],[P.buffer,F.buffer,t,o],`phase-mass`):null,de=I?Q(`
@group(0) @binding(0) var<storage,read> evidence:array<u32>;
@group(0) @binding(1) var<storage,read_write> control:array<atomic<u32>>;
@compute @workgroup_size(1) fn check() {
  for(var w=0u;w<8u;w++) {atomicStore(&control[23u+w],evidence[w]);}
  if(evidence[0]!=0u || evidence[5]!=0u) {atomicOr(&control[2],8192u);}
}`,`check`,[`read-only-storage`,`storage`],[I,t],`refinement`):null,fe=z?Q(`
struct Params { step:vec4<u32>, mass:vec4<u32>, phase_mass:vec4<u32> };
@group(0) @binding(0) var<storage,read> evidence:array<u32>;
@group(0) @binding(1) var<storage,read_write> control:array<atomic<u32>>;
@group(0) @binding(2) var<uniform> cfg:Params;
@compute @workgroup_size(1) fn check() {
  atomicStore(&control[31],evidence[2]);
  if(evidence[0]!=0x50435231u || evidence[1]!=1u || evidence[2]!=0u
    || evidence[3]!=cfg.phase_mass.y || evidence[7]!=1u) {atomicOr(&control[2],16384u);}
}`,`check`,[`read-only-storage`,`storage`,`uniform`],[z.validationBuffer,t,o],`parcels-v1`):null,pe=B?Q(S(),`check`,[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`],[B.originalBuffer,B.buffer,B.deltaBuffer,B.validationBuffer,t],`finite-walls-v1`):null,me=V?Q(b(),`check`,[`read-only-storage`,`read-only-storage`,`storage`],[V.beforeBuffer,V.buffer,t],`reaction-lineage-v1`):null,he=w&&T&&E&&D?k({device:e,allocate:K,controlBuffer:t,originalMassRead:E,candidateMassRead:D,originalEnergy:w,candidateEnergy:T,reactionValidationBuffer:L,residualHistory:J?.record??null,originalParcels:z?.originalParcels,candidateParcels:z?.parcels}):null,$=d.filter(([e,t])=>e!==t).map(([e,n])=>({words:n.size/4,run:Q(N,`restore`,[`read-only-storage`,`storage`,`read-only-storage`],[e,n,t],`restore`)}));if(D&&!G){let n=K(`ulg-chain-closure-mass-restore`,16,72);if(e.queue.writeBuffer(n,0,new Uint32Array([E.byteOffset/4,D.byteOffset/4,D.byteLength/4,0])),Math.ceil(D.byteLength/256)>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Chain phase mass restoration exceeds dispatch capacity`);$.push({words:D.byteLength/4,run:Q(ne,`restore`,[`read-only-storage`,`storage`,`read-only-storage`,`uniform`],[E.buffer,D.buffer,t,n],`restore-mass`)})}let ge=H?Q(`
@group(0) @binding(0) var<storage,read> source:array<u32>;
@group(0) @binding(1) var<storage,read_write> control:array<atomic<u32>>;
@compute @workgroup_size(1) fn check(){
 if(source[0]!=0x524d5331u || source[1]!=1u || source[2]!=0u){atomicOr(&control[2],4194304u);}
}`,`check`,[`read-only-storage`,`storage`],[H,t],`residual-source`):null;return{controlBuffer:t,clock:q.clock,transferClock:q.transfer,destroy:Y,residualHistory:J?.record??null,transferResidualHistory:J?.transfer??null,encode(n){a.validate(),X(),n.clearBuffer(t),J?.encode(n),ce(n,Math.ceil(a.particleCount/64)),ge?.(n,1),ue?.(n,Math.ceil(A/64)),de?.(n,1),fe?.(n,1),pe?.(n,6),V&&(x(V,e),me(n,Math.ceil(V.capacity/64))),he?.(n),i?.check(n),J?.check(n),J?.requireEmptyForMechanics(n),q.check(n);for(let e of $)e.run(n,Math.ceil(e.words/64));i?.restore(n),J?.restore(n),le(n,1),q.advance(n)}}}catch(e){throw Y(),e}}export{P as prepareSchroederSpatialChainClosure,k as t};
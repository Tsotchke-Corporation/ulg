import{M as e,_ as t,c as n,g as r,j as i,m as a}from"./webgpuComputeLayout-40Q0HyHX.js";import{n as o}from"./sphReactionResidualHistoryGpu-CEQfymIK.js";import{i as s}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{t as c}from"./sphExactMassWgsl-DwXztSAS.js";import{n as l,o as u,r as d}from"./sphExactThermalEnergyWgsl-D9THwTp5.js";import{h as f}from"./sphExactMassInventoryGpu-CetB6Dz8.js";import{r as p}from"./sphResidentClockGpu-D8zg31b-.js";import{f as m,o as h}from"./sphResidentProductHistoryGpu-Dp6rUrwU.js";import{n as g,r as _}from"./sphReactionLineageGpu-CxfuVoXN.js";import{i as v,r as y}from"./sphExactFiniteWallGpu-D20E5giC.js";import{n as b}from"./schroederSpatialChainMassConservationGpu-DJ-0O2Es.js";function x({hasBefore:e,hasSource:t=e,sameCount:n,sameData:r}){let i=[],o=[],s=(e,t,n=`array<u32>`)=>{i.push(`@group(0) @binding(${o.length}) var<${t===`uniform`?`uniform`:`storage,${t===`storage`?`read_write`:`read`}`}> ${e}:${n};`),o.push(t)};s(`history`,`storage`),s(`after_count`,`storage`),s(`control`,`storage`,`array<atomic<u32>>`),e&&!n&&s(`before_count`,`read-only-storage`),t&&!r&&s(`source`,`read-only-storage`),s(`cfg`,`uniform`,`Expected`);let c=n?`after_count`:`before_count`,l=r?`history`:`source`,u=(e,t)=>`${e}[0]==cfg.${t}[0].x && ${e}[1]==cfg.${t}[0].y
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
}`,f=o.map((e,t)=>a(t,e));return[`check`,`restore_rows`,`restore_count`].map(t=>({code:d,entryPoint:t,label:`ulg-chain-history-${t}`,cacheKey:`ulg-chain-history-v2-${t}-${!!e}-${!!n}-${r}`,bindings:f}))}function S(){return[...x({hasBefore:!1,hasSource:!1,sameCount:!1,sameData:!1}),...x({hasBefore:!0,hasSource:!0,sameCount:!1,sameData:!1}),...x({hasBefore:!0,hasSource:!0,sameCount:!1,sameData:!0}),...x({hasBefore:!0,hasSource:!0,sameCount:!0,sameData:!0})]}function C({device:e,sourceRead:n=null,candidate:i=null,controlBuffer:a,allocate:o}){if(!i){if(n)throw TypeError(`Chain cannot discard retained product history`);return null}let s=i.productEventBuffer,c=h(i,e),l=n?.descriptor??null,u=n?.buffer??null,d=()=>{if(n?.validate(),!c||!m(c,{handle:i,device:e})||i.productEventBuffer!==s||[l,c].filter(Boolean).some(e=>e.rowStrideFloats!==32)||c.rowCapacity*128>s.size||l&&(l.rowCapacity*128>u.size||l.rowCapacity>c.rowCapacity))throw TypeError(`Canonical reaction history requires genuine bounded legacy count owners`)};d();let f=u===s,p=!!(l&&l.controlBuffer===c.controlBuffer&&l.controlOffsetBytes===c.controlOffsetBytes);if(p&&!f)throw TypeError(`History count cannot name different storage`);let g=Math.max(1,c.rowCapacity);if(Math.ceil(g/64)>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Reaction history exceeds admission dispatch capacity`);let _=[{buffer:s},{buffer:c.controlBuffer,offset:c.controlOffsetBytes,size:48},{buffer:a}],v=l&&!p?o(`ulg-chain-history-source-count`,48,140):null;l&&!p&&_.push({buffer:v}),u&&!f&&_.push({buffer:u});let y=o(`ulg-chain-history-identities`,64,72),b=e=>e?[e.expectedMagic,e.expectedVersion,e.expectedReadyStatus,0,e.rowCapacity,e.expectedRowStrideVec4,e.expectedGeneration,e.expectedSeal]:Array(8).fill(0);e.queue.writeBuffer(y,0,new Uint32Array([...b(l),...b(c)])),_.push({buffer:y});let S=x({hasBefore:!!l,hasSource:!!u,sameCount:p,sameData:f}),C=Object.fromEntries(S.map(n=>{let{entryPoint:i}=n,a=t(e,n),o=r(e,{label:`ulg-chain-history-${i}-bg`,layout:a.bindGroupLayout,entries:_.map((e,t)=>({binding:t,resource:e}))});return[i,(e,t)=>{let n=e.beginComputePass();n.setPipeline(a.pipeline),n.setBindGroup(0,o),n.dispatchWorkgroups(t),n.end()}]}));return Object.freeze({check(e){d(),v&&e.copyBufferToBuffer(l.controlBuffer,l.controlOffsetBytes,v,0,48),C.check(e,Math.ceil(g/64))},restore(e){d(),C.restore_rows(e,Math.ceil(g/64)),C.restore_count(e,1)}})}var w=`
${c(l)}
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
}`,T=[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`],ee=`
${c(l)}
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
}`,te=`
@group(0) @binding(0) var<storage,read> evidence:array<u32>;
@group(0) @binding(1) var<storage,read_write> control:array<atomic<u32>>;
@compute @workgroup_size(1) fn check() {
  for(var w=0u;w<8u;w++) {atomicStore(&control[23u+w],evidence[w]);}
  if(evidence[0]!=0u || evidence[5]!=0u) {atomicOr(&control[2],8192u);}
}`,E=`
@group(0) @binding(0) var<storage, read> source: array<u32>;
@group(0) @binding(1) var<storage, read_write> output: array<u32>;
@group(0) @binding(2) var<storage, read> control: array<u32>;
@compute @workgroup_size(64) fn restore(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x<arrayLength(&output) && control[2]!=0u) { output[id.x]=source[id.x]; }
}`,D=E.replace(`@compute @workgroup_size(64)`,`@group(0) @binding(3) var<uniform> offsets:vec4<u32>;
@compute @workgroup_size(64)`).replace(`id.x<arrayLength(&output)`,`id.x<offsets.z`).replace(`output[id.x]=source[id.x]`,`output[offsets.y+id.x]=source[offsets.x+id.x]`),O=`
struct Params { step:vec4<u32>, mass:vec4<u32>, phase_mass:vec4<u32> };
@group(0) @binding(0) var<storage,read> evidence:array<u32>;
@group(0) @binding(1) var<storage,read_write> control:array<atomic<u32>>;
@group(0) @binding(2) var<uniform> cfg:Params;
@compute @workgroup_size(1) fn check() {
  atomicStore(&control[31],evidence[2]);
  if(evidence[0]!=0x50435231u || evidence[1]!=1u || evidence[2]!=0u
    || evidence[3]!=cfg.phase_mass.y || evidence[7]!=1u) {atomicOr(&control[2],16384u);}
}`,k=`
@group(0) @binding(0) var<storage,read> source:array<u32>;
@group(0) @binding(1) var<storage,read_write> control:array<atomic<u32>>;
@compute @workgroup_size(1) fn check(){
 if(source[0]!=0x524d5331u || source[1]!=1u || source[2]!=0u){atomicOr(&control[2],4194304u);}
}`;function A(e,t,n,r){return{code:e,entryPoint:t,cacheKey:`ulg-chain-closure-v6-refinement-${r}`,label:`ulg-chain-closure-${t}`,bindings:n.map((e,t)=>a(t,e))}}function j(){return[A(w,`check`,T,`check`),A(w,`finalize`,T,`finalize`),A(ee,`check`,[`read-only-storage`,`read-only-storage`,`storage`,`uniform`],`phase-mass`),A(te,`check`,[`read-only-storage`,`storage`],`refinement`),A(O,`check`,[`read-only-storage`,`storage`,`uniform`],`parcels-v1`),A(y(),`check`,[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`],`finite-walls-v1`),A(g(),`check`,[`read-only-storage`,`read-only-storage`,`storage`],`reaction-lineage-v1`),A(E,`restore`,[`read-only-storage`,`storage`,`read-only-storage`],`restore`),A(D,`restore`,[`read-only-storage`,`storage`,`read-only-storage`,`uniform`],`restore-mass`),A(k,`check`,[`read-only-storage`,`storage`],`residual-source`)]}function M({device:a,capture:c,original:m,candidate:h,refreshValidationBuffer:x,thermalValidationBuffer:S=x,originalQuantities:j=null,candidateQuantities:M=null,originalEnergy:N=null,candidateEnergy:P=null,originalMassRead:F=null,candidateMassRead:I=null,phaseValidationBuffer:L=null,phaseLineageCount:R=0,phasePredecessorMassRead:z=F,phaseCandidateMassRead:B=I,refinementValidationBuffer:V=null,reactionValidationBuffer:H=null,sourceHistoryRead:ne=null,candidateHistory:re=null,parcelRecord:U=null,wallRecord:W=null,lineageRecord:G=null,sourceResidualHistory:ie=null,emittedResidualLedger:ae=null,residualSourceControlBuffer:K=null,clockOrigin:q,sourceClock:oe=null}){c.validate();let J=typeof globalThis.GPUDevice==`function`&&a instanceof globalThis.GPUDevice,Y=[],X=(e,t,r)=>{let o=s(J?i(n(a,{bucketKey:e,label:e,size:t,usage:r}),a,{bucketKey:e,size:t,usage:r}):a.createBuffer({label:e,size:t,usage:r}),a);return Y.push(o),o},Z=null,Q=null,se=()=>{Q?.destroy(),Z?.destroy();for(let t of Y.splice(0))e(t)};try{let e=X(`ulg-chain-closure-control`,128,140),n=C({device:a,sourceRead:ne,candidate:re,controlBuffer:e,allocate:X});if(Q=o({device:a,source:ie,emitted:ae,controlBuffer:e}),!q)throw TypeError(`Chain closure requires its original source clock`);Z=p({device:a,source:oe,...q,dt:c.dt,controlBuffer:e});let i=X(`ulg-chain-closure-params`,48,72),s=[`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`].map(e=>[m[e],h[e]]);if(G&&(_(G,a),s.push([G.beforeBuffer,G.buffer])),W){if(v(W,a),!P||W.particleCount!==c.particleCount)throw TypeError(`Finite wall closure requires its matching canonical carrier energy`);s.push([W.originalBuffer,W.buffer])}if(j||M){if(!j||!M)throw TypeError(`Chain closure lost exact quantities`);s.push([j.quantityBuffer,M.quantityBuffer])}if(U){if(!U.validationBuffer||!P||!I||U.carrierMassRead!==I||U.exactEnergy!==P||U.originalParcels.count!==U.parcels.count||U.parcels.count<1||U.parcels.device!==a)throw TypeError(`Chain parcel closure requires its complete captured successor`);for(let e of[`paramsBuffer`,`ledgerBuffer`,`sinkBuffer`]){if(U.originalParcels[e]===U.parcels[e])throw TypeError(`Chain parcel candidate aliases its accepted source`);s.push([U.originalParcels[e],U.parcels[e]])}}let J=0;if(N||P){if(j||M||!N||!P)throw TypeError(`Chain closure requires one complete exact energy representation`);for(let e of[N,P])if(e.rowCount!==c.particleCount||e.format?.wordCount!==d||e.format?.quantumExponent!==l.quantumExponent||e.energyBuffer?.size!==4*u(c.particleCount))throw TypeError(`Chain closure requires aligned canonical energy records`);J=2*c.particleCount*d,S=P.energyBuffer,s.push([N.energyBuffer,P.energyBuffer])}let Y=!!(I&&I===F&&!L&&!H&&!V&&!U&&R===0),ce=()=>{if(!I&&!F&&!L&&!H&&!V&&R===0)return;let e=L&&L.size>=64&&Number.isSafeInteger(R)&&R>0&&R*4===c.particleCount;if(!P||!e&&!H&&!Y||H&&H.size<32||V&&(!e||V.size<32)||(L||R!==0)&&!e||!Y&&I?.buffer===F?.buffer||![F,I,...e?[z,B]:[]].every(e=>f(e,{device:a,family:e?.family,expectedGeneration:e?.generation,rowCount:c.particleCount,format:P.format})))throw TypeError(`Chain reaction/phase closure requires genuine aligned successor mass and validation`)};ce(),a.queue.writeBuffer(i,0,new Uint32Array([c.particleCount,c.levelCount,J,+!!P,I?.byteOffset/4||0,z?.byteOffset/4||0,R,+!!I,B?.byteOffset/4||0,U?.parcels?.count||0,0,0]));for(let[e,t]of s)if(!e||!t||e.size!==t.size||Math.ceil(t.size/256)>a.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Chain closure requires aligned bounded output families`);let le=[c.controlBuffer,x,S,h.stateBuffer,h.thermoBuffer,h.mechanicsBuffer,e,i,m.stateBuffer,N?.energyBuffer??x,I?.buffer??x,z?.buffer??x,L??x],$=(e,n,i,o,s)=>{let c=t(a,A(e,n,i,s)),l=r(a,{label:`ulg-chain-closure-${n}-bg`,layout:c.bindGroupLayout,entries:o.map((e,t)=>({binding:t,resource:{buffer:e}}))});return(e,t)=>{let n=e.beginComputePass();n.setPipeline(c.pipeline),n.setBindGroup(0,l),n.dispatchWorkgroups(t),n.end()}},ue=$(w,`check`,T,le,`check`),de=$(w,`finalize`,T,le,`finalize`),fe=R?$(ee,`check`,[`read-only-storage`,`read-only-storage`,`storage`,`uniform`],[z.buffer,B.buffer,e,i],`phase-mass`):null,pe=V?$(te,`check`,[`read-only-storage`,`storage`],[V,e],`refinement`):null,me=U?$(O,`check`,[`read-only-storage`,`storage`,`uniform`],[U.validationBuffer,e,i],`parcels-v1`):null,he=W?$(y(),`check`,[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`],[W.originalBuffer,W.buffer,W.deltaBuffer,W.validationBuffer,e],`finite-walls-v1`):null,ge=G?$(g(),`check`,[`read-only-storage`,`read-only-storage`,`storage`],[G.beforeBuffer,G.buffer,e],`reaction-lineage-v1`):null,_e=N&&P&&F&&I?b({device:a,allocate:X,controlBuffer:e,originalMassRead:F,candidateMassRead:I,originalEnergy:N,candidateEnergy:P,reactionValidationBuffer:H,residualHistory:Q?.record??null,originalParcels:U?.originalParcels,candidateParcels:U?.parcels}):null,ve=s.filter(([e,t])=>e!==t).map(([t,n])=>({words:n.size/4,run:$(E,`restore`,[`read-only-storage`,`storage`,`read-only-storage`],[t,n,e],`restore`)}));if(I&&!Y){let t=X(`ulg-chain-closure-mass-restore`,16,72);if(a.queue.writeBuffer(t,0,new Uint32Array([F.byteOffset/4,I.byteOffset/4,I.byteLength/4,0])),Math.ceil(I.byteLength/256)>a.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Chain phase mass restoration exceeds dispatch capacity`);ve.push({words:I.byteLength/4,run:$(D,`restore`,[`read-only-storage`,`storage`,`read-only-storage`,`uniform`],[F.buffer,I.buffer,e,t],`restore-mass`)})}let ye=K?$(k,`check`,[`read-only-storage`,`storage`],[K,e],`residual-source`):null;return{controlBuffer:e,clock:Z.clock,transferClock:Z.transfer,destroy:se,residualHistory:Q?.record??null,transferResidualHistory:Q?.transfer??null,encode(t){c.validate(),ce(),t.clearBuffer(e),Q?.encode(t),ue(t,Math.ceil(c.particleCount/64)),ye?.(t,1),fe?.(t,Math.ceil(R/64)),pe?.(t,1),me?.(t,1),he?.(t,6),G&&(_(G,a),ge(t,Math.ceil(G.capacity/64))),_e?.(t),n?.check(t),Q?.check(t),Q?.requireEmptyForMechanics(t),Z.check(t);for(let e of ve)e.run(t,Math.ceil(e.words/64));n?.restore(t),Q?.restore(t),de(t,1),Z.advance(t)}}}catch(e){throw se(),e}}export{M as n,S as r,j as t};
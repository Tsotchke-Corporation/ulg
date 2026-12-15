import{n as e}from"./chunk-QTnfLwEv.js";import{i as t,o as n}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{C as r,O as i,b as a,c as o,d as s,m as c,n as l,u,w as d}from"./webgpuComputeLayout-DJ1yNp0p.js";import{a as f,c as p,t as m}from"./sphExactMassWgsl-quqzAZyn.js";const h=Object.freeze({LAYOUT:64,ENDPOINT:128,ALIAS:256,COMPLETION:512,STORED_STATE:1024,NONZERO_DROP:2048});function g(e,{partition:t=!1,allocation:n=!1}={}){if(n&&!t)throw TypeError(`Exact allocation requires the remapped source domain`);let r=h;return m(e)+`
const EM_EDGE_WORDS: u32 = ${n?`3u * EM_WORDS + 2u`:`EM_WORDS + 2u`};
${t?`struct PartitionParams {
  x: u32, y: u32, z: u32, w: u32,
  sourceRows: u32, sourceCount: u32, reserved: vec2<u32>
}
@group(0) @binding(0) var<uniform> params: PartitionParams;`:`@group(0) @binding(0) var<uniform> params: vec4<u32>;`}
@group(0) @binding(1) var<storage, read> source: array<u32>;
@group(0) @binding(2) var<storage, read> edges: array<u32>;
@group(0) @binding(3) var<storage, read_write> candidate: array<u32>;
@group(0) @binding(4) var<storage, read_write> control: array<atomic<u32>>;
${t?`@group(0) @binding(5) var<storage, read> destinations: array<u32>;`:``}

fn em_layout() -> bool {
  ${t?`return arrayLength(&control) == 16u && params.x > 0u
    && params.sourceRows > 0u && params.sourceCount > 0u
    && params.sourceRows <= arrayLength(&source) / EM_WORDS
    && arrayLength(&source) == params.sourceRows * EM_WORDS
    && arrayLength(&destinations) == params.sourceRows
    && params.x <= arrayLength(&candidate) / EM_WORDS
    && arrayLength(&candidate) == params.x * EM_WORDS
    && params.y <= arrayLength(&edges) / EM_EDGE_WORDS
    && arrayLength(&edges) == select(params.y * EM_EDGE_WORDS, 1u, params.y == 0u)
    && all(params.reserved == vec2<u32>(${+!!n}u, 0u));`:`
  return arrayLength(&control) == 16u && params.x > 0u && params.y > 0u
    && params.x <= arrayLength(&source) / EM_WORDS
    && arrayLength(&source) == params.x * EM_WORDS
    && arrayLength(&candidate) == arrayLength(&source)
    && params.y <= arrayLength(&edges) / EM_EDGE_WORDS
    && arrayLength(&edges) == params.y * EM_EDGE_WORDS;`}
}
fn em_source_row(row: u32) -> ExactMass {
  var value: ExactMass;
  for (var i = 0u; i < EM_WORDS; i++) { value.words[i] = source[row * EM_WORDS + i]; }
  return value;
}
fn em_initial_row(row: u32) -> ExactMassResult {
  ${t?`var value: ExactMass;
  var errors = 0u;
  for (var sourceRow = 0u; sourceRow < params.sourceRows; sourceRow++) {
    let destination = destinations[sourceRow];
    let sourceValue = em_source_row(sourceRow);
    if (destination == 0xffffffffu) {
      var nonzero = 0u;
      for (var i = 0u; i < EM_WORDS; i++) { nonzero |= sourceValue.words[i]; }
      if (nonzero != 0u) { errors |= ${r.NONZERO_DROP}u; }
    } else if (destination >= params.x) {
      errors |= ${r.ENDPOINT}u;
    } else if (destination == row) {
      let sum = em_add(value, sourceValue); value = sum.value; errors |= sum.error;
    }
  }
  return ExactMassResult(value, errors);`:`return ExactMassResult(em_source_row(row), 0u);`}
}
fn em_expected_row(row: u32) -> ExactMassResult {
  let initial = em_initial_row(row);
  let original = initial.value;
  var outgoing: ExactMass; var incoming: ExactMass;
  var errors = initial.error;
  for (var edge = 0u; edge < params.y; edge++) {
    let base = edge * EM_EDGE_WORDS;
    let donor = edges[base]; let receiver = edges[base + 1u];
    if (donor >= params.x || receiver >= params.x) { errors |= ${r.ENDPOINT}u; continue; }
    if (donor == receiver) { errors |= ${r.ALIAS}u; continue; }
    if (donor != row && receiver != row) { continue; }
    var packet: ExactMass;
    ${n?`var lower: ExactMass; var upper: ExactMass; var denominator: ExactMass;
    for (var i = 0u; i < EM_WORDS; i++) {
      lower.words[i] = edges[base + 2u + i];
      upper.words[i] = edges[base + 2u + EM_WORDS + i];
      denominator.words[i] = edges[base + 2u + 2u * EM_WORDS + i];
    }
    let available = em_initial_row(donor);
    let selected = em_partition_share(available.value, lower, upper, denominator);
    errors |= available.error | selected.error;
    packet = selected.value;`:`
    for (var i = 0u; i < EM_WORDS; i++) { packet.words[i] = edges[base + 2u + i]; }
    `}
    if (donor == row) {
      let sum = em_add(outgoing, packet); outgoing = sum.value; errors |= sum.error;
    } else {
      let sum = em_add(incoming, packet); incoming = sum.value; errors |= sum.error;
    }
  }
  let debit = em_subtract(original, outgoing);
  let credit = em_add(debit.value, incoming);
  errors |= debit.error | credit.error;
  if (errors != 0u) { return ExactMassResult(original, errors); }
  return ExactMassResult(credit.value, 0u);
}
@compute @workgroup_size(64)
fn exact_mass_gather(@builtin(global_invocation_id) id: vec3<u32>) {
  if (arrayLength(&control) != 16u) { return; }
  if (!em_layout()) { atomicOr(&control[3], ${r.LAYOUT}u); return; }
  if (id.x >= params.x) { return; }
  let expected = em_expected_row(id.x);
  atomicOr(&control[3], expected.error);
  for (var i = 0u; i < EM_WORDS; i++) { candidate[id.x * EM_WORDS + i] = expected.value.words[i]; }
}
@compute @workgroup_size(64)
fn exact_mass_validate(@builtin(global_invocation_id) id: vec3<u32>) {
  if (arrayLength(&control) != 16u) { return; }
  if (!em_layout()) { atomicOr(&control[3], ${r.LAYOUT}u); return; }
  if (id.x >= params.x) { return; }
  let expected = em_expected_row(id.x);
  var errors = expected.error;
  for (var i = 0u; i < EM_WORDS; i++) {
    if (candidate[id.x * EM_WORDS + i] != expected.value.words[i]) { errors |= ${r.STORED_STATE}u; }
  }
  atomicOr(&control[3], errors);
  atomicAdd(&control[6], 1u);
}
@compute @workgroup_size(1)
fn exact_mass_finalize() {
  if (arrayLength(&control) != 16u) { return; }
  if (!em_layout()) { atomicOr(&control[3], ${r.LAYOUT}u); }
  if (atomicLoad(&control[6]) != params.x) { atomicOr(&control[3], ${r.COMPLETION}u); }
  atomicStore(&control[0], 1162695729u);
  atomicStore(&control[1], ${n?3:t?2:1}u);
  atomicStore(&control[2], select(2u, 1u, atomicLoad(&control[3]) == 0u));
  atomicStore(&control[4], params.x); atomicStore(&control[5], params.y);
  atomicStore(&control[7], params.w); atomicStore(&control[8], params.z);
  ${t?`atomicStore(&control[9], params.sourceRows); atomicStore(&control[10], params.sourceCount);`:``}
}
`}var _=e({acquireSphExactMassRead:()=>L,createSphExactMassInventoryFromPhaseTransferWebGpu:()=>I,createSphExactMassInventoryFromReactionPlacementWebGpu:()=>M,createSphExactMassInventoryFromResidualMechanicsWebGpu:()=>N,createSphExactMassInventoryFromVaporExchangeWebGpu:()=>P,createSphExactMassInventoryWebGpu:()=>j,createSphExactMassLedgerSuccessorWebGpu:()=>F,forkSphExactMassRead:()=>V,releaseSphExactMassInventory:()=>W,releaseSphExactMassRead:()=>U,runSphExactMassAllocationCandidateWebGpu:()=>q,runSphExactMassPartitionCandidateWebGpu:()=>K,runSphExactMassTransferCandidateWebGpu:()=>G,sliceSphExactMassRead:()=>H,validateSphExactMassRead:()=>B});const v=new WeakMap,y=new WeakMap,b=new WeakMap;let x=1;function S(e,t,n=!1){if(!Number.isSafeInteger(e)||Object.is(e,-0)||e<+!!n||e>4294967295)throw RangeError(`${t} must be an exact ${n?`positive `:``}u32`);return e}function C(e){if(!e?.createBuffer||!e?.createCommandEncoder||!e?.queue?.writeBuffer||!e?.queue?.submit||!e?.queue?.onSubmittedWorkDone||!e?.lost?.then)throw TypeError(`Exact inventory requires a WebGPU device with queue retirement`);let t=b.get(e);if(t||(t={lost:!1,records:new Set,lossListeners:new Set},e.lost.then(()=>{t.lost=!0;for(let e of[...t.records])e.closed=!0,E(e);for(let e of[...t.lossListeners])e();t.lossListeners.clear()},()=>{}),b.set(e,t)),t.lost)throw Error(`Exact inventory device is lost`);return t}function w(e,t){let n=e.deviceState;return n.lost?Promise.resolve(!1):new Promise((e,r)=>{let i=!1,a=(t,a=!1)=>{i||(i=!0,n.lossListeners.delete(o),a?r(t):e(t))},o=()=>a(!1);n.lossListeners.add(o),t&&Promise.resolve(t).then(e=>a(e),e=>a(e,!0))})}function T(e,n,i,a,o=140,s=!1){let c=Math.min(e.limits?.maxBufferSize??268435456,o&128?e.limits?.maxStorageBufferBindingSize??134217728:1/0);if(!Number.isSafeInteger(a)||a<=0||a%4||a>c)throw RangeError(`${i} exceeds exact-mass buffer limits`);let u=s&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?r(l(e,{bucketKey:i,label:i,size:a,usage:o}),e,{bucketKey:i,size:a,usage:o}):e.createBuffer({label:i,size:a,usage:o});return n.add(u),t(u,e),u}function E(e){if(e.destroyed)return;e.destroyed=!0;let t=!e.deviceState.lost&&!e.quarantined;for(let n of e.resources){try{n.mapState===`mapped`&&n.unmap()}catch{}try{d(n,{allowPool:t})}catch{}}e.resources.clear(),e.deviceState.records.delete(e)}async function D(e){if(e.deviceState.lost)return!1;try{let t=e.device.queue.onSubmittedWorkDone();if(!t||typeof t.then!=`function`)throw Error(`Missing queue fence`);return await w(e,Promise.resolve(t).then(()=>!0,()=>(e.quarantined=!0,w(e))))}catch{return e.quarantined=!0,w(e)}}function O(e,t,n,r){let i=C(e),a={device:e,deviceState:i,format:t,rowCount:n,generation:r,buffer:null,resources:new Set,borrows:0,closed:!1,destroyed:!1,quarantined:!1,releasePromise:null};return i.records.add(a),a}function k(e,t){if(!Number.isSafeInteger(x))throw RangeError(`Exact-mass family identity exhausted`);let n=Object.freeze({schema:`peercompute.ulg.exact-mass-family.v1`,familyId:x++,format:e.format,rowCount:e.rowCount,generation:e.generation,provenance:t,scope:`mass-inventory-only`,physicalPublicationAdmitted:!1});return e.family=n,v.set(n,e),n}async function A(e){return!e.closed||e.borrows||e.releasePromise||(e.releasePromise=c(e.device,()=>{E(e)},{onQueueFenceRejected(){e.quarantined=!0}}).then(()=>!0,()=>(e.quarantined=!0,w(e).then(()=>(E(e),!0))))),e.releasePromise}function j({device:e,format:t,massesKg:n,massWords:r,provenance:i}={}){p(t);let a=i&&Object.getOwnPropertyDescriptor(i,`kind`),o=i&&Object.getOwnPropertyDescriptor(i,`reference`),s=r instanceof Uint32Array&&r.buffer instanceof ArrayBuffer&&r.length>0&&r.length%t.wordCount===0;if((r===void 0?!Array.isArray(n)||!n.length:!s||n!==void 0)||a?.value!==`initial-conditions`||typeof o?.value!=`string`||!o.value.trim())throw TypeError(`Explicit mass rows and initial-condition provenance required`);let c=S(s?r.length/t.wordCount:n.length,`inventory row count`,!0),l=s?r.slice():new Uint32Array(c*t.wordCount);for(let e=0;!s&&e<c;e++){let r=Object.getOwnPropertyDescriptor(n,String(e));if(!r||!Object.hasOwn(r,`value`))throw TypeError(`Each initial mass row must be explicit own data`);l.set(f(r.value,t),e*t.wordCount)}let u=Object.freeze({kind:`initial-conditions`,reference:o.value.trim()}),d=O(e,t,c,0);try{return d.buffer=T(e,d.resources,`ulg-exact-mass-initial`,l.byteLength),e.queue.writeBuffer(d.buffer,0,l),k(d,u)}catch(e){throw d.closed=!0,A(d),e}}async function M({device:e,placementRead:t}={}){let{resolveSchroederSpatialReactionPlacementDestinationRead:r,releaseSchroederSpatialReactionPlacementDestinationRead:a}=await import(`./schroederSpatialReactionPlacementEpochGpu-NFK2otR5.js`).then(e=>e.v),o=r(t,{device:e}),{format:s,quantityLayout:c,massBuffer:l,massByteLength:u,sourceInventoryGeneration:d}=o;p(s);let f=S(c?.rowCount,`placement inventory row count`,!0),m=S(S(d,`source inventory generation`)+1,`successor inventory generation`,!0);if(c.currentRowOffset!==0||c.eventRowOffset!==o.particleCount||f!==o.particleCount+o.residualLayout?.eventCapacity||u!==f*s.wordCount*4||n(l)!==e||l.size<u||(l.usage&4)!=4)throw TypeError(`Reaction inventory requires the complete original terminal mass plane`);let h=O(e,s,f,m);try{h.buffer=T(e,h.resources,`ulg-exact-mass-reaction-successor`,u);let n=e.createCommandEncoder({label:`ulg-exact-mass-reaction-successor`});n.copyBufferToBuffer(l,0,h.buffer,0,u);let s=n.finish();r(t,{device:e});let c=k(h,Object.freeze({kind:`reaction-placement`,sourceGeneration:d,carrierRowCount:o.particleCount,residualRowOffset:o.particleCount,residualRowCount:o.residualLayout.eventCapacity}));return a(t,{queueOrderedFinalConsumer:i(e,[s],{finalConsumerOwner:c,producerClaims:[t.queueOrderedCleanupClaim]})}),c}catch(e){throw h.closed=!0,A(h),e}}async function N({device:e,sourceRead:t}={}){let{resolveSchroederResidualMechanicsSourceRead:n}=await import(`./schroederResidualMechanicsSourceGpu-XO9b72A4.js`),{SPH_REACTION_RESIDUAL_HISTORY_LAYOUT:r}=await import(`./sphReactionResidualHistoryGpu-JPRnilRb.js`).then(e=>e.r),{source:i,carrier:a}=n(t,{device:e}),c=a.read,l=z(c,e),d=S(i.particleCount,`mechanics inventory count`,!0),f=O(e,l.format,d,S(Math.max(c.generation,i.history.generation)+1,`mechanics inventory generation`,!0));try{f.buffer=T(e,f.resources,`ulg-exact-mass-residual-mechanics`,d*r.format.wordCount*4);let a=s(e,{code:`
@group(0) @binding(0) var<storage,read> history:array<u32>;
@group(0) @binding(1) var<storage,read> control:array<u32>;
@group(0) @binding(2) var<storage,read_write> mass:array<u32>;
@compute @workgroup_size(64) fn gather(@builtin(global_invocation_id) id:vec3<u32>){
  let row=id.x;if(row>=${i.historyCapacity}u || row>=control[4] || control[2]!=0u){return;}
  for(var w=0u;w<${r.format.wordCount}u;w++){
    mass[(${i.phaseLayout?.carrierLineageCount??i.carrierCount}u+row)*${r.format.wordCount}u+w]=
      history[${r.headerWords}u+row*${r.rowWords}u+${r.massOffset}u+w];
  }
}`,entryPoint:`gather`,cacheKey:`ulg-residual-mechanics-mass-v2-${i.carrierCount}-${i.historyCapacity}-${i.phaseLayout?.lineageCount??0}`,bindings:[o(0,`read-only-storage`),o(1,`read-only-storage`),o(2,`storage`)]}),l=u(e,{layout:a.bindGroupLayout,entries:[i.history.buffer,i.controlBuffer,f.buffer].map((e,t)=>({binding:t,resource:{buffer:e}}))}),p=e.createCommandEncoder();if(i.phaseLayout){let{carrierLineageCount:e,carrierLaneCount:t,lineageCount:n}=i.phaseLayout,a=r.format.wordCount*4;for(let r=0;r<t;r++)p.copyBufferToBuffer(c.buffer,c.byteOffset+r*e*a,f.buffer,r*n*a,e*a)}else p.copyBufferToBuffer(c.buffer,c.byteOffset,f.buffer,0,c.byteLength);let m=p.beginComputePass();return m.setPipeline(a.pipeline),m.setBindGroup(0,l),m.dispatchWorkgroups(Math.ceil(i.historyCapacity/64)),m.end(),n(t,{device:e}),e.queue.submit([p.finish()]),k(f,Object.freeze({kind:`residual-mechanics-projection`,carrierRowCount:i.carrierCount,historyCapacity:i.historyCapacity,sourceGeneration:c.generation,historyGeneration:i.history.generation}))}catch(e){throw f.closed=!0,A(f),e}}async function P({device:e,producerRead:t}={}){let{resolveSphSpatialVaporAerosolProducerRead:r,forkSphSpatialVaporAerosolProducerRead:i,releaseSphSpatialVaporAerosolProducerRead:s}=await import(`./sphSpatialGasLedgerEosGpu-P6dD3vUJ.js`).then(e=>e.D),l=i(t,{device:e}),d=null,f=!1;try{let t=r(l,{device:e}),{format:i,sourceInventoryGeneration:s,endpoints:c}=t;p(i);let m=S(t.particleCount,`exchange inventory row count`,!0),h=S(S(s,`source inventory generation`)+1,`successor inventory generation`,!0),g=c.particleLayout,_=c.particleBuffer,v=m*i.wordCount,y=Math.ceil(v/64);if(g.rowCount!==m||g.recordWords<16+i.wordCount||g.wordLength!==m*g.recordWords||n(_)!==e||_.size!==g.wordLength*4||(_.usage&128)!=128||y>e.limits.maxComputeWorkgroupsPerDimension)throw TypeError(`Exchange inventory requires its complete original particle quantity plane`);d=O(e,i,m,h),d.buffer=T(e,d.resources,`ulg-exact-mass-vapor-successor`,v*4);let b=await a(e,{code:`
@group(0) @binding(0) var<storage, read> quantities: array<u32>;
@group(0) @binding(1) var<storage, read_write> masses: array<u32>;
@compute @workgroup_size(64)
fn gather_vapor_particle_mass(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x; if (i >= arrayLength(&masses)) { return; }
  let row = i / ${i.wordCount}u; let limb = i % ${i.wordCount}u;
  masses[i] = quantities[row * ${g.recordWords}u + 16u + limb];
}`,entryPoint:`gather_vapor_particle_mass`,label:`ulg-exact-mass-vapor-successor`,cacheKey:`ulg-exact-mass-vapor-successor-v1:${i.wordCount}:${g.recordWords}`,bindings:[`read-only-storage`,`storage`].map((e,t)=>o(t,e))});if(!b.pipeline)throw b.error??Error(`Exact exchange mass gather unavailable`);r(l,{device:e});let x=u(e,{layout:b.bindGroupLayout,entries:[_,d.buffer].map((e,t)=>({binding:t,resource:{buffer:e}}))}),C=e.createCommandEncoder({label:`ulg-exact-mass-vapor-successor`}),w=C.beginComputePass();w.setPipeline(b.pipeline),w.setBindGroup(0,x),w.dispatchWorkgroups(y),w.end();let E=k(d,Object.freeze({kind:`vapor-aerosol-exchange`,sourceGeneration:s,carrierRowCount:m}));return f=!0,e.queue.submit([C.finish()]),E}catch(e){throw d&&(d.closed=!0,A(d)),e}finally{f?c(e,()=>s(l)).catch(()=>{}):s(l)}}function F({device:e,sourceRead:t}={}){let n=y.get(t),r=n?.record;if(!n||n.released||r.device!==e||r.destroyed||r.quarantined||r.deviceState.lost||t.buffer!==r.buffer)throw TypeError(`Ledger mass successor requires an original live source read`);let i=S(t.rowCount,`ledger successor row count`,!0),a=S(S(t.generation,`ledger source generation`)+1,`ledger successor generation`,!0),o=O(e,r.format,i,a);try{o.buffer=T(e,o.resources,`ulg-exact-mass-ledger-phase-successor`,i*r.format.wordCount*4,140,!0);let n=k(o,Object.freeze({kind:`ledger-phase-carrier-transfer`,sourceGeneration:t.generation,carrierRowCount:i})),a=!1;return Object.freeze({family:n,buffer:o.buffer,abandon(){return a?!1:(a=!0,o.closed=!0,A(o),!0)},commit(){if(a)throw TypeError(`Ledger mass successor was already settled`);return a=!0,n}})}catch(e){throw o.closed=!0,A(o),e}}async function I({device:e,result:t,token:r}={}){let{resolveSphPhaseCarrierTransferSourceCapture:i}=await import(`./sphPhaseCarrierTransferGpu-Br0LxBRb.js`).then(e=>e.s),s=i(t,r),l=s.retain(),d=null,f=!1;try{let c=s.exactPhase;if(!c||s.inputs.device!==e)throw TypeError(`Phase inventory requires its original exact producer`);let{format:m,quantityBuffer:h,quantityLayout:g,sourceInventoryGeneration:_}=c;p(m);let v=S(c.particleCount,`phase inventory row count`,!0),y=S(S(_,`phase source generation`)+1,`phase successor generation`,!0),b=v*m.wordCount;if(g.rowCount!==v||g.massOffsetWords!==16||g.wordLength!==v*g.recordWords||n(h)!==e||h.size!==g.wordLength*4||(h.usage&128)!=128||Math.ceil(b/64)>e.limits.maxComputeWorkgroupsPerDimension)throw TypeError(`Phase inventory requires its complete original committed quantity plane`);d=O(e,m,v,y),d.buffer=T(e,d.resources,`ulg-exact-mass-phase-successor`,b*4);let x=await a(e,{code:`@group(0) @binding(0) var<storage, read> quantities: array<u32>;
@group(0) @binding(1) var<storage, read_write> masses: array<u32>;
@compute @workgroup_size(64) fn gather_phase_particle_mass(@builtin(global_invocation_id) id: vec3<u32>) {
 let i=id.x; if(i<arrayLength(&masses)){masses[i]=quantities[(i/${m.wordCount}u)*${g.recordWords}u+16u+i%${m.wordCount}u];}}`,entryPoint:`gather_phase_particle_mass`,cacheKey:`ulg-exact-mass-phase-successor-v1:${m.wordCount}:${g.recordWords}`,bindings:[`read-only-storage`,`storage`].map((e,t)=>o(t,e))});if(!x.pipeline)throw x.error??Error(`Exact phase mass gather unavailable`);i(t,r),l.validate();let C=u(e,{layout:x.bindGroupLayout,entries:[h,d.buffer].map((e,t)=>({binding:t,resource:{buffer:e}}))}),w=e.createCommandEncoder(),E=w.beginComputePass();E.setPipeline(x.pipeline),E.setBindGroup(0,C),E.dispatchWorkgroups(Math.ceil(b/64)),E.end();let D=k(d,Object.freeze({kind:`phase-carrier-transfer`,sourceGeneration:_,carrierRowCount:v}));return f=!0,e.queue.submit([w.finish()]),D}catch(e){throw d&&(d.closed=!0,A(d)),e}finally{f?c(e,()=>l.release()).catch(()=>{}):l.release()}}function L({family:e,device:t,format:n=e?.format,expectedGeneration:r=e?.generation}={}){let i=v.get(e);if(!i||i.device!==t||i.format!==n||i.generation!==r||i.closed||i.destroyed||i.quarantined||i.deviceState.lost)throw TypeError(`Exact mass requires the live original family, format, device and generation`);return R(i)}function R(e,t=0,n=e.rowCount){let r=t*e.format.wordCount*4,i=n*e.format.wordCount*4,a=Object.freeze({family:e.family,device:e.device,format:e.format,buffer:e.buffer,rowOffset:t,rowCount:n,byteOffset:r,byteLength:i,generation:e.generation});return y.set(a,{record:e,rowOffset:t,rowCount:n,released:!1}),e.borrows++,a}function z(e,t){let n=y.get(e),r=n?.record;if(!n||n.released||r.device!==t||r.destroyed||r.quarantined||r.deviceState.lost||e.buffer!==r.buffer||e.format!==r.format||e.rowOffset!==n.rowOffset||e.rowCount!==n.rowCount)throw TypeError(`Exact mass requires an original live retained read`);return r}function B(e,{device:t,family:n,format:r,expectedGeneration:i,rowOffset:a,rowCount:o}={}){try{let s=z(e,t);return s.family===n&&s.format===r&&s.generation===i&&(a===void 0||Object.is(e.rowOffset,a))&&(o===void 0||Object.is(e.rowCount,o))}catch{return!1}}function V(e,{device:t,family:n=e?.family,format:r=e?.format,expectedGeneration:i=e?.generation,rowOffset:a=e?.rowOffset,rowCount:o=e?.rowCount}={}){if(!B(e,{device:t,family:n,format:r,expectedGeneration:i,rowOffset:a,rowCount:o}))throw TypeError(`Exact mass read fork requires its original live retained read`);return R(z(e,t),e.rowOffset,e.rowCount)}function H(e,{device:t,rowOffset:n,rowCount:r}={}){let i=z(e,t);if(S(n,`relative inventory row offset`),S(r,`inventory window row count`,!0),n+r>e.rowCount)throw RangeError(`Exact mass window cannot extend outside its retained source range`);return R(i,e.rowOffset+n,r)}function U(e,{deferInBurst:t=!1,confirmed:n=!1}={}){let r=y.get(e);if(!r)throw TypeError(`Exact mass retirement requires the original read`);if(r.released)return r.releasePromise;r.released=!0;let i=()=>(r.record.borrows--,r.record.closed&&!r.record.borrows&&!r.record.releasePromise&&(r.record.releasePromise=Promise.resolve(!0),E(r.record)),!0);return n===!0?(r.releasePromise=Promise.resolve(i()),r.releasePromise):t===!0?(r.releasePromise=c(r.record.device,()=>{i()},{onQueueFenceRejected(){r.record.quarantined=!0}}).then(()=>!0,()=>(r.record.quarantined=!0,w(r.record).then(i))),r.releasePromise):(r.releasePromise=D(r.record).then(i),r.releasePromise)}function W(e){let t=v.get(e);if(!t)throw TypeError(`Exact mass retirement requires the original family`);t.closed=!0,A(t)}function G({device:e,sourceRead:t,edgeBuffer:n,edgeCount:r,edgeFormat:i}={}){return Y({device:e,sourceReads:[t],edgeBuffer:n,edgeCount:r,edgeFormat:i})}function K({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i=null,edgeCount:a=0,edgeFormat:o}={}){return Y({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i,edgeCount:a,edgeFormat:o,partition:!0})}function q({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i=null,edgeCount:a=0,edgeFormat:o}={}){return Y({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i,edgeCount:a,edgeFormat:o,partition:!0,allocation:!0})}async function J(e,t){let n=[],r=[],i=new Map;try{let a=Object.getOwnPropertyDescriptor(t??{},`length`)?.value;if(!Array.isArray(t)||!Number.isSafeInteger(a)||a<1)throw TypeError(`Exact inventory sources require a nonempty array of original reads`);for(let o=0;o<a;o++){let a=Object.getOwnPropertyDescriptor(t,String(o));if(!a||!Object.hasOwn(a,`value`))throw TypeError(`Exact inventory sources require explicit own data reads`);let s=a.value,c=z(s,e),l=i.get(c)??[];if(l.some(e=>s.rowOffset<e.rowOffset+e.rowCount&&e.rowOffset<s.rowOffset+s.rowCount))throw TypeError(`Exact inventory sources cannot repeat or overlap rows from a numeric owner`);l.push(s),i.set(c,l),r.push(c),n.push(R(c,s.rowOffset,s.rowCount))}return{held:n,records:r}}catch(e){throw await Promise.all(n.map(e=>U(e))),e}}async function Y({device:e,sourceReads:t,outputRowCount:r,destinationBuffer:i,edgeBuffer:a,edgeCount:c,edgeFormat:l,partition:d=!1,allocation:f=!1}){let{held:p,records:m}=await J(e,t),h=m[0],_=h.format,v=null,y=null,b=null,x=!1;try{if(l!==_||m.some(e=>e.format!==_))throw TypeError(`Proposal and sources require the same original exact-mass format`);let t=S(p.reduce((e,t)=>e+t.rowCount,0),`joined source row count`,!0),C=d?S(r,`output row count`,!0):t,A=m.reduce((e,t)=>Math.max(e,t.generation),0),j=S(A+1,`candidate generation`,!0);S(c,`edge count`,!d);let M=c*(_.wordCount*(f?3:1)+2)*4;if(c>0&&(!a||n(a)!==e||a.destroyed||a.size!==M||!(a.usage&4)))throw TypeError(`Exact mass graph requires the complete same-device COPY_SRC proposal buffer`);if(c===0&&a!=null)throw TypeError(`Empty exact graph must omit its proposal buffer`);if(d&&(!i||n(i)!==e||i.destroyed||i.size!==t*4||!(i.usage&4)))throw TypeError(`Exact row mapping requires the complete same-device COPY_SRC destination buffer`);let N=Math.ceil(C/64);if(N>(e.limits?.maxComputeWorkgroupsPerDimension??65535))throw RangeError(`Exact mass gather exceeds device dispatch limit`);v=O(e,_,C,j),y=O(e,_,0,0),v.buffer=T(e,v.resources,`ulg-exact-mass-candidate`,C*_.wordCount*4);let P=T(e,y.resources,`ulg-exact-mass-params`,d?32:16,72),F=T(e,y.resources,`ulg-exact-mass-edges`,Math.max(4,M)),I=d||p[0].rowOffset!==0||p[0].rowCount!==h.rowCount,L=I?T(e,y.resources,`ulg-exact-mass-joined-source`,t*_.wordCount*4):h.buffer,R=d?T(e,y.resources,`ulg-exact-mass-destinations`,t*4):null,B=T(e,y.resources,`ulg-exact-mass-control`,64),V=T(e,y.resources,`ulg-exact-mass-verdict`,64,9),H=f?3:d?2:1,U=g(_,{partition:d,allocation:f}),W=[`uniform`,`read-only-storage`,`read-only-storage`,`storage`,`storage`];d&&W.push(`read-only-storage`);let G=[`exact_mass_gather`,`exact_mass_validate`,`exact_mass_finalize`].map(t=>{let n=s(e,{cacheKey:`ulg-${t}.v${H}.${_.wordCount}.${_.quantumExponent}`,label:t,entryPoint:t,code:U,bindings:W.map((e,t)=>o(t,e))}),r=[P,L,F,v.buffer,B];return d&&r.push(R),{info:n,group:u(e,{layout:n.bindGroupLayout,entries:r.map((e,t)=>({binding:t,resource:{buffer:e}}))})}});for(let t of p)z(t,e);let K=[C,c,A,j];d&&K.push(t,m.length,+!!f,0),e.queue.writeBuffer(P,0,new Uint32Array(K));let q=e.createCommandEncoder();if(I){let e=0;for(let t of p)q.copyBufferToBuffer(t.buffer,t.byteOffset,L,e,t.byteLength),e+=t.byteLength}d&&q.copyBufferToBuffer(i,0,R,0,t*4),c?q.copyBufferToBuffer(a,0,F,0,M):q.clearBuffer(F),q.clearBuffer(B);for(let[e,{info:t,group:n}]of G.entries()){let r=q.beginComputePass();r.setPipeline(t.pipeline),r.setBindGroup(0,n),r.dispatchWorkgroups(e===2?1:N),r.end()}q.copyBufferToBuffer(B,0,V,0,64),e.queue.submit([q.finish()]);let J=D(y);if(!await w(y,Promise.resolve(V.mapAsync(1)).then(()=>!0)))throw Error(`Exact mass device lost during verdict observation`);b=V;let Y=new Uint32Array(V.getMappedRange()).slice();if(V.unmap(),b=null,!await J)throw Error(`Exact mass device lost before confirmed retirement`);x=!0;for(let t of p)z(t,e);if(Y[0]!==1162695729||Y[1]!==H||![1,2].includes(Y[2])||Y[4]!==C||Y[5]!==c||Y[6]!==C||Y[7]!==j||Y[8]!==A||d&&(Y[9]!==t||Y[10]!==m.length)||Y.slice(d?11:9).some(Boolean)||Y[2]===1!=(Y[3]===0))throw Error(`Malformed exact-mass transfer verdict`);let X=Object.freeze({ready:Y[2]===1,errorBits:Y[3],rowCount:C,edgeCount:c,sourceGeneration:A,generation:j,...d?{sourceRowCount:t,sourceCount:m.length}:{},observedBytes:64,scope:`mass-only`,physicalPublicationAdmitted:!1,...f?{packetSelection:`cumulative-integer-ratio`}:{}}),Z=Object.freeze(d?{kind:f?`mass-allocation-candidate`:`mass-partition-transfer-candidate`,sources:Object.freeze(p.map(e=>Object.freeze({familyId:e.family.familyId,generation:e.generation,rowOffset:e.rowOffset,rowCount:e.rowCount})))}:{kind:`mass-transfer-candidate`,sourceFamilyId:h.family.familyId,sourceGeneration:A,sourceRowOffset:p[0].rowOffset,sourceRowCount:p[0].rowCount}),Q=X.ready?k(v,Z):null;return Q||E(v),Object.freeze({...X,family:Q})}catch(e){if(b)try{b.unmap()}catch{}throw y&&await D(y),v&&E(v),e}finally{let t=x&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice;if(y&&(t||await D(y),E(y)),await Promise.all(p.map(e=>U(e,{confirmed:t}))),v?.family&&(v.destroyed||v.deviceState.lost||v.quarantined))throw Error(`Exact mass device lost before candidate delivery`)}}export{W as a,_ as c,V as i,B as l,j as n,U as o,F as r,H as s,L as t};
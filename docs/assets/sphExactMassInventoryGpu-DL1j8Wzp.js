import{n as e}from"./chunk-QTnfLwEv.js";import{a as t,c as n,t as r}from"./sphExactMassWgsl-quqzAZyn.js";import{_ as i,b as a,c as o,f as s,l as c,n as l,o as u,w as d,y as f}from"./webgpuComputeLayout-BsXzVqBb.js";import{i as p,o as m}from"./sphGpuDeviceIdentity-CsdIpAMj.js";const h=Object.freeze({LAYOUT:64,ENDPOINT:128,ALIAS:256,COMPLETION:512,STORED_STATE:1024,NONZERO_DROP:2048});function g(e,{partition:t=!1,allocation:n=!1}={}){if(n&&!t)throw TypeError(`Exact allocation requires the remapped source domain`);let i=h;return r(e)+`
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
      if (nonzero != 0u) { errors |= ${i.NONZERO_DROP}u; }
    } else if (destination >= params.x) {
      errors |= ${i.ENDPOINT}u;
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
    if (donor >= params.x || receiver >= params.x) { errors |= ${i.ENDPOINT}u; continue; }
    if (donor == receiver) { errors |= ${i.ALIAS}u; continue; }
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
  if (!em_layout()) { atomicOr(&control[3], ${i.LAYOUT}u); return; }
  if (id.x >= params.x) { return; }
  let expected = em_expected_row(id.x);
  atomicOr(&control[3], expected.error);
  for (var i = 0u; i < EM_WORDS; i++) { candidate[id.x * EM_WORDS + i] = expected.value.words[i]; }
}
@compute @workgroup_size(64)
fn exact_mass_validate(@builtin(global_invocation_id) id: vec3<u32>) {
  if (arrayLength(&control) != 16u) { return; }
  if (!em_layout()) { atomicOr(&control[3], ${i.LAYOUT}u); return; }
  if (id.x >= params.x) { return; }
  let expected = em_expected_row(id.x);
  var errors = expected.error;
  for (var i = 0u; i < EM_WORDS; i++) {
    if (candidate[id.x * EM_WORDS + i] != expected.value.words[i]) { errors |= ${i.STORED_STATE}u; }
  }
  atomicOr(&control[3], errors);
  atomicAdd(&control[6], 1u);
}
@compute @workgroup_size(1)
fn exact_mass_finalize() {
  if (arrayLength(&control) != 16u) { return; }
  if (!em_layout()) { atomicOr(&control[3], ${i.LAYOUT}u); }
  if (atomicLoad(&control[6]) != params.x) { atomicOr(&control[3], ${i.COMPLETION}u); }
  atomicStore(&control[0], 1162695729u);
  atomicStore(&control[1], ${n?3:t?2:1}u);
  atomicStore(&control[2], select(2u, 1u, atomicLoad(&control[3]) == 0u));
  atomicStore(&control[4], params.x); atomicStore(&control[5], params.y);
  atomicStore(&control[7], params.w); atomicStore(&control[8], params.z);
  ${t?`atomicStore(&control[9], params.sourceRows); atomicStore(&control[10], params.sourceCount);`:``}
}
`}var _=e({acquireSphExactMassRead:()=>L,createSphExactMassInventoryFromPhaseTransferWebGpu:()=>I,createSphExactMassInventoryFromReactionPlacementWebGpu:()=>M,createSphExactMassInventoryFromResidualMechanicsWebGpu:()=>N,createSphExactMassInventoryFromVaporExchangeWebGpu:()=>P,createSphExactMassInventoryWebGpu:()=>j,createSphExactMassLedgerSuccessorWebGpu:()=>F,forkSphExactMassRead:()=>V,releaseSphExactMassInventory:()=>W,releaseSphExactMassRead:()=>U,runSphExactMassAllocationCandidateWebGpu:()=>q,runSphExactMassPartitionCandidateWebGpu:()=>K,runSphExactMassTransferCandidateWebGpu:()=>G,sliceSphExactMassRead:()=>H,validateSphExactMassRead:()=>B});const v=new WeakMap,y=new WeakMap,b=new WeakMap;let x=1;function S(e,t,n=!1){if(!Number.isSafeInteger(e)||Object.is(e,-0)||e<+!!n||e>4294967295)throw RangeError(`${t} must be an exact ${n?`positive `:``}u32`);return e}function C(e){if(!e?.createBuffer||!e?.createCommandEncoder||!e?.queue?.writeBuffer||!e?.queue?.submit||!e?.queue?.onSubmittedWorkDone||!e?.lost?.then)throw TypeError(`Exact inventory requires a WebGPU device with queue retirement`);let t=b.get(e);if(t||(t={lost:!1,records:new Set,lossListeners:new Set},e.lost.then(()=>{t.lost=!0;for(let e of[...t.records])e.closed=!0,E(e);for(let e of[...t.lossListeners])e();t.lossListeners.clear()},()=>{}),b.set(e,t)),t.lost)throw Error(`Exact inventory device is lost`);return t}function w(e,t){let n=e.deviceState;return n.lost?Promise.resolve(!1):new Promise((e,r)=>{let i=!1,a=(t,a=!1)=>{i||(i=!0,n.lossListeners.delete(o),a?r(t):e(t))},o=()=>a(!1);n.lossListeners.add(o),t&&Promise.resolve(t).then(e=>a(e),e=>a(e,!0))})}function T(e,t,n,r,i=140,a=!1){let o=Math.min(e.limits?.maxBufferSize??268435456,i&128?e.limits?.maxStorageBufferBindingSize??134217728:1/0);if(!Number.isSafeInteger(r)||r<=0||r%4||r>o)throw RangeError(`${n} exceeds exact-mass buffer limits`);let s=a&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?f(l(e,{bucketKey:n,label:n,size:r,usage:i}),e,{bucketKey:n,size:r,usage:i}):e.createBuffer({label:n,size:r,usage:i});return t.add(s),p(s,e),s}function E(e){if(e.destroyed)return;e.destroyed=!0;let t=!e.deviceState.lost&&!e.quarantined;for(let n of e.resources){try{n.mapState===`mapped`&&n.unmap()}catch{}try{a(n,{allowPool:t})}catch{}}e.resources.clear(),e.deviceState.records.delete(e)}async function D(e){if(e.deviceState.lost)return!1;try{let t=e.device.queue.onSubmittedWorkDone();if(!t||typeof t.then!=`function`)throw Error(`Missing queue fence`);return await w(e,Promise.resolve(t).then(()=>!0,()=>(e.quarantined=!0,w(e))))}catch{return e.quarantined=!0,w(e)}}function O(e,t,n,r){let i=C(e),a={device:e,deviceState:i,format:t,rowCount:n,generation:r,buffer:null,resources:new Set,borrows:0,closed:!1,destroyed:!1,quarantined:!1,releasePromise:null};return i.records.add(a),a}function k(e,t){if(!Number.isSafeInteger(x))throw RangeError(`Exact-mass family identity exhausted`);let n=Object.freeze({schema:`peercompute.ulg.exact-mass-family.v1`,familyId:x++,format:e.format,rowCount:e.rowCount,generation:e.generation,provenance:t,scope:`mass-inventory-only`,physicalPublicationAdmitted:!1});return e.family=n,v.set(n,e),n}async function A(e){return!e.closed||e.borrows||e.releasePromise||(e.releasePromise=s(e.device,()=>{E(e)},{onQueueFenceRejected(){e.quarantined=!0}}).then(()=>!0,()=>(e.quarantined=!0,w(e).then(()=>(E(e),!0))))),e.releasePromise}function j({device:e,format:r,massesKg:i,massWords:a,provenance:o}={}){n(r);let s=o&&Object.getOwnPropertyDescriptor(o,`kind`),c=o&&Object.getOwnPropertyDescriptor(o,`reference`),l=a instanceof Uint32Array&&a.buffer instanceof ArrayBuffer&&a.length>0&&a.length%r.wordCount===0;if((a===void 0?!Array.isArray(i)||!i.length:!l||i!==void 0)||s?.value!==`initial-conditions`||typeof c?.value!=`string`||!c.value.trim())throw TypeError(`Explicit mass rows and initial-condition provenance required`);let u=S(l?a.length/r.wordCount:i.length,`inventory row count`,!0),d=l?a.slice():new Uint32Array(u*r.wordCount);for(let e=0;!l&&e<u;e++){let n=Object.getOwnPropertyDescriptor(i,String(e));if(!n||!Object.hasOwn(n,`value`))throw TypeError(`Each initial mass row must be explicit own data`);d.set(t(n.value,r),e*r.wordCount)}let f=Object.freeze({kind:`initial-conditions`,reference:c.value.trim()}),p=O(e,r,u,0);try{return p.buffer=T(e,p.resources,`ulg-exact-mass-initial`,d.byteLength),e.queue.writeBuffer(p.buffer,0,d),k(p,f)}catch(e){throw p.closed=!0,A(p),e}}async function M({device:e,placementRead:t}={}){let{resolveSchroederSpatialReactionPlacementDestinationRead:r,releaseSchroederSpatialReactionPlacementDestinationRead:i}=await import(`./schroederSpatialReactionPlacementEpochGpu-CGpdJ5Wc.js`).then(e=>e.v),a=r(t,{device:e}),{format:o,quantityLayout:s,massBuffer:c,massByteLength:l,sourceInventoryGeneration:u}=a;n(o);let f=S(s?.rowCount,`placement inventory row count`,!0),p=S(S(u,`source inventory generation`)+1,`successor inventory generation`,!0);if(s.currentRowOffset!==0||s.eventRowOffset!==a.particleCount||f!==a.particleCount+a.residualLayout?.eventCapacity||l!==f*o.wordCount*4||m(c)!==e||c.size<l||(c.usage&4)!=4)throw TypeError(`Reaction inventory requires the complete original terminal mass plane`);let h=O(e,o,f,p);try{h.buffer=T(e,h.resources,`ulg-exact-mass-reaction-successor`,l);let n=e.createCommandEncoder({label:`ulg-exact-mass-reaction-successor`});n.copyBufferToBuffer(c,0,h.buffer,0,l);let o=n.finish();r(t,{device:e});let s=k(h,Object.freeze({kind:`reaction-placement`,sourceGeneration:u,carrierRowCount:a.particleCount,residualRowOffset:a.particleCount,residualRowCount:a.residualLayout.eventCapacity}));return i(t,{queueOrderedFinalConsumer:d(e,[o],{finalConsumerOwner:s,producerClaims:[t.queueOrderedCleanupClaim]})}),s}catch(e){throw h.closed=!0,A(h),e}}async function N({device:e,sourceRead:t}={}){let{resolveSchroederResidualMechanicsSourceRead:n}=await import(`./schroederResidualMechanicsSourceGpu-DkO9shOX.js`),{SPH_REACTION_RESIDUAL_HISTORY_LAYOUT:r}=await import(`./sphReactionResidualHistoryGpu-Bx8nn8aK.js`).then(e=>e.n),{source:i,carrier:a}=n(t,{device:e}),s=a.read,l=z(s,e),d=S(i.particleCount,`mechanics inventory count`,!0),f=O(e,l.format,d,S(Math.max(s.generation,i.history.generation)+1,`mechanics inventory generation`,!0));try{f.buffer=T(e,f.resources,`ulg-exact-mass-residual-mechanics`,d*r.format.wordCount*4);let a=c(e,{code:`
@group(0) @binding(0) var<storage,read> history:array<u32>;
@group(0) @binding(1) var<storage,read> control:array<u32>;
@group(0) @binding(2) var<storage,read_write> mass:array<u32>;
@compute @workgroup_size(64) fn gather(@builtin(global_invocation_id) id:vec3<u32>){
  let row=id.x;if(row>=${i.historyCapacity}u || row>=control[4] || control[2]!=0u){return;}
  for(var w=0u;w<${r.format.wordCount}u;w++){
    mass[(${i.phaseLayout?.carrierLineageCount??i.carrierCount}u+row)*${r.format.wordCount}u+w]=
      history[${r.headerWords}u+row*${r.rowWords}u+${r.massOffset}u+w];
  }
}`,entryPoint:`gather`,cacheKey:`ulg-residual-mechanics-mass-v2-${i.carrierCount}-${i.historyCapacity}-${i.phaseLayout?.lineageCount??0}`,bindings:[u(0,`read-only-storage`),u(1,`read-only-storage`),u(2,`storage`)]}),l=o(e,{layout:a.bindGroupLayout,entries:[i.history.buffer,i.controlBuffer,f.buffer].map((e,t)=>({binding:t,resource:{buffer:e}}))}),p=e.createCommandEncoder();if(i.phaseLayout){let{carrierLineageCount:e,carrierLaneCount:t,lineageCount:n}=i.phaseLayout,a=r.format.wordCount*4;for(let r=0;r<t;r++)p.copyBufferToBuffer(s.buffer,s.byteOffset+r*e*a,f.buffer,r*n*a,e*a)}else p.copyBufferToBuffer(s.buffer,s.byteOffset,f.buffer,0,s.byteLength);let m=p.beginComputePass();return m.setPipeline(a.pipeline),m.setBindGroup(0,l),m.dispatchWorkgroups(Math.ceil(i.historyCapacity/64)),m.end(),n(t,{device:e}),e.queue.submit([p.finish()]),k(f,Object.freeze({kind:`residual-mechanics-projection`,carrierRowCount:i.carrierCount,historyCapacity:i.historyCapacity,sourceGeneration:s.generation,historyGeneration:i.history.generation}))}catch(e){throw f.closed=!0,A(f),e}}async function P({device:e,producerRead:t}={}){let{resolveSphSpatialVaporAerosolProducerRead:r,forkSphSpatialVaporAerosolProducerRead:a,releaseSphSpatialVaporAerosolProducerRead:c}=await import(`./ulgRuntime.worker-D2k99yf6.js`).then(e=>e.X),l=a(t,{device:e}),d=null,f=!1;try{let t=r(l,{device:e}),{format:a,sourceInventoryGeneration:s,endpoints:c}=t;n(a);let p=S(t.particleCount,`exchange inventory row count`,!0),h=S(S(s,`source inventory generation`)+1,`successor inventory generation`,!0),g=c.particleLayout,_=c.particleBuffer,v=p*a.wordCount,y=Math.ceil(v/64);if(g.rowCount!==p||g.recordWords<16+a.wordCount||g.wordLength!==p*g.recordWords||m(_)!==e||_.size!==g.wordLength*4||(_.usage&128)!=128||y>e.limits.maxComputeWorkgroupsPerDimension)throw TypeError(`Exchange inventory requires its complete original particle quantity plane`);d=O(e,a,p,h),d.buffer=T(e,d.resources,`ulg-exact-mass-vapor-successor`,v*4);let b=await i(e,{code:`
@group(0) @binding(0) var<storage, read> quantities: array<u32>;
@group(0) @binding(1) var<storage, read_write> masses: array<u32>;
@compute @workgroup_size(64)
fn gather_vapor_particle_mass(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x; if (i >= arrayLength(&masses)) { return; }
  let row = i / ${a.wordCount}u; let limb = i % ${a.wordCount}u;
  masses[i] = quantities[row * ${g.recordWords}u + 16u + limb];
}`,entryPoint:`gather_vapor_particle_mass`,label:`ulg-exact-mass-vapor-successor`,cacheKey:`ulg-exact-mass-vapor-successor-v1:${a.wordCount}:${g.recordWords}`,bindings:[`read-only-storage`,`storage`].map((e,t)=>u(t,e))});if(!b.pipeline)throw b.error??Error(`Exact exchange mass gather unavailable`);r(l,{device:e});let x=o(e,{layout:b.bindGroupLayout,entries:[_,d.buffer].map((e,t)=>({binding:t,resource:{buffer:e}}))}),C=e.createCommandEncoder({label:`ulg-exact-mass-vapor-successor`}),w=C.beginComputePass();w.setPipeline(b.pipeline),w.setBindGroup(0,x),w.dispatchWorkgroups(y),w.end();let E=k(d,Object.freeze({kind:`vapor-aerosol-exchange`,sourceGeneration:s,carrierRowCount:p}));return f=!0,e.queue.submit([C.finish()]),E}catch(e){throw d&&(d.closed=!0,A(d)),e}finally{f?s(e,()=>c(l)).catch(()=>{}):c(l)}}function F({device:e,sourceRead:t}={}){let n=y.get(t),r=n?.record;if(!n||n.released||r.device!==e||r.destroyed||r.quarantined||r.deviceState.lost||t.buffer!==r.buffer)throw TypeError(`Ledger mass successor requires an original live source read`);let i=S(t.rowCount,`ledger successor row count`,!0),a=S(S(t.generation,`ledger source generation`)+1,`ledger successor generation`,!0),o=O(e,r.format,i,a);try{o.buffer=T(e,o.resources,`ulg-exact-mass-ledger-phase-successor`,i*r.format.wordCount*4,140,!0);let n=k(o,Object.freeze({kind:`ledger-phase-carrier-transfer`,sourceGeneration:t.generation,carrierRowCount:i})),a=!1;return Object.freeze({family:n,buffer:o.buffer,abandon(){return a?!1:(a=!0,o.closed=!0,A(o),!0)},commit(){if(a)throw TypeError(`Ledger mass successor was already settled`);return a=!0,n}})}catch(e){throw o.closed=!0,A(o),e}}async function I({device:e,result:t,token:r}={}){let{resolveSphPhaseCarrierTransferSourceCapture:a}=await import(`./sphPhaseCarrierTransferGpu-CibtJQys.js`).then(e=>e.o),c=a(t,r),l=c.retain(),d=null,f=!1;try{let s=c.exactPhase;if(!s||c.inputs.device!==e)throw TypeError(`Phase inventory requires its original exact producer`);let{format:p,quantityBuffer:h,quantityLayout:g,sourceInventoryGeneration:_}=s;n(p);let v=S(s.particleCount,`phase inventory row count`,!0),y=S(S(_,`phase source generation`)+1,`phase successor generation`,!0),b=v*p.wordCount;if(g.rowCount!==v||g.massOffsetWords!==16||g.wordLength!==v*g.recordWords||m(h)!==e||h.size!==g.wordLength*4||(h.usage&128)!=128||Math.ceil(b/64)>e.limits.maxComputeWorkgroupsPerDimension)throw TypeError(`Phase inventory requires its complete original committed quantity plane`);d=O(e,p,v,y),d.buffer=T(e,d.resources,`ulg-exact-mass-phase-successor`,b*4);let x=await i(e,{code:`@group(0) @binding(0) var<storage, read> quantities: array<u32>;
@group(0) @binding(1) var<storage, read_write> masses: array<u32>;
@compute @workgroup_size(64) fn gather_phase_particle_mass(@builtin(global_invocation_id) id: vec3<u32>) {
 let i=id.x; if(i<arrayLength(&masses)){masses[i]=quantities[(i/${p.wordCount}u)*${g.recordWords}u+16u+i%${p.wordCount}u];}}`,entryPoint:`gather_phase_particle_mass`,cacheKey:`ulg-exact-mass-phase-successor-v1:${p.wordCount}:${g.recordWords}`,bindings:[`read-only-storage`,`storage`].map((e,t)=>u(t,e))});if(!x.pipeline)throw x.error??Error(`Exact phase mass gather unavailable`);a(t,r),l.validate();let C=o(e,{layout:x.bindGroupLayout,entries:[h,d.buffer].map((e,t)=>({binding:t,resource:{buffer:e}}))}),w=e.createCommandEncoder(),E=w.beginComputePass();E.setPipeline(x.pipeline),E.setBindGroup(0,C),E.dispatchWorkgroups(Math.ceil(b/64)),E.end();let D=k(d,Object.freeze({kind:`phase-carrier-transfer`,sourceGeneration:_,carrierRowCount:v}));return f=!0,e.queue.submit([w.finish()]),D}catch(e){throw d&&(d.closed=!0,A(d)),e}finally{f?s(e,()=>l.release()).catch(()=>{}):l.release()}}function L({family:e,device:t,format:n=e?.format,expectedGeneration:r=e?.generation}={}){let i=v.get(e);if(!i||i.device!==t||i.format!==n||i.generation!==r||i.closed||i.destroyed||i.quarantined||i.deviceState.lost)throw TypeError(`Exact mass requires the live original family, format, device and generation`);return R(i)}function R(e,t=0,n=e.rowCount){let r=t*e.format.wordCount*4,i=n*e.format.wordCount*4,a=Object.freeze({family:e.family,device:e.device,format:e.format,buffer:e.buffer,rowOffset:t,rowCount:n,byteOffset:r,byteLength:i,generation:e.generation});return y.set(a,{record:e,rowOffset:t,rowCount:n,released:!1}),e.borrows++,a}function z(e,t){let n=y.get(e),r=n?.record;if(!n||n.released||r.device!==t||r.destroyed||r.quarantined||r.deviceState.lost||e.buffer!==r.buffer||e.format!==r.format||e.rowOffset!==n.rowOffset||e.rowCount!==n.rowCount)throw TypeError(`Exact mass requires an original live retained read`);return r}function B(e,{device:t,family:n,format:r,expectedGeneration:i,rowOffset:a,rowCount:o}={}){try{let s=z(e,t);return s.family===n&&s.format===r&&s.generation===i&&(a===void 0||Object.is(e.rowOffset,a))&&(o===void 0||Object.is(e.rowCount,o))}catch{return!1}}function V(e,{device:t,family:n=e?.family,format:r=e?.format,expectedGeneration:i=e?.generation,rowOffset:a=e?.rowOffset,rowCount:o=e?.rowCount}={}){if(!B(e,{device:t,family:n,format:r,expectedGeneration:i,rowOffset:a,rowCount:o}))throw TypeError(`Exact mass read fork requires its original live retained read`);return R(z(e,t),e.rowOffset,e.rowCount)}function H(e,{device:t,rowOffset:n,rowCount:r}={}){let i=z(e,t);if(S(n,`relative inventory row offset`),S(r,`inventory window row count`,!0),n+r>e.rowCount)throw RangeError(`Exact mass window cannot extend outside its retained source range`);return R(i,e.rowOffset+n,r)}function U(e,{deferInBurst:t=!1,confirmed:n=!1}={}){let r=y.get(e);if(!r)throw TypeError(`Exact mass retirement requires the original read`);if(r.released)return r.releasePromise;r.released=!0;let i=()=>(r.record.borrows--,r.record.closed&&!r.record.borrows&&!r.record.releasePromise&&(r.record.releasePromise=Promise.resolve(!0),E(r.record)),!0);return n===!0?(r.releasePromise=Promise.resolve(i()),r.releasePromise):t===!0?(r.releasePromise=s(r.record.device,()=>{i()},{onQueueFenceRejected(){r.record.quarantined=!0}}).then(()=>!0,()=>(r.record.quarantined=!0,w(r.record).then(i))),r.releasePromise):(r.releasePromise=D(r.record).then(i),r.releasePromise)}function W(e){let t=v.get(e);if(!t)throw TypeError(`Exact mass retirement requires the original family`);t.closed=!0,A(t)}function G({device:e,sourceRead:t,edgeBuffer:n,edgeCount:r,edgeFormat:i}={}){return Y({device:e,sourceReads:[t],edgeBuffer:n,edgeCount:r,edgeFormat:i})}function K({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i=null,edgeCount:a=0,edgeFormat:o}={}){return Y({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i,edgeCount:a,edgeFormat:o,partition:!0})}function q({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i=null,edgeCount:a=0,edgeFormat:o}={}){return Y({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i,edgeCount:a,edgeFormat:o,partition:!0,allocation:!0})}async function J(e,t){let n=[],r=[],i=new Map;try{let a=Object.getOwnPropertyDescriptor(t??{},`length`)?.value;if(!Array.isArray(t)||!Number.isSafeInteger(a)||a<1)throw TypeError(`Exact inventory sources require a nonempty array of original reads`);for(let o=0;o<a;o++){let a=Object.getOwnPropertyDescriptor(t,String(o));if(!a||!Object.hasOwn(a,`value`))throw TypeError(`Exact inventory sources require explicit own data reads`);let s=a.value,c=z(s,e),l=i.get(c)??[];if(l.some(e=>s.rowOffset<e.rowOffset+e.rowCount&&e.rowOffset<s.rowOffset+s.rowCount))throw TypeError(`Exact inventory sources cannot repeat or overlap rows from a numeric owner`);l.push(s),i.set(c,l),r.push(c),n.push(R(c,s.rowOffset,s.rowCount))}return{held:n,records:r}}catch(e){throw await Promise.all(n.map(e=>U(e))),e}}async function Y({device:e,sourceReads:t,outputRowCount:n,destinationBuffer:r,edgeBuffer:i,edgeCount:a,edgeFormat:s,partition:l=!1,allocation:d=!1}){let{held:f,records:p}=await J(e,t),h=p[0],_=h.format,v=null,y=null,b=null,x=!1;try{if(s!==_||p.some(e=>e.format!==_))throw TypeError(`Proposal and sources require the same original exact-mass format`);let t=S(f.reduce((e,t)=>e+t.rowCount,0),`joined source row count`,!0),C=l?S(n,`output row count`,!0):t,A=p.reduce((e,t)=>Math.max(e,t.generation),0),j=S(A+1,`candidate generation`,!0);S(a,`edge count`,!l);let M=a*(_.wordCount*(d?3:1)+2)*4;if(a>0&&(!i||m(i)!==e||i.destroyed||i.size!==M||!(i.usage&4)))throw TypeError(`Exact mass graph requires the complete same-device COPY_SRC proposal buffer`);if(a===0&&i!=null)throw TypeError(`Empty exact graph must omit its proposal buffer`);if(l&&(!r||m(r)!==e||r.destroyed||r.size!==t*4||!(r.usage&4)))throw TypeError(`Exact row mapping requires the complete same-device COPY_SRC destination buffer`);let N=Math.ceil(C/64);if(N>(e.limits?.maxComputeWorkgroupsPerDimension??65535))throw RangeError(`Exact mass gather exceeds device dispatch limit`);v=O(e,_,C,j),y=O(e,_,0,0),v.buffer=T(e,v.resources,`ulg-exact-mass-candidate`,C*_.wordCount*4);let P=T(e,y.resources,`ulg-exact-mass-params`,l?32:16,72),F=T(e,y.resources,`ulg-exact-mass-edges`,Math.max(4,M)),I=l||f[0].rowOffset!==0||f[0].rowCount!==h.rowCount,L=I?T(e,y.resources,`ulg-exact-mass-joined-source`,t*_.wordCount*4):h.buffer,R=l?T(e,y.resources,`ulg-exact-mass-destinations`,t*4):null,B=T(e,y.resources,`ulg-exact-mass-control`,64),V=T(e,y.resources,`ulg-exact-mass-verdict`,64,9),H=d?3:l?2:1,U=g(_,{partition:l,allocation:d}),W=[`uniform`,`read-only-storage`,`read-only-storage`,`storage`,`storage`];l&&W.push(`read-only-storage`);let G=[`exact_mass_gather`,`exact_mass_validate`,`exact_mass_finalize`].map(t=>{let n=c(e,{cacheKey:`ulg-${t}.v${H}.${_.wordCount}.${_.quantumExponent}`,label:t,entryPoint:t,code:U,bindings:W.map((e,t)=>u(t,e))}),r=[P,L,F,v.buffer,B];return l&&r.push(R),{info:n,group:o(e,{layout:n.bindGroupLayout,entries:r.map((e,t)=>({binding:t,resource:{buffer:e}}))})}});for(let t of f)z(t,e);let K=[C,a,A,j];l&&K.push(t,p.length,+!!d,0),e.queue.writeBuffer(P,0,new Uint32Array(K));let q=e.createCommandEncoder();if(I){let e=0;for(let t of f)q.copyBufferToBuffer(t.buffer,t.byteOffset,L,e,t.byteLength),e+=t.byteLength}l&&q.copyBufferToBuffer(r,0,R,0,t*4),a?q.copyBufferToBuffer(i,0,F,0,M):q.clearBuffer(F),q.clearBuffer(B);for(let[e,{info:t,group:n}]of G.entries()){let r=q.beginComputePass();r.setPipeline(t.pipeline),r.setBindGroup(0,n),r.dispatchWorkgroups(e===2?1:N),r.end()}q.copyBufferToBuffer(B,0,V,0,64),e.queue.submit([q.finish()]);let J=D(y);if(!await w(y,Promise.resolve(V.mapAsync(1)).then(()=>!0)))throw Error(`Exact mass device lost during verdict observation`);b=V;let Y=new Uint32Array(V.getMappedRange()).slice();if(V.unmap(),b=null,!await J)throw Error(`Exact mass device lost before confirmed retirement`);x=!0;for(let t of f)z(t,e);if(Y[0]!==1162695729||Y[1]!==H||![1,2].includes(Y[2])||Y[4]!==C||Y[5]!==a||Y[6]!==C||Y[7]!==j||Y[8]!==A||l&&(Y[9]!==t||Y[10]!==p.length)||Y.slice(l?11:9).some(Boolean)||Y[2]===1!=(Y[3]===0))throw Error(`Malformed exact-mass transfer verdict`);let X=Object.freeze({ready:Y[2]===1,errorBits:Y[3],rowCount:C,edgeCount:a,sourceGeneration:A,generation:j,...l?{sourceRowCount:t,sourceCount:p.length}:{},observedBytes:64,scope:`mass-only`,physicalPublicationAdmitted:!1,...d?{packetSelection:`cumulative-integer-ratio`}:{}}),Z=Object.freeze(l?{kind:d?`mass-allocation-candidate`:`mass-partition-transfer-candidate`,sources:Object.freeze(f.map(e=>Object.freeze({familyId:e.family.familyId,generation:e.generation,rowOffset:e.rowOffset,rowCount:e.rowCount})))}:{kind:`mass-transfer-candidate`,sourceFamilyId:h.family.familyId,sourceGeneration:A,sourceRowOffset:f[0].rowOffset,sourceRowCount:f[0].rowCount}),Q=X.ready?k(v,Z):null;return Q||E(v),Object.freeze({...X,family:Q})}catch(e){if(b)try{b.unmap()}catch{}throw y&&await D(y),v&&E(v),e}finally{let t=x&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice;if(y&&(t||await D(y),E(y)),await Promise.all(f.map(e=>U(e,{confirmed:t}))),v?.family&&(v.destroyed||v.deviceState.lost||v.quarantined))throw Error(`Exact mass device lost before candidate delivery`)}}export{W as a,_ as c,V as i,B as l,j as n,U as o,F as r,H as s,L as t};
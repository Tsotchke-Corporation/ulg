import{t as e}from"./sphExactMassWgsl-quqzAZyn.js";import{b as t,c as n,l as r,n as i,o as a,y as o}from"./webgpuComputeLayout-BsXzVqBb.js";import{i as s}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{_ as c,n as l,o as u,s as d}from"./sphExactThermalEnergyWgsl-WLJ1mXCn.js";const f=new WeakMap,p=new WeakMap,m=l.wordCount,h=`${e(l)}\n${c(l)}`,g=1180127793,_=Object.freeze({cacheKey:`ulg-exact-finite-wall-reduce-v1`,label:`ulg-exact-finite-wall-reduce-v1`,entryPoint:`main`,bindings:[`read-only-storage`,`storage`,`storage`,`uniform`].map((e,t)=>a(t,e)),code:`${h}
@group(0) @binding(0) var<storage,read> input:array<u32>;
@group(0) @binding(1) var<storage,read_write> output:array<u32>;
@group(0) @binding(2) var<storage,read_write> receipt:array<atomic<u32>>;
@group(0) @binding(3) var<uniform> counts:vec4<u32>;
var<workgroup> sums:array<ExactMass,64>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3<u32>,
  @builtin(local_invocation_index) lane:u32,@builtin(workgroup_id) group:vec3<u32>) {
  var value=ExactMass();
  if(id.x<counts.x) {for(var w=0u;w<EM_WORDS;w++) {value.words[w]=input[(id.x*6u+id.y)*EM_WORDS+w];}}
  sums[lane]=value;workgroupBarrier();
  for(var stride=32u;stride>0u;stride>>=1u) {
    if(lane<stride) {let s=el_add(sums[lane],sums[lane+stride]);sums[lane]=s.value;
      if(s.error!=0u) {atomicOr(&receipt[2],2u);}}
    workgroupBarrier();
  }
  if(lane==0u) {for(var w=0u;w<EM_WORDS;w++) {output[(group.x*6u+group.y)*EM_WORDS+w]=sums[0].words[w];}}
}`}),v=Object.freeze({cacheKey:`ulg-exact-finite-wall-update-v1`,label:`ulg-exact-finite-wall-update-v1`,entryPoint:`main`,bindings:[`read-only-storage`,`read-only-storage`,`storage`,`storage`].map((e,t)=>a(t,e)),code:`${h}
@group(0) @binding(0) var<storage,read> source:array<u32>;
@group(0) @binding(1) var<storage,read> delta:array<u32>;
@group(0) @binding(2) var<storage,read_write> wall:array<u32>;
@group(0) @binding(3) var<storage,read_write> receipt:array<atomic<u32>>;
@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id:vec3<u32>) {
  let face=id.x;var errors=0u;
  if(source[24]!=0x46574c31u || (source[25]!=3u && source[25]!=4u)
    || source[118]!=${u}u || source[119]!=1u) {errors|=1u;}
  if(source[126]!=0u || source[12u+face]!=0u) {errors|=8u;}
  var energy=ExactMass();var packet=ExactMass();
  for(var w=0u;w<EM_WORDS;w++) {energy.words[w]=source[64u+face*EM_WORDS+w];packet.words[w]=delta[face*EM_WORDS+w];}
  let next=el_add(energy,packet);let view=el_project_f32_bits(next.value);
  if((next.error|view.error)!=0u) {errors|=2u;}
  let capacity=bitcast<f32>(source[6u+face]);let initial=bitcast<f32>(source[32u+face]);
  let total=bitcast<f32>(view.bits);let temperature=initial+total/capacity;
  if(!(capacity>0.0) || capacity>3.402823e38 || !(initial>=0.0) || initial>3.402823e38
    || !(temperature>=0.0) || temperature>3.402823e38 || source[26]==0xffffffffu) {errors|=4u;}
  atomicOr(&receipt[2],errors);
  if(errors==0u) {
    for(var w=0u;w<EM_WORDS;w++) {wall[64u+face*EM_WORDS+w]=next.value.words[w];}
    wall[face]=bitcast<u32>(temperature);wall[18u+face]=view.bits;
  }
  if(face==0u) {wall[25]=4u;wall[26]=source[26]+1u;atomicStore(&receipt[4],1u);}
}`});function y(e,t){let n=f.get(e);if(!n||n.device!==t||n.destroyed)throw TypeError(`Finite wall closure requires its genuine retained thermal successor`);return n.read.validate(),!0}function b(e,t){let n=p.get(t);if(!n||n.device!==e||!n.privateLive||n.wallRetired||n.borrows)throw TypeError(`Private finite wall requires its available original owner`);n.read.validate(),n.borrows++;let r=!0;return Object.freeze({buffer:t.buffer,instanceId:t.instanceId,validate(){if(!r||n.wallRetired)throw TypeError(`Private finite wall read was retired`);return n.read.validate()},release(){return r?(r=!1,n.borrows--,n.retireWall(),!0):!1}})}function x({device:e,state:a,particleCount:c}){if(!Number.isSafeInteger(c)||c<1||e.limits.maxStorageBuffersPerShaderStage<13)throw TypeError(`Canonical finite walls require positive rows and 13 storage bindings`);let l=p.has(a)?b(e,a):d(e,a),u=[],h=[],x={device:e,read:l,destroyed:!1,transferred:!1,privateLive:!1,borrows:0,wallBuffer:null,wallRetired:!1,retireWall(){!this.destroyed||this.wallRetired||this.privateLive||this.borrows||(this.wallRetired=!0,this.wallBuffer?.destroy(),l.release())}},S=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,C=(n,r,a,c=!1)=>{if(r>e.limits.maxBufferSize||a&128&&r>e.limits.maxStorageBufferBindingSize)throw RangeError(`Canonical finite wall workspace exceeds device buffer limits`);let l=s(S?o(i(e,{bucketKey:n,label:n,size:r,usage:a}),e,{bucketKey:n,size:r,usage:a}):e.createBuffer({label:n,size:r,usage:a}),e);if(c){let e=Object.prototype.hasOwnProperty.call(l,`destroy`),n=e?l.destroy:null,r=l.destroy.bind(l);l.destroy=()=>{if(!x.destroyed||l===x.wallBuffer&&!x.wallRetired)throw TypeError(`Finite wall successor is retained by its thermal producer or private owner`);e?l.destroy=n:delete l.destroy,S?t(l):r()}}return(c?h:u).push(l),l},w=()=>{for(let e of u.splice(0))t(e)},T=()=>{if(x.destroyed)return!1;x.destroyed=!0,w();for(let e of h.splice(0))e!==x.wallBuffer&&e.destroy();return x.retireWall(),!0},E=(t,i,a,o=1)=>{let s=r(e,t),c=n(e,{label:`${t.label}-bind-group`,layout:s.bindGroupLayout,entries:i.map((e,t)=>({binding:t,resource:{buffer:e}}))});return e=>{let n=e.beginComputePass({label:t.label});n.setPipeline(s.pipeline),n.setBindGroup(0,c),n.dispatchWorkgroups(a,o),n.end()}};try{let t=C(`ulg-exact-finite-wall-candidate`,512,140,!0);x.wallBuffer=t;let n=C(`ulg-exact-finite-wall-packets`,c*6*m*4,136),r=C(`ulg-exact-finite-wall-receipt`,32,140,!0);e.queue.writeBuffer(r,0,new Uint32Array([g,1,0,c,0,0,0,0]));let i=n,a=c,o=[];do{let t=Math.ceil(a/64);if(t>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Finite wall reduction exceeds dispatch capacity`);let n=C(`ulg-exact-finite-wall-reduction`,t*6*m*4,132,t===1),s=C(`ulg-exact-finite-wall-reduction-params`,16,72);e.queue.writeBuffer(s,0,new Uint32Array([a,0,0,0])),o.push(E(_,[i,n,r,s],t,6)),i=n,a=t}while(a>1);let s=i,u=E(v,[l.buffer,s,t,r],6),d=Object.freeze({device:e,instanceId:l.instanceId,originalBuffer:l.buffer,buffer:t,deltaBuffer:s,validationBuffer:r,particleCount:c});return f.set(d,x),Object.freeze({record:d,packets:n,encodedDispatchCount:o.length+1,transfer(){if(y(d,e),x.transferred)throw TypeError(`Finite wall successor was already adopted`);x.transferred=!0,x.privateLive=!0;let n=Object.freeze({instanceId:l.instanceId,buffer:t,encodeTemperatureCopy(e,n,r,i=6,a=0){if(!x.privateLive||x.wallRetired)throw TypeError(`Private finite wall owner was retired`);l.validate(),e.copyBufferToBuffer(t,a*4,n,r,i*4)}});return p.set(n,x),Object.freeze({state:n,destroy(){return x.privateLive?(x.privateLive=!1,x.retireWall(),!0):!1}})},encodeBefore(r){y(d,e),r.copyBufferToBuffer(l.buffer,0,t,0,t.size),r.clearBuffer(n)},encodeAfter(e){for(let t of o)t(e);u(e)},cleanupTransient:w,destroy:T})}catch(e){throw T(),e}}function S(){return`${h}
@group(0) @binding(0) var<storage,read> source:array<u32>;
@group(0) @binding(1) var<storage,read> wall:array<u32>;
@group(0) @binding(2) var<storage,read> delta:array<u32>;
@group(0) @binding(3) var<storage,read> receipt:array<u32>;
@group(0) @binding(4) var<storage,read_write> control:array<atomic<u32>>;
@compute @workgroup_size(1) fn check(@builtin(global_invocation_id) id:vec3<u32>) {
  let face=id.x;var errors=receipt[2];
  if(receipt[0]!=${g}u || receipt[1]!=1u || receipt[4]!=1u
    || wall[24]!=source[24] || wall[25]!=4u || wall[26]!=source[26]+1u
    || wall[118]!=${u}u || wall[119]!=1u || wall[126]!=0u
    || wall[6u+face]!=source[6u+face] || wall[32u+face]!=source[32u+face] || wall[12u+face]!=0u) {errors|=16u;}
  var before=ExactMass();var after=ExactMass();var packet=ExactMass();
  for(var w=0u;w<EM_WORDS;w++) {before.words[w]=source[64u+face*EM_WORDS+w];
    after.words[w]=wall[64u+face*EM_WORDS+w];packet.words[w]=delta[face*EM_WORDS+w];}
  let expected=el_add(before,packet);let view=el_project_f32_bits(after);
  let temperature=bitcast<f32>(source[32u+face])+bitcast<f32>(view.bits)/bitcast<f32>(source[6u+face]);
  if((expected.error|view.error)!=0u || el_compare(expected.value,after)!=0
    || wall[face]!=bitcast<u32>(temperature) || wall[18u+face]!=view.bits) {errors|=32u;}
  if(errors!=0u) {atomicOr(&control[2],32768u);}
}`}export{S as n,y as r,x as t};
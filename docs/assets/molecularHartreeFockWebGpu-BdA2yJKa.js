import{$ as e,Q as t,Ua as n,Za as r,_ as i,an as a,cn as o,d as s,f as c,g as l,h as u,ln as d,m as f,oa as p,on as m,qa as h,sa as g,sn as _}from"./src-Chs76gOh.js";import{t as v}from"./wgsl-DOn8oYg0.js";import{a as y,c as b,l as x,o as S,s as C}from"./webgpuDeviceLimits-DW0aYuYp.js";import{Jt as w,Nt as T,Xt as E,cn as D,ft as O}from"./canonicalMaterialLookup-CUqFiWcN.js";import{I as k,_ as A,g as j,m as M,x as N}from"./webgpuComputeLayout-CHUyeeFd.js";function P(e,t){return function(n){e.info=n,typeof t==`function`&&t(n)}}var ee=new WeakMap;function te(e){return typeof WeakRef==`function`?new WeakRef(e):{deref:()=>e}}var ne=256;function re(e,t,n){if(!e||typeof e!=`object`)return;e.info=t;let r=e.notify;if(typeof r==`function`)try{r(t)}catch(e){if(!n)return;queueMicrotask(()=>{try{r(e)}catch{}})}}function F(e,t,n=null){if(!e?.lost?.then||!t||typeof t!=`object`)return!1;typeof n==`function`&&Object.defineProperty(t,"notify",{value:n,writable:!0,configurable:!0,enumerable:!1});let r=ee.get(e);if(!r){r={watchers:new Set,lost:!1,lostInfo:null,lostFulfilled:!0,nextPruneSize:ne},ee.set(e,r);let t=e=>t=>{r.lost=!0,r.lostInfo=t,r.lostFulfilled=e;let n=[...r.watchers];r.watchers.clear();for(let r of n)re(r.deref(),t,e)};Promise.resolve(e.lost).then(t(!0),t(!1))}if(r.lost)return queueMicrotask(()=>re(t,r.lostInfo,r.lostFulfilled)),!0;if(r.watchers.add(te(t)),r.watchers.size>r.nextPruneSize){for(let e of r.watchers)e.deref()||r.watchers.delete(e);r.nextPruneSize=Math.max(ne,r.watchers.size*2)}return!0}var I=new WeakMap;function ie(e,t,n){if(!e?.lost?.then||!t||typeof t!=`object`||typeof n!=`function`)return!1;let r=te(t),i={info:null};Object.defineProperty(i,"notify",{value:e=>{let t=r.deref();t&&n(t,e)},writable:!0,configurable:!0,enumerable:!1});let a=I.get(t);return a||(a=[],I.set(t,a)),a.push(i),F(e,i)}var L=`peercompute.ulg.material-property-bank.warm-input.v0`,ae=`peercompute.ulg.material-property-bank.gpu-warm-input-table.v0`,oe=`peercompute.ulg.material-property-bank.particle-size-packing-table.v0`,R=Object.freeze([`materialId:f32`,`atomicNumber:f32`,`temperatureK:f32`,`pressurePa:f32`,`targetNeighborCount:f32`,`phaseCount:f32`,`baseColorSrgbR:f32`,`baseColorSrgbG:f32`,`baseColorSrgbB:f32`,`metalness:f32`,`roughness:f32`,`ior:f32`,`strictSourceOfTruth:f32`,`status:f32`,`pad0:f32`,`pad1:f32`]),z=Object.freeze([`roleId:f32`,`materialId:f32`,`temperatureK:f32`,`pressurePa:f32`,`particlesPerEdge:f32`,`spacingM:f32`,`volumeEquivalentParticleRadiusM:f32`,`restVolumeM3:f32`,`densityKgPerM3:f32`,`targetNeighborCount:f32`,`smoothingLengthM:f32`,`strictSourceOfTruth:f32`,`status:f32`,`crystalPackingFraction:f32`,`crystalCoordinationNumber:f32`,`crystalAtomsPerConventionalCell:f32`]),B=Object.freeze({ready:1,missingRoleWarmInput:255}),se=Object.freeze({drop:1,base:2}),ce=new Set([`precomputed-json-bank`,`reference-fallback`,`reduced-estimate`,`exact-constant`]);function V(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function le(e){return JSON.parse(JSON.stringify(e))}function H(e){let t=e?.roles||{};return Object.entries(t).filter(([,e])=>e?.schema===L).sort(([e],[t])=>String(e).localeCompare(String(t)))}function U(){return{schema:ae,status:`material-bank-gpu-warm-input-table-empty`,rowLayout:[...R],rowStrideFloats:R.length,rowStrideBytes:R.length*Float32Array.BYTES_PER_ELEMENT,rows:new Float32Array,rowCount:0,metadata:[],strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function ue(){return{schema:oe,status:`material-bank-particle-size-packing-empty`,rowLayout:[...z],rowStrideFloats:z.length,rowStrideBytes:z.length*Float32Array.BYTES_PER_ELEMENT,rows:new Float32Array,rowCount:0,metadata:[],strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function W(e){if(typeof e!=`string`)return null;let t=e.trim();return/^[A-Za-z]{1,3}$/.test(t)?`${t[0].toUpperCase()}${t.slice(1).toLowerCase()}`:t||null}function de(e){if(e?.schema!==`peercompute.ulg.material-property-bank.element.v0`)throw TypeError(`material property bank record has an unknown schema`);if(!Number.isInteger(e.atomicNumber)||e.atomicNumber<1||e.atomicNumber>118)throw RangeError(`material property bank record has invalid atomic number: ${e.atomicNumber}`);if(!Array.isArray(e.phases)||e.phases.length===0)throw Error(`${e.symbol||`element`} material property bank record has no phases`);if(!Array.isArray(e.provenance)||e.provenance.length===0)throw Error(`${e.symbol||`element`} material property bank record has no provenance`);for(let t of e.provenance){if(!ce.has(t.status))throw Error(`${e.symbol} material property bank provenance has unknown status: ${t.status}`);for(let n of[`family`,`source`,`method`,`units`,`referenceState`])if(typeof t[n]!=`string`||t[n].length===0)throw Error(`${e.symbol} material property bank provenance missing ${n}`)}return!0}function fe(e){if(e?.schema!==`peercompute.ulg.material-property-bank.element-crystal-structure.v0`)throw TypeError(`material crystal structure record has an unknown schema`);if(W(e.symbol)!==e.symbol)throw Error(`material crystal structure record has invalid symbol: ${e.symbol}`);if(e.phase!==`solid`)throw Error(`${e.symbol} material crystal structure has unsupported phase: ${e.phase}`);if(typeof e.structureKey!=`string`||e.structureKey.length===0)throw Error(`${e.symbol} material crystal structure has no structureKey`);let t=e.latticeConstants||{};for(let n of[`aAngstrom`,`bAngstrom`,`cAngstrom`,`alphaDeg`,`betaDeg`,`gammaDeg`])if(!Number.isFinite(Number(t[n]))||Number(t[n])<=0)throw Error(`${e.symbol} material crystal structure has invalid lattice constant ${n}`);let n=e.unitCell||{};for(let t of[`atomsPerConventionalCell`,`densityKgPerM3`])if(!Number.isFinite(Number(n[t]))||Number(n[t])<=0)throw Error(`${e.symbol} material crystal structure has invalid unit-cell ${t}`);if(!Number.isFinite(Number(n.packingFraction))||n.packingFraction<=0||n.packingFraction>1)throw Error(`${e.symbol} material crystal structure has invalid packingFraction`);let r=e.validity||{};for(let t of[`temperatureRangeK`,`pressureRangePa`]){let n=r[t];if(!Array.isArray(n)||n.length!==2||!n.every(e=>Number.isFinite(Number(e))))throw Error(`${e.symbol} material crystal structure has invalid ${t}`);if(Number(n[0])>Number(n[1]))throw Error(`${e.symbol} material crystal structure has descending ${t}`)}if(!Array.isArray(e.provenance)||e.provenance.length===0)throw Error(`${e.symbol} material crystal structure has no provenance`);for(let t of e.provenance){if(!ce.has(t.status))throw Error(`${e.symbol} material crystal structure provenance has unknown status: ${t.status}`);for(let n of[`family`,`source`,`method`,`units`,`referenceState`])if(typeof t[n]!=`string`||t[n].length===0)throw Error(`${e.symbol} material crystal structure provenance missing ${n}`)}return!0}function pe(e){if(e?.schema!==`peercompute.ulg.material-property-bank.elements.v0`)throw TypeError(`material property bank has an unknown schema`);if(!Number.isInteger(e.schemaVersion))throw RangeError(`material property bank schemaVersion must be an integer`);if(e.schemaVersion!==1)throw RangeError(`unsupported material property bank schemaVersion: ${e.schemaVersion}`);let t=(e.records||[]).map(e=>(de(e),le(e))),n=new Map,r=new Map;for(let e of t){if(n.has(e.symbol))throw Error(`duplicate material property bank symbol: ${e.symbol}`);if(r.has(e.atomicNumber))throw Error(`duplicate material property bank atomic number: ${e.atomicNumber}`);n.set(e.symbol,e),r.set(e.atomicNumber,e)}return{schema:e.schema,schemaVersion:e.schemaVersion,bankFamily:e.bankFamily,generatorFingerprint:e.generatorFingerprint,generatedAt:e.generatedAt||null,recordCount:t.length,records:t,bySymbol:n,byAtomicNumber:r,strictSourceOfTruth:!1,provenanceMode:`precomputed-json-bank-warm-input`}}function me(e){if(e?.schema!==`peercompute.ulg.material-property-bank.element-crystal-structures.v0`)throw TypeError(`material crystal structure bank has an unknown schema`);if(!Number.isInteger(e.schemaVersion))throw RangeError(`material crystal structure bank schemaVersion must be an integer`);if(e.schemaVersion!==1)throw RangeError(`unsupported material crystal structure bank schemaVersion: ${e.schemaVersion}`);let t=(e.records||[]).map(e=>(fe(e),le(e))),n=new Map,r=new Map;for(let e of t){if(r.has(e.structureKey))throw Error(`duplicate material crystal structure key: ${e.structureKey}`);let t=W(e.symbol),i=n.get(t)||[];i.push(e),n.set(t,i),r.set(e.structureKey,e)}for(let e of n.values())e.sort((e,t)=>String(e.structureKey).localeCompare(String(t.structureKey)));return{schema:e.schema,schemaVersion:e.schemaVersion,bankFamily:e.bankFamily,generatorFingerprint:e.generatorFingerprint,generatedAt:e.generatedAt||null,recordCount:t.length,records:t,bySymbol:n,byStructureKey:r,strictSourceOfTruth:!1,provenanceMode:`precomputed-json-bank-crystal-warm-input`}}function he(e,t){let n=e?.bySymbol instanceof Map?e:pe(e);return n.bySymbol.get(t)||n.bySymbol.get(W(t))||null}function ge(e,t,{phase:n=null}={}){let r=(e?.bySymbol instanceof Map&&e?.byStructureKey instanceof Map?e:me(e)).bySymbol.get(W(t))||[];return n?r.filter(e=>e.phase===n):r}function _e(e,{temperatureK:t=e?.referenceState?.temperatureK,pressurePa:n=e?.referenceState?.pressurePa,bankFamily:r=null,bankSchemaVersion:i=null,generatorFingerprint:a=null}={}){return de(e),{schema:L,status:`material-property-bank-warm-input-ready`,strictSourceOfTruth:!1,material:e.symbol,atomicNumber:e.atomicNumber,schemaVersion:1,bankFamily:r,bankSchemaVersion:i,bankRecordSchema:e.schema,temperatureK:V(t,e.referenceState.temperatureK),pressurePa:V(n,e.referenceState.pressurePa),phaseCount:e.phases.length,targetNeighborCount:e.mechanics.targetNeighborCount,spacingPolicy:e.mechanics.spacingPolicy||null,pbr:le(e.opticalPbr),provenance:{source:`precomputed-json-bank`,generatorFingerprint:a,entries:le(e.provenance)}}}function ve(e){if(e?.identityMode===`initial-bodies`||Array.isArray(e?.bodies))return Ee({initialBodies:e.bodies,materialPropertyBankWarmInputs:e});let t=H(e);if(t.length===0)return U();let n=[],r=[];for(let[e,i]of t){let t=i.pbr||{},a=Array.isArray(t.baseColorSrgb)?t.baseColorSrgb:[0,0,0];n.push(V(i.atomicNumber),V(i.atomicNumber),V(i.temperatureK),V(i.pressurePa),V(i.targetNeighborCount),V(i.phaseCount),V(a[0]),V(a[1]),V(a[2]),V(t.metalness),V(t.roughness),t.ior==null?1:V(t.ior,1),+(i.strictSourceOfTruth===!0),B.ready,0,0),r.push({role:e,material:i.material,requestedMaterial:i.requestedMaterial??null,materialId:i.atomicNumber,atomicNumber:i.atomicNumber,temperatureK:i.temperatureK,pressurePa:i.pressurePa,targetNeighborCount:i.targetNeighborCount,spacingPolicy:i.spacingPolicy??null,bankFamily:i.bankFamily??null,bankSchemaVersion:i.bankSchemaVersion??null,generatorFingerprint:i.provenance?.generatorFingerprint??null,strictSourceOfTruth:!1,status:`ready`})}return{schema:ae,status:`material-bank-gpu-warm-input-table-ready`,rowLayout:[...R],rowStrideFloats:R.length,rowStrideBytes:R.length*Float32Array.BYTES_PER_ELEMENT,rows:Float32Array.from(n),rowCount:n.length/R.length,metadata:r,strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function ye(e){if(Array.isArray(e?.bodies))return De({initialParticleSpacing:e});let t=e?.materialPropertyBankWarmInputs,n=H(t);if(n.length===0)return ue();let r=[],i=[],a=e?.materialPropertyCrystalStructureWarmInputs?.roles||{};for(let[t,o]of n){let n=e?.[t]||{},s=a[t]||null,c=s?.unitCell||{};r.push(se[t]??0,V(o.atomicNumber),V(o.temperatureK),V(o.pressurePa),V(n.particlesPerEdge),V(n.spacingM),V(n.volumeEquivalentParticleRadiusM),V(n.restVolumeM3),V(n.densityKgPerM3),V(o.targetNeighborCount),V(e?.smoothingLengthM),+(o.strictSourceOfTruth===!0),B.ready,V(c.packingFraction),V(c.coordinationNumber),V(c.atomsPerConventionalCell)),i.push({role:t,roleId:se[t]??0,material:o.material,requestedMaterial:o.requestedMaterial??null,materialId:o.atomicNumber,particlesPerEdge:V(n.particlesPerEdge),spacingM:V(n.spacingM),volumeEquivalentParticleRadiusM:V(n.volumeEquivalentParticleRadiusM),restVolumeM3:V(n.restVolumeM3),densityKgPerM3:V(n.densityKgPerM3),targetNeighborCount:o.targetNeighborCount,smoothingLengthM:V(e?.smoothingLengthM),crystalStructureKey:s?.structureKey??null,crystalStructureStatus:s?.status??null,crystalPackingFraction:V(c.packingFraction),crystalCoordinationNumber:V(c.coordinationNumber),crystalAtomsPerConventionalCell:V(c.atomsPerConventionalCell),strictSourceOfTruth:!1,status:`ready`})}return{schema:oe,status:`material-bank-particle-size-packing-ready`,rowLayout:[...z],rowStrideFloats:z.length,rowStrideBytes:z.length*Float32Array.BYTES_PER_ELEMENT,rows:Float32Array.from(r),rowCount:r.length/z.length,metadata:i,strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function be(e,t=null){let n=Array.isArray(e)?e:Array.isArray(e?.bodies)?e.bodies:Array.isArray(t?.bodies)?t.bodies:[],r=new Set,i=new Set;return n.map((e,t)=>{let n=String(e?.id??e?.bodyId??``).trim(),a=Math.round(V(e?.domainId,0));if(!n)throw TypeError(`initial body at index ${t} has no stable id`);if(!(a>0))throw RangeError(`initial body '${n}' has no positive domain id`);if(r.has(n))throw Error(`initial body id '${n}' is duplicated`);if(i.has(a))throw Error(`initial body domain id '${a}' is duplicated`);return r.add(n),i.add(a),{...e,id:n,domainId:a,bodyOrder:t,role:e?.legacyRole||n}})}function xe(e){let t=e?.byBodyId;return t instanceof Map?t:t&&typeof t==`object`?new Map(Object.entries(t)):new Map((e?.bodies||[]).map(e=>[String(e?.bodyId??e?.id??``).trim(),e]))}function Se(e,t){let n=e?.byBodyId;if(n instanceof Map&&n.has(t.id))return n.get(t.id);if(n&&typeof n==`object`&&n[t.id])return n[t.id];if(Array.isArray(e?.bodies)){let n=e.bodies.find(e=>String(e?.bodyId??e?.id??``).trim()===t.id);if(n)return n.warmInput??n}let r=e?.roles;return r&&typeof r==`object`?r[t.id]??r[`body:${t.id}`]??(t.legacyRole?r[t.legacyRole]:null)??null:null}function Ce({body:e,plan:t,warmInputs:n}){let r=t?.materialPropertyBankWarmInput??Se(n,e)??null;return r?.schema===`peercompute.ulg.material-property-bank.warm-input.v0`?r:null}function we({body:e,plan:t,crystalWarmInputs:n}){return t?.materialPropertyCrystalStructureWarmInput??Se(n,e)??null}function Te(e){if(!Array.isArray(e)||e.length!==3)return V(e,0);let t=e.reduce((e,t)=>e*Math.max(0,V(t,0)),1);return t>0?Math.cbrt(t):0}function Ee({initialBodies:e=null,initialParticleSpacing:t=null,materialPropertyBankWarmInputs:n=t?.materialPropertyBankWarmInputs??null}={}){let r=be(e,t),i=xe(t),a=r.map(e=>({body:e,warmInput:Ce({body:e,plan:i.get(e.id),warmInputs:n})})).filter(e=>e.warmInput);if(a.length===0)return U();let o=[],s=[];for(let{body:e,warmInput:t}of a){let n=t.pbr||{},r=Array.isArray(n.baseColorSrgb)?n.baseColorSrgb:[0,0,0];o.push(V(t.atomicNumber),V(t.atomicNumber),V(t.temperatureK),V(t.pressurePa),V(t.targetNeighborCount),V(t.phaseCount),V(r[0]),V(r[1]),V(r[2]),V(n.metalness),V(n.roughness),n.ior==null?1:V(n.ior,1),+(t.strictSourceOfTruth===!0),B.ready,0,0),s.push({role:e.role,bodyId:e.id,domainId:e.domainId,bodyOrder:e.bodyOrder,material:t.material,requestedMaterial:t.requestedMaterial??e.material??null,materialId:t.atomicNumber,atomicNumber:t.atomicNumber,temperatureK:t.temperatureK,pressurePa:t.pressurePa,targetNeighborCount:t.targetNeighborCount,spacingPolicy:t.spacingPolicy??null,bankFamily:t.bankFamily??null,bankSchemaVersion:t.bankSchemaVersion??null,generatorFingerprint:t.provenance?.generatorFingerprint??null,identityAuthority:`initial-body-domain-id`,strictSourceOfTruth:!1,status:`ready`})}return{schema:ae,status:`material-bank-gpu-warm-input-table-ready`,rowLayout:[...R],rowStrideFloats:R.length,rowStrideBytes:R.length*Float32Array.BYTES_PER_ELEMENT,rows:Float32Array.from(o),rowCount:o.length/R.length,metadata:s,identityMode:`initial-bodies`,strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function De({initialBodies:e=null,initialParticleSpacing:t=null,materialPropertyBankWarmInputs:n=t?.materialPropertyBankWarmInputs??null,materialPropertyCrystalStructureWarmInputs:r=t?.materialPropertyCrystalStructureWarmInputs??null}={}){let i=be(e,t),a=xe(t),o=i.map(e=>{let t=a.get(e.id);if(!t)throw Error(`initial body '${e.id}' has no particle plan`);return{body:e,plan:t,warmInput:Ce({body:e,plan:t,warmInputs:n}),crystalWarmInput:we({body:e,plan:t,crystalWarmInputs:r})}}).filter(e=>e.warmInput);if(o.length===0)return ue();let s=[],c=[];for(let{body:e,plan:n,warmInput:r,crystalWarmInput:i}of o){let a=i?.unitCell||{},o=Array.isArray(n.particlesPerEdge)?n.particlesPerEdge.map(e=>Math.max(0,Math.round(V(e,0)))):[V(n.particlesPerEdge,0)],l=Array.isArray(n.spacingByAxisM)?n.spacingByAxisM.map(e=>V(e,0)):[],u=V(n.representativeCellPitchM??n.spacingM,0),d=V(n.volumeEquivalentParticleRadiusM??n.visualParticleRadiusM,0),f=V(n.targetNeighborCount,V(r.targetNeighborCount,0)),p=V(t?.smoothingLengthM,V(n.targetSmoothingLengthM,0));s.push(e.domainId,V(r.atomicNumber),V(r.temperatureK,n.temperatureK),V(r.pressurePa,n.pressurePa),Te(o),u,d,V(n.restVolumeM3??n.visualRestVolumeM3),V(n.densityKgPerM3),f,p,+(r.strictSourceOfTruth===!0),B.ready,V(a.packingFraction),V(a.coordinationNumber),V(a.atomsPerConventionalCell)),c.push({role:e.role,roleId:e.domainId,bodyId:e.id,domainId:e.domainId,bodyOrder:e.bodyOrder,material:r.material,requestedMaterial:r.requestedMaterial??e.material??null,materialId:r.atomicNumber,particlesPerEdge:o,representativeParticlesPerEdge:Te(o),particleCount:V(n.particleCount),spacingM:u,spacingByAxisM:l,volumeEquivalentParticleRadiusM:d,restVolumeM3:V(n.restVolumeM3??n.visualRestVolumeM3),mechanicsRestVolumeM3:V(n.mechanicsRestVolumeM3,n.continuumCellVolumeM3),densityKgPerM3:V(n.densityKgPerM3),targetNeighborCount:f,smoothingLengthM:p,crystalStructureKey:i?.structureKey??null,crystalStructureStatus:i?.status??null,crystalPackingFraction:V(a.packingFraction),crystalCoordinationNumber:V(a.coordinationNumber),crystalAtomsPerConventionalCell:V(a.atomsPerConventionalCell),identityAuthority:`initial-body-domain-id`,strictSourceOfTruth:!1,status:`ready`})}return{schema:oe,status:`material-bank-particle-size-packing-ready`,rowLayout:[...z],rowStrideFloats:z.length,rowStrideBytes:z.length*Float32Array.BYTES_PER_ELEMENT,rows:Float32Array.from(s),rowCount:s.length/z.length,metadata:c,identityMode:`initial-bodies`,strictSourceOfTruth:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}var Oe=l.length,ke=i.length,Ae=u.length,G=f.length,je=l,Me=i,Ne=u,Pe=f,Fe=`peercompute.ulg.optical-material-bank-pbr-warm-input-consumer.v0`,Ie=new Float32Array(ke),Le=`
struct OpticalMaterialRecord {
  material_id: f32,
  phase_id: f32,
  spectral_offset: f32,
  spectral_count: f32,
  base_color_linear: vec3<f32>,
  metalness: f32,
  roughness: f32,
  transmission: f32,
  opacity: f32,
  ior: f32,
  attenuation_linear: vec3<f32>,
  attenuation_distance_m: f32,
  absorption_coefficient_per_m: f32,
  scattering_coefficient_per_m: f32,
  render_model_id: f32,
  vertex_color_policy_id: f32,
  optical_depth: f32,
  blocked: f32,
  status: f32,
  optical_state_id: f32,
};

struct OpticalSpectralSample {
  wavelength_nm: f32,
  reflectance: f32,
  transmittance: f32,
  absorption_coefficient_per_m: f32,
  scattering_coefficient_per_m: f32,
  n: f32,
  k: f32,
  pad0: f32,
};
`,Re={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},ze={READ:globalThis.GPUMapMode?.READ??1},Be=Object.freeze({unknown:0,solid:1,liquid:2,gas:3,plasma:4}),Ve=Object.freeze({"material-pbr":1,"particle-diagnostic":2,blocked:255}),He=Object.freeze({"conductor-drude-lorentz-relativistic-interband":1,"molecular-transparent-beer-lambert-pbr":2,"molecular-vapor-transparent-spectrum":3,"molecular-gap-pbr":4,"rayleigh-gas-transparent-spectrum":5,"conductor-drude-free-electron":6,"molecular-condensed-droplet-scattering-pbr":7,"conductor-reference-complex-index":8,"molecular-gas-reference-cross-section-pbr":9,"molecular-gas-electronic-band-absorption-pbr":10,"blocked-missing-optical-closure":255});function K(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function Ue(e,t=0){let n=Number(e);return Number.isFinite(Math.fround(n))?n:t}function We(e){let t=Math.max(0,Math.min(1,K(e)));return t<=.04045?t/12.92:((t+.055)/1.055)**2.4}function Ge(e,t=[0,0,0]){let n=Array.isArray(e)?e:t;return[We(n[0]),We(n[1]),We(n[2])]}function Ke(e){return Be[e]??Be.unknown}function qe(e,t){return e[t]??0}function Je(e){return typeof e==`string`?e:e?.material||e?.renderKey||null}function Ye(e){return typeof e!=`string`||e.length===0?null:`${e[0].toUpperCase()}${e.slice(1).toLowerCase()}`}function Xe(e){let t=2166136261;for(let n of String(e))t^=n.charCodeAt(0),t=Math.imul(t,16777619)>>>0;return 1e3+t%8e6}function Ze(e){let t=Number(e);return Number.isFinite(t)?t.toPrecision(10):String(e??`null`)}function Qe(e){if(!e||typeof e!=`object`)return`default`;let t=Object.keys(e).filter(t=>e[t]!=null).sort().map(t=>{let n=e[t];return n&&typeof n==`object`?`${t}:{${Qe(n)}}`:`${t}:${Ze(n)}`});return t.length>0?t.join(`|`):`default`}function $e(e){let t=Qe(e);return t==="default"?0:Xe(`optical-state:${t}`)}function et(e){let t=Ye(e);return(t?D(t):null)??Xe(String(e||`unknown`).toLowerCase())}function tt(e){return typeof e==`string`?`unknown`:e?.phase||`unknown`}function nt(e){return typeof e==`object`&&e&&e.opticalState||null}function rt(e,t=nt(e)){let n=typeof e==`object`&&e?Number(e.opticalStateId):NaN;return Number.isFinite(n)?n:$e(t)}function it(e){return[K(e?.wavelengthNm),K(e?.reflectance),K(e?.transmittance),K(e?.absorptionCoefficientPerM),K(e?.scatteringCoefficientPerM),K(e?.n),K(e?.k),0]}function at(e,t){if(t.length!==Oe)throw Error(`Optical GPU record must be ${Oe} floats`);e.push(...t)}function ot(e){return R.findIndex(t=>String(t).split(`:`)[0]===e)}var st=Object.freeze({materialId:ot(`materialId`),baseColorSrgbR:ot(`baseColorSrgbR`),baseColorSrgbG:ot(`baseColorSrgbG`),baseColorSrgbB:ot(`baseColorSrgbB`),metalness:ot(`metalness`),roughness:ot(`roughness`),ior:ot(`ior`),strictSourceOfTruth:ot(`strictSourceOfTruth`),status:ot(`status`)});function ct(e,t,n,r=0){let i=st[n];return i>=0?K(e[t+i],r):r}function lt(e=null){let t=new Map,n=new Map;if(e?.schema!==`peercompute.ulg.material-property-bank.gpu-warm-input-table.v0`)return{byMaterialId:t,byMaterialKey:n,sourceRowCount:0};let r=e.rows instanceof Float32Array?e.rows:new Float32Array,i=Math.max(1,Math.round(K(e.rowStrideFloats,R.length))),a=Math.max(0,Math.min(Math.round(K(e.rowCount,0)),Math.floor(r.length/i)));for(let o=0;o<a;o+=1){let a=o*i,s=e.metadata?.[o]||{},c=ct(r,a,`status`,s.status===`ready`?B.ready:0);if(Math.round(c)!==B.ready)continue;let l=ct(r,a,`materialId`,s.materialId),u={schema:`peercompute.ulg.optical-material-bank-pbr-warm-input-row.v0`,status:`ready`,rowIndex:o,role:s.role??null,material:s.material??null,requestedMaterial:s.requestedMaterial??null,materialId:l,atomicNumber:s.atomicNumber??l,temperatureK:s.temperatureK??null,pressurePa:s.pressurePa??null,baseColorSrgb:[ct(r,a,`baseColorSrgbR`),ct(r,a,`baseColorSrgbG`),ct(r,a,`baseColorSrgbB`)],metalness:ct(r,a,`metalness`),roughness:ct(r,a,`roughness`),ior:ct(r,a,`ior`,1),strictSourceOfTruth:ct(r,a,`strictSourceOfTruth`)===1,bankFamily:s.bankFamily??null,bankSchemaVersion:s.bankSchemaVersion??null,generatorFingerprint:s.generatorFingerprint??null};Number.isFinite(l)&&t.set(l,u);for(let e of[s.material,s.requestedMaterial]){let t=String(e||``).toLowerCase();t&&n.set(t,u)}}return{byMaterialId:t,byMaterialKey:n,sourceRowCount:a}}function ut({material:e,materialId:t},n){return n.byMaterialId.get(t)||n.byMaterialKey.get(String(e||``).toLowerCase())||null}function dt(e){if(!Array.isArray(e)||e.length<3)return null;let t=e.slice(0,3).map(e=>K(e,NaN));return t.every(Number.isFinite)?t.map(e=>Math.max(0,Math.min(1,e))):null}function ft(e,t=null){let n=dt(e.baseColorSrgb)||[1,1,1],r=e.ior==null?1:K(e.ior,1);return{source:`closure-derived-optical-pbr`,baseColorSrgb:n,metalness:K(e.metalness),roughness:K(e.roughness,.5),ior:r,closureBaseColorSrgb:n,closureMetalness:K(e.metalness),closureRoughness:K(e.roughness,.5),closureIor:e.ior==null?1:K(e.ior,1)}}function pt({table:e=null,matchedRecordCount:t=0}={}){let n=e?.schema===`peercompute.ulg.material-property-bank.gpu-warm-input-table.v0`?Math.max(0,Math.round(K(e.rowCount,0))):0,r=Math.max(0,Math.round(K(t,0)));return{schema:Fe,status:n<=0?`no-material-bank-pbr-warm-input-table`:r>0?`optical-gpu-table-annotated-with-material-bank-pbr-warm-inputs`:`material-bank-pbr-warm-inputs-not-matched-to-optical-records`,sourceSchema:e?.schema??null,sourceRowCount:n,matchedRecordCount:r,consumer:`optical-gpu-table`,consumedAs:r>0?`non-authoritative-pbr-warm-input-metadata-only-alongside-closure-derived-optical-rows`:`non-authoritative-pbr-warm-input-metadata-before-closure-derived-optical-rows`,strictSourceOfTruth:!1,shaderBound:!1,scientificValidation:!1,materialValidation:!1,fullPhysicsValidation:!1}}function mt(e,{shaderBound:t=!1,shaderBinding:n=null,shaderRowCount:r=0,bufferSource:i=null}={}){let a=e?.materialPropertyBankPbrWarmInputConsumer??pt(),o=Math.max(0,Math.round(K(r,0))),s=t===!0&&o>0;return{...a,status:s?`optical-material-bank-pbr-warm-inputs-bound-in-shader`:a.status,consumedAs:s?`non-authoritative-shader-bound-display-pbr-warm-input-over-closure-derived-optical-rows`:a.consumedAs,shaderBound:s,shaderBinding:s?n:null,shaderRowCount:s?o:0,bufferSource:s?i:null}}function ht(e,{materialProperties:t={},pathLengthM:n=.25,materialPropertyBankGpuWarmInputTable:r=null}={}){if(!Array.isArray(e))throw TypeError(`buildOpticalGpuTable requires an array of material/phase descriptors`);let i=[],a=[],o=[],s=new Map,c=new Map,l=lt(r),u=0,f=e=>(s.has(e)||s.set(e,et(e)),s.get(e));for(let r of e){let e=Je(r);if(!e)continue;let s=tt(r),d=nt(r),p=Qe(d),m=Number(r?.pathLengthM),h=Number.isFinite(m)&&m>0?m:n,g=rt(r,d),_=`${e}|${s}|${g}`,v=c.get(_);if(v!=null){if(v.opticalStateKey!==p)throw Error(`conflicting optical states share GPU binding ${_}; assign distinct stable opticalStateId values`);if(v.pathLengthM!==h)throw Error(`conflicting optical path lengths share GPU binding ${_}; assign distinct stable opticalStateId values`);continue}c.set(_,{opticalStateKey:p,pathLengthM:h});let y=T({material:e,phase:s,properties:typeof r==`object`&&r?.properties?r.properties:t[e],pathLengthM:h,opticalState:d}),b=f(e),x=ut({material:e,materialId:b},l);x&&(u+=1);let S=ft(y,x),C=a.length/ke;for(let e of y.spectralSamples||[])a.push(...it(e));let w=a.length/ke-C,E=Ge(S.baseColorSrgb),D=Ge(y.attenuationColor,[1,1,1]),O=Math.max(K(y.scatteringCoefficientPerM),K(y.condensationScatter),K(y.internalScatter));at(i,[b,Ke(s),C,w,E[0],E[1],E[2],K(S.metalness),K(S.roughness),K(y.transmission),K(y.opacity),K(S.ior,1),D[0],D[1],D[2],Ue(y.attenuationDistanceM,0x56bc75e2d63100000),K(y.absorptionCoefficientPerM),O,qe(He,y.renderModel),qe(Ve,y.vertexColorPolicy),K(y.opticalDepth),+!!y.blocked,y.provenance?.status===`blocked`?255:1,g]),o.push({material:e,phase:s,opticalState:d?{...d}:null,opticalStateKey:p,opticalStateId:g,pathLengthM:h,pathLengthSource:Number.isFinite(m)&&m>0?r?.pathLengthSource||`descriptor`:`table-default`,materialId:b,phaseId:Ke(s),recordIndex:o.length,spectralOffset:C,spectralCount:w,renderModel:y.renderModel,renderModelId:qe(He,y.renderModel),vertexColorPolicy:y.vertexColorPolicy,vertexColorPolicyId:qe(Ve,y.vertexColorPolicy),blocked:y.blocked===!0,provenance:y.provenance||null,baseColorSrgb:[...S.baseColorSrgb],closureBaseColorSrgb:[...S.closureBaseColorSrgb],displayPbrSource:S.source,displayPbr:{source:S.source,baseColorSrgb:[...S.baseColorSrgb],metalness:S.metalness,roughness:S.roughness,ior:S.ior},closurePbr:{baseColorSrgb:[...S.closureBaseColorSrgb],metalness:S.closureMetalness,roughness:S.closureRoughness,ior:S.closureIor},materialPropertyBankPbrWarmInput:x,materialPropertyBankPbrWarmInputStatus:x?`material-bank-pbr-warm-input-attached`:`no-material-bank-pbr-warm-input`})}let p=pt({table:r,matchedRecordCount:u}),m=r?.schema===`peercompute.ulg.material-property-bank.gpu-warm-input-table.v0`&&r.rows instanceof Float32Array?new Float32Array(r.rows):new Float32Array,h=Math.max(0,Math.round(K(r?.rowStrideFloats,R.length)));return{schema:d,status:`cpu-derived-gpu-buffer-ready`,recordLayout:[...je],spectralSampleLayout:[...Me],recordStrideFloats:Oe,spectralSampleStrideFloats:ke,recordStrideBytes:Oe*Float32Array.BYTES_PER_ELEMENT,spectralSampleStrideBytes:ke*Float32Array.BYTES_PER_ELEMENT,wgslStructs:Le,records:Float32Array.from(i),spectralSamples:Float32Array.from(a),recordCount:o.length,spectralSampleCount:a.length/ke,materialPropertyBankPbrWarmInputConsumer:p,materialPropertyBankPbrWarmInputRowCount:p.sourceRowCount,materialPropertyBankPbrWarmInputRows:m,materialPropertyBankPbrWarmInputRowStrideFloats:h,materialPropertyBankPbrWarmInputMatchedRecordCount:p.matchedRecordCount,materialMap:[...s.entries()].map(([e,t])=>({material:e,materialId:t})),recordMetadata:o,colorSpace:`linear-rgb-from-display-pbr-srgb`,scientificValidation:!1,fullPhysicsValidation:!1}}function gt(e,t){let n=t*Oe;return e.records.slice(n,n+Oe)}function _t(e){let t=nt(e);return{material:Je(e),phase:tt(e),opticalState:t,opticalStateKey:Qe(t),opticalStateId:rt(e,t)}}function vt(e,t){if(e?.schema!==`peercompute.ulg.optical-gpu-table.v0`)throw TypeError(`buildOpticalGpuLookupQueries requires an optical GPU table`);if(!Array.isArray(t))throw TypeError(`buildOpticalGpuLookupQueries requires an array of descriptors`);let n=new Map(e.materialMap.map(e=>[e.material,e.materialId])),r=[],i=[];for(let e of t){let{material:t,phase:a,opticalState:o,opticalStateKey:s,opticalStateId:c}=_t(e),l=n.get(t)??0,u=Ke(a);r.push(l,u,c,0),i.push({material:t,phase:a,opticalState:o,opticalStateKey:s,opticalStateId:c,materialId:l,phaseId:u})}return{schema:o,queryLayout:[...Ne],outputLayout:[...Pe],queryStrideFloats:Ae,outputStrideFloats:G,queries:Float32Array.from(r),queryCount:t.length,metadata:i,scientificValidation:!1,fullPhysicsValidation:!1}}function yt(e,t){if(e?.schema!==`peercompute.ulg.optical-gpu-table.v0`)throw TypeError(`sampleOpticalGpuTableCpu requires an optical GPU table`);if(t?.schema!==`peercompute.ulg.optical-gpu-lookup.v0`)throw TypeError(`sampleOpticalGpuTableCpu requires lookup queries`);let n=new Float32Array(t.queryCount*G);for(let r=0;r<t.queryCount;r+=1){let i=r*Ae,a=t.queries[i],o=t.queries[i+1],s=t.queries[i+2],c=-1;for(let t=0;t<e.recordCount;t+=1){let i=gt(e,t);if(i[0]===a&&i[1]===o&&i[23]===s){c=t;let e=r*G;n.set([i[4],i[5],i[6],i[10],i[7],i[8],i[9],i[11],i[18],i[19],i[22],t,i[20],i[17],i[16],i[23]],e);break}}c<0&&n.set([0,0,0,0,0,0,0,1,0,0,255,-1,0,0,0,s],r*G)}return{schema:o,backend:`cpu-reference`,outputLayout:[...Pe],outputStrideFloats:G,queryCount:t.queryCount,outputs:n,scientificValidation:!1,fullPhysicsValidation:!1}}function bt({cpuReference:e,gpuResult:t,tolerance:n=1e-6}={}){let r=e?.outputs,i=t?.outputs;if(!(r instanceof Float32Array)||!(i instanceof Float32Array))return{schema:_,status:`fail`,tolerance:n,maxOutputAbs:1/0,lengthMismatch:!0,cpuBackend:e?.backend||null,gpuBackend:t?.backend||null,reason:`missing lookup output buffers`,scientificValidation:!1,fullPhysicsValidation:!1};let a=Math.min(r.length,i.length),o=0;for(let e=0;e<a;e+=1)o=Math.max(o,Math.abs(r[e]-i[e]));let s=r.length!==i.length;return{schema:_,status:!s&&o<=n?`pass`:`fail`,tolerance:n,maxOutputAbs:o,lengthMismatch:s,outputCount:r.length,cpuBackend:e.backend,gpuBackend:t.backend,scientificValidation:!1,fullPhysicsValidation:!1}}function xt(e,t=null){let n=e?.outputs;if(!(n instanceof Float32Array))throw TypeError(`decodeOpticalGpuLookupOutputRows requires Float32Array lookup outputs`);let r=e.queryCount??t?.queryCount??n.length/G,i=[];for(let e=0;e<r;e+=1){let r=e*G;i.push({queryIndex:e,material:t?.metadata?.[e]?.material??null,phase:t?.metadata?.[e]?.phase??null,opticalState:t?.metadata?.[e]?.opticalState??null,opticalStateKey:t?.metadata?.[e]?.opticalStateKey??null,opticalStateId:t?.metadata?.[e]?.opticalStateId??null,materialId:t?.metadata?.[e]?.materialId??null,phaseId:t?.metadata?.[e]?.phaseId??null,baseColorLinear:[n[r],n[r+1],n[r+2]],opacity:n[r+3],metalness:n[r+4],roughness:n[r+5],transmission:n[r+6],ior:n[r+7],renderModelId:n[r+8],vertexColorPolicyId:n[r+9],status:n[r+10],recordIndex:n[r+11],opticalDepth:n[r+12],scatteringCoefficientPerM:n[r+13],absorptionCoefficientPerM:n[r+14],outputOpticalStateId:n[r+15]})}return i}function St(e,{cpuReference:t=null,gpuResult:n=null,webgpuStatus:r,webgpuParity:i=null}={}){return{schema:m,lookupResultSchema:e?.schema||`peercompute.ulg.optical-gpu-lookup.v0`,backend:e?.backend||`cpu-reference`,outputLayout:[...Pe],outputStrideFloats:G,queryCount:e?.queryCount??0,outputs:e?.outputs??new Float32Array,materialPropertyBankPbrWarmInputConsumer:e?.materialPropertyBankPbrWarmInputConsumer??null,materialPropertyBankPbrWarmInputRowCount:e?.materialPropertyBankPbrWarmInputRowCount??0,materialPropertyBankPbrWarmInputMatchedRecordCount:e?.materialPropertyBankPbrWarmInputMatchedRecordCount??0,cpuReference:t,gpuResult:n,webgpuStatus:r,webgpuParity:i,scientificValidation:!1,fullPhysicsValidation:!1}}function Ct(e){return e?.reason||e?.message||`device lost`}function wt(e,t){e?.lost?.then&&e.lost.then(e=>{t(e)}).catch(e=>{t(e)})}async function Tt(e=globalThis.navigator,{onDeviceLost:t=null,timestampProfilingRequested:n=!1}={}){if(!e?.gpu)return{status:`blocked-webgpu-unavailable`,reason:`navigator.gpu unavailable`,device:null};let r=await e.gpu.requestAdapter();if(!r)return{status:`blocked-webgpu-unavailable`,reason:`requestAdapter returned null`,device:null};let{requiredLimits:i,adapterLimits:a,storageBindingTier:o}=b(r),s=Number(r?.limits?.maxStorageBuffersPerShaderStage);if(Number.isFinite(s)&&s>0&&s<8)return{status:`blocked-webgpu-resident-storage-limit`,reason:`resident WebGPU requires at least 8 storage buffers per shader stage; adapter exposes ${a.maxStorageBuffersPerShaderStage||0}`,device:null,requiredLimits:i,storageBindingTier:`blocked`,requiredFeatures:[],adapterFeatures:[],enabledFeatures:[],timestampProfilingRequested:n===!0,timestampQuerySupported:!1,timestampQueryStatus:`not-requested-adapter-limit-blocked`,adapterLimits:a};let c=C(r,{timestampProfilingRequested:n}),l=x(r,{timestampProfilingRequested:n}),u;try{u=await r.requestDevice(l)}catch(e){if(l?.requiredLimits){let e={...l};delete e.requiredLimits,u=await r.requestDevice(Object.keys(e).length>0?e:void 0)}else throw e}y(u,{label:`optical-resident-sph`}),typeof t==`function`&&wt(u,t);let d=Number(u?.limits?.maxStorageBuffersPerShaderStage??a.maxStorageBuffersPerShaderStage??i.maxStorageBuffersPerShaderStage);return u?.limits&&typeof globalThis==`object`&&(globalThis.__ulgActiveWebGpuLimits=u.limits),{status:`webgpu-device-ready`,reason:`device acquired`,device:u,requiredLimits:i,storageBindingTier:S(d||o),requiredFeatures:[...c.requiredFeatures],adapterFeatures:[...c.adapterFeatures],enabledFeatures:u?.features?[...u.features].map(e=>String(e)):[],timestampProfilingRequested:n===!0,timestampQuerySupported:c.timestampQuerySupported,timestampQueryStatus:c.timestampQueryStatus,adapterLimits:{...a}}}function Et(e,t,n){let r=Math.max(16,n.byteLength),i=e.createBuffer({label:t,size:r,usage:Re.STORAGE|Re.COPY_DST});try{n.byteLength>0&&e.queue.writeBuffer(i,0,n)}catch(e){throw i?.destroy?.(),e}return i}function Dt(e,t){if(!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`uploadOpticalGpuTable requires a WebGPU-like device with queue.writeBuffer`);if(t?.schema!==`peercompute.ulg.optical-gpu-table.v0`)throw TypeError(`uploadOpticalGpuTable requires a table from buildOpticalGpuTable`);let n=t.spectralSamples.length>=ke?t.spectralSamples:Ie,r=Math.max(16,t.records.byteLength),i=Math.max(16,n.byteLength),o=null,s=null;try{return o=Et(e,`ulg-optical-material-records`,t.records),s=Et(e,`ulg-optical-spectral-samples`,n),{schema:a,tableSchema:t.schema,recordCount:t.recordCount,spectralSampleCount:t.spectralSampleCount,recordStrideBytes:t.recordStrideBytes,spectralSampleStrideBytes:t.spectralSampleStrideBytes,recordsBuffer:o,recordsBufferByteLength:r,spectralSamplesBuffer:s,spectralSamplesBufferByteLength:i,scientificValidation:!1,fullPhysicsValidation:!1}}catch(e){throw o?.destroy?.(),s?.destroy?.(),e}}function Ot({recordCount:e,queryCount:t,materialBankPbrWarmInputRowCount:n=0}){let r=new ArrayBuffer(16),i=new DataView(r);return i.setUint32(0,e,!0),i.setUint32(4,t,!0),i.setUint32(8,Math.max(0,Math.round(K(n,0))),!0),i.setUint32(12,0,!0),r}function kt(e,t){let n=t?.materialPropertyBankPbrWarmInputRows,r=Math.max(0,Math.round(K(t?.materialPropertyBankPbrWarmInputRowCount,0)));if(n?.byteLength>0&&r>0){let t=Et(e,`ulg-optical-material-bank-pbr-warm-input-rows`,n);return{buffer:t,rowCount:r,bufferSource:`optical-gpu-table`,destroy(){t.destroy?.()}}}let i=Et(e,`ulg-optical-material-bank-pbr-warm-input-rows-empty`,new Float32Array);return{buffer:i,rowCount:0,bufferSource:`empty`,destroy(){i.destroy?.()}}}async function At({device:e,table:t,lookup:n}){if(!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`runOpticalGpuLookup requires a WebGPU-like device with queue.writeBuffer`);if(t?.schema!==`peercompute.ulg.optical-gpu-table.v0`)throw TypeError(`runOpticalGpuLookup requires an optical GPU table`);if(n?.schema!==`peercompute.ulg.optical-gpu-lookup.v0`)throw TypeError(`runOpticalGpuLookup requires lookup queries`);let r=n.queryCount*G*Float32Array.BYTES_PER_ELEMENT,i=Math.max(16,r),a=Et(e,`ulg-optical-lookup-records`,t.records),s=Et(e,`ulg-optical-lookup-queries`,n.queries),c=kt(e,t),l=e.createBuffer({label:`ulg-optical-lookup-outputs`,size:i,usage:Re.STORAGE|Re.COPY_SRC}),u=e.createBuffer({label:`ulg-optical-lookup-params`,size:16,usage:Re.UNIFORM|Re.COPY_DST}),d=e.createBuffer({label:`ulg-optical-lookup-readback`,size:i,usage:Re.MAP_READ|Re.COPY_DST});try{e.queue.writeBuffer(u,0,Ot({recordCount:t.recordCount,queryCount:n.queryCount,materialBankPbrWarmInputRowCount:c.rowCount}));let{pipeline:i,bindGroupLayout:f}=A(e,{label:`ulg-optical-lookup`,module:e.createShaderModule({code:v}),entryPoint:`main`,bindings:[M(0,`read-only-storage`),M(1,`read-only-storage`),M(2,`storage`),M(3,`uniform`),M(4,`read-only-storage`)]}),p=e.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:s}},{binding:2,resource:{buffer:l}},{binding:3,resource:{buffer:u}},{binding:4,resource:{buffer:c.buffer}}]}),m=e.createCommandEncoder(),h=m.beginComputePass();h.setPipeline(i),h.setBindGroup(0,p),h.dispatchWorkgroups(Math.max(1,Math.ceil(n.queryCount/64))),h.end(),m.copyBufferToBuffer(l,0,d,0,Math.max(4,r)),e.queue.submit([m.finish()]),await d.mapAsync(ze.READ);let g=new Float32Array(d.getMappedRange()).slice(0,n.queryCount*G);return d.unmap(),{schema:o,backend:`webgpu`,outputLayout:[...Pe],outputStrideFloats:G,queryCount:n.queryCount,outputs:g,materialPropertyBankPbrWarmInputConsumer:mt(t,{shaderBound:c.rowCount>0,shaderBinding:4,shaderRowCount:c.rowCount,bufferSource:c.bufferSource}),materialPropertyBankPbrWarmInputRowCount:t.materialPropertyBankPbrWarmInputRowCount??0,materialPropertyBankPbrWarmInputMatchedRecordCount:t.materialPropertyBankPbrWarmInputMatchedRecordCount??0,scientificValidation:!1,fullPhysicsValidation:!1}}finally{a.destroy?.(),s.destroy?.(),c.destroy?.(),l.destroy?.(),u.destroy?.(),d.destroy?.()}}async function jt({table:e,lookup:t,cpuReference:n=null,preferWebGpu:r=!1,navigatorRef:i=globalThis.navigator,device:a=null,deviceResult:o=null,parityTolerance:s=1e-6,onDeviceLost:c=null,webGpuRunner:l=At}={}){let u=n||yt(e,t);if(!r)return St(u,{cpuReference:u,webgpuStatus:{status:`not-requested`,reason:`WebGPU optical lookup path not requested`}});try{let n={info:null},r=a?{status:`webgpu-device-ready`,reason:`provided device`,device:a}:o||await Tt(i);if(r.device&&F(r.device,n,c),!r.device)return St(u,{cpuReference:u,webgpuStatus:{status:r.status,reason:r.reason,fallback:`cpu-reference`}});if(await Promise.resolve(),n.info)return St(u,{cpuReference:u,webgpuStatus:{status:`webgpu-device-lost-fallback`,reason:Ct(n.info),fallback:`cpu-reference`}});let d=await l({device:r.device,table:e,lookup:t});if(await Promise.resolve(),n.info)return St(u,{cpuReference:u,gpuResult:d,webgpuStatus:{status:`webgpu-device-lost-fallback`,reason:Ct(n.info),fallback:`cpu-reference`}});let f=bt({cpuReference:u,gpuResult:d,tolerance:s});return f.status===`pass`?St(d,{cpuReference:u,gpuResult:d,webgpuStatus:{status:`webgpu-executed`,reason:`CPU/WebGPU optical lookup parity passed`},webgpuParity:f}):St(u,{cpuReference:u,gpuResult:d,webgpuStatus:{status:`webgpu-parity-failed`,reason:`CPU/WebGPU optical lookup parity exceeded tolerance`,fallback:`cpu-reference`},webgpuParity:f})}catch(e){return St(u,{cpuReference:u,webgpuStatus:{status:`webgpu-error-fallback`,reason:e instanceof Error?e.message:String(e),fallback:`cpu-reference`}})}}var Mt=Uint32Array.from([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function q(e,t){return e>>>t|e<<32-t}var Nt=new Uint32Array(64),Pt=null,Ft=null,It=new Uint8Array(4096),Lt=new DataView(It.buffer);function Rt(e){let t=globalThis.TextEncoder;return(t!==Pt||!Ft)&&(Pt=t,Ft=new t),Ft.encode(e)}function zt(e){if(It.length<e){let t=It.length;for(;t<e;)t*=2;It=new Uint8Array(t),Lt=new DataView(It.buffer)}return It}function Bt(e){return e.toString(16).padStart(8,`0`)}function Vt(e){let t=e.length,n=t*8,r=Math.ceil((t+9)/64)*64,i=zt(r);i.set(e,0),i.fill(0,t,r),i[t]=128;let a=Lt;a.setUint32(r-8,Math.floor(n/4294967296)),a.setUint32(r-4,n>>>0);let o=1779033703,s=3144134277,c=1013904242,l=2773480762,u=1359893119,d=2600822924,f=528734635,p=1541459225,m=Nt;for(let e=0;e<r;e+=64){for(let t=0;t<16;t+=1)m[t]=a.getUint32(e+t*4);for(let e=16;e<64;e+=1){let t=m[e-15],n=m[e-2],r=q(t,7)^q(t,18)^t>>>3,i=q(n,17)^q(n,19)^n>>>10;m[e]=m[e-16]+r+m[e-7]+i>>>0}let t=o,n=s,r=c,i=l,h=u,g=d,_=f,v=p;for(let e=0;e<64;e+=1){let a=q(h,6)^q(h,11)^q(h,25),o=h&g^~h&_,s=v+a+o+Mt[e]+m[e]>>>0,c=(q(t,2)^q(t,13)^q(t,22))+(t&n^t&r^n&r)>>>0;v=_,_=g,g=h,h=i+s>>>0,i=r,r=n,n=t,t=s+c>>>0}o=o+t>>>0,s=s+n>>>0,c=c+r>>>0,l=l+i>>>0,u=u+h>>>0,d=d+g>>>0,f=f+_>>>0,p=p+v>>>0}return Bt(o)+Bt(s)+Bt(c)+Bt(l)+Bt(u)+Bt(d)+Bt(f)+Bt(p)}function Ht(e,t){if(!(e instanceof Uint8Array))throw TypeError(`authority fingerprint input must be Uint8Array bytes`);if(typeof t!=`string`||t.length<1)throw TypeError(`authority fingerprint label must be nonempty`);return`sha256:${t}:${Vt(e)}`}function Ut(e,t){if(typeof e!=`string`)throw TypeError(`authority fingerprint text must be a string`);return Ht(Rt(e),t)}function Wt(e,t=`typed-array-content-v1`){if(!ArrayBuffer.isView(e))throw TypeError(`authority fingerprint input must be a typed array`);let n=new Uint8Array(e.buffer,e.byteOffset,e.byteLength);return[e.constructor?.name||`TypedArray`,e.byteLength,Ht(n,t)].join(`:`)}function Gt(e){return Array.from({length:e},(t,n)=>Math.cos(Math.PI*(n+.5)/e))}function Kt(e){let t=e.length;return Array.from({length:t},(n,r)=>{let i=0;for(let n=0;n<t;n++)i+=e[n]*Math.cos(Math.PI*r*(n+.5)/t);return(r===0?1:2)*i/t})}function qt(e,t){let n=0,r=0;for(let i=e.length-1;i>=1;i--){let a=2*t*n-r+e[i];r=n,n=a}let i=t*n-r+e[0],a=e.length,o=Array(a+1).fill(0);for(let t=a-1;t>=1;t--)o[t-1]=o[t+1]+2*t*e[t];o[0]/=2;let s=0,c=0;for(let e=a-2;e>=1;e--){let n=2*t*s-c+o[e];c=s,s=n}return{value:i,derivative:a>1?t*s-c+o[0]:0}}var Jt=`peercompute.ulg.response-function.v1`;function Yt(e,t){let n=t.map(e=>e+1),r=Float64Array.from(e);for(let e=0;e<n.length;e++){let t=n[e],i=n.slice(e+1).reduce((e,t)=>e*t,1),a=r.length/(t*i),o=new Float64Array(r.length);for(let e=0;e<a;e++)for(let n=0;n<i;n++){let a=Kt(Array.from({length:t},(a,o)=>r[(e*t+o)*i+n]));for(let r=0;r<t;r++)o[(e*t+r)*i+n]=a[r]}r=o}return r}function Xt(e,t,n){let r=t.map(e=>e+1);return{value:(t=>{let n=Array.from(e),i=[...r];for(let e=0;e<r.length;e++){let r=i[0],a=n.length/r,o=Array(a).fill(0);for(let i=0;i<a;i++)o[i]=qt(Array.from({length:r},(e,t)=>n[t*a+i]),t[e]).value;n=o,i=i.slice(1)}return n[0]})(n),gradient:n.map((t,i)=>{let a=Array.from(e),o=[...r];for(let e=0;e<r.length;e++){let t=o[0],r=a.length/t,s=Array(r).fill(0);for(let o=0;o<r;o++){let c=qt(Array.from({length:t},(e,t)=>a[t*r+o]),n[e]);s[o]=e===i?c.derivative:c.value}a=s,o=o.slice(1)}return a[0]})}}function Zt(e){if(typeof e?.evaluate!=`function`||typeof e.regimeOf!=`function`||!Array.isArray(e.axes)||!e.axes.length||e.axes.some(e=>typeof e?.name!=`string`||typeof e?.unit!=`string`)||typeof e.outputUnit!=`string`||typeof e.sourceFingerprint!=`string`||typeof e.id!=`string`)throw TypeError(`A response generator needs id, axes [{name, unit}], outputUnit, sourceFingerprint, evaluate(xs), regimeOf(xs)`);return e}function Qt({generator:e,box:t,degrees:n,signs:r=null,relativeTolerance:i=1e-6,heldOutPerAxis:a=9,safetyFactor:o=2,now:s=()=>Date.now()}={}){Zt(e);let c=e.axes;if(!Array.isArray(t)||t.length!==c.length||t.some(([e,t])=>!(t>e)))throw RangeError(`box needs [lo, hi] with lo < hi for every axis`);let l=e=>{let t=RangeError(e);throw t.code=`RESPONSE_FUNCTION_REFUSED`,t},u=s(),d=e=>e.map((e,n)=>t[n][0]+(e+1)*(t[n][1]-t[n][0])/2),f=n.map(e=>Gt(e+1)),p=[],m=(e,t)=>{if(e===c.length){p.push(t);return}for(let n of f[e])m(e+1,[...t,n])};m(0,[]);let h=e.regimeOf(d(p[0])),g=Yt(p.map(t=>{let n=d(t);e.regimeOf(n)!==h&&l(`validity box spans regimes (${h} / ${e.regimeOf(n)})`);let r=e.evaluate(n);return Number.isFinite(r)||l(`generator returned a non-finite sample`),r}),n),_=[],v=[],y=Array.from({length:a},(e,t)=>-1+2*(t+.5)/a),b=(e,t)=>{if(e===c.length){_.push(t);return}for(let n of y)b(e+1,[...t,n])};b(0,[]);for(let e=0;e<c.length;e++)for(let t of[-1,1])for(let n of _){let r=[...n];r[e]=t,v.push(r)}let x=t=>{let i=0,a=0;for(let o of t){let t=d(o);e.regimeOf(t)!==h&&l(`held-out point in another regime`);let s=e.evaluate(t),u=Xt(g,n,o),f=Math.abs(u.value-s);i=Math.max(i,f),a=Math.max(a,f/Math.max(Math.abs(s),1e-300)),r&&u.gradient.forEach((e,t)=>{r[t]&&Math.sign(e)!==r[t]&&l(`declared sign of d/d${c[t].name} violated`)})}return{maxAbs:i,maxRel:a}},S=x(_),C=x(v),w=Math.max(S.maxRel,C.maxRel)*o;return w<=i||l(`relative residual bound ${w} exceeds ${i}`),Object.freeze({schema:Jt,abiVersion:1,axes:Object.freeze(c.map((e,r)=>Object.freeze({...e,lo:t[r][0],hi:t[r][1],degree:n[r]}))),outputUnit:e.outputUnit,regime:h,signs:r?Object.freeze([...r]):null,provenance:Object.freeze({generatorId:e.id,generatorSourceFingerprint:e.sourceFingerprint,sampling:`tensor-chebyshev-first-kind-nodes`,sampleCount:p.length,heldOut:{interior:_.length,boundary:v.length},derivedAtMs:u,deriveMs:s()-u}),coefficients:Object.freeze(Array.from(g)),residuals:Object.freeze({kind:`held-out-empirical`,interior:S,boundary:C,safetyFactor:o,relativeBound:w})})}function $t(e,t,{generator:n=null}={}){if(n&&n.sourceFingerprint!==e.provenance.generatorSourceFingerprint)return{ok:!1,reason:`stale-source`,value:null};if(t.some((t,n)=>!(t>=e.axes[n].lo&&t<=e.axes[n].hi)))return{ok:!1,reason:`out-of-domain`,value:null};if(n&&n.regimeOf(t)!==e.regime)return{ok:!1,reason:`regime-transition`,value:null};let r=t.map((t,n)=>2*(t-e.axes[n].lo)/(e.axes[n].hi-e.axes[n].lo)-1),i=Xt(e.coefficients,e.axes.map(e=>e.degree),r);return{ok:!0,value:i.value,gradient:i.gradient.map((t,n)=>t*2/(e.axes[n].hi-e.axes[n].lo)),relativeBound:e.residuals.relativeBound}}var en=`peercompute.ulg.response-function-gpu-table.v1`;function tn(e){if(!Array.isArray(e)||e.length===0)throw TypeError(`packResponseFunctionsForGpu needs at least one response function`);let t=[],n=[];for(let r of e){let e=r?.axes;if(!Array.isArray(e)||e.length<1||e.length>3)throw RangeError(`a GPU response function needs 1-3 axes`);let i=e.map(e=>e.degree+1);if(i.some(e=>!Number.isInteger(e)||e<1||e>32))throw RangeError(`each axis needs 1-32 Chebyshev terms`);let a=i.reduce((e,t)=>e*t,1);if(!r.coefficients||r.coefficients.length!==a)throw RangeError(`coefficient count ${r.coefficients?.length} does not match the axis terms (${a})`);let o=r.residuals?.relativeBound;if(!Number.isFinite(o)||o<0||!Number.isFinite(Math.fround(o)))throw RangeError(`a GPU response function needs a finite nonnegative residual bound`);if(!Array.from(r.coefficients).every(e=>Number.isFinite(e)&&Number.isFinite(Math.fround(e))))throw RangeError(`GPU response coefficients must remain finite in f32`);let s=Array(16).fill(0);s[0]=e.length,s[1]=n.length,i.forEach((e,t)=>{s[2+t]=e});for(let t=e.length;t<3;t+=1)s[2+t]=1;e.forEach((e,t)=>{let n=Math.fround(e.lo),r=Math.fround(e.hi),i=Math.fround(r-n),a=Math.fround(2/i);if(!Number.isFinite(e.lo)||!Number.isFinite(e.hi)||!Number.isFinite(i)||!(r>n)||!Number.isFinite(a)||!(a>0))throw RangeError(`GPU response domains and derivative scales must be representable in f32`);s[5+2*t]=n,s[6+2*t]=r}),s[11]=o,t.push(...s),n.push(...r.coefficients)}let r=4+t.length;if(r+n.length>=2**24)throw RangeError(`response function table exceeds exact f32 indexing`);let i=new Float32Array(r+n.length);return i[0]=e.length,i[1]=r,i.set(t,4),i.set(n,r),Object.freeze({schema:en,functionCount:e.length,data:i})}function nn(e=`rf_table`){return`
fn rf_finite(x: f32) -> bool { return abs(x) <= 3.4028234e38; }
fn rf_index(x: f32) -> bool { return x >= 0.0 && x < 16777216.0 && floor(x) == x; }

struct RfCoordinates {
  base: u32,
  terms: vec3<u32>,
  t: vec3<f32>,
  scale: vec3<f32>,
  ok: u32,
};

// Validate before integer casts or indexed reads. Pending GPU tables and
// malformed artifacts never acquire validity through robust out-of-bounds zeros.
fn rf_coordinates(index: u32, x: vec3<f32>) -> RfCoordinates {
  var out: RfCoordinates;
  let length = arrayLength(&${e});
  if (length < 4u) { return out; }
  let count_f = ${e}[0];
  let base_f = ${e}[1];
  if (!rf_index(count_f) || !rf_index(base_f)) { return out; }
  let count = u32(count_f);
  let table_base = u32(base_f);
  if (count > (length - 4u) / 16u
    || index >= count || table_base > length
    || table_base < 4u + count * 16u) { return out; }
  let r = 4u + index * 16u;
  let axes_f = ${e}[r];
  let offset_f = ${e}[r + 1u];
  if (!rf_index(axes_f) || axes_f < 1.0 || axes_f > 3.0 || !rf_index(offset_f)) { return out; }
  let axes = u32(axes_f);
  let offset = u32(offset_f);
  if (offset > length - table_base) { return out; }
  out.base = table_base + offset;
  for (var a = 0u; a < 3u; a = a + 1u) {
    let terms = ${e}[r + 2u + a];
    if (!rf_index(terms) || terms < 1.0 || terms > 32.0
      || (a >= axes && terms != 1.0)) { return RfCoordinates(); }
    out.terms[a] = u32(terms);
    if (a < axes) {
      let lo = ${e}[r + 5u + 2u * a];
      let hi = ${e}[r + 6u + 2u * a];
      let width = hi - lo;
      if (!rf_finite(lo) || !rf_finite(hi) || !rf_finite(width) || !(width > 0.0)
        || !rf_finite(x[a]) || !(x[a] >= lo && x[a] <= hi)) { return RfCoordinates(); }
      out.scale[a] = 2.0 / width;
      if (!rf_finite(out.scale[a]) || !(out.scale[a] > 0.0)) { return RfCoordinates(); }
      out.t[a] = clamp(2.0 * ((x[a] - lo) / width) - 1.0, -1.0, 1.0);
    }
  }
  let terms = out.terms.x * out.terms.y * out.terms.z;
  let bound = ${e}[r + 11u];
  if (terms > length - out.base || !rf_finite(bound) || bound < 0.0) { return RfCoordinates(); }
  out.ok = 1u;
  return out;
}

fn rf_chebyshev(t: f32, n: u32) -> array<f32, 32> {
  var out: array<f32, 32>;
  out[0] = 1.0;
  if (n > 1u) { out[1] = t; }
  for (var k = 2u; k < n; k = k + 1u) { out[k] = 2.0 * t * out[k - 1u] - out[k - 2u]; }
  return out;
}

// Strict: ok = 0 outside the fitted box (no extrapolation) or for a bad index.
fn rf_eval(index: u32, x_in: vec3<f32>) -> vec2<f32> {
  let coordinates = rf_coordinates(index, x_in);
  if (coordinates.ok == 0u) { return vec2<f32>(0.0); }
  let base = coordinates.base;
  let n0 = coordinates.terms.x;
  let n1 = coordinates.terms.y;
  let n2 = coordinates.terms.z;
  let t = coordinates.t;
  let tx = rf_chebyshev(t.x, n0);
  let ty = rf_chebyshev(t.y, n1);
  let tz = rf_chebyshev(t.z, n2);
  var sum = 0.0;
  for (var i = 0u; i < n0; i = i + 1u) {
    for (var j = 0u; j < n1; j = j + 1u) {
      for (var k = 0u; k < n2; k = k + 1u) {
        sum = sum + ${e}[base + (i * n1 + j) * n2 + k] * tx[i] * ty[j] * tz[k];
      }
    }
  }
  if (!rf_finite(sum)) { return vec2<f32>(0.0); }
  return vec2<f32>(sum, 1.0);
}

struct RfBasisDifferential {
  value: array<f32, 32>,
  first: array<f32, 32>,
  second: array<f32, 32>,
};

fn rf_basis_differential(t: f32, n: u32) -> RfBasisDifferential {
  var out: RfBasisDifferential;
  out.value[0] = 1.0;
  if (n > 1u) { out.value[1] = t; out.first[1] = 1.0; }
  for (var k = 2u; k < n; k = k + 1u) {
    out.value[k] = 2.0 * t * out.value[k - 1u] - out.value[k - 2u];
    out.first[k] = 2.0 * out.value[k - 1u] + 2.0 * t * out.first[k - 1u] - out.first[k - 2u];
    out.second[k] = 4.0 * out.first[k - 1u] + 2.0 * t * out.second[k - 1u] - out.second[k - 2u];
  }
  return out;
}

struct RfDifferential {
  value: f32,
  gradient: vec3<f32>,
  hessian: mat3x3<f32>,
  ok: u32,
};

fn rf_scale_second(value: f32, first_scale: f32, second_scale: f32) -> f32 {
  // An explicit zero branch is necessary: GPU contraction can combine the
  // scales before multiplying a zero derivative, producing 0 * infinity.
  if (value == 0.0 || first_scale == 0.0 || second_scale == 0.0) { return 0.0; }
  return (value * first_scale) * second_scale;
}

fn rf_eval_differential(index: u32, x: vec3<f32>) -> RfDifferential {
  var out: RfDifferential;
  let c = rf_coordinates(index, x);
  if (c.ok == 0u) { return out; }
  let bx = rf_basis_differential(c.t.x, c.terms.x);
  let by = rf_basis_differential(c.t.y, c.terms.y);
  let bz = rf_basis_differential(c.t.z, c.terms.z);
  for (var i = 0u; i < c.terms.x; i = i + 1u) {
    for (var j = 0u; j < c.terms.y; j = j + 1u) {
      for (var k = 0u; k < c.terms.z; k = k + 1u) {
        let a = ${e}[c.base + (i * c.terms.y + j) * c.terms.z + k];
        out.value += a * bx.value[i] * by.value[j] * bz.value[k];
        out.gradient += a * vec3<f32>(bx.first[i] * by.value[j] * bz.value[k],
          bx.value[i] * by.first[j] * bz.value[k], bx.value[i] * by.value[j] * bz.first[k]);
        out.hessian[0][0] += a * bx.second[i] * by.value[j] * bz.value[k];
        out.hessian[1][1] += a * bx.value[i] * by.second[j] * bz.value[k];
        out.hessian[2][2] += a * bx.value[i] * by.value[j] * bz.second[k];
        out.hessian[0][1] += a * bx.first[i] * by.first[j] * bz.value[k];
        out.hessian[0][2] += a * bx.first[i] * by.value[j] * bz.first[k];
        out.hessian[1][2] += a * bx.value[i] * by.first[j] * bz.first[k];
      }
    }
  }
  out.gradient *= c.scale;
  for (var column = 0u; column < 3u; column += 1u) {
    for (var row = 0u; row < 3u; row += 1u) {
      out.hessian[column][row] = rf_scale_second(out.hessian[column][row], c.scale[row], c.scale[column]);
    }
    if (!all(abs(out.hessian[column]) <= vec3<f32>(3.4028234e38))) { return RfDifferential(); }
  }
  out.hessian[1][0] = out.hessian[0][1];
  out.hessian[2][0] = out.hessian[0][2];
  out.hessian[2][1] = out.hessian[1][2];
  if (!rf_finite(out.value) || !all(abs(out.gradient) <= vec3<f32>(3.4028234e38))) { return RfDifferential(); }
  out.ok = 1u;
  return out;
}
`}var rn=`peercompute.ulg.eshkol-triad-closures.v1`,J=e=>{let t=Number(e);if(!Number.isFinite(t))throw RangeError(`Eshkol triad closure parameter must be finite`);return t.toPrecision(17)};function Y(e,t){let n=Number(e);if(!Number.isFinite(n)||!(n>0))throw RangeError(`${t} must be a positive finite number`);return n}function an({material:e=`generic`,cvJPerKgK:t=1e3,rSpecificJPerKgK:n=287.05,bulkModulusPa:r=2e9,refTemperatureK:i=300,refSpecificVolumeM3PerKg:a=.001,refInternalEnergyJPerKg:o=0}={}){let s=Y(t,`cvJPerKgK`),c=Y(n,`rSpecificJPerKgK`),l=Y(r,`bulkModulusPa`),u=Y(i,`refTemperatureK`),d=Y(a,`refSpecificVolumeM3PerKg`),f=Number(o)||0,p=`(define (helmholtz-a T v)
  (+ ${J(f)}
     (* (- ${J(s)}) T (- (log (/ T ${J(u)})) 1.0))
     (* (- ${J(c)}) T (log (/ v ${J(d)})))
     (* 0.5 ${J(l)} ${J(d)} (expt (- (/ v ${J(d)}) 1.0) 2.0))))
(define (helmholtz-s T v) (- (derivative (lambda (tau) (helmholtz-a tau v)) T)))
(define (helmholtz-p T v) (- (derivative (lambda (vol) (helmholtz-a T vol)) v)))
(define (helmholtz-cv T v) (* (- T) (derivative (lambda (tau) (derivative (lambda (t2) (helmholtz-a t2 v)) tau)) T)))
(define (helmholtz-kt T v) (* v (derivative (lambda (vol) (derivative (lambda (v2) (helmholtz-a T v2)) vol)) v)))`,m={a:(e,t)=>f-s*e*(Math.log(e/u)-1)-c*e*Math.log(t/d)+.5*l*d*(t/d-1)**2,s:(e,t)=>s*Math.log(e/u)+c*Math.log(t/d),p:(e,t)=>c*e/t-l*(t/d-1),cv:()=>s,kt:(e,t)=>c*e/t+t/d*l},h=Ut(`eshkol-helmholtz:v1:${e}:${p}`,`eshkol-helmholtz`);return Object.freeze({material:e,definition:p,call:`helmholtz-a`,closedForm:m,parameters:Object.freeze({cv:s,rs:c,k0:l,t0:u,v0:d,u0:f}),sourceFingerprint:h})}function on({material:e=`fe-solid`,lameLambda0Pa:t=115e9,lameMu0Pa:n=82e9,thermalExpansionPerK:r=12e-6,refTemperatureK:i=300,meltTemperatureK:a=1811,softeningCoeff:o=.35}={}){let s=Y(t,`lameLambda0Pa`),c=Y(n,`lameMu0Pa`),l=Y(r,`thermalExpansionPerK`),u=Y(i,`refTemperatureK`),d=Y(a,`meltTemperatureK`),f=Math.max(0,Math.min(.8,Number(o)||.35)),p=s+2/3*c,m=.1*p,h=`(define (solid-soften T) (- 1.0 (* ${J(f)} (/ (- T ${J(u)}) ${J(d)}))))
(define (solid-j-th T) (+ 1.0 (* 3.0 ${J(l)} (- T ${J(u)}))))
(define (solid-psi J T)
  (let ((s (solid-soften T)) (jel (/ J (solid-j-th T))))
    (+ ${J(m)}
       (* 0.5 ${J(p)} s (expt (- jel 1.0) 2.0))
       (* ${J(c)} s (- (expt jel (/ 2.0 3.0)) 1.0 (* (/ 2.0 3.0) (log jel)))))))
(define (solid-pressure J T) (- (derivative (lambda (j) (solid-psi j T)) J)))
(define (solid-mu T) (* ${J(c)} (solid-soften T)))
(define (solid-lambda T) (* ${J(s)} (solid-soften T)))`,g=e=>Math.max(.05,1-f*((e-u)/d)),_=e=>1+3*l*(e-u),v={psi:(e,t)=>{let n=g(t),r=e/_(t);return m+.5*p*n*(r-1)**2+c*n*(Math.cbrt(r*r)-1-2/3*Math.log(r))},mu:e=>c*g(e),lambda:e=>s*g(e),alpha:()=>l},y=Ut(`eshkol-solid-hyperelastic:v1:${e}:${h}`,`eshkol-solid-hyperelastic`);return Object.freeze({material:e,definition:h,call:`solid-psi`,closedForm:v,parameters:Object.freeze({lam0:s,mu0:c,k0:p,alpha0:l,t0:u,tm:d,beta:f}),sourceFingerprint:y})}function sn({material:e=`h2o`,refTemperatureK:t=300,refDensityKgPerM3:n=1.2,sutherlandK:r=120,kRefWPerMK:i=.026,muRefPaS:a=185e-7,diffusivityRefM2PerS:o=22e-6,enskogDensityCoeff:s=.12}={}){let c=Y(t,`refTemperatureK`),l=Y(n,`refDensityKgPerM3`),u=Y(r,`sutherlandK`),d=Y(i,`kRefWPerMK`),f=Y(a,`muRefPaS`),p=Y(o,`diffusivityRefM2PerS`),m=Math.max(0,Number(s)||.12),h=`(* (expt (/ T ${J(c)}) 1.5) (/ (+ ${J(c)} ${J(u)}) (+ T ${J(u)})))`,g=`(+ 1.0 (* ${J(m)} (/ rho ${J(l)})))`,_=`(define (transport-k T rho) (* ${J(d)} ${h} ${g}))
(define (transport-mu T rho) (* ${J(f)} ${h} ${g}))
(define (transport-D T rho) (* ${J(p)} (expt (/ T ${J(c)}) 1.5) (/ ${J(l)} rho)))`,v=e=>(e/c)**1.5*((c+u)/(e+u)),y=e=>1+e/l*m,b={k:(e,t)=>d*v(e)*y(t),mu:(e,t)=>f*v(e)*y(t),D:(e,t)=>p*(e/c)**1.5*(l/t)},x=Ut(`eshkol-transport:v1:${e}:${_}`,`eshkol-transport`);return Object.freeze({material:e,definition:_,calls:Object.freeze({k:`transport-k`,mu:`transport-mu`,D:`transport-D`}),closedForm:b,parameters:Object.freeze({t0:c,rho0:l,suth:u,kRef:d,muRef:f,dRef:p,bDens:m}),sourceFingerprint:x})}async function cn({sample:e,definition:t,call:n,closedFormFn:r,id:i,sourceFingerprint:a,axes:o,outputUnit:s,box:c,degrees:l,signs:u=null,relativeTolerance:d=1e-5,heldOutPerAxis:f=5}){let p=[],m=new Set,h=([e,t])=>`${Number(e).toPrecision(17)}|${Number(t).toPrecision(17)}`;Qt({box:c,degrees:l,relativeTolerance:1,heldOutPerAxis:f,generator:{id:`${i}:probe`,axes:o,outputUnit:s,sourceFingerprint:a,regimeOf:()=>`single-phase`,evaluate(e){let t=h(e);return m.has(t)||(m.add(t),p.push([e[0],e[1]])),1}}});let g=typeof e==`function`?await e(t,n,p):p.map(([e,t])=>r(e,t));if(!Array.isArray(g)||g.length!==p.length||!g.every(Number.isFinite))throw Error(`Eshkol sampling failed for ${n}: incomplete or non-finite batch`);let _=0,v=new Map;for(let e=0;e<p.length;e+=1){let t=p[e],n=g[e],i=r(t[0],t[1]),a=Math.max(1e-12,Math.abs(i));_=Math.max(_,Math.abs(n-i)/a),v.set(h(t),n)}if(_>1e-4)throw RangeError(`Eshkol AD sample cross-check failed for ${n}: err=${_}`);let y=Qt({box:c,degrees:l,...u?{signs:u}:{},relativeTolerance:d,heldOutPerAxis:f,generator:{id:i,axes:o,outputUnit:s,sourceFingerprint:a,regimeOf:()=>`single-phase`,evaluate(e){let t=v.get(h(e));if(t===void 0)throw Error(`Unsampled point requested for ${n}`);return t}}});return Object.freeze({responseFunction:y,sampleCount:p.length,crossCheckMaxRelativeError:_})}function ln(e,t=10,n=22){let r=Math.max(1e-6,Number(e?.[0])||200),i=Math.max(r*1.01,Number(e?.[1])||1200)/r;return i>10?Math.min(n,Math.max(t,20)):i>5?Math.min(n,Math.max(t,16)):i>2.5?Math.min(n,Math.max(t,14)):t}async function un({sample:e=null,material:t=`generic`,cvJPerKgK:n=1e3,rSpecificJPerKgK:r=287.05,bulkModulusPa:i=2e9,refTemperatureK:a=300,refSpecificVolumeM3PerKg:o=.001,refInternalEnergyJPerKg:s=0,temperatureRangeK:c=[240,600],specificVolumeRangeM3PerKg:l=[92e-5,.00108],degrees:u=null,relativeTolerance:d=1e-5}={}){let f=Array.isArray(u)?u:[ln(c,14,22),8],p=an({material:t,cvJPerKgK:n,rSpecificJPerKgK:r,bulkModulusPa:i,refTemperatureK:a,refSpecificVolumeM3PerKg:o,refInternalEnergyJPerKg:s}),m=await cn({sample:e,definition:p.definition,call:p.call,closedFormFn:p.closedForm.a,id:`a4:eshkol-helmholtz:${t}`,sourceFingerprint:p.sourceFingerprint,axes:[{name:`temperature`,unit:`K`},{name:`specificVolume`,unit:`m^3/kg`}],outputUnit:`J/kg`,box:[[Number(c[0]),Number(c[1])],[Number(l[0]),Number(l[1])]],degrees:f,relativeTolerance:d});return Object.freeze({schema:rn,kind:`helmholtz-potential`,material:t,program:p,...m})}async function dn({sample:e=null,material:t=`fe-solid`,lameLambda0Pa:n=115e9,lameMu0Pa:r=82e9,thermalExpansionPerK:i=12e-6,refTemperatureK:a=300,meltTemperatureK:o=1811,softeningCoeff:s=.35,jacobianRange:c=[.92,1.08],temperatureRangeK:l=[200,1400],degrees:u=[8,6],relativeTolerance:d=1e-5}={}){let f=on({material:t,lameLambda0Pa:n,lameMu0Pa:r,thermalExpansionPerK:i,refTemperatureK:a,meltTemperatureK:o,softeningCoeff:s}),p=await cn({sample:e,definition:f.definition,call:`solid-psi`,closedFormFn:f.closedForm.psi,id:`a4:eshkol-solid-psi:${t}`,sourceFingerprint:f.sourceFingerprint,axes:[{name:`jacobian`,unit:`1`},{name:`temperature`,unit:`K`}],outputUnit:`J/m^3`,box:[[Number(c[0]),Number(c[1])],[Number(l[0]),Number(l[1])]],degrees:u,relativeTolerance:d});return Object.freeze({schema:rn,kind:`solid-hyperelastic`,material:t,program:f,...p})}async function fn({sample:e=null,material:t=`h2o`,refTemperatureK:n=300,refDensityKgPerM3:r=1.2,sutherlandK:i=120,kRefWPerMK:a=.026,muRefPaS:o=185e-7,diffusivityRefM2PerS:s=22e-6,enskogDensityCoeff:c=.12,temperatureRangeK:l=[220,1200],densityRangeKgPerM3:u=[.4,4],degrees:d=null,relativeTolerance:f=1e-5}={}){let p=ln(l,14,24),m=Array.isArray(d)?d:[p,6],h=Array.isArray(d)?[d[0],Math.max(24,d[1])]:[p,24],g=sn({material:t,refTemperatureK:n,refDensityKgPerM3:r,sutherlandK:i,kRefWPerMK:a,muRefPaS:o,diffusivityRefM2PerS:s,enskogDensityCoeff:c}),_=[{name:`temperature`,unit:`K`},{name:`density`,unit:`kg/m^3`}],v=[[Number(l[0]),Number(l[1])],[Number(u[0]),Number(u[1])]],y=await cn({sample:e,definition:g.definition,call:g.calls.k,closedFormFn:g.closedForm.k,id:`a4:eshkol-transport-k:${t}`,sourceFingerprint:g.sourceFingerprint,axes:_,outputUnit:`W/(m*K)`,box:v,degrees:m,signs:[1,1],relativeTolerance:f}),b=await cn({sample:e,definition:g.definition,call:g.calls.mu,closedFormFn:g.closedForm.mu,id:`a4:eshkol-transport-mu:${t}`,sourceFingerprint:g.sourceFingerprint,axes:_,outputUnit:`Pa*s`,box:v,degrees:m,signs:[1,1],relativeTolerance:f}),x=await cn({sample:e,definition:g.definition,call:g.calls.D,closedFormFn:g.closedForm.D,id:`a4:eshkol-transport-D:${t}`,sourceFingerprint:g.sourceFingerprint,axes:_,outputUnit:`m^2/s`,box:v,degrees:h,signs:[1,-1],relativeTolerance:f});return Object.freeze({schema:rn,kind:`transport-closures`,material:t,program:g,conductivity:y,viscosity:b,diffusivity:x,responseFunctions:Object.freeze([y.responseFunction,b.responseFunction,x.responseFunction])})}function pn({helmholtz:e,solidHyperelastic:t,transport:n}){let r=tn([e.responseFunction,t.responseFunction,n.conductivity.responseFunction,n.viscosity.responseFunction,n.diffusivity.responseFunction]),i=Ut([e.program.sourceFingerprint,t.program.sourceFingerprint,n.program.sourceFingerprint].join(`|`),`eshkol-triad-bundle`);return Object.freeze({schema:rn,gpuTableSchema:en,functionSlots:Object.freeze({helmholtz:0,solidHyperelastic:1,conductivity:2,viscosity:3,diffusivity:4}),sourceFingerprint:i,packed:r,evaluateHost:Object.freeze({helmholtz:(t,n)=>$t(e.responseFunction,[t,n]),solidPsi:(e,n)=>$t(t.responseFunction,[e,n]),k:(e,t)=>$t(n.conductivity.responseFunction,[e,t]),mu:(e,t)=>$t(n.viscosity.responseFunction,[e,t]),D:(e,t)=>$t(n.diffusivity.responseFunction,[e,t])})})}function mn(e=`triad_a4_table`){return`
${nn(e)}

struct TriadHelmholtzState {
  free_energy_j_per_kg: f32,
  entropy_j_per_kg_k: f32,
  pressure_pa: f32,
  cv_j_per_kg_k: f32,
  bulk_modulus_kt_pa: f32,
  ok: u32,
};

fn triad_eval_helmholtz(slot: u32, temperature_k: f32, specific_volume: f32) -> TriadHelmholtzState {
  var out: TriadHelmholtzState;
  if (!(temperature_k > 0.0) || !(specific_volume > 0.0)) { return out; }
  let d = rf_eval_differential(slot, vec3<f32>(temperature_k, specific_volume, 0.0));
  if (d.ok == 0u) { return out; }
  let s = -d.gradient.x;
  let p = -d.gradient.y;
  let cv = -temperature_k * d.hessian[0][0];
  let kt = specific_volume * d.hessian[1][1];
  if (!rf_finite(s) || !rf_finite(p) || !rf_finite(cv) || !rf_finite(kt) || !(cv > 0.0) || !(kt > 0.0)) {
    return out;
  }
  out.free_energy_j_per_kg = d.value;
  out.entropy_j_per_kg_k = s;
  out.pressure_pa = p;
  out.cv_j_per_kg_k = cv;
  out.bulk_modulus_kt_pa = kt;
  out.ok = 1u;
  return out;
}

// Returns vec4(psi_j_per_m3, pressure_pa, tangent_modulus_pa, ok)
fn triad_eval_solid_hyperelastic(slot: u32, jacobian: f32, temperature_k: f32) -> vec4<f32> {
  if (!(jacobian > 0.0) || !(temperature_k > 0.0)) { return vec4<f32>(0.0); }
  let d = rf_eval_differential(slot, vec3<f32>(jacobian, temperature_k, 0.0));
  if (d.ok == 0u) { return vec4<f32>(0.0); }
  let pressure = -d.gradient.x;
  let tangent_k = jacobian * d.hessian[0][0];
  if (!rf_finite(pressure) || !rf_finite(tangent_k) || !(tangent_k > 0.0)) {
    return vec4<f32>(0.0);
  }
  return vec4<f32>(d.value, pressure, tangent_k, 1.0);
}

// Returns vec4(k_w_per_mk, mu_pa_s, D_m2_per_s, ok)
fn triad_eval_transport(k_slot: u32, mu_slot: u32, d_slot: u32, temperature_k: f32, density_kg_per_m3: f32) -> vec4<f32> {
  let pt = vec3<f32>(temperature_k, density_kg_per_m3, 0.0);
  let rk = rf_eval(k_slot, pt);
  let rmu = rf_eval(mu_slot, pt);
  let rd = rf_eval(d_slot, pt);
  if (rk.y != 1.0 || rmu.y != 1.0 || rd.y != 1.0 || !(rk.x > 0.0) || !(rmu.x > 0.0) || !(rd.x > 0.0)) {
    return vec4<f32>(0.0);
  }
  return vec4<f32>(rk.x, rmu.x, rd.x, 1.0);
}
`}var hn=`peercompute.ulg.moonlab-first-principles-cold-miss-synthesis.v1`,gn=8.314462618,_n=1380649e-29,vn=602214076e15,yn=1054571817e-43;function X(e,t){let n=Number(e);if(!Number.isFinite(n)||!(n>0))throw RangeError(`${t} must be a positive finite number`);return n}function bn(e,t){let n=X(e,`temperatureK`),r=X(t,`debyeTemperatureK`),i=Math.min(40,r/n);if(i<1e-4)return 1;let a=[-.9602898564975363,-.7966664774136267,-.525532409916329,-.1834346424956498,.1834346424956498,.525532409916329,.7966664774136267,.9602898564975363],o=[.1012285362903763,.2223810344533745,.3137066458778873,.362683783378362,.362683783378362,.3137066458778873,.2223810344533745,.1012285362903763],s=.5*i,c=0;for(let e=0;e<a.length;e+=1){let t=s*(a[e]+1),n=Math.exp(t),r=(n-1)*(n-1),i=r>0?t*t*t*t*n/r:0;c+=o[e]*i}return c*=s,Math.max(1e-4,Math.min(1,3/(i*i*i)*c))}function xn({material:e,molarMassKgPerMol:t,atomsPerFormula:n=1,cohesiveEnergyEvPerAtom:r,debyeTemperatureK:i,molecularDiameterM:a,refDensityKgPerM3:o,meltTemperatureK:s=1200,quantumProbeReceipt:c=null}={}){if(typeof e!=`string`||!e.trim())throw TypeError(`MoonLab cold-miss synthesis requires a material identifier`);let l=X(t,`molarMassKgPerMol`),u=X(n,`atomsPerFormula`),d=X(r,`cohesiveEnergyEvPerAtom`),f=X(i,`debyeTemperatureK`),p=X(a,`molecularDiameterM`),m=X(o,`refDensityKgPerM3`),h=X(s,`meltTemperatureK`),g=gn/l,_=3*u*g,v=l/(vn*u*m),y=d*1602176634e-28,b=Math.max(1e7,y/v*2.2),x=.4615384615*b,S=b-2/3*x,C=Math.max(1e-6,Math.min(2e-4,.018/h)),w=l/vn,T=5/16*Math.sqrt(Math.PI*w*_n*300)/(Math.PI*p*p),E=T*(Math.max(1.5*g,.75*_)+2.25*g),D=101325*l/(gn*300),O=3/8*Math.sqrt(Math.PI*_n*300/w)*(1/(Math.PI*p*p*(D/w))),k=_n*f/yn,A=Ut(JSON.stringify({schema:hn,material:e.trim(),M:l,atoms:u,eCohEv:d,thetaD:f,sigmaM:p,rho0:m,tMelt:h,quantumProbeFingerprint:c?.fingerprint??c?.qubits??null}),`moonlab-cold-miss-params`);return Object.freeze({material:e.trim(),molarMassKgPerMol:l,atomsPerFormula:u,rSpecificJPerKgK:g,dulongPetitCvJPerKgK:_,debyeTemperatureK:f,debyeAngularFreqRadPerS:k,bulkModulusPa:b,lameLambda0Pa:S,lameMu0Pa:x,thermalExpansionPerK:C,refDensityKgPerM3:m,gasRefDensityKgPerM3:D,meltTemperatureK:h,muRefPaS:T,kRefWPerMK:E,diffusivityRefM2PerS:O,derivationMethod:`analytical-rose-vinet-chapman-enskog-from-scalars`,usesMoonlabHamiltonianOutput:!1,quantumProbeRole:`webgpu-worker-residency-benchmark-only`,provenanceFingerprint:A})}function Sn({dulongPetitCvJPerKgK:e,debyeTemperatureK:t,tMinK:n=60,tMaxK:r=900,sampleCount:i=17,uOriginJPerKg:a=0}={}){let o=X(e,`dulongPetitCvJPerKgK`),s=X(t,`debyeTemperatureK`),c=X(n,`tMinK`),l=X(r,`tMaxK`);if(!(l>c))throw RangeError(`tMaxK must exceed tMinK`);let u=Math.max(3,Math.min(128,Math.round(Number(i)||17))),d=[],f=Number(a)||0;d.push({u:f,temperatureK:c});let p=(l-c)/(u-1);for(let e=1;e<u;e+=1){let t=c+(e-1)*p,n=c+e*p,r=.5*(t+n),i=o*bn(t,s),a=o*bn(r,s),l=o*bn(n,s),u=p/6*(i+4*a+l);if(!(u>0)||!Number.isFinite(u))throw RangeError(`Non-positive Debye caloric energy increment`);f+=u,d.push({u:f,temperatureK:n})}return Object.freeze(d.map(e=>Object.freeze(e)))}async function Cn({material:e,molarMassKgPerMol:t,atomsPerFormula:n=1,cohesiveEnergyEvPerAtom:r,debyeTemperatureK:i,molecularDiameterM:a,refDensityKgPerM3:o,meltTemperatureK:s=1200,temperatureRangeK:c=[240,800],eshkolSample:l=null,quantumProbeReceipt:u=null,g6SampleCount:d=33}={}){let f=xn({material:e,molarMassKgPerMol:t,atomsPerFormula:n,cohesiveEnergyEvPerAtom:r,debyeTemperatureK:i,molecularDiameterM:a,refDensityKgPerM3:o,meltTemperatureK:s,quantumProbeReceipt:u}),p=1/f.refDensityKgPerM3,m=await un({sample:l,material:f.material,cvJPerKgK:f.dulongPetitCvJPerKgK,rSpecificJPerKgK:f.rSpecificJPerKgK,bulkModulusPa:f.bulkModulusPa,refTemperatureK:300,refSpecificVolumeM3PerKg:p,refInternalEnergyJPerKg:2*f.dulongPetitCvJPerKgK*300,temperatureRangeK:c,specificVolumeRangeM3PerKg:[.92*p,1.08*p]}),h=Math.max(10,Math.min(f.meltTemperatureK*.9,c[1])),g=Math.max(4,Math.min(200,c[0],h*.4)),_=await dn({sample:l,material:f.material,lameLambda0Pa:f.lameLambda0Pa,lameMu0Pa:f.lameMu0Pa,thermalExpansionPerK:f.thermalExpansionPerK,refTemperatureK:Math.min(300,Math.max(g,h*.8)),meltTemperatureK:f.meltTemperatureK,temperatureRangeK:[g,h]}),v=await fn({sample:l,material:f.material,refTemperatureK:300,refDensityKgPerM3:f.gasRefDensityKgPerM3,kRefWPerMK:f.kRefWPerMK,muRefPaS:f.muRefPaS,diffusivityRefM2PerS:f.diffusivityRefM2PerS,temperatureRangeK:c,densityRangeKgPerM3:[.35*f.gasRefDensityKgPerM3,3.5*f.gasRefDensityKgPerM3]}),y=pn({helmholtz:m,solidHyperelastic:_,transport:v}),b=Math.max(12,Math.min(f.meltTemperatureK,c[1])),x=Math.max(4,Math.min(60,c[0]*.5,b*.4)),S=Sn({dulongPetitCvJPerKgK:f.dulongPetitCvJPerKgK,debyeTemperatureK:f.debyeTemperatureK,tMinK:x,tMaxK:b,sampleCount:d}),C=Ut(`${f.provenanceFingerprint}|${y.sourceFingerprint}|g6:${S.length}`,`moonlab-triad-synthesis`);return Object.freeze({schema:hn,material:f.material,parameters:f,helmholtz:m,solidHyperelastic:_,transport:v,gpuBundle:y,g6DebyeSamples:S,quantumProbeReceipt:u??null,provenanceFingerprint:C})}var wn=`peercompute.ulg.triad-closure-gpu-registry.v1`,Tn=4294967295,En={MAP_READ:1,COPY_SRC:4,COPY_DST:8,STORAGE:128},Dn=Symbol.for(`ulg.triadClosureRegistryByDevice.v1`),On=globalThis[Dn]??=new WeakMap;function kn(e){if(!(e instanceof Float32Array)||e.length<4)return[];let t=Math.floor(e[0]),n=Math.floor(e[1]);if(!(t>0)||n<4+t*16)return[];let r=[];for(let i=0;i<t;i+=1){let t=4+i*16,a=e.slice(t,t+16),o=Math.max(1,Math.min(3,Math.floor(a[0]))),s=Math.max(1,Math.floor(a[2])),c=o>=2?Math.max(1,Math.floor(a[3])):1,l=o>=3?Math.max(1,Math.floor(a[4])):1,u=s*c*l,d=n+Math.floor(a[1]);if(d+u>e.length)throw RangeError(`Packed response function ${i} exceeds table length`);r.push({record:a,coefficients:e.slice(d,d+u)})}return r}function An(e){if(!Array.isArray(e)||e.length===0)return new Float32Array(4);let t=e.length,n=4+t*16,r=0;for(let t of e)r+=t.coefficients.length;let i=new Float32Array(n+r);i[0]=t,i[1]=n;let a=0;for(let r=0;r<t;r+=1){let t=4+r*16,o=e[r].record;i.set(o,t),i[t+1]=a,i.set(e[r].coefficients,n+a),a+=e[r].coefficients.length}return i}function jn(e){let t=k(e),n=On.get(t);return n||(n={device:e,generation:0,gasByMaterialId:new Map,triadByMaterialId:new Map,tableBuffer:null,materialMapBuffer:null,packedTableAndMapBuffer:null,receiptBuffer:null,tableByteLength:0,materialCount:0,functionCount:0,dirty:!1,destroyed:!1},On.set(t,n),n)}function Mn(e,t){if(t)try{N(e,()=>{try{t.destroy?.()}catch{}})}catch{try{t.destroy?.()}catch{}}}function Nn(e){let{device:t}=e;if(!t?.createBuffer||!t?.queue?.writeBuffer)return!1;let n=Array.from(new Set([...e.gasByMaterialId.keys(),...e.triadByMaterialId.keys()])).sort((e,t)=>e-t);if(n.length===0)return!1;let r=[],i=new Uint32Array(n.length*8);i.fill(Tn);for(let t=0;t<n.length;t+=1){let a=n[t],o=t*8;i[o]=a>>>0;let s=e.triadByMaterialId.get(a);if(s&&s.slices.length===5){let e=r.length;for(let e of s.slices)r.push(e);i[o+1]=e,i[o+2]=e+1,i[o+3]=e+2}let c=e.gasByMaterialId.get(a);c&&(c.soundSpeed&&(i[o+4]=r.length,r.push(c.soundSpeed)),c.dynamicViscosity&&(i[o+5]=r.length,r.push(c.dynamicViscosity)),c.thermalConductivity&&(i[o+6]=r.length,r.push(c.thermalConductivity)),c.density&&(i[o+7]=r.length,r.push(c.density)))}if(r.length===0)return!1;let a=An(r),o=t.createBuffer({label:`ulg-triad-a4-unified-table-g${e.generation+1}`,size:Math.max(16,a.byteLength),usage:En.STORAGE|En.COPY_DST});t.queue.writeBuffer(o,0,a);let s=t.createBuffer({label:`ulg-triad-a4-material-map-g${e.generation+1}`,size:Math.max(32,i.byteLength),usage:En.STORAGE|En.COPY_DST});t.queue.writeBuffer(s,0,i);let c=a.length+i.length+2,l=new ArrayBuffer(c*4),u=new Float32Array(l),d=new Uint32Array(l);u.set(a,0),d.set(i,a.length),d[a.length+i.length]=a.length>>>0,d[a.length+i.length+1]=n.length>>>0;let f=t.createBuffer({label:`ulg-triad-a4-packed-table-map-g${e.generation+1}`,size:Math.max(32,l.byteLength),usage:En.STORAGE|En.COPY_DST});t.queue.writeBuffer(f,0,l),e.receiptBuffer||(e.receiptBuffer=t.createBuffer({label:`ulg-triad-a4-envelope-receipt`,size:8*Uint32Array.BYTES_PER_ELEMENT,usage:En.STORAGE|En.COPY_DST|En.COPY_SRC}),t.queue.writeBuffer(e.receiptBuffer,0,new Uint32Array(8)));let p=e.tableBuffer,m=e.materialMapBuffer,h=e.packedTableAndMapBuffer;return e.tableBuffer=o,e.materialMapBuffer=s,e.packedTableAndMapBuffer=f,e.tableByteLength=a.byteLength,e.materialCount=n.length,e.functionCount=r.length,e.generation+=1,e.dirty=!1,t.queue.writeBuffer(e.receiptBuffer,7*Uint32Array.BYTES_PER_ELEMENT,new Uint32Array([e.generation])),p&&Mn(t,p),m&&Mn(t,m),h&&Mn(t,h),Pn(e),!0}function Pn(e){let t=Fn(e);return globalThis.__ulgTriadA4ClosureStatus=t,t}function Fn(e){return Object.freeze(e?{schema:wn,active:!!(e.tableBuffer&&e.materialMapBuffer&&e.receiptBuffer&&e.functionCount>0),generation:e.generation,materialCount:e.materialCount,triadMaterialCount:e.triadByMaterialId.size,gasMaterialCount:e.gasByMaterialId.size,functionCount:e.functionCount,tableByteLength:e.tableByteLength,triadMaterials:Object.freeze(Array.from(e.triadByMaterialId.values(),e=>e.materialKey)),gasMaterials:Object.freeze(Array.from(e.gasByMaterialId.values(),e=>e.materialKey))}:{schema:wn,active:!1,generation:0,materialCount:0,triadMaterialCount:0,gasMaterialCount:0,functionCount:0,tableByteLength:0,triadMaterials:Object.freeze([]),gasMaterials:Object.freeze([])})}function In(e,{a4GasResponseTable:t=null,a4GasResponseByMaterial:n=null}={}){if(!e||!t?.data||!n)return null;let r=kn(t.data);if(r.length===0)return null;let i=jn(e),a=!1;for(let[e,t]of Object.entries(n)){let n=Number.isInteger(t?.materialId)?t.materialId:et(e),o=t?.soundSpeedIndex,s=t?.dynamicViscosityIndex,c=t?.thermalConductivityIndex,l=t?.densityIndex,u={materialKey:e,soundSpeed:Number.isInteger(o)&&o<r.length?r[o]:null,dynamicViscosity:Number.isInteger(s)&&s<r.length?r[s]:null,thermalConductivity:Number.isInteger(c)&&c<r.length?r[c]:null,density:Number.isInteger(l)&&l<r.length?r[l]:null,sourceFingerprint:t?.sourceFingerprint??null},d=i.gasByMaterialId.get(n);(!d||d.sourceFingerprint!==u.sourceFingerprint)&&(i.gasByMaterialId.set(n,u),a=!0)}return(a||!i.tableBuffer)&&Nn(i),Fn(i)}function Ln(e,{materialKey:t,materialId:n=null,packedData:r,sourceFingerprint:i=null,g6DebyeSamples:a=null}={}){if(!e||!t)return null;let o=r instanceof Float32Array?r:r?.data instanceof Float32Array?r.data:ArrayBuffer.isView(r)?new Float32Array(r.buffer,r.byteOffset,r.byteLength/4):null;if(!o||o.length<4)return null;let s=kn(o);if(s.length!==5)throw RangeError(`Triad A4 closure bundle expects 5 slots, got ${s.length}`);let c=Number.isInteger(n)?n:et(String(t)),l=jn(e),u=l.triadByMaterialId.get(c);return u&&i&&u.sourceFingerprint===i&&l.tableBuffer?Fn(l):(l.triadByMaterialId.set(c,{materialKey:String(t),sourceFingerprint:i??null,slices:s,g6DebyeSamples:Array.isArray(a)?a:null}),Nn(l),Fn(l))}function Rn(e){let t=e?On.get(k(e)):null;return!t||!t.tableBuffer||!t.materialMapBuffer||!t.receiptBuffer||t.functionCount<=0?Object.freeze({active:!1,generation:0,materialCount:0,functionCount:0,tableBuffer:null,materialMapBuffer:null,packedTableAndMapBuffer:null,receiptBuffer:null,status:Fn(t)}):Object.freeze({active:!0,generation:t.generation,materialCount:t.materialCount,functionCount:t.functionCount,tableBuffer:t.tableBuffer,materialMapBuffer:t.materialMapBuffer,packedTableAndMapBuffer:t.packedTableAndMapBuffer??t.tableBuffer,receiptBuffer:t.receiptBuffer,status:Fn(t)})}function zn(e){return Fn(e?On.get(k(e)):null)}function Bn({packedMap:e=!1,tableBinding:t=9,mapBinding:n=10,receiptBinding:r=11,sharedReceiptVar:i=null,sharedReceiptBaseWord:a=0}={}){let o=!!i,s=o?String(i):`triad_envelope_receipt`,c=e=>`${s}[${Math.max(0,Math.trunc(Number(a)||0))+e}u]`,l=[`@group(0) @binding(${t}) var<storage, read> triad_a4_table: array<f32>;`,...e?[]:[`@group(0) @binding(${n}) var<storage, read> triad_material_map: array<vec4<u32>>;`],...o?[]:[`@group(0) @binding(${r}) var<storage, read_write> triad_envelope_receipt: array<atomic<u32>>;`]].join(`
`),u=e?`  let total_words = arrayLength(&triad_a4_table);
  if (total_words < 10u) { return out; }
  let map_base = bitcast<u32>(triad_a4_table[total_words - 2u]);
  let row_count = bitcast<u32>(triad_a4_table[total_words - 1u]);
  for (var i = 0u; i < row_count; i = i + 1u) {
    let base = map_base + i * 8u;
    if (base + 7u >= total_words - 2u) { break; }
    let mat_w = bitcast<u32>(triad_a4_table[base]);
    if (mat_w == material_id) {
      out.found = 1u;
      out.helmholtz_slot = bitcast<u32>(triad_a4_table[base + 1u]);
      out.solid_slot = bitcast<u32>(triad_a4_table[base + 2u]);
      out.transport_base = bitcast<u32>(triad_a4_table[base + 3u]);
      out.gas_sound_slot = bitcast<u32>(triad_a4_table[base + 4u]);
      out.gas_visc_slot = bitcast<u32>(triad_a4_table[base + 5u]);
      out.gas_cond_slot = bitcast<u32>(triad_a4_table[base + 6u]);
      out.gas_dens_slot = bitcast<u32>(triad_a4_table[base + 7u]);
      return out;
    }
  }`:`  let row_count = arrayLength(&triad_material_map) / 2u;
  for (var i = 0u; i < row_count; i = i + 1u) {
    let r0 = triad_material_map[i * 2u];
    if (r0.x == material_id) {
      let r1 = triad_material_map[i * 2u + 1u];
      out.found = 1u;
      out.helmholtz_slot = r0.y;
      out.solid_slot = r0.z;
      out.transport_base = r0.w;
      out.gas_sound_slot = r1.x;
      out.gas_visc_slot = r1.y;
      out.gas_cond_slot = r1.z;
      out.gas_dens_slot = r1.w;
      return out;
    }
  }`;return`
${l}

${mn(`triad_a4_table`)}

const TRIAD_ABSENT_SLOT: u32 = ${Tn}u;

struct TriadMaterialSlots {
  found: u32,
  helmholtz_slot: u32,
  solid_slot: u32,
  transport_base: u32,
  gas_sound_slot: u32,
  gas_visc_slot: u32,
  gas_cond_slot: u32,
  gas_dens_slot: u32,
};

fn triad_lookup_material_slots(material_id: u32) -> TriadMaterialSlots {
  var out: TriadMaterialSlots;
  out.found = 0u;
  out.helmholtz_slot = TRIAD_ABSENT_SLOT;
  out.solid_slot = TRIAD_ABSENT_SLOT;
  out.transport_base = TRIAD_ABSENT_SLOT;
  out.gas_sound_slot = TRIAD_ABSENT_SLOT;
  out.gas_visc_slot = TRIAD_ABSENT_SLOT;
  out.gas_cond_slot = TRIAD_ABSENT_SLOT;
  out.gas_dens_slot = TRIAD_ABSENT_SLOT;
${u}
  return out;
}

fn apply_triad_a4_mechanics_envelopes(
  material_id_f: f32,
  temperature_k: f32,
  current_density: f32,
  volume_ratio_j: f32,
  base: PhaseMechanics
) -> PhaseMechanics {
  var out = base;
  if (!(temperature_k > 0.0) || !(current_density > 0.0) || !(volume_ratio_j > 0.0)) {
    return out;
  }
  let mat_id = u32(max(0.0, floor(material_id_f + 0.5)));
  let slots = triad_lookup_material_slots(mat_id);
  if (slots.found == 0u) {
    return out;
  }
  atomicAdd(&${c(0)}, 1u);

  // 1. A4 2-D (T, P) Gas response closures (strict in-box, CFL-ceiling safe).
  if (base.eos_model == 2.0 && slots.gas_sound_slot != TRIAD_ABSENT_SLOT) {
    let c_sq = base.sound_speed * base.sound_speed;
    let p_est = max(1.0, current_density * c_sq / 1.4);
    let r_cs = rf_eval(slots.gas_sound_slot, vec3<f32>(temperature_k, p_est, 0.0));
    if (r_cs.y == 1.0 && r_cs.x > 0.0 && rf_finite(r_cs.x)) {
      // Never exceed the CFL-admitted sound speed cap on explicit lanes.
      out.sound_speed = min(r_cs.x, max(base.sound_speed, 1.0));
      atomicAdd(&${c(4)}, 1u);
    } else {
      atomicAdd(&${c(5)}, 1u);
    }
    if (base.dynamic_viscosity > 0.0 && slots.gas_visc_slot != TRIAD_ABSENT_SLOT) {
      let r_mu = rf_eval(slots.gas_visc_slot, vec3<f32>(temperature_k, p_est, 0.0));
      if (r_mu.y == 1.0 && r_mu.x > 0.0 && rf_finite(r_mu.x)) {
        out.dynamic_viscosity = r_mu.x;
        atomicAdd(&${c(4)}, 1u);
      } else {
        atomicAdd(&${c(5)}, 1u);
      }
    }
  }

  // 2. Triad Eshkol Transport mu(T, rho) closure (only when viscosity enabled).
  if (slots.transport_base != TRIAD_ABSENT_SLOT) {
    let tr = triad_eval_transport(
      slots.transport_base,
      slots.transport_base + 1u,
      slots.transport_base + 2u,
      temperature_k,
      current_density
    );
    if (tr.w == 1.0) {
      if (base.dynamic_viscosity > 0.0 && base.eos_model != 2.0) {
        out.dynamic_viscosity = tr.y;
      }
      atomicAdd(&${c(3)}, 1u);
    } else {
      atomicAdd(&${c(5)}, 1u);
    }
  }

  // 3. Triad Eshkol Solid Hyperelastic Psi(J, T) tangent stiffness envelope.
  if (base.solid > 0.5 && slots.solid_slot != TRIAD_ABSENT_SLOT) {
    let sol = triad_eval_solid_hyperelastic(slots.solid_slot, volume_ratio_j, temperature_k);
    if (sol.w == 1.0) {
      atomicAdd(&${c(2)}, 1u);
      if (base.bulk > 0.0 && sol.z > 0.0 && sol.z <= base.bulk) {
        out.bulk = sol.z;
      }
    } else {
      atomicAdd(&${c(5)}, 1u);
    }
  }

  // 4. Triad Eshkol Fluid Helmholtz a(T, v) Maxwell-consistent K_T envelope.
  if (base.solid <= 0.5 && slots.helmholtz_slot != TRIAD_ABSENT_SLOT) {
    let v_spec = 1.0 / current_density;
    let helm = triad_eval_helmholtz(slots.helmholtz_slot, temperature_k, v_spec);
    if (helm.ok == 1u) {
      atomicAdd(&${c(1)}, 1u);
      if (base.bulk > 0.0 && helm.bulk_modulus_kt_pa > 0.0 && helm.bulk_modulus_kt_pa <= base.bulk) {
        out.bulk = helm.bulk_modulus_kt_pa;
      }
    } else {
      atomicAdd(&${c(5)}, 1u);
    }
  }

  return out;
}
`}var Vn=`peercompute.ulg.material-polytope-registry.v0`,Hn=`peercompute.ulg.material-polytope.element.v0`,Un=`peercompute.ulg.material-polytope.compound.v0`,Wn=`peercompute.ulg.material-polytope.crystal-structure.v0`;function Gn(e,t=null){let n=String(e||``).trim().toLowerCase();if(!n)return``;if(t==null||!Number.isFinite(Number(t)))return n;let r=Math.max(1,Math.trunc(Number(t)));return RegExp(`-${r}$`).test(n)?n:`${n}-${r}`}function Kn(e){let t=2166136261;for(let n=0;n<e.length;n+=1)t^=e.charCodeAt(n),t=Math.imul(t,16777619)>>>0;return t.toString(16).padStart(8,`0`)}function qn({schema:e=Hn,polytopeId:t,materialKey:r,polytopeFamily:i=`element`,phase:a=`solid`,tMinK:o,tMaxK:s,pMinPa:c=1,pMaxPa:l=1e9,extraInequalities:u=[],accuracyTier:d=n.TIER_2_REPRESENTATIVE_EFFECTIVE,closureHash:f=`derived-v1`,provenance:p={},crystalStructure:m=null}){let h=Math.max(.1,Number(o)),g=Math.max(h+.001,Number(s)),_=Math.max(1e-6,Number(c)),v=Math.max(_*1.01,Number(l)),y=Math.log10(_),b=Math.log10(v),x=Math.max(1e-6,g-h),S=Math.max(1e-6,b-y),C=[Object.freeze({axis:`temperatureK`,a:Object.freeze([-1,0]),b:-h,scale:x,label:`T >= ${h.toFixed(2)} K`}),Object.freeze({axis:`temperatureK`,a:Object.freeze([1,0]),b:g,scale:x,label:`T <= ${g.toFixed(2)} K`}),Object.freeze({axis:`log10PressurePa`,a:Object.freeze([0,-1]),b:-y,scale:S,label:`P >= ${_.toExponential(2)} Pa`}),Object.freeze({axis:`log10PressurePa`,a:Object.freeze([0,1]),b,scale:S,label:`P <= ${v.toExponential(2)} Pa`})],w=(Array.isArray(u)?u:[]).map(e=>Object.freeze({axis:e.axis||`coexistence`,a:Object.freeze([Number(e.a[0]),Number(e.a[1])]),b:Number(e.b),scale:Math.max(1e-6,Number(e.scale??Math.hypot(e.a[0]*x,e.a[1]*S))),label:String(e.label||`phase-boundary-facet`)})),T=Object.freeze([...C,...w]),E=Object.freeze([Object.freeze([h,_]),Object.freeze([g,_]),Object.freeze([g,v]),Object.freeze([h,v])]),D=w.map(e=>`${e.a[0].toFixed(4)},${e.a[1].toFixed(4)},${e.b.toFixed(4)}`).join(`;`);return Object.freeze({schema:e,schemaVersion:1,polytopeId:t,materialKey:String(r),polytopeFamily:i,phase:a,accuracyTier:d,axes:Object.freeze([Object.freeze({name:`temperatureK`,unit:`K`,min:h,max:g}),Object.freeze({name:`pressurePa`,unit:`Pa`,min:_,max:v,scale:`log10`})]),vertices:E,inequalities:T,crystalStructure:m?Object.freeze({...m}):null,invalidationKey:Kn(`${r}:${a}:${f}:${h}:${g}:${_}:${v}:${D}`),closureHash:String(f||`unhashed`),provenance:Object.freeze({...p||{},extrapolationPolicy:`fail-closed`})})}function Jn(e,t=null){let n=e.axes[0],r=e.axes[1],i=Math.log10(r.min),a=Math.log10(r.max),o=t===0||t==null&&(n.max-n.min)/Math.max(1,n.min)>=a-i,s=e.inequalities.slice(4);if(o){let t=(e.phase===`gas`||e.phase===`plasma`)&&n.max/Math.max(.001,n.min)>10?Math.sqrt(n.min*n.max):.5*(n.min+n.max);return[qn({...e,polytopeId:`${e.polytopeId}:tL`,tMinK:n.min,tMaxK:t,pMinPa:r.min,pMaxPa:r.max,extraInequalities:s}),qn({...e,polytopeId:`${e.polytopeId}:tR`,tMinK:t,tMaxK:n.max,pMinPa:r.min,pMaxPa:r.max,extraInequalities:s})]}let c=10**(.5*(i+a));return[qn({...e,polytopeId:`${e.polytopeId}:pL`,tMinK:n.min,tMaxK:n.max,pMinPa:r.min,pMaxPa:c,extraInequalities:s}),qn({...e,polytopeId:`${e.polytopeId}:pR`,tMinK:n.min,tMaxK:n.max,pMinPa:c,pMaxPa:r.max,extraInequalities:s})]}function Yn(e,{temperatureK:t,pressurePa:n=101325,boundaryBandFraction:r=.05}={}){let i=Number(t),a=Number(n);if(!e||!Number.isFinite(i)||!Number.isFinite(a)||!(a>0))return Object.freeze({inside:!1,status:`outside-domain`,minMarginNormalized:-1/0,violatedInequalities:Object.freeze([`invalid-state-coordinates`]),extrapolate:!1});let o=e.axes[0],s=e.axes[1],c=Math.max(1e-6,o.max-o.min),l=Math.max(1e-6,Math.log10(s.max)-Math.log10(s.min)),u=[i,Math.log10(a)],d=[c,c,l,l],f=[],p=1/0;for(let t=0;t<e.inequalities.length;t+=1){let n=e.inequalities[t],r=Math.max(1e-6,Number(n.scale??d[t]??1)),i=n.b-(n.a[0]*u[0]+n.a[1]*u[1]),a=i/r;a<p&&(p=a),i<0&&f.push(n.label)}return f.length>0?Object.freeze({inside:!1,status:`outside-domain`,minMarginNormalized:p,violatedInequalities:Object.freeze(f),extrapolate:!1}):Object.freeze({inside:!0,status:p<=r?`boundary`:`accepted`,minMarginNormalized:p,violatedInequalities:Object.freeze([]),extrapolate:!1})}function Xn(){let e=new Map,t=new Map,i=new Map;function a(n,r,{massNumberA:a=null}={}){let o=Gn(n,a),s=Object.freeze([...r]),c=e.get(o)||[];for(let e of c)t.delete(e.polytopeId),i.delete(e.polytopeId);e.set(o,s);for(let e of s)t.set(e.polytopeId,e),e.fit&&i.set(e.polytopeId,Object.freeze({...e.fit,polytopeId:e.polytopeId,invalidationKey:e.invalidationKey,closureHash:e.closureHash}));return s}function o({materialKey:e,massNumberA:t=null,family:r=`element`,meltingPointK:i=null,boilingPointK:o=null,ionizationTempK:s=null,meltingSlopeKPerLogP:c=0,boilingSlopeKPerLogP:l=0,maxTemperatureK:u=6e3,minPressurePa:d=1,maxPressurePa:f=1e9,accuracyTier:p=n.TIER_2_REPRESENTATIVE_EFFECTIVE,closureHash:m=`derived-v1`,crystalStructure:h=null,provenance:g={}}={}){let _=String(e||``).trim();if(!_)throw TypeError(`discoverMaterialPolytopes requires a non-empty materialKey`);let v=t!=null&&Number.isFinite(Number(t))?`${_}-${Math.max(1,Math.trunc(Number(t)))}`:_,y=h?Wn:r===`compound`?Un:Hn,b=Number(i),x=Number(o),S=Number(s),C=Math.max(Number(u)||6e3,(x||b||300)+500),w=Math.log10(101325),T=Number(c)||0,E=Number(l)||0,D=Math.log10(Math.max(1e-6,Number(d))),O=Math.log10(Math.max(Number(d)*1.01,Number(f))),k=[];if(Number.isFinite(b)&&b>1){let e=T===0?[]:[{axis:`clausius-clapeyron-melting`,a:[1,-T],b:b-T*w,label:`T <= T_m(P)`}],t=Math.max(b,b+T*(O-w),b+T*(D-w));k.push(qn({schema:y,polytopeId:`${v.toLowerCase()}:solid:${Kn(m)}`,materialKey:v,polytopeFamily:r,phase:`solid`,tMinK:1,tMaxK:t,pMinPa:d,pMaxPa:f,extraInequalities:e,accuracyTier:p,closureHash:m,provenance:g,crystalStructure:h}))}if(Number.isFinite(b)&&Number.isFinite(x)&&x>b+1){let e=[];T!==0&&e.push({axis:`clausius-clapeyron-melting`,a:[-1,T],b:-(b-T*w),label:`T >= T_m(P)`}),E!==0&&e.push({axis:`clausius-clapeyron-boiling`,a:[1,-E],b:x-E*w,label:`T <= T_b(P)`});let t=Math.max(1,Math.min(b,b+T*(D-w),b+T*(O-w))),n=Math.max(x,x+E*(O-w),x+E*(D-w));k.push(qn({schema:y,polytopeId:`${v.toLowerCase()}:liquid:${Kn(m)}`,materialKey:v,polytopeFamily:r,phase:`liquid`,tMinK:t,tMaxK:n,pMinPa:d,pMaxPa:f,extraInequalities:e,accuracyTier:p,closureHash:m,provenance:g}))}let A=Number.isFinite(x)&&x>1?x:Number.isFinite(b)&&b>1?b:1,j=E!==0&&Number.isFinite(x)&&x>1?[{axis:`clausius-clapeyron-boiling`,a:[-1,E],b:-(x-E*w),label:`T >= T_b(P)`}]:[],M=Number.isFinite(S)&&S>A+50?S:C,N=Math.max(1,Math.min(A,A+E*(D-w),A+E*(O-w)));return k.push(qn({schema:y,polytopeId:`${v.toLowerCase()}:gas:${Kn(m)}`,materialKey:v,polytopeFamily:r,phase:`gas`,tMinK:N,tMaxK:M,pMinPa:d,pMaxPa:f,extraInequalities:j,accuracyTier:p,closureHash:m,provenance:g})),Number.isFinite(S)&&S>A+50&&k.push(qn({schema:y,polytopeId:`${v.toLowerCase()}:plasma:${Kn(m)}`,materialKey:v,polytopeFamily:r,phase:`plasma`,tMinK:S,tMaxK:Math.max(C,S*10),pMinPa:d,pMaxPa:f,accuracyTier:p,closureHash:m,provenance:g})),a(v,k)}function s(t,{temperatureK:n,pressurePa:r=101325,closureHash:a=null,massNumberA:o=null}={}){let s=e.get(Gn(t,o))||[],c=null;for(let e of s){if(a&&e.closureHash!==a)continue;let t=Yn(e,{temperatureK:n,pressurePa:r});t.inside&&(!c||t.minMarginNormalized>c.membership.minMarginNormalized)&&(c={polytope:e,membership:t})}if(!c)return Object.freeze({found:!1,status:`outside-domain`,polytope:null,membership:null,fit:null});let l=i.get(c.polytope.polytopeId)??null,u=!!(l&&l.invalidationKey===c.polytope.invalidationKey);return Object.freeze({found:!0,status:c.membership.status,polytope:c.polytope,membership:c.membership,fit:u?l:null})}function c(e,n){let r=t.get(e);if(!r)throw RangeError(`Unknown polytopeId: ${e}`);let a=Object.freeze({...n,polytopeId:e,invalidationKey:r.invalidationKey,closureHash:r.closureHash});return i.set(e,a),a}function l(t,{materialIndex:n=0,massNumberA:a=null}={}){return r((e.get(Gn(t,a))||[]).map(e=>({...e,fit:i.get(e.polytopeId)??e.fit??null})),{materialIndex:n})}function u(){let n={};for(let[t,r]of e.entries())n[t]=r.map(e=>({...e,fit:i.get(e.polytopeId)??e.fit??null}));return Object.freeze({schema:h,schemaVersion:1,materialCount:e.size,polytopeCount:t.size,fittedCount:i.size,materials:n})}function d(){return Object.freeze({schema:Vn,materialCount:e.size,polytopeCount:t.size,fittedCount:i.size})}return Object.freeze({schema:Vn,discoverMaterialPolytopes:o,registerMaterialPolytopes:a,resolveState:s,registerResponseFit:c,packMaterialAtlasGpu:l,exportPolytopeAtlas:u,getPolytopes:(t,{massNumberA:n=null}={})=>e.get(Gn(t,n))||Object.freeze([]),snapshot:d})}var Zn=`peercompute.ulg.a4-response-function-fit-gpu.v1`,Z=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Qn=`
struct FitParams {
  // dim (1 or 2), n0 (nodes axis 0), n1 (nodes axis 1, 1 for 1D), heldout_count
  dims: vec4<u32>,
  // deg0, deg1, coeff_count, flags
  degrees: vec4<u32>,
  // lo0, hi0, lo1, hi1
  box_bounds: vec4<f32>,
  // rel_tol, abs_floor, safety_factor, unused
  tol: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: FitParams;
// Chebyshev-node samples: length = n0 * n1 (row-major i0 * n1 + i1)
@group(0) @binding(1) var<storage, read> node_samples: array<f32>;
// Held-out probe rows: vec4<f32>(x0, x1, expected_y, 0.0)
@group(0) @binding(2) var<storage, read> heldout_samples: array<vec4<f32>>;
// Output Chebyshev coefficients: length = (deg0 + 1) * (deg1 + 1)
@group(0) @binding(3) var<storage, read_write> coeffs: array<f32>;
// Receipt: [0]=valid(1/0), [1]=nonfinite_count, [2]=max_rel_err_nano (1e9 scaled), [3]=max_abs_err_micro (1e6 scaled)
@group(0) @binding(4) var<storage, read_write> receipt: array<atomic<u32>>;

const PI: f32 = 3.14159265358979323846;

fn finite_f32(v: f32) -> bool {
  return v == v && abs(v) <= 3.402823e38;
}

@compute @workgroup_size(64)
fn reset_fit_receipt(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 4u) {
    atomicStore(&receipt[id.x], select(0u, 1u, id.x == 0u));
  }
}

// Gauss-Chebyshev first-kind discrete cosine projection (exact for polynomials <= degree):
//   c_{k0,k1} = scale0 * scale1 * sum_{j0=0..n0-1} sum_{j1=0..n1-1} f(x_{j0}, x_{j1})
//               * cos(k0 * (j0 + 0.5) * pi / n0) * cos(k1 * (j1 + 0.5) * pi / n1)
@compute @workgroup_size(64)
fn project_chebyshev_coeffs(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let c0 = params.degrees.x + 1u;
  let c1 = params.degrees.y + 1u;
  let total_coeffs = c0 * c1;
  if (idx >= total_coeffs) { return; }
  let k0 = idx / c1;
  let k1 = idx % c1;
  let n0 = params.dims.y;
  let n1 = max(1u, params.dims.z);
  let inv_n0 = 1.0 / f32(n0);
  let inv_n1 = 1.0 / f32(n1);
  let scale0 = select(2.0 * inv_n0, inv_n0, k0 == 0u);
  let scale1 = select(select(2.0 * inv_n1, inv_n1, k1 == 0u), 1.0, params.dims.x == 1u);

  var sum = 0.0;
  for (var j0 = 0u; j0 < n0; j0 = j0 + 1u) {
    let t0 = cos(f32(k0) * (f32(j0) + 0.5) * PI * inv_n0);
    for (var j1 = 0u; j1 < n1; j1 = j1 + 1u) {
      let val = node_samples[j0 * n1 + j1];
      if (!finite_f32(val)) {
        atomicAdd(&receipt[1], 1u);
        atomicStore(&receipt[0], 0u);
        coeffs[idx] = 0.0;
        return;
      }
      let t1 = select(cos(f32(k1) * (f32(j1) + 0.5) * PI * inv_n1), 1.0, params.dims.x == 1u);
      sum = sum + val * t0 * t1;
    }
  }
  coeffs[idx] = scale0 * scale1 * sum;
}

fn clenshaw_1d(u: f32, base: u32, count: u32) -> f32 {
  var b1 = 0.0;
  var b2 = 0.0;
  let two_u = 2.0 * u;
  for (var step = 0u; step < count; step = step + 1u) {
    let k = count - 1u - step;
    if (k == 0u) {
      return coeffs[base] + u * b1 - b2;
    }
    let b0 = coeffs[base + k] + two_u * b1 - b2;
    b2 = b1;
    b1 = b0;
  }
  return 0.0;
}

fn eval_fitted(x0: f32, x1: f32) -> f32 {
  let u0 = clamp(
    2.0 * (x0 - params.box_bounds.x) / max(params.box_bounds.y - params.box_bounds.x, 1.0e-30) - 1.0,
    -1.0, 1.0
  );
  let c0 = params.degrees.x + 1u;
  let c1 = params.degrees.y + 1u;
  if (params.dims.x == 1u) {
    return clenshaw_1d(u0, 0u, c0);
  }
  let u1 = clamp(
    2.0 * (x1 - params.box_bounds.z) / max(params.box_bounds.w - params.box_bounds.z, 1.0e-30) - 1.0,
    -1.0, 1.0
  );
  var b1 = 0.0;
  var b2 = 0.0;
  let two_u0 = 2.0 * u0;
  for (var step = 0u; step < c0; step = step + 1u) {
    let k0 = c0 - 1u - step;
    let row_val = clenshaw_1d(u1, k0 * c1, c1);
    if (k0 == 0u) {
      return row_val + u0 * b1 - b2;
    }
    let b0 = row_val + two_u0 * b1 - b2;
    b2 = b1;
    b1 = b0;
  }
  return 0.0;
}

@compute @workgroup_size(64)
fn verify_heldout(@builtin(global_invocation_id) id: vec3<u32>) {
  let p = id.x;
  if (p >= params.dims.w) { return; }
  let sample = heldout_samples[p];
  let expected = sample.z;
  let predicted = eval_fitted(sample.x, sample.y);
  if (!finite_f32(expected) || !finite_f32(predicted)) {
    atomicAdd(&receipt[1], 1u);
    atomicStore(&receipt[0], 0u);
    return;
  }
  let abs_err = abs(predicted - expected);
  let denom = max(params.tol.y, abs(expected));
  let rel_err = abs_err / denom;
  let rel_nano = u32(clamp(rel_err * 1.0e9, 0.0, 4294967000.0));
  let abs_micro = u32(clamp(abs_err * 1.0e6, 0.0, 4294967000.0));
  atomicMax(&receipt[2], rel_nano);
  atomicMax(&receipt[3], abs_micro);
  if (rel_err > params.tol.x) {
    atomicStore(&receipt[0], 0u);
  }
}
`;function $n(e,t,n){let r=new Float64Array(n),i=.5*(e+t),a=.5*(t-e);for(let e=0;e<n;e+=1)r[e]=i+a*Math.cos((e+.5)*Math.PI/n);return r}async function er(e,{box:t,degrees:n,nodeSamples:r,heldOutSamples:i,relativeTolerance:a=1e-4,absoluteFloor:o=1e-12,safetyFactor:s=2,id:c=`a4-gpu-fit`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`fitResponseFunctionWebGpu requires a live WebGPU GPUDevice`);let l=Array.isArray(t)?t.length:0;if(l!==1&&l!==2)throw RangeError(`fitResponseFunctionWebGpu supports 1D and 2D closures (got dim=${l})`);let u=Math.max(0,Math.min(31,Math.trunc(Number(n?.[0])||0))),d=l===2?Math.max(0,Math.min(31,Math.trunc(Number(n?.[1])||0))):0,f=u+1,p=l===2?d+1:1,m=f*p,h=r instanceof Float32Array?r:Float32Array.from(r);if(h.length!==m)throw RangeError(`nodeSamples length ${h.length} must equal ${m}`);let g=Math.max(1,Math.floor((i?.length??0)/4)),_=i instanceof Float32Array?i:Float32Array.from(i?.length?i:[t[0][0],l===2?t[1][0]:0,h[0],0]),v=[M(0,`uniform`),M(1,`read-only-storage`),M(2,`read-only-storage`),M(3,`storage`),M(4,`storage`)],y=j(e,{cacheKey:`ulg-a4-rf-fit-reset.v1`,label:`ulg-a4-rf-fit-reset`,code:Qn,entryPoint:`reset_fit_receipt`,bindings:v}),b=j(e,{cacheKey:`ulg-a4-rf-fit-project.v1`,label:`ulg-a4-rf-fit-project`,code:Qn,entryPoint:`project_chebyshev_coeffs`,bindings:v}),x=j(e,{cacheKey:`ulg-a4-rf-fit-verify.v1`,label:`ulg-a4-rf-fit-verify`,code:Qn,entryPoint:`verify_heldout`,bindings:v}),S=new ArrayBuffer(64),C=new Uint32Array(S),w=new Float32Array(S);C.set([l,f,p,g],0),C.set([u,d,m,0],4),w.set([Number(t[0][0]),Number(t[0][1]),l===2?Number(t[1][0]):0,l===2?Number(t[1][1]):1],8),w.set([Number(a),Number(o),Number(s),0],12);let T=(t,n,r)=>{let i=typeof n==`number`?Math.max(16,n):Math.max(16,n.byteLength),a=e.createBuffer({label:t,size:i,usage:r|Z.COPY_DST});return typeof n!=`number`&&e.queue.writeBuffer(a,0,n),a},E=T(`ulg-a4-fit-params`,S,Z.UNIFORM),D=T(`ulg-a4-fit-samples`,h,Z.STORAGE),O=T(`ulg-a4-fit-heldout`,_,Z.STORAGE),k=T(`ulg-a4-fit-coeffs`,m*4,Z.STORAGE|Z.COPY_SRC),A=T(`ulg-a4-fit-receipt`,16,Z.STORAGE|Z.COPY_SRC),N=e.createBuffer({label:`ulg-a4-fit-read-coeffs`,size:Math.max(16,m*4),usage:Z.MAP_READ|Z.COPY_DST}),P=e.createBuffer({label:`ulg-a4-fit-read-receipt`,size:16,usage:Z.MAP_READ|Z.COPY_DST});try{let n=e.createBindGroup({layout:b.bindGroupLayout,entries:[E,D,O,k,A].map((e,t)=>({binding:t,resource:{buffer:e}}))}),r=e.createCommandEncoder({label:`ulg-a4-rf-fit`}),i=r.beginComputePass({label:`ulg-a4-rf-fit-pass`});i.setBindGroup(0,n),i.setPipeline(y.pipeline),i.dispatchWorkgroups(1),i.setPipeline(b.pipeline),i.dispatchWorkgroups(Math.ceil(m/64)),i.setPipeline(x.pipeline),i.dispatchWorkgroups(Math.ceil(g/64)),i.end(),r.copyBufferToBuffer(k,0,N,0,m*4),r.copyBufferToBuffer(A,0,P,0,16),e.queue.submit([r.finish()]),await Promise.all([N.mapAsync(Z.MAP_READ),P.mapAsync(Z.MAP_READ)]);let a=new Float32Array(N.getMappedRange().slice(0,m*4)),o=new Uint32Array(P.getMappedRange().slice(0,16));N.unmap(),P.unmap();let f=o[2]/1e9,p=o[3]/1e6,h=o[1],_=o[0]===1&&h===0,v=20+m,S=new Float32Array(v);return S[0]=1,S[4]=l,S[5]=u,S[6]=d,S[7]=0,S[8]=Number(t[0][0]),S[9]=Number(t[0][1]),S[10]=l===2?Number(t[1][0]):0,S[11]=l===2?Number(t[1][1]):0,S[12]=0,S[13]=0,S[14]=20,S[15]=m,S[16]=p*s,S[17]=f,S[18]=+!!_,S[19]=0,S.set(a,20),Object.freeze({schema:Zn,id:c,backend:`webgpu`,dim:l,degrees:Object.freeze(l===1?[u]:[u,d]),box:Object.freeze(t.map(([e,t])=>Object.freeze([Number(e),Number(t)]))),coefficients:a,valid:_,nonFiniteCount:h,maxRelativeError:f,maxAbsoluteError:p,uncertaintyBound:p*s,packedGpuTable:Object.freeze({schema:en,functionCount:1,data:S})})}finally{for(let e of[E,D,O,k,A,N,P])e.destroy()}}var tr=`ulg.gpumath.polytope-chebyshev-fit.v1`;function nr(e,t,n,r,i,a,o=`linear`){let s=t+1,c=n+1,l=Math.max(-1,Math.min(1,2*(i-r[0][0])/Math.max(r[0][1]-r[0][0],1e-30)-1)),u=Math.max(-1,Math.min(1,2*(a-r[1][0])/Math.max(r[1][1]-r[1][0],1e-30)-1)),d=(t,n,r)=>{let i=0,a=0;for(let o=r-1;o>=1;--o){let r=e[n+o]+2*t*i-a;a=i,i=r}return e[n]+t*i-a},f=0,p=0;for(let e=s-1;e>=1;--e){let t=d(u,e*c,c)+2*l*f-p;p=f,f=t}let m=d(u,0,c)+l*f-p;return o===`exp`?Math.exp(Math.max(-80,Math.min(80,m))):m}async function rr(e,t,n,{degrees:i=[5,4],relativeTolerance:a=.01,requirePositive:o=!0,maxDepth:s=2,propertyName:c=`densityKgPerM3`,logScale:l=!1}={}){let u=async(t,r)=>{let d=t.axes[0].min,f=t.axes[0].max,p=Math.log10(Math.max(1e-12,t.axes[1].min)),m=Math.log10(Math.max(1e-12,t.axes[1].max)),h=i[0]+1,g=i[1]+1,_=$n(d,f,h),v=$n(p,m,g),y=new Float32Array(h*g),b=1/0;for(let e=0;e<h;e+=1)for(let t=0;t<g;t+=1){let r=Number(n(_[e],10**v[t]));r<b&&(b=r),y[e*g+t]=l?Math.log(Math.max(1e-30,r)):r}let x=[];for(let e=1;e<=5;e+=1)x.push(d+e/6*(f-d));let S=f/Math.max(.001,d);if(S>2.5)for(let e=1;e<=5;e+=1)x.push(d*S**(e/6));300>d&&300<f&&x.push(300);let C=[],w=[];for(let e of x)for(let r=1;r<=5;r+=1){let i=p+r/6*(m-p),a=10**i;if(Yn(t,{temperatureK:e,pressurePa:a}).inside){let t=Number(n(e,a));w.push([e,i,t]),C.push(e,i,l?Math.log(Math.max(1e-30,t)):t,0)}}if(C.length===0){let e=.5*(d+f),t=.5*(p+m),r=Number(n(e,10**t));w.push([e,t,r]),C.push(e,t,l?Math.log(Math.max(1e-30,r)):r,0)}let T=await er(e,{id:`${t.polytopeId}:${c}`,box:[[d,f],[p,m]],degrees:i,nodeSamples:y,heldOutSamples:Float32Array.from(C),relativeTolerance:l?Math.max(a,.5):a}),E=T.maxRelativeError,D=.5*(d+f);if(l&&T.coefficients){let e=0,t=[[d,f],[p,m]];for(let[n,r,a]of w){let o=nr(T.coefficients,i[0],i[1],t,n,r,`exp`),s=Math.abs(o-a)/Math.max(1e-30,Math.abs(a));s>e&&(e=s,D=n)}E=e}let O=l?Number.isFinite(E)&&E<=a:T.valid,k=!o||b>0;if((!O||!k)&&r<s){let e=0,n=0;for(let t=1;t<h-1;t+=1)for(let n=0;n<g;n+=1){let r=Math.abs(y[(t+1)*g+n]-2*y[t*g+n]+y[(t-1)*g+n]);r>e&&(e=r)}for(let e=0;e<h;e+=1)for(let t=1;t<g-1;t+=1){let r=Math.abs(y[e*g+(t+1)]-2*y[e*g+t]+y[e*g+(t-1)]);r>n&&(n=r)}let[i,a]=Jn(t,l&&S>6&&e>=.25*n&&D<d+.35*(f-d)?0:n>e*1.05?1:e>n*1.05?0:r%2),[o,s]=await Promise.all([u(i,r+1),u(a,r+1)]);return[...o,...s]}return[Object.freeze({...t,fit:Object.freeze({...T,maxRelativeError:E,uncertaintyBound:l?Math.max(E*1.15,1e-4):T.uncertaintyBound,valueTransform:l?`exp`:`linear`,propertyName:c,valid:O&&k,positivityOk:k})})]},d=await u(t,0),f=r(d);return Object.freeze({schema:tr,propertyName:c,polytopes:Object.freeze(d),packedGpuAtlas:f})}var ir=`ulg.polytope-atlas-persistent-cache.v1`,ar=`ulg-polytope-atlas-cache-v1`,or=`ulg-polytope-atlas-cache-v1`,sr=`atlases`;function cr(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t=Math.imul(t^i,16777619)>>>0,n=Math.imul(n^i+(r&255),2246822507)>>>0}return`${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}function lr(e){return String(e||`mat`).replace(/[^a-zA-Z0-9_-]/g,`_`).slice(0,40)||`mat`}function ur(e={}){let t=String(e.materialKey||``).trim();if(!t)throw TypeError(`Polytope atlas cache descriptor requires materialKey`);let n=String(e.family||`element`),r=String(e.closureHash||``),i=String(e.generatorFingerprint||`ulg-foundation-v1`),a=String(e.builderSchema||`ulg.polytope-atlas-builder.v1`),o=Math.max(.001,Number(e.pressureRangePa?.[0]??100)),s=Math.max(o*10,Number(e.pressureRangePa?.[1]??1e10)),c=Math.max(1,Math.trunc(Number(e.degrees?.[0]??5))),l=Math.max(1,Math.trunc(Number(e.degrees?.[1]??5))),u=Number(e.relativeTolerance??.02),d=Math.max(0,Math.trunc(Number(e.maxBisectDepth??3))),f=Math.max(0,Math.trunc(Number(e.materialIndex??0))),p={schema:ir,builderSchema:a,materialKey:t,family:n,closureHash:r,generatorFingerprint:i,pressureRangePa:[o,s],degrees:[c,l],relativeTolerance:u,maxBisectDepth:d,materialIndex:f},m=cr(JSON.stringify(p)),h=`${lr(t)}-${m}`;return Object.freeze({...p,pressureRangePa:Object.freeze(p.pressureRangePa),degrees:Object.freeze(p.degrees),cacheKey:h})}function dr(e){let t=e?.fit?.coefficients,n=t instanceof Float32Array?Array.from(t):Array.isArray(t)?t.map(Number):[];return{polytopeId:String(e.polytopeId||``),materialKey:String(e.materialKey||``),family:String(e.family||`element`),phase:String(e.phase||`solid`),accuracyTier:e.accuracyTier,closureHash:String(e.closureHash||``),invalidationKey:String(e.invalidationKey||e.closureHash||``),axes:Array.isArray(e.axes)?e.axes.map(e=>({...e})):[],inequalities:Array.isArray(e.inequalities)?e.inequalities.map(e=>({...e,a:Array.isArray(e.a)?e.a.map(Number):[]})):[],crystalStructure:e.crystalStructure?{...e.crystalStructure}:null,provenance:e.provenance?{...e.provenance}:null,fit:e.fit?{...e.fit,degrees:Array.isArray(e.fit.degrees)?e.fit.degrees.map(Number):[0,0],coefficients:n}:null}}function fr(e,t){let n=e.cacheKey?e:ur(e);if(!t||!Array.isArray(t.polytopes)||t.polytopes.length===0)throw TypeError(`Cannot cache empty or malformed polytope atlas`);let r=t.packedGpuAtlas?.data;if(!(r instanceof Float32Array)||r.length<16)throw TypeError(`Cannot cache polytope atlas without packed Float32Array GPU data`);return{schema:ir,atlasSchema:t.schema||`ulg.polytope-atlas.v1`,builderSchema:n.builderSchema,cacheKey:n.cacheKey,storedAtMs:Date.now(),materialKey:n.materialKey,family:n.family,accuracyTier:t.accuracyTier,closureHash:n.closureHash,generatorFingerprint:n.generatorFingerprint,pressureRangePa:[n.pressureRangePa[0],n.pressureRangePa[1]],degrees:[n.degrees[0],n.degrees[1]],relativeTolerance:n.relativeTolerance,maxBisectDepth:n.maxBisectDepth,materialIndex:n.materialIndex,polytopeCount:t.polytopes.length,polytopes:t.polytopes.map(dr),packedGpuAtlas:{schema:t.packedGpuAtlas.schema||`ulg.polytope-atlas-gpu-buffer.v1`,polytopeCount:t.packedGpuAtlas.polytopeCount,totalFacets:t.packedGpuAtlas.totalFacets,totalCoeffs:t.packedGpuAtlas.totalCoeffs,data:Array.from(r)}}}function pr(e,t,n=`memory`){let i=t.cacheKey?t:ur(t);if(!e||typeof e!=`object`)return{ok:!1,reason:`envelope-not-object`};if(e.schema!==`ulg.polytope-atlas-persistent-cache.v1`)return{ok:!1,reason:`schema-mismatch:${e.schema}`};if(e.cacheKey!==i.cacheKey)return{ok:!1,reason:`cache-key-mismatch`};if(e.materialKey!==i.materialKey)return{ok:!1,reason:`material-key-mismatch`};if(e.closureHash!==i.closureHash)return{ok:!1,reason:`closure-hash-stale`};if(e.generatorFingerprint!==i.generatorFingerprint)return{ok:!1,reason:`generator-fingerprint-stale`};if(!Array.isArray(e.pressureRangePa)||e.pressureRangePa.length!==2||Math.abs(Number(e.pressureRangePa[0])-i.pressureRangePa[0])>1e-6*Math.max(1,i.pressureRangePa[0])||Math.abs(Number(e.pressureRangePa[1])-i.pressureRangePa[1])>1e-6*Math.max(1,i.pressureRangePa[1]))return{ok:!1,reason:`pressure-range-mismatch`};if(!Array.isArray(e.polytopes)||e.polytopes.length===0)return{ok:!1,reason:`empty-polytopes`};if(e.polytopeCount!==e.polytopes.length)return{ok:!1,reason:`polytope-count-mismatch`};let a=[];for(let t=0;t<e.polytopes.length;t+=1){let n=e.polytopes[t];if(!n||typeof n!=`object`||!n.fit||n.fit.valid!==!0)return{ok:!1,reason:`invalid-polytope-fit:${t}`};let r=n.fit.degrees;if(!Array.isArray(r)||r.length<2||!(r[0]>=0)||!(r[1]>=0))return{ok:!1,reason:`invalid-degrees:${t}`};let i=(Math.trunc(r[0])+1)*(Math.trunc(r[1])+1);if(!Array.isArray(n.fit.coefficients)||n.fit.coefficients.length!==i)return{ok:!1,reason:`coeff-length-mismatch:${t}`};let o=new Float32Array(i);for(let e=0;e<i;e+=1){let r=Number(n.fit.coefficients[e]);if(!Number.isFinite(r))return{ok:!1,reason:`non-finite-coeff:${t}:${e}`};o[e]=r}if(!Array.isArray(n.axes)||n.axes.length<2||!Array.isArray(n.inequalities))return{ok:!1,reason:`invalid-geometry:${t}`};for(let e of n.inequalities){if(!e||!Array.isArray(e.a)||e.a.length<2||!Number.isFinite(Number(e.b)))return{ok:!1,reason:`invalid-inequality:${t}`};if(!Number.isFinite(Number(e.a[0]))||!Number.isFinite(Number(e.a[1])))return{ok:!1,reason:`non-finite-inequality:${t}`}}a.push(Object.freeze({...n,axes:Object.freeze(n.axes.map(e=>Object.freeze({...e}))),inequalities:Object.freeze(n.inequalities.map(e=>Object.freeze({...e,a:Object.freeze([...e.a])}))),fit:Object.freeze({...n.fit,degrees:Object.freeze([Math.trunc(r[0]),Math.trunc(r[1])]),coefficients:o,valid:!0})}))}let o=e.packedGpuAtlas;if(!o||!Array.isArray(o.data)||o.data.length<16)return{ok:!1,reason:`missing-packed-gpu-data`};let s=new Float32Array(o.data.length);for(let e=0;e<o.data.length;e+=1){let t=Number(o.data[e]);if(!Number.isFinite(t))return{ok:!1,reason:`non-finite-packed-float:${e}`};s[e]=t}if(Math.round(s[0])!==a.length)return{ok:!1,reason:`packed-header-count-mismatch`};let c=r(a,{materialIndex:i.materialIndex});if(c.data.length!==s.length)return{ok:!1,reason:`packed-layout-length-mismatch`};let l=Xn();return l.registerMaterialPolytopes(i.materialKey,a),{ok:!0,atlas:Object.freeze({schema:e.atlasSchema||`ulg.polytope-atlas.v1`,builderSchema:i.builderSchema,materialKey:i.materialKey,family:i.family,accuracyTier:e.accuracyTier,closureHash:i.closureHash,pressureRangePa:i.pressureRangePa,polytopeCount:a.length,polytopes:Object.freeze(a),packedGpuAtlas:Object.freeze({schema:o.schema||`ulg.polytope-atlas-gpu-buffer.v1`,polytopeCount:a.length,totalFacets:Number(o.totalFacets??c.totalFacets),totalCoeffs:Number(o.totalCoeffs??c.totalCoeffs),data:s}),registry:l,cacheStatus:`hit`,cacheBackend:n,cacheKey:i.cacheKey})}}function mr(e){let t=null,n=async()=>(t||=(async()=>(await e()).getDirectoryHandle(ar,{create:!0}))(),t),r=e=>`${e}.json`;return{name:`opfs`,async readRaw(e){let t=await n();try{return await(await(await t.getFileHandle(r(e),{create:!1})).getFile()).text()}catch(e){if(e?.name===`NotFoundError`)return null;throw e}},async writeRaw(e,t){let i=await(await n()).getFileHandle(r(e),{create:!0});if(typeof i.createWritable!=`function`)throw Error(`OPFS FileSystemFileHandle.createWritable unavailable`);let a=await i.createWritable();await a.write(t),await a.close()},async deleteKey(e){let t=await n();try{await t.removeEntry(r(e))}catch(e){if(e?.name!==`NotFoundError`)throw e}},async listKeys(){let e=await n(),t=[];if(typeof e.keys==`function`)for await(let n of e.keys())String(n).endsWith(`.json`)&&t.push(String(n).slice(0,-5));else if(typeof e.entries==`function`)for await(let[n]of e.entries())String(n).endsWith(`.json`)&&t.push(String(n).slice(0,-5));return t},async clear(){let e=await this.listKeys();for(let t of e)await this.deleteKey(t)}}}function hr(e,t=or){let n=null,r=()=>(n||=new Promise((n,r)=>{let i=e.open(t,1);i.onupgradeneeded=()=>{let e=i.result;e.objectStoreNames.contains(`atlases`)||e.createObjectStore(sr)},i.onsuccess=()=>n(i.result),i.onerror=()=>r(i.error||Error(`IndexedDB open failed`))}),n),i=async(e,t)=>{let n=await r();return new Promise((r,i)=>{let a=t(n.transaction(sr,e).objectStore(sr));a.onsuccess=()=>r(a.result),a.onerror=()=>i(a.error||Error(`IndexedDB request failed`))})};return{name:`indexeddb`,async readRaw(e){let t=await i(`readonly`,t=>t.get(e));return t==null?null:String(t)},async writeRaw(e,t){await i(`readwrite`,n=>n.put(t,e))},async deleteKey(e){await i(`readwrite`,t=>t.delete(e))},async listKeys(){let e=await i(`readonly`,e=>e.getAllKeys());return Array.isArray(e)?e.map(String):[]},async clear(){await i(`readwrite`,e=>e.clear())}}}function gr(){let e=new Map;return{name:`memory`,async readRaw(t){return e.has(t)?e.get(t):null},async writeRaw(t,n){e.set(t,String(n))},async deleteKey(t){e.delete(t)},async listKeys(){return[...e.keys()]},async clear(){e.clear()}}}function _r({backend:e=`auto`,opfsGetDirectory:t=null,indexedDBFactory:n=null,dbName:r=or,maxEntries:i=192}={}){let a={backend:`uninitialized`,hits:0,misses:0,writes:0,evictions:0,staleRejections:0,errors:0,bytesWritten:0,lastRejectionReason:null},o=null,s=async()=>o||(o=(async()=>{let i=e===`auto`||e===`opfs`,o=e===`auto`||e===`indexeddb`,s=t||(typeof globalThis.navigator?.storage?.getDirectory==`function`?()=>globalThis.navigator.storage.getDirectory():null);if(i&&s)try{let e=mr(s),t=`__ulg_opfs_probe__`;return await e.writeRaw(t,`{"ok":true}`),await e.deleteKey(t),a.backend=`opfs`,e}catch{if(e===`opfs`)return a.backend=`memory`,gr()}let c=n||(globalThis.indexedDB===void 0?null:globalThis.indexedDB);if(o&&c&&typeof c.open==`function`)try{let e=hr(c,r);return await e.listKeys(),a.backend=`indexeddb`,e}catch{}return a.backend=`memory`,gr()})(),o);return Object.freeze({schema:ir,async getBackend(){return(await s()).name},async get(e){let t=e?.cacheKey?e:ur(e),n=await s(),r=null;try{r=await n.readRaw(t.cacheKey)}catch{return a.errors+=1,a.misses+=1,null}if(r==null)return a.misses+=1,null;let i=null;try{i=JSON.parse(r)}catch{a.evictions+=1,a.staleRejections+=1,a.lastRejectionReason=`corrupt-json`;try{await n.deleteKey(t.cacheKey)}catch{}return a.misses+=1,null}let o=pr(i,t,n.name);if(!o.ok){a.evictions+=1,a.staleRejections+=1,a.lastRejectionReason=o.reason;try{await n.deleteKey(t.cacheKey)}catch{}return a.misses+=1,null}return a.hits+=1,o.atlas},async set(e,t){let n=e?.cacheKey?e:ur(e),r=await s(),o=fr(n,t),c=JSON.stringify(o);try{let e=await r.listKeys();if(e.length>=i&&!e.includes(n.cacheKey)){let t=e.length-i+1;for(let n=0;n<t;n+=1)await r.deleteKey(e[n]),a.evictions+=1}return await r.writeRaw(n.cacheKey,c),a.writes+=1,a.bytesWritten+=c.length,Object.freeze({ok:!0,cacheKey:n.cacheKey,backend:r.name,bytes:c.length})}catch(e){return a.errors+=1,Object.freeze({ok:!1,cacheKey:n.cacheKey,backend:r.name,error:String(e?.message||e)})}},async writeRawForTest(e,t){await(await s()).writeRaw(String(e),String(t))},async delete(e){await(await s()).deleteKey(String(e))},async listKeys(){return(await s()).listKeys()},async clear(){await(await s()).clear()},getStats(){return Object.freeze({...a})}})}var vr=Symbol.for(`ulg.polytopeAtlasPersistentCache.v1`);function yr(){return globalThis[vr]||(globalThis[vr]=_r({backend:`auto`})),globalThis[vr]}var br=`peercompute.ulg.closure-regime-key.v0`,xr=Object.freeze({VALIDATED:`validated`,WARN:`warn-unvalidated`,REJECTED:`rejected`}),Sr=(e,t)=>{let n=Number(e);if(!Number.isFinite(n))throw RangeError(`${t} must be finite, got ${e}`);return n};function Cr(e){if(!e||typeof e!=`object`)throw RangeError(`regime composition is required (materialKey -> fraction)`);let t=Object.entries(e).map(([e,t])=>[String(e).trim().toLowerCase(),Sr(t,`composition[${e}]`)]).filter(([,e])=>e>0).sort(([e],[t])=>e<t?-1:+(e>t));if(t.length===0)throw RangeError(`regime composition must name at least one material`);let n=t.reduce((e,[,t])=>e+t,0);return t.map(([e,t])=>[e,t/n])}function wr([e,t],n){let r=Sr(e,`${n}[0]`),i=Sr(t,`${n}[1]`);if(!(r<=i))throw RangeError(`${n} must be an ordered range`);return[r,i]}function Tr({lawId:e,composition:t,temperatureRangeK:n,pressureRangePa:r=null,densityRangeKgM3:i=null,ensemble:a=`classical-equilibrium`,chartClass:o=`uniform-cartesian`,latticePerDecade:s=8}={}){let c=String(e??``).trim();if(!c)throw RangeError(`lawId is required for a regime key`);let l=Cr(t),u=wr(n,`temperatureRangeK`),d=r==null?null:wr(r,`pressureRangePa`),f=i==null?null:wr(i,`densityRangeKgM3`),p=Math.max(1,Math.round(Number(s)||8)),m=e=>e===0?`z`:`${e<0?`n`:`p`}${Math.round(Math.log10(Math.abs(e))*p)}`,h=e=>e==null?`none`:`${m(e[0])}..${m(e[1])}`,g=[`regime`,c,l.map(([e,t])=>`${e}:${t.toFixed(4)}`).join(`,`),`T:${h(u)}`,`P:${h(d)}`,`rho:${h(f)}`,`ens:${String(a).trim().toLowerCase()}`,`chart:${String(o).trim().toLowerCase()}`].join(`|`);return Object.freeze({schema:br,id:g,lawId:c,composition:Object.freeze(l.map(e=>Object.freeze([...e]))),temperatureRangeK:Object.freeze(u),pressureRangePa:d?Object.freeze(d):null,densityRangeKgM3:f?Object.freeze(f):null,ensemble:String(a).trim().toLowerCase(),chartClass:String(o).trim().toLowerCase(),latticePerDecade:p})}function Er(e,t){return t==null||e>=t[0]&&e<=t[1]}function Dr(e){let t=2166136261,n=16777619;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t^=i,t=Math.imul(t,16777619)>>>0,n^=i+r&255,n=Math.imul(n,668265261)>>>0}return`${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}function Or(e){if(!e||typeof e!=`object`)throw RangeError(`canonicalClosureDomainHash requires an envelope object`);let t=e=>e==null?`none`:`${Number(e[0]).toPrecision(12)}..${Number(e[1]).toPrecision(12)}`,n=e.homogeneityTest,r=n==null?`none`:typeof n==`function`?`fn:${n.name||`anon`}:${Dr(String(n))}`:Object.keys(n).filter(e=>e!==`predicate`&&e!==`fn`).sort().map(e=>`${e}=${Array.isArray(n[e])?n[e].join(`,`):String(n[e])}`).join(`;`);return`dom:${Dr([`T:${t(e.temperatureRangeK)}`,`P:${t(e.pressureRangePa)}`,`rho:${t(e.densityRangeKgM3)}`,`phase:${e.phase??`any`}`,`structure:${e.structure??`any`}`,`homog:${r}`].join(`|`))}`}function kr(e,t,n){if(e==null)return{admitted:!0,reason:null};if(typeof e==`function`)try{let r=e(t,n);return r===!0||r&&typeof r==`object`&&r.admitted===!0?{admitted:!0,reason:null}:{admitted:!1,reason:r&&typeof r==`object`&&r.reason||`homogeneity-predicate-rejected`,detail:r&&typeof r==`object`?r:null}}catch(e){return{admitted:!1,reason:`homogeneity-predicate-error`,detail:e instanceof Error?e.message:String(e)}}if(e.kind===`predicate-fn`&&typeof e.fn==`function`)return kr(e.fn,t,n);let r=t?.homogeneity??t??{};if(Array.isArray(e.requiredFields))for(let n of e.requiredFields){let e=Number(r?.[n]??t?.[n]);if(!Number.isFinite(e))return{admitted:!1,reason:`homogeneity-missing-${n}`,field:n}}if(e.requiredPhase!=null){let n=String(r?.phase??t?.phase??``).trim().toLowerCase();if(!n)return{admitted:!1,reason:`homogeneity-missing-phase`,field:`phase`};if(n!==e.requiredPhase)return{admitted:!1,reason:`homogeneity-phase-mismatch`,field:`phase`,value:n,expected:e.requiredPhase}}for(let[n,i]of[[`maxTemperatureVarianceK2`,`temperatureVarianceK2`],[`maxTemperatureSpanK`,`temperatureSpanK`],[`maxTemperatureGradientKPerM`,`temperatureGradientKPerM`],[`maxDensityVarianceKg2M6`,`densityVarianceKg2M6`],[`maxRelativeDensitySpan`,`relativeDensitySpan`],[`maxPhaseFractionSpread`,`phaseFractionSpread`],[`maxPlasticStrain`,`plasticStrain`],[`maxStrainRatePerS`,`strainRatePerS`],[`maxJensenResidual`,`jensenResidual`]]){if(e[n]==null)continue;let a=r?.[i]??t?.[i],o=Number(a);if(a==null||!Number.isFinite(o)||o<0)return{admitted:!1,reason:`homogeneity-missing-${i}`,field:i,limit:e[n]};if(o>e[n])return{admitted:!1,reason:`homogeneity-exceeded-${i}`,field:i,value:o,limit:e[n]}}return typeof e.predicate==`function`?kr(e.predicate,t,n):{admitted:!0,reason:null}}function Ar(e,t){if(!e)return{admitted:!1,reason:`missing-envelope`};let n=[[`temperatureK`,e.temperatureRangeK],[`pressurePa`,e.pressureRangePa],[`densityKgM3`,e.densityRangeKgM3]];for(let[e,r]of n){if(r==null)continue;let n=t?.[e],i=Number(n);if(n==null||!Number.isFinite(i))return{admitted:!1,reason:`query-missing-${e}`};if(!Er(i,r))return{admitted:!1,reason:`envelope-exit-${e}`,field:e,value:i,range:[...r]}}if(e.homogeneityTest!=null){let n=kr(e.homogeneityTest,t,e);if(!n.admitted)return n}return{admitted:!0,reason:null}}function jr({inputHash:e,methodHash:t,domainHash:n=null,envelope:r=null,schemaVersion:i,abiVersion:a,validationStatus:o}){for(let[n,r]of[[`inputHash`,e],[`methodHash`,t],[`schemaVersion`,i],[`abiVersion`,a]])if(!String(r??``).trim())throw RangeError(`closure invalidation key requires ${n}`);if(!Object.values(xr).includes(o))throw RangeError(`validationStatus must be one of ${Object.values(xr).join(`, `)}`);let s=n!=null&&String(n).trim()?String(n).trim():r?Or(r):null;return s?`${e}|${t}|${s}|${i}|${a}|${o}`:`${e}|${t}|${i}|${a}|${o}`}var Mr=Object.freeze({"sph-particle-state":t,"sph-thermo-phase":e,"mls-mpm-mechanics":c,"mls-mpm-grid-velocity":s});function Nr(e,{resourceLayouts:t=Mr,workgroupSize:n=64,includeEnvelopeWatch:r=!0,requireExtendedDescriptor:i=!0}={}){if(!e||e.schema!==`peercompute.ulg.law-ir.v1`)throw TypeError(`compileDeclarativeLawIrToWgsl requires schema "${p}"`);let a=O(e.descriptor,{requireExtendedMetadata:i});if(!a.valid){let t=Error(`Law-IR "${e.id||`unknown`}" failed Law Adapter Contract validation: ${a.errors.join(`, `)}`);throw t.code=`ERR_LAW_IR_DESCRIPTOR_INVALID`,t.errors=a.errors,t}return g(e,{resourceLayouts:{...Mr,...t||{}},workgroupSize:n,includeEnvelopeWatch:r})}var Pr=`peercompute.ulg.eshkol-law-object.v1`,Fr=`peercompute.ulg.eshkol-approximated-law.v1`,Ir=`peercompute.ulg.eshkol-compiled-wgsl-law.v1`,Lr=Object.freeze({STRICT:`strict`,ASYNC:`async`,FROZEN:`frozen`});Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Object.freeze([Object.freeze({z:-2.8569700138728056,w:.01125741132772069}),Object.freeze({z:-1.355626179974266,w:.22207592200561263}),Object.freeze({z:0,w:.5333333333333333}),Object.freeze({z:1.355626179974266,w:.22207592200561263}),Object.freeze({z:2.8569700138728056,w:.01125741132772069})]);function Rr(e,t){if(!Array.isArray(e)||e.length===0)throw RangeError(`${t} must name at least one physical coordinate`);return Object.freeze(e.map((e,n)=>{let r=String(e?.name??``).trim();if(!r)throw RangeError(`${t}[${n}].name is required`);return Object.freeze({name:r,unit:String(e?.unit??`1`).trim()||`1`,referenceValue:Number.isFinite(Number(e?.referenceValue))?Number(e.referenceValue):null})}))}function zr(e={}){let t=Array.isArray(e?.reads)?[...e.reads].map(String):[],n=Array.isArray(e?.writes)?[...e.writes].map(String):[],r=Array.isArray(e?.accumulates)?[...e.accumulates].map(String):[],i=e?.memoryState?Object.freeze({name:String(e.memoryState.name||`z`),dimension:Math.max(1,Math.round(Number(e.memoryState.dimension)||1)),unit:String(e.memoryState.unit||`1`),ownedBy:`ss-physical-state`,replaySafe:!0}):null;return Object.freeze({reads:Object.freeze(t),writes:Object.freeze(n),accumulates:Object.freeze(r),memoryState:i})}function Br(e={}){let t={};if(e?.ranges&&typeof e.ranges==`object`)for(let[n,r]of Object.entries(e.ranges)){let e=Number(r?.[0]),i=Number(r?.[1]);if(!Number.isFinite(e)||!Number.isFinite(i)||!(i>e))throw RangeError(`envelope.ranges.${n} must be [lo, hi] with lo < hi`);t[n]=Object.freeze([e,i])}let n=e?.temperatureRangeK?Object.freeze([Number(e.temperatureRangeK[0]),Number(e.temperatureRangeK[1])]):t.temperature??t.temperatureK??Object.freeze([1,1e6]),r=e?.pressureRangePa?Object.freeze([Number(e.pressureRangePa[0]),Number(e.pressureRangePa[1])]):t.pressure??t.pressurePa??null,i=e?.densityRangeKgM3?Object.freeze([Number(e.densityRangeKgM3[0]),Number(e.densityRangeKgM3[1])]):t.density??t.densityKgM3??null;return Object.freeze({temperatureRangeK:n,pressureRangePa:r,densityRangeKgM3:i,ranges:Object.freeze(t),phase:e?.phase??null,structure:e?.structure??null,homogeneityTest:e?.homogeneityTest??null})}function Vr({id:e,version:t=`1.0.0`,inputs:n,output:r={name:`response`,unit:`1`},parameters:i={},stateContract:a={},conservationInvariants:o=[],envelope:s={},fallbackPolicy:c=Lr.ASYNC,sourceMethod:l=`analytic-law`,eshkolBody:u=null,evaluate:d}={}){let f=String(e??``).trim();if(!f)throw RangeError(`defineLawObject requires a non-empty id`);if(typeof d!=`function`)throw TypeError(`law ${f} requires an evaluate(inputObj, params) function`);if(!Object.values(Lr).includes(c))throw RangeError(`Unsupported fallbackPolicy: ${c}`);let p=Rr(n,`${f}.inputs`),m=Object.freeze({name:String(r?.name??`response`).trim()||`response`,unit:String(r?.unit??`1`).trim()||`1`}),h=Object.freeze({...i}),g=zr(a),_=Br(s),v=Or(_),y=u?String(u):`(define (${f.replace(/[^a-zA-Z0-9_-]/g,`-`)} ${p.map(e=>e.name).join(` `)}) 'compiled-body)`,b=Ut(JSON.stringify({schema:Pr,lawId:f,version:t,inputs:p,output:m,parameters:h,stateContract:g,conservationInvariants:o,domainHash:v,sourceMethod:l,eshkolBody:y}),`eshkol-law`);return Object.freeze({schema:Pr,id:f,version:t,inputs:p,output:m,parameters:h,stateContract:g,conservationInvariants:Object.freeze([...o].map(String)),envelope:_,domainHash:v,fallbackPolicy:c,sourceMethod:String(l),eshkolBody:y,sourceHash:b,dependencies:Object.freeze([b]),evaluate:(e,t=null)=>d(e,t?{...h,...t}:h)})}function Hr(e,{axis:t,order:n=1,step:r=1e-5,exactDerivative:i=null,id:a=null}={}){if(e?.schema!==`peercompute.ulg.eshkol-law-object.v1`)throw TypeError(`differentiateLaw requires a law object from defineLawObject`);let o=e.inputs.find(e=>e.name===t);if(!o)throw RangeError(`law ${e.id} has no input axis named ${t}`);let s=Math.round(Number(n)||1);if(s!==1&&s!==2)throw RangeError(`differentiateLaw supports order 1 or 2`);let c=Math.max(1e-8,Math.min(.01,Number(r)||1e-5)),l=s===1?`${e.output.unit}/${o.unit}`:`${e.output.unit}/(${o.unit})^2`,u=a||`${e.id}:d${s}_${t}`,d=typeof i==`function`?i:(n,r)=>{let i=Number(n[t]),a=Math.max(1e-7,Math.abs(i)*c),o=e.evaluate({...n,[t]:i+a},r),l=e.evaluate({...n,[t]:i-a},r);if(s===1){let s=e.evaluate({...n,[t]:i+2*a},r),c=e.evaluate({...n,[t]:i-2*a},r);return(-s+8*o-8*l+c)/(12*a)}return(o-2*e.evaluate(n,r)+l)/(a*a)},f=s===1?`(derivative (lambda (${t}) (${e.id} ${e.inputs.map(e=>e.name).join(` `)})) ${t})`:`(derivative (lambda (${t}) (derivative (lambda (${t}) (${e.id} ${e.inputs.map(e=>e.name).join(` `)})) ${t})) ${t})`,p=Vr({id:u,version:e.version,inputs:e.inputs,output:{name:`d${s}_${e.output.name}_d${t}`,unit:l},parameters:e.parameters,stateContract:e.stateContract,conservationInvariants:e.conservationInvariants,envelope:e.envelope,fallbackPolicy:e.fallbackPolicy,sourceMethod:`differentiate(${e.sourceMethod}, ${t}, order=${s})`,eshkolBody:f,evaluate:d});return Object.freeze({...p,derivativeAxis:t,derivativeOrder:s,dependencies:Object.freeze([...e.dependencies,p.sourceHash])})}function Ur(e,{representation:t=`chebyshev`,box:n=null,degrees:r=null,relativeTolerance:i=1e-4,heldOutPerAxis:a=5,composition:o={generic:1},regimeStore:s=null,memoryStateUpdate:c=null,memoryStateResponse:l=null,memoryStateDim:u=1}={}){if(e?.schema!==`peercompute.ulg.eshkol-law-object.v1`)throw TypeError(`approximateLaw requires a law object from defineLawObject`);if(t===`memory-state`){if(typeof c!=`function`||typeof l!=`function`)throw TypeError(`memory-state approximation requires memoryStateUpdate(z, inputs, dt) and memoryStateResponse(z, inputs)`);let t=Math.max(1,Math.round(Number(u)||1)),n=Object.freeze({schema:`peercompute.ulg.memory-state-law-contract.v1`,ownedBy:`ss-physical-state`,stateDimension:t,replaySafe:!0,hiddenRecurrentStateForbidden:!0});return Object.freeze({schema:Fr,representation:`memory-state`,lawId:e.id,sourceHash:e.sourceHash,domainHash:e.domainHash,dependencies:e.dependencies,envelope:e.envelope,fallbackPolicy:e.fallbackPolicy,memoryContract:n,stepState:(t,n,r)=>{if(!Number.isFinite(r)||r<0)throw RangeError(`memory-state step requires finite dt >= 0`);let i=Ar(e.envelope,n),a=c(t,n,r),o=l(a,n);return Object.freeze({zNext:a,response:o,admitted:i.admitted,admissionReason:i.reason,debtRecorded:!i.admitted})},errorBudget:Object.freeze({sourceMethodUncertainty:`declared-unvalidated`,surrogateRelativeBound:0,gpuF32RoundingBound:12e-8}),scientificValidation:!1,fullPhysicsValidation:!1})}if(t!==`chebyshev`)throw RangeError(`Unsupported approximation representation: ${t}`);if(e.inputs.length<1||e.inputs.length>3)throw RangeError(`Chebyshev approximation supports 1-3 axes (got ${e.inputs.length})`);let d=n||e.inputs.map(t=>{let n=e.envelope.ranges?.[t.name];if(!n)throw RangeError(`Missing approximation box for axis ${t.name}`);return[n[0],n[1]]}),f=Array.isArray(r)?r:e.inputs.map(()=>e.inputs.length===1?12:10),p=Qt({box:d,degrees:f,relativeTolerance:i,heldOutPerAxis:a,generator:{id:`eshkol-approx:${e.id}`,axes:e.inputs.map(e=>({name:e.name,unit:e.unit})),outputUnit:e.output.unit,sourceFingerprint:e.sourceHash,regimeOf:()=>e.envelope.phase||`single-phase`,evaluate(t){let n={};for(let r=0;r<e.inputs.length;r+=1)n[e.inputs[r].name]=t[r];return e.evaluate(n)}}}),m=tn([p]),h=Tr({lawId:e.id,composition:o,temperatureRangeK:e.envelope.temperatureRangeK,pressureRangePa:e.envelope.pressureRangePa,densityRangeKgM3:e.envelope.densityRangeKgM3}),g=Object.freeze({inputHash:e.sourceHash,methodHash:`eshkol-chebyshev-v1:${f.join(`x`)}`,domainHash:e.domainHash,schemaVersion:Fr,abiVersion:`gpu-abi-a4-v1`,validationStatus:xr.WARN}),_=jr(g),v=null;return s&&typeof s.registerClosure==`function`&&(v=s.registerClosure({regimeKey:h,envelope:e.envelope,artifact:{packed:m,responseFunction:p},provenance:{kind:`derived-eshkol-higher-order-law`,lawId:e.id,sourceMethod:e.sourceMethod,sourceHash:e.sourceHash},invalidation:g})),Object.freeze({schema:Fr,representation:`chebyshev`,lawId:e.id,inputs:e.inputs,output:e.output,sourceHash:e.sourceHash,domainHash:e.domainHash,dependencies:e.dependencies,envelope:e.envelope,fallbackPolicy:e.fallbackPolicy,responseFunction:p,packed:m,regimeKey:h,invalidation:g,invalidationKey:_,regimeRecord:v,evaluateHost:e=>$t(p,e),errorBudget:Object.freeze({sourceMethodUncertainty:`declared-unvalidated`,surrogateRelativeBound:p.residuals.relativeBound,gpuF32RoundingBound:12e-8}),scientificValidation:!1,fullPhysicsValidation:!1})}function Wr(e,{fnPrefix:t=`eshkol_law`,generation:n=1,resourceLayouts:r=Mr,workgroupSize:i=64,includeEnvelopeWatch:a=!0}={}){if(e?.schema===`peercompute.ulg.law-ir.v1`)return Nr(e,{resourceLayouts:r,workgroupSize:i,includeEnvelopeWatch:a});if(e?.schema!==`peercompute.ulg.eshkol-approximated-law.v1`||e.representation!==`chebyshev`)throw TypeError(`compileLawToWgsl requires a chebyshev approximatedLaw or a peercompute.ulg.law-ir.v1 object`);let o=String(t).replace(/[^a-zA-Z0-9_]/g,`_`)||`eshkol_law`,s=e.responseFunction.axes,c=e.envelope?.homogeneityTest,l=Number.isFinite(Number(c?.maxTemperatureVarianceK2))?Number(c.maxTemperatureVarianceK2):1e30,u=Number.isFinite(Number(c?.maxTemperatureGradientKPerM))?Number(c.maxTemperatureGradientKPerM):1e30,d=Number.isFinite(Number(c?.maxJensenResidual))?Number(c.maxJensenResidual):1e30,f=!!(c&&(c.maxTemperatureVarianceK2!=null||c.maxTemperatureGradientKPerM!=null||c.maxJensenResidual!=null)),p=[0,1,2].map(e=>Math.fround(s[e]?.lo??-1e30)),m=[0,1,2].map(e=>Math.fround(s[e]?.hi??1e30)),h=s.length,g=e.fallbackPolicy===Lr.STRICT?0:e.fallbackPolicy===Lr.FROZEN?2:1,_=`
// Generated by ULG Eshkol Higher-Order Law Compiler (${Ir})
// Law: ${e.lawId} | sourceHash: ${e.sourceHash} | domainHash: ${e.domainHash}
struct ${o}_Params {
  query_count: u32,
  generation: u32,
  fallback_policy: u32, // 0=strict, 1=async, 2=frozen
  homogeneity_enabled: u32,
  homog_limits: vec4<f32>, // (maxVarT, maxGradT, maxJensen, 0)
};

@group(0) @binding(0) var<uniform> ${o}_params: ${o}_Params;
@group(0) @binding(1) var<storage, read> ${o}_table: array<f32>;
@group(0) @binding(2) var<storage, read> ${o}_queries: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> ${o}_homog: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> ${o}_outputs: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> ${o}_receipt: array<atomic<u32>>;

${nn(`${o}_table`)}

fn ${o}_envelope_status(x: vec3<f32>, h: vec4<f32>) -> vec2<f32> {
  let lo = vec3<f32>(${p[0]}, ${p[1]}, ${p[2]});
  let hi = vec3<f32>(${m[0]}, ${m[1]}, ${m[2]});
  var overshoot = 0.0;
  for (var a = 0u; a < ${h}u; a = a + 1u) {
    let v = x[a];
    if (!(v == v) || abs(v) > 3.4028234e38) {
      return vec2<f32>(4.0, 1.0); // non-finite input
    }
    let span = max(1e-12, hi[a] - lo[a]);
    if (v < lo[a]) {
      overshoot = max(overshoot, (lo[a] - v) / span);
      return vec2<f32>(1.0, overshoot); // domain exit low
    }
    if (v > hi[a]) {
      overshoot = max(overshoot, (v - hi[a]) / span);
      return vec2<f32>(2.0, overshoot); // domain exit high
    }
  }
  if (${o}_params.homogeneity_enabled == 1u) {
    // Missing/negative homogeneity summary fails CLOSED (h.w < 0.5 means missing)
    if (h.w < 0.5 || !(h.x == h.x) || !(h.y == h.y) || !(h.z == h.z) || h.x < 0.0 || h.y < 0.0 || h.z < 0.0) {
      return vec2<f32>(3.0, 1.0);
    }
    if (h.x > ${o}_params.homog_limits.x || h.y > ${o}_params.homog_limits.y || h.z > ${o}_params.homog_limits.z) {
      return vec2<f32>(3.0, 1.0);
    }
  }
  return vec2<f32>(0.0, 0.0); // admitted
}

@compute @workgroup_size(64)
fn ${o}_eval_watched(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= ${o}_params.query_count) { return; }
  if (idx == 0u) {
    atomicStore(&${o}_receipt[7], ${o}_params.generation);
  }
  let q = ${o}_queries[idx];
  let h = ${o}_homog[idx];
  let env = ${o}_envelope_status(q.xyz, h);
  let code = u32(env.x);
  if (code == 0u) {
    let d = rf_eval_differential(0u, q.xyz);
    if (d.ok == 1u) {
      atomicAdd(&${o}_receipt[0], 1u);
      ${o}_outputs[idx] = vec4<f32>(d.value, d.gradient.x, d.gradient.y, 1.0);
      return;
    }
  }
  // Envelope breach: record exact exit reason & debt — never silently extrapolate!
  if (code == 1u) { atomicAdd(&${o}_receipt[1], 1u); }
  else if (code == 2u) { atomicAdd(&${o}_receipt[2], 1u); }
  else if (code == 3u) { atomicAdd(&${o}_receipt[3], 1u); }
  else { atomicAdd(&${o}_receipt[4], 1u); }
  let dist_micro = u32(clamp(env.y * 1000000.0, 0.0, 4294967000.0));
  atomicMax(&${o}_receipt[6], dist_micro);
  if (${o}_params.fallback_policy == 0u) {
    // Strict policy: hold/reject output (ok = 0.0)
    ${o}_outputs[idx] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    return;
  }
  // Async / frozen policy: evaluate clamped boundary + increment explicit debt counter
  atomicAdd(&${o}_receipt[5], 1u);
  let lo = vec3<f32>(${p[0]}, ${p[1]}, ${p[2]});
  let hi = vec3<f32>(${m[0]}, ${m[1]}, ${m[2]});
  let clamped = clamp(q.xyz, lo, hi);
  let d = rf_eval_differential(0u, clamped);
  ${o}_outputs[idx] = vec4<f32>(d.value, d.gradient.x, d.gradient.y, 0.0);
}
`,v=Ut(_,`eshkol-wgsl`);return Object.freeze({schema:Ir,lawId:e.lawId,fnPrefix:o,entryPoint:`${o}_eval_watched`,generation:Math.max(1,Math.round(Number(n)||1)),fallbackPolicy:e.fallbackPolicy,fallbackCode:g,hasHomogeneityGate:f,homogeneityLimits:Object.freeze([l,u,d,0]),sourceHash:e.sourceHash,domainHash:e.domainHash,wgslHash:v,packed:e.packed,wgsl:_})}var Gr=`ulg.polytope-atlas-builder.v1`,Kr=8.314462618;function qr(e,{phase:t=`solid`,temperatureRangeK:n=null,log10PressureRange:r=[2,8],degrees:i=[6,8],relativeTolerance:a=.02}={}){let o=Math.max(15,Number(e.thermodynamic.meltingPointK??300)),s=Math.max(o+20,Number(e.thermodynamic.boilingPointK??1e3)),c=n||(t===`solid`?[Math.max(10,o*.15),Math.max(20,o*.95)]:t===`liquid`?[o*1.02,Math.max(o*1.15,s*.96)]:[s*1.05,Math.max(s*2,4e3)]),l=String(e.materialKey||`mat`).replace(/[^a-zA-Z0-9_-]/g,`_`),u=(n,r,o=``)=>{let s=Vr({id:`ulg:polytope-eos:${l}:${t}${o}`,inputs:[{name:`temperatureK`,unit:`K`,referenceValue:.5*(c[0]+c[1])},{name:`log10PressurePa`,unit:`log10(Pa)`,referenceValue:.5*(n+r)}],output:{name:`densityKgPerM3`,unit:`kg/m^3`},parameters:{materialKey:e.materialKey,phase:t,closureHash:e.closureHash},stateContract:{reads:[`temperatureK`,`pressurePa`],writes:[`densityKgPerM3`],accumulates:[]},conservationInvariants:[`positivity:density>0`,`thermodynamic-stability:dRho/dP>=0`],envelope:{temperatureRangeK:c,pressureRangePa:[10**n,10**r],phase:t,ranges:{temperatureK:c,log10PressurePa:[n,r]}},fallbackPolicy:Lr.ASYNC,sourceMethod:`eshkol-higher-order-polytope-eos(${e.accuracyTier})`,eshkolBody:`(lambda (T log10P) (polytope-eos "${e.materialKey}" '${t} T (expt 10 log10P)))`,evaluate:({temperatureK:n,log10PressurePa:r})=>Xr(e,t,n,10**r)});return{law:s,approx:Ur(s,{representation:`chebyshev`,degrees:i,relativeTolerance:a,composition:{[e.materialKey]:1}}),lo:n,hi:r}},d=[],f=(e,t,n=0,r=``)=>{try{d.push(u(e,t,r))}catch(i){if(n>=4||t-e<.25)throw i;let a=.5*(e+t);f(e,a,n+1,`${r}L`),f(a,t,n+1,`${r}H`)}};f(r[0],r[1],0,``);let p=d.find(e=>e.lo<=5.01&&e.hi>=5)||d[0],m=p.law,h=p.approx,g=Hr(m,{id:`ulg:polytope-eos:${l}:${t}:dRho_dT`,axis:`temperatureK`}),_=Hr(m,{id:`ulg:polytope-eos:${l}:${t}:dRho_dLogP`,axis:`log10PressurePa`}),v=Wr(h,{fnPrefix:`eshkol_${l}_${t}`.slice(0,36)});return Object.freeze({schema:`ulg.eshkol.polytope-higher-order-laws.v1`,materialKey:e.materialKey,phase:t,densityLaw:m,thermalExpTangent:g,compressibilityTangent:_,approximatedDensity:h,subPolytopeCount:d.length,subPolytopes:Object.freeze(d.map(e=>Object.freeze({log10PressureRange:[e.lo,e.hi],surrogateRelativeBound:e.approx.errorBudget.surrogateRelativeBound}))),compiledWgsl:v,surrogateRelativeBound:Math.max(...d.map(e=>e.approx.errorBudget.surrogateRelativeBound))})}async function Jr(e,{eshkolSample:t=null,quantumProbeReceipt:n=null,temperatureRangeK:r=null}={}){let i=Math.max(1,Number(e.nuclear.atomicMassU??e.nuclear.molarMassU??28)),a=Math.max(1,Number(e.nuclear.atomsPerFormula??1)),o=Math.max(.05,Number(e.mechanical.cohesiveEnergyEv??1)/a),s=Math.max(30,Number(e.mechanical.debyeTempK??250)),c=Math.max(1.5,Number(e.mechanical.latticeConstantA??3.8)),l=Math.max(15e-11,c*.72*1e-10),u=Math.max(50,Number(e.mechanical.densityKgPerM3??1e3)),d=Math.max(20,Number(e.thermodynamic.meltingPointK??300)),f=Math.max(15,Math.min(240,d*.4)),p=Math.max(f+80,Math.min(2400,d*1.4));return Cn({material:e.materialKey,molarMassKgPerMol:i*.001,atomsPerFormula:a,cohesiveEnergyEvPerAtom:o,debyeTemperatureK:s,molecularDiameterM:l,refDensityKgPerM3:u,meltTemperatureK:d,temperatureRangeK:r||[f,p],eshkolSample:t,quantumProbeReceipt:n||{fingerprint:e.closureHash,accuracyTier:e.accuracyTier}})}async function Yr(e,t,n={}){let r=await Jr(t,n),i=Ln(e,{materialKey:t.materialKey,materialId:n.materialId??null,packedData:r.gpuBundle.packed.data,sourceFingerprint:r.provenanceFingerprint,g6DebyeSamples:r.g6DebyeSamples});return Object.freeze({materialKey:t.materialKey,triad:r,gpuRegistryStatus:i})}function Xr(e,t,n,r){let i=Math.max(1,Number(n)),a=Math.max(.001,Number(r)),o=Math.max(1,Number(e?.mechanical?.densityKgPerM3??1e3)),s=Math.max(1e6,Number(e?.mechanical?.bulkModulusPa??2e9)),c=Math.max(1e-6,Math.min(.005,Number(e?.thermodynamic?.thermalExpansionVolPerK??4e-5))),l=Number(e?.thermodynamic?.temperatureK??300),u=Number(e?.nuclear?.atomicMassU??e?.nuclear?.molarMassU??e?.molarMassU??e?.atomicMassU??(e?.molarMassKgPerMol?e.molarMassKgPerMol*1e3:28))*.001;if(t===`solid`){let t=Math.max(10,Number(e.thermodynamic.meltingPointK??300)),n=Math.min(l,.5*t),r=Math.min(c,.45/Math.max(10,t)),u=Math.exp(-r*(i-n)),d=(1+4*a/s)**.25;return o*u*d}if(t===`liquid`){let t=Math.max(1,Number(e.thermodynamic.liquidDensityKgPerM3??o*.92)),n=Math.max(10,Number(e.thermodynamic.meltingPointK??300)),r=Math.max(n+20,Number(e.thermodynamic.boilingPointK??n*1.5)),l=Math.min(2.2*c,.5/Math.max(20,r-n)),u=Math.exp(-l*(i-n)),d=(1+4*a/Math.max(5e8,s*.45))**.25;return t*u*d}let d=t===`plasma`?1.85:1,f=a*u/(d*Kr*i);return f/(1+1/Math.max(10,o*.65)*f)}async function Zr(e,t,{degrees:n=[5,5],relativeTolerance:i=.02,maxBisectDepth:a=3,materialIndex:o=0,pressureRangePa:s=[100,1e10],persistentCache:c=null,useSharedPersistentCache:l=!1}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`buildMaterialPolytopeAtlasWebGpu requires a live WebGPU GPUDevice`);let u=Math.max(.001,Number(s?.[0]??100)),d=Math.max(u*10,Number(s?.[1]??1e10)),f=Object.freeze([u,d]),p=c||(l?yr():null),m=p?ur({builderSchema:Gr,materialKey:t.materialKey,family:t.family,closureHash:t.closureHash,generatorFingerprint:t.generatorFingerprint||`ulg-foundation-v1`,pressureRangePa:f,degrees:n,relativeTolerance:i,maxBisectDepth:a,materialIndex:o}):null;if(p&&m){let e=await p.get(m);if(e)return e}let g=Xn(),_=Number(t.thermodynamic.meltingPointK),v=Number(t.thermodynamic.boilingPointK),y=Math.max(v*2.5,6500),b=g.discoverMaterialPolytopes({materialKey:t.materialKey,family:t.family,meltingPointK:_,boilingPointK:v,ionizationTempK:y,meltingSlopeKPerLogP:Number(t.thermodynamic.meltingSlopeKPerLogP??15),boilingSlopeKPerLogP:Number(t.thermodynamic.boilingSlopeKPerLogP??180),maxTemperatureK:Math.max(y*2,16e3),minPressurePa:u,maxPressurePa:d,accuracyTier:t.accuracyTier,closureHash:t.closureHash,crystalStructure:{id:t.mechanical.crystalStructure,spaceGroup:t.mechanical.spaceGroup,latticeConstantA:t.mechanical.latticeConstantA},provenance:t.provenance}),x=[];for(let r of b){let o=r.phase===`gas`||r.phase===`plasma`,s=await rr(e,r,(e,n)=>Xr(t,r.phase,e,n),{degrees:n,relativeTolerance:i,requirePositive:!0,maxDepth:o?Math.max(a,5):a,propertyName:`densityKgPerM3`,logScale:o});x.push(...s.polytopes)}g.registerMaterialPolytopes(t.materialKey,x);let S=r(x,{materialIndex:o}),C=`bypass`,w=null,T={schema:h,builderSchema:Gr,materialKey:t.materialKey,family:t.family,accuracyTier:t.accuracyTier,closureHash:t.closureHash,pressureRangePa:f,polytopeCount:x.length,polytopes:Object.freeze(x),packedGpuAtlas:S,registry:g};if(p&&m){let e=await p.set(m,T);C=e?.ok?`miss-stored`:`miss-store-failed`,w=e?.backend??null}return Object.freeze({...T,cacheStatus:C,cacheBackend:w,cacheKey:m?.cacheKey??null})}var Qr=`ulg.gpumath.batched-symmetric-eigensolver.v1`,Q=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),$r=`
struct EigenParams {
  n: u32,
  batch_count: u32,
  max_sweeps: u32,
  stride: u32, // n * n
  tol: f32,
  pad0: f32,
  pad1: f32,
  pad2: f32,
};

@group(0) @binding(0) var<uniform> params: EigenParams;
// In-place symmetric matrices A (length = batch_count * n * n); diagonal holds sorted eigenvalues on exit.
@group(0) @binding(1) var<storage, read_write> a_mat: array<f32>;
// Output eigenvectors V (column-major columns: column j is eigenvector j -> v_mat[base + row * n + col]).
@group(0) @binding(2) var<storage, read_write> v_mat: array<f32>;
// Output sorted eigenvalues (length = batch_count * n).
@group(0) @binding(3) var<storage, read_write> eigvals: array<f32>;

var<workgroup> sh_c: f32;
var<workgroup> sh_s: f32;
var<workgroup> sh_skip: u32;
var<workgroup> sh_sweep_max: f32;
var<workgroup> sh_done: u32;

@compute @workgroup_size(64)
fn jacobi_symmetric_batched(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) local_id: vec3<u32>
) {
  let b = wg_id.x;
  if (b >= params.batch_count) { return; }
  let lid = local_id.x;
  let n = params.n;
  let stride = params.stride;
  let base = b * stride;

  // Initialize V = I cooperatively
  for (var idx = lid; idx < stride; idx = idx + 64u) {
    let r = idx / n;
    let c = idx % n;
    v_mat[base + idx] = select(0.0, 1.0, r == c);
  }
  if (lid == 0u) {
    sh_done = 0u;
  }
  workgroupBarrier();

  for (var sweep = 0u; sweep < params.max_sweeps; sweep = sweep + 1u) {
    if (lid == 0u) {
      sh_sweep_max = 0.0;
    }
    workgroupBarrier();

    for (var p = 0u; p + 1u < n; p = p + 1u) {
      for (var q = p + 1u; q < n; q = q + 1u) {
        if (lid == 0u) {
          let apq = a_mat[base + p * n + q];
          let abs_apq = abs(apq);
          if (abs_apq > sh_sweep_max) {
            sh_sweep_max = abs_apq;
          }
          if (sh_done != 0u || abs_apq <= params.tol) {
            sh_skip = 1u;
          } else {
            sh_skip = 0u;
            let app = a_mat[base + p * n + p];
            let aqq = a_mat[base + q * n + q];
            let tau = (aqq - app) / (2.0 * apq);
            let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
            let c = 1.0 / sqrt(1.0 + t * t);
            let s = t * c;
            sh_c = c;
            sh_s = s;
          }
        }
        workgroupBarrier();

        if (sh_skip == 0u) {
          let c = sh_c;
          let s = sh_s;
          // Update off-diagonal rows/cols k != p, q in parallel
          for (var k = lid; k < n; k = k + 64u) {
            if (k != p && k != q) {
              let akp = a_mat[base + k * n + p];
              let akq = a_mat[base + k * n + q];
              let new_kp = c * akp - s * akq;
              let new_kq = s * akp + c * akq;
              a_mat[base + k * n + p] = new_kp;
              a_mat[base + p * n + k] = new_kp;
              a_mat[base + k * n + q] = new_kq;
              a_mat[base + q * n + k] = new_kq;
            }
            // Accumulate eigenvectors V = V * J
            let vkp = v_mat[base + k * n + p];
            let vkq = v_mat[base + k * n + q];
            v_mat[base + k * n + p] = c * vkp - s * vkq;
            v_mat[base + k * n + q] = s * vkp + c * vkq;
          }
        }
        workgroupBarrier();

        if (lid == 0u && sh_skip == 0u) {
          let c = sh_c;
          let s = sh_s;
          let app = a_mat[base + p * n + p];
          let aqq = a_mat[base + q * n + q];
          let apq = a_mat[base + p * n + q];
          let c2 = c * c;
          let s2 = s * s;
          let cs2 = 2.0 * c * s * apq;
          a_mat[base + p * n + p] = c2 * app - cs2 + s2 * aqq;
          a_mat[base + q * n + q] = s2 * app + cs2 + c2 * aqq;
          a_mat[base + p * n + q] = 0.0;
          a_mat[base + q * n + p] = 0.0;
        }
        workgroupBarrier();
      }
    }

    if (lid == 0u && sh_sweep_max <= params.tol) {
      sh_done = 1u;
    }
    workgroupBarrier();
  }

  // Extract eigenvalues and sort ascending along with eigenvector columns
  for (var i = lid; i < n; i = i + 64u) {
    eigvals[b * n + i] = a_mat[base + i * n + i];
  }
  workgroupBarrier();

  // Parallel column-swap selection sort (small N <= 256, deterministic)
  for (var i = 0u; i + 1u < n; i = i + 1u) {
    if (lid == 0u) {
      var min_j = i;
      var min_v = eigvals[b * n + i];
      for (var j = i + 1u; j < n; j = j + 1u) {
        let v = eigvals[b * n + j];
        if (v < min_v) {
          min_v = v;
          min_j = j;
        }
      }
      sh_skip = min_j;
      if (min_j != i) {
        eigvals[b * n + min_j] = eigvals[b * n + i];
        eigvals[b * n + i] = min_v;
      }
    }
    workgroupBarrier();
    let swap_j = sh_skip;
    if (swap_j != i) {
      for (var r = lid; r < n; r = r + 64u) {
        let tmp = v_mat[base + r * n + i];
        v_mat[base + r * n + i] = v_mat[base + r * n + swap_j];
        v_mat[base + r * n + swap_j] = tmp;
      }
    }
    workgroupBarrier();
  }
}
`,ei=`
struct MulParams {
  n: u32,
  batch_count: u32,
  mode: u32, // 0: X = U * diag(1/sqrt(d)) * U^T, 1: out = A * B, 2: out = X * A * X (uses temp)
  stride: u32,
};

@group(0) @binding(0) var<uniform> params: MulParams;
@group(0) @binding(1) var<storage, read> lhs: array<f32>;
@group(0) @binding(2) var<storage, read> rhs: array<f32>;
@group(0) @binding(3) var<storage, read_write> out_mat: array<f32>;

@compute @workgroup_size(64)
fn mat_op(@builtin(global_invocation_id) id: vec3<u32>) {
  let idx = id.x;
  let total = params.batch_count * params.stride;
  if (idx >= total) { return; }
  let b = idx / params.stride;
  let local = idx % params.stride;
  let n = params.n;
  let r = local / n;
  let c = local % n;
  let base = b * params.stride;
  var acc = 0.0;
  if (params.mode == 0u) {
    // lhs = eigenvectors U, rhs = eigenvalues d (length batch*n)
    for (var k = 0u; k < n; k = k + 1u) {
      let dk = max(rhs[b * n + k], 1.0e-12);
      acc = acc + lhs[base + r * n + k] * (1.0 / sqrt(dk)) * lhs[base + c * n + k];
    }
  } else {
    // out = lhs * rhs
    for (var k = 0u; k < n; k = k + 1u) {
      acc = acc + lhs[base + r * n + k] * rhs[base + k * n + c];
    }
  }
  out_mat[idx] = acc;
}
`;async function ti(e,{matrices:t,n,batchCount:r=1,maxSweeps:i=32,tolerance:a=1e-6,keepResident:o=!1}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solveSymmetricEigenBatchedWebGpu requires a live WebGPU GPUDevice`);let s=Math.trunc(Number(n)),c=Math.max(1,Math.trunc(Number(r)));if(!(s>=1&&s<=256))throw RangeError(`Unsupported matrix dimension n=${s} (expected 1..256)`);let l=s*s,u=c*l,d=t instanceof Float32Array?t:Float32Array.from(t);if(d.length!==u)throw RangeError(`Expected ${u} matrix floats for batch=${c}, n=${s}; got ${d.length}`);let f=j(e,{cacheKey:`ulg-gpumath-jacobi-sym-batched.v1`,label:`ulg-gpumath-jacobi-sym-batched`,code:$r,entryPoint:`jacobi_symmetric_batched`,bindings:[M(0,`uniform`),M(1,`storage`),M(2,`storage`),M(3,`storage`)]}),p=new ArrayBuffer(32);new Uint32Array(p,0,4).set([s,c,Math.max(1,Math.trunc(i)),l]),new Float32Array(p,16,4).set([Number(a),0,0,0]);let m=e.createBuffer({label:`ulg-gpumath-eig-params`,size:32,usage:Q.UNIFORM|Q.COPY_DST});e.queue.writeBuffer(m,0,p);let h=e.createBuffer({label:`ulg-gpumath-eig-a`,size:Math.max(16,u*4),usage:Q.STORAGE|Q.COPY_DST|Q.COPY_SRC});e.queue.writeBuffer(h,0,d);let g=e.createBuffer({label:`ulg-gpumath-eig-v`,size:Math.max(16,u*4),usage:Q.STORAGE|Q.COPY_SRC}),_=e.createBuffer({label:`ulg-gpumath-eig-vals`,size:Math.max(16,c*s*4),usage:Q.STORAGE|Q.COPY_SRC}),v=e.createBindGroup({layout:f.bindGroupLayout,entries:[m,h,g,_].map((e,t)=>({binding:t,resource:{buffer:e}}))}),y=e.createCommandEncoder({label:`ulg-gpumath-jacobi-eig`}),b=y.beginComputePass({label:`ulg-gpumath-jacobi-eig-pass`});if(b.setPipeline(f.pipeline),b.setBindGroup(0,v),b.dispatchWorkgroups(c),b.end(),o)return e.queue.submit([y.finish()]),m.destroy(),h.destroy(),Object.freeze({schema:Qr,backend:`webgpu`,n:s,batchCount:c,eigenvaluesBuffer:_,eigenvectorsBuffer:g,destroy(){_.destroy(),g.destroy()}});let x=e.createBuffer({label:`ulg-gpumath-eig-read-vals`,size:Math.max(16,c*s*4),usage:Q.MAP_READ|Q.COPY_DST}),S=e.createBuffer({label:`ulg-gpumath-eig-read-vecs`,size:Math.max(16,u*4),usage:Q.MAP_READ|Q.COPY_DST});y.copyBufferToBuffer(_,0,x,0,c*s*4),y.copyBufferToBuffer(g,0,S,0,u*4),e.queue.submit([y.finish()]);try{await Promise.all([x.mapAsync(Q.MAP_READ),S.mapAsync(Q.MAP_READ)]);let e=new Float32Array(x.getMappedRange().slice(0,c*s*4)),t=new Float32Array(S.getMappedRange().slice(0,u*4));return x.unmap(),S.unmap(),Object.freeze({schema:Qr,backend:`webgpu`,n:s,batchCount:c,eigenvalues:e,eigenvectors:t})}finally{for(let e of[m,h,g,_,x,S])e.destroy()}}async function ni(e,{fockMatrices:t,overlapMatrices:n,n:r,batchCount:i=1,maxSweeps:a=32,tolerance:o=1e-6}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solveGeneralizedSymmetricEigenBatchedWebGpu requires a live WebGPU GPUDevice`);let s=Math.trunc(Number(r)),c=Math.max(1,Math.trunc(Number(i))),l=s*s,u=c*l,d=t instanceof Float32Array?t:Float32Array.from(t),f=await ti(e,{matrices:n instanceof Float32Array?n:Float32Array.from(n),n:s,batchCount:c,maxSweeps:a,tolerance:o,keepResident:!0}),p=j(e,{cacheKey:`ulg-gpumath-mat-op.v1`,label:`ulg-gpumath-mat-op`,code:ei,entryPoint:`mat_op`,bindings:[M(0,`uniform`),M(1,`read-only-storage`),M(2,`read-only-storage`),M(3,`storage`)]}),m=j(e,{cacheKey:`ulg-gpumath-jacobi-sym-batched.v1`,label:`ulg-gpumath-jacobi-sym-batched`,code:$r,entryPoint:`jacobi_symmetric_batched`,bindings:[M(0,`uniform`),M(1,`storage`),M(2,`storage`),M(3,`storage`)]}),h=t=>{let n=e.createBuffer({size:16,usage:Q.UNIFORM|Q.COPY_DST});return e.queue.writeBuffer(n,0,new Uint32Array(t)),n},g=h([s,c,0,l]),_=h([s,c,1,l]),v=new ArrayBuffer(32);new Uint32Array(v,0,4).set([s,c,a,l]),new Float32Array(v,16,4).set([o,0,0,0]);let y=e.createBuffer({size:32,usage:Q.UNIFORM|Q.COPY_DST});e.queue.writeBuffer(y,0,v);let b=Math.max(16,u*4),x=e.createBuffer({size:b,usage:Q.STORAGE|Q.COPY_DST});e.queue.writeBuffer(x,0,d);let S=e.createBuffer({size:b,usage:Q.STORAGE}),C=e.createBuffer({size:b,usage:Q.STORAGE}),w=e.createBuffer({size:b,usage:Q.STORAGE}),T=e.createBuffer({size:b,usage:Q.STORAGE}),E=e.createBuffer({size:b,usage:Q.STORAGE|Q.COPY_SRC}),D=e.createBuffer({size:Math.max(16,c*s*4),usage:Q.STORAGE|Q.COPY_SRC}),O=e.createBuffer({size:Math.max(16,c*s*4),usage:Q.MAP_READ|Q.COPY_DST}),k=e.createBuffer({size:b,usage:Q.MAP_READ|Q.COPY_DST}),A=(t,n)=>e.createBindGroup({layout:t,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),N=A(p.bindGroupLayout,[g,f.eigenvectorsBuffer,f.eigenvaluesBuffer,S]),P=A(p.bindGroupLayout,[_,S,x,C]),ee=A(p.bindGroupLayout,[_,C,S,w]),te=A(m.bindGroupLayout,[y,w,T,D]),ne=A(p.bindGroupLayout,[_,S,T,E]),re=Math.ceil(u/64),F=e.createCommandEncoder({label:`ulg-gpumath-gen-eig`}),I=F.beginComputePass({label:`ulg-gpumath-gen-eig-pass`});I.setPipeline(p.pipeline),I.setBindGroup(0,N),I.dispatchWorkgroups(re),I.setBindGroup(0,P),I.dispatchWorkgroups(re),I.setBindGroup(0,ee),I.dispatchWorkgroups(re),I.setPipeline(m.pipeline),I.setBindGroup(0,te),I.dispatchWorkgroups(c),I.setPipeline(p.pipeline),I.setBindGroup(0,ne),I.dispatchWorkgroups(re),I.end(),F.copyBufferToBuffer(D,0,O,0,c*s*4),F.copyBufferToBuffer(E,0,k,0,u*4),e.queue.submit([F.finish()]);try{await Promise.all([O.mapAsync(Q.MAP_READ),k.mapAsync(Q.MAP_READ)]);let e=new Float32Array(O.getMappedRange().slice(0,c*s*4)),t=new Float32Array(k.getMappedRange().slice(0,u*4));return O.unmap(),k.unmap(),Object.freeze({schema:Qr,backend:`webgpu`,generalized:!0,n:s,batchCount:c,eigenvalues:e,eigenvectors:t})}finally{f.destroy();for(let e of[g,_,y,x,S,C,w,T,E,D,O,k])e.destroy()}}var ri=`ulg.electronic.molecular-hf-webgpu.v1`,ii=27.211386245988,$=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),ai=`
struct MolVolParams {
  dim: u32,
  atom_count: u32,
  mode: u32, // 0 = total electron density, 1 = HOMO signed orbital, 2 = LUMO signed orbital
  pad0: u32,
  box_half_bohr: f32,
  pad1: f32,
  pad2: f32,
  pad3: f32,
};

// Per-atom orbital envelopes:
//   atoms_pos_zeta: vec4(x, y, z, zeta_s)
//   atoms_weights:  vec4(occ_s_weight, homo_s, lumo_s, Z)
//   atoms_p_homo:   vec4(homo_px, homo_py, homo_pz, occ_p_weight)
//   atoms_p_lumo:   vec4(lumo_px, lumo_py, lumo_pz, zeta_p)
@group(0) @binding(0) var<uniform> params: MolVolParams;
@group(0) @binding(1) var<storage, read> atoms_pos_zeta: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> atoms_weights: array<vec4<f32>>;
// Output dim^3 vec4(pos_amp, neg_amp, core_norm, density)
@group(0) @binding(3) var<storage, read_write> volume_out: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> atoms_p_homo: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> atoms_p_lumo: array<vec4<f32>>;

@compute @workgroup_size(64)
fn sample_molecular_volume(@builtin(global_invocation_id) id: vec3<u32>) {
  let dim = params.dim;
  let total = dim * dim * dim;
  let idx = id.x;
  if (idx >= total) { return; }
  let ix = idx % dim;
  let iy = (idx / dim) % dim;
  let iz = idx / (dim * dim);
  let fx = ((f32(ix) + 0.5) / f32(dim)) * 2.0 - 1.0;
  let fy = ((f32(iy) + 0.5) / f32(dim)) * 2.0 - 1.0;
  let fz = ((f32(iz) + 0.5) / f32(dim)) * 2.0 - 1.0;
  let p = vec3<f32>(fx, fy, fz) * params.box_half_bohr;

  var rho_tot = 0.0;
  var psi_orb = 0.0;
  var min_r = 1e9;
  for (var a = 0u; a < params.atom_count; a = a + 1u) {
    let az = atoms_pos_zeta[a];
    let aw = atoms_weights[a];
    let ph = atoms_p_homo[a];
    let pl = atoms_p_lumo[a];
    let dvec = p - az.xyz;
    let r = length(dvec);
    min_r = min(min_r, r);
    let phi_s = exp(-az.w * r);
    let zeta_p = max(0.45, pl.w);
    let phi_p = exp(-zeta_p * r);
    // Total electron density combines contracted s + Cartesian p-shell radial envelopes
    rho_tot = rho_tot + aw.x * phi_s * phi_s + ph.w * (r * r) * phi_p * phi_p * 0.45;
    let c_s = select(aw.z, aw.y, params.mode == 1u);
    let c_p = select(pl.xyz, ph.xyz, params.mode == 1u);
    // Genuine Cartesian s + p_x*dx + p_y*dy + p_z*dz signed molecular orbital (nodal planes & pi-lobes!)
    psi_orb = psi_orb + c_s * phi_s + dot(c_p, dvec) * phi_p * 1.15;
  }
  if (params.mode == 0u) {
    let d = clamp(pow(max(0.0, rho_tot * 0.65), 0.72), 0.0, 1.0);
    let bond_glow = clamp(abs(psi_orb) * 0.85, 0.0, 1.0);
    volume_out[idx] = vec4<f32>(
      clamp(d * 0.82 + bond_glow * 0.25, 0.0, 1.0),
      clamp(d * 0.48 + bond_glow * 0.55, 0.0, 1.0),
      clamp(d * 1.05 + bond_glow * 0.35, 0.0, 1.0),
      d
    );
  } else {
    let pos_a = clamp(max(0.0, psi_orb), 0.0, 1.0);
    let neg_a = clamp(max(0.0, -psi_orb), 0.0, 1.0);
    let d = clamp(abs(psi_orb), 0.0, 1.0);
    volume_out[idx] = vec4<f32>(pos_a, neg_a, clamp(min_r / max(params.box_half_bohr, 1.0), 0.0, 1.0), d);
  }
}
`;function oi(e,t=`auto`){let n=String(t||`auto`).trim().toLowerCase();if(n===`valence-sto3g`||n===`ecp-sto3g`||e.some(e=>e.Z>18))return`valence-sto3g`;if(n===`auto`){let t=0;for(let n of e)t+=n.Z<=2?1:n.Z<=10?5:9;return t>28?`valence-sto3g`:`sto-3g`}return n}async function si(e,t,{maxScf:r=35,tol:i=1e-5,damping:a=.35,volDim:o=24,volumeMode:s=0,basisName:c=`auto`,charge:l=0,sampleVolume:u=!0,initialP:d=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`solveMoleculeRhfWebGpu requires a live WebGPU GPUDevice`);if(!Array.isArray(t)||t.length===0)throw TypeError(`solveMoleculeRhfWebGpu requires non-empty atoms array`);let f=t.map(e=>{let t=Array.isArray(e.position)?e.position:[Number(e.x)||0,Number(e.y)||0,Number(e.z)||0];return{Z:Math.max(1,Math.min(118,Math.trunc(e.Z))),x:t[0],y:t[1],z:t[2],position:t}}),p=oi(f,c),{basis:m,n:h,nElectrons:g,effCharges:_,S:v,Hcore:y,eri:b,idx:x,nuclearRepulsion:S}=w(f,l,p),C=Array.isArray(_)&&_.length===f.length?_:f.map(e=>e.Z),T=g,D=Math.max(1,Math.min(h,Math.floor(T/2))),O=new Float32Array(h*h),k=new Float64Array(h*h);for(let e=0;e<h;e+=1)for(let t=0;t<h;t+=1)O[e*h+t]=v[e][t],k[e*h+t]=y[e][t];let A=d&&d.length===h*h?new Float64Array(d):new Float64Array(h*h),N=0,P=new Float32Array(h),ee=new Float32Array(h*h),te=0;for(let t=0;t<r;t+=1){te=t+1;let n=new Float64Array(h*h);for(let e=0;e<h;e+=1)for(let t=0;t<h;t+=1){let r=0;for(let n=0;n<h;n+=1)for(let i=0;i<h;i+=1){let a=A[n*h+i];a!==0&&(r+=a*(b[x(e,t,n,i)]-.5*b[x(e,i,n,t)]))}n[e*h+t]=k[e*h+t]+r}let r=await ni(e,{fockMatrices:Float32Array.from(n),overlapMatrices:O,n:h,batchCount:1,maxSweeps:28,tolerance:1e-6});P=r.eigenvalues,ee=r.eigenvectors;let o=new Float64Array(h*h);for(let e=0;e<h;e+=1)for(let t=0;t<h;t+=1){let n=0;for(let r=0;r<Math.min(D,h);r+=1)n+=2*ee[e*h+r]*ee[t*h+r];o[e*h+t]=(1-a)*n+a*A[e*h+t]}let s=0;for(let e=0;e<h*h;e+=1)s+=.5*o[e]*(k[e]+n[e]);let c=s+S;if(A=o,t>1&&Math.abs(c-N)<i){N=c;break}N=c}let ne=Math.max(0,Math.min(h-1,D-1)),re=Math.min(h-1,D),F=P[ne],I=D<h?P[re]:F+.4,ie=Math.max(.1,(I-F)*ii),L=new Float64Array(f.length);for(let e=0;e<f.length;e+=1)L[e]=C[e];for(let e=0;e<h;e+=1){let t=0;for(let n=0;n<h;n+=1)t+=A[e*h+n]*v[n][e];let n=m[e].atomIndex??0;n<L.length&&(L[n]-=t)}let ae=0,oe=0,R=0;for(let e=0;e<f.length;e+=1)ae+=L[e]*f[e].x,oe+=L[e]*f[e].y,R+=L[e]*f[e].z;let z=2.541746,B=Object.freeze([ae*z,oe*z,R*z]),se=Math.hypot(B[0],B[1],B[2]),{bondOrderMatrix:ce,bonds:V}=E(A,v,m,f,h);if(!u)return Object.freeze({schema:ri,backend:`webgpu`,basisUsed:p,basisCount:h,electronCount:T,atoms:Object.freeze(f.map(e=>Object.freeze({Z:e.Z,x:e.x,y:e.y,z:e.z}))),scfIterations:te,totalEnergyHa:N,nuclearRepulsionHa:S,homoEnergyHa:F,lumoEnergyHa:I,homoLumoGapEv:ie,dipoleDebye:se,dipoleVecDebye:B,mullikenCharges:Array.from(L),bonds:Object.freeze(V),bondOrderMatrix:ce,densityMatrix:A,accuracyTier:n.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-derived`,scientificValidation:!1,solver:p===`valence-sto3g`?`gpumath-rhf-lowdin-valence-sto3g`:`gpumath-rhf-lowdin-sto3g`})});let le=j(e,{cacheKey:`ulg-mol-hf-volume.v2`,label:`ulg-mol-hf-volume`,code:ai,entryPoint:`sample_molecular_volume`,bindings:[M(0,`uniform`),M(1,`read-only-storage`),M(2,`read-only-storage`),M(3,`storage`),M(4,`read-only-storage`),M(5,`read-only-storage`)]}),H=new Float32Array(f.length*4),U=new Float32Array(f.length*4),ue=new Float32Array(f.length*4),W=new Float32Array(f.length*4),de=1.5;for(let e=0;e<f.length;e+=1){let t=f[e];de=Math.max(de,Math.hypot(t.x,t.y,t.z)+2.5);let n=Math.max(.85,Math.min(2.6,.9+.14*Math.sqrt(t.Z)));H[e*4+0]=t.x,H[e*4+1]=t.y,H[e*4+2]=t.z,H[e*4+3]=n;let r=0,i=0,a=0,o=0,s=0,c=0,l=0,u=0,d=0,p=0;for(let t=0;t<h;t+=1){if((m[t].atomIndex??0)!==e)continue;let n=m[t].lmn||[0,0,0],f=(n[0]||0)+(n[1]||0)+(n[2]||0),g=ee[t*h+ne],_=ee[t*h+re],v=Math.max(0,A[t*h+t]);f===0?(r+=g,i+=_,a+=v):f===1?(o+=v,n[0]===1?(s+=g,u+=_):n[1]===1?(c+=g,d+=_):n[2]===1&&(l+=g,p+=_)):o+=v*.5}U[e*4+0]=Math.max(.25,a),U[e*4+1]=r,U[e*4+2]=i,U[e*4+3]=t.Z,ue[e*4+0]=s,ue[e*4+1]=c,ue[e*4+2]=l,ue[e*4+3]=o,W[e*4+0]=u,W[e*4+1]=d,W[e*4+2]=p,W[e*4+3]=Math.max(.55,n*.78)}let fe=o**3,pe=new ArrayBuffer(32);new Uint32Array(pe,0,4).set([o,f.length,s,0]),new Float32Array(pe,16,4).set([de,0,0,0]);let me=e.createBuffer({size:32,usage:$.UNIFORM|$.COPY_DST});e.queue.writeBuffer(me,0,pe);let he=e.createBuffer({size:Math.max(16,H.byteLength),usage:$.STORAGE|$.COPY_DST});e.queue.writeBuffer(he,0,H);let ge=e.createBuffer({size:Math.max(16,U.byteLength),usage:$.STORAGE|$.COPY_DST});e.queue.writeBuffer(ge,0,U);let _e=e.createBuffer({size:Math.max(16,ue.byteLength),usage:$.STORAGE|$.COPY_DST});e.queue.writeBuffer(_e,0,ue);let ve=e.createBuffer({size:Math.max(16,W.byteLength),usage:$.STORAGE|$.COPY_DST});e.queue.writeBuffer(ve,0,W);let ye=e.createBuffer({size:fe*16,usage:$.STORAGE|$.COPY_SRC}),be=e.createBuffer({size:fe*16,usage:$.MAP_READ|$.COPY_DST}),xe=e.createBindGroup({layout:le.bindGroupLayout,entries:[me,he,ge,ye,_e,ve].map((e,t)=>({binding:t,resource:{buffer:e}}))}),Se=e.createCommandEncoder({label:`ulg-mol-hf-volume`}),Ce=Se.beginComputePass({label:`ulg-mol-hf-volume-pass`});Ce.setPipeline(le.pipeline),Ce.setBindGroup(0,xe),Ce.dispatchWorkgroups(Math.ceil(fe/64)),Ce.end(),Se.copyBufferToBuffer(ye,0,be,0,fe*16),e.queue.submit([Se.finish()]);try{await be.mapAsync($.MAP_READ);let e=new Float32Array(be.getMappedRange().slice(0,fe*16));return be.unmap(),Object.freeze({schema:ri,backend:`webgpu`,basisUsed:p,basisCount:h,electronCount:T,atoms:Object.freeze(f.map(e=>Object.freeze({Z:e.Z,x:e.x,y:e.y,z:e.z}))),scfIterations:te,totalEnergyHa:N,nuclearRepulsionHa:S,homoEnergyHa:F,lumoEnergyHa:I,homoLumoGapEv:ie,dipoleDebye:se,dipoleVecDebye:B,mullikenCharges:Array.from(L),bonds:Object.freeze(V),bondOrderMatrix:ce,orbitalEnergiesHa:Array.from(P),volDim:o,boxHalfBohr:de,volumeData:e,atomOrbitalParams:Object.freeze({posZeta:new Float32Array(H),weights:new Float32Array(U),pHomo:new Float32Array(ue),pLumo:new Float32Array(W),boxHalfBohr:de,homoIdx:ne,lumoIdx:re}),accuracyTier:n.TIER_2_REPRESENTATIVE_EFFECTIVE,provenance:Object.freeze({status:`webgpu-derived`,scientificValidation:!1,solver:p===`valence-sto3g`?`gpumath-rhf-lowdin-valence-sto3g`:`gpumath-rhf-lowdin-sto3g`})})}finally{for(let e of[me,he,ge,_e,ve,ye,be])e.destroy()}}var ci=`ulg.electronic.ci-neb-webgpu.v1`;async function li(e,t,n,{nImages:r=5,maxSteps:i=5,springK:a=.08,stepSize:o=.14,climbStartStep:s=1,forceTol:c=.015,gradH:l=.0025,maxScf:u=22,tol:d=1e-4,basisName:f=`auto`,oneSidedGrad:p=!1,saddleOnlyGrad:m=!1}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`climbingImageNEBWebGpu requires a live WebGPU GPUDevice`);let h=e=>Array.isArray(e.position)?[Number(e.position[0])||0,Number(e.position[1])||0,Number(e.position[2])||0]:[Number(e.x)||0,Number(e.y)||0,Number(e.z)||0],g=t.map(e=>Math.trunc(e.Z)),_=g.length,v=t.map(h),y=n.map(h),b=[];for(let e=0;e<r;e+=1){let t=e/Math.max(1,r-1),n=v.map((e,n)=>[e[0]+t*(y[n][0]-e[0]),e[1]+t*(y[n][1]-e[1]),e[2]+t*(y[n][2]-e[2])]);if(e>0&&e<r-1&&_>=3)for(let e=0;e<6;e+=1)for(let e=0;e<_;e+=1)for(let t=e+1;t<_;t+=1){let r=g[e]===1||g[t]===1?1.4:2.15,i=n[t][0]-n[e][0],a=n[t][1]-n[e][1],o=n[t][2]-n[e][2],s=Math.hypot(i,a,o);if(s<r){s<1e-4&&(i=0,a=.5,o=.866);let c=Math.max(1e-4,Math.hypot(i,a,o)),l=.52*(r-s);n[e][0]-=i/c*l,n[e][1]-=a/c*l,n[e][2]-=o/c*l,n[t][0]+=i/c*l,n[t][1]+=a/c*l,n[t][2]+=o/c*l}}b.push(n)}let x=(e,t)=>{let n=[];for(let r=0;r<_;r+=1)n.push(e[r][0]-t[r][0],e[r][1]-t[r][1],e[r][2]-t[r][2]);return n},S=(e,t)=>e.reduce((e,n,r)=>e+n*t[r],0),C=e=>Math.sqrt(S(e,e)),w=e=>e.map((e,t)=>({Z:g[t],position:e})),T=Array(r).fill(null),E=0;async function D(t,n,r){let i=await si(e,w(n),{maxScf:u,tol:d,basisName:f,sampleVolume:!1,initialP:T[t]});if(E+=1,T[t]=i.densityMatrix,!r)return{energyHa:i.totalEnergyHa,grad:Array(3*_).fill(0)};let a=Array(3*_).fill(0),o=n.map(e=>[...e]),s=+(_>=2);for(let n=s;n<_;n+=1)for(let r=0;r<3;r+=1){let c=o[n][r];o[n][r]=c+l;let u=(await si(e,w(o),{maxScf:12,tol:d,basisName:f,sampleVolume:!1,initialP:T[t]})).totalEnergyHa;E+=1;let m;if(p)m=(u-i.totalEnergyHa)/l;else{o[n][r]=c-l;let i=(await si(e,w(o),{maxScf:12,tol:d,basisName:f,sampleVolume:!1,initialP:T[t]})).totalEnergyHa;E+=1,m=(u-i)/(2*l)}o[n][r]=c,a[n*3+r]=m,s===1&&(a[r]-=m)}return{energyHa:i.totalEnergyHa,grad:a}}let O=Array(r).fill(0),k=1/0,A=!1,j=0,M=await D(0,b[0],!1),N=await D(r-1,b[r-1],!1);for(let e=0;e<i;e+=1){j=e+1;let t=Array(r);if(O=Array(r),O[0]=M.energyHa,t[0]=M.grad,O[r-1]=N.energyHa,t[r-1]=N.grad,m){for(let e=1;e<r-1;e+=1){let n=await D(e,b[e],!1);O[e]=n.energyHa,t[e]=n.grad}let e=1;for(let t=2;t<r-1;t+=1)O[t]>O[e]&&(e=t);let n=await D(e,b[e],!0);O[e]=n.energyHa,t[e]=n.grad}else for(let e=1;e<r-1;e+=1){let n=await D(e,b[e],!0);O[e]=n.energyHa,t[e]=n.grad}let n=1;for(let e=2;e<r-1;e+=1)O[e]>O[n]&&(n=e);let i=Array(r);k=0;for(let o=1;o<r-1;o+=1){let r=x(b[o+1],b[o]),c=x(b[o],b[o-1]),l;if(O[o+1]>O[o]&&O[o]>O[o-1])l=r;else if(O[o+1]<O[o]&&O[o]<O[o-1])l=c;else{let e=Math.max(Math.abs(O[o+1]-O[o]),Math.abs(O[o-1]-O[o])),t=Math.min(Math.abs(O[o+1]-O[o]),Math.abs(O[o-1]-O[o]));l=O[o+1]>O[o-1]?r.map((n,r)=>n*e+c[r]*t):r.map((n,r)=>n*t+c[r]*e)}let u=Math.max(1e-12,C(l)),d=l.map(e=>e/u),f=t[o].map(e=>-e),p=S(f,d),m;if(e>=s&&o===n)m=f.map((e,t)=>e-2*p*d[t]);else{let e=f.map((e,t)=>e-p*d[t]),t=a*(C(r)-C(c));m=e.map((e,n)=>e+t*d[n])}i[o]=m,k=Math.max(k,...m.map(Math.abs))}if(k<c&&e>=s){A=!0;break}for(let e=1;e<r-1;e+=1){let t=i[e],n=Math.max(1e-12,C(t)),r=Math.min(o,.08/n);for(let n=0;n<_;n+=1)b[e][n][0]+=r*t[n*3],b[e][n][1]+=r*t[n*3+1],b[e][n][2]+=r*t[n*3+2]}}let P=1;for(let e=2;e<r-1;e+=1)O[e]>O[P]&&(P=e);return Object.freeze({schema:ci,backend:`webgpu`,gpuRhfCalls:E,images:Object.freeze(b.map(e=>Object.freeze(e.map((e,t)=>Object.freeze({Z:g[t],position:[...e]}))))),energiesHa:Object.freeze([...O]),saddleImageIndex:P,transitionStateAtoms:Object.freeze(b[P].map((e,t)=>Object.freeze({Z:g[t],position:[...e]}))),forwardBarrierHa:Math.max(0,O[P]-O[0]),reverseBarrierHa:Math.max(0,O[P]-O[r-1]),reactionEnergyHa:O[r-1]-O[0],maxForceHaPerBohr:k,steps:j,converged:A,provenance:Object.freeze({status:`webgpu-derived`,solver:`gpumath-rhf-ci-neb`,scientificValidation:!1})})}function ui(e){return!e||typeof e.registerModule!=`function`?null:e.registerModule({method:{model:`molecular-rhf-gpu`,version:`1`},kernel:{sourceModule:`src/runtime/electronicStructure/molecularHartreeFockWebGpu.js`,entryPoint:`sample_molecular_volume`,workgroupSize:64,wgsl:ai},parameterSchema:{atoms:{type:`array`},basisName:{type:`string`,default:`auto`},maxScf:{type:`number`,min:4,max:120}},stateLayout:{tensorId:`molecular_rhf_density_and_wiberg_bonds`,dtype:`f32`,components:4},stepCapsule:async(e,t)=>{let n=t?.device;if(!n)throw Error(`molecular-rhf-gpu@1 requires a WebGPU device`);let r=e?.parameters||{};return{status:`ok`,result:await si(n,r.atoms||[],{basisName:r.basisName??`auto`,maxScf:r.maxScf??30,sampleVolume:r.sampleVolume!==!1})}}})}export{_e as $,Be as A,jt as B,Cn as C,Qt as D,nn as E,vt as F,Dt as G,et as H,ht as I,ve as J,R as K,xt as L,je as M,ke as N,Ut as O,Le as P,he as Q,Ke as R,Bn as S,tn as T,$e as U,yt as V,Qe as W,De as X,Ee as Y,ye as Z,Xn as _,Zr as a,ie as at,In as b,Yr as c,Ur as d,ge as et,Nr as f,rr as g,yr as h,ti as i,F as it,Oe as j,Wt as k,Jr as l,Vr as m,ui as n,me as nt,qr as o,Wr as p,ae as q,si as r,P as rt,Xr as s,li as t,pe as tt,Lr as u,zn as v,en as w,Ln as x,Rn as y,Tt as z};
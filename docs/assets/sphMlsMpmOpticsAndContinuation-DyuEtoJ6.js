import{t as e}from"./preload-helper-CwQZjUKM.js";import{$ as t,$t as n,Q as r,qr as i}from"./src-CRkCE8TS.js";import{Ar as a,Dr as o,Gr as s,Hr as c,Ir as l,Nr as u,Pr as d,Rr as f,Vr as p,jr as m,kr as h,zr as g}from"./wgsl-c9Oa-8K5.js";import{Ct as _,Et as v,J as y,Rt as b,Sn as x,Tt as S,U as C,Y as w,bn as T,k as E,nt as ee,rt as te,tt as ne,wt as D,xn as re,xt as ie,yn as ae,yt as O}from"./sphGpuBuffers-CdRYp5cA.js";import{A as oe}from"./opticalGpuBuffers-BWaT5D-Q.js";import{v as k}from"./lawAdapterContract-Bnxs6_3s.js";import{L as A,M as se,N as ce,_ as le,c as ue,g as de,j as fe,m as j,y as M}from"./webgpuComputeLayout-40Q0HyHX.js";import{a as N,c as P,i as pe,o as F}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{n as me}from"./sphGpuReadbackTelemetry-Df-9bovo.js";import{h as he}from"./sphAerosolParcelGpu-wLnmWA0i.js";import{j as ge}from"./schroederSpatialReactionPlacementEpochGpu-CvXUqdDF.js";import{h as I}from"./schroederSpatialReactionProductPlacementGpu-8sPsUzPU.js";import{n as L,r as R}from"./sphOpticalRouteIdentity-XqpJaLFL.js";var _e=16777215;4*Math.PI/3;var ve=`dispersed-medium-optical-closure-table-empty`,ye=`dispersed-medium-optical-closure-table-ready`,be=`exact-dispersed-material-vapor-phase-condensed-phase-linear-scan`,xe=`already-conserved-dispersed-condensed-mass`,z=`canonical-collective-optical-route`,B=`closure-table-local-numeric-route`,Se=Object.freeze([`condensedDensityKgPerM3`,`scatteringEfficiencyQsca`,`absorptionEfficiencyQabs`,`asymmetryFactorG`,`effectiveRadiusM`,`relativeRefractiveIndexN`,`relativeExtinctionCoefficientK`,`largeSizeRayAsymmetryFactorG`,`referenceWavelengthM`]),Ce=new Set([`blocked`,`evidence-only`,`model-unvalidated`,`reduced-estimate`,`reference-fallback`,`unvalidated`]),we=new Map([[d.blocked,u.blocked],[d.singleCompactCondensateCarrierLowerBound,u.singleCompactCondensateCarrierLowerBound],[d.monodisperseRadius,u.monodisperseRadius],[d.singleCompactSphereComplexIndex,u.singleCompactSphereComplexIndex]]),V=new Map([...we.entries()].map(([e,t])=>[t,e]));function H(e,t){return Object.prototype.hasOwnProperty.call(e,t)}function Te(e,t){let n=Number(e),r=Math.fround(n);if(!Number.isFinite(n)||!Number.isFinite(r))throw RangeError(`${t} must be representable as a finite f32`);return r}function Ee(e,t){let n=Te(e,t);if(n<0)throw RangeError(`${t} must be nonnegative`);return n===0?0:n}function U(e,t,{positive:n=!0}={}){let r=Number(e),i=+!!n;if(!Number.isInteger(r)||r<i||r>_e||Math.fround(r)!==r)throw RangeError(`${t} must be an ${n?`positive`:`nonnegative`} exact f32 integer`);return r}function De(e,t){if(e==null)return null;let n=Number(e);if(n!==m.ready&&n!==m.blocked)throw RangeError(`${t} must be ready (${m.ready}) or blocked (${m.blocked})`);return n}function Oe(e){if(typeof e==`string`)return we.has(e)?we.get(e):null;let t=Number(e);return V.has(t)?t:null}function W(e,t,n){let r=[];for(let[n,i]of[[`route.morphologyModelId`,e.morphologyModelId],[`route.closureModelId`,e.closureModelId],[`route.morphologyModel`,e.morphologyModel],[`route.closureModel`,e.closureModel],[`closure.morphologyModelId`,t?.morphologyModelId],[`closure.closureModelId`,t?.closureModelId],[`closure.morphologyModel`,t?.morphologyModel],[`closure.closureModel`,t?.closureModel]])i!=null&&r.push({owner:n,value:i,modelId:Oe(i)});if(r.length===0)return{modelId:u.blocked,invalid:!1};let i=r.filter(e=>e.modelId==null);if(new Set(r.map(e=>e.modelId).filter(e=>e!=null)).size>1||i.length>0&&r.length>1)throw RangeError(`${n} morphology aliases identify conflicting or invalid models`);return{modelId:i.length>0?u.blocked:r[0].modelId,invalid:i.length>0}}function ke(e,t){let n=H(e,`dispersedMediumOpticalClosure`)?e.dispersedMediumOpticalClosure:null,r=e.properties?.dispersedMediumOpticalClosure??null;if(n!=null&&r!=null&&n!==r)throw RangeError(`${t} must not carry two distinct typed dispersed-medium optical closures`);let i=n??r;return i==null?{closureInput:null,invalidReason:null}:!i||typeof i!=`object`||Array.isArray(i)?{closureInput:null,invalidReason:`${t}.dispersedMediumOpticalClosure-not-an-object`}:i.schema===`peercompute.ulg.sph-dispersed-medium-optical-closure-property.v0`?{closureInput:i,invalidReason:null}:{closureInput:null,invalidReason:`${t}.dispersedMediumOpticalClosure-schema-mismatch`}}function G(e,t,n,r){if(t){if(H(e,n)){if(!H(t,n))throw RangeError(`${r}.${n} must be declared by the typed closure`);if(Number(e[n])!==Number(t[n]))throw RangeError(`${r}.${n} conflicts with the authoritative typed closure`)}return t[n]}return e[n]}function K(e,t){if(e!=null&&e!==!1)throw RangeError(`${t} must be exactly false when present`)}function Ae(e,t,n=new Set){if(!(!e||typeof e!=`object`)){if(n.has(e))throw TypeError(`${t} must not contain cycles`);n.add(e);for(let[r,i]of Object.entries(e)){let e=`${t}.${r}`;if(r===`scientificValidation`&&K(i,e),r===`status`&&i!=null&&!Ce.has(i))throw RangeError(`${e} must be explicitly unvalidated`);i&&typeof i==`object`&&Ae(i,e,n)}n.delete(e)}}function je(e,t){if(e==null)return null;if(!e||typeof e!=`object`||Array.isArray(e))throw TypeError(`${t} must be an object`);if(Ae(e,t),e.blockers!=null&&!Array.isArray(e.blockers))throw TypeError(`${t}.blockers must be an array`);return e}function Me(e,t,n){let r=e.dispersedMediumOpticalClosureProvenance??null;if(t&&r!=null&&r!==t.provenance)throw RangeError(`${n}.dispersedMediumOpticalClosureProvenance conflicts with the typed closure`);let i=je(t?.provenance??r,`${n}.dispersedMediumOpticalClosure.provenance`);if(i==null)return null;let a=i.blockers==null?Object.freeze([]):Object.freeze(i.blockers.map(e=>String(e)));return Object.freeze({...i,blockers:a})}function q({dispersedMaterialId:e,vaporPhaseId:t,condensedPhaseId:n}){return`${e}|${t}|${n}`}function J({dispersedMaterialId:e,vaporPhaseId:t,condensedPhaseId:n,morphologyModelId:r}){return`${q({dispersedMaterialId:e,vaporPhaseId:t,condensedPhaseId:n})}|${r}`}function Ne(e,t,n){if(!([`routeKey`,`routeId`,`surfaceIdentityKey`,`opticalState`].some(t=>e[t]!=null)||e.schema!=null||e.status===`collective-dispersed-medium-optical-route-ready`))return{identityKind:B,routeSchema:null,routeKey:t.closureIdentityKey,routeId:null,material:null,vaporPhase:null,condensedPhase:null};if(e.schema!==`peercompute.ulg.sph-collective-dispersed-medium-optical-route.v0`)throw RangeError(`${n}.schema must identify the canonical collective route`);if(e.routeKey==null||e.routeId==null)throw RangeError(`${n} canonical collective route requires both routeKey and routeId`);let r=R({schema:e.schema,status:typeof e.status==`string`?e.status:void 0,material:e.material,materialId:t.dispersedMaterialId,condensedPhase:e.condensedPhase,condensedPhaseId:t.condensedPhaseId,vaporPhase:e.vaporPhase,vaporPhaseId:t.vaporPhaseId,closureModelId:t.morphologyModelId,routeKey:e.routeKey,routeId:e.routeId,opticalStateId:t.opticalStateId,surfaceIdentityKey:e.surfaceIdentityKey,opticalState:e.opticalState,phase:e.phase,phaseId:e.phaseId,dispersedPhase:e.dispersedPhase,dispersedPhaseId:e.dispersedPhaseId});return{identityKind:z,routeSchema:r.schema,routeKey:r.routeKey,routeId:r.routeId,material:r.material,vaporPhase:r.vaporPhase,condensedPhase:r.condensedPhase}}function Y(e,t){let n=h,r=Array(12).fill(0);return r[n.dispersedMaterialId]=e.dispersedMaterialId,r[n.vaporPhaseId]=e.vaporPhaseId,r[n.condensedPhaseId]=e.condensedPhaseId,r[n.opticalStateId]=e.opticalStateId,r[n.morphologyModelId]=e.morphologyModelId,r[n.status]=m.blocked,{...e,values:r,status:m.blocked,statusReason:t}}function Pe(e,t,n,r,i){let a=G(e,t,n,i);return a==null?null:Ee(a,r)}function Fe(e,t){if(!e||typeof e!=`object`||Array.isArray(e))throw TypeError(`entries[${t}] must be an object`);let n=`entries[${t}]`,r=U(e.dispersedMaterialId??e.materialId,`${n}.dispersedMaterialId`),i=U(e.vaporPhaseId,`${n}.vaporPhaseId`),a=U(e.condensedPhaseId,`${n}.condensedPhaseId`);if(i===a)throw RangeError(`${n}.vaporPhaseId and ${n}.condensedPhaseId must be distinct`);let o=U(e.opticalStateId,`${n}.opticalStateId`),{closureInput:s,invalidReason:c}=ke(e,n),{modelId:l,invalid:f}=W(e,s,n);if(K(e.scientificValidation,`${n}.scientificValidation`),K(s?.scientificValidation,`${n}.dispersedMediumOpticalClosure.scientificValidation`),s)for(let t of Se)H(e,t)&&G(e,s,t,n);let p={sourceIndex:t,dispersedMaterialId:r,vaporPhaseId:i,condensedPhaseId:a,opticalStateId:o,morphologyModelId:l,morphologyModel:V.get(l)??d.blocked,provenance:Me(e,s,n)};p.lookupKey=q(p),p.closureIdentityKey=J(p),Object.assign(p,Ne(e,p,n));let g=null;if(typeof e.status==`number`)g=De(e.status,`${n}.status`);else if(e.status!=null&&e.status!==`collective-dispersed-medium-optical-route-ready`)throw RangeError(`${n}.status must be a numeric closure status or canonical route status`);if(g===m.blocked)return Y(p,`explicitly-blocked`);if(c)return Y(p,c);if(f||l===u.blocked)return Y(p,`missing-or-invalid-morphology-model`);if(p.provenance?.status===`blocked`)return Y(p,`optical-model-provenance-blocked`);let _=Pe(e,s,`condensedDensityKgPerM3`,`${n}.condensedDensityKgPerM3`,n);if(_==null||!(_>0))return Y(p,`missing-or-invalid-optical-morphology-input`);let v=l===u.singleCompactSphereComplexIndex,y,b,x,S=0;if(v){y=Pe(e,s,`relativeRefractiveIndexN`,`${n}.relativeRefractiveIndexN`,n),b=Pe(e,s,`relativeExtinctionCoefficientK`,`${n}.relativeExtinctionCoefficientK`,n);let t=G(e,s,`largeSizeRayAsymmetryFactorG`,n);if(x=t==null?null:Te(t,`${n}.largeSizeRayAsymmetryFactorG`),x!=null&&Math.abs(x)>1)throw RangeError(`${n}.largeSizeRayAsymmetryFactorG magnitude must not exceed one`);if(S=Pe(e,s,`referenceWavelengthM`,`${n}.referenceWavelengthM`,n),!(y>0)||b==null||x==null||!(S>0))return Y(p,`missing-or-invalid-complex-index-sphere-input`)}else{y=Pe(e,s,`scatteringEfficiencyQsca`,`${n}.scatteringEfficiencyQsca`,n),b=Pe(e,s,`absorptionEfficiencyQabs`,`${n}.absorptionEfficiencyQabs`,n);let t=G(e,s,`asymmetryFactorG`,n);if(x=t==null?null:Te(t,`${n}.asymmetryFactorG`),x!=null&&Math.abs(x)>1)throw RangeError(`${n}.asymmetryFactorG magnitude must not exceed one`);if(y==null||b==null||x==null)return Y(p,`missing-or-invalid-optical-morphology-input`)}let C=0;if(l===u.monodisperseRadius){if(C=Pe(e,s,`effectiveRadiusM`,`${n}.effectiveRadiusM`,n),!(C>0))return Y(p,`missing-or-invalid-authoritative-radius`)}else if(G(e,s,`effectiveRadiusM`,n)!=null&&(C=Pe(e,s,`effectiveRadiusM`,`${n}.effectiveRadiusM`,n),C!==0))return Y(p,`compact-model-forbids-authoritative-radius`);let w=h,T=Array(12).fill(0);return T[w.dispersedMaterialId]=r,T[w.vaporPhaseId]=i,T[w.condensedPhaseId]=a,T[w.opticalStateId]=o,T[w.morphologyModelId]=l,T[w.status]=m.ready,T[w.condensedDensityKgPerM3]=_,T[w.scatteringEfficiencyQsca]=y,T[w.absorptionEfficiencyQabs]=b,T[w.asymmetryFactorG]=x,T[w.effectiveRadiusM]=C,T[w.reserved0]=S,{...p,values:T,status:m.ready,statusReason:`closure-ready`}}function Ie(e,t){return e.dispersedMaterialId-t.dispersedMaterialId||e.vaporPhaseId-t.vaporPhaseId||e.condensedPhaseId-t.condensedPhaseId||e.morphologyModelId-t.morphologyModelId||e.opticalStateId-t.opticalStateId}function Le(e=[]){if(!Array.isArray(e))throw TypeError(`buildSphDispersedMediumOpticalClosureTable requires an entries array`);let t=e.map((e,t)=>Fe(e,t)).sort(Ie),n=new Set,r=new Set;for(let e of t){if(n.has(e.lookupKey))throw RangeError(`duplicate dispersed-medium optical closure route ${e.lookupKey}`);if(r.has(e.opticalStateId))throw RangeError(`duplicate dispersed-medium opticalStateId ${e.opticalStateId}`);n.add(e.lookupKey),r.add(e.opticalStateId)}let i=new Float32Array(t.length*12),s=t.map((e,t)=>(i.set(e.values,t*12),Object.freeze({rowIndex:t,sourceIndex:e.sourceIndex,lookupKey:e.lookupKey,routeKey:e.routeKey,routeId:e.routeId,routeIdentityKind:e.identityKind,routeSchema:e.routeSchema,material:e.material,vaporPhase:e.vaporPhase,condensedPhase:e.condensedPhase,closureIdentityKey:e.closureIdentityKey,dispersedMaterialId:e.dispersedMaterialId,vaporPhaseId:e.vaporPhaseId,condensedPhaseId:e.condensedPhaseId,opticalStateId:e.opticalStateId,morphologyModelId:e.morphologyModelId,morphologyModel:e.morphologyModel,status:e.status,statusReason:e.statusReason,provenance:e.provenance,scientificValidation:!1}))),l=t.filter(e=>e.status===m.ready).length,u=Object.freeze(t.filter(e=>e.status===m.ready).map(e=>e.opticalStateId).sort((e,t)=>e-t)),d=Object.freeze({schema:c,propertySchema:p,version:1,status:t.length===0?ve:ye,rowCount:t.length,routeCount:t.length,readyRowCount:l,blockedRowCount:t.length-l,readyOpticalStateIds:u,rowStrideFloats:12,rowStrideBytes:o,rowLayout:a,bufferByteLength:i.byteLength,rows:i,metadata:Object.freeze(s),routeLookup:be,massAuthority:xe,saturationMassInference:!1,scientificValidation:!1});return Be(d),d}function Re(e,t){let n=h,r=t*12,i=e[r+n.morphologyModelId];return Object.freeze({rowIndex:t,rowOffset:r,dispersedMaterialId:e[r+n.dispersedMaterialId],vaporPhaseId:e[r+n.vaporPhaseId],condensedPhaseId:e[r+n.condensedPhaseId],opticalStateId:e[r+n.opticalStateId],morphologyModelId:i,morphologyModel:V.get(i)??d.blocked,status:e[r+n.status],condensedDensityKgPerM3:e[r+n.condensedDensityKgPerM3],scatteringEfficiencyQsca:e[r+n.scatteringEfficiencyQsca],relativeRefractiveIndexN:e[r+n.relativeRefractiveIndexN],absorptionEfficiencyQabs:e[r+n.absorptionEfficiencyQabs],relativeExtinctionCoefficientK:e[r+n.relativeExtinctionCoefficientK],asymmetryFactorG:e[r+n.asymmetryFactorG],largeSizeRayAsymmetryFactorG:e[r+n.largeSizeRayAsymmetryFactorG],effectiveRadiusM:e[r+n.effectiveRadiusM],referenceWavelengthM:e[r+n.referenceWavelengthM]})}function ze(e,t,n){if(e.routeIdentityKind===B){if(e.routeSchema!==null||e.routeId!==null||e.material!==null||e.vaporPhase!==null||e.condensedPhase!==null||e.routeKey!==e.closureIdentityKey)throw RangeError(`dispersed-medium optical closure metadata row ${n} has an inconsistent local route identity`);return}if(e.routeIdentityKind!==z)throw RangeError(`dispersed-medium optical closure metadata row ${n} has an unknown route identity kind`);let r=R({schema:e.routeSchema,status:L,material:e.material,materialId:t.dispersedMaterialId,condensedPhase:e.condensedPhase,condensedPhaseId:t.condensedPhaseId,vaporPhase:e.vaporPhase,vaporPhaseId:t.vaporPhaseId,closureModelId:t.morphologyModelId,routeKey:e.routeKey,routeId:e.routeId,opticalStateId:t.opticalStateId});if(e.routeSchema!==r.schema||e.routeId!==r.routeId||t.opticalStateId!==r.opticalStateId)throw RangeError(`dispersed-medium optical closure metadata row ${n} has an inconsistent canonical route identity`)}function Be(e){if(e?.schema!==`peercompute.ulg.sph-dispersed-medium-optical-closure-table.v0`)throw TypeError(`expected a dispersed-medium optical closure table`);if(!(e.rows instanceof Float32Array))throw TypeError(`dispersed-medium optical closure rows must be a Float32Array`);if(e.version!==1||e.propertySchema!==`peercompute.ulg.sph-dispersed-medium-optical-closure-property.v0`||!Number.isSafeInteger(e.rowCount)||e.rowCount<0||e.routeCount!==e.rowCount||e.rowStrideFloats!==12||e.rowStrideBytes!==o||e.rows.length!==e.rowCount*12||e.bufferByteLength!==e.rows.byteLength)throw RangeError(`dispersed-medium optical closure table does not exactly fill its ABI layout`);if(e.rowLayout!==a&&(!Array.isArray(e.rowLayout)||e.rowLayout.length!==a.length||e.rowLayout.some((e,t)=>e!==a[t])))throw RangeError(`dispersed-medium optical closure row layout is not canonical`);if(!Array.isArray(e.metadata)||e.metadata.length!==e.rowCount)throw RangeError(`dispersed-medium optical closure metadata must align exactly with rows`);let t=e.rowCount===0?ve:ye;if(e.status!==t||e.routeLookup!==be||e.massAuthority!==xe||e.saturationMassInference!==!1||e.scientificValidation!==!1)throw RangeError(`dispersed-medium optical closure table authority metadata is inconsistent`);let n=new Set,r=new Set,i=[],s=0,c=0;for(let t=0;t<e.rowCount;t+=1){let a=Re(e.rows,t);if(U(a.dispersedMaterialId,`closure row ${t} dispersedMaterialId`),U(a.vaporPhaseId,`closure row ${t} vaporPhaseId`),U(a.condensedPhaseId,`closure row ${t} condensedPhaseId`),a.vaporPhaseId===a.condensedPhaseId)throw RangeError(`closure row ${t} phase route must be distinct`);U(a.opticalStateId,`closure row ${t} opticalStateId`);let o=q(a);if(n.has(o))throw RangeError(`duplicate dispersed-medium optical closure route ${o}`);if(r.has(a.opticalStateId))throw RangeError(`duplicate dispersed-medium opticalStateId ${a.opticalStateId}`);n.add(o),r.add(a.opticalStateId);let l=e.metadata[t],d=J(a);if(l?.rowIndex!==t||l.lookupKey!==o||l.closureIdentityKey!==d||typeof l.routeKey!=`string`||l.routeKey.length===0||l.dispersedMaterialId!==a.dispersedMaterialId||l.vaporPhaseId!==a.vaporPhaseId||l.condensedPhaseId!==a.condensedPhaseId||l.opticalStateId!==a.opticalStateId||l.morphologyModelId!==a.morphologyModelId||l.morphologyModel!==a.morphologyModel||l.status!==a.status||l.scientificValidation!==!1)throw RangeError(`dispersed-medium optical closure metadata row ${t} is inconsistent`);if(ze(l,a,t),je(l.provenance,`dispersed-medium optical closure metadata row ${t}.provenance`),!V.has(a.morphologyModelId))throw RangeError(`closure row ${t} has invalid morphology model id`);if(a.status===m.blocked){for(let e of[a.condensedDensityKgPerM3,a.scatteringEfficiencyQsca,a.absorptionEfficiencyQabs,a.asymmetryFactorG,a.effectiveRadiusM,a.referenceWavelengthM])if(e!==0)throw RangeError(`blocked closure row ${t} must have zero physical lanes`);c+=1;continue}if(a.status!==m.ready)throw RangeError(`closure row ${t} has invalid status`);if(a.morphologyModelId!==u.singleCompactCondensateCarrierLowerBound&&a.morphologyModelId!==u.monodisperseRadius&&a.morphologyModelId!==u.singleCompactSphereComplexIndex)throw RangeError(`ready closure row ${t} has invalid morphology`);if(!(a.condensedDensityKgPerM3>0))throw RangeError(`ready closure row ${t} requires positive density`);if(a.morphologyModelId===u.singleCompactSphereComplexIndex){if(!(a.relativeRefractiveIndexN>0))throw RangeError(`closure row ${t} relative refractive index must be positive`);if(Ee(a.relativeExtinctionCoefficientK,`closure row ${t} relative extinction coefficient`),!Number.isFinite(a.largeSizeRayAsymmetryFactorG)||Math.abs(a.largeSizeRayAsymmetryFactorG)>1)throw RangeError(`closure row ${t} large-size ray asymmetry must be in [-1, 1]`);if(!(a.referenceWavelengthM>0))throw RangeError(`closure row ${t} reference wavelength must be positive`)}else{if(Ee(a.scatteringEfficiencyQsca,`closure row ${t} scatteringEfficiencyQsca`),Ee(a.absorptionEfficiencyQabs,`closure row ${t} absorptionEfficiencyQabs`),!Number.isFinite(a.asymmetryFactorG)||Math.abs(a.asymmetryFactorG)>1)throw RangeError(`closure row ${t} asymmetry must be in [-1, 1]`);if(a.referenceWavelengthM!==0)throw RangeError(`closure row ${t} reserved lane must be zero`)}if(a.morphologyModelId===u.monodisperseRadius?!(a.effectiveRadiusM>0):a.effectiveRadiusM!==0)throw RangeError(`closure row ${t} has invalid radius authority`);s+=1,i.push(a.opticalStateId)}if(e.readyRowCount!==s||e.blockedRowCount!==c||s+c!==e.rowCount)throw RangeError(`dispersed-medium optical closure status counts are inconsistent`);if(i.sort((e,t)=>e-t),!Array.isArray(e.readyOpticalStateIds)||e.readyOpticalStateIds.length!==i.length||e.readyOpticalStateIds.some((e,t)=>e!==i[t]))throw RangeError(`dispersed-medium optical closure ready route identifiers are inconsistent`);return!0}var Ve=`peercompute.ulg.sph-dispersed-medium-optical-closure-gpu-table.v0`,He=`peercompute.ulg.sph-dispersed-medium-optical-closure-gpu-authority.v0`,Ue=Object.freeze({STORAGE:globalThis.GPUBufferUsage?.STORAGE??128}),We=new WeakMap,Ge=new WeakMap,Ke=new WeakMap;function qe(e,t=new WeakSet){if(e==null||typeof e==`string`||typeof e==`number`||typeof e==`boolean`)return e;if(typeof e!=`object`)throw TypeError(`dispersed-medium closure metadata must contain immutable data values`);if(t.has(e))throw TypeError(`dispersed-medium closure metadata must not contain cycles`);t.add(e);let n=Array.isArray(e)?e.map(e=>qe(e,t)):Object.fromEntries(Object.keys(e).sort().map(n=>[n,qe(e[n],t)]));return t.delete(e),Object.freeze(n)}function Je(e){return Object.freeze(e.map(e=>Object.freeze({rowIndex:e.rowIndex,sourceIndex:e.sourceIndex,lookupKey:e.lookupKey,routeKey:e.routeKey,routeId:e.routeId,routeIdentityKind:e.routeIdentityKind,routeSchema:e.routeSchema,material:qe(e.material),vaporPhase:qe(e.vaporPhase),condensedPhase:qe(e.condensedPhase),closureIdentityKey:e.closureIdentityKey,dispersedMaterialId:e.dispersedMaterialId,vaporPhaseId:e.vaporPhaseId,condensedPhaseId:e.condensedPhaseId,opticalStateId:e.opticalStateId,morphologyModelId:e.morphologyModelId,morphologyModel:e.morphologyModel,status:e.status,statusReason:e.statusReason,provenance:qe(e.provenance),scientificValidation:!1})))}function Ye(e){Be(e);let t=Object.freeze({schema:c,propertySchema:p,version:e.version,status:e.status,rowCount:e.rowCount,routeCount:e.routeCount,readyRowCount:e.readyRowCount,blockedRowCount:e.blockedRowCount,readyOpticalStateIds:Object.freeze([...e.readyOpticalStateIds]),rowStrideFloats:12,rowStrideBytes:o,rowLayout:a,bufferByteLength:e.bufferByteLength,rows:e.rows.slice(),metadata:Je(e.metadata),routeLookup:`exact-dispersed-material-vapor-phase-condensed-phase-linear-scan`,massAuthority:`already-conserved-dispersed-condensed-mass`,saturationMassInference:!1,scientificValidation:!1});return Be(t),t}function Xe(e,t){if(!(e instanceof Float32Array)||!(t instanceof Float32Array)||e.length!==t.length)return!1;let n=new Uint32Array(e.buffer,e.byteOffset,e.length),r=new Uint32Array(t.buffer,t.byteOffset,t.length);for(let e=0;e<n.length;e+=1)if(n[e]!==r[e])return!1;return!0}function Ze(e,t){try{let n=Ye(t);return!!(n.version===e.version&&n.status===e.status&&n.rowCount===e.rowCount&&n.routeCount===e.routeCount&&n.readyRowCount===e.readyRowCount&&n.blockedRowCount===e.blockedRowCount&&n.rowStrideFloats===e.rowStrideFloats&&n.rowStrideBytes===e.rowStrideBytes&&n.bufferByteLength===e.bufferByteLength&&n.readyOpticalStateIds.length===e.readyOpticalStateIds.length&&n.readyOpticalStateIds.every((t,n)=>t===e.readyOpticalStateIds[n])&&Xe(n.rows,e.rows))}catch{return!1}}function Qe(e,t){return!!(e&&t===e.descriptor&&t.schema===`peercompute.ulg.sph-dispersed-medium-optical-closure-gpu-table.v0`&&t.status===`webgpu-uploaded`&&t.sourceSchema===`peercompute.ulg.sph-dispersed-medium-optical-closure-table.v0`&&t.buffer===e.buffer&&t.authority===e.authority&&t.rowCount===e.table.rowCount&&t.routeCount===e.table.routeCount&&t.readyRowCount===e.table.readyRowCount&&t.blockedRowCount===e.table.blockedRowCount&&t.rowStrideFloats===e.table.rowStrideFloats&&t.rowStrideBytes===e.table.rowStrideBytes&&t.bufferByteLength===e.table.bufferByteLength&&t.contentFingerprint===e.contentFingerprint&&t.ownsBuffer===!0&&t.destroyed!==!0)}function $e(e){if(!e||e.destroyed)return!1;e.active=!1,e.destroyed=!0,e.destroyRequested=!1,e.ownsBuffer&&e.buffer.destroy?.();try{e.descriptor.destroyPending=!1}catch{}try{e.descriptor.destroyed=!0}catch{}return!0}function et(e,t,{label:n=`ulg-sph-dispersed-medium-optical-closure`}={}){if(!e?.createBuffer)throw TypeError(`dispersed-medium closure upload requires a WebGPU-like device`);let r=Ye(t);if(r.rowCount<=0||r.bufferByteLength<=0)throw RangeError(`dispersed-medium closure upload requires at least one closure row`);let i=null,a=null;try{if(i=e.createBuffer({label:n,size:r.bufferByteLength,usage:Ue.STORAGE,mappedAtCreation:!0}),typeof i?.getMappedRange!=`function`||typeof i?.unmap!=`function`)throw TypeError(`dispersed-medium closure upload requires mapped-at-creation initialization`);let t=i.getMappedRange(0,r.bufferByteLength);if(!(t instanceof ArrayBuffer)||t.byteLength!==r.bufferByteLength)throw TypeError(`dispersed-medium closure mapped range must cover the exact table`);new Uint8Array(t,0,r.bufferByteLength).set(new Uint8Array(r.rows.buffer,r.rows.byteOffset,r.rows.byteLength)),i.unmap();let o=pe(i,e);if(F(o)!==e||Number(o.size)!==r.bufferByteLength||!Number.isInteger(Number(o.usage))||(Number(o.usage)&Ue.STORAGE)===0||Ke.has(o))throw TypeError(`dispersed-medium closure upload requires one fresh exact same-device storage allocation`);let s=N(r.rows),c=Object.freeze({schema:He,status:`sph-dispersed-medium-optical-closure-gpu-authority-ready`,deviceId:P(e),rowCount:r.rowCount,routeCount:r.routeCount,readyRowCount:r.readyRowCount,blockedRowCount:r.blockedRowCount,rowStrideFloats:r.rowStrideFloats,rowStrideBytes:r.rowStrideBytes,bufferByteLength:r.bufferByteLength,contentFingerprint:s}),l={schema:Ve,status:`webgpu-uploaded`,sourceSchema:r.schema,rowCount:r.rowCount,routeCount:r.routeCount,readyRowCount:r.readyRowCount,blockedRowCount:r.blockedRowCount,rowStrideFloats:r.rowStrideFloats,rowStrideBytes:r.rowStrideBytes,bufferByteLength:r.bufferByteLength,contentFingerprint:s,buffer:o,authority:c,ownsBuffer:!0,destroyPending:!1,destroyed:!1};return a={descriptor:l,authority:c,device:e,buffer:o,table:r,contentFingerprint:s,ownsBuffer:!0,active:!0,destroyed:!1,destroyRequested:!1,activeBorrowCount:0,deviceLost:!1},We.set(l,a),Ge.set(c,a),Ke.set(o,a),oe(e,a,at),l}catch(e){a&&(We.delete(a.descriptor),Ge.delete(a.authority),Ke.delete(a.buffer),a.active=!1,a.destroyed=!0,a.destroyRequested=!1,a.ownsBuffer=!1);try{i?.destroy?.()}catch{}throw e}}function tt(e,t,{table:n=null}={}){let r=We.get(t);return!!(r&&r.descriptor===t&&r.authority===t.authority&&Ge.get(t.authority)===r&&Ke.get(t.buffer)===r&&Object.isFrozen(t.authority)&&t.authority.schema===`peercompute.ulg.sph-dispersed-medium-optical-closure-gpu-authority.v0`&&t.authority.status===`sph-dispersed-medium-optical-closure-gpu-authority-ready`&&r.device===e&&F(r.buffer)===e&&Qe(r,t)&&(n==null||Ze(r.table,n))&&r.active&&!r.destroyed&&!r.destroyRequested&&!r.deviceLost)}function nt(e,{device:t,table:n=null}={}){let r=We.get(e);if(!r||!tt(t,e,{table:n})||!r.active||r.destroyed||r.destroyRequested||r.deviceLost||F(r.buffer)!==t)throw TypeError(`dispersed-medium closure resolution requires one exact live GPU table authority`);return Object.freeze({buffer:r.buffer,table:Ye(r.table)})}function rt(e,t,{table:n=null}={}){let r=We.get(t);if(!r||r.destroyRequested||!tt(e,t,{table:n})||!r.active||r.destroyed||r.destroyRequested||r.deviceLost)throw TypeError(`dispersed-medium closure borrow requires one live exact GPU table`);r.activeBorrowCount+=1;let i=!1;return()=>i?!1:(i=!0,r.activeBorrowCount=Math.max(0,r.activeBorrowCount-1),r.activeBorrowCount===0&&r.destroyRequested&&$e(r),!0)}function it(e){let t=We.get(e);if(!t||t.descriptor!==e||t.destroyed||t.destroyRequested)return!1;if(t.activeBorrowCount>0){t.destroyRequested=!0;try{e.destroyPending=!0}catch{}return!0}return $e(t)}function at(e){e.deviceLost=!0,$e(e)}var ot=`peercompute.ulg.sph-dispersed-medium-optics-producer.v0`,st=`peercompute.ulg.sph-dispersed-medium-optics-producer-encoder-stage.v0`,ct=`peercompute.ulg.sph-dispersed-medium-optics-producer-adoption-claim.v0`,lt=`peercompute.ulg.sph-dispersed-medium-optics-producer-adoption-receipt.v0`,ut=`peercompute.ulg.sph-dispersed-medium-optics-producer-adoption-transaction.v0`,dt=`peercompute.ulg.sph-dispersed-medium-optics-producer-topology-rebase.v0`,ft=Object.freeze({staticRows:`static-row-prefixes-v0`,dynamicRouteCatalog:`gpu-dynamic-route-catalog-v0`}),pt=`four-lane-donor-resolved-reaction-birth-conserved-condensate-ledger-optical-moments-v2`,mt=`peercompute.ulg.sph-phase-carrier-plan.v2`,ht=4,gt=`phaseLane*phaseLaneStride+lineageIndex`,_t=r.length,vt=t.length,yt=Float32Array.BYTES_PER_ELEMENT,bt=64,xt=16*Uint32Array.BYTES_PER_ELEMENT,St=1145917264,Ct=1,wt=16777215,Tt=Math.fround(1e-5),Et=Math.fround(1e-20),Dt=new WeakMap,Ot=new WeakMap,kt=new WeakMap,At=new WeakMap,jt=M({producerFamily:`sph-dispersed-medium-optics-producer-submitted-work`});function X(e){let t=Error(e);return t.code=`ERR_SPH_DISPERSED_MEDIUM_OPTICS_PRODUCER_ADOPTION_UNAUTHORIZED`,t}var Z=Object.freeze({COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64});function Mt(e,t,n=4294967295){let r=Number(e);if(!Number.isSafeInteger(r)||r<=0||r>n)throw RangeError(`${t} must be an exact positive integer`);return r}function Nt(e,t){let n=Number(e);if(!Number.isSafeInteger(n)||n<=0||n>wt||Math.fround(n)!==n)throw RangeError(`${t} must be a positive exact-f32 integer`);return n}function Pt(e,t){let n=Number(e);if(!Number.isSafeInteger(n)||n<0||n>wt||Math.fround(n)!==n)throw RangeError(`${t} must be a non-negative exact-f32 integer`);return n}function Ft(e,t,n){let r=Mt(e,`${n} row count`)*Mt(t,`${n} row stride`),i=r*yt;if(!Number.isSafeInteger(r)||r>4294967295||!Number.isSafeInteger(i))throw RangeError(`${n} byte length exceeds the addressable GPU range`);return i}function It(e,t=null){let n=Number(e?.lineageCapacity),r=Number(t??e?.particleCapacity);if(!(e?.schema===mt&&e.status===`phase-lane-capacity-ready`&&Number.isSafeInteger(n)&&n>0&&Number(e.primaryCapacity)===n&&Number(e.phaseLaneCount)===ht&&Number(e.phaseLaneStride)===n&&Number(e.companionStart)===n&&Number(e.companionCapacity)===n*(ht-1)&&Number(e.particleCapacity)===n*ht&&r===e.particleCapacity&&e.stableLaneAddress===gt&&e.phaseCompanionLanesRequired===!0))throw RangeError(`Dispersed-medium optics production requires the exact fixed four-lane phase-carrier plan`);return Object.freeze({particleCount:r,lineageCapacity:n,phaseLaneCount:ht,phaseLaneStride:n})}function Lt(e){return e!==null&&(typeof e==`object`||typeof e==`function`)}function Rt(e,t,n){let r=Number(n?.particleCount),i=Number(n?.topologyEpoch),a=n?.identityRevision,o=n?.identityBuffer??null;if(r!==t||!Number.isSafeInteger(r)||r<=0||!Number.isSafeInteger(i)||i<0||i>4294967295||typeof a!=`string`||a.length===0||!Lt(o)||F(o)!==e)throw TypeError(`Dispersed-medium optics production requires exact same-device particle lineage authority`);return Object.freeze({particleCount:r,topologyEpoch:i,identityRevision:a,identityBuffer:o})}function zt(e,t,n,r,i){let a=Rt(e,t,n);if(!Lt(r)||!Lt(i)||F(r)!==e||F(i)!==e)throw TypeError(`Dispersed-medium optics production requires exact same-device state and thermo source buffers`);return Object.freeze({particleCount:a.particleCount,topologyEpoch:a.topologyEpoch,identityRevision:a.identityRevision,identityBuffer:a.identityBuffer,stateBuffer:r,thermoBuffer:i})}function Bt(e,t){let n;try{n=zt(e.device,e.postTransferParticleSourceFamily.particleCount,t,t?.stateBuffer,t?.thermoBuffer)}catch{return!1}let r=e.postTransferParticleSourceFamily;return n.particleCount===r.particleCount&&n.topologyEpoch===r.topologyEpoch&&n.identityRevision===r.identityRevision&&n.identityBuffer===r.identityBuffer&&n.stateBuffer===r.stateBuffer&&n.thermoBuffer===r.thermoBuffer}function Vt(e,t,n){if(!(e instanceof Float32Array))throw TypeError(`${n} must be a Float32Array`);if(e.length!==t)throw RangeError(`${n} must exactly fill its dense row layout`);return e}function Ht(e,t){let n=h,r=t*12;return Object.freeze({rowIndex:t,dispersedMaterialId:e.rows[r+n.dispersedMaterialId],vaporPhaseId:e.rows[r+n.vaporPhaseId],condensedPhaseId:e.rows[r+n.condensedPhaseId],opticalStateId:e.rows[r+n.opticalStateId],morphologyModelId:e.rows[r+n.morphologyModelId],status:e.rows[r+n.status],condensedDensityKgPerM3:e.rows[r+n.condensedDensityKgPerM3],scatteringEfficiencyQsca:e.rows[r+n.scatteringEfficiencyQsca],absorptionEfficiencyQabs:e.rows[r+n.absorptionEfficiencyQabs],asymmetryFactorG:e.rows[r+n.asymmetryFactorG],effectiveRadiusM:e.rows[r+n.effectiveRadiusM],relativeRefractiveIndexN:e.rows[r+n.relativeRefractiveIndexN],relativeExtinctionCoefficientK:e.rows[r+n.relativeExtinctionCoefficientK],largeSizeRayAsymmetryFactorG:e.rows[r+n.largeSizeRayAsymmetryFactorG],referenceWavelengthM:e.rows[r+n.referenceWavelengthM]})}function Ut(e){if(Be(e),e.rowCount<=0)throw RangeError(`Dispersed-medium optics production requires at least one static closure route`);let t=new Set;for(let n=0;n<e.rowCount;n+=1){let r=Ht(e,n);for(let[e,t]of[[`vaporPhaseId`,r.vaporPhaseId],[`condensedPhaseId`,r.condensedPhaseId]])if(Nt(t,`closure row ${n} ${e}`)>ht)throw RangeError(`closure row ${n} ${e} is outside the fixed four-lane carrier`);if(r.status!==m.ready)continue;let i=[r.dispersedMaterialId,r.condensedPhaseId,r.opticalStateId].join(`|`);if(t.has(i))throw RangeError(`closure row ${n} aliases a producer-visible optical route`);t.add(i)}return!0}function Wt(e){let t=Object.freeze([...e.readyOpticalStateIds].sort((e,t)=>e-t)),n=new Uint32Array(e.rows.buffer,e.rows.byteOffset,e.rows.length),r=[`f32-bits-v0`,e.rowCount,...Array.from(n,e=>e.toString(16).padStart(8,`0`))].join(`:`);return Object.freeze({eligibleOpticalStateIds:t,eligibleOpticalStateRouteCount:t.length,routeCatalogRowCount:e.rowCount,routeCatalogSignature:r})}function Gt(e,{dispersedMaterialId:t,dispersedPhaseId:n,opticalStateId:r}){for(let i=0;i<e.rowCount;i+=1){let a=Ht(e,i);if(a.status===m.ready&&a.dispersedMaterialId===t&&a.condensedPhaseId===n&&a.opticalStateId===r)return a}return null}function Kt(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n)||n<0)throw RangeError(`${t} must be a finite non-negative f32`);return n}function qt(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n))throw RangeError(`${t} must be a finite f32`);return n}function Jt({phaseCarrierPlan:e,lineageMaterialIds:t,opticalClosureTable:n}={}){let r=It(e);Ut(n),Vt(t,r.lineageCapacity,`dispersed-medium lineage material ids`);let i=new Float32Array(r.particleCount*8);for(let e=0;e<r.particleCount;e+=1)i[e*8+3]=g.blocked;let a=new Map;for(let e=0;e<n.rowCount;e+=1){let t=Ht(n,e);if(t.status!==m.ready)continue;let r=a.get(t.dispersedMaterialId);r||(r=[],a.set(t.dispersedMaterialId,r)),r.push(t)}let o=[];for(let e=0;e<r.lineageCapacity;e+=1){let n=Pt(t[e],`lineageMaterialIds[${e}]`),s=new Set;for(let t of a.get(n)??[]){if(s.has(t.condensedPhaseId))throw RangeError(`lineage ${e} has colliding ready optical routes on condensed phase ${t.condensedPhaseId}`);s.add(t.condensedPhaseId);let n=(t.condensedPhaseId-1)*r.phaseLaneStride+e,a=n*8;i.set([t.dispersedMaterialId,t.condensedPhaseId,t.opticalStateId,g.ready,0,0,0,0],a),o.push(Object.freeze({lineageIndex:e,particleIndex:n,dispersedMaterialId:t.dispersedMaterialId,vaporPhaseId:t.vaporPhaseId,condensedPhaseId:t.condensedPhaseId,opticalStateId:t.opticalStateId,closureRowIndex:t.rowIndex}))}}let c=Zt({rows:i,particleCount:r.particleCount,phaseCarrierPlan:e,opticalClosureTable:n});return Object.freeze({schema:s,status:c.readyRowCount>0?`dispersed-medium-optics-producer-seed-ready`:`dispersed-medium-optics-producer-seed-all-blocked`,particleCount:c.particleCount,rowCount:c.rowCount,rowCapacity:c.rowCapacity,readyRowCount:c.readyRowCount,blockedRowCount:c.blockedRowCount,readyOpticalStateIds:c.readyOpticalStateIds,readyOpticalStateRouteCount:c.readyOpticalStateIds.length,rowLayout:f,rowStrideFloats:c.rowStrideFloats,rowStrideBytes:c.rowStrideBytes,bufferByteLength:c.bufferByteLength,rows:i,routeDeclarations:Object.freeze(o),declarationAuthority:`static-numeric-material-phase-closure-route-table`,dispersedMassAuthority:`none-seed-zero-only`,saturationMassInference:!1,hostHotLoopReadback:!1})}function Yt({sphParticleState:e,opticalClosureTable:t}={}){let n=e?.phaseCarrierPlan??null,r=It(n,e?.particleCount),i=e?.thermo;if(!(i instanceof Float32Array)||i.length!==r.particleCount*vt||Number(e?.thermoStrideFloats)!==vt)throw TypeError(`dispersed-medium seed derivation requires exact canonical packed particle thermo rows`);let a=new Float32Array(r.lineageCapacity);for(let e=0;e<r.lineageCapacity;e+=1)a[e]=Pt(i[e*vt],`sphParticleState.thermo primary material ${e}`);return Jt({phaseCarrierPlan:n,lineageMaterialIds:a,opticalClosureTable:t})}function Xt({sphParticleState:e,opticalClosureTable:t}={}){let n=e?.phaseCarrierPlan??null,r=Number(e?.particleCount);if(!(Number.isSafeInteger(r)&&r>0&&r<=Math.floor(4294967295/ht)&&n?.schema===mt&&n.status===`phase-lane-capacity-ready`&&Number(n.lineageCapacity)===r&&Number(n.primaryCapacity)===r&&Number(n.phaseLaneCount)===1&&Number(n.phaseLaneStride)===r&&Number(n.companionStart)===r&&Number(n.companionCapacity)===0&&Number(n.particleCapacity)===r&&n.stableLaneAddress===gt&&n.phaseCompanionLanesRequired===!1))throw RangeError(`Prospective dispersed-medium seed derivation requires the exact laws-quiescent single-lane phase-carrier plan`);let i=e?.thermo;if(!(i instanceof Float32Array)||i.length!==r*vt||Number(e?.thermoStrideFloats)!==vt)throw TypeError(`Prospective dispersed-medium seed derivation requires exact single-lane packed particle thermo rows`);let a=new Float32Array(r);for(let e=0;e<r;e+=1)a[e]=Pt(i[e*vt],`sphParticleState.thermo primary material ${e}`);let o=r*ht;if(!Number.isSafeInteger(o))throw RangeError(`Prospective dispersed-medium four-lane particle capacity is not safely addressable`);return Jt({phaseCarrierPlan:Object.freeze({schema:mt,status:`phase-lane-capacity-ready`,lineageCapacity:r,primaryCapacity:r,phaseLaneCount:ht,phaseLaneStride:r,companionStart:r,companionCapacity:o-r,particleCapacity:o,stableLaneAddress:gt,phaseCompanionLanesRequired:!0,reason:`static-schedule-law-activation-requires-four-phase-carrier-lanes`}),lineageMaterialIds:a,opticalClosureTable:t})}function Zt({rows:e,particleCount:t,phaseCarrierPlan:n,opticalClosureTable:r}={}){let i=It(n,t);Ut(r),Vt(e,i.particleCount*8,`dispersed-medium optics seed rows`);let a=0,o=0,s=new Set;for(let t=0;t<i.particleCount;t+=1){let n=t*8,c=e[n+3];if(c===g.blocked){for(let r=0;r<8;r+=1)if(r!==3&&e[n+r]!==0)throw RangeError(`blocked dispersed-medium seed row ${t} must be canonical zero`);o+=1;continue}if(c!==g.ready)throw RangeError(`dispersed-medium seed row ${t} has invalid status`);let l=Nt(e[n],`dispersed-medium seed row ${t} material id`),u=Nt(e[n+1],`dispersed-medium seed row ${t} phase id`),d=Nt(e[n+2],`dispersed-medium seed row ${t} optical state id`),f=Gt(r,{dispersedMaterialId:l,dispersedPhaseId:u,opticalStateId:d});if(!f)throw RangeError(`dispersed-medium seed row ${t} has no exact ready closure route`);if(Math.floor(t/i.phaseLaneStride)+1!==f.condensedPhaseId)throw RangeError(`dispersed-medium seed row ${t} is not on its condensed carrier lane`);let p=Kt(e[n+4],`dispersed-medium seed row ${t} mass`),m=Kt(e[n+5],`dispersed-medium seed row ${t} scattering`);Kt(e[n+6],`dispersed-medium seed row ${t} absorption`);let h=qt(e[n+7],`dispersed-medium seed row ${t} asymmetry`);if(Math.abs(h)>m)throw RangeError(`dispersed-medium seed row ${t} asymmetry exceeds scattering`);if(p===0&&(m!==0||e[n+6]!==0||h!==0))throw RangeError(`zero-mass dispersed-medium seed row ${t} must have zero optical moments`);a+=1,s.add(d)}return Object.freeze({particleCount:i.particleCount,rowCount:i.particleCount,rowCapacity:i.particleCount,readyRowCount:a,blockedRowCount:o,readyOpticalStateIds:Object.freeze([...s].sort((e,t)=>e-t)),rowStrideFloats:8,rowStrideBytes:l,bufferByteLength:e.byteLength})}function Qt(e,t){return Array.isArray(e)&&Array.isArray(t)&&e.length===t.length&&e.every((e,n)=>e===t[n])}function $t({packed:e=null,rows:t=e?.rows??null,particleCount:n,phaseCarrierPlan:r,opticalClosureTable:i,source:a,dynamicRouteIdentity:o=!1}){if(e!=null&&e.schema!==`peercompute.ulg.sph-dispersed-medium-optics.v0`)throw TypeError(`Dispersed-medium optics adoptionDeclaration must be a packed optics declaration`);let c=t instanceof Float32Array?t.slice():t,l=Zt({rows:c,particleCount:n,phaseCarrierPlan:r,opticalClosureTable:i}),u=Wt(i),d=o?ft.dynamicRouteCatalog:ft.staticRows;if(e!=null){let t=e.declarationMode===ft.dynamicRouteCatalog,n=t?!!(e.initialReadyRowCount===l.readyRowCount&&e.initialBlockedRowCount===l.blockedRowCount&&Qt(e.initialReadyOpticalStateIds,l.readyOpticalStateIds)):!!(e.readyRowCount===l.readyRowCount&&e.blockedRowCount===l.blockedRowCount&&e.readyOpticalStateRouteCount===l.readyOpticalStateIds.length&&Qt(e.readyOpticalStateIds,l.readyOpticalStateIds)),r=!t||!!(e.routeCatalogRowCount===u.routeCatalogRowCount&&e.routeCatalogSignature===u.routeCatalogSignature&&e.eligibleOpticalStateRouteCount===u.eligibleOpticalStateRouteCount&&Qt(e.eligibleOpticalStateIds,u.eligibleOpticalStateIds));if(!(e.particleCount===l.particleCount&&e.rowCount===l.rowCount&&e.rowCapacity===l.rowCapacity&&n&&r&&Qt(e.rowLayout,f)&&e.rowStrideFloats===l.rowStrideFloats&&e.rowStrideBytes===l.rowStrideBytes&&e.bufferByteLength===l.bufferByteLength))throw RangeError(`Dispersed-medium optics adoptionDeclaration metadata does not exactly match its rows`)}return Object.freeze({schema:s,status:o?`dispersed-medium-optics-producer-dynamic-route-catalog-ready`:l.readyRowCount>0?`dispersed-medium-optics-producer-adoption-declaration-ready`:`dispersed-medium-optics-producer-adoption-declaration-all-blocked`,declarationMode:d,particleCount:l.particleCount,rowCount:l.rowCount,rowCapacity:l.rowCapacity,readyRowCount:o?null:l.readyRowCount,blockedRowCount:o?null:l.blockedRowCount,readyOpticalStateIds:Object.freeze(o?[...u.eligibleOpticalStateIds]:[...l.readyOpticalStateIds]),readyOpticalStateRouteCount:o?u.eligibleOpticalStateRouteCount:l.readyOpticalStateIds.length,initialReadyRowCount:l.readyRowCount,initialBlockedRowCount:l.blockedRowCount,initialReadyOpticalStateIds:Object.freeze([...l.readyOpticalStateIds]),...u,rowLayout:f,rowStrideFloats:l.rowStrideFloats,rowStrideBytes:l.rowStrideBytes,bufferByteLength:l.bufferByteLength,rows:c,declarationAuthority:o?`producer-private-static-eligible-route-catalog-with-gpu-resolved-active-prefixes`:`producer-private-defensive-copy-of-static-numeric-route-declaration`,activeRouteCountAuthority:o?`gpu-resident-unobserved-no-host-readback`:`exact-static-row-prefix-counts`,dispersedMassAuthority:`gpu-produced-moment-lanes-not-host-declaration`,source:a,hostHotLoopReadback:!1})}function en(e,t){if(!(e?.rows instanceof Float32Array)||!(t instanceof Float32Array)||e.rows.length!==t.length)return!1;let n=new Uint32Array(e.rows.buffer,e.rows.byteOffset,e.rows.length),r=new Uint32Array(t.buffer,t.byteOffset,t.length);for(let e=0;e<n.length;e+=1)if(n[e]!==r[e])return!1;return!0}function tn(e){return en(e.adoptionDeclaration,e.adoptionDeclarationRowsSnapshot)}function nn(e,t,n){let r=e.adoptionDeclaration,i=t?.authority,a=r.declarationMode!==ft.dynamicRouteCatalog||!!(t?.declarationMode===r.declarationMode&&i?.declarationMode===r.declarationMode&&t?.initialReadyRowCount===r.initialReadyRowCount&&t?.initialBlockedRowCount===r.initialBlockedRowCount&&Qt(t?.initialReadyOpticalStateIds,r.initialReadyOpticalStateIds)&&Qt(i?.initialReadyOpticalStateIds,r.initialReadyOpticalStateIds)&&t?.eligibleOpticalStateRouteCount===r.eligibleOpticalStateRouteCount&&i?.eligibleOpticalStateRouteCount===r.eligibleOpticalStateRouteCount&&Qt(t?.eligibleOpticalStateIds,r.eligibleOpticalStateIds)&&Qt(i?.eligibleOpticalStateIds,r.eligibleOpticalStateIds)&&t?.routeCatalogRowCount===r.routeCatalogRowCount&&i?.routeCatalogRowCount===r.routeCatalogRowCount&&t?.routeCatalogSignature===r.routeCatalogSignature&&i?.routeCatalogSignature===r.routeCatalogSignature&&t?.activeRouteCountAuthority===r.activeRouteCountAuthority&&i?.activeRouteCountAuthority===r.activeRouteCountAuthority);return!!(t&&typeof t==`object`&&t.schema===`peercompute.ulg.sph-dispersed-medium-optics-buffer-set.v0`&&t.status===`webgpu-uploaded`&&t.sourceSchema===`peercompute.ulg.sph-dispersed-medium-optics.v0`&&t.buffer===e.outputBuffer&&F(t.buffer)===e.device&&i&&typeof i==`object`&&Object.isFrozen(i)&&i.schema===`peercompute.ulg.sph-dispersed-medium-optics-authority.v0`&&i.status===`sph-dispersed-medium-optics-authority-ready`&&a&&t.ownsBuffer===!0&&t.destroyed!==!0&&t.particleCount===r.particleCount&&t.rowCount===r.rowCount&&t.rowCapacity===r.rowCapacity&&t.readyRowCount===r.readyRowCount&&t.blockedRowCount===r.blockedRowCount&&Qt(t.readyOpticalStateIds,r.readyOpticalStateIds)&&t.readyOpticalStateRouteCount===r.readyOpticalStateRouteCount&&t.readyOpticalStateIds===i.readyOpticalStateIds&&Object.isFrozen(i.readyOpticalStateIds)&&i.particleCount===r.particleCount&&i.rowCount===r.rowCount&&i.rowCapacity===r.rowCapacity&&i.readyRowCount===r.readyRowCount&&i.blockedRowCount===r.blockedRowCount&&Qt(i.readyOpticalStateIds,r.readyOpticalStateIds)&&i.readyOpticalStateRouteCount===r.readyOpticalStateRouteCount&&i.rowStrideFloats===r.rowStrideFloats&&i.rowStrideBytes===r.rowStrideBytes&&i.bufferByteLength===r.bufferByteLength&&t.rowStrideFloats===r.rowStrideFloats&&t.rowStrideBytes===r.rowStrideBytes&&t.bufferByteLength===r.bufferByteLength&&v(e.device,i,{upload:t,buffer:e.outputBuffer,particleCount:r.particleCount,rowCount:r.rowCount,rowStrideFloats:r.rowStrideFloats,bufferByteLength:r.bufferByteLength,particleLineage:e.postTransferParticleSourceFamily,producerAdoptionDeclaration:n,requireParticleLineage:!0}))}function rn(e){return Object.freeze({...e,readyOpticalStateIds:Object.freeze([...e.readyOpticalStateIds]),initialReadyOpticalStateIds:Object.freeze([...e.initialReadyOpticalStateIds]),eligibleOpticalStateIds:Object.freeze([...e.eligibleOpticalStateIds]),rows:e.rows.slice()})}function Q(e,t){try{e.result.adoptionStatus=t}catch{}}function an(e){let t=Dt.get(e);if(!t||t.result!==e)throw X(`Dispersed-medium optics adoption requires an exact producer result`);return t}function on(e){let t=an(e);if(t.encodeState!==`encoded`)throw X(`Dispersed-medium optics producer adoption requires one successfully encoded stage`);if(t.state!==`claim-unissued`||t.claim||F(t.outputBuffer)!==t.device||!tn(t))throw X(`Dispersed-medium optics producer adoption claim is no longer issuable`);let n=Object.freeze({schema:ct,status:`dispersed-medium-optics-producer-adoption-claim-issued`,particleCount:t.adoptionDeclaration.particleCount,rowCount:t.adoptionDeclaration.rowCount,bufferByteLength:t.adoptionDeclaration.bufferByteLength});return t.claim=n,t.state=`claim-issued`,Ot.set(n,t),Q(t,`claim-issued`),n}function sn(e,t,n,{registrationMayHaveOccurred:r=!1}={}){if(typeof t!=`function`)return e.state=r?`adoption-rollback-failed-quarantined`:`adoption-failed-no-registration`,Q(e,e.state),null;try{if(t()!==!0)throw TypeError(`Dispersed-medium optics adoption rollback did not confirm revocation`);return e.state=`adoption-failed-rolled-back`,Q(e,`adoption-failed-rolled-back`),null}catch(t){if(e.state=`adoption-rollback-failed-quarantined`,e.rollbackError=t,Q(e,`adoption-rollback-failed-quarantined`),n&&typeof n==`object`)try{Object.defineProperty(n,"adoptionRollbackError",{configurable:!0,enumerable:!1,value:t})}catch{}return t}}function cn(e,t={}){let n=Ot.get(e);if(!n||n.claim!==e)throw X(`Dispersed-medium optics adoption requires the exact issued claim`);if(n.state!==`claim-issued`)throw X(`Dispersed-medium optics producer adoption claim is no longer consumable`);n.state=`adoption-preflight`,Q(n,`adoption-preflight`);let r,i,a,o;try{if({device:r,outputBuffer:i,particleSourceFamily:a,adopt:o}=t??{},r!==n.device||F(i)!==r)throw X(`Dispersed-medium optics adoption requires the exact producing device`);if(i!==n.outputBuffer)throw X(`Dispersed-medium optics adoption requires the exact produced buffer`);if(!Bt(n,a))throw X(`Dispersed-medium optics adoption requires the exact post-transfer particle source family`);if(typeof o!=`function`)throw TypeError(`Dispersed-medium optics adoption requires one transactional adopt callback`);if(!tn(n))throw n.state=`adoption-declaration-invalidated`,Q(n,`adoption-declaration-invalidated`),X(`Dispersed-medium optics adoption declaration was invalidated`)}catch(e){throw n.state===`adoption-preflight`&&(n.state=`claim-issued`,Q(n,`claim-issued`)),e}n.state=`adoption-in-progress`,Q(n,`adoption-in-progress`);let s=null,c=null,l=!1,u=rn(n.adoptionDeclaration),d=u.rows.slice();try{let e=o(Object.freeze({schema:ut,status:`dispersed-medium-optics-producer-adoption-callback-ready`,device:n.device,outputBuffer:n.outputBuffer,particleSourceFamily:n.postTransferParticleSourceFamily,adoptionDeclaration:u,registerRollback:e=>{if(typeof e!=`function`)throw TypeError(`Dispersed-medium optics adoption rollback must be a function`);if(s&&s!==e)throw TypeError(`Dispersed-medium optics adoption registered more than one rollback`);return s=e,!0}}));if(l=!0,!e||typeof e!=`object`)throw TypeError(`Dispersed-medium optics adoption callback must return a transaction result`);let{adoptedOutput:t,rollback:r}=e;if(c=r,typeof c!=`function`)throw TypeError(`Dispersed-medium optics adoption callback must return its rollback`);if(s&&s!==c)throw TypeError(`Dispersed-medium optics adoption callback returned a different rollback`);if(s??=c,!tn(n)||!en(u,d))throw X(`Dispersed-medium optics adoption mutated its immutable declaration`);if(!nn(n,t,u))throw X(`Dispersed-medium optics adoption did not return the exact live child`);if(!tn(n)||!en(u,d))throw X(`Dispersed-medium optics adoption mutated its immutable declaration`);let i=Object.freeze({schema:lt,status:`dispersed-medium-optics-producer-adoption-recorded`,particleCount:n.adoptionDeclaration.particleCount,rowCount:n.adoptionDeclaration.rowCount,bufferByteLength:n.adoptionDeclaration.bufferByteLength}),a=Object.freeze({schema:ut,status:`dispersed-medium-optics-producer-adoption-complete`,adoptedOutput:t,adoptionReceipt:i,outputBuffer:n.outputBuffer});return n.adoptedOutput=t,n.adoptionReceipt=i,n.publishedAdoptionDeclaration=u,n.publishedAdoptionDeclarationRowsSnapshot=d,n.rollback=s,n.state=`adopted-pending-transfer`,kt.set(i,n),Q(n,`adopted-pending-transfer`),n.transferOutputBufferOwnership(n.outputBuffer,i),a}catch(e){throw n.adoptionReceipt&&=(kt.delete(n.adoptionReceipt),null),n.adoptedOutput=null,n.rollback=null,n.publishedAdoptionDeclaration=null,n.publishedAdoptionDeclarationRowsSnapshot=null,sn(n,s??(typeof c==`function`?c:null),e,{registrationMayHaveOccurred:l}),e}}function ln(e,t,{device:n=null,particleSourceFamily:r=null}={}){let i=Dt.get(e);try{return!!(i&&i.result===e&&i.state===`ownership-transferred`&&i.encodeState===`encoded`&&i.device===n&&i.adoptedOutput===t&&i.rollback==null&&i.claim&&Ot.get(i.claim)===i&&i.adoptionReceipt&&kt.get(i.adoptionReceipt)===i&&i.publishedAdoptionDeclaration&&tn(i)&&en(i.publishedAdoptionDeclaration,i.publishedAdoptionDeclarationRowsSnapshot)&&Bt(i,r)&&nn(i,t,i.publishedAdoptionDeclaration))}catch{return!1}}function un(e,t,{topologyEpochTransitionReceipt:n=null,targetParticleSourceFamily:r=null}={}){let i=Dt.get(e)??null;if(!i||i.result!==e||i.state!==`ownership-transferred`||i.adoptedOutput!==t||i.outputBuffer!==t?.buffer||i.topologyRebaseInProgress===!0)throw X(`Dispersed-medium producer topology rebase requires one exact adopted output`);i.topologyRebaseInProgress=!0;let a=i.postTransferParticleSourceFamily,o=null,s=null;try{let e=n,c=e?.targetTopologyEpoch;if(!Object.isFrozen(e)||e.schema!==`peercompute.ulg.sph-particle-dispersed-medium-optics-topology-epoch-transition.v0`||e.status!==`sph-particle-dispersed-medium-optics-topology-epoch-advanced`||e.particleCount!==a.particleCount||e.identityRevision!==a.identityRevision||e.sourceTopologyEpoch!==a.topologyEpoch||!Number.isSafeInteger(c)||c!==a.topologyEpoch+1)throw X(`Dispersed-medium producer topology rebase requires the exact parent transition receipt`);let l=r??{...a,topologyEpoch:c};if(o=zt(i.device,a.particleCount,l,l?.stateBuffer,l?.thermoBuffer),o.topologyEpoch!==c||o.particleCount!==a.particleCount||o.identityRevision!==a.identityRevision||o.identityBuffer!==a.identityBuffer||o.stateBuffer!==a.stateBuffer||o.thermoBuffer!==a.thermoBuffer||!S(e.childTransitionWitness,{upload:t,sourceFamily:a,targetFamily:o}))throw X(`Dispersed-medium producer topology rebase rejected the child transition witness`);s=Number(i.topologyRebaseGeneration)||0;let u=s+1;if(i.postTransferParticleSourceFamily=o,i.topologyRebaseGeneration=u,!nn(i,t,i.publishedAdoptionDeclaration))throw i.postTransferParticleSourceFamily=a,i.topologyRebaseGeneration=s,X(`Dispersed-medium producer topology rebase did not authenticate the rebased child`);let d=!0,f=Object.freeze({schema:dt,status:`sph-dispersed-medium-optics-producer-topology-rebased`,particleCount:a.particleCount,identityRevision:a.identityRevision,sourceTopologyEpoch:a.topologyEpoch,targetTopologyEpoch:c,rollback(){return d?i.postTransferParticleSourceFamily!==o||i.topologyRebaseGeneration!==u||!S(e.childTransitionWitness,{upload:t,sourceFamily:a,targetFamily:o})?!1:(i.postTransferParticleSourceFamily=a,i.topologyRebaseGeneration=u+1,d=!1,!0):!0}});return At.set(f,{record:i,adoptedOutput:t,sourceFamily:a,targetFamily:o,transition:e}),f}finally{i.topologyRebaseInProgress=!1}}var dn=`
struct ProducerParams {
  particle_count: u32,
  lineage_capacity: u32,
  phase_lane_count: u32,
  phase_lane_stride: u32,
  state_stride_floats: u32,
  thermo_stride_floats: u32,
  optics_stride_floats: u32,
  closure_stride_floats: u32,
  closure_row_count: u32,
  closure_version: u32,
  producer_version: u32,
  evidence_version: u32,
  phase_fraction_tolerance: f32,
  mass_epsilon_kg: f32,
  exclusion_lineage_count: u32,
  refresh_route_identity: u32,
};

struct ClosureRoute {
  header: vec4<u32>,
  identity: vec4<f32>,
};

struct ComponentMass {
  valid: u32,
  mass_kg: f32,
};

@group(0) @binding(0) var<storage, read> pre_reaction_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> pre_reaction_thermo: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> post_reaction_state: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> post_reaction_thermo: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> prior_optics: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> closure_rows: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> captured_optics: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> evidence: array<atomic<u32>>;
@group(0) @binding(8) var<uniform> params: ProducerParams;

const READY_STATUS: f32 = ${g.ready}.0;
const BLOCKED_STATUS: f32 = ${g.blocked}.0;
const CLOSURE_READY_STATUS: f32 = ${m.ready}.0;
const ERROR_LAYOUT: u32 = 1u;
const ERROR_ROUTE: u32 = 2u;
const ERROR_NONFINITE: u32 = 4u;

fn finite_f32(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823e38;
}

fn state0(
  rows: ptr<storage, array<vec4<f32>>, read>,
  index: u32
) -> vec4<f32> {
  return (*rows)[index * 2u];
}

fn thermo0(
  rows: ptr<storage, array<vec4<f32>>, read>,
  index: u32
) -> vec4<f32> {
  return (*rows)[index * 3u];
}

fn thermo1(
  rows: ptr<storage, array<vec4<f32>>, read>,
  index: u32
) -> vec4<f32> {
  return (*rows)[index * 3u + 1u];
}

fn missing_route() -> ClosureRoute {
  return ClosureRoute(vec4<u32>(0u), vec4<f32>(0.0));
}

fn decoded_route(row_index: u32) -> ClosureRoute {
  let base = row_index * 3u;
  let row0 = closure_rows[base];
  let row1 = closure_rows[base + 1u];
  return ClosureRoute(
    vec4<u32>(
      1u,
      u32(round(row0.y)),
      u32(round(row0.z)),
      u32(round(row1.x))
    ),
    vec4<f32>(row0.x, row0.z, row0.w, READY_STATUS)
  );
}

fn find_route(prefix: vec4<f32>) -> ClosureRoute {
  for (var row_index = 0u;
    row_index < params.closure_row_count;
    row_index += 1u) {
    let base = row_index * 3u;
    let row0 = closure_rows[base];
    let row1 = closure_rows[base + 1u];
    if (
      row1.y == CLOSURE_READY_STATUS
      && row0.x == prefix.x
      && row0.z == prefix.y
      && row0.w == prefix.z
    ) {
      return decoded_route(row_index);
    }
  }
  return missing_route();
}

fn component_mass(
  state_rows: ptr<storage, array<vec4<f32>>, read>,
  thermo_rows: ptr<storage, array<vec4<f32>>, read>,
  lineage_index: u32,
  material_id: f32,
  phase_id: u32
) -> ComponentMass {
  var total_mass_kg = 0.0;
  for (var phase_lane = 1u;
    phase_lane <= params.phase_lane_count;
    phase_lane += 1u) {
    let particle_index =
      (phase_lane - 1u) * params.phase_lane_stride + lineage_index;
    let mass_kg = state0(state_rows, particle_index).w;
    if (!finite_f32(mass_kg) || mass_kg < 0.0) {
      return ComponentMass(0u, 0.0);
    }
    if (!(mass_kg > params.mass_epsilon_kg)) { continue; }
    if (thermo0(thermo_rows, particle_index).x != material_id) { continue; }
    let fraction = thermo1(thermo_rows, particle_index)[phase_id - 1u];
    if (
      !finite_f32(fraction)
      || fraction < -params.phase_fraction_tolerance
      || fraction > 1.0 + params.phase_fraction_tolerance
    ) {
      return ComponentMass(0u, 0.0);
    }
    if (params.exclusion_lineage_count != 0u && phase_lane == 3u && phase_id == 2u) {
      let selected = atomicLoad(&evidence[16u + lineage_index]);
      if (selected > 1u) { return ComponentMass(0u, 0.0); }
      let donor_material = thermo0(&post_reaction_thermo,
        2u * params.phase_lane_stride + lineage_index).x;
      if (selected == 1u && donor_material == material_id) { continue; }
    }
    total_mass_kg += mass_kg * clamp(fraction, 0.0, 1.0);
  }
  return ComponentMass(1u, total_mass_kg);
}

@compute @workgroup_size(64)
fn capture_reaction_births(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let particle_index = global_id.x;
  if (particle_index >= params.particle_count) { return; }
  let optics_base = particle_index * 2u;
  captured_optics[optics_base] =
    vec4<f32>(0.0, 0.0, 0.0, BLOCKED_STATUS);
  captured_optics[optics_base + 1u] = vec4<f32>(0.0);
  if (
    params.phase_lane_count != 4u
    || params.phase_lane_stride != params.lineage_capacity
    || params.particle_count
      != params.lineage_capacity * params.phase_lane_count
    || params.state_stride_floats != ${_t}u
    || params.thermo_stride_floats != ${vt}u
    || params.optics_stride_floats
      != 8u
    || params.closure_stride_floats
      != 12u
    || arrayLength(&pre_reaction_state) != params.particle_count * 2u
    || arrayLength(&pre_reaction_thermo) != params.particle_count * 3u
    || arrayLength(&post_reaction_state) != params.particle_count * 2u
    || arrayLength(&post_reaction_thermo) != params.particle_count * 3u
    || arrayLength(&prior_optics) != params.particle_count * 2u
    || arrayLength(&closure_rows) != params.closure_row_count * 3u
    || arrayLength(&captured_optics) != params.particle_count * 2u
    || (params.exclusion_lineage_count != 0u
      && params.exclusion_lineage_count != params.lineage_capacity)
    || arrayLength(&evidence) != 16u + params.exclusion_lineage_count
    || params.refresh_route_identity > 1u
  ) {
    atomicOr(&evidence[2u], ERROR_LAYOUT);
    return;
  }
  let phase_lane = particle_index / params.phase_lane_stride + 1u;
  let lineage_index = particle_index % params.phase_lane_stride;
  var selected_route = missing_route();
  var selected_count = 0u;
  var candidate_input_invalid = false;
  for (var row_index = 0u;
    row_index < params.closure_row_count;
    row_index += 1u) {
    let base = row_index * 3u;
    let row0 = closure_rows[base];
    let row1 = closure_rows[base + 1u];
    if (
      row1.y != CLOSURE_READY_STATUS
      || u32(round(row0.z)) != phase_lane
    ) { continue; }
    let component = component_mass(
      &post_reaction_state,
      &post_reaction_thermo,
      lineage_index,
      row0.x,
      u32(round(row0.z))
    );
    if (component.valid == 0u) {
      candidate_input_invalid = true;
      continue;
    }
    if (component.mass_kg > params.mass_epsilon_kg) {
      selected_route = decoded_route(row_index);
      selected_count += 1u;
    }
  }
  if (selected_count > 1u) {
    atomicOr(&evidence[2u], ERROR_ROUTE);
    atomicAdd(&evidence[8u], 1u);
    atomicAdd(&evidence[11u], 1u);
    return;
  }
  let prior_prefix = prior_optics[optics_base];
  if (selected_count == 0u && prior_prefix.w == READY_STATUS) {
    let prior_route = find_route(prior_prefix);
    if (
      prior_route.header.x != 0u
      && prior_route.header.z == phase_lane
    ) {
      // A split reserve may now contain another species. Keep a dormant
      // declaration only while its vapor still occupies this lineage; its old
      // zero-mass route is not authority for the replacement material.
      let vapor = component_mass(&post_reaction_state, &post_reaction_thermo,
        lineage_index, prior_prefix.x, prior_route.header.y);
      if (params.refresh_route_identity == 0u
          || (vapor.valid != 0u && vapor.mass_kg > params.mass_epsilon_kg)) {
        selected_route = prior_route;
        selected_count = 1u;
      }
    }
  }
  if (selected_count == 0u) {
    if (candidate_input_invalid) {
      atomicOr(&evidence[2u], ERROR_NONFINITE);
      atomicAdd(&evidence[8u], 1u);
    }
    atomicAdd(&evidence[7u], 1u);
    return;
  }
  let pre_component = component_mass(
    &pre_reaction_state,
    &pre_reaction_thermo,
    lineage_index,
    selected_route.identity.x,
    selected_route.header.z
  );
  let post_component = component_mass(
    &post_reaction_state,
    &post_reaction_thermo,
    lineage_index,
    selected_route.identity.x,
    selected_route.header.z
  );
  let prior_identity_matches =
    all(prior_prefix == selected_route.identity);
  let raw_prior_mass_kg = prior_optics[optics_base + 1u].x;
  let prior_mass_valid =
    finite_f32(raw_prior_mass_kg) && raw_prior_mass_kg >= 0.0;
  let prior_mass_kg = select(
    0.0,
    raw_prior_mass_kg,
    prior_identity_matches && prior_mass_valid
  );
  var reaction_born_mass_kg = 0.0;
  if (pre_component.valid != 0u && post_component.valid != 0u) {
    reaction_born_mass_kg = max(
      0.0,
      post_component.mass_kg - pre_component.mass_kg
    );
  } else {
    atomicOr(&evidence[2u], ERROR_NONFINITE);
    atomicAdd(&evidence[8u], 1u);
  }
  if (prior_identity_matches && !prior_mass_valid) {
    atomicOr(&evidence[2u], ERROR_NONFINITE);
    atomicAdd(&evidence[8u], 1u);
  }
  captured_optics[optics_base] = selected_route.identity;
  captured_optics[optics_base + 1u] = vec4<f32>(
    prior_mass_kg + reaction_born_mass_kg,
    0.0,
    0.0,
    0.0
  );
  if (!prior_identity_matches) {
    atomicAdd(&evidence[10u], 1u);
  }
  if (reaction_born_mass_kg > 0.0) {
    atomicAdd(&evidence[9u], 1u);
  }
  atomicAdd(&evidence[12u], 1u);
}
`,fn=`
struct ProducerParams {
  particle_count: u32,
  lineage_capacity: u32,
  phase_lane_count: u32,
  phase_lane_stride: u32,
  state_stride_floats: u32,
  thermo_stride_floats: u32,
  optics_stride_floats: u32,
  closure_stride_floats: u32,
  closure_row_count: u32,
  closure_version: u32,
  producer_version: u32,
  evidence_version: u32,
  phase_fraction_tolerance: f32,
  mass_epsilon_kg: f32,
  reserved0: u32,
  refresh_route_identity: u32,
};

struct ClosureRoute {
  header: vec4<u32>,
  optics0: vec4<f32>,
  optics1: vec4<f32>,
};

struct TransferContribution {
  valid: u32,
  mass_kg: f32,
};

@group(0) @binding(0) var<storage, read> pre_transfer_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> pre_transfer_thermo: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> post_transfer_state: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> post_transfer_thermo: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> prior_optics: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> closure_rows: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> out_optics: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> evidence: array<atomic<u32>>;
@group(0) @binding(8) var<uniform> params: ProducerParams;

const EVIDENCE_MAGIC: u32 = ${St}u;
const EVIDENCE_VERSION: u32 = ${Ct}u;
const PRODUCER_VERSION: u32 = 0u;
const CLOSURE_VERSION: u32 = 1u;
const READY_STATUS: f32 = ${g.ready}.0;
const BLOCKED_STATUS: f32 = ${g.blocked}.0;
const CLOSURE_READY_STATUS: f32 = ${m.ready}.0;
const COMPACT_MORPHOLOGY: u32 = ${u.singleCompactCondensateCarrierLowerBound}u;
const MONODISPERSE_MORPHOLOGY: u32 = ${u.monodisperseRadius}u;
const COMPACT_COMPLEX_INDEX_MORPHOLOGY: u32 = ${u.singleCompactSphereComplexIndex}u;
const PI: f32 = 3.141592653589793;
const SPHERE_RAYLEIGH_MAX_X: f32 = ${k.rayleighMaxSizeParameter};
const SPHERE_RAYLEIGH_MAX_INTERNAL_X: f32 = ${k.rayleighMaxInternalSizeParameter};
const SPHERE_RAYLEIGH_MAX_CONTRAST_SQUARED: f32 = ${k.rayleighMaxContrastMagnitudeSquared};
const SPHERE_EXACT_MIE_MAX_X: f32 = ${k.exactMieMaxSizeParameter};
const SPHERE_EXACT_MIE_MAX_TERMS: u32 = ${k.exactMieMaxTerms}u;
const SPHERE_EXACT_MIE_MIN_INTERNAL_X_SQUARED: f32 = ${k.exactMieMinInternalSizeParameter**2};
const SPHERE_EXACT_MIE_ENERGY_RELATIVE_TOLERANCE: f32 = ${k.exactMieEnergyRelativeTolerance};
const SPHERE_GEOMETRIC_OPTICS_MIN_X: f32 = ${k.geometricOpticsMinSizeParameter};
const SPHERE_GEOMETRIC_OPTICS_MIN_CENTRAL_PHASE_DELAY: f32 = ${k.geometricOpticsMinCentralPhaseDelay};
const ERROR_LAYOUT: u32 = 1u;
const ERROR_ROUTE: u32 = 2u;
const ERROR_NONFINITE: u32 = 4u;
const ERROR_PHASE: u32 = 8u;

fn finite_f32(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823e38;
}

fn state0(rows: ptr<storage, array<vec4<f32>>, read>, index: u32) -> vec4<f32> {
  return (*rows)[index * 2u];
}

fn thermo0(rows: ptr<storage, array<vec4<f32>>, read>, index: u32) -> vec4<f32> {
  return (*rows)[index * 3u];
}

fn thermo1(rows: ptr<storage, array<vec4<f32>>, read>, index: u32) -> vec4<f32> {
  return (*rows)[index * 3u + 1u];
}

fn phase_lane_index(lineage_index: u32, phase_id: u32) -> u32 {
  return (phase_id - 1u) * params.phase_lane_stride + lineage_index;
}

fn missing_route() -> ClosureRoute {
  return ClosureRoute(vec4<u32>(0u), vec4<f32>(0.0), vec4<f32>(0.0));
}

fn find_route(prefix: vec4<f32>) -> ClosureRoute {
  for (var row_index = 0u; row_index < params.closure_row_count; row_index += 1u) {
    let base = row_index * 3u;
    let row0 = closure_rows[base];
    let row1 = closure_rows[base + 1u];
    let row2 = closure_rows[base + 2u];
    if (
      row0.x == prefix.x
      && row0.z == prefix.y
      && row0.w == prefix.z
      && row1.y == CLOSURE_READY_STATUS
    ) {
      return ClosureRoute(
        vec4<u32>(1u, u32(round(row0.y)), u32(round(row0.z)), u32(round(row1.x))),
        vec4<f32>(row1.z, row1.w, row2.x, row2.y),
        vec4<f32>(row2.z, row2.w, 0.0, 0.0)
      );
    }
  }
  return missing_route();
}

fn transfer_contribution(
  particle_index: u32,
  material_id: f32,
  target_phase_id: u32
) -> TransferContribution {
  let mass_kg = state0(&pre_transfer_state, particle_index).w;
  if (!finite_f32(mass_kg) || mass_kg < 0.0) {
    return TransferContribution(0u, 0.0);
  }
  if (!(mass_kg > params.mass_epsilon_kg)) {
    return TransferContribution(1u, 0.0);
  }
  let material = thermo0(&pre_transfer_thermo, particle_index).x;
  if (material != material_id || target_phase_id < 1u || target_phase_id > 4u) {
    return TransferContribution(0u, 0.0);
  }
  let fraction = thermo1(&pre_transfer_thermo, particle_index)[target_phase_id - 1u];
  if (
    !finite_f32(fraction)
    || fraction < -params.phase_fraction_tolerance
    || fraction > 1.0 + params.phase_fraction_tolerance
  ) {
    return TransferContribution(0u, 0.0);
  }
  return TransferContribution(1u, mass_kg * clamp(fraction, 0.0, 1.0));
}

fn retained_transfer_contribution(
  particle_index: u32,
  material_id: f32,
  target_phase_id: u32
) -> TransferContribution {
  let mass_kg = state0(&post_transfer_state, particle_index).w;
  if (!finite_f32(mass_kg) || mass_kg < 0.0) {
    return TransferContribution(0u, 0.0);
  }
  if (!(mass_kg > params.mass_epsilon_kg)) {
    return TransferContribution(1u, 0.0);
  }
  let material = thermo0(&post_transfer_thermo, particle_index).x;
  if (material != material_id || target_phase_id < 1u || target_phase_id > 4u) {
    return TransferContribution(0u, 0.0);
  }
  let fraction = thermo1(&post_transfer_thermo, particle_index)[target_phase_id - 1u];
  if (
    !finite_f32(fraction)
    || fraction < -params.phase_fraction_tolerance
    || fraction > 1.0 + params.phase_fraction_tolerance
  ) {
    return TransferContribution(0u, 0.0);
  }
  return TransferContribution(1u, mass_kg * clamp(fraction, 0.0, 1.0));
}

fn condensed_mass(
  particle_index: u32,
  material_id: f32,
  condensed_phase_id: u32
) -> TransferContribution {
  let mass_kg = state0(&post_transfer_state, particle_index).w;
  if (!finite_f32(mass_kg) || mass_kg < 0.0) {
    return TransferContribution(0u, 0.0);
  }
  if (!(mass_kg > params.mass_epsilon_kg)) {
    return TransferContribution(1u, 0.0);
  }
  let state = thermo0(&post_transfer_thermo, particle_index);
  if (state.x != material_id || state.y != f32(condensed_phase_id)) {
    return TransferContribution(0u, 0.0);
  }
  return TransferContribution(1u, mass_kg);
}

struct SphereEfficiencies {
  q_scattering: f32,
  q_absorption: f32,
  asymmetry: f32,
  valid: u32,
};

fn sphere_complex_add(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
  return a + b;
}

fn sphere_complex_sub(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
  return a - b;
}

fn sphere_complex_mul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
  return vec2<f32>(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}

fn sphere_complex_div(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
  let denominator = max(dot(b, b), 1e-30);
  return vec2<f32>(
    (a.x * b.x + a.y * b.y) / denominator,
    (a.y * b.x - a.x * b.y) / denominator
  );
}

fn sphere_complex_abs_squared(value: vec2<f32>) -> f32 {
  return dot(value, value);
}

fn sphere_complex_real_product_conjugate(
  left: vec2<f32>,
  right: vec2<f32>
) -> f32 {
  return dot(left, right);
}

fn sphere_rayleigh_efficiencies(
  size_parameter: f32,
  relative_index: vec2<f32>
) -> SphereEfficiencies {
  let index_squared = sphere_complex_mul(relative_index, relative_index);
  let contrast = sphere_complex_div(
    sphere_complex_sub(index_squared, vec2<f32>(1.0, 0.0)),
    sphere_complex_add(index_squared, vec2<f32>(2.0, 0.0))
  );
  let q_scattering = (8.0 / 3.0)
    * pow(size_parameter, 4.0)
    * sphere_complex_abs_squared(contrast);
  let q_absorption = max(0.0, 4.0 * size_parameter * contrast.y);
  let valid = select(
    0u,
    1u,
    finite_f32(q_scattering) && finite_f32(q_absorption)
  );
  return SphereEfficiencies(q_scattering, q_absorption, 0.0, valid);
}

fn sphere_rayleigh_domain_matches(
  size_parameter: f32,
  relative_index: vec2<f32>
) -> bool {
  if (
    size_parameter > SPHERE_RAYLEIGH_MAX_X
    || length(relative_index) * size_parameter
      > SPHERE_RAYLEIGH_MAX_INTERNAL_X
  ) {
    return false;
  }
  let index_squared = sphere_complex_mul(relative_index, relative_index);
  let contrast_denominator = sphere_complex_add(
    index_squared,
    vec2<f32>(2.0, 0.0)
  );
  let denominator_magnitude_squared = sphere_complex_abs_squared(
    contrast_denominator
  );
  if (!(denominator_magnitude_squared > 0.0)) { return false; }
  let contrast = sphere_complex_div(
    sphere_complex_sub(index_squared, vec2<f32>(1.0, 0.0)),
    contrast_denominator
  );
  let contrast_magnitude_squared = sphere_complex_abs_squared(contrast);
  return finite_f32(contrast_magnitude_squared)
    && contrast_magnitude_squared <= SPHERE_RAYLEIGH_MAX_CONTRAST_SQUARED;
}

fn sphere_lorenz_mie_efficiencies(
  size_parameter: f32,
  relative_index: vec2<f32>
) -> SphereEfficiencies {
  let mx = relative_index * size_parameter;
  if (dot(mx, mx) <= SPHERE_EXACT_MIE_MIN_INTERNAL_X_SQUARED) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 0u);
  }
  let series_terms = u32(ceil(
    size_parameter + 4.0 * pow(size_parameter, 1.0 / 3.0) + 2.0
  ));
  let downward_terms = u32(ceil(max(
    f32(series_terms + 16u),
    length(mx) + 16.0
  )));
  if (
    series_terms >= SPHERE_EXACT_MIE_MAX_TERMS
    || downward_terms >= SPHERE_EXACT_MIE_MAX_TERMS
  ) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 2u);
  }
  var logarithmic_derivative: array<vec2<f32>, ${k.exactMieMaxTerms}>;
  var downward_order = downward_terms;
  loop {
    if (downward_order == 0u) { break; }
    let order_over_mx = sphere_complex_div(
      vec2<f32>(f32(downward_order), 0.0),
      mx
    );
    logarithmic_derivative[downward_order - 1u] = sphere_complex_sub(
      order_over_mx,
      sphere_complex_div(
        vec2<f32>(1.0, 0.0),
        sphere_complex_add(
          logarithmic_derivative[downward_order],
          order_over_mx
        )
      )
    );
    downward_order -= 1u;
  }

  var psi_prior = cos(size_parameter);
  var psi_current = sin(size_parameter);
  var chi_prior = -sin(size_parameter);
  var chi_current = cos(size_parameter);
  var xi_current = vec2<f32>(psi_current, -chi_current);
  var previous_a = vec2<f32>(0.0);
  var previous_b = vec2<f32>(0.0);
  var scattering_sum = 0.0;
  var extinction_sum = 0.0;
  var asymmetry_sum = 0.0;
  for (var order = 1u; order <= series_terms; order += 1u) {
    let recurrence = f32(2u * order - 1u) / size_parameter;
    let psi_next = recurrence * psi_current - psi_prior;
    let chi_next = recurrence * chi_current - chi_prior;
    let xi_next = vec2<f32>(psi_next, -chi_next);
    let order_over_x = vec2<f32>(f32(order) / size_parameter, 0.0);
    let electric_factor = sphere_complex_add(
      sphere_complex_div(logarithmic_derivative[order], relative_index),
      order_over_x
    );
    let magnetic_factor = sphere_complex_add(
      sphere_complex_mul(relative_index, logarithmic_derivative[order]),
      order_over_x
    );
    let electric_denominator = sphere_complex_sub(
      sphere_complex_mul(electric_factor, xi_next),
      xi_current
    );
    let magnetic_denominator = sphere_complex_sub(
      sphere_complex_mul(magnetic_factor, xi_next),
      xi_current
    );
    if (
      sphere_complex_abs_squared(electric_denominator) <= 1e-30
      || sphere_complex_abs_squared(magnetic_denominator) <= 1e-30
    ) {
      return SphereEfficiencies(0.0, 0.0, 0.0, 0u);
    }
    let electric = sphere_complex_div(
      sphere_complex_sub(electric_factor * psi_next, vec2<f32>(psi_current, 0.0)),
      electric_denominator
    );
    let magnetic = sphere_complex_div(
      sphere_complex_sub(magnetic_factor * psi_next, vec2<f32>(psi_current, 0.0)),
      magnetic_denominator
    );
    let weight = f32(2u * order + 1u);
    scattering_sum += weight * (
      sphere_complex_abs_squared(electric)
      + sphere_complex_abs_squared(magnetic)
    );
    extinction_sum += weight * (electric.x + magnetic.x);
    asymmetry_sum += (weight / f32(order * (order + 1u)))
      * sphere_complex_real_product_conjugate(electric, magnetic);
    if (order > 1u) {
      let adjacent_weight = f32((order - 1u) * (order + 1u)) / f32(order);
      asymmetry_sum += adjacent_weight * (
        sphere_complex_real_product_conjugate(previous_a, electric)
        + sphere_complex_real_product_conjugate(previous_b, magnetic)
      );
    }
    previous_a = electric;
    previous_b = magnetic;
    psi_prior = psi_current;
    psi_current = psi_next;
    chi_prior = chi_current;
    chi_current = chi_next;
    xi_current = xi_next;
  }
  let efficiency_scale = 2.0 / (size_parameter * size_parameter);
  let q_scattering = max(0.0, efficiency_scale * scattering_sum);
  let raw_q_extinction = efficiency_scale * extinction_sum;
  let energy_tolerance = SPHERE_EXACT_MIE_ENERGY_RELATIVE_TOLERANCE * max(
    1.0,
    max(q_scattering, abs(raw_q_extinction))
  );
  if (
    !finite_f32(raw_q_extinction)
    || raw_q_extinction + energy_tolerance < q_scattering
  ) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 0u);
  }
  let q_extinction = max(q_scattering, raw_q_extinction);
  let q_absorption = max(0.0, q_extinction - q_scattering);
  var asymmetry = 0.0;
  if (q_scattering > 0.0) {
    asymmetry = clamp(
      (4.0 * asymmetry_sum)
        / (size_parameter * size_parameter * q_scattering),
      -1.0,
      1.0
    );
  }
  let valid = select(
    0u,
    1u,
    finite_f32(q_scattering)
      && finite_f32(q_absorption)
      && finite_f32(asymmetry)
  );
  return SphereEfficiencies(q_scattering, q_absorption, asymmetry, valid);
}

fn sphere_geometric_optics_diffraction_efficiencies(
  size_parameter: f32,
  relative_index: vec2<f32>,
  large_size_ray_asymmetry: f32
) -> SphereEfficiencies {
  // General lossless large-sphere geometric-optics + Fraunhofer-diffraction
  // asymptotic. Qsca tends to 2; this is never interpreted as a lower bound.
  // Absorbing spheres, the 32 < x < 80 transition, and insufficient central
  // phase delay remain fail-closed rather than borrowing a soft-particle
  // approximation outside its domain.
  if (relative_index.y > 0.0) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 0u);
  }
  if (relative_index.x == 1.0) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 1u);
  }
  if (size_parameter < SPHERE_GEOMETRIC_OPTICS_MIN_X) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 0u);
  }
  let central_phase_delay = 2.0
    * size_parameter
    * abs(relative_index.x - 1.0);
  if (
    central_phase_delay
      < SPHERE_GEOMETRIC_OPTICS_MIN_CENTRAL_PHASE_DELAY
  ) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 0u);
  }
  let diffraction_asymmetry = clamp(
    1.0 - 1.0 / (2.0 * size_parameter * size_parameter),
    0.0,
    1.0
  );
  let asymmetry = clamp(
    0.5 * (diffraction_asymmetry + large_size_ray_asymmetry),
    -1.0,
    1.0
  );
  let valid = select(0u, 1u, finite_f32(asymmetry));
  return SphereEfficiencies(2.0, 0.0, asymmetry, valid);
}

fn compact_sphere_efficiencies(
  radius_m: f32,
  reference_wavelength_m: f32,
  relative_index_n: f32,
  relative_extinction_k: f32,
  large_size_ray_asymmetry: f32
) -> SphereEfficiencies {
  if (
    !(radius_m > 0.0)
    || !(reference_wavelength_m > 0.0)
    || !(relative_index_n > 0.0)
    || relative_extinction_k < 0.0
    || abs(large_size_ray_asymmetry) > 1.0
  ) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 0u);
  }
  let size_parameter = (2.0 * PI * radius_m) / reference_wavelength_m;
  let relative_index = vec2<f32>(relative_index_n, relative_extinction_k);
  if (relative_index_n == 1.0 && relative_extinction_k == 0.0) {
    return SphereEfficiencies(0.0, 0.0, 0.0, 1u);
  }
  if (sphere_rayleigh_domain_matches(size_parameter, relative_index)) {
    return sphere_rayleigh_efficiencies(size_parameter, relative_index);
  }
  if (size_parameter <= SPHERE_EXACT_MIE_MAX_X) {
    let exact = sphere_lorenz_mie_efficiencies(size_parameter, relative_index);
    // Any exact-series failure, including the deterministic term cap, remains
    // fail-closed. The large-sphere approximation is valid only by x-domain;
    // it is never a fallback for an unsupported material/index combination.
    return exact;
  }
  return sphere_geometric_optics_diffraction_efficiencies(
    size_parameter,
    relative_index,
    large_size_ray_asymmetry
  );
}

fn optical_moments(route: ClosureRoute, mass_kg: f32) -> vec4<f32> {
  if (!(mass_kg > 0.0)) {
    return vec4<f32>(0.0);
  }
  let morphology = route.header.w;
  let density = route.optics0.x;
  var q_scattering = route.optics0.y;
  var q_absorption = route.optics0.z;
  var asymmetry_factor = route.optics0.w;
  var geometric_cross_section_m2 = 0.0;
  var radius_m = 0.0;
  if (
    morphology == COMPACT_MORPHOLOGY
    || morphology == COMPACT_COMPLEX_INDEX_MORPHOLOGY
  ) {
    radius_m = pow(mass_kg / ((4.0 * PI / 3.0) * density), 1.0 / 3.0);
    geometric_cross_section_m2 = PI * radius_m * radius_m;
  } else if (morphology == MONODISPERSE_MORPHOLOGY) {
    let radius_m = route.optics1.x;
    geometric_cross_section_m2 = (0.75 * mass_kg) / (density * radius_m);
  } else {
    return vec4<f32>(mass_kg, 0.0, 0.0, 0.0);
  }
  if (morphology == COMPACT_COMPLEX_INDEX_MORPHOLOGY) {
    let efficiencies = compact_sphere_efficiencies(
      radius_m,
      route.optics1.y,
      route.optics0.y,
      route.optics0.z,
      route.optics0.w
    );
    if (efficiencies.valid == 0u) {
      return vec4<f32>(mass_kg, 0.0, 0.0, 0.0);
    }
    q_scattering = efficiencies.q_scattering;
    q_absorption = efficiencies.q_absorption;
    asymmetry_factor = efficiencies.asymmetry;
  }
  let scattering_m2 = q_scattering * geometric_cross_section_m2;
  let absorption_m2 = q_absorption * geometric_cross_section_m2;
  let asymmetry_m2 = clamp(
    asymmetry_factor * scattering_m2,
    -scattering_m2,
    scattering_m2
  );
  if (
    !finite_f32(geometric_cross_section_m2)
    || !finite_f32(scattering_m2)
    || !finite_f32(absorption_m2)
    || !finite_f32(asymmetry_m2)
    || scattering_m2 < 0.0
    || absorption_m2 < 0.0
  ) {
    return vec4<f32>(mass_kg, 0.0, 0.0, 0.0);
  }
  return vec4<f32>(mass_kg, scattering_m2, absorption_m2, asymmetry_m2);
}

@compute @workgroup_size(1)
fn preflight(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (global_id.x != 0u) { return; }
  if (
    params.phase_lane_count != 4u
    || params.phase_lane_stride != params.lineage_capacity
    || params.particle_count != params.lineage_capacity * params.phase_lane_count
    || params.state_stride_floats != ${_t}u
    || params.thermo_stride_floats != ${vt}u
    || params.optics_stride_floats != 8u
    || params.closure_stride_floats != 12u
    || params.closure_row_count == 0u
    || params.closure_version != CLOSURE_VERSION
    || params.producer_version != PRODUCER_VERSION
    || params.evidence_version != EVIDENCE_VERSION
    || arrayLength(&pre_transfer_state) != params.particle_count * 2u
    || arrayLength(&pre_transfer_thermo) != params.particle_count * 3u
    || arrayLength(&post_transfer_state) != params.particle_count * 2u
    || arrayLength(&post_transfer_thermo) != params.particle_count * 3u
    || arrayLength(&prior_optics) != params.particle_count * 2u
    || arrayLength(&closure_rows) != params.closure_row_count * 3u
    || arrayLength(&out_optics) != params.particle_count * 2u
    || arrayLength(&evidence) != 16u
    || atomicLoad(&evidence[0u]) != EVIDENCE_MAGIC
    || atomicLoad(&evidence[1u]) != EVIDENCE_VERSION
  ) {
    atomicOr(&evidence[2u], ERROR_LAYOUT);
  }
}

@compute @workgroup_size(64)
fn apply_production(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let particle_index = global_id.x;
  if (particle_index >= params.particle_count) { return; }
  let optics_base = particle_index * 2u;
  // Declaration identity/status are immutable. The producer writes only the
  // second vec4: conserved mass and its extensive optical moments.
  out_optics[optics_base] = prior_optics[optics_base];
  out_optics[optics_base + 1u] = prior_optics[optics_base + 1u];
  if ((atomicLoad(&evidence[2u]) & ERROR_LAYOUT) != 0u) { return; }
  let prefix = prior_optics[optics_base];
  if (prefix.w == BLOCKED_STATUS) {
    out_optics[optics_base + 1u] = vec4<f32>(0.0);
    atomicAdd(&evidence[7u], 1u);
    return;
  }
  if (prefix.w != READY_STATUS) {
    out_optics[optics_base + 1u] = vec4<f32>(0.0);
    atomicOr(&evidence[2u], ERROR_ROUTE);
    atomicAdd(&evidence[8u], 1u);
    return;
  }
  let route = find_route(prefix);
  if (route.header.x == 0u) {
    out_optics[optics_base + 1u] = vec4<f32>(0.0);
    atomicOr(&evidence[2u], ERROR_ROUTE);
    atomicAdd(&evidence[8u], 1u);
    return;
  }
  let vapor_phase_id = route.header.y;
  let condensed_phase_id = route.header.z;
  let phase_lane = particle_index / params.phase_lane_stride + 1u;
  if (
    vapor_phase_id < 1u || vapor_phase_id > 4u
    || condensed_phase_id < 1u || condensed_phase_id > 4u
    || vapor_phase_id == condensed_phase_id
    || phase_lane != condensed_phase_id
  ) {
    out_optics[optics_base + 1u] = vec4<f32>(0.0);
    atomicOr(&evidence[2u], ERROR_PHASE);
    atomicAdd(&evidence[8u], 1u);
    return;
  }
  let lineage_index = particle_index % params.phase_lane_stride;
  let gas_index = phase_lane_index(lineage_index, vapor_phase_id);
  let condensed_index = phase_lane_index(lineage_index, condensed_phase_id);
  let pre_gas_to_condensed = transfer_contribution(
    gas_index,
    prefix.x,
    condensed_phase_id
  );
  let post_retained_in_vapor = retained_transfer_contribution(
    gas_index,
    prefix.x,
    condensed_phase_id
  );
  let gas_to_condensed = TransferContribution(
    pre_gas_to_condensed.valid,
    select(
      pre_gas_to_condensed.mass_kg,
      max(0.0, pre_gas_to_condensed.mass_kg - post_retained_in_vapor.mass_kg),
      post_retained_in_vapor.valid != 0u
    )
  );
  let condensed_to_gas = transfer_contribution(
    condensed_index,
    prefix.x,
    vapor_phase_id
  );
  let post_condensed = condensed_mass(
    condensed_index,
    prefix.x,
    condensed_phase_id
  );
  let prior_mass_kg = prior_optics[optics_base + 1u].x;
  let prior_valid = finite_f32(prior_mass_kg) && prior_mass_kg >= 0.0;
  var dispersed_mass_kg = 0.0;
  if (
    prior_valid
    && gas_to_condensed.valid != 0u
    && condensed_to_gas.valid != 0u
    && post_condensed.valid != 0u
  ) {
    dispersed_mass_kg = clamp(
      prior_mass_kg + gas_to_condensed.mass_kg - condensed_to_gas.mass_kg,
      0.0,
      post_condensed.mass_kg
    );
  } else {
    let safe_prior = select(0.0, prior_mass_kg, prior_valid);
    let safe_post = select(0.0, post_condensed.mass_kg, post_condensed.valid != 0u);
    dispersed_mass_kg = min(safe_prior, safe_post);
    atomicOr(&evidence[2u], ERROR_NONFINITE);
    atomicAdd(&evidence[8u], 1u);
  }
  out_optics[optics_base + 1u] = optical_moments(route, dispersed_mass_kg);
  if (gas_to_condensed.mass_kg > 0.0) {
    atomicAdd(&evidence[4u], 1u);
  }
  if (condensed_to_gas.mass_kg > 0.0) {
    atomicAdd(&evidence[5u], 1u);
  }
  atomicAdd(&evidence[3u], 1u);
  atomicAdd(&evidence[6u], 1u);
}
`;function pn(){return[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`read-only-storage`),j(4,`read-only-storage`),j(5,`read-only-storage`),j(6,`storage`),j(7,`storage`),j(8,`uniform`)]}function mn(){let e=pn();return Object.freeze([Object.freeze({cacheKey:`ulg-sph-dispersed-medium-optics-producer.v2.capture-reaction-births`,label:`ulg-sph-dispersed-medium-optics-producer-capture-reaction-births`,code:dn,entryPoint:`capture_reaction_births`,bindings:e}),Object.freeze({cacheKey:`ulg-sph-dispersed-medium-optics-producer.v1.preflight`,label:`ulg-sph-dispersed-medium-optics-producer-preflight`,code:fn,entryPoint:`preflight`,bindings:e}),Object.freeze({cacheKey:`ulg-sph-dispersed-medium-optics-producer.v1.apply`,label:`ulg-sph-dispersed-medium-optics-producer-apply`,code:fn,entryPoint:`apply_production`,bindings:e})])}function hn(e,t){let n=Number(e?.limits?.[t]);if(!Number.isSafeInteger(n)||n<=0)throw RangeError(`Dispersed-medium optics production requires exact ${t} device authority`);return n}function gn(e,{particleCount:t,stateBufferByteLength:n,thermoBufferByteLength:r,opticsBufferByteLength:i,closureBufferByteLength:a,evidenceScratchByteLength:o=xt}){let s=Object.freeze({maxStorageBuffersPerShaderStage:hn(e,`maxStorageBuffersPerShaderStage`),maxBufferSize:hn(e,`maxBufferSize`),maxStorageBufferBindingSize:hn(e,`maxStorageBufferBindingSize`),maxUniformBufferBindingSize:hn(e,`maxUniformBufferBindingSize`),maxComputeInvocationsPerWorkgroup:hn(e,`maxComputeInvocationsPerWorkgroup`),maxComputeWorkgroupSizeX:hn(e,`maxComputeWorkgroupSizeX`),maxComputeWorkgroupsPerDimension:hn(e,`maxComputeWorkgroupsPerDimension`)});if(s.maxStorageBuffersPerShaderStage<8)throw RangeError(`Dispersed-medium optics production requires eight storage bindings`);if(s.maxComputeInvocationsPerWorkgroup<64||s.maxComputeWorkgroupSizeX<64)throw RangeError(`Dispersed-medium optics production exceeds the compute workgroup limit`);if(s.maxUniformBufferBindingSize<bt)throw RangeError(`Dispersed-medium optics producer params exceed the uniform binding limit`);for(let[e,t]of[[`state rows`,n],[`thermo rows`,r],[`optics rows`,i],[`closure rows`,a],[`producer evidence`,o]])if(t>s.maxBufferSize||t>s.maxStorageBufferBindingSize)throw RangeError(`Dispersed-medium ${e} exceed the exact WebGPU buffer limit`);let c=Math.ceil(t/64);if(c>s.maxComputeWorkgroupsPerDimension)throw RangeError(`Dispersed-medium optics production exceeds the compute dispatch limit`);return Object.freeze({...s,dispatchWorkgroupCount:c})}function _n(e,t,n,r){if(!t||F(t)!==e)throw TypeError(`Dispersed-medium optics ${r} must be an exact same-device GPU buffer`);if(Number(t.size)!==n)throw RangeError(`Dispersed-medium optics ${r} must have the exact dense byte length`);let i=Number(t.usage);if(!Number.isSafeInteger(i)||(i&Z.STORAGE)!==Z.STORAGE)throw RangeError(`Dispersed-medium optics ${r} lacks GPUBufferUsage.STORAGE`);return t}function vn(e,t,n=0,r=!1){let i=new ArrayBuffer(bt),a=new DataView(i);return a.setUint32(0,e.particleCount,!0),a.setUint32(4,e.lineageCapacity,!0),a.setUint32(8,e.phaseLaneCount,!0),a.setUint32(12,e.phaseLaneStride,!0),a.setUint32(16,_t,!0),a.setUint32(20,vt,!0),a.setUint32(24,8,!0),a.setUint32(28,12,!0),a.setUint32(32,t,!0),a.setUint32(36,1,!0),a.setUint32(40,0,!0),a.setUint32(44,Ct,!0),a.setFloat32(48,Tt,!0),a.setFloat32(52,Et,!0),a.setUint32(56,n,!0),a.setUint32(60,+!!r,!0),i}function yn(){let e=new Uint32Array(16);return e[0]=St,e[1]=Ct,e}function bn(e,t){let n=e.createBuffer(t);try{return pe(n,e)}catch(e){try{n?.destroy?.()}catch{}throw e}}function xn(e,t,n){let r=bn(e,{label:t,size:n.byteLength,usage:Z.STORAGE|Z.COPY_DST});try{return e.queue.writeBuffer(r,0,n),r}catch(e){try{r.destroy?.()}catch{}throw e}}function Sn({device:e,phaseCarrierPlan:t,particleCount:n=t?.particleCapacity,particleLineage:r,outputTopologyEpoch:i=r?.topologyEpoch,preReactionStateBuffer:a=null,preReactionThermoBuffer:o=null,postReactionStateBuffer:c=null,postReactionThermoBuffer:u=null,aerosolCondensateTransition:d=null,refreshRouteIdentity:p=!1,preTransferStateBuffer:m,preTransferThermoBuffer:h,postTransferStateBuffer:g,postTransferThermoBuffer:v,priorOptics:y=null,seedOpticsRows:b=null,opticalClosureTable:x,opticalClosureGpuTable:S=null,label:C=`ulg-sph-dispersed-medium-optics-producer`}={}){if(!e?.createBuffer||!e?.queue?.writeBuffer||!e?.createBindGroup||!e?.createShaderModule||!e?.createBindGroupLayout||!e?.createPipelineLayout||!e?.createComputePipeline)throw TypeError(`Dispersed-medium optics production requires a WebGPU-like device`);let w=It(t,n);if(a==null!=(o==null))throw TypeError(`Dispersed-medium reaction capture requires both pre-reaction state and thermo buffers`);let T=a!=null;if(typeof p!=`boolean`)throw TypeError(`Optical route refresh must be a boolean`);let E=T||p,ee=a??m,te=o??h;if(d!=null&&!T)throw TypeError(`Condensate optical exclusion requires complete explicit reaction pairs`);if(c==null!=(u==null)||c!=null&&!T)throw TypeError(`Explicit post-reaction optics requires a complete reaction input/output pair`);let ne=c??m,D=u??h,re=()=>T?he(d,{device:e,phaseCarrierPlan:t,particleLineage:r,postReactionStateBuffer:ne,postReactionThermoBuffer:D,preTransferStateBuffer:m,preTransferThermoBuffer:h}):null,ie=re(),ae=xt+(ie?w.lineageCapacity*Uint32Array.BYTES_PER_ELEMENT:0),oe=Ye(x),k=S?nt(S,{device:e,table:oe}):null,A=k?.table??oe;Ut(A);let j=y!=null;if(j&&b)throw TypeError(`Dispersed-medium optics production accepts a prior GPU buffer or seed rows, not both`);if(!j&&!b)throw TypeError(`Dispersed-medium optics production requires a prior buffer or preregistered seed rows`);let M=Ft(w.particleCount,_t,`particle state`),N=Ft(w.particleCount,vt,`particle thermo`),P=Ft(w.particleCount,8,`dispersed-medium optics`),F=Ft(A.rowCount,12,`dispersed-medium closure`),ge=gn(e,{particleCount:w.particleCount,stateBufferByteLength:M,thermoBufferByteLength:N,opticsBufferByteLength:P,closureBufferByteLength:F,evidenceScratchByteLength:ae}),I=[_n(e,m,M,`preTransferStateBuffer`),_n(e,h,N,`preTransferThermoBuffer`),_n(e,g,M,`postTransferStateBuffer`),_n(e,v,N,`postTransferThermoBuffer`)];if(new Set(I).size!==I.length)throw RangeError(`Dispersed-medium optics production requires distinct pre/post state and thermo buffers`);let L=E?[_n(e,ee,M,`preReactionStateBuffer`),_n(e,te,N,`preReactionThermoBuffer`),_n(e,ne,M,`postReactionStateBuffer`),_n(e,D,N,`postReactionThermoBuffer`)]:[];if(E&&(L[0]===L[1]||L[2]===L[3]))throw RangeError(`Dispersed-medium reaction capture requires distinct state and thermo buffers`);let R=Rt(e,w.particleCount,r),_e=zt(e,w.particleCount,R,m,h),ve=E?zt(e,w.particleCount,R,ee,te):_e;if(i!==R.topologyEpoch&&(!p||i!==R.topologyEpoch+1))throw RangeError(`Optical route refresh may advance the fixed-slot output topology by exactly one`);let ye=Rt(e,w.particleCount,{...R,topologyEpoch:i}),be=zt(e,w.particleCount,ye,g,v),xe=j?_(y,{device:e,particleSourceFamily:_e}):null,z=xe?.buffer??null,B=$t({packed:xe,rows:xe?.rows??b,particleCount:w.particleCount,phaseCarrierPlan:t,opticalClosureTable:A,dynamicRouteIdentity:E,source:z?`private-authenticated-prior-resident-declaration-snapshot`:`derived-from-preregistered-seed-rows`}),Se=Object.freeze({particleCount:B.particleCount,rowCount:B.rowCount,rowCapacity:B.rowCapacity,readyRowCount:B.readyRowCount,blockedRowCount:B.blockedRowCount,readyOpticalStateIds:B.readyOpticalStateIds,declarationMode:B.declarationMode,initialReadyRowCount:B.initialReadyRowCount,initialBlockedRowCount:B.initialBlockedRowCount,initialReadyOpticalStateIds:B.initialReadyOpticalStateIds,eligibleOpticalStateIds:B.eligibleOpticalStateIds,eligibleOpticalStateRouteCount:B.eligibleOpticalStateRouteCount,routeCatalogRowCount:B.routeCatalogRowCount,routeCatalogSignature:B.routeCatalogSignature,rowStrideFloats:B.rowStrideFloats,rowStrideBytes:B.rowStrideBytes,bufferByteLength:B.bufferByteLength});z&&_n(e,z,P,`priorOpticsBuffer`);let Ce=k?.buffer??null;Ce&&_n(e,Ce,F,`opticalClosureTableBuffer`);let we=[...I,z,Ce].filter(Boolean);if(new Set(we).size!==we.length)throw RangeError(`Dispersed-medium optics production rejects aliased input buffer roles`);if(L.some(e=>e===z||e===Ce))throw RangeError(`Dispersed-medium reaction capture rejects particle/static buffer aliasing`);let V=[],H=e=>(V.push(e),e),Te=()=>{let e=null,t=new Set;for(let n of V.splice(0).reverse())if(!(!n||t.has(n))){try{n.destroy?.()}catch(t){e??=t}t.add(n)}if(e)throw e;return!0},Ee=null,U=null;try{y&&(U=O(e,y)),S&&(Ee=rt(e,S,{table:A}));let t=z??H(xn(e,`${C}-seed-optics`,B.rows)),n=Ce??H(xn(e,`${C}-closure-rows`,A.rows)),r=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,i=new Map,a=(t,n)=>{if(!r)return H(bn(e,n));let a=pe(ue(e,{bucketKey:t,label:n.label,size:n.size,usage:n.usage}),e);return i.set(a,{bucketKey:t,size:n.size,usage:n.usage}),H(a)},o=E?a(`ulg-dispersed-optics-reaction-capture`,{label:`${C}-reaction-capture`,size:P,usage:Z.STORAGE}):null,c=o??t,u=Z.STORAGE|Z.COPY_SRC,d=H(r?fe(pe(ue(e,{bucketKey:`ulg-dispersed-optics-output`,label:`${C}-output`,size:P,usage:u}),e),e,{bucketKey:`ulg-dispersed-optics-output`,size:P,usage:u}):bn(e,{label:`${C}-output`,size:P,usage:u})),_=yn(),b=a(`ulg-dispersed-optics-evidence`,{label:`${C}-evidence`,size:ae,usage:Z.STORAGE|Z.COPY_SRC|Z.COPY_DST});if(e.queue.writeBuffer(b,0,_),ie){let t=new Uint32Array(w.lineageCapacity);for(let e of ie)t[e]=1;e.queue.writeBuffer(b,xt,t)}let x=a(`ulg-dispersed-optics-params`,{label:`${C}-params`,size:bt,usage:Z.UNIFORM|Z.COPY_DST});e.queue.writeBuffer(x,0,vn(w,A.rowCount,ie?w.lineageCapacity:0,p));let oe=mn(),k=oe.find(e=>e.entryPoint===`capture_reaction_births`),j=oe.find(e=>e.entryPoint===`preflight`),he=oe.find(e=>e.entryPoint===`apply_production`),I=E?le(e,k):null,L=le(e,j),R=le(e,he),ye=[{binding:0,resource:{buffer:m,size:M}},{binding:1,resource:{buffer:h,size:N}},{binding:2,resource:{buffer:g,size:M}},{binding:3,resource:{buffer:v,size:N}},{binding:4,resource:{buffer:c,size:P}},{binding:5,resource:{buffer:n,size:F}},{binding:6,resource:{buffer:d,size:P}},{binding:7,resource:{buffer:b,size:xt}},{binding:8,resource:{buffer:x,size:bt}}],xe=de(e,{label:`${C}-preflight-bind-group`,layout:L.bindGroupLayout,entries:ye}),we=de(e,{label:`${C}-apply-bind-group`,layout:R.bindGroupLayout,entries:ye}),Te=E?de(e,{label:`${C}-reaction-capture-bind-group`,layout:I.bindGroupLayout,entries:[{binding:0,resource:{buffer:ee,size:M}},{binding:1,resource:{buffer:te,size:N}},{binding:2,resource:{buffer:ne,size:M}},{binding:3,resource:{buffer:D,size:N}},{binding:4,resource:{buffer:t,size:P}},{binding:5,resource:{buffer:n,size:F}},{binding:6,resource:{buffer:o,size:P}},{binding:7,resource:{buffer:b,size:ae}},{binding:8,resource:{buffer:x,size:bt}}]}):null,De=!1,Oe=!1,W=!1,ke=!1,G=!1,K=`constructed`,Ae=[...z?[]:[t],...Ce?[]:[n],...o?[o]:[],b,x],je=e=>{let t=V.indexOf(e);t>=0&&V.splice(t,1)},Me=()=>{if(De)return!0;if(K===`encoding`)throw X(`Dispersed-medium optics submitted-work cleanup is quarantined while encoding`);let t=null;for(let n of Ae)try{let t=i.get(n);t&&K===`encoded`?(i.delete(n),ce(e,n,t)):(i.delete(n),n.destroy?.()),je(n)}catch(e){t??=e}if(Ee&&!Oe)try{if(Ee()!==!0)throw TypeError(`Dispersed-medium closure GPU-table borrow was already released`);Oe=!0}catch(e){t??=e}if(U&&!W)try{if(U()!==!0)throw TypeError(`Dispersed-medium prior-optics borrow was already released`);W=!0}catch(e){t??=e}if(t)throw t;return De=!0,K===`constructed`&&(K=`resources-retired-before-encode`,J&&(J.encodeState=K,Q(J,K))),!0},q=null,J=null,Ne=()=>{if(ke)return!0;if(K===`encoding`||J&&(J.state===`adoption-preflight`||J.state===`adoption-in-progress`||J.state===`adopted-pending-transfer`||J.state===`adoption-rollback-failed-quarantined`))throw X(`Dispersed-medium optics output cleanup is quarantined while encoding or during unresolved adoption`);if(se(d,{allowPool:r&&K===`submitted`}),je(d),ke=!0,J&&(J.state=`output-retired`,Q(J,`output-retired`)),q){try{q.ownsBuffer=!1}catch{}try{q.ownsOutputBuffer=!1}catch{}}return!0},Y=(e=d,t=null)=>{if(e!==d)throw TypeError(`Dispersed-medium optics output ownership requires the exact produced buffer`);if(!J||kt.get(t)!==J||J.adoptionReceipt!==t||J.state!==`adopted-pending-transfer`)throw X(`Dispersed-medium optics output ownership requires its exact successful adoption receipt`);if(ke||G)throw TypeError(`Dispersed-medium optics output ownership is no longer held by this stage`);if(je(d),G=!0,ke=!0,J.state=`ownership-transferred`,J.rollback=null,Q(J,`ownership-transferred`),q){try{q.ownsBuffer=!1}catch{}try{q.ownsOutputBuffer=!1}catch{}try{q.outputOwnershipTransferred=!0}catch{}}return d};return q={schema:ot,version:0,status:`dispersed-medium-optics-producer-ready-to-encode`,backend:`webgpu`,kernelRevision:pt,sourceSchema:s,particleCount:w.particleCount,rowCount:w.particleCount,rowCapacity:w.particleCount,readyRowCount:Se?.readyRowCount??null,blockedRowCount:Se?.blockedRowCount??null,readyOpticalStateIds:Se?.readyOpticalStateIds??A.readyOpticalStateIds,rowLayout:f,rowStrideFloats:8,rowStrideBytes:l,bufferByteLength:P,buffer:d,outputBuffer:d,ownsBuffer:!0,ownsOutputBuffer:!0,outputOwnershipTransferred:!1,declaration:Se,adoptionDeclaration:rn(B),adoptionDeclarationSchema:B.schema,adoptionStatus:`claim-unissued`,evidenceBuffer:b,evidenceBufferByteLength:xt,evidenceScratchBufferByteLength:ae,extractedCondensateDonorCount:ie?.length??0,deviceLimits:ge,encodedDispatchCount:0,reactionCaptureEnabled:T,routeRefreshEnabled:p,routeCaptureEnabled:E,routeRefreshDispatchWorkgroupCount:p?ge.dispatchWorkgroupCount:0,reactionCaptureDispatchWorkgroupCount:T?ge.dispatchWorkgroupCount:0,preflightDispatchWorkgroupCount:1,productionDispatchWorkgroupCount:ge.dispatchWorkgroupCount,priorSource:z?`resident-prior-optics-buffer`:`preregistered-host-seed-rows`,closureSource:Ce?`authenticated-resident-static-closure-buffer`:`uploaded-private-static-closure-snapshot`,particleSourceFamilyAuthority:T?`exact-pre-reaction-post-reaction-post-transfer-state-thermo-identity-topology-and-revision`:`exact-pre-post-state-thermo-identity-topology-and-revision`,immutableDeclarationLanes:Object.freeze(E?[]:[0,1,2,3]),dynamicallyResolvedDeclarationLanes:Object.freeze(E?[0,1,2,3]:[]),updatedMomentLanes:Object.freeze([4,5,6,7]),massAuthority:T?`reaction-born-condensed-component-plus-literal-phase-transfer-delta-clamped-to-post-condensed-carrier-mass`:`literal-phase-transfer-delta-clamped-to-post-condensed-carrier-mass`,evaporationOrdering:`visible-dispersed-condensate-consumed-before-pre-existing-bulk-condensed-mass`,saturationMassInference:!1,sourceBufferMutation:!1,freshOutputBuffer:!0,readbackMode:`no-full-readback`,fullReadbackPerformed:!1,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,...me({scope:`sph-dispersed-medium-optics-producer`,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0}),destroyOutputBuffer:Ne,transferOutputBufferOwnership:Y},J={device:e,outputBuffer:d,result:q,adoptionDeclaration:B,adoptionDeclarationRowsSnapshot:B.rows.slice(),preReactionParticleSourceFamily:ve,preTransferParticleSourceFamily:_e,postTransferParticleSourceFamily:be,state:`claim-unissued`,encodeState:K,claim:null,adoptedOutput:null,adoptionReceipt:null,publishedAdoptionDeclaration:null,publishedAdoptionDeclarationRowsSnapshot:null,rollback:null,rollbackError:null,topologyRebaseInProgress:!1,topologyRebaseGeneration:0,transferOutputBufferOwnership:Y},Dt.set(q,J),{schema:st,status:`dispersed-medium-optics-producer-encoder-stage-ready`,result:q,outputBuffer:d,adoptionDeclaration:q.adoptionDeclaration,evidenceBuffer:b,outputBufferByteLength:P,evidenceBufferByteLength:xt,validateInputAuthorities:re,encode(e){if(!e?.beginComputePass)throw TypeError(`Dispersed-medium optics production requires a WebGPU command encoder`);if(K!==`constructed`||De||ke||G||J.state!==`claim-unissued`)throw X(`Dispersed-medium optics producer stage is no longer eligible for encoding`);re(),K=`encoding`,J.encodeState=K,Q(J,K);try{if(E){let t=e.beginComputePass({label:`${C}-reaction-capture`});t.setPipeline(I.pipeline),t.setBindGroup(0,Te),t.dispatchWorkgroups(ge.dispatchWorkgroupCount,1,1),t.end()}let t=e.beginComputePass({label:`${C}-preflight`});t.setPipeline(L.pipeline),t.setBindGroup(0,xe),t.dispatchWorkgroups(1,1,1),t.end();let n=e.beginComputePass({label:`${C}-apply`});return n.setPipeline(R.pipeline),n.setBindGroup(0,we),n.dispatchWorkgroups(ge.dispatchWorkgroupCount,1,1),n.end(),K=`encoded`,J.encodeState=K,q.status=`dispersed-medium-optics-producer-ready-to-submit`,q.encodedDispatchCount=E?3:2,Q(J,`encoded`),!0}catch(e){throw K=`encode-failed`,J.encodeState=K,q.status=`dispersed-medium-optics-producer-encode-failed`,Q(J,`encode-failed`),e}},markSubmittedWork({commandSubmissionCount:e=1,owningCommandSubmissionOrdinal:t=null,submittedStepCount:n=null}={}){if(K!==`encoded`)throw X(`Dispersed-medium optics submission evidence requires one completely encoded producer stage`);return q.submitted===!0||Object.assign(q,{status:`dispersed-medium-optics-producer-submitted`,submitted:!0,commandSubmissionCount:Math.max(1,Math.round(Number(e)||1)),owningCommandSubmissionOrdinal:Number.isSafeInteger(t)?t:null,submittedStepCount:Number.isSafeInteger(n)?n:null}),!0},cleanupSubmittedWork:Me,cleanupRetainedOutput:Ne,transferOutputBufferOwnership:Y,cleanupConstructionFailure:()=>{let e=null;try{Me()}catch(t){e??=t}try{Ne()}catch(t){e??=t}if(e)throw e;return!0}}}catch(e){try{Te()}catch{}try{U?.()}catch{}try{Ee?.()}catch{}throw e}}function Cn(e={}){let t=Sn(e),n=e?.device;try{let e=n.createCommandEncoder({label:`ulg-sph-dispersed-medium-optics-producer-submit`});t.encode(e);let r=e.finish();t.validateInputAuthorities();let i=A(jt,n,[r],{producerOutput:t,finalConsumerOwner:t,cleanup:t.cleanupSubmittedWork});return t.markSubmittedWork({commandSubmissionCount:1,owningCommandSubmissionOrdinal:1,submittedStepCount:1}),Object.assign(t.result,{submittedWorkCleanupStatus:i.cleanupReceipt.status,submittedWorkCleanupHostQueueFenceCount:i.cleanupReceipt.hostQueueFenceCount,submittedWorkCleanupMethod:i.cleanupReceipt.queueCompletionMethod}),t.result}catch(e){try{t.cleanupConstructionFailure?.()}catch{}throw e}}b({consumeSphDispersedMediumOpticsProducerAdoptionClaim:cn});var wn=Object.freeze([Object.freeze({buffer:`materialPropertyBankWarmInputBuffer`,rowCount:`materialPropertyBankWarmInputRowCount`,owns:`ownsMaterialPropertyBankWarmInputBuffer`}),Object.freeze({buffer:`materialPropertyBankParticleSizeBuffer`,rowCount:`materialPropertyBankParticleSizeRowCount`,owns:`ownsMaterialPropertyBankParticleSizeBuffer`})]),Tn=`ERR_SPH_DISPERSED_MEDIUM_OPTICS_REMAP_REQUIRED`,En=`ERR_SPH_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE`,Dn=8,On=new WeakMap;function kn({finalStep:e,sourceSphUpload:t,targetSphUpload:n,sourceOptics:r,intermediateUploads:i,sourceFamilyTransitions:a}){if(!e||!t||!n||e.nextParticleUploads?.sphParticleUpload!==n||On.has(e)||t===n||r!=null&&r===n?.dispersedMediumOptics||!y(n)||!Bn(n))throw TypeError(`Fresh dispersed-medium optics replacement requires one exact authenticated terminal particle family`);let o={finalStep:e,sourceSphUpload:t,targetSphUpload:n,sourceOptics:r??null,targetOptics:n.dispersedMediumOptics,intermediateUploads:new Set(i||[]),retiredIntermediateUploads:new Set,sourceFamilyTransitions:[...a||[]].map(e=>({transition:e,rolledBack:!1})),status:`pending-outer-acceptance`,receipt:null,sourceRetirement:null,sourceRetirementConfirmed:r==null,retirementAttemptCount:0,retirementErrors:[]};return On.set(e,o),o}function An(e=null){let t=kn(e??{});return Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement-registration.v0`,status:`fresh-dispersed-medium-optics-pending-outer-acceptance`,sourceChildPresent:!!t.sourceOptics,intermediateChildCount:t.intermediateUploads.size,targetChildAuthenticated:!0})}function jn({finalStep:e,sourceSphUpload:t,targetSphUpload:n}={}){let r=e?On.get(e)??null:null;return!r||r.finalStep!==e||r.sourceSphUpload!==t||r.targetSphUpload!==n||e.nextParticleUploads?.sphParticleUpload!==n||n?.dispersedMediumOptics!==r.targetOptics||!y(n)||!Bn(n)?null:r}function Mn(e={}){let t=jn(e);if(!t)return null;let{sourceSphUpload:n}=e;if(t.sourceOptics){if(n?.dispersedMediumOptics!==t.sourceOptics||n?.ownsDispersedMediumOpticsBuffer!==!0||!Bn(n))return null}else if(y(n))return null;return t}function Nn(e={}){let t=jn(e);if(!t)return null;let{sourceSphUpload:n}=e;if(t.sourceOptics&&!t.sourceRetirementConfirmed){if(n?.dispersedMediumOptics!==t.sourceOptics||n?.ownsDispersedMediumOpticsBuffer!==!0||!Bn(n))return null}else if(!t.sourceOptics&&y(n))return null;return t}function Pn(e=null){let t=Mn(e??{});return!!(t&&t.status===`pending-outer-acceptance`)}function Fn(e=null){let t=Mn(e??{});if(!t||t.status!==`pending-outer-acceptance`)throw TypeError(`Fresh dispersed-medium optics replacement preflight requires its exact pending terminal family`);return Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement-preflight.v0`,status:`fresh-dispersed-medium-optics-commit-preflight-ready`,sourceChildPresent:!!t.sourceOptics,intermediateChildCount:t.intermediateUploads.size,targetChildAuthenticated:!0})}function In(e=null){let t=Nn(e??{});if(!t||t.status!==`pending-outer-acceptance`&&t.status!==`commit-retirement-incomplete-quarantined`)throw TypeError(`Fresh dispersed-medium optics replacement commit requires its exact pending or quarantined terminal family`);if(t.status=`commit-retirement-in-progress`,t.retirementAttemptCount+=1,t.retirementErrors=[],t.sourceOptics&&!t.sourceRetirementConfirmed)try{t.sourceRetirement=C(t.sourceSphUpload),t.sourceRetirement?.handled!==!0||t.sourceRetirement?.retirementRequested!==!0||t.sourceRetirement?.status!==`private-sidecar-retirement-requested`||t.sourceRetirement?.buffer!==t.sourceOptics.buffer?t.retirementErrors.push(Error(`Fresh dispersed-medium optics commit could not confirm source-child retirement`)):t.sourceRetirementConfirmed=!0}catch(e){t.retirementErrors.push(e)}for(let e of t.intermediateUploads)if(!(!e||e===t.sourceOptics||t.retiredIntermediateUploads.has(e)))try{ie(e)===!0?t.retiredIntermediateUploads.add(e):t.retirementErrors.push(Error(`Fresh dispersed-medium optics commit could not confirm intermediate-child retirement`))}catch(e){t.retirementErrors.push(e)}if(t.retirementErrors.length>0){t.status=`commit-retirement-incomplete-quarantined`;let e=Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0`,status:`fresh-dispersed-medium-optics-commit-incomplete-quarantined`,sourceChildReplaced:!!t.sourceOptics,sourceChildRetirementConfirmed:t.sourceRetirementConfirmed,intermediateChildCount:t.intermediateUploads.size,retiredIntermediateChildCount:t.retiredIntermediateUploads.size,retirementErrorCount:t.retirementErrors.length,retirementAttemptCount:t.retirementAttemptCount,targetChildAuthenticated:!0,retryAuthorityRetained:!0});t.receipt=e;let n=Error(`Fresh dispersed-medium optics replacement commit retirement is incomplete; the exact terminal family is quarantined for retry`);n.code=En,n.reason=`fresh-dispersed-medium-optics-commit-retirement-incomplete`,n.retryAuthorityRetained=!0;let r={schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-commit-retry-authority.v0`,status:`fresh-dispersed-medium-optics-commit-retry-authority-retained`};throw Object.defineProperties(r,{finalStep:{value:t.finalStep,enumerable:!1},sourceSphUpload:{value:t.sourceSphUpload,enumerable:!1},targetSphUpload:{value:t.targetSphUpload,enumerable:!1},retryCommit:{value:()=>{let e=In({finalStep:t.finalStep,sourceSphUpload:t.sourceSphUpload,targetSphUpload:t.targetSphUpload});try{t.finalStep.dispersedMediumOpticsReplacement=e,t.finalStep.dispersedMediumOpticsReplacementStatus=e.status}catch{}return e},enumerable:!1}}),Object.freeze(r),Object.defineProperties(n,{commitReceipt:{value:e,enumerable:!1},freshDispersedMediumOpticsCommitRetryAuthority:{value:r,enumerable:!1}}),n}t.status=`committed`;let n=Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0`,status:`fresh-dispersed-medium-optics-committed`,sourceChildReplaced:!!t.sourceOptics,intermediateChildCount:t.intermediateUploads.size,retirementErrorCount:0,targetChildAuthenticated:!0});return t.receipt=n,n}function Ln(e,{retireTarget:t=!1}={}){if(!e)return Object.freeze({intermediateRetirementErrorCount:0,sourceTransitionRollbackErrorCount:0,targetRetirementErrorCount:0,targetRetirementRequested:!1});let n=0,r=0,i=0,a=!1;for(let t of e.intermediateUploads)if(!e.retiredIntermediateUploads.has(t))try{ie(t)===!0?e.retiredIntermediateUploads.add(t):n+=1}catch{n+=1}if(e.status===`pending-outer-acceptance`)for(let t=e.sourceFamilyTransitions.length-1;t>=0;--t){let n=e.sourceFamilyTransitions[t];if(!n.rolledBack)try{n.transition?.rollback?.()===!0?n.rolledBack=!0:r+=1}catch{r+=1}}if(t&&e.status===`pending-outer-acceptance`&&n===0&&r===0)try{let t=C(e.targetSphUpload);a=t?.handled===!0&&t?.retirementRequested===!0&&t?.status===`private-sidecar-retirement-requested`&&t?.buffer===e.targetOptics.buffer,a||(i+=1)}catch{i+=1}return Object.freeze({intermediateRetirementErrorCount:n,sourceTransitionRollbackErrorCount:r,targetRetirementErrorCount:i,targetRetirementRequested:a})}function Rn(e=null){let t=Mn(e??{});if(!t||t.status!==`pending-outer-acceptance`)throw TypeError(`Fresh dispersed-medium optics replacement rejection requires its exact pending terminal family`);let n=Ln(t,{retireTarget:!0}),r=n.intermediateRetirementErrorCount+n.sourceTransitionRollbackErrorCount+n.targetRetirementErrorCount;t.status=r===0?`rejected`:Mn({finalStep:t.finalStep,sourceSphUpload:t.sourceSphUpload,targetSphUpload:t.targetSphUpload})===t?`pending-outer-acceptance`:`rejection-quarantined`;let i=Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0`,status:r>0?`fresh-dispersed-medium-optics-rejection-incomplete`:`fresh-dispersed-medium-optics-rejected`,sourceChildPreserved:!!t.sourceOptics,intermediateChildCount:t.intermediateUploads.size,rejectionErrorCount:r,targetChildAuthenticated:!0,targetChildRetirementRequested:n.targetRetirementRequested});return t.receipt=i,i}function zn(e=null){return y(e)}function Bn(e=null){if(!zn(e))return!0;let t=e?.dispersedMediumOptics??null,n=e?.particleCount,r=e?.storageGeneration??e?.bufferFamilyGeneration,i=e?.topologyEpoch;return!!(t&&typeof t==`object`&&t.buffer&&t.authority&&t.ownsBuffer===!0&&t.destroyed!==!0&&Number.isSafeInteger(n)&&n>0&&t.particleCount===n&&t.rowCount===n&&t.rowStrideFloats===8&&e.dispersedMediumOpticsAuthority===t.authority&&e.dispersedMediumOpticsBuffer===t.buffer&&e.dispersedMediumOpticsRowCount===t.rowCount&&e.dispersedMediumOpticsRowStrideFloats===t.rowStrideFloats&&e.dispersedMediumOpticsBufferByteLength===t.bufferByteLength&&Number.isSafeInteger(r)&&r>0&&r<=4294967295&&Number.isSafeInteger(i)&&i>=0&&i<=4294967295&&typeof e.identityRevision==`string`&&e.identityRevision.length>0&&e.identityBuffer&&D(t,{particleCount:n,topologyEpoch:i,identityRevision:e.identityRevision,identityBuffer:e.identityBuffer})&&v(F(t.buffer),t.authority,{upload:t,buffer:t.buffer,particleCount:n,rowCount:t.rowCount,rowStrideFloats:t.rowStrideFloats,bufferByteLength:t.bufferByteLength,particleLineage:{particleCount:n,topologyEpoch:i,identityRevision:e.identityRevision,identityBuffer:e.identityBuffer},requireParticleLineage:!0})&&typeof e.ownsDispersedMediumOpticsBuffer==`boolean`)}function Vn(e,t=null){let n=Error(`SPH dispersed-medium optics sidecar requires remap: ${e}`);return n.code=Tn,n.reason=e,t&&typeof t==`object`&&(n.dispersedMediumRemap=Object.freeze({...t})),n}function Hn({sourceSphUpload:e,device:t,nextParticleCount:n,nextStorageGeneration:r,nextTopologyEpoch:i,nextIdentityRevision:a}){if(!zn(e))return null;let o=e.dispersedMediumOptics,s=!!(t&&o&&v(t,o.authority,{buffer:o.buffer,particleCount:e.particleCount,rowCount:o.rowCount,rowStrideFloats:o.rowStrideFloats}));if(!Bn(e)||!s)throw Vn(`source-sidecar-authority-mismatch`,{sourceParticleCount:e?.particleCount??null,sidecarParticleCount:o?.particleCount??null,sourceStorageGeneration:e?.storageGeneration??e?.bufferFamilyGeneration??null,sourceTopologyEpoch:e?.topologyEpoch??null,sourceIdentityRevision:e?.identityRevision??null,exactOpticsChildPresent:o!=null,liveAuthorityValidated:s,exactAuthorityAliased:!!(o&&e.dispersedMediumOpticsAuthority===o.authority)});if(!(n===e.particleCount&&i===e.topologyEpoch&&a===e.identityRevision))throw Vn(`successor-particle-lineage-changed`,{sourceParticleCount:e.particleCount,successorParticleCount:n??null,sourceTopologyEpoch:e.topologyEpoch,successorTopologyEpoch:i??null,sourceIdentityRevision:e.identityRevision,successorIdentityRevision:a??null});if(!Number.isSafeInteger(r)||r<=0||r>4294967295)throw Vn(`successor-storage-generation-missing`,{successorStorageGeneration:r??null});return{dispersedMediumOptics:o,dispersedMediumOpticsAuthority:e.dispersedMediumOpticsAuthority,dispersedMediumOpticsBuffer:e.dispersedMediumOpticsBuffer,dispersedMediumOpticsRowCount:e.dispersedMediumOpticsRowCount,dispersedMediumOpticsRowStrideFloats:e.dispersedMediumOpticsRowStrideFloats,dispersedMediumOpticsBufferByteLength:e.dispersedMediumOpticsBufferByteLength,ownsDispersedMediumOpticsBuffer:!1}}function Un({sourceSphUpload:e=null,targetSphUpload:t=null}={}){let n=zn(e),r=zn(t);if(!n&&!r)return Object.freeze({transferredOwnedBufferCount:0,rollback(){return!0}});if(!n||!r||!Bn(e)||!Bn(t)||t.dispersedMediumOptics!==e.dispersedMediumOptics||t.dispersedMediumOpticsAuthority!==e.dispersedMediumOpticsAuthority||t.dispersedMediumOpticsBuffer!==e.dispersedMediumOpticsBuffer||t.particleCount!==e.particleCount||t.topologyEpoch!==e.topologyEpoch||t.identityRevision!==e.identityRevision)throw Vn(`ownership-transfer-descriptor-drift`,{sourcePresent:n,targetPresent:r,opticsChildAliased:!!(e?.dispersedMediumOptics&&t?.dispersedMediumOptics===e.dispersedMediumOptics),sourceParticleCount:e?.particleCount??null,targetParticleCount:t?.particleCount??null,sourceTopologyEpoch:e?.topologyEpoch??null,targetTopologyEpoch:t?.topologyEpoch??null,sourceIdentityRevision:e?.identityRevision??null,targetIdentityRevision:t?.identityRevision??null});if(t.ownsDispersedMediumOpticsBuffer!==!1)throw Vn(`ownership-transfer-target-already-owned`,{targetOwnsBuffer:t.ownsDispersedMediumOpticsBuffer});if(e.ownsDispersedMediumOpticsBuffer===!0&&(Object.isFrozen(e)||Object.isFrozen(t)))throw TypeError(`SPH dispersed-medium optics ownership transfer requires mutable particle upload descriptors`);if(!E(e))throw Vn(`ownership-transfer-private-record-missing`);return te({sourceSphUpload:e,targetSphUpload:t})}function Wn({sourceSphUpload:e,sourceMlsMpmUpload:t,targetSphUpload:n,targetMlsMpmUpload:r}){let i=w(e)||w(n),a=[[e,n],[t,r]],o=[],s=new Set;for(let[e,t]of a){if(!e||!t)throw TypeError(`Material-property auxiliary ownership transfer requires source and target particle uploads`);for(let n of wn){if(i)for(let r of[e,t])for(let e of[n.buffer,n.rowCount,n.owns]){let t=Object.getOwnPropertyDescriptor(r,e);if(t&&!Object.hasOwn(t,`value`))throw TypeError(`Material-property auxiliary ownership requires data properties`)}let r=e[n.buffer]??null;if(t[n.buffer]!==r||t[n.rowCount]!==(e[n.rowCount]??0))throw RangeError(`Material-property auxiliary ownership transfer rejected ${n.buffer} descriptor drift`);let a=!!(r&&e[n.owns]!==!1);if(a&&s.has(r))throw RangeError(`Material-property auxiliary ownership transfer rejected duplicate source ownership`);a&&s.add(r),o.push({source:e,target:t,fields:n,sourceBuffer:r,owned:a})}}if(o.some(({source:e,target:t,owned:n,fields:r})=>n&&[e,t].some(e=>{if(!i)return Object.isFrozen(e);let t=Object.getOwnPropertyDescriptor(e,r.owns);return t?t.writable!==!0:!Object.isExtensible(e)})))throw TypeError(`Material-property auxiliary ownership transfer requires mutable owner descriptors`);let c=ee(t,r),l=[],u=!1,d=()=>{if(u)return!0;c?.rollback();for(let e of[...l].reverse())e.source[e.fields.owns]=e.sourceOwned,e.target[e.fields.owns]=e.targetOwned;return u=!0,!0};try{for(let e of o)e.owned&&(l.push({...e,sourceOwned:e.source[e.fields.owns],targetOwned:e.target[e.fields.owns]}),e.source[e.fields.owns]=!1,e.target[e.fields.owns]=!0)}catch(e){try{d()}catch{}throw e}return Object.freeze({transferredOwnedBufferCount:s.size,rollback:d})}function Gn(e,{postMechanicsClosure:t=null,privateChainFamily:r=null,sphParticleState:a,mlsMpmParticleState:o,sphParticleUpload:s,mlsMpmParticleUpload:c,g2pReconstruction:l,schroederFarForceDeltaFusion:u=null,schroederParticleStorageAdoption:d=null,thermalStep:f=null,reactionStep:p=null,mechanicsRefreshStep:m=null,phaseCarrierTransferStep:h=null,replaceDispersedMediumOptics:g=!1,inputResidentProductMass:_=null,mergedResidentProductMass:v=void 0,particlePingPong:y,device:b=null,continuationIdentity:S=null,deferIdentityOwnershipTransfer:C=!1}){let w=e=>{if(!e)return null;let t=F(e);return t&&b&&t!==b?null:pe(e,b)};e.retainedThermalOutputBuffers(f);let ee=e.retainedReactionOutputBuffers(p),te=e.retainedMechanicsRefreshOutputBuffers(m);e.retainedPhaseCarrierTransferOutputBuffers(h);let D=r??e.selectMlsMpmTerminalParticleFamily({postMechanicsClosure:t,sphParticleState:a,sphParticleUpload:s,g2pReconstruction:l,schroederFarForceDeltaFusion:u,schroederParticleStorageAdoption:d,thermalStep:f,reactionStep:p,mechanicsRefreshStep:m,phaseCarrierTransferStep:h}),ie=D.phaseCarrierFamilySelected,O=D.schroederParticleStorageSelected?d:null,oe=w(D.stateBuffer),k=w(D.thermoBuffer),A=w(D.mechanicsBuffer),se=w(O?.identityBuffer||s?.identityBuffer||null),ce=O?.identityRequired===!0||s?.identityRequired===!0||ne(a),le=v===void 0?ee.residentProductMass||_||null:v;if(!oe||!A||!k||ce&&!se)return null;let ue=!!(se&&!O?.identityBuffer&&s?.identityBuffer===se&&s?.ownsIdentityBuffer!==!1),de=!!(ue&&C!==!0),fe=Object.freeze({ownsIdentityBuffer:s?.ownsIdentityBuffer,identityOwnership:s?.identityOwnership}),j=D.particleCount,M=Number(s?.storageGeneration??s?.bufferFamilyGeneration),N=Number(c?.storageGeneration??c?.bufferFamilyGeneration),P=Number.isInteger(M)&&M>0&&M<=4294967295&&M===N,me=Number(S?.storageGeneration),he=Number.isInteger(me)&&me>0&&me<=4294967295?me:P?M%4294967294+1:null,ge=Number(s?.positionEpoch??a?.positionEpoch),I=Number(S?.positionEpoch),L=Number.isInteger(I)&&I>=0&&I<=4294967295?I:Number.isInteger(ge)&&ge>=0?ge%4294967295+1:y.nextStep,R=Number(s?.topologyEpoch??a?.topologyEpoch),_e=!!(O||D.phaseSlotRefinementSelected);if(_e&&R===4294967295){let e=Error(`Particle storage changed topology at UINT_MAX; topologyEpoch cannot advance without wraparound`);throw e.code=`ERR_SCHROEDER_SPATIAL_TOPOLOGY_TRANSITION_EPOCH_EXHAUSTED`,e}let ve=Number(S?.physicsTick),ye=Number.isInteger(ve)&&ve>=0&&ve<=4294967295?ve:y.nextStep,be=Number(S?.physicsSubstep),xe=Number.isInteger(be)&&be>=0&&be<=4294967295?be:0,z=Number(S?.topologyEpoch),B=Number.isInteger(z)&&z>=0&&z<=4294967295?z:Number.isInteger(R)&&R>=0&&R<=4294967295?R+ +!!_e:null,Se=Number(S?.chartEpoch),Ce=Number.isInteger(Se)&&Se>=0&&Se<=4294967295?Se:s?.chartEpoch??a?.chartEpoch??0,we=Number(S?.levelEpoch),V=Number.isInteger(we)&&we>=0&&we<=4294967295?we:L,H=Number(S?.supportEpoch),Te=Number.isInteger(H)&&H>=0&&H<=4294967295?H:L;if(D.phaseSlotRefinementSelected&&(!Number.isInteger(R)||R<0||B<=R))throw TypeError(`Refined particle continuation requires an advancing topology epoch`);let Ee=O?`${O?.identityRevision||s?.identityRevision||a?.identityRevision||`particle-identity`}:ss-topology:${y.nextStep}`:s?.identityRevision||a?.identityRevision||null,U=g===!0?null:Hn({sourceSphUpload:s,device:b,nextParticleCount:j,nextStorageGeneration:he,nextTopologyEpoch:B,nextIdentityRevision:Ee}),De=D.phaseSlotRefinementSelected?`phase-slot-refinement`:D.vaporAerosolExchangeSelected?`vapor-aerosol-exchange`:ie?`sph-phase-carrier-transfer`:O?`schroeder-particle-storage-materialization`:null,Oe=D.vaporAerosolExchangeSelected?`exchange-mechanics-refresh`:O?`schroeder-particle-storage-materialization`:te.mechanicsBuffer?`mechanics-constitutive-refresh`:ie?`sph-phase-carrier-transfer`:null,W={residentProductMass:le,sphParticleUpload:{schema:i,status:`webgpu-uploaded`,sourceSchema:a.schema,sourceStage:De,particleCount:j,storageGeneration:he,bufferFamilyGeneration:he,bufferFamilyGenerationStatus:he==null?`resident-particle-buffer-family-generation-rejected-source-mismatch`:`resident-particle-buffer-family-generation-advanced`,physicsTick:ye,physicsSubstep:xe,positionEpoch:L,topologyEpoch:B,chartEpoch:Ce,levelEpoch:V,supportEpoch:Te,stateStrideBytes:a.stateStrideBytes,thermoStrideBytes:a.thermoStrideBytes,stateBufferByteLength:Math.max(Number(oe?.size)||0,j*(a.stateStrideBytes??re*Float32Array.BYTES_PER_ELEMENT)),thermoBufferByteLength:Math.max(Number(k?.size)||0,j*(a.thermoStrideBytes??x*Float32Array.BYTES_PER_ELEMENT)),identitySchema:O?.identitySchema||s?.identitySchema||`peercompute.ulg.sph-gpu-particle-identity-buffer.v0`,identityStrideBytes:O?.identityStrideBytes||s?.identityStrideBytes||T*Uint32Array.BYTES_PER_ELEMENT,identityBufferByteLength:j*(O?.identityStrideBytes||s?.identityStrideBytes||T*Uint32Array.BYTES_PER_ELEMENT),identityRequired:ce,identityRevision:Ee,phaseCarrierPlan:s?.phaseCarrierPlan?{...s.phaseCarrierPlan}:a?.phaseCarrierPlan?{...a.phaseCarrierPlan}:null,...s?.aerosolFamily?{aerosolFamily:s.aerosolFamily}:{},stateBuffer:oe,thermoBuffer:k,identityBuffer:se,...U||{},renderDomainKeys:{...O?.renderDomainKeys||s?.renderDomainKeys||a?.renderDomainKeys||{}},materialPropertyBankWarmInputBuffer:s?.materialPropertyBankWarmInputBuffer??null,materialPropertyBankParticleSizeBuffer:s?.materialPropertyBankParticleSizeBuffer??null,materialPropertyBankWarmInputRowCount:s?.materialPropertyBankWarmInputRowCount??0,materialPropertyBankParticleSizeRowCount:s?.materialPropertyBankParticleSizeRowCount??0,ownsStateBuffer:!0,ownsThermoBuffer:D.thermoSource!==`source-thermo-buffer`,ownsIdentityBuffer:!!se&&(O?.identityBuffer?!0:de),identityOwnership:se?O?.identityBuffer?`owned-materialized-topology-output`:de?`owned-source-to-continuation-transfer`:ue?`deferred-source-to-continuation-transfer`:`borrowed-external-identity-buffer`:`legacy-no-identity-buffer`,ownsMaterialPropertyBankWarmInputBuffer:!1,ownsMaterialPropertyBankParticleSizeBuffer:!1,slot:y.nextSlot,sourceSlot:y.sourceSlot,nextSlot:y.nextSlot,step:y.nextStep,time:y.nextTime,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},mlsMpmParticleUpload:{schema:n,status:`webgpu-uploaded`,sourceSchema:o.schema,sourceStage:Oe,particleCount:j,storageGeneration:he,bufferFamilyGeneration:he,bufferFamilyGenerationStatus:he==null?`resident-particle-buffer-family-generation-rejected-source-mismatch`:`resident-particle-buffer-family-generation-advanced`,physicsTick:ye,physicsSubstep:xe,positionEpoch:L,topologyEpoch:B,chartEpoch:Ce,levelEpoch:V,supportEpoch:Te,mechanicsStrideBytes:o.mechanicsStrideBytes,phaseCarrierPlan:c?.phaseCarrierPlan?{...c.phaseCarrierPlan}:o?.phaseCarrierPlan?{...o.phaseCarrierPlan}:a?.phaseCarrierPlan?{...a.phaseCarrierPlan}:null,mechanicsBufferByteLength:Math.max(Number(A?.size)||0,j*(o.mechanicsStrideBytes??ae*Float32Array.BYTES_PER_ELEMENT)),mechanicsBuffer:A,materialPropertyBankWarmInputBuffer:c?.materialPropertyBankWarmInputBuffer??null,materialPropertyBankParticleSizeBuffer:c?.materialPropertyBankParticleSizeBuffer??null,materialPropertyBankWarmInputRowCount:c?.materialPropertyBankWarmInputRowCount??0,materialPropertyBankParticleSizeRowCount:c?.materialPropertyBankParticleSizeRowCount??0,ownsMechanicsBuffer:!0,ownsMaterialPropertyBankWarmInputBuffer:!1,ownsMaterialPropertyBankParticleSizeBuffer:!1,slot:y.nextSlot,sourceSlot:y.sourceSlot,nextSlot:y.nextSlot,step:y.nextStep,time:y.nextTime,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}};g!==!0&&!zn(W.sphParticleUpload)&&E(W.sphParticleUpload);let ke=null,G=null;try{if(de&&Object.isFrozen(s))throw TypeError(`Identity ownership transfer requires a mutable source SPH upload descriptor`);C!==!0&&(ke=Wn({sourceSphUpload:s,sourceMlsMpmUpload:c,targetSphUpload:W.sphParticleUpload,targetMlsMpmUpload:W.mlsMpmParticleUpload}),g!==!0&&(G=Un({sourceSphUpload:s,targetSphUpload:W.sphParticleUpload}))),de&&(s.ownsIdentityBuffer=!1,s.identityOwnership=`transferred-to-next-resident-continuation`)}catch(e){try{de&&(s.ownsIdentityBuffer=fe.ownsIdentityBuffer,s.identityOwnership=fe.identityOwnership)}catch{}try{G?.rollback?.()}catch{}try{ke?.rollback?.()}catch{}throw e}return D.phaseSlotRefinementSelected&&e.phaseSlotOwnershipRollbacks.set(t.phaseSlotRefinementStep,()=>{ke?.rollback?.(),G?.rollback?.(),de&&(s.ownsIdentityBuffer=fe.ownsIdentityBuffer,s.identityOwnership=fe.identityOwnership,W.sphParticleUpload.ownsIdentityBuffer=!1,W.sphParticleUpload.identityOwnership=`rolled-back-phase-slot-continuation`)}),W}async function Kn(t,n){let r=await e(()=>import(`./sphMlsMpmPostMechanicsClosure-CZYqzF4t.js`),[],import.meta.url),i=await e(()=>import(`./sphGpuBuffers-l9Gn96cO.js`),[],import.meta.url),a=r.resolveMlsMpmChainPrivateSource(n),{device:o,sphParticleState:s,mlsMpmParticleState:c,sphParticleUpload:l,mlsMpmParticleUpload:u}=a;if(!s||!c)throw TypeError(`Private chain lost its captured host descriptors`);let d=(e,t)=>{if(!Number.isInteger(e)||e<0||e>=4294967295)throw RangeError(`Private chain ${t} exhausted`);return e+1},f=l.slot??0,p=Gn(t,{postMechanicsClosure:n,privateChainFamily:a.particleFamily,device:o,sphParticleState:s,mlsMpmParticleState:c,sphParticleUpload:l,mlsMpmParticleUpload:u,thermalStep:n.thermalStep,reactionStep:n.reactionStep,phaseCarrierTransferStep:n.phaseCarrierTransferStep,mechanicsRefreshStep:n.mechanicsRefreshStep,replaceDispersedMediumOptics:!0,mergedResidentProductMass:a.residentProductMass,deferIdentityOwnershipTransfer:!0,continuationIdentity:{physicsTick:l.physicsTick,physicsSubstep:d(l.physicsSubstep,`substep`),storageGeneration:d(l.storageGeneration,`storage generation`),positionEpoch:d(l.positionEpoch,`position epoch`),levelEpoch:d(l.levelEpoch,`level epoch`),supportEpoch:d(l.supportEpoch,`support epoch`)},particlePingPong:{sourceSlot:f,nextSlot:+(f===0),nextStep:s.step??0,nextTime:s.time??0}});if(!p)throw TypeError(`Private chain has no complete retained particle family`);let m=r.claimMlsMpmChainPrivateContinuation(n,{nextParticleUploads:p}),h=null,g=null,_=!1,v=()=>{if(!h)throw TypeError(`Private chain retirement requires the owning batch fence`);return g||=r.retireMlsMpmPostMechanicsClosureOutputsAfter(n,{after:h}).then(()=>i.retireSphExactMassChainPrivateContinuation({closure:n,claim:m,nextParticleUploads:p,queueOrdered:_})).catch(e=>{throw g=null,e}),g};await i.bindSphExactMassChainPrivateContinuation({closure:n,claim:m,nextParticleUploads:p,retireOwner:v});let y=(e,t)=>({...e,...Object.fromEntries([`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`].map(e=>[e,t[e]])),step:e.step??0,time:e.time??0});return Object.freeze({schema:`peercompute.ulg.mls-mpm-private-chain-continuation.v1`,status:`private-chain-awaiting-batch-admission`,residentContinuationReady:!1,pendingBatchAdmission:!0,nextParticleUploads:p,claim:m,clock:a.clock,sphParticleState:y(s,p.sphParticleUpload),mlsMpmParticleState:y(c,p.mlsMpmParticleUpload),releaseImmediatePredecessor(){return i.releaseSphExactMassChainImmediatePredecessor({closure:n,claim:m,nextParticleUploads:p})},retire(e,{queueOrdered:t=!1}={}){if(!e||typeof e.then!=`function`)throw TypeError(`Private chain retirement requires a batch completion promise`);return g||(h=e,_=t===!0),v()}})}function $(e,t,n=Error){let r=new n(e);return r.code=`ERR_SPH_REACTION_PLACEMENT_CONTINUATION_${t}`,r}function qn(e,{device:t,reactionStep:n,sphParticleState:r,mlsMpmParticleState:i,sphParticleUpload:a,mlsMpmParticleUpload:o,placementArtifact:s=(n?.result||n)?.reactionSummary?.reactionProductPlacementSubmissionArtifact??null,positionEpochFloorReceipt:c=(n?.result||n)?.reactionPlacementPositionEpochFloorReceipt??null,sourceSlot:l=a?.slot??o?.slot??0,dt:u=0}={}){if(!t?.queue||typeof t.queue.onSubmittedWorkDone!=`function`)throw $(`reaction placement continuation adoption requires a queue-fence-capable WebGPU device`,`DEVICE`,TypeError);let d=n?.result||n||null;if(d?.schema!==`peercompute.ulg.sph-gpu-reaction-step.v0`||d.backend!==`webgpu`||d.status!==`reaction-step-executed`||d.readbackMode!==e.NO_FULL_READBACK_MODE||d.retainedOutputParticleBuffers!==!0)throw $(`continuation adoption requires an exact retained no-readback WebGPU reaction result`,`RESULT`);if(d.reactionPlacementPositionEpochFloorReceipt!==c||d.canonicalReactionPlacementSourceFamily!==!0||d.reactionPlacementDestinationOwnershipTransferred!==!0||d.reactionPlacementDestinationReturnScheduled===!0||typeof d.destroyOutputParticleBuffers!=`function`)throw $(`reaction result does not carry a live transferred placement-destination owner`,`OWNERSHIP`);let f=Number(r?.particleCount);if(!Number.isInteger(f)||f<1||i?.particleCount!==f||a?.status!==`webgpu-uploaded`||o?.status!==`webgpu-uploaded`||a.particleCount!==f||o.particleCount!==f)throw $(`source particle upload family is incomplete or internally misaligned`,`SOURCE_LINEAGE`);let p=I(s),m=!!(s&&Object.isFrozen(s)&&s.schema===`peercompute.ulg.schroeder-spatial-reaction-product-placement-submission-artifact.v3`&&s.status===`schroeder-spatial-reaction-product-placement-gpu-resident-submitted`&&s.submitPerformed===!0&&s.gpuResident===!0&&s.submissionAuthenticated===!0&&s.destinationSafetyAuthenticated===!0&&s.placementOutcomeObserved===!1&&s.transactionalPublicationGateEncoded===!0&&s.transactionalTerminalSealEncoded===!0&&s.transactionalFailClosedRecoveryEncoded===!0&&s.transactionalAuxiliaryMaterializationEncoded===!0&&s.destinationPublicationMode===`gpu-terminal-safe-placed-or-exact-pre-reaction-fallback`&&s.positionMayChange===!0&&s.topologyMayChange===!0&&s.placementSourceFamily&&s.authority);if(!p&&!m)throw $(`continuation adoption requires the exact submitted reaction-placement artifact`,`ARTIFACT`);let h=s.placementSourceFamily??null,g=h?.ancestorPublicGeneration??null;if(!ge(c,{device:t,ancestorPublicGeneration:g}))throw $(`continuation adoption requires the exact authenticated placement position-epoch floor`,`POSITION_EPOCH`);if(d.canonicalReactionPlacementGenerationId!==h.generationId||d.canonicalReactionPlacementAncestorGenerationId!==h.ancestorPublicGenerationId)throw $(`reaction result does not identify the submitted placement lineage`,`SOURCE_LINEAGE`);if(!(d.stateBuffer===s.placedDestinationStateBuffer&&d.thermoBuffer===s.placedDestinationThermoBuffer&&d.mechanicsBuffer===s.placedDestinationMechanicsBuffer&&d.stateBuffer===h.placedDestinationStateBuffer&&d.thermoBuffer===h.placedDestinationThermoBuffer&&d.mechanicsBuffer===h.placedDestinationMechanicsBuffer))throw $(`reaction result buffers do not match the exact placed destination family`,`DESTINATION_IDENTITY`);let _=a?.identityBuffer??null;if(h.particleCount!==f||h.identityBuffer!==_||g?.source?.sourceStateBuffer!==a.stateBuffer)throw $(`source particle uploads do not match the placement ancestor and stable identity lineage`,`SOURCE_LINEAGE`);let v=[d.stateBuffer,d.thermoBuffer,d.mechanicsBuffer,a.stateBuffer,a.thermoBuffer,_,o.mechanicsBuffer].filter(Boolean);if(h.deviceId!==P(t)||s.authority?.deviceId!==P(t)||v.some(e=>F(e)!==t))throw $(`placement continuation buffers or lineage belong to another WebGPU device`,`DEVICE_MISMATCH`);if(c.destinationStorageGeneration!==h.placedDestinationStorageGeneration||!Number.isInteger(c.positionEpochFloor)||c.positionEpochFloor<0)throw $(`placement continuation storage or position identity is inconsistent`,`IDENTITY`);let y=e.reactionOutputComponentMutations(d);if(y.state!==!0||y.thermo!==!0||y.mechanics!==!0)throw $(`retained reaction result does not authorize all placed destination components`,`MUTATION_AUTHORITY`);let b=Number(r.step??0),x=Number(r.time??0),S=Number(u),C=+(l===1),w=Gn(e,{sphParticleState:r,mlsMpmParticleState:i,sphParticleUpload:a,mlsMpmParticleUpload:o,g2pReconstruction:null,reactionStep:d,particlePingPong:{sourceSlot:C,nextSlot:+(C===0),step:Number.isFinite(b)?b:0,nextStep:(Number.isFinite(b)?b:0)+1,time:Number.isFinite(x)?x:0,nextTime:(Number.isFinite(x)?x:0)+(Number.isFinite(S)?S:0)},device:t,continuationIdentity:{storageGeneration:c.destinationStorageGeneration,positionEpoch:c.positionEpochFloor}});if(w?.sphParticleUpload?.stateBuffer!==d.stateBuffer||w.sphParticleUpload.thermoBuffer!==d.thermoBuffer||w.mlsMpmParticleUpload?.mechanicsBuffer!==d.mechanicsBuffer||w.sphParticleUpload.identityBuffer!==_)throw $(`retained placement destination could not produce one exact particle upload family`,`UPLOAD_FAMILY`);let T=null,E={schema:e.ULG_SPH_REACTION_PLACEMENT_CONTINUATION_ADOPTION_SCHEMA,status:`sph-reaction-placement-continuation-adopted`,ready:!0,authenticated:!0,deviceId:P(t),particleCount:f,placementArtifact:s,positionEpochFloorReceipt:c,sourceFamily:h,ancestorPublicGeneration:g,stateBuffer:d.stateBuffer,thermoBuffer:d.thermoBuffer,mechanicsBuffer:d.mechanicsBuffer,identityBuffer:_,storageGeneration:c.destinationStorageGeneration,positionEpoch:c.positionEpochFloor,sphParticleUpload:w.sphParticleUpload,mlsMpmParticleUpload:w.mlsMpmParticleUpload,fullParticleReadbackPerformed:!1,releaseAfterSubmittedWork({after:n=null}={}){if(T)return T;let r=n??t.queue.onSubmittedWorkDone();if(!r?.then)throw $(`placement continuation release requires an exact submitted-work fence`,`RELEASE_FENCE`,TypeError);T=Promise.resolve(r).then(e=>{if(e!==!0&&e!==void 0)throw $(`placement continuation release fence was not confirmed`,`RELEASE_FENCE`);return d.destroyOutputParticleBuffers()}).then(t=>{if(t!==!0)throw $(`reaction placement destination owner did not confirm release`,`RELEASE_OWNER`);w.sphParticleUpload.ownsIdentityBuffer===!0&&_&&(_.destroy?.(),w.sphParticleUpload.ownsIdentityBuffer=!1,w.sphParticleUpload.identityOwnership=`released-with-placement-continuation-owner`);let n=new Set;for(let e of[w.sphParticleUpload,w.mlsMpmParticleUpload])for(let t of wn){let r=e[t.buffer]??null;e[t.owns]!==!0||!r||(n.has(r)||(r.destroy?.(),n.add(r)),e[t.owns]=!1)}let r=e.reactionPlacementContinuationAdoptionRecords.get(E);return r&&(r.released=!0),!0});let i=e.reactionPlacementContinuationAdoptionRecords.get(E);return i&&(i.releaseScheduled=!0,i.releasePromise=T),T}};return Object.freeze(E),e.reactionPlacementContinuationAdoptionRecords.set(E,{device:t,result:d,placementArtifact:s,positionEpochFloorReceipt:c,sourceFamily:h,nextParticleUploads:w,releaseScheduled:!1,releasePromise:null,released:!1}),E}function Jn(e,t,{device:n=null}={}){let r=e.reactionPlacementContinuationAdoptionRecords.get(t);return!!(r&&Object.isFrozen(t)&&t.schema===e.ULG_SPH_REACTION_PLACEMENT_CONTINUATION_ADOPTION_SCHEMA&&t.ready===!0&&t.authenticated===!0&&(!n||r.device===n)&&t.deviceId===P(r.device)&&t.placementArtifact===r.placementArtifact&&t.positionEpochFloorReceipt===r.positionEpochFloorReceipt&&t.sourceFamily===r.sourceFamily&&t.sphParticleUpload===r.nextParticleUploads.sphParticleUpload&&t.mlsMpmParticleUpload===r.nextParticleUploads.mlsMpmParticleUpload&&t.stateBuffer===t.sphParticleUpload.stateBuffer&&t.thermoBuffer===t.sphParticleUpload.thermoBuffer&&t.mechanicsBuffer===t.mlsMpmParticleUpload.mechanicsBuffer)}function Yn(e,t){let n=e.reactionPlacementContinuationAdoptionRecords.get(t);if(!n)throw $(`unknown or structurally copied placement continuation adoption`,`BRAND`);return Object.freeze({schema:`peercompute.ulg.sph-reaction-placement-continuation-adoption-liveness.v1`,status:n.released?`sph-reaction-placement-continuation-released`:n.releaseScheduled?`sph-reaction-placement-continuation-release-scheduled`:`sph-reaction-placement-continuation-live`,live:!n.releaseScheduled&&!n.released,releaseScheduled:n.releaseScheduled,released:n.released,releasePromise:n.releasePromise})}export{tt as A,on as C,Zt as D,ln as E,Be as M,it as O,Sn as S,Cn as T,Yn as _,Gn as a,Xt as b,Kn as c,Fn as d,kn as f,Vn as g,Bn as h,qn as i,Le as j,et as k,Pn as l,Rn as m,Dn as n,Ln as o,An as p,En as r,In as s,Tn as t,Jn as u,Wn as v,un as w,Yt as x,Un as y};
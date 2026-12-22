import{J as e,Ot as t,mr as n,q as r}from"./src-DA092PIt.js";import{Cr as i,Er as a,Fr as o,Mr as s,Or as c,_r as l,br as u,jr as d,kr as f,wr as p,xr as m,yr as h}from"./wgsl-D9x7bAPf.js";import{B as g,Cn as _,D as v,M as y,N as b,On as x,R as S,Sn as C,bn as w,cn as T,ct as E,dn as ee,it as te,kn as D,ln as ne,lt as O,nt as k,ot as re,st as ie,un as ae,v as oe,xt as A,yn as j,z as M}from"./sphGpuBuffers-CALn-m84.js";import{a as N,c as P,i as se,o as F}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{C as ce,T as le,c as I,d as ue,f as de,k as fe,n as pe,u as L,w as me}from"./webgpuComputeLayout-DJ1yNp0p.js";import{n as he}from"./sphGpuReadbackTelemetry-C5LssH1n.js";import{d as ge}from"./sphAerosolParcelGpu-BkiEu6fT.js";import{C as R}from"./schroederSpatialReactionPlacementEpochGpu-Pkm7gbpe.js";import{c as _e}from"./schroederSpatialReactionProductPlacementGpu-BdazK8MQ.js";const ve=p.singleCompactCondensateCarrierLowerBound,ye=`collective-dispersed-medium-optical-route-ready`,be=new Map(Object.entries(p).map(([e,t])=>[t,i[e]]));new Map([...be.entries()].map(([e,t])=>[t,e]));function xe(e,t){let n=String(e??``).trim().toLowerCase();if(!n)throw TypeError(`${t} must be a non-empty string`);return n}function z(e,t){let n=xe(e,t);return n===`vapor`?`gas`:n}function B(e={}){let t=String(e.closureModel??``).trim(),n=Number(e.closureModelId);if(t){let e=be.get(t);if(Number.isFinite(n)&&e!==n)throw RangeError(`closureModel and closureModelId identify different morphology models`);return t}if(e.closureModelId!=null){if(!Number.isFinite(n))throw RangeError(`closureModelId must identify a ready morphology model`);for(let[e,t]of be)if(t===n)return e;throw RangeError(`closureModelId must identify a ready morphology model`)}return ve}function Se(e){let t=be.get(e);if(!Number.isInteger(t)||t<=0)throw RangeError(`collective optical route closureModel ${JSON.stringify(e)} is not a ready morphology model`);return t}function V(e){return`${e.length}:${e}`}function Ce(e={}){let t=xe(e.material,`material`),n=z(e.condensedPhase,`condensedPhase`),r=z(e.vaporPhase,`vaporPhase`),i=B(e),a=Se(i),o=w(n),s=w(r);if(![j.solid,j.liquid].includes(o))throw RangeError(`condensedPhase must resolve to a solid or liquid GPU phase`);if(s!==j.gas)throw RangeError(`vaporPhase must resolve to the gas GPU phase`);for(let[t,n]of[[`condensedPhaseId`,o],[`vaporPhaseId`,s]])if(e[t]!=null&&Number(e[t])!==n)throw RangeError(`${t} contradicts its canonical phase name`);if(e.materialId!=null&&Number(e.materialId)!==C(t))throw RangeError(`materialId contradicts the canonical material key`);return{material:t,condensedPhase:n,condensedPhaseId:o,vaporPhase:r,vaporPhaseId:s,closureModel:i,closureModelId:a}}function we(e={}){let t=Ce(e);return[`collective-dispersed-medium`,`material=${V(t.material)}`,`condensed=${V(t.condensedPhase)}`,`vapor=${V(t.vaporPhase)}`,`closure=${V(t.closureModel)}`].join(`|`)}function H(e={}){let t=we(e),n=Math.fround(_({collectiveOpticalRouteKey:t}));if(!Number.isInteger(n)||n<=0||Math.fround(n)!==n)throw RangeError(`collective optical route id must be an exact positive f32 integer`);return n}function Te(e={}){let t=Ce(e),n=we(t),r=H(t);for(let[t,i]of[[`routeKey`,n],[`surfaceIdentityKey`,n],[`routeId`,r],[`opticalStateId`,r]])if(e[t]!=null&&e[t]!==i)throw RangeError(`${t} contradicts the canonical collective route identity`);if(e.schema!=null&&e.schema!==`peercompute.ulg.sph-collective-dispersed-medium-optical-route.v0`)throw RangeError(`schema contradicts the canonical collective route schema`);if(e.status!=null&&e.status!==`collective-dispersed-medium-optical-route-ready`)throw RangeError(`status contradicts the canonical collective route status`);for(let[n,r]of[[`phase`,t.condensedPhase],[`dispersedPhase`,t.condensedPhase],[`phaseId`,t.condensedPhaseId],[`dispersedPhaseId`,t.condensedPhaseId]])if(e[n]!=null&&(typeof r==`string`?z(e[n],n)!==r:Number(e[n])!==r))throw RangeError(`${n} contradicts the canonical condensed phase`);if(e.opticalState!=null&&(!e.opticalState||typeof e.opticalState!=`object`||Array.isArray(e.opticalState)||e.opticalState.collectiveOpticalRouteKey!==n||_(e.opticalState)!==r))throw RangeError(`opticalState contradicts the canonical collective route identity`);let i=String(e.material).trim(),a=String(e.renderKey??i).trim()||i,o=Object.freeze({collectiveOpticalRouteKey:n});return Object.freeze({schema:`peercompute.ulg.sph-collective-dispersed-medium-optical-route.v0`,status:ye,routeKey:n,routeId:r,opticalStateId:r,material:i,materialId:C(i),condensedPhase:t.condensedPhase,condensedPhaseId:t.condensedPhaseId,vaporPhase:t.vaporPhase,vaporPhaseId:t.vaporPhaseId,closureModel:t.closureModel,closureModelId:t.closureModelId,phase:t.condensedPhase,phaseId:t.condensedPhaseId,dispersedPhase:t.condensedPhase,dispersedPhaseId:t.condensedPhaseId,renderKey:a,surfaceIdentityKey:n,opticalState:o,properties:e.properties??null})}4*Math.PI/3,Object.freeze([`condensedDensityKgPerM3`,`scatteringEfficiencyQsca`,`absorptionEfficiencyQabs`,`asymmetryFactorG`,`effectiveRadiusM`,`relativeRefractiveIndexN`,`relativeExtinctionCoefficientK`,`largeSizeRayAsymmetryFactorG`,`referenceWavelengthM`]);const Ee=new Set([`blocked`,`evidence-only`,`model-unvalidated`,`reduced-estimate`,`reference-fallback`,`unvalidated`]),De=new Map([[p.blocked,i.blocked],[p.singleCompactCondensateCarrierLowerBound,i.singleCompactCondensateCarrierLowerBound],[p.monodisperseRadius,i.monodisperseRadius],[p.singleCompactSphereComplexIndex,i.singleCompactSphereComplexIndex]]),Oe=new Map([...De.entries()].map(([e,t])=>[t,e]));function ke(e,t){let n=Number(e),r=Math.fround(n);if(!Number.isFinite(n)||!Number.isFinite(r))throw RangeError(`${t} must be representable as a finite f32`);return r}function U(e,t){let n=ke(e,t);if(n<0)throw RangeError(`${t} must be nonnegative`);return n===0?0:n}function W(e,t,{positive:n=!0}={}){let r=Number(e),i=+!!n;if(!Number.isInteger(r)||r<i||r>16777215||Math.fround(r)!==r)throw RangeError(`${t} must be an ${n?`positive`:`nonnegative`} exact f32 integer`);return r}function Ae(e,t){if(e!=null&&e!==!1)throw RangeError(`${t} must be exactly false when present`)}function G(e,t,n=new Set){if(!(!e||typeof e!=`object`)){if(n.has(e))throw TypeError(`${t} must not contain cycles`);n.add(e);for(let[r,i]of Object.entries(e)){let e=`${t}.${r}`;if(r===`scientificValidation`&&Ae(i,e),r===`status`&&i!=null&&!Ee.has(i))throw RangeError(`${e} must be explicitly unvalidated`);i&&typeof i==`object`&&G(i,e,n)}n.delete(e)}}function je(e,t){if(e==null)return null;if(!e||typeof e!=`object`||Array.isArray(e))throw TypeError(`${t} must be an object`);if(G(e,t),e.blockers!=null&&!Array.isArray(e.blockers))throw TypeError(`${t}.blockers must be an array`);return e}function Me({dispersedMaterialId:e,vaporPhaseId:t,condensedPhaseId:n}){return`${e}|${t}|${n}`}function Ne({dispersedMaterialId:e,vaporPhaseId:t,condensedPhaseId:n,morphologyModelId:r}){return`${Me({dispersedMaterialId:e,vaporPhaseId:t,condensedPhaseId:n})}|${r}`}function K(e,t){let n=h,r=t*12,i=e[r+n.morphologyModelId];return Object.freeze({rowIndex:t,rowOffset:r,dispersedMaterialId:e[r+n.dispersedMaterialId],vaporPhaseId:e[r+n.vaporPhaseId],condensedPhaseId:e[r+n.condensedPhaseId],opticalStateId:e[r+n.opticalStateId],morphologyModelId:i,morphologyModel:Oe.get(i)??p.blocked,status:e[r+n.status],condensedDensityKgPerM3:e[r+n.condensedDensityKgPerM3],scatteringEfficiencyQsca:e[r+n.scatteringEfficiencyQsca],relativeRefractiveIndexN:e[r+n.relativeRefractiveIndexN],absorptionEfficiencyQabs:e[r+n.absorptionEfficiencyQabs],relativeExtinctionCoefficientK:e[r+n.relativeExtinctionCoefficientK],asymmetryFactorG:e[r+n.asymmetryFactorG],largeSizeRayAsymmetryFactorG:e[r+n.largeSizeRayAsymmetryFactorG],effectiveRadiusM:e[r+n.effectiveRadiusM],referenceWavelengthM:e[r+n.referenceWavelengthM]})}function q(e,t,n){if(e.routeIdentityKind===`closure-table-local-numeric-route`){if(e.routeSchema!==null||e.routeId!==null||e.material!==null||e.vaporPhase!==null||e.condensedPhase!==null||e.routeKey!==e.closureIdentityKey)throw RangeError(`dispersed-medium optical closure metadata row ${n} has an inconsistent local route identity`);return}if(e.routeIdentityKind!==`canonical-collective-optical-route`)throw RangeError(`dispersed-medium optical closure metadata row ${n} has an unknown route identity kind`);let r=Te({schema:e.routeSchema,status:ye,material:e.material,materialId:t.dispersedMaterialId,condensedPhase:e.condensedPhase,condensedPhaseId:t.condensedPhaseId,vaporPhase:e.vaporPhase,vaporPhaseId:t.vaporPhaseId,closureModelId:t.morphologyModelId,routeKey:e.routeKey,routeId:e.routeId,opticalStateId:t.opticalStateId});if(e.routeSchema!==r.schema||e.routeId!==r.routeId||t.opticalStateId!==r.opticalStateId)throw RangeError(`dispersed-medium optical closure metadata row ${n} has an inconsistent canonical route identity`)}function Pe(e){if(e?.schema!==`peercompute.ulg.sph-dispersed-medium-optical-closure-table.v0`)throw TypeError(`expected a dispersed-medium optical closure table`);if(!(e.rows instanceof Float32Array))throw TypeError(`dispersed-medium optical closure rows must be a Float32Array`);if(e.version!==1||e.propertySchema!==`peercompute.ulg.sph-dispersed-medium-optical-closure-property.v0`||!Number.isSafeInteger(e.rowCount)||e.rowCount<0||e.routeCount!==e.rowCount||e.rowStrideFloats!==12||e.rowStrideBytes!==l||e.rows.length!==e.rowCount*12||e.bufferByteLength!==e.rows.byteLength)throw RangeError(`dispersed-medium optical closure table does not exactly fill its ABI layout`);if(e.rowLayout!==u&&(!Array.isArray(e.rowLayout)||e.rowLayout.length!==u.length||e.rowLayout.some((e,t)=>e!==u[t])))throw RangeError(`dispersed-medium optical closure row layout is not canonical`);if(!Array.isArray(e.metadata)||e.metadata.length!==e.rowCount)throw RangeError(`dispersed-medium optical closure metadata must align exactly with rows`);let t=e.rowCount===0?`dispersed-medium-optical-closure-table-empty`:`dispersed-medium-optical-closure-table-ready`;if(e.status!==t||e.routeLookup!==`exact-dispersed-material-vapor-phase-condensed-phase-linear-scan`||e.massAuthority!==`already-conserved-dispersed-condensed-mass`||e.saturationMassInference!==!1||e.scientificValidation!==!1)throw RangeError(`dispersed-medium optical closure table authority metadata is inconsistent`);let n=new Set,r=new Set,a=[],o=0,s=0;for(let t=0;t<e.rowCount;t+=1){let c=K(e.rows,t);if(W(c.dispersedMaterialId,`closure row ${t} dispersedMaterialId`),W(c.vaporPhaseId,`closure row ${t} vaporPhaseId`),W(c.condensedPhaseId,`closure row ${t} condensedPhaseId`),c.vaporPhaseId===c.condensedPhaseId)throw RangeError(`closure row ${t} phase route must be distinct`);W(c.opticalStateId,`closure row ${t} opticalStateId`);let l=Me(c);if(n.has(l))throw RangeError(`duplicate dispersed-medium optical closure route ${l}`);if(r.has(c.opticalStateId))throw RangeError(`duplicate dispersed-medium opticalStateId ${c.opticalStateId}`);n.add(l),r.add(c.opticalStateId);let u=e.metadata[t],d=Ne(c);if(u?.rowIndex!==t||u.lookupKey!==l||u.closureIdentityKey!==d||typeof u.routeKey!=`string`||u.routeKey.length===0||u.dispersedMaterialId!==c.dispersedMaterialId||u.vaporPhaseId!==c.vaporPhaseId||u.condensedPhaseId!==c.condensedPhaseId||u.opticalStateId!==c.opticalStateId||u.morphologyModelId!==c.morphologyModelId||u.morphologyModel!==c.morphologyModel||u.status!==c.status||u.scientificValidation!==!1)throw RangeError(`dispersed-medium optical closure metadata row ${t} is inconsistent`);if(q(u,c,t),je(u.provenance,`dispersed-medium optical closure metadata row ${t}.provenance`),!Oe.has(c.morphologyModelId))throw RangeError(`closure row ${t} has invalid morphology model id`);if(c.status===m.blocked){for(let e of[c.condensedDensityKgPerM3,c.scatteringEfficiencyQsca,c.absorptionEfficiencyQabs,c.asymmetryFactorG,c.effectiveRadiusM,c.referenceWavelengthM])if(e!==0)throw RangeError(`blocked closure row ${t} must have zero physical lanes`);s+=1;continue}if(c.status!==m.ready)throw RangeError(`closure row ${t} has invalid status`);if(c.morphologyModelId!==i.singleCompactCondensateCarrierLowerBound&&c.morphologyModelId!==i.monodisperseRadius&&c.morphologyModelId!==i.singleCompactSphereComplexIndex)throw RangeError(`ready closure row ${t} has invalid morphology`);if(!(c.condensedDensityKgPerM3>0))throw RangeError(`ready closure row ${t} requires positive density`);if(c.morphologyModelId===i.singleCompactSphereComplexIndex){if(!(c.relativeRefractiveIndexN>0))throw RangeError(`closure row ${t} relative refractive index must be positive`);if(U(c.relativeExtinctionCoefficientK,`closure row ${t} relative extinction coefficient`),!Number.isFinite(c.largeSizeRayAsymmetryFactorG)||Math.abs(c.largeSizeRayAsymmetryFactorG)>1)throw RangeError(`closure row ${t} large-size ray asymmetry must be in [-1, 1]`);if(!(c.referenceWavelengthM>0))throw RangeError(`closure row ${t} reference wavelength must be positive`)}else{if(U(c.scatteringEfficiencyQsca,`closure row ${t} scatteringEfficiencyQsca`),U(c.absorptionEfficiencyQabs,`closure row ${t} absorptionEfficiencyQabs`),!Number.isFinite(c.asymmetryFactorG)||Math.abs(c.asymmetryFactorG)>1)throw RangeError(`closure row ${t} asymmetry must be in [-1, 1]`);if(c.referenceWavelengthM!==0)throw RangeError(`closure row ${t} reserved lane must be zero`)}if(c.morphologyModelId===i.monodisperseRadius?!(c.effectiveRadiusM>0):c.effectiveRadiusM!==0)throw RangeError(`closure row ${t} has invalid radius authority`);o+=1,a.push(c.opticalStateId)}if(e.readyRowCount!==o||e.blockedRowCount!==s||o+s!==e.rowCount)throw RangeError(`dispersed-medium optical closure status counts are inconsistent`);if(a.sort((e,t)=>e-t),!Array.isArray(e.readyOpticalStateIds)||e.readyOpticalStateIds.length!==a.length||e.readyOpticalStateIds.some((e,t)=>e!==a[t]))throw RangeError(`dispersed-medium optical closure ready route identifiers are inconsistent`);return!0}const Fe=Object.freeze({STORAGE:globalThis.GPUBufferUsage?.STORAGE??128}),Ie=new WeakMap,Le=new WeakMap,Re=new WeakMap;function ze(e,t=new WeakSet){if(e==null||typeof e==`string`||typeof e==`number`||typeof e==`boolean`)return e;if(typeof e!=`object`)throw TypeError(`dispersed-medium closure metadata must contain immutable data values`);if(t.has(e))throw TypeError(`dispersed-medium closure metadata must not contain cycles`);t.add(e);let n=Array.isArray(e)?e.map(e=>ze(e,t)):Object.fromEntries(Object.keys(e).sort().map(n=>[n,ze(e[n],t)]));return t.delete(e),Object.freeze(n)}function Be(e){return Object.freeze(e.map(e=>Object.freeze({rowIndex:e.rowIndex,sourceIndex:e.sourceIndex,lookupKey:e.lookupKey,routeKey:e.routeKey,routeId:e.routeId,routeIdentityKind:e.routeIdentityKind,routeSchema:e.routeSchema,material:ze(e.material),vaporPhase:ze(e.vaporPhase),condensedPhase:ze(e.condensedPhase),closureIdentityKey:e.closureIdentityKey,dispersedMaterialId:e.dispersedMaterialId,vaporPhaseId:e.vaporPhaseId,condensedPhaseId:e.condensedPhaseId,opticalStateId:e.opticalStateId,morphologyModelId:e.morphologyModelId,morphologyModel:e.morphologyModel,status:e.status,statusReason:e.statusReason,provenance:ze(e.provenance),scientificValidation:!1})))}function Ve(e){Pe(e);let t=Object.freeze({schema:s,propertySchema:d,version:e.version,status:e.status,rowCount:e.rowCount,routeCount:e.routeCount,readyRowCount:e.readyRowCount,blockedRowCount:e.blockedRowCount,readyOpticalStateIds:Object.freeze([...e.readyOpticalStateIds]),rowStrideFloats:12,rowStrideBytes:l,rowLayout:u,bufferByteLength:e.bufferByteLength,rows:e.rows.slice(),metadata:Be(e.metadata),routeLookup:`exact-dispersed-material-vapor-phase-condensed-phase-linear-scan`,massAuthority:`already-conserved-dispersed-condensed-mass`,saturationMassInference:!1,scientificValidation:!1});return Pe(t),t}function He(e,t){if(!(e instanceof Float32Array)||!(t instanceof Float32Array)||e.length!==t.length)return!1;let n=new Uint32Array(e.buffer,e.byteOffset,e.length),r=new Uint32Array(t.buffer,t.byteOffset,t.length);for(let e=0;e<n.length;e+=1)if(n[e]!==r[e])return!1;return!0}function Ue(e,t){try{let n=Ve(t);return!!(n.version===e.version&&n.status===e.status&&n.rowCount===e.rowCount&&n.routeCount===e.routeCount&&n.readyRowCount===e.readyRowCount&&n.blockedRowCount===e.blockedRowCount&&n.rowStrideFloats===e.rowStrideFloats&&n.rowStrideBytes===e.rowStrideBytes&&n.bufferByteLength===e.bufferByteLength&&n.readyOpticalStateIds.length===e.readyOpticalStateIds.length&&n.readyOpticalStateIds.every((t,n)=>t===e.readyOpticalStateIds[n])&&He(n.rows,e.rows))}catch{return!1}}function We(e,t){return!!(e&&t===e.descriptor&&t.schema===`peercompute.ulg.sph-dispersed-medium-optical-closure-gpu-table.v0`&&t.status===`webgpu-uploaded`&&t.sourceSchema===`peercompute.ulg.sph-dispersed-medium-optical-closure-table.v0`&&t.buffer===e.buffer&&t.authority===e.authority&&t.rowCount===e.table.rowCount&&t.routeCount===e.table.routeCount&&t.readyRowCount===e.table.readyRowCount&&t.blockedRowCount===e.table.blockedRowCount&&t.rowStrideFloats===e.table.rowStrideFloats&&t.rowStrideBytes===e.table.rowStrideBytes&&t.bufferByteLength===e.table.bufferByteLength&&t.contentFingerprint===e.contentFingerprint&&t.ownsBuffer===!0&&t.destroyed!==!0)}function Ge(e){if(!e||e.destroyed)return!1;e.active=!1,e.destroyed=!0,e.destroyRequested=!1,e.ownsBuffer&&e.buffer.destroy?.();try{e.descriptor.destroyPending=!1}catch{}try{e.descriptor.destroyed=!0}catch{}return!0}function Ke(e,t,{label:n=`ulg-sph-dispersed-medium-optical-closure`}={}){if(!e?.createBuffer)throw TypeError(`dispersed-medium closure upload requires a WebGPU-like device`);let r=Ve(t);if(r.rowCount<=0||r.bufferByteLength<=0)throw RangeError(`dispersed-medium closure upload requires at least one closure row`);let i=null,a=null;try{if(i=e.createBuffer({label:n,size:r.bufferByteLength,usage:Fe.STORAGE,mappedAtCreation:!0}),typeof i?.getMappedRange!=`function`||typeof i?.unmap!=`function`)throw TypeError(`dispersed-medium closure upload requires mapped-at-creation initialization`);let t=i.getMappedRange(0,r.bufferByteLength);if(!(t instanceof ArrayBuffer)||t.byteLength!==r.bufferByteLength)throw TypeError(`dispersed-medium closure mapped range must cover the exact table`);new Uint8Array(t,0,r.bufferByteLength).set(new Uint8Array(r.rows.buffer,r.rows.byteOffset,r.rows.byteLength)),i.unmap();let o=se(i,e);if(F(o)!==e||Number(o.size)!==r.bufferByteLength||!Number.isInteger(Number(o.usage))||(Number(o.usage)&Fe.STORAGE)===0||Re.has(o))throw TypeError(`dispersed-medium closure upload requires one fresh exact same-device storage allocation`);let s=N(r.rows),c=Object.freeze({schema:`peercompute.ulg.sph-dispersed-medium-optical-closure-gpu-authority.v0`,status:`sph-dispersed-medium-optical-closure-gpu-authority-ready`,deviceId:P(e),rowCount:r.rowCount,routeCount:r.routeCount,readyRowCount:r.readyRowCount,blockedRowCount:r.blockedRowCount,rowStrideFloats:r.rowStrideFloats,rowStrideBytes:r.rowStrideBytes,bufferByteLength:r.bufferByteLength,contentFingerprint:s}),l={schema:`peercompute.ulg.sph-dispersed-medium-optical-closure-gpu-table.v0`,status:`webgpu-uploaded`,sourceSchema:r.schema,rowCount:r.rowCount,routeCount:r.routeCount,readyRowCount:r.readyRowCount,blockedRowCount:r.blockedRowCount,rowStrideFloats:r.rowStrideFloats,rowStrideBytes:r.rowStrideBytes,bufferByteLength:r.bufferByteLength,contentFingerprint:s,buffer:o,authority:c,ownsBuffer:!0,destroyPending:!1,destroyed:!1};return a={descriptor:l,authority:c,device:e,buffer:o,table:r,contentFingerprint:s,ownsBuffer:!0,active:!0,destroyed:!1,destroyRequested:!1,activeBorrowCount:0,deviceLost:!1},Ie.set(l,a),Le.set(c,a),Re.set(o,a),x(e,a,Ze),l}catch(e){a&&(Ie.delete(a.descriptor),Le.delete(a.authority),Re.delete(a.buffer),a.active=!1,a.destroyed=!0,a.destroyRequested=!1,a.ownsBuffer=!1);try{i?.destroy?.()}catch{}throw e}}function qe(e,t,{table:n=null}={}){let r=Ie.get(t);return!!(r&&r.descriptor===t&&r.authority===t.authority&&Le.get(t.authority)===r&&Re.get(t.buffer)===r&&Object.isFrozen(t.authority)&&t.authority.schema===`peercompute.ulg.sph-dispersed-medium-optical-closure-gpu-authority.v0`&&t.authority.status===`sph-dispersed-medium-optical-closure-gpu-authority-ready`&&r.device===e&&F(r.buffer)===e&&We(r,t)&&(n==null||Ue(r.table,n))&&r.active&&!r.destroyed&&!r.destroyRequested&&!r.deviceLost)}function Je(e,{device:t,table:n=null}={}){let r=Ie.get(e);if(!r||!qe(t,e,{table:n})||!r.active||r.destroyed||r.destroyRequested||r.deviceLost||F(r.buffer)!==t)throw TypeError(`dispersed-medium closure resolution requires one exact live GPU table authority`);return Object.freeze({buffer:r.buffer,table:Ve(r.table)})}function Ye(e,t,{table:n=null}={}){let r=Ie.get(t);if(!r||r.destroyRequested||!qe(e,t,{table:n})||!r.active||r.destroyed||r.destroyRequested||r.deviceLost)throw TypeError(`dispersed-medium closure borrow requires one live exact GPU table`);r.activeBorrowCount+=1;let i=!1;return()=>i?!1:(i=!0,r.activeBorrowCount=Math.max(0,r.activeBorrowCount-1),r.activeBorrowCount===0&&r.destroyRequested&&Ge(r),!0)}function Xe(e){let t=Ie.get(e);if(!t||t.descriptor!==e||t.destroyed||t.destroyRequested)return!1;if(t.activeBorrowCount>0){t.destroyRequested=!0;try{e.destroyPending=!0}catch{}return!0}return Ge(t)}function Ze(e){e.deviceLost=!0,Ge(e)}const Qe=`peercompute.ulg.sph-dispersed-medium-optics-producer-adoption-transaction.v0`,$e=Object.freeze({staticRows:`static-row-prefixes-v0`,dynamicRouteCatalog:`gpu-dynamic-route-catalog-v0`}),et=r.length,tt=e.length,nt=Float32Array.BYTES_PER_ELEMENT,rt=16*Uint32Array.BYTES_PER_ELEMENT,it=1145917264,at=Math.fround(1e-5),ot=Math.fround(1e-20),st=new WeakMap,ct=new WeakMap,lt=new WeakMap,ut=new WeakMap,dt=de({producerFamily:`sph-dispersed-medium-optics-producer-submitted-work`});function J(e){let t=Error(e);return t.code=`ERR_SPH_DISPERSED_MEDIUM_OPTICS_PRODUCER_ADOPTION_UNAUTHORIZED`,t}const Y=Object.freeze({COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64});function ft(e,t,n=4294967295){let r=Number(e);if(!Number.isSafeInteger(r)||r<=0||r>n)throw RangeError(`${t} must be an exact positive integer`);return r}function pt(e,t){let n=Number(e);if(!Number.isSafeInteger(n)||n<=0||n>16777215||Math.fround(n)!==n)throw RangeError(`${t} must be a positive exact-f32 integer`);return n}function mt(e,t,n){let r=ft(e,`${n} row count`)*ft(t,`${n} row stride`),i=r*nt;if(!Number.isSafeInteger(r)||r>4294967295||!Number.isSafeInteger(i))throw RangeError(`${n} byte length exceeds the addressable GPU range`);return i}function ht(e,t=null){let n=Number(e?.lineageCapacity),r=Number(t??e?.particleCapacity);if(!(e?.schema===`peercompute.ulg.sph-phase-carrier-plan.v2`&&e.status===`phase-lane-capacity-ready`&&Number.isSafeInteger(n)&&n>0&&Number(e.primaryCapacity)===n&&Number(e.phaseLaneCount)===4&&Number(e.phaseLaneStride)===n&&Number(e.companionStart)===n&&Number(e.companionCapacity)===n*3&&Number(e.particleCapacity)===n*4&&r===e.particleCapacity&&e.stableLaneAddress===`phaseLane*phaseLaneStride+lineageIndex`&&e.phaseCompanionLanesRequired===!0))throw RangeError(`Dispersed-medium optics production requires the exact fixed four-lane phase-carrier plan`);return Object.freeze({particleCount:r,lineageCapacity:n,phaseLaneCount:4,phaseLaneStride:n})}function gt(e){return e!==null&&(typeof e==`object`||typeof e==`function`)}function _t(e,t,n){let r=Number(n?.particleCount),i=Number(n?.topologyEpoch),a=n?.identityRevision,o=n?.identityBuffer??null;if(r!==t||!Number.isSafeInteger(r)||r<=0||!Number.isSafeInteger(i)||i<0||i>4294967295||typeof a!=`string`||a.length===0||!gt(o)||F(o)!==e)throw TypeError(`Dispersed-medium optics production requires exact same-device particle lineage authority`);return Object.freeze({particleCount:r,topologyEpoch:i,identityRevision:a,identityBuffer:o})}function vt(e,t,n,r,i){let a=_t(e,t,n);if(!gt(r)||!gt(i)||F(r)!==e||F(i)!==e)throw TypeError(`Dispersed-medium optics production requires exact same-device state and thermo source buffers`);return Object.freeze({particleCount:a.particleCount,topologyEpoch:a.topologyEpoch,identityRevision:a.identityRevision,identityBuffer:a.identityBuffer,stateBuffer:r,thermoBuffer:i})}function yt(e,t){let n;try{n=vt(e.device,e.postTransferParticleSourceFamily.particleCount,t,t?.stateBuffer,t?.thermoBuffer)}catch{return!1}let r=e.postTransferParticleSourceFamily;return n.particleCount===r.particleCount&&n.topologyEpoch===r.topologyEpoch&&n.identityRevision===r.identityRevision&&n.identityBuffer===r.identityBuffer&&n.stateBuffer===r.stateBuffer&&n.thermoBuffer===r.thermoBuffer}function bt(e,t,n){if(!(e instanceof Float32Array))throw TypeError(`${n} must be a Float32Array`);if(e.length!==t)throw RangeError(`${n} must exactly fill its dense row layout`);return e}function xt(e,t){let n=h,r=t*12;return Object.freeze({rowIndex:t,dispersedMaterialId:e.rows[r+n.dispersedMaterialId],vaporPhaseId:e.rows[r+n.vaporPhaseId],condensedPhaseId:e.rows[r+n.condensedPhaseId],opticalStateId:e.rows[r+n.opticalStateId],morphologyModelId:e.rows[r+n.morphologyModelId],status:e.rows[r+n.status],condensedDensityKgPerM3:e.rows[r+n.condensedDensityKgPerM3],scatteringEfficiencyQsca:e.rows[r+n.scatteringEfficiencyQsca],absorptionEfficiencyQabs:e.rows[r+n.absorptionEfficiencyQabs],asymmetryFactorG:e.rows[r+n.asymmetryFactorG],effectiveRadiusM:e.rows[r+n.effectiveRadiusM],relativeRefractiveIndexN:e.rows[r+n.relativeRefractiveIndexN],relativeExtinctionCoefficientK:e.rows[r+n.relativeExtinctionCoefficientK],largeSizeRayAsymmetryFactorG:e.rows[r+n.largeSizeRayAsymmetryFactorG],referenceWavelengthM:e.rows[r+n.referenceWavelengthM]})}function St(e){if(Pe(e),e.rowCount<=0)throw RangeError(`Dispersed-medium optics production requires at least one static closure route`);let t=new Set;for(let n=0;n<e.rowCount;n+=1){let r=xt(e,n);for(let[e,t]of[[`vaporPhaseId`,r.vaporPhaseId],[`condensedPhaseId`,r.condensedPhaseId]])if(pt(t,`closure row ${n} ${e}`)>4)throw RangeError(`closure row ${n} ${e} is outside the fixed four-lane carrier`);if(r.status!==m.ready)continue;let i=[r.dispersedMaterialId,r.condensedPhaseId,r.opticalStateId].join(`|`);if(t.has(i))throw RangeError(`closure row ${n} aliases a producer-visible optical route`);t.add(i)}return!0}function Ct(e){let t=Object.freeze([...e.readyOpticalStateIds].sort((e,t)=>e-t)),n=new Uint32Array(e.rows.buffer,e.rows.byteOffset,e.rows.length),r=[`f32-bits-v0`,e.rowCount,...Array.from(n,e=>e.toString(16).padStart(8,`0`))].join(`:`);return Object.freeze({eligibleOpticalStateIds:t,eligibleOpticalStateRouteCount:t.length,routeCatalogRowCount:e.rowCount,routeCatalogSignature:r})}function wt(e,{dispersedMaterialId:t,dispersedPhaseId:n,opticalStateId:r}){for(let i=0;i<e.rowCount;i+=1){let a=xt(e,i);if(a.status===m.ready&&a.dispersedMaterialId===t&&a.condensedPhaseId===n&&a.opticalStateId===r)return a}return null}function Tt(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n)||n<0)throw RangeError(`${t} must be a finite non-negative f32`);return n}function Et(e,t){let n=Math.fround(Number(e));if(!Number.isFinite(n))throw RangeError(`${t} must be a finite f32`);return n}function Dt({rows:e,particleCount:t,phaseCarrierPlan:n,opticalClosureTable:r}={}){let i=ht(n,t);St(r),bt(e,i.particleCount*8,`dispersed-medium optics seed rows`);let o=0,s=0,c=new Set;for(let t=0;t<i.particleCount;t+=1){let n=t*8,a=e[n+3];if(a===f.blocked){for(let r=0;r<8;r+=1)if(r!==3&&e[n+r]!==0)throw RangeError(`blocked dispersed-medium seed row ${t} must be canonical zero`);s+=1;continue}if(a!==f.ready)throw RangeError(`dispersed-medium seed row ${t} has invalid status`);let l=pt(e[n],`dispersed-medium seed row ${t} material id`),u=pt(e[n+1],`dispersed-medium seed row ${t} phase id`),d=pt(e[n+2],`dispersed-medium seed row ${t} optical state id`),p=wt(r,{dispersedMaterialId:l,dispersedPhaseId:u,opticalStateId:d});if(!p)throw RangeError(`dispersed-medium seed row ${t} has no exact ready closure route`);if(Math.floor(t/i.phaseLaneStride)+1!==p.condensedPhaseId)throw RangeError(`dispersed-medium seed row ${t} is not on its condensed carrier lane`);let m=Tt(e[n+4],`dispersed-medium seed row ${t} mass`),h=Tt(e[n+5],`dispersed-medium seed row ${t} scattering`);Tt(e[n+6],`dispersed-medium seed row ${t} absorption`);let g=Et(e[n+7],`dispersed-medium seed row ${t} asymmetry`);if(Math.abs(g)>h)throw RangeError(`dispersed-medium seed row ${t} asymmetry exceeds scattering`);if(m===0&&(h!==0||e[n+6]!==0||g!==0))throw RangeError(`zero-mass dispersed-medium seed row ${t} must have zero optical moments`);o+=1,c.add(d)}return Object.freeze({particleCount:i.particleCount,rowCount:i.particleCount,rowCapacity:i.particleCount,readyRowCount:o,blockedRowCount:s,readyOpticalStateIds:Object.freeze([...c].sort((e,t)=>e-t)),rowStrideFloats:8,rowStrideBytes:a,bufferByteLength:e.byteLength})}function X(e,t){return Array.isArray(e)&&Array.isArray(t)&&e.length===t.length&&e.every((e,n)=>e===t[n])}function Ot({packed:e=null,rows:t=e?.rows??null,particleCount:n,phaseCarrierPlan:r,opticalClosureTable:i,source:a,dynamicRouteIdentity:s=!1}){if(e!=null&&e.schema!==`peercompute.ulg.sph-dispersed-medium-optics.v0`)throw TypeError(`Dispersed-medium optics adoptionDeclaration must be a packed optics declaration`);let l=t instanceof Float32Array?t.slice():t,u=Dt({rows:l,particleCount:n,phaseCarrierPlan:r,opticalClosureTable:i}),d=Ct(i),f=s?$e.dynamicRouteCatalog:$e.staticRows;if(e!=null){let t=e.declarationMode===$e.dynamicRouteCatalog,n=t?!!(e.initialReadyRowCount===u.readyRowCount&&e.initialBlockedRowCount===u.blockedRowCount&&X(e.initialReadyOpticalStateIds,u.readyOpticalStateIds)):!!(e.readyRowCount===u.readyRowCount&&e.blockedRowCount===u.blockedRowCount&&e.readyOpticalStateRouteCount===u.readyOpticalStateIds.length&&X(e.readyOpticalStateIds,u.readyOpticalStateIds)),r=!t||!!(e.routeCatalogRowCount===d.routeCatalogRowCount&&e.routeCatalogSignature===d.routeCatalogSignature&&e.eligibleOpticalStateRouteCount===d.eligibleOpticalStateRouteCount&&X(e.eligibleOpticalStateIds,d.eligibleOpticalStateIds));if(!(e.particleCount===u.particleCount&&e.rowCount===u.rowCount&&e.rowCapacity===u.rowCapacity&&n&&r&&X(e.rowLayout,c)&&e.rowStrideFloats===u.rowStrideFloats&&e.rowStrideBytes===u.rowStrideBytes&&e.bufferByteLength===u.bufferByteLength))throw RangeError(`Dispersed-medium optics adoptionDeclaration metadata does not exactly match its rows`)}return Object.freeze({schema:o,status:s?`dispersed-medium-optics-producer-dynamic-route-catalog-ready`:u.readyRowCount>0?`dispersed-medium-optics-producer-adoption-declaration-ready`:`dispersed-medium-optics-producer-adoption-declaration-all-blocked`,declarationMode:f,particleCount:u.particleCount,rowCount:u.rowCount,rowCapacity:u.rowCapacity,readyRowCount:s?null:u.readyRowCount,blockedRowCount:s?null:u.blockedRowCount,readyOpticalStateIds:Object.freeze(s?[...d.eligibleOpticalStateIds]:[...u.readyOpticalStateIds]),readyOpticalStateRouteCount:s?d.eligibleOpticalStateRouteCount:u.readyOpticalStateIds.length,initialReadyRowCount:u.readyRowCount,initialBlockedRowCount:u.blockedRowCount,initialReadyOpticalStateIds:Object.freeze([...u.readyOpticalStateIds]),...d,rowLayout:c,rowStrideFloats:u.rowStrideFloats,rowStrideBytes:u.rowStrideBytes,bufferByteLength:u.bufferByteLength,rows:l,declarationAuthority:s?`producer-private-static-eligible-route-catalog-with-gpu-resolved-active-prefixes`:`producer-private-defensive-copy-of-static-numeric-route-declaration`,activeRouteCountAuthority:s?`gpu-resident-unobserved-no-host-readback`:`exact-static-row-prefix-counts`,dispersedMassAuthority:`gpu-produced-moment-lanes-not-host-declaration`,source:a,hostHotLoopReadback:!1})}function kt(e,t){if(!(e?.rows instanceof Float32Array)||!(t instanceof Float32Array)||e.rows.length!==t.length)return!1;let n=new Uint32Array(e.rows.buffer,e.rows.byteOffset,e.rows.length),r=new Uint32Array(t.buffer,t.byteOffset,t.length);for(let e=0;e<n.length;e+=1)if(n[e]!==r[e])return!1;return!0}function At(e){return kt(e.adoptionDeclaration,e.adoptionDeclarationRowsSnapshot)}function jt(e,t,n){let r=e.adoptionDeclaration,i=t?.authority,a=r.declarationMode!==$e.dynamicRouteCatalog||!!(t?.declarationMode===r.declarationMode&&i?.declarationMode===r.declarationMode&&t?.initialReadyRowCount===r.initialReadyRowCount&&t?.initialBlockedRowCount===r.initialBlockedRowCount&&X(t?.initialReadyOpticalStateIds,r.initialReadyOpticalStateIds)&&X(i?.initialReadyOpticalStateIds,r.initialReadyOpticalStateIds)&&t?.eligibleOpticalStateRouteCount===r.eligibleOpticalStateRouteCount&&i?.eligibleOpticalStateRouteCount===r.eligibleOpticalStateRouteCount&&X(t?.eligibleOpticalStateIds,r.eligibleOpticalStateIds)&&X(i?.eligibleOpticalStateIds,r.eligibleOpticalStateIds)&&t?.routeCatalogRowCount===r.routeCatalogRowCount&&i?.routeCatalogRowCount===r.routeCatalogRowCount&&t?.routeCatalogSignature===r.routeCatalogSignature&&i?.routeCatalogSignature===r.routeCatalogSignature&&t?.activeRouteCountAuthority===r.activeRouteCountAuthority&&i?.activeRouteCountAuthority===r.activeRouteCountAuthority);return!!(t&&typeof t==`object`&&t.schema===`peercompute.ulg.sph-dispersed-medium-optics-buffer-set.v0`&&t.status===`webgpu-uploaded`&&t.sourceSchema===`peercompute.ulg.sph-dispersed-medium-optics.v0`&&t.buffer===e.outputBuffer&&F(t.buffer)===e.device&&i&&typeof i==`object`&&Object.isFrozen(i)&&i.schema===`peercompute.ulg.sph-dispersed-medium-optics-authority.v0`&&i.status===`sph-dispersed-medium-optics-authority-ready`&&a&&t.ownsBuffer===!0&&t.destroyed!==!0&&t.particleCount===r.particleCount&&t.rowCount===r.rowCount&&t.rowCapacity===r.rowCapacity&&t.readyRowCount===r.readyRowCount&&t.blockedRowCount===r.blockedRowCount&&X(t.readyOpticalStateIds,r.readyOpticalStateIds)&&t.readyOpticalStateRouteCount===r.readyOpticalStateRouteCount&&t.readyOpticalStateIds===i.readyOpticalStateIds&&Object.isFrozen(i.readyOpticalStateIds)&&i.particleCount===r.particleCount&&i.rowCount===r.rowCount&&i.rowCapacity===r.rowCapacity&&i.readyRowCount===r.readyRowCount&&i.blockedRowCount===r.blockedRowCount&&X(i.readyOpticalStateIds,r.readyOpticalStateIds)&&i.readyOpticalStateRouteCount===r.readyOpticalStateRouteCount&&i.rowStrideFloats===r.rowStrideFloats&&i.rowStrideBytes===r.rowStrideBytes&&i.bufferByteLength===r.bufferByteLength&&t.rowStrideFloats===r.rowStrideFloats&&t.rowStrideBytes===r.rowStrideBytes&&t.bufferByteLength===r.bufferByteLength&&O(e.device,i,{upload:t,buffer:e.outputBuffer,particleCount:r.particleCount,rowCount:r.rowCount,rowStrideFloats:r.rowStrideFloats,bufferByteLength:r.bufferByteLength,particleLineage:e.postTransferParticleSourceFamily,producerAdoptionDeclaration:n,requireParticleLineage:!0}))}function Mt(e){return Object.freeze({...e,readyOpticalStateIds:Object.freeze([...e.readyOpticalStateIds]),initialReadyOpticalStateIds:Object.freeze([...e.initialReadyOpticalStateIds]),eligibleOpticalStateIds:Object.freeze([...e.eligibleOpticalStateIds]),rows:e.rows.slice()})}function Z(e,t){try{e.result.adoptionStatus=t}catch{}}function Nt(e){let t=st.get(e);if(!t||t.result!==e)throw J(`Dispersed-medium optics adoption requires an exact producer result`);return t}function Pt(e){let t=Nt(e);if(t.encodeState!==`encoded`)throw J(`Dispersed-medium optics producer adoption requires one successfully encoded stage`);if(t.state!==`claim-unissued`||t.claim||F(t.outputBuffer)!==t.device||!At(t))throw J(`Dispersed-medium optics producer adoption claim is no longer issuable`);let n=Object.freeze({schema:`peercompute.ulg.sph-dispersed-medium-optics-producer-adoption-claim.v0`,status:`dispersed-medium-optics-producer-adoption-claim-issued`,particleCount:t.adoptionDeclaration.particleCount,rowCount:t.adoptionDeclaration.rowCount,bufferByteLength:t.adoptionDeclaration.bufferByteLength});return t.claim=n,t.state=`claim-issued`,ct.set(n,t),Z(t,`claim-issued`),n}function Ft(e,t,n,{registrationMayHaveOccurred:r=!1}={}){if(typeof t!=`function`)return e.state=r?`adoption-rollback-failed-quarantined`:`adoption-failed-no-registration`,Z(e,e.state),null;try{if(t()!==!0)throw TypeError(`Dispersed-medium optics adoption rollback did not confirm revocation`);return e.state=`adoption-failed-rolled-back`,Z(e,`adoption-failed-rolled-back`),null}catch(t){if(e.state=`adoption-rollback-failed-quarantined`,e.rollbackError=t,Z(e,`adoption-rollback-failed-quarantined`),n&&typeof n==`object`)try{Object.defineProperty(n,"adoptionRollbackError",{configurable:!0,enumerable:!1,value:t})}catch{}return t}}function It(e,t={}){let n=ct.get(e);if(!n||n.claim!==e)throw J(`Dispersed-medium optics adoption requires the exact issued claim`);if(n.state!==`claim-issued`)throw J(`Dispersed-medium optics producer adoption claim is no longer consumable`);n.state=`adoption-preflight`,Z(n,`adoption-preflight`);let r,i,a,o;try{if({device:r,outputBuffer:i,particleSourceFamily:a,adopt:o}=t??{},r!==n.device||F(i)!==r)throw J(`Dispersed-medium optics adoption requires the exact producing device`);if(i!==n.outputBuffer)throw J(`Dispersed-medium optics adoption requires the exact produced buffer`);if(!yt(n,a))throw J(`Dispersed-medium optics adoption requires the exact post-transfer particle source family`);if(typeof o!=`function`)throw TypeError(`Dispersed-medium optics adoption requires one transactional adopt callback`);if(!At(n))throw n.state=`adoption-declaration-invalidated`,Z(n,`adoption-declaration-invalidated`),J(`Dispersed-medium optics adoption declaration was invalidated`)}catch(e){throw n.state===`adoption-preflight`&&(n.state=`claim-issued`,Z(n,`claim-issued`)),e}n.state=`adoption-in-progress`,Z(n,`adoption-in-progress`);let s=null,c=null,l=!1,u=Mt(n.adoptionDeclaration),d=u.rows.slice();try{let e=o(Object.freeze({schema:Qe,status:`dispersed-medium-optics-producer-adoption-callback-ready`,device:n.device,outputBuffer:n.outputBuffer,particleSourceFamily:n.postTransferParticleSourceFamily,adoptionDeclaration:u,registerRollback:e=>{if(typeof e!=`function`)throw TypeError(`Dispersed-medium optics adoption rollback must be a function`);if(s&&s!==e)throw TypeError(`Dispersed-medium optics adoption registered more than one rollback`);return s=e,!0}}));if(l=!0,!e||typeof e!=`object`)throw TypeError(`Dispersed-medium optics adoption callback must return a transaction result`);let{adoptedOutput:t,rollback:r}=e;if(c=r,typeof c!=`function`)throw TypeError(`Dispersed-medium optics adoption callback must return its rollback`);if(s&&s!==c)throw TypeError(`Dispersed-medium optics adoption callback returned a different rollback`);if(s??=c,!At(n)||!kt(u,d))throw J(`Dispersed-medium optics adoption mutated its immutable declaration`);if(!jt(n,t,u))throw J(`Dispersed-medium optics adoption did not return the exact live child`);if(!At(n)||!kt(u,d))throw J(`Dispersed-medium optics adoption mutated its immutable declaration`);let i=Object.freeze({schema:`peercompute.ulg.sph-dispersed-medium-optics-producer-adoption-receipt.v0`,status:`dispersed-medium-optics-producer-adoption-recorded`,particleCount:n.adoptionDeclaration.particleCount,rowCount:n.adoptionDeclaration.rowCount,bufferByteLength:n.adoptionDeclaration.bufferByteLength}),a=Object.freeze({schema:Qe,status:`dispersed-medium-optics-producer-adoption-complete`,adoptedOutput:t,adoptionReceipt:i,outputBuffer:n.outputBuffer});return n.adoptedOutput=t,n.adoptionReceipt=i,n.publishedAdoptionDeclaration=u,n.publishedAdoptionDeclarationRowsSnapshot=d,n.rollback=s,n.state=`adopted-pending-transfer`,lt.set(i,n),Z(n,`adopted-pending-transfer`),n.transferOutputBufferOwnership(n.outputBuffer,i),a}catch(e){throw n.adoptionReceipt&&=(lt.delete(n.adoptionReceipt),null),n.adoptedOutput=null,n.rollback=null,n.publishedAdoptionDeclaration=null,n.publishedAdoptionDeclarationRowsSnapshot=null,Ft(n,s??(typeof c==`function`?c:null),e,{registrationMayHaveOccurred:l}),e}}function Lt(e,t,{device:n=null,particleSourceFamily:r=null}={}){let i=st.get(e);try{return!!(i&&i.result===e&&i.state===`ownership-transferred`&&i.encodeState===`encoded`&&i.device===n&&i.adoptedOutput===t&&i.rollback==null&&i.claim&&ct.get(i.claim)===i&&i.adoptionReceipt&&lt.get(i.adoptionReceipt)===i&&i.publishedAdoptionDeclaration&&At(i)&&kt(i.publishedAdoptionDeclaration,i.publishedAdoptionDeclarationRowsSnapshot)&&yt(i,r)&&jt(i,t,i.publishedAdoptionDeclaration))}catch{return!1}}function Rt(e,t,{topologyEpochTransitionReceipt:n=null,targetParticleSourceFamily:r=null}={}){let i=st.get(e)??null;if(!i||i.result!==e||i.state!==`ownership-transferred`||i.adoptedOutput!==t||i.outputBuffer!==t?.buffer||i.topologyRebaseInProgress===!0)throw J(`Dispersed-medium producer topology rebase requires one exact adopted output`);i.topologyRebaseInProgress=!0;let a=i.postTransferParticleSourceFamily,o=null,s=null;try{let e=n,c=e?.targetTopologyEpoch;if(!Object.isFrozen(e)||e.schema!==`peercompute.ulg.sph-particle-dispersed-medium-optics-topology-epoch-transition.v0`||e.status!==`sph-particle-dispersed-medium-optics-topology-epoch-advanced`||e.particleCount!==a.particleCount||e.identityRevision!==a.identityRevision||e.sourceTopologyEpoch!==a.topologyEpoch||!Number.isSafeInteger(c)||c!==a.topologyEpoch+1)throw J(`Dispersed-medium producer topology rebase requires the exact parent transition receipt`);let l=r??{...a,topologyEpoch:c};if(o=vt(i.device,a.particleCount,l,l?.stateBuffer,l?.thermoBuffer),o.topologyEpoch!==c||o.particleCount!==a.particleCount||o.identityRevision!==a.identityRevision||o.identityBuffer!==a.identityBuffer||o.stateBuffer!==a.stateBuffer||o.thermoBuffer!==a.thermoBuffer||!E(e.childTransitionWitness,{upload:t,sourceFamily:a,targetFamily:o}))throw J(`Dispersed-medium producer topology rebase rejected the child transition witness`);s=Number(i.topologyRebaseGeneration)||0;let u=s+1;if(i.postTransferParticleSourceFamily=o,i.topologyRebaseGeneration=u,!jt(i,t,i.publishedAdoptionDeclaration))throw i.postTransferParticleSourceFamily=a,i.topologyRebaseGeneration=s,J(`Dispersed-medium producer topology rebase did not authenticate the rebased child`);let d=!0,f=Object.freeze({schema:`peercompute.ulg.sph-dispersed-medium-optics-producer-topology-rebase.v0`,status:`sph-dispersed-medium-optics-producer-topology-rebased`,particleCount:a.particleCount,identityRevision:a.identityRevision,sourceTopologyEpoch:a.topologyEpoch,targetTopologyEpoch:c,rollback(){return d?i.postTransferParticleSourceFamily!==o||i.topologyRebaseGeneration!==u||!E(e.childTransitionWitness,{upload:t,sourceFamily:a,targetFamily:o})?!1:(i.postTransferParticleSourceFamily=a,i.topologyRebaseGeneration=u+1,d=!1,!0):!0}});return ut.set(f,{record:i,adoptedOutput:t,sourceFamily:a,targetFamily:o,transition:e}),f}finally{i.topologyRebaseInProgress=!1}}const zt=`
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

const READY_STATUS: f32 = ${f.ready}.0;
const BLOCKED_STATUS: f32 = ${f.blocked}.0;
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
    || params.state_stride_floats != ${et}u
    || params.thermo_stride_floats != ${tt}u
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
`,Bt=`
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

const EVIDENCE_MAGIC: u32 = ${it}u;
const EVIDENCE_VERSION: u32 = 1u;
const PRODUCER_VERSION: u32 = 0u;
const CLOSURE_VERSION: u32 = 1u;
const READY_STATUS: f32 = ${f.ready}.0;
const BLOCKED_STATUS: f32 = ${f.blocked}.0;
const CLOSURE_READY_STATUS: f32 = ${m.ready}.0;
const COMPACT_MORPHOLOGY: u32 = ${i.singleCompactCondensateCarrierLowerBound}u;
const MONODISPERSE_MORPHOLOGY: u32 = ${i.monodisperseRadius}u;
const COMPACT_COMPLEX_INDEX_MORPHOLOGY: u32 = ${i.singleCompactSphereComplexIndex}u;
const PI: f32 = 3.141592653589793;
const SPHERE_RAYLEIGH_MAX_X: f32 = ${D.rayleighMaxSizeParameter};
const SPHERE_RAYLEIGH_MAX_INTERNAL_X: f32 = ${D.rayleighMaxInternalSizeParameter};
const SPHERE_RAYLEIGH_MAX_CONTRAST_SQUARED: f32 = ${D.rayleighMaxContrastMagnitudeSquared};
const SPHERE_EXACT_MIE_MAX_X: f32 = ${D.exactMieMaxSizeParameter};
const SPHERE_EXACT_MIE_MAX_TERMS: u32 = ${D.exactMieMaxTerms}u;
const SPHERE_EXACT_MIE_MIN_INTERNAL_X_SQUARED: f32 = ${D.exactMieMinInternalSizeParameter**2};
const SPHERE_EXACT_MIE_ENERGY_RELATIVE_TOLERANCE: f32 = ${D.exactMieEnergyRelativeTolerance};
const SPHERE_GEOMETRIC_OPTICS_MIN_X: f32 = ${D.geometricOpticsMinSizeParameter};
const SPHERE_GEOMETRIC_OPTICS_MIN_CENTRAL_PHASE_DELAY: f32 = ${D.geometricOpticsMinCentralPhaseDelay};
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
  var logarithmic_derivative: array<vec2<f32>, ${D.exactMieMaxTerms}>;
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
    || params.state_stride_floats != ${et}u
    || params.thermo_stride_floats != ${tt}u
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
`;function Vt(){return[I(0,`read-only-storage`),I(1,`read-only-storage`),I(2,`read-only-storage`),I(3,`read-only-storage`),I(4,`read-only-storage`),I(5,`read-only-storage`),I(6,`storage`),I(7,`storage`),I(8,`uniform`)]}function Ht(){let e=Vt();return Object.freeze([Object.freeze({cacheKey:`ulg-sph-dispersed-medium-optics-producer.v2.capture-reaction-births`,label:`ulg-sph-dispersed-medium-optics-producer-capture-reaction-births`,code:zt,entryPoint:`capture_reaction_births`,bindings:e}),Object.freeze({cacheKey:`ulg-sph-dispersed-medium-optics-producer.v1.preflight`,label:`ulg-sph-dispersed-medium-optics-producer-preflight`,code:Bt,entryPoint:`preflight`,bindings:e}),Object.freeze({cacheKey:`ulg-sph-dispersed-medium-optics-producer.v1.apply`,label:`ulg-sph-dispersed-medium-optics-producer-apply`,code:Bt,entryPoint:`apply_production`,bindings:e})])}function Ut(e,t){let n=Number(e?.limits?.[t]);if(!Number.isSafeInteger(n)||n<=0)throw RangeError(`Dispersed-medium optics production requires exact ${t} device authority`);return n}function Wt(e,{particleCount:t,stateBufferByteLength:n,thermoBufferByteLength:r,opticsBufferByteLength:i,closureBufferByteLength:a,evidenceScratchByteLength:o=rt}){let s=Object.freeze({maxStorageBuffersPerShaderStage:Ut(e,`maxStorageBuffersPerShaderStage`),maxBufferSize:Ut(e,`maxBufferSize`),maxStorageBufferBindingSize:Ut(e,`maxStorageBufferBindingSize`),maxUniformBufferBindingSize:Ut(e,`maxUniformBufferBindingSize`),maxComputeInvocationsPerWorkgroup:Ut(e,`maxComputeInvocationsPerWorkgroup`),maxComputeWorkgroupSizeX:Ut(e,`maxComputeWorkgroupSizeX`),maxComputeWorkgroupsPerDimension:Ut(e,`maxComputeWorkgroupsPerDimension`)});if(s.maxStorageBuffersPerShaderStage<8)throw RangeError(`Dispersed-medium optics production requires eight storage bindings`);if(s.maxComputeInvocationsPerWorkgroup<64||s.maxComputeWorkgroupSizeX<64)throw RangeError(`Dispersed-medium optics production exceeds the compute workgroup limit`);if(s.maxUniformBufferBindingSize<64)throw RangeError(`Dispersed-medium optics producer params exceed the uniform binding limit`);for(let[e,t]of[[`state rows`,n],[`thermo rows`,r],[`optics rows`,i],[`closure rows`,a],[`producer evidence`,o]])if(t>s.maxBufferSize||t>s.maxStorageBufferBindingSize)throw RangeError(`Dispersed-medium ${e} exceed the exact WebGPU buffer limit`);let c=Math.ceil(t/64);if(c>s.maxComputeWorkgroupsPerDimension)throw RangeError(`Dispersed-medium optics production exceeds the compute dispatch limit`);return Object.freeze({...s,dispatchWorkgroupCount:c})}function Q(e,t,n,r){if(!t||F(t)!==e)throw TypeError(`Dispersed-medium optics ${r} must be an exact same-device GPU buffer`);if(Number(t.size)!==n)throw RangeError(`Dispersed-medium optics ${r} must have the exact dense byte length`);let i=Number(t.usage);if(!Number.isSafeInteger(i)||(i&Y.STORAGE)!==Y.STORAGE)throw RangeError(`Dispersed-medium optics ${r} lacks GPUBufferUsage.STORAGE`);return t}function Gt(e,t,n=0,r=!1){let i=new ArrayBuffer(64),a=new DataView(i);return a.setUint32(0,e.particleCount,!0),a.setUint32(4,e.lineageCapacity,!0),a.setUint32(8,e.phaseLaneCount,!0),a.setUint32(12,e.phaseLaneStride,!0),a.setUint32(16,et,!0),a.setUint32(20,tt,!0),a.setUint32(24,8,!0),a.setUint32(28,12,!0),a.setUint32(32,t,!0),a.setUint32(36,1,!0),a.setUint32(40,0,!0),a.setUint32(44,1,!0),a.setFloat32(48,at,!0),a.setFloat32(52,ot,!0),a.setUint32(56,n,!0),a.setUint32(60,+!!r,!0),i}function Kt(){let e=new Uint32Array(16);return e[0]=it,e[1]=1,e}function qt(e,t){let n=e.createBuffer(t);try{return se(n,e)}catch(e){try{n?.destroy?.()}catch{}throw e}}function Jt(e,t,n){let r=qt(e,{label:t,size:n.byteLength,usage:Y.STORAGE|Y.COPY_DST});try{return e.queue.writeBuffer(r,0,n),r}catch(e){try{r.destroy?.()}catch{}throw e}}function Yt({device:e,phaseCarrierPlan:t,particleCount:n=t?.particleCapacity,particleLineage:r,outputTopologyEpoch:i=r?.topologyEpoch,preReactionStateBuffer:s=null,preReactionThermoBuffer:l=null,postReactionStateBuffer:u=null,postReactionThermoBuffer:d=null,aerosolCondensateTransition:f=null,refreshRouteIdentity:p=!1,preTransferStateBuffer:m,preTransferThermoBuffer:h,postTransferStateBuffer:g,postTransferThermoBuffer:_,priorOptics:v=null,seedOpticsRows:y=null,opticalClosureTable:b,opticalClosureGpuTable:x=null,label:S=`ulg-sph-dispersed-medium-optics-producer`}={}){if(!e?.createBuffer||!e?.queue?.writeBuffer||!e?.createBindGroup||!e?.createShaderModule||!e?.createBindGroupLayout||!e?.createPipelineLayout||!e?.createComputePipeline)throw TypeError(`Dispersed-medium optics production requires a WebGPU-like device`);let C=ht(t,n);if(s==null!=(l==null))throw TypeError(`Dispersed-medium reaction capture requires both pre-reaction state and thermo buffers`);let w=s!=null;if(typeof p!=`boolean`)throw TypeError(`Optical route refresh must be a boolean`);let T=w||p,E=s??m,ee=l??h;if(f!=null&&!w)throw TypeError(`Condensate optical exclusion requires complete explicit reaction pairs`);if(u==null!=(d==null)||u!=null&&!w)throw TypeError(`Explicit post-reaction optics requires a complete reaction input/output pair`);let te=u??m,D=d??h,ne=()=>w?ge(f,{device:e,phaseCarrierPlan:t,particleLineage:r,postReactionStateBuffer:te,postReactionThermoBuffer:D,preTransferStateBuffer:m,preTransferThermoBuffer:h}):null,O=ne(),ie=rt+(O?C.lineageCapacity*Uint32Array.BYTES_PER_ELEMENT:0),ae=Ve(b),oe=x?Je(x,{device:e,table:ae}):null,A=oe?.table??ae;St(A);let j=v!=null;if(j&&y)throw TypeError(`Dispersed-medium optics production accepts a prior GPU buffer or seed rows, not both`);if(!j&&!y)throw TypeError(`Dispersed-medium optics production requires a prior buffer or preregistered seed rows`);let M=mt(C.particleCount,et,`particle state`),N=mt(C.particleCount,tt,`particle thermo`),P=mt(C.particleCount,8,`dispersed-medium optics`),F=mt(A.rowCount,12,`dispersed-medium closure`),I=Wt(e,{particleCount:C.particleCount,stateBufferByteLength:M,thermoBufferByteLength:N,opticsBufferByteLength:P,closureBufferByteLength:F,evidenceScratchByteLength:ie}),de=[Q(e,m,M,`preTransferStateBuffer`),Q(e,h,N,`preTransferThermoBuffer`),Q(e,g,M,`postTransferStateBuffer`),Q(e,_,N,`postTransferThermoBuffer`)];if(new Set(de).size!==de.length)throw RangeError(`Dispersed-medium optics production requires distinct pre/post state and thermo buffers`);let fe=T?[Q(e,E,M,`preReactionStateBuffer`),Q(e,ee,N,`preReactionThermoBuffer`),Q(e,te,M,`postReactionStateBuffer`),Q(e,D,N,`postReactionThermoBuffer`)]:[];if(T&&(fe[0]===fe[1]||fe[2]===fe[3]))throw RangeError(`Dispersed-medium reaction capture requires distinct state and thermo buffers`);let R=_t(e,C.particleCount,r),_e=vt(e,C.particleCount,R,m,h),ve=T?vt(e,C.particleCount,R,E,ee):_e;if(i!==R.topologyEpoch&&(!p||i!==R.topologyEpoch+1))throw RangeError(`Optical route refresh may advance the fixed-slot output topology by exactly one`);let ye=_t(e,C.particleCount,{...R,topologyEpoch:i}),be=vt(e,C.particleCount,ye,g,_),xe=j?re(v,{device:e,particleSourceFamily:_e}):null,z=xe?.buffer??null,B=Ot({packed:xe,rows:xe?.rows??y,particleCount:C.particleCount,phaseCarrierPlan:t,opticalClosureTable:A,dynamicRouteIdentity:T,source:z?`private-authenticated-prior-resident-declaration-snapshot`:`derived-from-preregistered-seed-rows`}),Se=Object.freeze({particleCount:B.particleCount,rowCount:B.rowCount,rowCapacity:B.rowCapacity,readyRowCount:B.readyRowCount,blockedRowCount:B.blockedRowCount,readyOpticalStateIds:B.readyOpticalStateIds,declarationMode:B.declarationMode,initialReadyRowCount:B.initialReadyRowCount,initialBlockedRowCount:B.initialBlockedRowCount,initialReadyOpticalStateIds:B.initialReadyOpticalStateIds,eligibleOpticalStateIds:B.eligibleOpticalStateIds,eligibleOpticalStateRouteCount:B.eligibleOpticalStateRouteCount,routeCatalogRowCount:B.routeCatalogRowCount,routeCatalogSignature:B.routeCatalogSignature,rowStrideFloats:B.rowStrideFloats,rowStrideBytes:B.rowStrideBytes,bufferByteLength:B.bufferByteLength});z&&Q(e,z,P,`priorOpticsBuffer`);let V=oe?.buffer??null;V&&Q(e,V,F,`opticalClosureTableBuffer`);let Ce=[...de,z,V].filter(Boolean);if(new Set(Ce).size!==Ce.length)throw RangeError(`Dispersed-medium optics production rejects aliased input buffer roles`);if(fe.some(e=>e===z||e===V))throw RangeError(`Dispersed-medium reaction capture rejects particle/static buffer aliasing`);let we=[],H=e=>(we.push(e),e),Te=()=>{let e=null,t=new Set;for(let n of we.splice(0).reverse())if(!(!n||t.has(n))){try{n.destroy?.()}catch(t){e??=t}t.add(n)}if(e)throw e;return!0},Ee=null,De=null;try{v&&(De=k(e,v)),x&&(Ee=Ye(e,x,{table:A}));let t=z??H(Jt(e,`${S}-seed-optics`,B.rows)),n=V??H(Jt(e,`${S}-closure-rows`,A.rows)),r=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,i=new Map,s=(t,n)=>{if(!r)return H(qt(e,n));let a=se(pe(e,{bucketKey:t,label:n.label,size:n.size,usage:n.usage}),e);return i.set(a,{bucketKey:t,size:n.size,usage:n.usage}),H(a)},l=T?s(`ulg-dispersed-optics-reaction-capture`,{label:`${S}-reaction-capture`,size:P,usage:Y.STORAGE}):null,u=l??t,d=Y.STORAGE|Y.COPY_SRC,f=H(r?ce(se(pe(e,{bucketKey:`ulg-dispersed-optics-output`,label:`${S}-output`,size:P,usage:d}),e),e,{bucketKey:`ulg-dispersed-optics-output`,size:P,usage:d}):qt(e,{label:`${S}-output`,size:P,usage:d})),y=Kt(),b=s(`ulg-dispersed-optics-evidence`,{label:`${S}-evidence`,size:ie,usage:Y.STORAGE|Y.COPY_SRC|Y.COPY_DST});if(e.queue.writeBuffer(b,0,y),O){let t=new Uint32Array(C.lineageCapacity);for(let e of O)t[e]=1;e.queue.writeBuffer(b,rt,t)}let re=s(`ulg-dispersed-optics-params`,{label:`${S}-params`,size:64,usage:Y.UNIFORM|Y.COPY_DST});e.queue.writeBuffer(re,0,Gt(C,A.rowCount,O?C.lineageCapacity:0,p));let ae=Ht(),oe=ae.find(e=>e.entryPoint===`capture_reaction_births`),j=ae.find(e=>e.entryPoint===`preflight`),de=ae.find(e=>e.entryPoint===`apply_production`),fe=T?ue(e,oe):null,ge=ue(e,j),R=ue(e,de),ye=[{binding:0,resource:{buffer:m,size:M}},{binding:1,resource:{buffer:h,size:N}},{binding:2,resource:{buffer:g,size:M}},{binding:3,resource:{buffer:_,size:N}},{binding:4,resource:{buffer:u,size:P}},{binding:5,resource:{buffer:n,size:F}},{binding:6,resource:{buffer:f,size:P}},{binding:7,resource:{buffer:b,size:rt}},{binding:8,resource:{buffer:re,size:64}}],xe=L(e,{label:`${S}-preflight-bind-group`,layout:ge.bindGroupLayout,entries:ye}),Ce=L(e,{label:`${S}-apply-bind-group`,layout:R.bindGroupLayout,entries:ye}),Te=T?L(e,{label:`${S}-reaction-capture-bind-group`,layout:fe.bindGroupLayout,entries:[{binding:0,resource:{buffer:E,size:M}},{binding:1,resource:{buffer:ee,size:N}},{binding:2,resource:{buffer:te,size:M}},{binding:3,resource:{buffer:D,size:N}},{binding:4,resource:{buffer:t,size:P}},{binding:5,resource:{buffer:n,size:F}},{binding:6,resource:{buffer:l,size:P}},{binding:7,resource:{buffer:b,size:ie}},{binding:8,resource:{buffer:re,size:64}}]}):null,Oe=!1,ke=!1,U=!1,W=!1,Ae=!1,G=`constructed`,je=[...z?[]:[t],...V?[]:[n],...l?[l]:[],b,re],Me=e=>{let t=we.indexOf(e);t>=0&&we.splice(t,1)},Ne=()=>{if(Oe)return!0;if(G===`encoding`)throw J(`Dispersed-medium optics submitted-work cleanup is quarantined while encoding`);let t=null;for(let n of je)try{let t=i.get(n);t&&G===`encoded`?(i.delete(n),le(e,n,t)):(i.delete(n),n.destroy?.()),Me(n)}catch(e){t??=e}if(Ee&&!ke)try{if(Ee()!==!0)throw TypeError(`Dispersed-medium closure GPU-table borrow was already released`);ke=!0}catch(e){t??=e}if(De&&!U)try{if(De()!==!0)throw TypeError(`Dispersed-medium prior-optics borrow was already released`);U=!0}catch(e){t??=e}if(t)throw t;return Oe=!0,G===`constructed`&&(G=`resources-retired-before-encode`,q&&(q.encodeState=G,Z(q,G))),!0},K=null,q=null,Pe=()=>{if(W)return!0;if(G===`encoding`||q&&(q.state===`adoption-preflight`||q.state===`adoption-in-progress`||q.state===`adopted-pending-transfer`||q.state===`adoption-rollback-failed-quarantined`))throw J(`Dispersed-medium optics output cleanup is quarantined while encoding or during unresolved adoption`);if(me(f,{allowPool:r&&G===`submitted`}),Me(f),W=!0,q&&(q.state=`output-retired`,Z(q,`output-retired`)),K){try{K.ownsBuffer=!1}catch{}try{K.ownsOutputBuffer=!1}catch{}}return!0},Fe=(e=f,t=null)=>{if(e!==f)throw TypeError(`Dispersed-medium optics output ownership requires the exact produced buffer`);if(!q||lt.get(t)!==q||q.adoptionReceipt!==t||q.state!==`adopted-pending-transfer`)throw J(`Dispersed-medium optics output ownership requires its exact successful adoption receipt`);if(W||Ae)throw TypeError(`Dispersed-medium optics output ownership is no longer held by this stage`);if(Me(f),Ae=!0,W=!0,q.state=`ownership-transferred`,q.rollback=null,Z(q,`ownership-transferred`),K){try{K.ownsBuffer=!1}catch{}try{K.ownsOutputBuffer=!1}catch{}try{K.outputOwnershipTransferred=!0}catch{}}return f};return K={schema:`peercompute.ulg.sph-dispersed-medium-optics-producer.v0`,version:0,status:`dispersed-medium-optics-producer-ready-to-encode`,backend:`webgpu`,kernelRevision:`four-lane-donor-resolved-reaction-birth-conserved-condensate-ledger-optical-moments-v2`,sourceSchema:o,particleCount:C.particleCount,rowCount:C.particleCount,rowCapacity:C.particleCount,readyRowCount:Se?.readyRowCount??null,blockedRowCount:Se?.blockedRowCount??null,readyOpticalStateIds:Se?.readyOpticalStateIds??A.readyOpticalStateIds,rowLayout:c,rowStrideFloats:8,rowStrideBytes:a,bufferByteLength:P,buffer:f,outputBuffer:f,ownsBuffer:!0,ownsOutputBuffer:!0,outputOwnershipTransferred:!1,declaration:Se,adoptionDeclaration:Mt(B),adoptionDeclarationSchema:B.schema,adoptionStatus:`claim-unissued`,evidenceBuffer:b,evidenceBufferByteLength:rt,evidenceScratchBufferByteLength:ie,extractedCondensateDonorCount:O?.length??0,deviceLimits:I,encodedDispatchCount:0,reactionCaptureEnabled:w,routeRefreshEnabled:p,routeCaptureEnabled:T,routeRefreshDispatchWorkgroupCount:p?I.dispatchWorkgroupCount:0,reactionCaptureDispatchWorkgroupCount:w?I.dispatchWorkgroupCount:0,preflightDispatchWorkgroupCount:1,productionDispatchWorkgroupCount:I.dispatchWorkgroupCount,priorSource:z?`resident-prior-optics-buffer`:`preregistered-host-seed-rows`,closureSource:V?`authenticated-resident-static-closure-buffer`:`uploaded-private-static-closure-snapshot`,particleSourceFamilyAuthority:w?`exact-pre-reaction-post-reaction-post-transfer-state-thermo-identity-topology-and-revision`:`exact-pre-post-state-thermo-identity-topology-and-revision`,immutableDeclarationLanes:Object.freeze(T?[]:[0,1,2,3]),dynamicallyResolvedDeclarationLanes:Object.freeze(T?[0,1,2,3]:[]),updatedMomentLanes:Object.freeze([4,5,6,7]),massAuthority:w?`reaction-born-condensed-component-plus-literal-phase-transfer-delta-clamped-to-post-condensed-carrier-mass`:`literal-phase-transfer-delta-clamped-to-post-condensed-carrier-mass`,evaporationOrdering:`visible-dispersed-condensate-consumed-before-pre-existing-bulk-condensed-mass`,saturationMassInference:!1,sourceBufferMutation:!1,freshOutputBuffer:!0,readbackMode:`no-full-readback`,fullReadbackPerformed:!1,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,...he({scope:`sph-dispersed-medium-optics-producer`,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0}),destroyOutputBuffer:Pe,transferOutputBufferOwnership:Fe},q={device:e,outputBuffer:f,result:K,adoptionDeclaration:B,adoptionDeclarationRowsSnapshot:B.rows.slice(),preReactionParticleSourceFamily:ve,preTransferParticleSourceFamily:_e,postTransferParticleSourceFamily:be,state:`claim-unissued`,encodeState:G,claim:null,adoptedOutput:null,adoptionReceipt:null,publishedAdoptionDeclaration:null,publishedAdoptionDeclarationRowsSnapshot:null,rollback:null,rollbackError:null,topologyRebaseInProgress:!1,topologyRebaseGeneration:0,transferOutputBufferOwnership:Fe},st.set(K,q),{schema:`peercompute.ulg.sph-dispersed-medium-optics-producer-encoder-stage.v0`,status:`dispersed-medium-optics-producer-encoder-stage-ready`,result:K,outputBuffer:f,adoptionDeclaration:K.adoptionDeclaration,evidenceBuffer:b,outputBufferByteLength:P,evidenceBufferByteLength:rt,validateInputAuthorities:ne,encode(e){if(!e?.beginComputePass)throw TypeError(`Dispersed-medium optics production requires a WebGPU command encoder`);if(G!==`constructed`||Oe||W||Ae||q.state!==`claim-unissued`)throw J(`Dispersed-medium optics producer stage is no longer eligible for encoding`);ne(),G=`encoding`,q.encodeState=G,Z(q,G);try{if(T){let t=e.beginComputePass({label:`${S}-reaction-capture`});t.setPipeline(fe.pipeline),t.setBindGroup(0,Te),t.dispatchWorkgroups(I.dispatchWorkgroupCount,1,1),t.end()}let t=e.beginComputePass({label:`${S}-preflight`});t.setPipeline(ge.pipeline),t.setBindGroup(0,xe),t.dispatchWorkgroups(1,1,1),t.end();let n=e.beginComputePass({label:`${S}-apply`});return n.setPipeline(R.pipeline),n.setBindGroup(0,Ce),n.dispatchWorkgroups(I.dispatchWorkgroupCount,1,1),n.end(),G=`encoded`,q.encodeState=G,K.status=`dispersed-medium-optics-producer-ready-to-submit`,K.encodedDispatchCount=T?3:2,Z(q,`encoded`),!0}catch(e){throw G=`encode-failed`,q.encodeState=G,K.status=`dispersed-medium-optics-producer-encode-failed`,Z(q,`encode-failed`),e}},markSubmittedWork({commandSubmissionCount:e=1,owningCommandSubmissionOrdinal:t=null,submittedStepCount:n=null}={}){if(G!==`encoded`)throw J(`Dispersed-medium optics submission evidence requires one completely encoded producer stage`);return K.submitted===!0||Object.assign(K,{status:`dispersed-medium-optics-producer-submitted`,submitted:!0,commandSubmissionCount:Math.max(1,Math.round(Number(e)||1)),owningCommandSubmissionOrdinal:Number.isSafeInteger(t)?t:null,submittedStepCount:Number.isSafeInteger(n)?n:null}),!0},cleanupSubmittedWork:Ne,cleanupRetainedOutput:Pe,transferOutputBufferOwnership:Fe,cleanupConstructionFailure:()=>{let e=null;try{Ne()}catch(t){e??=t}try{Pe()}catch(t){e??=t}if(e)throw e;return!0}}}catch(e){try{Te()}catch{}try{De?.()}catch{}try{Ee?.()}catch{}throw e}}function Xt(e={}){let t=Yt(e),n=e?.device;try{let e=n.createCommandEncoder({label:`ulg-sph-dispersed-medium-optics-producer-submit`});t.encode(e);let r=e.finish();t.validateInputAuthorities();let i=fe(dt,n,[r],{producerOutput:t,finalConsumerOwner:t,cleanup:t.cleanupSubmittedWork});return t.markSubmittedWork({commandSubmissionCount:1,owningCommandSubmissionOrdinal:1,submittedStepCount:1}),Object.assign(t.result,{submittedWorkCleanupStatus:i.cleanupReceipt.status,submittedWorkCleanupHostQueueFenceCount:i.cleanupReceipt.hostQueueFenceCount,submittedWorkCleanupMethod:i.cleanupReceipt.queueCompletionMethod}),t.result}catch(e){try{t.cleanupConstructionFailure?.()}catch{}throw e}}A({consumeSphDispersedMediumOpticsProducerAdoptionClaim:It});const Zt=Object.freeze([Object.freeze({buffer:`materialPropertyBankWarmInputBuffer`,rowCount:`materialPropertyBankWarmInputRowCount`,owns:`ownsMaterialPropertyBankWarmInputBuffer`}),Object.freeze({buffer:`materialPropertyBankParticleSizeBuffer`,rowCount:`materialPropertyBankParticleSizeRowCount`,owns:`ownsMaterialPropertyBankParticleSizeBuffer`})]),Qt=`ERR_SPH_DISPERSED_MEDIUM_OPTICS_REMAP_REQUIRED`,$t=`ERR_SPH_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE`,en=8,tn=new WeakMap;function nn({finalStep:e,sourceSphUpload:t,targetSphUpload:n,sourceOptics:r,intermediateUploads:i,sourceFamilyTransitions:a}){if(!e||!t||!n||e.nextParticleUploads?.sphParticleUpload!==n||tn.has(e)||t===n||r!=null&&r===n?.dispersedMediumOptics||!y(n)||!mn(n))throw TypeError(`Fresh dispersed-medium optics replacement requires one exact authenticated terminal particle family`);let o={finalStep:e,sourceSphUpload:t,targetSphUpload:n,sourceOptics:r??null,targetOptics:n.dispersedMediumOptics,intermediateUploads:new Set(i||[]),retiredIntermediateUploads:new Set,sourceFamilyTransitions:[...a||[]].map(e=>({transition:e,rolledBack:!1})),status:`pending-outer-acceptance`,receipt:null,sourceRetirement:null,sourceRetirementConfirmed:r==null,retirementAttemptCount:0,retirementErrors:[]};return tn.set(e,o),o}function rn(e=null){let t=nn(e??{});return Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement-registration.v0`,status:`fresh-dispersed-medium-optics-pending-outer-acceptance`,sourceChildPresent:!!t.sourceOptics,intermediateChildCount:t.intermediateUploads.size,targetChildAuthenticated:!0})}function an({finalStep:e,sourceSphUpload:t,targetSphUpload:n}={}){let r=e?tn.get(e)??null:null;return!r||r.finalStep!==e||r.sourceSphUpload!==t||r.targetSphUpload!==n||e.nextParticleUploads?.sphParticleUpload!==n||n?.dispersedMediumOptics!==r.targetOptics||!y(n)||!mn(n)?null:r}function on(e={}){let t=an(e);if(!t)return null;let{sourceSphUpload:n}=e;if(t.sourceOptics){if(n?.dispersedMediumOptics!==t.sourceOptics||n?.ownsDispersedMediumOpticsBuffer!==!0||!mn(n))return null}else if(y(n))return null;return t}function sn(e={}){let t=an(e);if(!t)return null;let{sourceSphUpload:n}=e;if(t.sourceOptics&&!t.sourceRetirementConfirmed){if(n?.dispersedMediumOptics!==t.sourceOptics||n?.ownsDispersedMediumOpticsBuffer!==!0||!mn(n))return null}else if(!t.sourceOptics&&y(n))return null;return t}function cn(e=null){let t=on(e??{});return!!(t&&t.status===`pending-outer-acceptance`)}function ln(e=null){let t=on(e??{});if(!t||t.status!==`pending-outer-acceptance`)throw TypeError(`Fresh dispersed-medium optics replacement preflight requires its exact pending terminal family`);return Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement-preflight.v0`,status:`fresh-dispersed-medium-optics-commit-preflight-ready`,sourceChildPresent:!!t.sourceOptics,intermediateChildCount:t.intermediateUploads.size,targetChildAuthenticated:!0})}function un(e=null){let t=sn(e??{});if(!t||t.status!==`pending-outer-acceptance`&&t.status!==`commit-retirement-incomplete-quarantined`)throw TypeError(`Fresh dispersed-medium optics replacement commit requires its exact pending or quarantined terminal family`);if(t.status=`commit-retirement-in-progress`,t.retirementAttemptCount+=1,t.retirementErrors=[],t.sourceOptics&&!t.sourceRetirementConfirmed)try{t.sourceRetirement=v(t.sourceSphUpload),t.sourceRetirement?.handled!==!0||t.sourceRetirement?.retirementRequested!==!0||t.sourceRetirement?.status!==`private-sidecar-retirement-requested`||t.sourceRetirement?.buffer!==t.sourceOptics.buffer?t.retirementErrors.push(Error(`Fresh dispersed-medium optics commit could not confirm source-child retirement`)):t.sourceRetirementConfirmed=!0}catch(e){t.retirementErrors.push(e)}for(let e of t.intermediateUploads)if(!(!e||e===t.sourceOptics||t.retiredIntermediateUploads.has(e)))try{te(e)===!0?t.retiredIntermediateUploads.add(e):t.retirementErrors.push(Error(`Fresh dispersed-medium optics commit could not confirm intermediate-child retirement`))}catch(e){t.retirementErrors.push(e)}if(t.retirementErrors.length>0){t.status=`commit-retirement-incomplete-quarantined`;let e=Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0`,status:`fresh-dispersed-medium-optics-commit-incomplete-quarantined`,sourceChildReplaced:!!t.sourceOptics,sourceChildRetirementConfirmed:t.sourceRetirementConfirmed,intermediateChildCount:t.intermediateUploads.size,retiredIntermediateChildCount:t.retiredIntermediateUploads.size,retirementErrorCount:t.retirementErrors.length,retirementAttemptCount:t.retirementAttemptCount,targetChildAuthenticated:!0,retryAuthorityRetained:!0});t.receipt=e;let n=Error(`Fresh dispersed-medium optics replacement commit retirement is incomplete; the exact terminal family is quarantined for retry`);n.code=$t,n.reason=`fresh-dispersed-medium-optics-commit-retirement-incomplete`,n.retryAuthorityRetained=!0;let r={schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-commit-retry-authority.v0`,status:`fresh-dispersed-medium-optics-commit-retry-authority-retained`};throw Object.defineProperties(r,{finalStep:{value:t.finalStep,enumerable:!1},sourceSphUpload:{value:t.sourceSphUpload,enumerable:!1},targetSphUpload:{value:t.targetSphUpload,enumerable:!1},retryCommit:{value:()=>{let e=un({finalStep:t.finalStep,sourceSphUpload:t.sourceSphUpload,targetSphUpload:t.targetSphUpload});try{t.finalStep.dispersedMediumOpticsReplacement=e,t.finalStep.dispersedMediumOpticsReplacementStatus=e.status}catch{}return e},enumerable:!1}}),Object.freeze(r),Object.defineProperties(n,{commitReceipt:{value:e,enumerable:!1},freshDispersedMediumOpticsCommitRetryAuthority:{value:r,enumerable:!1}}),n}t.status=`committed`;let n=Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0`,status:`fresh-dispersed-medium-optics-committed`,sourceChildReplaced:!!t.sourceOptics,intermediateChildCount:t.intermediateUploads.size,retirementErrorCount:0,targetChildAuthenticated:!0});return t.receipt=n,n}function dn(e,{retireTarget:t=!1}={}){if(!e)return Object.freeze({intermediateRetirementErrorCount:0,sourceTransitionRollbackErrorCount:0,targetRetirementErrorCount:0,targetRetirementRequested:!1});let n=0,r=0,i=0,a=!1;for(let t of e.intermediateUploads)if(!e.retiredIntermediateUploads.has(t))try{te(t)===!0?e.retiredIntermediateUploads.add(t):n+=1}catch{n+=1}if(e.status===`pending-outer-acceptance`)for(let t=e.sourceFamilyTransitions.length-1;t>=0;--t){let n=e.sourceFamilyTransitions[t];if(!n.rolledBack)try{n.transition?.rollback?.()===!0?n.rolledBack=!0:r+=1}catch{r+=1}}if(t&&e.status===`pending-outer-acceptance`&&n===0&&r===0)try{let t=v(e.targetSphUpload);a=t?.handled===!0&&t?.retirementRequested===!0&&t?.status===`private-sidecar-retirement-requested`&&t?.buffer===e.targetOptics.buffer,a||(i+=1)}catch{i+=1}return Object.freeze({intermediateRetirementErrorCount:n,sourceTransitionRollbackErrorCount:r,targetRetirementErrorCount:i,targetRetirementRequested:a})}function fn(e=null){let t=on(e??{});if(!t||t.status!==`pending-outer-acceptance`)throw TypeError(`Fresh dispersed-medium optics replacement rejection requires its exact pending terminal family`);let n=dn(t,{retireTarget:!0}),r=n.intermediateRetirementErrorCount+n.sourceTransitionRollbackErrorCount+n.targetRetirementErrorCount;t.status=r===0?`rejected`:on({finalStep:t.finalStep,sourceSphUpload:t.sourceSphUpload,targetSphUpload:t.targetSphUpload})===t?`pending-outer-acceptance`:`rejection-quarantined`;let i=Object.freeze({schema:`peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0`,status:r>0?`fresh-dispersed-medium-optics-rejection-incomplete`:`fresh-dispersed-medium-optics-rejected`,sourceChildPreserved:!!t.sourceOptics,intermediateChildCount:t.intermediateUploads.size,rejectionErrorCount:r,targetChildAuthenticated:!0,targetChildRetirementRequested:n.targetRetirementRequested});return t.receipt=i,i}function pn(e=null){return y(e)}function mn(e=null){if(!pn(e))return!0;let t=e?.dispersedMediumOptics??null,n=e?.particleCount,r=e?.storageGeneration??e?.bufferFamilyGeneration,i=e?.topologyEpoch;return!!(t&&typeof t==`object`&&t.buffer&&t.authority&&t.ownsBuffer===!0&&t.destroyed!==!0&&Number.isSafeInteger(n)&&n>0&&t.particleCount===n&&t.rowCount===n&&t.rowStrideFloats===8&&e.dispersedMediumOpticsAuthority===t.authority&&e.dispersedMediumOpticsBuffer===t.buffer&&e.dispersedMediumOpticsRowCount===t.rowCount&&e.dispersedMediumOpticsRowStrideFloats===t.rowStrideFloats&&e.dispersedMediumOpticsBufferByteLength===t.bufferByteLength&&Number.isSafeInteger(r)&&r>0&&r<=4294967295&&Number.isSafeInteger(i)&&i>=0&&i<=4294967295&&typeof e.identityRevision==`string`&&e.identityRevision.length>0&&e.identityBuffer&&ie(t,{particleCount:n,topologyEpoch:i,identityRevision:e.identityRevision,identityBuffer:e.identityBuffer})&&O(F(t.buffer),t.authority,{upload:t,buffer:t.buffer,particleCount:n,rowCount:t.rowCount,rowStrideFloats:t.rowStrideFloats,bufferByteLength:t.bufferByteLength,particleLineage:{particleCount:n,topologyEpoch:i,identityRevision:e.identityRevision,identityBuffer:e.identityBuffer},requireParticleLineage:!0})&&typeof e.ownsDispersedMediumOpticsBuffer==`boolean`)}function hn(e,t=null){let n=Error(`SPH dispersed-medium optics sidecar requires remap: ${e}`);return n.code=Qt,n.reason=e,t&&typeof t==`object`&&(n.dispersedMediumRemap=Object.freeze({...t})),n}function gn({sourceSphUpload:e,device:t,nextParticleCount:n,nextStorageGeneration:r,nextTopologyEpoch:i,nextIdentityRevision:a}){if(!pn(e))return null;let o=e.dispersedMediumOptics,s=!!(t&&o&&O(t,o.authority,{buffer:o.buffer,particleCount:e.particleCount,rowCount:o.rowCount,rowStrideFloats:o.rowStrideFloats}));if(!mn(e)||!s)throw hn(`source-sidecar-authority-mismatch`,{sourceParticleCount:e?.particleCount??null,sidecarParticleCount:o?.particleCount??null,sourceStorageGeneration:e?.storageGeneration??e?.bufferFamilyGeneration??null,sourceTopologyEpoch:e?.topologyEpoch??null,sourceIdentityRevision:e?.identityRevision??null,exactOpticsChildPresent:o!=null,liveAuthorityValidated:s,exactAuthorityAliased:!!(o&&e.dispersedMediumOpticsAuthority===o.authority)});if(!(n===e.particleCount&&i===e.topologyEpoch&&a===e.identityRevision))throw hn(`successor-particle-lineage-changed`,{sourceParticleCount:e.particleCount,successorParticleCount:n??null,sourceTopologyEpoch:e.topologyEpoch,successorTopologyEpoch:i??null,sourceIdentityRevision:e.identityRevision,successorIdentityRevision:a??null});if(!Number.isSafeInteger(r)||r<=0||r>4294967295)throw hn(`successor-storage-generation-missing`,{successorStorageGeneration:r??null});return{dispersedMediumOptics:o,dispersedMediumOpticsAuthority:e.dispersedMediumOpticsAuthority,dispersedMediumOpticsBuffer:e.dispersedMediumOpticsBuffer,dispersedMediumOpticsRowCount:e.dispersedMediumOpticsRowCount,dispersedMediumOpticsRowStrideFloats:e.dispersedMediumOpticsRowStrideFloats,dispersedMediumOpticsBufferByteLength:e.dispersedMediumOpticsBufferByteLength,ownsDispersedMediumOpticsBuffer:!1}}function _n({sourceSphUpload:e=null,targetSphUpload:t=null}={}){let n=pn(e),r=pn(t);if(!n&&!r)return Object.freeze({transferredOwnedBufferCount:0,rollback(){return!0}});if(!n||!r||!mn(e)||!mn(t)||t.dispersedMediumOptics!==e.dispersedMediumOptics||t.dispersedMediumOpticsAuthority!==e.dispersedMediumOpticsAuthority||t.dispersedMediumOpticsBuffer!==e.dispersedMediumOpticsBuffer||t.particleCount!==e.particleCount||t.topologyEpoch!==e.topologyEpoch||t.identityRevision!==e.identityRevision)throw hn(`ownership-transfer-descriptor-drift`,{sourcePresent:n,targetPresent:r,opticsChildAliased:!!(e?.dispersedMediumOptics&&t?.dispersedMediumOptics===e.dispersedMediumOptics),sourceParticleCount:e?.particleCount??null,targetParticleCount:t?.particleCount??null,sourceTopologyEpoch:e?.topologyEpoch??null,targetTopologyEpoch:t?.topologyEpoch??null,sourceIdentityRevision:e?.identityRevision??null,targetIdentityRevision:t?.identityRevision??null});if(t.ownsDispersedMediumOpticsBuffer!==!1)throw hn(`ownership-transfer-target-already-owned`,{targetOwnsBuffer:t.ownsDispersedMediumOpticsBuffer});if(e.ownsDispersedMediumOpticsBuffer===!0&&(Object.isFrozen(e)||Object.isFrozen(t)))throw TypeError(`SPH dispersed-medium optics ownership transfer requires mutable particle upload descriptors`);if(!oe(e))throw hn(`ownership-transfer-private-record-missing`);return g({sourceSphUpload:e,targetSphUpload:t})}function vn({sourceSphUpload:e,sourceMlsMpmUpload:t,targetSphUpload:n,targetMlsMpmUpload:r}){let i=b(e)||b(n),a=[[e,n],[t,r]],o=[],s=new Set;for(let[e,t]of a){if(!e||!t)throw TypeError(`Material-property auxiliary ownership transfer requires source and target particle uploads`);for(let n of Zt){if(i)for(let r of[e,t])for(let e of[n.buffer,n.rowCount,n.owns]){let t=Object.getOwnPropertyDescriptor(r,e);if(t&&!Object.hasOwn(t,`value`))throw TypeError(`Material-property auxiliary ownership requires data properties`)}let r=e[n.buffer]??null;if(t[n.buffer]!==r||t[n.rowCount]!==(e[n.rowCount]??0))throw RangeError(`Material-property auxiliary ownership transfer rejected ${n.buffer} descriptor drift`);let a=!!(r&&e[n.owns]!==!1);if(a&&s.has(r))throw RangeError(`Material-property auxiliary ownership transfer rejected duplicate source ownership`);a&&s.add(r),o.push({source:e,target:t,fields:n,sourceBuffer:r,owned:a})}}if(o.some(({source:e,target:t,owned:n,fields:r})=>n&&[e,t].some(e=>{if(!i)return Object.isFrozen(e);let t=Object.getOwnPropertyDescriptor(e,r.owns);return t?t.writable!==!0:!Object.isExtensible(e)})))throw TypeError(`Material-property auxiliary ownership transfer requires mutable owner descriptors`);let c=M(t,r),l=[],u=!1,d=()=>{if(u)return!0;c?.rollback();for(let e of[...l].reverse())e.source[e.fields.owns]=e.sourceOwned,e.target[e.fields.owns]=e.targetOwned;return u=!0,!0};try{for(let e of o)e.owned&&(l.push({...e,sourceOwned:e.source[e.fields.owns],targetOwned:e.target[e.fields.owns]}),e.source[e.fields.owns]=!1,e.target[e.fields.owns]=!0)}catch(e){try{d()}catch{}throw e}return Object.freeze({transferredOwnedBufferCount:s.size,rollback:d})}function yn(e,{postMechanicsClosure:r=null,privateChainFamily:i=null,sphParticleState:a,mlsMpmParticleState:o,sphParticleUpload:s,mlsMpmParticleUpload:c,g2pReconstruction:l,schroederFarForceDeltaFusion:u=null,schroederParticleStorageAdoption:d=null,thermalStep:f=null,reactionStep:p=null,mechanicsRefreshStep:m=null,phaseCarrierTransferStep:h=null,replaceDispersedMediumOptics:g=!1,inputResidentProductMass:_=null,mergedResidentProductMass:v=void 0,particlePingPong:y,device:b=null,continuationIdentity:x=null,deferIdentityOwnershipTransfer:C=!1}){let w=e=>{if(!e)return null;let t=F(e);return t&&b&&t!==b?null:se(e,b)};e.retainedThermalOutputBuffers(f);let E=e.retainedReactionOutputBuffers(p),te=e.retainedMechanicsRefreshOutputBuffers(m);e.retainedPhaseCarrierTransferOutputBuffers(h);let D=i??e.selectMlsMpmTerminalParticleFamily({postMechanicsClosure:r,sphParticleState:a,sphParticleUpload:s,g2pReconstruction:l,schroederFarForceDeltaFusion:u,schroederParticleStorageAdoption:d,thermalStep:f,reactionStep:p,mechanicsRefreshStep:m,phaseCarrierTransferStep:h}),O=D.phaseCarrierFamilySelected,k=D.schroederParticleStorageSelected?d:null,re=w(D.stateBuffer),ie=w(D.thermoBuffer),A=w(D.mechanicsBuffer),j=w(k?.identityBuffer||s?.identityBuffer||null),M=k?.identityRequired===!0||s?.identityRequired===!0||S(a),N=v===void 0?E.residentProductMass||_||null:v;if(!re||!A||!ie||M&&!j)return null;let P=!!(j&&!k?.identityBuffer&&s?.identityBuffer===j&&s?.ownsIdentityBuffer!==!1),ce=!!(P&&C!==!0),le=Object.freeze({ownsIdentityBuffer:s?.ownsIdentityBuffer,identityOwnership:s?.identityOwnership}),I=D.particleCount,ue=Number(s?.storageGeneration??s?.bufferFamilyGeneration),de=Number(c?.storageGeneration??c?.bufferFamilyGeneration),fe=Number.isInteger(ue)&&ue>0&&ue<=4294967295&&ue===de,pe=Number(x?.storageGeneration),L=Number.isInteger(pe)&&pe>0&&pe<=4294967295?pe:fe?ue%4294967294+1:null,me=Number(s?.positionEpoch??a?.positionEpoch),he=Number(x?.positionEpoch),ge=Number.isInteger(he)&&he>=0&&he<=4294967295?he:Number.isInteger(me)&&me>=0?me%4294967295+1:y.nextStep,R=Number(s?.topologyEpoch??a?.topologyEpoch),_e=!!(k||D.phaseSlotRefinementSelected);if(_e&&R===4294967295){let e=Error(`Particle storage changed topology at UINT_MAX; topologyEpoch cannot advance without wraparound`);throw e.code=`ERR_SCHROEDER_SPATIAL_TOPOLOGY_TRANSITION_EPOCH_EXHAUSTED`,e}let ve=Number(x?.physicsTick),ye=Number.isInteger(ve)&&ve>=0&&ve<=4294967295?ve:y.nextStep,be=Number(x?.physicsSubstep),xe=Number.isInteger(be)&&be>=0&&be<=4294967295?be:0,z=Number(x?.topologyEpoch),B=Number.isInteger(z)&&z>=0&&z<=4294967295?z:Number.isInteger(R)&&R>=0&&R<=4294967295?R+ +!!_e:null,Se=Number(x?.chartEpoch),V=Number.isInteger(Se)&&Se>=0&&Se<=4294967295?Se:s?.chartEpoch??a?.chartEpoch??0,Ce=Number(x?.levelEpoch),we=Number.isInteger(Ce)&&Ce>=0&&Ce<=4294967295?Ce:ge,H=Number(x?.supportEpoch),Te=Number.isInteger(H)&&H>=0&&H<=4294967295?H:ge;if(D.phaseSlotRefinementSelected&&(!Number.isInteger(R)||R<0||B<=R))throw TypeError(`Refined particle continuation requires an advancing topology epoch`);let Ee=k?`${k?.identityRevision||s?.identityRevision||a?.identityRevision||`particle-identity`}:ss-topology:${y.nextStep}`:s?.identityRevision||a?.identityRevision||null,De=g===!0?null:gn({sourceSphUpload:s,device:b,nextParticleCount:I,nextStorageGeneration:L,nextTopologyEpoch:B,nextIdentityRevision:Ee}),Oe=D.phaseSlotRefinementSelected?`phase-slot-refinement`:D.vaporAerosolExchangeSelected?`vapor-aerosol-exchange`:O?`sph-phase-carrier-transfer`:k?`schroeder-particle-storage-materialization`:null,ke=D.vaporAerosolExchangeSelected?`exchange-mechanics-refresh`:k?`schroeder-particle-storage-materialization`:te.mechanicsBuffer?`mechanics-constitutive-refresh`:O?`sph-phase-carrier-transfer`:null,U={residentProductMass:N,sphParticleUpload:{schema:n,status:`webgpu-uploaded`,sourceSchema:a.schema,sourceStage:Oe,particleCount:I,storageGeneration:L,bufferFamilyGeneration:L,bufferFamilyGenerationStatus:L==null?`resident-particle-buffer-family-generation-rejected-source-mismatch`:`resident-particle-buffer-family-generation-advanced`,physicsTick:ye,physicsSubstep:xe,positionEpoch:ge,topologyEpoch:B,chartEpoch:V,levelEpoch:we,supportEpoch:Te,stateStrideBytes:a.stateStrideBytes,thermoStrideBytes:a.thermoStrideBytes,stateBufferByteLength:Math.max(Number(re?.size)||0,I*(a.stateStrideBytes??ae*Float32Array.BYTES_PER_ELEMENT)),thermoBufferByteLength:Math.max(Number(ie?.size)||0,I*(a.thermoStrideBytes??ee*Float32Array.BYTES_PER_ELEMENT)),identitySchema:k?.identitySchema||s?.identitySchema||`peercompute.ulg.sph-gpu-particle-identity-buffer.v0`,identityStrideBytes:k?.identityStrideBytes||s?.identityStrideBytes||ne*Uint32Array.BYTES_PER_ELEMENT,identityBufferByteLength:I*(k?.identityStrideBytes||s?.identityStrideBytes||ne*Uint32Array.BYTES_PER_ELEMENT),identityRequired:M,identityRevision:Ee,phaseCarrierPlan:s?.phaseCarrierPlan?{...s.phaseCarrierPlan}:a?.phaseCarrierPlan?{...a.phaseCarrierPlan}:null,...s?.aerosolFamily?{aerosolFamily:s.aerosolFamily}:{},stateBuffer:re,thermoBuffer:ie,identityBuffer:j,...De||{},renderDomainKeys:{...k?.renderDomainKeys||s?.renderDomainKeys||a?.renderDomainKeys||{}},materialPropertyBankWarmInputBuffer:s?.materialPropertyBankWarmInputBuffer??null,materialPropertyBankParticleSizeBuffer:s?.materialPropertyBankParticleSizeBuffer??null,materialPropertyBankWarmInputRowCount:s?.materialPropertyBankWarmInputRowCount??0,materialPropertyBankParticleSizeRowCount:s?.materialPropertyBankParticleSizeRowCount??0,ownsStateBuffer:!0,ownsThermoBuffer:D.thermoSource!==`source-thermo-buffer`,ownsIdentityBuffer:!!j&&(k?.identityBuffer?!0:ce),identityOwnership:j?k?.identityBuffer?`owned-materialized-topology-output`:ce?`owned-source-to-continuation-transfer`:P?`deferred-source-to-continuation-transfer`:`borrowed-external-identity-buffer`:`legacy-no-identity-buffer`,ownsMaterialPropertyBankWarmInputBuffer:!1,ownsMaterialPropertyBankParticleSizeBuffer:!1,slot:y.nextSlot,sourceSlot:y.sourceSlot,nextSlot:y.nextSlot,step:y.nextStep,time:y.nextTime,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},mlsMpmParticleUpload:{schema:t,status:`webgpu-uploaded`,sourceSchema:o.schema,sourceStage:ke,particleCount:I,storageGeneration:L,bufferFamilyGeneration:L,bufferFamilyGenerationStatus:L==null?`resident-particle-buffer-family-generation-rejected-source-mismatch`:`resident-particle-buffer-family-generation-advanced`,physicsTick:ye,physicsSubstep:xe,positionEpoch:ge,topologyEpoch:B,chartEpoch:V,levelEpoch:we,supportEpoch:Te,mechanicsStrideBytes:o.mechanicsStrideBytes,phaseCarrierPlan:c?.phaseCarrierPlan?{...c.phaseCarrierPlan}:o?.phaseCarrierPlan?{...o.phaseCarrierPlan}:a?.phaseCarrierPlan?{...a.phaseCarrierPlan}:null,mechanicsBufferByteLength:Math.max(Number(A?.size)||0,I*(o.mechanicsStrideBytes??T*Float32Array.BYTES_PER_ELEMENT)),mechanicsBuffer:A,materialPropertyBankWarmInputBuffer:c?.materialPropertyBankWarmInputBuffer??null,materialPropertyBankParticleSizeBuffer:c?.materialPropertyBankParticleSizeBuffer??null,materialPropertyBankWarmInputRowCount:c?.materialPropertyBankWarmInputRowCount??0,materialPropertyBankParticleSizeRowCount:c?.materialPropertyBankParticleSizeRowCount??0,ownsMechanicsBuffer:!0,ownsMaterialPropertyBankWarmInputBuffer:!1,ownsMaterialPropertyBankParticleSizeBuffer:!1,slot:y.nextSlot,sourceSlot:y.sourceSlot,nextSlot:y.nextSlot,step:y.nextStep,time:y.nextTime,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}};g!==!0&&!pn(U.sphParticleUpload)&&oe(U.sphParticleUpload);let W=null,Ae=null;try{if(ce&&Object.isFrozen(s))throw TypeError(`Identity ownership transfer requires a mutable source SPH upload descriptor`);C!==!0&&(W=vn({sourceSphUpload:s,sourceMlsMpmUpload:c,targetSphUpload:U.sphParticleUpload,targetMlsMpmUpload:U.mlsMpmParticleUpload}),g!==!0&&(Ae=_n({sourceSphUpload:s,targetSphUpload:U.sphParticleUpload}))),ce&&(s.ownsIdentityBuffer=!1,s.identityOwnership=`transferred-to-next-resident-continuation`)}catch(e){try{ce&&(s.ownsIdentityBuffer=le.ownsIdentityBuffer,s.identityOwnership=le.identityOwnership)}catch{}try{Ae?.rollback?.()}catch{}try{W?.rollback?.()}catch{}throw e}return D.phaseSlotRefinementSelected&&e.phaseSlotOwnershipRollbacks.set(r.phaseSlotRefinementStep,()=>{W?.rollback?.(),Ae?.rollback?.(),ce&&(s.ownsIdentityBuffer=le.ownsIdentityBuffer,s.identityOwnership=le.identityOwnership,U.sphParticleUpload.ownsIdentityBuffer=!1,U.sphParticleUpload.identityOwnership=`rolled-back-phase-slot-continuation`)}),U}async function bn(e,t){let n=await import(`./sphMlsMpmPostMechanicsClosure-e_kvsCDR.js`).then(e=>e.w),r=await import(`./sphGpuBuffers-CALn-m84.js`).then(e=>e.A),i=n.resolveMlsMpmChainPrivateSource(t),{device:a,sphParticleState:o,mlsMpmParticleState:s,sphParticleUpload:c,mlsMpmParticleUpload:l}=i;if(!o||!s)throw TypeError(`Private chain lost its captured host descriptors`);let u=(e,t)=>{if(!Number.isInteger(e)||e<0||e>=4294967295)throw RangeError(`Private chain ${t} exhausted`);return e+1},d=c.slot??0,f=yn(e,{postMechanicsClosure:t,privateChainFamily:i.particleFamily,device:a,sphParticleState:o,mlsMpmParticleState:s,sphParticleUpload:c,mlsMpmParticleUpload:l,thermalStep:t.thermalStep,reactionStep:t.reactionStep,phaseCarrierTransferStep:t.phaseCarrierTransferStep,mechanicsRefreshStep:t.mechanicsRefreshStep,replaceDispersedMediumOptics:!0,mergedResidentProductMass:i.residentProductMass,deferIdentityOwnershipTransfer:!0,continuationIdentity:{physicsTick:c.physicsTick,physicsSubstep:u(c.physicsSubstep,`substep`),storageGeneration:u(c.storageGeneration,`storage generation`),positionEpoch:u(c.positionEpoch,`position epoch`),levelEpoch:u(c.levelEpoch,`level epoch`),supportEpoch:u(c.supportEpoch,`support epoch`)},particlePingPong:{sourceSlot:d,nextSlot:+(d===0),nextStep:o.step??0,nextTime:o.time??0}});if(!f)throw TypeError(`Private chain has no complete retained particle family`);let p=n.claimMlsMpmChainPrivateContinuation(t,{nextParticleUploads:f}),m=null,h=null,g=!1,_=()=>{if(!m)throw TypeError(`Private chain retirement requires the owning batch fence`);return h||=n.retireMlsMpmPostMechanicsClosureOutputsAfter(t,{after:m}).then(()=>r.retireSphExactMassChainPrivateContinuation({closure:t,claim:p,nextParticleUploads:f,queueOrdered:g})).catch(e=>{throw h=null,e}),h};await r.bindSphExactMassChainPrivateContinuation({closure:t,claim:p,nextParticleUploads:f,retireOwner:_});let v=(e,t)=>({...e,...Object.fromEntries([`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`].map(e=>[e,t[e]])),step:e.step??0,time:e.time??0});return Object.freeze({schema:`peercompute.ulg.mls-mpm-private-chain-continuation.v1`,status:`private-chain-awaiting-batch-admission`,residentContinuationReady:!1,pendingBatchAdmission:!0,nextParticleUploads:f,claim:p,clock:i.clock,sphParticleState:v(o,f.sphParticleUpload),mlsMpmParticleState:v(s,f.mlsMpmParticleUpload),releaseImmediatePredecessor(){return r.releaseSphExactMassChainImmediatePredecessor({closure:t,claim:p,nextParticleUploads:f})},retire(e,{queueOrdered:t=!1}={}){if(!e||typeof e.then!=`function`)throw TypeError(`Private chain retirement requires a batch completion promise`);return h||(m=e,g=t===!0),_()}})}function $(e,t,n=Error){let r=new n(e);return r.code=`ERR_SPH_REACTION_PLACEMENT_CONTINUATION_${t}`,r}function xn(e,{device:t,reactionStep:n,sphParticleState:r,mlsMpmParticleState:i,sphParticleUpload:a,mlsMpmParticleUpload:o,placementArtifact:s=(n?.result||n)?.reactionSummary?.reactionProductPlacementSubmissionArtifact??null,positionEpochFloorReceipt:c=(n?.result||n)?.reactionPlacementPositionEpochFloorReceipt??null,sourceSlot:l=a?.slot??o?.slot??0,dt:u=0}={}){if(!t?.queue||typeof t.queue.onSubmittedWorkDone!=`function`)throw $(`reaction placement continuation adoption requires a queue-fence-capable WebGPU device`,`DEVICE`,TypeError);let d=n?.result||n||null;if(d?.schema!==`peercompute.ulg.sph-gpu-reaction-step.v0`||d.backend!==`webgpu`||d.status!==`reaction-step-executed`||d.readbackMode!==e.NO_FULL_READBACK_MODE||d.retainedOutputParticleBuffers!==!0)throw $(`continuation adoption requires an exact retained no-readback WebGPU reaction result`,`RESULT`);if(d.reactionPlacementPositionEpochFloorReceipt!==c||d.canonicalReactionPlacementSourceFamily!==!0||d.reactionPlacementDestinationOwnershipTransferred!==!0||d.reactionPlacementDestinationReturnScheduled===!0||typeof d.destroyOutputParticleBuffers!=`function`)throw $(`reaction result does not carry a live transferred placement-destination owner`,`OWNERSHIP`);let f=Number(r?.particleCount);if(!Number.isInteger(f)||f<1||i?.particleCount!==f||a?.status!==`webgpu-uploaded`||o?.status!==`webgpu-uploaded`||a.particleCount!==f||o.particleCount!==f)throw $(`source particle upload family is incomplete or internally misaligned`,`SOURCE_LINEAGE`);let p=_e(s),m=!!(s&&Object.isFrozen(s)&&s.schema===`peercompute.ulg.schroeder-spatial-reaction-product-placement-submission-artifact.v3`&&s.status===`schroeder-spatial-reaction-product-placement-gpu-resident-submitted`&&s.submitPerformed===!0&&s.gpuResident===!0&&s.submissionAuthenticated===!0&&s.destinationSafetyAuthenticated===!0&&s.placementOutcomeObserved===!1&&s.transactionalPublicationGateEncoded===!0&&s.transactionalTerminalSealEncoded===!0&&s.transactionalFailClosedRecoveryEncoded===!0&&s.transactionalAuxiliaryMaterializationEncoded===!0&&s.destinationPublicationMode===`gpu-terminal-safe-placed-or-exact-pre-reaction-fallback`&&s.positionMayChange===!0&&s.topologyMayChange===!0&&s.placementSourceFamily&&s.authority);if(!p&&!m)throw $(`continuation adoption requires the exact submitted reaction-placement artifact`,`ARTIFACT`);let h=s.placementSourceFamily??null,g=h?.ancestorPublicGeneration??null;if(!R(c,{device:t,ancestorPublicGeneration:g}))throw $(`continuation adoption requires the exact authenticated placement position-epoch floor`,`POSITION_EPOCH`);if(d.canonicalReactionPlacementGenerationId!==h.generationId||d.canonicalReactionPlacementAncestorGenerationId!==h.ancestorPublicGenerationId)throw $(`reaction result does not identify the submitted placement lineage`,`SOURCE_LINEAGE`);if(!(d.stateBuffer===s.placedDestinationStateBuffer&&d.thermoBuffer===s.placedDestinationThermoBuffer&&d.mechanicsBuffer===s.placedDestinationMechanicsBuffer&&d.stateBuffer===h.placedDestinationStateBuffer&&d.thermoBuffer===h.placedDestinationThermoBuffer&&d.mechanicsBuffer===h.placedDestinationMechanicsBuffer))throw $(`reaction result buffers do not match the exact placed destination family`,`DESTINATION_IDENTITY`);let _=a?.identityBuffer??null;if(h.particleCount!==f||h.identityBuffer!==_||g?.source?.sourceStateBuffer!==a.stateBuffer)throw $(`source particle uploads do not match the placement ancestor and stable identity lineage`,`SOURCE_LINEAGE`);let v=[d.stateBuffer,d.thermoBuffer,d.mechanicsBuffer,a.stateBuffer,a.thermoBuffer,_,o.mechanicsBuffer].filter(Boolean);if(h.deviceId!==P(t)||s.authority?.deviceId!==P(t)||v.some(e=>F(e)!==t))throw $(`placement continuation buffers or lineage belong to another WebGPU device`,`DEVICE_MISMATCH`);if(c.destinationStorageGeneration!==h.placedDestinationStorageGeneration||!Number.isInteger(c.positionEpochFloor)||c.positionEpochFloor<0)throw $(`placement continuation storage or position identity is inconsistent`,`IDENTITY`);let y=e.reactionOutputComponentMutations(d);if(y.state!==!0||y.thermo!==!0||y.mechanics!==!0)throw $(`retained reaction result does not authorize all placed destination components`,`MUTATION_AUTHORITY`);let b=Number(r.step??0),x=Number(r.time??0),S=Number(u),C=+(l===1),w=yn(e,{sphParticleState:r,mlsMpmParticleState:i,sphParticleUpload:a,mlsMpmParticleUpload:o,g2pReconstruction:null,reactionStep:d,particlePingPong:{sourceSlot:C,nextSlot:+(C===0),step:Number.isFinite(b)?b:0,nextStep:(Number.isFinite(b)?b:0)+1,time:Number.isFinite(x)?x:0,nextTime:(Number.isFinite(x)?x:0)+(Number.isFinite(S)?S:0)},device:t,continuationIdentity:{storageGeneration:c.destinationStorageGeneration,positionEpoch:c.positionEpochFloor}});if(w?.sphParticleUpload?.stateBuffer!==d.stateBuffer||w.sphParticleUpload.thermoBuffer!==d.thermoBuffer||w.mlsMpmParticleUpload?.mechanicsBuffer!==d.mechanicsBuffer||w.sphParticleUpload.identityBuffer!==_)throw $(`retained placement destination could not produce one exact particle upload family`,`UPLOAD_FAMILY`);let T=null,E={schema:e.ULG_SPH_REACTION_PLACEMENT_CONTINUATION_ADOPTION_SCHEMA,status:`sph-reaction-placement-continuation-adopted`,ready:!0,authenticated:!0,deviceId:P(t),particleCount:f,placementArtifact:s,positionEpochFloorReceipt:c,sourceFamily:h,ancestorPublicGeneration:g,stateBuffer:d.stateBuffer,thermoBuffer:d.thermoBuffer,mechanicsBuffer:d.mechanicsBuffer,identityBuffer:_,storageGeneration:c.destinationStorageGeneration,positionEpoch:c.positionEpochFloor,sphParticleUpload:w.sphParticleUpload,mlsMpmParticleUpload:w.mlsMpmParticleUpload,fullParticleReadbackPerformed:!1,releaseAfterSubmittedWork({after:n=null}={}){if(T)return T;let r=n??t.queue.onSubmittedWorkDone();if(!r?.then)throw $(`placement continuation release requires an exact submitted-work fence`,`RELEASE_FENCE`,TypeError);T=Promise.resolve(r).then(e=>{if(e!==!0&&e!==void 0)throw $(`placement continuation release fence was not confirmed`,`RELEASE_FENCE`);return d.destroyOutputParticleBuffers()}).then(t=>{if(t!==!0)throw $(`reaction placement destination owner did not confirm release`,`RELEASE_OWNER`);w.sphParticleUpload.ownsIdentityBuffer===!0&&_&&(_.destroy?.(),w.sphParticleUpload.ownsIdentityBuffer=!1,w.sphParticleUpload.identityOwnership=`released-with-placement-continuation-owner`);let n=new Set;for(let e of[w.sphParticleUpload,w.mlsMpmParticleUpload])for(let t of Zt){let r=e[t.buffer]??null;e[t.owns]!==!0||!r||(n.has(r)||(r.destroy?.(),n.add(r)),e[t.owns]=!1)}let r=e.reactionPlacementContinuationAdoptionRecords.get(E);return r&&(r.released=!0),!0});let i=e.reactionPlacementContinuationAdoptionRecords.get(E);return i&&(i.releaseScheduled=!0,i.releasePromise=T),T}};return Object.freeze(E),e.reactionPlacementContinuationAdoptionRecords.set(E,{device:t,result:d,placementArtifact:s,positionEpochFloorReceipt:c,sourceFamily:h,nextParticleUploads:w,releaseScheduled:!1,releasePromise:null,released:!1}),E}function Sn(e,t,{device:n=null}={}){let r=e.reactionPlacementContinuationAdoptionRecords.get(t);return!!(r&&Object.isFrozen(t)&&t.schema===e.ULG_SPH_REACTION_PLACEMENT_CONTINUATION_ADOPTION_SCHEMA&&t.ready===!0&&t.authenticated===!0&&(!n||r.device===n)&&t.deviceId===P(r.device)&&t.placementArtifact===r.placementArtifact&&t.positionEpochFloorReceipt===r.positionEpochFloorReceipt&&t.sourceFamily===r.sourceFamily&&t.sphParticleUpload===r.nextParticleUploads.sphParticleUpload&&t.mlsMpmParticleUpload===r.nextParticleUploads.mlsMpmParticleUpload&&t.stateBuffer===t.sphParticleUpload.stateBuffer&&t.thermoBuffer===t.sphParticleUpload.thermoBuffer&&t.mechanicsBuffer===t.mlsMpmParticleUpload.mechanicsBuffer)}function Cn(e,t){let n=e.reactionPlacementContinuationAdoptionRecords.get(t);if(!n)throw $(`unknown or structurally copied placement continuation adoption`,`BRAND`);return Object.freeze({schema:`peercompute.ulg.sph-reaction-placement-continuation-adoption-liveness.v1`,status:n.released?`sph-reaction-placement-continuation-released`:n.releaseScheduled?`sph-reaction-placement-continuation-release-scheduled`:`sph-reaction-placement-continuation-live`,live:!n.releaseScheduled&&!n.released,releaseScheduled:n.releaseScheduled,released:n.released,releasePromise:n.releasePromise})}export{Xt as C,Ke as D,Xe as E,qe as O,Rt as S,Dt as T,Cn as _,yn as a,Yt as b,bn as c,ln as d,nn as f,hn as g,mn as h,xn as i,Pe as k,cn as l,fn as m,en as n,dn as o,rn as p,$t as r,un as s,Qt as t,Sn as u,vn as v,Lt as w,Pt as x,_n as y};
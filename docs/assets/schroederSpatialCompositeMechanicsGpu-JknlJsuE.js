import{t as e}from"./preload-helper-CwQZjUKM.js";import{Gt as t,Qm as n,Ut as r,Wt as i,dh as a,fh as o,lh as s,ot as c,rh as l,u,uh as d,z as f,zu as p}from"./src-CRkCE8TS.js";import{K as m,q as h}from"./wgsl-c9Oa-8K5.js";import"./schroederSpatialMechanicsFieldView-CoHsl554.js";import{Rt as g,Sn as _,bn as v,p as y,xn as b,yn as x}from"./sphGpuBuffers-s0qVcU5j.js";import{E as S,Ft as C,It as w}from"./lawAdapterContract-BD2LSImo.js";import{A as T,F as E,P as D,R as O,_ as k,f as A,g as ee,l as j,m as M,y as N,z as P}from"./webgpuComputeLayout-40Q0HyHX.js";import{E as F}from"./sphPhaseCarrierTransferGpu-BKSV1pbz.js";import{c as te,i as I,l as ne,s as L}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{L as re}from"./sphRetiredExactStubs-BQvXWzbB.js";import{C as ie,V as ae,o as oe,x as se}from"./schroederSpatialEpochGpu-Bhy_9tMO.js";import{i as R,n as ce,t as le}from"./sphGpuReadbackTelemetry-Df-9bovo.js";import{n as ue}from"./sphMlsMpmKernelBundleLoader-BvHUaFXX.js";import{c as de,f as fe,o as pe}from"./sphResidentProductHistoryGpu-Dp6rUrwU.js";import{A as me,b as he,y as ge}from"./schroederSpatialEpochTransaction-CWkX6YIu.js";import{$ as _e,D as ve,H as ye,J as be,K as xe,O as Se,Q as Ce,V as we,Y as Te,dt as Ee,mt as De,nt as Oe,pt as ke,q as Ae,tt as je}from"./schroederFusedFineSubstepGpu-DmvYRaXo.js";import{L as z,_t as Me,q as Ne,z as Pe}from"./sphSpatialGasLedgerEosGpu-B7vahLGR.js";var Fe=u.length,Ie=f.length,Le=c.length,B=`peercompute.ulg.mls-mpm-p2g-backend-policy.v0`,Re=`cpu-reference`,V=`resident-scatter`,ze=`ocean-tiled-experimental`,Be=`disabled`,Ve=`required`;function He(e={},{productRowsAdvertised:t,productEventRowCapacity:n}={}){return typeof t!=`boolean`||!Number.isSafeInteger(n)||n<0||!(e?.backend===`webgpu`&&e?.mechanicsFieldMode===`required`&&e?.mechanicsFieldViewEnabled===!0&&e?.residentProductMassProductEventBufferDeviceMismatch===!1&&e?.residentProductMassCoupledEventCount===0&&e?.residentProductMassCoupledUnplacedMassKg===0)?!1:t===!0?n>0&&e?.residentProductMass!==null&&e?.residentProductMass!==void 0&&e?.residentProductMassProductEventDispatchMode===`gpu-authenticated-gas-only-no-mechanics-scatter`&&e?.residentProductMassGridCouplingStatus===`resident-product-mass-gas-only-certified-no-mechanics-p2g-scatter`&&e?.residentProductMassInputProductEventCountAuthority===`gpu-authored-filtered-live-prefix`&&e?.residentProductMassInputProductEventCountHostKnown===!1&&e?.residentProductMassInputProductEventRowCapacity===n:n===0&&e?.residentProductMass===null&&e?.residentProductMassStatus===null&&e?.residentProductMassInputProductEventCount===0&&e?.residentProductMassInputProductEventRowCapacity===0&&e?.residentProductMassInputProductEventCountAuthority===`host-exact-or-sparse-scan-bound`&&e?.residentProductMassInputProductEventCountHostKnown===!0&&e?.residentProductMassProductEventDispatchMode===`none`&&e?.residentProductMassGridCouplingStatus===null}var H={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,INDIRECT:globalThis.GPUBufferUsage?.INDIRECT??256,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},Ue={READ:globalThis.GPUMapMode?.READ??1},We=Object.freeze([5,5,5]),Ge=1,Ke=`particle-parallel-scatter-p2g-stress-momentum-projection`,qe=`full-parity-readback`,Je=`no-full-readback`,Ye=new Float32Array(Le),Xe=4,Ze=144,U=192,Qe=224,$e=208,W=32,et=64,tt=b*Float32Array.BYTES_PER_ELEMENT,nt=_*Float32Array.BYTES_PER_ELEMENT,rt=v*Uint32Array.BYTES_PER_ELEMENT,G=x*Float32Array.BYTES_PER_ELEMENT,it=`peercompute.ulg.schroeder-spatial-epoch.v1`,at=`peercompute.ulg.schroeder-spatial-epoch-generation.v1`,ot=new WeakMap,st=new WeakMap,ct=new WeakMap,lt=new WeakMap,ut=`
struct ProductRouteCertificateParams {
  expected_magic: u32,
  expected_version: u32,
  expected_ready_status: u32,
  expected_generation: u32,
  expected_seal: u32,
  expected_row_capacity: u32,
  expected_row_stride_vec4: u32,
  _pad0: u32,
};

@group(0) @binding(0) var<storage, read> product_events: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read_write> mechanics_field_view: array<atomic<u32>>;
@group(0) @binding(2) var<storage, read> product_history_control: array<u32>;
@group(0) @binding(3) var<uniform> certificate: ProductRouteCertificateParams;

const PRODUCT_EVENT_ROW_STRIDE_VEC4: u32 = ${Le/4}u;
const PRODUCT_ROUTE_GAS: f32 = 1.0;
const FIELD_PRODUCT_ROUTE_REJECTED: u32 = 12u;

fn fail_close_product_route_certificate() {
  if (arrayLength(&mechanics_field_view) > 2u) {
    atomicOr(&mechanics_field_view[2u], FIELD_PRODUCT_ROUTE_REJECTED);
  }
}

fn finite_nonnegative(value: f32) -> bool {
  let bits = bitcast<u32>(value);
  return value >= 0.0 && (bits & 0x7f800000u) != 0x7f800000u;
}

fn product_history_control_admitted() -> bool {
  if (
    certificate.expected_row_stride_vec4 != PRODUCT_EVENT_ROW_STRIDE_VEC4
    || certificate.expected_row_capacity == 0u
    || arrayLength(&product_history_control) < 8u
  ) {
    return false;
  }
  let live_row_count = product_history_control[3u];
  return product_history_control[0u] == certificate.expected_magic
    && product_history_control[1u] == certificate.expected_version
    && product_history_control[2u] == certificate.expected_ready_status
    && live_row_count <= certificate.expected_row_capacity
    && product_history_control[4u] == certificate.expected_row_capacity
    && product_history_control[5u] == certificate.expected_row_stride_vec4
    && product_history_control[6u] == certificate.expected_generation
    && product_history_control[7u] == certificate.expected_seal
    && certificate.expected_row_capacity
      <= arrayLength(&product_events) / PRODUCT_EVENT_ROW_STRIDE_VEC4;
}

@compute @workgroup_size(${et})
fn certify_resident_product_gas_only(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let row_index = global_id.x;
  if (row_index >= certificate.expected_row_capacity) {
    return;
  }
  if (!product_history_control_admitted()) {
    fail_close_product_route_certificate();
    return;
  }
  let live_row_count = product_history_control[3u];
  if (row_index >= live_row_count) {
    return;
  }
  let row_base = row_index * PRODUCT_EVENT_ROW_STRIDE_VEC4;
  let routing_id = product_events[row_base + 2u].z;
  let unplaced_mass_kg = product_events[row_base + 3u].y;
  if (
    !finite_nonnegative(unplaced_mass_kg)
    || (unplaced_mass_kg > 0.0 && routing_id != PRODUCT_ROUTE_GAS)
  ) {
    fail_close_product_route_certificate();
  }
}
`,dt=new WeakMap,ft=N({producerFamily:`mls-mpm-p2g-submitted-temporaries`}),pt=7,K=Object.freeze({disabled:0,taitCondensed:1,gasLinearized:2});function mt(e,t){return e*t}function ht(e,t,n,r){if(!Number.isSafeInteger(r)||r<=0)return!1;let i=mt(r,tt),a=mt(r,nt),o=mt(r,G),s=mt(r,rt),c=[[t?.stateBuffer,i],[t?.thermoBuffer,a],[n?.mechanicsBuffer,o]];return!!(t?.schema===`peercompute.ulg.sph-gpu-particle-buffer-set.v0`&&n?.schema===`peercompute.ulg.mls-mpm-gpu-particle-buffer-set.v0`&&t?.particleCount===r&&n?.particleCount===r&&t?.stateStrideBytes===tt&&t?.thermoStrideBytes===nt&&t?.identityStrideBytes===rt&&n?.mechanicsStrideBytes===G&&t?.stateBufferByteLength===i&&t?.thermoBufferByteLength===a&&t?.identityBufferByteLength===s&&n?.mechanicsBufferByteLength===o&&c.every(([t,n])=>{let r=Number(t?.size);return!!(t&&t.destroyed!==!0&&Number.isFinite(r)&&r>=n&&L(t,e))})&&t?.identityBuffer&&t.identityBuffer.destroyed!==!0&&Number.isFinite(Number(t.identityBuffer.size))&&Number(t.identityBuffer.size)>=s&&L(t.identityBuffer,e))}function q(e,t,n={}){let r=t?.transactionMode===`fine`,i=t?.transactionMode===`coarse-terminal`;return!!(t&&e===t.projection&&e?.backend===`webgpu`&&e?.status===`projected`&&(r?e?.fusedFineSubstepTransaction===t.transaction&&e?.fineMicroepochAuthority===t.microepochAuthority&&e?.fusedCoarseTerminalTransaction==null:i&&e?.fusedCoarseTerminalTransaction===t.transaction&&e?.terminalMicroepochAuthority===t.microepochAuthority&&e?.fusedFineSubstepTransaction==null)&&e?.sourceParticleContinuation===t.particleContinuation&&e?.proposalMode===t.proposalMode&&e?.mechanicsFieldViewExecution===t.fieldExecution&&e?.mechanicsFieldViewBuffer===t.fieldBuffer&&t.fieldExecution?.ownerRuntime===t.fieldRuntime&&t.fieldRuntime?.ownsExecution?.(t.fieldExecution)===!0&&t.fieldRuntime?.isExecutionSubmitted?.(t.fieldExecution)===!0&&t.fieldExecution?.stableCandidateOrderBuffer===t.stableCandidateOrderBuffer&&t.fieldExecution?.stableCandidateOrderCount===t.stableCandidateOrderCount&&t.fieldExecution?.stableCandidateOrderPolicy===t.stableCandidateOrderPolicy&&t.fieldExecution?.ownsStableCandidateOrderBuffer===!1&&t.stableCandidateOrderBuffer?.destroyed!==!0&&Number(t.stableCandidateOrderBuffer?.size)===t.stableCandidateOrderBufferSize&&L(t.stableCandidateOrderBuffer,t.device)&&e?.mechanicsFieldMutationInputOrdinal===t.inputOrdinal&&e?.mechanicsFieldMutationOutputOrdinal===t.outputOrdinal&&e?.mechanicsFieldMutationInputStateEncoding===t.inputEncoding&&e?.mechanicsFieldMutationOutputStateEncoding===t.outputEncoding&&Object.is(e?.ambientPressurePa,t.pressureAmbientPressurePa)&&Object.is(e?.internalPressureScale,t.pressureInternalScale)&&e?.mechanicsFieldPressureRequiredConsumerMask===t.pressureRequiredConsumerMask&&e?.dt===t.dt&&e?.gridSpacingM===t.gridSpacingM&&e?.gridNodeCount===t.gridNodeCount&&e?.gridShift===t.gridShift&&e?.particleCount===t.particleCount&&Array.isArray(e?.gridDims)&&e.gridDims.length===t.gridDims.length&&t.gridDims.every((t,n)=>e.gridDims[n]===t)&&t.sphParticleUpload?.stateBuffer===t.stateBuffer&&t.sphParticleUpload?.thermoBuffer===t.thermoBuffer&&t.sphParticleUpload?.identityBuffer===t.identityBuffer&&t.mlsMpmParticleUpload?.mechanicsBuffer===t.mechanicsBuffer&&t.sphParticleUpload?.particleCount===t.particleCount&&t.mlsMpmParticleUpload?.particleCount===t.particleCount&&t.sphParticleUpload?.stateStrideBytes===t.stateStrideBytes&&t.sphParticleUpload?.thermoStrideBytes===t.thermoStrideBytes&&t.sphParticleUpload?.identityStrideBytes===t.identityStrideBytes&&t.mlsMpmParticleUpload?.mechanicsStrideBytes===t.mechanicsStrideBytes&&t.sphParticleUpload?.stateBufferByteLength===t.stateBufferByteLength&&t.sphParticleUpload?.thermoBufferByteLength===t.thermoBufferByteLength&&t.sphParticleUpload?.identityBufferByteLength===t.identityBufferByteLength&&t.mlsMpmParticleUpload?.mechanicsBufferByteLength===t.mechanicsBufferByteLength&&Number(t.stateBuffer?.size)===t.stateBufferSize&&Number(t.thermoBuffer?.size)===t.thermoBufferSize&&Number(t.mechanicsBuffer?.size)===t.mechanicsBufferSize&&Number(t.identityBuffer?.size)===t.identityBufferSize&&ht(t.device,t.sphParticleUpload,t.mlsMpmParticleUpload,t.particleCount)&&t.transaction?.macroAuthority===t.macroAuthority&&t.transaction?.microepochAuthority===t.microepochAuthority&&t.transaction?.particleContinuation===t.particleContinuation&&t.transaction?.p2gMutation===t.mutationSegment&&Object.is(t.dt,r?t.macroAuthority?.fineDt:t.macroAuthority?.macroDt)&&t.selectedLevel===(r?t.macroAuthority?.fineLevel:t.macroAuthority?.coarseLevel)&&e?.schroederLevelFilter?.selectedLevel===t.selectedLevel&&t.canonicalGeneration===t.microepochAuthority?.generation&&t.fieldExecution===(r?t.transaction?.fineFieldView:t.transaction?.coarseFieldView)&&t.proposalMode===`proposal-deferred-to-post-mechanics`&&(r?De(t.device,t.transaction,{macroAuthority:t.macroAuthority,microepochAuthority:t.microepochAuthority,particleContinuation:t.particleContinuation}):ke(t.device,t.transaction,{macroAuthority:t.macroAuthority,microepochAuthority:t.microepochAuthority,particleContinuation:t.particleContinuation}))&&Ee(t.device,t.particleContinuation,{macroAuthority:t.macroAuthority,sphParticleUpload:t.sphParticleUpload,mlsMpmParticleUpload:t.mlsMpmParticleUpload,stateBuffer:t.stateBuffer,thermoBuffer:t.thermoBuffer,identityBuffer:t.identityBuffer,mechanicsBuffer:t.mechanicsBuffer})&&(r?(n.transaction==null||n.transaction===t.transaction)&&n.terminalTransaction==null:(n.terminalTransaction==null||n.terminalTransaction===t.transaction)&&n.transaction==null)&&(n.macroAuthority==null||n.macroAuthority===t.macroAuthority)&&(n.microepochAuthority==null||n.microepochAuthority===t.microepochAuthority)&&(n.particleContinuation==null||n.particleContinuation===t.particleContinuation)&&(n.fieldExecution==null||n.fieldExecution===t.fieldExecution)&&(n.mutationSegment==null||n.mutationSegment===t.mutationSegment)&&(n.requireDeferred!==!0||t.proposalMode===`proposal-deferred-to-post-mechanics`)&&(n.proposalMode==null||n.proposalMode===t.proposalMode)&&n.priorArtifact==null)}function gt(e,t,{transaction:n,particleContinuation:r,mutationSegment:i,sphParticleUpload:a,mlsMpmParticleUpload:o,transactionMode:s=`fine`,canonicalGeneration:c=null,selectedLevel:l=null}){let u=Object.freeze({device:e,deviceId:te(e),projection:t,transaction:n,transactionMode:s,macroAuthority:n.macroAuthority,microepochAuthority:n.microepochAuthority,particleContinuation:r,mutationSegment:i,proposalMode:`proposal-deferred-to-post-mechanics`,fieldExecution:t.mechanicsFieldViewExecution,fieldBuffer:t.mechanicsFieldViewBuffer,fieldRuntime:t.mechanicsFieldViewExecution?.ownerRuntime??null,stableCandidateOrderBuffer:t.mechanicsFieldViewExecution?.stableCandidateOrderBuffer??null,stableCandidateOrderBufferSize:Number(t.mechanicsFieldViewExecution?.stableCandidateOrderBuffer?.size),stableCandidateOrderCount:t.mechanicsFieldViewExecution?.stableCandidateOrderCount??null,stableCandidateOrderPolicy:t.mechanicsFieldViewExecution?.stableCandidateOrderPolicy??null,inputOrdinal:t.mechanicsFieldMutationInputOrdinal,outputOrdinal:t.mechanicsFieldMutationOutputOrdinal,inputEncoding:t.mechanicsFieldMutationInputStateEncoding,outputEncoding:t.mechanicsFieldMutationOutputStateEncoding,pressureAmbientPressurePa:t.ambientPressurePa,pressureInternalScale:t.internalPressureScale,pressureRequiredConsumerMask:t.mechanicsFieldPressureRequiredConsumerMask,dt:t.dt,gridSpacingM:t.gridSpacingM,gridNodeCount:t.gridNodeCount,gridShift:t.gridShift,gridDims:Object.freeze([...t.gridDims]),sphParticleUpload:a,mlsMpmParticleUpload:o,stateBuffer:a.stateBuffer,thermoBuffer:a.thermoBuffer,identityBuffer:a.identityBuffer??null,mechanicsBuffer:o.mechanicsBuffer,particleCount:t.particleCount,stateStrideBytes:a.stateStrideBytes,thermoStrideBytes:a.thermoStrideBytes,identityStrideBytes:a.identityStrideBytes,mechanicsStrideBytes:o.mechanicsStrideBytes,stateBufferByteLength:a.stateBufferByteLength,thermoBufferByteLength:a.thermoBufferByteLength,identityBufferByteLength:a.identityBufferByteLength,mechanicsBufferByteLength:o.mechanicsBufferByteLength,stateBufferSize:Number(a.stateBuffer?.size),thermoBufferSize:Number(a.thermoBuffer?.size),mechanicsBufferSize:Number(o.mechanicsBuffer?.size),identityBufferSize:Number(a.identityBuffer?.size),canonicalGeneration:c,selectedLevel:l});if(!q(t,u,{...s===`fine`?{transaction:n}:{terminalTransaction:n},macroAuthority:n.macroAuthority,microepochAuthority:n.microepochAuthority,particleContinuation:r,fieldExecution:t.mechanicsFieldViewExecution,mutationSegment:i,requireDeferred:!0,proposalMode:`proposal-deferred-to-post-mechanics`}))throw TypeError(`submitted mechanics-field P2G does not match its exact fused producer inputs`);return ot.set(t,u),t}function J(e,t,n={}){let r=ot.get(t);return r?.deviceId===te(e)&&q(t,r,n)}var Y=Object.freeze(`backend.status.dt.gridSpacingM.gridNodeCount.gridShift.particleCount.ambientPressurePa.internalPressureScale.externalGaugePressurePa.externalGaugePressureEnabled.externalGaugePressureAppliedInStressProjection.mechanicsFieldPressureRequiredConsumerMask.mechanicsFieldViewExecution.mechanicsFieldViewBuffer.mechanicsFieldViewByteLength.mechanicsFieldViewEnabled.mechanicsFieldMode.gridStateAuthority.denseGridAuthoritative.mechanicsFieldMutationInputOrdinal.mechanicsFieldMutationOutputOrdinal.mechanicsFieldMutationInputStateEncoding.mechanicsFieldMutationOutputStateEncoding.mechanicsFieldTemporalCoarsePredictorEnabled.readbackMode.residentProductMass.residentProductMassStatus.residentProductMassProductEventBufferDeviceMismatch.residentProductMassCoupledEventCount.residentProductMassCoupledUnplacedMassKg.residentProductMassProductEventDispatchMode.residentProductMassGridCouplingStatus.residentProductMassInputProductEventCountAuthority.residentProductMassInputProductEventCountHostKnown.residentProductMassInputProductEventCount.residentProductMassInputProductEventRowCapacity`.split(`.`));function _t(e,t,n,r,i){let a=Object.freeze({stateBuffer:r.stateBuffer,thermoBuffer:r.thermoBuffer,identityBuffer:r.identityBuffer,mechanicsBuffer:i.mechanicsBuffer});return Object.freeze({device:e,projection:t,generation:n,sphParticleUpload:r,mlsMpmParticleUpload:i,fieldExecution:t.mechanicsFieldViewExecution,inputs:Object.freeze(Object.fromEntries(Y.map(e=>[e,t[e]]))),gridDims:Object.freeze([...t.gridDims]),selectedLevel:t.schroederLevelFilter?.selectedLevel,dt:Math.fround(t.dt),sourceBuffers:a,sourceSizes:Object.freeze(Object.fromEntries(Object.entries(a).map(([e,t])=>[e,t?.size])))})}function vt(e,t,{generation:n,fieldExecution:r,sourceBuffers:i,dt:a,mutationReservation:o=null}={}){let s=st.get(t),c=!1;try{c=!!(s&&s.device===e&&s.generation===n&&n?.ready===!0&&n.execution?.released!==!0&&s.fieldExecution===r&&Number.isFinite(a)&&a>0&&Math.fround(a)===s.dt&&Y.every(e=>Object.is(t[e],s.inputs[e]))&&t.backend===`webgpu`&&t.status===`projected`&&t.mechanicsFieldMode===`required`&&t.mechanicsFieldViewEnabled===!0&&t.mechanicsFieldTemporalCoarsePredictorEnabled===!1&&t.readbackMode===Je&&t.fusedFineSubstepTransaction==null&&t.fusedCoarseTerminalTransaction==null&&t.mechanicsFieldViewBuffer===r.fieldViewBuffer&&t.schroederLevelFilter?.selectedLevel===s.selectedLevel&&s.selectedLevel===r.selectedLevel&&Array.isArray(t.gridDims)&&t.gridDims.length===3&&s.gridDims.every((e,n)=>t.gridDims[n]===e)&&r.ownerRuntime.ownsExecution(r)&&r.ownerRuntime.isExecutionSubmitted(r)&&(o==null?r.ownerRuntime.isCurrentStateArtifact(r,{mutationOrdinal:s.inputs.mechanicsFieldMutationOutputOrdinal,stateEncoding:1}):r.ownerRuntime.isStateMutationReservationActive(r,o)&&o.expectedOrdinal===s.inputs.mechanicsFieldMutationOutputOrdinal&&o.expectedEncoding===1)&&t.mechanicsFieldMutationOutputStateEncoding===1&&Object.entries(s.sourceBuffers).every(([t,n])=>n===i?.[t]&&n?.destroyed!==!0&&n.size===s.sourceSizes[t]&&L(n,e)&&n===(t===`mechanicsBuffer`?s.mlsMpmParticleUpload[t]:s.sphParticleUpload[t]))&&ht(e,s.sphParticleUpload,s.mlsMpmParticleUpload,s.inputs.particleCount))}catch{c=!1}if(!c)throw TypeError(`Chain mechanics requires exact submitted native P2G producers with matching source, field and timestep`);return s}function yt(e,t,n,{schroederSpatialEpochGeneration:r=null,selectedLevel:i=null,gridBuffer:a=null,requireNoFullReadback:o=!1}={}){if(!n||n.deviceId!==te(e))return!1;let s=n.generation?.execution??null,c=n.activeSourceView,l=!1;try{l=c?.ownerRuntime?.ownsExecution?.(c)===!0&&c?.ownerRuntime?.isExecutionSubmitted?.(c)===!0}catch{l=!1}let u=a??t?.gridBuffer??null;return!!(t===n.projection&&t?.backend===`webgpu`&&t?.status===`projected`&&t?.activeSourceDenseCompatibilityEnabled===!0&&t?.activeSourceDenseCompatibilityScope===`single-level-exact-query`&&t?.activeSourceDenseCompatibilityPreflight===`gpu-one-workgroup-before-particle-and-product-scatter`&&t?.gridStateAuthority===`dense-mls-mpm-grid-state-v2-active-source-product-aware`&&t?.denseGridAuthoritative===!0&&t?.schroederSpatialDirectoryEnabled===!0&&t?.schroederSpatialDirectory?.directorySchema===`peercompute.ulg.schroeder-spatial-epoch.v2`&&t?.schroederSpatialDirectory?.generationId===n.generationId&&t?.schroederLevelFilter?.selectedLevel===n.selectedLevel&&n.generation?.selected===!0&&n.generation?.ready===!0&&s===n.execution&&s?.released!==!0&&s?.submitPerformed===!0&&s?.schema===`peercompute.ulg.schroeder-spatial-epoch.v2`&&s?.generationId===n.generationId&&s?.queryMinLevel===n.selectedLevel&&s?.queryMaxLevel===n.selectedLevel&&s?.activeSourceView===c&&s?.activeSourceViewBuffer===n.activeSourceBuffer&&s?.evidenceBuffer===n.evidenceBuffer&&c?.queryMinLevel===n.selectedLevel&&c?.queryMaxLevel===n.selectedLevel&&c?.activeSourceViewBuffer===n.activeSourceBuffer&&c?.buildOrdinal===n.completionOrdinal&&l&&n.activeSourceBuffer?.destroyed!==!0&&n.evidenceBuffer?.destroyed!==!0&&u===n.gridBuffer&&n.gridBuffer?.destroyed!==!0&&L(n.activeSourceBuffer,e)&&L(n.evidenceBuffer,e)&&L(n.gridBuffer,e)&&(r==null||r===n.generation)&&(i==null||i===n.selectedLevel)&&(o!==!0||t?.readbackMode===Je&&t?.fullReadbackPerformed===!1))}function bt(e,t,{schroederSpatialEpochGeneration:n,selectedLevel:r,activeSourceBinding:i,spatialDirectoryBinding:a,gridBuffer:o,residentProductMass:s=null}){let c=Object.freeze({deviceId:te(e),projection:t,generation:n,execution:n?.execution??null,generationId:a?.generationId??null,selectedLevel:r,activeSourceView:i?.activeSourceView??null,activeSourceBuffer:i?.activeSourceBuffer??null,evidenceBuffer:a?.evidenceBuffer??null,completionOrdinal:i?.activeSourceCompletionOrdinal??null,gridBuffer:o,residentProductMass:s});if(!yt(e,t,c,{schroederSpatialEpochGeneration:n,selectedLevel:r,gridBuffer:o}))throw TypeError(`submitted ActiveSource-v2 dense P2G does not match its exact single-level producer inputs`);return dt.set(t,c),t}function X(e,t,n={}){if(!xt(e,t,n))throw TypeError(`Exact history G2P requires the original submitted P2G association`);let r=dt.has(t)?t:t.gpuResult;return dt.get(r).residentProductMass}function xt(e,t,n={}){let r=dt.has(t)?t:t?.gpuResult??null,i=yt(e,r,dt.get(r),n);return!i||t===r?i:t?.schema===`peercompute.ulg.mls-mpm-gpu-grid-projection-execution.v0`&&t?.gpuResult===r&&t?.backend===r.backend&&t?.status===r.status&&t?.gridStateAuthority===r.gridStateAuthority&&t?.denseGridAuthoritative===r.denseGridAuthoritative&&t?.activeSourceDenseCompatibilityEnabled===!0&&t?.activeSourceDenseCompatibilityScope===r.activeSourceDenseCompatibilityScope&&t?.activeSourceDenseCompatibilityPreflight===r.activeSourceDenseCompatibilityPreflight&&t?.schroederSpatialDirectory===r.schroederSpatialDirectory&&t?.schroederLevelFilter===r.schroederLevelFilter&&t?.readbackMode===r.readbackMode&&t?.fullReadbackPerformed===r.fullReadbackPerformed}function St({requestedBackend:e=V,supportsOceanTiledKernel:t=!1}={}){let n=typeof e==`string`&&e.trim()?e.trim():V;return n===`cpu-reference`?{schema:B,status:`cpu-reference-backend-selected`,requestedBackend:n,effectiveBackend:Re,fallbackBackend:null,fallbackReason:null,experimentalBackendRequested:!1,oceanTiledKernelAvailable:!1,kernelScope:`cpu-reference-p2g-stress-momentum-projection`,dispatchTopology:`cpu-reference-particle-loop`,particleLoopInHotPath:!0,gridWriteMode:`cpu-grid-accumulate`}:new Set([`resident-scatter`,`current`,`current-resident`,`webgpu-scatter`,`particle-parallel-scatter`]).has(n)?{schema:B,status:`resident-scatter-backend-selected`,requestedBackend:n,effectiveBackend:V,fallbackBackend:null,fallbackReason:null,experimentalBackendRequested:!1,oceanTiledKernelAvailable:!1,kernelScope:Ke,dispatchTopology:`particle-parallel-scatter`,particleLoopInHotPath:!1,gridWriteMode:`atomic-grid-accumulator-scatter`}:n===`ocean-tiled-experimental`?{schema:B,status:t?`ocean-tiled-backend-selected`:`ocean-tiled-backend-fallback-resident-scatter`,requestedBackend:n,effectiveBackend:t?ze:V,fallbackBackend:t?null:V,fallbackReason:t?null:`ocean-tiled-p2g-kernel-not-available`,experimentalBackendRequested:!0,oceanTiledKernelAvailable:t,kernelScope:t?`ocean-tiled-p2g-stress-momentum-projection`:Ke,dispatchTopology:t?`tile-parallel-scatter`:`particle-parallel-scatter`,particleLoopInHotPath:!1,gridWriteMode:t?`tile-local-accumulator-flush`:`atomic-grid-accumulator-scatter`}:{schema:B,status:`unknown-backend-fallback-resident-scatter`,requestedBackend:n,effectiveBackend:V,fallbackBackend:V,fallbackReason:`unknown-p2g-backend`,experimentalBackendRequested:!1,oceanTiledKernelAvailable:!1,kernelScope:Ke,dispatchTopology:`particle-parallel-scatter`,particleLoopInHotPath:!1,gridWriteMode:`atomic-grid-accumulator-scatter`}}function Z(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function Ct(e,t){let n=Array.isArray(e)?e:t;return[Z(n?.[0],t[0]),Z(n?.[1],t[1]),Z(n?.[2],t[2])]}function wt({schroederLevelAssignment:e=null,schroederSelectedLevel:t=null}={}){let n=e&&Number.isFinite(Number(t)),r=Math.max(1,Math.round(Z(e?.assignmentStrideFloats,Ie)));return{enabled:!!n,selectedLevel:Math.round(Z(t,0)),assignmentStrideFloats:r}}function Tt(e,t,n=null){if(!t?.enabled)return!0;if(!(n instanceof Float32Array))return!1;let r=e*t.assignmentStrideFloats;return Math.round(Z(n[r],NaN))===t.selectedLevel}function Et({sphParticleState:e,mlsMpmParticleState:t}){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`MLS-MPM grid projection requires a packed SPH GPU particle buffer`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`MLS-MPM grid projection requires a packed MLS-MPM GPU particle buffer`);if(e.particleCount!==t.particleCount)throw RangeError(`SPH and MLS-MPM particle buffer counts must match`)}function Dt({boxDimsM:e=We,gridSpacingM:t,shift:n=Ge}={}){let r=Ct(e,We),i=Math.fround(Z(t,0));if(!(i>0))throw RangeError(`createMlsMpmGridSpec requires a positive gridSpacingM`);let a=[Math.round(r[0]/i)+5,Math.round(r[1]/i)+5,Math.round(r[2]/i)+5];return{gridSpacingM:i,invGridSpacingM:1/i,boxDimsM:r,shift:n,gridDims:a,gridNodeCount:a[0]*a[1]*a[2]}}function Ot(e){let t=1.5-e,n=e-1,r=e-.5;return[.5*t*t,.75-n*n,.5*r*r]}function kt(e,t,n,r){return e<0||t<0||n<0||e>=r.gridDims[0]||t>=r.gridDims[1]||n>=r.gridDims[2]?-1:(e*r.gridDims[1]+t)*r.gridDims[2]+n}function At(e){return e[0]*(e[4]*e[8]-e[5]*e[7])-e[1]*(e[3]*e[8]-e[5]*e[6])+e[2]*(e[3]*e[7]-e[4]*e[6])}function jt(e,t,n){let[r,i,a,o,s,c,l,u,d]=e,f=r,p=i,m=a,h=o,g=s,_=c,v=l,y=u,b=d;for(let e=0;e<12;e+=1){let e=f*(g*b-_*y)-p*(h*b-_*v)+m*(h*y-g*v);if(Math.abs(e)<1e-12)break;let t=1/e,n=(g*b-_*y)*t,r=(m*y-p*b)*t,i=(p*_-m*g)*t,a=(_*v-h*b)*t,o=(f*b-m*v)*t,s=(m*h-f*_)*t,c=(h*y-g*v)*t,l=(p*v-f*y)*t,u=(f*g-p*h)*t,d=.5*(f+n),x=.5*(p+a),S=.5*(m+c),C=.5*(h+r),w=.5*(g+o),T=.5*(_+l),E=.5*(v+i),D=.5*(y+s),O=.5*(b+u),k=Math.abs(d-f)+Math.abs(w-g)+Math.abs(O-b);if(f=d,p=x,m=S,h=C,g=w,_=T,v=E,y=D,b=O,k<1e-10)break}let x=At(e);if(Math.abs(x)<1e-12)return Array(9).fill(0);let S=1/x,C=(s*d-c*u)*S,w=(a*u-i*d)*S,T=(i*c-a*s)*S,E=(c*l-o*d)*S,D=(r*d-a*l)*S,O=(a*o-r*c)*S,k=(o*u-s*l)*S,A=(i*l-r*u)*S,ee=(r*s-i*o)*S,j=n*(x-1)*x,M=2*t*(r-f)+j*C,N=2*t*(i-p)+j*E,P=2*t*(a-m)+j*k,F=2*t*(o-h)+j*w,te=2*t*(s-g)+j*D,I=2*t*(c-_)+j*A,ne=2*t*(l-v)+j*T,L=2*t*(u-y)+j*O,re=2*t*(d-b)+j*ee;return[(M*r+N*i+P*a)*S,(M*o+N*s+P*c)*S,(M*l+N*u+P*d)*S,(F*r+te*i+I*a)*S,(F*o+te*s+I*c)*S,(F*l+te*u+I*d)*S,(ne*r+L*i+re*a)*S,(ne*o+L*s+re*c)*S,(ne*l+L*u+re*d)*S]}function Mt({densityKgPerM3:e,restDensityKgPerM3:t,soundSpeedMPerS:n,eosModelId:r,internalPressureScale:i=1,ambientPressurePa:a=0,gasFraction:o=null}){if(!(e>0)||!(t>0))return 0;let s=Z(i,1);if(s===0)return 0;if(Math.round(r)===K.gasLinearized){if(o!=null){let r=Math.min(1,Math.max(0,Z(o,0))),i=t*Math.max(0,Z(a,0))/101325,c=n*n*(e-i);return s*r*c}return n>0?s*Math.max(0,n*n*(e-t)):0}if(Math.round(r)===K.taitCondensed){if(!(n>0))return 0;let r=e/Math.max(t,1e-9),i=t*n*n/pt;return s*Math.max(i*(r**pt-1),0)}return 0}function Nt(e,t,n){let r=Math.max(Z(n,0),0);if(!(r>0))return e;let i=(t[0]+t[4]+t[8])/3;e[0]+=2*r*(t[0]-i),e[4]+=2*r*(t[4]-i),e[8]+=2*r*(t[8]-i);let a=r*(t[1]+t[3]),o=r*(t[2]+t[6]),s=r*(t[5]+t[7]);return e[1]+=a,e[3]+=a,e[2]+=o,e[6]+=o,e[5]+=s,e[7]+=s,e}function Pt({sphParticleState:e,mlsMpmParticleState:t,stateOffset:n,thermoOffset:r,mechanicsOffset:i,internalPressureScale:a=1,ambientPressurePa:o=0,externalGaugePressurePa:s=0,externalGaugePressureEnabled:c=!1}){let l=[t.mechanics[i],t.mechanics[i+1],t.mechanics[i+2],t.mechanics[i+3],t.mechanics[i+4],t.mechanics[i+5],t.mechanics[i+6],t.mechanics[i+7],t.mechanics[i+8]],u=t.mechanics[i+19],d=Z(t.mechanics[i+18],At(l)),f=Math.max(u*Math.max(d,1e-9),1e-30),p=e.state[n+3]/f,m=e.thermo[r+3],h=t.mechanics[i+20],g=t.mechanics[i+23],_=t.mechanics[i+24],v;if(h>.5&&g>0)v=jt(l,g,_);else{let n=Mt({densityKgPerM3:p,restDensityKgPerM3:m,soundSpeedMPerS:t.mechanics[i+25],eosModelId:t.mechanics[i+26],internalPressureScale:a,ambientPressurePa:o,gasFraction:e.thermo[r+6]})+Z(a,1)*Math.max(Z(t.mechanics[i+28],0),0);v=Nt([-n,0,0,0,-n,0,0,0,-n],Array.from(t.mechanics.slice(i+9,i+18)),t.mechanics[i+29])}if(c===!0){let t=Math.min(1,Math.max(0,Z(e.thermo[r+4],0)+Z(e.thermo[r+5],0))),n=Z(s,0)*t;v[0]+=n,v[4]+=n,v[8]+=n}return v}function Ft(e){return e?.productEventRows instanceof Float32Array?e.productEventRows:e?.productEventValues instanceof Float32Array?e.productEventValues:e?.productEvents?.values instanceof Float32Array?e.productEvents.values:null}function It(e){return Array.isArray(e?.productEventRecords)?e.productEventRecords:Array.isArray(e?.productEvents?.records)?e.productEvents.records:null}function Lt(e,t=null){let n=Math.max(0,Math.round(Z(e?.productEventRowCount,0)));if(t instanceof Float32Array){let e=Math.floor(t.length/Le);return n>0?Math.min(n,e):e}return e?.productEventBuffer?n:It(e)?.length??n}function Q({residentProductMass:e,productEventCount:t,backend:n}){return e?t>0?n===`webgpu`?`resident-product-mass-bound-to-p2g-grid`:`resident-product-mass-coupled-to-cpu-p2g-grid`:e.productEventBufferRetained||e.productEventBuffer?`resident-product-mass-buffer-retained-empty`:`resident-product-mass-summary-only-p2g-force-pending`:null}function Rt({px:e,py:t,pz:n,massKg:r,velocityMPerS:i=[0,0,0],supportVolumeM3:a=0,restDensityKgPerM3:o=0,soundSpeedMPerS:s=0,eosModelId:c=0,internalPressureScale:l=1,dtSeconds:u=0,gridSpec:d,gridNodes:f,activateNode:p}){if(!(r>0))return!1;let m=a>0&&u!==0?Mt({densityKgPerM3:r/Math.max(a,1e-30),restDensityKgPerM3:o,soundSpeedMPerS:s,eosModelId:c,internalPressureScale:l}):0,h=m===0?0:-u*a*4*d.invGridSpacingM*d.invGridSpacingM*-m,g=e*d.invGridSpacingM,_=t*d.invGridSpacingM,v=n*d.invGridSpacingM,y=Math.floor(g-.5),b=Math.floor(_-.5),x=Math.floor(v-.5),S=Ot(g-y),C=Ot(_-b),w=Ot(v-x),T=!1;for(let a=0;a<3;a+=1){let o=y+a+d.shift,s=(y+a)*d.gridSpacingM;for(let c=0;c<3;c+=1){let l=b+c+d.shift,u=(b+c)*d.gridSpacingM;for(let m=0;m<3;m+=1){let g=kt(o,l,x+m+d.shift,d);if(g<0)continue;let _=S[a]*C[c]*w[m];if(_===0)continue;let v=(x+m)*d.gridSpacingM,y=p(g,s,u,v);f[y]+=_*r;let b=s-e,E=u-t,D=v-n;f[y+1]+=_*(r*Z(i[0],0)+h*b),f[y+2]+=_*(r*Z(i[1],0)+h*E),f[y+3]+=_*(r*Z(i[2],0)+h*D),T=!0}}}return T}function zt({residentProductMass:e,gridSpec:t,gridNodes:n,activateNode:r,dtSeconds:i=0,internalPressureScale:a=1}){if(!e)return{productEventCount:0,coupledEventCount:0,coupledUnplacedMassKg:0};let o=Ft(e),s=Lt(e,o),c=0,l=0;if(o instanceof Float32Array){let e=Math.min(s,Math.floor(o.length/Le));for(let s=0;s<e;s+=1){let e=s*Le,u=o[e+18],d=o[e+13];u!==1||!(d>0)||Rt({px:o[e],py:o[e+1],pz:o[e+2],massKg:d,velocityMPerS:[o[e+20],o[e+21],o[e+22]],supportVolumeM3:o[e+23],restDensityKgPerM3:o[e+17],soundSpeedMPerS:o[e+27],eosModelId:o[e+28],internalPressureScale:a,dtSeconds:i,gridSpec:t,gridNodes:n,activateNode:r})&&(c+=1,l+=d)}return{productEventCount:s,coupledEventCount:c,coupledUnplacedMassKg:l}}let u=It(e);if(Array.isArray(u))for(let e of u){let o=Number(e?.statusCode);if(Number.isFinite(o)&&o!==1||e?.status&&e.status!==`ready`)continue;let s=Array.isArray(e?.positionM)?e.positionM:null,u=Z(e?.unplacedMassKg,0);!s||!(u>0)||Rt({px:Z(s[0],0),py:Z(s[1],0),pz:Z(s[2],0),massKg:u,velocityMPerS:Array.isArray(e?.velocityMPerS)?e.velocityMPerS:[0,0,0],supportVolumeM3:Z(e?.supportVolumeM3,0),restDensityKgPerM3:Z(e?.restDensityKgPerM3,0),soundSpeedMPerS:Z(e?.soundSpeedMPerS,0),eosModelId:Z(e?.eosModelId,0),internalPressureScale:a,dtSeconds:i,gridSpec:t,gridNodes:n,activateNode:r})&&(c+=1,l+=u)}return{productEventCount:s,coupledEventCount:c,coupledUnplacedMassKg:l}}function Bt({backend:e,sphParticleState:n,mlsMpmParticleState:r,gridSpec:i,gridNodes:a,dt:o=0,internalPressureScale:s=1,ambientPressurePa:c=0,externalGaugePressurePa:l=0,externalGaugePressureEnabled:d=!1,readbackMode:f=qe,p2gBackendPolicy:p=null,residentProductMass:m=null,residentProductMassProductEventCount:h=0,residentProductMassCoupledEventCount:g=null,residentProductMassCoupledUnplacedMassKg:_=null,residentProductMassProductEventBufferDeviceMismatch:v=!1,residentProductMassProductEventBufferSourceDeviceId:y=null,residentProductMassProductEventBufferConsumerDeviceId:b=null,schroederLevelFilter:x=null,schroederSpatialDirectory:S=null,readbackTelemetry:C=ce({scope:`mls-mpm-p2g`,complete:!1,unknownSources:[`unclassified-p2g-backend`]})}){let w=f===Je,T=p||St({requestedBackend:e===`cpu-reference`?`cpu-reference`:`resident-scatter`});return{schema:t,backend:e,status:`projected`,kernelScope:Ke,p2gBackendPolicy:T,p2gBackendPolicyStatus:T.status,p2gBackendRequested:T.requestedBackend,p2gBackendEffective:T.effectiveBackend,p2gBackendFallbackReason:T.fallbackReason,particleCount:n.particleCount,sourceSchemas:{sphParticleState:n.schema,mlsMpmParticleState:r.schema},sourceStep:n.step??r.step??0,sourceTime:n.time??r.time??0,dt:o,gridSpacingM:i.gridSpacingM,gridDims:i.gridDims,gridNodeCount:i.gridNodeCount,gridShift:i.shift,gridNodeLayout:u,gridNodeStrideFloats:Fe,gridNodeStrideBytes:Fe*Float32Array.BYTES_PER_ELEMENT,gridNodes:a,internalPressureScale:s,ambientPressurePa:Math.max(0,Z(c,0)),ambientPressureAppliedInStressProjection:!0,externalGaugePressurePa:Z(l,0),externalGaugePressureEnabled:d===!0,externalGaugePressureAppliedInStressProjection:d===!0&&Z(o,0)!==0,externalGaugePressureTarget:`condensed-particle-solid-plus-liquid-fraction`,schroederLevelFilter:x,schroederLevelFilterEnabled:x?.enabled===!0,schroederSelectedLevel:x?.enabled===!0?x.selectedLevel:null,schroederSpatialDirectory:S,schroederSpatialDirectoryEnabled:S?.enabled===!0,schroederSpatialDirectoryStatus:S?.status??null,schroederSpatialDirectoryFallback:S?.fallbackToLevelAssignment===!0,schroederSpatialDirectoryFallbackScope:`host-binding-only`,schroederSpatialHostBindingAdmitted:S?.hostBindingAdmitted===!0,schroederSpatialHostBindingFallback:S?.hostBindingFallback===!0,schroederSpatialGpuAdmissionObserved:S?.gpuAdmissionObserved===!0,schroederSpatialGpuAdmissionStatus:S?.gpuAdmissionStatus??null,schroederSpatialGpuFallbackObserved:S?.gpuFallbackObserved??null,readbackMode:f,fullReadbackPerformed:!w,fullParticleReadbackPerformed:!w,fullParticleReadbackFree:w,...C,p2gProjectionValidation:!1,stressProjectionValidation:!1,gridValidation:!1,g2pValidation:!1,residentProductMass:m,residentProductMassStatus:m?.status??null,residentProductMassInputProductEventCount:h,residentProductMassCoupledEventCount:g,residentProductMassCoupledUnplacedMassKg:_,residentProductMassConsumeMassPolicy:m?.consumeMassPolicy??null,residentProductMassGridCouplingStatus:v?`blocked-cross-device-product-event-buffer`:Q({residentProductMass:m,productEventCount:h,backend:e}),residentProductMassProductEventBufferDeviceMismatch:v,residentProductMassProductEventBufferSourceDeviceId:y,residentProductMassProductEventBufferConsumerDeviceId:b,residentProductMassEosCouplingStatus:m?.eosCouplingStatus??null,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}}function Vt({sphParticleState:e,mlsMpmParticleState:t,gridSpacingM:n=e?.smoothingLengthM,boxDimsM:r=We,dt:i=t?.mechanicsDtS??0,residentProductMass:a=null,internalPressureScale:o=1,ambientPressurePa:s=0,externalGaugePressurePa:c=0,externalGaugePressureEnabled:l=!1,p2gBackend:u=Re,schroederLevelAssignment:d=null,schroederSelectedLevel:f=null}={}){Et({sphParticleState:e,mlsMpmParticleState:t});let p=Dt({boxDimsM:r,gridSpacingM:n}),m=Z(i,0),h=wt({schroederLevelAssignment:d,schroederSelectedLevel:f}),g=d?.assignments instanceof Float32Array?d.assignments:null;if(h.enabled&&!(g instanceof Float32Array))throw TypeError(`CPU MLS-MPM P2G Schroeder level filtering requires assignment rows`);let v=St({requestedBackend:u===`cpu-reference`?Re:u}),y=new Float32Array(p.gridNodeCount*Fe),S=[],C=(e,t,n,r)=>{let i=e*Fe;return y[i+7]===0&&(y[i+4]=t,y[i+5]=n,y[i+6]=r,y[i+7]=1,S.push(e)),i};for(let n=0;n<e.particleCount;n+=1){if(!Tt(n,h,g))continue;let r=n*b,i=n*_,a=n*x,u=e.state[r],d=e.state[r+1],f=e.state[r+2],v=e.state[r+3],S=e.state[r+4],w=e.state[r+5],T=e.state[r+6],E=u*p.invGridSpacingM,D=d*p.invGridSpacingM,O=f*p.invGridSpacingM,k=Math.floor(E-.5),A=Math.floor(D-.5),ee=Math.floor(O-.5),j=Ot(E-k),M=Ot(D-A),N=Ot(O-ee),P=t.mechanics[a+9],F=t.mechanics[a+10],te=t.mechanics[a+11],I=t.mechanics[a+12],ne=t.mechanics[a+13],L=t.mechanics[a+14],re=t.mechanics[a+15],ie=t.mechanics[a+16],ae=t.mechanics[a+17],oe=Math.max(t.mechanics[a+19],0)*Math.max(t.mechanics[a+18],1e-9),se=m!==0&&oe>0?Pt({sphParticleState:e,mlsMpmParticleState:t,stateOffset:r,thermoOffset:i,mechanicsOffset:a,internalPressureScale:o,ambientPressurePa:s,externalGaugePressurePa:c,externalGaugePressureEnabled:l}):null,R=-m*oe*4*p.invGridSpacingM*p.invGridSpacingM,ce=v*P+R*(se?.[0]??0),le=v*F+R*(se?.[1]??0),ue=v*te+R*(se?.[2]??0),de=v*I+R*(se?.[3]??0),fe=v*ne+R*(se?.[4]??0),pe=v*L+R*(se?.[5]??0),me=v*re+R*(se?.[6]??0),he=v*ie+R*(se?.[7]??0),ge=v*ae+R*(se?.[8]??0);for(let e=0;e<3;e+=1){let t=k+e+p.shift,n=(k+e)*p.gridSpacingM;for(let r=0;r<3;r+=1){let i=A+r+p.shift,a=(A+r)*p.gridSpacingM;for(let o=0;o<3;o+=1){let s=kt(t,i,ee+o+p.shift,p);if(s<0)continue;let c=j[e]*M[r]*N[o];if(c===0)continue;let l=(ee+o)*p.gridSpacingM,m=C(s,n,a,l),h=n-u,g=a-d,_=l-f,b=ce*h+le*g+ue*_,x=de*h+fe*g+pe*_,E=me*h+he*g+ge*_;y[m]+=c*v,y[m+1]+=c*(v*S+b),y[m+2]+=c*(v*w+x),y[m+3]+=c*(v*T+E)}}}}let w=zt({residentProductMass:a,gridSpec:p,gridNodes:y,activateNode:C,dtSeconds:m,internalPressureScale:o});for(let e of S){let t=e*Fe;y[t+7]=+(y[t]>0)}return Bt({backend:`cpu-reference`,sphParticleState:e,mlsMpmParticleState:t,gridSpec:p,gridNodes:y,dt:m,internalPressureScale:o,ambientPressurePa:s,externalGaugePressurePa:c,externalGaugePressureEnabled:l,p2gBackendPolicy:v,residentProductMass:a,schroederLevelFilter:h,residentProductMassProductEventCount:w.productEventCount,residentProductMassCoupledEventCount:w.coupledEventCount,residentProductMassCoupledUnplacedMassKg:w.coupledUnplacedMassKg})}function Ht(e,t,n,r=null){let i=Math.max(4,n.byteLength),a=e.createBuffer({label:t,size:i,usage:H.STORAGE|H.COPY_DST});typeof r==`function`&&r(a);try{n.byteLength>0&&e.queue.writeBuffer(a,0,n)}catch(e){if(typeof r!=`function`)try{a.destroy?.()}catch{}throw e}return a}function Ut(e){return new Uint32Array([e.expectedMagic,e.expectedVersion,e.expectedReadyStatus,e.expectedGeneration,e.expectedSeal,e.expectedRowCapacity,e.expectedRowStrideVec4,0])}function Wt({device:e,schroederSpatialEpochGeneration:t=null,canonicalSpatialRequired:n=!1,labelPrefix:r=`ulg-mls-mpm-p2g`}={}){let i=t?.execution||null,a=i?.directoryBuffer||null,o=i?.evidenceBuffer||null,s=a?ne({buffer:a,device:e}):{mismatch:!1,sourceDeviceId:null,consumerDeviceId:null},c=o?ne({buffer:o,device:e}):{mismatch:!1,sourceDeviceId:null,consumerDeviceId:null},u=s.mismatch?s:c,d=Number.isFinite(Number(o?.size))&&Number(o.size)<l,f=t?.source?.phaseVolumeAssignmentOverlayEnabled===!0,p=!!t&&(t?.schema!==at||i?.schema!==it&&i?.schema!==`peercompute.ulg.schroeder-spatial-epoch.v2`),m=i?.released===!0,h=t!=null&&(i?.sourceAdapterId!==2||i?.exactNearQueryProfile?.ready!==!0||i?.queryGeometryEvidence!==i?.exactNearQueryProfile),g=n===!0||t?.selected===!0;if(t?.selected===!0&&t?.ready===!0&&i?.submitPerformed===!0&&a&&o&&!u.mismatch&&!d&&!f&&!p&&!h&&!m)return{enabled:!0,required:n===!0,buffer:a,evidenceBuffer:o,ownsBuffer:!1,retainedBuffer:!0,generationId:i.generationId,directoryAbiVersion:i.abiVersion??1,directorySchema:i.schema,storageGeneration:i.storageGeneration,positionEpoch:i.positionEpoch,topologyEpoch:i.topologyEpoch,deviceOrdinal:i.deviceOrdinal,laneOrdinal:i.laneOrdinal,leaseToken:i.leaseToken,sourceFamilyId:i.sourceFamilyId,physicsTick:i.physicsTick,physicsSubstep:i.physicsSubstep,chartEpoch:i.chartEpoch,levelEpoch:i.levelEpoch,supportEpoch:i.supportEpoch,byteLength:i.layout?.byteLength??a.size??0,evidenceBufferByteLength:i.evidenceBufferByteLength??o.size??l,sourceDeviceId:u.sourceDeviceId,consumerDeviceId:u.consumerDeviceId,status:`canonical-spatial-directory-bound-for-p2g-level-admission`,hostBindingAdmitted:!0,hostBindingFallback:!1,gpuAdmissionObserved:!1,gpuAdmissionStatus:`shader-validates-at-dispatch-no-host-readback`,gpuFallbackObserved:null,fallbackToLevelAssignment:!1};let _=`canonical-spatial-directory-not-provided`;if(u.mismatch?_=`canonical-spatial-directory-rejected-device`:d?_=`canonical-spatial-directory-rejected-evidence-capacity`:f?_=`canonical-spatial-directory-rejected-overlay-authority`:p?_=`canonical-spatial-directory-rejected-schema`:h?_=`canonical-spatial-directory-rejected-query-geometry`:m?_=`canonical-spatial-directory-rejected-released-generation`:g?_=`canonical-spatial-directory-requested-but-unavailable`:t&&(_=`canonical-spatial-directory-not-ready`),g){let e=Error(`Canonical MLS-MPM P2G spatial authority rejected before submission: ${_}`);throw e.code=`ERR_CANONICAL_SPATIAL_AUTHORITY_REJECTED`,e.status=_,e}return{enabled:!1,required:n===!0,buffer:null,evidenceBuffer:null,ownsBuffer:!1,retainedBuffer:!1,generationId:null,directoryAbiVersion:1,directorySchema:it,storageGeneration:0,positionEpoch:0,topologyEpoch:0,deviceOrdinal:0,laneOrdinal:0,leaseToken:0,sourceFamilyId:0,physicsTick:0,physicsSubstep:0,chartEpoch:0,levelEpoch:0,supportEpoch:0,byteLength:48*Uint32Array.BYTES_PER_ELEMENT,evidenceBufferByteLength:0,sourceDeviceId:u.sourceDeviceId,consumerDeviceId:u.consumerDeviceId,status:_,hostBindingAdmitted:!1,hostBindingFallback:!0,gpuAdmissionObserved:!1,gpuAdmissionStatus:`not-applicable-host-binding-fallback`,gpuFallbackObserved:null,fallbackToLevelAssignment:!0}}function Gt(e=null){return{enabled:e?.enabled===!0,required:e?.required===!0,retainedBuffer:e?.retainedBuffer===!0,generationId:e?.generationId??null,directoryAbiVersion:e?.directoryAbiVersion??null,directorySchema:e?.directorySchema??null,storageGeneration:e?.storageGeneration??null,positionEpoch:e?.positionEpoch??null,topologyEpoch:e?.topologyEpoch??null,deviceOrdinal:e?.deviceOrdinal??null,laneOrdinal:e?.laneOrdinal??null,leaseToken:e?.leaseToken??null,sourceFamilyId:e?.sourceFamilyId??null,physicsTick:e?.physicsTick??null,physicsSubstep:e?.physicsSubstep??null,chartEpoch:e?.chartEpoch??null,levelEpoch:e?.levelEpoch??null,supportEpoch:e?.supportEpoch??null,byteLength:e?.byteLength??0,evidenceBufferByteLength:e?.evidenceBufferByteLength??0,sourceDeviceId:e?.sourceDeviceId??null,consumerDeviceId:e?.consumerDeviceId??null,status:e?.status??null,hostBindingAdmitted:e?.hostBindingAdmitted===!0,hostBindingFallback:e?.hostBindingFallback===!0,gpuAdmissionObserved:e?.gpuAdmissionObserved===!0,gpuAdmissionStatus:e?.gpuAdmissionStatus??null,gpuFallbackObserved:e?.gpuFallbackObserved??null,fallbackToLevelAssignment:e?.fallbackToLevelAssignment===!0}}function Kt(e,t,n,r=0,i=1,a=null,o=0,s=0,c=!1,l=null){let u=new ArrayBuffer(Ze),d=new DataView(u);return d.setUint32(0,t,!0),d.setUint32(4,e.gridNodeCount,!0),d.setUint32(8,e.gridDims[0],!0),d.setUint32(12,e.gridDims[1],!0),d.setUint32(16,e.gridDims[2],!0),d.setUint32(20,e.shift,!0),d.setFloat32(24,e.gridSpacingM,!0),d.setFloat32(28,e.invGridSpacingM,!0),d.setFloat32(32,Z(n,0),!0),d.setUint32(36,Math.max(0,Math.round(Z(r,0))),!0),d.setFloat32(40,Z(i,1),!0),d.setUint32(44,+(a?.enabled===!0),!0),d.setInt32(48,Math.round(Z(a?.selectedLevel,0)),!0),d.setUint32(52,Math.max(1,Math.round(Z(a?.assignmentStrideFloats,Ie))),!0),d.setUint32(56,+(l?.enabled===!0),!0),d.setUint32(60,Math.max(0,Math.round(Z(l?.storageGeneration,0))),!0),d.setUint32(64,0,!0),d.setFloat32(68,Math.max(0,Z(o,0)),!0),d.setFloat32(72,Z(s,0),!0),d.setUint32(76,+(c===!0),!0),d.setUint32(80,Math.max(0,Math.round(Z(l?.positionEpoch,0))),!0),d.setUint32(84,Math.max(0,Math.round(Z(l?.topologyEpoch,0))),!0),d.setUint32(88,+(l?.required===!0),!0),d.setUint32(92,Math.max(0,Math.round(Z(l?.generationId,0))),!0),d.setUint32(96,Math.max(0,Math.round(Z(l?.deviceOrdinal,0))),!0),d.setUint32(100,Math.max(0,Math.round(Z(l?.laneOrdinal,0))),!0),d.setUint32(104,Math.max(0,Math.round(Z(l?.leaseToken,0))),!0),d.setUint32(108,Math.max(0,Math.round(Z(l?.sourceFamilyId,0))),!0),d.setUint32(112,Math.max(0,Math.round(Z(l?.physicsTick,0))),!0),d.setUint32(116,Math.max(0,Math.round(Z(l?.physicsSubstep,0))),!0),d.setUint32(120,Math.max(0,Math.round(Z(l?.chartEpoch,0))),!0),d.setUint32(124,Math.max(0,Math.round(Z(l?.levelEpoch,0))),!0),d.setUint32(128,Math.max(0,Math.round(Z(l?.supportEpoch,0))),!0),d.setUint32(132,+(a?.spatialEvidenceEnabled===!0),!0),u}function qt(e,t,n,r=0,i=1,a=null,o=0,s=0,c=!1,l=null,u=null){if(!u||!(u.generation>0))throw TypeError(`Standard dense GPU-count product P2G params require an authenticated live-count authority`);let d=new ArrayBuffer(U);new Uint8Array(d).set(new Uint8Array(Kt(e,t,n,r,i,a,o,s,c,l)));let f=new DataView(d);return f.setUint32(176,u.generation>>>0,!0),f.setUint32(180,u.seal>>>0,!0),f.setUint32(184,u.rowCapacity>>>0,!0),f.setUint32(188,u.rowStrideFloats?u.rowStrideFloats/4>>>0:0,!0),d}function Jt(e,t,n,r=0,i=1,a=null,o=0,s=0,c=!1,l=null,u=null,d=null){if(u?.activeSourceDenseSingleLevelEnabled!==!0)throw TypeError(`ActiveSource-v2 dense P2G params require an exact single-level binding`);let f=new ArrayBuffer(Qe);new Uint8Array(f).set(new Uint8Array(Kt(e,t,n,r,i,a,o,s,c,l)));let p=new DataView(f);return p.setUint32(144,u.activeSourcePhysicalCapacity,!0),p.setUint32(148,u.activeSourceActiveCapacity,!0),p.setUint32(152,u.activeSourceViewWordLength,!0),p.setUint32(156,u.activeSourceActiveToPhysicalOffsetWords,!0),p.setUint32(160,u.activeSourcePhysicalToActiveOffsetWords,!0),p.setUint32(164,u.activeSourceFingerprint,!0),p.setUint32(168,u.activeSourceDispatchXLimit,!0),p.setUint32(172,u.activeSourceCompletionOrdinal,!0),p.setUint32(208,d?.generation??0,!0),p.setUint32(212,d?.seal??0,!0),p.setUint32(216,d?.rowCapacity??0,!0),p.setUint32(220,d?.rowStrideFloats?d.rowStrideFloats/4:0,!0),f}async function Yt({device:e,sphParticleState:t,mlsMpmParticleState:r,sphParticleUpload:i=null,mlsMpmParticleUpload:c=null,schroederLevelAssignment:l=null,schroederSelectedLevel:u=null,schroederSpatialEpochGeneration:f=null,canonicalSpatialRequired:p=!1,observeCanonicalSpatialAuthority:g=!1,mechanicsFieldMode:_=Be,canonicalParticleContinuation:v=null,fusedFineSubstepTransaction:b=null,fusedCoarseTerminalTransaction:x=null,pressureCrossLevelConsumerRequired:S=!1,mechanicsFieldTemporalCoarsePredictor:C=null,gridSpacingM:w=t?.smoothingLengthM,boxDimsM:N=We,dt:P=r?.mechanicsDtS??0,residentProductMass:F=null,internalPressureScale:te=1,ambientPressurePa:ie=0,externalGaugePressurePa:ae=0,externalGaugePressureEnabled:oe=!1,retainGridBuffer:se=!1,readbackMode:R=qe,queueOrderedSubmissionBatch:me=null,p2gBackend:he=V}={}){let ge=!!(F&&`exactProductHistoryLayout`in F),Ee=ge?null:F?.productEventBuffer||null;if(ge||y({productEventBuffer:Ee},`P2G product events`),!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`runMlsMpmP2gGridProjectionWebGpu requires a WebGPU-like device with queue.writeBuffer`);if(b!=null&&x!=null)throw TypeError(`P2G accepts either a fused fine transaction or fused coarse-terminal transaction, never both`);if(Et({sphParticleState:t,mlsMpmParticleState:r}),_!==`disabled`&&_!==`required`)throw RangeError(`mechanicsFieldMode must be '${Be}' or '${Ve}'`);let z=b!=null,Me=x!=null,Ne=C?.enabled===!0,Pe=Ne?Math.fround(Number(C?.successorThetaDt)):0;if(Ne&&(C?.role!==`immediate-successor-coarse-predictor`||!Number.isFinite(Pe)||!(Pe>Math.fround(Number(P)))||_!==`required`||z||Me||R!==Je))throw TypeError(`temporal coarse P2G requires one unfused, no-readback, cross-level mechanics-field projection and an exact immediate successor theta`);let B=b??x,Re=z?`fine`:Me?`coarse-terminal`:null,ze=null;if(B!=null){let n=B.macroAuthority,a=B.microepochAuthority,o=z?n?.fineLevel:n?.coarseLevel,s=z?n?.fineDt:n?.macroDt,l=z?B.fineFieldView:B.coarseFieldView,d=[...(z?De(e,B,{stage:`p2g`,macroAuthority:n,microepochAuthority:a,particleContinuation:v}):ke(e,B,{stage:`p2g`,macroAuthority:n,microepochAuthority:a,particleContinuation:v}))===!0?[]:[`transaction-not-admitted`],...p===!0?[]:[`canonical-spatial-not-required`],..._===`required`?[]:[`mechanics-field-not-required`],...v===B.particleContinuation?[]:[`continuation-identity-mismatch`],...t.particleCount>0?[]:[`invalid-sph-particle-count`],...t.particleCount===v?.sphParticleUpload?.particleCount?[]:[`sph-continuation-count-mismatch`],...r.particleCount===t.particleCount?[]:[`mls-state-count-mismatch`],...v?.mlsMpmParticleUpload?.particleCount===t.particleCount?[]:[`mls-continuation-count-mismatch`],...i===v?.sphParticleUpload?[]:[`sph-upload-identity-mismatch`],...c===v?.mlsMpmParticleUpload?[]:[`mls-upload-identity-mismatch`],...ht(e,i,c,t.particleCount)?[]:[`particle-upload-abi-mismatch`],...f===a?.generation?[]:[`spatial-generation-identity-mismatch`],...u===o?[]:[`selected-level-mismatch`],...l?.selectedLevel===o?[]:[`field-level-mismatch`],...Object.is(Number(w),Number(l?.gridSpacingM))?[]:[`grid-spacing-mismatch`],...Object.is(Number(P),Number(s))?[]:[`timestep-mismatch`],...R===Je?[]:[`readback-mode-mismatch`]];if(d.length>0){let e=TypeError(`${z?`Fused fine P2G requires its exact pending transaction and particle continuation`:`fused coarse-terminal P2G requires exact E_r/C_r, level, and macro timestep`}: ${d.join(`,`)}`);throw e.code=z?`ERR_SCHROEDER_FUSED_FINE_P2G_ADMISSION`:`ERR_SCHROEDER_FUSED_COARSE_P2G_ADMISSION`,e.blockers=Object.freeze([...d]),e}if(ct.has(B))throw Error(`fused P2G transaction already has an active producer`);let m=z?Se(e,B,{stage:`p2g`}):ve(e,B,{stage:`p2g`});ze=Object.freeze({transaction:B,mode:Re,producerCapability:m}),ct.set(B,ze)}let He=new Set,Ge=null,tt=null,nt=!1,rt=null,G=null,it=!1,at=null,dt=null,pt=e=>(e?.destroy&&He.add(e),e),K=()=>{for(let e=0;e<2&&He.size>0;e+=1)for(let e of[...He])try{e.destroy?.(),He.delete(e)}catch{}},mt=(t,n)=>{if(!t||!n){K();return}let r=!!(G&&G.mechanicsFieldViewEnabled===!0&&G.mechanicsFieldViewExecution===dt&&it===!0&&(B==null||(z?G.fusedFineSubstepTransaction===B:G.fusedCoarseTerminalTransaction===B))),i=!!(G&&G.mechanicsFieldViewEnabled===!1&&rt&&G.gridBuffer===rt&&!He.has(rt)&&xt(e,G,{schroederSpatialEpochGeneration:f,selectedLevel:u,gridBuffer:rt,requireNoFullReadback:!0}));if(at!=null&&(r||i)){let t=null;try{t=T(ft,e,{producerOutput:G,cleanup:K});let n=D(e,K,{queueOrderedFinalConsumer:E(at,e,{finalConsumerOwner:G,producerClaims:[t]}),producerClaim:t,producerOutput:G,producerFamily:`mls-mpm-p2g-submitted-temporaries`});G.queueOrderedCleanupReceipt=n,G.queueCompletionStatus=n.queueCompletionStatus,G.queueCompletionMethod=n.queueCompletionMethod,nt=!0;return}catch{if(t!=null)try{A(t,e,{producerOutput:G,cleanup:K})}catch{}}}try{let t=e.queue?.onSubmittedWorkDone?.();t&&G&&le(G,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`p2g-submitted-temporary-cleanup-fallback`}),t?.then?(nt=!0,Promise.resolve(t).catch(()=>null).finally(K)):K()}catch{K()}};try{let y=Dt({boxDimsM:N,gridSpacingM:w}),C=St({requestedBackend:he,supportsOceanTiledKernel:!1}),T=y.gridNodeCount*Fe*Float32Array.BYTES_PER_ELEMENT,E=Math.max(1,y.gridNodeCount*Xe),D=E*Int32Array.BYTES_PER_ELEMENT,A=i?.status===`webgpu-uploaded`?i.stateBuffer:null,le=i?.status===`webgpu-uploaded`?i.thermoBuffer:null,ve=c?.status===`webgpu-uploaded`?c.mechanicsBuffer:null,Se=ge?null:Ft(F),V=Wt({device:e,schroederSpatialEpochGeneration:f,canonicalSpatialRequired:p}),Be=V.enabled===!0,We=Be&&V.directorySchema===`peercompute.ulg.schroeder-spatial-epoch.v2`,nt=_===Ve,ft=null,K=null;if(nt||We){if(!Be)throw TypeError(`Required mechanics-field P2G needs one selected canonical spatial generation`);ft=await ue(),K=ft.createFusedSchroederActiveNodeBinding({device:e,schroederSpatialEpochGeneration:f,canonicalSpatialRequired:p,gridSpec:y,selectedLevel:u,particleStateBuffer:i?.stateBuffer??null,particleIdentityBuffer:i?.identityBuffer??null,canonicalParticleContinuation:v,labelPrefix:`ulg-mls-mpm-staged-p2g`})}let q=nt&&!!K?.mechanicsFieldViewEnabled;if(nt&&!q)throw Error(`Required mechanics-field P2G could not authenticate the exact generation-owned field view`);let J=q?K.mechanicsFieldViewExecution:null,Y=q?J?.ownerRuntime?.p2gWorkspaceForExecution?.(J):null,vt=Y!=null;if(Y!=null&&(!L(Y?.paramsBuffer,e)||Number(Y?.paramsBuffer?.size)<$e||!L(Y?.productRouteCertificateParamsBuffer,e)||Number(Y?.productRouteCertificateParamsBuffer?.size)<W||!L(Y?.compactMechanicsIndirectBuffer,e)||Number(Y?.compactMechanicsIndirectBuffer?.size)<3*Uint32Array.BYTES_PER_ELEMENT||!L(Y?.mechanicsFieldIndirectBuffer,e)||Number(Y?.mechanicsFieldIndirectBuffer?.size)<3*Uint32Array.BYTES_PER_ELEMENT||!L(Y?.emptyProductEventBuffer,e)||Number(Y?.emptyProductEventBuffer?.size)<Le*Float32Array.BYTES_PER_ELEMENT)){let e=TypeError(`Required mechanics-field P2G needs its exact arena-owned workspace`);throw e.code=`ERR_MECHANICS_FIELD_P2G_WORKSPACE_AUTHORITY`,e}dt=J;let yt=q&&K?.activeSourceP2gEnabled===!0;if(Ne&&!yt)throw TypeError(`temporal coarse P2G requires the authenticated ActiveSource-v2 mechanics-field route`);let X=We&&!nt&&K?.activeSourceV2Enabled===!0&&K?.activeSourceDenseSingleLevelEnabled===!0;if(We&&!nt&&!X){let e=Error(`Canonical spatial v2 dense P2G is limited to one exact ActiveSource query level`);throw e.code=`ERR_CANONICAL_SPATIAL_V2_DENSE_SINGLE_LEVEL_REQUIRED`,e}if(X&&(R!==Je||se!==!0)){let e=Error(`ActiveSource-v2 dense P2G requires retained no-full-readback execution`);throw e.code=`ERR_ACTIVE_SOURCE_V2_DENSE_P2G_RESIDENCY_REQUIRED`,e}if(X&&Math.ceil(t.particleCount/64)>K.activeSourceDispatchXLimit){let e=RangeError(`ActiveSource-v2 dense P2G physical dispatch exceeds the one-dimensional device limit`);throw e.code=`ERR_ACTIVE_SOURCE_V2_DENSE_P2G_DISPATCH_LIMIT`,e}let xt=!q;if(q){let n=t.particleCount,a=n*ft.MECHANICS_FIELD_P2G_STENCIL_SIZE,o=yt?J?.candidateCount==null&&J?.stableCandidateOrderCount==null&&J?.stableCandidateOrderCountAuthority?.buffer===K.activeSourceBuffer&&J?.stableCandidateOrderCountAuthority?.offsetWords===43:J?.candidateCount===a&&J?.stableCandidateOrderCount===a;if(xt=!!(Number.isSafeInteger(a)&&a>=0&&a<4294967295&&r.particleCount===n&&ht(e,i,c,n)&&J?.sourceCount===n&&o),!xt&&B==null){let e=TypeError(`Required mechanics-field P2G needs one exact particle/upload/source/candidate family`);throw e.code=`ERR_MECHANICS_FIELD_P2G_PARTICLE_FAMILY_MISMATCH`,e}}let Z=J?.ownerRuntime??null,Ct=q?Number(J?.layout?.candidateCapacity):0,Tt=q?Ct*ft.MECHANICS_FIELD_P2G_CONTRIBUTION_FLOATS*Float32Array.BYTES_PER_ELEMENT:0,Et=q?J?.candidateKeyBuffer??null:null;if(q&&(!Number.isSafeInteger(Ct)||Ct<1||!Number.isSafeInteger(Tt)||Tt<4||Z?.ownsExecution?.(J)!==!0||!L(Et,e)||Number(Et?.size)<Tt)){let e=TypeError(`Required mechanics-field P2G needs the exact capacity-bounded arena candidate buffer`);throw e.code=`ERR_MECHANICS_FIELD_P2G_SCRATCH_AUTHORITY`,e}let Ot=null,kt=!1,At,jt=null,Mt=null;if(Be){if(typeof u!=`number`||!Number.isInteger(u)||u<-2147483648||u>2147483647)throw Qt(`canonical-spatial-selected-level-rejected`,`Canonical WebGPU MLS-MPM P2G requires an exact i32 selected Schroeder level`);At={enabled:!0,selectedLevel:u,assignmentStrideFloats:Ie,retainedAssignmentBuffer:!1,assignmentBufferByteLength:0,assignmentBufferSource:null,authorityBindingMode:`canonical-spatial-epoch`,oldLevelAssignmentLookupRemoved:!0,spatialEvidenceEnabled:g===!0,spatialEvidenceBufferByteLength:n}}else if(At=wt({schroederLevelAssignment:l,schroederSelectedLevel:u}),At={...At,authorityBindingMode:At.enabled?`precanonical-level-assignment`:`precanonical-unfiltered`,oldLevelAssignmentLookupRemoved:!1,spatialEvidenceEnabled:!1,spatialEvidenceBufferByteLength:0},jt=l?.assignments instanceof Float32Array?l.assignments:null,Mt=At.enabled&&l?.assignmentBuffer||null,At.enabled&&!Mt&&!(jt instanceof Float32Array))throw TypeError(`WebGPU MLS-MPM P2G Schroeder level filtering requires retained assignment buffer or assignment rows`);if(Be||(V.buffer=Ht(e,`ulg-mls-mpm-p2g-schroeder-spatial-directory-dummy`,new Uint32Array(48),pt),V.ownsBuffer=!0),ge){if(!X||q||R!==Je||me)throw TypeError(`Exact product history requires the original canonical dense P2G consumer`);let{acquireResidentProductExactHistoryRead:t}=ft;if(!i?.identityBuffer)throw TypeError(`Exact history P2G requires its associated particle identity`);Ge=t(F,{device:e,identityBuffer:i.identityBuffer}),He.add({destroy:Ge.release}),Ee=Ge.buffer,tt=await re({device:e,source:Ge,allocate:t=>pt(e.createBuffer(t))})}let Nt=Ee&&!(Se instanceof Float32Array)?ne({buffer:Ee,residentProductMass:F,device:e}):{mismatch:!1,sourceDeviceId:null,consumerDeviceId:null},Pt=Ee&&L(Ee,e)?Ee:null,It=Ge?Ge.descriptor.rowCapacity:Pt||Se instanceof Float32Array?Lt(F,Se):0,Q=Ge?Ge.descriptor:Pt?pe(F,e):null;if(!Ge&&Q&&!fe(Q,{handle:F,device:e}))throw TypeError(`WebGPU MLS-MPM P2G rejected an unauthenticated product-event live-count copy descriptor`);if((F?.productEventLiveCountAuthority||de(F))&&!Q)throw TypeError(`WebGPU MLS-MPM P2G rejected a torn product-event live-count authority`);if(q&&F&&!Q)throw TypeError(`Mechanics-field P2G requires an exact GPU-authored product-event live-count authority`);let Rt=!Be&&!q&&!At.enabled&&!ge&&R===Je&&se===!0;if(Q&&(!(X||q||Rt)||Q.rowCapacity!==It||Q.rowStrideFloats!==(Ge?.layout.rowWords??Le)))throw TypeError(`GPU-count product history requires an exact admitted P2G route and row ABI`);let zt=!!(Rt&&Q);if(zt){let t=Q.rowCapacity*Le*Float32Array.BYTES_PER_ELEMENT;if(!Pt||Number.isFinite(Number(Pt.size))&&Number(Pt.size)<t)throw RangeError(`Standard dense GPU-count product-event buffer is smaller than its declared row capacity`);let n=Number(e.limits?.maxComputeWorkgroupsPerDimension??65535);if(Math.max(1,Math.ceil(Q.rowCapacity/64))>n)throw RangeError(`Standard dense GPU-count product-event scatter exceeds the one-dimensional device dispatch limit`)}let Vt=!!(q&&Q),Yt=Vt?Math.max(1,Math.ceil(Q.rowCapacity/et)):0;if(Yt>Number(e.limits?.maxComputeWorkgroupsPerDimension??65535))throw RangeError(`Mechanics-field product-route certificate exceeds the one-dimensional device dispatch limit`);let Xt=A||Ht(e,`ulg-mls-mpm-p2g-sph-state-in`,t.state,pt),Zt=le||Ht(e,`ulg-mls-mpm-p2g-sph-thermo-in`,t.thermo,pt),$t=ve||Ht(e,`ulg-mls-mpm-p2g-mechanics-in`,r.mechanics,pt),en=tt?.outputBuffer||Pt||(q&&!(Se instanceof Float32Array)?Y?.emptyProductEventBuffer??I(Ht(e,`ulg-mls-mpm-p2g-resident-product-events-in`,Ye,pt),e):I(Ht(e,`ulg-mls-mpm-p2g-resident-product-events-in`,Se instanceof Float32Array&&Se.length>=Le?Se:Ye,pt),e)),tn=Be?q?K.evidenceBuffer:V.evidenceBuffer:Mt||Ht(e,At.enabled?`ulg-mls-mpm-p2g-schroeder-level-assignments-in`:`ulg-mls-mpm-p2g-schroeder-level-assignments-dummy`,At.enabled?jt:new Float32Array(Ie),pt),nn=q?null:e.createBuffer({label:`ulg-mls-mpm-p2g-grid-out`,size:Math.max(4,T),usage:H.STORAGE|H.COPY_SRC});rt=pt(nn);let rn=q?null:e.createBuffer({label:`ulg-mls-mpm-p2g-grid-accumulators`,size:Math.max(4,D),usage:H.STORAGE|H.COPY_DST});rn&&pt(rn);let an=q?Y?.paramsBuffer??e.createBuffer({label:`ulg-mls-mpm-p2g-mechanics-field-params`,size:$e,usage:H.UNIFORM|H.COPY_DST}):X?e.createBuffer({label:`ulg-mls-mpm-p2g-active-source-v2-dense-params`,size:Qe,usage:H.UNIFORM|H.COPY_DST}):zt?e.createBuffer({label:`ulg-mls-mpm-p2g-gpu-count-product-params`,size:U,usage:H.UNIFORM|H.COPY_DST}):e.createBuffer({label:`ulg-mls-mpm-p2g-params`,size:Ze,usage:H.UNIFORM|H.COPY_DST});(!q||!vt)&&pt(an);let on=Vt?Y?.productRouteCertificateParamsBuffer??e.createBuffer({label:`ulg-mls-mpm-p2g-mechanics-field-product-route-certificate-params`,size:W,usage:H.UNIFORM|H.COPY_DST}):null;on&&!vt&&pt(on);let sn=q?Y?.compactMechanicsIndirectBuffer??e.createBuffer({label:`ulg-mls-mpm-staged-p2g-compact-mechanics-indirect`,size:3*Uint32Array.BYTES_PER_ELEMENT,usage:H.COPY_DST|H.INDIRECT}):null;sn&&!vt&&pt(sn);let cn=q?Y?.mechanicsFieldIndirectBuffer??e.createBuffer({label:`ulg-mls-mpm-staged-p2g-mechanics-field-indirect`,size:3*Uint32Array.BYTES_PER_ELEMENT,usage:H.COPY_DST|H.INDIRECT}):null;cn&&!vt&&pt(cn);let ln=R===Je;if(q&&!ln)throw Error(`Mechanics-field staged P2G supports resident no-full-readback execution only`);if(q&&se)throw Error(`Mechanics-field staged P2G does not publish dense-grid retained state`);let un=ln?null:e.createBuffer({label:`ulg-mls-mpm-p2g-grid-readback`,size:Math.max(4,T),usage:H.MAP_READ|H.COPY_DST});un&&pt(un);try{if(q){let n=Z?.stateMutationState?.(J);if(!Number.isSafeInteger(n?.ordinal)||n.ordinal<0||!Number.isSafeInteger(n?.encoding)||n.encoding<0||typeof Z?.reserveStateMutation!=`function`||typeof Z?.markStateMutationSubmitted!=`function`||typeof Z?.discardStateMutation!=`function`||typeof Z?.quarantineStateMutation!=`function`)throw TypeError(`Required mechanics-field P2G needs exact mutable-field operation provenance`);if(B!=null){let n=!!(t.particleCount>0&&r.particleCount===t.particleCount&&v?.sphParticleUpload?.particleCount===t.particleCount&&v?.mlsMpmParticleUpload?.particleCount===t.particleCount&&i===v?.sphParticleUpload&&c===v?.mlsMpmParticleUpload&&ht(e,i,c,t.particleCount)),a=Me?v===x.particleContinuation&&x.coarseFieldView===J&&f===x.microepochAuthority.generation&&u===x.macroAuthority.coarseLevel&&i===v.sphParticleUpload&&c===v.mlsMpmParticleUpload&&Object.is(Number(P),x.macroAuthority.macroDt)&&ke(e,x,{stage:`p2g`,macroAuthority:x.macroAuthority,microepochAuthority:x.microepochAuthority,particleContinuation:v}):!1,o=z?v===b.particleContinuation&&b.fineFieldView===J&&Object.is(Number(P),b.macroAuthority?.fineDt)&&De(e,b,{stage:`p2g`,particleContinuation:v}):!1;if(ct.get(B)!==ze||!n||!xt||!(o||a))throw TypeError(`fused P2G producer claim or exact transaction provenance is stale`);Ot=B.p2gMutation}else Ot=Z.reserveStateMutation(J,{expectedOrdinal:n.ordinal,expectedEncoding:n.encoding,outputEncoding:1,operation:`p2g-mass-momentum-gradient-submitted`})}let l=1|(S===!0?2:0);e.queue.writeBuffer(an,0,q?ft.createFusedP2gParamsArray(y,t.particleCount,P,te,At,K,!1,ie,ae,oe,Ot,l,Ne?{enabled:!0,successorThetaDt:Pe}:null):X?Jt(y,t.particleCount,P,It,te,At,ie,ae,oe,V,K,Q?.authority??null):zt?qt(y,t.particleCount,P,It,te,At,ie,ae,oe,V,Q.authority):Kt(y,t.particleCount,P,It,te,At,ie,ae,oe,V)),on&&e.queue.writeBuffer(on,0,Ut(Q));let p=[M(0,`read-only-storage`),M(1,`read-only-storage`),M(2,`read-only-storage`),M(3,`storage`),M(4,`uniform`),M(5,q?`storage`:`read-only-storage`),M(6,q?`read-only-storage`:`storage`),M(7,Be&&!q?`storage`:`read-only-storage`),M(8,`read-only-storage`)],w=q?g===!0?yt?ft.mlsMpmP2gGridProjectionCanonicalSpatialActiveSourceV2SingleLevelMechanicsFieldWgsl:ft.mlsMpmP2gGridProjectionCanonicalSpatialMechanicsFieldWgsl:yt?ft.mlsMpmP2gGridProjectionCanonicalSpatialUnobservedActiveSourceV2SingleLevelMechanicsFieldWgsl:ft.mlsMpmP2gGridProjectionCanonicalSpatialUnobservedMechanicsFieldWgsl:Be?g===!0?X?s:o:X?d:a:zt?m:h,A=q?`canonical-spatial-mechanics-field-deterministic-reduction.v5.${g===!0?`observed`:`unobserved`}${yt?`.active-source-v2`:``}`:Be?`canonical-spatial-epoch.v11.${g===!0?`observed`:`unobserved`}${X?`.active-source-v2-dense-single-level`:``}`:zt?`precanonical-level-assignment.v9.gpu-count-product-control.v1`:`precanonical-level-assignment.v9`;tt&&(w=tt.specializeP2g(w),A+=`.exact-history-v2:${tt.key}`,p.push(M(9,`read-only-storage`)));let N=lt.get(e);N||(N=new Map,lt.set(e,N));let I=`${A}|product-certificate:${+!!Vt}`,ne=N.get(I);if(!ne){let t=k(e,{cacheKey:`ulg-mls-mpm-p2g-grid-projection.scatter.${A}`,label:`ulg-mls-mpm-p2g-grid-projection`,code:w,entryPoint:`main`,bindings:p}),n=q?null:k(e,{cacheKey:`ulg-mls-mpm-p2g-grid-projection.product-scatter.${A}`,label:`ulg-mls-mpm-p2g-product-event-scatter`,code:w,entryPoint:`scatter_product_events`,bindings:p}),r=k(e,{cacheKey:`ulg-mls-mpm-p2g-grid-projection.finalize.${A}`,label:`ulg-mls-mpm-p2g-grid-finalize`,code:w,entryPoint:`finalize_grid`,bindings:p}),i=X?k(e,{cacheKey:`ulg-mls-mpm-p2g-grid-projection.active-source-v2-dense-preflight.${A}`,label:`ulg-mls-mpm-p2g-active-source-v2-dense-single-level-preflight`,code:w,entryPoint:`preflight_active_source_dense_single_level`,bindings:p}):null,a=q?ft.COMPACT_MECHANICS_PREFLIGHT_ENTRY_POINTS.map(t=>k(e,{cacheKey:`ulg-mls-mpm-staged-p2g.${A}.${t.id}`,label:`ulg-mls-mpm-staged-p2g-${t.id}`,code:w,entryPoint:t.entryPoint,bindings:p})):[],o=q?ft.MECHANICS_FIELD_PREFLIGHT_ENTRY_POINTS.map(t=>k(e,{cacheKey:`ulg-mls-mpm-staged-p2g.${A}.${t.id}`,label:`ulg-mls-mpm-staged-p2g-${t.id}`,code:w,entryPoint:t.entryPoint,bindings:p})):[],s=Vt?k(e,{cacheKey:`ulg-mls-mpm-p2g-mechanics-field-product-route-certificate.v1`,label:`ulg-mls-mpm-p2g-mechanics-field-product-route-certificate`,code:ut,entryPoint:`certify_resident_product_gas_only`,bindings:[M(0,`read-only-storage`),M(1,`storage`),M(2,`read-only-storage`),M(3,`uniform`)]}):null,c=(t,n,r)=>q?k(e,{cacheKey:`ulg-mls-mpm-staged-p2g.${A}.${t}`,label:n,code:w,entryPoint:r,bindings:p}):null;ne=Object.freeze({scatter:t,product:n,finalize:r,denseActiveSourcePreflight:i,compactPreflight:Object.freeze(a),fieldPreflight:Object.freeze(o),mechanicsFieldProductRouteCertificate:s,compactValidation:c(`validate-compact`,`ulg-mls-mpm-staged-p2g-validate-compact-mechanics`,`validate_compact_mechanics_nodes`),fieldValidation:c(`validate-fields`,`ulg-mls-mpm-staged-p2g-validate-mechanics-fields`,`validate_mechanics_field_keys`),fieldClear:c(`clear-fields`,`ulg-mls-mpm-staged-p2g-clear-mechanics-fields`,`clear_accumulators`),fieldSeal:c(`seal-momentum-state`,`ulg-mls-mpm-staged-p2g-seal-momentum-state`,`seal_mechanics_field_momentum_state`)}),N.set(I,ne)}let{scatter:{pipeline:L,bindGroupLayout:re},product:R,finalize:{pipeline:le,bindGroupLayout:ue},denseActiveSourcePreflight:de,compactPreflight:fe,fieldPreflight:pe,mechanicsFieldProductRouteCertificate:he,compactValidation:ge,fieldValidation:_e,fieldClear:ve,fieldSeal:ye}=ne,Se=[{binding:0,resource:{buffer:Xt}},{binding:1,resource:{buffer:Zt}},{binding:2,resource:{buffer:$t}},{binding:3,resource:{buffer:q?K.mechanicsFieldViewBuffer:rn}},{binding:4,resource:{buffer:an}},{binding:5,resource:{buffer:q?Et:en}},{binding:6,resource:{buffer:q?J.stableCandidateOrderBuffer:nn}},{binding:7,resource:{buffer:tn}},{binding:8,resource:{buffer:yt||X?K.activeSourceBuffer:K?.activeNodeBuffer??V.buffer}}];tt&&Se.push({binding:9,resource:{buffer:tt.validationBuffer}});let Ce=(t,n,r,i)=>q&&typeof J.ownerRuntime?.createExactConsumerBindGroup==`function`?J.ownerRuntime.createExactConsumerBindGroup(J,{cacheKey:t,layout:n,entries:r,label:i}):ee(e,{label:i,layout:n,entries:r}),we=Ce(`${I}:main`,re,Se,`ulg-mls-mpm-p2g-grid-projection-bindings`),Ee=e=>e?.bindGroupLayout===re?we:Ce(`${I}:${e.pipeline?.label??`shared`}`,e.bindGroupLayout,Se,`ulg-mls-mpm-p2g-shared-layout-bindings`),Oe=R?Ee(R):null,je=ue===re?we:Ce(`${I}:finalize`,ue,Se,`ulg-mls-mpm-p2g-finalize-bindings`),Ie=de?Ee(de):null,Le=fe.map(Ee),Ve=pe.map(Ee),H=he?Ce(`${I}:product-route-certificate`,he.bindGroupLayout,[{binding:0,resource:{buffer:en}},{binding:1,resource:{buffer:K.mechanicsFieldViewBuffer}},{binding:2,resource:{buffer:Q.controlBuffer,offset:Q.controlOffsetBytes,size:Q.controlPrefixByteLength}},{binding:3,resource:{buffer:on}}],`ulg-mls-mpm-p2g-product-route-certificate-bindings`):null,We=ge?Ee(ge):null,Ye=_e?Ee(_e):null,Xe=ve?Ee(ve):null,Ze=ye?Ee(ye):null,U=e.createCommandEncoder();if(tt?.encode(U),Q&&(X||Rt)){if(typeof U.copyBufferToBuffer!=`function`)throw Error(`GPU-count product history requires device-side count/control copies`);U.copyBufferToBuffer(Q.buffer,Q.liveRowCountOffsetBytes,an,36,Uint32Array.BYTES_PER_ELEMENT),X?U.copyBufferToBuffer(Q.buffer,Q.controlOffsetBytes,an,176,8*Uint32Array.BYTES_PER_ELEMENT):zt&&U.copyBufferToBuffer(Q.buffer,Q.controlOffsetBytes,an,144,8*Uint32Array.BYTES_PER_ELEMENT)}if(Be&&!q){let t=4*Uint32Array.BYTES_PER_ELEMENT;typeof U.clearBuffer==`function`?U.clearBuffer(tn,t,n):e.queue.writeBuffer(tn,t,new Uint32Array(n/Uint32Array.BYTES_PER_ELEMENT))}if(de){let e=U.beginComputePass();e.setPipeline(de.pipeline),e.setBindGroup(0,Ie),e.dispatchWorkgroups(1),e.end()}if(q){if(typeof U.copyBufferToBuffer!=`function`||typeof U.beginComputePass!=`function`)throw Error(`Mechanics-field staged P2G requires copyBufferToBuffer and indirect compute dispatch`);let n=U.beginComputePass();for(let e=0;e<fe.length;e+=1)n.setPipeline(fe[e].pipeline),n.setBindGroup(0,Le[e]),n.dispatchWorkgroups(1);for(let e=0;e<pe.length;e+=1)n.setPipeline(pe[e].pipeline),n.setBindGroup(0,Ve[e]),n.dispatchWorkgroups(1);he&&(n.setPipeline(he.pipeline),n.setBindGroup(0,H),n.dispatchWorkgroups(Yt)),n.end();let r=()=>{U.copyBufferToBuffer(K.mechanicsViewIndirectDispatchBuffer,K.mechanicsViewIndirectDispatchOffsetBytes,sn,0,3*Uint32Array.BYTES_PER_ELEMENT),U.copyBufferToBuffer(K.mechanicsFieldViewIndirectDispatchBuffer,K.mechanicsFieldViewIndirectDispatchOffsetBytes,cn,0,3*Uint32Array.BYTES_PER_ELEMENT)},i=globalThis.__ulgForceIndirectFieldConsumers!==!0&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,a=Number(e?.limits?.maxComputeWorkgroupsPerDimension)||65535,o=Math.ceil(Math.max(1,Number(y?.gridNodeCount??J?.gridNodeCount??0))/64),s=Math.ceil(Math.max(1,Number(J?.fieldCapacity??0))/64),c=i&&o>0&&o<=a,l=i&&s>0&&s<=a;(!c||!l)&&r();let u=U.beginComputePass();u.setPipeline(ge.pipeline),u.setBindGroup(0,We),c?u.dispatchWorkgroups(o,1,1):u.dispatchWorkgroupsIndirect(sn,0),u.setPipeline(_e.pipeline),u.setBindGroup(0,Ye),l?u.dispatchWorkgroups(s,1,1):u.dispatchWorkgroupsIndirect(cn,0),u.end(),(!c||!l)&&r();let d=U.beginComputePass();d.setPipeline(ve.pipeline),d.setBindGroup(0,Xe),l?d.dispatchWorkgroups(s,1,1):d.dispatchWorkgroupsIndirect(cn,0),d.setPipeline(L),d.setBindGroup(0,we);let f=Math.max(1,Math.ceil(t.particleCount/64));yt&&!(i&&f<=a)?d.dispatchWorkgroupsIndirect(K.activeSourceBuffer,K.activeSourceActiveDispatchOffsetBytes):d.dispatchWorkgroups(f),d.setPipeline(le),d.setBindGroup(0,je),l?d.dispatchWorkgroups(s,1,1):d.dispatchWorkgroupsIndirect(cn,0),d.setPipeline(ye.pipeline),d.setBindGroup(0,Ze),d.dispatchWorkgroups(1),d.end()}else typeof U.clearBuffer==`function`?U.clearBuffer(rn,0,Math.max(4,D)):e.queue.writeBuffer(rn,0,new Int32Array(E));if(!q){let e=U.beginComputePass();if(e.setPipeline(L),e.setBindGroup(0,we),yt){if(typeof e.dispatchWorkgroupsIndirect!=`function`)throw Error(`ActiveSource-v2 staged P2G requires GPU-authored indirect dispatch`);e.dispatchWorkgroupsIndirect(K.activeSourceBuffer,K.activeSourceActiveDispatchOffsetBytes)}else e.dispatchWorkgroups(Math.max(1,Math.ceil(t.particleCount/64)));if(e.end(),It>0){let e=U.beginComputePass();if(e.setPipeline(R.pipeline),e.setBindGroup(0,Oe),Q){if(typeof e.dispatchWorkgroupsIndirect!=`function`)throw Error(`GPU-count product history requires indirect product-event dispatch`);e.dispatchWorkgroupsIndirect(Q.buffer,Q.indirectOffsetBytes)}else e.dispatchWorkgroups(Math.max(1,Math.ceil(It/64)));e.end()}let n=U.beginComputePass();n.setPipeline(le),n.setBindGroup(0,je),n.dispatchWorkgroups(Math.max(1,Math.ceil(y.gridNodeCount/64))),n.end()}if(!ln){if(!nn)throw Error(`Dense P2G readback requires an allocated dense-grid buffer`);U.copyBufferToBuffer(nn,0,un,0,Math.max(4,T))}let Qe=U.finish();Ge?.validate(),ln&&(q||X)?at=me?await j(me,e,Qe):O(e,[Qe]):e.queue.submit([Qe]),kt=!0,q&&B!=null&&(z?be(e,b,{stage:`p2g`,producerCapability:ze.producerCapability}):xe(e,x,{stage:`p2g`,producerCapability:ze.producerCapability}));let $e=new Float32Array;ln||(await un.mapAsync(Ue.READ),$e=new Float32Array(un.getMappedRange()).slice(0,y.gridNodeCount*Fe),un.unmap());let W=Bt({backend:`webgpu`,sphParticleState:t,mlsMpmParticleState:r,gridSpec:y,gridNodes:$e,dt:P,internalPressureScale:te,ambientPressurePa:ie,externalGaugePressurePa:ae,externalGaugePressureEnabled:oe,readbackMode:ln?Je:qe,p2gBackendPolicy:C,residentProductMass:F,residentProductMassProductEventCount:It,residentProductMassCoupledEventCount:q?0:It>0?F?.productEventActiveEventCount??null:0,residentProductMassCoupledUnplacedMassKg:q?0:It>0?F?.unplacedProductMassKg??null:0,residentProductMassProductEventBufferDeviceMismatch:Nt.mismatch,residentProductMassProductEventBufferSourceDeviceId:Nt.sourceDeviceId,residentProductMassProductEventBufferConsumerDeviceId:Nt.consumerDeviceId,schroederLevelFilter:At,schroederSpatialDirectory:Gt(V),readbackTelemetry:ce({scope:`mls-mpm-p2g-webgpu`,mapAsyncCount:+!ln,readbackBytes:ln?0:Math.max(4,T)})});if(W.mechanicsFieldViewEnabled=q,W.mechanicsFieldMode=_,W.mechanicsFieldView=q?K.mechanicsFieldViewBuffer:null,W.mechanicsFieldViewBuffer=W.mechanicsFieldView,W.mechanicsFieldViewByteLength=q?Number(K.mechanicsFieldViewBuffer?.size??K.mechanicsFieldViewExecution?.layout?.byteLength??0):0,W.mechanicsFieldViewOwned=!1,W.mechanicsFieldViewExecution=q?K.mechanicsFieldViewExecution:null,W.mechanicsFieldIndirectDispatchDimensions=q?2:0,W.mechanicsFieldIndirectDispatchLinearization=q?`linearGroup=workgroup.x+workgroup.y*dispatchX`:null,W.mechanicsFieldSourceDispatchWorkgroups=q?J.sourceDispatchWorkgroups:null,W.mechanicsFieldCandidateDispatchWorkgroups=q?J.candidateDispatchWorkgroups:null,W.mechanicsFieldMutationInputOrdinal=Ot?.expectedOrdinal??null,W.mechanicsFieldMutationOutputOrdinal=Ot?.outputOrdinal??null,W.mechanicsFieldMutationInputStateEncoding=Ot?.expectedEncoding??null,W.mechanicsFieldMutationOutputStateEncoding=Ot?.outputEncoding??null,W.mechanicsFieldPressureRequiredConsumerMask=q?l:null,W.mechanicsFieldTemporalCoarsePredictorEnabled=q&&Ne,W.mechanicsFieldTemporalCoarsePredictorRole=Ne?`immediate-successor-coarse-predictor`:`disabled`,W.mechanicsFieldTemporalCoarsePredictorCurrentDt=q?Math.fround(Number(P)):null,W.mechanicsFieldTemporalCoarsePredictorSuccessorDt=Ne?Pe:null,W.mechanicsFieldTemporalCoarsePredictorStorage=Ne?`field-accumulator-xyz-p2g-finalized-only`:null,W.mechanicsFieldTemporalCoarsePredictorReceiptWords=Ne?Object.freeze([13,14,15]):null,W.gridStateAuthority=q?`schroeder-spatial-mechanics-field-view-v1`:X?`dense-mls-mpm-grid-state-v2-active-source-product-aware`:`dense-mls-mpm-grid-state`,W.denseGridAuthoritative=!q,W.denseGridBufferAllocatedBytes=Number(nn?.size??0),W.denseAccumulatorBufferAllocatedBytes=Number(rn?.size??0),W.mechanicsFieldP2gContributionBufferAllocatedBytes=0,W.mechanicsFieldP2gContributionBufferRequiredBytes=Tt,W.mechanicsFieldP2gContributionBufferCapacityBytes=Number(Et?.size??0),W.mechanicsFieldP2gContributionBufferAllocationPerformed=!1,W.mechanicsFieldP2gContributionBufferOwnership=q?`mechanics-field-candidate-arena-phase-alias`:null,W.mechanicsFieldP2gReductionOrder=q?J.stableCandidateOrderPolicy:null,W.mechanicsFieldP2gReductionMode=q?`stable-radix-ordered-field-reduction`:null,W.kernelScope=yt?`active-source-ordinal-parallel-p2g-stress-momentum-projection`:X?`active-source-v2-authenticated-physical-parallel-dense-p2g`:Ke,W.activeSourceDenseCompatibilityEnabled=X,W.activeSourceDenseCompatibilityScope=X?`single-level-exact-query`:null,W.activeSourceDenseCompatibilityPreflight=X?`gpu-one-workgroup-before-particle-and-product-scatter`:null,W.residentProductMassInputProductEventCountAuthority=Q?`gpu-authored-filtered-live-prefix`:`host-exact-or-sparse-scan-bound`,W.residentProductMassInputProductEventRowCapacity=Q?.rowCapacity??It,W.residentProductMassInputProductEventCountHostKnown=!Q,W.residentProductMassProductEventDispatchMode=Q?q?`gpu-authenticated-gas-only-no-mechanics-scatter`:`gpu-authored-indirect-live-count`:It>0?`host-scan-bound-direct`:`none`,Vt&&(W.residentProductMassGridCouplingStatus=`resident-product-mass-gas-only-certified-no-mechanics-p2g-scatter`),W.activeSourceP2gEnabled=yt,W.activeSourceP2gDispatchMode=yt?`gpu-authored-active-source-indirect`:null,W.activeSourceP2gWorkIdentity=yt?`gpu-active-ordinal-to-physical`:null,W.activeSourceP2gPhysicalCount=yt?t.particleCount:null,W.activeSourceP2gActiveCountHostKnown=!1,B!=null){let t=z?`fusedFineSubstepTransaction`:`fusedCoarseTerminalTransaction`,n=z?`fineMicroepochAuthority`:`terminalMicroepochAuthority`;Object.defineProperties(W,{[t]:{value:B,enumerable:!1,configurable:!1,writable:!1},[n]:{value:B.microepochAuthority,enumerable:!1,configurable:!1,writable:!1},sourceParticleContinuation:{value:v,enumerable:!1,configurable:!1,writable:!1},proposalMode:{value:`proposal-deferred-to-post-mechanics`,enumerable:!1,configurable:!1,writable:!1}}),gt(e,W,{transaction:B,particleContinuation:v,mutationSegment:Ot,sphParticleUpload:i,mlsMpmParticleUpload:c,transactionMode:Re,canonicalGeneration:f,selectedLevel:u});try{z?Te(e,b,{stage:`p2g`,artifact:W,producerCapability:ze.producerCapability}):Ae(e,x,{stage:`p2g`,artifact:W,producerCapability:ze.producerCapability})}catch(e){throw ot.delete(W),e}it=!0}if(se&&nn&&(W.gridBuffer=nn,W.gridBufferByteLength=T,W.destroyGridBuffer=()=>nn.destroy?.()),X&&bt(e,W,{schroederSpatialEpochGeneration:f,selectedLevel:u,activeSourceBinding:K,spatialDirectoryBinding:V,gridBuffer:nn,residentProductMass:F}),se&&rt&&He.delete(rt),q&&B==null){let t=_t(e,W,f,i,c);Z.markStateMutationSubmitted(Ot),it=!0,st.set(W,t)}return G=W,W}finally{if(Ot&&!it)if(B!=null)try{kt?z?_e(e,b,Error(`P2G submission completed before fused artifact publication`)):Ce(e,x,Error(`coarse-terminal P2G submission completed before artifact publication`)):(z?Oe(e,b,ze.producerCapability):je(e,x,ze.producerCapability),z?ye(e,b,{discardedEncoder:!0}):we(e,x,{discardedEncoder:!0}))}catch{}else try{kt?Z.quarantineStateMutation(Ot,{submissionObserved:!0,reason:Error(`P2G submission completed before mechanics-field artifact publication`)}):Z.discardStateMutation(Ot,{discardedEncoder:!0})}catch{}mt(kt,ln)}}finally{if(nt||K(),ze!=null)try{z?Oe(e,b,ze.producerCapability):je(e,x,ze.producerCapability)}catch{}B!=null&&ct.get(B)===ze&&ct.delete(B)}}function Xt(e=.05){return{schema:i,status:`not-run-no-full-readback`,tolerance:e,maxGridAbs:null,lengthMismatch:null,reason:`Full P2G grid readback and CPU parity were skipped for resident WebGPU execution`,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}}function Zt(e=.05){return{schema:i,status:`not-run-canonical-spatial-authority`,tolerance:e,maxGridAbs:null,lengthMismatch:null,reason:`Assignment-row CPU parity is not a valid oracle for canonical directory authority`,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}}function Qt(e,t,n=null){let r=Error(`Canonical MLS-MPM P2G execution rejected (${e}): ${t}`);return r.code=`ERR_CANONICAL_SPATIAL_AUTHORITY_REJECTED`,r.status=e,n!=null&&(r.cause=n),r}function $t({cpuReference:e,gpuResult:t,tolerance:n=.05}={}){let r=e?.gridNodes,a=t?.gridNodes;if(!(r instanceof Float32Array)||!(a instanceof Float32Array))return{schema:i,status:`fail`,tolerance:n,maxGridAbs:1/0,lengthMismatch:!0,reason:`missing grid projection buffers`,cpuBackend:e?.backend||null,gpuBackend:t?.backend||null,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1};let o=Math.min(r.length,a.length),s=0,c=0,l=0;for(let e=0;e<o;e+=1){let t=e%Fe,i=e-t,o=(r[i]??0)===0&&(a[i]??0)===0&&(r[i+7]??0)===0&&(a[i+7]??0)===0,u=Math.abs(r[e]-a[e]);if(o&&t>=4&&t<=6){c=Math.max(c,u),u>n&&(l+=1);continue}s=Math.max(s,u)}let u=r.length!==a.length;return{schema:i,status:!u&&s<=n?`pass`:`fail`,tolerance:n,maxGridAbs:s,lengthMismatch:u,ignoredInactivePositionMaxAbs:c,ignoredInactivePositionCount:l,gridNodeCount:e?.gridNodeCount??t?.gridNodeCount??0,cpuBackend:e.backend,gpuBackend:t.backend,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}}function en(e,{cpuReference:t=null,gpuResult:n=null,webgpuStatus:i,webgpuParity:a=null}={}){return{schema:r,projectionSchema:e?.schema||`peercompute.ulg.mls-mpm-gpu-grid-projection.v0`,backend:e?.backend||`cpu-reference`,status:e?.status||`projected`,kernelScope:e?.kernelScope||Ke,particleCount:e?.particleCount??0,dt:e?.dt??0,gridSpacingM:e?.gridSpacingM??0,gridDims:e?.gridDims??[],gridNodeCount:e?.gridNodeCount??0,gridShift:e?.gridShift??1,gridNodeStrideFloats:Fe,gridNodes:e?.gridNodes??new Float32Array,internalPressureScale:e?.internalPressureScale??1,ambientPressurePa:e?.ambientPressurePa??0,ambientPressureAppliedInStressProjection:e?.ambientPressureAppliedInStressProjection===!0,externalGaugePressurePa:e?.externalGaugePressurePa??0,externalGaugePressureEnabled:e?.externalGaugePressureEnabled===!0,externalGaugePressureAppliedInStressProjection:e?.externalGaugePressureAppliedInStressProjection===!0,externalGaugePressureTarget:e?.externalGaugePressureTarget??null,schroederLevelFilter:e?.schroederLevelFilter??null,schroederLevelFilterEnabled:e?.schroederLevelFilterEnabled===!0,schroederSelectedLevel:e?.schroederSelectedLevel??null,schroederSpatialDirectory:e?.schroederSpatialDirectory??null,schroederSpatialDirectoryEnabled:e?.schroederSpatialDirectoryEnabled===!0,schroederSpatialDirectoryStatus:e?.schroederSpatialDirectoryStatus??null,schroederSpatialDirectoryFallback:e?.schroederSpatialDirectoryFallback===!0,schroederSpatialDirectoryFallbackScope:e?.schroederSpatialDirectoryFallbackScope??`host-binding-only`,schroederSpatialHostBindingAdmitted:e?.schroederSpatialHostBindingAdmitted===!0,schroederSpatialHostBindingFallback:e?.schroederSpatialHostBindingFallback===!0,schroederSpatialGpuAdmissionObserved:e?.schroederSpatialGpuAdmissionObserved===!0,schroederSpatialGpuAdmissionStatus:e?.schroederSpatialGpuAdmissionStatus??null,schroederSpatialGpuFallbackObserved:e?.schroederSpatialGpuFallbackObserved??null,mechanicsFieldMode:e?.mechanicsFieldMode??`disabled`,mechanicsFieldViewEnabled:e?.mechanicsFieldViewEnabled===!0,mechanicsFieldViewExecution:e?.mechanicsFieldViewExecution??null,mechanicsFieldViewBuffer:e?.mechanicsFieldViewBuffer??e?.mechanicsFieldView??null,mechanicsFieldViewByteLength:e?.mechanicsFieldViewByteLength??0,mechanicsFieldViewOwned:!1,mechanicsFieldMutationInputOrdinal:e?.mechanicsFieldMutationInputOrdinal??null,mechanicsFieldMutationOutputOrdinal:e?.mechanicsFieldMutationOutputOrdinal??null,mechanicsFieldMutationInputStateEncoding:e?.mechanicsFieldMutationInputStateEncoding??null,mechanicsFieldMutationOutputStateEncoding:e?.mechanicsFieldMutationOutputStateEncoding??null,mechanicsFieldPressureRequiredConsumerMask:e?.mechanicsFieldPressureRequiredConsumerMask??null,mechanicsFieldTemporalCoarsePredictorEnabled:e?.mechanicsFieldTemporalCoarsePredictorEnabled===!0,mechanicsFieldTemporalCoarsePredictorRole:e?.mechanicsFieldTemporalCoarsePredictorRole??`disabled`,mechanicsFieldTemporalCoarsePredictorCurrentDt:e?.mechanicsFieldTemporalCoarsePredictorCurrentDt??null,mechanicsFieldTemporalCoarsePredictorSuccessorDt:e?.mechanicsFieldTemporalCoarsePredictorSuccessorDt??null,mechanicsFieldTemporalCoarsePredictorStorage:e?.mechanicsFieldTemporalCoarsePredictorStorage??null,mechanicsFieldTemporalCoarsePredictorReceiptWords:e?.mechanicsFieldTemporalCoarsePredictorReceiptWords??null,gridStateAuthority:e?.gridStateAuthority??`dense-mls-mpm-grid-state`,denseGridAuthoritative:e?.denseGridAuthoritative!==!1,denseGridBufferAllocatedBytes:e?.denseGridBufferAllocatedBytes??0,denseAccumulatorBufferAllocatedBytes:e?.denseAccumulatorBufferAllocatedBytes??0,mechanicsFieldP2gContributionBufferAllocatedBytes:e?.mechanicsFieldP2gContributionBufferAllocatedBytes??0,mechanicsFieldP2gContributionBufferRequiredBytes:e?.mechanicsFieldP2gContributionBufferRequiredBytes??0,mechanicsFieldP2gContributionBufferCapacityBytes:e?.mechanicsFieldP2gContributionBufferCapacityBytes??0,mechanicsFieldP2gContributionBufferAllocationPerformed:e?.mechanicsFieldP2gContributionBufferAllocationPerformed===!0,mechanicsFieldP2gReductionMode:e?.mechanicsFieldP2gReductionMode??null,mechanicsFieldP2gReductionOrder:e?.mechanicsFieldP2gReductionOrder??null,activeSourceP2gEnabled:e?.activeSourceP2gEnabled===!0,activeSourceP2gDispatchMode:e?.activeSourceP2gDispatchMode??null,activeSourceP2gWorkIdentity:e?.activeSourceP2gWorkIdentity??null,activeSourceP2gPhysicalCount:e?.activeSourceP2gPhysicalCount??null,activeSourceP2gActiveCountHostKnown:e?.activeSourceP2gActiveCountHostKnown===!0,activeSourceDenseCompatibilityEnabled:e?.activeSourceDenseCompatibilityEnabled===!0,activeSourceDenseCompatibilityScope:e?.activeSourceDenseCompatibilityScope??null,activeSourceDenseCompatibilityPreflight:e?.activeSourceDenseCompatibilityPreflight??null,readbackMode:e?.readbackMode??qe,fullReadbackPerformed:e?.fullReadbackPerformed??e?.readbackMode!==Je,normalHotLoopReadbackFree:e?.normalHotLoopReadbackFree??!1,fullParticleReadbackPerformed:e?.fullParticleReadbackPerformed??e?.fullReadbackPerformed??e?.readbackMode!==Je,fullParticleReadbackFree:typeof e?.fullParticleReadbackFree==`boolean`?e.fullParticleReadbackFree:e?.readbackMode===Je||e?.fullParticleReadbackPerformed===!1,...R([{source:`projection`,telemetry:e}],{scope:`mls-mpm-p2g-execution`}),p2gBackendPolicy:e?.p2gBackendPolicy??null,p2gBackendPolicyStatus:e?.p2gBackendPolicyStatus??null,p2gBackendRequested:e?.p2gBackendRequested??null,p2gBackendEffective:e?.p2gBackendEffective??null,p2gBackendFallbackReason:e?.p2gBackendFallbackReason??null,cpuReference:t,gpuResult:n,webgpuStatus:i,webgpuParity:a,p2gProjectionValidation:!1,stressProjectionValidation:!1,gridValidation:!1,g2pValidation:!1,scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,residentProductMass:e?.residentProductMass??null,residentProductMassStatus:e?.residentProductMassStatus??null,residentProductMassInputProductEventCount:e?.residentProductMassInputProductEventCount??null,residentProductMassCoupledEventCount:e?.residentProductMassCoupledEventCount??null,residentProductMassCoupledUnplacedMassKg:e?.residentProductMassCoupledUnplacedMassKg??null,residentProductMassConsumeMassPolicy:e?.residentProductMassConsumeMassPolicy??null,residentProductMassGridCouplingStatus:e?.residentProductMassGridCouplingStatus??null,residentProductMassProductEventBufferDeviceMismatch:e?.residentProductMassProductEventBufferDeviceMismatch??null,residentProductMassInputProductEventCountAuthority:e?.residentProductMassInputProductEventCountAuthority??null,residentProductMassInputProductEventRowCapacity:e?.residentProductMassInputProductEventRowCapacity??null,residentProductMassInputProductEventCountHostKnown:e?.residentProductMassInputProductEventCountHostKnown??null,residentProductMassProductEventDispatchMode:e?.residentProductMassProductEventDispatchMode??null,residentProductMassEosCouplingStatus:e?.residentProductMassEosCouplingStatus??null,fullPhysicsValidation:!1}}function tn(e){let t=typeof e?.reason==`string`&&e.reason.length>0?e.reason:null,n=typeof e?.message==`string`&&e.message.length>0?e.message:null;return t&&n?`reason=${t} message=${n}`:t||n||`device lost`}async function nn({sphParticleState:e,mlsMpmParticleState:t,sphParticleUpload:n=null,mlsMpmParticleUpload:r=null,schroederLevelAssignment:i=null,schroederSelectedLevel:a=null,schroederSpatialEpochGeneration:o=null,canonicalSpatialRequired:s=!1,observeCanonicalSpatialAuthority:c=!1,mechanicsFieldMode:l=Be,gridSpacingM:u=e?.smoothingLengthM,boxDimsM:d=We,dt:f=t?.mechanicsDtS??0,residentProductMass:p=null,internalPressureScale:m=1,ambientPressurePa:h=0,externalGaugePressurePa:g=0,externalGaugePressureEnabled:_=!1,preferWebGpu:v=!1,navigatorRef:y=globalThis.navigator,device:b=null,deviceResult:x=null,parityTolerance:T=.05,retainGridBuffer:E=!1,onDeviceLost:D=null,webGpuRunner:O=Yt,readbackMode:k=qe,p2gBackend:A=V}={}){let ee=k===Je,j=s===!0||o?.selected===!0,M=l===Ve;if(l!==`disabled`&&!M)throw RangeError(`mechanicsFieldMode must be '${Be}' or '${Ve}'`);if(M&&!j)throw Qt(`mechanics-field-canonical-generation-required`,`required mechanics-field P2G cannot use an assignment-row or CPU authority`);let N=null,P=()=>(N||=Vt({sphParticleState:e,mlsMpmParticleState:t,gridSpacingM:u,boxDimsM:d,dt:f,residentProductMass:p,internalPressureScale:m,ambientPressurePa:h,externalGaugePressurePa:g,externalGaugePressureEnabled:_,schroederLevelAssignment:i,schroederSelectedLevel:a,p2gBackend:Re}),N);if(!v){if(j)throw Qt(`canonical-spatial-webgpu-not-requested`,`canonical directory authority cannot fall back to assignment-row CPU projection`);let e=P();return en(e,{cpuReference:e,webgpuStatus:{status:`not-requested`,reason:`WebGPU MLS-MPM P2G grid projection path not requested`}})}try{let v={info:null},k=b?{status:`webgpu-device-ready`,reason:`provided device`,device:b}:x||await S(y,{onDeviceLost:C(v,D)});if(k.device&&b&&w(k.device,v,D),!k.device){if(j)throw Qt(`canonical-spatial-webgpu-device-unavailable`,k.reason||`WebGPU device unavailable`);let e=P();return en(e,{cpuReference:e,webgpuStatus:{status:k.status,reason:k.reason,fallback:`cpu-reference`}})}if(await Promise.resolve(),v.info){if(j)throw Qt(`canonical-spatial-webgpu-device-lost`,tn(v.info),v.info);let e=P();return en(e,{cpuReference:e,webgpuStatus:{status:`webgpu-device-lost-fallback`,reason:tn(v.info),fallback:`cpu-reference`}})}let M=await O({device:k.device,sphParticleState:e,mlsMpmParticleState:t,sphParticleUpload:n,mlsMpmParticleUpload:r,schroederLevelAssignment:i,schroederSelectedLevel:a,schroederSpatialEpochGeneration:o,canonicalSpatialRequired:s,observeCanonicalSpatialAuthority:c,mechanicsFieldMode:l,gridSpacingM:u,boxDimsM:d,dt:f,residentProductMass:p,internalPressureScale:m,ambientPressurePa:h,externalGaugePressurePa:g,externalGaugePressureEnabled:_,retainGridBuffer:E,readbackMode:ee?Je:qe,p2gBackend:A});if(await Promise.resolve(),v.info){if(j)throw Qt(`canonical-spatial-webgpu-device-lost`,tn(v.info),v.info);let e=P();return en(e,{cpuReference:e,gpuResult:M,webgpuStatus:{status:`webgpu-device-lost-fallback`,reason:tn(v.info),fallback:`cpu-reference`}})}if(ee)return en(M,{cpuReference:null,gpuResult:M,webgpuStatus:{status:`webgpu-executed-no-full-readback`,reason:`WebGPU MLS-MPM P2G grid projection executed without full grid readback`},webgpuParity:Xt(T)});if(j)return en(M,{cpuReference:null,gpuResult:M,webgpuStatus:{status:`webgpu-executed-canonical-spatial-authority`,reason:`Canonical directory-authoritative P2G executed without assignment-row CPU fallback`},webgpuParity:Zt(T)});let N=P(),F=$t({cpuReference:N,gpuResult:M,tolerance:T});return F.status===`pass`?en(M,{cpuReference:N,gpuResult:M,webgpuStatus:{status:`webgpu-executed`,reason:`CPU/WebGPU MLS-MPM P2G grid projection parity passed`},webgpuParity:F}):(M.destroyGridBuffer?.(),en(N,{cpuReference:N,gpuResult:M,webgpuStatus:{status:`webgpu-parity-failed`,reason:`CPU/WebGPU MLS-MPM P2G grid projection parity exceeded tolerance`,fallback:`cpu-reference`},webgpuParity:F}))}catch(e){if(j)throw e?.code===`ERR_CANONICAL_SPATIAL_AUTHORITY_REJECTED`?e:Qt(`canonical-spatial-webgpu-execution-error`,e instanceof Error?e.message:String(e),e);let t=P();return en(t,{cpuReference:t,webgpuStatus:{status:`webgpu-error-fallback`,reason:e instanceof Error?e.message:String(e),fallback:`cpu-reference`}})}}g({validateLocallySubmittedMlsMpmMechanicsFieldP2g:J});var rn=`peercompute.ulg.schroeder-spatial-composite-mechanics.v1`,an=1396919601;Object.freeze([`massKg`,`momentumXKgMPerS`,`momentumYKgMPerS`,`momentumZKgMPerS`,`massGradientX`,`massGradientY`,`massGradientZ`,`transportedKineticEnergyJ`]);function on(e,{firstMoments:t=!1}={}){if(typeof t!=`boolean`)throw TypeError(`Composite first moments require an explicit boolean`);if(!Number.isSafeInteger(e)||e<1||e>Math.floor(4294967231/(t?19:16)))throw RangeError(`Composite mechanics requires a bounded positive field capacity`);return Object.freeze({parentFieldCapacity:e,rowWords:8,baselineOffsetWords:64,combinedOffsetWords:64+e*8,firstMoments:t,firstMomentOffsetWords:t?64+e*16:0,byteLength:(64+e*(t?19:16))*4})}var sn=`
struct Params { words: array<vec4<u32>, 8> };
@group(0) @binding(0) var<storage, read> topology: array<u32>;
@group(0) @binding(1) var<storage, read> source_topology: array<u32>;
@group(0) @binding(2) var<storage, read> source_state: array<u32>;
@group(0) @binding(3) var<storage, read> native: array<u32>;
@group(0) @binding(4) var<storage, read_write> result: array<atomic<u32>>;
@group(0) @binding(5) var<uniform> params: Params;
const MAGIC: u32 = ${an}u;
fn param(i: u32) -> u32 { return params.words[i / 4u][i % 4u]; }
fn inherited() -> bool { return param(0u) == 1u; }
fn fail(mask: u32) { atomicOr(&result[27u], mask); }
fn finite(v: f32) -> bool { return (bitcast<u32>(v) & 0x7f800000u) != 0x7f800000u; }
fn range_ok(offset: u32, count: u32, stride: u32, size: u32) -> bool {
  return offset <= size && count <= (size - offset) / stride;
}
fn source_count() -> u32 { return select(source_topology[34u], source_topology[37u], inherited()); }
fn source_keys() -> u32 { return select(source_topology[26u], source_topology[48u], inherited()); }
fn source_key(i: u32) -> vec4<u32> {
  let k = source_keys() + i * 4u;
  return vec4<u32>(source_topology[k], source_topology[k+1u], source_topology[k+2u], source_topology[k+3u]);
}
fn native_key(i: u32) -> vec4<u32> {
  let k = native[26u] + i * 4u;
  return vec4<u32>(native[k], native[k+1u], native[k+2u], native[k+3u]);
}
fn less(a: vec4<u32>, b: vec4<u32>) -> bool {
  for (var j=0u; j<4u; j++) { if (a[j] != b[j]) { return a[j] < b[j]; } }
  return false;
}
fn find_source(key: vec4<u32>) -> u32 {
  var lo = 0u; var hi = source_count();
  while (lo < hi) { let mid = lo + (hi-lo)/2u;
    if (less(source_key(mid), key)) { lo = mid+1u; } else { hi = mid; }
  }
  if (lo < source_count() && all(source_key(lo) == key)) { return lo; }
  return 0xffffffffu;
}
fn find_native(key: vec4<u32>) -> u32 {
  var lo = 0u; var hi = native[34u];
  while (lo < hi) { let mid = lo + (hi-lo)/2u;
    if (less(native_key(mid), key)) { lo = mid+1u; } else { hi = mid; }
  }
  if (lo < native[34u] && all(native_key(lo) == key)) { return lo; }
  return 0xffffffffu;
}
fn native_header_ok() -> bool {
  let n = arrayLength(&native);
  return n >= 64u && native[0u] == 0x53464635u && native[1u] == 5u
    && native[2u] == 3u && native[17u] == param(24u)
    && native[38u] == param(7u) && native[59u] == 1u && native[63u] == param(3u)
    && native[32u] == param(26u) && native[34u] <= native[32u]
    && native[27u] == 4u && native[31u] == 8u
    && range_ok(native[26u], native[34u], 4u, n)
    && range_ok(native[30u], native[34u], 8u, n);
}
fn source_header_ok() -> bool {
  let t = arrayLength(&source_topology); let n = arrayLength(&source_state);
  if (inherited()) {
    return t >= 80u && n >= 64u
      && source_topology[0u] == 0x53504631u && source_topology[1u] == 1u
      && source_topology[2u] == 3u && source_topology[17u] == param(23u)
      && source_topology[44u] == param(6u) && source_topology[49u] == 4u
      && source_topology[33u] == param(22u) && source_topology[37u] <= param(22u)
      && range_ok(source_topology[48u], source_topology[37u], 4u, t)
      && source_state[0u] == MAGIC && source_state[1u] == 1u && source_state[2u] == 3u
      && source_state[16u] == param(23u) && source_state[17u] == source_topology[37u]
      && source_state[18u] == param(22u) && source_state[19u] == 64u
      && source_state[20u] == 8u && source_state[25u] == param(21u)
      && source_state[26u] == param(6u) && source_state[27u] == 0u && source_state[28u] == 1u
      && source_state[32u] == 64u + param(22u)*8u
      && (param(27u)==0u || (source_state[33u]==64u+param(22u)*16u && source_state[34u]==3u
        && source_state[35u]==1u && range_ok(source_state[33u],source_state[17u],3u,n)))
      && range_ok(source_state[32u], source_state[17u], 8u, n);
  }
  return t >= 64u && n >= 64u && source_topology[0u] == 0x53464635u
    && source_topology[1u] == 5u && source_topology[2u] == 3u
    && source_topology[17u] == param(23u) && source_topology[38u] == param(6u)
    && source_topology[32u] == param(25u) && source_topology[34u] <= param(25u)
    && source_topology[27u] == 4u && source_state[31u] == 8u
    && source_state[59u] == 1u && source_state[63u] == param(2u)
    && range_ok(source_topology[26u], source_topology[34u], 4u, t)
    && range_ok(source_state[30u], source_topology[34u], 8u, n);
}
@compute @workgroup_size(1)
fn initialize() {
  atomicStore(&result[0u], MAGIC); atomicStore(&result[1u], 1u);
  atomicStore(&result[2u], 1u);
  for (var w=3u; w<=15u; w++) { atomicStore(&result[w], param(w+5u)); }
  atomicStore(&result[16u], param(24u)); atomicStore(&result[18u], param(1u));
  atomicStore(&result[19u], 64u); atomicStore(&result[20u], 8u);
  atomicStore(&result[23u], param(2u)); atomicStore(&result[24u], param(3u));
  atomicStore(&result[25u], param(4u)); atomicStore(&result[26u], param(5u));
  atomicStore(&result[28u], 1u); atomicStore(&result[29u], param(0u));
  atomicStore(&result[30u], param(6u)); atomicStore(&result[31u], param(7u));
  atomicStore(&result[32u], 64u+param(1u)*8u);
  if(param(27u)==1u){
    atomicStore(&result[33u],64u+param(1u)*16u);atomicStore(&result[34u],3u);atomicStore(&result[35u],1u);
    if(!range_ok(64u+param(1u)*16u,param(1u),3u,arrayLength(&result))){fail(64u);return;}
  }
  if (arrayLength(&topology) < 80u || !source_header_ok() || !native_header_ok()) { fail(1u); return; }
  let n = arrayLength(&topology);
  if (topology[0u] != 0x53504631u || topology[1u] != 1u || topology[2u] != 3u
    || topology[16u] != param(23u) || topology[17u] != param(24u)
    || topology[17u] != topology[16u]+1u || topology[67u] != 2u
    || bitcast<f32>(topology[29u]) != 2.0*bitcast<f32>(topology[28u])
    || topology[44u] != param(5u) || topology[46u] != param(6u) || topology[47u] != param(7u)
    || topology[33u] != param(1u) || topology[37u] > param(1u)
    || topology[35u] != source_count() || topology[36u] != native[34u]
    || topology[49u] != 4u || topology[38u] > topology[34u]
    || !range_ok(topology[48u], topology[37u], 4u, n)
    || !range_ok(topology[50u], topology[35u], 1u, n)
    || !range_ok(topology[51u], topology[35u]+1u, 1u, n)
    || !range_ok(topology[52u], topology[38u], 1u, n)
    || !range_ok(topology[53u], topology[38u], 1u, n)
    || !range_ok(topology[54u], topology[36u], 1u, n)) { fail(2u); return; }
  for (var w=3u; w<=15u; w++) {
    if (topology[w] != param(w+5u) || source_topology[w] != param(w+5u)
      || source_state[w] != param(w+5u) || native[w] != param(w+5u)) { fail(4u); }
  }
  let source_dims = select(19u,23u,inherited());
  let source_shift = select(22u,27u,inherited());
  let source_spacing = select(23u,29u,inherited());
  for (var axis=0u; axis<3u; axis++) {
    if (source_topology[source_dims+axis] != topology[20u+axis]
      || native[19u+axis] != topology[23u+axis]) { fail(2u); }
  }
  if (source_topology[source_shift] != topology[26u] || source_topology[source_spacing] != topology[28u]
    || native[22u] != topology[27u] || native[23u] != topology[29u]) { fail(2u); }
  atomicStore(&result[17u], topology[37u]);
  atomicStore(&result[21u], source_count()); atomicStore(&result[22u], native[34u]);
}
fn source_row(i: u32) -> array<f32, 8> {
  let start = select(source_state[30u], source_state[32u], inherited()) + i*8u;
  var row: array<f32, 8>;
  for (var w=0u; w<7u; w++) { row[w] = bitcast<f32>(source_state[start+w]); }
  if (inherited()) { row[7u] = bitcast<f32>(source_state[start+7u]); }
  else {
    if ((source_state[start+7u] > 0u) != (row[0u] > 0.0)
      || source_state[start+7u] == 0xffffffffu) { fail(8u); }
    if (row[0u] > 0.0) { let v = vec3<f32>(row[1u],row[2u],row[3u]) / row[0u]; row[7u] = 0.5 * row[0u] * dot(v,v); }
  }
  return row;
}
fn native_row(i: u32) -> array<f32, 8> {
  let start = native[30u] + i*8u; var row: array<f32, 8>;
  for (var w=0u; w<7u; w++) { row[w] = bitcast<f32>(native[start+w]); }
  if ((native[start+7u] > 0u) != (row[0u] > 0.0) || native[start+7u] == 0xffffffffu) { fail(8u); }
  if (row[0u] > 0.0) { let v = vec3<f32>(row[1u],row[2u],row[3u]) / row[0u]; row[7u] = 0.5 * row[0u] * dot(v,v); }
  return row;
}
fn valid_row(row: array<f32, 8>) -> bool {
  for (var w=0u; w<8u; w++) { if (!finite(row[w]) || (row[0u] == 0.0 && row[w] != 0.0)) { return false; } }
  if (row[0u] < 0.0 || row[7u] < 0.0) { return false; }
  if (row[0u] > 0.0) {
    let v = vec3<f32>(row[1u],row[2u],row[3u]) / row[0u]; let kinetic = 0.5 * row[0u] * dot(v,v);
    if (!finite(kinetic) || kinetic > row[7u] + max(1e-12, abs(row[7u])*2e-5)) { return false; }
  }
  return true;
}
@compute @workgroup_size(64)
fn restrict_and_combine(@builtin(global_invocation_id) id: vec3<u32>, @builtin(num_workgroups) groups: vec3<u32>) {
  let destination = id.x + id.y*groups.x*64u;
  if (atomicLoad(&result[27u]) != 0u || destination >= atomicLoad(&result[17u])) { return; }
  let key_start = topology[48u]+destination*4u;
  let key = vec4<u32>(topology[key_start],topology[key_start+1u],topology[key_start+2u],topology[key_start+3u]);
  let dims = vec3<u32>(topology[23u],topology[24u],topology[25u]);
  let fine_dims = vec3<i32>(i32(topology[20u]),i32(topology[21u]),i32(topology[22u]));
  if (any(dims == vec3<u32>(0u)) || any(fine_dims <= vec3<i32>(0))) { fail(2u); return; }
  let coarse_coord = vec3<i32>(i32(key.x/(dims.y*dims.z)),i32((key.x/dims.z)%dims.y),i32(key.x%dims.z));
  let center = 2*(coarse_coord-vec3<i32>(i32(topology[27u])))+vec3<i32>(i32(topology[26u]));
  var baseline: array<f32, 8>;
  var first_moment=vec3<f32>(0.0);
  for (var x=-1; x<=1; x++) { for (var y=-1; y<=1; y++) { for (var z=-1; z<=1; z++) {
    let coord = center+vec3<i32>(x,y,z);
    if (any(coord < vec3<i32>(0)) || any(coord >= fine_dims)) { continue; }
    let node = u32((coord.x*fine_dims.y+coord.y)*fine_dims.z+coord.z);
    let source = find_source(vec4<u32>(node,key.yzw));
    if (source == 0xffffffffu) { continue; }
    let begin = topology[topology[51u]+source]; let end = topology[topology[51u]+source+1u];
    if (end <= begin || end > topology[38u] || end-begin > 8u
      || end-begin != topology[topology[50u]+source]) { fail(16u); return; }
    var weight = 0.0; var weight_sum = 0.0;
    for (var e=begin; e<end; e++) {
      let parent = topology[topology[52u]+e]; let w = bitcast<f32>(topology[topology[53u]+e]);
      if (parent >= topology[37u] || !finite(w) || w <= 0.0 || w > 1.0) { fail(16u); return; }
      weight_sum += w;
      if (parent == destination) { weight += w; }
    }
    if (abs(weight_sum-1.0) > 0.000004) { fail(16u); return; }
    if (weight > 0.0) {
      let row = source_row(source); if (!valid_row(row)) { fail(8u); return; }
      for (var w=0u; w<8u; w++) { baseline[w] += weight*row[w]; }
      if(param(27u)==1u){
        var source_moment=row[0]*(vec3<f32>(coord)-vec3<f32>(f32(topology[26u])))*bitcast<f32>(topology[28u]);
        if(inherited()){
          let at=source_state[33u]+source*3u;
          source_moment=vec3<f32>(bitcast<f32>(source_state[at]),bitcast<f32>(source_state[at+1u]),bitcast<f32>(source_state[at+2u]));
        }
        if(!finite(source_moment.x)||!finite(source_moment.y)||!finite(source_moment.z)
          ||(row[0]==0.0&&any(source_moment!=vec3<f32>(0.0)))){fail(64u);return;}
        first_moment+=weight*source_moment;
      }
    }
  } } }
  var combined = baseline;
  let coarse = find_native(key);
  if (coarse != 0xffffffffu) {
    if (topology[topology[54u]+coarse] != destination) { fail(32u); return; }
    let row = native_row(coarse); if (!valid_row(row)) { fail(8u); return; }
    for (var w=0u; w<8u; w++) { combined[w] += row[w]; }
    if(param(27u)==1u){first_moment+=row[0]*(vec3<f32>(coarse_coord)-vec3<f32>(f32(topology[27u])))*bitcast<f32>(topology[29u]);}
  }
  if (!valid_row(baseline) || !valid_row(combined)) { fail(8u); return; }
  for (var w=0u; w<8u; w++) {
    atomicStore(&result[64u+destination*8u+w],bitcast<u32>(baseline[w]));
    atomicStore(&result[64u+param(1u)*8u+destination*8u+w],bitcast<u32>(combined[w]));
  }
  if(param(27u)==1u){
    for(var axis=0u;axis<3u;axis++){
      if(!finite(first_moment[axis])){fail(64u);return;}
      atomicStore(&result[64u+param(1u)*16u+destination*3u+axis],bitcast<u32>(first_moment[axis]));
    }
  }
}
@compute @workgroup_size(1)
fn seal() {
  if (atomicLoad(&result[27u]) != 0u) { atomicStore(&result[2u],5u); return; }
  atomicStore(&result[2u],3u);
  for (var w=60u; w<=62u; w++) { atomicStore(&result[w],topology[w]); }
}
`,cn=`peercompute.ulg.schroeder-spatial-mechanics-correction.v1`,ln=1397572401;function un(e){if(!Number.isSafeInteger(e)||e<1||e>4294967231/8)throw RangeError(`Mechanics correction requires a bounded positive capacity`);return Object.freeze({capacity:e,rowWords:8,stateOffsetWords:64,byteLength:(64+e*8)*4})}function dn(e){let t=(e,t,n,r)=>{let i=Math.fround(e);if(typeof e!=`number`||!Number.isFinite(i)||i<n||i>r)throw RangeError(`Chain force ${t} is outside its finite physical range`);return i},n=(e,n,r)=>{if(!Array.isArray(e)||e.length!==3)throw TypeError(`Chain force ${n} requires three explicit values`);return Object.freeze(e.map(e=>t(e,n,r,1/0)))};if(!e||typeof e.wallsEnabled!=`boolean`||typeof e.contactEnabled!=`boolean`)throw TypeError(`Chain force laws require explicit wall and contact switches`);return Object.freeze({dt:t(e.dt,`dt`,1e-12,1/0),gravityMPerS2:n(e.gravityMPerS2,`gravity`,-1/0),boxDimsM:n(e.boxDimsM,`box dimensions`,1e-12),wallsEnabled:e.wallsEnabled,contactEnabled:e.contactEnabled,cflFactor:t(e.cflFactor,`CFL factor`,1e-12,1),wallBarrierElasticStiffnessNPerM:t(e.wallBarrierElasticStiffnessNPerM,`wall stiffness`,0,1/0),wallBarrierContactScale:t(e.wallBarrierContactScale,`wall contact scale`,0,1),wallBarrierMinGapM:t(e.wallBarrierMinGapM,`wall minimum gap`,1e-12,1/0)})}var fn=`
fn mechanics_within_speed(momentum:vec3<f32>,mass:f32,vmax:f32)->bool {
  if(!(mass>=0.0) || !(vmax>0.0)) {return false;}
  if(mass==0.0) {return all(momentum==vec3<f32>(0.0));}
  let relative=(momentum/mass)/vmax;
  if(!all(abs(relative)<=vec3<f32>(1.0))) {return false;}
  return dot(relative,relative)<=1.0;
}
`,pn=`
${fn}
struct Params { words: array<vec4<u32>,12> };
alias Row = array<f32,8>;
const MAGIC: u32 = ${ln}u;
fn p(i:u32)->u32 { return params.words[i/4u][i%4u]; }
fn f(i:u32)->f32 { return bitcast<f32>(p(i)); }
fn finite(v:f32)->bool { return (bitcast<u32>(v)&0x7f800000u)!=0x7f800000u; }
fn momentum(row:Row)->vec3<f32> { return vec3<f32>(row[1],row[2],row[3]); }
fn kinetic(row:Row)->f32 {
  // Divide before squaring so small nodal masses (e.g. air stencil tails or
  // sub-microscopic parcels) do not underflow |p|^2 to zero in f32.
  if (row[0]>0.0) { let v=momentum(row)/row[0]; return 0.5*row[0]*dot(v,v); } return 0.0;
}
fn valid(row:Row)->bool {
  for(var w=0u;w<8u;w++) { if(!finite(row[w]) || (row[0]==0.0 && row[w]!=0.0)) { return false; } }
  return row[0]>=0.0 && row[7]>=0.0 && finite(kinetic(row))
    && kinetic(row)<=row[7]+max(1e-12,abs(row[7])*3e-5);
}
fn linear(id:vec3<u32>,groups:vec3<u32>)->u32 { return id.x+id.y*groups.x*64u; }
`;function mn(e,t){return`
fn ${t}(level:u32,count:u32,capacity:u32,dictionary:u32,kind:u32,mutation:u32) {
  atomicStore(&${e}[0],MAGIC); atomicStore(&${e}[1],1u); atomicStore(&${e}[2],1u);
  for(var w=3u;w<=15u;w++) { atomicStore(&${e}[w],p(w+17u)); }
  atomicStore(&${e}[16],level); atomicStore(&${e}[17],count); atomicStore(&${e}[18],capacity);
  atomicStore(&${e}[19],64u); atomicStore(&${e}[20],8u); atomicStore(&${e}[21],p(1u));
  atomicStore(&${e}[22],dictionary); atomicStore(&${e}[23],p(0u));
  atomicStore(&${e}[24],kind); atomicStore(&${e}[25],mutation); atomicStore(&${e}[28],1u);
}
`}var hn=`
@group(0) @binding(0) var<storage,read> topology:array<u32>;
@group(0) @binding(1) var<storage,read> original:array<u32>;
@group(0) @binding(2) var<storage,read_write> updated:array<atomic<u32>>;
@group(0) @binding(3) var<uniform> params:Params;
${pn}
${mn(`updated`,`initialize_header`)}
fn fail(mask:u32) { atomicOr(&updated[27],mask); }
fn load_original(i:u32)->Row {
  var row:Row; for(var w=0u;w<8u;w++) { row[w]=bitcast<f32>(original[original[32]+i*8u+w]); } return row;
}
fn load_updated(i:u32)->Row {
  var row:Row; for(var w=0u;w<8u;w++) { row[w]=bitcast<f32>(atomicLoad(&updated[64u+i*8u+w])); } return row;
}
fn store_row(i:u32,row:Row) { for(var w=0u;w<8u;w++) { atomicStore(&updated[64u+i*8u+w],bitcast<u32>(row[w])); } }
@compute @workgroup_size(1) fn initialize_force() {
  initialize_header(topology[17],original[17],p(2u),p(3u),0u,0u);
  if(original[0]!=0x53434d31u || original[1]!=1u || original[2]!=3u || original[25]!=p(1u)
    || original[26]!=p(3u) || original[18]!=p(2u) || original[17]>p(2u) || original[20]!=8u
    || original[32]!=64u+p(2u)*8u || original[27]!=0u || original[28]!=1u
    || topology[0]!=0x53504631u || topology[2]!=3u || topology[44]!=p(3u) || topology[37]!=original[17]) { fail(1u); }
  for(var w=3u;w<=15u;w++) { if(original[w]!=p(w+17u) || topology[w]!=p(w+17u)) { fail(2u); } }
}
fn wall_component(value:f32,mass:f32,gap:f32)->f32 {
  let effective_gap=max(max(gap,0.0),f(16u));
  let stiffness=mass/(effective_gap*effective_gap)+f(14u);
  let ratio=stiffness*f(4u)*f(4u)/mass;
  let alpha=clamp(ratio/(1.0+ratio)*f(15u),0.0,1.0);
  return value+max(0.0,-value)*alpha;
}
@compute @workgroup_size(64) fn force_rows(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>) {
  let i=linear(id,groups); if(atomicLoad(&updated[27])!=0u || i>=original[17]) { return; }
  var row=load_original(i); if(!valid(row)) { fail(4u); return; }
  if(row[0]>0.0) {
    let dv=vec3<f32>(f(5u),f(6u),f(7u))*f(4u);
    row[7]+=dot(momentum(row),dv)+0.5*row[0]*dot(dv,dv);
    var velocity=momentum(row)/row[0]+dv;
    if(p(11u)==1u) {
      let key=topology[topology[48]+i*4u]; let ny=topology[24]; let nz=topology[25];
      let spacing=bitcast<f32>(topology[29]); let shift=f32(topology[27]);
      let node=(vec3<f32>(f32(key/(ny*nz)),f32((key/nz)%ny),f32(key%nz))-vec3<f32>(shift))*spacing;
      let dims=vec3<f32>(f(8u),f(9u),f(10u)); let epsilon=max(1e-7,spacing*1e-6);
      for(var axis=0u;axis<3u;axis++) {
        if(node[axis]<=spacing+epsilon) { velocity[axis]=wall_component(velocity[axis],row[0],node[axis]-spacing+epsilon); }
        if(node[axis]>=dims[axis]-spacing-epsilon) { velocity[axis]=-wall_component(-velocity[axis],row[0],dims[axis]-spacing-node[axis]+epsilon); }
      }
    }
    for(var axis=0u;axis<3u;axis++) { row[axis+1u]=row[0]*velocity[axis]; }
  }
  if(!valid(row)) { fail(4u); return; } store_row(i,row);
}
@compute @workgroup_size(64) fn contact_rows(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>) {
  let first=linear(id,groups);
  if(p(12u)==0u || atomicLoad(&updated[27])!=0u || first>=original[17]) { return; }
  let keyOffset=topology[48]; let node=topology[keyOffset+first*4u];
  if(first>0u && topology[keyOffset+(first-1u)*4u]==node) { return; }
  var end=first+1u; while(end<original[17] && topology[keyOffset+end*4u]==node) { end++; }
  for(var left=first;left<end;left++) { for(var right=left+1u;right<end;right++) {
    var a=load_updated(left); var b=load_updated(right); if(a[0]<=0.0 || b[0]<=0.0) { continue; }
    let raw=vec3<f32>(a[4],a[5],a[6])/a[0]-vec3<f32>(b[4],b[5],b[6])/b[0];
    let length2=dot(raw,raw); if(length2<=1e-12) { continue; }
    let normal=raw/sqrt(length2); let closing=dot(momentum(b)/b[0]-momentum(a)/a[0],normal);
    if(closing>=0.0) { continue; }
    let invA=1.0/a[0]; let invB=1.0/b[0]; let impulse=-closing/(invA+invB);
    let oldA=kinetic(a); let oldB=kinetic(b);
    for(var axis=0u;axis<3u;axis++) { a[axis+1u]-=impulse*normal[axis]; b[axis+1u]+=impulse*normal[axis]; }
    let deltaA=kinetic(a)-oldA; let deltaB=kinetic(b)-oldB; let heat=max(0.0,-deltaA-deltaB);
    // Work at the common final normal velocity transfers energy between
    // sides. Dissipation on each side is J²/(2m), hence inverse-mass shares.
    a[7]+=deltaA+heat*invA/(invA+invB); b[7]+=deltaB+heat*invB/(invA+invB);
    if(!valid(a) || !valid(b)) { fail(4u); return; }
    store_row(left,a); store_row(right,b);
  } }
}
@compute @workgroup_size(64) fn validate_force_rows(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>) {
  let i=linear(id,groups); if(atomicLoad(&updated[27])!=0u || i>=original[17]) { return; }
  let row=load_updated(i); let vmax=f(13u)*bitcast<f32>(topology[29])/f(4u);
  if(!valid(row)) {atomicOr(&updated[29],1u);fail(8u);}
  if(!mechanics_within_speed(momentum(row),row[0],vmax)) {
    atomicOr(&updated[29],2u);fail(8u);
    if(atomicAdd(&updated[30],1u)==0u) {
      for(var w=0u;w<4u;w++) {atomicStore(&updated[40u+w],bitcast<u32>(row[w]));}
      atomicStore(&updated[44],bitcast<u32>(vmax));
      let relative=(momentum(row)/row[0])/vmax;
      atomicStore(&updated[45],bitcast<u32>(dot(relative,relative)));
      atomicStore(&updated[46],bitcast<u32>(kinetic(row)));
      atomicStore(&updated[47],bitcast<u32>(row[7]));
    }
  }
}
@compute @workgroup_size(1) fn seal_force() {
  if(atomicLoad(&updated[27])!=0u) { atomicStore(&updated[2],5u); return; }
  atomicStore(&updated[2],3u); for(var w=60u;w<=62u;w++) { atomicStore(&updated[w],topology[w]); }
}
`,gn=`
@group(0) @binding(0) var<storage,read> topology:array<u32>;
@group(0) @binding(1) var<storage,read> original:array<u32>;
@group(0) @binding(2) var<storage,read> updated:array<u32>;
@group(0) @binding(3) var<storage,read> fine:array<u32>;
@group(0) @binding(4) var<storage,read_write> fine_out:array<atomic<u32>>;
@group(0) @binding(5) var<storage,read> native:array<u32>;
@group(0) @binding(6) var<storage,read_write> native_out:array<atomic<u32>>;
@group(0) @binding(7) var<uniform> params:Params;
${pn}
${mn(`fine_out`,`fine_header`)}
${mn(`native_out`,`native_header`)}
fn fail(mask:u32) { atomicOr(&fine_out[27],mask); atomicOr(&native_out[27],mask); }
// Compact numerical refusal reasons accompany the existing fail-closed bit.
fn numeric_fail(reason:u32) {
  atomicOr(&fine_out[29],reason);atomicOr(&native_out[29],reason);fail(8u);
}
fn fine_count()->u32 { return select(fine[34],fine[17],p(4u)==1u); }
@compute @workgroup_size(1) fn initialize_prolong() {
  fine_header(p(11u),fine_count(),p(5u),p(9u),1u,p(7u));
  native_header(p(12u),native[34],p(6u),p(10u),2u,p(8u));
  if(original[0]!=0x53434d31u || original[2]!=3u || original[25]!=p(1u) || original[26]!=p(3u)
    || original[17]>p(2u) || original[18]!=p(2u) || original[32]!=64u+p(2u)*8u
    || updated[0]!=MAGIC || updated[1]!=1u || updated[2]!=3u || updated[16]!=p(12u)
    || updated[17]!=original[17] || updated[18]!=p(2u) || updated[19]!=64u || updated[20]!=8u
    || updated[21]!=p(1u) || updated[22]!=p(3u) || updated[23]!=p(0u) || updated[27]!=0u
    || topology[0]!=0x53504631u || topology[2]!=3u || topology[44]!=p(3u)
    || topology[37]!=original[17] || topology[35]!=fine_count() || topology[36]!=native[34]
    || topology[16]!=p(11u) || topology[17]!=p(12u) || fine_count()>p(5u) || native[34]>p(6u)) { fail(1u); }
  if(native[0]!=0x53464635u || native[2]!=3u || native[59]!=1u || native[63]!=p(8u)
    || native[38]!=p(10u) || native[17]!=p(12u) || native[31]!=8u || native[32]!=p(6u)) { fail(2u); }
  if(p(4u)==1u) {
    if(fine[0]!=0x53434d31u || fine[2]!=3u || fine[25]!=p(1u) || fine[26]!=p(9u)
      || fine[16]!=p(11u) || fine[18]!=p(5u) || fine[32]!=64u+p(5u)*8u) { fail(2u); }
  } else {
    if(fine[0]!=0x53464635u || fine[2]!=3u || fine[59]!=1u || fine[63]!=p(7u)
      || fine[38]!=p(9u) || fine[17]!=p(11u) || fine[31]!=8u || fine[32]!=p(5u)) { fail(2u); }
  }
  for(var w=3u;w<=15u;w++) {
    if(original[w]!=p(w+17u) || updated[w]!=p(w+17u) || topology[w]!=p(w+17u)
      || fine[w]!=p(w+17u) || native[w]!=p(w+17u)) { fail(2u); }
  }
}
fn correction(row:Row,parent:u32,weight:f32)->vec4<f32> {
  if(parent>=original[17] || !finite(weight) || weight<=0.0 || weight>1.0) { fail(4u); return vec4<f32>(0.0); }
  let a=original[32]+parent*8u; let b=64u+parent*8u; let mass=bitcast<f32>(original[a]);
  if(mass<=0.0) { if(row[0]>0.0) { fail(4u); } return vec4<f32>(0.0); }
  let oldP=vec3<f32>(bitcast<f32>(original[a+1u]),bitcast<f32>(original[a+2u]),bitcast<f32>(original[a+3u]));
  let newP=vec3<f32>(bitcast<f32>(updated[b+1u]),bitcast<f32>(updated[b+2u]),bitcast<f32>(updated[b+3u]));
  let dv=(newP-oldP)/mass;
  let deltaK=dot(oldP,dv)+0.5*mass*dot(dv,dv);
  let deltaBudget=bitcast<f32>(updated[b+7u])-bitcast<f32>(original[a+7u]);
  let heat=deltaBudget-deltaK;
  if(!finite(heat) || heat < -max(1e-12,abs(deltaBudget)*3e-5+abs(bitcast<f32>(original[a+7u]))*3e-5)
    || updated[b]!=original[a]) { numeric_fail(1u); }
  // The fail-closed bound above rejects genuine negative heat; any remaining
  // negative residual is bounded f32 cancellation from subtracting coarser
  // composite budgets. Clamp it to zero before scaling by row[0]/mass so
  // coarse-cell f32 roundoff cannot amplify past a calm child's own kinetic
  // budget during N>=3 level prolongation.
  let energy=dot(momentum(row),dv)+0.5*row[0]*dot(dv,dv)+(row[0]/mass)*max(0.0,heat);
  return weight*vec4<f32>(row[0]*dv,energy);
}
fn store_fine(i:u32,row:Row) { for(var w=0u;w<8u;w++) { atomicStore(&fine_out[64u+i*8u+w],bitcast<u32>(row[w])); } }
fn store_native(i:u32,row:Row) { for(var w=0u;w<8u;w++) { atomicStore(&native_out[64u+i*8u+w],bitcast<u32>(row[w])); } }
fn within_cfl(row:Row,spacing:f32)->bool {
  let vmax=f(15u)*spacing/f(14u);
  return mechanics_within_speed(momentum(row),row[0],vmax);
}
fn record_cfl(row:Row,spacing:f32) {
  if(atomicAdd(&fine_out[30],1u)!=0u) {return;}
  let vmax=f(15u)*spacing/f(14u);
  for(var w=0u;w<4u;w++) {atomicStore(&fine_out[40u+w],bitcast<u32>(row[w]));}
  atomicStore(&fine_out[44],bitcast<u32>(vmax));
  let relative=(momentum(row)/row[0])/vmax;
  atomicStore(&fine_out[45],bitcast<u32>(dot(relative,relative)));
  atomicStore(&fine_out[46],bitcast<u32>(kinetic(row)));
  atomicStore(&fine_out[47],bitcast<u32>(row[7]));
}
@compute @workgroup_size(64) fn prolong_fine(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>) {
  let i=linear(id,groups); if(atomicLoad(&fine_out[27])!=0u || i>=fine_count()) { return; }
  let source=select(fine[30],fine[32],p(4u)==1u)+i*8u;
  var row:Row; for(var w=0u;w<7u;w++) { row[w]=bitcast<f32>(fine[source+w]); }
  if(p(4u)==1u) { row[7]=bitcast<f32>(fine[source+7u]); } else { row[7]=kinetic(row); }
  if(!valid(row)) { numeric_fail(2u); return; }
  let begin=topology[topology[51]+i]; let end=topology[topology[51]+i+1u];
  if(end<=begin || end>topology[38] || end-begin>8u || end-begin!=topology[topology[50]+i]) { fail(4u); return; }
  var delta=vec4<f32>(0.0); var weights=0.0;
  for(var e=begin;e<end;e++) {
    let weight=bitcast<f32>(topology[topology[53]+e]);
    delta+=correction(row,topology[topology[52]+e],weight); weights+=weight;
  }
  if(abs(weights-1.0)>0.000004) { fail(4u); return; }
  let before7=row[7];
  for(var axis=0u;axis<3u;axis++) { row[axis+1u]+=delta[axis]; } row[7]+=delta.w;
  let cancel_tol=max(1e-12,(abs(before7)+abs(delta.w))*3e-5);
  if(row[7]<0.0 && row[7]>=-cancel_tol && kinetic(row)<=row[7]+cancel_tol) { row[7]=0.0; }
  if(!valid(row)) { numeric_fail(4u); return; }
  if(!within_cfl(row,bitcast<f32>(topology[28]))) { record_cfl(row,bitcast<f32>(topology[28]));numeric_fail(8u); return; } store_fine(i,row);
}
@compute @workgroup_size(64) fn prolong_native(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>) {
  let i=linear(id,groups); if(atomicLoad(&native_out[27])!=0u || i>=native[34]) { return; }
  let source=native[30]+i*8u; var row:Row;
  for(var w=0u;w<7u;w++) { row[w]=bitcast<f32>(native[source+w]); } row[7]=kinetic(row);
  if(!valid(row)) { numeric_fail(16u); return; }
  let delta=correction(row,topology[topology[54]+i],1.0);
  let before7=row[7];
  for(var axis=0u;axis<3u;axis++) { row[axis+1u]+=delta[axis]; } row[7]+=delta.w;
  let cancel_tol=max(1e-12,(abs(before7)+abs(delta.w))*3e-5);
  if(row[7]<0.0 && row[7]>=-cancel_tol && kinetic(row)<=row[7]+cancel_tol) { row[7]=0.0; }
  if(!valid(row)) { numeric_fail(32u); return; }
  if(!within_cfl(row,bitcast<f32>(topology[29]))) { numeric_fail(64u); return; } store_native(i,row);
}
@compute @workgroup_size(1) fn seal_prolong() {
  if(atomicLoad(&fine_out[27])!=0u || atomicLoad(&native_out[27])!=0u) {
    atomicStore(&fine_out[2],5u); atomicStore(&native_out[2],5u); return;
  }
  atomicStore(&fine_out[2],3u); atomicStore(&native_out[2],3u);
  for(var axis=0u;axis<3u;axis++) {
    atomicStore(&fine_out[60u+axis],topology[64u+axis]);
    atomicStore(&native_out[60u+axis],topology[68u+axis]);
  }
}
`,_n=`
@group(0) @binding(0) var<storage,read> level0:array<u32>;
@group(0) @binding(1) var<storage,read> current_level:array<u32>;
@group(0) @binding(2) var<storage,read_write> control:array<u32>;
@group(0) @binding(3) var<uniform> admission_params:vec4<u32>;
const CORRECTION_MAGIC: u32 = ${ln}u;
const CHAIN_CONTROL_MAGIC: u32 = 0x53435331u;

@compute @workgroup_size(1) fn init_chain_admission() {
  var err = 0u;
  if (level0[0] != CORRECTION_MAGIC || level0[1] != 1u || level0[2] != 3u || level0[27] != 0u) {
    err |= 1u;
  }
  control[0] = CHAIN_CONTROL_MAGIC;
  control[1] = 1u;
  control[2] = 1u;
  for (var w = 3u; w <= 15u; w++) { control[w] = level0[w]; }
  control[16] = admission_params.y;
  control[17] = level0[23];
  control[18] = err;
  control[22] = 1u;
}

@compute @workgroup_size(1) fn accumulate_chain_admission() {
  let level_index = admission_params.x;
  let level_count = admission_params.y;
  var err = control[18];
  if (control[0] != CHAIN_CONTROL_MAGIC || control[1] != 1u || control[2] != 1u
    || control[16] != level_count || control[22] != level_index
    || level_index == 0u || level_index >= level_count) {
    err |= 4u;
  }
  if (current_level[0] != CORRECTION_MAGIC || current_level[1] != 1u
    || current_level[2] != 3u || current_level[27] != 0u
    || current_level[16] != level0[16] + level_index
    || current_level[23] != level0[23]) {
    err |= 1u;
  }
  for (var w = 3u; w <= 15u; w++) {
    if (current_level[w] != level0[w]) { err |= 2u; }
  }
  control[18] = err;
  control[22] = control[22] + 1u;
}

@compute @workgroup_size(1) fn seal_chain_admission() {
  let level_count = admission_params.y;
  var err = control[18];
  if (control[0] != CHAIN_CONTROL_MAGIC || control[1] != 1u || control[2] != 1u
    || control[16] != level_count || control[22] != level_count) {
    err |= 4u;
  }
  control[18] = err;
  control[2] = select(3u, 5u, err != 0u);
}
`,vn=Object.freeze({mechanicsMaterialTable:null,mechanicsMaterialPhaseUpload:null,ambientPressurePa:0,phaseVolumeInterfaceTransportRequired:!1,phaseVolumePressureScale:1,phaseVolumeDragScale:1,phaseVolumeMaxImpulseFraction:.5,gasPressureMechanicsScale:1,gasPressureMechanicsAuthoritySource:null,gasPressureMechanicsChartId:0});function yn(e={}){if(!e||typeof e!=`object`||Array.isArray(e)||Reflect.ownKeys(e).some(e=>!Object.hasOwn(vn,e)))throw TypeError(`Chain local laws accept only explicitly composed native law inputs`);let t={...vn,...e};for(let e of[`ambientPressurePa`,`gasPressureMechanicsScale`,`phaseVolumePressureScale`,`phaseVolumeDragScale`,`phaseVolumeMaxImpulseFraction`])if(typeof t[e]!=`number`||!Number.isFinite(t[e])||t[e]<0)throw TypeError(`Chain local law ${e} must be finite and nonnegative`);if(typeof t.phaseVolumeInterfaceTransportRequired!=`boolean`)throw TypeError(`Chain native transport requires an explicit boolean`);if(!Number.isSafeInteger(t.gasPressureMechanicsChartId)||t.gasPressureMechanicsChartId<0)throw TypeError(`Chain local laws require an exact chart identifier`);return Object.freeze(t)}function bn(e,t){return e!=null&&Object.keys(vn).every(n=>Object.is(e[n],t[n]))}var xn=new WeakMap,Sn=new WeakMap,Cn=16;function wn(e,t){let n=P(e),r=Sn.get(n);if(r){let e=r.get(t);if(e&&e.length>0){let n=e.pop();return r.delete(t),r.set(t,e),n}}return ae(e,{fineFieldCapacity:t,arenaCount:1})}function Tn(e,t,n,{destroy:r=!1}={}){if(!n)return!0;if(r)return n.destroy();let i=P(e),a=Sn.get(i);a||(a=new Map,Sn.set(i,a));let o=a.get(t);o?(a.delete(t),a.set(t,o)):(o=[],a.set(t,o));let s=typeof globalThis.GPUDevice==`function`&&i instanceof globalThis.GPUDevice?8:4;if(o.includes(n))return!0;if(o.length<s)o.push(n);else if(n.destroy()===!1)return!1;for(;a.size>Cn;){let e=a.keys().next().value,t=a.get(e);if(a.delete(e),t)for(let e of t)try{e.destroy()}catch{}}return!0}function En(e,t,n,r){let i=xn.get(e);if(!i||i.device!==t||i.transaction!==n||i.retired||r.length!==i.enabled.length||r.some((e,t)=>e!==i.enabled[t]))throw TypeError(`Native transport requires its original pre-P2G topology family`);for(let t of e.authorities)t?.validate();return e}async function Dn(e,{device:t,submitted:n=!1,poolRuntimes:r=!1,fence:i}={}){let a=null;for(let o of e){if(o.retired)continue;let e=!0;try{o.proposal&&!o.proposal.released&&(n?await o.runtime.releaseExecutionAfter(o.proposal,i):o.runtime.releaseExecution(o.proposal,{discardedEncoder:!0}))}catch(t){e=!1,o.poisoned=!0,a??=t}if(e){if(o.proposal&&!o.proposal.released){o.poisoned=!0,a??=Error(`Local transport proposal remained live after release`);continue}try{Tn(t,o.fineFieldCapacity,o.runtime,{destroy:!!o.poisoned||!n||r!==!0})===!1?(o.poisoned=!0,a??=Error(`Local transport runtime refused destruction while arena remained live`)):o.retired=!0}catch(e){o.poisoned=!0,a??=e}}}if(a)throw a;return!0}async function On(e,t,n,{poolRuntimes:r=!1}={}){let i=ge(t,{device:e});if(!Array.isArray(n)||n.length!==i.mechanicsLevelViews.length)throw TypeError(`Native transport requires one explicit declaration per mechanics level`);let a=[],o={device:e,transaction:t,enabled:[...n],retired:!1},s=!1,c=e.createCommandEncoder(),l=async t=>{if(!t?.then)throw TypeError(`Native topology retirement requires its consumer fence`);return await t,o.retired=!0,Dn(a,{device:e,submitted:s,poolRuntimes:r,fence:t})};try{for(let[o,s]of i.mechanicsLevelViews.entries()){if(!n[o])continue;let i=he(t,{selectedLevel:s.selectedLevel,mechanicsFieldView:s.mechanicsFieldView}),l=r===!0?wn(e,i.fieldCapacity):ae(e,{fineFieldCapacity:i.fieldCapacity,arenaCount:1}),u={index:o,runtime:l,base:i,fineFieldCapacity:i.fieldCapacity,proposal:null};a.push(u);try{u.proposal=l.encode(c,{fineReceipt:i.phaseVolumeReceipt,submittedNativeReceipt:i.phaseVolumeReceipt})}catch(e){throw u.proposal=e.phaseVolumeInterfaceProposalExecution??null,e}}let u=c.finish();s=!0;try{e.queue.submit([u])}finally{for(let e of a)if(e.runtime.markExecutionSubmitted(e.proposal)!==!0)throw Error(`Native topology producer did not acknowledge submission`)}let d=n.map(()=>null);for(let{index:n,runtime:r,base:i,proposal:o}of a){let a=[o.controlBuffer,o.localHeadBuffer,o.refluxRouteBuffer,o.paramsBuffer],s=Object.entries(o),c=Object.entries(o.layout);d[n]=Object.freeze({...i,levelIndex:0,levelRole:`native-local`,twoLevel:!1,fineLevel:i.selectedLevel,coarseLevel:-2147483648,phaseVolumeInterfaceProposal:o,phaseVolumeInterfaceProposalControlBuffer:a[0],phaseVolumeInterfaceLocalHeadBuffer:a[1],phaseVolumeInterfaceLocalHeadOffsetWords:o.layout.fineLocalHeadOffsetWords,validate(){if(ge(t,{device:e}),he(t,{selectedLevel:i.selectedLevel,mechanicsFieldView:i.mechanicsFieldView}).phaseVolumeReceipt!==i.phaseVolumeReceipt||s.some(([e,t])=>o[e]!==t)||c.some(([e,t])=>o.layout[e]!==t)||!r.ownsExecution(o)||!r.isExecutionSubmitted(o)||o.ownerRuntime!==r||o.released||o.releaseScheduled||o.fineReceipt!==i.phaseVolumeReceipt||o.coarseReceipt!=null||o.parentFieldView!=null||o.twoLevel!==!1||[o.controlBuffer,o.localHeadBuffer,o.refluxRouteBuffer,o.paramsBuffer].some((e,t)=>e!==a[t]||e.destroyed))throw TypeError(`Native transport topology lost original source or lifetime authority`);return!0}})}let f=Object.freeze({authorities:Object.freeze(d),retire:l,finish(){if(o.retired)throw TypeError(`Native topology family already finished`);for(let e of a)if(!e.runtime.canReleaseExecutionQueueOrdered(e.proposal))throw Error(`Native topology producer is still held by another owner`);for(let e of a)e.runtime.releaseExecutionQueueOrdered(e.proposal);o.retired=!0}});return xn.set(f,o),f}catch(t){try{await l(e.queue.onSubmittedWorkDone())}catch(e){t.nativeTransportCleanupError=e}throw t}}var kn=`
struct Params { words:array<vec4<u32>,16> };
@group(0) @binding(0) var<storage,read> topology:array<u32>;
@group(0) @binding(1) var<storage,read> fine_keys:array<u32>;
@group(0) @binding(2) var<storage,read> fine_moments:array<u32>;
@group(0) @binding(3) var<storage,read> coarse_moments:array<u32>;
@group(0) @binding(4) var<storage,read> moment_proof:array<u32>;
@group(0) @binding(5) var<storage,read> materials:array<vec4<f32>>;
@group(0) @binding(6) var<storage,read_write> fine:array<atomic<u32>>;
@group(0) @binding(7) var<storage,read_write> coarse:array<atomic<u32>>;
@group(0) @binding(8) var<uniform> params:Params;
@group(0) @binding(9) var<storage,read_write> impulse_ledger:array<atomic<u32>>;
@group(0) @binding(10) var<storage,read> fine_geometry:array<u32>;
${p}
${fn}
fn p(i:u32)->u32{return params.words[i/4u][i%4u];}
fn f(i:u32)->f32{return bitcast<f32>(p(i));}
fn finite(v:f32)->bool{return schroeder_phase_volume_finite_f32(v);}
fn fail(mask:u32){atomicOr(&fine[27],mask);atomicOr(&coarse[27],mask);}
fn atomic_add_f32_ledger(at:u32,delta:f32){
  if(delta==0.0){return;}
  if(!finite(delta)){fail(1024u);return;}
  var old=atomicLoad(&impulse_ledger[at]);
  loop{
    let next=bitcast<f32>(old)+delta;
    if(!finite(next)){fail(1024u);return;}
    let res=atomicCompareExchangeWeak(&impulse_ledger[at],old,bitcast<u32>(next));
    if(res.exchanged){return;}
    old=res.old_value;
  }
}
fn book_impulse(offset:u32,i:u32,j:vec3<f32>){
  for(var a=0u;a<3u;a++){
    let at=offset+i*3u+a;
    atomicStore(&impulse_ledger[at],bitcast<u32>(bitcast<f32>(atomicLoad(&impulse_ledger[at]))+j[a]));
  }
}
fn key(i:u32)->vec4<u32>{
  var at=i*12u;if(p(0)>0u){at=fine_keys[48]+i*4u;}
  return vec4<u32>(fine_keys[at],fine_keys[at+1u],fine_keys[at+2u],fine_keys[at+3u]);
}
// The return map distributes an inherited impulse by contributor mass. Its
// application point is therefore the restricted mass centroid, not the parent
// grid node. Interpolating the opposite impulse at this same point preserves
// torque after every adjacent return transfer, including empty middle levels.
fn fine_position(i:u32)->vec3<f32>{
  let dense=key(i).x;
  let coord=vec3<f32>(f32(dense/(topology[21]*topology[22])),f32((dense/topology[22])%topology[21]),f32(dense%topology[22]));
  let spacing=bitcast<f32>(topology[28]);let node=(coord-vec3<f32>(f32(topology[26])))*spacing;
  if(p(0)==0u){return node;}
  let mass=bitcast<f32>(fine_geometry[fine_geometry[32]+i*8u]);if(mass==0.0){return node;}
  let at=fine_geometry[33]+i*3u;
  let center=vec3<f32>(bitcast<f32>(fine_geometry[at]),bitcast<f32>(fine_geometry[at+1u]),bitcast<f32>(fine_geometry[at+2u]))/mass;
  // Positive dyadic restriction keeps the centroid within one grid spacing
  // of its key. This also proves disjoint support within each 6^3 color.
  if(!schroeder_phase_volume_finite_vec3(center)||any(abs(center-node)>vec3<f32>(spacing*1.00003))){fail(512u);}
  return center;
}
fn coarse_key(i:u32)->vec4<u32>{
  let at=i*12u;return vec4<u32>(coarse_moments[at],coarse_moments[at+1u],coarse_moments[at+2u],coarse_moments[at+3u]);
}
fn less(a:vec4<u32>,b:vec4<u32>)->bool{
  for(var w=0u;w<4u;w++){if(a[w]!=b[w]){return a[w]<b[w];}}return false;
}
fn coarse_lower(k:vec4<u32>)->u32{
  var lo=0u;var hi=atomicLoad(&coarse[17]);
  while(lo<hi){let mid=lo+(hi-lo)/2u;if(less(coarse_key(mid),k)){lo=mid+1u;}else{hi=mid;}}return lo;
}
fn moment(i:u32)->vec4<f32>{
  var at=i*12u+4u;if(p(0)>0u){at=64u+i*4u;}
  return vec4<f32>(bitcast<f32>(fine_moments[at]),bitcast<f32>(fine_moments[at+1u]),bitcast<f32>(fine_moments[at+2u]),bitcast<f32>(fine_moments[at+3u]));
}
fn coarse_moment(i:u32)->vec4<f32>{
  let at=i*12u+4u;return vec4<f32>(bitcast<f32>(coarse_moments[at]),bitcast<f32>(coarse_moments[at+1u]),bitcast<f32>(coarse_moments[at+2u]),bitcast<f32>(coarse_moments[at+3u]));
}
fn material(k:vec4<u32>)->vec3<f32>{
  for(var i=0u;i<p(6);i++){
    let a=materials[i*3u];let b=materials[i*3u+1u];let c=materials[i*3u+2u];
    if(a.x==f32(k.z)&&a.y==f32(k.y)&&c.y==1.0&&a.z>0.0&&b.z>=0.0&&c.z>=0.0
      &&finite(a.z)&&finite(b.z)&&finite(c.z)){
      return vec3<f32>(b.z,c.z,1.0);
    }
  }return vec3<f32>(0.0);
}
fn load_row(buffer:ptr<storage,array<atomic<u32>>,read_write>,i:u32)->vec4<f32>{
  let at=64u+i*8u;return vec4<f32>(bitcast<f32>(atomicLoad(&(*buffer)[at])),
    bitcast<f32>(atomicLoad(&(*buffer)[at+1u])),bitcast<f32>(atomicLoad(&(*buffer)[at+2u])),bitcast<f32>(atomicLoad(&(*buffer)[at+3u])));
}
fn apply(buffer:ptr<storage,array<atomic<u32>>,read_write>,i:u32,impulse:vec3<f32>,heat:f32)->bool{
  let row=load_row(buffer,i);let at=64u+i*8u;let velocity=row.yzw/row.x;
  let work=dot(impulse,velocity)+0.5*dot(impulse/row.x,impulse);
  let budget=bitcast<f32>(atomicLoad(&(*buffer)[at+7u]))+work+heat;
  let momentum=row.yzw+impulse;
  if(!finite(budget)||budget<0.0||!schroeder_phase_volume_finite_vec3(momentum)){return false;}
  for(var a=0u;a<3u;a++){atomicStore(&(*buffer)[at+1u+a],bitcast<u32>(momentum[a]));}
  atomicStore(&(*buffer)[at+7u],bitcast<u32>(budget));
  return true;
}
@compute @workgroup_size(1) fn initialize_cross(){
  if(topology[0]!=0x53504631u||topology[2]!=3u||topology[44]!=p(3)||topology[67]!=2u
    ||topology[16]+1u!=topology[17]||bitcast<f32>(topology[29])!=2.0*bitcast<f32>(topology[28])
    ||moment_proof[0]!=0x53435031u||moment_proof[1]!=1u||moment_proof[2]!=3u||moment_proof[3]!=0u
    ||moment_proof[6]!=p(4)||moment_proof[21]!=topology[17]||moment_proof[22]!=p(3)||moment_proof[23]!=4u
    ||atomicLoad(&fine[0])!=0x534d4331u||atomicLoad(&coarse[0])!=0x534d4331u
    ||atomicLoad(&fine[2])!=3u||atomicLoad(&coarse[2])!=3u
    ||atomicLoad(&fine[23])!=p(5)||atomicLoad(&coarse[23])!=p(5)
    ||atomicLoad(&fine[17])!=topology[35]||atomicLoad(&coarse[17])!=topology[36]
    ||atomicLoad(&fine[17])>(arrayLength(&fine)-64u)/8u
    ||atomicLoad(&coarse[17])>(arrayLength(&coarse)-64u)/8u
    ||p(6)>arrayLength(&materials)/3u||!(f(8)>0.0)||!(f(9)>0.0)) {fail(256u);return;}
  for(var w=3u;w<=15u;w++){
    if(topology[w]!=p(w+13u)||atomicLoad(&fine[w])!=p(w+13u)||atomicLoad(&coarse[w])!=p(w+13u)
      ||moment_proof[w+5u]!=p(w+13u)){fail(256u);}
  }
  if(p(0)>0u&&(fine_geometry[0]!=0x53434d31u||fine_geometry[2]!=3u||fine_geometry[27]!=0u
    ||fine_geometry[25]!=p(5)||fine_geometry[26]!=fine_keys[44]||fine_geometry[17]!=topology[35]
    ||fine_geometry[33]!=64u+fine_geometry[18]*16u||fine_geometry[34]!=3u||fine_geometry[35]!=1u
    ||fine_geometry[33]>arrayLength(&fine_geometry)||fine_geometry[17]>(arrayLength(&fine_geometry)-fine_geometry[33])/3u)){fail(256u);}
  if(p(0)>0u&&(fine_moments[0]!=0x53435031u||fine_moments[2]!=3u||fine_moments[3]!=0u
    ||fine_moments[6]!=p(4)||fine_moments[23]!=4u||fine_moments[22]!=fine_keys[44])){fail(256u);}
}
fn count_overlap_pair(i:u32,candidate:vec4<u32>){
  let k=key(i);
  if(all(k.yzw==candidate.yzw)||(k.y<3u&&candidate.y<3u)){return;}
  let a=load_row(&fine,i);if(a.x==0.0){return;}
  let point=fine_position(i)/bitcast<f32>(topology[29])+vec3<f32>(f32(topology[27]));
  let base=vec3<i32>(floor(point));let fraction=point-floor(point);
  let dims=vec3<i32>(i32(topology[23]),i32(topology[24]),i32(topology[25]));
  var indices:array<u32,8>;var count=0u;
  for(var x=0;x<2;x++){for(var y=0;y<2;y++){for(var z=0;z<2;z++){
    let side=vec3<i32>(x,y,z);let node=base+side;
    let factors=select(vec3<f32>(1.0)-fraction,fraction,side==vec3<i32>(1));let w=factors.x*factors.y*factors.z;
    if(w==0.0){continue;}
    if(!finite(w)||w<=0.0||w>1.0){fail(512u);return;}
    if(any(node<vec3<i32>(0))||any(node>=dims)){return;}
    let dense=u32((node.x*dims.y+node.y)*dims.z+node.z);
    let recipient=vec4<u32>(dense,candidate.yzw);let j=coarse_lower(recipient);
    if(j>=atomicLoad(&coarse[17])||any(coarse_key(j)!=recipient)){return;}
    let b=load_row(&coarse,j);let m=coarse_moment(j);
    if(b.x==0.0&&m.x==0.0){return;}
    if(!(b.x>0.0)||!(m.x>0.0)||coarse_moments[j*12u+9u]!=3u){fail(512u);return;}
    indices[count]=j;count++;
  }}}
  let scratch=p(32);
  for(var e=0u;e<count;e++){
    atomicAdd(&impulse_ledger[scratch+indices[e]*5u+4u],1u);
  }
}
@compute @workgroup_size(64) fn count_coarse_overlap(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  let i=id.x+id.y*groups.x*64u;
  if(atomicLoad(&fine[27])!=0u||atomicLoad(&coarse[27])!=0u||i>=topology[35]){return;}
  let k=key(i);if(i>0u&&key(i-1u).x==k.x){return;}
  var stop=i+1u;while(stop<topology[35]&&key(stop).x==k.x){stop++;}
  for(var field=i;field<stop;field++){
    let point=fine_position(field)/bitcast<f32>(topology[29])+vec3<f32>(f32(topology[27]));
    let node=vec3<i32>(floor(point));let dims=vec3<i32>(i32(topology[23]),i32(topology[24]),i32(topology[25]));
    if(any(node<vec3<i32>(0))||any(node>=dims)){continue;}
    let dense=u32((node.x*dims.y+node.y)*dims.z+node.z);
    var candidate=coarse_lower(vec4<u32>(dense,0u,0u,0u));
    while(candidate<atomicLoad(&coarse[17])&&coarse_key(candidate).x==dense){count_overlap_pair(field,coarse_key(candidate));candidate++;}
  }
}
fn exchange(i:u32,candidate:vec4<u32>){
  let k=key(i);
  // Same material/phase/domain is already one composite mechanics cohort.
  if(all(k.yzw==candidate.yzw)||(k.y<3u&&candidate.y<3u)){return;}
  let a=load_row(&fine,i);if(a.x==0.0){return;}
  let am=moment(i);let av=a.yzw/a.x;
  let point=fine_position(i)/bitcast<f32>(topology[29])+vec3<f32>(f32(topology[27]));
  let base=vec3<i32>(floor(point));let fraction=point-floor(point);
  let dims=vec3<i32>(i32(topology[23]),i32(topology[24]),i32(topology[25]));
  let scratch=p(32);
  var indices:array<u32,8>;var weights:array<f32,8>;var overlaps:array<f32,8>;
  var coarse_mass:array<f32,8>;var coarse_vel:array<vec3<f32>,8>;
  var count=0u;
  var mass=0.0;var inverse=0.0;var bm=vec4<f32>(0.0);var bv=vec3<f32>(0.0);var sum=0.0;
  for(var x=0;x<2;x++){for(var y=0;y<2;y++){for(var z=0;z<2;z++){
    let side=vec3<i32>(x,y,z);let node=base+side;
    let factors=select(vec3<f32>(1.0)-fraction,fraction,side==vec3<i32>(1));let w=factors.x*factors.y*factors.z;
    if(w==0.0){continue;}
    if(!finite(w)||w<=0.0||w>1.0){fail(512u);return;}
    if(any(node<vec3<i32>(0))||any(node>=dims)){return;}
    let dense=u32((node.x*dims.y+node.y)*dims.z+node.z);
    let recipient=vec4<u32>(dense,candidate.yzw);let j=coarse_lower(recipient);
    // Sparse absence is not corrupt topology. Every nonzero centroid weight
    // must have its native coarse cohort before any impulse may be written.
    if(j>=atomicLoad(&coarse[17])||any(coarse_key(j)!=recipient)){return;}
    let b=load_row(&coarse,j);let m=coarse_moment(j);
    if(b.x==0.0&&m.x==0.0){return;}
    if(!(b.x>0.0)||!(m.x>0.0)||coarse_moments[j*12u+9u]!=3u){fail(512u);return;}
    let ov=f32(max(1u,atomicLoad(&impulse_ledger[scratch+j*5u+4u])));
    let bv_j=b.yzw/b.x;
    indices[count]=j;weights[count]=w;overlaps[count]=ov;coarse_mass[count]=b.x;coarse_vel[count]=bv_j;
    count++;sum+=w;
    mass+=w*b.x;inverse+=w*w*ov/b.x;bm+=w*m;bv+=w*bv_j;
  }}}
  if(abs(sum-1.0)>4e-6||!(am.x>0.0)||!(a.x>0.0)||!finite(inverse)||!(inverse>0.0)){fail(512u);return;}
  let response=1.0/a.x+inverse;
  var impulse=vec3<f32>(0.0);var heat=0.0;
  if(k.y>=3u&&candidate.y>=3u){
    // Stiff binary mixture projection with Gershgorin overlap response mass.
    // Exact linear/angular momentum and nonnegative excess heat by Cauchy-Schwarz.
    impulse=(bv-av)/response;heat=0.5*dot(impulse,bv-av);
  }else{
    let ac=material(k);let bc=material(candidate);
    if(ac.z!=1.0||bc.z!=1.0){fail(512u);return;}
    var result:SchroederPhaseVolumePressureDragResult;
    if(k.y<3u){
      result=schroeder_phase_volume_pressure_drag_pair(a.x,mass,1.0/a.x,inverse,am.x,bm.x,am.yzw,bm.yzw,
        av,bv,ac.x,bc.x,ac.y,bc.y,0.0,0.0,0.0,f(10),f(11),bitcast<f32>(topology[29]),f(8),f(9));
      impulse=result.drag_impulse;
    }else{
      result=schroeder_phase_volume_pressure_drag_pair(mass,a.x,inverse,1.0/a.x,bm.x,am.x,bm.yzw,am.yzw,
        bv,av,bc.x,ac.x,bc.y,ac.y,0.0,0.0,0.0,f(10),f(11),bitcast<f32>(topology[29]),f(8),f(9));
      impulse=-result.drag_impulse;
    }
    if(result.valid!=1u){fail(1024u);return;}heat=result.drag_heat_j;
  }
  if(!finite(heat)||heat<0.0||!schroeder_phase_volume_finite_vec3(impulse)){fail(1024u);return;}
  if(!apply(&fine,i,impulse,0.5*heat)){fail(1024u);return;}
  book_impulse(p(30),i,impulse);
  for(var e=0u;e<count;e++){
    let dp=-weights[e]*impulse;
    let d_budget=dot(dp,coarse_vel[e])+0.5*overlaps[e]*dot(dp,dp)/coarse_mass[e]+0.5*weights[e]*heat;
    if(!finite(d_budget)){fail(1024u);return;}
    let base_s=scratch+indices[e]*5u;
    atomic_add_f32_ledger(base_s,dp.x);
    atomic_add_f32_ledger(base_s+1u,dp.y);
    atomic_add_f32_ledger(base_s+2u,dp.z);
    atomic_add_f32_ledger(base_s+3u,d_budget);
  }
}
@compute @workgroup_size(64) fn exchange_simultaneous(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  let i=id.x+id.y*groups.x*64u;
  if(atomicLoad(&fine[27])!=0u||atomicLoad(&coarse[27])!=0u||i>=topology[35]){return;}
  let k=key(i);if(i>0u&&key(i-1u).x==k.x){return;}
  var stop=i+1u;while(stop<topology[35]&&key(stop).x==k.x){stop++;}
  for(var field=i;field<stop;field++){
    let point=fine_position(field)/bitcast<f32>(topology[29])+vec3<f32>(f32(topology[27]));
    let node=vec3<i32>(floor(point));let dims=vec3<i32>(i32(topology[23]),i32(topology[24]),i32(topology[25]));
    if(any(node<vec3<i32>(0))||any(node>=dims)){continue;}
    let dense=u32((node.x*dims.y+node.y)*dims.z+node.z);
    var candidate=coarse_lower(vec4<u32>(dense,0u,0u,0u));
    while(candidate<atomicLoad(&coarse[17])&&coarse_key(candidate).x==dense){exchange(field,coarse_key(candidate));candidate++;}
  }
}
@compute @workgroup_size(64) fn apply_coarse_delta(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  let j=id.x+id.y*groups.x*64u;
  if(j>=atomicLoad(&coarse[17])){return;}
  let base_s=p(32)+j*5u;
  let dpx=bitcast<f32>(atomicExchange(&impulse_ledger[base_s],0u));
  let dpy=bitcast<f32>(atomicExchange(&impulse_ledger[base_s+1u],0u));
  let dpz=bitcast<f32>(atomicExchange(&impulse_ledger[base_s+2u],0u));
  let d_budget=bitcast<f32>(atomicExchange(&impulse_ledger[base_s+3u],0u));
  atomicStore(&impulse_ledger[base_s+4u],0u);
  if(atomicLoad(&fine[27])!=0u||atomicLoad(&coarse[27])!=0u){return;}
  let dp=vec3<f32>(dpx,dpy,dpz);
  if(all(dp==vec3<f32>(0.0))&&d_budget==0.0){return;}
  let row=load_row(&coarse,j);
  let at=64u+j*8u;
  let momentum=row.yzw+dp;
  let budget=bitcast<f32>(atomicLoad(&coarse[at+7u]))+d_budget;
  if(!finite(budget)||budget<0.0||!schroeder_phase_volume_finite_vec3(momentum)){fail(1024u);return;}
  for(var a=0u;a<3u;a++){atomicStore(&coarse[at+1u+a],bitcast<u32>(momentum[a]));}
  atomicStore(&coarse[at+7u],bitcast<u32>(budget));
  book_impulse(p(31),j,dp);
}
fn validate_row(buffer:ptr<storage,array<atomic<u32>>,read_write>,i:u32,spacing:f32)->bool{
  if(i>=atomicLoad(&(*buffer)[17])){return true;}
  let row=load_row(buffer,i);let budget=bitcast<f32>(atomicLoad(&(*buffer)[64u+i*8u+7u]));
  var kinetic=0.0;if(row.x>0.0){kinetic=0.5*dot(row.yzw/row.x,row.yzw);}
  if(!finite(budget)||!finite(kinetic)||budget<0.0||kinetic>budget+max(1e-12,abs(budget)*3e-5)
    ||!mechanics_within_speed(row.yzw,row.x,f(9)*spacing/f(8))){return false;}
  return true;
}
@compute @workgroup_size(64) fn validate_cross(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  let i=id.x+id.y*groups.x*64u;
  if(!validate_row(&fine,i,bitcast<f32>(topology[28]))||!validate_row(&coarse,i,bitcast<f32>(topology[29]))){fail(2048u);}
}
@compute @workgroup_size(1) fn seal_cross(){
  if(atomicLoad(&fine[27])!=0u||atomicLoad(&coarse[27])!=0u){atomicStore(&fine[2],5u);atomicStore(&coarse[2],5u);}
}
@compute @workgroup_size(1) fn admit_cross_angular(){
  let delta=vec3<f32>(bitcast<f32>(atomicLoad(&impulse_ledger[0])),bitcast<f32>(atomicLoad(&impulse_ledger[1])),bitcast<f32>(atomicLoad(&impulse_ledger[2])));
  let scale=bitcast<f32>(atomicLoad(&impulse_ledger[3]));
  if(atomicLoad(&impulse_ledger[4])!=0u||!finite(scale)||!schroeder_phase_volume_finite_vec3(delta)
    ||length(delta)>max(1e-12,3e-5*scale)){
    fail(4096u);atomicStore(&fine[2],5u);atomicStore(&coarse[2],5u);
  }
}
`,An=`
struct Params {words:array<vec4<u32>,16>};
@group(0) @binding(0) var<storage,read> topology:array<u32>;
@group(0) @binding(1) var<storage,read> original:array<u32>;
@group(0) @binding(2) var<storage,read> fine:array<u32>;
@group(0) @binding(3) var<storage,read> coarse:array<u32>;
@group(0) @binding(4) var<storage,read_write> ledger:array<atomic<u32>>;
@group(0) @binding(5) var<uniform> params:Params;
fn p(i:u32)->u32{return params.words[i/4u][i%4u];}
fn parent_delta(i:u32,mass:f32)->vec3<f32>{
  let m=bitcast<f32>(original[original[32]+i*8u]);if(mass==0.0||m==0.0){return vec3<f32>(0.0);}
  let at=p(29)+i*3u;
  return (mass/m)*vec3<f32>(bitcast<f32>(atomicLoad(&ledger[at])),bitcast<f32>(atomicLoad(&ledger[at+1u])),bitcast<f32>(atomicLoad(&ledger[at+2u])));
}
@compute @workgroup_size(64) fn prolong_impulse(@builtin(global_invocation_id) id:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  let i=id.x+id.y*groups.x*64u;if(fine[2]!=3u||coarse[2]!=3u){return;}
  if(i<fine[17]){
    let mass=bitcast<f32>(fine[64u+i*8u]);var delta=vec3<f32>(0.0);
    let begin=topology[topology[51]+i];let end=topology[topology[51]+i+1u];
    for(var e=begin;e<end;e++){delta+=bitcast<f32>(topology[topology[53]+e])*parent_delta(topology[topology[52]+e],mass);}
    for(var a=0u;a<3u;a++){atomicStore(&ledger[p(30)+i*3u+a],bitcast<u32>(delta[a]));}
  }
  if(i<coarse[17]){
    let delta=parent_delta(topology[topology[54]+i],bitcast<f32>(coarse[64u+i*8u]));
    for(var a=0u;a<3u;a++){atomicStore(&ledger[p(31)+i*3u+a],bitcast<u32>(delta[a]));}
  }
}
`,jn=`
struct Params {words:array<vec4<u32>,16>};
@group(0) @binding(0) var<storage,read> field:array<u32>;
@group(0) @binding(1) var<storage,read_write> ledger:array<atomic<u32>>;
@group(0) @binding(2) var<uniform> params:Params;
var<workgroup> partial:array<vec4<f32>,64>;
fn p(i:u32)->u32{return params.words[i/4u][i%4u];}
fn add(at:u32,increment:f32){
  if(increment==0.0){return;}var old=atomicLoad(&ledger[at]);
  loop{
    let next=bitcast<f32>(old)+increment;
    if((bitcast<u32>(next)&0x7f800000u)==0x7f800000u){atomicOr(&ledger[4],1u);return;}
    let result=atomicCompareExchangeWeak(&ledger[at],old,bitcast<u32>(next));if(result.exchanged){return;}old=result.old_value;
  }
}
@compute @workgroup_size(64) fn reduce_angular(@builtin(global_invocation_id) id:vec3<u32>,@builtin(local_invocation_id) local:vec3<u32>,@builtin(num_workgroups) groups:vec3<u32>){
  let i=id.x+id.y*groups.x*64u;var value=vec4<f32>(0.0);
  if(i<field[34]){
    let dense=field[field[26]+i*4u];let coords=vec3<f32>(f32(dense/(field[20]*field[21])),f32((dense/field[21])%field[20]),f32(dense%field[21]));
    let pos=(coords-vec3<f32>(f32(field[22])))*bitcast<f32>(field[23]);
    let at=p(33)+i*3u;let j=vec3<f32>(bitcast<f32>(atomicLoad(&ledger[at])),bitcast<f32>(atomicLoad(&ledger[at+1u])),bitcast<f32>(atomicLoad(&ledger[at+2u])));
    value=vec4<f32>(cross(pos,j),length(pos)*length(j));
  }
  partial[local.x]=value;workgroupBarrier();
  for(var stride=32u;stride>0u;stride/=2u){if(local.x<stride){partial[local.x]+=partial[local.x+stride];}workgroupBarrier();}
  if(local.x==0u){for(var a=0u;a<4u;a++){add(a,partial[0][a]);}}
}
`,Mn=new WeakMap,Nn=new WeakMap,Pn=new WeakMap,Fn=8;function In(e){let t=P(e),n=Nn.get(t);if(n)return n;let r=e.createShaderModule({code:kn,label:`ulg-chain-cross-transport`}),i=e.createBindGroupLayout({entries:Array.from({length:11},(e,t)=>({binding:t,visibility:4,buffer:{type:t===8?`uniform`:[6,7,9].includes(t)?`storage`:`read-only-storage`}}))}),a=e.createPipelineLayout({bindGroupLayouts:[i]}),o=[`initialize_cross`,`count_coarse_overlap`,`exchange_simultaneous`,`apply_coarse_delta`,`validate_cross`,`seal_cross`,`admit_cross_angular`].map(t=>e.createComputePipeline({layout:a,compute:{module:r,entryPoint:t}})),s=(t,n,r)=>{let i=e.createShaderModule({code:t}),a=e.createBindGroupLayout({entries:r.map((e,t)=>({binding:t,visibility:4,buffer:{type:e}}))});return{layout:a,pipeline:e.createComputePipeline({layout:e.createPipelineLayout({bindGroupLayouts:[a]}),compute:{module:i,entryPoint:n}})}},c=s(An,`prolong_impulse`,[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`uniform`]),l=s(jn,`reduce_angular`,[`read-only-storage`,`storage`,`uniform`]);return n=Object.freeze({layout:i,pipelines:o,prolong:c,reduce:l}),Nn.set(t,n),n}function Ln(e,t,n,{usePool:r=!1}={}){let i=P(e),a=`p:${t.join(`,`)}|n:${n.join(`,`)}`;if(r){let e=Pn.get(i);if(e){let t=e.get(a);if(t&&t.length>0){let n=t.pop();return e.delete(a),e.set(a,t),n}}}let o=Object.freeze({}),s=Me(e,{phaseMoments:!0,arenaCount:1,retirementOwner:o,parentFieldCapacities:t,nativeFieldCapacities:n}),c=[];try{let r=64,l=e=>{let t=r;return r+=e*3,t},u=t.map(e=>l(e)),d=n.map(e=>l(e)),f=Math.max(1,...n.slice(1)),p=r;if(r+=f*5,r*4>Math.min(e.limits.maxStorageBufferBindingSize,e.limits.maxBufferSize))throw RangeError(`Cross transport impulse accounting exceeds device storage limits`);let m=e.createBuffer({size:r*4,usage:140,label:`ulg-chain-cross-impulse-ledger`});return c.push(m),{keyDevice:i,key:a,retirementOwner:o,volume:s,allocated:c,ledger:m,uniforms:t.map(()=>{let t=e.createBuffer({size:256,usage:72,label:`ulg-chain-cross-params`});return c.push(t),t}),reductionUniforms:n.map((t,n)=>{let r=e.createBuffer({size:256,usage:72,label:`ulg-chain-cross-angular-params`});c.push(r);let i=new Uint32Array(64);return i[33]=d[n],e.queue.writeBuffer(r,0,i),r}),parentOffsets:u,nativeOffsets:d,coarseScratchOffset:p}}catch(e){s.destroy();for(let e of c)e.destroy();throw e}}function Rn(e,{destroy:t=!1}={}){if(!e)return;if(t){try{e.volume.destroy()}catch{}for(let t of e.allocated)try{t.destroy()}catch{}return}let n=Pn.get(e.keyDevice);n||(n=new Map,Pn.set(e.keyDevice,n));let r=n.get(e.key);r?(n.delete(e.key),n.set(e.key,r)):(r=[],n.set(e.key,r));let i=typeof globalThis.GPUDevice==`function`&&e.keyDevice instanceof globalThis.GPUDevice?6:2;if(r.length<i)r.push(e);else{try{e.volume.destroy()}catch{}for(let t of e.allocated)try{t.destroy()}catch{}}for(;n.size>Fn;){let e=n.keys().next().value,t=n.get(e);if(n.delete(e),t)for(let e of t){try{e.volume.destroy()}catch{}for(let t of e.allocated)try{t.destroy()}catch{}}}}var zn=[`generationId`,`deviceOrdinal`,`laneOrdinal`,`leaseToken`,`sourceFamilyId`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`];function Bn(e,t,n,r=null){let i=Mn.get(e);if(!i||i.device!==t||i.transaction!==n||i.closed||r&&(r.length!==i.laws.length||r.some((e,t)=>!bn(i.laws[t],e))))throw TypeError(`Cross-level transport requires its original phase/source owner`);return i.validate(),i}function Vn({device:e,transaction:t,localLawInputs:n,poolStorage:r=!1}){let i=ge(t,{device:e}),a=n?.map(yn);if(!a||a.length!==i.mechanicsLevelViews.length||a.some(e=>!e.phaseVolumeInterfaceTransportRequired||e.phaseVolumePressureScale!==0||e.mechanicsMaterialTable!==a[0].mechanicsMaterialTable||e.mechanicsMaterialPhaseUpload!==a[0].mechanicsMaterialPhaseUpload||e.phaseVolumeDragScale!==a[0].phaseVolumeDragScale||e.phaseVolumeMaxImpulseFraction!==a[0].phaseVolumeMaxImpulseFraction))throw TypeError(`Cross-level transport requires common explicit phase laws with pressure supplied separately`);if((e.limits?.maxStorageBuffersPerShaderStage??8)<10)throw RangeError(`Cross transport requires ten storage bindings`);let o=a[0].mechanicsMaterialPhaseUpload,s=o?.recordsBuffer,c=()=>{if(ge(t,{device:e})!==i||o?.recordsBuffer!==s||!F(o,a[0].mechanicsMaterialTable,e))throw TypeError(`Cross-level material or source authority changed`)};c();let l=i.pairAuthorities.map(e=>e.parentFieldView),u=i.mechanicsLevelViews,d=l.map(e=>e.parentFieldCapacity),f=u.map(e=>e.mechanicsFieldView.fieldCapacity),{layout:p,pipelines:m,prolong:h,reduce:g}=In(e),_=Ln(e,d,f,{usePool:r===!0}),{retirementOwner:v,volume:y,ledger:b,uniforms:x,reductionUniforms:S,parentOffsets:C,nativeOffsets:w,coarseScratchOffset:T}=_,E,D,O=!1,k=!1;try{let n=[];E=oe(t.generation,{consumerId:`chain-cross-transport`});let i={device:e,transaction:t,laws:a,validate:c,get closed(){return O},encodeMoments(e){if(c(),D)throw TypeError(`Cross-level phase moments already encoded`);e.clearBuffer(b);try{D=y.encode(e,{generationReadFamily:E})}catch(e){throw D=e.chainVolumeExecution??null,e}},encodePair(t,r,i,d,f,g,_,v){if(c(),!D||!y.ownsExecution(D)||k)throw TypeError(`Cross transport phase source is stale`);let S=l[r],E=new Uint32Array(64),O=new Float32Array(E.buffer);E.set([+!!r,0,0,S.completionOrdinal,D.completionOrdinal,_,o.phaseRecordCount]),O[8]=v.dt,O[9]=v.cflFactor,O[10]=a[r].phaseVolumeDragScale,O[11]=a[r].phaseVolumeMaxImpulseFraction,E.set(zn.map(e=>S[e]),16),E[29]=C[r],E[30]=r?C[r-1]:w[0],E[31]=w[r+1],E[32]=T,e.queue.writeBuffer(x[r],0,E);let A=ee(e,{label:`ulg-chain-cross-transport-bind-group`,layout:p,entries:[S.parentFieldViewBuffer,r?l[r-1].parentFieldViewBuffer:u[0].phaseVolumeMoment.momentBuffer,r?D.phaseMomentBuffers[r-1]:u[0].phaseVolumeMoment.momentBuffer,u[r+1].phaseVolumeMoment.momentBuffer,D.phaseMomentBuffers[r],s,i,d,x[r],b,g].map((e,t)=>({binding:t,resource:{buffer:e}}))});n[r]=A;let j=Math.max(1,r?l[r-1].parentFieldCapacity:u[0].mechanicsFieldView.fieldCapacity),M=Math.max(1,u[r+1].mechanicsFieldView.fieldCapacity),N=Math.max(j,M),P=e.limits?.maxComputeWorkgroupsPerDimension??65535,F=(e,t)=>{let n=Math.max(1,Math.ceil(t/64));e.dispatchWorkgroups(Math.min(n,P),Math.ceil(n/P))},te=t.beginComputePass({label:`ulg-chain-cross-impulse-prolong`});te.setPipeline(h.pipeline),te.setBindGroup(0,ee(e,{label:`ulg-chain-cross-prolong-bg`,layout:h.layout,entries:[S.parentFieldViewBuffer,f,i,d,b,x[r]].map((e,t)=>({binding:t,resource:{buffer:e}}))})),F(te,N),te.end();let I=t.beginComputePass({label:`ulg-chain-cross-transport-${r}`});I.setBindGroup(0,A),I.setPipeline(m[0]),I.dispatchWorkgroups(1),I.setPipeline(m[1]),F(I,j),I.setPipeline(m[2]),F(I,j),I.setPipeline(m[3]),F(I,M),I.setPipeline(m[4]),F(I,N),I.setPipeline(m[5]),I.dispatchWorkgroups(1),I.end()},encodeAdmission(t){let r=globalThis.__ulgForceIndirectFieldConsumers!==!0&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,i=e.limits?.maxComputeWorkgroupsPerDimension??65535;for(let[n,a]of u.entries()){let o=a.mechanicsFieldView.fieldViewBuffer,s=t.beginComputePass({label:`ulg-chain-cross-native-angular`});s.setPipeline(g.pipeline),s.setBindGroup(0,ee(e,{label:`ulg-chain-cross-angular-bg`,layout:g.layout,entries:[o,b,S[n]].map((e,t)=>({binding:t,resource:{buffer:e}}))}));let c=Math.max(1,Math.ceil(Math.max(1,Number(f[n])||0)/64));r&&c<=i?s.dispatchWorkgroups(c,1,1):s.dispatchWorkgroupsIndirect(o,240),s.end()}let a=t.beginComputePass({label:`ulg-chain-cross-angular-admission`});a.setBindGroup(0,n[0]),a.setPipeline(m[6]),a.dispatchWorkgroups(1),a.end()},submitted(){if(k||O||!D)throw TypeError(`Cross transport submission is stale`);y.markSubmitted(D,v),k=!0,ie(E,t.generation,e)},async retire(e){if(!e?.then)throw TypeError(`Cross transport requires its existing consumer fence`);if(await e,O)return;E.released||await se(E,e);let t=!0;try{D&&y.retireWithOwner(D,v)}catch{t=!1}Rn(_,{destroy:!t||r!==!0}),O=!0}},d=Object.freeze({retire:i.retire});return Mn.set(d,i),d}catch(e){throw E&&(e.crossTransportCleanup=se(E,Promise.resolve())),Rn(_,{destroy:!0}),e}}var Hn=Object.freeze([`generationId`,`deviceOrdinal`,`laneOrdinal`,`leaseToken`,`sourceFamilyId`,`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`]),$={COPY_SRC:4,COPY_DST:8,STORAGE:128,INDIRECT:256,UNIFORM:64},Un=new WeakMap,Wn=new WeakMap,Gn=new WeakMap,Kn=new WeakMap,qn=new WeakMap,Jn=8;function Yn(e,{needCorrection:t=!1,label:n=`ulg-schroeder-composite-mechanics`}={}){let r=P(e),i=Gn.get(r);i||(i=new Map,Gn.set(r,i));let a=i.get(n);if(!a){let t=e.createShaderModule({label:n,code:sn}),r=e.createBindGroupLayout({entries:Array.from({length:6},(e,t)=>({binding:t,visibility:globalThis.GPUShaderStage?.COMPUTE??4,buffer:{type:t===5?`uniform`:t===4?`storage`:`read-only-storage`}}))}),o=e.createPipelineLayout({bindGroupLayouts:[r]});a={bindGroupLayout:r,pipelines:[`initialize`,`restrict_and_combine`,`seal`].map(r=>e.createComputePipeline({label:`${n}-${r}`,layout:o,compute:{module:t,entryPoint:r}})),forceBundle:null,prolongBundle:null,admissionBundle:null},i.set(n,a)}if(t&&!a.forceBundle){let t=(t,r,i)=>{let a=e.createShaderModule({code:t,label:`${n}-correction`}),o=e.createBindGroupLayout({entries:r.map((e,t)=>({binding:t,visibility:globalThis.GPUShaderStage?.COMPUTE??4,buffer:{type:e}}))}),s=e.createPipelineLayout({bindGroupLayouts:[o]});return{groupLayout:o,pipelines:i.map(t=>e.createComputePipeline({layout:s,compute:{module:a,entryPoint:t},label:`${n}-${t}`}))}},r=t(hn,[`read-only-storage`,`read-only-storage`,`storage`,`uniform`],[`initialize_force`,`force_rows`,`contact_rows`,`validate_force_rows`,`seal_force`]),i=t(gn,[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`uniform`],[`initialize_prolong`,`prolong_fine`,`prolong_native`,`seal_prolong`]),o=t(_n,[`read-only-storage`,`read-only-storage`,`storage`,`uniform`],[`init_chain_admission`,`accumulate_chain_admission`,`seal_chain_admission`]);a.forceBundle=r,a.prolongBundle=i,a.admissionBundle=o}return a}function Xn({firstMoments:e=!1,parentFieldCapacities:t,nativeFieldCapacities:n=null,label:r=`ulg-schroeder-composite-mechanics`}){return`${r}|m:${+!!e}|p:${t.join(`,`)}|n:${n?n.join(`,`):``}`}function Zn(e,t={}){let n=P(e),r=Xn(t),i=Kn.get(n);if(i){let e=i.get(r);if(e&&e.length>0){let t=e.pop();return i.delete(r),i.set(r,e),t}}let a=tr(e,t);return qn.set(a,{keyDevice:n,key:r}),a}function Qn(e,{destroy:t=!1}={}){if(!e)return!1;let n=qn.get(e);if(!n||t){qn.delete(e);try{e.destroy()}catch{}return!1}let r=Kn.get(n.keyDevice);r||(r=new Map,Kn.set(n.keyDevice,r));let i=r.get(n.key);i?(r.delete(n.key),r.set(n.key,i)):(i=[],r.set(n.key,i));let a=typeof globalThis.GPUDevice==`function`&&n.keyDevice instanceof globalThis.GPUDevice?6:2;if(i.length<a)i.push(e);else{qn.delete(e);try{e.destroy()}catch{}}for(;r.size>Jn;){let e=r.keys().next().value,t=r.get(e);if(r.delete(e),t)for(let e of t){qn.delete(e);try{e.destroy()}catch{}}}return!0}function $n(e,{device:t,transaction:n,sphParticleUpload:r,mlsMpmParticleUpload:i}={}){let a=Wn.get(e),o=()=>{if(!a||a.device!==t||a.transaction!==n||!a.validate()||!me(n,{generation:n.generation,sphParticleUpload:r,mlsMpmParticleUpload:i}))throw TypeError(`Chain G2P requires the genuine live native publication and source`)};if(o(),a.consumer!=null)throw TypeError(`Native publication already has a particle consumer`);a.consumer=`active`;let s=!1;return Object.freeze({publication:e,validate(){if(s||a.consumer!==`active`)throw TypeError(`Native publication consumer is closed`);return o(),!0},finish({submitted:e=!1}={}){return s?!1:(s=!0,a.consumer=e?`submitted`:`failed`,!0)}})}function er(e,{device:t,projection:n,field:r,dt:i}={}){let a=Un.get(e);if(!a||a.device!==t||a.projection!==n||a.field!==r||a.owner.publication?.status!==`active`||a.owner.publication.next!==a.index||a.execution.released||!a.validate())throw TypeError(`Native chain publication stage is stale or foreign`);return vt(t,n,{generation:a.execution.transaction.generation,sourceBuffers:a.execution.transaction.sourceBuffers,fieldExecution:r,dt:i,mutationReservation:a.mutation}),a.binding.transportAuthority?.validate(),a.binding}function tr(t,{parentFieldCapacities:n,nativeFieldCapacities:r=null,arenaCount:i=2,firstMoments:a=!1,label:o=`ulg-schroeder-composite-mechanics`}={}){if(!t?.createBuffer||!t?.createComputePipeline||!t.queue?.writeBuffer)throw TypeError(`Composite mechanics requires a WebGPU device`);if(!Array.isArray(n)||n.length<1||n.length>15||!Number.isInteger(i)||i<1||i>8)throw RangeError(`Composite mechanics requires one to 15 bounded pair capacities`);let s=n.map(e=>on(e,{firstMoments:a}));if(r!=null&&(!Array.isArray(r)||r.length!==s.length+1))throw TypeError(`Chain correction requires every native level capacity`);let c=r?.map(un),l=c?n.map(un):null;if(c&&(t.limits?.maxStorageBuffersPerShaderStage??8)<7)throw RangeError(`Chain correction exceeds WebGPU storage binding limits`);let u=Math.min(t.limits?.maxBufferSize??268435456,t.limits?.maxStorageBufferBindingSize??134217728);if([...s,...c??[],...l??[]].some(e=>e.byteLength>u))throw RangeError(`Composite mechanics exceeds WebGPU storage limits`);let{bindGroupLayout:d,pipelines:f,forceBundle:p,prolongBundle:m,admissionBundle:h}=Yn(t,{needCorrection:!!c,label:o}),g=c?p:null,_=c?m:null,v=c?h:null,y=[],b=(e,n,r)=>{let i=I(t.createBuffer({size:e,usage:n,label:`${o}-${r}`}),t);return y.push(i),i},x;try{x=Array.from({length:i},()=>({execution:null,pairs:s.map((e,t)=>({stateBuffer:b(e.byteLength,$.STORAGE|$.COPY_SRC|$.COPY_DST|$.INDIRECT,`state-${t}`),paramsBuffer:b(128,$.UNIFORM|$.COPY_DST,`params-${t}`)})),correction:c?{nativeBuffers:c.map((e,t)=>b(e.byteLength,$.STORAGE|$.COPY_SRC|$.COPY_DST|$.INDIRECT,`native-corrected-${t}`)),updatedBuffers:l.map((e,t)=>b(e.byteLength,$.STORAGE|$.COPY_SRC|$.COPY_DST|$.INDIRECT,`parent-corrected-${t}`)),paramsBuffers:s.map((e,t)=>b(192,$.UNIFORM|$.COPY_DST,`prolong-params-${t}`)),publicationParams:c.map((e,t)=>b(16,$.UNIFORM|$.COPY_DST,`publication-params-${t}`)),admissionParams:c.map((e,t)=>b(16,$.UNIFORM|$.COPY_DST,`admission-params-${t}`)),forceParamsBuffer:b(192,$.UNIFORM|$.COPY_DST,`force-params`),controlBuffer:b(256,$.STORAGE|$.COPY_SRC|$.COPY_DST,`chain-admission`)}:null}))}catch(e){for(let e of y)e.destroy();throw e}let S=new WeakMap,C=new WeakSet,w=0,T=!1;function E(e){return e.mechanicsFieldViews.map(e=>{let n=e.ownerRuntime.stateMutationState(e);if(n.encoding!==1||!Number.isSafeInteger(n.ordinal)||n.ordinal<1||!e.ownerRuntime.isCurrentStateArtifact(e,{mutationOrdinal:n.ordinal,stateEncoding:1})||!L(e.fieldViewBuffer,t))throw TypeError(`Composite mechanics requires current submitted P2G momentum on every native level`);return Object.freeze({field:e,buffer:e.fieldViewBuffer,ordinal:n.ordinal})})}function D(e){let n=S.get(e);if(!n||T||n.arena.execution!==e)return!1;try{return ge(n.transaction,{device:t})===n.authority?(e.correction&&n.p2gProjections.forEach((r,i)=>{if(vt(t,r,{generation:n.transaction.generation,fieldExecution:n.nativeStates[i].field,sourceBuffers:n.transaction.sourceBuffers,dt:e.correction.forceInputs.dt})!==n.p2gOrigins[i])throw TypeError(`Stale chain P2G producer`)}),n.nativeStates.every(({field:e,buffer:t,ordinal:n})=>e.fieldViewBuffer===t&&!t.destroyed&&e.ownerRuntime.isCurrentStateArtifact(e,{mutationOrdinal:n,stateEncoding:1}))&&n.arena.pairs.every(e=>!e.stateBuffer.destroyed&&!e.paramsBuffer.destroyed)&&(!e.correction||[n.arena.correction.controlBuffer,n.arena.correction.forceParamsBuffer,...n.arena.correction.paramsBuffers,...n.arena.correction.publicationParams,...n.arena.correction.admissionParams,...n.arena.correction.nativeBuffers,...n.arena.correction.updatedBuffers].every(e=>!e.destroyed&&L(e,t)))):!1}catch{return!1}}function O(e,{transaction:n,forceInputs:r=null,p2gProjections:i=null,crossTransport:u=null,localLawInputs:p=null}={}){if(T||!e?.beginComputePass||!e?.clearBuffer)throw TypeError(`Composite mechanics requires a live runtime and caller encoder`);let m=ge(n,{device:t});if(m.pairAuthorities.length!==s.length||m.pairAuthorities.some((e,t)=>e.parentFieldView.parentFieldCapacity!==s[t].parentFieldCapacity))throw TypeError(`Composite mechanics capacities must match the exact admitted chain`);let h=E(m),g=r==null?null:dn(r),_=u==null?null:Bn(u,t,n,p);if(_&&!g)throw TypeError(`Cross transport requires the actual chain force interval`);if(_&&!a)throw TypeError(`Cross transport requires inherited mass first moments`);if(g&&(!c||h.some(({field:e},t)=>e.fieldCapacity!==c[t].capacity)))throw TypeError(`Chain force/correction requires exact preallocated native field capacities`);if(g&&(!Array.isArray(i)||i.length!==h.length))throw TypeError(`Chain mechanics requires exact submitted native P2G producers for every level`);let v=g?Object.freeze([...i]):null,y=v?Object.freeze(v.map((e,r)=>vt(t,e,{generation:n.generation,fieldExecution:h[r].field,sourceBuffers:n.sourceBuffers,dt:g.dt}))):null,b=x.find(e=>e.execution==null);if(!b)throw Error(`Composite mechanics arena backpressure`);if(w>=4294967295)throw RangeError(`Composite mechanics generation exhausted`);let D=++w,O=Object.freeze(m.pairAuthorities.map((e,t)=>Object.freeze({schema:rn,parentFieldView:e.parentFieldView,selectedLevel:e.coarseLevel,stateBuffer:b.pairs[t].stateBuffer,layout:s[t],completionOrdinal:D,sourceStateBuffer:t?b.pairs[t-1].stateBuffer:h[0].buffer,nativeStateBuffer:h[t+1].buffer}))),A=g?Object.freeze({schema:cn,p2gProjections:v,forceInputs:g,controlBuffer:b.correction.controlBuffer,updatedPairs:Object.freeze(O.map((e,t)=>Object.freeze({selectedLevel:e.selectedLevel,parentFieldView:e.parentFieldView,stateBuffer:b.correction.updatedBuffers[t],layout:l[t]}))),nativeStates:Object.freeze(h.map(({field:e},t)=>Object.freeze({selectedLevel:e.selectedLevel,fieldView:e,stateBuffer:b.correction.nativeBuffers[t],layout:c[t]})))}):null,j=Object.freeze({schema:rn,ownerRuntime:P,transaction:n,pairs:O,completionOrdinal:D,correction:A,encodedDispatchCount:O.length*3+(g?5+h.length+1+O.length*4:0)+(_?O.length*223+h.length+1:0),gpuBufferCreationCountDuringEncode:0,fullParticleReadbackPerformed:!1,normalHotLoopReadbackFree:!0,get released(){return C.has(j)}}),M={arena:b,authority:m,transaction:n,nativeStates:h,p2gProjections:v,p2gOrigins:y,cross:_,submitted:!1,releasePromise:null};b.execution=j,S.set(j,M);try{_?.encodeMoments(e);let n=globalThis.__ulgForceIndirectFieldConsumers!==!0&&typeof globalThis.GPUDevice==`function`&&t instanceof globalThis.GPUDevice,r=Number(t.limits?.maxComputeWorkgroupsPerDimension)||65535,i=(e,t,i,a)=>{let o=Math.max(1,Math.ceil(Math.max(1,Number(t)||0)/64));n&&o<=r?e.dispatchWorkgroups(o,1,1):e.dispatchWorkgroupsIndirect(i,a)};for(let[n,r]of m.pairAuthorities.entries()){let c=r.parentFieldView,l=b.pairs[n],u=n?m.pairAuthorities[n-1].parentFieldView:null,p=new Uint32Array(32);p.set([+!!n,s[n].parentFieldCapacity,h[n].ordinal,h[n+1].ordinal,D,c.completionOrdinal,(u??r.fineFieldView).completionOrdinal,r.coarseFieldView.completionOrdinal]),p.set(Hn.map(e=>c[e]),8),p.set([n?D:0,u?.parentFieldCapacity??0,r.fineLevel,r.coarseLevel,r.fineFieldView.fieldCapacity,r.coarseFieldView.fieldCapacity],21),p[27]=Number(a),t.queue.writeBuffer(l.paramsBuffer,0,p),e.clearBuffer(l.stateBuffer);let g=[c.parentFieldViewBuffer,u?.parentFieldViewBuffer??h[0].buffer,O[n].sourceStateBuffer,h[n+1].buffer,l.stateBuffer,l.paramsBuffer],_=ee(t,{label:`${o}-pair-${n}-bg`,layout:d,entries:g.map((e,t)=>({binding:t,resource:{buffer:e}}))}),v=e.beginComputePass({label:`${o}-pair-${n}`});v.setBindGroup(0,_),v.setPipeline(f[0]),v.dispatchWorkgroups(1),v.setPipeline(f[1]),i(v,s[n].parentFieldCapacity,c.parentFieldViewBuffer,240),v.setPipeline(f[2]),v.dispatchWorkgroups(1),v.end()}return g&&k(e,j,M,g),j}catch(e){throw M.failed=!0,e.compositeMechanicsExecution=j,e}}function k(e,n,r,i){let{arena:a,authority:s,nativeStates:l}=r,u=a.correction;for(let t of[...u.updatedBuffers,...u.nativeBuffers,u.controlBuffer])e.clearBuffer(t);let d=(e,n)=>ee(t,{label:`${o}-corr-bg`,layout:e.groupLayout,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),f=e=>{let t=new Uint32Array(48);return t[0]=n.completionOrdinal,t[1]=n.completionOrdinal,t[2]=e.parentFieldCapacity,t[3]=e.completionOrdinal,t.set(Hn.map(t=>e[t]),20),t},p=n.pairs.length-1,m=n.pairs[p],h=m.parentFieldView,y=f(h),b=new Float32Array(y.buffer);b[4]=i.dt,b.set(i.gravityMPerS2,5),b.set(i.boxDimsM,8),y[11]=+!!i.wallsEnabled,y[12]=+!!i.contactEnabled,b[13]=i.cflFactor,b[14]=i.wallBarrierElasticStiffnessNPerM,b[15]=i.wallBarrierContactScale,b[16]=i.wallBarrierMinGapM,t.queue.writeBuffer(u.forceParamsBuffer,0,y);let x=globalThis.__ulgForceIndirectFieldConsumers!==!0&&typeof globalThis.GPUDevice==`function`&&t instanceof globalThis.GPUDevice,S=Number(t.limits?.maxComputeWorkgroupsPerDimension)||65535,C=(e,t,n,r)=>{let i=Math.max(1,Math.ceil(Math.max(1,Number(t)||0)/64));x&&i<=S?e.dispatchWorkgroups(i,1,1):e.dispatchWorkgroupsIndirect(n,r)},w=e.beginComputePass({label:`${o}-coarsest-force`});w.setBindGroup(0,d(g,[h.parentFieldViewBuffer,m.stateBuffer,u.updatedBuffers[p],u.forceParamsBuffer]));for(let e=0;e<g.pipelines.length;e++)w.setPipeline(g.pipelines[e]),e===0||e===4?w.dispatchWorkgroups(1):C(w,m.layout.parentFieldCapacity,h.parentFieldViewBuffer,240);w.end();for(let a=p;a>=0;a--){let p=s.pairAuthorities[a],m=p.parentFieldView,h=a?n.pairs[a-1]:null,g=f(m),v=new Float32Array(g.buffer);g[4]=+!!a,g[5]=a?h.layout.parentFieldCapacity:c[0].capacity,g[6]=c[a+1].capacity,g[7]=l[a].ordinal,g[8]=l[a+1].ordinal,g[9]=(h?.parentFieldView??p.fineFieldView).completionOrdinal,g[10]=p.coarseFieldView.completionOrdinal,g[11]=p.fineLevel,g[12]=p.coarseLevel,v[14]=i.dt,v[15]=i.cflFactor,t.queue.writeBuffer(u.paramsBuffers[a],0,g);let y=[m.parentFieldViewBuffer,n.pairs[a].stateBuffer,u.updatedBuffers[a],n.pairs[a].sourceStateBuffer,a?u.updatedBuffers[a-1]:u.nativeBuffers[0],l[a+1].buffer,u.nativeBuffers[a+1],u.paramsBuffers[a]],b=e.beginComputePass({label:`${o}-prolong-${a}`});b.setBindGroup(0,d(_,y));for(let e=0;e<_.pipelines.length;e++)b.setPipeline(_.pipelines[e]),e===0||e===3?b.dispatchWorkgroups(1):C(b,e===1?g[5]:g[6],m.parentFieldViewBuffer,(e===1?64:68)*4);b.end(),r.cross?.encodePair(e,a,a?u.updatedBuffers[a-1]:u.nativeBuffers[0],u.nativeBuffers[a+1],n.pairs[a].stateBuffer,n.pairs[a].sourceStateBuffer,n.completionOrdinal,i)}r.cross?.encodeAdmission(e);let T=u.nativeBuffers.length;for(let e=0;e<T;e+=1)t.queue.writeBuffer(u.admissionParams[e],0,new Uint32Array([e,T,0,0]));let E=e.beginComputePass({label:`${o}-chain-admission`}),D=d(v,[u.nativeBuffers[0],u.nativeBuffers[0],u.controlBuffer,u.admissionParams[0]]);E.setPipeline(v.pipelines[0]),E.setBindGroup(0,D),E.dispatchWorkgroups(1),E.setPipeline(v.pipelines[1]);for(let e=1;e<T;e+=1)E.setBindGroup(0,d(v,[u.nativeBuffers[0],u.nativeBuffers[e],u.controlBuffer,u.admissionParams[e]])),E.dispatchWorkgroups(1);E.setPipeline(v.pipelines[2]),E.setBindGroup(0,D),E.dispatchWorkgroups(1),E.end()}function A(e){let t=S.get(e);if(!D(e)||t.submitted||t.failed)throw TypeError(`Composite submission is stale`);return t.submitted=!0,t.cross?.submitted(),!0}async function j(n,{localLawInputs:r=null,localTransport:i=null}={}){let{runMlsMpmGridUpdateWebGpu:a}=await e(async()=>{let{runMlsMpmGridUpdateWebGpu:e}=await import(`./sphGridUpdateGpuKernel-CR_q47AX.js`);return{runMlsMpmGridUpdateWebGpu:e}},[],import.meta.url),o=S.get(n);if(!D(n)||!o.submitted||!n.correction||o.releasePromise||o.publication)throw TypeError(`Native publication requires an unconsumed submitted chain`);if(r!=null&&(!Array.isArray(r)||r.length!==o.nativeStates.length))throw TypeError(`Chain publication requires one local law declaration per native level`);let s=o.nativeStates.map((e,t)=>yn(r?.[t]??{}));if(o.cross&&s.some((e,t)=>!bn(o.cross.laws[t],e)))throw TypeError(`Cross transport and native publication law inputs differ`);let c=s.length>2?s.find(e=>e.gasPressureMechanicsAuthoritySource!=null):null;if(c&&s.some(e=>e.gasPressureMechanicsAuthoritySource!==c.gasPressureMechanicsAuthoritySource||Math.fround(e.ambientPressurePa)!==Math.fround(c.ambientPressurePa)))throw TypeError(`Multilevel pressure requires one source and ambient pressure on every native level`);for(let[e,t]of s.entries()){if(t.gasPressureMechanicsAuthoritySource==null)continue;let n=o.p2gOrigins[e].inputs;if(!He(o.p2gProjections[e],{productRowsAdvertised:n.residentProductMass!=null,productEventRowCapacity:n.residentProductMassInputProductEventRowCapacity}))throw TypeError(`Chain gas pressure requires the original P2G product-source isolation`)}let l=[];try{s.some(e=>e.phaseVolumeInterfaceTransportRequired)&&(o.localTransport=En(i,t,o.transaction,s.map(e=>e.phaseVolumeInterfaceTransportRequired)));for(let[e,r]of o.nativeStates.entries()){let i=r.field,a=i.ownerRuntime.reserveStateMutation(i,{expectedOrdinal:r.ordinal,expectedEncoding:1,outputEncoding:2,operation:`chain-grid-update-mass-velocity-gradient-submitted`}),c=n.correction.nativeStates[e].stateBuffer,u=n.correction.controlBuffer,d=o.arena.correction.publicationParams[e];l.push({index:e,field:i,mutation:a,device:t,owner:o,execution:n,binding:Object.freeze({mutation:a,proposalBuffer:c,controlBuffer:u,paramsBuffer:d,transportAuthority:o.localTransport?.authorities[e]??null,localLaws:s[e],transaction:o.transaction}),projection:o.p2gProjections[e],proposalBuffer:c,controlBuffer:u,paramsBuffer:d,validate:()=>!T&&o.arena.execution===n&&ge(o.transaction,{device:t})===o.authority&&[n.correction.controlBuffer,...o.arena.correction.nativeBuffers,...o.arena.correction.publicationParams].every(e=>!e.destroyed&&L(e,t))})}}catch(e){for(let e of l)e.field.ownerRuntime.discardStateMutation(e.mutation,{discardedEncoder:!0});throw e}o.publication={status:`active`,next:0};let u=[],d=null;try{c&&(d=Pe(c.gasPressureMechanicsAuthoritySource,{device:t,generation:o.transaction.generation,ambientPressurePa:c.ambientPressurePa}));for(let e of l){let r=Object.freeze({schema:`peercompute.ulg.schroeder-native-publication-stage.v1`});Un.set(r,e),t.queue.writeBuffer(e.paramsBuffer,0,new Uint32Array([n.completionOrdinal,e.index,l.length,1397641265]));let i=await a({...s[e.index],device:t,p2gGridProjection:e.projection,schroederSpatialEpochTransaction:o.transaction,mechanicsFieldMode:`required`,readbackMode:`no-full-readback`,dt:e.projection.dt,gravityMPerS2:[0,0,0],boxDimsM:n.correction.forceInputs.boxDimsM,cflFactor:n.correction.forceInputs.cflFactor,wallBarrierContactScale:0,nativeChainPublication:r});u.push(i),o.publication.next++}o.localTransport?.finish(),d&&Ne(d),o.publication.status=`submitted`;let e=Object.freeze({schema:`peercompute.ulg.schroeder-native-publication.v1`,execution:n,updates:Object.freeze(u),controlBuffer:n.correction.controlBuffer,forceInputs:n.correction.forceInputs}),r=u.map(e=>[`sourceProjection`,`mechanicsFieldViewExecution`,`mechanicsFieldViewBuffer`,`mechanicsFieldMutationInputOrdinal`,`mechanicsFieldMutationOutputOrdinal`,`mechanicsFieldMutationOutputStateEncoding`,`dt`].map(t=>[t,e[t]])),i={device:t,transaction:o.transaction,consumer:null,validate:()=>!T&&!o.releasePromise&&!n.released&&o.arena.execution===n&&o.publication.status===`submitted`&&u.every((e,t)=>r[t].every(([t,n])=>{let r=Object.getOwnPropertyDescriptor(e,t);return r&&Object.hasOwn(r,`value`)&&r.value===n}))&&l.every(e=>e.validate()&&e.field.ownerRuntime.isCurrentStateArtifact(e.field,{mutationOrdinal:e.mutation.outputOrdinal,stateEncoding:2}))};return Wn.set(e,i),o.publication.record=i,e}catch(e){if(o.publication.status=`failed`,d)try{z(d)}catch(t){e.pressureFamilyCleanupError=t}for(let e of l)e.field.ownerRuntime.isStateMutationReservationActive(e.field,e.mutation)&&e.field.ownerRuntime.discardStateMutation(e.mutation,{discardedEncoder:!0});throw e}}function M(e,{discardedEncoder:t=!1}={}){let n=S.get(e);if(!n||n.submitted||t!==!0)throw TypeError(`Composite discard needs an unsubmitted discarded encoder`);return n.arena.execution=null,S.delete(e),C.add(e),!0}function N(e,n=null){let r=S.get(e);if(C.has(e))return Promise.resolve(!0);if(!r?.submitted)return Promise.reject(TypeError(`Composite release requires submitted work`));if(r.publication?.status===`active`)return Promise.reject(TypeError(`Native publication still owns correction storage`));if(r.publication?.record?.consumer===`active`)return Promise.reject(TypeError(`Chain G2P still owns native publication storage`));if(r.releasePromise)return r.releasePromise;let i=n&&typeof n.then==`function`?n:t.queue.onSubmittedWorkDone();return!i||typeof i.then!=`function`?Promise.reject(TypeError(`Composite retirement requires queue completion evidence`)):(r.releasePromise=Promise.resolve(i).then(async()=>(await r.localTransport?.retire(i),await r.cross?.retire(i),r.arena.execution=null,S.delete(e),C.add(e),!0)).catch(e=>{throw r.releasePromise=null,e}),r.releasePromise)}let P=Object.freeze({encode:O,markExecutionSubmitted:A,publishNativeState:j,discardExecution:M,releaseExecutionAfter:N,ownsExecution:D,isExecutionSubmitted:e=>D(e)&&S.get(e).submitted,destroy(){if(x.some(e=>e.execution!=null))throw Error(`Composite mechanics has live executions`);if(!T){for(let e of y)e.destroy();T=!0}}});return P}export{J as S,X as _,er as a,nn as b,bn as c,Be as d,Ve as f,He as g,Dt as h,Qn as i,yn as l,Le as m,$n as n,Vn as o,V as p,tr as r,On as s,Zn as t,Fe as u,St as v,xt as x,Yt as y};
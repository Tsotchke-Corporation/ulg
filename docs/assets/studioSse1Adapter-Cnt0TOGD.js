import{en as e}from"./src-BpwSzdWj.js";import{i as t}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{n,t as r}from"./canonicalMpmEngine-pC07epEx.js";var i=`ulg2.studio-eshkol-sse1-adapter.v1`,a=`peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0`,o=64,s={COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128},c=`
struct AdapterParams {
  particle_count: u32,
  material_count: u32,
  default_cp_j_kgk: f32,
  default_radius_m: f32,
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_solid, k_thermal]
  phase: vec4<f32>,  // [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
  em: vec4<f32>,
  nuc: vec4<f32>,
  nuc2: vec4<f32>,
  pbr0: vec4<f32>,
  pbr1: vec4<f32>,
};

struct UnifiedMpmParticle {
  pos_m: vec4<f32>,
  vel_v0: vec4<f32>,
  f0_j: vec4<f32>,
  f1_ep: vec4<f32>,
  f2_r: vec4<f32>,
  c0_mf: vec4<f32>,
  c1_dm: vec4<f32>,
  c2_t: vec4<f32>,
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> src_state: array<f32>;
@group(0) @binding(2) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read_write> unified_p: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read_write> unified_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read_write> dst_state: array<f32>;
@group(0) @binding(7) var<storage, read_write> dst_mech: array<f32>;
@group(0) @binding(8) var<storage, read> mat_bank: array<UnifiedMatRow>;

@compute @workgroup_size(64)
fn studio_pack_to_unified(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= ap.particle_count) { return; }
  let sb = i * 8u;
  let tb = i * 12u;
  let mb = i * 32u;

  let px = src_state[sb + 0u];
  let py = src_state[sb + 1u];
  let pz = src_state[sb + 2u];
  let mass = src_state[sb + 3u];
  let vx = src_state[sb + 4u];
  let vy = src_state[sb + 5u];
  let vz = src_state[sb + 6u];

  let raw_mat = src_thermo[tb + 0u];
  let mat_u = u32(max(0.0, floor(raw_mat + 0.5))) % max(1u, ap.material_count);

  // If a prior SSE1 burst persisted evolved thermal/plastic/damage state in mechanics
  // continuation tail [28..31] (since Tier-0 preserves thermoBuffer by reference),
  // restore it cleanly so multi-burst thermal quench and plasticity never reset!
  let has_persisted = abs(src_mech[mb + 28u] - 197423.0) < 0.5;
  let temp_k = select(
    max(1.9, src_thermo[tb + 2u]),
    max(1.9, src_mech[mb + 29u]),
    has_persisted
  );
  let liq_frac = select(
    clamp(src_thermo[tb + 5u], 0.0, 1.0),
    clamp(src_mech[mb + 30u], 0.0, 1.0),
    has_persisted
  );
  let packed_ep_dmg = src_mech[mb + 31u];
  let eq_pl = select(0.0, max(0.0, floor(packed_ep_dmg) * 1e-4), has_persisted);
  let dmg = select(0.0, clamp(fract(max(0.0, packed_ep_dmg)), 0.0, 0.999), has_persisted);
  let vis_r = select(ap.default_radius_m, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);

  var p: UnifiedMpmParticle;
  p.pos_m = vec4<f32>(px, py, pz, mass);
  p.vel_v0 = vec4<f32>(vx, vy, vz, v0);
  p.f0_j = vec4<f32>(src_mech[mb + 0u], src_mech[mb + 1u], src_mech[mb + 2u], j_val);
  p.f1_ep = vec4<f32>(src_mech[mb + 3u], src_mech[mb + 4u], src_mech[mb + 5u], eq_pl);
  p.f2_r = vec4<f32>(src_mech[mb + 6u], src_mech[mb + 7u], src_mech[mb + 8u], vis_r);
  p.c0_mf = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 10u], src_mech[mb + 11u], liq_frac);
  p.c1_dm = vec4<f32>(src_mech[mb + 12u], src_mech[mb + 13u], src_mech[mb + 14u], dmg);
  p.c2_t = vec4<f32>(src_mech[mb + 15u], src_mech[mb + 16u], src_mech[mb + 17u], temp_k);
  unified_p[i] = p;

  var m: UnifiedMpmMeta;
  m.mat_id = mat_u;
  m.body_id = 0u;
  m.flags = pinned_flag;
  m.source_elem_idx = 0xffffffffu;
  unified_meta[i] = m;
}

@compute @workgroup_size(64)
fn studio_unpack_from_unified(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= ap.particle_count) { return; }
  let sb = i * 8u;
  let mb = i * 32u;
  let p = unified_p[i];
  let m = unified_meta[i];
  let mat_idx = min(m.mat_id, max(1u, ap.material_count) - 1u);
  let row = mat_bank[mat_idx];
  let cp_mat = select(ap.default_cp_j_kgk, row.thermo.z, row.thermo.z > 1.0);
  let l_fus = max(0.0, row.phase.x);
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);

  dst_state[sb + 0u] = p.pos_m.x;
  dst_state[sb + 1u] = p.pos_m.y;
  dst_state[sb + 2u] = p.pos_m.z;
  dst_state[sb + 3u] = p.pos_m.w;
  dst_state[sb + 4u] = p.vel_v0.x;
  dst_state[sb + 5u] = p.vel_v0.y;
  dst_state[sb + 6u] = p.vel_v0.z;
  // Exact per-material specific enthalpy including Stefan latent heat of fusion
  dst_state[sb + 7u] = max(0.0, p.c2_t.w * cp_mat + melt_f * l_fus);

  // Preserve Studio mechanics tail [20..27] verbatim
  for (var k: u32 = 20u; k < 28u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  dst_mech[mb + 0u] = p.f0_j.x;
  dst_mech[mb + 1u] = p.f0_j.y;
  dst_mech[mb + 2u] = p.f0_j.z;
  dst_mech[mb + 3u] = p.f1_ep.x;
  dst_mech[mb + 4u] = p.f1_ep.y;
  dst_mech[mb + 5u] = p.f1_ep.z;
  dst_mech[mb + 6u] = p.f2_r.x;
  dst_mech[mb + 7u] = p.f2_r.y;
  dst_mech[mb + 8u] = p.f2_r.z;
  dst_mech[mb + 9u] = p.c0_mf.x;
  dst_mech[mb + 10u] = p.c0_mf.y;
  dst_mech[mb + 11u] = p.c0_mf.z;
  dst_mech[mb + 12u] = p.c1_dm.x;
  dst_mech[mb + 13u] = p.c1_dm.y;
  dst_mech[mb + 14u] = p.c1_dm.z;
  dst_mech[mb + 15u] = p.c2_t.x;
  dst_mech[mb + 16u] = p.c2_t.y;
  dst_mech[mb + 17u] = p.c2_t.z;
  dst_mech[mb + 18u] = p.f0_j.w;
  dst_mech[mb + 19u] = p.vel_v0.w;
  // Persist evolved T, melt_f, eq_pl, dmg for seamless multi-burst continuation
  dst_mech[mb + 28u] = 197423.0;
  dst_mech[mb + 29u] = p.c2_t.w;
  dst_mech[mb + 30u] = melt_f;
  dst_mech[mb + 31u] = floor(clamp(p.f1_ep.w, 0.0, 100.0) * 1e4) + clamp(p.c1_dm.w, 0.0, 0.999);
}
`,l=new WeakMap;function u(e){let t=l.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg2-studio-sse1-adapter-wgsl`,code:c}),r=e.createBindGroupLayout({label:`ulg2-studio-sse1-adapter-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]});return t={bgl:r,packPipeline:e.createComputePipeline({label:`ulg2-studio-pack-to-unified`,layout:i,compute:{module:n,entryPoint:`studio_pack_to_unified`}}),unpackPipeline:e.createComputePipeline({label:`ulg2-studio-unpack-from-unified`,layout:i,compute:{module:n,entryPoint:`studio_unpack_from_unified`}})},l.set(e,t),t}function d(){let e=new Float32Array(64);return e[0]=7874,e[1]=17e10,e[2]=82e9,e[3]=25e7,e[4]=1811,e[5]=3134,e[6]=449,e[7]=80.2,e[8]=247e3,e[9]=609e4,e[10]=.005,e[11]=1,e[32]=917,e[33]=22e8,e[34]=35e8,e[35]=15e5,e[36]=273.15,e[37]=373.15,e[38]=2090,e[39]=2.22,e[40]=334e3,e[41]=2257e3,e[42]=.001,e[43]=1,e}function f(e){let t=e.eshkolSse1Options||{};if(t.mpmGrid)return t.mpmGrid;let n=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[1,1,1],r=Number(t.dx??e.gridSpacingM),i=Number.isFinite(r)&&r>0?r:Math.max(n[0],n[1],n[2])/24,a=Math.max(8,Math.min(64,Math.ceil(n[0]/i)+2)),o=Math.max(8,Math.min(64,Math.ceil(n[1]/i)+2)),s=Math.max(8,Math.min(64,Math.ceil(n[2]/i)+2));return{nx:a,ny:o,nz:s,dx:i,dy:i,dz:i,domainMinM:Array.isArray(t.domainMinM)?t.domainMinM:[-.5*a*i,0,-.5*s*i]}}function p(e,t,n){let r=Number.isSafeInteger(e?.physicsTick)?e.physicsTick:Number.isSafeInteger(t?.physicsTick)?t.physicsTick:Number(t?.step)||0,i=Number.isSafeInteger(e?.physicsSubstep)?e.physicsSubstep:Number.isSafeInteger(t?.physicsSubstep)?t.physicsSubstep:0,a=Number.isSafeInteger(e?.storageGeneration)?e.storageGeneration:Number.isSafeInteger(t?.storageGeneration)?t.storageGeneration:0,o=Number.isSafeInteger(e?.committedPositionEpoch)?e.committedPositionEpoch:Number.isSafeInteger(t?.committedPositionEpoch)?t.committedPositionEpoch:0;return{physicsTick:r+n,physicsSubstep:i,storageGeneration:a+1,committedPositionEpoch:o+1,...e?.familyId===void 0?{}:{familyId:e.familyId},...e?.laneId===void 0?{}:{laneId:e.laneId}}}async function m(c={}){let l=c.device;if(!l||typeof l.createBuffer!=`function`)throw TypeError(`[ulg2-studio-sse1] Valid WebGPU GPUDevice is required`);let m=c.sphParticleUpload,h=c.mlsMpmParticleUpload;if(!m?.stateBuffer||!m?.thermoBuffer||!h?.mechanicsBuffer)throw TypeError(`[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required`);let g=c.eshkolSse1Options||{},_=Math.max(1,Math.trunc(Number(c.stepCount)||1));if(_>o)throw RangeError(`[ulg2-studio-sse1] stepCount=${_} exceeds single-encode SSE1 limit (${o}); split into <= 64-substep chunks`);let v=Math.max(1,Math.trunc(Number(m.particleCount??c.sphParticleState?.particleCount??Math.floor(m.stateBuffer.size/32))||1));if(m.stateBuffer.size<v*32)throw RangeError(`[ulg2-studio-sse1] stateBuffer (${m.stateBuffer.size} B) < particleCount*32 (${v*32} B)`);if(m.thermoBuffer.size<v*48)throw RangeError(`[ulg2-studio-sse1] thermoBuffer (${m.thermoBuffer.size} B) < particleCount*48 (${v*48} B)`);if(h.mechanicsBuffer.size<v*128)throw RangeError(`[ulg2-studio-sse1] mechanicsBuffer (${h.mechanicsBuffer.size} B) < particleCount*128 (${v*128} B)`);let y=g.wgslSource||(g.emitterMod&&g.eskSource?r(g.emitterMod,g.eskSource,{target:`sse1`,precision:g.precision===`sf64`?`sf64`:`f32`}):null);if(!y)throw TypeError(`[ulg2-studio-sse1] Supply eshkolSse1Options.wgslSource or { emitterMod, eskSource }`);let b=f(c),x=Number.isFinite(Number(c.dt))&&Number(c.dt)>0?Number(c.dt):1/240,S=c.readbackMode||`no-full-readback`,C=Array.isArray(c.gravityMPerS2)&&Number.isFinite(Number(c.gravityMPerS2[1]))?Number(c.gravityMPerS2[1]):Number.isFinite(Number(g.gravityY))?Number(g.gravityY):-9.81,w=Math.max(32,m.stateBuffer.size),T=Math.max(128,h.mechanicsBuffer.size),E=null,D=null,O=null,k=null,A=null,j=g.materialBuf||null,M=!1,N=null,P=0;try{E=l.createBuffer({label:`ulg2-studio-sse1-next-state`,size:w,usage:s.STORAGE|s.COPY_SRC|s.COPY_DST}),D=l.createBuffer({label:`ulg2-studio-sse1-next-mechanics`,size:T,usage:s.STORAGE|s.COPY_SRC|s.COPY_DST}),t(E,l),t(D,l),O=l.createBuffer({label:`ulg2-studio-sse1-unified-p`,size:v*128,usage:s.STORAGE|s.COPY_SRC|s.COPY_DST}),k=l.createBuffer({label:`ulg2-studio-sse1-unified-meta`,size:v*16,usage:s.STORAGE|s.COPY_SRC|s.COPY_DST});let e=Math.max(1,Math.trunc(Number(g.materialCount)||2));if(!j){let t=g.materialBankFloat32||d();e=Math.max(1,Math.floor(t.length/32)),j=l.createBuffer({label:`ulg2-studio-sse1-materials`,size:t.byteLength,usage:s.STORAGE|s.COPY_DST}),l.queue.writeBuffer(j,0,t),M=!0}A=l.createBuffer({label:`ulg2-studio-sse1-adapter-params`,size:16,usage:s.UNIFORM|s.COPY_DST});let r=new ArrayBuffer(16),i=new Uint32Array(r),a=new Float32Array(r);i[0]=v,i[1]=e,a[2]=Number(g.defaultCpJKgK)||449,a[3]=Math.max(1e-4,Number(g.defaultRadiusM)||b.dx*.45),l.queue.writeBuffer(A,0,r);let o={device:l,label:g.label||`studio-sse1`,mpmCapacity:v,mpmGrid:b,materialBuf:j,mpmMetaBuf:k,mpmParticlesBuf:O,gravityY:C,hasMpm:!0};N=n(o,{mode:`sse1`,wgslSource:y,substeps:_,precision:g.precision===`sf64`?`sf64`:`f32`,repWeight:Number(g.repWeight)||1,syncAosEachStep:!0,enableSparseBrickAtlas:g.enableSparseBrickAtlas!==!1,ambientTempK:Number(g.ambientTempK)||293.15,floorYM:Number.isFinite(g.floorYM)?g.floorYM:b.domainMinM[1],muFriction:Number.isFinite(g.muFriction)?g.muFriction:.35,createSurfaceExtractor:g.createSurfaceExtractor||null,createSparseBrickVolumeDescriptor:g.createSparseBrickVolumeDescriptor||null,hub:g.hub||null});let{bgl:c,packPipeline:f,unpackPipeline:p}=u(l),S=l.createBindGroup({label:`ulg2-studio-sse1-adapter-bg`,layout:c,entries:[{binding:0,resource:{buffer:A}},{binding:1,resource:{buffer:m.stateBuffer}},{binding:2,resource:{buffer:m.thermoBuffer}},{binding:3,resource:{buffer:h.mechanicsBuffer}},{binding:4,resource:{buffer:O}},{binding:5,resource:{buffer:k}},{binding:6,resource:{buffer:E}},{binding:7,resource:{buffer:D}},{binding:8,resource:{buffer:j}}]}),F=Math.ceil(v/64),I=performance.now(),L=l.createCommandEncoder({label:`ulg2-studio-sse1-resident-encoder`});{let e=L.beginComputePass({label:`ulg2-studio-pack-pass`});e.setPipeline(f),e.setBindGroup(0,S),e.dispatchWorkgroups(F),e.end()}N.encode(L,o,x*_,{readTelemetry:!1,extractSurface:g.extractSurface===!0});{let e=L.beginComputePass({label:`ulg2-studio-unpack-pass`});e.setPipeline(p),e.setBindGroup(0,S),e.dispatchWorkgroups(F),e.end()}l.queue.submit([L.finish()]),P=performance.now()-I}catch(e){try{N?.dispose?.()}catch{}try{E?.destroy?.()}catch{}try{D?.destroy?.()}catch{}try{O?.destroy?.()}catch{}try{k?.destroy?.()}catch{}try{A?.destroy?.()}catch{}if(M)try{j?.destroy?.()}catch{}throw e}let F=Math.ceil(b.nx/8),I=Math.ceil(b.ny/8),L=Math.ceil(b.nz/8),R=g.retainOperator&&N.handles?.rt?{brickSize:8,brickDims:[F,I,L],totalBricks:F*I*L,brickDirBuf:N.handles.rt.ulg_gpu_arena_get(N.handles.brickDirH),activeBrickRowsBuf:N.handles.rt.ulg_gpu_arena_get(N.handles.activeBrickRowsH),atlasBuf:N.handles.rt.ulg_gpu_arena_get(N.handles.atlasH),candVoxelsBuf:N.handles.rt.ulg_gpu_arena_get(N.handles.candVoxelsH),candIndirectBuf:N.handles.rt.ulg_gpu_arena_get(N.handles.candIndirectH)}:null,z=`self-on-submitted-work-done`,B=0;if(!g.retainOperator){let e=!1,t=()=>{if(!e){e=!0;try{N.dispose()}catch{}try{O.destroy()}catch{}try{k.destroy()}catch{}try{A.destroy()}catch{}if(M)try{j.destroy()}catch{}}};if(typeof c.registerFusedSubmittedCleanup==`function`){let e=c.registerFusedSubmittedCleanup({schema:a,device:l,scope:`fused-resident-sequence-temporaries`,cleanup:t});e===!0||e?.accepted===!0?(z=`caller-terminal-fence`,B=1):l.queue.onSubmittedWorkDone().then(t,t)}else l.queue.onSubmittedWorkDone().then(t,t)}let V=p(m,c.sphParticleState,_),H=m.phaseCarrierPlan??c.sphParticleState?.phaseCarrierPlan??h.phaseCarrierPlan??c.mlsMpmParticleState?.phaseCarrierPlan??null,U=!!(c.deferContinuationOwnershipTransfer===!0&&m.identityBuffer),W={sphParticleUpload:{...m,...V,stateBuffer:E,thermoBuffer:m.thermoBuffer,identityBuffer:m.identityBuffer,...U?{ownsIdentityBuffer:!1,identityOwnership:`deferred-source-to-continuation-transfer`}:{},...H?{phaseCarrierPlan:H}:{}},mlsMpmParticleUpload:{...h,...V,mechanicsBuffer:D,...H?{phaseCarrierPlan:H}:{}}},G={...c.sphParticleState||{},...V,step:V.physicsTick,particleCount:v,...H?{phaseCarrierPlan:H}:{}},K={...c.mlsMpmParticleState||{},...V,step:V.physicsTick,particleCount:v,...H?{phaseCarrierPlan:H}:{}},q={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence.v0`,status:`fused-resident-sequence-executed`,engineBackend:`eshkol-sse1`,adapterSchema:i,precision:g.precision===`sf64`?`sf64`:`f32`,repWeight:Number(g.repWeight)||1,stepCount:_,internalPositionSubstepCount:_,storageGenerationDelta:1,committedPositionEpochDelta:1,physicsTickDelta:_,submissionMode:`single-terminal-submission`,commandSubmissionCount:1,submissionStepCounts:[_],maxSubstepsPerSubmission:null,presentationBoundaryCount:0,presentationBoundaryCompletedCount:0,presentationBoundaryFailureCount:0,presentationQosHostQueueFenceCount:0,logicalAuthorityPublicationCount:1,intermediateAuthorityPublicationCount:0,continuationOwnershipTransferDeferred:U,submittedCleanupOwnership:z,submittedCleanupRegistrationCount:B,terminalLineageIdentity:V},J={status:`fused-resident-sequence-preflight-ready`,sequenceRunnable:!0,exactTerminalLineageReady:!0,blockers:[],sidecarBlockers:[],engineBackend:`eshkol-sse1`},Y={backend:`eshkol-sse1`,stepCount:_,nextParticleUploads:W,nextParticleBufferMode:`resident-gpu-only`,readbackMode:S,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0,submitWallMs:P,fusedResidentSequence:q,...g.retainOperator?{eshkolSse1Operator:N,sparseBrickDescriptor:R}:{}};return{schema:e,backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,status:`resident-steps-executed`,stageGpuMs:null,gpuTimestampProfile:{status:`not-requested`},stepCount:_,completedStepCount:_,compactSummaryMode:c.compactSummaryMode||`none`,compactSummaryScope:c.compactSummaryScope||`full`,activeGridDispatchPlanRefreshMode:c.activeGridDispatchPlanRefreshMode||`none`,retainIntermediateSteps:!!c.retainIntermediateSteps,retainedIntermediateStepCount:0,retainedSteps:[],finalStep:Y,stepSummaries:[],nextSphParticleState:G,nextMlsMpmParticleState:K,nextParticleUploads:W,nextResidentProductMass:null,nextParticleBufferMode:`resident-gpu-only`,readbackMode:S,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0,renderStateReadbackAvailable:!1,fusedResidentSequence:q,fusedResidentSequencePreflight:J,gpuAuthoritativeState:!0,...g.retainOperator?{eshkolSse1Operator:N,sparseBrickDescriptor:R}:{}}}export{m as i,a as n,d as r,i as t};
import{r as e}from"./chunk-QTnfLwEv.js";import{At as t,ai as n,ii as r,qc as i}from"./src-B8N66L30.js";import{Mt as a,lt as o}from"./schroederSpatialMechanicsFieldView-BjyFDLz8.js";import{Pn as s,cn as c,ln as l,s as u,un as d,y as f,zn as p}from"./sphGpuBuffers-DRpuPoWI.js";import{I as m,J as h,L as g,M as _,V as v,Z as ee,_ as y,b,j as x,v as S,x as C,y as w}from"./sphPhaseCarrierTransferGpu-CibtJQys.js";import{c as T,l as E,o as D}from"./webgpuComputeLayout-BsXzVqBb.js";import{i as O}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{m as k,y as A}from"./sphExactThermalEnergyWgsl-BKZNwcHJ.js";import{n as j}from"./sphGpuReadbackTelemetry-C5LssH1n.js";import{H as M,V as te,h as ne,v as N,x as re}from"./sphMlsMpmGpuStep-LatwsCGh.js";const P={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256};function ie(e){let t=`// === MODULE: `,n=e.indexOf(t);if(n<0)throw Error(`[ulg2-mpm] Emitted WGSL missing module markers`);let r=e.slice(0,n),i=e.slice(n).split(t).filter(Boolean),a=Object.create(null);for(let e of i){let t=e.indexOf(`
`),n=e.slice(0,t).replace(/\s*===\s*$/,``).trim();a[n]=`${r}\n${e.slice(t+1)}`}return a}function F(e,t={}){let n=e.device,r=t.wgslSource;if(!r||typeof r!=`string`)throw TypeError(`[ulg2-mpm] options.wgslSource (emitted by eshkol_mpm_emitter) is required`);let i=Math.max(1,Math.trunc(Number(e.mpmCapacity)||0)),a=Math.trunc(Number(e.mpmGrid?.nx)||0),o=Math.trunc(Number(e.mpmGrid?.ny)||0),s=Math.trunc(Number(e.mpmGrid?.nz)||0);if(a<4||o<4||s<4)throw RangeError(`[ulg2-mpm] ERR_GRID_DIMS: grid dimensions (${a}x${o}x${s}) must each be >= 4`);let u=a*o*s;if(!Number.isSafeInteger(u)||u<=0||u>262144)throw RangeError(`[ulg2-mpm] ERR_CAPACITY: grid nodeCount ${u} exceeds 2-level scan limit 262144`);let f={substeps:Math.max(1,Math.min(64,Math.trunc(Number(t.substeps)||20))),massRefKg:Math.max(1e-4,Number(t.massRefKg)||10),floorYM:Number.isFinite(t.floorYM)?t.floorYM:e.mpmGrid.domainMinM[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.45,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):0,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):300,precision:t.precision===`sf64`?`sf64`:`f32`,syncAosEachStep:t.syncAosEachStep!==!1},p=A(n,{hub:t.hub||null}),m=ie(r),h=[],g=(e,t,n)=>{let r=p.ulg_gpu_arena_alloc(e,t,n);return h.push(r),r},_=P.STORAGE|P.COPY_SRC|P.COPY_DST,v=Math.min(u,i),ee=f.precision===`sf64`?48:32,y=Math.max(1,Math.ceil(i/256)),b=g(224,P.UNIFORM|P.COPY_DST,`ulg2-mpm-params`),x=g(9*i*16,_,`ulg2-mpm-p-soa`),S=g(2*u*16,_,`ulg2-mpm-grid-out`),C=g(u*4,_,`ulg2-mpm-cell-counts`),w=g(u*4,_,`ulg2-mpm-cell-offsets`),T=g(u*4,_,`ulg2-mpm-cell-cursors`),E=g(u*8,_,`ulg2-mpm-cell-span`),D=g(512*4,_,`ulg2-mpm-block-sums`),O=g(i*4,_,`ulg2-mpm-sorted-pidx`),k=g(16,_|P.INDIRECT,`ulg2-mpm-active-meta`),j=g(v*4,_,`ulg2-mpm-active-cids`),M=g(u*4,_,`ulg2-mpm-cell-active-id`),te=g(v*27*ee,_,`ulg2-mpm-cell-corners`),ne=g(y*3*16,_,`ulg2-mpm-red-partials`),N=g(48,P.STORAGE|P.COPY_SRC,`ulg2-mpm-metrics`),re=g(48,P.MAP_READ|P.COPY_DST,`ulg2-mpm-metrics-read`),F=e.materialBuf||e.materialsBuf,I=p.ulg_gpu_arena_wrap(F,`world.materialBuf`),ae=Math.max(1,Math.floor((Number(F?.size)||128)/128)),oe=p.ulg_gpu_arena_wrap(e.mpmMetaBuf,`world.mpmMetaBuf`),se=e.mpmParticlesBuf?p.ulg_gpu_arena_wrap(e.mpmParticlesBuf,`world.mpmParticlesBuf`):null,L=se?p.ulg_gpu_pipeline_compile(m.aos_soa_bridge,`mpm_import_aos`):null,R=se?p.ulg_gpu_pipeline_compile(m.soa_to_aos,`mpm_export_aos`):null,z=p.ulg_gpu_pipeline_compile(m.bin_count,`mpm_bin_clear`),B=p.ulg_gpu_pipeline_compile(m.bin_count,`mpm_bin_count`),ce=p.ulg_gpu_pipeline_compile(m.prefix_scan,`mpm_scan_blocks`),le=p.ulg_gpu_pipeline_compile(m.prefix_scan,`mpm_scan_block_sums`),ue=p.ulg_gpu_pipeline_compile(m.prefix_scan,`mpm_scan_add_offsets`),V=p.ulg_gpu_pipeline_compile(m.bin_scatter,`mpm_bin_scatter_idx`),H=p.ulg_gpu_pipeline_compile(m.cell_sort,`mpm_cell_sort_idx`),de=p.ulg_gpu_pipeline_compile(m.cell_reduce_p2g,`mpm_cell_reduce_p2g`),U=p.ulg_gpu_pipeline_compile(m.node_collect_update,`mpm_node_collect_update`),fe=p.ulg_gpu_pipeline_compile(m.g2p_svd,`mpm_g2p_svd`),pe=p.ulg_gpu_pipeline_compile(m.reduce_pass1,`mpm_reduce_pass1`),me=p.ulg_gpu_pipeline_compile(m.reduce_pass2,`mpm_reduce_pass2`),he=L?p.ulg_gpu_bind_group_create(L,[[0,b],[1,se],[2,x]]):null,ge=R?p.ulg_gpu_bind_group_create(R,[[0,b],[1,x],[2,se]]):null,W=p.ulg_gpu_bind_group_create(z,[[0,b],[2,C],[3,O],[4,k],[6,M]]),_e=p.ulg_gpu_bind_group_create(B,[[0,b],[1,x],[2,C],[4,k],[5,j],[6,M]]),G=p.ulg_gpu_bind_group_create(ce,[[0,b],[1,C],[2,w],[3,D]]),K=p.ulg_gpu_bind_group_create(le,[[0,b],[3,D]]),ve=p.ulg_gpu_bind_group_create(ue,[[0,b],[1,C],[2,w],[3,D],[4,T],[5,E]]),ye=p.ulg_gpu_bind_group_create(V,[[0,b],[1,x],[2,T],[3,O]]),q=p.ulg_gpu_bind_group_create(H,[[0,b],[1,k],[2,j],[3,E],[4,O]]),be=p.ulg_gpu_bind_group_create(de,[[0,b],[1,I],[2,oe],[3,j],[4,E],[5,O],[6,x],[7,te]]),xe=p.ulg_gpu_bind_group_create(U,[[0,b],[1,M],[2,te],[3,S]]),Se=p.ulg_gpu_bind_group_create(fe,[[0,b],[1,I],[2,oe],[3,O],[4,S],[5,x]]),J=p.ulg_gpu_bind_group_create(pe,[[0,b],[1,x],[2,ne]]),Ce=p.ulg_gpu_bind_group_create(me,[[0,b],[1,ne],[2,N]]),we=new ArrayBuffer(224),Te=new Uint32Array(we),Y=new Float32Array(we),Ee=!!t.preloadedSoa,De=!1,Oe=!1,ke=!1,Ae={backend:`eshkol-v2`,precision:f.precision,hasReadback:!1,activeCount:0,moltenCount:0,fracturedCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,momentumKgMS:[0,0,0]};function X(t){let n=Math.max(1e-6,Number(t)||1/60)/f.substeps;Te[0]=a,Te[1]=o,Te[2]=s,Te[3]=u,Te[4]=i,Te[5]=e.solidElemCount||0,Te[6]=0,Te[7]=0,Y[8]=e.mpmGrid.domainMinM[0],Y[9]=e.mpmGrid.domainMinM[1],Y[10]=e.mpmGrid.domainMinM[2],Y[11]=n,Y[12]=e.mpmGrid.dx,Y[13]=e.mpmGrid.dy,Y[14]=e.mpmGrid.dz,Y[15]=Number.isFinite(e.gravityY)?e.gravityY:-9.81,Y[16]=f.massRefKg,Y[17]=f.floorYM,Y[18]=f.muFriction,Y[19]=f.velDragS1,Y[27]=f.ambientTempK,Te[39]=ae,p.ulg_gpu_arena_write(b,we),De=!0}let Z=Math.max(1,Math.ceil(i/64)),Q=Math.max(1,Math.ceil(u/64)),je=Math.max(Z,Q),Me=Math.max(1,Math.ceil(u/512)),Ne=Math.max(1,Math.ceil(v/64)),Pe=Math.max(1,Math.ceil(a/4)),Fe=Math.max(1,Math.ceil(o/4)),Ie=Math.max(1,Math.ceil(s/4)),Le=Object.freeze(Array.isArray(t.after)?[...t.after]:[]),Re=Object.freeze({id:`unified-mlsmpm-continuum`,lawNodeId:`law:unified-mlsmpm-continuum:eshkol-v2`,spatialAuthority:d.CANONICAL_SS_EPOCH,adapterMode:c.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`,`op-out:unified-mlsmpm-continuum`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`p_soa.vel_v0.w`,jLane:`p_soa.f0_j.w`}),conservedQuantities:Object.freeze([`mass`,`momentum`,`energy`]),validityDomain:Object.freeze({schroederChartAnchored:!0,zeroCasDeterministic:!0,precision:f.precision}),fallbackPolicy:l.DORMANT_SKIP,after:Le,backend:`eshkol-v2`,precision:f.precision,handles:Object.freeze({pSoaH:x,gridOutH:S,activeMetaH:k,cellCornersH:te,metricsH:N,rt:p}),isActive:e=>!!(e&&e.hasMpm&&e.mpmCapacity>0),setParams(e={}){!e||typeof e!=`object`||(e.substeps!==void 0&&Number.isFinite(Number(e.substeps))&&(f.substeps=Math.max(1,Math.min(64,Math.trunc(Number(e.substeps))))),e.massRefKg!==void 0&&Number.isFinite(Number(e.massRefKg))&&(f.massRefKg=Math.max(1e-4,Number(e.massRefKg))),e.floorYM!==void 0&&Number.isFinite(Number(e.floorYM))&&(f.floorYM=Number(e.floorYM)),e.muFriction!==void 0&&Number.isFinite(Number(e.muFriction))&&(f.muFriction=Math.max(0,Number(e.muFriction))),e.velDragS1!==void 0&&Number.isFinite(Number(e.velDragS1))&&(f.velDragS1=Math.max(0,Number(e.velDragS1))),e.ambientTempK!==void 0&&Number.isFinite(Number(e.ambientTempK))&&(f.ambientTempK=Math.max(1.9,Number(e.ambientTempK))))},prepareStep(e,t){Oe||X(t)},encodeStep(e,t,n,r={}){return Re.encode(e,t,n,r)},encode(e,t,n,{readTelemetry:r=!1}={}){if(Oe||i<=0||t&&t.hasMpm===!1)return null;De||X(n);let a=p.ulg_gpu_encoder_wrap(e),o=[];!Ee&&L&&he&&(o.push([L,he,Z,1,1]),Ee=!0);for(let e=0;e<f.substeps;e+=1)o.push([z,W,je,1,1]),o.push([B,_e,Z,1,1]),o.push([ce,G,Me,1,1]),o.push([le,K,1,1,1]),o.push([ue,ve,Me,1,1]),o.push([V,ye,Z,1,1]),o.push([H,q,Ne,1,1]),o.push({indirect:!0,pipeH:de,bgH:be,indirectBufH:k,offsetBytes:0}),o.push([U,xe,Pe,Fe,Ie]),o.push([fe,Se,Z,1,1]);f.syncAosEachStep&&R&&ge&&o.push([R,ge,Z,1,1]);let s=p.ulg_gpu_arena_get(re),c=!!(r&&!ke&&s.mapState===`unmapped`);return c&&(o.push([pe,J,y,1,1]),o.push([me,Ce,1,1,1])),p.ulg_gpu_dispatch_pass(a,o,`ulg2-eshkol-mpm-v2-batch`),p.ulg_gpu_encoder_release(a),c?(ke=!0,e.copyBufferToBuffer(p.ulg_gpu_arena_get(N),0,s,0,48),async()=>{try{if(Oe)return Ae;if(await s.mapAsync(1),Oe){try{s.unmap()}catch{}return Ae}let e=new Float32Array(s.getMappedRange().slice(0));return s.unmap(),Ae={backend:`eshkol-v2`,precision:f.precision,hasReadback:!0,activeCount:Math.round(e[0]),totalMassKg:e[1],kineticEnergyJ:e[2],maxTempK:e[3],momentumKgMS:[e[4],e[5],e[6]],moltenMassKg:e[7],moltenCount:Math.round(e[8]),fracturedCount:Math.round(e[9]),maxDamage:e[10],maxEqPlastic:e[11]},Ae}catch{try{s.mapState===`mapped`&&s.unmap()}catch{}return Ae}finally{ke=!1}}):null},getTelemetry:()=>({...Ae}),dispose(){Oe||(Oe=!0,p.ulg_gpu_destroy_owned(h))}});return Re}function I({hub:e,world:t,wgslSource:n,options:r={}}){let i=F(t,{...r,hub:e,wgslSource:n}),a=`ulg2.eshkol.mlsmpm.step`;return e&&typeof e.registerResidentStageExecutor==`function`&&e.registerResidentStageExecutor(a,({encoder:e,dt:n,readTelemetry:r=!1})=>(i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r}))),{stageId:a,operator:i,runStage({encoder:e,dt:n,readTelemetry:r=!1}){return i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r})},dispose(){i.dispose()}}}const ae=Object.freeze({POINTS:`points`,AABB_BODIES:`aabb-bodies`,AABB_SUBS:`aabb-subs`}),oe=Object.freeze({ALWAYS:0,POS_W_GT_ZERO:1,HYBRID_BODY_INTACT:2,WORKSHOP_BODY_INTACT:3,WORKSHOP_SUB_INTACT:4}),se=512*512,L=Object.freeze({COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),R=`
struct SsDirBuildParams {
  entity_count: u32,
  entity_capacity: u32,
  max_unique_cells: u32,
  max_members: u32,

  tile_nx: u32,
  tile_ny: u32,
  tile_nz: u32,
  tile_cell_count: u32,

  tile_min_x: i32,
  tile_min_y: i32,
  tile_min_z: i32,
  level: i32,

  chart_id: u32,
  generation_id: u32,
  ingestion_mode: u32,   // 0=points, 1=aabb-bodies, 2=aabb-subs
  active_filter: u32,    // SS_ACTIVE_FILTER

  entity_stride_f32: u32,
  pos_offset_f32: u32,
  keys_offset_words: u32,
  offsets_offset_words: u32,

  members_offset_words: u32,
  entity_to_cell_offset_words: u32,
  aux_offset_words: u32,
  tile_lut_offset_words: u32,

  total_dir_words: u32,
  scan_blocks: u32,
  pad0: u32,
  pad1: u32,

  chart_origin_dx: vec4<f32>, // xyz = chart origin (m), w = dx (m)
  inv_dx_aabb: vec4<f32>,     // x = 1/dx, y = aabb_pad_m (ghat + margin), z = radius_scale, w = body_stride_f32
};

const SS_DIR_MAGIC: u32 = ${o}u;
const SS_TILE_AUX_MAGIC: u32 = 1397969969u;
const SS_DIR_INVALID: u32 = 0xffffffffu;

fn ss_signed_order(v: i32) -> u32 {
  return bitcast<u32>(v) ^ 0x80000000u;
}

fn ss_tile_idx_from_rel(rel: vec3<i32>, p: SsDirBuildParams) -> u32 {
  // Exact lexicographic (cx, cy, cz) order -> sorted SSE1 u32x5 keys with ZERO radix sort!
  return (u32(rel.x) * p.tile_ny + u32(rel.y)) * p.tile_nz + u32(rel.z);
}

fn ss_pos_to_rel(pos: vec3<f32>, p: SsDirBuildParams) -> vec3<i32> {
  let c = vec3<i32>(floor((pos - p.chart_origin_dx.xyz) * p.inv_dx_aabb.x));
  let tmin = vec3<i32>(p.tile_min_x, p.tile_min_y, p.tile_min_z);
  let max_rel = vec3<i32>(i32(p.tile_nx) - 1, i32(p.tile_ny) - 1, i32(p.tile_nz) - 1);
  return clamp(c - tmin, vec3<i32>(0), max_rel);
}

fn ss_quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// Compute entity center + bounding radius + active flag directly from canonical entity buffers.
// Binds raw array<u32> (never array<f32>) so integer fields like MeshSubDesc.bodyIdx
// are loaded bit-exactly with ZERO subnormal float flush-to-zero (FTZ/DAZ) corruption on Vulkan/Metal!
// Returns vec4(cx, cy, cz, radius_or_neg_inactive): w < 0 means inactive/skip!
fn ss_extract_entity_sphere(
  idx: u32,
  p: SsDirBuildParams,
  entities: ptr<storage, array<u32>, read>,
  aux_bodies: ptr<storage, array<u32>, read>
) -> vec4<f32> {
  if (p.ingestion_mode == 0u) {
    let base = idx * p.entity_stride_f32 + p.pos_offset_f32;
    let px = bitcast<f32>((*entities)[base + 0u]);
    let py = bitcast<f32>((*entities)[base + 1u]);
    let pz = bitcast<f32>((*entities)[base + 2u]);
    let pw = bitcast<f32>((*entities)[base + 3u]);
    if (!(px == px && py == py && pz == pz)) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    if (p.active_filter == 1u && !(pw > 0.0)) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    return vec4<f32>(px, py, pz, 0.0);
  }
  if (p.ingestion_mode == 1u) {
    // HybridBody or WorkshopBody (32 words):
    // [0..3] = pos_m (xyz=COM, w=mass), [19] = bound_r, [21] = shape_id (Hybrid), [25] = intact_frac, [26] = render_scale (Hybrid)
    let base = idx * p.entity_stride_f32;
    let intact = bitcast<f32>((*entities)[base + 25u]);
    if (p.active_filter == 2u && intact <= 0.05) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    if (p.active_filter == 3u && intact < 0.05) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    let px = bitcast<f32>((*entities)[base + 0u]);
    let py = bitcast<f32>((*entities)[base + 1u]);
    let pz = bitcast<f32>((*entities)[base + 2u]);
    if (!(px == px && py == py && pz == pz)) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    var r = max(0.05, bitcast<f32>((*entities)[base + 19u]));
    if (p.active_filter == 2u) {
      // Exact HybridBody visual bound radius matching ppfContactSolverGpu bit-for-bit!
      let sid = u32(round(bitcast<f32>((*entities)[base + 21u])));
      let erode = pow(max(0.0, clamp(intact, 0.25, 1.0)), 0.3333);
      let s = max(0.02, bitcast<f32>((*entities)[base + 26u]) * erode);
      if (sid == 0u) { r = s * 1.7321; }
      else if (sid == 1u) { r = s * 1.4143; }
      else if (sid == 2u) { r = s; }
      else if (sid == 3u) { r = s * 2.13; }
      else if (sid >= 4u && sid <= 9u) { r = s * 2.06; }
      else { r = max(bitcast<f32>((*entities)[base + 19u]), s); }
    }
    return vec4<f32>(px, py, pz, r * p.inv_dx_aabb.z + p.inv_dx_aabb.y);
  }
  // ingestion_mode == 2u: Workshop MeshSubDesc (16 words = 64 B) + WorkshopBody (32 words = 128 B)
  // MeshSubDesc layout:
  //   [0..3] counts (x=vOff, y=vCnt, z=tOff, w=tCnt) [u32]
  //   [4..7] edge_meta (x=eOff, y=eCnt, z=bodyIdx, w=matIdx) [u32]
  //   [8..11] sphere_b (xyz = local center in body frame, w = bounding radius) [f32]
  let sbase = idx * 16u;
  let bi = (*entities)[sbase + 6u];
  let b_stride = max(32u, u32(round(p.inv_dx_aabb.w)));
  let bbase = bi * b_stride;
  let intact = bitcast<f32>((*aux_bodies)[bbase + 25u]);
  if (p.active_filter == 4u && intact < 0.05) {
    return vec4<f32>(0.0, 0.0, 0.0, -1.0);
  }
  let bpos = vec3<f32>(
    bitcast<f32>((*aux_bodies)[bbase + 0u]),
    bitcast<f32>((*aux_bodies)[bbase + 1u]),
    bitcast<f32>((*aux_bodies)[bbase + 2u])
  );
  let bquat = vec4<f32>(
    bitcast<f32>((*aux_bodies)[bbase + 4u]),
    bitcast<f32>((*aux_bodies)[bbase + 5u]),
    bitcast<f32>((*aux_bodies)[bbase + 6u]),
    bitcast<f32>((*aux_bodies)[bbase + 7u])
  );
  let lc = vec3<f32>(
    bitcast<f32>((*entities)[sbase + 8u]),
    bitcast<f32>((*entities)[sbase + 9u]),
    bitcast<f32>((*entities)[sbase + 10u])
  );
  let lr = max(0.01, bitcast<f32>((*entities)[sbase + 11u]));
  let wc = bpos + ss_quat_rot(bquat, lc);
  if (!(wc.x == wc.x && wc.y == wc.y && wc.z == wc.z)) {
    return vec4<f32>(0.0, 0.0, 0.0, -1.0);
  }
  return vec4<f32>(wc, lr * p.inv_dx_aabb.z + p.inv_dx_aabb.y);
}
`,z=`
${R}

@group(0) @binding(0) var<uniform> p: SsDirBuildParams;
@group(0) @binding(1) var<storage, read> entities: array<u32>;
@group(0) @binding(2) var<storage, read> aux_bodies: array<u32>;
@group(0) @binding(3) var<storage, read_write> tile_counts: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> tile_nonempty: array<atomic<u32>>;

@compute @workgroup_size(64)
fn ss_dir_clear_tiles(@builtin(global_invocation_id) gid: vec3<u32>) {
  let t = gid.x;
  if (t < p.tile_cell_count + 1u) {
    atomicStore(&tile_counts[t], 0u);
    atomicStore(&tile_nonempty[t], 0u);
  }
}

@compute @workgroup_size(64)
fn ss_dir_count_entities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= p.entity_count) { return; }
  let sp = ss_extract_entity_sphere(i, p, &entities, &aux_bodies);
  if (sp.w < 0.0) { return; }

  if (p.ingestion_mode == 0u) {
    let rel = ss_pos_to_rel(sp.xyz, p);
    let t = ss_tile_idx_from_rel(rel, p);
    atomicAdd(&tile_counts[t], 1u);
    atomicStore(&tile_nonempty[t], 1u);
    return;
  }

  let r = sp.w;
  let rmin = ss_pos_to_rel(sp.xyz - vec3<f32>(r), p);
  let rmax = min(ss_pos_to_rel(sp.xyz + vec3<f32>(r), p), rmin + vec3<i32>(1));
  for (var rx = rmin.x; rx <= rmax.x; rx = rx + 1) {
    for (var ry = rmin.y; ry <= rmax.y; ry = ry + 1) {
      for (var rz = rmin.z; rz <= rmax.z; rz = rz + 1) {
        let t = ss_tile_idx_from_rel(vec3<i32>(rx, ry, rz), p);
        atomicAdd(&tile_counts[t], 1u);
        atomicStore(&tile_nonempty[t], 1u);
      }
    }
  }
}
`,B=`
${R}

@group(0) @binding(0) var<uniform> p: SsDirBuildParams;
@group(0) @binding(1) var<storage, read> in_counts: array<u32>;
@group(0) @binding(2) var<storage, read> in_nonempty: array<u32>;
@group(0) @binding(3) var<storage, read_write> out_offsets: array<u32>;
@group(0) @binding(4) var<storage, read_write> out_ranks: array<u32>;
@group(0) @binding(5) var<storage, read_write> block_sums: array<vec2<u32>>;
@group(0) @binding(6) var<storage, read_write> tile_cursors: array<atomic<u32>>;

var<workgroup> sh_a: array<u32, 512>;
var<workgroup> sh_b: array<u32, 512>;

@compute @workgroup_size(256)
fn ss_dir_scan_local(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = p.tile_cell_count + 1u;
  let i0 = base + tid;
  let i1 = base + tid + 256u;

  sh_a[tid] = select(0u, in_counts[i0], i0 < total);
  sh_a[tid + 256u] = select(0u, in_counts[i1], i1 < total);
  sh_b[tid] = select(0u, in_nonempty[i0], i0 < total);
  sh_b[tid + 256u] = select(0u, in_nonempty[i1], i1 < total);

  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      sh_a[bi] = sh_a[bi] + sh_a[ai];
      sh_b[bi] = sh_b[bi] + sh_b[ai];
    }
    offset = offset << 1u;
  }
  if (tid == 0u) {
    block_sums[wid.x] = vec2<u32>(sh_a[511], sh_b[511]);
    sh_a[511] = 0u;
    sh_b[511] = 0u;
  }
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let ta = sh_a[ai]; sh_a[ai] = sh_a[bi]; sh_a[bi] = sh_a[bi] + ta;
      let tb = sh_b[ai]; sh_b[ai] = sh_b[bi]; sh_b[bi] = sh_b[bi] + tb;
    }
  }
  workgroupBarrier();

  if (i0 < total) {
    out_offsets[i0] = sh_a[tid];
    out_ranks[i0] = sh_b[tid];
  }
  if (i1 < total) {
    out_offsets[i1] = sh_a[tid + 256u];
    out_ranks[i1] = sh_b[tid + 256u];
  }
}

@compute @workgroup_size(256)
fn ss_dir_scan_blocks(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let nb = p.scan_blocks;
  let b0 = select(vec2<u32>(0u), block_sums[tid], tid < nb);
  let b1 = select(vec2<u32>(0u), block_sums[tid + 256u], tid + 256u < nb);
  sh_a[tid] = b0.x;
  sh_a[tid + 256u] = b1.x;
  sh_b[tid] = b0.y;
  sh_b[tid + 256u] = b1.y;

  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      sh_a[bi] = sh_a[bi] + sh_a[ai];
      sh_b[bi] = sh_b[bi] + sh_b[ai];
    }
    offset = offset << 1u;
  }
  if (tid == 0u) {
    sh_a[511] = 0u;
    sh_b[511] = 0u;
  }
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let ta = sh_a[ai]; sh_a[ai] = sh_a[bi]; sh_a[bi] = sh_a[bi] + ta;
      let tb = sh_b[ai]; sh_b[ai] = sh_b[bi]; sh_b[bi] = sh_b[bi] + tb;
    }
  }
  workgroupBarrier();

  if (tid < nb) { block_sums[tid] = vec2<u32>(sh_a[tid], sh_b[tid]); }
  if (tid + 256u < nb) { block_sums[tid + 256u] = vec2<u32>(sh_a[tid + 256u], sh_b[tid + 256u]); }
}

@compute @workgroup_size(256)
fn ss_dir_scan_add(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = p.tile_cell_count + 1u;
  let add = block_sums[wid.x];
  let i0 = base + tid;
  let i1 = base + tid + 256u;
  if (i0 < total) {
    let v0 = out_offsets[i0] + add.x;
    out_offsets[i0] = v0;
    out_ranks[i0] = out_ranks[i0] + add.y;
    atomicStore(&tile_cursors[i0], v0);
  }
  if (i1 < total) {
    let v1 = out_offsets[i1] + add.x;
    out_offsets[i1] = v1;
    out_ranks[i1] = out_ranks[i1] + add.y;
    atomicStore(&tile_cursors[i1], v1);
  }
}
`,ce=`
${R}

@group(0) @binding(0) var<uniform> p: SsDirBuildParams;
@group(0) @binding(1) var<storage, read> tile_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> out_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> out_ranks: array<u32>;
@group(0) @binding(4) var<storage, read> block_sums: array<vec2<u32>>;
@group(0) @binding(5) var<storage, read_write> tile_cursors: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> ss_dir: array<u32>;

fn ss_dir_finalize_tile(t: u32, add: vec2<u32>) {
  let total_tiles = p.tile_cell_count;
  if (t > total_tiles) { return; }

  let off = out_offsets[t] + add.x;
  let rnk = out_ranks[t] + add.y;
  out_offsets[t] = off;
  out_ranks[t] = rnk;
  atomicStore(&tile_cursors[t], off);

  // The sentinel thread (t == total_tiles) holds the exact global totals
  // without an extra GPU barrier and writes the 48-word SSE1 + 16-word SST1 headers.
  if (t == total_tiles) {
    let unique_cells = rnk;
    let total_members = off;
    let overflow_cells = unique_cells > p.max_unique_cells;
    let overflow_members = total_members > p.max_members;
    let has_overflow = overflow_cells || overflow_members;
    let safe_cells = min(unique_cells, p.max_unique_cells);
    let safe_members = min(total_members, p.max_members);
    let status = select(
      3u,
      20u,
      has_overflow
    );
    let logical_words = p.entity_to_cell_offset_words + p.entity_capacity;
    ss_dir[0u] = SS_DIR_MAGIC;
    ss_dir[1u] = 1u;
    ss_dir[2u] = status;
    ss_dir[3u] = p.generation_id;
    ss_dir[4u] = 0u;
    ss_dir[5u] = 0u;
    ss_dir[6u] = 0u;
    ss_dir[7u] = 0u;
    ss_dir[8u] = p.generation_id;
    ss_dir[9u] = p.generation_id;
    ss_dir[10u] = 0u;
    ss_dir[11u] = p.generation_id;
    ss_dir[12u] = 1u;
    ss_dir[13u] = 1u;
    ss_dir[14u] = 1u;
    ss_dir[15u] = 1u;
    ss_dir[16u] = p.entity_count;
    ss_dir[17u] = p.entity_capacity;
    ss_dir[18u] = safe_cells;
    ss_dir[19u] = p.max_unique_cells;
    ss_dir[20u] = logical_words;
    ss_dir[21u] = select(logical_words, 0u, has_overflow);
    ss_dir[22u] = p.total_dir_words;
    ss_dir[23u] = 0u;
    ss_dir[24u] = select(0u, 1u, has_overflow);
    ss_dir[25u] = 5u;
    ss_dir[26u] = 5u;
    ss_dir[27u] = 1u;
    ss_dir[28u] = 48u;
    ss_dir[29u] = p.keys_offset_words;
    ss_dir[30u] = p.offsets_offset_words;
    ss_dir[31u] = p.members_offset_words;
    ss_dir[32u] = p.entity_to_cell_offset_words;
    ss_dir[33u] = p.generation_id;
    ss_dir[34u] = p.generation_id;
    ss_dir[35u] = p.generation_id;
    ss_dir[36u] = p.generation_id;
    ss_dir[37u] = p.entity_count;
    ss_dir[38u] = safe_cells;
    ss_dir[39u] = select(1u, 0u, has_overflow);
    ss_dir[40u] = select(0u, 1u, has_overflow);
    ss_dir[41u] = select(3u, 4u, has_overflow);
    ss_dir[42u] = (safe_cells + 63u) / 64u;
    ss_dir[43u] = 1u;
    ss_dir[44u] = 1u;
    ss_dir[45u] = 0u;
    ss_dir[46u] = 1u;
    ss_dir[47u] = p.total_dir_words;

    ss_dir[p.offsets_offset_words + safe_cells] = safe_members;

    let aux = p.aux_offset_words;
    ss_dir[aux + 0u] = SS_TILE_AUX_MAGIC;
    ss_dir[aux + 1u] = p.tile_lut_offset_words;
    ss_dir[aux + 2u] = p.tile_nx;
    ss_dir[aux + 3u] = p.tile_ny;
    ss_dir[aux + 4u] = p.tile_nz;
    ss_dir[aux + 5u] = bitcast<u32>(p.tile_min_x);
    ss_dir[aux + 6u] = bitcast<u32>(p.tile_min_y);
    ss_dir[aux + 7u] = bitcast<u32>(p.tile_min_z);
    ss_dir[aux + 8u] = p.chart_id;
    ss_dir[aux + 9u] = bitcast<u32>(p.level);
    ss_dir[aux + 10u] = bitcast<u32>(p.chart_origin_dx.x);
    ss_dir[aux + 11u] = bitcast<u32>(p.chart_origin_dx.y);
    ss_dir[aux + 12u] = bitcast<u32>(p.chart_origin_dx.z);
    ss_dir[aux + 13u] = bitcast<u32>(p.chart_origin_dx.w);
    ss_dir[aux + 14u] = bitcast<u32>(p.inv_dx_aabb.x);
    ss_dir[aux + 15u] = safe_members;
    return;
  }

  let cnt = tile_counts[t];
  if (cnt == 0u || rnk >= p.max_unique_cells) {
    ss_dir[p.tile_lut_offset_words + t] = SS_DIR_INVALID;
    return;
  }

  ss_dir[p.tile_lut_offset_words + t] = rnk;
  ss_dir[p.offsets_offset_words + rnk] = min(off, p.max_members);

  let uz = t % p.tile_nz;
  let rem = t / p.tile_nz;
  let uy = rem % p.tile_ny;
  let ux = rem / p.tile_ny;
  let cx = p.tile_min_x + i32(ux);
  let cy = p.tile_min_y + i32(uy);
  let cz = p.tile_min_z + i32(uz);

  let kbase = p.keys_offset_words + rnk * 5u;
  ss_dir[kbase + 0u] = p.chart_id;
  ss_dir[kbase + 1u] = ss_signed_order(p.level);
  ss_dir[kbase + 2u] = ss_signed_order(cx);
  ss_dir[kbase + 3u] = ss_signed_order(cy);
  ss_dir[kbase + 4u] = ss_signed_order(cz);
}

@compute @workgroup_size(256)
fn ss_dir_scan_add_and_emit(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let base = wid.x * 512u;
  let add = select(vec2<u32>(0u), block_sums[wid.x], p.scan_blocks > 1u);
  ss_dir_finalize_tile(base + lid.x, add);
  ss_dir_finalize_tile(base + lid.x + 256u, add);
}
`,le=`
${R}

@group(0) @binding(0) var<uniform> p: SsDirBuildParams;
@group(0) @binding(1) var<storage, read> entities: array<u32>;
@group(0) @binding(2) var<storage, read> aux_bodies: array<u32>;
@group(0) @binding(3) var<storage, read> tile_ranks: array<u32>;
@group(0) @binding(4) var<storage, read_write> tile_cursors: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> ss_dir: array<u32>;

@compute @workgroup_size(64)
fn ss_dir_bin_entities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= p.entity_count) { return; }

  let sp = ss_extract_entity_sphere(i, p, &entities, &aux_bodies);
  if (sp.w < 0.0) {
    ss_dir[p.entity_to_cell_offset_words + i] = SS_DIR_INVALID;
    return;
  }

  if (p.ingestion_mode == 0u) {
    let rel = ss_pos_to_rel(sp.xyz, p);
    let t = ss_tile_idx_from_rel(rel, p);
    let slot = atomicAdd(&tile_cursors[t], 1u);
    if (slot < p.max_members) {
      ss_dir[p.members_offset_words + slot] = i;
    }
    let compact_cell = tile_ranks[t];
    ss_dir[p.entity_to_cell_offset_words + i] = select(SS_DIR_INVALID, compact_cell, compact_cell < p.max_unique_cells);
    return;
  }

  let r = sp.w;
  let rmin = ss_pos_to_rel(sp.xyz - vec3<f32>(r), p);
  let rmax = min(ss_pos_to_rel(sp.xyz + vec3<f32>(r), p), rmin + vec3<i32>(1));
  let center_rel = ss_pos_to_rel(sp.xyz, p);
  let center_t = ss_tile_idx_from_rel(center_rel, p);
  let center_compact = tile_ranks[center_t];
  ss_dir[p.entity_to_cell_offset_words + i] = select(SS_DIR_INVALID, center_compact, center_compact < p.max_unique_cells);

  for (var rx = rmin.x; rx <= rmax.x; rx = rx + 1) {
    for (var ry = rmin.y; ry <= rmax.y; ry = ry + 1) {
      for (var rz = rmin.z; rz <= rmax.z; rz = rz + 1) {
        let t = ss_tile_idx_from_rel(vec3<i32>(rx, ry, rz), p);
        let slot = atomicAdd(&tile_cursors[t], 1u);
        if (slot < p.max_members) {
          ss_dir[p.members_offset_words + slot] = i;
        }
      }
    }
  }
}
`,ue=new WeakMap;function V(e){let t=ue.get(e);if(t)return t;let n=E(e,{label:`ulg-ss-dir-clear`,code:z,entryPoint:`ss_dir_clear_tiles`,bindings:[D(0,`uniform`),D(1,`read-only-storage`),D(2,`read-only-storage`),D(3,`storage`),D(4,`storage`)]}),r=E(e,{label:`ulg-ss-dir-count`,code:z,entryPoint:`ss_dir_count_entities`,bindings:[D(0,`uniform`),D(1,`read-only-storage`),D(2,`read-only-storage`),D(3,`storage`),D(4,`storage`)]}),i=[D(0,`uniform`),D(1,`read-only-storage`),D(2,`read-only-storage`),D(3,`storage`),D(4,`storage`),D(5,`storage`),D(6,`storage`)],a=E(e,{label:`ulg-ss-dir-scan-local`,code:B,entryPoint:`ss_dir_scan_local`,bindings:i}),o=E(e,{label:`ulg-ss-dir-scan-blocks`,code:B,entryPoint:`ss_dir_scan_blocks`,bindings:i}),s=E(e,{cacheKey:`ulg-ss-dir-scan-add-and-emit.v1`,label:`ulg-ss-dir-scan-add-and-emit`,code:ce,entryPoint:`ss_dir_scan_add_and_emit`,bindings:[D(0,`uniform`),D(1,`read-only-storage`),D(2,`storage`),D(3,`storage`),D(4,`read-only-storage`),D(5,`storage`),D(6,`storage`)]}),c=E(e,{label:`ulg-ss-dir-bin`,code:le,entryPoint:`ss_dir_bin_entities`,bindings:[D(0,`uniform`),D(1,`read-only-storage`),D(2,`read-only-storage`),D(3,`read-only-storage`),D(4,`storage`),D(5,`storage`)]}),l=Object.freeze({clearPipe:n,countPipe:r,scanLocalPipe:a,scanBlocksPipe:o,scanAddAndEmitPipe:s,binPipe:c});return ue.set(e,l),l}function H({entityCapacity:e,maxMembers:t,tileDims:n,maxUniqueCells:r=null}={}){let i=Math.max(1,Math.trunc(Number(e)||1)),a=Math.max(i,Math.trunc(Number(t)||i)),o=Math.max(1,Math.trunc(Number(n?.[0])||1)),s=Math.max(1,Math.trunc(Number(n?.[1])||1)),c=Math.max(1,Math.trunc(Number(n?.[2])||1)),l=o*s*c;if(l>se)throw RangeError(`SchroederSpatialDirectory tile cell count (${o}x${s}x${c} = ${l}) exceeds 2-level Blelloch limit (${se})`);let u=Math.max(1,Math.min(l,Math.trunc(Number(r)||Math.min(l,a)))),d=48+u*5,f=d+(u+1),p=f+a,m=p+i,h=m+16,g=h+l;return Object.freeze({entityCapacity:i,maxMembers:a,maxUniqueCells:u,tileDims:Object.freeze([o,s,c]),tileCellCount:l,headerWords:48,keysOffsetWords:48,offsetsOffsetWords:d,membersOffsetWords:f,entityToCellOffsetWords:p,auxOffsetWords:m,tileLutOffsetWords:h,totalDirWords:g,totalDirBytes:Math.max(256,Math.ceil(g*4/16)*16)})}function de(e,{label:t=`ulg-ss-directory`,chart:n=null,chartId:r=0,level:o=0,domainMinM:s=[-2,0,-2],domainMaxM:c=[2,4,2],cellSizeM:l=.25,tileDims:u=null,entityBuf:f,auxBodiesBuf:p=null,entityCount:m=0,entityCapacity:h=null,entityStrideFloats:g=12,posFloatOffset:_=0,ingestionMode:v=ae.POINTS,activeFilter:ee=oe.ALWAYS,aabbPadM:y=0,radiusScale:b=1,bodyStrideFloats:x=32,maxMembers:S=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires a live WebGPU GPUDevice`);if(!f)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires an entityBuf GPUBuffer`);let C=v===ae.AABB_SUBS?2:+(v===ae.AABB_BODIES),w=Math.fround(Math.max(1e-4,Number(l)||.25)),E=[Number(s?.[0])||0,Number(s?.[1])||0,Number(s?.[2])||0],D=[Number(c?.[0])||E[0]+w,Number(c?.[1])||E[1]+w,Number(c?.[2])||E[2]+w],O=n||i({chartId:r,globalBaseLevel:0,localMinLevel:Math.min(0,Math.trunc(Number(o)||0)),localMaxLevel:Math.max(0,Math.trunc(Number(o)||0)),referenceSpacingM:w,localBaseSpacingM:w,originInParentUnits:E,label:`${t}-chart`}),k=[Number(O.originHi?.[0]??O.originInParentUnits?.[0]??E[0])+Number(O.originLo?.[0]??0),Number(O.originHi?.[1]??O.originInParentUnits?.[1]??E[1])+Number(O.originLo?.[1]??0),Number(O.originHi?.[2]??O.originInParentUnits?.[2]??E[2])+Number(O.originLo?.[2]??0)],A,j,M;for(Array.isArray(u)&&u.length===3?(A=Math.max(1,Math.trunc(Number(u[0])||1)),j=Math.max(1,Math.trunc(Number(u[1])||1)),M=Math.max(1,Math.trunc(Number(u[2])||1))):(A=Math.max(2,Math.ceil((D[0]-E[0])/w)),j=Math.max(2,Math.ceil((D[1]-E[1])/w)),M=Math.max(2,Math.ceil((D[2]-E[2])/w)));A*j*M>se;)if(A>=j&&A>=M&&A>2)A=Math.ceil(A*.5);else if(j>=M&&j>2)j=Math.ceil(j*.5);else if(M>2)M=Math.ceil(M*.5);else break;let te=[Math.floor((E[0]-k[0])/w+1e-9),Math.floor((E[1]-k[1])/w+1e-9),Math.floor((E[2]-k[2])/w+1e-9)],ne=Math.max(0,Math.trunc(Number(m)||0)),N=Math.max(1,ne,Math.trunc(Number(h)||ne)),re=C===0?N:N*8,P=H({entityCapacity:N,maxMembers:S??re,tileDims:[A,j,M]}),ie=Math.max(16*1024*1024,Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024);if(P.totalDirBytes>ie)throw RangeError(`SchroederSpatialDirectory buffer (${P.totalDirBytes} B) exceeds device maxStorageBufferBindingSize (${ie} B)`);let F=Math.max(1,Math.ceil((P.tileCellCount+1)/512)),I=V(e),R=(n,r)=>e.createBuffer({label:`${t}-${n}`,size:Math.max(64,Math.ceil(r/16)*16),usage:L.STORAGE|L.COPY_SRC|L.COPY_DST}),z=e.createBuffer({label:`${t}-params`,size:160,usage:L.UNIFORM|L.COPY_DST}),B=R(`sse1-directory`,P.totalDirBytes),ce=R(`tile-counts`,(P.tileCellCount+1)*4),le=R(`tile-nonempty`,(P.tileCellCount+1)*4),ue=R(`tile-offsets`,(P.tileCellCount+1)*4),de=R(`tile-ranks`,(P.tileCellCount+1)*4),U=R(`tile-cursors`,(P.tileCellCount+1)*4),fe=R(`block-sums`,Math.max(512,F)*8),pe=p?null:R(`dummy-aux`,64),me=p||pe,he=T(e,{layout:I.countPipe.bindGroupLayout,label:`${t}-bg-count`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:me}},{binding:3,resource:{buffer:ce}},{binding:4,resource:{buffer:le}}]}),ge=T(e,{layout:I.scanLocalPipe.bindGroupLayout,label:`${t}-bg-scan`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:ce}},{binding:2,resource:{buffer:le}},{binding:3,resource:{buffer:ue}},{binding:4,resource:{buffer:de}},{binding:5,resource:{buffer:fe}},{binding:6,resource:{buffer:U}}]}),W=T(e,{layout:I.scanAddAndEmitPipe.bindGroupLayout,label:`${t}-bg-scan-emit`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:ce}},{binding:2,resource:{buffer:ue}},{binding:3,resource:{buffer:de}},{binding:4,resource:{buffer:fe}},{binding:5,resource:{buffer:U}},{binding:6,resource:{buffer:B}}]}),_e=T(e,{layout:I.binPipe.bindGroupLayout,label:`${t}-bg-bin`,entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:me}},{binding:3,resource:{buffer:de}},{binding:4,resource:{buffer:U}},{binding:5,resource:{buffer:B}}]}),G=new ArrayBuffer(160),K=new Uint32Array(G,0,28),ve=new Int32Array(G,0,28),ye=new Float32Array(G,112,8),q=0,be=ne,xe=Number(y)||0,Se=w,J=[...k],Ce=[...te],we=!1;function Te(t={}){return t.entityCount!==void 0&&(be=Math.max(0,Math.min(P.entityCapacity,Math.trunc(Number(t.entityCount)||0)))),t.aabbPadM!==void 0&&Number.isFinite(Number(t.aabbPadM))&&(xe=Math.max(0,Number(t.aabbPadM))),t.cellSizeM!==void 0&&Number(t.cellSizeM)>1e-4&&(Se=Math.fround(Number(t.cellSizeM))),Array.isArray(t.chartOrigin)&&t.chartOrigin.length===3&&(J=t.chartOrigin.map(e=>Number(e)||0)),Array.isArray(t.tileMin)&&t.tileMin.length===3&&(Ce=t.tileMin.map(e=>Math.trunc(Number(e)||0))),q=q+1>>>0,q===0&&(q=1),K[0]=be>>>0,K[1]=P.entityCapacity>>>0,K[2]=P.maxUniqueCells>>>0,K[3]=P.maxMembers>>>0,K[4]=A>>>0,K[5]=j>>>0,K[6]=M>>>0,K[7]=P.tileCellCount>>>0,ve[8]=Ce[0]|0,ve[9]=Ce[1]|0,ve[10]=Ce[2]|0,ve[11]=Math.trunc(Number(o)||0)|0,K[12]=O.chartId>>>0,K[13]=q>>>0,K[14]=C>>>0,K[15]=Math.trunc(Number(ee)||0)>>>0,K[16]=Math.max(4,Math.trunc(Number(g)||12))>>>0,K[17]=Math.max(0,Math.trunc(Number(_)||0))>>>0,K[18]=P.keysOffsetWords>>>0,K[19]=P.offsetsOffsetWords>>>0,K[20]=P.membersOffsetWords>>>0,K[21]=P.entityToCellOffsetWords>>>0,K[22]=P.auxOffsetWords>>>0,K[23]=P.tileLutOffsetWords>>>0,K[24]=P.totalDirWords>>>0,K[25]=F>>>0,K[26]=0,K[27]=0,ye[0]=J[0],ye[1]=J[1],ye[2]=J[2],ye[3]=Se,ye[4]=1/Se,ye[5]=xe,ye[6]=Number(b)||1,ye[7]=Math.max(32,Math.trunc(Number(x)||32)),e.queue.writeBuffer(z,0,G),q}Te();let Y=Math.max(1,Math.ceil((P.tileCellCount+1)/64));function Ee(e,{entityCountOverride:t=null}={}){if(we)return;let n=t===null?be:Math.max(0,Math.min(P.entityCapacity,Math.trunc(Number(t)||0))),r=n>0?Math.ceil(n/64):0;e.setPipeline(I.clearPipe.pipeline),e.setBindGroup(0,he),e.dispatchWorkgroups(Y),r>0&&(e.setPipeline(I.countPipe.pipeline),e.setBindGroup(0,he),e.dispatchWorkgroups(r)),e.setPipeline(I.scanLocalPipe.pipeline),e.setBindGroup(0,ge),e.dispatchWorkgroups(F),F>1&&(e.setPipeline(I.scanBlocksPipe.pipeline),e.setBindGroup(0,ge),e.dispatchWorkgroups(1)),e.setPipeline(I.scanAddAndEmitPipe.pipeline),e.setBindGroup(0,W),e.dispatchWorkgroups(F),r>0&&(e.setPipeline(I.binPipe.pipeline),e.setBindGroup(0,_e),e.dispatchWorkgroups(r))}function De(e,n={}){if(we)return;let r=e.beginComputePass({label:`${t}-build-sse1`});Ee(r,n),r.end()}let Oe=[z,B,ce,le,ue,de,U,fe,...pe?[pe]:[]];return Object.freeze({schema:`peercompute.ulg.schroeder-spatial-directory-gpu.v1`,directoryAbiSchema:a,spatialAuthority:d.CANONICAL_SS_EPOCH,label:t,scaleChart:O,level:Math.trunc(Number(o)||0),layout:P,get cellSizeM(){return Se},get chartOrigin(){return Object.freeze([...J])},get tileMin(){return Object.freeze([...Ce])},get generationId(){return q},get directoryBuf(){return B},writeParams:Te,encodeBuildInPass:Ee,encodeBuild:De,dispose(){if(!we){we=!0;for(let e of Oe)try{e.destroy()}catch{}}}})}const U={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256};function fe(e,t={}){let n=e.device,r=t.wgslSource;if(!r||typeof r!=`string`)throw TypeError(`[ulg2-sse1-mpm] options.wgslSource (emitted by eshkol_emit_mpm_sse1_wgsl) is required`);let i=Math.max(1,Math.trunc(Number(e.mpmCapacity)||0)),a=Math.trunc(Number(e.mpmGrid?.nx)||0),o=Math.trunc(Number(e.mpmGrid?.ny)||0),s=Math.trunc(Number(e.mpmGrid?.nz)||0);if(a<8||o<8||s<8)throw RangeError(`[ulg2-sse1-mpm] Grid dims (${a}x${o}x${s}) must each be >= 8`);let u=a*o*s;if(!Number.isSafeInteger(u)||u>262144)throw RangeError(`[ulg2-sse1-mpm] nodeCount ${u} exceeds 262144`);let f=Number(e.mpmGrid.dx),p=Number(e.mpmGrid.dy),m=Number(e.mpmGrid.dz);if(!Number.isFinite(f)||f<=0||!Number.isFinite(p)||p<=0||!Number.isFinite(m)||m<=0)throw RangeError(`[ulg2-sse1-mpm] Grid spacing (${f}, ${p}, ${m}) must be finite and > 0`);if(Math.abs(p-f)>1e-6*f||Math.abs(m-f)>1e-6*f)throw RangeError(`[ulg2-sse1-mpm] SSE1 directory requires isotropic spacing dx===dy===dz (got ${f}, ${p}, ${m})`);let h=e.mpmGrid.domainMinM;if(!h||!Number.isFinite(h[0])||!Number.isFinite(h[1])||!Number.isFinite(h[2]))throw RangeError(`[ulg2-sse1-mpm] world.mpmGrid.domainMinM must contain 3 finite coordinates`);let g={substeps:Math.max(1,Math.min(64,Math.trunc(Number(t.substeps)||12))),massRefKg:Math.max(1e-6,Number(t.massRefKg)||1),floorYM:Number.isFinite(t.floorYM)?t.floorYM:h[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.35,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):0,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):293.15,ambientPressurePa:Number.isFinite(t.ambientPressurePa)&&t.ambientPressurePa>=0?t.ambientPressurePa:101325,ambientAirRhoKgM3:Number.isFinite(t.ambientAirRhoKgM3)&&t.ambientAirRhoKgM3>=0?t.ambientAirRhoKgM3:0,ambientHumidity:Number.isFinite(t.ambientHumidity)?Math.max(0,Math.min(1,t.ambientHumidity)):.5,ambientNucleiNorm:Number.isFinite(t.ambientNucleiNorm)?Math.max(0,Math.min(1,t.ambientNucleiNorm)):0,ambientRadiationEnabled:t.ambientRadiationEnabled!==!1,gravityVec:Array.isArray(t.gravityVec)&&t.gravityVec.length===3?t.gravityVec.map((e,t)=>Number.isFinite(Number(e))?Number(e):t===1?-9.81:0):[0,Number.isFinite(e.gravityY)?e.gravityY:-9.81,0],lawFlagsMask:Number.isInteger(t.lawFlagsMask)?t.lawFlagsMask>>>0:0,repWeight:Number.isFinite(t.repWeight)?Math.max(1,t.repWeight):1,precision:t.precision===`sf64`?`sf64`:`f32`,syncAosEachStep:t.syncAosEachStep===!0,enableSparseBrickAtlas:t.enableSparseBrickAtlas!==!1,marchingCubesIsovalue:Number.isFinite(t.marchingCubesIsovalue)?t.marchingCubesIsovalue:.15},_=A(n,{hub:t.hub||null}),v=ie(r),ee=[],y=(e,t,n)=>{let r=_.ulg_gpu_arena_alloc(e,t,n);return ee.push(r),r},b=null,x=null,S=null,C,w,T,E,D,O,k,j,M,te,ne,N,re,P,F,I,se,L,R,z,B,ce,le,ue,V,H,fe,pe,me,he,ge,W,_e,G,K,ve,ye,q,be,xe,Se=1,J=U.STORAGE|U.COPY_SRC|U.COPY_DST,Ce=(a-2)*(o-2)*(s-2),we=Math.min(Ce,i),Te=g.precision===`sf64`?48:32,Y=Math.max(1,Math.ceil(i/256)),Ee=Math.ceil(a/8),De=Math.ceil(o/8),Oe=Math.ceil(s/8),ke=Ee*De*Oe,Ae=ke*512;try{C=y(224,U.UNIFORM|U.COPY_DST,`ulg2-sse1-params`),w=y(9*i*16,J,`ulg2-sse1-p-soa`),T=y(2*u*16,J,`ulg2-sse1-grid-out`),E=y(16,J|U.INDIRECT,`ulg2-sse1-active-meta`),D=y(we*27*Te,J,`ulg2-sse1-cell-corners`),O=y(Y*3*16,J,`ulg2-sse1-red-partials`),k=y(48,U.STORAGE|U.COPY_SRC,`ulg2-sse1-metrics`),j=y(48,U.MAP_READ|U.COPY_DST,`ulg2-sse1-metrics-read`),M=y(Math.max(16,ke*4),J,`ulg2-mc-brick-dir`),te=y(ke*16*4,J,`ulg2-mc-active-brick-rows`),ne=y(Ae*8*4,J,`ulg2-mc-atlas`),N=y(Ae*4,J,`ulg2-mc-cand-voxels`),re=y(16,J|U.INDIRECT,`ulg2-mc-cand-indirect`);let r=_.ulg_gpu_arena_get(w);b=de(n,{label:`${e.label||`ulg2`}-mpm-sse1-dir`,domainMinM:[h[0]+.5*f,h[1]+.5*p,h[2]+.5*m],domainMaxM:[h[0]+(a-1.5)*f,h[1]+(o-1.5)*p,h[2]+(s-1.5)*m],cellSizeM:f,tileDims:[a-2,o-2,s-2],entityBuf:r,entityCount:i,entityCapacity:i,entityStrideFloats:4,posFloatOffset:0,ingestionMode:ae.POINTS,activeFilter:oe.POS_W_POSITIVE,maxMembers:i}),P=_.ulg_gpu_arena_wrap(b.directoryBuf,`ssDir.directoryBuf`);let c=e.materialBuf||e.materialsBuf,l=_.ulg_gpu_arena_wrap(c,`world.materialBuf`);Se=Math.max(1,Math.floor((Number(c?.size)||128)/128));let d=_.ulg_gpu_arena_wrap(e.mpmMetaBuf,`world.mpmMetaBuf`),ee=e.mpmParticlesBuf?_.ulg_gpu_arena_wrap(e.mpmParticlesBuf,`world.mpmParticlesBuf`):null;F=ee?_.ulg_gpu_pipeline_compile(v.aos_soa_bridge,`mpm_import_aos`):null,I=ee?_.ulg_gpu_pipeline_compile(v.soa_to_aos,`mpm_export_aos`):null,se=_.ulg_gpu_pipeline_compile(v.sse1_prep_indirect,`mpm_sse1_prep_indirect`),L=_.ulg_gpu_pipeline_compile(v.sse1_cell_sort,`mpm_sse1_cell_sort`),R=_.ulg_gpu_pipeline_compile(v.sse1_cell_reduce_p2g,`mpm_sse1_cell_reduce_p2g`),z=_.ulg_gpu_pipeline_compile(v.sse1_node_collect_update,`mpm_sse1_node_collect_update`),B=_.ulg_gpu_pipeline_compile(v.sse1_g2p_svd,`mpm_sse1_g2p_svd`),ce=_.ulg_gpu_pipeline_compile(v.sparse_brick_clear,`mpm_brick_clear`),le=_.ulg_gpu_pipeline_compile(v.sparse_brick_mark,`mpm_brick_mark`),ue=_.ulg_gpu_pipeline_compile(v.sparse_brick_alloc,`mpm_brick_alloc`),V=_.ulg_gpu_pipeline_compile(v.sparse_brick_pack,`mpm_brick_pack`),H=_.ulg_gpu_pipeline_compile(v.reduce_pass1,`mpm_reduce_pass1`),fe=_.ulg_gpu_pipeline_compile(v.reduce_pass2,`mpm_reduce_pass2`),pe=F?_.ulg_gpu_bind_group_create(F,[[0,C],[1,ee],[2,w]]):null,me=I?_.ulg_gpu_bind_group_create(I,[[0,C],[1,w],[2,ee]]):null,he=_.ulg_gpu_bind_group_create(se,[[0,C],[1,P],[2,E]]),ge=_.ulg_gpu_bind_group_create(L,[[0,C],[1,P]]),W=_.ulg_gpu_bind_group_create(R,[[0,C],[1,l],[2,d],[3,P],[4,w],[5,D]]),_e=_.ulg_gpu_bind_group_create(z,[[0,C],[1,P],[2,D],[3,T]]),G=_.ulg_gpu_bind_group_create(B,[[0,C],[1,l],[2,d],[3,P],[4,T],[5,w]]),K=_.ulg_gpu_bind_group_create(ce,[[1,M]]),ve=_.ulg_gpu_bind_group_create(le,[[0,C],[1,T],[2,M]]),ye=_.ulg_gpu_bind_group_create(ue,[[1,M],[2,te],[3,re]]),q=_.ulg_gpu_bind_group_create(V,[[0,C],[1,T],[2,M],[3,ne],[4,N]]),be=_.ulg_gpu_bind_group_create(H,[[0,C],[1,w],[2,O]]),xe=_.ulg_gpu_bind_group_create(fe,[[0,C],[1,O],[2,k]]),g.enableSparseBrickAtlas&&typeof t.createSparseBrickVolumeDescriptor==`function`&&typeof t.createSurfaceExtractor==`function`&&(S=t.createSparseBrickVolumeDescriptor({device:n,dims:[a,o,s],brickSize:8,directoryBuffer:_.ulg_gpu_arena_get(M),directoryOffset:0,directoryCount:ke,directorySentinel:4294967295,activeBrickRowsBuffer:_.ulg_gpu_arena_get(te),activeBrickCount:ke,activeBrickRowStrideU32:16,activeBrickAtlasCellOffsetLane:7,atlasBuffer:_.ulg_gpu_arena_get(ne),atlasCellCount:Ae,atlasCellStrideFloats:8,atlasScalarLane:0,candidateVoxelIdsBuffer:_.ulg_gpu_arena_get(N),candidateVoxelCount:Ae,candidateDispatchIndirectBuffer:_.ulg_gpu_arena_get(re),candidateDispatchIndirectOffsetBytes:0,backgroundValue:0,label:`${e.label||`ulg2`}-mpm-sparse-brick-volume`}),x=t.createSurfaceExtractor({device:n,volume:S}))}catch(e){try{x?.dispose?.()}catch{}try{b?.dispose?.()}catch{}throw _.ulg_gpu_destroy_owned(ee),e}let X=new ArrayBuffer(224),Z=new Uint32Array(X),Q=new Float32Array(X),je=!!t.preloadedSoa,Me=!1,Ne=!0,Pe=NaN,Fe=``,Ie=!1,Le=!1,Re=null,$={backend:`eshkol-sse1-v2`,precision:g.precision,hasReadback:!1,activeCount:0,representedEntityCount:0,moltenCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,momentumKgMS:[0,0,0]};function ze(t){let n=Number.isFinite(t)&&t>=0?t:1/60,r=n>0?Math.max(1e-7,n)/g.substeps:0,c=Number.isFinite(g.gravityVec[0])?g.gravityVec[0]:0,l=Number.isFinite(g.gravityVec[1])?g.gravityVec[1]:Number.isFinite(e.gravityY)?e.gravityY:-9.81,d=Number.isFinite(g.gravityVec[2])?g.gravityVec[2]:0;Z[0]=a,Z[1]=o,Z[2]=s,Z[3]=u,Z[4]=i,Z[5]=e.solidElemCount||0,Z[6]=g.lawFlagsMask>>>0,Z[7]=0,Q[8]=h[0],Q[9]=h[1],Q[10]=h[2],Q[11]=r,Q[12]=f,Q[13]=p,Q[14]=m,Q[15]=l,Q[16]=g.massRefKg,Q[17]=g.floorYM,Q[18]=g.muFriction,Q[19]=g.velDragS1,Q[20]=c,Q[21]=l,Q[22]=d,Q[23]=1,Q[24]=g.ambientHumidity,Q[25]=g.ambientNucleiNorm,Q[26]=0,Q[27]=g.ambientTempK,Z[39]=Se,Q[48]=g.repWeight,Q[49]=0,Q[50]=g.ambientPressurePa,Q[51]=g.ambientAirRhoKgM3,Q[52]=+!!g.ambientRadiationEnabled,Q[53]=0,Q[54]=0,Q[55]=0,_.ulg_gpu_arena_write(C,X),b.writeParams({entityCount:i}),Me=!0,Ne=!1,Pe=n,Fe=`${c},${l},${d}`}let Be=Math.max(1,Math.ceil(i/64)),Ve=Math.max(1,Math.ceil(we/64)),He=Math.max(1,Math.ceil(ke/64)),Ue=Math.max(1,Math.ceil(a/4)),We=Math.max(1,Math.ceil(o/4)),Ge=Math.max(1,Math.ceil(s/4)),Ke=Ee*2,qe=De*2,Je=Oe*2,Ye=Object.freeze(Array.isArray(t.after)?[...t.after]:[]),Xe=Object.freeze({id:t.id||`unified-mlsmpm-continuum`,lawNodeId:`law:unified-mlsmpm-continuum:eshkol-sse1-v2`,spatialAuthority:d.CANONICAL_SS_EPOCH,adapterMode:c.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`,`op-out:unified-mlsmpm-continuum`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`p_soa.vel_v0.w`,jLane:`p_soa.f0_j.w`}),conservedQuantities:Object.freeze([`mass`,`momentum`,`energy`]),validityDomain:Object.freeze({schroederChartAnchored:!0,sse1Native:!0,zeroCasDeterministic:!0,precision:g.precision,repWeight:g.repWeight}),fallbackPolicy:l.DORMANT_SKIP,after:Ye,backend:`eshkol-sse1-v2`,precision:g.precision,handles:Object.freeze({pSoaH:w,gridOutH:T,activeMetaH:E,cellCornersH:D,metricsH:k,brickDirH:M,activeBrickRowsH:te,atlasH:ne,candVoxelsH:N,candIndirectH:re,ssDir:b,rt:_}),isActive:e=>!!(e&&e.hasMpm&&e.mpmCapacity>0),setParams(t={}){if(!(!t||typeof t!=`object`)){if(t.substeps!==void 0){let e=Number(t.substeps);if(!Number.isFinite(e)||e<1)throw RangeError(`[ulg2-sse1-mpm] Invalid substeps: ${t.substeps}`);g.substeps=Math.max(1,Math.min(64,Math.trunc(e))),Ne=!0}if(t.repWeight!==void 0){let e=Number(t.repWeight);if(!Number.isFinite(e)||e<1)throw RangeError(`[ulg2-sse1-mpm] Invalid repWeight: ${t.repWeight}`);g.repWeight=e,Ne=!0}if(t.marchingCubesIsovalue!==void 0){let e=Number(t.marchingCubesIsovalue);if(!Number.isFinite(e))throw RangeError(`[ulg2-sse1-mpm] Invalid marchingCubesIsovalue: ${t.marchingCubesIsovalue}`);g.marchingCubesIsovalue=e}if(t.massRefKg!==void 0){let e=Number(t.massRefKg);if(!Number.isFinite(e)||e<=0)throw RangeError(`[ulg2-sse1-mpm] Invalid massRefKg: ${t.massRefKg}`);g.massRefKg=Math.max(1e-6,e),Ne=!0}if(t.ambientTempK!==void 0){let e=Number(t.ambientTempK);Number.isFinite(e)&&e>=1.9&&(g.ambientTempK=e,Ne=!0)}if(t.floorYM!==void 0&&Number.isFinite(Number(t.floorYM))&&(g.floorYM=Number(t.floorYM),Ne=!0),t.muFriction!==void 0&&Number.isFinite(Number(t.muFriction))&&(g.muFriction=Math.max(0,Number(t.muFriction)),Ne=!0),t.velDragS1!==void 0&&Number.isFinite(Number(t.velDragS1))&&(g.velDragS1=Math.max(0,Number(t.velDragS1)),Ne=!0),t.ambientPressurePa!==void 0&&Number.isFinite(Number(t.ambientPressurePa))&&Number(t.ambientPressurePa)>=0){let e=Number(t.ambientPressurePa);e!==g.ambientPressurePa&&(g.ambientPressurePa=e,Ne=!0)}if(t.ambientAirRhoKgM3!==void 0&&Number.isFinite(Number(t.ambientAirRhoKgM3))){let e=Math.max(0,Number(t.ambientAirRhoKgM3));e!==g.ambientAirRhoKgM3&&(g.ambientAirRhoKgM3=e,Ne=!0)}if(t.ambientHumidity!==void 0&&Number.isFinite(Number(t.ambientHumidity))){let e=Math.max(0,Math.min(1,Number(t.ambientHumidity)));e!==g.ambientHumidity&&(g.ambientHumidity=e,Ne=!0)}if(t.ambientNucleiNorm!==void 0&&Number.isFinite(Number(t.ambientNucleiNorm))){let e=Math.max(0,Math.min(1,Number(t.ambientNucleiNorm)));e!==g.ambientNucleiNorm&&(g.ambientNucleiNorm=e,Ne=!0)}if(t.ambientRadiationEnabled!==void 0){let e=!!t.ambientRadiationEnabled;e!==g.ambientRadiationEnabled&&(g.ambientRadiationEnabled=e,Ne=!0)}if(Array.isArray(t.gravityVec)&&t.gravityVec.length===3){let n=t.gravityVec.map((e,t)=>Number.isFinite(Number(e))?Number(e):t===1?-9.81:0);(n[0]!==g.gravityVec[0]||n[1]!==g.gravityVec[1]||n[2]!==g.gravityVec[2])&&(g.gravityVec=n,e.gravityY=n[1],Ne=!0)}if(t.lawFlagsMask!==void 0&&Number.isInteger(t.lawFlagsMask)){let e=t.lawFlagsMask>>>0;e!==g.lawFlagsMask&&(g.lawFlagsMask=e,Ne=!0)}}},markAosDirty(){je=!1},prepareStep(e,t){Ie||ze(t)},encodeStep(e,t,n,r={}){return Xe.encode(e,t,n,r)},encode(t,n,r,{readTelemetry:a=!1,extractSurface:o=!1,preBurstHook:s=null,preP2gSubstepHook:c=null,postSubstepHook:l=null,postBurstHook:u=null}={}){if(Ie||i<=0||n&&n.hasMpm===!1)return null;let d=Number.isFinite(r)&&r>=0?r:1/60;n&&Number.isFinite(n.gravityY)&&n.gravityY!==e.gravityY&&(e.gravityY=n.gravityY,g.gravityVec[1]=n.gravityY);let f=`${g.gravityVec[0]},${g.gravityVec[1]},${g.gravityVec[2]}`;(!Me||Ne||d!==Pe||f!==Fe)&&ze(d);let p=t.beginComputePass({label:`ulg2-eshkol-sse1-mpm-pass`});typeof s==`function`&&s(p,d),!je&&F&&pe&&(p.setPipeline(_.ulg_gpu_pipeline_get(F)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(pe)),p.dispatchWorkgroups(Be),je=!0);let m=_.ulg_gpu_arena_get(E),h=d>0?Math.max(1e-7,d)/g.substeps:0;for(let e=0;e<g.substeps;e+=1)b.encodeBuildInPass(p,{entityCountOverride:i}),p.setPipeline(_.ulg_gpu_pipeline_get(se)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(he)),p.dispatchWorkgroups(1),p.setPipeline(_.ulg_gpu_pipeline_get(L)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(ge)),p.dispatchWorkgroups(Ve),typeof c==`function`&&c(p,h,e),p.setPipeline(_.ulg_gpu_pipeline_get(R)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(W)),p.dispatchWorkgroupsIndirect(m,0),p.setPipeline(_.ulg_gpu_pipeline_get(z)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(_e)),p.dispatchWorkgroups(Ue,We,Ge),p.setPipeline(_.ulg_gpu_pipeline_get(B)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(G)),p.dispatchWorkgroups(Be),typeof l==`function`&&l(p,h,e);g.syncAosEachStep&&I&&me&&(p.setPipeline(_.ulg_gpu_pipeline_get(I)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(me)),p.dispatchWorkgroups(Be)),typeof u==`function`&&u(p,d),g.enableSparseBrickAtlas&&(o||x)&&(p.setPipeline(_.ulg_gpu_pipeline_get(ce)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(K)),p.dispatchWorkgroups(He),p.setPipeline(_.ulg_gpu_pipeline_get(le)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(ve)),p.dispatchWorkgroups(Ue,We,Ge),p.setPipeline(_.ulg_gpu_pipeline_get(ue)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(ye)),p.dispatchWorkgroups(1),p.setPipeline(_.ulg_gpu_pipeline_get(V)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(q)),p.dispatchWorkgroups(Ke,qe,Je));let v=_.ulg_gpu_arena_get(j),ee=!!(a&&!Le&&v.mapState===`unmapped`);return ee&&(p.setPipeline(_.ulg_gpu_pipeline_get(H)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(be)),p.dispatchWorkgroups(Y),p.setPipeline(_.ulg_gpu_pipeline_get(fe)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(xe)),p.dispatchWorkgroups(1)),p.end(),ee?(Le=!0,t.copyBufferToBuffer(_.ulg_gpu_arena_get(k),0,v,0,48),async()=>{try{if(Ie)return $;if(await v.mapAsync(1),Ie){try{v.unmap()}catch{}return $}let e=new Float32Array(v.getMappedRange().slice(0));return v.unmap(),$={backend:`eshkol-sse1-v2`,precision:g.precision,hasReadback:!0,activeCount:Math.round(e[0]),totalMassKg:e[1],kineticEnergyJ:e[2],maxTempK:e[3],momentumKgMS:[e[4],e[5],e[6]],moltenMassKg:e[7],moltenCount:Math.round(e[8]),representedEntityCount:Math.round(e[9]),maxDamage:e[10],maxEqPlastic:e[11]},$}catch{try{v.mapState===`mapped`&&v.unmap()}catch{}return $}finally{Le=!1}}):null},async encodeSparseSurfaceInEncoder(e,{isovalue:t=g.marchingCubesIsovalue,vertexRowsBudget:n=131072}={}){return Ie||!x?null:(Re=await x.extractSurface({isovalue:t,ownsBuffer:!0,readbackMode:`no-full-readback`,vertexRowsBudget:n,commandEncoder:e}),Re)},getLastSurfaceExecution:()=>Re,getTelemetry:()=>({...$}),dispose(){if(!Ie){Ie=!0;try{x?.dispose?.()}catch{}try{b.dispose()}catch{}_.ulg_gpu_destroy_owned(ee)}}});return Xe}function pe({hub:e,world:t,wgslSource:n,options:r={}}){let i=fe(t,{...r,hub:e,wgslSource:n}),a=`ulg2.eshkol.sse1.mlsmpm.step`;return e&&typeof e.registerResidentStageExecutor==`function`&&e.registerResidentStageExecutor(a,({encoder:e,dt:n,readTelemetry:r=!1,extractSurface:a=!1})=>(i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r,extractSurface:a}))),{stageId:a,operator:i,async stepWithSurface({encoder:e,dt:n,readTelemetry:r=!1,extractSurface:a=!0}){return i.prepareStep(t,n),{readFn:i.encodeStep(e,t,n,{readTelemetry:r,extractSurface:a}),surfExec:a?await i.encodeSparseSurfaceInEncoder(e):null}},dispose(){if(e&&typeof e.unregisterResidentStageExecutor==`function`)try{e.unregisterResidentStageExecutor(a)}catch{}i.dispose()}}}const me=new Map;function he(e,t,{target:n=`sse1`,precision:r=`f32`}={}){if(!e||typeof e.ccall!=`function`)throw TypeError(`[ulg2-canonical-mpm] Expected initialized ulg_mpm_emitter WASM module`);if(typeof t!=`string`||t.trim().length===0)throw TypeError(`[ulg2-canonical-mpm] Non-empty .esk source is required`);let i=+(r===`sf64`),a=n===`standalone`?`eshkol_mpm_compile_esk_to_wgsl_alloc`:`eshkol_mpm_compile_esk_to_sse1_wgsl_alloc`,o=`${a}:${i}:${t}`,s=me.get(o);if(s)return s;let c=e.ccall(a,`number`,[`string`,`number`],[t,i]);if(!c)throw Error(`[ulg2-canonical-mpm] Fail-closed .esk compilation rejected (${a}, sf64=${i})`);let l;try{l=e.UTF8ToString(c)}finally{e._free(c)}return me.set(o,l),l}function ge(e,t={}){let n=t.mode===`standalone`?`standalone`:`sse1`,r=t.wgslSource||(t.emitterMod&&t.eskSource?he(t.emitterMod,t.eskSource,{target:n,precision:t.precision===`sf64`?`sf64`:`f32`}):null);if(!r)throw TypeError(`[ulg2-canonical-mpm] Supply either wgslSource or { emitterMod, eskSource }`);if(n===`standalone`){if(t.repWeight!==void 0&&Number(t.repWeight)>1)throw RangeError(`[ulg2-canonical-mpm] standalone mode does not support repWeight > 1; use mode="sse1"`);return t.hub?I({hub:t.hub,world:e,wgslSource:r,options:t}).operator:F(e,{...t,wgslSource:r})}return t.hub?pe({hub:t.hub,world:e,wgslSource:r,options:t}).operator:fe(e,{...t,wgslSource:r})}const W=8.314462618,_e=S(),G=Object.freeze(Object.assign(Object.create(null),{water:`H2O`,ice:`H2O`,steam:`H2O`,h2o:`H2O`,iron:`Fe`,fe:`Fe`,sodium:`Na`,na:`Na`,cesium:`Cs`,cs:`Cs`,fluorine:`F2`,f:`F2`,f2:`F2`,chlorine:`Cl2`,cl:`Cl2`,cl2:`Cl2`,hydrogen:`H2`,h:`H2`,h2:`H2`,oxygen:`O2`,o:`O2`,o2:`O2`,nitrogen:`N2`,n:`N2`,n2:`N2`,air:`N2`,"room-air":`N2`,"dry-air":`N2`,"humid-air":`N2`,"ambient-air":`N2`,naoh:`NaOH`,hona:`NaOH`,csf:`CsF`,fcs:`CsF`,calcium:`Ca`,ca:`Ca`,cacl2:`CaCl2`,potassium:`K`,k:`K`,koh:`KOH`,lithium:`Li`,li:`Li`,lioh:`LiOH`,aluminum:`Al`,aluminium:`Al`,al:`Al`,al2o3:`Al2O3`,fe2o3:`Fe2O3`,copper:`Cu`,cu:`Cu`,gold:`Au`,au:`Au`,sulfur:`S`,s:`S`,fes:`FeS`,carbon:`C`,c:`C`,co2:`CO2`,methane:`CH4`,ch4:`CH4`,argon:`Ar`,ar:`Ar`,helium:`He`,he:`He`,bromine:`Br2`,br:`Br2`,br2:`Br2`,iodine:`I2`,i:`I2`,i2:`I2`,mercury:`Hg`,hg:`Hg`,cobalt:`Co`,co:`Co`,magnesium:`Mg`,mg:`Mg`,zinc:`Zn`,zn:`Zn`,silver:`Ag`,ag:`Ag`,tungsten:`W`,w:`W`,titanium:`Ti`,ti:`Ti`,gallium:`Ga`,ga:`Ga`,tin:`Sn`,sn:`Sn`,lead:`Pb`,pb:`Pb`})),K=new Set([`air`,`room-air`,`dry-air`,`humid-air`,`ambient-air`]);function ve(e){let t=String(e||``).trim().toLowerCase();return t===`air~o2`?!1:K.has(t)||t.startsWith(`air~`)}const ye=Object.freeze({"active-metal-water-hydroxide":Object.freeze({eaBaseK:2100,preExpS1:1400,bepAlpha:0,etBeta:0}),"acid-base-neutralization":Object.freeze({eaBaseK:2200,preExpS1:800,bepAlpha:0,etBeta:0}),"metal-acid-displacement":Object.freeze({eaBaseK:2400,preExpS1:600,bepAlpha:0,etBeta:0}),"binary-ionic-synthesis":Object.freeze({eaBaseK:8500,preExpS1:2200,bepAlpha:.08,etBeta:2200}),"binary-covalent-synthesis":Object.freeze({eaBaseK:7600,preExpS1:5e4,bepAlpha:.06,etBeta:1400}),"fuel-and-hydrocarbon-combustion":Object.freeze({eaBaseK:9400,preExpS1:1e8,bepAlpha:.04,etBeta:0}),"metal-oxide-redox-displacement":Object.freeze({eaBaseK:9800,preExpS1:18e5,bepAlpha:0,etBeta:0}),"high-temp-gasification-and-nox":Object.freeze({eaBaseK:13200,preExpS1:1e6,bepAlpha:.02,etBeta:0})});function q(e,t){let n=Number(e);return Number.isFinite(n)&&n>0?n:t}function be(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t^=i,t=Math.imul(t,16777619)>>>0,n^=i+r&255,n=Math.imul(n,2246822507)>>>0}return`${(t>>>0).toString(16).padStart(8,`0`)}${(n>>>0).toString(16).padStart(8,`0`)}`}function xe(e){let t=String(e||``).trim();if(!t)return``;try{let e=h(t);if(e&&e.elementCount>=2)return e.formula}catch{}let n=t.toLowerCase();if(Object.hasOwn(G,n))return G[n];if(n===`air~o2`)return`O2`;if(n.startsWith(`air~`))return`N2`;try{let e=h(t);if(e&&e.elementCount>0)return e.formula}catch{}return t}function Se(e){let t=xe(e);if(!t)return null;try{let e=h(t);if(e&&e.elementCount>0)return e}catch{}return null}function J(e,t){if(!Array.isArray(e))return null;let n=String(t).toLowerCase();return e.find(e=>String(e?.name||``).toLowerCase()===n)||null}function Ce(e){let t=e?.temperatureRangeK||e?.temperatureRange;return Array.isArray(t)&&t.length>=2&&Number.isFinite(Number(t[1]))?Number(t[1]):NaN}function we(e){let t=new Map;if(!e?.metadata||!e?.records)return t;let n=Number(e.recordStrideFloats)||12,r=e.records;for(let i of e.metadata){let e=String(i?.material||``).trim();if(!e)continue;let a=Object.create(null),o=Number(i.phaseOffset)||0,s=Array.isArray(i.phaseNames)?i.phaseNames:[];for(let e=0;e<s.length;e+=1){let t=(o+e)*n;t+11>=r.length||(a[String(s[e]).toLowerCase()]={materialId:r[t+0],phaseId:r[t+1],densityKgPerM3:r[t+2],bulkModulusPa:r[t+3],shearModulusPa:r[t+4],lameLambdaPa:r[t+5],soundSpeedMPerS:r[t+6],eosModelId:r[t+7],solidFlag:r[t+8],dynamicViscosityPaS:r[t+10],surfaceTensionNPerM:r[t+11]})}t.set(e.toLowerCase(),{material:e,materialId:Number(i.materialId)||p(e),phases:a})}return t}function Te(e){let t=new Map;if(!e)return t;let n=Array.isArray(e.materials)?e.materials:Array.isArray(e.metadata)?e.metadata:[];for(let e of n){let n=String(e?.material||e?.key||e?.formula||``).trim();n&&t.set(n.toLowerCase(),e)}return t}function Y(e){let t=Se(e);if(!t||!t.atomCounts)return null;let n=Object.keys(t.atomCounts).map(e=>Number(e)).filter(e=>Number.isFinite(e)&&e>0);if(n.length!==1)return null;let r=b(n[0]),i=Number(r?.atlas?.electromagnetic?.workFunctionEv);return Number.isFinite(i)&&i>0?i:null}function Ee(e,t,n=293.15){return n>=t?s.gas:n>=e?s.liquid:s.solid}function De(e,{studioMaterialKey:t=null,studioMaterialId:n=null,mechTableEntry:r=null,thermalTableEntry:i=null,refTempK:a=293.15}={}){let o=xe(e),c=String(t||e||o).trim(),l=Se(o),u=null;u=l&&l.elementCount===1&&b(Number(Object.keys(l.atomCounts)[0]))||b(o);let d=u?.bank||null,f=d?.phases||[],m=w(o)||w(c)||null,h=m?.phases||[],g=u?.symbol||u?.bank?.symbol||null,v=!m&&l&&l.elementCount===1&&g?g:o,S=null;try{S=y(v)}catch{try{S=y(o)}catch{try{S=y(c)}catch{S=null}}}let T=q(ve(c)?q(i?.molarMassKgPerMol??i?.molarMassKgMol,Number.isFinite(Number(i?.specificGasConstantJPerKgK))&&Number(i.specificGasConstantJPerKgK)>1?W/Number(i.specificGasConstantJPerKgK):.02896546):NaN,l?q(ee(l.atomCounts),q(S?.molarMassKgMol,.02897)):q(S?.molarMassKgMol,q((d?.atomicMassU||0)*.001,.02897))),E=W/Math.max(1e-4,T),D=J(f,`solid`),O=J(f,`liquid`),k=J(f,`gas`),A=Ce(O),j=!!(O&&Number.isFinite(A)&&A>0&&A<1e5||!O&&k),M=J(h,`solid`)||(j?D:null),te=J(h,`liquid`)||(j?O:null),ne=J(h,`gas`)||k,N=null;try{let e=C(o.toLowerCase(),a);e&&e.source&&e.source!==`clausius-clapeyron-canonical`&&(N=e)}catch{N=null}let re=q(Ce(M),NaN),P=q(Ce(te),NaN),ie=Number.isFinite(P)&&P<1e5?P:NaN,F=q(i?.meltingPointK??i?.tMeltK,q(re,q(N?.tMeltK,q(S?.meltTempK,273.15)))),I=q(i?.boilingPointK??i?.tBoilK,q(ie,q(N?.tBoilK,q(S?.boilTempK,F+100)))),ae=q(i?.latentHeatFusionJPerKg,q(S?.latentHeatFusionJKg,Math.max(1e4,1.15*W*F/Math.max(1e-4,T)))),oe=q(i?.latentHeatVaporizationJPerKg,q(N?.latentHeatVapJPerKg??(o===`H2O`?_e?.hFgRefJKg:NaN),q(S?.latentHeatVapJKg,Math.max(5e4,10.5*W*Math.max(I,F)/Math.max(1e-4,T))))),se=Math.max(F+4,I),L=!1;if(N&&Number.isFinite(N.pTriplePa)&&N.pTriplePa>101325&&Number.isFinite(N.tTripleK)&&N.tTripleK>4){let e=Math.max(5e4,ae+oe),t=1/N.tTripleK-E/e*Math.log(101325/N.pTriplePa);t>1/Math.max(F,10)&&(se=Math.max(4,Math.min(F-1,1/t)),L=!0)}let R=Ee(F,se,a),z=R===s.gas,B=R===s.liquid,ce=r?.phases?.solid||null,le=r?.phases?.liquid||null,ue=r?.phases?.gas||null,V=q(ce?.densityKgPerM3,q(M?.densityKgPerM3,q(S?.rhoSolid,1e3))),H=q(le?.densityKgPerM3,q(te?.densityKgPerM3,q(N?.densityKgM3,q(S?.rhoLiquid,V*.92)))),de=101325/(E*Math.max(se,a)),U=q(ue?.densityKgPerM3,q(ne?.densityKgPerM3,Math.max(.05,de))),fe=z?U:B?H:V,pe=q(M?.bulkModulusPa,q(S?.bulkModulusPa,22e8)),me=q(te?.bulkModulusPa,o===`H2O`?q(S?.bulkModulusPa,57e8)*.38:Math.max(1e8,pe*.35)),he=Math.max(101325,U*E*Math.max(se,a)*1.4),ge=z?he:B?me:pe,G=q(M?.shearModulusPa,q(S?.shearModulusPa,Math.max(1e8,pe*.38))),K=q((S?.yieldMPa||0)*1e6,Math.max(1e6,G*.004)),ye=q(M?.heatCapacityJPerKgK,q(S?.cpJKgK,Math.max(120,3*W/Math.max(1e-4,T)))),be=q(te?.heatCapacityJPerKgK,q(N?.cpJPerKgK,ye*1.08)),we=l?Object.values(l.atomCounts).reduce((e,t)=>e+t,0):2,Te=we<=1?2.5:we===2?3.5:4,Y=q(ne?.heatCapacityJPerKgK,Math.max(250,Te*E)),De=z?Y:B?be:ye,Oe=q(M?.thermalConductivityWPerMK,q(S?.thermalCondWMK,2)),ke=q(te?.thermalConductivityWPerMK,Math.max(.15,Oe*.35)),Ae=q(ne?.thermalConductivityWPerMK,.04),X=z?Ae:B?ke:Oe,Z=ae,Q=oe,je=T/Math.max(100,H),Me=Math.max(15e-5,Math.min(.05,18e-8*Math.sqrt(Math.max(1e-4,T*F))/Math.max(1e-7,je)**(2/3))),Ne=Math.max(5e-6,Math.min(8e-5,18e-6*Math.sqrt(Math.max(.05,T/.02897)))),Pe=q(te?.dynamicViscosityPaS??N?.dynamicViscosityPaS??(le?.dynamicViscosityPaS>0?le.dynamicViscosityPaS:void 0)??(z?ue?.dynamicViscosityPaS>0?ue.dynamicViscosityPaS:ne?.dynamicViscosityPaS:void 0),z?Ne:Me),Fe=602214076e15,Ie=Math.max(100,H)*Fe/Math.max(1e-4,T),Le=Math.max(.004,Math.min(3.5,.16*(Q*T/Fe)*Ie**(2/3))),Re=q(te?.surfaceTensionNPerM??N?.surfaceTensionNPerM??(le?.surfaceTensionNPerM>0?le.surfaceTensionNPerM:void 0)??S?.surfaceTensionNPerM,Le),$=+(!z&&!B&&G>0),ze=Array.isArray(S?.albedoLinear)&&S.albedoLinear.length===3?S.albedoLinear:[.55,.58,.62],Be=Array.isArray(S?.f0Rgb)&&S.f0Rgb.length===3?S.f0Rgb:[.04,.04,.04],Ve=Number.isFinite(S?.metallic)?S.metallic:$>.5?.8:0,He=Number.isFinite(S?.roughness)?S.roughness:$>.5?.35:.08,Ue=_(l&&l.elementCount===1&&g&&!_(o)?g:_(o)?o:c)||_(c)||(l&&l.elementCount===1&&g?_(g):null),We=Ue?x(Ue):Object.freeze([]),Ge=Number.isFinite(Number(n))&&Number(n)>0?Number(n):r?.materialId||p(c);return Object.freeze({key:c,formula:o,opticalMaterialId:Ge,defaultPhaseId:R,isAmbientGas:z,isAmbientLiquid:B,rho0:fe,rhoSolid:V,rhoLiq:H,rhoGas:U,kBulkPa:ge,gShearPa:G,yieldPa:K,tMeltK:F,tBoilK:se,sublimatesAt1Atm:L,cpActive:De,cpSolid:ye,cpLiq:be,cpGas:Y,kThActive:X,dhFus:Z,dhVap:Q,viscPaS:Pe,surfaceTensionNPerM:Re,solidFlag:$,molarMassKgMol:T,rSpecGas:E,albedoLinear:Object.freeze([...ze]),f0Rgb:Object.freeze([...Be]),metallic:Ve,roughness:He,polytopeRecord:Ue,polytopes:We,polytopeAccuracyTier:Ue?.accuracyTier||`tier-3-theoretical-envelope`,polytopeAvailable:We.length>0})}function Oe(e){let t=g({equation:e.equation,reactants:e.reactants,products:e.products});if(t&&Number.isFinite(t.reactionEnthalpyJPerBalancedEquation))return{dHJPerEq:t.reactionEnthalpyJPerBalancedEquation,source:t.model||`nist-janaf`};if(e.familyId===`fuel-and-hydrocarbon-combustion`&&e.reactants?.length===2){let t=e.reactants.find(e=>e.formula!==`O2`),n=t?Se(t.formula):null,r=Number(n?.atomCounts?.[6])||0,i=Number(n?.atomCounts?.[1])||0,a=m(`CO2`),o=m(`H2O`,`gas`),s=m(`CH4`);if(n?.elementCount===2&&r>=1&&i===2*r+2&&a&&o&&s){let e=s.standardFormationEnthalpyJPerMol+(r-1)*-20630,n=r*a.standardFormationEnthalpyJPerMol+.5*i*o.standardFormationEnthalpyJPerMol-e;if(Number.isFinite(n)&&n<0)return{dHJPerEq:n*t.coefficient,source:`nist-janaf-alkane-homologous-series`}}}let n=Number(e?.energetics?.reactionEnthalpyJPerBalancedEquation);if(Number.isFinite(n)){let t=String(e?.energetics?.model||`gate2-candidate-energetics`);return Array.isArray(e?.reactants)&&e.reactants.some(e=>xe(e?.formula)===`N2`)&&t.startsWith(`heuristic-`)?null:{dHJPerEq:n,source:t}}return null}function ke(e,t,n,r){let i=ye[e.familyId]||{eaBaseK:9500,preExpS1:1e5,bepAlpha:.04,etBeta:0},a=i.eaBaseK;if(i.bepAlpha>0&&r<0&&(a-=i.bepAlpha*(-r/W)),i.etBeta>0){let e=Y(t),r=Y(n);if(e!=null&&r!=null){let t=Math.abs(e-r);t>.8&&(a-=i.etBeta*(t-.8))}}return a=Math.max(900,Math.min(18e3,a)),{eaOverRK:a,preExpS1:i.preExpS1}}function Ae({materialKeys:e=null,mechanicsMaterialTable:t=null,thermalMaterialTable:r=null,enableReactions:i=!0,enableAirCombustion:a=!1,refTempK:o=293.15}={}){let s=we(t),c=Te(r),l=[],u=new Set,d=new Set,f=(e,t=null)=>{let n=String(e||``).trim();if(!n)return;let r=xe(n);if(!r)return;let i=Number.isFinite(Number(t))&&Number(t)>0?Number(t):p(n),a=r.toLowerCase(),o=`${a}|${i}`;u.has(o)||t==null&&d.has(a)&&n.toLowerCase()===a||(u.add(o),d.add(a),l.push({rawKey:n,formula:r,studioMaterialId:i,isMixtureBackground:ve(n)}))};if(t?.metadata?.length)for(let e of t.metadata)f(e.material,e.materialId);if(Array.isArray(e))for(let t of e)typeof t==`string`?f(t):t&&typeof t==`object`&&f(t.material||t.key||t.formula,t.materialId);l.length===0&&f(`H2O`),a&&!d.has(`o2`)&&l.length<16&&f(`O2`);let m=[];if(i&&l.length>=2){let e=new Set,t=t=>{let n=l.length;for(let r=0;r<n;r+=1){if(l[r].isMixtureBackground)continue;let i=Math.max(r+1,t);for(let t=i;t<n;t+=1){if(l[t].isMixtureBackground)continue;let n=l[r].formula,i=l[t].formula;if(!n||!i||n===i||!Se(n)||!Se(i))continue;let a=n<i?`${n}|${i}`:`${i}|${n}`;if(e.has(a))continue;e.add(a);let o=null;try{o=v(n,i,{includeHighTempGasification:!0})}catch{continue}let s=(o?.candidates||[]).find(e=>e?.atomBalance?.balanced);if(!s)continue;let c=Oe(s);if(!c||!Number.isFinite(c.dHJPerEq))continue;let u=c.dHJPerEq<-1e4,d=c.dHJPerEq>1e4&&!String(c.source||``).startsWith(`heuristic-`)&&s.familyId===`high-temp-gasification-and-nox`;if(!(!u&&!d)){m.push({idxA:r,idxB:t,fA:n,fB:i,cand:s,enth:c,isEndothermic:d});for(let e of s.products||[])e?.formula&&l.length<16&&f(e.formula)}}}},n=l.length;t(0),l.length>n&&t(n)}let h=[],g=new Map;for(let e=0;e<l.length&&e<16;e+=1){let t=l[e],n=s.get(t.rawKey.toLowerCase())||s.get(t.formula.toLowerCase())||null,r=c.get(t.rawKey.toLowerCase())||c.get(t.formula.toLowerCase())||null,i=De(t.formula,{studioMaterialKey:t.rawKey,studioMaterialId:t.studioMaterialId,mechTableEntry:n,thermalTableEntry:r,refTempK:o});h.push(i);let a=i.formula.toLowerCase();(!g.has(a)||!t.isMixtureBackground)&&g.set(a,e)}let _=h.length,y=new Float32Array(_*32),b=new Uint32Array(Math.max(1,_)*4);for(let e=0;e<_;e+=1){let t=h[e],n=e*32;y[n+0]=t.rho0,y[n+1]=t.kBulkPa,y[n+2]=t.gShearPa,y[n+3]=t.yieldPa,y[n+4]=t.tMeltK,y[n+5]=t.tBoilK,y[n+6]=t.cpActive,y[n+7]=t.kThActive,y[n+8]=t.dhFus,y[n+9]=t.dhVap,y[n+10]=t.viscPaS,y[n+11]=t.solidFlag,y[n+12]=t.rhoSolid,y[n+13]=t.rhoLiq,y[n+14]=t.rhoGas,y[n+15]=t.cpSolid,y[n+16]=t.molarMassKgMol,y[n+17]=t.rSpecGas,y[n+18]=t.cpLiq,y[n+19]=t.cpGas,y[n+20]=t.opticalMaterialId,y[n+21]=t.defaultPhaseId,y[n+22]=+!!t.polytopeAvailable,y[n+23]=t.surfaceTensionNPerM,y[n+24]=t.albedoLinear[0],y[n+25]=t.albedoLinear[1],y[n+26]=t.albedoLinear[2],y[n+27]=t.metallic,y[n+28]=t.f0Rgb[0],y[n+29]=t.f0Rgb[1],y[n+30]=t.f0Rgb[2],y[n+31]=t.roughness;let r=e*4;b[r+0]=t.opticalMaterialId>>>0,b[r+1]=e>>>0,b[r+2]=t.defaultPhaseId>>>0,b[r+3]=!!t.isAmbientGas|(t.polytopeAvailable?2:0)}let x=n(h.map((e,t)=>({materialId:t,materialKey:e.formula,accuracyTier:e.polytopeAccuracyTier,polytopes:e.polytopes}))),S=[];for(let e of m){if(S.length>=32)break;let{idxA:t,idxB:n,fA:r,fB:i,cand:a,enth:o,isEndothermic:s}=e;if(t>=_||n>=_)continue;let c=a.reactants.find(e=>xe(e.formula).toLowerCase()===r.toLowerCase()),l=a.reactants.find(e=>xe(e.formula).toLowerCase()===i.toLowerCase());if(!c||!l)continue;let u=c.coefficient*Math.max(1e-4,ee(c.atomCounts)),d=l.coefficient*Math.max(1e-4,ee(l.atomCounts)),f=u+d;if(!(f>0))continue;let p=4294967295,m=4294967295,v=0,y=0,b=0,x=0;h[t]?.isAmbientGas&&(b+=c.coefficient),h[n]?.isAmbientGas&&(b+=l.coefficient);let C=[];for(let e of a.products||[]){let t=xe(e.formula),n=e.coefficient*Math.max(1e-4,ee(e.atomCounts)),r=g.has(t.toLowerCase())?g.get(t.toLowerCase()):4294967295,i=r===4294967295?null:h[r],a=i?i.isAmbientGas:!1;a?(v+=n,x+=e.coefficient,m===4294967295&&r!==4294967295&&(m=r)):(y+=n,p===4294967295&&r!==4294967295&&(p=r)),r!==4294967295&&C.length<4&&C.push({matIdx:r,formula:t,mass:n,isGas:a})}let w=Math.max(1e-9,v+y),T=v/w,E=1-T,D=[4294967295,4294967295,4294967295,4294967295],O=[0,0,0,0],k=0,A=Math.max(1e-9,C.reduce((e,t)=>e+t.mass,0)),j=[];for(let e=0;e<C.length;e+=1){let t=C[e];D[e]=t.matIdx>>>0,O[e]=t.mass/A,t.isGas&&(k|=1<<e),j.push(Object.freeze({matIdx:t.matIdx,formula:t.formula,massFrac:O[e],isGas:t.isGas}))}let M=-o.dHJPerEq/f,te=0;if(s&&o.dHJPerEq>0){let e=x-b,t=Math.max(55,Math.max(0,e)*140+35);te=Math.max(650,Math.min(3500,o.dHJPerEq/t))}let ne=ke(a,r,i,o.dHJPerEq),N=+!!s;S.push(Object.freeze({matA:t,matB:n,prodCondIdx:p,prodGasIdx:m,prodSlots:Object.freeze(D),prodFracs:Object.freeze(O),gasProdMask:k,products:Object.freeze(j),stoichRatioBPerA:d/u,qRxnJKgTot:M,gasMassFrac:T,condMassFrac:E,tEqMinK:te,isEndothermic:!!s,ruleFlags:N,eaOverRK:ne.eaOverRK,preExpS1:ne.preExpS1,mReactTotKgPerEq:f,dHJPerEq:o.dHJPerEq,equation:a.equation,familyId:a.familyId,enthalpySource:o.source}))}let C=new ArrayBuffer(Math.max(1,S.length)*80),w=new Uint32Array(C),T=new Float32Array(C);for(let e=0;e<S.length;e+=1){let t=S[e],n=e*20;w[n+0]=t.matA>>>0,w[n+1]=t.matB>>>0,w[n+2]=t.prodSlots[0]>>>0,w[n+3]=t.prodSlots[1]>>>0,w[n+4]=t.prodSlots[2]>>>0,w[n+5]=t.prodSlots[3]>>>0,w[n+6]=(t.gasProdMask&15|(t.ruleFlags&255)<<8)>>>0,w[n+7]=0,T[n+8]=t.stoichRatioBPerA,T[n+9]=t.qRxnJKgTot,T[n+10]=t.prodFracs[0],T[n+11]=t.prodFracs[1],T[n+12]=t.prodFracs[2],T[n+13]=t.prodFracs[3],T[n+14]=t.gasMassFrac,T[n+15]=t.tEqMinK,T[n+16]=t.eaOverRK,T[n+17]=t.preExpS1,T[n+18]=t.mReactTotKgPerEq,T[n+19]=Math.abs(t.dHJPerEq)}let E=be(JSON.stringify({mats:h.map(e=>[e.formula,e.opticalMaterialId,e.rho0,e.kBulkPa,e.gShearPa,e.yieldPa,e.tMeltK,e.tBoilK,e.viscPaS,e.surfaceTensionNPerM]),rxns:S.map(e=>[e.matA,e.matB,e.equation,e.qRxnJKgTot])}));return Object.freeze({schema:`ulg2.sse1-gate12-polytope-bridge.v1`,fingerprint:E,materialCount:_,materials:Object.freeze(h),materialBankFloat32:y,materialIdMapU32:b,polytopeBank:x,polytopeHeaderFloats:4,polytopeDirEntryFloats:4,reactionCount:S.length,reactionRules:Object.freeze(S),reactionRulesBuffer:C,scientificValidation:!1})}const X=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256}),Z=`
const SS_DIR_MAGIC_U32: u32 = 0x53534531u;
const SS_TILE_AUX_MAGIC_U32: u32 = 0x53535431u;
const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;

struct Gate2Params {
  grid_dims: vec4<u32>,    // [nx, ny, nz, max_active]
  counts: vec4<u32>,       // [cap, material_count, rule_count, flags] (b0=rxn, b1=wall, b2=box, b3=press, b4=mech, b5=rad, b6=ambAir)
  step_cfg: vec4<f32>,     // [dt, dx, ambient_p_pa, reaction_rate_scale]
  bounds_lo: vec4<f32>,    // [xmin, ymin, zmin, max_pressure_pa]
  wall_t0: vec4<f32>,      // [T_xMin, T_xMax, T_yMin, T_yMax] (0 = adiabatic face)
  wall_t1: vec4<f32>,      // [T_zMin, T_zMax, wall_layer_m, wall_rate_scale]
  box_min: vec4<f32>,      // [box_ox, box_oy, box_oz, gravity_mag]
  box_max: vec4<f32>,      // [box_ox + bx, box_oy + by, box_oz + bz, gravity_sentinel]
  amb_env: vec4<f32>,      // [ambient_temp_k, ambient_rh, ambient_air_flag, 0.0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus, l_vap, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_mat_id, default_phase_id, polytope_avail, surface_tension_n_m]
  pbr0: vec4<f32>,   // [albedo.xyz, metallic]
  pbr1: vec4<f32>,   // [f0.xyz, roughness]
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};

struct Gate2Rule {
  ids0: vec4<u32>,   // [matA, matB, prod0, prod1]
  ids1: vec4<u32>,   // [prod2, prod3, gasProdMask | (ruleFlags << 8), phaseReqMask]
  stoich: vec4<f32>, // [stoichRatioBPerA, qRxnJKgTot (signed), prodFrac0, prodFrac1]
  prod23: vec4<f32>, // [prodFrac2, prodFrac3, gasMassFrac, tEqMinK]
  kin: vec4<f32>,    // [eaOverRK, preExpS1, mReactTotKgPerEq, absDHJPerEq]
};

fn ss_unsign_order_i32(u: u32) -> i32 { return bitcast<i32>(u ^ 0x80000000u); }

fn ss_dir_header_ok(magic: u32, ver: u32, status: u32) -> bool {
  return (magic == SS_DIR_MAGIC_U32) && (ver == 1u || ver == 2u) && ((status & 3u) == 3u) && ((status & 28u) == 0u);
}

fn ss_dir_aux_safe(dir_len: u32, w32: u32, w17: u32) -> u32 {
  if (dir_len < 48u || w32 > dir_len || w17 > dir_len - w32) { return SS_DIR_INVALID_CELL; }
  let aux = w32 + w17;
  if (aux > dir_len || dir_len - aux < 16u) { return SS_DIR_INVALID_CELL; }
  return aux;
}

fn ss_dir_lookup_o1(
  ss_dir: ptr<storage, array<u32>, read>,
  c: vec3<i32>,
  dir_len: u32,
  tmin: vec3<i32>,
  tdims: vec3<i32>,
  lut_off: u32
) -> u32 {
  let rel = c - tmin;
  if (rel.x < 0 || rel.y < 0 || rel.z < 0 || rel.x >= tdims.x || rel.y >= tdims.y || rel.z >= tdims.z) {
    return SS_DIR_INVALID_CELL;
  }
  let lut_idx = (u32(rel.x) * u32(tdims.y) + u32(rel.y)) * u32(tdims.z) + u32(rel.z);
  if (lut_off > dir_len || lut_idx >= dir_len - lut_off) { return SS_DIR_INVALID_CELL; }
  return (*ss_dir)[lut_off + lut_idx];
}

fn g2_arrhenius(t_k: f32, pre_exp: f32, ea_r: f32) -> f32 {
  let t_safe = max(t_k, 50.0);
  let expo = clamp(-(ea_r / t_safe), -60.0, 20.0);
  return pre_exp * exp(expo);
}

fn g2_cp_triplet(mat: UnifiedMatRow) -> vec3<f32> {
  let cp_base = max(120.0, mat.thermo.z);
  let cp_s = max(120.0, select(cp_base, mat.em.w, mat.em.w > 1.0));
  let cp_l = max(120.0, select(cp_s * 1.08, mat.nuc.z, mat.nuc.z > 1.0));
  let cp_g = max(120.0, select(cp_base, mat.nuc.w, mat.nuc.w > 1.0));
  return vec3<f32>(cp_s, cp_l, cp_g);
}

fn g2_phase_cp(mat: UnifiedMatRow, melt_f: f32, vap_f: f32) -> f32 {
  let cps = g2_cp_triplet(mat);
  let cp_cond = mix(cps.x, cps.y, clamp(melt_f, 0.0, 1.0));
  return mix(cp_cond, cps.z, clamp(vap_f, 0.0, 1.0));
}

fn g2_phase_bounds(mat: UnifiedMatRow, p_amb_in: f32) -> vec4<f32> {
  let tm = max(4.0, mat.thermo.x);
  let tb_1atm = max(4.0, mat.thermo.y);
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = max(0.0, mat.phase.y);
  let r_spec = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
  let p_amb = max(1.0, p_amb_in);
  let subl_1atm = tb_1atm < tm;
  var tb_p = tb_1atm;
  let dh_cc = select(dh_v, dh_v + dh_f, subl_1atm);
  if (dh_cc > 1.0e4 && abs(p_amb - 101325.0) > 100.0) {
    let inv_tb = (1.0 / tb_1atm) - (r_spec / dh_cc) * log(clamp(p_amb / 101325.0, 1.0e-5, 1.0e4));
    tb_p = clamp(1.0 / max(inv_tb, 1.0 / max(tb_1atm * 2.8, tm + 10.0)), 4.0, max(tb_1atm * 2.8, tm + 10.0));
  }
  let is_subl = select(0.0, 1.0, tb_p <= tm + 0.5);
  let t_crit = max(max(tb_1atm, tm) * 1.65, tm + 80.0);
  let watson = pow(clamp((t_crit - tb_p) / max(t_crit - tb_1atm, 20.0), 0.0, 1.0), 0.38);
  let dh_v_base = select(dh_v * watson, dh_v, tb_p <= tb_1atm);
  let dh_v_eff = select(dh_v_base, dh_f + dh_v_base, is_subl > 0.5);
  return vec4<f32>(tm, tb_p, dh_v_eff, is_subl);
}

fn g2_h_from_state(mat: UnifiedMatRow, t_k: f32, melt_f: f32, vap_f: f32, p_amb: f32) -> f32 {
  let cps = g2_cp_triplet(mat);
  let pb = g2_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let mf = clamp(melt_f, 0.0, 1.0);
  let vf = clamp(vap_f, 0.0, 1.0);
  let tc = clamp(t_k, 4.0, 10000.0);
  if (pb.w > 0.5) {
    if (vf >= 1.0) { return cps.x * tb + dh_v + cps.z * max(0.0, tc - tb); }
    if (vf > 0.0) { return cps.x * tb + vf * dh_v; }
    if (mf > 0.5 && tc > tm) {
      return cps.x * tm + dh_f + cps.y * (tc - tm);
    }
    return cps.x * tc;
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (vf >= 1.0) { return h_boil1 + cps.z * max(0.0, tc - tb); }
  if (vf > 0.0) { return h_boil0 + vf * dh_v; }
  if (mf >= 1.0) { return h_liq0 + cps.y * max(0.0, tc - tm); }
  if (mf > 0.0) { return h_sol + mf * dh_f; }
  return cps.x * tc;
}

fn g2_state_from_h(mat: UnifiedMatRow, h_in: f32, p_amb: f32) -> vec3<f32> {
  let cps = g2_cp_triplet(mat);
  let pb = g2_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let h = max(cps.x * 4.0, h_in);
  if (pb.w > 0.5) {
    let h_sub0 = cps.x * tb;
    let h_sub1 = h_sub0 + dh_v;
    if (h <= h_sub0) {
      return vec3<f32>(clamp(h / cps.x, 4.0, 6500.0), 0.0, 0.0);
    }
    if (h <= h_sub1 && dh_v > 1.0) {
      let vf = clamp((h - h_sub0) / dh_v, 0.0, 1.0);
      return vec3<f32>(clamp(tb, 4.0, 6500.0), vf, vf);
    }
    return vec3<f32>(clamp(tb + (h - h_sub1) / cps.z, 4.0, 6500.0), 1.0, 1.0);
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (h <= h_sol) {
    return vec3<f32>(clamp(h / cps.x, 4.0, 6500.0), 0.0, 0.0);
  }
  if (h <= h_liq0 && dh_f > 1.0) {
    return vec3<f32>(clamp(tm, 4.0, 6500.0), clamp((h - h_sol) / dh_f, 0.0, 1.0), 0.0);
  }
  if (h <= h_boil0) {
    return vec3<f32>(clamp(tm + (h - h_liq0) / cps.y, 4.0, 6500.0), 1.0, 0.0);
  }
  if (h <= h_boil1 && dh_v > 1.0) {
    return vec3<f32>(clamp(tb, 4.0, 6500.0), 1.0, clamp((h - h_boil0) / dh_v, 0.0, 1.0));
  }
  return vec3<f32>(clamp(tb + (h - h_boil1) / cps.z, 4.0, 6500.0), 1.0, 1.0);
}

fn g2_emissivity(mat: UnifiedMatRow, t_k: f32, is_gas: bool) -> f32 {
  if (is_gas) { return 0.12; }
  let f0_avg = clamp((mat.pbr1.x + mat.pbr1.y + mat.pbr1.z) * 0.33333334, 0.02, 0.98);
  let metal = clamp(mat.pbr0.w, 0.0, 1.0);
  let rough = clamp(mat.pbr1.w, 0.0, 1.0);
  let hr_boost = 1.0 + metal * clamp((t_k - 300.0) / 1800.0, 0.0, 0.65);
  let eps_base = clamp((1.0 - f0_avg) * hr_boost + 0.12 * rough * metal, 0.06, 0.96);
  return mix(max(0.80, eps_base), eps_base, metal);
}
`,Q=`
${Z}
${r}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read> rxn_state: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> cell_species: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read> polytope_bank: array<f32>;

fn g2_lookup_polytope_base(mat_idx: u32) -> u32 {
  let bank_len = arrayLength(&polytope_bank);
  if (bank_len < 8u) { return 0xffffffffu; }
  let mat_cnt = u32(polytope_bank[0u]);
  if (mat_idx >= mat_cnt) { return 0xffffffffu; }
  let d = 4u + mat_idx * 4u;
  if (d + 3u >= bank_len) { return 0xffffffffu; }
  let poly_cnt = u32(polytope_bank[d + 2u]);
  if (poly_cnt == 0u) { return 0xffffffffu; }
  let off = u32(polytope_bank[d + 1u]);
  if (off >= bank_len) { return 0xffffffffu; }
  return off;
}

var<workgroup> sh_info: vec4<u32>;
var<workgroup> sh_m0: array<vec4<f32>, 32>;
var<workgroup> sh_m1: array<vec4<f32>, 32>;
var<workgroup> sh_m2: array<vec4<f32>, 32>;
var<workgroup> sh_m3: array<vec4<f32>, 32>;
var<workgroup> sh_th: array<vec4<f32>, 32>; // [T_weighted, C_tot, T_max, P_gas_sum]
var<workgroup> sh_cvol: array<f32, 32>;     // condensed parcel excluded volume in cell
var<workgroup> sh_pboil: array<vec4<f32>, 32>; // [nrt_boil, p_boil_cap, gas_vol_sum, 0]

@compute @workgroup_size(32)
fn sse1_gate2_cell_reduce(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let aid = wgid.x;
  let tid = lid.x;
  if (tid == 0u) {
    let dir_len = arrayLength(&ss_dir);
    var s0 = 0u;
    var cnt0 = 0u;
    var mem0 = 0u;
    if (dir_len >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {
      let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
      if (aux != SS_DIR_INVALID_CELL && ss_dir[aux] == SS_TILE_AUX_MAGIC_U32) {
        let off_base = ss_dir[30u];
        let mem_base = ss_dir[31u];
        if (off_base <= dir_len && aid + 1u < dir_len - off_base && mem_base <= dir_len) {
          let s_i = ss_dir[off_base + aid];
          let e_i = ss_dir[off_base + aid + 1u];
          if (e_i > s_i && e_i <= dir_len - mem_base) {
            s0 = s_i;
            cnt0 = e_i - s_i;
            mem0 = mem_base;
          }
        }
      }
    }
    sh_info = vec4<u32>(s0, cnt0, mem0, 0u);
  }
  let info = workgroupUniformLoad(&sh_info);
  let start = info.x;
  let cnt = info.y;
  let mem_base = info.z;
  let cap = gp.counts.x;
  let n_mats = max(1u, arrayLength(&materials));
  let dx = max(1.0e-4, gp.step_cfg.y);
  let cell_vol = dx * dx * dx;
  let p_amb = gp.step_cfg.z;

  var m0 = vec4<f32>(0.0);
  var m1 = vec4<f32>(0.0);
  var m2 = vec4<f32>(0.0);
  var m3 = vec4<f32>(0.0);
  var e_sum = 0.0;
  var c_sum = 0.0;
  var t_max = 0.0;
  var nrt_real_sum = 0.0;
  var nrt_boil_sum = 0.0;
  var p_boil_cap = 0.0;
  var gas_vol_sum = 0.0;
  var cond_vol = 0.0;

  for (var base = 0u; base < cnt; base = base + 32u) {
    let idx = base + tid;
    if (idx < cnt) {
      let pi = ss_dir[mem_base + start + idx];
      if (pi < cap) {
        let pos_m = p_soa[pi];
        let mass = pos_m.w;
        if (mass > 0.0) {
          let sth = p_soa[2u * cap + pi];
          let melt_f = clamp(sth.x, 0.0, 1.0);
          let vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);
          let rx_s = rxn_state[pi];
          let rx_prog = clamp(rx_s.x, 0.0, 1.0);
          let gas_prod_f = clamp(rx_s.y, 0.0, 1.0);
          let t_p = clamp(sth.w, 4.0, 10000.0);
          let mid = min(mpm_meta[pi].mat_id, n_mats - 1u);
          let mat = materials[mid];
          let cp_p = g2_phase_cp(mat, melt_f, vap_f);
          let c_p = mass * cp_p;
          let active_react_m = mass * max(0.0, 1.0 - rx_prog);
          if (mid == 0u) { m0.x += active_react_m; }
          else if (mid == 1u) { m0.y += active_react_m; }
          else if (mid == 2u) { m0.z += active_react_m; }
          else if (mid == 3u) { m0.w += active_react_m; }
          else if (mid == 4u) { m1.x += active_react_m; }
          else if (mid == 5u) { m1.y += active_react_m; }
          else if (mid == 6u) { m1.z += active_react_m; }
          else if (mid == 7u) { m1.w += active_react_m; }
          else if (mid == 8u) { m2.x += active_react_m; }
          else if (mid == 9u) { m2.y += active_react_m; }
          else if (mid == 10u) { m2.z += active_react_m; }
          else if (mid == 11u) { m2.w += active_react_m; }
          else if (mid == 12u) { m3.x += active_react_m; }
          else if (mid == 13u) { m3.y += active_react_m; }
          else if (mid == 14u) { m3.z += active_react_m; }
          else if (mid == 15u) { m3.w += active_react_m; }

          e_sum += c_p * t_p;
          c_sum += c_p;
          t_max = max(t_max, t_p);

          // Real-gas EOS partial pressure P_gas = Z_poly(T, P) * (m_gas / V_free) * R_spec * T
          // Respects BOTH Amagat multi-level parcel volumes (L0/L1/L2 room air) AND
          // Clausius-Clapeyron vapor-liquid saturation P_sat(T) for boiling condensed species.
          let pb = g2_phase_bounds(mat, p_amb);
          let is_gas_mat = (mat.nuc2.y >= 2.5);
          let g_frac = select(max(vap_f, gas_prod_f), 1.0, is_gas_mat);
          let rho_cond = max(100.0, select(mat.em.x, mat.em.y, melt_f >= 0.5));
          if (g_frac < 0.99) {
            cond_vol += (mass * (1.0 - g_frac)) / rho_cond;
          }
          if (g_frac > 0.01) {
            let r_spec = max(20.0, mat.nuc.y);
            let vel_v0_r1 = p_soa[cap + pi];
            let j_r1 = clamp(p_soa[3u * cap + pi].w, 0.4, 3.0);
            let p_vol_cur = max(1.0e-9, vel_v0_r1.w) * j_r1;
            let eff_vol = max(cell_vol, p_vol_cur);
            let nrt_part = mass * g_frac * r_spec * t_p;
            let p_part_ideal = nrt_part / eff_vol;
            var z_real = 1.0;
            let p_eval = max(p_amb, p_part_ideal);
            let p_ref = min(p_eval, 1000.0);
            let poly_base = g2_lookup_polytope_base(mid);
            if (poly_base != 0xffffffffu && p_eval > p_ref) {
              let pa_z = eval_polytope_atlas_2d_at(&polytope_bank, poly_base, t_p, p_eval);
              if (pa_z.w >= 0.5 && pa_z.z >= 1.5 && pa_z.x > 0.0) {
                let pa_ref = eval_polytope_atlas_2d_at(&polytope_bank, poly_base, t_p, p_ref);
                if (pa_ref.w >= 0.5 && pa_ref.z >= 1.5 && pa_ref.x > 0.0) {
                  z_real = clamp(((p_eval / p_ref) * pa_ref.x) / pa_z.x, 0.5, 2.2);
                }
              }
            }
            let is_boil_cond = (mat.nuc2.y < 2.5) && (gas_prod_f <= 0.01);
            if (is_boil_cond) {
              let dh_v_cc = max(0.0, mat.phase.y);
              let t_b1_cc = max(4.0, mat.thermo.y);
              let subl_1a = t_b1_cc < max(4.0, mat.thermo.x);
              let dh_cc_v = select(dh_v_cc, dh_v_cc + max(0.0, mat.phase.x), subl_1a);
              var p_sat_cc = gp.bounds_lo.w;
              if (dh_cc_v > 1.0e4) {
                let cc_exp = clamp(-(dh_cc_v / r_spec) * (1.0 / max(t_p, 10.0) - 1.0 / t_b1_cc), -30.0, 12.0);
                p_sat_cc = 101325.0 * exp(cc_exp);
              }
              let p_sat_z = p_sat_cc * z_real;
              // Sub-boiling unsaturated ambient humidity parcel (e.g. 293 K H2O in room air)
              // shares the cell's Amagat volume with dry air (Dalton's Law); actively boiling
              // condensed steam (vap_f > 0.01, T >= T_boil) carries bounded volumetric expansion
              // overpressure above P_amb while compressed (V < V_eq), rising via P_sat(T) when
              // superheated and decaying to 0 gauge once expanded to atmospheric steam density.
              let is_sub_boil_hum = (gp.amb_env.z > 0.5) && (vap_f > 0.5) && (t_p < pb.y - 1.0);
              if (is_sub_boil_hum) {
                nrt_real_sum += min(nrt_part, p_sat_cc * p_vol_cur) * z_real;
                gas_vol_sum += p_vol_cur * g_frac;
              } else {
                let p_amb_ref = max(1000.0, p_amb);
                let exp_excess = p_amb_ref * min(0.85, 0.14 * log(max(1.0, p_part_ideal / p_amb_ref)));
                let p_boil_lim = max(p_sat_z, p_amb_ref + exp_excess);
                nrt_boil_sum += min(nrt_part, p_boil_lim * eff_vol) * z_real;
                p_boil_cap = max(p_boil_cap, p_boil_lim);
              }
            } else {
              nrt_real_sum += nrt_part * z_real;
              gas_vol_sum += p_vol_cur * g_frac;
            }
          }
        }
      }
    }
  }

  sh_m0[tid] = m0;
  sh_m1[tid] = m1;
  sh_m2[tid] = m2;
  sh_m3[tid] = m3;
  sh_th[tid] = vec4<f32>(e_sum, c_sum, t_max, nrt_real_sum);
  sh_cvol[tid] = cond_vol;
  sh_pboil[tid] = vec4<f32>(nrt_boil_sum, p_boil_cap, gas_vol_sum, 0.0);
  workgroupBarrier();

  for (var s = 16u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_m0[tid] = sh_m0[tid] + sh_m0[tid + s];
      sh_m1[tid] = sh_m1[tid] + sh_m1[tid + s];
      sh_m2[tid] = sh_m2[tid] + sh_m2[tid + s];
      sh_m3[tid] = sh_m3[tid] + sh_m3[tid + s];
      let ta = sh_th[tid];
      let tb = sh_th[tid + s];
      sh_th[tid] = vec4<f32>(ta.x + tb.x, ta.y + tb.y, max(ta.z, tb.z), ta.w + tb.w);
      sh_cvol[tid] = sh_cvol[tid] + sh_cvol[tid + s];
      let pa = sh_pboil[tid];
      let pb_r = sh_pboil[tid + s];
      sh_pboil[tid] = vec4<f32>(pa.x + pb_r.x, max(pa.y, pb_r.y), pa.z + pb_r.z, 0.0);
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let out_b = aid * 5u;
    if (out_b + 4u < arrayLength(&cell_species)) {
      let sm0 = sh_m0[0u];
      let sm1 = sh_m1[0u];
      let sm2 = sh_m2[0u];
      let sm3 = sh_m3[0u];
      let th0 = sh_th[0u];
      let pb0 = sh_pboil[0u];
      let m_tot = (sm0.x + sm0.y + sm0.z + sm0.w) + (sm1.x + sm1.y + sm1.z + sm1.w)
                + (sm2.x + sm2.y + sm2.z + sm2.w) + (sm3.x + sm3.y + sm3.z + sm3.w);
      let t_cell = select(293.15, clamp(th0.x / max(th0.y, 1.0e-6), 4.0, 10000.0), th0.y > 1.0e-6);
      let free_frac = clamp((cell_vol - sh_cvol[0u]) / cell_vol, 0.12, 1.0);
      let v_gas_eff = max(cell_vol * free_frac, pb0.z);
      let p_cap = max(1.0e5, gp.bounds_lo.w);
      let p_real_cell = th0.w / v_gas_eff;
      let p_boil_cell = min(pb0.x / v_gas_eff, pb0.y);
      let p_gas = clamp(p_real_cell + p_boil_cell, 0.0, p_cap);
      cell_species[out_b + 0u] = sm0;
      cell_species[out_b + 1u] = sm1;
      cell_species[out_b + 2u] = sm2;
      cell_species[out_b + 3u] = sm3;
      cell_species[out_b + 4u] = vec4<f32>(t_cell, th0.z, m_tot, p_gas);
    }
  }
}
`,je=`
${Z}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> cell_species: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> rules: array<Gate2Rule>;
@group(0) @binding(4) var<storage, read_write> cell_rxn: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_grad_prod: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> materials: array<UnifiedMatRow>;

fn get_sp_mass(m0: vec4<f32>, m1: vec4<f32>, m2: vec4<f32>, m3: vec4<f32>, idx: u32) -> f32 {
  if (idx == 0u) { return m0.x; }
  if (idx == 1u) { return m0.y; }
  if (idx == 2u) { return m0.z; }
  if (idx == 3u) { return m0.w; }
  if (idx == 4u) { return m1.x; }
  if (idx == 5u) { return m1.y; }
  if (idx == 6u) { return m1.z; }
  if (idx == 7u) { return m1.w; }
  if (idx == 8u) { return m2.x; }
  if (idx == 9u) { return m2.y; }
  if (idx == 10u) { return m2.z; }
  if (idx == 11u) { return m2.w; }
  if (idx == 12u) { return m3.x; }
  if (idx == 13u) { return m3.y; }
  if (idx == 14u) { return m3.z; }
  if (idx == 15u) { return m3.w; }
  return 0.0;
}

fn neighbor_gauge_p(
  naid: u32,
  sp_len: u32,
  dp_self: f32,
  p_amb: f32
) -> f32 {
  // Open ambient atmosphere cell -> 0 gauge overpressure
  if (naid == SS_DIR_INVALID_CELL || naid * 5u + 4u >= sp_len) { return 0.0; }
  let th_n = cell_species[naid * 5u + 4u];
  let p_gas_n = th_n.w;
  // Condensed liquid/solid cell with negligible gas -> Neumann zero-penetration wall BC
  if (th_n.z > 1.0e-6 && p_gas_n <= 1.0) { return dp_self; }
  return max(0.0, p_gas_n - p_amb);
}

@compute @workgroup_size(64)
fn sse1_gate2_cell_react(@builtin(global_invocation_id) gid: vec3<u32>) {
  let aid = gid.x;
  let dir_len = arrayLength(&ss_dir);
  if (dir_len < 48u || !ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) { return; }
  let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) { return; }

  let max_act = min(ss_dir[18u], gp.grid_dims.w);
  if (aid >= max_act) { return; }
  if (aid * 5u + 4u >= arrayLength(&cell_species)) { return; }
  if (aid * 8u + 7u >= arrayLength(&cell_rxn)) { return; }
  if (aid * 9u + 8u >= arrayLength(&cell_grad_prod)) { return; }

  let keys_off = ss_dir[29u];
  let k_rel = aid * 5u;
  if (keys_off > dir_len || k_rel + 4u >= dir_len - keys_off) { return; }
  let kb = keys_off + k_rel;
  let cx = ss_unsign_order_i32(ss_dir[kb + 2u]);
  let cy = ss_unsign_order_i32(ss_dir[kb + 3u]);
  let cz = ss_unsign_order_i32(ss_dir[kb + 4u]);

  let lut_off = ss_dir[aux + 1u];
  let tdims = vec3<i32>(i32(ss_dir[aux + 2u]), i32(ss_dir[aux + 3u]), i32(ss_dir[aux + 4u]));
  let tmin = vec3<i32>(bitcast<i32>(ss_dir[aux + 5u]), bitcast<i32>(ss_dir[aux + 6u]), bitcast<i32>(ss_dir[aux + 7u]));

  let m0_c = cell_species[aid * 5u + 0u];
  let m1_c = cell_species[aid * 5u + 1u];
  let m2_c = cell_species[aid * 5u + 2u];
  let m3_c = cell_species[aid * 5u + 3u];
  let th_c = cell_species[aid * 5u + 4u];
  let t_c = th_c.x;
  let p_gas_c = th_c.w;

  // Lookup 6 face neighbors in O(1) directly via canonical SST1!
  let n_xm = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx - 1, cy, cz), dir_len, tmin, tdims, lut_off);
  let n_xp = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx + 1, cy, cz), dir_len, tmin, tdims, lut_off);
  let n_ym = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx, cy - 1, cz), dir_len, tmin, tdims, lut_off);
  let n_yp = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx, cy + 1, cz), dir_len, tmin, tdims, lut_off);
  let n_zm = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx, cy, cz - 1), dir_len, tmin, tdims, lut_off);
  let n_zp = ss_dir_lookup_o1(&ss_dir, vec3<i32>(cx, cy, cz + 1), dir_len, tmin, tdims, lut_off);
  var nbrs = array<u32, 6>(n_xm, n_xp, n_ym, n_yp, n_zm, n_zp);

  let sp_len = arrayLength(&cell_species);
  let p_amb = gp.step_cfg.z;
  let dp_c = max(0.0, p_gas_c - p_amb);
  let dp_xm = neighbor_gauge_p(n_xm, sp_len, dp_c, p_amb);
  let dp_xp = neighbor_gauge_p(n_xp, sp_len, dp_c, p_amb);
  let dp_ym = select(dp_c, neighbor_gauge_p(n_ym, sp_len, dp_c, p_amb), cy > 0);
  let dp_yp = neighbor_gauge_p(n_yp, sp_len, dp_c, p_amb);
  let dp_zm = neighbor_gauge_p(n_zm, sp_len, dp_c, p_amb);
  let dp_zp = neighbor_gauge_p(n_zp, sp_len, dp_c, p_amb);

  let inv_2dx = 0.5 / max(1.0e-4, gp.step_cfg.y);
  let grad_p = vec3<f32>((dp_xp - dp_xm) * inv_2dx, (dp_yp - dp_ym) * inv_2dx, (dp_zp - dp_zm) * inv_2dx);

  var dm_dep = array<f32, 16>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  var dq_sum = array<f32, 16>(0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0);
  var prod_a = array<u32, 16>(
    0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffffffffu,
    0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffffffffu,
    0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffffffffu,
    0xffffffffu, 0xffffffffu, 0xffffffffu, 0xffffffffu
  );
  var prod_b = array<u32, 16>(
    0u, 0u, 0u, 0u, 0u, 0u, 0u, 0u,
    0u, 0u, 0u, 0u, 0u, 0u, 0u, 0u
  );

  let n_rules = min(gp.counts.z, arrayLength(&rules));
  let n_mats = max(1u, arrayLength(&materials));
  let dt = gp.step_cfg.x;
  let rate_scale = max(0.0, gp.step_cfg.w);

  if (n_rules > 0u && dt > 0.0 && rate_scale > 0.0 && (gp.counts.w & 1u) != 0u) {
    for (var r = 0u; r < n_rules; r = r + 1u) {
      let rule = rules[r];
      let mat_a = rule.ids0.x;
      let mat_b = rule.ids0.y;
      if (mat_a >= 16u || mat_b >= 16u || mat_a >= n_mats || mat_b >= n_mats) { continue; }
      let ratio_ba = max(1.0e-5, rule.stoich.x);
      let q_tot = rule.stoich.y; // signed: +exothermic, -endothermic
      let is_endo = ((rule.ids1.z >> 8u) & 1u) != 0u;
      let t_eq = max(0.0, rule.prod23.w);
      let ea_r = rule.kin.x;
      let pre_exp = rule.kin.y * rate_scale;

      // Pack all 4 stoichiometric product IDs + fractions + gas mask into 64 bits
      let p0_b = select(255u, rule.ids0.z & 255u, rule.ids0.z < 16u);
      let p1_b = select(255u, rule.ids0.w & 255u, rule.ids0.w < 16u);
      let p2_b = select(255u, rule.ids1.x & 255u, rule.ids1.x < 16u);
      let p3_b = select(255u, rule.ids1.y & 255u, rule.ids1.y < 16u);
      let p_code_a = p0_b | (p1_b << 8u) | (p2_b << 16u) | (p3_b << 24u);
      let f0_r = clamp(rule.stoich.z, 0.0, 1.0);
      let f1_r = clamp(rule.stoich.w, 0.0, 1.0);
      let f2_r = clamp(rule.prod23.x, 0.0, 1.0);
      let f0_u8 = select(u32(clamp(round(f0_r * 255.0), 0.0, 255.0)), max(1u, u32(round(f0_r * 255.0))), f0_r > 0.001);
      let f1_u8 = select(u32(clamp(round(f1_r * 255.0), 0.0, 255.0)), max(1u, u32(round(f1_r * 255.0))), f1_r > 0.001);
      let f2_u8 = select(u32(clamp(round(f2_r * 255.0), 0.0, 255.0)), max(1u, u32(round(f2_r * 255.0))), f2_r > 0.001);
      let gas_mask4 = rule.ids1.z & 15u;
      let p_code_b = (f0_u8 & 255u) | ((f1_u8 & 255u) << 8u) | ((f2_u8 & 255u) << 16u) | (gas_mask4 << 24u);

      let tm_a = max(4.0, materials[mat_a].thermo.x);
      let tb_a = max(4.0, materials[mat_a].thermo.y);
      let tm_b = max(4.0, materials[mat_b].thermo.x);
      let tb_b = max(4.0, materials[mat_b].thermo.y);
      let t_sol_a = min(tm_a, tb_a);
      let t_sol_b = min(tm_b, tb_b);

      let ma_c = get_sp_mass(m0_c, m1_c, m2_c, m3_c, mat_a);
      let mb_c = get_sp_mass(m0_c, m1_c, m2_c, m3_c, mat_b);

      // 1. Intra-cell contact reaction (exact stoichiometric limiting-reactant kinetics,
      //    Van 't Hoff thermodynamic gating for endothermic reactions, and solid-solid diffusion mobility)
      var dm_a_self = 0.0;
      var dm_b_self = 0.0;
      if (ma_c > 1.0e-9 && mb_c > 1.0e-9) {
        let t_rxn = clamp(0.5 * (t_c + max(t_c, th_c.y)), 50.0, 8000.0);
        let vh_drive = select(1.0, clamp((t_rxn - t_eq) / max(0.15 * t_eq, 60.0), 0.0, 1.0), is_endo);
        let both_solid = (t_rxn < t_sol_a) && (t_rxn < t_sol_b);
        let phase_mob = select(1.0, 0.05, both_solid);
        let k_arr = g2_arrhenius(t_rxn, pre_exp, ea_r) * vh_drive * phase_mob;
        let dm_a_lim = min(ma_c, mb_c / ratio_ba);
        dm_a_self = clamp(dm_a_lim * k_arr * dt, 0.0, 0.35 * dm_a_lim);
        dm_b_self = dm_a_self * ratio_ba;
        if (dm_a_self > 1.0e-9 * ma_c || dm_b_self > 1.0e-9 * mb_c) {
          dm_dep[mat_a] += dm_a_self;
          dm_dep[mat_b] += dm_b_self;
          dq_sum[mat_a] += dm_a_self * q_tot;
          dq_sum[mat_b] += dm_b_self * q_tot;
          prod_a[mat_a] = p_code_a;
          prod_b[mat_a] = p_code_b;
          prod_a[mat_b] = p_code_a;
          prod_b[mat_b] = p_code_b;
        } else {
          dm_a_self = 0.0;
          dm_b_self = 0.0;
        }
      }

      // 2. Symmetric 6-neighbor SST1 face contact reactions
      let ma_rem_c = max(0.0, ma_c - dm_a_self);
      let mb_rem_c = max(0.0, mb_c - dm_b_self);
      for (var ni = 0u; ni < 6u; ni = ni + 1u) {
        let naid = nbrs[ni];
        if (naid == SS_DIR_INVALID_CELL || naid * 5u + 4u >= sp_len) { continue; }
        let m0_n = cell_species[naid * 5u + 0u];
        let m1_n = cell_species[naid * 5u + 1u];
        let m2_n = cell_species[naid * 5u + 2u];
        let m3_n = cell_species[naid * 5u + 3u];
        let th_n = cell_species[naid * 5u + 4u];
        let ma_n = get_sp_mass(m0_n, m1_n, m2_n, m3_n, mat_a);
        let mb_n = get_sp_mass(m0_n, m1_n, m2_n, m3_n, mat_b);
        if (!(ma_rem_c > 1.0e-9 && mb_n > 1.0e-9) && !(mb_rem_c > 1.0e-9 && ma_n > 1.0e-9)) {
          continue;
        }
        let t_face = clamp(0.5 * (t_c + th_n.x), 50.0, 8000.0);
        let vh_f = select(1.0, clamp((t_face - t_eq) / max(0.15 * t_eq, 60.0), 0.0, 1.0), is_endo);
        let both_sol_f = (t_face < t_sol_a) && (t_face < t_sol_b);
        let k_f = g2_arrhenius(t_face, pre_exp, ea_r) * vh_f * select(1.0, 0.05, both_sol_f);

        var dm_a_n_self = 0.0;
        var dm_b_n_self = 0.0;
        if (ma_n > 1.0e-9 && mb_n > 1.0e-9) {
          let t_rn = clamp(0.5 * (th_n.x + max(th_n.x, th_n.y)), 50.0, 8000.0);
          let vh_n = select(1.0, clamp((t_rn - t_eq) / max(0.15 * t_eq, 60.0), 0.0, 1.0), is_endo);
          let both_sol_n = (t_rn < t_sol_a) && (t_rn < t_sol_b);
          let k_n = g2_arrhenius(t_rn, pre_exp, ea_r) * vh_n * select(1.0, 0.05, both_sol_n);
          let lim_n = min(ma_n, mb_n / ratio_ba);
          dm_a_n_self = clamp(lim_n * k_n * dt, 0.0, 0.35 * lim_n);
          dm_b_n_self = dm_a_n_self * ratio_ba;
        }
        let ma_rem_n = max(0.0, ma_n - dm_a_n_self);
        let mb_rem_n = max(0.0, mb_n - dm_b_n_self);

        if (ma_rem_c > 1.0e-9 && mb_rem_n > 1.0e-9) {
          let lim_a = min(ma_rem_c, mb_rem_n / ratio_ba);
          let dm_a_f = clamp(lim_a * k_f * dt, 0.0, 0.08333333 * lim_a);
          if (dm_a_f > 1.0e-9 * ma_c || dm_a_f * ratio_ba > 1.0e-9 * mb_rem_n) {
            dm_dep[mat_a] += dm_a_f;
            dq_sum[mat_a] += dm_a_f * q_tot;
            prod_a[mat_a] = p_code_a;
            prod_b[mat_a] = p_code_b;
          }
        }
        if (mb_rem_c > 1.0e-9 && ma_rem_n > 1.0e-9) {
          let lim_a = min(ma_rem_n, mb_rem_c / ratio_ba);
          let dm_a_f = clamp(lim_a * k_f * dt, 0.0, 0.08333333 * lim_a);
          let dm_b_f = dm_a_f * ratio_ba;
          if (dm_b_f > 1.0e-9 * mb_c || dm_a_f > 1.0e-9 * ma_rem_n) {
            dm_dep[mat_b] += dm_b_f;
            dq_sum[mat_b] += dm_b_f * q_tot;
            prod_a[mat_b] = p_code_a;
            prod_b[mat_b] = p_code_b;
          }
        }
      }
    }
  }

  var f0 = vec4<f32>(0.0);
  var f1 = vec4<f32>(0.0);
  var f2 = vec4<f32>(0.0);
  var f3 = vec4<f32>(0.0);
  var q0 = vec4<f32>(0.0);
  var q1 = vec4<f32>(0.0);
  var q2 = vec4<f32>(0.0);
  var q3 = vec4<f32>(0.0);

  // Exact First-Law enthalpy conservation: when clamping depleted mass fraction
  // to <= 0.5, scale deposited heat q_spec by the identical factor f_dep / raw_f
  // so multi-face reaction sums never create free enthalpy.
  if (m0_c.x > 1.0e-9) { let r = dm_dep[0] / m0_c.x; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f0.x = fc; q0.x = (dq_sum[0] * sc) / m0_c.x; }
  if (m0_c.y > 1.0e-9) { let r = dm_dep[1] / m0_c.y; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f0.y = fc; q0.y = (dq_sum[1] * sc) / m0_c.y; }
  if (m0_c.z > 1.0e-9) { let r = dm_dep[2] / m0_c.z; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f0.z = fc; q0.z = (dq_sum[2] * sc) / m0_c.z; }
  if (m0_c.w > 1.0e-9) { let r = dm_dep[3] / m0_c.w; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f0.w = fc; q0.w = (dq_sum[3] * sc) / m0_c.w; }
  if (m1_c.x > 1.0e-9) { let r = dm_dep[4] / m1_c.x; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f1.x = fc; q1.x = (dq_sum[4] * sc) / m1_c.x; }
  if (m1_c.y > 1.0e-9) { let r = dm_dep[5] / m1_c.y; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f1.y = fc; q1.y = (dq_sum[5] * sc) / m1_c.y; }
  if (m1_c.z > 1.0e-9) { let r = dm_dep[6] / m1_c.z; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f1.z = fc; q1.z = (dq_sum[6] * sc) / m1_c.z; }
  if (m1_c.w > 1.0e-9) { let r = dm_dep[7] / m1_c.w; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f1.w = fc; q1.w = (dq_sum[7] * sc) / m1_c.w; }
  if (m2_c.x > 1.0e-9) { let r = dm_dep[8] / m2_c.x; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f2.x = fc; q2.x = (dq_sum[8] * sc) / m2_c.x; }
  if (m2_c.y > 1.0e-9) { let r = dm_dep[9] / m2_c.y; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f2.y = fc; q2.y = (dq_sum[9] * sc) / m2_c.y; }
  if (m2_c.z > 1.0e-9) { let r = dm_dep[10] / m2_c.z; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f2.z = fc; q2.z = (dq_sum[10] * sc) / m2_c.z; }
  if (m2_c.w > 1.0e-9) { let r = dm_dep[11] / m2_c.w; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f2.w = fc; q2.w = (dq_sum[11] * sc) / m2_c.w; }
  if (m3_c.x > 1.0e-9) { let r = dm_dep[12] / m3_c.x; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f3.x = fc; q3.x = (dq_sum[12] * sc) / m3_c.x; }
  if (m3_c.y > 1.0e-9) { let r = dm_dep[13] / m3_c.y; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f3.y = fc; q3.y = (dq_sum[13] * sc) / m3_c.y; }
  if (m3_c.z > 1.0e-9) { let r = dm_dep[14] / m3_c.z; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f3.z = fc; q3.z = (dq_sum[14] * sc) / m3_c.z; }
  if (m3_c.w > 1.0e-9) { let r = dm_dep[15] / m3_c.w; let fc = min(0.5, r); let sc = select(1.0, fc / max(r, 1.0e-12), r > 0.5); f3.w = fc; q3.w = (dq_sum[15] * sc) / m3_c.w; }

  cell_rxn[aid * 8u + 0u] = f0;
  cell_rxn[aid * 8u + 1u] = f1;
  cell_rxn[aid * 8u + 2u] = f2;
  cell_rxn[aid * 8u + 3u] = f3;
  cell_rxn[aid * 8u + 4u] = q0;
  cell_rxn[aid * 8u + 5u] = q1;
  cell_rxn[aid * 8u + 6u] = q2;
  cell_rxn[aid * 8u + 7u] = q3;

  cell_grad_prod[aid * 9u + 0u] = vec4<f32>(grad_p, p_gas_c);
  cell_grad_prod[aid * 9u + 1u] = vec4<f32>(
    bitcast<f32>(prod_a[0]), bitcast<f32>(prod_a[1]),
    bitcast<f32>(prod_a[2]), bitcast<f32>(prod_a[3])
  );
  cell_grad_prod[aid * 9u + 2u] = vec4<f32>(
    bitcast<f32>(prod_a[4]), bitcast<f32>(prod_a[5]),
    bitcast<f32>(prod_a[6]), bitcast<f32>(prod_a[7])
  );
  cell_grad_prod[aid * 9u + 3u] = vec4<f32>(
    bitcast<f32>(prod_a[8]), bitcast<f32>(prod_a[9]),
    bitcast<f32>(prod_a[10]), bitcast<f32>(prod_a[11])
  );
  cell_grad_prod[aid * 9u + 4u] = vec4<f32>(
    bitcast<f32>(prod_a[12]), bitcast<f32>(prod_a[13]),
    bitcast<f32>(prod_a[14]), bitcast<f32>(prod_a[15])
  );
  cell_grad_prod[aid * 9u + 5u] = vec4<f32>(
    bitcast<f32>(prod_b[0]), bitcast<f32>(prod_b[1]),
    bitcast<f32>(prod_b[2]), bitcast<f32>(prod_b[3])
  );
  cell_grad_prod[aid * 9u + 6u] = vec4<f32>(
    bitcast<f32>(prod_b[4]), bitcast<f32>(prod_b[5]),
    bitcast<f32>(prod_b[6]), bitcast<f32>(prod_b[7])
  );
  cell_grad_prod[aid * 9u + 7u] = vec4<f32>(
    bitcast<f32>(prod_b[8]), bitcast<f32>(prod_b[9]),
    bitcast<f32>(prod_b[10]), bitcast<f32>(prod_b[11])
  );
  cell_grad_prod[aid * 9u + 8u] = vec4<f32>(
    bitcast<f32>(prod_b[12]), bitcast<f32>(prod_b[13]),
    bitcast<f32>(prod_b[14]), bitcast<f32>(prod_b[15])
  );
}
`,Me=`
${Z}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read> cell_rxn: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> cell_grad_prod: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(7) var<storage, read_write> rxn_state: array<vec4<f32>>;

fn read_lane_f32(v0: vec4<f32>, v1: vec4<f32>, v2: vec4<f32>, v3: vec4<f32>, idx: u32) -> f32 {
  if (idx == 0u) { return v0.x; }
  if (idx == 1u) { return v0.y; }
  if (idx == 2u) { return v0.z; }
  if (idx == 3u) { return v0.w; }
  if (idx == 4u) { return v1.x; }
  if (idx == 5u) { return v1.y; }
  if (idx == 6u) { return v1.z; }
  if (idx == 7u) { return v1.w; }
  if (idx == 8u) { return v2.x; }
  if (idx == 9u) { return v2.y; }
  if (idx == 10u) { return v2.z; }
  if (idx == 11u) { return v2.w; }
  if (idx == 12u) { return v3.x; }
  if (idx == 13u) { return v3.y; }
  if (idx == 14u) { return v3.z; }
  if (idx == 15u) { return v3.w; }
  return 0.0;
}

@compute @workgroup_size(64)
fn sse1_gate2_particle_apply(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  let cap = gp.counts.x;
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi];
  let mass = pos_m.w;
  if (!(mass > 0.0)) { return; }

  let dir_len = arrayLength(&ss_dir);
  if (dir_len < 48u || !ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) { return; }
  let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) { return; }

  let dx = max(1.0e-4, gp.step_cfg.y);
  let e2c_base = ss_dir[32u];
  let e2c_cap = ss_dir[17u];
  var aid = SS_DIR_INVALID_CELL;
  if (pi < e2c_cap && e2c_base <= dir_len && pi < dir_len - e2c_base) {
    aid = ss_dir[e2c_base + pi];
  }
  if (aid == SS_DIR_INVALID_CELL) {
    let lut_off = ss_dir[aux + 1u];
    let tdims = vec3<i32>(i32(ss_dir[aux + 2u]), i32(ss_dir[aux + 3u]), i32(ss_dir[aux + 4u]));
    let tmin = vec3<i32>(bitcast<i32>(ss_dir[aux + 5u]), bitcast<i32>(ss_dir[aux + 6u]), bitcast<i32>(ss_dir[aux + 7u]));
    let chart_o = vec3<f32>(
      bitcast<f32>(ss_dir[aux + 10u]),
      bitcast<f32>(ss_dir[aux + 11u]),
      bitcast<f32>(ss_dir[aux + 12u])
    );
    let inv_dx_s = max(1.0e-4, bitcast<f32>(ss_dir[aux + 14u]));
    let c_raw = vec3<i32>(floor((pos_m.xyz - chart_o) * inv_dx_s));
    let c_clamped = clamp(c_raw, tmin, tmin + tdims - vec3<i32>(1));
    aid = ss_dir_lookup_o1(&ss_dir, c_clamped, dir_len, tmin, tdims, lut_off);
  }
  if (aid == SS_DIR_INVALID_CELL || aid * 8u + 7u >= arrayLength(&cell_rxn) || aid * 9u + 8u >= arrayLength(&cell_grad_prod)) {
    return;
  }

  let n_mats = max(1u, arrayLength(&materials));
  var mt = mpm_meta[pi];
  var mid = min(mt.mat_id, n_mats - 1u);
  var mat = materials[mid];
  let p_amb_live = gp.step_cfg.z;
  let law_press = (gp.counts.w & 8u) != 0u;
  let law_mech = (gp.counts.w & 16u) != 0u;
  let law_rad = (gp.counts.w & 32u) != 0u;

  var vel_v0 = p_soa[cap + pi];
  var sth = p_soa[2u * cap + pi];
  var c0_vap = p_soa[6u * cap + pi];
  var rx_s = rxn_state[pi];

  var melt_f = clamp(sth.x, 0.0, 1.0);
  var vap_f = clamp(c0_vap.w, 0.0, 1.0);
  var t_p = clamp(sth.w, 4.0, 10000.0);
  var rx_prog = clamp(rx_s.x, 0.0, 1.0);
  var gas_prod_f = clamp(rx_s.y, 0.0, 1.0);
  var q_cum = rx_s.z;

  // 1. Apply exact mass-conserving Gate 2 reaction extent & signed enthalpy deposit
  //    (supports up to 4 stoichiometric products via deterministic golden-ratio CDF splitting)
  if (mid < 16u && rx_prog < 0.999) {
    let f0 = cell_rxn[aid * 8u + 0u];
    let f1 = cell_rxn[aid * 8u + 1u];
    let f2 = cell_rxn[aid * 8u + 2u];
    let f3 = cell_rxn[aid * 8u + 3u];
    let q0 = cell_rxn[aid * 8u + 4u];
    let q1 = cell_rxn[aid * 8u + 5u];
    let q2 = cell_rxn[aid * 8u + 6u];
    let q3 = cell_rxn[aid * 8u + 7u];
    let f_dep = read_lane_f32(f0, f1, f2, f3, mid);
    let q_spec = read_lane_f32(q0, q1, q2, q3, mid);

    if (f_dep > 1.0e-7 && abs(q_spec) > 0.0) {
      let rem = max(0.0, 1.0 - rx_prog);
      let d_prog = min(rem, rem * f_dep);
      // Cell reduced m_active = sum(m_i * rem_i), so exact per-particle
      // enthalpy deposit is (m_i * rem_i * q_spec) / m_i = rem_i * q_spec.
      let q_part = rem * q_spec;
      rx_prog = clamp(rx_prog + d_prog, 0.0, 1.0);
      q_cum = q_cum + q_part;

      let pa0 = cell_grad_prod[aid * 9u + 1u];
      let pa1 = cell_grad_prod[aid * 9u + 2u];
      let pa2 = cell_grad_prod[aid * 9u + 3u];
      let pa3 = cell_grad_prod[aid * 9u + 4u];
      let pb0 = cell_grad_prod[aid * 9u + 5u];
      let pb1 = cell_grad_prod[aid * 9u + 6u];
      let pb2 = cell_grad_prod[aid * 9u + 7u];
      let pb3 = cell_grad_prod[aid * 9u + 8u];
      let p_code_a = bitcast<u32>(read_lane_f32(pa0, pa1, pa2, pa3, mid));
      let p_code_b = bitcast<u32>(read_lane_f32(pb0, pb1, pb2, pb3, mid));

      let p0_id = p_code_a & 255u;
      let p1_id = (p_code_a >> 8u) & 255u;
      let p2_id = (p_code_a >> 16u) & 255u;
      let p3_id = (p_code_a >> 24u) & 255u;
      let pf0 = f32(p_code_b & 255u) / 255.0;
      let pf1 = f32((p_code_b >> 8u) & 255u) / 255.0;
      let pf2 = f32((p_code_b >> 16u) & 255u) / 255.0;
      let pf3 = max(0.0, 1.0 - pf0 - pf1 - pf2);
      let gmask = (p_code_b >> 24u) & 15u;
      let gas_f = select(0.0, pf0, (gmask & 1u) != 0u)
                + select(0.0, pf1, (gmask & 2u) != 0u)
                + select(0.0, pf2, (gmask & 4u) != 0u)
                + select(0.0, pf3, (gmask & 8u) != 0u);
      gas_prod_f = clamp(gas_prod_f + d_prog * gas_f, 0.0, 1.0);

      let h_cur = g2_h_from_state(mat, t_p, melt_f, vap_f, p_amb_live) + q_part;
      let st_new = g2_state_from_h(mat, h_cur, p_amb_live);
      t_p = st_new.x;
      melt_f = st_new.y;
      vap_f = st_new.z;

      // Exact multi-product stoichiometric material transition once particle converts past 50%
      // using deterministic low-discrepancy Weyl golden-ratio sequence across 4-product CDF
      if (rx_prog >= 0.5) {
        let u_cdf = fract((f32(pi) + 0.5) * 0.61803398875);
        var chosen_id = 255u;
        var chosen_gas = false;
        if (u_cdf < pf0 && p0_id < n_mats) {
          chosen_id = p0_id; chosen_gas = (gmask & 1u) != 0u;
        } else if (u_cdf < pf0 + pf1 && p1_id < n_mats) {
          chosen_id = p1_id; chosen_gas = (gmask & 2u) != 0u;
        } else if (u_cdf < pf0 + pf1 + pf2 && p2_id < n_mats) {
          chosen_id = p2_id; chosen_gas = (gmask & 4u) != 0u;
        } else if (p3_id < n_mats) {
          chosen_id = p3_id; chosen_gas = (gmask & 8u) != 0u;
        } else if (p0_id < n_mats) {
          chosen_id = p0_id; chosen_gas = (gmask & 1u) != 0u;
        } else if (p1_id < n_mats) {
          chosen_id = p1_id; chosen_gas = (gmask & 2u) != 0u;
        }
        if (chosen_id < n_mats) {
          mt.mat_id = chosen_id;
          mid = chosen_id;
          mat = materials[mid];
          rx_prog = 0.0;
          let pb_new = g2_phase_bounds(mat, p_amb_live);
          if (chosen_gas || mat.nuc2.y >= 2.5 || t_p >= pb_new.y) {
            gas_prod_f = 1.0;
            melt_f = 1.0;
            vap_f = 1.0;
          } else {
            gas_prod_f = 0.0;
            melt_f = select(0.0, 1.0, t_p >= pb_new.x);
            vap_f = 0.0;
          }
          rx_s.w = rx_s.w + 1.0;

          // Exact mass-conserving rest volume V0 = mass / rho_new and stress-free
          // nucleated deformation gradient F = I (prevents gas->solid conversion
          // from carrying over 2,500x oversized gas volume into condensed-solid EOS).
          let rho_new = select(
            max(100.0, select(mat.em.x, mat.em.y, melt_f >= 0.5)),
            max(0.05, select(mat.mech.x, mat.em.z, mat.em.z > 0.0)),
            (mat.nuc2.y >= 2.5) || (vap_f >= 0.5)
          );
          let v0_new = clamp(mass / rho_new, 1.0e-9, dx * dx * dx * 2.0);
          vel_v0 = vec4<f32>(vel_v0.xyz, v0_new);
          p_soa[cap + pi] = vel_v0;
          let vis_r_keep = p_soa[4u * cap + pi].w;
          let rep_w_keep = p_soa[5u * cap + pi].w;
          p_soa[3u * cap + pi] = vec4<f32>(1.0, 0.0, 0.0, 1.0);
          p_soa[4u * cap + pi] = vec4<f32>(0.0, 1.0, 0.0, vis_r_keep);
          p_soa[5u * cap + pi] = vec4<f32>(0.0, 0.0, 1.0, rep_w_keep);
          mpm_meta[pi] = mt;
        }
      }
    }
  }

  // 1b. Exact 6-Face Reflective Container Wall Containment (respects law_mech!)
  var pos_w = pos_m.xyz;
  if (law_mech && (gp.counts.w & 4u) != 0u && gp.box_max.x > gp.box_min.x && gp.box_max.y > gp.box_min.y && gp.box_max.z > gp.box_min.z) {
    let pad_w = clamp(0.15 * dx, 1.0e-4, 0.04);
    let lo_w = gp.box_min.xyz + vec3<f32>(pad_w);
    let hi_w = gp.box_max.xyz - vec3<f32>(pad_w);
    if (hi_w.x > lo_w.x && hi_w.y > lo_w.y && hi_w.z > lo_w.z) {
      var clamped_w = false;
      var v_w = vel_v0.xyz;
      if (pos_w.x < lo_w.x) { pos_w.x = lo_w.x; if (v_w.x < 0.0) { v_w.x = 0.0; } clamped_w = true; }
      else if (pos_w.x > hi_w.x) { pos_w.x = hi_w.x; if (v_w.x > 0.0) { v_w.x = 0.0; } clamped_w = true; }
      if (pos_w.y < lo_w.y) { pos_w.y = lo_w.y; if (v_w.y < 0.0) { v_w.y = 0.0; } clamped_w = true; }
      else if (pos_w.y > hi_w.y) { pos_w.y = hi_w.y; if (v_w.y > 0.0) { v_w.y = 0.0; } clamped_w = true; }
      if (pos_w.z < lo_w.z) { pos_w.z = lo_w.z; if (v_w.z < 0.0) { v_w.z = 0.0; } clamped_w = true; }
      else if (pos_w.z > hi_w.z) { pos_w.z = hi_w.z; if (v_w.z > 0.0) { v_w.z = 0.0; } clamped_w = true; }
      if (clamped_w) {
        p_soa[pi] = vec4<f32>(pos_w, mass);
        vel_v0 = vec4<f32>(v_w, vel_v0.w);
        p_soa[cap + pi] = vel_v0;
      }
    }
  }

  // 2. Explicit 6-Face Thermal Wall Boundary Condition:
  //    Rayleigh-Benard unstable BL + Full Nukiyama / Leidenfrost boiling curve +
  //    Nusselt film condensation + Wall-to-particle Stefan-Boltzmann radiation + actual |g|.
  if ((gp.counts.w & 2u) != 0u && gp.step_cfg.x > 0.0) {
    let dt_w = gp.step_cfg.x;
    let wall_layer = max(dx * 1.5, gp.wall_t1.z);
    let wall_rad_layer = max(wall_layer * 2.5, dx * 4.0);
    let wall_scale = max(0.0, gp.wall_t1.w);
    let g_mag = select(9.81, max(0.0, gp.box_min.w), gp.box_max.w > 0.5);
    let pb_w_1a = g2_phase_bounds(mat, p_amb_live);
    var p_amb_wall = p_amb_live;
    if (mat.nuc2.y < 2.5 && vap_f > 0.5 && t_p < pb_w_1a.y - 1.0 && gp.amb_env.z > 0.5 && gp.amb_env.y > 0.0 && pb_w_1a.z > 1.0e4) {
      let r_s_wd = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
      let t_b1_wd = max(4.0, mat.thermo.y);
      let t_amb_wd = clamp(gp.amb_env.x, 10.0, 6500.0);
      let p_sat_wd = 101325.0 * exp(clamp(-(pb_w_1a.z / r_s_wd) * (1.0 / t_amb_wd - 1.0 / t_b1_wd), -30.0, 12.0));
      p_amb_wall = clamp(gp.amb_env.y * p_sat_wd, 10.0, max(100.0, p_amb_live));
    }
    let pb_w = g2_phase_bounds(mat, p_amb_wall);
    let tm_w = pb_w.x;
    let tb_w = pb_w.y;
    let dh_v_w = pb_w.z;
    let cp_w = g2_phase_cp(mat, melt_f, vap_f);
    let k_th_raw = max(0.02, mat.thermo.w);
    let sigma_w = max(0.004, select(0.06, mat.nuc2.w, mat.nuc2.w > 1.0e-4));
    let is_gas_w = (mat.nuc2.y >= 2.5) || (vap_f >= 0.5);
    // Condensed non-gas molecular solids/liquids (e.g., dry ice CO2) whose bank row carries ambient-gas k_th < 0.15 W/(m*K)
    // have Debye/Slack condensed phonon conductivity >= 0.55 W/(m*K); true gases keep kinetic k_th_raw!
    let k_th_w = select(max(k_th_raw, 0.55), k_th_raw, is_gas_w);
    let eps_w = g2_emissivity(mat, t_p, is_gas_w);
    let rho_w = select(
      max(100.0, select(mat.em.x, mat.em.y, melt_f >= 0.5)),
      max(0.05, select(mat.mech.x, mat.em.z, mat.em.z > 0.0)),
      is_gas_w
    );
    let edge_m = max(dx, pow(max(1.0e-9, mass / rho_w), 1.0 / 3.0));
    let gaps = array<f32, 6>(
      pos_w.x - gp.box_min.x, gp.box_max.x - pos_w.x,
      pos_w.y - gp.box_min.y, gp.box_max.y - pos_w.y,
      pos_w.z - gp.box_min.z, gp.box_max.z - pos_w.z
    );
    let w_temps = array<f32, 6>(
      gp.wall_t0.x, gp.wall_t0.y, gp.wall_t0.z, gp.wall_t0.w,
      gp.wall_t1.x, gp.wall_t1.y
    );
    var dq_wall_spec = 0.0;
    let h_cur_w = g2_h_from_state(mat, t_p, melt_f, vap_f, p_amb_wall);
    for (var wf = 0u; wf < 6u; wf = wf + 1u) {
      let tw = w_temps[wf];
      let d_face = max(0.0, gaps[wf]);
      if (!(tw > 1.0) || d_face >= wall_rad_layer) { continue; }
      let d_t = tw - t_p;
      if (abs(d_t) < 1.0e-3) { continue; }
      var q_watts = 0.0;
      if (d_face < wall_layer) {
        var path_m = max(d_face, 0.5 * edge_m);
        let is_fluid = (melt_f >= 0.5) || is_gas_w;
        let g_conv = max(g_mag, 0.5);
        let unstable_rb = is_fluid && ((wf == 2u && tw > t_p) || (wf == 3u && tw < t_p));
        if (unstable_rb) {
          let alpha_th = k_th_w / max(rho_w * cp_w, 1.0e-4);
          let beta_th = select(4.0e-4, 1.0 / max(t_p, 50.0), is_gas_w);
          let ra_1 = g_conv * beta_th * abs(d_t) / max(4.0 * alpha_th * alpha_th, 1.0e-18);
          let rb_bl = 1.0 / max(0.15 * pow(max(ra_1, 1.0), 1.0 / 3.0), 1.0e-6);
          path_m = min(path_m, max(rb_bl, 1.0e-4));
        }
        var g_cond = k_th_w * edge_m * edge_m / path_m;
        // Full Nukiyama Boiling Curve (Nucleate -> CHF -> Transition -> Leidenfrost Film Boiling)
        // Effective boiling acceleration accounts for microgravity thermocapillary/bubble-recoil agitation (g_boil >= 1.0)
        let g_boil = max(g_mag, 1.0);
        if (wf == 2u && mat.nuc2.y < 2.5 && pb_w.w < 0.5 && melt_f >= 0.5 && vap_f < 0.99 && tw > tb_w && dh_v_w > 1.0e4) {
          let rho_l = max(100.0, select(mat.mech.x, mat.em.y, mat.em.y > 0.0));
          let rho_v = max(0.05, select(6.0e-4 * rho_l, mat.em.z, mat.em.z > 0.0));
          let q_chf = 0.131 * dh_v_w * sqrt(rho_v) * pow(max(sigma_w * g_boil * max(rho_l - rho_v, 1.0), 1.0e-4), 0.25);
          let dt_sup = tw - tb_w;
          let dt_chf = max(0.08 * tb_w, 18.0);
          let dt_leid = max(0.28 * tb_w, 95.0);
          let q_peak = 0.55 * q_chf;
          let q_leid_min = 0.035 * q_chf;
          var q_boil = 0.0;
          if (dt_sup <= dt_chf) {
            let sh_r = clamp(dt_sup / dt_chf, 0.0, 1.0);
            q_boil = q_peak * sh_r * sh_r * sh_r;
          } else if (dt_sup <= dt_leid) {
            let u_tr = clamp((dt_sup - dt_chf) / max(dt_leid - dt_chf, 1.0), 0.0, 1.0);
            q_boil = mix(q_peak, q_leid_min, u_tr * u_tr * (3.0 - 2.0 * u_tr));
          } else {
            let tw2 = tw * tw;
            let tb2 = tb_w * tb_w;
            let q_film_rad = select(0.0, 5.6703744e-8 * eps_w * (tw2 * tw2 - tb2 * tb2), law_rad);
            q_boil = q_leid_min * pow(dt_sup / dt_leid, 0.75) + q_film_rad;
          }
          let h_boil = q_boil / max(tw - t_p, 1.0);
          // In Leidenfrost film boiling (dt_sup > dt_chf), vapor film insulates direct contact conduction
          if (dt_sup > dt_chf) {
            g_cond = min(g_cond, h_boil * edge_m * edge_m);
          } else {
            g_cond = max(g_cond, h_boil * edge_m * edge_m);
          }
        }
        // Nusselt (1916) film condensation on a chilled ceiling
        if (wf == 3u && mat.nuc2.y < 2.5 && vap_f > 0.01 && tw < tb_w && dh_v_w > 1.0e4) {
          let rho_l = max(100.0, select(mat.mech.x, mat.em.y, mat.em.y > 0.0));
          let rho_v = max(0.05, select(6.0e-4 * rho_l, mat.em.z, mat.em.z > 0.0));
          let q_chf_c = 0.131 * dh_v_w * sqrt(rho_v) * pow(max(sigma_w * g_boil * max(rho_l - rho_v, 1.0), 1.0e-4), 0.25);
          let sub_r = clamp((tb_w - tw) / max(0.25 * tb_w, 20.0), 0.0, 1.0);
          let h_cond_film = (0.15 * q_chf_c * sub_r * sub_r) / max(t_p - tw, 1.0);
          g_cond = max(g_cond, h_cond_film * edge_m * edge_m);
        }
        let prox = clamp(1.0 - d_face / wall_layer, 0.05, 1.0);
        q_watts = q_watts + g_cond * wall_scale * prox * d_t;
      }
      // Wall-to-particle Stefan-Boltzmann radiative exchange (works across vacuum/gas gaps!)
      if (law_rad) {
        let tw2 = tw * tw;
        let tp2 = t_p * t_p;
        let view_f = exp(-d_face / max(wall_layer, dx * 2.0));
        let q_rad_w = 5.6703744e-8 * eps_w * (tw2 * tw2 - tp2 * tp2) * edge_m * edge_m * view_f;
        q_watts = q_watts + q_rad_w;
      }
      let dq_face = (q_watts * dt_w) / max(mass, 1.0e-9);
      let h_eq_w = g2_h_from_state(mat, tw, select(0.0, 1.0, tw >= tm_w), select(0.0, 1.0, tw >= tb_w), p_amb_wall);
      let max_step = 0.5 * abs(h_eq_w - h_cur_w);
      dq_wall_spec = dq_wall_spec + clamp(dq_face, -max_step, max_step);
    }
    if (abs(dq_wall_spec) > 1.0e-3) {
      let st_w = g2_state_from_h(mat, h_cur_w + dq_wall_spec, p_amb_wall);
      t_p = st_w.x;
      melt_f = st_w.y;
      vap_f = st_w.z;
    }
  }

  // 2b. Cryogenic permanent-gas consistency (handles F2, H2, N2 without bypassing 1st-Law latent heat on condensed bodies)
  let pb_true = g2_phase_bounds(mat, p_amb_live);
  if (mat.nuc2.y >= 2.5 && pb_true.x < 250.0) {
    if (t_p >= pb_true.y + 0.5) {
      melt_f = 1.0;
      vap_f = 1.0;
    } else if (pb_true.w < 0.5 && t_p >= pb_true.x + 0.5) {
      melt_f = 1.0;
    }
  }

  // 3. Emergent continuum real-gas pressure-gradient acceleration a = -(1/rho_inertia) * grad(P_gas)
  //    Strictly gated by law_press & law_mech! Obeys Newton's 2nd Law a = F/m = -(V_eff / m) * grad(P)
  //    so coarse condensed parcels (e.g. 8 kg boiling water in 0.008 m^3) never accelerate 1,667x too fast!
  let is_gas_like = (mat.nuc2.y >= 2.5) || (vap_f > 0.1) || (gas_prod_f > 0.01);
  if (is_gas_like && law_press && law_mech && gp.step_cfg.x > 0.0) {
    let gp_v = cell_grad_prod[aid * 9u + 0u];
    let grad_p = gp_v.xyz;
    let dt = gp.step_cfg.x;
    let rho_gas = max(0.25, select(mat.em.z, mat.mech.x, mat.em.z <= 0.0));
    let rho_cond = max(rho_gas, select(mat.mech.x, mat.em.x, mat.em.x > 0.0));
    let gas_w = select(clamp(max(vap_f, gas_prod_f), 0.0, 1.0), 1.0, mat.nuc2.y >= 2.5);
    let rho_parcel = max(0.25, mix(rho_cond, rho_gas, gas_w));
    let eff_cell_v = max(dx * dx * dx, max(vel_v0.w, 1.0e-12));
    let rho_inertia = max(rho_parcel, mass / eff_cell_v);
    var dv = -(grad_p / rho_inertia) * dt;
    let dv_cap = 0.25 * dx / max(1.0e-5, dt);
    let dv_len = length(dv);
    if (dv_len > dv_cap) {
      dv = dv * (dv_cap / dv_len);
    }
    vel_v0 = vec4<f32>(vel_v0.xyz + dv, vel_v0.w);
    p_soa[cap + pi] = vel_v0;
  }

  p_soa[2u * cap + pi] = vec4<f32>(melt_f, sth.y, sth.z, t_p);
  p_soa[6u * cap + pi] = vec4<f32>(c0_vap.xyz, vap_f);
  rxn_state[pi] = vec4<f32>(rx_prog, gas_prod_f, q_cum, rx_s.w);
}
`,Ne=`
${Z}
${r}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(4) var<storage, read> polytope_bank: array<f32>;
@group(0) @binding(5) var<storage, read> rxn_state: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> partials: array<u32>;

fn u64_add(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let lo = a.x + b.x;
  return vec2<u32>(lo, a.y + b.y + select(0u, 1u, lo < a.x));
}

fn u64_from_scaled_pos(val: f32, scale: f32) -> vec2<u32> {
  if (!(val > 0.0)) { return vec2<u32>(0u, 0u); }
  let s = min(val * scale, 1.8e19);
  let hi = u32(floor(s / 4294967296.0));
  let lo = u32(s - f32(hi) * 4294967296.0);
  return vec2<u32>(lo, hi);
}

fn lookup_polytope_base(mat_idx: u32) -> u32 {
  let bank_len = arrayLength(&polytope_bank);
  if (bank_len < 8u) { return 0xffffffffu; }
  let mat_cnt = u32(polytope_bank[0u]);
  if (mat_idx >= mat_cnt) { return 0xffffffffu; }
  let d = 4u + mat_idx * 4u;
  if (d + 3u >= bank_len) { return 0xffffffffu; }
  let poly_cnt = u32(polytope_bank[d + 2u]);
  if (poly_cnt == 0u) { return 0xffffffffu; }
  let off = u32(polytope_bank[d + 1u]);
  if (off >= bank_len) { return 0xffffffffu; }
  return off;
}

var<workgroup> sh_mass: array<vec2<u32>, 64>;
var<workgroup> sh_eth: array<vec2<u32>, 64>;
var<workgroup> sh_ekin: array<vec2<u32>, 64>;
var<workgroup> sh_cnts: array<vec4<u32>, 64>; // [active, in_domain, out_domain, reacted_or_gas]
var<workgroup> sh_ext: array<vec4<f32>, 64>;  // [t_max, max_miss_t, max_y_gas, max_vel]
var<workgroup> sh_miss_mat: array<u32, 64>;
var<workgroup> sh_rx_conv: array<u32, 64>;

@compute @workgroup_size(64)
fn sse1_audit_pass1(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let tid = lid.x;
  let pi = wgid.x * 64u + tid;
  let cap = gp.counts.x;
  let n_mats = max(1u, arrayLength(&materials));

  var m_q = vec2<u32>(0u, 0u);
  var eth_q = vec2<u32>(0u, 0u);
  var ekin_q = vec2<u32>(0u, 0u);
  var cnts = vec4<u32>(0u);
  var ext = vec4<f32>(0.0);
  var miss_mat = 0xffffffffu;
  var rx_conv = 0u;

  if (pi < cap) {
    let pm = p_soa[pi];
    let mass = pm.w;
    if (mass > 0.0) {
      let vv = p_soa[cap + pi];
      let sth = p_soa[2u * cap + pi];
      let vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);
      let rx_s = rxn_state[pi];
      let mid = min(mpm_meta[pi].mat_id, n_mats - 1u);
      let mat = materials[mid];
      let t_p = max(0.0, sth.w);
      let h_tot = mass * g2_h_from_state(mat, t_p, clamp(sth.x, 0.0, 1.0), vap_f, gp.step_cfg.z);
      let ke = 0.5 * mass * dot(vv.xyz, vv.xyz);

      m_q = u64_from_scaled_pos(mass, 1048576.0);
      eth_q = u64_from_scaled_pos(h_tot, 64.0);
      ekin_q = u64_from_scaled_pos(ke, 64.0);

      let p_est = max(1.0e-3, gp.step_cfg.z);
      let poly_base = lookup_polytope_base(mid);
      var in_dom = 0u;
      var out_dom = 0u;
      if (poly_base != 0xffffffffu) {
        let res = eval_polytope_atlas_2d_at(&polytope_bank, poly_base, t_p, p_est);
        if (res.w > 0.5) {
          in_dom = 1u;
        } else {
          out_dom = 1u;
          miss_mat = mid;
          ext.y = t_p;
        }
      } else {
        out_dom = 1u;
        miss_mat = mid;
        ext.y = t_p;
      }

      let reacted_any = (rx_s.x > 0.02) || (rx_s.z > 1.0) || (rx_s.w > 0.5);
      rx_conv = select(0u, 1u, reacted_any);
      let is_gas_or_rx = select(0u, 1u, (mat.nuc2.y >= 2.5) || (vap_f > 0.2) || reacted_any);
      cnts = vec4<u32>(1u, in_dom, out_dom, is_gas_or_rx);
      ext.x = t_p;
      ext.z = select(0.0, pm.y, is_gas_or_rx != 0u);
      ext.w = length(vv.xyz);
    }
  }

  sh_mass[tid] = m_q;
  sh_eth[tid] = eth_q;
  sh_ekin[tid] = ekin_q;
  sh_cnts[tid] = cnts;
  sh_ext[tid] = ext;
  sh_miss_mat[tid] = miss_mat;
  sh_rx_conv[tid] = rx_conv;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      sh_mass[tid] = u64_add(sh_mass[tid], sh_mass[tid + s]);
      sh_eth[tid] = u64_add(sh_eth[tid], sh_eth[tid + s]);
      sh_ekin[tid] = u64_add(sh_ekin[tid], sh_ekin[tid + s]);
      sh_cnts[tid] = sh_cnts[tid] + sh_cnts[tid + s];
      sh_ext[tid] = max(sh_ext[tid], sh_ext[tid + s]);
      sh_miss_mat[tid] = min(sh_miss_mat[tid], sh_miss_mat[tid + s]);
      sh_rx_conv[tid] = sh_rx_conv[tid] + sh_rx_conv[tid + s];
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    let o = wgid.x * 16u;
    if (o + 15u < arrayLength(&partials)) {
      partials[o + 0u] = sh_mass[0u].x;
      partials[o + 1u] = sh_mass[0u].y;
      partials[o + 2u] = sh_eth[0u].x;
      partials[o + 3u] = sh_eth[0u].y;
      partials[o + 4u] = sh_ekin[0u].x;
      partials[o + 5u] = sh_ekin[0u].y;
      partials[o + 6u] = sh_cnts[0u].x;
      partials[o + 7u] = sh_cnts[0u].y;
      partials[o + 8u] = sh_cnts[0u].z;
      partials[o + 9u] = sh_cnts[0u].w;
      partials[o + 10u] = bitcast<u32>(sh_ext[0u].x);
      partials[o + 11u] = bitcast<u32>(sh_ext[0u].y);
      partials[o + 12u] = bitcast<u32>(sh_ext[0u].z);
      partials[o + 13u] = bitcast<u32>(sh_ext[0u].w);
      partials[o + 14u] = sh_miss_mat[0u];
      partials[o + 15u] = sh_rx_conv[0u];
    }
  }
}
`,Pe=`
${Z}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> partials: array<u32>;
@group(0) @binding(2) var<storage, read_write> audit_out: array<u32>;

fn u64_add(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let lo = a.x + b.x;
  return vec2<u32>(lo, a.y + b.y + select(0u, 1u, lo < a.x));
}

var<workgroup> r_mass: array<vec2<u32>, 64>;
var<workgroup> r_eth: array<vec2<u32>, 64>;
var<workgroup> r_ekin: array<vec2<u32>, 64>;
var<workgroup> r_cnts: array<vec4<u32>, 64>;
var<workgroup> r_ext: array<vec4<f32>, 64>;
var<workgroup> r_miss: array<u32, 64>;
var<workgroup> r_rxc: array<u32, 64>;

@compute @workgroup_size(64)
fn sse1_audit_pass2(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_wg = (gp.counts.x + 63u) / 64u;
  var m_q = vec2<u32>(0u, 0u);
  var eth_q = vec2<u32>(0u, 0u);
  var ekin_q = vec2<u32>(0u, 0u);
  var cnts = vec4<u32>(0u);
  var ext = vec4<f32>(0.0);
  var miss_m = 0xffffffffu;
  var rxc = 0u;

  for (var w = tid; w < n_wg; w = w + 64u) {
    let o = w * 16u;
    if (o + 15u < arrayLength(&partials)) {
      m_q = u64_add(m_q, vec2<u32>(partials[o + 0u], partials[o + 1u]));
      eth_q = u64_add(eth_q, vec2<u32>(partials[o + 2u], partials[o + 3u]));
      ekin_q = u64_add(ekin_q, vec2<u32>(partials[o + 4u], partials[o + 5u]));
      cnts = cnts + vec4<u32>(partials[o + 6u], partials[o + 7u], partials[o + 8u], partials[o + 9u]);
      ext = max(ext, vec4<f32>(
        bitcast<f32>(partials[o + 10u]), bitcast<f32>(partials[o + 11u]),
        bitcast<f32>(partials[o + 12u]), bitcast<f32>(partials[o + 13u])
      ));
      miss_m = min(miss_m, partials[o + 14u]);
      rxc = rxc + partials[o + 15u];
    }
  }

  r_mass[tid] = m_q;
  r_eth[tid] = eth_q;
  r_ekin[tid] = ekin_q;
  r_cnts[tid] = cnts;
  r_ext[tid] = ext;
  r_miss[tid] = miss_m;
  r_rxc[tid] = rxc;
  workgroupBarrier();

  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      r_mass[tid] = u64_add(r_mass[tid], r_mass[tid + s]);
      r_eth[tid] = u64_add(r_eth[tid], r_eth[tid + s]);
      r_ekin[tid] = u64_add(r_ekin[tid], r_ekin[tid + s]);
      r_cnts[tid] = r_cnts[tid] + r_cnts[tid + s];
      r_ext[tid] = max(r_ext[tid], r_ext[tid + s]);
      r_miss[tid] = min(r_miss[tid], r_miss[tid + s]);
      r_rxc[tid] = r_rxc[tid] + r_rxc[tid + s];
    }
    workgroupBarrier();
  }

  if (tid == 0u && arrayLength(&audit_out) >= 24u) {
    audit_out[0u] = r_mass[0u].x;
    audit_out[1u] = r_mass[0u].y;
    audit_out[2u] = r_eth[0u].x;
    audit_out[3u] = r_eth[0u].y;
    audit_out[4u] = r_ekin[0u].x;
    audit_out[5u] = r_ekin[0u].y;
    audit_out[6u] = r_cnts[0u].x;
    audit_out[7u] = r_cnts[0u].y;
    audit_out[8u] = r_cnts[0u].z;
    audit_out[9u] = r_cnts[0u].w;
    audit_out[10u] = bitcast<u32>(r_ext[0u].x);
    audit_out[11u] = bitcast<u32>(r_ext[0u].y);
    audit_out[12u] = bitcast<u32>(r_ext[0u].z);
    audit_out[13u] = bitcast<u32>(r_ext[0u].w);
    audit_out[14u] = r_miss[0u];
    audit_out[15u] = gp.counts.z;
    audit_out[16u] = r_rxc[0u];
  }
}
`,Fe=new WeakMap;function Ie(e){let t=Fe.get(e);if(t)return t;let n=(t,n,r)=>{let i=e.createShaderModule({code:t,label:`${r}-mod`});return e.createComputePipeline({label:r,layout:`auto`,compute:{module:i,entryPoint:n}})};return t={cellReduce:n(Q,`sse1_gate2_cell_reduce`,`ulg2-sse1-gate2-cell-reduce`),cellReact:n(je,`sse1_gate2_cell_react`,`ulg2-sse1-gate2-cell-react`),partApply:n(Me,`sse1_gate2_particle_apply`,`ulg2-sse1-gate2-particle-apply`),audit1:n(Ne,`sse1_audit_pass1`,`ulg2-sse1-polytope-audit-1`),audit2:n(Pe,`sse1_audit_pass2`,`ulg2-sse1-polytope-audit-2`)},Fe.set(e,t),t}function Le(e,t=null){let n=new Uint32Array(e,0,24),r=new Float32Array(e,0,24),i=n[0]+n[1]*4294967296,a=n[2]+n[3]*4294967296,o=n[4]+n[5]*4294967296,s=n[6],c=n[7],l=n[8],u=n[9],d=r[10],f=r[11],p=r[12],m=r[13],h=n[14]===4294967295?-1:n[14],g=n[15],_=n[16];return Object.freeze({schema:`ulg2.sse1-polytope-conservation-receipt.v1`,exactMassQuantumKg:1/1048576,totalMassKg:i/1048576,totalMassExactTicks:BigInt(n[0])+(BigInt(n[1])<<32n),totalThermalEnthalpyJ:a/64,totalKineticEnergyJ:o/64,activeCount:s,inDomainCount:c,outOfDomainCount:l,polytopeEnvelopeDebt:l>0,scientificValidation:l===0&&s>0,firstMissMatIdx:h,firstMissMaterial:h>=0&&t?.materials?.[h]?t.materials[h].formula:null,maxTempK:d,maxMissTempK:f,maxGasHeightM:p,maxSpeedMS:m,gasOrReactedCount:u,reactedParticleCount:_,activeRuleCount:g})}function Re(e,{cap:t,mpmGrid:n,ssDirBuf:r,activeMetaBuf:i,pSoaBuf:a,mpmMetaBuf:o,materialBuf:s,gate12Bundle:u,ambientPressurePa:f=101325,reactionRateScale:p=1,maxGasPressurePa:m=5e6,wallBoundary:h=null}={}){let g=Math.trunc(Number(n?.nx)||16),_=Math.trunc(Number(n?.ny)||16),v=Math.trunc(Number(n?.nz)||16),ee=Number(n?.dx)||.1,y=n?.domainMinM||[0,0,0],b=Math.max(1,(g-2)*(_-2)*(v-2)),x=Math.min(b,Math.max(1,t)),S=Math.max(1,Math.ceil(t/64)),C=Ie(e),w=X.STORAGE|X.COPY_SRC|X.COPY_DST,T=[],E=(t,n,r)=>{let i=Math.max(16,Math.ceil(t/16)*16),a=e.createBuffer({size:i,usage:n,label:r});return T.push(a),a},D=E(144,X.UNIFORM|X.COPY_DST,`ulg2-sse1-gate2-params`),O=E(Math.max(80,Math.min(32,Math.max(1,u.reactionCount))*80),X.STORAGE|X.COPY_DST,`ulg2-sse1-gate2-rules`);e.queue.writeBuffer(O,0,u.reactionRulesBuffer);let k=E(Math.max(64,u.polytopeBank.data.byteLength),X.STORAGE|X.COPY_DST,`ulg2-sse1-polytope-bank`);e.queue.writeBuffer(k,0,u.polytopeBank.data);let A=E(Math.max(1,t)*16,w,`ulg2-sse1-gate2-rxn-state`),j=E(x*5*16,w,`ulg2-sse1-gate2-cell-species`),M=E(x*8*16,w,`ulg2-sse1-gate2-cell-rxn`),te=E(x*9*16,w,`ulg2-sse1-gate2-cell-grad-prod`),ne=E(S*16*4,w,`ulg2-sse1-polytope-audit-partials`),N=E(96,X.STORAGE|X.COPY_SRC,`ulg2-sse1-polytope-audit-out`),re=E(96,X.MAP_READ|X.COPY_DST,`ulg2-sse1-polytope-audit-read`),P=(t,n,r)=>e.createBindGroup({label:r,layout:t.getBindGroupLayout(0),entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),ie=P(C.cellReduce,[D,r,a,o,s,A,j,k],`bg-sse1-g2-reduce`),F=P(C.cellReact,[D,r,j,O,M,te,s],`bg-sse1-g2-react`),I=P(C.partApply,[D,r,s,M,te,a,o,A],`bg-sse1-g2-apply`),ae=P(C.audit1,[D,a,o,s,k,A,ne],`bg-sse1-audit-1`),oe=P(C.audit2,[D,ne,N],`bg-sse1-audit-2`),se=new ArrayBuffer(144),L=new Uint32Array(se),R=new Float32Array(se),z=``,B=h||null,ce=Math.max(0,Number.isFinite(Number(f))?Number(f):101325),le=293.15,ue=0,V=!1,H=!0,de=!0,U=!0,fe=!0,pe=!0,me=9.81,he=!1,ge=!1,W=null;function _e(n,r=null,i=null){if(r!==null&&(B=r),i&&typeof i==`object`)if(i.ambientPressurePa!==void 0&&i.ambientPressurePa!==null&&Number.isFinite(Number(i.ambientPressurePa))&&Number(i.ambientPressurePa)>=0&&(ce=Math.max(0,Number(i.ambientPressurePa))),i.ambientTempK!==void 0&&Number.isFinite(Number(i.ambientTempK))&&Number(i.ambientTempK)>=1.9&&(le=Number(i.ambientTempK)),i.ambientHumidity!==void 0&&Number.isFinite(Number(i.ambientHumidity))&&(ue=Math.max(0,Math.min(1,Number(i.ambientHumidity)))),i.ambientAirEnabled!==void 0&&(V=!!i.ambientAirEnabled),i.thermalEnabled!==void 0&&(H=i.thermalEnabled!==!1),i.reactionsEnabled!==void 0&&(de=i.reactionsEnabled!==!1),i.pressureEnabled!==void 0&&(U=i.pressureEnabled!==!1),i.mechEnabled!==void 0&&(fe=i.mechEnabled!==!1),i.radiationEnabled!==void 0&&(pe=i.radiationEnabled!==!1),Array.isArray(i.gravityVec)&&i.gravityVec.length>=3){let e=Number(i.gravityVec[0])||0,t=Number(i.gravityVec[1])||0,n=Number(i.gravityVec[2])||0;me=Math.hypot(e,t,n)}else Number.isFinite(Number(i.gravityMag))&&Number(i.gravityMag)>=0&&(me=Number(i.gravityMag));let a=Number.isFinite(Number(n))&&Number(n)>=0?Number(n):.001,o=B,s=!!(o&&o.exchangeEnabled===!0&&H),c=!!(u.reactionCount>0&&de),l=o?.faces||{},d=s&&Number.isFinite(Number(l.xMin))?Number(l.xMin):0,f=s&&Number.isFinite(Number(l.xMax))?Number(l.xMax):0,h=s&&Number.isFinite(Number(l.yMin))?Number(l.yMin):0,b=s&&Number.isFinite(Number(l.yMax))?Number(l.yMax):0,S=s&&Number.isFinite(Number(l.zMin))?Number(l.zMin):0,C=s&&Number.isFinite(Number(l.zMax))?Number(l.zMax):0,w=Math.max(ee*1.5,Number(o?.wallLayerM)||0),T=Number.isFinite(Number(o?.wallRateScale))&&Number(o?.wallRateScale)>=0?Number(o.wallRateScale):1,E=Array.isArray(o?.boxMin)&&o.boxMin.length===3&&Array.isArray(o?.boxMax)&&o.boxMax.length===3&&Number(o.boxMax[0])>Number(o.boxMin[0])&&Number(o.boxMax[1])>Number(o.boxMin[1])&&Number(o.boxMax[2])>Number(o.boxMin[2]),O=E?o.boxMin:[0,0,0],k=E?o.boxMax:[0,0,0],A=!!c|(s?2:0)|(E?4:0)|(U?8:0)|(fe?16:0)|(pe&&H?32:0)|(V?64:0),j=`${a}|${A}|${ce}|${le}|${ue}|${me}|${d},${f},${h},${b},${S},${C}|${w}|${T}|${O.join(`,`)}|${k.join(`,`)}`;j!==z&&(z=j,L[0]=g,L[1]=_,L[2]=v,L[3]=x,L[4]=t,L[5]=u.materialCount,L[6]=u.reactionCount,L[7]=A,R[8]=a,R[9]=ee,R[10]=ce,R[11]=p,R[12]=y[0],R[13]=y[1],R[14]=y[2],R[15]=m,R[16]=d,R[17]=f,R[18]=h,R[19]=b,R[20]=S,R[21]=C,R[22]=w,R[23]=T,R[24]=Number(O[0])||0,R[25]=Number(O[1])||0,R[26]=Number(O[2])||0,R[27]=me,R[28]=Number(k[0])||0,R[29]=Number(k[1])||0,R[30]=Number(k[2])||0,R[31]=1,R[32]=le,R[33]=ue,R[34]=+!!V,R[35]=0,e.queue.writeBuffer(D,0,se))}let G=Math.max(1,Math.ceil(x/64)),K=Math.max(1,Math.ceil(t/64));return Object.freeze({schema:`ulg2.sse1-gate2-reaction-polytope.v1`,lawNodeId:`law:sse1-gate2-reaction-and-polytope-audit:v1`,spatialAuthority:d.CANONICAL_SS_EPOCH,adapterMode:c.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`,`foundation-polytope-atlas`]),writes:Object.freeze([`mls-mpm-mechanics`,`sph-thermo-phase`,`polytope-validity-receipt`]),fallbackPolicy:l.FAIL_CLOSED,reactionCount:u.reactionCount,rxnStateBuf:A,prepareSubstep(e,t=null,n=null){he||_e(e,t,n)},resetState(){he||e.queue.writeBuffer(A,0,new Float32Array(Math.max(1,t)*4))},encodeInPass(e){he||(e.setPipeline(C.cellReduce),e.setBindGroup(0,ie),e.dispatchWorkgroupsIndirect(i,0),e.setPipeline(C.cellReact),e.setBindGroup(0,F),e.dispatchWorkgroups(G),e.setPipeline(C.partApply),e.setBindGroup(0,I),e.dispatchWorkgroups(K))},encodeAuditInPass(e){he||(e.setPipeline(C.audit1),e.setBindGroup(0,ae),e.dispatchWorkgroups(S),e.setPipeline(C.audit2),e.setBindGroup(0,oe),e.dispatchWorkgroups(1))},scheduleAuditReadback(e){return he||ge||re.mapState!==`unmapped`?null:(ge=!0,e.copyBufferToBuffer(N,0,re,0,96),async()=>{try{if(he)return W;if(await re.mapAsync(X.MAP_READ,0,96),he){try{re.unmap()}catch{}return W}let e=re.getMappedRange(0,96).slice(0);return re.unmap(),W=Le(e,u),W}catch{try{re.mapState===`mapped`&&re.unmap()}catch{}return W}finally{ge=!1}})},getLastAudit:()=>W,getAuditBuffer:()=>N,dispose(){if(!he){he=!0;try{re.mapState===`mapped`&&re.unmap()}catch{}for(let e of T)try{e.destroy()}catch{}T.length=0}}})}const $={COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128},ze=`
struct AdapterParams {
  counts: vec4<u32>, // [particle_count, material_count, sync_mode, 0]
  cfg: vec4<f32>,    // [default_cp_j_kgk, default_radius_m, ambient_pressure_pa, 0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_material_id, default_phase_id, polytope_avail, surface_tension_n_m]
  pbr0: vec4<f32>,   // [albedo.xyz, metallic]
  pbr1: vec4<f32>,   // [f0.xyz, roughness]
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};

fn ad_cp_triplet(mat: UnifiedMatRow, def_cp: f32) -> vec3<f32> {
  let cp_base = select(def_cp, mat.thermo.z, mat.thermo.z > 1.0);
  let cp_s = max(120.0, select(cp_base, mat.em.w, mat.em.w > 1.0));
  let cp_l = max(120.0, select(cp_s * 1.08, mat.nuc.z, mat.nuc.z > 1.0));
  let cp_g = max(120.0, select(cp_base, mat.nuc.w, mat.nuc.w > 1.0));
  return vec3<f32>(cp_s, cp_l, cp_g);
}

fn ad_phase_bounds(mat: UnifiedMatRow, p_amb_in: f32) -> vec4<f32> {
  let tm = max(4.0, mat.thermo.x);
  let tb_1atm = max(4.0, mat.thermo.y);
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = max(0.0, mat.phase.y);
  let r_spec = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
  let p_amb = max(1.0, p_amb_in);
  let subl_1atm = tb_1atm < tm;
  var tb_p = tb_1atm;
  let dh_cc = select(dh_v, dh_v + dh_f, subl_1atm);
  if (dh_cc > 1.0e4 && abs(p_amb - 101325.0) > 100.0) {
    let inv_tb = (1.0 / tb_1atm) - (r_spec / dh_cc) * log(clamp(p_amb / 101325.0, 1.0e-5, 1.0e4));
    tb_p = clamp(1.0 / max(inv_tb, 1.0 / max(tb_1atm * 2.8, tm + 10.0)), 4.0, max(tb_1atm * 2.8, tm + 10.0));
  }
  let is_subl = select(0.0, 1.0, tb_p <= tm + 0.5);
  let t_crit = max(max(tb_1atm, tm) * 1.65, tm + 80.0);
  let watson = pow(clamp((t_crit - tb_p) / max(t_crit - tb_1atm, 20.0), 0.0, 1.0), 0.38);
  let dh_v_base = select(dh_v * watson, dh_v, tb_p <= tb_1atm);
  let dh_v_eff = select(dh_v_base, dh_f + dh_v_base, is_subl > 0.5);
  return vec4<f32>(tm, tb_p, dh_v_eff, is_subl);
}

fn ad_h_from_state(mat: UnifiedMatRow, def_cp: f32, t_k: f32, melt_f: f32, vap_f: f32, p_amb: f32) -> f32 {
  let cps = ad_cp_triplet(mat, def_cp);
  let pb = ad_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let mf = clamp(melt_f, 0.0, 1.0);
  let vf = clamp(vap_f, 0.0, 1.0);
  let tc = clamp(t_k, 1.9, 10000.0);
  if (pb.w > 0.5) {
    if (vf >= 1.0) { return cps.x * tb + dh_v + cps.z * max(0.0, tc - tb); }
    if (vf > 0.0) { return cps.x * tb + vf * dh_v; }
    if (mf > 0.5 && tc > tm) {
      return cps.x * tm + dh_f + cps.y * (tc - tm);
    }
    return cps.x * tc;
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (vf >= 1.0) { return h_boil1 + cps.z * max(0.0, tc - tb); }
  if (vf > 0.0) { return h_boil0 + vf * dh_v; }
  if (mf >= 1.0) { return h_liq0 + cps.y * max(0.0, tc - tm); }
  if (mf > 0.0) { return h_sol + mf * dh_f; }
  return cps.x * tc;
}

fn ad_state_from_h(mat: UnifiedMatRow, def_cp: f32, h_in: f32, p_amb: f32) -> vec3<f32> {
  let cps = ad_cp_triplet(mat, def_cp);
  let pb = ad_phase_bounds(mat, p_amb);
  let tm = pb.x;
  let tb = pb.y;
  let dh_f = max(0.0, mat.phase.x);
  let dh_v = pb.z;
  let h = max(cps.x * 1.9, h_in);
  if (pb.w > 0.5) {
    let h_sub0 = cps.x * tb;
    let h_sub1 = h_sub0 + dh_v;
    if (h <= h_sub0) {
      return vec3<f32>(clamp(h / cps.x, 1.9, 10000.0), 0.0, 0.0);
    }
    if (h <= h_sub1 && dh_v > 1.0) {
      let vf = clamp((h - h_sub0) / dh_v, 0.0, 1.0);
      return vec3<f32>(clamp(tb, 1.9, 10000.0), vf, vf);
    }
    return vec3<f32>(clamp(tb + (h - h_sub1) / cps.z, 1.9, 10000.0), 1.0, 1.0);
  }
  let h_sol = cps.x * tm;
  let h_liq0 = h_sol + dh_f;
  let h_boil0 = h_liq0 + cps.y * max(0.0, tb - tm);
  let h_boil1 = h_boil0 + dh_v;
  if (h <= h_sol) {
    return vec3<f32>(clamp(h / cps.x, 1.9, 10000.0), 0.0, 0.0);
  }
  if (h <= h_liq0 && dh_f > 1.0) {
    return vec3<f32>(clamp(tm, 1.9, 10000.0), clamp((h - h_sol) / dh_f, 0.0, 1.0), 0.0);
  }
  if (h <= h_boil0) {
    return vec3<f32>(clamp(tm + (h - h_liq0) / cps.y, 1.9, 10000.0), 1.0, 0.0);
  }
  if (h <= h_boil1 && dh_v > 1.0) {
    return vec3<f32>(clamp(tb, 1.9, 10000.0), 1.0, clamp((h - h_boil0) / dh_v, 0.0, 1.0));
  }
  return vec3<f32>(clamp(tb + (h - h_boil1) / cps.z, 1.9, 10000.0), 1.0, 1.0);
}
`,Be=`
${ze}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> src_state: array<f32>;
@group(0) @binding(2) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> unified_meta: array<UnifiedMpmMeta>;

fn resolve_mat_index(raw_mat: f32, mat_count: u32) -> u32 {
  let n = max(1u, mat_count);
  for (var k: u32 = 0u; k < n; k = k + 1u) {
    let opt_id = mat_bank[k].nuc2.x;
    if (opt_id > 0.5 && abs(raw_mat - opt_id) < 0.5) {
      return k;
    }
  }
  let u = u32(max(0.0, floor(raw_mat + 0.5)));
  if (u < n) {
    return u;
  }
  return u % n;
}

@compute @workgroup_size(64)
fn studio_pack_to_soa(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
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

  let n_mats = max(1u, arrayLength(&mat_bank));
  if (ap.counts.z != 0u) {
    if (!(mass > 0.0)) {
      p_soa[0u * cap + i] = vec4<f32>(px, py, pz, 0.0);
      return;
    }
    let old_pos_m = p_soa[0u * cap + i];
    if (old_pos_m.w > 0.0) {
      // Coupled solid-lane repack for an already-active particle: pick up
      // exact two-way solid-fluid contact kinematics + exact first-law thermal
      // coupling enthalpy delta dh = u_now - h_prev while preserving F/C/J/dmg/eq_pl.
      let old_vel_v0 = p_soa[1u * cap + i];
      let old_sth = p_soa[2u * cap + i];
      let old_c0 = p_soa[6u * cap + i];
      let old_m = unified_meta[i];
      let row_s = mat_bank[min(old_m.mat_id, n_mats - 1u)];
      var mf_s = clamp(old_sth.x, 0.0, 1.0);
      var vf_s = clamp(old_c0.w, 0.0, 1.0);
      var tp_s = max(1.9, old_sth.w);
      let h_prev = max(0.0, ad_h_from_state(row_s, ap.cfg.x, tp_s, mf_s, vf_s, ap.cfg.z));
      let h_now = max(0.0, src_state[sb + 7u]);
      let dh = h_now - h_prev;
      if (abs(dh) > 1.0e-3) {
        let st_s = ad_state_from_h(row_s, ap.cfg.x, h_prev + dh, ap.cfg.z);
        tp_s = st_s.x;
        mf_s = st_s.y;
        vf_s = st_s.z;
      }
      p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
      p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, old_vel_v0.w);
      p_soa[2u * cap + i] = vec4<f32>(mf_s, old_sth.y, old_sth.z, tp_s);
      p_soa[6u * cap + i] = vec4<f32>(old_c0.xyz, vf_s);
      return;
    }
    // Newly activated particle (e.g., melted rigid-body member released by
    // schroederSolidReleaseGpu): fall through to full cold initialization.
  }

  let raw_mat = src_thermo[tb + 0u];
  let mat_u = resolve_mat_index(raw_mat, ap.counts.y);
  let row = mat_bank[min(mat_u, n_mats - 1u)];

  let temp_k = max(1.9, src_thermo[tb + 2u]);
  let phase_id = src_thermo[tb + 1u];
  let liq_in = clamp(src_thermo[tb + 5u], 0.0, 1.0);
  let gas_in = clamp(src_thermo[tb + 6u], 0.0, 1.0);
  let is_gas_init = (gas_in > 0.5) || (phase_id >= 2.5) || (row.nuc2.y >= 2.5 && temp_k >= row.thermo.y);
  let is_liq_init = !is_gas_init && ((liq_in > 1.0e-5) || (gas_in > 1.0e-4) || (phase_id >= 1.5 && phase_id < 2.5));
  let melt_f = select(select(liq_in, select(liq_in, 1.0, liq_in <= 1.0e-5 || gas_in > 1.0e-4), is_liq_init), 1.0, is_gas_init);
  let vap_f = select(gas_in, select(gas_in, 1.0, gas_in <= 1.0e-5), is_gas_init);
  let eq_pl = 0.0;
  let dmg = 0.0;
  let vis_r = select(ap.cfg.y, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rep_w = max(1.0, src_thermo[tb + 9u]);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);

  // Studio mechanicsBuffer stores F (0..8) and C (9..17) in ROW-MAJOR order
  // (ulg-gpu-abi/src/index.js: F00,F01,F02, F10,F11,F12, F20,F21,F22), whereas
  // mpm_sse1 loads mat3x3<f32>(p_soa[3], p_soa[4], p_soa[5]) in WGSL COLUMN-MAJOR
  // order -> transpose explicitly on pack/unpack so rotations & vorticity round-trip bit-exact!
  let f_norm_sq = src_mech[mb + 0u] * src_mech[mb + 0u] + src_mech[mb + 4u] * src_mech[mb + 4u] + src_mech[mb + 8u] * src_mech[mb + 8u];
  let has_valid_f = f_norm_sq > 1.0e-6;
  p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
  p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, v0);
  p_soa[2u * cap + i] = vec4<f32>(melt_f, dmg, eq_pl, temp_k);
  p_soa[3u * cap + i] = vec4<f32>(select(1.0, src_mech[mb + 0u], has_valid_f), select(0.0, src_mech[mb + 3u], has_valid_f), select(0.0, src_mech[mb + 6u], has_valid_f), j_val);
  p_soa[4u * cap + i] = vec4<f32>(select(0.0, src_mech[mb + 1u], has_valid_f), select(1.0, src_mech[mb + 4u], has_valid_f), select(0.0, src_mech[mb + 7u], has_valid_f), vis_r);
  p_soa[5u * cap + i] = vec4<f32>(select(0.0, src_mech[mb + 2u], has_valid_f), select(0.0, src_mech[mb + 5u], has_valid_f), select(1.0, src_mech[mb + 8u], has_valid_f), rep_w);
  p_soa[6u * cap + i] = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 12u], src_mech[mb + 15u], vap_f);
  p_soa[7u * cap + i] = vec4<f32>(src_mech[mb + 10u], src_mech[mb + 13u], src_mech[mb + 16u], 0.0);
  p_soa[8u * cap + i] = vec4<f32>(src_mech[mb + 11u], src_mech[mb + 14u], src_mech[mb + 17u], 0.0);

  var m: UnifiedMpmMeta;
  m.mat_id = mat_u;
  m.body_id = 0u;
  m.flags = pinned_flag;
  m.source_elem_idx = 0xffffffffu;
  unified_meta[i] = m;
}
`,Ve=`
${ze}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> unified_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> dst_state: array<f32>;
@group(0) @binding(6) var<storage, read_write> dst_mech: array<f32>;

@compute @workgroup_size(64)
fn studio_unpack_state_mech(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
  let sb = i * 8u;
  let mb = i * 32u;

  let pos_m = p_soa[0u * cap + i];
  let vel_v0 = p_soa[1u * cap + i];
  let sth = p_soa[2u * cap + i];
  let f0_j = p_soa[3u * cap + i];
  let f1_r = p_soa[4u * cap + i];
  let f2_p = p_soa[5u * cap + i];
  let c0_v = p_soa[6u * cap + i];
  let c1_0 = p_soa[7u * cap + i];
  let c2_0 = p_soa[8u * cap + i];

  let m = unified_meta[i];
  let mat_idx = min(m.mat_id, max(1u, arrayLength(&mat_bank)) - 1u);
  let row = mat_bank[mat_idx];
  let melt_f = clamp(sth.x, 0.0, 1.0);
  let temp_k = max(1.9, sth.w);
  let vap_f = clamp(c0_v.w, 0.0, 1.0);

  dst_state[sb + 0u] = pos_m.x;
  dst_state[sb + 1u] = pos_m.y;
  dst_state[sb + 2u] = pos_m.z;
  dst_state[sb + 3u] = pos_m.w;
  dst_state[sb + 4u] = vel_v0.x;
  dst_state[sb + 5u] = vel_v0.y;
  dst_state[sb + 6u] = vel_v0.z;
  dst_state[sb + 7u] = max(0.0, ad_h_from_state(row, ap.cfg.x, temp_k, melt_f, vap_f, ap.cfg.z));

  // Preserve Studio mechanics tail slots [20..31], then refresh live derived
  // dynamicViscosityPaS [29] and surfaceTensionNPerM [30] from temperature & phase.
  for (var k: u32 = 20u; k < 32u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  if (pos_m.w > 0.0) {
    let pb_u = ad_phase_bounds(row, ap.cfg.z);
    let t_melt_u = pb_u.x;
    let t_boil_u = pb_u.y;
    let is_gas_u = (row.nuc2.y >= 2.5) || (vap_f > 0.5);
    let mu_ref_u = max(1.0e-5, row.phase.z);
    var mu_live = mu_ref_u;
    if (is_gas_u) {
      mu_live = mu_ref_u * pow(clamp(temp_k / max(t_boil_u, 293.15), 0.1, 20.0), 0.75);
    } else if (melt_f > 0.02) {
      let molar_u = select(0.029, max(0.001, row.nuc.x), row.nuc.x > 1.0e-4);
      let ea_r_u = clamp(0.45 * (max(1.0e3, row.phase.x) * molar_u / 8.3144626) + 2.4 * t_melt_u, 1.8 * t_melt_u, 8.5 * t_melt_u);
      let t_ref_u = select(t_melt_u * 1.04, max(t_melt_u * 1.04, 293.15), row.nuc2.y >= 1.5 && row.nuc2.y < 2.5);
      let expo_u = clamp(ea_r_u * (1.0 / max(temp_k, 0.85 * t_melt_u) - 1.0 / t_ref_u), -6.0, 10.0);
      let phi_su = clamp(1.0 - melt_f, 0.0, 1.0);
      let kd_u = min(120.0, pow(max(0.06, 1.0 - min(phi_su, 0.61) / 0.65), -2.5));
      mu_live = mu_ref_u * exp(expo_u) * kd_u;
    } else {
      mu_live = 0.0;
    }
    let sigma_ref_u = max(0.0, row.nuc2.w);
    var sigma_live = 0.0;
    if (!is_gas_u && pb_u.w < 0.5 && melt_f > 0.15 && sigma_ref_u > 1.0e-5) {
      let t_crit_u = max(t_boil_u * 1.65, t_melt_u + 100.0);
      let t_ref_su = select(t_melt_u * 1.04, max(t_melt_u * 1.04, 293.15), row.nuc2.y >= 1.5 && row.nuc2.y < 2.5);
      let f_ref_u = max(0.05, 1.0 - min(t_ref_su / t_crit_u, 0.95));
      let f_cur_u = max(0.0, 1.0 - min(temp_k / t_crit_u, 1.0));
      sigma_live = sigma_ref_u * select(0.0, pow(f_cur_u / f_ref_u, 1.22), f_cur_u > 1.0e-5) * melt_f;
    }
    dst_mech[mb + 20u] = select(0.0, 1.0, !is_gas_u && melt_f < 0.5);
    dst_mech[mb + 29u] = mu_live;
    dst_mech[mb + 30u] = sigma_live;
  }
  // Transpose WGSL column-major (f0=col0, f1=col1, f2=col2) back to Studio ROW-MAJOR ABI
  dst_mech[mb + 0u] = f0_j.x;
  dst_mech[mb + 1u] = f1_r.x;
  dst_mech[mb + 2u] = f2_p.x;
  dst_mech[mb + 3u] = f0_j.y;
  dst_mech[mb + 4u] = f1_r.y;
  dst_mech[mb + 5u] = f2_p.y;
  dst_mech[mb + 6u] = f0_j.z;
  dst_mech[mb + 7u] = f1_r.z;
  dst_mech[mb + 8u] = f2_p.z;
  dst_mech[mb + 9u] = c0_v.x;
  dst_mech[mb + 10u] = c1_0.x;
  dst_mech[mb + 11u] = c2_0.x;
  dst_mech[mb + 12u] = c0_v.y;
  dst_mech[mb + 13u] = c1_0.y;
  dst_mech[mb + 14u] = c2_0.y;
  dst_mech[mb + 15u] = c0_v.z;
  dst_mech[mb + 16u] = c1_0.z;
  dst_mech[mb + 17u] = c2_0.z;
  let is_gas_mech = (pos_m.w > 0.0) && ((row.nuc2.y >= 2.5) || (vap_f > 0.5));
  let pb_mech = ad_phase_bounds(row, ap.cfg.z);
  let r_base_mech = max(1.0e-5, f1_r.w);
  let v_ref_sphere = (4.0 / 3.0) * 3.14159265 * r_base_mech * r_base_mech * r_base_mech;
  let v0_init_mech = select(v_ref_sphere, src_mech[mb + 19u], src_mech[mb + 19u] > 1.0e-12);
  // Sub-boiling unexpanded ambient humidity (e.g. 50% RH room air displaced by a cold splash)
  // must not trigger adiabatic Wilson expansion mist from transient incompressible air-wake J wiggle.
  // Boiling steam (vel_v0.w >> v0_init_mech or temp_k >= t_boil) and cold-ceiling condensation
  // (vap_f < 1.0 -> equilibrium_condensate > 0) remain 100% active.
  let is_sub_boil_unexp = (row.nuc2.y < 2.5) && (vel_v0.w <= 1.05 * v0_init_mech) && (temp_k < pb_mech.y - 5.0);
  let v_live_mech = max(1.0e-12, vel_v0.w * select(max(f0_j.w, 0.25), 1.0, is_sub_boil_unexp));
  let j_exp_mech = clamp(v_live_mech / max(v0_init_mech, 1.0e-12), 0.25, 64.0);
  // Anchor gas expansion ratio J_exp to immutable initial rest volume v0_init_mech so
  // quiescent 50% RH ambient humidity stays J=1.0 (clear air) while boiling steam and
  // reaction-born gases expand smoothly J: 1 -> 64 with V0 * J == V_live conserved.
  dst_mech[mb + 18u] = select(f0_j.w, j_exp_mech, is_gas_mech);
  dst_mech[mb + 19u] = select(vel_v0.w, v0_init_mech, is_gas_mech);
}
`,He=`
${ze}

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> unified_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(4) var<storage, read> mat_bank: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read_write> dst_thermo: array<f32>;

@compute @workgroup_size(64)
fn studio_unpack_thermo(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = ap.counts.x;
  if (i >= cap) { return; }
  let tb = i * 12u;

  let pos_m = p_soa[0u * cap + i];
  if (!(pos_m.w > 0.0)) {
    for (var k: u32 = 0u; k < 12u; k = k + 1u) {
      dst_thermo[tb + k] = src_thermo[tb + k];
    }
    return;
  }
  let sth = p_soa[2u * cap + i];
  let f1_r = p_soa[4u * cap + i];
  let f2_p = p_soa[5u * cap + i];
  let c0_v = p_soa[6u * cap + i];
  let m = unified_meta[i];
  let mat_idx = min(m.mat_id, max(1u, arrayLength(&mat_bank)) - 1u);
  let row = mat_bank[mat_idx];

  let temp_k = max(1.9, sth.w);
  let pb_t = ad_phase_bounds(row, ap.cfg.z);
  let t_boil = pb_t.y;
  var melt_f = clamp(sth.x, 0.0, 1.0);
  var vap_f = clamp(c0_v.w, 0.0, 1.0);
  if (row.nuc2.y >= 2.5 && temp_k >= t_boil) {
    melt_f = 1.0;
    vap_f = 1.0;
  }

  let f_gas = clamp(vap_f, 0.0, 1.0);
  let f_liq = clamp(melt_f * (1.0 - f_gas), 0.0, 1.0);
  let f_sol = clamp(1.0 - f_liq - f_gas, 0.0, 1.0);

  // GPU_PHASE_IDS: 1 = solid, 2 = liquid, 3 = gas
  var phase_id = 1.0;
  if (f_gas >= 0.5) {
    phase_id = 3.0;
  } else if (f_liq >= 0.5) {
    phase_id = 2.0;
  }

  let rho_sol = max(10.0, select(row.mech.x, row.em.x, row.em.x > 0.0));
  let rho_liq = max(10.0, select(row.mech.x, row.em.y, row.em.y > 0.0));
  let rho_gas_ref = max(0.05, select(max(0.1, row.mech.x * 1e-3), row.em.z, row.em.z > 0.0));
  let r_spec_t = select(287.0, max(10.0, row.nuc.y), row.nuc.y > 1.0);
  let rho_gas_t = select(
    rho_gas_ref,
    clamp(ap.cfg.z / max(r_spec_t * temp_k, 1.0), 0.01, 500.0),
    ap.cfg.z > 100.0
  );
  // Amagat volume-additive mixture density: 1/rho_eff = f_sol/rho_sol + f_liq/rho_liq + f_gas/rho_gas(T, P)
  let v_spec_mix = (f_sol / rho_sol) + (f_liq / rho_liq) + (f_gas / rho_gas_t);
  let rho_eff = max(0.01, 1.0 / max(v_spec_mix, 1.0e-6));

  let opt_id = select(src_thermo[tb + 0u], row.nuc2.x, row.nuc2.x > 0.5);

  dst_thermo[tb + 0u] = opt_id;
  dst_thermo[tb + 1u] = phase_id;
  dst_thermo[tb + 2u] = temp_k;
  dst_thermo[tb + 3u] = rho_eff;
  dst_thermo[tb + 4u] = f_sol;
  dst_thermo[tb + 5u] = f_liq;
  dst_thermo[tb + 6u] = f_gas;
  dst_thermo[tb + 7u] = 0.0;
  dst_thermo[tb + 8u] = src_thermo[tb + 8u];
  dst_thermo[tb + 9u] = select(src_thermo[tb + 9u], f2_p.w, f2_p.w > 0.0);
  dst_thermo[tb + 10u] = src_thermo[tb + 10u];
  let r_base = select(f1_r.w, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rho_cond_r = max(10.0, mix(rho_sol, rho_liq, melt_f));
  let r_cond = pow((3.0 * max(1.0e-12, pos_m.w)) / (4.0 * 3.14159265 * rho_cond_r), 1.0 / 3.0);
  // Conserve physical parcel radius across condensation (29 g humidity shrinks to ~1.5 cm droplet)
  // while keeping rest r_base on gas rows so render rows combine volume(r_base) * J_exp cleanly.
  var r_out = r_base;
  if (f_gas < 0.5 && r_cond < r_base * 0.85) {
    r_out = min(r_base, r_cond * 1.15);
  }
  dst_thermo[tb + 11u] = r_out;
}
`,Ue=Symbol.for(`ulg2.studioSse1DevicePipelinesCache.v2`),We=Symbol.for(`ulg2.studioSse1DeviceArenaCache.v2`),Ge=Symbol.for(`ulg2.studioSse1DefaultWgslCache.v2`),Ke=globalThis[Ue]??=new WeakMap,qe=globalThis[We]??=new WeakMap,Je=globalThis[Ge]??=new Map;function Ye(e){let t=2166136261,n=String(e||``);for(let e=0;e<n.length;e+=1)t^=n.charCodeAt(e),t=Math.imul(t,16777619)>>>0;return t.toString(16).padStart(8,`0`)}async function Xe(t=`f32`){let n=t===`sf64`?`sf64`:`f32`;if(Je.has(n))return Je.get(n);let r=(async()=>{let t=n===`sf64`?new URL(``+new URL(`mpm_sse1_sf64-diOKV5lo.wgsl`,import.meta.url).href,``+import.meta.url):new URL(``+new URL(`mpm_sse1_f32-DnrZoADs.wgsl`,import.meta.url).href,``+import.meta.url);if(t.protocol===`file:`&&typeof process<`u`&&process.versions?.node)return(await import(`./__vite-browser-external-DQGQeW9x.js`).then(t=>e(t.default,1))).readFile(t,`utf8`);let r=await fetch(t);if(!r.ok)throw Error(`[ulg2-studio-sse1] Failed to fetch default SSE1 WGSL (${t}): HTTP ${r.status}`);return r.text()})();Je.set(n,r);try{return await r}catch(e){throw Je.delete(n),e}}function Ze(e){let t=Ke.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg2-studio-sse1-pack-soa-wgsl`,code:Be}),r=e.createBindGroupLayout({label:`ulg2-studio-sse1-pack-soa-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),i=e.createComputePipeline({label:`ulg2-studio-pack-to-soa`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:n,entryPoint:`studio_pack_to_soa`}}),a=e.createShaderModule({label:`ulg2-studio-sse1-unpack-sm-wgsl`,code:Ve}),o=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-sm-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),s=e.createComputePipeline({label:`ulg2-studio-unpack-state-mech`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:a,entryPoint:`studio_unpack_state_mech`}}),c=e.createShaderModule({label:`ulg2-studio-sse1-unpack-thermo-wgsl`,code:He}),l=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-thermo-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});return t={packBgl:r,packPipeline:i,unpackSmBgl:o,unpackSmPipeline:s,unpackThBgl:l,unpackThPipeline:e.createComputePipeline({label:`ulg2-studio-unpack-thermo`,layout:e.createPipelineLayout({bindGroupLayouts:[l]}),compute:{module:c,entryPoint:`studio_unpack_thermo`}})},Ke.set(e,t),t}function Qe(e){let t=qe.get(e);return t||(t={entries:new Map,allocCount:0,hitCount:0,missCount:0},qe.set(e,t),e.lost&&typeof e.lost.then==`function`&&e.lost.then(()=>{et(e)},()=>{et(e)}),t)}function $e(e){if(!(!e||e.disposed)){e.disposed=!0;try{e.gate2Op?.dispose?.()}catch{}try{e.op?.dispose?.()}catch{}try{e.unifiedMetaBuf?.destroy?.()}catch{}try{e.adapterParamsBuf?.destroy?.()}catch{}try{e.adapterParamsSyncBuf?.destroy?.()}catch{}if(e.ownMatBuf)try{e.materialBuf?.destroy?.()}catch{}}}function et(e){let t=qe.get(e);if(t){for(let e of t.entries.values())$e(e);t.entries.clear()}}function tt(e){let t=e.eshkolSse1Options||{};if(t.mpmGrid)return t.mpmGrid;let n=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[1,1,1],r=Number(t.dx??e.gridSpacingM),i=Number(e.baseGridSpacingM),a=Number(e.sphParticleState?.smoothingLengthM),o=Math.max(Number.isFinite(r)&&r>0?r:0,Number.isFinite(i)&&i>0?i:0,Number.isFinite(a)&&a>0?a*.85:0),s=Math.max(n[0],n[1],n[2]),c=o>0?Math.max(o,s/58):s/24,l=Math.max(8,Math.min(64,Math.ceil(n[0]/c)+4)),u=Math.max(8,Math.min(64,Math.ceil(n[1]/c)+4)),d=Math.max(8,Math.min(64,Math.ceil(n[2]/c)+4)),f=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,p=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):0,m=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{nx:l,ny:u,nz:d,dx:c,dy:c,dz:c,domainMinM:Array.isArray(t.domainMinM)?t.domainMinM:[f-1.15*c,p-1.15*c,m-1.15*c]}}function nt(e,t,n){let r=(n,r=0)=>Number.isSafeInteger(e?.[n])?e[n]:Number.isSafeInteger(t?.[n])?t[n]:r,i=r(`physicsTick`,Number(t?.step)||0),a=r(`storageGeneration`,0),o=Number.isSafeInteger(e?.positionEpoch)?e.positionEpoch:Number.isSafeInteger(t?.positionEpoch)?t.positionEpoch:r(`committedPositionEpoch`,0),s=Number.isSafeInteger(e?.committedPositionEpoch)?e.committedPositionEpoch:Number.isSafeInteger(t?.committedPositionEpoch)?t.committedPositionEpoch:o;return{physicsTick:i+n,physicsSubstep:0,storageGeneration:a+1,bufferFamilyGeneration:a+1,positionEpoch:o+1,committedPositionEpoch:s+1,topologyEpoch:r(`topologyEpoch`,0),chartEpoch:r(`chartEpoch`,0),levelEpoch:r(`levelEpoch`,0),supportEpoch:r(`supportEpoch`,0),...e?.familyId===void 0?{}:{familyId:e.familyId},...e?.laneId===void 0?{}:{laneId:e.laneId}}}function rt(e,t,n){let r=e.thermalStepOptions||{},i=r.wallReservoirAuthority??e.wallReservoirAuthority??t.wallReservoirAuthority??null,a=r.wallTemperaturesK??e.wallTemperaturesK??t.wallTemperaturesK??void 0,o=r.wallModel??e.wallModel??t.wallModel??void 0,s=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3,c=i!=null||a!==void 0||o!==void 0;if(!c&&!s)return null;let l=null;if(c)try{l=k({wallReservoirAuthority:i,wallTemperaturesK:a,wallModel:o})}catch{l=null}let u=s?e.boxDimsM.map(e=>Math.max(.001,Number(e)||1)):[n.nx*n.dx,n.ny*n.dx,n.nz*n.dx],d=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,f=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):Array.isArray(t.mpmGrid?.domainMinM)?t.mpmGrid.domainMinM[1]+1.15*n.dx:0,p=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{exchangeEnabled:l?.exchangeEnabled===!0,faces:l?.faces||null,boxMin:[d,f,p],boxMax:[d+u[0],f+u[1],p+u[2]],wallLayerM:Math.max(n.dx*1.5,Number(r.wallLayerM??e.sphParticleState?.smoothingLengthM)||0),wallRateScale:Number.isFinite(Number(t.wallRateScale))?Number(t.wallRateScale):1}}function it(e,t){let n=e.physicalLawGroups||t.physicalLawGroups||null,r=e.environment||t.environment||null,i=t.enableThermal===void 0?n?.thermal===void 0?!0:!!n.thermal:!!t.enableThermal,a=t.enableViscosity===void 0?n?.viscosity===void 0?e.mechanicsMaterialTable?.viscosityEnabled===void 0?!0:!!e.mechanicsMaterialTable.viscosityEnabled:!!n.viscosity:!!t.enableViscosity,o=t.enableSurfaceTension===void 0?n?.surfaceTension===void 0?e.mechanicsMaterialTable?.surfaceTensionEnabled===void 0?!0:!!e.mechanicsMaterialTable.surfaceTensionEnabled:!!n.surfaceTension:!!t.enableSurfaceTension,s=t.enableCohesiveFracture===void 0?n?.cohesiveFracture===void 0?t.solidFractureEnabled===void 0?e.solidFractureEnabled===void 0?e.sphParticleState?.rigidBodies?.fractureEnabled===void 0?!0:!!e.sphParticleState.rigidBodies.fractureEnabled:!!e.solidFractureEnabled:!!t.solidFractureEnabled:!!n.cohesiveFracture:!!t.enableCohesiveFracture,c=t.enableGate2Reactions===void 0?n?.reactions===void 0?e.reactionTable==null||Number(e.reactionTable?.reactionCount)>0:!!n.reactions:!!t.enableGate2Reactions,l=String(r?.mode??t.environmentMode??`vacuum`).trim().toLowerCase()===`air`,u=Number.isFinite(Number(r?.temperatureK))&&Number(r.temperatureK)>=1.9?Number(r.temperatureK):Number.isFinite(Number(e.thermalStepOptions?.ambientTemperatureK))&&Number(e.thermalStepOptions.ambientTemperatureK)>=1.9?Number(e.thermalStepOptions.ambientTemperatureK):Number.isFinite(Number(t.ambientTempK))&&Number(t.ambientTempK)>=1.9?Number(t.ambientTempK):293.15,d=[t.ambientPressurePa,e.ambientPressurePa,r?.pressurePa,r?.totalPressurePa].filter(e=>e!=null&&String(e).trim()!==``).map(e=>Number(e)).find(e=>Number.isFinite(e)&&e>=0),f=t.enableEos===void 0?n?.eos!==!1&&e.internalPressureScale!==0:!!t.enableEos,p=t.enablePressure===void 0?n?.pressure!==!1&&e.internalPressureScale!==0:!!t.enablePressure,m=d==null||d===0&&!i&&!p?101325:Math.max(0,d),h=l&&m>0?Math.max(0,Math.min(20,m/(287.05*Math.max(50,u)))):0,g=Number(r?.relativeHumidity??t.ambientHumidity??(Number.isFinite(Number(r?.humidityPercent))?Number(r.humidityPercent)/100:NaN)),_=l&&Number.isFinite(g)?Math.max(0,Math.min(1,g)):0,v=Number(r?.nucleiPerCm3??t.nucleiPerCm3),ee=l&&Number.isFinite(v)&&v>0?Math.max(0,Math.min(2,v/500)):l?.5:0,y=i&&t.enableRadiation!==!1&&n?.radiation!==!1,b=t.enableMechanics!==!1&&n?.mechanics!==!1;return{thermalEnabled:i,viscosityEnabled:a,surfaceTensionEnabled:o,cohesiveFractureEnabled:s,reactionsEnabled:c,eosEnabled:f,pressureEnabled:p,radiationEnabled:y,mechEnabled:b,ambientAirEnabled:l,ambientTempK:u,ambientPressurePa:m,ambientAirRhoKgM3:h,ambientHumidity:_,ambientNucleiNorm:ee,ambientRadiationEnabled:+!!y,lawFlagsMask:(2147483648|!!i|(a?2:0)|(o?4:0)|(s?8:0)|(l?16:0)|(i&&f&&p?32:0)|(f?64:0)|(p?128:0)|(y?256:0)|(b?512:0))>>>0}}function at(e,t,n){if(t.gate12Bundle&&t.gate12Bundle.materialBankFloat32)return t.gate12Bundle;let r=!!(e.mechanicsMaterialTable?.metadata?.length||e.thermalMaterialTable?.metadata?.length||Array.isArray(t.materialKeys)&&t.materialKeys.length>0),i=!!n.reactionsEnabled;return Ae(r?{materialKeys:t.materialKeys||null,mechanicsMaterialTable:e.mechanicsMaterialTable||null,thermalMaterialTable:e.thermalMaterialTable||null,enableReactions:i,refTempK:n.ambientTempK}:{materialKeys:[`Fe`,`H2O`],enableReactions:!1,refTempK:250})}async function ot(e={}){let n=e.device||e.deviceResult?.device||null;if(!n||typeof n.createBuffer!=`function`)throw TypeError(`[ulg2-studio-sse1] Valid WebGPU GPUDevice is required`);let r=e.sphParticleUpload,i=e.mlsMpmParticleUpload;if(!r?.stateBuffer||!r?.thermoBuffer||!i?.mechanicsBuffer)throw TypeError(`[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required`);let a=e.eshkolSse1Options||{},o=Math.max(1,Math.trunc(Number(e.stepCount)||1)),s=Math.max(1,Math.trunc(Number(r.particleCount??e.sphParticleState?.particleCount??Math.floor(r.stateBuffer.size/32))||1));if(r.stateBuffer.size<s*32)throw RangeError(`[ulg2-studio-sse1] stateBuffer (${r.stateBuffer.size} B) < particleCount*32 (${s*32} B)`);if(r.thermoBuffer.size<s*48)throw RangeError(`[ulg2-studio-sse1] thermoBuffer (${r.thermoBuffer.size} B) < particleCount*48 (${s*48} B)`);if(i.mechanicsBuffer.size<s*128)throw RangeError(`[ulg2-studio-sse1] mechanicsBuffer (${i.mechanicsBuffer.size} B) < particleCount*128 (${s*128} B)`);let c=a.precision===`sf64`?`sf64`:`f32`,l=a.wgslSource||(a.emitterMod&&a.eskSource?he(a.emitterMod,a.eskSource,{target:`sse1`,precision:c}):null);l||=await Xe(c);let d=it(e,a),p=at(e,a,d),m=tt(e),h=rt(e,a,m),g=Number.isFinite(Number(e.dt))&&Number(e.dt)>=0?Number(e.dt):1/240,_=e.readbackMode||`no-full-readback`,v=Array.isArray(e.gravityMPerS2)&&e.gravityMPerS2.length>=3?[Number.isFinite(Number(e.gravityMPerS2[0]))?Number(e.gravityMPerS2[0]):0,Number.isFinite(Number(e.gravityMPerS2[1]))?Number(e.gravityMPerS2[1]):-9.81,Number.isFinite(Number(e.gravityMPerS2[2]))?Number(e.gravityMPerS2[2]):0]:[0,Number.isFinite(Number(a.gravityY))?Number(a.gravityY):-9.81,0],ee=v[1],y=Array.isArray(e.boxDimsM)&&Number(e.boxDimsM[1])>0?Number(e.boxDimsM[1]):m.ny*m.dy,b=Math.hypot(v[0],v[1],v[2]),x=Math.sqrt(b*.5*Math.max(m.dy,y)),S=Math.min(m.dx,m.dy,m.dz),C=g>0?.29*S/Math.max(1e-6,g):1/0,w=(Number.isFinite(Number(a.internalSubstepsPerStep))&&Number(a.internalSubstepsPerStep)>=1?Math.max(1,Math.min(8,Math.trunc(Number(a.internalSubstepsPerStep)))):null)??(d.mechEnabled&&d.eosEnabled&&g>0&&x>1&&C<3.5*x?Math.max(1,Math.min(8,Math.ceil(4.5*x/Math.max(1e-6,C)))):1),T=g/w,E=Math.max(1,Math.floor(64/w)),D=d.ambientTempK,k=d.ambientPressurePa,A=d.ambientAirRhoKgM3,P=d.ambientHumidity,ie=d.ambientNucleiNorm,F=h?.exchangeEnabled===!0&&a.ambientRadiationEnabled===void 0?!1:!!d.ambientRadiationEnabled,I=d.lawFlagsMask,ae=Number.isFinite(Number(a.floorYM))?Number(a.floorYM):Array.isArray(a.mpmGrid?.domainMinM)?a.mpmGrid.domainMinM[1]:0,oe=Number.isFinite(Number(a.muFriction))?Number(a.muFriction):.35,se=!!(a.gate12Bundle||e.mechanicsMaterialTable?.metadata?.length||Array.isArray(a.materialKeys)&&a.materialKeys.length>0),L=a.preserveThermoBuffer===!0?!1:a.updateThermoBuffer===!0||se,R=a.enableGate2Operator!==!1&&(L||a.readPolytopeAudit===!0||p.reactionCount>0),z=a.readPolytopeAudit===!0,B=a.persistResidentArena!==!1&&!a.retainOperator&&!a.materialBuf&&!a.materialBankFloat32&&(a.persistResidentArena===!0||L),ce=Math.max(32,r.stateBuffer.size),le=Math.max(48,r.thermoBuffer.size),ue=Math.max(128,i.mechanicsBuffer.size),V=null,H=null,de=null,U=null,fe=!1,pe=0,me=null,W=null,_e=nt(r,e.sphParticleState,o),G=r.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan??i.phaseCarrierPlan??e.mlsMpmParticleState?.phaseCarrierPlan??null,K=!!(e.deferContinuationOwnershipTransfer===!0&&r.identityBuffer),ve=!!(r?.dispersedMediumOptics&&N(r)),ye=e.dispersedMediumOpticsSeedRows?.rows??e.dispersedMediumOpticsSeedRows??null;try{V=n.createBuffer({label:`ulg2-studio-sse1-next-state`,size:ce,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),de=n.createBuffer({label:`ulg2-studio-sse1-next-mechanics`,size:ue,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),O(V,n),O(de,n),L&&(H=n.createBuffer({label:`ulg2-studio-sse1-next-thermo`,size:le,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),O(H,n));let t=[String(a.laneId||r.laneId||`default`),s,`${m.nx}x${m.ny}x${m.nz}`,Number(m.dx).toFixed(6),m.domainMinM.map(e=>Number(e).toFixed(4)).join(`,`),p.fingerprint,c,R?`g2`:`g0`,Ye(l)].join(`|`),u=B?Qe(n):null;if(u&&u.entries.has(t))U=u.entries.get(t),u.entries.delete(t),u.entries.set(t,U),u.hitCount+=1,fe=!0;else{if(u)for(u.missCount+=1,u.allocCount+=1;u.entries.size>=8;){let e=u.entries.keys().next().value,t=u.entries.get(e);u.entries.delete(e),$e(t)}let e=n.createBuffer({label:`ulg2-studio-sse1-unified-meta`,size:s*16,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),r=a.materialBuf||null,i=!1,d=Math.max(1,Math.trunc(Number(a.materialCount)||p.materialCount));if(!r){let e=a.materialBankFloat32||p.materialBankFloat32;d=Math.max(1,Math.floor(e.length/32)),r=n.createBuffer({label:`ulg2-studio-sse1-materials`,size:e.byteLength,usage:$.STORAGE|$.COPY_DST}),n.queue.writeBuffer(r,0,e),i=!0}let f=n.createBuffer({label:`ulg2-studio-sse1-adapter-params`,size:32,usage:$.UNIFORM|$.COPY_DST}),g=n.createBuffer({label:`ulg2-studio-sse1-adapter-params-sync`,size:32,usage:$.UNIFORM|$.COPY_DST}),_=new ArrayBuffer(32),y=new Uint32Array(_),b=new Float32Array(_);y[0]=s,y[1]=d,y[2]=0,y[3]=0,b[4]=Number(a.defaultCpJKgK)||p.materials[0]?.cpActive||449,b[5]=Math.max(1e-4,Number(a.defaultRadiusM)||m.dx*.45),b[6]=k,b[7]=0,n.queue.writeBuffer(f,0,_),y[2]=1,n.queue.writeBuffer(g,0,_);let x={device:n,label:a.label||`studio-sse1`,mpmCapacity:s,mpmGrid:m,materialBuf:r,mpmMetaBuf:e,mpmParticlesBuf:null,gravityY:ee,gravityVec:v,hasMpm:!0},S=ge(x,{mode:`sse1`,wgslSource:l,substeps:Math.min(64,o*w),precision:c,repWeight:Number(a.repWeight)||1,preloadedSoa:!0,syncAosEachStep:!1,enableSparseBrickAtlas:a.enableSparseBrickAtlas!==!1,ambientTempK:D,ambientPressurePa:k,ambientAirRhoKgM3:A,ambientHumidity:P,ambientNucleiNorm:ie,ambientRadiationEnabled:F,gravityVec:v,lawFlagsMask:I,floorYM:ae,muFriction:oe,createSurfaceExtractor:a.createSurfaceExtractor||null,createSparseBrickVolumeDescriptor:a.createSparseBrickVolumeDescriptor||null,hub:a.hub||null}),C=S.handles.rt.ulg_gpu_arena_get(S.handles.pSoaH),T=S.handles.rt.ulg_gpu_arena_get(S.handles.activeMetaH),E=S.handles.ssDir.directoryBuf;U={disposed:!1,world:x,op:S,gate2Op:R?Re(n,{cap:s,mpmGrid:m,ssDirBuf:E,activeMetaBuf:T,pSoaBuf:C,mpmMetaBuf:e,materialBuf:r,gate12Bundle:p,ambientPressurePa:k,reactionRateScale:Number(a.reactionRateScale)||1,maxGasPressurePa:Number(a.maxGasPressurePa)||5e6,wallBoundary:h}):null,pSoaBuf:C,ssDirBuf:E,unifiedMetaBuf:e,adapterParamsBuf:f,adapterParamsSyncBuf:g,materialCount:d,defaultCpJKgK:b[4],defaultRadiusM:b[5],lastAmbientPressurePa:k,materialBuf:r,ownMatBuf:i,lastNextStateBuffer:null,lastNextThermoBuffer:null,needsSolidRepack:!1},u&&u.entries.set(t,U)}let f=typeof e.onPostFluidChunk==`function`,_=[];if(f){let e=Math.max(1,Math.min(o,E,Math.trunc(Number(a.solidCouplingChunkSubsteps)||1))),t=1;for(let n=e;n>=1;--n)if(o%n===0){t=n;break}let n=Math.max(1,Math.trunc(o/t));for(let e=0;e<n;e+=1)_.push(t)}else if(o<=E)_.push(o);else{let e=o;for(;e>0;){let t=Math.min(E,e);_.push(t),e-=t}}let y=_.length,b=_.every(e=>e===_[0]);if(U.lastAmbientPressurePa!==k){let e=new ArrayBuffer(32),t=new Uint32Array(e),r=new Float32Array(e);t[0]=s,t[1]=U.materialCount,t[2]=0,t[3]=0,r[4]=U.defaultCpJKgK,r[5]=U.defaultRadiusM,r[6]=k,r[7]=0,n.queue.writeBuffer(U.adapterParamsBuf,0,e),t[2]=1,n.queue.writeBuffer(U.adapterParamsSyncBuf,0,e),U.lastAmbientPressurePa=k}U.world.gravityY=ee,U.world.gravityVec=v,U.op.setParams({substeps:_[0]*w,repWeight:Number(a.repWeight)||1,ambientTempK:D,ambientPressurePa:k,ambientAirRhoKgM3:A,ambientHumidity:P,ambientNucleiNorm:ie,ambientRadiationEnabled:F,gravityVec:v,lawFlagsMask:I,floorYM:ae,muFriction:oe});let x=!fe||r.stateBuffer!==U.lastNextStateBuffer||L&&r.thermoBuffer!==U.lastNextThermoBuffer,S=!x&&U.needsSolidRepack===!0,C=x||S||a.forceRepackFromUpload===!0;x&&U.gate2Op&&U.gate2Op.resetState(),U.gate2Op&&U.gate2Op.prepareSubstep(T,h,{ambientPressurePa:k,ambientTempK:D,ambientHumidity:P,ambientAirEnabled:d.ambientAirEnabled,thermalEnabled:d.thermalEnabled,reactionsEnabled:d.reactionsEnabled,pressureEnabled:d.pressureEnabled,mechEnabled:d.mechEnabled,radiationEnabled:d.radiationEnabled,gravityVec:v});let{packBgl:j,packPipeline:M,unpackSmBgl:ne,unpackSmPipeline:N,unpackThBgl:re,unpackThPipeline:se}=Ze(n),he=C?n.createBindGroup({label:`ulg2-studio-sse1-pack-bg`,layout:j,entries:[{binding:0,resource:{buffer:S?U.adapterParamsSyncBuf:U.adapterParamsBuf}},{binding:1,resource:{buffer:r.stateBuffer}},{binding:2,resource:{buffer:r.thermoBuffer}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:U.materialBuf}},{binding:5,resource:{buffer:U.pSoaBuf}},{binding:6,resource:{buffer:U.unifiedMetaBuf}}]}):null,K=f&&y>1?n.createBindGroup({label:`ulg2-studio-sse1-chunk-repack-bg`,layout:j,entries:[{binding:0,resource:{buffer:U.adapterParamsSyncBuf}},{binding:1,resource:{buffer:V}},{binding:2,resource:{buffer:H||r.thermoBuffer}},{binding:3,resource:{buffer:de}},{binding:4,resource:{buffer:U.materialBuf}},{binding:5,resource:{buffer:U.pSoaBuf}},{binding:6,resource:{buffer:U.unifiedMetaBuf}}]}):null,q=n.createBindGroup({label:`ulg2-studio-sse1-unpack-sm-bg`,layout:ne,entries:[{binding:0,resource:{buffer:U.adapterParamsBuf}},{binding:1,resource:{buffer:U.pSoaBuf}},{binding:2,resource:{buffer:U.unifiedMetaBuf}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:U.materialBuf}},{binding:5,resource:{buffer:V}},{binding:6,resource:{buffer:de}}]}),be=L?n.createBindGroup({label:`ulg2-studio-sse1-unpack-th-bg`,layout:re,entries:[{binding:0,resource:{buffer:U.adapterParamsBuf}},{binding:1,resource:{buffer:U.pSoaBuf}},{binding:2,resource:{buffer:U.unifiedMetaBuf}},{binding:3,resource:{buffer:r.thermoBuffer}},{binding:4,resource:{buffer:U.materialBuf}},{binding:5,resource:{buffer:H}}]}):null,xe=Math.ceil(s/64),Se=performance.now();if(b){let t=n.createCommandEncoder({label:`ulg2-studio-sse1-resident-encoder`});for(let n=0;n<y;n+=1){let i=_[n],o=n===y-1,c=n===0?he:K,l=o||f;U.op.encode(t,U.world,g*i,{readTelemetry:!1,extractSurface:o&&a.extractSurface===!0,preBurstHook:c?e=>{e.setPipeline(M),e.setBindGroup(0,c),e.dispatchWorkgroups(xe)}:null,preP2gSubstepHook:U.gate2Op?e=>{U.gate2Op.encodeInPass(e)}:null,postBurstHook:l?e=>{o&&U.gate2Op&&z&&U.gate2Op.encodeAuditInPass(e),e.setPipeline(N),e.setBindGroup(0,q),e.dispatchWorkgroups(xe),be&&(e.setPipeline(se),e.setBindGroup(0,be),e.dispatchWorkgroups(xe))}:null}),f&&e.onPostFluidChunk({encoder:t,stepCount:i,dtSeconds:g,chunkIndex:n,totalChunks:y,skipPrepareWrite:n>0,stateBuffer:V,thermoBuffer:H||r.thermoBuffer,mechanicsBuffer:de,particleCount:s,ssDirBuf:U.ssDirBuf,mpmGrid:m})}U.gate2Op&&z&&(me=U.gate2Op.scheduleAuditReadback(t)),!ve&&G?.phaseLaneCount===4&&H&&r.identityBuffer&&typeof r.identityRevision==`string`&&r.identityRevision.length>0&&e.dispersedMediumOpticalClosureTable&&ye&&(W=te({device:n,phaseCarrierPlan:G,particleCount:s,particleLineage:{particleCount:s,topologyEpoch:_e.topologyEpoch,identityRevision:r.identityRevision,identityBuffer:r.identityBuffer},preTransferStateBuffer:r.stateBuffer,preTransferThermoBuffer:r.thermoBuffer,postTransferStateBuffer:V,postTransferThermoBuffer:H,priorOptics:null,seedOpticsRows:ye,opticalClosureTable:e.dispersedMediumOpticalClosureTable,opticalClosureGpuTable:e.dispersedMediumOpticalClosureGpuTable??null,label:`ulg2-studio-sse1-dispersed-medium-optics`}),W.encode(t)),n.queue.submit([t.finish()]),W&&W.markSubmittedWork({commandSubmissionCount:1,owningCommandSubmissionOrdinal:1,submittedStepCount:o})}else for(let t=0;t<y;t+=1){let i=_[t],c=t===y-1,l=t===0?he:K,u=c||f;U.op.setParams({substeps:i*w});let d=n.createCommandEncoder({label:`ulg2-studio-sse1-chunk-${t}`});U.op.encode(d,U.world,g*i,{readTelemetry:!1,extractSurface:c&&a.extractSurface===!0,preBurstHook:l?e=>{e.setPipeline(M),e.setBindGroup(0,l),e.dispatchWorkgroups(xe)}:null,preP2gSubstepHook:U.gate2Op?e=>{U.gate2Op.encodeInPass(e)}:null,postBurstHook:u?e=>{c&&U.gate2Op&&z&&U.gate2Op.encodeAuditInPass(e),e.setPipeline(N),e.setBindGroup(0,q),e.dispatchWorkgroups(xe),be&&(e.setPipeline(se),e.setBindGroup(0,be),e.dispatchWorkgroups(xe))}:null}),f&&e.onPostFluidChunk({encoder:d,stepCount:i,dtSeconds:g,chunkIndex:t,totalChunks:y,skipPrepareWrite:t>0,stateBuffer:V,thermoBuffer:H||r.thermoBuffer,mechanicsBuffer:de,particleCount:s,ssDirBuf:U.ssDirBuf,mpmGrid:m}),c&&U.gate2Op&&z&&(me=U.gate2Op.scheduleAuditReadback(d)),c&&!ve&&G?.phaseLaneCount===4&&H&&r.identityBuffer&&typeof r.identityRevision==`string`&&r.identityRevision.length>0&&e.dispersedMediumOpticalClosureTable&&ye&&(W=te({device:n,phaseCarrierPlan:G,particleCount:s,particleLineage:{particleCount:s,topologyEpoch:_e.topologyEpoch,identityRevision:r.identityRevision,identityBuffer:r.identityBuffer},preTransferStateBuffer:r.stateBuffer,preTransferThermoBuffer:r.thermoBuffer,postTransferStateBuffer:V,postTransferThermoBuffer:H,priorOptics:null,seedOpticsRows:ye,opticalClosureTable:e.dispersedMediumOpticalClosureTable,opticalClosureGpuTable:e.dispersedMediumOpticalClosureGpuTable??null,label:`ulg2-studio-sse1-dispersed-medium-optics`}),W.encode(d)),n.queue.submit([d.finish()]),c&&W&&W.markSubmittedWork({commandSubmissionCount:y,owningCommandSubmissionOrdinal:y,submittedStepCount:o})}pe=performance.now()-Se,U.lastNextStateBuffer=V,U.lastNextThermoBuffer=H||r.thermoBuffer,U.needsSolidRepack=f||a.hasNuclearSources===!0||e.hasNuclearSources===!0}catch(e){try{W?.cleanupConstructionFailure?.()}catch{}!fe&&!B&&$e(U);try{V?.destroy?.()}catch{}try{H?.destroy?.()}catch{}try{de?.destroy?.()}catch{}throw e}let q=null;typeof me==`function`&&(q=await me());let be=Math.ceil(m.nx/8),xe=Math.ceil(m.ny/8),Se=Math.ceil(m.nz/8),J=a.retainOperator&&U.op.handles?.rt?{brickSize:8,brickDims:[be,xe,Se],totalBricks:be*xe*Se,brickDirBuf:U.op.handles.rt.ulg_gpu_arena_get(U.op.handles.brickDirH),activeBrickRowsBuf:U.op.handles.rt.ulg_gpu_arena_get(U.op.handles.activeBrickRowsH),atlasBuf:U.op.handles.rt.ulg_gpu_arena_get(U.op.handles.atlasH),candVoxelsBuf:U.op.handles.rt.ulg_gpu_arena_get(U.op.handles.candVoxelsH),candIndirectBuf:U.op.handles.rt.ulg_gpu_arena_get(U.op.handles.candIndirectH)}:null,Ce=`self-on-submitted-work-done`,we=0;if(!a.retainOperator){let t=!1,r=()=>{if(!t){t=!0;try{W?.cleanupSubmittedWork?.()}catch{}B||$e(U)}};if(typeof e.registerFusedSubmittedCleanup==`function`){let t=e.registerFusedSubmittedCleanup({schema:`peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0`,device:n,scope:`fused-resident-sequence-temporaries`,cleanup:r});t===!0||t?.accepted===!0?(Ce=`caller-terminal-fence`,we=1):n.queue.onSubmittedWorkDone().then(r,r)}else (!B||W)&&n.queue.onSubmittedWorkDone().then(r,r)}let Te=(Number.isFinite(Number(r?.time))?Number(r.time):Number.isFinite(Number(e.sphParticleState?.time))?Number(e.sphParticleState.time):Number.isFinite(Number(e.sphParticleState?.simTimeS))?Number(e.sphParticleState.simTimeS):0)+g*o,Y={...r,..._e,time:Te,stateBuffer:V,ownsStateBuffer:!0,thermoBuffer:H||r.thermoBuffer,ownsThermoBuffer:!!H,identityBuffer:r.identityBuffer,ownsIdentityBuffer:!1,...K?{identityOwnership:`deferred-source-to-continuation-transfer`}:{},...r.materialPropertyBankWarmInputBuffer?{ownsMaterialPropertyBankWarmInputBuffer:!1}:{},...r.materialPropertyBankParticleSizeBuffer?{ownsMaterialPropertyBankParticleSizeBuffer:!1}:{},...G?{phaseCarrierPlan:G}:{}};delete Y.exactMassInventory,delete Y.exactMassInventoryRange,delete Y.exactMassBuffer,delete Y.exactMassLedger,delete Y.exactEnergyRows,W?(delete Y.dispersedMediumOptics,delete Y.ownsDispersedMediumOpticsBuffer,delete Y.dispersedMediumOpticsBuffer,delete Y.dispersedMediumOpticsAuthority,delete Y.dispersedMediumOpticsRowCount,delete Y.dispersedMediumOpticsRowStrideFloats,delete Y.dispersedMediumOpticsBufferByteLength,delete Y.dispersedMediumOpticsSidecar,f(Y),u(n,M(W.result),W.outputBuffer,{sourceSphUpload:Y})):ve?(Y.dispersedMediumOptics=r.dispersedMediumOptics,Y.dispersedMediumOpticsAuthority=r.dispersedMediumOpticsAuthority,Y.dispersedMediumOpticsBuffer=r.dispersedMediumOpticsBuffer,Y.dispersedMediumOpticsRowCount=r.dispersedMediumOpticsRowCount,Y.dispersedMediumOpticsRowStrideFloats=r.dispersedMediumOpticsRowStrideFloats,Y.dispersedMediumOpticsBufferByteLength=r.dispersedMediumOpticsBufferByteLength,Y.ownsDispersedMediumOpticsBuffer=!1,delete Y.dispersedMediumOpticsSidecar,f(Y),K||re({sourceSphUpload:r,targetSphUpload:Y})):(delete Y.dispersedMediumOptics,delete Y.ownsDispersedMediumOpticsBuffer,delete Y.dispersedMediumOpticsBuffer,delete Y.dispersedMediumOpticsAuthority,delete Y.dispersedMediumOpticsRowCount,delete Y.dispersedMediumOpticsRowStrideFloats,delete Y.dispersedMediumOpticsBufferByteLength,delete Y.dispersedMediumOpticsSidecar,f(Y));let Ee={sphParticleUpload:Y,mlsMpmParticleUpload:{...i,..._e,time:Te,mechanicsBuffer:de,ownsMechanicsBuffer:!0,...i.materialPropertyBankWarmInputBuffer?{ownsMaterialPropertyBankWarmInputBuffer:!1}:{},...i.materialPropertyBankParticleSizeBuffer?{ownsMaterialPropertyBankParticleSizeBuffer:!1}:{},...G?{phaseCarrierPlan:G}:{}}},De={...e.sphParticleState||{},..._e,step:_e.physicsTick,time:Te,simTimeS:Te,particleCount:s,...G?{phaseCarrierPlan:G}:{}},Oe={...e.mlsMpmParticleState||{},..._e,step:_e.physicsTick,time:Te,simTimeS:Te,particleCount:s,...G?{phaseCarrierPlan:G}:{}},ke={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence.v0`,status:`fused-resident-sequence-executed`,engineBackend:`eshkol-sse1`,adapterSchema:`ulg2.studio-eshkol-sse1-adapter.v2`,multiLawSse1:!!(L||U.gate2Op),thermoBufferUpdated:!!H,residentArenaReused:fe,gate2ReactionCount:p.reactionCount,gate12BundleFingerprint:p.fingerprint,precision:c,repWeight:Number(a.repWeight)||1,stepCount:o,internalPositionSubstepCount:o,acousticSubstepsPerStep:w,storageGenerationDelta:1,committedPositionEpochDelta:1,physicsTickDelta:o,submissionMode:`single-terminal-submission`,commandSubmissionCount:1,submissionStepCounts:[o],maxSubstepsPerSubmission:null,presentationBoundaryCount:0,presentationBoundaryCompletedCount:0,presentationBoundaryFailureCount:0,presentationQosHostQueueFenceCount:0,logicalAuthorityPublicationCount:1,intermediateAuthorityPublicationCount:0,continuationOwnershipTransferDeferred:K,submittedCleanupOwnership:Ce,submittedCleanupRegistrationCount:we,terminalLineageIdentity:_e},Ae={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence-preflight.v0`,status:`fused-resident-sequence-preflight-ready`,sequenceRunnable:!0,exactTerminalLineageReady:!0,blockers:[],sidecarBlockers:[],engineBackend:`eshkol-sse1`},X=j({scope:`eshkol-sse1-fused-resident-steps`,mapAsyncCount:+!!z,readbackBytes:z?96:0,hostQueueFenceCount:0,finalDiagnosticMapAsyncCount:+!!z,finalDiagnosticReadbackBytes:z?96:0,complete:!0}),Z={backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,stepCount:o,nextSphParticleState:De,nextMlsMpmParticleState:Oe,nextParticleUploads:Ee,nextParticleBufferMode:`resident-gpu-only`,readbackMode:_,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,continuationAvailable:!0,...X,mapAsyncCount:+!!z,readbackBytes:z?96:0,hostQueueFenceCount:0,submitWallMs:pe,fusedResidentSequence:ke,...W?{dispersedMediumOpticsProducerStep:W.result}:{},...q?{polytopeAuditReceipt:q}:{},...a.retainOperator?{eshkolSse1Operator:U.op,sparseBrickDescriptor:J}:{}};return W&&K&&(ne({finalStep:Z,sourceSphUpload:r,targetSphUpload:Y,sourceOptics:null,intermediateUploads:[],sourceFamilyTransitions:[]}),Z.dispersedMediumOpticsReplacementStatus=`fresh-dispersed-medium-optics-pending-outer-acceptance`),{schema:t,backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,status:`resident-steps-executed`,stageGpuMs:null,gpuTimestampProfile:{status:`not-requested`},stepCount:o,completedStepCount:o,compactSummaryMode:e.compactSummaryMode||`none`,compactSummaryScope:e.compactSummaryScope||`full`,activeGridDispatchPlanRefreshMode:e.activeGridDispatchPlanRefreshMode||`none`,retainIntermediateSteps:!!e.retainIntermediateSteps,retainedIntermediateStepCount:0,retainedSteps:[],finalStep:Z,stepSummaries:[],nextSphParticleState:De,nextMlsMpmParticleState:Oe,nextParticleUploads:Ee,nextResidentProductMass:null,nextParticleBufferMode:`resident-gpu-only`,readbackMode:_,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,continuationAvailable:!0,...X,mapAsyncCount:+!!z,readbackBytes:z?96:0,hostQueueFenceCount:0,renderStateReadbackAvailable:!1,fusedResidentSequence:ke,fusedResidentSequencePreflight:Ae,gpuAuthoritativeState:!0,gate12Bundle:p,...q?{polytopeAuditReceipt:q}:{},...a.retainOperator?{eshkolSse1Operator:U.op,sparseBrickDescriptor:J}:{}}}export{ot as runStudioEshkolSse1ResidentSequenceWebGpu};
import{r as e}from"./chunk-QTnfLwEv.js";import{di as t,kt as n,ol as r,ui as i}from"./src-DJU_c4Oa.js";import{Mt as a,lt as o}from"./schroederSpatialMechanicsFieldView-BjyFDLz8.js";import{C as s,D as c,E as l,M as u,S as d,a as f,b as p,i as m,v as h,w as g,x as _,y as v}from"./foundationPolytopeAtlasGpuBridge-DK-J8eA8.js";import{F as y,I as b,P as x,o as S,r as C}from"./localClosureFitCache-2ReK5NCH.js";import{i as w}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{c as T,d as E,u as D}from"./webgpuComputeLayout-DJ1yNp0p.js";import{o as O,s as k}from"./thermalEnvironmentAuthority-B8vKoFO9.js";const A={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256};function j(e){let t=`// === MODULE: `,n=e.indexOf(t);if(n<0)throw Error(`[ulg2-mpm] Emitted WGSL missing module markers`);let r=e.slice(0,n),i=e.slice(n).split(t).filter(Boolean),a=Object.create(null);for(let e of i){let t=e.indexOf(`
`),n=e.slice(0,t).replace(/\s*===\s*$/,``).trim();a[n]=`${r}\n${e.slice(t+1)}`}return a}function M(e,t={}){let n=e.device,r=t.wgslSource;if(!r||typeof r!=`string`)throw TypeError(`[ulg2-mpm] options.wgslSource (emitted by eshkol_mpm_emitter) is required`);let i=Math.max(1,Math.trunc(Number(e.mpmCapacity)||0)),a=Math.trunc(Number(e.mpmGrid?.nx)||0),o=Math.trunc(Number(e.mpmGrid?.ny)||0),s=Math.trunc(Number(e.mpmGrid?.nz)||0);if(a<4||o<4||s<4)throw RangeError(`[ulg2-mpm] ERR_GRID_DIMS: grid dimensions (${a}x${o}x${s}) must each be >= 4`);let c=a*o*s;if(!Number.isSafeInteger(c)||c<=0||c>262144)throw RangeError(`[ulg2-mpm] ERR_CAPACITY: grid nodeCount ${c} exceeds 2-level scan limit 262144`);let l={substeps:Math.max(1,Math.min(64,Math.trunc(Number(t.substeps)||20))),massRefKg:Math.max(1e-4,Number(t.massRefKg)||10),floorYM:Number.isFinite(t.floorYM)?t.floorYM:e.mpmGrid.domainMinM[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.45,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):0,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):300,precision:t.precision===`sf64`?`sf64`:`f32`,syncAosEachStep:t.syncAosEachStep!==!1},u=k(n,{hub:t.hub||null}),d=j(r),f=[],p=(e,t,n)=>{let r=u.ulg_gpu_arena_alloc(e,t,n);return f.push(r),r},m=A.STORAGE|A.COPY_SRC|A.COPY_DST,h=Math.min(c,i),g=l.precision===`sf64`?48:32,_=Math.max(1,Math.ceil(i/256)),v=p(224,A.UNIFORM|A.COPY_DST,`ulg2-mpm-params`),S=p(9*i*16,m,`ulg2-mpm-p-soa`),C=p(2*c*16,m,`ulg2-mpm-grid-out`),w=p(c*4,m,`ulg2-mpm-cell-counts`),T=p(c*4,m,`ulg2-mpm-cell-offsets`),E=p(c*4,m,`ulg2-mpm-cell-cursors`),D=p(c*8,m,`ulg2-mpm-cell-span`),O=p(512*4,m,`ulg2-mpm-block-sums`),M=p(i*4,m,`ulg2-mpm-sorted-pidx`),N=p(16,m|A.INDIRECT,`ulg2-mpm-active-meta`),ee=p(h*4,m,`ulg2-mpm-active-cids`),P=p(c*4,m,`ulg2-mpm-cell-active-id`),F=p(h*27*g,m,`ulg2-mpm-cell-corners`),I=p(_*3*16,m,`ulg2-mpm-red-partials`),L=p(48,A.STORAGE|A.COPY_SRC,`ulg2-mpm-metrics`),te=p(48,A.MAP_READ|A.COPY_DST,`ulg2-mpm-metrics-read`),R=e.materialBuf||e.materialsBuf,ne=u.ulg_gpu_arena_wrap(R,`world.materialBuf`),z=Math.max(1,Math.floor((Number(R?.size)||128)/128)),B=u.ulg_gpu_arena_wrap(e.mpmMetaBuf,`world.mpmMetaBuf`),V=e.mpmParticlesBuf?u.ulg_gpu_arena_wrap(e.mpmParticlesBuf,`world.mpmParticlesBuf`):null,H=V?u.ulg_gpu_pipeline_compile(d.aos_soa_bridge,`mpm_import_aos`):null,U=V?u.ulg_gpu_pipeline_compile(d.soa_to_aos,`mpm_export_aos`):null,W=u.ulg_gpu_pipeline_compile(d.bin_count,`mpm_bin_clear`),G=u.ulg_gpu_pipeline_compile(d.bin_count,`mpm_bin_count`),K=u.ulg_gpu_pipeline_compile(d.prefix_scan,`mpm_scan_blocks`),q=u.ulg_gpu_pipeline_compile(d.prefix_scan,`mpm_scan_block_sums`),J=u.ulg_gpu_pipeline_compile(d.prefix_scan,`mpm_scan_add_offsets`),re=u.ulg_gpu_pipeline_compile(d.bin_scatter,`mpm_bin_scatter_idx`),ie=u.ulg_gpu_pipeline_compile(d.cell_sort,`mpm_cell_sort_idx`),ae=u.ulg_gpu_pipeline_compile(d.cell_reduce_p2g,`mpm_cell_reduce_p2g`),oe=u.ulg_gpu_pipeline_compile(d.node_collect_update,`mpm_node_collect_update`),se=u.ulg_gpu_pipeline_compile(d.g2p_svd,`mpm_g2p_svd`),ce=u.ulg_gpu_pipeline_compile(d.reduce_pass1,`mpm_reduce_pass1`),le=u.ulg_gpu_pipeline_compile(d.reduce_pass2,`mpm_reduce_pass2`),Y=H?u.ulg_gpu_bind_group_create(H,[[0,v],[1,V],[2,S]]):null,ue=U?u.ulg_gpu_bind_group_create(U,[[0,v],[1,S],[2,V]]):null,de=u.ulg_gpu_bind_group_create(W,[[0,v],[2,w],[3,M],[4,N],[6,P]]),fe=u.ulg_gpu_bind_group_create(G,[[0,v],[1,S],[2,w],[4,N],[5,ee],[6,P]]),pe=u.ulg_gpu_bind_group_create(K,[[0,v],[1,w],[2,T],[3,O]]),X=u.ulg_gpu_bind_group_create(q,[[0,v],[3,O]]),me=u.ulg_gpu_bind_group_create(J,[[0,v],[1,w],[2,T],[3,O],[4,E],[5,D]]),he=u.ulg_gpu_bind_group_create(re,[[0,v],[1,S],[2,E],[3,M]]),ge=u.ulg_gpu_bind_group_create(ie,[[0,v],[1,N],[2,ee],[3,D],[4,M]]),_e=u.ulg_gpu_bind_group_create(ae,[[0,v],[1,ne],[2,B],[3,ee],[4,D],[5,M],[6,S],[7,F]]),ve=u.ulg_gpu_bind_group_create(oe,[[0,v],[1,P],[2,F],[3,C]]),ye=u.ulg_gpu_bind_group_create(se,[[0,v],[1,ne],[2,B],[3,M],[4,C],[5,S]]),be=u.ulg_gpu_bind_group_create(ce,[[0,v],[1,S],[2,I]]),xe=u.ulg_gpu_bind_group_create(le,[[0,v],[1,I],[2,L]]),Se=new ArrayBuffer(224),Z=new Uint32Array(Se),Q=new Float32Array(Se),Ce=!!t.preloadedSoa,we=!1,Te=!1,Ee=!1,De={backend:`eshkol-v2`,precision:l.precision,hasReadback:!1,activeCount:0,moltenCount:0,fracturedCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,momentumKgMS:[0,0,0]};function Oe(t){let n=Math.max(1e-6,Number(t)||1/60)/l.substeps;Z[0]=a,Z[1]=o,Z[2]=s,Z[3]=c,Z[4]=i,Z[5]=e.solidElemCount||0,Z[6]=0,Z[7]=0,Q[8]=e.mpmGrid.domainMinM[0],Q[9]=e.mpmGrid.domainMinM[1],Q[10]=e.mpmGrid.domainMinM[2],Q[11]=n,Q[12]=e.mpmGrid.dx,Q[13]=e.mpmGrid.dy,Q[14]=e.mpmGrid.dz,Q[15]=Number.isFinite(e.gravityY)?e.gravityY:-9.81,Q[16]=l.massRefKg,Q[17]=l.floorYM,Q[18]=l.muFriction,Q[19]=l.velDragS1,Q[27]=l.ambientTempK,Z[39]=z,u.ulg_gpu_arena_write(v,Se),we=!0}let ke=Math.max(1,Math.ceil(i/64)),Ae=Math.max(1,Math.ceil(c/64)),je=Math.max(ke,Ae),$=Math.max(1,Math.ceil(c/512)),Me=Math.max(1,Math.ceil(h/64)),Ne=Math.max(1,Math.ceil(a/4)),Pe=Math.max(1,Math.ceil(o/4)),Fe=Math.max(1,Math.ceil(s/4)),Ie=Object.freeze(Array.isArray(t.after)?[...t.after]:[]),Le=Object.freeze({id:`unified-mlsmpm-continuum`,lawNodeId:`law:unified-mlsmpm-continuum:eshkol-v2`,spatialAuthority:b.CANONICAL_SS_EPOCH,adapterMode:x.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`,`op-out:unified-mlsmpm-continuum`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`p_soa.vel_v0.w`,jLane:`p_soa.f0_j.w`}),conservedQuantities:Object.freeze([`mass`,`momentum`,`energy`]),validityDomain:Object.freeze({schroederChartAnchored:!0,zeroCasDeterministic:!0,precision:l.precision}),fallbackPolicy:y.DORMANT_SKIP,after:Ie,backend:`eshkol-v2`,precision:l.precision,handles:Object.freeze({pSoaH:S,gridOutH:C,activeMetaH:N,cellCornersH:F,metricsH:L,rt:u}),isActive:e=>!!(e&&e.hasMpm&&e.mpmCapacity>0),setParams(e={}){!e||typeof e!=`object`||(e.substeps!==void 0&&Number.isFinite(Number(e.substeps))&&(l.substeps=Math.max(1,Math.min(64,Math.trunc(Number(e.substeps))))),e.massRefKg!==void 0&&Number.isFinite(Number(e.massRefKg))&&(l.massRefKg=Math.max(1e-4,Number(e.massRefKg))),e.floorYM!==void 0&&Number.isFinite(Number(e.floorYM))&&(l.floorYM=Number(e.floorYM)),e.muFriction!==void 0&&Number.isFinite(Number(e.muFriction))&&(l.muFriction=Math.max(0,Number(e.muFriction))),e.velDragS1!==void 0&&Number.isFinite(Number(e.velDragS1))&&(l.velDragS1=Math.max(0,Number(e.velDragS1))),e.ambientTempK!==void 0&&Number.isFinite(Number(e.ambientTempK))&&(l.ambientTempK=Math.max(1.9,Number(e.ambientTempK))))},prepareStep(e,t){Te||Oe(t)},encodeStep(e,t,n,r={}){return Le.encode(e,t,n,r)},encode(e,t,n,{readTelemetry:r=!1}={}){if(Te||i<=0||t&&t.hasMpm===!1)return null;we||Oe(n);let a=u.ulg_gpu_encoder_wrap(e),o=[];!Ce&&H&&Y&&(o.push([H,Y,ke,1,1]),Ce=!0);for(let e=0;e<l.substeps;e+=1)o.push([W,de,je,1,1]),o.push([G,fe,ke,1,1]),o.push([K,pe,$,1,1]),o.push([q,X,1,1,1]),o.push([J,me,$,1,1]),o.push([re,he,ke,1,1]),o.push([ie,ge,Me,1,1]),o.push({indirect:!0,pipeH:ae,bgH:_e,indirectBufH:N,offsetBytes:0}),o.push([oe,ve,Ne,Pe,Fe]),o.push([se,ye,ke,1,1]);l.syncAosEachStep&&U&&ue&&o.push([U,ue,ke,1,1]);let s=u.ulg_gpu_arena_get(te),c=!!(r&&!Ee&&s.mapState===`unmapped`);return c&&(o.push([ce,be,_,1,1]),o.push([le,xe,1,1,1])),u.ulg_gpu_dispatch_pass(a,o,`ulg2-eshkol-mpm-v2-batch`),u.ulg_gpu_encoder_release(a),c?(Ee=!0,e.copyBufferToBuffer(u.ulg_gpu_arena_get(L),0,s,0,48),async()=>{try{if(Te)return De;if(await s.mapAsync(1),Te){try{s.unmap()}catch{}return De}let e=new Float32Array(s.getMappedRange().slice(0));return s.unmap(),De={backend:`eshkol-v2`,precision:l.precision,hasReadback:!0,activeCount:Math.round(e[0]),totalMassKg:e[1],kineticEnergyJ:e[2],maxTempK:e[3],momentumKgMS:[e[4],e[5],e[6]],moltenMassKg:e[7],moltenCount:Math.round(e[8]),fracturedCount:Math.round(e[9]),maxDamage:e[10],maxEqPlastic:e[11]},De}catch{try{s.mapState===`mapped`&&s.unmap()}catch{}return De}finally{Ee=!1}}):null},getTelemetry:()=>({...De}),dispose(){Te||(Te=!0,u.ulg_gpu_destroy_owned(f))}});return Le}function N({hub:e,world:t,wgslSource:n,options:r={}}){let i=M(t,{...r,hub:e,wgslSource:n}),a=`ulg2.eshkol.mlsmpm.step`;return e&&typeof e.registerResidentStageExecutor==`function`&&e.registerResidentStageExecutor(a,({encoder:e,dt:n,readTelemetry:r=!1})=>(i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r}))),{stageId:a,operator:i,runStage({encoder:e,dt:n,readTelemetry:r=!1}){return i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r})},dispose(){i.dispose()}}}const ee=Object.freeze({POINTS:`points`,AABB_BODIES:`aabb-bodies`,AABB_SUBS:`aabb-subs`}),P=Object.freeze({ALWAYS:0,POS_W_GT_ZERO:1,HYBRID_BODY_INTACT:2,WORKSHOP_BODY_INTACT:3,WORKSHOP_SUB_INTACT:4}),F=512*512,I=Object.freeze({COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),L=`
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
`,te=`
${L}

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
`,R=`
${L}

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
`,ne=`
${L}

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
`,z=`
${L}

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
`,B=new WeakMap;function V(e){let t=B.get(e);if(t)return t;let n=E(e,{label:`ulg-ss-dir-clear`,code:te,entryPoint:`ss_dir_clear_tiles`,bindings:[T(0,`uniform`),T(1,`read-only-storage`),T(2,`read-only-storage`),T(3,`storage`),T(4,`storage`)]}),r=E(e,{label:`ulg-ss-dir-count`,code:te,entryPoint:`ss_dir_count_entities`,bindings:[T(0,`uniform`),T(1,`read-only-storage`),T(2,`read-only-storage`),T(3,`storage`),T(4,`storage`)]}),i=[T(0,`uniform`),T(1,`read-only-storage`),T(2,`read-only-storage`),T(3,`storage`),T(4,`storage`),T(5,`storage`),T(6,`storage`)],a=E(e,{label:`ulg-ss-dir-scan-local`,code:R,entryPoint:`ss_dir_scan_local`,bindings:i}),o=E(e,{label:`ulg-ss-dir-scan-blocks`,code:R,entryPoint:`ss_dir_scan_blocks`,bindings:i}),s=E(e,{cacheKey:`ulg-ss-dir-scan-add-and-emit.v1`,label:`ulg-ss-dir-scan-add-and-emit`,code:ne,entryPoint:`ss_dir_scan_add_and_emit`,bindings:[T(0,`uniform`),T(1,`read-only-storage`),T(2,`storage`),T(3,`storage`),T(4,`read-only-storage`),T(5,`storage`),T(6,`storage`)]}),c=E(e,{label:`ulg-ss-dir-bin`,code:z,entryPoint:`ss_dir_bin_entities`,bindings:[T(0,`uniform`),T(1,`read-only-storage`),T(2,`read-only-storage`),T(3,`read-only-storage`),T(4,`storage`),T(5,`storage`)]}),l=Object.freeze({clearPipe:n,countPipe:r,scanLocalPipe:a,scanBlocksPipe:o,scanAddAndEmitPipe:s,binPipe:c});return B.set(e,l),l}function H({entityCapacity:e,maxMembers:t,tileDims:n,maxUniqueCells:r=null}={}){let i=Math.max(1,Math.trunc(Number(e)||1)),a=Math.max(i,Math.trunc(Number(t)||i)),o=Math.max(1,Math.trunc(Number(n?.[0])||1)),s=Math.max(1,Math.trunc(Number(n?.[1])||1)),c=Math.max(1,Math.trunc(Number(n?.[2])||1)),l=o*s*c;if(l>F)throw RangeError(`SchroederSpatialDirectory tile cell count (${o}x${s}x${c} = ${l}) exceeds 2-level Blelloch limit (${F})`);let u=Math.max(1,Math.min(l,Math.trunc(Number(r)||Math.min(l,a)))),d=48+u*5,f=d+(u+1),p=f+a,m=p+i,h=m+16,g=h+l;return Object.freeze({entityCapacity:i,maxMembers:a,maxUniqueCells:u,tileDims:Object.freeze([o,s,c]),tileCellCount:l,headerWords:48,keysOffsetWords:48,offsetsOffsetWords:d,membersOffsetWords:f,entityToCellOffsetWords:p,auxOffsetWords:m,tileLutOffsetWords:h,totalDirWords:g,totalDirBytes:Math.max(256,Math.ceil(g*4/16)*16)})}function U(e,{label:t=`ulg-ss-directory`,chart:n=null,chartId:i=0,level:o=0,domainMinM:s=[-2,0,-2],domainMaxM:c=[2,4,2],cellSizeM:l=.25,tileDims:u=null,entityBuf:d,auxBodiesBuf:f=null,entityCount:p=0,entityCapacity:m=null,entityStrideFloats:h=12,posFloatOffset:g=0,ingestionMode:_=ee.POINTS,activeFilter:v=P.ALWAYS,aabbPadM:y=0,radiusScale:x=1,bodyStrideFloats:S=32,maxMembers:C=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires a live WebGPU GPUDevice`);if(!d)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires an entityBuf GPUBuffer`);let w=_===ee.AABB_SUBS?2:+(_===ee.AABB_BODIES),T=Math.fround(Math.max(1e-4,Number(l)||.25)),E=[Number(s?.[0])||0,Number(s?.[1])||0,Number(s?.[2])||0],O=[Number(c?.[0])||E[0]+T,Number(c?.[1])||E[1]+T,Number(c?.[2])||E[2]+T],k=n||r({chartId:i,globalBaseLevel:0,localMinLevel:Math.min(0,Math.trunc(Number(o)||0)),localMaxLevel:Math.max(0,Math.trunc(Number(o)||0)),referenceSpacingM:T,localBaseSpacingM:T,originInParentUnits:E,label:`${t}-chart`}),A=[Number(k.originHi?.[0]??k.originInParentUnits?.[0]??E[0])+Number(k.originLo?.[0]??0),Number(k.originHi?.[1]??k.originInParentUnits?.[1]??E[1])+Number(k.originLo?.[1]??0),Number(k.originHi?.[2]??k.originInParentUnits?.[2]??E[2])+Number(k.originLo?.[2]??0)],j,M,N;for(Array.isArray(u)&&u.length===3?(j=Math.max(1,Math.trunc(Number(u[0])||1)),M=Math.max(1,Math.trunc(Number(u[1])||1)),N=Math.max(1,Math.trunc(Number(u[2])||1))):(j=Math.max(2,Math.ceil((O[0]-E[0])/T)),M=Math.max(2,Math.ceil((O[1]-E[1])/T)),N=Math.max(2,Math.ceil((O[2]-E[2])/T)));j*M*N>F;)if(j>=M&&j>=N&&j>2)j=Math.ceil(j*.5);else if(M>=N&&M>2)M=Math.ceil(M*.5);else if(N>2)N=Math.ceil(N*.5);else break;let L=[Math.floor((E[0]-A[0])/T),Math.floor((E[1]-A[1])/T),Math.floor((E[2]-A[2])/T)],te=Math.max(0,Math.trunc(Number(p)||0)),R=Math.max(1,te,Math.trunc(Number(m)||te)),ne=w===0?R:R*8,z=H({entityCapacity:R,maxMembers:C??ne,tileDims:[j,M,N]}),B=Math.max(16*1024*1024,Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024);if(z.totalDirBytes>B)throw RangeError(`SchroederSpatialDirectory buffer (${z.totalDirBytes} B) exceeds device maxStorageBufferBindingSize (${B} B)`);let U=Math.max(1,Math.ceil((z.tileCellCount+1)/512)),W=V(e),G=(n,r)=>e.createBuffer({label:`${t}-${n}`,size:Math.max(64,Math.ceil(r/16)*16),usage:I.STORAGE|I.COPY_SRC|I.COPY_DST}),K=e.createBuffer({label:`${t}-params`,size:160,usage:I.UNIFORM|I.COPY_DST}),q=G(`sse1-directory`,z.totalDirBytes),J=G(`tile-counts`,(z.tileCellCount+1)*4),re=G(`tile-nonempty`,(z.tileCellCount+1)*4),ie=G(`tile-offsets`,(z.tileCellCount+1)*4),ae=G(`tile-ranks`,(z.tileCellCount+1)*4),oe=G(`tile-cursors`,(z.tileCellCount+1)*4),se=G(`block-sums`,Math.max(512,U)*8),ce=f?null:G(`dummy-aux`,64),le=f||ce,Y=D(e,{layout:W.countPipe.bindGroupLayout,label:`${t}-bg-count`,entries:[{binding:0,resource:{buffer:K}},{binding:1,resource:{buffer:d}},{binding:2,resource:{buffer:le}},{binding:3,resource:{buffer:J}},{binding:4,resource:{buffer:re}}]}),ue=D(e,{layout:W.scanLocalPipe.bindGroupLayout,label:`${t}-bg-scan`,entries:[{binding:0,resource:{buffer:K}},{binding:1,resource:{buffer:J}},{binding:2,resource:{buffer:re}},{binding:3,resource:{buffer:ie}},{binding:4,resource:{buffer:ae}},{binding:5,resource:{buffer:se}},{binding:6,resource:{buffer:oe}}]}),de=D(e,{layout:W.scanAddAndEmitPipe.bindGroupLayout,label:`${t}-bg-scan-emit`,entries:[{binding:0,resource:{buffer:K}},{binding:1,resource:{buffer:J}},{binding:2,resource:{buffer:ie}},{binding:3,resource:{buffer:ae}},{binding:4,resource:{buffer:se}},{binding:5,resource:{buffer:oe}},{binding:6,resource:{buffer:q}}]}),fe=D(e,{layout:W.binPipe.bindGroupLayout,label:`${t}-bg-bin`,entries:[{binding:0,resource:{buffer:K}},{binding:1,resource:{buffer:d}},{binding:2,resource:{buffer:le}},{binding:3,resource:{buffer:ae}},{binding:4,resource:{buffer:oe}},{binding:5,resource:{buffer:q}}]}),pe=new ArrayBuffer(160),X=new Uint32Array(pe,0,28),me=new Int32Array(pe,0,28),he=new Float32Array(pe,112,8),ge=0,_e=te,ve=Number(y)||0,ye=T,be=[...A],xe=[...L],Se=!1;function Z(t={}){return t.entityCount!==void 0&&(_e=Math.max(0,Math.min(z.entityCapacity,Math.trunc(Number(t.entityCount)||0)))),t.aabbPadM!==void 0&&Number.isFinite(Number(t.aabbPadM))&&(ve=Math.max(0,Number(t.aabbPadM))),t.cellSizeM!==void 0&&Number(t.cellSizeM)>1e-4&&(ye=Math.fround(Number(t.cellSizeM))),Array.isArray(t.chartOrigin)&&t.chartOrigin.length===3&&(be=t.chartOrigin.map(e=>Number(e)||0)),Array.isArray(t.tileMin)&&t.tileMin.length===3&&(xe=t.tileMin.map(e=>Math.trunc(Number(e)||0))),ge=ge+1>>>0,ge===0&&(ge=1),X[0]=_e>>>0,X[1]=z.entityCapacity>>>0,X[2]=z.maxUniqueCells>>>0,X[3]=z.maxMembers>>>0,X[4]=j>>>0,X[5]=M>>>0,X[6]=N>>>0,X[7]=z.tileCellCount>>>0,me[8]=xe[0]|0,me[9]=xe[1]|0,me[10]=xe[2]|0,me[11]=Math.trunc(Number(o)||0)|0,X[12]=k.chartId>>>0,X[13]=ge>>>0,X[14]=w>>>0,X[15]=Math.trunc(Number(v)||0)>>>0,X[16]=Math.max(4,Math.trunc(Number(h)||12))>>>0,X[17]=Math.max(0,Math.trunc(Number(g)||0))>>>0,X[18]=z.keysOffsetWords>>>0,X[19]=z.offsetsOffsetWords>>>0,X[20]=z.membersOffsetWords>>>0,X[21]=z.entityToCellOffsetWords>>>0,X[22]=z.auxOffsetWords>>>0,X[23]=z.tileLutOffsetWords>>>0,X[24]=z.totalDirWords>>>0,X[25]=U>>>0,X[26]=0,X[27]=0,he[0]=be[0],he[1]=be[1],he[2]=be[2],he[3]=ye,he[4]=1/ye,he[5]=ve,he[6]=Number(x)||1,he[7]=Math.max(32,Math.trunc(Number(S)||32)),e.queue.writeBuffer(K,0,pe),ge}Z();let Q=Math.max(1,Math.ceil((z.tileCellCount+1)/64));function Ce(e,{entityCountOverride:t=null}={}){if(Se)return;let n=t===null?_e:Math.max(0,Math.min(z.entityCapacity,Math.trunc(Number(t)||0))),r=n>0?Math.ceil(n/64):0;e.setPipeline(W.clearPipe.pipeline),e.setBindGroup(0,Y),e.dispatchWorkgroups(Q),r>0&&(e.setPipeline(W.countPipe.pipeline),e.setBindGroup(0,Y),e.dispatchWorkgroups(r)),e.setPipeline(W.scanLocalPipe.pipeline),e.setBindGroup(0,ue),e.dispatchWorkgroups(U),U>1&&(e.setPipeline(W.scanBlocksPipe.pipeline),e.setBindGroup(0,ue),e.dispatchWorkgroups(1)),e.setPipeline(W.scanAddAndEmitPipe.pipeline),e.setBindGroup(0,de),e.dispatchWorkgroups(U),r>0&&(e.setPipeline(W.binPipe.pipeline),e.setBindGroup(0,fe),e.dispatchWorkgroups(r))}function we(e,n={}){if(Se)return;let r=e.beginComputePass({label:`${t}-build-sse1`});Ce(r,n),r.end()}let Te=[K,q,J,re,ie,ae,oe,se,...ce?[ce]:[]];return Object.freeze({schema:`peercompute.ulg.schroeder-spatial-directory-gpu.v1`,directoryAbiSchema:a,spatialAuthority:b.CANONICAL_SS_EPOCH,label:t,scaleChart:k,level:Math.trunc(Number(o)||0),layout:z,get cellSizeM(){return ye},get chartOrigin(){return Object.freeze([...be])},get tileMin(){return Object.freeze([...xe])},get generationId(){return ge},get directoryBuf(){return q},writeParams:Z,encodeBuildInPass:Ce,encodeBuild:we,dispose(){if(!Se){Se=!0;for(let e of Te)try{e.destroy()}catch{}}}})}const W={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256};function G(e,t={}){let n=e.device,r=t.wgslSource;if(!r||typeof r!=`string`)throw TypeError(`[ulg2-sse1-mpm] options.wgslSource (emitted by eshkol_emit_mpm_sse1_wgsl) is required`);let i=Math.max(1,Math.trunc(Number(e.mpmCapacity)||0)),a=Math.trunc(Number(e.mpmGrid?.nx)||0),o=Math.trunc(Number(e.mpmGrid?.ny)||0),s=Math.trunc(Number(e.mpmGrid?.nz)||0);if(a<8||o<8||s<8)throw RangeError(`[ulg2-sse1-mpm] Grid dims (${a}x${o}x${s}) must each be >= 8`);let c=a*o*s;if(!Number.isSafeInteger(c)||c>262144)throw RangeError(`[ulg2-sse1-mpm] nodeCount ${c} exceeds 262144`);let l=Number(e.mpmGrid.dx),u=Number(e.mpmGrid.dy),d=Number(e.mpmGrid.dz);if(!Number.isFinite(l)||l<=0||!Number.isFinite(u)||u<=0||!Number.isFinite(d)||d<=0)throw RangeError(`[ulg2-sse1-mpm] Grid spacing (${l}, ${u}, ${d}) must be finite and > 0`);if(Math.abs(u-l)>1e-6*l||Math.abs(d-l)>1e-6*l)throw RangeError(`[ulg2-sse1-mpm] SSE1 directory requires isotropic spacing dx===dy===dz (got ${l}, ${u}, ${d})`);let f=e.mpmGrid.domainMinM;if(!f||!Number.isFinite(f[0])||!Number.isFinite(f[1])||!Number.isFinite(f[2]))throw RangeError(`[ulg2-sse1-mpm] world.mpmGrid.domainMinM must contain 3 finite coordinates`);let p={substeps:Math.max(1,Math.min(64,Math.trunc(Number(t.substeps)||12))),massRefKg:Math.max(1e-6,Number(t.massRefKg)||1),floorYM:Number.isFinite(t.floorYM)?t.floorYM:f[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.35,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):0,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):293.15,repWeight:Number.isFinite(t.repWeight)?Math.max(1,t.repWeight):1,precision:t.precision===`sf64`?`sf64`:`f32`,syncAosEachStep:t.syncAosEachStep===!0,enableSparseBrickAtlas:t.enableSparseBrickAtlas!==!1,marchingCubesIsovalue:Number.isFinite(t.marchingCubesIsovalue)?t.marchingCubesIsovalue:.15},m=k(n,{hub:t.hub||null}),h=j(r),g=[],_=(e,t,n)=>{let r=m.ulg_gpu_arena_alloc(e,t,n);return g.push(r),r},v=null,S=null,C=null,w,T,E,D,O,A,M,N,F,I,L,te,R,ne,z,B,V,H,G,K,q,J,re,ie,ae,oe,se,ce,le,Y,ue,de,fe,pe,X,me,he,ge,_e,ve,ye=1,be=W.STORAGE|W.COPY_SRC|W.COPY_DST,xe=(a-2)*(o-2)*(s-2),Se=Math.min(xe,i),Z=p.precision===`sf64`?48:32,Q=Math.max(1,Math.ceil(i/256)),Ce=Math.ceil(a/8),we=Math.ceil(o/8),Te=Math.ceil(s/8),Ee=Ce*we*Te,De=Ee*512;try{w=_(224,W.UNIFORM|W.COPY_DST,`ulg2-sse1-params`),T=_(9*i*16,be,`ulg2-sse1-p-soa`),E=_(2*c*16,be,`ulg2-sse1-grid-out`),D=_(16,be|W.INDIRECT,`ulg2-sse1-active-meta`),O=_(Se*27*Z,be,`ulg2-sse1-cell-corners`),A=_(Q*3*16,be,`ulg2-sse1-red-partials`),M=_(48,W.STORAGE|W.COPY_SRC,`ulg2-sse1-metrics`),N=_(48,W.MAP_READ|W.COPY_DST,`ulg2-sse1-metrics-read`),F=_(Math.max(16,Ee*4),be,`ulg2-mc-brick-dir`),I=_(Ee*16*4,be,`ulg2-mc-active-brick-rows`),L=_(De*8*4,be,`ulg2-mc-atlas`),te=_(De*4,be,`ulg2-mc-cand-voxels`),R=_(16,be|W.INDIRECT,`ulg2-mc-cand-indirect`);let r=m.ulg_gpu_arena_get(T);v=U(n,{label:`${e.label||`ulg2`}-mpm-sse1-dir`,domainMinM:[f[0]+.5*l,f[1]+.5*u,f[2]+.5*d],domainMaxM:[f[0]+(a-1.5)*l,f[1]+(o-1.5)*u,f[2]+(s-1.5)*d],cellSizeM:l,tileDims:[a-2,o-2,s-2],entityBuf:r,entityCount:i,entityCapacity:i,entityStrideFloats:4,posFloatOffset:0,ingestionMode:ee.POINTS,activeFilter:P.POS_W_POSITIVE,maxMembers:i}),ne=m.ulg_gpu_arena_wrap(v.directoryBuf,`ssDir.directoryBuf`);let g=e.materialBuf||e.materialsBuf,y=m.ulg_gpu_arena_wrap(g,`world.materialBuf`);ye=Math.max(1,Math.floor((Number(g?.size)||128)/128));let b=m.ulg_gpu_arena_wrap(e.mpmMetaBuf,`world.mpmMetaBuf`),x=e.mpmParticlesBuf?m.ulg_gpu_arena_wrap(e.mpmParticlesBuf,`world.mpmParticlesBuf`):null;z=x?m.ulg_gpu_pipeline_compile(h.aos_soa_bridge,`mpm_import_aos`):null,B=x?m.ulg_gpu_pipeline_compile(h.soa_to_aos,`mpm_export_aos`):null,V=m.ulg_gpu_pipeline_compile(h.sse1_prep_indirect,`mpm_sse1_prep_indirect`),H=m.ulg_gpu_pipeline_compile(h.sse1_cell_sort,`mpm_sse1_cell_sort`),G=m.ulg_gpu_pipeline_compile(h.sse1_cell_reduce_p2g,`mpm_sse1_cell_reduce_p2g`),K=m.ulg_gpu_pipeline_compile(h.sse1_node_collect_update,`mpm_sse1_node_collect_update`),q=m.ulg_gpu_pipeline_compile(h.sse1_g2p_svd,`mpm_sse1_g2p_svd`),J=m.ulg_gpu_pipeline_compile(h.sparse_brick_clear,`mpm_brick_clear`),re=m.ulg_gpu_pipeline_compile(h.sparse_brick_mark,`mpm_brick_mark`),ie=m.ulg_gpu_pipeline_compile(h.sparse_brick_alloc,`mpm_brick_alloc`),ae=m.ulg_gpu_pipeline_compile(h.sparse_brick_pack,`mpm_brick_pack`),oe=m.ulg_gpu_pipeline_compile(h.reduce_pass1,`mpm_reduce_pass1`),se=m.ulg_gpu_pipeline_compile(h.reduce_pass2,`mpm_reduce_pass2`),ce=z?m.ulg_gpu_bind_group_create(z,[[0,w],[1,x],[2,T]]):null,le=B?m.ulg_gpu_bind_group_create(B,[[0,w],[1,T],[2,x]]):null,Y=m.ulg_gpu_bind_group_create(V,[[0,w],[1,ne],[2,D]]),ue=m.ulg_gpu_bind_group_create(H,[[0,w],[1,ne]]),de=m.ulg_gpu_bind_group_create(G,[[0,w],[1,y],[2,b],[3,ne],[4,T],[5,O]]),fe=m.ulg_gpu_bind_group_create(K,[[0,w],[1,ne],[2,O],[3,E]]),pe=m.ulg_gpu_bind_group_create(q,[[0,w],[1,y],[2,b],[3,ne],[4,E],[5,T]]),X=m.ulg_gpu_bind_group_create(J,[[1,F]]),me=m.ulg_gpu_bind_group_create(re,[[0,w],[1,E],[2,F]]),he=m.ulg_gpu_bind_group_create(ie,[[1,F],[2,I],[3,R]]),ge=m.ulg_gpu_bind_group_create(ae,[[0,w],[1,E],[2,F],[3,L],[4,te]]),_e=m.ulg_gpu_bind_group_create(oe,[[0,w],[1,T],[2,A]]),ve=m.ulg_gpu_bind_group_create(se,[[0,w],[1,A],[2,M]]),p.enableSparseBrickAtlas&&typeof t.createSparseBrickVolumeDescriptor==`function`&&typeof t.createSurfaceExtractor==`function`&&(C=t.createSparseBrickVolumeDescriptor({device:n,dims:[a,o,s],brickSize:8,directoryBuffer:m.ulg_gpu_arena_get(F),directoryOffset:0,directoryCount:Ee,directorySentinel:4294967295,activeBrickRowsBuffer:m.ulg_gpu_arena_get(I),activeBrickCount:Ee,activeBrickRowStrideU32:16,activeBrickAtlasCellOffsetLane:7,atlasBuffer:m.ulg_gpu_arena_get(L),atlasCellCount:De,atlasCellStrideFloats:8,atlasScalarLane:0,candidateVoxelIdsBuffer:m.ulg_gpu_arena_get(te),candidateVoxelCount:De,candidateDispatchIndirectBuffer:m.ulg_gpu_arena_get(R),candidateDispatchIndirectOffsetBytes:0,backgroundValue:0,label:`${e.label||`ulg2`}-mpm-sparse-brick-volume`}),S=t.createSurfaceExtractor({device:n,volume:C}))}catch(e){try{S?.dispose?.()}catch{}try{v?.dispose?.()}catch{}throw m.ulg_gpu_destroy_owned(g),e}let Oe=new ArrayBuffer(224),ke=new Uint32Array(Oe),Ae=new Float32Array(Oe),je=!!t.preloadedSoa,$=!1,Me=!0,Ne=NaN,Pe=NaN,Fe=!1,Ie=!1,Le=null,Re={backend:`eshkol-sse1-v2`,precision:p.precision,hasReadback:!1,activeCount:0,representedEntityCount:0,moltenCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,momentumKgMS:[0,0,0]};function ze(t){let n=Number.isFinite(t)&&t>0?t:1/60,r=Math.max(1e-7,n)/p.substeps;ke[0]=a,ke[1]=o,ke[2]=s,ke[3]=c,ke[4]=i,ke[5]=e.solidElemCount||0,ke[6]=0,ke[7]=0,Ae[8]=f[0],Ae[9]=f[1],Ae[10]=f[2],Ae[11]=r,Ae[12]=l,Ae[13]=u,Ae[14]=d,Ae[15]=Number.isFinite(e.gravityY)?e.gravityY:-9.81,Ae[16]=p.massRefKg,Ae[17]=p.floorYM,Ae[18]=p.muFriction,Ae[19]=p.velDragS1,Ae[27]=p.ambientTempK,ke[39]=ye,Ae[48]=p.repWeight,Ae[49]=0,m.ulg_gpu_arena_write(w,Oe),v.writeParams({entityCount:i}),$=!0,Me=!1,Ne=n,Pe=Ae[15]}let Be=Math.max(1,Math.ceil(i/64)),Ve=Math.max(1,Math.ceil(Se/64)),He=Math.max(1,Math.ceil(Ee/64)),Ue=Math.max(1,Math.ceil(a/4)),We=Math.max(1,Math.ceil(o/4)),Ge=Math.max(1,Math.ceil(s/4)),Ke=Ce*2,qe=we*2,Je=Te*2,Ye=Object.freeze(Array.isArray(t.after)?[...t.after]:[]),Xe=Object.freeze({id:t.id||`unified-mlsmpm-continuum`,lawNodeId:`law:unified-mlsmpm-continuum:eshkol-sse1-v2`,spatialAuthority:b.CANONICAL_SS_EPOCH,adapterMode:x.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`,`op-out:unified-mlsmpm-continuum`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`p_soa.vel_v0.w`,jLane:`p_soa.f0_j.w`}),conservedQuantities:Object.freeze([`mass`,`momentum`,`energy`]),validityDomain:Object.freeze({schroederChartAnchored:!0,sse1Native:!0,zeroCasDeterministic:!0,precision:p.precision,repWeight:p.repWeight}),fallbackPolicy:y.DORMANT_SKIP,after:Ye,backend:`eshkol-sse1-v2`,precision:p.precision,handles:Object.freeze({pSoaH:T,gridOutH:E,activeMetaH:D,cellCornersH:O,metricsH:M,brickDirH:F,activeBrickRowsH:I,atlasH:L,candVoxelsH:te,candIndirectH:R,ssDir:v,rt:m}),isActive:e=>!!(e&&e.hasMpm&&e.mpmCapacity>0),setParams(e={}){if(!(!e||typeof e!=`object`)){if(e.substeps!==void 0){let t=Number(e.substeps);if(!Number.isFinite(t)||t<1)throw RangeError(`[ulg2-sse1-mpm] Invalid substeps: ${e.substeps}`);p.substeps=Math.max(1,Math.min(64,Math.trunc(t))),Me=!0}if(e.repWeight!==void 0){let t=Number(e.repWeight);if(!Number.isFinite(t)||t<1)throw RangeError(`[ulg2-sse1-mpm] Invalid repWeight: ${e.repWeight}`);p.repWeight=t,Me=!0}if(e.marchingCubesIsovalue!==void 0){let t=Number(e.marchingCubesIsovalue);if(!Number.isFinite(t))throw RangeError(`[ulg2-sse1-mpm] Invalid marchingCubesIsovalue: ${e.marchingCubesIsovalue}`);p.marchingCubesIsovalue=t}if(e.massRefKg!==void 0){let t=Number(e.massRefKg);if(!Number.isFinite(t)||t<=0)throw RangeError(`[ulg2-sse1-mpm] Invalid massRefKg: ${e.massRefKg}`);p.massRefKg=Math.max(1e-6,t),Me=!0}if(e.ambientTempK!==void 0){let t=Number(e.ambientTempK);Number.isFinite(t)&&t>=1.9&&(p.ambientTempK=t,Me=!0)}e.floorYM!==void 0&&Number.isFinite(Number(e.floorYM))&&(p.floorYM=Number(e.floorYM),Me=!0),e.muFriction!==void 0&&Number.isFinite(Number(e.muFriction))&&(p.muFriction=Math.max(0,Number(e.muFriction)),Me=!0),e.velDragS1!==void 0&&Number.isFinite(Number(e.velDragS1))&&(p.velDragS1=Math.max(0,Number(e.velDragS1)),Me=!0)}},markAosDirty(){je=!1},prepareStep(e,t){Fe||ze(t)},encodeStep(e,t,n,r={}){return Xe.encode(e,t,n,r)},encode(t,n,r,{readTelemetry:a=!1,extractSurface:o=!1,preBurstHook:s=null,preP2gSubstepHook:c=null,postSubstepHook:l=null,postBurstHook:u=null}={}){if(Fe||i<=0||n&&n.hasMpm===!1)return null;let d=Number.isFinite(r)&&r>0?r:1/60,f=Number.isFinite(n?.gravityY)?n.gravityY:Number.isFinite(e.gravityY)?e.gravityY:-9.81;n&&Number.isFinite(n.gravityY)&&n.gravityY!==e.gravityY&&(e.gravityY=n.gravityY),(!$||Me||d!==Ne||f!==Pe)&&ze(d);let h=t.beginComputePass({label:`ulg2-eshkol-sse1-mpm-pass`});typeof s==`function`&&s(h,d),!je&&z&&ce&&(h.setPipeline(m.ulg_gpu_pipeline_get(z)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(ce)),h.dispatchWorkgroups(Be),je=!0);let g=m.ulg_gpu_arena_get(D),_=Math.max(1e-7,d)/p.substeps;for(let e=0;e<p.substeps;e+=1)v.encodeBuildInPass(h,{entityCountOverride:i}),h.setPipeline(m.ulg_gpu_pipeline_get(V)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(Y)),h.dispatchWorkgroups(1),h.setPipeline(m.ulg_gpu_pipeline_get(H)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(ue)),h.dispatchWorkgroups(Ve),typeof c==`function`&&c(h,_,e),h.setPipeline(m.ulg_gpu_pipeline_get(G)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(de)),h.dispatchWorkgroupsIndirect(g,0),h.setPipeline(m.ulg_gpu_pipeline_get(K)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(fe)),h.dispatchWorkgroups(Ue,We,Ge),h.setPipeline(m.ulg_gpu_pipeline_get(q)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(pe)),h.dispatchWorkgroups(Be),typeof l==`function`&&l(h,_,e);p.syncAosEachStep&&B&&le&&(h.setPipeline(m.ulg_gpu_pipeline_get(B)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(le)),h.dispatchWorkgroups(Be)),typeof u==`function`&&u(h,d),p.enableSparseBrickAtlas&&(o||S)&&(h.setPipeline(m.ulg_gpu_pipeline_get(J)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(X)),h.dispatchWorkgroups(He),h.setPipeline(m.ulg_gpu_pipeline_get(re)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(me)),h.dispatchWorkgroups(Ue,We,Ge),h.setPipeline(m.ulg_gpu_pipeline_get(ie)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(he)),h.dispatchWorkgroups(1),h.setPipeline(m.ulg_gpu_pipeline_get(ae)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(ge)),h.dispatchWorkgroups(Ke,qe,Je));let y=m.ulg_gpu_arena_get(N),b=!!(a&&!Ie&&y.mapState===`unmapped`);return b&&(h.setPipeline(m.ulg_gpu_pipeline_get(oe)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(_e)),h.dispatchWorkgroups(Q),h.setPipeline(m.ulg_gpu_pipeline_get(se)),h.setBindGroup(0,m.ulg_gpu_bind_group_get(ve)),h.dispatchWorkgroups(1)),h.end(),b?(Ie=!0,t.copyBufferToBuffer(m.ulg_gpu_arena_get(M),0,y,0,48),async()=>{try{if(Fe)return Re;if(await y.mapAsync(1),Fe){try{y.unmap()}catch{}return Re}let e=new Float32Array(y.getMappedRange().slice(0));return y.unmap(),Re={backend:`eshkol-sse1-v2`,precision:p.precision,hasReadback:!0,activeCount:Math.round(e[0]),totalMassKg:e[1],kineticEnergyJ:e[2],maxTempK:e[3],momentumKgMS:[e[4],e[5],e[6]],moltenMassKg:e[7],moltenCount:Math.round(e[8]),representedEntityCount:Math.round(e[9]),maxDamage:e[10],maxEqPlastic:e[11]},Re}catch{try{y.mapState===`mapped`&&y.unmap()}catch{}return Re}finally{Ie=!1}}):null},async encodeSparseSurfaceInEncoder(e,{isovalue:t=p.marchingCubesIsovalue,vertexRowsBudget:n=131072}={}){return Fe||!S?null:(Le=await S.extractSurface({isovalue:t,ownsBuffer:!0,readbackMode:`no-full-readback`,vertexRowsBudget:n,commandEncoder:e}),Le)},getLastSurfaceExecution:()=>Le,getTelemetry:()=>({...Re}),dispose(){if(!Fe){Fe=!0;try{S?.dispose?.()}catch{}try{v.dispose()}catch{}m.ulg_gpu_destroy_owned(g)}}});return Xe}function K({hub:e,world:t,wgslSource:n,options:r={}}){let i=G(t,{...r,hub:e,wgslSource:n}),a=`ulg2.eshkol.sse1.mlsmpm.step`;return e&&typeof e.registerResidentStageExecutor==`function`&&e.registerResidentStageExecutor(a,({encoder:e,dt:n,readTelemetry:r=!1,extractSurface:a=!1})=>(i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r,extractSurface:a}))),{stageId:a,operator:i,async stepWithSurface({encoder:e,dt:n,readTelemetry:r=!1,extractSurface:a=!0}){return i.prepareStep(t,n),{readFn:i.encodeStep(e,t,n,{readTelemetry:r,extractSurface:a}),surfExec:a?await i.encodeSparseSurfaceInEncoder(e):null}},dispose(){if(e&&typeof e.unregisterResidentStageExecutor==`function`)try{e.unregisterResidentStageExecutor(a)}catch{}i.dispose()}}}const q=new Map;function J(e,t,{target:n=`sse1`,precision:r=`f32`}={}){if(!e||typeof e.ccall!=`function`)throw TypeError(`[ulg2-canonical-mpm] Expected initialized ulg_mpm_emitter WASM module`);if(typeof t!=`string`||t.trim().length===0)throw TypeError(`[ulg2-canonical-mpm] Non-empty .esk source is required`);let i=+(r===`sf64`),a=n===`standalone`?`eshkol_mpm_compile_esk_to_wgsl_alloc`:`eshkol_mpm_compile_esk_to_sse1_wgsl_alloc`,o=`${a}:${i}:${t}`,s=q.get(o);if(s)return s;let c=e.ccall(a,`number`,[`string`,`number`],[t,i]);if(!c)throw Error(`[ulg2-canonical-mpm] Fail-closed .esk compilation rejected (${a}, sf64=${i})`);let l;try{l=e.UTF8ToString(c)}finally{e._free(c)}return q.set(o,l),l}function re(e,t={}){let n=t.mode===`standalone`?`standalone`:`sse1`,r=t.wgslSource||(t.emitterMod&&t.eskSource?J(t.emitterMod,t.eskSource,{target:n,precision:t.precision===`sf64`?`sf64`:`f32`}):null);if(!r)throw TypeError(`[ulg2-canonical-mpm] Supply either wgslSource or { emitterMod, eskSource }`);if(n===`standalone`){if(t.repWeight!==void 0&&Number(t.repWeight)>1)throw RangeError(`[ulg2-canonical-mpm] standalone mode does not support repWeight > 1; use mode="sse1"`);return t.hub?N({hub:t.hub,world:e,wgslSource:r,options:t}).operator:M(e,{...t,wgslSource:r})}return t.hub?K({hub:t.hub,world:e,wgslSource:r,options:t}).operator:G(e,{...t,wgslSource:r})}const ie=8.314462618,ae=v(),oe=Object.freeze(Object.assign(Object.create(null),{water:`H2O`,ice:`H2O`,steam:`H2O`,h2o:`H2O`,iron:`Fe`,fe:`Fe`,sodium:`Na`,na:`Na`,cesium:`Cs`,cs:`Cs`,fluorine:`F2`,f:`F2`,f2:`F2`,chlorine:`Cl2`,cl:`Cl2`,cl2:`Cl2`,hydrogen:`H2`,h:`H2`,h2:`H2`,oxygen:`O2`,o:`O2`,o2:`O2`,nitrogen:`N2`,n:`N2`,n2:`N2`,air:`N2`,"room-air":`N2`,"dry-air":`N2`,"humid-air":`N2`,"ambient-air":`N2`,naoh:`NaOH`,hona:`NaOH`,csf:`CsF`,fcs:`CsF`,calcium:`Ca`,ca:`Ca`,cacl2:`CaCl2`,potassium:`K`,k:`K`,koh:`KOH`,lithium:`Li`,li:`Li`,lioh:`LiOH`,aluminum:`Al`,aluminium:`Al`,al:`Al`,al2o3:`Al2O3`,fe2o3:`Fe2O3`,copper:`Cu`,cu:`Cu`,gold:`Au`,au:`Au`,sulfur:`S`,s:`S`,fes:`FeS`,carbon:`C`,c:`C`,co2:`CO2`,methane:`CH4`,ch4:`CH4`,argon:`Ar`,ar:`Ar`,helium:`He`,he:`He`,bromine:`Br2`,br:`Br2`,br2:`Br2`,iodine:`I2`,i:`I2`,i2:`I2`,mercury:`Hg`,hg:`Hg`,cobalt:`Co`,co:`Co`,magnesium:`Mg`,mg:`Mg`,zinc:`Zn`,zn:`Zn`,silver:`Ag`,ag:`Ag`,tungsten:`W`,w:`W`,titanium:`Ti`,ti:`Ti`,gallium:`Ga`,ga:`Ga`,tin:`Sn`,sn:`Sn`,lead:`Pb`,pb:`Pb`})),se=new Set([`air`,`room-air`,`dry-air`,`humid-air`,`ambient-air`]);function ce(e){let t=String(e||``).trim().toLowerCase();return se.has(t)||t.startsWith(`air~`)}const le=Object.freeze({"active-metal-water-hydroxide":Object.freeze({eaBaseK:2100,preExpS1:1400,bepAlpha:0,etBeta:0}),"acid-base-neutralization":Object.freeze({eaBaseK:2200,preExpS1:800,bepAlpha:0,etBeta:0}),"metal-acid-displacement":Object.freeze({eaBaseK:2400,preExpS1:600,bepAlpha:0,etBeta:0}),"binary-ionic-synthesis":Object.freeze({eaBaseK:8500,preExpS1:2200,bepAlpha:.08,etBeta:2200}),"binary-covalent-synthesis":Object.freeze({eaBaseK:7600,preExpS1:5e4,bepAlpha:.06,etBeta:1400}),"fuel-and-hydrocarbon-combustion":Object.freeze({eaBaseK:9400,preExpS1:1e8,bepAlpha:.04,etBeta:0}),"metal-oxide-redox-displacement":Object.freeze({eaBaseK:9800,preExpS1:18e5,bepAlpha:0,etBeta:0}),"high-temp-gasification-and-nox":Object.freeze({eaBaseK:13200,preExpS1:1e6,bepAlpha:.02,etBeta:0})});function Y(e,t){let n=Number(e);return Number.isFinite(n)&&n>0?n:t}function ue(e,t){let n=Number(e);return Number.isFinite(n)&&n>=0?n:t}function de(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t^=i,t=Math.imul(t,16777619)>>>0,n^=i+r&255,n=Math.imul(n,2246822507)>>>0}return`${(t>>>0).toString(16).padStart(8,`0`)}${(n>>>0).toString(16).padStart(8,`0`)}`}function fe(e){let t=String(e||``).trim();if(!t)return``;let n=t.toLowerCase();if(Object.hasOwn(oe,n))return oe[n];if(n.startsWith(`air~`))return`N2`;try{let e=c(t);if(e&&e.elementCount>0)return e.formula}catch{}return t}function pe(e){let t=fe(e);if(!t)return null;try{let e=c(t);if(e&&e.elementCount>0)return e}catch{}return null}function X(e,t){if(!Array.isArray(e))return null;let n=String(t).toLowerCase();return e.find(e=>String(e?.name||``).toLowerCase()===n)||null}function me(e){let t=e?.temperatureRangeK||e?.temperatureRange;return Array.isArray(t)&&t.length>=2&&Number.isFinite(Number(t[1]))?Number(t[1]):NaN}function he(e){let t=new Map;if(!e?.metadata||!e?.records)return t;let n=Number(e.recordStrideFloats)||12,r=e.records;for(let i of e.metadata){let e=String(i?.material||``).trim();if(!e)continue;let a=Object.create(null),o=Number(i.phaseOffset)||0,s=Array.isArray(i.phaseNames)?i.phaseNames:[];for(let e=0;e<s.length;e+=1){let t=(o+e)*n;t+11>=r.length||(a[String(s[e]).toLowerCase()]={materialId:r[t+0],phaseId:r[t+1],densityKgPerM3:r[t+2],bulkModulusPa:r[t+3],shearModulusPa:r[t+4],lameLambdaPa:r[t+5],soundSpeedMPerS:r[t+6],eosModelId:r[t+7],solidFlag:r[t+8],dynamicViscosityPaS:r[t+10],surfaceTensionNPerM:r[t+11]})}t.set(e.toLowerCase(),{material:e,materialId:Number(i.materialId)||S(e),phases:a})}return t}function ge(e){let t=new Map;if(!e)return t;let n=Array.isArray(e.materials)?e.materials:Array.isArray(e.metadata)?e.metadata:[];for(let e of n){let n=String(e?.material||e?.key||e?.formula||``).trim();n&&t.set(n.toLowerCase(),e)}return t}function _e(e){let t=pe(e);if(!t||!t.atomCounts)return null;let n=Object.keys(t.atomCounts).map(e=>Number(e)).filter(e=>Number.isFinite(e)&&e>0);if(n.length!==1)return null;let r=g(n[0]),i=Number(r?.atlas?.electromagnetic?.workFunctionEv);return Number.isFinite(i)&&i>0?i:null}function ve(e,t,n=293.15){return n>=t?C.gas:n>=e?C.liquid:C.solid}function ye(e,{studioMaterialKey:t=null,studioMaterialId:n=null,mechTableEntry:r=null,thermalTableEntry:i=null,refTempK:a=293.15}={}){let o=fe(e),c=String(t||e||o).trim(),d=pe(o),p=null;p=d&&d.elementCount===1&&g(Number(Object.keys(d.atomCounts)[0]))||g(o);let _=p?.bank||null,v=_?.phases||[],y=s(o)||s(c)||null,b=y?.phases||[],x=p?.symbol||p?.bank?.symbol||null,w=!y&&d&&d.elementCount===1&&x?x:o,T=null;try{T=h(w)}catch{try{T=h(o)}catch{try{T=h(c)}catch{T=null}}}let E=d?Y(u(d.atomCounts),Y(T?.molarMassKgMol,.02897)):Y(T?.molarMassKgMol,Y((_?.atomicMassU||0)*.001,.02897)),D=ie/Math.max(1e-4,E),O=X(v,`solid`),k=X(v,`liquid`),A=X(v,`gas`),j=me(k),M=!!(k&&Number.isFinite(j)&&j>0&&j<1e5||!k&&A),N=X(b,`solid`)||(M?O:null),ee=X(b,`liquid`)||(M?k:null),P=X(b,`gas`)||A,F=o===`H2O`?l(`h2o`,a):null,I=Y(me(N),NaN),L=Y(me(ee),NaN),te=Number.isFinite(L)&&L<1e5?L:NaN,R=Y(i?.meltingPointK??i?.tMeltK,Y(I,Y(F?.tMeltK,Y(T?.meltTempK,273.15)))),ne=Math.max(R+4,Y(i?.boilingPointK??i?.tBoilK,Y(te,Y(F?.tBoilK,Y(T?.boilTempK,R+100))))),z=ve(R,ne,a),B=z===C.gas,V=z===C.liquid,H=r?.phases?.solid||null,U=r?.phases?.liquid||null,W=r?.phases?.gas||null,G=Y(H?.densityKgPerM3,Y(N?.densityKgPerM3,Y(T?.rhoSolid,1e3))),K=Y(U?.densityKgPerM3,Y(ee?.densityKgPerM3,Y(F?.densityKgM3,Y(T?.rhoLiquid,G*.92)))),q=101325/(D*Math.max(ne,a)),J=Y(W?.densityKgPerM3,Y(P?.densityKgPerM3,Math.max(.05,q))),re=B?J:V?K:G,oe=Y(H?.bulkModulusPa,Y(N?.bulkModulusPa,Y(T?.bulkModulusPa,22e8))),se=Y(U?.bulkModulusPa,Y(ee?.bulkModulusPa,o===`H2O`?Y(T?.bulkModulusPa,57e8)*.38:Math.max(1e8,oe*.35))),ce=Math.max(101325,J*D*Math.max(ne,a)*1.4),le=B?ce:V?se:oe,de=B||V?0:ue(H?.shearModulusPa,ue(N?.shearModulusPa,ue(T?.shearModulusPa,1e9))),he=B||V?0:Y((T?.yieldMPa||0)*1e6,Math.max(1e6,de*.004)),ge=Y(N?.heatCapacityJPerKgK,Y(T?.cpJKgK,Math.max(120,3*ie/Math.max(1e-4,E)))),_e=Y(ee?.heatCapacityJPerKgK,Y(F?.cpJPerKgK,ge*1.08)),ye=d?Object.values(d.atomCounts).reduce((e,t)=>e+t,0):2,be=ye<=1?2.5:ye===2?3.5:4,xe=Y(P?.heatCapacityJPerKgK,Math.max(250,be*D)),Se=B?xe:V?_e:ge,Z=Y(N?.thermalConductivityWPerMK,Y(T?.thermalCondWMK,2)),Q=Y(ee?.thermalConductivityWPerMK,Math.max(.15,Z*.35)),Ce=Y(P?.thermalConductivityWPerMK,.04),we=B?Ce:V?Q:Z,Te=Y(i?.latentHeatFusionJPerKg,Y(T?.latentHeatFusionJKg,Math.max(1e4,1.15*ie*R/Math.max(1e-4,E)))),Ee=Y(i?.latentHeatVaporizationJPerKg,Y(o===`H2O`?F?.latentHeatVapJPerKg??ae?.hFgRefJKg:NaN,Y(T?.latentHeatVapJKg,Math.max(5e4,10.5*ie*ne/Math.max(1e-4,E))))),De=Y(U?.dynamicViscosityPaS??W?.dynamicViscosityPaS??ee?.dynamicViscosityPaS,B?2e-5:.001),Oe=+(!B&&!V&&de>0),ke=Array.isArray(T?.albedoLinear)&&T.albedoLinear.length===3?T.albedoLinear:[.55,.58,.62],Ae=Array.isArray(T?.f0Rgb)&&T.f0Rgb.length===3?T.f0Rgb:[.04,.04,.04],je=Number.isFinite(T?.metallic)?T.metallic:Oe>.5?.8:0,$=Number.isFinite(T?.roughness)?T.roughness:Oe>.5?.35:.08,Me=f(d&&d.elementCount===1&&x&&!f(o)?x:f(o)?o:c)||f(c)||(d&&d.elementCount===1&&x?f(x):null),Ne=Me?m(Me):Object.freeze([]),Pe=Number.isFinite(Number(n))&&Number(n)>0?Number(n):r?.materialId||S(c);return Object.freeze({key:c,formula:o,opticalMaterialId:Pe,defaultPhaseId:z,isAmbientGas:B,isAmbientLiquid:V,rho0:re,rhoSolid:G,rhoLiq:K,rhoGas:J,kBulkPa:le,gShearPa:de,yieldPa:he,tMeltK:R,tBoilK:ne,cpActive:Se,cpSolid:ge,cpLiq:_e,cpGas:xe,kThActive:we,dhFus:Te,dhVap:Ee,viscPaS:De,solidFlag:Oe,molarMassKgMol:E,rSpecGas:D,albedoLinear:Object.freeze([...ke]),f0Rgb:Object.freeze([...Ae]),metallic:je,roughness:$,polytopeRecord:Me,polytopes:Ne,polytopeAccuracyTier:Me?.accuracyTier||`tier-3-theoretical-envelope`,polytopeAvailable:Ne.length>0})}function be(e){let t=_({equation:e.equation,reactants:e.reactants,products:e.products});if(t&&Number.isFinite(t.reactionEnthalpyJPerBalancedEquation))return{dHJPerEq:t.reactionEnthalpyJPerBalancedEquation,source:t.model||`nist-janaf`};if(e.familyId===`fuel-and-hydrocarbon-combustion`&&e.reactants?.length===2){let t=e.reactants.find(e=>e.formula!==`O2`),n=t?pe(t.formula):null,r=Number(n?.atomCounts?.[6])||0,i=Number(n?.atomCounts?.[1])||0,a=p(`CO2`),o=p(`H2O`,`gas`),s=p(`CH4`);if(n?.elementCount===2&&r>=1&&i===2*r+2&&a&&o&&s){let e=s.standardFormationEnthalpyJPerMol+(r-1)*-20630,n=r*a.standardFormationEnthalpyJPerMol+.5*i*o.standardFormationEnthalpyJPerMol-e;if(Number.isFinite(n)&&n<0)return{dHJPerEq:n*t.coefficient,source:`nist-janaf-alkane-homologous-series`}}}let n=Number(e?.energetics?.reactionEnthalpyJPerBalancedEquation);if(Number.isFinite(n)){let t=String(e?.energetics?.model||`gate2-candidate-energetics`);return Array.isArray(e?.reactants)&&e.reactants.some(e=>fe(e?.formula)===`N2`)&&t.startsWith(`heuristic-`)?null:{dHJPerEq:n,source:t}}return null}function xe(e,t,n,r){let i=le[e.familyId]||{eaBaseK:9500,preExpS1:1e5,bepAlpha:.04,etBeta:0},a=i.eaBaseK;if(i.bepAlpha>0&&r<0&&(a-=i.bepAlpha*(-r/ie)),i.etBeta>0){let e=_e(t),r=_e(n);if(e!=null&&r!=null){let t=Math.abs(e-r);t>.8&&(a-=i.etBeta*(t-.8))}}return a=Math.max(900,Math.min(18e3,a)),{eaOverRK:a,preExpS1:i.preExpS1}}function Se({materialKeys:e=null,mechanicsMaterialTable:n=null,thermalMaterialTable:r=null,enableReactions:i=!0,refTempK:a=293.15}={}){let o=he(n),s=ge(r),c=[],l=new Set,f=new Set,p=(e,t=null)=>{let n=String(e||``).trim();if(!n)return;let r=fe(n);if(!r)return;let i=Number.isFinite(Number(t))&&Number(t)>0?Number(t):S(n),a=r.toLowerCase(),o=`${a}|${i}`;l.has(o)||t==null&&f.has(a)&&n.toLowerCase()===a||(l.add(o),f.add(a),c.push({rawKey:n,formula:r,studioMaterialId:i,isMixtureBackground:ce(n)}))};if(n?.metadata?.length)for(let e of n.metadata)p(e.material,e.materialId);if(Array.isArray(e))for(let t of e)typeof t==`string`?p(t):t&&typeof t==`object`&&p(t.material||t.key||t.formula,t.materialId);c.length===0&&p(`H2O`);let m=[];if(i&&c.length>=2){let e=c.length,t=new Set;for(let n=0;n<e;n+=1)if(!c[n].isMixtureBackground)for(let r=n+1;r<e;r+=1){if(c[r].isMixtureBackground)continue;let e=c[n].formula,i=c[r].formula;if(!e||!i||e===i||!pe(e)||!pe(i))continue;let a=e<i?`${e}|${i}`:`${i}|${e}`;if(t.has(a))continue;t.add(a);let o=null;try{o=d(e,i,{includeHighTempGasification:!1})}catch{continue}let s=(o?.candidates||[]).find(e=>e?.atomBalance?.balanced);if(!s)continue;let l=be(s);if(!(!l||!(l.dHJPerEq<-1e4))){m.push({idxA:n,idxB:r,fA:e,fB:i,cand:s,enth:l});for(let e of s.products||[])e?.formula&&c.length<16&&p(e.formula)}}}let h=[],g=new Map;for(let e=0;e<c.length&&e<16;e+=1){let t=c[e],n=o.get(t.rawKey.toLowerCase())||o.get(t.formula.toLowerCase())||null,r=s.get(t.rawKey.toLowerCase())||s.get(t.formula.toLowerCase())||null,i=ye(t.formula,{studioMaterialKey:t.rawKey,studioMaterialId:t.studioMaterialId,mechTableEntry:n,thermalTableEntry:r,refTempK:a});h.push(i);let l=i.formula.toLowerCase();(!g.has(l)||!t.isMixtureBackground)&&g.set(l,e)}let _=h.length,v=new Float32Array(_*32),y=new Uint32Array(Math.max(1,_)*4);for(let e=0;e<_;e+=1){let t=h[e],n=e*32;v[n+0]=t.rho0,v[n+1]=t.kBulkPa,v[n+2]=t.gShearPa,v[n+3]=t.yieldPa,v[n+4]=t.tMeltK,v[n+5]=t.tBoilK,v[n+6]=t.cpActive,v[n+7]=t.kThActive,v[n+8]=t.dhFus,v[n+9]=t.dhVap,v[n+10]=t.viscPaS,v[n+11]=t.solidFlag,v[n+12]=t.rhoSolid,v[n+13]=t.rhoLiq,v[n+14]=t.rhoGas,v[n+15]=t.cpSolid,v[n+16]=t.molarMassKgMol,v[n+17]=t.rSpecGas,v[n+18]=t.cpLiq,v[n+19]=t.cpGas,v[n+20]=t.opticalMaterialId,v[n+21]=t.defaultPhaseId,v[n+22]=+!!t.polytopeAvailable,v[n+23]=0,v[n+24]=t.albedoLinear[0],v[n+25]=t.albedoLinear[1],v[n+26]=t.albedoLinear[2],v[n+27]=t.metallic,v[n+28]=t.f0Rgb[0],v[n+29]=t.f0Rgb[1],v[n+30]=t.f0Rgb[2],v[n+31]=t.roughness;let r=e*4;y[r+0]=t.opticalMaterialId>>>0,y[r+1]=e>>>0,y[r+2]=t.defaultPhaseId>>>0,y[r+3]=!!t.isAmbientGas|(t.polytopeAvailable?2:0)}let b=t(h.map((e,t)=>({materialId:t,materialKey:e.formula,accuracyTier:e.polytopeAccuracyTier,polytopes:e.polytopes}))),x=[];for(let e of m){if(x.length>=32)break;let{idxA:t,idxB:n,fA:r,fB:i,cand:a,enth:o}=e,s=a.reactants.find(e=>fe(e.formula).toLowerCase()===r.toLowerCase()),c=a.reactants.find(e=>fe(e.formula).toLowerCase()===i.toLowerCase());if(!s||!c)continue;let l=s.coefficient*Math.max(1e-4,u(s.atomCounts)),d=c.coefficient*Math.max(1e-4,u(c.atomCounts)),f=l+d;if(!(f>0))continue;let p=4294967295,m=4294967295,_=0,v=0;for(let e of a.products||[]){let t=fe(e.formula),n=e.coefficient*Math.max(1e-4,u(e.atomCounts)),r=g.has(t.toLowerCase())?g.get(t.toLowerCase()):4294967295,i=r===4294967295?null:h[r];i&&i.isAmbientGas?(_+=n,m===4294967295&&r!==4294967295&&(m=r)):(v+=n,p===4294967295&&r!==4294967295&&(p=r))}let y=Math.max(1e-9,_+v),b=_/y,S=1-b,C=Math.max(0,-o.dHJPerEq/f),w=xe(a,r,i,o.dHJPerEq);x.push(Object.freeze({matA:t,matB:n,prodCondIdx:p,prodGasIdx:m,stoichRatioBPerA:d/l,qRxnJKgTot:C,gasMassFrac:b,condMassFrac:S,eaOverRK:w.eaOverRK,preExpS1:w.preExpS1,mReactTotKgPerEq:f,dHJPerEq:o.dHJPerEq,equation:a.equation,familyId:a.familyId,enthalpySource:o.source}))}let C=new ArrayBuffer(Math.max(1,x.length)*48),w=new Uint32Array(C),T=new Float32Array(C);for(let e=0;e<x.length;e+=1){let t=x[e],n=e*12;w[n+0]=t.matA>>>0,w[n+1]=t.matB>>>0,w[n+2]=t.prodCondIdx>>>0,w[n+3]=t.prodGasIdx>>>0,T[n+4]=t.stoichRatioBPerA,T[n+5]=t.qRxnJKgTot,T[n+6]=t.gasMassFrac,T[n+7]=t.condMassFrac,T[n+8]=t.eaOverRK,T[n+9]=t.preExpS1,T[n+10]=t.mReactTotKgPerEq,T[n+11]=Math.abs(t.dHJPerEq)}let E=de(JSON.stringify({mats:h.map(e=>[e.formula,e.opticalMaterialId,e.rho0,e.kBulkPa,e.tMeltK,e.tBoilK]),rxns:x.map(e=>[e.matA,e.matB,e.equation,e.qRxnJKgTot])}));return Object.freeze({schema:`ulg2.sse1-gate12-polytope-bridge.v1`,fingerprint:E,materialCount:_,materials:Object.freeze(h),materialBankFloat32:v,materialIdMapU32:y,polytopeBank:b,polytopeHeaderFloats:4,polytopeDirEntryFloats:4,reactionCount:x.length,reactionRules:Object.freeze(x),reactionRulesBuffer:C,scientificValidation:!1})}const Z=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256}),Q=`
const SS_DIR_MAGIC_U32: u32 = 0x53534531u;
const SS_TILE_AUX_MAGIC_U32: u32 = 0x53535431u;
const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;

struct Gate2Params {
  grid_dims: vec4<u32>,    // [nx, ny, nz, max_active]
  counts: vec4<u32>,       // [cap, material_count, rule_count, flags] (bit0=rxn, bit1=wall_exchange)
  step_cfg: vec4<f32>,     // [dt, dx, ambient_p_pa, reaction_rate_scale]
  bounds_lo: vec4<f32>,    // [xmin, ymin, zmin, max_pressure_pa]
  wall_t0: vec4<f32>,      // [T_xMin, T_xMax, T_yMin, T_yMax] (0 = adiabatic face)
  wall_t1: vec4<f32>,      // [T_zMin, T_zMax, wall_layer_m, wall_rate_scale]
  box_min: vec4<f32>,      // [box_ox, box_oy, box_oz, 0]
  box_max: vec4<f32>,      // [box_ox + bx, box_oy + by, box_oz + bz, 0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus, l_vap, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_mat_id, default_phase_id, polytope_avail, 0]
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
  ids: vec4<u32>,    // [matA, matB, prodCondIdx, prodGasIdx]
  stoich: vec4<f32>, // [stoichRatioBPerA, qRxnJKgTot, gasMassFrac, condMassFrac]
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
`,Ce=`
${Q}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(5) var<storage, read> rxn_state: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> cell_species: array<vec4<f32>>;

var<workgroup> sh_info: vec4<u32>;
var<workgroup> sh_m0: array<vec4<f32>, 32>;
var<workgroup> sh_m1: array<vec4<f32>, 32>;
var<workgroup> sh_m2: array<vec4<f32>, 32>;
var<workgroup> sh_m3: array<vec4<f32>, 32>;
var<workgroup> sh_th: array<vec4<f32>, 32>; // [T_weighted, C_tot, T_max, P_gas_sum]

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

  var m0 = vec4<f32>(0.0);
  var m1 = vec4<f32>(0.0);
  var m2 = vec4<f32>(0.0);
  var m3 = vec4<f32>(0.0);
  var e_sum = 0.0;
  var c_sum = 0.0;
  var t_max = 0.0;
  var p_gas_sum = 0.0;

  for (var base = 0u; base < cnt; base = base + 32u) {
    let idx = base + tid;
    if (idx < cnt) {
      let pi = ss_dir[mem_base + start + idx];
      if (pi < cap) {
        let pos_m = p_soa[pi];
        let mass = pos_m.w;
        if (mass > 0.0) {
          let sth = p_soa[2u * cap + pi];
          let vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);
          let rx_s = rxn_state[pi];
          let rx_prog = clamp(rx_s.x, 0.0, 1.0);
          let gas_prod_f = clamp(rx_s.y, 0.0, 1.0);
          let t_p = clamp(sth.w, 4.0, 10000.0);
          let mid = min(mpm_meta[pi].mat_id, n_mats - 1u);
          let mat = materials[mid];
          let cp_p = max(120.0, mat.thermo.z);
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

          // Real ideal-gas partial pressure P_gas = (m_gas / V_cell) * R_spec * T
          let is_gas_mat = (mat.nuc2.y >= 2.5) || (t_p >= mat.thermo.y);
          let g_frac = select(max(vap_f, gas_prod_f), 1.0, is_gas_mat);
          if (g_frac > 0.01) {
            let r_spec = max(20.0, mat.nuc.y);
            p_gas_sum += (mass * g_frac / cell_vol) * r_spec * t_p;
          }
        }
      }
    }
  }

  sh_m0[tid] = m0;
  sh_m1[tid] = m1;
  sh_m2[tid] = m2;
  sh_m3[tid] = m3;
  sh_th[tid] = vec4<f32>(e_sum, c_sum, t_max, p_gas_sum);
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
      let m_tot = (sm0.x + sm0.y + sm0.z + sm0.w) + (sm1.x + sm1.y + sm1.z + sm1.w)
                + (sm2.x + sm2.y + sm2.z + sm2.w) + (sm3.x + sm3.y + sm3.z + sm3.w);
      let t_cell = select(293.15, clamp(th0.x / max(th0.y, 1.0e-6), 4.0, 10000.0), th0.y > 1.0e-6);
      let p_cap = max(1.0e5, gp.bounds_lo.w);
      let p_gas = clamp(th0.w, 0.0, p_cap);
      cell_species[out_b + 0u] = sm0;
      cell_species[out_b + 1u] = sm1;
      cell_species[out_b + 2u] = sm2;
      cell_species[out_b + 3u] = sm3;
      cell_species[out_b + 4u] = vec4<f32>(t_cell, th0.z, m_tot, p_gas);
    }
  }
}
`,we=`
${Q}

@group(0) @binding(0) var<uniform> gp: Gate2Params;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> cell_species: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> rules: array<Gate2Rule>;
@group(0) @binding(4) var<storage, read_write> cell_rxn: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_grad_prod: array<vec4<f32>>;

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
  if (aid * 5u + 4u >= arrayLength(&cell_grad_prod)) { return; }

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
  var prod_pack = array<u32, 16>(
    0x0000ffffu, 0x0000ffffu, 0x0000ffffu, 0x0000ffffu,
    0x0000ffffu, 0x0000ffffu, 0x0000ffffu, 0x0000ffffu,
    0x0000ffffu, 0x0000ffffu, 0x0000ffffu, 0x0000ffffu,
    0x0000ffffu, 0x0000ffffu, 0x0000ffffu, 0x0000ffffu
  );

  let n_rules = min(gp.counts.z, arrayLength(&rules));
  let dt = gp.step_cfg.x;
  let rate_scale = max(0.0, gp.step_cfg.w);

  if (n_rules > 0u && rate_scale > 0.0 && (gp.counts.w & 1u) != 0u) {
    for (var r = 0u; r < n_rules; r = r + 1u) {
      let rule = rules[r];
      let mat_a = rule.ids.x;
      let mat_b = rule.ids.y;
      if (mat_a >= 16u || mat_b >= 16u) { continue; }
      let ratio_ba = max(1.0e-5, rule.stoich.x);
      let q_tot = max(0.0, rule.stoich.y);
      let gas_f = clamp(rule.stoich.z, 0.0, 1.0);
      let ea_r = rule.kin.x;
      let pre_exp = rule.kin.y * rate_scale;

      let p_cond_byte = select(255u, rule.ids.z & 255u, rule.ids.z < 16u);
      let p_gas_byte = select(255u, rule.ids.w & 255u, rule.ids.w < 16u);
      let gas_u16 = u32(clamp(gas_f * 65535.0, 0.0, 65535.0));
      let p_code = p_cond_byte | (p_gas_byte << 8u) | (gas_u16 << 16u);

      let ma_c = get_sp_mass(m0_c, m1_c, m2_c, m3_c, mat_a);
      let mb_c = get_sp_mass(m0_c, m1_c, m2_c, m3_c, mat_b);

      // 1. Intra-cell contact reaction (exact stoichiometric limiting-reactant kinetics,
      //    invariant to gas-vs-solid density ratios so Cs+F2 / Na+Cl2 never double-penalize low gas density!)
      var dm_a_self = 0.0;
      var dm_b_self = 0.0;
      if (ma_c > 1.0e-9 && mb_c > 1.0e-9) {
        let t_rxn = clamp(0.5 * (t_c + max(t_c, th_c.y)), 50.0, 8000.0);
        let k_arr = g2_arrhenius(t_rxn, pre_exp, ea_r);
        let dm_a_lim = min(ma_c, mb_c / ratio_ba);
        dm_a_self = clamp(dm_a_lim * k_arr * dt, 0.0, 0.35 * dm_a_lim);
        dm_b_self = dm_a_self * ratio_ba;
        if (dm_a_self > 1.0e-9 * ma_c || dm_b_self > 1.0e-9 * mb_c) {
          dm_dep[mat_a] += dm_a_self;
          dm_dep[mat_b] += dm_b_self;
          dq_sum[mat_a] += dm_a_self * q_tot;
          dq_sum[mat_b] += dm_b_self * q_tot;
          prod_pack[mat_a] = p_code;
          prod_pack[mat_b] = p_code;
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
        let k_f = g2_arrhenius(t_face, pre_exp, ea_r);

        var dm_a_n_self = 0.0;
        var dm_b_n_self = 0.0;
        if (ma_n > 1.0e-9 && mb_n > 1.0e-9) {
          let t_rn = clamp(0.5 * (th_n.x + max(th_n.x, th_n.y)), 50.0, 8000.0);
          let k_n = g2_arrhenius(t_rn, pre_exp, ea_r);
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
            prod_pack[mat_a] = p_code;
          }
        }
        if (mb_rem_c > 1.0e-9 && ma_rem_n > 1.0e-9) {
          let lim_a = min(ma_rem_n, mb_rem_c / ratio_ba);
          let dm_a_f = clamp(lim_a * k_f * dt, 0.0, 0.08333333 * lim_a);
          let dm_b_f = dm_a_f * ratio_ba;
          if (dm_b_f > 1.0e-9 * mb_c || dm_a_f > 1.0e-9 * ma_rem_n) {
            dm_dep[mat_b] += dm_b_f;
            dq_sum[mat_b] += dm_b_f * q_tot;
            prod_pack[mat_b] = p_code;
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

  cell_grad_prod[aid * 5u + 0u] = vec4<f32>(grad_p, p_gas_c);
  cell_grad_prod[aid * 5u + 1u] = vec4<f32>(
    bitcast<f32>(prod_pack[0]), bitcast<f32>(prod_pack[1]),
    bitcast<f32>(prod_pack[2]), bitcast<f32>(prod_pack[3])
  );
  cell_grad_prod[aid * 5u + 2u] = vec4<f32>(
    bitcast<f32>(prod_pack[4]), bitcast<f32>(prod_pack[5]),
    bitcast<f32>(prod_pack[6]), bitcast<f32>(prod_pack[7])
  );
  cell_grad_prod[aid * 5u + 3u] = vec4<f32>(
    bitcast<f32>(prod_pack[8]), bitcast<f32>(prod_pack[9]),
    bitcast<f32>(prod_pack[10]), bitcast<f32>(prod_pack[11])
  );
  cell_grad_prod[aid * 5u + 4u] = vec4<f32>(
    bitcast<f32>(prod_pack[12]), bitcast<f32>(prod_pack[13]),
    bitcast<f32>(prod_pack[14]), bitcast<f32>(prod_pack[15])
  );
}
`,Te=`
${Q}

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

  let lut_off = ss_dir[aux + 1u];
  let tdims = vec3<i32>(i32(ss_dir[aux + 2u]), i32(ss_dir[aux + 3u]), i32(ss_dir[aux + 4u]));
  let tmin = vec3<i32>(bitcast<i32>(ss_dir[aux + 5u]), bitcast<i32>(ss_dir[aux + 6u]), bitcast<i32>(ss_dir[aux + 7u]));

  let dx = max(1.0e-4, gp.step_cfg.y);
  let inv_dx = 1.0 / dx;
  let nx = gp.grid_dims.x;
  let ny = gp.grid_dims.y;
  let nz = gp.grid_dims.z;
  let gx = clamp((pos_m.x - gp.bounds_lo.x) * inv_dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((pos_m.y - gp.bounds_lo.y) * inv_dx, 1.1, f32(ny) - 2.1);
  let gz = clamp((pos_m.z - gp.bounds_lo.z) * inv_dx, 1.1, f32(nz) - 2.1);
  let bx = clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3);
  let by = clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3);
  let bz = clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3);
  let aid = ss_dir_lookup_o1(&ss_dir, vec3<i32>(bx, by, bz), dir_len, tmin, tdims, lut_off);
  if (aid == SS_DIR_INVALID_CELL || aid * 8u + 7u >= arrayLength(&cell_rxn) || aid * 5u + 4u >= arrayLength(&cell_grad_prod)) {
    return;
  }

  let n_mats = max(1u, arrayLength(&materials));
  var mt = mpm_meta[pi];
  var mid = min(mt.mat_id, n_mats - 1u);
  var mat = materials[mid];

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

  // 1. Apply exact mass-conserving Gate 2 reaction extent & exothermic enthalpy deposit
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

    if (f_dep > 1.0e-7 && q_spec > 0.0) {
      let rem = max(0.0, 1.0 - rx_prog);
      let d_prog = min(rem, rem * f_dep);
      // Cell reduced m_active = sum(m_i * rem_i), so exact per-particle
      // enthalpy deposit is (m_i * rem_i * q_spec) / m_i = rem_i * q_spec.
      let q_part = rem * q_spec;
      rx_prog = clamp(rx_prog + d_prog, 0.0, 1.0);
      q_cum = q_cum + q_part;

      let p_w0 = cell_grad_prod[aid * 5u + 1u];
      let p_w1 = cell_grad_prod[aid * 5u + 2u];
      let p_w2 = cell_grad_prod[aid * 5u + 3u];
      let p_w3 = cell_grad_prod[aid * 5u + 4u];
      var p_code = 0x0000ffffu;
      if (mid == 0u) { p_code = bitcast<u32>(p_w0.x); }
      else if (mid == 1u) { p_code = bitcast<u32>(p_w0.y); }
      else if (mid == 2u) { p_code = bitcast<u32>(p_w0.z); }
      else if (mid == 3u) { p_code = bitcast<u32>(p_w0.w); }
      else if (mid == 4u) { p_code = bitcast<u32>(p_w1.x); }
      else if (mid == 5u) { p_code = bitcast<u32>(p_w1.y); }
      else if (mid == 6u) { p_code = bitcast<u32>(p_w1.z); }
      else if (mid == 7u) { p_code = bitcast<u32>(p_w1.w); }
      else if (mid == 8u) { p_code = bitcast<u32>(p_w2.x); }
      else if (mid == 9u) { p_code = bitcast<u32>(p_w2.y); }
      else if (mid == 10u) { p_code = bitcast<u32>(p_w2.z); }
      else if (mid == 11u) { p_code = bitcast<u32>(p_w2.w); }
      else if (mid == 12u) { p_code = bitcast<u32>(p_w3.x); }
      else if (mid == 13u) { p_code = bitcast<u32>(p_w3.y); }
      else if (mid == 14u) { p_code = bitcast<u32>(p_w3.z); }
      else if (mid == 15u) { p_code = bitcast<u32>(p_w3.w); }

      let prod_cond = p_code & 255u;
      let prod_gas = (p_code >> 8u) & 255u;
      let gas_f = f32((p_code >> 16u) & 65535u) / 65535.0;
      gas_prod_f = clamp(gas_prod_f + d_prog * gas_f, 0.0, 1.0);

      let cp_m = max(120.0, mat.thermo.z);
      let tm = max(4.0, mat.thermo.x);
      let tb = max(tm + 4.0, mat.thermo.y);
      let dh_f = max(0.0, mat.phase.x);
      let dh_v = max(0.0, mat.phase.y);
      let h_cur = cp_m * t_p + melt_f * dh_f + vap_f * dh_v + q_part;
      let h_sol = cp_m * tm;
      let h_liq_lo = h_sol + dh_f;
      let h_boil_lo = h_liq_lo + cp_m * (tb - tm);
      let h_boil_hi = h_boil_lo + dh_v;
      if (h_cur <= h_sol) {
        t_p = h_cur / cp_m; melt_f = 0.0; vap_f = 0.0;
      } else if (h_cur <= h_liq_lo && dh_f > 1.0) {
        t_p = tm; melt_f = clamp((h_cur - h_sol) / dh_f, 0.0, 1.0); vap_f = 0.0;
      } else if (h_cur <= h_boil_lo) {
        t_p = tm + (h_cur - h_liq_lo) / cp_m; melt_f = 1.0; vap_f = 0.0;
      } else if (h_cur <= h_boil_hi && dh_v > 1.0) {
        t_p = tb; melt_f = 1.0; vap_f = clamp((h_cur - h_boil_lo) / dh_v, 0.0, 1.0);
      } else {
        t_p = tb + (h_cur - h_boil_hi) / cp_m; melt_f = 1.0; vap_f = 1.0;
      }
      t_p = clamp(t_p, 4.0, 6500.0);

      // Stoichiometric material transition into Gate 2 product once particle converts past 50%
      if (rx_prog >= 0.5) {
        let pick_gas = (prod_gas < n_mats) && (gas_f >= 0.5 || ((gas_f > 0.005) && (f32((pi * 2654435761u) & 65535u) / 65535.0) < gas_f));
        var converted = false;
        if (pick_gas) {
          mt.mat_id = prod_gas;
          mid = prod_gas;
          mat = materials[mid];
          rx_prog = 0.0;
          gas_prod_f = 1.0;
          melt_f = 1.0;
          vap_f = 1.0;
          rx_s.w = rx_s.w + 1.0;
          converted = true;
        } else if (prod_cond < n_mats) {
          mt.mat_id = prod_cond;
          mid = prod_cond;
          mat = materials[mid];
          rx_prog = 0.0;
          melt_f = select(0.0, 1.0, t_p >= mat.thermo.x);
          vap_f = select(0.0, 1.0, t_p >= mat.thermo.y);
          rx_s.w = rx_s.w + 1.0;
          converted = true;
        }
        if (converted) {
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
        }
        mpm_meta[pi] = mt;
      }
    }
  }

  // 1b. Exact 6-Face Reflective Container Wall Containment (keeps rising steam, gas,
  //     and splashes strictly inside the physical [box_min, box_max] container walls
  //     when a container box is declared, while staying dormant for open-box tests).
  var pos_w = pos_m.xyz;
  if ((gp.counts.w & 4u) != 0u && gp.box_max.x > gp.box_min.x && gp.box_max.y > gp.box_min.y && gp.box_max.z > gp.box_min.z) {
    let pad_w = clamp(0.15 * dx, 0.002, 0.04);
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

  // 2. Explicit 6-Face Thermal Wall Boundary Condition (Rayleigh-Benard unstable BL
  //    + Kutateladze-Zuber nucleate pool boiling + Nusselt film condensation).
  //    Strictly gated by wallReservoirAuthority.exchangeEnabled (gp.counts.w & 2u).
  if ((gp.counts.w & 2u) != 0u) {
    let dt_w = gp.step_cfg.x;
    let wall_layer = max(dx * 1.5, gp.wall_t1.z);
    let wall_scale = max(0.0, gp.wall_t1.w);
    let cp_w = max(120.0, mat.thermo.z);
    let tm_w = max(4.0, mat.thermo.x);
    let tb_w = max(tm_w + 4.0, mat.thermo.y);
    let dh_f_w = max(0.0, mat.phase.x);
    let dh_v_w = max(0.0, mat.phase.y);
    let k_th_w = max(0.02, mat.thermo.w);
    let is_gas_w = (mat.nuc2.y >= 2.5) || (vap_f >= 0.5);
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
    for (var wf = 0u; wf < 6u; wf = wf + 1u) {
      let tw = w_temps[wf];
      let d_face = max(0.0, gaps[wf]);
      if (!(tw > 1.0) || d_face >= wall_layer) { continue; }
      let d_t = tw - t_p;
      if (abs(d_t) < 1.0e-3) { continue; }
      var path_m = max(d_face, 0.5 * edge_m);
      let is_fluid = (melt_f >= 0.5) || is_gas_w;
      let unstable_rb = is_fluid && ((wf == 2u && tw > t_p) || (wf == 3u && tw < t_p));
      if (unstable_rb) {
        let alpha_th = k_th_w / max(rho_w * cp_w, 1.0e-4);
        let beta_th = select(4.0e-4, 1.0 / max(t_p, 50.0), is_gas_w);
        let ra_1 = 9.81 * beta_th * abs(d_t) / max(4.0 * alpha_th * alpha_th, 1.0e-18);
        let rb_bl = 1.0 / max(0.15 * pow(max(ra_1, 1.0), 1.0 / 3.0), 1.0e-6);
        path_m = min(path_m, max(rb_bl, 1.0e-4));
      }
      var g_cond = k_th_w * edge_m * edge_m / path_m;
      // Kutateladze-Zuber (1959) nucleate pool boiling on a superheated floor
      if (wf == 2u && mat.nuc2.y < 2.5 && melt_f >= 0.5 && vap_f < 0.99 && tw > tb_w && dh_v_w > 1.0e4) {
        let rho_l = max(100.0, select(mat.mech.x, mat.em.y, mat.em.y > 0.0));
        let rho_v = max(0.05, select(6.0e-4 * rho_l, mat.em.z, mat.em.z > 0.0));
        let q_chf = 0.131 * dh_v_w * sqrt(rho_v) * pow(max(0.06 * 9.81 * max(rho_l - rho_v, 1.0), 1.0), 0.25);
        let sh_r = clamp((tw - tb_w) / max(0.08 * tb_w, 10.0), 0.0, 1.0);
        let q_boil = 0.15 * q_chf * sh_r * sh_r * sh_r;
        let h_boil = q_boil / max(tw - t_p, 1.0);
        g_cond = max(g_cond, h_boil * edge_m * edge_m);
      }
      // Nusselt (1916) film condensation on a chilled ceiling
      if (wf == 3u && mat.nuc2.y < 2.5 && vap_f > 0.01 && tw < tb_w && dh_v_w > 1.0e4) {
        let rho_l = max(100.0, select(mat.mech.x, mat.em.y, mat.em.y > 0.0));
        let rho_v = max(0.05, select(6.0e-4 * rho_l, mat.em.z, mat.em.z > 0.0));
        let q_chf_c = 0.131 * dh_v_w * sqrt(rho_v) * pow(max(0.06 * 9.81 * max(rho_l - rho_v, 1.0), 1.0), 0.25);
        let sub_r = clamp((tb_w - tw) / max(0.25 * tb_w, 20.0), 0.0, 1.0);
        let h_cond_film = (0.15 * q_chf_c * sub_r * sub_r) / max(t_p - tw, 1.0);
        g_cond = max(g_cond, h_cond_film * edge_m * edge_m);
      }
      let prox = clamp(1.0 - d_face / wall_layer, 0.05, 1.0);
      let dq_face = (g_cond * wall_scale * prox * d_t * dt_w) / max(mass, 1.0e-9);
      let h_cur_w = cp_w * t_p + melt_f * dh_f_w + vap_f * dh_v_w;
      let h_eq_w = cp_w * tw + select(0.0, dh_f_w, tw >= tm_w) + select(0.0, dh_v_w, tw >= tb_w);
      let max_step = 0.5 * abs(h_eq_w - h_cur_w);
      dq_wall_spec = dq_wall_spec + clamp(dq_face, -max_step, max_step);
    }
    if (abs(dq_wall_spec) > 1.0e-3) {
      let h_w = max(cp_w * 4.0, cp_w * t_p + melt_f * dh_f_w + vap_f * dh_v_w + dq_wall_spec);
      let h_sol_w = cp_w * tm_w;
      let h_liq_lo_w = h_sol_w + dh_f_w;
      let h_boil_lo_w = h_liq_lo_w + cp_w * (tb_w - tm_w);
      let h_boil_hi_w = h_boil_lo_w + dh_v_w;
      if (h_w <= h_sol_w) {
        t_p = h_w / cp_w; melt_f = 0.0; vap_f = 0.0;
      } else if (h_w <= h_liq_lo_w && dh_f_w > 1.0) {
        t_p = tm_w; melt_f = clamp((h_w - h_sol_w) / dh_f_w, 0.0, 1.0); vap_f = 0.0;
      } else if (h_w <= h_boil_lo_w) {
        t_p = tm_w + (h_w - h_liq_lo_w) / cp_w; melt_f = 1.0; vap_f = 0.0;
      } else if (h_w <= h_boil_hi_w && dh_v_w > 1.0) {
        t_p = tb_w; melt_f = 1.0; vap_f = clamp((h_w - h_boil_lo_w) / dh_v_w, 0.0, 1.0);
      } else {
        t_p = tb_w + (h_w - h_boil_hi_w) / cp_w; melt_f = 1.0; vap_f = 1.0;
      }
      t_p = clamp(t_p, 4.0, 6500.0);
    }
  }

  // 2b. Cryogenic & multi-phase consistency (fixes mpm_sse1_f32's 250 K clamp for F2, H2, N2)
  let tm_true = max(4.0, mat.thermo.x);
  let tb_true = max(tm_true + 4.0, mat.thermo.y);
  if (tm_true < 250.0) {
    if (t_p >= tb_true) {
      melt_f = 1.0;
      vap_f = 1.0;
    } else if (t_p >= tm_true) {
      melt_f = 1.0;
    }
  }

  // 3. Emergent continuum ideal-gas pressure-gradient acceleration a = -(1/rho_parcel) * grad(P_gas)
  //    Strictly derived from P_gas = (m_gas / V) * R_spec * T across SST1 faces; ZERO empirical buoyancy!
  //    Uses the parcel's true phase-weighted inertia rho_parcel = (1 - g_w)*rho_cond + g_w*rho_gas
  //    so light gas/steam plumes expand vigorously while heavy condensed solids/liquids obey Newton's 2nd law.
  let is_gas_like = (mat.nuc2.y >= 2.5) || (vap_f > 0.1) || (gas_prod_f > 0.01);
  if (is_gas_like) {
    let gp_v = cell_grad_prod[aid * 5u + 0u];
    let grad_p = gp_v.xyz;
    let dt = gp.step_cfg.x;
    let rho_gas = max(0.25, select(mat.em.z, mat.mech.x, mat.em.z <= 0.0));
    let rho_cond = max(rho_gas, select(mat.mech.x, mat.em.x, mat.em.x > 0.0));
    let gas_w = select(clamp(max(vap_f, gas_prod_f), 0.0, 1.0), 1.0, mat.nuc2.y >= 2.5);
    let rho_parcel = max(0.25, mix(rho_cond, rho_gas, gas_w));
    var dv = -(grad_p / rho_parcel) * dt;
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
`,Ee=`
${Q}
${i}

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
      let cp_m = max(120.0, mat.thermo.z);
      let h_tot = mass * (cp_m * t_p + clamp(sth.x, 0.0, 1.0) * max(0.0, mat.phase.x) + vap_f * max(0.0, mat.phase.y));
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
`,De=`
${Q}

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
`,Oe=new WeakMap;function ke(e){let t=Oe.get(e);if(t)return t;let n=(t,n,r)=>{let i=e.createShaderModule({code:t,label:`${r}-mod`});return e.createComputePipeline({label:r,layout:`auto`,compute:{module:i,entryPoint:n}})};return t={cellReduce:n(Ce,`sse1_gate2_cell_reduce`,`ulg2-sse1-gate2-cell-reduce`),cellReact:n(we,`sse1_gate2_cell_react`,`ulg2-sse1-gate2-cell-react`),partApply:n(Te,`sse1_gate2_particle_apply`,`ulg2-sse1-gate2-particle-apply`),audit1:n(Ee,`sse1_audit_pass1`,`ulg2-sse1-polytope-audit-1`),audit2:n(De,`sse1_audit_pass2`,`ulg2-sse1-polytope-audit-2`)},Oe.set(e,t),t}function Ae(e,t=null){let n=new Uint32Array(e,0,24),r=new Float32Array(e,0,24),i=n[0]+n[1]*4294967296,a=n[2]+n[3]*4294967296,o=n[4]+n[5]*4294967296,s=n[6],c=n[7],l=n[8],u=n[9],d=r[10],f=r[11],p=r[12],m=r[13],h=n[14]===4294967295?-1:n[14],g=n[15],_=n[16];return Object.freeze({schema:`ulg2.sse1-polytope-conservation-receipt.v1`,exactMassQuantumKg:1/1048576,totalMassKg:i/1048576,totalMassExactTicks:BigInt(n[0])+(BigInt(n[1])<<32n),totalThermalEnthalpyJ:a/64,totalKineticEnergyJ:o/64,activeCount:s,inDomainCount:c,outOfDomainCount:l,polytopeEnvelopeDebt:l>0,scientificValidation:l===0&&s>0,firstMissMatIdx:h,firstMissMaterial:h>=0&&t?.materials?.[h]?t.materials[h].formula:null,maxTempK:d,maxMissTempK:f,maxGasHeightM:p,maxSpeedMS:m,gasOrReactedCount:u,reactedParticleCount:_,activeRuleCount:g})}function je(e,{cap:t,mpmGrid:n,ssDirBuf:r,activeMetaBuf:i,pSoaBuf:a,mpmMetaBuf:o,materialBuf:s,gate12Bundle:c,ambientPressurePa:l=101325,reactionRateScale:u=1,maxGasPressurePa:d=35e4,wallBoundary:f=null}={}){let p=Math.trunc(Number(n?.nx)||16),m=Math.trunc(Number(n?.ny)||16),h=Math.trunc(Number(n?.nz)||16),g=Number(n?.dx)||.1,_=n?.domainMinM||[0,0,0],v=Math.max(1,(p-2)*(m-2)*(h-2)),S=Math.min(v,Math.max(1,t)),C=Math.max(1,Math.ceil(t/64)),w=ke(e),T=Z.STORAGE|Z.COPY_SRC|Z.COPY_DST,E=[],D=(t,n,r)=>{let i=Math.max(16,Math.ceil(t/16)*16),a=e.createBuffer({size:i,usage:n,label:r});return E.push(a),a},O=D(128,Z.UNIFORM|Z.COPY_DST,`ulg2-sse1-gate2-params`),k=D(Math.max(48,Math.min(32,Math.max(1,c.reactionCount))*48),Z.STORAGE|Z.COPY_DST,`ulg2-sse1-gate2-rules`);e.queue.writeBuffer(k,0,c.reactionRulesBuffer);let A=D(Math.max(64,c.polytopeBank.data.byteLength),Z.STORAGE|Z.COPY_DST,`ulg2-sse1-polytope-bank`);e.queue.writeBuffer(A,0,c.polytopeBank.data);let j=D(Math.max(1,t)*16,T,`ulg2-sse1-gate2-rxn-state`),M=D(S*5*16,T,`ulg2-sse1-gate2-cell-species`),N=D(S*8*16,T,`ulg2-sse1-gate2-cell-rxn`),ee=D(S*5*16,T,`ulg2-sse1-gate2-cell-grad-prod`),P=D(C*16*4,T,`ulg2-sse1-polytope-audit-partials`),F=D(96,Z.STORAGE|Z.COPY_SRC,`ulg2-sse1-polytope-audit-out`),I=D(96,Z.MAP_READ|Z.COPY_DST,`ulg2-sse1-polytope-audit-read`),L=(t,n,r)=>e.createBindGroup({label:r,layout:t.getBindGroupLayout(0),entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),te=L(w.cellReduce,[O,r,a,o,s,j,M],`bg-sse1-g2-reduce`),R=L(w.cellReact,[O,r,M,k,N,ee],`bg-sse1-g2-react`),ne=L(w.partApply,[O,r,s,N,ee,a,o,j],`bg-sse1-g2-apply`),z=L(w.audit1,[O,a,o,s,A,j,P],`bg-sse1-audit-1`),B=L(w.audit2,[O,P,F],`bg-sse1-audit-2`),V=new ArrayBuffer(128),H=new Uint32Array(V),U=new Float32Array(V),W=``,G=f||null,K=!1,q=!1,J=null;function re(n,r=null){r!==null&&(G=r);let i=Math.max(1e-7,Number(n)||.001),a=G,o=!!(a&&a.exchangeEnabled===!0),s=a?.faces||{},f=o&&Number.isFinite(Number(s.xMin))?Number(s.xMin):0,v=o&&Number.isFinite(Number(s.xMax))?Number(s.xMax):0,y=o&&Number.isFinite(Number(s.yMin))?Number(s.yMin):0,b=o&&Number.isFinite(Number(s.yMax))?Number(s.yMax):0,x=o&&Number.isFinite(Number(s.zMin))?Number(s.zMin):0,C=o&&Number.isFinite(Number(s.zMax))?Number(s.zMax):0,w=Math.max(g*1.5,Number(a?.wallLayerM)||0),T=Number.isFinite(Number(a?.wallRateScale))&&Number(a?.wallRateScale)>=0?Number(a.wallRateScale):1,E=Array.isArray(a?.boxMin)&&a.boxMin.length===3&&Array.isArray(a?.boxMax)&&a.boxMax.length===3&&Number(a.boxMax[0])>Number(a.boxMin[0])&&Number(a.boxMax[1])>Number(a.boxMin[1])&&Number(a.boxMax[2])>Number(a.boxMin[2]),D=E?a.boxMin:[0,0,0],k=E?a.boxMax:[0,0,0],A=`${i}|${+!!o}|${+!!E}|${f},${v},${y},${b},${x},${C}|${w}|${T}|${D.join(`,`)}|${k.join(`,`)}`;A!==W&&(W=A,H[0]=p,H[1]=m,H[2]=h,H[3]=S,H[4]=t,H[5]=c.materialCount,H[6]=c.reactionCount,H[7]=c.reactionCount>0|(o?2:0)|(E?4:0),U[8]=i,U[9]=g,U[10]=l,U[11]=u,U[12]=_[0],U[13]=_[1],U[14]=_[2],U[15]=d,U[16]=f,U[17]=v,U[18]=y,U[19]=b,U[20]=x,U[21]=C,U[22]=w,U[23]=T,U[24]=Number(D[0])||0,U[25]=Number(D[1])||0,U[26]=Number(D[2])||0,U[27]=0,U[28]=Number(k[0])||0,U[29]=Number(k[1])||0,U[30]=Number(k[2])||0,U[31]=0,e.queue.writeBuffer(O,0,V))}let ie=Math.max(1,Math.ceil(S/64)),ae=Math.max(1,Math.ceil(t/64));return Object.freeze({schema:`ulg2.sse1-gate2-reaction-polytope.v1`,lawNodeId:`law:sse1-gate2-reaction-and-polytope-audit:v1`,spatialAuthority:b.CANONICAL_SS_EPOCH,adapterMode:x.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`,`foundation-polytope-atlas`]),writes:Object.freeze([`mls-mpm-mechanics`,`sph-thermo-phase`,`polytope-validity-receipt`]),fallbackPolicy:y.FAIL_CLOSED,reactionCount:c.reactionCount,rxnStateBuf:j,prepareSubstep(e,t=null){K||re(e,t)},resetState(){K||e.queue.writeBuffer(j,0,new Float32Array(Math.max(1,t)*4))},encodeInPass(e){K||(e.setPipeline(w.cellReduce),e.setBindGroup(0,te),e.dispatchWorkgroupsIndirect(i,0),e.setPipeline(w.cellReact),e.setBindGroup(0,R),e.dispatchWorkgroups(ie),e.setPipeline(w.partApply),e.setBindGroup(0,ne),e.dispatchWorkgroups(ae))},encodeAuditInPass(e){K||(e.setPipeline(w.audit1),e.setBindGroup(0,z),e.dispatchWorkgroups(C),e.setPipeline(w.audit2),e.setBindGroup(0,B),e.dispatchWorkgroups(1))},scheduleAuditReadback(e){return K||q||I.mapState!==`unmapped`?null:(q=!0,e.copyBufferToBuffer(F,0,I,0,96),async()=>{try{if(K)return J;if(await I.mapAsync(Z.MAP_READ,0,96),K){try{I.unmap()}catch{}return J}let e=I.getMappedRange(0,96).slice(0);return I.unmap(),J=Ae(e,c),J}catch{try{I.mapState===`mapped`&&I.unmap()}catch{}return J}finally{q=!1}})},getLastAudit:()=>J,getAuditBuffer:()=>F,dispose(){if(!K){K=!0;try{I.mapState===`mapped`&&I.unmap()}catch{}for(let e of E)try{e.destroy()}catch{}E.length=0}}})}const $={COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128},Me=`
struct AdapterParams {
  counts: vec4<u32>, // [particle_count, material_count, sync_mode, 0]
  cfg: vec4<f32>,    // [default_cp_j_kgk, default_radius_m, 0, 0]
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_active, k_thermal]
  phase: vec4<f32>,  // [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
  em: vec4<f32>,     // [rho_solid, rho_liq, rho_gas, cp_solid]
  nuc: vec4<f32>,    // [molar_mass, r_spec_gas, cp_liq, cp_gas]
  nuc2: vec4<f32>,   // [optical_material_id, default_phase_id, polytope_avail, 0]
  pbr0: vec4<f32>,   // [albedo.xyz, metallic]
  pbr1: vec4<f32>,   // [f0.xyz, roughness]
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};
`,Ne=`
${Me}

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
      let cp_s = select(ap.cfg.x, row_s.thermo.z, row_s.thermo.z > 1.0);
      let l_fus_s = max(0.0, row_s.phase.x);
      let l_vap_s = max(0.0, row_s.phase.y);
      let tm_s = max(4.0, row_s.thermo.x);
      let tb_s = max(tm_s + 4.0, row_s.thermo.y);
      var mf_s = clamp(old_sth.x, 0.0, 1.0);
      var vf_s = clamp(old_c0.w, 0.0, 1.0);
      var tp_s = max(1.9, old_sth.w);
      let h_prev = max(0.0, tp_s * cp_s + mf_s * l_fus_s + vf_s * l_vap_s);
      let h_now = max(0.0, src_state[sb + 7u]);
      let dh = h_now - h_prev;
      if (abs(dh) > 1.0e-3) {
        let h_cur = max(cp_s * 1.9, h_prev + dh);
        let h_sol = cp_s * tm_s;
        let h_liq_lo = h_sol + l_fus_s;
        let h_boil_lo = h_liq_lo + cp_s * (tb_s - tm_s);
        let h_boil_hi = h_boil_lo + l_vap_s;
        if (h_cur <= h_sol) {
          tp_s = h_cur / cp_s; mf_s = 0.0; vf_s = 0.0;
        } else if (h_cur <= h_liq_lo && l_fus_s > 1.0) {
          tp_s = tm_s; mf_s = clamp((h_cur - h_sol) / l_fus_s, 0.0, 1.0); vf_s = 0.0;
        } else if (h_cur <= h_boil_lo) {
          tp_s = tm_s + (h_cur - h_liq_lo) / cp_s; mf_s = 1.0; vf_s = 0.0;
        } else if (h_cur <= h_boil_hi && l_vap_s > 1.0) {
          tp_s = tb_s; mf_s = 1.0; vf_s = clamp((h_cur - h_boil_lo) / l_vap_s, 0.0, 1.0);
        } else {
          tp_s = tb_s + (h_cur - h_boil_hi) / cp_s; mf_s = 1.0; vf_s = 1.0;
        }
        tp_s = clamp(tp_s, 1.9, 10000.0);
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
  let is_gas_init = (gas_in > 0.05) || (phase_id >= 2.5) || (row.nuc2.y >= 2.5 && temp_k >= row.thermo.y);
  let is_liq_init = !is_gas_init && ((liq_in > 0.05) || (phase_id >= 1.5 && phase_id < 2.5));
  let melt_f = select(select(liq_in, max(liq_in, 1.0), is_liq_init), 1.0, is_gas_init);
  let vap_f = select(gas_in, max(gas_in, 1.0), is_gas_init);
  let eq_pl = 0.0;
  let dmg = 0.0;
  let vis_r = select(ap.cfg.y, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
  let rep_w = max(1.0, src_thermo[tb + 9u]);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);

  p_soa[0u * cap + i] = vec4<f32>(px, py, pz, mass);
  p_soa[1u * cap + i] = vec4<f32>(vx, vy, vz, v0);
  p_soa[2u * cap + i] = vec4<f32>(melt_f, dmg, eq_pl, temp_k);
  p_soa[3u * cap + i] = vec4<f32>(src_mech[mb + 0u], src_mech[mb + 1u], src_mech[mb + 2u], j_val);
  p_soa[4u * cap + i] = vec4<f32>(src_mech[mb + 3u], src_mech[mb + 4u], src_mech[mb + 5u], vis_r);
  p_soa[5u * cap + i] = vec4<f32>(src_mech[mb + 6u], src_mech[mb + 7u], src_mech[mb + 8u], rep_w);
  p_soa[6u * cap + i] = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 10u], src_mech[mb + 11u], vap_f);
  p_soa[7u * cap + i] = vec4<f32>(src_mech[mb + 12u], src_mech[mb + 13u], src_mech[mb + 14u], 0.0);
  p_soa[8u * cap + i] = vec4<f32>(src_mech[mb + 15u], src_mech[mb + 16u], src_mech[mb + 17u], 0.0);

  var m: UnifiedMpmMeta;
  m.mat_id = mat_u;
  m.body_id = 0u;
  m.flags = pinned_flag;
  m.source_elem_idx = 0xffffffffu;
  unified_meta[i] = m;
}
`,Pe=`
${Me}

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
  let cp_mat = select(ap.cfg.x, row.thermo.z, row.thermo.z > 1.0);
  let l_fus = max(0.0, row.phase.x);
  let l_vap = max(0.0, row.phase.y);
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
  dst_state[sb + 7u] = max(0.0, temp_k * cp_mat + melt_f * l_fus + vap_f * l_vap);

  // Preserve ALL Studio mechanics tail slots [20..31] verbatim (including
  // resolvedAbsolutePressurePa [28], dynamicViscosityPaS [29],
  // surfaceTensionNPerM [30], and phaseVolumeReferenceMassKg [31]).
  for (var k: u32 = 20u; k < 32u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  dst_mech[mb + 0u] = f0_j.x;
  dst_mech[mb + 1u] = f0_j.y;
  dst_mech[mb + 2u] = f0_j.z;
  dst_mech[mb + 3u] = f1_r.x;
  dst_mech[mb + 4u] = f1_r.y;
  dst_mech[mb + 5u] = f1_r.z;
  dst_mech[mb + 6u] = f2_p.x;
  dst_mech[mb + 7u] = f2_p.y;
  dst_mech[mb + 8u] = f2_p.z;
  dst_mech[mb + 9u] = c0_v.x;
  dst_mech[mb + 10u] = c0_v.y;
  dst_mech[mb + 11u] = c0_v.z;
  dst_mech[mb + 12u] = c1_0.x;
  dst_mech[mb + 13u] = c1_0.y;
  dst_mech[mb + 14u] = c1_0.z;
  dst_mech[mb + 15u] = c2_0.x;
  dst_mech[mb + 16u] = c2_0.y;
  dst_mech[mb + 17u] = c2_0.z;
  dst_mech[mb + 18u] = f0_j.w;
  dst_mech[mb + 19u] = vel_v0.w;
}
`,Fe=`
${Me}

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
  let t_melt = max(4.0, row.thermo.x);
  let t_boil = max(t_melt + 4.0, row.thermo.y);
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

  let rho_sol = select(row.mech.x, row.em.x, row.em.x > 0.0);
  let rho_liq = select(row.mech.x, row.em.y, row.em.y > 0.0);
  let rho_gas = select(max(0.1, row.mech.x * 1e-3), row.em.z, row.em.z > 0.0);
  let rho_eff = max(0.05, f_sol * rho_sol + f_liq * rho_liq + f_gas * rho_gas);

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
  dst_thermo[tb + 11u] = select(f1_r.w, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);
}
`,Ie=Symbol.for(`ulg2.studioSse1DevicePipelinesCache.v2`),Le=Symbol.for(`ulg2.studioSse1DeviceArenaCache.v2`),Re=Symbol.for(`ulg2.studioSse1DefaultWgslCache.v2`),ze=globalThis[Ie]??=new WeakMap,Be=globalThis[Le]??=new WeakMap,Ve=globalThis[Re]??=new Map;function He(e){let t=2166136261,n=String(e||``);for(let e=0;e<n.length;e+=1)t^=n.charCodeAt(e),t=Math.imul(t,16777619)>>>0;return t.toString(16).padStart(8,`0`)}async function Ue(t=`f32`){let n=t===`sf64`?`sf64`:`f32`;if(Ve.has(n))return Ve.get(n);let r=(async()=>{let t=n===`sf64`?new URL(``+new URL(`mpm_sse1_sf64-sQL7-K2T.wgsl`,import.meta.url).href,``+import.meta.url):new URL(``+new URL(`mpm_sse1_f32-BqaZ5R7P.wgsl`,import.meta.url).href,``+import.meta.url);if(t.protocol===`file:`&&typeof process<`u`&&process.versions?.node)return(await import(`./__vite-browser-external-DQGQeW9x.js`).then(t=>e(t.default,1))).readFile(t,`utf8`);let r=await fetch(t);if(!r.ok)throw Error(`[ulg2-studio-sse1] Failed to fetch default SSE1 WGSL (${t}): HTTP ${r.status}`);return r.text()})();Ve.set(n,r);try{return await r}catch(e){throw Ve.delete(n),e}}function We(e){let t=ze.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg2-studio-sse1-pack-soa-wgsl`,code:Ne}),r=e.createBindGroupLayout({label:`ulg2-studio-sse1-pack-soa-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),i=e.createComputePipeline({label:`ulg2-studio-pack-to-soa`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:n,entryPoint:`studio_pack_to_soa`}}),a=e.createShaderModule({label:`ulg2-studio-sse1-unpack-sm-wgsl`,code:Pe}),o=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-sm-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),s=e.createComputePipeline({label:`ulg2-studio-unpack-state-mech`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:a,entryPoint:`studio_unpack_state_mech`}}),c=e.createShaderModule({label:`ulg2-studio-sse1-unpack-thermo-wgsl`,code:Fe}),l=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-thermo-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});return t={packBgl:r,packPipeline:i,unpackSmBgl:o,unpackSmPipeline:s,unpackThBgl:l,unpackThPipeline:e.createComputePipeline({label:`ulg2-studio-unpack-thermo`,layout:e.createPipelineLayout({bindGroupLayouts:[l]}),compute:{module:c,entryPoint:`studio_unpack_thermo`}})},ze.set(e,t),t}function Ge(e){let t=Be.get(e);return t||(t={entries:new Map,allocCount:0,hitCount:0,missCount:0},Be.set(e,t),e.lost&&typeof e.lost.then==`function`&&e.lost.then(()=>{qe(e)},()=>{qe(e)}),t)}function Ke(e){if(!(!e||e.disposed)){e.disposed=!0;try{e.gate2Op?.dispose?.()}catch{}try{e.op?.dispose?.()}catch{}try{e.unifiedMetaBuf?.destroy?.()}catch{}try{e.adapterParamsBuf?.destroy?.()}catch{}try{e.adapterParamsSyncBuf?.destroy?.()}catch{}if(e.ownMatBuf)try{e.materialBuf?.destroy?.()}catch{}}}function qe(e){let t=Be.get(e);if(t){for(let e of t.entries.values())Ke(e);t.entries.clear()}}function Je(e){let t=e.eshkolSse1Options||{};if(t.mpmGrid)return t.mpmGrid;let n=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[1,1,1],r=Number(t.dx??e.gridSpacingM),i=Number(e.baseGridSpacingM),a=Number(e.sphParticleState?.smoothingLengthM),o=Math.max(Number.isFinite(r)&&r>0?r:0,Number.isFinite(i)&&i>0?i:0,Number.isFinite(a)&&a>0?a*.85:0),s=Math.max(n[0],n[1],n[2]),c=o>0?Math.max(o,s/58):s/24,l=Math.max(8,Math.min(64,Math.ceil(n[0]/c)+4)),u=Math.max(8,Math.min(64,Math.ceil(n[1]/c)+4)),d=Math.max(8,Math.min(64,Math.ceil(n[2]/c)+4)),f=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,p=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):0,m=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{nx:l,ny:u,nz:d,dx:c,dy:c,dz:c,domainMinM:Array.isArray(t.domainMinM)?t.domainMinM:[f-1.15*c,p-1.15*c,m-1.15*c]}}function Ye(e,t,n){let r=(n,r=0)=>Number.isSafeInteger(e?.[n])?e[n]:Number.isSafeInteger(t?.[n])?t[n]:r,i=r(`physicsTick`,Number(t?.step)||0),a=r(`storageGeneration`,0),o=Number.isSafeInteger(e?.positionEpoch)?e.positionEpoch:Number.isSafeInteger(t?.positionEpoch)?t.positionEpoch:r(`committedPositionEpoch`,0),s=Number.isSafeInteger(e?.committedPositionEpoch)?e.committedPositionEpoch:Number.isSafeInteger(t?.committedPositionEpoch)?t.committedPositionEpoch:o;return{physicsTick:i+n,physicsSubstep:0,storageGeneration:a+1,bufferFamilyGeneration:a+1,positionEpoch:o+1,committedPositionEpoch:s+1,topologyEpoch:r(`topologyEpoch`,0),chartEpoch:r(`chartEpoch`,0),levelEpoch:r(`levelEpoch`,0),supportEpoch:r(`supportEpoch`,0),...e?.familyId===void 0?{}:{familyId:e.familyId},...e?.laneId===void 0?{}:{laneId:e.laneId}}}function Xe(e,t,n){let r=e.thermalStepOptions||{},i=r.wallReservoirAuthority??e.wallReservoirAuthority??t.wallReservoirAuthority??null,a=r.wallTemperaturesK??e.wallTemperaturesK??t.wallTemperaturesK??void 0,o=r.wallModel??e.wallModel??t.wallModel??void 0,s=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3,c=i!=null||a!==void 0||o!==void 0;if(!c&&!s)return null;let l=null;if(c)try{l=O({wallReservoirAuthority:i,wallTemperaturesK:a,wallModel:o})}catch{l=null}let u=s?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[n.nx*n.dx,n.ny*n.dx,n.nz*n.dx],d=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,f=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):Array.isArray(t.mpmGrid?.domainMinM)?t.mpmGrid.domainMinM[1]+1.15*n.dx:0,p=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{exchangeEnabled:l?.exchangeEnabled===!0,faces:l?.faces||null,boxMin:[d,f,p],boxMax:[d+u[0],f+u[1],p+u[2]],wallLayerM:Math.max(n.dx*1.5,Number(r.wallLayerM??e.sphParticleState?.smoothingLengthM)||0),wallRateScale:Number.isFinite(Number(t.wallRateScale))?Number(t.wallRateScale):1}}function Ze(e,t){if(t.gate12Bundle&&t.gate12Bundle.materialBankFloat32)return t.gate12Bundle;let n=!!(e.mechanicsMaterialTable?.metadata?.length||e.thermalMaterialTable?.metadata?.length||Array.isArray(t.materialKeys)&&t.materialKeys.length>0),r=t.enableGate2Reactions!==!1&&(e.reactionTable==null||Number(e.reactionTable?.reactionCount)>0||t.enableGate2Reactions===!0);return Se(n?{materialKeys:t.materialKeys||null,mechanicsMaterialTable:e.mechanicsMaterialTable||null,thermalMaterialTable:e.thermalMaterialTable||null,enableReactions:r,refTempK:Number.isFinite(Number(t.ambientTempK))?Number(t.ambientTempK):293.15}:{materialKeys:[`Fe`,`H2O`],enableReactions:!1,refTempK:250})}async function Qe(e={}){let t=e.device||e.deviceResult?.device||null;if(!t||typeof t.createBuffer!=`function`)throw TypeError(`[ulg2-studio-sse1] Valid WebGPU GPUDevice is required`);let r=e.sphParticleUpload,i=e.mlsMpmParticleUpload;if(!r?.stateBuffer||!r?.thermoBuffer||!i?.mechanicsBuffer)throw TypeError(`[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required`);let a=e.eshkolSse1Options||{},o=Math.max(1,Math.trunc(Number(e.stepCount)||1));if(o>64)throw RangeError(`[ulg2-studio-sse1] stepCount=${o} exceeds single-encode SSE1 limit (64); split into <= 64-substep chunks`);let s=Math.max(1,Math.trunc(Number(r.particleCount??e.sphParticleState?.particleCount??Math.floor(r.stateBuffer.size/32))||1));if(r.stateBuffer.size<s*32)throw RangeError(`[ulg2-studio-sse1] stateBuffer (${r.stateBuffer.size} B) < particleCount*32 (${s*32} B)`);if(r.thermoBuffer.size<s*48)throw RangeError(`[ulg2-studio-sse1] thermoBuffer (${r.thermoBuffer.size} B) < particleCount*48 (${s*48} B)`);if(i.mechanicsBuffer.size<s*128)throw RangeError(`[ulg2-studio-sse1] mechanicsBuffer (${i.mechanicsBuffer.size} B) < particleCount*128 (${s*128} B)`);let c=a.precision===`sf64`?`sf64`:`f32`,l=a.wgslSource||(a.emitterMod&&a.eskSource?J(a.emitterMod,a.eskSource,{target:`sse1`,precision:c}):null);l||=await Ue(c);let u=Ze(e,a),d=Je(e),f=Xe(e,a,d),p=Number.isFinite(Number(e.dt))&&Number(e.dt)>0?Number(e.dt):1/240,m=e.readbackMode||`no-full-readback`,h=Array.isArray(e.gravityMPerS2)&&Number.isFinite(Number(e.gravityMPerS2[1]))?Number(e.gravityMPerS2[1]):Number.isFinite(Number(a.gravityY))?Number(a.gravityY):-9.81,g=Number.isFinite(Number(a.ambientTempK))?Number(a.ambientTempK):293.15,_=Number.isFinite(Number(a.floorYM))?Number(a.floorYM):Array.isArray(a.mpmGrid?.domainMinM)?a.mpmGrid.domainMinM[1]:0,v=Number.isFinite(Number(a.muFriction))?Number(a.muFriction):.35,y=!!(a.gate12Bundle||e.mechanicsMaterialTable?.metadata?.length||Array.isArray(a.materialKeys)&&a.materialKeys.length>0),b=a.preserveThermoBuffer===!0?!1:a.updateThermoBuffer===!0||y,x=a.enableGate2Operator!==!1&&(b||a.readPolytopeAudit===!0||u.reactionCount>0),S=a.readPolytopeAudit===!0,C=a.persistResidentArena!==!1&&!a.retainOperator&&!a.materialBuf&&!a.materialBankFloat32&&(a.persistResidentArena===!0||b),T=Math.max(32,r.stateBuffer.size),E=Math.max(48,r.thermoBuffer.size),D=Math.max(128,i.mechanicsBuffer.size),O=null,k=null,A=null,j=null,M=!1,N=0,ee=null;try{O=t.createBuffer({label:`ulg2-studio-sse1-next-state`,size:T,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),A=t.createBuffer({label:`ulg2-studio-sse1-next-mechanics`,size:D,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),w(O,t),w(A,t),b&&(k=t.createBuffer({label:`ulg2-studio-sse1-next-thermo`,size:E,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),w(k,t));let n=[String(a.laneId||r.laneId||`default`),s,`${d.nx}x${d.ny}x${d.nz}`,Number(d.dx).toFixed(6),d.domainMinM.map(e=>Number(e).toFixed(4)).join(`,`),u.fingerprint,c,x?`g2`:`g0`,He(l)].join(`|`),m=C?Ge(t):null;if(m&&m.entries.has(n))j=m.entries.get(n),m.entries.delete(n),m.entries.set(n,j),m.hitCount+=1,M=!0;else{if(m)for(m.missCount+=1,m.allocCount+=1;m.entries.size>=8;){let e=m.entries.keys().next().value,t=m.entries.get(e);m.entries.delete(e),Ke(t)}let e=t.createBuffer({label:`ulg2-studio-sse1-unified-meta`,size:s*16,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),r=a.materialBuf||null,i=!1,p=Math.max(1,Math.trunc(Number(a.materialCount)||u.materialCount));if(!r){let e=a.materialBankFloat32||u.materialBankFloat32;p=Math.max(1,Math.floor(e.length/32)),r=t.createBuffer({label:`ulg2-studio-sse1-materials`,size:e.byteLength,usage:$.STORAGE|$.COPY_DST}),t.queue.writeBuffer(r,0,e),i=!0}let y=t.createBuffer({label:`ulg2-studio-sse1-adapter-params`,size:32,usage:$.UNIFORM|$.COPY_DST}),b=t.createBuffer({label:`ulg2-studio-sse1-adapter-params-sync`,size:32,usage:$.UNIFORM|$.COPY_DST}),S=new ArrayBuffer(32),C=new Uint32Array(S),w=new Float32Array(S);C[0]=s,C[1]=p,C[2]=0,C[3]=0,w[4]=Number(a.defaultCpJKgK)||u.materials[0]?.cpActive||449,w[5]=Math.max(1e-4,Number(a.defaultRadiusM)||d.dx*.45),w[6]=0,w[7]=0,t.queue.writeBuffer(y,0,S),C[2]=1,t.queue.writeBuffer(b,0,S);let T={device:t,label:a.label||`studio-sse1`,mpmCapacity:s,mpmGrid:d,materialBuf:r,mpmMetaBuf:e,mpmParticlesBuf:null,gravityY:h,hasMpm:!0},E=re(T,{mode:`sse1`,wgslSource:l,substeps:o,precision:c,repWeight:Number(a.repWeight)||1,preloadedSoa:!0,syncAosEachStep:!1,enableSparseBrickAtlas:a.enableSparseBrickAtlas!==!1,ambientTempK:g,floorYM:_,muFriction:v,createSurfaceExtractor:a.createSurfaceExtractor||null,createSparseBrickVolumeDescriptor:a.createSparseBrickVolumeDescriptor||null,hub:a.hub||null}),D=E.handles.rt.ulg_gpu_arena_get(E.handles.pSoaH),O=E.handles.rt.ulg_gpu_arena_get(E.handles.activeMetaH),k=E.handles.ssDir.directoryBuf;j={disposed:!1,world:T,op:E,gate2Op:x?je(t,{cap:s,mpmGrid:d,ssDirBuf:k,activeMetaBuf:O,pSoaBuf:D,mpmMetaBuf:e,materialBuf:r,gate12Bundle:u,ambientPressurePa:Number(a.ambientPressurePa)||101325,reactionRateScale:Number(a.reactionRateScale)||1,maxGasPressurePa:Number(a.maxGasPressurePa)||35e4,wallBoundary:f}):null,pSoaBuf:D,unifiedMetaBuf:e,adapterParamsBuf:y,adapterParamsSyncBuf:b,materialBuf:r,ownMatBuf:i,lastNextStateBuffer:null,lastNextThermoBuffer:null,needsSolidRepack:!1},m&&m.entries.set(n,j)}let y=typeof e.onPostFluidChunk==`function`,P=o;if(y){let e=Math.max(1,Math.min(o,Math.trunc(Number(a.solidCouplingChunkSubsteps)||2)));P=1;for(let t=e;t>=1;--t)if(o%t===0){P=t;break}}let F=Math.max(1,Math.trunc(o/P));j.world.gravityY=h,j.op.setParams({substeps:P,repWeight:Number(a.repWeight)||1,ambientTempK:g,floorYM:_,muFriction:v});let I=!M||r.stateBuffer!==j.lastNextStateBuffer||b&&r.thermoBuffer!==j.lastNextThermoBuffer,L=!I&&j.needsSolidRepack===!0,te=I||L||a.forceRepackFromUpload===!0;I&&j.gate2Op&&j.gate2Op.resetState(),j.gate2Op&&j.gate2Op.prepareSubstep(p,f);let{packBgl:R,packPipeline:ne,unpackSmBgl:z,unpackSmPipeline:B,unpackThBgl:V,unpackThPipeline:H}=We(t),U=te?t.createBindGroup({label:`ulg2-studio-sse1-pack-bg`,layout:R,entries:[{binding:0,resource:{buffer:L?j.adapterParamsSyncBuf:j.adapterParamsBuf}},{binding:1,resource:{buffer:r.stateBuffer}},{binding:2,resource:{buffer:r.thermoBuffer}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:j.materialBuf}},{binding:5,resource:{buffer:j.pSoaBuf}},{binding:6,resource:{buffer:j.unifiedMetaBuf}}]}):null,W=y&&F>1?t.createBindGroup({label:`ulg2-studio-sse1-chunk-repack-bg`,layout:R,entries:[{binding:0,resource:{buffer:j.adapterParamsSyncBuf}},{binding:1,resource:{buffer:O}},{binding:2,resource:{buffer:k||r.thermoBuffer}},{binding:3,resource:{buffer:A}},{binding:4,resource:{buffer:j.materialBuf}},{binding:5,resource:{buffer:j.pSoaBuf}},{binding:6,resource:{buffer:j.unifiedMetaBuf}}]}):null,G=t.createBindGroup({label:`ulg2-studio-sse1-unpack-sm-bg`,layout:z,entries:[{binding:0,resource:{buffer:j.adapterParamsBuf}},{binding:1,resource:{buffer:j.pSoaBuf}},{binding:2,resource:{buffer:j.unifiedMetaBuf}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:j.materialBuf}},{binding:5,resource:{buffer:O}},{binding:6,resource:{buffer:A}}]}),K=b?t.createBindGroup({label:`ulg2-studio-sse1-unpack-th-bg`,layout:V,entries:[{binding:0,resource:{buffer:j.adapterParamsBuf}},{binding:1,resource:{buffer:j.pSoaBuf}},{binding:2,resource:{buffer:j.unifiedMetaBuf}},{binding:3,resource:{buffer:r.thermoBuffer}},{binding:4,resource:{buffer:j.materialBuf}},{binding:5,resource:{buffer:k}}]}):null,q=Math.ceil(s/64),J=performance.now(),ie=t.createCommandEncoder({label:`ulg2-studio-sse1-resident-encoder`});for(let t=0;t<F;t+=1){let n=t===F-1,i=t===0?U:W;j.op.encode(ie,j.world,p*P,{readTelemetry:!1,extractSurface:n&&a.extractSurface===!0,preBurstHook:i?e=>{e.setPipeline(ne),e.setBindGroup(0,i),e.dispatchWorkgroups(q)}:null,preP2gSubstepHook:j.gate2Op?e=>{j.gate2Op.encodeInPass(e)}:null,postBurstHook:e=>{n&&j.gate2Op&&S&&j.gate2Op.encodeAuditInPass(e),e.setPipeline(B),e.setBindGroup(0,G),e.dispatchWorkgroups(q),K&&(e.setPipeline(H),e.setBindGroup(0,K),e.dispatchWorkgroups(q))}}),y&&e.onPostFluidChunk({encoder:ie,stepCount:P,dtSeconds:p,chunkIndex:t,totalChunks:F,skipPrepareWrite:t>0,stateBuffer:O,thermoBuffer:k||r.thermoBuffer,mechanicsBuffer:A,particleCount:s})}j.gate2Op&&S&&(ee=j.gate2Op.scheduleAuditReadback(ie)),t.queue.submit([ie.finish()]),N=performance.now()-J,j.lastNextStateBuffer=O,j.lastNextThermoBuffer=k||r.thermoBuffer,j.needsSolidRepack=y}catch(e){!M&&!C&&Ke(j);try{O?.destroy?.()}catch{}try{k?.destroy?.()}catch{}try{A?.destroy?.()}catch{}throw e}let P=null;typeof ee==`function`&&(P=await ee());let F=Math.ceil(d.nx/8),I=Math.ceil(d.ny/8),L=Math.ceil(d.nz/8),te=a.retainOperator&&j.op.handles?.rt?{brickSize:8,brickDims:[F,I,L],totalBricks:F*I*L,brickDirBuf:j.op.handles.rt.ulg_gpu_arena_get(j.op.handles.brickDirH),activeBrickRowsBuf:j.op.handles.rt.ulg_gpu_arena_get(j.op.handles.activeBrickRowsH),atlasBuf:j.op.handles.rt.ulg_gpu_arena_get(j.op.handles.atlasH),candVoxelsBuf:j.op.handles.rt.ulg_gpu_arena_get(j.op.handles.candVoxelsH),candIndirectBuf:j.op.handles.rt.ulg_gpu_arena_get(j.op.handles.candIndirectH)}:null,R=`self-on-submitted-work-done`,ne=0;if(!a.retainOperator){let n=!1,r=()=>{n||(n=!0,C||Ke(j))};if(typeof e.registerFusedSubmittedCleanup==`function`){let n=e.registerFusedSubmittedCleanup({schema:`peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0`,device:t,scope:`fused-resident-sequence-temporaries`,cleanup:r});n===!0||n?.accepted===!0?(R=`caller-terminal-fence`,ne=1):t.queue.onSubmittedWorkDone().then(r,r)}else C||t.queue.onSubmittedWorkDone().then(r,r)}let z=Ye(r,e.sphParticleState,o),B=r.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan??i.phaseCarrierPlan??e.mlsMpmParticleState?.phaseCarrierPlan??null,V=!!(e.deferContinuationOwnershipTransfer===!0&&r.identityBuffer),H=(Number.isFinite(Number(r?.time))?Number(r.time):Number.isFinite(Number(e.sphParticleState?.time))?Number(e.sphParticleState.time):Number.isFinite(Number(e.sphParticleState?.simTimeS))?Number(e.sphParticleState.simTimeS):0)+p*o,U={...r,...z,time:H,stateBuffer:O,thermoBuffer:k||r.thermoBuffer,...k?{ownsThermoBuffer:!0}:{},...r.dispersedMediumOptics!=null||r.ownsDispersedMediumOpticsBuffer===!0?{ownsDispersedMediumOpticsBuffer:!1}:{},identityBuffer:r.identityBuffer,...V?{ownsIdentityBuffer:!1,identityOwnership:`deferred-source-to-continuation-transfer`}:{},...B?{phaseCarrierPlan:B}:{}};delete U.exactMassInventory,delete U.exactMassInventoryRange;let W={sphParticleUpload:U,mlsMpmParticleUpload:{...i,...z,time:H,mechanicsBuffer:A,...B?{phaseCarrierPlan:B}:{}}},G={...e.sphParticleState||{},...z,step:z.physicsTick,time:H,simTimeS:H,particleCount:s,...B?{phaseCarrierPlan:B}:{}},K={...e.mlsMpmParticleState||{},...z,step:z.physicsTick,time:H,simTimeS:H,particleCount:s,...B?{phaseCarrierPlan:B}:{}},q={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence.v0`,status:`fused-resident-sequence-executed`,engineBackend:`eshkol-sse1`,adapterSchema:`ulg2.studio-eshkol-sse1-adapter.v2`,multiLawSse1:!!(b||j.gate2Op),thermoBufferUpdated:!!k,residentArenaReused:M,gate2ReactionCount:u.reactionCount,gate12BundleFingerprint:u.fingerprint,precision:c,repWeight:Number(a.repWeight)||1,stepCount:o,internalPositionSubstepCount:o,storageGenerationDelta:1,committedPositionEpochDelta:1,physicsTickDelta:o,submissionMode:`single-terminal-submission`,commandSubmissionCount:1,submissionStepCounts:[o],maxSubstepsPerSubmission:null,presentationBoundaryCount:0,presentationBoundaryCompletedCount:0,presentationBoundaryFailureCount:0,presentationQosHostQueueFenceCount:0,logicalAuthorityPublicationCount:1,intermediateAuthorityPublicationCount:0,continuationOwnershipTransferDeferred:V,submittedCleanupOwnership:R,submittedCleanupRegistrationCount:ne,terminalLineageIdentity:z},ie={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence-preflight.v0`,status:`fused-resident-sequence-preflight-ready`,sequenceRunnable:!0,exactTerminalLineageReady:!0,blockers:[],sidecarBlockers:[],engineBackend:`eshkol-sse1`},ae={backend:`eshkol-sse1`,stepCount:o,nextParticleUploads:W,nextParticleBufferMode:`resident-gpu-only`,readbackMode:m,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,mapAsyncCount:+!!S,readbackBytes:S?96:0,hostQueueFenceCount:0,submitWallMs:N,fusedResidentSequence:q,...P?{polytopeAuditReceipt:P}:{},...a.retainOperator?{eshkolSse1Operator:j.op,sparseBrickDescriptor:te}:{}};return{schema:n,backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,status:`resident-steps-executed`,stageGpuMs:null,gpuTimestampProfile:{status:`not-requested`},stepCount:o,completedStepCount:o,compactSummaryMode:e.compactSummaryMode||`none`,compactSummaryScope:e.compactSummaryScope||`full`,activeGridDispatchPlanRefreshMode:e.activeGridDispatchPlanRefreshMode||`none`,retainIntermediateSteps:!!e.retainIntermediateSteps,retainedIntermediateStepCount:0,retainedSteps:[],finalStep:ae,stepSummaries:[],nextSphParticleState:G,nextMlsMpmParticleState:K,nextParticleUploads:W,nextResidentProductMass:null,nextParticleBufferMode:`resident-gpu-only`,readbackMode:m,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,mapAsyncCount:+!!S,readbackBytes:S?96:0,hostQueueFenceCount:0,renderStateReadbackAvailable:!1,fusedResidentSequence:q,fusedResidentSequencePreflight:ie,gpuAuthoritativeState:!0,gate12Bundle:u,...P?{polytopeAuditReceipt:P}:{},...a.retainOperator?{eshkolSse1Operator:j.op,sparseBrickDescriptor:te}:{}}}export{Qe as runStudioEshkolSse1ResidentSequenceWebGpu};
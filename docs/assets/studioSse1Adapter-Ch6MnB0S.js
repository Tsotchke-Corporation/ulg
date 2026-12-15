import{r as e}from"./chunk-QTnfLwEv.js";import{At as t,ai as n,ii as r,qc as i}from"./src-d8EMDSVw.js";import{Mt as a,lt as o}from"./schroederSpatialMechanicsFieldView-BjyFDLz8.js";import{Pn as s,cn as c,ln as l,un as u,y as d,zn as f}from"./sphGpuBuffers-zG37zO0z.js";import{P as p,a as m,b as h,c as g,i as _,j as v,l as y,n as b,r as x,t as S,w as ee,y as C}from"./ulgEngineeringMaterialResolver-1g8tUybu.js";import{c as w,l as T,o as E}from"./webgpuComputeLayout-BsXzVqBb.js";import{i as D}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{m as O,y as k}from"./sphExactThermalEnergyWgsl-BKZNwcHJ.js";import{n as A}from"./sphGpuReadbackTelemetry-C5LssH1n.js";const j={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256};function M(e){let t=`// === MODULE: `,n=e.indexOf(t);if(n<0)throw Error(`[ulg2-mpm] Emitted WGSL missing module markers`);let r=e.slice(0,n),i=e.slice(n).split(t).filter(Boolean),a=Object.create(null);for(let e of i){let t=e.indexOf(`
`),n=e.slice(0,t).replace(/\s*===\s*$/,``).trim();a[n]=`${r}\n${e.slice(t+1)}`}return a}function N(e,t={}){let n=e.device,r=t.wgslSource;if(!r||typeof r!=`string`)throw TypeError(`[ulg2-mpm] options.wgslSource (emitted by eshkol_mpm_emitter) is required`);let i=Math.max(1,Math.trunc(Number(e.mpmCapacity)||0)),a=Math.trunc(Number(e.mpmGrid?.nx)||0),o=Math.trunc(Number(e.mpmGrid?.ny)||0),s=Math.trunc(Number(e.mpmGrid?.nz)||0);if(a<4||o<4||s<4)throw RangeError(`[ulg2-mpm] ERR_GRID_DIMS: grid dimensions (${a}x${o}x${s}) must each be >= 4`);let d=a*o*s;if(!Number.isSafeInteger(d)||d<=0||d>262144)throw RangeError(`[ulg2-mpm] ERR_CAPACITY: grid nodeCount ${d} exceeds 2-level scan limit 262144`);let f={substeps:Math.max(1,Math.min(64,Math.trunc(Number(t.substeps)||20))),massRefKg:Math.max(1e-4,Number(t.massRefKg)||10),floorYM:Number.isFinite(t.floorYM)?t.floorYM:e.mpmGrid.domainMinM[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.45,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):0,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):300,precision:t.precision===`sf64`?`sf64`:`f32`,syncAosEachStep:t.syncAosEachStep!==!1},p=k(n,{hub:t.hub||null}),m=M(r),h=[],g=(e,t,n)=>{let r=p.ulg_gpu_arena_alloc(e,t,n);return h.push(r),r},_=j.STORAGE|j.COPY_SRC|j.COPY_DST,v=Math.min(d,i),y=f.precision===`sf64`?48:32,b=Math.max(1,Math.ceil(i/256)),x=g(224,j.UNIFORM|j.COPY_DST,`ulg2-mpm-params`),S=g(9*i*16,_,`ulg2-mpm-p-soa`),ee=g(2*d*16,_,`ulg2-mpm-grid-out`),C=g(d*4,_,`ulg2-mpm-cell-counts`),w=g(d*4,_,`ulg2-mpm-cell-offsets`),T=g(d*4,_,`ulg2-mpm-cell-cursors`),E=g(d*8,_,`ulg2-mpm-cell-span`),D=g(512*4,_,`ulg2-mpm-block-sums`),O=g(i*4,_,`ulg2-mpm-sorted-pidx`),A=g(16,_|j.INDIRECT,`ulg2-mpm-active-meta`),N=g(v*4,_,`ulg2-mpm-active-cids`),te=g(d*4,_,`ulg2-mpm-cell-active-id`),P=g(v*27*y,_,`ulg2-mpm-cell-corners`),ne=g(b*3*16,_,`ulg2-mpm-red-partials`),F=g(48,j.STORAGE|j.COPY_SRC,`ulg2-mpm-metrics`),I=g(48,j.MAP_READ|j.COPY_DST,`ulg2-mpm-metrics-read`),L=e.materialBuf||e.materialsBuf,R=p.ulg_gpu_arena_wrap(L,`world.materialBuf`),z=Math.max(1,Math.floor((Number(L?.size)||128)/128)),re=p.ulg_gpu_arena_wrap(e.mpmMetaBuf,`world.mpmMetaBuf`),B=e.mpmParticlesBuf?p.ulg_gpu_arena_wrap(e.mpmParticlesBuf,`world.mpmParticlesBuf`):null,V=B?p.ulg_gpu_pipeline_compile(m.aos_soa_bridge,`mpm_import_aos`):null,H=B?p.ulg_gpu_pipeline_compile(m.soa_to_aos,`mpm_export_aos`):null,ie=p.ulg_gpu_pipeline_compile(m.bin_count,`mpm_bin_clear`),ae=p.ulg_gpu_pipeline_compile(m.bin_count,`mpm_bin_count`),U=p.ulg_gpu_pipeline_compile(m.prefix_scan,`mpm_scan_blocks`),W=p.ulg_gpu_pipeline_compile(m.prefix_scan,`mpm_scan_block_sums`),oe=p.ulg_gpu_pipeline_compile(m.prefix_scan,`mpm_scan_add_offsets`),G=p.ulg_gpu_pipeline_compile(m.bin_scatter,`mpm_bin_scatter_idx`),se=p.ulg_gpu_pipeline_compile(m.cell_sort,`mpm_cell_sort_idx`),ce=p.ulg_gpu_pipeline_compile(m.cell_reduce_p2g,`mpm_cell_reduce_p2g`),K=p.ulg_gpu_pipeline_compile(m.node_collect_update,`mpm_node_collect_update`),le=p.ulg_gpu_pipeline_compile(m.g2p_svd,`mpm_g2p_svd`),q=p.ulg_gpu_pipeline_compile(m.reduce_pass1,`mpm_reduce_pass1`),J=p.ulg_gpu_pipeline_compile(m.reduce_pass2,`mpm_reduce_pass2`),ue=V?p.ulg_gpu_bind_group_create(V,[[0,x],[1,B],[2,S]]):null,de=H?p.ulg_gpu_bind_group_create(H,[[0,x],[1,S],[2,B]]):null,Y=p.ulg_gpu_bind_group_create(ie,[[0,x],[2,C],[3,O],[4,A],[6,te]]),fe=p.ulg_gpu_bind_group_create(ae,[[0,x],[1,S],[2,C],[4,A],[5,N],[6,te]]),pe=p.ulg_gpu_bind_group_create(U,[[0,x],[1,C],[2,w],[3,D]]),X=p.ulg_gpu_bind_group_create(W,[[0,x],[3,D]]),me=p.ulg_gpu_bind_group_create(oe,[[0,x],[1,C],[2,w],[3,D],[4,T],[5,E]]),he=p.ulg_gpu_bind_group_create(G,[[0,x],[1,S],[2,T],[3,O]]),ge=p.ulg_gpu_bind_group_create(se,[[0,x],[1,A],[2,N],[3,E],[4,O]]),_e=p.ulg_gpu_bind_group_create(ce,[[0,x],[1,R],[2,re],[3,N],[4,E],[5,O],[6,S],[7,P]]),ve=p.ulg_gpu_bind_group_create(K,[[0,x],[1,te],[2,P],[3,ee]]),ye=p.ulg_gpu_bind_group_create(le,[[0,x],[1,R],[2,re],[3,O],[4,ee],[5,S]]),be=p.ulg_gpu_bind_group_create(q,[[0,x],[1,S],[2,ne]]),xe=p.ulg_gpu_bind_group_create(J,[[0,x],[1,ne],[2,F]]),Se=new ArrayBuffer(224),Ce=new Uint32Array(Se),Z=new Float32Array(Se),we=!!t.preloadedSoa,Te=!1,Ee=!1,De=!1,Oe={backend:`eshkol-v2`,precision:f.precision,hasReadback:!1,activeCount:0,moltenCount:0,fracturedCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,momentumKgMS:[0,0,0]};function ke(t){let n=Math.max(1e-6,Number(t)||1/60)/f.substeps;Ce[0]=a,Ce[1]=o,Ce[2]=s,Ce[3]=d,Ce[4]=i,Ce[5]=e.solidElemCount||0,Ce[6]=0,Ce[7]=0,Z[8]=e.mpmGrid.domainMinM[0],Z[9]=e.mpmGrid.domainMinM[1],Z[10]=e.mpmGrid.domainMinM[2],Z[11]=n,Z[12]=e.mpmGrid.dx,Z[13]=e.mpmGrid.dy,Z[14]=e.mpmGrid.dz,Z[15]=Number.isFinite(e.gravityY)?e.gravityY:-9.81,Z[16]=f.massRefKg,Z[17]=f.floorYM,Z[18]=f.muFriction,Z[19]=f.velDragS1,Z[27]=f.ambientTempK,Ce[39]=z,p.ulg_gpu_arena_write(x,Se),Te=!0}let Ae=Math.max(1,Math.ceil(i/64)),Q=Math.max(1,Math.ceil(d/64)),je=Math.max(Ae,Q),Me=Math.max(1,Math.ceil(d/512)),$=Math.max(1,Math.ceil(v/64)),Ne=Math.max(1,Math.ceil(a/4)),Pe=Math.max(1,Math.ceil(o/4)),Fe=Math.max(1,Math.ceil(s/4)),Ie=Object.freeze(Array.isArray(t.after)?[...t.after]:[]),Le=Object.freeze({id:`unified-mlsmpm-continuum`,lawNodeId:`law:unified-mlsmpm-continuum:eshkol-v2`,spatialAuthority:u.CANONICAL_SS_EPOCH,adapterMode:c.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`,`op-out:unified-mlsmpm-continuum`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`p_soa.vel_v0.w`,jLane:`p_soa.f0_j.w`}),conservedQuantities:Object.freeze([`mass`,`momentum`,`energy`]),validityDomain:Object.freeze({schroederChartAnchored:!0,zeroCasDeterministic:!0,precision:f.precision}),fallbackPolicy:l.DORMANT_SKIP,after:Ie,backend:`eshkol-v2`,precision:f.precision,handles:Object.freeze({pSoaH:S,gridOutH:ee,activeMetaH:A,cellCornersH:P,metricsH:F,rt:p}),isActive:e=>!!(e&&e.hasMpm&&e.mpmCapacity>0),setParams(e={}){!e||typeof e!=`object`||(e.substeps!==void 0&&Number.isFinite(Number(e.substeps))&&(f.substeps=Math.max(1,Math.min(64,Math.trunc(Number(e.substeps))))),e.massRefKg!==void 0&&Number.isFinite(Number(e.massRefKg))&&(f.massRefKg=Math.max(1e-4,Number(e.massRefKg))),e.floorYM!==void 0&&Number.isFinite(Number(e.floorYM))&&(f.floorYM=Number(e.floorYM)),e.muFriction!==void 0&&Number.isFinite(Number(e.muFriction))&&(f.muFriction=Math.max(0,Number(e.muFriction))),e.velDragS1!==void 0&&Number.isFinite(Number(e.velDragS1))&&(f.velDragS1=Math.max(0,Number(e.velDragS1))),e.ambientTempK!==void 0&&Number.isFinite(Number(e.ambientTempK))&&(f.ambientTempK=Math.max(1.9,Number(e.ambientTempK))))},prepareStep(e,t){Ee||ke(t)},encodeStep(e,t,n,r={}){return Le.encode(e,t,n,r)},encode(e,t,n,{readTelemetry:r=!1}={}){if(Ee||i<=0||t&&t.hasMpm===!1)return null;Te||ke(n);let a=p.ulg_gpu_encoder_wrap(e),o=[];!we&&V&&ue&&(o.push([V,ue,Ae,1,1]),we=!0);for(let e=0;e<f.substeps;e+=1)o.push([ie,Y,je,1,1]),o.push([ae,fe,Ae,1,1]),o.push([U,pe,Me,1,1]),o.push([W,X,1,1,1]),o.push([oe,me,Me,1,1]),o.push([G,he,Ae,1,1]),o.push([se,ge,$,1,1]),o.push({indirect:!0,pipeH:ce,bgH:_e,indirectBufH:A,offsetBytes:0}),o.push([K,ve,Ne,Pe,Fe]),o.push([le,ye,Ae,1,1]);f.syncAosEachStep&&H&&de&&o.push([H,de,Ae,1,1]);let s=p.ulg_gpu_arena_get(I),c=!!(r&&!De&&s.mapState===`unmapped`);return c&&(o.push([q,be,b,1,1]),o.push([J,xe,1,1,1])),p.ulg_gpu_dispatch_pass(a,o,`ulg2-eshkol-mpm-v2-batch`),p.ulg_gpu_encoder_release(a),c?(De=!0,e.copyBufferToBuffer(p.ulg_gpu_arena_get(F),0,s,0,48),async()=>{try{if(Ee)return Oe;if(await s.mapAsync(1),Ee){try{s.unmap()}catch{}return Oe}let e=new Float32Array(s.getMappedRange().slice(0));return s.unmap(),Oe={backend:`eshkol-v2`,precision:f.precision,hasReadback:!0,activeCount:Math.round(e[0]),totalMassKg:e[1],kineticEnergyJ:e[2],maxTempK:e[3],momentumKgMS:[e[4],e[5],e[6]],moltenMassKg:e[7],moltenCount:Math.round(e[8]),fracturedCount:Math.round(e[9]),maxDamage:e[10],maxEqPlastic:e[11]},Oe}catch{try{s.mapState===`mapped`&&s.unmap()}catch{}return Oe}finally{De=!1}}):null},getTelemetry:()=>({...Oe}),dispose(){Ee||(Ee=!0,p.ulg_gpu_destroy_owned(h))}});return Le}function te({hub:e,world:t,wgslSource:n,options:r={}}){let i=N(t,{...r,hub:e,wgslSource:n}),a=`ulg2.eshkol.mlsmpm.step`;return e&&typeof e.registerResidentStageExecutor==`function`&&e.registerResidentStageExecutor(a,({encoder:e,dt:n,readTelemetry:r=!1})=>(i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r}))),{stageId:a,operator:i,runStage({encoder:e,dt:n,readTelemetry:r=!1}){return i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r})},dispose(){i.dispose()}}}const P=Object.freeze({POINTS:`points`,AABB_BODIES:`aabb-bodies`,AABB_SUBS:`aabb-subs`}),ne=Object.freeze({ALWAYS:0,POS_W_GT_ZERO:1,HYBRID_BODY_INTACT:2,WORKSHOP_BODY_INTACT:3,WORKSHOP_SUB_INTACT:4}),F=512*512,I=Object.freeze({COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),L=`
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
`,R=`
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
`,z=`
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
`,re=`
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
`,B=`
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
`,V=new WeakMap;function H(e){let t=V.get(e);if(t)return t;let n=T(e,{label:`ulg-ss-dir-clear`,code:R,entryPoint:`ss_dir_clear_tiles`,bindings:[E(0,`uniform`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`storage`),E(4,`storage`)]}),r=T(e,{label:`ulg-ss-dir-count`,code:R,entryPoint:`ss_dir_count_entities`,bindings:[E(0,`uniform`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`storage`),E(4,`storage`)]}),i=[E(0,`uniform`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`storage`),E(4,`storage`),E(5,`storage`),E(6,`storage`)],a=T(e,{label:`ulg-ss-dir-scan-local`,code:z,entryPoint:`ss_dir_scan_local`,bindings:i}),o=T(e,{label:`ulg-ss-dir-scan-blocks`,code:z,entryPoint:`ss_dir_scan_blocks`,bindings:i}),s=T(e,{cacheKey:`ulg-ss-dir-scan-add-and-emit.v1`,label:`ulg-ss-dir-scan-add-and-emit`,code:re,entryPoint:`ss_dir_scan_add_and_emit`,bindings:[E(0,`uniform`),E(1,`read-only-storage`),E(2,`storage`),E(3,`storage`),E(4,`read-only-storage`),E(5,`storage`),E(6,`storage`)]}),c=T(e,{label:`ulg-ss-dir-bin`,code:B,entryPoint:`ss_dir_bin_entities`,bindings:[E(0,`uniform`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`read-only-storage`),E(4,`storage`),E(5,`storage`)]}),l=Object.freeze({clearPipe:n,countPipe:r,scanLocalPipe:a,scanBlocksPipe:o,scanAddAndEmitPipe:s,binPipe:c});return V.set(e,l),l}function ie({entityCapacity:e,maxMembers:t,tileDims:n,maxUniqueCells:r=null}={}){let i=Math.max(1,Math.trunc(Number(e)||1)),a=Math.max(i,Math.trunc(Number(t)||i)),o=Math.max(1,Math.trunc(Number(n?.[0])||1)),s=Math.max(1,Math.trunc(Number(n?.[1])||1)),c=Math.max(1,Math.trunc(Number(n?.[2])||1)),l=o*s*c;if(l>F)throw RangeError(`SchroederSpatialDirectory tile cell count (${o}x${s}x${c} = ${l}) exceeds 2-level Blelloch limit (${F})`);let u=Math.max(1,Math.min(l,Math.trunc(Number(r)||Math.min(l,a)))),d=48+u*5,f=d+(u+1),p=f+a,m=p+i,h=m+16,g=h+l;return Object.freeze({entityCapacity:i,maxMembers:a,maxUniqueCells:u,tileDims:Object.freeze([o,s,c]),tileCellCount:l,headerWords:48,keysOffsetWords:48,offsetsOffsetWords:d,membersOffsetWords:f,entityToCellOffsetWords:p,auxOffsetWords:m,tileLutOffsetWords:h,totalDirWords:g,totalDirBytes:Math.max(256,Math.ceil(g*4/16)*16)})}function ae(e,{label:t=`ulg-ss-directory`,chart:n=null,chartId:r=0,level:o=0,domainMinM:s=[-2,0,-2],domainMaxM:c=[2,4,2],cellSizeM:l=.25,tileDims:d=null,entityBuf:f,auxBodiesBuf:p=null,entityCount:m=0,entityCapacity:h=null,entityStrideFloats:g=12,posFloatOffset:_=0,ingestionMode:v=P.POINTS,activeFilter:y=ne.ALWAYS,aabbPadM:b=0,radiusScale:x=1,bodyStrideFloats:S=32,maxMembers:ee=null}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires a live WebGPU GPUDevice`);if(!f)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires an entityBuf GPUBuffer`);let C=v===P.AABB_SUBS?2:+(v===P.AABB_BODIES),T=Math.fround(Math.max(1e-4,Number(l)||.25)),E=[Number(s?.[0])||0,Number(s?.[1])||0,Number(s?.[2])||0],D=[Number(c?.[0])||E[0]+T,Number(c?.[1])||E[1]+T,Number(c?.[2])||E[2]+T],O=n||i({chartId:r,globalBaseLevel:0,localMinLevel:Math.min(0,Math.trunc(Number(o)||0)),localMaxLevel:Math.max(0,Math.trunc(Number(o)||0)),referenceSpacingM:T,localBaseSpacingM:T,originInParentUnits:E,label:`${t}-chart`}),k=[Number(O.originHi?.[0]??O.originInParentUnits?.[0]??E[0])+Number(O.originLo?.[0]??0),Number(O.originHi?.[1]??O.originInParentUnits?.[1]??E[1])+Number(O.originLo?.[1]??0),Number(O.originHi?.[2]??O.originInParentUnits?.[2]??E[2])+Number(O.originLo?.[2]??0)],A,j,M;for(Array.isArray(d)&&d.length===3?(A=Math.max(1,Math.trunc(Number(d[0])||1)),j=Math.max(1,Math.trunc(Number(d[1])||1)),M=Math.max(1,Math.trunc(Number(d[2])||1))):(A=Math.max(2,Math.ceil((D[0]-E[0])/T)),j=Math.max(2,Math.ceil((D[1]-E[1])/T)),M=Math.max(2,Math.ceil((D[2]-E[2])/T)));A*j*M>F;)if(A>=j&&A>=M&&A>2)A=Math.ceil(A*.5);else if(j>=M&&j>2)j=Math.ceil(j*.5);else if(M>2)M=Math.ceil(M*.5);else break;let N=[Math.floor((E[0]-k[0])/T),Math.floor((E[1]-k[1])/T),Math.floor((E[2]-k[2])/T)],te=Math.max(0,Math.trunc(Number(m)||0)),L=Math.max(1,te,Math.trunc(Number(h)||te)),R=C===0?L:L*8,z=ie({entityCapacity:L,maxMembers:ee??R,tileDims:[A,j,M]}),re=Math.max(16*1024*1024,Number(e.limits?.maxStorageBufferBindingSize)||128*1024*1024);if(z.totalDirBytes>re)throw RangeError(`SchroederSpatialDirectory buffer (${z.totalDirBytes} B) exceeds device maxStorageBufferBindingSize (${re} B)`);let B=Math.max(1,Math.ceil((z.tileCellCount+1)/512)),V=H(e),ae=(n,r)=>e.createBuffer({label:`${t}-${n}`,size:Math.max(64,Math.ceil(r/16)*16),usage:I.STORAGE|I.COPY_SRC|I.COPY_DST}),U=e.createBuffer({label:`${t}-params`,size:160,usage:I.UNIFORM|I.COPY_DST}),W=ae(`sse1-directory`,z.totalDirBytes),oe=ae(`tile-counts`,(z.tileCellCount+1)*4),G=ae(`tile-nonempty`,(z.tileCellCount+1)*4),se=ae(`tile-offsets`,(z.tileCellCount+1)*4),ce=ae(`tile-ranks`,(z.tileCellCount+1)*4),K=ae(`tile-cursors`,(z.tileCellCount+1)*4),le=ae(`block-sums`,Math.max(512,B)*8),q=p?null:ae(`dummy-aux`,64),J=p||q,ue=w(e,{layout:V.countPipe.bindGroupLayout,label:`${t}-bg-count`,entries:[{binding:0,resource:{buffer:U}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:J}},{binding:3,resource:{buffer:oe}},{binding:4,resource:{buffer:G}}]}),de=w(e,{layout:V.scanLocalPipe.bindGroupLayout,label:`${t}-bg-scan`,entries:[{binding:0,resource:{buffer:U}},{binding:1,resource:{buffer:oe}},{binding:2,resource:{buffer:G}},{binding:3,resource:{buffer:se}},{binding:4,resource:{buffer:ce}},{binding:5,resource:{buffer:le}},{binding:6,resource:{buffer:K}}]}),Y=w(e,{layout:V.scanAddAndEmitPipe.bindGroupLayout,label:`${t}-bg-scan-emit`,entries:[{binding:0,resource:{buffer:U}},{binding:1,resource:{buffer:oe}},{binding:2,resource:{buffer:se}},{binding:3,resource:{buffer:ce}},{binding:4,resource:{buffer:le}},{binding:5,resource:{buffer:K}},{binding:6,resource:{buffer:W}}]}),fe=w(e,{layout:V.binPipe.bindGroupLayout,label:`${t}-bg-bin`,entries:[{binding:0,resource:{buffer:U}},{binding:1,resource:{buffer:f}},{binding:2,resource:{buffer:J}},{binding:3,resource:{buffer:ce}},{binding:4,resource:{buffer:K}},{binding:5,resource:{buffer:W}}]}),pe=new ArrayBuffer(160),X=new Uint32Array(pe,0,28),me=new Int32Array(pe,0,28),he=new Float32Array(pe,112,8),ge=0,_e=te,ve=Number(b)||0,ye=T,be=[...k],xe=[...N],Se=!1;function Ce(t={}){return t.entityCount!==void 0&&(_e=Math.max(0,Math.min(z.entityCapacity,Math.trunc(Number(t.entityCount)||0)))),t.aabbPadM!==void 0&&Number.isFinite(Number(t.aabbPadM))&&(ve=Math.max(0,Number(t.aabbPadM))),t.cellSizeM!==void 0&&Number(t.cellSizeM)>1e-4&&(ye=Math.fround(Number(t.cellSizeM))),Array.isArray(t.chartOrigin)&&t.chartOrigin.length===3&&(be=t.chartOrigin.map(e=>Number(e)||0)),Array.isArray(t.tileMin)&&t.tileMin.length===3&&(xe=t.tileMin.map(e=>Math.trunc(Number(e)||0))),ge=ge+1>>>0,ge===0&&(ge=1),X[0]=_e>>>0,X[1]=z.entityCapacity>>>0,X[2]=z.maxUniqueCells>>>0,X[3]=z.maxMembers>>>0,X[4]=A>>>0,X[5]=j>>>0,X[6]=M>>>0,X[7]=z.tileCellCount>>>0,me[8]=xe[0]|0,me[9]=xe[1]|0,me[10]=xe[2]|0,me[11]=Math.trunc(Number(o)||0)|0,X[12]=O.chartId>>>0,X[13]=ge>>>0,X[14]=C>>>0,X[15]=Math.trunc(Number(y)||0)>>>0,X[16]=Math.max(4,Math.trunc(Number(g)||12))>>>0,X[17]=Math.max(0,Math.trunc(Number(_)||0))>>>0,X[18]=z.keysOffsetWords>>>0,X[19]=z.offsetsOffsetWords>>>0,X[20]=z.membersOffsetWords>>>0,X[21]=z.entityToCellOffsetWords>>>0,X[22]=z.auxOffsetWords>>>0,X[23]=z.tileLutOffsetWords>>>0,X[24]=z.totalDirWords>>>0,X[25]=B>>>0,X[26]=0,X[27]=0,he[0]=be[0],he[1]=be[1],he[2]=be[2],he[3]=ye,he[4]=1/ye,he[5]=ve,he[6]=Number(x)||1,he[7]=Math.max(32,Math.trunc(Number(S)||32)),e.queue.writeBuffer(U,0,pe),ge}Ce();let Z=Math.max(1,Math.ceil((z.tileCellCount+1)/64));function we(e,{entityCountOverride:t=null}={}){if(Se)return;let n=t===null?_e:Math.max(0,Math.min(z.entityCapacity,Math.trunc(Number(t)||0))),r=n>0?Math.ceil(n/64):0;e.setPipeline(V.clearPipe.pipeline),e.setBindGroup(0,ue),e.dispatchWorkgroups(Z),r>0&&(e.setPipeline(V.countPipe.pipeline),e.setBindGroup(0,ue),e.dispatchWorkgroups(r)),e.setPipeline(V.scanLocalPipe.pipeline),e.setBindGroup(0,de),e.dispatchWorkgroups(B),B>1&&(e.setPipeline(V.scanBlocksPipe.pipeline),e.setBindGroup(0,de),e.dispatchWorkgroups(1)),e.setPipeline(V.scanAddAndEmitPipe.pipeline),e.setBindGroup(0,Y),e.dispatchWorkgroups(B),r>0&&(e.setPipeline(V.binPipe.pipeline),e.setBindGroup(0,fe),e.dispatchWorkgroups(r))}function Te(e,n={}){if(Se)return;let r=e.beginComputePass({label:`${t}-build-sse1`});we(r,n),r.end()}let Ee=[U,W,oe,G,se,ce,K,le,...q?[q]:[]];return Object.freeze({schema:`peercompute.ulg.schroeder-spatial-directory-gpu.v1`,directoryAbiSchema:a,spatialAuthority:u.CANONICAL_SS_EPOCH,label:t,scaleChart:O,level:Math.trunc(Number(o)||0),layout:z,get cellSizeM(){return ye},get chartOrigin(){return Object.freeze([...be])},get tileMin(){return Object.freeze([...xe])},get generationId(){return ge},get directoryBuf(){return W},writeParams:Ce,encodeBuildInPass:we,encodeBuild:Te,dispose(){if(!Se){Se=!0;for(let e of Ee)try{e.destroy()}catch{}}}})}const U={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256};function W(e,t={}){let n=e.device,r=t.wgslSource;if(!r||typeof r!=`string`)throw TypeError(`[ulg2-sse1-mpm] options.wgslSource (emitted by eshkol_emit_mpm_sse1_wgsl) is required`);let i=Math.max(1,Math.trunc(Number(e.mpmCapacity)||0)),a=Math.trunc(Number(e.mpmGrid?.nx)||0),o=Math.trunc(Number(e.mpmGrid?.ny)||0),s=Math.trunc(Number(e.mpmGrid?.nz)||0);if(a<8||o<8||s<8)throw RangeError(`[ulg2-sse1-mpm] Grid dims (${a}x${o}x${s}) must each be >= 8`);let d=a*o*s;if(!Number.isSafeInteger(d)||d>262144)throw RangeError(`[ulg2-sse1-mpm] nodeCount ${d} exceeds 262144`);let f=Number(e.mpmGrid.dx),p=Number(e.mpmGrid.dy),m=Number(e.mpmGrid.dz);if(!Number.isFinite(f)||f<=0||!Number.isFinite(p)||p<=0||!Number.isFinite(m)||m<=0)throw RangeError(`[ulg2-sse1-mpm] Grid spacing (${f}, ${p}, ${m}) must be finite and > 0`);if(Math.abs(p-f)>1e-6*f||Math.abs(m-f)>1e-6*f)throw RangeError(`[ulg2-sse1-mpm] SSE1 directory requires isotropic spacing dx===dy===dz (got ${f}, ${p}, ${m})`);let h=e.mpmGrid.domainMinM;if(!h||!Number.isFinite(h[0])||!Number.isFinite(h[1])||!Number.isFinite(h[2]))throw RangeError(`[ulg2-sse1-mpm] world.mpmGrid.domainMinM must contain 3 finite coordinates`);let g={substeps:Math.max(1,Math.min(64,Math.trunc(Number(t.substeps)||12))),massRefKg:Math.max(1e-6,Number(t.massRefKg)||1),floorYM:Number.isFinite(t.floorYM)?t.floorYM:h[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.35,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):0,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):293.15,ambientPressurePa:Number.isFinite(t.ambientPressurePa)&&t.ambientPressurePa>=0?t.ambientPressurePa:101325,ambientAirRhoKgM3:Number.isFinite(t.ambientAirRhoKgM3)&&t.ambientAirRhoKgM3>=0?t.ambientAirRhoKgM3:0,ambientHumidity:Number.isFinite(t.ambientHumidity)?Math.max(0,Math.min(1,t.ambientHumidity)):.5,ambientNucleiNorm:Number.isFinite(t.ambientNucleiNorm)?Math.max(0,Math.min(1,t.ambientNucleiNorm)):0,ambientRadiationEnabled:t.ambientRadiationEnabled!==!1,gravityVec:Array.isArray(t.gravityVec)&&t.gravityVec.length===3?t.gravityVec.map((e,t)=>Number.isFinite(Number(e))?Number(e):t===1?-9.81:0):[0,Number.isFinite(e.gravityY)?e.gravityY:-9.81,0],lawFlagsMask:Number.isInteger(t.lawFlagsMask)?t.lawFlagsMask>>>0:0,repWeight:Number.isFinite(t.repWeight)?Math.max(1,t.repWeight):1,precision:t.precision===`sf64`?`sf64`:`f32`,syncAosEachStep:t.syncAosEachStep===!0,enableSparseBrickAtlas:t.enableSparseBrickAtlas!==!1,marchingCubesIsovalue:Number.isFinite(t.marchingCubesIsovalue)?t.marchingCubesIsovalue:.15},_=k(n,{hub:t.hub||null}),v=M(r),y=[],b=(e,t,n)=>{let r=_.ulg_gpu_arena_alloc(e,t,n);return y.push(r),r},x=null,S=null,ee=null,C,w,T,E,D,O,A,j,N,te,F,I,L,R,z,re,B,V,H,ie,W,oe,G,se,ce,K,le,q,J,ue,de,Y,fe,pe,X,me,he,ge,_e,ve,ye=1,be=U.STORAGE|U.COPY_SRC|U.COPY_DST,xe=(a-2)*(o-2)*(s-2),Se=Math.min(xe,i),Ce=g.precision===`sf64`?48:32,Z=Math.max(1,Math.ceil(i/256)),we=Math.ceil(a/8),Te=Math.ceil(o/8),Ee=Math.ceil(s/8),De=we*Te*Ee,Oe=De*512;try{C=b(224,U.UNIFORM|U.COPY_DST,`ulg2-sse1-params`),w=b(9*i*16,be,`ulg2-sse1-p-soa`),T=b(2*d*16,be,`ulg2-sse1-grid-out`),E=b(16,be|U.INDIRECT,`ulg2-sse1-active-meta`),D=b(Se*27*Ce,be,`ulg2-sse1-cell-corners`),O=b(Z*3*16,be,`ulg2-sse1-red-partials`),A=b(48,U.STORAGE|U.COPY_SRC,`ulg2-sse1-metrics`),j=b(48,U.MAP_READ|U.COPY_DST,`ulg2-sse1-metrics-read`),N=b(Math.max(16,De*4),be,`ulg2-mc-brick-dir`),te=b(De*16*4,be,`ulg2-mc-active-brick-rows`),F=b(Oe*8*4,be,`ulg2-mc-atlas`),I=b(Oe*4,be,`ulg2-mc-cand-voxels`),L=b(16,be|U.INDIRECT,`ulg2-mc-cand-indirect`);let r=_.ulg_gpu_arena_get(w);x=ae(n,{label:`${e.label||`ulg2`}-mpm-sse1-dir`,domainMinM:[h[0]+.5*f,h[1]+.5*p,h[2]+.5*m],domainMaxM:[h[0]+(a-1.5)*f,h[1]+(o-1.5)*p,h[2]+(s-1.5)*m],cellSizeM:f,tileDims:[a-2,o-2,s-2],entityBuf:r,entityCount:i,entityCapacity:i,entityStrideFloats:4,posFloatOffset:0,ingestionMode:P.POINTS,activeFilter:ne.POS_W_POSITIVE,maxMembers:i}),R=_.ulg_gpu_arena_wrap(x.directoryBuf,`ssDir.directoryBuf`);let c=e.materialBuf||e.materialsBuf,l=_.ulg_gpu_arena_wrap(c,`world.materialBuf`);ye=Math.max(1,Math.floor((Number(c?.size)||128)/128));let u=_.ulg_gpu_arena_wrap(e.mpmMetaBuf,`world.mpmMetaBuf`),y=e.mpmParticlesBuf?_.ulg_gpu_arena_wrap(e.mpmParticlesBuf,`world.mpmParticlesBuf`):null;z=y?_.ulg_gpu_pipeline_compile(v.aos_soa_bridge,`mpm_import_aos`):null,re=y?_.ulg_gpu_pipeline_compile(v.soa_to_aos,`mpm_export_aos`):null,B=_.ulg_gpu_pipeline_compile(v.sse1_prep_indirect,`mpm_sse1_prep_indirect`),V=_.ulg_gpu_pipeline_compile(v.sse1_cell_sort,`mpm_sse1_cell_sort`),H=_.ulg_gpu_pipeline_compile(v.sse1_cell_reduce_p2g,`mpm_sse1_cell_reduce_p2g`),ie=_.ulg_gpu_pipeline_compile(v.sse1_node_collect_update,`mpm_sse1_node_collect_update`),W=_.ulg_gpu_pipeline_compile(v.sse1_g2p_svd,`mpm_sse1_g2p_svd`),oe=_.ulg_gpu_pipeline_compile(v.sparse_brick_clear,`mpm_brick_clear`),G=_.ulg_gpu_pipeline_compile(v.sparse_brick_mark,`mpm_brick_mark`),se=_.ulg_gpu_pipeline_compile(v.sparse_brick_alloc,`mpm_brick_alloc`),ce=_.ulg_gpu_pipeline_compile(v.sparse_brick_pack,`mpm_brick_pack`),K=_.ulg_gpu_pipeline_compile(v.reduce_pass1,`mpm_reduce_pass1`),le=_.ulg_gpu_pipeline_compile(v.reduce_pass2,`mpm_reduce_pass2`),q=z?_.ulg_gpu_bind_group_create(z,[[0,C],[1,y],[2,w]]):null,J=re?_.ulg_gpu_bind_group_create(re,[[0,C],[1,w],[2,y]]):null,ue=_.ulg_gpu_bind_group_create(B,[[0,C],[1,R],[2,E]]),de=_.ulg_gpu_bind_group_create(V,[[0,C],[1,R]]),Y=_.ulg_gpu_bind_group_create(H,[[0,C],[1,l],[2,u],[3,R],[4,w],[5,D]]),fe=_.ulg_gpu_bind_group_create(ie,[[0,C],[1,R],[2,D],[3,T]]),pe=_.ulg_gpu_bind_group_create(W,[[0,C],[1,l],[2,u],[3,R],[4,T],[5,w]]),X=_.ulg_gpu_bind_group_create(oe,[[1,N]]),me=_.ulg_gpu_bind_group_create(G,[[0,C],[1,T],[2,N]]),he=_.ulg_gpu_bind_group_create(se,[[1,N],[2,te],[3,L]]),ge=_.ulg_gpu_bind_group_create(ce,[[0,C],[1,T],[2,N],[3,F],[4,I]]),_e=_.ulg_gpu_bind_group_create(K,[[0,C],[1,w],[2,O]]),ve=_.ulg_gpu_bind_group_create(le,[[0,C],[1,O],[2,A]]),g.enableSparseBrickAtlas&&typeof t.createSparseBrickVolumeDescriptor==`function`&&typeof t.createSurfaceExtractor==`function`&&(ee=t.createSparseBrickVolumeDescriptor({device:n,dims:[a,o,s],brickSize:8,directoryBuffer:_.ulg_gpu_arena_get(N),directoryOffset:0,directoryCount:De,directorySentinel:4294967295,activeBrickRowsBuffer:_.ulg_gpu_arena_get(te),activeBrickCount:De,activeBrickRowStrideU32:16,activeBrickAtlasCellOffsetLane:7,atlasBuffer:_.ulg_gpu_arena_get(F),atlasCellCount:Oe,atlasCellStrideFloats:8,atlasScalarLane:0,candidateVoxelIdsBuffer:_.ulg_gpu_arena_get(I),candidateVoxelCount:Oe,candidateDispatchIndirectBuffer:_.ulg_gpu_arena_get(L),candidateDispatchIndirectOffsetBytes:0,backgroundValue:0,label:`${e.label||`ulg2`}-mpm-sparse-brick-volume`}),S=t.createSurfaceExtractor({device:n,volume:ee}))}catch(e){try{S?.dispose?.()}catch{}try{x?.dispose?.()}catch{}throw _.ulg_gpu_destroy_owned(y),e}let ke=new ArrayBuffer(224),Ae=new Uint32Array(ke),Q=new Float32Array(ke),je=!!t.preloadedSoa,Me=!1,$=!0,Ne=NaN,Pe=``,Fe=!1,Ie=!1,Le=null,Re={backend:`eshkol-sse1-v2`,precision:g.precision,hasReadback:!1,activeCount:0,representedEntityCount:0,moltenCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,momentumKgMS:[0,0,0]};function ze(t){let n=Number.isFinite(t)&&t>=0?t:1/60,r=n>0?Math.max(1e-7,n)/g.substeps:0,c=Number.isFinite(g.gravityVec[0])?g.gravityVec[0]:0,l=Number.isFinite(g.gravityVec[1])?g.gravityVec[1]:Number.isFinite(e.gravityY)?e.gravityY:-9.81,u=Number.isFinite(g.gravityVec[2])?g.gravityVec[2]:0;Ae[0]=a,Ae[1]=o,Ae[2]=s,Ae[3]=d,Ae[4]=i,Ae[5]=e.solidElemCount||0,Ae[6]=g.lawFlagsMask>>>0,Ae[7]=0,Q[8]=h[0],Q[9]=h[1],Q[10]=h[2],Q[11]=r,Q[12]=f,Q[13]=p,Q[14]=m,Q[15]=l,Q[16]=g.massRefKg,Q[17]=g.floorYM,Q[18]=g.muFriction,Q[19]=g.velDragS1,Q[20]=c,Q[21]=l,Q[22]=u,Q[23]=1,Q[24]=g.ambientHumidity,Q[25]=g.ambientNucleiNorm,Q[26]=0,Q[27]=g.ambientTempK,Ae[39]=ye,Q[48]=g.repWeight,Q[49]=0,Q[50]=g.ambientPressurePa,Q[51]=g.ambientAirRhoKgM3,Q[52]=+!!g.ambientRadiationEnabled,Q[53]=0,Q[54]=0,Q[55]=0,_.ulg_gpu_arena_write(C,ke),x.writeParams({entityCount:i}),Me=!0,$=!1,Ne=n,Pe=`${c},${l},${u}`}let Be=Math.max(1,Math.ceil(i/64)),Ve=Math.max(1,Math.ceil(Se/64)),He=Math.max(1,Math.ceil(De/64)),Ue=Math.max(1,Math.ceil(a/4)),We=Math.max(1,Math.ceil(o/4)),Ge=Math.max(1,Math.ceil(s/4)),Ke=we*2,qe=Te*2,Je=Ee*2,Ye=Object.freeze(Array.isArray(t.after)?[...t.after]:[]),Xe=Object.freeze({id:t.id||`unified-mlsmpm-continuum`,lawNodeId:`law:unified-mlsmpm-continuum:eshkol-sse1-v2`,spatialAuthority:u.CANONICAL_SS_EPOCH,adapterMode:c.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`,`op-out:unified-mlsmpm-continuum`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`p_soa.vel_v0.w`,jLane:`p_soa.f0_j.w`}),conservedQuantities:Object.freeze([`mass`,`momentum`,`energy`]),validityDomain:Object.freeze({schroederChartAnchored:!0,sse1Native:!0,zeroCasDeterministic:!0,precision:g.precision,repWeight:g.repWeight}),fallbackPolicy:l.DORMANT_SKIP,after:Ye,backend:`eshkol-sse1-v2`,precision:g.precision,handles:Object.freeze({pSoaH:w,gridOutH:T,activeMetaH:E,cellCornersH:D,metricsH:A,brickDirH:N,activeBrickRowsH:te,atlasH:F,candVoxelsH:I,candIndirectH:L,ssDir:x,rt:_}),isActive:e=>!!(e&&e.hasMpm&&e.mpmCapacity>0),setParams(t={}){if(!(!t||typeof t!=`object`)){if(t.substeps!==void 0){let e=Number(t.substeps);if(!Number.isFinite(e)||e<1)throw RangeError(`[ulg2-sse1-mpm] Invalid substeps: ${t.substeps}`);g.substeps=Math.max(1,Math.min(64,Math.trunc(e))),$=!0}if(t.repWeight!==void 0){let e=Number(t.repWeight);if(!Number.isFinite(e)||e<1)throw RangeError(`[ulg2-sse1-mpm] Invalid repWeight: ${t.repWeight}`);g.repWeight=e,$=!0}if(t.marchingCubesIsovalue!==void 0){let e=Number(t.marchingCubesIsovalue);if(!Number.isFinite(e))throw RangeError(`[ulg2-sse1-mpm] Invalid marchingCubesIsovalue: ${t.marchingCubesIsovalue}`);g.marchingCubesIsovalue=e}if(t.massRefKg!==void 0){let e=Number(t.massRefKg);if(!Number.isFinite(e)||e<=0)throw RangeError(`[ulg2-sse1-mpm] Invalid massRefKg: ${t.massRefKg}`);g.massRefKg=Math.max(1e-6,e),$=!0}if(t.ambientTempK!==void 0){let e=Number(t.ambientTempK);Number.isFinite(e)&&e>=1.9&&(g.ambientTempK=e,$=!0)}if(t.floorYM!==void 0&&Number.isFinite(Number(t.floorYM))&&(g.floorYM=Number(t.floorYM),$=!0),t.muFriction!==void 0&&Number.isFinite(Number(t.muFriction))&&(g.muFriction=Math.max(0,Number(t.muFriction)),$=!0),t.velDragS1!==void 0&&Number.isFinite(Number(t.velDragS1))&&(g.velDragS1=Math.max(0,Number(t.velDragS1)),$=!0),t.ambientPressurePa!==void 0&&Number.isFinite(Number(t.ambientPressurePa))&&Number(t.ambientPressurePa)>=0){let e=Number(t.ambientPressurePa);e!==g.ambientPressurePa&&(g.ambientPressurePa=e,$=!0)}if(t.ambientAirRhoKgM3!==void 0&&Number.isFinite(Number(t.ambientAirRhoKgM3))){let e=Math.max(0,Number(t.ambientAirRhoKgM3));e!==g.ambientAirRhoKgM3&&(g.ambientAirRhoKgM3=e,$=!0)}if(t.ambientHumidity!==void 0&&Number.isFinite(Number(t.ambientHumidity))){let e=Math.max(0,Math.min(1,Number(t.ambientHumidity)));e!==g.ambientHumidity&&(g.ambientHumidity=e,$=!0)}if(t.ambientNucleiNorm!==void 0&&Number.isFinite(Number(t.ambientNucleiNorm))){let e=Math.max(0,Math.min(1,Number(t.ambientNucleiNorm)));e!==g.ambientNucleiNorm&&(g.ambientNucleiNorm=e,$=!0)}if(t.ambientRadiationEnabled!==void 0){let e=!!t.ambientRadiationEnabled;e!==g.ambientRadiationEnabled&&(g.ambientRadiationEnabled=e,$=!0)}if(Array.isArray(t.gravityVec)&&t.gravityVec.length===3){let n=t.gravityVec.map((e,t)=>Number.isFinite(Number(e))?Number(e):t===1?-9.81:0);(n[0]!==g.gravityVec[0]||n[1]!==g.gravityVec[1]||n[2]!==g.gravityVec[2])&&(g.gravityVec=n,e.gravityY=n[1],$=!0)}if(t.lawFlagsMask!==void 0&&Number.isInteger(t.lawFlagsMask)){let e=t.lawFlagsMask>>>0;e!==g.lawFlagsMask&&(g.lawFlagsMask=e,$=!0)}}},markAosDirty(){je=!1},prepareStep(e,t){Fe||ze(t)},encodeStep(e,t,n,r={}){return Xe.encode(e,t,n,r)},encode(t,n,r,{readTelemetry:a=!1,extractSurface:o=!1,preBurstHook:s=null,preP2gSubstepHook:c=null,postSubstepHook:l=null,postBurstHook:u=null}={}){if(Fe||i<=0||n&&n.hasMpm===!1)return null;let d=Number.isFinite(r)&&r>=0?r:1/60;n&&Number.isFinite(n.gravityY)&&n.gravityY!==e.gravityY&&(e.gravityY=n.gravityY,g.gravityVec[1]=n.gravityY);let f=`${g.gravityVec[0]},${g.gravityVec[1]},${g.gravityVec[2]}`;(!Me||$||d!==Ne||f!==Pe)&&ze(d);let p=t.beginComputePass({label:`ulg2-eshkol-sse1-mpm-pass`});typeof s==`function`&&s(p,d),!je&&z&&q&&(p.setPipeline(_.ulg_gpu_pipeline_get(z)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(q)),p.dispatchWorkgroups(Be),je=!0);let m=_.ulg_gpu_arena_get(E),h=d>0?Math.max(1e-7,d)/g.substeps:0;for(let e=0;e<g.substeps;e+=1)x.encodeBuildInPass(p,{entityCountOverride:i}),p.setPipeline(_.ulg_gpu_pipeline_get(B)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(ue)),p.dispatchWorkgroups(1),p.setPipeline(_.ulg_gpu_pipeline_get(V)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(de)),p.dispatchWorkgroups(Ve),typeof c==`function`&&c(p,h,e),p.setPipeline(_.ulg_gpu_pipeline_get(H)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(Y)),p.dispatchWorkgroupsIndirect(m,0),p.setPipeline(_.ulg_gpu_pipeline_get(ie)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(fe)),p.dispatchWorkgroups(Ue,We,Ge),p.setPipeline(_.ulg_gpu_pipeline_get(W)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(pe)),p.dispatchWorkgroups(Be),typeof l==`function`&&l(p,h,e);g.syncAosEachStep&&re&&J&&(p.setPipeline(_.ulg_gpu_pipeline_get(re)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(J)),p.dispatchWorkgroups(Be)),typeof u==`function`&&u(p,d),g.enableSparseBrickAtlas&&(o||S)&&(p.setPipeline(_.ulg_gpu_pipeline_get(oe)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(X)),p.dispatchWorkgroups(He),p.setPipeline(_.ulg_gpu_pipeline_get(G)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(me)),p.dispatchWorkgroups(Ue,We,Ge),p.setPipeline(_.ulg_gpu_pipeline_get(se)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(he)),p.dispatchWorkgroups(1),p.setPipeline(_.ulg_gpu_pipeline_get(ce)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(ge)),p.dispatchWorkgroups(Ke,qe,Je));let v=_.ulg_gpu_arena_get(j),y=!!(a&&!Ie&&v.mapState===`unmapped`);return y&&(p.setPipeline(_.ulg_gpu_pipeline_get(K)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(_e)),p.dispatchWorkgroups(Z),p.setPipeline(_.ulg_gpu_pipeline_get(le)),p.setBindGroup(0,_.ulg_gpu_bind_group_get(ve)),p.dispatchWorkgroups(1)),p.end(),y?(Ie=!0,t.copyBufferToBuffer(_.ulg_gpu_arena_get(A),0,v,0,48),async()=>{try{if(Fe)return Re;if(await v.mapAsync(1),Fe){try{v.unmap()}catch{}return Re}let e=new Float32Array(v.getMappedRange().slice(0));return v.unmap(),Re={backend:`eshkol-sse1-v2`,precision:g.precision,hasReadback:!0,activeCount:Math.round(e[0]),totalMassKg:e[1],kineticEnergyJ:e[2],maxTempK:e[3],momentumKgMS:[e[4],e[5],e[6]],moltenMassKg:e[7],moltenCount:Math.round(e[8]),representedEntityCount:Math.round(e[9]),maxDamage:e[10],maxEqPlastic:e[11]},Re}catch{try{v.mapState===`mapped`&&v.unmap()}catch{}return Re}finally{Ie=!1}}):null},async encodeSparseSurfaceInEncoder(e,{isovalue:t=g.marchingCubesIsovalue,vertexRowsBudget:n=131072}={}){return Fe||!S?null:(Le=await S.extractSurface({isovalue:t,ownsBuffer:!0,readbackMode:`no-full-readback`,vertexRowsBudget:n,commandEncoder:e}),Le)},getLastSurfaceExecution:()=>Le,getTelemetry:()=>({...Re}),dispose(){if(!Fe){Fe=!0;try{S?.dispose?.()}catch{}try{x.dispose()}catch{}_.ulg_gpu_destroy_owned(y)}}});return Xe}function oe({hub:e,world:t,wgslSource:n,options:r={}}){let i=W(t,{...r,hub:e,wgslSource:n}),a=`ulg2.eshkol.sse1.mlsmpm.step`;return e&&typeof e.registerResidentStageExecutor==`function`&&e.registerResidentStageExecutor(a,({encoder:e,dt:n,readTelemetry:r=!1,extractSurface:a=!1})=>(i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r,extractSurface:a}))),{stageId:a,operator:i,async stepWithSurface({encoder:e,dt:n,readTelemetry:r=!1,extractSurface:a=!0}){return i.prepareStep(t,n),{readFn:i.encodeStep(e,t,n,{readTelemetry:r,extractSurface:a}),surfExec:a?await i.encodeSparseSurfaceInEncoder(e):null}},dispose(){if(e&&typeof e.unregisterResidentStageExecutor==`function`)try{e.unregisterResidentStageExecutor(a)}catch{}i.dispose()}}}const G=new Map;function se(e,t,{target:n=`sse1`,precision:r=`f32`}={}){if(!e||typeof e.ccall!=`function`)throw TypeError(`[ulg2-canonical-mpm] Expected initialized ulg_mpm_emitter WASM module`);if(typeof t!=`string`||t.trim().length===0)throw TypeError(`[ulg2-canonical-mpm] Non-empty .esk source is required`);let i=+(r===`sf64`),a=n===`standalone`?`eshkol_mpm_compile_esk_to_wgsl_alloc`:`eshkol_mpm_compile_esk_to_sse1_wgsl_alloc`,o=`${a}:${i}:${t}`,s=G.get(o);if(s)return s;let c=e.ccall(a,`number`,[`string`,`number`],[t,i]);if(!c)throw Error(`[ulg2-canonical-mpm] Fail-closed .esk compilation rejected (${a}, sf64=${i})`);let l;try{l=e.UTF8ToString(c)}finally{e._free(c)}return G.set(o,l),l}function ce(e,t={}){let n=t.mode===`standalone`?`standalone`:`sse1`,r=t.wgslSource||(t.emitterMod&&t.eskSource?se(t.emitterMod,t.eskSource,{target:n,precision:t.precision===`sf64`?`sf64`:`f32`}):null);if(!r)throw TypeError(`[ulg2-canonical-mpm] Supply either wgslSource or { emitterMod, eskSource }`);if(n===`standalone`){if(t.repWeight!==void 0&&Number(t.repWeight)>1)throw RangeError(`[ulg2-canonical-mpm] standalone mode does not support repWeight > 1; use mode="sse1"`);return t.hub?te({hub:t.hub,world:e,wgslSource:r,options:t}).operator:N(e,{...t,wgslSource:r})}return t.hub?oe({hub:t.hub,world:e,wgslSource:r,options:t}).operator:W(e,{...t,wgslSource:r})}const K=8.314462618,le=b(),q=Object.freeze(Object.assign(Object.create(null),{water:`H2O`,ice:`H2O`,steam:`H2O`,h2o:`H2O`,iron:`Fe`,fe:`Fe`,sodium:`Na`,na:`Na`,cesium:`Cs`,cs:`Cs`,fluorine:`F2`,f:`F2`,f2:`F2`,chlorine:`Cl2`,cl:`Cl2`,cl2:`Cl2`,hydrogen:`H2`,h:`H2`,h2:`H2`,oxygen:`O2`,o:`O2`,o2:`O2`,nitrogen:`N2`,n:`N2`,n2:`N2`,air:`N2`,"room-air":`N2`,"dry-air":`N2`,"humid-air":`N2`,"ambient-air":`N2`,naoh:`NaOH`,hona:`NaOH`,csf:`CsF`,fcs:`CsF`,calcium:`Ca`,ca:`Ca`,cacl2:`CaCl2`,potassium:`K`,k:`K`,koh:`KOH`,lithium:`Li`,li:`Li`,lioh:`LiOH`,aluminum:`Al`,aluminium:`Al`,al:`Al`,al2o3:`Al2O3`,fe2o3:`Fe2O3`,copper:`Cu`,cu:`Cu`,gold:`Au`,au:`Au`,sulfur:`S`,s:`S`,fes:`FeS`,carbon:`C`,c:`C`,co2:`CO2`,methane:`CH4`,ch4:`CH4`,argon:`Ar`,ar:`Ar`,helium:`He`,he:`He`,bromine:`Br2`,br:`Br2`,br2:`Br2`,iodine:`I2`,i:`I2`,i2:`I2`,mercury:`Hg`,hg:`Hg`,cobalt:`Co`,co:`Co`,magnesium:`Mg`,mg:`Mg`,zinc:`Zn`,zn:`Zn`,silver:`Ag`,ag:`Ag`,tungsten:`W`,w:`W`,titanium:`Ti`,ti:`Ti`,gallium:`Ga`,ga:`Ga`,tin:`Sn`,sn:`Sn`,lead:`Pb`,pb:`Pb`})),J=new Set([`air`,`room-air`,`dry-air`,`humid-air`,`ambient-air`]);function ue(e){let t=String(e||``).trim().toLowerCase();return t===`air~o2`?!1:J.has(t)||t.startsWith(`air~`)}const de=Object.freeze({"active-metal-water-hydroxide":Object.freeze({eaBaseK:2100,preExpS1:1400,bepAlpha:0,etBeta:0}),"acid-base-neutralization":Object.freeze({eaBaseK:2200,preExpS1:800,bepAlpha:0,etBeta:0}),"metal-acid-displacement":Object.freeze({eaBaseK:2400,preExpS1:600,bepAlpha:0,etBeta:0}),"binary-ionic-synthesis":Object.freeze({eaBaseK:8500,preExpS1:2200,bepAlpha:.08,etBeta:2200}),"binary-covalent-synthesis":Object.freeze({eaBaseK:7600,preExpS1:5e4,bepAlpha:.06,etBeta:1400}),"fuel-and-hydrocarbon-combustion":Object.freeze({eaBaseK:9400,preExpS1:1e8,bepAlpha:.04,etBeta:0}),"metal-oxide-redox-displacement":Object.freeze({eaBaseK:9800,preExpS1:18e5,bepAlpha:0,etBeta:0}),"high-temp-gasification-and-nox":Object.freeze({eaBaseK:13200,preExpS1:1e6,bepAlpha:.02,etBeta:0})});function Y(e,t){let n=Number(e);return Number.isFinite(n)&&n>0?n:t}function fe(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t^=i,t=Math.imul(t,16777619)>>>0,n^=i+r&255,n=Math.imul(n,2246822507)>>>0}return`${(t>>>0).toString(16).padStart(8,`0`)}${(n>>>0).toString(16).padStart(8,`0`)}`}function pe(e){let t=String(e||``).trim();if(!t)return``;try{let e=v(t);if(e&&e.elementCount>=2)return e.formula}catch{}let n=t.toLowerCase();if(Object.hasOwn(q,n))return q[n];if(n===`air~o2`)return`O2`;if(n.startsWith(`air~`))return`N2`;try{let e=v(t);if(e&&e.elementCount>0)return e.formula}catch{}return t}function X(e){let t=pe(e);if(!t)return null;try{let e=v(t);if(e&&e.elementCount>0)return e}catch{}return null}function me(e,t){if(!Array.isArray(e))return null;let n=String(t).toLowerCase();return e.find(e=>String(e?.name||``).toLowerCase()===n)||null}function he(e){let t=e?.temperatureRangeK||e?.temperatureRange;return Array.isArray(t)&&t.length>=2&&Number.isFinite(Number(t[1]))?Number(t[1]):NaN}function ge(e){let t=new Map;if(!e?.metadata||!e?.records)return t;let n=Number(e.recordStrideFloats)||12,r=e.records;for(let i of e.metadata){let e=String(i?.material||``).trim();if(!e)continue;let a=Object.create(null),o=Number(i.phaseOffset)||0,s=Array.isArray(i.phaseNames)?i.phaseNames:[];for(let e=0;e<s.length;e+=1){let t=(o+e)*n;t+11>=r.length||(a[String(s[e]).toLowerCase()]={materialId:r[t+0],phaseId:r[t+1],densityKgPerM3:r[t+2],bulkModulusPa:r[t+3],shearModulusPa:r[t+4],lameLambdaPa:r[t+5],soundSpeedMPerS:r[t+6],eosModelId:r[t+7],solidFlag:r[t+8],dynamicViscosityPaS:r[t+10],surfaceTensionNPerM:r[t+11]})}t.set(e.toLowerCase(),{material:e,materialId:Number(i.materialId)||f(e),phases:a})}return t}function _e(e){let t=new Map;if(!e)return t;let n=Array.isArray(e.materials)?e.materials:Array.isArray(e.metadata)?e.metadata:[];for(let e of n){let n=String(e?.material||e?.key||e?.formula||``).trim();n&&t.set(n.toLowerCase(),e)}return t}function ve(e){let t=X(e);if(!t||!t.atomCounts)return null;let n=Object.keys(t.atomCounts).map(e=>Number(e)).filter(e=>Number.isFinite(e)&&e>0);if(n.length!==1)return null;let r=_(n[0]),i=Number(r?.atlas?.electromagnetic?.workFunctionEv);return Number.isFinite(i)&&i>0?i:null}function ye(e,t,n=293.15){return n>=t?s.gas:n>=e?s.liquid:s.solid}function be(e,{studioMaterialKey:t=null,studioMaterialId:n=null,mechTableEntry:r=null,thermalTableEntry:i=null,refTempK:a=293.15}={}){let o=pe(e),c=String(t||e||o).trim(),l=X(o),u=null;u=l&&l.elementCount===1&&_(Number(Object.keys(l.atomCounts)[0]))||_(o);let d=u?.bank||null,h=d?.phases||[],v=x(o)||x(c)||null,b=v?.phases||[],ee=u?.symbol||u?.bank?.symbol||null,C=!v&&l&&l.elementCount===1&&ee?ee:o,w=null;try{w=S(C)}catch{try{w=S(o)}catch{try{w=S(c)}catch{w=null}}}let T=l?Y(p(l.atomCounts),Y(w?.molarMassKgMol,.02897)):Y(w?.molarMassKgMol,Y((d?.atomicMassU||0)*.001,.02897)),E=K/Math.max(1e-4,T),D=me(h,`solid`),O=me(h,`liquid`),k=me(h,`gas`),A=he(O),j=!!(O&&Number.isFinite(A)&&A>0&&A<1e5||!O&&k),M=me(b,`solid`)||(j?D:null),N=me(b,`liquid`)||(j?O:null),te=me(b,`gas`)||k,P=null;try{let e=m(o.toLowerCase(),a);e&&e.source&&e.source!==`clausius-clapeyron-canonical`&&(P=e)}catch{P=null}let ne=Y(he(M),NaN),F=Y(he(N),NaN),I=Number.isFinite(F)&&F<1e5?F:NaN,L=Y(i?.meltingPointK??i?.tMeltK,Y(ne,Y(P?.tMeltK,Y(w?.meltTempK,273.15)))),R=Y(i?.boilingPointK??i?.tBoilK,Y(I,Y(P?.tBoilK,Y(w?.boilTempK,L+100)))),z=Y(i?.latentHeatFusionJPerKg,Y(w?.latentHeatFusionJKg,Math.max(1e4,1.15*K*L/Math.max(1e-4,T)))),re=Y(i?.latentHeatVaporizationJPerKg,Y(P?.latentHeatVapJPerKg??(o===`H2O`?le?.hFgRefJKg:NaN),Y(w?.latentHeatVapJKg,Math.max(5e4,10.5*K*Math.max(R,L)/Math.max(1e-4,T))))),B=Math.max(L+4,R),V=!1;if(P&&Number.isFinite(P.pTriplePa)&&P.pTriplePa>101325&&Number.isFinite(P.tTripleK)&&P.tTripleK>4){let e=Math.max(5e4,z+re),t=1/P.tTripleK-E/e*Math.log(101325/P.pTriplePa);t>1/Math.max(L,10)&&(B=Math.max(4,Math.min(L-1,1/t)),V=!0)}let H=ye(L,B,a),ie=H===s.gas,ae=H===s.liquid,U=r?.phases?.solid||null,W=r?.phases?.liquid||null,oe=r?.phases?.gas||null,G=Y(U?.densityKgPerM3,Y(M?.densityKgPerM3,Y(w?.rhoSolid,1e3))),se=Y(W?.densityKgPerM3,Y(N?.densityKgPerM3,Y(P?.densityKgM3,Y(w?.rhoLiquid,G*.92)))),ce=101325/(E*Math.max(B,a)),q=Y(oe?.densityKgPerM3,Y(te?.densityKgPerM3,Math.max(.05,ce))),J=ie?q:ae?se:G,ue=Y(M?.bulkModulusPa,Y(w?.bulkModulusPa,22e8)),de=Y(N?.bulkModulusPa,o===`H2O`?Y(w?.bulkModulusPa,57e8)*.38:Math.max(1e8,ue*.35)),fe=Math.max(101325,q*E*Math.max(B,a)*1.4),ge=ie?fe:ae?de:ue,_e=Y(M?.shearModulusPa,Y(w?.shearModulusPa,Math.max(1e8,ue*.38))),ve=Y((w?.yieldMPa||0)*1e6,Math.max(1e6,_e*.004)),be=Y(M?.heatCapacityJPerKgK,Y(w?.cpJKgK,Math.max(120,3*K/Math.max(1e-4,T)))),xe=Y(N?.heatCapacityJPerKgK,Y(P?.cpJPerKgK,be*1.08)),Se=l?Object.values(l.atomCounts).reduce((e,t)=>e+t,0):2,Ce=Se<=1?2.5:Se===2?3.5:4,Z=Y(te?.heatCapacityJPerKgK,Math.max(250,Ce*E)),we=ie?Z:ae?xe:be,Te=Y(M?.thermalConductivityWPerMK,Y(w?.thermalCondWMK,2)),Ee=Y(N?.thermalConductivityWPerMK,Math.max(.15,Te*.35)),De=Y(te?.thermalConductivityWPerMK,.04),Oe=ie?De:ae?Ee:Te,ke=z,Ae=re,Q=T/Math.max(100,se),je=Math.max(15e-5,Math.min(.05,18e-8*Math.sqrt(Math.max(1e-4,T*L))/Math.max(1e-7,Q)**(2/3))),Me=Math.max(5e-6,Math.min(8e-5,18e-6*Math.sqrt(Math.max(.05,T/.02897)))),$=Y(N?.dynamicViscosityPaS??P?.dynamicViscosityPaS??(W?.dynamicViscosityPaS>0?W.dynamicViscosityPaS:void 0)??(ie?oe?.dynamicViscosityPaS>0?oe.dynamicViscosityPaS:te?.dynamicViscosityPaS:void 0),ie?Me:je),Ne=602214076e15,Pe=Math.max(100,se)*Ne/Math.max(1e-4,T),Fe=Math.max(.004,Math.min(3.5,.16*(Ae*T/Ne)*Pe**(2/3))),Ie=Y(N?.surfaceTensionNPerM??P?.surfaceTensionNPerM??(W?.surfaceTensionNPerM>0?W.surfaceTensionNPerM:void 0)??w?.surfaceTensionNPerM,Fe),Le=+(!ie&&!ae&&_e>0),Re=Array.isArray(w?.albedoLinear)&&w.albedoLinear.length===3?w.albedoLinear:[.55,.58,.62],ze=Array.isArray(w?.f0Rgb)&&w.f0Rgb.length===3?w.f0Rgb:[.04,.04,.04],Be=Number.isFinite(w?.metallic)?w.metallic:Le>.5?.8:0,Ve=Number.isFinite(w?.roughness)?w.roughness:Le>.5?.35:.08,He=y(l&&l.elementCount===1&&ee&&!y(o)?ee:y(o)?o:c)||y(c)||(l&&l.elementCount===1&&ee?y(ee):null),Ue=He?g(He):Object.freeze([]),We=Number.isFinite(Number(n))&&Number(n)>0?Number(n):r?.materialId||f(c);return Object.freeze({key:c,formula:o,opticalMaterialId:We,defaultPhaseId:H,isAmbientGas:ie,isAmbientLiquid:ae,rho0:J,rhoSolid:G,rhoLiq:se,rhoGas:q,kBulkPa:ge,gShearPa:_e,yieldPa:ve,tMeltK:L,tBoilK:B,sublimatesAt1Atm:V,cpActive:we,cpSolid:be,cpLiq:xe,cpGas:Z,kThActive:Oe,dhFus:ke,dhVap:Ae,viscPaS:$,surfaceTensionNPerM:Ie,solidFlag:Le,molarMassKgMol:T,rSpecGas:E,albedoLinear:Object.freeze([...Re]),f0Rgb:Object.freeze([...ze]),metallic:Be,roughness:Ve,polytopeRecord:He,polytopes:Ue,polytopeAccuracyTier:He?.accuracyTier||`tier-3-theoretical-envelope`,polytopeAvailable:Ue.length>0})}function xe(e){let t=h({equation:e.equation,reactants:e.reactants,products:e.products});if(t&&Number.isFinite(t.reactionEnthalpyJPerBalancedEquation))return{dHJPerEq:t.reactionEnthalpyJPerBalancedEquation,source:t.model||`nist-janaf`};if(e.familyId===`fuel-and-hydrocarbon-combustion`&&e.reactants?.length===2){let t=e.reactants.find(e=>e.formula!==`O2`),n=t?X(t.formula):null,r=Number(n?.atomCounts?.[6])||0,i=Number(n?.atomCounts?.[1])||0,a=C(`CO2`),o=C(`H2O`,`gas`),s=C(`CH4`);if(n?.elementCount===2&&r>=1&&i===2*r+2&&a&&o&&s){let e=s.standardFormationEnthalpyJPerMol+(r-1)*-20630,n=r*a.standardFormationEnthalpyJPerMol+.5*i*o.standardFormationEnthalpyJPerMol-e;if(Number.isFinite(n)&&n<0)return{dHJPerEq:n*t.coefficient,source:`nist-janaf-alkane-homologous-series`}}}let n=Number(e?.energetics?.reactionEnthalpyJPerBalancedEquation);if(Number.isFinite(n)){let t=String(e?.energetics?.model||`gate2-candidate-energetics`);return Array.isArray(e?.reactants)&&e.reactants.some(e=>pe(e?.formula)===`N2`)&&t.startsWith(`heuristic-`)?null:{dHJPerEq:n,source:t}}return null}function Se(e,t,n,r){let i=de[e.familyId]||{eaBaseK:9500,preExpS1:1e5,bepAlpha:.04,etBeta:0},a=i.eaBaseK;if(i.bepAlpha>0&&r<0&&(a-=i.bepAlpha*(-r/K)),i.etBeta>0){let e=ve(t),r=ve(n);if(e!=null&&r!=null){let t=Math.abs(e-r);t>.8&&(a-=i.etBeta*(t-.8))}}return a=Math.max(900,Math.min(18e3,a)),{eaOverRK:a,preExpS1:i.preExpS1}}function Ce({materialKeys:e=null,mechanicsMaterialTable:t=null,thermalMaterialTable:r=null,enableReactions:i=!0,enableAirCombustion:a=!1,refTempK:o=293.15}={}){let s=ge(t),c=_e(r),l=[],u=new Set,d=new Set,m=(e,t=null)=>{let n=String(e||``).trim();if(!n)return;let r=pe(n);if(!r)return;let i=Number.isFinite(Number(t))&&Number(t)>0?Number(t):f(n),a=r.toLowerCase(),o=`${a}|${i}`;u.has(o)||t==null&&d.has(a)&&n.toLowerCase()===a||(u.add(o),d.add(a),l.push({rawKey:n,formula:r,studioMaterialId:i,isMixtureBackground:ue(n)}))};if(t?.metadata?.length)for(let e of t.metadata)m(e.material,e.materialId);if(Array.isArray(e))for(let t of e)typeof t==`string`?m(t):t&&typeof t==`object`&&m(t.material||t.key||t.formula,t.materialId);l.length===0&&m(`H2O`),a&&!d.has(`o2`)&&l.length<16&&m(`O2`);let h=[];if(i&&l.length>=2){let e=new Set,t=t=>{let n=l.length;for(let r=0;r<n;r+=1){if(l[r].isMixtureBackground)continue;let i=Math.max(r+1,t);for(let t=i;t<n;t+=1){if(l[t].isMixtureBackground)continue;let n=l[r].formula,i=l[t].formula;if(!n||!i||n===i||!X(n)||!X(i))continue;let a=n<i?`${n}|${i}`:`${i}|${n}`;if(e.has(a))continue;e.add(a);let o=null;try{o=ee(n,i,{includeHighTempGasification:!0})}catch{continue}let s=(o?.candidates||[]).find(e=>e?.atomBalance?.balanced);if(!s)continue;let c=xe(s);if(!c||!Number.isFinite(c.dHJPerEq))continue;let u=c.dHJPerEq<-1e4,d=c.dHJPerEq>1e4&&!String(c.source||``).startsWith(`heuristic-`)&&s.familyId===`high-temp-gasification-and-nox`;if(!(!u&&!d)){h.push({idxA:r,idxB:t,fA:n,fB:i,cand:s,enth:c,isEndothermic:d});for(let e of s.products||[])e?.formula&&l.length<16&&m(e.formula)}}}},n=l.length;t(0),l.length>n&&t(n)}let g=[],_=new Map;for(let e=0;e<l.length&&e<16;e+=1){let t=l[e],n=s.get(t.rawKey.toLowerCase())||s.get(t.formula.toLowerCase())||null,r=c.get(t.rawKey.toLowerCase())||c.get(t.formula.toLowerCase())||null,i=be(t.formula,{studioMaterialKey:t.rawKey,studioMaterialId:t.studioMaterialId,mechTableEntry:n,thermalTableEntry:r,refTempK:o});g.push(i);let a=i.formula.toLowerCase();(!_.has(a)||!t.isMixtureBackground)&&_.set(a,e)}let v=g.length,y=new Float32Array(v*32),b=new Uint32Array(Math.max(1,v)*4);for(let e=0;e<v;e+=1){let t=g[e],n=e*32;y[n+0]=t.rho0,y[n+1]=t.kBulkPa,y[n+2]=t.gShearPa,y[n+3]=t.yieldPa,y[n+4]=t.tMeltK,y[n+5]=t.tBoilK,y[n+6]=t.cpActive,y[n+7]=t.kThActive,y[n+8]=t.dhFus,y[n+9]=t.dhVap,y[n+10]=t.viscPaS,y[n+11]=t.solidFlag,y[n+12]=t.rhoSolid,y[n+13]=t.rhoLiq,y[n+14]=t.rhoGas,y[n+15]=t.cpSolid,y[n+16]=t.molarMassKgMol,y[n+17]=t.rSpecGas,y[n+18]=t.cpLiq,y[n+19]=t.cpGas,y[n+20]=t.opticalMaterialId,y[n+21]=t.defaultPhaseId,y[n+22]=+!!t.polytopeAvailable,y[n+23]=t.surfaceTensionNPerM,y[n+24]=t.albedoLinear[0],y[n+25]=t.albedoLinear[1],y[n+26]=t.albedoLinear[2],y[n+27]=t.metallic,y[n+28]=t.f0Rgb[0],y[n+29]=t.f0Rgb[1],y[n+30]=t.f0Rgb[2],y[n+31]=t.roughness;let r=e*4;b[r+0]=t.opticalMaterialId>>>0,b[r+1]=e>>>0,b[r+2]=t.defaultPhaseId>>>0,b[r+3]=!!t.isAmbientGas|(t.polytopeAvailable?2:0)}let x=n(g.map((e,t)=>({materialId:t,materialKey:e.formula,accuracyTier:e.polytopeAccuracyTier,polytopes:e.polytopes}))),S=[];for(let e of h){if(S.length>=32)break;let{idxA:t,idxB:n,fA:r,fB:i,cand:a,enth:o,isEndothermic:s}=e;if(t>=v||n>=v)continue;let c=a.reactants.find(e=>pe(e.formula).toLowerCase()===r.toLowerCase()),l=a.reactants.find(e=>pe(e.formula).toLowerCase()===i.toLowerCase());if(!c||!l)continue;let u=c.coefficient*Math.max(1e-4,p(c.atomCounts)),d=l.coefficient*Math.max(1e-4,p(l.atomCounts)),f=u+d;if(!(f>0))continue;let m=4294967295,h=4294967295,y=0,b=0,x=0,ee=0;g[t]?.isAmbientGas&&(x+=c.coefficient),g[n]?.isAmbientGas&&(x+=l.coefficient);let C=[];for(let e of a.products||[]){let t=pe(e.formula),n=e.coefficient*Math.max(1e-4,p(e.atomCounts)),r=_.has(t.toLowerCase())?_.get(t.toLowerCase()):4294967295,i=r===4294967295?null:g[r],a=i?i.isAmbientGas:!1;a?(y+=n,ee+=e.coefficient,h===4294967295&&r!==4294967295&&(h=r)):(b+=n,m===4294967295&&r!==4294967295&&(m=r)),r!==4294967295&&C.length<4&&C.push({matIdx:r,formula:t,mass:n,isGas:a})}let w=Math.max(1e-9,y+b),T=y/w,E=1-T,D=[4294967295,4294967295,4294967295,4294967295],O=[0,0,0,0],k=0,A=Math.max(1e-9,C.reduce((e,t)=>e+t.mass,0)),j=[];for(let e=0;e<C.length;e+=1){let t=C[e];D[e]=t.matIdx>>>0,O[e]=t.mass/A,t.isGas&&(k|=1<<e),j.push(Object.freeze({matIdx:t.matIdx,formula:t.formula,massFrac:O[e],isGas:t.isGas}))}let M=-o.dHJPerEq/f,N=0;if(s&&o.dHJPerEq>0){let e=ee-x,t=Math.max(55,Math.max(0,e)*140+35);N=Math.max(650,Math.min(3500,o.dHJPerEq/t))}let te=Se(a,r,i,o.dHJPerEq),P=+!!s;S.push(Object.freeze({matA:t,matB:n,prodCondIdx:m,prodGasIdx:h,prodSlots:Object.freeze(D),prodFracs:Object.freeze(O),gasProdMask:k,products:Object.freeze(j),stoichRatioBPerA:d/u,qRxnJKgTot:M,gasMassFrac:T,condMassFrac:E,tEqMinK:N,isEndothermic:!!s,ruleFlags:P,eaOverRK:te.eaOverRK,preExpS1:te.preExpS1,mReactTotKgPerEq:f,dHJPerEq:o.dHJPerEq,equation:a.equation,familyId:a.familyId,enthalpySource:o.source}))}let C=new ArrayBuffer(Math.max(1,S.length)*80),w=new Uint32Array(C),T=new Float32Array(C);for(let e=0;e<S.length;e+=1){let t=S[e],n=e*20;w[n+0]=t.matA>>>0,w[n+1]=t.matB>>>0,w[n+2]=t.prodSlots[0]>>>0,w[n+3]=t.prodSlots[1]>>>0,w[n+4]=t.prodSlots[2]>>>0,w[n+5]=t.prodSlots[3]>>>0,w[n+6]=(t.gasProdMask&15|(t.ruleFlags&255)<<8)>>>0,w[n+7]=0,T[n+8]=t.stoichRatioBPerA,T[n+9]=t.qRxnJKgTot,T[n+10]=t.prodFracs[0],T[n+11]=t.prodFracs[1],T[n+12]=t.prodFracs[2],T[n+13]=t.prodFracs[3],T[n+14]=t.gasMassFrac,T[n+15]=t.tEqMinK,T[n+16]=t.eaOverRK,T[n+17]=t.preExpS1,T[n+18]=t.mReactTotKgPerEq,T[n+19]=Math.abs(t.dHJPerEq)}let E=fe(JSON.stringify({mats:g.map(e=>[e.formula,e.opticalMaterialId,e.rho0,e.kBulkPa,e.gShearPa,e.yieldPa,e.tMeltK,e.tBoilK,e.viscPaS,e.surfaceTensionNPerM]),rxns:S.map(e=>[e.matA,e.matB,e.equation,e.qRxnJKgTot])}));return Object.freeze({schema:`ulg2.sse1-gate12-polytope-bridge.v1`,fingerprint:E,materialCount:v,materials:Object.freeze(g),materialBankFloat32:y,materialIdMapU32:b,polytopeBank:x,polytopeHeaderFloats:4,polytopeDirEntryFloats:4,reactionCount:S.length,reactionRules:Object.freeze(S),reactionRulesBuffer:C,scientificValidation:!1})}const Z=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256}),we=`
const SS_DIR_MAGIC_U32: u32 = 0x53534531u;
const SS_TILE_AUX_MAGIC_U32: u32 = 0x53535431u;
const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;

struct Gate2Params {
  grid_dims: vec4<u32>,    // [nx, ny, nz, max_active]
  counts: vec4<u32>,       // [cap, material_count, rule_count, flags] (b0=rxn, b1=wall, b2=box, b3=press, b4=mech, b5=rad)
  step_cfg: vec4<f32>,     // [dt, dx, ambient_p_pa, reaction_rate_scale]
  bounds_lo: vec4<f32>,    // [xmin, ymin, zmin, max_pressure_pa]
  wall_t0: vec4<f32>,      // [T_xMin, T_xMax, T_yMin, T_yMax] (0 = adiabatic face)
  wall_t1: vec4<f32>,      // [T_zMin, T_zMax, wall_layer_m, wall_rate_scale]
  box_min: vec4<f32>,      // [box_ox, box_oy, box_oz, gravity_mag]
  box_max: vec4<f32>,      // [box_ox + bx, box_oy + by, box_oz + bz, gravity_sentinel]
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
`,Te=`
${we}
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
  var p_gas_sum = 0.0;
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
          let pb = g2_phase_bounds(mat, p_amb);
          let is_gas_mat = (mat.nuc2.y >= 2.5) || (t_p >= pb.y);
          let g_frac = select(max(vap_f, gas_prod_f), 1.0, is_gas_mat);
          let rho_cond = max(100.0, select(mat.em.x, mat.em.y, melt_f >= 0.5));
          if (g_frac < 0.99) {
            cond_vol += (mass * (1.0 - g_frac)) / rho_cond;
          }
          if (g_frac > 0.01) {
            let r_spec = max(20.0, mat.nuc.y);
            let p_part_ideal = (mass * g_frac / cell_vol) * r_spec * t_p;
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
            p_gas_sum += p_part_ideal * z_real;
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
  sh_cvol[tid] = cond_vol;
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
      let free_frac = clamp((cell_vol - sh_cvol[0u]) / cell_vol, 0.12, 1.0);
      let p_cap = max(1.0e5, gp.bounds_lo.w);
      let p_gas = clamp(th0.w / free_frac, 0.0, p_cap);
      cell_species[out_b + 0u] = sm0;
      cell_species[out_b + 1u] = sm1;
      cell_species[out_b + 2u] = sm2;
      cell_species[out_b + 3u] = sm3;
      cell_species[out_b + 4u] = vec4<f32>(t_cell, th0.z, m_tot, p_gas);
    }
  }
}
`,Ee=`
${we}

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
`,De=`
${we}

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
    let pb_w = g2_phase_bounds(mat, p_amb_live);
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
    let h_cur_w = g2_h_from_state(mat, t_p, melt_f, vap_f, p_amb_live);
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
      let h_eq_w = g2_h_from_state(mat, tw, select(0.0, 1.0, tw >= tm_w), select(0.0, 1.0, tw >= tb_w), p_amb_live);
      let max_step = 0.5 * abs(h_eq_w - h_cur_w);
      dq_wall_spec = dq_wall_spec + clamp(dq_face, -max_step, max_step);
    }
    if (abs(dq_wall_spec) > 1.0e-3) {
      let st_w = g2_state_from_h(mat, h_cur_w + dq_wall_spec, p_amb_live);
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

  // 3. Emergent continuum real-gas pressure-gradient acceleration a = -(1/rho_parcel) * grad(P_gas)
  //    Strictly gated by law_press & law_mech! ZERO empirical buoyancy!
  let is_gas_like = (mat.nuc2.y >= 2.5) || (vap_f > 0.1) || (gas_prod_f > 0.01);
  if (is_gas_like && law_press && law_mech && gp.step_cfg.x > 0.0) {
    let gp_v = cell_grad_prod[aid * 9u + 0u];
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
`,Oe=`
${we}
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
`,ke=`
${we}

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
`,Ae=new WeakMap;function Q(e){let t=Ae.get(e);if(t)return t;let n=(t,n,r)=>{let i=e.createShaderModule({code:t,label:`${r}-mod`});return e.createComputePipeline({label:r,layout:`auto`,compute:{module:i,entryPoint:n}})};return t={cellReduce:n(Te,`sse1_gate2_cell_reduce`,`ulg2-sse1-gate2-cell-reduce`),cellReact:n(Ee,`sse1_gate2_cell_react`,`ulg2-sse1-gate2-cell-react`),partApply:n(De,`sse1_gate2_particle_apply`,`ulg2-sse1-gate2-particle-apply`),audit1:n(Oe,`sse1_audit_pass1`,`ulg2-sse1-polytope-audit-1`),audit2:n(ke,`sse1_audit_pass2`,`ulg2-sse1-polytope-audit-2`)},Ae.set(e,t),t}function je(e,t=null){let n=new Uint32Array(e,0,24),r=new Float32Array(e,0,24),i=n[0]+n[1]*4294967296,a=n[2]+n[3]*4294967296,o=n[4]+n[5]*4294967296,s=n[6],c=n[7],l=n[8],u=n[9],d=r[10],f=r[11],p=r[12],m=r[13],h=n[14]===4294967295?-1:n[14],g=n[15],_=n[16];return Object.freeze({schema:`ulg2.sse1-polytope-conservation-receipt.v1`,exactMassQuantumKg:1/1048576,totalMassKg:i/1048576,totalMassExactTicks:BigInt(n[0])+(BigInt(n[1])<<32n),totalThermalEnthalpyJ:a/64,totalKineticEnergyJ:o/64,activeCount:s,inDomainCount:c,outOfDomainCount:l,polytopeEnvelopeDebt:l>0,scientificValidation:l===0&&s>0,firstMissMatIdx:h,firstMissMaterial:h>=0&&t?.materials?.[h]?t.materials[h].formula:null,maxTempK:d,maxMissTempK:f,maxGasHeightM:p,maxSpeedMS:m,gasOrReactedCount:u,reactedParticleCount:_,activeRuleCount:g})}function Me(e,{cap:t,mpmGrid:n,ssDirBuf:r,activeMetaBuf:i,pSoaBuf:a,mpmMetaBuf:o,materialBuf:s,gate12Bundle:d,ambientPressurePa:f=101325,reactionRateScale:p=1,maxGasPressurePa:m=5e6,wallBoundary:h=null}={}){let g=Math.trunc(Number(n?.nx)||16),_=Math.trunc(Number(n?.ny)||16),v=Math.trunc(Number(n?.nz)||16),y=Number(n?.dx)||.1,b=n?.domainMinM||[0,0,0],x=Math.max(1,(g-2)*(_-2)*(v-2)),S=Math.min(x,Math.max(1,t)),ee=Math.max(1,Math.ceil(t/64)),C=Q(e),w=Z.STORAGE|Z.COPY_SRC|Z.COPY_DST,T=[],E=(t,n,r)=>{let i=Math.max(16,Math.ceil(t/16)*16),a=e.createBuffer({size:i,usage:n,label:r});return T.push(a),a},D=E(128,Z.UNIFORM|Z.COPY_DST,`ulg2-sse1-gate2-params`),O=E(Math.max(80,Math.min(32,Math.max(1,d.reactionCount))*80),Z.STORAGE|Z.COPY_DST,`ulg2-sse1-gate2-rules`);e.queue.writeBuffer(O,0,d.reactionRulesBuffer);let k=E(Math.max(64,d.polytopeBank.data.byteLength),Z.STORAGE|Z.COPY_DST,`ulg2-sse1-polytope-bank`);e.queue.writeBuffer(k,0,d.polytopeBank.data);let A=E(Math.max(1,t)*16,w,`ulg2-sse1-gate2-rxn-state`),j=E(S*5*16,w,`ulg2-sse1-gate2-cell-species`),M=E(S*8*16,w,`ulg2-sse1-gate2-cell-rxn`),N=E(S*9*16,w,`ulg2-sse1-gate2-cell-grad-prod`),te=E(ee*16*4,w,`ulg2-sse1-polytope-audit-partials`),P=E(96,Z.STORAGE|Z.COPY_SRC,`ulg2-sse1-polytope-audit-out`),ne=E(96,Z.MAP_READ|Z.COPY_DST,`ulg2-sse1-polytope-audit-read`),F=(t,n,r)=>e.createBindGroup({label:r,layout:t.getBindGroupLayout(0),entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),I=F(C.cellReduce,[D,r,a,o,s,A,j,k],`bg-sse1-g2-reduce`),L=F(C.cellReact,[D,r,j,O,M,N,s],`bg-sse1-g2-react`),R=F(C.partApply,[D,r,s,M,N,a,o,A],`bg-sse1-g2-apply`),z=F(C.audit1,[D,a,o,s,k,A,te],`bg-sse1-audit-1`),re=F(C.audit2,[D,te,P],`bg-sse1-audit-2`),B=new ArrayBuffer(128),V=new Uint32Array(B),H=new Float32Array(B),ie=``,ae=h||null,U=Math.max(0,Number.isFinite(Number(f))?Number(f):101325),W=!0,oe=!0,G=!0,se=!0,ce=!0,K=9.81,le=!1,q=!1,J=null;function ue(n,r=null,i=null){if(r!==null&&(ae=r),i&&typeof i==`object`)if(i.ambientPressurePa!==void 0&&i.ambientPressurePa!==null&&Number.isFinite(Number(i.ambientPressurePa))&&Number(i.ambientPressurePa)>=0&&(U=Math.max(0,Number(i.ambientPressurePa))),i.thermalEnabled!==void 0&&(W=i.thermalEnabled!==!1),i.reactionsEnabled!==void 0&&(oe=i.reactionsEnabled!==!1),i.pressureEnabled!==void 0&&(G=i.pressureEnabled!==!1),i.mechEnabled!==void 0&&(se=i.mechEnabled!==!1),i.radiationEnabled!==void 0&&(ce=i.radiationEnabled!==!1),Array.isArray(i.gravityVec)&&i.gravityVec.length>=3){let e=Number(i.gravityVec[0])||0,t=Number(i.gravityVec[1])||0,n=Number(i.gravityVec[2])||0;K=Math.hypot(e,t,n)}else Number.isFinite(Number(i.gravityMag))&&Number(i.gravityMag)>=0&&(K=Number(i.gravityMag));let a=Number.isFinite(Number(n))&&Number(n)>=0?Number(n):.001,o=ae,s=!!(o&&o.exchangeEnabled===!0&&W),c=!!(d.reactionCount>0&&oe),l=o?.faces||{},u=s&&Number.isFinite(Number(l.xMin))?Number(l.xMin):0,f=s&&Number.isFinite(Number(l.xMax))?Number(l.xMax):0,h=s&&Number.isFinite(Number(l.yMin))?Number(l.yMin):0,x=s&&Number.isFinite(Number(l.yMax))?Number(l.yMax):0,ee=s&&Number.isFinite(Number(l.zMin))?Number(l.zMin):0,C=s&&Number.isFinite(Number(l.zMax))?Number(l.zMax):0,w=Math.max(y*1.5,Number(o?.wallLayerM)||0),T=Number.isFinite(Number(o?.wallRateScale))&&Number(o?.wallRateScale)>=0?Number(o.wallRateScale):1,E=Array.isArray(o?.boxMin)&&o.boxMin.length===3&&Array.isArray(o?.boxMax)&&o.boxMax.length===3&&Number(o.boxMax[0])>Number(o.boxMin[0])&&Number(o.boxMax[1])>Number(o.boxMin[1])&&Number(o.boxMax[2])>Number(o.boxMin[2]),O=E?o.boxMin:[0,0,0],k=E?o.boxMax:[0,0,0],A=!!c|(s?2:0)|(E?4:0)|(G?8:0)|(se?16:0)|(ce&&W?32:0),j=`${a}|${A}|${U}|${K}|${u},${f},${h},${x},${ee},${C}|${w}|${T}|${O.join(`,`)}|${k.join(`,`)}`;j!==ie&&(ie=j,V[0]=g,V[1]=_,V[2]=v,V[3]=S,V[4]=t,V[5]=d.materialCount,V[6]=d.reactionCount,V[7]=A,H[8]=a,H[9]=y,H[10]=U,H[11]=p,H[12]=b[0],H[13]=b[1],H[14]=b[2],H[15]=m,H[16]=u,H[17]=f,H[18]=h,H[19]=x,H[20]=ee,H[21]=C,H[22]=w,H[23]=T,H[24]=Number(O[0])||0,H[25]=Number(O[1])||0,H[26]=Number(O[2])||0,H[27]=K,H[28]=Number(k[0])||0,H[29]=Number(k[1])||0,H[30]=Number(k[2])||0,H[31]=1,e.queue.writeBuffer(D,0,B))}let de=Math.max(1,Math.ceil(S/64)),Y=Math.max(1,Math.ceil(t/64));return Object.freeze({schema:`ulg2.sse1-gate2-reaction-polytope.v1`,lawNodeId:`law:sse1-gate2-reaction-and-polytope-audit:v1`,spatialAuthority:u.CANONICAL_SS_EPOCH,adapterMode:c.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`,`foundation-polytope-atlas`]),writes:Object.freeze([`mls-mpm-mechanics`,`sph-thermo-phase`,`polytope-validity-receipt`]),fallbackPolicy:l.FAIL_CLOSED,reactionCount:d.reactionCount,rxnStateBuf:A,prepareSubstep(e,t=null,n=null){le||ue(e,t,n)},resetState(){le||e.queue.writeBuffer(A,0,new Float32Array(Math.max(1,t)*4))},encodeInPass(e){le||(e.setPipeline(C.cellReduce),e.setBindGroup(0,I),e.dispatchWorkgroupsIndirect(i,0),e.setPipeline(C.cellReact),e.setBindGroup(0,L),e.dispatchWorkgroups(de),e.setPipeline(C.partApply),e.setBindGroup(0,R),e.dispatchWorkgroups(Y))},encodeAuditInPass(e){le||(e.setPipeline(C.audit1),e.setBindGroup(0,z),e.dispatchWorkgroups(ee),e.setPipeline(C.audit2),e.setBindGroup(0,re),e.dispatchWorkgroups(1))},scheduleAuditReadback(e){return le||q||ne.mapState!==`unmapped`?null:(q=!0,e.copyBufferToBuffer(P,0,ne,0,96),async()=>{try{if(le)return J;if(await ne.mapAsync(Z.MAP_READ,0,96),le){try{ne.unmap()}catch{}return J}let e=ne.getMappedRange(0,96).slice(0);return ne.unmap(),J=je(e,d),J}catch{try{ne.mapState===`mapped`&&ne.unmap()}catch{}return J}finally{q=!1}})},getLastAudit:()=>J,getAuditBuffer:()=>P,dispose(){if(!le){le=!0;try{ne.mapState===`mapped`&&ne.unmap()}catch{}for(let e of T)try{e.destroy()}catch{}T.length=0}}})}const $={COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128},Ne=`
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
`,Pe=`
${Ne}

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
`,Fe=`
${Ne}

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
  dst_mech[mb + 18u] = f0_j.w;
  dst_mech[mb + 19u] = vel_v0.w;
}
`,Ie=`
${Ne}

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
`,Le=Symbol.for(`ulg2.studioSse1DevicePipelinesCache.v2`),Re=Symbol.for(`ulg2.studioSse1DeviceArenaCache.v2`),ze=Symbol.for(`ulg2.studioSse1DefaultWgslCache.v2`),Be=globalThis[Le]??=new WeakMap,Ve=globalThis[Re]??=new WeakMap,He=globalThis[ze]??=new Map;function Ue(e){let t=2166136261,n=String(e||``);for(let e=0;e<n.length;e+=1)t^=n.charCodeAt(e),t=Math.imul(t,16777619)>>>0;return t.toString(16).padStart(8,`0`)}async function We(t=`f32`){let n=t===`sf64`?`sf64`:`f32`;if(He.has(n))return He.get(n);let r=(async()=>{let t=n===`sf64`?new URL(``+new URL(`mpm_sse1_sf64-BVY6Ha1C.wgsl`,import.meta.url).href,``+import.meta.url):new URL(``+new URL(`mpm_sse1_f32-Dal4PVC-.wgsl`,import.meta.url).href,``+import.meta.url);if(t.protocol===`file:`&&typeof process<`u`&&process.versions?.node)return(await import(`./__vite-browser-external-DQGQeW9x.js`).then(t=>e(t.default,1))).readFile(t,`utf8`);let r=await fetch(t);if(!r.ok)throw Error(`[ulg2-studio-sse1] Failed to fetch default SSE1 WGSL (${t}): HTTP ${r.status}`);return r.text()})();He.set(n,r);try{return await r}catch(e){throw He.delete(n),e}}function Ge(e){let t=Be.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg2-studio-sse1-pack-soa-wgsl`,code:Pe}),r=e.createBindGroupLayout({label:`ulg2-studio-sse1-pack-soa-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),i=e.createComputePipeline({label:`ulg2-studio-pack-to-soa`,layout:e.createPipelineLayout({bindGroupLayouts:[r]}),compute:{module:n,entryPoint:`studio_pack_to_soa`}}),a=e.createShaderModule({label:`ulg2-studio-sse1-unpack-sm-wgsl`,code:Fe}),o=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-sm-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]}),s=e.createComputePipeline({label:`ulg2-studio-unpack-state-mech`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:a,entryPoint:`studio_unpack_state_mech`}}),c=e.createShaderModule({label:`ulg2-studio-sse1-unpack-thermo-wgsl`,code:Ie}),l=e.createBindGroupLayout({label:`ulg2-studio-sse1-unpack-thermo-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}}]});return t={packBgl:r,packPipeline:i,unpackSmBgl:o,unpackSmPipeline:s,unpackThBgl:l,unpackThPipeline:e.createComputePipeline({label:`ulg2-studio-unpack-thermo`,layout:e.createPipelineLayout({bindGroupLayouts:[l]}),compute:{module:c,entryPoint:`studio_unpack_thermo`}})},Be.set(e,t),t}function Ke(e){let t=Ve.get(e);return t||(t={entries:new Map,allocCount:0,hitCount:0,missCount:0},Ve.set(e,t),e.lost&&typeof e.lost.then==`function`&&e.lost.then(()=>{Je(e)},()=>{Je(e)}),t)}function qe(e){if(!(!e||e.disposed)){e.disposed=!0;try{e.gate2Op?.dispose?.()}catch{}try{e.op?.dispose?.()}catch{}try{e.unifiedMetaBuf?.destroy?.()}catch{}try{e.adapterParamsBuf?.destroy?.()}catch{}try{e.adapterParamsSyncBuf?.destroy?.()}catch{}if(e.ownMatBuf)try{e.materialBuf?.destroy?.()}catch{}}}function Je(e){let t=Ve.get(e);if(t){for(let e of t.entries.values())qe(e);t.entries.clear()}}function Ye(e){let t=e.eshkolSse1Options||{};if(t.mpmGrid)return t.mpmGrid;let n=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[1,1,1],r=Number(t.dx??e.gridSpacingM),i=Number(e.baseGridSpacingM),a=Number(e.sphParticleState?.smoothingLengthM),o=Math.max(Number.isFinite(r)&&r>0?r:0,Number.isFinite(i)&&i>0?i:0,Number.isFinite(a)&&a>0?a*.85:0),s=Math.max(n[0],n[1],n[2]),c=o>0?Math.max(o,s/58):s/24,l=Math.max(8,Math.min(64,Math.ceil(n[0]/c)+4)),u=Math.max(8,Math.min(64,Math.ceil(n[1]/c)+4)),d=Math.max(8,Math.min(64,Math.ceil(n[2]/c)+4)),f=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,p=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):0,m=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{nx:l,ny:u,nz:d,dx:c,dy:c,dz:c,domainMinM:Array.isArray(t.domainMinM)?t.domainMinM:[f-1.15*c,p-1.15*c,m-1.15*c]}}function Xe(e,t,n){let r=(n,r=0)=>Number.isSafeInteger(e?.[n])?e[n]:Number.isSafeInteger(t?.[n])?t[n]:r,i=r(`physicsTick`,Number(t?.step)||0),a=r(`storageGeneration`,0),o=Number.isSafeInteger(e?.positionEpoch)?e.positionEpoch:Number.isSafeInteger(t?.positionEpoch)?t.positionEpoch:r(`committedPositionEpoch`,0),s=Number.isSafeInteger(e?.committedPositionEpoch)?e.committedPositionEpoch:Number.isSafeInteger(t?.committedPositionEpoch)?t.committedPositionEpoch:o;return{physicsTick:i+n,physicsSubstep:0,storageGeneration:a+1,bufferFamilyGeneration:a+1,positionEpoch:o+1,committedPositionEpoch:s+1,topologyEpoch:r(`topologyEpoch`,0),chartEpoch:r(`chartEpoch`,0),levelEpoch:r(`levelEpoch`,0),supportEpoch:r(`supportEpoch`,0),...e?.familyId===void 0?{}:{familyId:e.familyId},...e?.laneId===void 0?{}:{laneId:e.laneId}}}function Ze(e,t,n){let r=e.thermalStepOptions||{},i=r.wallReservoirAuthority??e.wallReservoirAuthority??t.wallReservoirAuthority??null,a=r.wallTemperaturesK??e.wallTemperaturesK??t.wallTemperaturesK??void 0,o=r.wallModel??e.wallModel??t.wallModel??void 0,s=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3,c=i!=null||a!==void 0||o!==void 0;if(!c&&!s)return null;let l=null;if(c)try{l=O({wallReservoirAuthority:i,wallTemperaturesK:a,wallModel:o})}catch{l=null}let u=s?e.boxDimsM.map(e=>Math.max(.001,Number(e)||1)):[n.nx*n.dx,n.ny*n.dx,n.nz*n.dx],d=Number.isFinite(Number(t.domainOriginM?.[0]))?Number(t.domainOriginM[0]):0,f=Number.isFinite(Number(t.floorYM))?Number(t.floorYM):Array.isArray(t.mpmGrid?.domainMinM)?t.mpmGrid.domainMinM[1]+1.15*n.dx:0,p=Number.isFinite(Number(t.domainOriginM?.[2]))?Number(t.domainOriginM[2]):0;return{exchangeEnabled:l?.exchangeEnabled===!0,faces:l?.faces||null,boxMin:[d,f,p],boxMax:[d+u[0],f+u[1],p+u[2]],wallLayerM:Math.max(n.dx*1.5,Number(r.wallLayerM??e.sphParticleState?.smoothingLengthM)||0),wallRateScale:Number.isFinite(Number(t.wallRateScale))?Number(t.wallRateScale):1}}function Qe(e,t){let n=e.physicalLawGroups||t.physicalLawGroups||null,r=e.environment||t.environment||null,i=t.enableThermal===void 0?n?.thermal===void 0?!0:!!n.thermal:!!t.enableThermal,a=t.enableViscosity===void 0?n?.viscosity===void 0?e.mechanicsMaterialTable?.viscosityEnabled===void 0?!0:!!e.mechanicsMaterialTable.viscosityEnabled:!!n.viscosity:!!t.enableViscosity,o=t.enableSurfaceTension===void 0?n?.surfaceTension===void 0?e.mechanicsMaterialTable?.surfaceTensionEnabled===void 0?!0:!!e.mechanicsMaterialTable.surfaceTensionEnabled:!!n.surfaceTension:!!t.enableSurfaceTension,s=t.enableCohesiveFracture===void 0?n?.cohesiveFracture===void 0?t.solidFractureEnabled===void 0?e.solidFractureEnabled===void 0?e.sphParticleState?.rigidBodies?.fractureEnabled===void 0?!0:!!e.sphParticleState.rigidBodies.fractureEnabled:!!e.solidFractureEnabled:!!t.solidFractureEnabled:!!n.cohesiveFracture:!!t.enableCohesiveFracture,c=t.enableGate2Reactions===void 0?n?.reactions===void 0?e.reactionTable==null||Number(e.reactionTable?.reactionCount)>0:!!n.reactions:!!t.enableGate2Reactions,l=String(r?.mode??t.environmentMode??`vacuum`).trim().toLowerCase()===`air`,u=Number.isFinite(Number(r?.temperatureK))&&Number(r.temperatureK)>=1.9?Number(r.temperatureK):Number.isFinite(Number(e.thermalStepOptions?.ambientTemperatureK))&&Number(e.thermalStepOptions.ambientTemperatureK)>=1.9?Number(e.thermalStepOptions.ambientTemperatureK):Number.isFinite(Number(t.ambientTempK))&&Number(t.ambientTempK)>=1.9?Number(t.ambientTempK):293.15,d=[r?.pressurePa,r?.totalPressurePa,e.ambientPressurePa,t.ambientPressurePa].filter(e=>e!=null&&String(e).trim()!==``).map(e=>Number(e)).find(e=>Number.isFinite(e)&&e>=0),f=d==null?101325:Math.max(0,d),p=l&&f>0?Math.max(0,Math.min(20,f/(287.05*Math.max(50,u)))):0,m=Number(r?.relativeHumidity??t.ambientHumidity??(Number.isFinite(Number(r?.humidityPercent))?Number(r.humidityPercent)/100:NaN)),h=l&&Number.isFinite(m)?Math.max(0,Math.min(1,m)):0,g=Number(r?.nucleiPerCm3??t.nucleiPerCm3),_=l&&Number.isFinite(g)&&g>0?Math.max(0,Math.min(2,g/500)):l?.5:0,v=t.enableEos===void 0?n?.eos!==!1:!!t.enableEos,y=t.enablePressure===void 0?n?.pressure!==!1&&e.internalPressureScale!==0:!!t.enablePressure,b=i&&t.enableRadiation!==!1&&n?.radiation!==!1,x=t.enableMechanics!==!1&&n?.mechanics!==!1;return{thermalEnabled:i,viscosityEnabled:a,surfaceTensionEnabled:o,cohesiveFractureEnabled:s,reactionsEnabled:c,eosEnabled:v,pressureEnabled:y,radiationEnabled:b,mechEnabled:x,ambientAirEnabled:l,ambientTempK:u,ambientPressurePa:f,ambientAirRhoKgM3:p,ambientHumidity:h,ambientNucleiNorm:_,ambientRadiationEnabled:+!!b,lawFlagsMask:(2147483648|!!i|(a?2:0)|(o?4:0)|(s?8:0)|(l?16:0)|(i&&v&&y?32:0)|(v?64:0)|(y?128:0)|(b?256:0)|(x?512:0))>>>0}}function $e(e,t,n){if(t.gate12Bundle&&t.gate12Bundle.materialBankFloat32)return t.gate12Bundle;let r=!!(e.mechanicsMaterialTable?.metadata?.length||e.thermalMaterialTable?.metadata?.length||Array.isArray(t.materialKeys)&&t.materialKeys.length>0),i=!!n.reactionsEnabled;return Ce(r?{materialKeys:t.materialKeys||null,mechanicsMaterialTable:e.mechanicsMaterialTable||null,thermalMaterialTable:e.thermalMaterialTable||null,enableReactions:i,refTempK:n.ambientTempK}:{materialKeys:[`Fe`,`H2O`],enableReactions:!1,refTempK:250})}async function et(e={}){let n=e.device||e.deviceResult?.device||null;if(!n||typeof n.createBuffer!=`function`)throw TypeError(`[ulg2-studio-sse1] Valid WebGPU GPUDevice is required`);let r=e.sphParticleUpload,i=e.mlsMpmParticleUpload;if(!r?.stateBuffer||!r?.thermoBuffer||!i?.mechanicsBuffer)throw TypeError(`[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required`);let a=e.eshkolSse1Options||{},o=Math.max(1,Math.trunc(Number(e.stepCount)||1)),s=Math.max(1,Math.trunc(Number(r.particleCount??e.sphParticleState?.particleCount??Math.floor(r.stateBuffer.size/32))||1));if(r.stateBuffer.size<s*32)throw RangeError(`[ulg2-studio-sse1] stateBuffer (${r.stateBuffer.size} B) < particleCount*32 (${s*32} B)`);if(r.thermoBuffer.size<s*48)throw RangeError(`[ulg2-studio-sse1] thermoBuffer (${r.thermoBuffer.size} B) < particleCount*48 (${s*48} B)`);if(i.mechanicsBuffer.size<s*128)throw RangeError(`[ulg2-studio-sse1] mechanicsBuffer (${i.mechanicsBuffer.size} B) < particleCount*128 (${s*128} B)`);let c=a.precision===`sf64`?`sf64`:`f32`,l=a.wgslSource||(a.emitterMod&&a.eskSource?se(a.emitterMod,a.eskSource,{target:`sse1`,precision:c}):null);l||=await We(c);let u=Qe(e,a),f=$e(e,a,u),p=Ye(e),m=Ze(e,a,p),h=Number.isFinite(Number(e.dt))&&Number(e.dt)>=0?Number(e.dt):1/240,g=e.readbackMode||`no-full-readback`,_=Array.isArray(e.gravityMPerS2)&&e.gravityMPerS2.length>=3?[Number.isFinite(Number(e.gravityMPerS2[0]))?Number(e.gravityMPerS2[0]):0,Number.isFinite(Number(e.gravityMPerS2[1]))?Number(e.gravityMPerS2[1]):-9.81,Number.isFinite(Number(e.gravityMPerS2[2]))?Number(e.gravityMPerS2[2]):0]:[0,Number.isFinite(Number(a.gravityY))?Number(a.gravityY):-9.81,0],v=_[1],y=u.ambientTempK,b=u.ambientPressurePa,x=u.ambientAirRhoKgM3,S=u.ambientHumidity,ee=u.ambientNucleiNorm,C=m?.exchangeEnabled===!0&&a.ambientRadiationEnabled===void 0?!1:!!u.ambientRadiationEnabled,w=u.lawFlagsMask,T=Number.isFinite(Number(a.floorYM))?Number(a.floorYM):Array.isArray(a.mpmGrid?.domainMinM)?a.mpmGrid.domainMinM[1]:0,E=Number.isFinite(Number(a.muFriction))?Number(a.muFriction):.35,O=!!(a.gate12Bundle||e.mechanicsMaterialTable?.metadata?.length||Array.isArray(a.materialKeys)&&a.materialKeys.length>0),k=a.preserveThermoBuffer===!0?!1:a.updateThermoBuffer===!0||O,j=a.enableGate2Operator!==!1&&(k||a.readPolytopeAudit===!0||f.reactionCount>0),M=a.readPolytopeAudit===!0,N=a.persistResidentArena!==!1&&!a.retainOperator&&!a.materialBuf&&!a.materialBankFloat32&&(a.persistResidentArena===!0||k),te=Math.max(32,r.stateBuffer.size),P=Math.max(48,r.thermoBuffer.size),ne=Math.max(128,i.mechanicsBuffer.size),F=null,I=null,L=null,R=null,z=!1,re=0,B=null;try{F=n.createBuffer({label:`ulg2-studio-sse1-next-state`,size:te,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),L=n.createBuffer({label:`ulg2-studio-sse1-next-mechanics`,size:ne,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),D(F,n),D(L,n),k&&(I=n.createBuffer({label:`ulg2-studio-sse1-next-thermo`,size:P,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),D(I,n));let t=[String(a.laneId||r.laneId||`default`),s,`${p.nx}x${p.ny}x${p.nz}`,Number(p.dx).toFixed(6),p.domainMinM.map(e=>Number(e).toFixed(4)).join(`,`),f.fingerprint,c,j?`g2`:`g0`,Ue(l)].join(`|`),d=N?Ke(n):null;if(d&&d.entries.has(t))R=d.entries.get(t),d.entries.delete(t),d.entries.set(t,R),d.hitCount+=1,z=!0;else{if(d)for(d.missCount+=1,d.allocCount+=1;d.entries.size>=8;){let e=d.entries.keys().next().value,t=d.entries.get(e);d.entries.delete(e),qe(t)}let e=n.createBuffer({label:`ulg2-studio-sse1-unified-meta`,size:s*16,usage:$.STORAGE|$.COPY_SRC|$.COPY_DST}),r=a.materialBuf||null,i=!1,u=Math.max(1,Math.trunc(Number(a.materialCount)||f.materialCount));if(!r){let e=a.materialBankFloat32||f.materialBankFloat32;u=Math.max(1,Math.floor(e.length/32)),r=n.createBuffer({label:`ulg2-studio-sse1-materials`,size:e.byteLength,usage:$.STORAGE|$.COPY_DST}),n.queue.writeBuffer(r,0,e),i=!0}let h=n.createBuffer({label:`ulg2-studio-sse1-adapter-params`,size:32,usage:$.UNIFORM|$.COPY_DST}),g=n.createBuffer({label:`ulg2-studio-sse1-adapter-params-sync`,size:32,usage:$.UNIFORM|$.COPY_DST}),D=new ArrayBuffer(32),O=new Uint32Array(D),k=new Float32Array(D);O[0]=s,O[1]=u,O[2]=0,O[3]=0,k[4]=Number(a.defaultCpJKgK)||f.materials[0]?.cpActive||449,k[5]=Math.max(1e-4,Number(a.defaultRadiusM)||p.dx*.45),k[6]=b,k[7]=0,n.queue.writeBuffer(h,0,D),O[2]=1,n.queue.writeBuffer(g,0,D);let A={device:n,label:a.label||`studio-sse1`,mpmCapacity:s,mpmGrid:p,materialBuf:r,mpmMetaBuf:e,mpmParticlesBuf:null,gravityY:v,gravityVec:_,hasMpm:!0},M=ce(A,{mode:`sse1`,wgslSource:l,substeps:Math.min(o,64),precision:c,repWeight:Number(a.repWeight)||1,preloadedSoa:!0,syncAosEachStep:!1,enableSparseBrickAtlas:a.enableSparseBrickAtlas!==!1,ambientTempK:y,ambientPressurePa:b,ambientAirRhoKgM3:x,ambientHumidity:S,ambientNucleiNorm:ee,ambientRadiationEnabled:C,gravityVec:_,lawFlagsMask:w,floorYM:T,muFriction:E,createSurfaceExtractor:a.createSurfaceExtractor||null,createSparseBrickVolumeDescriptor:a.createSparseBrickVolumeDescriptor||null,hub:a.hub||null}),N=M.handles.rt.ulg_gpu_arena_get(M.handles.pSoaH),te=M.handles.rt.ulg_gpu_arena_get(M.handles.activeMetaH),P=M.handles.ssDir.directoryBuf;R={disposed:!1,world:A,op:M,gate2Op:j?Me(n,{cap:s,mpmGrid:p,ssDirBuf:P,activeMetaBuf:te,pSoaBuf:N,mpmMetaBuf:e,materialBuf:r,gate12Bundle:f,ambientPressurePa:b,reactionRateScale:Number(a.reactionRateScale)||1,maxGasPressurePa:Number(a.maxGasPressurePa)||5e6,wallBoundary:m}):null,pSoaBuf:N,ssDirBuf:P,unifiedMetaBuf:e,adapterParamsBuf:h,adapterParamsSyncBuf:g,materialCount:u,defaultCpJKgK:k[4],defaultRadiusM:k[5],lastAmbientPressurePa:b,materialBuf:r,ownMatBuf:i,lastNextStateBuffer:null,lastNextThermoBuffer:null,needsSolidRepack:!1},d&&d.entries.set(t,R)}let g=typeof e.onPostFluidChunk==`function`,O=[];if(g){let e=Math.max(1,Math.min(o,64,Math.trunc(Number(a.solidCouplingChunkSubsteps)||2))),t=1;for(let n=e;n>=1;--n)if(o%n===0){t=n;break}let n=Math.max(1,Math.trunc(o/t));for(let e=0;e<n;e+=1)O.push(t)}else if(o<=64)O.push(o);else{let e=o;for(;e>0;){let t=Math.min(64,e);O.push(t),e-=t}}let A=O.length,V=O.every(e=>e===O[0]);if(R.lastAmbientPressurePa!==b){let e=new ArrayBuffer(32),t=new Uint32Array(e),r=new Float32Array(e);t[0]=s,t[1]=R.materialCount,t[2]=0,t[3]=0,r[4]=R.defaultCpJKgK,r[5]=R.defaultRadiusM,r[6]=b,r[7]=0,n.queue.writeBuffer(R.adapterParamsBuf,0,e),t[2]=1,n.queue.writeBuffer(R.adapterParamsSyncBuf,0,e),R.lastAmbientPressurePa=b}R.world.gravityY=v,R.world.gravityVec=_,R.op.setParams({substeps:O[0],repWeight:Number(a.repWeight)||1,ambientTempK:y,ambientPressurePa:b,ambientAirRhoKgM3:x,ambientHumidity:S,ambientNucleiNorm:ee,ambientRadiationEnabled:C,gravityVec:_,lawFlagsMask:w,floorYM:T,muFriction:E});let H=!z||r.stateBuffer!==R.lastNextStateBuffer||k&&r.thermoBuffer!==R.lastNextThermoBuffer,ie=!H&&R.needsSolidRepack===!0,ae=H||ie||a.forceRepackFromUpload===!0;H&&R.gate2Op&&R.gate2Op.resetState(),R.gate2Op&&R.gate2Op.prepareSubstep(h,m,{ambientPressurePa:b,thermalEnabled:u.thermalEnabled,reactionsEnabled:u.reactionsEnabled,pressureEnabled:u.pressureEnabled,mechEnabled:u.mechEnabled,radiationEnabled:u.radiationEnabled,gravityVec:_});let{packBgl:U,packPipeline:W,unpackSmBgl:oe,unpackSmPipeline:G,unpackThBgl:se,unpackThPipeline:K}=Ge(n),le=ae?n.createBindGroup({label:`ulg2-studio-sse1-pack-bg`,layout:U,entries:[{binding:0,resource:{buffer:ie?R.adapterParamsSyncBuf:R.adapterParamsBuf}},{binding:1,resource:{buffer:r.stateBuffer}},{binding:2,resource:{buffer:r.thermoBuffer}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:R.materialBuf}},{binding:5,resource:{buffer:R.pSoaBuf}},{binding:6,resource:{buffer:R.unifiedMetaBuf}}]}):null,q=g&&A>1?n.createBindGroup({label:`ulg2-studio-sse1-chunk-repack-bg`,layout:U,entries:[{binding:0,resource:{buffer:R.adapterParamsSyncBuf}},{binding:1,resource:{buffer:F}},{binding:2,resource:{buffer:I||r.thermoBuffer}},{binding:3,resource:{buffer:L}},{binding:4,resource:{buffer:R.materialBuf}},{binding:5,resource:{buffer:R.pSoaBuf}},{binding:6,resource:{buffer:R.unifiedMetaBuf}}]}):null,J=n.createBindGroup({label:`ulg2-studio-sse1-unpack-sm-bg`,layout:oe,entries:[{binding:0,resource:{buffer:R.adapterParamsBuf}},{binding:1,resource:{buffer:R.pSoaBuf}},{binding:2,resource:{buffer:R.unifiedMetaBuf}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:R.materialBuf}},{binding:5,resource:{buffer:F}},{binding:6,resource:{buffer:L}}]}),ue=k?n.createBindGroup({label:`ulg2-studio-sse1-unpack-th-bg`,layout:se,entries:[{binding:0,resource:{buffer:R.adapterParamsBuf}},{binding:1,resource:{buffer:R.pSoaBuf}},{binding:2,resource:{buffer:R.unifiedMetaBuf}},{binding:3,resource:{buffer:r.thermoBuffer}},{binding:4,resource:{buffer:R.materialBuf}},{binding:5,resource:{buffer:I}}]}):null,de=Math.ceil(s/64),Y=performance.now();if(V){let t=n.createCommandEncoder({label:`ulg2-studio-sse1-resident-encoder`});for(let n=0;n<A;n+=1){let i=O[n],o=n===A-1,c=n===0?le:q,l=o||g;R.op.encode(t,R.world,h*i,{readTelemetry:!1,extractSurface:o&&a.extractSurface===!0,preBurstHook:c?e=>{e.setPipeline(W),e.setBindGroup(0,c),e.dispatchWorkgroups(de)}:null,preP2gSubstepHook:R.gate2Op?e=>{R.gate2Op.encodeInPass(e)}:null,postBurstHook:l?e=>{o&&R.gate2Op&&M&&R.gate2Op.encodeAuditInPass(e),e.setPipeline(G),e.setBindGroup(0,J),e.dispatchWorkgroups(de),ue&&(e.setPipeline(K),e.setBindGroup(0,ue),e.dispatchWorkgroups(de))}:null}),g&&e.onPostFluidChunk({encoder:t,stepCount:i,dtSeconds:h,chunkIndex:n,totalChunks:A,skipPrepareWrite:n>0,stateBuffer:F,thermoBuffer:I||r.thermoBuffer,mechanicsBuffer:L,particleCount:s,ssDirBuf:R.ssDirBuf,mpmGrid:p})}R.gate2Op&&M&&(B=R.gate2Op.scheduleAuditReadback(t)),n.queue.submit([t.finish()])}else for(let t=0;t<A;t+=1){let i=O[t],o=t===A-1,c=t===0?le:q,l=o||g;R.op.setParams({substeps:i});let u=n.createCommandEncoder({label:`ulg2-studio-sse1-chunk-${t}`});R.op.encode(u,R.world,h*i,{readTelemetry:!1,extractSurface:o&&a.extractSurface===!0,preBurstHook:c?e=>{e.setPipeline(W),e.setBindGroup(0,c),e.dispatchWorkgroups(de)}:null,preP2gSubstepHook:R.gate2Op?e=>{R.gate2Op.encodeInPass(e)}:null,postBurstHook:l?e=>{o&&R.gate2Op&&M&&R.gate2Op.encodeAuditInPass(e),e.setPipeline(G),e.setBindGroup(0,J),e.dispatchWorkgroups(de),ue&&(e.setPipeline(K),e.setBindGroup(0,ue),e.dispatchWorkgroups(de))}:null}),g&&e.onPostFluidChunk({encoder:u,stepCount:i,dtSeconds:h,chunkIndex:t,totalChunks:A,skipPrepareWrite:t>0,stateBuffer:F,thermoBuffer:I||r.thermoBuffer,mechanicsBuffer:L,particleCount:s,ssDirBuf:R.ssDirBuf,mpmGrid:p}),o&&R.gate2Op&&M&&(B=R.gate2Op.scheduleAuditReadback(u)),n.queue.submit([u.finish()])}re=performance.now()-Y,R.lastNextStateBuffer=F,R.lastNextThermoBuffer=I||r.thermoBuffer,R.needsSolidRepack=g||a.hasNuclearSources===!0||e.hasNuclearSources===!0}catch(e){!z&&!N&&qe(R);try{F?.destroy?.()}catch{}try{I?.destroy?.()}catch{}try{L?.destroy?.()}catch{}throw e}let V=null;typeof B==`function`&&(V=await B());let H=Math.ceil(p.nx/8),ie=Math.ceil(p.ny/8),ae=Math.ceil(p.nz/8),U=a.retainOperator&&R.op.handles?.rt?{brickSize:8,brickDims:[H,ie,ae],totalBricks:H*ie*ae,brickDirBuf:R.op.handles.rt.ulg_gpu_arena_get(R.op.handles.brickDirH),activeBrickRowsBuf:R.op.handles.rt.ulg_gpu_arena_get(R.op.handles.activeBrickRowsH),atlasBuf:R.op.handles.rt.ulg_gpu_arena_get(R.op.handles.atlasH),candVoxelsBuf:R.op.handles.rt.ulg_gpu_arena_get(R.op.handles.candVoxelsH),candIndirectBuf:R.op.handles.rt.ulg_gpu_arena_get(R.op.handles.candIndirectH)}:null,W=`self-on-submitted-work-done`,oe=0;if(!a.retainOperator){let t=!1,r=()=>{t||(t=!0,N||qe(R))};if(typeof e.registerFusedSubmittedCleanup==`function`){let t=e.registerFusedSubmittedCleanup({schema:`peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0`,device:n,scope:`fused-resident-sequence-temporaries`,cleanup:r});t===!0||t?.accepted===!0?(W=`caller-terminal-fence`,oe=1):n.queue.onSubmittedWorkDone().then(r,r)}else N||n.queue.onSubmittedWorkDone().then(r,r)}let G=Xe(r,e.sphParticleState,o),K=r.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan??i.phaseCarrierPlan??e.mlsMpmParticleState?.phaseCarrierPlan??null,le=!!(e.deferContinuationOwnershipTransfer===!0&&r.identityBuffer),q=(Number.isFinite(Number(r?.time))?Number(r.time):Number.isFinite(Number(e.sphParticleState?.time))?Number(e.sphParticleState.time):Number.isFinite(Number(e.sphParticleState?.simTimeS))?Number(e.sphParticleState.simTimeS):0)+h*o,J={...r,...G,time:q,stateBuffer:F,ownsStateBuffer:!0,thermoBuffer:I||r.thermoBuffer,ownsThermoBuffer:!!I,identityBuffer:r.identityBuffer,ownsIdentityBuffer:!1,...le?{identityOwnership:`deferred-source-to-continuation-transfer`}:{},...r.materialPropertyBankWarmInputBuffer?{ownsMaterialPropertyBankWarmInputBuffer:!1}:{},...r.materialPropertyBankParticleSizeBuffer?{ownsMaterialPropertyBankParticleSizeBuffer:!1}:{},...K?{phaseCarrierPlan:K}:{}};delete J.exactMassInventory,delete J.exactMassInventoryRange,delete J.exactMassBuffer,delete J.exactMassLedger,delete J.exactEnergyRows,delete J.dispersedMediumOptics,delete J.ownsDispersedMediumOpticsBuffer,delete J.dispersedMediumOpticsBuffer,delete J.dispersedMediumOpticsSidecar,d(J);let ue={sphParticleUpload:J,mlsMpmParticleUpload:{...i,...G,time:q,mechanicsBuffer:L,ownsMechanicsBuffer:!0,...i.materialPropertyBankWarmInputBuffer?{ownsMaterialPropertyBankWarmInputBuffer:!1}:{},...i.materialPropertyBankParticleSizeBuffer?{ownsMaterialPropertyBankParticleSizeBuffer:!1}:{},...K?{phaseCarrierPlan:K}:{}}},de={...e.sphParticleState||{},...G,step:G.physicsTick,time:q,simTimeS:q,particleCount:s,...K?{phaseCarrierPlan:K}:{}},Y={...e.mlsMpmParticleState||{},...G,step:G.physicsTick,time:q,simTimeS:q,particleCount:s,...K?{phaseCarrierPlan:K}:{}},fe={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence.v0`,status:`fused-resident-sequence-executed`,engineBackend:`eshkol-sse1`,adapterSchema:`ulg2.studio-eshkol-sse1-adapter.v2`,multiLawSse1:!!(k||R.gate2Op),thermoBufferUpdated:!!I,residentArenaReused:z,gate2ReactionCount:f.reactionCount,gate12BundleFingerprint:f.fingerprint,precision:c,repWeight:Number(a.repWeight)||1,stepCount:o,internalPositionSubstepCount:o,storageGenerationDelta:1,committedPositionEpochDelta:1,physicsTickDelta:o,submissionMode:`single-terminal-submission`,commandSubmissionCount:1,submissionStepCounts:[o],maxSubstepsPerSubmission:null,presentationBoundaryCount:0,presentationBoundaryCompletedCount:0,presentationBoundaryFailureCount:0,presentationQosHostQueueFenceCount:0,logicalAuthorityPublicationCount:1,intermediateAuthorityPublicationCount:0,continuationOwnershipTransferDeferred:le,submittedCleanupOwnership:W,submittedCleanupRegistrationCount:oe,terminalLineageIdentity:G},pe={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence-preflight.v0`,status:`fused-resident-sequence-preflight-ready`,sequenceRunnable:!0,exactTerminalLineageReady:!0,blockers:[],sidecarBlockers:[],engineBackend:`eshkol-sse1`},X=A({scope:`eshkol-sse1-fused-resident-steps`,mapAsyncCount:+!!M,readbackBytes:M?96:0,hostQueueFenceCount:0,finalDiagnosticMapAsyncCount:+!!M,finalDiagnosticReadbackBytes:M?96:0,complete:!0}),me={backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,stepCount:o,nextSphParticleState:de,nextMlsMpmParticleState:Y,nextParticleUploads:ue,nextParticleBufferMode:`resident-gpu-only`,readbackMode:g,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,continuationAvailable:!0,...X,mapAsyncCount:+!!M,readbackBytes:M?96:0,hostQueueFenceCount:0,submitWallMs:re,fusedResidentSequence:fe,...V?{polytopeAuditReceipt:V}:{},...a.retainOperator?{eshkolSse1Operator:R.op,sparseBrickDescriptor:U}:{}};return{schema:t,backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,status:`resident-steps-executed`,stageGpuMs:null,gpuTimestampProfile:{status:`not-requested`},stepCount:o,completedStepCount:o,compactSummaryMode:e.compactSummaryMode||`none`,compactSummaryScope:e.compactSummaryScope||`full`,activeGridDispatchPlanRefreshMode:e.activeGridDispatchPlanRefreshMode||`none`,retainIntermediateSteps:!!e.retainIntermediateSteps,retainedIntermediateStepCount:0,retainedSteps:[],finalStep:me,stepSummaries:[],nextSphParticleState:de,nextMlsMpmParticleState:Y,nextParticleUploads:ue,nextResidentProductMass:null,nextParticleBufferMode:`resident-gpu-only`,readbackMode:g,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,continuationAvailable:!0,...X,mapAsyncCount:+!!M,readbackBytes:M?96:0,hostQueueFenceCount:0,renderStateReadbackAvailable:!1,fusedResidentSequence:fe,fusedResidentSequencePreflight:pe,gpuAuthoritativeState:!0,gate12Bundle:f,...V?{polytopeAuditReceipt:V}:{},...a.retainOperator?{eshkolSse1Operator:R.op,sparseBrickDescriptor:U}:{}}}export{et as runStudioEshkolSse1ResidentSequenceWebGpu};
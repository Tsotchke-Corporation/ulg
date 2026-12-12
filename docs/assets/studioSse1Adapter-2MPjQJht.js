import{Fg as e,en as t}from"./src-BNXzhnV1.js";import{Mt as n,lt as r}from"./schroederSpatialMechanicsFieldView-BjyFDLz8.js";import{c as i,l as a,o}from"./webgpuComputeLayout-BsXzVqBb.js";import{i as s}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{t as c}from"./gpuHandles-BvbHZESX.js";import{i as l,n as u,r as d}from"./lawAdapterContract-CmZbp_lD.js";const f={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256};function ee(e){let t=`// === MODULE: `,n=e.indexOf(t);if(n<0)throw Error(`[ulg2-mpm] Emitted WGSL missing module markers`);let r=e.slice(0,n),i=e.slice(n).split(t).filter(Boolean),a=Object.create(null);for(let e of i){let t=e.indexOf(`
`),n=e.slice(0,t).replace(/\s*===\s*$/,``).trim();a[n]=`${r}\n${e.slice(t+1)}`}return a}function p(e,t={}){let n=e.device,r=t.wgslSource;if(!r||typeof r!=`string`)throw TypeError(`[ulg2-mpm] options.wgslSource (emitted by eshkol_mpm_emitter) is required`);let i=Math.max(1,Math.trunc(Number(e.mpmCapacity)||0)),a=Math.trunc(Number(e.mpmGrid?.nx)||0),o=Math.trunc(Number(e.mpmGrid?.ny)||0),s=Math.trunc(Number(e.mpmGrid?.nz)||0);if(a<4||o<4||s<4)throw RangeError(`[ulg2-mpm] ERR_GRID_DIMS: grid dimensions (${a}x${o}x${s}) must each be >= 4`);let p=a*o*s;if(!Number.isSafeInteger(p)||p<=0||p>262144)throw RangeError(`[ulg2-mpm] ERR_CAPACITY: grid nodeCount ${p} exceeds 2-level scan limit 262144`);let m={substeps:Math.max(1,Math.min(64,Math.trunc(Number(t.substeps)||20))),massRefKg:Math.max(1e-4,Number(t.massRefKg)||10),floorYM:Number.isFinite(t.floorYM)?t.floorYM:e.mpmGrid.domainMinM[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.45,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):0,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):300,precision:t.precision===`sf64`?`sf64`:`f32`,syncAosEachStep:t.syncAosEachStep!==!1},h=c(n,{hub:t.hub||null}),g=ee(r),_=[],v=(e,t,n)=>{let r=h.ulg_gpu_arena_alloc(e,t,n);return _.push(r),r},y=f.STORAGE|f.COPY_SRC|f.COPY_DST,b=Math.min(p,i),x=m.precision===`sf64`?48:32,S=Math.max(1,Math.ceil(i/256)),C=v(224,f.UNIFORM|f.COPY_DST,`ulg2-mpm-params`),w=v(9*i*16,y,`ulg2-mpm-p-soa`),T=v(2*p*16,y,`ulg2-mpm-grid-out`),E=v(p*4,y,`ulg2-mpm-cell-counts`),te=v(p*4,y,`ulg2-mpm-cell-offsets`),D=v(p*4,y,`ulg2-mpm-cell-cursors`),O=v(p*8,y,`ulg2-mpm-cell-span`),k=v(512*4,y,`ulg2-mpm-block-sums`),A=v(i*4,y,`ulg2-mpm-sorted-pidx`),j=v(16,y|f.INDIRECT,`ulg2-mpm-active-meta`),M=v(b*4,y,`ulg2-mpm-active-cids`),N=v(p*4,y,`ulg2-mpm-cell-active-id`),P=v(b*27*x,y,`ulg2-mpm-cell-corners`),F=v(S*3*16,y,`ulg2-mpm-red-partials`),I=v(48,f.STORAGE|f.COPY_SRC,`ulg2-mpm-metrics`),L=v(48,f.MAP_READ|f.COPY_DST,`ulg2-mpm-metrics-read`),ne=e.materialBuf||e.materialsBuf,R=h.ulg_gpu_arena_wrap(ne,`world.materialBuf`),re=Math.max(1,Math.floor((Number(ne?.size)||128)/128)),ie=h.ulg_gpu_arena_wrap(e.mpmMetaBuf,`world.mpmMetaBuf`),z=e.mpmParticlesBuf?h.ulg_gpu_arena_wrap(e.mpmParticlesBuf,`world.mpmParticlesBuf`):null,B=z?h.ulg_gpu_pipeline_compile(g.aos_soa_bridge,`mpm_import_aos`):null,V=z?h.ulg_gpu_pipeline_compile(g.soa_to_aos,`mpm_export_aos`):null,H=h.ulg_gpu_pipeline_compile(g.bin_count,`mpm_bin_clear`),U=h.ulg_gpu_pipeline_compile(g.bin_count,`mpm_bin_count`),W=h.ulg_gpu_pipeline_compile(g.prefix_scan,`mpm_scan_blocks`),ae=h.ulg_gpu_pipeline_compile(g.prefix_scan,`mpm_scan_block_sums`),oe=h.ulg_gpu_pipeline_compile(g.prefix_scan,`mpm_scan_add_offsets`),se=h.ulg_gpu_pipeline_compile(g.bin_scatter,`mpm_bin_scatter_idx`),ce=h.ulg_gpu_pipeline_compile(g.cell_sort,`mpm_cell_sort_idx`),le=h.ulg_gpu_pipeline_compile(g.cell_reduce_p2g,`mpm_cell_reduce_p2g`),ue=h.ulg_gpu_pipeline_compile(g.node_collect_update,`mpm_node_collect_update`),de=h.ulg_gpu_pipeline_compile(g.g2p_svd,`mpm_g2p_svd`),fe=h.ulg_gpu_pipeline_compile(g.reduce_pass1,`mpm_reduce_pass1`),pe=h.ulg_gpu_pipeline_compile(g.reduce_pass2,`mpm_reduce_pass2`),me=B?h.ulg_gpu_bind_group_create(B,[[0,C],[1,z],[2,w]]):null,he=V?h.ulg_gpu_bind_group_create(V,[[0,C],[1,w],[2,z]]):null,ge=h.ulg_gpu_bind_group_create(H,[[0,C],[2,E],[3,A],[4,j],[6,N]]),_e=h.ulg_gpu_bind_group_create(U,[[0,C],[1,w],[2,E],[4,j],[5,M],[6,N]]),ve=h.ulg_gpu_bind_group_create(W,[[0,C],[1,E],[2,te],[3,k]]),G=h.ulg_gpu_bind_group_create(ae,[[0,C],[3,k]]),ye=h.ulg_gpu_bind_group_create(oe,[[0,C],[1,E],[2,te],[3,k],[4,D],[5,O]]),K=h.ulg_gpu_bind_group_create(se,[[0,C],[1,w],[2,D],[3,A]]),q=h.ulg_gpu_bind_group_create(ce,[[0,C],[1,j],[2,M],[3,O],[4,A]]),be=h.ulg_gpu_bind_group_create(le,[[0,C],[1,R],[2,ie],[3,M],[4,O],[5,A],[6,w],[7,P]]),xe=h.ulg_gpu_bind_group_create(ue,[[0,C],[1,N],[2,P],[3,T]]),Se=h.ulg_gpu_bind_group_create(de,[[0,C],[1,R],[2,ie],[3,A],[4,T],[5,w]]),J=h.ulg_gpu_bind_group_create(fe,[[0,C],[1,w],[2,F]]),Ce=h.ulg_gpu_bind_group_create(pe,[[0,C],[1,F],[2,I]]),we=new ArrayBuffer(224),Y=new Uint32Array(we),X=new Float32Array(we),Te=!!t.preloadedSoa,Ee=!1,De=!1,Oe=!1,Z={backend:`eshkol-v2`,precision:m.precision,hasReadback:!1,activeCount:0,moltenCount:0,fracturedCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,momentumKgMS:[0,0,0]};function ke(t){let n=Math.max(1e-6,Number(t)||1/60)/m.substeps;Y[0]=a,Y[1]=o,Y[2]=s,Y[3]=p,Y[4]=i,Y[5]=e.solidElemCount||0,Y[6]=0,Y[7]=0,X[8]=e.mpmGrid.domainMinM[0],X[9]=e.mpmGrid.domainMinM[1],X[10]=e.mpmGrid.domainMinM[2],X[11]=n,X[12]=e.mpmGrid.dx,X[13]=e.mpmGrid.dy,X[14]=e.mpmGrid.dz,X[15]=Number.isFinite(e.gravityY)?e.gravityY:-9.81,X[16]=m.massRefKg,X[17]=m.floorYM,X[18]=m.muFriction,X[19]=m.velDragS1,X[27]=m.ambientTempK,Y[39]=re,h.ulg_gpu_arena_write(C,we),Ee=!0}let Q=Math.max(1,Math.ceil(i/64)),$=Math.max(1,Math.ceil(p/64)),Ae=Math.max(Q,$),je=Math.max(1,Math.ceil(p/512)),Me=Math.max(1,Math.ceil(b/64)),Ne=Math.max(1,Math.ceil(a/4)),Pe=Math.max(1,Math.ceil(o/4)),Fe=Math.max(1,Math.ceil(s/4)),Ie=Object.freeze(Array.isArray(t.after)?[...t.after]:[]),Le=Object.freeze({id:`unified-mlsmpm-continuum`,lawNodeId:`law:unified-mlsmpm-continuum:eshkol-v2`,spatialAuthority:l.CANONICAL_SS_EPOCH,adapterMode:u.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`,`op-out:unified-mlsmpm-continuum`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`p_soa.vel_v0.w`,jLane:`p_soa.f0_j.w`}),conservedQuantities:Object.freeze([`mass`,`momentum`,`energy`]),validityDomain:Object.freeze({schroederChartAnchored:!0,zeroCasDeterministic:!0,precision:m.precision}),fallbackPolicy:d.DORMANT_SKIP,after:Ie,backend:`eshkol-v2`,precision:m.precision,handles:Object.freeze({pSoaH:w,gridOutH:T,activeMetaH:j,cellCornersH:P,metricsH:I,rt:h}),isActive:e=>!!(e&&e.hasMpm&&e.mpmCapacity>0),setParams(e={}){!e||typeof e!=`object`||(e.substeps!==void 0&&Number.isFinite(Number(e.substeps))&&(m.substeps=Math.max(1,Math.min(64,Math.trunc(Number(e.substeps))))),e.massRefKg!==void 0&&Number.isFinite(Number(e.massRefKg))&&(m.massRefKg=Math.max(1e-4,Number(e.massRefKg))),e.floorYM!==void 0&&Number.isFinite(Number(e.floorYM))&&(m.floorYM=Number(e.floorYM)),e.muFriction!==void 0&&Number.isFinite(Number(e.muFriction))&&(m.muFriction=Math.max(0,Number(e.muFriction))),e.velDragS1!==void 0&&Number.isFinite(Number(e.velDragS1))&&(m.velDragS1=Math.max(0,Number(e.velDragS1))),e.ambientTempK!==void 0&&Number.isFinite(Number(e.ambientTempK))&&(m.ambientTempK=Math.max(1.9,Number(e.ambientTempK))))},prepareStep(e,t){De||ke(t)},encodeStep(e,t,n,r={}){return Le.encode(e,t,n,r)},encode(e,t,n,{readTelemetry:r=!1}={}){if(De||i<=0||t&&t.hasMpm===!1)return null;Ee||ke(n);let a=h.ulg_gpu_encoder_wrap(e),o=[];!Te&&B&&me&&(o.push([B,me,Q,1,1]),Te=!0);for(let e=0;e<m.substeps;e+=1)o.push([H,ge,Ae,1,1]),o.push([U,_e,Q,1,1]),o.push([W,ve,je,1,1]),o.push([ae,G,1,1,1]),o.push([oe,ye,je,1,1]),o.push([se,K,Q,1,1]),o.push([ce,q,Me,1,1]),o.push({indirect:!0,pipeH:le,bgH:be,indirectBufH:j,offsetBytes:0}),o.push([ue,xe,Ne,Pe,Fe]),o.push([de,Se,Q,1,1]);m.syncAosEachStep&&V&&he&&o.push([V,he,Q,1,1]);let s=h.ulg_gpu_arena_get(L),c=!!(r&&!Oe&&s.mapState===`unmapped`);return c&&(o.push([fe,J,S,1,1]),o.push([pe,Ce,1,1,1])),h.ulg_gpu_dispatch_pass(a,o,`ulg2-eshkol-mpm-v2-batch`),h.ulg_gpu_encoder_release(a),c?(Oe=!0,e.copyBufferToBuffer(h.ulg_gpu_arena_get(I),0,s,0,48),async()=>{try{if(De)return Z;if(await s.mapAsync(1),De){try{s.unmap()}catch{}return Z}let e=new Float32Array(s.getMappedRange().slice(0));return s.unmap(),Z={backend:`eshkol-v2`,precision:m.precision,hasReadback:!0,activeCount:Math.round(e[0]),totalMassKg:e[1],kineticEnergyJ:e[2],maxTempK:e[3],momentumKgMS:[e[4],e[5],e[6]],moltenMassKg:e[7],moltenCount:Math.round(e[8]),fracturedCount:Math.round(e[9]),maxDamage:e[10],maxEqPlastic:e[11]},Z}catch{try{s.mapState===`mapped`&&s.unmap()}catch{}return Z}finally{Oe=!1}}):null},getTelemetry:()=>({...Z}),dispose(){De||(De=!0,h.ulg_gpu_destroy_owned(_))}});return Le}function m({hub:e,world:t,wgslSource:n,options:r={}}){let i=p(t,{...r,hub:e,wgslSource:n}),a=`ulg2.eshkol.mlsmpm.step`;return e&&typeof e.registerResidentStageExecutor==`function`&&e.registerResidentStageExecutor(a,({encoder:e,dt:n,readTelemetry:r=!1})=>(i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r}))),{stageId:a,operator:i,runStage({encoder:e,dt:n,readTelemetry:r=!1}){return i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r})},dispose(){i.dispose()}}}const h=Object.freeze({POINTS:`points`,AABB_BODIES:`aabb-bodies`,AABB_SUBS:`aabb-subs`}),g=Object.freeze({ALWAYS:0,POS_W_GT_ZERO:1,HYBRID_BODY_INTACT:2,WORKSHOP_BODY_INTACT:3,WORKSHOP_SUB_INTACT:4}),_=512*512,v=Object.freeze({COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),y=`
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

const SS_DIR_MAGIC: u32 = ${r}u;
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
`,b=`
${y}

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
`,x=`
${y}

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
`,S=`
${y}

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
`,C=`
${y}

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
`,w=new WeakMap;function T(e){let t=w.get(e);if(t)return t;let n=a(e,{label:`ulg-ss-dir-clear`,code:b,entryPoint:`ss_dir_clear_tiles`,bindings:[o(0,`uniform`),o(1,`read-only-storage`),o(2,`read-only-storage`),o(3,`storage`),o(4,`storage`)]}),r=a(e,{label:`ulg-ss-dir-count`,code:b,entryPoint:`ss_dir_count_entities`,bindings:[o(0,`uniform`),o(1,`read-only-storage`),o(2,`read-only-storage`),o(3,`storage`),o(4,`storage`)]}),i=[o(0,`uniform`),o(1,`read-only-storage`),o(2,`read-only-storage`),o(3,`storage`),o(4,`storage`),o(5,`storage`),o(6,`storage`)],s=a(e,{label:`ulg-ss-dir-scan-local`,code:x,entryPoint:`ss_dir_scan_local`,bindings:i}),c=a(e,{label:`ulg-ss-dir-scan-blocks`,code:x,entryPoint:`ss_dir_scan_blocks`,bindings:i}),l=a(e,{cacheKey:`ulg-ss-dir-scan-add-and-emit.v1`,label:`ulg-ss-dir-scan-add-and-emit`,code:S,entryPoint:`ss_dir_scan_add_and_emit`,bindings:[o(0,`uniform`),o(1,`read-only-storage`),o(2,`storage`),o(3,`storage`),o(4,`read-only-storage`),o(5,`storage`),o(6,`storage`)]}),u=a(e,{label:`ulg-ss-dir-bin`,code:C,entryPoint:`ss_dir_bin_entities`,bindings:[o(0,`uniform`),o(1,`read-only-storage`),o(2,`read-only-storage`),o(3,`read-only-storage`),o(4,`storage`),o(5,`storage`)]}),d=Object.freeze({clearPipe:n,countPipe:r,scanLocalPipe:s,scanBlocksPipe:c,scanAddAndEmitPipe:l,binPipe:u});return w.set(e,d),d}function E({entityCapacity:e,maxMembers:t,tileDims:n,maxUniqueCells:r=null}={}){let i=Math.max(1,Math.trunc(Number(e)||1)),a=Math.max(i,Math.trunc(Number(t)||i)),o=Math.max(1,Math.trunc(Number(n?.[0])||1)),s=Math.max(1,Math.trunc(Number(n?.[1])||1)),c=Math.max(1,Math.trunc(Number(n?.[2])||1)),l=o*s*c;if(l>_)throw RangeError(`SchroederSpatialDirectory tile cell count (${o}x${s}x${c} = ${l}) exceeds 2-level Blelloch limit (${_})`);let u=Math.max(1,Math.min(l,Math.trunc(Number(r)||Math.min(l,a)))),d=48+u*5,f=d+(u+1),ee=f+a,p=ee+i,m=p+16,h=m+l;return Object.freeze({entityCapacity:i,maxMembers:a,maxUniqueCells:u,tileDims:Object.freeze([o,s,c]),tileCellCount:l,headerWords:48,keysOffsetWords:48,offsetsOffsetWords:d,membersOffsetWords:f,entityToCellOffsetWords:ee,auxOffsetWords:p,tileLutOffsetWords:m,totalDirWords:h,totalDirBytes:Math.max(256,Math.ceil(h*4/16)*16)})}function te(t,{label:r=`ulg-ss-directory`,chart:a=null,chartId:o=0,level:s=0,domainMinM:c=[-2,0,-2],domainMaxM:u=[2,4,2],cellSizeM:d=.25,tileDims:f=null,entityBuf:ee,auxBodiesBuf:p=null,entityCount:m=0,entityCapacity:y=null,entityStrideFloats:b=12,posFloatOffset:x=0,ingestionMode:S=h.POINTS,activeFilter:C=g.ALWAYS,aabbPadM:w=0,radiusScale:te=1,bodyStrideFloats:D=32,maxMembers:O=null}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires a live WebGPU GPUDevice`);if(!ee)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires an entityBuf GPUBuffer`);let k=S===h.AABB_SUBS?2:+(S===h.AABB_BODIES),A=Math.fround(Math.max(1e-4,Number(d)||.25)),j=[Number(c?.[0])||0,Number(c?.[1])||0,Number(c?.[2])||0],M=[Number(u?.[0])||j[0]+A,Number(u?.[1])||j[1]+A,Number(u?.[2])||j[2]+A],N=a||e({chartId:o,globalBaseLevel:0,localMinLevel:Math.min(0,Math.trunc(Number(s)||0)),localMaxLevel:Math.max(0,Math.trunc(Number(s)||0)),referenceSpacingM:A,localBaseSpacingM:A,originInParentUnits:j,label:`${r}-chart`}),P=[Number(N.originHi?.[0]??N.originInParentUnits?.[0]??j[0])+Number(N.originLo?.[0]??0),Number(N.originHi?.[1]??N.originInParentUnits?.[1]??j[1])+Number(N.originLo?.[1]??0),Number(N.originHi?.[2]??N.originInParentUnits?.[2]??j[2])+Number(N.originLo?.[2]??0)],F,I,L;for(Array.isArray(f)&&f.length===3?(F=Math.max(1,Math.trunc(Number(f[0])||1)),I=Math.max(1,Math.trunc(Number(f[1])||1)),L=Math.max(1,Math.trunc(Number(f[2])||1))):(F=Math.max(2,Math.ceil((M[0]-j[0])/A)),I=Math.max(2,Math.ceil((M[1]-j[1])/A)),L=Math.max(2,Math.ceil((M[2]-j[2])/A)));F*I*L>_;)if(F>=I&&F>=L&&F>2)F=Math.ceil(F*.5);else if(I>=L&&I>2)I=Math.ceil(I*.5);else if(L>2)L=Math.ceil(L*.5);else break;let ne=[Math.floor((j[0]-P[0])/A),Math.floor((j[1]-P[1])/A),Math.floor((j[2]-P[2])/A)],R=Math.max(0,Math.trunc(Number(m)||0)),re=Math.max(1,R,Math.trunc(Number(y)||R)),ie=k===0?re:re*8,z=E({entityCapacity:re,maxMembers:O??ie,tileDims:[F,I,L]}),B=Math.max(16*1024*1024,Number(t.limits?.maxStorageBufferBindingSize)||128*1024*1024);if(z.totalDirBytes>B)throw RangeError(`SchroederSpatialDirectory buffer (${z.totalDirBytes} B) exceeds device maxStorageBufferBindingSize (${B} B)`);let V=Math.max(1,Math.ceil((z.tileCellCount+1)/512)),H=T(t),U=(e,n)=>t.createBuffer({label:`${r}-${e}`,size:Math.max(64,Math.ceil(n/16)*16),usage:v.STORAGE|v.COPY_SRC|v.COPY_DST}),W=t.createBuffer({label:`${r}-params`,size:160,usage:v.UNIFORM|v.COPY_DST}),ae=U(`sse1-directory`,z.totalDirBytes),oe=U(`tile-counts`,(z.tileCellCount+1)*4),se=U(`tile-nonempty`,(z.tileCellCount+1)*4),ce=U(`tile-offsets`,(z.tileCellCount+1)*4),le=U(`tile-ranks`,(z.tileCellCount+1)*4),ue=U(`tile-cursors`,(z.tileCellCount+1)*4),de=U(`block-sums`,Math.max(512,V)*8),fe=p?null:U(`dummy-aux`,64),pe=p||fe,me=i(t,{layout:H.countPipe.bindGroupLayout,label:`${r}-bg-count`,entries:[{binding:0,resource:{buffer:W}},{binding:1,resource:{buffer:ee}},{binding:2,resource:{buffer:pe}},{binding:3,resource:{buffer:oe}},{binding:4,resource:{buffer:se}}]}),he=i(t,{layout:H.scanLocalPipe.bindGroupLayout,label:`${r}-bg-scan`,entries:[{binding:0,resource:{buffer:W}},{binding:1,resource:{buffer:oe}},{binding:2,resource:{buffer:se}},{binding:3,resource:{buffer:ce}},{binding:4,resource:{buffer:le}},{binding:5,resource:{buffer:de}},{binding:6,resource:{buffer:ue}}]}),ge=i(t,{layout:H.scanAddAndEmitPipe.bindGroupLayout,label:`${r}-bg-scan-emit`,entries:[{binding:0,resource:{buffer:W}},{binding:1,resource:{buffer:oe}},{binding:2,resource:{buffer:ce}},{binding:3,resource:{buffer:le}},{binding:4,resource:{buffer:de}},{binding:5,resource:{buffer:ue}},{binding:6,resource:{buffer:ae}}]}),_e=i(t,{layout:H.binPipe.bindGroupLayout,label:`${r}-bg-bin`,entries:[{binding:0,resource:{buffer:W}},{binding:1,resource:{buffer:ee}},{binding:2,resource:{buffer:pe}},{binding:3,resource:{buffer:le}},{binding:4,resource:{buffer:ue}},{binding:5,resource:{buffer:ae}}]}),ve=new ArrayBuffer(160),G=new Uint32Array(ve,0,28),ye=new Int32Array(ve,0,28),K=new Float32Array(ve,112,8),q=0,be=R,xe=Number(w)||0,Se=A,J=[...P],Ce=[...ne],we=!1;function Y(e={}){return e.entityCount!==void 0&&(be=Math.max(0,Math.min(z.entityCapacity,Math.trunc(Number(e.entityCount)||0)))),e.aabbPadM!==void 0&&Number.isFinite(Number(e.aabbPadM))&&(xe=Math.max(0,Number(e.aabbPadM))),e.cellSizeM!==void 0&&Number(e.cellSizeM)>1e-4&&(Se=Math.fround(Number(e.cellSizeM))),Array.isArray(e.chartOrigin)&&e.chartOrigin.length===3&&(J=e.chartOrigin.map(e=>Number(e)||0)),Array.isArray(e.tileMin)&&e.tileMin.length===3&&(Ce=e.tileMin.map(e=>Math.trunc(Number(e)||0))),q=q+1>>>0,q===0&&(q=1),G[0]=be>>>0,G[1]=z.entityCapacity>>>0,G[2]=z.maxUniqueCells>>>0,G[3]=z.maxMembers>>>0,G[4]=F>>>0,G[5]=I>>>0,G[6]=L>>>0,G[7]=z.tileCellCount>>>0,ye[8]=Ce[0]|0,ye[9]=Ce[1]|0,ye[10]=Ce[2]|0,ye[11]=Math.trunc(Number(s)||0)|0,G[12]=N.chartId>>>0,G[13]=q>>>0,G[14]=k>>>0,G[15]=Math.trunc(Number(C)||0)>>>0,G[16]=Math.max(4,Math.trunc(Number(b)||12))>>>0,G[17]=Math.max(0,Math.trunc(Number(x)||0))>>>0,G[18]=z.keysOffsetWords>>>0,G[19]=z.offsetsOffsetWords>>>0,G[20]=z.membersOffsetWords>>>0,G[21]=z.entityToCellOffsetWords>>>0,G[22]=z.auxOffsetWords>>>0,G[23]=z.tileLutOffsetWords>>>0,G[24]=z.totalDirWords>>>0,G[25]=V>>>0,G[26]=0,G[27]=0,K[0]=J[0],K[1]=J[1],K[2]=J[2],K[3]=Se,K[4]=1/Se,K[5]=xe,K[6]=Number(te)||1,K[7]=Math.max(32,Math.trunc(Number(D)||32)),t.queue.writeBuffer(W,0,ve),q}Y();let X=Math.max(1,Math.ceil((z.tileCellCount+1)/64));function Te(e,{entityCountOverride:t=null}={}){if(we)return;let n=t===null?be:Math.max(0,Math.min(z.entityCapacity,Math.trunc(Number(t)||0))),r=n>0?Math.ceil(n/64):0;e.setPipeline(H.clearPipe.pipeline),e.setBindGroup(0,me),e.dispatchWorkgroups(X),r>0&&(e.setPipeline(H.countPipe.pipeline),e.setBindGroup(0,me),e.dispatchWorkgroups(r)),e.setPipeline(H.scanLocalPipe.pipeline),e.setBindGroup(0,he),e.dispatchWorkgroups(V),V>1&&(e.setPipeline(H.scanBlocksPipe.pipeline),e.setBindGroup(0,he),e.dispatchWorkgroups(1)),e.setPipeline(H.scanAddAndEmitPipe.pipeline),e.setBindGroup(0,ge),e.dispatchWorkgroups(V),r>0&&(e.setPipeline(H.binPipe.pipeline),e.setBindGroup(0,_e),e.dispatchWorkgroups(r))}function Ee(e,t={}){if(we)return;let n=e.beginComputePass({label:`${r}-build-sse1`});Te(n,t),n.end()}let De=[W,ae,oe,se,ce,le,ue,de,...fe?[fe]:[]];return Object.freeze({schema:`peercompute.ulg.schroeder-spatial-directory-gpu.v1`,directoryAbiSchema:n,spatialAuthority:l.CANONICAL_SS_EPOCH,label:r,scaleChart:N,level:Math.trunc(Number(s)||0),layout:z,get cellSizeM(){return Se},get chartOrigin(){return Object.freeze([...J])},get tileMin(){return Object.freeze([...Ce])},get generationId(){return q},get directoryBuf(){return ae},writeParams:Y,encodeBuildInPass:Te,encodeBuild:Ee,dispose(){if(!we){we=!0;for(let e of De)try{e.destroy()}catch{}}}})}const D={MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128,INDIRECT:256};function O(e,t={}){let n=e.device,r=t.wgslSource;if(!r||typeof r!=`string`)throw TypeError(`[ulg2-sse1-mpm] options.wgslSource (emitted by eshkol_emit_mpm_sse1_wgsl) is required`);let i=Math.max(1,Math.trunc(Number(e.mpmCapacity)||0)),a=Math.trunc(Number(e.mpmGrid?.nx)||0),o=Math.trunc(Number(e.mpmGrid?.ny)||0),s=Math.trunc(Number(e.mpmGrid?.nz)||0);if(a<8||o<8||s<8)throw RangeError(`[ulg2-sse1-mpm] Grid dims (${a}x${o}x${s}) must each be >= 8`);let f=a*o*s;if(!Number.isSafeInteger(f)||f>262144)throw RangeError(`[ulg2-sse1-mpm] nodeCount ${f} exceeds 262144`);let p=Number(e.mpmGrid.dx),m=Number(e.mpmGrid.dy),_=Number(e.mpmGrid.dz);if(!Number.isFinite(p)||p<=0||!Number.isFinite(m)||m<=0||!Number.isFinite(_)||_<=0)throw RangeError(`[ulg2-sse1-mpm] Grid spacing (${p}, ${m}, ${_}) must be finite and > 0`);if(Math.abs(m-p)>1e-6*p||Math.abs(_-p)>1e-6*p)throw RangeError(`[ulg2-sse1-mpm] SSE1 directory requires isotropic spacing dx===dy===dz (got ${p}, ${m}, ${_})`);let v=e.mpmGrid.domainMinM;if(!v||!Number.isFinite(v[0])||!Number.isFinite(v[1])||!Number.isFinite(v[2]))throw RangeError(`[ulg2-sse1-mpm] world.mpmGrid.domainMinM must contain 3 finite coordinates`);let y={substeps:Math.max(1,Math.min(64,Math.trunc(Number(t.substeps)||12))),massRefKg:Math.max(1e-6,Number(t.massRefKg)||1),floorYM:Number.isFinite(t.floorYM)?t.floorYM:v[1],muFriction:Number.isFinite(t.muFriction)?Math.max(0,t.muFriction):.35,velDragS1:Number.isFinite(t.velDragS1)?Math.max(0,t.velDragS1):0,ambientTempK:Number.isFinite(t.ambientTempK)?Math.max(1.9,t.ambientTempK):293.15,repWeight:Number.isFinite(t.repWeight)?Math.max(1,t.repWeight):1,precision:t.precision===`sf64`?`sf64`:`f32`,syncAosEachStep:t.syncAosEachStep===!0,enableSparseBrickAtlas:t.enableSparseBrickAtlas!==!1,marchingCubesIsovalue:Number.isFinite(t.marchingCubesIsovalue)?t.marchingCubesIsovalue:.15},b=c(n,{hub:t.hub||null}),x=ee(r),S=[],C=(e,t,n)=>{let r=b.ulg_gpu_arena_alloc(e,t,n);return S.push(r),r},w=null,T=null,E=null,O,k,A,j,M,N,P,F,I,L,ne,R,re,ie,z,B,V,H,U,W,ae,oe,se,ce,le,ue,de,fe,pe,me,he,ge,_e,ve,G,ye,K,q,be,xe,Se=1,J=D.STORAGE|D.COPY_SRC|D.COPY_DST,Ce=(a-2)*(o-2)*(s-2),we=Math.min(Ce,i),Y=y.precision===`sf64`?48:32,X=Math.max(1,Math.ceil(i/256)),Te=Math.ceil(a/8),Ee=Math.ceil(o/8),De=Math.ceil(s/8),Oe=Te*Ee*De,Z=Oe*512;try{O=C(224,D.UNIFORM|D.COPY_DST,`ulg2-sse1-params`),k=C(9*i*16,J,`ulg2-sse1-p-soa`),A=C(2*f*16,J,`ulg2-sse1-grid-out`),j=C(16,J|D.INDIRECT,`ulg2-sse1-active-meta`),M=C(we*27*Y,J,`ulg2-sse1-cell-corners`),N=C(X*3*16,J,`ulg2-sse1-red-partials`),P=C(48,D.STORAGE|D.COPY_SRC,`ulg2-sse1-metrics`),F=C(48,D.MAP_READ|D.COPY_DST,`ulg2-sse1-metrics-read`),I=C(Math.max(16,Oe*4),J,`ulg2-mc-brick-dir`),L=C(Oe*16*4,J,`ulg2-mc-active-brick-rows`),ne=C(Z*8*4,J,`ulg2-mc-atlas`),R=C(Z*4,J,`ulg2-mc-cand-voxels`),re=C(16,J|D.INDIRECT,`ulg2-mc-cand-indirect`);let r=b.ulg_gpu_arena_get(k);w=te(n,{label:`${e.label||`ulg2`}-mpm-sse1-dir`,domainMinM:[v[0]+.5*p,v[1]+.5*m,v[2]+.5*_],domainMaxM:[v[0]+(a-1.5)*p,v[1]+(o-1.5)*m,v[2]+(s-1.5)*_],cellSizeM:p,tileDims:[a-2,o-2,s-2],entityBuf:r,entityCount:i,entityCapacity:i,entityStrideFloats:4,posFloatOffset:0,ingestionMode:h.POINTS,activeFilter:g.POS_W_POSITIVE,maxMembers:i}),ie=b.ulg_gpu_arena_wrap(w.directoryBuf,`ssDir.directoryBuf`);let c=e.materialBuf||e.materialsBuf,l=b.ulg_gpu_arena_wrap(c,`world.materialBuf`);Se=Math.max(1,Math.floor((Number(c?.size)||128)/128));let u=b.ulg_gpu_arena_wrap(e.mpmMetaBuf,`world.mpmMetaBuf`),d=e.mpmParticlesBuf?b.ulg_gpu_arena_wrap(e.mpmParticlesBuf,`world.mpmParticlesBuf`):null;z=d?b.ulg_gpu_pipeline_compile(x.aos_soa_bridge,`mpm_import_aos`):null,B=d?b.ulg_gpu_pipeline_compile(x.soa_to_aos,`mpm_export_aos`):null,V=b.ulg_gpu_pipeline_compile(x.sse1_prep_indirect,`mpm_sse1_prep_indirect`),H=b.ulg_gpu_pipeline_compile(x.sse1_cell_sort,`mpm_sse1_cell_sort`),U=b.ulg_gpu_pipeline_compile(x.sse1_cell_reduce_p2g,`mpm_sse1_cell_reduce_p2g`),W=b.ulg_gpu_pipeline_compile(x.sse1_node_collect_update,`mpm_sse1_node_collect_update`),ae=b.ulg_gpu_pipeline_compile(x.sse1_g2p_svd,`mpm_sse1_g2p_svd`),oe=b.ulg_gpu_pipeline_compile(x.sparse_brick_clear,`mpm_brick_clear`),se=b.ulg_gpu_pipeline_compile(x.sparse_brick_mark,`mpm_brick_mark`),ce=b.ulg_gpu_pipeline_compile(x.sparse_brick_alloc,`mpm_brick_alloc`),le=b.ulg_gpu_pipeline_compile(x.sparse_brick_pack,`mpm_brick_pack`),ue=b.ulg_gpu_pipeline_compile(x.reduce_pass1,`mpm_reduce_pass1`),de=b.ulg_gpu_pipeline_compile(x.reduce_pass2,`mpm_reduce_pass2`),fe=z?b.ulg_gpu_bind_group_create(z,[[0,O],[1,d],[2,k]]):null,pe=B?b.ulg_gpu_bind_group_create(B,[[0,O],[1,k],[2,d]]):null,me=b.ulg_gpu_bind_group_create(V,[[0,O],[1,ie],[2,j]]),he=b.ulg_gpu_bind_group_create(H,[[0,O],[1,ie]]),ge=b.ulg_gpu_bind_group_create(U,[[0,O],[1,l],[2,u],[3,ie],[4,k],[5,M]]),_e=b.ulg_gpu_bind_group_create(W,[[0,O],[1,ie],[2,M],[3,A]]),ve=b.ulg_gpu_bind_group_create(ae,[[0,O],[1,l],[2,u],[3,ie],[4,A],[5,k]]),G=b.ulg_gpu_bind_group_create(oe,[[1,I]]),ye=b.ulg_gpu_bind_group_create(se,[[0,O],[1,A],[2,I]]),K=b.ulg_gpu_bind_group_create(ce,[[1,I],[2,L],[3,re]]),q=b.ulg_gpu_bind_group_create(le,[[0,O],[1,A],[2,I],[3,ne],[4,R]]),be=b.ulg_gpu_bind_group_create(ue,[[0,O],[1,k],[2,N]]),xe=b.ulg_gpu_bind_group_create(de,[[0,O],[1,N],[2,P]]),y.enableSparseBrickAtlas&&typeof t.createSparseBrickVolumeDescriptor==`function`&&typeof t.createSurfaceExtractor==`function`&&(E=t.createSparseBrickVolumeDescriptor({device:n,dims:[a,o,s],brickSize:8,directoryBuffer:b.ulg_gpu_arena_get(I),directoryOffset:0,directoryCount:Oe,directorySentinel:4294967295,activeBrickRowsBuffer:b.ulg_gpu_arena_get(L),activeBrickCount:Oe,activeBrickRowStrideU32:16,activeBrickAtlasCellOffsetLane:7,atlasBuffer:b.ulg_gpu_arena_get(ne),atlasCellCount:Z,atlasCellStrideFloats:8,atlasScalarLane:0,candidateVoxelIdsBuffer:b.ulg_gpu_arena_get(R),candidateVoxelCount:Z,candidateDispatchIndirectBuffer:b.ulg_gpu_arena_get(re),candidateDispatchIndirectOffsetBytes:0,backgroundValue:0,label:`${e.label||`ulg2`}-mpm-sparse-brick-volume`}),T=t.createSurfaceExtractor({device:n,volume:E}))}catch(e){try{T?.dispose?.()}catch{}try{w?.dispose?.()}catch{}throw b.ulg_gpu_destroy_owned(S),e}let ke=new ArrayBuffer(224),Q=new Uint32Array(ke),$=new Float32Array(ke),Ae=!!t.preloadedSoa,je=!1,Me=!0,Ne=NaN,Pe=!1,Fe=!1,Ie=null,Le={backend:`eshkol-sse1-v2`,precision:y.precision,hasReadback:!1,activeCount:0,representedEntityCount:0,moltenCount:0,totalMassKg:0,moltenMassKg:0,maxTempK:0,maxDamage:0,maxEqPlastic:0,kineticEnergyJ:0,momentumKgMS:[0,0,0]};function Re(t){let n=Number.isFinite(t)&&t>0?t:1/60,r=Math.max(1e-7,n)/y.substeps;Q[0]=a,Q[1]=o,Q[2]=s,Q[3]=f,Q[4]=i,Q[5]=e.solidElemCount||0,Q[6]=0,Q[7]=0,$[8]=v[0],$[9]=v[1],$[10]=v[2],$[11]=r,$[12]=p,$[13]=m,$[14]=_,$[15]=Number.isFinite(e.gravityY)?e.gravityY:-9.81,$[16]=y.massRefKg,$[17]=y.floorYM,$[18]=y.muFriction,$[19]=y.velDragS1,$[27]=y.ambientTempK,Q[39]=Se,$[48]=y.repWeight,$[49]=0,b.ulg_gpu_arena_write(O,ke),w.writeParams({entityCount:i}),je=!0,Me=!1,Ne=n}let ze=Math.max(1,Math.ceil(i/64)),Be=Math.max(1,Math.ceil(we/64)),Ve=Math.max(1,Math.ceil(Oe/64)),He=Math.max(1,Math.ceil(a/4)),Ue=Math.max(1,Math.ceil(o/4)),We=Math.max(1,Math.ceil(s/4)),Ge=Te*2,Ke=Ee*2,qe=De*2,Je=Object.freeze(Array.isArray(t.after)?[...t.after]:[]),Ye=Object.freeze({id:t.id||`unified-mlsmpm-continuum`,lawNodeId:`law:unified-mlsmpm-continuum:eshkol-sse1-v2`,spatialAuthority:l.CANONICAL_SS_EPOCH,adapterMode:u.COUPLED_FIELD_PARTICLE,reads:Object.freeze([`ss-epoch-state`,`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`,`op-out:unified-mlsmpm-continuum`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`p_soa.vel_v0.w`,jLane:`p_soa.f0_j.w`}),conservedQuantities:Object.freeze([`mass`,`momentum`,`energy`]),validityDomain:Object.freeze({schroederChartAnchored:!0,sse1Native:!0,zeroCasDeterministic:!0,precision:y.precision,repWeight:y.repWeight}),fallbackPolicy:d.DORMANT_SKIP,after:Je,backend:`eshkol-sse1-v2`,precision:y.precision,handles:Object.freeze({pSoaH:k,gridOutH:A,activeMetaH:j,cellCornersH:M,metricsH:P,brickDirH:I,activeBrickRowsH:L,atlasH:ne,candVoxelsH:R,candIndirectH:re,ssDir:w,rt:b}),isActive:e=>!!(e&&e.hasMpm&&e.mpmCapacity>0),setParams(e={}){if(!(!e||typeof e!=`object`)){if(e.substeps!==void 0){let t=Number(e.substeps);if(!Number.isFinite(t)||t<1)throw RangeError(`[ulg2-sse1-mpm] Invalid substeps: ${e.substeps}`);y.substeps=Math.max(1,Math.min(64,Math.trunc(t))),Me=!0}if(e.repWeight!==void 0){let t=Number(e.repWeight);if(!Number.isFinite(t)||t<1)throw RangeError(`[ulg2-sse1-mpm] Invalid repWeight: ${e.repWeight}`);y.repWeight=t,Me=!0}if(e.marchingCubesIsovalue!==void 0){let t=Number(e.marchingCubesIsovalue);if(!Number.isFinite(t))throw RangeError(`[ulg2-sse1-mpm] Invalid marchingCubesIsovalue: ${e.marchingCubesIsovalue}`);y.marchingCubesIsovalue=t}if(e.massRefKg!==void 0){let t=Number(e.massRefKg);if(!Number.isFinite(t)||t<=0)throw RangeError(`[ulg2-sse1-mpm] Invalid massRefKg: ${e.massRefKg}`);y.massRefKg=Math.max(1e-6,t),Me=!0}}},prepareStep(e,t){Pe||Re(t)},encodeStep(e,t,n,r={}){return Ye.encode(e,t,n,r)},encode(e,t,n,{readTelemetry:r=!1,extractSurface:a=!1}={}){if(Pe||i<=0||t&&t.hasMpm===!1)return null;let o=Number.isFinite(n)&&n>0?n:1/60;(!je||Me||o!==Ne)&&Re(o);let s=e.beginComputePass({label:`ulg2-eshkol-sse1-mpm-pass`});!Ae&&z&&fe&&(s.setPipeline(b.ulg_gpu_pipeline_get(z)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(fe)),s.dispatchWorkgroups(ze),Ae=!0);let c=b.ulg_gpu_arena_get(j);for(let e=0;e<y.substeps;e+=1)w.encodeBuildInPass(s,{entityCountOverride:i}),s.setPipeline(b.ulg_gpu_pipeline_get(V)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(me)),s.dispatchWorkgroups(1),s.setPipeline(b.ulg_gpu_pipeline_get(H)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(he)),s.dispatchWorkgroups(Be),s.setPipeline(b.ulg_gpu_pipeline_get(U)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(ge)),s.dispatchWorkgroupsIndirect(c,0),s.setPipeline(b.ulg_gpu_pipeline_get(W)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(_e)),s.dispatchWorkgroups(He,Ue,We),s.setPipeline(b.ulg_gpu_pipeline_get(ae)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(ve)),s.dispatchWorkgroups(ze);y.syncAosEachStep&&B&&pe&&(s.setPipeline(b.ulg_gpu_pipeline_get(B)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(pe)),s.dispatchWorkgroups(ze)),y.enableSparseBrickAtlas&&(a||T)&&(s.setPipeline(b.ulg_gpu_pipeline_get(oe)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(G)),s.dispatchWorkgroups(Ve),s.setPipeline(b.ulg_gpu_pipeline_get(se)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(ye)),s.dispatchWorkgroups(He,Ue,We),s.setPipeline(b.ulg_gpu_pipeline_get(ce)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(K)),s.dispatchWorkgroups(1),s.setPipeline(b.ulg_gpu_pipeline_get(le)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(q)),s.dispatchWorkgroups(Ge,Ke,qe));let l=b.ulg_gpu_arena_get(F),u=!!(r&&!Fe&&l.mapState===`unmapped`);return u&&(s.setPipeline(b.ulg_gpu_pipeline_get(ue)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(be)),s.dispatchWorkgroups(X),s.setPipeline(b.ulg_gpu_pipeline_get(de)),s.setBindGroup(0,b.ulg_gpu_bind_group_get(xe)),s.dispatchWorkgroups(1)),s.end(),u?(Fe=!0,e.copyBufferToBuffer(b.ulg_gpu_arena_get(P),0,l,0,48),async()=>{try{if(Pe)return Le;if(await l.mapAsync(1),Pe){try{l.unmap()}catch{}return Le}let e=new Float32Array(l.getMappedRange().slice(0));return l.unmap(),Le={backend:`eshkol-sse1-v2`,precision:y.precision,hasReadback:!0,activeCount:Math.round(e[0]),totalMassKg:e[1],kineticEnergyJ:e[2],maxTempK:e[3],momentumKgMS:[e[4],e[5],e[6]],moltenMassKg:e[7],moltenCount:Math.round(e[8]),representedEntityCount:Math.round(e[9]),maxDamage:e[10],maxEqPlastic:e[11]},Le}catch{try{l.mapState===`mapped`&&l.unmap()}catch{}return Le}finally{Fe=!1}}):null},async encodeSparseSurfaceInEncoder(e,{isovalue:t=y.marchingCubesIsovalue,vertexRowsBudget:n=131072}={}){return Pe||!T?null:(Ie=await T.extractSurface({isovalue:t,ownsBuffer:!0,readbackMode:`no-full-readback`,vertexRowsBudget:n,commandEncoder:e}),Ie)},getLastSurfaceExecution:()=>Ie,getTelemetry:()=>({...Le}),dispose(){if(!Pe){Pe=!0;try{T?.dispose?.()}catch{}try{w.dispose()}catch{}b.ulg_gpu_destroy_owned(S)}}});return Ye}function k({hub:e,world:t,wgslSource:n,options:r={}}){let i=O(t,{...r,hub:e,wgslSource:n}),a=`ulg2.eshkol.sse1.mlsmpm.step`;return e&&typeof e.registerResidentStageExecutor==`function`&&e.registerResidentStageExecutor(a,({encoder:e,dt:n,readTelemetry:r=!1,extractSurface:a=!1})=>(i.prepareStep(t,n),i.encodeStep(e,t,n,{readTelemetry:r,extractSurface:a}))),{stageId:a,operator:i,async stepWithSurface({encoder:e,dt:n,readTelemetry:r=!1,extractSurface:a=!0}){return i.prepareStep(t,n),{readFn:i.encodeStep(e,t,n,{readTelemetry:r,extractSurface:a}),surfExec:a?await i.encodeSparseSurfaceInEncoder(e):null}},dispose(){if(e&&typeof e.unregisterResidentStageExecutor==`function`)try{e.unregisterResidentStageExecutor(a)}catch{}i.dispose()}}}const A=new Map;function j(e,t,{target:n=`sse1`,precision:r=`f32`}={}){if(!e||typeof e.ccall!=`function`)throw TypeError(`[ulg2-canonical-mpm] Expected initialized ulg_mpm_emitter WASM module`);if(typeof t!=`string`||t.trim().length===0)throw TypeError(`[ulg2-canonical-mpm] Non-empty .esk source is required`);let i=+(r===`sf64`),a=n===`standalone`?`eshkol_mpm_compile_esk_to_wgsl_alloc`:`eshkol_mpm_compile_esk_to_sse1_wgsl_alloc`,o=`${a}:${i}:${t}`,s=A.get(o);if(s)return s;let c=e.ccall(a,`number`,[`string`,`number`],[t,i]);if(!c)throw Error(`[ulg2-canonical-mpm] Fail-closed .esk compilation rejected (${a}, sf64=${i})`);let l;try{l=e.UTF8ToString(c)}finally{e._free(c)}return A.set(o,l),l}function M(e,t={}){let n=t.mode===`standalone`?`standalone`:`sse1`,r=t.wgslSource||(t.emitterMod&&t.eskSource?j(t.emitterMod,t.eskSource,{target:n,precision:t.precision===`sf64`?`sf64`:`f32`}):null);if(!r)throw TypeError(`[ulg2-canonical-mpm] Supply either wgslSource or { emitterMod, eskSource }`);if(n===`standalone`){if(t.repWeight!==void 0&&Number(t.repWeight)>1)throw RangeError(`[ulg2-canonical-mpm] standalone mode does not support repWeight > 1; use mode="sse1"`);return t.hub?m({hub:t.hub,world:e,wgslSource:r,options:t}).operator:p(e,{...t,wgslSource:r})}return t.hub?k({hub:t.hub,world:e,wgslSource:r,options:t}).operator:O(e,{...t,wgslSource:r})}const N={COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128},P=new WeakMap;function F(e){let t=P.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg2-studio-sse1-adapter-wgsl`,code:`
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
`}),r=e.createBindGroupLayout({label:`ulg2-studio-sse1-adapter-bgl`,entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:`uniform`}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:5,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:6,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:7,visibility:GPUShaderStage.COMPUTE,buffer:{type:`storage`}},{binding:8,visibility:GPUShaderStage.COMPUTE,buffer:{type:`read-only-storage`}}]}),i=e.createPipelineLayout({bindGroupLayouts:[r]});return t={bgl:r,packPipeline:e.createComputePipeline({label:`ulg2-studio-pack-to-unified`,layout:i,compute:{module:n,entryPoint:`studio_pack_to_unified`}}),unpackPipeline:e.createComputePipeline({label:`ulg2-studio-unpack-from-unified`,layout:i,compute:{module:n,entryPoint:`studio_unpack_from_unified`}})},P.set(e,t),t}function I(){let e=new Float32Array(64);return e[0]=7874,e[1]=17e10,e[2]=82e9,e[3]=25e7,e[4]=1811,e[5]=3134,e[6]=449,e[7]=80.2,e[8]=247e3,e[9]=609e4,e[10]=.005,e[11]=1,e[32]=917,e[33]=22e8,e[34]=35e8,e[35]=15e5,e[36]=273.15,e[37]=373.15,e[38]=2090,e[39]=2.22,e[40]=334e3,e[41]=2257e3,e[42]=.001,e[43]=1,e}function L(e){let t=e.eshkolSse1Options||{};if(t.mpmGrid)return t.mpmGrid;let n=Array.isArray(e.boxDimsM)&&e.boxDimsM.length===3?e.boxDimsM.map(e=>Math.max(.05,Number(e)||1)):[1,1,1],r=Number(t.dx??e.gridSpacingM),i=Number.isFinite(r)&&r>0?r:Math.max(n[0],n[1],n[2])/24,a=Math.max(8,Math.min(64,Math.ceil(n[0]/i)+2)),o=Math.max(8,Math.min(64,Math.ceil(n[1]/i)+2)),s=Math.max(8,Math.min(64,Math.ceil(n[2]/i)+2));return{nx:a,ny:o,nz:s,dx:i,dy:i,dz:i,domainMinM:Array.isArray(t.domainMinM)?t.domainMinM:[-.5*a*i,0,-.5*s*i]}}function ne(e,t,n){let r=Number.isSafeInteger(e?.physicsTick)?e.physicsTick:Number.isSafeInteger(t?.physicsTick)?t.physicsTick:Number(t?.step)||0,i=Number.isSafeInteger(e?.physicsSubstep)?e.physicsSubstep:Number.isSafeInteger(t?.physicsSubstep)?t.physicsSubstep:0,a=Number.isSafeInteger(e?.storageGeneration)?e.storageGeneration:Number.isSafeInteger(t?.storageGeneration)?t.storageGeneration:0,o=Number.isSafeInteger(e?.committedPositionEpoch)?e.committedPositionEpoch:Number.isSafeInteger(t?.committedPositionEpoch)?t.committedPositionEpoch:0;return{physicsTick:r+n,physicsSubstep:i,storageGeneration:a+1,committedPositionEpoch:o+1,...e?.familyId===void 0?{}:{familyId:e.familyId},...e?.laneId===void 0?{}:{laneId:e.laneId}}}async function R(e={}){let n=e.device;if(!n||typeof n.createBuffer!=`function`)throw TypeError(`[ulg2-studio-sse1] Valid WebGPU GPUDevice is required`);let r=e.sphParticleUpload,i=e.mlsMpmParticleUpload;if(!r?.stateBuffer||!r?.thermoBuffer||!i?.mechanicsBuffer)throw TypeError(`[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required`);let a=e.eshkolSse1Options||{},o=Math.max(1,Math.trunc(Number(e.stepCount)||1));if(o>64)throw RangeError(`[ulg2-studio-sse1] stepCount=${o} exceeds single-encode SSE1 limit (64); split into <= 64-substep chunks`);let c=Math.max(1,Math.trunc(Number(r.particleCount??e.sphParticleState?.particleCount??Math.floor(r.stateBuffer.size/32))||1));if(r.stateBuffer.size<c*32)throw RangeError(`[ulg2-studio-sse1] stateBuffer (${r.stateBuffer.size} B) < particleCount*32 (${c*32} B)`);if(r.thermoBuffer.size<c*48)throw RangeError(`[ulg2-studio-sse1] thermoBuffer (${r.thermoBuffer.size} B) < particleCount*48 (${c*48} B)`);if(i.mechanicsBuffer.size<c*128)throw RangeError(`[ulg2-studio-sse1] mechanicsBuffer (${i.mechanicsBuffer.size} B) < particleCount*128 (${c*128} B)`);let l=a.wgslSource||(a.emitterMod&&a.eskSource?j(a.emitterMod,a.eskSource,{target:`sse1`,precision:a.precision===`sf64`?`sf64`:`f32`}):null);if(!l)throw TypeError(`[ulg2-studio-sse1] Supply eshkolSse1Options.wgslSource or { emitterMod, eskSource }`);let u=L(e),d=Number.isFinite(Number(e.dt))&&Number(e.dt)>0?Number(e.dt):1/240,f=e.readbackMode||`no-full-readback`,ee=Array.isArray(e.gravityMPerS2)&&Number.isFinite(Number(e.gravityMPerS2[1]))?Number(e.gravityMPerS2[1]):Number.isFinite(Number(a.gravityY))?Number(a.gravityY):-9.81,p=Math.max(32,r.stateBuffer.size),m=Math.max(128,i.mechanicsBuffer.size),h=null,g=null,_=null,v=null,y=null,b=a.materialBuf||null,x=!1,S=null,C=0;try{h=n.createBuffer({label:`ulg2-studio-sse1-next-state`,size:p,usage:N.STORAGE|N.COPY_SRC|N.COPY_DST}),g=n.createBuffer({label:`ulg2-studio-sse1-next-mechanics`,size:m,usage:N.STORAGE|N.COPY_SRC|N.COPY_DST}),s(h,n),s(g,n),_=n.createBuffer({label:`ulg2-studio-sse1-unified-p`,size:c*128,usage:N.STORAGE|N.COPY_SRC|N.COPY_DST}),v=n.createBuffer({label:`ulg2-studio-sse1-unified-meta`,size:c*16,usage:N.STORAGE|N.COPY_SRC|N.COPY_DST});let e=Math.max(1,Math.trunc(Number(a.materialCount)||2));if(!b){let t=a.materialBankFloat32||I();e=Math.max(1,Math.floor(t.length/32)),b=n.createBuffer({label:`ulg2-studio-sse1-materials`,size:t.byteLength,usage:N.STORAGE|N.COPY_DST}),n.queue.writeBuffer(b,0,t),x=!0}y=n.createBuffer({label:`ulg2-studio-sse1-adapter-params`,size:16,usage:N.UNIFORM|N.COPY_DST});let t=new ArrayBuffer(16),f=new Uint32Array(t),w=new Float32Array(t);f[0]=c,f[1]=e,w[2]=Number(a.defaultCpJKgK)||449,w[3]=Math.max(1e-4,Number(a.defaultRadiusM)||u.dx*.45),n.queue.writeBuffer(y,0,t);let T={device:n,label:a.label||`studio-sse1`,mpmCapacity:c,mpmGrid:u,materialBuf:b,mpmMetaBuf:v,mpmParticlesBuf:_,gravityY:ee,hasMpm:!0};S=M(T,{mode:`sse1`,wgslSource:l,substeps:o,precision:a.precision===`sf64`?`sf64`:`f32`,repWeight:Number(a.repWeight)||1,syncAosEachStep:!0,enableSparseBrickAtlas:a.enableSparseBrickAtlas!==!1,ambientTempK:Number(a.ambientTempK)||293.15,floorYM:Number.isFinite(a.floorYM)?a.floorYM:u.domainMinM[1],muFriction:Number.isFinite(a.muFriction)?a.muFriction:.35,createSurfaceExtractor:a.createSurfaceExtractor||null,createSparseBrickVolumeDescriptor:a.createSparseBrickVolumeDescriptor||null,hub:a.hub||null});let{bgl:E,packPipeline:te,unpackPipeline:D}=F(n),O=n.createBindGroup({label:`ulg2-studio-sse1-adapter-bg`,layout:E,entries:[{binding:0,resource:{buffer:y}},{binding:1,resource:{buffer:r.stateBuffer}},{binding:2,resource:{buffer:r.thermoBuffer}},{binding:3,resource:{buffer:i.mechanicsBuffer}},{binding:4,resource:{buffer:_}},{binding:5,resource:{buffer:v}},{binding:6,resource:{buffer:h}},{binding:7,resource:{buffer:g}},{binding:8,resource:{buffer:b}}]}),k=Math.ceil(c/64),A=performance.now(),j=n.createCommandEncoder({label:`ulg2-studio-sse1-resident-encoder`});{let e=j.beginComputePass({label:`ulg2-studio-pack-pass`});e.setPipeline(te),e.setBindGroup(0,O),e.dispatchWorkgroups(k),e.end()}S.encode(j,T,d*o,{readTelemetry:!1,extractSurface:a.extractSurface===!0});{let e=j.beginComputePass({label:`ulg2-studio-unpack-pass`});e.setPipeline(D),e.setBindGroup(0,O),e.dispatchWorkgroups(k),e.end()}n.queue.submit([j.finish()]),C=performance.now()-A}catch(e){try{S?.dispose?.()}catch{}try{h?.destroy?.()}catch{}try{g?.destroy?.()}catch{}try{_?.destroy?.()}catch{}try{v?.destroy?.()}catch{}try{y?.destroy?.()}catch{}if(x)try{b?.destroy?.()}catch{}throw e}let w=Math.ceil(u.nx/8),T=Math.ceil(u.ny/8),E=Math.ceil(u.nz/8),te=a.retainOperator&&S.handles?.rt?{brickSize:8,brickDims:[w,T,E],totalBricks:w*T*E,brickDirBuf:S.handles.rt.ulg_gpu_arena_get(S.handles.brickDirH),activeBrickRowsBuf:S.handles.rt.ulg_gpu_arena_get(S.handles.activeBrickRowsH),atlasBuf:S.handles.rt.ulg_gpu_arena_get(S.handles.atlasH),candVoxelsBuf:S.handles.rt.ulg_gpu_arena_get(S.handles.candVoxelsH),candIndirectBuf:S.handles.rt.ulg_gpu_arena_get(S.handles.candIndirectH)}:null,D=`self-on-submitted-work-done`,O=0;if(!a.retainOperator){let t=!1,r=()=>{if(!t){t=!0;try{S.dispose()}catch{}try{_.destroy()}catch{}try{v.destroy()}catch{}try{y.destroy()}catch{}if(x)try{b.destroy()}catch{}}};if(typeof e.registerFusedSubmittedCleanup==`function`){let t=e.registerFusedSubmittedCleanup({schema:`peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0`,device:n,scope:`fused-resident-sequence-temporaries`,cleanup:r});t===!0||t?.accepted===!0?(D=`caller-terminal-fence`,O=1):n.queue.onSubmittedWorkDone().then(r,r)}else n.queue.onSubmittedWorkDone().then(r,r)}let k=ne(r,e.sphParticleState,o),A=r.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan??i.phaseCarrierPlan??e.mlsMpmParticleState?.phaseCarrierPlan??null,P=!!(e.deferContinuationOwnershipTransfer===!0&&r.identityBuffer),R={sphParticleUpload:{...r,...k,stateBuffer:h,thermoBuffer:r.thermoBuffer,identityBuffer:r.identityBuffer,...P?{ownsIdentityBuffer:!1,identityOwnership:`deferred-source-to-continuation-transfer`}:{},...A?{phaseCarrierPlan:A}:{}},mlsMpmParticleUpload:{...i,...k,mechanicsBuffer:g,...A?{phaseCarrierPlan:A}:{}}},re={...e.sphParticleState||{},...k,step:k.physicsTick,particleCount:c,...A?{phaseCarrierPlan:A}:{}},ie={...e.mlsMpmParticleState||{},...k,step:k.physicsTick,particleCount:c,...A?{phaseCarrierPlan:A}:{}},z={schema:`peercompute.ulg.mls-mpm-fused-resident-sequence.v0`,status:`fused-resident-sequence-executed`,engineBackend:`eshkol-sse1`,adapterSchema:`ulg2.studio-eshkol-sse1-adapter.v1`,precision:a.precision===`sf64`?`sf64`:`f32`,repWeight:Number(a.repWeight)||1,stepCount:o,internalPositionSubstepCount:o,storageGenerationDelta:1,committedPositionEpochDelta:1,physicsTickDelta:o,submissionMode:`single-terminal-submission`,commandSubmissionCount:1,submissionStepCounts:[o],maxSubstepsPerSubmission:null,presentationBoundaryCount:0,presentationBoundaryCompletedCount:0,presentationBoundaryFailureCount:0,presentationQosHostQueueFenceCount:0,logicalAuthorityPublicationCount:1,intermediateAuthorityPublicationCount:0,continuationOwnershipTransferDeferred:P,submittedCleanupOwnership:D,submittedCleanupRegistrationCount:O,terminalLineageIdentity:k},B={status:`fused-resident-sequence-preflight-ready`,sequenceRunnable:!0,exactTerminalLineageReady:!0,blockers:[],sidecarBlockers:[],engineBackend:`eshkol-sse1`},V={backend:`eshkol-sse1`,stepCount:o,nextParticleUploads:R,nextParticleBufferMode:`resident-gpu-only`,readbackMode:f,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0,submitWallMs:C,fusedResidentSequence:z,...a.retainOperator?{eshkolSse1Operator:S,sparseBrickDescriptor:te}:{}};return{schema:t,backend:`eshkol-sse1`,engineBackend:`eshkol-sse1`,status:`resident-steps-executed`,stageGpuMs:null,gpuTimestampProfile:{status:`not-requested`},stepCount:o,completedStepCount:o,compactSummaryMode:e.compactSummaryMode||`none`,compactSummaryScope:e.compactSummaryScope||`full`,activeGridDispatchPlanRefreshMode:e.activeGridDispatchPlanRefreshMode||`none`,retainIntermediateSteps:!!e.retainIntermediateSteps,retainedIntermediateStepCount:0,retainedSteps:[],finalStep:V,stepSummaries:[],nextSphParticleState:re,nextMlsMpmParticleState:ie,nextParticleUploads:R,nextResidentProductMass:null,nextParticleBufferMode:`resident-gpu-only`,readbackMode:f,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,residentContinuationReady:!0,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0,renderStateReadbackAvailable:!1,fusedResidentSequence:z,fusedResidentSequencePreflight:B,gpuAuthoritativeState:!0,...a.retainOperator?{eshkolSse1Operator:S,sparseBrickDescriptor:te}:{}}}export{R as runStudioEshkolSse1ResidentSequenceWebGpu};
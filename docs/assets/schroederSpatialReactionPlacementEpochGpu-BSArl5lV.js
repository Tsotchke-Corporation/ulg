import{n as e}from"./chunk-QTnfLwEv.js";import{Oc as t,kc as n}from"./src-DJU_c4Oa.js";import{Ln as r,Rn as i,Sn as a,Un as o,er as s,qn as c,rn as l,sr as u}from"./wgsl-D4QJvIVR.js";import"./schroederSpatialMechanicsFieldView-BjyFDLz8.js";import{Gt as d,Kt as f,Wt as p,ft as m,qt as h}from"./sphGpuBuffers-DF2kBXnT.js";import{U as g}from"./localClosureFitCache-2ReK5NCH.js";import{a as _,c as v,i as y,o as b,s as x}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{C as S,E as C,S as w,b as T,c as E,d as D,f as O,m as k,n as A,o as j,u as M,w as N}from"./webgpuComputeLayout-DJ1yNp0p.js";import{n as ee}from"./lawActivationReceiptRing-Bu862Jv7.js";import{c as P,n as F,t as I}from"./sphExactMassWgsl-quqzAZyn.js";import{R as te,r as ne}from"./sphRetiredExactStubs-pWDwmcgv.js";import{n as re}from"./sphGpuReadbackTelemetry-C5LssH1n.js";import{B as L,D as ie,f as ae,j as oe,p as R}from"./schroederSpatialEpochGpu-D9HZi0KJ.js";import{n as z,r as B,t as se}from"./sphCanonicalContactMotionBound-BD5sybjy.js";function ce(e=null){let t=e?.phaseCarrierPlan,n=Number(t?.lineageCapacity),r=Number(e?.particleCount);return t?.schema===`peercompute.ulg.sph-phase-carrier-plan.v2`&&Number(t.phaseLaneCount)===4&&Number.isSafeInteger(n)&&n>0&&n*4===r?n:0}const V=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8,INDIRECT:256}),H=`
struct ReactionDormancyParams {
  // particle count, allocated cells x, y, z
  counts: vec4<u32>,
  // state stride (vec4s), thermo stride (vec4s), reaction count, record stride (vec4s)
  strides: vec4<u32>,
  // cell edge floor (m), maximum contact radius (m), uncertainty enabled (1/0), uncertainty word offset (f32-encoded u32)
  config: vec4<f32>,
  // grid extent x, y, z, write_invalid_proposal (1 = write (-1,-1,0,0) for indirect dispatch, 0 = write -7 sentinel)
  box: vec4<f32>,
  // grid origin x, y, z, ss base grid spacing (m, > 0 in canonical SS mode)
  origin: vec4<f32>,
  // canonical SS [min_level, max_level, levels_valid (1/0), unused]
  ss_levels: vec4<i32>,
};
@group(0) @binding(0) var<uniform> params: ReactionDormancyParams;
@group(0) @binding(1) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> source_thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> reaction_records: array<vec4<f32>>;
// Per cell: [material presence mask, maximum temperature key].
@group(0) @binding(4) var<storage, read_write> cell_words: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> dormant: array<u32>;
// [active, dormant, present, overflow, dispatchX, dispatchY, dispatchZ, activeCopy]
@group(0) @binding(6) var<storage, read_write> counts: array<atomic<u32>>;
// The discovery proposal rows: a dormant source's row gets the sentinel the
// discovery pass checks before overwriting its row.
@group(0) @binding(7) var<storage, read_write> proposal_rows: array<vec4<f32>>;
// Compacted active source indices [0..active-1].
@group(0) @binding(8) var<storage, read_write> active_indices: array<u32>;
// Optional per-source G6/A4 temperature uncertainty dT (K); active when params.config.z > 0.5.
@group(0) @binding(9) var<storage, read> temperature_uncertainty: array<f32>;
const REACTION_DORMANCY_SENTINEL: vec4<f32> = vec4<f32>(-7.0, -7.0, -7.0, -7.0);
const REACTION_INVALID_PROPOSAL: vec4<f32> = vec4<f32>(-1.0, -1.0, 0.0, 0.0);

fn finite(value: f32) -> bool { return value == value && abs(value) <= 3.402823e38; }

fn source_uncertainty(i: u32) -> f32 {
  if (params.config.z <= 0.5) { return 0.0; }
  let offset = u32(max(0.0, params.config.w));
  let idx = offset + i;
  if (idx >= arrayLength(&temperature_uncertainty)) { return 0.0; }
  return temperature_uncertainty[idx];
}

fn grid_edge() -> f32 {
  return max(params.config.x, params.config.y) * 1.0001;
}
fn grid_dims(edge: f32) -> vec3<i32> {
  return clamp(vec3<i32>(ceil(params.box.xyz / edge)), vec3<i32>(1), vec3<i32>(params.counts.yzw));
}
// Clamping is 1-Lipschitz per axis, so partners stay within one cell.
fn cell_of(p: vec3<f32>, edge: f32, dims: vec3<i32>) -> vec3<i32> {
  return clamp(vec3<i32>(floor((p - params.origin.xyz) / edge)), vec3<i32>(0), dims - vec3<i32>(1));
}
fn cell_index(c: vec3<i32>, dims: vec3<i32>) -> u32 {
  return u32(c.x) + u32(dims.x) * (u32(c.y) + u32(dims.y) * u32(c.z));
}
fn material_bit(material: f32) -> u32 {
  return 1u << (u32(material) & 31u);
}
fn source_present(i: u32) -> bool {
  return source_state[i * params.strides.x].w > 0.0;
}

@compute @workgroup_size(64)
fn reset_cells(@builtin(global_invocation_id) id: vec3<u32>) {
  let cells = params.counts.y * params.counts.z * params.counts.w;
  if (id.x < cells) {
    atomicStore(&cell_words[id.x * 2u], 0u);
    atomicStore(&cell_words[id.x * 2u + 1u], 0u);
  }
  if (id.x < 4u) { atomicStore(&counts[id.x], 0u); }
}

@compute @workgroup_size(64)
fn scatter_sources(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x || !source_present(i)) { return; }
  let edge = grid_edge();
  let dims = grid_dims(edge);
  let p = source_state[i * params.strides.x].xyz;
  let thermo0 = source_thermo[i * params.strides.y];
  let dt = source_uncertainty(i);
  let c = cell_index(cell_of(select(params.origin.xyz, p, finite(p.x) && finite(p.y) && finite(p.z)), edge, dims), dims);
  // A malformed material, temperature, or uncertainty poisons its cell: every
  // material present, maximum temperature, so every source near it stays active.
  let valid = finite(thermo0.x) && thermo0.x >= 0.0 && finite(thermo0.z) && finite(dt) && dt >= 0.0 && dt <= 3.0e38;
  atomicOr(&cell_words[c * 2u], select(0xffffffffu, material_bit(thermo0.x), valid));
  // Temperatures order as their f32 bits when positive; pad by uncertainty +dT.
  let t_hi = min(3.0e38, max(thermo0.z, 0.0) + max(dt, 0.0));
  let key = select(0x7f7fffffu, bitcast<u32>(t_hi), valid);
  atomicMax(&cell_words[c * 2u + 1u], key);
}

@compute @workgroup_size(64)
fn classify_sources(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  if (!source_present(i)) {
    dormant[i] = 0u;
    if (params.box.w > 0.5 && i < arrayLength(&proposal_rows)) {
      proposal_rows[i] = REACTION_INVALID_PROPOSAL;
    }
    return;
  }
  // Present sources only: an absent row is never read as dormant, and a
  // stale sentinel cannot survive (the discovery pass rewrites every row).
  atomicAdd(&counts[2], 1u);
  let p = source_state[i * params.strides.x].xyz;
  let thermo0 = source_thermo[i * params.strides.y];
  let dt = source_uncertainty(i);
  var is_active = !(finite(thermo0.x) && thermo0.x >= 0.0 && finite(thermo0.z)
    && finite(dt) && dt >= 0.0 && dt <= 3.0e38
    && finite(p.x) && finite(p.y) && finite(p.z));
  if (!is_active) {
    let edge = grid_edge();
    let dims = grid_dims(edge);
    let c = cell_of(p, edge, dims);
    var halo_mask = 0u;
    var halo_max_key = 0u;
    for (var dz = -1; dz <= 1; dz++) {
      for (var dy = -1; dy <= 1; dy++) {
        for (var dx = -1; dx <= 1; dx++) {
          let n = c + vec3<i32>(dx, dy, dz);
          if (any(n < vec3<i32>(0)) || any(n >= dims)) { continue; }
          let k = cell_index(n, dims);
          halo_mask = halo_mask | atomicLoad(&cell_words[k * 2u]);
          halo_max_key = max(halo_max_key, atomicLoad(&cell_words[k * 2u + 1u]));
        }
      }
    }
    let halo_max_temperature = bitcast<f32>(halo_max_key);
    let self_material = thermo0.x;
    let stride = params.strides.w;
    for (var r = 0u; r < params.strides.z && !is_active; r++) {
      let base = r * stride;
      if (base + 2u >= arrayLength(&reaction_records)) { is_active = true; break; }
      let row0 = reaction_records[base];
      let row1 = reaction_records[base + 1u];
      let row2 = reaction_records[base + 2u];
      // The discovery kernel's own per-reaction skips.
      if (row2.x != 1.0 || !finite(row1.y) || row1.y <= 0.0 || !finite(row0.w)
        || row0.x == row0.y) { continue; }
      var other = -1.0;
      if (self_material == row0.x) { other = row0.y; }
      else if (self_material == row0.y) { other = row0.x; }
      else { continue; }
      if (!(finite(other) && other >= 0.0)) { is_active = true; break; }
      if ((halo_mask & material_bit(other)) != 0u && halo_max_temperature >= row0.w) {
        is_active = true;
      }
    }
  }
  dormant[i] = select(1u, 0u, is_active);
  if (!is_active && i < arrayLength(&proposal_rows)) {
    proposal_rows[i] = select(REACTION_DORMANCY_SENTINEL, REACTION_INVALID_PROPOSAL, params.box.w > 0.5);
  }
  if (is_active) {
    let slot = atomicAdd(&counts[0], 1u);
    active_indices[slot] = i;
  } else {
    atomicAdd(&counts[1], 1u);
  }
}

@compute @workgroup_size(1)
fn finalize_dispatch() {
  let active_count = atomicLoad(&counts[0]);
  atomicStore(&counts[4], (active_count + 63u) / 64u);
  atomicStore(&counts[5], 1u);
  atomicStore(&counts[6], 1u);
  atomicStore(&counts[7], active_count);
}
`,le=`
${H}
@group(0) @binding(10) var<storage, read> spatial_directory: array<u32>;

const SS_DIR_MAGIC: u32 = 0x53534531u;
const SS_DIR_STATUS_READY_ADMITTED: u32 = 3u;
const SS_DIR_STATUS_REJECT_MASK: u32 = 28u;

fn ss_dir_valid() -> bool {
  if (arrayLength(&spatial_directory) < 48u) { return false; }
  let status = spatial_directory[2u];
  return spatial_directory[0u] == SS_DIR_MAGIC
    && (spatial_directory[1u] == 1u || spatial_directory[1u] == 2u)
    && (status & SS_DIR_STATUS_READY_ADMITTED) == SS_DIR_STATUS_READY_ADMITTED
    && (status & SS_DIR_STATUS_REJECT_MASK) == 0u;
}

fn ss_find_cell(cell_count: u32, keys_off: u32, want_key: array<u32, 5>) -> u32 {
  var lo = 0u;
  var hi = cell_count;
  while (lo < hi) {
    let mid = lo + ((hi - lo) >> 1u);
    let base = keys_off + mid * 5u;
    var cmp = 0i;
    for (var w = 0u; w < 5u; w = w + 1u) {
      let kv = spatial_directory[base + w];
      if (kv < want_key[w]) { cmp = -1i; break; }
      if (kv > want_key[w]) { cmp = 1i; break; }
    }
    if (cmp == 0i) { return mid; }
    if (cmp < 0i) { lo = mid + 1u; } else { hi = mid; }
  }
  return 0xffffffffu;
}

@compute @workgroup_size(64)
fn reset_cells_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  let max_cells = min(arrayLength(&cell_words) / 2u, select(0u, spatial_directory[18u], ss_dir_valid()));
  if (id.x < max_cells) {
    atomicStore(&cell_words[id.x * 2u], 0u);
    atomicStore(&cell_words[id.x * 2u + 1u], 0u);
  }
  if (id.x < 4u) { atomicStore(&counts[id.x], 0u); }
}

@compute @workgroup_size(64)
fn reduce_ss_cells(@builtin(global_invocation_id) id: vec3<u32>) {
  if (!ss_dir_valid()) { return; }
  let cell_count = min(spatial_directory[18u], arrayLength(&cell_words) / 2u);
  let c = id.x;
  if (c >= cell_count) { return; }
  let offsets_off = spatial_directory[30u];
  let members_off = spatial_directory[31u];
  let begin = spatial_directory[offsets_off + c];
  let end = spatial_directory[offsets_off + c + 1u];
  var mat_mask = 0u;
  var max_t_key = 0u;
  for (var m = begin; m < end; m = m + 1u) {
    let i = spatial_directory[members_off + m];
    if (i >= params.counts.x || !source_present(i)) { continue; }
    let thermo0 = source_thermo[i * params.strides.y];
    let dt = source_uncertainty(i);
    let valid = finite(thermo0.x) && thermo0.x >= 0.0 && finite(thermo0.z) && finite(dt) && dt >= 0.0 && dt <= 3.0e38;
    mat_mask = mat_mask | select(0xffffffffu, material_bit(thermo0.x), valid);
    let t_hi = min(3.0e38, max(thermo0.z, 0.0) + max(dt, 0.0));
    max_t_key = max(max_t_key, select(0x7f7fffffu, bitcast<u32>(t_hi), valid));
  }
  atomicStore(&cell_words[c * 2u], mat_mask);
  atomicStore(&cell_words[c * 2u + 1u], max_t_key);
}

@compute @workgroup_size(64)
fn classify_sources_ss(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  if (!source_present(i)) {
    dormant[i] = 0u;
    if (params.box.w > 0.5 && i < arrayLength(&proposal_rows)) {
      proposal_rows[i] = REACTION_INVALID_PROPOSAL;
    }
    return;
  }
  atomicAdd(&counts[2], 1u);
  let p = source_state[i * params.strides.x].xyz;
  let thermo0 = source_thermo[i * params.strides.y];
  let dt = source_uncertainty(i);
  let dir_ok = ss_dir_valid();
  let ss_base_spacing = params.origin.w;
  var is_active = !(finite(thermo0.x) && thermo0.x >= 0.0 && finite(thermo0.z)
    && finite(dt) && dt >= 0.0 && dt <= 3.0e38
    && finite(p.x) && finite(p.y) && finite(p.z)
    && dir_ok && ss_base_spacing > 0.0);
  if (!is_active) {
    let cell_count = min(spatial_directory[18u], arrayLength(&cell_words) / 2u);
    let keys_off = spatial_directory[29u];
    let p2c_off = spatial_directory[32u];
    let raw_p2c = spatial_directory[p2c_off + i];
    let self_cell = select(raw_p2c, raw_p2c - 1u, spatial_directory[1u] >= 2u);
    let has_cell = select((raw_p2c < cell_count), ((raw_p2c > 0u) && (self_cell < cell_count)), spatial_directory[1u] >= 2u);
    if (!has_cell) {
      is_active = true;
    } else {
      let kb = keys_off + self_cell * 5u;
      let chart_id = spatial_directory[kb + 0u];
      let self_level = bitcast<i32>(spatial_directory[kb + 1u] ^ 0x80000000u);
      var min_level = self_level;
      var max_level = self_level;
      if (params.ss_levels.z != 0i && params.ss_levels.x <= params.ss_levels.y && (params.ss_levels.y - params.ss_levels.x) <= 8i) {
        min_level = min(params.ss_levels.x, self_level);
        max_level = max(params.ss_levels.y, self_level);
      }
      let edge = grid_edge();
      var halo_mask = 0u;
      var halo_max_key = 0u;
      var halo_exceeded = false;
      for (var lvl = min_level; lvl <= max_level && !halo_exceeded; lvl = lvl + 1i) {
        let spacing_m = ss_base_spacing * exp2(f32(lvl));
        let halo_f = ceil(edge / max(spacing_m, 1.0e-30));
        if (!(spacing_m > 0.0) || halo_f > 2.0) {
          halo_exceeded = true;
          break;
        }
        let halo_r = max(1i, i32(halo_f));
        let lvl_key = bitcast<u32>(lvl) ^ 0x80000000u;
        let base_cell = vec3<i32>(floor(p / spacing_m));
        for (var dz = -halo_r; dz <= halo_r; dz = dz + 1i) {
          for (var dy = -halo_r; dy <= halo_r; dy = dy + 1i) {
            for (var dx = -halo_r; dx <= halo_r; dx = dx + 1i) {
              let c = base_cell + vec3<i32>(dx, dy, dz);
              let want_key = array<u32, 5>(
                chart_id,
                lvl_key,
                bitcast<u32>(c.x) ^ 0x80000000u,
                bitcast<u32>(c.y) ^ 0x80000000u,
                bitcast<u32>(c.z) ^ 0x80000000u
              );
              let k = ss_find_cell(cell_count, keys_off, want_key);
              if (k == 0xffffffffu) { continue; }
              halo_mask = halo_mask | atomicLoad(&cell_words[k * 2u]);
              halo_max_key = max(halo_max_key, atomicLoad(&cell_words[k * 2u + 1u]));
            }
          }
        }
      }
      if (halo_exceeded) {
        is_active = true;
      } else {
        let halo_max_temperature = bitcast<f32>(halo_max_key);
        let self_material = thermo0.x;
        let stride = params.strides.w;
        for (var r = 0u; r < params.strides.z && !is_active; r++) {
          let base = r * stride;
          if (base + 2u >= arrayLength(&reaction_records)) { is_active = true; break; }
          let row0 = reaction_records[base];
          let row1 = reaction_records[base + 1u];
          let row2 = reaction_records[base + 2u];
          if (row2.x != 1.0 || !finite(row1.y) || row1.y <= 0.0 || !finite(row0.w)
            || row0.x == row0.y) { continue; }
          var other = -1.0;
          if (self_material == row0.x) { other = row0.y; }
          else if (self_material == row0.y) { other = row0.x; }
          else { continue; }
          if (!(finite(other) && other >= 0.0)) { is_active = true; break; }
          if ((halo_mask & material_bit(other)) != 0u && halo_max_temperature >= row0.w) {
            is_active = true;
          }
        }
      }
    }
  }
  dormant[i] = select(1u, 0u, is_active);
  if (!is_active && i < arrayLength(&proposal_rows)) {
    proposal_rows[i] = select(REACTION_DORMANCY_SENTINEL, REACTION_INVALID_PROPOSAL, params.box.w > 0.5);
  }
  if (is_active) {
    let slot = atomicAdd(&counts[0], 1u);
    active_indices[slot] = i;
  } else {
    atomicAdd(&counts[1], 1u);
  }
}
`;function U({device:e,particleCount:t,boxM:n,originM:r=[0,0,0],maximumContactRadiusM:i,minCellEdgeM:a=0,reactionCount:o,reactionRecordStrideVec4s:s,stateStrideVec4s:c=2,thermoStrideVec4s:l=3,canonicalSsDirectoryMode:u=!1}={}){if(!(t>0)||!(i>=0)||!(o>=0))throw TypeError(`Reaction dormancy needs particles, a contact radius and a reaction count`);let d=Math.max(Number(a)||0,i,Math.max(...n)/4096);if(!(d>0))throw TypeError(`Reaction dormancy needs a positive cell edge`);let f=e=>n.map(t=>Math.max(1,Math.ceil(t/e)));for(;f(d).reduce((e,t)=>e*t,1)>1<<20;)d*=1.25;let p=f(d),m=p[0]*p[1]*p[2],h=u?Math.max(64,t):Math.max(m,Math.min(65536,t)),g=[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`read-only-storage`].map((e,t)=>E(t,e)),_=[...g,E(10,`read-only-storage`)],v=Object.fromEntries([`reset_cells`,`scatter_sources`,`classify_sources`,`finalize_dispatch`].map(t=>[t,D(e,{cacheKey:`ulg-reaction-dormancy-${t}.v2`,label:`ulg-reaction-dormancy-${t}`,code:H,entryPoint:t,bindings:g})])),y=null;function b(){return y||=Object.fromEntries([`reset_cells_ss`,`reduce_ss_cells`,`classify_sources_ss`,`finalize_dispatch`].map(t=>[t,D(e,{cacheKey:`ulg-reaction-dormancy-ss-${t}.v1`,label:`ulg-reaction-dormancy-ss-${t}`,code:le,entryPoint:t,bindings:_})])),y}let x=e.createBuffer({label:`ulg-reaction-dormancy-params`,size:96,usage:V.UNIFORM|V.COPY_DST}),S=new ArrayBuffer(96),C=new Uint32Array(S),w=new Float32Array(S),T=new Int32Array(S);C.set([t,...p],0),C.set([c,l,o,s],4),w.set([d,i,0,0],8),w.set([...n,0],12),w.set([...r,0],16),T.set([0,0,0,0],20),e.queue.writeBuffer(x,0,S);let O=e.createBuffer({label:u?`ulg-reaction-dormancy-ss-cells`:`ulg-reaction-dormancy-cells`,size:h*8,usage:V.STORAGE}),k=null;function A(){return h>=m?O:(k||=e.createBuffer({label:`ulg-reaction-dormancy-fallback-dense-cells`,size:m*8,usage:V.STORAGE}),k)}let j=e.createBuffer({label:`ulg-reaction-dormant`,size:Math.max(16,t*4),usage:V.STORAGE|V.COPY_SRC}),N=e.createBuffer({label:`ulg-reaction-dormancy-counts`,size:32,usage:V.STORAGE|V.INDIRECT|V.COPY_SRC}),ee=e.createBuffer({label:`ulg-reaction-dormancy-active-indices`,size:Math.max(16,t*4),usage:V.STORAGE|V.COPY_SRC}),P=e.createBuffer({label:`ulg-reaction-dormancy-uncertainty-placeholder`,size:16,usage:V.STORAGE}),F=0,I=0,te=0,ne=0,re=0,L=0,ie=0;return Object.freeze({cells:p,canonicalSsDirectoryMode:u,cellEdgeFloorM:d,dormantBuffer:j,countBuffer:N,activeIndicesBuffer:ee,indirectDispatchBuffer:N,indirectDispatchOffset:16,encode(n,{stateBuffer:r,thermoBuffer:i,reactionRecordBuffer:a,proposalBuffer:o,proposalByteLength:s,uncertaintyBuffer:c=null,uncertaintyWordOffset:l=0,writeInvalidProposalOnDormant:u=!1,spatialDirectoryBuffer:d=null,spatialBaseGridSpacingM:f=0,spatialMinLevel:p=0,spatialMaxLevel:g=0}){let _=+!!c,y=Math.max(0,Math.trunc(Number(l)||0)),C=+!!u,E=e?.limits?.maxStorageBuffersPerShaderStage,D=!!(d&&Number(f)>0&&(E==null||E>=10)),k=D?Number(f):0,ae=D?Math.trunc(Number(p)||0):0,oe=D?Math.trunc(Number(g)||0):0,R=+!!D;(_!==F||y!==I||C!==te||k!==ne||ae!==re||oe!==L||R!==ie)&&(F=_,I=y,te=C,ne=k,re=ae,L=oe,ie=R,w[10]=_,w[11]=y,w[15]=C,w[19]=k,T.set([ae,oe,R,0],20),e.queue.writeBuffer(x,0,S));let z=c??P;if(D){let c=b(),l=M(e,{label:`ulg-reaction-dormancy-ss-bg`,layout:c.reset_cells_ss.bindGroupLayout,entries:[...[x,r,i,a,O,j,N].map((e,t)=>({binding:t,resource:{buffer:e}})),{binding:7,resource:{buffer:o,offset:0,size:s??o.size}},{binding:8,resource:{buffer:ee}},{binding:9,resource:{buffer:z}},{binding:10,resource:{buffer:d}}]}),u=n.beginComputePass({label:`ulg-reaction-dormancy-ss`});u.setBindGroup(0,l);for(let[e,n]of[[`reset_cells_ss`,Math.ceil(Math.max(h,4)/64)],[`reduce_ss_cells`,Math.ceil(Math.max(h,1)/64)],[`classify_sources_ss`,Math.ceil(t/64)],[`finalize_dispatch`,1]])u.setPipeline(c[e].pipeline),u.dispatchWorkgroups(n);u.end();return}let B=M(e,{label:`ulg-reaction-dormancy-bg`,layout:v.reset_cells.bindGroupLayout,entries:[...[x,r,i,a,A(),j,N].map((e,t)=>({binding:t,resource:{buffer:e}})),{binding:7,resource:{buffer:o,offset:0,size:s??o.size}},{binding:8,resource:{buffer:ee}},{binding:9,resource:{buffer:z}}]}),se=n.beginComputePass({label:`ulg-reaction-dormancy`});se.setBindGroup(0,B);for(let[e,n]of[[`reset_cells`,Math.ceil(Math.max(m,4)/64)],[`scatter_sources`,Math.ceil(t/64)],[`classify_sources`,Math.ceil(t/64)],[`finalize_dispatch`,1]])se.setPipeline(v[e].pipeline),se.dispatchWorkgroups(n);se.end()},destroy(){k?.destroy();for(let e of[x,O,j,N,ee,P])e.destroy()}})}const ue=`peercompute.ulg.schroeder-spatial-reaction-activation-observation.v3`,W=`ERR_ULG_REACTION_MOTION_ENVELOPE_WATCH_FATAL`,de=4294967295,fe=`canonical-reaction-motion-envelope-cfl-separation-contact-thermal-phase-latch-v3`,G=`reactant-pair-material-phase-temperature-with-cfl-separation-contact-and-thermal-phase-latch`,pe=16777215,me=new Float32Array(1),he=new Uint32Array(me.buffer),ge=(he[0]=2139095039,me[0]),_e=`dt>=0;max(g2p,separation,canonicalContactTrust)+K*positionStoreRounding(maxAbsPosition,contactRadius,physicalReach)`,ve=`active-terminal-position-inside-sealed-physical-box`,ye=`terminal-upper-only-with-no-rest-volume-writer-else-trigger-positive`;function be(e){return Number.isFinite(e)&&Math.abs(e)<ge}function K(e,t,n=`reactionTable`){if(!(e instanceof Float32Array))throw TypeError(`${n} records must be a Float32Array`);if(!Number.isSafeInteger(t)||t<1||t>16777215)throw RangeError(`${n}.reactionCount must be an exact positive f32 integer`);let r=t*12;if(e.length<r)throw RangeError(`${n} does not contain every reaction header`);for(let r=0;r<t;r+=1){let t=r*12;for(let i=0;i<12;i+=1)if(!be(e[t+i]))throw TypeError(`${n} reaction ${r} contains a non-finite motion-watch operand`);let i=e[t+8];if(![1,254,255].includes(i))throw TypeError(`${n} reaction ${r} has an unrecognized row status`);if(i!==1)continue;let a=e[t],o=e[t+1],s=e[t+2],c=e[t+3],l=e[t+5],u=e[t+6],d=e[t+7],f=e=>Number.isInteger(e)&&e>=0&&e<=16777215,p=e=>Number.isInteger(e)&&e>=0&&e<=2147483647,m=Math.fround(l*l);if(!f(a)||!f(o)||a===o||!f(s)||c<0||l<0||!be(m)||!p(u)||!p(d))throw TypeError(`${n} reaction ${r} violates the active motion-watch rule contract`)}return!0}function xe(e,t){if(typeof e!=`number`||!Number.isFinite(e)||e<=0)throw RangeError(`${t} must be a positive finite number`);me[0]=e;let n=me[0];if(!Number.isFinite(n)||n<=0||Math.abs(n)>=ge)throw RangeError(`${t} must remain positive in the admitted finite f32 domain`);return Object.freeze({value:n,bits:he[0]>>>0})}function Se(e,t){if(typeof e!=`number`||!Number.isFinite(e)||e<0)throw RangeError(`${t} must be a nonnegative finite number`);me[0]=e;let n=me[0];if(!Number.isFinite(n)||n<0||Math.abs(n)>=ge)throw RangeError(`${t} must remain nonnegative in the admitted finite f32 domain`);return Object.freeze({value:n,bits:he[0]>>>0})}function Ce(e){if(typeof e!=`number`||!Number.isSafeInteger(e)||e<1||e>128)throw RangeError(`maxFutureSubsteps must be an integer in [1, 128]`);return e}function we(e){if(!Array.isArray(e)&&!ArrayBuffer.isView(e))throw TypeError(`boxDimsM must contain exactly three dimensions`);if(e.length!==3)throw RangeError(`boxDimsM must contain exactly three dimensions`);let t=Array.from(e,(e,t)=>xe(e,`boxDimsM[${t}]`));return Object.freeze({values:Object.freeze(t.map(({value:e})=>e)),bits:Object.freeze(t.map(({bits:e})=>e))})}function Te(e){if(!e||typeof e!=`object`||Array.isArray(e))return!1;try{let t=Object.getPrototypeOf(e);return t===Object.prototype||t===null}catch{return!1}}function Ee({maxFutureSubsteps:e,dtS:t,gridSpacingM:n,cflFactor:r,boxDimsM:i,separationDisplacementEnabled:a=!0,contactCorrectionEnabled:o=!1,thermalPhaseEvolutionEnabled:s=!1}={}){let c=Ce(e),l=Se(t,`dtS`),u=xe(n,`gridSpacingM`),d=xe(r,`cflFactor`),f=we(i),p=xe(z,`contactPositionToleranceAbsoluteM`);if(typeof a!=`boolean`)throw TypeError(`separationDisplacementEnabled must be a boolean`);if(typeof o!=`boolean`)throw TypeError(`contactCorrectionEnabled must be a boolean`);if(typeof s!=`boolean`)throw TypeError(`thermalPhaseEvolutionEnabled must be a boolean`);return Object.freeze({schema:`peercompute.ulg.sph-reaction-motion-envelope.v2`,status:`reaction-motion-envelope-sealed`,predicateRevision:fe,numericSafetyRevision:`f32-cuberoot-wall-shell-contact-trust-position-store-and-thermal-phase-latch-v5`,maxFutureSubsteps:c,dtS:l.value,dtF32Bits:l.bits,gridSpacingM:u.value,gridSpacingF32Bits:u.bits,cflFactor:d.value,cflFactorF32Bits:d.bits,boxDimsM:f.values,boxDimsF32Bits:f.bits,separationDisplacementEnabled:a,contactCorrectionEnabled:o,thermalPhaseLatchRevision:`target-horizon-thermal-phase-rest-volume-trigger-positive-v1`,thermalPhaseEvolutionEnabled:s,thermalPhaseEvolutionPolicy:`terminal-exact-when-static-trigger-positive-before-evolution`,thermalPhaseLatchCountPolicy:`all-fixed-phase-carrier-slots`,contactMotionBoundRevision:se,contactPositionTrustDiameters:1,contactPositionToleranceAbsoluteM:p.value,contactPositionToleranceAbsoluteF32Bits:p.bits,contactPositionToleranceEpsilonMultiplier:64,wallShellEuclideanUpperF32Bits:B,terminalPositionDomain:ve,futureRestDiameterPolicy:ye,futureRestDiameterBoundStatus:s?`future-upper-unclaimed-trigger-positive`:`terminal-upper-under-declared-no-writer-premise`,relativeReachFormula:_e,conservativeSuperset:!0})}function De(e,t){if(!Te(e)||t&&!Object.isFrozen(e)||e.schema!==`peercompute.ulg.sph-reaction-motion-envelope.v2`||e.status!==`reaction-motion-envelope-sealed`||e.predicateRevision!==`canonical-reaction-motion-envelope-cfl-separation-contact-thermal-phase-latch-v3`||e.numericSafetyRevision!==`f32-cuberoot-wall-shell-contact-trust-position-store-and-thermal-phase-latch-v5`||e.relativeReachFormula!==_e||e.terminalPositionDomain!==ve||e.futureRestDiameterPolicy!==ye||e.thermalPhaseEvolutionPolicy!==`terminal-exact-when-static-trigger-positive-before-evolution`||e.thermalPhaseLatchRevision!==`target-horizon-thermal-phase-rest-volume-trigger-positive-v1`||e.thermalPhaseLatchCountPolicy!==`all-fixed-phase-carrier-slots`||e.futureRestDiameterBoundStatus!==(e.thermalPhaseEvolutionEnabled?`future-upper-unclaimed-trigger-positive`:`terminal-upper-under-declared-no-writer-premise`)||e.contactMotionBoundRevision!==`canonical-contact-epoch-trust-wall-shell-v2`||e.contactPositionTrustDiameters!==1||e.contactPositionToleranceEpsilonMultiplier!==64||e.wallShellEuclideanUpperF32Bits!==1071494104||e.conservativeSuperset!==!0||typeof e.separationDisplacementEnabled!=`boolean`||typeof e.contactCorrectionEnabled!=`boolean`||typeof e.thermalPhaseEvolutionEnabled!=`boolean`||!Array.isArray(e.boxDimsM)||e.boxDimsM.length!==3||!Array.isArray(e.boxDimsF32Bits)||e.boxDimsF32Bits.length!==3||t&&(!Object.isFrozen(e.boxDimsM)||!Object.isFrozen(e.boxDimsF32Bits)))return!1;try{let t=Ee(e),n=Object.keys(e).sort(),r=Object.keys(t).sort();return n.length===r.length&&n.every((e,t)=>e===r[t])&&t.maxFutureSubsteps===e.maxFutureSubsteps&&t.dtS===e.dtS&&t.dtF32Bits===e.dtF32Bits&&t.gridSpacingM===e.gridSpacingM&&t.gridSpacingF32Bits===e.gridSpacingF32Bits&&t.cflFactor===e.cflFactor&&t.cflFactorF32Bits===e.cflFactorF32Bits&&t.boxDimsM.every((t,n)=>t===e.boxDimsM?.[n])&&t.boxDimsF32Bits.every((t,n)=>t===e.boxDimsF32Bits?.[n])&&t.separationDisplacementEnabled===e.separationDisplacementEnabled&&t.contactCorrectionEnabled===e.contactCorrectionEnabled&&t.thermalPhaseEvolutionEnabled===e.thermalPhaseEvolutionEnabled&&t.contactPositionToleranceAbsoluteM===e.contactPositionToleranceAbsoluteM&&t.contactPositionToleranceAbsoluteF32Bits===e.contactPositionToleranceAbsoluteF32Bits}catch{return!1}}function q(e){return De(e,!0)}function Oe(e){return De(e,!1)}function ke(e,t,n=`boxDimsM`){if(!q(e))throw TypeError(`box comparison requires an exact sealed envelope`);let r=we(t);if(!r.bits.every((t,n)=>t===e.boxDimsF32Bits[n]))throw RangeError(`${n} does not bit-match the sealed reaction motion envelope`);return r.values}const Ae=`
const REACTION_MOTION_F32_MAX_BITS: u32 = 0x7f7fffffu;
const REACTION_MOTION_UPWARD_ULPS: u32 = 64u;
const REACTION_MOTION_ROUNDING_PER_SUBSTEP: f32 = 0.000003814697265625;
const REACTION_MOTION_F32_EPSILON: f32 = 1.1920928955078125e-7;
const REACTION_MOTION_CONTACT_TRUST_DIAMETERS: f32 =
  1.0;
const REACTION_MOTION_CONTACT_TOLERANCE_ABSOLUTE_M: f32 =
  ${z};
const REACTION_MOTION_CONTACT_TOLERANCE_EPSILON_MULTIPLIER: f32 =
  64.0;
const REACTION_MOTION_SQRT_THREE_UPPER: f32 = bitcast<f32>(
  ${B}u
);

fn reaction_motion_finite(value: f32) -> bool {
  // Reserve the largest finite f32 bit pattern as an in-band arithmetic
  // failure marker. WGSL validation rejects a constant-expression infinity,
  // while this value is portable and every watch treats it as non-finite.
  return (bitcast<u32>(value) & 0x7fffffffu)
    < REACTION_MOTION_F32_MAX_BITS;
}

fn reaction_motion_vec4_finite(value: vec4<f32>) -> bool {
  return all(vec4<bool>(
    reaction_motion_finite(value.x),
    reaction_motion_finite(value.y),
    reaction_motion_finite(value.z),
    reaction_motion_finite(value.w)
  ));
}

fn reaction_motion_upward(value: f32) -> f32 {
  if (!(value > 0.0) || !reaction_motion_finite(value)) {
    return value;
  }
  let bits = bitcast<u32>(value);
  if (bits > REACTION_MOTION_F32_MAX_BITS - REACTION_MOTION_UPWARD_ULPS) {
    return bitcast<f32>(REACTION_MOTION_F32_MAX_BITS);
  }
  return bitcast<f32>(bits + REACTION_MOTION_UPWARD_ULPS);
}

fn reaction_motion_ceil_div_3(value: i32) -> i32 {
  if (value >= 0) {
    return (value + 2) / 3;
  }
  return -((-value) / 3);
}

fn reaction_motion_rest_diameter_upper(rest_volume_m3: f32) -> f32 {
  if (!(rest_volume_m3 > 0.0) || !reaction_motion_finite(rest_volume_m3)) {
    return 0.0;
  }
  // The mechanics separation kernel evaluates cbrt(max(V, 1e-18)). For a
  // positive normal f32 with unbiased exponent e, V < 2^(e+1), hence
  // cbrt(V) < 2^ceil((e+1)/3). Constructing that power directly avoids an
  // implementation-dependent pow underestimate in the safety envelope.
  // max(V, 1e-18) is normal, so no subnormal exponent branch is required.
  let bounded_volume = max(rest_volume_m3, 1.0e-18);
  let volume_bits = bitcast<u32>(bounded_volume);
  let unbiased_exponent = i32((volume_bits >> 23u) & 0xffu) - 127;
  let upper_exponent = reaction_motion_ceil_div_3(unbiased_exponent + 1);
  let upper_exponent_bits = u32(upper_exponent + 127) << 23u;
  return reaction_motion_upward(bitcast<f32>(upper_exponent_bits));
}

fn reaction_motion_box_dims_admitted(box_dims_m: vec3<f32>) -> bool {
  return all(vec3<bool>(
    reaction_motion_finite(box_dims_m.x) && box_dims_m.x > 0.0,
    reaction_motion_finite(box_dims_m.y) && box_dims_m.y > 0.0,
    reaction_motion_finite(box_dims_m.z) && box_dims_m.z > 0.0
  ));
}

fn reaction_motion_position_inside_box(
  position_m: vec3<f32>,
  box_dims_m: vec3<f32>
) -> bool {
  return reaction_motion_box_dims_admitted(box_dims_m)
    && all(position_m >= vec3<f32>(0.0))
    && all(position_m <= box_dims_m);
}

fn reaction_motion_wall_shell_transition_upper(
  grid_spacing_m: f32,
  box_dims_m: vec3<f32>
) -> f32 {
  let minimum_box_dimension_m = min(
    box_dims_m.x,
    min(box_dims_m.y, box_dims_m.z)
  );
  let grid_clearance_upper_m = reaction_motion_upward(
    0.5 * reaction_motion_upward(grid_spacing_m)
  );
  let box_clearance_upper_m = reaction_motion_upward(
    0.49 * reaction_motion_upward(minimum_box_dimension_m)
  );
  let axis_shell_upper_m = min(
    grid_clearance_upper_m,
    box_clearance_upper_m
  );
  return reaction_motion_upward(
    REACTION_MOTION_SQRT_THREE_UPPER * axis_shell_upper_m
  );
}

fn reaction_motion_position_store_rounding_upper(
  max_abs_position_m: f32,
  maximum_contact_radius_m: f32,
  physical_relative_reach_m: f32,
  max_future_substeps: u32
) -> f32 {
  let position_scale_m = reaction_motion_upward(
    reaction_motion_upward(max_abs_position_m)
      + reaction_motion_upward(maximum_contact_radius_m)
      + reaction_motion_upward(physical_relative_reach_m)
  );
  if (!(position_scale_m > 0.0) || !reaction_motion_finite(position_scale_m)) {
    return bitcast<f32>(REACTION_MOTION_F32_MAX_BITS);
  }
  let scale_bits = bitcast<u32>(position_scale_m);
  let exponent_bits = (scale_bits >> 23u) & 0xffu;
  // One exact power-of-two quantum at eight f32 ULPs of the enclosing
  // coordinate binade covers both 3-D endpoints, their store additions, and
  // the later distance arithmetic. Clamp tiny coordinates to the minimum
  // normal quantum; this is deliberately loose and remains finite.
  var rounding_quantum_m = bitcast<f32>(0x00800000u);
  if (exponent_bits > 20u) {
    rounding_quantum_m = bitcast<f32>((exponent_bits - 20u) << 23u);
  }
  return reaction_motion_upward(
    reaction_motion_upward(f32(max_future_substeps))
      * rounding_quantum_m
  );
}

fn reaction_motion_relative_reach_upper(
  max_future_substeps: u32,
  cfl_factor: f32,
  grid_spacing_m: f32,
  max_rest_diameter_m: f32,
  separation_enabled: bool,
  contact_correction_enabled: bool,
  box_dims_m: vec3<f32>,
  max_abs_position_m: f32,
  maximum_contact_radius_m: f32
) -> f32 {
  let advective_one_particle = reaction_motion_upward(
    reaction_motion_upward(cfl_factor) * reaction_motion_upward(grid_spacing_m)
  );
  let wall_shell_transition_m = reaction_motion_wall_shell_transition_upper(
    grid_spacing_m,
    box_dims_m
  );
  let g2p_one_particle = reaction_motion_upward(
    advective_one_particle + wall_shell_transition_m
  );
  let separation_one_particle = reaction_motion_upward(
    reaction_motion_upward(
      g2p_one_particle
        + reaction_motion_upward(0.5 * max_rest_diameter_m)
    ) + wall_shell_transition_m
  );
  let contact_trust_without_tolerance = reaction_motion_upward(
    reaction_motion_upward(
      REACTION_MOTION_CONTACT_TRUST_DIAMETERS * max_rest_diameter_m
    ) + reaction_motion_upward(
      2.0 * advective_one_particle
    ) + reaction_motion_upward(
      3.0 * wall_shell_transition_m
    )
  );
  let contact_tolerance_m = reaction_motion_upward(max(
    REACTION_MOTION_CONTACT_TOLERANCE_ABSOLUTE_M,
    reaction_motion_upward(
      REACTION_MOTION_CONTACT_TOLERANCE_EPSILON_MULTIPLIER
        * REACTION_MOTION_F32_EPSILON
        * max(contact_trust_without_tolerance, 1.0)
    )
  ));
  let contact_one_particle = reaction_motion_upward(
    contact_trust_without_tolerance + contact_tolerance_m
  );
  let one_particle_per_substep = max(
    g2p_one_particle,
    max(
      select(g2p_one_particle, separation_one_particle, separation_enabled),
      select(
        g2p_one_particle,
        contact_one_particle,
        contact_correction_enabled
      )
    )
  );
  let raw_relative = reaction_motion_upward(
    reaction_motion_upward(2.0 * f32(max_future_substeps))
      * one_particle_per_substep
  );
  let accumulated_rounding = reaction_motion_upward(
    1.0 + f32(max_future_substeps)
      * REACTION_MOTION_ROUNDING_PER_SUBSTEP
  );
  let physical_relative_reach = reaction_motion_upward(
    raw_relative * accumulated_rounding
  );
  let position_store_rounding = reaction_motion_position_store_rounding_upper(
    max_abs_position_m,
    maximum_contact_radius_m,
    physical_relative_reach,
    max_future_substeps
  );
  return reaction_motion_upward(
    physical_relative_reach + position_store_rounding
  );
}
`,je=`peercompute.ulg.schroeder-spatial-reaction-discovery-proposal.v1`,Me=ue,Ne=fe,Pe=`reaction-discovery`,Fe=Object.freeze([`partnerParticleIndex:f32`,`reactionIndex:f32`,`reactantRole:f32`,`distanceSquaredM2:f32`]),Ie=Object.freeze(`sourceDispatchCount:u32.directoryAdmissionCount:u32.directoryRejectionCount:u32.candidateVisitCount:u32.compatiblePairCount:u32.malformedTraversalCount:u32.proposalCount:u32.sealedRowCount:u32.sourceIdentityRejectionCount:u32.supportProfileId:u32.generationId:u32.supportEpoch:u32.particleCount:u32.reactionCount:u32.privateLookupBuildCount:u32.overflowCount:u32.ruleIndexPairLookupCount:u32.ruleIndexPairMissCount:u32.ruleIndexRuleVisitCount:u32.fullRuleScanRuleVisitCount:u32.maximumDisplacementBits:u32.displacementCertificateStatusBits:u32.authorityActiveCount:u32.currentActiveCount:u32.exactCellTreeNodeVisitCount:u32.exactCellTreeLeafVisitCount:u32.exactCellTreeMemberVisitCount:u32`.split(`.`)),Le=pe,Re=1065353216,ze=Uint32Array.BYTES_PER_ELEMENT,Be=4*Uint32Array.BYTES_PER_ELEMENT,Ve=`peercompute.ulg.schroeder-spatial-reaction-rule-index.v1`,He=new WeakMap,Ue=new WeakMap,We=new WeakMap,Ge=new WeakMap,J={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},Ke={READ:globalThis.GPUMapMode?.READ??1};function qe(e){if(!e?.lost?.then)return null;let t=Ge.get(e);if(t)return t;t={observed:!1,promise:null},Ge.set(e,t);let n=()=>(t.observed=!0,`device-terminal`);return t.promise=Promise.resolve(e.lost).then(n,n),t}function Je(e,t){let n=e instanceof Error?e:Error(String(e));try{return Object.defineProperty(n,"reactionActivationObservationMapAsyncCount",{value:t,enumerable:!1,configurable:!1,writable:!1}),n}catch{let e=Error(n.message,{cause:n});return e.name=n.name,Object.defineProperty(e,"reactionActivationObservationMapAsyncCount",{value:t}),e}}function Ye(e,t=Error){let n=e instanceof Error?e:new t(String(e));try{return Object.defineProperties(n,{code:{value:W},reactionActivationObservationFatal:{value:!0}}),n}catch{let e=new t(n.message,{cause:n});return e.code=W,e.reactionActivationObservationFatal=!0,e}}function Xe(e,t,n=4294967295){if(typeof e!=`number`||!Number.isSafeInteger(e)||e<1||e>n)throw RangeError(`${t} must be an integer in [1, ${n}]`);return e}function Ze(e,t){let n=e?.limits?.[t];if(typeof n!=`number`||!Number.isSafeInteger(n)||n<1)throw RangeError(`reaction discovery requires exact device.limits.${t}`);return n}function Qe(e){let t=Object.freeze({maxBufferSize:Ze(e,`maxBufferSize`),maxStorageBufferBindingSize:Ze(e,`maxStorageBufferBindingSize`),maxUniformBufferBindingSize:Ze(e,`maxUniformBufferBindingSize`),maxStorageBuffersPerShaderStage:Ze(e,`maxStorageBuffersPerShaderStage`),maxComputeWorkgroupsPerDimension:Ze(e,`maxComputeWorkgroupsPerDimension`)});if(t.maxStorageBuffersPerShaderStage<8)throw RangeError(`reaction discovery requires eight storage buffers per shader stage`);return t}function $e(e,t,n=2**53-1){let r=1;for(let i of e){if(!Number.isSafeInteger(i)||i<1)throw RangeError(`${t} factors must be positive safe integers`);if(r>Math.floor(n/i))throw RangeError(`${t} exceeds its exact integer domain`);r*=i}return r}function et(e,t){if(typeof e!=`number`||!Number.isFinite(e)||e<=0)throw RangeError(`${t} must be a positive finite number`);return e}function tt(e,t,n){return e?.active===!0&&typeof e.beginEncoderSpan==`function`&&typeof e.endEncoderSpan==`function`?e.beginEncoderSpan(t,n):null}function nt(e,t,n){n&&e.endEncoderSpan(t,n)}function rt(e,t,n){if(!t||b(t)!==e||!x(t,e))throw TypeError(`${n} must be a live buffer on the canonical generation device`);return t}function it(e,t,n){if(!Number.isSafeInteger(t)||t<4)throw RangeError(`${n} requires an exact positive byte length`);if(typeof e?.size!=`number`||!Number.isSafeInteger(e.size)||e.size<t)throw RangeError(`${n} has ${String(e?.size)} bytes; ${t} required`);return e}function at(e,t,n,r){return st(r,t,n),it(e,t,n),ot(r,e.size,n),e}function Y(e,t){return{buffer:e,offset:0,size:t}}function ot(e,t,n){if(!Number.isSafeInteger(t)||t<4)throw RangeError(`${n} byte length is not safely addressable`);if(t>e.maxBufferSize)throw RangeError(`${n} requires ${t} bytes; maxBufferSize is ${e.maxBufferSize}`);return t}function st(e,t,n){if(ot(e,t,n),t>e.maxStorageBufferBindingSize)throw RangeError(`${n} requires ${t} bytes; maxStorageBufferBindingSize is ${e.maxStorageBufferBindingSize}`);return t}function ct(e,t,n){if(ot(e,t,n),t>e.maxUniformBufferBindingSize)throw RangeError(`${n} requires ${t} bytes; maxUniformBufferBindingSize is ${e.maxUniformBufferBindingSize}`);return t}function lt(e,t,n,r,i){ot(t,r,n);let a=y(e.createBuffer({label:n,size:r,usage:i}),e);if(a?.size!==r){try{a?.destroy?.()}catch{}throw RangeError(`${n} was not created at its exact requested size`)}return a}function ut(e,t,n){ot({maxBufferSize:t},e,n);let r=4;for(;r<e;){if(r>Math.floor(t/2))throw RangeError(`${n} cannot grow to an exact power-of-two capacity`);r*=2}return r}function dt(e){let t=He.get(e);return t||(t=new Map,He.set(e,t)),t}function ft(e,t,n,{particleCount:r,reactionCount:i,maximumContactRadiusM:a}){let o=Array.from(n?.boxM??[],Number),s=Array.from(n?.originM??[0,0,0],Number);if(o.length!==3||o.some(e=>!Number.isFinite(e)||e<=0)||s.length!==3||s.some(e=>!Number.isFinite(e)))throw TypeError(`reactionDormancy needs a positive boxM [x, y, z] and a finite originM`);let c=Math.max(0,Number(n.minCellEdgeM)||0),l=[r,i,a,...o,...s,c].join(`|`);t.reactionDormancyStages??=new Map;let u=t.reactionDormancyStages.get(l);return u||(u=U({device:e,particleCount:r,boxM:o,originM:s,maximumContactRadiusM:Math.max(0,a),minCellEdgeM:c,reactionCount:i,reactionRecordStrideVec4s:3,stateStrideVec4s:2,thermoStrideVec4s:3,canonicalSsDirectoryMode:!0}),t.reactionDormancyStages.set(l,u)),u}function pt(e){if(!e||typeof e!=`object`)throw TypeError(`reaction discovery runtime allocation ownership requires the exact device`);let t=new Set,n=He.get(e);if(n instanceof Map){for(let e of n.values())if(!(!e||e.destroyed)){for(let n of[e.proposalBuffer,e.evidenceBuffer,e.evidenceReadbackBuffer,e.activationObservationWordBuffer,e.activationObservationReadbackBuffer,e.expectationBuffer,e.paramsBuffer,e.reactionRecordBuffer])n&&typeof n==`object`&&typeof n.destroy==`function`&&t.add(n);for(let n of e.reactionDormancyStages?.values?.()??[])for(let e of[n?.dormantBuffer,n?.countBuffer,n?.activeIndicesBuffer,n?.indirectDispatchBuffer])e&&typeof e==`object`&&typeof e.destroy==`function`&&t.add(e)}}return Object.freeze({schema:`peercompute.ulg.schroeder-spatial-reaction-discovery-runtime-allocation-ownership.v0`,status:`spatial-reaction-discovery-runtime-allocation-ownership-complete`,allocationCount:t.size,buffers:Object.freeze([...t])})}function mt({device:e,limits:t,generation:n,directoryAbiVersion:r,expectationBufferByteLength:i,proposalBytes:a,localReactionRecordBytes:o,observeGpuEvidence:s=!1,captureActivationObservation:c=!1}){let l=n?.execution?.arenaIndex;if(!Number.isInteger(l)||l<0)throw TypeError(`reaction discovery requires a canonical generation arena index`);if(r!==1&&r!==2)throw RangeError(`unsupported reaction discovery arena ABI version: ${r}`);if(!Number.isInteger(i)||i<4)throw RangeError(`reaction discovery expectation buffer byte length must be positive`);st(t,a,`reaction discovery proposal buffer`),st(t,27*Uint32Array.BYTES_PER_ELEMENT,`reaction discovery evidence buffer`),ct(t,i,`reaction discovery expectation buffer`),ct(t,112,`reaction discovery params buffer`),s===!0&&ot(t,27*Uint32Array.BYTES_PER_ELEMENT,`reaction discovery evidence readback buffer`),c===!0&&(st(t,Be,`reaction discovery activation control buffer`),ot(t,ze,`reaction discovery activation readback buffer`)),o>0&&st(t,o,`reaction discovery reaction record buffer`);let u=dt(e),d=`${r}:${l}`,f=u.get(d)||null;if(f?.inUse===!0)if(f.generation?.execution?.released===!0){if(f.sourceReadLease===f.lease)throw Error(`reaction discovery arena ${l} remains pinned by a retained consumer read`);if(f.activationObservationLease===f.lease)throw Error(`reaction discovery arena ${l} remains pinned by a pending activation observation`);f.inUse=!1,f.generation=null,f.generationId=null,f.lease=null}else throw Error(`reaction discovery arena ${l} is already leased by generation ${f.generationId}`);if(f?.inUse===!1&&f.generation&&f.generation.execution?.released!==!0)throw Error(`reaction discovery arena ${l} remains quarantined by live generation ${f.generationId}`);let p=0;if((!f||f.destroyed===!0)&&(f={arenaKey:d,arenaIndex:l,directoryAbiVersion:r,expectationBufferByteLength:i,proposalBuffer:null,proposalCapacityBytes:0,evidenceBuffer:null,evidenceReadbackBuffer:null,activationObservationWordBuffer:null,activationObservationReadbackBuffer:null,expectationBuffer:null,paramsBuffer:null,reactionRecordBuffer:null,reactionRecordCapacityBytes:0,generation:null,generationId:null,inUse:!1,lease:null,sourceReadLease:null,activationObservationLease:null,destroyed:!1,totalBufferCreationCount:0,acquisitionCount:0},u.set(d,f)),f.directoryAbiVersion!==r||f.expectationBufferByteLength!==i)throw Error(`reaction discovery arena ${l} ABI identity mismatch`);f.proposalCapacityBytes<a&&(f.proposalBuffer?.destroy?.(),f.proposalCapacityBytes=ut(a,Math.min(t.maxBufferSize,t.maxStorageBufferBindingSize),`reaction discovery cached proposal buffer`),st(t,f.proposalCapacityBytes,`reaction discovery cached proposal buffer`),f.proposalBuffer=lt(e,t,`ulg-schroeder-spatial-reaction-discovery-proposals-arena-${l}`,f.proposalCapacityBytes,J.STORAGE|J.COPY_SRC),p+=1),f.evidenceBuffer||(f.evidenceBuffer=lt(e,t,`ulg-schroeder-spatial-reaction-discovery-evidence-arena-${l}`,27*Uint32Array.BYTES_PER_ELEMENT,J.STORAGE|J.COPY_SRC|J.COPY_DST),p+=1),s===!0&&!f.evidenceReadbackBuffer&&(f.evidenceReadbackBuffer=lt(e,t,`ulg-schroeder-spatial-reaction-discovery-evidence-readback-arena-${l}`,27*Uint32Array.BYTES_PER_ELEMENT,J.MAP_READ|J.COPY_DST),p+=1),c===!0&&!f.activationObservationWordBuffer&&(f.activationObservationWordBuffer=lt(e,t,`ulg-schroeder-spatial-reaction-activation-word-arena-${l}`,Be,J.STORAGE|J.COPY_SRC|J.COPY_DST),p+=1),c===!0&&!f.activationObservationReadbackBuffer&&(f.activationObservationReadbackBuffer=lt(e,t,`ulg-schroeder-spatial-reaction-activation-readback-arena-${l}`,ze,J.MAP_READ|J.COPY_DST),p+=1),f.expectationBuffer||(f.expectationBuffer=lt(e,t,`ulg-schroeder-spatial-reaction-discovery-expectation-v${r}-arena-${l}`,i,J.UNIFORM|J.COPY_DST),p+=1),f.paramsBuffer||(f.paramsBuffer=lt(e,t,`ulg-schroeder-spatial-reaction-discovery-params-arena-${l}`,112,J.UNIFORM|J.COPY_DST),p+=1),o>0&&f.reactionRecordCapacityBytes<o&&(f.reactionRecordBuffer?.destroy?.(),f.reactionRecordCapacityBytes=ut(o,Math.min(t.maxBufferSize,t.maxStorageBufferBindingSize),`reaction discovery cached reaction record buffer`),st(t,f.reactionRecordCapacityBytes,`reaction discovery cached reaction record buffer`),f.reactionRecordBuffer=lt(e,t,`ulg-schroeder-spatial-reaction-discovery-records-arena-${l}`,f.reactionRecordCapacityBytes,J.STORAGE|J.COPY_DST),p+=1);let m=Object.freeze({arenaIndex:l,generationId:n.execution.generationId,acquisitionOrdinal:f.acquisitionCount+1});return f.acquisitionCount+=1,f.totalBufferCreationCount+=p,f.inUse=!0,f.generation=n,f.generationId=n.execution.generationId,f.lease=m,f.sourceReadLease=null,f.activationObservationLease=c===!0?m:null,{entry:f,lease:m,bufferCreationCount:p}}function ht(e,t){return!e||e.lease!==t||e.inUse!==!0||e.sourceReadLease===t?!1:(e.inUse=!1,e.lease=null,e.activationObservationLease=null,!0)}function gt(e){return e.releaseRequested!==!0||e.sourceReadCount>0||e.activationObservationInFlight===!0?!1:ht(e.arenaEntry,e.arenaLease)}function _t(e,t={}){return vt(e,t)}function vt(e,{device:t,generation:n,particleCount:r=n?.source?.sourceCount,reactionCount:i=e?.reactionCount,reactionTable:a=null,sourceStateBuffer:o=null,sourceThermoBuffer:s=null,sourceMechanicsBuffer:c=void 0}={},l=null){let u=(e,t)=>Object.freeze({schema:je,status:e,reason:t,ready:!1,admitted:!1}),d=Ue.get(e),f=d!=null&&l===d,p=null;try{p=a?g(yt(a).combined,`reaction-table-combined-records-v2`):null}catch{return u(`schroeder-spatial-reaction-discovery-proposal-rejected-authenticity`,`reaction discovery proposal was not issued for this exact generation and buffer family`)}if(!d||d.proposal!==e||d.generation!==n||d.directoryAbiVersion!==n?.execution?.abiVersion||d.directoryAbiVersion!==e?.directoryAbiVersion||d.directoryBuffer!==n?.execution?.directoryBuffer||d.exactNearCellTree!==n?.exactNearCellTree||d.exactNearCellTree!==e?.exactNearCellTree||d.exactNearCellTreeBuffer!==e?.exactNearCellTreeBuffer||d.positionAuthorityStateBuffer!==(n?.source?.sourceStateBuffer??n?.source?.exactNearQueryProfile?.sourceStateBuffer)||d.sourceCurrentStateBuffer!==e?.sourceCurrentStateBuffer||d.sourceThermoBuffer!==e?.sourceThermoBuffer||d.sourceMechanicsBuffer!==e?.sourceMechanicsBuffer||!a||d.reactionTable!==a||d.reactionTableFingerprint!==p||d.reactionRecordBuffer!==e?.reactionRecordBuffer||d.reactionDiscoveryPayloadFingerprint!==e?.reactionDiscoveryPayloadFingerprint||d.reactionRuleIndex!==e?.reactionRuleIndex||d.displacementCertificateBuffer!==e?.displacementCertificateBuffer||!o||!s||d.sourceCurrentStateBuffer!==o||d.sourceThermoBuffer!==s||c!==void 0&&d.sourceMechanicsBuffer!==c||d.expectationBuffer!==e?.expectationBuffer||d.receipt!==e?.receipt)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-authenticity`,`reaction discovery proposal was not issued for this exact generation and buffer family`);if(e?.schema!==`peercompute.ulg.schroeder-spatial-reaction-discovery-proposal.v1`||e.ready!==!0||!f&&e.released===!0)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-contract`,`reaction discovery proposal is not a live submitted v1 artifact`);if(e.consumerId!==`reaction-discovery`||e.supportProfileId!==65538||e.proposalRowStrideFloats!==4||e.traversalCount!==1||e.privateLookupBuildCount!==0||e.fixedCandidateBuildCount!==0||e.exhaustiveTraversalCount!==0||e.candidateBudget!==null||e.fullReadbackPerformed!==!1||e.directoryAbiVersion!==1&&e.directoryAbiVersion!==2||e.directoryAbiVersion!==n?.execution?.abiVersion)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-invariants`,`reaction discovery proposal violates the exact-near residency contract`);if(e.generation!==n||e.generationId!==n?.execution?.generationId||!f&&n?.execution?.released===!0||!f&&n?.releaseScheduled===!0)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-generation`,`reaction discovery proposal is not bound to the live consumer generation`);if(e.particleCount!==r||e.reactionCount!==i)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-count`,`reaction discovery proposal count does not match the chemistry consumer`);if(!R(e.receipt))return u(`schroeder-spatial-reaction-discovery-proposal-rejected-receipt`,`reaction discovery proposal lacks an authentic finalized consumer receipt`);if(e.receipt.consumerId!==e.consumerId||e.receipt.supportProfileId!==e.supportProfileId||e.receipt.generationId!==e.generationId)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-receipt-identity`,`reaction discovery receipt identity does not match the artifact`);if(!e.proposalBuffer||!e.evidenceBuffer||!e.reactionRecordBuffer||!e.directoryBuffer||!e.exactNearCellTree||!e.exactNearCellTreeBuffer||!e.expectationBuffer||!e.positionAuthorityStateBuffer||!e.sourceCurrentStateBuffer||!e.sourceThermoBuffer||!e.displacementCertificateBuffer||e.displacementCertificateBuffer!==e.evidenceBuffer||!x(e.proposalBuffer,t)||!x(e.evidenceBuffer,t)||!x(e.reactionRecordBuffer,t)||!x(e.directoryBuffer,t)||e.exactNearCellTree!==n?.exactNearCellTree||!f&&e.exactNearCellTree?.released===!0||e.exactNearCellTreeBuffer!==e.exactNearCellTree?.treeBuffer||!x(e.exactNearCellTreeBuffer,t)||!x(e.expectationBuffer,t)||!x(e.positionAuthorityStateBuffer,t)||!x(e.sourceCurrentStateBuffer,t)||!x(e.sourceThermoBuffer,t)||!x(e.displacementCertificateBuffer,t))return u(`schroeder-spatial-reaction-discovery-proposal-rejected-device`,`reaction discovery buffers do not belong to the consumer device`);let m=r*4*Float32Array.BYTES_PER_ELEMENT;return e.proposalBufferByteLength!==m||!Number.isSafeInteger(e.proposalBuffer.size)||e.proposalBuffer.size<m?u(`schroeder-spatial-reaction-discovery-proposal-rejected-capacity`,`reaction discovery proposal buffer is smaller than its authenticated row set`):Object.freeze({schema:je,status:`schroeder-spatial-reaction-discovery-proposal-admitted`,reason:null,ready:!0,admitted:!0,generation:n,proposalBuffer:e.proposalBuffer,evidenceBuffer:e.evidenceBuffer,reactionRecordBuffer:e.reactionRecordBuffer,directoryBuffer:e.directoryBuffer,exactNearCellTree:e.exactNearCellTree,exactNearCellTreeBuffer:e.exactNearCellTreeBuffer,expectationBuffer:e.expectationBuffer,positionAuthorityStateBuffer:e.positionAuthorityStateBuffer,sourceCurrentStateBuffer:e.sourceCurrentStateBuffer,sourceThermoBuffer:e.sourceThermoBuffer,sourceMechanicsBuffer:e.sourceMechanicsBuffer,displacementCertificateBuffer:e.displacementCertificateBuffer,particleCount:r,reactionCount:i,generationId:e.generationId,epochIdentity:e.epochIdentity,receipt:e.receipt})}function yt(e,{requireExactPrefixMirror:t=!1}={}){if(e?.schema!==`peercompute.ulg.sph-gpu-reaction-table.v1`)throw TypeError(`canonical reaction discovery requires a packed SPH reaction table`);let n=Xe(e.reactionCount,`reactionTable.reactionCount`,Le);if(!(e.records instanceof Float32Array))throw TypeError(`reactionTable.records must be a Float32Array`);if(typeof SharedArrayBuffer==`function`&&e.records.buffer instanceof SharedArrayBuffer)throw TypeError(`reactionTable.records cannot use shared mutable storage`);let r=n*12;if(e.records.length!==r)throw RangeError(`reactionTable.records has ${e.records.length} floats; exactly ${r} required`);let i=e.combinedRecords instanceof Float32Array?e.combinedRecords:e.records;if(typeof SharedArrayBuffer==`function`&&i.buffer instanceof SharedArrayBuffer)throw TypeError(`reactionTable.combinedRecords cannot use shared mutable storage`);if(i.length<r)throw RangeError(`reaction table combined records do not contain every reaction header`);if(t===!0&&e.combinedRecords instanceof Float32Array){for(let t=0;t<r;t+=1)if(!Object.is(e.records[t],i[t]))throw TypeError(`reaction table combined-record prefix does not match records`)}if(Object.hasOwn(e,`recordStrideFloats`)&&e.recordStrideFloats!==12)throw RangeError(`reactionTable.recordStrideFloats must equal 12`);if(Object.hasOwn(e,`combinedRecordCount`)&&(!Number.isSafeInteger(e.combinedRecordCount)||e.combinedRecordCount!==i.length/4))throw RangeError(`reactionTable.combinedRecordCount is inconsistent`);return{reactionCount:n,combined:i}}function bt({combined:e,reason:t}){let n=e.length%4==0?e.length/4:0;return Object.freeze({schema:Ve,mode:`full-rule-scan`,modeCode:0,reason:t,upload:e,pairOffsetVec4s:0,pairCount:0,ruleOffsetVec4s:0,ruleCount:0,recordVec4Count:n})}function xt({combined:e,reactionCount:t,allowIndex:n,fallbackReason:r=`material-pair-index-unavailable`}){if(n!==!0)return bt({combined:e,reason:r});if(e.length%4!=0)return bt({combined:e,reason:`reaction-record-prefix-not-vec4-aligned`});let i=new Map;for(let n=0;n<t;n+=1){let t=n*12,r=Math.fround(e[t]),a=Math.fround(e[t+1]),o=Math.fround(e[t+3]),s=Math.fround(e[t+5]),c=Math.fround(e[t+6]),l=Math.fround(e[t+7]);if(Math.fround(e[t+8])!==1||!Number.isFinite(r)||!Number.isFinite(a)||r===a||!Number.isFinite(o)||!Number.isFinite(s)||s<=0||!Number.isFinite(c)||!Number.isFinite(l))continue;let u=Math.min(r,a),d=Math.max(r,a),f=`${u}:${d}`,p=i.get(f);p||(p={materialLo:u,materialHi:d,ruleIndexes:[]},i.set(f,p)),p.ruleIndexes.push(n)}let a=[...i.values()].sort((e,t)=>e.materialLo-t.materialLo||e.materialHi-t.materialHi),o=a.flatMap(e=>e.ruleIndexes),s=e.length/4,c=s+a.length,l=Math.ceil(o.length/4)*4,u=new Float32Array(e.length+a.length*4+l);u.set(e);let d=e.length,f=0;for(let e of a)u[d]=e.materialLo,u[d+1]=e.materialHi,u[d+2]=f,u[d+3]=e.ruleIndexes.length,d+=4,f+=e.ruleIndexes.length;return u.set(o,e.length+a.length*4),Object.freeze({schema:Ve,mode:`material-pair-indexed`,modeCode:1,reason:null,upload:u,pairOffsetVec4s:s,pairCount:a.length,ruleOffsetVec4s:c,ruleCount:o.length,recordVec4Count:u.length/4})}function St({reactionTable:e,combined:t,reactionCount:n,allowIndex:r,fallbackReason:i,reactionTableFingerprint:a}){if(r!==!0)return bt({combined:t,reason:i});let o=We.get(e);if(o&&o.reactionTableFingerprint===a&&o.reactionCount===n&&o.combined===t)return o.reactionRuleIndex;let s=xt({combined:t,reactionCount:n,allowIndex:r,fallbackReason:i});return We.set(e,{reactionTableFingerprint:a,reactionCount:n,combined:t,reactionRuleIndex:s}),s}function Ct(e){let{reactionCount:t,combined:n}=yt(e),r=0;for(let e=0;e<t;e+=1){let t=e*12,i=n[t+8],a=n[t+5];Math.round(i)!==1||!Number.isFinite(a)||a<=0||(r=Math.max(r,Math.fround(a)))}return r}function wt({particleCount:e,reactionCount:t,maximumContactRadiusM:n,reactionRuleIndex:r,collectDiagnosticEvidence:i=!1,reactionMotionEnvelope:a=null,reactionDormancyEnabled:o=!1}){let c=new ArrayBuffer(112),l=new DataView(c);return l.setUint32(0,Xe(e,`particleCount`,Le),!0),l.setUint32(4,Xe(t,`reactionCount`,Le),!0),l.setUint32(8,3,!0),l.setUint32(12,s,!0),l.setFloat32(16,n>0?et(n,`maximumContactRadiusM`):0,!0),l.setUint32(20,16,!0),l.setUint32(24,3,!0),l.setUint32(28,2,!0),l.setUint32(32,r.modeCode,!0),l.setUint32(36,r.pairOffsetVec4s,!0),l.setUint32(40,r.pairCount,!0),l.setUint32(44,r.ruleOffsetVec4s,!0),l.setUint32(48,r.ruleCount,!0),l.setUint32(52,r.recordVec4Count,!0),l.setUint32(56,+(i===!0),!0),l.setUint32(60,+(a?.thermalPhaseEvolutionEnabled===!0),!0),l.setUint32(64,a?.maxFutureSubsteps??0,!0),l.setUint32(68,+(a?.separationDisplacementEnabled===!0),!0),l.setUint32(72,a?.cflFactorF32Bits??0,!0),l.setUint32(76,a?.gridSpacingF32Bits??0,!0),l.setUint32(80,a?.boxDimsF32Bits?.[0]??0,!0),l.setUint32(84,a?.boxDimsF32Bits?.[1]??0,!0),l.setUint32(88,a?.boxDimsF32Bits?.[2]??0,!0),l.setUint32(92,+(a?.contactCorrectionEnabled===!0),!0),l.setUint32(96,+(o===!0),!0),c}function Tt(e){let a=e===2;if(!a&&e!==1)throw RangeError(`unsupported reaction discovery directory ABI version: ${e}`);let o=(a?i:r)({directoryBindingName:`spatial_directory`}),s=(a?n:t)({treeBindingName:`exact_near_cell_tree`,directoryBindingName:`spatial_directory`});return`
struct ReactionDiscoveryParams {
  particle_count: u32,
  reaction_count: u32,
  reaction_record_stride_vec4s: u32,
  support_profile_id: u32,
  maximum_contact_radius_m: f32,
  active_node_stride_floats: u32,
  thermo_stride_vec4s: u32,
  state_stride_vec4s: u32,
  reaction_rule_index_mode: u32,
  reaction_rule_index_pair_offset_vec4s: u32,
  reaction_rule_index_pair_count: u32,
  reaction_rule_index_rule_offset_vec4s: u32,
  reaction_rule_index_rule_count: u32,
  reaction_rule_index_record_vec4_count: u32,
  collect_diagnostic_evidence: u32,
  activation_thermal_phase_evolution_enabled: u32,
  activation_max_future_substeps: u32,
  activation_separation_enabled: u32,
  activation_cfl_factor: f32,
  activation_grid_spacing_m: f32,
  activation_box_dim_x_m: f32,
  activation_box_dim_y_m: f32,
  activation_box_dim_z_m: f32,
  activation_contact_correction_enabled: u32,
  // G4: 1 = skip sources the exact reaction dormancy predicate rules out.
  reaction_dormancy_enabled: u32,
};

@group(0) @binding(0) var<storage, read> source_state_authority: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> source_thermo: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> reaction_records: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> spatial_directory: array<u32>;
@group(0) @binding(5) var<storage, read> exact_near_cell_tree: array<u32>;
@group(0) @binding(6) var<storage, read_write> reaction_proposals: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> traversal_evidence: array<atomic<u32>>;
@group(0) @binding(8) var<uniform> spatial_expectation: ${a?`SchroederSpatialExactNearExpectationV2`:`SchroederSpatialExactNearExpectationV1`};
@group(0) @binding(9) var<uniform> params: ReactionDiscoveryParams;
@group(0) @binding(10) var<storage, read_write> reaction_activation_observation: array<atomic<u32>>;
@group(0) @binding(11) var<storage, read> reaction_active_indices: array<u32>;
@group(0) @binding(12) var<storage, read> reaction_active_counts: array<u32>;
// G4 reaction node scope (schroederReactionDormancyGpu.js): the dormancy
// stage, encoded just before this pass, writes this sentinel into the
// proposal row of every source with no feasible reaction pair this step. The
// pass reads its own row before overwriting it, so no binding is added.
const REACTION_DORMANCY_SENTINEL: vec4<f32> = vec4<f32>(-7.0, -7.0, -7.0, -7.0);

${o}
${s}
${Ae}

const REACTION_DISCOVERY_INVALID_INDEX: f32 = -1.0;
const REACTION_DISCOVERY_MAX_F32: f32 = 3.402823e38;
const REACTION_DISCOVERY_CERTIFICATE_READY_BITS: u32 = 0x3f800000u;
const REACTION_DISCOVERY_CERTIFICATE_REJECTED_BITS: u32 = 0x40000000u;
const REACTION_DISCOVERY_RULE_INDEX_MODE_FULL_SCAN: u32 = 0u;
const REACTION_DISCOVERY_RULE_INDEX_MODE_MATERIAL_PAIR: u32 = 1u;
const REACTION_DISCOVERY_RULE_INDEX_RULES_PER_VEC4: u32 = 4u;
const REACTION_DISCOVERY_EVIDENCE_OVERFLOW: u32 = 15u;
const REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_LOOKUPS: u32 = 16u;
const REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_MISSES: u32 = 17u;
const REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_RULE_VISITS: u32 = 18u;
const REACTION_DISCOVERY_EVIDENCE_FULL_RULE_SCAN_VISITS: u32 = 19u;
const REACTION_DISCOVERY_EVIDENCE_MAXIMUM_DISPLACEMENT_BITS: u32 = 20u;
const REACTION_DISCOVERY_EVIDENCE_CERTIFICATE_STATUS_BITS: u32 = 21u;
const REACTION_DISCOVERY_EVIDENCE_AUTHORITY_ACTIVE_COUNT: u32 = 22u;
const REACTION_DISCOVERY_EVIDENCE_CURRENT_ACTIVE_COUNT: u32 = 23u;
const REACTION_DISCOVERY_EVIDENCE_TREE_NODE_VISITS: u32 = 24u;
const REACTION_DISCOVERY_EVIDENCE_TREE_LEAF_VISITS: u32 = 25u;
const REACTION_DISCOVERY_EVIDENCE_TREE_MEMBER_VISITS: u32 = 26u;
const REACTION_ACTIVATION_OBSERVATION_ENCODED_FAILURE: u32 = 0u;
const REACTION_ACTIVATION_OBSERVATION_COUNT_BIAS: u32 = 1u;
const REACTION_ACTIVATION_RESULT_WORD: u32 = 0u;
const REACTION_ACTIVATION_TRIGGERED_SOURCE_COUNT_WORD: u32 = 1u;
const REACTION_ACTIVATION_MAX_REST_DIAMETER_BITS_WORD: u32 = 2u;
const REACTION_ACTIVATION_FAILURE_WORD: u32 = 3u;

fn reaction_discovery_invalid_proposal() -> vec4<f32> {
  return vec4<f32>(
    REACTION_DISCOVERY_INVALID_INDEX,
    REACTION_DISCOVERY_INVALID_INDEX,
    0.0,
    REACTION_DISCOVERY_MAX_F32
  );
}

// This is the immediate path for completion and fail-closed counters. The
// candidate/tree diagnostics below are deliberately the only batched fields.
fn reaction_discovery_increment_control_counter(counter_index: u32) {
  let previous = atomicAdd(&traversal_evidence[counter_index], 1u);
  if (previous == 0xffffffffu) {
    atomicStore(&traversal_evidence[REACTION_DISCOVERY_EVIDENCE_OVERFLOW], 1u);
  }
}

// S9D_HOT_COUNTER_AGGREGATION_BEGIN
// These are invocation-private accumulators. They are observable only when
// requested, and never participate in traversal, rule selection, or sealing
// except to fail closed on an arithmetic overflow.
var<private> reaction_discovery_hot_candidate_visits: u32;
var<private> reaction_discovery_hot_compatible_pairs: u32;
var<private> reaction_discovery_hot_rule_index_pair_lookups: u32;
var<private> reaction_discovery_hot_rule_index_pair_misses: u32;
var<private> reaction_discovery_hot_rule_index_rule_visits: u32;
var<private> reaction_discovery_hot_full_rule_scan_visits: u32;
var<private> reaction_discovery_hot_tree_node_visits: u32;
var<private> reaction_discovery_hot_tree_leaf_visits: u32;
var<private> reaction_discovery_hot_tree_member_visits: u32;
var<private> reaction_discovery_hot_counter_overflow: u32;

fn reaction_discovery_reset_hot_counters() {
  reaction_discovery_hot_candidate_visits = 0u;
  reaction_discovery_hot_compatible_pairs = 0u;
  reaction_discovery_hot_rule_index_pair_lookups = 0u;
  reaction_discovery_hot_rule_index_pair_misses = 0u;
  reaction_discovery_hot_rule_index_rule_visits = 0u;
  reaction_discovery_hot_full_rule_scan_visits = 0u;
  reaction_discovery_hot_tree_node_visits = 0u;
  reaction_discovery_hot_tree_leaf_visits = 0u;
  reaction_discovery_hot_tree_member_visits = 0u;
  reaction_discovery_hot_counter_overflow = 0u;
}

fn reaction_discovery_increment_hot_counter(counter_index: u32) {
  if (
    params.collect_diagnostic_evidence == 0u
    || reaction_discovery_hot_counter_overflow != 0u
  ) {
    return;
  }
  switch (counter_index) {
    case 3u: {
      if (reaction_discovery_hot_candidate_visits == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_candidate_visits =
          reaction_discovery_hot_candidate_visits + 1u;
      }
    }
    case 4u: {
      if (reaction_discovery_hot_compatible_pairs == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_compatible_pairs =
          reaction_discovery_hot_compatible_pairs + 1u;
      }
    }
    case REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_LOOKUPS: {
      if (reaction_discovery_hot_rule_index_pair_lookups == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_rule_index_pair_lookups =
          reaction_discovery_hot_rule_index_pair_lookups + 1u;
      }
    }
    case REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_MISSES: {
      if (reaction_discovery_hot_rule_index_pair_misses == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_rule_index_pair_misses =
          reaction_discovery_hot_rule_index_pair_misses + 1u;
      }
    }
    case REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_RULE_VISITS: {
      if (reaction_discovery_hot_rule_index_rule_visits == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_rule_index_rule_visits =
          reaction_discovery_hot_rule_index_rule_visits + 1u;
      }
    }
    case REACTION_DISCOVERY_EVIDENCE_FULL_RULE_SCAN_VISITS: {
      if (reaction_discovery_hot_full_rule_scan_visits == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_full_rule_scan_visits =
          reaction_discovery_hot_full_rule_scan_visits + 1u;
      }
    }
    case REACTION_DISCOVERY_EVIDENCE_TREE_NODE_VISITS: {
      if (reaction_discovery_hot_tree_node_visits == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_tree_node_visits =
          reaction_discovery_hot_tree_node_visits + 1u;
      }
    }
    case REACTION_DISCOVERY_EVIDENCE_TREE_LEAF_VISITS: {
      if (reaction_discovery_hot_tree_leaf_visits == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_tree_leaf_visits =
          reaction_discovery_hot_tree_leaf_visits + 1u;
      }
    }
    case REACTION_DISCOVERY_EVIDENCE_TREE_MEMBER_VISITS: {
      if (reaction_discovery_hot_tree_member_visits == 0xffffffffu) {
        reaction_discovery_hot_counter_overflow = 1u;
      } else {
        reaction_discovery_hot_tree_member_visits =
          reaction_discovery_hot_tree_member_visits + 1u;
      }
    }
    default: {}
  }
}

fn reaction_discovery_flush_hot_counter(counter_index: u32, count: u32) -> bool {
  if (count == 0u) {
    return true;
  }
  let previous = atomicAdd(&traversal_evidence[counter_index], count);
  return previous <= 0xffffffffu - count;
}

fn reaction_discovery_flush_hot_counters() -> bool {
  if (params.collect_diagnostic_evidence == 0u) {
    return true;
  }
  let candidate_visits_admitted = reaction_discovery_flush_hot_counter(
    3u,
    reaction_discovery_hot_candidate_visits
  );
  let compatible_pairs_admitted = reaction_discovery_flush_hot_counter(
    4u,
    reaction_discovery_hot_compatible_pairs
  );
  let pair_lookups_admitted = reaction_discovery_flush_hot_counter(
    REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_LOOKUPS,
    reaction_discovery_hot_rule_index_pair_lookups
  );
  let pair_misses_admitted = reaction_discovery_flush_hot_counter(
    REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_MISSES,
    reaction_discovery_hot_rule_index_pair_misses
  );
  let rule_visits_admitted = reaction_discovery_flush_hot_counter(
    REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_RULE_VISITS,
    reaction_discovery_hot_rule_index_rule_visits
  );
  let full_scan_visits_admitted = reaction_discovery_flush_hot_counter(
    REACTION_DISCOVERY_EVIDENCE_FULL_RULE_SCAN_VISITS,
    reaction_discovery_hot_full_rule_scan_visits
  );
  let tree_node_visits_admitted = reaction_discovery_flush_hot_counter(
    REACTION_DISCOVERY_EVIDENCE_TREE_NODE_VISITS,
    reaction_discovery_hot_tree_node_visits
  );
  let tree_leaf_visits_admitted = reaction_discovery_flush_hot_counter(
    REACTION_DISCOVERY_EVIDENCE_TREE_LEAF_VISITS,
    reaction_discovery_hot_tree_leaf_visits
  );
  let tree_member_visits_admitted = reaction_discovery_flush_hot_counter(
    REACTION_DISCOVERY_EVIDENCE_TREE_MEMBER_VISITS,
    reaction_discovery_hot_tree_member_visits
  );
  if (
    reaction_discovery_hot_counter_overflow != 0u
    || !candidate_visits_admitted
    || !compatible_pairs_admitted
    || !pair_lookups_admitted
    || !pair_misses_admitted
    || !rule_visits_admitted
    || !full_scan_visits_admitted
    || !tree_node_visits_admitted
    || !tree_leaf_visits_admitted
    || !tree_member_visits_admitted
  ) {
    atomicStore(&traversal_evidence[REACTION_DISCOVERY_EVIDENCE_OVERFLOW], 1u);
    return false;
  }
  return true;
}

fn reaction_discovery_increment_counter(counter_index: u32) {
  if (
    counter_index == 3u
    || counter_index == 4u
    || counter_index == REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_LOOKUPS
    || counter_index == REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_MISSES
    || counter_index == REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_RULE_VISITS
    || counter_index == REACTION_DISCOVERY_EVIDENCE_FULL_RULE_SCAN_VISITS
    || counter_index == REACTION_DISCOVERY_EVIDENCE_TREE_NODE_VISITS
    || counter_index == REACTION_DISCOVERY_EVIDENCE_TREE_LEAF_VISITS
    || counter_index == REACTION_DISCOVERY_EVIDENCE_TREE_MEMBER_VISITS
  ) {
    reaction_discovery_increment_hot_counter(counter_index);
    return;
  }
  reaction_discovery_increment_control_counter(counter_index);
}
// S9D_HOT_COUNTER_AGGREGATION_END

fn reaction_discovery_source_row_admitted(source_index: u32) -> bool {
  let offset = source_index * params.state_stride_vec4s;
  if (
    offset >= arrayLength(&source_state_authority)
    || offset >= arrayLength(&source_state)
  ) {
    return false;
  }
  let authority_position_mass = source_state_authority[offset];
  let current_position_mass = source_state[offset];
  return all(vec3<bool>(
      ss_exact_near_finite(authority_position_mass.x),
      ss_exact_near_finite(authority_position_mass.y),
      ss_exact_near_finite(authority_position_mass.z)
    ))
    && all(vec3<bool>(
      ss_exact_near_finite(current_position_mass.x),
      ss_exact_near_finite(current_position_mass.y),
      ss_exact_near_finite(current_position_mass.z)
    ))
    && ss_exact_near_finite(authority_position_mass.w)
    && ss_exact_near_finite(current_position_mass.w);
}

fn reaction_discovery_position(source_index: u32) -> vec3<f32> {
  return source_state[source_index * params.state_stride_vec4s].xyz;
}

fn reaction_discovery_thermo0(source_index: u32) -> vec4<f32> {
  return source_thermo[source_index * params.thermo_stride_vec4s];
}

fn reaction_discovery_mass(source_index: u32) -> f32 {
  return source_state[source_index * params.state_stride_vec4s].w;
}

fn reaction_discovery_phase_mask_satisfied(mask_f: f32, phase_id_f: f32) -> bool {
  if (
    !ss_exact_near_finite(mask_f)
    || !ss_exact_near_finite(phase_id_f)
    || mask_f < 0.0
    || phase_id_f < 0.0
  ) {
    return false;
  }
  let mask = u32(mask_f + 0.5);
  if (mask == 0u) {
    return true;
  }
  let phase_id = u32(phase_id_f + 0.5);
  return phase_id < 31u && (mask & (1u << phase_id)) != 0u;
}

// One invocation authenticates one source row. Non-negative finite f32 bit
// patterns preserve numeric order as u32, so atomicMax is an exact parallel
// reduction for the maximum displacement. Dispatch ordering makes the sealed
// certificate visible to the traversal without a host fence or readback.
@compute @workgroup_size(64)
fn prepare_displacement_certificate(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let source_index = global_id.x;
  if (
    source_index >= params.particle_count
    || arrayLength(&traversal_evidence)
      < REACTION_DISCOVERY_EVIDENCE_TREE_MEMBER_VISITS + 1u
  ) {
    return;
  }
  if (!reaction_discovery_source_row_admitted(source_index)) {
    atomicStore(
      &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_CERTIFICATE_STATUS_BITS],
      REACTION_DISCOVERY_CERTIFICATE_REJECTED_BITS
    );
    return;
  }
  let offset = source_index * params.state_stride_vec4s;
  let authority_position_mass = source_state_authority[offset];
  let current_position_mass = source_state[offset];
  let source_active = authority_position_mass.w > 0.0;
  let current_active = current_position_mass.w > 0.0;
  atomicAdd(
    &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_AUTHORITY_ACTIVE_COUNT],
    select(0u, 1u, source_active)
  );
  atomicAdd(
    &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_CURRENT_ACTIVE_COUNT],
    select(0u, 1u, current_active)
  );
  if (source_active != current_active) {
    atomicStore(
      &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_CERTIFICATE_STATUS_BITS],
      REACTION_DISCOVERY_CERTIFICATE_REJECTED_BITS
    );
    return;
  }
  if (!source_active) {
    return;
  }
  let displacement_m = length(
    current_position_mass.xyz - authority_position_mass.xyz
  );
  if (!ss_exact_near_finite(displacement_m) || displacement_m < 0.0) {
    atomicStore(
      &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_CERTIFICATE_STATUS_BITS],
      REACTION_DISCOVERY_CERTIFICATE_REJECTED_BITS
    );
    return;
  }
  atomicMax(
    &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_MAXIMUM_DISPLACEMENT_BITS],
    bitcast<u32>(displacement_m)
  );
}

struct ReactionRuleIndexInteger {
  admitted: u32,
  value: u32,
};

struct ReactionRuleIndexLookup {
  indexed: u32,
  found: u32,
  rule_begin: u32,
  rule_count: u32,
};

fn reaction_discovery_rule_index_integer(value: f32) -> ReactionRuleIndexInteger {
  if (
    !ss_exact_near_finite(value)
    || value < 0.0
    || value > 16777215.0
    || floor(value) != value
  ) {
    return ReactionRuleIndexInteger(0u, 0u);
  }
  return ReactionRuleIndexInteger(1u, u32(value));
}

fn reaction_discovery_rule_index_available() -> bool {
  if (
    params.reaction_rule_index_mode
      != REACTION_DISCOVERY_RULE_INDEX_MODE_MATERIAL_PAIR
    || params.reaction_rule_index_record_vec4_count
      > arrayLength(&reaction_records)
  ) {
    return false;
  }
  let reaction_prefix_vec4s =
    params.reaction_count * params.reaction_record_stride_vec4s;
  if (
    params.reaction_rule_index_pair_offset_vec4s < reaction_prefix_vec4s
    || params.reaction_rule_index_pair_offset_vec4s
      > params.reaction_rule_index_rule_offset_vec4s
    || params.reaction_rule_index_pair_count
      > params.reaction_rule_index_rule_offset_vec4s
        - params.reaction_rule_index_pair_offset_vec4s
    || params.reaction_rule_index_rule_count > 0xfffffffcu
  ) {
    return false;
  }
  let rule_vec4_count = (
    params.reaction_rule_index_rule_count
      + (REACTION_DISCOVERY_RULE_INDEX_RULES_PER_VEC4 - 1u)
  ) / REACTION_DISCOVERY_RULE_INDEX_RULES_PER_VEC4;
  return params.reaction_rule_index_rule_offset_vec4s
      <= params.reaction_rule_index_record_vec4_count
    && rule_vec4_count
      <= params.reaction_rule_index_record_vec4_count
        - params.reaction_rule_index_rule_offset_vec4s;
}

fn reaction_discovery_pair_less(
  left_lo: f32,
  left_hi: f32,
  right_lo: f32,
  right_hi: f32
) -> bool {
  return left_lo < right_lo || (left_lo == right_lo && left_hi < right_hi);
}

fn reaction_discovery_rule_index_lookup(
  self_material: f32,
  other_material: f32
) -> ReactionRuleIndexLookup {
  if (
    !reaction_discovery_rule_index_available()
    || !ss_exact_near_finite(self_material)
    || !ss_exact_near_finite(other_material)
  ) {
    return ReactionRuleIndexLookup(0u, 0u, 0u, 0u);
  }
  let material_lo = min(self_material, other_material);
  let material_hi = max(self_material, other_material);
  var lower = 0u;
  var upper = params.reaction_rule_index_pair_count;
  var iteration = 0u;
  loop {
    if (lower >= upper || iteration >= params.reaction_rule_index_pair_count) {
      break;
    }
    let middle = lower + (upper - lower) / 2u;
    let entry = reaction_records[
      params.reaction_rule_index_pair_offset_vec4s + middle
    ];
    if (
      !ss_exact_near_finite(entry.x)
      || !ss_exact_near_finite(entry.y)
      || entry.x >= entry.y
    ) {
      return ReactionRuleIndexLookup(0u, 0u, 0u, 0u);
    }
    if (reaction_discovery_pair_less(entry.x, entry.y, material_lo, material_hi)) {
      lower = middle + 1u;
    } else {
      upper = middle;
    }
    iteration = iteration + 1u;
  }
  if (lower >= params.reaction_rule_index_pair_count) {
    return ReactionRuleIndexLookup(1u, 0u, 0u, 0u);
  }
  let entry = reaction_records[
    params.reaction_rule_index_pair_offset_vec4s + lower
  ];
  if (
    !ss_exact_near_finite(entry.x)
    || !ss_exact_near_finite(entry.y)
    || entry.x >= entry.y
  ) {
    return ReactionRuleIndexLookup(0u, 0u, 0u, 0u);
  }
  if (entry.x != material_lo || entry.y != material_hi) {
    return ReactionRuleIndexLookup(1u, 0u, 0u, 0u);
  }
  let rule_begin = reaction_discovery_rule_index_integer(entry.z);
  let rule_count = reaction_discovery_rule_index_integer(entry.w);
  if (
    rule_begin.admitted == 0u
    || rule_count.admitted == 0u
    || rule_count.value == 0u
    || rule_begin.value > params.reaction_rule_index_rule_count
    || rule_count.value
      > params.reaction_rule_index_rule_count - rule_begin.value
  ) {
    return ReactionRuleIndexLookup(0u, 0u, 0u, 0u);
  }
  return ReactionRuleIndexLookup(
    1u,
    1u,
    rule_begin.value,
    rule_count.value
  );
}

fn reaction_discovery_rule_index_rule_at(
  rule_offset: u32
) -> ReactionRuleIndexInteger {
  let row = reaction_records[
    params.reaction_rule_index_rule_offset_vec4s
      + rule_offset / REACTION_DISCOVERY_RULE_INDEX_RULES_PER_VEC4
  ];
  let lane = rule_offset % REACTION_DISCOVERY_RULE_INDEX_RULES_PER_VEC4;
  var value = row.x;
  if (lane == 1u) {
    value = row.y;
  } else if (lane == 2u) {
    value = row.z;
  } else if (lane == 3u) {
    value = row.w;
  }
  return reaction_discovery_rule_index_integer(value);
}

fn reaction_discovery_consider_reaction(
  self_index: u32,
  other_index: u32,
  self_material: f32,
  other_material: f32,
  self_thermo0: vec4<f32>,
  other_thermo0: vec4<f32>,
  distance_squared: f32,
  reaction_index: u32,
  best: ptr<function, vec4<f32>>
) {
  if (reaction_index >= params.reaction_count) {
    return;
  }
  let reaction_base = reaction_index * params.reaction_record_stride_vec4s;
  let row0 = reaction_records[reaction_base];
  let row1 = reaction_records[reaction_base + 1u];
  let row2 = reaction_records[reaction_base + 2u];
  if (row2.x != 1.0 || !ss_exact_near_finite(row1.y) || row1.y <= 0.0) {
    return;
  }
  if (
    !all(vec4<bool>(
      ss_exact_near_finite(self_thermo0.x),
      ss_exact_near_finite(self_thermo0.y),
      ss_exact_near_finite(self_thermo0.z),
      ss_exact_near_finite(other_thermo0.x)
    ))
    || !ss_exact_near_finite(other_thermo0.y)
    || !ss_exact_near_finite(other_thermo0.z)
    || !ss_exact_near_finite(row0.w)
    || !ss_exact_near_finite(row1.z)
    || !ss_exact_near_finite(row1.w)
    || row0.x == row0.y
  ) {
    return;
  }
  var role = 0.0;
  var self_phase_mask = 0.0;
  var other_phase_mask = 0.0;
  if (self_material == row0.x && other_material == row0.y) {
    role = 1.0;
    self_phase_mask = row1.z;
    other_phase_mask = row1.w;
  } else if (self_material == row0.y && other_material == row0.x) {
    role = 2.0;
    self_phase_mask = row1.w;
    other_phase_mask = row1.z;
  } else {
    return;
  }
  if (
    !reaction_discovery_phase_mask_satisfied(self_phase_mask, self_thermo0.y)
    || !reaction_discovery_phase_mask_satisfied(other_phase_mask, other_thermo0.y)
    || max(self_thermo0.z, other_thermo0.z) < row0.w
  ) {
    return;
  }
  if (distance_squared > row1.y * row1.y) {
    return;
  }
  reaction_discovery_increment_counter(4u);
  let current_partner = select(0xffffffffu, u32((*best).x + 0.5), (*best).x >= 0.0);
  let current_reaction = select(0xffffffffu, u32((*best).y + 0.5), (*best).y >= 0.0);
  if (
    distance_squared < (*best).w
    || (
      distance_squared == (*best).w
      && (
        other_index < current_partner
        || (other_index == current_partner && reaction_index < current_reaction)
      )
    )
  ) {
    *best = vec4<f32>(
      f32(other_index),
      f32(reaction_index),
      role,
      distance_squared
    );
  }
}

fn reaction_discovery_consider_all_reactions(
  self_index: u32,
  other_index: u32,
  self_material: f32,
  other_material: f32,
  self_thermo0: vec4<f32>,
  other_thermo0: vec4<f32>,
  distance_squared: f32,
  best: ptr<function, vec4<f32>>
) {
  for (
    var reaction_index = 0u;
    reaction_index < params.reaction_count;
    reaction_index = reaction_index + 1u
  ) {
    reaction_discovery_increment_counter(
      REACTION_DISCOVERY_EVIDENCE_FULL_RULE_SCAN_VISITS
    );
    reaction_discovery_consider_reaction(
      self_index,
      other_index,
      self_material,
      other_material,
      self_thermo0,
      other_thermo0,
      distance_squared,
      reaction_index,
      best
    );
  }
}

fn reaction_discovery_consider_indexed_reactions(
  self_index: u32,
  other_index: u32,
  self_material: f32,
  other_material: f32,
  self_thermo0: vec4<f32>,
  other_thermo0: vec4<f32>,
  distance_squared: f32,
  lookup: ReactionRuleIndexLookup,
  best: ptr<function, vec4<f32>>
) {
  var previous_reaction_index = 0u;
  for (
    var rule_ordinal = 0u;
    rule_ordinal < lookup.rule_count;
    rule_ordinal = rule_ordinal + 1u
  ) {
    let decoded = reaction_discovery_rule_index_rule_at(
      lookup.rule_begin + rule_ordinal
    );
    if (
      decoded.admitted == 0u
      || decoded.value >= params.reaction_count
      || (rule_ordinal > 0u && decoded.value <= previous_reaction_index)
    ) {
      reaction_discovery_consider_all_reactions(
        self_index,
        other_index,
        self_material,
        other_material,
        self_thermo0,
        other_thermo0,
        distance_squared,
        best
      );
      return;
    }
    previous_reaction_index = decoded.value;
  }
  for (
    var rule_ordinal = 0u;
    rule_ordinal < lookup.rule_count;
    rule_ordinal = rule_ordinal + 1u
  ) {
    let reaction_index = reaction_discovery_rule_index_rule_at(
      lookup.rule_begin + rule_ordinal
    ).value;
    reaction_discovery_increment_counter(
      REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_RULE_VISITS
    );
    reaction_discovery_consider_reaction(
      self_index,
      other_index,
      self_material,
      other_material,
      self_thermo0,
      other_thermo0,
      distance_squared,
      reaction_index,
      best
    );
  }
}

fn reaction_discovery_consider_pair(
  self_index: u32,
  other_index: u32,
  self_material: f32,
  self_position: vec3<f32>,
  best: ptr<function, vec4<f32>>
) {
  if (other_index == self_index || other_index >= params.particle_count) {
    return;
  }
  reaction_discovery_increment_counter(3u);
  if (!reaction_discovery_source_row_admitted(other_index)) {
    reaction_discovery_increment_control_counter(8u);
    return;
  }
  if (reaction_discovery_mass(other_index) <= 0.0) {
    return;
  }
  let self_thermo0 = reaction_discovery_thermo0(self_index);
  let other_thermo0 = reaction_discovery_thermo0(other_index);
  let other_material = other_thermo0.x;
  let other_position = reaction_discovery_position(other_index);
  let displacement = self_position - other_position;
  let distance_squared = dot(displacement, displacement);
  if (!ss_exact_near_finite(distance_squared)) {
    reaction_discovery_increment_control_counter(5u);
    return;
  }
  let lookup = reaction_discovery_rule_index_lookup(
    self_material,
    other_material
  );
  if (lookup.indexed != 0u) {
    reaction_discovery_increment_counter(
      REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_LOOKUPS
    );
    if (lookup.found == 0u) {
      reaction_discovery_increment_counter(
        REACTION_DISCOVERY_EVIDENCE_RULE_INDEX_PAIR_MISSES
      );
      return;
    }
    reaction_discovery_consider_indexed_reactions(
      self_index,
      other_index,
      self_material,
      other_material,
      self_thermo0,
      other_thermo0,
      distance_squared,
      lookup,
      best
    );
    return;
  }
  reaction_discovery_consider_all_reactions(
    self_index,
    other_index,
    self_material,
    other_material,
    self_thermo0,
    other_thermo0,
    distance_squared,
    best
  );
}

@compute @workgroup_size(64)
fn propose(@builtin(global_invocation_id) global_id: vec3<u32>) {
  propose_for_particle(global_id.x);
}

fn propose_for_particle(particle_index: u32) {
  if (particle_index >= params.particle_count) {
    return;
  }
  let reaction_dormancy_prior_row = reaction_proposals[particle_index];
  reaction_proposals[particle_index] = reaction_discovery_invalid_proposal();
  reaction_discovery_reset_hot_counters();
  atomicAdd(&traversal_evidence[0u], 1u);
  if (
    spatial_expectation.support_profile_id != params.support_profile_id
    || !ss_exact_near_directory_admitted(spatial_expectation)
    || !ss_exact_cell_tree_admitted(spatial_expectation)
    || arrayLength(&traversal_evidence)
      < REACTION_DISCOVERY_EVIDENCE_TREE_MEMBER_VISITS + 1u
    || atomicLoad(
      &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_CERTIFICATE_STATUS_BITS]
    )
      != REACTION_DISCOVERY_CERTIFICATE_READY_BITS
  ) {
    atomicAdd(&traversal_evidence[2u], 1u);
    return;
  }
  atomicAdd(&traversal_evidence[1u], 1u);
  if (
    arrayLength(&source_thermo) < params.particle_count * params.thermo_stride_vec4s
    || arrayLength(&source_state) < params.particle_count * params.state_stride_vec4s
    || arrayLength(&reaction_records)
      < params.reaction_count * params.reaction_record_stride_vec4s
    || !reaction_discovery_source_row_admitted(particle_index)
  ) {
    reaction_discovery_increment_control_counter(8u);
    return;
  }
  if (reaction_discovery_mass(particle_index) <= 0.0) {
    return;
  }
  // G4: no feasible pair (exact predicate), so the no-partner proposal
  // written above already is this source's result.
  if (
    params.reaction_dormancy_enabled != 0u
    && all(reaction_dormancy_prior_row == REACTION_DORMANCY_SENTINEL)
  ) {
    return;
  }
  if (
    !ss_exact_near_finite(params.maximum_contact_radius_m)
    || params.maximum_contact_radius_m < 0.0
  ) {
    reaction_discovery_increment_control_counter(5u);
    return;
  }
  if (params.maximum_contact_radius_m == 0.0) {
    return;
  }

  let self_position = reaction_discovery_position(particle_index);
  let self_material = reaction_discovery_thermo0(particle_index).x;
  let certified_search_radius_m = params.maximum_contact_radius_m
    + max(bitcast<f32>(atomicLoad(
      &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_MAXIMUM_DISPLACEMENT_BITS]
    )), 0.0);
  if (!ss_exact_near_finite(certified_search_radius_m)) {
    reaction_discovery_increment_control_counter(5u);
    return;
  }
  var best = reaction_discovery_invalid_proposal();
  var malformed = false;

  let query_extent = vec3<f32>(certified_search_radius_m);
  let query_minimum = self_position - query_extent;
  let query_maximum = self_position + query_extent;
  let tree_cell_count = exact_near_cell_tree[18u];
  let tree_leaf_capacity = exact_near_cell_tree[20u];
  let tree_leaf_offset = tree_leaf_capacity - 1u;
  let tree_node_capacity = exact_near_cell_tree[21u];
  let tree_depth = exact_near_cell_tree[23u];
  // This is a complete-tree-depth proof, not a per-source candidate budget.
  // The builder rejects depths above 30, so all pending siblings fit here.
  var node_stack: array<u32, 32>;
  var stack_count = 0u;
  if (
    tree_node_capacity == 0u
    || tree_depth >= 32u
    || !ss_exact_near_finite(query_minimum.x)
    || !ss_exact_near_finite(query_minimum.y)
    || !ss_exact_near_finite(query_minimum.z)
    || !ss_exact_near_finite(query_maximum.x)
    || !ss_exact_near_finite(query_maximum.y)
    || !ss_exact_near_finite(query_maximum.z)
    || !all(query_minimum <= query_maximum)
  ) {
    malformed = true;
  } else {
    node_stack[0u] = 0u;
    stack_count = 1u;
    for (
      var node_iteration = 0u;
      node_iteration < tree_node_capacity && stack_count > 0u;
      node_iteration = node_iteration + 1u
    ) {
      stack_count = stack_count - 1u;
      let node_index = node_stack[stack_count];
      if (node_index >= tree_node_capacity) {
        malformed = true;
        break;
      }
      reaction_discovery_increment_counter(
        REACTION_DISCOVERY_EVIDENCE_TREE_NODE_VISITS
      );
      if (!ss_exact_cell_tree_node_intersects(
        node_index,
        query_minimum,
        query_maximum
      )) {
        continue;
      }
      if (ss_exact_cell_tree_node_is_leaf(node_index)) {
        reaction_discovery_increment_counter(
          REACTION_DISCOVERY_EVIDENCE_TREE_LEAF_VISITS
        );
        let cell_index = ss_exact_cell_tree_leaf_cell_index(node_index);
        if (
          node_index < tree_leaf_offset
          || cell_index >= tree_cell_count
          || cell_index >= spatial_expectation.expected_cell_capacity
        ) {
          malformed = true;
          break;
        }
        let member_range = ss_exact_near_cell_member_range(
          spatial_expectation,
          cell_index
        );
        if (member_range.admitted == 0u) {
          malformed = true;
          break;
        }
        for (
          var member_offset = member_range.begin;
          member_offset < member_range.end;
          member_offset = member_offset + 1u
        ) {
          reaction_discovery_increment_counter(
            REACTION_DISCOVERY_EVIDENCE_TREE_MEMBER_VISITS
          );
          let lookup = ss_exact_near_source_at_member(
            spatial_expectation,
            member_offset
          );
          if (lookup.admitted == 0u) {
            malformed = true;
            break;
          }
          reaction_discovery_consider_pair(
            particle_index,
            lookup.source_index,
            self_material,
            self_position,
            &best
          );
        }
        if (malformed) {
          break;
        }
        continue;
      }
      if (
        node_index >= tree_leaf_offset
        || !ss_exact_cell_tree_node_is_internal(node_index)
      ) {
        malformed = true;
        break;
      }
      let left_child = node_index * 2u + 1u;
      let right_child = left_child + 1u;
      if (
        right_child >= tree_node_capacity
        || stack_count + 2u > 32u
      ) {
        malformed = true;
        break;
      }
      // Right then left preserves complete-tree canonical leaf order.
      node_stack[stack_count] = right_child;
      node_stack[stack_count + 1u] = left_child;
      stack_count = stack_count + 2u;
    }
    if (stack_count != 0u) {
      malformed = true;
    }
  }

  if (!reaction_discovery_flush_hot_counters()) {
    malformed = true;
  }
  if (malformed) {
    reaction_discovery_increment_control_counter(5u);
    return;
  }
  if (best.x >= 0.0 && best.y >= 0.0) {
    reaction_proposals[particle_index] = best;
    reaction_discovery_increment_counter(6u);
  }
}

// G4 zero-work indirect dispatch entry point: iterates only compacted active
// sources written by schroederReactionDormancyGpu.js, launching [0, 1, 1]
// workgroups when reaction is quiescent.
@compute @workgroup_size(64)
fn propose_active(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let active_count = reaction_active_counts[0u];
  if (global_id.x >= active_count) {
    return;
  }
  let particle_index = reaction_active_indices[global_id.x];
  propose_for_particle(particle_index);
}

// This second dispatch performs no lookup. It turns any directory, source, or
// traversal rejection into a complete invalid proposal set before a later
// chemistry kernel can observe the artifact.
@compute @workgroup_size(64)
fn seal(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let particle_index = global_id.x;
  if (particle_index >= params.particle_count) {
    return;
  }
  let fail_closed = atomicLoad(&traversal_evidence[2u]) != 0u
    || atomicLoad(&traversal_evidence[5u]) != 0u
    || atomicLoad(&traversal_evidence[8u]) != 0u
    || atomicLoad(&traversal_evidence[REACTION_DISCOVERY_EVIDENCE_OVERFLOW]) != 0u
    || atomicLoad(&traversal_evidence[0u]) != params.particle_count
    || atomicLoad(&traversal_evidence[1u]) != params.particle_count;
  if (fail_closed) {
    reaction_proposals[particle_index] = reaction_discovery_invalid_proposal();
  }
  reaction_discovery_increment_counter(7u);
}

// G4 zero-work indirect seal: pairs with propose_active when
// schroederReactionDormancyGpu.js pre-wrote REACTION_INVALID_PROPOSAL to every
// absent and dormant slot and compacted the active sources into
// reaction_active_indices[0..active_count-1]. Fails closed whenever the
// active invocation count disagrees with the dormancy count header or any
// rejection/overflow bit is raised.
@compute @workgroup_size(64)
fn seal_active(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let particle_index = global_id.x;
  if (particle_index >= params.particle_count) {
    return;
  }
  let expected_active = reaction_active_counts[0u];
  let expected_dormant = reaction_active_counts[1u];
  let expected_present = reaction_active_counts[2u];
  let expected_copy = reaction_active_counts[7u];
  let counts_consistent = expected_active <= params.particle_count
    && expected_active == expected_copy
    && expected_present <= params.particle_count
    && expected_active + expected_dormant == expected_present;
  let fail_closed = !counts_consistent
    || atomicLoad(&traversal_evidence[2u]) != 0u
    || atomicLoad(&traversal_evidence[5u]) != 0u
    || atomicLoad(&traversal_evidence[8u]) != 0u
    || atomicLoad(&traversal_evidence[REACTION_DISCOVERY_EVIDENCE_OVERFLOW]) != 0u
    || atomicLoad(&traversal_evidence[0u]) != expected_active
    || atomicLoad(&traversal_evidence[1u]) != expected_active;
  if (fail_closed) {
    reaction_proposals[particle_index] = reaction_discovery_invalid_proposal();
  }
  reaction_discovery_increment_counter(7u);
}

fn reaction_activation_fail_closed() {
  atomicOr(
    &reaction_activation_observation[REACTION_ACTIVATION_FAILURE_WORD],
    0x80000000u
  );
}

fn reaction_activation_source_row_admitted(source_index: u32) -> bool {
  let state_offset = source_index * params.state_stride_vec4s;
  let thermo_offset = source_index * params.thermo_stride_vec4s;
  if (
    state_offset + 1u >= arrayLength(&source_state)
    || thermo_offset + 2u >= arrayLength(&source_thermo)
  ) {
    return false;
  }
  for (var row = 0u; row < 2u; row = row + 1u) {
    if (!reaction_motion_vec4_finite(source_state[state_offset + row])) {
      return false;
    }
  }
  for (var row = 0u; row < 3u; row = row + 1u) {
    if (!reaction_motion_vec4_finite(source_thermo[thermo_offset + row])) {
      return false;
    }
  }
  // The mutation shader's wildcard phase mask bypasses phase conversion.
  // Refuse a negative phase here so the watch cannot seal a false zero.
  return source_thermo[thermo_offset].y >= 0.0;
}

// Binding 0 is intentionally rebound to the terminal mechanics family for
// this entry point. The declaration is a raw vec4 array, so the exact same
// shader module can retain the canonical position authority for proposal
// production while the watch-only pipeline certifies row4.w rest volumes.
@compute @workgroup_size(64)
fn prepare_activation_motion_bounds(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let source_index = global_id.x;
  if (source_index >= params.particle_count) {
    return;
  }
  if (
    arrayLength(&reaction_activation_observation) < 4u
    || params.activation_max_future_substeps == 0u
    || !reaction_motion_finite(params.activation_cfl_factor)
    || !(params.activation_cfl_factor > 0.0)
    || !reaction_motion_finite(params.activation_grid_spacing_m)
    || !(params.activation_grid_spacing_m > 0.0)
    || params.activation_separation_enabled > 1u
    || params.activation_contact_correction_enabled > 1u
    || params.activation_thermal_phase_evolution_enabled > 1u
    || !reaction_motion_box_dims_admitted(vec3<f32>(
      params.activation_box_dim_x_m,
      params.activation_box_dim_y_m,
      params.activation_box_dim_z_m
    ))
    || arrayLength(&source_state_authority) < params.particle_count * 8u
    || !reaction_activation_source_row_admitted(source_index)
  ) {
    reaction_activation_fail_closed();
    return;
  }
  let mechanics_offset = source_index * 8u;
  for (var row = 0u; row < 8u; row = row + 1u) {
    if (!reaction_motion_vec4_finite(
      source_state_authority[mechanics_offset + row]
    )) {
      reaction_activation_fail_closed();
      return;
    }
  }
  let position_mass = source_state[
    source_index * params.state_stride_vec4s
  ];
  if (position_mass.w <= 0.0) {
    return;
  }
  if (!reaction_motion_position_inside_box(
    position_mass.xyz,
    vec3<f32>(
      params.activation_box_dim_x_m,
      params.activation_box_dim_y_m,
      params.activation_box_dim_z_m
    )
  )) {
    reaction_activation_fail_closed();
    return;
  }
  if (
    params.activation_separation_enabled == 0u
    && params.activation_contact_correction_enabled == 0u
  ) {
    return;
  }
  let rest_volume_m3 = source_state_authority[source_index * 8u + 4u].w;
  let diameter_m = reaction_motion_rest_diameter_upper(rest_volume_m3);
  if (!(diameter_m > 0.0) || !reaction_motion_finite(diameter_m)) {
    reaction_activation_fail_closed();
    return;
  }
  atomicMax(
    &reaction_activation_observation[
      REACTION_ACTIVATION_MAX_REST_DIAMETER_BITS_WORD
    ],
    bitcast<u32>(diameter_m)
  );
}

fn reaction_activation_pair_triggered(
  self_index: u32,
  other_index: u32,
  relative_reach_m: f32
) -> bool {
  if (other_index == self_index || other_index >= params.particle_count) {
    return false;
  }
  if (!reaction_activation_source_row_admitted(other_index)) {
    reaction_activation_fail_closed();
    return false;
  }
  let other_position_mass = source_state[
    other_index * params.state_stride_vec4s
  ];
  if (other_position_mass.w <= 0.0) {
    return false;
  }
  let self_position_mass = source_state[
    self_index * params.state_stride_vec4s
  ];
  let self_thermo0 = source_thermo[
    self_index * params.thermo_stride_vec4s
  ];
  let other_thermo0 = source_thermo[
    other_index * params.thermo_stride_vec4s
  ];
  let distance_m = length(self_position_mass.xyz - other_position_mass.xyz);
  if (!reaction_motion_finite(distance_m)) {
    reaction_activation_fail_closed();
    return false;
  }
  for (
    var reaction_index = 0u;
    reaction_index < params.reaction_count;
    reaction_index = reaction_index + 1u
  ) {
    let reaction_base = reaction_index
      * params.reaction_record_stride_vec4s;
    let row0 = reaction_records[reaction_base];
    let row1 = reaction_records[reaction_base + 1u];
    let row2 = reaction_records[reaction_base + 2u];
    if (row2.x != 1.0) {
      continue;
    }
    if (
      !all(vec4<bool>(
        reaction_motion_finite(row0.x),
        reaction_motion_finite(row0.y),
        reaction_motion_finite(row0.z),
        reaction_motion_finite(row0.w)
      ))
      || !all(vec4<bool>(
        reaction_motion_finite(row1.x),
        reaction_motion_finite(row1.y),
        reaction_motion_finite(row1.z),
        reaction_motion_finite(row1.w)
      ))
      || !reaction_motion_finite(row2.x)
      || row0.x == row0.y
    ) {
      reaction_activation_fail_closed();
      continue;
    }
    // A ready zero-radius rule cannot mutate. Match the dedicated watcher by
    // treating it as a deterministic non-match instead of malformed input.
    if (!(row1.y > 0.0)) {
      continue;
    }
    var self_phase_mask = 0.0;
    var other_phase_mask = 0.0;
    if (self_thermo0.x == row0.x && other_thermo0.x == row0.y) {
      self_phase_mask = row1.z;
      other_phase_mask = row1.w;
    } else if (
      self_thermo0.x == row0.y && other_thermo0.x == row0.x
    ) {
      self_phase_mask = row1.w;
      other_phase_mask = row1.z;
    } else {
      continue;
    }
    if (
      !reaction_discovery_phase_mask_satisfied(
        self_phase_mask,
        self_thermo0.y
      )
      || !reaction_discovery_phase_mask_satisfied(
        other_phase_mask,
        other_thermo0.y
      )
      || max(self_thermo0.z, other_thermo0.z) < row0.w
    ) {
      continue;
    }
    let expanded_radius_m = reaction_motion_upward(
      row1.y + relative_reach_m
    );
    if (!reaction_motion_finite(expanded_radius_m)) {
      reaction_activation_fail_closed();
      continue;
    }
    if (distance_m <= expanded_radius_m) {
      return true;
    }
  }
  return false;
}

@compute @workgroup_size(64)
fn watch_activation_motion_envelope(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let particle_index = global_id.x;
  if (particle_index >= params.particle_count) {
    return;
  }
  var triggered = false;
  var malformed = false;
  if (
    arrayLength(&reaction_activation_observation) < 4u
    || spatial_expectation.support_profile_id != params.support_profile_id
    || !ss_exact_near_directory_admitted(spatial_expectation)
    || !ss_exact_cell_tree_admitted(spatial_expectation)
    || arrayLength(&reaction_records)
      < params.reaction_count * params.reaction_record_stride_vec4s
    || !reaction_activation_source_row_admitted(particle_index)
  ) {
    malformed = true;
  }
  let position_mass = source_state[
    particle_index * params.state_stride_vec4s
  ];
  if (
    !malformed
    && params.activation_thermal_phase_evolution_enabled != 0u
  ) {
    // A dynamic thermal/phase/rest-volume writer can satisfy the reaction
    // predicate or enlarge/activate a carrier without terminal motion. Count
    // every fixed carrier slot positive before consulting terminal mass,
    // temperature, phase, rest diameter, or spatial reach.
    triggered = true;
  }
  if (!malformed && position_mass.w > 0.0 && !triggered) {
    let max_rest_diameter_m = bitcast<f32>(atomicLoad(
      &reaction_activation_observation[
        REACTION_ACTIVATION_MAX_REST_DIAMETER_BITS_WORD
      ]
    ));
    let max_abs_position_m = max(
      abs(position_mass.x),
      max(abs(position_mass.y), abs(position_mass.z))
    );
    let relative_reach_m = reaction_motion_relative_reach_upper(
      params.activation_max_future_substeps,
      params.activation_cfl_factor,
      params.activation_grid_spacing_m,
      max_rest_diameter_m,
      params.activation_separation_enabled != 0u,
      params.activation_contact_correction_enabled != 0u,
      vec3<f32>(
        params.activation_box_dim_x_m,
        params.activation_box_dim_y_m,
        params.activation_box_dim_z_m
      ),
      max_abs_position_m,
      params.maximum_contact_radius_m
    );
    let certified_search_radius_m = reaction_motion_upward(
      reaction_motion_upward(params.maximum_contact_radius_m)
        + reaction_motion_upward(bitcast<f32>(atomicLoad(
          &traversal_evidence[
            REACTION_DISCOVERY_EVIDENCE_MAXIMUM_DISPLACEMENT_BITS
          ]
        )))
        + relative_reach_m
    );
    if (
      !reaction_motion_finite(relative_reach_m)
      || !reaction_motion_finite(certified_search_radius_m)
      || !(certified_search_radius_m >= 0.0)
    ) {
      malformed = true;
    } else if (certified_search_radius_m > 0.0) {
      let query_extent = vec3<f32>(certified_search_radius_m);
      let query_minimum = position_mass.xyz - query_extent;
      let query_maximum = position_mass.xyz + query_extent;
      let tree_cell_count = exact_near_cell_tree[18u];
      let tree_leaf_capacity = exact_near_cell_tree[20u];
      let tree_leaf_offset = tree_leaf_capacity - 1u;
      let tree_node_capacity = exact_near_cell_tree[21u];
      let tree_depth = exact_near_cell_tree[23u];
      var node_stack: array<u32, 32>;
      var stack_count = 0u;
      if (
        tree_node_capacity == 0u
        || tree_depth >= 32u
        || !all(vec3<bool>(
          reaction_motion_finite(query_minimum.x),
          reaction_motion_finite(query_minimum.y),
          reaction_motion_finite(query_minimum.z)
        ))
        || !all(vec3<bool>(
          reaction_motion_finite(query_maximum.x),
          reaction_motion_finite(query_maximum.y),
          reaction_motion_finite(query_maximum.z)
        ))
        || !all(query_minimum <= query_maximum)
      ) {
        malformed = true;
      } else {
        node_stack[0u] = 0u;
        stack_count = 1u;
        for (
          var node_iteration = 0u;
          node_iteration < tree_node_capacity && stack_count > 0u;
          node_iteration = node_iteration + 1u
        ) {
          stack_count = stack_count - 1u;
          let node_index = node_stack[stack_count];
          if (node_index >= tree_node_capacity) {
            malformed = true;
            break;
          }
          if (!ss_exact_cell_tree_node_intersects(
            node_index,
            query_minimum,
            query_maximum
          )) {
            continue;
          }
          if (ss_exact_cell_tree_node_is_leaf(node_index)) {
            let cell_index = ss_exact_cell_tree_leaf_cell_index(node_index);
            if (
              node_index < tree_leaf_offset
              || cell_index >= tree_cell_count
              || cell_index >= spatial_expectation.expected_cell_capacity
            ) {
              malformed = true;
              break;
            }
            let member_range = ss_exact_near_cell_member_range(
              spatial_expectation,
              cell_index
            );
            if (member_range.admitted == 0u) {
              malformed = true;
              break;
            }
            for (
              var member_offset = member_range.begin;
              member_offset < member_range.end;
              member_offset = member_offset + 1u
            ) {
              let lookup = ss_exact_near_source_at_member(
                spatial_expectation,
                member_offset
              );
              if (lookup.admitted == 0u) {
                malformed = true;
                break;
              }
              if (reaction_activation_pair_triggered(
                particle_index,
                lookup.source_index,
                relative_reach_m
              )) {
                triggered = true;
                break;
              }
            }
            if (malformed || triggered) {
              break;
            }
            continue;
          }
          if (
            node_index >= tree_leaf_offset
            || !ss_exact_cell_tree_node_is_internal(node_index)
          ) {
            malformed = true;
            break;
          }
          let left_child = node_index * 2u + 1u;
          let right_child = left_child + 1u;
          if (right_child >= tree_node_capacity || stack_count + 2u > 32u) {
            malformed = true;
            break;
          }
          node_stack[stack_count] = right_child;
          node_stack[stack_count + 1u] = left_child;
          stack_count = stack_count + 2u;
        }
        if (stack_count != 0u && !triggered) {
          malformed = true;
        }
      }
    }
  }
  if (malformed) {
    reaction_activation_fail_closed();
  }
  if (triggered) {
    atomicAdd(
      &reaction_activation_observation[
        REACTION_ACTIVATION_TRIGGERED_SOURCE_COUNT_WORD
      ],
      1u
    );
  }
  atomicAdd(
    &reaction_activation_observation[REACTION_ACTIVATION_FAILURE_WORD],
    1u
  );
}

@compute @workgroup_size(1)
fn seal_activation_motion_watch(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  if (global_id.x != 0u || arrayLength(&reaction_activation_observation) < 4u) {
    return;
  }
  let control = atomicLoad(
    &reaction_activation_observation[REACTION_ACTIVATION_FAILURE_WORD]
  );
  let triggered_source_count = atomicLoad(
    &reaction_activation_observation[
      REACTION_ACTIVATION_TRIGGERED_SOURCE_COUNT_WORD
    ]
  );
  let admitted = (control & 0x80000000u) == 0u
    && (control & 0x7fffffffu) == params.particle_count
    && triggered_source_count <= params.particle_count
    && atomicLoad(&traversal_evidence[0u]) == params.particle_count
    && atomicLoad(&traversal_evidence[1u]) == params.particle_count
    && atomicLoad(&traversal_evidence[2u]) == 0u
    && atomicLoad(&traversal_evidence[5u]) == 0u
    && atomicLoad(&traversal_evidence[7u]) == params.particle_count
    && atomicLoad(&traversal_evidence[8u]) == 0u
    && atomicLoad(&traversal_evidence[REACTION_DISCOVERY_EVIDENCE_OVERFLOW]) == 0u
    && atomicLoad(
      &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_CERTIFICATE_STATUS_BITS]
    ) == REACTION_DISCOVERY_CERTIFICATE_READY_BITS;
  atomicStore(
    &reaction_activation_observation[REACTION_ACTIVATION_RESULT_WORD],
    select(
      REACTION_ACTIVATION_OBSERVATION_ENCODED_FAILURE,
      triggered_source_count + REACTION_ACTIVATION_OBSERVATION_COUNT_BIAS,
      admitted
    )
  );
}

// The schedule boundary maps only this word. An encoded one is a trustworthy
// public zero only when
// the same GPU submission proves every completion/admission field that the
// optional 27-word diagnostic readback validates on the host. Any torn,
// rejected, or overflowing traversal remains WebGPU's zero-initialized
// fail-closed word. particle_count is capped far below u32 overflow.
@compute @workgroup_size(1)
fn reduce_activation_watch(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  if (
    global_id.x != 0u
    || arrayLength(&traversal_evidence)
      < REACTION_DISCOVERY_EVIDENCE_TREE_MEMBER_VISITS + 1u
    || arrayLength(&reaction_activation_observation) < 1u
  ) {
    return;
  }
  let proposal_count = atomicLoad(&traversal_evidence[6u]);
  let admitted = atomicLoad(&traversal_evidence[0u]) == params.particle_count
    && atomicLoad(&traversal_evidence[1u]) == params.particle_count
    && atomicLoad(&traversal_evidence[2u]) == 0u
    && atomicLoad(&traversal_evidence[5u]) == 0u
    && proposal_count <= params.particle_count
    && atomicLoad(&traversal_evidence[7u]) == params.particle_count
    && atomicLoad(&traversal_evidence[8u]) == 0u
    && atomicLoad(&traversal_evidence[9u]) == params.support_profile_id
    && atomicLoad(&traversal_evidence[10u])
      == spatial_expectation.expected_generation_id
    && atomicLoad(&traversal_evidence[11u])
      == spatial_expectation.expected_support_epoch
    && atomicLoad(&traversal_evidence[12u]) == params.particle_count
    && atomicLoad(&traversal_evidence[13u]) == params.reaction_count
    && atomicLoad(&traversal_evidence[14u]) == 0u
    && atomicLoad(&traversal_evidence[REACTION_DISCOVERY_EVIDENCE_OVERFLOW]) == 0u
    && atomicLoad(
      &traversal_evidence[REACTION_DISCOVERY_EVIDENCE_CERTIFICATE_STATUS_BITS]
    ) == REACTION_DISCOVERY_CERTIFICATE_READY_BITS;
  atomicStore(
    &reaction_activation_observation[0u],
    select(
      REACTION_ACTIVATION_OBSERVATION_ENCODED_FAILURE,
      proposal_count + REACTION_ACTIVATION_OBSERVATION_COUNT_BIAS,
      admitted
    )
  );
}
`}const Et=Tt(1),Dt=Tt(2);function Ot(e){let t=e===2;if(e!==1&&!t){let t=TypeError(`reaction discovery does not support directory ABI version ${e}`);throw t.code=`ERR_SCHROEDER_REACTION_DISCOVERY_UNSUPPORTED_DIRECTORY_ABI`,t}return Object.freeze({directoryAbiVersion:e,expectationBufferByteLength:t?c:o,shaderCode:t?Dt:Et,cacheKeySuffix:`directory-v${e}`,exactNearCellTreeTraversal:t?`canonical-complete-binary-cell-aabb-leaf-streaming-v2`:`canonical-complete-binary-cell-aabb-leaf-streaming-v1`})}function kt(e,t){let n=e?.directoryAbiVersion,r=t?.execution?.abiVersion,i=Ot(n);if(r!==n){let e=TypeError(`reaction discovery authentication/generation directory ABI mismatch`);throw e.code=`ERR_SCHROEDER_REACTION_DISCOVERY_DIRECTORY_ABI_MISMATCH`,e}if(e.expectationUniformBytes!==i.expectationBufferByteLength||e.expectationData?.byteLength!==i.expectationBufferByteLength){let e=TypeError(`reaction discovery expectation ABI does not match the directory ABI`);throw e.code=`ERR_SCHROEDER_REACTION_DISCOVERY_EXPECTATION_ABI_MISMATCH`,e}return i}function At(e){let t=e.cacheKeySuffix,n=e.directoryAbiVersion,r=[E(7,`storage`),E(8,`uniform`),E(9,`uniform`),E(10,`storage`)],i=({cacheFamily:r,label:i,entryPoint:a,bindings:o})=>Object.freeze({cacheKey:`${r}.v12-zero-failure-biased-activation-watch.${t}`,label:`${i}-v${n}`,code:e.shaderCode,entryPoint:a,bindings:o});return Object.freeze({schema:`peercompute.ulg.schroeder-spatial-reaction-discovery-pipeline-descriptors.v0`,directoryAbiVersion:e.directoryAbiVersion,displacement:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-displacement`,label:`ulg-schroeder-spatial-reaction-discovery-displacement`,entryPoint:`prepare_displacement_certificate`,bindings:[E(0,`read-only-storage`),E(2,`read-only-storage`),E(7,`storage`),E(9,`uniform`)]}),proposal:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-proposal`,label:`ulg-schroeder-spatial-reaction-discovery-proposal`,entryPoint:`propose`,bindings:[E(0,`read-only-storage`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`read-only-storage`),E(4,`read-only-storage`),E(5,`read-only-storage`),E(6,`storage`),E(7,`storage`),E(8,`uniform`),E(9,`uniform`)]}),proposalActiveIndirect:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-proposal-active`,label:`ulg-schroeder-spatial-reaction-discovery-proposal-active`,entryPoint:`propose_active`,bindings:[E(0,`read-only-storage`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`read-only-storage`),E(4,`read-only-storage`),E(5,`read-only-storage`),E(6,`storage`),E(7,`storage`),E(8,`uniform`),E(9,`uniform`),E(11,`read-only-storage`),E(12,`read-only-storage`)]}),seal:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-proposal`,label:`ulg-schroeder-spatial-reaction-discovery-seal`,entryPoint:`seal`,bindings:[E(6,`storage`),E(7,`storage`),E(9,`uniform`)]}),sealActiveIndirect:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-seal-active`,label:`ulg-schroeder-spatial-reaction-discovery-seal-active`,entryPoint:`seal_active`,bindings:[E(6,`storage`),E(7,`storage`),E(9,`uniform`),E(12,`read-only-storage`)]}),activationMotionBounds:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-activation-bounds`,label:`ulg-schroeder-spatial-reaction-discovery-activation-bounds`,entryPoint:`prepare_activation_motion_bounds`,bindings:[E(0,`read-only-storage`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(9,`uniform`),E(10,`storage`)]}),activationMotionWatch:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-activation-watch`,label:`ulg-schroeder-spatial-reaction-discovery-activation-watch`,entryPoint:`watch_activation_motion_envelope`,bindings:[E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`read-only-storage`),E(4,`read-only-storage`),E(5,`read-only-storage`),E(7,`storage`),E(8,`uniform`),E(9,`uniform`),E(10,`storage`)]}),activationObservationWithMotion:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-activation`,label:`ulg-schroeder-spatial-reaction-discovery-activation`,entryPoint:`seal_activation_motion_watch`,bindings:r}),activationObservationWithoutMotion:i({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-activation`,label:`ulg-schroeder-spatial-reaction-discovery-activation`,entryPoint:`reduce_activation_watch`,bindings:r})})}function jt({directoryAbiVersion:e=1}={}){return At(Ot(e))}function Mt({directoryAbiVersions:e=[1,2]}={}){return e.flatMap(e=>{let t=jt({directoryAbiVersion:e});return[t.displacement,t.proposal,t.seal,t.activationMotionBounds,t.activationMotionWatch,t.activationObservationWithMotion,t.activationObservationWithoutMotion]})}function Nt({authentication:e,proposalBuffer:t,evidenceBuffer:n,observedEvidence:r=null,byteLength:i,capacityByteLength:a=i}){let o=r!=null;return Object.freeze({schema:u,status:`schroeder-spatial-exact-near-gpu-authenticated`,gpuAuthenticated:!0,consumerId:e.consumerId,supportProfileId:e.supportProfileId,generationId:e.generationId,epochIdentity:e.epochIdentity,traversalCount:1,candidateVisitCount:r?.candidateVisitCount??0,exactCellTreeNodeVisitCount:r?.exactCellTreeNodeVisitCount??0,exactCellTreeLeafVisitCount:r?.exactCellTreeLeafVisitCount??0,exactCellTreeMemberVisitCount:r?.exactCellTreeMemberVisitCount??0,consumerMaskHitCount:r?.compatiblePairCount??0,migratedProposalCount:r?.proposalCount??0,ruleIndexPairLookupCount:r?.ruleIndexPairLookupCount??0,ruleIndexPairMissCount:r?.ruleIndexPairMissCount??0,ruleIndexRuleVisitCount:r?.ruleIndexRuleVisitCount??0,fullRuleScanRuleVisitCount:r?.fullRuleScanRuleVisitCount??0,candidateBytesRequired:i,candidateBytesAdmitted:i,candidateBytesCapacity:a,candidateOverflowBytes:0,privateLookupBuildCount:0,fixedCandidateBuildCount:0,exhaustiveTraversalCount:0,overflowed:!1,partialPublication:!1,fallbackObserved:!1,fullReadbackPerformed:!1,residentCounterBuffer:n,residentProposalBuffer:t,residentCountersObserved:o,compactReadbackByteLength:o?27*Uint32Array.BYTES_PER_ELEMENT:0,observationMode:o?`explicit-compact-diagnostic-observation`:`gpu-resident-seal-unobserved`,failClosedSealDispatchCount:1})}async function Pt({device:e,generation:t,sphParticleState:n=null,sphParticleUpload:r=null,positionAuthorityStateBuffer:i=null,sourceStateBuffer:a=null,sourceThermoBuffer:o=null,sourceMechanicsBuffer:c=null,reactionTable:l,reactionMotionEnvelope:u=null,boxDimsM:d=null,reactionRecordBuffer:f=null,gpuTimestampRecorder:p=null,collectGpuResidentDiagnosticEvidence:m=!1,observeGpuEvidence:h=!1,captureActivationObservation:v=!1,reactionDormancy:y=null}={}){if(!e?.createBuffer||!e.queue?.writeBuffer||!e.queue?.submit)throw TypeError(`canonical reaction discovery requires a WebGPU-like device`);let b=Qe(e);if(typeof m!=`boolean`)throw TypeError(`collectGpuResidentDiagnosticEvidence must be a boolean`);if(typeof v!=`boolean`)throw TypeError(`captureActivationObservation must be a boolean`);if(u!=null&&!q(u))throw TypeError(`reactionMotionEnvelope must be an exact sealed reaction motion envelope`);if(u&&v!==!0)throw TypeError(`reactionMotionEnvelope requires captureActivationObservation`);u&&ke(u,d,`reaction discovery boxDimsM`);let x=Xe(t?.source?.sourceCount,`generation.source.sourceCount`,Le);if(n?.particleCount!=null&&n.particleCount!==x)throw RangeError(`reaction discovery particle count does not match the canonical epoch`);let{reactionCount:S,combined:C}=yt(l,{requireExactPrefixMirror:v===!0});v===!0&&K(C,S,`reactionTable`);let w=g(C,`reaction-table-combined-records-v2`),T=St({reactionTable:l,combined:C,reactionCount:S,allowIndex:f==null&&S>1,fallbackReason:f?`borrowed-caller-reaction-record-buffer`:`single-reaction-full-scan-is-cheaper`,reactionTableFingerprint:w}),E=T.upload,O=_(E),k=Ct(l),A=rt(e,a||r?.stateBuffer,`reaction discovery sourceStateBuffer`),j=t?.source?.sourceStateBuffer??t?.source?.exactNearQueryProfile?.sourceStateBuffer??null,N=rt(e,i||j,`reaction discovery positionAuthorityStateBuffer`);if(!j||N!==j)throw TypeError(`reaction discovery position authority must be the exact source-state buffer retained by the canonical generation`);let P=rt(e,o||r?.thermoBuffer,`reaction discovery sourceThermoBuffer`),F=u||c!=null?rt(e,c,`reaction discovery sourceMechanicsBuffer`):null,I=rt(e,t?.source?.sourceBuffer??t?.source?.activeNodeBuffer,`reaction discovery canonical sourceBuffer`),te=$e([x,2,4,Float32Array.BYTES_PER_ELEMENT],`reaction discovery state buffer byte length`),ne=$e([x,3,4,Float32Array.BYTES_PER_ELEMENT],`reaction discovery thermo buffer byte length`),oe=$e([x,8,4,Float32Array.BYTES_PER_ELEMENT],`reaction discovery mechanics buffer byte length`);at(A,te,`reaction discovery sourceStateBuffer`,b),at(N,te,`reaction discovery positionAuthorityStateBuffer`,b),at(P,ne,`reaction discovery sourceThermoBuffer`,b),F&&at(F,oe,`reaction discovery sourceMechanicsBuffer`,b);let R=ie(t,{device:e,runtime:t.runtime,consumerId:Pe,supportProfileId:s,sourceBuffer:I,expected:{generationId:t.execution?.generationId,sourceCount:x,storageGeneration:t.execution?.storageGeneration,physicsTick:t.execution?.physicsTick,physicsSubstep:t.execution?.physicsSubstep,positionEpoch:t.execution?.positionEpoch,topologyEpoch:t.execution?.topologyEpoch,supportEpoch:t.execution?.supportEpoch}});if(R?.ready!==!0||R.authenticated!==!0)throw TypeError(R?.reason||`reaction discovery could not authenticate the canonical generation`);let z=kt(R,t),B=rt(e,R.directoryBuffer,`reaction discovery canonical directoryBuffer`),se=L(t?.exactNearCellTree,{device:e,spatialExecution:t?.execution,supportProfileId:s});if(se.ready!==!0)throw TypeError(`reaction discovery requires the submitted same-epoch exact-near cell tree`);let ce=rt(e,se.treeBuffer,`reaction discovery exactNearCellTreeBuffer`);at(B,B.size,`reaction discovery canonical directoryBuffer`,b),at(ce,ce.size,`reaction discovery exactNearCellTreeBuffer`,b),st(b,E.byteLength,`reaction discovery reaction record buffer`);let V=$e([x,4,Float32Array.BYTES_PER_ELEMENT],`reaction discovery proposal buffer byte length`);st(b,V,`reaction discovery proposal buffer`),ct(b,z.expectationBufferByteLength,`reaction discovery expectation buffer`),ct(b,112,`reaction discovery params buffer`);let H=Math.max(1,Math.ceil(x/64));if(!Number.isSafeInteger(H)||H>b.maxComputeWorkgroupsPerDimension)throw RangeError(`reaction discovery requires ${H} workgroups; device limit is ${b.maxComputeWorkgroupsPerDimension}`);let le=mt({device:e,limits:b,generation:t,directoryAbiVersion:z.directoryAbiVersion,expectationBufferByteLength:z.expectationBufferByteLength,proposalBytes:V,localReactionRecordBytes:f?0:E.byteLength,observeGpuEvidence:h===!0,captureActivationObservation:v===!0}),{entry:U,lease:ue}=le;try{let n=f?rt(e,f,`reaction discovery reactionRecordBuffer`):U.reactionRecordBuffer;at(n,E.byteLength,`reaction discovery reactionRecordBuffer`,b),e.queue.writeBuffer(n,0,E);let r=U.proposalBuffer,i=new Uint32Array(27);i[9]=s,i[10]=R.generationId,i[11]=R.epochIdentity.supportEpoch,i[12]=x,i[13]=S,i[21]=Re;let a=U.evidenceBuffer,o=h===!0?U.evidenceReadbackBuffer:null,c=v===!0?U.activationObservationWordBuffer:null,d=v===!0?U.activationObservationReadbackBuffer:null,g=a,_=U.expectationBuffer,j=U.paramsBuffer;it(_,z.expectationBufferByteLength,`reaction discovery expectationBuffer`),e.queue.writeBuffer(_,0,R.expectationData);let I=y?ft(e,U,y,{particleCount:x,reactionCount:S,maximumContactRadiusM:k}):null;e.queue.writeBuffer(j,0,wt({particleCount:x,reactionCount:S,maximumContactRadiusM:k,reactionRuleIndex:T,collectDiagnosticEvidence:m===!0||h===!0,reactionMotionEnvelope:u,reactionDormancyEnabled:!!I})),e.queue.writeBuffer(a,0,i),v===!0&&(e.queue.writeBuffer(c,0,new Uint32Array([0,0,0,0])),e.queue.writeBuffer(d,0,new Uint32Array([0])));let L=At(z),ie=D(e,L.displacement),W=!!(I&&h!==!0&&v!==!0&&Number(e?.limits?.maxStorageBuffersPerShaderStage??0)>=10&&I.indirectDispatchBuffer&&I.activeIndicesBuffer),de=D(e,W?L.proposalActiveIndirect:L.proposal),fe=D(e,W?L.sealActiveIndirect:L.seal),G=u?D(e,L.activationMotionBounds):null,pe=u?D(e,L.activationMotionWatch):null,me=v===!0?D(e,u?L.activationObservationWithMotion:L.activationObservationWithoutMotion):null,he=M(e,{label:`ulg-schroeder-spatial-reaction-discovery-proposal-bindings`,layout:de.bindGroupLayout,entries:[{binding:0,resource:Y(N,te)},{binding:1,resource:Y(P,ne)},{binding:2,resource:Y(A,te)},{binding:3,resource:Y(n,E.byteLength)},{binding:4,resource:Y(B,B.size)},{binding:5,resource:Y(ce,ce.size)},{binding:6,resource:Y(r,V)},{binding:7,resource:Y(a,i.byteLength)},{binding:8,resource:Y(_,z.expectationBufferByteLength)},{binding:9,resource:Y(j,112)},...W?[{binding:11,resource:{buffer:I.activeIndicesBuffer}},{binding:12,resource:{buffer:I.countBuffer}}]:[]]}),ge=M(e,{label:`ulg-schroeder-spatial-reaction-discovery-displacement-bindings`,layout:ie.bindGroupLayout,entries:[{binding:0,resource:Y(N,te)},{binding:2,resource:Y(A,te)},{binding:7,resource:Y(a,i.byteLength)},{binding:9,resource:Y(j,112)}]}),_e=M(e,{label:W?`ulg-schroeder-spatial-reaction-discovery-seal-active-bindings`:`ulg-schroeder-spatial-reaction-discovery-seal-bindings`,layout:fe.bindGroupLayout,entries:[{binding:6,resource:Y(r,V)},{binding:7,resource:Y(a,i.byteLength)},{binding:9,resource:Y(j,112)},...W?[{binding:12,resource:{buffer:I.countBuffer}}]:[]]}),ve=G?M(e,{label:`ulg-schroeder-spatial-reaction-discovery-activation-bounds-bindings`,layout:G.bindGroupLayout,entries:[{binding:0,resource:Y(F,oe)},{binding:1,resource:Y(P,ne)},{binding:2,resource:Y(A,te)},{binding:9,resource:Y(j,112)},{binding:10,resource:Y(c,Be)}]}):null,ye=pe?M(e,{label:`ulg-schroeder-spatial-reaction-discovery-activation-watch-bindings`,layout:pe.bindGroupLayout,entries:[{binding:1,resource:Y(P,ne)},{binding:2,resource:Y(A,te)},{binding:3,resource:Y(n,E.byteLength)},{binding:4,resource:Y(B,B.size)},{binding:5,resource:Y(ce,ce.size)},{binding:7,resource:Y(a,i.byteLength)},{binding:8,resource:Y(_,z.expectationBufferByteLength)},{binding:9,resource:Y(j,112)},{binding:10,resource:Y(c,Be)}]}):null,be=me?M(e,{label:`ulg-schroeder-spatial-reaction-discovery-activation-bindings`,layout:me.bindGroupLayout,entries:[{binding:7,resource:Y(a,i.byteLength)},{binding:8,resource:Y(_,z.expectationBufferByteLength)},{binding:9,resource:Y(j,112)},{binding:10,resource:Y(c,Be)}]}):null,K=e.createCommandEncoder({label:`ulg-schroeder-spatial-reaction-discovery`}),xe=e=>({producerId:`schroeder-spatial-reaction-discovery:${e}`,stage:e,spanClass:`same-production-command-encoder-profiled-pass`,generationId:R.generationId,particleCount:x,reactionCount:S,productionPassGroupingPreserved:!0}),Se=tt(p,K,xe(`spatial-displacement-certificate`)),Ce=K.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-displacement-certificate`});if(Ce.setPipeline(ie.pipeline),Ce.setBindGroup(0,ge),Ce.dispatchWorkgroups(H),Ce.end(),nt(p,K,Se),I){I.encode(K,{stateBuffer:A,thermoBuffer:P,reactionRecordBuffer:n,proposalBuffer:r,proposalByteLength:V,uncertaintyBuffer:y?.uncertaintyBuffer??null,uncertaintyWordOffset:y?.uncertaintyWordOffset??0,writeInvalidProposalOnDormant:W,spatialDirectoryBuffer:B,spatialBaseGridSpacingM:t?.execution?.queryBaseGridSpacingM??0,spatialMinLevel:t?.execution?.queryMinLevel??0,spatialMaxLevel:t?.execution?.queryMaxLevel??0}),ee(K,e,`reaction`,I.countBuffer);let i=globalThis.__ulgReactionDormancy??={encodes:0};i.encodes+=1,i.device=e,i.stage=I,i.canonicalSsDirectoryActive=!!(B&&Number(t?.execution?.queryBaseGridSpacingM)>0),i.readCounts??=async()=>{let e=i.stage;if(!e)return null;let t=i.device.createBuffer({size:16,usage:9}),n=i.device.createCommandEncoder();n.copyBufferToBuffer(e.countBuffer,0,t,0,16),i.device.queue.submit([n.finish()]),await t.mapAsync(1);let r=Array.from(new Uint32Array(t.getMappedRange().slice(0)));return t.unmap(),t.destroy(),{encodes:i.encodes,counts:r,cells:e.cells,cellEdgeFloorM:e.cellEdgeFloorM,canonicalSsDirectoryActive:!!i.canonicalSsDirectoryActive}}}let we=tt(p,K,xe(`candidate-traversal`)),Te=K.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-proposal`});Te.setPipeline(de.pipeline),Te.setBindGroup(0,he),W&&typeof Te.dispatchWorkgroupsIndirect==`function`?Te.dispatchWorkgroupsIndirect(I.indirectDispatchBuffer,I.indirectDispatchOffset??16):Te.dispatchWorkgroups(H),Te.end(),nt(p,K,we);let Ee=tt(p,K,xe(`proposal-seal`)),De=K.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-seal`});if(De.setPipeline(fe.pipeline),De.setBindGroup(0,_e),De.dispatchWorkgroups(H),De.end(),nt(p,K,Ee),G){let e=K.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-activation-motion-bounds`});e.setPipeline(G.pipeline),e.setBindGroup(0,ve),e.dispatchWorkgroups(H),e.end();let t=K.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-activation-motion-watch`});t.setPipeline(pe.pipeline),t.setBindGroup(0,ye),t.dispatchWorkgroups(H),t.end()}if(me){let e=K.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-activation-reduction`});e.setPipeline(me.pipeline),e.setBindGroup(0,be),e.dispatchWorkgroups(1),e.end(),K.copyBufferToBuffer(c,0,d,0,ze)}h===!0&&K.copyBufferToBuffer(a,0,o,0,27*Uint32Array.BYTES_PER_ELEMENT),e.queue.submit([K.finish()]);let q=null;if(h===!0){let e,t=!1;try{await o.mapAsync(Ke.READ),t=!0,e=new Uint32Array(o.getMappedRange(),0,27).slice()}catch(e){throw ht(U,ue),e}finally{t&&o.unmap()}if(q=Object.freeze({sourceDispatchCount:e[0],directoryAdmissionCount:e[1],directoryRejectionCount:e[2],candidateVisitCount:e[3],compatiblePairCount:e[4],malformedTraversalCount:e[5],proposalCount:e[6],sealedRowCount:e[7],sourceIdentityRejectionCount:e[8],supportProfileId:e[9],generationId:e[10],supportEpoch:e[11],particleCount:e[12],reactionCount:e[13],privateLookupBuildCount:e[14],overflowCount:e[15],ruleIndexPairLookupCount:e[16],ruleIndexPairMissCount:e[17],ruleIndexRuleVisitCount:e[18],fullRuleScanRuleVisitCount:e[19],maximumDisplacementBits:e[20],displacementCertificateStatusBits:e[21],authorityActiveCount:e[22],currentActiveCount:e[23],exactCellTreeNodeVisitCount:e[24],exactCellTreeLeafVisitCount:e[25],exactCellTreeMemberVisitCount:e[26]}),q.sourceDispatchCount!==x||q.directoryAdmissionCount!==x||q.directoryRejectionCount!==0||q.malformedTraversalCount!==0||q.proposalCount>x||q.sealedRowCount!==x||q.sourceIdentityRejectionCount!==0||q.supportProfileId!==65538||q.generationId!==R.generationId||q.supportEpoch!==R.epochIdentity.supportEpoch||q.particleCount!==x||q.reactionCount!==S||q.privateLookupBuildCount!==0||q.overflowCount!==0||q.displacementCertificateStatusBits!==Re)throw ht(U,ue),Error(`Canonical reaction discovery GPU completion evidence was missing or rejected: ${JSON.stringify({expectedGenerationId:R.generationId,expectedSupportEpoch:R.epochIdentity.supportEpoch,expectedReactionCount:S})} ${JSON.stringify(q)}`)}let Oe=Nt({authentication:R,proposalBuffer:r,evidenceBuffer:a,observedEvidence:q,byteLength:V,capacityByteLength:U.proposalCapacityBytes}),ke=ae(R,Oe),Ae=!1,Me=null,Le=()=>!1,Ve=()=>Ae?!1:(Ae=!0,Me&&(Me.releaseRequested=!0),Me?.activationObservationInFlight===!0||Me?.sourceReadCount>0?!0:ht(U,ue)),He={schema:je,status:`schroeder-spatial-reaction-discovery-proposal-submitted`,ready:!0,backend:`webgpu`,consumerId:Pe,supportProfileId:s,particleCount:x,reactionCount:S,maximumContactRadiusM:k,reactionDormancy:I?Object.freeze({schema:`ulg.schroeder-reaction-dormancy.v1`,predicate:`halo-co-reactant-and-activation-temperature`,exact:!0,cellEdgeFloorM:I.cellEdgeFloorM,cells:I.cells,countBuffer:I.countBuffer,dormantBuffer:I.dormantBuffer,activeIndicesBuffer:I.activeIndicesBuffer,indirectDispatchBuffer:I.indirectDispatchBuffer,indirectDispatchOffset:I.indirectDispatchOffset??16}):null,generation:t,generationId:R.generationId,epochIdentity:R.epochIdentity,sourcePositionAuthority:`exact-canonical-generation-source-state-buffer`,sourceCurrentStateAuthority:A===N?`same-buffer-as-canonical-position-authority`:`same-device-current-state-with-canonical-position-authority`,sourceThermalAuthority:`same-device-current-thermo-buffer`,positionAuthorityIdentityExact:!0,activationValidation:`post-thermal-proposal-filtered-and-revalidated-before-mutation`,proposalSelection:`post-thermal-nearest-phase-temperature-material-contact-then-partner-then-reaction`,displacementCertification:`gpu-parallel-e-star-to-current-state-maximum-displacement-and-active-mask-equality`,displacementCertificateBuffer:g,displacementCertificateStorage:`traversal-evidence-words-20-through-23`,sourceCurrentStateBuffer:A,sourceThermoBuffer:P,sourceMechanicsBuffer:F,proposalBuffer:r,proposalBufferByteLength:V,proposalBufferCapacityByteLength:U.proposalCapacityBytes,proposalRowLayout:Fe,proposalRowStrideFloats:4,reactionRecordBuffer:n,reactionTable:l,reactionTableFingerprint:w,reactionDiscoveryPayloadFingerprint:O,reactionRuleIndex:T,reactionRecordPrefixByteLength:C.byteLength,reactionRecordUploadByteLength:E.byteLength,reactionRecordBufferOwned:!1,reactionRecordBufferOwnership:f?`borrowed-caller-buffer`:`per-device-canonical-generation-arena-cache`,reactionRecordBufferCapacityByteLength:f?Number(f.size)||C.byteLength:U.reactionRecordCapacityBytes,evidenceBuffer:a,evidenceBufferByteLength:i.byteLength,directoryBuffer:B,exactNearCellTree:se.tree,exactNearCellTreeBuffer:ce,directoryAbiVersion:z.directoryAbiVersion,exactNearCellTreeTraversal:z.exactNearCellTreeTraversal,expectationBuffer:_,positionAuthorityStateBuffer:N,expectationBufferByteLength:z.expectationBufferByteLength,evidenceLayout:Ie,observedEvidence:q,evidenceObservationRequested:h===!0,evidenceObservationMode:h===!0?`explicit-compact-diagnostic-observation`:`gpu-resident-seal-unobserved`,evidenceObservationReadbackByteLength:h===!0?27*Uint32Array.BYTES_PER_ELEMENT:0,activationObservationRequested:v===!0,activationObservationMode:v===!0?`deferred-schedule-terminal-four-byte-map`:`not-requested`,activationObservationReadbackByteLength:v===!0?ze:0,activationObservationPredicateRevision:u?Ne:`canonical-reaction-exact-current-state-v1`,activationObservationProducerRoute:`canonical-schroeder`,activationObservationSampleStage:u?`canonical-post-thermal-pre-reaction-motion-envelope`:`canonical-post-thermal-pre-reaction-exact-current-state`,activationObservationNodeDomain:u?`fixed-phase-carrier-slot`:`primary-carrier-particle`,reactionMotionEnvelope:u,activationMotionEnvelopeEnabled:!!u,activationMotionBoundsDispatchCount:+!!u,activationMotionWatchDispatchCount:+!!u,authentication:R,gpuEvidence:Oe,receipt:ke,bufferOwnership:`per-device-canonical-generation-arena-cache`,spatialArenaIndex:U.arenaIndex,arenaAcquisitionOrdinal:ue.acquisitionOrdinal,bufferCreationCount:le.bufferCreationCount,arenaTotalBufferCreationCount:U.totalBufferCreationCount,arenaWarmReuse:le.bufferCreationCount===0,traversalCount:1,displacementCertificateDispatchCount:1,displacementCertificateWorkgroupCount:H,displacementCertificateReductionStrategy:`particle-parallel-atomic-u32-max-and-topology-reduction`,sealDispatchCount:1,directoryBuildCount:0,privateLookupBuildCount:0,fixedCandidateBuildCount:0,exhaustiveTraversalCount:0,candidateBudget:null,candidateMaterialization:`one-deterministic-best-row-per-source`,fallbackObserved:!1,fullReadbackPerformed:!1,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,...re({scope:`schroeder-spatial-reaction-discovery-proposal`,mapAsyncCount:+(h===!0),readbackBytes:h===!0?i.byteLength:0}),readbackMode:`no-full-readback`,cleanupTemporaryBuffersAfterSubmittedWork:Le,destroy:Ve,get released(){return Ae}};return Me={proposal:He,device:e,generation:t,directoryAbiVersion:z.directoryAbiVersion,directoryBuffer:B,exactNearCellTree:se.tree,exactNearCellTreeBuffer:ce,expectationBuffer:_,positionAuthorityStateBuffer:N,sourceCurrentStateBuffer:A,sourceThermoBuffer:P,sourceMechanicsBuffer:F,displacementCertificateBuffer:g,reactionTable:l,reactionCount:S,reactionRecords:C,reactionTableFingerprint:w,reactionDiscoveryPayloadFingerprint:O,reactionRuleIndex:T,reactionRecordBuffer:n,reactionMotionEnvelope:u,receipt:ke,arenaEntry:U,arenaLease:ue,activationObservationWordBuffer:c,activationObservationReadbackBuffer:d,activationObservationConsumed:!1,activationObservationInFlight:!1,sourceReadCount:0,releaseRequested:!1,activationObservationDeviceTerminalSignal:v===!0?qe(e):null},Ue.set(He,Me),Object.freeze(He)}catch(e){throw ht(U,ue),e}}function Ft(e,t,n){if(!n||n!==e.device)throw Ye(`reaction activation observation buffers do not match the proposal device`,TypeError);let r,i;try{r=yt(e.reactionTable,{requireExactPrefixMirror:!0}),K(r.combined,r.reactionCount,`reactionTable`),i=g(r.combined,`reaction-table-combined-records-v2`)}catch(e){throw Ye(e,TypeError)}if(e.proposal!==t||e.generation!==t.generation||e.directoryAbiVersion!==t.directoryAbiVersion||e.reactionTable!==t.reactionTable||r.reactionCount!==e.reactionCount||r.reactionCount!==t.reactionCount||r.combined!==e.reactionRecords||e.reactionTableFingerprint!==t.reactionTableFingerprint||i!==t.reactionTableFingerprint||e.sourceCurrentStateBuffer!==t.sourceCurrentStateBuffer||e.sourceThermoBuffer!==t.sourceThermoBuffer||e.sourceMechanicsBuffer!==t.sourceMechanicsBuffer||e.reactionMotionEnvelope!==t.reactionMotionEnvelope||e.reactionMotionEnvelope!=null&&!q(e.reactionMotionEnvelope)||e.receipt!==t.receipt||!R(t.receipt)||!e.activationObservationWordBuffer||!e.activationObservationReadbackBuffer||e.activationObservationWordBuffer!==e.arenaEntry?.activationObservationWordBuffer||e.activationObservationReadbackBuffer!==e.arenaEntry?.activationObservationReadbackBuffer||!x(e.activationObservationWordBuffer,n)||!x(e.activationObservationReadbackBuffer,n)||e.activationObservationWordBuffer.size!==Be||e.activationObservationReadbackBuffer.size!==ze||t.activationObservationReadbackByteLength!==ze)throw Ye(`reaction activation observation proposal failed immutable authenticity`,TypeError);return!0}async function It(e,{device:t=null}={}){let n=0;try{let r=Ue.get(e);if(!r||r.proposal!==e||e?.schema!==`peercompute.ulg.schroeder-spatial-reaction-discovery-proposal.v1`||e.ready!==!0||e.released===!0)throw Ye(`reaction activation observation requires a live authentic proposal`,TypeError);if(e.activationObservationRequested!==!0)throw Ye(`reaction activation observation was not requested`,TypeError);if(r.activationObservationConsumed===!0)throw Ye(`reaction activation observation was already consumed`);if(!r.arenaEntry||r.arenaEntry.inUse!==!0||r.arenaEntry.lease!==r.arenaLease||r.arenaEntry.activationObservationLease!==r.arenaLease)throw Ye(`reaction activation observation lost its authenticated arena lease`,TypeError);let i=t||b(r.activationObservationReadbackBuffer);Ft(r,e,i);let a=r.activationObservationReadbackBuffer;r.activationObservationConsumed=!0,r.activationObservationInFlight=!0;let o=!1,s;try{if(n=1,r.activationObservationDeviceTerminalSignal?.observed)throw Error(`reaction activation observation aborted because the WebGPU device was lost`);let e=Promise.resolve(a.mapAsync(Ke.READ));if(e.catch(()=>{}),(r.activationObservationDeviceTerminalSignal?.promise?await Promise.race([e.then(()=>`mapped`),r.activationObservationDeviceTerminalSignal.promise]):await e.then(()=>`mapped`))!==`mapped`)throw Error(`reaction activation observation aborted because the WebGPU device was lost while MAP_READ was pending`);o=!0;let t=a.getMappedRange(0,ze);if(!t||typeof t.byteLength!=`number`||t.byteLength!==ze)throw Ye(`reaction activation observation returned a malformed mapped range`,RangeError);s=new Uint32Array(t,0,1)[0]}finally{try{o&&a.unmap()}finally{r.activationObservationInFlight=!1,gt(r)}}Ft(r,e,i);let c=s===0;if(!c&&(!Number.isSafeInteger(s)||s<1||s>e.particleCount+1))throw Ye(`reaction activation observation word exceeded its authenticated source domain`,RangeError);let l=c?null:s-1;if(!c&&e.reactionMotionEnvelope?.thermalPhaseEvolutionEnabled===!0&&l!==e.particleCount)throw Ye(`thermal/phase-latched reaction activation observation did not trigger every fixed carrier slot`);let u=c?4294967295:l;return Object.freeze({schema:Me,status:c?`reaction-activation-observation-uncertain`:`reaction-activation-observation-ready`,predicateRevision:e.activationObservationPredicateRevision,producerRoute:e.activationObservationProducerRoute,sampleStage:e.activationObservationSampleStage,nodeDomain:e.activationObservationNodeDomain,motionEnvelope:e.reactionMotionEnvelope,shadowOnly:!0,routingAuthority:!1,observationSucceeded:!c,triggered:c||l>0,triggeredSourceCount:l,uncertainty:c,rawEvidenceWord:u,particleCount:e.particleCount,reactionCount:e.reactionCount,reactionTableFingerprint:e.reactionTableFingerprint,mapAsyncCount:1,readbackByteLength:ze,fullParticleReadbackPerformed:!1})}catch(e){throw Je(e,n)}}Object.freeze({EMPTY:0,SURVIVOR:1,PRODUCT:2});function Lt(e,{productCapacity:t}={}){if(P(e),!Number.isSafeInteger(t)||t<1||t>4294967295)throw RangeError(`Exact routing product capacity must be a positive u32`);let n=8+e.wordCount,r=16+2*n,i=n,a=r+t*i;if(!Number.isSafeInteger(a)||a>4294967295)throw RangeError(`Exact routing layout overflow`);return Object.freeze({recordWords:a,headerWords:16,endpointOffsetWords:16,endpointStrideWords:n,endpointCount:2,residualOffsetWords:r,residualStrideWords:i,productCapacity:t,massWordCount:e.wordCount})}function Rt(e){return P(e),I(e)+`
struct ExactRoutingParams {
  particle_count: u32, source_record_words: u32, route_record_words: u32, product_capacity: u32,
  caloric_offset: u32, energy_offset: u32, species_offset: u32, species_term_offset: u32,
  species_term_stride: u32, reaction_count: u32, reserved0: u32, reserved1: u32,
  reserved2: u32, reserved3: u32, reserved4: u32, reserved5: u32
}
@group(0) @binding(0) var<storage, read> rt_source: array<u32>;
@group(0) @binding(1) var<storage, read> rt_order: array<u32>;
@group(0) @binding(2) var<storage, read_write> rt_output: array<u32>;
@group(0) @binding(3) var<uniform> rt_params: ExactRoutingParams;
const RT_INVALID: u32 = ${F.INVALID_RATIO}u;
fn rt_mass(at: u32) -> ExactMass {
  var value = ExactMass();
  for (var i = 0u; i < EM_WORDS; i++) { value.words[i] = rt_source[at + i]; }
  return value;
}
fn rt_store_mass(at: u32, value: ExactMass) {
  for (var i = 0u; i < EM_WORDS; i++) { rt_output[at + i] = value.words[i]; }
}
fn rt_product(at: u32, local: u32) -> u32 { return at + 12u + 7u * EM_WORDS + local * (4u + 3u * EM_WORDS); }
fn rt_term(at: u32, ordinal: u32) -> u32 {
  return at + rt_params.species_offset + rt_params.species_term_offset + ordinal * rt_params.species_term_stride;
}
fn rt_same(a: ExactMass, b: ExactMass) -> bool { return em_compare(a, b) == 0; }
fn rt_range(offset: u32, count: u32) -> bool {
  return offset <= rt_params.source_record_words && count <= rt_params.source_record_words - offset;
}

@compute @workgroup_size(1)
fn prepare_exact_reaction_endpoint_routes(@builtin(global_invocation_id) id: vec3<u32>) {
  let pair = id.x;
  if (pair >= rt_params.particle_count || rt_params.route_record_words < 16u
      || pair >= arrayLength(&rt_output) / rt_params.route_record_words) { return; }
  let out = pair * rt_params.route_record_words;
  // Clear independently of allocation/reuse policy. Failure never exposes a
  // partial pair, and inactive rows remain entirely zero.
  for (var i = 0u; i < rt_params.route_record_words; i++) { rt_output[out + i] = 0u; }
  let row_stride = 8u + EM_WORDS;
  let wide_stride = 3u * EM_WORDS + 28u;
  if (rt_params.source_record_words < 12u || rt_params.product_capacity == 0u
      || pair >= arrayLength(&rt_source) / rt_params.source_record_words
      || rt_params.product_capacity > (rt_params.route_record_words - 16u) / row_stride
      || rt_params.route_record_words != 16u + (rt_params.product_capacity + 2u) * row_stride
      || rt_params.species_term_offset != 16u + 2u * wide_stride
      || rt_params.species_term_stride != 16u + 3u * EM_WORDS + 4u * wide_stride
      || !rt_range(rt_params.caloric_offset, 16u) || !rt_range(rt_params.energy_offset, 8u)
      || !rt_range(rt_params.species_offset, 16u)
      || (rt_params.reserved0 | rt_params.reserved1 | rt_params.reserved2
        | rt_params.reserved3 | rt_params.reserved4 | rt_params.reserved5) != 0u) {
    rt_output[out + 1u] = RT_INVALID; return;
  }
  let src = pair * rt_params.source_record_words;
  // A zero-cap/infeasible debit choice can retain diagnostic identities and
  // original remainders. Its original selection marker, not payload zeroing,
  // distinguishes an inactive pair from a selected pair whose later solve failed.
  if (rt_source[src] == 0u && rt_source[src + 1u] == 0u) { return; }
  let caloric = src + rt_params.caloric_offset;
  let energy = src + rt_params.energy_offset;
  let species = src + rt_params.species_offset;
  let source_error = rt_source[src + 1u] | rt_source[caloric + 1u]
    | rt_source[energy + 1u] | rt_source[species + 1u];
  if (source_error != 0u || rt_source[src] != 1u || rt_source[caloric] != 1u
      || rt_source[energy] != 1u || rt_source[species] != 1u || rt_source[src + 11u] != 0u) {
    rt_output[out + 1u] = select(RT_INVALID, source_error, source_error != 0u); return;
  }
  let donor_a = rt_source[src + 2u]; let donor_b = rt_source[src + 3u];
  let peer = max(donor_a, donor_b); let reaction = rt_source[src + 4u];
  let count = rt_source[src + 5u]; let order_stride = rt_params.product_capacity + 1u;
  if (donor_a == donor_b || min(donor_a, donor_b) != pair || peer >= rt_params.particle_count
      || reaction >= rt_params.reaction_count || reaction >= arrayLength(&rt_order) / order_stride
      || count == 0u || count > rt_params.product_capacity
      || rt_source[species + 2u] != count + 2u
      || rt_source[species + 7u] != rt_params.product_capacity + 2u
      || !rt_range(12u, 7u * EM_WORDS + count * (4u + 3u * EM_WORDS))
      || rt_params.species_term_offset > rt_params.source_record_words - rt_params.species_offset
      || count + 2u > (rt_params.source_record_words - rt_params.species_offset - rt_params.species_term_offset)
        / rt_params.species_term_stride) {
    rt_output[out + 1u] = RT_INVALID; return;
  }
  let order = reaction * order_stride;
  if (rt_order[order] != count) { rt_output[out + 1u] = RT_INVALID; return; }
  for (var i = 0u; i < rt_params.product_capacity; i++) {
    let ordinal = rt_order[order + 1u + i];
    if (i >= count) {
      if (ordinal != 0xffffffffu) { rt_output[out + 1u] = RT_INVALID; return; }
    } else {
      if (ordinal >= count) { rt_output[out + 1u] = RT_INVALID; return; }
      for (var j = 0u; j < i; j++) {
        if (ordinal == rt_order[order + 1u + j]) { rt_output[out + 1u] = RT_INVALID; return; }
      }
    }
  }
  let total = rt_mass(src + 12u);
  var error = 0u;
  var debit_sum = ExactMass();
  var available_sum = ExactMass();
  var endpoint_mass = array<ExactMass, 2>();
  var endpoint_kind = array<u32, 2>(0u, 0u);
  var endpoint_ordinal = array<u32, 2>(0xffffffffu, 0xffffffffu);
  var free_mask = 0u; var direct_mask = 0u;
  for (var donor = 0u; donor < 2u; donor++) {
    let term = rt_term(src, donor); let row = rt_source[src + 2u + donor];
    let slot = select(1u, 0u, row == pair);
    let debit = rt_mass(src + 12u + (donor + 1u) * EM_WORDS);
    let survivor = rt_mass(src + 12u + (donor + 3u) * EM_WORDS);
    let available = em_add(debit, survivor); let sum = em_add(debit_sum, debit);
    let combined_available = em_add(available_sum, available.value); available_sum = combined_available.value;
    error |= available.error | sum.error | combined_available.error | rt_source[term + 12u]; debit_sum = sum.value;
    if (em_zero(debit) || rt_source[term] != 1u || rt_source[term + 2u] == 0u
        || rt_source[term + 7u] != row || rt_source[term + 4u] != 1u
        || rt_source[term + 13u] != select(1u, 0u, em_zero(survivor))
        || !rt_same(rt_mass(term + 16u), debit)
        || !rt_same(rt_mass(term + 16u + EM_WORDS), available.value)
        || !rt_same(rt_mass(term + 16u + 2u * EM_WORDS), survivor)) { error |= RT_INVALID; }
    if (em_zero(survivor)) { free_mask |= 1u << slot; }
    else { endpoint_mass[slot] = survivor; endpoint_kind[slot] = 1u; endpoint_ordinal[slot] = donor; }
  }
  if (em_zero(total) || !rt_same(total, debit_sum)) { error |= RT_INVALID; }
  var product_sum = ExactMass();
  for (var local = 0u; local < count; local++) {
    let product = rt_product(src, local); let term = rt_term(src, local + 2u);
    let mass = rt_mass(product + 4u);
    let provenance_sum = em_add(rt_mass(product + 4u + EM_WORDS), rt_mass(product + 4u + 2u * EM_WORDS));
    let sum = em_add(product_sum, mass); product_sum = sum.value;
    error |= sum.error | provenance_sum.error | rt_source[product + 3u] | rt_source[term + 12u];
    if (rt_source[term] != 2u || rt_source[term + 1u] != rt_source[product]
        || rt_source[term + 2u] != rt_source[product + 1u] || rt_source[term + 2u] == 0u
        || rt_source[term + 3u] != rt_source[product + 2u]
        || rt_source[term + 7u] != 0xffffffffu || rt_source[term + 13u] != 0u
        || rt_source[term + 4u] != select(1u, 0u, em_zero(mass))
        || !rt_same(rt_mass(term + 16u), mass) || !rt_same(provenance_sum.value, mass)
        || !em_zero(rt_mass(term + 16u + EM_WORDS)) || !em_zero(rt_mass(term + 16u + 2u * EM_WORDS))) {
      error |= RT_INVALID;
    }
    for (var previous = 0u; previous < local; previous++) {
      if (rt_source[rt_product(src, previous)] == rt_source[product]) { error |= RT_INVALID; }
    }
  }
  if (!rt_same(total, product_sum)) { error |= RT_INVALID; }
  var next_choice = 0u;
  for (var slot = 0u; slot < 2u; slot++) {
    if ((free_mask & (1u << slot)) == 0u) { continue; }
    if (count == 1u && free_mask == 3u) {
      let donor = select(1u, 0u, (slot == 0u && donor_a == pair) || (slot == 1u && donor_a == peer));
      endpoint_mass[slot] = rt_mass(src + 12u + (donor + 1u) * EM_WORDS);
      endpoint_kind[slot] = 2u; endpoint_ordinal[slot] = 2u; direct_mask |= 1u << slot;
    } else {
      loop {
        if (next_choice >= count) { break; }
        let local = rt_order[order + 1u + next_choice]; next_choice++;
        let mass = rt_mass(rt_product(src, local) + 4u);
        if (em_zero(mass)) { continue; }
        endpoint_mass[slot] = mass; endpoint_kind[slot] = 2u;
        endpoint_ordinal[slot] = local + 2u; direct_mask |= 1u << slot; break;
      }
    }
  }
  // Validate every debit before storing either endpoint or any fragment.
  let endpoint_sum = em_add(endpoint_mass[0u], endpoint_mass[1u]);
  var routed_sum = endpoint_sum.value; error |= endpoint_sum.error;
  for (var local = 0u; local < count; local++) {
    var direct = ExactMass();
    for (var slot = 0u; slot < 2u; slot++) {
      if (endpoint_kind[slot] == 2u && endpoint_ordinal[slot] == local + 2u) {
        let sum = em_add(direct, endpoint_mass[slot]); direct = sum.value; error |= sum.error;
      }
    }
    let mass = rt_mass(rt_product(src, local) + 4u);
    let residual = em_subtract(mass, direct); let restored = em_add(direct, residual.value);
    let combined_routed = em_add(routed_sum, residual.value); routed_sum = combined_routed.value;
    error |= residual.error | restored.error | combined_routed.error;
    if (!rt_same(restored.value, mass)) { error |= RT_INVALID; }
  }
  if (!rt_same(routed_sum, available_sum)) { error |= RT_INVALID; }
  if (error != 0u) { rt_output[out + 1u] = error; return; }
  for (var slot = 0u; slot < 2u; slot++) {
    let dest = out + 16u + slot * row_stride;
    rt_output[dest] = endpoint_kind[slot]; rt_output[dest + 1u] = select(pair, peer, slot == 1u);
    rt_output[dest + 2u] = pair; rt_output[dest + 3u] = endpoint_ordinal[slot];
    rt_output[dest + 4u] = 0xffffffffu;
    if (endpoint_kind[slot] != 0u) {
      let term = rt_term(src, endpoint_ordinal[slot]);
      rt_output[dest + 4u] = rt_source[term + 1u]; rt_output[dest + 5u] = rt_source[term + 2u];
      rt_output[dest + 6u] = 1u; rt_store_mass(dest + 8u, endpoint_mass[slot]);
    }
  }
  for (var local = 0u; local < count; local++) {
    var direct = ExactMass();
    for (var slot = 0u; slot < 2u; slot++) {
      if (endpoint_kind[slot] == 2u && endpoint_ordinal[slot] == local + 2u) {
        direct = em_add(direct, endpoint_mass[slot]).value;
      }
    }
    let term = rt_term(src, local + 2u);
    let residual = em_subtract(rt_mass(rt_product(src, local) + 4u), direct).value;
    let dest = out + 16u + (2u + local) * row_stride;
    rt_output[dest] = pair; rt_output[dest + 1u] = local + 2u;
    rt_output[dest + 2u] = rt_source[term + 1u]; rt_output[dest + 3u] = rt_source[term + 2u];
    rt_output[dest + 4u] = select(1u, 0u, em_zero(residual)); rt_store_mass(dest + 8u, residual);
  }
  rt_output[out + 2u] = pair; rt_output[out + 3u] = peer; rt_output[out + 4u] = reaction;
  rt_output[out + 5u] = count; rt_output[out + 6u] = free_mask; rt_output[out + 7u] = direct_mask;
  // PREPARED follows the complete partition. Header[8] stays zero even when
  // exact species residuals are nonzero; routing never spends a tolerance.
  rt_output[out] = 1u;
}
`}const zt=`peercompute.ulg.exact-reaction-routing-candidate.v1`,Bt=new WeakMap,Vt=new WeakMap;function Ht(e){let t=Vt.get(e);if(t)return t;t={lost:!1,owners:new Set},Vt.set(e,t);try{let n=e.lost;n?.then&&Promise.resolve(n).then(()=>{t.lost=!0;for(let e of[...t.owners])e();t.owners.clear()},()=>{})}catch{}return t}async function Ut({selection:e,expected:t}={}){let n=ne(e,t),{result:r,source:i,compiled:o}=n.view,s=i.device,c=r.format,u,d=Object.freeze({...Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(t)).map(([e,t])=>[e,t.value])),device:s,sourceSelection:r,particleCount:i.particleCount,format:c,reactionTable:n.view.reactionTable,thermalMaterialTable:n.view.thermalMaterialTable,reactionDiscoveryProposal:n.view.reactionDiscoveryProposal,sourceSphUpload:i.sourceSphUpload,sourceMlsUpload:i.sourceMlsUpload,sphParticleUpload:i.sourceSphUpload,mlsMpmParticleUpload:i.sourceMlsUpload,transaction:i.transaction,generation:i.generation,dtSeconds:i.dtSeconds,encodedDtBits:i.encodedDtBits,stateBuffer:i.stateBuffer,thermoBuffer:i.thermoBuffer,mechanicsBuffer:i.mechanicsBuffer,sourceStateBuffer:i.stateBuffer,sourceThermoBuffer:i.thermoBuffer,sourceMechanicsBuffer:i.mechanicsBuffer}),f=Ht(s),p=new Set,h=new Set,g=new Set,_=e=>{if(h.delete(e)&&!h.size){for(let e of g)e();g.clear()}},v=()=>!h.size||f.lost?Promise.resolve():new Promise(e=>g.add(e)),b,x=!1,S=!1,C=!1,w=null,D=()=>{if(w)return w;x=!0;let e=()=>{C=!0;let e=[];for(let t of p)try{t.destroy(),p.delete(t)}catch(t){e.push(t)}if(e.length)throw AggregateError(e,`Exact reaction routing cleanup failed`)};return w=v().then(()=>S&&!C&&!f.lost?k(s,e):Promise.resolve().then(()=>(e(),!f.lost))).then(async e=>{let t=await n.release();return b&&Bt.delete(b),f.owners.delete(O),e&&t&&!f.lost}).catch(e=>{throw w=null,e}),w},O=()=>{for(let e of[...h])e.retireAfterLoss();D().catch(()=>{})},A=()=>{if(f.lost||(n.validate(),f.lost))throw TypeError(`Exact reaction routing device was lost`);return!0},j=()=>{if(x||(A(),x))throw TypeError(`Exact reaction routing candidate was released`);return!0};try{n.validate();let e=a({reactionCount:n.view.reactionTable.reactionCount,atomTermCount:n.view.reactionTable.atomTermCount,staticBlockerFlags:m(n.view.reactionTable)});n.validate(),u=Object.freeze({schema:`peercompute.ulg.exact-reaction-original-default-policy.v1`,reactionTable:n.view.reactionTable,atomToleranceBits:e[l.atomResidualToleranceMol],chargeToleranceBits:e[l.chargeResidualToleranceMol],staticBlockerFlags:e[l.staticBlockerFlags],gateCompleted:!1,get paramsWords(){return e.slice()}});let t=Lt(c,{productCapacity:r.caloricProductCapacity}),i=1+t.productCapacity,g=new Uint32Array(o.length*i).fill(4294967295);o.forEach((e,t)=>{let n=e.products.map((e,t)=>({ordinal:t,gas:e.targetPhase===3}));n.sort((e,t)=>Number(e.gas)-Number(t.gas)||e.ordinal-t.ordinal),g[t*i]=n.length,g.set(n.map(e=>e.ordinal),t*i+1)});let v=new Uint32Array([r.particleCount,r.recordWords,t.recordWords,t.productCapacity,r.caloricOffsetWords,r.productEnergyOffsetWords,r.speciesOffsetWords,r.speciesLayout.termOffsetWords,r.speciesLayout.termStrideWords,o.length,0,0,0,0,0,0]),x=(e,t,n)=>{let r=n&128?s.limits.maxStorageBufferBindingSize:s.limits.maxUniformBufferBindingSize;if(!Number.isSafeInteger(t)||t<4||t%4||t>Math.min(s.limits.maxBufferSize,r))throw RangeError(`${e} exceeds device capacity`);let i=s.createBuffer({label:e,size:t,usage:n});return p.add(i),y(i,s),i};if(r.particleCount>s.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Exact reaction routing exceeds dispatch capacity`);let C=r.particleCount*t.recordWords*4,w=x(`ulg-exact-reaction-routing`,C,140),M=x(`ulg-exact-reaction-routing-order`,g.byteLength,136),N=x(`ulg-exact-reaction-routing-params`,v.byteLength,72),ee=await T(s,{label:`ulg-exact-reaction-endpoint-routing`,cacheKey:`${zt}-${c.wordCount}-${c.quantumExponent}`,code:Rt(c),entryPoint:`prepare_exact_reaction_endpoint_routes`,bindings:[E(0,`read-only-storage`),E(1,`read-only-storage`),E(2,`storage`),E(3,`uniform`)]});if(!ee.pipeline)throw ee.error??Error(`Exact reaction routing pipeline unavailable`);j(),s.queue.writeBuffer(M,0,g),s.queue.writeBuffer(N,0,v);let P=s.createBindGroup({layout:ee.bindGroupLayout,entries:[r.outputBuffer,M,w,N].map((e,t)=>({binding:t,resource:{buffer:e}}))}),F=s.createCommandEncoder();F.clearBuffer(w);let I=F.beginComputePass();I.setPipeline(ee.pipeline),I.setBindGroup(0,P),I.dispatchWorkgroups(r.particleCount),I.end();let ne=F.finish();j(),S=!0,s.queue.submit([ne]);let re=await te({parent:n,routingBuffer:w,routingLayout:t,allocate:x,validate:j,markSubmitted:()=>{S=!0}});b=Object.freeze({schema:zt,status:`webgpu-exact-reaction-routing-candidate`,outputBuffer:w,outputByteLength:C,particleCount:r.particleCount,format:c,layout:t,sourceSelection:r,physicalOutput:re,physicalPublicationAdmitted:!1,release:D});let L=Object.freeze({result:b,source:n.view,strictGatePolicy:u});return Bt.set(b,{result:b,parent:n,validate:j,originalExpected:d,acquireRead:()=>{j();let e=!1,t=null,r={retireAfterLoss(){e=!0,t??=Promise.resolve(!1),_(r)}};h.add(r);let i=()=>{if(e||(A(),e))throw TypeError(`Exact reaction routing read was released`);return L};return Object.freeze({view:L,validate:i,markDerivedBuffers(e,t){i(),n.markDerivedBuffers(e,t),i()},release(){return t||(e=!0,t=f.lost?Promise.resolve().then(()=>(_(r),!1)):k(s,()=>_(r)).then(e=>e&&!f.lost),t)},get released(){return e||f.lost}})}}),f.owners.add(O),b}catch(e){throw e.exactReactionRoutingCleanupCompletion=D(),e}}function Wt(e,{device:t}={}){let n=Bt.get(e);if(!n||n.parent.view.source.device!==t)throw TypeError(`Original exact reaction routing candidate required`);return n.validate(),Object.freeze({result:e,source:n.parent.view})}function Gt(e,t={}){let n=Bt.get(e);if(!n)throw TypeError(`Original exact reaction routing candidate required`);let r=Object.getOwnPropertyDescriptors(t);if(!Object.hasOwn(r.device??{},`value`)||r.device.value!==n.originalExpected.device)throw TypeError(`Exact reaction routing read requires the original device`);for(let e of Reflect.ownKeys(r)){let t=r[e];if(!Object.hasOwn(n.originalExpected,e)||!Object.hasOwn(t,`value`)||!Object.is(t.value,n.originalExpected[e]))throw TypeError(`Exact reaction routing read changed original ${String(e)}`)}return n.acquireRead()}var Kt=e({SCHROEDER_SPATIAL_REACTION_PLACEMENT_SOURCE_FAMILY_ID:()=>tn,SCHROEDER_SPATIAL_REACTION_PLACEMENT_STAGE_ID:()=>en,ULG_SCHROEDER_SPATIAL_REACTION_PLACEMENT_LIVENESS_SCHEMA:()=>rn,ULG_SCHROEDER_SPATIAL_REACTION_PLACEMENT_POSITION_EPOCH_FLOOR_RECEIPT_SCHEMA:()=>nn,ULG_SCHROEDER_SPATIAL_REACTION_PLACEMENT_SOURCE_FAMILY_SCHEMA:()=>qt,ULG_SPH_REACTION_RESOLVE_POSITION_INVARIANT_CERTIFICATE_SCHEMA:()=>$t,ULG_SPH_REACTION_WARM_ARENA_LEASE_SCHEMA:()=>on,ULG_SPH_REACTION_WARM_ARENA_SCHEMA:()=>an,acquireSchroederSpatialReactionPlacementDestinationRead:()=>cr,acquireSphReactionWarmArenaWebGpu:()=>Nn,acquireSphReactionWarmArenaWithBackpressureWebGpu:()=>Pn,createSchroederSpatialReactionPlacementMassInventory:()=>ur,createSchroederSpatialReactionPlacementProductHistory:()=>dr,createSphReactionResolvePositionInvariantCertificate:()=>Xn,finalizeSchroederSpatialReactionPlacementPositionEpochFloor:()=>nr,isSchroederSpatialReactionPlacementSourceFamily:()=>Qn,releaseSchroederSpatialReactionPlacementDestinationRead:()=>fr,releaseSchroederSpatialReactionPlacementSourceFamilyAfterQueue:()=>mr,releaseSchroederSpatialReactionPlacementTransferredDestinationOwnershipAfterQueue:()=>zn,releaseSchroederSpatialReactionPlacementTransferredDestinationOwnershipQueueOrdered:()=>Bn,releaseSphReactionWarmArenaAfterQueue:()=>Vn,resolveSchroederSpatialReactionPlacementDestinationRead:()=>lr,resolveSchroederSpatialReactionPlacementExactSource:()=>er,resolveSchroederSpatialReactionPlacementSourceFamily:()=>$n,resolveSphReactionWarmArenaLease:()=>In,runSchroederSpatialReactionPlacementEpochWebGpu:()=>hr,schroederSpatialReactionPlacementInventoryLineageMatches:()=>Qt,schroederSpatialReactionPlacementSourceFamilyLiveness:()=>tr,schroederSpatialReactionPlacementTransferredDestinationCleanupClaim:()=>ar,transferSchroederSpatialReactionPlacementDestinationOwnership:()=>ir,validateSchroederSpatialReactionPlacementPositionEpochFloor:()=>rr});const qt=`peercompute.ulg.schroeder-spatial-reaction-placement-source-family.v2`,Jt=O({producerFamily:`schroeder-reaction-placement-source-family`}),Yt=O({producerFamily:`schroeder-reaction-placement-transferred-destination`}),Xt=O({producerFamily:`schroeder-reaction-placement-destination-read`}),Zt=new WeakMap;function Qt(e,t){return!!(e&&t&&Zt.get(t)===e)}const $t=`peercompute.ulg.sph-reaction-resolve-position-invariant-certificate.v1`,en=`post-reaction-pre-placement`,tn=`schroeder-shared-canonical-displaced-post-reaction-pre-placement-x-r`,nn=`peercompute.ulg.schroeder-spatial-reaction-placement-position-epoch-floor-receipt.v1`,rn=`peercompute.ulg.schroeder-spatial-reaction-placement-liveness.v1`,an=`peercompute.ulg.sph-reaction-warm-arena.v1`,on=`peercompute.ulg.sph-reaction-warm-arena-lease.v1`,sn={COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},cn=new WeakSet,ln=new WeakMap,un=new WeakSet,dn=new WeakMap,fn=new WeakMap,pn=new WeakSet,mn=new WeakMap,hn=new WeakMap,gn=new WeakMap,_n=new WeakMap;function X(e,t=`CONTRACT`){let n=Error(e);return n.code=`ERR_SCHROEDER_SPATIAL_REACTION_PLACEMENT_EPOCH_${t}`,n}function Z(e,t,{positive:n=!1}={}){if(typeof e!=`number`||!Number.isInteger(e)||e<+!!n||e>4294967295)throw X(`${t} must be an exact ${n?`positive `:``}u32`,`IDENTITY`);return e}function vn(e,t){let n=Z(e,t);if(n===4294967295)throw X(`${t} exhausted the u32 identity space; wrapping would alias a live epoch`,`IDENTITY_EXHAUSTED`);return n+1}function yn(e,t){return Number.isInteger(e)&&e>=0&&e<4294967295&&Number.isInteger(t)&&t===e+1}function Q(e,t,n,r=0){if(!t||b(t)!==e||!x(t,e))throw X(`${n} must be a tagged live buffer on the placement device`,`DEVICE_MISMATCH`);if(r>0&&Number.isFinite(Number(t.size))&&Number(t.size)<r)throw X(`${n} has ${t.size} bytes; ${r} required`,`CAPACITY`);return t}function bn(e,t,n){if(t?.selected!==!0||t?.ready!==!0||t?.execution?.released===!0||t?.releaseScheduled===!0)throw X(`placement epoch requires one live selected ancestor public generation`,`ANCESTOR_GENERATION`);if(t.source?.sourceCount!==n||t.execution?.sourceCount!==n)throw X(`placement particle count does not match the ancestor public generation`,`ANCESTOR_GENERATION`);Z(t.execution?.generationId,`ancestor generationId`,{positive:!0}),Z(t.execution?.storageGeneration,`ancestor storageGeneration`,{positive:!0});for(let e of[`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`])Z(t.execution?.[e],`ancestor ${e}`);Q(e,t.execution?.directoryBuffer,`ancestor public directory`),oe(t,e);let r=t.execution?.exactNearQueryProfile;if(r?.ready!==!0||t.source?.exactNearQueryProfile?.ready!==!0||t.execution?.queryChartId!==r.chartId||t.execution?.queryMinLevel!==r.minLevel||t.execution?.queryMaxLevel!==r.maxLevel||!Object.is(t.execution?.queryBaseGridSpacingM,r.baseGridSpacingM))throw X(`ancestor generation lacks exact authenticated query geometry`,`ANCESTOR_QUERY_GEOMETRY`);return t}function xn(e){return Object.freeze({storageGeneration:Z(e?.storageGeneration,`placement storageGeneration`,{positive:!0}),physicsTick:Z(e?.physicsTick,`placement physicsTick`),physicsSubstep:Z(e?.physicsSubstep,`placement physicsSubstep`),positionEpoch:Z(e?.positionEpoch,`placement positionEpoch`),topologyEpoch:Z(e?.topologyEpoch,`placement topologyEpoch`),chartEpoch:Z(e?.chartEpoch,`placement chartEpoch`),levelEpoch:Z(e?.levelEpoch,`placement levelEpoch`),supportEpoch:Z(e?.supportEpoch,`placement supportEpoch`)})}function Sn(e,t,n){return y(e.createBuffer({label:t,size:Math.max(4,n),usage:sn.STORAGE|sn.COPY_SRC|sn.COPY_DST}),e)}function Cn(e,t,n){let r=e*t*Float32Array.BYTES_PER_ELEMENT;if(!Number.isSafeInteger(r)||r<4)throw X(`${n} capacity is not safely addressable`,`WARM_ARENA_CAPACITY`);return r}function wn(e,t,n){let r=[Number(e?.limits?.maxBufferSize),Number(e?.limits?.maxStorageBufferBindingSize)].filter(e=>Number.isFinite(e)&&e>0),i=r.length>0?Math.min(...r):2**53-1;if(t>i)throw X(`${n} requires ${t} bytes; device limit is ${i}`,`WARM_ARENA_CAPACITY`);return t}function Tn(e){let t=hn.get(e);return t||(t=new Map,hn.set(e,t)),t}function En({particleCapacity:e,productEventCapacity:t,productTermCapacity:n,packedParticleStrideFloats:r,productEventStrideFloats:i,productPlacementSummaryStrideFloats:a}){return[e,t,n,r,i,a].join(`:`)}function $(e,t,n,r,i){let a=y(e.createBuffer({label:n,size:Math.max(4,r),usage:i}),e);return t.push(a),a}function Dn(e,{force:t=!1}={}){if(!e||e.destroyed)return!1;if(e.inFlight&&!e.deviceLost&&!t)throw X(`cannot destroy an in-flight reaction warm arena`,`WARM_ARENA_LEASE`);e.destroyed=!0,e.terminal=!0,e.inFlight=!1,e.phase=`destroyed`;for(let t of e.ownedBuffers)try{t?.destroy?.()}catch{}return e.ownedBuffers.clear(),!0}function On(e,t=null){if(t!=null)return t;try{return e?.queue?.onSubmittedWorkDone?.()??null}catch(e){return Promise.reject(e)}}function kn(e,t,n=()=>{}){return e.deviceLost?Promise.resolve(!1):new Promise(r=>{let i=!1,a=t=>{i||(i=!0,e.retirementWaiters.delete(a),r(t))},o=e=>{i||n(e)};e.retirementWaiters.add(a);try{if(!t||typeof t.then!=`function`){o(Error(`queue completion fence unavailable`));return}Promise.resolve(t).then(e=>{if(e===!1){o(Error(`owner did not confirm retirement`));return}a(!0)},o)}catch(e){o(e)}})}function An(e){for(let t of[...e.retirementWaiters])t(!1);e.retirementWaiters.clear()}function jn(e){let t=t=>{e.deviceLossStatus=`device-loss-observer-error`,e.deviceLossReason=t instanceof Error?t.message:String(t)},n;try{if(n=e.device?.lost,!n||typeof n.then!=`function`){e.deviceLossStatus=`device-loss-promise-unavailable`;return}}catch(e){t(e);return}e.deviceLossStatus=`device-loss-quarantine-armed`,Promise.resolve(n).then(t=>{e.deviceLost=!0,e.terminal=!0,e.deviceLossStatus=`device-loss-quarantined`,e.deviceLossReason=t?.message??String(t||`device lost`),Dn(e,{force:!0}),An(e)},t)}function Mn(e,t,n){let{particleCapacity:r,productEventCapacity:i,productTermCapacity:a,packedParticleStrideFloats:o,productEventStrideFloats:s,productPlacementSummaryStrideFloats:c,capacityKey:l}=t,u=wn(e,Cn(r,o,`packed reaction particle rows`),`packed reaction particle rows`),d=wn(e,Cn(r,f,`reaction state rows`),`reaction state rows`),m=wn(e,Cn(r,h,`reaction thermo rows`),`reaction thermo rows`),g=wn(e,Cn(r,p,`reaction mechanics rows`),`reaction mechanics rows`),_=wn(e,Cn(i,s,`reaction product-event rows`),`reaction product-event rows`),v=wn(e,Cn(a,c,`reaction product-placement summary rows`),`reaction product-placement summary rows`),y=[],b=`ulg-sph-reaction-warm-${l}-slot-${n}`,x=sn.STORAGE|sn.COPY_SRC|sn.COPY_DST;try{let t=Object.freeze({packedSource:$(e,y,`${b}-packed-source`,u,x),packedOutput:$(e,y,`${b}-packed-output`,u,x),fallbackState:$(e,y,`${b}-fallback-state`,d,x),fallbackThermo:$(e,y,`${b}-fallback-thermo`,m,x),fallbackMechanics:$(e,y,`${b}-fallback-mechanics`,g,x),resolvedState:$(e,y,`${b}-resolved-state`,d,x),resolvedThermo:$(e,y,`${b}-resolved-thermo`,m,x),resolvedMechanics:$(e,y,`${b}-resolved-mechanics`,g,x),placedState:$(e,y,`${b}-placed-state`,d,x),placedThermo:$(e,y,`${b}-placed-thermo`,m,x),placedMechanics:$(e,y,`${b}-placed-mechanics`,g,x),productEvent:$(e,y,`${b}-product-event`,_,x),productPlacementSummary:$(e,y,`${b}-product-placement-summary`,v,x),reactionParams:$(e,y,`${b}-reaction-params`,64,sn.UNIFORM|sn.COPY_DST),summaryParams:$(e,y,`${b}-summary-params`,48,sn.UNIFORM|sn.COPY_DST)}),f=Object.freeze({schema:an,status:`sph-reaction-warm-arena-ready`,capacityKey:l,slotIndex:n,particleCapacity:r,productEventCapacity:i,productTermCapacity:a,packedParticleStrideFloats:o,productEventStrideFloats:s,productPlacementSummaryStrideFloats:c,buffers:t}),p={device:e,arena:f,buffers:t,ownedBuffers:new Set(y),bufferCreationCount:y.length,acquisitionCount:0,warmReuseCount:0,leaseOrdinal:0,inFlight:!1,phase:`idle`,terminal:!1,deviceLost:!1,retirementWaiters:new Set,destroyed:!1,deviceLossStatus:`device-loss-quarantine-not-armed`,deviceLossReason:null,releaseFence:null,boundSourceFamily:null,destinationOwnershipTransferred:!1};return gn.set(f,p),jn(p),f}catch(e){for(let e of y.reverse())try{e?.destroy?.()}catch{}throw e}}function Nn({device:e,particleCapacity:t,productEventCapacity:n,productTermCapacity:r,packedParticleStrideFloats:i=52,productEventStrideFloats:a=32,productPlacementSummaryStrideFloats:o=32}={}){if(!e?.createBuffer||!e?.queue?.writeBuffer)throw TypeError(`reaction warm arena acquisition requires a WebGPU-like device`);let s={particleCapacity:Z(t,`reaction warm particleCapacity`,{positive:!0}),productEventCapacity:Z(n,`reaction warm productEventCapacity`,{positive:!0}),productTermCapacity:Z(r,`reaction warm productTermCapacity`,{positive:!0}),packedParticleStrideFloats:Z(i,`reaction warm packedParticleStrideFloats`,{positive:!0}),productEventStrideFloats:Z(a,`reaction warm productEventStrideFloats`,{positive:!0}),productPlacementSummaryStrideFloats:Z(o,`reaction warm productPlacementSummaryStrideFloats`,{positive:!0})};s.capacityKey=En(s);let c=Tn(e),l=c.get(s.capacityKey);l||(l={records:[]},c.set(s.capacityKey,l)),l.records=l.records.filter(e=>!e.destroyed);let u=l.records.find(e=>!e.inFlight&&!e.terminal&&!e.deviceLost&&!e.destroyed)??null,d=0,f=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?10:3;if(u)u.warmReuseCount+=1;else{if(l.records.length>=f){let e=X(`reaction warm arena ${s.capacityKey} is under bounded backpressure`,`WARM_ARENA_BACKPRESSURE`),t=l.records.map(e=>e.releaseFence).filter(e=>e?.then);throw e.retryAfterFence=t.length>0?Promise.any(t.map(e=>Promise.resolve(e).then(e=>{if(e===!0)return!0;throw X(`reaction warm arena release did not confirm reusable ownership`,`WARM_ARENA_BACKPRESSURE_RELEASE`)}))).then(()=>!0,()=>!1):null,e}let t=new Set(l.records.map(e=>e.arena.slotIndex)),n=0;for(;t.has(n);)n+=1;let r=Mn(e,s,n);u=gn.get(r),l.records.push(u),d=u.bufferCreationCount}u.inFlight=!0,u.phase=`leased`,u.acquisitionCount+=1,u.leaseOrdinal+=1,u.releaseFence=null,u.boundSourceFamily=null,u.destinationOwnershipTransferred=!1;let p=Object.freeze({schema:on,status:`sph-reaction-warm-arena-leased`,arena:u.arena,leaseOrdinal:u.leaseOrdinal,bufferCreationCount:d,warmReuse:d===0});return _n.set(p,{record:u,leaseOrdinal:u.leaseOrdinal,releaseScheduled:!1,released:!1}),p}async function Pn(e={}){let t=typeof e.onHostQueueFenceAwait==`function`?e.onHostQueueFenceAwait:null;for(;;)try{return Nn(e)}catch(e){if(e?.code!==`ERR_SCHROEDER_SPATIAL_REACTION_PLACEMENT_EPOCH_WARM_ARENA_BACKPRESSURE`)throw e;if(!e.retryAfterFence?.then){let t=X(`reaction warm arena is exhausted without a scheduled exact-owner release`,`WARM_ARENA_BACKPRESSURE_UNRELEASABLE`);throw t.cause=e,t}let n=!1;try{try{t?.({source:`reaction-warm-arena-backpressure`,count:1})}catch{}n=await e.retryAfterFence}catch{n=!1}if(n!==!0){let t=X(`reaction warm arena queue fences completed without a reusable slot`,`WARM_ARENA_BACKPRESSURE_RELEASE_FAILED`);throw t.cause=e,t}}}function Fn(e,{device:t=null}={}){let n=_n.get(e),r=n?.record;if(!n||!r||r.destroyed||r.terminal||!r.inFlight||r.phase!==`leased`||n.releaseScheduled||n.released||n.leaseOrdinal!==r.leaseOrdinal||e?.arena!==r.arena||t&&r.device!==t)throw X(`reaction warm arena lease is stale, terminal, or foreign`,`WARM_ARENA_LEASE`);return{leaseRecord:n,record:r}}function In(e,{device:t,particleCapacity:n=null,productEventCapacity:r=null,productTermCapacity:i=null}={}){let{record:a}=Fn(e,{device:t}),o=a.arena;for(let[e,t,a]of[[`particleCapacity`,n,o.particleCapacity],[`productEventCapacity`,r,o.productEventCapacity],[`productTermCapacity`,i,o.productTermCapacity]])if(t!=null&&t!==a)throw X(`reaction warm arena ${e} does not match this execution`,`WARM_ARENA_IDENTITY`);return o}function Ln(e,t,n){let{record:r}=Fn(e,{device:n});if(r.boundSourceFamily&&r.boundSourceFamily!==t)throw X(`reaction warm arena is already bound to another placement source family`,`WARM_ARENA_IDENTITY`);return r.boundSourceFamily=t,!0}function Rn(e,t,n){let{record:r}=Fn(e,{device:n});if(r.boundSourceFamily!==t)throw X(`reaction warm destination transfer requires its exact source family`,`WARM_ARENA_OWNERSHIP`);return r.destinationOwnershipTransferred?!1:(r.destinationOwnershipTransferred=!0,!0)}function zn(e,{completionFence:t=null,preserveBuffers:n=[]}={}){if(!Qn(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let r=dn.get(e);if(!r||!r.destinationOwnershipTransferred||r.lifecycle.releaseScheduled!==!0||!r.finalizedPlacementArtifact||!r.positionEpochFloorReceipt)throw X(`transferred placement destinations require their exact finalized owner handoff`,`OWNERSHIP_TRANSFER`);if(r.destinationReturnScheduled)return!1;let i=qn(r,n);if(r.deviceLost)return r.destinationReturnScheduled=!0,r.destinationReturnPromise=Promise.resolve(!1),r.destinationReturnPromise;if(r.destinationCleanupClaim!=null){if(typeof r.destinationCleanup!=`function`)throw X(`transferred placement destination claim has no exact cleanup owner`,`OWNERSHIP_TRANSFER`);try{j(r.destinationCleanupClaim,r.device,{producerOutput:e,cleanup:r.destinationCleanup})}catch{throw X(`sealed placement destination cleanup requires its exact queue-ordered final consumer`,`OWNERSHIP_TRANSFER`)}}r.destinationPreservedBuffers=i,r.destinationReturnScheduled=!0;let a=sr(r),o=On(r.device,t),s=kn(r,r.lifecycle.releasePromise?.then?Promise.resolve(r.lifecycle.releasePromise).then(e=>e===!0):null),c=kn(r,o),l=Promise.all([s,c,a]).then(([e,t,n])=>e&&t&&n);return r.reactionWarmArenaLease?(r.destinationReturnPromise=r.warmArenaReleasePromise??Vn(r.reactionWarmArenaLease,{device:r.device,completionFence:l,destinationOwner:e}),r.destinationReturnPromise):(r.destinationReturnPromise=l.then(e=>((e||r.deviceLost)&&Jn(r,{includeTransferred:!0}),e&&!r.deviceLost)),r.destinationReturnPromise)}function Bn(e,{queueOrderedFinalConsumer:t=null,preserveBuffers:n=[]}={}){if(!Qn(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let r=dn.get(e);if(!r||!r.destinationOwnershipTransferred||r.lifecycle.releaseScheduled!==!0||!r.destinationCleanupClaim||!r.destinationCleanup||!t||!r.positionEpochFloorReceipt)throw X(`queue-ordered destination release requires its exact submitted placement owner`,`OWNERSHIP_TRANSFER`);if(r.destinationReturnScheduled)return!1;let i=qn(r,n);if(!r.deviceLost&&r.destinationActiveReadCount>0)throw X(`placement destination readers must submit and release before the final queue-ordered handoff`,`DESTINATION_READS`);r.destinationReturnScheduled=!0,r.destinationPreservedBuffers=i;let a;try{a=C(r.device,r.destinationCleanup,{queueOrderedFinalConsumer:t,producerClaim:r.destinationCleanupClaim,producerOutput:e,producerFamily:`schroeder-reaction-placement-transferred-destination`})}catch(e){throw r.destinationCleanupStarted||(r.destinationReturnScheduled=!1,r.destinationPreservedBuffers=null),e}return r.destinationReturnPromise=Promise.resolve(a).then(()=>!0),r.destinationReturnPromise}function Vn(e,{device:t,completionFence:n=null,destinationOwner:r=null,abandon:i=!1,destroy:a=!1}={}){let{leaseRecord:o,record:s}=Fn(e,{device:t});if(s.destinationOwnershipTransferred&&i!==!0&&r!==s.boundSourceFamily)throw X(`reaction warm arena release requires the exact transferred destination owner`,`WARM_ARENA_OWNERSHIP`);return o.releaseScheduled=!0,s.phase=`retiring`,s.releaseFence=kn(s,On(s.device,n),e=>{s.terminal=!0,s.phase=`quarantined`,s.deviceLossStatus=`queue-fence-unconfirmed-arena-quarantined`,s.deviceLossReason=e instanceof Error?e.message:String(e)}).then(e=>(o.released=!0,s.inFlight=!1,s.boundSourceFamily=null,s.destinationOwnershipTransferred=!1,!e||a||s.terminal||s.deviceLost?(Dn(s,{force:!0}),!1):(s.phase=`idle`,!0))),s.releaseFence}function Hn(e,t,n){let r=e.validate(),i=r.result.physicalOutput,a=i.quantities,o=a?.layout,s=r.source.result.format,c=i.denseEventCount,l=e=>Number.isSafeInteger(e)&&e>0;if(!a||!o||!Object.isFrozen(a)||!Object.isFrozen(o)||!Object.isFrozen(o.scalar)||a.schema!==`peercompute.ulg.exact-placement-quantity-candidate.v1`||o.particleCount!==n||o.eventCapacity!==c||!l(c)||!l(o.recordWords)||!l(o.wordLength)||!l(o.scalar?.wordCount)||o.massWordCount!==s.wordCount||o.massOffsetWords!==16||o.headerWords!==16||o.scalarOffsetWords!==16+s.wordCount||o.scalar.recordWords!==4+2*o.scalar.wordCount||o.recordWords!==o.scalarOffsetWords+7*o.scalar.recordWords||o.originalRowOffset!==0||o.currentRowOffset!==n||o.eventRowOffset!==2*n||o.rowCount!==2*n+c||o.wordLength!==o.rowCount*o.recordWords)throw X(`exact placement requires its original current quantity layout`,`QUANTITY_IDENTITY`);let u=(n+c)*o.recordWords*Uint32Array.BYTES_PER_ELEMENT,d=o.currentRowOffset*o.recordWords*Uint32Array.BYTES_PER_ELEMENT,f=o.wordLength*Uint32Array.BYTES_PER_ELEMENT;if(![u,d,f].every(l)||d+u!==f)throw X(`exact placement quantity storage is not safely addressable`,`QUANTITY_CAPACITY`);let p=8+3*s.wordCount,m=i.layout,h=c*32*Uint32Array.BYTES_PER_ELEMENT,g=c*p*Uint32Array.BYTES_PER_ELEMENT;if(!Object.isFrozen(m)||m.particleCount!==n||m.denseEventCount!==c||m.massWordCount!==s.wordCount||m.eventWords!==32||m.eventCompanionStrideWords!==p||i.eventCompanionStrideWords!==p||![h,g].every(e=>l(e)&&e<=4294967292))throw X(`exact placement residual storage lost its original event/companion layout`,`QUANTITY_IDENTITY`);wn(t,u,`persistent placement quantities`),wn(t,8,`persistent placement residual count`),wn(t,h,`persistent placement residual events`),wn(t,g,`persistent placement residual companions`),wn(t,c*208,`persistent placement residual physical state`);let _=(n+c)*s.wordCount*4;wn(t,_,`persistent placement exact mass`);let v=Z(r.source.source.inventory.generation,`source inventory generation`),y=Q(t,a.outputBuffer,`original exact placement quantities`,f),b=Q(t,i.compactCountBuffer,`original exact residual count and error`,8),{originalRowOffset:x,...S}=o,C=Object.freeze({...S,currentRowOffset:0,eventRowOffset:n,rowCount:n+c,wordLength:u/Uint32Array.BYTES_PER_ELEMENT}),w=Object.freeze({schema:`peercompute.ulg.exact-placement-residual-storage.v2`,particleCount:n,eventCapacity:c,eventStrideWords:32,companionStrideWords:p,eventByteLength:h,companionByteLength:g,physicalStrideWords:52,physicalByteLength:c*208,countByteLength:8,quantityLayout:C,format:s,historyTransferAdmitted:!1,physicalPublicationAdmitted:!1}),T=Object.freeze([y,b,r.result.outputBuffer,r.source.result.outputBuffer,r.source.source.inventory.buffer,...[`sourcePackedBuffer`,`packedBuffer`,`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`,`eventBuffer`,`auxiliaryBuffer`,`compactEventBuffer`,`compactCompanionBuffer`,`compactReceiptBuffer`].map(e=>i[e])].filter(Boolean));return e.validate(),Object.freeze({buffer:y,countBuffer:b,layout:o,format:s,destinationLayout:C,byteLength:u,sourceByteOffset:d,immutableBuffers:T,residualLayout:w,massByteLength:_,sourceInventoryGeneration:v})}function Un({frozenSourceStateBuffer:e,frozenSourceThermoBuffer:t,frozenSourceMechanicsBuffer:n,placedDestinationStateBuffer:r,placedDestinationThermoBuffer:i,placedDestinationMechanicsBuffer:a,frozenSourceQuantityBuffer:o=null,frozenSourceResidualCountBuffer:s=null,placedDestinationQuantityBuffer:c=null,placedDestinationMassBuffer:l=null,placedDestinationResidualCountBuffer:u=null,placedDestinationResidualEventBuffer:d=null,placedDestinationResidualCompanionBuffer:f=null,placedDestinationResidualPhysicalBuffer:p=null}){let m=[e,t,n,...[o,s].filter(Boolean)],h=[r,i,a,...[c,l,u,d,f,p].filter(Boolean)];if(new Set(m).size!==m.length)throw X(`frozen placement state, thermo, and mechanics sources must be distinct buffers`,`SOURCE_ALIAS`);for(let e of h)if(m.includes(e))throw X(`frozen placement sources and mutable placed destinations must never alias`,`SOURCE_DESTINATION_ALIAS`);if(new Set(h).size!==h.length)throw X(`placed state, thermo, and mechanics destinations must be distinct buffers`,`DESTINATION_ALIAS`)}function Wn(e,t){let n=e.createCommandEncoder({label:`ulg-schroeder-reaction-placement-destination-initialize`});if(typeof n?.copyBufferToBuffer!=`function`)throw X(`placement destination initialization requires copyBufferToBuffer`,`COPY_UNAVAILABLE`);if(n.copyBufferToBuffer(t.frozenSourceStateBuffer,0,t.placedDestinationStateBuffer,0,t.stateBufferByteLength),n.copyBufferToBuffer(t.frozenSourceThermoBuffer,0,t.placedDestinationThermoBuffer,0,t.thermoBufferByteLength),n.copyBufferToBuffer(t.frozenSourceMechanicsBuffer,0,t.placedDestinationMechanicsBuffer,0,t.mechanicsBufferByteLength),t.placedDestinationQuantityBuffer){if(n.clearBuffer(t.placedDestinationMassBuffer,0,t.placedDestinationMassByteLength),typeof n.clearBuffer!=`function`)throw X(`exact residual destinations require original initialization clears`,`COPY_UNAVAILABLE`);n.clearBuffer(t.placedDestinationResidualEventBuffer,0,t.placedDestinationResidualLayout.eventByteLength),n.clearBuffer(t.placedDestinationResidualCompanionBuffer,0,t.placedDestinationResidualLayout.companionByteLength),n.clearBuffer(t.placedDestinationResidualPhysicalBuffer,0,t.placedDestinationResidualLayout.physicalByteLength),n.copyBufferToBuffer(t.frozenSourceQuantityBuffer,t.frozenSourceQuantityLayout.currentRowOffset*t.frozenSourceQuantityLayout.recordWords*Uint32Array.BYTES_PER_ELEMENT,t.placedDestinationQuantityBuffer,0,t.placedDestinationQuantityByteLength),n.copyBufferToBuffer(t.frozenSourceResidualCountBuffer,0,t.placedDestinationResidualCountBuffer,0,8)}return e.queue.submit([n.finish()]),Object.freeze({schema:`peercompute.ulg.schroeder-reaction-placement-initialization-submission.v0`,status:`placement-destination-initialization-submitted`,submissionObserved:!0,hostQueueFenceCount:0,queueCompletionMethod:`same-gpu-queue-submission-order`,device:e,family:t})}function Gn(e,t,n){if(!e.destroyed.has(t)){e.destroyed.add(t);try{N(n)}catch{}}}function Kn(e){e.auxiliaryDestroyed||(e.auxiliaryDestroyed=!0,typeof e.levelAssignment?.destroyAssignmentBuffer==`function`?e.levelAssignment.destroyAssignmentBuffer():Gn(e,`level-assignment`,e.levelAssignment?.assignmentBuffer),e.exactSourceRead?(e.exactSourceReleasePromise??=e.exactSourceRead.release(),e.exactSourceReleasePromise.catch(t=>{e.lifecycle.releaseReason=t instanceof Error?t.message:String(t)})):e.reactionWarmArenaLease||(Gn(e,`frozen-state`,e.family.frozenSourceStateBuffer),Gn(e,`frozen-thermo`,e.family.frozenSourceThermoBuffer),Gn(e,`frozen-mechanics`,e.family.frozenSourceMechanicsBuffer)))}function qn(e,t){let n=new Set(t),r=[`State`,`Thermo`,`Mechanics`].map(t=>e.family[`placedDestination${t}Buffer`]);if(n.size&&e.reactionWarmArenaLease||[...n].some(e=>!r.includes(e)))throw X(`Only cold physical destination components can transfer to a continuation`,`OWNERSHIP_TRANSFER`);return n}function Jn(e,{includeTransferred:t=!1}={}){e.destinationOwnershipTransferred&&!t||(e.family.placedDestinationQuantityBuffer&&(Gn(e,`placed-mass`,e.family.placedDestinationMassBuffer),Gn(e,`placed-quantity`,e.family.placedDestinationQuantityBuffer),Gn(e,`placed-residual-count`,e.family.placedDestinationResidualCountBuffer),Gn(e,`placed-residual-events`,e.family.placedDestinationResidualEventBuffer),Gn(e,`placed-residual-companions`,e.family.placedDestinationResidualCompanionBuffer),Gn(e,`placed-residual-physical`,e.family.placedDestinationResidualPhysicalBuffer)),!e.reactionWarmArenaLease&&(!e.callerOwnedDestinations.state&&!e.destinationPreservedBuffers?.has(e.family.placedDestinationStateBuffer)&&Gn(e,`placed-state`,e.family.placedDestinationStateBuffer),!e.callerOwnedDestinations.thermo&&!e.destinationPreservedBuffers?.has(e.family.placedDestinationThermoBuffer)&&Gn(e,`placed-thermo`,e.family.placedDestinationThermoBuffer),!e.callerOwnedDestinations.mechanics&&!e.destinationPreservedBuffers?.has(e.family.placedDestinationMechanicsBuffer)&&Gn(e,`placed-mechanics`,e.family.placedDestinationMechanicsBuffer)))}function Yn(e){let t=t=>{e.lifecycle.deviceLossStatus=`device-loss-observer-error`,e.lifecycle.deviceLossReason=t instanceof Error?t.message:String(t)},n;try{if(n=e.device?.lost,!n||typeof n.then!=`function`){e.lifecycle.deviceLossStatus=`device-loss-promise-unavailable`;return}}catch(e){t(e);return}e.lifecycle.deviceLossStatus=`device-loss-quarantine-armed`,Promise.resolve(n).then(t=>{e.lifecycle.deviceLossStatus=`device-loss-cleanup-running`,e.deviceLost=!0,e.lifecycle.deviceLossReason=t?.message??String(t||`device lost`);try{Kn(e),Jn(e,{includeTransferred:!0}),e.lifecycle.deviceLossStatus=`device-loss-cleanup-completed`}catch(t){e.lifecycle.deviceLossStatus=`device-loss-cleanup-error`,e.lifecycle.deviceLossReason=t instanceof Error?t.message:String(t)}finally{An(e),or(e,!1)}},t)}function Xn({device:e,ancestorGeneration:t,reactionInputStateBuffer:n,reactionInputThermoBuffer:r,reactionInputMechanicsBuffer:i,transactionRollbackThermoBuffer:a,transactionRollbackMechanicsBuffer:o,frozenResolvedStateBuffer:s,frozenResolvedThermoBuffer:c=null,frozenResolvedMechanicsBuffer:l=null,particleCount:u,reactionDiscoveryProposal:d=null,reactionTable:m=null,exactReactionCandidate:g=null}={}){let _=Z(u,`particleCount`,{positive:!0}),y=bn(e,t,_),b=Q(e,n,`reaction input state`,_*f*Float32Array.BYTES_PER_ELEMENT),x=Q(e,a,`pre-reaction transaction rollback thermo`,_*h*Float32Array.BYTES_PER_ELEMENT),S=Q(e,r,`reaction input thermo`,_*h*Float32Array.BYTES_PER_ELEMENT),C=Q(e,o,`pre-reaction transaction rollback mechanics`,_*p*Float32Array.BYTES_PER_ELEMENT),w=Q(e,i,`reaction input mechanics`,_*p*Float32Array.BYTES_PER_ELEMENT);if(S!==x||w!==C)throw X(`reaction input thermo and mechanics must be the exact transaction rollback family`,`RESOLVE_ROLLBACK_AUTHORITY`);let T=Q(e,s,`frozen resolved state`),E=`exact-ancestor-position-authority-state`,D=Z(y.execution.positionEpoch,`ancestor position epoch`),O=!1,k=D,A=null,j=g==null?null:Wt(g,{device:e});if(j){let t=j.source,n=t.source,r=t.discovery,i=j.result.physicalOutput;if(n.device!==e||n.generation!==y||n.particleCount!==_||n.stateBuffer!==b||n.thermoBuffer!==S||n.mechanicsBuffer!==w||t.reactionTable!==m||d!=null&&t.reactionDiscoveryProposal!==d||r?.generation!==y||r.admitted!==!0||r.positionAuthorityStateBuffer!==y.source?.sourceStateBuffer||r.sourceCurrentStateBuffer!==b||r.sourceThermoBuffer!==S||r.sourceMechanicsBuffer!==w||i.stateBuffer!==T||i.thermoBuffer!==c||i.mechanicsBuffer!==l)throw X(`resolve certificate requires the original retained exact routing family`,`RESOLVE_DISCOVERY_AUTHORITY`);O=b!==y.source?.sourceStateBuffer,k=O?vn(D,`post-G2P exact reaction discovery position epoch`):D,E=`authenticated-retained-exact-reaction-routing-source`}else if(d==null&&m!=null)throw X(`reaction discovery table authority cannot be supplied without the exact branded proposal`,`RESOLVE_DISCOVERY_AUTHORITY`);if(!j&&d!=null){if(A=_t(d,{device:e,generation:y,particleCount:_,reactionCount:m?.reactionCount,reactionTable:m,sourceStateBuffer:b,sourceThermoBuffer:S}),A?.ready!==!0||A.authenticated===!1||A.admitted!==!0||A.generation!==y||A.positionAuthorityStateBuffer!==y.source?.sourceStateBuffer||A.sourceCurrentStateBuffer!==b||A.sourceThermoBuffer!==S)throw X(A?.reason||`resolve-position certificate requires the exact authenticated reaction discovery source family`,`RESOLVE_DISCOVERY_AUTHORITY`);O=b!==y.source?.sourceStateBuffer,k=O?vn(D,`post-G2P reaction discovery position epoch`):D,E=O?`authenticated-displacement-certified-post-g2p-reaction-discovery-current-state`:`authenticated-reaction-discovery-over-exact-ancestor-position-state`}else if(!j&&b!==y.source?.sourceStateBuffer)throw X(`resolve-position certificate requires the exact ancestor source state`,`RESOLVE_SOURCE_IDENTITY`);if(n===s)throw X(`reaction input and frozen resolved state must be distinct buffers`,`RESOLVE_ALIAS`);if(new Set([b,x,C,T]).size!==4)throw X(`pre-reaction rollback state, thermo, mechanics, and post-reaction resolved state must not alias`,`RESOLVE_ALIAS`);let M=Object.freeze({schema:$t,status:`reaction-resolve-position-invariance-certified`,certified:!0,stageIdentity:`reaction-resolve`,mutationPolicy:`xyz-copied-exactly-mass-velocity-energy-material-phase-mechanics-may-change`,sourceAuthority:E,prePlacementPositionChanged:O,ancestorPositionEpoch:D,resolvedPositionEpoch:k,ancestorGenerationId:y.execution.generationId,ancestorPositionEpoch:y.execution.positionEpoch,particleCount:_,deviceId:v(e)});return cn.add(M),ln.set(M,{device:e,ancestorGeneration:y,reactionInputStateBuffer:b,reactionInputThermoBuffer:S,reactionInputMechanicsBuffer:w,transactionRollbackThermoBuffer:x,transactionRollbackMechanicsBuffer:C,reactionDiscoveryProposal:d,reactionTable:m,exactReactionCandidate:g,frozenResolvedThermoBuffer:c,frozenResolvedMechanicsBuffer:l,sourceAuthority:E,prePlacementPositionChanged:O,ancestorPositionEpoch:D,resolvedPositionEpoch:k,frozenResolvedStateBuffer:T,particleCount:_}),M}function Zn(e,{device:t,ancestorGeneration:n,particleCount:r,exactSourceRead:i=null}){try{if(e.reactionInputThermoBuffer!==e.transactionRollbackThermoBuffer||e.reactionInputMechanicsBuffer!==e.transactionRollbackMechanicsBuffer)return!1;Q(t,e.transactionRollbackThermoBuffer,`current pre-reaction transaction rollback thermo`,r*h*Float32Array.BYTES_PER_ELEMENT),Q(t,e.transactionRollbackMechanicsBuffer,`current pre-reaction transaction rollback mechanics`,r*p*Float32Array.BYTES_PER_ELEMENT)}catch{return!1}if(e.exactReactionCandidate)try{let{result:a,source:o}=i?i.validate():Wt(e.exactReactionCandidate,{device:t}),s=o.source,c=o.discovery,l=a.physicalOutput,u=s.stateBuffer!==n.source?.sourceStateBuffer;return a===e.exactReactionCandidate&&s.device===t&&s.generation===n&&s.particleCount===r&&s.stateBuffer===e.reactionInputStateBuffer&&s.thermoBuffer===e.reactionInputThermoBuffer&&s.mechanicsBuffer===e.reactionInputMechanicsBuffer&&o.reactionTable===e.reactionTable&&(e.reactionDiscoveryProposal==null||o.reactionDiscoveryProposal===e.reactionDiscoveryProposal)&&c?.admitted===!0&&c.generation===n&&c.positionAuthorityStateBuffer===n.source?.sourceStateBuffer&&c.sourceCurrentStateBuffer===s.stateBuffer&&c.sourceThermoBuffer===s.thermoBuffer&&c.sourceMechanicsBuffer===s.mechanicsBuffer&&l.stateBuffer===e.frozenResolvedStateBuffer&&l.thermoBuffer===e.frozenResolvedThermoBuffer&&l.mechanicsBuffer===e.frozenResolvedMechanicsBuffer&&e.prePlacementPositionChanged===u&&e.ancestorPositionEpoch===n.execution.positionEpoch&&e.resolvedPositionEpoch===(u?vn(n.execution.positionEpoch,`post-G2P exact reaction position epoch`):n.execution.positionEpoch)}catch{return!1}if(e.sourceAuthority===`exact-ancestor-position-authority-state`)return e.reactionDiscoveryProposal==null&&e.reactionTable==null&&e.reactionInputStateBuffer===n.source?.sourceStateBuffer&&e.prePlacementPositionChanged===!1&&e.ancestorPositionEpoch===n.execution.positionEpoch&&e.resolvedPositionEpoch===n.execution.positionEpoch;if(![`authenticated-displacement-certified-post-g2p-reaction-discovery-current-state`,`authenticated-reaction-discovery-over-exact-ancestor-position-state`].includes(e.sourceAuthority)||e.reactionDiscoveryProposal==null||e.reactionTable==null||e.reactionInputThermoBuffer==null)return!1;try{let i=_t(e.reactionDiscoveryProposal,{device:t,generation:n,particleCount:r,reactionCount:e.reactionTable.reactionCount,reactionTable:e.reactionTable,sourceStateBuffer:e.reactionInputStateBuffer,sourceThermoBuffer:e.reactionInputThermoBuffer}),a=e.reactionInputStateBuffer!==n.source?.sourceStateBuffer,o=a?vn(n.execution.positionEpoch,`post-G2P reaction discovery position epoch`):n.execution.positionEpoch;return i?.ready===!0&&i.admitted===!0&&i.generation===n&&i.positionAuthorityStateBuffer===n.source?.sourceStateBuffer&&i.sourceCurrentStateBuffer===e.reactionInputStateBuffer&&i.sourceThermoBuffer===e.reactionInputThermoBuffer&&e.prePlacementPositionChanged===a&&e.ancestorPositionEpoch===n.execution.positionEpoch&&e.resolvedPositionEpoch===o}catch{return!1}}function Qn(e){return!!(e&&un.has(e)&&e.schema===`peercompute.ulg.schroeder-spatial-reaction-placement-source-family.v2`&&e.ready===!0&&e.authenticated===!0)}function $n(e,{device:t=null}={}){if(!Qn(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let n=dn.get(e);if(!n||t&&n.device!==t)throw X(`placement source family belongs to another device`,`DEVICE_MISMATCH`);if(n.deviceLost)throw X(`placement source family is quarantined after device loss: ${n.lifecycle.deviceLossReason}`,`DEVICE_LOST`);if(n.lifecycle.releaseScheduled===!0||n.lifecycle.releaseStatus===`released-after-final-consumer`)throw X(`placement source family is terminal or retiring`,`RETIRED`);if(n.exactSourceRead&&(bn(n.device,n.generation,e.particleCount),n.exactSourceRead.validate(),!n.exactQuantityBindings||Object.entries(n.exactQuantityBindings).some(([t,n])=>e[t]!==n)))throw X(`persistent exact quantities changed their original destination owner`,`QUANTITY_IDENTITY`);if(Un(e),e.generation!==n.generation||e.ancestorPublicGeneration!==n.generation||e.sharedSpatialAuthorityBorrowed!==!0||e.private!==!1||n.ownsGeneration!==!1||e.directoryBuffer!==n.generation.execution.directoryBuffer||e.directorySourceBuffer!==n.generation.source.sourceBuffer||e.directoryPositionAuthorityStateBuffer!==n.generation.source.sourceStateBuffer)throw X(`placement source family no longer identifies its exact borrowed canonical generation`,`SOURCE_FAMILY_IDENTITY`);return e}function er(e,{device:t}={}){$n(e,{device:t});let n=dn.get(e);if(!n.exactSourceRead)return null;let r=()=>($n(e,{device:n.device}),n.exactSourceRead.validate());return Object.freeze({view:r(),validate:r,markDerivedBuffers(e,t){r(),n.exactSourceRead.markDerivedBuffers(e,t),r()}})}function tr(e,{device:t=null}={}){if(!Qn(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let n=dn.get(e);if(!n||t&&n.device!==t)throw X(`placement source family belongs to another device`,`DEVICE_MISMATCH`);return Object.freeze({schema:rn,status:n.deviceLost?`schroeder-reaction-placement-source-family-device-lost-quarantined`:n.lifecycle.releaseScheduled?`schroeder-reaction-placement-source-family-retiring`:`schroeder-reaction-placement-source-family-active`,active:!n.deviceLost&&n.lifecycle.releaseScheduled!==!0,releaseScheduled:n.lifecycle.releaseScheduled===!0,releaseStatus:n.lifecycle.releaseStatus,deviceLost:n.deviceLost===!0,deviceLossStatus:n.lifecycle.deviceLossStatus,destinationOwnershipTransferred:n.destinationOwnershipTransferred,destinationStorageGeneration:e.placedDestinationStorageGeneration,deviceId:e.deviceId,generationId:e.generationId})}async function nr(e,{placementArtifact:t}={}){let n=$n(e),r=dn.get(n);if(r.positionEpochFloorReceipt){if(r.finalizedPlacementArtifact!==t)throw X(`placement source family was already finalized by another artifact`,`DUPLICATE_FINALIZATION`);return r.positionEpochFloorReceipt}let i=await import(`./schroederSpatialReactionProductPlacementGpu-DXJRMvBj.js`).then(e=>e.m),a=$n(e,{device:r.device});if(a!==n||dn.get(a)!==r||r.generation?.execution?.released===!0||r.generation?.releaseScheduled===!0)throw X(`placement source family retired while finalizing its position epoch floor`,`RETIRED`);if(r.positionEpochFloorReceipt){if(r.finalizedPlacementArtifact!==t)throw X(`placement source family was already finalized by another artifact`,`DUPLICATE_FINALIZATION`);return r.positionEpochFloorReceipt}if(!i.isSubmittedSchroederSpatialReactionProductPlacementArtifact?.(t)||t.submitPerformed!==!0||t.gpuResident!==!0||t.authenticated!==!1||t.gpuAuthenticated!==!1||t.submissionAuthenticated!==!0||t.destinationSafetyAuthenticated!==!0||t.placementOutcomeObserved!==!1||t.transactionalPublicationGateEncoded!==!0||t.transactionalTerminalSealEncoded!==!0||t.transactionalFailClosedRecoveryEncoded!==!0||t.transactionalAuxiliaryMaterializationEncoded!==!0||t.destinationPublicationMode!==`gpu-terminal-safe-placed-or-exact-pre-reaction-fallback`||t.positionMayChange!==!0||t.topologyMayChange!==!0||t.placementSourceFamily!==e||r.exactQuantityBindings&&Object.entries(r.exactQuantityBindings).some(([e,n])=>t[e]!==n)||t.generation!==r.generation||t.placedDestinationStateBuffer!==e.placedDestinationStateBuffer||t.placedDestinationThermoBuffer!==e.placedDestinationThermoBuffer||t.placedDestinationMechanicsBuffer!==e.placedDestinationMechanicsBuffer||t.frozenSourceStateBuffer!==e.frozenSourceStateBuffer||t.frozenSourceThermoBuffer!==e.frozenSourceThermoBuffer||t.frozenSourceMechanicsBuffer!==e.frozenSourceMechanicsBuffer)throw X(`position epoch floor requires the exact one-shot resident placement-submission artifact`,`FINALIZATION`);let o=e.epochIdentity.positionEpoch,s=vn(o,`placement position epoch floor`),c=Object.freeze({schema:nn,status:`schroeder-reaction-placement-position-epoch-floor-authenticated-after-resident-submission`,finalized:!0,authenticated:!0,positionEpochFloorAuthenticated:!0,destinationSafetyAuthenticated:!0,placementOutcomeAuthenticated:!1,submitPerformed:!0,gpuCompletionObserved:!1,placementOutcomeObserved:!1,transactionalPublicationGateEncoded:!0,transactionalTerminalSealEncoded:!0,transactionalFailClosedRecoveryEncoded:!0,transactionalAuxiliaryMaterializationEncoded:!0,destinationPublicationMode:`gpu-terminal-safe-placed-or-exact-pre-reaction-fallback`,completionMode:`gpu-resident-terminal-safe-placed-or-pre-reaction-fallback`,positionMutationObserved:!1,positionMayHaveChanged:!0,positionEpochAdvanceRequired:!0,topologyMayChange:!0,conservativeTopologyAdvanceRequired:!0,sparePlacementEventCount:null,observedPositionMutationEventCount:null,sourcePositionEpoch:o,positionEpochFloor:s,destinationStorageGeneration:e.placedDestinationStorageGeneration,ancestorPublicGenerationId:e.ancestorPublicGenerationId,placementGenerationId:e.generationId,deviceId:e.deviceId});return pn.add(c),mn.set(c,{device:r.device,sourceFamily:e,ancestorPublicGeneration:e.ancestorPublicGeneration,placementArtifact:t,stateBuffer:e.placedDestinationStateBuffer,thermoBuffer:e.placedDestinationThermoBuffer,mechanicsBuffer:e.placedDestinationMechanicsBuffer,sourcePositionEpoch:o,positionEpochFloor:s,destinationStorageGeneration:e.placedDestinationStorageGeneration}),r.finalizedPlacementArtifact=t,r.positionEpochFloorReceipt=c,c}function rr(e,{device:t,ancestorPublicGeneration:n}={}){let r=mn.get(e);return!!(r&&pn.has(e)&&Object.isFrozen(e)&&e.schema===`peercompute.ulg.schroeder-spatial-reaction-placement-position-epoch-floor-receipt.v1`&&e.finalized===!0&&e.authenticated===!0&&e.positionEpochFloorAuthenticated===!0&&e.destinationSafetyAuthenticated===!0&&e.placementOutcomeAuthenticated===!1&&e.placementOutcomeObserved===!1&&e.transactionalPublicationGateEncoded===!0&&e.transactionalTerminalSealEncoded===!0&&e.transactionalFailClosedRecoveryEncoded===!0&&e.transactionalAuxiliaryMaterializationEncoded===!0&&e.destinationPublicationMode===`gpu-terminal-safe-placed-or-exact-pre-reaction-fallback`&&e.positionMutationObserved===!1&&e.positionMayHaveChanged===!0&&e.positionEpochAdvanceRequired===!0&&r.device===t&&e.deviceId===v(t)&&r.ancestorPublicGeneration===n&&r.sourceFamily.ancestorPublicGeneration===n&&r.sourcePositionEpoch===r.sourceFamily.epochIdentity.positionEpoch&&e.sourcePositionEpoch===r.sourcePositionEpoch&&e.positionEpochFloor===r.positionEpochFloor&&yn(e.sourcePositionEpoch,e.positionEpochFloor)&&e.sourcePositionEpoch>=n?.execution?.positionEpoch&&e.positionEpochFloor>n?.execution?.positionEpoch)}function ir(e,{requestQueueOrderedCleanupClaim:t=!1}={}){if(!Qn(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let n=dn.get(e);if(!n||n.deviceLost||n.lifecycle.releaseStatus===`released-after-final-consumer`||n.lifecycle.releaseScheduled!==!0||!n.finalizedPlacementArtifact||!n.positionEpochFloorReceipt)throw X(`placement destination ownership can only transfer during the exact retirement handoff`,`OWNERSHIP_TRANSFER`);if(n.destinationOwnershipTransferred)return!1;n.reactionWarmArenaLease&&Rn(n.reactionWarmArenaLease,e,n.device);let r=n.reactionWarmArenaLease?()=>{if(n.destinationCleanupStarted=!0,n.destinationCleanupCompleted)return;if(n.deviceLost){n.destinationCleanupCompleted=!0;return}let{leaseRecord:e,record:t}=Fn(n.reactionWarmArenaLease,{device:n.device});e.releaseScheduled=!0,e.released=!0,t.inFlight=!1,t.boundSourceFamily=null,t.destinationOwnershipTransferred=!1,t.terminal||t.deviceLost?Dn(t,{force:!0}):t.phase=`idle`,n.destinationCleanupCompleted=!0}:()=>{n.destinationCleanupStarted=!0,!n.destinationCleanupCompleted&&(Jn(n,{includeTransferred:!0}),n.destinationCleanupCompleted=!0)};t===!0&&(n.destinationCleanup=r,n.destinationCleanupClaim=w(Yt,n.device,{producerOutput:e,cleanup:r})),n.destinationOwnershipTransferred=!0,n.lifecycle.destinationOwnership=`transferred-to-reaction-continuation`;let i=n.pendingQueueOrderedPlacementArtifact??null;return n.pendingQueueOrderedPlacementArtifact=null,i&&pr(n,i),!0}function ar(e){let t=dn.get(e);return t?.destinationOwnershipTransferred===!0?t.destinationCleanupClaim??null:null}function or(e,t){for(let n of e.destinationReadWaiters)n(t);e.destinationReadWaiters.clear()}function sr(e){return e.deviceLost?Promise.resolve(!1):e.destinationActiveReadCount===0?Promise.resolve(!0):new Promise(t=>e.destinationReadWaiters.add(t))}function cr(e,{device:t}={}){let n=dn.get(e);if(!n||n.device!==t||n.deviceLost||!n.destinationOwnershipTransferred||!n.finalizedPlacementArtifact||!n.positionEpochFloorReceipt||n.destinationReturnScheduled||n.destinationCleanupStarted||n.destinationCleanupCompleted||Object.values(n.callerOwnedDestinations).some(Boolean))throw X(`destination read requires the original live transferred placement owner`,`DESTINATION_READ`);let r={device:t,particleCount:e.particleCount,stateBuffer:e.placedDestinationStateBuffer,thermoBuffer:e.placedDestinationThermoBuffer,mechanicsBuffer:e.placedDestinationMechanicsBuffer,quantityBuffer:e.placedDestinationQuantityBuffer??null,massBuffer:e.placedDestinationMassBuffer??null,massByteLength:e.placedDestinationMassByteLength??0,sourceInventoryGeneration:e.placedDestinationMassSourceGeneration??null,placementStorageGeneration:e.placedDestinationStorageGeneration,inventoryLineage:(()=>{let t=e.identityBuffer;if(!t)return null;let n=Zt.get(t);return n||(n=Object.freeze({}),Zt.set(t,n)),n})(),quantityLayout:e.placedDestinationQuantityLayout??null,format:e.placedDestinationQuantityFormat??null,residualCountBuffer:e.placedDestinationResidualCountBuffer??null,residualEventBuffer:e.placedDestinationResidualEventBuffer??null,residualCompanionBuffer:e.placedDestinationResidualCompanionBuffer??null,residualPhysicalBuffer:e.placedDestinationResidualPhysicalBuffer??null,residualLayout:e.placedDestinationResidualLayout??null,physicalPublicationAdmitted:!1},i={record:n,released:!1,completed:!1,completion:null,cleanup:null};i.cleanup=()=>{if(i.completed)return;let e=i.record;i.completed=!0,i.released=!0,i.record=null,e.destinationActiveReadCount--,e.destinationActiveReadCount===0&&or(e,!e.deviceLost)};let a=w(Xt,t,{producerOutput:r,cleanup:i.cleanup});return Object.defineProperty(r,"queueOrderedCleanupClaim",{value:a}),Object.freeze(r),fn.set(r,i),n.destinationActiveReadCount++,r}function lr(e,{device:t}={}){let n=fn.get(e),r=n?.record;if(!r||n.released||r.device!==t||r.deviceLost||r.destinationCleanupCompleted)throw X(`destination consumption requires its original live retained read`,`DESTINATION_READ`);return e}async function ur(e,{device:t}={}){let n=cr(e,{device:t});try{let{createSphExactMassInventoryFromReactionPlacementWebGpu:e}=await import(`./sphExactMassInventoryGpu-DyeOXkat.js`).then(e=>e.c);return await e({device:t,placementRead:n})}catch(e){throw await fr(n),e}}async function dr(e,{device:t}={}){let n=cr(e,{device:t});try{let{createResidentProductMassHandleFromPlacementRead:e}=await import(`./sphReactionGpuSummary-BYxKSDt3.js`).then(e=>e.l);return await e({device:t,placementRead:n})}catch(e){throw await fr(n),e}}function fr(e,{queueOrderedFinalConsumer:t=null}={}){let n=fn.get(e);if(!n)throw X(`destination retirement requires the original retained read`,`DESTINATION_READ`);if(n.released)return n.completion;let r=n.record;if(t!=null)C(r.device,n.cleanup,{queueOrderedFinalConsumer:t,producerClaim:e.queueOrderedCleanupClaim,producerOutput:e,producerFamily:`schroeder-reaction-placement-destination-read`}),n.completion=Promise.resolve(!r.deviceLost);else{if(r.deviceLost)return n.cleanup(),n.completion=Promise.resolve(!1),n.completion;j(e.queueOrderedCleanupClaim,r.device,{producerOutput:e,cleanup:n.cleanup}),n.released=!0,n.completion=kn(r,On(r.device)).then(e=>(n.cleanup(),e&&!r.deviceLost))}return n.completion}function pr(e,t,{retireDestinations:n=!1}={}){e.lifecycle.releaseStatus=`borrowed-directory-family-cleanup-queue-ordered-after-placement-consumer`,e.retireDestinationsOnSourceCleanup=n===!0;let r=C(e.device,e.sourceFamilyCleanup,{queueOrderedFinalConsumer:t.queueOrderedFinalConsumerCapability,producerClaim:e.sourceFamilyCleanupClaim,producerOutput:e.family,producerFamily:`schroeder-reaction-placement-source-family`}),i=n===!0&&e.reactionWarmArenaLease?Vn(e.reactionWarmArenaLease,{device:e.device,completionFence:On(e.device),abandon:!0,destroy:!0}):Promise.resolve(!0);e.lifecycle.releasePromise=Promise.all([Promise.resolve(r),Promise.resolve(i),Promise.resolve(e.exactSourceReleasePromise??!0)]).then(([,e,t])=>e!==!1&&t!==!1)}function mr(e,{placementArtifact:t=null,abandon:n=!1,retireDestinations:r=!1}={}){if(!Qn(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let i=dn.get(e);if(!i)throw X(`placement source family has no exact runtime owner record`,`SOURCE_FAMILY_IDENTITY`);if(i.lifecycle.releaseScheduled===!0)return!1;if(n===!0&&i.exactSourceRead||$n(e),n!==!0&&(!t||i.finalizedPlacementArtifact!==t||!i.positionEpochFloorReceipt))throw X(`normal placement retirement requires the exact finalized placement artifact and position-epoch-floor receipt`,`FINALIZATION`);if(i.completion.status=t?`placement-consumer-submitted`:`placement-consumer-submission-observed-without-artifact`,i.completion.placementArtifact=t,t&&t.queueOrderedReleaseAuthorized===!0&&t.queueFenceStatus===`same-queue-submission-order`&&t.hostQueueFenceCount===0&&t.arenaReuseAllowed===!0)return i.lifecycle.releaseScheduled=!0,i.destinationOwnershipTransferred!==!0&&r!==!0?(i.lifecycle.releaseStatus=`awaiting-explicit-destination-disposition`,i.lifecycle.releaseReason=`queue-ordered placement retirement requires transfer or explicit destination retirement`,i.pendingQueueOrderedPlacementArtifact=t,!0):(pr(i,t,{retireDestinations:r}),!0);if(i.sourceFamilyCleanupClaim&&i.sourceFamilyCleanup)try{j(i.sourceFamilyCleanupClaim,i.device,{producerOutput:i.family,cleanup:i.sourceFamilyCleanup})}catch{}let a=i.initializationFence,o=t?.queueFence??(a?.submissionObserved===!0?On(i.device):a)??null;return t&&(t.queueFenceStatus!==`exact-queue-submission-fence`||t.arenaReuseAllowed!==!0)?(i.lifecycle.releaseStatus=`retained-without-exact-queue-fence`,i.lifecycle.releaseReason=`placement-family cleanup requires the exact submission queue fence`,!1):(i.lifecycle.releaseScheduled=!0,i.lifecycle.releaseStatus=`borrowed-directory-family-cleanup-scheduled-after-placement-consumer`,i.lifecycle.releasePromise=kn(i,o,e=>{if(i.lifecycle.releaseStatus=`retained-cleanup-fence-error`,i.lifecycle.releaseReason=e instanceof Error?e.message:String(e),i.reactionWarmArenaLease&&!i.warmArenaReleasePromise)try{i.warmArenaReleasePromise=Vn(i.reactionWarmArenaLease,{device:i.device,completionFence:Promise.resolve(!1),abandon:!0})}catch{}}).then(e=>!e||i.deviceLost?(i.lifecycle.releaseStatus=`released-after-device-loss`,!1):(Kn(i),Jn(i),i.reactionWarmArenaLease&&!i.destinationOwnershipTransferred&&(i.warmArenaReleasePromise=Vn(i.reactionWarmArenaLease,{device:i.device,completionFence:Promise.resolve(!0),abandon:!0})),i.lifecycle.releaseStatus=`released-after-final-consumer`,i.lifecycle.releaseReason=null,i.completion.status=`placement-consumer-completed`,i.exactSourceReleasePromise??!0)),!0)}async function hr({device:e,ancestorPublicGeneration:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i=null,frozenSourceStateBuffer:a,frozenSourceThermoBuffer:o,frozenSourceMechanicsBuffer:s,stableIdentityBuffer:c=i?.identityBuffer??null,positionInvariantCertificate:l,placedDestinationStateBuffer:u=null,placedDestinationThermoBuffer:m=null,placedDestinationMechanicsBuffer:g=null,reactionWarmArenaLease:_=null}={}){if(!e?.createBuffer||!e?.createCommandEncoder||!e?.queue?.submit)throw TypeError(`reaction placement epoch requires a WebGPU-like device and queue`);let b=Z(n?.particleCount,`sphParticleState.particleCount`,{positive:!0});if(r?.particleCount!==b)throw X(`SPH and MLS-MPM particle counts must match`,`PARTICLE_COUNT`);let x=bn(e,t,b),C=b*f*Float32Array.BYTES_PER_ELEMENT,T=b*h*Float32Array.BYTES_PER_ELEMENT,E=b*p*Float32Array.BYTES_PER_ELEMENT,D=(_?In(_,{device:e,particleCapacity:b}):null)?.buffers??null,O=Q(e,a,`frozen resolved state`,C),j=Q(e,o,`frozen resolved thermo`,T),M=Q(e,s,`frozen resolved mechanics`,E),ee=[O,j,M],P=c?[...ee,c]:ee;if(new Set(P).size!==P.length)throw X(`frozen placement state, thermo, mechanics, and identity sources must be pairwise distinct`,`SOURCE_ALIAS`);if(D&&(O!==D.resolvedState||j!==D.resolvedThermo||M!==D.resolvedMechanics))throw X(`reaction warm arena must carry the exact frozen resolve output family`,`WARM_ARENA_IDENTITY`);let F=ln.get(l);if(!cn.has(l)||!F||F.device!==e||F.ancestorGeneration!==x||!Zn(F,{device:e,ancestorGeneration:x,particleCount:b})||l.sourceAuthority!==F.sourceAuthority||l.prePlacementPositionChanged!==F.prePlacementPositionChanged||l.ancestorPositionEpoch!==F.ancestorPositionEpoch||l.resolvedPositionEpoch!==F.resolvedPositionEpoch||F.frozenResolvedStateBuffer!==O||F.exactReactionCandidate&&(F.frozenResolvedThermoBuffer!==j||F.frozenResolvedMechanicsBuffer!==M||_!=null)||F.particleCount!==b)throw X(`numeric position-epoch inheritance requires the exact resolve certificate`,`POSITION_INVARIANCE`);let I=F.exactReactionCandidate?Gt(F.exactReactionCandidate,{device:e}):null,te=!1;try{if(I){let e=I.view.source.source.sourceSphUpload;if(i!==e||c!==(e?.identityBuffer??null))throw X(`exact placement requires the original stable identity upload`,`SOURCE_FAMILY_IDENTITY`)}let t=Q(e,F.reactionInputStateBuffer,`pre-reaction transaction rollback state`,C),n=Q(e,F.transactionRollbackThermoBuffer,`pre-reaction transaction rollback thermo`,T),r=Q(e,F.transactionRollbackMechanicsBuffer,`pre-reaction transaction rollback mechanics`,E);if(new Set([t,n,r,O,j,M]).size!==6)throw X(`pre-reaction rollback and post-reaction frozen buffer families must be pairwise distinct`,`RESOLVE_ALIAS`);let a=i?.identityRequired===!0,o=b*d*Uint32Array.BYTES_PER_ELEMENT;(a||c)&&Q(e,c,`stable particle identity`,o);let{allocateSchroederSpatialSuccessorBufferFamilyIdentity:s}=await import(`./schroederSpatialSuccessorSourceFamily-Da009IMN.js`).then(e=>e.m);if(bn(e,x,b),!Zn(F,{device:e,ancestorGeneration:x,particleCount:b,exactSourceRead:I}))throw X(`placement source changed during epoch preparation`,`POSITION_INVARIANCE`);let f=I?Hn(I,e,b):null,p=xn(x.execution),h=s({device:e,afterStorageGeneration:p.storageGeneration,purpose:`reaction-placement-frozen-resolved-source-family`}),P=s({device:e,afterStorageGeneration:h.storageGeneration,purpose:`reaction-placement-final-destination-family`}),ne=u??D?.placedState??null,re=m??D?.placedThermo??null,L=g??D?.placedMechanics??null;if(D&&(ne!==D.placedState||re!==D.placedThermo||L!==D.placedMechanics))throw X(`reaction warm arena placement destinations cannot be replaced or aliased`,`WARM_ARENA_IDENTITY`);let ie=[ne,re,L].filter(Boolean);if(ie.some(e=>ee.includes(e))||ie.some(e=>f?.immutableBuffers.includes(e))||ie.some(e=>[t,n,r].includes(e))||new Set(ie).size!==ie.length)throw X(`provided placement destinations must be distinct from every frozen source and each other`,`SOURCE_DESTINATION_ALIAS`);let ae=ne?Q(e,ne,`placed destination state`,C):null,oe=re?Q(e,re,`placed destination thermo`,T):null,R=L?Q(e,L,`placed destination mechanics`,E):null,z=ae,B=oe,se=R,ce=null,V=null,H=null,le=null,U=null,ue=null,W=new Set,de=new Set([...ee,...f?.immutableBuffers??[],...ie,t,n,r,c,x.execution.directoryBuffer,x.source.sourceBuffer,x.source.sourceStateBuffer].filter(Boolean)),fe=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,G=(e,t,n,r=!1)=>{let i=sn.STORAGE|sn.COPY_SRC|sn.COPY_DST,a;if(fe&&r){let r=Math.max(4,n),o=A(e,{bucketKey:t,label:t,size:r,usage:i});a=de.has(o)||W.has(o)?Sn(e,t,n):y(S(o,e,{bucketKey:t,size:r,usage:i}),e)}else a=Sn(e,t,n);if(de.has(a)||W.has(a))throw X(`allocated placement destination aliases an original source or sibling`,`DESTINATION_ALIAS`);if(W.add(a),!Number.isSafeInteger(a.size)||a.size<n||(a.usage&i)!==i)throw X(`allocated placement destination does not cover its original extent and usage`,`QUANTITY_CAPACITY`);return a},pe=()=>{for(let e of W)try{N(e,{allowPool:!1})}catch{}W.clear()};try{z||=G(e,`ulg-schroeder-reaction-placement-state-destination`,C,!0),B||=G(e,`ulg-schroeder-reaction-placement-thermo-destination`,T,!0),se||=G(e,`ulg-schroeder-reaction-placement-mechanics-destination`,E,!0),f&&(ce=G(e,`ulg-schroeder-reaction-placement-quantity-destination`,f.byteLength),H=G(e,`ulg-schroeder-reaction-placement-residual-count-destination`,8),le=G(e,`ulg-schroeder-reaction-placement-residual-events-destination`,f.residualLayout.eventByteLength),U=G(e,`ulg-schroeder-reaction-placement-residual-companions-destination`,f.residualLayout.companionByteLength),ue=G(e,`ulg-schroeder-reaction-placement-residual-physical-destination`,f.residualLayout.physicalByteLength),V=G(e,`ulg-schroeder-reaction-placement-mass-destination`,f.massByteLength))}catch(e){throw pe(),e}let me=Object.freeze({state:!!u,thermo:!!m,mechanics:!!g}),he=Object.freeze({state:!!D,thermo:!!D,mechanics:!!D}),ge=null;try{let i={...f?{frozenSourceQuantityBuffer:f.buffer,frozenSourceQuantityLayout:f.layout,frozenSourceResidualCountBuffer:f.countBuffer,placedDestinationQuantityBuffer:ce,placedDestinationMassBuffer:V,placedDestinationMassByteLength:f.massByteLength,placedDestinationMassSourceGeneration:f.sourceInventoryGeneration,placedDestinationQuantityLayout:f.destinationLayout,placedDestinationQuantityFormat:f.format,placedDestinationQuantityByteLength:f.byteLength,placedDestinationResidualCountBuffer:H,placedDestinationResidualEventBuffer:le,placedDestinationResidualCompanionBuffer:U,placedDestinationResidualPhysicalBuffer:ue,placedDestinationResidualLayout:f.residualLayout}:{},frozenSourceStateBuffer:O,frozenSourceThermoBuffer:j,frozenSourceMechanicsBuffer:M,transactionRollbackStateBuffer:t,transactionRollbackThermoBuffer:n,transactionRollbackMechanicsBuffer:r,placedDestinationStateBuffer:z,placedDestinationThermoBuffer:B,placedDestinationMechanicsBuffer:se,stateBufferByteLength:C,thermoBufferByteLength:T,mechanicsBufferByteLength:E};Un(i);let a=Object.freeze({storageGeneration:h.storageGeneration,physicsTick:p.physicsTick,physicsSubstep:vn(p.physicsSubstep,`placement physics substep`),positionEpoch:F.resolvedPositionEpoch,topologyEpoch:p.topologyEpoch,chartEpoch:p.chartEpoch,levelEpoch:p.levelEpoch,supportEpoch:p.supportEpoch});bn(e,x,b),I?.validate(),I?.markDerivedBuffers([z,B,ce,V,H,le,U,ue].filter(Boolean),{mechanicsBuffers:[se]}),ge=Wn(e,i),bn(e,x,b),I?.validate();let o=Object.freeze({stageIdentity:en,sourceFamilyId:tn,generationId:x.execution.generationId,...a}),s={status:`placement-consumer-not-yet-submitted`,placementArtifact:null},u={status:`shared-directory-placement-family-retained`,destinationOwnership:`placement-family-owned-destination`,releaseScheduled:!1,releaseStatus:`retained-for-placement-consumer`,releaseReason:null,releasePromise:null,deviceLossStatus:`device-loss-quarantine-not-armed`,deviceLossReason:null},d={schema:qt,status:`schroeder-spatial-reaction-placement-source-family-ready`,ready:!0,authenticated:!0,private:!1,sharedSpatialAuthorityBorrowed:!0,stageIdentity:en,sourceFamilyId:tn,deviceId:v(e),particleCount:b,generation:x,generationId:x.execution.generationId,epochIdentity:a,stageEpochTuple:o,ancestorPublicGeneration:x,ancestorPublicGenerationId:x.execution.generationId,ancestorPublicEpochIdentity:p,directoryEpochIdentity:p,queryStateEpochIdentity:a,ancestorLineageStatus:`exact-public-generation-ancestor-bound`,positionInvariantCertificate:l,positionEpochInheritance:`certified-reaction-resolve-does-not-integrate-positions`,levelAssignment:null,directoryBuffer:x.execution.directoryBuffer,directorySourceBuffer:x.source.sourceBuffer,directoryPositionAuthorityStateBuffer:x.source.sourceStateBuffer,sourceBuffer:x.source.sourceBuffer,identityBuffer:c,identityMode:c?`stable-explicit-particle-identity-buffer`:`stable-implicit-source-row-index`,...i,placedDestinationPublicationStatus:`transactional-mutable-destination-initialized-awaiting-placement`,placedDestinationStorageGeneration:P.storageGeneration,exactNearQueryGeometry:Object.freeze({authenticated:!0,chartId:x.execution.queryChartId,minLevel:x.execution.queryMinLevel,maxLevel:x.execution.queryMaxLevel,levelCount:x.execution.queryLevelCount,baseGridSpacingM:x.execution.queryBaseGridSpacingM,mode:x.execution.queryGeometryMode}),displacementAuthority:`gpu-envelope-max-displacement-from-canonical-directory-position-state`,directoryBuildCount:0,privateLookupBuildCount:0,privateLawSpatialBuildCount:0,levelAssignmentBuildCount:0,fullParticleReadbackPerformed:!1},m={device:e,family:d,generation:x,ownsGeneration:!1,levelAssignment:null,completion:s,lifecycle:u,deviceLost:!1,retirementWaiters:new Set,callerOwnedDestinations:me,arenaOwnedDestinations:he,reactionWarmArenaLease:_,exactSourceRead:I,exactQuantityBindings:f?Object.freeze(Object.fromEntries([`frozenSourceQuantityBuffer`,`frozenSourceQuantityLayout`,`frozenSourceResidualCountBuffer`,`placedDestinationQuantityBuffer`,`placedDestinationQuantityLayout`,`placedDestinationMassBuffer`,`placedDestinationMassByteLength`,`placedDestinationMassSourceGeneration`,`placedDestinationQuantityFormat`,`placedDestinationQuantityByteLength`,`placedDestinationResidualCountBuffer`,`placedDestinationResidualEventBuffer`,`placedDestinationResidualCompanionBuffer`,`placedDestinationResidualPhysicalBuffer`,`placedDestinationResidualLayout`].map(e=>[e,d[e]]))):null,exactSourceReleasePromise:null,destinationOwnershipTransferred:!1,destinationReturnScheduled:!1,destinationReturnPromise:null,destinationCleanupStarted:!1,destinationCleanupCompleted:!1,destinationActiveReadCount:0,destinationReadWaiters:new Set,warmArenaReleasePromise:null,auxiliaryDestroyed:!1,retireDestinationsOnSourceCleanup:!1,destroyed:new Set,initializationFence:ge,stageStorageAllocation:h,destinationStorageAllocation:P,finalizedPlacementArtifact:null,positionEpochFloorReceipt:null},g=()=>{Kn(m),m.retireDestinationsOnSourceCleanup===!0&&!m.reactionWarmArenaLease&&Jn(m),m.lifecycle.releaseStatus=`released-after-final-consumer-queue-ordered`,m.lifecycle.releaseReason=null,m.completion.status=`placement-consumer-completed`},y=w(Jt,e,{producerOutput:d,cleanup:g});return m.sourceFamilyCleanup=g,m.sourceFamilyCleanupClaim=y,Object.defineProperty(d,"queueOrderedCleanupClaim",{value:y,enumerable:!1}),Object.freeze(d),_&&Ln(_,d,e),un.add(d),dn.set(d,m),Yn(m),te=!0,d}catch(t){let n=k(e,pe);if(_)try{Vn(_,{device:e,completionFence:n,abandon:!0})}catch{}throw t}}finally{I&&!te&&I.release().catch(()=>{})}}export{_t as A,K as B,rr as C,Me as D,Ne as E,G as F,ce as G,q as H,fe as I,W as L,pt as M,de as N,Mt as O,pe as P,ue as R,ir as S,Ut as T,Oe as U,Ee as V,Ae as W,hr as _,Xn as a,tr as b,fr as c,Bn as d,Vn as f,In as g,$n as h,dr as i,Pt as j,It as k,mr as l,er as m,Pn as n,nr as o,lr as p,ur as r,Qn as s,cr as t,zn as u,Kt as v,Gt as w,ar as x,Qt as y,ke as z};
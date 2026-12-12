import{t as e}from"./preload-helper-CwQZjUKM.js";import{bh as t,yh as n}from"./src-oZ0GA3-S.js";import{$n as r,Jn as i,Mn as a,_r as o,pn as s,qn as c,rr as l,ur as u}from"./wgsl-B6YCoM1U.js";import"./schroederSpatialMechanicsFieldView-CoHsl554.js";import{It as d,Sn as f,bn as p,xn as m,yn as h}from"./sphGpuBuffers-cP07b0UB.js";import{s as g}from"./responseFunctionGpu-BG4xluoJ.js";import{A as _,M as v,O as y,P as b,_ as x,c as S,f as C,g as w,j as T,m as E,x as D,y as O}from"./webgpuComputeLayout-40Q0HyHX.js";import{a as k,c as A,i as j,o as M,s as N}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{c as P,n as ee,t as F}from"./sphExactMassWgsl-DwXztSAS.js";import{U as I,i as L}from"./sphRetiredExactStubs-BQvXWzbB.js";import{B as R,D as te,f as ne,j as re,p as z}from"./schroederSpatialEpochGpu-DdmT3hpb.js";import{n as ie}from"./sphGpuReadbackTelemetry-Df-9bovo.js";import{n as ae}from"./lawActivationReceiptRing-DsPu4dvG.js";import{a as B,c as oe,f as V,i as se,n as ce,o as le,s as ue,t as H,u as de}from"./sphReactionMotionEnvelope-CVFxTFA4.js";function fe(e=null){let t=e?.phaseCarrierPlan,n=Number(t?.lineageCapacity),r=Number(e?.particleCount);return t?.schema===`peercompute.ulg.sph-phase-carrier-plan.v2`&&Number(t.phaseLaneCount)===4&&Number.isSafeInteger(n)&&n>0&&n*4===r?n:0}var U=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8,INDIRECT:256}),pe=`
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
`,me=`
${pe}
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
`;function W({device:e,particleCount:t,boxM:n,originM:r=[0,0,0],maximumContactRadiusM:i,minCellEdgeM:a=0,reactionCount:o,reactionRecordStrideVec4s:s,stateStrideVec4s:c=2,thermoStrideVec4s:l=3,canonicalSsDirectoryMode:u=!1}={}){if(!(t>0)||!(i>=0)||!(o>=0))throw TypeError(`Reaction dormancy needs particles, a contact radius and a reaction count`);let d=Math.max(Number(a)||0,i,Math.max(...n)/4096);if(!(d>0))throw TypeError(`Reaction dormancy needs a positive cell edge`);let f=e=>n.map(t=>Math.max(1,Math.ceil(t/e)));for(;f(d).reduce((e,t)=>e*t,1)>1<<20;)d*=1.25;let p=f(d),m=p[0]*p[1]*p[2],h=u?Math.max(64,t):Math.max(m,Math.min(65536,t)),g=[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`read-only-storage`].map((e,t)=>E(t,e)),_=[...g,E(10,`read-only-storage`)],v=Object.fromEntries([`reset_cells`,`scatter_sources`,`classify_sources`,`finalize_dispatch`].map(t=>[t,x(e,{cacheKey:`ulg-reaction-dormancy-${t}.v2`,label:`ulg-reaction-dormancy-${t}`,code:pe,entryPoint:t,bindings:g})])),y=null;function b(){return y||=Object.fromEntries([`reset_cells_ss`,`reduce_ss_cells`,`classify_sources_ss`,`finalize_dispatch`].map(t=>[t,x(e,{cacheKey:`ulg-reaction-dormancy-ss-${t}.v1`,label:`ulg-reaction-dormancy-ss-${t}`,code:me,entryPoint:t,bindings:_})])),y}let S=e.createBuffer({label:`ulg-reaction-dormancy-params`,size:96,usage:U.UNIFORM|U.COPY_DST}),C=new ArrayBuffer(96),T=new Uint32Array(C),D=new Float32Array(C),O=new Int32Array(C);T.set([t,...p],0),T.set([c,l,o,s],4),D.set([d,i,0,0],8),D.set([...n,0],12),D.set([...r,0],16),O.set([0,0,0,0],20),e.queue.writeBuffer(S,0,C);let k=e.createBuffer({label:u?`ulg-reaction-dormancy-ss-cells`:`ulg-reaction-dormancy-cells`,size:h*8,usage:U.STORAGE}),A=null;function j(){return h>=m?k:(A||=e.createBuffer({label:`ulg-reaction-dormancy-fallback-dense-cells`,size:m*8,usage:U.STORAGE}),A)}let M=e.createBuffer({label:`ulg-reaction-dormant`,size:Math.max(16,t*4),usage:U.STORAGE|U.COPY_SRC}),N=e.createBuffer({label:`ulg-reaction-dormancy-counts`,size:32,usage:U.STORAGE|U.INDIRECT|U.COPY_SRC}),P=e.createBuffer({label:`ulg-reaction-dormancy-active-indices`,size:Math.max(16,t*4),usage:U.STORAGE|U.COPY_SRC}),ee=e.createBuffer({label:`ulg-reaction-dormancy-uncertainty-placeholder`,size:16,usage:U.STORAGE}),F=0,I=0,L=0,R=0,te=0,ne=0,re=0;return Object.freeze({cells:p,canonicalSsDirectoryMode:u,cellEdgeFloorM:d,dormantBuffer:M,countBuffer:N,activeIndicesBuffer:P,indirectDispatchBuffer:N,indirectDispatchOffset:16,encode(n,{stateBuffer:r,thermoBuffer:i,reactionRecordBuffer:a,proposalBuffer:o,proposalByteLength:s,uncertaintyBuffer:c=null,uncertaintyWordOffset:l=0,writeInvalidProposalOnDormant:u=!1,spatialDirectoryBuffer:d=null,spatialBaseGridSpacingM:f=0,spatialMinLevel:p=0,spatialMaxLevel:g=0}){let _=+!!c,y=Math.max(0,Math.trunc(Number(l)||0)),x=+!!u,T=e?.limits?.maxStorageBuffersPerShaderStage,E=!!(d&&Number(f)>0&&(T==null||T>=10)),A=E?Number(f):0,z=E?Math.trunc(Number(p)||0):0,ie=E?Math.trunc(Number(g)||0):0,ae=+!!E;(_!==F||y!==I||x!==L||A!==R||z!==te||ie!==ne||ae!==re)&&(F=_,I=y,L=x,R=A,te=z,ne=ie,re=ae,D[10]=_,D[11]=y,D[15]=x,D[19]=A,O.set([z,ie,ae,0],20),e.queue.writeBuffer(S,0,C));let B=c??ee;if(E){let c=b(),l=w(e,{label:`ulg-reaction-dormancy-ss-bg`,layout:c.reset_cells_ss.bindGroupLayout,entries:[...[S,r,i,a,k,M,N].map((e,t)=>({binding:t,resource:{buffer:e}})),{binding:7,resource:{buffer:o,offset:0,size:s??o.size}},{binding:8,resource:{buffer:P}},{binding:9,resource:{buffer:B}},{binding:10,resource:{buffer:d}}]}),u=n.beginComputePass({label:`ulg-reaction-dormancy-ss`});u.setBindGroup(0,l);for(let[e,n]of[[`reset_cells_ss`,Math.ceil(Math.max(h,4)/64)],[`reduce_ss_cells`,Math.ceil(Math.max(h,1)/64)],[`classify_sources_ss`,Math.ceil(t/64)],[`finalize_dispatch`,1]])u.setPipeline(c[e].pipeline),u.dispatchWorkgroups(n);u.end();return}let oe=w(e,{label:`ulg-reaction-dormancy-bg`,layout:v.reset_cells.bindGroupLayout,entries:[...[S,r,i,a,j(),M,N].map((e,t)=>({binding:t,resource:{buffer:e}})),{binding:7,resource:{buffer:o,offset:0,size:s??o.size}},{binding:8,resource:{buffer:P}},{binding:9,resource:{buffer:B}}]}),V=n.beginComputePass({label:`ulg-reaction-dormancy`});V.setBindGroup(0,oe);for(let[e,n]of[[`reset_cells`,Math.ceil(Math.max(m,4)/64)],[`scatter_sources`,Math.ceil(t/64)],[`classify_sources`,Math.ceil(t/64)],[`finalize_dispatch`,1]])V.setPipeline(v[e].pipeline),V.dispatchWorkgroups(n);V.end()},destroy(){A?.destroy();for(let e of[S,k,M,N,P,ee])e.destroy()}})}var he=`peercompute.ulg.schroeder-spatial-reaction-discovery-proposal.v1`,ge=le,_e=se,ve=`canonical-reaction-exact-current-state-v1`,ye=`reaction-discovery`,be=`v12-zero-failure-biased-activation-watch`,xe=Object.freeze([`partnerParticleIndex:f32`,`reactionIndex:f32`,`reactantRole:f32`,`distanceSquaredM2:f32`]),Se=Object.freeze(`sourceDispatchCount:u32.directoryAdmissionCount:u32.directoryRejectionCount:u32.candidateVisitCount:u32.compatiblePairCount:u32.malformedTraversalCount:u32.proposalCount:u32.sealedRowCount:u32.sourceIdentityRejectionCount:u32.supportProfileId:u32.generationId:u32.supportEpoch:u32.particleCount:u32.reactionCount:u32.privateLookupBuildCount:u32.overflowCount:u32.ruleIndexPairLookupCount:u32.ruleIndexPairMissCount:u32.ruleIndexRuleVisitCount:u32.fullRuleScanRuleVisitCount:u32.maximumDisplacementBits:u32.displacementCertificateStatusBits:u32.authorityActiveCount:u32.currentActiveCount:u32.exactCellTreeNodeVisitCount:u32.exactCellTreeLeafVisitCount:u32.exactCellTreeMemberVisitCount:u32`.split(`.`)),Ce=64,we=3,Te=we*4,Ee=ce,De=112,Oe=1065353216,ke=20,Ae=21,je=22,Me=23,Ne=24,Pe=25,Fe=26,Ie=H,Le=0,G=1,Re=Uint32Array.BYTES_PER_ELEMENT,ze=4*Uint32Array.BYTES_PER_ELEMENT,Be=`peercompute.ulg.schroeder-spatial-reaction-rule-index.v1`,Ve=0,He=1,Ue=4,We=4,Ge=8,Ke=new WeakMap,qe=new WeakMap,K=new WeakMap,Je=new WeakMap,q={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},Ye={READ:globalThis.GPUMapMode?.READ??1};function Xe(e){if(!e?.lost?.then)return null;let t=Je.get(e);if(t)return t;t={observed:!1,promise:null},Je.set(e,t);let n=()=>(t.observed=!0,`device-terminal`);return t.promise=Promise.resolve(e.lost).then(n,n),t}function Ze(e,t){let n=e instanceof Error?e:Error(String(e));try{return Object.defineProperty(n,"reactionActivationObservationMapAsyncCount",{value:t,enumerable:!1,configurable:!1,writable:!1}),n}catch{let e=Error(n.message,{cause:n});return e.name=n.name,Object.defineProperty(e,"reactionActivationObservationMapAsyncCount",{value:t}),e}}function J(e,t=Error){let n=e instanceof Error?e:new t(String(e));try{return Object.defineProperties(n,{code:{value:B},reactionActivationObservationFatal:{value:!0}}),n}catch{let e=new t(n.message,{cause:n});return e.code=B,e.reactionActivationObservationFatal=!0,e}}function Qe(e,t,n=4294967295){if(typeof e!=`number`||!Number.isSafeInteger(e)||e<1||e>n)throw RangeError(`${t} must be an integer in [1, ${n}]`);return e}function $e(e,t){let n=e?.limits?.[t];if(typeof n!=`number`||!Number.isSafeInteger(n)||n<1)throw RangeError(`reaction discovery requires exact device.limits.${t}`);return n}function et(e){let t=Object.freeze({maxBufferSize:$e(e,`maxBufferSize`),maxStorageBufferBindingSize:$e(e,`maxStorageBufferBindingSize`),maxUniformBufferBindingSize:$e(e,`maxUniformBufferBindingSize`),maxStorageBuffersPerShaderStage:$e(e,`maxStorageBuffersPerShaderStage`),maxComputeWorkgroupsPerDimension:$e(e,`maxComputeWorkgroupsPerDimension`)});if(t.maxStorageBuffersPerShaderStage<Ge)throw RangeError(`reaction discovery requires eight storage buffers per shader stage`);return t}function tt(e,t,n=2**53-1){let r=1;for(let i of e){if(!Number.isSafeInteger(i)||i<1)throw RangeError(`${t} factors must be positive safe integers`);if(r>Math.floor(n/i))throw RangeError(`${t} exceeds its exact integer domain`);r*=i}return r}function nt(e,t){if(typeof e!=`number`||!Number.isFinite(e)||e<=0)throw RangeError(`${t} must be a positive finite number`);return e}function rt(e,t,n){return e?.active===!0&&typeof e.beginEncoderSpan==`function`&&typeof e.endEncoderSpan==`function`?e.beginEncoderSpan(t,n):null}function it(e,t,n){n&&e.endEncoderSpan(t,n)}function at(e,t,n){if(!t||M(t)!==e||!N(t,e))throw TypeError(`${n} must be a live buffer on the canonical generation device`);return t}function ot(e,t,n){if(!Number.isSafeInteger(t)||t<4)throw RangeError(`${n} requires an exact positive byte length`);if(typeof e?.size!=`number`||!Number.isSafeInteger(e.size)||e.size<t)throw RangeError(`${n} has ${String(e?.size)} bytes; ${t} required`);return e}function st(e,t,n,r){return lt(r,t,n),ot(e,t,n),ct(r,e.size,n),e}function Y(e,t){return{buffer:e,offset:0,size:t}}function ct(e,t,n){if(!Number.isSafeInteger(t)||t<4)throw RangeError(`${n} byte length is not safely addressable`);if(t>e.maxBufferSize)throw RangeError(`${n} requires ${t} bytes; maxBufferSize is ${e.maxBufferSize}`);return t}function lt(e,t,n){if(ct(e,t,n),t>e.maxStorageBufferBindingSize)throw RangeError(`${n} requires ${t} bytes; maxStorageBufferBindingSize is ${e.maxStorageBufferBindingSize}`);return t}function ut(e,t,n){if(ct(e,t,n),t>e.maxUniformBufferBindingSize)throw RangeError(`${n} requires ${t} bytes; maxUniformBufferBindingSize is ${e.maxUniformBufferBindingSize}`);return t}function dt(e,t,n,r,i){ct(t,r,n);let a=j(e.createBuffer({label:n,size:r,usage:i}),e);if(a?.size!==r){try{a?.destroy?.()}catch{}throw RangeError(`${n} was not created at its exact requested size`)}return a}function ft(e,t,n){ct({maxBufferSize:t},e,n);let r=4;for(;r<e;){if(r>Math.floor(t/2))throw RangeError(`${n} cannot grow to an exact power-of-two capacity`);r*=2}return r}function pt(e){let t=Ke.get(e);return t||(t=new Map,Ke.set(e,t)),t}function mt(e,t,n,{particleCount:r,reactionCount:i,maximumContactRadiusM:a}){let o=Array.from(n?.boxM??[],Number),s=Array.from(n?.originM??[0,0,0],Number);if(o.length!==3||o.some(e=>!Number.isFinite(e)||e<=0)||s.length!==3||s.some(e=>!Number.isFinite(e)))throw TypeError(`reactionDormancy needs a positive boxM [x, y, z] and a finite originM`);let c=Math.max(0,Number(n.minCellEdgeM)||0),l=[r,i,a,...o,...s,c].join(`|`);t.reactionDormancyStages??=new Map;let u=t.reactionDormancyStages.get(l);return u||(u=W({device:e,particleCount:r,boxM:o,originM:s,maximumContactRadiusM:Math.max(0,a),minCellEdgeM:c,reactionCount:i,reactionRecordStrideVec4s:we,stateStrideVec4s:2,thermoStrideVec4s:3,canonicalSsDirectoryMode:!0}),t.reactionDormancyStages.set(l,u)),u}function ht(e){if(!e||typeof e!=`object`)throw TypeError(`reaction discovery runtime allocation ownership requires the exact device`);let t=new Set,n=Ke.get(e);if(n instanceof Map){for(let e of n.values())if(!(!e||e.destroyed)){for(let n of[e.proposalBuffer,e.evidenceBuffer,e.evidenceReadbackBuffer,e.activationObservationWordBuffer,e.activationObservationReadbackBuffer,e.expectationBuffer,e.paramsBuffer,e.reactionRecordBuffer])n&&typeof n==`object`&&typeof n.destroy==`function`&&t.add(n);for(let n of e.reactionDormancyStages?.values?.()??[])for(let e of[n?.dormantBuffer,n?.countBuffer,n?.activeIndicesBuffer,n?.indirectDispatchBuffer])e&&typeof e==`object`&&typeof e.destroy==`function`&&t.add(e)}}return Object.freeze({schema:`peercompute.ulg.schroeder-spatial-reaction-discovery-runtime-allocation-ownership.v0`,status:`spatial-reaction-discovery-runtime-allocation-ownership-complete`,allocationCount:t.size,buffers:Object.freeze([...t])})}function gt({device:e,limits:t,generation:n,directoryAbiVersion:r,expectationBufferByteLength:i,proposalBytes:a,localReactionRecordBytes:o,observeGpuEvidence:s=!1,captureActivationObservation:c=!1}){let l=n?.execution?.arenaIndex;if(!Number.isInteger(l)||l<0)throw TypeError(`reaction discovery requires a canonical generation arena index`);if(r!==1&&r!==2)throw RangeError(`unsupported reaction discovery arena ABI version: ${r}`);if(!Number.isInteger(i)||i<4)throw RangeError(`reaction discovery expectation buffer byte length must be positive`);lt(t,a,`reaction discovery proposal buffer`),lt(t,27*Uint32Array.BYTES_PER_ELEMENT,`reaction discovery evidence buffer`),ut(t,i,`reaction discovery expectation buffer`),ut(t,De,`reaction discovery params buffer`),s===!0&&ct(t,27*Uint32Array.BYTES_PER_ELEMENT,`reaction discovery evidence readback buffer`),c===!0&&(lt(t,ze,`reaction discovery activation control buffer`),ct(t,Re,`reaction discovery activation readback buffer`)),o>0&&lt(t,o,`reaction discovery reaction record buffer`);let u=pt(e),d=`${r}:${l}`,f=u.get(d)||null;if(f?.inUse===!0)if(f.generation?.execution?.released===!0){if(f.sourceReadLease===f.lease)throw Error(`reaction discovery arena ${l} remains pinned by a retained consumer read`);if(f.activationObservationLease===f.lease)throw Error(`reaction discovery arena ${l} remains pinned by a pending activation observation`);f.inUse=!1,f.generation=null,f.generationId=null,f.lease=null}else throw Error(`reaction discovery arena ${l} is already leased by generation ${f.generationId}`);if(f?.inUse===!1&&f.generation&&f.generation.execution?.released!==!0)throw Error(`reaction discovery arena ${l} remains quarantined by live generation ${f.generationId}`);let p=0;if((!f||f.destroyed===!0)&&(f={arenaKey:d,arenaIndex:l,directoryAbiVersion:r,expectationBufferByteLength:i,proposalBuffer:null,proposalCapacityBytes:0,evidenceBuffer:null,evidenceReadbackBuffer:null,activationObservationWordBuffer:null,activationObservationReadbackBuffer:null,expectationBuffer:null,paramsBuffer:null,reactionRecordBuffer:null,reactionRecordCapacityBytes:0,generation:null,generationId:null,inUse:!1,lease:null,sourceReadLease:null,activationObservationLease:null,destroyed:!1,totalBufferCreationCount:0,acquisitionCount:0},u.set(d,f)),f.directoryAbiVersion!==r||f.expectationBufferByteLength!==i)throw Error(`reaction discovery arena ${l} ABI identity mismatch`);f.proposalCapacityBytes<a&&(f.proposalBuffer?.destroy?.(),f.proposalCapacityBytes=ft(a,Math.min(t.maxBufferSize,t.maxStorageBufferBindingSize),`reaction discovery cached proposal buffer`),lt(t,f.proposalCapacityBytes,`reaction discovery cached proposal buffer`),f.proposalBuffer=dt(e,t,`ulg-schroeder-spatial-reaction-discovery-proposals-arena-${l}`,f.proposalCapacityBytes,q.STORAGE|q.COPY_SRC),p+=1),f.evidenceBuffer||(f.evidenceBuffer=dt(e,t,`ulg-schroeder-spatial-reaction-discovery-evidence-arena-${l}`,27*Uint32Array.BYTES_PER_ELEMENT,q.STORAGE|q.COPY_SRC|q.COPY_DST),p+=1),s===!0&&!f.evidenceReadbackBuffer&&(f.evidenceReadbackBuffer=dt(e,t,`ulg-schroeder-spatial-reaction-discovery-evidence-readback-arena-${l}`,27*Uint32Array.BYTES_PER_ELEMENT,q.MAP_READ|q.COPY_DST),p+=1),c===!0&&!f.activationObservationWordBuffer&&(f.activationObservationWordBuffer=dt(e,t,`ulg-schroeder-spatial-reaction-activation-word-arena-${l}`,ze,q.STORAGE|q.COPY_SRC|q.COPY_DST),p+=1),c===!0&&!f.activationObservationReadbackBuffer&&(f.activationObservationReadbackBuffer=dt(e,t,`ulg-schroeder-spatial-reaction-activation-readback-arena-${l}`,Re,q.MAP_READ|q.COPY_DST),p+=1),f.expectationBuffer||(f.expectationBuffer=dt(e,t,`ulg-schroeder-spatial-reaction-discovery-expectation-v${r}-arena-${l}`,i,q.UNIFORM|q.COPY_DST),p+=1),f.paramsBuffer||(f.paramsBuffer=dt(e,t,`ulg-schroeder-spatial-reaction-discovery-params-arena-${l}`,De,q.UNIFORM|q.COPY_DST),p+=1),o>0&&f.reactionRecordCapacityBytes<o&&(f.reactionRecordBuffer?.destroy?.(),f.reactionRecordCapacityBytes=ft(o,Math.min(t.maxBufferSize,t.maxStorageBufferBindingSize),`reaction discovery cached reaction record buffer`),lt(t,f.reactionRecordCapacityBytes,`reaction discovery cached reaction record buffer`),f.reactionRecordBuffer=dt(e,t,`ulg-schroeder-spatial-reaction-discovery-records-arena-${l}`,f.reactionRecordCapacityBytes,q.STORAGE|q.COPY_DST),p+=1);let m=Object.freeze({arenaIndex:l,generationId:n.execution.generationId,acquisitionOrdinal:f.acquisitionCount+1});return f.acquisitionCount+=1,f.totalBufferCreationCount+=p,f.inUse=!0,f.generation=n,f.generationId=n.execution.generationId,f.lease=m,f.sourceReadLease=null,f.activationObservationLease=c===!0?m:null,{entry:f,lease:m,bufferCreationCount:p}}function _t(e,t){return!e||e.lease!==t||e.inUse!==!0||e.sourceReadLease===t?!1:(e.inUse=!1,e.lease=null,e.activationObservationLease=null,!0)}function vt(e){return e.releaseRequested!==!0||e.sourceReadCount>0||e.activationObservationInFlight===!0?!1:_t(e.arenaEntry,e.arenaLease)}function yt(e,t={}){return bt(e,t)}function bt(e,{device:t,generation:n,particleCount:r=n?.source?.sourceCount,reactionCount:i=e?.reactionCount,reactionTable:a=null,sourceStateBuffer:o=null,sourceThermoBuffer:s=null,sourceMechanicsBuffer:c=void 0}={},l=null){let u=(e,t)=>Object.freeze({schema:he,status:e,reason:t,ready:!1,admitted:!1}),d=qe.get(e),f=d!=null&&l===d,p=null;try{p=a?g(xt(a).combined,`reaction-table-combined-records-v2`):null}catch{return u(`schroeder-spatial-reaction-discovery-proposal-rejected-authenticity`,`reaction discovery proposal was not issued for this exact generation and buffer family`)}if(!d||d.proposal!==e||d.generation!==n||d.directoryAbiVersion!==n?.execution?.abiVersion||d.directoryAbiVersion!==e?.directoryAbiVersion||d.directoryBuffer!==n?.execution?.directoryBuffer||d.exactNearCellTree!==n?.exactNearCellTree||d.exactNearCellTree!==e?.exactNearCellTree||d.exactNearCellTreeBuffer!==e?.exactNearCellTreeBuffer||d.positionAuthorityStateBuffer!==(n?.source?.sourceStateBuffer??n?.source?.exactNearQueryProfile?.sourceStateBuffer)||d.sourceCurrentStateBuffer!==e?.sourceCurrentStateBuffer||d.sourceThermoBuffer!==e?.sourceThermoBuffer||d.sourceMechanicsBuffer!==e?.sourceMechanicsBuffer||!a||d.reactionTable!==a||d.reactionTableFingerprint!==p||d.reactionRecordBuffer!==e?.reactionRecordBuffer||d.reactionDiscoveryPayloadFingerprint!==e?.reactionDiscoveryPayloadFingerprint||d.reactionRuleIndex!==e?.reactionRuleIndex||d.displacementCertificateBuffer!==e?.displacementCertificateBuffer||!o||!s||d.sourceCurrentStateBuffer!==o||d.sourceThermoBuffer!==s||c!==void 0&&d.sourceMechanicsBuffer!==c||d.expectationBuffer!==e?.expectationBuffer||d.receipt!==e?.receipt)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-authenticity`,`reaction discovery proposal was not issued for this exact generation and buffer family`);if(e?.schema!==`peercompute.ulg.schroeder-spatial-reaction-discovery-proposal.v1`||e.ready!==!0||!f&&e.released===!0)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-contract`,`reaction discovery proposal is not a live submitted v1 artifact`);if(e.consumerId!==`reaction-discovery`||e.supportProfileId!==65538||e.proposalRowStrideFloats!==4||e.traversalCount!==1||e.privateLookupBuildCount!==0||e.fixedCandidateBuildCount!==0||e.exhaustiveTraversalCount!==0||e.candidateBudget!==null||e.fullReadbackPerformed!==!1||e.directoryAbiVersion!==1&&e.directoryAbiVersion!==2||e.directoryAbiVersion!==n?.execution?.abiVersion)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-invariants`,`reaction discovery proposal violates the exact-near residency contract`);if(e.generation!==n||e.generationId!==n?.execution?.generationId||!f&&n?.execution?.released===!0||!f&&n?.releaseScheduled===!0)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-generation`,`reaction discovery proposal is not bound to the live consumer generation`);if(e.particleCount!==r||e.reactionCount!==i)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-count`,`reaction discovery proposal count does not match the chemistry consumer`);if(!z(e.receipt))return u(`schroeder-spatial-reaction-discovery-proposal-rejected-receipt`,`reaction discovery proposal lacks an authentic finalized consumer receipt`);if(e.receipt.consumerId!==e.consumerId||e.receipt.supportProfileId!==e.supportProfileId||e.receipt.generationId!==e.generationId)return u(`schroeder-spatial-reaction-discovery-proposal-rejected-receipt-identity`,`reaction discovery receipt identity does not match the artifact`);if(!e.proposalBuffer||!e.evidenceBuffer||!e.reactionRecordBuffer||!e.directoryBuffer||!e.exactNearCellTree||!e.exactNearCellTreeBuffer||!e.expectationBuffer||!e.positionAuthorityStateBuffer||!e.sourceCurrentStateBuffer||!e.sourceThermoBuffer||!e.displacementCertificateBuffer||e.displacementCertificateBuffer!==e.evidenceBuffer||!N(e.proposalBuffer,t)||!N(e.evidenceBuffer,t)||!N(e.reactionRecordBuffer,t)||!N(e.directoryBuffer,t)||e.exactNearCellTree!==n?.exactNearCellTree||!f&&e.exactNearCellTree?.released===!0||e.exactNearCellTreeBuffer!==e.exactNearCellTree?.treeBuffer||!N(e.exactNearCellTreeBuffer,t)||!N(e.expectationBuffer,t)||!N(e.positionAuthorityStateBuffer,t)||!N(e.sourceCurrentStateBuffer,t)||!N(e.sourceThermoBuffer,t)||!N(e.displacementCertificateBuffer,t))return u(`schroeder-spatial-reaction-discovery-proposal-rejected-device`,`reaction discovery buffers do not belong to the consumer device`);let m=r*4*Float32Array.BYTES_PER_ELEMENT;return e.proposalBufferByteLength!==m||!Number.isSafeInteger(e.proposalBuffer.size)||e.proposalBuffer.size<m?u(`schroeder-spatial-reaction-discovery-proposal-rejected-capacity`,`reaction discovery proposal buffer is smaller than its authenticated row set`):Object.freeze({schema:he,status:`schroeder-spatial-reaction-discovery-proposal-admitted`,reason:null,ready:!0,admitted:!0,generation:n,proposalBuffer:e.proposalBuffer,evidenceBuffer:e.evidenceBuffer,reactionRecordBuffer:e.reactionRecordBuffer,directoryBuffer:e.directoryBuffer,exactNearCellTree:e.exactNearCellTree,exactNearCellTreeBuffer:e.exactNearCellTreeBuffer,expectationBuffer:e.expectationBuffer,positionAuthorityStateBuffer:e.positionAuthorityStateBuffer,sourceCurrentStateBuffer:e.sourceCurrentStateBuffer,sourceThermoBuffer:e.sourceThermoBuffer,sourceMechanicsBuffer:e.sourceMechanicsBuffer,displacementCertificateBuffer:e.displacementCertificateBuffer,particleCount:r,reactionCount:i,generationId:e.generationId,epochIdentity:e.epochIdentity,receipt:e.receipt})}function xt(e,{requireExactPrefixMirror:t=!1}={}){if(e?.schema!==`peercompute.ulg.sph-gpu-reaction-table.v1`)throw TypeError(`canonical reaction discovery requires a packed SPH reaction table`);let n=Qe(e.reactionCount,`reactionTable.reactionCount`,Ee);if(!(e.records instanceof Float32Array))throw TypeError(`reactionTable.records must be a Float32Array`);if(typeof SharedArrayBuffer==`function`&&e.records.buffer instanceof SharedArrayBuffer)throw TypeError(`reactionTable.records cannot use shared mutable storage`);let r=n*Te;if(e.records.length!==r)throw RangeError(`reactionTable.records has ${e.records.length} floats; exactly ${r} required`);let i=e.combinedRecords instanceof Float32Array?e.combinedRecords:e.records;if(typeof SharedArrayBuffer==`function`&&i.buffer instanceof SharedArrayBuffer)throw TypeError(`reactionTable.combinedRecords cannot use shared mutable storage`);if(i.length<r)throw RangeError(`reaction table combined records do not contain every reaction header`);if(t===!0&&e.combinedRecords instanceof Float32Array){for(let t=0;t<r;t+=1)if(!Object.is(e.records[t],i[t]))throw TypeError(`reaction table combined-record prefix does not match records`)}if(Object.hasOwn(e,`recordStrideFloats`)&&e.recordStrideFloats!==Te)throw RangeError(`reactionTable.recordStrideFloats must equal 12`);if(Object.hasOwn(e,`combinedRecordCount`)&&(!Number.isSafeInteger(e.combinedRecordCount)||e.combinedRecordCount!==i.length/4))throw RangeError(`reactionTable.combinedRecordCount is inconsistent`);return{reactionCount:n,combined:i}}function St({combined:e,reason:t}){let n=e.length%4==0?e.length/4:0;return Object.freeze({schema:Be,mode:`full-rule-scan`,modeCode:Ve,reason:t,upload:e,pairOffsetVec4s:0,pairCount:0,ruleOffsetVec4s:0,ruleCount:0,recordVec4Count:n})}function Ct({combined:e,reactionCount:t,allowIndex:n,fallbackReason:r=`material-pair-index-unavailable`}){if(n!==!0)return St({combined:e,reason:r});if(e.length%4!=0)return St({combined:e,reason:`reaction-record-prefix-not-vec4-aligned`});let i=new Map;for(let n=0;n<t;n+=1){let t=n*Te,r=Math.fround(e[t]),a=Math.fround(e[t+1]),o=Math.fround(e[t+3]),s=Math.fround(e[t+5]),c=Math.fround(e[t+6]),l=Math.fround(e[t+7]);if(Math.fround(e[t+8])!==1||!Number.isFinite(r)||!Number.isFinite(a)||r===a||!Number.isFinite(o)||!Number.isFinite(s)||s<=0||!Number.isFinite(c)||!Number.isFinite(l))continue;let u=Math.min(r,a),d=Math.max(r,a),f=`${u}:${d}`,p=i.get(f);p||(p={materialLo:u,materialHi:d,ruleIndexes:[]},i.set(f,p)),p.ruleIndexes.push(n)}let a=[...i.values()].sort((e,t)=>e.materialLo-t.materialLo||e.materialHi-t.materialHi),o=a.flatMap(e=>e.ruleIndexes),s=e.length/4,c=s+a.length,l=Math.ceil(o.length/We)*We,u=new Float32Array(e.length+a.length*Ue+l);u.set(e);let d=e.length,f=0;for(let e of a)u[d]=e.materialLo,u[d+1]=e.materialHi,u[d+2]=f,u[d+3]=e.ruleIndexes.length,d+=Ue,f+=e.ruleIndexes.length;return u.set(o,e.length+a.length*Ue),Object.freeze({schema:Be,mode:`material-pair-indexed`,modeCode:He,reason:null,upload:u,pairOffsetVec4s:s,pairCount:a.length,ruleOffsetVec4s:c,ruleCount:o.length,recordVec4Count:u.length/4})}function wt({reactionTable:e,combined:t,reactionCount:n,allowIndex:r,fallbackReason:i,reactionTableFingerprint:a}){if(r!==!0)return St({combined:t,reason:i});let o=K.get(e);if(o&&o.reactionTableFingerprint===a&&o.reactionCount===n&&o.combined===t)return o.reactionRuleIndex;let s=Ct({combined:t,reactionCount:n,allowIndex:r,fallbackReason:i});return K.set(e,{reactionTableFingerprint:a,reactionCount:n,combined:t,reactionRuleIndex:s}),s}function Tt(e){let{reactionCount:t,combined:n}=xt(e),r=0;for(let e=0;e<t;e+=1){let t=e*Te,i=n[t+8],a=n[t+5];Math.round(i)!==1||!Number.isFinite(a)||a<=0||(r=Math.max(r,Math.fround(a)))}return r}function Et({particleCount:e,reactionCount:t,maximumContactRadiusM:n,reactionRuleIndex:r,collectDiagnosticEvidence:i=!1,reactionMotionEnvelope:a=null,reactionDormancyEnabled:o=!1}){let s=new ArrayBuffer(De),c=new DataView(s);return c.setUint32(0,Qe(e,`particleCount`,Ee),!0),c.setUint32(4,Qe(t,`reactionCount`,Ee),!0),c.setUint32(8,we,!0),c.setUint32(12,u,!0),c.setFloat32(16,n>0?nt(n,`maximumContactRadiusM`):0,!0),c.setUint32(20,16,!0),c.setUint32(24,3,!0),c.setUint32(28,2,!0),c.setUint32(32,r.modeCode,!0),c.setUint32(36,r.pairOffsetVec4s,!0),c.setUint32(40,r.pairCount,!0),c.setUint32(44,r.ruleOffsetVec4s,!0),c.setUint32(48,r.ruleCount,!0),c.setUint32(52,r.recordVec4Count,!0),c.setUint32(56,+(i===!0),!0),c.setUint32(60,+(a?.thermalPhaseEvolutionEnabled===!0),!0),c.setUint32(64,a?.maxFutureSubsteps??0,!0),c.setUint32(68,+(a?.separationDisplacementEnabled===!0),!0),c.setUint32(72,a?.cflFactorF32Bits??0,!0),c.setUint32(76,a?.gridSpacingF32Bits??0,!0),c.setUint32(80,a?.boxDimsF32Bits?.[0]??0,!0),c.setUint32(84,a?.boxDimsF32Bits?.[1]??0,!0),c.setUint32(88,a?.boxDimsF32Bits?.[2]??0,!0),c.setUint32(92,+(a?.contactCorrectionEnabled===!0),!0),c.setUint32(96,+(o===!0),!0),s}function Dt(e){let r=e===2;if(!r&&e!==1)throw RangeError(`unsupported reaction discovery directory ABI version: ${e}`);let a=(r?i:c)({directoryBindingName:`spatial_directory`}),o=(r?t:n)({treeBindingName:`exact_near_cell_tree`,directoryBindingName:`spatial_directory`});return`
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
@group(0) @binding(8) var<uniform> spatial_expectation: ${r?`SchroederSpatialExactNearExpectationV2`:`SchroederSpatialExactNearExpectationV1`};
@group(0) @binding(9) var<uniform> params: ReactionDiscoveryParams;
@group(0) @binding(10) var<storage, read_write> reaction_activation_observation: array<atomic<u32>>;
@group(0) @binding(11) var<storage, read> reaction_active_indices: array<u32>;
@group(0) @binding(12) var<storage, read> reaction_active_counts: array<u32>;
// G4 reaction node scope (schroederReactionDormancyGpu.js): the dormancy
// stage, encoded just before this pass, writes this sentinel into the
// proposal row of every source with no feasible reaction pair this step. The
// pass reads its own row before overwriting it, so no binding is added.
const REACTION_DORMANCY_SENTINEL: vec4<f32> = vec4<f32>(-7.0, -7.0, -7.0, -7.0);

${a}
${o}
${V}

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
@compute @workgroup_size(${Ce})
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

@compute @workgroup_size(${Ce})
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
@compute @workgroup_size(${Ce})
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
@compute @workgroup_size(${Ce})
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
@compute @workgroup_size(${Ce})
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
@compute @workgroup_size(${Ce})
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

@compute @workgroup_size(${Ce})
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
`}var Ot=Dt(1),kt=Dt(2);function At(e){let t=e===2;if(e!==1&&!t){let t=TypeError(`reaction discovery does not support directory ABI version ${e}`);throw t.code=`ERR_SCHROEDER_REACTION_DISCOVERY_UNSUPPORTED_DIRECTORY_ABI`,t}return Object.freeze({directoryAbiVersion:e,expectationBufferByteLength:t?l:r,shaderCode:t?kt:Ot,cacheKeySuffix:`directory-v${e}`,exactNearCellTreeTraversal:t?`canonical-complete-binary-cell-aabb-leaf-streaming-v2`:`canonical-complete-binary-cell-aabb-leaf-streaming-v1`})}function jt(e,t){let n=e?.directoryAbiVersion,r=t?.execution?.abiVersion,i=At(n);if(r!==n){let e=TypeError(`reaction discovery authentication/generation directory ABI mismatch`);throw e.code=`ERR_SCHROEDER_REACTION_DISCOVERY_DIRECTORY_ABI_MISMATCH`,e}if(e.expectationUniformBytes!==i.expectationBufferByteLength||e.expectationData?.byteLength!==i.expectationBufferByteLength){let e=TypeError(`reaction discovery expectation ABI does not match the directory ABI`);throw e.code=`ERR_SCHROEDER_REACTION_DISCOVERY_EXPECTATION_ABI_MISMATCH`,e}return i}function Mt(e){let t=be,n=e.cacheKeySuffix,r=e.directoryAbiVersion,i=[E(7,`storage`),E(8,`uniform`),E(9,`uniform`),E(10,`storage`)],a=({cacheFamily:i,label:a,entryPoint:o,bindings:s})=>Object.freeze({cacheKey:`${i}.${t}.${n}`,label:`${a}-v${r}`,code:e.shaderCode,entryPoint:o,bindings:s});return Object.freeze({schema:`peercompute.ulg.schroeder-spatial-reaction-discovery-pipeline-descriptors.v0`,directoryAbiVersion:e.directoryAbiVersion,displacement:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-displacement`,label:`ulg-schroeder-spatial-reaction-discovery-displacement`,entryPoint:`prepare_displacement_certificate`,bindings:[E(0,`read-only-storage`),E(2,`read-only-storage`),E(7,`storage`),E(9,`uniform`)]}),proposal:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-proposal`,label:`ulg-schroeder-spatial-reaction-discovery-proposal`,entryPoint:`propose`,bindings:[E(0,`read-only-storage`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`read-only-storage`),E(4,`read-only-storage`),E(5,`read-only-storage`),E(6,`storage`),E(7,`storage`),E(8,`uniform`),E(9,`uniform`)]}),proposalActiveIndirect:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-proposal-active`,label:`ulg-schroeder-spatial-reaction-discovery-proposal-active`,entryPoint:`propose_active`,bindings:[E(0,`read-only-storage`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`read-only-storage`),E(4,`read-only-storage`),E(5,`read-only-storage`),E(6,`storage`),E(7,`storage`),E(8,`uniform`),E(9,`uniform`),E(11,`read-only-storage`),E(12,`read-only-storage`)]}),seal:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-proposal`,label:`ulg-schroeder-spatial-reaction-discovery-seal`,entryPoint:`seal`,bindings:[E(6,`storage`),E(7,`storage`),E(9,`uniform`)]}),sealActiveIndirect:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-seal-active`,label:`ulg-schroeder-spatial-reaction-discovery-seal-active`,entryPoint:`seal_active`,bindings:[E(6,`storage`),E(7,`storage`),E(9,`uniform`),E(12,`read-only-storage`)]}),activationMotionBounds:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-activation-bounds`,label:`ulg-schroeder-spatial-reaction-discovery-activation-bounds`,entryPoint:`prepare_activation_motion_bounds`,bindings:[E(0,`read-only-storage`),E(1,`read-only-storage`),E(2,`read-only-storage`),E(9,`uniform`),E(10,`storage`)]}),activationMotionWatch:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-activation-watch`,label:`ulg-schroeder-spatial-reaction-discovery-activation-watch`,entryPoint:`watch_activation_motion_envelope`,bindings:[E(1,`read-only-storage`),E(2,`read-only-storage`),E(3,`read-only-storage`),E(4,`read-only-storage`),E(5,`read-only-storage`),E(7,`storage`),E(8,`uniform`),E(9,`uniform`),E(10,`storage`)]}),activationObservationWithMotion:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-activation`,label:`ulg-schroeder-spatial-reaction-discovery-activation`,entryPoint:`seal_activation_motion_watch`,bindings:i}),activationObservationWithoutMotion:a({cacheFamily:`ulg-schroeder-spatial-reaction-discovery-activation`,label:`ulg-schroeder-spatial-reaction-discovery-activation`,entryPoint:`reduce_activation_watch`,bindings:i})})}function Nt({directoryAbiVersion:e=1}={}){return Mt(At(e))}function Pt({directoryAbiVersions:e=[1,2]}={}){return e.flatMap(e=>{let t=Nt({directoryAbiVersion:e});return[t.displacement,t.proposal,t.seal,t.activationMotionBounds,t.activationMotionWatch,t.activationObservationWithMotion,t.activationObservationWithoutMotion]})}function Ft({authentication:e,proposalBuffer:t,evidenceBuffer:n,observedEvidence:r=null,byteLength:i,capacityByteLength:a=i}){let s=r!=null;return Object.freeze({schema:o,status:`schroeder-spatial-exact-near-gpu-authenticated`,gpuAuthenticated:!0,consumerId:e.consumerId,supportProfileId:e.supportProfileId,generationId:e.generationId,epochIdentity:e.epochIdentity,traversalCount:1,candidateVisitCount:r?.candidateVisitCount??0,exactCellTreeNodeVisitCount:r?.exactCellTreeNodeVisitCount??0,exactCellTreeLeafVisitCount:r?.exactCellTreeLeafVisitCount??0,exactCellTreeMemberVisitCount:r?.exactCellTreeMemberVisitCount??0,consumerMaskHitCount:r?.compatiblePairCount??0,migratedProposalCount:r?.proposalCount??0,ruleIndexPairLookupCount:r?.ruleIndexPairLookupCount??0,ruleIndexPairMissCount:r?.ruleIndexPairMissCount??0,ruleIndexRuleVisitCount:r?.ruleIndexRuleVisitCount??0,fullRuleScanRuleVisitCount:r?.fullRuleScanRuleVisitCount??0,candidateBytesRequired:i,candidateBytesAdmitted:i,candidateBytesCapacity:a,candidateOverflowBytes:0,privateLookupBuildCount:0,fixedCandidateBuildCount:0,exhaustiveTraversalCount:0,overflowed:!1,partialPublication:!1,fallbackObserved:!1,fullReadbackPerformed:!1,residentCounterBuffer:n,residentProposalBuffer:t,residentCountersObserved:s,compactReadbackByteLength:s?27*Uint32Array.BYTES_PER_ELEMENT:0,observationMode:s?`explicit-compact-diagnostic-observation`:`gpu-resident-seal-unobserved`,failClosedSealDispatchCount:1})}async function It({device:e,generation:t,sphParticleState:n=null,sphParticleUpload:r=null,positionAuthorityStateBuffer:i=null,sourceStateBuffer:a=null,sourceThermoBuffer:o=null,sourceMechanicsBuffer:s=null,reactionTable:c,reactionMotionEnvelope:l=null,boxDimsM:d=null,reactionRecordBuffer:f=null,gpuTimestampRecorder:p=null,collectGpuResidentDiagnosticEvidence:m=!1,observeGpuEvidence:h=!1,captureActivationObservation:_=!1,reactionDormancy:v=null}={}){if(!e?.createBuffer||!e.queue?.writeBuffer||!e.queue?.submit)throw TypeError(`canonical reaction discovery requires a WebGPU-like device`);let y=et(e);if(typeof m!=`boolean`)throw TypeError(`collectGpuResidentDiagnosticEvidence must be a boolean`);if(typeof _!=`boolean`)throw TypeError(`captureActivationObservation must be a boolean`);if(l!=null&&!de(l))throw TypeError(`reactionMotionEnvelope must be an exact sealed reaction motion envelope`);if(l&&_!==!0)throw TypeError(`reactionMotionEnvelope requires captureActivationObservation`);l&&ue(l,d,`reaction discovery boxDimsM`);let b=Qe(t?.source?.sourceCount,`generation.source.sourceCount`,Ee);if(n?.particleCount!=null&&n.particleCount!==b)throw RangeError(`reaction discovery particle count does not match the canonical epoch`);let{reactionCount:S,combined:C}=xt(c,{requireExactPrefixMirror:_===!0});_===!0&&oe(C,S,`reactionTable`);let T=g(C,`reaction-table-combined-records-v2`),E=wt({reactionTable:c,combined:C,reactionCount:S,allowIndex:f==null&&S>1,fallbackReason:f?`borrowed-caller-reaction-record-buffer`:`single-reaction-full-scan-is-cheaper`,reactionTableFingerprint:T}),D=E.upload,O=k(D),A=Tt(c),j=at(e,a||r?.stateBuffer,`reaction discovery sourceStateBuffer`),M=t?.source?.sourceStateBuffer??t?.source?.exactNearQueryProfile?.sourceStateBuffer??null,N=at(e,i||M,`reaction discovery positionAuthorityStateBuffer`);if(!M||N!==M)throw TypeError(`reaction discovery position authority must be the exact source-state buffer retained by the canonical generation`);let P=at(e,o||r?.thermoBuffer,`reaction discovery sourceThermoBuffer`),ee=l||s!=null?at(e,s,`reaction discovery sourceMechanicsBuffer`):null,F=at(e,t?.source?.sourceBuffer??t?.source?.activeNodeBuffer,`reaction discovery canonical sourceBuffer`),I=tt([b,2,4,Float32Array.BYTES_PER_ELEMENT],`reaction discovery state buffer byte length`),L=tt([b,3,4,Float32Array.BYTES_PER_ELEMENT],`reaction discovery thermo buffer byte length`),re=tt([b,8,4,Float32Array.BYTES_PER_ELEMENT],`reaction discovery mechanics buffer byte length`);st(j,I,`reaction discovery sourceStateBuffer`,y),st(N,I,`reaction discovery positionAuthorityStateBuffer`,y),st(P,L,`reaction discovery sourceThermoBuffer`,y),ee&&st(ee,re,`reaction discovery sourceMechanicsBuffer`,y);let z=te(t,{device:e,runtime:t.runtime,consumerId:ye,supportProfileId:u,sourceBuffer:F,expected:{generationId:t.execution?.generationId,sourceCount:b,storageGeneration:t.execution?.storageGeneration,physicsTick:t.execution?.physicsTick,physicsSubstep:t.execution?.physicsSubstep,positionEpoch:t.execution?.positionEpoch,topologyEpoch:t.execution?.topologyEpoch,supportEpoch:t.execution?.supportEpoch}});if(z?.ready!==!0||z.authenticated!==!0)throw TypeError(z?.reason||`reaction discovery could not authenticate the canonical generation`);let B=jt(z,t),V=at(e,z.directoryBuffer,`reaction discovery canonical directoryBuffer`),se=R(t?.exactNearCellTree,{device:e,spatialExecution:t?.execution,supportProfileId:u});if(se.ready!==!0)throw TypeError(`reaction discovery requires the submitted same-epoch exact-near cell tree`);let ce=at(e,se.treeBuffer,`reaction discovery exactNearCellTreeBuffer`);st(V,V.size,`reaction discovery canonical directoryBuffer`,y),st(ce,ce.size,`reaction discovery exactNearCellTreeBuffer`,y),lt(y,D.byteLength,`reaction discovery reaction record buffer`);let le=tt([b,4,Float32Array.BYTES_PER_ELEMENT],`reaction discovery proposal buffer byte length`);lt(y,le,`reaction discovery proposal buffer`),ut(y,B.expectationBufferByteLength,`reaction discovery expectation buffer`),ut(y,De,`reaction discovery params buffer`);let H=Math.max(1,Math.ceil(b/Ce));if(!Number.isSafeInteger(H)||H>y.maxComputeWorkgroupsPerDimension)throw RangeError(`reaction discovery requires ${H} workgroups; device limit is ${y.maxComputeWorkgroupsPerDimension}`);let fe=gt({device:e,limits:y,generation:t,directoryAbiVersion:B.directoryAbiVersion,expectationBufferByteLength:B.expectationBufferByteLength,proposalBytes:le,localReactionRecordBytes:f?0:D.byteLength,observeGpuEvidence:h===!0,captureActivationObservation:_===!0}),{entry:U,lease:pe}=fe;try{let n=f?at(e,f,`reaction discovery reactionRecordBuffer`):U.reactionRecordBuffer;st(n,D.byteLength,`reaction discovery reactionRecordBuffer`,y),e.queue.writeBuffer(n,0,D);let r=U.proposalBuffer,i=new Uint32Array(27);i[9]=u,i[10]=z.generationId,i[11]=z.epochIdentity.supportEpoch,i[12]=b,i[13]=S,i[Ae]=Oe;let a=U.evidenceBuffer,o=h===!0?U.evidenceReadbackBuffer:null,s=_===!0?U.activationObservationWordBuffer:null,d=_===!0?U.activationObservationReadbackBuffer:null,g=a,k=U.expectationBuffer,M=U.paramsBuffer;ot(k,B.expectationBufferByteLength,`reaction discovery expectationBuffer`),e.queue.writeBuffer(k,0,z.expectationData);let F=v?mt(e,U,v,{particleCount:b,reactionCount:S,maximumContactRadiusM:A}):null;e.queue.writeBuffer(M,0,Et({particleCount:b,reactionCount:S,maximumContactRadiusM:A,reactionRuleIndex:E,collectDiagnosticEvidence:m===!0||h===!0,reactionMotionEnvelope:l,reactionDormancyEnabled:!!F})),e.queue.writeBuffer(a,0,i),_===!0&&(e.queue.writeBuffer(s,0,new Uint32Array([Le,0,0,0])),e.queue.writeBuffer(d,0,new Uint32Array([Le])));let R=Mt(B),te=x(e,R.displacement),oe=!!(F&&h!==!0&&_!==!0&&Number(e?.limits?.maxStorageBuffersPerShaderStage??0)>=10&&F.indirectDispatchBuffer&&F.activeIndicesBuffer),ue=x(e,oe?R.proposalActiveIndirect:R.proposal),de=x(e,oe?R.sealActiveIndirect:R.seal),me=l?x(e,R.activationMotionBounds):null,W=l?x(e,R.activationMotionWatch):null,ge=_===!0?x(e,l?R.activationObservationWithMotion:R.activationObservationWithoutMotion):null,be=w(e,{label:`ulg-schroeder-spatial-reaction-discovery-proposal-bindings`,layout:ue.bindGroupLayout,entries:[{binding:0,resource:Y(N,I)},{binding:1,resource:Y(P,L)},{binding:2,resource:Y(j,I)},{binding:3,resource:Y(n,D.byteLength)},{binding:4,resource:Y(V,V.size)},{binding:5,resource:Y(ce,ce.size)},{binding:6,resource:Y(r,le)},{binding:7,resource:Y(a,i.byteLength)},{binding:8,resource:Y(k,B.expectationBufferByteLength)},{binding:9,resource:Y(M,De)},...oe?[{binding:11,resource:{buffer:F.activeIndicesBuffer}},{binding:12,resource:{buffer:F.countBuffer}}]:[]]}),Ce=w(e,{label:`ulg-schroeder-spatial-reaction-discovery-displacement-bindings`,layout:te.bindGroupLayout,entries:[{binding:0,resource:Y(N,I)},{binding:2,resource:Y(j,I)},{binding:7,resource:Y(a,i.byteLength)},{binding:9,resource:Y(M,De)}]}),we=w(e,{label:oe?`ulg-schroeder-spatial-reaction-discovery-seal-active-bindings`:`ulg-schroeder-spatial-reaction-discovery-seal-bindings`,layout:de.bindGroupLayout,entries:[{binding:6,resource:Y(r,le)},{binding:7,resource:Y(a,i.byteLength)},{binding:9,resource:Y(M,De)},...oe?[{binding:12,resource:{buffer:F.countBuffer}}]:[]]}),Te=me?w(e,{label:`ulg-schroeder-spatial-reaction-discovery-activation-bounds-bindings`,layout:me.bindGroupLayout,entries:[{binding:0,resource:Y(ee,re)},{binding:1,resource:Y(P,L)},{binding:2,resource:Y(j,I)},{binding:9,resource:Y(M,De)},{binding:10,resource:Y(s,ze)}]}):null,Ee=W?w(e,{label:`ulg-schroeder-spatial-reaction-discovery-activation-watch-bindings`,layout:W.bindGroupLayout,entries:[{binding:1,resource:Y(P,L)},{binding:2,resource:Y(j,I)},{binding:3,resource:Y(n,D.byteLength)},{binding:4,resource:Y(V,V.size)},{binding:5,resource:Y(ce,ce.size)},{binding:7,resource:Y(a,i.byteLength)},{binding:8,resource:Y(k,B.expectationBufferByteLength)},{binding:9,resource:Y(M,De)},{binding:10,resource:Y(s,ze)}]}):null,Ie=ge?w(e,{label:`ulg-schroeder-spatial-reaction-discovery-activation-bindings`,layout:ge.bindGroupLayout,entries:[{binding:7,resource:Y(a,i.byteLength)},{binding:8,resource:Y(k,B.expectationBufferByteLength)},{binding:9,resource:Y(M,De)},{binding:10,resource:Y(s,ze)}]}):null,G=e.createCommandEncoder({label:`ulg-schroeder-spatial-reaction-discovery`}),Be=e=>({producerId:`schroeder-spatial-reaction-discovery:${e}`,stage:e,spanClass:`same-production-command-encoder-profiled-pass`,generationId:z.generationId,particleCount:b,reactionCount:S,productionPassGroupingPreserved:!0}),Ve=rt(p,G,Be(`spatial-displacement-certificate`)),He=G.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-displacement-certificate`});if(He.setPipeline(te.pipeline),He.setBindGroup(0,Ce),He.dispatchWorkgroups(H),He.end(),it(p,G,Ve),F){F.encode(G,{stateBuffer:j,thermoBuffer:P,reactionRecordBuffer:n,proposalBuffer:r,proposalByteLength:le,uncertaintyBuffer:v?.uncertaintyBuffer??null,uncertaintyWordOffset:v?.uncertaintyWordOffset??0,writeInvalidProposalOnDormant:oe,spatialDirectoryBuffer:V,spatialBaseGridSpacingM:t?.execution?.queryBaseGridSpacingM??0,spatialMinLevel:t?.execution?.queryMinLevel??0,spatialMaxLevel:t?.execution?.queryMaxLevel??0}),ae(G,e,`reaction`,F.countBuffer);let i=globalThis.__ulgReactionDormancy??={encodes:0};i.encodes+=1,i.device=e,i.stage=F,i.canonicalSsDirectoryActive=!!(V&&Number(t?.execution?.queryBaseGridSpacingM)>0),i.readCounts??=async()=>{let e=i.stage;if(!e)return null;let t=i.device.createBuffer({size:16,usage:9}),n=i.device.createCommandEncoder();n.copyBufferToBuffer(e.countBuffer,0,t,0,16),i.device.queue.submit([n.finish()]),await t.mapAsync(1);let r=Array.from(new Uint32Array(t.getMappedRange().slice(0)));return t.unmap(),t.destroy(),{encodes:i.encodes,counts:r,cells:e.cells,cellEdgeFloorM:e.cellEdgeFloorM,canonicalSsDirectoryActive:!!i.canonicalSsDirectoryActive}}}let Ue=rt(p,G,Be(`candidate-traversal`)),We=G.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-proposal`});We.setPipeline(ue.pipeline),We.setBindGroup(0,be),oe&&typeof We.dispatchWorkgroupsIndirect==`function`?We.dispatchWorkgroupsIndirect(F.indirectDispatchBuffer,F.indirectDispatchOffset??16):We.dispatchWorkgroups(H),We.end(),it(p,G,Ue);let Ge=rt(p,G,Be(`proposal-seal`)),Ke=G.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-seal`});if(Ke.setPipeline(de.pipeline),Ke.setBindGroup(0,we),Ke.dispatchWorkgroups(H),Ke.end(),it(p,G,Ge),me){let e=G.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-activation-motion-bounds`});e.setPipeline(me.pipeline),e.setBindGroup(0,Te),e.dispatchWorkgroups(H),e.end();let t=G.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-activation-motion-watch`});t.setPipeline(W.pipeline),t.setBindGroup(0,Ee),t.dispatchWorkgroups(H),t.end()}if(ge){let e=G.beginComputePass({label:`ulg-schroeder-spatial-reaction-discovery-activation-reduction`});e.setPipeline(ge.pipeline),e.setBindGroup(0,Ie),e.dispatchWorkgroups(1),e.end(),G.copyBufferToBuffer(s,0,d,0,Re)}h===!0&&G.copyBufferToBuffer(a,0,o,0,27*Uint32Array.BYTES_PER_ELEMENT),e.queue.submit([G.finish()]);let K=null;if(h===!0){let e,t=!1;try{await o.mapAsync(Ye.READ),t=!0,e=new Uint32Array(o.getMappedRange(),0,27).slice()}catch(e){throw _t(U,pe),e}finally{t&&o.unmap()}if(K=Object.freeze({sourceDispatchCount:e[0],directoryAdmissionCount:e[1],directoryRejectionCount:e[2],candidateVisitCount:e[3],compatiblePairCount:e[4],malformedTraversalCount:e[5],proposalCount:e[6],sealedRowCount:e[7],sourceIdentityRejectionCount:e[8],supportProfileId:e[9],generationId:e[10],supportEpoch:e[11],particleCount:e[12],reactionCount:e[13],privateLookupBuildCount:e[14],overflowCount:e[15],ruleIndexPairLookupCount:e[16],ruleIndexPairMissCount:e[17],ruleIndexRuleVisitCount:e[18],fullRuleScanRuleVisitCount:e[19],maximumDisplacementBits:e[ke],displacementCertificateStatusBits:e[Ae],authorityActiveCount:e[je],currentActiveCount:e[Me],exactCellTreeNodeVisitCount:e[Ne],exactCellTreeLeafVisitCount:e[Pe],exactCellTreeMemberVisitCount:e[Fe]}),K.sourceDispatchCount!==b||K.directoryAdmissionCount!==b||K.directoryRejectionCount!==0||K.malformedTraversalCount!==0||K.proposalCount>b||K.sealedRowCount!==b||K.sourceIdentityRejectionCount!==0||K.supportProfileId!==65538||K.generationId!==z.generationId||K.supportEpoch!==z.epochIdentity.supportEpoch||K.particleCount!==b||K.reactionCount!==S||K.privateLookupBuildCount!==0||K.overflowCount!==0||K.displacementCertificateStatusBits!==Oe)throw _t(U,pe),Error(`Canonical reaction discovery GPU completion evidence was missing or rejected: ${JSON.stringify({expectedGenerationId:z.generationId,expectedSupportEpoch:z.epochIdentity.supportEpoch,expectedReactionCount:S})} ${JSON.stringify(K)}`)}let Je=Ft({authentication:z,proposalBuffer:r,evidenceBuffer:a,observedEvidence:K,byteLength:le,capacityByteLength:U.proposalCapacityBytes}),q=ne(z,Je),Ze=!1,J=null,Qe=()=>!1,$e=()=>Ze?!1:(Ze=!0,J&&(J.releaseRequested=!0),J?.activationObservationInFlight===!0||J?.sourceReadCount>0?!0:_t(U,pe)),et={schema:he,status:`schroeder-spatial-reaction-discovery-proposal-submitted`,ready:!0,backend:`webgpu`,consumerId:ye,supportProfileId:u,particleCount:b,reactionCount:S,maximumContactRadiusM:A,reactionDormancy:F?Object.freeze({schema:`ulg.schroeder-reaction-dormancy.v1`,predicate:`halo-co-reactant-and-activation-temperature`,exact:!0,cellEdgeFloorM:F.cellEdgeFloorM,cells:F.cells,countBuffer:F.countBuffer,dormantBuffer:F.dormantBuffer,activeIndicesBuffer:F.activeIndicesBuffer,indirectDispatchBuffer:F.indirectDispatchBuffer,indirectDispatchOffset:F.indirectDispatchOffset??16}):null,generation:t,generationId:z.generationId,epochIdentity:z.epochIdentity,sourcePositionAuthority:`exact-canonical-generation-source-state-buffer`,sourceCurrentStateAuthority:j===N?`same-buffer-as-canonical-position-authority`:`same-device-current-state-with-canonical-position-authority`,sourceThermalAuthority:`same-device-current-thermo-buffer`,positionAuthorityIdentityExact:!0,activationValidation:`post-thermal-proposal-filtered-and-revalidated-before-mutation`,proposalSelection:`post-thermal-nearest-phase-temperature-material-contact-then-partner-then-reaction`,displacementCertification:`gpu-parallel-e-star-to-current-state-maximum-displacement-and-active-mask-equality`,displacementCertificateBuffer:g,displacementCertificateStorage:`traversal-evidence-words-20-through-23`,sourceCurrentStateBuffer:j,sourceThermoBuffer:P,sourceMechanicsBuffer:ee,proposalBuffer:r,proposalBufferByteLength:le,proposalBufferCapacityByteLength:U.proposalCapacityBytes,proposalRowLayout:xe,proposalRowStrideFloats:4,reactionRecordBuffer:n,reactionTable:c,reactionTableFingerprint:T,reactionDiscoveryPayloadFingerprint:O,reactionRuleIndex:E,reactionRecordPrefixByteLength:C.byteLength,reactionRecordUploadByteLength:D.byteLength,reactionRecordBufferOwned:!1,reactionRecordBufferOwnership:f?`borrowed-caller-buffer`:`per-device-canonical-generation-arena-cache`,reactionRecordBufferCapacityByteLength:f?Number(f.size)||C.byteLength:U.reactionRecordCapacityBytes,evidenceBuffer:a,evidenceBufferByteLength:i.byteLength,directoryBuffer:V,exactNearCellTree:se.tree,exactNearCellTreeBuffer:ce,directoryAbiVersion:B.directoryAbiVersion,exactNearCellTreeTraversal:B.exactNearCellTreeTraversal,expectationBuffer:k,positionAuthorityStateBuffer:N,expectationBufferByteLength:B.expectationBufferByteLength,evidenceLayout:Se,observedEvidence:K,evidenceObservationRequested:h===!0,evidenceObservationMode:h===!0?`explicit-compact-diagnostic-observation`:`gpu-resident-seal-unobserved`,evidenceObservationReadbackByteLength:h===!0?27*Uint32Array.BYTES_PER_ELEMENT:0,activationObservationRequested:_===!0,activationObservationMode:_===!0?`deferred-schedule-terminal-four-byte-map`:`not-requested`,activationObservationReadbackByteLength:_===!0?Re:0,activationObservationPredicateRevision:l?_e:ve,activationObservationProducerRoute:`canonical-schroeder`,activationObservationSampleStage:l?`canonical-post-thermal-pre-reaction-motion-envelope`:`canonical-post-thermal-pre-reaction-exact-current-state`,activationObservationNodeDomain:l?`fixed-phase-carrier-slot`:`primary-carrier-particle`,reactionMotionEnvelope:l,activationMotionEnvelopeEnabled:!!l,activationMotionBoundsDispatchCount:+!!l,activationMotionWatchDispatchCount:+!!l,authentication:z,gpuEvidence:Je,receipt:q,bufferOwnership:`per-device-canonical-generation-arena-cache`,spatialArenaIndex:U.arenaIndex,arenaAcquisitionOrdinal:pe.acquisitionOrdinal,bufferCreationCount:fe.bufferCreationCount,arenaTotalBufferCreationCount:U.totalBufferCreationCount,arenaWarmReuse:fe.bufferCreationCount===0,traversalCount:1,displacementCertificateDispatchCount:1,displacementCertificateWorkgroupCount:H,displacementCertificateReductionStrategy:`particle-parallel-atomic-u32-max-and-topology-reduction`,sealDispatchCount:1,directoryBuildCount:0,privateLookupBuildCount:0,fixedCandidateBuildCount:0,exhaustiveTraversalCount:0,candidateBudget:null,candidateMaterialization:`one-deterministic-best-row-per-source`,fallbackObserved:!1,fullReadbackPerformed:!1,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,...ie({scope:`schroeder-spatial-reaction-discovery-proposal`,mapAsyncCount:+(h===!0),readbackBytes:h===!0?i.byteLength:0}),readbackMode:`no-full-readback`,cleanupTemporaryBuffersAfterSubmittedWork:Qe,destroy:$e,get released(){return Ze}};return J={proposal:et,device:e,generation:t,directoryAbiVersion:B.directoryAbiVersion,directoryBuffer:V,exactNearCellTree:se.tree,exactNearCellTreeBuffer:ce,expectationBuffer:k,positionAuthorityStateBuffer:N,sourceCurrentStateBuffer:j,sourceThermoBuffer:P,sourceMechanicsBuffer:ee,displacementCertificateBuffer:g,reactionTable:c,reactionCount:S,reactionRecords:C,reactionTableFingerprint:T,reactionDiscoveryPayloadFingerprint:O,reactionRuleIndex:E,reactionRecordBuffer:n,reactionMotionEnvelope:l,receipt:q,arenaEntry:U,arenaLease:pe,activationObservationWordBuffer:s,activationObservationReadbackBuffer:d,activationObservationConsumed:!1,activationObservationInFlight:!1,sourceReadCount:0,releaseRequested:!1,activationObservationDeviceTerminalSignal:_===!0?Xe(e):null},qe.set(et,J),Object.freeze(et)}catch(e){throw _t(U,pe),e}}function Lt(e,t,n){if(!n||n!==e.device)throw J(`reaction activation observation buffers do not match the proposal device`,TypeError);let r,i;try{r=xt(e.reactionTable,{requireExactPrefixMirror:!0}),oe(r.combined,r.reactionCount,`reactionTable`),i=g(r.combined,`reaction-table-combined-records-v2`)}catch(e){throw J(e,TypeError)}if(e.proposal!==t||e.generation!==t.generation||e.directoryAbiVersion!==t.directoryAbiVersion||e.reactionTable!==t.reactionTable||r.reactionCount!==e.reactionCount||r.reactionCount!==t.reactionCount||r.combined!==e.reactionRecords||e.reactionTableFingerprint!==t.reactionTableFingerprint||i!==t.reactionTableFingerprint||e.sourceCurrentStateBuffer!==t.sourceCurrentStateBuffer||e.sourceThermoBuffer!==t.sourceThermoBuffer||e.sourceMechanicsBuffer!==t.sourceMechanicsBuffer||e.reactionMotionEnvelope!==t.reactionMotionEnvelope||e.reactionMotionEnvelope!=null&&!de(e.reactionMotionEnvelope)||e.receipt!==t.receipt||!z(t.receipt)||!e.activationObservationWordBuffer||!e.activationObservationReadbackBuffer||e.activationObservationWordBuffer!==e.arenaEntry?.activationObservationWordBuffer||e.activationObservationReadbackBuffer!==e.arenaEntry?.activationObservationReadbackBuffer||!N(e.activationObservationWordBuffer,n)||!N(e.activationObservationReadbackBuffer,n)||e.activationObservationWordBuffer.size!==ze||e.activationObservationReadbackBuffer.size!==Re||t.activationObservationReadbackByteLength!==Re)throw J(`reaction activation observation proposal failed immutable authenticity`,TypeError);return!0}async function Rt(e,{device:t=null}={}){let n=0;try{let r=qe.get(e);if(!r||r.proposal!==e||e?.schema!==`peercompute.ulg.schroeder-spatial-reaction-discovery-proposal.v1`||e.ready!==!0||e.released===!0)throw J(`reaction activation observation requires a live authentic proposal`,TypeError);if(e.activationObservationRequested!==!0)throw J(`reaction activation observation was not requested`,TypeError);if(r.activationObservationConsumed===!0)throw J(`reaction activation observation was already consumed`);if(!r.arenaEntry||r.arenaEntry.inUse!==!0||r.arenaEntry.lease!==r.arenaLease||r.arenaEntry.activationObservationLease!==r.arenaLease)throw J(`reaction activation observation lost its authenticated arena lease`,TypeError);let i=t||M(r.activationObservationReadbackBuffer);Lt(r,e,i);let a=r.activationObservationReadbackBuffer;r.activationObservationConsumed=!0,r.activationObservationInFlight=!0;let o=!1,s;try{if(n=1,r.activationObservationDeviceTerminalSignal?.observed)throw Error(`reaction activation observation aborted because the WebGPU device was lost`);let e=Promise.resolve(a.mapAsync(Ye.READ));if(e.catch(()=>{}),(r.activationObservationDeviceTerminalSignal?.promise?await Promise.race([e.then(()=>`mapped`),r.activationObservationDeviceTerminalSignal.promise]):await e.then(()=>`mapped`))!==`mapped`)throw Error(`reaction activation observation aborted because the WebGPU device was lost while MAP_READ was pending`);o=!0;let t=a.getMappedRange(0,Re);if(!t||typeof t.byteLength!=`number`||t.byteLength!==Re)throw J(`reaction activation observation returned a malformed mapped range`,RangeError);s=new Uint32Array(t,0,1)[0]}finally{try{o&&a.unmap()}finally{r.activationObservationInFlight=!1,vt(r)}}Lt(r,e,i);let c=s===Le;if(!c&&(!Number.isSafeInteger(s)||s<G||s>e.particleCount+G))throw J(`reaction activation observation word exceeded its authenticated source domain`,RangeError);let l=c?null:s-G;if(!c&&e.reactionMotionEnvelope?.thermalPhaseEvolutionEnabled===!0&&l!==e.particleCount)throw J(`thermal/phase-latched reaction activation observation did not trigger every fixed carrier slot`);let u=c?Ie:l;return Object.freeze({schema:ge,status:c?`reaction-activation-observation-uncertain`:`reaction-activation-observation-ready`,predicateRevision:e.activationObservationPredicateRevision,producerRoute:e.activationObservationProducerRoute,sampleStage:e.activationObservationSampleStage,nodeDomain:e.activationObservationNodeDomain,motionEnvelope:e.reactionMotionEnvelope,shadowOnly:!0,routingAuthority:!1,observationSucceeded:!c,triggered:c||l>0,triggeredSourceCount:l,uncertainty:c,rawEvidenceWord:u,particleCount:e.particleCount,reactionCount:e.reactionCount,reactionTableFingerprint:e.reactionTableFingerprint,mapAsyncCount:1,readbackByteLength:Re,fullParticleReadbackPerformed:!1})}catch(e){throw Ze(e,n)}}Object.freeze({EMPTY:0,SURVIVOR:1,PRODUCT:2});function zt(e,{productCapacity:t}={}){if(P(e),!Number.isSafeInteger(t)||t<1||t>4294967295)throw RangeError(`Exact routing product capacity must be a positive u32`);let n=8+e.wordCount,r=16+2*n,i=n,a=r+t*i;if(!Number.isSafeInteger(a)||a>4294967295)throw RangeError(`Exact routing layout overflow`);return Object.freeze({recordWords:a,headerWords:16,endpointOffsetWords:16,endpointStrideWords:n,endpointCount:2,residualOffsetWords:r,residualStrideWords:i,productCapacity:t,massWordCount:e.wordCount})}function Bt(e){return P(e),F(e)+`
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
const RT_INVALID: u32 = ${ee.INVALID_RATIO}u;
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
`}var Vt=`peercompute.ulg.exact-reaction-routing-candidate.v1`,Ht=new WeakMap,Ut=new WeakMap;function Wt(e){let t=Ut.get(e);if(t)return t;t={lost:!1,owners:new Set},Ut.set(e,t);try{let n=e.lost;n?.then&&Promise.resolve(n).then(()=>{t.lost=!0;for(let e of[...t.owners])e();t.owners.clear()},()=>{})}catch{}return t}async function Gt({selection:e,expected:t}={}){let n=L(e,t),{result:r,source:i,compiled:o}=n.view,c=i.device,l=r.format,u,f=Object.freeze({...Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(t)).map(([e,t])=>[e,t.value])),device:c,sourceSelection:r,particleCount:i.particleCount,format:l,reactionTable:n.view.reactionTable,thermalMaterialTable:n.view.thermalMaterialTable,reactionDiscoveryProposal:n.view.reactionDiscoveryProposal,sourceSphUpload:i.sourceSphUpload,sourceMlsUpload:i.sourceMlsUpload,sphParticleUpload:i.sourceSphUpload,mlsMpmParticleUpload:i.sourceMlsUpload,transaction:i.transaction,generation:i.generation,dtSeconds:i.dtSeconds,encodedDtBits:i.encodedDtBits,stateBuffer:i.stateBuffer,thermoBuffer:i.thermoBuffer,mechanicsBuffer:i.mechanicsBuffer,sourceStateBuffer:i.stateBuffer,sourceThermoBuffer:i.thermoBuffer,sourceMechanicsBuffer:i.mechanicsBuffer}),p=Wt(c),m=new Set,h=new Set,g=new Set,_=e=>{if(h.delete(e)&&!h.size){for(let e of g)e();g.clear()}},v=()=>!h.size||p.lost?Promise.resolve():new Promise(e=>g.add(e)),b,x=!1,S=!1,C=!1,w=null,T=()=>{if(w)return w;x=!0;let e=()=>{C=!0;let e=[];for(let t of m)try{t.destroy(),m.delete(t)}catch(t){e.push(t)}if(e.length)throw AggregateError(e,`Exact reaction routing cleanup failed`)};return w=v().then(()=>S&&!C&&!p.lost?D(c,e):Promise.resolve().then(()=>(e(),!p.lost))).then(async e=>{let t=await n.release();return b&&Ht.delete(b),p.owners.delete(O),e&&t&&!p.lost}).catch(e=>{throw w=null,e}),w},O=()=>{for(let e of[...h])e.retireAfterLoss();T().catch(()=>{})},k=()=>{if(p.lost||(n.validate(),p.lost))throw TypeError(`Exact reaction routing device was lost`);return!0},A=()=>{if(x||(k(),x))throw TypeError(`Exact reaction routing candidate was released`);return!0};try{n.validate();let e=a({reactionCount:n.view.reactionTable.reactionCount,atomTermCount:n.view.reactionTable.atomTermCount,staticBlockerFlags:d(n.view.reactionTable)});n.validate(),u=Object.freeze({schema:`peercompute.ulg.exact-reaction-original-default-policy.v1`,reactionTable:n.view.reactionTable,atomToleranceBits:e[s.atomResidualToleranceMol],chargeToleranceBits:e[s.chargeResidualToleranceMol],staticBlockerFlags:e[s.staticBlockerFlags],gateCompleted:!1,get paramsWords(){return e.slice()}});let t=zt(l,{productCapacity:r.caloricProductCapacity}),i=1+t.productCapacity,g=new Uint32Array(o.length*i).fill(4294967295);o.forEach((e,t)=>{let n=e.products.map((e,t)=>({ordinal:t,gas:e.targetPhase===3}));n.sort((e,t)=>Number(e.gas)-Number(t.gas)||e.ordinal-t.ordinal),g[t*i]=n.length,g.set(n.map(e=>e.ordinal),t*i+1)});let v=new Uint32Array([r.particleCount,r.recordWords,t.recordWords,t.productCapacity,r.caloricOffsetWords,r.productEnergyOffsetWords,r.speciesOffsetWords,r.speciesLayout.termOffsetWords,r.speciesLayout.termStrideWords,o.length,0,0,0,0,0,0]),x=(e,t,n)=>{let r=n&128?c.limits.maxStorageBufferBindingSize:c.limits.maxUniformBufferBindingSize;if(!Number.isSafeInteger(t)||t<4||t%4||t>Math.min(c.limits.maxBufferSize,r))throw RangeError(`${e} exceeds device capacity`);let i=c.createBuffer({label:e,size:t,usage:n});return m.add(i),j(i,c),i};if(r.particleCount>c.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Exact reaction routing exceeds dispatch capacity`);let C=r.particleCount*t.recordWords*4,w=x(`ulg-exact-reaction-routing`,C,140),M=x(`ulg-exact-reaction-routing-order`,g.byteLength,136),N=x(`ulg-exact-reaction-routing-params`,v.byteLength,72),P=await y(c,{label:`ulg-exact-reaction-endpoint-routing`,cacheKey:`${Vt}-${l.wordCount}-${l.quantumExponent}`,code:Bt(l),entryPoint:`prepare_exact_reaction_endpoint_routes`,bindings:[E(0,`read-only-storage`),E(1,`read-only-storage`),E(2,`storage`),E(3,`uniform`)]});if(!P.pipeline)throw P.error??Error(`Exact reaction routing pipeline unavailable`);A(),c.queue.writeBuffer(M,0,g),c.queue.writeBuffer(N,0,v);let ee=c.createBindGroup({layout:P.bindGroupLayout,entries:[r.outputBuffer,M,w,N].map((e,t)=>({binding:t,resource:{buffer:e}}))}),F=c.createCommandEncoder();F.clearBuffer(w);let L=F.beginComputePass();L.setPipeline(P.pipeline),L.setBindGroup(0,ee),L.dispatchWorkgroups(r.particleCount),L.end();let R=F.finish();A(),S=!0,c.queue.submit([R]);let te=await I({parent:n,routingBuffer:w,routingLayout:t,allocate:x,validate:A,markSubmitted:()=>{S=!0}});b=Object.freeze({schema:Vt,status:`webgpu-exact-reaction-routing-candidate`,outputBuffer:w,outputByteLength:C,particleCount:r.particleCount,format:l,layout:t,sourceSelection:r,physicalOutput:te,physicalPublicationAdmitted:!1,release:T});let ne=Object.freeze({result:b,source:n.view,strictGatePolicy:u});return Ht.set(b,{result:b,parent:n,validate:A,originalExpected:f,acquireRead:()=>{A();let e=!1,t=null,r={retireAfterLoss(){e=!0,t??=Promise.resolve(!1),_(r)}};h.add(r);let i=()=>{if(e||(k(),e))throw TypeError(`Exact reaction routing read was released`);return ne};return Object.freeze({view:ne,validate:i,markDerivedBuffers(e,t){i(),n.markDerivedBuffers(e,t),i()},release(){return t||(e=!0,t=p.lost?Promise.resolve().then(()=>(_(r),!1)):D(c,()=>_(r)).then(e=>e&&!p.lost),t)},get released(){return e||p.lost}})}}),p.owners.add(O),b}catch(e){throw e.exactReactionRoutingCleanupCompletion=T(),e}}function Kt(e,{device:t}={}){let n=Ht.get(e);if(!n||n.parent.view.source.device!==t)throw TypeError(`Original exact reaction routing candidate required`);return n.validate(),Object.freeze({result:e,source:n.parent.view})}function qt(e,t={}){let n=Ht.get(e);if(!n)throw TypeError(`Original exact reaction routing candidate required`);let r=Object.getOwnPropertyDescriptors(t);if(!Object.hasOwn(r.device??{},`value`)||r.device.value!==n.originalExpected.device)throw TypeError(`Exact reaction routing read requires the original device`);for(let e of Reflect.ownKeys(r)){let t=r[e];if(!Object.hasOwn(n.originalExpected,e)||!Object.hasOwn(t,`value`)||!Object.is(t.value,n.originalExpected[e]))throw TypeError(`Exact reaction routing read changed original ${String(e)}`)}return n.acquireRead()}var Jt=`peercompute.ulg.schroeder-spatial-reaction-placement-source-family.v2`,Yt=O({producerFamily:`schroeder-reaction-placement-source-family`}),Xt=O({producerFamily:`schroeder-reaction-placement-transferred-destination`}),Zt=O({producerFamily:`schroeder-reaction-placement-destination-read`}),Qt=new WeakMap;function $t(e,t){return!!(e&&t&&Qt.get(t)===e)}var en=`peercompute.ulg.sph-reaction-resolve-position-invariant-certificate.v1`,tn=`post-reaction-pre-placement`,nn=`schroeder-shared-canonical-displaced-post-reaction-pre-placement-x-r`,rn=`peercompute.ulg.schroeder-spatial-reaction-placement-position-epoch-floor-receipt.v1`,an=`peercompute.ulg.schroeder-spatial-reaction-placement-liveness.v1`,on=`peercompute.ulg.sph-reaction-warm-arena.v1`,sn=`peercompute.ulg.sph-reaction-warm-arena-lease.v1`,cn={COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},ln=new WeakSet,un=new WeakMap,dn=new WeakSet,fn=new WeakMap,pn=new WeakMap,mn=new WeakSet,hn=new WeakMap,gn=new WeakMap,_n=new WeakMap,vn=new WeakMap,yn=3;function X(e,t=`CONTRACT`){let n=Error(e);return n.code=`ERR_SCHROEDER_SPATIAL_REACTION_PLACEMENT_EPOCH_${t}`,n}function Z(e,t,{positive:n=!1}={}){if(typeof e!=`number`||!Number.isInteger(e)||e<+!!n||e>4294967295)throw X(`${t} must be an exact ${n?`positive `:``}u32`,`IDENTITY`);return e}function bn(e,t){let n=Z(e,t);if(n===4294967295)throw X(`${t} exhausted the u32 identity space; wrapping would alias a live epoch`,`IDENTITY_EXHAUSTED`);return n+1}function xn(e,t){return Number.isInteger(e)&&e>=0&&e<4294967295&&Number.isInteger(t)&&t===e+1}function Q(e,t,n,r=0){if(!t||M(t)!==e||!N(t,e))throw X(`${n} must be a tagged live buffer on the placement device`,`DEVICE_MISMATCH`);if(r>0&&Number.isFinite(Number(t.size))&&Number(t.size)<r)throw X(`${n} has ${t.size} bytes; ${r} required`,`CAPACITY`);return t}function Sn(e,t,n){if(t?.selected!==!0||t?.ready!==!0||t?.execution?.released===!0||t?.releaseScheduled===!0)throw X(`placement epoch requires one live selected ancestor public generation`,`ANCESTOR_GENERATION`);if(t.source?.sourceCount!==n||t.execution?.sourceCount!==n)throw X(`placement particle count does not match the ancestor public generation`,`ANCESTOR_GENERATION`);Z(t.execution?.generationId,`ancestor generationId`,{positive:!0}),Z(t.execution?.storageGeneration,`ancestor storageGeneration`,{positive:!0});for(let e of[`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`])Z(t.execution?.[e],`ancestor ${e}`);Q(e,t.execution?.directoryBuffer,`ancestor public directory`),re(t,e);let r=t.execution?.exactNearQueryProfile;if(r?.ready!==!0||t.source?.exactNearQueryProfile?.ready!==!0||t.execution?.queryChartId!==r.chartId||t.execution?.queryMinLevel!==r.minLevel||t.execution?.queryMaxLevel!==r.maxLevel||!Object.is(t.execution?.queryBaseGridSpacingM,r.baseGridSpacingM))throw X(`ancestor generation lacks exact authenticated query geometry`,`ANCESTOR_QUERY_GEOMETRY`);return t}function Cn(e){return Object.freeze({storageGeneration:Z(e?.storageGeneration,`placement storageGeneration`,{positive:!0}),physicsTick:Z(e?.physicsTick,`placement physicsTick`),physicsSubstep:Z(e?.physicsSubstep,`placement physicsSubstep`),positionEpoch:Z(e?.positionEpoch,`placement positionEpoch`),topologyEpoch:Z(e?.topologyEpoch,`placement topologyEpoch`),chartEpoch:Z(e?.chartEpoch,`placement chartEpoch`),levelEpoch:Z(e?.levelEpoch,`placement levelEpoch`),supportEpoch:Z(e?.supportEpoch,`placement supportEpoch`)})}function wn(e,t,n){return j(e.createBuffer({label:t,size:Math.max(4,n),usage:cn.STORAGE|cn.COPY_SRC|cn.COPY_DST}),e)}function Tn(e,t,n){let r=e*t*Float32Array.BYTES_PER_ELEMENT;if(!Number.isSafeInteger(r)||r<4)throw X(`${n} capacity is not safely addressable`,`WARM_ARENA_CAPACITY`);return r}function En(e,t,n){let r=[Number(e?.limits?.maxBufferSize),Number(e?.limits?.maxStorageBufferBindingSize)].filter(e=>Number.isFinite(e)&&e>0),i=r.length>0?Math.min(...r):2**53-1;if(t>i)throw X(`${n} requires ${t} bytes; device limit is ${i}`,`WARM_ARENA_CAPACITY`);return t}function Dn(e){let t=gn.get(e);return t||(t=new Map,gn.set(e,t)),t}function On({particleCapacity:e,productEventCapacity:t,productTermCapacity:n,packedParticleStrideFloats:r,productEventStrideFloats:i,productPlacementSummaryStrideFloats:a}){return[e,t,n,r,i,a].join(`:`)}function $(e,t,n,r,i){let a=j(e.createBuffer({label:n,size:Math.max(4,r),usage:i}),e);return t.push(a),a}function kn(e,{force:t=!1}={}){if(!e||e.destroyed)return!1;if(e.inFlight&&!e.deviceLost&&!t)throw X(`cannot destroy an in-flight reaction warm arena`,`WARM_ARENA_LEASE`);e.destroyed=!0,e.terminal=!0,e.inFlight=!1,e.phase=`destroyed`;for(let t of e.ownedBuffers)try{t?.destroy?.()}catch{}return e.ownedBuffers.clear(),!0}function An(e,t=null){if(t!=null)return t;try{return e?.queue?.onSubmittedWorkDone?.()??null}catch(e){return Promise.reject(e)}}function jn(e,t,n=()=>{}){return e.deviceLost?Promise.resolve(!1):new Promise(r=>{let i=!1,a=t=>{i||(i=!0,e.retirementWaiters.delete(a),r(t))},o=e=>{i||n(e)};e.retirementWaiters.add(a);try{if(!t||typeof t.then!=`function`){o(Error(`queue completion fence unavailable`));return}Promise.resolve(t).then(e=>{if(e===!1){o(Error(`owner did not confirm retirement`));return}a(!0)},o)}catch(e){o(e)}})}function Mn(e){for(let t of[...e.retirementWaiters])t(!1);e.retirementWaiters.clear()}function Nn(e){let t=t=>{e.deviceLossStatus=`device-loss-observer-error`,e.deviceLossReason=t instanceof Error?t.message:String(t)},n;try{if(n=e.device?.lost,!n||typeof n.then!=`function`){e.deviceLossStatus=`device-loss-promise-unavailable`;return}}catch(e){t(e);return}e.deviceLossStatus=`device-loss-quarantine-armed`,Promise.resolve(n).then(t=>{e.deviceLost=!0,e.terminal=!0,e.deviceLossStatus=`device-loss-quarantined`,e.deviceLossReason=t?.message??String(t||`device lost`),kn(e,{force:!0}),Mn(e)},t)}function Pn(e,t,n){let{particleCapacity:r,productEventCapacity:i,productTermCapacity:a,packedParticleStrideFloats:o,productEventStrideFloats:s,productPlacementSummaryStrideFloats:c,capacityKey:l}=t,u=En(e,Tn(r,o,`packed reaction particle rows`),`packed reaction particle rows`),d=En(e,Tn(r,m,`reaction state rows`),`reaction state rows`),p=En(e,Tn(r,f,`reaction thermo rows`),`reaction thermo rows`),g=En(e,Tn(r,h,`reaction mechanics rows`),`reaction mechanics rows`),_=En(e,Tn(i,s,`reaction product-event rows`),`reaction product-event rows`),v=En(e,Tn(a,c,`reaction product-placement summary rows`),`reaction product-placement summary rows`),y=[],b=`ulg-sph-reaction-warm-${l}-slot-${n}`,x=cn.STORAGE|cn.COPY_SRC|cn.COPY_DST;try{let t=Object.freeze({packedSource:$(e,y,`${b}-packed-source`,u,x),packedOutput:$(e,y,`${b}-packed-output`,u,x),fallbackState:$(e,y,`${b}-fallback-state`,d,x),fallbackThermo:$(e,y,`${b}-fallback-thermo`,p,x),fallbackMechanics:$(e,y,`${b}-fallback-mechanics`,g,x),resolvedState:$(e,y,`${b}-resolved-state`,d,x),resolvedThermo:$(e,y,`${b}-resolved-thermo`,p,x),resolvedMechanics:$(e,y,`${b}-resolved-mechanics`,g,x),placedState:$(e,y,`${b}-placed-state`,d,x),placedThermo:$(e,y,`${b}-placed-thermo`,p,x),placedMechanics:$(e,y,`${b}-placed-mechanics`,g,x),productEvent:$(e,y,`${b}-product-event`,_,x),productPlacementSummary:$(e,y,`${b}-product-placement-summary`,v,x),reactionParams:$(e,y,`${b}-reaction-params`,64,cn.UNIFORM|cn.COPY_DST),summaryParams:$(e,y,`${b}-summary-params`,48,cn.UNIFORM|cn.COPY_DST)}),f=Object.freeze({schema:on,status:`sph-reaction-warm-arena-ready`,capacityKey:l,slotIndex:n,particleCapacity:r,productEventCapacity:i,productTermCapacity:a,packedParticleStrideFloats:o,productEventStrideFloats:s,productPlacementSummaryStrideFloats:c,buffers:t}),m={device:e,arena:f,buffers:t,ownedBuffers:new Set(y),bufferCreationCount:y.length,acquisitionCount:0,warmReuseCount:0,leaseOrdinal:0,inFlight:!1,phase:`idle`,terminal:!1,deviceLost:!1,retirementWaiters:new Set,destroyed:!1,deviceLossStatus:`device-loss-quarantine-not-armed`,deviceLossReason:null,releaseFence:null,boundSourceFamily:null,destinationOwnershipTransferred:!1};return _n.set(f,m),Nn(m),f}catch(e){for(let e of y.reverse())try{e?.destroy?.()}catch{}throw e}}function Fn({device:e,particleCapacity:t,productEventCapacity:n,productTermCapacity:r,packedParticleStrideFloats:i=52,productEventStrideFloats:a=32,productPlacementSummaryStrideFloats:o=32}={}){if(!e?.createBuffer||!e?.queue?.writeBuffer)throw TypeError(`reaction warm arena acquisition requires a WebGPU-like device`);let s={particleCapacity:Z(t,`reaction warm particleCapacity`,{positive:!0}),productEventCapacity:Z(n,`reaction warm productEventCapacity`,{positive:!0}),productTermCapacity:Z(r,`reaction warm productTermCapacity`,{positive:!0}),packedParticleStrideFloats:Z(i,`reaction warm packedParticleStrideFloats`,{positive:!0}),productEventStrideFloats:Z(a,`reaction warm productEventStrideFloats`,{positive:!0}),productPlacementSummaryStrideFloats:Z(o,`reaction warm productPlacementSummaryStrideFloats`,{positive:!0})};s.capacityKey=On(s);let c=Dn(e),l=c.get(s.capacityKey);l||(l={records:[]},c.set(s.capacityKey,l)),l.records=l.records.filter(e=>!e.destroyed);let u=l.records.find(e=>!e.inFlight&&!e.terminal&&!e.deviceLost&&!e.destroyed)??null,d=0,f=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?Math.max(10,yn):yn;if(u)u.warmReuseCount+=1;else{if(l.records.length>=f){let e=X(`reaction warm arena ${s.capacityKey} is under bounded backpressure`,`WARM_ARENA_BACKPRESSURE`),t=l.records.map(e=>e.releaseFence).filter(e=>e?.then);throw e.retryAfterFence=t.length>0?Promise.any(t.map(e=>Promise.resolve(e).then(e=>{if(e===!0)return!0;throw X(`reaction warm arena release did not confirm reusable ownership`,`WARM_ARENA_BACKPRESSURE_RELEASE`)}))).then(()=>!0,()=>!1):null,e}let t=new Set(l.records.map(e=>e.arena.slotIndex)),n=0;for(;t.has(n);)n+=1;let r=Pn(e,s,n);u=_n.get(r),l.records.push(u),d=u.bufferCreationCount}u.inFlight=!0,u.phase=`leased`,u.acquisitionCount+=1,u.leaseOrdinal+=1,u.releaseFence=null,u.boundSourceFamily=null,u.destinationOwnershipTransferred=!1;let p=Object.freeze({schema:sn,status:`sph-reaction-warm-arena-leased`,arena:u.arena,leaseOrdinal:u.leaseOrdinal,bufferCreationCount:d,warmReuse:d===0});return vn.set(p,{record:u,leaseOrdinal:u.leaseOrdinal,releaseScheduled:!1,released:!1}),p}async function In(e={}){let t=typeof e.onHostQueueFenceAwait==`function`?e.onHostQueueFenceAwait:null;for(;;)try{return Fn(e)}catch(e){if(e?.code!==`ERR_SCHROEDER_SPATIAL_REACTION_PLACEMENT_EPOCH_WARM_ARENA_BACKPRESSURE`)throw e;if(!e.retryAfterFence?.then){let t=X(`reaction warm arena is exhausted without a scheduled exact-owner release`,`WARM_ARENA_BACKPRESSURE_UNRELEASABLE`);throw t.cause=e,t}let n=!1;try{try{t?.({source:`reaction-warm-arena-backpressure`,count:1})}catch{}n=await e.retryAfterFence}catch{n=!1}if(n!==!0){let t=X(`reaction warm arena queue fences completed without a reusable slot`,`WARM_ARENA_BACKPRESSURE_RELEASE_FAILED`);throw t.cause=e,t}}}function Ln(e,{device:t=null}={}){let n=vn.get(e),r=n?.record;if(!n||!r||r.destroyed||r.terminal||!r.inFlight||r.phase!==`leased`||n.releaseScheduled||n.released||n.leaseOrdinal!==r.leaseOrdinal||e?.arena!==r.arena||t&&r.device!==t)throw X(`reaction warm arena lease is stale, terminal, or foreign`,`WARM_ARENA_LEASE`);return{leaseRecord:n,record:r}}function Rn(e,{device:t,particleCapacity:n=null,productEventCapacity:r=null,productTermCapacity:i=null}={}){let{record:a}=Ln(e,{device:t}),o=a.arena;for(let[e,t,a]of[[`particleCapacity`,n,o.particleCapacity],[`productEventCapacity`,r,o.productEventCapacity],[`productTermCapacity`,i,o.productTermCapacity]])if(t!=null&&t!==a)throw X(`reaction warm arena ${e} does not match this execution`,`WARM_ARENA_IDENTITY`);return o}function zn(e,t,n){let{record:r}=Ln(e,{device:n});if(r.boundSourceFamily&&r.boundSourceFamily!==t)throw X(`reaction warm arena is already bound to another placement source family`,`WARM_ARENA_IDENTITY`);return r.boundSourceFamily=t,!0}function Bn(e,t,n){let{record:r}=Ln(e,{device:n});if(r.boundSourceFamily!==t)throw X(`reaction warm destination transfer requires its exact source family`,`WARM_ARENA_OWNERSHIP`);return r.destinationOwnershipTransferred?!1:(r.destinationOwnershipTransferred=!0,!0)}function Vn(e,{completionFence:t=null,preserveBuffers:n=[]}={}){if(!er(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let r=fn.get(e);if(!r||!r.destinationOwnershipTransferred||r.lifecycle.releaseScheduled!==!0||!r.finalizedPlacementArtifact||!r.positionEpochFloorReceipt)throw X(`transferred placement destinations require their exact finalized owner handoff`,`OWNERSHIP_TRANSFER`);if(r.destinationReturnScheduled)return!1;let i=Yn(r,n);if(r.deviceLost)return r.destinationReturnScheduled=!0,r.destinationReturnPromise=Promise.resolve(!1),r.destinationReturnPromise;if(r.destinationCleanupClaim!=null){if(typeof r.destinationCleanup!=`function`)throw X(`transferred placement destination claim has no exact cleanup owner`,`OWNERSHIP_TRANSFER`);try{C(r.destinationCleanupClaim,r.device,{producerOutput:e,cleanup:r.destinationCleanup})}catch{throw X(`sealed placement destination cleanup requires its exact queue-ordered final consumer`,`OWNERSHIP_TRANSFER`)}}r.destinationPreservedBuffers=i,r.destinationReturnScheduled=!0;let a=lr(r),o=An(r.device,t),s=jn(r,r.lifecycle.releasePromise?.then?Promise.resolve(r.lifecycle.releasePromise).then(e=>e===!0):null),c=jn(r,o),l=Promise.all([s,c,a]).then(([e,t,n])=>e&&t&&n);return r.reactionWarmArenaLease?(r.destinationReturnPromise=r.warmArenaReleasePromise??Un(r.reactionWarmArenaLease,{device:r.device,completionFence:l,destinationOwner:e}),r.destinationReturnPromise):(r.destinationReturnPromise=l.then(e=>((e||r.deviceLost)&&Xn(r,{includeTransferred:!0}),e&&!r.deviceLost)),r.destinationReturnPromise)}function Hn(e,{queueOrderedFinalConsumer:t=null,preserveBuffers:n=[]}={}){if(!er(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let r=fn.get(e);if(!r||!r.destinationOwnershipTransferred||r.lifecycle.releaseScheduled!==!0||!r.destinationCleanupClaim||!r.destinationCleanup||!t||!r.positionEpochFloorReceipt)throw X(`queue-ordered destination release requires its exact submitted placement owner`,`OWNERSHIP_TRANSFER`);if(r.destinationReturnScheduled)return!1;let i=Yn(r,n);if(!r.deviceLost&&r.destinationActiveReadCount>0)throw X(`placement destination readers must submit and release before the final queue-ordered handoff`,`DESTINATION_READS`);r.destinationReturnScheduled=!0,r.destinationPreservedBuffers=i;let a;try{a=b(r.device,r.destinationCleanup,{queueOrderedFinalConsumer:t,producerClaim:r.destinationCleanupClaim,producerOutput:e,producerFamily:`schroeder-reaction-placement-transferred-destination`})}catch(e){throw r.destinationCleanupStarted||(r.destinationReturnScheduled=!1,r.destinationPreservedBuffers=null),e}return r.destinationReturnPromise=Promise.resolve(a).then(()=>!0),r.destinationReturnPromise}function Un(e,{device:t,completionFence:n=null,destinationOwner:r=null,abandon:i=!1,destroy:a=!1}={}){let{leaseRecord:o,record:s}=Ln(e,{device:t});if(s.destinationOwnershipTransferred&&i!==!0&&r!==s.boundSourceFamily)throw X(`reaction warm arena release requires the exact transferred destination owner`,`WARM_ARENA_OWNERSHIP`);return o.releaseScheduled=!0,s.phase=`retiring`,s.releaseFence=jn(s,An(s.device,n),e=>{s.terminal=!0,s.phase=`quarantined`,s.deviceLossStatus=`queue-fence-unconfirmed-arena-quarantined`,s.deviceLossReason=e instanceof Error?e.message:String(e)}).then(e=>(o.released=!0,s.inFlight=!1,s.boundSourceFamily=null,s.destinationOwnershipTransferred=!1,!e||a||s.terminal||s.deviceLost?(kn(s,{force:!0}),!1):(s.phase=`idle`,!0))),s.releaseFence}function Wn(e,t,n){let r=e.validate(),i=r.result.physicalOutput,a=i.quantities,o=a?.layout,s=r.source.result.format,c=i.denseEventCount,l=e=>Number.isSafeInteger(e)&&e>0;if(!a||!o||!Object.isFrozen(a)||!Object.isFrozen(o)||!Object.isFrozen(o.scalar)||a.schema!==`peercompute.ulg.exact-placement-quantity-candidate.v1`||o.particleCount!==n||o.eventCapacity!==c||!l(c)||!l(o.recordWords)||!l(o.wordLength)||!l(o.scalar?.wordCount)||o.massWordCount!==s.wordCount||o.massOffsetWords!==16||o.headerWords!==16||o.scalarOffsetWords!==16+s.wordCount||o.scalar.recordWords!==4+2*o.scalar.wordCount||o.recordWords!==o.scalarOffsetWords+7*o.scalar.recordWords||o.originalRowOffset!==0||o.currentRowOffset!==n||o.eventRowOffset!==2*n||o.rowCount!==2*n+c||o.wordLength!==o.rowCount*o.recordWords)throw X(`exact placement requires its original current quantity layout`,`QUANTITY_IDENTITY`);let u=(n+c)*o.recordWords*Uint32Array.BYTES_PER_ELEMENT,d=o.currentRowOffset*o.recordWords*Uint32Array.BYTES_PER_ELEMENT,f=o.wordLength*Uint32Array.BYTES_PER_ELEMENT;if(![u,d,f].every(l)||d+u!==f)throw X(`exact placement quantity storage is not safely addressable`,`QUANTITY_CAPACITY`);let p=8+3*s.wordCount,m=i.layout,h=c*32*Uint32Array.BYTES_PER_ELEMENT,g=c*p*Uint32Array.BYTES_PER_ELEMENT;if(!Object.isFrozen(m)||m.particleCount!==n||m.denseEventCount!==c||m.massWordCount!==s.wordCount||m.eventWords!==32||m.eventCompanionStrideWords!==p||i.eventCompanionStrideWords!==p||![h,g].every(e=>l(e)&&e<=4294967292))throw X(`exact placement residual storage lost its original event/companion layout`,`QUANTITY_IDENTITY`);En(t,u,`persistent placement quantities`),En(t,8,`persistent placement residual count`),En(t,h,`persistent placement residual events`),En(t,g,`persistent placement residual companions`),En(t,c*208,`persistent placement residual physical state`);let _=(n+c)*s.wordCount*4;En(t,_,`persistent placement exact mass`);let v=Z(r.source.source.inventory.generation,`source inventory generation`),y=Q(t,a.outputBuffer,`original exact placement quantities`,f),b=Q(t,i.compactCountBuffer,`original exact residual count and error`,8),{originalRowOffset:x,...S}=o,C=Object.freeze({...S,currentRowOffset:0,eventRowOffset:n,rowCount:n+c,wordLength:u/Uint32Array.BYTES_PER_ELEMENT}),w=Object.freeze({schema:`peercompute.ulg.exact-placement-residual-storage.v2`,particleCount:n,eventCapacity:c,eventStrideWords:32,companionStrideWords:p,eventByteLength:h,companionByteLength:g,physicalStrideWords:52,physicalByteLength:c*208,countByteLength:8,quantityLayout:C,format:s,historyTransferAdmitted:!1,physicalPublicationAdmitted:!1}),T=Object.freeze([y,b,r.result.outputBuffer,r.source.result.outputBuffer,r.source.source.inventory.buffer,...[`sourcePackedBuffer`,`packedBuffer`,`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`,`eventBuffer`,`auxiliaryBuffer`,`compactEventBuffer`,`compactCompanionBuffer`,`compactReceiptBuffer`].map(e=>i[e])].filter(Boolean));return e.validate(),Object.freeze({buffer:y,countBuffer:b,layout:o,format:s,destinationLayout:C,byteLength:u,sourceByteOffset:d,immutableBuffers:T,residualLayout:w,massByteLength:_,sourceInventoryGeneration:v})}function Gn({frozenSourceStateBuffer:e,frozenSourceThermoBuffer:t,frozenSourceMechanicsBuffer:n,placedDestinationStateBuffer:r,placedDestinationThermoBuffer:i,placedDestinationMechanicsBuffer:a,frozenSourceQuantityBuffer:o=null,frozenSourceResidualCountBuffer:s=null,placedDestinationQuantityBuffer:c=null,placedDestinationMassBuffer:l=null,placedDestinationResidualCountBuffer:u=null,placedDestinationResidualEventBuffer:d=null,placedDestinationResidualCompanionBuffer:f=null,placedDestinationResidualPhysicalBuffer:p=null}){let m=[e,t,n,...[o,s].filter(Boolean)],h=[r,i,a,...[c,l,u,d,f,p].filter(Boolean)];if(new Set(m).size!==m.length)throw X(`frozen placement state, thermo, and mechanics sources must be distinct buffers`,`SOURCE_ALIAS`);for(let e of h)if(m.includes(e))throw X(`frozen placement sources and mutable placed destinations must never alias`,`SOURCE_DESTINATION_ALIAS`);if(new Set(h).size!==h.length)throw X(`placed state, thermo, and mechanics destinations must be distinct buffers`,`DESTINATION_ALIAS`)}function Kn(e,t){let n=e.createCommandEncoder({label:`ulg-schroeder-reaction-placement-destination-initialize`});if(typeof n?.copyBufferToBuffer!=`function`)throw X(`placement destination initialization requires copyBufferToBuffer`,`COPY_UNAVAILABLE`);if(n.copyBufferToBuffer(t.frozenSourceStateBuffer,0,t.placedDestinationStateBuffer,0,t.stateBufferByteLength),n.copyBufferToBuffer(t.frozenSourceThermoBuffer,0,t.placedDestinationThermoBuffer,0,t.thermoBufferByteLength),n.copyBufferToBuffer(t.frozenSourceMechanicsBuffer,0,t.placedDestinationMechanicsBuffer,0,t.mechanicsBufferByteLength),t.placedDestinationQuantityBuffer){if(n.clearBuffer(t.placedDestinationMassBuffer,0,t.placedDestinationMassByteLength),typeof n.clearBuffer!=`function`)throw X(`exact residual destinations require original initialization clears`,`COPY_UNAVAILABLE`);n.clearBuffer(t.placedDestinationResidualEventBuffer,0,t.placedDestinationResidualLayout.eventByteLength),n.clearBuffer(t.placedDestinationResidualCompanionBuffer,0,t.placedDestinationResidualLayout.companionByteLength),n.clearBuffer(t.placedDestinationResidualPhysicalBuffer,0,t.placedDestinationResidualLayout.physicalByteLength),n.copyBufferToBuffer(t.frozenSourceQuantityBuffer,t.frozenSourceQuantityLayout.currentRowOffset*t.frozenSourceQuantityLayout.recordWords*Uint32Array.BYTES_PER_ELEMENT,t.placedDestinationQuantityBuffer,0,t.placedDestinationQuantityByteLength),n.copyBufferToBuffer(t.frozenSourceResidualCountBuffer,0,t.placedDestinationResidualCountBuffer,0,8)}return e.queue.submit([n.finish()]),Object.freeze({schema:`peercompute.ulg.schroeder-reaction-placement-initialization-submission.v0`,status:`placement-destination-initialization-submitted`,submissionObserved:!0,hostQueueFenceCount:0,queueCompletionMethod:`same-gpu-queue-submission-order`,device:e,family:t})}function qn(e,t,n){if(!e.destroyed.has(t)){e.destroyed.add(t);try{v(n)}catch{}}}function Jn(e){e.auxiliaryDestroyed||(e.auxiliaryDestroyed=!0,typeof e.levelAssignment?.destroyAssignmentBuffer==`function`?e.levelAssignment.destroyAssignmentBuffer():qn(e,`level-assignment`,e.levelAssignment?.assignmentBuffer),e.exactSourceRead?(e.exactSourceReleasePromise??=e.exactSourceRead.release(),e.exactSourceReleasePromise.catch(t=>{e.lifecycle.releaseReason=t instanceof Error?t.message:String(t)})):e.reactionWarmArenaLease||(qn(e,`frozen-state`,e.family.frozenSourceStateBuffer),qn(e,`frozen-thermo`,e.family.frozenSourceThermoBuffer),qn(e,`frozen-mechanics`,e.family.frozenSourceMechanicsBuffer)))}function Yn(e,t){let n=new Set(t),r=[`State`,`Thermo`,`Mechanics`].map(t=>e.family[`placedDestination${t}Buffer`]);if(n.size&&e.reactionWarmArenaLease||[...n].some(e=>!r.includes(e)))throw X(`Only cold physical destination components can transfer to a continuation`,`OWNERSHIP_TRANSFER`);return n}function Xn(e,{includeTransferred:t=!1}={}){e.destinationOwnershipTransferred&&!t||(e.family.placedDestinationQuantityBuffer&&(qn(e,`placed-mass`,e.family.placedDestinationMassBuffer),qn(e,`placed-quantity`,e.family.placedDestinationQuantityBuffer),qn(e,`placed-residual-count`,e.family.placedDestinationResidualCountBuffer),qn(e,`placed-residual-events`,e.family.placedDestinationResidualEventBuffer),qn(e,`placed-residual-companions`,e.family.placedDestinationResidualCompanionBuffer),qn(e,`placed-residual-physical`,e.family.placedDestinationResidualPhysicalBuffer)),!e.reactionWarmArenaLease&&(!e.callerOwnedDestinations.state&&!e.destinationPreservedBuffers?.has(e.family.placedDestinationStateBuffer)&&qn(e,`placed-state`,e.family.placedDestinationStateBuffer),!e.callerOwnedDestinations.thermo&&!e.destinationPreservedBuffers?.has(e.family.placedDestinationThermoBuffer)&&qn(e,`placed-thermo`,e.family.placedDestinationThermoBuffer),!e.callerOwnedDestinations.mechanics&&!e.destinationPreservedBuffers?.has(e.family.placedDestinationMechanicsBuffer)&&qn(e,`placed-mechanics`,e.family.placedDestinationMechanicsBuffer)))}function Zn(e){let t=t=>{e.lifecycle.deviceLossStatus=`device-loss-observer-error`,e.lifecycle.deviceLossReason=t instanceof Error?t.message:String(t)},n;try{if(n=e.device?.lost,!n||typeof n.then!=`function`){e.lifecycle.deviceLossStatus=`device-loss-promise-unavailable`;return}}catch(e){t(e);return}e.lifecycle.deviceLossStatus=`device-loss-quarantine-armed`,Promise.resolve(n).then(t=>{e.lifecycle.deviceLossStatus=`device-loss-cleanup-running`,e.deviceLost=!0,e.lifecycle.deviceLossReason=t?.message??String(t||`device lost`);try{Jn(e),Xn(e,{includeTransferred:!0}),e.lifecycle.deviceLossStatus=`device-loss-cleanup-completed`}catch(t){e.lifecycle.deviceLossStatus=`device-loss-cleanup-error`,e.lifecycle.deviceLossReason=t instanceof Error?t.message:String(t)}finally{Mn(e),cr(e,!1)}},t)}function Qn({device:e,ancestorGeneration:t,reactionInputStateBuffer:n,reactionInputThermoBuffer:r,reactionInputMechanicsBuffer:i,transactionRollbackThermoBuffer:a,transactionRollbackMechanicsBuffer:o,frozenResolvedStateBuffer:s,frozenResolvedThermoBuffer:c=null,frozenResolvedMechanicsBuffer:l=null,particleCount:u,reactionDiscoveryProposal:d=null,reactionTable:p=null,exactReactionCandidate:g=null}={}){let _=Z(u,`particleCount`,{positive:!0}),v=Sn(e,t,_),y=Q(e,n,`reaction input state`,_*m*Float32Array.BYTES_PER_ELEMENT),b=Q(e,a,`pre-reaction transaction rollback thermo`,_*f*Float32Array.BYTES_PER_ELEMENT),x=Q(e,r,`reaction input thermo`,_*f*Float32Array.BYTES_PER_ELEMENT),S=Q(e,o,`pre-reaction transaction rollback mechanics`,_*h*Float32Array.BYTES_PER_ELEMENT),C=Q(e,i,`reaction input mechanics`,_*h*Float32Array.BYTES_PER_ELEMENT);if(x!==b||C!==S)throw X(`reaction input thermo and mechanics must be the exact transaction rollback family`,`RESOLVE_ROLLBACK_AUTHORITY`);let w=Q(e,s,`frozen resolved state`),T=`exact-ancestor-position-authority-state`,E=Z(v.execution.positionEpoch,`ancestor position epoch`),D=!1,O=E,k=null,j=g==null?null:Kt(g,{device:e});if(j){let t=j.source,n=t.source,r=t.discovery,i=j.result.physicalOutput;if(n.device!==e||n.generation!==v||n.particleCount!==_||n.stateBuffer!==y||n.thermoBuffer!==x||n.mechanicsBuffer!==C||t.reactionTable!==p||d!=null&&t.reactionDiscoveryProposal!==d||r?.generation!==v||r.admitted!==!0||r.positionAuthorityStateBuffer!==v.source?.sourceStateBuffer||r.sourceCurrentStateBuffer!==y||r.sourceThermoBuffer!==x||r.sourceMechanicsBuffer!==C||i.stateBuffer!==w||i.thermoBuffer!==c||i.mechanicsBuffer!==l)throw X(`resolve certificate requires the original retained exact routing family`,`RESOLVE_DISCOVERY_AUTHORITY`);D=y!==v.source?.sourceStateBuffer,O=D?bn(E,`post-G2P exact reaction discovery position epoch`):E,T=`authenticated-retained-exact-reaction-routing-source`}else if(d==null&&p!=null)throw X(`reaction discovery table authority cannot be supplied without the exact branded proposal`,`RESOLVE_DISCOVERY_AUTHORITY`);if(!j&&d!=null){if(k=yt(d,{device:e,generation:v,particleCount:_,reactionCount:p?.reactionCount,reactionTable:p,sourceStateBuffer:y,sourceThermoBuffer:x}),k?.ready!==!0||k.authenticated===!1||k.admitted!==!0||k.generation!==v||k.positionAuthorityStateBuffer!==v.source?.sourceStateBuffer||k.sourceCurrentStateBuffer!==y||k.sourceThermoBuffer!==x)throw X(k?.reason||`resolve-position certificate requires the exact authenticated reaction discovery source family`,`RESOLVE_DISCOVERY_AUTHORITY`);D=y!==v.source?.sourceStateBuffer,O=D?bn(E,`post-G2P reaction discovery position epoch`):E,T=D?`authenticated-displacement-certified-post-g2p-reaction-discovery-current-state`:`authenticated-reaction-discovery-over-exact-ancestor-position-state`}else if(!j&&y!==v.source?.sourceStateBuffer)throw X(`resolve-position certificate requires the exact ancestor source state`,`RESOLVE_SOURCE_IDENTITY`);if(n===s)throw X(`reaction input and frozen resolved state must be distinct buffers`,`RESOLVE_ALIAS`);if(new Set([y,b,S,w]).size!==4)throw X(`pre-reaction rollback state, thermo, mechanics, and post-reaction resolved state must not alias`,`RESOLVE_ALIAS`);let M=Object.freeze({schema:en,status:`reaction-resolve-position-invariance-certified`,certified:!0,stageIdentity:`reaction-resolve`,mutationPolicy:`xyz-copied-exactly-mass-velocity-energy-material-phase-mechanics-may-change`,sourceAuthority:T,prePlacementPositionChanged:D,ancestorPositionEpoch:E,resolvedPositionEpoch:O,ancestorGenerationId:v.execution.generationId,ancestorPositionEpoch:v.execution.positionEpoch,particleCount:_,deviceId:A(e)});return ln.add(M),un.set(M,{device:e,ancestorGeneration:v,reactionInputStateBuffer:y,reactionInputThermoBuffer:x,reactionInputMechanicsBuffer:C,transactionRollbackThermoBuffer:b,transactionRollbackMechanicsBuffer:S,reactionDiscoveryProposal:d,reactionTable:p,exactReactionCandidate:g,frozenResolvedThermoBuffer:c,frozenResolvedMechanicsBuffer:l,sourceAuthority:T,prePlacementPositionChanged:D,ancestorPositionEpoch:E,resolvedPositionEpoch:O,frozenResolvedStateBuffer:w,particleCount:_}),M}function $n(e,{device:t,ancestorGeneration:n,particleCount:r,exactSourceRead:i=null}){try{if(e.reactionInputThermoBuffer!==e.transactionRollbackThermoBuffer||e.reactionInputMechanicsBuffer!==e.transactionRollbackMechanicsBuffer)return!1;Q(t,e.transactionRollbackThermoBuffer,`current pre-reaction transaction rollback thermo`,r*f*Float32Array.BYTES_PER_ELEMENT),Q(t,e.transactionRollbackMechanicsBuffer,`current pre-reaction transaction rollback mechanics`,r*h*Float32Array.BYTES_PER_ELEMENT)}catch{return!1}if(e.exactReactionCandidate)try{let{result:a,source:o}=i?i.validate():Kt(e.exactReactionCandidate,{device:t}),s=o.source,c=o.discovery,l=a.physicalOutput,u=s.stateBuffer!==n.source?.sourceStateBuffer;return a===e.exactReactionCandidate&&s.device===t&&s.generation===n&&s.particleCount===r&&s.stateBuffer===e.reactionInputStateBuffer&&s.thermoBuffer===e.reactionInputThermoBuffer&&s.mechanicsBuffer===e.reactionInputMechanicsBuffer&&o.reactionTable===e.reactionTable&&(e.reactionDiscoveryProposal==null||o.reactionDiscoveryProposal===e.reactionDiscoveryProposal)&&c?.admitted===!0&&c.generation===n&&c.positionAuthorityStateBuffer===n.source?.sourceStateBuffer&&c.sourceCurrentStateBuffer===s.stateBuffer&&c.sourceThermoBuffer===s.thermoBuffer&&c.sourceMechanicsBuffer===s.mechanicsBuffer&&l.stateBuffer===e.frozenResolvedStateBuffer&&l.thermoBuffer===e.frozenResolvedThermoBuffer&&l.mechanicsBuffer===e.frozenResolvedMechanicsBuffer&&e.prePlacementPositionChanged===u&&e.ancestorPositionEpoch===n.execution.positionEpoch&&e.resolvedPositionEpoch===(u?bn(n.execution.positionEpoch,`post-G2P exact reaction position epoch`):n.execution.positionEpoch)}catch{return!1}if(e.sourceAuthority===`exact-ancestor-position-authority-state`)return e.reactionDiscoveryProposal==null&&e.reactionTable==null&&e.reactionInputStateBuffer===n.source?.sourceStateBuffer&&e.prePlacementPositionChanged===!1&&e.ancestorPositionEpoch===n.execution.positionEpoch&&e.resolvedPositionEpoch===n.execution.positionEpoch;if(![`authenticated-displacement-certified-post-g2p-reaction-discovery-current-state`,`authenticated-reaction-discovery-over-exact-ancestor-position-state`].includes(e.sourceAuthority)||e.reactionDiscoveryProposal==null||e.reactionTable==null||e.reactionInputThermoBuffer==null)return!1;try{let i=yt(e.reactionDiscoveryProposal,{device:t,generation:n,particleCount:r,reactionCount:e.reactionTable.reactionCount,reactionTable:e.reactionTable,sourceStateBuffer:e.reactionInputStateBuffer,sourceThermoBuffer:e.reactionInputThermoBuffer}),a=e.reactionInputStateBuffer!==n.source?.sourceStateBuffer,o=a?bn(n.execution.positionEpoch,`post-G2P reaction discovery position epoch`):n.execution.positionEpoch;return i?.ready===!0&&i.admitted===!0&&i.generation===n&&i.positionAuthorityStateBuffer===n.source?.sourceStateBuffer&&i.sourceCurrentStateBuffer===e.reactionInputStateBuffer&&i.sourceThermoBuffer===e.reactionInputThermoBuffer&&e.prePlacementPositionChanged===a&&e.ancestorPositionEpoch===n.execution.positionEpoch&&e.resolvedPositionEpoch===o}catch{return!1}}function er(e){return!!(e&&dn.has(e)&&e.schema===`peercompute.ulg.schroeder-spatial-reaction-placement-source-family.v2`&&e.ready===!0&&e.authenticated===!0)}function tr(e,{device:t=null}={}){if(!er(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let n=fn.get(e);if(!n||t&&n.device!==t)throw X(`placement source family belongs to another device`,`DEVICE_MISMATCH`);if(n.deviceLost)throw X(`placement source family is quarantined after device loss: ${n.lifecycle.deviceLossReason}`,`DEVICE_LOST`);if(n.lifecycle.releaseScheduled===!0||n.lifecycle.releaseStatus===`released-after-final-consumer`)throw X(`placement source family is terminal or retiring`,`RETIRED`);if(n.exactSourceRead&&(Sn(n.device,n.generation,e.particleCount),n.exactSourceRead.validate(),!n.exactQuantityBindings||Object.entries(n.exactQuantityBindings).some(([t,n])=>e[t]!==n)))throw X(`persistent exact quantities changed their original destination owner`,`QUANTITY_IDENTITY`);if(Gn(e),e.generation!==n.generation||e.ancestorPublicGeneration!==n.generation||e.sharedSpatialAuthorityBorrowed!==!0||e.private!==!1||n.ownsGeneration!==!1||e.directoryBuffer!==n.generation.execution.directoryBuffer||e.directorySourceBuffer!==n.generation.source.sourceBuffer||e.directoryPositionAuthorityStateBuffer!==n.generation.source.sourceStateBuffer)throw X(`placement source family no longer identifies its exact borrowed canonical generation`,`SOURCE_FAMILY_IDENTITY`);return e}function nr(e,{device:t}={}){tr(e,{device:t});let n=fn.get(e);if(!n.exactSourceRead)return null;let r=()=>(tr(e,{device:n.device}),n.exactSourceRead.validate());return Object.freeze({view:r(),validate:r,markDerivedBuffers(e,t){r(),n.exactSourceRead.markDerivedBuffers(e,t),r()}})}function rr(e,{device:t=null}={}){if(!er(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let n=fn.get(e);if(!n||t&&n.device!==t)throw X(`placement source family belongs to another device`,`DEVICE_MISMATCH`);return Object.freeze({schema:an,status:n.deviceLost?`schroeder-reaction-placement-source-family-device-lost-quarantined`:n.lifecycle.releaseScheduled?`schroeder-reaction-placement-source-family-retiring`:`schroeder-reaction-placement-source-family-active`,active:!n.deviceLost&&n.lifecycle.releaseScheduled!==!0,releaseScheduled:n.lifecycle.releaseScheduled===!0,releaseStatus:n.lifecycle.releaseStatus,deviceLost:n.deviceLost===!0,deviceLossStatus:n.lifecycle.deviceLossStatus,destinationOwnershipTransferred:n.destinationOwnershipTransferred,destinationStorageGeneration:e.placedDestinationStorageGeneration,deviceId:e.deviceId,generationId:e.generationId})}async function ir(t,{placementArtifact:n}={}){let r=tr(t),i=fn.get(r);if(i.positionEpochFloorReceipt){if(i.finalizedPlacementArtifact!==n)throw X(`placement source family was already finalized by another artifact`,`DUPLICATE_FINALIZATION`);return i.positionEpochFloorReceipt}let a=await e(()=>import(`./schroederSpatialReactionProductPlacementGpu-BR1tpVXs.js`),[],import.meta.url),o=tr(t,{device:i.device});if(o!==r||fn.get(o)!==i||i.generation?.execution?.released===!0||i.generation?.releaseScheduled===!0)throw X(`placement source family retired while finalizing its position epoch floor`,`RETIRED`);if(i.positionEpochFloorReceipt){if(i.finalizedPlacementArtifact!==n)throw X(`placement source family was already finalized by another artifact`,`DUPLICATE_FINALIZATION`);return i.positionEpochFloorReceipt}if(!a.isSubmittedSchroederSpatialReactionProductPlacementArtifact?.(n)||n.submitPerformed!==!0||n.gpuResident!==!0||n.authenticated!==!1||n.gpuAuthenticated!==!1||n.submissionAuthenticated!==!0||n.destinationSafetyAuthenticated!==!0||n.placementOutcomeObserved!==!1||n.transactionalPublicationGateEncoded!==!0||n.transactionalTerminalSealEncoded!==!0||n.transactionalFailClosedRecoveryEncoded!==!0||n.transactionalAuxiliaryMaterializationEncoded!==!0||n.destinationPublicationMode!==`gpu-terminal-safe-placed-or-exact-pre-reaction-fallback`||n.positionMayChange!==!0||n.topologyMayChange!==!0||n.placementSourceFamily!==t||i.exactQuantityBindings&&Object.entries(i.exactQuantityBindings).some(([e,t])=>n[e]!==t)||n.generation!==i.generation||n.placedDestinationStateBuffer!==t.placedDestinationStateBuffer||n.placedDestinationThermoBuffer!==t.placedDestinationThermoBuffer||n.placedDestinationMechanicsBuffer!==t.placedDestinationMechanicsBuffer||n.frozenSourceStateBuffer!==t.frozenSourceStateBuffer||n.frozenSourceThermoBuffer!==t.frozenSourceThermoBuffer||n.frozenSourceMechanicsBuffer!==t.frozenSourceMechanicsBuffer)throw X(`position epoch floor requires the exact one-shot resident placement-submission artifact`,`FINALIZATION`);let s=t.epochIdentity.positionEpoch,c=bn(s,`placement position epoch floor`),l=Object.freeze({schema:rn,status:`schroeder-reaction-placement-position-epoch-floor-authenticated-after-resident-submission`,finalized:!0,authenticated:!0,positionEpochFloorAuthenticated:!0,destinationSafetyAuthenticated:!0,placementOutcomeAuthenticated:!1,submitPerformed:!0,gpuCompletionObserved:!1,placementOutcomeObserved:!1,transactionalPublicationGateEncoded:!0,transactionalTerminalSealEncoded:!0,transactionalFailClosedRecoveryEncoded:!0,transactionalAuxiliaryMaterializationEncoded:!0,destinationPublicationMode:`gpu-terminal-safe-placed-or-exact-pre-reaction-fallback`,completionMode:`gpu-resident-terminal-safe-placed-or-pre-reaction-fallback`,positionMutationObserved:!1,positionMayHaveChanged:!0,positionEpochAdvanceRequired:!0,topologyMayChange:!0,conservativeTopologyAdvanceRequired:!0,sparePlacementEventCount:null,observedPositionMutationEventCount:null,sourcePositionEpoch:s,positionEpochFloor:c,destinationStorageGeneration:t.placedDestinationStorageGeneration,ancestorPublicGenerationId:t.ancestorPublicGenerationId,placementGenerationId:t.generationId,deviceId:t.deviceId});return mn.add(l),hn.set(l,{device:i.device,sourceFamily:t,ancestorPublicGeneration:t.ancestorPublicGeneration,placementArtifact:n,stateBuffer:t.placedDestinationStateBuffer,thermoBuffer:t.placedDestinationThermoBuffer,mechanicsBuffer:t.placedDestinationMechanicsBuffer,sourcePositionEpoch:s,positionEpochFloor:c,destinationStorageGeneration:t.placedDestinationStorageGeneration}),i.finalizedPlacementArtifact=n,i.positionEpochFloorReceipt=l,l}function ar(e,{device:t,ancestorPublicGeneration:n}={}){let r=hn.get(e);return!!(r&&mn.has(e)&&Object.isFrozen(e)&&e.schema===`peercompute.ulg.schroeder-spatial-reaction-placement-position-epoch-floor-receipt.v1`&&e.finalized===!0&&e.authenticated===!0&&e.positionEpochFloorAuthenticated===!0&&e.destinationSafetyAuthenticated===!0&&e.placementOutcomeAuthenticated===!1&&e.placementOutcomeObserved===!1&&e.transactionalPublicationGateEncoded===!0&&e.transactionalTerminalSealEncoded===!0&&e.transactionalFailClosedRecoveryEncoded===!0&&e.transactionalAuxiliaryMaterializationEncoded===!0&&e.destinationPublicationMode===`gpu-terminal-safe-placed-or-exact-pre-reaction-fallback`&&e.positionMutationObserved===!1&&e.positionMayHaveChanged===!0&&e.positionEpochAdvanceRequired===!0&&r.device===t&&e.deviceId===A(t)&&r.ancestorPublicGeneration===n&&r.sourceFamily.ancestorPublicGeneration===n&&r.sourcePositionEpoch===r.sourceFamily.epochIdentity.positionEpoch&&e.sourcePositionEpoch===r.sourcePositionEpoch&&e.positionEpochFloor===r.positionEpochFloor&&xn(e.sourcePositionEpoch,e.positionEpochFloor)&&e.sourcePositionEpoch>=n?.execution?.positionEpoch&&e.positionEpochFloor>n?.execution?.positionEpoch)}function or(e,{requestQueueOrderedCleanupClaim:t=!1}={}){if(!er(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let n=fn.get(e);if(!n||n.deviceLost||n.lifecycle.releaseStatus===`released-after-final-consumer`||n.lifecycle.releaseScheduled!==!0||!n.finalizedPlacementArtifact||!n.positionEpochFloorReceipt)throw X(`placement destination ownership can only transfer during the exact retirement handoff`,`OWNERSHIP_TRANSFER`);if(n.destinationOwnershipTransferred)return!1;n.reactionWarmArenaLease&&Bn(n.reactionWarmArenaLease,e,n.device);let r=n.reactionWarmArenaLease?()=>{if(n.destinationCleanupStarted=!0,n.destinationCleanupCompleted)return;if(n.deviceLost){n.destinationCleanupCompleted=!0;return}let{leaseRecord:e,record:t}=Ln(n.reactionWarmArenaLease,{device:n.device});e.releaseScheduled=!0,e.released=!0,t.inFlight=!1,t.boundSourceFamily=null,t.destinationOwnershipTransferred=!1,t.terminal||t.deviceLost?kn(t,{force:!0}):t.phase=`idle`,n.destinationCleanupCompleted=!0}:()=>{n.destinationCleanupStarted=!0,!n.destinationCleanupCompleted&&(Xn(n,{includeTransferred:!0}),n.destinationCleanupCompleted=!0)};t===!0&&(n.destinationCleanup=r,n.destinationCleanupClaim=_(Xt,n.device,{producerOutput:e,cleanup:r})),n.destinationOwnershipTransferred=!0,n.lifecycle.destinationOwnership=`transferred-to-reaction-continuation`;let i=n.pendingQueueOrderedPlacementArtifact??null;return n.pendingQueueOrderedPlacementArtifact=null,i&&hr(n,i),!0}function sr(e){let t=fn.get(e);return t?.destinationOwnershipTransferred===!0?t.destinationCleanupClaim??null:null}function cr(e,t){for(let n of e.destinationReadWaiters)n(t);e.destinationReadWaiters.clear()}function lr(e){return e.deviceLost?Promise.resolve(!1):e.destinationActiveReadCount===0?Promise.resolve(!0):new Promise(t=>e.destinationReadWaiters.add(t))}function ur(e,{device:t}={}){let n=fn.get(e);if(!n||n.device!==t||n.deviceLost||!n.destinationOwnershipTransferred||!n.finalizedPlacementArtifact||!n.positionEpochFloorReceipt||n.destinationReturnScheduled||n.destinationCleanupStarted||n.destinationCleanupCompleted||Object.values(n.callerOwnedDestinations).some(Boolean))throw X(`destination read requires the original live transferred placement owner`,`DESTINATION_READ`);let r={device:t,particleCount:e.particleCount,stateBuffer:e.placedDestinationStateBuffer,thermoBuffer:e.placedDestinationThermoBuffer,mechanicsBuffer:e.placedDestinationMechanicsBuffer,quantityBuffer:e.placedDestinationQuantityBuffer??null,massBuffer:e.placedDestinationMassBuffer??null,massByteLength:e.placedDestinationMassByteLength??0,sourceInventoryGeneration:e.placedDestinationMassSourceGeneration??null,placementStorageGeneration:e.placedDestinationStorageGeneration,inventoryLineage:(()=>{let t=e.identityBuffer;if(!t)return null;let n=Qt.get(t);return n||(n=Object.freeze({}),Qt.set(t,n)),n})(),quantityLayout:e.placedDestinationQuantityLayout??null,format:e.placedDestinationQuantityFormat??null,residualCountBuffer:e.placedDestinationResidualCountBuffer??null,residualEventBuffer:e.placedDestinationResidualEventBuffer??null,residualCompanionBuffer:e.placedDestinationResidualCompanionBuffer??null,residualPhysicalBuffer:e.placedDestinationResidualPhysicalBuffer??null,residualLayout:e.placedDestinationResidualLayout??null,physicalPublicationAdmitted:!1},i={record:n,released:!1,completed:!1,completion:null,cleanup:null};i.cleanup=()=>{if(i.completed)return;let e=i.record;i.completed=!0,i.released=!0,i.record=null,e.destinationActiveReadCount--,e.destinationActiveReadCount===0&&cr(e,!e.deviceLost)};let a=_(Zt,t,{producerOutput:r,cleanup:i.cleanup});return Object.defineProperty(r,"queueOrderedCleanupClaim",{value:a}),Object.freeze(r),pn.set(r,i),n.destinationActiveReadCount++,r}function dr(e,{device:t}={}){let n=pn.get(e),r=n?.record;if(!r||n.released||r.device!==t||r.deviceLost||r.destinationCleanupCompleted)throw X(`destination consumption requires its original live retained read`,`DESTINATION_READ`);return e}async function fr(t,{device:n}={}){let r=ur(t,{device:n});try{let{createSphExactMassInventoryFromReactionPlacementWebGpu:t}=await e(async()=>{let{createSphExactMassInventoryFromReactionPlacementWebGpu:e}=await import(`./sphExactMassInventoryGpu-BElZPKk1.js`);return{createSphExactMassInventoryFromReactionPlacementWebGpu:e}},[],import.meta.url);return await t({device:n,placementRead:r})}catch(e){throw await mr(r),e}}async function pr(t,{device:n}={}){let r=ur(t,{device:n});try{let{createResidentProductMassHandleFromPlacementRead:t}=await e(async()=>{let{createResidentProductMassHandleFromPlacementRead:e}=await import(`./sphReactionGpuSummary-C-S1VXQZ.js`);return{createResidentProductMassHandleFromPlacementRead:e}},[],import.meta.url);return await t({device:n,placementRead:r})}catch(e){throw await mr(r),e}}function mr(e,{queueOrderedFinalConsumer:t=null}={}){let n=pn.get(e);if(!n)throw X(`destination retirement requires the original retained read`,`DESTINATION_READ`);if(n.released)return n.completion;let r=n.record;if(t!=null)b(r.device,n.cleanup,{queueOrderedFinalConsumer:t,producerClaim:e.queueOrderedCleanupClaim,producerOutput:e,producerFamily:`schroeder-reaction-placement-destination-read`}),n.completion=Promise.resolve(!r.deviceLost);else{if(r.deviceLost)return n.cleanup(),n.completion=Promise.resolve(!1),n.completion;C(e.queueOrderedCleanupClaim,r.device,{producerOutput:e,cleanup:n.cleanup}),n.released=!0,n.completion=jn(r,An(r.device)).then(e=>(n.cleanup(),e&&!r.deviceLost))}return n.completion}function hr(e,t,{retireDestinations:n=!1}={}){e.lifecycle.releaseStatus=`borrowed-directory-family-cleanup-queue-ordered-after-placement-consumer`,e.retireDestinationsOnSourceCleanup=n===!0;let r=b(e.device,e.sourceFamilyCleanup,{queueOrderedFinalConsumer:t.queueOrderedFinalConsumerCapability,producerClaim:e.sourceFamilyCleanupClaim,producerOutput:e.family,producerFamily:`schroeder-reaction-placement-source-family`}),i=n===!0&&e.reactionWarmArenaLease?Un(e.reactionWarmArenaLease,{device:e.device,completionFence:An(e.device),abandon:!0,destroy:!0}):Promise.resolve(!0);e.lifecycle.releasePromise=Promise.all([Promise.resolve(r),Promise.resolve(i),Promise.resolve(e.exactSourceReleasePromise??!0)]).then(([,e,t])=>e!==!1&&t!==!1)}function gr(e,{placementArtifact:t=null,abandon:n=!1,retireDestinations:r=!1}={}){if(!er(e))throw X(`placement source family was not minted by the shared-directory epoch builder`,`SOURCE_FAMILY_BRAND`);let i=fn.get(e);if(!i)throw X(`placement source family has no exact runtime owner record`,`SOURCE_FAMILY_IDENTITY`);if(i.lifecycle.releaseScheduled===!0)return!1;if(n===!0&&i.exactSourceRead||tr(e),n!==!0&&(!t||i.finalizedPlacementArtifact!==t||!i.positionEpochFloorReceipt))throw X(`normal placement retirement requires the exact finalized placement artifact and position-epoch-floor receipt`,`FINALIZATION`);if(i.completion.status=t?`placement-consumer-submitted`:`placement-consumer-submission-observed-without-artifact`,i.completion.placementArtifact=t,t&&t.queueOrderedReleaseAuthorized===!0&&t.queueFenceStatus===`same-queue-submission-order`&&t.hostQueueFenceCount===0&&t.arenaReuseAllowed===!0)return i.lifecycle.releaseScheduled=!0,i.destinationOwnershipTransferred!==!0&&r!==!0?(i.lifecycle.releaseStatus=`awaiting-explicit-destination-disposition`,i.lifecycle.releaseReason=`queue-ordered placement retirement requires transfer or explicit destination retirement`,i.pendingQueueOrderedPlacementArtifact=t,!0):(hr(i,t,{retireDestinations:r}),!0);if(i.sourceFamilyCleanupClaim&&i.sourceFamilyCleanup)try{C(i.sourceFamilyCleanupClaim,i.device,{producerOutput:i.family,cleanup:i.sourceFamilyCleanup})}catch{}let a=i.initializationFence,o=t?.queueFence??(a?.submissionObserved===!0?An(i.device):a)??null;return t&&(t.queueFenceStatus!==`exact-queue-submission-fence`||t.arenaReuseAllowed!==!0)?(i.lifecycle.releaseStatus=`retained-without-exact-queue-fence`,i.lifecycle.releaseReason=`placement-family cleanup requires the exact submission queue fence`,!1):(i.lifecycle.releaseScheduled=!0,i.lifecycle.releaseStatus=`borrowed-directory-family-cleanup-scheduled-after-placement-consumer`,i.lifecycle.releasePromise=jn(i,o,e=>{if(i.lifecycle.releaseStatus=`retained-cleanup-fence-error`,i.lifecycle.releaseReason=e instanceof Error?e.message:String(e),i.reactionWarmArenaLease&&!i.warmArenaReleasePromise)try{i.warmArenaReleasePromise=Un(i.reactionWarmArenaLease,{device:i.device,completionFence:Promise.resolve(!1),abandon:!0})}catch{}}).then(e=>!e||i.deviceLost?(i.lifecycle.releaseStatus=`released-after-device-loss`,!1):(Jn(i),Xn(i),i.reactionWarmArenaLease&&!i.destinationOwnershipTransferred&&(i.warmArenaReleasePromise=Un(i.reactionWarmArenaLease,{device:i.device,completionFence:Promise.resolve(!0),abandon:!0})),i.lifecycle.releaseStatus=`released-after-final-consumer`,i.lifecycle.releaseReason=null,i.completion.status=`placement-consumer-completed`,i.exactSourceReleasePromise??!0)),!0)}async function _r({device:t,ancestorPublicGeneration:n,sphParticleState:r,mlsMpmParticleState:i,sphParticleUpload:a=null,frozenSourceStateBuffer:o,frozenSourceThermoBuffer:s,frozenSourceMechanicsBuffer:c,stableIdentityBuffer:l=a?.identityBuffer??null,positionInvariantCertificate:u,placedDestinationStateBuffer:d=null,placedDestinationThermoBuffer:g=null,placedDestinationMechanicsBuffer:y=null,reactionWarmArenaLease:b=null}={}){if(!t?.createBuffer||!t?.createCommandEncoder||!t?.queue?.submit)throw TypeError(`reaction placement epoch requires a WebGPU-like device and queue`);let x=Z(r?.particleCount,`sphParticleState.particleCount`,{positive:!0});if(i?.particleCount!==x)throw X(`SPH and MLS-MPM particle counts must match`,`PARTICLE_COUNT`);let C=Sn(t,n,x),w=x*m*Float32Array.BYTES_PER_ELEMENT,E=x*f*Float32Array.BYTES_PER_ELEMENT,O=x*h*Float32Array.BYTES_PER_ELEMENT,k=(b?Rn(b,{device:t,particleCapacity:x}):null)?.buffers??null,M=Q(t,o,`frozen resolved state`,w),N=Q(t,s,`frozen resolved thermo`,E),P=Q(t,c,`frozen resolved mechanics`,O),ee=[M,N,P],F=l?[...ee,l]:ee;if(new Set(F).size!==F.length)throw X(`frozen placement state, thermo, mechanics, and identity sources must be pairwise distinct`,`SOURCE_ALIAS`);if(k&&(M!==k.resolvedState||N!==k.resolvedThermo||P!==k.resolvedMechanics))throw X(`reaction warm arena must carry the exact frozen resolve output family`,`WARM_ARENA_IDENTITY`);let I=un.get(u);if(!ln.has(u)||!I||I.device!==t||I.ancestorGeneration!==C||!$n(I,{device:t,ancestorGeneration:C,particleCount:x})||u.sourceAuthority!==I.sourceAuthority||u.prePlacementPositionChanged!==I.prePlacementPositionChanged||u.ancestorPositionEpoch!==I.ancestorPositionEpoch||u.resolvedPositionEpoch!==I.resolvedPositionEpoch||I.frozenResolvedStateBuffer!==M||I.exactReactionCandidate&&(I.frozenResolvedThermoBuffer!==N||I.frozenResolvedMechanicsBuffer!==P||b!=null)||I.particleCount!==x)throw X(`numeric position-epoch inheritance requires the exact resolve certificate`,`POSITION_INVARIANCE`);let L=I.exactReactionCandidate?qt(I.exactReactionCandidate,{device:t}):null,R=!1;try{if(L){let e=L.view.source.source.sourceSphUpload;if(a!==e||l!==(e?.identityBuffer??null))throw X(`exact placement requires the original stable identity upload`,`SOURCE_FAMILY_IDENTITY`)}let n=Q(t,I.reactionInputStateBuffer,`pre-reaction transaction rollback state`,w),r=Q(t,I.transactionRollbackThermoBuffer,`pre-reaction transaction rollback thermo`,E),i=Q(t,I.transactionRollbackMechanicsBuffer,`pre-reaction transaction rollback mechanics`,O);if(new Set([n,r,i,M,N,P]).size!==6)throw X(`pre-reaction rollback and post-reaction frozen buffer families must be pairwise distinct`,`RESOLVE_ALIAS`);let o=a?.identityRequired===!0,s=x*p*Uint32Array.BYTES_PER_ELEMENT;(o||l)&&Q(t,l,`stable particle identity`,s);let{allocateSchroederSpatialSuccessorBufferFamilyIdentity:c}=await e(async()=>{let{allocateSchroederSpatialSuccessorBufferFamilyIdentity:e}=await import(`./schroederSpatialSuccessorSourceFamily-BitWSWj0.js`);return{allocateSchroederSpatialSuccessorBufferFamilyIdentity:e}},[],import.meta.url);if(Sn(t,C,x),!$n(I,{device:t,ancestorGeneration:C,particleCount:x,exactSourceRead:L}))throw X(`placement source changed during epoch preparation`,`POSITION_INVARIANCE`);let f=L?Wn(L,t,x):null,m=Cn(C.execution),h=c({device:t,afterStorageGeneration:m.storageGeneration,purpose:`reaction-placement-frozen-resolved-source-family`}),F=c({device:t,afterStorageGeneration:h.storageGeneration,purpose:`reaction-placement-final-destination-family`}),te=d??k?.placedState??null,ne=g??k?.placedThermo??null,re=y??k?.placedMechanics??null;if(k&&(te!==k.placedState||ne!==k.placedThermo||re!==k.placedMechanics))throw X(`reaction warm arena placement destinations cannot be replaced or aliased`,`WARM_ARENA_IDENTITY`);let z=[te,ne,re].filter(Boolean);if(z.some(e=>ee.includes(e))||z.some(e=>f?.immutableBuffers.includes(e))||z.some(e=>[n,r,i].includes(e))||new Set(z).size!==z.length)throw X(`provided placement destinations must be distinct from every frozen source and each other`,`SOURCE_DESTINATION_ALIAS`);let ie=te?Q(t,te,`placed destination state`,w):null,ae=ne?Q(t,ne,`placed destination thermo`,E):null,B=re?Q(t,re,`placed destination mechanics`,O):null,oe=ie,V=ae,se=B,ce=null,le=null,ue=null,H=null,de=null,fe=null,U=new Set,pe=new Set([...ee,...f?.immutableBuffers??[],...z,n,r,i,l,C.execution.directoryBuffer,C.source.sourceBuffer,C.source.sourceStateBuffer].filter(Boolean)),me=typeof globalThis.GPUDevice==`function`&&t instanceof globalThis.GPUDevice,W=(e,t,n,r=!1)=>{let i=cn.STORAGE|cn.COPY_SRC|cn.COPY_DST,a;if(me&&r){let r=Math.max(4,n),o=S(e,{bucketKey:t,label:t,size:r,usage:i});a=pe.has(o)||U.has(o)?wn(e,t,n):j(T(o,e,{bucketKey:t,size:r,usage:i}),e)}else a=wn(e,t,n);if(pe.has(a)||U.has(a))throw X(`allocated placement destination aliases an original source or sibling`,`DESTINATION_ALIAS`);if(U.add(a),!Number.isSafeInteger(a.size)||a.size<n||(a.usage&i)!==i)throw X(`allocated placement destination does not cover its original extent and usage`,`QUANTITY_CAPACITY`);return a},he=()=>{for(let e of U)try{v(e,{allowPool:!1})}catch{}U.clear()};try{oe||=W(t,`ulg-schroeder-reaction-placement-state-destination`,w,!0),V||=W(t,`ulg-schroeder-reaction-placement-thermo-destination`,E,!0),se||=W(t,`ulg-schroeder-reaction-placement-mechanics-destination`,O,!0),f&&(ce=W(t,`ulg-schroeder-reaction-placement-quantity-destination`,f.byteLength),ue=W(t,`ulg-schroeder-reaction-placement-residual-count-destination`,8),H=W(t,`ulg-schroeder-reaction-placement-residual-events-destination`,f.residualLayout.eventByteLength),de=W(t,`ulg-schroeder-reaction-placement-residual-companions-destination`,f.residualLayout.companionByteLength),fe=W(t,`ulg-schroeder-reaction-placement-residual-physical-destination`,f.residualLayout.physicalByteLength),le=W(t,`ulg-schroeder-reaction-placement-mass-destination`,f.massByteLength))}catch(e){throw he(),e}let ge=Object.freeze({state:!!d,thermo:!!g,mechanics:!!y}),_e=Object.freeze({state:!!k,thermo:!!k,mechanics:!!k}),ve=null;try{let e={...f?{frozenSourceQuantityBuffer:f.buffer,frozenSourceQuantityLayout:f.layout,frozenSourceResidualCountBuffer:f.countBuffer,placedDestinationQuantityBuffer:ce,placedDestinationMassBuffer:le,placedDestinationMassByteLength:f.massByteLength,placedDestinationMassSourceGeneration:f.sourceInventoryGeneration,placedDestinationQuantityLayout:f.destinationLayout,placedDestinationQuantityFormat:f.format,placedDestinationQuantityByteLength:f.byteLength,placedDestinationResidualCountBuffer:ue,placedDestinationResidualEventBuffer:H,placedDestinationResidualCompanionBuffer:de,placedDestinationResidualPhysicalBuffer:fe,placedDestinationResidualLayout:f.residualLayout}:{},frozenSourceStateBuffer:M,frozenSourceThermoBuffer:N,frozenSourceMechanicsBuffer:P,transactionRollbackStateBuffer:n,transactionRollbackThermoBuffer:r,transactionRollbackMechanicsBuffer:i,placedDestinationStateBuffer:oe,placedDestinationThermoBuffer:V,placedDestinationMechanicsBuffer:se,stateBufferByteLength:w,thermoBufferByteLength:E,mechanicsBufferByteLength:O};Gn(e);let a=Object.freeze({storageGeneration:h.storageGeneration,physicsTick:m.physicsTick,physicsSubstep:bn(m.physicsSubstep,`placement physics substep`),positionEpoch:I.resolvedPositionEpoch,topologyEpoch:m.topologyEpoch,chartEpoch:m.chartEpoch,levelEpoch:m.levelEpoch,supportEpoch:m.supportEpoch});Sn(t,C,x),L?.validate(),L?.markDerivedBuffers([oe,V,ce,le,ue,H,de,fe].filter(Boolean),{mechanicsBuffers:[se]}),ve=Kn(t,e),Sn(t,C,x),L?.validate();let o=Object.freeze({stageIdentity:tn,sourceFamilyId:nn,generationId:C.execution.generationId,...a}),s={status:`placement-consumer-not-yet-submitted`,placementArtifact:null},c={status:`shared-directory-placement-family-retained`,destinationOwnership:`placement-family-owned-destination`,releaseScheduled:!1,releaseStatus:`retained-for-placement-consumer`,releaseReason:null,releasePromise:null,deviceLossStatus:`device-loss-quarantine-not-armed`,deviceLossReason:null},d={schema:Jt,status:`schroeder-spatial-reaction-placement-source-family-ready`,ready:!0,authenticated:!0,private:!1,sharedSpatialAuthorityBorrowed:!0,stageIdentity:tn,sourceFamilyId:nn,deviceId:A(t),particleCount:x,generation:C,generationId:C.execution.generationId,epochIdentity:a,stageEpochTuple:o,ancestorPublicGeneration:C,ancestorPublicGenerationId:C.execution.generationId,ancestorPublicEpochIdentity:m,directoryEpochIdentity:m,queryStateEpochIdentity:a,ancestorLineageStatus:`exact-public-generation-ancestor-bound`,positionInvariantCertificate:u,positionEpochInheritance:`certified-reaction-resolve-does-not-integrate-positions`,levelAssignment:null,directoryBuffer:C.execution.directoryBuffer,directorySourceBuffer:C.source.sourceBuffer,directoryPositionAuthorityStateBuffer:C.source.sourceStateBuffer,sourceBuffer:C.source.sourceBuffer,identityBuffer:l,identityMode:l?`stable-explicit-particle-identity-buffer`:`stable-implicit-source-row-index`,...e,placedDestinationPublicationStatus:`transactional-mutable-destination-initialized-awaiting-placement`,placedDestinationStorageGeneration:F.storageGeneration,exactNearQueryGeometry:Object.freeze({authenticated:!0,chartId:C.execution.queryChartId,minLevel:C.execution.queryMinLevel,maxLevel:C.execution.queryMaxLevel,levelCount:C.execution.queryLevelCount,baseGridSpacingM:C.execution.queryBaseGridSpacingM,mode:C.execution.queryGeometryMode}),displacementAuthority:`gpu-envelope-max-displacement-from-canonical-directory-position-state`,directoryBuildCount:0,privateLookupBuildCount:0,privateLawSpatialBuildCount:0,levelAssignmentBuildCount:0,fullParticleReadbackPerformed:!1},p={device:t,family:d,generation:C,ownsGeneration:!1,levelAssignment:null,completion:s,lifecycle:c,deviceLost:!1,retirementWaiters:new Set,callerOwnedDestinations:ge,arenaOwnedDestinations:_e,reactionWarmArenaLease:b,exactSourceRead:L,exactQuantityBindings:f?Object.freeze(Object.fromEntries([`frozenSourceQuantityBuffer`,`frozenSourceQuantityLayout`,`frozenSourceResidualCountBuffer`,`placedDestinationQuantityBuffer`,`placedDestinationQuantityLayout`,`placedDestinationMassBuffer`,`placedDestinationMassByteLength`,`placedDestinationMassSourceGeneration`,`placedDestinationQuantityFormat`,`placedDestinationQuantityByteLength`,`placedDestinationResidualCountBuffer`,`placedDestinationResidualEventBuffer`,`placedDestinationResidualCompanionBuffer`,`placedDestinationResidualPhysicalBuffer`,`placedDestinationResidualLayout`].map(e=>[e,d[e]]))):null,exactSourceReleasePromise:null,destinationOwnershipTransferred:!1,destinationReturnScheduled:!1,destinationReturnPromise:null,destinationCleanupStarted:!1,destinationCleanupCompleted:!1,destinationActiveReadCount:0,destinationReadWaiters:new Set,warmArenaReleasePromise:null,auxiliaryDestroyed:!1,retireDestinationsOnSourceCleanup:!1,destroyed:new Set,initializationFence:ve,stageStorageAllocation:h,destinationStorageAllocation:F,finalizedPlacementArtifact:null,positionEpochFloorReceipt:null},g=()=>{Jn(p),p.retireDestinationsOnSourceCleanup===!0&&!p.reactionWarmArenaLease&&Xn(p),p.lifecycle.releaseStatus=`released-after-final-consumer-queue-ordered`,p.lifecycle.releaseReason=null,p.completion.status=`placement-consumer-completed`},v=_(Yt,t,{producerOutput:d,cleanup:g});return p.sourceFamilyCleanup=g,p.sourceFamilyCleanupClaim=v,Object.defineProperty(d,"queueOrderedCleanupClaim",{value:v,enumerable:!1}),Object.freeze(d),b&&zn(b,d,t),dn.add(d),fn.set(d,p),Zn(p),R=!0,d}catch(e){let n=D(t,he);if(b)try{Un(b,{device:t,completionFence:n,abandon:!0})}catch{}throw e}}finally{L&&!R&&L.release().catch(()=>{})}}export{or as A,ht as B,nr as C,$t as D,_r as E,ge as F,Pt as I,Rt as L,qt as M,Gt as N,rr as O,_e as P,yt as R,dr as S,Rn as T,fe as V,mr as _,Jt as a,Hn as b,on as c,In as d,fr as f,er as g,ir as h,rn as i,ar as j,sr as k,ur as l,Qn as m,tn as n,en as o,pr as p,an as r,sn as s,nn as t,Fn as u,gr as v,tr as w,Un as x,Vn as y,It as z};
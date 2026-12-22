import{n as e}from"./chunk-QTnfLwEv.js";import{$r as t,Qr as n,c as r}from"./src-B8N66L30.js";import{t as i}from"./sphExactMassWgsl-quqzAZyn.js";import{An as a,E as o,F as s,I as c,P as l,R as u,S as d,U as f,kn as p,l as m,u as h,xt as g,y as _}from"./sphGpuBuffers-DRpuPoWI.js";import{a as v,f as y,i as b,m as x,p as S,r as C,u as w}from"./sphPhaseCarrierTransferGpu-CibtJQys.js";import{D as T,S as E,T as D,a as O,b as k,c as A,f as j,l as ee,n as M,o as N,p as P,u as F,v as te,y as I}from"./webgpuComputeLayout-BsXzVqBb.js";import{i as ne,o as re,s as ie,t as ae}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{_ as L,a as oe,m as se,n as R,r as ce,t as z}from"./sphExactThermalEnergyWgsl-BKZNwcHJ.js";import{a as B,o as le,r as ue,t as de}from"./sphExactMassInventoryGpu-DL1j8Wzp.js";import{j as fe}from"./schroederSpatialEpochGpu-CsNErHGq.js";import{r as pe}from"./sphGpuReadbackTelemetry-C5LssH1n.js";import{O as me}from"./schroederSpatialEpochTransaction-B6OxSLIM.js";import{C as he,a as ge,c as _e,f as ve,g as ye,m as be,n as xe,r as Se,s as Ce,u as we,v as Te}from"./sphAerosolParcelGpu-BAnu_yJf.js";import{f as Ee,l as De,o as Oe}from"./sphResidentProductHistoryGpu-zEPGkRta.js";import{r as ke}from"./sphReactionGpuSummary-zkCnII0s.js";import{n as Ae,r as je}from"./lawDagEpochScheduler-CVkBfd2w.js";import{r as Me}from"./sphPostSeparationThermalBinAuthority-BCIsxra6.js";import{t as Ne}from"./sphMlsMpmKernelBundleLoader-DLRQv8L1.js";const Pe=`
// Existing packed phase caloric segments provide U(T), including each
// material's energy zero. Never infer temperature from mass-weighted T.
fn phase_temperature(material: f32, u: f32, phase: f32) -> f32 {
  var result = -1.0;
  var kind = 0.0; var phase_mask = 0u; var row_count = 0u;
  for (var r = 0u; r < params.segment_count; r++) {
    let a = segments[r * 3u]; let b = segments[r * 3u + 1u]; let c = segments[r * 3u + 2u];
    if (a.x != material) { continue; }
    // These explicit caloric branches define physical U(T). Legacy ladders
    // can need a pressure-carrier transform; do not treat their reference
    // energy as a physical gas caloric closure. Such merges remain unmodified
    // until that closure is provided by the resident thermodynamics owner.
    if (a.y != 3.0 && a.y != 4.0 && a.y != 5.0) { return -1.0; }
    if (row_count == 0u) { kind = a.y; }
    if (kind != a.y || !integer(a.z) || a.z < 1.0 || a.z > 3.0 || a.z != a.w) { return -1.0; }
    let bit = 1u << u32(a.z);
    if ((phase_mask & bit) != 0u) { return -1.0; }
    phase_mask |= bit; row_count++;
    if (!finite4(b) || c.z != 1.0 || b.y <= b.x || b.w <= b.z || b.z <= 0.0) { return -1.0; }
    if (a.z != phase) { continue; }
    if (u >= b.x && u <= b.y) {
      let t = b.z + (u - b.x) * (b.w - b.z) / (b.y - b.x);
      if (!finite(t) || (result > 0.0 && abs(t - result) > 1e-4 * max(t, result))) { return -1.0; }
      result = t;
    }
  }
  if ((kind == 3.0 && (row_count != 2u || phase_mask != 12u))
      || (kind == 4.0 && (row_count != 3u || phase_mask != 14u))
      || (kind == 5.0 && (row_count != 1u || phase_mask != 8u))) { return -1.0; }
  return result;
}
fn gas_temperature(material: f32, u: f32) -> f32 {
  return phase_temperature(material, u, 3.0);
}
`,Fe=`
struct LedgerParams {
  particle_count: u32, lineage_capacity: u32, assignment_count: u32, mass_offset: u32,
  segment_count: u32, pad0: u32, pad1: u32, pad2: u32,
};
`,Ie=`const PREPARED_STRIDE: u32 = 10u;`,Le=`
${i(R)}
${L(R)}
${Fe}
${Ie}
@group(0) @binding(0) var<storage, read> assignments: array<f32>;
@group(0) @binding(1) var<storage, read> spare_lineages: array<u32>;
@group(0) @binding(2) var<storage, read_write> prepared: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> mass_in: array<u32>;
@group(0) @binding(4) var<storage, read_write> mass_out: array<u32>;
@group(0) @binding(5) var<storage, read> energy_in: array<u32>;
@group(0) @binding(6) var<storage, read_write> energy_out: array<u32>;
@group(0) @binding(7) var<storage, read> source_thermo: array<vec4<f32>>;
@group(0) @binding(8) var<storage, read> segments: array<vec4<f32>>;
@group(0) @binding(9) var<storage, read_write> projections: array<vec4<f32>>;
@group(0) @binding(10) var<uniform> params: LedgerParams;
@group(0) @binding(11) var<storage, read_write> evidence: array<atomic<u32>>;
fn reject_ledger() { atomicAdd(&evidence[5], 1u); }
fn finite(v: f32) -> bool { return (bitcast<u32>(v) & 0x7f800000u) != 0x7f800000u; }
fn finite4(v: vec4<f32>) -> bool { return finite(v.x) && finite(v.y) && finite(v.z) && finite(v.w); }
fn integer(v: f32) -> bool { return finite(v) && v >= 0.0 && v == floor(v); }
${Pe}
fn field(row: u32, column: u32) -> f32 { return assignments[row * 32u + column]; }
fn load_mass(row: u32) -> ExactMass {
  var v: ExactMass;
  for (var w = 0u; w < EM_WORDS; w++) { v.words[w] = mass_in[params.mass_offset + row * EM_WORDS + w]; }
  return v;
}
fn load_energy(row: u32, source: u32) -> ExactMass {
  var v: ExactMass;
  for (var w = 0u; w < EM_WORDS; w++) { v.words[w] = energy_in[(row + source * params.particle_count) * EM_WORDS + w]; }
  return v;
}
fn store_row(row: u32, m: ExactMass, u: ExactMass, s: ExactMass) {
  for (var w = 0u; w < EM_WORDS; w++) {
    mass_out[row * EM_WORDS + w] = m.words[w];
    energy_out[row * EM_WORDS + w] = u.words[w];
    energy_out[(row + params.particle_count) * EM_WORDS + w] = s.words[w];
  }
}
// divisor <= the fixed row capacity (24 bits): remainder * 2 cannot overflow.
fn quotient(value: ExactMass, divisor: u32) -> ExactMass {
  var q: ExactMass; var remainder = 0u;
  for (var w = i32(EM_WORDS) - 1; w >= 0; w--) {
    for (var b = 31i; b >= 0; b--) {
      remainder = (remainder << 1u) | ((value.words[u32(w)] >> u32(b)) & 1u);
      if (remainder >= divisor) { remainder -= divisor; q.words[u32(w)] |= 1u << u32(b); }
    }
  }
  return q;
}
fn signed_quotient(value: ExactMass, divisor: u32) -> ExactMassResult {
  let magnitude = el_magnitude(value);
  var q = quotient(magnitude.value, divisor);
  if (el_negative(value)) { q = el_negate(q); }
  return ExactMassResult(q, magnitude.error);
}
fn projection(m: ExactMass, u: ExactMass, material: f32, phase: f32) -> vec4<f32> {
  let mb = em_project_f32_bits(m); let ub = el_project_f32_bits(u);
  let mass = bitcast<f32>(mb.bits); let energy = bitcast<f32>(ub.bits);
  if ((mb.error | ub.error) != 0u || !finite(mass) || mass <= 0.0 || !finite(energy)) { return vec4<f32>(0.0); }
  let specific = energy / mass;
  let temperature = phase_temperature(material, specific, phase);
  if (!finite(specific) || !finite(temperature) || temperature <= 0.0) { return vec4<f32>(0.0); }
  return vec4<f32>(mass, specific, temperature, 1.0);
}
fn member(row: u32, group: f32) -> bool {
  return field(row, 3u) > 0.0 && field(row, 3u) < 32.0 && field(row, 6u) == 1.0
    && field(row, 20u) == group
    && ((field(row, 8u) == 6.0 && field(row, 9u) == field(row, 0u) && field(row, 10u) == 1.0 && field(row, 12u) == 0.0)
      || (field(row, 8u) == 7.0 && field(row, 11u) == field(row, 0u) && field(row, 12u) == 1.0));
}
fn prepared_member_row(row: u32, m: u32) -> f32 {
  let v = select(prepared[row * PREPARED_STRIDE + 8u], prepared[row * PREPARED_STRIDE + 9u], m >= 4u);
  let k = m & 3u;
  if (k == 0u) { return v.x; }
  if (k == 1u) { return v.y; }
  if (k == 2u) { return v.z; }
  return v.w;
}
@compute @workgroup_size(64)
fn prepare_ledger(@builtin(global_invocation_id) id: vec3<u32>) {
  let row = id.x;
  if (row >= params.assignment_count) { return; }
  let p = prepared[row * PREPARED_STRIDE];
  if (p.x != 1.0) { return; }
  // Disable the physical writer until the whole group passes. Other groups
  // never inspect this decision in this pass; merge members wait for the next.
  prepared[row * PREPARED_STRIDE].x = 0.0;
  let i = u32(p.y); let t0 = source_thermo[i * 3u]; let material = t0.x; let phase = t0.y;
  let source_lane = i / params.lineage_capacity;
  if (field(row, 8u) == 5.0) {
    let count = u32(p.w) + 1u; let rank = u32(p.z);
    for (var n = 1u; n < count; n++) {
      let lineage = spare_lineages[rank + n - 1u];
      for (var lane = 0u; lane < 4u; lane++) {
        let destination = lane * params.lineage_capacity + lineage;
        // A zero f32 view cannot authorize overwriting hidden integer mass,
        // energy or source history in any companion of a reserved lineage.
        if (!em_zero(load_mass(destination)) || !em_zero(load_energy(destination, 0u))
            || !em_zero(load_energy(destination, 1u))) { reject_ledger(); return; }
      }
    }
    let mass = load_mass(i); let energy = load_energy(i, 0u); let source = load_energy(i, 1u);
    let child_m = quotient(mass, count);
    let child_u = signed_quotient(energy, count); let child_s = signed_quotient(source, count);
    if ((child_u.error | child_s.error) != 0u || em_zero(child_m)) { reject_ledger(); return; }
    var rem_m = mass; var rem_u = energy; var rem_s = source;
    for (var n = 1u; n < count; n++) {
      let mm = em_subtract(rem_m, child_m); let uu = el_subtract(rem_u, child_u.value);
      let ss = el_subtract(rem_s, child_s.value);
      if ((mm.error | uu.error | ss.error) != 0u) { reject_ledger(); return; }
      rem_m = mm.value; rem_u = uu.value; rem_s = ss.value;
    }
    let parent_view = projection(rem_m, rem_u, material, phase);
    let child_view = projection(child_m, child_u.value, material, phase);
    if (parent_view.w != 1.0 || child_view.w != 1.0) { reject_ledger(); return; }
    projections[row * 2u] = parent_view; projections[row * 2u + 1u] = child_view;
    store_row(i, rem_m, rem_u, rem_s);
    for (var n = 1u; n < count; n++) {
      store_row(source_lane * params.lineage_capacity + spare_lineages[rank + n - 1u], child_m, child_u.value, child_s.value);
    }
  } else if (field(row, 8u) == 6.0) {
    let group = field(row, 20u);
    let p7 = prepared[row * PREPARED_STRIDE + 7u];
    let fast_group = p7.y < 0.5 && p.z >= 2.0 && p.z <= 8.0;
    let member_count = u32(p.z);
    var mass: ExactMass; var energy: ExactMass; var source: ExactMass;
    if (fast_group) {
      for (var m = 0u; m < member_count; m++) {
        let r_f = prepared_member_row(row, m);
        if (r_f < 0.0) { reject_ledger(); return; }
        let r = u32(r_f);
        let j = u32(field(r, 0u)); let mj = load_mass(j);
        if (em_zero(mj)) { reject_ledger(); return; }
        let mm = em_add(mass, mj); let uu = el_add(energy, load_energy(j, 0u));
        let ss = el_add(source, load_energy(j, 1u));
        if ((mm.error | uu.error | ss.error) != 0u) { reject_ledger(); return; }
        mass = mm.value; energy = uu.value; source = ss.value;
      }
    } else {
      for (var r = 0u; r < params.assignment_count; r++) {
        if (!member(r, group)) { continue; }
        let j = u32(field(r, 0u)); let mj = load_mass(j);
        if (em_zero(mj)) { reject_ledger(); return; }
        let mm = em_add(mass, mj); let uu = el_add(energy, load_energy(j, 0u));
        let ss = el_add(source, load_energy(j, 1u));
        if ((mm.error | uu.error | ss.error) != 0u) { reject_ledger(); return; }
        mass = mm.value; energy = uu.value; source = ss.value;
      }
    }
    let heat = el_from_f32_bits(bitcast<u32>(p7.x));
    let uu = el_add(energy, heat.value); let ss = el_add(source, heat.value);
    if ((heat.error | uu.error | ss.error) != 0u) { reject_ledger(); return; }
    let view = projection(mass, uu.value, material, phase);
    if (view.w != 1.0) { reject_ledger(); return; }
    projections[row * 2u] = view;
    if (fast_group) {
      for (var m = 0u; m < member_count; m++) {
        let r = u32(prepared_member_row(row, m));
        store_row(u32(field(r, 0u)), ExactMass(), ExactMass(), ExactMass());
      }
    } else {
      for (var r = 0u; r < params.assignment_count; r++) {
        if (member(r, group)) { store_row(u32(field(r, 0u)), ExactMass(), ExactMass(), ExactMass()); }
      }
    }
    store_row(i, mass, uu.value, ss.value);
  } else { reject_ledger(); return; }
  prepared[row * PREPARED_STRIDE].x = 1.0;
}
`,Re=`
${Fe}
${Ie}
@group(0) @binding(0) var<storage, read> assignments: array<f32>;
@group(0) @binding(1) var<storage, read> spare_lineages: array<u32>;
@group(0) @binding(2) var<storage, read> prepared: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> projections: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> state: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> mechanics: array<vec4<f32>>;
@group(0) @binding(7) var<uniform> params: LedgerParams;
fn project(row: u32, view: vec4<f32>) {
  let old_mass = state[row * 2u].w;
  // Preserve the physical writer's current/rest volume and reference-mass
  // ratios when the integer mass projection changes by rounding.
  let ratio = view.x / old_mass; let radius_ratio = pow(ratio, 1.0 / 3.0);
  state[row * 2u].w = view.x; state[row * 2u + 1u].w = view.y;
  thermo[row * 3u].z = view.z;
  let t = thermo[row * 3u + 2u];
  thermo[row * 3u + 2u] = vec4<f32>(t.x * radius_ratio, t.y * ratio, t.z, t.w * radius_ratio);
  mechanics[row * 8u + 4u].w *= ratio;
  mechanics[row * 8u + 7u].w *= ratio;
}
@compute @workgroup_size(64)
fn project_ledger(@builtin(global_invocation_id) id: vec3<u32>) {
  let row = id.x;
  if (row >= params.assignment_count) { return; }
  let p = prepared[row * PREPARED_STRIDE];
  if (p.x != 1.0) { return; }
  let leader = u32(p.y);
  let source_lane = leader / params.lineage_capacity;
  project(leader, projections[row * 2u]);
  if (assignments[row * 32u + 8u] == 5.0) {
    for (var n = 0u; n < u32(p.w); n++) {
      project(source_lane * params.lineage_capacity + spare_lineages[u32(p.z) + n], projections[row * 2u + 1u]);
    }
  }
}
`;function ze({device:e,particleCount:t,lineageCapacity:n,assignmentRowCount:r,massRead:i,energy:a,preparationBuffer:o,evidenceBuffer:s,segmentBuffer:c,segmentCount:l,outStateBuffer:u,outThermoBuffer:d,outMechanicsBuffer:f}={}){if(!a||a.rowCount!==t||i?.rowCount!==t||i.format!==a.format||a.format.wordCount!==ce||a.format.quantumExponent!==R.quantumExponent||a.energyBuffer?.size!==oe(t)*4||t!==n*4||i.byteOffset%4!=0)throw TypeError(`Phase-slot ledger requires aligned standard integer mass and energy records`);if(!s||s.size<32)throw TypeError(`Phase-slot ledger requires retained validation`);for(let t of[a.energyBuffer,o,s,c,u,d,f])if(re(t)!==e)throw TypeError(`Phase-slot ledger requires same-device storage`);let p=ue({device:e,sourceRead:i}),m=[],h=(t,n,r=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST)=>{let i=ne(e.createBuffer({label:t,size:n,usage:r}),e);return m.push(i),i},g=!1,_=!1,v=!1,y=null;try{let b=h(`ulg-phase-slot-integer-energy`,a.energyBuffer.size),x=h(`ulg-phase-slot-integer-projections`,r*32),S=h(`ulg-phase-slot-integer-params`,32,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST);e.queue.writeBuffer(S,0,new Uint32Array([t,n,r,i.byteOffset/4,l,0,0,0]));let C=ee(e,{cacheKey:`ulg-phase-slot-ledger-prepare.v4`,label:`ulg-phase-slot-ledger-prepare`,code:Le,entryPoint:`prepare_ledger`,bindings:[`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`read-only-storage`,`read-only-storage`,`storage`,`uniform`,`storage`].map((e,t)=>N(t,e))}),w=ee(e,{cacheKey:`ulg-phase-slot-ledger-project.v3`,label:`ulg-phase-slot-ledger-project`,code:Re,entryPoint:`project_ledger`,bindings:[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`uniform`].map((e,t)=>N(t,e))}),T=(t,n)=>A(e,{layout:t.bindGroupLayout,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),E=(e,t,n)=>{let i=e.beginComputePass({label:t.label});i.setPipeline(t.pipeline),i.setBindGroup(0,n),i.dispatchWorkgroups(Math.ceil(r/64)),i.end()};return Object.freeze({encodePrepare(e,{slotAssignmentBuffer:t,spareLineagesBuffer:n,sourceThermoBuffer:r}){if(g||_)throw Error(`Phase-slot ledger preparation is single-use`);_=!0,e.copyBufferToBuffer(i.buffer,i.byteOffset,p.buffer,0,p.buffer.size),e.copyBufferToBuffer(a.energyBuffer,0,b,0,b.size);let l=T(C,[t,n,o,i.buffer,p.buffer,a.energyBuffer,b,r,c,x,S,s]);y=T(w,[t,n,o,x,u,d,f,S]),E(e,C,l)},encodeProject(e){if(g||!_||v)throw Error(`Phase-slot ledger projection requires its prepared candidate`);v=!0,E(e,w,y)},commit(){if(g||!v)throw Error(`Phase-slot ledger commit requires its encoded candidate`);g=!0,S.destroy(),x.destroy();let n=p.commit(),r=de({family:n,device:e});B(n);let i=!1;return Object.freeze({carrierMassRead:r,exactEnergy:Object.freeze({energyBuffer:b,format:a.format,rowCount:t}),transferExactEnergy(){if(i)throw Error(`Phase-slot energy was already adopted`);i=!0},get energyAdopted(){return i}})},abandon(){if(g)return!1;g=!0,p.abandon();for(let e of m)e.destroy();return!0},releaseUnadopted(e){return le(e.carrierMassRead,{deferInBurst:!0}).then(()=>{e.energyAdopted||b.destroy()})}})}catch(e){p.abandon();for(let e of m)e.destroy();throw e}}Ae(`phase-slot-refinement`);const Be=`
struct Params {
  particle_count: u32, lineage_capacity: u32, first_spare: u32, spare_count: u32,
  assignment_count: u32, segment_count: u32, admitted: u32, group_table_mask: u32,
  box: vec4<f32>,
};
@group(0) @binding(0) var<storage, read> assignments: array<f32>;
@group(0) @binding(1) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> source_thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> source_mechanics: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> spare_lineages: array<u32>;
@group(0) @binding(5) var<storage, read> segments: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> prepared: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> out_state: array<vec4<f32>>;
@group(0) @binding(8) var<storage, read_write> out_thermo: array<vec4<f32>>;
@group(0) @binding(9) var<storage, read_write> out_mechanics: array<vec4<f32>>;
@group(0) @binding(10) var<storage, read_write> evidence: array<atomic<u32>>;
@group(0) @binding(11) var<uniform> params: Params;
// Compact O(A) atomic-claim table zero-initialized via clearBuffer:
//   [0 .. particle_count)                         : source_claims[i]
//   [particle_count .. particle_count+spare_count): spare_claims[lineage - first_spare]
//   [group_base + slot*12 + 0..11]                : open-addressed merge group table
//     +0 key_plus1 (0=empty, group+1=occupied), +1 leader_count, +2 leader_row_plus1,
//     +3 member_count, +4..+11 up to 8 member row indices.
@group(0) @binding(12) var<storage, read_write> claims: array<atomic<u32>>;

const PREPARED_STRIDE: u32 = 10u;
const GROUP_SLOT_WORDS: u32 = 12u;

${[t({layout:r,layoutName:`MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT`,bufferName:`source_mechanics`,prefix:`psm_src_mech`,fields:[`volumeRatioJ`,`restVolumeM3`,`solidFlag`,`status`,`eosModelId`,`constitutiveStatus`,`phaseVolumeReferenceMassKg`],includeWriters:!1}),n({mechanicsLayout:r,bufferName:`source_mechanics`})].join(`

`)}

fn finite(v: f32) -> bool { return (bitcast<u32>(v) & 0x7f800000u) != 0x7f800000u; }
fn finite4(v: vec4<f32>) -> bool { return finite(v.x) && finite(v.y) && finite(v.z) && finite(v.w); }
fn integer(v: f32) -> bool { return finite(v) && v >= 0.0 && v == floor(v); }
fn field(row: u32, column: u32) -> f32 { return assignments[row * 32u + column]; }
fn admitted_enabled() -> bool { return (params.admitted & 1u) == 1u; }
fn exact_ledger_enabled() -> bool { return (params.admitted & 2u) != 0u; }
fn assignment_active(row: u32) -> bool {
  return admitted_enabled() && field(row, 3u) > 0.0 && field(row, 3u) < 32.0
    && field(row, 6u) == 1.0;
}
fn source_index(row: u32) -> u32 { return u32(field(row, 0u)); }
fn determinant(i: u32) -> f32 {
  let a = source_mechanics[i * 8u]; let b = source_mechanics[i * 8u + 1u];
  let c = source_mechanics[i * 8u + 2u];
  return a.x * (b.x * c.x - b.y * b.w) - a.y * (a.w * c.x - b.y * b.z)
    + a.z * (a.w * b.w - b.x * b.z);
}
fn source_fluid_lane(i: u32) -> u32 { return i / params.lineage_capacity; }
fn group_table_base() -> u32 { return params.particle_count + params.spare_count; }
fn group_hash(group_u: u32) -> u32 { return (group_u * 2654435761u) & params.group_table_mask; }

fn group_table_insert(group_u: u32, row: u32, is_leader: bool) {
  let key = group_u + 1u;
  let mask = params.group_table_mask;
  let base = group_table_base();
  var h = group_hash(group_u);
  for (var probe = 0u; probe <= mask; probe++) {
    let slot_off = base + h * GROUP_SLOT_WORDS;
    let cur = atomicLoad(&claims[slot_off]);
    if (cur == key) {
      if (is_leader) {
        atomicAdd(&claims[slot_off + 1u], 1u);
        atomicStore(&claims[slot_off + 2u], row + 1u);
      }
      let idx = atomicAdd(&claims[slot_off + 3u], 1u);
      if (idx < 8u) { atomicStore(&claims[slot_off + 4u + idx], row); }
      return;
    }
    if (cur == 0u) {
      let res = atomicCompareExchangeWeak(&claims[slot_off], 0u, key);
      if (res.exchanged || res.old_value == key) {
        if (is_leader) {
          atomicAdd(&claims[slot_off + 1u], 1u);
          atomicStore(&claims[slot_off + 2u], row + 1u);
        }
        let idx = atomicAdd(&claims[slot_off + 3u], 1u);
        if (idx < 8u) { atomicStore(&claims[slot_off + 4u + idx], row); }
        return;
      }
    }
    h = (h + 1u) & mask;
  }
}

fn group_table_find(group_u: u32) -> u32 {
  let key = group_u + 1u;
  let mask = params.group_table_mask;
  let base = group_table_base();
  var h = group_hash(group_u);
  for (var probe = 0u; probe <= mask; probe++) {
    let slot_off = base + h * GROUP_SLOT_WORDS;
    let cur = atomicLoad(&claims[slot_off]);
    if (cur == key) { return slot_off; }
    if (cur == 0u) { return 0xffffffffu; }
    h = (h + 1u) & mask;
  }
  return 0xffffffffu;
}

fn merge_member(row: u32, group: f32) -> bool {
  if (!assignment_active(row) || field(row, 20u) != group) { return false; }
  let action = field(row, 8u);
  return (action == 6.0 && field(row, 9u) == field(row, 0u) && field(row, 10u) == 1.0
      && field(row, 12u) == 0.0)
    || (action == 7.0 && field(row, 11u) == field(row, 0u) && field(row, 12u) == 1.0);
}

// O(A) atomic-claim prepass: registers every active source row, split spare
// lineage claim, and merge group membership without quadratic/cubic scans.
@compute @workgroup_size(64)
fn claim(@builtin(global_invocation_id) id: vec3<u32>) {
  let row = id.x;
  if (row >= params.assignment_count || !assignment_active(row)) { return; }
  let action = field(row, 8u);
  if (action < 5.0 || action > 7.0) { return; }
  let src_val = field(row, 0u);
  if (integer(src_val) && src_val < f32(params.particle_count)) {
    atomicAdd(&claims[u32(src_val)], 1u);
  }
  if (action == 5.0) {
    let rank_val = field(row, 9u);
    let count_val = field(row, 10u);
    if (rank_val >= 0.0 && integer(rank_val) && integer(count_val) && count_val >= 1.0
        && rank_val + count_val <= f32(params.spare_count)) {
      let rank = u32(rank_val);
      let count = u32(count_val);
      for (var n = 0u; n < count; n++) {
        let lineage = spare_lineages[rank + n];
        if (lineage >= params.first_spare && lineage < params.first_spare + params.spare_count) {
          atomicAdd(&claims[params.particle_count + (lineage - params.first_spare)], 1u);
        }
      }
    }
    return;
  }
  let group = field(row, 20u);
  if (integer(group) && merge_member(row, group)) {
    group_table_insert(u32(group), row, action == 6.0);
  }
}

fn fluid_source(row: u32) -> bool {
  let value = field(row, 0u);
  if (!integer(value) || value >= f32(params.particle_count)) { return false; }
  let i = u32(value);
  // Run after the canonical phase transfer: liquid occupies lane 1 (phase 2)
  // and gas occupies lane 2 (phase 3). Both fluid lanes have solid_flag == 0.
  let lane = source_fluid_lane(i);
  if (lane != 1u && lane != 2u) { return false; }
  let expected_phase = select(3.0, 2.0, lane == 1u);
  let expected_fractions = select(vec4<f32>(0.0, 0.0, 1.0, 0.0), vec4<f32>(0.0, 1.0, 0.0, 0.0), lane == 1u);
  let s0 = source_state[i * 2u]; let s1 = source_state[i * 2u + 1u];
  let t0 = source_thermo[i * 3u]; let t1 = source_thermo[i * 3u + 1u];
  let t2 = source_thermo[i * 3u + 2u];
  let rep_vol = represented_volume_from_mechanics(i);
  if (!finite4(s0) || !finite4(s1) || !finite4(t0) || !finite4(t2)
      || s0.w <= 0.0 || t0.y != expected_phase || t0.z <= 0.0 || t0.w <= 0.0
      || any(t1 != expected_fractions) || t2.z != 1.0
      || t2.x < 0.0 || t2.y < 0.0 || t2.w < 0.0
      || rep_vol.valid != 1u || !finite(rep_vol.j) || !finite(rep_vol.v0_m3)
      || !finite(rep_vol.current_m3) || !finite(determinant(i))
      || abs(determinant(i) - rep_vol.j) > 2e-4 * max(1.0, rep_vol.j)
      || psm_src_mech_solid_flag(i) != 0.0
      || psm_src_mech_status(i) != 1.0
      || psm_src_mech_constitutive_status(i) != 1.0) { return false; }
  for (var r = 0u; r < 8u; r++) {
    if (!finite4(source_mechanics[i * 8u + r])) { return false; }
  }
  // O(1) competing-writer rejection via atomic source_claims prepass.
  if (atomicLoad(&claims[i]) != 1u) { return false; }
  return true;
}
fn empty_lineage(lineage: u32) -> bool {
  if (lineage < params.first_spare || lineage >= params.first_spare + params.spare_count) { return false; }
  for (var lane = 0u; lane < 4u; lane++) {
    let mass = source_state[(lane * params.lineage_capacity + lineage) * 2u].w;
    if (!finite(mass) || mass != 0.0) { return false; }
  }
  return true;
}
${Pe}
fn reject() { atomicAdd(&evidence[0], 1u); }

// Preparation is read-only with respect to all particle families. A later
// pass consumes these decisions so no merge member races its leader's check.
@compute @workgroup_size(64)
fn prepare(@builtin(global_invocation_id) id: vec3<u32>) {
  let row = id.x;
  if (row >= params.assignment_count) { return; }
  for (var k = 0u; k < PREPARED_STRIDE; k++) { prepared[row * PREPARED_STRIDE + k] = vec4<f32>(0.0); }
  if (!assignment_active(row)) { return; }
  let action = field(row, 8u);
  if (action != 5.0 && action != 6.0) { return; }
  if (!fluid_source(row)) { reject(); return; }
  let i = source_index(row);
  let leader_lane = source_fluid_lane(i);
  let t0 = source_thermo[i * 3u];
  if (action == 5.0) {
    let rank_value = field(row, 9u); let count_value = field(row, 10u);
    // Denied capacity is an ordinary no-op; no source is retired.
    if (rank_value < 0.0) { return; }
    if (!integer(rank_value) || !integer(count_value) || count_value < 1.0
        || rank_value + count_value > f32(params.spare_count) || field(row, 12u) != 0.0) { reject(); return; }
    let rank = u32(rank_value); let count = u32(count_value);
    let divisor = count_value + 1.0;
    if (!(source_state[i * 2u].w / divisor > 0.0)
        || !(source_mechanics[i * 8u + 4u].w / divisor > 0.0)) { reject(); return; }
    // O(count) unique-claim + empty-lineage verification via atomic spare_claims.
    for (var n = 0u; n < count; n++) {
      let lineage = spare_lineages[rank + n];
      if (!empty_lineage(lineage)) { reject(); return; }
      if (atomicLoad(&claims[params.particle_count + (lineage - params.first_spare)]) != 1u) { reject(); return; }
    }
    let s0 = source_state[i * 2u];
    if (any(s0.xyz < vec3<f32>(0.0)) || any(s0.xyz > params.box.xyz)) { reject(); return; }
    // Precompute local caloric slope dT/du for exact APIC shear KE->U conservation.
    let u_p = source_state[i * 2u + 1u].w;
    let t_at_u = phase_temperature(t0.x, u_p, t0.y);
    let t_at_u1 = phase_temperature(t0.x, u_p + 1.0, t0.y);
    let dt_du = select(0.0, t_at_u1 - t_at_u, t_at_u > 0.0 && t_at_u1 > t_at_u);
    prepared[row * PREPARED_STRIDE] = vec4<f32>(1.0, f32(i), f32(rank), f32(count));
    prepared[row * PREPARED_STRIDE + 1u] = vec4<f32>(dt_du, 0.0, 0.0, 0.0);
    return;
  }
  let group = field(row, 20u);
  if (!integer(group) || !merge_member(row, group)) { reject(); return; }
  let group_u = u32(group);
  let slot_off = group_table_find(group_u);
  if (slot_off == 0xffffffffu) { reject(); return; }
  let leaders = atomicLoad(&claims[slot_off + 1u]);
  let claimed_members = atomicLoad(&claims[slot_off + 3u]);
  if (claimed_members < 2u || leaders != 1u) { reject(); return; }
  var mass = 0.0; var moment = vec3<f32>(0.0); var momentum = vec3<f32>(0.0);
  var internal = 0.0; var rest = 0.0; var volume = 0.0; var entities = 0.0;
  var reference_mass = 0.0;
  var members = 0u; var min_source = i;
  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);
  var sorted_rows: array<u32, 8>;
  let fast_group = claimed_members <= 8u;
  if (fast_group) {
    for (var m = 0u; m < claimed_members; m++) {
      sorted_rows[m] = atomicLoad(&claims[slot_off + 4u + m]);
    }
    // Sort ascending for bit-exact deterministic accumulation order.
    for (var a = 1u; a < claimed_members; a++) {
      let key_r = sorted_rows[a];
      var b = a;
      while (b > 0u && sorted_rows[b - 1u] > key_r) {
        sorted_rows[b] = sorted_rows[b - 1u];
        b--;
      }
      sorted_rows[b] = key_r;
    }
    for (var m = 0u; m < claimed_members; m++) {
      let other = sorted_rows[m];
      if (!fluid_source(other)) { reject(); return; }
      let j = source_index(other); let st = source_state[j * 2u]; let vu = source_state[j * 2u + 1u];
      let tt = source_thermo[j * 3u]; let mm = source_mechanics[j * 8u + 4u];
      if (source_fluid_lane(j) != leader_lane || tt.x != t0.x || tt.y != t0.y || tt.w != t0.w
          || source_mechanics[j * 8u + 6u].z != source_mechanics[i * 8u + 6u].z) { reject(); return; }
      mass += st.w; moment += st.w * st.xyz; momentum += st.w * vu.xyz; internal += st.w * vu.w;
      rest += mm.w; volume += mm.z * mm.w; entities += source_thermo[j * 3u + 2u].y;
      reference_mass += source_mechanics[j * 8u + 7u].w;
      c0 += st.w * source_mechanics[j * 8u + 2u].yzw;
      c1 += st.w * source_mechanics[j * 8u + 3u].xyz;
      c2 += st.w * vec3<f32>(source_mechanics[j * 8u + 3u].w, mm.xy);
      min_source = min(min_source, j); members++;
    }
  } else {
    for (var other = 0u; other < params.assignment_count; other++) {
      if (!merge_member(other, group)) { continue; }
      if (!fluid_source(other)) { reject(); return; }
      let j = source_index(other); let st = source_state[j * 2u]; let vu = source_state[j * 2u + 1u];
      let tt = source_thermo[j * 3u]; let mm = source_mechanics[j * 8u + 4u];
      if (source_fluid_lane(j) != leader_lane || tt.x != t0.x || tt.y != t0.y || tt.w != t0.w
          || source_mechanics[j * 8u + 6u].z != source_mechanics[i * 8u + 6u].z) { reject(); return; }
      mass += st.w; moment += st.w * st.xyz; momentum += st.w * vu.xyz; internal += st.w * vu.w;
      rest += mm.w; volume += mm.z * mm.w; entities += source_thermo[j * 3u + 2u].y;
      reference_mass += source_mechanics[j * 8u + 7u].w;
      c0 += st.w * source_mechanics[j * 8u + 2u].yzw;
      c1 += st.w * source_mechanics[j * 8u + 3u].xyz;
      c2 += st.w * vec3<f32>(source_mechanics[j * 8u + 3u].w, mm.xy);
      min_source = min(min_source, j); members++;
    }
  }
  if (members < 2u || min_source != i || !finite(mass) || mass <= 0.0) { reject(); return; }
  let velocity = momentum / mass;
  // Sum relative kinetic energy directly; subtracting two large bulk kinetic
  // energies would lose this heat under a Galilean velocity shift.
  var heat = 0.0;
  if (fast_group) {
    for (var m = 0u; m < claimed_members; m++) {
      let j = source_index(sorted_rows[m]);
      let dv = source_state[j * 2u + 1u].xyz - velocity;
      heat += 0.5 * source_state[j * 2u].w * dot(dv, dv);
    }
  } else {
    for (var other = 0u; other < params.assignment_count; other++) {
      if (!merge_member(other, group)) { continue; }
      let j = source_index(other); let dv = source_state[j * 2u + 1u].xyz - velocity;
      heat += 0.5 * source_state[j * 2u].w * dot(dv, dv);
    }
  }
  let u = (internal + heat) / mass; let temperature = phase_temperature(t0.x, u, t0.y);
  let position = moment / mass; let j = volume / rest;
  if (!finite4(vec4<f32>(position, mass)) || !finite4(vec4<f32>(velocity, u))
      || !finite4(vec4<f32>(rest, volume, entities, temperature)) || temperature <= 0.0 || !finite(j) || j <= 0.0
      || !finite(reference_mass) || !finite4(vec4<f32>(c0 / mass, 0.0))
      || !finite4(vec4<f32>(c1 / mass, 0.0)) || !finite4(vec4<f32>(c2 / mass, 0.0))
      || any(position < vec3<f32>(0.0)) || any(position > params.box.xyz)) { reject(); return; }
  prepared[row * PREPARED_STRIDE] = vec4<f32>(1.0, f32(i), f32(members), temperature);
  prepared[row * PREPARED_STRIDE + 1u] = vec4<f32>(position, mass);
  prepared[row * PREPARED_STRIDE + 2u] = vec4<f32>(velocity, u);
  prepared[row * PREPARED_STRIDE + 3u] = vec4<f32>(rest, j, entities, reference_mass);
  prepared[row * PREPARED_STRIDE + 4u] = vec4<f32>(c0 / mass, 0.0);
  prepared[row * PREPARED_STRIDE + 5u] = vec4<f32>(c1 / mass, 0.0);
  prepared[row * PREPARED_STRIDE + 6u] = vec4<f32>(c2 / mass, 0.0);
  prepared[row * PREPARED_STRIDE + 7u] = vec4<f32>(heat, select(1.0, 0.0, fast_group), 0.0, 0.0);
  if (fast_group) {
    prepared[row * PREPARED_STRIDE + 8u] = vec4<f32>(
      select(-1.0, f32(sorted_rows[0]), claimed_members > 0u),
      select(-1.0, f32(sorted_rows[1]), claimed_members > 1u),
      select(-1.0, f32(sorted_rows[2]), claimed_members > 2u),
      select(-1.0, f32(sorted_rows[3]), claimed_members > 3u)
    );
    prepared[row * PREPARED_STRIDE + 9u] = vec4<f32>(
      select(-1.0, f32(sorted_rows[4]), claimed_members > 4u),
      select(-1.0, f32(sorted_rows[5]), claimed_members > 5u),
      select(-1.0, f32(sorted_rows[6]), claimed_members > 6u),
      select(-1.0, f32(sorted_rows[7]), claimed_members > 7u)
    );
  }
}

fn copy_mechanics(source: u32, destination: u32) {
  for (var r = 0u; r < 8u; r++) { out_mechanics[destination * 8u + r] = source_mechanics[source * 8u + r]; }
}
fn clear_slot(destination: u32, phase: u32, material: f32) {
  out_state[destination * 2u].w = 0.0;
  out_thermo[destination * 3u].x = material;
  out_thermo[destination * 3u].y = f32(phase);
  out_thermo[destination * 3u + 1u] = vec4<f32>(0.0);
  let old = out_thermo[destination * 3u + 2u];
  out_thermo[destination * 3u + 2u] = vec4<f32>(old.x, 0.0, 254.0, 0.0);
  out_mechanics[destination * 8u + 4u].w = 0.0;
  out_mechanics[destination * 8u + 5u].y = 254.0;
  out_mechanics[destination * 8u + 6u].w = 254.0;
  out_mechanics[destination * 8u + 7u].w = 0.0;
}
fn corner(n: u32, width: u32) -> vec3<f32> {
  // Octets use a cube; larger requests retain unique lattice positions.
  // The centroid is removed before placement, including partial cubes.
  return vec3<f32>(f32(n % width), f32((n / width) % width), f32(n / (width * width)));
}
@compute @workgroup_size(64)
fn materialize(@builtin(global_invocation_id) id: vec3<u32>) {
  let row = id.x;
  if (row >= params.assignment_count || !assignment_active(row)) { return; }
  let action = field(row, 8u);
  if (action == 7.0) {
    let group = field(row, 20u);
    if (!integer(group) || !merge_member(row, group)) { return; }
    // O(1) merge-leader lookup via atomic claim group table.
    let slot_off = group_table_find(u32(group));
    if (slot_off == 0xffffffffu) { return; }
    let leader_plus1 = atomicLoad(&claims[slot_off + 2u]);
    if (leader_plus1 == 0u) { return; }
    let leader = leader_plus1 - 1u;
    if (field(leader, 8u) == 6.0 && field(leader, 20u) == group
        && prepared[leader * PREPARED_STRIDE].x == 1.0) {
      let i = source_index(row);
      clear_slot(i, u32(round(source_thermo[i * 3u].y)), source_thermo[i * 3u].x);
      atomicAdd(&evidence[3], 1u);
    }
    return;
  }
  let p = prepared[row * PREPARED_STRIDE];
  if (p.x != 1.0) { return; }
  let i = u32(p.y); let s0 = source_state[i * 2u]; let s1 = source_state[i * 2u + 1u];
  let t0 = source_thermo[i * 3u];
  if (action == 5.0) {
    let count = u32(p.w) + 1u; let divisor = f32(count);
    let rank = u32(p.z); let old4 = source_mechanics[i * 8u + 4u];
    let scale = pow(1.0 / divisor, 1.0 / 3.0);
    var width = max(1u, u32(ceil(pow(divisor, 1.0 / 3.0))));
    // Correct cube-root rounding at exact integer cubes.
    while (width > 1u && (width - 1u) * (width - 1u) * (width - 1u) >= count) { width--; }
    while (width * width * width < count) { width++; }
    var center = vec3<f32>(0.0); var extent = vec3<f32>(0.0);
    for (var n = 0u; n < count; n++) { center += corner(n, width); }
    center /= divisor;
    for (var n = 0u; n < count; n++) { extent = max(extent, abs(corner(n, width) - center)); }
    var spacing = vec3<f32>(0.5 * pow(old4.z * old4.w / divisor, 1.0 / 3.0));
    spacing = min(spacing, min(s0.xyz, params.box.xyz - s0.xyz) / max(extent, vec3<f32>(1e-20)));
    let source_lane = source_fluid_lane(i);
    // Preserve APIC velocity shear v_child = v_p + C_p * dx_child on 1->8 split
    // (sum(dx_child) == 0 -> exact linear momentum conservation; relative KE is
    // accounted conservatively against internal energy in f32 mode).
    let c0 = source_mechanics[i * 8u + 2u].yzw;
    let c1 = source_mechanics[i * 8u + 3u].xyz;
    let c2 = vec3<f32>(source_mechanics[i * 8u + 3u].w, old4.xy);
    let dt_du = prepared[row * PREPARED_STRIDE + 1u].x;
    let allow_shear_ke = !exact_ledger_enabled() && dt_du > 0.0;
    for (var n = 0u; n < count; n++) {
      var destination = i;
      if (n > 0u) {
        let lineage = spare_lineages[rank + n - 1u];
        destination = source_lane * params.lineage_capacity + lineage;
        for (var lane = 0u; lane < 4u; lane++) {
          clear_slot(lane * params.lineage_capacity + lineage, lane + 1u, t0.x);
        }
      }
      copy_mechanics(i, destination);
      let dx = spacing * (corner(n, width) - center);
      var dv = vec3<f32>(0.0);
      var du_ke = 0.0;
      if (allow_shear_ke) {
        let raw_dv = vec3<f32>(dot(c0, dx), dot(c1, dx), dot(c2, dx));
        let ke_raw = 0.5 * dot(raw_dv, raw_dv);
        let max_ke = min(0.05 * max(abs(s1.w), 1.0), 0.1 * t0.z / max(dt_du, 1e-12));
        if (ke_raw > 0.0 && max_ke > 0.0) {
          let s_clamp = select(1.0, sqrt(max_ke / ke_raw), ke_raw > max_ke);
          dv = raw_dv * s_clamp;
          du_ke = 0.5 * dot(dv, dv);
        }
      }
      out_state[destination * 2u] = vec4<f32>(s0.xyz + dx, s0.w / divisor);
      out_state[destination * 2u + 1u] = vec4<f32>(s1.xyz + dv, s1.w - du_ke);
      var child_t0 = t0;
      if (du_ke > 0.0) { child_t0.z = max(1.0, t0.z - du_ke * dt_du); }
      out_thermo[destination * 3u] = child_t0;
      out_thermo[destination * 3u + 1u] = source_thermo[i * 3u + 1u];
      let old2 = source_thermo[i * 3u + 2u];
      out_thermo[destination * 3u + 2u] = vec4<f32>(old2.x * scale, old2.y / divisor, 1.0, old2.w * scale);
      out_mechanics[destination * 8u + 4u].w = old4.w / divisor;
      out_mechanics[destination * 8u + 7u].w = source_mechanics[i * 8u + 7u].w / divisor;
    }
    atomicAdd(&evidence[1], 1u); atomicAdd(&evidence[4], count - 1u); return;
  }
  if (action != 6.0) { return; }
  let merged = prepared[row * PREPARED_STRIDE + 1u]; let state1 = prepared[row * PREPARED_STRIDE + 2u];
  let volumes = prepared[row * PREPARED_STRIDE + 3u];
  out_state[i * 2u] = merged; out_state[i * 2u + 1u] = state1;
  out_thermo[i * 3u].z = p.w;
  let volume_scale = pow(volumes.x / source_mechanics[i * 8u + 4u].w, 1.0 / 3.0);
  let old2 = source_thermo[i * 3u + 2u];
  out_thermo[i * 3u + 2u] = vec4<f32>(old2.x * volume_scale, volumes.z, 1.0, old2.w * volume_scale);
  // Gas has no shear memory. Rescale the source F to the conserved current
  // volume and retain the mass-weighted affine field for the next P2G.
  let fscale = pow(volumes.y / source_mechanics[i * 8u + 4u].z, 1.0 / 3.0);
  out_mechanics[i * 8u] = source_mechanics[i * 8u] * fscale;
  out_mechanics[i * 8u + 1u] = source_mechanics[i * 8u + 1u] * fscale;
  out_mechanics[i * 8u + 2u] = vec4<f32>(source_mechanics[i * 8u + 2u].x * fscale, prepared[row * PREPARED_STRIDE + 4u].xyz);
  let c1 = prepared[row * PREPARED_STRIDE + 5u].xyz; let c2 = prepared[row * PREPARED_STRIDE + 6u].xyz;
  out_mechanics[i * 8u + 3u] = vec4<f32>(c1, c2.x);
  out_mechanics[i * 8u + 4u] = vec4<f32>(c2.yz, volumes.y, volumes.x);
  out_mechanics[i * 8u + 7u].w = volumes.w;
  atomicAdd(&evidence[2], 1u);
}
`;function Ve(e,t,n=0){if(!Number.isSafeInteger(e)||e<n||e>16777215)throw RangeError(`${t} must be an exactly representable nonnegative f32 integer`);return e}function V(e,{lineageCapacity:t,firstSpareLineage:n,spareCount:r,assignmentRowCount:i,thermalMaterialTable:a,boxDimsM:o,admissionApproved:s=!1,exactLedger:c=null}={}){let l=Ve(t,`lineageCapacity`,1),u=Ve(l*4,`particleCount`,4),d=Ve(n,`firstSpareLineage`),f=Ve(r,`spareCount`,1),p=Ve(i,`assignmentRowCount`,1);if(d+f>l)throw RangeError(`Split reserve exceeds the phase-lane stride`);if(!Array.isArray(o)||o.length!==3||o.some(e=>!Number.isFinite(e)||!(Math.fround(e)>0)||!Number.isFinite(Math.fround(e))))throw RangeError(`Phase-slot materialization requires finite positive box dimensions`);let m=a?.segments;if(!(m instanceof Float32Array)||m.length===0||m.length%12!=0)throw TypeError(`Phase-slot materialization requires packed thermal segments`);if(e.limits.maxStorageBuffersPerShaderStage<11)throw RangeError(`Phase-slot materialization requires the resident device storage limits`);let h=Math.max(8,1<<Math.ceil(Math.log2(Math.max(8,p*2)))),g=(u+f+h*12)*4,_=p*160;if([u*32,u*48,u*128,_,g,m.byteLength].some(t=>t>e.limits.maxBufferSize||t>e.limits.maxStorageBufferBindingSize)||Math.ceil(p/64)>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Phase-slot materialization exceeds resident device buffer or dispatch limits`);let v=[],y=je({scopeId:`schroeder-phase-slot-materializer`}),b=new Map,x=(t,n,r=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,i=!1)=>{let a=ne(e.createBuffer({label:`ulg-phase-slot-${t}`,size:n,usage:r}),e);return v.push(a),i&&b.set(a,y.issue(a,{label:`phase-slot-transient:${t}`,producer:`phase-slot-refinement`})),a},S=null,C=!1,w=!1,T=new Set,E=e=>{if(!T.has(e)){let t=b.get(e);t&&(y.release(t,{by:`phase-slot-materializer`,allowAlreadyReleased:!0}),b.delete(e)),e.destroy(),T.add(e)}},D=()=>{if(C)return;S?.abandon();let e=null;for(let t of v)try{E(t)}catch(t){e??=t}if(e)throw e;y.assertDrained({requireAllReleased:!0}),C=!0};try{let t=x(`state`,u*32),n=x(`thermo`,u*48),r=x(`mechanics`,u*128),i=x(`preparation`,_,void 0,!0),a=x(`claims`,g,void 0,!0),y=x(`evidence`,32),b=x(`segments`,m.byteLength,void 0,!0);e.queue.writeBuffer(b,0,m);let O=x(`params`,48,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,!0),k=new ArrayBuffer(48),j=s===!0|(c?2:0);new Uint32Array(k).set([u,l,d,f,p,m.length/12,j,h-1]),new Float32Array(k).set([...o,0],8),e.queue.writeBuffer(O,0,k);let M=[N(0,`read-only-storage`),N(4,`read-only-storage`),N(11,`uniform`),N(12,`storage`)],P=[N(0,`read-only-storage`),N(1,`read-only-storage`),N(2,`read-only-storage`),N(3,`read-only-storage`),N(4,`read-only-storage`),N(5,`read-only-storage`),N(6,`storage`),N(10,`storage`),N(11,`uniform`),N(12,`storage`)],F=[N(0,`read-only-storage`),N(1,`read-only-storage`),N(2,`read-only-storage`),N(3,`read-only-storage`),N(4,`read-only-storage`),N(6,`storage`),N(7,`storage`),N(8,`storage`),N(9,`storage`),N(10,`storage`),N(11,`uniform`),N(12,`storage`)],te=ee(e,{cacheKey:`ulg-phase-slot-materialization-v3-claim`,code:Be,entryPoint:`claim`,bindings:M,label:`ulg-phase-slot-claim`}),I=ee(e,{cacheKey:`ulg-phase-slot-materialization-v3-prepare`,code:Be,entryPoint:`prepare`,bindings:P,label:`ulg-phase-slot-prepare`}),ne=ee(e,{cacheKey:`ulg-phase-slot-materialization-v3-materialize`,code:Be,entryPoint:`materialize`,bindings:F,label:`ulg-phase-slot-materialize`});return c&&(S=ze({device:e,particleCount:u,lineageCapacity:l,assignmentRowCount:p,spareCount:f,massRead:c.massRead,energy:c.energy,preparationBuffer:i,evidenceBuffer:y,segmentBuffer:b,segmentCount:m.length/12,outStateBuffer:t,outThermoBuffer:n,outMechanicsBuffer:r})),Object.freeze({ledgerStage:S,stateBuffer:t,thermoBuffer:n,mechanicsBuffer:r,evidenceBuffer:y,particleCount:u,admittedParticleCountDelta:0,identityPreserved:!0,requiresConstitutiveRefresh:!0,destroy:D,cleanupSubmittedWork(){for(let e of v)[t,n,r,y].includes(e)||E(e)},destroyOutputParticleBufferComponents(e={}){let i=null;for(let[a,o]of Object.entries({state:t,thermo:n,mechanics:r}))if(e[a]===!0)try{E(o)}catch(e){i??=e}if([t,n,r].every(e=>T.has(e)))try{E(y)}catch(e){i??=e}if(i)throw i;return!0},encode(o,{sourceStateBuffer:s,sourceThermoBuffer:c,sourceMechanicsBuffer:l,slotAssignmentBuffer:d,spareLineagesBuffer:m}){if(C||w||T.size)throw Error(`Phase-slot candidate is single-use and must remain live through its consumer fence`);let h=[s,c,l,d,m],g=[u*32,u*48,u*128,p*128,f*4];for(let e=0;e<h.length;e++)if(!h[e]||h[e].size<g[e])throw RangeError(`Phase-slot input buffer is missing or undersized`);w=!0,typeof o.clearBuffer==`function`&&o.clearBuffer(a,0,a.size),o.copyBufferToBuffer(s,0,t,0,t.size),o.copyBufferToBuffer(c,0,n,0,n.size),o.copyBufferToBuffer(l,0,r,0,r.size);let _=Math.ceil(p/64),v=A(e,{layout:te.bindGroupLayout,entries:[{binding:0,resource:{buffer:d}},{binding:4,resource:{buffer:m}},{binding:11,resource:{buffer:O}},{binding:12,resource:{buffer:a}}]}),x=A(e,{layout:I.bindGroupLayout,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:s}},{binding:2,resource:{buffer:c}},{binding:3,resource:{buffer:l}},{binding:4,resource:{buffer:m}},{binding:5,resource:{buffer:b}},{binding:6,resource:{buffer:i}},{binding:10,resource:{buffer:y}},{binding:11,resource:{buffer:O}},{binding:12,resource:{buffer:a}}]}),E=A(e,{layout:ne.bindGroupLayout,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:s}},{binding:2,resource:{buffer:c}},{binding:3,resource:{buffer:l}},{binding:4,resource:{buffer:m}},{binding:6,resource:{buffer:i}},{binding:7,resource:{buffer:t}},{binding:8,resource:{buffer:n}},{binding:9,resource:{buffer:r}},{binding:10,resource:{buffer:y}},{binding:11,resource:{buffer:O}},{binding:12,resource:{buffer:a}}]}),D=o.beginComputePass({label:te.label});D.setPipeline(te.pipeline),D.setBindGroup(0,v),D.dispatchWorkgroups(_),D.end();let k=o.beginComputePass({label:I.label});k.setPipeline(I.pipeline),k.setBindGroup(0,x),k.dispatchWorkgroups(_),k.end(),S?.encodePrepare(o,{slotAssignmentBuffer:d,spareLineagesBuffer:m,sourceThermoBuffer:c});let j=o.beginComputePass({label:ne.label});j.setPipeline(ne.pipeline),j.setBindGroup(0,E),j.dispatchWorkgroups(_),j.end(),S?.encodeProject(o)}})}catch(e){throw D(),e}}const H=new WeakMap,U=new WeakSet,He=new WeakSet,Ue=F({producerFamily:`phase-slot-refinement-scratch`});function We(e){if(e==null)return{};if(!He.has(e))throw TypeError(`Unknown phase-slot refinement producer`);return e}function Ge(e,t){let n=H.get(t);if(!n||n.result!==e)throw Error(`Unknown phase-slot refinement source capture`);return n.validate(),n}async function Ke(e){let{device:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i,mlsMpmParticleUpload:o,sourceStateBuffer:s,sourceThermoBuffer:c,sourceMechanicsBuffer:l,thermalMaterialTable:u,boxDimsM:f,phaseSlotRefinement:h,postMechanicsSourceCapture:g,readbackMode:_}=e,v=e.exactLedger??null,y=null;if(v){if(y=C(v.phaseResult,v.phaseCapture),!y.exactLedgerPhase||y.inputs.device!==t||y.inputs.sphParticleState!==n||y.inputs.mlsMpmParticleState!==r||y.output.stateBuffer!==s||y.output.thermoBuffer!==c||y.output.mechanicsBuffer!==l)throw TypeError(`Phase-slot ledger requires its genuine current integer phase output`)}else m(e,`Phase-slot refinement`);if(!g||H.has(g)||!h||U.has(h))throw TypeError(`Phase-slot refinement requires a fresh captured request`);if(_!==`no-full-readback`||h.sourceSphParticleUpload!==i||h.sourceMlsMpmParticleUpload!==o)throw TypeError(`Phase-slot refinement requires its original resident source family`);let b=n.particleCount,x=[n,r,i,o].map(e=>{if(e?.particleCount!==b)throw RangeError(`Phase-slot source counts disagree`);return e.phaseCarrierPlan}),S=x.map(e=>p(e,b));if(!S[0]||x.some(e=>e?.phaseLaneCount!==4)||S.some(e=>!a(e,S[0])))throw RangeError(`Phase-slot refinement requires matching four-lane split reserves`);for(let e of[s,c,l,i.identityBuffer])if(!e||re(e)!==t)throw TypeError(`Phase-slot refinement requires same-device captured source buffers`);let T=h.particleStorageSlotAssignment?{...h.particleStorageSlotAssignment}:null,E=h.spareLineagesBuffer;if(T?.preservePhaseSlots!==!0||!T.slotAssignmentBuffer||T.status!==`schroeder-particle-storage-slot-assignment-submitted`||T.particleStorageSlotAssignmentAdmissionApproved!==!0)throw TypeError(`Phase-slot refinement requires admitted fixed-slot assignments`);for(let e of[T.slotAssignmentBuffer,E])if(!e||re(e)!==t)throw TypeError(`Phase-slot refinement requires same-device assignment and spare buffers`);let{schroederParticleStorageMaterializationAdmissionAllowsApplication:O}=await import(`./schroederHierarchyGpu-DcOgMhi2.js`).then(e=>e.t);if(!O({particleStorageMaterializationAdmission:h.particleStorageMaterializationAdmission,particleStorageSlotAssignment:T,assignmentRowCount:T.allocationRowCount}).approved)throw TypeError(`Phase-slot refinement has no StateManager materialization admission`);U.add(h),H.set(g,null);let k=je({scopeId:`phase-slot-refinement`,epoch:Number(T?.slotAssignmentEpoch??0)}),A=V(t,{lineageCapacity:x[0].lineageCapacity,firstSpareLineage:S[0].firstLineageIndex,spareCount:S[0].count,assignmentRowCount:T.allocationRowCount,thermalMaterialTable:u,boxDimsM:f,admissionApproved:!0,exactLedger:y?{massRead:y.exactLedgerPhase.carrierMassRead,energy:y.exactLedgerPhase.exactEnergy}:null}),j=k.issue(A,{label:`phase-slot-materializer-scratch`,producer:`runSchroederPhaseSlotRefinementWebGpu`,expectedConsumers:[`queue-ordered-cleanup`],onRelease:()=>A.cleanupSubmittedWork()}),ee=!1,M=null;try{let e=t.createCommandEncoder({label:`ulg-phase-slot-refinement`});A.encode(e,{sourceStateBuffer:s,sourceThermoBuffer:c,sourceMechanicsBuffer:l,slotAssignmentBuffer:T.slotAssignmentBuffer,spareLineagesBuffer:E}),D(Ue,t,[e.finish()],{producerOutput:A,cleanup:()=>k.release(j,{by:`queue-ordered-cleanup`,allowAlreadyReleased:!0})}),ee=!0,v&&(d(v.sourceRead,[A.stateBuffer,A.thermoBuffer],{mechanicsBuffers:[A.mechanicsBuffer]}),M=A.ledgerStage.commit());let a={schema:`peercompute.ulg.schroeder-phase-slot-refinement.v1`,status:`phase-slot-refinement-awaiting-constitutive-refresh`,backend:`webgpu`,particleCount:b,identityPreserved:!0,requiresConstitutiveRefresh:!0,stateBuffer:A.stateBuffer,thermoBuffer:A.thermoBuffer,mechanicsBuffer:A.mechanicsBuffer,evidenceBuffer:A.evidenceBuffer,stateBufferByteLength:b*32,thermoBufferByteLength:b*48,mechanicsBufferByteLength:b*128,ownsStateBuffer:!0,ownsThermoBuffer:!0,ownsMechanicsBuffer:!0,fullParticleReadbackFree:!0,fullParticleReadbackPerformed:!1,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0,leaseScopeSnapshot:()=>k.snapshot(),destroyOutputParticleBufferComponents:A.destroyOutputParticleBufferComponents,destroyOutputParticleBuffers(){return A.destroyOutputParticleBufferComponents({state:!0,thermo:!0,mechanics:!0})}},f=w(a,{device:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i,mlsMpmParticleUpload:o,sourceStateBuffer:s,sourceThermoBuffer:c,sourceMechanicsBuffer:l,thermalMaterialTable:u,phaseSlotRefinement:h,...v?{exactLedger:v}:{}},{onLastRelease:M?()=>{A.ledgerStage.releaseUnadopted(M).catch(()=>{})}:null});return H.set(g,Object.freeze({...f,refinementValidationBuffer:A.evidenceBuffer,validate(){if(f.validate(),a.evidenceBuffer!==A.evidenceBuffer)throw TypeError(`Captured refinement validation was replaced`);return!0},...M?{exactLedgerRefinement:M,sourcePhaseSeal:y}:{}})),He.add(a),a}catch(e){throw M&&A.ledgerStage.releaseUnadopted(M).catch(()=>{}),ee?P(t,()=>{k.release(j,{by:`error-deferred-destroy`,allowAlreadyReleased:!0}),A.destroy()}):(k.release(j,{by:`error-immediate-destroy`,allowAlreadyReleased:!0}),A.destroy()),e}}const qe=Object.freeze({gasConstantVaporJPerKgK:461.5,waterDensityKgPerM3:1e3,surfaceTension:Object.freeze({a:.0761,b:155e-6}),latentHeat:Object.freeze({a:2501e3,b:2370}),saturation:Object.freeze({e0:611.2,a:17.67,b:243.5}),diffusivity:Object.freeze({d0:211e-7,exponent:1.94,p0:101325}),conductivity:Object.freeze({a:5.69,b:.017}),meanFreePath:Object.freeze({l0:66e-9,p0:101325,t0:293.15}),massAccommodation:1,thermalAccommodation:1,waterSpecificHeatJPerKgK:4186}),W=Object.freeze({ARITHMETIC:8192,CELL_OVERFLOW:16384});3*R.wordCount;const G=Object.freeze({STORAGE:128,COPY_SRC:4,COPY_DST:8,UNIFORM:64}),K=e=>{throw TypeError(`Exact vapor-parcel ledger: ${e}`)},q=qe,J=`
${i(R)}
${L(R)}
struct ExchangeParams {
  // gas_count, parcel_count, cell_count, vapor_material_bits
  counts: vec4<u32>,
  // dims xyz, max members
  dims: vec4<u32>,
  // origin xyz, cell size
  grid: vec4<f32>,
  // dt, total pressure, water reference u at 273.15 K, unused
  physics: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: ExchangeParams;
@group(0) @binding(1) var<storage, read_write> gas_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> gas_thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> gas_mass: array<u32>;
@group(0) @binding(4) var<storage, read_write> gas_energy: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> parcels: array<f32>;
@group(0) @binding(6) var<storage, read_write> parcel_ledger: array<u32>;
@group(0) @binding(7) var<storage, read_write> cells: array<atomic<u32>>;
@group(0) @binding(8) var<storage, read_write> rate_probe: array<f32>;
@group(0) @binding(9) var<storage, read_write> gas_mechanics: array<vec4<f32>>;

const PI: f32 = 3.14159265358979;
const RV: f32 = ${q.gasConstantVaporJPerKgK};
const RHO_W: f32 = ${q.waterDensityKgPerM3}.0;
const C_W: f32 = ${q.waterSpecificHeatJPerKgK}.0;
const MAX_MEMBERS: u32 = 128u;
const PARAM_FLOATS: u32 = 8u;
const E_ARITHMETIC: u32 = ${W.ARITHMETIC}u;
const E_OVERFLOW: u32 = ${W.CELL_OVERFLOW}u;

// cells layout: [gas counts (C) | parcel counts (C) | gas offsets (C+1) |
//   parcel offsets (C+1) | gas cursors (C) | parcel cursors (C) |
//   gas rows (G) | parcel rows (P)]
fn cell_count() -> u32 { return params.counts.z; }
fn gas_count_word(c: u32) -> u32 { return c; }
fn parcel_count_word(c: u32) -> u32 { return cell_count() + c; }
fn gas_offset_word(c: u32) -> u32 { return 2u * cell_count() + c; }
fn parcel_offset_word(c: u32) -> u32 { return 3u * cell_count() + 1u + c; }
fn gas_cursor_word(c: u32) -> u32 { return 4u * cell_count() + 2u + c; }
fn parcel_cursor_word(c: u32) -> u32 { return 5u * cell_count() + 2u + c; }
fn gas_row_word(i: u32) -> u32 { return 6u * cell_count() + 2u + i; }
fn parcel_row_word(i: u32) -> u32 { return 6u * cell_count() + 2u + params.counts.x + i; }

fn cell_of(position: vec3<f32>) -> u32 {
  let local = (position - params.grid.xyz) / params.grid.w;
  let dims = vec3<i32>(params.dims.xyz);
  let index = clamp(vec3<i32>(floor(local)), vec3<i32>(0), dims - vec3<i32>(1));
  return u32(index.x + dims.x * (index.y + dims.y * index.z));
}
fn rows() -> u32 { return params.counts.x * EM_WORDS; }
fn flag(bits: u32) { atomicOr(&gas_energy[2u * rows()], bits); }
fn load_gas_mass(row: u32) -> ExactMass {
  var v = ExactMass(); for (var i = 0u; i < EM_WORDS; i++) { v.words[i] = gas_mass[row * EM_WORDS + i]; } return v;
}
fn store_gas_mass(row: u32, v: ExactMass) { for (var i = 0u; i < EM_WORDS; i++) { gas_mass[row * EM_WORDS + i] = v.words[i]; } }
fn load_gas_energy(row: u32) -> ExactMass {
  var v = ExactMass(); for (var i = 0u; i < EM_WORDS; i++) { v.words[i] = atomicLoad(&gas_energy[row * EM_WORDS + i]); } return v;
}
fn store_gas_energy(row: u32, v: ExactMass) { for (var i = 0u; i < EM_WORDS; i++) { atomicStore(&gas_energy[row * EM_WORDS + i], v.words[i]); } }
// Parcel ledger: [dry | water | U] per parcel.
fn load_parcel(p: u32, slot: u32) -> ExactMass {
  var v = ExactMass(); let base = (p * 3u + slot) * EM_WORDS;
  for (var i = 0u; i < EM_WORDS; i++) { v.words[i] = parcel_ledger[base + i]; } return v;
}
fn store_parcel(p: u32, slot: u32, v: ExactMass) {
  let base = (p * 3u + slot) * EM_WORDS;
  for (var i = 0u; i < EM_WORDS; i++) { parcel_ledger[base + i] = v.words[i]; }
}
fn view(a: ExactMass) -> f32 { return bitcast<f32>(em_project_f32_bits(a).bits); }
fn sview(a: ExactMass) -> f32 { return bitcast<f32>(el_project_f32_bits(a).bits); }
fn quanta(x: f32) -> ExactMass {
  let r = em_from_f32_bits(bitcast<u32>(max(x, 0.0)));
  if (r.error != 0u) { flag(E_ARITHMETIC); return ExactMass(); }
  return r.value;
}
fn squanta(x: f32) -> ExactMass {
  let r = el_from_f32_bits(bitcast<u32>(x));
  if (r.error != 0u) { flag(E_ARITHMETIC); return ExactMass(); }
  return r.value;
}
fn min_exact(a: ExactMass, b: ExactMass) -> ExactMass { if (em_compare(a, b) <= 0) { return a; } return b; }
fn is_vapor(row: u32) -> bool {
  let thermo = gas_thermo[row * 3u];
  return bitcast<u32>(thermo.x) == params.counts.w && u32(thermo.y + 0.5) == 3u;
}

// ---- counting sort into cells --------------------------------------------
@compute @workgroup_size(64)
fn count_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i < params.counts.x && gas_state[i * 2u].w > 0.0 && u32(gas_thermo[i * 3u].y + 0.5) == 3u) {
    atomicAdd(&cells[gas_count_word(cell_of(gas_state[i * 2u].xyz))], 1u);
  }
  if (i < params.counts.y) {
    let base = i * PARAM_FLOATS;
    atomicAdd(&cells[parcel_count_word(cell_of(vec3<f32>(parcels[base], parcels[base + 1u], parcels[base + 2u])))], 1u);
  }
}
var<workgroup> scan_gas_wg: array<u32, 64>;
var<workgroup> scan_parcel_wg: array<u32, 64>;
var<workgroup> scan_gas_carry: u32;
var<workgroup> scan_parcel_carry: u32;

@compute @workgroup_size(64)
fn scan_members(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lane = lid.x;
  let total_cells = cell_count();
  if (lane == 0u) {
    scan_gas_carry = 0u;
    scan_parcel_carry = 0u;
  }
  workgroupBarrier();
  let tiles = (total_cells + 63u) / 64u;
  for (var tile = 0u; tile < tiles; tile = tile + 1u) {
    let c = tile * 64u + lane;
    var gc = 0u;
    var pc = 0u;
    if (c < total_cells) {
      gc = atomicLoad(&cells[gas_count_word(c)]);
      pc = atomicLoad(&cells[parcel_count_word(c)]);
    }
    scan_gas_wg[lane] = gc;
    scan_parcel_wg[lane] = pc;
    workgroupBarrier();
    var offset = 1u;
    loop {
      if (offset >= 64u) { break; }
      var ga = 0u;
      var pa = 0u;
      if (lane >= offset) {
        ga = scan_gas_wg[lane - offset];
        pa = scan_parcel_wg[lane - offset];
      }
      workgroupBarrier();
      scan_gas_wg[lane] = scan_gas_wg[lane] + ga;
      scan_parcel_wg[lane] = scan_parcel_wg[lane] + pa;
      workgroupBarrier();
      offset = offset * 2u;
    }
    let g_carry = scan_gas_carry;
    let p_carry = scan_parcel_carry;
    if (c < total_cells) {
      let g_off = g_carry + (scan_gas_wg[lane] - gc);
      let p_off = p_carry + (scan_parcel_wg[lane] - pc);
      atomicStore(&cells[gas_offset_word(c)], g_off);
      atomicStore(&cells[parcel_offset_word(c)], p_off);
      atomicStore(&cells[gas_cursor_word(c)], g_off);
      atomicStore(&cells[parcel_cursor_word(c)], p_off);
    }
    workgroupBarrier();
    if (lane == 63u) {
      scan_gas_carry = g_carry + scan_gas_wg[63u];
      scan_parcel_carry = p_carry + scan_parcel_wg[63u];
    }
    workgroupBarrier();
  }
  if (lane == 0u) {
    atomicStore(&cells[gas_offset_word(total_cells)], scan_gas_carry);
    atomicStore(&cells[parcel_offset_word(total_cells)], scan_parcel_carry);
  }
}
@compute @workgroup_size(64)
fn scatter_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i < params.counts.x && gas_state[i * 2u].w > 0.0 && u32(gas_thermo[i * 3u].y + 0.5) == 3u) {
    let slot = atomicAdd(&cells[gas_cursor_word(cell_of(gas_state[i * 2u].xyz))], 1u);
    atomicStore(&cells[gas_row_word(slot)], i);
  }
  if (i < params.counts.y) {
    let base = i * PARAM_FLOATS;
    let slot = atomicAdd(&cells[parcel_cursor_word(cell_of(vec3<f32>(parcels[base], parcels[base + 1u], parcels[base + 2u])))], 1u);
    atomicStore(&cells[parcel_row_word(slot)], i);
  }
}

// ---- the f32 law ------------------------------------------------------------
fn saturation_pa(t: f32) -> f32 {
  let c = t - 273.15;
  return ${q.saturation.e0} * exp(${q.saturation.a} * c / (c + ${q.saturation.b}));
}
fn fuchs_sutugin(kn: f32, alpha: f32) -> f32 {
  let g = 4.0 / (3.0 * alpha);
  return (1.0 + kn) / (1.0 + (g + 0.377) * kn + g * kn * kn);
}
// Per-droplet mass rate (kg/s) using cell-invariant thermodynamic factors; returns S_eq in .y.
fn droplet_rate_fast(
  r: f32, r3: f32, d3: f32, kappa: f32, s: f32,
  kelvin_coeff: f32, lambda_air: f32, f_k_base: f32, f_d_base: f32
) -> vec2<f32> {
  let a_w = max(r3 - d3, 0.0) / max(r3 - d3 * (1.0 - kappa), 1.0e-36);
  let s_eq = a_w * exp(kelvin_coeff / r);
  let kn = lambda_air / r;
  let f_k = f_k_base / fuchs_sutugin(kn, ${q.thermalAccommodation}.0);
  let f_d = f_d_base / fuchs_sutugin(kn, ${q.massAccommodation}.0);
  return vec2<f32>(4.0 * PI * r * (s - s_eq) / (f_k + f_d), s_eq);
}

var<workgroup> sh_gas_rows: array<u32, MAX_MEMBERS>;
var<workgroup> sh_parcel_rows: array<u32, MAX_MEMBERS>;
var<workgroup> sh_gas_m: array<f32, MAX_MEMBERS>;
var<workgroup> sh_gas_u: array<f32, MAX_MEMBERS>;
var<workgroup> sh_gas_is_vapor: array<u32, MAX_MEMBERS>;
var<workgroup> sh_vapor_list: array<u32, MAX_MEMBERS>;
var<workgroup> sh_f0: array<f32, MAX_MEMBERS>;
var<workgroup> sh_f1: array<f32, MAX_MEMBERS>;
var<workgroup> sh_f2: array<f32, MAX_MEMBERS>;
var<workgroup> sh_f3: array<f32, MAX_MEMBERS>;
var<workgroup> sh_em: array<ExactMass, MAX_MEMBERS>;
var<workgroup> sh_gas_begin: u32;
var<workgroup> sh_parcel_begin: u32;
var<workgroup> sh_ng: u32;
var<workgroup> sh_np: u32;
var<workgroup> sh_nv: u32;
var<workgroup> sh_has_work: u32;
var<workgroup> sh_heat_to_dry_air: u32;
var<workgroup> sh_last_heat_k: u32;
var<workgroup> sh_vapor_mass: f32;
var<workgroup> sh_heat_mass_sum: f32;
var<workgroup> sh_t_air: f32;
var<workgroup> sh_saturation: f32;
var<workgroup> sh_u_vapor: f32;
var<workgroup> sh_kelvin_coeff: f32;
var<workgroup> sh_lambda_air: f32;
var<workgroup> sh_f_k_base: f32;
var<workgroup> sh_f_d_base: f32;
var<workgroup> sh_k_cond: f32;
var<workgroup> sh_total_to_gas: ExactMass;
var<workgroup> sh_to_gas_nonzero: u32;
var<workgroup> sh_any_vapor_changed: u32;

// ---- exchange: one 128-thread workgroup per cell ----------------------------
@compute @workgroup_size(128)
fn exchange_cells(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) local_id: vec3<u32>
) {
  let c = wg_id.x;
  let lid = local_id.x;
  if (c >= cell_count()) { return; }
  if (lid == 0u) {
    let gb = atomicLoad(&cells[gas_offset_word(c)]);
    let ge = atomicLoad(&cells[gas_offset_word(c + 1u)]);
    let pb = atomicLoad(&cells[parcel_offset_word(c)]);
    let pe = atomicLoad(&cells[parcel_offset_word(c + 1u)]);
    let ng = ge - gb;
    let np = pe - pb;
    sh_ng = ng;
    sh_np = np;
    sh_has_work = 0u;
    if (np > 0u && ng > 0u) {
      if (ng > MAX_MEMBERS || np > MAX_MEMBERS) {
        flag(E_OVERFLOW);
      } else {
        sh_gas_begin = gb;
        sh_parcel_begin = pb;
        sh_has_work = 1u;
      }
    }
  }
  if (workgroupUniformLoad(&sh_has_work) == 0u) { return; }
  let ng = workgroupUniformLoad(&sh_ng);
  let np = workgroupUniformLoad(&sh_np);
  let gas_begin = sh_gas_begin;
  let parcel_begin = sh_parcel_begin;

  // Deterministic ascending row order via parallel bitonic sort over 128 slots.
  sh_gas_rows[lid] = select(0xffffffffu, atomicLoad(&cells[gas_row_word(gas_begin + lid)]), lid < ng);
  sh_parcel_rows[lid] = select(0xffffffffu, atomicLoad(&cells[parcel_row_word(parcel_begin + lid)]), lid < np);
  workgroupBarrier();
  for (var k = 2u; k <= MAX_MEMBERS; k <<= 1u) {
    for (var j = k >> 1u; j > 0u; j >>= 1u) {
      let ixj = lid ^ j;
      if (ixj > lid) {
        let asc = (lid & k) == 0u;
        let ga = sh_gas_rows[lid];
        let gb_v = sh_gas_rows[ixj];
        if ((asc && ga > gb_v) || (!asc && ga < gb_v)) {
          sh_gas_rows[lid] = gb_v;
          sh_gas_rows[ixj] = ga;
        }
        let pa = sh_parcel_rows[lid];
        let pb_v = sh_parcel_rows[ixj];
        if ((asc && pa > pb_v) || (!asc && pa < pb_v)) {
          sh_parcel_rows[lid] = pb_v;
          sh_parcel_rows[ixj] = pa;
        }
      }
      workgroupBarrier();
    }
  }

  // Cell state from its gas carriers: parallel reduction across 128 threads.
  var m_i = 0.0;
  var t_i = 0.0;
  var v_m = 0.0;
  var v_u = 0.0;
  if (lid < ng) {
    let row = sh_gas_rows[lid];
    let s0 = gas_state[row * 2u];
    let s1 = gas_state[row * 2u + 1u];
    let th = gas_thermo[row * 3u];
    let vap = bitcast<u32>(th.x) == params.counts.w && u32(th.y + 0.5) == 3u;
    m_i = s0.w;
    t_i = m_i * th.z;
    sh_gas_m[lid] = m_i;
    sh_gas_u[lid] = s1.w;
    sh_gas_is_vapor[lid] = select(0u, 1u, vap);
    if (vap) {
      v_m = m_i;
      v_u = m_i * s1.w;
    }
  } else {
    sh_gas_m[lid] = 0.0;
    sh_gas_u[lid] = 0.0;
    sh_gas_is_vapor[lid] = 0u;
  }
  sh_f0[lid] = v_m;
  sh_f1[lid] = m_i;
  sh_f2[lid] = t_i;
  sh_f3[lid] = v_u;
  workgroupBarrier();
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    if (lid < stride) {
      sh_f0[lid] += sh_f0[lid + stride];
      sh_f1[lid] += sh_f1[lid + stride];
      sh_f2[lid] += sh_f2[lid + stride];
      sh_f3[lid] += sh_f3[lid + stride];
    }
    workgroupBarrier();
  }
  if (lid == 0u) {
    let vapor_mass = sh_f0[0u];
    let gas_mass_sum = sh_f1[0u];
    let t_sum = sh_f2[0u];
    let u_vapor_sum = sh_f3[0u];
    sh_has_work = select(0u, 1u, gas_mass_sum > 0.0);
    if (gas_mass_sum > 0.0) {
      let dry_mass = gas_mass_sum - vapor_mass;
      let heat_to_dry = dry_mass > 0.0;
      sh_vapor_mass = vapor_mass;
      sh_heat_to_dry_air = select(0u, 1u, heat_to_dry);
      sh_heat_mass_sum = select(gas_mass_sum, dry_mass, heat_to_dry);
      var last_heat = ng;
      var nv = 0u;
      for (var k = 0u; k < ng; k++) {
        let is_v = sh_gas_is_vapor[k] != 0u;
        if (is_v) {
          sh_vapor_list[nv] = k;
          nv++;
        }
        if (!heat_to_dry || !is_v) { last_heat = k; }
      }
      sh_nv = nv;
      sh_last_heat_k = last_heat;
      let volume = params.grid.w * params.grid.w * params.grid.w;
      let t_air = t_sum / gas_mass_sum;
      let pressure = params.physics.y;
      let c_air = t_air - 273.15;
      let es_air = saturation_pa(t_air);
      let sigma = ${q.surfaceTension.a} - ${q.surfaceTension.b} * c_air;
      let latent_h = ${q.latentHeat.a} - ${q.latentHeat.b}.0 * c_air;
      let lambda_air = ${q.meanFreePath.l0} * (${q.meanFreePath.p0}.0 / pressure) * (t_air / ${q.meanFreePath.t0});
      let d_v_base = ${q.diffusivity.d0} * pow(t_air / 273.15, ${q.diffusivity.exponent}) * (${q.diffusivity.p0}.0 / pressure);
      let k_a_base = 4.1868e-3 * (${q.conductivity.a} + ${q.conductivity.b} * c_air);
      sh_t_air = t_air;
      sh_saturation = vapor_mass * RV * t_air / volume / es_air;
      sh_u_vapor = select(0.0, u_vapor_sum / vapor_mass, vapor_mass > 0.0);
      sh_kelvin_coeff = 2.0 * sigma / (RHO_W * RV * t_air);
      sh_lambda_air = lambda_air;
      sh_f_k_base = (latent_h / (RV * t_air) - 1.0) * latent_h / (k_a_base * t_air);
      sh_f_d_base = RV * t_air / (d_v_base * es_air);
      sh_k_cond = k_a_base;
    }
  }
  if (workgroupUniformLoad(&sh_has_work) == 0u) { return; }

  // Phase A: integrate all np parcels' Maxwell-Mason ODEs in parallel across lid < np.
  let dt = params.physics.x;
  let t_air = sh_t_air;
  if (lid < np) {
    let p = sh_parcel_rows[lid];
    let pbase = p * PARAM_FLOATS;
    let multiplicity = parcels[pbase + 3u];
    let dry_density = parcels[pbase + 4u];
    let kappa = parcels[pbase + 5u];
    let dry = load_parcel(p, 0u);
    let water = load_parcel(p, 1u);
    let energy = load_parcel(p, 2u);
    let n = max(multiplicity, 1.0);
    let w_view = view(water);
    let m_w = w_view / n;
    let m_d = view(dry) / n;
    let three_over_4pi = 3.0 / (4.0 * PI);
    let v_dry = m_d / dry_density;
    let d3 = three_over_4pi * v_dry;
    let r3_0 = three_over_4pi * (m_w / RHO_W + v_dry);
    let r = pow(r3_0, 1.0 / 3.0);
    let kelvin_coeff = sh_kelvin_coeff;
    let lambda_air = sh_lambda_air;
    let f_k_base = sh_f_k_base;
    let f_d_base = sh_f_d_base;
    let saturation = sh_saturation;
    let rate0 = droplet_rate_fast(r, r3_0, d3, kappa, saturation, kelvin_coeff, lambda_air, f_k_base, f_d_base);
    rate_probe[p * 4u] = rate0.x;
    rate_probe[p * 4u + 1u] = rate0.y;
    rate_probe[p * 4u + 2u] = saturation;
    rate_probe[p * 4u + 3u] = r;
    var m_sub = m_w;
    var t_left = dt;
    var dm_droplet = 0.0;
    for (var it = 0u; it < 48u && t_left > 0.0; it++) {
      var rr = rate0.x;
      if (it > 0u) {
        let r3_sub = three_over_4pi * (m_sub / RHO_W + v_dry);
        let r_sub = pow(r3_sub, 1.0 / 3.0);
        rr = droplet_rate_fast(r_sub, r3_sub, d3, kappa, saturation, kelvin_coeff, lambda_air, f_k_base, f_d_base).x;
      }
      if (rr == 0.0) { break; }
      let tau = (m_sub + 1.0e-3 * m_d) / abs(rr);
      let h = min(t_left, 0.25 * tau);
      var dm = rr * h;
      if (m_sub + dm < 0.0) { dm = -m_sub; }
      m_sub += dm;
      dm_droplet += dm;
      t_left -= h;
    }
    let u_parcel = select(params.physics.z + C_W * (t_air - 273.15), sview(energy) / max(w_view, 1.0e-36), w_view > 0.0);
    sh_f0[lid] = dm_droplet / dt;
    sh_f1[lid] = r;
    sh_f2[lid] = u_parcel;
    sh_f3[lid] = m_d;
  }
  workgroupBarrier();

  // Phase B: exact vapor packet exchange in deterministic parcel order (touching only vapor rows),
  // accumulating exact dry-air heat transfer across all parcels for a single parallel pass.
  if (lid == 0u) {
    let nv = sh_nv;
    let vapor_mass = sh_vapor_mass;
    let u_vapor = sh_u_vapor;
    let heat_to_dry = sh_heat_to_dry_air != 0u;
    let heat_mass_sum = sh_heat_mass_sum;
    let last_heat_k = sh_last_heat_k;
    let lambda_air = sh_lambda_air;
    let k_cond = sh_k_cond;
    var total_to_gas = ExactMass();
    var any_vapor_changed = 0u;
    for (var q = 0u; q < np; q++) {
      let p = sh_parcel_rows[q];
      let pbase = p * PARAM_FLOATS;
      let n = max(parcels[pbase + 3u], 1.0);
      let dry_density = parcels[pbase + 4u];
      var water = load_parcel(p, 1u);
      var energy = load_parcel(p, 2u);
      let rate_x = sh_f0[q];
      let r = sh_f1[q];
      let u_parcel = sh_f2[q];
      let m_d = sh_f3[q];
      var latent = ExactMass();
      if (rate_x > 0.0 && nv > 0u) {
        var want = quanta(rate_x * n * dt);
        for (var vi = 0u; vi < nv && !em_zero(want); vi++) {
          let k = sh_vapor_list[vi];
          let row = sh_gas_rows[k];
          let held = load_gas_mass(row);
          let take = min_exact(want, held);
          if (em_zero(take)) { continue; }
          let e_held = load_gas_energy(row);
          var e_take = squanta(view(take) * sh_gas_u[k]);
          if (em_compare(take, held) == 0) { e_take = e_held; }
          let e_parcel = squanta(view(take) * u_parcel);
          store_gas_mass(row, em_subtract(held, take).value);
          store_gas_energy(row, el_subtract(e_held, e_take).value);
          water = em_add(water, take).value;
          energy = el_add(energy, e_parcel).value;
          latent = el_add(latent, el_subtract(e_take, e_parcel).value).value;
          want = em_subtract(want, take).value;
          any_vapor_changed = 1u;
        }
      } else if (rate_x < 0.0 && vapor_mass > 0.0 && nv > 0u) {
        let give = min_exact(quanta(-rate_x * n * dt), water);
        if (!em_zero(give)) {
          var e_give = squanta(view(give) * u_parcel);
          if (em_compare(give, water) == 0) { e_give = energy; }
          let e_vapor_total = squanta(view(give) * u_vapor);
          var left = give;
          var e_left = e_vapor_total;
          let last_vi = nv - 1u;
          for (var vi = 0u; vi < nv; vi++) {
            let k = sh_vapor_list[vi];
            let row = sh_gas_rows[k];
            var part = left;
            var e_part = e_left;
            if (vi != last_vi) {
              part = min_exact(quanta(view(give) * sh_gas_m[k] / vapor_mass), left);
              e_part = squanta(view(part) * u_vapor);
            }
            store_gas_mass(row, em_add(load_gas_mass(row), part).value);
            store_gas_energy(row, el_add(load_gas_energy(row), e_part).value);
            left = em_subtract(left, part).value;
            e_left = el_subtract(e_left, e_part).value;
          }
          water = em_subtract(water, give).value;
          energy = el_subtract(energy, e_give).value;
          latent = el_subtract(e_give, e_vapor_total).value;
          any_vapor_changed = 1u;
        }
      }
      let m_water_now = view(water);
      var heat = 0.0;
      if (m_water_now > 0.0) {
        let t_drop = 273.15 + (sview(energy) / m_water_now - params.physics.z) / C_W;
        let capacity = m_water_now * C_W;
        let kn = lambda_air / r;
        let conductance = 4.0 * PI * r * k_cond * fuchs_sutugin(kn, ${q.thermalAccommodation}.0) * n;
        heat = (t_air - t_drop) * capacity * (1.0 - exp(-dt * conductance / capacity));
      }
      let sensible = squanta(heat);
      energy = el_add(energy, sensible).value;
      let to_gas = el_subtract(latent, sensible).value;
      if (heat_to_dry) {
        if (!em_zero(to_gas)) {
          let acc = el_add(total_to_gas, to_gas);
          if (acc.error != 0u) { flag(E_ARITHMETIC); }
          total_to_gas = acc.value;
        }
      } else if (!em_zero(to_gas)) {
        // Pure-vapor cell (no dry air): apply per-parcel so any subsequent full drain sees updated e_held.
        let to_gas_f = sview(to_gas);
        var gas_left = to_gas;
        for (var k = 0u; k < ng; k++) {
          let row = sh_gas_rows[k];
          var part = gas_left;
          if (k != last_heat_k) { part = squanta(to_gas_f * sh_gas_m[k] / heat_mass_sum); }
          store_gas_energy(row, el_add(load_gas_energy(row), part).value);
          gas_left = el_subtract(gas_left, part).value;
        }
        any_vapor_changed = 1u;
      }
      if (m_water_now > 0.0) {
        parcels[pbase + 6u] = 273.15 + (sview(energy) / m_water_now - params.physics.z) / C_W;
      }
      store_parcel(p, 1u, water);
      store_parcel(p, 2u, energy);
      let m_w_now = m_water_now / n;
      parcels[pbase + 7u] = pow(3.0 * (m_w_now / RHO_W + m_d / dry_density) / (4.0 * PI), 1.0 / 3.0);
    }
    sh_total_to_gas = total_to_gas;
    sh_to_gas_nonzero = select(0u, 1u, !em_zero(total_to_gas));
    sh_any_vapor_changed = any_vapor_changed;
  }
  storageBarrier();
  let to_gas_nz = workgroupUniformLoad(&sh_to_gas_nonzero);
  let any_vap = workgroupUniformLoad(&sh_any_vapor_changed);

  // Parallel exact remainder-rule distribution of accumulated dry-air heat (1 pass over ng threads).
  if (to_gas_nz != 0u) {
    let total_to_gas = sh_total_to_gas;
    let to_gas_f = sview(total_to_gas);
    let last_heat_k = sh_last_heat_k;
    let heat_mass_sum = sh_heat_mass_sum;
    let is_heat_row = lid < ng && (sh_heat_to_dry_air == 0u || sh_gas_is_vapor[lid] == 0u);
    var my_part = ExactMass();
    if (is_heat_row && lid != last_heat_k) {
      my_part = squanta(to_gas_f * sh_gas_m[lid] / heat_mass_sum);
    }
    sh_em[lid] = my_part;
    workgroupBarrier();
    for (var stride = 64u; stride > 0u; stride >>= 1u) {
      if (lid < stride) {
        let sum = el_add(sh_em[lid], sh_em[lid + stride]);
        if (sum.error != 0u) { flag(E_ARITHMETIC); }
        sh_em[lid] = sum.value;
      }
      workgroupBarrier();
    }
    if (is_heat_row) {
      if (lid == last_heat_k) {
        let rem = el_subtract(total_to_gas, sh_em[0u]);
        if (rem.error != 0u) { flag(E_ARITHMETIC); }
        my_part = rem.value;
      }
      if (!em_zero(my_part)) {
        let row = sh_gas_rows[lid];
        let next_e = el_add(load_gas_energy(row), my_part);
        if (next_e.error != 0u) { flag(E_ARITHMETIC); }
        store_gas_energy(row, next_e.value);
      }
    }
  }

  // Phase C: parallel f32 projection of touched gas rows across lid < ng.
  if ((any_vap | to_gas_nz) != 0u && lid < ng) {
    let row = sh_gas_rows[lid];
    let m = view(load_gas_mass(row));
    let state0 = gas_state[row * 2u];
    let state1 = gas_state[row * 2u + 1u];
    if (bitcast<u32>(state0.w) != bitcast<u32>(m) && state0.w > 0.0) {
      let m4 = gas_mechanics[row * 8u + 4u];
      gas_mechanics[row * 8u + 4u] = vec4<f32>(m4.xyz, m4.w * m / state0.w);
      let m7 = gas_mechanics[row * 8u + 7u];
      gas_mechanics[row * 8u + 7u] = vec4<f32>(m7.xyz, m);
    }
    gas_state[row * 2u] = vec4<f32>(state0.xyz, m);
    let projected_u = select(state1.w, sview(load_gas_energy(row)) / m, m > 0.0);
    let ulps = abs(bitcast<i32>(projected_u) - bitcast<i32>(state1.w));
    let keep = (projected_u >= 0.0) == (state1.w >= 0.0) && ulps <= 8;
    gas_state[row * 2u + 1u] = vec4<f32>(state1.xyz, select(projected_u, state1.w, keep));
  }
}
`;function Je({device:e,gasCount:t,parcelCount:n,dims:r,origin:i,cellSizeM:a,vaporMaterialId:o,pressurePa:s,waterReferenceU0:c,gasStateBuffer:l,gasThermoBuffer:u,gasMassBuffer:d,gasEnergyBuffer:f,parcelBuffer:p,parcelLedgerBuffer:m,gasMechanicsBuffer:h=null,gasMassRange:g=null}={}){let _=r[0]*r[1]*r[2];(!(_>0)||!(t>0)||!(n>=0)||!(a>0))&&K(`grid and counts required`);let v=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,y=(t,n,r)=>v?I(M(e,{bucketKey:t,label:t,size:n,usage:r}),e,{bucketKey:t,size:n,usage:r}):e.createBuffer({label:t,size:n,usage:r}),b=y(`ulg-exact-vapor-parcel-cells`,(6*_+2+t+n)*4,G.STORAGE|G.COPY_DST),x=y(`ulg-exact-vapor-parcel-rate-probe`,Math.max(n,1)*16,G.STORAGE|G.COPY_SRC|(v?G.COPY_DST:0)),S=y(`ulg-exact-vapor-parcel-params`,64,G.UNIFORM|G.COPY_DST),C=new ArrayBuffer(64),w=new Uint32Array(C),T=new Float32Array(C);w.set([t,n,_,new Uint32Array(new Float32Array([o]).buffer)[0]],0),w.set([r[0],r[1],r[2],128],4),T.set([i[0],i[1],i[2],a],8),T.set([0,s,c,0],12);let E=[`uniform`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>N(t,e)),D=Object.fromEntries([`count_members`,`scan_members`,`scatter_members`,`exchange_cells`].map(t=>[t,ee(e,{cacheKey:`ulg-exact-vapor-parcel-${t}.v2`,label:`ulg-exact-vapor-parcel-${t}`,code:J,entryPoint:t,bindings:E})])),O=h?null:e.createBuffer({label:`ulg-exact-vapor-parcel-mechanics-scratch`,size:t*128,usage:G.STORAGE}),j=A(e,{layout:D.exchange_cells.bindGroupLayout,entries:[S,l,u,d,f,p,m,b,x,h??O].map((e,t)=>({binding:t,resource:t===3&&g?{buffer:e,offset:g.offset,size:g.size}:{buffer:e}}))}),P=Math.max(t,n),F=!1;return Object.freeze({probeBuffer:x,encode(t,n){F=!0,T[12]=n,e.queue.writeBuffer(S,0,C),t.clearBuffer(b),v&&t.clearBuffer(x);for(let[e,n]of[[`count_members`,Math.ceil(P/64)],[`scan_members`,1],[`scatter_members`,Math.ceil(P/64)],[`exchange_cells`,_]]){let r=t.beginComputePass({label:`ulg-exact-vapor-parcel-${e}`});r.setPipeline(D[e].pipeline),r.setBindGroup(0,j),r.dispatchWorkgroups(n),r.end()}},destroy(){k(b,{allowPool:F}),k(x,{allowPool:F}),k(S,{allowPool:F}),O?.destroy()}})}const Ye=Object.freeze({ARITHMETIC:32768,STOKES_DECLARATION:65536});Object.freeze({AIRBORNE:1,DEPOSITED_CARRIER:2,DEPOSITED_WALL:3});const Y=Object.freeze({STORAGE:128,COPY_SRC:4,COPY_DST:8,UNIFORM:64}),Xe=e=>{throw TypeError(`Exact parcel transport: ${e}`)},Ze=`
${i(R)}
${L(R)}
struct TransportParams {
  // carrier_count, parcel_count, cell_count, water_material_bits
  counts: vec4<u32>,
  dims: vec4<u32>,
  // origin xyz, cell size
  grid: vec4<f32>,
  // box size xyz, dt
  box: vec4<f32>,
  // gravity y, air density, air viscosity, mean free path
  air: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: TransportParams;
@group(0) @binding(1) var<storage, read_write> carrier_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> carrier_thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> carrier_mass: array<u32>;
@group(0) @binding(4) var<storage, read_write> carrier_energy: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> parcels: array<f32>;
@group(0) @binding(6) var<storage, read_write> parcel_ledger: array<u32>;
@group(0) @binding(7) var<storage, read_write> parcel_target: array<u32>;
@group(0) @binding(8) var<storage, read_write> sinks: array<u32>;
@group(0) @binding(9) var<storage, read_write> carrier_mechanics: array<vec4<f32>>;
@group(0) @binding(10) var<storage, read_write> prep: array<atomic<u32>>;

const PI: f32 = 3.14159265358979;
const RHO_W: f32 = 1000.0;
const PARAM_FLOATS: u32 = 8u;
const NONE: u32 = 0xffffffffu;
const WALL: u32 = 0xfffffffeu;
const E_ARITHMETIC: u32 = ${Ye.ARITHMETIC}u;
const E_STOKES: u32 = ${Ye.STOKES_DECLARATION}u;

// prep layout (atomic<u32>):
//   [0] water_count, [1] carrier_dep_count, [2] any_dep_count, [3] pad
//   [4 .. 4 + 4*C)       per-cell gas velocity (vx, vy, vz, mass) bitcast as u32
//   [4 + 4*C .. +5*N)    compacted condensed water carriers (px, py, pz, half_edge, row)
//   [4 + 4*C + 5*N .. +C) per-cell two-way parcel drag momentum reaction J_y (fixed-point 1e9 nN*s as i32 bits)
const DRAG_MOMENTUM_FIXED_SCALE: f32 = 1.0e9;
fn drag_base_word() -> u32 { return 4u + params.counts.z * 4u + params.counts.x * 5u; }
fn rows() -> u32 { return params.counts.x * EM_WORDS; }
fn flag(bits: u32) { atomicOr(&carrier_energy[2u * rows()], bits); }
fn load_parcel(p: u32, slot: u32) -> ExactMass {
  var v = ExactMass(); let base = (p * 3u + slot) * EM_WORDS;
  for (var i = 0u; i < EM_WORDS; i++) { v.words[i] = parcel_ledger[base + i]; } return v;
}
fn store_parcel(p: u32, slot: u32, v: ExactMass) {
  let base = (p * 3u + slot) * EM_WORDS;
  for (var i = 0u; i < EM_WORDS; i++) { parcel_ledger[base + i] = v.words[i]; }
}
fn load_sink(slot: u32) -> ExactMass {
  var v = ExactMass(); for (var i = 0u; i < EM_WORDS; i++) { v.words[i] = sinks[slot * EM_WORDS + i]; } return v;
}
fn store_sink(slot: u32, v: ExactMass) { for (var i = 0u; i < EM_WORDS; i++) { sinks[slot * EM_WORDS + i] = v.words[i]; } }
fn view(a: ExactMass) -> f32 { return bitcast<f32>(em_project_f32_bits(a).bits); }
fn is_water_carrier(row: u32) -> bool {
  let t = carrier_thermo[row * 3u];
  let phase = u32(t.y + 0.5);
  return bitcast<u32>(t.x) == params.counts.w && (phase == 1u || phase == 2u) && carrier_state[row * 2u].w > 0.0;
}

// Pass 0a, one thread per carrier: compact condensed water carriers and precompute half_edge once.
@compute @workgroup_size(256)
fn prep_water_carriers(@builtin(global_invocation_id) id: vec3<u32>) {
  let row = id.x;
  if (row >= params.counts.x || !is_water_carrier(row)) { return; }
  let s0 = carrier_state[row * 2u];
  let half_edge = 0.5 * pow(s0.w / RHO_W, 1.0 / 3.0);
  let slot = atomicAdd(&prep[0u], 1u);
  let base = 4u + params.counts.z * 4u + slot * 5u;
  atomicStore(&prep[base], bitcast<u32>(s0.x));
  atomicStore(&prep[base + 1u], bitcast<u32>(s0.y));
  atomicStore(&prep[base + 2u], bitcast<u32>(s0.z));
  atomicStore(&prep[base + 3u], bitcast<u32>(half_edge));
  atomicStore(&prep[base + 4u], row);
}

var<workgroup> sh_mom_gas: array<vec4<f32>, 128>;

// Pass 0b, one 128-thread workgroup per gas cell: deterministic mass-weighted cell gas velocity.
@compute @workgroup_size(128)
fn reduce_cell_gas(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) local_id: vec3<u32>
) {
  let c = wg_id.x;
  let lid = local_id.x;
  if (c >= params.counts.z) { return; }
  let dims = vec3<i32>(params.dims.xyz);
  let ci = i32(c);
  let cell = vec3<i32>(ci % dims.x, (ci / dims.x) % dims.y, ci / (dims.x * dims.y));
  var mom = vec3<f32>(0.0);
  var gas = 0.0;
  for (var row = lid; row < params.counts.x; row += 128u) {
    let s0 = carrier_state[row * 2u];
    if (u32(carrier_thermo[row * 3u].y + 0.5) != 3u || s0.w <= 0.0) { continue; }
    let rc = clamp(vec3<i32>(floor((s0.xyz - params.grid.xyz) / params.grid.w)), vec3<i32>(0), dims - vec3<i32>(1));
    if (any(rc != cell)) { continue; }
    mom += s0.w * carrier_state[row * 2u + 1u].xyz;
    gas += s0.w;
  }
  sh_mom_gas[lid] = vec4<f32>(mom, gas);
  workgroupBarrier();
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    if (lid < stride) {
      sh_mom_gas[lid] += sh_mom_gas[lid + stride];
    }
    workgroupBarrier();
  }
  if (lid == 0u) {
    let total = sh_mom_gas[0u];
    let vel = select(vec3<f32>(0.0), total.xyz / total.w, total.w > 0.0);
    let base = 4u + c * 4u;
    atomicStore(&prep[base], bitcast<u32>(vel.x));
    atomicStore(&prep[base + 1u], bitcast<u32>(vel.y));
    atomicStore(&prep[base + 2u], bitcast<u32>(vel.z));
    atomicStore(&prep[base + 3u], bitcast<u32>(total.w));
  }
}

var<workgroup> sh_parcel_pos_r: vec4<f32>;
var<workgroup> sh_parcel_active: u32;
var<workgroup> sh_water_count: u32;
var<workgroup> sh_best_d2: array<f32, 128>;
var<workgroup> sh_best_row: array<u32, 128>;

// Pass 1, one 128-thread workgroup per parcel: O(1) gas velocity lookup, Stokes move,
// then parallel associative min-reduction over compacted condensed water carriers.
@compute @workgroup_size(128)
fn transport_parcels(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) local_id: vec3<u32>
) {
  let p = wg_id.x;
  let lid = local_id.x;
  if (p >= params.counts.y) { return; }
  if (lid == 0u) {
    sh_parcel_active = 0u;
    sh_water_count = atomicLoad(&prep[0u]);
    parcel_target[p] = NONE;
    let base = p * PARAM_FLOATS;
    let n = max(parcels[base + 3u], 1.0);
    let water = load_parcel(p, 1u);
    let dry = load_parcel(p, 0u);
    if (!em_zero(water) || !em_zero(dry)) {
      var position = vec3<f32>(parcels[base], parcels[base + 1u], parcels[base + 2u]);
      let local = (position - params.grid.xyz) / params.grid.w;
      let dims = vec3<i32>(params.dims.xyz);
      let cell = clamp(vec3<i32>(floor(local)), vec3<i32>(0), dims - vec3<i32>(1));
      let c = u32(cell.x + dims.x * (cell.y + dims.y * cell.z));
      let cbase = 4u + c * 4u;
      let gas_velocity = vec3<f32>(
        bitcast<f32>(atomicLoad(&prep[cbase])),
        bitcast<f32>(atomicLoad(&prep[cbase + 1u])),
        bitcast<f32>(atomicLoad(&prep[cbase + 2u]))
      );
      // Stokes settling with the Cunningham correction.
      let m_d = view(dry) / n;
      let m_w = view(water) / n;
      let dry_density = parcels[base + 4u];
      let volume = m_w / RHO_W + m_d / dry_density;
      let r = pow(3.0 * volume / (4.0 * PI), 1.0 / 3.0);
      let rho_p = (m_w + m_d) / max(volume, 1.0e-36);
      let kn = params.air.w / r;
      let slip = 1.0 + kn * (1.257 + 0.4 * exp(-1.1 / kn));
      let relaxation = rho_p * (2.0 * r) * (2.0 * r) * slip / (18.0 * params.air.z);
      if (relaxation > params.box.w) {
        flag(E_STOKES);
      } else {
        let settling = relaxation * (1.0 - params.air.y / rho_p) * params.air.x;
        let velocity = gas_velocity + vec3<f32>(0.0, settling, 0.0);
        // Optional two-way Stokes drag momentum reaction onto suspending cell gas:
        // At terminal Stokes speed, the parcel transmits its buoyant weight
        // J_drag_y = (m_w + m_d) * n * (1 - rho_a / rho_p) * g_y * dt into the gas.
        if (params.dims.w != 0u) {
          let total_parcel_mass = (m_w + m_d) * n;
          let drag_impulse_y = total_parcel_mass * (1.0 - params.air.y / rho_p) * params.air.x * params.box.w;
          let drag_fixed = i32(clamp(round(drag_impulse_y * DRAG_MOMENTUM_FIXED_SCALE), -2.0e9, 2.0e9));
          atomicAdd(&prep[drag_base_word() + c], bitcast<u32>(drag_fixed));
        }
        position += velocity * params.box.w;
        parcels[base] = position.x;
        parcels[base + 1u] = position.y;
        parcels[base + 2u] = position.z;
        parcels[base + 7u] = r;
        if (any(position < vec3<f32>(0.0)) || any(position > params.box.xyz)) {
          parcel_target[p] = WALL;
          atomicAdd(&prep[2u], 1u);
        } else {
          sh_parcel_pos_r = vec4<f32>(position, r);
          sh_parcel_active = 1u;
        }
      }
    }
  }
  let is_active = workgroupUniformLoad(&sh_parcel_active);
  if (is_active == 0u) { return; }
  let water_count = workgroupUniformLoad(&sh_water_count);
  if (water_count == 0u) { return; }
  let pos_r = sh_parcel_pos_r;
  let position = pos_r.xyz;
  let r = pos_r.w;
  let list_base = 4u + params.counts.z * 4u;
  // Nearest condensed water carrier within contact distance (lowest row on ties).
  var my_best = NONE;
  var my_d2 = 3.4e38;
  for (var idx = lid; idx < water_count; idx += 128u) {
    let wbase = list_base + idx * 5u;
    let wp = vec3<f32>(
      bitcast<f32>(atomicLoad(&prep[wbase])),
      bitcast<f32>(atomicLoad(&prep[wbase + 1u])),
      bitcast<f32>(atomicLoad(&prep[wbase + 2u]))
    );
    let half_edge = bitcast<f32>(atomicLoad(&prep[wbase + 3u]));
    let reach = half_edge + r;
    let d = wp - position;
    let d2 = dot(d, d);
    if (d2 <= reach * reach) {
      let row = atomicLoad(&prep[wbase + 4u]);
      if (d2 < my_d2 || (d2 == my_d2 && row < my_best)) {
        my_best = row;
        my_d2 = d2;
      }
    }
  }
  sh_best_d2[lid] = my_d2;
  sh_best_row[lid] = my_best;
  workgroupBarrier();
  for (var stride = 64u; stride > 0u; stride >>= 1u) {
    if (lid < stride) {
      let od2 = sh_best_d2[lid + stride];
      let orow = sh_best_row[lid + stride];
      let cd2 = sh_best_d2[lid];
      let crow = sh_best_row[lid];
      if (orow != NONE && (crow == NONE || od2 < cd2 || (od2 == cd2 && orow < crow))) {
        sh_best_d2[lid] = od2;
        sh_best_row[lid] = orow;
      }
    }
    workgroupBarrier();
  }
  if (lid == 0u) {
    let best = sh_best_row[0u];
    parcel_target[p] = best;
    if (best != NONE) {
      atomicAdd(&prep[1u], 1u);
      atomicAdd(&prep[2u], 1u);
    }
  }
}

// Pass 1b (optional two-way drag): distribute per-cell Stokes drag momentum
// impulse uniformly across gas carriers in each cell (exact Newton's 3rd law).
@compute @workgroup_size(64)
fn apply_parcel_drag_to_gas(@builtin(global_invocation_id) id: vec3<u32>) {
  if (params.dims.w == 0u) { return; }
  let row = id.x;
  if (row >= params.counts.x) { return; }
  let s0 = carrier_state[row * 2u];
  if (u32(carrier_thermo[row * 3u].y + 0.5) != 3u || s0.w <= 0.0) { return; }
  let dims = vec3<i32>(params.dims.xyz);
  let rc = clamp(vec3<i32>(floor((s0.xyz - params.grid.xyz) / params.grid.w)), vec3<i32>(0), dims - vec3<i32>(1));
  let c = u32(rc.x + dims.x * (rc.y + dims.y * rc.z));
  let gas_mass_cell = bitcast<f32>(atomicLoad(&prep[4u + c * 4u + 3u]));
  if (!(gas_mass_cell > 0.0)) { return; }
  let drag_fixed = bitcast<i32>(atomicLoad(&prep[drag_base_word() + c]));
  if (drag_fixed == 0) { return; }
  let dv_y = (f32(drag_fixed) / DRAG_MOMENTUM_FIXED_SCALE) / gas_mass_cell;
  let s1 = carrier_state[row * 2u + 1u];
  carrier_state[row * 2u + 1u] = vec4<f32>(s1.x, s1.y + dv_y, s1.z, s1.w);
}

// Pass 2, one thread per carrier: add every parcel that deposits into it.
@compute @workgroup_size(64)
fn deposit_into_carriers(@builtin(global_invocation_id) id: vec3<u32>) {
  if (atomicLoad(&prep[1u]) == 0u) { return; }
  let row = id.x;
  if (row >= params.counts.x) { return; }
  var mass = ExactMass(); var energy = ExactMass(); var any_parcel = false;
  for (var p = 0u; p < params.counts.y; p++) {
    if (parcel_target[p] != row) { continue; }
    let added_mass = em_add(mass, load_parcel(p, 1u));
    let added_energy = el_add(energy, load_parcel(p, 2u));
    if ((added_mass.error | added_energy.error) != 0u) { flag(E_ARITHMETIC); return; }
    mass = added_mass.value; energy = added_energy.value;
    any_parcel = true;
  }
  if (!any_parcel) { return; }
  var held = ExactMass(); var held_energy = ExactMass();
  for (var i = 0u; i < EM_WORDS; i++) {
    held.words[i] = carrier_mass[row * EM_WORDS + i];
    held_energy.words[i] = atomicLoad(&carrier_energy[row * EM_WORDS + i]);
  }
  let next = em_add(held, mass); let next_energy = el_add(held_energy, energy);
  if ((next.error | next_energy.error) != 0u) { flag(E_ARITHMETIC); return; }
  for (var i = 0u; i < EM_WORDS; i++) {
    carrier_mass[row * EM_WORDS + i] = next.value.words[i];
    atomicStore(&carrier_energy[row * EM_WORDS + i], next_energy.value.words[i]);
  }
  // The receiver's f32 view: mass, u = U/m, and its mass-derived mechanics lanes.
  let m = view(next.value);
  let state0 = carrier_state[row * 2u]; let state1 = carrier_state[row * 2u + 1u];
  let u = bitcast<f32>(el_project_f32_bits(next_energy.value).bits) / max(m, 1.0e-36);
  if (state0.w > 0.0) {
    let m4 = carrier_mechanics[row * 8u + 4u];
    carrier_mechanics[row * 8u + 4u] = vec4<f32>(m4.xyz, m4.w * m / state0.w);
  }
  let m7 = carrier_mechanics[row * 8u + 7u];
  carrier_mechanics[row * 8u + 7u] = vec4<f32>(m7.xyz, m);
  carrier_state[row * 2u] = vec4<f32>(state0.xyz, m);
  carrier_state[row * 2u + 1u] = vec4<f32>(state1.xyz, u);
}

// Pass 3, workgroup-parallel exact 9-limb reduction (64 lanes * 3 * 9 * 4 B = 6,912 B):
// the wall sink takes whole wall parcels; the solute sink takes the dry cores of carrier-deposited parcels.
var<workgroup> sh_sink_wall_m: array<ExactMass, 64>;
var<workgroup> sh_sink_wall_e: array<ExactMass, 64>;
var<workgroup> sh_sink_solute: array<ExactMass, 64>;
var<workgroup> sh_sink_err: array<u32, 64>;

@compute @workgroup_size(64)
fn deposit_into_sinks(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lane = lid.x;
  let sink_active = atomicLoad(&prep[2u]) != 0u;
  var wall_mass = ExactMass();
  var wall_energy = ExactMass();
  var solute = ExactMass();
  var err = 0u;
  if (sink_active) {
    for (var p = lane; p < params.counts.y; p = p + 64u) {
      let target_row = parcel_target[p];
      if (target_row == WALL) {
        let a = em_add(wall_mass, load_parcel(p, 0u));
        let b = em_add(a.value, load_parcel(p, 1u));
        let c = el_add(wall_energy, load_parcel(p, 2u));
        err |= a.error | b.error | c.error;
        wall_mass = b.value; wall_energy = c.value;
      } else if (target_row != NONE) {
        let added = em_add(solute, load_parcel(p, 0u));
        err |= added.error;
        solute = added.value;
      }
    }
  }
  sh_sink_wall_m[lane] = wall_mass;
  sh_sink_wall_e[lane] = wall_energy;
  sh_sink_solute[lane] = solute;
  sh_sink_err[lane] = err;
  workgroupBarrier();
  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lane < stride && sink_active) {
      let a = em_add(sh_sink_wall_m[lane], sh_sink_wall_m[lane + stride]);
      let b = el_add(sh_sink_wall_e[lane], sh_sink_wall_e[lane + stride]);
      let c = em_add(sh_sink_solute[lane], sh_sink_solute[lane + stride]);
      sh_sink_wall_m[lane] = a.value;
      sh_sink_wall_e[lane] = b.value;
      sh_sink_solute[lane] = c.value;
      sh_sink_err[lane] |= sh_sink_err[lane + stride] | a.error | b.error | c.error;
    }
    workgroupBarrier();
    stride = stride / 2u;
  }
  if (sink_active && lane == 0u) {
    let total_m = em_add(load_sink(0u), sh_sink_wall_m[0]);
    let total_e = el_add(load_sink(1u), sh_sink_wall_e[0]);
    let total_s = em_add(load_sink(2u), sh_sink_solute[0]);
    if ((sh_sink_err[0] | total_m.error | total_e.error | total_s.error) != 0u) {
      flag(E_ARITHMETIC);
      return;
    }
    store_sink(0u, total_m.value);
    store_sink(1u, total_e.value);
    store_sink(2u, total_s.value);
  }
}

// Pass 4, one thread per parcel: a deposited parcel's rows become exact zero.
@compute @workgroup_size(64)
fn retire_deposited(@builtin(global_invocation_id) id: vec3<u32>) {
  if (atomicLoad(&prep[2u]) == 0u) { return; }
  let p = id.x;
  if (p >= params.counts.y || parcel_target[p] == NONE) { return; }
  store_parcel(p, 0u, ExactMass()); store_parcel(p, 1u, ExactMass()); store_parcel(p, 2u, ExactMass());
  parcels[p * PARAM_FLOATS + 7u] = 0.0;
}
`;function Qe({device:e,carrierCount:t,parcelCount:n,dims:r,origin:i,cellSizeM:a,boxM:o,waterMaterialId:s,airDensityKgPerM3:c=1.2,airViscosityPaS:l=181e-7,meanFreePathM:u=66e-9,gravityMPerS2:d=-9.81,twoWayDrag:f=!1,carrierStateBuffer:p,carrierThermoBuffer:m,carrierMassBuffer:h,carrierEnergyBuffer:g,parcelBuffer:_,parcelLedgerBuffer:v,sinkBuffer:y,carrierMechanicsBuffer:b=null,carrierMassRange:x=null}={}){let S=r[0]*r[1]*r[2];(!(t>0)||!(n>0)||!(S>0)||!(a>0))&&Xe(`counts and grid required`);let C=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,w=(t,n,r)=>C?I(M(e,{bucketKey:t,label:t,size:n,usage:r}),e,{bucketKey:t,size:n,usage:r}):e.createBuffer({label:t,size:n,usage:r}),T=w(`ulg-exact-parcel-target`,n*4,Y.STORAGE|Y.COPY_SRC),E=4+S*4+t*5,D=w(`ulg-exact-parcel-transport-prep`,(E+S)*4,Y.STORAGE|Y.COPY_DST),O=w(`ulg-exact-parcel-transport-params`,80,Y.UNIFORM|Y.COPY_DST),j=new ArrayBuffer(80),P=new Uint32Array(j),F=new Float32Array(j);P.set([t,n,S,new Uint32Array(new Float32Array([s]).buffer)[0]],0),P.set([r[0],r[1],r[2],+!!f],4),F.set([i[0],i[1],i[2],a],8),F.set([o[0],o[1],o[2],0],12),F.set([d,c,l,u],16);let te=[`uniform`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>N(t,e)),ne=Object.fromEntries([`prep_water_carriers`,`reduce_cell_gas`,`transport_parcels`,`apply_parcel_drag_to_gas`,`deposit_into_carriers`,`deposit_into_sinks`,`retire_deposited`].map(t=>[t,ee(e,{cacheKey:`ulg-exact-parcel-transport-${t}.v4`,label:`ulg-exact-parcel-transport-${t}`,code:Ze,entryPoint:t,bindings:te})])),re=b?null:e.createBuffer({label:`ulg-exact-parcel-mechanics-scratch`,size:t*128,usage:Y.STORAGE}),ie=A(e,{layout:ne.transport_parcels.bindGroupLayout,entries:[O,p,m,h,g,_,v,T,y,b??re,D].map((e,t)=>({binding:t,resource:t===3&&x?{buffer:e,offset:x.offset,size:x.size}:{buffer:e}}))}),ae=!1;return Object.freeze({targetBuffer:T,encode(r,i){ae=!0,F[15]=i,e.queue.writeBuffer(O,0,j),r.clearBuffer(D,0,16),f&&r.clearBuffer(D,E*4,S*4);let a=[[`prep_water_carriers`,Math.ceil(t/256)],[`reduce_cell_gas`,S],[`transport_parcels`,n],...f?[[`apply_parcel_drag_to_gas`,Math.ceil(t/64)]]:[],[`deposit_into_carriers`,Math.ceil(t/64)],[`deposit_into_sinks`,1],[`retire_deposited`,Math.ceil(n/64)]];for(let[e,t]of a){let n=r.beginComputePass({label:`ulg-exact-parcel-transport-${e}`});n.setPipeline(ne[e].pipeline),n.setBindGroup(0,ie),n.dispatchWorkgroups(t),n.end()}},destroy(){k(T,{allowPool:ae}),k(D,{allowPool:ae}),k(O,{allowPool:ae}),re?.destroy()}})}const $e=new WeakMap;function et({device:e,particleCount:t,stateBuffer:n,thermoBuffer:r,energy:i,thermalMaterialTable:a}){if(!a?.segments||!Number.isInteger(a.segmentCount))throw TypeError(`Ledger parcel caloric refresh requires the current thermal table`);let o=ee(e,{cacheKey:`ulg-ledger-parcel-caloric.v1`,label:`ulg-ledger-parcel-caloric`,code:`
    struct Params { particle_count:u32, segment_count:u32, error_offset:u32, pad:u32 };
    @group(0) @binding(0) var<uniform> params:Params;
    @group(0) @binding(1) var<storage,read> state:array<vec4<f32>>;
    @group(0) @binding(2) var<storage,read_write> thermo:array<vec4<f32>>;
    @group(0) @binding(3) var<storage,read> segments:array<vec4<f32>>;
    @group(0) @binding(4) var<storage,read_write> ledger:array<atomic<u32>>;
    fn finite(v:f32)->bool{return (bitcast<u32>(v)&0x7f800000u)!=0x7f800000u;}
    fn finite4(v:vec4<f32>)->bool{return finite(v.x)&&finite(v.y)&&finite(v.z)&&finite(v.w);}
    fn integer(v:f32)->bool{return finite(v)&&v>=0.0&&v==floor(v);}
    ${Pe}
    @compute @workgroup_size(64) fn refresh(@builtin(global_invocation_id) id:vec3<u32>){
      let i=id.x;if(i>=params.particle_count || state[2u*i].w<=0.0){return;}
      let t=thermo[3u*i];var has_caloric=false;
      for(var r=0u;r<params.segment_count;r++){
        let a=segments[3u*r];if(a.x==t.x && (a.y==3.0||a.y==4.0||a.y==5.0)){has_caloric=true;}
      }
      if(!has_caloric){return;}
      let temperature=phase_temperature(t.x,state[2u*i+1u].w,t.y);
      if(!(temperature>0.0)){atomicOr(&ledger[params.error_offset],${z.OUTSIDE_DOMAIN}u);return;}
      thermo[3u*i]=vec4<f32>(t.xy,temperature,t.w);
    }`,entryPoint:`refresh`,bindings:[`uniform`,`read-only-storage`,`storage`,`read-only-storage`,`storage`].map((e,t)=>N(t,e))}),s=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,c=[],l=(t,n,r,i=!1)=>{let a=Math.max(16,n.byteLength),o=r|GPUBufferUsage.COPY_DST,l=s&&i?I(M(e,{bucketKey:t,label:t,size:a,usage:o}),e,{bucketKey:t,size:a,usage:o}):e.createBuffer({label:t,size:a,usage:o});return c.push(l),e.queue.writeBuffer(l,0,n),l},u=!1;try{let d=l(`ulg-ledger-parcel-caloric-params`,new Uint32Array([t,a.segmentCount,2*t*i.format.wordCount,0]),GPUBufferUsage.UNIFORM,!0),f;if(s&&a.segments?.byteLength>0){let t=T(e),n=$e.get(t);n||(n=new WeakMap,$e.set(t,n)),f=n.get(a.segments),f||(f=e.createBuffer({label:`ulg-ledger-parcel-caloric-segments`,size:Math.max(16,a.segments.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(f,0,a.segments),n.set(a.segments,f))}else f=l(`ulg-ledger-parcel-caloric-segments`,a.segments,GPUBufferUsage.STORAGE);let p=A(e,{layout:o.bindGroupLayout,entries:[d,n,r,f,i.energyBuffer].map((e,t)=>({binding:t,resource:{buffer:e}}))});return{encode(e){u=!0;let n=e.beginComputePass({label:`ulg-ledger-parcel-caloric`});n.setPipeline(o.pipeline),n.setBindGroup(0,p),n.dispatchWorkgroups(Math.ceil(t/64)),n.end()},destroy(){for(let e of c)k(e,{allowPool:u})}}}catch(e){for(let e of c)k(e,{allowPool:!1});throw e}}var tt=e({prepareSphLedgerParcelStagesWebGpu:()=>nt,runSphLedgerParcelStagesWebGpu:()=>rt});function nt({device:e,parcels:t,particleCount:n,dtSeconds:r,stateBuffer:i,thermoBuffer:a,mechanicsBuffer:o,massRead:s,energy:c,thermalMaterialTable:l}={}){if(!t?.count||!(r>0)||!s?.buffer||!c?.energyBuffer||s.rowCount!==n||c.rowCount!==n)throw TypeError(`Ledger parcel stages require the parcel family and complete carrier records`);let u=t.boxDimensionsM,d=t.cellsPerAxis;if(!u.every(e=>Math.abs(e-u[0])<=1e-9*u[0]))throw TypeError(`Ledger parcel stages require cubic gas cells (a cubic box)`);let f=u[0]/d,p=[d,d,d],m={offset:s.byteOffset,size:s.byteLength},h=Je({device:e,gasCount:n,parcelCount:t.count,dims:p,origin:[0,0,0],cellSizeM:f,vaporMaterialId:t.vaporMaterialId,pressurePa:t.pressurePa,waterReferenceU0:t.waterReferenceU0,gasStateBuffer:i,gasThermoBuffer:a,gasMassBuffer:s.buffer,gasMassRange:m,gasEnergyBuffer:c.energyBuffer,parcelBuffer:t.paramsBuffer,parcelLedgerBuffer:t.ledgerBuffer,gasMechanicsBuffer:o}),g=null,_=null;try{return g=Qe({device:e,carrierCount:n,parcelCount:t.count,dims:p,origin:[0,0,0],cellSizeM:f,boxM:u,waterMaterialId:t.vaporMaterialId,carrierStateBuffer:i,carrierThermoBuffer:a,carrierMassBuffer:s.buffer,carrierMassRange:m,carrierEnergyBuffer:c.energyBuffer,parcelBuffer:t.paramsBuffer,parcelLedgerBuffer:t.ledgerBuffer,sinkBuffer:t.sinkBuffer,carrierMechanicsBuffer:o}),_=et({device:e,particleCount:n,stateBuffer:i,thermoBuffer:a,energy:c,thermalMaterialTable:l}),Object.freeze({targetBuffer:g.targetBuffer,encode(e){h.encode(e,r),g.encode(e,r),_.encode(e)},destroy(){for(let e of[h,g,_])e?.destroy()}})}catch(e){for(let e of[h,g,_])e?.destroy();throw e}}async function rt(e){let t=nt(e);try{let n=e.device.createCommandEncoder({label:`ulg-ledger-parcel-stages`});t.encode(n),e.device.queue.submit([n.finish()])}finally{P(e.device,t.destroy)}return!0}const it=new WeakMap,at=new WeakSet,ot=F({producerFamily:`ledger-parcel-candidate-scratch`});function st(e){if(e==null)return{};if(!at.has(e))throw TypeError(`Unknown ledger parcel candidate`);return e}function ct(e,t){let n=it.get(t);if(!n||n.result!==e)throw TypeError(`Unknown ledger parcel source capture`);return n.validate(),n}async function lt(e){let{device:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i,mlsMpmParticleUpload:a,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,thermalMaterialTable:l,dtSeconds:u,exactLedger:p,readbackMode:m,postMechanicsSourceCapture:g}=e;if(!g||it.has(g)||m!==`no-full-readback`||!f(p?.sourceRead,{device:t,sourceSphUpload:i}))throw TypeError(`Parcel candidate requires a fresh captured original resident source`);let _=p.refinementResult?Ge(p.refinementResult,p.refinementCapture):C(p.phaseResult,p.phaseCapture),v=_.exactLedgerRefinement??_.exactLedgerPhase;if(!v||_.inputs.device!==t||_.inputs.sphParticleState!==n||_.inputs.mlsMpmParticleState!==r||(_.sourcePhaseSeal??_).sourceParticleRead!==p.sourceRead||_.output.stateBuffer!==o||_.output.thermoBuffer!==s||_.output.mechanicsBuffer!==c)throw TypeError(`Parcel candidate requires its genuine current phase/refinement successor`);let y=h(i);if(!y)throw TypeError(`Parcel candidate has no original parcel owner`);let b=y.parcels,x=n.particleCount,S=typeof globalThis.GPUDevice==`function`&&t instanceof globalThis.GPUDevice,T={},E=[],O=[],j=(e,n)=>{let r=ne(S?I(M(t,{bucketKey:e,label:e,size:n,usage:140}),t,{bucketKey:e,size:n,usage:140}):t.createBuffer({label:e,size:n,usage:140}),t);return O.push(r),r},P,F,te,re=!1,ie=!1,ae=!1,L=()=>{if(ae)return!1;ae=!0;for(let e of E)k(e);return!0};it.set(g,null);try{P=ue({device:t,sourceRead:v.carrierMassRead});let e=j(`ulg-parcel-candidate-energy`,v.exactEnergy.energyBuffer.size),f=Object.freeze({...v.exactEnergy,energyBuffer:e}),m=t.createCommandEncoder({label:`ulg-parcel-candidate`});for(let[e,t]of Object.entries({stateBuffer:o,thermoBuffer:s,mechanicsBuffer:c}))T[e]=j(`ulg-parcel-candidate-${e}`,t.size),m.copyBufferToBuffer(t,0,T[e],0,t.size);let h={};for(let e of[`paramsBuffer`,`ledgerBuffer`,`sinkBuffer`])h[e]=j(`ulg-parcel-candidate-${e}`,b[e].size),E.push(h[e]),m.copyBufferToBuffer(b[e],0,h[e],0,h[e].size);let{destroy:C,...O}=b,M=Object.freeze({...O,...h});m.copyBufferToBuffer(v.carrierMassRead.buffer,v.carrierMassRead.byteOffset,P.buffer,0,P.buffer.size),m.copyBufferToBuffer(v.exactEnergy.energyBuffer,0,e,0,e.size);let I=j(`ulg-parcel-candidate-validation`,32);S&&m.clearBuffer(I),te=nt({device:t,parcels:M,particleCount:x,dtSeconds:u,...T,massRead:{...v.carrierMassRead,buffer:P.buffer,byteOffset:0},energy:f,thermalMaterialTable:l}),te.encode(m);let ne=ee(t,{code:`
@group(0) @binding(0) var<storage,read> params:array<f32>;
@group(0) @binding(1) var<storage,read> ledger:array<u32>;
@group(0) @binding(2) var<storage,read> targets:array<u32>;
@group(0) @binding(3) var<storage,read> energy:array<u32>;
@group(0) @binding(4) var<storage,read_write> receipt:array<atomic<u32>>;
@compute @workgroup_size(64) fn check(@builtin(global_invocation_id) id:vec3<u32>) {
  let p=id.x;
  if(p==0u) {
    atomicStore(&receipt[0],0x50435231u);atomicStore(&receipt[1],1u);
    atomicOr(&receipt[2],energy[${x*2*f.format.wordCount}u]);
    atomicStore(&receipt[3],${M.count}u);atomicStore(&receipt[7],1u);
  }
  if(p>=${M.count}u) {return;}
  let base=p*8u;var inventory=0u;
  for(var w=0u;w<${3*f.format.wordCount}u;w++) {inventory|=ledger[p*${3*f.format.wordCount}u+w];}
  for(var w=0u;w<8u;w++) {
    if(!(abs(params[base+w])<=3.402823e38)) {atomicOr(&receipt[2],1u);}
  }
  if(params[base+3u]<1.0 || params[base+4u]<=0.0 || params[base+5u]<0.0
    || params[base+6u]<0.0 || params[base+7u]<0.0) {atomicOr(&receipt[2],2u);}
  let destination=targets[p];
  if(destination==0xffffffffu) {if(inventory!=0u) {atomicAdd(&receipt[4],1u);}}
  else {
    if(destination==0xfffffffeu) {atomicAdd(&receipt[6],1u);}
    else if(destination<${x}u) {atomicAdd(&receipt[5],1u);}
    else {atomicOr(&receipt[2],4u);}
    if(inventory!=0u || params[base+7u]!=0.0) {atomicOr(&receipt[2],8u);}
  }
}`,entryPoint:`check`,cacheKey:`ulg-parcel-candidate-validation-v1-${x}-${M.count}`,label:`ulg-parcel-candidate-validation`,bindings:[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`].map((e,t)=>N(t,e))}),oe=A(t,{layout:ne.bindGroupLayout,entries:[M.paramsBuffer,M.ledgerBuffer,te.targetBuffer,e,I].map((e,t)=>({binding:t,resource:{buffer:e}}))}),se=m.beginComputePass();se.setPipeline(ne.pipeline),se.setBindGroup(0,oe),se.dispatchWorkgroups(Math.ceil(M.count/64)),se.end(),_.validate(),D(ot,t,[m.finish()],{producerOutput:te,cleanup:te.destroy});let R=P.commit();F=de({family:R,device:t}),B(R),d(p.sourceRead,[T.stateBuffer,T.thermoBuffer],{mechanicsBuffers:[T.mechanicsBuffer]});let ce=new Set([`state`,`thermo`,`mechanics`]),z=!1,fe=()=>{z||(z=!0,k(I))},pe=(e={})=>{for(let t of[...ce])e[t]&&(k(T[`${t}Buffer`]),ce.delete(t));return ce.size||fe(),!0},me={schema:`peercompute.ulg.sph-ledger-parcel-candidate.v1`,status:`ledger-parcel-awaiting-constitutive-refresh`,backend:`webgpu`,particleCount:x,...T,validationBuffer:I,parcels:M,exactEnergy:f,carrierMassRead:F,ownsStateBuffer:!0,ownsThermoBuffer:!0,ownsMechanicsBuffer:!0,stateBufferByteLength:T.stateBuffer.size,thermoBufferByteLength:T.thermoBuffer.size,mechanicsBufferByteLength:T.mechanicsBuffer.size,fullParticleReadbackFree:!0,fullParticleReadbackPerformed:!1,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0,destroyOutputParticleBufferComponents:pe,destroyOutputParticleBuffers(){return pe({state:!0,thermo:!0,mechanics:!0})}},he=Object.freeze({carrierMassRead:F,exactEnergy:f,originalParcels:b,parcels:M,validationBuffer:I,transferParcels(){if(ie||ae)throw Error(`Parcel successor already adopted or retired`);return ie=!0,Object.freeze({parcels:M,destroy:L})},transferExactEnergy(){if(re)throw Error(`Parcel energy already adopted`);re=!0}}),ge=w(me,{device:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i,mlsMpmParticleUpload:a,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,thermalMaterialTable:l,dtSeconds:u,exactLedger:p},{onLastRelease(){le(F,{deferInBurst:!0}).then(()=>{re||k(e),ie||L(),fe(),y.release()}).catch(()=>{})}});return it.set(g,Object.freeze({...ge,sourcePredecessorSeal:_,exactLedgerParcels:he,validate(){if(ge.validate(),me.validationBuffer!==I||me.parcels!==M||me.exactEnergy!==f||me.carrierMassRead!==F)throw TypeError(`Parcel output identity replaced`);return!0}})),at.add(me),me}catch(e){te?.destroy(),F?await le(F):P?.abandon();for(let e of O)k(e,{allowPool:!1});throw y.release(),e}}var ut=e({MLS_MPM_POST_MECHANICS_CLOSURE_STAGE_ORDER:()=>vt,ULG_MLS_MPM_POST_MECHANICS_CLOSURE_SCHEMA:()=>gt,ULG_MLS_MPM_TERMINAL_PARTICLE_FAMILY_SCHEMA:()=>_t,abandonMlsMpmPostMechanicsCondensate:()=>jn,acquireMlsMpmPostMechanicsExactGasRead:()=>Kt,acquireMlsMpmPostMechanicsGasSourceRead:()=>Ut,claimMlsMpmChainPrivateContinuation:()=>kn,claimMlsMpmPostMechanicsContinuation:()=>On,destroyReactionOutputAfterFailedMechanicsRefresh:()=>pn,forkMlsMpmPostMechanicsExactGasRead:()=>Jt,hasMlsMpmPostMechanicsBurstBlockedCleanup:()=>In,isMlsMpmTerminalParticleFamily:()=>fn,isPostMechanicsAuthorityBurstBlockedCleanup:()=>Fn,phaseCarrierPlanReady:()=>en,reactionOutputComponentMutations:()=>ln,reactionOutputMutatesParticles:()=>un,releaseMlsMpmPostMechanicsExactGasRead:()=>Yt,releaseMlsMpmPostMechanicsExactMassCapture:()=>Rt,releaseMlsMpmPostMechanicsGasSourceReadAfterQueue:()=>Xt,residentProductMassFromReactionStep:()=>an,resolveMlsMpmChainClosureAdmission:()=>It,resolveMlsMpmChainPrivateExactMassContinuation:()=>Q,resolveMlsMpmChainPrivateSource:()=>Mt,resolveMlsMpmPostMechanicsContinuation:()=>bn,resolveMlsMpmPostMechanicsExactGasRead:()=>qt,resolveMlsMpmPostMechanicsExactMassContinuation:()=>At,resolveMlsMpmPostMechanicsGasSourceRead:()=>Wt,retainedG2pOutputBuffers:()=>tn,retainedMechanicsRefreshOutputBuffers:()=>sn,retainedReactionOutputBuffers:()=>on,retainedSchroederFarForceDeltaFusionOutputBuffers:()=>nn,retainedThermalOutputBuffers:()=>rn,retireMlsMpmPostMechanicsClosureOutputsAfter:()=>Ln,runMlsMpmPostMechanicsClosureWebGpu:()=>Rn,selectMlsMpmTerminalParticleFamily:()=>dn,transferMlsMpmChainPrivatePhysicalFamilies:()=>Pt,validateMlsMpmChainPrivateContinuationClaim:()=>Nn,validateMlsMpmChainPrivateRetirement:()=>Nt,validateMlsMpmPostMechanicsContinuationClaim:()=>Mn});const dt=Ne(()=>import(`./sphThermalGpuKernel-BBKWpMdX.js`).then(e=>e.u)),ft=Ne(()=>import(`./ulgRuntime.worker-D2k99yf6.js`).then(e=>e.d)),pt=Ne(()=>import(`./sphMlsMpmGpuStep-LatwsCGh.js`).then(e=>e.d));async function mt(e){return(await dt()).runSphThermalStepWebGpu(e)}async function ht(e){return(await ft()).runSphReactionStepWebGpu(e)}const gt=`peercompute.ulg.mls-mpm-post-mechanics-closure.v1`,_t=`peercompute.ulg.mls-mpm-terminal-particle-family.v0`,vt=Object.freeze([`schroeder-far-force-delta-fusion`,`thermal-phase`,`reaction-discovery`,`reaction-product`,`phase-carrier-transfer-v2`,`mechanics-constitutive-refresh`]),yt=Object.freeze(vt.flatMap(e=>e===`phase-carrier-transfer-v2`?[`pending-condensate-extraction`,e]:[e])),bt=`no-full-readback`,xt=`post-mechanics-phase-slot-retirement`,St=F({producerFamily:xt}),X=Object.freeze([`state`,`thermo`,`mechanics`]),Ct=new WeakMap,wt=new WeakSet,Tt=new WeakMap,Et=new WeakMap,Dt=Object.freeze([`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`]);function Z(e){return $(e,`ERR_MLS_MPM_POST_MECHANICS_GAS_SOURCE`)}function Ot(e){let t=e.exactMassCapture;if(!t||t.released)throw TypeError(`Closure has no live exact inventory capture`);t.g2p.validate();for(let e of t.seals)e.validate();let[n]=t.seals,r=t.stageNames.includes(`reactionStep`)?t.seals[1]:null,i=t.seals[t.stageNames.indexOf(`phaseCarrierTransfer`)]??null,a=t.seals.at(-1),o=t.seals[t.stageNames.indexOf(`phaseSlotRefinement`)]??null,s=t.seals[t.stageNames.indexOf(`ledgerParcels`)]??null,c=s??o??i??r??n,l=t.exchange?.sourceContinuation??e.continuation;if(!i&&!r&&n.exactThermal&&a.exactMechanics?.source!==n.exactThermal)throw TypeError(`Mechanics refresh must evolve the retained thermal quantities before publication`);let u=[`thermalStep`,...r?[`reactionStep`]:[],...i?[`phaseCarrierTransfer`]:[],...o?[`phaseSlotRefinement`]:[],...s?[`ledgerParcels`]:[],`mechanicsRefresh`].join(`,`);if(t.stageNames.join(`,`)!==u||n.inputs.sourceStateBuffer!==t.g2p.stateBuffer||n.inputs.sourceThermoBuffer!==t.g2p.thermoBuffer||a.inputs.sourceStateBuffer!==c.output.stateBuffer||a.inputs.sourceThermoBuffer!==c.output.thermoBuffer||a.inputs.sourceMechanicsBuffer!==(s?.output.mechanicsBuffer??o?.output.mechanicsBuffer??i?.output.mechanicsBuffer??r?.output.mechanicsBuffer??t.g2p.mechanicsBuffer)||e.closure.continuation!==e.continuation||l.stateBuffer!==c.output.stateBuffer||l.thermoBuffer!==c.output.thermoBuffer||l.mechanicsBuffer!==a.output.mechanicsBuffer||!r&&!t.g2p.history&&l.residentProductMass!=null&&!(n.exactEnergy&&!n.exactThermal))throw TypeError(`Exact inventory requires its genuine G2P/thermal/reaction/refresh chain`);if(o&&(!i?.exactLedgerPhase||!o.exactLedgerRefinement||o.sourcePhaseSeal!==i||o.inputs.sourceStateBuffer!==i.output.stateBuffer||o.inputs.sourceThermoBuffer!==i.output.thermoBuffer||o.inputs.sourceMechanicsBuffer!==i.output.mechanicsBuffer||o.exactLedgerRefinement.carrierMassRead.rowCount!==t.g2p.particleCount))throw TypeError(`Refinement continuation lost its original phase ledger or aligned successor`);if(s&&(!s.exactLedgerParcels||s.sourcePredecessorSeal!==(o??i)||s.inputs.sourceStateBuffer!==(o??i)?.output.stateBuffer||s.inputs.sourceThermoBuffer!==(o??i)?.output.thermoBuffer||s.inputs.sourceMechanicsBuffer!==(o??i)?.output.mechanicsBuffer))throw TypeError(`Parcel continuation lost its genuine predecessor and successor inventory`);let d=r?.exactLedgerReaction??null;if(i?.exactLedgerPhase){let e=d?r:n;if(r&&!d||!n.exactEnergy||n.exactThermal||a.exactMechanics||i.inputs.sourceStateBuffer!==e.output.stateBuffer||i.inputs.sourceThermoBuffer!==e.output.thermoBuffer||i.inputs.sourceMechanicsBuffer!==(d?r.output.mechanicsBuffer:t.g2p.mechanicsBuffer)||i.exactLedgerPhase.carrierMassRead?.rowCount!==t.g2p.particleCount)throw TypeError(`Ledger phase continuation lost its thermal energy record or aligned mass successor`)}else if(i){let e=r??n;if(!i.exactPhase||i.exactPhase.source!==(r?.exactReaction??n.exactThermal??n)||i.inputs.sourceStateBuffer!==e.output.stateBuffer||i.inputs.sourceThermoBuffer!==e.output.thermoBuffer||i.inputs.sourceMechanicsBuffer!==(r?.output.mechanicsBuffer??t.g2p.mechanicsBuffer)||a.exactMechanics?.source!==i.exactPhase||i.exactPhase.carrierMassRead?.rowCount!==t.g2p.particleCount||a.exactMechanics.quantityLayout.rowCount!==t.g2p.particleCount)throw TypeError(`Exact phase continuation lost its original source or aligned mass/quantity successor`)}if(t.g2p.history){if(!t.motionValidate||!t.mergeValidate||l.inputResidentProductMass!==t.motionHistory||l.residentProductMass!==t.history)throw TypeError(`Exact continuation must publish the updated original G2P history`);t.motionValidate(),t.mergeValidate()}if(d){if(r.inputs.sourceStateBuffer!==n.output.stateBuffer||r.inputs.sourceThermoBuffer!==n.output.thermoBuffer||r.inputs.sourceMechanicsBuffer!==t.g2p.mechanicsBuffer||!n.exactEnergy||n.exactThermal||a.exactMechanics||d.carrierMassRead?.rowCount!==t.g2p.particleCount)throw TypeError(`Ledger reaction continuation lost its thermal energy record or aligned mass successor`)}else if(r){if(r.inputs.sourceStateBuffer!==n.output.stateBuffer||r.inputs.sourceThermoBuffer!==n.output.thermoBuffer||r.inputs.sourceMechanicsBuffer!==t.g2p.mechanicsBuffer||!r.exactReaction||!i&&a.exactMechanics?.source!==r.exactReaction||a.exactMechanics.quantityLayout.rowCount!==t.g2p.particleCount||r.exactReaction.carrierMassRead.rowCount!==t.g2p.particleCount||!t.mergeValidate||l.residentProductMass!==t.history)throw TypeError(`Exact reaction continuation lost its carrier quantities or separate product history`);t.mergeValidate()}return t.exchange?.validate(e),t}function kt(e){let t=e?.seals?.[e.stageNames.indexOf(`reactionStep`)];return t?.exactLedgerReaction?Object.freeze({exactEnergy:t.exactLedgerReaction.exactEnergy,exactLedgerReaction:t.exactLedgerReaction,output:t.output,validate:()=>t.validate()}):null}function At(e,t,n){let r=wn(e);if(!Mn(e,t,{nextParticleUploads:n}))throw TypeError(`Exact inventory requires the original claimed continuation`);return jt(r)}function jt(e){let t=Ot(e),n=t.exchange?.refreshSeal??t.seals.at(-1),r=t.seals[t.stageNames.indexOf(`phaseCarrierTransfer`)]??null,i=t.seals[0],a=r?.exactLedgerPhase??null,o=t.seals[t.stageNames.indexOf(`reactionStep`)]?.exactLedgerReaction??null,s=!!i?.exactEnergy&&!r&&!t.exchange&&!t.stageNames.includes(`reactionStep`),c=t.seals[t.stageNames.indexOf(`phaseSlotRefinement`)]?.exactLedgerRefinement??null,l=t.seals[t.stageNames.indexOf(`ledgerParcels`)]?.exactLedgerParcels,u=l??c??a??(r?null:o),d=u&&!t.exchange?u:s?i:null;return Object.freeze({sourceRead:t.g2p.sourceRead,...e.chainCapture&&a&&t.g2p.sourceRead.residualMechanicsSource?.phaseLayout?{residualPhasePlan:t.g2p.sourceRead.residualMechanicsSource.phaseLayout.plan,residualPhaseValidationBuffer:r.phaseValidationBuffer}:{},...d?{exactEnergy:d.exactEnergy,transferExactEnergy:d.transferExactEnergy}:{},...u?{carrierMassRead:t.exchange?.massRead??u.carrierMassRead}:{},...l?{parcels:l.parcels,transferParcels:l.transferParcels}:{},...e.chainCapture?{residentClock:e.chainCapture.finalization.clock,transferResidentClock:e.chainCapture.finalization.transferClock,residentProductMass:e.continuation.residentProductMass??null}:{},...e.chainCapture?.wallRecord?{finiteWall:i.exactFiniteWall,transferFiniteWall:i.transferExactFiniteWall}:{},...e.chainCapture&&o?.lineageRecord?{reactionLineage:o.lineageRecord,transferReactionLineage:o.transferLineage}:{},...e.chainCapture?.finalization.residualHistory?{residualHistory:e.chainCapture.finalization.residualHistory,transferResidualHistory:e.chainCapture.finalization.transferResidualHistory}:{},sourceSphUpload:t.g2p.sourceSphUpload??t.g2p.sourceRead.sourceSphUpload,sourceMlsUpload:t.g2p.sourceMlsUpload,transaction:e.transaction,generation:e.generation,...n.exactMechanics?{carrierMassRead:t.exchange?.massRead??r?.exactPhase.carrierMassRead??(t.stageNames.includes(`reactionStep`)?t.seals[1].exactReaction.carrierMassRead:t.g2p.sourceRead.read),exactQuantities:n.exactMechanics,transferExactQuantities:n.transferExactQuantities}:{}})}function Mt(e){let t=wn(e);It(e);let n=Ot(t);if(t.retirementMode||t.continuation.productMassMergeRequired)throw TypeError(`Private chain requires its completed history merge`);return Object.freeze({device:t.device,sphParticleUpload:n.g2p.sourceRead.sourceSphUpload,mlsMpmParticleUpload:n.g2p.sourceMlsUpload,sphParticleState:n.seals[0].inputs.sphParticleState,mlsMpmParticleState:n.seals.at(-1).inputs.mlsMpmParticleState,clock:t.chainCapture.finalization.clock,residentProductMass:t.continuation.residentProductMass??null,particleFamily:Object.freeze({stateBuffer:t.continuation.stateBuffer,thermoBuffer:t.continuation.thermoBuffer,mechanicsBuffer:t.continuation.mechanicsBuffer,particleCount:n.g2p.particleCount,phaseSlotRefinementSelected:!!e.phaseSlotRefinementStep,phaseCarrierFamilySelected:!!e.phaseCarrierTransferStep,thermoSource:`private-chain-closure`,schroederParticleStorageSelected:!1})})}function Q(e,t,n){if(!Nn(e,t,{nextParticleUploads:n}))throw TypeError(`Private chain requires its original private continuation claim`);return jt(wn(e))}function Nt(e,t,n){if(!Nn(e,t,{nextParticleUploads:n}))return!1;let r=wn(e).retirementReceipt;return r?.claimReceipt===t&&r.abandoned===!1}function Pt(e,t,n){if(!Nn(e,t,{nextParticleUploads:n}))throw TypeError(`Private physical handover requires its original continuation claim`);let r=wn(e);if(r.retirementMode||r.privatePhysicalFamilies)throw TypeError(`Private physical families were already transferred or retired`);let i=new Set([t.stateBuffer,t.thermoBuffer,t.mechanicsBuffer]),a=new Set(r.ownedFamilies.filter(e=>e.managedBuffers.some(e=>i.has(e)))),o=new Set([...a].flatMap(e=>e.managedBuffers)),s=new Set,c=null,l=Object.freeze({buffers:o,retire(){return c??=(async()=>{for(let e of a){if(s.has(e))continue;let t=e.output.queueOrderedRetainedOutputFinalConsumerCapability,n=t?{queueOrderedFinalConsumer:t}:void 0,r;if(e.externallyPreservedBuffers.length){if(typeof e.destroyOutputParticleBufferComponents!=`function`)throw TypeError(`Private ${e.stage} cannot retire an external alias`);r=await e.destroyOutputParticleBufferComponents.call(e.output,Object.fromEntries(e.managedComponents.map(({component:e})=>[e,!0])),n)}else r=await e.destroyOutputParticleBuffers.call(e.output,n);if(r===!1)throw Error(`Private ${e.stage} family did not confirm retirement`);s.add(e)}return!0})().catch(e=>{throw c=null,e}),c}});return r.privatePhysicalFamilies={families:a,transfer:l},l}function Ft(e){if(!e||e.released)return!1;if(e.released=!0,e.ownsSeals)for(let t of e.seals)t.release();return e.producer.release(),e.finalization?.destroy(),!0}function It(e){let t=wn(e),n=t.chainCapture;if(!n||n.released||e.continuation!==t.continuation||e.chainAdmissionControlBuffer!==n.finalization.controlBuffer)throw TypeError(`Chain admission requires the original live closure`);n.producer.validate();for(let e of n.seals)e.validate();return Object.freeze({controlBuffer:n.finalization.controlBuffer,stateBuffer:t.continuation.stateBuffer,thermoBuffer:t.continuation.thermoBuffer,mechanicsBuffer:t.continuation.mechanicsBuffer,exactQuantities:t.exactMassCapture?.seals.at(-1)?.exactMechanics??null,exactEnergy:n.energy??null,carrierMassRead:n.massRead??null,parcelRecord:n.parcelRecord??null,wallRecord:n.wallRecord??null,lineageRecord:n.lineageRecord??null,clock:n.finalization.clock,transaction:t.transaction,generation:t.generation})}function Lt(e){if(!e||e.released)return!1;e.released=!0;for(let t of e.seals)t.release();return e.mergeRelease?.(),e.exchange?.release(),e.motionHistory&&e.motionHistory!==e.history&&e.motionHistory.destroyResidentProductMassBuffers(),e.g2p?.release(),!0}function Rt(e){let t=wn(e);if(t.exchangeOperation||t.gasSourceCapture?.activeReads>0)throw Z(`Current gas reads or exchange still pin the exact stage quantities`);return Lt(t.exactMassCapture)}async function zt(e,t){let n=e.createBuffer({label:`ulg-vapor-refresh-acceptance`,size:4,usage:9}),r=!1,i=null,a=!1;try{let o=e.createCommandEncoder();o.copyBufferToBuffer(t,0,n,0,4),r=!0,e.queue.submit([o.finish()]),i=j(e,()=>{}),await Promise.race([n.mapAsync(1),i.then(e=>{if(!e)throw Error(`Device lost during exchange mechanics acceptance`);return new Promise(()=>{})})]),a=!0;let s=new Uint32Array(n.getMappedRange())[0];if(n.unmap(),a=!1,!await i)throw Error(`Exchange mechanics completion was not confirmed`);return s}finally{r&&await(i??j(e,()=>{})),a&&n.unmap(),n.destroy()}}async function Bt(e,t,n,r){let i=wn(e),a=i.device;if(!t||Object.getPrototypeOf(t)!==Object.prototype||Reflect.ownKeys(t).some(e=>![`caloricAuthority`,`surfaceModels`,`edges`,`pressureWorkMode`,`rateModels`,`rateIntegration`,`rateSubsteps`,`transportPacketMode`].includes(e)))throw TypeError(`Vapor exchange requires explicit caloricAuthority, surfaceModels and prescribed edges`);let o=Object.fromEntries([`caloricAuthority`,`surfaceModels`,`edges`].map(e=>{let n=Object.getOwnPropertyDescriptor(t,e);if(!n||!Object.hasOwn(n,`value`))throw TypeError(`Vapor exchange inputs must be own data`);return[e,n.value]})),s=Object.getOwnPropertyDescriptor(t,`pressureWorkMode`);if(s&&!Object.hasOwn(s,`value`))throw TypeError(`Pressure-work mode must be own data`);o.pressureWorkMode=s?s.value:`prescribed`;let c=Object.getOwnPropertyDescriptor(t,`rateModels`);if(c&&!Object.hasOwn(c,`value`))throw TypeError(`Rate models must be own data`);c&&(o.rateModels=c.value);let l=Object.getOwnPropertyDescriptor(t,`rateIntegration`);if(l&&!Object.hasOwn(l,`value`))throw TypeError(`Rate integration must be own data`);l&&(o.rateIntegration=l.value);let u=Object.getOwnPropertyDescriptor(t,`rateSubsteps`);if(u&&!Object.hasOwn(u,`value`))throw TypeError(`Rate substeps must be own data`);u&&(o.rateSubsteps=u.value);let f=Object.getOwnPropertyDescriptor(t,`transportPacketMode`);if(f&&!Object.hasOwn(f,`value`))throw TypeError(`Transport packet mode must be own data`);if(f&&(o.transportPacketMode=f.value),i.exchangeOperation||i.claimReceipt||i.retirementMode||i.aerosolCondensateTransition||!i.exactMassCapture||!i.gasSourceCapture||i.gasSourceCapture.readIssued)throw TypeError(`Vapor exchange requires one unused original exact current closure`);let p=Ot(i),m=i.continuation,h=Object.freeze({});i.exchangeOperation=h;let g={sourceContinuation:m,state:null,thermo:null,history:null,mass:null,massRead:null,refresh:null,refreshSeal:null,transition:null,producerRead:null,cleanupCompletion:null},_=null,v=null,b,x,C,w,T,E=null,D=null,O=!1,k=!1,A=()=>{if(i.exchangeOperation!==h||i.continuation!==m||e.continuation!==m||i.claimReceipt||i.retirementMode)throw TypeError(`Original closure changed during vapor exchange`);Ot(i)},ee=async()=>{if(_){if(await b.releaseSphPostMechanicsGasStateAfterQueue(_,{device:a})!==!0&&(await new Promise(e=>a.lost.then(e,()=>{})),await b.releaseSphPostMechanicsGasStateAfterQueue(_,{device:a})!==!0))throw Error(`Current gas source did not retire after confirmed device loss`);_=null}},M=()=>{if(k)return g.cleanupCompletion;k=!0,g.refreshSeal?.release(),g.mass&&C.releaseSphExactMassInventory(g.mass);let e=g.massRead?C.releaseSphExactMassRead(g.massRead):null;return g.producerRead&&x.releaseSphSpatialVaporAerosolProducerRead(g.producerRead),v?.ready&&(D??=x.releaseSphSpatialVaporAerosolExchangeCandidate(v)),g.cleanupCompletion=Promise.all([e,E,D,g.refreshSeal?.sourceCleanupCompletion?.()]).then(async()=>{O&&p.mergeRetire&&!p.mergeRetired&&(await p.mergeRetire(),p.mergeRetired=!0)}),g.cleanupCompletion.catch(()=>{}),g.cleanupCompletion};try{[b,x,C,w]=await Promise.all([import(`./sphPostMechanicsGasStateGpu-ZJRCwVKD.js`),import(`./ulgRuntime.worker-D2k99yf6.js`).then(e=>e.X),import(`./sphExactMassInventoryGpu-DL1j8Wzp.js`).then(e=>e.c),pt()]),A();let t=i.gasSourceCapture.packet;if(await n(`vaporExchangeGasState`,async()=>(_=await b.runSphPostMechanicsGasStateWebGpu({device:a,closure:e,closureExchangeOperation:h,caloricAuthority:o.caloricAuthority,caloricThermalMaterialTable:t.thermalMaterialTable}),_)),A(),await n(`vaporExchangeCandidate`,async()=>(v=await x.runSphSpatialVaporAerosolExchangeCandidate(_.gasEos,{surfaceModels:o.surfaceModels,edges:o.edges,pressureWorkMode:o.pressureWorkMode,...c?{rateModels:o.rateModels}:{},...l?{rateIntegration:o.rateIntegration}:{},...u?{rateSubsteps:o.rateSubsteps}:{},...f?{transportPacketMode:o.transportPacketMode}:{}}),v)),!v.ready){let e=Error(`Prescribed vapor exchange was rejected before closure adoption`);throw e.vaporExchangeReceipt=v.receipt,e}A(),g.producerRead=x.acquireSphSpatialVaporAerosolProducerRead(v,{device:a,closure:e}),T=x.resolveSphSpatialVaporAerosolProducerRead(g.producerRead,{device:a}),g.transition=await _e({device:a,producerRead:g.producerRead}),g.mass=await C.createSphExactMassInventoryFromVaporExchangeWebGpu({device:a,producerRead:g.producerRead}),g.massRead=C.acquireSphExactMassRead({device:a,family:g.mass}),T.sourceHistory&&(g.history=await w.publishResidentProductVaporHistoryWebGpu({device:a,producerRead:g.producerRead,inputResidentProductMass:T.sourceHistory}),E=w.resolveResidentProductVaporHistoryPublication(g.history,{device:a,producerRead:g.producerRead,inputResidentProductMass:T.sourceHistory}).cleanupCompletion);let s=Object.freeze({});if(await n(`vaporExchangeMechanicsRefresh`,async()=>(g.refresh=await S({device:a,exactVaporProducerRead:g.producerRead,sphParticleState:t.sphParticleState,mlsMpmParticleState:t.mlsMpmParticleState,sphParticleUpload:t.originalSphParticleUpload,mlsMpmParticleUpload:t.originalMlsMpmParticleUpload,mechanicsMaterialTable:t.mechanicsMaterialTable,sourceStateBuffer:T.stateBuffer,sourceThermoBuffer:T.thermoBuffer,sourceMechanicsBuffer:T.mechanicsBuffer,postMechanicsSourceCapture:s,retainOutputParticleBuffers:!0,readbackMode:bt}),g.refreshSeal=y(g.refresh,s),g.acceptanceBuffer=g.refresh.authorityValidationBuffer,g.refresh)),g.refreshSeal.validate(),await zt(a,g.acceptanceBuffer)!==0)throw Error(`Vapor exchange mechanics refresh rejected; no endpoint may be adopted`);A(),g.refreshSeal.validate();for(let[e,t]of[[`state`,T.stateBuffer],[`thermo`,T.thermoBuffer]])g[e]=a.createBuffer({label:`ulg-vapor-closure-${e}`,size:t.size,usage:140}),ne(g[e],a);d(T.sourceParticleRead,[g.state,g.thermo,g.refresh.mechanicsBuffer]);let j=a.createCommandEncoder({label:`ulg-vapor-closure-particle-copy`});j.copyBufferToBuffer(T.stateBuffer,0,g.state,0,g.state.size),j.copyBufferToBuffer(T.thermoBuffer,0,g.thermo,0,g.thermo.size),a.queue.submit([j.finish()]),r.merge(_.gasEos,`vapor-exchange-current-gas`),r.merge(g.refresh,`vapor-exchange-mechanics`),r.markUnknown(`vapor-exchange-candidate-and-lifetime-fences`),await ee(),A();let N={state:g.state,thermo:g.thermo,mechanics:g.refresh.mechanicsBuffer},P=Object.freeze({...m,stateBuffer:N.state,thermoBuffer:N.thermo,mechanicsBuffer:N.mechanics,residentProductMass:g.history,componentSources:Object.freeze(Object.fromEntries(X.map(e=>[e,`vapor-aerosol-exchange`]))),componentOwnership:Object.freeze(Object.fromEntries(X.map(e=>[e,`closure-owned-transfer`]))),componentLineage:Object.freeze(Object.fromEntries(X.map(e=>[e,Object.freeze({stage:`vapor-aerosol-exchange`,buffer:N[e],ownedByClosure:!0})])))});g.validate=e=>{if(k||x.resolveSphSpatialVaporAerosolProducerRead(g.producerRead,{device:a})!==T||e.continuation!==P||e.closure.continuation!==P||e.closure.residentProductMass!==g.history||e.aerosolCondensateTransition!==g.transition||g.refreshSeal.exactMechanics.source!==T||g.refreshSeal.inputs.mechanicsMaterialTable!==t.mechanicsMaterialTable||!C.validateSphExactMassRead(g.massRead,{device:a,family:g.mass,format:T.format,expectedGeneration:g.mass.generation,rowCount:t.particleCount}))throw TypeError(`Exact exchange continuation lost its original coupled producer`);g.refreshSeal.validate(),g.history&&w.resolveResidentProductVaporHistoryPublication(g.history,{device:a,producerRead:g.producerRead,inputResidentProductMass:T.sourceHistory})},g.release=M;for(let[e,t]of Object.entries(N))i.ownedBuffers.set(t,[Object.freeze({stage:`vapor-aerosol-exchange`,component:e,buffer:t})]);i.ownedFamilies.push(..._n({mechanicsRefreshStep:g.refresh})),i.aerosolCondensateTransition=g.transition,i.continuation=P,i.residentProductEventBuffer=g.history?.productEventBuffer??null,e.continuation=P,e.residentProductMass=g.history,p.exchange=g,O=!0,e.vaporAerosolExchangeStep=Object.freeze({status:`coupled-exchange-awaiting-outer-publication`,receipt:v.receipt,kineticsAdmitted:!1,exchangeIntervalAdmitted:!1,rateModel:v.rateModel,rateIntervalSeconds:v.rateIntervalSeconds,rateIntegration:v.rateIntegration,rateSubsteps:v.rateSubsteps,transportPacketMode:v.transportPacketMode,fullPhysicsValidation:!1,mechanicsRefresh:g.refresh}),e.executedStageOrder=Object.freeze([...e.executedStageOrder,`current-gas-state`,`vapor-aerosol-exchange`,`exchange-mechanics-refresh`]),Object.assign(e,r.snapshot()),D=x.releaseSphSpatialVaporAerosolExchangeCandidate(v)}catch(e){throw _??=e.retainedGasState??null,await ee(),g.transition&&Se(g.transition),await j(a,()=>{}),await Promise.all([e.exactVaporTransitionCleanupCompletion,e.exactMechanicsRefreshCleanupCompletion,e.exactHistoryPublicationCleanupCompletion]),await M(),g.transition&&await g.transition.cleanupCompletion,g.refresh?.destroyOutputParticleBuffers(),g.history&&await g.history.destroyResidentProductMassBuffers(),g.state?.destroy(),g.thermo?.destroy(),e}finally{i.exchangeOperation===h&&(i.exchangeOperation=null)}}function Vt(e){let t=e.gasSourceCapture;t?.exactCapture&&Ot(e);let n=t?.packet;if(!n||e.closure.continuation!==e.continuation||e.closure.residentProductMass!==n.residentProductMass||e.continuation.residentProductMass!==n.residentProductMass||e.continuation.stateBuffer!==n.stateBuffer||e.continuation.thermoBuffer!==n.thermoBuffer||e.continuation.mechanicsBuffer!==n.mechanicsBuffer)throw Z(`Closure has no unchanged captured current gas source`);for(let e of t.seals)e.validate();t.mergeValidate?.();for(let[e,n]of t.sourceSnapshots)for(let[t,r]of Object.entries(n))if(e[t]!==r)throw Z(`Captured source changed ${t}`);if(n.productCountDescriptor&&!Ee(n.productCountDescriptor,{handle:n.residentProductMass,device:e.device}))throw Z(`Captured full product history was changed or retired`);if(t.aerosolRead&&!be(t.aerosolRead,{device:e.device,family:n.aerosolFamily,expectedGeneration:t.aerosolRead.generation}))throw Z(`Captured aerosol owner read is no longer valid`);return t}function Ht(e){let t=e.gasSourceCapture;if(!(!t||t.pinsReleased)){if(t.pinsReleased=!0,!t.exactCapture){for(let e of t.seals)e.release();t.mergeRelease?.()}t.originalUploadRelease?.(),t.aerosolRead&&we(t.aerosolRead)}}function Ut(e,{device:t,exchangeOperation:n=null}={}){let r=wn(e);if(r.device!==t||r.claimReceipt||r.retirementMode||r.gasSourceCapture?.readIssued||r.exchangeOperation&&r.exchangeOperation!==n)throw Z(`Current closure source cannot be acquired after claim, retirement or a prior read`);let i=r.gasSourceCapture;if(!i)throw Z(`Closure did not capture a current gas source`);i.readIssued=!0,i.activeReads+=1;try{Vt(r);let e=i.aerosolRead?ge(i.aerosolRead,{device:t,family:i.packet.aerosolFamily,expectedGeneration:i.aerosolRead.generation}):null,n=Object.freeze({schema:`peercompute.ulg.post-mechanics-gas-source-read.v0`}),a=Object.freeze({...i.packet,aerosolRead:e});return Tt.set(n,{authority:r,packet:a,aerosolRead:e,released:!1,drained:!1,releasePromise:null,exactChildren:0,exactChildDrain:null}),n}catch(e){throw--i.activeReads,i.readIssued=!1,e}}function Wt(e,{device:t}={}){let n=Tt.get(e);if(!n||n.released||n.authority.device!==t)throw Z(`Unknown, copied, released or wrong-device current closure read`);if(Vt(n.authority),n.aerosolRead&&!be(n.aerosolRead,{device:t,family:n.packet.aerosolFamily,expectedGeneration:n.aerosolRead.generation}))throw Z(`Current closure aerosol read was changed or released`);if(n.released)throw Z(`Current closure read ended during resolution`);return n.packet}function Gt(e,t){let n=Ot(e.authority),r=n.seals.at(-1).exactMechanics,i=Object.freeze({schema:`peercompute.ulg.post-mechanics-exact-gas-read.v1`}),a=Object.freeze({quantities:r,massRead:n.stageNames.includes(`reactionStep`)?n.seals[1].exactReaction.carrierMassRead:n.g2p.sourceRead.read,sourceParticleRead:n.g2p.sourceRead,sourceSphUpload:e.packet.sphParticleUpload,sourceMlsUpload:e.packet.mlsMpmParticleUpload,particleCount:e.packet.particleCount,dtSeconds:e.packet.dtSeconds});return e.exactChildren++,Et.set(i,{parent:e,device:t,value:a,released:!1}),i}function Kt(e,{device:t}={}){Wt(e,{device:t});let n=Tt.get(e);return n.authority.exactMassCapture?Gt(n,t):null}function qt(e,{device:t}={}){let n=Et.get(e);if(!n||n.released||n.device!==t||n.parent.drained)throw Z(`Exact current quantities require the original held closure read`);if(Vt(n.parent.authority),Ot(n.parent.authority).seals.at(-1).exactMechanics!==n.value.quantities)throw Z(`Exact current quantity producer changed`);return n.value}function Jt(e,{device:t}={}){return qt(e,{device:t}),Gt(Et.get(e).parent,t)}function Yt(e){let t=Et.get(e);if(!t)throw Z(`Unknown exact current quantity release`);return t.released?!1:(t.released=!0,t.parent.exactChildren--,t.parent.exactChildren===0&&t.parent.exactChildDrain?.(),!0)}function Xt(e,{device:t}={}){let n=Tt.get(e);if(!n||n.authority.device!==t)throw Z(`Unknown current closure read release`);if(n.releasePromise)return n.releasePromise;n.released=!0;let r;n.releasePromise=new Promise(e=>{r=e});let i=t?.lost?.then?Promise.resolve(t.lost).then(()=>!0,()=>new Promise(()=>{})):new Promise(()=>{}),a;try{a=t.queue?.onSubmittedWorkDone?.()}catch{a=null}let o=a?.then?Promise.resolve(a).then(()=>!0,()=>i):i;return Promise.race([o,i]).then(async()=>{n.exactChildren>0&&await new Promise(e=>{n.exactChildDrain=e}),n.aerosolRead&&we(n.aerosolRead),n.drained=!0,--n.authority.gasSourceCapture.activeReads,r(!0)}),n.releasePromise}function Zt(e){return e?.result||e||null}function Qt(e,t,n){if(!n)return!1;let r=`owns${t[0].toUpperCase()}${t.slice(1)}Buffer`;if(typeof e?.[r]==`boolean`)return e[r];let i=e?.componentOwnership?.[t]??e?.bufferOwnership?.[t];return typeof i==`boolean`?i:!(i===`borrowed`||i===`external`)}function $t(e,t){return Object.fromEntries(t.map(t=>{let n=e?.[`${t}Buffer`]||null;return[`owns${t[0].toUpperCase()}${t.slice(1)}Buffer`,Qt(e,t,n)]}))}function en(e){return e?.status===`phase-lane-capacity-ready`||e?.status===`phase-companion-capacity-ready`}function tn(e){let t=e?.gpuResult||e;return{stateBuffer:t?.stateBuffer||null,mechanicsBuffer:t?.mechanicsBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||0,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,postSeparationThermalBinAuthority:t?.postSeparationThermalBinAuthority||null,...$t(t,[`state`,`mechanics`])}}function nn(e){let t=e?.result||e;return{stateBuffer:t?.stateBuffer||t?.outputStateBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,...$t(t,[`state`])}}function rn(e){let t=e?.result||e;return{stateBuffer:t?.stateBuffer||null,thermoBuffer:t?.thermoBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||0,thermoBufferByteLength:t?.thermoBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,queueOrderedRetainedOutputFinalConsumerCapability:t?.queueOrderedRetainedOutputFinalConsumerCapability??null,...$t(t,[`state`,`thermo`])}}function an(e){let t=e?.result||e;return t?.residentProductMass||ke(t?.reactionSummary||null)}function on(e){let t=e?.result||e,n=an(e);return{stateBuffer:t?.stateBuffer||null,thermoBuffer:t?.thermoBuffer||null,mechanicsBuffer:t?.mechanicsBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||0,thermoBufferByteLength:t?.thermoBufferByteLength||0,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||0,residentProductMass:n,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,queueOrderedRetainedOutputFinalConsumerCapability:t?.queueOrderedRetainedOutputFinalConsumerCapability??null,...$t(t,[`state`,`thermo`,`mechanics`])}}function sn(e){let t=e?.result||e;return{mechanicsBuffer:t?.mechanicsBuffer||null,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,...$t(t,[`mechanics`])}}function cn(e,t=1e-12){let n=Number(e);return Number.isFinite(n)&&Math.abs(n)>t}function ln(e){let t=e?.result||e;if(!t)return Object.freeze({state:!1,thermo:!1,mechanics:!1,any:!1,complete:!1,summarySuppressed:!1});let n={state:!!t.stateBuffer,thermo:!!t.thermoBuffer,mechanics:!!t.mechanicsBuffer};if(!Object.values(n).some(Boolean))return Object.freeze({...n,any:!1,complete:!1,summarySuppressed:!1});let r=t.reactionSummary||null,i=!r?.reactionSummaryAvailable||[r.changedMaterialCount,r.changedMassCount,r.visibleProductMassKg,r.visibleGasProductMassKg,r.outputGasPhaseMassKg,r.canonicalReactionEventCount,r.consumedReactantMassKg,r.expectedProductMassKg,r.rawProductMassKg,r.ledgerVisibleProductMassKg,r.ledgerUnplacedProductMassKg,r.ledgerGasProductMassKg,r.ledgerVisibleGasProductMassKg,r.ledgerUnplacedGasProductMassKg,r.sealedBoxGasProductMoles,r.reactionHeatJ,r.ledgerReadyEventCount,r.ledgerProblemEventCount,r.productEventActiveEventCount].some(e=>cn(e)),a={state:i&&n.state,thermo:i&&n.thermo,mechanics:i&&n.mechanics};return Object.freeze({...a,any:Object.values(a).some(Boolean),complete:Object.values(a).every(Boolean),summarySuppressed:!i})}function un(e){return ln(e).any}function dn({postMechanicsClosure:e=null,sphParticleState:t=null,sphParticleUpload:n=null,g2pReconstruction:r=null,schroederFarForceDeltaFusion:i=null,schroederParticleStorageAdoption:a=null,thermalStep:o=null,reactionStep:s=null,mechanicsRefreshStep:c=null,phaseCarrierTransferStep:l=null}={}){let u=e==null?null:wn(e);if(u?.chainCapture)throw TypeError(`Chain terminal family still awaits resident state and clock admission`);if(u?.phaseSlotCapture&&u.retirementMode)throw TypeError(`Refined closure is already retired`);let d=u?.phaseSlotCapture?We(u.phaseSlotRefinementStep):{},f=!!d.stateBuffer;if(f){for(let e of(u.exactMassCapture??u.phaseSlotCapture).seals)e.validate();if(u.closure.phaseSlotRefinementStep!==u.phaseSlotRefinementStep||u.phaseSlotCapture.sphParticleState!==t||u.phaseSlotCapture.sphParticleUpload!==n||u.closure.continuation!==u.continuation||u.continuation.stateBuffer!==d.stateBuffer||u.continuation.thermoBuffer!==d.thermoBuffer||u.continuation.mechanicsBuffer!==sn(c).mechanicsBuffer||a?.adopted===!0)throw TypeError(`Refined terminal family requires its captured constitutive continuation`)}let p=null;if(u?.exactMassCapture?.exchange){Ot(u);let e=u.gasSourceCapture.packet;if(u.exchangeOperation||u.retirementMode||e.sphParticleState!==t||e.originalSphParticleUpload!==n||e.particleCount!==t.particleCount||a?.adopted===!0||l!=null)throw TypeError(`Exact exchange terminal selection requires its original live particle family`);p=u.continuation}let m=tn(r),h=nn(i),g=rn(o),_=on(s),v=sn(c),y=b(l),x=!f&&!!(y.stateBuffer&&y.thermoBuffer&&y.mechanicsBuffer),S=!f&&!x&&a?.adopted===!0?a:null,C=ln(s),w=n?.status===`webgpu-uploaded`?n.thermoBuffer??null:null,T=(f?u.continuation.stateBuffer:null)||p?.stateBuffer||(x?y.stateBuffer:null)||S?.stateBuffer||(C.state?_.stateBuffer:null)||g.stateBuffer||h.stateBuffer||m.stateBuffer||null,E=(f?u.continuation.thermoBuffer:null)||p?.thermoBuffer||(x?y.thermoBuffer:null)||S?.thermoBuffer||(C.thermo?_.thermoBuffer:null)||g.thermoBuffer||w||null,D=(f?u.continuation.mechanicsBuffer:null)||p?.mechanicsBuffer||S?.mechanicsBuffer||v.mechanicsBuffer||(x?y.mechanicsBuffer:null)||(C.mechanics?_.mechanicsBuffer:null)||m.mechanicsBuffer||null,O=Number(t?.particleCount),k=Number(S?.authoritativeParticleCount??O),A=!!(T&&E&&D&&Number.isSafeInteger(O)&&O>=0&&Number.isSafeInteger(k)&&k>=0),j=x?`phase-carrier-transfer-v2`:S?`schroeder-particle-storage-materialization`:C.state&&_.stateBuffer?`reaction-product`:g.stateBuffer?`thermal-phase`:h.stateBuffer?`schroeder-far-force-delta-fusion`:`g2p`,ee=x?`phase-carrier-transfer-v2`:S?`schroeder-particle-storage-materialization`:C.thermo&&_.thermoBuffer?`reaction-product`:g.thermoBuffer?`thermal-phase`:`source-thermo-buffer`,M=S?`schroeder-particle-storage-materialization`:v.mechanicsBuffer?`mechanics-constitutive-refresh`:x?`phase-carrier-transfer-v2`:C.mechanics&&_.mechanicsBuffer?`reaction-product`:`g2p`,N=Object.freeze({schema:_t,status:A?`mls-mpm-terminal-particle-family-ready`:`mls-mpm-terminal-particle-family-incomplete`,ready:A,sourceParticleCount:O,particleCount:k,cardinalityPreserved:k===O,vaporAerosolExchangeSelected:p!=null,phaseCarrierFamilySelected:x,schroederParticleStorageSelected:!!S,phaseSlotRefinementSelected:f,reactionMutations:C,stateBuffer:T,thermoBuffer:E,mechanicsBuffer:D,stateSource:f?`phase-slot-refinement`:p?`vapor-aerosol-exchange`:j,thermoSource:f?`phase-slot-refinement`:p?`vapor-aerosol-exchange`:ee,mechanicsSource:p?`exchange-mechanics-refresh`:M});return wt.add(N),N}function fn(e){return!!(e&&Object.isFrozen(e)&&wt.has(e)&&e.schema===`peercompute.ulg.mls-mpm-terminal-particle-family.v0`)}function pn(e){let t=e?.result||e;if(!t)return!1;if(typeof t.destroyOutputParticleBuffers==`function`)return t.destroyOutputParticleBuffers(),!0;let n=new Set([t.stateBuffer,t.thermoBuffer,t.mechanicsBuffer].filter(Boolean));for(let e of n)e.destroy?.();let r=t.residentProductMass||null;return r?.destroyResidentProductMassBuffers?.(),n.size>0||!!r}function mn(e,t){return!e||!t?!1:e===t?!0:!!(e.productEventBuffer&&e.productEventBuffer===t.productEventBuffer)}function hn(e,t){return!!(e?.productEventBuffer&&t&&ae(e)===t&&ie(e.productEventBuffer,t))}function gn(e,t){return hn(e,t)?De(e,t):null}function _n({schroederFarForceDeltaFusion:e,thermalStep:t,reactionStep:n,mechanicsRefreshStep:r,phaseCarrierTransferStep:i,phaseSlotRefinementStep:a,ledgerParcelStep:o,preservedBuffers:s=new Set}){let c=nn(e),l=rn(t),u=on(n),d=sn(r),f=b(i),p=Zt(i),m=We(a),h=st(o);return[{stage:`ledger-vapor-parcel-transport`,output:h,components:[`state`,`thermo`,`mechanics`].map(e=>[e,h[`${e}Buffer`],h[`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`]])},{stage:`phase-slot-refinement`,output:m,components:[`state`,`thermo`,`mechanics`].map(e=>[e,m[`${e}Buffer`],m[`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`]])},{stage:`schroeder-far-force-delta-fusion`,output:c,components:[[`state`,c.stateBuffer,c.ownsStateBuffer]]},{stage:`thermal-phase`,output:l,components:[[`state`,l.stateBuffer,l.ownsStateBuffer],[`thermo`,l.thermoBuffer,l.ownsThermoBuffer]]},{stage:`reaction-product`,output:u,residentProductMass:u.residentProductMass,components:[[`state`,u.stateBuffer,u.ownsStateBuffer],[`thermo`,u.thermoBuffer,u.ownsThermoBuffer],[`mechanics`,u.mechanicsBuffer,u.ownsMechanicsBuffer]]},{stage:`mechanics-constitutive-refresh`,output:d,components:[[`mechanics`,d.mechanicsBuffer,d.ownsMechanicsBuffer]]},{stage:`phase-carrier-transfer-v2`,output:{...f,destroyOutputParticleBuffers:p?.destroyOutputParticleBuffers||null},components:[[`state`,f.stateBuffer,Qt(p,`state`,f.stateBuffer)],[`thermo`,f.thermoBuffer,Qt(p,`thermo`,f.thermoBuffer)],[`mechanics`,f.mechanicsBuffer,Qt(p,`mechanics`,f.mechanicsBuffer)]]}].flatMap(e=>{let t=e.output?.destroyOutputParticleBuffers,n=e.output?.destroyOutputParticleBufferComponents;if(typeof t!=`function`&&typeof n!=`function`)return[];let r=e.components.filter(([,e,t])=>e&&t===!0),i=r.filter(([,e])=>!s.has(e)),a=[...new Set(i.map(([,e])=>e))];if(a.length===0)return[];let o=r.filter(([,e])=>s.has(e));return[Object.freeze({stage:e.stage,output:e.output,destroyOutputParticleBuffers:t,destroyOutputParticleBufferComponents:n,residentProductMass:e.residentProductMass||null,managedComponents:Object.freeze(i.map(([e,t])=>Object.freeze({component:e,buffer:t}))),managedBuffers:Object.freeze(a),externallyPreservedComponents:Object.freeze(o.map(([e,t])=>Object.freeze({component:e,buffer:t}))),externallyPreservedBuffers:Object.freeze([...new Set(o.map(([,e])=>e))])})]})}function vn({postMechanicsParticleBuffers:e,sphParticleUpload:t,mlsMpmParticleUpload:n,schroederFarForceDeltaFusion:r,thermalStep:i,reactionStep:a,mechanicsRefreshStep:o,phaseCarrierTransferStep:s,phaseSlotRefinementStep:c,ledgerParcelStep:l,inputResidentProductMass:u,replacementResidentProductMass:d=null}){let f={schema:`peercompute.ulg.mls-mpm-post-mechanics-failure-cleanup.v1`,status:`post-mechanics-failure-cleanup-running`,releasedOwnerFamilyCount:0,releasedComponentCount:0,releasedResidentProductMassCount:0,rawDestroyedBufferCount:0,blockers:[]},p=[],m=e=>{f.blockers.includes(e)||f.blockers.push(e)},h=new Set([e?.stateBuffer,e?.mechanicsBuffer,t?.stateBuffer,t?.thermoBuffer,t?.identityBuffer,n?.mechanicsBuffer].filter(Boolean)),g=nn(r),_=rn(i),v=on(a),y=sn(o),x=b(s),S=Zt(s),C=_n({schroederFarForceDeltaFusion:r,thermalStep:i,reactionStep:a,mechanicsRefreshStep:o,phaseCarrierTransferStep:s,phaseSlotRefinementStep:c,ledgerParcelStep:l,preservedBuffers:h}),w=new Set(C.flatMap(e=>e.managedBuffers));for(let e of C){if(e.externallyPreservedBuffers.length>0){if(typeof e.destroyOutputParticleBufferComponents!=`function`){m(`preserved-alias-owner-lacks-component-retirement:${e.stage}`);continue}let t=Object.fromEntries(e.managedComponents.map(({component:e})=>[e,!0]));try{let n=e.destroyOutputParticleBufferComponents.call(e.output,t);n?.then?p.push(Promise.resolve(n).then(t=>t===!0?(f.releasedComponentCount+=e.managedBuffers.length,!0):(m(`component-owner-release-unconfirmed:${e.stage}`),!1),t=>(m(`component-owner-release-failed:${e.stage}:${t instanceof Error?t.message:String(t)}`),!1))):n===!1?m(`component-owner-release-refused:${e.stage}`):f.releasedComponentCount+=e.managedBuffers.length}catch(t){m(`component-owner-release-failed:${e.stage}:${t instanceof Error?t.message:String(t)}`)}continue}try{let t=!!(e.residentProductMass&&mn(e.residentProductMass,u)),n=e.output.queueOrderedRetainedOutputFinalConsumerCapability??null,r=e.destroyOutputParticleBuffers.call(e.output,{preserveResidentProductMass:t,...n==null?{}:{queueOrderedFinalConsumer:n}});r?.then?p.push(Promise.resolve(r).then(t=>t===!1?(m(`owner-family-release-refused:${e.stage}`),!1):(f.releasedOwnerFamilyCount+=1,!0),t=>(m(`owner-family-release-failed:${e.stage}:${t instanceof Error?t.message:String(t)}`),!1))):r===!1?m(`owner-family-release-refused:${e.stage}`):f.releasedOwnerFamilyCount+=1}catch(t){m(`owner-family-release-failed:${e.stage}:${t instanceof Error?t.message:String(t)}`)}}let T=new Set([g.ownsStateBuffer&&g.stateBuffer,_.ownsStateBuffer&&_.stateBuffer,_.ownsThermoBuffer&&_.thermoBuffer,v.ownsStateBuffer&&v.stateBuffer,v.ownsThermoBuffer&&v.thermoBuffer,v.ownsMechanicsBuffer&&v.mechanicsBuffer,y.ownsMechanicsBuffer&&y.mechanicsBuffer,Qt(S,`state`,x.stateBuffer)&&x.stateBuffer,Qt(S,`thermo`,x.thermoBuffer)&&x.thermoBuffer,Qt(S,`mechanics`,x.mechanicsBuffer)&&x.mechanicsBuffer].filter(e=>e&&!h.has(e)&&!w.has(e)));for(let e of T)try{e.destroy?.(),f.rawDestroyedBufferCount+=1}catch(t){m(`raw-buffer-retirement-failed:${e?.label||`unlabelled`}:${t instanceof Error?t.message:String(t)}`)}let E=v.residentProductMass;if(E&&!C.some(e=>e.residentProductMass&&mn(e.residentProductMass,E))&&!mn(E,u))try{let e=E.destroyResidentProductMassBuffers?.();e?.then&&p.push(Promise.resolve(e).then(e=>e===!0?!0:(m(`resident-product-mass-release-unconfirmed`),!1),e=>(m(`resident-product-mass-release-failed:${e instanceof Error?e.message:String(e)}`),!1)))}catch(e){m(`resident-product-mass-release-failed:${e instanceof Error?e.message:String(e)}`)}if(d){let e=d.destroyResidentProductMassBuffers;if(typeof e!=`function`)m(`replacement-resident-product-mass-lacks-retirement`);else try{let t=e.call(d);t?.then?p.push(Promise.resolve(t).then(e=>e===!1?(m(`replacement-resident-product-mass-release-refused`),!1):(f.releasedResidentProductMassCount+=1,!0),e=>(m(`replacement-resident-product-mass-release-failed:${e instanceof Error?e.message:String(e)}`),!1))):t===!1?m(`replacement-resident-product-mass-release-refused`):f.releasedResidentProductMassCount+=1}catch(e){m(`replacement-resident-product-mass-release-failed:${e instanceof Error?e.message:String(e)}`)}}let D=()=>(f.status=f.blockers.length>0?`post-mechanics-failure-cleanup-blocked`:`post-mechanics-failure-cleanup-complete`,f),O=p.length>0?Promise.all(p).then(D):Promise.resolve(D());return Object.defineProperty(f,"completion",{value:O,enumerable:!1}),f}function yn({sphParticleUpload:e,mlsMpmParticleUpload:t,schroederSpatialEpochGeneration:n}){let r=n?.execution||null;return Object.freeze({storageGeneration:e?.storageGeneration??e?.bufferFamilyGeneration??null,mechanicsStorageGeneration:t?.storageGeneration??t?.bufferFamilyGeneration??null,positionEpoch:e?.positionEpoch??r?.positionEpoch??null,topologyEpoch:e?.topologyEpoch??r?.topologyEpoch??null,chartEpoch:e?.chartEpoch??r?.chartEpoch??null,levelEpoch:e?.levelEpoch??r?.levelEpoch??null,supportEpoch:e?.supportEpoch??r?.supportEpoch??null,spatialGenerationId:r?.generationId??null,spatialStorageGeneration:r?.storageGeneration??null,spatialPhysicsTick:r?.physicsTick??null,spatialPhysicsSubstep:r?.physicsSubstep??null})}function bn({postMechanicsParticleBuffers:e,sourceThermoBuffer:t=null,schroederFarForceDeltaFusion:n=null,thermalStep:r=null,reactionStep:i=null,mechanicsRefreshStep:a=null,phaseCarrierTransferStep:o=null,phaseSlotRefinementStep:s=null,ledgerParcelStep:c=null,phaseCarrierPlan:l=null,inputResidentProductMass:u=null,sphParticleUpload:d=null,mlsMpmParticleUpload:f=null,schroederSpatialEpochGeneration:p=null}={}){let m=e||{},h=nn(n),g=rn(r),_=on(i),v=sn(a),y=b(o),x=Zt(o),S=ln(i),C=e=>e.find(({buffer:e})=>e)||{stage:null,buffer:null,ownedByClosure:!1},w=We(s),T=st(c);if((w.stateBuffer||T.stateBuffer)&&!v.mechanicsBuffer)throw TypeError(`Refined continuation requires constitutive refresh`);let E={state:C([{stage:`ledger-vapor-parcel-transport`,buffer:T.stateBuffer,ownedByClosure:!!T.stateBuffer},{stage:`phase-slot-refinement`,buffer:w.stateBuffer,ownedByClosure:!!w.stateBuffer},{stage:`phase-carrier-transfer-v2`,buffer:y.stateBuffer,ownedByClosure:Qt(x,`state`,y.stateBuffer)},{stage:`reaction-product`,buffer:S.state?_.stateBuffer:null,ownedByClosure:_.ownsStateBuffer===!0},{stage:`thermal-phase`,buffer:g.stateBuffer,ownedByClosure:g.ownsStateBuffer===!0},{stage:`schroeder-far-force-delta-fusion`,buffer:h.stateBuffer,ownedByClosure:h.ownsStateBuffer===!0},{stage:`post-mechanics-input`,buffer:m.stateBuffer,ownedByClosure:!1}]),thermo:C([{stage:`ledger-vapor-parcel-transport`,buffer:T.thermoBuffer,ownedByClosure:!!T.thermoBuffer},{stage:`phase-slot-refinement`,buffer:w.thermoBuffer,ownedByClosure:!!w.thermoBuffer},{stage:`phase-carrier-transfer-v2`,buffer:y.thermoBuffer,ownedByClosure:Qt(x,`thermo`,y.thermoBuffer)},{stage:`reaction-product`,buffer:S.thermo?_.thermoBuffer:null,ownedByClosure:_.ownsThermoBuffer===!0},{stage:`thermal-phase`,buffer:g.thermoBuffer,ownedByClosure:g.ownsThermoBuffer===!0},{stage:`source-thermo-input`,buffer:t,ownedByClosure:!1}]),mechanics:C([{stage:`mechanics-constitutive-refresh`,buffer:v.mechanicsBuffer,ownedByClosure:v.ownsMechanicsBuffer===!0},{stage:`phase-carrier-transfer-v2`,buffer:y.mechanicsBuffer,ownedByClosure:Qt(x,`mechanics`,y.mechanicsBuffer)},{stage:`reaction-product`,buffer:S.mechanics?_.mechanicsBuffer:null,ownedByClosure:_.ownsMechanicsBuffer===!0},{stage:`post-mechanics-input`,buffer:m.mechanicsBuffer,ownedByClosure:!1}])},D=E.state.buffer,O=E.thermo.buffer,k=E.mechanics.buffer,A=_.residentProductMass||null,j=!!(u&&A&&!mn(u,A)),ee=j?null:A||u||null;return Object.freeze({status:D&&O&&k?`post-mechanics-continuation-ready`:`post-mechanics-continuation-incomplete`,ready:!!(D&&O&&k),stateBuffer:D,thermoBuffer:O,mechanicsBuffer:k,phaseCarrierPlan:l,phaseCarrierPlanStatus:l?.status??null,phaseCarrierTransferApplied:!!(y.stateBuffer&&y.thermoBuffer&&y.mechanicsBuffer),reactionMutatesParticles:S.any,reactionComponentMutations:S,componentSources:Object.freeze(Object.fromEntries(X.map(e=>[e,E[e].stage]))),componentOwnership:Object.freeze(Object.fromEntries(X.map(e=>[e,E[e].ownedByClosure?`closure-owned-transfer`:`borrowed-input`]))),componentLineage:Object.freeze(Object.fromEntries(X.map(e=>[e,Object.freeze({...E[e]})]))),inputResidentProductMass:u,emittedResidentProductMass:A,residentProductMass:ee,productMassMergeRequired:j,productMassStatus:j?`resident-product-mass-merge-required`:ee?`resident-product-mass-ready-without-merge`:`resident-product-mass-not-present`,generation:yn({sphParticleUpload:d,mlsMpmParticleUpload:f,schroederSpatialEpochGeneration:p})})}function $(e,t,n=Error){let r=new n(e);return r.code=t,r}function xn({schroederSpatialEpochTransaction:e,schroederSpatialEpochGeneration:t,sphParticleUpload:n,mlsMpmParticleUpload:r,expectedEpochIdentity:i}){if(e!=null&&!me(e,{generation:t,sphParticleUpload:n,mlsMpmParticleUpload:r}))throw $(`Post-mechanics sidecars do not bind the exact transaction-owned terminal state family`,`ERR_MLS_MPM_POST_MECHANICS_EPOCH_MISMATCH`);let a=t?.execution||null,o=i||(e?.epochIdentity??null);if(o)for(let e of[`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`]){let t=o[e];if(!Number.isInteger(t)||a?.[e]!==t||n?.[e]!==t||e===`storageGeneration`&&r?.[e]!==t)throw $(`Post-mechanics terminal source ${e} does not match its public spatial epoch`,`ERR_MLS_MPM_POST_MECHANICS_EPOCH_MISMATCH`)}let s=t?.source||null,c=t?.aggregateView||null;if(t&&(s?.sourceStateBuffer&&s.sourceStateBuffer!==n?.stateBuffer||c&&(c.sourceStateBuffer!==n?.stateBuffer||c.sourceThermoBuffer!==n?.thermoBuffer||c.sourceIdentityBuffer!==(n?.identityBuffer??null))))throw $(`Post-mechanics terminal buffers do not match the selected public spatial generation`,`ERR_MLS_MPM_POST_MECHANICS_EPOCH_MISMATCH`);return!0}function Sn({schroederFarForceDeltaFusion:e,thermalStep:t,reactionStep:n,mechanicsRefreshStep:r,phaseCarrierTransferStep:i,phaseSlotRefinementStep:a,ledgerParcelStep:o,preservedBuffers:s}){let c=nn(e),l=rn(t),u=on(n),d=sn(r),f=b(i),p=Zt(i),m=We(a),h=st(o);return[...[`state`,`thermo`,`mechanics`].map(e=>[`ledger-vapor-parcel-transport`,e,h[`${e}Buffer`],h[`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`]]),...[`state`,`thermo`,`mechanics`].map(e=>[`phase-slot-refinement`,e,m[`${e}Buffer`],m[`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`]]),[`schroeder-far-force-delta-fusion`,`state`,c.stateBuffer,c.ownsStateBuffer],[`thermal-phase`,`state`,l.stateBuffer,l.ownsStateBuffer],[`thermal-phase`,`thermo`,l.thermoBuffer,l.ownsThermoBuffer],[`reaction-product`,`state`,u.stateBuffer,u.ownsStateBuffer],[`reaction-product`,`thermo`,u.thermoBuffer,u.ownsThermoBuffer],[`reaction-product`,`mechanics`,u.mechanicsBuffer,u.ownsMechanicsBuffer],[`mechanics-constitutive-refresh`,`mechanics`,d.mechanicsBuffer,d.ownsMechanicsBuffer],[`phase-carrier-transfer-v2`,`state`,f.stateBuffer,Qt(p,`state`,f.stateBuffer)],[`phase-carrier-transfer-v2`,`thermo`,f.thermoBuffer,Qt(p,`thermo`,f.thermoBuffer)],[`phase-carrier-transfer-v2`,`mechanics`,f.mechanicsBuffer,Qt(p,`mechanics`,f.mechanicsBuffer)]].filter(([,,e,t])=>e&&t===!0&&!s.has(e)).map(([e,t,n])=>Object.freeze({stage:e,component:t,buffer:n}))}function Cn(e,{device:t,postMechanicsParticleBuffers:n,sphParticleUpload:r,mlsMpmParticleUpload:i,aerosolCondensateTransition:a=null,transaction:o=null,generation:s=null}){let c=new Set([n?.stateBuffer,n?.mechanicsBuffer,r?.stateBuffer,r?.thermoBuffer,r?.identityBuffer,i?.mechanicsBuffer].filter(Boolean)),l=Sn({schroederFarForceDeltaFusion:e.schroederFarForceDeltaFusion,thermalStep:e.thermalStep,reactionStep:e.reactionStep,mechanicsRefreshStep:e.mechanicsRefreshStep,phaseCarrierTransferStep:e.phaseCarrierTransferStep,phaseSlotRefinementStep:e.phaseSlotRefinementStep,ledgerParcelStep:e.ledgerParcelStep,preservedBuffers:c}),u=new Map;for(let e of l)u.has(e.buffer)||u.set(e.buffer,[]),u.get(e.buffer).push(e);let d=_n({schroederFarForceDeltaFusion:e.schroederFarForceDeltaFusion,thermalStep:e.thermalStep,reactionStep:e.reactionStep,mechanicsRefreshStep:e.mechanicsRefreshStep,phaseCarrierTransferStep:e.phaseCarrierTransferStep,phaseSlotRefinementStep:e.phaseSlotRefinementStep,ledgerParcelStep:e.ledgerParcelStep,preservedBuffers:c}),f={device:t,closure:e,continuation:e.continuation,residentProductEventBuffer:e.continuation.residentProductMass?.productEventBuffer??null,aerosolCondensateTransition:a,transaction:o,generation:s,ownedBuffers:u,ownedFamilies:d,destroyedBuffers:new Set,releasedFamilies:new Set,retiredFamilyBuffers:new Map,claimReceipt:null,retirementMode:null,retirementPromise:null,retirementReceipt:null,retirementFailureReason:null};return Ct.set(e,f),f}function wn(e){let t=Ct.get(e);if(!t)throw $(`Unknown or structurally copied post-mechanics closure`,`ERR_MLS_MPM_POST_MECHANICS_FOREIGN_CLOSURE`);return t}function Tn({nextParticleUploads:e,stateBuffer:t,thermoBuffer:n,mechanicsBuffer:r}){return{stateBuffer:e?.sphParticleUpload?.stateBuffer??t??null,thermoBuffer:e?.sphParticleUpload?.thermoBuffer??n??null,mechanicsBuffer:e?.mlsMpmParticleUpload?.mechanicsBuffer??r??null}}function En(e){let t=Object.getOwnPropertyDescriptor(e,`residentProductMass`);if(!t&&`residentProductMass`in e||t&&!Object.hasOwn(t,`value`))throw $(`Continuation resident product history must be an own data property`,`ERR_MLS_MPM_POST_MECHANICS_CLAIM_MISMATCH`);return t?.value??null}function Dn(e,t){let n=e.claimReceipt;return(n?.nextParticleUploads??null)===(t??null)?t==null?!0:t.sphParticleUpload===n.sphParticleUpload&&t.mlsMpmParticleUpload===n.mlsMpmParticleUpload&&t.sphParticleUpload?.stateBuffer===n.stateBuffer&&t.sphParticleUpload?.thermoBuffer===n.thermoBuffer&&t.mlsMpmParticleUpload?.mechanicsBuffer===n.mechanicsBuffer&&En(t)===n.residentProductMass&&n.residentProductMass===e.continuation.residentProductMass&&(n.residentProductMass?.productEventBuffer??null)===e.residentProductEventBuffer:!1}function On(e,t={}){return An(e,t,!1)}function kn(e,t={}){return Mt(e),An(e,t,!0)}function An(e,{nextParticleUploads:t=null,stateBuffer:n=null,thermoBuffer:r=null,mechanicsBuffer:i=null}={},a=!1){let o=wn(e);if(o.chainCapture&&!a)throw TypeError(`Chain closure awaits resident GPU state and clock admission`);if(o.exchangeOperation)throw Z(`Vapor exchange still owns closure preparation`);if(o.phaseSlotCapture&&!o.claimReceipt){if(o.phaseSlotCapture.released||e.phaseSlotRefinementStep!==o.phaseSlotRefinementStep)throw TypeError(`Refined continuation lost its captured producer`);for(let e of(o.exactMassCapture??o.phaseSlotCapture).seals)e.validate()}if(o.exactMassCapture&&!o.claimReceipt){if(!t)throw TypeError(`Exact inventory requires a complete continuation envelope`);Ot(o)}if(o.gasSourceCapture?.activeReads>0)throw Z(`A current closure source read still pins the continuation`);let s=o.continuation,c=Tn({nextParticleUploads:t,stateBuffer:n,thermoBuffer:r,mechanicsBuffer:i});if(!(e.continuation===s&&s?.ready===!0&&c.stateBuffer===s.stateBuffer&&c.thermoBuffer===s.thermoBuffer&&c.mechanicsBuffer===s.mechanicsBuffer&&(t==null||s.productMassMergeRequired!==!0&&t.sphParticleUpload?.stateBuffer===c.stateBuffer&&t.sphParticleUpload?.thermoBuffer===c.thermoBuffer&&t.mlsMpmParticleUpload?.mechanicsBuffer===c.mechanicsBuffer&&(s.residentProductMass?.productEventBuffer??null)===o.residentProductEventBuffer&&En(t)===s.residentProductMass)))throw $(`Post-mechanics continuation claim does not match the selected component family`,`ERR_MLS_MPM_POST_MECHANICS_CLAIM_MISMATCH`);if(o.claimReceipt){if(!Dn(o,t))throw $(`Continuation cannot be reclaimed by another envelope or a changed history`,`ERR_MLS_MPM_POST_MECHANICS_CLAIM_MISMATCH`);return o.claimReceipt}let l=Object.freeze(Object.fromEntries(X.map(e=>{let t=c[`${e}Buffer`],n=o.ownedBuffers.has(t);return[e,Object.freeze({buffer:t,source:s.componentSources[e],closureOwned:n,ownership:n?`transferred-from-closure`:`retained-by-existing-owner`})]})));if(o.claimReceipt=Object.freeze({schema:`peercompute.ulg.mls-mpm-post-mechanics-continuation-claim.v1`,status:a?`post-mechanics-private-chain-claimed`:`post-mechanics-continuation-claimed`,privateChain:a,closure:e,continuation:s,nextParticleUploads:t,sphParticleUpload:t?.sphParticleUpload??null,mlsMpmParticleUpload:t?.mlsMpmParticleUpload??null,residentProductMass:s.residentProductMass,carrierProductPairAuthenticated:t!=null,aerosolCondensateTransition:o.aerosolCondensateTransition,stateBuffer:c.stateBuffer,thermoBuffer:c.thermoBuffer,mechanicsBuffer:c.mechanicsBuffer,components:l,transferredOwnedComponentCount:X.filter(e=>l[e].closureOwned).length}),o.aerosolCondensateTransition)try{Te({transition:o.aerosolCondensateTransition,closure:e,claim:o.claimReceipt,nextParticleUploads:t,device:o.device,transaction:o.transaction,generation:o.generation})}catch(e){throw o.claimReceipt=null,Se(o.aerosolCondensateTransition),e}return Ht(o),o.claimReceipt}function jn(e){let t=wn(e);return t.aerosolCondensateTransition?Se(t.aerosolCondensateTransition):!1}function Mn(e,t,n={}){return Pn(e,t,n,!1)}function Nn(e,t,n={}){return Pn(e,t,n,!0)}function Pn(e,t,n={},r=!1){try{let i=wn(e);if(i.claimReceipt!==t||t?.privateChain!==r||r&&!i.chainCapture)return!1;let a=Tn(n);return t?.closure===e&&t?.continuation===i.continuation&&e.continuation===i.continuation&&Dn(i,n.nextParticleUploads)&&t.aerosolCondensateTransition===i.aerosolCondensateTransition&&t?.stateBuffer===a.stateBuffer&&t?.thermoBuffer===a.thermoBuffer&&t?.mechanicsBuffer===a.mechanicsBuffer}catch{return!1}}function Fn(e){if(!e)return!1;if(Array.isArray(e.ownedFamilies)&&e.ownedFamilies.some(t=>t?.stage===`reaction-product`&&!e.releasedFamilies?.has(t)&&!t.output?.queueOrderedRetainedOutputFinalConsumerCapability))return!0;let t=e.exactMassCapture;return t?!!(t.selectionCleanup||t.motionCleanup||t.exchange||Array.isArray(t.seals)&&t.seals.some(e=>typeof e?.sourceCleanupCompletion==`function`)):!1}function In(e){return Fn(Ct.get(e))}function Ln(e,{after:t,abandon:n=!1,queueOrderedFinalConsumer:r=null}={}){let i=wn(e);if(i.exchangeOperation||i.gasSourceCapture?.activeReads>0)throw Z(`A current closure source read still pins closure retirement`);let a=n===!0;if(i.retirementMode&&i.retirementMode.abandon!==a)throw $(`Post-mechanics output retirement cannot change abandon/preserve mode across retries`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_MODE`);if(i.retirementReceipt)return Promise.resolve(i.retirementReceipt);if(i.retirementPromise)return i.retirementPromise;let s=i.phaseSlotQueueRetirement;if(r!=null&&(!s||s.capability!==r||a||!i.phaseSlotCapture))throw $(`Phase-slot retirement requires its exact final refresh submission`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_AUTHORITY`);if(r==null&&(!t||typeof t.then!=`function`))throw $(`Post-mechanics output retirement requires an exact owner fence`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_FENCE`,TypeError);if(!i.claimReceipt&&!a)throw $(`Post-mechanics output retirement requires a positive continuation claim or explicit abandonment`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_AUTHORITY`);i.retirementMode||=Object.freeze({abandon:a,preserved:Object.freeze(a?[]:[i.claimReceipt.stateBuffer,i.claimReceipt.thermoBuffer,i.claimReceipt.mechanicsBuffer].filter(Boolean))});let c=i.retirementMode;a&&jn(e);let l=new Set(c.preserved);i.retirementFailureReason=null;let u=async t=>{if(t!==!0)throw $(`Post-mechanics output owner fence was not confirmed`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_FENCE`);if(Ht(i),i.phaseSlotCapture&&!i.phaseSlotCapture.released){for(let e of i.phaseSlotCapture.seals)e.release();i.phaseSlotCapture.released=!0}Ft(i.chainCapture),Lt(i.exactMassCapture),await i.exactMassCapture?.selectionCleanup,await i.exactMassCapture?.motionCleanup,await i.exactMassCapture?.exchange?.cleanupCompletion,a&&i.exactMassCapture?.exchange?.history&&await i.exactMassCapture.exchange.history.destroyResidentProductMassBuffers(),await Promise.all(i.exactMassCapture?.seals.map(e=>e.sourceCleanupCompletion?.())??[]);let n=[];if(a&&i.exactMassCapture?.mergeRetire&&!i.exactMassCapture.mergeRetired)try{await i.exactMassCapture.mergeRetire(),i.exactMassCapture.mergeRetired=!0}catch(e){n.push(e)}if(a&&i.gasSourceCapture?.mergeRetire&&!i.gasSourceCapture.mergeRetired)try{await i.gasSourceCapture.mergeRetire(),i.gasSourceCapture.mergeRetired=!0}catch(e){n.push(e)}let r=new Set,s=new Set;for(let t of i.ownedFamilies){for(let e of t.managedBuffers)r.add(e);if(i.releasedFamilies.has(t))continue;if(!a&&i.privatePhysicalFamilies?.families.has(t)){for(let e of t.managedBuffers)s.add(e);continue}let o=i.retiredFamilyBuffers.get(t);o||(o=new Set,i.retiredFamilyBuffers.set(t,o));let u=t.managedComponents.filter(({buffer:e})=>!o.has(e)),d=u.filter(({buffer:e})=>l.has(e));if(c.abandon!==!0&&t.residentProductMass&&mn(t.residentProductMass,e.continuation?.residentProductMass)){for(let{buffer:e}of u)s.add(e);continue}if(t.externallyPreservedBuffers.length>0||d.length>0){for(let e of t.externallyPreservedBuffers)s.add(e);for(let{buffer:e}of d)s.add(e);let e=u.filter(({buffer:e})=>!l.has(e));if(e.length===0)continue;if(typeof t.destroyOutputParticleBufferComponents!=`function`){n.push($(`Post-mechanics ${t.stage} owner cannot retire unpreserved siblings beside a preserved alias`,`ERR_MLS_MPM_POST_MECHANICS_COMPONENT_RETIREMENT`));continue}try{let n=Object.fromEntries(e.map(({component:e})=>[e,!0]));if(await Promise.resolve(t.destroyOutputParticleBufferComponents.call(t.output,n,{queueOrderedFinalConsumer:t.output.queueOrderedRetainedOutputFinalConsumerCapability??null}))!==!0)throw $(`Post-mechanics ${t.stage} owner refused component retirement`,`ERR_MLS_MPM_POST_MECHANICS_COMPONENT_RETIREMENT`);for(let{buffer:t}of e)o.add(t),i.destroyedBuffers.add(t)}catch(e){n.push(e)}continue}try{let e=t.stage===`reaction-product`||t.stage===`thermal-phase`||t.stage===`phase-carrier-transfer-v2`?t.output.queueOrderedRetainedOutputFinalConsumerCapability??null:null;if(await Promise.resolve(t.destroyOutputParticleBuffers.call(t.output,e?{queueOrderedFinalConsumer:e}:void 0))===!1)throw $(`Post-mechanics ${t.stage} owner refused family retirement`,`ERR_MLS_MPM_POST_MECHANICS_FAMILY_RETIREMENT`);for(let e of t.managedBuffers)i.destroyedBuffers.add(e),o.add(e);i.releasedFamilies.add(t)}catch(e){n.push(e)}}for(let e of i.ownedBuffers.keys())if(!(l.has(e)||r.has(e)||i.destroyedBuffers.has(e)))try{o(e,{allowPool:c.abandon!==!0}),i.destroyedBuffers.add(e)}catch(e){n.push(e)}if(n.length>0)throw n.length===1?n[0]:AggregateError(n,`Post-mechanics component retirement was incomplete`);return i.retirementReceipt=Object.freeze({schema:`peercompute.ulg.mls-mpm-post-mechanics-retirement.v1`,status:c.abandon===!0?`post-mechanics-closure-abandoned`:`post-mechanics-superseded-components-retired`,closure:e,claimReceipt:i.claimReceipt,abandoned:c.abandon===!0,destroyedBufferCount:i.destroyedBuffers.size,preservedBufferCount:new Set([...l,...s]).size,ownerFamilyCount:i.ownedFamilies.length,preservedOwnerFamilyBufferCount:s.size}),i.retirementReceipt},d;r==null?d=Promise.resolve(t).then(u):s.started?d=Promise.resolve(!0).then(u):(s.run=()=>{s.attempt=Promise.resolve(!0).then(u)},E(i.device,s.cleanup,{queueOrderedFinalConsumer:r,producerClaim:s.claim,producerOutput:s,producerFamily:xt}),s.started=!0,d=s.attempt);let f=d.then(e=>(i.retirementPromise=null,e),e=>{throw i.retirementFailureReason=e instanceof Error?e.message:String(e),i.retirementPromise=null,e});return i.retirementPromise=f,f}async function Rn({device:e,sphParticleState:t,mlsMpmParticleState:n,sphParticleUpload:r,mlsMpmParticleUpload:i,postMechanicsParticleBuffers:a,postMechanicsG2pResult:o=null,postMechanicsBackend:d=`webgpu`,schroederFarAggregateForceApplication:f=null,schroederFarForceDeltaFusionRunner:p=null,thermalMaterialTable:m=null,thermalStepRunner:h=mt,thermalStepOptions:g={},reactionTable:w=null,reactionStepRunner:T=ht,reactionStepOptions:E={},reactionParticleBinMetadataReadback:D=!1,mechanicsMaterialTable:k=null,mechanicsRefreshRunner:A=x,mechanicsRefreshOptions:ee={},phaseCarrierTransferRunner:M=v,phaseCarrierTransferOptions:N={},phaseSlotRefinement:F=null,condensateExtraction:I=null,vaporAerosolExchange:ne=null,captureGasSource:re=!1,gasSourceLevelAssignment:ie=null,boxDimsM:ae,dtSeconds:L,preferWebGpu:oe=!0,readbackMode:R,thermalResponseGraphUpload:ce=null,schroederSpatialEpochGeneration:z=null,schroederSpatialEpochTransaction:B=null,expectedEpochIdentity:le=null,schroederSpatialThermalProposal:ue=null,schroederSpatialReactionDiscoveryProposal:de=null,spatialReactionDiscoveryProposalRunner:me=null,schroederLawQueue:ge=null,schroederLawNeighborCandidates:_e=null,reactionLawInputsQuarantined:be=!1,inputResidentProductMass:Te=null,residentProductMassMergeRunner:Ee=null,gpuTimestampRecorder:De=null,timedStage:ke=async(e,t)=>t(),afterThermalStep:Ae=null,afterReactionDiscoveryProposal:je=null,beforeReactionStep:Ne=null,stageMechanicsTracer:Pe=null,afterReactionStep:Fe=null,afterPhaseCarrierTransfer:Ie=null,allowChainClockSegmentReset:Le=!1,queueOrderedProducerClaims:Re=[]}={}){if(ne!=null){if(I!=null||!s(r))throw TypeError(`Current vapor exchange requires the exact inventory closure without another aerosol writer`);re=!0}if(!a||typeof a!=`object`)throw TypeError(`Post-mechanics closure requires retained post-mechanics particle buffers`);if((B!=null||le!=null)&&xn({schroederSpatialEpochTransaction:B,schroederSpatialEpochGeneration:z,sphParticleUpload:r,mlsMpmParticleUpload:i,expectedEpochIdentity:le}),de!=null)throw TypeError(`Post-mechanics closure rejects prebuilt reaction discovery; canonical discovery must be issued after the thermal stage`);let ze=d===`webgpu`&&r?.status===`webgpu-uploaded`,Be=s(r);if(Be){let e=Object.entries({"gpu-stage":!ze||!oe,"no-full-readback":R!==bt,"thermal-table":!m,"mechanics-table":!k,"g2p-result":!o,"condensate-extraction":!!I,"reaction-discovery":w?.reactionCount>0&&(!B||typeof me!=`function`),"far-aggregate-force":!!f,"aerosol-without-epoch":!!(he(r)&&!B),"dispersed-medium-optics":l(r)&&c(r)==null}).filter(([,e])=>e).map(([e])=>e);if(e.length)throw TypeError(`Exact inventory closure requires standard captured GPU producers; requested coupling remains unadmitted: ${e.join(`, `)}`)}if(F&&(Be&&!c(r)||re||I||!ze||!oe||R!==bt||!m||!k))throw TypeError(`Phase-slot refinement requires captured f32 or integer-ledger producers; rational inventory and current gas/parcel topology remain unadmitted`);let Ve=F?{seals:[],released:!1,sphParticleState:t,sphParticleUpload:r}:null,V=Be?{seals:[],stageNames:[],tokens:new Map,g2p:null,released:!1}:null;if(Be&&he(r)){let t=ye({device:e,transaction:B,generation:z,family:he(r)});try{if(!t?.exactQuantities||t.exactQuantities.format!==r.exactMassInventory.format)throw TypeError(`Exact closure requires the original aerosol quantities in the same run format`)}finally{t&&we(t)}}let H=null;if(re===!0){if(I||f&&typeof p==`function`||!ze||!oe||R!==bt||!Number.isFinite(L)||!(L>0)||!B||!fe(z,{device:e,levelAssignment:ie,sphParticleUpload:r,mlsMpmParticleUpload:i}))throw Z(`Gas source capture requires exact current standard stages, original assignment and positive duration; pending extraction/far-force capture is unsupported`);let a=e=>{if(!Array.isArray(e)&&!ArrayBuffer.isView(e)||e.length!==3||!Array.from(e).every(Number.isFinite))throw Z(`Captured grid/box requires a finite vector3`);return Object.freeze(Array.from(e))},o=Object.freeze(Object.fromEntries(Dt.map(e=>[e,z.execution[e]]))),s=[],c=(e,t)=>s.push([e,Object.freeze(Object.fromEntries(t.map(t=>[t,e[t]])))]);c(r,[...Dt,`stateBuffer`,`thermoBuffer`,`identityBuffer`,`particleCount`,`identityRevision`]),c(i,[`storageGeneration`,`mechanicsBuffer`,`particleCount`]),c(t,[`particleCount`]),c(n,[`particleCount`]),c(z.execution,Dt);let l=[`baseGridSpacingM`,`minLevel`,`maxLevel`,`targetSupportCells`,`supportRadiusScale`,`chartId`,`minSupportRadiusM`,`maxSupportRadiusM`,`fallbackSupportRadiusM`,`hysteresisBand`];c(ie,l);let u=Object.freeze(Object.fromEntries(l.map(e=>[e,ie[e]]))),d=Object.freeze((z.mechanicsLevelViews??[]).map(e=>{let t=e.mechanicsGrid??e.grid;if(!t)throw Z(`Captured spatial generation has no original mechanics grid`);if(!Number.isInteger(t.gridShift)||t.gridShift<0)throw Z(`Captured grid shift must be an unsigned integer`);return Object.freeze({selectedLevel:e.selectedLevel,grid:Object.freeze({...t,gridDims:a(t.gridDims),gridShift:t.gridShift})})})),h=he(r);H={seals:V?.seals??[],exactCapture:V,sourceSnapshots:s,activeReads:0,readIssued:!1,pinsReleased:!1,aerosolRead:null,packet:null,mergeValidate:null,mergeRelease:null,metadata:{device:e,sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:m,mechanicsMaterialTable:k,reactionTable:w,originalSphParticleUpload:r,originalMlsMpmParticleUpload:i,identityBuffer:r.identityBuffer,particleCount:r.particleCount,epochIdentity:o,dtSeconds:L,boxDimsM:a(ae),classificationPolicy:u,mechanicsLevels:d,levelAssignment:ie,sourceGeneration:z,sourceTransaction:B,aerosolFamily:h,kineticsAdmitted:!1,exchangeIntervalAdmitted:!1,outerPublicationAdmitted:!1}}}let U=null,He=new Map,Ue=async(e,t,n)=>{let r=V??H??Ve??U;if(!r)return ke(e,()=>t(n()));let i,a;if(e===`thermalStep`){let e=await dt();i=t===mt||t===e.runSphThermalStepWebGpu,a=e.resolveSphThermalSourceCapture}else if(e===`reactionStep`){let e=await ft();i=t===ht||t===e.runSphReactionStepWebGpu,a=e.resolveSphReactionSourceCapture}else e===`ledgerParcels`?(i=t===lt,a=ct):e===`phaseSlotRefinement`?(i=t===Ke,a=Ge):e===`phaseCarrierTransfer`?(i=t===v,a=C):(i=t===x||t===S,a=y);if(!i)throw Z(`Captured ${e} requires its standard producer`);let o=Object.freeze({});r.tokens?.set(e,o);let s=0,c=null,l=await ke(e,async()=>{if(s+=1,s!==1)throw Z(`Captured ${e} cannot be repeated`);let i=Object.freeze({...n(),postMechanicsSourceCapture:o});c=await t(i),He.set(e,c);let l=a(c,o);r.seals.push(l),r.stageNames?.push(e);for(let[t,n]of Object.entries(l.inputs))if(n!==(t===`dtSeconds`&&e===`thermalStep`?i.dtS:i[t]))throw Z(`Captured ${e} effective ${t} mismatch`);return c});if(s!==1||c==null||l!==c)throw Z(`Captured ${e} result was skipped or replaced`);return c},We=[],qe=null,W=null,G=null,K=null,q=null,J=null,Je=null,Ye=null,Y=null,Xe=null,Ze=null,Qe=null,$e=null,et=null,nt=null,rt=!1,it=pe({scope:`mls-mpm-post-mechanics-closure`}),at=a.postSeparationThermalBinAuthority??null,ot=!1,st=()=>!at||ot?!1:(ot=Me(at,{device:e})===!0,ot);try{let{acquireMlsMpmLevelChainG2pCapture:s}=await import(`./sphG2pGpuKernel-CIH-mtMn.js`).then(e=>e.d),l=s(o,{device:e,transaction:B,generation:z,sphParticleUpload:r,mlsMpmParticleUpload:i,dt:L,stateBuffer:a.stateBuffer,mechanicsBuffer:a.mechanicsBuffer});if(l){U={producer:l,seals:V?.seals??[],ownsSeals:!V,stageNames:V?.stageNames??[],tokens:V?.tokens??new Map,released:!1};let{resolveSphResidentClockOrigin:e}=await import(`./sphResidentClockGpu-B29ex4N6.js`).then(e=>e.i);if(U.clockOrigin=e(t,n,r,i),!m||!k||!ze||!oe||R!==bt)throw TypeError(`Chain closure requires retained standard thermal and mechanics producers`);if(g=Object.freeze({...g}),re||I||ne||f)throw TypeError(`Chain closure still requires batch admission for history/gas-capture writers`)}if(V){if(!U&&ue?.exactEnergyLedgerWords&&se(g).finiteCapacity)throw TypeError(`Canonical finite wall continuation requires multilevel batch wall admission`);let{acquireMlsMpmMechanicsExactMassCapture:n}=await import(`./sphG2pGpuKernel-CIH-mtMn.js`).then(e=>e.d);if(V.g2p=await n(o,{device:e,sphParticleUpload:r,transaction:B,generation:z,dt:L}),!U&&V.g2p.sourceRead.residentClock)throw TypeError(`A private chain source requires its state/clock-aware chain producer`);if(U){let e=V.g2p.sourceRead.residentClock??null,n=!!(Le===!0&&e&&e.dt!==L&&r?.physicsSubstep===0&&t?.step===r?.step&&t?.time===r?.time);U.sourceClock=n?null:e}if(U&&Te!==(V.g2p.sourceRead.residentProductMass??null))throw TypeError(`Private chain history differs from its original particle owner`);if(U&&!V.g2p.quantities&&c(r)&&!ue?.exactEnergyLedgerWords)throw TypeError(`Chain closure still requires its canonical integer-energy ledger consumer`);if(V.g2p.transaction!==B||V.g2p.generation!==z||V.g2p.dt!==L)throw TypeError(`Exact closure requires G2P from its original spatial transaction, generation and duration`);if(a.stateBuffer!==V.g2p.stateBuffer||a.mechanicsBuffer!==V.g2p.mechanicsBuffer)throw TypeError(`Exact closure input differs from its genuine G2P output`);if(!(c(r)!=null&&!V.g2p.history)&&(V.g2p.history?.sourceHandle??null)!==Te)throw TypeError(`Exact closure history differs from the original P2G/G2P input`)}if(U&&en(r?.phaseCarrierPlan||t?.phaseCarrierPlan)&&(!V?.g2p.sourceRead.energy||V.g2p.quantities))throw TypeError(`Chain phase closure requires its canonical integer mass and energy owners`);if(U&&w?.reactionCount>0&&(!V?.g2p.sourceRead.energy||V.g2p.quantities||w.energyAuthority))throw TypeError(`Chain reaction closure requires its canonical integer ledger and heat-proxy law`);if(H){if(!_(r))throw Z(`Original identity upload has no live borrow owner`);let t=r.__ulgActiveBorrowCount;if(r.__ulgActiveBorrowCount=t+1,r.__ulgActiveBorrowCount!==t+1)throw Z(`Original identity upload refused its current source borrow`);let n=!0;H.originalUploadRelease=()=>n?(n=!1,r.__ulgActiveBorrowCount=Math.max(0,r.__ulgActiveBorrowCount-1),!0):!1,H.aerosolRead=ye({device:e,transaction:B,generation:z,family:H.metadata.aerosolFamily})}f&&typeof p==`function`&&ze&&a.stateBuffer&&(qe=await ke(`schroederFarForceDeltaFusion`,()=>p({device:e,sphParticleState:t,sourceStateBuffer:a.stateBuffer,schroederFarAggregateForceApplication:f,retainOutputParticleBuffers:!0,readbackMode:R})),We.push(`schroeder-far-force-delta-fusion`));let v=nn(qe),y=v.stateBuffer||a.stateBuffer;m&&typeof h==`function`&&ze&&y&&(W=await Ue(`thermalStep`,h,()=>({...g,...V?{exactMassG2pResult:o,exactMassSpatialEpochTransaction:B,exactMassSpatialEpochGeneration:z}:{},device:e,sphParticleState:t,thermalMaterialTable:m,sphParticleUpload:r,proposalStateBuffer:y,proposalThermoBuffer:r?.thermoBuffer,sourceStateBuffer:y,sourceThermoBuffer:r?.thermoBuffer,boxDimsM:ae,dtS:L,retainOutputParticleBuffers:!0,readbackMode:R,neighborBins:v.stateBuffer?null:at,thermalResponseGraphUpload:ce||g.thermalResponseGraphUpload||null,schroederSpatialEpochGeneration:ue?z:null,schroederSpatialThermalProposal:ue,gpuTimestampRecorder:g.gpuTimestampRecorder||De})),We.push(`thermal-phase`));let x=async(e,t,n,r)=>{typeof Pe?.snapshot==`function`&&await Pe.snapshot({stage:e,stateBuffer:t||null,thermoBuffer:n||null,mechanicsBuffer:r||null})};await x(`post-mechanics-closure-input`,a?.stateBuffer,r?.thermoBuffer,a?.mechanicsBuffer),st(),typeof Ae==`function`&&await Ae({thermalStep:W,thermalSourceStateBuffer:y,thermalSourceThermoBuffer:r?.thermoBuffer??null});let S=rn(W);await x(`thermal-phase`,S.stateBuffer||a?.stateBuffer,S.thermoBuffer||r?.thermoBuffer,a?.mechanicsBuffer);let C=S.stateBuffer||v.stateBuffer||a.stateBuffer,O=S.thermoBuffer||r?.thermoBuffer,j=!!(w?.reactionCount>0&&m&&ze&&C&&O);if(j&&z&&!G&&typeof me==`function`){if(G=await ke(`spatialReactionDiscoveryProposal`,()=>me({device:e,generation:z,sphParticleState:t,sphParticleUpload:r,reactionTable:w,sourceStateBuffer:C,sourceThermoBuffer:O,sourceMechanicsBuffer:a.mechanicsBuffer,reactionMotionEnvelope:null,captureActivationObservation:!1,gpuTimestampRecorder:De,reactionDormancy:t?.reactionDormancy&&ae?{boxM:Array.from(ae,Number),uncertaintyBuffer:W?.thermalDormancy?.uncertaintyBuffer??null,uncertaintyWordOffset:W?.thermalDormancy?.uncertaintyWordOffset??0}:null})),G?.ready!==!0)throw Error(`Canonical post-thermal reaction discovery did not publish a complete authenticated stage`);We.push(`reaction-discovery`)}typeof je==`function`&&await je({spatialReactionDiscoveryProposal:G,thermalStep:W,sourceStateBuffer:C,sourceThermoBuffer:O});let P=typeof Ne==`function`&&await Ne({thermalStep:W,spatialReactionDiscoveryProposal:G})||{},ie=Object.hasOwn(P,`schroederLawQueue`)?P.schroederLawQueue:ge,le=Object.hasOwn(P,`schroederLawNeighborCandidates`)?P.schroederLawNeighborCandidates:_e,de=Object.hasOwn(P,`reactionLawInputsQuarantined`)?P.reactionLawInputsQuarantined===!0:be;if(j&&typeof T==`function`&&a.mechanicsBuffer){let s=R===bt?{readCompactReactionSummary:!1,readReactionGasSpeciesSummary:!1,readReactionProductInventory:!1,readReactionAtomResidual:!1}:{};if(rt=!!(V&&V.seals[0]?.exactEnergy&&!V.seals[0]?.exactThermal&&V.g2p.sourceRead.energy&&!w?.energyAuthority),V&&!rt){let{runSphExactReactionSourceSelectionWebGpu:n}=await import(`./sphRetiredExactStubs-pWDwmcgv.js`).then(e=>e.Q);nt=await n({device:e,thermalResult:W,thermalSourceCapture:V.tokens.get(`thermalStep`),g2pResult:o,transaction:B,generation:z,sphParticleState:t,sphParticleUpload:r,mlsMpmParticleUpload:i,thermalMaterialTable:m,reactionTable:w,dtSeconds:L,reactionDiscoveryProposal:G})}K=await Ue(`reactionStep`,T,()=>({...s,...E,...rt?{exactLedger:Object.freeze({thermalSeal:V.seals[0],sourceRead:V.g2p.sourceRead,privateLineage:!!U})}:V?{exactReactionSourceSelection:nt}:{},device:e,sphParticleState:t,mlsMpmParticleState:n,reactionTable:w,thermalMaterialTable:m,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:C,sourceThermoBuffer:O,sourceMechanicsBuffer:a.mechanicsBuffer,boxDimsM:ae,retainOutputParticleBuffers:!0,readbackMode:R,dtSeconds:L,schroederLawQueue:ie,schroederLawNeighborCandidates:le,gpuTimestampRecorder:E.gpuTimestampRecorder||De,thermalResponseGraphUpload:ce||E.thermalResponseGraphUpload||null,schroederSpatialEpochGeneration:G?z:null,schroederSpatialReactionDiscoveryProposal:G,...de?{schroederLawQueue:null,schroederLawNeighborCandidates:null}:{},requestQueueOrderedCleanupClaim:!!G,reactionParticleBinMetadataReadback:D===!0||E.reactionParticleBinMetadataReadback===!0})),nt&&(V.selectionCleanup=nt.release()),We.push(`reaction-product`)}typeof Fe==`function`&&await Fe({reactionStep:K,spatialReactionDiscoveryProposal:G});let fe=ln(K),pe=fe.any,Se=on(K),Me=Zt(W)?.queueOrderedCleanupClaims??[Zt(W)?.queueOrderedCleanupClaim].filter(Boolean),Be=Zt(K)?.queueOrderedCleanupClaims??[Zt(K)?.queueOrderedCleanupClaim].filter(Boolean),He=[...Array.isArray(Re)?Re:[],...Me,...Be],Ge=(e,t,n)=>{let r=Zt(e);if(!r||!n||!Array.isArray(t)||t.length===0)return!1;let i=r.queueOrderedRetainedOutputFinalConsumerCapability??null;if(i!=null){if(i!==n)throw Error(`retained output already has a different exact final-consumer capability`);return!0}return Object.defineProperty(r,"queueOrderedRetainedOutputFinalConsumerCapability",{value:n,enumerable:!1,configurable:!1,writable:!1}),!0},ot=r?.phaseCarrierPlan||t?.phaseCarrierPlan||null,ct=(fe.state?Se.stateBuffer:null)||S.stateBuffer||v.stateBuffer||a.stateBuffer,ut=(fe.thermo?Se.thermoBuffer:null)||S.thermoBuffer||r?.thermoBuffer,dt=(fe.mechanics?Se.mechanicsBuffer:null)||a.mechanicsBuffer;await x(`reaction-product`,ct,ut,dt);let ft=ct,mt=ut,ht=dt;if(I!=null){if(!ze||!W||!m||!k||!en(ot)||typeof M!=`function`)throw TypeError(`Condensate extraction requires the complete actual pre-transfer closure`);let t=he(r),n=ye({device:e,transaction:B,generation:z,family:t}),a=null;try{a=await ke(`condensateExtraction`,()=>ve({device:e,sourceFamily:t,sourceRead:n,expectedGeneration:t?.generation,sourceLineage:{transaction:B,generation:z,sphParticleUpload:r,mlsMpmParticleUpload:i},sourceStateBuffer:ft,sourceThermoBuffer:mt,sourceMechanicsBuffer:ht,thermalMaterialTable:m,mechanicsMaterialTable:k,declarations:I.declarations,provenance:I.provenance,targetCapacity:I.targetCapacity,absolutePressureAuthority:N.absolutePressureAuthority===!0})),Ze=Ce(a,{device:e,transaction:B,generation:z,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:ft,sourceThermoBuffer:mt,sourceMechanicsBuffer:ht}),ct=Ze.stateBuffer,ut=Ze.thermoBuffer,dt=Ze.mechanicsBuffer,We.push(`pending-condensate-extraction`)}catch(e){throw a&&xe(a),e}finally{n&&we(n)}}if(en(ot)&&(W||F)&&m&&k&&typeof M==`function`&&ze&&ct&&ut&&dt){let a=Object.freeze({particleCount:r?.particleCount,topologyEpoch:r?.topologyEpoch,identityRevision:r?.identityRevision,identityBuffer:r?.identityBuffer??null});J=await Ue(`phaseCarrierTransfer`,M,()=>({...N,phaseDormancy:(()=>{let e=N?.phaseDormancy===void 0?(g.thermalDormancy??t?.thermalDormancy)?.epsilonK>=0?{epsilonK:0}:null:N.phaseDormancy;if(!e)return null;let n=e.uncertaintyBuffer??W?.thermalDormancy?.uncertaintyBuffer??null,r=e.uncertaintyWordOffset??W?.thermalDormancy?.uncertaintyWordOffset??0;return n?{...e,uncertaintyBuffer:n,uncertaintyWordOffset:r}:e})(),...V&&!K&&V.seals[0]?.exactEnergy&&!V.seals[0]?.exactThermal?{exactLedger:Object.freeze({thermalSeal:V.seals[0],sourceRead:V.g2p.sourceRead})}:V&&K&&kt(V)?{exactLedger:Object.freeze({thermalSeal:kt(V),sourceRead:V.g2p.sourceRead,massRead:kt(V).exactLedgerReaction.carrierMassRead})}:V?{...K?{exactReactionResult:K,exactReactionSourceCapture:V.tokens.get(`reactionStep`)}:{exactThermalResult:W,exactThermalSourceCapture:V.tokens.get(`thermalStep`)},sphParticleUpload:r,mlsMpmParticleUpload:i,exactMassG2pResult:o,exactMassSpatialEpochTransaction:B,exactMassSpatialEpochGeneration:z,dtSeconds:L}:{},device:e,sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:m,mechanicsMaterialTable:k,phaseCarrierPlan:ot,sourceStateBuffer:ct,sourceThermoBuffer:ut,sourceMechanicsBuffer:dt,interfacePhaseFront:ue?ue.interfacePhaseFront??null:null,retainOutputParticleBuffers:!0,readbackMode:R,queueOrderedProducerClaims:He})),Qe=Zt(J)?.queueOrderedFinalConsumerCapability??null,Ge(W,Me,Qe),Ge(K,Be,Qe);let s=b(J);Xe=Object.freeze({schema:`peercompute.ulg.sph-phase-carrier-transfer-family-receipt.v0`,status:`phase-carrier-transfer-family-authenticated`,device:e,phaseCarrierPlan:ot,particleLineage:a,preReactionStateBuffer:C,preReactionThermoBuffer:O,postReactionStateBuffer:ft,postReactionThermoBuffer:mt,postReactionMechanicsBuffer:ht,aerosolCondensateTransition:Ze,aerosolOpticalAuthority:!1,preTransferStateBuffer:ct,preTransferThermoBuffer:ut,preTransferMechanicsBuffer:dt,postTransferStateBuffer:s.stateBuffer,postTransferThermoBuffer:s.thermoBuffer,postTransferMechanicsBuffer:s.mechanicsBuffer,reactionParticleMutationApplied:pe,reactionStateMutationApplied:fe.state,reactionThermoMutationApplied:fe.thermo});let c=!!(U&&V&&(u(r)??u(V.g2p?.sourceRead?.sourceSphUpload))&&!globalThis.__ulgDisableLedgerParcelStage);We.push(`phase-carrier-transfer-v2`),!F&&!c&&typeof Ie==`function`&&await Ie({phaseCarrierTransferStep:J,phaseCarrierTransferFamilyReceipt:Xe})}let _t=b(J),xt=Zt(J)?.queueOrderedCleanupClaim??null,X=_t.stateBuffer||(fe.state?Se.stateBuffer:null)||S.stateBuffer||v.stateBuffer||a.stateBuffer,Ct=_t.thermoBuffer||(fe.thermo?Se.thermoBuffer:null)||S.thermoBuffer||r?.thermoBuffer,wt=_t.mechanicsBuffer||(fe.mechanics?Se.mechanicsBuffer:null)||a.mechanicsBuffer;if(await x(`phase-carrier-transfer-v2`,X,Ct,wt),F){if(!J)throw TypeError(`Refinement requires the final phase-transfer producer`);Je=await Ue(`phaseSlotRefinement`,Ke,()=>({device:e,sphParticleState:t,mlsMpmParticleState:n,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:X,sourceThermoBuffer:Ct,sourceMechanicsBuffer:wt,thermalMaterialTable:m,boxDimsM:ae,readbackMode:R,phaseSlotRefinement:F,...V?{exactLedger:{phaseResult:J,phaseCapture:V.tokens.get(`phaseCarrierTransfer`),sourceRead:V.g2p.sourceRead}}:{}})),X=Je.stateBuffer,Ct=Je.thermoBuffer,wt=Je.mechanicsBuffer,We.push(`phase-slot-refinement`),await x(`phase-slot-refinement`,X,Ct,wt),Y={device:e,capability:null,started:!1,run:null,attempt:null},Y.cleanup=()=>Y.run(),Y.claim=te(St,e,{producerOutput:Y,cleanup:Y.cleanup})}let Tt=V?u(r)??u(V.g2p?.sourceRead?.sourceSphUpload):null,Et=V?.seals[V.stageNames.indexOf(`phaseSlotRefinement`)]?.exactLedgerRefinement,Dt=V?.seals[V.stageNames.indexOf(`phaseCarrierTransfer`)]?.exactLedgerPhase,At=Et??Dt,jt=!1,Mt=globalThis.__ulgLedgerParcelStage??={ran:0,noParcels:0,noPhaseLedger:0,noCapture:0};if(V?Tt?At||Mt.noPhaseLedger++:Mt.noParcels++:Mt.noCapture++,U&&Tt&&(!At||globalThis.__ulgDisableLedgerParcelStage))throw TypeError(`Chain parcel closure requires its enabled phase ledger producer`);if(Tt&&At&&!globalThis.__ulgDisableLedgerParcelStage){if(U)Ye=await Ue(`ledgerParcels`,lt,()=>({device:e,sphParticleState:t,mlsMpmParticleState:n,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:X,sourceThermoBuffer:Ct,sourceMechanicsBuffer:wt,thermalMaterialTable:m,dtSeconds:L,readbackMode:R,exactLedger:{sourceRead:V.g2p.sourceRead,phaseResult:J,phaseCapture:V.tokens.get(`phaseCarrierTransfer`),refinementResult:Je,refinementCapture:V.tokens.get(`phaseSlotRefinement`)}})),X=Ye.stateBuffer,Ct=Ye.thermoBuffer,wt=Ye.mechanicsBuffer;else{let{runSphLedgerParcelStagesWebGpu:n}=await Promise.resolve().then(()=>tt);await n({device:e,parcels:Tt,particleCount:t.particleCount,dtSeconds:L,stateBuffer:X,thermoBuffer:Ct,mechanicsBuffer:wt,massRead:At.carrierMassRead,energy:At.exactEnergy,thermalMaterialTable:m})}Mt.ran++,jt=!0,We.push(`ledger-vapor-parcel-transport`)}if((Je||U&&Ye&&Xe)&&typeof Ie==`function`&&await Ie({phaseCarrierTransferStep:J,phaseCarrierTransferFamilyReceipt:Xe,opticsTerminalBuffers:Object.freeze({stateBuffer:X,thermoBuffer:Ct})}),(W||pe||Je)&&k&&typeof A==`function`&&ze&&X&&Ct&&wt){if(q=await Ue(`mechanicsRefresh`,A,()=>({...ee,...V&&J&&V.seals[V.stageNames.indexOf(`phaseCarrierTransfer`)]?.exactLedgerPhase?{}:V&&J?{exactPhaseResult:J,exactPhaseSourceCapture:V.tokens.get(`phaseCarrierTransfer`)}:V&&K&&kt(V)?{}:V&&K?{exactReactionResult:K,exactReactionSourceCapture:V.tokens.get(`reactionStep`)}:V?.seals[0]?.exactThermal?{exactThermalResult:W,exactThermalSourceCapture:V.tokens.get(`thermalStep`),exactMassG2pResult:o,exactMassSpatialEpochTransaction:B,exactMassSpatialEpochGeneration:z,dtSeconds:L,thermalMaterialTable:m}:{},device:e,sphParticleState:t,mlsMpmParticleState:n,mechanicsMaterialTable:k,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:X,sourceThermoBuffer:Ct,sourceMechanicsBuffer:wt,preferWebGpu:oe,retainOutputParticleBuffers:!0,readbackMode:R,queueOrderedProducerClaims:[...Y?[Y.claim]:[],...xt?[xt]:Qe?[]:He]})),$e=Zt(q)?.queueOrderedFinalConsumerCapability??null,Y){if(!$e)throw TypeError(`Refinement refresh omitted its final submission capability`);Y.capability=$e}Qe||=$e,We.push(`mechanics-constitutive-refresh`)}if(Je&&!q)throw TypeError(`Refinement constitutive refresh did not execute`);if(Ge(W,Me,Qe),Ge(K,Be,Qe),Ge(J,xt?[xt]:[],$e),await x(`mechanics-constitutive-refresh`,X,Ct,sn(q).mechanicsBuffer||wt),V?.g2p.history){let t=await pt();V.g2p.validate(),V.motionHistory=await t.publishResidentProductG2pHistoryWebGpu({device:e,g2pResult:o,sphParticleUpload:r,inputResidentProductMass:Te}),et=V.motionHistory,V.motionValidate=()=>t.resolveResidentProductG2pHistoryPublication(V.motionHistory,{device:e,g2pResult:o,inputResidentProductMass:Te}),V.motionCleanup=V.motionValidate().cleanupCompletion}let Q=bn({postMechanicsParticleBuffers:a,sourceThermoBuffer:r?.thermoBuffer||null,schroederFarForceDeltaFusion:qe,thermalStep:W,schroederSpatialReactionDiscoveryProposal:G,reactionStep:K,mechanicsRefreshStep:q,phaseCarrierTransferStep:J,phaseSlotRefinementStep:Je,ledgerParcelStep:Ye,phaseCarrierPlan:ot,inputResidentProductMass:V?.motionHistory??Te,sphParticleUpload:r,mlsMpmParticleUpload:i,schroederSpatialEpochGeneration:z}),Nt=Q.inputResidentProductMass,Pt=Q.emittedResidentProductMass,Ft=!!Nt,It=!!Pt,Lt=Number(Ft)+Number(It),Rt=Lt===1?Nt||Pt:null,zt=R===bt&&d===`webgpu`,Ht=typeof Ee==`function`,Ut=!!(Ft&&It&&Nt!==Pt&&mn(Nt,Pt));if(zt&&Ht&&Ut)throw $(`No-full-readback product history rejects distinct logical views over one physical product-event buffer`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_AMBIGUOUS_ALIAS`);if(zt&&Ht&&Ft&&It&&Nt===Pt&&Q.residentProductMass?.productEventBuffer&&!gn(Q.residentProductMass,e))throw $(`No-full-readback product history cannot publish one raw handle through two logical source lanes`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_UNAUTHENTICATED_ALIAS`);let Wt=Rt?.productEventBuffer?gn(Rt,e):null,Gt=!!(zt&&Ht&&Lt===1&&Rt?.productEventBuffer&&!Wt),Kt=!!Q.productMassMergeRequired,qt=!!(Kt||Gt),Jt=!!(zt&&Ht&&qt&&(Nt?.productEventBuffer||Pt?.productEventBuffer));if(Jt){if(typeof e?.createBuffer!=`function`||typeof e?.queue?.submit!=`function`)throw $(`No-full-readback product-history promotion requires one live WebGPU device`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_DEVICE_REQUIRED`);for(let t of[Nt,Pt].filter(e=>e?.productEventBuffer))if(!hn(t,e))throw $(`No-full-readback product-history source is not owned by the closure WebGPU device`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_DEVICE_MISMATCH`)}let Yt=V&&(K||V.motionHistory)?V:H;if(qt&&Ht||Yt){let t=Yt?await pt():null,n=Yt?Object.freeze({}):null,r=Ee??t?.mergeResidentProductMassBuffersWebGpu;if(Yt&&r!==t.mergeResidentProductMassBuffersWebGpu)throw TypeError(`Captured product history requires its standard merge producer`);let i=await r({device:e,inputResidentProductMass:Nt,emittedResidentProductMass:Pt,readbackTelemetryAccumulator:it,allowHostCompactionObservation:R!==bt,...Yt?{postMechanicsSourceCapture:n}:{}});if(i&&i!==Nt&&i!==Pt&&(et=i),Yt){let r=t.resolveResidentProductMassMergeSourceCapture(i,n);if(Yt.history=i,Yt.mergeRelease=r.release,Yt.mergeRetire=()=>{let e=r.retireOwnedOutput();return Yt.motionHistory?.destroyResidentProductMassBuffers(),e},Yt.mergeValidate=()=>t.resolveResidentProductMassMergeSourceCapture(i,n),H&&Yt===V&&(H.mergeValidate=Yt.mergeValidate),r.device!==e||r.inputResidentProductMass!==Nt||r.emittedResidentProductMass!==Pt)throw Z(`Current closure merged a different product history pair`)}if(Jt&&(!gn(i,e)||Gt&&i===Rt||Kt&&(i===Nt||i===Pt)))throw $(`No-full-readback product-history merge did not publish a distinct same-device GPU-count authority`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_PROMOTION_INVALID`);Q=Object.freeze({...Q,residentProductMass:i,productMassMergeRequired:Yt?!1:!i,productMassStatus:i?`resident-product-mass-merged-gpu-resident`:`resident-product-mass-merge-failed`})}let Xt=[[`schroeder-far-force-delta-fusion`,qe],[`schroeder-spatial-thermal-proposal`,W?ue:null],[`thermal-step`,W],[`schroeder-spatial-reaction-discovery-proposal`,G],[`reaction-step`,K],...Ze?[[`condensate-extraction`,{backend:`webgpu`,fullParticleReadbackFree:!0,mapAsyncCount:1,readbackBytes:64,hostQueueFenceCount:0}]]:[],[`phase-carrier-transfer`,J],[`phase-slot-refinement`,Je],[`ledger-vapor-parcel-transport`,Ye],[`mechanics-refresh`,q]].filter(([,e])=>!!e).map(([e,t])=>[e,Zt(t)]);for(let[e,t]of Xt)it.merge(t,e);typeof Pe?.snapshot==`function`&&Pe.enabled!==!1&&it.markUnknown(`stage-mechanics-tracer`);let Qt=Xt.some(([,e])=>e?.fullParticleReadbackPerformed===!0||e?.fullReadbackPerformed===!0),$t=!!(d===`webgpu`&&!Qt&&Xt.every(([,e])=>e?.backend===`webgpu`&&e?.fullParticleReadbackFree===!0)),tn=!!($t&&Q.ready===!0&&Q.productMassMergeRequired!==!0&&Q.stateBuffer&&Q.thermoBuffer&&Q.mechanicsBuffer);if(U){let t=Zt(q),n=U.seals[0];if(U.wallRecord=n.exactFiniteWall??null,se(g).finiteCapacity&&!U.wallRecord)throw TypeError(`Finite wall chain requires its genuine canonical wall successor`);let a=U.seals[U.stageNames.indexOf(`phaseCarrierTransfer`)],o=U.seals[U.stageNames.indexOf(`reactionStep`)]?.exactLedgerReaction,s=U.seals[U.stageNames.indexOf(`phaseSlotRefinement`)],c=s?.exactLedgerRefinement,l=U.seals[U.stageNames.indexOf(`ledgerParcels`)];if(U.parcelRecord=l?.exactLedgerParcels??null,Tt&&(!U.parcelRecord||l.sourcePredecessorSeal!==(s??a))||!t?.authorityValidationBuffer||!Q.ready||K&&!o?.validationBuffer||Je&&(!c||!s.refinementValidationBuffer||s.sourcePhaseSeal!==a)||J&&(!a?.exactLedgerPhase||!a.phaseValidationBuffer))throw TypeError(`Chain closure requires captured thermal/refresh completion and reaction/phase rollback integration`);U.producer.validate();for(let e of U.seals)e.validate();let u=V&&!V.g2p.quantities?V.g2p.sourceRead.energy:null;U.energy=U.parcelRecord?.exactEnergy??c?.exactEnergy??a?.exactLedgerPhase?.exactEnergy??o?.exactEnergy??(n.exactThermal?null:n.exactEnergy??null),U.massRead=U.parcelRecord?.carrierMassRead??c?.carrierMassRead??a?.exactLedgerPhase?.carrierMassRead??o?.carrierMassRead??null;let d=U.massRead??(V?.g2p.sourceRead.energy?V.g2p.sourceRead.read:null);U.lineageRecord=o?.lineageRecord??null;let{prepareSchroederSpatialChainClosure:f}=await import(`./schroederSpatialChainClosureGpu-e2ZCGZp8.js`);U.finalization=f({device:e,capture:U.producer,residualSourceControlBuffer:V?.g2p.sourceRead.residualMechanicsSource?.controlBuffer??null,clockOrigin:U.clockOrigin,sourceClock:U.sourceClock,original:{stateBuffer:r.stateBuffer,thermoBuffer:r.thermoBuffer,mechanicsBuffer:i.mechanicsBuffer},candidate:Q,refreshValidationBuffer:t.authorityValidationBuffer,thermalValidationBuffer:n?.exactThermal?.validationBuffer??t.authorityValidationBuffer,originalQuantities:V?.g2p.sourceRead.quantities??null,candidateQuantities:V?.seals.at(-1)?.exactMechanics??null,originalEnergy:u,candidateEnergy:U.energy,originalMassRead:d?V.g2p.sourceRead.read:null,candidateMassRead:d,parcelRecord:U.parcelRecord,wallRecord:U.wallRecord,lineageRecord:U.lineageRecord,sourceResidualHistory:V?.g2p.sourceRead.residualHistory??null,emittedResidualLedger:o?.residualLedger??null,phaseCandidateMassRead:a?.exactLedgerPhase?.carrierMassRead??null,refinementValidationBuffer:s?.refinementValidationBuffer??null,phasePredecessorMassRead:o?.carrierMassRead??V?.g2p.sourceRead.read??null,reactionValidationBuffer:o?.validationBuffer??null,sourceHistoryRead:V?.g2p.sourceRead.residentProductHistoryRead??null,candidateHistory:Q.residentProductMass??null,phaseValidationBuffer:a?.phaseValidationBuffer??null,phaseLineageCount:J?.lineageCount??0});let p=e.createCommandEncoder();U.finalization.encode(p),U.producer.validate();for(let e of U.seals)e.validate();e.queue.submit([p.finish()])}let an={schema:gt,status:U?`post-mechanics-closure-awaiting-chain-admission`:Q.ready&&!Q.productMassMergeRequired?`post-mechanics-closure-complete`:`post-mechanics-closure-incomplete`,backend:d,authoritativeStageOrder:Object.freeze((Je?Object.freeze(vt.flatMap(e=>e===`phase-carrier-transfer-v2`?[e,`phase-slot-refinement`]:[e])):Ze?yt:vt).flatMap(e=>e===`mechanics-constitutive-refresh`&&jt?[`ledger-vapor-parcel-transport`,e]:[e])),executedStageOrder:Object.freeze([...We]),stageMechanicsTrace:typeof Pe?.result==`function`?Pe.result():{schema:`peercompute.ulg.sph-stage-mechanics-trace.v0`,status:Pe?`stage-mechanics-trace-tracer-malformed`:`stage-mechanics-trace-tracer-absent`,stages:[]},schroederFarForceDeltaFusion:qe,thermalStep:W,reactionStep:K,mechanicsRefreshStep:q,phaseCarrierTransferStep:J,phaseSlotRefinementStep:Je,ledgerParcelStep:Ye,phaseCarrierPlan:ot,continuation:Q,residentProductMass:Q.residentProductMass,generation:Q.generation,readbackMode:R,fullParticleReadbackPerformed:Qt,fullParticleReadbackFree:$t,residentContinuationReady:!U&&tn,...U?{chainAdmissionControlBuffer:U.finalization.controlBuffer}:{},...it.snapshot(),scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},cn=Object.freeze([...new Set([...Qe?[]:He,...xt&&!$e?[xt]:[]])]);Object.defineProperty(an,"queueOrderedCleanupClaims",{value:cn,enumerable:!1}),Object.defineProperty(an,"phaseCarrierTransferFamilyReceipt",{value:Xe,enumerable:!1}),Qe&&Object.defineProperty(an,"queueOrderedFinalConsumerCapability",{value:Qe,enumerable:!1}),Object.defineProperty(an,"queueOrderedFinalConsumerCapabilities",{value:Object.freeze({upstream:Qe,phaseCarrierOutput:$e}),enumerable:!1});let un=Cn(an,{device:e,postMechanicsParticleBuffers:a,sphParticleUpload:r,mlsMpmParticleUpload:i,aerosolCondensateTransition:Ze,transaction:B,generation:z});if(U&&(un.chainCapture=U),Ve&&(un.phaseSlotCapture=Ve,un.phaseSlotRefinementStep=Je,un.phaseSlotQueueRetirement=Y),V&&(un.exactMassCapture=V,Ot(un)),H){for(let e of[`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`])if(!Q[e]||!H.seals.some(t=>t.output[e]===Q[e]))throw Z(`Captured current ${e} was not produced by a standard closure stage`);let t=H.metadata.epochIdentity,n={schema:r.schema,status:`webgpu-uploaded`,...t,particleCount:H.metadata.particleCount,aerosolFamily:H.metadata.aerosolFamily,identityRevision:r.identityRevision,stateBuffer:Q.stateBuffer,thermoBuffer:Q.thermoBuffer,identityBuffer:r.identityBuffer,stateStrideBytes:r.stateStrideBytes,thermoStrideBytes:r.thermoStrideBytes,identityStrideBytes:r.identityStrideBytes,stateBufferByteLength:Q.stateBuffer.size,thermoBufferByteLength:Q.thermoBuffer.size,identityBufferByteLength:r.identityBuffer?.size,ownsStateBuffer:!1,ownsThermoBuffer:!1,ownsIdentityBuffer:!1};if(!V&&!_(n))throw Z(`Current closure upload could not install its borrow lifecycle`);let a=Object.freeze({schema:i.schema,status:`webgpu-uploaded`,...t,particleCount:H.metadata.particleCount,mechanicsBuffer:Q.mechanicsBuffer,mechanicsStrideBytes:i.mechanicsStrideBytes,mechanicsBufferByteLength:Q.mechanicsBuffer.size,ownsMechanicsBuffer:!1});H.packet=Object.freeze({...H.metadata,exactInventory:!!V,sphParticleUpload:Object.freeze(n),mlsMpmParticleUpload:a,stateBuffer:Q.stateBuffer,thermoBuffer:Q.thermoBuffer,mechanicsBuffer:Q.mechanicsBuffer,residentProductMass:Q.residentProductMass,productCountDescriptor:Q.residentProductMass?Oe(Q.residentProductMass,e):null}),Q.residentProductMass&&H.sourceSnapshots.push([Q.residentProductMass,Object.freeze(Object.fromEntries([`productEventBuffer`,`productEventBufferByteLength`,`productEventRowCount`,`productEventStrideFloats`,`productEventStrideBytes`].map(e=>[e,Q.residentProductMass[e]])))]),un.gasSourceCapture=H,Vt(un)}return ne!=null&&(await Bt(an,ne,ke,it),Ze=un.aerosolCondensateTransition),Object.defineProperty(an,"aerosolCondensateTransition",{value:Ze,enumerable:!1}),an}catch(t){let n=q??He.get(`mechanicsRefresh`);Y&&!Zt(n)?.queueOrderedFinalConsumerCapability&&O(Y.claim,e,{producerOutput:Y,cleanup:Y.cleanup}),$e??=Zt(n)?.queueOrderedFinalConsumerCapability??null,Qe??=$e;for(let e of[W??He.get(`thermalStep`),K??He.get(`reactionStep`)]){let t=Zt(e);(t?.queueOrderedCleanupClaims??[t?.queueOrderedCleanupClaim].filter(Boolean)).length&&Qe&&!t.queueOrderedRetainedOutputFinalConsumerCapability&&(t.queueOrderedRetainedOutputFinalConsumerCapability=Qe)}if(U&&(t.chainClosureCleanupCompletion=j(e,()=>Ft(U)),t.chainClosureCleanupCompletion.catch(()=>{})),Lt(V),Ve){for(let e of Ve.seals)e.release();Ve.released=!0}if(nt&&(V.selectionCleanup=nt.release()),H){if(!H.exactCapture){for(let e of H.seals)e.release();H.mergeRelease?.()}H.originalUploadRelease?.(),H.aerosolRead&&we(H.aerosolRead)}Ze&&Se(Ze),st(),G?.destroy?.();let o=null,s={schema:`peercompute.ulg.mls-mpm-post-mechanics-failure-cleanup.v1`,status:`post-mechanics-failure-cleanup-pending-owner-fence`,releasedOwnerFamilyCount:0,releasedComponentCount:0,releasedResidentProductMassCount:0,rawDestroyedBufferCount:0,blockers:[]},c=new Promise(e=>{o=e});throw Object.defineProperty(s,"completion",{value:c,enumerable:!1}),t&&(typeof t==`object`||typeof t==`function`)&&(Qe&&Object.defineProperty(t,"queueOrderedFinalConsumerCapability",{value:Qe,enumerable:!1,configurable:!0}),Object.defineProperty(t,"queueOrderedFinalConsumerCapabilities",{value:Object.freeze({upstream:Qe,phaseCarrierOutput:$e}),enumerable:!1,configurable:!0}),Object.defineProperty(t,"queueOrderedCleanupClaims",{value:Object.freeze([]),enumerable:!1,configurable:!0}),Object.defineProperty(t,"postMechanicsCleanupReceipt",{value:s,enumerable:!1,configurable:!0}),Object.defineProperty(t,"postMechanicsCleanupCompletion",{value:c,enumerable:!1,configurable:!0})),P(e,async()=>{try{await Promise.all([...V?.seals.map(e=>e.sourceCleanupCompletion?.())??[],V?.selectionCleanup,V?.motionCleanup,t?.exactHistoryPublicationCleanupCompletion,t?.exactThermalSourceCleanupCompletion,t?.exactReactionSourceCleanupCompletion,t?.exactReactionStepCleanupCompletion,t?.exactMechanicsRefreshCleanupCompletion]);let e=vn({postMechanicsParticleBuffers:a,sphParticleUpload:r,mlsMpmParticleUpload:i,schroederFarForceDeltaFusion:qe,thermalStep:W??He.get(`thermalStep`),reactionStep:K??He.get(`reactionStep`),mechanicsRefreshStep:q??He.get(`mechanicsRefresh`),phaseCarrierTransferStep:J??He.get(`phaseCarrierTransfer`),phaseSlotRefinementStep:Je??He.get(`phaseSlotRefinement`),ledgerParcelStep:Ye??He.get(`ledgerParcels`),inputResidentProductMass:Te,replacementResidentProductMass:et});Object.assign(s,{...e,blockers:[...e.blockers||[]]}),await Promise.resolve(e.completion).then(e=>{Object.assign(s,{...e,blockers:[...e.blockers||[]]}),o(s)})}catch(e){s.status=`post-mechanics-failure-cleanup-blocked`,s.blockers.push({reason:String(e)}),o(s)}}),t}}g({validateMlsMpmPostMechanicsContinuationClaim:Mn});export{dn as C,Rn as S,We as T,sn as _,pn as a,rn as b,en as c,Rt as d,Xt as f,tn as g,Wt as h,On as i,ln as l,It as m,Kt as n,In as o,an as p,Ut as r,fn as s,jn as t,un as u,on as v,ut as w,Ln as x,nn as y};
import{n as e}from"./chunk-QTnfLwEv.js";import{$r as t,Qr as n,c as r}from"./src-d8EMDSVw.js";import{t as i}from"./sphExactMassWgsl-quqzAZyn.js";import{E as a,F as o,I as s,P as c,R as l,S as u,U as d,_n as f,l as p,u as m,vn as h,vt as g,y as _}from"./sphGpuBuffers-DHkEHHmo.js";import{D as v,S as y,T as b,a as x,b as S,c as C,f as w,l as T,n as E,o as D,p as O,u as k,v as A,y as j}from"./webgpuComputeLayout-BsXzVqBb.js";import{i as M,o as N,s as P,t as F}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{o as ee}from"./thermalEnvironmentAuthority-BPldQPvv.js";import{a as I,d as L,n as R,r as z,t as te}from"./sphExactThermalEnergyWgsl-Vn1hPWeX.js";import{a as B,o as V,r as ne,t as re}from"./sphExactMassInventoryGpu-BpmFc0xl.js";import{j as ie}from"./schroederSpatialEpochGpu-BRoobnpi.js";import{r as ae}from"./sphGpuReadbackTelemetry-C5LssH1n.js";import{O as oe}from"./schroederSpatialEpochTransaction-2A7hzNL3.js";import{C as se,a as ce,c as le,f as ue,g as de,m as fe,n as pe,r as me,s as he,u as ge,v as _e}from"./sphAerosolParcelGpu-CXov9Z1L.js";import{f as ve,l as ye,o as be}from"./sphResidentProductHistoryGpu-zEPGkRta.js";import{a as xe,f as Se,i as Ce,m as we,p as Te,r as Ee,u as De}from"./sphPhaseCarrierTransferGpu-4-jd2Aa5.js";import{r as Oe}from"./sphReactionGpuSummary-1A4NZcgw.js";import{n as ke,r as Ae}from"./lawDagEpochScheduler-v398SsHK.js";import{r as je}from"./sphPostSeparationThermalBinAuthority-BCIsxra6.js";import{t as Me}from"./sphMlsMpmKernelBundleLoader-CtlAhRLo.js";const Ne=`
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
`,Pe=`
struct LedgerParams {
  particle_count: u32, lineage_capacity: u32, assignment_count: u32, mass_offset: u32,
  segment_count: u32, pad0: u32, pad1: u32, pad2: u32,
};
`,Fe=`const PREPARED_STRIDE: u32 = 10u;`,Ie=`
${i(R)}
${L(R)}
${Pe}
${Fe}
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
${Ne}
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
`,Le=`
${Pe}
${Fe}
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
`;function Re({device:e,particleCount:t,lineageCapacity:n,assignmentRowCount:r,massRead:i,energy:a,preparationBuffer:o,evidenceBuffer:s,segmentBuffer:c,segmentCount:l,outStateBuffer:u,outThermoBuffer:d,outMechanicsBuffer:f}={}){if(!a||a.rowCount!==t||i?.rowCount!==t||i.format!==a.format||a.format.wordCount!==z||a.format.quantumExponent!==R.quantumExponent||a.energyBuffer?.size!==I(t)*4||t!==n*4||i.byteOffset%4!=0)throw TypeError(`Phase-slot ledger requires aligned standard integer mass and energy records`);if(!s||s.size<32)throw TypeError(`Phase-slot ledger requires retained validation`);for(let t of[a.energyBuffer,o,s,c,u,d,f])if(N(t)!==e)throw TypeError(`Phase-slot ledger requires same-device storage`);let p=ne({device:e,sourceRead:i}),m=[],h=(t,n,r=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST)=>{let i=M(e.createBuffer({label:t,size:n,usage:r}),e);return m.push(i),i},g=!1,_=!1,v=!1,y=null;try{let b=h(`ulg-phase-slot-integer-energy`,a.energyBuffer.size),x=h(`ulg-phase-slot-integer-projections`,r*32),S=h(`ulg-phase-slot-integer-params`,32,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST);e.queue.writeBuffer(S,0,new Uint32Array([t,n,r,i.byteOffset/4,l,0,0,0]));let w=T(e,{cacheKey:`ulg-phase-slot-ledger-prepare.v4`,label:`ulg-phase-slot-ledger-prepare`,code:Ie,entryPoint:`prepare_ledger`,bindings:[`read-only-storage`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`read-only-storage`,`storage`,`read-only-storage`,`read-only-storage`,`storage`,`uniform`,`storage`].map((e,t)=>D(t,e))}),E=T(e,{cacheKey:`ulg-phase-slot-ledger-project.v3`,label:`ulg-phase-slot-ledger-project`,code:Le,entryPoint:`project_ledger`,bindings:[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`uniform`].map((e,t)=>D(t,e))}),O=(t,n)=>C(e,{layout:t.bindGroupLayout,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))}),k=(e,t,n)=>{let i=e.beginComputePass({label:t.label});i.setPipeline(t.pipeline),i.setBindGroup(0,n),i.dispatchWorkgroups(Math.ceil(r/64)),i.end()};return Object.freeze({encodePrepare(e,{slotAssignmentBuffer:t,spareLineagesBuffer:n,sourceThermoBuffer:r}){if(g||_)throw Error(`Phase-slot ledger preparation is single-use`);_=!0,e.copyBufferToBuffer(i.buffer,i.byteOffset,p.buffer,0,p.buffer.size),e.copyBufferToBuffer(a.energyBuffer,0,b,0,b.size);let l=O(w,[t,n,o,i.buffer,p.buffer,a.energyBuffer,b,r,c,x,S,s]);y=O(E,[t,n,o,x,u,d,f,S]),k(e,w,l)},encodeProject(e){if(g||!_||v)throw Error(`Phase-slot ledger projection requires its prepared candidate`);v=!0,k(e,E,y)},commit(){if(g||!v)throw Error(`Phase-slot ledger commit requires its encoded candidate`);g=!0,S.destroy(),x.destroy();let n=p.commit(),r=re({family:n,device:e});B(n);let i=!1;return Object.freeze({carrierMassRead:r,exactEnergy:Object.freeze({energyBuffer:b,format:a.format,rowCount:t}),transferExactEnergy(){if(i)throw Error(`Phase-slot energy was already adopted`);i=!0},get energyAdopted(){return i}})},abandon(){if(g)return!1;g=!0,p.abandon();for(let e of m)e.destroy();return!0},releaseUnadopted(e){return V(e.carrierMassRead,{deferInBurst:!0}).then(()=>{e.energyAdopted||b.destroy()})}})}catch(e){p.abandon();for(let e of m)e.destroy();throw e}}ke(`phase-slot-refinement`);const ze=`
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
${Ne}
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
`;function Be(e,t,n=0){if(!Number.isSafeInteger(e)||e<n||e>16777215)throw RangeError(`${t} must be an exactly representable nonnegative f32 integer`);return e}function H(e,{lineageCapacity:t,firstSpareLineage:n,spareCount:r,assignmentRowCount:i,thermalMaterialTable:a,boxDimsM:o,admissionApproved:s=!1,exactLedger:c=null}={}){let l=Be(t,`lineageCapacity`,1),u=Be(l*4,`particleCount`,4),d=Be(n,`firstSpareLineage`),f=Be(r,`spareCount`,1),p=Be(i,`assignmentRowCount`,1);if(d+f>l)throw RangeError(`Split reserve exceeds the phase-lane stride`);if(!Array.isArray(o)||o.length!==3||o.some(e=>!Number.isFinite(e)||!(Math.fround(e)>0)||!Number.isFinite(Math.fround(e))))throw RangeError(`Phase-slot materialization requires finite positive box dimensions`);let m=a?.segments;if(!(m instanceof Float32Array)||m.length===0||m.length%12!=0)throw TypeError(`Phase-slot materialization requires packed thermal segments`);if(e.limits.maxStorageBuffersPerShaderStage<11)throw RangeError(`Phase-slot materialization requires the resident device storage limits`);let h=Math.max(8,1<<Math.ceil(Math.log2(Math.max(8,p*2)))),g=(u+f+h*12)*4,_=p*160;if([u*32,u*48,u*128,_,g,m.byteLength].some(t=>t>e.limits.maxBufferSize||t>e.limits.maxStorageBufferBindingSize)||Math.ceil(p/64)>e.limits.maxComputeWorkgroupsPerDimension)throw RangeError(`Phase-slot materialization exceeds resident device buffer or dispatch limits`);let v=[],y=Ae({scopeId:`schroeder-phase-slot-materializer`}),b=new Map,x=(t,n,r=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,i=!1)=>{let a=M(e.createBuffer({label:`ulg-phase-slot-${t}`,size:n,usage:r}),e);return v.push(a),i&&b.set(a,y.issue(a,{label:`phase-slot-transient:${t}`,producer:`phase-slot-refinement`})),a},S=null,w=!1,E=!1,O=new Set,k=e=>{if(!O.has(e)){let t=b.get(e);t&&(y.release(t,{by:`phase-slot-materializer`,allowAlreadyReleased:!0}),b.delete(e)),e.destroy(),O.add(e)}},A=()=>{if(w)return;S?.abandon();let e=null;for(let t of v)try{k(t)}catch(t){e??=t}if(e)throw e;y.assertDrained({requireAllReleased:!0}),w=!0};try{let t=x(`state`,u*32),n=x(`thermo`,u*48),r=x(`mechanics`,u*128),i=x(`preparation`,_,void 0,!0),a=x(`claims`,g,void 0,!0),y=x(`evidence`,32),b=x(`segments`,m.byteLength,void 0,!0);e.queue.writeBuffer(b,0,m);let j=x(`params`,48,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,!0),M=new ArrayBuffer(48),N=s===!0|(c?2:0);new Uint32Array(M).set([u,l,d,f,p,m.length/12,N,h-1]),new Float32Array(M).set([...o,0],8),e.queue.writeBuffer(j,0,M);let P=[D(0,`read-only-storage`),D(4,`read-only-storage`),D(11,`uniform`),D(12,`storage`)],F=[D(0,`read-only-storage`),D(1,`read-only-storage`),D(2,`read-only-storage`),D(3,`read-only-storage`),D(4,`read-only-storage`),D(5,`read-only-storage`),D(6,`storage`),D(10,`storage`),D(11,`uniform`),D(12,`storage`)],ee=[D(0,`read-only-storage`),D(1,`read-only-storage`),D(2,`read-only-storage`),D(3,`read-only-storage`),D(4,`read-only-storage`),D(6,`storage`),D(7,`storage`),D(8,`storage`),D(9,`storage`),D(10,`storage`),D(11,`uniform`),D(12,`storage`)],I=T(e,{cacheKey:`ulg-phase-slot-materialization-v3-claim`,code:ze,entryPoint:`claim`,bindings:P,label:`ulg-phase-slot-claim`}),L=T(e,{cacheKey:`ulg-phase-slot-materialization-v3-prepare`,code:ze,entryPoint:`prepare`,bindings:F,label:`ulg-phase-slot-prepare`}),R=T(e,{cacheKey:`ulg-phase-slot-materialization-v3-materialize`,code:ze,entryPoint:`materialize`,bindings:ee,label:`ulg-phase-slot-materialize`});return c&&(S=Re({device:e,particleCount:u,lineageCapacity:l,assignmentRowCount:p,spareCount:f,massRead:c.massRead,energy:c.energy,preparationBuffer:i,evidenceBuffer:y,segmentBuffer:b,segmentCount:m.length/12,outStateBuffer:t,outThermoBuffer:n,outMechanicsBuffer:r})),Object.freeze({ledgerStage:S,stateBuffer:t,thermoBuffer:n,mechanicsBuffer:r,evidenceBuffer:y,particleCount:u,admittedParticleCountDelta:0,identityPreserved:!0,requiresConstitutiveRefresh:!0,destroy:A,cleanupSubmittedWork(){for(let e of v)[t,n,r,y].includes(e)||k(e)},destroyOutputParticleBufferComponents(e={}){let i=null;for(let[a,o]of Object.entries({state:t,thermo:n,mechanics:r}))if(e[a]===!0)try{k(o)}catch(e){i??=e}if([t,n,r].every(e=>O.has(e)))try{k(y)}catch(e){i??=e}if(i)throw i;return!0},encode(o,{sourceStateBuffer:s,sourceThermoBuffer:c,sourceMechanicsBuffer:l,slotAssignmentBuffer:d,spareLineagesBuffer:m}){if(w||E||O.size)throw Error(`Phase-slot candidate is single-use and must remain live through its consumer fence`);let h=[s,c,l,d,m],g=[u*32,u*48,u*128,p*128,f*4];for(let e=0;e<h.length;e++)if(!h[e]||h[e].size<g[e])throw RangeError(`Phase-slot input buffer is missing or undersized`);E=!0,typeof o.clearBuffer==`function`&&o.clearBuffer(a,0,a.size),o.copyBufferToBuffer(s,0,t,0,t.size),o.copyBufferToBuffer(c,0,n,0,n.size),o.copyBufferToBuffer(l,0,r,0,r.size);let _=Math.ceil(p/64),v=C(e,{layout:I.bindGroupLayout,entries:[{binding:0,resource:{buffer:d}},{binding:4,resource:{buffer:m}},{binding:11,resource:{buffer:j}},{binding:12,resource:{buffer:a}}]}),x=C(e,{layout:L.bindGroupLayout,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:s}},{binding:2,resource:{buffer:c}},{binding:3,resource:{buffer:l}},{binding:4,resource:{buffer:m}},{binding:5,resource:{buffer:b}},{binding:6,resource:{buffer:i}},{binding:10,resource:{buffer:y}},{binding:11,resource:{buffer:j}},{binding:12,resource:{buffer:a}}]}),T=C(e,{layout:R.bindGroupLayout,entries:[{binding:0,resource:{buffer:d}},{binding:1,resource:{buffer:s}},{binding:2,resource:{buffer:c}},{binding:3,resource:{buffer:l}},{binding:4,resource:{buffer:m}},{binding:6,resource:{buffer:i}},{binding:7,resource:{buffer:t}},{binding:8,resource:{buffer:n}},{binding:9,resource:{buffer:r}},{binding:10,resource:{buffer:y}},{binding:11,resource:{buffer:j}},{binding:12,resource:{buffer:a}}]}),D=o.beginComputePass({label:I.label});D.setPipeline(I.pipeline),D.setBindGroup(0,v),D.dispatchWorkgroups(_),D.end();let k=o.beginComputePass({label:L.label});k.setPipeline(L.pipeline),k.setBindGroup(0,x),k.dispatchWorkgroups(_),k.end(),S?.encodePrepare(o,{slotAssignmentBuffer:d,spareLineagesBuffer:m,sourceThermoBuffer:c});let A=o.beginComputePass({label:R.label});A.setPipeline(R.pipeline),A.setBindGroup(0,T),A.dispatchWorkgroups(_),A.end(),S?.encodeProject(o)}})}catch(e){throw A(),e}}const U=new WeakMap,W=new WeakSet,Ve=new WeakSet,He=k({producerFamily:`phase-slot-refinement-scratch`});function Ue(e){if(e==null)return{};if(!Ve.has(e))throw TypeError(`Unknown phase-slot refinement producer`);return e}function We(e,t){let n=U.get(t);if(!n||n.result!==e)throw Error(`Unknown phase-slot refinement source capture`);return n.validate(),n}async function Ge(e){let{device:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i,mlsMpmParticleUpload:a,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,thermalMaterialTable:l,boxDimsM:d,phaseSlotRefinement:m,postMechanicsSourceCapture:g,readbackMode:_}=e,v=e.exactLedger??null,y=null;if(v){if(y=Ee(v.phaseResult,v.phaseCapture),!y.exactLedgerPhase||y.inputs.device!==t||y.inputs.sphParticleState!==n||y.inputs.mlsMpmParticleState!==r||y.output.stateBuffer!==o||y.output.thermoBuffer!==s||y.output.mechanicsBuffer!==c)throw TypeError(`Phase-slot ledger requires its genuine current integer phase output`)}else p(e,`Phase-slot refinement`);if(!g||U.has(g)||!m||W.has(m))throw TypeError(`Phase-slot refinement requires a fresh captured request`);if(_!==`no-full-readback`||m.sourceSphParticleUpload!==i||m.sourceMlsMpmParticleUpload!==a)throw TypeError(`Phase-slot refinement requires its original resident source family`);let x=n.particleCount,S=[n,r,i,a].map(e=>{if(e?.particleCount!==x)throw RangeError(`Phase-slot source counts disagree`);return e.phaseCarrierPlan}),C=S.map(e=>f(e,x));if(!C[0]||S.some(e=>e?.phaseLaneCount!==4)||C.some(e=>!h(e,C[0])))throw RangeError(`Phase-slot refinement requires matching four-lane split reserves`);for(let e of[o,s,c,i.identityBuffer])if(!e||N(e)!==t)throw TypeError(`Phase-slot refinement requires same-device captured source buffers`);let w=m.particleStorageSlotAssignment?{...m.particleStorageSlotAssignment}:null,T=m.spareLineagesBuffer;if(w?.preservePhaseSlots!==!0||!w.slotAssignmentBuffer||w.status!==`schroeder-particle-storage-slot-assignment-submitted`||w.particleStorageSlotAssignmentAdmissionApproved!==!0)throw TypeError(`Phase-slot refinement requires admitted fixed-slot assignments`);for(let e of[w.slotAssignmentBuffer,T])if(!e||N(e)!==t)throw TypeError(`Phase-slot refinement requires same-device assignment and spare buffers`);let{schroederParticleStorageMaterializationAdmissionAllowsApplication:E}=await import(`./schroederHierarchyGpu-DnbIhp_j.js`).then(e=>e.t);if(!E({particleStorageMaterializationAdmission:m.particleStorageMaterializationAdmission,particleStorageSlotAssignment:w,assignmentRowCount:w.allocationRowCount}).approved)throw TypeError(`Phase-slot refinement has no StateManager materialization admission`);W.add(m),U.set(g,null);let D=Ae({scopeId:`phase-slot-refinement`,epoch:Number(w?.slotAssignmentEpoch??0)}),k=H(t,{lineageCapacity:S[0].lineageCapacity,firstSpareLineage:C[0].firstLineageIndex,spareCount:C[0].count,assignmentRowCount:w.allocationRowCount,thermalMaterialTable:l,boxDimsM:d,admissionApproved:!0,exactLedger:y?{massRead:y.exactLedgerPhase.carrierMassRead,energy:y.exactLedgerPhase.exactEnergy}:null}),A=D.issue(k,{label:`phase-slot-materializer-scratch`,producer:`runSchroederPhaseSlotRefinementWebGpu`,expectedConsumers:[`queue-ordered-cleanup`],onRelease:()=>k.cleanupSubmittedWork()}),j=!1,M=null;try{let e=t.createCommandEncoder({label:`ulg-phase-slot-refinement`});k.encode(e,{sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,slotAssignmentBuffer:w.slotAssignmentBuffer,spareLineagesBuffer:T}),b(He,t,[e.finish()],{producerOutput:k,cleanup:()=>D.release(A,{by:`queue-ordered-cleanup`,allowAlreadyReleased:!0})}),j=!0,v&&(u(v.sourceRead,[k.stateBuffer,k.thermoBuffer],{mechanicsBuffers:[k.mechanicsBuffer]}),M=k.ledgerStage.commit());let d={schema:`peercompute.ulg.schroeder-phase-slot-refinement.v1`,status:`phase-slot-refinement-awaiting-constitutive-refresh`,backend:`webgpu`,particleCount:x,identityPreserved:!0,requiresConstitutiveRefresh:!0,stateBuffer:k.stateBuffer,thermoBuffer:k.thermoBuffer,mechanicsBuffer:k.mechanicsBuffer,evidenceBuffer:k.evidenceBuffer,stateBufferByteLength:x*32,thermoBufferByteLength:x*48,mechanicsBufferByteLength:x*128,ownsStateBuffer:!0,ownsThermoBuffer:!0,ownsMechanicsBuffer:!0,fullParticleReadbackFree:!0,fullParticleReadbackPerformed:!1,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0,leaseScopeSnapshot:()=>D.snapshot(),destroyOutputParticleBufferComponents:k.destroyOutputParticleBufferComponents,destroyOutputParticleBuffers(){return k.destroyOutputParticleBufferComponents({state:!0,thermo:!0,mechanics:!0})}},f=De(d,{device:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i,mlsMpmParticleUpload:a,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,thermalMaterialTable:l,phaseSlotRefinement:m,...v?{exactLedger:v}:{}},{onLastRelease:M?()=>{k.ledgerStage.releaseUnadopted(M).catch(()=>{})}:null});return U.set(g,Object.freeze({...f,refinementValidationBuffer:k.evidenceBuffer,validate(){if(f.validate(),d.evidenceBuffer!==k.evidenceBuffer)throw TypeError(`Captured refinement validation was replaced`);return!0},...M?{exactLedgerRefinement:M,sourcePhaseSeal:y}:{}})),Ve.add(d),d}catch(e){throw M&&k.ledgerStage.releaseUnadopted(M).catch(()=>{}),j?O(t,()=>{D.release(A,{by:`error-deferred-destroy`,allowAlreadyReleased:!0}),k.destroy()}):(D.release(A,{by:`error-immediate-destroy`,allowAlreadyReleased:!0}),k.destroy()),e}}const Ke=Object.freeze({gasConstantVaporJPerKgK:461.5,waterDensityKgPerM3:1e3,surfaceTension:Object.freeze({a:.0761,b:155e-6}),latentHeat:Object.freeze({a:2501e3,b:2370}),saturation:Object.freeze({e0:611.2,a:17.67,b:243.5}),diffusivity:Object.freeze({d0:211e-7,exponent:1.94,p0:101325}),conductivity:Object.freeze({a:5.69,b:.017}),meanFreePath:Object.freeze({l0:66e-9,p0:101325,t0:293.15}),massAccommodation:1,thermalAccommodation:1,waterSpecificHeatJPerKgK:4186}),G=Object.freeze({ARITHMETIC:8192,CELL_OVERFLOW:16384});3*R.wordCount;const K=Object.freeze({STORAGE:128,COPY_SRC:4,COPY_DST:8,UNIFORM:64}),q=e=>{throw TypeError(`Exact vapor-parcel ledger: ${e}`)},J=Ke,Y=`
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
const RV: f32 = ${J.gasConstantVaporJPerKgK};
const RHO_W: f32 = ${J.waterDensityKgPerM3}.0;
const C_W: f32 = ${J.waterSpecificHeatJPerKgK}.0;
const MAX_MEMBERS: u32 = 128u;
const PARAM_FLOATS: u32 = 8u;
const E_ARITHMETIC: u32 = ${G.ARITHMETIC}u;
const E_OVERFLOW: u32 = ${G.CELL_OVERFLOW}u;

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
  return ${J.saturation.e0} * exp(${J.saturation.a} * c / (c + ${J.saturation.b}));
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
  let f_k = f_k_base / fuchs_sutugin(kn, ${J.thermalAccommodation}.0);
  let f_d = f_d_base / fuchs_sutugin(kn, ${J.massAccommodation}.0);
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
      let sigma = ${J.surfaceTension.a} - ${J.surfaceTension.b} * c_air;
      let latent_h = ${J.latentHeat.a} - ${J.latentHeat.b}.0 * c_air;
      let lambda_air = ${J.meanFreePath.l0} * (${J.meanFreePath.p0}.0 / pressure) * (t_air / ${J.meanFreePath.t0});
      let d_v_base = ${J.diffusivity.d0} * pow(t_air / 273.15, ${J.diffusivity.exponent}) * (${J.diffusivity.p0}.0 / pressure);
      let k_a_base = 4.1868e-3 * (${J.conductivity.a} + ${J.conductivity.b} * c_air);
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
        let conductance = 4.0 * PI * r * k_cond * fuchs_sutugin(kn, ${J.thermalAccommodation}.0) * n;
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
`;function qe({device:e,gasCount:t,parcelCount:n,dims:r,origin:i,cellSizeM:a,vaporMaterialId:o,pressurePa:s,waterReferenceU0:c,gasStateBuffer:l,gasThermoBuffer:u,gasMassBuffer:d,gasEnergyBuffer:f,parcelBuffer:p,parcelLedgerBuffer:m,gasMechanicsBuffer:h=null,gasMassRange:g=null}={}){let _=r[0]*r[1]*r[2];(!(_>0)||!(t>0)||!(n>=0)||!(a>0))&&q(`grid and counts required`);let v=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,y=(t,n,r)=>v?j(E(e,{bucketKey:t,label:t,size:n,usage:r}),e,{bucketKey:t,size:n,usage:r}):e.createBuffer({label:t,size:n,usage:r}),b=y(`ulg-exact-vapor-parcel-cells`,(6*_+2+t+n)*4,K.STORAGE|K.COPY_DST),x=y(`ulg-exact-vapor-parcel-rate-probe`,Math.max(n,1)*16,K.STORAGE|K.COPY_SRC|(v?K.COPY_DST:0)),w=y(`ulg-exact-vapor-parcel-params`,64,K.UNIFORM|K.COPY_DST),O=new ArrayBuffer(64),k=new Uint32Array(O),A=new Float32Array(O);k.set([t,n,_,new Uint32Array(new Float32Array([o]).buffer)[0]],0),k.set([r[0],r[1],r[2],128],4),A.set([i[0],i[1],i[2],a],8),A.set([0,s,c,0],12);let M=[`uniform`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>D(t,e)),N=Object.fromEntries([`count_members`,`scan_members`,`scatter_members`,`exchange_cells`].map(t=>[t,T(e,{cacheKey:`ulg-exact-vapor-parcel-${t}.v2`,label:`ulg-exact-vapor-parcel-${t}`,code:Y,entryPoint:t,bindings:M})])),P=h?null:e.createBuffer({label:`ulg-exact-vapor-parcel-mechanics-scratch`,size:t*128,usage:K.STORAGE}),F=C(e,{layout:N.exchange_cells.bindGroupLayout,entries:[w,l,u,d,f,p,m,b,x,h??P].map((e,t)=>({binding:t,resource:t===3&&g?{buffer:e,offset:g.offset,size:g.size}:{buffer:e}}))}),ee=Math.max(t,n),I=!1;return Object.freeze({probeBuffer:x,encode(t,n){I=!0,A[12]=n,e.queue.writeBuffer(w,0,O),t.clearBuffer(b),v&&t.clearBuffer(x);for(let[e,n]of[[`count_members`,Math.ceil(ee/64)],[`scan_members`,1],[`scatter_members`,Math.ceil(ee/64)],[`exchange_cells`,_]]){let r=t.beginComputePass({label:`ulg-exact-vapor-parcel-${e}`});r.setPipeline(N[e].pipeline),r.setBindGroup(0,F),r.dispatchWorkgroups(n),r.end()}},destroy(){S(b,{allowPool:I}),S(x,{allowPool:I}),S(w,{allowPool:I}),P?.destroy()}})}const Je=Object.freeze({ARITHMETIC:32768,STOKES_DECLARATION:65536});Object.freeze({AIRBORNE:1,DEPOSITED_CARRIER:2,DEPOSITED_WALL:3});const X=Object.freeze({STORAGE:128,COPY_SRC:4,COPY_DST:8,UNIFORM:64}),Ye=e=>{throw TypeError(`Exact parcel transport: ${e}`)},Xe=`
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
const E_ARITHMETIC: u32 = ${Je.ARITHMETIC}u;
const E_STOKES: u32 = ${Je.STOKES_DECLARATION}u;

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
`;function Ze({device:e,carrierCount:t,parcelCount:n,dims:r,origin:i,cellSizeM:a,boxM:o,waterMaterialId:s,airDensityKgPerM3:c=1.2,airViscosityPaS:l=181e-7,meanFreePathM:u=66e-9,gravityMPerS2:d=-9.81,twoWayDrag:f=!1,carrierStateBuffer:p,carrierThermoBuffer:m,carrierMassBuffer:h,carrierEnergyBuffer:g,parcelBuffer:_,parcelLedgerBuffer:v,sinkBuffer:y,carrierMechanicsBuffer:b=null,carrierMassRange:x=null}={}){let w=r[0]*r[1]*r[2];(!(t>0)||!(n>0)||!(w>0)||!(a>0))&&Ye(`counts and grid required`);let O=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,k=(t,n,r)=>O?j(E(e,{bucketKey:t,label:t,size:n,usage:r}),e,{bucketKey:t,size:n,usage:r}):e.createBuffer({label:t,size:n,usage:r}),A=k(`ulg-exact-parcel-target`,n*4,X.STORAGE|X.COPY_SRC),M=4+w*4+t*5,N=k(`ulg-exact-parcel-transport-prep`,(M+w)*4,X.STORAGE|X.COPY_DST),P=k(`ulg-exact-parcel-transport-params`,80,X.UNIFORM|X.COPY_DST),F=new ArrayBuffer(80),ee=new Uint32Array(F),I=new Float32Array(F);ee.set([t,n,w,new Uint32Array(new Float32Array([s]).buffer)[0]],0),ee.set([r[0],r[1],r[2],+!!f],4),I.set([i[0],i[1],i[2],a],8),I.set([o[0],o[1],o[2],0],12),I.set([d,c,l,u],16);let L=[`uniform`,`storage`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>D(t,e)),R=Object.fromEntries([`prep_water_carriers`,`reduce_cell_gas`,`transport_parcels`,`apply_parcel_drag_to_gas`,`deposit_into_carriers`,`deposit_into_sinks`,`retire_deposited`].map(t=>[t,T(e,{cacheKey:`ulg-exact-parcel-transport-${t}.v4`,label:`ulg-exact-parcel-transport-${t}`,code:Xe,entryPoint:t,bindings:L})])),z=b?null:e.createBuffer({label:`ulg-exact-parcel-mechanics-scratch`,size:t*128,usage:X.STORAGE}),te=C(e,{layout:R.transport_parcels.bindGroupLayout,entries:[P,p,m,h,g,_,v,A,y,b??z,N].map((e,t)=>({binding:t,resource:t===3&&x?{buffer:e,offset:x.offset,size:x.size}:{buffer:e}}))}),B=!1;return Object.freeze({targetBuffer:A,encode(r,i){B=!0,I[15]=i,e.queue.writeBuffer(P,0,F),r.clearBuffer(N,0,16),f&&r.clearBuffer(N,M*4,w*4);let a=[[`prep_water_carriers`,Math.ceil(t/256)],[`reduce_cell_gas`,w],[`transport_parcels`,n],...f?[[`apply_parcel_drag_to_gas`,Math.ceil(t/64)]]:[],[`deposit_into_carriers`,Math.ceil(t/64)],[`deposit_into_sinks`,1],[`retire_deposited`,Math.ceil(n/64)]];for(let[e,t]of a){let n=r.beginComputePass({label:`ulg-exact-parcel-transport-${e}`});n.setPipeline(R[e].pipeline),n.setBindGroup(0,te),n.dispatchWorkgroups(t),n.end()}},destroy(){S(A,{allowPool:B}),S(N,{allowPool:B}),S(P,{allowPool:B}),z?.destroy()}})}const Qe=new WeakMap;function $e({device:e,particleCount:t,stateBuffer:n,thermoBuffer:r,energy:i,thermalMaterialTable:a}){if(!a?.segments||!Number.isInteger(a.segmentCount))throw TypeError(`Ledger parcel caloric refresh requires the current thermal table`);let o=T(e,{cacheKey:`ulg-ledger-parcel-caloric.v1`,label:`ulg-ledger-parcel-caloric`,code:`
    struct Params { particle_count:u32, segment_count:u32, error_offset:u32, pad:u32 };
    @group(0) @binding(0) var<uniform> params:Params;
    @group(0) @binding(1) var<storage,read> state:array<vec4<f32>>;
    @group(0) @binding(2) var<storage,read_write> thermo:array<vec4<f32>>;
    @group(0) @binding(3) var<storage,read> segments:array<vec4<f32>>;
    @group(0) @binding(4) var<storage,read_write> ledger:array<atomic<u32>>;
    fn finite(v:f32)->bool{return (bitcast<u32>(v)&0x7f800000u)!=0x7f800000u;}
    fn finite4(v:vec4<f32>)->bool{return finite(v.x)&&finite(v.y)&&finite(v.z)&&finite(v.w);}
    fn integer(v:f32)->bool{return finite(v)&&v>=0.0&&v==floor(v);}
    ${Ne}
    @compute @workgroup_size(64) fn refresh(@builtin(global_invocation_id) id:vec3<u32>){
      let i=id.x;if(i>=params.particle_count || state[2u*i].w<=0.0){return;}
      let t=thermo[3u*i];var has_caloric=false;
      for(var r=0u;r<params.segment_count;r++){
        let a=segments[3u*r];if(a.x==t.x && (a.y==3.0||a.y==4.0||a.y==5.0)){has_caloric=true;}
      }
      if(!has_caloric){return;}
      let temperature=phase_temperature(t.x,state[2u*i+1u].w,t.y);
      if(!(temperature>0.0)){atomicOr(&ledger[params.error_offset],${te.OUTSIDE_DOMAIN}u);return;}
      thermo[3u*i]=vec4<f32>(t.xy,temperature,t.w);
    }`,entryPoint:`refresh`,bindings:[`uniform`,`read-only-storage`,`storage`,`read-only-storage`,`storage`].map((e,t)=>D(t,e))}),s=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,c=[],l=(t,n,r,i=!1)=>{let a=Math.max(16,n.byteLength),o=r|GPUBufferUsage.COPY_DST,l=s&&i?j(E(e,{bucketKey:t,label:t,size:a,usage:o}),e,{bucketKey:t,size:a,usage:o}):e.createBuffer({label:t,size:a,usage:o});return c.push(l),e.queue.writeBuffer(l,0,n),l},u=!1;try{let d=l(`ulg-ledger-parcel-caloric-params`,new Uint32Array([t,a.segmentCount,2*t*i.format.wordCount,0]),GPUBufferUsage.UNIFORM,!0),f;if(s&&a.segments?.byteLength>0){let t=v(e),n=Qe.get(t);n||(n=new WeakMap,Qe.set(t,n)),f=n.get(a.segments),f||(f=e.createBuffer({label:`ulg-ledger-parcel-caloric-segments`,size:Math.max(16,a.segments.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),e.queue.writeBuffer(f,0,a.segments),n.set(a.segments,f))}else f=l(`ulg-ledger-parcel-caloric-segments`,a.segments,GPUBufferUsage.STORAGE);let p=C(e,{layout:o.bindGroupLayout,entries:[d,n,r,f,i.energyBuffer].map((e,t)=>({binding:t,resource:{buffer:e}}))});return{encode(e){u=!0;let n=e.beginComputePass({label:`ulg-ledger-parcel-caloric`});n.setPipeline(o.pipeline),n.setBindGroup(0,p),n.dispatchWorkgroups(Math.ceil(t/64)),n.end()},destroy(){for(let e of c)S(e,{allowPool:u})}}}catch(e){for(let e of c)S(e,{allowPool:!1});throw e}}var et=e({prepareSphLedgerParcelStagesWebGpu:()=>tt,runSphLedgerParcelStagesWebGpu:()=>nt});function tt({device:e,parcels:t,particleCount:n,dtSeconds:r,stateBuffer:i,thermoBuffer:a,mechanicsBuffer:o,massRead:s,energy:c,thermalMaterialTable:l}={}){if(!t?.count||!(r>0)||!s?.buffer||!c?.energyBuffer||s.rowCount!==n||c.rowCount!==n)throw TypeError(`Ledger parcel stages require the parcel family and complete carrier records`);let u=t.boxDimensionsM,d=t.cellsPerAxis;if(!u.every(e=>Math.abs(e-u[0])<=1e-9*u[0]))throw TypeError(`Ledger parcel stages require cubic gas cells (a cubic box)`);let f=u[0]/d,p=[d,d,d],m={offset:s.byteOffset,size:s.byteLength},h=qe({device:e,gasCount:n,parcelCount:t.count,dims:p,origin:[0,0,0],cellSizeM:f,vaporMaterialId:t.vaporMaterialId,pressurePa:t.pressurePa,waterReferenceU0:t.waterReferenceU0,gasStateBuffer:i,gasThermoBuffer:a,gasMassBuffer:s.buffer,gasMassRange:m,gasEnergyBuffer:c.energyBuffer,parcelBuffer:t.paramsBuffer,parcelLedgerBuffer:t.ledgerBuffer,gasMechanicsBuffer:o}),g=null,_=null;try{return g=Ze({device:e,carrierCount:n,parcelCount:t.count,dims:p,origin:[0,0,0],cellSizeM:f,boxM:u,waterMaterialId:t.vaporMaterialId,carrierStateBuffer:i,carrierThermoBuffer:a,carrierMassBuffer:s.buffer,carrierMassRange:m,carrierEnergyBuffer:c.energyBuffer,parcelBuffer:t.paramsBuffer,parcelLedgerBuffer:t.ledgerBuffer,sinkBuffer:t.sinkBuffer,carrierMechanicsBuffer:o}),_=$e({device:e,particleCount:n,stateBuffer:i,thermoBuffer:a,energy:c,thermalMaterialTable:l}),Object.freeze({targetBuffer:g.targetBuffer,encode(e){h.encode(e,r),g.encode(e,r),_.encode(e)},destroy(){for(let e of[h,g,_])e?.destroy()}})}catch(e){for(let e of[h,g,_])e?.destroy();throw e}}async function nt(e){let t=tt(e);try{let n=e.device.createCommandEncoder({label:`ulg-ledger-parcel-stages`});t.encode(n),e.device.queue.submit([n.finish()])}finally{O(e.device,t.destroy)}return!0}const rt=new WeakMap,it=new WeakSet,at=k({producerFamily:`ledger-parcel-candidate-scratch`});function ot(e){if(e==null)return{};if(!it.has(e))throw TypeError(`Unknown ledger parcel candidate`);return e}function st(e,t){let n=rt.get(t);if(!n||n.result!==e)throw TypeError(`Unknown ledger parcel source capture`);return n.validate(),n}async function ct(e){let{device:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i,mlsMpmParticleUpload:a,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,thermalMaterialTable:l,dtSeconds:f,exactLedger:p,readbackMode:h,postMechanicsSourceCapture:g}=e;if(!g||rt.has(g)||h!==`no-full-readback`||!d(p?.sourceRead,{device:t,sourceSphUpload:i}))throw TypeError(`Parcel candidate requires a fresh captured original resident source`);let _=p.refinementResult?We(p.refinementResult,p.refinementCapture):Ee(p.phaseResult,p.phaseCapture),v=_.exactLedgerRefinement??_.exactLedgerPhase;if(!v||_.inputs.device!==t||_.inputs.sphParticleState!==n||_.inputs.mlsMpmParticleState!==r||(_.sourcePhaseSeal??_).sourceParticleRead!==p.sourceRead||_.output.stateBuffer!==o||_.output.thermoBuffer!==s||_.output.mechanicsBuffer!==c)throw TypeError(`Parcel candidate requires its genuine current phase/refinement successor`);let y=m(i);if(!y)throw TypeError(`Parcel candidate has no original parcel owner`);let x=y.parcels,w=n.particleCount,O=typeof globalThis.GPUDevice==`function`&&t instanceof globalThis.GPUDevice,k={},A=[],N=[],P=(e,n)=>{let r=M(O?j(E(t,{bucketKey:e,label:e,size:n,usage:140}),t,{bucketKey:e,size:n,usage:140}):t.createBuffer({label:e,size:n,usage:140}),t);return N.push(r),r},F,ee,I,L=!1,R=!1,z=!1,te=()=>{if(z)return!1;z=!0;for(let e of A)S(e);return!0};rt.set(g,null);try{F=ne({device:t,sourceRead:v.carrierMassRead});let e=P(`ulg-parcel-candidate-energy`,v.exactEnergy.energyBuffer.size),d=Object.freeze({...v.exactEnergy,energyBuffer:e}),m=t.createCommandEncoder({label:`ulg-parcel-candidate`});for(let[e,t]of Object.entries({stateBuffer:o,thermoBuffer:s,mechanicsBuffer:c}))k[e]=P(`ulg-parcel-candidate-${e}`,t.size),m.copyBufferToBuffer(t,0,k[e],0,t.size);let h={};for(let e of[`paramsBuffer`,`ledgerBuffer`,`sinkBuffer`])h[e]=P(`ulg-parcel-candidate-${e}`,x[e].size),A.push(h[e]),m.copyBufferToBuffer(x[e],0,h[e],0,h[e].size);let{destroy:E,...j}=x,M=Object.freeze({...j,...h});m.copyBufferToBuffer(v.carrierMassRead.buffer,v.carrierMassRead.byteOffset,F.buffer,0,F.buffer.size),m.copyBufferToBuffer(v.exactEnergy.energyBuffer,0,e,0,e.size);let N=P(`ulg-parcel-candidate-validation`,32);O&&m.clearBuffer(N),I=tt({device:t,parcels:M,particleCount:w,dtSeconds:f,...k,massRead:{...v.carrierMassRead,buffer:F.buffer,byteOffset:0},energy:d,thermalMaterialTable:l}),I.encode(m);let ie=T(t,{code:`
@group(0) @binding(0) var<storage,read> params:array<f32>;
@group(0) @binding(1) var<storage,read> ledger:array<u32>;
@group(0) @binding(2) var<storage,read> targets:array<u32>;
@group(0) @binding(3) var<storage,read> energy:array<u32>;
@group(0) @binding(4) var<storage,read_write> receipt:array<atomic<u32>>;
@compute @workgroup_size(64) fn check(@builtin(global_invocation_id) id:vec3<u32>) {
  let p=id.x;
  if(p==0u) {
    atomicStore(&receipt[0],0x50435231u);atomicStore(&receipt[1],1u);
    atomicOr(&receipt[2],energy[${w*2*d.format.wordCount}u]);
    atomicStore(&receipt[3],${M.count}u);atomicStore(&receipt[7],1u);
  }
  if(p>=${M.count}u) {return;}
  let base=p*8u;var inventory=0u;
  for(var w=0u;w<${3*d.format.wordCount}u;w++) {inventory|=ledger[p*${3*d.format.wordCount}u+w];}
  for(var w=0u;w<8u;w++) {
    if(!(abs(params[base+w])<=3.402823e38)) {atomicOr(&receipt[2],1u);}
  }
  if(params[base+3u]<1.0 || params[base+4u]<=0.0 || params[base+5u]<0.0
    || params[base+6u]<0.0 || params[base+7u]<0.0) {atomicOr(&receipt[2],2u);}
  let destination=targets[p];
  if(destination==0xffffffffu) {if(inventory!=0u) {atomicAdd(&receipt[4],1u);}}
  else {
    if(destination==0xfffffffeu) {atomicAdd(&receipt[6],1u);}
    else if(destination<${w}u) {atomicAdd(&receipt[5],1u);}
    else {atomicOr(&receipt[2],4u);}
    if(inventory!=0u || params[base+7u]!=0.0) {atomicOr(&receipt[2],8u);}
  }
}`,entryPoint:`check`,cacheKey:`ulg-parcel-candidate-validation-v1-${w}-${M.count}`,label:`ulg-parcel-candidate-validation`,bindings:[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`].map((e,t)=>D(t,e))}),ae=C(t,{layout:ie.bindGroupLayout,entries:[M.paramsBuffer,M.ledgerBuffer,I.targetBuffer,e,N].map((e,t)=>({binding:t,resource:{buffer:e}}))}),oe=m.beginComputePass();oe.setPipeline(ie.pipeline),oe.setBindGroup(0,ae),oe.dispatchWorkgroups(Math.ceil(M.count/64)),oe.end(),_.validate(),b(at,t,[m.finish()],{producerOutput:I,cleanup:I.destroy});let se=F.commit();ee=re({family:se,device:t}),B(se),u(p.sourceRead,[k.stateBuffer,k.thermoBuffer],{mechanicsBuffers:[k.mechanicsBuffer]});let ce=new Set([`state`,`thermo`,`mechanics`]),le=!1,ue=()=>{le||(le=!0,S(N))},de=(e={})=>{for(let t of[...ce])e[t]&&(S(k[`${t}Buffer`]),ce.delete(t));return ce.size||ue(),!0},fe={schema:`peercompute.ulg.sph-ledger-parcel-candidate.v1`,status:`ledger-parcel-awaiting-constitutive-refresh`,backend:`webgpu`,particleCount:w,...k,validationBuffer:N,parcels:M,exactEnergy:d,carrierMassRead:ee,ownsStateBuffer:!0,ownsThermoBuffer:!0,ownsMechanicsBuffer:!0,stateBufferByteLength:k.stateBuffer.size,thermoBufferByteLength:k.thermoBuffer.size,mechanicsBufferByteLength:k.mechanicsBuffer.size,fullParticleReadbackFree:!0,fullParticleReadbackPerformed:!1,mapAsyncCount:0,readbackBytes:0,hostQueueFenceCount:0,destroyOutputParticleBufferComponents:de,destroyOutputParticleBuffers(){return de({state:!0,thermo:!0,mechanics:!0})}},pe=Object.freeze({carrierMassRead:ee,exactEnergy:d,originalParcels:x,parcels:M,validationBuffer:N,transferParcels(){if(R||z)throw Error(`Parcel successor already adopted or retired`);return R=!0,Object.freeze({parcels:M,destroy:te})},transferExactEnergy(){if(L)throw Error(`Parcel energy already adopted`);L=!0}}),me=De(fe,{device:t,sphParticleState:n,mlsMpmParticleState:r,sphParticleUpload:i,mlsMpmParticleUpload:a,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,thermalMaterialTable:l,dtSeconds:f,exactLedger:p},{onLastRelease(){V(ee,{deferInBurst:!0}).then(()=>{L||S(e),R||te(),ue(),y.release()}).catch(()=>{})}});return rt.set(g,Object.freeze({...me,sourcePredecessorSeal:_,exactLedgerParcels:pe,validate(){if(me.validate(),fe.validationBuffer!==N||fe.parcels!==M||fe.exactEnergy!==d||fe.carrierMassRead!==ee)throw TypeError(`Parcel output identity replaced`);return!0}})),it.add(fe),fe}catch(e){I?.destroy(),ee?await V(ee):F?.abandon();for(let e of N)S(e,{allowPool:!1});throw y.release(),e}}var lt=e({MLS_MPM_POST_MECHANICS_CLOSURE_STAGE_ORDER:()=>_t,ULG_MLS_MPM_POST_MECHANICS_CLOSURE_SCHEMA:()=>ht,ULG_MLS_MPM_TERMINAL_PARTICLE_FAMILY_SCHEMA:()=>gt,abandonMlsMpmPostMechanicsCondensate:()=>jn,acquireMlsMpmPostMechanicsExactGasRead:()=>Kt,acquireMlsMpmPostMechanicsGasSourceRead:()=>Ut,claimMlsMpmChainPrivateContinuation:()=>kn,claimMlsMpmPostMechanicsContinuation:()=>On,destroyReactionOutputAfterFailedMechanicsRefresh:()=>pn,forkMlsMpmPostMechanicsExactGasRead:()=>Jt,hasMlsMpmPostMechanicsBurstBlockedCleanup:()=>In,isMlsMpmTerminalParticleFamily:()=>fn,isPostMechanicsAuthorityBurstBlockedCleanup:()=>Fn,phaseCarrierPlanReady:()=>en,reactionOutputComponentMutations:()=>ln,reactionOutputMutatesParticles:()=>un,releaseMlsMpmPostMechanicsExactGasRead:()=>Yt,releaseMlsMpmPostMechanicsExactMassCapture:()=>Rt,releaseMlsMpmPostMechanicsGasSourceReadAfterQueue:()=>Xt,residentProductMassFromReactionStep:()=>an,resolveMlsMpmChainClosureAdmission:()=>It,resolveMlsMpmChainPrivateExactMassContinuation:()=>Q,resolveMlsMpmChainPrivateSource:()=>Mt,resolveMlsMpmPostMechanicsContinuation:()=>bn,resolveMlsMpmPostMechanicsExactGasRead:()=>qt,resolveMlsMpmPostMechanicsExactMassContinuation:()=>At,resolveMlsMpmPostMechanicsGasSourceRead:()=>Wt,retainedG2pOutputBuffers:()=>tn,retainedMechanicsRefreshOutputBuffers:()=>sn,retainedReactionOutputBuffers:()=>on,retainedSchroederFarForceDeltaFusionOutputBuffers:()=>nn,retainedThermalOutputBuffers:()=>rn,retireMlsMpmPostMechanicsClosureOutputsAfter:()=>Ln,runMlsMpmPostMechanicsClosureWebGpu:()=>Rn,selectMlsMpmTerminalParticleFamily:()=>dn,transferMlsMpmChainPrivatePhysicalFamilies:()=>Pt,validateMlsMpmChainPrivateContinuationClaim:()=>Nn,validateMlsMpmChainPrivateRetirement:()=>Nt,validateMlsMpmPostMechanicsContinuationClaim:()=>Mn});const ut=Me(()=>import(`./sphThermalGpuKernel-DSZkioM4.js`).then(e=>e.u)),dt=Me(()=>import(`./ulgRuntime.worker-CqsVCY_q.js`).then(e=>e.d)),ft=Me(()=>import(`./sphMlsMpmGpuStep-DVMGO4CH.js`).then(e=>e.d));async function pt(e){return(await ut()).runSphThermalStepWebGpu(e)}async function mt(e){return(await dt()).runSphReactionStepWebGpu(e)}const ht=`peercompute.ulg.mls-mpm-post-mechanics-closure.v1`,gt=`peercompute.ulg.mls-mpm-terminal-particle-family.v0`,_t=Object.freeze([`schroeder-far-force-delta-fusion`,`thermal-phase`,`reaction-discovery`,`reaction-product`,`phase-carrier-transfer-v2`,`mechanics-constitutive-refresh`]),vt=Object.freeze(_t.flatMap(e=>e===`phase-carrier-transfer-v2`?[`pending-condensate-extraction`,e]:[e])),yt=`no-full-readback`,bt=`post-mechanics-phase-slot-retirement`,xt=k({producerFamily:bt}),St=Object.freeze([`state`,`thermo`,`mechanics`]),Ct=new WeakMap,wt=new WeakSet,Tt=new WeakMap,Et=new WeakMap,Dt=Object.freeze([`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`]);function Z(e){return $(e,`ERR_MLS_MPM_POST_MECHANICS_GAS_SOURCE`)}function Ot(e){let t=e.exactMassCapture;if(!t||t.released)throw TypeError(`Closure has no live exact inventory capture`);t.g2p.validate();for(let e of t.seals)e.validate();let[n]=t.seals,r=t.stageNames.includes(`reactionStep`)?t.seals[1]:null,i=t.seals[t.stageNames.indexOf(`phaseCarrierTransfer`)]??null,a=t.seals.at(-1),o=t.seals[t.stageNames.indexOf(`phaseSlotRefinement`)]??null,s=t.seals[t.stageNames.indexOf(`ledgerParcels`)]??null,c=s??o??i??r??n,l=t.exchange?.sourceContinuation??e.continuation;if(!i&&!r&&n.exactThermal&&a.exactMechanics?.source!==n.exactThermal)throw TypeError(`Mechanics refresh must evolve the retained thermal quantities before publication`);let u=[`thermalStep`,...r?[`reactionStep`]:[],...i?[`phaseCarrierTransfer`]:[],...o?[`phaseSlotRefinement`]:[],...s?[`ledgerParcels`]:[],`mechanicsRefresh`].join(`,`);if(t.stageNames.join(`,`)!==u||n.inputs.sourceStateBuffer!==t.g2p.stateBuffer||n.inputs.sourceThermoBuffer!==t.g2p.thermoBuffer||a.inputs.sourceStateBuffer!==c.output.stateBuffer||a.inputs.sourceThermoBuffer!==c.output.thermoBuffer||a.inputs.sourceMechanicsBuffer!==(s?.output.mechanicsBuffer??o?.output.mechanicsBuffer??i?.output.mechanicsBuffer??r?.output.mechanicsBuffer??t.g2p.mechanicsBuffer)||e.closure.continuation!==e.continuation||l.stateBuffer!==c.output.stateBuffer||l.thermoBuffer!==c.output.thermoBuffer||l.mechanicsBuffer!==a.output.mechanicsBuffer||!r&&!t.g2p.history&&l.residentProductMass!=null&&!(n.exactEnergy&&!n.exactThermal))throw TypeError(`Exact inventory requires its genuine G2P/thermal/reaction/refresh chain`);if(o&&(!i?.exactLedgerPhase||!o.exactLedgerRefinement||o.sourcePhaseSeal!==i||o.inputs.sourceStateBuffer!==i.output.stateBuffer||o.inputs.sourceThermoBuffer!==i.output.thermoBuffer||o.inputs.sourceMechanicsBuffer!==i.output.mechanicsBuffer||o.exactLedgerRefinement.carrierMassRead.rowCount!==t.g2p.particleCount))throw TypeError(`Refinement continuation lost its original phase ledger or aligned successor`);if(s&&(!s.exactLedgerParcels||s.sourcePredecessorSeal!==(o??i)||s.inputs.sourceStateBuffer!==(o??i)?.output.stateBuffer||s.inputs.sourceThermoBuffer!==(o??i)?.output.thermoBuffer||s.inputs.sourceMechanicsBuffer!==(o??i)?.output.mechanicsBuffer))throw TypeError(`Parcel continuation lost its genuine predecessor and successor inventory`);let d=r?.exactLedgerReaction??null;if(i?.exactLedgerPhase){let e=d?r:n;if(r&&!d||!n.exactEnergy||n.exactThermal||a.exactMechanics||i.inputs.sourceStateBuffer!==e.output.stateBuffer||i.inputs.sourceThermoBuffer!==e.output.thermoBuffer||i.inputs.sourceMechanicsBuffer!==(d?r.output.mechanicsBuffer:t.g2p.mechanicsBuffer)||i.exactLedgerPhase.carrierMassRead?.rowCount!==t.g2p.particleCount)throw TypeError(`Ledger phase continuation lost its thermal energy record or aligned mass successor`)}else if(i){let e=r??n;if(!i.exactPhase||i.exactPhase.source!==(r?.exactReaction??n.exactThermal??n)||i.inputs.sourceStateBuffer!==e.output.stateBuffer||i.inputs.sourceThermoBuffer!==e.output.thermoBuffer||i.inputs.sourceMechanicsBuffer!==(r?.output.mechanicsBuffer??t.g2p.mechanicsBuffer)||a.exactMechanics?.source!==i.exactPhase||i.exactPhase.carrierMassRead?.rowCount!==t.g2p.particleCount||a.exactMechanics.quantityLayout.rowCount!==t.g2p.particleCount)throw TypeError(`Exact phase continuation lost its original source or aligned mass/quantity successor`)}if(t.g2p.history){if(!t.motionValidate||!t.mergeValidate||l.inputResidentProductMass!==t.motionHistory||l.residentProductMass!==t.history)throw TypeError(`Exact continuation must publish the updated original G2P history`);t.motionValidate(),t.mergeValidate()}if(d){if(r.inputs.sourceStateBuffer!==n.output.stateBuffer||r.inputs.sourceThermoBuffer!==n.output.thermoBuffer||r.inputs.sourceMechanicsBuffer!==t.g2p.mechanicsBuffer||!n.exactEnergy||n.exactThermal||a.exactMechanics||d.carrierMassRead?.rowCount!==t.g2p.particleCount)throw TypeError(`Ledger reaction continuation lost its thermal energy record or aligned mass successor`)}else if(r){if(r.inputs.sourceStateBuffer!==n.output.stateBuffer||r.inputs.sourceThermoBuffer!==n.output.thermoBuffer||r.inputs.sourceMechanicsBuffer!==t.g2p.mechanicsBuffer||!r.exactReaction||!i&&a.exactMechanics?.source!==r.exactReaction||a.exactMechanics.quantityLayout.rowCount!==t.g2p.particleCount||r.exactReaction.carrierMassRead.rowCount!==t.g2p.particleCount||!t.mergeValidate||l.residentProductMass!==t.history)throw TypeError(`Exact reaction continuation lost its carrier quantities or separate product history`);t.mergeValidate()}return t.exchange?.validate(e),t}function kt(e){let t=e?.seals?.[e.stageNames.indexOf(`reactionStep`)];return t?.exactLedgerReaction?Object.freeze({exactEnergy:t.exactLedgerReaction.exactEnergy,exactLedgerReaction:t.exactLedgerReaction,output:t.output,validate:()=>t.validate()}):null}function At(e,t,n){let r=wn(e);if(!Mn(e,t,{nextParticleUploads:n}))throw TypeError(`Exact inventory requires the original claimed continuation`);return jt(r)}function jt(e){let t=Ot(e),n=t.exchange?.refreshSeal??t.seals.at(-1),r=t.seals[t.stageNames.indexOf(`phaseCarrierTransfer`)]??null,i=t.seals[0],a=r?.exactLedgerPhase??null,o=t.seals[t.stageNames.indexOf(`reactionStep`)]?.exactLedgerReaction??null,s=!!i?.exactEnergy&&!r&&!t.exchange&&!t.stageNames.includes(`reactionStep`),c=t.seals[t.stageNames.indexOf(`phaseSlotRefinement`)]?.exactLedgerRefinement??null,l=t.seals[t.stageNames.indexOf(`ledgerParcels`)]?.exactLedgerParcels,u=l??c??a??(r?null:o),d=u&&!t.exchange?u:s?i:null;return Object.freeze({sourceRead:t.g2p.sourceRead,...e.chainCapture&&a&&t.g2p.sourceRead.residualMechanicsSource?.phaseLayout?{residualPhasePlan:t.g2p.sourceRead.residualMechanicsSource.phaseLayout.plan,residualPhaseValidationBuffer:r.phaseValidationBuffer}:{},...d?{exactEnergy:d.exactEnergy,transferExactEnergy:d.transferExactEnergy}:{},...u?{carrierMassRead:t.exchange?.massRead??u.carrierMassRead}:{},...l?{parcels:l.parcels,transferParcels:l.transferParcels}:{},...e.chainCapture?{residentClock:e.chainCapture.finalization.clock,transferResidentClock:e.chainCapture.finalization.transferClock,residentProductMass:e.continuation.residentProductMass??null}:{},...e.chainCapture?.wallRecord?{finiteWall:i.exactFiniteWall,transferFiniteWall:i.transferExactFiniteWall}:{},...e.chainCapture&&o?.lineageRecord?{reactionLineage:o.lineageRecord,transferReactionLineage:o.transferLineage}:{},...e.chainCapture?.finalization.residualHistory?{residualHistory:e.chainCapture.finalization.residualHistory,transferResidualHistory:e.chainCapture.finalization.transferResidualHistory}:{},sourceSphUpload:t.g2p.sourceSphUpload??t.g2p.sourceRead.sourceSphUpload,sourceMlsUpload:t.g2p.sourceMlsUpload,transaction:e.transaction,generation:e.generation,...n.exactMechanics?{carrierMassRead:t.exchange?.massRead??r?.exactPhase.carrierMassRead??(t.stageNames.includes(`reactionStep`)?t.seals[1].exactReaction.carrierMassRead:t.g2p.sourceRead.read),exactQuantities:n.exactMechanics,transferExactQuantities:n.transferExactQuantities}:{}})}function Mt(e){let t=wn(e);It(e);let n=Ot(t);if(t.retirementMode||t.continuation.productMassMergeRequired)throw TypeError(`Private chain requires its completed history merge`);return Object.freeze({device:t.device,sphParticleUpload:n.g2p.sourceRead.sourceSphUpload,mlsMpmParticleUpload:n.g2p.sourceMlsUpload,sphParticleState:n.seals[0].inputs.sphParticleState,mlsMpmParticleState:n.seals.at(-1).inputs.mlsMpmParticleState,clock:t.chainCapture.finalization.clock,residentProductMass:t.continuation.residentProductMass??null,particleFamily:Object.freeze({stateBuffer:t.continuation.stateBuffer,thermoBuffer:t.continuation.thermoBuffer,mechanicsBuffer:t.continuation.mechanicsBuffer,particleCount:n.g2p.particleCount,phaseSlotRefinementSelected:!!e.phaseSlotRefinementStep,phaseCarrierFamilySelected:!!e.phaseCarrierTransferStep,thermoSource:`private-chain-closure`,schroederParticleStorageSelected:!1})})}function Q(e,t,n){if(!Nn(e,t,{nextParticleUploads:n}))throw TypeError(`Private chain requires its original private continuation claim`);return jt(wn(e))}function Nt(e,t,n){if(!Nn(e,t,{nextParticleUploads:n}))return!1;let r=wn(e).retirementReceipt;return r?.claimReceipt===t&&r.abandoned===!1}function Pt(e,t,n){if(!Nn(e,t,{nextParticleUploads:n}))throw TypeError(`Private physical handover requires its original continuation claim`);let r=wn(e);if(r.retirementMode||r.privatePhysicalFamilies)throw TypeError(`Private physical families were already transferred or retired`);let i=new Set([t.stateBuffer,t.thermoBuffer,t.mechanicsBuffer]),a=new Set(r.ownedFamilies.filter(e=>e.managedBuffers.some(e=>i.has(e)))),o=new Set([...a].flatMap(e=>e.managedBuffers)),s=new Set,c=null,l=Object.freeze({buffers:o,retire(){return c??=(async()=>{for(let e of a){if(s.has(e))continue;let t=e.output.queueOrderedRetainedOutputFinalConsumerCapability,n=t?{queueOrderedFinalConsumer:t}:void 0,r;if(e.externallyPreservedBuffers.length){if(typeof e.destroyOutputParticleBufferComponents!=`function`)throw TypeError(`Private ${e.stage} cannot retire an external alias`);r=await e.destroyOutputParticleBufferComponents.call(e.output,Object.fromEntries(e.managedComponents.map(({component:e})=>[e,!0])),n)}else r=await e.destroyOutputParticleBuffers.call(e.output,n);if(r===!1)throw Error(`Private ${e.stage} family did not confirm retirement`);s.add(e)}return!0})().catch(e=>{throw c=null,e}),c}});return r.privatePhysicalFamilies={families:a,transfer:l},l}function Ft(e){if(!e||e.released)return!1;if(e.released=!0,e.ownsSeals)for(let t of e.seals)t.release();return e.producer.release(),e.finalization?.destroy(),!0}function It(e){let t=wn(e),n=t.chainCapture;if(!n||n.released||e.continuation!==t.continuation||e.chainAdmissionControlBuffer!==n.finalization.controlBuffer)throw TypeError(`Chain admission requires the original live closure`);n.producer.validate();for(let e of n.seals)e.validate();return Object.freeze({controlBuffer:n.finalization.controlBuffer,stateBuffer:t.continuation.stateBuffer,thermoBuffer:t.continuation.thermoBuffer,mechanicsBuffer:t.continuation.mechanicsBuffer,exactQuantities:t.exactMassCapture?.seals.at(-1)?.exactMechanics??null,exactEnergy:n.energy??null,carrierMassRead:n.massRead??null,parcelRecord:n.parcelRecord??null,wallRecord:n.wallRecord??null,lineageRecord:n.lineageRecord??null,clock:n.finalization.clock,transaction:t.transaction,generation:t.generation})}function Lt(e){if(!e||e.released)return!1;e.released=!0;for(let t of e.seals)t.release();return e.mergeRelease?.(),e.exchange?.release(),e.motionHistory&&e.motionHistory!==e.history&&e.motionHistory.destroyResidentProductMassBuffers(),e.g2p?.release(),!0}function Rt(e){let t=wn(e);if(t.exchangeOperation||t.gasSourceCapture?.activeReads>0)throw Z(`Current gas reads or exchange still pin the exact stage quantities`);return Lt(t.exactMassCapture)}async function zt(e,t){let n=e.createBuffer({label:`ulg-vapor-refresh-acceptance`,size:4,usage:9}),r=!1,i=null,a=!1;try{let o=e.createCommandEncoder();o.copyBufferToBuffer(t,0,n,0,4),r=!0,e.queue.submit([o.finish()]),i=w(e,()=>{}),await Promise.race([n.mapAsync(1),i.then(e=>{if(!e)throw Error(`Device lost during exchange mechanics acceptance`);return new Promise(()=>{})})]),a=!0;let s=new Uint32Array(n.getMappedRange())[0];if(n.unmap(),a=!1,!await i)throw Error(`Exchange mechanics completion was not confirmed`);return s}finally{r&&await(i??w(e,()=>{})),a&&n.unmap(),n.destroy()}}async function Bt(e,t,n,r){let i=wn(e),a=i.device;if(!t||Object.getPrototypeOf(t)!==Object.prototype||Reflect.ownKeys(t).some(e=>![`caloricAuthority`,`surfaceModels`,`edges`,`pressureWorkMode`,`rateModels`,`rateIntegration`,`rateSubsteps`,`transportPacketMode`].includes(e)))throw TypeError(`Vapor exchange requires explicit caloricAuthority, surfaceModels and prescribed edges`);let o=Object.fromEntries([`caloricAuthority`,`surfaceModels`,`edges`].map(e=>{let n=Object.getOwnPropertyDescriptor(t,e);if(!n||!Object.hasOwn(n,`value`))throw TypeError(`Vapor exchange inputs must be own data`);return[e,n.value]})),s=Object.getOwnPropertyDescriptor(t,`pressureWorkMode`);if(s&&!Object.hasOwn(s,`value`))throw TypeError(`Pressure-work mode must be own data`);o.pressureWorkMode=s?s.value:`prescribed`;let c=Object.getOwnPropertyDescriptor(t,`rateModels`);if(c&&!Object.hasOwn(c,`value`))throw TypeError(`Rate models must be own data`);c&&(o.rateModels=c.value);let l=Object.getOwnPropertyDescriptor(t,`rateIntegration`);if(l&&!Object.hasOwn(l,`value`))throw TypeError(`Rate integration must be own data`);l&&(o.rateIntegration=l.value);let d=Object.getOwnPropertyDescriptor(t,`rateSubsteps`);if(d&&!Object.hasOwn(d,`value`))throw TypeError(`Rate substeps must be own data`);d&&(o.rateSubsteps=d.value);let f=Object.getOwnPropertyDescriptor(t,`transportPacketMode`);if(f&&!Object.hasOwn(f,`value`))throw TypeError(`Transport packet mode must be own data`);if(f&&(o.transportPacketMode=f.value),i.exchangeOperation||i.claimReceipt||i.retirementMode||i.aerosolCondensateTransition||!i.exactMassCapture||!i.gasSourceCapture||i.gasSourceCapture.readIssued)throw TypeError(`Vapor exchange requires one unused original exact current closure`);let p=Ot(i),m=i.continuation,h=Object.freeze({});i.exchangeOperation=h;let g={sourceContinuation:m,state:null,thermo:null,history:null,mass:null,massRead:null,refresh:null,refreshSeal:null,transition:null,producerRead:null,cleanupCompletion:null},_=null,v=null,y,b,x,S,C,T=null,E=null,D=!1,O=!1,k=()=>{if(i.exchangeOperation!==h||i.continuation!==m||e.continuation!==m||i.claimReceipt||i.retirementMode)throw TypeError(`Original closure changed during vapor exchange`);Ot(i)},A=async()=>{if(_){if(await y.releaseSphPostMechanicsGasStateAfterQueue(_,{device:a})!==!0&&(await new Promise(e=>a.lost.then(e,()=>{})),await y.releaseSphPostMechanicsGasStateAfterQueue(_,{device:a})!==!0))throw Error(`Current gas source did not retire after confirmed device loss`);_=null}},j=()=>{if(O)return g.cleanupCompletion;O=!0,g.refreshSeal?.release(),g.mass&&x.releaseSphExactMassInventory(g.mass);let e=g.massRead?x.releaseSphExactMassRead(g.massRead):null;return g.producerRead&&b.releaseSphSpatialVaporAerosolProducerRead(g.producerRead),v?.ready&&(E??=b.releaseSphSpatialVaporAerosolExchangeCandidate(v)),g.cleanupCompletion=Promise.all([e,T,E,g.refreshSeal?.sourceCleanupCompletion?.()]).then(async()=>{D&&p.mergeRetire&&!p.mergeRetired&&(await p.mergeRetire(),p.mergeRetired=!0)}),g.cleanupCompletion.catch(()=>{}),g.cleanupCompletion};try{[y,b,x,S]=await Promise.all([import(`./sphPostMechanicsGasStateGpu-D1Q0F7fB.js`),import(`./ulgRuntime.worker-CqsVCY_q.js`).then(e=>e.X),import(`./sphExactMassInventoryGpu-BpmFc0xl.js`).then(e=>e.c),ft()]),k();let t=i.gasSourceCapture.packet;if(await n(`vaporExchangeGasState`,async()=>(_=await y.runSphPostMechanicsGasStateWebGpu({device:a,closure:e,closureExchangeOperation:h,caloricAuthority:o.caloricAuthority,caloricThermalMaterialTable:t.thermalMaterialTable}),_)),k(),await n(`vaporExchangeCandidate`,async()=>(v=await b.runSphSpatialVaporAerosolExchangeCandidate(_.gasEos,{surfaceModels:o.surfaceModels,edges:o.edges,pressureWorkMode:o.pressureWorkMode,...c?{rateModels:o.rateModels}:{},...l?{rateIntegration:o.rateIntegration}:{},...d?{rateSubsteps:o.rateSubsteps}:{},...f?{transportPacketMode:o.transportPacketMode}:{}}),v)),!v.ready){let e=Error(`Prescribed vapor exchange was rejected before closure adoption`);throw e.vaporExchangeReceipt=v.receipt,e}k(),g.producerRead=b.acquireSphSpatialVaporAerosolProducerRead(v,{device:a,closure:e}),C=b.resolveSphSpatialVaporAerosolProducerRead(g.producerRead,{device:a}),g.transition=await le({device:a,producerRead:g.producerRead}),g.mass=await x.createSphExactMassInventoryFromVaporExchangeWebGpu({device:a,producerRead:g.producerRead}),g.massRead=x.acquireSphExactMassRead({device:a,family:g.mass}),C.sourceHistory&&(g.history=await S.publishResidentProductVaporHistoryWebGpu({device:a,producerRead:g.producerRead,inputResidentProductMass:C.sourceHistory}),T=S.resolveResidentProductVaporHistoryPublication(g.history,{device:a,producerRead:g.producerRead,inputResidentProductMass:C.sourceHistory}).cleanupCompletion);let s=Object.freeze({});if(await n(`vaporExchangeMechanicsRefresh`,async()=>(g.refresh=await Te({device:a,exactVaporProducerRead:g.producerRead,sphParticleState:t.sphParticleState,mlsMpmParticleState:t.mlsMpmParticleState,sphParticleUpload:t.originalSphParticleUpload,mlsMpmParticleUpload:t.originalMlsMpmParticleUpload,mechanicsMaterialTable:t.mechanicsMaterialTable,sourceStateBuffer:C.stateBuffer,sourceThermoBuffer:C.thermoBuffer,sourceMechanicsBuffer:C.mechanicsBuffer,postMechanicsSourceCapture:s,retainOutputParticleBuffers:!0,readbackMode:yt}),g.refreshSeal=Se(g.refresh,s),g.acceptanceBuffer=g.refresh.authorityValidationBuffer,g.refresh)),g.refreshSeal.validate(),await zt(a,g.acceptanceBuffer)!==0)throw Error(`Vapor exchange mechanics refresh rejected; no endpoint may be adopted`);k(),g.refreshSeal.validate();for(let[e,t]of[[`state`,C.stateBuffer],[`thermo`,C.thermoBuffer]])g[e]=a.createBuffer({label:`ulg-vapor-closure-${e}`,size:t.size,usage:140}),M(g[e],a);u(C.sourceParticleRead,[g.state,g.thermo,g.refresh.mechanicsBuffer]);let w=a.createCommandEncoder({label:`ulg-vapor-closure-particle-copy`});w.copyBufferToBuffer(C.stateBuffer,0,g.state,0,g.state.size),w.copyBufferToBuffer(C.thermoBuffer,0,g.thermo,0,g.thermo.size),a.queue.submit([w.finish()]),r.merge(_.gasEos,`vapor-exchange-current-gas`),r.merge(g.refresh,`vapor-exchange-mechanics`),r.markUnknown(`vapor-exchange-candidate-and-lifetime-fences`),await A(),k();let N={state:g.state,thermo:g.thermo,mechanics:g.refresh.mechanicsBuffer},P=Object.freeze({...m,stateBuffer:N.state,thermoBuffer:N.thermo,mechanicsBuffer:N.mechanics,residentProductMass:g.history,componentSources:Object.freeze(Object.fromEntries(St.map(e=>[e,`vapor-aerosol-exchange`]))),componentOwnership:Object.freeze(Object.fromEntries(St.map(e=>[e,`closure-owned-transfer`]))),componentLineage:Object.freeze(Object.fromEntries(St.map(e=>[e,Object.freeze({stage:`vapor-aerosol-exchange`,buffer:N[e],ownedByClosure:!0})])))});g.validate=e=>{if(O||b.resolveSphSpatialVaporAerosolProducerRead(g.producerRead,{device:a})!==C||e.continuation!==P||e.closure.continuation!==P||e.closure.residentProductMass!==g.history||e.aerosolCondensateTransition!==g.transition||g.refreshSeal.exactMechanics.source!==C||g.refreshSeal.inputs.mechanicsMaterialTable!==t.mechanicsMaterialTable||!x.validateSphExactMassRead(g.massRead,{device:a,family:g.mass,format:C.format,expectedGeneration:g.mass.generation,rowCount:t.particleCount}))throw TypeError(`Exact exchange continuation lost its original coupled producer`);g.refreshSeal.validate(),g.history&&S.resolveResidentProductVaporHistoryPublication(g.history,{device:a,producerRead:g.producerRead,inputResidentProductMass:C.sourceHistory})},g.release=j;for(let[e,t]of Object.entries(N))i.ownedBuffers.set(t,[Object.freeze({stage:`vapor-aerosol-exchange`,component:e,buffer:t})]);i.ownedFamilies.push(..._n({mechanicsRefreshStep:g.refresh})),i.aerosolCondensateTransition=g.transition,i.continuation=P,i.residentProductEventBuffer=g.history?.productEventBuffer??null,e.continuation=P,e.residentProductMass=g.history,p.exchange=g,D=!0,e.vaporAerosolExchangeStep=Object.freeze({status:`coupled-exchange-awaiting-outer-publication`,receipt:v.receipt,kineticsAdmitted:!1,exchangeIntervalAdmitted:!1,rateModel:v.rateModel,rateIntervalSeconds:v.rateIntervalSeconds,rateIntegration:v.rateIntegration,rateSubsteps:v.rateSubsteps,transportPacketMode:v.transportPacketMode,fullPhysicsValidation:!1,mechanicsRefresh:g.refresh}),e.executedStageOrder=Object.freeze([...e.executedStageOrder,`current-gas-state`,`vapor-aerosol-exchange`,`exchange-mechanics-refresh`]),Object.assign(e,r.snapshot()),E=b.releaseSphSpatialVaporAerosolExchangeCandidate(v)}catch(e){throw _??=e.retainedGasState??null,await A(),g.transition&&me(g.transition),await w(a,()=>{}),await Promise.all([e.exactVaporTransitionCleanupCompletion,e.exactMechanicsRefreshCleanupCompletion,e.exactHistoryPublicationCleanupCompletion]),await j(),g.transition&&await g.transition.cleanupCompletion,g.refresh?.destroyOutputParticleBuffers(),g.history&&await g.history.destroyResidentProductMassBuffers(),g.state?.destroy(),g.thermo?.destroy(),e}finally{i.exchangeOperation===h&&(i.exchangeOperation=null)}}function Vt(e){let t=e.gasSourceCapture;t?.exactCapture&&Ot(e);let n=t?.packet;if(!n||e.closure.continuation!==e.continuation||e.closure.residentProductMass!==n.residentProductMass||e.continuation.residentProductMass!==n.residentProductMass||e.continuation.stateBuffer!==n.stateBuffer||e.continuation.thermoBuffer!==n.thermoBuffer||e.continuation.mechanicsBuffer!==n.mechanicsBuffer)throw Z(`Closure has no unchanged captured current gas source`);for(let e of t.seals)e.validate();t.mergeValidate?.();for(let[e,n]of t.sourceSnapshots)for(let[t,r]of Object.entries(n))if(e[t]!==r)throw Z(`Captured source changed ${t}`);if(n.productCountDescriptor&&!ve(n.productCountDescriptor,{handle:n.residentProductMass,device:e.device}))throw Z(`Captured full product history was changed or retired`);if(t.aerosolRead&&!fe(t.aerosolRead,{device:e.device,family:n.aerosolFamily,expectedGeneration:t.aerosolRead.generation}))throw Z(`Captured aerosol owner read is no longer valid`);return t}function Ht(e){let t=e.gasSourceCapture;if(!(!t||t.pinsReleased)){if(t.pinsReleased=!0,!t.exactCapture){for(let e of t.seals)e.release();t.mergeRelease?.()}t.originalUploadRelease?.(),t.aerosolRead&&ge(t.aerosolRead)}}function Ut(e,{device:t,exchangeOperation:n=null}={}){let r=wn(e);if(r.device!==t||r.claimReceipt||r.retirementMode||r.gasSourceCapture?.readIssued||r.exchangeOperation&&r.exchangeOperation!==n)throw Z(`Current closure source cannot be acquired after claim, retirement or a prior read`);let i=r.gasSourceCapture;if(!i)throw Z(`Closure did not capture a current gas source`);i.readIssued=!0,i.activeReads+=1;try{Vt(r);let e=i.aerosolRead?ce(i.aerosolRead,{device:t,family:i.packet.aerosolFamily,expectedGeneration:i.aerosolRead.generation}):null,n=Object.freeze({schema:`peercompute.ulg.post-mechanics-gas-source-read.v0`}),a=Object.freeze({...i.packet,aerosolRead:e});return Tt.set(n,{authority:r,packet:a,aerosolRead:e,released:!1,drained:!1,releasePromise:null,exactChildren:0,exactChildDrain:null}),n}catch(e){throw--i.activeReads,i.readIssued=!1,e}}function Wt(e,{device:t}={}){let n=Tt.get(e);if(!n||n.released||n.authority.device!==t)throw Z(`Unknown, copied, released or wrong-device current closure read`);if(Vt(n.authority),n.aerosolRead&&!fe(n.aerosolRead,{device:t,family:n.packet.aerosolFamily,expectedGeneration:n.aerosolRead.generation}))throw Z(`Current closure aerosol read was changed or released`);if(n.released)throw Z(`Current closure read ended during resolution`);return n.packet}function Gt(e,t){let n=Ot(e.authority),r=n.seals.at(-1).exactMechanics,i=Object.freeze({schema:`peercompute.ulg.post-mechanics-exact-gas-read.v1`}),a=Object.freeze({quantities:r,massRead:n.stageNames.includes(`reactionStep`)?n.seals[1].exactReaction.carrierMassRead:n.g2p.sourceRead.read,sourceParticleRead:n.g2p.sourceRead,sourceSphUpload:e.packet.sphParticleUpload,sourceMlsUpload:e.packet.mlsMpmParticleUpload,particleCount:e.packet.particleCount,dtSeconds:e.packet.dtSeconds});return e.exactChildren++,Et.set(i,{parent:e,device:t,value:a,released:!1}),i}function Kt(e,{device:t}={}){Wt(e,{device:t});let n=Tt.get(e);return n.authority.exactMassCapture?Gt(n,t):null}function qt(e,{device:t}={}){let n=Et.get(e);if(!n||n.released||n.device!==t||n.parent.drained)throw Z(`Exact current quantities require the original held closure read`);if(Vt(n.parent.authority),Ot(n.parent.authority).seals.at(-1).exactMechanics!==n.value.quantities)throw Z(`Exact current quantity producer changed`);return n.value}function Jt(e,{device:t}={}){return qt(e,{device:t}),Gt(Et.get(e).parent,t)}function Yt(e){let t=Et.get(e);if(!t)throw Z(`Unknown exact current quantity release`);return t.released?!1:(t.released=!0,t.parent.exactChildren--,t.parent.exactChildren===0&&t.parent.exactChildDrain?.(),!0)}function Xt(e,{device:t}={}){let n=Tt.get(e);if(!n||n.authority.device!==t)throw Z(`Unknown current closure read release`);if(n.releasePromise)return n.releasePromise;n.released=!0;let r;n.releasePromise=new Promise(e=>{r=e});let i=t?.lost?.then?Promise.resolve(t.lost).then(()=>!0,()=>new Promise(()=>{})):new Promise(()=>{}),a;try{a=t.queue?.onSubmittedWorkDone?.()}catch{a=null}let o=a?.then?Promise.resolve(a).then(()=>!0,()=>i):i;return Promise.race([o,i]).then(async()=>{n.exactChildren>0&&await new Promise(e=>{n.exactChildDrain=e}),n.aerosolRead&&ge(n.aerosolRead),n.drained=!0,--n.authority.gasSourceCapture.activeReads,r(!0)}),n.releasePromise}function Zt(e){return e?.result||e||null}function Qt(e,t,n){if(!n)return!1;let r=`owns${t[0].toUpperCase()}${t.slice(1)}Buffer`;if(typeof e?.[r]==`boolean`)return e[r];let i=e?.componentOwnership?.[t]??e?.bufferOwnership?.[t];return typeof i==`boolean`?i:!(i===`borrowed`||i===`external`)}function $t(e,t){return Object.fromEntries(t.map(t=>{let n=e?.[`${t}Buffer`]||null;return[`owns${t[0].toUpperCase()}${t.slice(1)}Buffer`,Qt(e,t,n)]}))}function en(e){return e?.status===`phase-lane-capacity-ready`||e?.status===`phase-companion-capacity-ready`}function tn(e){let t=e?.gpuResult||e;return{stateBuffer:t?.stateBuffer||null,mechanicsBuffer:t?.mechanicsBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||0,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,postSeparationThermalBinAuthority:t?.postSeparationThermalBinAuthority||null,...$t(t,[`state`,`mechanics`])}}function nn(e){let t=e?.result||e;return{stateBuffer:t?.stateBuffer||t?.outputStateBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,...$t(t,[`state`])}}function rn(e){let t=e?.result||e;return{stateBuffer:t?.stateBuffer||null,thermoBuffer:t?.thermoBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||0,thermoBufferByteLength:t?.thermoBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,queueOrderedRetainedOutputFinalConsumerCapability:t?.queueOrderedRetainedOutputFinalConsumerCapability??null,...$t(t,[`state`,`thermo`])}}function an(e){let t=e?.result||e;return t?.residentProductMass||Oe(t?.reactionSummary||null)}function on(e){let t=e?.result||e,n=an(e);return{stateBuffer:t?.stateBuffer||null,thermoBuffer:t?.thermoBuffer||null,mechanicsBuffer:t?.mechanicsBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||0,thermoBufferByteLength:t?.thermoBufferByteLength||0,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||0,residentProductMass:n,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,queueOrderedRetainedOutputFinalConsumerCapability:t?.queueOrderedRetainedOutputFinalConsumerCapability??null,...$t(t,[`state`,`thermo`,`mechanics`])}}function sn(e){let t=e?.result||e;return{mechanicsBuffer:t?.mechanicsBuffer||null,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||null,...$t(t,[`mechanics`])}}function cn(e,t=1e-12){let n=Number(e);return Number.isFinite(n)&&Math.abs(n)>t}function ln(e){let t=e?.result||e;if(!t)return Object.freeze({state:!1,thermo:!1,mechanics:!1,any:!1,complete:!1,summarySuppressed:!1});let n={state:!!t.stateBuffer,thermo:!!t.thermoBuffer,mechanics:!!t.mechanicsBuffer};if(!Object.values(n).some(Boolean))return Object.freeze({...n,any:!1,complete:!1,summarySuppressed:!1});let r=t.reactionSummary||null,i=!r?.reactionSummaryAvailable||[r.changedMaterialCount,r.changedMassCount,r.visibleProductMassKg,r.visibleGasProductMassKg,r.outputGasPhaseMassKg,r.canonicalReactionEventCount,r.consumedReactantMassKg,r.expectedProductMassKg,r.rawProductMassKg,r.ledgerVisibleProductMassKg,r.ledgerUnplacedProductMassKg,r.ledgerGasProductMassKg,r.ledgerVisibleGasProductMassKg,r.ledgerUnplacedGasProductMassKg,r.sealedBoxGasProductMoles,r.reactionHeatJ,r.ledgerReadyEventCount,r.ledgerProblemEventCount,r.productEventActiveEventCount].some(e=>cn(e)),a={state:i&&n.state,thermo:i&&n.thermo,mechanics:i&&n.mechanics};return Object.freeze({...a,any:Object.values(a).some(Boolean),complete:Object.values(a).every(Boolean),summarySuppressed:!i})}function un(e){return ln(e).any}function dn({postMechanicsClosure:e=null,sphParticleState:t=null,sphParticleUpload:n=null,g2pReconstruction:r=null,schroederFarForceDeltaFusion:i=null,schroederParticleStorageAdoption:a=null,thermalStep:o=null,reactionStep:s=null,mechanicsRefreshStep:c=null,phaseCarrierTransferStep:l=null}={}){let u=e==null?null:wn(e);if(u?.chainCapture)throw TypeError(`Chain terminal family still awaits resident state and clock admission`);if(u?.phaseSlotCapture&&u.retirementMode)throw TypeError(`Refined closure is already retired`);let d=u?.phaseSlotCapture?Ue(u.phaseSlotRefinementStep):{},f=!!d.stateBuffer;if(f){for(let e of(u.exactMassCapture??u.phaseSlotCapture).seals)e.validate();if(u.closure.phaseSlotRefinementStep!==u.phaseSlotRefinementStep||u.phaseSlotCapture.sphParticleState!==t||u.phaseSlotCapture.sphParticleUpload!==n||u.closure.continuation!==u.continuation||u.continuation.stateBuffer!==d.stateBuffer||u.continuation.thermoBuffer!==d.thermoBuffer||u.continuation.mechanicsBuffer!==sn(c).mechanicsBuffer||a?.adopted===!0)throw TypeError(`Refined terminal family requires its captured constitutive continuation`)}let p=null;if(u?.exactMassCapture?.exchange){Ot(u);let e=u.gasSourceCapture.packet;if(u.exchangeOperation||u.retirementMode||e.sphParticleState!==t||e.originalSphParticleUpload!==n||e.particleCount!==t.particleCount||a?.adopted===!0||l!=null)throw TypeError(`Exact exchange terminal selection requires its original live particle family`);p=u.continuation}let m=tn(r),h=nn(i),g=rn(o),_=on(s),v=sn(c),y=Ce(l),b=!f&&!!(y.stateBuffer&&y.thermoBuffer&&y.mechanicsBuffer),x=!f&&!b&&a?.adopted===!0?a:null,S=ln(s),C=n?.status===`webgpu-uploaded`?n.thermoBuffer??null:null,w=(f?u.continuation.stateBuffer:null)||p?.stateBuffer||(b?y.stateBuffer:null)||x?.stateBuffer||(S.state?_.stateBuffer:null)||g.stateBuffer||h.stateBuffer||m.stateBuffer||null,T=(f?u.continuation.thermoBuffer:null)||p?.thermoBuffer||(b?y.thermoBuffer:null)||x?.thermoBuffer||(S.thermo?_.thermoBuffer:null)||g.thermoBuffer||C||null,E=(f?u.continuation.mechanicsBuffer:null)||p?.mechanicsBuffer||x?.mechanicsBuffer||v.mechanicsBuffer||(b?y.mechanicsBuffer:null)||(S.mechanics?_.mechanicsBuffer:null)||m.mechanicsBuffer||null,D=Number(t?.particleCount),O=Number(x?.authoritativeParticleCount??D),k=!!(w&&T&&E&&Number.isSafeInteger(D)&&D>=0&&Number.isSafeInteger(O)&&O>=0),A=b?`phase-carrier-transfer-v2`:x?`schroeder-particle-storage-materialization`:S.state&&_.stateBuffer?`reaction-product`:g.stateBuffer?`thermal-phase`:h.stateBuffer?`schroeder-far-force-delta-fusion`:`g2p`,j=b?`phase-carrier-transfer-v2`:x?`schroeder-particle-storage-materialization`:S.thermo&&_.thermoBuffer?`reaction-product`:g.thermoBuffer?`thermal-phase`:`source-thermo-buffer`,M=x?`schroeder-particle-storage-materialization`:v.mechanicsBuffer?`mechanics-constitutive-refresh`:b?`phase-carrier-transfer-v2`:S.mechanics&&_.mechanicsBuffer?`reaction-product`:`g2p`,N=Object.freeze({schema:gt,status:k?`mls-mpm-terminal-particle-family-ready`:`mls-mpm-terminal-particle-family-incomplete`,ready:k,sourceParticleCount:D,particleCount:O,cardinalityPreserved:O===D,vaporAerosolExchangeSelected:p!=null,phaseCarrierFamilySelected:b,schroederParticleStorageSelected:!!x,phaseSlotRefinementSelected:f,reactionMutations:S,stateBuffer:w,thermoBuffer:T,mechanicsBuffer:E,stateSource:f?`phase-slot-refinement`:p?`vapor-aerosol-exchange`:A,thermoSource:f?`phase-slot-refinement`:p?`vapor-aerosol-exchange`:j,mechanicsSource:p?`exchange-mechanics-refresh`:M});return wt.add(N),N}function fn(e){return!!(e&&Object.isFrozen(e)&&wt.has(e)&&e.schema===`peercompute.ulg.mls-mpm-terminal-particle-family.v0`)}function pn(e){let t=e?.result||e;if(!t)return!1;if(typeof t.destroyOutputParticleBuffers==`function`)return t.destroyOutputParticleBuffers(),!0;let n=new Set([t.stateBuffer,t.thermoBuffer,t.mechanicsBuffer].filter(Boolean));for(let e of n)e.destroy?.();let r=t.residentProductMass||null;return r?.destroyResidentProductMassBuffers?.(),n.size>0||!!r}function mn(e,t){return!e||!t?!1:e===t?!0:!!(e.productEventBuffer&&e.productEventBuffer===t.productEventBuffer)}function hn(e,t){return!!(e?.productEventBuffer&&t&&F(e)===t&&P(e.productEventBuffer,t))}function gn(e,t){return hn(e,t)?ye(e,t):null}function _n({schroederFarForceDeltaFusion:e,thermalStep:t,reactionStep:n,mechanicsRefreshStep:r,phaseCarrierTransferStep:i,phaseSlotRefinementStep:a,ledgerParcelStep:o,preservedBuffers:s=new Set}){let c=nn(e),l=rn(t),u=on(n),d=sn(r),f=Ce(i),p=Zt(i),m=Ue(a),h=ot(o);return[{stage:`ledger-vapor-parcel-transport`,output:h,components:[`state`,`thermo`,`mechanics`].map(e=>[e,h[`${e}Buffer`],h[`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`]])},{stage:`phase-slot-refinement`,output:m,components:[`state`,`thermo`,`mechanics`].map(e=>[e,m[`${e}Buffer`],m[`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`]])},{stage:`schroeder-far-force-delta-fusion`,output:c,components:[[`state`,c.stateBuffer,c.ownsStateBuffer]]},{stage:`thermal-phase`,output:l,components:[[`state`,l.stateBuffer,l.ownsStateBuffer],[`thermo`,l.thermoBuffer,l.ownsThermoBuffer]]},{stage:`reaction-product`,output:u,residentProductMass:u.residentProductMass,components:[[`state`,u.stateBuffer,u.ownsStateBuffer],[`thermo`,u.thermoBuffer,u.ownsThermoBuffer],[`mechanics`,u.mechanicsBuffer,u.ownsMechanicsBuffer]]},{stage:`mechanics-constitutive-refresh`,output:d,components:[[`mechanics`,d.mechanicsBuffer,d.ownsMechanicsBuffer]]},{stage:`phase-carrier-transfer-v2`,output:{...f,destroyOutputParticleBuffers:p?.destroyOutputParticleBuffers||null},components:[[`state`,f.stateBuffer,Qt(p,`state`,f.stateBuffer)],[`thermo`,f.thermoBuffer,Qt(p,`thermo`,f.thermoBuffer)],[`mechanics`,f.mechanicsBuffer,Qt(p,`mechanics`,f.mechanicsBuffer)]]}].flatMap(e=>{let t=e.output?.destroyOutputParticleBuffers,n=e.output?.destroyOutputParticleBufferComponents;if(typeof t!=`function`&&typeof n!=`function`)return[];let r=e.components.filter(([,e,t])=>e&&t===!0),i=r.filter(([,e])=>!s.has(e)),a=[...new Set(i.map(([,e])=>e))];if(a.length===0)return[];let o=r.filter(([,e])=>s.has(e));return[Object.freeze({stage:e.stage,output:e.output,destroyOutputParticleBuffers:t,destroyOutputParticleBufferComponents:n,residentProductMass:e.residentProductMass||null,managedComponents:Object.freeze(i.map(([e,t])=>Object.freeze({component:e,buffer:t}))),managedBuffers:Object.freeze(a),externallyPreservedComponents:Object.freeze(o.map(([e,t])=>Object.freeze({component:e,buffer:t}))),externallyPreservedBuffers:Object.freeze([...new Set(o.map(([,e])=>e))])})]})}function vn({postMechanicsParticleBuffers:e,sphParticleUpload:t,mlsMpmParticleUpload:n,schroederFarForceDeltaFusion:r,thermalStep:i,reactionStep:a,mechanicsRefreshStep:o,phaseCarrierTransferStep:s,phaseSlotRefinementStep:c,ledgerParcelStep:l,inputResidentProductMass:u,replacementResidentProductMass:d=null}){let f={schema:`peercompute.ulg.mls-mpm-post-mechanics-failure-cleanup.v1`,status:`post-mechanics-failure-cleanup-running`,releasedOwnerFamilyCount:0,releasedComponentCount:0,releasedResidentProductMassCount:0,rawDestroyedBufferCount:0,blockers:[]},p=[],m=e=>{f.blockers.includes(e)||f.blockers.push(e)},h=new Set([e?.stateBuffer,e?.mechanicsBuffer,t?.stateBuffer,t?.thermoBuffer,t?.identityBuffer,n?.mechanicsBuffer].filter(Boolean)),g=nn(r),_=rn(i),v=on(a),y=sn(o),b=Ce(s),x=Zt(s),S=_n({schroederFarForceDeltaFusion:r,thermalStep:i,reactionStep:a,mechanicsRefreshStep:o,phaseCarrierTransferStep:s,phaseSlotRefinementStep:c,ledgerParcelStep:l,preservedBuffers:h}),C=new Set(S.flatMap(e=>e.managedBuffers));for(let e of S){if(e.externallyPreservedBuffers.length>0){if(typeof e.destroyOutputParticleBufferComponents!=`function`){m(`preserved-alias-owner-lacks-component-retirement:${e.stage}`);continue}let t=Object.fromEntries(e.managedComponents.map(({component:e})=>[e,!0]));try{let n=e.destroyOutputParticleBufferComponents.call(e.output,t);n?.then?p.push(Promise.resolve(n).then(t=>t===!0?(f.releasedComponentCount+=e.managedBuffers.length,!0):(m(`component-owner-release-unconfirmed:${e.stage}`),!1),t=>(m(`component-owner-release-failed:${e.stage}:${t instanceof Error?t.message:String(t)}`),!1))):n===!1?m(`component-owner-release-refused:${e.stage}`):f.releasedComponentCount+=e.managedBuffers.length}catch(t){m(`component-owner-release-failed:${e.stage}:${t instanceof Error?t.message:String(t)}`)}continue}try{let t=!!(e.residentProductMass&&mn(e.residentProductMass,u)),n=e.output.queueOrderedRetainedOutputFinalConsumerCapability??null,r=e.destroyOutputParticleBuffers.call(e.output,{preserveResidentProductMass:t,...n==null?{}:{queueOrderedFinalConsumer:n}});r?.then?p.push(Promise.resolve(r).then(t=>t===!1?(m(`owner-family-release-refused:${e.stage}`),!1):(f.releasedOwnerFamilyCount+=1,!0),t=>(m(`owner-family-release-failed:${e.stage}:${t instanceof Error?t.message:String(t)}`),!1))):r===!1?m(`owner-family-release-refused:${e.stage}`):f.releasedOwnerFamilyCount+=1}catch(t){m(`owner-family-release-failed:${e.stage}:${t instanceof Error?t.message:String(t)}`)}}let w=new Set([g.ownsStateBuffer&&g.stateBuffer,_.ownsStateBuffer&&_.stateBuffer,_.ownsThermoBuffer&&_.thermoBuffer,v.ownsStateBuffer&&v.stateBuffer,v.ownsThermoBuffer&&v.thermoBuffer,v.ownsMechanicsBuffer&&v.mechanicsBuffer,y.ownsMechanicsBuffer&&y.mechanicsBuffer,Qt(x,`state`,b.stateBuffer)&&b.stateBuffer,Qt(x,`thermo`,b.thermoBuffer)&&b.thermoBuffer,Qt(x,`mechanics`,b.mechanicsBuffer)&&b.mechanicsBuffer].filter(e=>e&&!h.has(e)&&!C.has(e)));for(let e of w)try{e.destroy?.(),f.rawDestroyedBufferCount+=1}catch(t){m(`raw-buffer-retirement-failed:${e?.label||`unlabelled`}:${t instanceof Error?t.message:String(t)}`)}let T=v.residentProductMass;if(T&&!S.some(e=>e.residentProductMass&&mn(e.residentProductMass,T))&&!mn(T,u))try{let e=T.destroyResidentProductMassBuffers?.();e?.then&&p.push(Promise.resolve(e).then(e=>e===!0?!0:(m(`resident-product-mass-release-unconfirmed`),!1),e=>(m(`resident-product-mass-release-failed:${e instanceof Error?e.message:String(e)}`),!1)))}catch(e){m(`resident-product-mass-release-failed:${e instanceof Error?e.message:String(e)}`)}if(d){let e=d.destroyResidentProductMassBuffers;if(typeof e!=`function`)m(`replacement-resident-product-mass-lacks-retirement`);else try{let t=e.call(d);t?.then?p.push(Promise.resolve(t).then(e=>e===!1?(m(`replacement-resident-product-mass-release-refused`),!1):(f.releasedResidentProductMassCount+=1,!0),e=>(m(`replacement-resident-product-mass-release-failed:${e instanceof Error?e.message:String(e)}`),!1))):t===!1?m(`replacement-resident-product-mass-release-refused`):f.releasedResidentProductMassCount+=1}catch(e){m(`replacement-resident-product-mass-release-failed:${e instanceof Error?e.message:String(e)}`)}}let E=()=>(f.status=f.blockers.length>0?`post-mechanics-failure-cleanup-blocked`:`post-mechanics-failure-cleanup-complete`,f),D=p.length>0?Promise.all(p).then(E):Promise.resolve(E());return Object.defineProperty(f,"completion",{value:D,enumerable:!1}),f}function yn({sphParticleUpload:e,mlsMpmParticleUpload:t,schroederSpatialEpochGeneration:n}){let r=n?.execution||null;return Object.freeze({storageGeneration:e?.storageGeneration??e?.bufferFamilyGeneration??null,mechanicsStorageGeneration:t?.storageGeneration??t?.bufferFamilyGeneration??null,positionEpoch:e?.positionEpoch??r?.positionEpoch??null,topologyEpoch:e?.topologyEpoch??r?.topologyEpoch??null,chartEpoch:e?.chartEpoch??r?.chartEpoch??null,levelEpoch:e?.levelEpoch??r?.levelEpoch??null,supportEpoch:e?.supportEpoch??r?.supportEpoch??null,spatialGenerationId:r?.generationId??null,spatialStorageGeneration:r?.storageGeneration??null,spatialPhysicsTick:r?.physicsTick??null,spatialPhysicsSubstep:r?.physicsSubstep??null})}function bn({postMechanicsParticleBuffers:e,sourceThermoBuffer:t=null,schroederFarForceDeltaFusion:n=null,thermalStep:r=null,reactionStep:i=null,mechanicsRefreshStep:a=null,phaseCarrierTransferStep:o=null,phaseSlotRefinementStep:s=null,ledgerParcelStep:c=null,phaseCarrierPlan:l=null,inputResidentProductMass:u=null,sphParticleUpload:d=null,mlsMpmParticleUpload:f=null,schroederSpatialEpochGeneration:p=null}={}){let m=e||{},h=nn(n),g=rn(r),_=on(i),v=sn(a),y=Ce(o),b=Zt(o),x=ln(i),S=e=>e.find(({buffer:e})=>e)||{stage:null,buffer:null,ownedByClosure:!1},C=Ue(s),w=ot(c);if((C.stateBuffer||w.stateBuffer)&&!v.mechanicsBuffer)throw TypeError(`Refined continuation requires constitutive refresh`);let T={state:S([{stage:`ledger-vapor-parcel-transport`,buffer:w.stateBuffer,ownedByClosure:!!w.stateBuffer},{stage:`phase-slot-refinement`,buffer:C.stateBuffer,ownedByClosure:!!C.stateBuffer},{stage:`phase-carrier-transfer-v2`,buffer:y.stateBuffer,ownedByClosure:Qt(b,`state`,y.stateBuffer)},{stage:`reaction-product`,buffer:x.state?_.stateBuffer:null,ownedByClosure:_.ownsStateBuffer===!0},{stage:`thermal-phase`,buffer:g.stateBuffer,ownedByClosure:g.ownsStateBuffer===!0},{stage:`schroeder-far-force-delta-fusion`,buffer:h.stateBuffer,ownedByClosure:h.ownsStateBuffer===!0},{stage:`post-mechanics-input`,buffer:m.stateBuffer,ownedByClosure:!1}]),thermo:S([{stage:`ledger-vapor-parcel-transport`,buffer:w.thermoBuffer,ownedByClosure:!!w.thermoBuffer},{stage:`phase-slot-refinement`,buffer:C.thermoBuffer,ownedByClosure:!!C.thermoBuffer},{stage:`phase-carrier-transfer-v2`,buffer:y.thermoBuffer,ownedByClosure:Qt(b,`thermo`,y.thermoBuffer)},{stage:`reaction-product`,buffer:x.thermo?_.thermoBuffer:null,ownedByClosure:_.ownsThermoBuffer===!0},{stage:`thermal-phase`,buffer:g.thermoBuffer,ownedByClosure:g.ownsThermoBuffer===!0},{stage:`source-thermo-input`,buffer:t,ownedByClosure:!1}]),mechanics:S([{stage:`mechanics-constitutive-refresh`,buffer:v.mechanicsBuffer,ownedByClosure:v.ownsMechanicsBuffer===!0},{stage:`phase-carrier-transfer-v2`,buffer:y.mechanicsBuffer,ownedByClosure:Qt(b,`mechanics`,y.mechanicsBuffer)},{stage:`reaction-product`,buffer:x.mechanics?_.mechanicsBuffer:null,ownedByClosure:_.ownsMechanicsBuffer===!0},{stage:`post-mechanics-input`,buffer:m.mechanicsBuffer,ownedByClosure:!1}])},E=T.state.buffer,D=T.thermo.buffer,O=T.mechanics.buffer,k=_.residentProductMass||null,A=!!(u&&k&&!mn(u,k)),j=A?null:k||u||null;return Object.freeze({status:E&&D&&O?`post-mechanics-continuation-ready`:`post-mechanics-continuation-incomplete`,ready:!!(E&&D&&O),stateBuffer:E,thermoBuffer:D,mechanicsBuffer:O,phaseCarrierPlan:l,phaseCarrierPlanStatus:l?.status??null,phaseCarrierTransferApplied:!!(y.stateBuffer&&y.thermoBuffer&&y.mechanicsBuffer),reactionMutatesParticles:x.any,reactionComponentMutations:x,componentSources:Object.freeze(Object.fromEntries(St.map(e=>[e,T[e].stage]))),componentOwnership:Object.freeze(Object.fromEntries(St.map(e=>[e,T[e].ownedByClosure?`closure-owned-transfer`:`borrowed-input`]))),componentLineage:Object.freeze(Object.fromEntries(St.map(e=>[e,Object.freeze({...T[e]})]))),inputResidentProductMass:u,emittedResidentProductMass:k,residentProductMass:j,productMassMergeRequired:A,productMassStatus:A?`resident-product-mass-merge-required`:j?`resident-product-mass-ready-without-merge`:`resident-product-mass-not-present`,generation:yn({sphParticleUpload:d,mlsMpmParticleUpload:f,schroederSpatialEpochGeneration:p})})}function $(e,t,n=Error){let r=new n(e);return r.code=t,r}function xn({schroederSpatialEpochTransaction:e,schroederSpatialEpochGeneration:t,sphParticleUpload:n,mlsMpmParticleUpload:r,expectedEpochIdentity:i}){if(e!=null&&!oe(e,{generation:t,sphParticleUpload:n,mlsMpmParticleUpload:r}))throw $(`Post-mechanics sidecars do not bind the exact transaction-owned terminal state family`,`ERR_MLS_MPM_POST_MECHANICS_EPOCH_MISMATCH`);let a=t?.execution||null,o=i||(e?.epochIdentity??null);if(o)for(let e of[`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`]){let t=o[e];if(!Number.isInteger(t)||a?.[e]!==t||n?.[e]!==t||e===`storageGeneration`&&r?.[e]!==t)throw $(`Post-mechanics terminal source ${e} does not match its public spatial epoch`,`ERR_MLS_MPM_POST_MECHANICS_EPOCH_MISMATCH`)}let s=t?.source||null,c=t?.aggregateView||null;if(t&&(s?.sourceStateBuffer&&s.sourceStateBuffer!==n?.stateBuffer||c&&(c.sourceStateBuffer!==n?.stateBuffer||c.sourceThermoBuffer!==n?.thermoBuffer||c.sourceIdentityBuffer!==(n?.identityBuffer??null))))throw $(`Post-mechanics terminal buffers do not match the selected public spatial generation`,`ERR_MLS_MPM_POST_MECHANICS_EPOCH_MISMATCH`);return!0}function Sn({schroederFarForceDeltaFusion:e,thermalStep:t,reactionStep:n,mechanicsRefreshStep:r,phaseCarrierTransferStep:i,phaseSlotRefinementStep:a,ledgerParcelStep:o,preservedBuffers:s}){let c=nn(e),l=rn(t),u=on(n),d=sn(r),f=Ce(i),p=Zt(i),m=Ue(a),h=ot(o);return[...[`state`,`thermo`,`mechanics`].map(e=>[`ledger-vapor-parcel-transport`,e,h[`${e}Buffer`],h[`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`]]),...[`state`,`thermo`,`mechanics`].map(e=>[`phase-slot-refinement`,e,m[`${e}Buffer`],m[`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`]]),[`schroeder-far-force-delta-fusion`,`state`,c.stateBuffer,c.ownsStateBuffer],[`thermal-phase`,`state`,l.stateBuffer,l.ownsStateBuffer],[`thermal-phase`,`thermo`,l.thermoBuffer,l.ownsThermoBuffer],[`reaction-product`,`state`,u.stateBuffer,u.ownsStateBuffer],[`reaction-product`,`thermo`,u.thermoBuffer,u.ownsThermoBuffer],[`reaction-product`,`mechanics`,u.mechanicsBuffer,u.ownsMechanicsBuffer],[`mechanics-constitutive-refresh`,`mechanics`,d.mechanicsBuffer,d.ownsMechanicsBuffer],[`phase-carrier-transfer-v2`,`state`,f.stateBuffer,Qt(p,`state`,f.stateBuffer)],[`phase-carrier-transfer-v2`,`thermo`,f.thermoBuffer,Qt(p,`thermo`,f.thermoBuffer)],[`phase-carrier-transfer-v2`,`mechanics`,f.mechanicsBuffer,Qt(p,`mechanics`,f.mechanicsBuffer)]].filter(([,,e,t])=>e&&t===!0&&!s.has(e)).map(([e,t,n])=>Object.freeze({stage:e,component:t,buffer:n}))}function Cn(e,{device:t,postMechanicsParticleBuffers:n,sphParticleUpload:r,mlsMpmParticleUpload:i,aerosolCondensateTransition:a=null,transaction:o=null,generation:s=null}){let c=new Set([n?.stateBuffer,n?.mechanicsBuffer,r?.stateBuffer,r?.thermoBuffer,r?.identityBuffer,i?.mechanicsBuffer].filter(Boolean)),l=Sn({schroederFarForceDeltaFusion:e.schroederFarForceDeltaFusion,thermalStep:e.thermalStep,reactionStep:e.reactionStep,mechanicsRefreshStep:e.mechanicsRefreshStep,phaseCarrierTransferStep:e.phaseCarrierTransferStep,phaseSlotRefinementStep:e.phaseSlotRefinementStep,ledgerParcelStep:e.ledgerParcelStep,preservedBuffers:c}),u=new Map;for(let e of l)u.has(e.buffer)||u.set(e.buffer,[]),u.get(e.buffer).push(e);let d=_n({schroederFarForceDeltaFusion:e.schroederFarForceDeltaFusion,thermalStep:e.thermalStep,reactionStep:e.reactionStep,mechanicsRefreshStep:e.mechanicsRefreshStep,phaseCarrierTransferStep:e.phaseCarrierTransferStep,phaseSlotRefinementStep:e.phaseSlotRefinementStep,ledgerParcelStep:e.ledgerParcelStep,preservedBuffers:c}),f={device:t,closure:e,continuation:e.continuation,residentProductEventBuffer:e.continuation.residentProductMass?.productEventBuffer??null,aerosolCondensateTransition:a,transaction:o,generation:s,ownedBuffers:u,ownedFamilies:d,destroyedBuffers:new Set,releasedFamilies:new Set,retiredFamilyBuffers:new Map,claimReceipt:null,retirementMode:null,retirementPromise:null,retirementReceipt:null,retirementFailureReason:null};return Ct.set(e,f),f}function wn(e){let t=Ct.get(e);if(!t)throw $(`Unknown or structurally copied post-mechanics closure`,`ERR_MLS_MPM_POST_MECHANICS_FOREIGN_CLOSURE`);return t}function Tn({nextParticleUploads:e,stateBuffer:t,thermoBuffer:n,mechanicsBuffer:r}){return{stateBuffer:e?.sphParticleUpload?.stateBuffer??t??null,thermoBuffer:e?.sphParticleUpload?.thermoBuffer??n??null,mechanicsBuffer:e?.mlsMpmParticleUpload?.mechanicsBuffer??r??null}}function En(e){let t=Object.getOwnPropertyDescriptor(e,`residentProductMass`);if(!t&&`residentProductMass`in e||t&&!Object.hasOwn(t,`value`))throw $(`Continuation resident product history must be an own data property`,`ERR_MLS_MPM_POST_MECHANICS_CLAIM_MISMATCH`);return t?.value??null}function Dn(e,t){let n=e.claimReceipt;return(n?.nextParticleUploads??null)===(t??null)?t==null?!0:t.sphParticleUpload===n.sphParticleUpload&&t.mlsMpmParticleUpload===n.mlsMpmParticleUpload&&t.sphParticleUpload?.stateBuffer===n.stateBuffer&&t.sphParticleUpload?.thermoBuffer===n.thermoBuffer&&t.mlsMpmParticleUpload?.mechanicsBuffer===n.mechanicsBuffer&&En(t)===n.residentProductMass&&n.residentProductMass===e.continuation.residentProductMass&&(n.residentProductMass?.productEventBuffer??null)===e.residentProductEventBuffer:!1}function On(e,t={}){return An(e,t,!1)}function kn(e,t={}){return Mt(e),An(e,t,!0)}function An(e,{nextParticleUploads:t=null,stateBuffer:n=null,thermoBuffer:r=null,mechanicsBuffer:i=null}={},a=!1){let o=wn(e);if(o.chainCapture&&!a)throw TypeError(`Chain closure awaits resident GPU state and clock admission`);if(o.exchangeOperation)throw Z(`Vapor exchange still owns closure preparation`);if(o.phaseSlotCapture&&!o.claimReceipt){if(o.phaseSlotCapture.released||e.phaseSlotRefinementStep!==o.phaseSlotRefinementStep)throw TypeError(`Refined continuation lost its captured producer`);for(let e of(o.exactMassCapture??o.phaseSlotCapture).seals)e.validate()}if(o.exactMassCapture&&!o.claimReceipt){if(!t)throw TypeError(`Exact inventory requires a complete continuation envelope`);Ot(o)}if(o.gasSourceCapture?.activeReads>0)throw Z(`A current closure source read still pins the continuation`);let s=o.continuation,c=Tn({nextParticleUploads:t,stateBuffer:n,thermoBuffer:r,mechanicsBuffer:i});if(!(e.continuation===s&&s?.ready===!0&&c.stateBuffer===s.stateBuffer&&c.thermoBuffer===s.thermoBuffer&&c.mechanicsBuffer===s.mechanicsBuffer&&(t==null||s.productMassMergeRequired!==!0&&t.sphParticleUpload?.stateBuffer===c.stateBuffer&&t.sphParticleUpload?.thermoBuffer===c.thermoBuffer&&t.mlsMpmParticleUpload?.mechanicsBuffer===c.mechanicsBuffer&&(s.residentProductMass?.productEventBuffer??null)===o.residentProductEventBuffer&&En(t)===s.residentProductMass)))throw $(`Post-mechanics continuation claim does not match the selected component family`,`ERR_MLS_MPM_POST_MECHANICS_CLAIM_MISMATCH`);if(o.claimReceipt){if(!Dn(o,t))throw $(`Continuation cannot be reclaimed by another envelope or a changed history`,`ERR_MLS_MPM_POST_MECHANICS_CLAIM_MISMATCH`);return o.claimReceipt}let l=Object.freeze(Object.fromEntries(St.map(e=>{let t=c[`${e}Buffer`],n=o.ownedBuffers.has(t);return[e,Object.freeze({buffer:t,source:s.componentSources[e],closureOwned:n,ownership:n?`transferred-from-closure`:`retained-by-existing-owner`})]})));if(o.claimReceipt=Object.freeze({schema:`peercompute.ulg.mls-mpm-post-mechanics-continuation-claim.v1`,status:a?`post-mechanics-private-chain-claimed`:`post-mechanics-continuation-claimed`,privateChain:a,closure:e,continuation:s,nextParticleUploads:t,sphParticleUpload:t?.sphParticleUpload??null,mlsMpmParticleUpload:t?.mlsMpmParticleUpload??null,residentProductMass:s.residentProductMass,carrierProductPairAuthenticated:t!=null,aerosolCondensateTransition:o.aerosolCondensateTransition,stateBuffer:c.stateBuffer,thermoBuffer:c.thermoBuffer,mechanicsBuffer:c.mechanicsBuffer,components:l,transferredOwnedComponentCount:St.filter(e=>l[e].closureOwned).length}),o.aerosolCondensateTransition)try{_e({transition:o.aerosolCondensateTransition,closure:e,claim:o.claimReceipt,nextParticleUploads:t,device:o.device,transaction:o.transaction,generation:o.generation})}catch(e){throw o.claimReceipt=null,me(o.aerosolCondensateTransition),e}return Ht(o),o.claimReceipt}function jn(e){let t=wn(e);return t.aerosolCondensateTransition?me(t.aerosolCondensateTransition):!1}function Mn(e,t,n={}){return Pn(e,t,n,!1)}function Nn(e,t,n={}){return Pn(e,t,n,!0)}function Pn(e,t,n={},r=!1){try{let i=wn(e);if(i.claimReceipt!==t||t?.privateChain!==r||r&&!i.chainCapture)return!1;let a=Tn(n);return t?.closure===e&&t?.continuation===i.continuation&&e.continuation===i.continuation&&Dn(i,n.nextParticleUploads)&&t.aerosolCondensateTransition===i.aerosolCondensateTransition&&t?.stateBuffer===a.stateBuffer&&t?.thermoBuffer===a.thermoBuffer&&t?.mechanicsBuffer===a.mechanicsBuffer}catch{return!1}}function Fn(e){if(!e)return!1;if(Array.isArray(e.ownedFamilies)&&e.ownedFamilies.some(t=>t?.stage===`reaction-product`&&!e.releasedFamilies?.has(t)&&!t.output?.queueOrderedRetainedOutputFinalConsumerCapability))return!0;let t=e.exactMassCapture;return t?!!(t.selectionCleanup||t.motionCleanup||t.exchange||Array.isArray(t.seals)&&t.seals.some(e=>typeof e?.sourceCleanupCompletion==`function`)):!1}function In(e){return Fn(Ct.get(e))}function Ln(e,{after:t,abandon:n=!1,queueOrderedFinalConsumer:r=null}={}){let i=wn(e);if(i.exchangeOperation||i.gasSourceCapture?.activeReads>0)throw Z(`A current closure source read still pins closure retirement`);let o=n===!0;if(i.retirementMode&&i.retirementMode.abandon!==o)throw $(`Post-mechanics output retirement cannot change abandon/preserve mode across retries`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_MODE`);if(i.retirementReceipt)return Promise.resolve(i.retirementReceipt);if(i.retirementPromise)return i.retirementPromise;let s=i.phaseSlotQueueRetirement;if(r!=null&&(!s||s.capability!==r||o||!i.phaseSlotCapture))throw $(`Phase-slot retirement requires its exact final refresh submission`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_AUTHORITY`);if(r==null&&(!t||typeof t.then!=`function`))throw $(`Post-mechanics output retirement requires an exact owner fence`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_FENCE`,TypeError);if(!i.claimReceipt&&!o)throw $(`Post-mechanics output retirement requires a positive continuation claim or explicit abandonment`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_AUTHORITY`);i.retirementMode||=Object.freeze({abandon:o,preserved:Object.freeze(o?[]:[i.claimReceipt.stateBuffer,i.claimReceipt.thermoBuffer,i.claimReceipt.mechanicsBuffer].filter(Boolean))});let c=i.retirementMode;o&&jn(e);let l=new Set(c.preserved);i.retirementFailureReason=null;let u=async t=>{if(t!==!0)throw $(`Post-mechanics output owner fence was not confirmed`,`ERR_MLS_MPM_POST_MECHANICS_RETIREMENT_FENCE`);if(Ht(i),i.phaseSlotCapture&&!i.phaseSlotCapture.released){for(let e of i.phaseSlotCapture.seals)e.release();i.phaseSlotCapture.released=!0}Ft(i.chainCapture),Lt(i.exactMassCapture),await i.exactMassCapture?.selectionCleanup,await i.exactMassCapture?.motionCleanup,await i.exactMassCapture?.exchange?.cleanupCompletion,o&&i.exactMassCapture?.exchange?.history&&await i.exactMassCapture.exchange.history.destroyResidentProductMassBuffers(),await Promise.all(i.exactMassCapture?.seals.map(e=>e.sourceCleanupCompletion?.())??[]);let n=[];if(o&&i.exactMassCapture?.mergeRetire&&!i.exactMassCapture.mergeRetired)try{await i.exactMassCapture.mergeRetire(),i.exactMassCapture.mergeRetired=!0}catch(e){n.push(e)}if(o&&i.gasSourceCapture?.mergeRetire&&!i.gasSourceCapture.mergeRetired)try{await i.gasSourceCapture.mergeRetire(),i.gasSourceCapture.mergeRetired=!0}catch(e){n.push(e)}let r=new Set,s=new Set;for(let t of i.ownedFamilies){for(let e of t.managedBuffers)r.add(e);if(i.releasedFamilies.has(t))continue;if(!o&&i.privatePhysicalFamilies?.families.has(t)){for(let e of t.managedBuffers)s.add(e);continue}let a=i.retiredFamilyBuffers.get(t);a||(a=new Set,i.retiredFamilyBuffers.set(t,a));let u=t.managedComponents.filter(({buffer:e})=>!a.has(e)),d=u.filter(({buffer:e})=>l.has(e));if(c.abandon!==!0&&t.residentProductMass&&mn(t.residentProductMass,e.continuation?.residentProductMass)){for(let{buffer:e}of u)s.add(e);continue}if(t.externallyPreservedBuffers.length>0||d.length>0){for(let e of t.externallyPreservedBuffers)s.add(e);for(let{buffer:e}of d)s.add(e);let e=u.filter(({buffer:e})=>!l.has(e));if(e.length===0)continue;if(typeof t.destroyOutputParticleBufferComponents!=`function`){n.push($(`Post-mechanics ${t.stage} owner cannot retire unpreserved siblings beside a preserved alias`,`ERR_MLS_MPM_POST_MECHANICS_COMPONENT_RETIREMENT`));continue}try{let n=Object.fromEntries(e.map(({component:e})=>[e,!0]));if(await Promise.resolve(t.destroyOutputParticleBufferComponents.call(t.output,n,{queueOrderedFinalConsumer:t.output.queueOrderedRetainedOutputFinalConsumerCapability??null}))!==!0)throw $(`Post-mechanics ${t.stage} owner refused component retirement`,`ERR_MLS_MPM_POST_MECHANICS_COMPONENT_RETIREMENT`);for(let{buffer:t}of e)a.add(t),i.destroyedBuffers.add(t)}catch(e){n.push(e)}continue}try{let e=t.stage===`reaction-product`||t.stage===`thermal-phase`||t.stage===`phase-carrier-transfer-v2`?t.output.queueOrderedRetainedOutputFinalConsumerCapability??null:null;if(await Promise.resolve(t.destroyOutputParticleBuffers.call(t.output,e?{queueOrderedFinalConsumer:e}:void 0))===!1)throw $(`Post-mechanics ${t.stage} owner refused family retirement`,`ERR_MLS_MPM_POST_MECHANICS_FAMILY_RETIREMENT`);for(let e of t.managedBuffers)i.destroyedBuffers.add(e),a.add(e);i.releasedFamilies.add(t)}catch(e){n.push(e)}}for(let e of i.ownedBuffers.keys())if(!(l.has(e)||r.has(e)||i.destroyedBuffers.has(e)))try{a(e,{allowPool:c.abandon!==!0}),i.destroyedBuffers.add(e)}catch(e){n.push(e)}if(n.length>0)throw n.length===1?n[0]:AggregateError(n,`Post-mechanics component retirement was incomplete`);return i.retirementReceipt=Object.freeze({schema:`peercompute.ulg.mls-mpm-post-mechanics-retirement.v1`,status:c.abandon===!0?`post-mechanics-closure-abandoned`:`post-mechanics-superseded-components-retired`,closure:e,claimReceipt:i.claimReceipt,abandoned:c.abandon===!0,destroyedBufferCount:i.destroyedBuffers.size,preservedBufferCount:new Set([...l,...s]).size,ownerFamilyCount:i.ownedFamilies.length,preservedOwnerFamilyBufferCount:s.size}),i.retirementReceipt},d;r==null?d=Promise.resolve(t).then(u):s.started?d=Promise.resolve(!0).then(u):(s.run=()=>{s.attempt=Promise.resolve(!0).then(u)},y(i.device,s.cleanup,{queueOrderedFinalConsumer:r,producerClaim:s.claim,producerOutput:s,producerFamily:bt}),s.started=!0,d=s.attempt);let f=d.then(e=>(i.retirementPromise=null,e),e=>{throw i.retirementFailureReason=e instanceof Error?e.message:String(e),i.retirementPromise=null,e});return i.retirementPromise=f,f}async function Rn({device:e,sphParticleState:t,mlsMpmParticleState:n,sphParticleUpload:r,mlsMpmParticleUpload:i,postMechanicsParticleBuffers:a,postMechanicsG2pResult:u=null,postMechanicsBackend:d=`webgpu`,schroederFarAggregateForceApplication:f=null,schroederFarForceDeltaFusionRunner:p=null,thermalMaterialTable:m=null,thermalStepRunner:h=pt,thermalStepOptions:g={},reactionTable:v=null,reactionStepRunner:y=mt,reactionStepOptions:b={},reactionParticleBinMetadataReadback:S=!1,mechanicsMaterialTable:C=null,mechanicsRefreshRunner:T=we,mechanicsRefreshOptions:E={},phaseCarrierTransferRunner:D=xe,phaseCarrierTransferOptions:k={},phaseSlotRefinement:j=null,condensateExtraction:M=null,vaporAerosolExchange:N=null,captureGasSource:P=!1,gasSourceLevelAssignment:F=null,boxDimsM:I,dtSeconds:L,preferWebGpu:R=!0,readbackMode:z,thermalResponseGraphUpload:te=null,schroederSpatialEpochGeneration:B=null,schroederSpatialEpochTransaction:V=null,expectedEpochIdentity:ne=null,schroederSpatialThermalProposal:re=null,schroederSpatialReactionDiscoveryProposal:oe=null,spatialReactionDiscoveryProposalRunner:ce=null,schroederLawQueue:le=null,schroederLawNeighborCandidates:fe=null,reactionLawInputsQuarantined:_e=!1,inputResidentProductMass:ve=null,residentProductMassMergeRunner:ye=null,gpuTimestampRecorder:De=null,timedStage:Oe=async(e,t)=>t(),afterThermalStep:ke=null,afterReactionDiscoveryProposal:Ae=null,beforeReactionStep:Me=null,stageMechanicsTracer:Ne=null,afterReactionStep:Pe=null,afterPhaseCarrierTransfer:Fe=null,allowChainClockSegmentReset:Ie=!1,queueOrderedProducerClaims:Le=[]}={}){if(N!=null){if(M!=null||!o(r))throw TypeError(`Current vapor exchange requires the exact inventory closure without another aerosol writer`);P=!0}if(!a||typeof a!=`object`)throw TypeError(`Post-mechanics closure requires retained post-mechanics particle buffers`);if((V!=null||ne!=null)&&xn({schroederSpatialEpochTransaction:V,schroederSpatialEpochGeneration:B,sphParticleUpload:r,mlsMpmParticleUpload:i,expectedEpochIdentity:ne}),oe!=null)throw TypeError(`Post-mechanics closure rejects prebuilt reaction discovery; canonical discovery must be issued after the thermal stage`);let Re=d===`webgpu`&&r?.status===`webgpu-uploaded`,ze=o(r);if(ze){let e=Object.entries({"gpu-stage":!Re||!R,"no-full-readback":z!==yt,"thermal-table":!m,"mechanics-table":!C,"g2p-result":!u,"condensate-extraction":!!M,"reaction-discovery":v?.reactionCount>0&&(!V||typeof ce!=`function`),"far-aggregate-force":!!f,"aerosol-without-epoch":!!(se(r)&&!V),"dispersed-medium-optics":c(r)&&s(r)==null}).filter(([,e])=>e).map(([e])=>e);if(e.length)throw TypeError(`Exact inventory closure requires standard captured GPU producers; requested coupling remains unadmitted: ${e.join(`, `)}`)}if(j&&(ze&&!s(r)||P||M||!Re||!R||z!==yt||!m||!C))throw TypeError(`Phase-slot refinement requires captured f32 or integer-ledger producers; rational inventory and current gas/parcel topology remain unadmitted`);let Be=j?{seals:[],released:!1,sphParticleState:t,sphParticleUpload:r}:null,H=ze?{seals:[],stageNames:[],tokens:new Map,g2p:null,released:!1}:null;if(ze&&se(r)){let t=de({device:e,transaction:V,generation:B,family:se(r)});try{if(!t?.exactQuantities||t.exactQuantities.format!==r.exactMassInventory.format)throw TypeError(`Exact closure requires the original aerosol quantities in the same run format`)}finally{t&&ge(t)}}let U=null;if(P===!0){if(M||f&&typeof p==`function`||!Re||!R||z!==yt||!Number.isFinite(L)||!(L>0)||!V||!ie(B,{device:e,levelAssignment:F,sphParticleUpload:r,mlsMpmParticleUpload:i}))throw Z(`Gas source capture requires exact current standard stages, original assignment and positive duration; pending extraction/far-force capture is unsupported`);let a=e=>{if(!Array.isArray(e)&&!ArrayBuffer.isView(e)||e.length!==3||!Array.from(e).every(Number.isFinite))throw Z(`Captured grid/box requires a finite vector3`);return Object.freeze(Array.from(e))},o=Object.freeze(Object.fromEntries(Dt.map(e=>[e,B.execution[e]]))),s=[],c=(e,t)=>s.push([e,Object.freeze(Object.fromEntries(t.map(t=>[t,e[t]])))]);c(r,[...Dt,`stateBuffer`,`thermoBuffer`,`identityBuffer`,`particleCount`,`identityRevision`]),c(i,[`storageGeneration`,`mechanicsBuffer`,`particleCount`]),c(t,[`particleCount`]),c(n,[`particleCount`]),c(B.execution,Dt);let l=[`baseGridSpacingM`,`minLevel`,`maxLevel`,`targetSupportCells`,`supportRadiusScale`,`chartId`,`minSupportRadiusM`,`maxSupportRadiusM`,`fallbackSupportRadiusM`,`hysteresisBand`];c(F,l);let u=Object.freeze(Object.fromEntries(l.map(e=>[e,F[e]]))),d=Object.freeze((B.mechanicsLevelViews??[]).map(e=>{let t=e.mechanicsGrid??e.grid;if(!t)throw Z(`Captured spatial generation has no original mechanics grid`);if(!Number.isInteger(t.gridShift)||t.gridShift<0)throw Z(`Captured grid shift must be an unsigned integer`);return Object.freeze({selectedLevel:e.selectedLevel,grid:Object.freeze({...t,gridDims:a(t.gridDims),gridShift:t.gridShift})})})),h=se(r);U={seals:H?.seals??[],exactCapture:H,sourceSnapshots:s,activeReads:0,readIssued:!1,pinsReleased:!1,aerosolRead:null,packet:null,mergeValidate:null,mergeRelease:null,metadata:{device:e,sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:m,mechanicsMaterialTable:C,reactionTable:v,originalSphParticleUpload:r,originalMlsMpmParticleUpload:i,identityBuffer:r.identityBuffer,particleCount:r.particleCount,epochIdentity:o,dtSeconds:L,boxDimsM:a(I),classificationPolicy:u,mechanicsLevels:d,levelAssignment:F,sourceGeneration:B,sourceTransaction:V,aerosolFamily:h,kineticsAdmitted:!1,exchangeIntervalAdmitted:!1,outerPublicationAdmitted:!1}}}let W=null,Ve=new Map,He=async(e,t,n)=>{let r=H??U??Be??W;if(!r)return Oe(e,()=>t(n()));let i,a;if(e===`thermalStep`){let e=await ut();i=t===pt||t===e.runSphThermalStepWebGpu,a=e.resolveSphThermalSourceCapture}else if(e===`reactionStep`){let e=await dt();i=t===mt||t===e.runSphReactionStepWebGpu,a=e.resolveSphReactionSourceCapture}else e===`ledgerParcels`?(i=t===ct,a=st):e===`phaseSlotRefinement`?(i=t===Ge,a=We):e===`phaseCarrierTransfer`?(i=t===xe,a=Ee):(i=t===we||t===Te,a=Se);if(!i)throw Z(`Captured ${e} requires its standard producer`);let o=Object.freeze({});r.tokens?.set(e,o);let s=0,c=null,l=await Oe(e,async()=>{if(s+=1,s!==1)throw Z(`Captured ${e} cannot be repeated`);let i=Object.freeze({...n(),postMechanicsSourceCapture:o});c=await t(i),Ve.set(e,c);let l=a(c,o);r.seals.push(l),r.stageNames?.push(e);for(let[t,n]of Object.entries(l.inputs))if(n!==(t===`dtSeconds`&&e===`thermalStep`?i.dtS:i[t]))throw Z(`Captured ${e} effective ${t} mismatch`);return c});if(s!==1||c==null||l!==c)throw Z(`Captured ${e} result was skipped or replaced`);return c},Ue=[],Ke=null,G=null,K=null,q=null,J=null,Y=null,qe=null,Je=null,X=null,Ye=null,Xe=null,Ze=null,Qe=null,$e=null,tt=null,nt=!1,rt=ae({scope:`mls-mpm-post-mechanics-closure`}),it=a.postSeparationThermalBinAuthority??null,at=!1,ot=()=>!it||at?!1:(at=je(it,{device:e})===!0,at);try{let{acquireMlsMpmLevelChainG2pCapture:o}=await import(`./sphG2pGpuKernel-drSDFRzZ.js`).then(e=>e.d),c=o(u,{device:e,transaction:V,generation:B,sphParticleUpload:r,mlsMpmParticleUpload:i,dt:L,stateBuffer:a.stateBuffer,mechanicsBuffer:a.mechanicsBuffer});if(c){W={producer:c,seals:H?.seals??[],ownsSeals:!H,stageNames:H?.stageNames??[],tokens:H?.tokens??new Map,released:!1};let{resolveSphResidentClockOrigin:e}=await import(`./sphResidentClockGpu-B29ex4N6.js`).then(e=>e.i);if(W.clockOrigin=e(t,n,r,i),!m||!C||!Re||!R||z!==yt)throw TypeError(`Chain closure requires retained standard thermal and mechanics producers`);if(g=Object.freeze({...g}),P||M||N||f)throw TypeError(`Chain closure still requires batch admission for history/gas-capture writers`)}if(H){if(!W&&re?.exactEnergyLedgerWords&&ee(g).finiteCapacity)throw TypeError(`Canonical finite wall continuation requires multilevel batch wall admission`);let{acquireMlsMpmMechanicsExactMassCapture:n}=await import(`./sphG2pGpuKernel-drSDFRzZ.js`).then(e=>e.d);if(H.g2p=await n(u,{device:e,sphParticleUpload:r,transaction:V,generation:B,dt:L}),!W&&H.g2p.sourceRead.residentClock)throw TypeError(`A private chain source requires its state/clock-aware chain producer`);if(W){let e=H.g2p.sourceRead.residentClock??null,n=!!(Ie===!0&&e&&e.dt!==L&&r?.physicsSubstep===0&&t?.step===r?.step&&t?.time===r?.time);W.sourceClock=n?null:e}if(W&&ve!==(H.g2p.sourceRead.residentProductMass??null))throw TypeError(`Private chain history differs from its original particle owner`);if(W&&!H.g2p.quantities&&s(r)&&!re?.exactEnergyLedgerWords)throw TypeError(`Chain closure still requires its canonical integer-energy ledger consumer`);if(H.g2p.transaction!==V||H.g2p.generation!==B||H.g2p.dt!==L)throw TypeError(`Exact closure requires G2P from its original spatial transaction, generation and duration`);if(a.stateBuffer!==H.g2p.stateBuffer||a.mechanicsBuffer!==H.g2p.mechanicsBuffer)throw TypeError(`Exact closure input differs from its genuine G2P output`);if(!(s(r)!=null&&!H.g2p.history)&&(H.g2p.history?.sourceHandle??null)!==ve)throw TypeError(`Exact closure history differs from the original P2G/G2P input`)}if(W&&en(r?.phaseCarrierPlan||t?.phaseCarrierPlan)&&(!H?.g2p.sourceRead.energy||H.g2p.quantities))throw TypeError(`Chain phase closure requires its canonical integer mass and energy owners`);if(W&&v?.reactionCount>0&&(!H?.g2p.sourceRead.energy||H.g2p.quantities||v.energyAuthority))throw TypeError(`Chain reaction closure requires its canonical integer ledger and heat-proxy law`);if(U){if(!_(r))throw Z(`Original identity upload has no live borrow owner`);let t=r.__ulgActiveBorrowCount;if(r.__ulgActiveBorrowCount=t+1,r.__ulgActiveBorrowCount!==t+1)throw Z(`Original identity upload refused its current source borrow`);let n=!0;U.originalUploadRelease=()=>n?(n=!1,r.__ulgActiveBorrowCount=Math.max(0,r.__ulgActiveBorrowCount-1),!0):!1,U.aerosolRead=de({device:e,transaction:V,generation:B,family:U.metadata.aerosolFamily})}f&&typeof p==`function`&&Re&&a.stateBuffer&&(Ke=await Oe(`schroederFarForceDeltaFusion`,()=>p({device:e,sphParticleState:t,sourceStateBuffer:a.stateBuffer,schroederFarAggregateForceApplication:f,retainOutputParticleBuffers:!0,readbackMode:z})),Ue.push(`schroeder-far-force-delta-fusion`));let x=nn(Ke),w=x.stateBuffer||a.stateBuffer;m&&typeof h==`function`&&Re&&w&&(G=await He(`thermalStep`,h,()=>({...g,...H?{exactMassG2pResult:u,exactMassSpatialEpochTransaction:V,exactMassSpatialEpochGeneration:B}:{},device:e,sphParticleState:t,thermalMaterialTable:m,sphParticleUpload:r,proposalStateBuffer:w,proposalThermoBuffer:r?.thermoBuffer,sourceStateBuffer:w,sourceThermoBuffer:r?.thermoBuffer,boxDimsM:I,dtS:L,retainOutputParticleBuffers:!0,readbackMode:z,neighborBins:x.stateBuffer?null:it,thermalResponseGraphUpload:te||g.thermalResponseGraphUpload||null,schroederSpatialEpochGeneration:re?B:null,schroederSpatialThermalProposal:re,gpuTimestampRecorder:g.gpuTimestampRecorder||De})),Ue.push(`thermal-phase`));let O=async(e,t,n,r)=>{typeof Ne?.snapshot==`function`&&await Ne.snapshot({stage:e,stateBuffer:t||null,thermoBuffer:n||null,mechanicsBuffer:r||null})};await O(`post-mechanics-closure-input`,a?.stateBuffer,r?.thermoBuffer,a?.mechanicsBuffer),ot(),typeof ke==`function`&&await ke({thermalStep:G,thermalSourceStateBuffer:w,thermalSourceThermoBuffer:r?.thermoBuffer??null});let F=rn(G);await O(`thermal-phase`,F.stateBuffer||a?.stateBuffer,F.thermoBuffer||r?.thermoBuffer,a?.mechanicsBuffer);let ne=F.stateBuffer||x.stateBuffer||a.stateBuffer,ie=F.thermoBuffer||r?.thermoBuffer,ae=!!(v?.reactionCount>0&&m&&Re&&ne&&ie);if(ae&&B&&!K&&typeof ce==`function`){if(K=await Oe(`spatialReactionDiscoveryProposal`,()=>ce({device:e,generation:B,sphParticleState:t,sphParticleUpload:r,reactionTable:v,sourceStateBuffer:ne,sourceThermoBuffer:ie,sourceMechanicsBuffer:a.mechanicsBuffer,reactionMotionEnvelope:null,captureActivationObservation:!1,gpuTimestampRecorder:De,reactionDormancy:t?.reactionDormancy&&I?{boxM:Array.from(I,Number),uncertaintyBuffer:G?.thermalDormancy?.uncertaintyBuffer??null,uncertaintyWordOffset:G?.thermalDormancy?.uncertaintyWordOffset??0}:null})),K?.ready!==!0)throw Error(`Canonical post-thermal reaction discovery did not publish a complete authenticated stage`);Ue.push(`reaction-discovery`)}typeof Ae==`function`&&await Ae({spatialReactionDiscoveryProposal:K,thermalStep:G,sourceStateBuffer:ne,sourceThermoBuffer:ie});let oe=typeof Me==`function`&&await Me({thermalStep:G,spatialReactionDiscoveryProposal:K})||{},me=Object.hasOwn(oe,`schroederLawQueue`)?oe.schroederLawQueue:le,xe=Object.hasOwn(oe,`schroederLawNeighborCandidates`)?oe.schroederLawNeighborCandidates:fe,Se=Object.hasOwn(oe,`reactionLawInputsQuarantined`)?oe.reactionLawInputsQuarantined===!0:_e;if(ae&&typeof y==`function`&&a.mechanicsBuffer){let o=z===yt?{readCompactReactionSummary:!1,readReactionGasSpeciesSummary:!1,readReactionProductInventory:!1,readReactionAtomResidual:!1}:{};if(nt=!!(H&&H.seals[0]?.exactEnergy&&!H.seals[0]?.exactThermal&&H.g2p.sourceRead.energy&&!v?.energyAuthority),H&&!nt){let{runSphExactReactionSourceSelectionWebGpu:n}=await import(`./sphRetiredExactStubs-pWDwmcgv.js`).then(e=>e.Q);tt=await n({device:e,thermalResult:G,thermalSourceCapture:H.tokens.get(`thermalStep`),g2pResult:u,transaction:V,generation:B,sphParticleState:t,sphParticleUpload:r,mlsMpmParticleUpload:i,thermalMaterialTable:m,reactionTable:v,dtSeconds:L,reactionDiscoveryProposal:K})}q=await He(`reactionStep`,y,()=>({...o,...b,...nt?{exactLedger:Object.freeze({thermalSeal:H.seals[0],sourceRead:H.g2p.sourceRead,privateLineage:!!W})}:H?{exactReactionSourceSelection:tt}:{},device:e,sphParticleState:t,mlsMpmParticleState:n,reactionTable:v,thermalMaterialTable:m,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:ne,sourceThermoBuffer:ie,sourceMechanicsBuffer:a.mechanicsBuffer,boxDimsM:I,retainOutputParticleBuffers:!0,readbackMode:z,dtSeconds:L,schroederLawQueue:me,schroederLawNeighborCandidates:xe,gpuTimestampRecorder:b.gpuTimestampRecorder||De,thermalResponseGraphUpload:te||b.thermalResponseGraphUpload||null,schroederSpatialEpochGeneration:K?B:null,schroederSpatialReactionDiscoveryProposal:K,...Se?{schroederLawQueue:null,schroederLawNeighborCandidates:null}:{},requestQueueOrderedCleanupClaim:!!K,reactionParticleBinMetadataReadback:S===!0||b.reactionParticleBinMetadataReadback===!0})),tt&&(H.selectionCleanup=tt.release()),Ue.push(`reaction-product`)}typeof Pe==`function`&&await Pe({reactionStep:q,spatialReactionDiscoveryProposal:K});let we=ln(q),Te=we.any,Ee=on(q),je=Zt(G)?.queueOrderedCleanupClaims??[Zt(G)?.queueOrderedCleanupClaim].filter(Boolean),ze=Zt(q)?.queueOrderedCleanupClaims??[Zt(q)?.queueOrderedCleanupClaim].filter(Boolean),Ve=[...Array.isArray(Le)?Le:[],...je,...ze],We=(e,t,n)=>{let r=Zt(e);if(!r||!n||!Array.isArray(t)||t.length===0)return!1;let i=r.queueOrderedRetainedOutputFinalConsumerCapability??null;if(i!=null){if(i!==n)throw Error(`retained output already has a different exact final-consumer capability`);return!0}return Object.defineProperty(r,"queueOrderedRetainedOutputFinalConsumerCapability",{value:n,enumerable:!1,configurable:!1,writable:!1}),!0},at=r?.phaseCarrierPlan||t?.phaseCarrierPlan||null,st=(we.state?Ee.stateBuffer:null)||F.stateBuffer||x.stateBuffer||a.stateBuffer,lt=(we.thermo?Ee.thermoBuffer:null)||F.thermoBuffer||r?.thermoBuffer,ut=(we.mechanics?Ee.mechanicsBuffer:null)||a.mechanicsBuffer;await O(`reaction-product`,st,lt,ut);let dt=st,pt=lt,mt=ut;if(M!=null){if(!Re||!G||!m||!C||!en(at)||typeof D!=`function`)throw TypeError(`Condensate extraction requires the complete actual pre-transfer closure`);let t=se(r),n=de({device:e,transaction:V,generation:B,family:t}),a=null;try{a=await Oe(`condensateExtraction`,()=>ue({device:e,sourceFamily:t,sourceRead:n,expectedGeneration:t?.generation,sourceLineage:{transaction:V,generation:B,sphParticleUpload:r,mlsMpmParticleUpload:i},sourceStateBuffer:dt,sourceThermoBuffer:pt,sourceMechanicsBuffer:mt,thermalMaterialTable:m,mechanicsMaterialTable:C,declarations:M.declarations,provenance:M.provenance,targetCapacity:M.targetCapacity,absolutePressureAuthority:k.absolutePressureAuthority===!0})),Xe=he(a,{device:e,transaction:V,generation:B,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:dt,sourceThermoBuffer:pt,sourceMechanicsBuffer:mt}),st=Xe.stateBuffer,lt=Xe.thermoBuffer,ut=Xe.mechanicsBuffer,Ue.push(`pending-condensate-extraction`)}catch(e){throw a&&pe(a),e}finally{n&&ge(n)}}if(en(at)&&(G||j)&&m&&C&&typeof D==`function`&&Re&&st&&lt&&ut){let a=Object.freeze({particleCount:r?.particleCount,topologyEpoch:r?.topologyEpoch,identityRevision:r?.identityRevision,identityBuffer:r?.identityBuffer??null});Y=await He(`phaseCarrierTransfer`,D,()=>({...k,phaseDormancy:(()=>{let e=k?.phaseDormancy===void 0?(g.thermalDormancy??t?.thermalDormancy)?.epsilonK>=0?{epsilonK:0}:null:k.phaseDormancy;if(!e)return null;let n=e.uncertaintyBuffer??G?.thermalDormancy?.uncertaintyBuffer??null,r=e.uncertaintyWordOffset??G?.thermalDormancy?.uncertaintyWordOffset??0;return n?{...e,uncertaintyBuffer:n,uncertaintyWordOffset:r}:e})(),...H&&!q&&H.seals[0]?.exactEnergy&&!H.seals[0]?.exactThermal?{exactLedger:Object.freeze({thermalSeal:H.seals[0],sourceRead:H.g2p.sourceRead})}:H&&q&&kt(H)?{exactLedger:Object.freeze({thermalSeal:kt(H),sourceRead:H.g2p.sourceRead,massRead:kt(H).exactLedgerReaction.carrierMassRead})}:H?{...q?{exactReactionResult:q,exactReactionSourceCapture:H.tokens.get(`reactionStep`)}:{exactThermalResult:G,exactThermalSourceCapture:H.tokens.get(`thermalStep`)},sphParticleUpload:r,mlsMpmParticleUpload:i,exactMassG2pResult:u,exactMassSpatialEpochTransaction:V,exactMassSpatialEpochGeneration:B,dtSeconds:L}:{},device:e,sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:m,mechanicsMaterialTable:C,phaseCarrierPlan:at,sourceStateBuffer:st,sourceThermoBuffer:lt,sourceMechanicsBuffer:ut,interfacePhaseFront:re?re.interfacePhaseFront??null:null,retainOutputParticleBuffers:!0,readbackMode:z,queueOrderedProducerClaims:Ve})),Ze=Zt(Y)?.queueOrderedFinalConsumerCapability??null,We(G,je,Ze),We(q,ze,Ze);let o=Ce(Y);Ye=Object.freeze({schema:`peercompute.ulg.sph-phase-carrier-transfer-family-receipt.v0`,status:`phase-carrier-transfer-family-authenticated`,device:e,phaseCarrierPlan:at,particleLineage:a,preReactionStateBuffer:ne,preReactionThermoBuffer:ie,postReactionStateBuffer:dt,postReactionThermoBuffer:pt,postReactionMechanicsBuffer:mt,aerosolCondensateTransition:Xe,aerosolOpticalAuthority:!1,preTransferStateBuffer:st,preTransferThermoBuffer:lt,preTransferMechanicsBuffer:ut,postTransferStateBuffer:o.stateBuffer,postTransferThermoBuffer:o.thermoBuffer,postTransferMechanicsBuffer:o.mechanicsBuffer,reactionParticleMutationApplied:Te,reactionStateMutationApplied:we.state,reactionThermoMutationApplied:we.thermo});let s=!!(W&&H&&(l(r)??l(H.g2p?.sourceRead?.sourceSphUpload))&&!globalThis.__ulgDisableLedgerParcelStage);Ue.push(`phase-carrier-transfer-v2`),!j&&!s&&typeof Fe==`function`&&await Fe({phaseCarrierTransferStep:Y,phaseCarrierTransferFamilyReceipt:Ye})}let gt=Ce(Y),bt=Zt(Y)?.queueOrderedCleanupClaim??null,St=gt.stateBuffer||(we.state?Ee.stateBuffer:null)||F.stateBuffer||x.stateBuffer||a.stateBuffer,Ct=gt.thermoBuffer||(we.thermo?Ee.thermoBuffer:null)||F.thermoBuffer||r?.thermoBuffer,wt=gt.mechanicsBuffer||(we.mechanics?Ee.mechanicsBuffer:null)||a.mechanicsBuffer;if(await O(`phase-carrier-transfer-v2`,St,Ct,wt),j){if(!Y)throw TypeError(`Refinement requires the final phase-transfer producer`);qe=await He(`phaseSlotRefinement`,Ge,()=>({device:e,sphParticleState:t,mlsMpmParticleState:n,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:St,sourceThermoBuffer:Ct,sourceMechanicsBuffer:wt,thermalMaterialTable:m,boxDimsM:I,readbackMode:z,phaseSlotRefinement:j,...H?{exactLedger:{phaseResult:Y,phaseCapture:H.tokens.get(`phaseCarrierTransfer`),sourceRead:H.g2p.sourceRead}}:{}})),St=qe.stateBuffer,Ct=qe.thermoBuffer,wt=qe.mechanicsBuffer,Ue.push(`phase-slot-refinement`),await O(`phase-slot-refinement`,St,Ct,wt),X={device:e,capability:null,started:!1,run:null,attempt:null},X.cleanup=()=>X.run(),X.claim=A(xt,e,{producerOutput:X,cleanup:X.cleanup})}let Tt=H?l(r)??l(H.g2p?.sourceRead?.sourceSphUpload):null,Et=H?.seals[H.stageNames.indexOf(`phaseSlotRefinement`)]?.exactLedgerRefinement,Dt=H?.seals[H.stageNames.indexOf(`phaseCarrierTransfer`)]?.exactLedgerPhase,At=Et??Dt,jt=!1,Mt=globalThis.__ulgLedgerParcelStage??={ran:0,noParcels:0,noPhaseLedger:0,noCapture:0};if(H?Tt?At||Mt.noPhaseLedger++:Mt.noParcels++:Mt.noCapture++,W&&Tt&&(!At||globalThis.__ulgDisableLedgerParcelStage))throw TypeError(`Chain parcel closure requires its enabled phase ledger producer`);if(Tt&&At&&!globalThis.__ulgDisableLedgerParcelStage){if(W)Je=await He(`ledgerParcels`,ct,()=>({device:e,sphParticleState:t,mlsMpmParticleState:n,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:St,sourceThermoBuffer:Ct,sourceMechanicsBuffer:wt,thermalMaterialTable:m,dtSeconds:L,readbackMode:z,exactLedger:{sourceRead:H.g2p.sourceRead,phaseResult:Y,phaseCapture:H.tokens.get(`phaseCarrierTransfer`),refinementResult:qe,refinementCapture:H.tokens.get(`phaseSlotRefinement`)}})),St=Je.stateBuffer,Ct=Je.thermoBuffer,wt=Je.mechanicsBuffer;else{let{runSphLedgerParcelStagesWebGpu:n}=await Promise.resolve().then(()=>et);await n({device:e,parcels:Tt,particleCount:t.particleCount,dtSeconds:L,stateBuffer:St,thermoBuffer:Ct,mechanicsBuffer:wt,massRead:At.carrierMassRead,energy:At.exactEnergy,thermalMaterialTable:m})}Mt.ran++,jt=!0,Ue.push(`ledger-vapor-parcel-transport`)}if((qe||W&&Je&&Ye)&&typeof Fe==`function`&&await Fe({phaseCarrierTransferStep:Y,phaseCarrierTransferFamilyReceipt:Ye,opticsTerminalBuffers:Object.freeze({stateBuffer:St,thermoBuffer:Ct})}),(G||Te||qe)&&C&&typeof T==`function`&&Re&&St&&Ct&&wt){if(J=await He(`mechanicsRefresh`,T,()=>({...E,...H&&Y&&H.seals[H.stageNames.indexOf(`phaseCarrierTransfer`)]?.exactLedgerPhase?{}:H&&Y?{exactPhaseResult:Y,exactPhaseSourceCapture:H.tokens.get(`phaseCarrierTransfer`)}:H&&q&&kt(H)?{}:H&&q?{exactReactionResult:q,exactReactionSourceCapture:H.tokens.get(`reactionStep`)}:H?.seals[0]?.exactThermal?{exactThermalResult:G,exactThermalSourceCapture:H.tokens.get(`thermalStep`),exactMassG2pResult:u,exactMassSpatialEpochTransaction:V,exactMassSpatialEpochGeneration:B,dtSeconds:L,thermalMaterialTable:m}:{},device:e,sphParticleState:t,mlsMpmParticleState:n,mechanicsMaterialTable:C,sphParticleUpload:r,mlsMpmParticleUpload:i,sourceStateBuffer:St,sourceThermoBuffer:Ct,sourceMechanicsBuffer:wt,preferWebGpu:R,retainOutputParticleBuffers:!0,readbackMode:z,queueOrderedProducerClaims:[...X?[X.claim]:[],...bt?[bt]:Ze?[]:Ve]})),Qe=Zt(J)?.queueOrderedFinalConsumerCapability??null,X){if(!Qe)throw TypeError(`Refinement refresh omitted its final submission capability`);X.capability=Qe}Ze||=Qe,Ue.push(`mechanics-constitutive-refresh`)}if(qe&&!J)throw TypeError(`Refinement constitutive refresh did not execute`);if(We(G,je,Ze),We(q,ze,Ze),We(Y,bt?[bt]:[],Qe),await O(`mechanics-constitutive-refresh`,St,Ct,sn(J).mechanicsBuffer||wt),H?.g2p.history){let t=await ft();H.g2p.validate(),H.motionHistory=await t.publishResidentProductG2pHistoryWebGpu({device:e,g2pResult:u,sphParticleUpload:r,inputResidentProductMass:ve}),$e=H.motionHistory,H.motionValidate=()=>t.resolveResidentProductG2pHistoryPublication(H.motionHistory,{device:e,g2pResult:u,inputResidentProductMass:ve}),H.motionCleanup=H.motionValidate().cleanupCompletion}let Q=bn({postMechanicsParticleBuffers:a,sourceThermoBuffer:r?.thermoBuffer||null,schroederFarForceDeltaFusion:Ke,thermalStep:G,schroederSpatialReactionDiscoveryProposal:K,reactionStep:q,mechanicsRefreshStep:J,phaseCarrierTransferStep:Y,phaseSlotRefinementStep:qe,ledgerParcelStep:Je,phaseCarrierPlan:at,inputResidentProductMass:H?.motionHistory??ve,sphParticleUpload:r,mlsMpmParticleUpload:i,schroederSpatialEpochGeneration:B}),Nt=Q.inputResidentProductMass,Pt=Q.emittedResidentProductMass,Ft=!!Nt,It=!!Pt,Lt=Number(Ft)+Number(It),Rt=Lt===1?Nt||Pt:null,zt=z===yt&&d===`webgpu`,Ht=typeof ye==`function`,Ut=!!(Ft&&It&&Nt!==Pt&&mn(Nt,Pt));if(zt&&Ht&&Ut)throw $(`No-full-readback product history rejects distinct logical views over one physical product-event buffer`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_AMBIGUOUS_ALIAS`);if(zt&&Ht&&Ft&&It&&Nt===Pt&&Q.residentProductMass?.productEventBuffer&&!gn(Q.residentProductMass,e))throw $(`No-full-readback product history cannot publish one raw handle through two logical source lanes`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_UNAUTHENTICATED_ALIAS`);let Wt=Rt?.productEventBuffer?gn(Rt,e):null,Gt=!!(zt&&Ht&&Lt===1&&Rt?.productEventBuffer&&!Wt),Kt=!!Q.productMassMergeRequired,qt=!!(Kt||Gt),Jt=!!(zt&&Ht&&qt&&(Nt?.productEventBuffer||Pt?.productEventBuffer));if(Jt){if(typeof e?.createBuffer!=`function`||typeof e?.queue?.submit!=`function`)throw $(`No-full-readback product-history promotion requires one live WebGPU device`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_DEVICE_REQUIRED`);for(let t of[Nt,Pt].filter(e=>e?.productEventBuffer))if(!hn(t,e))throw $(`No-full-readback product-history source is not owned by the closure WebGPU device`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_DEVICE_MISMATCH`)}let Yt=H&&(q||H.motionHistory)?H:U;if(qt&&Ht||Yt){let t=Yt?await ft():null,n=Yt?Object.freeze({}):null,r=ye??t?.mergeResidentProductMassBuffersWebGpu;if(Yt&&r!==t.mergeResidentProductMassBuffersWebGpu)throw TypeError(`Captured product history requires its standard merge producer`);let i=await r({device:e,inputResidentProductMass:Nt,emittedResidentProductMass:Pt,readbackTelemetryAccumulator:rt,allowHostCompactionObservation:z!==yt,...Yt?{postMechanicsSourceCapture:n}:{}});if(i&&i!==Nt&&i!==Pt&&($e=i),Yt){let r=t.resolveResidentProductMassMergeSourceCapture(i,n);if(Yt.history=i,Yt.mergeRelease=r.release,Yt.mergeRetire=()=>{let e=r.retireOwnedOutput();return Yt.motionHistory?.destroyResidentProductMassBuffers(),e},Yt.mergeValidate=()=>t.resolveResidentProductMassMergeSourceCapture(i,n),U&&Yt===H&&(U.mergeValidate=Yt.mergeValidate),r.device!==e||r.inputResidentProductMass!==Nt||r.emittedResidentProductMass!==Pt)throw Z(`Current closure merged a different product history pair`)}if(Jt&&(!gn(i,e)||Gt&&i===Rt||Kt&&(i===Nt||i===Pt)))throw $(`No-full-readback product-history merge did not publish a distinct same-device GPU-count authority`,`ERR_MLS_MPM_POST_MECHANICS_PRODUCT_HISTORY_PROMOTION_INVALID`);Q=Object.freeze({...Q,residentProductMass:i,productMassMergeRequired:Yt?!1:!i,productMassStatus:i?`resident-product-mass-merged-gpu-resident`:`resident-product-mass-merge-failed`})}let Xt=[[`schroeder-far-force-delta-fusion`,Ke],[`schroeder-spatial-thermal-proposal`,G?re:null],[`thermal-step`,G],[`schroeder-spatial-reaction-discovery-proposal`,K],[`reaction-step`,q],...Xe?[[`condensate-extraction`,{backend:`webgpu`,fullParticleReadbackFree:!0,mapAsyncCount:1,readbackBytes:64,hostQueueFenceCount:0}]]:[],[`phase-carrier-transfer`,Y],[`phase-slot-refinement`,qe],[`ledger-vapor-parcel-transport`,Je],[`mechanics-refresh`,J]].filter(([,e])=>!!e).map(([e,t])=>[e,Zt(t)]);for(let[e,t]of Xt)rt.merge(t,e);typeof Ne?.snapshot==`function`&&Ne.enabled!==!1&&rt.markUnknown(`stage-mechanics-tracer`);let Qt=Xt.some(([,e])=>e?.fullParticleReadbackPerformed===!0||e?.fullReadbackPerformed===!0),$t=!!(d===`webgpu`&&!Qt&&Xt.every(([,e])=>e?.backend===`webgpu`&&e?.fullParticleReadbackFree===!0)),tn=!!($t&&Q.ready===!0&&Q.productMassMergeRequired!==!0&&Q.stateBuffer&&Q.thermoBuffer&&Q.mechanicsBuffer);if(W){let t=Zt(J),n=W.seals[0];if(W.wallRecord=n.exactFiniteWall??null,ee(g).finiteCapacity&&!W.wallRecord)throw TypeError(`Finite wall chain requires its genuine canonical wall successor`);let a=W.seals[W.stageNames.indexOf(`phaseCarrierTransfer`)],o=W.seals[W.stageNames.indexOf(`reactionStep`)]?.exactLedgerReaction,s=W.seals[W.stageNames.indexOf(`phaseSlotRefinement`)],c=s?.exactLedgerRefinement,l=W.seals[W.stageNames.indexOf(`ledgerParcels`)];if(W.parcelRecord=l?.exactLedgerParcels??null,Tt&&(!W.parcelRecord||l.sourcePredecessorSeal!==(s??a))||!t?.authorityValidationBuffer||!Q.ready||q&&!o?.validationBuffer||qe&&(!c||!s.refinementValidationBuffer||s.sourcePhaseSeal!==a)||Y&&(!a?.exactLedgerPhase||!a.phaseValidationBuffer))throw TypeError(`Chain closure requires captured thermal/refresh completion and reaction/phase rollback integration`);W.producer.validate();for(let e of W.seals)e.validate();let u=H&&!H.g2p.quantities?H.g2p.sourceRead.energy:null;W.energy=W.parcelRecord?.exactEnergy??c?.exactEnergy??a?.exactLedgerPhase?.exactEnergy??o?.exactEnergy??(n.exactThermal?null:n.exactEnergy??null),W.massRead=W.parcelRecord?.carrierMassRead??c?.carrierMassRead??a?.exactLedgerPhase?.carrierMassRead??o?.carrierMassRead??null;let d=W.massRead??(H?.g2p.sourceRead.energy?H.g2p.sourceRead.read:null);W.lineageRecord=o?.lineageRecord??null;let{prepareSchroederSpatialChainClosure:f}=await import(`./schroederSpatialChainClosureGpu-DIgS3XRv.js`);W.finalization=f({device:e,capture:W.producer,residualSourceControlBuffer:H?.g2p.sourceRead.residualMechanicsSource?.controlBuffer??null,clockOrigin:W.clockOrigin,sourceClock:W.sourceClock,original:{stateBuffer:r.stateBuffer,thermoBuffer:r.thermoBuffer,mechanicsBuffer:i.mechanicsBuffer},candidate:Q,refreshValidationBuffer:t.authorityValidationBuffer,thermalValidationBuffer:n?.exactThermal?.validationBuffer??t.authorityValidationBuffer,originalQuantities:H?.g2p.sourceRead.quantities??null,candidateQuantities:H?.seals.at(-1)?.exactMechanics??null,originalEnergy:u,candidateEnergy:W.energy,originalMassRead:d?H.g2p.sourceRead.read:null,candidateMassRead:d,parcelRecord:W.parcelRecord,wallRecord:W.wallRecord,lineageRecord:W.lineageRecord,sourceResidualHistory:H?.g2p.sourceRead.residualHistory??null,emittedResidualLedger:o?.residualLedger??null,phaseCandidateMassRead:a?.exactLedgerPhase?.carrierMassRead??null,refinementValidationBuffer:s?.refinementValidationBuffer??null,phasePredecessorMassRead:o?.carrierMassRead??H?.g2p.sourceRead.read??null,reactionValidationBuffer:o?.validationBuffer??null,sourceHistoryRead:H?.g2p.sourceRead.residentProductHistoryRead??null,candidateHistory:Q.residentProductMass??null,phaseValidationBuffer:a?.phaseValidationBuffer??null,phaseLineageCount:Y?.lineageCount??0});let p=e.createCommandEncoder();W.finalization.encode(p),W.producer.validate();for(let e of W.seals)e.validate();e.queue.submit([p.finish()])}let an={schema:ht,status:W?`post-mechanics-closure-awaiting-chain-admission`:Q.ready&&!Q.productMassMergeRequired?`post-mechanics-closure-complete`:`post-mechanics-closure-incomplete`,backend:d,authoritativeStageOrder:Object.freeze((qe?Object.freeze(_t.flatMap(e=>e===`phase-carrier-transfer-v2`?[e,`phase-slot-refinement`]:[e])):Xe?vt:_t).flatMap(e=>e===`mechanics-constitutive-refresh`&&jt?[`ledger-vapor-parcel-transport`,e]:[e])),executedStageOrder:Object.freeze([...Ue]),stageMechanicsTrace:typeof Ne?.result==`function`?Ne.result():{schema:`peercompute.ulg.sph-stage-mechanics-trace.v0`,status:Ne?`stage-mechanics-trace-tracer-malformed`:`stage-mechanics-trace-tracer-absent`,stages:[]},schroederFarForceDeltaFusion:Ke,thermalStep:G,reactionStep:q,mechanicsRefreshStep:J,phaseCarrierTransferStep:Y,phaseSlotRefinementStep:qe,ledgerParcelStep:Je,phaseCarrierPlan:at,continuation:Q,residentProductMass:Q.residentProductMass,generation:Q.generation,readbackMode:z,fullParticleReadbackPerformed:Qt,fullParticleReadbackFree:$t,residentContinuationReady:!W&&tn,...W?{chainAdmissionControlBuffer:W.finalization.controlBuffer}:{},...rt.snapshot(),scientificValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},cn=Object.freeze([...new Set([...Ze?[]:Ve,...bt&&!Qe?[bt]:[]])]);Object.defineProperty(an,"queueOrderedCleanupClaims",{value:cn,enumerable:!1}),Object.defineProperty(an,"phaseCarrierTransferFamilyReceipt",{value:Ye,enumerable:!1}),Ze&&Object.defineProperty(an,"queueOrderedFinalConsumerCapability",{value:Ze,enumerable:!1}),Object.defineProperty(an,"queueOrderedFinalConsumerCapabilities",{value:Object.freeze({upstream:Ze,phaseCarrierOutput:Qe}),enumerable:!1});let un=Cn(an,{device:e,postMechanicsParticleBuffers:a,sphParticleUpload:r,mlsMpmParticleUpload:i,aerosolCondensateTransition:Xe,transaction:V,generation:B});if(W&&(un.chainCapture=W),Be&&(un.phaseSlotCapture=Be,un.phaseSlotRefinementStep=qe,un.phaseSlotQueueRetirement=X),H&&(un.exactMassCapture=H,Ot(un)),U){for(let e of[`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`])if(!Q[e]||!U.seals.some(t=>t.output[e]===Q[e]))throw Z(`Captured current ${e} was not produced by a standard closure stage`);let t=U.metadata.epochIdentity,n={schema:r.schema,status:`webgpu-uploaded`,...t,particleCount:U.metadata.particleCount,aerosolFamily:U.metadata.aerosolFamily,identityRevision:r.identityRevision,stateBuffer:Q.stateBuffer,thermoBuffer:Q.thermoBuffer,identityBuffer:r.identityBuffer,stateStrideBytes:r.stateStrideBytes,thermoStrideBytes:r.thermoStrideBytes,identityStrideBytes:r.identityStrideBytes,stateBufferByteLength:Q.stateBuffer.size,thermoBufferByteLength:Q.thermoBuffer.size,identityBufferByteLength:r.identityBuffer?.size,ownsStateBuffer:!1,ownsThermoBuffer:!1,ownsIdentityBuffer:!1};if(!H&&!_(n))throw Z(`Current closure upload could not install its borrow lifecycle`);let a=Object.freeze({schema:i.schema,status:`webgpu-uploaded`,...t,particleCount:U.metadata.particleCount,mechanicsBuffer:Q.mechanicsBuffer,mechanicsStrideBytes:i.mechanicsStrideBytes,mechanicsBufferByteLength:Q.mechanicsBuffer.size,ownsMechanicsBuffer:!1});U.packet=Object.freeze({...U.metadata,exactInventory:!!H,sphParticleUpload:Object.freeze(n),mlsMpmParticleUpload:a,stateBuffer:Q.stateBuffer,thermoBuffer:Q.thermoBuffer,mechanicsBuffer:Q.mechanicsBuffer,residentProductMass:Q.residentProductMass,productCountDescriptor:Q.residentProductMass?be(Q.residentProductMass,e):null}),Q.residentProductMass&&U.sourceSnapshots.push([Q.residentProductMass,Object.freeze(Object.fromEntries([`productEventBuffer`,`productEventBufferByteLength`,`productEventRowCount`,`productEventStrideFloats`,`productEventStrideBytes`].map(e=>[e,Q.residentProductMass[e]])))]),un.gasSourceCapture=U,Vt(un)}return N!=null&&(await Bt(an,N,Oe,rt),Xe=un.aerosolCondensateTransition),Object.defineProperty(an,"aerosolCondensateTransition",{value:Xe,enumerable:!1}),an}catch(t){let n=J??Ve.get(`mechanicsRefresh`);X&&!Zt(n)?.queueOrderedFinalConsumerCapability&&x(X.claim,e,{producerOutput:X,cleanup:X.cleanup}),Qe??=Zt(n)?.queueOrderedFinalConsumerCapability??null,Ze??=Qe;for(let e of[G??Ve.get(`thermalStep`),q??Ve.get(`reactionStep`)]){let t=Zt(e);(t?.queueOrderedCleanupClaims??[t?.queueOrderedCleanupClaim].filter(Boolean)).length&&Ze&&!t.queueOrderedRetainedOutputFinalConsumerCapability&&(t.queueOrderedRetainedOutputFinalConsumerCapability=Ze)}if(W&&(t.chainClosureCleanupCompletion=w(e,()=>Ft(W)),t.chainClosureCleanupCompletion.catch(()=>{})),Lt(H),Be){for(let e of Be.seals)e.release();Be.released=!0}if(tt&&(H.selectionCleanup=tt.release()),U){if(!U.exactCapture){for(let e of U.seals)e.release();U.mergeRelease?.()}U.originalUploadRelease?.(),U.aerosolRead&&ge(U.aerosolRead)}Xe&&me(Xe),ot(),K?.destroy?.();let o=null,s={schema:`peercompute.ulg.mls-mpm-post-mechanics-failure-cleanup.v1`,status:`post-mechanics-failure-cleanup-pending-owner-fence`,releasedOwnerFamilyCount:0,releasedComponentCount:0,releasedResidentProductMassCount:0,rawDestroyedBufferCount:0,blockers:[]},c=new Promise(e=>{o=e});throw Object.defineProperty(s,"completion",{value:c,enumerable:!1}),t&&(typeof t==`object`||typeof t==`function`)&&(Ze&&Object.defineProperty(t,"queueOrderedFinalConsumerCapability",{value:Ze,enumerable:!1,configurable:!0}),Object.defineProperty(t,"queueOrderedFinalConsumerCapabilities",{value:Object.freeze({upstream:Ze,phaseCarrierOutput:Qe}),enumerable:!1,configurable:!0}),Object.defineProperty(t,"queueOrderedCleanupClaims",{value:Object.freeze([]),enumerable:!1,configurable:!0}),Object.defineProperty(t,"postMechanicsCleanupReceipt",{value:s,enumerable:!1,configurable:!0}),Object.defineProperty(t,"postMechanicsCleanupCompletion",{value:c,enumerable:!1,configurable:!0})),O(e,async()=>{try{await Promise.all([...H?.seals.map(e=>e.sourceCleanupCompletion?.())??[],H?.selectionCleanup,H?.motionCleanup,t?.exactHistoryPublicationCleanupCompletion,t?.exactThermalSourceCleanupCompletion,t?.exactReactionSourceCleanupCompletion,t?.exactReactionStepCleanupCompletion,t?.exactMechanicsRefreshCleanupCompletion]);let e=vn({postMechanicsParticleBuffers:a,sphParticleUpload:r,mlsMpmParticleUpload:i,schroederFarForceDeltaFusion:Ke,thermalStep:G??Ve.get(`thermalStep`),reactionStep:q??Ve.get(`reactionStep`),mechanicsRefreshStep:J??Ve.get(`mechanicsRefresh`),phaseCarrierTransferStep:Y??Ve.get(`phaseCarrierTransfer`),phaseSlotRefinementStep:qe??Ve.get(`phaseSlotRefinement`),ledgerParcelStep:Je??Ve.get(`ledgerParcels`),inputResidentProductMass:ve,replacementResidentProductMass:$e});Object.assign(s,{...e,blockers:[...e.blockers||[]]}),await Promise.resolve(e.completion).then(e=>{Object.assign(s,{...e,blockers:[...e.blockers||[]]}),o(s)})}catch(e){s.status=`post-mechanics-failure-cleanup-blocked`,s.blockers.push({reason:String(e)}),o(s)}}),t}}g({validateMlsMpmPostMechanicsContinuationClaim:Mn});export{dn as C,Rn as S,Ue as T,sn as _,pn as a,rn as b,en as c,Rt as d,Xt as f,tn as g,Wt as h,On as i,ln as l,It as m,Kt as n,In as o,an as p,Ut as r,fn as s,jn as t,un as u,on as v,lt as w,Ln as x,nn as y};
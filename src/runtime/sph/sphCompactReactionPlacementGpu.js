import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  deferSubmittedWorkCleanup
} from '../webgpuComputeLayout.js';

// Compact GPU-native reaction product placement for single-device / 8-slot mobile
// adapters (`ss=0`, `maxStorageBuffersPerShaderStage <= 8`).
// Four data-race-free compute passes in a single command encoder:
// - Pass 1 (`collect_slots`): 4 storage bindings + 1 uniform, `@workgroup_size(64)`.
//   Compacts empty unreserved spare slots (NaN-safe mass <= 0 & 252/254 guards)
//   AND active finite carriers (including finite mechanics[4] J > 0, V0 > 0 validation).
// - Pass 2 (`claim_product_slots`): 4 storage bindings + 1 uniform, `@workgroup_size(64)`.
//   Strictly read-only on particle buffers; canonical event_valid + finite_f32 gates;
//   single scan over compacted active carriers with physical per-pair capture radius
//   (4 * (r_event + r_cand)), condensed<->condensed-only cross-phase fallback (never gas<->condensed),
//   and contention-free multi-event merge recording (zero dropped events).
// - Pass 3A (`commit_spare_placements`): 5 storage bindings + 1 uniform, `@workgroup_size(64)`.
//   Disjoint writes for uniquely claimed Mode-2 spare slots (canonical ABI parity).
// - Pass 3B (`commit_carrier_merges`): 5 storage bindings + 1 uniform, `@workgroup_size(64)`.
//   One thread per active carrier folds ALL assigned Mode-1/Mode-3 events with exact mass,
//   momentum, and total U+KE conservation, canonical J/F deformation rescaling, one-hot thermo1,
//   preserved thermo2.x/thermo2.w, and race-free product_events consumption.
// Zero host readback, zero material/preset branches, zero private spatial grids,
// zero steady-state buffer churn.

const PHASE_COMPANION_RESERVED_STATUS = 254.0;
const SPLIT_SPARE_RESERVED_STATUS = 252.0;
const AVOGADRO_PER_MOL = 6.02214076e23;
const COMPACT_PLACEMENT_WORKGROUP_SIZE = 64;
const PARAMS_BYTE_LENGTH = 32;
const MAX_SLOT_INDEX = 0x3fffffff;

const GPU_BUFFER_USAGE = Object.freeze({
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 0x08,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 0x40,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 0x80
});

const SHARED_FINITE_HELPERS_WGSL = /* wgsl */`
fn finite_f32(v: f32) -> bool {
  return v == v && abs(v) <= 3.402823e38;
}

fn finite_vec3(v: vec3<f32>) -> bool {
  return finite_f32(v.x) && finite_f32(v.y) && finite_f32(v.z);
}

fn finite_vec4(v: vec4<f32>) -> bool {
  return finite_f32(v.x) && finite_f32(v.y) && finite_f32(v.z) && finite_f32(v.w);
}

fn clamp_box_pos(pos: vec3<f32>, box_x: f32, box_y: f32, box_z: f32) -> vec3<f32> {
  if (box_x > 0.0 && box_y > 0.0 && box_z > 0.0) {
    let margin = vec3<f32>(
      min(0.02, box_x * 0.05),
      min(0.02, box_y * 0.05),
      min(0.02, box_z * 0.05)
    );
    return clamp(pos, margin, vec3<f32>(box_x, box_y, box_z) - margin);
  }
  return pos;
}

fn phase_is_condensed(phase_id: f32) -> bool {
  return phase_id >= 0.5 && phase_id < 2.5;
}

fn represented_entities(mass_kg: f32, molar_mass_kg_per_mol: f32) -> f32 {
  if (!(mass_kg > 0.0) || !(molar_mass_kg_per_mol > 0.0)) {
    return 0.0;
  }
  let entities = (mass_kg / molar_mass_kg_per_mol) * ${AVOGADRO_PER_MOL};
  return select(0.0, entities, entities == entities && abs(entities) <= 3.0e38);
}
`;

export const sphCompactReactionPlacementCollectWgsl = /* wgsl */`
struct CompactPlacementParams {
  particle_count: u32,
  event_count: u32,
  box_x: f32,
  box_y: f32,
  box_z: f32,
  merge_radius_m: f32,
  max_carrier_volume_scale: f32,
  min_placed_mass_kg: f32,
};

@group(0) @binding(0) var<storage, read> next_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> next_thermo: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> next_mechanics: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> scratch: array<atomic<u32>>;
@group(0) @binding(4) var<uniform> params: CompactPlacementParams;

const PHASE_COMPANION_RESERVED_STATUS: f32 = ${PHASE_COMPANION_RESERVED_STATUS};
const SPLIT_SPARE_RESERVED_STATUS: f32 = ${SPLIT_SPARE_RESERVED_STATUS};

${SHARED_FINITE_HELPERS_WGSL}

@compute @workgroup_size(${COMPACT_PLACEMENT_WORKGROUP_SIZE})
fn collect_slots(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= params.particle_count) {
    return;
  }
  let spare_base = 4u;
  let active_base = 4u + params.particle_count;
  let merge_count_base = 4u + params.particle_count * 2u;
  atomicStore(&scratch[merge_count_base + i], 0u);

  let state0 = next_state[i * 2u];
  let state1 = next_state[i * 2u + 1u];
  let t0 = next_thermo[i * 3u];
  let t2 = next_thermo[i * 3u + 2u];
  let m4 = next_mechanics[i * 8u + 4u];
  let mass_kg = state0.w;
  if (mass_kg > 0.0) {
    if (
      finite_vec4(state0)
      && finite_vec4(state1)
      && finite_vec4(t0)
      && finite_vec4(t2)
      && finite_vec4(m4)
      && t0.x > 0.0
      && t0.y > 0.0
      && t0.w > 0.0
      && m4.z > 0.0
      && m4.w > 0.0
    ) {
      let a_idx = atomicAdd(&scratch[2u], 1u);
      if (a_idx < params.particle_count) {
        atomicStore(&scratch[active_base + a_idx], i);
      }
    }
    return;
  }
  // Fail-closed on NaN/non-finite particle mass (matches canonical state0.w <= 0.0 check).
  if (!(mass_kg <= 0.0) || !finite_f32(mass_kg)) {
    return;
  }
  // Fail-closed on NaN thermo status (matches canonical spatial classification >= 0.5 check).
  let status = t2.z;
  let unreserved =
    abs(status - PHASE_COMPANION_RESERVED_STATUS) >= 0.5
    && abs(status - SPLIT_SPARE_RESERVED_STATUS) >= 0.5;
  if (!unreserved) {
    return;
  }
  let s_idx = atomicAdd(&scratch[0u], 1u);
  if (s_idx < params.particle_count) {
    atomicStore(&scratch[spare_base + s_idx], i);
  }
}
`;

export const sphCompactReactionPlacementClaimWgsl = /* wgsl */`
struct CompactPlacementParams {
  particle_count: u32,
  event_count: u32,
  box_x: f32,
  box_y: f32,
  box_z: f32,
  merge_radius_m: f32,
  max_carrier_volume_scale: f32,
  min_placed_mass_kg: f32,
};

@group(0) @binding(0) var<storage, read> product_events: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> next_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> next_thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> scratch: array<atomic<u32>>;
@group(0) @binding(4) var<uniform> params: CompactPlacementParams;

${SHARED_FINITE_HELPERS_WGSL}

@compute @workgroup_size(${COMPACT_PLACEMENT_WORKGROUP_SIZE})
fn claim_product_slots(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= params.event_count) {
    return;
  }
  let spare_base = 4u;
  let active_base = 4u + params.particle_count;
  let merge_count_base = 4u + params.particle_count * 2u;
  let assign_base = 4u + params.particle_count * 3u;
  let merge_events_base = assign_base + params.event_count;
  atomicStore(&scratch[assign_base + e], 0u);

  let base = e * 8u;
  let row0 = product_events[base];
  let row1 = product_events[base + 1u];
  let row2 = product_events[base + 2u];
  let row3 = product_events[base + 3u];
  let row4 = product_events[base + 4u];
  let row5 = product_events[base + 5u];
  let row6 = product_events[base + 6u];
  let row7 = product_events[base + 7u];

  // Canonical event_valid & finiteness gate (mirrors sphReactionWgsl.js place_product_events).
  let unplaced_mass_kg = row3.y;
  let molar_mass = row3.w;
  let temperature_k = row4.x;
  let rest_density = row4.y;
  let product_u = row4.w;
  let material_id = row1.x;
  let phase_id = row2.w;
  if (
    row4.z != 1.0
    || row7.z != 1.0
    || !(unplaced_mass_kg > params.min_placed_mass_kg)
    || !finite_f32(unplaced_mass_kg)
    || !(molar_mass > 0.0)
    || !finite_f32(molar_mass)
    || !(material_id > 0.0)
    || !finite_f32(material_id)
    || !(phase_id > 0.0)
    || !finite_f32(phase_id)
    || !(rest_density > 0.0)
    || !finite_f32(rest_density)
    || !(temperature_k > 0.0)
    || !finite_f32(temperature_k)
    || !(row0.w > 0.0)
    || !finite_f32(row0.w)
    || !finite_f32(product_u)
    || !finite_vec3(row0.xyz)
    || !finite_vec3(row5.xyz)
    || !finite_f32(row5.w)
    || !finite_vec4(row6)
    || !finite_f32(row7.x)
    || !finite_f32(row7.y)
    || !(represented_entities(unplaced_mass_kg, molar_mass) > 0.0)
  ) {
    return;
  }

  let event_pos = clamp_box_pos(row0.xyz, params.box_x, params.box_y, params.box_z);
  let event_rest_vol = unplaced_mass_kg / rest_density;
  let event_support_vol = select(event_rest_vol, row5.w, row5.w > 0.0);
  let event_support_r = pow(max(event_support_vol, 1.0e-18) * 0.238732414637843, 1.0 / 3.0);
  let event_condensed = phase_is_condensed(phase_id);
  let active_count = min(atomicLoad(&scratch[2u]), params.particle_count);

  // Single contention-free pass over compacted active carriers:
  // finds (1) nearest physical capture-merge candidate, (2) nearest same-phase fallback,
  // and (3) nearest condensed<->condensed fallback (strictly forbidding gas<->condensed!).
  var best_capture_slot = params.particle_count;
  var best_capture_d2 = 3.402823e38;
  var best_same_phase_slot = params.particle_count;
  var best_same_phase_d2 = 3.402823e38;
  var best_cond_fallback_slot = params.particle_count;
  var best_cond_fallback_d2 = 3.402823e38;

  for (var a = 0u; a < active_count; a = a + 1u) {
    let cand = atomicLoad(&scratch[active_base + a]);
    if (cand >= params.particle_count) {
      continue;
    }
    let c_thermo0 = next_thermo[cand * 3u];
    if (c_thermo0.x != material_id) {
      continue;
    }
    let c_state = next_state[cand * 2u];
    if (!(c_state.w > 0.0)) {
      continue;
    }
    let diff = c_state.xyz - event_pos;
    let d2 = dot(diff, diff);
    let same_phase = abs(c_thermo0.y - phase_id) <= 0.25;
    if (same_phase) {
      if (d2 < best_same_phase_d2) {
        best_same_phase_d2 = d2;
        best_same_phase_slot = cand;
      }
      let c_thermo2 = next_thermo[cand * 3u + 2u];
      let cand_fallback_r = pow(
        max(c_state.w / max(c_thermo0.w, 1.0e-12), 1.0e-18) * 0.238732414637843,
        1.0 / 3.0
      );
      let cand_r = select(
        cand_fallback_r,
        max(c_thermo2.x, c_thermo2.w),
        c_thermo2.x > 0.0 || c_thermo2.w > 0.0
      );
      let pair_capture_r = max(4.0 * (event_support_r + cand_r), max(params.merge_radius_m, 0.0));
      let pair_capture_r2 = pair_capture_r * pair_capture_r;
      let ref_r = max(cand_r, event_support_r);
      let max_parcel_mass = max(
        unplaced_mass_kg * 8.0,
        rest_density * (ref_r * ref_r * ref_r) * 32.0 * params.max_carrier_volume_scale
      );
      if (d2 < pair_capture_r2 && c_state.w < max_parcel_mass && d2 < best_capture_d2) {
        best_capture_d2 = d2;
        best_capture_slot = cand;
      }
    } else if (event_condensed && phase_is_condensed(c_thermo0.y)) {
      if (d2 < best_cond_fallback_d2) {
        best_cond_fallback_d2 = d2;
        best_cond_fallback_slot = cand;
      }
    }
  }

  // Step 1: Capture-merge into nearest same-(material, phase) carrier within physical capture radius.
  if (best_capture_slot < params.particle_count) {
    atomicStore(&scratch[assign_base + e], (1u << 30u) | best_capture_slot);
    atomicAdd(&scratch[merge_count_base + best_capture_slot], 1u);
    let m_idx = atomicAdd(&scratch[3u], 1u);
    if (m_idx < params.event_count) {
      atomicStore(&scratch[merge_events_base + m_idx], e);
    }
    return;
  }

  // Step 2: Materialize into a uniquely claimed unreserved empty spare slot.
  let spare_count = min(atomicLoad(&scratch[0u]), params.particle_count);
  let claim_idx = atomicAdd(&scratch[1u], 1u);
  if (claim_idx < spare_count) {
    let slot = atomicLoad(&scratch[spare_base + claim_idx]);
    if (slot < params.particle_count) {
      atomicStore(&scratch[assign_base + e], (2u << 30u) | slot);
      return;
    }
  }

  // Step 3: Terminal fallback merge when all spare slots are full (same-phase preferred,
  // then condensed<->condensed same-material; gas events NEVER merge into condensed carriers).
  let fallback_slot = select(
    best_cond_fallback_slot,
    best_same_phase_slot,
    best_same_phase_slot < params.particle_count
  );
  if (fallback_slot < params.particle_count) {
    atomicStore(&scratch[assign_base + e], (3u << 30u) | fallback_slot);
    atomicAdd(&scratch[merge_count_base + fallback_slot], 1u);
    let m_idx = atomicAdd(&scratch[3u], 1u);
    if (m_idx < params.event_count) {
      atomicStore(&scratch[merge_events_base + m_idx], e);
    }
  }
}
`;

export const sphCompactReactionPlacementCommitWgsl = /* wgsl */`
struct CompactPlacementParams {
  particle_count: u32,
  event_count: u32,
  box_x: f32,
  box_y: f32,
  box_z: f32,
  merge_radius_m: f32,
  max_carrier_volume_scale: f32,
  min_placed_mass_kg: f32,
};

@group(0) @binding(0) var<storage, read_write> product_events: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read_write> next_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> next_thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> next_mechanics: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> scratch: array<u32>;
@group(0) @binding(5) var<uniform> params: CompactPlacementParams;

${SHARED_FINITE_HELPERS_WGSL}

fn one_hot_phase_fractions(phase_id: f32) -> vec4<f32> {
  return vec4<f32>(
    select(0.0, 1.0, phase_id >= 0.5 && phase_id < 1.5),
    select(0.0, 1.0, phase_id >= 1.5 && phase_id < 2.5),
    select(0.0, 1.0, phase_id >= 2.5 && phase_id < 3.5),
    select(0.0, 1.0, phase_id >= 3.5)
  );
}

// Pass 3A: Fresh spare-slot materializations (Mode 2; disjoint spare slots & events).
@compute @workgroup_size(${COMPACT_PLACEMENT_WORKGROUP_SIZE})
fn commit_spare_placements(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= params.event_count) {
    return;
  }
  let assign_base = 4u + params.particle_count * 3u;
  let assigned = scratch[assign_base + e];
  let mode = assigned >> 30u;
  let slot = assigned & 0x3fffffffu;
  if (mode != 2u || slot >= params.particle_count) {
    return;
  }

  let base = e * 8u;
  let row0 = product_events[base];
  let row1 = product_events[base + 1u];
  let row2 = product_events[base + 2u];
  let row3 = product_events[base + 3u];
  let row4 = product_events[base + 4u];
  let row5 = product_events[base + 5u];
  let row6 = product_events[base + 6u];
  let row7 = product_events[base + 7u];

  let unplaced_mass_kg = row3.y;
  let rest_density = row4.y;
  let temperature_k = row4.x;
  let product_u = row4.w;
  let material_id = row1.x;
  let phase_id = row2.w;
  let event_pos = clamp_box_pos(row0.xyz, params.box_x, params.box_y, params.box_z);
  let entity_count = represented_entities(unplaced_mass_kg, row3.w);
  let rest_volume = unplaced_mass_kg / rest_density;
  if (!(rest_volume > 0.0) || !finite_f32(rest_volume) || !(entity_count > 0.0)) {
    return;
  }
  let support_vol = select(rest_volume, row5.w, row5.w > 0.0);
  let support_radius_m = pow(max(support_vol, 1.0e-18) * 0.238732414637843, 1.0 / 3.0);

  let s_base = slot * 2u;
  let t_base = slot * 3u;
  let m_base = slot * 8u;

  next_state[s_base] = vec4<f32>(event_pos, unplaced_mass_kg);
  next_state[s_base + 1u] = vec4<f32>(row5.xyz, product_u);
  next_thermo[t_base] = vec4<f32>(material_id, phase_id, temperature_k, rest_density);
  next_thermo[t_base + 1u] = one_hot_phase_fractions(phase_id);
  next_thermo[t_base + 2u] = vec4<f32>(support_radius_m, entity_count, 1.0, support_radius_m);
  next_mechanics[m_base] = vec4<f32>(1.0, 0.0, 0.0, 0.0);
  next_mechanics[m_base + 1u] = vec4<f32>(1.0, 0.0, 0.0, 0.0);
  next_mechanics[m_base + 2u] = vec4<f32>(1.0, 0.0, 0.0, 0.0);
  next_mechanics[m_base + 3u] = vec4<f32>(0.0, 0.0, 0.0, 0.0);
  next_mechanics[m_base + 4u] = vec4<f32>(0.0, 0.0, 1.0, rest_volume);
  next_mechanics[m_base + 5u] = vec4<f32>(row7.y, row7.z, row6.x, row6.y);
  next_mechanics[m_base + 6u] = vec4<f32>(row6.z, row6.w, row7.x, row7.z);
  next_mechanics[m_base + 7u] = vec4<f32>(0.0, 0.0, 0.0, 0.0);

  product_events[base + 3u] = vec4<f32>(row3.x + unplaced_mass_kg, 0.0, row3.z, row3.w);
  product_events[base + 4u] = vec4<f32>(row4.x, row4.y, 0.0, row4.w);
  product_events[base + 7u] = vec4<f32>(row7.xyz, 3.0);
}

// Pass 3B: Multi-event carrier merge folding (Mode 1 & Mode 3; one exclusive thread per carrier).
@compute @workgroup_size(${COMPACT_PLACEMENT_WORKGROUP_SIZE})
fn commit_carrier_merges(@builtin(global_invocation_id) gid: vec3<u32>) {
  let slot = gid.x;
  if (slot >= params.particle_count) {
    return;
  }
  let merge_count_base = 4u + params.particle_count * 2u;
  if (scratch[merge_count_base + slot] == 0u) {
    return;
  }

  let s_base = slot * 2u;
  let t_base = slot * 3u;
  let m_base = slot * 8u;
  let old_pos_m = next_state[s_base];
  let old_vel_u = next_state[s_base + 1u];
  let old_t0 = next_thermo[t_base];
  let old_t2 = next_thermo[t_base + 2u];
  let old_m4 = next_mechanics[m_base + 4u];
  if (
    !(old_pos_m.w > 0.0)
    || !(old_m4.z > 0.0)
    || !(old_m4.w > 0.0)
    || !finite_vec4(old_pos_m)
    || !finite_vec4(old_vel_u)
    || !finite_vec4(old_t0)
    || !finite_vec4(old_t2)
    || !finite_vec4(old_m4)
  ) {
    return;
  }

  let assign_base = 4u + params.particle_count * 3u;
  let merge_events_base = assign_base + params.event_count;
  let total_merges = min(scratch[3u], params.event_count);

  var total_mass = old_pos_m.w;
  var weighted_pos = old_pos_m.xyz * old_pos_m.w;
  var total_mom = old_vel_u.xyz * old_pos_m.w;
  var total_energy = old_pos_m.w * (old_vel_u.w + 0.5 * dot(old_vel_u.xyz, old_vel_u.xyz));
  var weighted_temp = old_t0.z * old_pos_m.w;
  var added_entities = 0.0;
  var added_rest_vol = 0.0;
  var applied = 0u;

  for (var m = 0u; m < total_merges; m = m + 1u) {
    let e = scratch[merge_events_base + m];
    if (e >= params.event_count) {
      continue;
    }
    let assigned = scratch[assign_base + e];
    let mode = assigned >> 30u;
    let target_slot = assigned & 0x3fffffffu;
    if (target_slot != slot || (mode != 1u && mode != 3u)) {
      continue;
    }
    let base = e * 8u;
    let row0 = product_events[base];
    let row2 = product_events[base + 2u];
    let row3 = product_events[base + 3u];
    let row4 = product_events[base + 4u];
    let row5 = product_events[base + 5u];
    let row7 = product_events[base + 7u];
    let dm = row3.y;
    let vel_e = row5.xyz;
    let u_e = row4.w;
    let t_e = row4.x;
    let event_pos = clamp_box_pos(row0.xyz, params.box_x, params.box_y, params.box_z);
    // On condensed<->condensed cross-phase fallback, evaluate incoming rest volume at the
    // receiving carrier's condensed rest density so carrier V0 stays phase-consistent.
    let cross_phase = abs(old_t0.y - row2.w) > 0.25;
    let eff_rho = select(row4.y, old_t0.w, cross_phase && old_t0.w > 0.0);
    let ev_vol = dm / max(eff_rho, 1.0e-12);
    let ent = represented_entities(dm, row3.w);
    if (!(ev_vol > 0.0) || !finite_f32(ev_vol) || !(ent > 0.0)) {
      continue;
    }

    total_mass = total_mass + dm;
    weighted_pos = weighted_pos + event_pos * dm;
    total_mom = total_mom + vel_e * dm;
    total_energy = total_energy + dm * (u_e + 0.5 * dot(vel_e, vel_e));
    weighted_temp = weighted_temp + t_e * dm;
    added_entities = added_entities + ent;
    added_rest_vol = added_rest_vol + ev_vol;
    applied = applied + 1u;
  }

  if (applied == 0u) {
    return;
  }

  let inv_mass = 1.0 / max(total_mass, 1.0e-20);
  let new_pos = clamp_box_pos(weighted_pos * inv_mass, params.box_x, params.box_y, params.box_z);
  let new_vel = total_mom * inv_mass;
  let new_u = (total_energy - 0.5 * total_mass * dot(new_vel, new_vel)) * inv_mass;
  let new_temp = weighted_temp * inv_mass;
  let merged_rest_vol = old_m4.w + added_rest_vol;
  let merged_cur_vol = old_m4.z * old_m4.w + added_rest_vol;
  let merged_j = merged_cur_vol / max(merged_rest_vol, 1.0e-20);
  let def_scale = pow(max(merged_j / max(old_m4.z, 1.0e-20), 1.0e-20), 1.0 / 3.0);
  let merged_entities = old_t2.y + added_entities;
  if (
    !finite_vec3(new_pos)
    || !finite_vec3(new_vel)
    || !finite_f32(new_u)
    || !finite_f32(new_temp)
    || !(merged_rest_vol > 0.0)
    || !(merged_j > 0.0)
    || !finite_f32(merged_rest_vol)
    || !finite_f32(merged_j)
    || !finite_f32(def_scale)
    || !finite_f32(merged_entities)
  ) {
    return;
  }

  next_state[s_base] = vec4<f32>(new_pos, total_mass);
  next_state[s_base + 1u] = vec4<f32>(new_vel, new_u);
  next_thermo[t_base] = vec4<f32>(old_t0.x, old_t0.y, new_temp, old_t0.w);
  // Reset thermo1 one-hot on active receiver phase (canonical parity: invalidates stale two-phase plateau weights).
  next_thermo[t_base + 1u] = one_hot_phase_fractions(old_t0.y);
  // Preserve carrier thermo2.x (smoothingLengthM) and thermo2.w (visualParticleRadiusM) unchanged on merge!
  next_thermo[t_base + 2u] = vec4<f32>(old_t2.x, merged_entities, old_t2.z, old_t2.w);
  // Canonical isotropic deformation-gradient F rescaling (mechanics[0], mechanics[1], mechanics[2].x only!).
  next_mechanics[m_base] = next_mechanics[m_base] * def_scale;
  next_mechanics[m_base + 1u] = next_mechanics[m_base + 1u] * def_scale;
  let def_row2 = next_mechanics[m_base + 2u];
  next_mechanics[m_base + 2u] = vec4<f32>(def_row2.x * def_scale, def_row2.yzw);
  next_mechanics[m_base + 4u] = vec4<f32>(old_m4.x, old_m4.y, merged_j, merged_rest_vol);

  // Atomically consume merged product_events rows ONLY after carrier state commit passed all finiteness guards!
  for (var m = 0u; m < total_merges; m = m + 1u) {
    let e = scratch[merge_events_base + m];
    if (e >= params.event_count) {
      continue;
    }
    let assigned = scratch[assign_base + e];
    let mode = assigned >> 30u;
    let target_slot = assigned & 0x3fffffffu;
    if (target_slot != slot || (mode != 1u && mode != 3u)) {
      continue;
    }
    let base = e * 8u;
    let row2 = product_events[base + 2u];
    let row3 = product_events[base + 3u];
    let row4 = product_events[base + 4u];
    let row7 = product_events[base + 7u];
    let dm = row3.y;
    let cross_phase = abs(old_t0.y - row2.w) > 0.25;
    let eff_rho = select(row4.y, old_t0.w, cross_phase && old_t0.w > 0.0);
    let ev_vol = dm / max(eff_rho, 1.0e-12);
    let ent = represented_entities(dm, row3.w);
    if (!(ev_vol > 0.0) || !finite_f32(ev_vol) || !(ent > 0.0)) {
      continue;
    }
    product_events[base + 3u] = vec4<f32>(row3.x, 0.0, row3.z, row3.w);
    product_events[base + 4u] = vec4<f32>(row4.x, row4.y, 0.0, row4.w);
    product_events[base + 7u] = vec4<f32>(row7.xyz, select(4.0, 5.0, mode == 3u));
  }
}
`;

export const COMPACT_PLACEMENT_COLLECT_BINDINGS = Object.freeze([
  computeBufferBinding(0, 'read-only-storage'),
  computeBufferBinding(1, 'read-only-storage'),
  computeBufferBinding(2, 'read-only-storage'),
  computeBufferBinding(3, 'storage'),
  computeBufferBinding(4, 'uniform')
]);

export const COMPACT_PLACEMENT_CLAIM_BINDINGS = Object.freeze([
  computeBufferBinding(0, 'read-only-storage'),
  computeBufferBinding(1, 'read-only-storage'),
  computeBufferBinding(2, 'read-only-storage'),
  computeBufferBinding(3, 'storage'),
  computeBufferBinding(4, 'uniform')
]);

export const COMPACT_PLACEMENT_COMMIT_BINDINGS = Object.freeze([
  computeBufferBinding(0, 'storage'),
  computeBufferBinding(1, 'storage'),
  computeBufferBinding(2, 'storage'),
  computeBufferBinding(3, 'storage'),
  computeBufferBinding(4, 'read-only-storage'),
  computeBufferBinding(5, 'uniform')
]);

const ZERO_COUNTERS = new Uint32Array([0, 0, 0, 0]);
const deviceResourceCache = new WeakMap();

function acquireCompactPlacementDeviceResources(device, requiredScratchByteLength) {
  let entry = deviceResourceCache.get(device);
  if (!entry) {
    const scratchBuffer = device.createBuffer({
      label: 'ulg-compact-rx-place-scratch',
      size: requiredScratchByteLength,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
    });
    const paramsBuffer = device.createBuffer({
      label: 'ulg-compact-rx-place-params',
      size: PARAMS_BYTE_LENGTH,
      usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    });
    entry = {
      scratchBuffer,
      scratchByteLength: requiredScratchByteLength,
      paramsBuffer,
      lastParamsKey: null
    };
    deviceResourceCache.set(device, entry);
    return entry;
  }
  if (requiredScratchByteLength > entry.scratchByteLength) {
    const oldScratch = entry.scratchBuffer;
    entry.scratchBuffer = device.createBuffer({
      label: 'ulg-compact-rx-place-scratch',
      size: requiredScratchByteLength,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
    });
    entry.scratchByteLength = requiredScratchByteLength;
    if (oldScratch && typeof oldScratch.destroy === 'function') {
      deferSubmittedWorkCleanup(device, () => oldScratch.destroy());
    }
  }
  return entry;
}

export function runCompactReactionProductPlacementWebGpu({
  device,
  productEventBuffer,
  eventCount,
  particleCount,
  nextStateBuffer,
  nextThermoBuffer,
  nextMechanicsBuffer,
  boxDimsM = null,
  mergeRadiusM = 0,
  maxCarrierVolumeScale = 0.5,
  minPlacedMassKg = 1e-12
} = {}) {
  if (
    !device
    || !productEventBuffer
    || !nextStateBuffer
    || !nextThermoBuffer
    || !nextMechanicsBuffer
    || !Number.isInteger(particleCount)
    || particleCount <= 0
    || particleCount > MAX_SLOT_INDEX
    || !Number.isInteger(eventCount)
    || eventCount <= 0
  ) {
    return null;
  }
  const particleWorkgroups = Math.ceil(particleCount / COMPACT_PLACEMENT_WORKGROUP_SIZE);
  const eventWorkgroups = Math.ceil(eventCount / COMPACT_PLACEMENT_WORKGROUP_SIZE);
  const maxWorkgroups = device.limits?.maxComputeWorkgroupsPerDimension ?? 65535;
  if (particleWorkgroups > maxWorkgroups || eventWorkgroups > maxWorkgroups) {
    return null;
  }
  const scratchWordCount = 4 + particleCount * 3 + eventCount * 2;
  const scratchByteLength = Math.max(16, scratchWordCount * Uint32Array.BYTES_PER_ELEMENT);
  const maxStorageBytes = device.limits?.maxStorageBufferBindingSize ?? 134217728;
  if (scratchByteLength > maxStorageBytes) {
    return null;
  }
  const resources = acquireCompactPlacementDeviceResources(device, scratchByteLength);
  const boxX = Number(boxDimsM?.[0]) > 0 ? Number(boxDimsM[0]) : 0;
  const boxY = Number(boxDimsM?.[1]) > 0 ? Number(boxDimsM[1]) : 0;
  const boxZ = Number(boxDimsM?.[2]) > 0 ? Number(boxDimsM[2]) : 0;
  const safeMergeR = Number.isFinite(mergeRadiusM) && mergeRadiusM >= 0 ? mergeRadiusM : 0;
  const safeVolScale = Number.isFinite(maxCarrierVolumeScale) && maxCarrierVolumeScale > 0
    ? maxCarrierVolumeScale
    : 0.5;
  const safeMinMass = Number.isFinite(minPlacedMassKg) && minPlacedMassKg >= 0
    ? minPlacedMassKg
    : 1e-12;

  const paramsKey = `${particleCount}|${eventCount}|${boxX}|${boxY}|${boxZ}|${safeMergeR}|${safeVolScale}|${safeMinMass}`;
  if (resources.lastParamsKey !== paramsKey) {
    const paramsBytes = new ArrayBuffer(PARAMS_BYTE_LENGTH);
    const paramsU32 = new Uint32Array(paramsBytes);
    const paramsF32 = new Float32Array(paramsBytes);
    paramsU32[0] = particleCount >>> 0;
    paramsU32[1] = eventCount >>> 0;
    paramsF32[2] = boxX;
    paramsF32[3] = boxY;
    paramsF32[4] = boxZ;
    paramsF32[5] = safeMergeR;
    paramsF32[6] = safeVolScale;
    paramsF32[7] = safeMinMass;
    device.queue.writeBuffer(resources.paramsBuffer, 0, paramsBytes);
    resources.lastParamsKey = paramsKey;
  }

  const collectPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-compact-rx-place-collect.v4',
    label: 'ulg-compact-rx-place-collect',
    code: sphCompactReactionPlacementCollectWgsl,
    entryPoint: 'collect_slots',
    bindings: COMPACT_PLACEMENT_COLLECT_BINDINGS
  });
  const claimPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-compact-rx-place-claim.v4',
    label: 'ulg-compact-rx-place-claim',
    code: sphCompactReactionPlacementClaimWgsl,
    entryPoint: 'claim_product_slots',
    bindings: COMPACT_PLACEMENT_CLAIM_BINDINGS
  });
  const commitSparesPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-compact-rx-place-commit-spares.v4',
    label: 'ulg-compact-rx-place-commit-spares',
    code: sphCompactReactionPlacementCommitWgsl,
    entryPoint: 'commit_spare_placements',
    bindings: COMPACT_PLACEMENT_COMMIT_BINDINGS
  });
  const commitMergesPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-compact-rx-place-commit-merges.v4',
    label: 'ulg-compact-rx-place-commit-merges',
    code: sphCompactReactionPlacementCommitWgsl,
    entryPoint: 'commit_carrier_merges',
    bindings: COMPACT_PLACEMENT_COMMIT_BINDINGS
  });

  const collectBindGroup = createCachedExplicitBindGroup(device, {
    label: 'ulg-compact-rx-place-collect-bg',
    layout: collectPipeline.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: nextStateBuffer } },
      { binding: 1, resource: { buffer: nextThermoBuffer } },
      { binding: 2, resource: { buffer: nextMechanicsBuffer } },
      { binding: 3, resource: { buffer: resources.scratchBuffer } },
      { binding: 4, resource: { buffer: resources.paramsBuffer } }
    ]
  });
  const claimBindGroup = createCachedExplicitBindGroup(device, {
    label: 'ulg-compact-rx-place-claim-bg',
    layout: claimPipeline.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: productEventBuffer } },
      { binding: 1, resource: { buffer: nextStateBuffer } },
      { binding: 2, resource: { buffer: nextThermoBuffer } },
      { binding: 3, resource: { buffer: resources.scratchBuffer } },
      { binding: 4, resource: { buffer: resources.paramsBuffer } }
    ]
  });
  const commitBindGroup = createCachedExplicitBindGroup(device, {
    label: 'ulg-compact-rx-place-commit-bg',
    layout: commitSparesPipeline.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: productEventBuffer } },
      { binding: 1, resource: { buffer: nextStateBuffer } },
      { binding: 2, resource: { buffer: nextThermoBuffer } },
      { binding: 3, resource: { buffer: nextMechanicsBuffer } },
      { binding: 4, resource: { buffer: resources.scratchBuffer } },
      { binding: 5, resource: { buffer: resources.paramsBuffer } }
    ]
  });

  const encoder = device.createCommandEncoder({ label: 'ulg-compact-rx-place' });
  if (typeof encoder.clearBuffer === 'function') {
    encoder.clearBuffer(resources.scratchBuffer, 0, ZERO_COUNTERS.byteLength);
  } else {
    device.queue.writeBuffer(resources.scratchBuffer, 0, ZERO_COUNTERS);
  }

  const collectPass = encoder.beginComputePass({ label: 'ulg-compact-rx-place-collect' });
  collectPass.setPipeline(collectPipeline.pipeline);
  collectPass.setBindGroup(0, collectBindGroup);
  collectPass.dispatchWorkgroups(particleWorkgroups);
  collectPass.end();

  const claimPass = encoder.beginComputePass({ label: 'ulg-compact-rx-place-claim' });
  claimPass.setPipeline(claimPipeline.pipeline);
  claimPass.setBindGroup(0, claimBindGroup);
  claimPass.dispatchWorkgroups(eventWorkgroups);
  claimPass.end();

  const commitSparesPass = encoder.beginComputePass({ label: 'ulg-compact-rx-place-commit-spares' });
  commitSparesPass.setPipeline(commitSparesPipeline.pipeline);
  commitSparesPass.setBindGroup(0, commitBindGroup);
  commitSparesPass.dispatchWorkgroups(eventWorkgroups);
  commitSparesPass.end();

  const commitMergesPass = encoder.beginComputePass({ label: 'ulg-compact-rx-place-commit-merges' });
  commitMergesPass.setPipeline(commitMergesPipeline.pipeline);
  commitMergesPass.setBindGroup(0, commitBindGroup);
  commitMergesPass.dispatchWorkgroups(particleWorkgroups);
  commitMergesPass.end();

  device.queue.submit([encoder.finish()]);

  return {
    schema: 'peercompute.ulg.sph-compact-reaction-product-placement.v1',
    status: 'compact-product-placement-submitted',
    particleCount,
    eventCount,
    maxStorageBindingsPerPass: 5
  };
}

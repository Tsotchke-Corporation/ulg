import{J as e}from"./sphPhaseCarrierTransferGpu-BRR5NpaE.js";import{$r as t,Qr as n,Xr as r,Yr as i,Zr as a,et as o,ii as s,lt as c,mt as l,ot as u,ri as d,rt as f,st as p,tt as m}from"./src-CSrNc6sr.js";import{Gt as h,Ln as g,Rn as _,Rt as v,Yt as y,Zt as b,_t as x,at as S,ct as C,dt as w,ft as ee,gt as te,it as T,lt as ne,mt as E,nt as re,pt as D,st as ie,tr as ae,tt as oe,ut as se,zt as O}from"./wgsl-C8kIjJ12.js";import"./schroederSpatialMechanicsFieldView-BjyFDLz8.js";import{Mt as ce,P as le,dn as ue,p as de,un as fe}from"./sphGpuBuffers--5hIsGwr.js";import{i as pe,r as me,s as he}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{C as ge,E as _e,O as ve,S as ye,c as k,d as A,f as be,m as xe,n as Se,o as Ce,u as j,w as we}from"./webgpuComputeLayout-DJ1yNp0p.js";import{S as Te,rt as Ee}from"./sphRetiredExactStubs-Bmw2yqhI.js";import{r as De}from"./sphGpuReadbackTelemetry-C5LssH1n.js";import{G as Oe,g as ke}from"./schroederSpatialReactionPlacementEpochGpu-BKZU7qVu.js";import{a as Ae,d as je,f as Me,g as Ne,h as Pe,i as Fe,l as Ie,p as Le,r as Re,s as ze,t as Be,u as Ve}from"./schroederSpatialReactionProductPlacementGpu-D12FUBu8.js";import{a as He,d as Ue,l as We,s as M}from"./sphResidentProductHistoryGpu-zEPGkRta.js";function Ge(e){let t=e===2;if(!t&&e!==1)throw RangeError(`unsupported reaction-product placement directory ABI version: ${e}`);let n=t?`SchroederSpatialExactNearExpectationV2`:`SchroederSpatialExactNearExpectationV1`,r=t?`physical_source_count`:`source_count`;return`
struct ProductEventPlacementParams {
  particle_count: u32,
  event_row_count: u32,
  event_stride_vec4: u32,
  state_stride_vec4: u32,
  thermo_stride_vec4: u32,
  mechanics_stride_vec4: u32,
  min_placed_mass_kg: f32,
  product_term_count: u32,
  box_x_m: f32,
  box_y_m: f32,
  box_z_m: f32,
  box_clamp_enabled: u32,
  canonical_spatial_enabled: u32,
  _pad0: u32,
  _pad1: u32,
  _pad2: u32,
};

@group(0) @binding(0) var<storage, read> product_events: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> next_thermo: array<vec4<f32>>;
@group(0) @binding(3) var<uniform> params: ProductEventPlacementParams;
@group(0) @binding(6) var<storage, read> compact_counts: array<u32>;
@group(0) @binding(7) var<storage, read> spatial_directory: array<u32>;
@group(0) @binding(8) var<uniform> spatial_expectation: ${n};
@group(0) @binding(9) var<storage, read> frozen_placement_source_state: array<vec4<f32>>;
@group(0) @binding(10) var<storage, read_write> placement_decisions: array<vec4<f32>>;
@group(0) @binding(11) var<storage, read> placement_control: array<vec4<f32>>;
@group(0) @binding(12) var<storage, read_write> placement_completion_receipt: array<atomic<u32>>;

${(t?_:g)({directoryBindingName:`spatial_directory`})}

const PRODUCT_PLACEMENT_SUPPORT_PROFILE_V1: u32 =
  ${ae}u;

fn placement_receipt_increment(index: u32) {
  let previous = atomicAdd(&placement_completion_receipt[index], 1u);
  if (previous == 0xffffffffu) {
    atomicOr(
      &placement_completion_receipt[${O.overflowFlags}],
      2u
    );
  }
}

fn placement_classifier_phase_is_liquid(phase_id: f32) -> bool {
  return phase_id >= 1.5 && phase_id < 2.5;
}

fn placement_classifier_phase_is_condensed(phase_id: f32) -> bool {
  return phase_id > 0.5 && phase_id < 2.5;
}

fn placement_classifier_phase_is_gas(phase_id: f32) -> bool {
  return phase_id >= 2.5 && phase_id < 3.5;
}

fn placement_classifier_finite_vec4(value: vec4<f32>) -> bool {
  return all(value == value) && all(abs(value) < vec4<f32>(3.0e38));
}

fn placement_classifier_reactant_radius_m(
  position_mass: vec4<f32>,
  thermo0: vec4<f32>
) -> f32 {
  if (!(position_mass.w > 0.0) || !(thermo0.w > 0.0)) {
    return 0.0;
  }
  return pow(
    max(3.0 * position_mass.w / (12.5663706 * thermo0.w), 1.0e-30),
    1.0 / 3.0
  );
}

fn placement_classifier_support_fits_box(support_radius_m: f32) -> bool {
  if (params.box_clamp_enabled == 0u) {
    return true;
  }
  let box_dims = vec3<f32>(params.box_x_m, params.box_y_m, params.box_z_m);
  return support_radius_m <= 0.5 * min(box_dims.x, min(box_dims.y, box_dims.z));
}

fn placement_classifier_clamp_to_box(
  position: vec3<f32>,
  support_margin_m: f32
) -> vec3<f32> {
  if (params.box_clamp_enabled == 0u) {
    return position;
  }
  let box_dims = vec3<f32>(params.box_x_m, params.box_y_m, params.box_z_m);
  let maximum_margin_m = 0.5 * min(box_dims.x, min(box_dims.y, box_dims.z));
  let margin_m = clamp(support_margin_m, 0.0, maximum_margin_m);
  return clamp(position, vec3<f32>(margin_m), box_dims - vec3<f32>(margin_m));
}

fn placement_classifier_gas_target(
  source_index: u32,
  partner_index: u32,
  fallback_position: vec3<f32>,
  product_support_radius_m: f32
) -> vec4<f32> {
  if (
    source_index >= params.particle_count
    || partner_index >= params.particle_count
    || source_index == partner_index
  ) {
    return vec4<f32>(fallback_position, 0.0);
  }
  let source_position_mass = frozen_placement_source_state[
    source_index * params.state_stride_vec4
  ];
  let partner_position_mass = frozen_placement_source_state[
    partner_index * params.state_stride_vec4
  ];
  let source_thermo0 = next_thermo[source_index * params.thermo_stride_vec4];
  let partner_thermo0 = next_thermo[partner_index * params.thermo_stride_vec4];
  let source_radius_m = placement_classifier_reactant_radius_m(
    source_position_mass,
    source_thermo0
  );
  let partner_radius_m = placement_classifier_reactant_radius_m(
    partner_position_mass,
    partner_thermo0
  );
  if (!(source_radius_m > 0.0) || !(partner_radius_m > 0.0)) {
    return vec4<f32>(fallback_position, 0.0);
  }

  let source_liquid = placement_classifier_phase_is_liquid(source_thermo0.y);
  let partner_liquid = placement_classifier_phase_is_liquid(partner_thermo0.y);
  let source_condensed = placement_classifier_phase_is_condensed(source_thermo0.y);
  let partner_condensed = placement_classifier_phase_is_condensed(partner_thermo0.y);
  var host_is_source = source_index < partner_index;
  if (source_liquid != partner_liquid) {
    host_is_source = source_liquid;
  } else if (source_condensed != partner_condensed) {
    host_is_source = source_condensed;
  } else if (abs(source_thermo0.w - partner_thermo0.w) > 1.0e-6) {
    host_is_source = source_thermo0.w > partner_thermo0.w;
  }

  let host_position = select(
    partner_position_mass.xyz,
    source_position_mass.xyz,
    host_is_source
  );
  let free_position = select(
    source_position_mass.xyz,
    partner_position_mass.xyz,
    host_is_source
  );
  let free_radius_m = select(source_radius_m, partner_radius_m, host_is_source);
  let host_to_free = free_position - host_position;
  let separation_squared = dot(host_to_free, host_to_free);
  if (!(separation_squared > 1.0e-20)) {
    return vec4<f32>(fallback_position, 0.0);
  }
  let product_radius_m = max(product_support_radius_m, 0.0);
  if (!placement_classifier_support_fits_box(product_radius_m)) {
    return vec4<f32>(fallback_position, 0.0);
  }
  let outward_normal = host_to_free / sqrt(separation_squared);
  let required_clearance_m = free_radius_m + product_radius_m;
  var target_position = free_position + outward_normal * required_clearance_m;
  target_position = placement_classifier_clamp_to_box(
    target_position,
    product_radius_m
  );
  if (
    dot(target_position - free_position, outward_normal)
      < required_clearance_m - 1.0e-5
  ) {
    return vec4<f32>(fallback_position, 0.0);
  }
  return vec4<f32>(target_position, min(source_radius_m, partner_radius_m));
}

fn placement_classifier_consider_candidate(
  candidate: u32,
  event_position: vec3<f32>,
  event_material_id: f32,
  event_phase_id: f32,
  event_support_radius_m: f32,
  best_slot: ptr<function, u32>,
  best_distance_squared: ptr<function, f32>,
  condensed_slot: ptr<function, u32>,
  condensed_distance_squared: ptr<function, f32>
) {
  if (candidate >= params.particle_count) {
    return;
  }
  let authority_state0 = frozen_placement_source_state[
    candidate * params.state_stride_vec4
  ];
  // Classification runs before any placement mutation. The placement family
  // guarantees that the distinct destination was initialized from this exact
  // immutable current source, so binding the mutable copy here would consume a
  // ninth storage slot without adding independent evidence.
  let candidate_state0 = authority_state0;
  if (candidate_state0.w <= 0.0) {
    return;
  }
  let candidate_thermo0 = next_thermo[candidate * params.thermo_stride_vec4];
  let exact_phase_match = candidate_thermo0.y == event_phase_id;
  // Exothermic reactions often emit condensed products at their static
  // standard-state phase (e.g. solid NaOH or CsF) even though existing
  // product carriers at the reaction interface have already melted to liquid.
  // Prefer an exact same-phase match first, and allow condensed-to-condensed
  // capture merge when no exact-phase carrier exists within capture radius;
  // subsequent thermal + phase-carrier transfer equilibrates exact phase lanes.
  let condensed_phase_match = !exact_phase_match
    && placement_classifier_phase_is_condensed(event_phase_id)
    && placement_classifier_phase_is_condensed(candidate_thermo0.y);
  if (
    candidate_thermo0.x != event_material_id
    || (!exact_phase_match && !condensed_phase_match)
    || !(candidate_thermo0.w > 0.0)
  ) {
    placement_receipt_increment(
      ${O.ssMaterialPhaseFilterCount}u
    );
    return;
  }
  let candidate_radius_m = pow(
    max(
      3.0 * candidate_state0.w / (12.5663706 * candidate_thermo0.w),
      1.0e-30
    ),
    1.0 / 3.0
  );
  let capture_radius_m = 4.0 * (
    event_support_radius_m + candidate_radius_m
  );
  let delta = event_position - candidate_state0.xyz;
  let distance_squared = dot(delta, delta);
  if (distance_squared <= capture_radius_m * capture_radius_m) {
    if (exact_phase_match) {
      if (
        distance_squared < *best_distance_squared
        || (
          distance_squared == *best_distance_squared
          && candidate < *best_slot
        )
      ) {
        *best_slot = candidate;
        *best_distance_squared = distance_squared;
      }
    } else if (
      distance_squared < *condensed_distance_squared
      || (
        distance_squared == *condensed_distance_squared
        && candidate < *condensed_slot
      )
    ) {
      *condensed_slot = candidate;
      *condensed_distance_squared = distance_squared;
    }
  }
}

@compute @workgroup_size(64)
fn classify_product_events(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let event = global_id.x;
  if (
    event == 0u
    && arrayLength(&placement_completion_receipt)
      >= 78u
  ) {
    atomicStore(
      &placement_completion_receipt[${O.classifierPassCount}],
      1u
    );
  }
  let active_event_count = min(compact_counts[0], params.event_row_count);
  if (event >= active_event_count || event >= arrayLength(&placement_decisions)) {
    return;
  }
  placement_decisions[event] = vec4<f32>(
    f32(params.particle_count),
    3.0e38,
    2.0,
    f32(params.particle_count)
  );
  let stride = params.event_stride_vec4;
  if (
    params.canonical_spatial_enabled == 0u
    || stride < 8u
    || arrayLength(&placement_control) == 0u
    || placement_control[0].z != 1.0
    || spatial_expectation.support_profile_id
      != PRODUCT_PLACEMENT_SUPPORT_PROFILE_V1
    || spatial_expectation.${r} != params.particle_count
    || !ss_exact_near_directory_admitted(spatial_expectation)
  ) {
    placement_receipt_increment(
      ${O.classifierUnknownCount}u
    );
    return;
  }

  let base = event * stride;
  let row0 = product_events[base];
  let row1 = product_events[base + 1u];
  let row2 = product_events[base + 2u];
  let row3 = product_events[base + 3u];
  let row4 = product_events[base + 4u];
  let row5 = product_events[base + 5u];
  let row6 = product_events[base + 6u];
  let row7 = product_events[base + 7u];
  let product_term_f = round(row1.y);
  let source_index_f = round(row1.w);
  let partner_index_f = round(row2.x);
  let event_valid = placement_classifier_finite_vec4(row0)
    && placement_classifier_finite_vec4(row1)
    && placement_classifier_finite_vec4(row2)
    && placement_classifier_finite_vec4(row3)
    && placement_classifier_finite_vec4(row4)
    && placement_classifier_finite_vec4(row5)
    && placement_classifier_finite_vec4(row6)
    && placement_classifier_finite_vec4(row7)
    && product_term_f >= 0.0
    && product_term_f < f32(params.product_term_count)
    && row1.y == product_term_f
    && source_index_f >= 0.0
    && partner_index_f >= 0.0
    && source_index_f < f32(params.particle_count)
    && partner_index_f < f32(params.particle_count)
    && row1.w == source_index_f
    && row2.x == partner_index_f
    && source_index_f != partner_index_f
    && row0.w >= 0.0
    && row3.x >= 0.0
    && row3.y >= 0.0
    && row7.z == 1.0
    && row4.z == 1.0
    && row2.w > 0.0
    && row4.y > 0.0
    && row5.w >= 0.0;
  let unplaced_mass_kg = max(row3.y, 0.0);
  if (!event_valid) {
    placement_decisions[event].z = 3.0;
    placement_receipt_increment(
      ${O.classifierRejectedCount}u
    );
    return;
  }
  if (unplaced_mass_kg <= params.min_placed_mass_kg) {
    placement_decisions[event].z = 1.0;
    placement_receipt_increment(
      ${O.classifierReadyCount}u
    );
    return;
  }

  var event_support_radius_m = 0.05;
  if (row5.w > 0.0) {
    event_support_radius_m = pow(
      row5.w * 0.238732414637843,
      1.0 / 3.0
    );
  }
  var event_position = row0.xyz;
  if (placement_classifier_phase_is_gas(row2.w) && row0.w > 0.0) {
    let gas_target = placement_classifier_gas_target(
      u32(source_index_f),
      u32(partner_index_f),
      event_position,
      event_support_radius_m
    );
    if (gas_target.w > 0.0) {
      event_position = gas_target.xyz;
    }
  }

  let search_radius_m = 4.0 * (
    max(event_support_radius_m, 0.0)
      + max(placement_control[0].x, 0.0)
  ) + max(placement_control[0].y, 0.0);
  if (!ss_exact_near_finite(search_radius_m)) {
    placement_receipt_increment(
      ${O.classifierUnknownCount}u
    );
    return;
  }

  var best_slot = params.particle_count;
  var best_distance_squared = 3.0e38;
  var condensed_slot = params.particle_count;
  var condensed_distance_squared = 3.0e38;
  var malformed = false;
  for (
    var level_ordinal = 0u;
    level_ordinal < spatial_expectation.level_count;
    level_ordinal = level_ordinal + 1u
  ) {
    if (!ss_exact_near_level_occupied(spatial_expectation, level_ordinal)) {
      continue;
    }
    let level = spatial_expectation.min_level + i32(level_ordinal);
    let spacing_m = spatial_expectation.base_grid_spacing_m * exp2(f32(level));
    if (!ss_exact_near_finite(spacing_m) || spacing_m <= 0.0) {
      malformed = true;
      break;
    }
    let center_cell = vec3<i32>(floor(event_position / spacing_m));
    let radius_cells = max(0, i32(min(
      // Match reaction discovery's conservative boundary certificate. One
      // cell covers downward f32 rounding at an exact cell face while the
      // exact current-position distance filter below still rejects extras.
      ceil(search_radius_m / spacing_m) + 1.0,
      2147483520.0
    )));
    let minimum_cell = vec3<i32>(
      ss_exact_near_saturating_sub_radius(center_cell.x, radius_cells),
      ss_exact_near_saturating_sub_radius(center_cell.y, radius_cells),
      ss_exact_near_saturating_sub_radius(center_cell.z, radius_cells)
    );
    let maximum_cell = vec3<i32>(
      ss_exact_near_saturating_add_radius(center_cell.x, radius_cells),
      ss_exact_near_saturating_add_radius(center_cell.y, radius_cells),
      ss_exact_near_saturating_add_radius(center_cell.z, radius_cells)
    );
    let level_order = ss_exact_near_signed_order_key(level);
    let minimum_order = vec3<u32>(
      ss_exact_near_signed_order_key(minimum_cell.x),
      ss_exact_near_signed_order_key(minimum_cell.y),
      ss_exact_near_signed_order_key(minimum_cell.z)
    );
    let maximum_order = vec3<u32>(
      ss_exact_near_signed_order_key(maximum_cell.x),
      ss_exact_near_signed_order_key(maximum_cell.y),
      ss_exact_near_signed_order_key(maximum_cell.z)
    );
    let level_begin = ss_exact_near_lower_bound_cell_key(
      spatial_expectation,
      spatial_expectation.chart_id,
      level_order,
      vec3<u32>(0u)
    );
    let level_end = ss_exact_near_upper_bound_cell_key(
      spatial_expectation,
      spatial_expectation.chart_id,
      level_order,
      vec3<u32>(0xffffffffu)
    );
    var x_cursor = ss_exact_near_lower_bound_cell_key_range(
      spatial_expectation,
      spatial_expectation.chart_id,
      level_order,
      vec3<u32>(minimum_order.x, 0u, 0u),
      level_begin,
      level_end
    );
    for (
      var x_iteration = 0u;
      x_iteration < spatial_expectation.${r}
        && x_cursor < level_end;
      x_iteration = x_iteration + 1u
    ) {
      let x_order = ss_exact_near_cell_key_word(
        spatial_expectation,
        x_cursor,
        2u
      );
      if (x_order > maximum_order.x) {
        x_cursor = level_end;
        continue;
      }
      let x_end = ss_exact_near_upper_bound_cell_key_range(
        spatial_expectation,
        spatial_expectation.chart_id,
        level_order,
        vec3<u32>(x_order, 0xffffffffu, 0xffffffffu),
        x_cursor,
        level_end
      );
      if (x_end <= x_cursor) {
        malformed = true;
        break;
      }
      var y_cursor = ss_exact_near_lower_bound_cell_key_range(
        spatial_expectation,
        spatial_expectation.chart_id,
        level_order,
        vec3<u32>(x_order, minimum_order.y, 0u),
        x_cursor,
        x_end
      );
      for (
        var y_iteration = 0u;
        y_iteration < spatial_expectation.${r}
          && y_cursor < x_end;
        y_iteration = y_iteration + 1u
      ) {
        let y_order = ss_exact_near_cell_key_word(
          spatial_expectation,
          y_cursor,
          3u
        );
        if (y_order > maximum_order.y) {
          y_cursor = x_end;
          continue;
        }
        let y_end = ss_exact_near_upper_bound_cell_key_range(
          spatial_expectation,
          spatial_expectation.chart_id,
          level_order,
          vec3<u32>(x_order, y_order, 0xffffffffu),
          y_cursor,
          x_end
        );
        if (y_end <= y_cursor) {
          malformed = true;
          break;
        }
        let z_begin = ss_exact_near_lower_bound_cell_key_range(
          spatial_expectation,
          spatial_expectation.chart_id,
          level_order,
          vec3<u32>(x_order, y_order, minimum_order.z),
          y_cursor,
          y_end
        );
        let z_end = ss_exact_near_upper_bound_cell_key_range(
          spatial_expectation,
          spatial_expectation.chart_id,
          level_order,
          vec3<u32>(x_order, y_order, maximum_order.z),
          z_begin,
          y_end
        );
        for (var cell_index = z_begin; cell_index < z_end; cell_index = cell_index + 1u) {
          placement_receipt_increment(
            ${O.ssCellVisitCount}u
          );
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
            placement_receipt_increment(
              ${O.ssMemberVisitCount}u
            );
            let lookup = ss_exact_near_source_at_member(
              spatial_expectation,
              member_offset
            );
            if (lookup.admitted == 0u) {
              malformed = true;
              break;
            }
            placement_classifier_consider_candidate(
              lookup.source_index,
              event_position,
              row1.x,
              row2.w,
              event_support_radius_m,
              &best_slot,
              &best_distance_squared,
              &condensed_slot,
              &condensed_distance_squared
            );
          }
          if (malformed) {
            break;
          }
        }
        if (malformed) {
          break;
        }
        y_cursor = y_end;
      }
      if (malformed || y_cursor < x_end) {
        malformed = true;
        break;
      }
      x_cursor = x_end;
    }
    if (malformed || x_cursor < level_end) {
      malformed = true;
      break;
    }
  }
  if (malformed) {
    placement_receipt_increment(
      ${O.classifierUnknownCount}u
    );
    return;
  }
  if (best_slot >= params.particle_count && condensed_slot < params.particle_count) {
    best_slot = condensed_slot;
    best_distance_squared = condensed_distance_squared;
  }
  if (best_slot < params.particle_count) {
    placement_receipt_increment(
      ${O.ssCaptureHitCount}u
    );
  }
  placement_decisions[event] = vec4<f32>(
    f32(best_slot),
    sqrt(max(best_distance_squared, 0.0)),
    1.0,
    f32(params.particle_count)
  );
  placement_receipt_increment(
    ${O.classifierReadyCount}u
  );
}
`}const Ke=Ge(1),qe=Ge(2),N=`
struct ProductSpareScanParams {
  particle_count: u32,
  event_row_count: u32,
  event_stride_vec4: u32,
  state_stride_vec4: u32,
  thermo_stride_vec4: u32,
  mechanics_stride_vec4: u32,
  min_placed_mass_kg: f32,
  product_term_count: u32,
  box_x_m: f32,
  box_y_m: f32,
  box_z_m: f32,
  box_clamp_enabled: u32,
  canonical_spatial_enabled: u32,
  generation_id: u32,
  support_profile_id: u32,
  receipt_version: u32,
};

const PHASE_COMPANION_RESERVED_STATUS_FOR_SPARE_SCAN: f32 = 254.0;
// SS split-spare lineages (status 252) belong to the split pool only.
const SPLIT_SPARE_RESERVED_STATUS_FOR_SPARE_SCAN: f32 = 252.0;
`,P=`
${N}
@group(0) @binding(0) var<storage, read> next_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> next_thermo: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> local_prefix_flags: array<u32>;
@group(0) @binding(3) var<storage, read_write> group_counts: array<u32>;
@group(0) @binding(4) var<uniform> params: ProductSpareScanParams;
@group(0) @binding(5) var<storage, read_write> placement_completion_receipt: array<atomic<u32>>;
var<workgroup> spare_particle_scan: array<u32, 64>;

@compute @workgroup_size(64)
fn mark_spare_particles(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  let particle = global_id.x;
  let lane = local_id.x;
  var available = 0u;
  if (particle < params.particle_count) {
    let state0 = next_state[particle * params.state_stride_vec4];
    let reserved_status = next_thermo[
      particle * params.thermo_stride_vec4 + 2u
    ].z;
    available = select(
      0u,
      1u,
      state0.w <= 0.0
        && abs(reserved_status - PHASE_COMPANION_RESERVED_STATUS_FOR_SPARE_SCAN) >= 0.5
        && abs(reserved_status - SPLIT_SPARE_RESERVED_STATUS_FOR_SPARE_SCAN) >= 0.5
    );
  }
  spare_particle_scan[lane] = available;
  workgroupBarrier();
  var offset = 1u;
  loop {
    if (offset >= 64u) { break; }
    var preceding = 0u;
    if (lane >= offset) { preceding = spare_particle_scan[lane - offset]; }
    workgroupBarrier();
    let current = spare_particle_scan[lane];
    workgroupBarrier();
    spare_particle_scan[lane] = current + preceding;
    workgroupBarrier();
    offset = offset * 2u;
  }
  if (particle < params.particle_count && particle < arrayLength(&local_prefix_flags)) {
    local_prefix_flags[particle] = (spare_particle_scan[lane] - available)
      | select(0u, 0x80000000u, available != 0u);
  }
  if (lane == 63u && workgroup_id.x < arrayLength(&group_counts)) {
    group_counts[workgroup_id.x] = spare_particle_scan[63u];
  }
  if (particle == 0u) {
    atomicAdd(
      &placement_completion_receipt[${O.spareFlagPassCount}],
      1u
    );
    atomicStore(
      &placement_completion_receipt[${O.spareCandidateVisitCount}],
      params.particle_count
    );
  }
}
`,Je=`
${N}
@group(0) @binding(0) var<storage, read> product_events: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> compact_counts: array<u32>;
@group(0) @binding(2) var<storage, read> placement_decisions: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> local_prefix_flags: array<u32>;
@group(0) @binding(4) var<storage, read_write> group_counts: array<u32>;
@group(0) @binding(5) var<uniform> params: ProductSpareScanParams;
@group(0) @binding(6) var<storage, read_write> placement_completion_receipt: array<atomic<u32>>;
var<workgroup> spare_event_scan: array<u32, 64>;

@compute @workgroup_size(64)
fn mark_spare_events(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  let event = global_id.x;
  let lane = local_id.x;
  let active_event_count = min(compact_counts[0], params.event_row_count);
  var needs_spare = 0u;
  if (event < active_event_count) {
    let base = event * params.event_stride_vec4;
    let row3 = product_events[base + 3u];
    let row4 = product_events[base + 4u];
    let row7 = product_events[base + 7u];
    let decision = placement_decisions[event];
    needs_spare = select(
      0u,
      1u,
      decision.z == 1.0
        && decision.x >= f32(params.particle_count)
        && row4.z == 1.0
        && row7.z == 1.0
        && row3.y > params.min_placed_mass_kg
    );
  }
  spare_event_scan[lane] = needs_spare;
  workgroupBarrier();
  var offset = 1u;
  loop {
    if (offset >= 64u) { break; }
    var preceding = 0u;
    if (lane >= offset) { preceding = spare_event_scan[lane - offset]; }
    workgroupBarrier();
    let current = spare_event_scan[lane];
    workgroupBarrier();
    spare_event_scan[lane] = current + preceding;
    workgroupBarrier();
    offset = offset * 2u;
  }
  if (event < params.event_row_count && event < arrayLength(&local_prefix_flags)) {
    local_prefix_flags[event] = (spare_event_scan[lane] - needs_spare)
      | select(0u, 0x80000000u, needs_spare != 0u);
  }
  if (lane == 63u && workgroup_id.x < arrayLength(&group_counts)) {
    group_counts[workgroup_id.x] = spare_event_scan[63u];
  }
  if (event == 0u) {
    atomicAdd(
      &placement_completion_receipt[${O.spareFlagPassCount}],
      1u
    );
  }
}
`,F=`
struct SpareGroupScanParams {
  group_count: u32,
  mode: u32,
  capacity: u32,
  _pad0: u32,
};
@group(0) @binding(0) var<storage, read> group_counts: array<u32>;
@group(0) @binding(1) var<storage, read_write> group_offsets: array<u32>;
@group(0) @binding(2) var<storage, read_write> spare_control: array<u32>;
@group(0) @binding(3) var<uniform> scan_params: SpareGroupScanParams;
@group(0) @binding(4) var<storage, read_write> placement_completion_receipt: array<atomic<u32>>;

var<workgroup> spare_scan_buf: array<u32, 64>;
var<workgroup> spare_scan_carry: u32;
var<workgroup> spare_scan_overflow: atomic<u32>;

@compute @workgroup_size(64)
fn scan_spare_groups(
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  if (workgroup_id.x != 0u) { return; }
  let lane = local_id.x;
  let group_count = min(scan_params.group_count, arrayLength(&group_counts));
  let offsets_len = arrayLength(&group_offsets);
  if (lane == 0u) {
    spare_scan_carry = 0u;
    atomicStore(&spare_scan_overflow, 0u);
  }
  workgroupBarrier();
  let tiles = (group_count + 63u) / 64u;
  for (var tile = 0u; tile < tiles; tile = tile + 1u) {
    let group = tile * 64u + lane;
    var val = 0u;
    if (group < group_count) {
      if (group >= offsets_len) {
        atomicAdd(&spare_scan_overflow, 1u);
      } else {
        val = group_counts[group];
      }
    }
    spare_scan_buf[lane] = val;
    workgroupBarrier();
    var offset = 1u;
    loop {
      if (offset >= 64u) { break; }
      var add = 0u;
      if (lane >= offset) { add = spare_scan_buf[lane - offset]; }
      workgroupBarrier();
      spare_scan_buf[lane] = spare_scan_buf[lane] + add;
      workgroupBarrier();
      offset = offset * 2u;
    }
    let carry = spare_scan_carry;
    if (group < group_count && group < offsets_len) {
      let excl = carry + (spare_scan_buf[lane] - val);
      let incl = carry + spare_scan_buf[lane];
      group_offsets[group] = min(excl, scan_params.capacity);
      if (incl < excl || incl > scan_params.capacity) {
        atomicAdd(&spare_scan_overflow, 1u);
      }
    }
    workgroupBarrier();
    if (lane == 63u) {
      let next_carry = carry + spare_scan_buf[63u];
      if (next_carry < carry || next_carry > scan_params.capacity) {
        atomicAdd(&spare_scan_overflow, 1u);
      }
      spare_scan_carry = min(next_carry, scan_params.capacity);
    }
    workgroupBarrier();
  }
  if (lane != 0u) { return; }
  let total = spare_scan_carry;
  let overflow = atomicLoad(&spare_scan_overflow);
  if (arrayLength(&spare_control) >= 4u) {
    if (scan_params.mode == 0u) {
      spare_control[0] = select(total, 0u, overflow != 0u);
      atomicStore(
        &placement_completion_receipt[${O.spareAvailableCount}],
        spare_control[0]
      );
    } else {
      spare_control[1] = select(total, 0u, overflow != 0u);
      spare_control[2] = min(spare_control[0], spare_control[1]);
      atomicStore(
        &placement_completion_receipt[${O.spareAssignedCount}],
        spare_control[2]
      );
    }
    spare_control[3] = spare_control[3] | select(0u, 1u, overflow != 0u);
  }
  if (overflow != 0u) {
    atomicOr(
      &placement_completion_receipt[${O.overflowFlags}],
      1u
    );
  }
  atomicAdd(
    &placement_completion_receipt[${O.spareScanPassCount}],
    1u
  );
}
`,Ye=`
${N}
@group(0) @binding(0) var<storage, read> particle_prefix_flags: array<u32>;
@group(0) @binding(1) var<storage, read> particle_group_offsets: array<u32>;
@group(0) @binding(2) var<storage, read_write> spare_slots: array<u32>;
@group(0) @binding(3) var<uniform> params: ProductSpareScanParams;
@group(0) @binding(4) var<storage, read_write> placement_completion_receipt: array<atomic<u32>>;

@compute @workgroup_size(64)
fn scatter_spare_particles(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  let particle = global_id.x;
  if (particle == 0u) {
    atomicAdd(
      &placement_completion_receipt[${O.spareAssignPassCount}],
      1u
    );
  }
  if (
    particle >= params.particle_count
    || particle >= arrayLength(&particle_prefix_flags)
    || workgroup_id.x >= arrayLength(&particle_group_offsets)
  ) { return; }
  let packed_prefix = particle_prefix_flags[particle];
  if ((packed_prefix & 0x80000000u) == 0u) { return; }
  let rank = particle_group_offsets[workgroup_id.x]
    + (packed_prefix & 0x7fffffffu);
  if (rank < arrayLength(&spare_slots)) {
    spare_slots[rank] = particle;
  }
}
`,Xe=`
${N}
@group(0) @binding(0) var<storage, read> event_prefix_flags: array<u32>;
@group(0) @binding(1) var<storage, read> event_group_offsets: array<u32>;
@group(0) @binding(2) var<storage, read> spare_slots: array<u32>;
@group(0) @binding(3) var<storage, read> spare_control: array<u32>;
@group(0) @binding(4) var<storage, read_write> placement_decisions: array<vec4<f32>>;
@group(0) @binding(5) var<uniform> params: ProductSpareScanParams;
@group(0) @binding(6) var<storage, read_write> placement_completion_receipt: array<atomic<u32>>;

@compute @workgroup_size(64)
fn assign_spare_events(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  let event = global_id.x;
  if (event == 0u) {
    atomicAdd(
      &placement_completion_receipt[${O.spareAssignPassCount}],
      1u
    );
  }
  if (
    event >= params.event_row_count
    || event >= arrayLength(&event_prefix_flags)
    || event >= arrayLength(&placement_decisions)
    || workgroup_id.x >= arrayLength(&event_group_offsets)
  ) { return; }
  let packed_prefix = event_prefix_flags[event];
  if ((packed_prefix & 0x80000000u) == 0u) { return; }
  let rank = event_group_offsets[workgroup_id.x]
    + (packed_prefix & 0x7fffffffu);
  var assigned_slot = params.particle_count;
  if (
    arrayLength(&spare_control) >= 3u
    && rank < spare_control[2]
    && rank < arrayLength(&spare_slots)
  ) {
    assigned_slot = spare_slots[rank];
  }
  let decision = placement_decisions[event];
  placement_decisions[event] = vec4<f32>(
    decision.xyz,
    f32(assigned_slot)
  );
}
`;var Ze=e({SPH_GPU_REACTION_ATOM_RESIDUAL_FLOATS:()=>at,SPH_GPU_REACTION_GAS_SPECIES_SUMMARY_FLOATS:()=>nt,SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS:()=>I,SPH_GPU_REACTION_PRODUCT_INVENTORY_FLOATS:()=>rt,SPH_GPU_REACTION_PRODUCT_PLACEMENT_SUMMARY_FLOATS:()=>it,SPH_GPU_REACTION_SUMMARY_FLOATS:()=>tt,SPH_REACTION_STRICT_GATE_BLOCKER:()=>y,SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE:()=>b,SPH_REACTION_STRICT_GATE_MAGIC:()=>SPH_REACTION_STRICT_GATE_MAGIC,SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_MAGIC:()=>SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_MAGIC,SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_VERSION:()=>2,SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_WORDS:()=>16,SPH_REACTION_STRICT_GATE_SHADOW_PLANE_COUNT:()=>2,SPH_REACTION_STRICT_GATE_SHADOW_ROW_WORDS:()=>8,SPH_REACTION_STRICT_GATE_VERSION:()=>2,SPH_REACTION_STRICT_GATE_WORDS:()=>16,ULG_SPH_GPU_REACTION_ATOM_RESIDUAL_SCHEMA:()=>i,ULG_SPH_GPU_REACTION_GAS_SPECIES_SUMMARY_SCHEMA:()=>r,ULG_SPH_GPU_REACTION_PRODUCT_EVENT_SCHEMA:()=>a,ULG_SPH_GPU_REACTION_PRODUCT_INVENTORY_SCHEMA:()=>n,ULG_SPH_GPU_REACTION_PRODUCT_PLACEMENT_SUMMARY_SCHEMA:()=>t,ULG_SPH_GPU_REACTION_SUMMARY_EXECUTION_SCHEMA:()=>d,ULG_SPH_GPU_REACTION_SUMMARY_SCHEMA:()=>s,ULG_SPH_REACTION_STRICT_GATE_CONTROL_SCHEMA:()=>ULG_SPH_REACTION_STRICT_GATE_CONTROL_SCHEMA,ULG_SPH_REACTION_STRICT_GATE_PRODUCER_SHADOW_SCHEMA:()=>ULG_SPH_REACTION_STRICT_GATE_PRODUCER_SHADOW_SCHEMA,ULG_SPH_REACTION_STRICT_GATE_SCHEMA:()=>ut,ULG_SPH_RESIDENT_PRODUCT_MASS_SCHEMA:()=>dt,createResidentProductMassHandle:()=>At,createResidentProductMassHandleFromPlacementRead:()=>Ot,decodeSphReactionAtomResidualValues:()=>Pt,decodeSphReactionGasSpeciesSummaryValues:()=>xt,decodeSphReactionProductEventValues:()=>Mt,decodeSphReactionProductInventoryValues:()=>jt,decodeSphReactionProductPlacementSummaryValues:()=>Nt,decodeSphReactionSummaryValues:()=>bt,deriveSphReactionStrictGateStaticBlockerFlags:()=>It,enumerateSphReactionCanonicalSummaryPrewarmPipelineDescriptors:()=>zt,mergeResidentGasSpeciesLedgers:()=>Tt,reactionStrictGateFromSummary:()=>Ft,resolveResidentProductMassExactHistory:()=>B,resolveResidentProductMassExactHistoryProvenance:()=>kt,resolveSphReactionProductPlacementClassificationProgram:()=>Lt,runSphReactionSummaryWebGpu:()=>Ht,sphReactionAtomResidualWgsl:()=>C,sphReactionCanonicalSummaryPipelineDescriptors:()=>Rt,sphReactionGasSpeciesSummaryWgsl:()=>ne,sphReactionProductEventCompactWgsl:()=>se,sphReactionProductEventWgsl:()=>D,sphReactionProductInventoryWgsl:()=>E,sphReactionSummaryFinalizeWgsl:()=>te,sphReactionSummaryPartialsWgsl:()=>x,strictReactionGateAllowsForceCoupling:()=>ft,strictReactionGateIsClassified:()=>pt});const Qe=new WeakMap,$e=new WeakMap;function et(e){let t=$e.get(e.device);if(t||(t={lost:!1,owners:new Set},$e.set(e.device,t),e.device.lost.then(()=>{t.lost=!0;for(let e of[...t.owners])e.cleanup(),e.completed=!0},()=>{})),t.lost)throw Error(`Exact product history device is lost`);t.owners.add(e),e.afterCleanup=()=>t.owners.delete(e)}const tt=l.length;tt/4;const nt=f.length;nt/4;const rt=p.length;rt/4;const I=u.length;I/4;const it=c.length;it/4;const at=o.length;at/4;const ot=m.length,st=`sph-reaction-visible-product-gas-compact-summary`,ct=be({producerFamily:`sph-reaction-summary-local-buffers`}),lt=be({producerFamily:`sph-reaction-summary-product-event`}),ut=`peercompute.ulg.sph-reaction-strict-gate.v0`,dt=`peercompute.ulg.sph-resident-product-mass.v0`;function ft(e=null){return e?.schema===`peercompute.ulg.sph-reaction-strict-gate.v0`&&e?.status===`strict-reaction-gate-pass`&&e?.strictForceCouplingAllowed===!0}function pt(e=null){return ft(e)||e?.schema===`peercompute.ulg.sph-reaction-strict-gate.v0`&&e?.status===`strict-reaction-gate-blocked`&&e?.strictForceCouplingAllowed!==!0}const L={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},mt={READ:globalThis.GPUMapMode?.READ??1};function ht(e,t,n){return e?.active===!0&&typeof e.beginEncoderSpan==`function`&&typeof e.endEncoderSpan==`function`?e.beginEncoderSpan(t,n):null}function gt(e,t,n){n&&e.endEncoderSpan(t,n)}function _t({sphParticleState:e,reactionTable:t}){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`SPH reaction summary requires a packed SPH GPU particle buffer`);if(t?.schema!==`peercompute.ulg.sph-gpu-reaction-table.v1`)throw TypeError(`SPH reaction summary requires a packed reaction table`)}function vt(e,t,n){let r=Math.max(4,n.byteLength),i=e.createBuffer({label:t,size:r,usage:L.STORAGE|L.COPY_DST});return n.byteLength>0&&e.queue.writeBuffer(i,0,n),i}function yt({gasConstitutiveOffsetVec4:e=0,particleCount:t,reactionCount:n,productPhaseCount:r,reactantTermCount:i,productTermCount:a,gasProductCount:o,atomTermCount:s,partialCount:c,hasProposals:l=!1,dtSeconds:u=0,phaseLineageCapacity:d=0}){let f=new ArrayBuffer(48),p=new DataView(f);return p.setUint32(0,t,!0),p.setUint32(4,n,!0),p.setUint32(8,r,!0),p.setUint32(12,i,!0),p.setUint32(16,a,!0),p.setUint32(20,o,!0),p.setUint32(24,c,!0),p.setUint32(28,+!!l,!0),p.setUint32(32,s??0,!0),p.setFloat32(36,Number.isFinite(u)&&u>0?u:0,!0),p.setUint32(40,e,!0),p.setUint32(44,d>>>0,!0),f}function bt(e,{readbackMode:t=`compact-reaction-summary-readback`,reductionStrategy:n=`two-pass-workgroup-reduction`}={}){if(!(e instanceof Float32Array)||e.length<tt)throw TypeError(`decodeSphReactionSummaryValues requires a compact reaction summary Float32Array`);return{schema:s,executionSchema:d,backend:`webgpu`,status:e[15]>0?`reaction-compact-summary-ready`:`reaction-compact-summary-empty`,kernelScope:st,reductionStrategy:n,particleCount:e[0],reactionCount:e[1],productTermCount:e[2],gasProductCount:e[3],changedMaterialCount:e[4],changedMassCount:e[5],visibleProductMassKg:e[6],visibleGasProductMassKg:e[7],outputGasPhaseMassKg:e[8],sourceMassKg:e[9],nextMassKg:e[10],massDeltaKg:e[11],thermalReadyCount:e[12],thermalProblemCount:e[13],finiteTemperatureCount:e[14],reactionSummaryAvailable:e[15]>0,canonicalReactionEventCount:e[16],consumedReactantMassKg:e[17],expectedProductMassKg:e[18],rawProductMassKg:e[19],ledgerVisibleProductMassKg:e[20],ledgerUnplacedProductMassKg:e[21],ledgerGasProductMassKg:e[22],ledgerVisibleGasProductMassKg:e[23],ledgerUnplacedGasProductMassKg:e[24],sealedBoxGasProductMoles:e[25],reactionHeatJ:e[26],ledgerMassResidualKg:e[27],ledgerReadyEventCount:e[28],ledgerProblemEventCount:e[29],proposalMutualPairCount:e[30],compactLedgerAvailable:e[31]>0,visibleOnly:!0,unplacedProductInventoryIncluded:e[31]>0,readbackMode:t,fullParticleReadbackPerformed:!1,rowLayout:[...l],summaryStrideFloats:tt,summaryStrideBytes:tt*Float32Array.BYTES_PER_ELEMENT,scientificValidation:!1,chemistryValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}}function xt(e,t=null){if(!(e instanceof Float32Array)||e.length%nt!==0)throw TypeError(`decodeSphReactionGasSpeciesSummaryValues requires f32 rows aligned to the gas species summary layout`);let n=[],i={},a=Array.isArray(t?.gasProductMetadata)?t.gasProductMetadata:[];for(let t=0;t<e.length;t+=nt){let o=Math.round(e[t+6]??t/nt),s=a.find(e=>e.gasRecordIndex===o)||a[o]||null,c=e[t],l=s?.material||String(Math.round(c)),u=e[t+1],d=e[t+2],f=e[t+3],p=e[t+4],m=e[t+5],h=e[t+7],g={schema:r,material:l,materialId:c,massKg:u,moles:d,visibleMassKg:f,unplacedMassKg:p,eventCount:m,gasProductIndex:o,productTermIndex:s?.productTermIndex??null,reactionIndex:s?.reactionIndex??null,molarMassKgPerMol:s?.molarMassKgPerMol??(d>0?u/d:null),status:h===1?`ready`:`not-ready`,statusCode:h,pressureRouting:s?.pressureRouting??null,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1};if(n.push(g),g.status===`ready`&&((g.massKg??0)>0||(g.moles??0)>0)){let e=String(g.material||Math.round(g.materialId)).toLowerCase(),t=i[e]||(i[e]={material:e,materialId:g.materialId,massKg:0,moles:0,visibleMassKg:0,unplacedMassKg:0,eventCount:0,gasProductIndices:[],fullParticleReadbackPerformed:!1});t.massKg+=g.massKg,t.moles+=g.moles,t.visibleMassKg+=g.visibleMassKg,t.unplacedMassKg+=g.unplacedMassKg,t.eventCount+=g.eventCount,t.gasProductIndices.push(g.gasProductIndex)}}return{schema:r,status:n.length?`gas-species-compact-ledger-ready`:`gas-species-compact-ledger-empty`,records:n,bySpecies:i,recordCount:n.length,speciesCount:Object.keys(i).length,rowLayout:[...f],rowStrideFloats:nt,rowStrideBytes:nt*Float32Array.BYTES_PER_ELEMENT,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function St(e,t=null){let n=Math.round(Number(e)||0);return t||(n===1?`gas`:`condensed`)}const Ct=Object.freeze({0:`invalid-or-empty`,1:`pending`,2:`direct-only`,3:`spare-slot`,4:`radius-capture-merge`,5:`fallback-merge`,6:`subthreshold-unplaced`,7:`no-carrier-unplaced`,8:`rejected`});function wt(e){return Ct[Math.round(Number(e)||0)]||`unknown`}function R(e,t){return Array.isArray(e?.records)?e.records.reduce((e,n)=>e+(Number(n?.[t])||0),0):0}function z(e){if(!e?.schema&&!e?.bySpecies&&!Array.isArray(e?.records))return[];let t=Object.values(e.bySpecies||{});return(t.length>0?t:Array.isArray(e.records)?e.records:[]).filter(e=>e&&((Number(e.moles)||0)>0||(Number(e.massKg)||0)>0))}function Tt(...e){let t={};for(let n of e)for(let e of z(n)){let n=String(e.material||Math.round(Number(e.materialId)||0)).toLowerCase();if(!n)continue;let r=t[n]||(t[n]={material:n,materialId:Number(e.materialId)||null,massKg:0,moles:0,visibleMassKg:0,unplacedMassKg:0,eventCount:0,gasProductIndices:[],fullParticleReadbackPerformed:!1});if(r.massKg+=Number(e.massKg)||0,r.moles+=Number(e.moles)||0,r.visibleMassKg+=Number(e.visibleMassKg)||0,r.unplacedMassKg+=Number(e.unplacedMassKg)||0,r.eventCount+=Number(e.eventCount)||0,Array.isArray(e.gasProductIndices))for(let t of e.gasProductIndices)r.gasProductIndices.includes(t)||r.gasProductIndices.push(t);else Number.isFinite(e.gasProductIndex)&&!r.gasProductIndices.includes(e.gasProductIndex)&&r.gasProductIndices.push(e.gasProductIndex)}let n=Object.values(t).map((e,t)=>({schema:r,material:e.material,materialId:e.materialId,massKg:e.massKg,moles:e.moles,visibleMassKg:e.visibleMassKg,unplacedMassKg:e.unplacedMassKg,eventCount:e.eventCount,gasProductIndex:e.gasProductIndices[0]??t,gasProductIndices:[...e.gasProductIndices],status:`ready`,statusCode:1,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}));return n.length?{schema:r,status:`gas-species-resident-ledger-ready`,records:n,bySpecies:t,recordCount:n.length,speciesCount:n.length,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,gasValidation:!1,fullPhysicsValidation:!1}:null}const Et=new WeakMap;function Dt(e,t,n,{additionalBuffers:r=[],exactHistoryLayout:i=null,exactCountControl:a=null,exactHistoryProvenance:o=null}={}){let s={device:e,buffer:t,delegatedToArena:n,requested:!1,completed:!1,exactHistoryLayout:i,exactCountControl:a,exactHistoryProvenance:o,activeBorrowCount:0,borrowDrainWaiters:new Set,completion:null,claim:null,output:null,capability:null,storageDestroyed:!1,fenceCount:0,method:null,status:null,receipt:null,update:null,recordFence:null},c=()=>{if(!s.storageDestroyed){if(i){for(let e of[t,...r])try{we(e)}catch{}for(let e of s.exactHandles??[])Ue(e)}else we(t);s.storageDestroyed=!0,s.afterCleanup?.()}};s.cleanup=c;let l=({queueOrderedFinalConsumer:t=null}={})=>{if(s.completion){if(!n&&t!=null&&s.capability!==t){let e=Error(`Product event retirement changed its final-consumer capability`);return e.code=`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`,Promise.reject(e)}return s.completion}return s.requested=!0,s.capability=t,s.completion=(s.activeBorrowCount===0?Promise.resolve():new Promise(e=>s.borrowDrainWaiters.add(e))).then(async()=>{if(n)return s.completed=!0,s.status=`product-event-consumers-drained-to-arena-owner`,s.method=`delegated-to-reaction-arena`,s.update?.(),!1;if(t!=null)s.receipt=_e(e,c,{queueOrderedFinalConsumer:t,producerClaim:s.claim,producerOutput:s.output,producerFamily:`sph-reaction-summary-product-event`}),s.completed=!0,s.status=`product-event-retired-after-authenticated-submission`,s.method=`same-gpu-queue-submission-order`;else{s.claim&&Ce(s.claim,e,{producerOutput:s.output,cleanup:c}),s.status=`product-event-retirement-pending-confirmation`,s.update?.();let t=await xe(e,c,{onQueueFenceRequested(){s.fenceCount++,s.recordFence?.(),s.method=`gpu-queue-on-submitted-work-done`,s.update?.()}});s.completed=!0,s.status=t?`product-event-retired-after-queue-completion`:`product-event-retired-after-confirmed-device-loss`,s.method=t?`gpu-queue-on-submitted-work-done`:`gpu-device-loss`}return s.update?.(),!0}).catch(e=>{throw e?.code===`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`&&!s.storageDestroyed&&(s.completion=null,s.requested=!1,s.capability=null),e}),s.completion.catch(()=>{}),s.completion};return Et.set(l,s),l}async function Ot({device:e,placementRead:t}={}){let{resolveSchroederSpatialReactionPlacementDestinationRead:n,releaseSchroederSpatialReactionPlacementDestinationRead:r}=await import(`./schroederSpatialReactionPlacementEpochGpu-BKZU7qVu.js`).then(e=>e.v),i=n(t,{device:e}),a=Ee(i.format,i.quantityLayout),o=i.residualLayout?.eventCapacity,s=i.sourceInventoryGeneration+1;if(!i.inventoryLineage||!Number.isSafeInteger(i.placementStorageGeneration)||i.placementStorageGeneration<1)throw TypeError(`Exact history requires original placement lineage`);let c=Object.freeze({lineage:i.inventoryLineage,first:s,last:s}),l=Te(a,{eventCapacity:o,particleCount:i.particleCount});if(Math.ceil(o/64)>(e.limits?.maxComputeWorkgroupsPerDimension??65535))throw RangeError(`Exact history packing exceeds the device dispatch capacity`);let u=He({status:0,liveRowCount:0,rowCapacity:o,rowStrideVec4:a.rowWords/4,generation:s,seal:1}),d=[],f=(t,n,r=140)=>{let a=Math.min(e.limits?.maxBufferSize??268435456,e.limits?.maxStorageBufferBindingSize??134217728);if(!Number.isSafeInteger(n)||n<4||n>a)throw RangeError(`Exact history allocation exceeds storage capacity`);let o=e.createBuffer({label:t,size:n,usage:r});if([i.stateBuffer,i.thermoBuffer,i.mechanicsBuffer,i.quantityBuffer,i.massBuffer,i.residualEventBuffer,i.residualCompanionBuffer,i.residualCountBuffer,i.residualPhysicalBuffer,...d].includes(o))throw TypeError(`Exact history allocation aliases borrowed storage`);if(d.push(o),pe(o,e),o.size<n||(o.usage&r)!==r)throw TypeError(`Exact history allocation lost its extent or usage`);return o},p=null;try{let m=f(`ulg-exact-resident-product-history`,o*a.rowBytes),h=f(`ulg-exact-resident-product-history-count`,256,396);await le(t,d,{device:e});let g=[i.residualEventBuffer,i.residualCompanionBuffer,i.quantityBuffer,i.residualCountBuffer,m,h,i.residualPhysicalBuffer].map((e,t)=>({binding:t,resource:{buffer:e}})),_=e.createCommandEncoder({label:`ulg-exact-resident-product-history-pack`});for(let t of[`pack_exact_product_history`,`seal_exact_product_history`]){let n=A(e,{code:l,entryPoint:t,label:`ulg-`+t,cacheKey:`ulg-exact-product-history:`+t+`:`+l,bindings:g.map(({binding:e})=>k(e,e===4||e===5?`storage`:`read-only-storage`))}),r=e.createBindGroup({layout:n.bindGroupLayout,entries:g}),i=_.beginComputePass();i.setPipeline(n.pipeline),i.setBindGroup(0,r),i.dispatchWorkgroups(t===`pack_exact_product_history`?Math.ceil(o/64):1),i.end()}let v=_.finish();n(t,{device:e}),p=Dt(e,m,!1,{additionalBuffers:[h],exactHistoryLayout:a,exactCountControl:h,exactHistoryProvenance:c});let y=Et.get(p),b=At({productEventBuffer:m,productEventBufferRetained:!0,productEventDevice:e,productEventBufferByteLength:m.size,productEventRowCount:o,productEvents:{rowStrideFloats:a.rowWords,rowStrideBytes:a.rowBytes},destroyProductEventBuffer:p});return M(b,{device:e,controlBuffer:h,controlOffsetBytes:0,rowCapacity:o,rowStrideFloats:a.rowWords,generation:s,seal:1}),et(y),e.queue.writeBuffer(h,0,u),r(t,{queueOrderedFinalConsumer:ve(e,[v],{finalConsumerOwner:b,producerClaims:[t.queueOrderedCleanupClaim]})}),b}catch(t){throw p?p():d.length&&xe(e,()=>{for(let e of d)try{e.destroy()}catch{}}),t}}function B(e,{device:t}={}){let n=Qe.get(e);if(!n)return null;let{owner:r,layout:i}=n;if(r.device!==t||r.requested&&!r.activeBorrowCount||r.completed||r.storageDestroyed||e.productEventBuffer!==r.buffer||e.exactProductHistoryLayout!==i||e.exactProductHistoryProvenance!==r.exactHistoryProvenance||e.productEventStrideFloats!==i.rowWords||e.productEventStrideBytes!==i.rowBytes||e.productEventBufferByteLength!==r.buffer.size||!We(e,t))throw TypeError(`Exact product history requires its original live owner and count authority`);return i}function kt(e,{device:t}={}){return B(e,{device:t})?Qe.get(e).owner.exactHistoryProvenance:null}function At(e=null){if(!e)return null;let t=e.productEventBuffer,n=Et.get(e.destroyProductEventBuffer);(!n?.exactHistoryLayout||n.buffer!==t||n.device!==e.productEventDevice)&&de({productEventBuffer:t},`Resident product history`);let r=!!(e.productEventBufferRetained&&t),i=!!e.productInventory?.schema,a=!!(e.productEvents?.schema||e.productEventRowCount);if(!r&&!i&&!a)return null;let o=e.productEvents||null,s=e.productInventory||null,c=typeof e.destroyProductEventBuffer==`function`?e.destroyProductEventBuffer:null,l=c?Et.get(c):null,u=l?.buffer===t&&l?.device===e.productEventDevice?l:null,d=u?u.completed:!!e.productEventBufferDestroyed,f=!1,p=null,m=null,h=0,g=new Set,_=()=>h===0?Promise.resolve(!0):new Promise(e=>g.add(e)),v=r&&c?(t={})=>{let n=t?.queueOrderedFinalConsumer??null;if(p){if(u&&!u.delegatedToArena&&n!=null&&n!==m){let e=Error(`Resident history retirement changed its final-consumer capability`);return e.code=`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`,Promise.reject(e)}return p}return!u&&(d||e.productEventBufferDestroyed)?(p=Promise.resolve(!0),p):(m=n,f=!0,u&&(u.requested=!0),p=_().then(()=>c.call(e,{queueOrderedFinalConsumer:n})).then(t=>{let n=u?.delegatedToArena===!0;return(n||u?.completed||t!==!1)&&(d=!0,e.productEventBufferDestroyed=!0),n||t!==!1}).catch(e=>{throw u&&e?.code===`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`&&!u.completed&&(p=null,f=!1,m=null),e}),p.catch(()=>{}),p)}:null,y=e.productPlacementProvenance?.schema===`peercompute.ulg.sph-gpu-reaction-product-placement-summary.v0`?{...e.productPlacementProvenance}:null,b=e.compactNonSsProductPlacement?.status===`compact-product-placement-submitted`,x=Number(e.ledgerUnplacedProductMassKg)||Number(o?.unplacedMassKg)||R(s,`unplacedMassKg`),S=y?.available?Number(y.unplacedMassKg)||0:x,C=Number(y?.placedMassKg)||0,w=Number(y?.mergedMassKg)||0,ee=Number(e.ledgerVisibleProductMassKg)||R(s,`visibleMassKg`),te=y?.available?Number(y.gasUnplacedMassKg)||0:Number(e.ledgerUnplacedGasProductMassKg)||0,T=!!y?.available,ne=T?`observed-post-placement-readback`:b?`unobserved-compact-gpu-placement-upper-bound`:`pre-placement-host-summary`,E=Tt(e.gasSpeciesLedger),re=pt(e.strictReactionGate)?{...e.strictReactionGate,blockers:[...e.strictReactionGate.blockers||[]],warnings:[...e.strictReactionGate.warnings||[]],provisionalEnergetics:(e.strictReactionGate.provisionalEnergetics||[]).map(e=>({...e}))}:null,D={schema:dt,status:r?`resident-product-mass-buffer-retained`:`resident-product-mass-summary-only`,source:`reaction-summary-product-events-and-inventory`,productEventBuffer:r?t:null,productEventBufferRetained:r,reactionPlacementRolledBack:e.reactionPlacementRolledBack===!0,reactionPlacementTransactionOutcome:e.reactionPlacementTransactionOutcome??null,productEventBufferByteLength:e.productEventBufferByteLength??0,productEventRowCount:e.productEventRowCount??o?.rowCount??0,productEventActiveEventCount:e.productEventActiveEventCount??o?.activeEventCount??0,productEventStrideFloats:o?.rowStrideFloats??I,productEventStrideBytes:o?.rowStrideBytes??I*Float32Array.BYTES_PER_ELEMENT,productEvents:o?{...o,records:Array.isArray(o.records)?o.records.map(e=>({...e})):[]}:null,productInventory:s?{...s,records:Array.isArray(s.records)?s.records.map(e=>({...e})):[]}:null,productInventorySchema:s?.schema??null,productInventoryCount:e.productInventoryCount??s?.recordCount??0,gasSpeciesLedgerSchema:E?.schema??e.gasSpeciesLedgerSchema??null,gasSpeciesLedger:E,gasSpeciesLedgerCount:E?.recordCount??e.gasSpeciesLedgerCount??0,gasSpeciesReadbackByteLength:e.gasSpeciesReadbackByteLength??0,strictReactionGate:re,strictReactionGateSchema:re?.schema??null,strictReactionGateStatus:re?.status??null,strictForceCouplingAllowed:re?.strictForceCouplingAllowed===!0,productPlacementProvenance:y,productPlacementProvenanceSchema:y?.schema??null,productPlacementProvenanceReadbackByteLength:e.productPlacementProvenanceReadbackByteLength??0,sealedBoxGasProductMoles:Number(e.sealedBoxGasProductMoles)||E?.records?.reduce((e,t)=>e+(Number(t.moles)||0),0)||0,visibleProductMassKg:ee,prePlacementVisibleProductMassKg:ee,prePlacementUnplacedProductMassKg:x,postPlacementMassAccountingStatus:ne,postPlacementReadbackObserved:T,compactNonSsProductPlacement:b?{...e.compactNonSsProductPlacement,postPlacementReadbackObserved:!1}:null,postPlacementPlacedProductMassKg:T?C:b?null:C,postPlacementMergedProductMassKg:T?w:b?null:w,postPlacementUnplacedProductMassKg:T?S:b?null:S,placedProductMassKg:C,mergedProductMassKg:w,unplacedProductMassKg:S,unplacedGasProductMassKg:te,consumeMassPolicy:`unplaced-product-mass-only`,visibleMassAlreadyInParticleBuffers:!0,eosCouplingStatus:r?`resident-product-mass-p2g-eos-sidecar-ready`:`resident-product-mass-summary-only-no-eos-buffer`,forceCouplingStatus:r?`resident-product-mass-force-coupling-pending-pressure-solver`:`resident-product-mass-summary-only-no-force-buffer`,destroyResidentProductMassBuffers:v,scientificValidation:!1,chemistryValidation:!1,gasValidation:!1,sphValidation:!1,fullPhysicsValidation:!1};return u?.exactHistoryLayout&&(Object.defineProperty(D,"exactProductHistoryLayout",{value:u.exactHistoryLayout,enumerable:!0}),Object.defineProperty(D,"exactProductHistoryProvenance",{value:u.exactHistoryProvenance,enumerable:!0}),Qe.set(D,{owner:u,layout:u.exactHistoryLayout}),u.exactHandles??=[],u.exactHandles.push(D)),Object.defineProperty(D,"__ulgActiveBorrowCount",{configurable:!1,enumerable:!1,get(){return h},set(e){let t=Math.max(0,Math.trunc(Number(e)||0));if(t>h&&(f||d||u?.requested||u?.completed))throw Error(`Resident product mass retirement has closed consumer admission`);if(u&&(u.activeBorrowCount+=t-h,u.activeBorrowCount===0)){for(let e of u.borrowDrainWaiters)e();u.borrowDrainWaiters.clear()}if(h=t,h===0){for(let e of g)e(!0);g.clear()}}}),r?me(D,e.productEventDevice):D}function jt(e,t=null){if(!(e instanceof Float32Array)||e.length%rt!==0)throw TypeError(`decodeSphReactionProductInventoryValues requires f32 rows aligned to the product inventory layout`);let r=[],i={},a=Array.isArray(t?.productTermMetadata)?t.productTermMetadata:[];for(let t=0;t<e.length;t+=rt){let o=Math.round(e[t+6]??t/rt),s=Math.round(e[t+7]??0),c=a.find(e=>e.productTermIndex===o)||a[o]||null,l=e[t],u=c?.material||String(Math.round(l)),d=e[t+1],f=e[t+2],p=e[t+3],m=e[t+4],h=e[t+5],g=e[t+8],_=e[t+9],v=e[t+10],y=e[t+11],b=e[t+12],x=e[t+13],S=e[t+14],C=e[t+15],w={schema:n,material:u,materialId:l,massKg:d,visibleMassKg:f,unplacedMassKg:p,moles:m,eventCount:h,productTermIndex:o,reactionIndex:c?.reactionIndex??s,routing:St(g,c?.routing),routingId:g,chargeMol:_,massResidualKg:v,coefficient:c?.coefficient??b,molarMassKgPerMol:c?.molarMassKgPerMol??x,rawMassKg:S,massScale:C,status:y===1?`ready`:`not-ready`,statusCode:y,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1};if(r.push(w),w.status===`ready`&&((w.massKg??0)>0||(w.moles??0)>0)){let e=String(w.material||Math.round(w.materialId)).toLowerCase(),t=i[e]||(i[e]={material:e,materialId:w.materialId,massKg:0,visibleMassKg:0,unplacedMassKg:0,moles:0,eventCount:0,chargeMol:0,massResidualKg:0,rawMassKg:0,routing:w.routing,productTermIndices:[],fullParticleReadbackPerformed:!1});t.massKg+=w.massKg,t.visibleMassKg+=w.visibleMassKg,t.unplacedMassKg+=w.unplacedMassKg,t.moles+=w.moles,t.eventCount+=w.eventCount,t.chargeMol+=w.chargeMol,t.massResidualKg+=w.massResidualKg,t.rawMassKg+=w.rawMassKg,t.productTermIndices.push(w.productTermIndex),t.routing!==w.routing&&(t.routing=`mixed`)}}return{schema:n,status:r.length?`product-inventory-compact-ledger-ready`:`product-inventory-compact-ledger-empty`,records:r,byMaterial:i,recordCount:r.length,materialCount:Object.keys(i).length,rowLayout:[...p],rowStrideFloats:rt,rowStrideBytes:rt*Float32Array.BYTES_PER_ELEMENT,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function Mt(e,t=null){if(!(e instanceof Float32Array)||e.length%I!==0)throw TypeError(`decodeSphReactionProductEventValues requires f32 rows aligned to the product event layout`);let n=[],r={},i=Array.isArray(t?.productTermMetadata)?t.productTermMetadata:[],o=0,s=0,c=0,l=0,d=0,f=0,p=0;for(let t=0;t<e.length;t+=I){let u=e[t+18],m=Math.round(e[t+31]??0),h=Math.max(0,Number(e[t+3])||0);if(u!==1&&!(m>0&&h>0))continue;let g=Math.round(e[t+5]??0),_=i.find(e=>e.productTermIndex===g)||i[g]||null,v=e[t+4],y=_?.material||String(Math.round(v)),b=e[t+9],x=e[t+11],S=Math.min(h,Math.max(0,Number(e[t+12])||0)),C=Math.min(Math.max(0,h-S),Math.max(0,Number(e[t+13])||0)),w=Math.max(0,h-S-C),ee=S+w,te=e[t+10],T=u===1,ne=m===8,E={schema:a,material:y,materialId:v,phaseId:x,productTermIndex:g,reactionIndex:Math.round(e[t+6]??_?.reactionIndex??0),sourceParticleIndex:Math.round(e[t+7]??0),partnerParticleIndex:Math.round(e[t+8]??-1),positionM:[e[t],e[t+1],e[t+2]],massKg:h,moles:b,routing:St(te,_?.routing),routingId:te,visibleMassKg:ee,placedMassKg:S,mergedMassKg:w,unplacedMassKg:C,coefficient:_?.coefficient??e[t+14],molarMassKgPerMol:_?.molarMassKgPerMol??e[t+15],temperatureK:e[t+16],restDensityKgPerM3:e[t+17],specificInternalEnergyJPerKg:e[t+19],velocityMPerS:[e[t+20],e[t+21],e[t+22]],supportVolumeM3:e[t+23],effectiveBulkModulusPa:e[t+24],shearModulusPa:e[t+25],lameLambdaPa:e[t+26],soundSpeedMPerS:e[t+27],eosModelId:e[t+28],solidFlag:e[t+29],mechanicsStatus:e[t+30],dispositionId:m,disposition:wt(m),status:ne?`rejected`:T?`ready`:`consumed`,lifecycle:ne?`rejected`:T?`active`:`consumed`,statusCode:u,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1};n.push(E),T?(o+=h,s+=C):f+=1,ne&&(p+=1),l+=S,d+=w,c+=C;let re=String(E.material||Math.round(E.materialId)).toLowerCase(),D=r[re]||(r[re]={material:re,materialId:E.materialId,massKg:0,moles:0,visibleMassKg:0,placedMassKg:0,mergedMassKg:0,unplacedMassKg:0,eventCount:0,productTermIndices:[],fullParticleReadbackPerformed:!1});D.massKg+=E.massKg,D.moles+=E.moles,D.visibleMassKg+=E.visibleMassKg,D.placedMassKg+=E.placedMassKg,D.mergedMassKg+=E.mergedMassKg,D.unplacedMassKg+=E.unplacedMassKg,D.eventCount+=1,D.productTermIndices.includes(E.productTermIndex)||D.productTermIndices.push(E.productTermIndex)}return{schema:a,status:n.length?`product-event-sparse-storage-ready`:`product-event-sparse-storage-empty`,placementProvenanceDecoded:!0,records:n,byMaterial:r,activeEventCount:n.filter(e=>e.statusCode===1).length,provenanceEventCount:n.length,consumedEventCount:f,rejectedEventCount:p,activeMassKg:o,activeUnplacedMassKg:s,placedMassKg:l,mergedMassKg:d,unplacedMassKg:c,rowCount:e.length/I,materialCount:Object.keys(r).length,rowLayout:[...u],rowStrideFloats:I,rowStrideBytes:I*Float32Array.BYTES_PER_ELEMENT,sparseStorage:!0,renderableProductStorage:!0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function Nt(e,n=null,{readbackMode:r=`compact-product-placement-summary-readback`,readbackCadence:i=`single-step-final`,sourceSummaryCount:a=1}={}){if(!(e instanceof Float32Array)||e.length===0||e.length%it!==0)throw TypeError(`decodeSphReactionProductPlacementSummaryValues requires f32 rows aligned to the product-placement layout`);let o=e.length/it,s=Math.max(0,Math.round(Number(n?.productTermCount)||0));if(s>0&&o!==s)throw RangeError(`product-placement summary row count ${o} does not match product term count ${s}`);let l=Array.isArray(n?.productTermMetadata)?n.productTermMetadata:[],u=[],d={},f=e=>Math.max(1e-9,Math.abs(e)*1e-5);for(let n=0;n<e.length;n+=it){let r=n/it,i=l.find(e=>e.productTermIndex===r)||l[r]||null,a=e[n+6],o=e[n+7],s=e[n+8],c=e[n+9],p=e[n+10],m=e[n+11],h=e[n+12],g=e[n+13],_=e[n+14],v=e[n+15],y=e[n+16],b=e[n+17],x=e[n+18],S=e[n+19],C=e[n+20],w=e[n+21],ee=e[n+22],te=e[n+23],T=c+p+m+h,ne=Math.max(0,a-o),E=a-ne-o,re=o-T,D=b+x,ie=S+C,ae=y-D-ie-w,oe=f(y),se=Math.abs(E)<=.5&&Math.abs(re)<=.5&&Math.abs(ae)<=oe&&g<=h+.5&&ee<=w+oe,O=e[n+5],ce=O===1,le=i?.routing===`gas`?1:Math.round(Number(e[n+3])||0),ue=le===1&&a>0,de=!ue||Math.abs(v-a)<=.5,fe=Number(i?.materialId)||Number(e[n])||0,pe=i?.material||String(Math.round(fe)),me={schema:t,material:pe,materialId:fe,productTermIndex:r,reactionIndex:i?.reactionIndex??Math.round(Number(e[n+2])||0),routing:St(le,i?.routing),routingId:le,phaseId:Number(e[n+4])>0?e[n+4]:i?.targetPhasePolicyId??0,status:ce?_>0||te>0?`product-placement-term-rejected`:se?de?`product-placement-term-ready`:`product-placement-term-phase-routing-incomplete`:`product-placement-term-partition-incomplete`:`product-placement-term-not-run`,statusCode:O,shaderReady:ce,partitionComplete:se,phaseRoutingRequired:ue,phaseRoutingComplete:de,readyProductEventCount:a,directOnlyEventCount:ne,placementCandidateEventCount:o,directPlacedEventCount:s,sparePlacedEventCount:c,placedEventCount:ne+c,captureMergedEventCount:p,fallbackMergedEventCount:m,mergedEventCount:p+m,unplacedEventCount:h,subthresholdEventCount:g,rejectedEventCount:_,phaseRoutedEventCount:v,readyProductMassKg:y,directPlacedMassKg:b,sparePlacedMassKg:x,placedMassKg:D,captureMergedMassKg:S,fallbackMergedMassKg:C,mergedMassKg:ie,unplacedMassKg:w,subthresholdMassKg:ee,rejectedMassKg:te,maxSparePlacedEventMassKg:e[n+24],maxMergedEventMassKg:e[n+25],maxPostMergeParticleMassKg:e[n+26],maxUnplacedEventMassKg:e[n+27],maxCaptureDistanceM:e[n+28],maxFallbackDistanceM:e[n+29],maxSparePlacedSupportRadiusM:e[n+30],maxReadyProductEventMassKg:e[n+31],readyEventPartitionResidual:E,candidateEventPartitionResidual:re,massPartitionResidualKg:ae,massToleranceKg:oe,fullParticleReadbackPerformed:!1};u.push(me);let he=String(pe||Math.round(fe)).toLowerCase(),ge=d[he]||(d[he]={material:he,materialId:fe,routing:me.routing,productTermIndices:[],readyProductEventCount:0,placementCandidateEventCount:0,directPlacedEventCount:0,sparePlacedEventCount:0,captureMergedEventCount:0,fallbackMergedEventCount:0,unplacedEventCount:0,subthresholdEventCount:0,rejectedEventCount:0,phaseRoutedEventCount:0,readyProductMassKg:0,directPlacedMassKg:0,sparePlacedMassKg:0,placedMassKg:0,captureMergedMassKg:0,fallbackMergedMassKg:0,mergedMassKg:0,unplacedMassKg:0,subthresholdMassKg:0,rejectedMassKg:0,fullParticleReadbackPerformed:!1});for(let e of[`readyProductEventCount`,`placementCandidateEventCount`,`directPlacedEventCount`,`sparePlacedEventCount`,`captureMergedEventCount`,`fallbackMergedEventCount`,`unplacedEventCount`,`subthresholdEventCount`,`rejectedEventCount`,`phaseRoutedEventCount`,`readyProductMassKg`,`directPlacedMassKg`,`sparePlacedMassKg`,`placedMassKg`,`captureMergedMassKg`,`fallbackMergedMassKg`,`mergedMassKg`,`unplacedMassKg`,`subthresholdMassKg`,`rejectedMassKg`])ge[e]+=Number(me[e])||0;ge.productTermIndices.push(r),ge.routing!==me.routing&&(ge.routing=`mixed`)}let p=(e,t)=>e.reduce((e,n)=>e+(Number(n[t])||0),0),m=(e,t)=>e.reduce((e,n)=>Math.max(e,Number(n[t])||0),0),h=e=>{let t=new Map;for(let n of e){let e=Number(n?.reactionIndex),r=Number.isFinite(e)?`reaction:${Math.round(e)}`:`reaction:unknown`;t.set(r,Math.max(t.get(r)??0,Number(n?.placedEventCount)||0))}return[...t.values()].reduce((e,t)=>e+t,0)},g=u.filter(e=>Math.round(e.routingId)===1),_=(e,t=``)=>{let n=e=>t?`${t}${e[0].toUpperCase()}${e.slice(1)}`:e;return{[n(`readyProductEventCount`)]:p(e,`readyProductEventCount`),[n(`placementCandidateEventCount`)]:p(e,`placementCandidateEventCount`),[n(`directPlacedEventCount`)]:p(e,`directPlacedEventCount`),[n(`sparePlacedEventCount`)]:p(e,`sparePlacedEventCount`),[n(`captureMergedEventCount`)]:p(e,`captureMergedEventCount`),[n(`fallbackMergedEventCount`)]:p(e,`fallbackMergedEventCount`),[n(`mergedEventCount`)]:p(e,`mergedEventCount`),[n(`unplacedEventCount`)]:p(e,`unplacedEventCount`),[n(`subthresholdEventCount`)]:p(e,`subthresholdEventCount`),[n(`rejectedEventCount`)]:p(e,`rejectedEventCount`),[n(`phaseRoutedEventCount`)]:p(e,`phaseRoutedEventCount`),[n(`readyProductMassKg`)]:p(e,`readyProductMassKg`),[n(`directPlacedMassKg`)]:p(e,`directPlacedMassKg`),[n(`sparePlacedMassKg`)]:p(e,`sparePlacedMassKg`),[n(`placedMassKg`)]:p(e,`placedMassKg`),[n(`captureMergedMassKg`)]:p(e,`captureMergedMassKg`),[n(`fallbackMergedMassKg`)]:p(e,`fallbackMergedMassKg`),[n(`mergedMassKg`)]:p(e,`mergedMassKg`),[n(`unplacedMassKg`)]:p(e,`unplacedMassKg`),[n(`subthresholdMassKg`)]:p(e,`subthresholdMassKg`),[n(`rejectedMassKg`)]:p(e,`rejectedMassKg`)}},v=_(u),y=_(g,`gas`),b=p(u,`massPartitionResidualKg`),x=f(v.readyProductMassKg),S=v.rejectedEventCount>0||v.rejectedMassKg>x,C=u.length>0&&u.every(e=>e.shaderReady),w=u.every(e=>e.partitionComplete)&&Math.abs(b)<=x,ee=u.every(e=>e.phaseRoutingComplete),te=C;return{schema:t,status:te?S?`product-placement-provenance-rejected`:w?ee?`product-placement-provenance-ready`:`product-placement-provenance-phase-routing-incomplete`:`product-placement-provenance-partition-incomplete`:`product-placement-provenance-not-run`,available:te,shaderReady:C,partitionComplete:w,phaseRoutingComplete:ee,rejected:S,records:u,byMaterial:d,recordCount:u.length,materialCount:Object.keys(d).length,productTermCount:u.length,...v,...y,placementCandidateEventCount:v.placementCandidateEventCount,placedEventCount:p(u,`placedEventCount`),placedReactionEventCount:h(u),mergedEventCount:v.mergedEventCount,unplacedEventCount:v.unplacedEventCount,rejectedEventCount:v.rejectedEventCount,readyProductMassKg:v.readyProductMassKg,placedMassKg:v.placedMassKg,mergedMassKg:v.mergedMassKg,unplacedMassKg:v.unplacedMassKg,rejectedMassKg:v.rejectedMassKg,gasPlacementCandidateEventCount:y.gasPlacementCandidateEventCount,gasPlacedEventCount:p(g,`placedEventCount`),gasPlacedReactionEventCount:h(g),gasMergedEventCount:y.gasMergedEventCount,gasUnplacedEventCount:y.gasUnplacedEventCount,gasRejectedEventCount:y.gasRejectedEventCount,gasReadyProductMassKg:y.gasReadyProductMassKg,gasPlacedMassKg:y.gasPlacedMassKg,gasMergedMassKg:y.gasMergedMassKg,gasUnplacedMassKg:y.gasUnplacedMassKg,gasRejectedMassKg:y.gasRejectedMassKg,condensedPlacedMassKg:Math.max(0,v.placedMassKg-y.gasPlacedMassKg),condensedMergedMassKg:Math.max(0,v.mergedMassKg-y.gasMergedMassKg),condensedUnplacedMassKg:Math.max(0,v.unplacedMassKg-y.gasUnplacedMassKg),maxSparePlacedEventMassKg:m(u,`maxSparePlacedEventMassKg`),maxMergedEventMassKg:m(u,`maxMergedEventMassKg`),maxPostMergeParticleMassKg:m(u,`maxPostMergeParticleMassKg`),maxUnplacedEventMassKg:m(u,`maxUnplacedEventMassKg`),maxCaptureDistanceM:m(u,`maxCaptureDistanceM`),maxFallbackDistanceM:m(u,`maxFallbackDistanceM`),maxSparePlacedSupportRadiusM:m(u,`maxSparePlacedSupportRadiusM`),maxReadyProductEventMassKg:m(u,`maxReadyProductEventMassKg`),massPartitionResidualKg:b,massToleranceKg:x,sourceSummaryCount:a,readbackMode:r,readbackCadence:i,rowLayout:[...c],rowStrideFloats:it,rowStrideBytes:it*Float32Array.BYTES_PER_ELEMENT,readbackFloatCount:e.length,readbackByteLength:e.byteLength,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,sphValidation:!1,fullPhysicsValidation:!1}}function Pt(e,t=null){if(!(e instanceof Float32Array)||e.length%at!==0)throw TypeError(`decodeSphReactionAtomResidualValues requires f32 rows aligned to the atom residual layout`);let n=[],r={},a=Array.isArray(t?.atomTermMetadata)?t.atomTermMetadata:[],s=0,c=0,l=0;for(let t=0;t<e.length;t+=at){let o=t/at,u=a[o]||null,d=Math.round(e[t]??0),f=Math.round(e[t+1]??u?.atomicNumberZ??0),p=e[t+2],m=e[t+3],h=e[t+4],g=e[t+5],_=Math.round(e[t+6]??u?.termIndex??0),v=e[t+7],y=v===1?`ready`:`not-ready`,b={schema:i,reactionIndex:u?.reactionIndex??d,atomTermIndex:o,termKind:u?.termKind??(Math.round(g)===2?`product`:`reactant`),termKindId:g,termIndex:_,atomicNumberZ:f,atomResidualMol:p,chargeResidualMol:m,eventCount:h,atomsPerFormula:u?.atomsPerFormula??null,coefficient:u?.coefficient??null,material:u?.material??null,formula:u?.formula??null,status:y,statusCode:v,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1};if(n.push(b),y===`ready`){if(f>0){let e=String(f);r[e]=(r[e]||0)+p,Math.abs(r[e])<1e-10&&(r[e]=0)}s+=m,c=Math.max(c,h)}else l+=1}let u=Object.values(r).reduce((e,t)=>Math.max(e,Math.abs(Number(t)||0)),0);return Math.abs(s)<1e-10&&(s=0),{schema:i,status:n.length?`atom-residual-compact-ledger-ready`:`atom-residual-compact-ledger-empty`,records:n,atomResidualMolByZ:r,maxAbsAtomResidualMol:u,chargeResidualMol:s,readyEventCount:c,problemRowCount:l,recordCount:n.length,rowLayout:[...o],rowStrideFloats:at,rowStrideBytes:at*Float32Array.BYTES_PER_ELEMENT,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function Ft({compactSummary:e=null,atomResidualSummary:t=null,reactionTable:n=null,atomResidualToleranceMol:r=1e-6,chargeResidualToleranceMol:i=1e-6}={}){let a=[],o=[],s=Array.isArray(n?.metadata)?n.metadata:[],c=s.map((e,t)=>({reactionIndex:t,status:e?.stoichiometry?.provisionalEnergeticsStatus||null,energyModel:e?.energyModel||null,equation:e?.stoichiometry?.equation||null})).filter(e=>e.status);c.length>0&&a.push(`provisional-energetics-not-strict`),s.filter(e=>e?.stoichiometry&&e.stoichiometry?.atomBalance?.balanced!==!0).length>0&&a.push(`reaction-table-atom-balance-not-proven`);let l=Math.abs(Number(t?.maxAbsAtomResidualMol)||0),u=Math.abs(Number(t?.chargeResidualMol)||0);(t?.recordCount??0)>0&&l>r&&a.push(`atom-residual-out-of-tolerance`),(t?.recordCount??0)>0&&u>i&&a.push(`charge-residual-out-of-tolerance`),(n?.atomTermCount??0)>0&&(t?.recordCount??0)===0&&a.push(`atom-residual-ledger-missing`);let d=Number(e?.ledgerMassResidualKg)||0;return Math.abs(d)>0&&o.push(`product-raw-mass-scaled-to-consumed-reactant-mass`),{schema:ut,status:a.length?`strict-reaction-gate-blocked`:`strict-reaction-gate-pass`,blockers:a,warnings:o,reactionCount:n?.reactionCount??e?.reactionCount??0,atomResidualRowCount:t?.recordCount??0,maxAbsAtomResidualMol:l,atomResidualToleranceMol:r,chargeResidualMol:u,chargeResidualToleranceMol:i,productMassScalingResidualKg:d,provisionalEnergetics:c,strictForceCouplingAllowed:a.length===0,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function V(e){return typeof e==`number`&&Number.isSafeInteger(e)&&e>=0&&e<=4294967295?e>>>0:null}function H(e,t){if(typeof e!=`number`)return!1;let n=Math.fround(e);return Number.isFinite(n)&&Object.is(n,t)}function It(e=null){let t=0,n=V(e?.reactionCount),r=V(e?.atomTermCount),i=V(e?.reactantTermCount),a=V(e?.productTermCount);(e?.schema!==`peercompute.ulg.sph-gpu-reaction-table.v1`||n===null||r===null||i===null||a===null||n>=16777216||r>=16777216||i>=16777216||a>=16777216||n===0!=(r===0))&&(t|=y.STATIC_INPUT_INVALID);let o=Array.isArray(e?.metadata)?e.metadata:[];n!==null&&o.length!==n&&(t|=y.STATIC_INPUT_INVALID);let s=[],c=0,l=0;for(let e=0;e<o.length;e+=1){let n=o[e],r=n?.stoichiometry;r?.provisionalEnergeticsStatus&&(t|=y.PROVISIONAL_ENERGETICS),r?.atomBalance?.balanced!==!0&&(t|=y.ATOM_BALANCE_UNPROVEN),r?.chargeBalance?.balanced!==!0&&(t|=y.CHARGE_BALANCE_UNPROVEN);let u=V(n?.reactantTermOffset),d=V(n?.reactantTermCount),f=V(n?.productTermOffset),p=V(n?.productTermCount);if(!(u!==null&&d!==null&&f!==null&&p!==null&&u===c&&f===l&&u+d<=i&&f+p<=a)){t|=y.STATIC_INPUT_INVALID,s.push(null);continue}s.push(Object.freeze({reactantOffset:u,reactantCount:d,productOffset:f,productCount:p})),c+=d,l+=p}(c!==i||l!==a)&&(t|=y.STATIC_INPUT_INVALID);let u=e?.atomTermRecords,d=Array.isArray(e?.atomTermMetadata)?e.atomTermMetadata:[];if(r===null||!(u instanceof Float32Array)||u.length!==r*ot||d.length!==r||e?.atomTermStrideFloats!==ot||!Array.isArray(e?.atomTermLayout)||e.atomTermLayout.length!==m.length||e.atomTermLayout.some((e,t)=>e!==m[t]))t|=y.STATIC_INPUT_INVALID;else{let e=-1,i=new Set,a=new Set,o=new Set;for(let c=0;c<r;c+=1){let r=c*ot,l=u.subarray(r,r+ot),f=d[c],[p,m,h,g,_,v,b,x]=l,S=Number.isInteger(p)?s[p]:null,C=m===1?S?.reactantOffset:m===2?S?.productOffset:null,w=m===1?S?.reactantCount:m===2?S?.productCount:null,ee=`${p}:${m}:${h}:${g}`;if(!(Array.from(l).every(Number.isFinite)&&Number.isInteger(p)&&!Object.is(p,-0)&&p>=0&&p<n&&p<16777216&&(m===1||m===2)&&Number.isInteger(h)&&!Object.is(h,-0)&&h>=0&&h<16777216&&C!=null&&w!=null&&h>=C&&h<C+w&&Number.isInteger(g)&&g>=1&&g<=118&&_>0&&v>0&&x===1&&p>=e&&Object.is(f?.atomTermIndex,c)&&Object.is(f?.reactionIndex,p)&&Object.is(f?.termKindId,m)&&Object.is(f?.termIndex,h)&&Object.is(f?.atomicNumberZ,g)&&f.atomsPerFormula>0&&H(f?.atomsPerFormula,_)&&f.coefficient>0&&H(f?.coefficient,v)&&H(f?.charge,b)&&f?.termKind===(m===1?`reactant`:`product`)&&Object.is(f?.status,x))||a.has(ee)){t|=y.STATIC_INPUT_INVALID;continue}a.add(ee),o.add(`${p}:${m}:${h}`),e=p,i.add(p)}i.size!==n&&(t|=y.STATIC_INPUT_INVALID);for(let e=0;e<s.length;e+=1){let n=s[e];if(n){for(let r=n.reactantOffset;r<n.reactantOffset+n.reactantCount;r+=1)o.has(`${e}:1:${r}`)||(t|=y.STATIC_INPUT_INVALID);for(let r=n.productOffset;r<n.productOffset+n.productCount;r+=1)o.has(`${e}:2:${r}`)||(t|=y.STATIC_INPUT_INVALID)}}}return t>>>0}function U(e){let t=e===2;if(e!==1&&!t){let t=TypeError(`reaction-product placement classification does not support directory ABI version ${e}`);throw t.code=`ERR_SPH_REACTION_PRODUCT_PLACEMENT_CLASSIFICATION_UNSUPPORTED_DIRECTORY_ABI`,t}return Object.freeze({directoryAbiVersion:e,cacheKeySuffix:`directory-v${e}`,shaderCode:t?qe:Ke})}function Lt(e){let t=e?.directoryAbiVersion,n=e?.authentication?.directoryAbiVersion,r=e?.generation?.execution?.abiVersion,i=U(t);if(n!==t||r!==t||e.expectationBufferByteLength!==e.authentication?.expectationUniformBytes||e.authentication?.expectationData?.byteLength!==e.expectationBufferByteLength){let e=TypeError(`reaction-product placement classification directory/expectation ABI identity mismatch`);throw e.code=`ERR_SPH_REACTION_PRODUCT_PLACEMENT_CLASSIFICATION_DIRECTORY_ABI_MISMATCH`,e}return i}function Rt({directoryAbiVersion:e=2,sharedAllocation:t=!1}={}){let n=U(e),r=({cacheKey:e,label:t,code:n,entryPoint:r,bindings:i})=>Object.freeze({cacheKey:e,label:t,code:n,entryPoint:r,bindings:i}),i=[k(0,`read-only-storage`),k(1,`storage`),k(2,`storage`),k(3,`uniform`),k(4,`storage`),k(5,`storage`),k(6,`storage`),k(7,`storage`)],a=[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`read-only-storage`),k(3,`uniform`),k(4,`storage`),k(5,`storage`),k(6,`storage`)],o=[k(0,`read-only-storage`),k(2,`read-only-storage`),k(3,`uniform`),k(6,`read-only-storage`),k(7,`read-only-storage`),k(8,`uniform`),k(9,`read-only-storage`),k(10,`storage`),k(11,`read-only-storage`),k(12,`storage`)],s=[k(0,`read-only-storage`),k(1,`storage`),k(2,`storage`),k(3,`uniform`),k(4,`storage`)];return Object.freeze({schema:`peercompute.ulg.sph-reaction-canonical-summary-pipeline-descriptors.v0`,directoryAbiVersion:e,productEvent:r({cacheKey:t?`ulg-sph-reaction-product-event-paired-v1`:`ulg-sph-reaction-product-event-v2-current-volume`,label:`ulg-sph-reaction-product-event`,code:t?T({sharedAllocation:t}):D,entryPoint:`main`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`read-only-storage`),k(3,`read-only-storage`),k(4,`read-only-storage`),k(5,`read-only-storage`),k(6,`storage`),k(7,`uniform`),k(8,`read-only-storage`),...t?[k(9,`read-only-storage`)]:[]]}),compactCount:r({cacheKey:`ulg-sph-reaction-product-event-placement-compact-count-v3`,label:`ulg-sph-reaction-product-event-placement-compact-count`,code:se,entryPoint:`count_placement_rows`,bindings:i}),compactScan:r({cacheKey:`ulg-sph-reaction-product-event-placement-compact-scan-v3`,label:`ulg-sph-reaction-product-event-placement-compact-scan`,code:se,entryPoint:`scan_placement_row_groups`,bindings:i}),compactScatter:r({cacheKey:`ulg-sph-reaction-product-event-placement-compact-scatter-v3`,label:`ulg-sph-reaction-product-event-placement-compact-scatter`,code:se,entryPoint:`scatter_placement_rows`,bindings:i}),placementEnvelopeReduce:r({cacheKey:`ulg-sph-reaction-product-placement-spatial-envelope-reduce-v4`,label:`ulg-sph-reaction-product-placement-spatial-envelope-reduce`,code:w,entryPoint:`reduce_placement_spatial_envelope`,bindings:a}),placementEnvelopeFinalize:r({cacheKey:`ulg-sph-reaction-product-placement-spatial-envelope-finalize-v4`,label:`ulg-sph-reaction-product-placement-spatial-envelope-finalize`,code:w,entryPoint:`finalize_placement_spatial_envelope`,bindings:a}),placementClassification:r({cacheKey:`ulg-sph-reaction-product-placement-spatial-classification-v4-`+n.cacheKeySuffix,label:`ulg-sph-reaction-product-placement-spatial-classification-`+n.cacheKeySuffix,code:n.shaderCode,entryPoint:`classify_product_events`,bindings:o}),spareParticleMark:r({cacheKey:`ulg-sph-reaction-product-placement-spare-particle-mark-v1`,label:`ulg-sph-reaction-product-placement-spare-particle-mark`,code:P,entryPoint:`mark_spare_particles`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`storage`),k(3,`storage`),k(4,`uniform`),k(5,`storage`)]}),spareParticleScan:r({cacheKey:`ulg-sph-reaction-product-placement-spare-particle-scan-v1`,label:`ulg-sph-reaction-product-placement-spare-particle-scan`,code:F,entryPoint:`scan_spare_groups`,bindings:s}),spareScatter:r({cacheKey:`ulg-sph-reaction-product-placement-spare-scatter-v1`,label:`ulg-sph-reaction-product-placement-spare-scatter`,code:Ye,entryPoint:`scatter_spare_particles`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`storage`),k(3,`uniform`),k(4,`storage`)]}),spareEventMark:r({cacheKey:`ulg-sph-reaction-product-placement-spare-event-mark-v1`,label:`ulg-sph-reaction-product-placement-spare-event-mark`,code:Je,entryPoint:`mark_spare_events`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`read-only-storage`),k(3,`storage`),k(4,`storage`),k(5,`uniform`),k(6,`storage`)]}),spareEventScan:r({cacheKey:`ulg-sph-reaction-product-placement-spare-event-scan-v1`,label:`ulg-sph-reaction-product-placement-spare-event-scan`,code:F,entryPoint:`scan_spare_groups`,bindings:s}),spareAssign:r({cacheKey:`ulg-sph-reaction-product-placement-spare-assign-v1`,label:`ulg-sph-reaction-product-placement-spare-assign`,code:Xe,entryPoint:`assign_spare_events`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`read-only-storage`),k(3,`read-only-storage`),k(4,`storage`),k(5,`uniform`),k(6,`storage`)]})})}function zt({directoryAbiVersions:e=[1,2]}={}){let t=new Map;for(let n of e)for(let e of[!1,!0]){let r=Rt({directoryAbiVersion:n,sharedAllocation:e});for(let[e,n]of Object.entries(r)){if(e===`schema`||e===`directoryAbiVersion`||!n?.cacheKey)continue;let r=JSON.stringify([n.cacheKey,n.label,n.entryPoint,n.bindings]);t.has(r)||t.set(r,n)}}return[...t.values()]}let Bt,Vt;async function Ht({ledgerReconcile:e=null,device:o,sphParticleState:c,reactionTable:f,sourceStateBuffer:p=null,sourceThermoBuffer:m=null,sourceMechanicsBuffer:g=null,nextStateBuffer:_=null,nextThermoBuffer:y=null,nextMechanicsBuffer:b=null,reactionRecordBuffer:w=null,proposalBuffer:T=null,pairAllocationCapture:D=null,boxDimsM:ae=null,dtSeconds:O=0,readProductEvents:ce=!1,retainProductEventBuffer:le=!1,productPlacementAccumulatorBuffer:de=null,readProductPlacementSummary:me=null,productPlacementReadbackCadence:be=`single-step-final`,productPlacementSourceSummaryCount:Ce=1,readCompactSummary:Te=null,readGasSpeciesSummary:Ee=null,readProductInventory:He=null,readAtomResidual:Ue=null,gpuTimestampRecorder:We=null,canonicalReactionProductPlacementAuthority:M=null,reactionWarmArenaLease:Ge=null,requestQueueOrderedProductEventCleanupClaim:Ke=!1,queueOrderedProducerClaims:qe=[]}={}){let N=De({scope:`sph-reaction-gpu-summary`});if((await(Bt??=import(`./sphReactionEnergyAuthority-Di_a47W8.js`).then(e=>e.o))).assertSphReactionEnergyAuthority(f),!o?.createBuffer||!o.queue?.writeBuffer)throw TypeError(`runSphReactionSummaryWebGpu requires a WebGPU-like device with queue.writeBuffer`);if(_t({sphParticleState:c,reactionTable:f}),!p||!m||!_||!y)throw TypeError(`SPH reaction summary requires retained source and output state/thermo buffers`);let P=c.particleCount,Je=M?Le(M,{device:o}):null,F=D!==null;if(Je){let e=Je.validate().source,t=M.placementSourceFamily;if(F||e.reactionTable!==f||!Object.is(e.source.dtSeconds,O)||e.source.particleCount!==P||p!==t.transactionRollbackStateBuffer||m!==t.transactionRollbackThermoBuffer||g!==t.transactionRollbackMechanicsBuffer||_!==t.placedDestinationStateBuffer||y!==t.placedDestinationThermoBuffer||b!==t.placedDestinationMechanicsBuffer)throw TypeError(`Exact reaction summary requires its original allocation, timestep and placement tuple`)}if(f.energyAuthority&&!F&&!Je)throw TypeError(`Physical reaction summaries require the genuine pair allocation`);let Ye=F?(await(Vt??=import(`./sphReactionGpuKernel-BnZidU9a.js`).then(e=>e.a))).resolveSphReactionPairAllocationCapture(D,{device:o,reactionTable:f,proposalBuffer:T,dtSeconds:O,particleCount:P,sourceStateBuffer:p,sourceThermoBuffer:m,sourceMechanicsBuffer:g,nextStateBuffer:_,nextThermoBuffer:y,nextMechanicsBuffer:b}):null,Xe=F?[k(9,`read-only-storage`)]:[],Ze=F?[{binding:9,resource:{buffer:Ye}}]:[],Qe=Array.isArray(qe)?qe:[],$e=Math.max(1,Math.ceil(P/64)),et=tt*Float32Array.BYTES_PER_ELEMENT,ot=$e*et,dt=Math.max(0,f.productTermCount??0),ft=Math.max(0,f.gasProductCount??0),pt=ft,St=pt*nt*Float32Array.BYTES_PER_ELEMENT,Ct=dt,wt=Ct*rt*Float32Array.BYTES_PER_ELEMENT,R=Je?.eventCapacity??Math.max(0,P*(f.productTermCount??0)),z=R>0&&(ce||le||M!=null);if(z&&!g)throw TypeError(`SPH reaction product events require the retained source mechanics buffer for authenticated support-volume routing`);let Tt=Math.max(1,Math.ceil(Math.max(1,R)/64)),Ot=Math.max(1,Math.ceil(Math.max(1,P)/64)),B=R*I*Float32Array.BYTES_PER_ELEMENT,kt=dt*it*Float32Array.BYTES_PER_ELEMENT,At=Math.max(0,f.atomTermCount??0),V=At*at*Float32Array.BYTES_PER_ELEMENT,H=!Ge,It=e=>e==null?H:e!==!1,U=It(Te),zt=It(Ee),Ht=It(He),Ut=It(Ue),Wt=Ct>0&&Ht,Gt=pt>0&&zt,Kt=At>0&&Ut;if(Je&&(U||Wt||Gt||Kt))throw TypeError(`exact placement diagnostic summaries require genuine exact packet consumers`);let W=z&&!!b&&kt>0,qt=W&&It(me),Jt=M!=null,G=Jt?Me(M,{device:o,generation:M.generation,particleCount:P,productEventCapacity:R,sourceStateBuffer:p,sourceThermoBuffer:m,sourceMechanicsBuffer:g,placedDestinationStateBuffer:_,placedDestinationThermoBuffer:y,placedDestinationMechanicsBuffer:b}):null,K=G?.admitted===!0;if(Jt&&(!K||!W))throw TypeError(`canonical product placement requires its branded fresh source authority and complete placed destination family`);if(Ge&&!K)throw TypeError(`reaction warm arena summary execution requires canonical product placement`);if(W&&!K){let e=TypeError(`product placement requires the canonical Schroeder spatial placement authority`);throw e.code=`ERR_SPH_REACTION_PRODUCT_PLACEMENT_AUTHORITY_REQUIRED`,e.readbackTelemetry=N.snapshot(),e}let Yt=!!(K&&(U||Gt||Wt||Kt||z&&ce===!0||qt)),Xt=K?Lt(G):null,Zt=Xt?Rt({directoryAbiVersion:Xt.directoryAbiVersion,sharedAllocation:F}):null,Qt=(Ge?ke(Ge,{device:o,particleCapacity:P,productEventCapacity:R,productTermCapacity:dt}):null)?.buffers??null;Je&&await Ve({device:o,authority:M});let $t=K?Be({device:o,authority:M,particleCapacity:P,eventCapacity:R,productTermCapacity:dt,eventStrideVec4:I/4,diagnosticReadbackRequested:Yt}):null,q=($t?.arena??null)?.buffers??null,en=null,tn=null,nn=!1;try{let D=[0,1,2].map(e=>{let t=Number(ae?.[e]??c?.boxDimsM?.[e]);return Number.isFinite(t)&&t>0?t:0}),me=D.every(e=>e>0),Te=!!de;if(Te&&!he(de,o))throw TypeError(`product placement accumulator belongs to a different WebGPU device`);if(Te&&Number.isFinite(Number(de?.size))&&Number(de.size)<kt)throw RangeError(`product placement accumulator is smaller than the per-product-term ABI requires`);let Ee=!!w,De=w||vt(o,`ulg-sph-reaction-summary-records`,f.combinedRecords||new Float32Array([...f.records||[],...f.productPhaseRecords||[],...f.reactionHeaders||[],...f.reactantTermRecords||[],...f.productTermRecords||[],...f.gasProductRecords||[],...f.atomTermRecords||[]])),ke=!!T,Me=T||vt(o,`ulg-sph-reaction-summary-proposals-empty`,new Float32Array(Math.max(1,P*4))),Le=U?o.createBuffer({label:`ulg-sph-reaction-summary-partials`,size:Math.max(4,ot),usage:L.STORAGE}):null,Re=U?o.createBuffer({label:`ulg-sph-reaction-summary-out`,size:et,usage:L.STORAGE|L.COPY_SRC}):null,Be=U?o.createBuffer({label:`ulg-sph-reaction-summary-readback`,size:et,usage:L.MAP_READ|L.COPY_DST}):null,Ve=Gt?o.createBuffer({label:`ulg-sph-reaction-gas-species-summary-out`,size:Math.max(4,St),usage:L.STORAGE|L.COPY_SRC}):null,He=Gt?o.createBuffer({label:`ulg-sph-reaction-gas-species-summary-readback`,size:Math.max(4,St),usage:L.MAP_READ|L.COPY_DST}):null,Ue=Wt?o.createBuffer({label:`ulg-sph-reaction-product-inventory-out`,size:Math.max(4,wt),usage:L.STORAGE|L.COPY_SRC}):null,Ge=Wt?o.createBuffer({label:`ulg-sph-reaction-product-inventory-readback`,size:Math.max(4,wt),usage:L.MAP_READ|L.COPY_DST}):null,qe=!U&&!ce&&typeof globalThis.GPUDevice==`function`&&o instanceof globalThis.GPUDevice,Ye=(e,t,n)=>pe(ge(Se(o,{bucketKey:e,label:e,size:t,usage:n}),o,{bucketKey:e,size:t,usage:n}),o),_t=L.STORAGE|L.COPY_SRC|L.COPY_DST,H=z?Qt?.productEvent||(qe?Ye(`ulg-sph-reaction-product-event-out`,Math.max(4,B),_t):pe(o.createBuffer({label:`ulg-sph-reaction-product-event-out`,size:Math.max(4,B),usage:_t}),o)):null,It=W?q?.denseEmission||o.createBuffer({label:`ulg-sph-reaction-product-event-dense-emission-scratch`,size:Math.max(4,B),usage:L.STORAGE}):H,Lt=W?q?.compactCount||o.createBuffer({label:`ulg-sph-reaction-product-event-placement-compact-count`,size:4,usage:L.STORAGE|L.COPY_DST}):null,zt=W?q?.compactParams||o.createBuffer({label:`ulg-sph-reaction-product-event-placement-compact-params`,size:16,usage:L.UNIFORM|L.COPY_DST}):null,Bt=K?q.compactLocalPrefix:null,Vt=K?q.compactGroupCount:null,Ht=K?q.compactGroupOffset:null,Ut=W?q?.decisions||pe(o.createBuffer({label:`ulg-sph-reaction-product-event-placement-decisions`,size:Math.max(16,R*4*Float32Array.BYTES_PER_ELEMENT),usage:L.STORAGE}),o):null,Jt=W?q?.control||pe(o.createBuffer({label:`ulg-sph-reaction-product-event-placement-control`,size:32,usage:L.STORAGE}),o):null,Xt=K?q.envelopePartials:null,rn=K?q.spareParticlePrefix:null,an=K?q.spareParticleGroupCount:null,on=K?q.spareParticleGroupOffset:null,sn=K?q.spareEventPrefix:null,cn=K?q.spareEventGroupCount:null,ln=K?q.spareEventGroupOffset:null,un=K?q.spareSlots:null,dn=K?q.spareControl:null,fn=K?q.spareParticleScanParams:null,pn=K?q.spareEventScanParams:null,J=W?K?G.completionReceiptBuffer:pe(o.createBuffer({label:`ulg-sph-reaction-product-event-placement-local-completion-receipt`,size:v,usage:L.STORAGE|L.COPY_DST}),o):null,mn=Yt?q.completionReadback:null;J&&!K&&o.queue.writeBuffer(J,0,new Uint32Array(v/4)),zt&&o.queue.writeBuffer(zt,0,new Uint32Array([R,I/4,Tt,0])),dn&&o.queue.writeBuffer(dn,0,new Uint32Array(4)),fn&&o.queue.writeBuffer(fn,0,new Uint32Array([Ot,0,P,0])),pn&&o.queue.writeBuffer(pn,0,new Uint32Array([Tt,1,R,0]));let hn=K?G.directoryBuffer:null,gn=K?G.expectationBuffer:null,_n=K?G.frozenSourceStateBuffer:p,vn=K?G.directoryPositionAuthorityStateBuffer:_n,yn=K?G.frozenSourceThermoBuffer:m,bn=!1,xn=null,Sn=z&&ce?o.createBuffer({label:`ulg-sph-reaction-product-event-readback`,size:Math.max(4,B),usage:L.MAP_READ|L.COPY_DST}):null,Cn=L.STORAGE|L.COPY_SRC|L.COPY_DST,wn=W?de||Qt?.productPlacementSummary||(qe?Ye(`ulg-sph-reaction-product-placement-accumulator`,Math.max(4,kt),Cn):pe(o.createBuffer({label:`ulg-sph-reaction-product-placement-accumulator`,size:Math.max(4,kt),usage:Cn}),o)):null;wn&&!Te&&o.queue.writeBuffer(wn,0,new Uint8Array(kt));let Tn=qt?o.createBuffer({label:`ulg-sph-reaction-product-placement-readback`,size:Math.max(4,kt),usage:L.MAP_READ|L.COPY_DST}):null,En=Kt?o.createBuffer({label:`ulg-sph-reaction-atom-residual-out`,size:Math.max(4,V),usage:L.STORAGE|L.COPY_SRC}):null,Dn=Kt?o.createBuffer({label:`ulg-sph-reaction-atom-residual-readback`,size:Math.max(4,V),usage:L.MAP_READ|L.COPY_DST}):null,On=L.UNIFORM|L.COPY_DST,kn=Qt?.summaryParams||(qe?Ye(`ulg-sph-reaction-summary-params`,48,On):o.createBuffer({label:`ulg-sph-reaction-summary-params`,size:48,usage:On})),An=!1,jn=null,Mn=null,Nn=null,Pn=null,Fn=0,In=!1,Ln={},Rn=e=>{Nn=e;let t=Et.get(e.destroyProductEventBuffer);return t&&(t.output=e,t.update=()=>Object.assign(e,N.snapshot(),{productEventBufferDestroyed:t.storageDestroyed,productEventCleanupHostQueueFenceCount:t.fenceCount,productEventCleanupStatus:t.status,productEventCleanupMethod:t.method,productEventBufferCleanupReceipt:t.receipt,productEventBufferQueueCompletionMethod:t.method}),t.recordFence=()=>N.recordDeferredCleanupHostQueueFence(1,`reaction-summary-product-event-cleanup`),Ke===!0&&!t.delegatedToArena&&(t.claim=ye(lt,o,{producerOutput:e,cleanup:t.cleanup}),Object.defineProperty(e,"productEventQueueOrderedCleanupClaim",{value:t.claim,enumerable:!1})),t.update()),Mn&&Object.defineProperty(e,"queueOrderedFinalConsumerCapability",{value:Mn,enumerable:!1}),e},zn=!1,Bn=null,Vn=new Set([...Object.values(q??{}),...Object.values(Qt??{})].filter(Boolean)),Hn=new Set,Y=e=>{!e||Hn.has(e)||(we(e,{allowPool:In}),Hn.add(e))},X=e=>{e&&!Vn.has(e)&&Y(e)},Un=()=>{zn||=(X(Bn),Ee||Y(De),ke||Y(Me),Y(Le),Y(Re),Y(Be),Y(Ve),Y(He),Y(Ue),Y(Ge),It!==H&&X(It),X(Lt),X(zt),X(Bt),X(Vt),X(Ht),X(Ut),X(Jt),X(Xt),X(rn),X(an),X(on),X(sn),X(cn),X(ln),X(un),X(dn),X(fn),X(pn),K||Y(J),X(mn),!bn&&H!==Qt?.productEvent&&Y(H),Y(Sn),!Te&&wn!==Qt?.productPlacementSummary&&Y(wn),Y(Tn),Y(En),Y(Dn),kn!==Qt?.summaryParams&&Y(kn),!0)},Wn=(e=`reaction-summary-local-buffer-cleanup`)=>(Pn||(Pn=xe(o,Un,{onQueueFenceRequested(){Fn++,N.recordDeferredCleanupHostQueueFence(1,e),Nn&&Object.assign(Nn,N.snapshot(),{localBufferCleanupHostQueueFenceCount:Fn,localBufferCleanupMethod:`gpu-queue-on-submitted-work-done`})}}).then(e=>(!e&&Nn&&Object.assign(Nn,N.snapshot(),{localBufferCleanupHostQueueFenceCount:Fn,localBufferCleanupStatus:`destroyed-after-confirmed-device-loss`,localBufferCleanupMethod:`gpu-device-loss`}),e)),Pn.catch(()=>{}),Nn&&Object.defineProperty(Nn,"localBufferCleanupCompletion",{value:Pn,enumerable:!1})),Pn);try{o.queue.writeBuffer(kn,0,yt({gasConstitutiveOffsetVec4:f.gasConstitutiveOffsetVec4??0,particleCount:P,reactionCount:f.reactionCount??0,productPhaseCount:f.productPhaseCount??0,reactantTermCount:f.reactantTermCount??0,productTermCount:f.productTermCount??0,gasProductCount:f.gasProductCount??0,atomTermCount:f.atomTermCount??0,partialCount:$e,hasProposals:ke,dtSeconds:O,phaseLineageCapacity:Oe(c)}));let w=null,T=null,ae=null,ce=null;if(U){let e=A(o,{cacheKey:F?`ulg-sph-reaction-summary-partials-paired-v1`:`ulg-sph-reaction-summary-partials`,label:`ulg-sph-reaction-summary-partials`,code:F?ie({sharedAllocation:F}):x,entryPoint:`main`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`read-only-storage`),k(3,`read-only-storage`),k(4,`read-only-storage`),k(5,`storage`),k(6,`uniform`),k(7,`read-only-storage`),...Xe]});w=e.pipeline,T=o.createBindGroup({layout:e.bindGroupLayout,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:_}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:De}},{binding:5,resource:{buffer:Le}},{binding:6,resource:{buffer:kn}},{binding:7,resource:{buffer:Me}},...Ze]});let t=A(o,{cacheKey:`ulg-sph-reaction-summary-finalize`,label:`ulg-sph-reaction-summary-finalize`,code:te,entryPoint:`main`,bindings:[k(0,`read-only-storage`),k(1,`storage`),k(2,`uniform`)]});ae=t.pipeline,ce=o.createBindGroup({layout:t.bindGroupLayout,entries:[{binding:0,resource:{buffer:Le}},{binding:1,resource:{buffer:Re}},{binding:2,resource:{buffer:kn}}]})}let de=null,he=null,ge=null,_e=null,xe=null,Se=null,we=null,Ee=null;if(Wt){let{pipeline:e,bindGroupLayout:t}=A(o,{cacheKey:F?`ulg-sph-reaction-product-inventory-paired-v1`:`ulg-sph-reaction-product-inventory`,label:`ulg-sph-reaction-product-inventory`,code:F?S({sharedAllocation:F}):E,entryPoint:`main`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`read-only-storage`),k(3,`read-only-storage`),k(4,`read-only-storage`),k(5,`read-only-storage`),k(6,`storage`),k(7,`uniform`),...Xe]});ge=e,_e=o.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:_}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:De}},{binding:5,resource:{buffer:Me}},{binding:6,resource:{buffer:Ue}},{binding:7,resource:{buffer:kn}},...Ze]})}if(z&&!Je){let{pipeline:e,bindGroupLayout:t}=A(o,Zt?.productEvent??Rt({sharedAllocation:F}).productEvent);xe=e,Se=j(o,{layout:t,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:_}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:De}},{binding:5,resource:{buffer:Me}},{binding:6,resource:{buffer:It}},{binding:7,resource:{buffer:kn}},{binding:8,resource:{buffer:g}},...Ze]})}let Ke=null,qe=null,Ye=null,lt=null,_t=null,vt=null,Et=null,qt=null,Yt=null,Cn=null,On=null,Nn=null,Pn=null,zn=null,Vn=null,Hn=null,Y=null,X=null,Wn=null,Gn=null,Kn=null,qn=null,Jn=null,Yn=null,Xn=null,Zn=null;if(W&&wn){if(!Je){let e=[k(0,`read-only-storage`),k(1,`storage`),k(2,`storage`),k(3,`uniform`),k(4,`storage`)],t=[{binding:0,resource:{buffer:It}},{binding:1,resource:{buffer:H}},{binding:2,resource:{buffer:Lt}},{binding:3,resource:{buffer:zt}},{binding:4,resource:{buffer:J}}];if(K){t.push({binding:5,resource:{buffer:Bt}},{binding:6,resource:{buffer:Vt}},{binding:7,resource:{buffer:Ht}});let e=A(o,Zt.compactCount),n=A(o,Zt.compactScan),r=A(o,Zt.compactScatter);Kn=e.pipeline,Jn=n.pipeline,Xn=r.pipeline,qn=j(o,{layout:e.bindGroupLayout,entries:t}),Yn=j(o,{layout:n.bindGroupLayout,entries:t}),Zn=j(o,{layout:r.bindGroupLayout,entries:t})}else{let n=A(o,{cacheKey:`ulg-sph-reaction-product-event-placement-compact-v2`,label:`ulg-sph-reaction-product-event-placement-compact`,code:se,entryPoint:`compact_placement_rows`,bindings:e});Kn=n.pipeline,qn=j(o,{layout:n.bindGroupLayout,entries:t})}}let e=[k(0,`storage`),k(1,`storage`),k(2,`storage`),k(3,`storage`),k(4,`uniform`),k(5,`storage`),k(6,`read-only-storage`),k(7,`read-only-storage`),k(8,`read-only-storage`),k(9,`read-only-storage`),k(10,`storage`)],t=K?A(o,Zt.placementEnvelopeReduce):null,n=K?A(o,Zt.placementEnvelopeFinalize):null,r=K?A(o,Zt.placementClassification):null,i=K?A(o,Zt.spareParticleMark):null,a=K?A(o,Zt.spareParticleScan):null,s=K?A(o,Zt.spareScatter):null,c=K?A(o,Zt.spareEventMark):null,l=K?A(o,Zt.spareEventScan):null,u=K?A(o,Zt.spareAssign):null,d=K?null:A(o,{cacheKey:`ulg-sph-reaction-product-event-placement-commit-v6`,label:`ulg-sph-reaction-product-event-placement`,code:ee,entryPoint:`place_product_events`,bindings:e}),f=K?q.placementParams:pe(o.createBuffer({label:`ulg-sph-reaction-product-event-placement-params`,size:64,usage:L.UNIFORM|L.COPY_DST}),o);Bn=f;let p=new ArrayBuffer(64),m=new Uint32Array(p),h=new Float32Array(p);m[0]=P,m[1]=R,m[2]=I/4,m[3]=2,m[4]=3,m[5]=8,h[6]=1e-9,m[7]=dt,h[8]=D[0],h[9]=D[1],h[10]=D[2],m[11]=+!!me,m[12]=+!!K,m[13]=G?.authority?.generationId??0,m[14]=G?.authority?.supportProfileId??0,m[15]=5,o.queue.writeBuffer(f,0,p),Ke=d?.pipeline??null;let g=[{binding:0,resource:{buffer:H}},{binding:1,resource:{buffer:_}},{binding:2,resource:{buffer:y}},{binding:3,resource:{buffer:b}},{binding:4,resource:{buffer:f}},{binding:5,resource:{buffer:wn}},{binding:6,resource:{buffer:_n}},{binding:7,resource:{buffer:yn}},{binding:8,resource:{buffer:Lt}},{binding:9,resource:{buffer:Ut}},{binding:10,resource:{buffer:J}}],v=[{binding:0,resource:{buffer:H}},{binding:2,resource:{buffer:y}},{binding:3,resource:{buffer:f}},{binding:6,resource:{buffer:Lt}},{binding:7,resource:{buffer:hn}},{binding:8,resource:{buffer:gn}},{binding:9,resource:{buffer:_n}},{binding:10,resource:{buffer:Ut}},{binding:11,resource:{buffer:Jt}},{binding:12,resource:{buffer:J}}];if(qe=d?j(o,{layout:d.bindGroupLayout,entries:g}):null,r&&t&&n&&i&&a&&s&&c&&l&&u){Ye=t.pipeline,_t=n.pipeline,Et=r.pipeline,qt=j(o,{layout:r.bindGroupLayout,entries:v});let e=[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:y}},{binding:2,resource:{buffer:vn}},{binding:3,resource:{buffer:f}},{binding:4,resource:{buffer:Jt}},{binding:5,resource:{buffer:J}},{binding:6,resource:{buffer:Xt}}];lt=j(o,{layout:t.bindGroupLayout,entries:e}),vt=j(o,{layout:n.bindGroupLayout,entries:e}),Yt=i.pipeline,Cn=j(o,{layout:i.bindGroupLayout,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:y}},{binding:2,resource:{buffer:rn}},{binding:3,resource:{buffer:an}},{binding:4,resource:{buffer:f}},{binding:5,resource:{buffer:J}}]}),On=a.pipeline,Nn=j(o,{layout:a.bindGroupLayout,entries:[{binding:0,resource:{buffer:an}},{binding:1,resource:{buffer:on}},{binding:2,resource:{buffer:dn}},{binding:3,resource:{buffer:fn}},{binding:4,resource:{buffer:J}}]}),Pn=s.pipeline,zn=j(o,{layout:s.bindGroupLayout,entries:[{binding:0,resource:{buffer:rn}},{binding:1,resource:{buffer:on}},{binding:2,resource:{buffer:un}},{binding:3,resource:{buffer:f}},{binding:4,resource:{buffer:J}}]}),Vn=c.pipeline,Hn=j(o,{layout:c.bindGroupLayout,entries:[{binding:0,resource:{buffer:H}},{binding:1,resource:{buffer:Lt}},{binding:2,resource:{buffer:Ut}},{binding:3,resource:{buffer:sn}},{binding:4,resource:{buffer:cn}},{binding:5,resource:{buffer:f}},{binding:6,resource:{buffer:J}}]}),Y=l.pipeline,X=j(o,{layout:l.bindGroupLayout,entries:[{binding:0,resource:{buffer:cn}},{binding:1,resource:{buffer:ln}},{binding:2,resource:{buffer:dn}},{binding:3,resource:{buffer:pn}},{binding:4,resource:{buffer:J}}]}),Wn=u.pipeline,Gn=j(o,{layout:u.bindGroupLayout,entries:[{binding:0,resource:{buffer:sn}},{binding:1,resource:{buffer:ln}},{binding:2,resource:{buffer:un}},{binding:3,resource:{buffer:dn}},{binding:4,resource:{buffer:Ut}},{binding:5,resource:{buffer:f}},{binding:6,resource:{buffer:J}}]})}}if(Kt){let{pipeline:e,bindGroupLayout:t}=A(o,{cacheKey:F?`ulg-sph-reaction-atom-residual-paired-v1`:`ulg-sph-reaction-atom-residual`,label:`ulg-sph-reaction-atom-residual`,code:F?oe({sharedAllocation:F}):C,entryPoint:`main`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`read-only-storage`),k(3,`read-only-storage`),k(4,`storage`),k(5,`uniform`),k(6,`read-only-storage`),k(7,`read-only-storage`),...Xe]});we=e,Ee=o.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:De}},{binding:3,resource:{buffer:Me}},{binding:4,resource:{buffer:En}},{binding:5,resource:{buffer:kn}},{binding:6,resource:{buffer:_}},{binding:7,resource:{buffer:y}},...Ze]})}if(Gt){let{pipeline:e,bindGroupLayout:t}=A(o,{cacheKey:F?`ulg-sph-reaction-gas-species-summary-paired-v1`:`ulg-sph-reaction-gas-species-summary`,label:`ulg-sph-reaction-gas-species-summary`,code:F?re({sharedAllocation:F}):ne,entryPoint:`main`,bindings:[k(0,`read-only-storage`),k(1,`read-only-storage`),k(2,`read-only-storage`),k(3,`read-only-storage`),k(4,`read-only-storage`),k(5,`read-only-storage`),k(6,`storage`),k(7,`uniform`),...Xe]});de=e,he=o.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:p}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:_}},{binding:3,resource:{buffer:y}},{binding:4,resource:{buffer:De}},{binding:5,resource:{buffer:Me}},{binding:6,resource:{buffer:Ve}},{binding:7,resource:{buffer:kn}},...Ze]})}let Z=o.createCommandEncoder();if(Qt?.productEvent&&z){if(typeof Z.clearBuffer!=`function`)throw TypeError(`reaction warm product-event reuse requires commandEncoder.clearBuffer`);Z.clearBuffer(H,0,Math.max(4,B))}let Q=({producerId:e,stage:t,pipeline:n,bindGroup:r,workgroupCount:i})=>{let a=ht(We,Z,{producerId:e,stage:t,spanClass:`same-production-command-encoder-profiled-pass`,summaryScope:st,particleCount:P,productEventCount:R,productTermCount:dt}),o=Z.beginComputePass({label:`ulg-sph-reaction-summary-${t}`});o.setPipeline(n),o.setBindGroup(0,r),o.dispatchWorkgroups(i),o.end(),gt(We,Z,a)};if(U&&w&&T&&ae&&ce&&(Q({producerId:`sph-reaction-summary:partials`,stage:`partials`,pipeline:w,bindGroup:T,workgroupCount:$e}),Q({producerId:`sph-reaction-summary:finalize`,stage:`finalize`,pipeline:ae,bindGroup:ce,workgroupCount:1})),ge&&_e&&Wt&&(Q({producerId:`sph-reaction-summary:product-inventory`,stage:`product-inventory`,pipeline:ge,bindGroup:_e,workgroupCount:Ct}),Z.copyBufferToBuffer(Ue,0,Ge,0,wt)),z&&(Je||xe&&Se)){Je?(Je.validate(),Fe({device:o,encoder:Z,authority:M,arenaLease:$t,productEventBuffer:H,gpuTimestampRecorder:We})):(Q({producerId:`sph-reaction-summary:product-event-emission`,stage:`product-event-emission`,pipeline:xe,bindGroup:Se,workgroupCount:Tt}),Kn&&qn&&Q({producerId:`sph-reaction-summary:product-event-compaction`,stage:`product-event-compaction`,pipeline:Kn,bindGroup:qn,workgroupCount:K?Tt:1}),Jn&&Yn&&Q({producerId:`sph-reaction-summary:product-event-compaction-scan`,stage:`product-event-compaction-scan`,pipeline:Jn,bindGroup:Yn,workgroupCount:1}),Xn&&Zn&&Q({producerId:`sph-reaction-summary:product-event-compaction-scatter`,stage:`product-event-compaction-scatter`,pipeline:Xn,bindGroup:Zn,workgroupCount:Tt})),Ye&&lt&&Q({producerId:`sph-reaction-summary:product-event-spatial-envelope`,stage:`product-event-spatial-envelope`,pipeline:Ye,bindGroup:lt,workgroupCount:Ot}),_t&&vt&&Q({producerId:`sph-reaction-summary:product-event-spatial-envelope-finalize`,stage:`product-event-spatial-envelope-finalize`,pipeline:_t,bindGroup:vt,workgroupCount:1}),Et&&qt&&Q({producerId:`sph-reaction-summary:product-event-spatial-classification`,stage:`product-event-spatial-classification`,pipeline:Et,bindGroup:qt,workgroupCount:Tt});let t=[{producerId:`sph-reaction-summary:product-event-spare-particle-mark`,stage:`product-event-spare-particle-mark`,pipeline:Yt,bindGroup:Cn,workgroupCount:Ot},{producerId:`sph-reaction-summary:product-event-spare-particle-scan`,stage:`product-event-spare-particle-scan`,pipeline:On,bindGroup:Nn,workgroupCount:1},{producerId:`sph-reaction-summary:product-event-spare-particle-scatter`,stage:`product-event-spare-particle-scatter`,pipeline:Pn,bindGroup:zn,workgroupCount:Ot},{producerId:`sph-reaction-summary:product-event-spare-event-mark`,stage:`product-event-spare-event-mark`,pipeline:Vn,bindGroup:Hn,workgroupCount:Tt},{producerId:`sph-reaction-summary:product-event-spare-event-scan`,stage:`product-event-spare-event-scan`,pipeline:Y,bindGroup:X,workgroupCount:1},{producerId:`sph-reaction-summary:product-event-spare-assign`,stage:`product-event-spare-assign`,pipeline:Wn,bindGroup:Gn,workgroupCount:Tt}];for(let e of t)e.pipeline&&e.bindGroup&&Q(e);K?en=Ae({device:o,encoder:Z,authority:M,arenaLease:$t,productEventBuffer:H,nextStateBuffer:_,nextThermoBuffer:y,nextMechanicsBuffer:b,placementSummaryBuffer:wn,frozenSourceStateBuffer:_n,frozenSourceThermoBuffer:yn,transactionRollbackStateBuffer:G.sourceStateBuffer,transactionRollbackThermoBuffer:G.sourceThermoBuffer,transactionRollbackMechanicsBuffer:G.sourceMechanicsBuffer,compactCountBuffer:Lt,placementDecisionBuffer:Ut,placementControlBuffer:Jt,completionReceiptBuffer:J,productTermCount:dt,boxDimsM:D,gpuTimestampRecorder:We,diagnosticReadbackRequested:!!mn,ledgerReconcile:e}):Ke&&qe&&Q({producerId:`sph-reaction-summary:product-event-placement`,stage:`product-event-placement`,pipeline:Ke,bindGroup:qe,workgroupCount:1}),Sn&&Z.copyBufferToBuffer(H,0,Sn,0,B),Tn&&Z.copyBufferToBuffer(wn,0,Tn,0,kt)}if(we&&Ee&&Kt&&(Q({producerId:`sph-reaction-summary:atom-residual`,stage:`atom-residual`,pipeline:we,bindGroup:Ee,workgroupCount:At}),Z.copyBufferToBuffer(En,0,Dn,0,V)),de&&he&&Gt&&(Q({producerId:`sph-reaction-summary:gas-species`,stage:`gas-species`,pipeline:de,bindGroup:he,workgroupCount:pt}),Z.copyBufferToBuffer(Ve,0,He,0,St)),U&&Z.copyBufferToBuffer(Re,0,Be,0,et),!U&&(K||Qe.length>0)&&(jn=ye(ct,o,{producerOutput:Ln,cleanup:Un})),K){let e=Pe(M,{segmentedEncoding:en,completionReadbackBuffer:mn});In=!0,tn=Ne({authority:M,encoding:e,queueOrderedProducerClaims:[...Qe,...jn?[jn]:[]]}),Mn=tn.queueOrderedFinalConsumerCapability??null}else{let e=Z.finish(),t=[...Qe,...jn?[jn]:[]];In=!0,t.length>0?Mn=ve(o,[e],{finalConsumerOwner:Ln,producerClaims:t}):o.queue.submit([e])}if(K){if(mn){N.recordMapAsync(v,`reaction-product-placement-completion-receipt`);let e=await Ie(M,{submissionArtifact:tn,readbackBuffer:mn});xn=ze(M,{submissionArtifact:tn,placementDecisionBuffer:Ut,placementControlBuffer:Jt,productEventBuffer:H,completionObservation:e,dispatchCount:1})}je($t,{device:o,authority:M,submissionArtifact:tn}),nn=!0}bn=le&&!!H;let Qn=bn?Dt(o,H,H===Qt?.productEvent):null,$=xn?.fallbackObserved===!0&&xn.transactionalTerminalStatus===h.SAFE_FROZEN_FALLBACK,$n={schema:r,status:$?`gas-species-compact-ledger-atomic-placement-rollback-no-commit`:Gt?`gas-species-compact-ledger-pending-readback`:`gas-species-compact-ledger-not-run`,records:[],bySpecies:{},recordCount:0,speciesCount:0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},er={schema:n,status:$?`product-inventory-atomic-placement-rollback-no-commit`:Wt?`product-inventory-compact-ledger-pending-readback`:`product-inventory-compact-ledger-not-run`,records:[],byMaterial:{},recordCount:0,materialCount:0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},tr={schema:a,status:$?`product-event-sparse-storage-atomic-placement-rollback-empty`:z?`product-event-sparse-storage-gpu-resident`:`product-event-sparse-storage-not-run`,records:[],byMaterial:{},activeEventCount:0,activeMassKg:0,unplacedMassKg:0,rowCount:z?R:0,materialCount:0,rowLayout:[...u],rowStrideFloats:I,rowStrideBytes:I*Float32Array.BYTES_PER_ELEMENT,sparseStorage:!0,renderableProductStorage:!0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},nr={schema:i,status:$?`atom-residual-atomic-placement-rollback-no-commit`:Kt?`atom-residual-compact-ledger-pending-readback`:`atom-residual-compact-ledger-not-run`,records:[],atomResidualMolByZ:{},maxAbsAtomResidualMol:0,chargeResidualMol:0,readyEventCount:0,problemRowCount:0,recordCount:0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},rr=null;if(Tn&&kt>0){N.recordMapAsync(kt,`reaction-product-placement-provenance`),await Tn.mapAsync(mt.READ);let e=new Float32Array(Tn.getMappedRange()).slice(0,dt*it);Tn.unmap(),rr=Nt(e,f,{readbackMode:Te?`resident-sequence-product-placement-accumulator-readback`:`single-step-product-placement-accumulator-readback`,readbackCadence:be,sourceSummaryCount:Ce}),rr={...rr,sourceStep:c.step??null,sourceTime:c.time??null,sourceParticleCount:P,accumulatorScope:Te?`caller-owned-resident-sequence`:`single-reaction-step`},$&&(rr={...rr,available:!1,status:`product-placement-provenance-preserved-accumulator-current-source-count-unproven-after-rollback`,sourceSummaryCount:null,currentSummaryCommitted:!1,reactionPlacementRolledBack:!0,reactionPlacementTransactionOutcome:xn.transactionOutcome})}if(!U){An=!0;let e=$n,c=0;if(!$&&Gt&&He&&St>0){N.recordMapAsync(St,`reaction-gas-species-control-ledger`),await He.mapAsync(mt.READ);let t=new Float32Array(He.getMappedRange()).slice(0,pt*nt);He.unmap(),e=xt(t,f),c=t.length}return Rn({schema:s,executionSchema:d,backend:`webgpu`,status:$?`reaction-resident-product-event-buffer-atomic-placement-rollback`:z?`reaction-resident-product-event-buffer-ready`:`reaction-resident-summary-readback-skipped`,kernelScope:st,reductionStrategy:`skipped-resident-product-event-buffer-only`,particleCount:P,reactionCount:f.reactionCount??0,productTermCount:dt,gasProductCount:ft,changedMaterialCount:null,changedMassCount:null,visibleProductMassKg:null,visibleGasProductMassKg:null,outputGasPhaseMassKg:null,sourceMassKg:null,nextMassKg:null,massDeltaKg:null,thermalReadyCount:null,thermalProblemCount:null,finiteTemperatureCount:null,reactionSummaryAvailable:!1,canonicalReactionEventCount:null,consumedReactantMassKg:null,expectedProductMassKg:null,rawProductMassKg:null,ledgerVisibleProductMassKg:null,ledgerUnplacedProductMassKg:null,ledgerGasProductMassKg:null,ledgerVisibleGasProductMassKg:null,ledgerUnplacedGasProductMassKg:null,sealedBoxGasProductMoles:null,reactionHeatJ:null,ledgerMassResidualKg:null,ledgerReadyEventCount:null,ledgerProblemEventCount:null,proposalMutualPairCount:null,compactLedgerAvailable:!1,visibleOnly:!0,unplacedProductInventoryIncluded:!1,readbackMode:`resident-product-event-buffer-no-readback`,fullParticleReadbackPerformed:!1,compactSummaryReadbackSkipped:!0,compactSummaryReadbackSkipReason:`resident no-full hot loop retains GPU product-event sidecar without CPU mapAsync`,localBufferCleanupStatus:Mn?`queue-ordered-after-authenticated-submission`:`submitted-work-cleanup-deferred-after-host-queue-fence`,localBufferCleanupHostQueueFenceCount:Fn,localBufferCleanupMethod:Mn?`same-gpu-queue-submission-order`:`gpu-queue-on-submitted-work-done`,rowLayout:[...l],summaryStrideFloats:tt,summaryStrideBytes:tt*Float32Array.BYTES_PER_ELEMENT,gasSpeciesLedger:e,gasSpeciesLedgerSchema:r,gasSpeciesLedgerCount:e?.recordCount??0,gasSpeciesReadbackFloatCount:c,gasSpeciesReadbackByteLength:c*Float32Array.BYTES_PER_ELEMENT,productInventory:er,productInventorySchema:n,productInventoryCount:0,productInventoryReadbackFloatCount:0,productInventoryReadbackByteLength:0,productEvents:tr,productEventSchema:a,productEventRowCount:tr.rowCount,productEventActiveEventCount:tr.activeEventCount,productEventReadbackFloatCount:0,productEventReadbackByteLength:0,productEventBufferByteLength:z?B:0,productEventDevice:bn?o:null,productEventWorkgroupCount:Tt,productEventBufferRetained:bn,productEventBuffer:bn?H:null,destroyProductEventBuffer:Qn,reactionProductPlacementSubmissionArtifact:tn,reactionProductPlacementArtifact:xn,reactionProductPlacementReceipt:xn?.receipt??null,reactionPlacementRolledBack:$,reactionPlacementTransactionOutcome:xn?.transactionOutcome??null,productPlacementProvenance:rr,productPlacementProvenanceSchema:t,productPlacementProvenanceStatus:rr?.status??($?`product-placement-provenance-atomic-placement-rollback-source-count-unproven`:W?`product-placement-provenance-gpu-resident-not-read`:`product-placement-provenance-not-run`),productPlacementProvenanceReadbackFloatCount:rr?.readbackFloatCount??0,productPlacementProvenanceReadbackByteLength:rr?.readbackByteLength??0,productPlacementAccumulatorByteLength:W?kt:0,productPlacementAccumulatorBorrowed:Te,productPlacementReadbackCadence:be,atomResidualSummary:nr,atomResidualSchema:i,atomResidualCount:0,atomResidualReadbackFloatCount:0,atomResidualReadbackByteLength:0,strictReactionGate:$?{schema:ut,status:`strict-reaction-gate-blocked`,blockers:[`reaction-product-placement-atomic-rollback-no-new-products`],warnings:[],strictForceCouplingAllowed:!1,reactionPlacementRolledBack:!0,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}:{schema:ut,status:`strict-reaction-gate-not-run-resident-no-readback`,blockers:[`compact reaction ledger readback skipped`],warnings:[],strictForceCouplingAllowed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},strictReactionGateSchema:ut,compactReadbackFloatCount:0,compactReadbackByteLength:0,compactPartialSummaryCount:0,compactPartialSummaryByteLength:0,compactReductionWorkgroupSize:64,sourceStateStrideFloats:fe,sourceThermoStrideFloats:ue,compactLedgerProposalBufferBound:ke,...N.snapshot(),scientificValidation:!1,chemistryValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1})}N.recordMapAsync(et,`reaction-strict-gate-compact-summary`),await Be.mapAsync(mt.READ);let ir=new Float32Array(Be.getMappedRange()).slice(0,tt);Be.unmap();let ar=$n;if(!$&&He&&St>0){N.recordMapAsync(St,`reaction-gas-species-control-ledger`),await He.mapAsync(mt.READ);let e=new Float32Array(He.getMappedRange()).slice(0,pt*nt);He.unmap(),ar=xt(e,f)}let or=er;if(!$&&Ge&&wt>0){N.recordMapAsync(wt,`reaction-product-inventory-control-ledger`),await Ge.mapAsync(mt.READ);let e=new Float32Array(Ge.getMappedRange()).slice(0,Ct*rt);Ge.unmap(),or=jt(e,f)}let sr=tr;if(!$&&Sn&&B>0){N.recordMapAsync(B,`reaction-product-event-readback`),await Sn.mapAsync(mt.READ);let e=new Float32Array(Sn.getMappedRange()).slice(0,R*I);Sn.unmap(),sr=Mt(e,f)}let cr=nr;if(!$&&Dn&&V>0){N.recordMapAsync(V,`reaction-strict-gate-atom-residual`),await Dn.mapAsync(mt.READ);let e=new Float32Array(Dn.getMappedRange()).slice(0,At*at);Dn.unmap(),cr=Pt(e,f)}let lr=bt(ir),ur=$?{...lr,status:`reaction-compact-summary-atomic-placement-rollback-no-commit`,changedMaterialCount:0,changedMassCount:0,visibleProductMassKg:0,visibleGasProductMassKg:0,outputGasPhaseMassKg:0,nextMassKg:lr.sourceMassKg,massDeltaKg:0,thermalReadyCount:0,thermalProblemCount:0,finiteTemperatureCount:0,canonicalReactionEventCount:0,consumedReactantMassKg:0,expectedProductMassKg:0,rawProductMassKg:0,ledgerVisibleProductMassKg:0,ledgerUnplacedProductMassKg:0,ledgerGasProductMassKg:0,ledgerVisibleGasProductMassKg:0,ledgerUnplacedGasProductMassKg:0,sealedBoxGasProductMoles:0,reactionHeatJ:0,ledgerMassResidualKg:0,ledgerReadyEventCount:0,ledgerProblemEventCount:0,proposalMutualPairCount:0,reactionPlacementRolledBack:!0,reactionPlacementTransactionOutcome:xn.transactionOutcome}:lr,dr=$?{...Ft({compactSummary:ur,atomResidualSummary:cr,reactionTable:f}),status:`strict-reaction-gate-blocked`,blockers:[`reaction-product-placement-atomic-rollback-no-new-products`],strictForceCouplingAllowed:!1,reactionPlacementRolledBack:!0}:Ft({compactSummary:ur,atomResidualSummary:cr,reactionTable:f});return Rn({...ur,gasSpeciesLedger:ar,gasSpeciesLedgerSchema:r,gasSpeciesLedgerCount:ar.recordCount,gasSpeciesReadbackFloatCount:ar.recordCount*nt,gasSpeciesReadbackByteLength:$?0:St,productInventory:or,productInventorySchema:n,productInventoryCount:or.recordCount,productInventoryReadbackFloatCount:or.recordCount*rt,productInventoryReadbackByteLength:$?0:wt,productEvents:sr,productEventSchema:a,productEventRowCount:sr.rowCount,productEventActiveEventCount:sr.activeEventCount,productEventReadbackFloatCount:!$&&Sn?sr.rowCount*I:0,productEventReadbackByteLength:!$&&Sn?B:0,productEventBufferByteLength:z?B:0,productEventDevice:bn?o:null,productEventWorkgroupCount:Tt,productEventBufferRetained:bn,productEventBuffer:bn?H:null,destroyProductEventBuffer:Qn,reactionProductPlacementSubmissionArtifact:tn,reactionProductPlacementArtifact:xn,reactionProductPlacementReceipt:xn?.receipt??null,reactionPlacementRolledBack:$,reactionPlacementTransactionOutcome:xn?.transactionOutcome??null,productPlacementProvenance:rr,productPlacementProvenanceSchema:t,productPlacementProvenanceStatus:rr?.status??($?`product-placement-provenance-atomic-placement-rollback-source-count-unproven`:W?`product-placement-provenance-gpu-resident-not-read`:`product-placement-provenance-not-run`),productPlacementProvenanceReadbackFloatCount:rr?.readbackFloatCount??0,productPlacementProvenanceReadbackByteLength:rr?.readbackByteLength??0,productPlacementAccumulatorByteLength:W?kt:0,productPlacementAccumulatorBorrowed:Te,productPlacementReadbackCadence:be,atomResidualSummary:cr,atomResidualSchema:i,atomResidualCount:cr.recordCount,atomResidualReadbackFloatCount:cr.recordCount*at,atomResidualReadbackByteLength:$?0:V,strictReactionGate:dr,strictReactionGateSchema:ut,compactReadbackFloatCount:tt,compactReadbackByteLength:et,compactPartialSummaryCount:$e,compactPartialSummaryByteLength:ot,compactReductionWorkgroupSize:64,sourceStateStrideFloats:fe,sourceThermoStrideFloats:ue,compactLedgerProposalBufferBound:ke,...N.snapshot()})}catch(e){throw Nn=e,bn=!1,In&&(An=!0),Mn&&Object.defineProperty(e,"queueOrderedFinalConsumerCapability",{value:Mn,enumerable:!1}),e}finally{if(An)if(jn&&Mn)try{_e(o,Un,{queueOrderedFinalConsumer:Mn,producerClaim:jn,producerOutput:Ln,producerFamily:`sph-reaction-summary-local-buffers`})}catch{Wn(`reaction-summary-local-buffer-cleanup-fallback`)}else Wn();else Un()}}finally{$t&&!nn&&(tn?je($t,{device:o,authority:M,submissionArtifact:tn}):Re($t,{device:o,authority:M}),nn=!0)}}ce({deriveSphReactionStrictGateStaticBlockerFlags:It});export{Tt as a,Ht as c,pt as d,zt as i,Ze as l,it as n,B as o,At as r,kt as s,I as t,ft as u};
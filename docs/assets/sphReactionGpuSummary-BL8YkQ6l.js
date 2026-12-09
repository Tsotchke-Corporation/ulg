import{t as e}from"./preload-helper-CwQZjUKM.js";import{$r as t,Qr as n,Xr as r,Yr as i,Zr as a,et as o,ii as s,lt as c,mt as l,ot as u,ri as d,rt as f,st as p,tt as m}from"./src-_BPQr2Vw.js";import{Ct as h,Dt as g,Et as _,Jn as v,Jt as y,St as b,Yt as x,_t as S,an as C,bt as w,dr as T,dt as ee,ft as te,ht as ne,mt as E,qn as D,tn as O,vt as re,wt as ie,xt as ae,yt as oe}from"./wgsl-Ft611cbO.js";import"./schroederSpatialMechanicsFieldView-CoHsl554.js";import{P as se,Rt as ce,Sn as le,p as ue,xn as de}from"./sphGpuBuffers-Ni1cjzy9.js";import{A as fe,I as pe,M as me,P as he,_ as k,c as ge,f as _e,g as A,j as ve,m as j,x as ye,y as be}from"./webgpuComputeLayout-40Q0HyHX.js";import{i as xe,r as Se,s as Ce}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{S as we,rt as Te}from"./sphRetiredExactStubs-BQvXWzbB.js";import{r as Ee}from"./sphGpuReadbackTelemetry-Df-9bovo.js";import{a as De,d as Oe,l as ke,s as Ae}from"./sphResidentProductHistoryGpu-Dp6rUrwU.js";import{T as je,V as Me}from"./schroederSpatialReactionPlacementEpochGpu-Dp9RT9D6.js";import{O as Ne,S as Pe,b as Fe,d as Ie,g as Le,l as Re,o as ze,p as Be,u as Ve,v as He,x as Ue,y as We}from"./schroederSpatialReactionProductPlacementGpu-rsQm4lDj.js";function Ge(e){let t=e===2;if(!t&&e!==1)throw RangeError(`unsupported reaction-product placement directory ABI version: ${e}`);let n=t?`SchroederSpatialExactNearExpectationV2`:`SchroederSpatialExactNearExpectationV1`,r=t?`physical_source_count`:`source_count`;return`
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

${(t?v:D)({directoryBindingName:`spatial_directory`})}

const PRODUCT_PLACEMENT_SUPPORT_PROFILE_V1: u32 =
  ${T}u;

fn placement_receipt_increment(index: u32) {
  let previous = atomicAdd(&placement_completion_receipt[index], 1u);
  if (previous == 0xffffffffu) {
    atomicOr(
      &placement_completion_receipt[${x.overflowFlags}],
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
      ${x.ssMaterialPhaseFilterCount}u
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
      &placement_completion_receipt[${x.classifierPassCount}],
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
      ${x.classifierUnknownCount}u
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
      ${x.classifierRejectedCount}u
    );
    return;
  }
  if (unplaced_mass_kg <= params.min_placed_mass_kg) {
    placement_decisions[event].z = 1.0;
    placement_receipt_increment(
      ${x.classifierReadyCount}u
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
      ${x.classifierUnknownCount}u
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
            ${x.ssCellVisitCount}u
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
              ${x.ssMemberVisitCount}u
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
      ${x.classifierUnknownCount}u
    );
    return;
  }
  if (best_slot >= params.particle_count && condensed_slot < params.particle_count) {
    best_slot = condensed_slot;
    best_distance_squared = condensed_distance_squared;
  }
  if (best_slot < params.particle_count) {
    placement_receipt_increment(
      ${x.ssCaptureHitCount}u
    );
  }
  placement_decisions[event] = vec4<f32>(
    f32(best_slot),
    sqrt(max(best_distance_squared, 0.0)),
    1.0,
    f32(params.particle_count)
  );
  placement_receipt_increment(
    ${x.classifierReadyCount}u
  );
}
`}var M=Ge(1),Ke=Ge(2),qe=`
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
`,Je=`
${qe}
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
      &placement_completion_receipt[${x.spareFlagPassCount}],
      1u
    );
    atomicStore(
      &placement_completion_receipt[${x.spareCandidateVisitCount}],
      params.particle_count
    );
  }
}
`,N=`
${qe}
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
      &placement_completion_receipt[${x.spareFlagPassCount}],
      1u
    );
  }
}
`,P=`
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
        &placement_completion_receipt[${x.spareAvailableCount}],
        spare_control[0]
      );
    } else {
      spare_control[1] = select(total, 0u, overflow != 0u);
      spare_control[2] = min(spare_control[0], spare_control[1]);
      atomicStore(
        &placement_completion_receipt[${x.spareAssignedCount}],
        spare_control[2]
      );
    }
    spare_control[3] = spare_control[3] | select(0u, 1u, overflow != 0u);
  }
  if (overflow != 0u) {
    atomicOr(
      &placement_completion_receipt[${x.overflowFlags}],
      1u
    );
  }
  atomicAdd(
    &placement_completion_receipt[${x.spareScanPassCount}],
    1u
  );
}
`,Ye=`
${qe}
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
      &placement_completion_receipt[${x.spareAssignPassCount}],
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
`,F=`
${qe}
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
      &placement_completion_receipt[${x.spareAssignPassCount}],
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
`,Xe=new WeakMap,Ze=new WeakMap;function Qe(e){let t=Ze.get(e.device);if(t||(t={lost:!1,owners:new Set},Ze.set(e.device,t),e.device.lost.then(()=>{t.lost=!0;for(let e of[...t.owners])e.cleanup(),e.completed=!0},()=>{})),t.lost)throw Error(`Exact product history device is lost`);t.owners.add(e),e.afterCleanup=()=>t.owners.delete(e)}var $e=l.length;$e/4;var et=f.length;et/4;var tt=p.length;tt/4;var I=u.length;I/4;var nt=c.length;nt/4;var rt=o.length;rt/4;var it=m.length,at=64,ot=`sph-reaction-visible-product-gas-compact-summary`,st=be({producerFamily:`sph-reaction-summary-local-buffers`}),ct=be({producerFamily:`sph-reaction-summary-product-event`}),lt=`peercompute.ulg.sph-reaction-strict-gate.v0`,ut=`peercompute.ulg.sph-resident-product-mass.v0`;function dt(e=null){return e?.schema===`peercompute.ulg.sph-reaction-strict-gate.v0`&&e?.status===`strict-reaction-gate-pass`&&e?.strictForceCouplingAllowed===!0}function ft(e=null){return dt(e)||e?.schema===`peercompute.ulg.sph-reaction-strict-gate.v0`&&e?.status===`strict-reaction-gate-blocked`&&e?.strictForceCouplingAllowed!==!0}var L={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},pt={READ:globalThis.GPUMapMode?.READ??1};function mt(e,t,n){return e?.active===!0&&typeof e.beginEncoderSpan==`function`&&typeof e.endEncoderSpan==`function`?e.beginEncoderSpan(t,n):null}function ht(e,t,n){n&&e.endEncoderSpan(t,n)}function R({sphParticleState:e,reactionTable:t}){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`SPH reaction summary requires a packed SPH GPU particle buffer`);if(t?.schema!==`peercompute.ulg.sph-gpu-reaction-table.v1`)throw TypeError(`SPH reaction summary requires a packed reaction table`)}function gt(e,t,n){let r=Math.max(4,n.byteLength),i=e.createBuffer({label:t,size:r,usage:L.STORAGE|L.COPY_DST});return n.byteLength>0&&e.queue.writeBuffer(i,0,n),i}function _t({gasConstitutiveOffsetVec4:e=0,particleCount:t,reactionCount:n,productPhaseCount:r,reactantTermCount:i,productTermCount:a,gasProductCount:o,atomTermCount:s,partialCount:c,hasProposals:l=!1,dtSeconds:u=0,phaseLineageCapacity:d=0}){let f=new ArrayBuffer(48),p=new DataView(f);return p.setUint32(0,t,!0),p.setUint32(4,n,!0),p.setUint32(8,r,!0),p.setUint32(12,i,!0),p.setUint32(16,a,!0),p.setUint32(20,o,!0),p.setUint32(24,c,!0),p.setUint32(28,+!!l,!0),p.setUint32(32,s??0,!0),p.setFloat32(36,Number.isFinite(u)&&u>0?u:0,!0),p.setUint32(40,e,!0),p.setUint32(44,d>>>0,!0),f}function vt(e,{readbackMode:t=`compact-reaction-summary-readback`,reductionStrategy:n=`two-pass-workgroup-reduction`}={}){if(!(e instanceof Float32Array)||e.length<$e)throw TypeError(`decodeSphReactionSummaryValues requires a compact reaction summary Float32Array`);return{schema:s,executionSchema:d,backend:`webgpu`,status:e[15]>0?`reaction-compact-summary-ready`:`reaction-compact-summary-empty`,kernelScope:ot,reductionStrategy:n,particleCount:e[0],reactionCount:e[1],productTermCount:e[2],gasProductCount:e[3],changedMaterialCount:e[4],changedMassCount:e[5],visibleProductMassKg:e[6],visibleGasProductMassKg:e[7],outputGasPhaseMassKg:e[8],sourceMassKg:e[9],nextMassKg:e[10],massDeltaKg:e[11],thermalReadyCount:e[12],thermalProblemCount:e[13],finiteTemperatureCount:e[14],reactionSummaryAvailable:e[15]>0,canonicalReactionEventCount:e[16],consumedReactantMassKg:e[17],expectedProductMassKg:e[18],rawProductMassKg:e[19],ledgerVisibleProductMassKg:e[20],ledgerUnplacedProductMassKg:e[21],ledgerGasProductMassKg:e[22],ledgerVisibleGasProductMassKg:e[23],ledgerUnplacedGasProductMassKg:e[24],sealedBoxGasProductMoles:e[25],reactionHeatJ:e[26],ledgerMassResidualKg:e[27],ledgerReadyEventCount:e[28],ledgerProblemEventCount:e[29],proposalMutualPairCount:e[30],compactLedgerAvailable:e[31]>0,visibleOnly:!0,unplacedProductInventoryIncluded:e[31]>0,readbackMode:t,fullParticleReadbackPerformed:!1,rowLayout:[...l],summaryStrideFloats:$e,summaryStrideBytes:$e*Float32Array.BYTES_PER_ELEMENT,scientificValidation:!1,chemistryValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1}}function yt(e,t=null){if(!(e instanceof Float32Array)||e.length%et!==0)throw TypeError(`decodeSphReactionGasSpeciesSummaryValues requires f32 rows aligned to the gas species summary layout`);let n=[],i={},a=Array.isArray(t?.gasProductMetadata)?t.gasProductMetadata:[];for(let t=0;t<e.length;t+=et){let o=Math.round(e[t+6]??t/et),s=a.find(e=>e.gasRecordIndex===o)||a[o]||null,c=e[t],l=s?.material||String(Math.round(c)),u=e[t+1],d=e[t+2],f=e[t+3],p=e[t+4],m=e[t+5],h=e[t+7],g={schema:r,material:l,materialId:c,massKg:u,moles:d,visibleMassKg:f,unplacedMassKg:p,eventCount:m,gasProductIndex:o,productTermIndex:s?.productTermIndex??null,reactionIndex:s?.reactionIndex??null,molarMassKgPerMol:s?.molarMassKgPerMol??(d>0?u/d:null),status:h===1?`ready`:`not-ready`,statusCode:h,pressureRouting:s?.pressureRouting??null,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1};if(n.push(g),g.status===`ready`&&((g.massKg??0)>0||(g.moles??0)>0)){let e=String(g.material||Math.round(g.materialId)).toLowerCase(),t=i[e]||(i[e]={material:e,materialId:g.materialId,massKg:0,moles:0,visibleMassKg:0,unplacedMassKg:0,eventCount:0,gasProductIndices:[],fullParticleReadbackPerformed:!1});t.massKg+=g.massKg,t.moles+=g.moles,t.visibleMassKg+=g.visibleMassKg,t.unplacedMassKg+=g.unplacedMassKg,t.eventCount+=g.eventCount,t.gasProductIndices.push(g.gasProductIndex)}}return{schema:r,status:n.length?`gas-species-compact-ledger-ready`:`gas-species-compact-ledger-empty`,records:n,bySpecies:i,recordCount:n.length,speciesCount:Object.keys(i).length,rowLayout:[...f],rowStrideFloats:et,rowStrideBytes:et*Float32Array.BYTES_PER_ELEMENT,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function bt(e,t=null){let n=Math.round(Number(e)||0);return t||(n===1?`gas`:`condensed`)}var xt=Object.freeze({0:`invalid-or-empty`,1:`pending`,2:`direct-only`,3:`spare-slot`,4:`radius-capture-merge`,5:`fallback-merge`,6:`subthreshold-unplaced`,7:`no-carrier-unplaced`,8:`rejected`});function St(e){return xt[Math.round(Number(e)||0)]||`unknown`}function Ct(e,t){return Array.isArray(e?.records)?e.records.reduce((e,n)=>e+(Number(n?.[t])||0),0):0}function wt(e){if(!e?.schema&&!e?.bySpecies&&!Array.isArray(e?.records))return[];let t=Object.values(e.bySpecies||{});return(t.length>0?t:Array.isArray(e.records)?e.records:[]).filter(e=>e&&((Number(e.moles)||0)>0||(Number(e.massKg)||0)>0))}function Tt(...e){let t={};for(let n of e)for(let e of wt(n)){let n=String(e.material||Math.round(Number(e.materialId)||0)).toLowerCase();if(!n)continue;let r=t[n]||(t[n]={material:n,materialId:Number(e.materialId)||null,massKg:0,moles:0,visibleMassKg:0,unplacedMassKg:0,eventCount:0,gasProductIndices:[],fullParticleReadbackPerformed:!1});if(r.massKg+=Number(e.massKg)||0,r.moles+=Number(e.moles)||0,r.visibleMassKg+=Number(e.visibleMassKg)||0,r.unplacedMassKg+=Number(e.unplacedMassKg)||0,r.eventCount+=Number(e.eventCount)||0,Array.isArray(e.gasProductIndices))for(let t of e.gasProductIndices)r.gasProductIndices.includes(t)||r.gasProductIndices.push(t);else Number.isFinite(e.gasProductIndex)&&!r.gasProductIndices.includes(e.gasProductIndex)&&r.gasProductIndices.push(e.gasProductIndex)}let n=Object.values(t).map((e,t)=>({schema:r,material:e.material,materialId:e.materialId,massKg:e.massKg,moles:e.moles,visibleMassKg:e.visibleMassKg,unplacedMassKg:e.unplacedMassKg,eventCount:e.eventCount,gasProductIndex:e.gasProductIndices[0]??t,gasProductIndices:[...e.gasProductIndices],status:`ready`,statusCode:1,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}));return n.length?{schema:r,status:`gas-species-resident-ledger-ready`,records:n,bySpecies:t,recordCount:n.length,speciesCount:n.length,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,gasValidation:!1,fullPhysicsValidation:!1}:null}var Et=new WeakMap;function Dt(e,t,n,{additionalBuffers:r=[],exactHistoryLayout:i=null,exactCountControl:a=null,exactHistoryProvenance:o=null}={}){let s={device:e,buffer:t,delegatedToArena:n,requested:!1,completed:!1,exactHistoryLayout:i,exactCountControl:a,exactHistoryProvenance:o,activeBorrowCount:0,borrowDrainWaiters:new Set,completion:null,claim:null,output:null,capability:null,storageDestroyed:!1,fenceCount:0,method:null,status:null,receipt:null,update:null,recordFence:null},c=()=>{if(!s.storageDestroyed){if(i){for(let e of[t,...r])try{me(e)}catch{}for(let e of s.exactHandles??[])Oe(e)}else me(t);s.storageDestroyed=!0,s.afterCleanup?.()}};s.cleanup=c;let l=({queueOrderedFinalConsumer:t=null}={})=>{if(s.completion){if(!n&&t!=null&&s.capability!==t){let e=Error(`Product event retirement changed its final-consumer capability`);return e.code=`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`,Promise.reject(e)}return s.completion}return s.requested=!0,s.capability=t,s.completion=(s.activeBorrowCount===0?Promise.resolve():new Promise(e=>s.borrowDrainWaiters.add(e))).then(async()=>{if(n)return s.completed=!0,s.status=`product-event-consumers-drained-to-arena-owner`,s.method=`delegated-to-reaction-arena`,s.update?.(),!1;if(t!=null)s.receipt=he(e,c,{queueOrderedFinalConsumer:t,producerClaim:s.claim,producerOutput:s.output,producerFamily:`sph-reaction-summary-product-event`}),s.completed=!0,s.status=`product-event-retired-after-authenticated-submission`,s.method=`same-gpu-queue-submission-order`;else{s.claim&&_e(s.claim,e,{producerOutput:s.output,cleanup:c}),s.status=`product-event-retirement-pending-confirmation`,s.update?.();let t=await ye(e,c,{onQueueFenceRequested(){s.fenceCount++,s.recordFence?.(),s.method=`gpu-queue-on-submitted-work-done`,s.update?.()}});s.completed=!0,s.status=t?`product-event-retired-after-queue-completion`:`product-event-retired-after-confirmed-device-loss`,s.method=t?`gpu-queue-on-submitted-work-done`:`gpu-device-loss`}return s.update?.(),!0}).catch(e=>{throw e?.code===`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`&&!s.storageDestroyed&&(s.completion=null,s.requested=!1,s.capability=null),e}),s.completion.catch(()=>{}),s.completion};return Et.set(l,s),l}async function z({device:t,placementRead:n}={}){let{resolveSchroederSpatialReactionPlacementDestinationRead:r,releaseSchroederSpatialReactionPlacementDestinationRead:i}=await e(async()=>{let{resolveSchroederSpatialReactionPlacementDestinationRead:e,releaseSchroederSpatialReactionPlacementDestinationRead:t}=await import(`./schroederSpatialReactionPlacementEpochGpu-hpzwqRKf.js`);return{resolveSchroederSpatialReactionPlacementDestinationRead:e,releaseSchroederSpatialReactionPlacementDestinationRead:t}},[],import.meta.url),a=r(n,{device:t}),o=Te(a.format,a.quantityLayout),s=a.residualLayout?.eventCapacity,c=a.sourceInventoryGeneration+1;if(!a.inventoryLineage||!Number.isSafeInteger(a.placementStorageGeneration)||a.placementStorageGeneration<1)throw TypeError(`Exact history requires original placement lineage`);let l=Object.freeze({lineage:a.inventoryLineage,first:c,last:c}),u=we(o,{eventCapacity:s,particleCount:a.particleCount});if(Math.ceil(s/64)>(t.limits?.maxComputeWorkgroupsPerDimension??65535))throw RangeError(`Exact history packing exceeds the device dispatch capacity`);let d=De({status:0,liveRowCount:0,rowCapacity:s,rowStrideVec4:o.rowWords/4,generation:c,seal:1}),f=[],p=(e,n,r=140)=>{let i=Math.min(t.limits?.maxBufferSize??268435456,t.limits?.maxStorageBufferBindingSize??134217728);if(!Number.isSafeInteger(n)||n<4||n>i)throw RangeError(`Exact history allocation exceeds storage capacity`);let o=t.createBuffer({label:e,size:n,usage:r});if([a.stateBuffer,a.thermoBuffer,a.mechanicsBuffer,a.quantityBuffer,a.massBuffer,a.residualEventBuffer,a.residualCompanionBuffer,a.residualCountBuffer,a.residualPhysicalBuffer,...f].includes(o))throw TypeError(`Exact history allocation aliases borrowed storage`);if(f.push(o),xe(o,t),o.size<n||(o.usage&r)!==r)throw TypeError(`Exact history allocation lost its extent or usage`);return o},m=null;try{let e=p(`ulg-exact-resident-product-history`,s*o.rowBytes),h=p(`ulg-exact-resident-product-history-count`,256,396);await se(n,f,{device:t});let g=[a.residualEventBuffer,a.residualCompanionBuffer,a.quantityBuffer,a.residualCountBuffer,e,h,a.residualPhysicalBuffer].map((e,t)=>({binding:t,resource:{buffer:e}})),_=t.createCommandEncoder({label:`ulg-exact-resident-product-history-pack`});for(let e of[`pack_exact_product_history`,`seal_exact_product_history`]){let n=k(t,{code:u,entryPoint:e,label:`ulg-`+e,cacheKey:`ulg-exact-product-history:`+e+`:`+u,bindings:g.map(({binding:e})=>j(e,e===4||e===5?`storage`:`read-only-storage`))}),r=t.createBindGroup({layout:n.bindGroupLayout,entries:g}),i=_.beginComputePass();i.setPipeline(n.pipeline),i.setBindGroup(0,r),i.dispatchWorkgroups(e===`pack_exact_product_history`?Math.ceil(s/64):1),i.end()}let v=_.finish();r(n,{device:t}),m=Dt(t,e,!1,{additionalBuffers:[h],exactHistoryLayout:o,exactCountControl:h,exactHistoryProvenance:l});let y=Et.get(m),b=kt({productEventBuffer:e,productEventBufferRetained:!0,productEventDevice:t,productEventBufferByteLength:e.size,productEventRowCount:s,productEvents:{rowStrideFloats:o.rowWords,rowStrideBytes:o.rowBytes},destroyProductEventBuffer:m});return Ae(b,{device:t,controlBuffer:h,controlOffsetBytes:0,rowCapacity:s,rowStrideFloats:o.rowWords,generation:c,seal:1}),Qe(y),t.queue.writeBuffer(h,0,d),i(n,{queueOrderedFinalConsumer:pe(t,[v],{finalConsumerOwner:b,producerClaims:[n.queueOrderedCleanupClaim]})}),b}catch(e){throw m?m():f.length&&ye(t,()=>{for(let e of f)try{e.destroy()}catch{}}),e}}function B(e,{device:t}={}){let n=Xe.get(e);if(!n)return null;let{owner:r,layout:i}=n;if(r.device!==t||r.requested&&!r.activeBorrowCount||r.completed||r.storageDestroyed||e.productEventBuffer!==r.buffer||e.exactProductHistoryLayout!==i||e.exactProductHistoryProvenance!==r.exactHistoryProvenance||e.productEventStrideFloats!==i.rowWords||e.productEventStrideBytes!==i.rowBytes||e.productEventBufferByteLength!==r.buffer.size||!ke(e,t))throw TypeError(`Exact product history requires its original live owner and count authority`);return i}function Ot(e,{device:t}={}){return B(e,{device:t})?Xe.get(e).owner.exactHistoryProvenance:null}function kt(e=null){if(!e)return null;let t=e.productEventBuffer,n=Et.get(e.destroyProductEventBuffer);(!n?.exactHistoryLayout||n.buffer!==t||n.device!==e.productEventDevice)&&ue({productEventBuffer:t},`Resident product history`);let r=!!(e.productEventBufferRetained&&t),i=!!e.productInventory?.schema,a=!!(e.productEvents?.schema||e.productEventRowCount);if(!r&&!i&&!a)return null;let o=e.productEvents||null,s=e.productInventory||null,c=typeof e.destroyProductEventBuffer==`function`?e.destroyProductEventBuffer:null,l=c?Et.get(c):null,u=l?.buffer===t&&l?.device===e.productEventDevice?l:null,d=u?u.completed:!!e.productEventBufferDestroyed,f=!1,p=null,m=null,h=0,g=new Set,_=()=>h===0?Promise.resolve(!0):new Promise(e=>g.add(e)),v=r&&c?(t={})=>{let n=t?.queueOrderedFinalConsumer??null;if(p){if(u&&!u.delegatedToArena&&n!=null&&n!==m){let e=Error(`Resident history retirement changed its final-consumer capability`);return e.code=`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`,Promise.reject(e)}return p}return!u&&(d||e.productEventBufferDestroyed)?(p=Promise.resolve(!0),p):(m=n,f=!0,u&&(u.requested=!0),p=_().then(()=>c.call(e,{queueOrderedFinalConsumer:n})).then(t=>{let n=u?.delegatedToArena===!0;return(n||u?.completed||t!==!1)&&(d=!0,e.productEventBufferDestroyed=!0),n||t!==!1}).catch(e=>{throw u&&e?.code===`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`&&!u.completed&&(p=null,f=!1,m=null),e}),p.catch(()=>{}),p)}:null,y=e.productPlacementProvenance?.schema===`peercompute.ulg.sph-gpu-reaction-product-placement-summary.v0`?{...e.productPlacementProvenance}:null,b=e.compactNonSsProductPlacement?.status===`compact-product-placement-submitted`,x=Number(e.ledgerUnplacedProductMassKg)||Number(o?.unplacedMassKg)||Ct(s,`unplacedMassKg`),S=y?.available?Number(y.unplacedMassKg)||0:x,C=Number(y?.placedMassKg)||0,w=Number(y?.mergedMassKg)||0,T=Number(e.ledgerVisibleProductMassKg)||Ct(s,`visibleMassKg`),ee=y?.available?Number(y.gasUnplacedMassKg)||0:Number(e.ledgerUnplacedGasProductMassKg)||0,te=!!y?.available,ne=te?`observed-post-placement-readback`:b?`unobserved-compact-gpu-placement-upper-bound`:`pre-placement-host-summary`,E=Tt(e.gasSpeciesLedger),D=ft(e.strictReactionGate)?{...e.strictReactionGate,blockers:[...e.strictReactionGate.blockers||[]],warnings:[...e.strictReactionGate.warnings||[]],provisionalEnergetics:(e.strictReactionGate.provisionalEnergetics||[]).map(e=>({...e}))}:null,O={schema:ut,status:r?`resident-product-mass-buffer-retained`:`resident-product-mass-summary-only`,source:`reaction-summary-product-events-and-inventory`,productEventBuffer:r?t:null,productEventBufferRetained:r,reactionPlacementRolledBack:e.reactionPlacementRolledBack===!0,reactionPlacementTransactionOutcome:e.reactionPlacementTransactionOutcome??null,productEventBufferByteLength:e.productEventBufferByteLength??0,productEventRowCount:e.productEventRowCount??o?.rowCount??0,productEventActiveEventCount:e.productEventActiveEventCount??o?.activeEventCount??0,productEventStrideFloats:o?.rowStrideFloats??I,productEventStrideBytes:o?.rowStrideBytes??I*Float32Array.BYTES_PER_ELEMENT,productEvents:o?{...o,records:Array.isArray(o.records)?o.records.map(e=>({...e})):[]}:null,productInventory:s?{...s,records:Array.isArray(s.records)?s.records.map(e=>({...e})):[]}:null,productInventorySchema:s?.schema??null,productInventoryCount:e.productInventoryCount??s?.recordCount??0,gasSpeciesLedgerSchema:E?.schema??e.gasSpeciesLedgerSchema??null,gasSpeciesLedger:E,gasSpeciesLedgerCount:E?.recordCount??e.gasSpeciesLedgerCount??0,gasSpeciesReadbackByteLength:e.gasSpeciesReadbackByteLength??0,strictReactionGate:D,strictReactionGateSchema:D?.schema??null,strictReactionGateStatus:D?.status??null,strictForceCouplingAllowed:D?.strictForceCouplingAllowed===!0,productPlacementProvenance:y,productPlacementProvenanceSchema:y?.schema??null,productPlacementProvenanceReadbackByteLength:e.productPlacementProvenanceReadbackByteLength??0,sealedBoxGasProductMoles:Number(e.sealedBoxGasProductMoles)||E?.records?.reduce((e,t)=>e+(Number(t.moles)||0),0)||0,visibleProductMassKg:T,prePlacementVisibleProductMassKg:T,prePlacementUnplacedProductMassKg:x,postPlacementMassAccountingStatus:ne,postPlacementReadbackObserved:te,compactNonSsProductPlacement:b?{...e.compactNonSsProductPlacement,postPlacementReadbackObserved:!1}:null,postPlacementPlacedProductMassKg:te?C:b?null:C,postPlacementMergedProductMassKg:te?w:b?null:w,postPlacementUnplacedProductMassKg:te?S:b?null:S,placedProductMassKg:C,mergedProductMassKg:w,unplacedProductMassKg:S,unplacedGasProductMassKg:ee,consumeMassPolicy:`unplaced-product-mass-only`,visibleMassAlreadyInParticleBuffers:!0,eosCouplingStatus:r?`resident-product-mass-p2g-eos-sidecar-ready`:`resident-product-mass-summary-only-no-eos-buffer`,forceCouplingStatus:r?`resident-product-mass-force-coupling-pending-pressure-solver`:`resident-product-mass-summary-only-no-force-buffer`,destroyResidentProductMassBuffers:v,scientificValidation:!1,chemistryValidation:!1,gasValidation:!1,sphValidation:!1,fullPhysicsValidation:!1};return u?.exactHistoryLayout&&(Object.defineProperty(O,"exactProductHistoryLayout",{value:u.exactHistoryLayout,enumerable:!0}),Object.defineProperty(O,"exactProductHistoryProvenance",{value:u.exactHistoryProvenance,enumerable:!0}),Xe.set(O,{owner:u,layout:u.exactHistoryLayout}),u.exactHandles??=[],u.exactHandles.push(O)),Object.defineProperty(O,"__ulgActiveBorrowCount",{configurable:!1,enumerable:!1,get(){return h},set(e){let t=Math.max(0,Math.trunc(Number(e)||0));if(t>h&&(f||d||u?.requested||u?.completed))throw Error(`Resident product mass retirement has closed consumer admission`);if(u&&(u.activeBorrowCount+=t-h,u.activeBorrowCount===0)){for(let e of u.borrowDrainWaiters)e();u.borrowDrainWaiters.clear()}if(h=t,h===0){for(let e of g)e(!0);g.clear()}}}),r?Se(O,e.productEventDevice):O}function At(e,t=null){if(!(e instanceof Float32Array)||e.length%tt!==0)throw TypeError(`decodeSphReactionProductInventoryValues requires f32 rows aligned to the product inventory layout`);let r=[],i={},a=Array.isArray(t?.productTermMetadata)?t.productTermMetadata:[];for(let t=0;t<e.length;t+=tt){let o=Math.round(e[t+6]??t/tt),s=Math.round(e[t+7]??0),c=a.find(e=>e.productTermIndex===o)||a[o]||null,l=e[t],u=c?.material||String(Math.round(l)),d=e[t+1],f=e[t+2],p=e[t+3],m=e[t+4],h=e[t+5],g=e[t+8],_=e[t+9],v=e[t+10],y=e[t+11],b=e[t+12],x=e[t+13],S=e[t+14],C=e[t+15],w={schema:n,material:u,materialId:l,massKg:d,visibleMassKg:f,unplacedMassKg:p,moles:m,eventCount:h,productTermIndex:o,reactionIndex:c?.reactionIndex??s,routing:bt(g,c?.routing),routingId:g,chargeMol:_,massResidualKg:v,coefficient:c?.coefficient??b,molarMassKgPerMol:c?.molarMassKgPerMol??x,rawMassKg:S,massScale:C,status:y===1?`ready`:`not-ready`,statusCode:y,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1};if(r.push(w),w.status===`ready`&&((w.massKg??0)>0||(w.moles??0)>0)){let e=String(w.material||Math.round(w.materialId)).toLowerCase(),t=i[e]||(i[e]={material:e,materialId:w.materialId,massKg:0,visibleMassKg:0,unplacedMassKg:0,moles:0,eventCount:0,chargeMol:0,massResidualKg:0,rawMassKg:0,routing:w.routing,productTermIndices:[],fullParticleReadbackPerformed:!1});t.massKg+=w.massKg,t.visibleMassKg+=w.visibleMassKg,t.unplacedMassKg+=w.unplacedMassKg,t.moles+=w.moles,t.eventCount+=w.eventCount,t.chargeMol+=w.chargeMol,t.massResidualKg+=w.massResidualKg,t.rawMassKg+=w.rawMassKg,t.productTermIndices.push(w.productTermIndex),t.routing!==w.routing&&(t.routing=`mixed`)}}return{schema:n,status:r.length?`product-inventory-compact-ledger-ready`:`product-inventory-compact-ledger-empty`,records:r,byMaterial:i,recordCount:r.length,materialCount:Object.keys(i).length,rowLayout:[...p],rowStrideFloats:tt,rowStrideBytes:tt*Float32Array.BYTES_PER_ELEMENT,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function jt(e,t=null){if(!(e instanceof Float32Array)||e.length%I!==0)throw TypeError(`decodeSphReactionProductEventValues requires f32 rows aligned to the product event layout`);let n=[],r={},i=Array.isArray(t?.productTermMetadata)?t.productTermMetadata:[],o=0,s=0,c=0,l=0,d=0,f=0,p=0;for(let t=0;t<e.length;t+=I){let u=e[t+18],m=Math.round(e[t+31]??0),h=Math.max(0,Number(e[t+3])||0);if(u!==1&&!(m>0&&h>0))continue;let g=Math.round(e[t+5]??0),_=i.find(e=>e.productTermIndex===g)||i[g]||null,v=e[t+4],y=_?.material||String(Math.round(v)),b=e[t+9],x=e[t+11],S=Math.min(h,Math.max(0,Number(e[t+12])||0)),C=Math.min(Math.max(0,h-S),Math.max(0,Number(e[t+13])||0)),w=Math.max(0,h-S-C),T=S+w,ee=e[t+10],te=u===1,ne=m===8,E={schema:a,material:y,materialId:v,phaseId:x,productTermIndex:g,reactionIndex:Math.round(e[t+6]??_?.reactionIndex??0),sourceParticleIndex:Math.round(e[t+7]??0),partnerParticleIndex:Math.round(e[t+8]??-1),positionM:[e[t],e[t+1],e[t+2]],massKg:h,moles:b,routing:bt(ee,_?.routing),routingId:ee,visibleMassKg:T,placedMassKg:S,mergedMassKg:w,unplacedMassKg:C,coefficient:_?.coefficient??e[t+14],molarMassKgPerMol:_?.molarMassKgPerMol??e[t+15],temperatureK:e[t+16],restDensityKgPerM3:e[t+17],specificInternalEnergyJPerKg:e[t+19],velocityMPerS:[e[t+20],e[t+21],e[t+22]],supportVolumeM3:e[t+23],effectiveBulkModulusPa:e[t+24],shearModulusPa:e[t+25],lameLambdaPa:e[t+26],soundSpeedMPerS:e[t+27],eosModelId:e[t+28],solidFlag:e[t+29],mechanicsStatus:e[t+30],dispositionId:m,disposition:St(m),status:ne?`rejected`:te?`ready`:`consumed`,lifecycle:ne?`rejected`:te?`active`:`consumed`,statusCode:u,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1};n.push(E),te?(o+=h,s+=C):f+=1,ne&&(p+=1),l+=S,d+=w,c+=C;let D=String(E.material||Math.round(E.materialId)).toLowerCase(),O=r[D]||(r[D]={material:D,materialId:E.materialId,massKg:0,moles:0,visibleMassKg:0,placedMassKg:0,mergedMassKg:0,unplacedMassKg:0,eventCount:0,productTermIndices:[],fullParticleReadbackPerformed:!1});O.massKg+=E.massKg,O.moles+=E.moles,O.visibleMassKg+=E.visibleMassKg,O.placedMassKg+=E.placedMassKg,O.mergedMassKg+=E.mergedMassKg,O.unplacedMassKg+=E.unplacedMassKg,O.eventCount+=1,O.productTermIndices.includes(E.productTermIndex)||O.productTermIndices.push(E.productTermIndex)}return{schema:a,status:n.length?`product-event-sparse-storage-ready`:`product-event-sparse-storage-empty`,placementProvenanceDecoded:!0,records:n,byMaterial:r,activeEventCount:n.filter(e=>e.statusCode===1).length,provenanceEventCount:n.length,consumedEventCount:f,rejectedEventCount:p,activeMassKg:o,activeUnplacedMassKg:s,placedMassKg:l,mergedMassKg:d,unplacedMassKg:c,rowCount:e.length/I,materialCount:Object.keys(r).length,rowLayout:[...u],rowStrideFloats:I,rowStrideBytes:I*Float32Array.BYTES_PER_ELEMENT,sparseStorage:!0,renderableProductStorage:!0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function Mt(e,n=null,{readbackMode:r=`compact-product-placement-summary-readback`,readbackCadence:i=`single-step-final`,sourceSummaryCount:a=1}={}){if(!(e instanceof Float32Array)||e.length===0||e.length%nt!==0)throw TypeError(`decodeSphReactionProductPlacementSummaryValues requires f32 rows aligned to the product-placement layout`);let o=e.length/nt,s=Math.max(0,Math.round(Number(n?.productTermCount)||0));if(s>0&&o!==s)throw RangeError(`product-placement summary row count ${o} does not match product term count ${s}`);let l=Array.isArray(n?.productTermMetadata)?n.productTermMetadata:[],u=[],d={},f=e=>Math.max(1e-9,Math.abs(e)*1e-5);for(let n=0;n<e.length;n+=nt){let r=n/nt,i=l.find(e=>e.productTermIndex===r)||l[r]||null,a=e[n+6],o=e[n+7],s=e[n+8],c=e[n+9],p=e[n+10],m=e[n+11],h=e[n+12],g=e[n+13],_=e[n+14],v=e[n+15],y=e[n+16],b=e[n+17],x=e[n+18],S=e[n+19],C=e[n+20],w=e[n+21],T=e[n+22],ee=e[n+23],te=c+p+m+h,ne=Math.max(0,a-o),E=a-ne-o,D=o-te,O=b+x,re=S+C,ie=y-O-re-w,ae=f(y),oe=Math.abs(E)<=.5&&Math.abs(D)<=.5&&Math.abs(ie)<=ae&&g<=h+.5&&T<=w+ae,se=e[n+5],ce=se===1,le=i?.routing===`gas`?1:Math.round(Number(e[n+3])||0),ue=le===1&&a>0,de=!ue||Math.abs(v-a)<=.5,fe=Number(i?.materialId)||Number(e[n])||0,pe=i?.material||String(Math.round(fe)),me={schema:t,material:pe,materialId:fe,productTermIndex:r,reactionIndex:i?.reactionIndex??Math.round(Number(e[n+2])||0),routing:bt(le,i?.routing),routingId:le,phaseId:Number(e[n+4])>0?e[n+4]:i?.targetPhasePolicyId??0,status:ce?_>0||ee>0?`product-placement-term-rejected`:oe?de?`product-placement-term-ready`:`product-placement-term-phase-routing-incomplete`:`product-placement-term-partition-incomplete`:`product-placement-term-not-run`,statusCode:se,shaderReady:ce,partitionComplete:oe,phaseRoutingRequired:ue,phaseRoutingComplete:de,readyProductEventCount:a,directOnlyEventCount:ne,placementCandidateEventCount:o,directPlacedEventCount:s,sparePlacedEventCount:c,placedEventCount:ne+c,captureMergedEventCount:p,fallbackMergedEventCount:m,mergedEventCount:p+m,unplacedEventCount:h,subthresholdEventCount:g,rejectedEventCount:_,phaseRoutedEventCount:v,readyProductMassKg:y,directPlacedMassKg:b,sparePlacedMassKg:x,placedMassKg:O,captureMergedMassKg:S,fallbackMergedMassKg:C,mergedMassKg:re,unplacedMassKg:w,subthresholdMassKg:T,rejectedMassKg:ee,maxSparePlacedEventMassKg:e[n+24],maxMergedEventMassKg:e[n+25],maxPostMergeParticleMassKg:e[n+26],maxUnplacedEventMassKg:e[n+27],maxCaptureDistanceM:e[n+28],maxFallbackDistanceM:e[n+29],maxSparePlacedSupportRadiusM:e[n+30],maxReadyProductEventMassKg:e[n+31],readyEventPartitionResidual:E,candidateEventPartitionResidual:D,massPartitionResidualKg:ie,massToleranceKg:ae,fullParticleReadbackPerformed:!1};u.push(me);let he=String(pe||Math.round(fe)).toLowerCase(),k=d[he]||(d[he]={material:he,materialId:fe,routing:me.routing,productTermIndices:[],readyProductEventCount:0,placementCandidateEventCount:0,directPlacedEventCount:0,sparePlacedEventCount:0,captureMergedEventCount:0,fallbackMergedEventCount:0,unplacedEventCount:0,subthresholdEventCount:0,rejectedEventCount:0,phaseRoutedEventCount:0,readyProductMassKg:0,directPlacedMassKg:0,sparePlacedMassKg:0,placedMassKg:0,captureMergedMassKg:0,fallbackMergedMassKg:0,mergedMassKg:0,unplacedMassKg:0,subthresholdMassKg:0,rejectedMassKg:0,fullParticleReadbackPerformed:!1});for(let e of[`readyProductEventCount`,`placementCandidateEventCount`,`directPlacedEventCount`,`sparePlacedEventCount`,`captureMergedEventCount`,`fallbackMergedEventCount`,`unplacedEventCount`,`subthresholdEventCount`,`rejectedEventCount`,`phaseRoutedEventCount`,`readyProductMassKg`,`directPlacedMassKg`,`sparePlacedMassKg`,`placedMassKg`,`captureMergedMassKg`,`fallbackMergedMassKg`,`mergedMassKg`,`unplacedMassKg`,`subthresholdMassKg`,`rejectedMassKg`])k[e]+=Number(me[e])||0;k.productTermIndices.push(r),k.routing!==me.routing&&(k.routing=`mixed`)}let p=(e,t)=>e.reduce((e,n)=>e+(Number(n[t])||0),0),m=(e,t)=>e.reduce((e,n)=>Math.max(e,Number(n[t])||0),0),h=e=>{let t=new Map;for(let n of e){let e=Number(n?.reactionIndex),r=Number.isFinite(e)?`reaction:${Math.round(e)}`:`reaction:unknown`;t.set(r,Math.max(t.get(r)??0,Number(n?.placedEventCount)||0))}return[...t.values()].reduce((e,t)=>e+t,0)},g=u.filter(e=>Math.round(e.routingId)===1),_=(e,t=``)=>{let n=e=>t?`${t}${e[0].toUpperCase()}${e.slice(1)}`:e;return{[n(`readyProductEventCount`)]:p(e,`readyProductEventCount`),[n(`placementCandidateEventCount`)]:p(e,`placementCandidateEventCount`),[n(`directPlacedEventCount`)]:p(e,`directPlacedEventCount`),[n(`sparePlacedEventCount`)]:p(e,`sparePlacedEventCount`),[n(`captureMergedEventCount`)]:p(e,`captureMergedEventCount`),[n(`fallbackMergedEventCount`)]:p(e,`fallbackMergedEventCount`),[n(`mergedEventCount`)]:p(e,`mergedEventCount`),[n(`unplacedEventCount`)]:p(e,`unplacedEventCount`),[n(`subthresholdEventCount`)]:p(e,`subthresholdEventCount`),[n(`rejectedEventCount`)]:p(e,`rejectedEventCount`),[n(`phaseRoutedEventCount`)]:p(e,`phaseRoutedEventCount`),[n(`readyProductMassKg`)]:p(e,`readyProductMassKg`),[n(`directPlacedMassKg`)]:p(e,`directPlacedMassKg`),[n(`sparePlacedMassKg`)]:p(e,`sparePlacedMassKg`),[n(`placedMassKg`)]:p(e,`placedMassKg`),[n(`captureMergedMassKg`)]:p(e,`captureMergedMassKg`),[n(`fallbackMergedMassKg`)]:p(e,`fallbackMergedMassKg`),[n(`mergedMassKg`)]:p(e,`mergedMassKg`),[n(`unplacedMassKg`)]:p(e,`unplacedMassKg`),[n(`subthresholdMassKg`)]:p(e,`subthresholdMassKg`),[n(`rejectedMassKg`)]:p(e,`rejectedMassKg`)}},v=_(u),y=_(g,`gas`),b=p(u,`massPartitionResidualKg`),x=f(v.readyProductMassKg),S=v.rejectedEventCount>0||v.rejectedMassKg>x,C=u.length>0&&u.every(e=>e.shaderReady),w=u.every(e=>e.partitionComplete)&&Math.abs(b)<=x,T=u.every(e=>e.phaseRoutingComplete),ee=C;return{schema:t,status:ee?S?`product-placement-provenance-rejected`:w?T?`product-placement-provenance-ready`:`product-placement-provenance-phase-routing-incomplete`:`product-placement-provenance-partition-incomplete`:`product-placement-provenance-not-run`,available:ee,shaderReady:C,partitionComplete:w,phaseRoutingComplete:T,rejected:S,records:u,byMaterial:d,recordCount:u.length,materialCount:Object.keys(d).length,productTermCount:u.length,...v,...y,placementCandidateEventCount:v.placementCandidateEventCount,placedEventCount:p(u,`placedEventCount`),placedReactionEventCount:h(u),mergedEventCount:v.mergedEventCount,unplacedEventCount:v.unplacedEventCount,rejectedEventCount:v.rejectedEventCount,readyProductMassKg:v.readyProductMassKg,placedMassKg:v.placedMassKg,mergedMassKg:v.mergedMassKg,unplacedMassKg:v.unplacedMassKg,rejectedMassKg:v.rejectedMassKg,gasPlacementCandidateEventCount:y.gasPlacementCandidateEventCount,gasPlacedEventCount:p(g,`placedEventCount`),gasPlacedReactionEventCount:h(g),gasMergedEventCount:y.gasMergedEventCount,gasUnplacedEventCount:y.gasUnplacedEventCount,gasRejectedEventCount:y.gasRejectedEventCount,gasReadyProductMassKg:y.gasReadyProductMassKg,gasPlacedMassKg:y.gasPlacedMassKg,gasMergedMassKg:y.gasMergedMassKg,gasUnplacedMassKg:y.gasUnplacedMassKg,gasRejectedMassKg:y.gasRejectedMassKg,condensedPlacedMassKg:Math.max(0,v.placedMassKg-y.gasPlacedMassKg),condensedMergedMassKg:Math.max(0,v.mergedMassKg-y.gasMergedMassKg),condensedUnplacedMassKg:Math.max(0,v.unplacedMassKg-y.gasUnplacedMassKg),maxSparePlacedEventMassKg:m(u,`maxSparePlacedEventMassKg`),maxMergedEventMassKg:m(u,`maxMergedEventMassKg`),maxPostMergeParticleMassKg:m(u,`maxPostMergeParticleMassKg`),maxUnplacedEventMassKg:m(u,`maxUnplacedEventMassKg`),maxCaptureDistanceM:m(u,`maxCaptureDistanceM`),maxFallbackDistanceM:m(u,`maxFallbackDistanceM`),maxSparePlacedSupportRadiusM:m(u,`maxSparePlacedSupportRadiusM`),maxReadyProductEventMassKg:m(u,`maxReadyProductEventMassKg`),massPartitionResidualKg:b,massToleranceKg:x,sourceSummaryCount:a,readbackMode:r,readbackCadence:i,rowLayout:[...c],rowStrideFloats:nt,rowStrideBytes:nt*Float32Array.BYTES_PER_ELEMENT,readbackFloatCount:e.length,readbackByteLength:e.byteLength,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,sphValidation:!1,fullPhysicsValidation:!1}}function Nt(e,t=null){if(!(e instanceof Float32Array)||e.length%rt!==0)throw TypeError(`decodeSphReactionAtomResidualValues requires f32 rows aligned to the atom residual layout`);let n=[],r={},a=Array.isArray(t?.atomTermMetadata)?t.atomTermMetadata:[],s=0,c=0,l=0;for(let t=0;t<e.length;t+=rt){let o=t/rt,u=a[o]||null,d=Math.round(e[t]??0),f=Math.round(e[t+1]??u?.atomicNumberZ??0),p=e[t+2],m=e[t+3],h=e[t+4],g=e[t+5],_=Math.round(e[t+6]??u?.termIndex??0),v=e[t+7],y=v===1?`ready`:`not-ready`,b={schema:i,reactionIndex:u?.reactionIndex??d,atomTermIndex:o,termKind:u?.termKind??(Math.round(g)===2?`product`:`reactant`),termKindId:g,termIndex:_,atomicNumberZ:f,atomResidualMol:p,chargeResidualMol:m,eventCount:h,atomsPerFormula:u?.atomsPerFormula??null,coefficient:u?.coefficient??null,material:u?.material??null,formula:u?.formula??null,status:y,statusCode:v,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1};if(n.push(b),y===`ready`){if(f>0){let e=String(f);r[e]=(r[e]||0)+p,Math.abs(r[e])<1e-10&&(r[e]=0)}s+=m,c=Math.max(c,h)}else l+=1}let u=Object.values(r).reduce((e,t)=>Math.max(e,Math.abs(Number(t)||0)),0);return Math.abs(s)<1e-10&&(s=0),{schema:i,status:n.length?`atom-residual-compact-ledger-ready`:`atom-residual-compact-ledger-empty`,records:n,atomResidualMolByZ:r,maxAbsAtomResidualMol:u,chargeResidualMol:s,readyEventCount:c,problemRowCount:l,recordCount:n.length,rowLayout:[...o],rowStrideFloats:rt,rowStrideBytes:rt*Float32Array.BYTES_PER_ELEMENT,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function Pt({compactSummary:e=null,atomResidualSummary:t=null,reactionTable:n=null,atomResidualToleranceMol:r=1e-6,chargeResidualToleranceMol:i=1e-6}={}){let a=[],o=[],s=Array.isArray(n?.metadata)?n.metadata:[],c=s.map((e,t)=>({reactionIndex:t,status:e?.stoichiometry?.provisionalEnergeticsStatus||null,energyModel:e?.energyModel||null,equation:e?.stoichiometry?.equation||null})).filter(e=>e.status);c.length>0&&a.push(`provisional-energetics-not-strict`),s.filter(e=>e?.stoichiometry&&e.stoichiometry?.atomBalance?.balanced!==!0).length>0&&a.push(`reaction-table-atom-balance-not-proven`);let l=Math.abs(Number(t?.maxAbsAtomResidualMol)||0),u=Math.abs(Number(t?.chargeResidualMol)||0);(t?.recordCount??0)>0&&l>r&&a.push(`atom-residual-out-of-tolerance`),(t?.recordCount??0)>0&&u>i&&a.push(`charge-residual-out-of-tolerance`),(n?.atomTermCount??0)>0&&(t?.recordCount??0)===0&&a.push(`atom-residual-ledger-missing`);let d=Number(e?.ledgerMassResidualKg)||0;return Math.abs(d)>0&&o.push(`product-raw-mass-scaled-to-consumed-reactant-mass`),{schema:lt,status:a.length?`strict-reaction-gate-blocked`:`strict-reaction-gate-pass`,blockers:a,warnings:o,reactionCount:n?.reactionCount??e?.reactionCount??0,atomResidualRowCount:t?.recordCount??0,maxAbsAtomResidualMol:l,atomResidualToleranceMol:r,chargeResidualMol:u,chargeResidualToleranceMol:i,productMassScalingResidualKg:d,provisionalEnergetics:c,strictForceCouplingAllowed:a.length===0,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}}function V(e){return typeof e==`number`&&Number.isSafeInteger(e)&&e>=0&&e<=4294967295?e>>>0:null}function H(e,t){if(typeof e!=`number`)return!1;let n=Math.fround(e);return Number.isFinite(n)&&Object.is(n,t)}function Ft(e=null){let t=0,n=V(e?.reactionCount),r=V(e?.atomTermCount),i=V(e?.reactantTermCount),a=V(e?.productTermCount);(e?.schema!==`peercompute.ulg.sph-gpu-reaction-table.v1`||n===null||r===null||i===null||a===null||n>=16777216||r>=16777216||i>=16777216||a>=16777216||n===0!=(r===0))&&(t|=C.STATIC_INPUT_INVALID);let o=Array.isArray(e?.metadata)?e.metadata:[];n!==null&&o.length!==n&&(t|=C.STATIC_INPUT_INVALID);let s=[],c=0,l=0;for(let e=0;e<o.length;e+=1){let n=o[e],r=n?.stoichiometry;r?.provisionalEnergeticsStatus&&(t|=C.PROVISIONAL_ENERGETICS),r?.atomBalance?.balanced!==!0&&(t|=C.ATOM_BALANCE_UNPROVEN),r?.chargeBalance?.balanced!==!0&&(t|=C.CHARGE_BALANCE_UNPROVEN);let u=V(n?.reactantTermOffset),d=V(n?.reactantTermCount),f=V(n?.productTermOffset),p=V(n?.productTermCount);if(!(u!==null&&d!==null&&f!==null&&p!==null&&u===c&&f===l&&u+d<=i&&f+p<=a)){t|=C.STATIC_INPUT_INVALID,s.push(null);continue}s.push(Object.freeze({reactantOffset:u,reactantCount:d,productOffset:f,productCount:p})),c+=d,l+=p}(c!==i||l!==a)&&(t|=C.STATIC_INPUT_INVALID);let u=e?.atomTermRecords,d=Array.isArray(e?.atomTermMetadata)?e.atomTermMetadata:[];if(r===null||!(u instanceof Float32Array)||u.length!==r*it||d.length!==r||e?.atomTermStrideFloats!==it||!Array.isArray(e?.atomTermLayout)||e.atomTermLayout.length!==m.length||e.atomTermLayout.some((e,t)=>e!==m[t]))t|=C.STATIC_INPUT_INVALID;else{let e=-1,i=new Set,a=new Set,o=new Set;for(let c=0;c<r;c+=1){let r=c*it,l=u.subarray(r,r+it),f=d[c],[p,m,h,g,_,v,y,b]=l,x=Number.isInteger(p)?s[p]:null,S=m===1?x?.reactantOffset:m===2?x?.productOffset:null,w=m===1?x?.reactantCount:m===2?x?.productCount:null,T=`${p}:${m}:${h}:${g}`;if(!(Array.from(l).every(Number.isFinite)&&Number.isInteger(p)&&!Object.is(p,-0)&&p>=0&&p<n&&p<16777216&&(m===1||m===2)&&Number.isInteger(h)&&!Object.is(h,-0)&&h>=0&&h<16777216&&S!=null&&w!=null&&h>=S&&h<S+w&&Number.isInteger(g)&&g>=1&&g<=118&&_>0&&v>0&&b===1&&p>=e&&Object.is(f?.atomTermIndex,c)&&Object.is(f?.reactionIndex,p)&&Object.is(f?.termKindId,m)&&Object.is(f?.termIndex,h)&&Object.is(f?.atomicNumberZ,g)&&f.atomsPerFormula>0&&H(f?.atomsPerFormula,_)&&f.coefficient>0&&H(f?.coefficient,v)&&H(f?.charge,y)&&f?.termKind===(m===1?`reactant`:`product`)&&Object.is(f?.status,b))||a.has(T)){t|=C.STATIC_INPUT_INVALID;continue}a.add(T),o.add(`${p}:${m}:${h}`),e=p,i.add(p)}i.size!==n&&(t|=C.STATIC_INPUT_INVALID);for(let e=0;e<s.length;e+=1){let n=s[e];if(n){for(let r=n.reactantOffset;r<n.reactantOffset+n.reactantCount;r+=1)o.has(`${e}:1:${r}`)||(t|=C.STATIC_INPUT_INVALID);for(let r=n.productOffset;r<n.productOffset+n.productCount;r+=1)o.has(`${e}:2:${r}`)||(t|=C.STATIC_INPUT_INVALID)}}}return t>>>0}function It(e){let t=e===2;if(e!==1&&!t){let t=TypeError(`reaction-product placement classification does not support directory ABI version ${e}`);throw t.code=`ERR_SPH_REACTION_PRODUCT_PLACEMENT_CLASSIFICATION_UNSUPPORTED_DIRECTORY_ABI`,t}return Object.freeze({directoryAbiVersion:e,cacheKeySuffix:`directory-v${e}`,shaderCode:t?Ke:M})}function Lt(e){let t=e?.directoryAbiVersion,n=e?.authentication?.directoryAbiVersion,r=e?.generation?.execution?.abiVersion,i=It(t);if(n!==t||r!==t||e.expectationBufferByteLength!==e.authentication?.expectationUniformBytes||e.authentication?.expectationData?.byteLength!==e.expectationBufferByteLength){let e=TypeError(`reaction-product placement classification directory/expectation ABI identity mismatch`);throw e.code=`ERR_SPH_REACTION_PRODUCT_PLACEMENT_CLASSIFICATION_DIRECTORY_ABI_MISMATCH`,e}return i}function Rt({directoryAbiVersion:e=2,sharedAllocation:t=!1}={}){let n=It(e),r=({cacheKey:e,label:t,code:n,entryPoint:r,bindings:i})=>Object.freeze({cacheKey:e,label:t,code:n,entryPoint:r,bindings:i}),i=[j(0,`read-only-storage`),j(1,`storage`),j(2,`storage`),j(3,`uniform`),j(4,`storage`),j(5,`storage`),j(6,`storage`),j(7,`storage`)],a=[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`uniform`),j(4,`storage`),j(5,`storage`),j(6,`storage`)],o=[j(0,`read-only-storage`),j(2,`read-only-storage`),j(3,`uniform`),j(6,`read-only-storage`),j(7,`read-only-storage`),j(8,`uniform`),j(9,`read-only-storage`),j(10,`storage`),j(11,`read-only-storage`),j(12,`storage`)],s=[j(0,`read-only-storage`),j(1,`storage`),j(2,`storage`),j(3,`uniform`),j(4,`storage`)];return Object.freeze({schema:`peercompute.ulg.sph-reaction-canonical-summary-pipeline-descriptors.v0`,directoryAbiVersion:e,productEvent:r({cacheKey:t?`ulg-sph-reaction-product-event-paired-v1`:`ulg-sph-reaction-product-event-v2-current-volume`,label:`ulg-sph-reaction-product-event`,code:t?E({sharedAllocation:t}):h,entryPoint:`main`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`read-only-storage`),j(4,`read-only-storage`),j(5,`read-only-storage`),j(6,`storage`),j(7,`uniform`),j(8,`read-only-storage`),...t?[j(9,`read-only-storage`)]:[]]}),compactCount:r({cacheKey:`ulg-sph-reaction-product-event-placement-compact-count-v3`,label:`ulg-sph-reaction-product-event-placement-compact-count`,code:w,entryPoint:`count_placement_rows`,bindings:i}),compactScan:r({cacheKey:`ulg-sph-reaction-product-event-placement-compact-scan-v3`,label:`ulg-sph-reaction-product-event-placement-compact-scan`,code:w,entryPoint:`scan_placement_row_groups`,bindings:i}),compactScatter:r({cacheKey:`ulg-sph-reaction-product-event-placement-compact-scatter-v3`,label:`ulg-sph-reaction-product-event-placement-compact-scatter`,code:w,entryPoint:`scatter_placement_rows`,bindings:i}),placementEnvelopeReduce:r({cacheKey:`ulg-sph-reaction-product-placement-spatial-envelope-reduce-v4`,label:`ulg-sph-reaction-product-placement-spatial-envelope-reduce`,code:ae,entryPoint:`reduce_placement_spatial_envelope`,bindings:a}),placementEnvelopeFinalize:r({cacheKey:`ulg-sph-reaction-product-placement-spatial-envelope-finalize-v4`,label:`ulg-sph-reaction-product-placement-spatial-envelope-finalize`,code:ae,entryPoint:`finalize_placement_spatial_envelope`,bindings:a}),placementClassification:r({cacheKey:`ulg-sph-reaction-product-placement-spatial-classification-v4-`+n.cacheKeySuffix,label:`ulg-sph-reaction-product-placement-spatial-classification-`+n.cacheKeySuffix,code:n.shaderCode,entryPoint:`classify_product_events`,bindings:o}),spareParticleMark:r({cacheKey:`ulg-sph-reaction-product-placement-spare-particle-mark-v1`,label:`ulg-sph-reaction-product-placement-spare-particle-mark`,code:Je,entryPoint:`mark_spare_particles`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`storage`),j(3,`storage`),j(4,`uniform`),j(5,`storage`)]}),spareParticleScan:r({cacheKey:`ulg-sph-reaction-product-placement-spare-particle-scan-v1`,label:`ulg-sph-reaction-product-placement-spare-particle-scan`,code:P,entryPoint:`scan_spare_groups`,bindings:s}),spareScatter:r({cacheKey:`ulg-sph-reaction-product-placement-spare-scatter-v1`,label:`ulg-sph-reaction-product-placement-spare-scatter`,code:Ye,entryPoint:`scatter_spare_particles`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`storage`),j(3,`uniform`),j(4,`storage`)]}),spareEventMark:r({cacheKey:`ulg-sph-reaction-product-placement-spare-event-mark-v1`,label:`ulg-sph-reaction-product-placement-spare-event-mark`,code:N,entryPoint:`mark_spare_events`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`storage`),j(4,`storage`),j(5,`uniform`),j(6,`storage`)]}),spareEventScan:r({cacheKey:`ulg-sph-reaction-product-placement-spare-event-scan-v1`,label:`ulg-sph-reaction-product-placement-spare-event-scan`,code:P,entryPoint:`scan_spare_groups`,bindings:s}),spareAssign:r({cacheKey:`ulg-sph-reaction-product-placement-spare-assign-v1`,label:`ulg-sph-reaction-product-placement-spare-assign`,code:F,entryPoint:`assign_spare_events`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`read-only-storage`),j(4,`storage`),j(5,`uniform`),j(6,`storage`)]})})}function zt({directoryAbiVersions:e=[1,2]}={}){let t=new Map;for(let n of e)for(let e of[!1,!0]){let r=Rt({directoryAbiVersion:n,sharedAllocation:e});for(let[e,n]of Object.entries(r)){if(e===`schema`||e===`directoryAbiVersion`||!n?.cacheKey)continue;let r=JSON.stringify([n.cacheKey,n.label,n.entryPoint,n.bindings]);t.has(r)||t.set(r,n)}}return[...t.values()]}var Bt,Vt;async function Ht({ledgerReconcile:o=null,device:c,sphParticleState:f,reactionTable:p,sourceStateBuffer:m=null,sourceThermoBuffer:h=null,sourceMechanicsBuffer:v=null,nextStateBuffer:x=null,nextThermoBuffer:C=null,nextMechanicsBuffer:T=null,reactionRecordBuffer:E=null,proposalBuffer:D=null,pairAllocationCapture:ae=null,boxDimsM:se=null,dtSeconds:ce=0,readProductEvents:ue=!1,retainProductEventBuffer:_e=!1,productPlacementAccumulatorBuffer:be=null,readProductPlacementSummary:Se=null,productPlacementReadbackCadence:we=`single-step-final`,productPlacementSourceSummaryCount:Te=1,readCompactSummary:De=null,readGasSpeciesSummary:Oe=null,readProductInventory:ke=null,readAtomResidual:Ae=null,gpuTimestampRecorder:Ge=null,canonicalReactionProductPlacementAuthority:M=null,reactionWarmArenaLease:Ke=null,requestQueueOrderedProductEventCleanupClaim:qe=!1,queueOrderedProducerClaims:Je=[]}={}){let N=Ee({scope:`sph-reaction-gpu-summary`});if((await(Bt??=e(()=>import(`./sphReactionEnergyAuthority-CG2Pe0M6.js`),[],import.meta.url))).assertSphReactionEnergyAuthority(p),!c?.createBuffer||!c.queue?.writeBuffer)throw TypeError(`runSphReactionSummaryWebGpu requires a WebGPU-like device with queue.writeBuffer`);if(R({sphParticleState:f,reactionTable:p}),!m||!h||!x||!C)throw TypeError(`SPH reaction summary requires retained source and output state/thermo buffers`);let P=f.particleCount,Ye=M?Ue(M,{device:c}):null,F=ae!==null;if(Ye){let e=Ye.validate().source,t=M.placementSourceFamily;if(F||e.reactionTable!==p||!Object.is(e.source.dtSeconds,ce)||e.source.particleCount!==P||m!==t.transactionRollbackStateBuffer||h!==t.transactionRollbackThermoBuffer||v!==t.transactionRollbackMechanicsBuffer||x!==t.placedDestinationStateBuffer||C!==t.placedDestinationThermoBuffer||T!==t.placedDestinationMechanicsBuffer)throw TypeError(`Exact reaction summary requires its original allocation, timestep and placement tuple`)}if(p.energyAuthority&&!F&&!Ye)throw TypeError(`Physical reaction summaries require the genuine pair allocation`);let Xe=F?(await(Vt??=e(()=>import(`./sphReactionGpuKernel-Dq_t7naf.js`),[],import.meta.url))).resolveSphReactionPairAllocationCapture(ae,{device:c,reactionTable:p,proposalBuffer:D,dtSeconds:ce,particleCount:P,sourceStateBuffer:m,sourceThermoBuffer:h,sourceMechanicsBuffer:v,nextStateBuffer:x,nextThermoBuffer:C,nextMechanicsBuffer:T}):null,Ze=F?[j(9,`read-only-storage`)]:[],Qe=F?[{binding:9,resource:{buffer:Xe}}]:[],it=Array.isArray(Je)?Je:[],ut=Math.max(1,Math.ceil(P/at)),dt=$e*Float32Array.BYTES_PER_ELEMENT,ft=ut*dt,bt=Math.max(0,p.productTermCount??0),xt=Math.max(0,p.gasProductCount??0),St=xt,Ct=St*et*Float32Array.BYTES_PER_ELEMENT,wt=bt,Tt=wt*tt*Float32Array.BYTES_PER_ELEMENT,z=Ye?.eventCapacity??Math.max(0,P*(p.productTermCount??0)),B=z>0&&(ue||_e||M!=null);if(B&&!v)throw TypeError(`SPH reaction product events require the retained source mechanics buffer for authenticated support-volume routing`);let Ot=Math.max(1,Math.ceil(Math.max(1,z)/at)),kt=Math.max(1,Math.ceil(Math.max(1,P)/at)),V=z*I*Float32Array.BYTES_PER_ELEMENT,H=bt*nt*Float32Array.BYTES_PER_ELEMENT,Ft=Math.max(0,p.atomTermCount??0),It=Ft*rt*Float32Array.BYTES_PER_ELEMENT,zt=!Ke,Ht=e=>e==null?zt:e!==!1,Ut=Ht(De),Wt=Ht(Oe),Gt=Ht(ke),Kt=Ht(Ae),qt=wt>0&&Gt,Jt=St>0&&Wt,Yt=Ft>0&&Kt;if(Ye&&(Ut||qt||Jt||Yt))throw TypeError(`exact placement diagnostic summaries require genuine exact packet consumers`);let U=B&&!!T&&H>0,Xt=U&&Ht(Se),Zt=M!=null,W=Zt?Fe(M,{device:c,generation:M.generation,particleCount:P,productEventCapacity:z,sourceStateBuffer:m,sourceThermoBuffer:h,sourceMechanicsBuffer:v,placedDestinationStateBuffer:x,placedDestinationThermoBuffer:C,placedDestinationMechanicsBuffer:T}):null,G=W?.admitted===!0;if(Zt&&(!G||!U))throw TypeError(`canonical product placement requires its branded fresh source authority and complete placed destination family`);if(Ke&&!G)throw TypeError(`reaction warm arena summary execution requires canonical product placement`);if(U&&!G){let e=TypeError(`product placement requires the canonical Schroeder spatial placement authority`);throw e.code=`ERR_SPH_REACTION_PRODUCT_PLACEMENT_AUTHORITY_REQUIRED`,e.readbackTelemetry=N.snapshot(),e}let Qt=!!(G&&(Ut||Jt||qt||Yt||B&&ue===!0||Xt)),$t=G?Lt(W):null,K=$t?Rt({directoryAbiVersion:$t.directoryAbiVersion,sharedAllocation:F}):null,en=(Ke?je(Ke,{device:c,particleCapacity:P,productEventCapacity:z,productTermCapacity:bt}):null)?.buffers??null;Ye&&await He({device:c,authority:M});let tn=G?ze({device:c,authority:M,particleCapacity:P,eventCapacity:z,productTermCapacity:bt,eventStrideVec4:I/4,diagnosticReadbackRequested:Qt}):null,q=(tn?.arena??null)?.buffers??null,nn=null,rn=null,an=!1;try{let e=[0,1,2].map(e=>{let t=Number(se?.[e]??f?.boxDimsM?.[e]);return Number.isFinite(t)&&t>0?t:0}),ae=e.every(e=>e>0),Se=!!be;if(Se&&!Ce(be,c))throw TypeError(`product placement accumulator belongs to a different WebGPU device`);if(Se&&Number.isFinite(Number(be?.size))&&Number(be.size)<H)throw RangeError(`product placement accumulator is smaller than the per-product-term ABI requires`);let Ee=!!E,De=E||gt(c,`ulg-sph-reaction-summary-records`,p.combinedRecords||new Float32Array([...p.records||[],...p.productPhaseRecords||[],...p.reactionHeaders||[],...p.reactantTermRecords||[],...p.productTermRecords||[],...p.gasProductRecords||[],...p.atomTermRecords||[]])),Oe=!!D,ke=D||gt(c,`ulg-sph-reaction-summary-proposals-empty`,new Float32Array(Math.max(1,P*4))),Ae=Ut?c.createBuffer({label:`ulg-sph-reaction-summary-partials`,size:Math.max(4,ft),usage:L.STORAGE}):null,je=Ut?c.createBuffer({label:`ulg-sph-reaction-summary-out`,size:dt,usage:L.STORAGE|L.COPY_SRC}):null,Fe=Ut?c.createBuffer({label:`ulg-sph-reaction-summary-readback`,size:dt,usage:L.MAP_READ|L.COPY_DST}):null,Re=Jt?c.createBuffer({label:`ulg-sph-reaction-gas-species-summary-out`,size:Math.max(4,Ct),usage:L.STORAGE|L.COPY_SRC}):null,ze=Jt?c.createBuffer({label:`ulg-sph-reaction-gas-species-summary-readback`,size:Math.max(4,Ct),usage:L.MAP_READ|L.COPY_DST}):null,He=qt?c.createBuffer({label:`ulg-sph-reaction-product-inventory-out`,size:Math.max(4,Tt),usage:L.STORAGE|L.COPY_SRC}):null,Ue=qt?c.createBuffer({label:`ulg-sph-reaction-product-inventory-readback`,size:Math.max(4,Tt),usage:L.MAP_READ|L.COPY_DST}):null,Ke=!Ut&&!ue&&typeof globalThis.GPUDevice==`function`&&c instanceof globalThis.GPUDevice,Je=(e,t,n)=>xe(ve(ge(c,{bucketKey:e,label:e,size:t,usage:n}),c,{bucketKey:e,size:t,usage:n}),c),Xe=L.STORAGE|L.COPY_SRC|L.COPY_DST,R=B?en?.productEvent||(Ke?Je(`ulg-sph-reaction-product-event-out`,Math.max(4,V),Xe):xe(c.createBuffer({label:`ulg-sph-reaction-product-event-out`,size:Math.max(4,V),usage:Xe}),c)):null,Lt=U?q?.denseEmission||c.createBuffer({label:`ulg-sph-reaction-product-event-dense-emission-scratch`,size:Math.max(4,V),usage:L.STORAGE}):R,zt=U?q?.compactCount||c.createBuffer({label:`ulg-sph-reaction-product-event-placement-compact-count`,size:4,usage:L.STORAGE|L.COPY_DST}):null,Bt=U?q?.compactParams||c.createBuffer({label:`ulg-sph-reaction-product-event-placement-compact-params`,size:16,usage:L.UNIFORM|L.COPY_DST}):null,Vt=G?q.compactLocalPrefix:null,Ht=G?q.compactGroupCount:null,Wt=G?q.compactGroupOffset:null,Gt=U?q?.decisions||xe(c.createBuffer({label:`ulg-sph-reaction-product-event-placement-decisions`,size:Math.max(16,z*4*Float32Array.BYTES_PER_ELEMENT),usage:L.STORAGE}),c):null,Kt=U?q?.control||xe(c.createBuffer({label:`ulg-sph-reaction-product-event-placement-control`,size:32,usage:L.STORAGE}),c):null,Zt=G?q.envelopePartials:null,$t=G?q.spareParticlePrefix:null,on=G?q.spareParticleGroupCount:null,sn=G?q.spareParticleGroupOffset:null,cn=G?q.spareEventPrefix:null,ln=G?q.spareEventGroupCount:null,un=G?q.spareEventGroupOffset:null,dn=G?q.spareSlots:null,fn=G?q.spareControl:null,pn=G?q.spareParticleScanParams:null,mn=G?q.spareEventScanParams:null,J=U?G?W.completionReceiptBuffer:xe(c.createBuffer({label:`ulg-sph-reaction-product-event-placement-local-completion-receipt`,size:y,usage:L.STORAGE|L.COPY_DST}),c):null,hn=Qt?q.completionReadback:null;J&&!G&&c.queue.writeBuffer(J,0,new Uint32Array(y/4)),Bt&&c.queue.writeBuffer(Bt,0,new Uint32Array([z,I/4,Ot,0])),fn&&c.queue.writeBuffer(fn,0,new Uint32Array(4)),pn&&c.queue.writeBuffer(pn,0,new Uint32Array([kt,0,P,0])),mn&&c.queue.writeBuffer(mn,0,new Uint32Array([Ot,1,z,0]));let gn=G?W.directoryBuffer:null,_n=G?W.expectationBuffer:null,vn=G?W.frozenSourceStateBuffer:m,yn=G?W.directoryPositionAuthorityStateBuffer:vn,bn=G?W.frozenSourceThermoBuffer:h,xn=!1,Sn=null,Cn=B&&ue?c.createBuffer({label:`ulg-sph-reaction-product-event-readback`,size:Math.max(4,V),usage:L.MAP_READ|L.COPY_DST}):null,wn=L.STORAGE|L.COPY_SRC|L.COPY_DST,Tn=U?be||en?.productPlacementSummary||(Ke?Je(`ulg-sph-reaction-product-placement-accumulator`,Math.max(4,H),wn):xe(c.createBuffer({label:`ulg-sph-reaction-product-placement-accumulator`,size:Math.max(4,H),usage:wn}),c)):null;Tn&&!Se&&c.queue.writeBuffer(Tn,0,new Uint8Array(H));let En=Xt?c.createBuffer({label:`ulg-sph-reaction-product-placement-readback`,size:Math.max(4,H),usage:L.MAP_READ|L.COPY_DST}):null,Dn=Yt?c.createBuffer({label:`ulg-sph-reaction-atom-residual-out`,size:Math.max(4,It),usage:L.STORAGE|L.COPY_SRC}):null,On=Yt?c.createBuffer({label:`ulg-sph-reaction-atom-residual-readback`,size:Math.max(4,It),usage:L.MAP_READ|L.COPY_DST}):null,kn=L.UNIFORM|L.COPY_DST,An=en?.summaryParams||(Ke?Je(`ulg-sph-reaction-summary-params`,48,kn):c.createBuffer({label:`ulg-sph-reaction-summary-params`,size:48,usage:kn})),jn=!1,Mn=null,Nn=null,Pn=null,Fn=null,In=0,Ln=!1,Rn={},zn=e=>{Pn=e;let t=Et.get(e.destroyProductEventBuffer);return t&&(t.output=e,t.update=()=>Object.assign(e,N.snapshot(),{productEventBufferDestroyed:t.storageDestroyed,productEventCleanupHostQueueFenceCount:t.fenceCount,productEventCleanupStatus:t.status,productEventCleanupMethod:t.method,productEventBufferCleanupReceipt:t.receipt,productEventBufferQueueCompletionMethod:t.method}),t.recordFence=()=>N.recordDeferredCleanupHostQueueFence(1,`reaction-summary-product-event-cleanup`),qe===!0&&!t.delegatedToArena&&(t.claim=fe(ct,c,{producerOutput:e,cleanup:t.cleanup}),Object.defineProperty(e,"productEventQueueOrderedCleanupClaim",{value:t.claim,enumerable:!1})),t.update()),Nn&&Object.defineProperty(e,"queueOrderedFinalConsumerCapability",{value:Nn,enumerable:!1}),e},Bn=!1,Vn=null,Hn=new Set([...Object.values(q??{}),...Object.values(en??{})].filter(Boolean)),Un=new Set,Y=e=>{!e||Un.has(e)||(me(e,{allowPool:Ln}),Un.add(e))},X=e=>{e&&!Hn.has(e)&&Y(e)},Wn=()=>{Bn||=(X(Vn),Ee||Y(De),Oe||Y(ke),Y(Ae),Y(je),Y(Fe),Y(Re),Y(ze),Y(He),Y(Ue),Lt!==R&&X(Lt),X(zt),X(Bt),X(Vt),X(Ht),X(Wt),X(Gt),X(Kt),X(Zt),X($t),X(on),X(sn),X(cn),X(ln),X(un),X(dn),X(fn),X(pn),X(mn),G||Y(J),X(hn),!xn&&R!==en?.productEvent&&Y(R),Y(Cn),!Se&&Tn!==en?.productPlacementSummary&&Y(Tn),Y(En),Y(Dn),Y(On),An!==en?.summaryParams&&Y(An),!0)},Gn=(e=`reaction-summary-local-buffer-cleanup`)=>(Fn||(Fn=ye(c,Wn,{onQueueFenceRequested(){In++,N.recordDeferredCleanupHostQueueFence(1,e),Pn&&Object.assign(Pn,N.snapshot(),{localBufferCleanupHostQueueFenceCount:In,localBufferCleanupMethod:`gpu-queue-on-submitted-work-done`})}}).then(e=>(!e&&Pn&&Object.assign(Pn,N.snapshot(),{localBufferCleanupHostQueueFenceCount:In,localBufferCleanupStatus:`destroyed-after-confirmed-device-loss`,localBufferCleanupMethod:`gpu-device-loss`}),e)),Fn.catch(()=>{}),Pn&&Object.defineProperty(Pn,"localBufferCleanupCompletion",{value:Fn,enumerable:!1})),Fn);try{c.queue.writeBuffer(An,0,_t({gasConstitutiveOffsetVec4:p.gasConstitutiveOffsetVec4??0,particleCount:P,reactionCount:p.reactionCount??0,productPhaseCount:p.productPhaseCount??0,reactantTermCount:p.reactantTermCount??0,productTermCount:p.productTermCount??0,gasProductCount:p.gasProductCount??0,atomTermCount:p.atomTermCount??0,partialCount:ut,hasProposals:Oe,dtSeconds:ce,phaseLineageCapacity:Me(f)}));let E=null,D=null,se=null,ue=null;if(Ut){let e=k(c,{cacheKey:F?`ulg-sph-reaction-summary-partials-paired-v1`:`ulg-sph-reaction-summary-partials`,label:`ulg-sph-reaction-summary-partials`,code:F?S({sharedAllocation:F}):g,entryPoint:`main`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`read-only-storage`),j(4,`read-only-storage`),j(5,`storage`),j(6,`uniform`),j(7,`read-only-storage`),...Ze]});E=e.pipeline,D=c.createBindGroup({layout:e.bindGroupLayout,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:x}},{binding:3,resource:{buffer:C}},{binding:4,resource:{buffer:De}},{binding:5,resource:{buffer:Ae}},{binding:6,resource:{buffer:An}},{binding:7,resource:{buffer:ke}},...Qe]});let t=k(c,{cacheKey:`ulg-sph-reaction-summary-finalize`,label:`ulg-sph-reaction-summary-finalize`,code:_,entryPoint:`main`,bindings:[j(0,`read-only-storage`),j(1,`storage`),j(2,`uniform`)]});se=t.pipeline,ue=c.createBindGroup({layout:t.bindGroupLayout,entries:[{binding:0,resource:{buffer:Ae}},{binding:1,resource:{buffer:je}},{binding:2,resource:{buffer:An}}]})}let me=null,he=null,ge=null,ve=null,ye=null,be=null,Ce=null,Ee=null;if(qt){let{pipeline:e,bindGroupLayout:t}=k(c,{cacheKey:F?`ulg-sph-reaction-product-inventory-paired-v1`:`ulg-sph-reaction-product-inventory`,label:`ulg-sph-reaction-product-inventory`,code:F?ne({sharedAllocation:F}):ie,entryPoint:`main`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`read-only-storage`),j(4,`read-only-storage`),j(5,`read-only-storage`),j(6,`storage`),j(7,`uniform`),...Ze]});ge=e,ve=c.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:x}},{binding:3,resource:{buffer:C}},{binding:4,resource:{buffer:De}},{binding:5,resource:{buffer:ke}},{binding:6,resource:{buffer:He}},{binding:7,resource:{buffer:An}},...Qe]})}if(B&&!Ye){let{pipeline:e,bindGroupLayout:t}=k(c,K?.productEvent??Rt({sharedAllocation:F}).productEvent);ye=e,be=A(c,{layout:t,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:x}},{binding:3,resource:{buffer:C}},{binding:4,resource:{buffer:De}},{binding:5,resource:{buffer:ke}},{binding:6,resource:{buffer:Lt}},{binding:7,resource:{buffer:An}},{binding:8,resource:{buffer:v}},...Qe]})}let Ke=null,qe=null,Je=null,Xe=null,ct=null,gt=null,Et=null,Xt=null,Qt=null,wn=null,kn=null,Pn=null,Fn=null,Bn=null,Hn=null,Un=null,Y=null,X=null,Gn=null,Kn=null,qn=null,Jn=null,Yn=null,Xn=null,Zn=null,Qn=null;if(U&&Tn){if(!Ye){let e=[j(0,`read-only-storage`),j(1,`storage`),j(2,`storage`),j(3,`uniform`),j(4,`storage`)],t=[{binding:0,resource:{buffer:Lt}},{binding:1,resource:{buffer:R}},{binding:2,resource:{buffer:zt}},{binding:3,resource:{buffer:Bt}},{binding:4,resource:{buffer:J}}];if(G){t.push({binding:5,resource:{buffer:Vt}},{binding:6,resource:{buffer:Ht}},{binding:7,resource:{buffer:Wt}});let e=k(c,K.compactCount),n=k(c,K.compactScan),r=k(c,K.compactScatter);qn=e.pipeline,Yn=n.pipeline,Zn=r.pipeline,Jn=A(c,{layout:e.bindGroupLayout,entries:t}),Xn=A(c,{layout:n.bindGroupLayout,entries:t}),Qn=A(c,{layout:r.bindGroupLayout,entries:t})}else{let n=k(c,{cacheKey:`ulg-sph-reaction-product-event-placement-compact-v2`,label:`ulg-sph-reaction-product-event-placement-compact`,code:w,entryPoint:`compact_placement_rows`,bindings:e});qn=n.pipeline,Jn=A(c,{layout:n.bindGroupLayout,entries:t})}}let t=[j(0,`storage`),j(1,`storage`),j(2,`storage`),j(3,`storage`),j(4,`uniform`),j(5,`storage`),j(6,`read-only-storage`),j(7,`read-only-storage`),j(8,`read-only-storage`),j(9,`read-only-storage`),j(10,`storage`)],n=G?k(c,K.placementEnvelopeReduce):null,r=G?k(c,K.placementEnvelopeFinalize):null,i=G?k(c,K.placementClassification):null,a=G?k(c,K.spareParticleMark):null,o=G?k(c,K.spareParticleScan):null,s=G?k(c,K.spareScatter):null,l=G?k(c,K.spareEventMark):null,u=G?k(c,K.spareEventScan):null,d=G?k(c,K.spareAssign):null,f=G?null:k(c,{cacheKey:`ulg-sph-reaction-product-event-placement-commit-v6`,label:`ulg-sph-reaction-product-event-placement`,code:b,entryPoint:`place_product_events`,bindings:t}),p=G?q.placementParams:xe(c.createBuffer({label:`ulg-sph-reaction-product-event-placement-params`,size:64,usage:L.UNIFORM|L.COPY_DST}),c);Vn=p;let m=new ArrayBuffer(64),h=new Uint32Array(m),g=new Float32Array(m);h[0]=P,h[1]=z,h[2]=I/4,h[3]=2,h[4]=3,h[5]=8,g[6]=1e-9,h[7]=bt,g[8]=e[0],g[9]=e[1],g[10]=e[2],h[11]=+!!ae,h[12]=+!!G,h[13]=W?.authority?.generationId??0,h[14]=W?.authority?.supportProfileId??0,h[15]=5,c.queue.writeBuffer(p,0,m),Ke=f?.pipeline??null;let _=[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:x}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:T}},{binding:4,resource:{buffer:p}},{binding:5,resource:{buffer:Tn}},{binding:6,resource:{buffer:vn}},{binding:7,resource:{buffer:bn}},{binding:8,resource:{buffer:zt}},{binding:9,resource:{buffer:Gt}},{binding:10,resource:{buffer:J}}],v=[{binding:0,resource:{buffer:R}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:p}},{binding:6,resource:{buffer:zt}},{binding:7,resource:{buffer:gn}},{binding:8,resource:{buffer:_n}},{binding:9,resource:{buffer:vn}},{binding:10,resource:{buffer:Gt}},{binding:11,resource:{buffer:Kt}},{binding:12,resource:{buffer:J}}];if(qe=f?A(c,{layout:f.bindGroupLayout,entries:_}):null,i&&n&&r&&a&&o&&s&&l&&u&&d){Je=n.pipeline,ct=r.pipeline,Et=i.pipeline,Xt=A(c,{layout:i.bindGroupLayout,entries:v});let e=[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:C}},{binding:2,resource:{buffer:yn}},{binding:3,resource:{buffer:p}},{binding:4,resource:{buffer:Kt}},{binding:5,resource:{buffer:J}},{binding:6,resource:{buffer:Zt}}];Xe=A(c,{layout:n.bindGroupLayout,entries:e}),gt=A(c,{layout:r.bindGroupLayout,entries:e}),Qt=a.pipeline,wn=A(c,{layout:a.bindGroupLayout,entries:[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:C}},{binding:2,resource:{buffer:$t}},{binding:3,resource:{buffer:on}},{binding:4,resource:{buffer:p}},{binding:5,resource:{buffer:J}}]}),kn=o.pipeline,Pn=A(c,{layout:o.bindGroupLayout,entries:[{binding:0,resource:{buffer:on}},{binding:1,resource:{buffer:sn}},{binding:2,resource:{buffer:fn}},{binding:3,resource:{buffer:pn}},{binding:4,resource:{buffer:J}}]}),Fn=s.pipeline,Bn=A(c,{layout:s.bindGroupLayout,entries:[{binding:0,resource:{buffer:$t}},{binding:1,resource:{buffer:sn}},{binding:2,resource:{buffer:dn}},{binding:3,resource:{buffer:p}},{binding:4,resource:{buffer:J}}]}),Hn=l.pipeline,Un=A(c,{layout:l.bindGroupLayout,entries:[{binding:0,resource:{buffer:R}},{binding:1,resource:{buffer:zt}},{binding:2,resource:{buffer:Gt}},{binding:3,resource:{buffer:cn}},{binding:4,resource:{buffer:ln}},{binding:5,resource:{buffer:p}},{binding:6,resource:{buffer:J}}]}),Y=u.pipeline,X=A(c,{layout:u.bindGroupLayout,entries:[{binding:0,resource:{buffer:ln}},{binding:1,resource:{buffer:un}},{binding:2,resource:{buffer:fn}},{binding:3,resource:{buffer:mn}},{binding:4,resource:{buffer:J}}]}),Gn=d.pipeline,Kn=A(c,{layout:d.bindGroupLayout,entries:[{binding:0,resource:{buffer:cn}},{binding:1,resource:{buffer:un}},{binding:2,resource:{buffer:dn}},{binding:3,resource:{buffer:fn}},{binding:4,resource:{buffer:Gt}},{binding:5,resource:{buffer:p}},{binding:6,resource:{buffer:J}}]})}}if(Yt){let{pipeline:e,bindGroupLayout:t}=k(c,{cacheKey:F?`ulg-sph-reaction-atom-residual-paired-v1`:`ulg-sph-reaction-atom-residual`,label:`ulg-sph-reaction-atom-residual`,code:F?ee({sharedAllocation:F}):re,entryPoint:`main`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`read-only-storage`),j(4,`storage`),j(5,`uniform`),j(6,`read-only-storage`),j(7,`read-only-storage`),...Ze]});Ce=e,Ee=c.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:De}},{binding:3,resource:{buffer:ke}},{binding:4,resource:{buffer:Dn}},{binding:5,resource:{buffer:An}},{binding:6,resource:{buffer:x}},{binding:7,resource:{buffer:C}},...Qe]})}if(Jt){let{pipeline:e,bindGroupLayout:t}=k(c,{cacheKey:F?`ulg-sph-reaction-gas-species-summary-paired-v1`:`ulg-sph-reaction-gas-species-summary`,label:`ulg-sph-reaction-gas-species-summary`,code:F?te({sharedAllocation:F}):oe,entryPoint:`main`,bindings:[j(0,`read-only-storage`),j(1,`read-only-storage`),j(2,`read-only-storage`),j(3,`read-only-storage`),j(4,`read-only-storage`),j(5,`read-only-storage`),j(6,`storage`),j(7,`uniform`),...Ze]});me=e,he=c.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:x}},{binding:3,resource:{buffer:C}},{binding:4,resource:{buffer:De}},{binding:5,resource:{buffer:ke}},{binding:6,resource:{buffer:Re}},{binding:7,resource:{buffer:An}},...Qe]})}let Z=c.createCommandEncoder();if(en?.productEvent&&B){if(typeof Z.clearBuffer!=`function`)throw TypeError(`reaction warm product-event reuse requires commandEncoder.clearBuffer`);Z.clearBuffer(R,0,Math.max(4,V))}let Q=({producerId:e,stage:t,pipeline:n,bindGroup:r,workgroupCount:i})=>{let a=mt(Ge,Z,{producerId:e,stage:t,spanClass:`same-production-command-encoder-profiled-pass`,summaryScope:ot,particleCount:P,productEventCount:z,productTermCount:bt}),o=Z.beginComputePass({label:`ulg-sph-reaction-summary-${t}`});o.setPipeline(n),o.setBindGroup(0,r),o.dispatchWorkgroups(i),o.end(),ht(Ge,Z,a)};if(Ut&&E&&D&&se&&ue&&(Q({producerId:`sph-reaction-summary:partials`,stage:`partials`,pipeline:E,bindGroup:D,workgroupCount:ut}),Q({producerId:`sph-reaction-summary:finalize`,stage:`finalize`,pipeline:se,bindGroup:ue,workgroupCount:1})),ge&&ve&&qt&&(Q({producerId:`sph-reaction-summary:product-inventory`,stage:`product-inventory`,pipeline:ge,bindGroup:ve,workgroupCount:wt}),Z.copyBufferToBuffer(He,0,Ue,0,Tt)),B&&(Ye||ye&&be)){Ye?(Ye.validate(),Ve({device:c,encoder:Z,authority:M,arenaLease:tn,productEventBuffer:R,gpuTimestampRecorder:Ge})):(Q({producerId:`sph-reaction-summary:product-event-emission`,stage:`product-event-emission`,pipeline:ye,bindGroup:be,workgroupCount:Ot}),qn&&Jn&&Q({producerId:`sph-reaction-summary:product-event-compaction`,stage:`product-event-compaction`,pipeline:qn,bindGroup:Jn,workgroupCount:G?Ot:1}),Yn&&Xn&&Q({producerId:`sph-reaction-summary:product-event-compaction-scan`,stage:`product-event-compaction-scan`,pipeline:Yn,bindGroup:Xn,workgroupCount:1}),Zn&&Qn&&Q({producerId:`sph-reaction-summary:product-event-compaction-scatter`,stage:`product-event-compaction-scatter`,pipeline:Zn,bindGroup:Qn,workgroupCount:Ot})),Je&&Xe&&Q({producerId:`sph-reaction-summary:product-event-spatial-envelope`,stage:`product-event-spatial-envelope`,pipeline:Je,bindGroup:Xe,workgroupCount:kt}),ct&&gt&&Q({producerId:`sph-reaction-summary:product-event-spatial-envelope-finalize`,stage:`product-event-spatial-envelope-finalize`,pipeline:ct,bindGroup:gt,workgroupCount:1}),Et&&Xt&&Q({producerId:`sph-reaction-summary:product-event-spatial-classification`,stage:`product-event-spatial-classification`,pipeline:Et,bindGroup:Xt,workgroupCount:Ot});let t=[{producerId:`sph-reaction-summary:product-event-spare-particle-mark`,stage:`product-event-spare-particle-mark`,pipeline:Qt,bindGroup:wn,workgroupCount:kt},{producerId:`sph-reaction-summary:product-event-spare-particle-scan`,stage:`product-event-spare-particle-scan`,pipeline:kn,bindGroup:Pn,workgroupCount:1},{producerId:`sph-reaction-summary:product-event-spare-particle-scatter`,stage:`product-event-spare-particle-scatter`,pipeline:Fn,bindGroup:Bn,workgroupCount:kt},{producerId:`sph-reaction-summary:product-event-spare-event-mark`,stage:`product-event-spare-event-mark`,pipeline:Hn,bindGroup:Un,workgroupCount:Ot},{producerId:`sph-reaction-summary:product-event-spare-event-scan`,stage:`product-event-spare-event-scan`,pipeline:Y,bindGroup:X,workgroupCount:1},{producerId:`sph-reaction-summary:product-event-spare-assign`,stage:`product-event-spare-assign`,pipeline:Gn,bindGroup:Kn,workgroupCount:Ot}];for(let e of t)e.pipeline&&e.bindGroup&&Q(e);G?nn=Ie({device:c,encoder:Z,authority:M,arenaLease:tn,productEventBuffer:R,nextStateBuffer:x,nextThermoBuffer:C,nextMechanicsBuffer:T,placementSummaryBuffer:Tn,frozenSourceStateBuffer:vn,frozenSourceThermoBuffer:bn,transactionRollbackStateBuffer:W.sourceStateBuffer,transactionRollbackThermoBuffer:W.sourceThermoBuffer,transactionRollbackMechanicsBuffer:W.sourceMechanicsBuffer,compactCountBuffer:zt,placementDecisionBuffer:Gt,placementControlBuffer:Kt,completionReceiptBuffer:J,productTermCount:bt,boxDimsM:e,gpuTimestampRecorder:Ge,diagnosticReadbackRequested:!!hn,ledgerReconcile:o}):Ke&&qe&&Q({producerId:`sph-reaction-summary:product-event-placement`,stage:`product-event-placement`,pipeline:Ke,bindGroup:qe,workgroupCount:1}),Cn&&Z.copyBufferToBuffer(R,0,Cn,0,V),En&&Z.copyBufferToBuffer(Tn,0,En,0,H)}if(Ce&&Ee&&Yt&&(Q({producerId:`sph-reaction-summary:atom-residual`,stage:`atom-residual`,pipeline:Ce,bindGroup:Ee,workgroupCount:Ft}),Z.copyBufferToBuffer(Dn,0,On,0,It)),me&&he&&Jt&&(Q({producerId:`sph-reaction-summary:gas-species`,stage:`gas-species`,pipeline:me,bindGroup:he,workgroupCount:St}),Z.copyBufferToBuffer(Re,0,ze,0,Ct)),Ut&&Z.copyBufferToBuffer(je,0,Fe,0,dt),!Ut&&(G||it.length>0)&&(Mn=fe(st,c,{producerOutput:Rn,cleanup:Wn})),G){let e=Pe(M,{segmentedEncoding:nn,completionReadbackBuffer:hn});Ln=!0,rn=Ne({authority:M,encoding:e,queueOrderedProducerClaims:[...it,...Mn?[Mn]:[]]}),Nn=rn.queueOrderedFinalConsumerCapability??null}else{let e=Z.finish(),t=[...it,...Mn?[Mn]:[]];Ln=!0,t.length>0?Nn=pe(c,[e],{finalConsumerOwner:Rn,producerClaims:t}):c.queue.submit([e])}if(G){if(hn){N.recordMapAsync(y,`reaction-product-placement-completion-receipt`);let e=await Le(M,{submissionArtifact:rn,readbackBuffer:hn});Sn=Be(M,{submissionArtifact:rn,placementDecisionBuffer:Gt,placementControlBuffer:Kt,productEventBuffer:R,completionObservation:e,dispatchCount:1})}We(tn,{device:c,authority:M,submissionArtifact:rn}),an=!0}xn=_e&&!!R;let $n=xn?Dt(c,R,R===en?.productEvent):null,$=Sn?.fallbackObserved===!0&&Sn.transactionalTerminalStatus===O.SAFE_FROZEN_FALLBACK,er={schema:r,status:$?`gas-species-compact-ledger-atomic-placement-rollback-no-commit`:Jt?`gas-species-compact-ledger-pending-readback`:`gas-species-compact-ledger-not-run`,records:[],bySpecies:{},recordCount:0,speciesCount:0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},tr={schema:n,status:$?`product-inventory-atomic-placement-rollback-no-commit`:qt?`product-inventory-compact-ledger-pending-readback`:`product-inventory-compact-ledger-not-run`,records:[],byMaterial:{},recordCount:0,materialCount:0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},nr={schema:a,status:$?`product-event-sparse-storage-atomic-placement-rollback-empty`:B?`product-event-sparse-storage-gpu-resident`:`product-event-sparse-storage-not-run`,records:[],byMaterial:{},activeEventCount:0,activeMassKg:0,unplacedMassKg:0,rowCount:B?z:0,materialCount:0,rowLayout:[...u],rowStrideFloats:I,rowStrideBytes:I*Float32Array.BYTES_PER_ELEMENT,sparseStorage:!0,renderableProductStorage:!0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},rr={schema:i,status:$?`atom-residual-atomic-placement-rollback-no-commit`:Yt?`atom-residual-compact-ledger-pending-readback`:`atom-residual-compact-ledger-not-run`,records:[],atomResidualMolByZ:{},maxAbsAtomResidualMol:0,chargeResidualMol:0,readyEventCount:0,problemRowCount:0,recordCount:0,fullParticleReadbackPerformed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},ir=null;if(En&&H>0){N.recordMapAsync(H,`reaction-product-placement-provenance`),await En.mapAsync(pt.READ);let e=new Float32Array(En.getMappedRange()).slice(0,bt*nt);En.unmap(),ir=Mt(e,p,{readbackMode:Se?`resident-sequence-product-placement-accumulator-readback`:`single-step-product-placement-accumulator-readback`,readbackCadence:we,sourceSummaryCount:Te}),ir={...ir,sourceStep:f.step??null,sourceTime:f.time??null,sourceParticleCount:P,accumulatorScope:Se?`caller-owned-resident-sequence`:`single-reaction-step`},$&&(ir={...ir,available:!1,status:`product-placement-provenance-preserved-accumulator-current-source-count-unproven-after-rollback`,sourceSummaryCount:null,currentSummaryCommitted:!1,reactionPlacementRolledBack:!0,reactionPlacementTransactionOutcome:Sn.transactionOutcome})}if(!Ut){jn=!0;let e=er,o=0;if(!$&&Jt&&ze&&Ct>0){N.recordMapAsync(Ct,`reaction-gas-species-control-ledger`),await ze.mapAsync(pt.READ);let t=new Float32Array(ze.getMappedRange()).slice(0,St*et);ze.unmap(),e=yt(t,p),o=t.length}return zn({schema:s,executionSchema:d,backend:`webgpu`,status:$?`reaction-resident-product-event-buffer-atomic-placement-rollback`:B?`reaction-resident-product-event-buffer-ready`:`reaction-resident-summary-readback-skipped`,kernelScope:ot,reductionStrategy:`skipped-resident-product-event-buffer-only`,particleCount:P,reactionCount:p.reactionCount??0,productTermCount:bt,gasProductCount:xt,changedMaterialCount:null,changedMassCount:null,visibleProductMassKg:null,visibleGasProductMassKg:null,outputGasPhaseMassKg:null,sourceMassKg:null,nextMassKg:null,massDeltaKg:null,thermalReadyCount:null,thermalProblemCount:null,finiteTemperatureCount:null,reactionSummaryAvailable:!1,canonicalReactionEventCount:null,consumedReactantMassKg:null,expectedProductMassKg:null,rawProductMassKg:null,ledgerVisibleProductMassKg:null,ledgerUnplacedProductMassKg:null,ledgerGasProductMassKg:null,ledgerVisibleGasProductMassKg:null,ledgerUnplacedGasProductMassKg:null,sealedBoxGasProductMoles:null,reactionHeatJ:null,ledgerMassResidualKg:null,ledgerReadyEventCount:null,ledgerProblemEventCount:null,proposalMutualPairCount:null,compactLedgerAvailable:!1,visibleOnly:!0,unplacedProductInventoryIncluded:!1,readbackMode:`resident-product-event-buffer-no-readback`,fullParticleReadbackPerformed:!1,compactSummaryReadbackSkipped:!0,compactSummaryReadbackSkipReason:`resident no-full hot loop retains GPU product-event sidecar without CPU mapAsync`,localBufferCleanupStatus:Nn?`queue-ordered-after-authenticated-submission`:`submitted-work-cleanup-deferred-after-host-queue-fence`,localBufferCleanupHostQueueFenceCount:In,localBufferCleanupMethod:Nn?`same-gpu-queue-submission-order`:`gpu-queue-on-submitted-work-done`,rowLayout:[...l],summaryStrideFloats:$e,summaryStrideBytes:$e*Float32Array.BYTES_PER_ELEMENT,gasSpeciesLedger:e,gasSpeciesLedgerSchema:r,gasSpeciesLedgerCount:e?.recordCount??0,gasSpeciesReadbackFloatCount:o,gasSpeciesReadbackByteLength:o*Float32Array.BYTES_PER_ELEMENT,productInventory:tr,productInventorySchema:n,productInventoryCount:0,productInventoryReadbackFloatCount:0,productInventoryReadbackByteLength:0,productEvents:nr,productEventSchema:a,productEventRowCount:nr.rowCount,productEventActiveEventCount:nr.activeEventCount,productEventReadbackFloatCount:0,productEventReadbackByteLength:0,productEventBufferByteLength:B?V:0,productEventDevice:xn?c:null,productEventWorkgroupCount:Ot,productEventBufferRetained:xn,productEventBuffer:xn?R:null,destroyProductEventBuffer:$n,reactionProductPlacementSubmissionArtifact:rn,reactionProductPlacementArtifact:Sn,reactionProductPlacementReceipt:Sn?.receipt??null,reactionPlacementRolledBack:$,reactionPlacementTransactionOutcome:Sn?.transactionOutcome??null,productPlacementProvenance:ir,productPlacementProvenanceSchema:t,productPlacementProvenanceStatus:ir?.status??($?`product-placement-provenance-atomic-placement-rollback-source-count-unproven`:U?`product-placement-provenance-gpu-resident-not-read`:`product-placement-provenance-not-run`),productPlacementProvenanceReadbackFloatCount:ir?.readbackFloatCount??0,productPlacementProvenanceReadbackByteLength:ir?.readbackByteLength??0,productPlacementAccumulatorByteLength:U?H:0,productPlacementAccumulatorBorrowed:Se,productPlacementReadbackCadence:we,atomResidualSummary:rr,atomResidualSchema:i,atomResidualCount:0,atomResidualReadbackFloatCount:0,atomResidualReadbackByteLength:0,strictReactionGate:$?{schema:lt,status:`strict-reaction-gate-blocked`,blockers:[`reaction-product-placement-atomic-rollback-no-new-products`],warnings:[],strictForceCouplingAllowed:!1,reactionPlacementRolledBack:!0,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1}:{schema:lt,status:`strict-reaction-gate-not-run-resident-no-readback`,blockers:[`compact reaction ledger readback skipped`],warnings:[],strictForceCouplingAllowed:!1,scientificValidation:!1,chemistryValidation:!1,fullPhysicsValidation:!1},strictReactionGateSchema:lt,compactReadbackFloatCount:0,compactReadbackByteLength:0,compactPartialSummaryCount:0,compactPartialSummaryByteLength:0,compactReductionWorkgroupSize:at,sourceStateStrideFloats:de,sourceThermoStrideFloats:le,compactLedgerProposalBufferBound:Oe,...N.snapshot(),scientificValidation:!1,chemistryValidation:!1,sphValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1})}N.recordMapAsync(dt,`reaction-strict-gate-compact-summary`),await Fe.mapAsync(pt.READ);let ar=new Float32Array(Fe.getMappedRange()).slice(0,$e);Fe.unmap();let or=er;if(!$&&ze&&Ct>0){N.recordMapAsync(Ct,`reaction-gas-species-control-ledger`),await ze.mapAsync(pt.READ);let e=new Float32Array(ze.getMappedRange()).slice(0,St*et);ze.unmap(),or=yt(e,p)}let sr=tr;if(!$&&Ue&&Tt>0){N.recordMapAsync(Tt,`reaction-product-inventory-control-ledger`),await Ue.mapAsync(pt.READ);let e=new Float32Array(Ue.getMappedRange()).slice(0,wt*tt);Ue.unmap(),sr=At(e,p)}let cr=nr;if(!$&&Cn&&V>0){N.recordMapAsync(V,`reaction-product-event-readback`),await Cn.mapAsync(pt.READ);let e=new Float32Array(Cn.getMappedRange()).slice(0,z*I);Cn.unmap(),cr=jt(e,p)}let lr=rr;if(!$&&On&&It>0){N.recordMapAsync(It,`reaction-strict-gate-atom-residual`),await On.mapAsync(pt.READ);let e=new Float32Array(On.getMappedRange()).slice(0,Ft*rt);On.unmap(),lr=Nt(e,p)}let ur=vt(ar),dr=$?{...ur,status:`reaction-compact-summary-atomic-placement-rollback-no-commit`,changedMaterialCount:0,changedMassCount:0,visibleProductMassKg:0,visibleGasProductMassKg:0,outputGasPhaseMassKg:0,nextMassKg:ur.sourceMassKg,massDeltaKg:0,thermalReadyCount:0,thermalProblemCount:0,finiteTemperatureCount:0,canonicalReactionEventCount:0,consumedReactantMassKg:0,expectedProductMassKg:0,rawProductMassKg:0,ledgerVisibleProductMassKg:0,ledgerUnplacedProductMassKg:0,ledgerGasProductMassKg:0,ledgerVisibleGasProductMassKg:0,ledgerUnplacedGasProductMassKg:0,sealedBoxGasProductMoles:0,reactionHeatJ:0,ledgerMassResidualKg:0,ledgerReadyEventCount:0,ledgerProblemEventCount:0,proposalMutualPairCount:0,reactionPlacementRolledBack:!0,reactionPlacementTransactionOutcome:Sn.transactionOutcome}:ur,fr=$?{...Pt({compactSummary:dr,atomResidualSummary:lr,reactionTable:p}),status:`strict-reaction-gate-blocked`,blockers:[`reaction-product-placement-atomic-rollback-no-new-products`],strictForceCouplingAllowed:!1,reactionPlacementRolledBack:!0}:Pt({compactSummary:dr,atomResidualSummary:lr,reactionTable:p});return zn({...dr,gasSpeciesLedger:or,gasSpeciesLedgerSchema:r,gasSpeciesLedgerCount:or.recordCount,gasSpeciesReadbackFloatCount:or.recordCount*et,gasSpeciesReadbackByteLength:$?0:Ct,productInventory:sr,productInventorySchema:n,productInventoryCount:sr.recordCount,productInventoryReadbackFloatCount:sr.recordCount*tt,productInventoryReadbackByteLength:$?0:Tt,productEvents:cr,productEventSchema:a,productEventRowCount:cr.rowCount,productEventActiveEventCount:cr.activeEventCount,productEventReadbackFloatCount:!$&&Cn?cr.rowCount*I:0,productEventReadbackByteLength:!$&&Cn?V:0,productEventBufferByteLength:B?V:0,productEventDevice:xn?c:null,productEventWorkgroupCount:Ot,productEventBufferRetained:xn,productEventBuffer:xn?R:null,destroyProductEventBuffer:$n,reactionProductPlacementSubmissionArtifact:rn,reactionProductPlacementArtifact:Sn,reactionProductPlacementReceipt:Sn?.receipt??null,reactionPlacementRolledBack:$,reactionPlacementTransactionOutcome:Sn?.transactionOutcome??null,productPlacementProvenance:ir,productPlacementProvenanceSchema:t,productPlacementProvenanceStatus:ir?.status??($?`product-placement-provenance-atomic-placement-rollback-source-count-unproven`:U?`product-placement-provenance-gpu-resident-not-read`:`product-placement-provenance-not-run`),productPlacementProvenanceReadbackFloatCount:ir?.readbackFloatCount??0,productPlacementProvenanceReadbackByteLength:ir?.readbackByteLength??0,productPlacementAccumulatorByteLength:U?H:0,productPlacementAccumulatorBorrowed:Se,productPlacementReadbackCadence:we,atomResidualSummary:lr,atomResidualSchema:i,atomResidualCount:lr.recordCount,atomResidualReadbackFloatCount:lr.recordCount*rt,atomResidualReadbackByteLength:$?0:It,strictReactionGate:fr,strictReactionGateSchema:lt,compactReadbackFloatCount:$e,compactReadbackByteLength:dt,compactPartialSummaryCount:ut,compactPartialSummaryByteLength:ft,compactReductionWorkgroupSize:at,sourceStateStrideFloats:de,sourceThermoStrideFloats:le,compactLedgerProposalBufferBound:Oe,...N.snapshot()})}catch(e){throw Pn=e,xn=!1,Ln&&(jn=!0),Nn&&Object.defineProperty(e,"queueOrderedFinalConsumerCapability",{value:Nn,enumerable:!1}),e}finally{if(jn)if(Mn&&Nn)try{he(c,Wn,{queueOrderedFinalConsumer:Nn,producerClaim:Mn,producerOutput:Rn,producerFamily:`sph-reaction-summary-local-buffers`})}catch{Gn(`reaction-summary-local-buffer-cleanup-fallback`)}else Gn();else Wn()}}finally{tn&&!an&&(rn?We(tn,{device:c,authority:M,submissionArtifact:rn}):Re(tn,{device:c,authority:M}),an=!0)}}ce({deriveSphReactionStrictGateStaticBlockerFlags:Ft});export{Lt as C,ft as D,dt as E,Ot as S,Rt as T,Ft as _,nt as a,Pt as b,ut as c,Nt as d,yt as f,vt as g,Mt as h,tt as i,kt as l,At as m,et as n,$e as o,jt as p,I as r,lt as s,rt as t,z as u,zt as v,Ht as w,B as x,Tt as y};
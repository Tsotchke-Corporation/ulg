import {
  SPH_GPU_RENDER_FIELD_CELL_ROW_LAYOUT,
  ULG_SPH_GPU_RENDER_FIELD_SCHEMA
} from '../../../ulg-gpu-abi/src/index.js';
import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  deferSubmittedWorkCleanup
} from '../webgpuComputeLayout.js';
import {
  addResidentBufferLease,
  createResidentBufferLeaseLedger,
  destroyResidentBufferWithLease,
  registerResidentBufferResource,
  releaseResidentBufferLease,
  summarizeResidentBufferLeaseLedger
} from '../residentBufferLease.js';
import {
  SPH_GPU_RENDER_FIELD_CELL_FLOATS,
  SPH_GPU_RENDER_ROW_FLOATS,
  SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS,
  validateSphRenderRowsSuccessorSourceLineage,
  buildSphRenderFieldWebGpu
} from './sphRenderGpuKernel.js';
import {
  resolveSchroederSpatialSuccessorSourceFamily
} from './schroederSpatialSuccessorSourceFamily.js';
import {
  SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_PREFIX_BYTES,
  productEventLiveCountCopyDescriptor,
  residentProductEventCountAuthorityRegistered,
  validateProductEventLiveCountCopyDescriptor
} from './sphResidentProductHistoryGpu.js';
import {
  sphGpuParticleUploadAdvertisesDispersedMediumOptics
} from './sphGpuBuffers.js';

/**
 * A deliberately non-production source-local render-field builder.
 *
 * The renderer continues to call buildSphRenderFieldWebGpu.  This module is a
 * full-readback parity probe for a future source-local strategy: it inverts
 * the dense (field cell × particle) walk into bounded (particle × nearby
 * field cells) splats, then exposes its field as the normal v1 render-field
 * shape.  Unsupported inputs route to the exact dense GPU builder *before*
 * any target buffer is written.
 *
 * Keeping this shadow-only is intentional.  Integer atomic accumulation is
 * not a license to silently change visible PBR or phase geometry; real-GPU
 * parity and an in-order no-readback fallback are required before a caller is
 * allowed to select this strategy for presentation.
 */

export const SPH_RENDER_FIELD_SOURCE_LOCAL_SCHEMA =
  'peercompute.ulg.sph-render-field-source-local.v0';
export const SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_SHADOW = 'shadow';
export const SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_DIAGNOSTIC_NO_READBACK =
  'diagnostic-no-readback';
export const SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_DISABLED = 'disabled';

// Production: publish into the caller's pooled field-rows buffer and be usable
// for presentation. Distinct from 'shadow', which allocates its own buffer and
// exists to be compared against the dense gather.
export const SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_PRODUCTION = 'production';

const FULL_READBACK_MODE = 'full-parity-readback';
const NO_FULL_READBACK_MODE = 'no-full-readback';
const SOURCE_LOCAL_KERNEL_SCOPE = 'sph-render-field-source-local-shadow-splat';
// Accumulator lanes per field cell. 0 density, 1-3 palette RGB, 4 low-range
// temperature numerator, 5 temperature weight, 6-11 velocity moments split
// into positive and negative halves per axis (the accumulator is unsigned),
// 12 weighted speed-squared, 13 velocity weight, and 14 high-range temperature
// residual. Must match ACCUM_LANES in both shader strings.
export const SOURCE_LOCAL_ACCUM_LANES = 15;

// Splat phases. See the splat_phase comment in SourceLocalParams.
export const SPLAT_PHASE_SINGLE = 0;
export const SPLAT_PHASE_MOMENTS_ONLY = 1;
export const SPLAT_PHASE_SMEARED_PRIMARY = 2;

// splat_phase is the last u32 of the 48-byte params block.
//
// Each phase gets its OWN uniform buffer. Rewriting one buffer between passes
// looks natural and is wrong: device.queue.writeBuffer is ordered on the queue,
// not on the encoder, so every write lands before the command buffer executes
// and both passes read whichever phase was written last. The symptom is exact
// and was measured -- density doubled (both passes ran as the primary phase)
// while the smear offset stayed zero (the moments phase never ran).
const SPLAT_PHASE_BYTE_OFFSET = 44;

function createPhaseParamsBuffer(device, device_label, baseParams, phase) {
  const buffer = device.createBuffer({
    label: device_label,
    size: 48,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const bytes = baseParams.slice(0);
  new DataView(bytes).setUint32(SPLAT_PHASE_BYTE_OFFSET, phase >>> 0, true);
  device.queue.writeBuffer(buffer, 0, bytes);
  return buffer;
}
const SOURCE_LOCAL_VELOCITY_SCALE = 4_096;
const SOURCE_LOCAL_DENSITY_SCALE = 16_384;
const SOURCE_LOCAL_PALETTE_SCALE = 16_384;
// Temperature is encoded as two bounded additive ratios multiplied by the same
// metaball weight as their shared denominator. The low range preserves the
// sub-kelvin precision of ordinary/hot chemistry surfaces; the residual range
// keeps parity with the canonical 1,000,000 K thermo domain. Every numerator is
// <= its denominator, so none can overflow before the density/weight field.
const SOURCE_LOCAL_TEMPERATURE_SCALE = 16_384;
const SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K = 8_192;
// Reference-backed thermo closures currently admit temperatures through
// 1,000,000 K. Use the next power of two so source-local presentation never
// clamps a temperature that the canonical dense field can represent.
const SOURCE_LOCAL_TEMPERATURE_RANGE_K = 1_048_576;
const DEFAULT_MAX_SPLAT_CELLS_PER_SOURCE = 4_913;

const GPU_BUFFER_USAGE = {
  MAP_READ: globalThis.GPUBufferUsage?.MAP_READ ?? 1,
  COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 4,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 8,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 128,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 64
};

const GPU_MAP_MODE = {
  READ: globalThis.GPUMapMode?.READ ?? 1
};

const sphRenderProductHistoryGateWgsl = `
fn source_local_product_history_ready() -> bool {
  if (product_history_gate.gate_required == 0u) {
    return true;
  }
  return arrayLength(&product_history_control) >= 8u
    && product_history_control[0u] == product_history_gate.expected_magic
    && product_history_control[1u] == product_history_gate.expected_version
    && product_history_control[2u] == product_history_gate.expected_ready_status
    && product_history_control[3u] <= product_history_control[4u]
    && product_history_control[4u] == product_history_gate.expected_row_capacity
    && product_history_control[5u] == product_history_gate.expected_row_stride_vec4
    && product_history_control[6u] == product_history_gate.expected_generation
    && product_history_control[7u] == product_history_gate.expected_seal;
}
`;

const sphRenderFieldSourceLocalSplatWgsl = `
struct SourceLocalParams {
  particle_count: u32,
  surface_count: u32,
  total_field_cells: u32,
  max_splat_cells_per_source: u32,
  field_padding: f32,
  ref_edge_m: f32,
  density_scale: f32,
  palette_scale: f32,
  temperature_scale: f32,
  // Splash-shard smear interval. Zero disables the velocity-moment lanes
  // entirely, so a scene without smear pays no extra atomics.
  render_smear_dt_s: f32,
  velocity_scale: f32,
  // 0 = single pass, everything (smear disabled).
  // 1 = velocity moments only, uncorrected distances.
  // 2 = density/palette/temperature only, corrected by each cell's smear.
  splat_phase: u32,
};

struct RenderProductHistoryGateParams {
  gate_required: u32,
  expected_magic: u32,
  expected_version: u32,
  expected_ready_status: u32,
  expected_generation: u32,
  expected_seal: u32,
  expected_row_capacity: u32,
  expected_row_stride_vec4: u32,
};

@group(0) @binding(0) var<storage, read> render_rows: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> render_surfaces: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> accum: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> overflow_state: array<atomic<u32>>;
@group(0) @binding(4) var<uniform> params: SourceLocalParams;
// Phase 2 reads the smear offset the resolve pass published per cell. Bound in
// every phase so one bind-group layout serves all of them.
@group(0) @binding(5) var<storage, read> published_field: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> product_history_control: array<u32>;
@group(0) @binding(7) var<uniform> product_history_gate: RenderProductHistoryGateParams;

${sphRenderProductHistoryGateWgsl}

const RENDER_ROW_VEC4_STRIDE: u32 = 5u;
const MAX_U32_SAFE: u32 = 4294967040u;
const SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K: f32 = 8192.0;
const SOURCE_LOCAL_TEMPERATURE_RANGE_K: f32 = 1048576.0;
const ACCUM_LANES: u32 = 15u;

fn render_row0(particle_index: u32) -> vec4<f32> {
  return render_rows[particle_index * RENDER_ROW_VEC4_STRIDE];
}

fn render_row1(particle_index: u32) -> vec4<f32> {
  return render_rows[particle_index * RENDER_ROW_VEC4_STRIDE + 1u];
}

fn render_row2(particle_index: u32) -> vec4<f32> {
  return render_rows[particle_index * RENDER_ROW_VEC4_STRIDE + 2u];
}

fn render_row3(particle_index: u32) -> vec4<f32> {
  return render_rows[particle_index * RENDER_ROW_VEC4_STRIDE + 3u];
}

fn render_row4(particle_index: u32) -> vec4<f32> {
  return render_rows[particle_index * RENDER_ROW_VEC4_STRIDE + 4u];
}

fn surface_row0(surface_index: u32) -> vec4<f32> {
  return render_surfaces[surface_index * 4u];
}

fn surface_row1(surface_index: u32) -> vec4<f32> {
  return render_surfaces[surface_index * 4u + 1u];
}

fn surface_row2(surface_index: u32) -> vec4<f32> {
  return render_surfaces[surface_index * 4u + 2u];
}

fn surface_row3(surface_index: u32) -> vec4<f32> {
  return render_surfaces[surface_index * 4u + 3u];
}

fn render_phase_weight(surface_phase_id: f32, row_phase_id: f32, gas_fraction: f32, solid_fraction: f32) -> f32 {
  let gas = clamp(gas_fraction, 0.0, 1.0);
  let solid = clamp(solid_fraction, 0.0, 1.0);
  let liquid = clamp(1.0 - gas - solid, 0.0, 1.0);
  if (surface_phase_id == 1.0) { return solid; }
  if (surface_phase_id == 2.0) { return liquid; }
  if (surface_phase_id == 3.0) { return gas; }
  return select(0.0, 1.0, row_phase_id == surface_phase_id);
}

fn smooth_palette_weight(ratio: f32) -> f32 {
  let t = clamp(ratio, 0.0, 1.0);
  return 1.0 - t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

fn phase_partitioned_metaball_strength(
  full_strength: f32,
  phase_weight: f32,
  isolation: f32,
  subtract: f32
) -> f32 {
  let fraction = clamp(phase_weight, 0.0, 1.0);
  let volume_scale_squared = pow(fraction * fraction, 0.3333333333333333);
  let zero_radius_strength = max(isolation + subtract, 0.0) * 0.000001;
  return full_strength * volume_scale_squared
    + zero_radius_strength * (1.0 - volume_scale_squared);
}

fn metaball_support_norm(strength: f32, subtract: f32) -> f32 {
  return sqrt(max(strength / max(subtract, 1.0e-12) - 0.000001, 0.0));
}

fn field_index_3d(x: u32, y: u32, z: u32, resolution: u32) -> u32 {
  return z * resolution * resolution + y * resolution + x;
}

fn accum_index(field_cell_index: u32, lane: u32) -> u32 {
  return field_cell_index * ACCUM_LANES + lane;
}

fn quantize(value: f32, scale: f32) -> u32 {
  return u32(clamp(value * scale, 0.0, f32(MAX_U32_SAFE)));
}

// Single-instruction accumulation. This was a compare-exchange retry loop,
// which is the wrong primitive for a metaball field: many particles write the
// same cells by construction, so the loop is maximally contended and every
// thread spins. At the measured working set -- about 1331 cells per particle
// across 6 lanes -- that is tens of millions of contended retries per field.
//
// atomicAdd is one hardware operation and still returns the previous value, so
// overflow is detected without a loop. It wraps rather than saturating on
// overflow, which is acceptable precisely because overflow already invalidates
// the field for presentation: sourceLocalUsableForPresentation is false, and a
// wrapped lane inside an already-rejected field changes nothing.
fn saturating_add(
  destination: ptr<storage, atomic<u32>, read_write>,
  overflow: ptr<storage, atomic<u32>, read_write>,
  value: u32
) {
  let previous = atomicAdd(destination, value);
  if (previous > MAX_U32_SAFE - value) {
    atomicStore(overflow, 1u);
  }
}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let particle_index = global_id.x;
  let surface_index = global_id.y;
  if (particle_index >= params.particle_count || surface_index >= params.surface_count) {
    return;
  }
  // The particle and product sources are one visible step. Never splat a
  // particle from that step until the immutable product-history control view
  // authenticates in full on the GPU.
  if (!source_local_product_history_ready()) {
    return;
  }

  let row0 = render_row0(particle_index);
  let row1 = render_row1(particle_index);
  let row2 = render_row2(particle_index);
  let row3 = render_row3(particle_index);
  let row4 = render_row4(particle_index);
  let s0 = surface_row0(surface_index);
  let s1 = surface_row1(surface_index);
  let s2 = surface_row2(surface_index);
  let s3 = surface_row3(surface_index);
  let material_id = s0.x;
  let phase_id = s0.y;
  let render_domain_id = max(s3.x, 0.0);
  if (row1.x != material_id || (render_domain_id > 0.0 && row2.w != render_domain_id)) {
    return;
  }

  let phase_weight = render_phase_weight(phase_id, row1.y, row2.y, row4.x);
  if (phase_weight <= 0.0) {
    return;
  }

  let field_offset = u32(s0.z);
  let field_cell_count = u32(s0.w);
  let resolution = max(u32(s1.x), 1u);
  let subtract = max(s1.z, 1.0e-12);
  let strength = s1.w;
  let particle_radius_scale = select(0.0, -s2.x, s2.x < 0.0);
  let span = 1.0 - 2.0 * params.field_padding;
  let ref_edge = max(params.ref_edge_m, 1.0e-12);
  let particle_radius_norm_scale = particle_radius_scale * span / ref_edge;
  let inv_resolution = 1.0 / f32(resolution);
  let particle_radius_floor_norm = select(
    0.0,
    sqrt(0.75 * inv_resolution * inv_resolution + 0.000001),
    particle_radius_scale > 0.0
  );
  let gas_exp_gain = select(1.0, clamp(pow(row3.z, 1.0 / 3.0), 1.0, 4.0), phase_id == 3.0 && row3.z > 1.02);
  let gas_support_ratio = sqrt((s1.y + subtract) / subtract);
  let max_gas_exp_r_norm = min(0.092 * span, 5.8 * inv_resolution / max(gas_support_ratio, 1.0));
  let base_p_r_norm = row3.y * particle_radius_norm_scale;
  let eff_p_r_norm = select(
    base_p_r_norm,
    max(base_p_r_norm, min(base_p_r_norm * gas_exp_gain, max_gas_exp_r_norm)),
    phase_id == 3.0 && row3.z > 1.02
  );
  let particle_radius_norm = select(
    0.0,
    max(eff_p_r_norm, particle_radius_floor_norm),
    particle_radius_scale > 0.0 && row3.y > 0.0
  );
  let full_particle_strength = select(
    strength,
    (s1.y + subtract) * particle_radius_norm * particle_radius_norm,
    particle_radius_norm > 0.0
  );
  let particle_strength = phase_partitioned_metaball_strength(
    full_particle_strength,
    phase_weight,
    s1.y,
    subtract
  );
  let particle_support_norm = metaball_support_norm(particle_strength, subtract);
  let radius_cells = min(
    i32(resolution) - 1,
    i32(ceil(particle_support_norm * f32(resolution))) + 1
  );
  let span_cells = radius_cells * 2 + 1;
  if (span_cells * span_cells * span_cells > i32(params.max_splat_cells_per_source)) {
    atomicStore(&overflow_state[0u], 1u);
    return;
  }

  let particle = vec3<f32>(
    clamp(params.field_padding + (row0.x / ref_edge) * span, 0.001, 0.999),
    clamp(params.field_padding + (row0.y / ref_edge) * span, 0.001, 0.999),
    clamp(params.field_padding + (row0.z / ref_edge) * span, 0.001, 0.999)
  );
  let center = vec3<i32>(
    i32(clamp(floor(particle.x * f32(resolution)), 0.0, f32(resolution - 1u))),
    i32(clamp(floor(particle.y * f32(resolution)), 0.0, f32(resolution - 1u))),
    i32(clamp(floor(particle.z * f32(resolution)), 0.0, f32(resolution - 1u)))
  );
  let color = vec3<f32>(s2.y, s2.z, s2.w);

  for (var dz = -radius_cells; dz <= radius_cells; dz = dz + 1) {
    let z_i = center.z + dz;
    if (z_i < 0 || z_i >= i32(resolution)) { continue; }
    for (var dy = -radius_cells; dy <= radius_cells; dy = dy + 1) {
      let y_i = center.y + dy;
      if (y_i < 0 || y_i >= i32(resolution)) { continue; }
      for (var dx = -radius_cells; dx <= radius_cells; dx = dx + 1) {
        let x_i = center.x + dx;
        if (x_i < 0 || x_i >= i32(resolution)) { continue; }
        let cell = vec3<f32>(
          f32(x_i) * inv_resolution,
          f32(y_i) * inv_resolution,
          f32(z_i) * inv_resolution
        );
        let delta = cell - particle;
        let local_cell = field_index_3d(u32(x_i), u32(y_i), u32(z_i), resolution);
        if (local_cell >= field_cell_count) { continue; }
        let out_index = field_offset + local_cell;
        if (out_index >= params.total_field_cells) { continue; }
        // Phase 2 re-samples at the smeared distance the resolve pass derived
        // for this cell. Phases 0 and 1 use the raw distance, which is what the
        // gather's uncorrected pass does when it collects its moments.
        let smear_sq = select(
          0.0,
          published_field[out_index * 2u + 1u].y,
          params.splat_phase == 2u
        );
        let dist2 = dot(delta, delta) + smear_sq;
        let value = particle_strength / (0.000001 + dist2) - subtract;
        if (value <= 0.0) { continue; }
        let palette_weight = smooth_palette_weight(
          sqrt(dist2) / max(particle_support_norm, 1.0e-6)
        );
        if (params.splat_phase != 1u) {
        saturating_add(&accum[accum_index(out_index, 0u)], &overflow_state[0u], quantize(value, params.density_scale));
        saturating_add(&accum[accum_index(out_index, 1u)], &overflow_state[0u], quantize(color.x * palette_weight, params.palette_scale));
        saturating_add(&accum[accum_index(out_index, 2u)], &overflow_state[0u], quantize(color.y * palette_weight, params.palette_scale));
        saturating_add(&accum[accum_index(out_index, 3u)], &overflow_state[0u], quantize(color.z * palette_weight, params.palette_scale));
        let admitted_temperature_k = select(
          0.0,
          clamp(row1.z, 0.0, SOURCE_LOCAL_TEMPERATURE_RANGE_K),
          row1.z > 0.0 && row1.z == row1.z && abs(row1.z) <= 3.402823e38
        );
        let normalized_temperature_low = clamp(
          admitted_temperature_k / SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K,
          0.0,
          1.0
        );
        let normalized_temperature_high = clamp(
          (admitted_temperature_k - SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K)
            / (SOURCE_LOCAL_TEMPERATURE_RANGE_K - SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K),
          0.0,
          1.0
        );
        saturating_add(&accum[accum_index(out_index, 4u)], &overflow_state[0u], quantize(normalized_temperature_low * value, params.temperature_scale));
        saturating_add(&accum[accum_index(out_index, 5u)], &overflow_state[0u], quantize(value, params.temperature_scale));
        // Avoid a contended atomicAdd(0) on every ordinary-temperature splat.
        // Sodium-water's ~2193 K products stay on the original two writes;
        // only genuinely high-temperature sources pay for the residual lane.
        if (admitted_temperature_k > SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K) {
          saturating_add(&accum[accum_index(out_index, 14u)], &overflow_state[0u], quantize(normalized_temperature_high * value, params.temperature_scale));
        }
        }
        // Velocity moments for the splash-shard smear, weighted by the same
        // positive metaball value the gather uses. The accumulator is
        // unsigned, so each signed component is split into its positive and
        // negative halves and recombined at resolve; a bias constant would
        // need a max-speed assumption this has no way to justify.
        if (params.render_smear_dt_s > 0.0 && params.splat_phase != 2u) {
          let vel = vec3<f32>(row4.y, row4.z, row4.w);
          let vw = vel * value;
          saturating_add(&accum[accum_index(out_index, 6u)], &overflow_state[0u], quantize(max(vw.x, 0.0), params.velocity_scale));
          saturating_add(&accum[accum_index(out_index, 7u)], &overflow_state[0u], quantize(max(-vw.x, 0.0), params.velocity_scale));
          saturating_add(&accum[accum_index(out_index, 8u)], &overflow_state[0u], quantize(max(vw.y, 0.0), params.velocity_scale));
          saturating_add(&accum[accum_index(out_index, 9u)], &overflow_state[0u], quantize(max(-vw.y, 0.0), params.velocity_scale));
          saturating_add(&accum[accum_index(out_index, 10u)], &overflow_state[0u], quantize(max(vw.z, 0.0), params.velocity_scale));
          saturating_add(&accum[accum_index(out_index, 11u)], &overflow_state[0u], quantize(max(-vw.z, 0.0), params.velocity_scale));
          saturating_add(&accum[accum_index(out_index, 12u)], &overflow_state[0u], quantize(dot(vel, vel) * value, params.velocity_scale));
          // The moments need their own weight lane. The density lane cannot
          // serve as one: during the moments-only phase it is deliberately not
          // written, so the resolve would divide by zero and the correction
          // would silently vanish -- which is exactly what the first parity run
          // against the dense gather caught.
          saturating_add(&accum[accum_index(out_index, 13u)], &overflow_state[0u], quantize(value, params.velocity_scale));
        }
      }
    }
  }
}
`;

// Product events are a second source family feeding the same field. Each
// admitted event contributes one metaball at the surface's own strength -- not
// radius-scaled like a particle -- into density and palette only. Event row4.x
// is not yet closure-resolved from product_u for every route, so it cannot be
// used as authoritative render temperature. Events also carry no smear
// velocity moments.
const sphRenderFieldSourceLocalProductSplatWgsl = `
struct SourceLocalProductParams {
  product_event_count: u32,
  surface_count: u32,
  total_field_cells: u32,
  max_splat_cells_per_source: u32,
  field_padding: f32,
  ref_edge_m: f32,
  density_scale: f32,
  palette_scale: f32,
};

struct RenderProductHistoryGateParams {
  gate_required: u32,
  expected_magic: u32,
  expected_version: u32,
  expected_ready_status: u32,
  expected_generation: u32,
  expected_seal: u32,
  expected_row_capacity: u32,
  expected_row_stride_vec4: u32,
};

@group(0) @binding(0) var<storage, read> product_events: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> render_surfaces: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> accum: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> overflow_state: array<atomic<u32>>;
@group(0) @binding(4) var<uniform> params: SourceLocalProductParams;
@group(0) @binding(5) var<storage, read> product_history_control: array<u32>;
@group(0) @binding(6) var<uniform> product_history_gate: RenderProductHistoryGateParams;

${sphRenderProductHistoryGateWgsl}

const PRODUCT_EVENT_VEC4_STRIDE: u32 = 8u;
const MAX_U32_SAFE: u32 = 4294967040u;
const ACCUM_LANES: u32 = 15u;

fn accum_index(field_cell_index: u32, lane: u32) -> u32 {
  return field_cell_index * ACCUM_LANES + lane;
}

fn field_index_3d(x: u32, y: u32, z: u32, resolution: u32) -> u32 {
  return z * resolution * resolution + y * resolution + x;
}

fn quantize(value: f32, scale: f32) -> u32 {
  return u32(clamp(value * scale, 0.0, f32(MAX_U32_SAFE)));
}

fn smooth_palette_weight(ratio: f32) -> f32 {
  let t = clamp(ratio, 0.0, 1.0);
  return 1.0 - t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

fn saturating_add(
  destination: ptr<storage, atomic<u32>, read_write>,
  overflow: ptr<storage, atomic<u32>, read_write>,
  value: u32
) {
  // Single-instruction accumulation; see the note on the particle splat's copy.
  let previous = atomicAdd(destination, value);
  if (previous > MAX_U32_SAFE - value) {
    atomicStore(overflow, 1u);
  }
}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let event_index = global_id.x;
  let surface_index = global_id.y;
  if (surface_index >= params.surface_count) {
    return;
  }
  if (!source_local_product_history_ready()) {
    return;
  }
  let authenticated_product_event_count = select(
    params.product_event_count,
    product_history_control[3u],
    product_history_gate.gate_required != 0u
  );
  if (event_index >= authenticated_product_event_count) {
    return;
  }
  let e0 = product_events[event_index * PRODUCT_EVENT_VEC4_STRIDE];
  let e1 = product_events[event_index * PRODUCT_EVENT_VEC4_STRIDE + 1u];
  let e2 = product_events[event_index * PRODUCT_EVENT_VEC4_STRIDE + 2u];
  let e3 = product_events[event_index * PRODUCT_EVENT_VEC4_STRIDE + 3u];
  let e4 = product_events[event_index * PRODUCT_EVENT_VEC4_STRIDE + 4u];
  let status = e4.z;
  let material_id = e1.x;
  let phase_id = e2.w;
  let unplaced_mass_kg = e3.y;
  let s0 = render_surfaces[surface_index * 4u];
  let s1 = render_surfaces[surface_index * 4u + 1u];
  let s2 = render_surfaces[surface_index * 4u + 2u];
  // Same admission as the gather: placed events only, with mass still to
  // place, matching material, and a phase that either matches or is unset.
  if (status != 1.0 || !(unplaced_mass_kg > 0.0) || material_id != s0.x) { return; }
  if (phase_id > 0.0 && phase_id != s0.y) { return; }

  let field_offset = u32(s0.z);
  let field_cell_count = u32(s0.w);
  let resolution = max(u32(s1.x), 1u);
  let subtract = max(s1.z, 1.0e-12);
  let strength = s1.w;
  let support_norm = sqrt(max(strength / subtract - 0.000001, 0.0));
  let span = 1.0 - 2.0 * params.field_padding;
  let ref_edge = max(params.ref_edge_m, 1.0e-12);
  let inv_resolution = 1.0 / f32(resolution);
  let radius_cells = min(
    i32(resolution) - 1,
    i32(ceil(support_norm * f32(resolution))) + 1
  );
  let span_cells = radius_cells * 2 + 1;
  if (span_cells * span_cells * span_cells > i32(params.max_splat_cells_per_source)) {
    atomicStore(&overflow_state[0u], 1u);
    return;
  }
  let event_position = vec3<f32>(
    clamp(params.field_padding + (e0.x / ref_edge) * span, 0.001, 0.999),
    clamp(params.field_padding + (e0.y / ref_edge) * span, 0.001, 0.999),
    clamp(params.field_padding + (e0.z / ref_edge) * span, 0.001, 0.999)
  );
  let center = vec3<i32>(
    i32(clamp(floor(event_position.x * f32(resolution)), 0.0, f32(resolution - 1u))),
    i32(clamp(floor(event_position.y * f32(resolution)), 0.0, f32(resolution - 1u))),
    i32(clamp(floor(event_position.z * f32(resolution)), 0.0, f32(resolution - 1u)))
  );
  let color = vec3<f32>(s2.y, s2.z, s2.w);

  for (var dz = -radius_cells; dz <= radius_cells; dz = dz + 1) {
    let z_i = center.z + dz;
    if (z_i < 0 || z_i >= i32(resolution)) { continue; }
    for (var dy = -radius_cells; dy <= radius_cells; dy = dy + 1) {
      let y_i = center.y + dy;
      if (y_i < 0 || y_i >= i32(resolution)) { continue; }
      for (var dx = -radius_cells; dx <= radius_cells; dx = dx + 1) {
        let x_i = center.x + dx;
        if (x_i < 0 || x_i >= i32(resolution)) { continue; }
        let cell = vec3<f32>(
          f32(x_i) * inv_resolution,
          f32(y_i) * inv_resolution,
          f32(z_i) * inv_resolution
        );
        let delta = cell - event_position;
        let dist2 = dot(delta, delta);
        let value = strength / (0.000001 + dist2) - subtract;
        if (value <= 0.0) { continue; }
        let local_cell = field_index_3d(u32(x_i), u32(y_i), u32(z_i), resolution);
        if (local_cell >= field_cell_count) { continue; }
        let out_index = field_offset + local_cell;
        if (out_index >= params.total_field_cells) { continue; }
        let palette_weight = smooth_palette_weight(sqrt(dist2) / max(support_norm, 1.0e-6));
        saturating_add(&accum[accum_index(out_index, 0u)], &overflow_state[0u], quantize(value, params.density_scale));
        saturating_add(&accum[accum_index(out_index, 1u)], &overflow_state[0u], quantize(color.x * palette_weight, params.palette_scale));
        saturating_add(&accum[accum_index(out_index, 2u)], &overflow_state[0u], quantize(color.y * palette_weight, params.palette_scale));
        saturating_add(&accum[accum_index(out_index, 3u)], &overflow_state[0u], quantize(color.z * palette_weight, params.palette_scale));
      }
    }
  }
}
`;

const sphRenderFieldSourceLocalResolveWgsl = `
struct SourceLocalParams {
  particle_count: u32,
  surface_count: u32,
  total_field_cells: u32,
  max_splat_cells_per_source: u32,
  field_padding: f32,
  ref_edge_m: f32,
  density_scale: f32,
  palette_scale: f32,
  temperature_scale: f32,
  // Must mirror the splat struct exactly: both bind the same uniform buffer.
  render_smear_dt_s: f32,
  velocity_scale: f32,
  // 0 = single pass, everything (smear disabled).
  // 1 = velocity moments only, uncorrected distances.
  // 2 = density/palette/temperature only, corrected by each cell's smear.
  splat_phase: u32,
};

struct RenderProductHistoryGateParams {
  gate_required: u32,
  expected_magic: u32,
  expected_version: u32,
  expected_ready_status: u32,
  expected_generation: u32,
  expected_seal: u32,
  expected_row_capacity: u32,
  expected_row_stride_vec4: u32,
};

@group(0) @binding(0) var<storage, read> render_surfaces: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read_write> accum: array<atomic<u32>>;
@group(0) @binding(2) var<storage, read_write> render_field_cells: array<vec4<f32>>;
@group(0) @binding(3) var<uniform> params: SourceLocalParams;
@group(0) @binding(4) var<storage, read> product_history_control: array<u32>;
@group(0) @binding(5) var<uniform> product_history_gate: RenderProductHistoryGateParams;

${sphRenderProductHistoryGateWgsl}

const ACCUM_LANES: u32 = 15u;
const SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K: f32 = 8192.0;
const SOURCE_LOCAL_TEMPERATURE_RANGE_K: f32 = 1048576.0;

fn surface_row0(surface_index: u32) -> vec4<f32> {
  return render_surfaces[surface_index * 4u];
}

fn accum_index(field_cell_index: u32, lane: u32) -> u32 {
  return field_cell_index * ACCUM_LANES + lane;
}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let cell_index = global_id.x;
  let surface_index = global_id.y;
  if (surface_index >= params.surface_count) { return; }
  let s0 = surface_row0(surface_index);
  let field_offset = u32(s0.z);
  let field_cell_count = u32(s0.w);
  if (cell_index >= field_cell_count) { return; }
  let out_index = field_offset + cell_index;
  if (out_index >= params.total_field_cells) { return; }

  // The field may be a caller-owned pool containing the previous frame. A
  // non-READY, FAILED, forged, or mismatched product-history view therefore
  // has to overwrite both rows explicitly; merely skipping splats would let
  // stale presentation data survive.
  if (!source_local_product_history_ready()) {
    render_field_cells[out_index * 2u] = vec4<f32>(0.0);
    render_field_cells[out_index * 2u + 1u] = vec4<f32>(0.0);
    return;
  }

  let density = f32(atomicLoad(&accum[accum_index(out_index, 0u)])) / max(params.density_scale, 1.0);
  let palette = vec3<f32>(
    f32(atomicLoad(&accum[accum_index(out_index, 1u)])) / max(params.palette_scale, 1.0),
    f32(atomicLoad(&accum[accum_index(out_index, 2u)])) / max(params.palette_scale, 1.0),
    f32(atomicLoad(&accum[accum_index(out_index, 3u)])) / max(params.palette_scale, 1.0)
  );
  let temperature_weight = f32(atomicLoad(&accum[accum_index(out_index, 5u)])) / max(params.temperature_scale, 1.0);
  let temperature_low_weighted = f32(atomicLoad(&accum[accum_index(out_index, 4u)])) / max(params.temperature_scale, 1.0);
  let temperature_high_weighted = f32(atomicLoad(&accum[accum_index(out_index, 14u)])) / max(params.temperature_scale, 1.0);
  let mean_temperature_k = select(
    0.0,
    (
      SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K * temperature_low_weighted
      + (SOURCE_LOCAL_TEMPERATURE_RANGE_K - SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K)
        * temperature_high_weighted
    ) / max(temperature_weight, 1.0e-6),
    temperature_weight > 0.0
  );
  // Splash-shard smear: per-cell velocity dispersion from the moment lanes.
  //
  // sigma_v^2 = <|v|^2> - |<v>|^2, with both means weighted by the same
  // positive metaball value the density uses, so lane 0 is the weight. The
  // signed components arrive split into positive and negative halves because
  // the accumulator is unsigned; recombining is a subtraction.
  //
  // The gather applies the correction as dist^2 + (sigma_v * dt)^2 in
  // normalized field units, so the dispersion is converted with the same
  // span/ref_edge scale the splat uses for positions. Dispersion is zero for a
  // coherent or single-particle cell, so only cells bridging diverging
  // droplets are corrected -- matching the gather's behaviour exactly.
  var smear_sq = 0.0;
  let moment_weight = f32(atomicLoad(&accum[accum_index(out_index, 13u)]))
    / max(params.velocity_scale, 1.0);
  if (params.render_smear_dt_s > 0.0 && moment_weight > 0.0) {
    let inv_velocity_scale = 1.0 / max(params.velocity_scale, 1.0);
    let mean_v = vec3<f32>(
      (f32(atomicLoad(&accum[accum_index(out_index, 6u)]))
        - f32(atomicLoad(&accum[accum_index(out_index, 7u)]))) * inv_velocity_scale,
      (f32(atomicLoad(&accum[accum_index(out_index, 8u)]))
        - f32(atomicLoad(&accum[accum_index(out_index, 9u)]))) * inv_velocity_scale,
      (f32(atomicLoad(&accum[accum_index(out_index, 10u)]))
        - f32(atomicLoad(&accum[accum_index(out_index, 11u)]))) * inv_velocity_scale
    ) / moment_weight;
    let mean_v2 = (f32(atomicLoad(&accum[accum_index(out_index, 12u)])) * inv_velocity_scale)
      / moment_weight;
    let variance = max(mean_v2 - dot(mean_v, mean_v), 0.0);
    let span = 1.0 - 2.0 * params.field_padding;
    let normalized_sigma = sqrt(variance) * span / max(params.ref_edge_m, 1.0e-12);
    let smear = normalized_sigma * params.render_smear_dt_s;
    smear_sq = smear * smear;
  }
  render_field_cells[out_index * 2u] = vec4<f32>(density, palette);
  render_field_cells[out_index * 2u + 1u] = vec4<f32>(mean_temperature_k, smear_sq, 0.0, 0.0);
}
`;

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function assertRenderFieldSurfaceTable(surfaceTable) {
  if (
    surfaceTable?.schema !== ULG_SPH_GPU_RENDER_FIELD_SCHEMA
    || !(surfaceTable.records instanceof Float32Array)
  ) {
    throw new TypeError('source-local render field requires a render-field surface table');
  }
}

// The atomic accumulator is totalFieldCells * ACCUM_LANES u32 -- about 53 MB
// at 884,736 cells and 15 lanes. Allocating it from a zero-filled Uint32Array
// per build meant a 53 MB host allocation and a 53 MB host-to-device upload
// every frame, which is the opposite of keeping the field GPU-resident, and it
// got worse each time a lane was added. The buffer is now created once per
// device and zeroed on the device with clearBuffer.
const sourceLocalAccumBufferPool = new WeakMap();

function acquireSourceLocalAccumBuffer(device, byteLength) {
  const size = Math.max(4, byteLength);
  const pooled = sourceLocalAccumBufferPool.get(device) ?? null;
  if (pooled && !pooled.inUse && pooled.byteLength >= size) {
    pooled.inUse = true;
    return { buffer: pooled.buffer, pooled: true, byteLength: size };
  }
  if (pooled?.inUse) {
    // Re-entrant build (a comparison run encoding while another is live). Give
    // it a private buffer rather than letting two encoders scatter into one.
    return {
      buffer: device.createBuffer({
        label: 'ulg-sph-render-field-source-local-accum-private',
        size,
        usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
      }),
      pooled: false,
      byteLength: size
    };
  }
  pooled?.buffer?.destroy?.();
  const buffer = device.createBuffer({
    label: 'ulg-sph-render-field-source-local-accum',
    size,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  sourceLocalAccumBufferPool.set(device, { buffer, byteLength: size, inUse: true });
  return { buffer, pooled: true, byteLength: size };
}

function releaseSourceLocalAccumBuffer(device, handle) {
  if (!handle) return;
  if (!handle.pooled) {
    handle.buffer?.destroy?.();
    return;
  }
  const pooled = sourceLocalAccumBufferPool.get(device);
  if (pooled?.buffer === handle.buffer) pooled.inUse = false;
}

// A pooled buffer holds the previous build's counts, so it must be zeroed
// before the splat scatters into it. clearBuffer does that on the device;
// without it the field would accumulate across frames.
function encodeSourceLocalAccumClear(encoder, device, handle) {
  if (typeof encoder.clearBuffer === 'function') {
    encoder.clearBuffer(handle.buffer, 0, handle.byteLength);
    return 'encoder-clear-buffer';
  }
  device.queue.writeBuffer(handle.buffer, 0, new Uint32Array(handle.byteLength / 4));
  return 'queue-write-zero-fill';
}

function writeStorageBuffer(device, label, data, extraUsage = 0) {
  const byteLength = Math.max(4, data.byteLength);
  const buffer = device.createBuffer({
    label,
    size: byteLength,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | extraUsage
  });
  if (data.byteLength > 0) device.queue.writeBuffer(buffer, 0, data);
  return buffer;
}

// WebGPU zero-initialises every buffer it creates, so passing a zero-filled
// typed array to writeStorageBuffer allocates N bytes on the host and uploads
// them over the bus to overwrite zeros with zeros. At field sizes that is tens
// of megabytes per frame. Use this wherever the initial contents are zero.
function createZeroedStorageBuffer(device, label, byteLength, extraUsage = 0) {
  return device.createBuffer({
    label,
    size: Math.max(4, byteLength),
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | extraUsage
  });
}

function createSourceLocalParamsArray({
  particleCount,
  surfaceCount,
  totalFieldCells,
  maxSplatCellsPerSource,
  fieldPadding,
  refEdgeM,
  renderSmearDtS = 0
}) {
  const buffer = new ArrayBuffer(48);
  const view = new DataView(buffer);
  view.setUint32(0, particleCount, true);
  view.setUint32(4, surfaceCount, true);
  view.setUint32(8, totalFieldCells, true);
  view.setUint32(12, maxSplatCellsPerSource, true);
  view.setFloat32(16, fieldPadding, true);
  view.setFloat32(20, refEdgeM, true);
  view.setFloat32(24, SOURCE_LOCAL_DENSITY_SCALE, true);
  view.setFloat32(28, SOURCE_LOCAL_PALETTE_SCALE, true);
  view.setFloat32(32, SOURCE_LOCAL_TEMPERATURE_SCALE, true);
  // Zero here switches the velocity-moment lanes off in the splat, so a scene
  // without smear pays none of their atomics.
  view.setFloat32(36, Math.max(0, finiteNumber(renderSmearDtS, 0)), true);
  view.setFloat32(40, SOURCE_LOCAL_VELOCITY_SCALE, true);
  view.setUint32(44, SPLAT_PHASE_SINGLE, true);
  return buffer;
}

function createSourceLocalProductParamsArray({
  productEventCount,
  surfaceCount,
  totalFieldCells,
  maxSplatCellsPerSource,
  fieldPadding,
  refEdgeM
}) {
  const buffer = new ArrayBuffer(32);
  const view = new DataView(buffer);
  view.setUint32(0, productEventCount, true);
  view.setUint32(4, surfaceCount, true);
  view.setUint32(8, totalFieldCells, true);
  view.setUint32(12, maxSplatCellsPerSource, true);
  view.setFloat32(16, fieldPadding, true);
  view.setFloat32(20, refEdgeM, true);
  view.setFloat32(24, SOURCE_LOCAL_DENSITY_SCALE, true);
  view.setFloat32(28, SOURCE_LOCAL_PALETTE_SCALE, true);
  return buffer;
}

function createSourceLocalProductHistoryGateParamsArray(descriptor = null) {
  // This 32-byte expected-values record is shared unchanged by particle splat,
  // product splat, and resolve. The host/nonresident path is intentionally all
  // zero with gateRequired=0; only a module-authenticated resident descriptor
  // may enable the GPU commit gate.
  const words = new Uint32Array(8);
  if (!descriptor) return words;
  words[0] = 1;
  words[1] = descriptor.expectedMagic;
  words[2] = descriptor.expectedVersion;
  words[3] = descriptor.expectedReadyStatus;
  words[4] = descriptor.expectedGeneration;
  words[5] = descriptor.expectedSeal;
  words[6] = descriptor.expectedRowCapacity;
  words[7] = descriptor.expectedRowStrideVec4;
  return words;
}

async function readBuffer(device, sourceBuffer, byteLength, label) {
  const readBuffer = device.createBuffer({
    label,
    size: Math.max(4, byteLength),
    usage: GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.MAP_READ
  });
  const encoder = device.createCommandEncoder();
  encoder.copyBufferToBuffer(sourceBuffer, 0, readBuffer, 0, Math.max(4, byteLength));
  device.queue.submit([encoder.finish()]);
  await readBuffer.mapAsync(GPU_MAP_MODE.READ);
  const bytes = readBuffer.getMappedRange().slice(0, byteLength);
  readBuffer.unmap();
  readBuffer.destroy?.();
  return bytes;
}

function estimateSourceLocalFieldVisits(surfaceTable, particleCount) {
  const sources = Math.max(0, Math.round(finiteNumber(particleCount, 0)));
  let estimatedCellVisits = 0;
  for (const surface of surfaceTable.metadata || []) {
    const resolution = Math.max(1, Math.round(finiteNumber(surface.resolution, 1)));
    const fieldCellCount = Math.max(0, Math.round(finiteNumber(surface.fieldCellCount, resolution ** 3)));
    const subtract = Math.max(1e-12, finiteNumber(surface.subtract, 1e-12));
    const supportNorm = Math.sqrt(Math.max(0, Math.abs(finiteNumber(surface.strength, 0)) / subtract));
    const radiusCells = Math.min(resolution - 1, Math.ceil(supportNorm * resolution) + 1);
    estimatedCellVisits += Math.min(fieldCellCount, (radiusCells * 2 + 1) ** 3) * sources;
  }
  const denseCellParticlePairs = Math.max(0, Math.round(finiteNumber(surfaceTable.totalFieldCells, 0))) * sources;
  return {
    sourceCount: sources,
    estimatedCellVisits,
    denseCellParticlePairs,
    estimatedVisitRatio: denseCellParticlePairs > 0
      ? estimatedCellVisits / denseCellParticlePairs
      : 0
  };
}

function fallbackReason({
  sourceLocalMode,
  readbackMode,
  renderSmearDtS,
  productEventRows,
  productEventBuffer,
  productEventCount,
  dispersedMediumOptics,
  dispersedMediumOpticsRows,
  dispersedMediumOpticsBuffer,
  dispersedMediumOpticsAuthority,
  renderRowsSource,
  schroederSpatialSourceFamily,
  targetFieldRowsBuffer,
  retainFieldRowsBuffer,
  retainSurfaceBuffer,
  hasQueueFence,
  renderRowsBuffer,
  waitForQueueCompletion,
  deferCleanup,
  useQueueFenceForCleanup
}) {
  if (sourceLocalMode === SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_DISABLED) return 'source-local-disabled';
  const shadowMode = sourceLocalMode === SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_SHADOW;
  const diagnosticNoReadbackMode = sourceLocalMode
    === SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_DIAGNOSTIC_NO_READBACK;
  const productionMode = sourceLocalMode === SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_PRODUCTION;
  if (!shadowMode && !diagnosticNoReadbackMode && !productionMode) {
    return 'source-local-mode-not-supported';
  }
  if (shadowMode && readbackMode !== FULL_READBACK_MODE) {
    return 'shadow-parity-requires-full-readback';
  }
  if (diagnosticNoReadbackMode && readbackMode !== NO_FULL_READBACK_MODE) {
    return 'diagnostic-no-readback-requires-no-full-readback';
  }
  // Velocity smear is admitted. The four-pass sequence is verified against the
  // dense gather by the native parity arm, on both cases that matter: a single
  // particle, where dispersion is zero by construction and the sequence must
  // not perturb the field, and two diverging particles, where the correction
  // actually engages and the result still lands within 1e-3.
  // Product events are handled by their own splat pass, which mirrors the
  // gather's admission rule and contributes to density and palette only.
  if ((productEventRows || productEventBuffer) && !(finiteNumber(productEventCount, 0) >= 0)) {
    return 'product-event-count-required';
  }
  // The source-local splat ABI does not yet carry the dense particle-aligned
  // dispersed-medium moment sidecar. Route the exact original options through
  // the dense kernel so production never silently substitutes legacy
  // material/phase metaballs for optical-depth geometry.
  if (
    dispersedMediumOptics
    || dispersedMediumOpticsRows
    || dispersedMediumOpticsBuffer
    || dispersedMediumOpticsAuthority
    || sphGpuParticleUploadAdvertisesDispersedMediumOptics(renderRowsSource)
  ) {
    return 'dispersed-medium-optics-require-dense-field';
  }
  // Successor lineage is a provenance requirement rather than field maths: the
  // dense path authenticates that the render rows really came from the named
  // Schroeder spatial source family before it will build a field from them.
  // A composite successor field must preserve the product-history commit gate
  // in its published lineage. The source-local result still publishes only a
  // non-Schroeder diagnostic lineage, so route every branded composite through
  // the dense builder, which authenticates and retains both source families.
  if (schroederSpatialSourceFamily
    && (productEventRows || productEventBuffer || finiteNumber(productEventCount, 0) > 0)) {
    return 'successor-composite-product-events-require-dense-authenticated-lineage';
  }
  // Only production publishes into a caller-owned pooled buffer. Shadow builds
  // its own so a comparison against the dense field cannot disturb what the
  // renderer is showing.
  if (targetFieldRowsBuffer && !productionMode) {
    return 'shadow-mode-does-not-publish-pooled-output';
  }
  if (productionMode && !targetFieldRowsBuffer) {
    return 'production-requires-a-pooled-field-rows-target';
  }
  if (diagnosticNoReadbackMode && !retainFieldRowsBuffer) {
    return 'diagnostic-no-readback-requires-retained-field-buffer';
  }
  if (diagnosticNoReadbackMode && !retainSurfaceBuffer) {
    return 'diagnostic-no-readback-requires-retained-surface-buffer';
  }
  if (diagnosticNoReadbackMode && !hasQueueFence) {
    return 'diagnostic-no-readback-requires-queue-fence';
  }
  if (diagnosticNoReadbackMode && renderRowsBuffer) {
    return 'diagnostic-no-readback-requires-owned-render-rows';
  }
  if (
    diagnosticNoReadbackMode
    && !waitForQueueCompletion
    && (!deferCleanup || !useQueueFenceForCleanup)
  ) {
    return 'diagnostic-no-readback-requires-queue-fenced-cleanup';
  }
  return null;
}

function sourceLocalFallbackResult(denseResult, reason) {
  return {
    ...denseResult,
    sourceLocalSchema: SPH_RENDER_FIELD_SOURCE_LOCAL_SCHEMA,
    sourceLocalStrategy: 'dense-fallback',
    sourceLocalShadowOnly: true,
    sourceLocalFallbackReason: reason,
    sourceLocalEligible: false,
    sourceLocalUsableForPresentation: false
  };
}

function attachSourceLocalDiagnosticRetainedBufferLeases({
  result,
  fieldRowsBuffer,
  fieldRowByteLength,
  surfaceBuffer,
  surfaceTable,
  queueFencePromise = null
}) {
  const ledger = createResidentBufferLeaseLedger({
    ledgerId: `sph-render-field-source-local-diagnostic:${surfaceTable.surfaceCount}:${surfaceTable.totalFieldCells}:buffer-leases`,
    stateKey: 'sph-render-field-source-local-diagnostic',
    scope: 'sph-render-field-source-local-diagnostic-buffer-leases'
  });
  const inspectionLeaseIds = [];
  const queueFenceLeaseIds = [];
  const registerRetainedBuffer = ({
    resourceKey,
    resourceKind,
    buffer,
    byteLength,
    rowCount,
    expectedConsumers,
    queueFenceProtected = false
  }) => {
    registerResidentBufferResource(ledger, {
      resourceKey,
      resourceKind,
      stateFamily: 'render-field-source-local-diagnostic',
      ownerStage: 'source-local-render-field-diagnostic',
      producerStage: 'source-local-render-field-diagnostic',
      source: 'buildSphRenderFieldSourceLocalWebGpu',
      status: 'resident-source-local-render-field-buffer-retained',
      retained: true,
      byteLength,
      rowCount,
      bufferLabel: buffer?.label,
      expectedConsumers
    });
    for (const consumerStage of expectedConsumers) {
      const lease = addResidentBufferLease(ledger, {
        resourceKey,
        consumerStage,
        reason: 'retained-source-local-diagnostic-buffer'
      });
      inspectionLeaseIds.push(lease.leaseId);
    }
    if (queueFenceProtected) {
      const queueFenceLease = addResidentBufferLease(ledger, {
        resourceKey,
        consumerStage: 'source-local-diagnostic-gpu-queue-fence',
        reason: 'submitted-source-local-diagnostic-work'
      });
      queueFenceLeaseIds.push(queueFenceLease.leaseId);
    }
  };
  const fieldRowsResourceKey = `source-local-render-field:field-rows:${surfaceTable.totalFieldCells}:${fieldRowByteLength}`;
  const surfaceTableResourceKey = `source-local-render-field:surface-table:${surfaceTable.surfaceCount}:${surfaceTable.records.byteLength}`;
  registerRetainedBuffer({
    resourceKey: fieldRowsResourceKey,
    resourceKind: 'render-field-rows-buffer',
    buffer: fieldRowsBuffer,
    byteLength: fieldRowByteLength,
    rowCount: surfaceTable.totalFieldCells,
    expectedConsumers: ['source-local-diagnostic-inspection'],
    queueFenceProtected: Boolean(queueFencePromise)
  });
  registerRetainedBuffer({
    resourceKey: surfaceTableResourceKey,
    resourceKind: 'render-field-surface-table-buffer',
    buffer: surfaceBuffer,
    byteLength: surfaceTable.records.byteLength,
    rowCount: surfaceTable.surfaceCount,
    expectedConsumers: ['source-local-diagnostic-inspection'],
    queueFenceProtected: Boolean(queueFencePromise)
  });

  const refreshLeaseSummary = () => {
    result.residentBufferLeaseSummary = summarizeResidentBufferLeaseLedger(ledger);
    result.residentBufferLeaseLedgerStatus = result.residentBufferLeaseSummary.status;
    result.residentBufferLeaseResourceCount = result.residentBufferLeaseSummary.resourceCount;
    result.residentBufferLeaseActiveLeaseCount = result.residentBufferLeaseSummary.activeLeaseCount;
    return result.residentBufferLeaseSummary;
  };
  const destroyedResourceKeys = new Set();
  const destroyBufferOnce = (resourceKey, buffer) => {
    if (destroyedResourceKeys.has(resourceKey)) return;
    destroyedResourceKeys.add(resourceKey);
    buffer?.destroy?.();
  };

  result.residentBufferLeaseLedger = ledger;
  refreshLeaseSummary();
  result.releaseRenderFieldBufferLeases = ({ status = 'released' } = {}) => {
    for (const leaseId of inspectionLeaseIds) {
      releaseResidentBufferLease(ledger, leaseId, { status });
    }
    return refreshLeaseSummary();
  };
  result.destroyRenderFieldBuffers = ({
    force = false,
    releaseLeases = false,
    reason = 'source-local-render-field-diagnostic-buffer-cleanup'
  } = {}) => {
    if (releaseLeases) result.releaseRenderFieldBufferLeases();
    destroyResidentBufferWithLease(ledger, fieldRowsResourceKey, () => {
      destroyBufferOnce(fieldRowsResourceKey, fieldRowsBuffer);
    }, { force, reason });
    destroyResidentBufferWithLease(ledger, surfaceTableResourceKey, () => {
      destroyBufferOnce(surfaceTableResourceKey, surfaceBuffer);
    }, { force, reason });
    return refreshLeaseSummary();
  };
  if (queueFencePromise) {
    result.sourceLocalQueueFenceStatus = 'queue-fence-pending';
    Promise.resolve(queueFencePromise)
      .then(
        () => 'queue-fence-completed',
        () => 'queue-fence-rejected'
      )
      .then((status) => {
        for (const leaseId of queueFenceLeaseIds) {
          releaseResidentBufferLease(ledger, leaseId, { status });
        }
        result.sourceLocalQueueFenceStatus = status;
        refreshLeaseSummary();
      });
  } else {
    result.sourceLocalQueueFenceStatus = 'queue-work-completed';
  }
  return result;
}

/**
 * Build a generic source-local render field for parity inspection only.
 *
 * It intentionally routes presentation-facing calls to the exact dense native
 * builder.  A distinct diagnostic-no-readback mode can retain an owned field
 * and surface artifact for lifetime/queue-fence proof, but it is never a
 * presentation candidate in this slice.
 */
export async function buildSphRenderFieldSourceLocalWebGpu(options = {}) {
  const {
    device,
    renderRows,
    renderRowsBuffer = null,
    renderRowsSource = null,
    schroederSpatialSourceFamily = renderRowsSource?.schroederSpatialSourceFamily ?? null,
    dispersedMediumOptics = null,
    dispersedMediumOpticsRows = null,
    dispersedMediumOpticsBuffer = null,
    dispersedMediumOpticsAuthority = null,
    productEventRows = null,
    productEventBuffer = null,
    productEventSource = null,
    surfaceTable,
    particleCount = null,
    productEventCount = null,
    fieldPadding = 0.22,
    refEdgeM = 10,
    renderSmearDtS = 0,
    readbackMode = FULL_READBACK_MODE,
    retainFieldRowsBuffer = false,
    retainSurfaceBuffer = false,
    waitForQueueCompletion = true,
    deferCleanup = true,
    useQueueFenceForCleanup = true,
    targetFieldRowsBuffer = null,
    sourceLocalMode = SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_SHADOW,
    // Opt-in, diagnostic cadence only. Production leaves this false so the
    // render path performs no readback whatsoever.
    overflowEvidenceReadback = false,
    maxSplatCellsPerSource = DEFAULT_MAX_SPLAT_CELLS_PER_SOURCE
  } = options;

  if (!device?.createBuffer || !device.queue?.writeBuffer) {
    throw new TypeError('buildSphRenderFieldSourceLocalWebGpu requires a WebGPU-like device');
  }
  if (!renderRowsBuffer && !(renderRows instanceof Float32Array)) {
    throw new TypeError('source-local render field requires renderRows or renderRowsBuffer');
  }
  if (renderRows && renderRows.length % SPH_GPU_RENDER_ROW_FLOATS !== 0) {
    throw new RangeError('SPH render rows length must align to the render row stride');
  }
  assertRenderFieldSurfaceTable(surfaceTable);

  const resolvedParticleCount = Math.max(0, Math.round(finiteNumber(
    particleCount ?? (renderRows?.length ? renderRows.length / SPH_GPU_RENDER_ROW_FLOATS : 0),
    0
  )));
  const resolvedProductEventCount = Math.max(0, Math.round(finiteNumber(
    productEventCount ?? (productEventRows?.length
      ? productEventRows.length / SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS
      : 0),
    0
  )));
  const productEventLiveCountDescriptor = productEventBuffer
    && productEventSource
    ? productEventLiveCountCopyDescriptor(productEventSource, device)
    : null;
  if (
    (
      productEventSource?.productEventLiveCountAuthority
      || residentProductEventCountAuthorityRegistered(productEventSource)
    )
    && !productEventLiveCountDescriptor
  ) {
    throw new TypeError(
      'Source-local render field rejected a torn product-event live-count authority'
    );
  }
  if (
    productEventLiveCountDescriptor
    && (
      !validateProductEventLiveCountCopyDescriptor(
        productEventLiveCountDescriptor,
        { handle: productEventSource, device }
      )
      || !(Number(productEventBuffer?.size)
        >= resolvedProductEventCount
          * SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS
          * Float32Array.BYTES_PER_ELEMENT)
      || productEventSource.productEventBuffer !== productEventBuffer
      || productEventLiveCountDescriptor.controlBuffer == null
      || productEventLiveCountDescriptor.controlPrefixByteLength
        !== SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_PREFIX_BYTES
      || productEventLiveCountDescriptor.hostObserved !== false
      || productEventLiveCountDescriptor.expectedRowCapacity
        !== resolvedProductEventCount
      || productEventLiveCountDescriptor.expectedRowStrideVec4
        !== SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS / 4
      || productEventLiveCountDescriptor.rowCapacity
        !== resolvedProductEventCount
      || productEventLiveCountDescriptor.rowStrideFloats
        !== SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS
    )
  ) {
    throw new TypeError(
      'Source-local render field GPU live-count authority does not match its product-event buffer capacity and row ABI'
    );
  }
  const reason = fallbackReason({
    sourceLocalMode,
    readbackMode,
    renderSmearDtS,
    productEventRows,
    productEventBuffer,
    productEventCount: resolvedProductEventCount,
    dispersedMediumOptics,
    dispersedMediumOpticsRows,
    dispersedMediumOpticsBuffer,
    dispersedMediumOpticsAuthority,
    renderRowsSource,
    schroederSpatialSourceFamily,
    targetFieldRowsBuffer,
    retainFieldRowsBuffer,
    retainSurfaceBuffer,
    hasQueueFence: Boolean(device.queue?.onSubmittedWorkDone),
    renderRowsBuffer,
    waitForQueueCompletion,
    deferCleanup,
    useQueueFenceForCleanup
  });
  if (reason) {
    const denseResult = await buildSphRenderFieldWebGpu(options);
    return sourceLocalFallbackResult(denseResult, reason);
  }
  if (resolvedParticleCount <= 0) {
    const denseResult = await buildSphRenderFieldWebGpu(options);
    return sourceLocalFallbackResult(denseResult, 'source-local-requires-explicit-particle-count');
  }

  const fieldRowByteLength = surfaceTable.totalFieldCells
    * SPH_GPU_RENDER_FIELD_CELL_FLOATS
    * Float32Array.BYTES_PER_ELEMENT;
  const borrowedRenderRowsBuffer = renderRowsBuffer || null;
  const sourceRowsBuffer = borrowedRenderRowsBuffer || writeStorageBuffer(
    device,
    'ulg-sph-render-field-source-local-render-rows',
    renderRows,
    GPU_BUFFER_USAGE.COPY_SRC
  );
  const productHistoryControlBufferOwned = !productEventLiveCountDescriptor;
  const productHistoryControlBuffer = productEventLiveCountDescriptor?.controlBuffer
    || createZeroedStorageBuffer(
      device,
      'ulg-sph-render-field-source-local-product-history-control-disabled',
      SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_PREFIX_BYTES
    );
  const productHistoryGateParamsBuffer = device.createBuffer({
    label: 'ulg-sph-render-field-source-local-product-history-gate-params',
    size: 32,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  device.queue.writeBuffer(
    productHistoryGateParamsBuffer,
    0,
    createSourceLocalProductHistoryGateParamsArray(
      productEventLiveCountDescriptor
    )
  );
  const productHistoryControlResource = {
    buffer: productHistoryControlBuffer,
    offset: productEventLiveCountDescriptor?.controlOffsetBytes ?? 0,
    size: SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_PREFIX_BYTES
  };
  const surfaceBuffer = writeStorageBuffer(
    device,
    'ulg-sph-render-field-source-local-surfaces',
    surfaceTable.records,
    GPU_BUFFER_USAGE.COPY_SRC
  );
  const accumHandle = acquireSourceLocalAccumBuffer(
    device,
    surfaceTable.totalFieldCells * SOURCE_LOCAL_ACCUM_LANES * 4
  );
  const accumBuffer = accumHandle.buffer;
  const overflowBuffer = writeStorageBuffer(
    device,
    'ulg-sph-render-field-source-local-overflow',
    new Uint32Array(1),
    GPU_BUFFER_USAGE.COPY_SRC
  );
  // Production writes straight into the caller's pooled buffer; every other
  // mode allocates its own so a comparison run cannot disturb what the renderer
  // is currently presenting.
  const productionMode = sourceLocalMode === SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_PRODUCTION;
  const ownsFieldRowsBuffer = !productionMode;
  const fieldRowsBuffer = productionMode
    ? targetFieldRowsBuffer
    : createZeroedStorageBuffer(
      device,
      'ulg-sph-render-field-source-local-cells',
      surfaceTable.totalFieldCells * SPH_GPU_RENDER_FIELD_CELL_FLOATS * Float32Array.BYTES_PER_ELEMENT,
      GPU_BUFFER_USAGE.COPY_SRC
    );
  const paramsBuffer = device.createBuffer({
    label: 'ulg-sph-render-field-source-local-params',
    size: 48,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  if (schroederSpatialSourceFamily) {
    // Same checks, same order, same error text as the dense builder. A weaker
    // check here would make the source-local path a way to bypass successor
    // authentication rather than an equivalent implementation of it.
    if (
      renderRowsSource?.schroederSpatialSourceFamily !== schroederSpatialSourceFamily
      || renderRowsSource?.particleCount !== resolvedParticleCount
      || renderRowsBuffer == null
    ) {
      throw new TypeError(
        'successor render field requires exact branded render rows and no unauthenticated product-event source'
      );
    }
    resolveSchroederSpatialSuccessorSourceFamily(
      schroederSpatialSourceFamily,
      { device, particleCount: resolvedParticleCount }
    );
    if (!validateSphRenderRowsSuccessorSourceLineage(
      renderRowsSource,
      {
        device,
        sourceFamily: schroederSpatialSourceFamily,
        particleCount: resolvedParticleCount,
        renderRowsBuffer,
        renderRows: renderRowsBuffer ? null : renderRows
      }
    )) {
      throw new TypeError(
        'successor render field requires module-authenticated render-row derivation'
      );
    }
  }
  const resolvedRenderSmearDtS = Math.max(0, finiteNumber(renderSmearDtS, 0));
  const resolvedMaxSplatCellsPerSource = Math.max(
    1,
    Math.min(16_777_216, Math.round(finiteNumber(
      maxSplatCellsPerSource,
      DEFAULT_MAX_SPLAT_CELLS_PER_SOURCE
    )))
  );
  const baseParamsBytes = createSourceLocalParamsArray({
    particleCount: resolvedParticleCount,
    surfaceCount: surfaceTable.surfaceCount,
    totalFieldCells: surfaceTable.totalFieldCells,
    maxSplatCellsPerSource: resolvedMaxSplatCellsPerSource,
    fieldPadding,
    refEdgeM,
    renderSmearDtS: resolvedRenderSmearDtS
  });
  device.queue.writeBuffer(paramsBuffer, 0, baseParamsBytes);

  const splatPipelineState = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-sph-render-field-source-local-shadow-splat-v6-dual-temperature-range',
    label: 'ulg-sph-render-field-source-local-shadow-splat',
    code: sphRenderFieldSourceLocalSplatWgsl,
    entryPoint: 'main',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'uniform'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'read-only-storage'),
      computeBufferBinding(7, 'uniform')
    ]
  });
  const splatBindGroup = createCachedExplicitBindGroup(device, {
    label: 'ulg-sph-render-field-source-local-shadow-splat-bg',
    layout: splatPipelineState.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: sourceRowsBuffer } },
      { binding: 1, resource: { buffer: surfaceBuffer } },
      { binding: 2, resource: { buffer: accumBuffer } },
      { binding: 3, resource: { buffer: overflowBuffer } },
      { binding: 4, resource: { buffer: paramsBuffer } },
      { binding: 5, resource: { buffer: fieldRowsBuffer } },
      { binding: 6, resource: productHistoryControlResource },
      { binding: 7, resource: { buffer: productHistoryGateParamsBuffer } }
    ]
  });
  const resolvePipelineState = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-sph-render-field-source-local-shadow-resolve-v5-dual-temperature-range',
    label: 'ulg-sph-render-field-source-local-shadow-resolve',
    code: sphRenderFieldSourceLocalResolveWgsl,
    entryPoint: 'main',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'storage'),
      computeBufferBinding(3, 'uniform'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'uniform')
    ]
  });
  const resolveBindGroup = createCachedExplicitBindGroup(device, {
    label: 'ulg-sph-render-field-source-local-shadow-resolve-bg',
    layout: resolvePipelineState.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: surfaceBuffer } },
      { binding: 1, resource: { buffer: accumBuffer } },
      { binding: 2, resource: { buffer: fieldRowsBuffer } },
      { binding: 3, resource: { buffer: paramsBuffer } },
      { binding: 4, resource: productHistoryControlResource },
      { binding: 5, resource: { buffer: productHistoryGateParamsBuffer } }
    ]
  });

  const encoder = device.createCommandEncoder();
  const accumClearMethod = encodeSourceLocalAccumClear(encoder, device, accumHandle);
  const splatWorkgroups = [
    Math.max(1, Math.ceil(resolvedParticleCount / 64)),
    Math.max(1, surfaceTable.surfaceCount)
  ];
  const resolveWorkgroups = [
    Math.max(1, Math.ceil(Math.max(1, surfaceTable.maxFieldCellCount) / 64)),
    Math.max(1, surfaceTable.surfaceCount)
  ];
  const splatBindGroupForParams = (phaseParamsBuffer) => createCachedExplicitBindGroup(device, {
    label: 'ulg-sph-render-field-source-local-shadow-splat-phase-bg',
    layout: splatPipelineState.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: sourceRowsBuffer } },
      { binding: 1, resource: { buffer: surfaceBuffer } },
      { binding: 2, resource: { buffer: accumBuffer } },
      { binding: 3, resource: { buffer: overflowBuffer } },
      { binding: 4, resource: { buffer: phaseParamsBuffer } },
      { binding: 5, resource: { buffer: fieldRowsBuffer } },
      { binding: 6, resource: productHistoryControlResource },
      { binding: 7, resource: { buffer: productHistoryGateParamsBuffer } }
    ]
  });
  const phaseBuffers = resolvedRenderSmearDtS > 0
    ? {
      moments: createPhaseParamsBuffer(
        device,
        'ulg-sph-render-field-source-local-params-moments',
        baseParamsBytes,
        SPLAT_PHASE_MOMENTS_ONLY
      ),
      primary: createPhaseParamsBuffer(
        device,
        'ulg-sph-render-field-source-local-params-primary',
        baseParamsBytes,
        SPLAT_PHASE_SMEARED_PRIMARY
      )
    }
    : null;
  const phaseBindGroups = phaseBuffers
    ? {
      moments: splatBindGroupForParams(phaseBuffers.moments),
      primary: splatBindGroupForParams(phaseBuffers.primary)
    }
    : null;
  const encodeSplat = (bindGroup = splatBindGroup) => {
    const pass = encoder.beginComputePass();
    pass.setPipeline(splatPipelineState.pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(splatWorkgroups[0], splatWorkgroups[1]);
    pass.end();
  };
  // Product events feed the same field as a second source family. Everything
  // here is built only when there is at least one event, so a scene without
  // reactions allocates no buffer and compiles no pipeline for them.
  let encodeProductSplat = () => {};
  let productSourceBuffer = null;
  let productSourceBufferOwned = false;
  let productParamsBuffer = null;
  if (resolvedProductEventCount > 0) {
    productSourceBuffer = productEventBuffer || writeStorageBuffer(
      device,
      'ulg-sph-render-field-source-local-product-events',
      productEventRows,
      GPU_BUFFER_USAGE.COPY_SRC
    );
    productSourceBufferOwned = !productEventBuffer;
    productParamsBuffer = device.createBuffer({
      label: 'ulg-sph-render-field-source-local-product-params',
      size: 32,
      usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    });
    device.queue.writeBuffer(productParamsBuffer, 0, createSourceLocalProductParamsArray({
      productEventCount: resolvedProductEventCount,
      surfaceCount: surfaceTable.surfaceCount,
      totalFieldCells: surfaceTable.totalFieldCells,
      maxSplatCellsPerSource: resolvedMaxSplatCellsPerSource,
      fieldPadding,
      refEdgeM
    }));
    const productPipelineState = createCachedExplicitComputePipeline(device, {
      cacheKey: 'ulg-sph-render-field-source-local-product-splat-v3-fifteen-lane-accum',
      label: 'ulg-sph-render-field-source-local-product-splat',
      code: sphRenderFieldSourceLocalProductSplatWgsl,
      entryPoint: 'main',
      bindings: [
        computeBufferBinding(0, 'read-only-storage'),
        computeBufferBinding(1, 'read-only-storage'),
        computeBufferBinding(2, 'storage'),
        computeBufferBinding(3, 'storage'),
        computeBufferBinding(4, 'uniform'),
        computeBufferBinding(5, 'read-only-storage'),
        computeBufferBinding(6, 'uniform')
      ]
    });
    const productBindGroup = createCachedExplicitBindGroup(device, {
      label: 'ulg-sph-render-field-source-local-product-splat-bg',
      layout: productPipelineState.bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: productSourceBuffer } },
        { binding: 1, resource: { buffer: surfaceBuffer } },
        { binding: 2, resource: { buffer: accumBuffer } },
        { binding: 3, resource: { buffer: overflowBuffer } },
        { binding: 4, resource: { buffer: productParamsBuffer } },
        { binding: 5, resource: productHistoryControlResource },
        { binding: 6, resource: { buffer: productHistoryGateParamsBuffer } }
      ]
    });
    encodeProductSplat = () => {
      const pass = encoder.beginComputePass();
      pass.setPipeline(productPipelineState.pipeline);
      pass.setBindGroup(0, productBindGroup);
      pass.dispatchWorkgroups(
        Math.max(1, Math.ceil(resolvedProductEventCount / 64)),
        Math.max(1, surfaceTable.surfaceCount)
      );
      pass.end();
    };
  }
  const encodeResolve = () => {
    const pass = encoder.beginComputePass();
    pass.setPipeline(resolvePipelineState.pipeline);
    pass.setBindGroup(0, resolveBindGroup);
    pass.dispatchWorkgroups(resolveWorkgroups[0], resolveWorkgroups[1]);
    pass.end();
  };
  // Without smear this is the original splat/resolve pair. With smear the
  // correction is per-cell and cannot be computed by a scattering particle, so
  // it takes four passes: collect moments at uncorrected distances, reduce them
  // to a per-cell offset, re-splat density through that offset, resolve again.
  //
  // No clearing is needed between them because phase 1 writes only the moment
  // lanes and phase 2 only the primary lanes, and the second resolve recomputes
  // the same dispersion from moment lanes phase 2 never touched.
  if (resolvedRenderSmearDtS > 0) {
    encodeSplat(phaseBindGroups.moments);
    encodeResolve();
    encodeSplat(phaseBindGroups.primary);
    // Product events carry no velocity, so the gather adds them only in its
    // primary pass. They go with phase 2 here for the same reason.
    encodeProductSplat();
    encodeResolve();
  } else {
    encodeSplat();
    encodeProductSplat();
    encodeResolve();
  }

  const diagnosticNoReadback = sourceLocalMode
    === SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_DIAGNOSTIC_NO_READBACK;
  const visitEstimate = estimateSourceLocalFieldVisits(surfaceTable, resolvedParticleCount);
  if (diagnosticNoReadback) {
    let transientCleanupDone = false;
    const cleanupTransientBuffers = () => {
      if (transientCleanupDone) return;
      transientCleanupDone = true;
      if (!borrowedRenderRowsBuffer) sourceRowsBuffer.destroy?.();
      releaseSourceLocalAccumBuffer(device, accumHandle);
      overflowBuffer.destroy?.();
      paramsBuffer.destroy?.();
      if (productHistoryControlBufferOwned) {
        productHistoryControlBuffer.destroy?.();
      }
      productHistoryGateParamsBuffer.destroy?.();
      if (productSourceBufferOwned) productSourceBuffer?.destroy?.();
      productParamsBuffer?.destroy?.();
      phaseBuffers?.moments?.destroy?.();
      phaseBuffers?.primary?.destroy?.();
    };
    const cleanupAllBuffers = () => {
      cleanupTransientBuffers();
      surfaceBuffer.destroy?.();
      if (ownsFieldRowsBuffer) fieldRowsBuffer.destroy?.();
    };
    let queueCompletionStatus = 'not-submitted';
    let queueCompletionMethod = null;
    let renderFieldDeferredCleanup = false;
    let retainedOutputQueueFence = null;
    try {
      device.queue.submit([encoder.finish()]);
      queueCompletionStatus = 'queue-submitted-gpu-handoff-no-cpu-fence';
      queueCompletionMethod = 'queue.submit(in-order-source-local-diagnostic-handoff)';
      if (waitForQueueCompletion) {
        await device.queue.onSubmittedWorkDone();
        cleanupTransientBuffers();
        queueCompletionStatus = 'queue-work-completed';
        queueCompletionMethod = 'queue.onSubmittedWorkDone';
      } else {
        retainedOutputQueueFence = Promise.resolve(device.queue.onSubmittedWorkDone());
        renderFieldDeferredCleanup = deferSubmittedWorkCleanup(device, cleanupTransientBuffers);
        if (!renderFieldDeferredCleanup) {
          throw new Error('source-local diagnostic requires queue-fenced transient cleanup');
        }
      }
    } catch (error) {
      cleanupAllBuffers();
      throw error;
    }

    const diagnosticResult = {
      schema: ULG_SPH_GPU_RENDER_FIELD_SCHEMA,
      backend: 'webgpu-source-local-diagnostic',
      status: 'render-field-source-local-diagnostic-submitted',
      kernelScope: SOURCE_LOCAL_KERNEL_SCOPE,
      sourceLocalSchema: SPH_RENDER_FIELD_SOURCE_LOCAL_SCHEMA,
      sourceLocalStrategy: 'diagnostic-no-readback',
      sourceLocalShadowOnly: true,
      sourceLocalDiagnosticNoReadback: true,
      sourceLocalEligible: false,
      sourceLocalUsableForPresentation: false,
      sourceLocalOverflow: null,
      sourceLocalOverflowStatus: 'not-readback-diagnostic-ineligible',
      sourceLocalMaxSplatCellsPerSource: resolvedMaxSplatCellsPerSource,
      sourceLocalDensityScale: SOURCE_LOCAL_DENSITY_SCALE,
      sourceLocalPaletteScale: SOURCE_LOCAL_PALETTE_SCALE,
      sourceLocalTemperatureScale: SOURCE_LOCAL_TEMPERATURE_SCALE,
      sourceLocalEstimatedCellVisits: visitEstimate.estimatedCellVisits,
      sourceLocalDenseCellParticlePairs: visitEstimate.denseCellParticlePairs,
      sourceLocalEstimatedVisitRatio: visitEstimate.estimatedVisitRatio,
      sourceLocalDispatchWorkgroups: {
        splatX: Math.max(1, Math.ceil(resolvedParticleCount / 64)),
        splatY: Math.max(1, surfaceTable.surfaceCount),
        resolveX: Math.max(1, Math.ceil(Math.max(1, surfaceTable.maxFieldCellCount) / 64)),
        resolveY: Math.max(1, surfaceTable.surfaceCount)
      },
      schroederSpatialLineageMode: 'non-schroeder-source-local-diagnostic',
      schroederSpatialSourceFamily: null,
      particleCount: resolvedParticleCount,
      productEventCount: resolvedProductEventCount,
      productEventCountAuthority: productEventLiveCountDescriptor
        ? 'gpu-authored-filtered-live-prefix'
        : 'host-exact-or-sparse-scan-bound',
      productEventControlAuthentication: productEventLiveCountDescriptor
        ? 'full-eight-word-gpu-commit-gate'
        : 'not-required-zero-control',
      productEventControlHostObserved:
        productEventLiveCountDescriptor?.hostObserved ?? false,
      productEventCountHostKnown: !productEventLiveCountDescriptor,
      productEventRowCapacity:
        productEventLiveCountDescriptor?.expectedRowCapacity
        ?? resolvedProductEventCount,
      productEventBufferBound: Boolean(
        productEventBuffer || productEventRows
      ),
      productEventBufferByteLength: Number(
        productEventBuffer?.size ?? productEventRows?.byteLength ?? 0
      ),
      surfaceCount: surfaceTable.surfaceCount,
      totalFieldCells: surfaceTable.totalFieldCells,
      maxFieldCellCount: surfaceTable.maxFieldCellCount,
      surfaceTable,
      rowLayout: [...SPH_GPU_RENDER_FIELD_CELL_ROW_LAYOUT],
      rowStrideFloats: SPH_GPU_RENDER_FIELD_CELL_FLOATS,
      fieldRows: new Float32Array(),
      fieldRowsBuffer,
      fieldRowByteLength,
      fieldPadding,
      refEdgeM,
      surfaceBuffer,
      renderFieldInputSource: 'uploaded-render-rows-source-local-diagnostic',
      readbackMode: NO_FULL_READBACK_MODE,
      queueCompletionStatus,
      queueCompletionMethod,
      pipelineCacheStatus: splatPipelineState.cacheStatus === 'pipeline-cache-hit'
        && resolvePipelineState.cacheStatus === 'pipeline-cache-hit'
        ? 'pipeline-cache-hit'
        : 'pipeline-cache-miss',
      sourceLocalSplatPipelineCacheStatus: splatPipelineState.cacheStatus,
      sourceLocalResolvePipelineCacheStatus: resolvePipelineState.cacheStatus,
      sourceLocalAccumBufferPooled: accumHandle.pooled,
      sourceLocalAccumBufferByteLength: accumHandle.byteLength,
      sourceLocalAccumClearMethod: accumClearMethod,
      renderFieldDeferredCleanup,
      renderFieldReadback: false,
      fullReadbackPerformed: false,
      normalHotLoopReadbackFree: true,
      fieldRowsBufferRetained: true,
      fieldRowsBufferByteLength: fieldRowByteLength,
      fieldRowsBufferBorrowed: false,
      fieldRowsBufferReused: false,
      fieldRowsBufferOwnedByResult: true,
      surfaceBufferRetained: true,
      surfaceBufferByteLength: surfaceTable.records.byteLength,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
    return attachSourceLocalDiagnosticRetainedBufferLeases({
      result: diagnosticResult,
      fieldRowsBuffer,
      fieldRowByteLength,
      surfaceBuffer,
      surfaceTable,
      queueFencePromise: retainedOutputQueueFence
    });
  }

  device.queue.submit([encoder.finish()]);

  let fieldRows;
  let overflowState;
  try {
    if (productionMode && !overflowEvidenceReadback) {
      // Fully GPU-resident: nothing comes back at all.
      //
      // Even the four-byte overflow word is a per-frame GPU->CPU fence, and the
      // rendering path is required to stay resident end to end. Overflow means
      // a source exceeded its cell budget, which is a function of the surface
      // configuration rather than of frame-to-frame motion, so it is checked on
      // an explicit diagnostic cadence instead of every frame.
      fieldRows = null;
      overflowState = null;
    } else if (productionMode) {
      // Production consumes the field on the GPU -- it was written straight
      // into the caller's pooled buffer -- so the field bytes must never come
      // back. Reading them was costing a full map of totalFieldCells * 8
      // floats every frame: about 28 MB at a 96-cubed field, which is what made
      // the production splat measure 68x slower than the dense gather it was
      // supposed to replace.
      //
      // The overflow word still comes back. It is four bytes, it is a
      // fixed-size evidence record of exactly the kind the GPU-native rule
      // permits, and without it there is no way to know the field has a hole
      // in it before presenting it.
      const overflowBytes = await readBuffer(
        device,
        overflowBuffer,
        Uint32Array.BYTES_PER_ELEMENT,
        'ulg-sph-render-field-source-local-overflow-readback'
      );
      fieldRows = null;
      overflowState = new Uint32Array(overflowBytes)[0] || 0;
    } else {
      const [fieldBytes, overflowBytes] = await Promise.all([
        readBuffer(device, fieldRowsBuffer, fieldRowByteLength, 'ulg-sph-render-field-source-local-shadow-readback'),
        readBuffer(device, overflowBuffer, Uint32Array.BYTES_PER_ELEMENT, 'ulg-sph-render-field-source-local-overflow-readback')
      ]);
      fieldRows = new Float32Array(fieldBytes);
      overflowState = new Uint32Array(overflowBytes)[0] || 0;
    }
  } finally {
    if (!borrowedRenderRowsBuffer) sourceRowsBuffer.destroy?.();
    // Production hands the surface table and the field to the marching-cubes
    // adapter, so neither may be destroyed here -- the consumer reads them
    // after this function returns.
    if (!productionMode) surfaceBuffer.destroy?.();
    releaseSourceLocalAccumBuffer(device, accumHandle);
    overflowBuffer.destroy?.();
    if (ownsFieldRowsBuffer) fieldRowsBuffer.destroy?.();
    paramsBuffer.destroy?.();
    if (productHistoryControlBufferOwned) {
      productHistoryControlBuffer.destroy?.();
    }
    productHistoryGateParamsBuffer.destroy?.();
    if (productSourceBufferOwned) productSourceBuffer?.destroy?.();
    productParamsBuffer?.destroy?.();
    phaseBuffers?.moments?.destroy?.();
    phaseBuffers?.primary?.destroy?.();
  }

  return {
    schema: ULG_SPH_GPU_RENDER_FIELD_SCHEMA,
    backend: productionMode
      ? 'webgpu-source-local'
      : 'webgpu-source-local-shadow',
    status: overflowState
      ? (productionMode ? 'render-field-source-local-overflow' : 'render-field-shadow-overflow')
      : (productionMode ? 'render-field-source-local-built' : 'render-field-shadow-built'),
    kernelScope: SOURCE_LOCAL_KERNEL_SCOPE,
    sourceLocalSchema: SPH_RENDER_FIELD_SOURCE_LOCAL_SCHEMA,
    sourceLocalStrategy: productionMode ? 'production' : 'shadow',
    sourceLocalShadowOnly: !productionMode,
    sourceLocalEligible: !overflowState,
    // An overflowed splat is not a field: some source exceeded its cell budget
    // and its contribution is missing. Presentation must fall back rather than
    // show a hole.
    // Unknown overflow is treated as usable: the render path is readback-free by
    // design, so refusing to present without a per-frame readback would
    // reintroduce the very fence this avoids. Overflow is a configuration
    // property, caught on the diagnostic cadence rather than per frame.
    sourceLocalUsableForPresentation: productionMode && overflowState !== 1,
    sourceLocalOverflow: overflowState == null ? null : Boolean(overflowState),
    sourceLocalOverflowEvidence: overflowState == null
      ? 'not-read-render-path-is-readback-free'
      : 'read',
    sourceLocalMaxSplatCellsPerSource: resolvedMaxSplatCellsPerSource,
    sourceLocalDensityScale: SOURCE_LOCAL_DENSITY_SCALE,
    sourceLocalPaletteScale: SOURCE_LOCAL_PALETTE_SCALE,
    sourceLocalTemperatureScale: SOURCE_LOCAL_TEMPERATURE_SCALE,
    sourceLocalEstimatedCellVisits: visitEstimate.estimatedCellVisits,
    sourceLocalDenseCellParticlePairs: visitEstimate.denseCellParticlePairs,
    sourceLocalEstimatedVisitRatio: visitEstimate.estimatedVisitRatio,
    sourceLocalDispatchWorkgroups: {
      splatX: Math.max(1, Math.ceil(resolvedParticleCount / 64)),
      splatY: Math.max(1, surfaceTable.surfaceCount),
      resolveX: Math.max(1, Math.ceil(Math.max(1, surfaceTable.maxFieldCellCount) / 64)),
      resolveY: Math.max(1, surfaceTable.surfaceCount)
    },
    particleCount: resolvedParticleCount,
    productEventCount: resolvedProductEventCount,
    productEventCountAuthority: productEventLiveCountDescriptor
      ? 'gpu-authored-filtered-live-prefix'
      : 'host-exact-or-sparse-scan-bound',
    productEventControlAuthentication: productEventLiveCountDescriptor
      ? 'full-eight-word-gpu-commit-gate'
      : 'not-required-zero-control',
    productEventControlHostObserved:
      productEventLiveCountDescriptor?.hostObserved ?? false,
    productEventCountHostKnown: !productEventLiveCountDescriptor,
    productEventRowCapacity:
      productEventLiveCountDescriptor?.expectedRowCapacity
      ?? resolvedProductEventCount,
    productEventBufferBound: Boolean(
      productEventBuffer || productEventRows
    ),
    productEventBufferByteLength: Number(
      productEventBuffer?.size ?? productEventRows?.byteLength ?? 0
    ),
    surfaceCount: surfaceTable.surfaceCount,
    totalFieldCells: surfaceTable.totalFieldCells,
    maxFieldCellCount: surfaceTable.maxFieldCellCount,
    surfaceTable,
    rowLayout: [...SPH_GPU_RENDER_FIELD_CELL_ROW_LAYOUT],
    rowStrideFloats: SPH_GPU_RENDER_FIELD_CELL_FLOATS,
    fieldRows,
    fieldRowByteLength,
    fieldPadding,
    refEdgeM,
    renderFieldInputSource: borrowedRenderRowsBuffer
      ? 'resident-render-rows-buffer-source-local-shadow'
      : 'uploaded-render-rows-source-local-shadow',
    readbackMode: FULL_READBACK_MODE,
    queueCompletionStatus: 'readback-map-completed',
    queueCompletionMethod: 'mapAsync(readback-buffer)',
    pipelineCacheStatus: splatPipelineState.cacheStatus === 'pipeline-cache-hit'
      && resolvePipelineState.cacheStatus === 'pipeline-cache-hit'
      ? 'pipeline-cache-hit'
      : 'pipeline-cache-miss',
    sourceLocalSplatPipelineCacheStatus: splatPipelineState.cacheStatus,
    sourceLocalResolvePipelineCacheStatus: resolvePipelineState.cacheStatus,
    sourceLocalAccumBufferPooled: accumHandle.pooled,
    sourceLocalAccumBufferByteLength: accumHandle.byteLength,
    sourceLocalAccumClearMethod: accumClearMethod,
    renderFieldDeferredCleanup: false,
    // These were hardcoded for a shadow-only module, which never had a consumer.
    // In production they are the handoff: the marching-cubes adapter reads
    // sourceRenderField.fieldRowsBuffer, and with it absent it extracted
    // nothing -- a field that parity proved correct produced zero triangles.
    renderFieldReadback: !productionMode,
    fullReadbackPerformed: !productionMode,
    normalHotLoopReadbackFree: productionMode,
    fieldRowsBuffer: productionMode ? fieldRowsBuffer : null,
    fieldRowsBufferRetained: productionMode,
    fieldRowsBufferByteLength: productionMode ? fieldRowByteLength : 0,
    fieldRowsBufferBorrowed: productionMode,
    fieldRowsBufferReused: productionMode,
    // The pooled buffer belongs to the caller, so the result never claims it.
    fieldRowsBufferOwnedByResult: false,
    surfaceBufferRetained: productionMode,
    surfaceBufferByteLength: productionMode
      ? (surfaceTable.records?.byteLength ?? 0)
      : 0,
    surfaceBuffer: productionMode ? surfaceBuffer : null,
    schroederSpatialLineageMode: 'non-schroeder-shadow',
    schroederSpatialSourceFamily: null,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

export const SPH_RENDER_FIELD_SOURCE_LOCAL_TESTING = Object.freeze({
  FULL_READBACK_MODE,
  NO_FULL_READBACK_MODE,
  SOURCE_LOCAL_TEMPERATURE_SCALE,
  SOURCE_LOCAL_TEMPERATURE_LOW_RANGE_K,
  SOURCE_LOCAL_TEMPERATURE_RANGE_K,
  sphRenderProductHistoryGateWgsl,
  sphRenderFieldSourceLocalSplatWgsl,
  sphRenderFieldSourceLocalProductSplatWgsl,
  sphRenderFieldSourceLocalResolveWgsl
});

import"./src-CRkCE8TS.js";import{M as e,b as t,v as n}from"./lawAdapterContract-BD2LSImo.js";import{M as r,S as i,_ as a,c as o,g as s,j as c,m as l,z as u}from"./webgpuComputeLayout-40Q0HyHX.js";import{a as d,c as f,i as p,l as m,t as h}from"./nuclearCherenkovClosure-Dpi5GBqX.js";import{t as g}from"./sphExactMassWgsl-DwXztSAS.js";import{a as _,n as v,r as y,t as b,v as x}from"./sphExactThermalEnergyWgsl-D9THwTp5.js";var S=`
struct RefractionProjectedPoint {
  uv: vec2<f32>,
  depth: f32,
  valid: f32,
};

struct RefractionWorldPoint {
  world_position: vec3<f32>,
  valid: f32,
};

struct RefractionSurfacePixel {
  pixel: vec2<u32>,
  uv: vec2<f32>,
  valid: f32,
};

struct RefractedPath {
  exit_uv: vec2<f32>,
  path_m: f32,
  valid: f32,
  exit_world: vec3<f32>,
  lateral_displacement_m: f32,
};

fn invalid_refracted_path() -> RefractedPath {
  return RefractedPath(
    vec2<f32>(0.0),
    0.0,
    0.0,
    vec3<f32>(0.0),
    0.0
  );
}

fn refraction_project_world_to_uv(
  world_position: vec3<f32>,
  view_projection: mat4x4<f32>
) -> RefractionProjectedPoint {
  let clip = view_projection * vec4<f32>(world_position, 1.0);
  if (!(clip.w > 1.0e-6)) {
    return RefractionProjectedPoint(vec2<f32>(0.0), 0.0, 0.0);
  }
  let ndc = clip.xyz / clip.w;
  let uv = vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
  let depth = ndc.z * 0.5 + 0.5;
  let finite = all(uv == uv) && depth == depth
    && all(abs(uv) < vec2<f32>(1.0e20)) && abs(depth) < 1.0e20;
  let inside_view = all(uv >= vec2<f32>(0.001))
    && all(uv <= vec2<f32>(0.999))
    && depth >= 0.0 && depth <= 1.0;
  return RefractionProjectedPoint(
    uv,
    depth,
    select(0.0, 1.0, finite && inside_view)
  );
}

fn refraction_unproject_uv_depth(
  uv: vec2<f32>,
  depth: f32,
  inverse_view_projection: mat4x4<f32>
) -> RefractionWorldPoint {
  let input_valid = all(uv == uv) && depth == depth
    && all(uv >= vec2<f32>(0.0)) && all(uv <= vec2<f32>(1.0))
    && depth >= 0.0 && depth <= 1.0;
  if (!input_valid) {
    return RefractionWorldPoint(vec3<f32>(0.0), 0.0);
  }
  let ndc = vec3<f32>(
    uv.x * 2.0 - 1.0,
    1.0 - uv.y * 2.0,
    depth * 2.0 - 1.0
  );
  let world_h = inverse_view_projection * vec4<f32>(ndc, 1.0);
  if (!(abs(world_h.w) > 1.0e-8)) {
    return RefractionWorldPoint(vec3<f32>(0.0), 0.0);
  }
  let world_position = world_h.xyz / world_h.w;
  let finite = all(world_position == world_position)
    && all(abs(world_position) < vec3<f32>(1.0e20));
  return RefractionWorldPoint(
    world_position,
    select(0.0, 1.0, finite)
  );
}

fn refraction_surface_pixel(
  fragment_position_px: vec2<f32>,
  target_dimensions: vec2<u32>
) -> RefractionSurfacePixel {
  let finite = all(fragment_position_px == fragment_position_px)
    && all(abs(fragment_position_px) < vec2<f32>(1.0e20));
  if (!finite || target_dimensions.x <= 1u || target_dimensions.y <= 1u) {
    return RefractionSurfacePixel(vec2<u32>(0u), vec2<f32>(0.0), 0.0);
  }
  let floored = floor(fragment_position_px);
  let dimensions_f = vec2<f32>(target_dimensions);
  if (any(floored < vec2<f32>(0.0)) || any(floored >= dimensions_f)) {
    return RefractionSurfacePixel(vec2<u32>(0u), vec2<f32>(0.0), 0.0);
  }
  let pixel = vec2<u32>(floored);
  return RefractionSurfacePixel(
    pixel,
    (vec2<f32>(pixel) + vec2<f32>(0.5)) / dimensions_f,
    1.0
  );
}

fn refraction_rear_surface_admitted(
  front_depth: f32,
  back_depth: f32,
  entry_world: vec3<f32>,
  back_world: vec3<f32>,
  outward_normal: vec3<f32>,
  view_direction_to_camera: vec3<f32>,
  max_path_m: f32
) -> f32 {
  let scalar_inputs_finite = front_depth == front_depth
    && back_depth == back_depth
    && max_path_m == max_path_m
    && abs(front_depth) < 1.0e20
    && abs(back_depth) < 1.0e20
    && abs(max_path_m) < 1.0e20;
  let vector_inputs_finite = all(entry_world == entry_world)
    && all(back_world == back_world)
    && all(outward_normal == outward_normal)
    && all(view_direction_to_camera == view_direction_to_camera)
    && all(abs(entry_world) < vec3<f32>(1.0e20))
    && all(abs(back_world) < vec3<f32>(1.0e20))
    && all(abs(outward_normal) < vec3<f32>(1.0e20))
    && all(abs(view_direction_to_camera) < vec3<f32>(1.0e20));
  if (!scalar_inputs_finite || !vector_inputs_finite) {
    return 0.0;
  }
  if (!(front_depth >= 0.0 && front_depth <= 1.0
    && back_depth >= 0.0 && back_depth < 0.999999
    && back_depth > front_depth + 1.0e-7
    && max_path_m > 1.0e-6)) {
    return 0.0;
  }
  let normal_length_squared = dot(outward_normal, outward_normal);
  let view_length_squared = dot(view_direction_to_camera, view_direction_to_camera);
  if (!(normal_length_squared > 1.0e-8 && view_length_squared > 1.0e-8)) {
    return 0.0;
  }
  let normal = outward_normal / sqrt(normal_length_squared);
  let view_direction = view_direction_to_camera / sqrt(view_length_squared);
  if (!(dot(normal, view_direction) > 1.0e-5)) {
    return 0.0;
  }
  let to_back = back_world - entry_world;
  let rear_distance_m = length(to_back);
  let behind_entry = dot(to_back, -view_direction) > 1.0e-6;
  return select(
    0.0,
    1.0,
    rear_distance_m > 1.0e-6 && rear_distance_m <= max_path_m && behind_entry
  );
}

fn refracted_path_to_back_plane(
  entry_world: vec3<f32>,
  back_world: vec3<f32>,
  rear_surface_valid: f32,
  internal_direction: vec3<f32>,
  view_projection: mat4x4<f32>,
  max_path_m: f32
) -> RefractedPath {
  if (!(rear_surface_valid > 0.5)) {
    return invalid_refracted_path();
  }
  let thickness_axis = back_world - entry_world;
  let view_thickness_m = length(thickness_axis);
  if (!(view_thickness_m > 1.0e-6 && max_path_m > 1.0e-6)) {
    return invalid_refracted_path();
  }
  let axis = thickness_axis / view_thickness_m;
  let direction_length_squared = dot(internal_direction, internal_direction);
  if (!(direction_length_squared > 1.0e-8)) {
    return invalid_refracted_path();
  }
  let direction = internal_direction / sqrt(direction_length_squared);
  let axial_rate = dot(direction, axis);
  if (!(axial_rate > 1.0e-4)) {
    return invalid_refracted_path();
  }
  let path_m = view_thickness_m / axial_rate;
  if (!(path_m > 0.0 && path_m <= max_path_m)) {
    return invalid_refracted_path();
  }
  let exit_world = entry_world + direction * path_m;
  let projected = refraction_project_world_to_uv(exit_world, view_projection);
  if (!(projected.valid > 0.5)) {
    return invalid_refracted_path();
  }
  let lateral_displacement_m = length(exit_world - back_world);
  return RefractedPath(
    projected.uv,
    path_m,
    1.0,
    exit_world,
    lateral_displacement_m
  );
}

fn refraction_beer_lambert_transmission_rgb(
  absorption_coefficient_per_m: vec3<f32>,
  path_m: vec3<f32>
) -> vec3<f32> {
  let valid = all(absorption_coefficient_per_m == absorption_coefficient_per_m)
    && all(path_m == path_m)
    && all(absorption_coefficient_per_m >= vec3<f32>(0.0))
    && all(path_m >= vec3<f32>(0.0));
  if (!valid) {
    return vec3<f32>(0.0);
  }
  let optical_depth = min(
    absorption_coefficient_per_m * path_m,
    vec3<f32>(80.0)
  );
  return exp(-optical_depth);
}

fn refraction_beer_lambert_from_extinction_rgb(
  extinction_k: vec3<f32>,
  wavelength_m: vec3<f32>,
  path_m: vec3<f32>
) -> vec3<f32> {
  let valid = all(extinction_k == extinction_k)
    && all(wavelength_m == wavelength_m)
    && all(extinction_k >= vec3<f32>(0.0))
    && all(wavelength_m > vec3<f32>(0.0));
  if (!valid) {
    return vec3<f32>(0.0);
  }
  let absorption_coefficient_per_m = 12.566370614359172
    * extinction_k / wavelength_m;
  return refraction_beer_lambert_transmission_rgb(
    absorption_coefficient_per_m,
    path_m
  );
}

struct RefractionBilinearFootprint {
  p00: vec2<i32>,
  p10: vec2<i32>,
  p01: vec2<i32>,
  p11: vec2<i32>,
  weights: vec4<f32>,
};

fn refraction_linear_eye_depth(
  depth_01: f32,
  inverse_view_projection: mat4x4<f32>
) -> f32 {
  let persp_z = inverse_view_projection[2].w;
  if (abs(persp_z) <= 1.0e-7) {
    // Orthographic / identity VP fallback preserves raw NDC depth comparison.
    return depth_01;
  }
  if (depth_01 >= 0.999999) {
    return 1.0e12;
  }
  let ndc_z = depth_01 * 2.0 - 1.0;
  let inv_z = ndc_z * persp_z + inverse_view_projection[3].w;
  return select(1.0e12, 1.0 / inv_z, inv_z > 1.0e-9);
}

fn refraction_opaque_depth_is_behind(
  opaque_depth: f32,
  surface_front_depth: f32,
  epsilon: f32
) -> f32 {
  let finite = opaque_depth == opaque_depth
    && surface_front_depth == surface_front_depth
    && epsilon == epsilon
    && abs(opaque_depth) < 1.0e20
    && abs(surface_front_depth) < 1.0e20
    && epsilon >= 0.0;
  if (!finite) {
    return 0.0;
  }
  return select(0.0, 1.0, opaque_depth >= surface_front_depth - epsilon);
}

fn refraction_bilinear_footprint(
  uv: vec2<f32>,
  dimensions: vec2<u32>
) -> RefractionBilinearFootprint {
  let dims_i = max(vec2<i32>(dimensions), vec2<i32>(1));
  let max_coord = dims_i - vec2<i32>(1);
  let uv_c = clamp(uv, vec2<f32>(0.0), vec2<f32>(1.0));
  let texel_f = uv_c * vec2<f32>(dims_i) - vec2<f32>(0.5);
  let base_f = floor(texel_f);
  let base = vec2<i32>(base_f);
  let frac = clamp(texel_f - base_f, vec2<f32>(0.0), vec2<f32>(1.0));
  let p00 = clamp(base, vec2<i32>(0), max_coord);
  let p10 = clamp(base + vec2<i32>(1, 0), vec2<i32>(0), max_coord);
  let p01 = clamp(base + vec2<i32>(0, 1), vec2<i32>(0), max_coord);
  let p11 = clamp(base + vec2<i32>(1, 1), vec2<i32>(0), max_coord);
  let w00 = (1.0 - frac.x) * (1.0 - frac.y);
  let w10 = frac.x * (1.0 - frac.y);
  let w01 = (1.0 - frac.x) * frac.y;
  let w11 = frac.x * frac.y;
  return RefractionBilinearFootprint(
    p00, p10, p01, p11,
    vec4<f32>(w00, w10, w01, w11)
  );
}

fn refraction_depth_filtered_weights(
  bilinear_weights: vec4<f32>,
  opaque_depths: vec4<f32>,
  surface_front_depth: f32,
  epsilon: f32
) -> vec4<f32> {
  let mask = vec4<f32>(
    refraction_opaque_depth_is_behind(opaque_depths.x, surface_front_depth, epsilon),
    refraction_opaque_depth_is_behind(opaque_depths.y, surface_front_depth, epsilon),
    refraction_opaque_depth_is_behind(opaque_depths.z, surface_front_depth, epsilon),
    refraction_opaque_depth_is_behind(opaque_depths.w, surface_front_depth, epsilon)
  );
  return max(bilinear_weights, vec4<f32>(0.0)) * mask;
}
`,C=`
struct IsosurfaceMotion {
  displacement: vec3<f32>,
  normal: vec3<f32>,
};

fn isosurface_motion_finite(value: f32) -> bool {
  return value == value && abs(value) < 1.0e30;
}

fn isosurface_motion_finite3(value: vec3<f32>) -> bool {
  return all(value == value) && all(abs(value) < vec3<f32>(1.0e30));
}

fn isosurface_motion_unit(value: vec3<f32>, fallback: vec3<f32>) -> vec3<f32> {
  if (!isosurface_motion_finite3(value)) { return fallback; }
  let scale = max(max(abs(value.x), abs(value.y)), abs(value.z));
  if (!(scale > 0.0)) { return fallback; }
  let scaled = value / scale;
  return scaled / length(scaled);
}

fn sample_isosurface_motion(
  grid: vec3<f32>, grid_scale_m: f32, normal: vec3<f32>,
  age_s: f32, max_displacement_m: f32,
  field_offset: u32, resolution: u32, row_count: u32
) -> IsosurfaceMotion {
  let source_normal = isosurface_motion_unit(normal, vec3<f32>(0.0, 1.0, 0.0));
  let held = IsosurfaceMotion(vec3<f32>(0.0), source_normal);
  if (!isosurface_motion_finite3(grid)
    || !isosurface_motion_finite(grid_scale_m) || !(grid_scale_m > 0.0)
    || !isosurface_motion_finite(age_s) || !(age_s > 0.0)
    || !isosurface_motion_finite(max_displacement_m) || !(max_displacement_m > 0.0)
    || resolution < 2u) { return held; }
  let available = min(row_count, arrayLength(&isosurface_motion_rows));
  if (field_offset >= available) { return held; }
  // Check both products before multiplication; hostile dimensions cannot wrap
  // a row index into another surface's sidecar.
  let remaining = available - field_offset;
  if (resolution > remaining / resolution) { return held; }
  let slab = resolution * resolution;
  if (resolution > remaining / slab) { return held; }

  let maximum = vec3<f32>(f32(resolution - 1u));
  let p = clamp(grid, vec3<f32>(0.0), maximum);
  let base = min(vec3<u32>(floor(p)), vec3<u32>(resolution - 2u));
  let f = p - vec3<f32>(base);
  var moment = vec4<f32>(0.0);
  var dx = vec4<f32>(0.0);
  var dy = vec4<f32>(0.0);
  var dz = vec4<f32>(0.0);
  for (var corner = 0u; corner < 8u; corner = corner + 1u) {
    let offset = vec3<u32>(corner & 1u, (corner >> 1u) & 1u, (corner >> 2u) & 1u);
    let cell = base + offset;
    let row = isosurface_motion_rows[field_offset + cell.x + resolution * cell.y + slab * cell.z];
    if (!isosurface_motion_finite3(row.xyz)
      || !isosurface_motion_finite(row.w) || row.w < 0.0
      || (row.w == 0.0 && any(row.xyz != vec3<f32>(0.0)))) { return held; }
    let w = select(vec3<f32>(1.0) - f, f, offset == vec3<u32>(1u));
    let sign = select(vec3<f32>(-1.0), vec3<f32>(1.0), offset == vec3<u32>(1u));
    moment += row * (w.x * w.y * w.z);
    dx += row * (sign.x * w.y * w.z);
    dy += row * (w.x * sign.y * w.z);
    dz += row * (w.x * w.y * sign.z);
  }
  if (!isosurface_motion_finite3(moment.xyz)
    || !isosurface_motion_finite(moment.w) || !(moment.w > 0.0)) { return held; }
  // Interpolate MOMENTS first: interpolating per-corner quotients invents
  // velocities at empty corners and does not conserve the sampling weights.
  let velocity = moment.xyz / moment.w;
  if (!isosurface_motion_finite3(velocity)) { return held; }
  // Quotient rule, then grid-to-world derivative. Outside the lattice the
  // clamped field is constant along that axis; endpoints use the inner limit.
  let active_axes = vec3<f32>(
    select(0.0, 1.0, grid.x >= 0.0 && grid.x <= maximum.x),
    select(0.0, 1.0, grid.y >= 0.0 && grid.y <= maximum.y),
    select(0.0, 1.0, grid.z >= 0.0 && grid.z <= maximum.z)
  );
  var jx = ((dx.xyz - velocity * dx.w) / moment.w / grid_scale_m) * (age_s * active_axes.x);
  var jy = ((dy.xyz - velocity * dy.w) / moment.w / grid_scale_m) * (age_s * active_axes.y);
  var jz = ((dz.xyz - velocity * dz.w) / moment.w / grid_scale_m) * (age_s * active_axes.z);
  var displacement = age_s * velocity;
  if (!isosurface_motion_finite3(displacement)
    || !isosurface_motion_finite3(jx) || !isosurface_motion_finite3(jy)
    || !isosurface_motion_finite3(jz)) { return held; }
  let magnitude_scale = max(max(abs(displacement.x), abs(displacement.y)), abs(displacement.z));
  if (magnitude_scale > 0.0) {
    let magnitude = magnitude_scale * length(displacement / magnitude_scale);
    if (magnitude >= max_displacement_m) {
      let direction = displacement / magnitude;
      let saturation_scale = max_displacement_m / magnitude;
      displacement = max_displacement_m * direction;
      // Derivative of R*d/|d|, not the uncapped velocity gradient. At the
      // nondifferentiable cap boundary choose the saturated outer derivative.
      jx = saturation_scale * (jx - direction * dot(direction, jx));
      jy = saturation_scale * (jy - direction * dot(direction, jy));
      jz = saturation_scale * (jz - direction * dot(direction, jz));
    }
  }
  jx += vec3<f32>(1.0, 0.0, 0.0);
  jy += vec3<f32>(0.0, 1.0, 0.0);
  jz += vec3<f32>(0.0, 0.0, 1.0);
  // Cofactor(F)*n transports oriented area normals without dividing by det F.
  // A rank-two map can retain a valid surface normal; collapsed/nonfinite
  // transported areas fall back to the normalized source normal.
  let transported_normal = cross(jy, jz) * source_normal.x
    + cross(jz, jx) * source_normal.y + cross(jx, jy) * source_normal.z;
  return IsosurfaceMotion(displacement, isosurface_motion_unit(transported_normal, source_normal));
}
`,w=`
struct BackgroundParams {
  cover_scale: vec2<f32>,
  pad0: vec2<f32>,
};

@group(0) @binding(0) var background_image: texture_2d<f32>;
@group(0) @binding(1) var background_sampler: sampler;
@group(0) @binding(2) var<uniform> params: BackgroundParams;

struct BackgroundVertexOutput {
  @builtin(position) position: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vertex_index: u32) -> BackgroundVertexOutput {
  let positions = array<vec2<f32>, 3>(
    vec2<f32>(-1.0, -1.0),
    vec2<f32>(3.0, -1.0),
    vec2<f32>(-1.0, 3.0)
  );
  let position = positions[vertex_index];
  var output: BackgroundVertexOutput;
  output.position = vec4<f32>(position, 1.0, 1.0);
  output.uv = vec2<f32>(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
  return output;
}

fn background_color(input: BackgroundVertexOutput) -> vec4<f32> {
  let uv = (input.uv - vec2<f32>(0.5)) * params.cover_scale + vec2<f32>(0.5);
  return vec4<f32>(textureSample(background_image, background_sampler, uv).rgb, 1.0);
}

@fragment
fn fs_main(input: BackgroundVertexOutput) -> @location(0) vec4<f32> {
  return background_color(input);
}

struct BackgroundMrtOutput {
  @location(0) base: vec4<f32>,
  @location(1) composite: vec4<f32>,
};

@fragment
fn fs_staged_mrt_main(input: BackgroundVertexOutput) -> BackgroundMrtOutput {
  let color = background_color(input);
  var output: BackgroundMrtOutput;
  output.base = color;
  output.composite = color;
  return output;
}
`,T=`
struct CameraUniform {
  view_projection: mat4x4<f32>,
};

struct VertexOut {
  @builtin(position) position: vec4<f32>,
  @location(0) normal: vec3<f32>,
  // The ids are constant per triangle; flat interpolation keeps them exact
  // even for degenerate (zero-area) marching-cubes triangles, whose
  // perspective barycentrics otherwise produce garbage ids that miss the
  // optical table and rasterize single blocked-red pixels.
  @location(1) @interpolate(flat) material_id: f32,
  @location(2) @interpolate(flat) phase_id: f32,
  @location(3) @interpolate(flat) optical_state_id: f32,
  @location(4) world_position: vec3<f32>,
  // Per-vertex field-sampled temperature, interpolated across the triangle so
  // emission varies per fragment (hot core, cooler rim). 0 = no field sample;
  // the emissive fn falls back to the per-surface uniform temperature.
  @location(5) emissive_temperature_k: f32,
};

// View direction for shading. The compact-position variant replaces this with
// the real camera-relative direction; the legacy vertex-row variant keeps a
// fixed plausible direction (its camera uniform is only a matrix).
fn resident_view_direction(world_position: vec3<f32>) -> vec3<f32> {
  return normalize(vec3<f32>(0.15, 0.25, 1.0));
}

// The compact production variant replaces this with the draw batch's admitted
// transparency class. Legacy vertex-row draws can only refract exact records.
fn refractive_draw_admitted() -> bool {
  return true;
}

// Legacy vertex-row draws retain the historical lighting exactly. The compact
// production variant replaces these helpers with its live scene-lighting
// uniform values without growing the retained camera ABI.
fn resident_ambient_irradiance() -> f32 {
  return 1.4;
}

fn resident_direct_light_scale() -> f32 {
  return 1.0;
}

fn resident_environment_light_scale() -> f32 {
  return 1.0;
}

// Thermal emission for hot materials. The compact variant supplies the
// surface's closure-derived emission temperature; the legacy variant has no
// temperature input and stays dark.
fn resident_surface_emissive(emissive_temperature_k: f32) -> vec3<f32> {
  return vec3<f32>(0.0);
}

// Piecewise-linear samples of the runtime radiation closure's
// Planck -> CIE 1931 -> sRGB chromaticity, decoded back to linear RGB for the
// renderer. The closure is valid from 800K through 6000K; hotter inputs retain
// its 6000K near-white chromaticity while radiance continues to follow T^4.
fn blackbody_chromaticity_linear_rgb(temperature_k: f32) -> vec3<f32> {
  let c800 = vec3<f32>(1.0, 0.0, 0.0);
  let c1300 = vec3<f32>(1.0, 0.096791621, 0.0);
  let c1850 = vec3<f32>(1.0, 0.230484590, 0.0);
  let c2200 = vec3<f32>(1.0, 0.313068766, 0.028089405);
  let c3000 = vec3<f32>(1.0, 0.484022759, 0.154496753);
  let c5500 = vec3<f32>(1.0, 0.851543201, 0.754730788);
  let c6000 = vec3<f32>(1.0, 0.900902375, 0.876112819);

  if (temperature_k <= 1300.0) {
    return mix(c800, c1300, clamp((temperature_k - 800.0) / 500.0, 0.0, 1.0));
  }
  if (temperature_k <= 1850.0) {
    return mix(c1300, c1850, (temperature_k - 1300.0) / 550.0);
  }
  if (temperature_k <= 2200.0) {
    return mix(c1850, c2200, (temperature_k - 1850.0) / 350.0);
  }
  if (temperature_k <= 3000.0) {
    return mix(c2200, c3000, (temperature_k - 2200.0) / 800.0);
  }
  if (temperature_k <= 5500.0) {
    return mix(c3000, c5500, (temperature_k - 3000.0) / 2500.0);
  }
  return mix(c5500, c6000, clamp((temperature_k - 5500.0) / 500.0, 0.0, 1.0));
}

fn blackbody_emission_rgb(temperature_k: f32) -> vec3<f32> {
  // Visible glow starts ~800K (Draper point).
  let t = clamp((temperature_k - 800.0) / 1400.0, 0.0, 1.4);
  if (t <= 0.0) {
    return vec3<f32>(0.0);
  }
  let color = blackbody_chromaticity_linear_rgb(temperature_k);
  // Sphere-lane parity: the particle bridge drives emissive at intensity
  // ~1.8x its material color; the previous t^2+0.15 scale left molten metal
  // surfaces reading matte next to their glowing sphere twins.
  //
  // Above the ramp's saturation anchor (t=1.0, 2200K) radiance follows
  // Stefan-Boltzmann T^4 relative to the anchor instead of clamping: the old
  // min(..., 2.6) flattened every temperature above ~2760K to one radiance,
  // so a 5000K reaction crown rendered the same orange as a 2200K blob.
  // ACES rolls the T^4 overshoot into white, giving hot cores the white-hot
  // read. Below the anchor the legacy quadratic is unchanged (molten-metal
  // range keeps its calibrated sphere-lane parity). Cap keeps accumulation
  // sane; ACES output stays bounded regardless.
  let quad_scale = min(1.9 * t * t + 0.2, 2.6);
  let rel = temperature_k / 2200.0;
  let stefan_scale = min(2.1 * rel * rel * rel * rel, 60.0);
  return color * select(quad_scale, stefan_scale, temperature_k > 2200.0);
}

@group(0) @binding(0) var<storage, read> surface_vertices: array<vec4<f32>>;
@group(0) @binding(1) var<uniform> camera_data: CameraUniform;
@group(0) @binding(2) var<storage, read> optical_records: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> spectral_samples: array<vec4<f32>>;

// Scene-color copy for screen-space refraction through transmissive
// dielectrics (water/ice). The copy is taken from the canvas after the opaque
// pass (background + opaque surfaces + box wireframe), so the transmitted
// term samples what is actually behind the surface instead of an analytic
// environment. A 1x1 dummy texture disables the path (textureDimensions
// gate) for the opaque pass, the legacy vertex-row lane, and non-native
// bridges whose canvas is not configured with COPY_SRC.
@group(1) @binding(0) var scene_color_copy: texture_2d<f32>;
@group(1) @binding(1) var scene_color_sampler: sampler;

// Prefiltered environment from the scene background image (latlong layout,
// mip chain indexed by roughness). A 1x1 dummy keeps the analytic hemisphere
// fallback when no background image is active.
@group(1) @binding(2) var env_map: texture_2d<f32>;
@group(1) @binding(3) var env_sampler: sampler;
// Native compact surfaces bind a full-resolution depth32float texture written
// by a front-culled backface pass. Legacy paths bind a 1x1 dummy and therefore
// fail closed to reflective/opaque PBR without ray bending.
@group(1) @binding(4) var refractive_back_depth: texture_depth_2d;
// Opaque scene depth copied after the opaque pass so screen-space refraction
// rejects foreground occluders (opaque_depth < in.position.z - eps) and only
// refracts objects inside or behind the dielectric surface. A 1x1 dummy skips
// depth filtering when unavailable.
@group(1) @binding(5) var opaque_scene_depth: texture_depth_2d;

struct RefractiveBackfaceGeometry {
  world_position: vec3<f32>,
  valid: f32,
};

fn resident_refractive_backface(in: VertexOut) -> RefractiveBackfaceGeometry {
  return RefractiveBackfaceGeometry(vec3<f32>(0.0), 0.0);
}

fn resident_refraction_max_path_m() -> f32 {
  return 0.0;
}

fn resident_refraction_inverse_view_projection() -> mat4x4<f32> {
  return mat4x4<f32>(
    vec4<f32>(1.0, 0.0, 0.0, 0.0),
    vec4<f32>(0.0, 1.0, 0.0, 0.0),
    vec4<f32>(0.0, 0.0, 1.0, 0.0),
    vec4<f32>(0.0, 0.0, 0.0, 1.0)
  );
}

${S}

fn env_latlong_sample(dir: vec3<f32>, roughness: f32) -> vec3<f32> {
  var d = dir;
  let len2 = dot(d, d);
  if (len2 <= 1.0e-8) {
    d = vec3<f32>(0.0, 1.0, 0.0);
  } else {
    d = d / sqrt(len2);
  }
  let u = atan2(d.z, d.x) * 0.15915494 + 0.5;
  let v = acos(clamp(d.y, -1.0, 1.0)) * 0.31830989;
  let mip_count = f32(textureNumLevels(env_map));
  let lod = clamp(roughness, 0.0, 1.0) * max(mip_count - 1.0, 0.0);
  let sampled = textureSampleLevel(env_map, env_sampler, vec2<f32>(u, v), lod).rgb;
  // The background image is display-encoded; shading runs in linear light.
  return pow(clamp(sampled, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(2.2));
}

fn sample_refracted_scene_color_at_uv(
  sample_uv: vec2<f32>,
  surface_front_depth: f32,
  depth_dims: vec2<u32>,
  color_dims: vec2<u32>
) -> vec4<f32> {
  let inv_vp = resident_refraction_inverse_view_projection();
  let fp = refraction_bilinear_footprint(sample_uv, depth_dims);
  let front_lin = refraction_linear_eye_depth(surface_front_depth, inv_vp);
  let depths = vec4<f32>(
    refraction_linear_eye_depth(textureLoad(opaque_scene_depth, fp.p00, 0), inv_vp),
    refraction_linear_eye_depth(textureLoad(opaque_scene_depth, fp.p10, 0), inv_vp),
    refraction_linear_eye_depth(textureLoad(opaque_scene_depth, fp.p01, 0), inv_vp),
    refraction_linear_eye_depth(textureLoad(opaque_scene_depth, fp.p11, 0), inv_vp)
  );
  let lin_eps = select(
    1.0e-4,
    max(front_lin * 5.0e-4, 1.0e-4),
    abs(inv_vp[2].w) > 1.0e-7
  );
  let w = refraction_depth_filtered_weights(fp.weights, depths, front_lin, lin_eps);
  let w_sum = w.x + w.y + w.z + w.w;
  if (w_sum >= 0.999) {
    let c = textureSampleLevel(scene_color_copy, scene_color_sampler, sample_uv, 0.0).rgb;
    return vec4<f32>(c, 1.0);
  }
  if (w_sum > 1.0e-4) {
    let c_max = max(vec2<i32>(color_dims), vec2<i32>(1)) - vec2<i32>(1);
    let c00 = textureLoad(scene_color_copy, clamp(fp.p00, vec2<i32>(0), c_max), 0).rgb;
    let c10 = textureLoad(scene_color_copy, clamp(fp.p10, vec2<i32>(0), c_max), 0).rgb;
    let c01 = textureLoad(scene_color_copy, clamp(fp.p01, vec2<i32>(0), c_max), 0).rgb;
    let c11 = textureLoad(scene_color_copy, clamp(fp.p11, vec2<i32>(0), c_max), 0).rgb;
    return vec4<f32>((c00 * w.x + c10 * w.y + c01 * w.z + c11 * w.w) / w_sum, 1.0);
  }
  return vec4<f32>(0.0, 0.0, 0.0, 0.0);
}

fn sample_refracted_scene_color_depth_rejected(
  exit_uv: vec2<f32>,
  surface_uv: vec2<f32>,
  surface_front_depth: f32,
  fallback_display: vec3<f32>
) -> vec3<f32> {
  let depth_dims = textureDimensions(opaque_scene_depth);
  let color_dims = textureDimensions(scene_color_copy, 0);
  if (depth_dims.x <= 1u || depth_dims.y <= 1u || color_dims.x <= 1u || color_dims.y <= 1u) {
    return textureSampleLevel(scene_color_copy, scene_color_sampler, exit_uv, 0.0).rgb;
  }
  let primary = sample_refracted_scene_color_at_uv(exit_uv, surface_front_depth, depth_dims, color_dims);
  if (primary.w > 0.5) {
    return primary.rgb;
  }
  let mid_uv = mix(surface_uv, exit_uv, 0.5);
  let mid_sample = sample_refracted_scene_color_at_uv(mid_uv, surface_front_depth, depth_dims, color_dims);
  if (mid_sample.w > 0.5) {
    return mid_sample.rgb;
  }
  let direct_sample = sample_refracted_scene_color_at_uv(surface_uv, surface_front_depth, depth_dims, color_dims);
  if (direct_sample.w > 0.5) {
    return direct_sample.rgb;
  }
  return fallback_display;
}

struct OpticalMaterial {
  base_color_linear: vec3<f32>,
  metalness: f32,
  roughness: f32,
  transmission: f32,
  opacity: f32,
  ior: f32,
  attenuation_linear: vec3<f32>,
  attenuation_distance_m: f32,
  absorption_coefficient_per_m: f32,
  scattering_coefficient_per_m: f32,
  optical_depth: f32,
  spectral_tint_linear: vec3<f32>,
  spectral_offset: f32,
  spectral_count: f32,
  status: f32,
  blocked: f32,
  found: f32,
};

fn id_equal(a: f32, b: f32) -> bool {
  return abs(round(a) - round(b)) < 0.5;
}

fn optical_record_count() -> u32 {
  return arrayLength(&optical_records) / 6u;
}

fn optical_record_row(record_index: u32, row_index: u32) -> vec4<f32> {
  return optical_records[record_index * 6u + row_index];
}

fn spectral_sample_count() -> u32 {
  return arrayLength(&spectral_samples) / 2u;
}

fn spectral_sample_row(sample_index: u32, row_index: u32) -> vec4<f32> {
  return spectral_samples[sample_index * 2u + row_index];
}

fn spectral_wavelength_rgb(wavelength_nm: f32) -> vec3<f32> {
  let w = clamp(wavelength_nm, 380.0, 780.0);
  var rgb = vec3<f32>(0.0);
  if (w < 440.0) {
    rgb = vec3<f32>(-(w - 440.0) / 60.0, 0.0, 1.0);
  } else if (w < 490.0) {
    rgb = vec3<f32>(0.0, (w - 440.0) / 50.0, 1.0);
  } else if (w < 510.0) {
    rgb = vec3<f32>(0.0, 1.0, -(w - 510.0) / 20.0);
  } else if (w < 580.0) {
    rgb = vec3<f32>((w - 510.0) / 70.0, 1.0, 0.0);
  } else if (w < 645.0) {
    rgb = vec3<f32>(1.0, -(w - 645.0) / 65.0, 0.0);
  } else {
    rgb = vec3<f32>(1.0, 0.0, 0.0);
  }
  let edge = select(
    select(1.0, 0.3 + 0.7 * (w - 380.0) / 40.0, w < 420.0),
    0.3 + 0.7 * (780.0 - w) / 80.0,
    w > 700.0
  );
  return pow(clamp(rgb * edge, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(2.2));
}

fn spectral_tint_from_samples(spectral_offset: f32, spectral_count_value: f32, transmission: f32) -> vec3<f32> {
  let total_samples = spectral_sample_count();
  let start = u32(max(0.0, round(spectral_offset)));
  let count = min(u32(max(0.0, round(spectral_count_value))), 32u);
  if (count == 0u || start >= total_samples) {
    return vec3<f32>(1.0);
  }
  var weighted = vec3<f32>(0.0);
  var weight_sum = 0.0;
  for (var local = 0u; local < 32u; local = local + 1u) {
    if (local >= count) {
      break;
    }
    let sample_index = start + local;
    if (sample_index >= total_samples) {
      break;
    }
    let row0 = spectral_sample_row(sample_index, 0u);
    let wavelength_rgb = spectral_wavelength_rgb(row0.x);
    let reflectance = clamp(row0.y, 0.0, 1.0);
    let transmittance = clamp(row0.z, 0.0, 1.0);
    let response = mix(reflectance, transmittance, clamp(transmission, 0.0, 1.0));
    weighted = weighted + wavelength_rgb * response;
    weight_sum = weight_sum + max(response, 0.0001);
  }
  if (!(weight_sum > 0.0)) {
    return vec3<f32>(1.0);
  }
  let tint = weighted / weight_sum;
  let max_channel = max(max(tint.r, tint.g), tint.b);
  return clamp(tint / max(max_channel, 0.0001), vec3<f32>(0.0), vec3<f32>(1.0));
}

struct SpectralComplexIndex {
  n_rgb: vec3<f32>,
  k_rgb: vec3<f32>,
  valid: f32,
};

fn spectral_complex_index_rgb(spectral_offset: f32, spectral_count_value: f32) -> SpectralComplexIndex {
  let total_samples = spectral_sample_count();
  let start = u32(max(0.0, round(spectral_offset)));
  let count = min(u32(max(0.0, round(spectral_count_value))), 32u);
  var n_rgb = vec3<f32>(1.0);
  var k_rgb = vec3<f32>(0.0);
  var found = vec3<f32>(0.0);
  var best_distance = vec3<f32>(1.0e9);
  for (var local = 0u; local < 32u; local = local + 1u) {
    if (local >= count) { break; }
    let sample_index = start + local;
    if (sample_index >= total_samples) { break; }
    let row0 = spectral_sample_row(sample_index, 0u);
    let row1 = spectral_sample_row(sample_index, 1u);
    let wavelength_nm = row0.x;
    let n = row1.y;
    let k = row1.z;
    if (!(wavelength_nm >= 380.0 && wavelength_nm <= 780.0 && n >= 1.0 && n < 10.0 && k >= 0.0 && k < 1.0e6)) {
      continue;
    }
    let red_distance = abs(wavelength_nm - 630.0);
    if (wavelength_nm >= 600.0 && red_distance < best_distance.r) {
      best_distance.r = red_distance;
      n_rgb.r = n;
      k_rgb.r = k;
      found.r = 1.0;
    }
    let green_distance = abs(wavelength_nm - 530.0);
    if (wavelength_nm >= 500.0 && wavelength_nm < 600.0 && green_distance < best_distance.g) {
      best_distance.g = green_distance;
      n_rgb.g = n;
      k_rgb.g = k;
      found.g = 1.0;
    }
    let blue_distance = abs(wavelength_nm - 480.0);
    if (wavelength_nm < 500.0 && blue_distance < best_distance.b) {
      best_distance.b = blue_distance;
      n_rgb.b = n;
      k_rgb.b = k;
      found.b = 1.0;
    }
  }
  let valid = select(0.0, 1.0, all(found > vec3<f32>(0.5)));
  return SpectralComplexIndex(n_rgb, k_rgb, valid);
}

fn complex_normal_fresnel_rgb(n_rgb: vec3<f32>, k_rgb: vec3<f32>) -> vec3<f32> {
  let numerator = (n_rgb - vec3<f32>(1.0)) * (n_rgb - vec3<f32>(1.0)) + k_rgb * k_rgb;
  let denominator = (n_rgb + vec3<f32>(1.0)) * (n_rgb + vec3<f32>(1.0)) + k_rgb * k_rgb;
  return clamp(numerator / max(denominator, vec3<f32>(1.0e-8)), vec3<f32>(0.0), vec3<f32>(1.0));
}

fn fallback_optical_material(phase_id: f32) -> OpticalMaterial {
  var color = vec3<f32>(0.72, 0.9, 1.0);
  if (phase_id < 1.5) {
    color = vec3<f32>(0.88, 0.88, 0.82);
  } else if (phase_id < 2.5) {
    color = vec3<f32>(0.28, 0.7, 1.0);
  } else if (phase_id < 3.5) {
    color = vec3<f32>(0.86, 0.96, 1.0);
  }
  return OpticalMaterial(color, 0.0, 0.65, 0.0, 1.0, 1.0, vec3<f32>(1.0), 1.0e20, 0.0, 0.0, 0.0, vec3<f32>(1.0), 0.0, 0.0, 0.0, 1.0, 0.0);
}

fn find_optical_material(material_id: f32, phase_id: f32, optical_state_id: f32) -> OpticalMaterial {
  let count = optical_record_count();
  var fallback_index: i32 = -1;
  for (var record_index = 0u; record_index < count; record_index = record_index + 1u) {
    let row0 = optical_record_row(record_index, 0u);
    let row5 = optical_record_row(record_index, 5u);
    if (id_equal(row0.x, material_id) && id_equal(row0.y, phase_id)) {
      if (id_equal(row5.w, optical_state_id)) {
        let row1 = optical_record_row(record_index, 1u);
        let row2 = optical_record_row(record_index, 2u);
        let row3 = optical_record_row(record_index, 3u);
        let row4 = optical_record_row(record_index, 4u);
        let spectral_tint = spectral_tint_from_samples(row0.z, row0.w, row2.y);
        let spectral_tint_weight = 0.35 * (1.0 - clamp(row1.w, 0.0, 1.0));
        return OpticalMaterial(
          clamp(mix(row1.xyz, row1.xyz * spectral_tint, spectral_tint_weight), vec3<f32>(0.0), vec3<f32>(1.0)),
          clamp(row1.w, 0.0, 1.0),
          clamp(row2.x, 0.04, 1.0),
          clamp(row2.y, 0.0, 1.0),
          clamp(row2.z, 0.0, 1.0),
          max(row2.w, 1.0),
          clamp(row3.xyz, vec3<f32>(0.0), vec3<f32>(1.0)),
          max(row3.w, 0.00001),
          max(row4.x, 0.0),
          max(row4.y, 0.0),
          max(row5.x, 0.0),
          spectral_tint,
          row0.z,
          row0.w,
          row5.z,
          row5.y,
          1.0
        );
      }
      // State-zero fallback is valid only for an ordinary state-zero query.
      // Positive ids are reserved for canonical collective routes; falling
      // those back to bulk condensed optics would grant opacity to a missing
      // or mismatched route instead of failing closed.
      if (id_equal(optical_state_id, 0.0) && id_equal(row5.w, 0.0) && fallback_index < 0) {
        fallback_index = i32(record_index);
      }
    }
  }
  if (fallback_index >= 0) {
    let index = u32(fallback_index);
    let row0 = optical_record_row(index, 0u);
    let row1 = optical_record_row(index, 1u);
    let row2 = optical_record_row(index, 2u);
    let row3 = optical_record_row(index, 3u);
    let row4 = optical_record_row(index, 4u);
    let row5 = optical_record_row(index, 5u);
    let spectral_tint = spectral_tint_from_samples(row0.z, row0.w, row2.y);
    let spectral_tint_weight = 0.35 * (1.0 - clamp(row1.w, 0.0, 1.0));
    return OpticalMaterial(
      clamp(mix(row1.xyz, row1.xyz * spectral_tint, spectral_tint_weight), vec3<f32>(0.0), vec3<f32>(1.0)),
      clamp(row1.w, 0.0, 1.0),
      clamp(row2.x, 0.04, 1.0),
      0.0,
      1.0,
      1.0,
      clamp(row3.xyz, vec3<f32>(0.0), vec3<f32>(1.0)),
      max(row3.w, 0.00001),
      max(row4.x, 0.0),
      max(row4.y, 0.0),
      max(row5.x, 0.0),
      spectral_tint,
      0.0,
      0.0,
      1.0,
      row5.y,
      0.0
    );
  }
  return fallback_optical_material(phase_id);
}

@vertex
fn vs_main(@builtin(vertex_index) vertex_index: u32) -> VertexOut {
  let base = vertex_index * 4u;
  let row0 = surface_vertices[base];
  let row1 = surface_vertices[base + 1u];
  let row2 = surface_vertices[base + 2u];
  let position_m = vec3<f32>(row1.y, row1.z, row1.w);
  var out: VertexOut;
  var clip = camera_data.view_projection * vec4<f32>(position_m, 1.0);
  clip.z = clip.z * 0.5 + clip.w * 0.5;
  if (clip.w <= 0.0) {
    clip = vec4<f32>(2.0, 2.0, 1.0, 1.0);
  }
  out.position = clip;
  out.world_position = position_m;
  out.normal = normalize(row2.xyz + vec3<f32>(0.0001, 0.0002, 0.0003));
  out.material_id = row0.y;
  out.phase_id = row0.z;
  out.optical_state_id = row2.w;
  out.emissive_temperature_k = 0.0;
  return out;
}

fn resident_surface_color(in: VertexOut) -> vec4<f32> {
  let optical = find_optical_material(in.material_id, in.phase_id, in.optical_state_id);
  let blocked = optical.blocked > 0.5 || optical.status == 255.0;
  let optical_depth = clamp(optical.optical_depth, 0.0, 16.0);
  let absorption_depth = clamp(optical.absorption_coefficient_per_m * min(optical.attenuation_distance_m, 1.0), 0.0, 16.0);
  let attenuation_weight = clamp(1.0 - exp(-max(optical_depth, absorption_depth)), 0.0, 1.0);
  let attenuated_base = mix(
    optical.base_color_linear,
    optical.base_color_linear * optical.attenuation_linear,
    attenuation_weight
  );
  let base_color = select(attenuated_base, vec3<f32>(0.55, 0.05, 0.18), blocked);
  let normal = normalize(in.normal);
  let view_dir = resident_view_direction(in.world_position);
  // Positive optical-state ids are reserved for canonical collective routes.
  // Those routes retain the condensed phase for material identity but are
  // participating media, not polished condensed-material boundaries.
  let is_vapor = round(in.phase_id) == 3.0 || in.optical_state_id > 0.5;
  let roughness = clamp(optical.roughness, 0.04, 1.0);
  let metalness = clamp(optical.metalness, 0.0, 1.0);
  // Recovery retains the closure-admitted material IOR (water = 1.333).
  // The refactor-only molecular index is explicitly unvalidated and is not
  // granted rendering authority by this bounded port.
  let refractive_index = max(optical.ior, 1.0);
  let refractive_authority = optical.found > 0.5
    && optical.blocked < 0.5
    && abs(optical.status - 255.0) > 0.5
    && !is_vapor
    && refractive_index > 1.000001
    && refractive_draw_admitted();
  let dielectric_f0_scalar = pow(
    (refractive_index - 1.0) / (refractive_index + 1.0),
    2.0
  );
  let dielectric_f0 = select(vec3<f32>(0.04), vec3<f32>(dielectric_f0_scalar), refractive_authority);
  let spec_nk = spectral_complex_index_rgb(optical.spectral_offset, optical.spectral_count);
  let conductor_f0 = select(base_color, complex_normal_fresnel_rgb(spec_nk.n_rgb, spec_nk.k_rgb), spec_nk.valid > 0.5);
  let f0 = mix(dielectric_f0, conductor_f0, metalness);
  let ndotv = clamp(dot(normal, view_dir), 0.0, 1.0);
  // Sphere-lane PBR parity: the particle bridge renders through Three's
  // MeshPhysicalMaterial (GGX microfacet BRDF, energy-conserving Lambert)
  // under the scene's exact light set - ambient 1.4, hemisphere
  // (0xddffff/0x202a30) 0.9, key directional white 1.1 from (4,8,6), fill
  // 0xbfe9ff 0.5 from (-6,3,-4) - with a RoomEnvironment IBL. This shader
  // mirrors that: same lights, GGX + Smith + Schlick, split-sum environment
  // approximation, then the same ACESFilmic(exposure 1.08) tone pipeline.
  let backface = resident_refractive_backface(in);
  let refraction_max_path_m = resident_refraction_max_path_m();
  let refracted_path = refracted_path_to_back_plane(
    in.world_position,
    backface.world_position,
    backface.valid,
    refract(-view_dir, normal, 1.0 / refractive_index),
    camera_data.view_projection,
    refraction_max_path_m
  );
  let scene_color_available = textureDimensions(scene_color_copy, 0).x > 1u;
  let refracted_geometry_valid = refracted_path.valid > 0.5;
  let transmissive_surface = optical.transmission > 0.01
    && metalness < 0.1
    && !is_vapor
    && refractive_authority
    && refracted_geometry_valid
    && scene_color_available;
  // Three's MeshPhysicalMaterial transmission model: transmitted light
  // REPLACES diffuse reflection (energy conservation) - a clear medium has
  // almost no diffuse term. Adding full diffuse on top of transmission was
  // why surface water read as a bright milky blob while the sphere lane
  // rendered dark glass over the dark scene.
  let diffuse_weight = select(1.0, 1.0 - clamp(optical.transmission, 0.0, 1.0), transmissive_surface);
  let albedo = base_color * (1.0 - metalness) * diffuse_weight;
  let alpha_r = roughness * roughness;
  // Scene lights (linear-light colors x intensity, /pi folded into Lambert).
  let ambient_irradiance_value = max(resident_ambient_irradiance(), 0.0);
  let direct_light_scale = max(resident_direct_light_scale(), 0.0);
  let environment_light_scale = max(resident_environment_light_scale(), 0.0);
  let ambient_irradiance = vec3<f32>(ambient_irradiance_value);
  let hemi_sky = vec3<f32>(0.733, 1.0, 1.0);
  let hemi_ground = vec3<f32>(0.0144, 0.0241, 0.0306);
  let hemi_irradiance = mix(hemi_ground, hemi_sky, clamp(normal.y * 0.5 + 0.5, 0.0, 1.0))
    * 0.9 * direct_light_scale;
  let key_dir = normalize(vec3<f32>(4.0, 8.0, 6.0));
  let key_radiance = vec3<f32>(1.1) * direct_light_scale;
  let fill_dir = normalize(vec3<f32>(-6.0, 3.0, -4.0));
  let fill_radiance = vec3<f32>(0.518, 0.815, 1.0) * 0.5 * direct_light_scale;
  let inv_pi = 0.3183098862;
  let key_ndotl = clamp(dot(normal, key_dir), 0.0, 1.0);
  let fill_ndotl = clamp(dot(normal, fill_dir), 0.0, 1.0);
  let diffuse = albedo * inv_pi
    * (ambient_irradiance + hemi_irradiance + key_radiance * key_ndotl + fill_radiance * fill_ndotl);
  // GGX specular per directional light (D * V_SmithCorrelated * F_Schlick).
  var specular = vec3<f32>(0.0);
  {
    let a2 = alpha_r * alpha_r;
    let dirs = array<vec3<f32>, 2>(key_dir, fill_dir);
    let radiances = array<vec3<f32>, 2>(key_radiance, fill_radiance);
    for (var li = 0u; li < 2u; li = li + 1u) {
      let l = dirs[li];
      let ndotl = clamp(dot(normal, l), 0.0, 1.0);
      if (ndotl <= 0.0) { continue; }
      let h = normalize(l + view_dir);
      let ndoth = clamp(dot(normal, h), 0.0, 1.0);
      let vdoth = clamp(dot(view_dir, h), 0.0, 1.0);
      let d_denom = ndoth * ndoth * (a2 - 1.0) + 1.0;
      let d_ggx = a2 / max(3.14159265 * d_denom * d_denom, 1.0e-6);
      let v_smith = 0.5 / max(
        ndotl * (ndotv * (1.0 - alpha_r) + alpha_r) + ndotv * (ndotl * (1.0 - alpha_r) + alpha_r),
        1.0e-6
      );
      let f_schlick = f0 + (vec3<f32>(1.0) - f0) * pow(max(0.0, 1.0 - vdoth), 5.0);
      specular = specular + radiances[li] * ndotl * d_ggx * v_smith * f_schlick;
    }
  }
  // Environment (RoomEnvironment stand-in): bright interior gradient sampled
  // by the split-sum approximation (Karis analytic env BRDF), so metals
  // reflect the room across the whole surface exactly like the sphere lane.
  var env_color = mix(vec3<f32>(0.23, 0.26, 0.30), vec3<f32>(0.85, 0.92, 1.0),
    clamp(normal.y * 0.5 + 0.5, 0.0, 1.0));
  if (textureDimensions(env_map, 0).x > 1u) {
    env_color = env_latlong_sample(reflect(-view_dir, normal), roughness);
  }
  let env_r = vec4<f32>(-1.0, -0.0275, -0.572, 0.022) * roughness
    + vec4<f32>(1.0, 0.0425, 1.04, -0.04);
  let env_a004 = min(env_r.x * env_r.x, exp2(-9.28 * ndotv)) * env_r.x + env_r.y;
  let env_ab = vec2<f32>(-1.04, 1.04) * env_a004 + env_r.zw;
  let env_specular = env_color * (f0 * env_ab.x + vec3<f32>(env_ab.y))
    * environment_light_scale;
  let scatter_haze = clamp(log2(1.0 + optical.scattering_coefficient_per_m) * 0.018, 0.0, 0.35);
  let rim = pow(max(0.0, 1.0 - ndotv), 3.0) * scatter_haze;
  let ambient_visibility_scale = clamp(ambient_irradiance_value / 1.4, 0.0, 1.0);
  let emissive = resident_surface_emissive(in.emissive_temperature_k);
  // Keep physically derived thermal emission independent of the laboratory
  // illumination controls. Dark-lab mode removes incident light, not glow.
  var lit = diffuse + specular + env_specular
    + base_color * rim * ambient_visibility_scale
    + emissive;
  let spectral_min_trans = clamp(
    min(optical.attenuation_linear.r, min(optical.attenuation_linear.g, optical.attenuation_linear.b)),
    0.01,
    1.0
  );
  if (is_vapor && !blocked) {
    // This proxy is the boundary of an integrated extinction field, not a
    // material interface. Use an isotropic single-scattering source under the
    // admitted scene lights; normal-dependent GGX highlights would turn a
    // cloud into polished droplets even though no such boundary exists.
    // Chromatically absorbing molecular gases (e.g. halogens F2/Cl2/Br2/I2)
    // use Lambertian hemisphere normalization (1/pi) so their true transmitted
    // hue reads accurately against dark backgrounds instead of collapsing 4x.
    let isotropic_phase = 0.07957747155; // 1 / (4 pi)
    let vapor_phase = select(isotropic_phase, inv_pi, spectral_min_trans < 0.995);
    let hemi_mean_radiance = 0.5 * (hemi_sky + hemi_ground)
      * 0.9 * direct_light_scale;
    let incident_radiance = ambient_irradiance
      + hemi_mean_radiance
      + key_radiance
      + fill_radiance;
    lit = base_color * incident_radiance * vapor_phase + emissive;
  }
  // PBR transmission (MeshPhysicalMaterial model): transmissive dielectrics
  // render near-OPAQUE - transparency lives in the transmitted light, not in
  // alpha blending. Transmitted term = environment through the volume,
  // Beer-Lambert attenuated by the material's own absorption over its
  // attenuation distance, weighted by (1 - Fresnel) x transmission. The old
  // path drew water as a ghost alpha film (alpha = 1 - 0.72 x transmission).
  if (transmissive_surface) {
    let fresnel_rgb = clamp(
      f0 + (vec3<f32>(1.0) - f0) * pow(max(0.0, 1.0 - ndotv), 5.0),
      vec3<f32>(0.0),
      vec3<f32>(1.0)
    );
    let path_m_rgb = vec3<f32>(refracted_path.path_m);
    let attenuation_sigma_rgb = -log(clamp(
      optical.attenuation_linear,
      vec3<f32>(1.0e-6),
      vec3<f32>(1.0)
    )) / max(optical.attenuation_distance_m, 1.0e-6);
    let transmitted_tint = refraction_beer_lambert_transmission_rgb(
      attenuation_sigma_rgb,
      path_m_rgb
    );
    let surface_px = refraction_surface_pixel(in.position.xy, textureDimensions(scene_color_copy, 0));
    let surface_uv = select(refracted_path.exit_uv, surface_px.uv, surface_px.valid > 0.5);
    let env_refract_linear = select(
      env_color,
      env_latlong_sample(refract(-view_dir, normal, 1.0 / refractive_index), roughness),
      textureDimensions(env_map, 0).x > 1u
    );
    let fallback_display = pow(clamp(env_refract_linear, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2));
    let refracted = sample_refracted_scene_color_depth_rejected(
      refracted_path.exit_uv,
      surface_uv,
      in.position.z,
      fallback_display
    );
    // The canvas copy is display-encoded; shading runs in linear light.
    let refracted_linear = pow(clamp(refracted, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(2.2));
    let transmitted = refracted_linear * transmitted_tint;
    lit = lit + (vec3<f32>(1.0) - fresnel_rgb)
      * clamp(optical.transmission, 0.0, 1.0)
      * transmitted;
  }
  // Three tone pipeline: exposure, ACESFilmic, then display encode below.
  lit = lit * 1.08;
  let aces_a = lit * (2.51 * lit + vec3<f32>(0.03));
  let aces_b = lit * (2.43 * lit + vec3<f32>(0.59)) + vec3<f32>(0.14);
  lit = clamp(aces_a / aces_b, vec3<f32>(0.0), vec3<f32>(1.0));
  // Condensed dielectrics remain alpha-one: their transparency comes only
  // from the PBR transmitted-light term above.  Gas is different.  Until the
  // phase-volume integrator owns this pass, its surface proxy represents
  // Beer-Lambert coverage and must be premultiplied/non-depth-writing.  Treat
  // blocked vapor closures as visible diagnostics instead of invisible depth
  // occluders.
  // For a locally convex reconstructed volume, |n.v| is the normalized
  // line-of-sight chord of a spherical patch. Applying Beer-Lambert to that
  // physical path estimate softens the silhouette without inventing an
  // opacity curve or altering the transported optical depth.
  // Include peak visible-band Beer-Lambert chromatic extinction (420..700 nm)
  // across the resolved volume chord so spectrally absorbing gases whose band
  // lies in blue/violet (e.g. F2, Cl2, Br2, I2) retain physical optical depth
  // instead of vanishing under 555 nm green-weighted photopic mean, while
  // colorless gases (attenuation_linear = 1, alpha_vis = 0) stay strictly transparent.
  var peak_vis_alpha_per_m = 0.0;
  if (is_vapor && !blocked && spectral_min_trans < 0.995) {
    let total_spec = spectral_sample_count();
    let spec_start = u32(max(0.0, round(optical.spectral_offset)));
    let spec_count = min(u32(max(0.0, round(optical.spectral_count))), 32u);
    for (var si = 0u; si < 32u; si = si + 1u) {
      if (si >= spec_count || (spec_start + si) >= total_spec) { break; }
      let srow0 = spectral_sample_row(spec_start + si, 0u);
      if (srow0.x >= 420.0 && srow0.x <= 700.0) {
        peak_vis_alpha_per_m = max(peak_vis_alpha_per_m, max(srow0.w, 0.0));
      }
    }
  }
  let gas_chord_m = clamp(0.5 * refraction_max_path_m, 0.25, 2.0);
  let chromatic_vapor_depth = max(-log(spectral_min_trans), peak_vis_alpha_per_m * gas_chord_m);
  let effective_vapor_depth = max(optical_depth, chromatic_vapor_depth);
  let projected_chord_fraction = clamp(ndotv, 0.0, 1.0);
  let projected_optical_depth = optical_depth * projected_chord_fraction;
  let projected_effective_depth = effective_vapor_depth * projected_chord_fraction;
  var vapor_alpha = clamp(1.0 - exp(-projected_optical_depth), 0.0, 1.0);
  vapor_alpha = max(vapor_alpha, clamp(1.0 - exp(-projected_effective_depth), 0.0, 1.0));
  // Kirchhoff radiative emission: incandescent vapor/plasma plumes above the
  // Draper point (emissive > 0) emit thermal radiance along their projected
  // chord instead of being erased by zero cold-gas visible-band absorption.
  let thermal_emissive_peak = max(emissive.r, max(emissive.g, emissive.b));
  if (is_vapor && !blocked && thermal_emissive_peak > 0.0) {
    let thermal_vapor_alpha = clamp(
      1.0 - exp(-0.85 * projected_chord_fraction * thermal_emissive_peak),
      0.0,
      1.0
    );
    vapor_alpha = max(vapor_alpha, thermal_vapor_alpha);
  }
  // Positive optical-state ids are reserved for canonical collective routes.
  // Those routes fail closed when their typed closure is blocked; the legacy
  // red diagnostic remains available only for an ordinary gas surface.
  if (blocked && is_vapor && in.optical_state_id < 0.5) {
    vapor_alpha = 1.0;
  }
  let output_alpha = select(1.0, vapor_alpha, is_vapor);
  // The canvas format is non-sRGB (getPreferredCanvasFormat), so linear-light
  // shading must be display-encoded here or everything reads ~2x too dark.
  let display_lit = pow(clamp(lit, vec3<f32>(0.0), vec3<f32>(1.0)), vec3<f32>(1.0 / 2.2));
  return vec4<f32>(display_lit * output_alpha, output_alpha);
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4<f32> {
  return resident_surface_color(in);
}

`,E=16*Float32Array.BYTES_PER_ELEMENT+192+16*Float32Array.BYTES_PER_ELEMENT,D=T.replace(`struct CameraUniform {
  view_projection: mat4x4<f32>,
};`,`struct CameraUniform {
  view_projection: mat4x4<f32>,
  vertex_count: u32,
  source_stride_floats: u32,
  surface_index: u32,
  triangle_count: u32,
  material_id: f32,
  phase_id: f32,
  optical_state_id: f32,
  density: f32,
  isolation: f32,
  source_voxel_base: f32,
  transparency_class_id: f32,
  depth_write_flag: f32,
  render_order: f32,
  fallback_normal_x: f32,
  fallback_normal_y: f32,
  fallback_normal_z: f32,
  position_scale_m: f32,
  position_origin_x_m: f32,
  position_origin_y_m: f32,
  position_origin_z_m: f32,
  position_grid_bias: f32,
  position_transform_enabled: f32,
  ambient_light_suppression: f32,
  direct_light_suppression: f32,
  position_clamp_min_x_m: f32,
  position_clamp_min_y_m: f32,
  position_clamp_min_z_m: f32,
  position_clamp_max_x_m: f32,
  position_clamp_max_y_m: f32,
  position_clamp_max_z_m: f32,
  position_clamp_enabled: f32,
  environment_light_suppression: f32,
  bounds_center_x_m: f32,
  bounds_center_y_m: f32,
  bounds_center_z_m: f32,
  bounds_radius_m: f32,
  field_dim_x: u32,
  field_dim_y: u32,
  field_dim_z: u32,
  field_stride_x: u32,
  field_stride_y: u32,
  field_stride_z: u32,
  field_offset: u32,
  field_gradient_enabled: f32,
  camera_position_x_m: f32,
  camera_position_y_m: f32,
  camera_position_z_m: f32,
  emissive_temperature_k: f32,
  inverse_view_projection: mat4x4<f32>,
};`).replace(`fn resident_view_direction(world_position: vec3<f32>) -> vec3<f32> {
  return normalize(vec3<f32>(0.15, 0.25, 1.0));
}`,`fn resident_view_direction(world_position: vec3<f32>) -> vec3<f32> {
  let camera_position = vec3<f32>(
    camera_data.camera_position_x_m,
    camera_data.camera_position_y_m,
    camera_data.camera_position_z_m
  );
  let to_camera = camera_position - world_position;
  if (dot(to_camera, to_camera) <= 0.000001) {
    return normalize(vec3<f32>(0.15, 0.25, 1.0));
  }
  return normalize(to_camera);
}`).replace(`fn refractive_draw_admitted() -> bool {
  return true;
}`,`fn refractive_draw_admitted() -> bool {
  return abs(camera_data.transparency_class_id - 2.0) < 0.5;
}`).replace(`fn resident_ambient_irradiance() -> f32 {
  return 1.4;
}

fn resident_direct_light_scale() -> f32 {
  return 1.0;
}

fn resident_environment_light_scale() -> f32 {
  return 1.0;
}`,`fn resident_ambient_irradiance() -> f32 {
  let suppression = clamp(camera_data.ambient_light_suppression, 0.0, 1.0);
  return mix(1.4, 0.03, suppression);
}

fn resident_direct_light_scale() -> f32 {
  return 1.0 - clamp(camera_data.direct_light_suppression, 0.0, 1.0);
}

fn resident_environment_light_scale() -> f32 {
  return 1.0 - clamp(camera_data.environment_light_suppression, 0.0, 1.0);
}`).replace(`fn resident_refractive_backface(in: VertexOut) -> RefractiveBackfaceGeometry {
  return RefractiveBackfaceGeometry(vec3<f32>(0.0), 0.0);
}`,`fn resident_refractive_backface(in: VertexOut) -> RefractiveBackfaceGeometry {
  let dimensions = textureDimensions(refractive_back_depth);
  let surface_pixel = refraction_surface_pixel(in.position.xy, dimensions);
  if (!(surface_pixel.valid > 0.5)) {
    return RefractiveBackfaceGeometry(vec3<f32>(0.0), 0.0);
  }
  let back_depth = textureLoad(refractive_back_depth, surface_pixel.pixel, 0);
  let back_point = refraction_unproject_uv_depth(
    surface_pixel.uv,
    back_depth,
    camera_data.inverse_view_projection
  );
  if (!(back_point.valid > 0.5)) {
    return RefractiveBackfaceGeometry(vec3<f32>(0.0), 0.0);
  }
  let back_world = back_point.world_position;
  return RefractiveBackfaceGeometry(
    back_world,
    refraction_rear_surface_admitted(
      in.position.z,
      back_depth,
      in.world_position,
      back_world,
      in.normal,
      resident_view_direction(in.world_position),
      resident_refraction_max_path_m()
    )
  );
}`).replace(`fn resident_refraction_max_path_m() -> f32 {
  return 0.0;
}

fn resident_refraction_inverse_view_projection() -> mat4x4<f32> {
  return mat4x4<f32>(
    vec4<f32>(1.0, 0.0, 0.0, 0.0),
    vec4<f32>(0.0, 1.0, 0.0, 0.0),
    vec4<f32>(0.0, 0.0, 1.0, 0.0),
    vec4<f32>(0.0, 0.0, 0.0, 1.0)
  );
}`,`fn resident_refraction_max_path_m() -> f32 {
  let radius_m = camera_data.bounds_radius_m;
  return select(
    0.0,
    2.0 * radius_m,
    radius_m == radius_m && abs(radius_m) < 1.0e20 && radius_m > 1.0e-6
  );
}

fn resident_refraction_inverse_view_projection() -> mat4x4<f32> {
  return camera_data.inverse_view_projection;
}`).replace(`fn resident_surface_emissive(emissive_temperature_k: f32) -> vec3<f32> {
  return vec3<f32>(0.0);
}`,`fn resident_surface_emissive(emissive_temperature_k: f32) -> vec3<f32> {
  // Field-sampled per-fragment temperature when available; per-surface
  // closure temperature where the field is empty or unbound.
  let temperature_k = select(camera_data.emissive_temperature_k, emissive_temperature_k, emissive_temperature_k > 0.0);
  return blackbody_emission_rgb(temperature_k);
}`).replace(`@group(0) @binding(0) var<storage, read> surface_vertices: array<vec4<f32>>;`,`@group(0) @binding(0) var<storage, read> compact_position_rows: array<f32>;
@group(0) @binding(4) var<storage, read> compact_packed_normals: array<u32>;
@group(0) @binding(5) var<storage, read> compact_vertex_temperatures_k: array<f32>;`).replace(/@vertex\nfn vs_main\(@builtin\(vertex_index\) vertex_index: u32\) -> VertexOut \{[\s\S]*?\n\}\n\nfn resident_surface_color/,`fn compact_position(vertex_index: u32) -> vec3<f32> {
  let offset = vertex_index * camera_data.source_stride_floats;
  return vec3<f32>(
    compact_position_rows[offset + 0u],
    compact_position_rows[offset + 1u],
    compact_position_rows[offset + 2u]
  );
}

fn compact_world_position(vertex_index: u32) -> vec3<f32> {
  var p = compact_position(vertex_index);
  if (camera_data.position_transform_enabled > 0.5) {
    p = vec3<f32>(
      camera_data.position_origin_x_m,
      camera_data.position_origin_y_m,
      camera_data.position_origin_z_m
    ) + (p + vec3<f32>(camera_data.position_grid_bias)) * camera_data.position_scale_m;
  }
  if (camera_data.position_clamp_enabled > 0.5) {
    p = clamp(
      p,
      vec3<f32>(
        camera_data.position_clamp_min_x_m,
        camera_data.position_clamp_min_y_m,
        camera_data.position_clamp_min_z_m
      ),
      vec3<f32>(
        camera_data.position_clamp_max_x_m,
        camera_data.position_clamp_max_y_m,
        camera_data.position_clamp_max_z_m
      )
    );
  }
  return p;
}

fn compact_normal(vertex_index: u32) -> vec3<f32> {
  let triangle_base = vertex_index - (vertex_index % 3u);
  let p0 = compact_world_position(triangle_base + 0u);
  let p1 = compact_world_position(triangle_base + 1u);
  let p2 = compact_world_position(triangle_base + 2u);
  let n = cross(p1 - p0, p2 - p0);
  if (length(n) <= 0.000000000001) {
    return normalize(vec3<f32>(
      camera_data.fallback_normal_x,
      camera_data.fallback_normal_y,
      camera_data.fallback_normal_z
    ) + vec3<f32>(0.0001, 0.0002, 0.0003));
  }
  return normalize(n);
}

fn octahedral_sign_not_zero(v: vec2<f32>) -> vec2<f32> {
  return select(vec2<f32>(-1.0), vec2<f32>(1.0), v >= vec2<f32>(0.0));
}

fn compact_packed_normal(vertex_index: u32) -> vec3<f32> {
  if (vertex_index >= arrayLength(&compact_packed_normals)) {
    return vec3<f32>(0.0);
  }
  let packed = compact_packed_normals[vertex_index];
  if (packed == 0x80008000u) {
    return vec3<f32>(0.0);
  }
  let oct = unpack2x16snorm(packed);
  var normal = vec3<f32>(oct, 1.0 - abs(oct.x) - abs(oct.y));
  if (normal.z < 0.0) {
    normal = vec3<f32>(
      (vec2<f32>(1.0) - abs(normal.yx)) * octahedral_sign_not_zero(normal.xy),
      normal.z
    );
  }
  let length_squared = dot(normal, normal);
  if (length_squared <= 0.000000000001) {
    return vec3<f32>(0.0);
  }
  return normal / sqrt(length_squared);
}

@vertex
fn vs_main(@builtin(vertex_index) vertex_index: u32) -> VertexOut {
  let position_m = compact_world_position(vertex_index);
  var out: VertexOut;
  var clip = camera_data.view_projection * vec4<f32>(position_m, 1.0);
  clip.z = clip.z * 0.5 + clip.w * 0.5;
  if (clip.w <= 0.0) {
    clip = vec4<f32>(2.0, 2.0, 1.0, 1.0);
  }
  out.position = clip;
  out.world_position = position_m;
  var normal = compact_normal(vertex_index);
  let smooth_normal = compact_packed_normal(vertex_index);
  if (dot(smooth_normal, smooth_normal) > 0.25) {
    normal = smooth_normal;
  }
  out.normal = normal;
  out.material_id = camera_data.material_id;
  out.phase_id = camera_data.phase_id;
  out.optical_state_id = camera_data.optical_state_id;
  var vertex_temperature_k = 0.0;
  if (vertex_index < arrayLength(&compact_vertex_temperatures_k)) {
    vertex_temperature_k = compact_vertex_temperatures_k[vertex_index];
  }
  out.emissive_temperature_k = vertex_temperature_k;
  return out;
}

fn resident_surface_color`),O=`
struct WorkerSurfaceMotionUniform {
  grid: vec4<u32>,
  motion: vec4<f32>,
};
@group(0) @binding(6) var<storage, read> isosurface_motion_rows: array<vec4<f32>>;
@group(0) @binding(7) var<uniform> surface_motion: WorkerSurfaceMotionUniform;
${C}
`,k=`@vertex
fn vs_main(@builtin(vertex_index) vertex_index: u32) -> VertexOut {
  var normal = compact_normal(vertex_index);
  let smooth_normal = compact_packed_normal(vertex_index);
  if (dot(smooth_normal, smooth_normal) > 0.25) {
    normal = smooth_normal;
  }
  let motion = sample_isosurface_motion(
    compact_position(vertex_index) + vec3<f32>(camera_data.position_grid_bias),
    camera_data.position_scale_m, normal, surface_motion.motion.x, surface_motion.motion.y,
    surface_motion.grid.x, surface_motion.grid.y, surface_motion.grid.z
  );
  let position_m = compact_world_position(vertex_index) + motion.displacement;
  var out: VertexOut;
  var clip = camera_data.view_projection * vec4<f32>(position_m, 1.0);
  clip.z = clip.z * 0.5 + clip.w * 0.5;
  if (clip.w <= 0.0) {
    clip = vec4<f32>(2.0, 2.0, 1.0, 1.0);
  }
  out.position = clip;
  out.world_position = position_m;
  out.normal = motion.normal;
  out.material_id = camera_data.material_id;
  out.phase_id = camera_data.phase_id;
  out.optical_state_id = camera_data.optical_state_id;
  var vertex_temperature_k = 0.0;
  if (vertex_index < arrayLength(&compact_vertex_temperatures_k)) {
    vertex_temperature_k = compact_vertex_temperatures_k[vertex_index];
  }
  out.emissive_temperature_k = vertex_temperature_k;
  return out;
}
`,A=/@vertex\nfn vs_main\(@builtin\(vertex_index\) vertex_index: u32\) -> VertexOut \{[\s\S]*?\n\}\n/;if(!A.test(D))throw Error(`shared native compact vertex entry unavailable for retained motion`);var j=O+D.replace(A,k);function M({pixels:e,width:t,height:n,mipLevelCount:r,sampleCount:i=64}={}){let a=Math.max(1,Math.round(Number(t)||0)),o=Math.max(1,Math.round(Number(n)||0)),s=Math.max(1,Math.round(Number(r)||1)),c=Math.max(1,Math.round(Number(i)||1)),l=new Float32Array(a*o*3);for(let t=0;t<a*o;t+=1)l[t*3+0]=((e[t*4+0]||0)/255)**2.2,l[t*3+1]=((e[t*4+1]||0)/255)**2.2,l[t*3+2]=((e[t*4+2]||0)/255)**2.2;let u=(e,t,n)=>{let r=e*a-.5,i=Math.min(Math.max(t*o-.5,0),o-1),s=Math.floor(r),c=Math.floor(i),u=r-s,d=i-c,f=(s%a+a)%a,p=(f+1)%a,m=Math.min(Math.max(c,0),o-1),h=Math.min(m+1,o-1);for(let e=0;e<3;e+=1){let t=l[(m*a+f)*3+e]*(1-u)+l[(m*a+p)*3+e]*u,r=l[(h*a+f)*3+e]*(1-u)+l[(h*a+p)*3+e]*u;n[e]=t*(1-d)+r*d}},d=[],f=a,p=o,m=[0,0,0];for(let t=0;t<s;t+=1){let n=new Uint8ClampedArray(f*p*4);if(t===0)for(let t=0;t<f*p;t+=1)n[t*4+0]=e[t*4+0],n[t*4+1]=e[t*4+1],n[t*4+2]=e[t*4+2],n[t*4+3]=255;else{let e=t/Math.max(1,s-1),r=e*e,i=new Float32Array(c*3);for(let e=0;e<c;e+=1){let t=(e+.5)/c,n=e;n=(n<<16|n>>>16)>>>0,n=((n&1431655765)<<1|(n&2863311530)>>>1)>>>0,n=((n&858993459)<<2|(n&3435973836)>>>2)>>>0,n=((n&252645135)<<4|(n&4042322160)>>>4)>>>0,n=((n&16711935)<<8|(n&4278255360)>>>8)>>>0;let a=n*23283064365386963e-26,o=2*Math.PI*t,s=Math.sqrt((1-a)/(1+(r*r-1)*a)),l=Math.sqrt(Math.max(0,1-s*s));i[e*3+0]=Math.cos(o)*l,i[e*3+1]=Math.sin(o)*l,i[e*3+2]=s}for(let e=0;e<p;e+=1){let t=(e+.5)/p*Math.PI,r=Math.cos(t),a=Math.sin(t);for(let t=0;t<f;t+=1){let o=((t+.5)/f-.5)*2*Math.PI,s=Math.cos(o)*a,l=Math.sin(o)*a,d=Math.abs(r)<.999,p=+!d,h=+!!d,g=h*l-0*r,_=0*s-p*l,v=p*r-h*s,y=Math.hypot(g,_,v)||1;g/=y,_/=y,v/=y;let b=r*v-l*_,x=l*g-s*v,S=s*_-r*g,C=0,w=0,T=0,E=0;for(let e=0;e<c;e+=1){let t=i[e*3+0]*g+i[e*3+1]*b+i[e*3+2]*s,n=i[e*3+0]*_+i[e*3+1]*x+i[e*3+2]*r,a=i[e*3+0]*v+i[e*3+1]*S+i[e*3+2]*l,o=s*t+r*n+l*a,c=2*o*t-s,d=2*o*n-r,f=2*o*a-l,p=s*c+r*d+l*f;p<=0||(u(Math.atan2(f,c)*.15915494+.5,Math.acos(Math.min(Math.max(d,-1),1))*.31830989,m),C+=m[0]*p,w+=m[1]*p,T+=m[2]*p,E+=p)}let D=E>0?1/E:0,O=(e*f+t)*4;n[O+0]=Math.round(Math.min(Math.max(C*D,0),1)**(1/2.2)*255),n[O+1]=Math.round(Math.min(Math.max(w*D,0),1)**(1/2.2)*255),n[O+2]=Math.round(Math.min(Math.max(T*D,0),1)**(1/2.2)*255),n[O+3]=255}}}d.push({width:f,height:p,pixels:n}),f=Math.max(1,f>>1),p=Math.max(1,p>>1)}return d}var N=E,P=136,F=6,I=20,L=(e,t)=>(Array.isArray(e)||ArrayBuffer.isView(e))&&e.length===t&&Array.from(e).every(Number.isFinite);function R(e,t){if(e.byteLength!==t.byteLength)return!1;let n=new Uint8Array(e.buffer,e.byteOffset,e.byteLength),r=new Uint8Array(t.buffer,t.byteOffset,t.byteLength);return n.every((e,t)=>e===r[t])}function ee(e,t){return e.schema===t.schema&&e.recordCount===t.recordCount&&e.spectralSampleCount===t.spectralSampleCount&&e.recordStrideBytes===t.recordStrideBytes&&e.spectralSampleStrideBytes===t.spectralSampleStrideBytes&&R(e.records,t.records)&&R(e.spectralSamples,t.spectralSamples)}function z(e){let r=e?.opticalTable;if(e?.schema!==`peercompute.ulg.worker-native-surface-material.v0`||r?.schema!==`peercompute.ulg.optical-gpu-table.v0`||!(r.records instanceof Float32Array)||!(r.spectralSamples instanceof Float32Array)||!Number.isSafeInteger(r.recordCount)||r.recordCount<=0||!Number.isSafeInteger(r.spectralSampleCount)||r.spectralSampleCount<0||r.recordStrideFloats!==n||r.recordStrideBytes!==n*4||r.spectralSampleStrideFloats!==t||r.spectralSampleStrideBytes!==t*4||r.records.length!==r.recordCount*n||r.spectralSamples.length!==r.spectralSampleCount*t||!r.records.every(Number.isFinite)||!r.spectralSamples.every(Number.isFinite))throw TypeError(`worker native surface requires the exact finite optical closure table`);return Object.freeze({...e,lightingProfile:Object.freeze({...e.lightingProfile}),backgroundClearValue:Object.freeze({...e.backgroundClearValue}),opticalTable:Object.freeze({schema:r.schema,recordCount:r.recordCount,recordStrideFloats:n,recordStrideBytes:n*4,spectralSampleCount:r.spectralSampleCount,spectralSampleStrideFloats:t,spectralSampleStrideBytes:t*4,records:new Float32Array(r.records),spectralSamples:new Float32Array(r.spectralSamples)})})}function te(e,t,n){let r=new Float32Array(N/4),i=new Uint32Array(r.buffer);if(!L(e.viewProjectionMatrix,16)||!L(n,16))throw TypeError(`native surface requires finite forward and inverse camera matrices`);r.set(e.viewProjectionMatrix,0),r.set(n,64);let a=t.metadata||{},o=t.translation?.surfaceDraw||{},s=t.translation?.surfaceVertices||{},c=t.translation?.positionTransform||t.descriptor?.positionTransform||{},l=t.translation?.positionClamp||{},u=(e.nativeSurfaceAppearance||e.request?.nativeSurfaceMaterial||{}).lightingProfile||{};i[16]=s.compactPositionRowsVertexCount??s.compactPositionRowsBufferRowCount??0,i[17]=s.compactPositionRowsStrideFloats??o.compactPositionRowsStrideFloats??4,i[18]=t.descriptor?.surfaceIndex||0,r[20]=Number(a.materialId)||0,r[21]=Number(a.phaseId)||0,r[22]=Number(a.opticalStateId)||0,r[23]=Number(a.density)||0,r[24]=Number(t.descriptor?.isovalue)||0,r[26]=Number(a.transparencyClassId)||0,r[27]=Number(a.depthWriteFlag)===0?0:1,r[28]=Number(a.renderOrder)||0,r.set([0,1,0],29);let d=c.enabled===!0;r[32]=d&&Number.isFinite(c.scaleM)?c.scaleM:1,r.set(d&&L(c.originM,3)?c.originM:[0,0,0],33),r[36]=d&&Number.isFinite(c.gridBias)?c.gridBias:0,r[37]=+!!d,r[38]=Number(u.nativeAmbientSuppression)||0,r[39]=Number(u.nativeDirectSuppression)||0,l.enabled===!0&&L(l.minM,3)&&L(l.maxM,3)&&(r.set(l.minM,40),r.set(l.maxM,43),r[46]=1),r[47]=Number(u.nativeEnvironmentSuppression)||0;let f=e.boxDimsM;return r[51]=L(f,3)?Math.hypot(...f)/2:0,r.set(L(e.cameraPositionM,3)?e.cameraPositionM:[0,0,0],60),r[63]=Math.max(0,Number(a.emissiveTemperatureK)||0),r}function B(e){let t=Math.max(0,Number(e?.drawMotionAgeS)||0),n=Number(e?.motionPacing?.maxSimulationAgeS)||0;if(!(t>0)||!(n>0))return t;let r=n*.65;return r*(1-Math.exp(-t/r))}function ne(e,t,n){let r=new Float32Array(32/4);if(!e.motionField?.buffer)return r;let i=new Uint32Array(r.buffer);return i[0]=t.descriptor?.fieldOffset??0,i[1]=t.metadata?.resolution??0,i[2]=e.motionField.rowCount,r[4]=B(e),r[5]=Math.abs(n[32]),r}function re(e){let t=e?.metadata||{};return t.renderLayer===`vapor-surface`||Number(t.transparencyClassId)===1?`vapor`:t.renderLayer===`refractive-surface`||Number(t.transparencyClassId)===2?`refractive`:`opaque`}function V({device:t,format:n,depthFormat:a,onAppearanceReady:l=null,fetchImage:u=(...e)=>globalThis.fetch(...e),decodeImage:d=(...e)=>globalThis.createImageBitmap(...e),createEnvironmentCanvas:f=(e,t)=>new globalThis.OffscreenCanvas(e,t),createBackgroundCanvas:p=f}){let m=!1,h=null,g=new Map,_=new Map,v=new Set,y=new Set,b=e=>(y.add(e),e),x=typeof globalThis.GPUDevice==`function`&&t instanceof globalThis.GPUDevice,S=(e,n,r,i)=>b(x?c(o(t,{bucketKey:e,label:n,size:r,usage:i}),t,{bucketKey:e,size:r,usage:i}):t.createBuffer({label:n,size:r,usage:i})),C=e=>{let n=[...new Set(e.filter(e=>e&&y.has(e)))];for(let e of n)y.delete(e);n.length!==0&&i(t,()=>{for(let e of n)r(e,{allowPool:!m&&x})})},T=t.createSampler({magFilter:`linear`,minFilter:`linear`,mipmapFilter:`linear`,addressModeU:`clamp-to-edge`,addressModeV:`clamp-to-edge`}),E=t.createSampler({magFilter:`linear`,minFilter:`linear`,mipmapFilter:`linear`,addressModeU:`repeat`,addressModeV:`clamp-to-edge`}),D=b(t.createTexture({label:`ulg-worker-native-dummy-color`,size:[1,1],format:`rgba8unorm`,usage:F}));t.queue.writeTexture({texture:D},new Uint8Array([0,0,0,255]),{bytesPerRow:4},[1,1]);let O=b(t.createTexture({label:`ulg-worker-native-dummy-back-depth`,size:[1,1],format:`depth32float`,usage:I})),k=b(t.createTexture({label:`ulg-worker-native-dummy-opaque-depth`,size:[1,1],format:a,usage:I})),A=b(t.createBuffer({label:`ulg-worker-native-no-vertex-temperature`,size:16,usage:P})),N=b(t.createBuffer({label:`ulg-worker-native-no-motion`,size:16,usage:P})),L=t.createShaderModule({label:`ulg-worker-shared-native-surface`,code:j}),R=t.createBindGroupLayout({entries:[{binding:0,visibility:1,buffer:{type:`read-only-storage`}},{binding:1,visibility:3,buffer:{type:`uniform`}},{binding:2,visibility:2,buffer:{type:`read-only-storage`}},{binding:3,visibility:2,buffer:{type:`read-only-storage`}},{binding:4,visibility:1,buffer:{type:`read-only-storage`}},{binding:5,visibility:1,buffer:{type:`read-only-storage`}},{binding:6,visibility:1,buffer:{type:`read-only-storage`}},{binding:7,visibility:1,buffer:{type:`uniform`,minBindingSize:32}}]}),z=t.createBindGroupLayout({entries:[{binding:0,visibility:2,texture:{sampleType:`float`}},{binding:1,visibility:2,sampler:{type:`filtering`}},{binding:2,visibility:2,texture:{sampleType:`float`}},{binding:3,visibility:2,sampler:{type:`filtering`}},{binding:4,visibility:2,texture:{sampleType:`depth`}},{binding:5,visibility:2,texture:{sampleType:`depth`}}]}),B=t.createPipelineLayout({bindGroupLayouts:[R,z]}),V=e=>t.createRenderPipelineAsync?t.createRenderPipelineAsync(e):Promise.resolve(t.createRenderPipeline(e)),H={},ie={color:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`},alpha:{srcFactor:`one`,dstFactor:`one-minus-src-alpha`,operation:`add`}},U=(async()=>{let e=(await L.getCompilationInfo?.())?.messages?.filter(e=>e.type===`error`)||[];if(e.length)throw Error(e.map(e=>e.message).join(`; `));await Promise.all([`opaque`,`vapor`,`backface`].map(async e=>{let t=e===`backface`;H[e]=await V({label:`ulg-worker-native-surface-${e}`,layout:B,vertex:{module:L,entryPoint:`vs_main`},...t?{}:{fragment:{module:L,entryPoint:`fs_main`,targets:[{format:n,...e===`vapor`?{blend:ie}:{}}]}},primitive:{topology:`triangle-list`,cullMode:t?`front`:`back`},depthStencil:{format:t?`depth32float`:a,depthWriteEnabled:e!==`vapor`,depthCompare:t?`less`:`less-equal`}})}));let r=t.createShaderModule({code:w});H.background=await V({label:`ulg-worker-native-background`,layout:`auto`,vertex:{module:r,entryPoint:`vs_main`},fragment:{module:r,entryPoint:`fs_main`,targets:[{format:n}]},primitive:{topology:`triangle-list`},depthStencil:{format:a,depthWriteEnabled:!1,depthCompare:`always`}})})(),W=e=>{if(!(m||_.get(e.url)!==e||e.refs<=0))try{l?.({backgroundImageUrl:e.url,status:e.status,error:e.error})}catch{}},G=e=>{e&&(e.width=1,e.height=1)},ae=e=>{if(!e)return null;let n=_.get(e);return n||(n={url:e,refs:0,texture:null,status:`pending`,error:null,environmentTexture:null,environmentStatus:`pending`,environmentError:null,abort:new AbortController},_.set(e,n),n.ready=Promise.resolve().then(async()=>{let r=await u(e,{signal:n.abort.signal});if(!r.ok)throw Error(`native background image HTTP ${r.status}`);if(m||_.get(e)!==n)return;let i=await d(await r.blob()),a=null;try{if(m||_.get(e)!==n)return;let r=Math.max(1,Number(i.width)||1),o=Math.max(1,Number(i.height)||1),s=Math.max(1,Math.floor(Number(t.limits?.maxTextureDimension2D)||2048)),c=Math.min(1,Math.min(2048,s)/Math.max(r,o));n.width=Math.max(1,Math.round(r*c)),n.height=Math.max(1,Math.round(o*c)),a=p(n.width,n.height);let l=a.getContext(`2d`,{willReadFrequently:!0});if(!l)throw Error(`native background resize sampler unavailable`);l.drawImage(i,0,0,n.width,n.height);let u=l.getImageData(0,0,n.width,n.height).data,d=n.width*4,h=Math.ceil(d/256)*256,g=u;if(h!==d){g=new Uint8Array(h*n.height);for(let e=0;e<n.height;e++)g.set(u.subarray(e*d,(e+1)*d),e*h)}n.texture=b(t.createTexture({label:`ulg-worker-native-background-image`,size:[n.width,n.height,1],format:`rgba8unorm`,usage:F})),t.queue.writeTexture({texture:n.texture},g,{bytesPerRow:h,rowsPerImage:n.height},[n.width,n.height,1]),G(a),a=null,n.status=`ready`;let v=null;try{v=f(256,128);let e=v.getContext(`2d`,{willReadFrequently:!0});if(!e)throw Error(`native environment 2D image sampler unavailable`);e.drawImage(i,0,0,256,128);let r=M({pixels:e.getImageData(0,0,256,128).data,width:256,height:128,mipLevelCount:9,sampleCount:64});n.environmentTexture=b(t.createTexture({label:`ulg-worker-native-environment-prefilter`,size:[256,128],format:`rgba8unorm`,mipLevelCount:9,usage:F}));for(let e=0;e<r.length;e++)t.queue.writeTexture({texture:n.environmentTexture,mipLevel:e},r[e].pixels,{bytesPerRow:r[e].width*4,rowsPerImage:r[e].height},[r[e].width,r[e].height,1]);n.environmentStatus=`ready`}catch(e){C([n.environmentTexture]),n.environmentTexture=null,n.environmentStatus=`failed`,n.environmentError=String(e?.message||e)}finally{G(v)}}finally{G(a),i.close()}}).catch(e=>{C([n.texture]),n.texture=null,n.status=`failed`,n.error=String(e?.message||e),n.environmentStatus=`unavailable-background-failed`}).finally(()=>W(n))),n.refs+=1,n},K=e=>{!e||--e.refs>0||(_.get(e.url)===e&&_.delete(e.url),e.abort.abort(),C([e.texture,e.environmentTexture]))},oe=n=>{for(let e of v)if(ee(e.table,n))return e.refs+=1,e;let r=e(t,n);b(r.recordsBuffer),b(r.spectralSamplesBuffer);let i={buffers:r,refs:1,table:{...n,records:new Float32Array(n.records),spectralSamples:new Float32Array(n.spectralSamples)}};return v.add(i),i},q=e=>{!e||--e.refs>0||(v.delete(e),C([e.buffers.recordsBuffer,e.buffers.spectralSamplesBuffer]))},J=e=>{let t=g.get(e);t&&(g.delete(e),K(t.background),q(t.optical),C([t.backgroundUniform,...[...t.bindGroups.values()].map(e=>e.motionUniform)]))},se=async(e,r)=>{if(await U,m)throw Error(`worker native material disposed`);let[i,o]=r.map(Math.floor);if(!(Number.isFinite(i)&&Number.isFinite(o)&&i>0&&o>0))throw TypeError(`native material viewport unavailable`);if(!h||h.width!==i||h.height!==o){h&&C([h.color,h.backDepth,h.opaqueDepth]);let e=b(t.createTexture({label:`ulg-worker-native-back-depth`,size:[i,o],format:`depth32float`,usage:I}));h={width:i,height:o,color:b(t.createTexture({label:`ulg-worker-native-scene-copy`,size:[i,o],format:n,usage:F})),backDepth:e,backDepthView:e.createView(),opaqueDepth:b(t.createTexture({label:`ulg-worker-native-opaque-depth`,size:[i,o],format:a,usage:F}))}}let s=e.request.nativeSurfaceMaterial,c=e.nativeSurfaceAppearance||s,l=g.get(e);if(!l){let t=oe(s.opticalTable);try{l={optical:t,background:null,backgroundUrl:null,bindGroups:new Map,backgroundUniform:S(`ulg-worker-native-background-uniform`,`ulg-worker-native-background-uniform`,16,72)},g.set(e,l)}catch(e){throw q(t),e}}let u=c.backgroundImageUrl||null;l.backgroundUrl!==u&&(K(l.background),l.backgroundUrl=u,l.background=ae(u));let d=l.background?.environmentTexture||D;return(l.opticsTargets!==h||l.environmentTexture!==d)&&(l.opticsBindGroup=t.createBindGroup({layout:z,entries:[{binding:0,resource:h.color.createView()},{binding:1,resource:T},{binding:2,resource:d.createView()},{binding:3,resource:E},{binding:4,resource:h.backDepthView},{binding:5,resource:h.opaqueDepth.createView()}]}),l.opticsBindGroupNoOpaqueDepth=t.createBindGroup({layout:z,entries:[{binding:0,resource:h.color.createView()},{binding:1,resource:T},{binding:2,resource:d.createView()},{binding:3,resource:E},{binding:4,resource:h.backDepthView},{binding:5,resource:k.createView()}]}),l.opaqueOpticsBindGroup=t.createBindGroup({layout:z,entries:[{binding:0,resource:D.createView()},{binding:1,resource:T},{binding:2,resource:d.createView()},{binding:3,resource:E},{binding:4,resource:O.createView()},{binding:5,resource:k.createView()}]}),l.opticsTargets=h,l.environmentTexture=d),l.diagnostics=X(e),l},Y=(e,n,r,{inverse:i,refractive:a=!1,backface:o=!1,hasOpaqueDepth:c=!0}={})=>{let l=g.get(n),u=r.translation?.surfaceVertices,d=r.translation?.surfaceDraw?.drawIndirectRowsBuffer;if(m||!l||!u?.compactPositionRowsBuffer||!u?.compactNormalRowsBuffer||!d||!r.uniformBuffer)return!1;let f=te(n,r,i);t.queue.writeBuffer(r.uniformBuffer,0,f);let p=r.translation?.surfaceDraw?.compactTemperatureRowsBuffer||A,h=n.motionField?.buffer||N,_=[u.compactPositionRowsBuffer,r.uniformBuffer,l.optical.buffers.recordsBuffer,l.optical.buffers.spectralSamplesBuffer,u.compactNormalRowsBuffer,p,h],v=l.bindGroups.get(r);return v||(v={motionUniform:S(`ulg-worker-native-surface-motion-uniform`,`ulg-worker-native-surface-motion-uniform`,32,72)},l.bindGroups.set(r,v)),(!v.inputs||_.some((e,t)=>e!==v.inputs[t]))&&(v.bindGroup=s(t,{label:`ulg-worker-native-surface-material-bg`,layout:R,entries:[{binding:0,resource:{buffer:u.compactPositionRowsBuffer}},{binding:1,resource:{buffer:r.uniformBuffer}},{binding:2,resource:{buffer:l.optical.buffers.recordsBuffer}},{binding:3,resource:{buffer:l.optical.buffers.spectralSamplesBuffer}},{binding:4,resource:{buffer:u.compactNormalRowsBuffer}},{binding:5,resource:{buffer:p}},{binding:6,resource:{buffer:h}},{binding:7,resource:{buffer:v.motionUniform}}]}),v.inputs=_),v.temperatureMode=p===A?`uniform-temperature-fallback`:`retained-compact-temperature-rows`,t.queue.writeBuffer(v.motionUniform,0,ne(n,r,f)),e.setPipeline(H[o?`backface`:re(r)===`vapor`?`vapor`:`opaque`]),e.setBindGroup(0,v.bindGroup),e.setBindGroup(1,a?c?l.opticsBindGroup:l.opticsBindGroupNoOpaqueDepth:l.opaqueOpticsBindGroup),e.drawIndirect(d,0),!0},ce=(e,n)=>{let r=g.get(n);if(!r?.background?.texture)return!1;let i=r.background.width/r.background.height,a=h.width/h.height,o=i>a?[a/i,1]:[1,i/a];return t.queue.writeBuffer(r.backgroundUniform,0,new Float32Array([...o,0,0])),e.setPipeline(H.background),r.backgroundBindTexture!==r.background.texture&&(r.backgroundBindGroup=t.createBindGroup({layout:H.background.getBindGroupLayout(0),entries:[{binding:0,resource:r.background.texture.createView()},{binding:1,resource:T},{binding:2,resource:{buffer:r.backgroundUniform}}]}),r.backgroundBindTexture=r.background.texture),e.setBindGroup(0,r.backgroundBindGroup),e.draw(3),!0},X=e=>{let t=g.get(e);return Object.freeze({backgroundStatus:t?.background?.status||`not-requested`,backgroundError:t?.background?.error||null,backgroundImageUrl:t?.backgroundUrl||null,environmentPrefilterStatus:t?.background?.environmentStatus||`not-requested`,environmentPrefilterError:t?.background?.environmentError||null,environmentLightingSource:t?.background?.environmentTexture?`native-ggx-prefilter-256x128-9mips-64samples`:`native-analytic-fallback`,opticalTableCacheEntryCount:v.size,temperatureModes:[...new Set(Array.from(t?.bindGroups?.values()??[]).map(e=>e.temperatureMode).filter(Boolean))]})};return{ready:U,prepare:se,draw:Y,drawBackground:ce,releaseFrame:J,getDiagnostics:X,clearValue:e=>{let t=e?.nativeSurfaceAppearance||e?.request?.nativeSurfaceMaterial||{};if(t.backgroundImageUrl)return{r:0,g:0,b:0,a:1};let n=t.backgroundClearValue;if(n&&[`r`,`g`,`b`].every(e=>Number.isFinite(n[e])&&n[e]>=0&&n[e]<=1)&&n.a===1)return{r:n.r,g:n.g,b:n.b,a:1};let r=String(t.backgroundColor||``).replace(/^#/,``);return/^[0-9a-f]{6}$/i.test(r)?{r:parseInt(r.slice(0,2),16)/255,g:parseInt(r.slice(2,4),16)/255,b:parseInt(r.slice(4,6),16)/255,a:1}:{r:0,g:0,b:0,a:1}},getSurfaceDrawResources(e,t){let n=g.get(e);if(!n)return null;let r=n.bindGroups.get(t);return{opticalRecordsBuffer:n.optical?.buffers?.recordsBuffer??null,motionUniformBuffer:r?.motionUniform??null}},transferFrame(e,t){let n=g.get(e);n&&e!==t&&(J(t),g.delete(e),g.set(t,n))},copySceneColor(e,t){e.copyTextureToTexture({texture:t},{texture:h.color},[h.width,h.height])},copyOpaqueDepth(e,t){return!t||!h?.opaqueDepth?!1:(e.copyTextureToTexture({texture:t},{texture:h.opaqueDepth},[h.width,h.height]),!0)},backDepthView(){return h.backDepthView},dispose(){if(!m){m=!0;for(let e of g.keys())J(e);C([...y])}}}}var H=`peercompute.ulg.sph-nuclear-cherenkov-gpu.v1`,ie=1602176634e-22,U=Object.freeze({COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128}),W=Object.freeze({VERTEX:globalThis.GPUShaderStage?.VERTEX??1,FRAGMENT:globalThis.GPUShaderStage?.FRAGMENT??2,COMPUTE:globalThis.GPUShaderStage?.COMPUTE??4}),G=33,ae=G*16,K=12,oe=16*K*4,q=384,J=v,se=y,Y=4,ce=`
${g(J)}
${x(J)}
${_()}

struct NuclearTickParams {
  particle_count: u32,
  source_count: u32,
  apply_thermal_heat: u32,
  exact_energy_enabled: u32,
  rigid_body_count: u32,
  n_650: f32,
  n_550: f32,
  n_450: f32,
};

struct SourceSpec {
  meta0: vec4<f32>, // [domain_id, delta_u_j_per_kg, fallback_radius_m, beta]
  meta1: vec4<f32>, // [attenuation_range_m, radiance_scale, active_flag, rigid_body_index_or_neg1]
  meta2: vec4<f32>, // [nonlocal_dose_prefactor_jm2_per_kg, nonlocal_energy_j, 0, 0]
};

@group(0) @binding(0) var<uniform> params: NuclearTickParams;
@group(0) @binding(1) var<storage, read> source_specs: array<SourceSpec>;
@group(0) @binding(2) var<storage, read_write> state_rows: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> identity_rows: array<u32>;
@group(0) @binding(4) var<storage, read_write> centroid_accum: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> cherenkov_sources: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> exact_energy_rows: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read> rigid_frames: array<vec4<f32>>;

var<workgroup> wg_src_idx: array<u32, 64>;
var<workgroup> wg_mom_mass: array<vec4<f32>, 64>;

fn snc_finite_f32(v: f32) -> bool {
  return (v == v) && (abs(v) <= 3.4028234e38);
}

fn snc_finite_vec3(v: vec3<f32>) -> bool {
  return snc_finite_f32(v.x) && snc_finite_f32(v.y) && snc_finite_f32(v.z);
}

fn snc_atomic_add_f32(slot: u32, overflow_slot: u32, delta: f32) {
  if (!snc_finite_f32(delta)) {
    atomicOr(&centroid_accum[overflow_slot], 1u);
    return;
  }
  if (delta == 0.0) { return; }
  var old_bits = atomicLoad(&centroid_accum[slot]);
  loop {
    let old_val = bitcast<f32>(old_bits);
    let next_val = old_val + delta;
    if (!snc_finite_f32(next_val)) {
      atomicOr(&centroid_accum[overflow_slot], 1u);
      break;
    }
    let next_bits = bitcast<u32>(next_val);
    let res = atomicCompareExchangeWeak(&centroid_accum[slot], old_bits, next_bits);
    if (res.exchanged) { break; }
    old_bits = res.old_value;
  }
}

@compute @workgroup_size(16)
fn snc_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  if (s >= 16u) { return; }
  let base = s * 6u;
  atomicStore(&centroid_accum[base + 0u], 0u);
  atomicStore(&centroid_accum[base + 1u], 0u);
  atomicStore(&centroid_accum[base + 2u], 0u);
  atomicStore(&centroid_accum[base + 3u], 0u);
  atomicStore(&centroid_accum[base + 4u], 0u);
  atomicStore(&centroid_accum[base + 5u], 0u);
  if (s == 0u) {
    cherenkov_sources[0u] = vec4<f32>(f32(params.source_count), params.n_650, params.n_550, params.n_450);
  }
}

fn snc_energy_load(word: u32) -> ExactMass {
  var value: ExactMass;
  for (var w = 0u; w < EM_WORDS; w = w + 1u) {
    value.words[w] = atomicLoad(&exact_energy_rows[word + w]);
  }
  return value;
}

fn snc_energy_store(word: u32, value: ExactMass) {
  for (var w = 0u; w < EM_WORDS; w = w + 1u) {
    atomicStore(&exact_energy_rows[word + w], value.words[w]);
  }
}

@compute @workgroup_size(64)
fn snc_deposit_and_reduce(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid_v: vec3<u32>
) {
  let idx = gid.x;
  let lid = lid_v.x;
  let scount = min(params.source_count, 16u);

  var my_src = 0xffffffffu;
  var my_mom_mass = vec4<f32>(0.0);

  if (
    idx < params.particle_count
    && idx < arrayLength(&identity_rows)
    && (idx * 2u + 1u) < arrayLength(&state_rows)
  ) {
    let pos_mass = state_rows[idx * 2u];
    let m = pos_mass.w;
    let domain_id = identity_rows[idx];
    if (domain_id != 0u && snc_finite_f32(m) && m > 0.0) {
      for (var s = 0u; s < scount; s = s + 1u) {
        let spec = source_specs[s];
        let domain_f = spec.meta0.x;
        if (!snc_finite_f32(domain_f) || domain_f < 0.5 || domain_f > 4294967040.0) { continue; }
        let src_domain = u32(round(domain_f));
        if (domain_id != src_domain) { continue; }

        // 1. Deposit exact nuclear decay specific internal energy directly into GPU particle state
        let delta_u = spec.meta0.y;
        if ((params.apply_thermal_heat & 1u) != 0u && snc_finite_f32(delta_u) && delta_u > 0.0) {
          var vel_u = state_rows[idx * 2u + 1u];
          if (params.exact_energy_enabled != 0u) {
            // Keep exact 2^-149 energy ledger (both U and S source limbs) bit-invariant:
            // reconcile any prior unbooked mechanics/phase heat packet first, then add exact_du
            // to both U and S. Fail closed (never mutate state_rows out of sync) on any ledger error.
            let required_words = 2u * params.particle_count * EM_WORDS;
            let ctrl_word = required_words;
            let has_ledger_capacity = arrayLength(&exact_energy_rows) >= (required_words + ${Y}u);
            let du_extensive = m * delta_u;
            if (has_ledger_capacity && snc_finite_f32(du_extensive) && snc_finite_f32(vel_u.w)) {
              let u_word = idx * EM_WORDS;
              let s_word = params.particle_count * EM_WORDS + u_word;
              let ledger_u = snc_energy_load(u_word);
              let ledger_s = snc_energy_load(s_word);
              let heat = mechanics_heat_packet(ledger_u, m, vel_u.w);
              let exact_du = el_from_f32_bits(bitcast<u32>(du_extensive));
              let with_heat_u = el_add(ledger_u, heat.value);
              let with_heat_s = el_add(ledger_s, heat.value);
              let sum_u = el_add(with_heat_u.value, exact_du.value);
              let sum_s = el_add(with_heat_s.value, exact_du.value);
              let proj = el_project_f32_bits(sum_u.value);
              let projected_u = bitcast<f32>(proj.bits) / m;
              let err = heat.error | exact_du.error | with_heat_u.error | with_heat_s.error | sum_u.error | sum_s.error | proj.error;
              if (err == 0u && snc_finite_f32(projected_u)) {
                if (heat.recorded != 0u) {
                  atomicOr(&exact_energy_rows[ctrl_word + 1u], 2u);
                }
                snc_energy_store(u_word, sum_u.value);
                snc_energy_store(s_word, sum_s.value);
                vel_u.w = projected_u;
                state_rows[idx * 2u + 1u] = vel_u;
              } else {
                atomicOr(&exact_energy_rows[ctrl_word], ${b.ARITHMETIC}u);
              }
            } else if (ctrl_word < arrayLength(&exact_energy_rows)) {
              atomicOr(&exact_energy_rows[ctrl_word], ${b.ARITHMETIC}u);
            }
          } else {
            let next_u = vel_u.w + delta_u;
            if (snc_finite_f32(next_u)) {
              vel_u.w = next_u;
              state_rows[idx * 2u + 1u] = vel_u;
            }
          }
        }

        // 2. Stage finite mass-weighted 3D position for workgroup SRAM reduction
        if (snc_finite_vec3(pos_mass.xyz)) {
          let mom = pos_mass.xyz * m;
          if (snc_finite_vec3(mom)) {
            my_src = s;
            my_mom_mass = vec4<f32>(mom, m);
          } else {
            atomicOr(&centroid_accum[s * 6u + 4u], 1u);
          }
        }
        break;
      }
    }
  }

  wg_src_idx[lid] = my_src;
  wg_mom_mass[lid] = my_mom_mass;
  workgroupBarrier();

  // Reduce per-source sums inside workgroup SRAM (1 thread per active source -> <= 1 atomic CAS per workgroup).
  // Any non-finite overflow sets centroid_accum[base + 4u] so snc_finalize fails closed (never publishes biased COM).
  if (lid < scount) {
    var sum_mom = vec3<f32>(0.0);
    var sum_m = 0.0;
    var sum_cnt = 0u;
    for (var k = 0u; k < 64u; k = k + 1u) {
      if (wg_src_idx[k] == lid) {
        let v = wg_mom_mass[k];
        sum_mom = sum_mom + v.xyz;
        sum_m = sum_m + v.w;
        sum_cnt = sum_cnt + 1u;
      }
    }
    if (sum_cnt > 0u) {
      let base = lid * 6u;
      let overflow_slot = base + 4u;
      if (snc_finite_f32(sum_m) && sum_m > 0.0 && snc_finite_vec3(sum_mom)) {
        snc_atomic_add_f32(base + 0u, overflow_slot, sum_m);
        snc_atomic_add_f32(base + 1u, overflow_slot, sum_mom.x);
        snc_atomic_add_f32(base + 2u, overflow_slot, sum_mom.y);
        snc_atomic_add_f32(base + 3u, overflow_slot, sum_mom.z);
        atomicAdd(&centroid_accum[base + 5u], sum_cnt);
      } else {
        atomicOr(&centroid_accum[overflow_slot], 1u);
      }
    }
  }
}

@compute @workgroup_size(16)
fn snc_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {
  let s = gid.x;
  let scount = min(params.source_count, 16u);
  if (s >= 16u) { return; }
  let out_pos_idx = 1u + s * 2u;
  let out_phys_idx = 2u + s * 2u;
  if (s >= scount) {
    cherenkov_sources[out_pos_idx] = vec4<f32>(0.0);
    cherenkov_sources[out_phys_idx] = vec4<f32>(0.0);
    return;
  }
  let spec = source_specs[s];
  let base = s * 6u;
  var accum_overflow = atomicLoad(&centroid_accum[base + 4u]) != 0u;
  var total_m = bitcast<f32>(atomicLoad(&centroid_accum[base + 0u]));
  var total_mom = vec3<f32>(
    bitcast<f32>(atomicLoad(&centroid_accum[base + 1u])),
    bitcast<f32>(atomicLoad(&centroid_accum[base + 2u])),
    bitcast<f32>(atomicLoad(&centroid_accum[base + 3u]))
  );
  let p_cnt = atomicLoad(&centroid_accum[base + 5u]);
  if (accum_overflow || !(snc_finite_f32(total_m) && total_m > 0.0 && snc_finite_vec3(total_mom) && p_cnt > 0u)) {
    total_m = 0.0;
    total_mom = vec3<f32>(0.0);
  }

  // Combine with live GPU A5 rigid-body center-of-mass when this radioactive source
  // is carried by ULG's coherent rigid-solid lane (zero CPU readback!).
  let rigid_idx_f = spec.meta1.w;
  if (
    !accum_overflow
    && snc_finite_f32(rigid_idx_f)
    && rigid_idx_f >= 0.0
    && params.rigid_body_count > 0u
    && rigid_idx_f < f32(params.rigid_body_count)
  ) {
    let ridx = u32(round(rigid_idx_f));
    if (ridx < params.rigid_body_count && (ridx * 8u) < arrayLength(&rigid_frames)) {
      let frame0 = rigid_frames[ridx * 8u];
      if (snc_finite_f32(frame0.w) && frame0.w > 0.0 && snc_finite_vec3(frame0.xyz)) {
        let next_m = total_m + frame0.w;
        let next_mom = total_mom + frame0.xyz * frame0.w;
        if (snc_finite_f32(next_m) && snc_finite_vec3(next_mom)) {
          total_m = next_m;
          total_mom = next_mom;
        } else {
          accum_overflow = true;
        }
      }
    }
  }

  let cpos = select(vec3<f32>(0.0), total_mom / total_m, !accum_overflow && snc_finite_f32(total_m) && total_m > 0.0);
  if (!accum_overflow && snc_finite_f32(total_m) && total_m > 0.0 && snc_finite_vec3(cpos)) {
    cherenkov_sources[out_pos_idx] = vec4<f32>(cpos, max(0.02, spec.meta0.z));
    cherenkov_sources[out_phys_idx] = vec4<f32>(
      spec.meta0.w, // beta
      max(0.02, spec.meta1.x), // attenuation_range_m
      max(0.0, spec.meta1.y), // radiance_scale
      spec.meta1.z // active_flag
    );
  } else {
    // Fail closed cleanly if no valid finite live source mass exists
    let prev_pos = cherenkov_sources[out_pos_idx];
    let safe_prev = select(vec3<f32>(0.0), prev_pos.xyz, snc_finite_vec3(prev_pos.xyz));
    cherenkov_sources[out_pos_idx] = vec4<f32>(safe_prev, max(0.02, spec.meta0.z));
    cherenkov_sources[out_phys_idx] = vec4<f32>(
      spec.meta0.w,
      max(0.02, spec.meta1.x),
      max(0.0, spec.meta1.y),
      0.0
    );
  }
}

@compute @workgroup_size(64)
fn snc_deposit_radial_gamma(@builtin(global_invocation_id) gid: vec3<u32>) {
  if ((params.apply_thermal_heat & 2u) == 0u) { return; }
  let idx = gid.x;
  if (
    idx >= params.particle_count
    || idx >= arrayLength(&identity_rows)
    || (idx * 2u + 1u) >= arrayLength(&state_rows)
  ) {
    return;
  }
  let pos_mass = state_rows[idx * 2u];
  let m = pos_mass.w;
  if (!snc_finite_f32(m) || !(m > 0.0) || !snc_finite_vec3(pos_mass.xyz)) { return; }
  let domain_id = identity_rows[idx];
  let scount = min(params.source_count, 16u);
  var total_du = 0.0;
  for (var s = 0u; s < scount; s = s + 1u) {
    let spec = source_specs[s];
    let prefactor = spec.meta2.x;
    let e_nonlocal = spec.meta2.y;
    if (!snc_finite_f32(prefactor) || !(prefactor > 0.0) || !(e_nonlocal > 0.0)) { continue; }
    let domain_f = spec.meta0.x;
    if (snc_finite_f32(domain_f) && domain_f >= 0.5 && domain_f <= 4294967040.0) {
      if (domain_id == u32(round(domain_f))) { continue; }
    }
    let src_pos_r = cherenkov_sources[1u + s * 2u];
    let src_phys = cherenkov_sources[2u + s * 2u];
    let r0 = max(0.02, src_pos_r.w);
    let atten = max(0.02, src_phys.y);
    let dist = length(pos_mass.xyz - src_pos_r.xyz);
    if (!snc_finite_f32(dist) || dist > r0 + 5.0 * atten) { continue; }
    let r_eff = max(dist, r0);
    let dose_u = (prefactor / (r_eff * r_eff)) * exp(-max(0.0, dist - r0) / atten);
    let capped_u = min(dose_u, e_nonlocal / max(m, 1.0e-6));
    if (snc_finite_f32(capped_u) && capped_u > 0.0) {
      total_du = total_du + capped_u;
    }
  }
  if (!(total_du > 0.0)) { return; }
  var vel_u = state_rows[idx * 2u + 1u];
  if (params.exact_energy_enabled != 0u) {
    let required_words = 2u * params.particle_count * EM_WORDS;
    let ctrl_word = required_words;
    let has_ledger_capacity = arrayLength(&exact_energy_rows) >= (required_words + ${Y}u);
    let du_extensive = m * total_du;
    if (has_ledger_capacity && snc_finite_f32(du_extensive) && snc_finite_f32(vel_u.w)) {
      let u_word = idx * EM_WORDS;
      let s_word = params.particle_count * EM_WORDS + u_word;
      let ledger_u = snc_energy_load(u_word);
      let ledger_s = snc_energy_load(s_word);
      let heat = mechanics_heat_packet(ledger_u, m, vel_u.w);
      let exact_du = el_from_f32_bits(bitcast<u32>(du_extensive));
      let with_heat_u = el_add(ledger_u, heat.value);
      let with_heat_s = el_add(ledger_s, heat.value);
      let sum_u = el_add(with_heat_u.value, exact_du.value);
      let sum_s = el_add(with_heat_s.value, exact_du.value);
      let proj = el_project_f32_bits(sum_u.value);
      let projected_u = bitcast<f32>(proj.bits) / m;
      let err = heat.error | exact_du.error | with_heat_u.error | with_heat_s.error | sum_u.error | sum_s.error | proj.error;
      if (err == 0u && snc_finite_f32(projected_u)) {
        if (heat.recorded != 0u) {
          atomicOr(&exact_energy_rows[ctrl_word + 1u], 2u);
        }
        snc_energy_store(u_word, sum_u.value);
        snc_energy_store(s_word, sum_s.value);
        vel_u.w = projected_u;
        state_rows[idx * 2u + 1u] = vel_u;
      } else {
        atomicOr(&exact_energy_rows[ctrl_word], ${b.ARITHMETIC}u);
      }
    }
  } else {
    let next_u = vel_u.w + total_du;
    if (snc_finite_f32(next_u)) {
      vel_u.w = next_u;
      state_rows[idx * 2u + 1u] = vel_u;
    }
  }
}
`,X=64,le=`
struct RigidNuclearParams {
  counts: vec4<u32>,  // [member_count, source_count, 0, 0]
  solid: vec4<f32>,   // [refT, refU, cv, energyMax]
  liquid: vec4<f32>,  // [refT, refU, cv, energyMin]
  melt: vec4<f32>,    // [meltT, 0, 0, 0]
};

struct SourceSpec {
  meta0: vec4<f32>, // [domain_id, delta_u_j_per_kg, fallback_radius_m, beta]
  meta1: vec4<f32>, // [attenuation_range_m, radiance_scale, active_flag, rigid_body_index_or_neg1]
  meta2: vec4<f32>, // [nonlocal_dose_prefactor_jm2_per_kg, nonlocal_energy_j, 0, 0]
};

@group(0) @binding(0) var<uniform> rparams: RigidNuclearParams;
@group(0) @binding(1) var<storage, read> source_specs: array<SourceSpec>;
@group(0) @binding(2) var<storage, read> rigid_members: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> member_thermo: array<vec4<f32>>;

fn rigid_caloric(u: f32) -> vec2<f32> {
  if (u <= rparams.solid.w) {
    return vec2<f32>(rparams.solid.x + (u - rparams.solid.y) / max(1.0, rparams.solid.z), 0.0);
  }
  if (u < rparams.liquid.w) {
    let denom = max(1.0, rparams.liquid.w - rparams.solid.w);
    return vec2<f32>(rparams.melt.x, clamp((u - rparams.solid.w) / denom, 0.0, 1.0));
  }
  return vec2<f32>(rparams.liquid.x + (u - rparams.liquid.y) / max(1.0, rparams.liquid.z), 1.0);
}

@compute @workgroup_size(64)
fn snc_deposit_rigid_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= rparams.counts.x || i >= arrayLength(&member_thermo) || (i * 2u + 1u) >= arrayLength(&rigid_members)) {
    return;
  }
  let state = member_thermo[i];
  if (state.w == 0.0) { return; }
  let body_idx = bitcast<u32>(rigid_members[i * 2u + 1u].x);
  let scount = min(rparams.counts.y, 16u);
  var delta_u = 0.0;
  for (var s = 0u; s < scount; s = s + 1u) {
    let spec = source_specs[s];
    let ridx_f = spec.meta1.w;
    if (ridx_f >= 0.0 && u32(round(ridx_f)) == body_idx && spec.meta0.y > 0.0) {
      delta_u = delta_u + spec.meta0.y;
    }
  }
  if (!(delta_u > 0.0)) { return; }
  let u_next = state.x + delta_u;
  if (u_next == u_next && abs(u_next) <= 3.4028234e38) {
    let cal = rigid_caloric(u_next);
    member_thermo[i] = vec4<f32>(u_next, cal.x, cal.y, state.w);
  }
}
`,ue=`
struct WorkerSurfaceMotionUniform {
  grid: vec4<u32>,
  motion: vec4<f32>,
};

struct CameraUniform {
  view_projection: mat4x4<f32>,
  vertex_count: u32,
  source_stride_floats: u32,
  surface_index: u32,
  triangle_count: u32,
  material_id: f32,
  phase_id: f32,
  optical_state_id: f32,
  density: f32,
  isolation: f32,
  source_voxel_base: f32,
  transparency_class_id: f32,
  depth_write_flag: f32,
  render_order: f32,
  fallback_normal_x: f32,
  fallback_normal_y: f32,
  fallback_normal_z: f32,
  position_scale_m: f32,
  position_origin_x_m: f32,
  position_origin_y_m: f32,
  position_origin_z_m: f32,
  position_grid_bias: f32,
  position_transform_enabled: f32,
  ambient_light_suppression: f32,
  direct_light_suppression: f32,
  position_clamp_min_x_m: f32,
  position_clamp_min_y_m: f32,
  position_clamp_min_z_m: f32,
  position_clamp_max_x_m: f32,
  position_clamp_max_y_m: f32,
  position_clamp_max_z_m: f32,
  position_clamp_enabled: f32,
  environment_light_suppression: f32,
  bounds_center_x_m: f32,
  bounds_center_y_m: f32,
  bounds_center_z_m: f32,
  bounds_radius_m: f32,
  field_dim_x: u32,
  field_dim_y: u32,
  field_dim_z: u32,
  field_stride_x: u32,
  field_stride_y: u32,
  field_stride_z: u32,
  field_offset: u32,
  field_gradient_enabled: f32,
  camera_position_x_m: f32,
  camera_position_y_m: f32,
  camera_position_z_m: f32,
  emissive_temperature_k: f32,
  inverse_view_projection: mat4x4<f32>,
};

@group(0) @binding(0) var<storage, read> compact_position_rows: array<f32>;
@group(0) @binding(1) var<uniform> camera_data: CameraUniform;
@group(0) @binding(2) var<storage, read> optical_records: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> compact_packed_normals: array<u32>;
@group(0) @binding(4) var<storage, read> isosurface_motion_rows: array<vec4<f32>>;
@group(0) @binding(5) var<uniform> surface_motion: WorkerSurfaceMotionUniform;

@group(1) @binding(0) var refractive_back_depth: texture_depth_2d;
@group(1) @binding(1) var<storage, read> cherenkov_sources: array<vec4<f32>>;

${C}
${S}

struct VertexOut {
  @builtin(position) position: vec4<f32>,
  @location(0) normal: vec3<f32>,
  @location(1) world_position: vec3<f32>,
  @location(2) @interpolate(flat) material_id: f32,
  @location(3) @interpolate(flat) phase_id: f32,
  @location(4) @interpolate(flat) optical_state_id: f32,
};

fn compact_position(vertex_index: u32) -> vec3<f32> {
  let offset = vertex_index * camera_data.source_stride_floats;
  return vec3<f32>(
    compact_position_rows[offset + 0u],
    compact_position_rows[offset + 1u],
    compact_position_rows[offset + 2u]
  );
}

fn compact_world_position(vertex_index: u32) -> vec3<f32> {
  var p = compact_position(vertex_index);
  if (camera_data.position_transform_enabled > 0.5) {
    p = vec3<f32>(
      camera_data.position_origin_x_m,
      camera_data.position_origin_y_m,
      camera_data.position_origin_z_m
    ) + (p + vec3<f32>(camera_data.position_grid_bias)) * camera_data.position_scale_m;
  }
  if (camera_data.position_clamp_enabled > 0.5) {
    p = clamp(
      p,
      vec3<f32>(
        camera_data.position_clamp_min_x_m,
        camera_data.position_clamp_min_y_m,
        camera_data.position_clamp_min_z_m
      ),
      vec3<f32>(
        camera_data.position_clamp_max_x_m,
        camera_data.position_clamp_max_y_m,
        camera_data.position_clamp_max_z_m
      )
    );
  }
  return p;
}

fn compact_normal(vertex_index: u32) -> vec3<f32> {
  let triangle_base = vertex_index - (vertex_index % 3u);
  let p0 = compact_world_position(triangle_base + 0u);
  let p1 = compact_world_position(triangle_base + 1u);
  let p2 = compact_world_position(triangle_base + 2u);
  let n = cross(p1 - p0, p2 - p0);
  if (length(n) <= 1.0e-12) {
    return normalize(vec3<f32>(0.0, 1.0, 0.0));
  }
  return normalize(n);
}

fn octahedral_sign_not_zero(v: vec2<f32>) -> vec2<f32> {
  return select(vec2<f32>(-1.0), vec2<f32>(1.0), v >= vec2<f32>(0.0));
}

fn compact_packed_normal(vertex_index: u32) -> vec3<f32> {
  if (vertex_index >= arrayLength(&compact_packed_normals)) {
    return vec3<f32>(0.0);
  }
  let packed = compact_packed_normals[vertex_index];
  if (packed == 0x80008000u) {
    return vec3<f32>(0.0);
  }
  let oct = unpack2x16snorm(packed);
  var normal = vec3<f32>(oct, 1.0 - abs(oct.x) - abs(oct.y));
  if (normal.z < 0.0) {
    normal = vec3<f32>(
      (vec2<f32>(1.0) - abs(normal.yx)) * octahedral_sign_not_zero(normal.xy),
      normal.z
    );
  }
  let l2 = dot(normal, normal);
  if (l2 <= 1.0e-12) { return vec3<f32>(0.0); }
  return normal / sqrt(l2);
}

@vertex
fn vs_main(@builtin(vertex_index) vertex_index: u32) -> VertexOut {
  var normal = compact_normal(vertex_index);
  let smooth_normal = compact_packed_normal(vertex_index);
  if (dot(smooth_normal, smooth_normal) > 0.25) {
    normal = smooth_normal;
  }
  let motion = sample_isosurface_motion(
    compact_position(vertex_index) + vec3<f32>(camera_data.position_grid_bias),
    camera_data.position_scale_m, normal, surface_motion.motion.x, surface_motion.motion.y,
    surface_motion.grid.x, surface_motion.grid.y, surface_motion.grid.z
  );
  let position_m = compact_world_position(vertex_index) + motion.displacement;
  var out: VertexOut;
  var clip = camera_data.view_projection * vec4<f32>(position_m, 1.0);
  clip.z = clip.z * 0.5 + clip.w * 0.5;
  if (clip.w <= 0.0) {
    clip = vec4<f32>(2.0, 2.0, 1.0, 1.0);
  }
  out.position = clip;
  out.world_position = position_m;
  out.normal = motion.normal;
  out.material_id = camera_data.material_id;
  out.phase_id = camera_data.phase_id;
  out.optical_state_id = camera_data.optical_state_id;
  return out;
}

fn cvol_finite_f32(v: f32) -> bool {
  return (v == v) && (abs(v) <= 3.4028234e38);
}

fn cvol_finite_vec3(v: vec3<f32>) -> bool {
  return cvol_finite_f32(v.x) && cvol_finite_f32(v.y) && cvol_finite_f32(v.z);
}

fn id_equal(a: f32, b: f32) -> bool {
  return cvol_finite_f32(a) && cvol_finite_f32(b) && abs(round(a) - round(b)) < 0.5;
}

struct DielectricOptical {
  ior: f32,
  transmission: f32,
  metalness: f32,
  attenuation_linear: vec3<f32>,
  attenuation_distance_m: f32,
  valid: f32,
};

fn lookup_dielectric_optical(material_id: f32, phase_id: f32, optical_state_id: f32) -> DielectricOptical {
  let count = arrayLength(&optical_records) / 6u;
  for (var i = 0u; i < count; i = i + 1u) {
    let row0 = optical_records[i * 6u + 0u];
    let row5 = optical_records[i * 6u + 5u];
    if (id_equal(row0.x, material_id) && id_equal(row0.y, phase_id) && id_equal(row5.w, optical_state_id)) {
      let row1 = optical_records[i * 6u + 1u];
      let row2 = optical_records[i * 6u + 2u];
      let row3 = optical_records[i * 6u + 3u];
      let fields_finite = cvol_finite_f32(row1.w)
        && cvol_finite_f32(row2.y)
        && cvol_finite_f32(row2.w)
        && cvol_finite_vec3(row3.xyz)
        && cvol_finite_f32(row3.w)
        && cvol_finite_f32(row5.y)
        && cvol_finite_f32(row5.z);
      let blocked = !fields_finite || row5.y > 0.5 || abs(row5.z - 255.0) < 0.5;
      if (blocked) {
        return DielectricOptical(1.0, 0.0, 1.0, vec3<f32>(1.0), 1.0, 0.0);
      }
      return DielectricOptical(
        max(row2.w, 1.0),
        clamp(row2.y, 0.0, 1.0),
        clamp(row1.w, 0.0, 1.0),
        clamp(row3.xyz, vec3<f32>(1.0e-5), vec3<f32>(1.0)),
        max(row3.w, 1.0e-5),
        1.0
      );
    }
  }
  return DielectricOptical(1.0, 0.0, 1.0, vec3<f32>(1.0), 1.0, 0.0);
}

fn wyman_gauss(x: f32, mu: f32, s1: f32, s2: f32) -> f32 {
  let inv = select(1.0 / s2, 1.0 / s1, x < mu);
  let t = (x - mu) * inv;
  return exp(-0.5 * t * t);
}

// First-principles spectral Frank-Tamm radiant energy d^2E / (dx dlambda) ~ lambda^-3 * sin^2(theta_c)
// multiplied by in-medium Rayleigh volumetric scattering (sigma_R ~ lambda^-4 -> net lambda^-7) into
// the observer's line of sight, with live Cauchy chromatic dispersion n(lambda) gated strictly on
// same-medium match (abs(n_rgb.y - ior) < 0.05), and van Norren & Vos ocular/camera UV-cut +
// macular absorption below ~445 nm, integrated against Wyman 2013 CIE 1931 -> vec4(linear_rgb, mean_sin2).
// Beer-Lambert dielectric attenuation is applied strictly ONCE along the true physical ray chord.
fn frank_tamm_spectrum_rgb_sin2(
  beta: f32,
  ior: f32,
  n_rgb: vec3<f32>
) -> vec4<f32> {
  if (!(cvol_finite_f32(beta) && beta > 0.0 && beta <= 1.0 && cvol_finite_f32(ior) && ior > 1.000001 && ior < 100.0)) {
    return vec4<f32>(0.0);
  }
  // Apply scene-wide Cauchy dispersion ONLY when its 550 nm anchor matches THIS dielectric surface's IOR
  let has_disp = cvol_finite_vec3(n_rgb)
    && n_rgb.x > 1.0001 && n_rgb.y > 1.0001 && n_rgb.z > 1.0001
    && abs(n_rgb.y - ior) < 0.05;
  let inv_l2_450 = 1.0 / (450.0 * 450.0);
  let inv_l2_550 = 1.0 / (550.0 * 550.0);
  let inv_l2_650 = 1.0 / (650.0 * 650.0);
  let cauchy_b = select(0.0, clamp((n_rgb.z - n_rgb.x) / (inv_l2_450 - inv_l2_650), -2.5e4, 2.5e4), has_disp);
  let n_380 = max(1.0, ior + cauchy_b * (1.0 / (380.0 * 380.0) - inv_l2_550));
  let n_780 = max(1.0, ior + cauchy_b * (1.0 / (780.0 * 780.0) - inv_l2_550));
  let n_max = max(ior, max(n_380, n_780));
  if (!(1.0 - 1.0 / max(1.0e-6, beta * beta * n_max * n_max) > 0.0)) {
    return vec4<f32>(0.0);
  }
  var cx = 0.0;
  var cy = 0.0;
  var cz = 0.0;
  var norm = 0.0;
  var sin2_weighted = 0.0;
  var weight_sum = 0.0;
  // 10 nm CIE 1931 spectral quadrature of volumetric Frank-Tamm emission scattered in the dielectric
  for (var k = 0u; k < 41u; k = k + 1u) {
    let nm = 380.0 + f32(k) * 10.0;
    let n_nm = max(1.0, ior + cauchy_b * (1.0 / (nm * nm) - inv_l2_550));
    let sin2_nm = max(0.0, 1.0 - 1.0 / max(1.0e-6, beta * beta * n_nm * n_nm));
    let lens_t = 1.0 / (1.0 + exp(-(nm - 445.0) * 0.125));
    let rel_inv = 450.0 / nm;
    let rel_inv2 = rel_inv * rel_inv;
    let rel_inv4 = rel_inv2 * rel_inv2;
    let base_w = (rel_inv4 * rel_inv2 * rel_inv) * lens_t;
    weight_sum += base_w;
    if (sin2_nm <= 0.0) { continue; }
    let spec = base_w * sin2_nm;
    sin2_weighted += spec;
    let wx = 1.056 * wyman_gauss(nm, 599.8, 37.9, 31.0)
      + 0.362 * wyman_gauss(nm, 442.0, 16.0, 26.7)
      - 0.065 * wyman_gauss(nm, 501.1, 20.4, 26.2);
    let wy = 0.821 * wyman_gauss(nm, 568.8, 46.9, 40.5)
      + 0.286 * wyman_gauss(nm, 530.9, 16.3, 31.1);
    let wz = 1.217 * wyman_gauss(nm, 437.0, 11.8, 36.0)
      + 0.681 * wyman_gauss(nm, 459.0, 26.0, 13.8);
    cx += spec * wx;
    cy += spec * wy;
    cz += spec * wz;
    norm += wy;
  }
  if (!(norm > 0.0 && sin2_weighted > 0.0 && weight_sum > 0.0)) { return vec4<f32>(0.0); }
  cx /= norm; cy /= norm; cz /= norm;
  // Exact XYZ -> linear sRGB matrix (IEC 61966-2-1), preserving true Frank-Tamm chromaticity
  let lin = vec3<f32>(
    max(0.0, 3.2406 * cx - 1.5372 * cy - 0.4986 * cz),
    max(0.0, -0.9689 * cx + 1.8758 * cy + 0.0415 * cz),
    max(0.0, 0.0557 * cx - 0.2040 * cy + 1.0570 * cz)
  );
  let max_c = max(max(lin.r, lin.g), max(lin.b, 1.0e-5));
  let mean_sin2 = sin2_weighted / weight_sum;
  return vec4<f32>(lin / max_c, mean_sin2);
}

@fragment
fn fs_main(in: VertexOut) -> @location(0) vec4<f32> {
  let source_buf_len = arrayLength(&cherenkov_sources);
  if (source_buf_len < 3u) {
    discard;
  }
  let raw_sc = cherenkov_sources[0u].x;
  if (!cvol_finite_f32(raw_sc)) {
    discard;
  }
  let max_buf_sources = (source_buf_len - 1u) / 2u;
  let max_sources_u = min(16u, max_buf_sources);
  let source_count = u32(clamp(round(raw_sc), 0.0, f32(max_sources_u)));
  if (source_count == 0u) {
    discard;
  }
  let opt = lookup_dielectric_optical(in.material_id, in.phase_id, in.optical_state_id);
  // Strictly fail closed (negated-positive predicates reject NaN/Inf!) for opaque conductors,
  // vacuum, or non-transmissive media!
  if (
    !(opt.valid > 0.5)
    || !(opt.metalness < 0.1)
    || !(opt.transmission > 0.01)
    || !(opt.ior > 1.000001 && opt.ior < 100.0)
  ) {
    discard;
  }

  let dimensions = textureDimensions(refractive_back_depth);
  let surface_pixel = refraction_surface_pixel(in.position.xy, dimensions);
  if (!(surface_pixel.valid > 0.5)) {
    discard;
  }
  let back_depth = textureLoad(refractive_back_depth, surface_pixel.pixel, 0);
  if (!(back_depth >= 0.0 && back_depth < 0.999999 && back_depth > in.position.z + 1.0e-5)) {
    discard;
  }
  let back_point = refraction_unproject_uv_depth(
    surface_pixel.uv,
    back_depth,
    camera_data.inverse_view_projection
  );
  if (!(back_point.valid > 0.5) || !cvol_finite_vec3(back_point.world_position)) {
    discard;
  }
  let entry_world = in.world_position;
  let cam_pos = vec3<f32>(
    camera_data.camera_position_x_m,
    camera_data.camera_position_y_m,
    camera_data.camera_position_z_m
  );
  if (!cvol_finite_vec3(entry_world) || !cvol_finite_vec3(cam_pos) || !cvol_finite_vec3(in.normal)) {
    discard;
  }
  let view_vec = cam_pos - entry_world;
  let view_len = length(view_vec);
  let norm_len = length(in.normal);
  if (!(view_len > 1.0e-6) || !(norm_len > 1.0e-6)) {
    discard;
  }
  let view_dir = view_vec / view_len;
  let normal = in.normal / norm_len;
  let max_chord = max(0.01, select(2.0 * camera_data.bounds_radius_m, 2.5, !(camera_data.bounds_radius_m > 1.0e-5)));
  let rear_valid = refraction_rear_surface_admitted(
    in.position.z,
    back_depth,
    entry_world,
    back_point.world_position,
    normal,
    view_dir,
    max_chord
  );
  if (!(rear_valid > 0.5)) {
    discard;
  }
  let refracted_dir = refract(-view_dir, normal, 1.0 / opt.ior);
  let snell_path = refracted_path_to_back_plane(
    entry_world,
    back_point.world_position,
    rear_valid,
    refracted_dir,
    camera_data.view_projection,
    max_chord
  );
  var exit_world = back_point.world_position;
  var raw_chord = length(exit_world - entry_world);
  if (snell_path.valid > 0.5 && snell_path.path_m > 1.0e-4 && cvol_finite_vec3(snell_path.exit_world)) {
    exit_world = snell_path.exit_world;
    raw_chord = snell_path.path_m;
  }
  if (!(raw_chord > 1.0e-4 && cvol_finite_f32(raw_chord))) {
    discard;
  }
  let path_m = min(raw_chord, max_chord);
  let ray_dir = (exit_world - entry_world) / raw_chord;
  let clamped_exit = entry_world + ray_dir * path_m;
  let ndotv = clamp(dot(normal, view_dir), 0.0, 1.0);
  let f0_r = (opt.ior - 1.0) / (opt.ior + 1.0);
  let f0 = f0_r * f0_r;
  let fresnel = clamp(f0 + (1.0 - f0) * pow(max(0.0, 1.0 - ndotv), 5.0), 0.0, 1.0);

  let sigma_abs = -log(opt.attenuation_linear) / opt.attenuation_distance_m;
  var volume_radiance = vec3<f32>(0.0);

  let header_disp = cherenkov_sources[0u].yzw;
  for (var s = 0u; s < source_count; s = s + 1u) {
    let pos_rad = cherenkov_sources[1u + s * 2u];
    let phys = cherenkov_sources[2u + s * 2u];
    if (
      !cvol_finite_vec3(pos_rad.xyz)
      || !cvol_finite_f32(pos_rad.w)
      || !cvol_finite_f32(phys.x)
      || !cvol_finite_f32(phys.y)
      || !cvol_finite_f32(phys.z)
      || !cvol_finite_f32(phys.w)
    ) {
      continue;
    }
    let beta = phys.x;
    let range_m = phys.y;
    let scale = phys.z;
    let active_flag = phys.w;
    if (!(active_flag > 0.5 && scale > 0.0 && beta > 0.0 && beta <= 1.0 && range_m > 0.0 && pos_rad.w > 0.0)) {
      continue;
    }
    let spec_sin2 = frank_tamm_spectrum_rgb_sin2(beta, opt.ior, header_disp);
    let spec_rgb = spec_sin2.rgb;
    let sin2_theta = spec_sin2.w;
    if (!(sin2_theta > 0.0) || dot(spec_rgb, spec_rgb) <= 1.0e-8) {
      continue;
    }
    let src_center = pos_rad.xyz;
    let src_radius = max(0.02, pos_rad.w);
    let r_eff = max(0.08, src_radius * 1.15);
    let safe_range = max(0.02, range_m);

    // 12-point midpoint volumetric integral along the true 3D ray chord inside the dielectric
    var integral = vec3<f32>(0.0);
    let steps = 12u;
    let ds = path_m / f32(steps);
    for (var k = 0u; k < steps; k = k + 1u) {
      let t = (f32(k) + 0.5) / f32(steps);
      let sample_pos = mix(entry_world, clamped_exit, t);
      let dist = length(sample_pos - src_center);
      if (!cvol_finite_f32(dist)) { continue; }
      let d_surface = max(0.0, dist - src_radius);
      let u_r = d_surface / r_eff;
      let geom = exp(-d_surface / safe_range) / ((1.0 + u_r) * (1.0 + u_r));
      let beer_lambert = exp(-sigma_abs * (t * path_m));
      integral += spec_rgb * beer_lambert * (geom * ds);
    }
    volume_radiance += integral * (sin2_theta * scale);
  }

  let transmitted_radiance = volume_radiance * (1.0 - fresnel) * opt.transmission;
  let peak_rad = max(transmitted_radiance.r, max(transmitted_radiance.g, transmitted_radiance.b));
  if (!cvol_finite_vec3(transmitted_radiance) || !(peak_rad > 1.0e-4)) {
    discard;
  }
  // Strictly monotonic energy-conserving screen-additive volumetric emission:
  // linear CIE-1931 Frank-Tamm emission is display-encoded (gamma 1/2.2 on non-sRGB targets,
  // matching nativeSurfaceMaterialWgsl.js) with smooth physical depth-graded core incandescence
  // so Cherenkov light grades naturally from an intense luminous electric-blue core around the
  // submerged source out into deep sapphire-blue water without flat-clamping to a uniform patch.
  let norm_rgb = transmitted_radiance / max(peak_rad, 1.0e-5);
  let core_bloom = clamp((peak_rad - 1.2) / (peak_rad + 4.5), 0.0, 0.56);
  let linear_hue = clamp(
    norm_rgb + vec3<f32>(core_bloom) * (vec3<f32>(1.0) - norm_rgb),
    vec3<f32>(0.0),
    vec3<f32>(1.0)
  );
  let emit_strength = clamp(1.0 - exp(-peak_rad * 1.15), 0.0, 0.94);
  let emitted_linear = clamp(linear_hue * emit_strength, vec3<f32>(0.0), vec3<f32>(1.0));
  let emitted_display = pow(emitted_linear, vec3<f32>(1.0 / 2.2));
  return vec4<f32>(emitted_display, 1.0);
}
`,Z=new WeakMap;function de(e){let t=u(e),n=Z.get(t);if(!n){let e=[l(0,`uniform`),l(1,`read-only-storage`),l(2,`storage`),l(3,`read-only-storage`),l(4,`storage`),l(5,`storage`),l(6,`storage`),l(7,`read-only-storage`)],r=n=>a(t,{cacheKey:`ulg-sph-nuclear-cherenkov-${n}.v6`,label:`ulg-sph-nuclear-cherenkov-${n}`,code:ce,entryPoint:n,bindings:e}),i=a(t,{cacheKey:`ulg-sph-nuclear-cherenkov-snc_deposit_rigid_members.v1`,label:`ulg-sph-nuclear-cherenkov-snc_deposit_rigid_members`,code:le,entryPoint:`snc_deposit_rigid_members`,bindings:[l(0,`uniform`),l(1,`read-only-storage`),l(2,`read-only-storage`),l(3,`storage`)]}),o=t.createBuffer({label:`ulg-sph-nuclear-params`,size:32,usage:U.UNIFORM|U.COPY_DST}),s=t.createBuffer({label:`ulg-sph-nuclear-rigid-params`,size:X,usage:U.UNIFORM|U.COPY_DST}),c=t.createBuffer({label:`ulg-sph-nuclear-source-specs`,size:oe,usage:U.STORAGE|U.COPY_DST}),u=t.createBuffer({label:`ulg-sph-nuclear-centroid-accum`,size:q,usage:U.STORAGE}),d=t.createBuffer({label:`ulg-sph-nuclear-cherenkov-sources`,size:ae,usage:U.STORAGE|U.COPY_DST|U.COPY_SRC}),f=t.createBuffer({label:`ulg-sph-nuclear-dummy-exact-energy`,size:Math.max(64,(2*se+4)*4),usage:U.STORAGE}),p=t.createBuffer({label:`ulg-sph-nuclear-dummy-rigid-frames`,size:128,usage:U.STORAGE});n={device:t,pipes:{clear:r(`snc_clear`),deposit:r(`snc_deposit_and_reduce`),finalize:r(`snc_finalize`),radialGamma:r(`snc_deposit_radial_gamma`),rigidDeposit:i},paramsBuffer:o,rigidParamsBuffer:s,sourceSpecsBuffer:c,centroidAccumBuffer:u,cherenkovSourcesBuffer:d,dummyExactEnergyBuffer:f,dummyRigidFramesBuffer:p,activeSourceCount:0,sources:[],elapsedS:0,totalDecays:0,totalDepositedThermalEnergyJ:0,thermalPowerW:0,maxNucleonRelError:0,medium:`vacuum`,refractiveIndex:1,descriptorSignature:null,remainingAtomsByKey:new Map,inventoryByKey:new Map,mergedChannels:{...h},lastSnapshot:null},Z.set(t,n)}return n}function Q(e){if(e==null||typeof e==`boolean`||typeof e==`string`&&e.trim()===``||typeof e!=`number`&&typeof e!=`string`)return .5;let t=Number(e);return Number.isFinite(t)?Math.max(0,Math.min(1,t)):.5}function $(e){let t=Array.isArray(e?.sources)?e.sources:[];if(t.length===0)return``;let n=Array.isArray(e?.refractiveIndexRgb)?e.refractiveIndexRgb.slice(0,3).map(e=>Number(e||0).toFixed(5)).join(`,`):``,r=t.slice(0,16).map(e=>{let t=Array.isArray(e?.centerM)?e.centerM:[0,0,0],n=Q(e?.localDepositionFraction);return[String(e?.bodyId??``),Number(e?.domainId)||0,String(e?.material??``),String(e?.isotope??``),Number(e?.massKg||0).toPrecision(6),Number(e?.initialAtomCount||0).toPrecision(6),Number(e?.lambdaPerS||0).toPrecision(6),Number(e?.qValueMeV||0).toPrecision(6),n.toFixed(4),Number(e?.beta||0).toFixed(5),Number(e?.radiusM||0).toFixed(4),Number(e?.attenuationRangeM||0).toFixed(4),`${Number(t[0]||0).toFixed(4)},${Number(t[1]||0).toFixed(4)},${Number(t[2]||0).toFixed(4)}`].join(`:`)}).join(`|`);return`${String(e?.medium||`vacuum`)}|${Number(e?.refractiveIndex||1).toFixed(5)}|${n}|${r}`}function fe(e){return e&&Z.get(u(e))||null}function pe(e){if(!e)return!1;let t=u(e),n=Z.get(t);if(!n)return!1;n.activeSourceCount=0,n.sources=[],n.elapsedS=0,n.totalDecays=0,n.totalDepositedThermalEnergyJ=0,n.thermalPowerW=0,n.maxNucleonRelError=0,n.medium=`vacuum`,n.refractiveIndex=1,n.descriptorSignature=null,n.remainingAtomsByKey.clear(),n.inventoryByKey?.clear?.(),n.lastSnapshot=null;let r=new Float32Array(G*4);return t.queue.writeBuffer(n.cherenkovSourcesBuffer,0,r),!0}function me(e){let t=!1,n=0,r=null,i=[];for(let a of e.sources){let o=d({beta:a.beta,refractiveIndex:e.refractiveIndex,chargeZ:1}),s={bodyId:a.bodyId,domainId:a.domainId,material:a.material,materialId:a.materialId,isotope:a.isotope,daughterIsotope:a.daughterIsotope,mode:a.mode,centerM:[...a.centerM],radiusM:a.radiusM,attenuationRangeM:a.attenuationRangeM,secondaryElectronMeV:a.secondaryElectronMeV,beta:a.beta,thresholdBeta:o.thresholdBeta,refractiveIndex:e.refractiveIndex,active:o.active,cherenkovAngleDeg:o.cherenkovAngleDeg,photonsPerMeter:o.photonsPerMeter,srgb:[...o.srgb]};i.push(s),o.active&&(t=!0,o.photonsPerMeter>=n&&(n=o.photonsPerMeter,r=s))}return Object.freeze({schema:H,enabled:e.activeSourceCount>0,backend:`webgpu`,medium:e.medium,refractiveIndex:e.refractiveIndex,elapsedS:e.elapsedS,sourceCount:e.activeSourceCount,isotopes:Object.freeze(e.sources.map(e=>e.isotope)),totalDecays:e.totalDecays,totalDepositedThermalEnergyJ:e.totalDepositedThermalEnergyJ,thermalPowerW:e.thermalPowerW,nucleonConservationRelError:e.maxNucleonRelError,cherenkovActive:t,cherenkovBeta:r?.beta??i[0]?.beta??0,cherenkovThresholdBeta:r?.thresholdBeta??1/Math.max(1,e.refractiveIndex),cherenkovAngleDeg:r?.cherenkovAngleDeg??0,cherenkovPhotonsPerMeter:r?.photonsPerMeter??0,cherenkovSrgb:Object.freeze(r?[...r.srgb]:[0,0,0]),sources:Object.freeze(i),closureBacked:!0,validation:Object.freeze({scientificValidation:!1,nuclearBenchmarkValidated:!1,opticalValidation:!1})})}function he(e,{nuclearDescriptor:t=null,stateBuffer:n=null,identityBuffer:r=null,rigidFamily:i=null,particleCount:a=0}={}){let o=Array.isArray(t?.sources)?t.sources:[];if(!e||o.length===0)return pe(e),null;let s=de(e),c=o.slice(0,16);s.activeSourceCount=c.length,s.sources=c.map(e=>({...e,centerM:[...e.centerM||[0,0,0]]})),s.medium=t.medium||`vacuum`,s.refractiveIndex=Number(t.refractiveIndex)||1,s.descriptorSignature=$(t),s.elapsedS=0,s.totalDecays=0,s.totalDepositedThermalEnergyJ=0,s.thermalPowerW=0,s.maxNucleonRelError=0,s.remainingAtomsByKey.clear(),s.inventoryByKey.clear(),s.mergedChannels={...h};let l=new Float32Array(G*4),u=Array.isArray(t?.refractiveIndexRgb)&&t.refractiveIndexRgb.length>=3?t.refractiveIndexRgb:[s.refractiveIndex,s.refractiveIndex,s.refractiveIndex];l[0]=c.length,l[1]=Number(u[0])||0,l[2]=Number(u[1])||0,l[3]=Number(u[2])||0;for(let e=0;e<c.length;e+=1){let t=c[e],n=`${e}:${t.bodyId??``}:${t.domainId??0}:${t.isotope??``}`,r=Number(t.initialAtomCount)||0;if(s.remainingAtomsByKey.set(n,r),t.isotope){let e=f(t.isotope,null,{channels:s.mergedChannels});if(e&&e.mode!==`stable`){s.mergedChannels[e.isotope]=e;let t=p(e.Z,e.A,{maxDepth:16,channels:s.mergedChannels});for(let e of t.steps)s.mergedChannels[e.isotope]=e;s.inventoryByKey.set(n,[{isotope:e.isotope,A:e.A,atomCount:r}])}}let i=(1+e*2)*4;l[i+0]=Number(t.centerM?.[0])||0,l[i+1]=Number(t.centerM?.[1])||0,l[i+2]=Number(t.centerM?.[2])||0,l[i+3]=Math.max(.02,Number(t.radiusM)||.12);let a=(Number(t.initialAtomCount)||0)*(Number(t.lambdaPerS)||0),o=a>0?Math.min(24,Math.max(1.5,Math.log10(Math.max(10,a))*1.15)):0;l[i+4]=Number(t.beta)||0,l[i+5]=Math.max(.02,Number(t.attenuationRangeM)||.18),l[i+6]=o,l[i+7]=+(t.beta>0&&a>0)}if(s.device.queue.writeBuffer(s.cherenkovSourcesBuffer,0,l),n&&r&&a>0){let e=s.device.createCommandEncoder({label:`ulg-sph-nuclear-seed-centroids`});_e(s.device,e,{stateBuffer:n,identityBuffer:r,rigidFamily:i,particleCount:a,dtS:0,nuclearDescriptor:t}),s.device.queue.submit([e.finish()])}return s.lastSnapshot=me(s),s.lastSnapshot}function ge(e,t,n){if(!t||t.destroyed||!(t.bodyCount>0))return-1;let r=Array.isArray(t.sourceBodyIds)?t.sourceBodyIds:[],i=Array.isArray(t.materials)?t.materials:[],a=String(e?.bodyId||``).trim();if(a){for(let e=0;e<t.bodyCount;e+=1)if(!n.has(e)&&String(r[e]||``).trim()===a)return n.add(e),e}let o=String(e?.material||``).trim().toLowerCase();if(o){for(let e=0;e<t.bodyCount;e+=1)if(!n.has(e)&&String(i[e]||``).trim().toLowerCase()===o)return n.add(e),e}return-1}function _e(e,t,{stateBuffer:n,identityBuffer:r,exactEnergyBuffer:i=null,rigidFamily:a=null,particleCount:o=0,dtS:c=0,nuclearDescriptor:l=null}={}){let u=Array.isArray(l?.sources)?l.sources:[];if(!e||!t||!n||!r||!(o>0)||u.length===0)return null;let d=de(e),g=u.slice(0,16),_=Math.max(0,Number(c)||0),v=$(l);d.descriptorSignature&&v&&d.descriptorSignature!==v?(d.elapsedS=0,d.totalDecays=0,d.totalDepositedThermalEnergyJ=0,d.thermalPowerW=0,d.maxNucleonRelError=0,d.medium=`vacuum`,d.refractiveIndex=1,d.remainingAtomsByKey.clear(),d.inventoryByKey.clear(),d.mergedChannels={...h},d.sources=g.map(e=>({...e,centerM:[...e.centerM||[0,0,0]]}))):(d.sources.length!==g.length||!d.descriptorSignature)&&(d.descriptorSignature||(d.medium=`vacuum`,d.refractiveIndex=1),d.sources=g.map(e=>({...e,centerM:[...e.centerM||[0,0,0]]}))),d.descriptorSignature=v,d.activeSourceCount=g.length,d.medium=l.medium||d.medium,d.refractiveIndex=Number(l.refractiveIndex)||d.refractiveIndex;let y=a&&!a.destroyed&&a.frameBuffer&&a.bodyCount>0?a:null,b=new Set,x=Number(l?.mediumDensityKgPerM3)>0?Number(l.mediumDensityKgPerM3):0,S=_>0&&x>0&&l?.radialGammaHeating!==!1,C=!1,w=new Float32Array(16*K),T=0,E=0,D=0;for(let e=0;e<g.length;e+=1){let t=g[e],n=`${e}:${t.bodyId??``}:${t.domainId??0}:${t.isotope??``}`,r=0,i=0,a=0,o=0,s=0,c=Math.max(0,Number(t.lambdaPerS)||0),l=Math.max(0,Number(t.qValueMeV)||0),u=Q(t.localDepositionFraction);if(t.isotope&&!d.inventoryByKey.has(n)){let e=f(t.isotope,null,{channels:d.mergedChannels});if(e&&e.mode!==`stable`){d.mergedChannels[e.isotope]=e;let r=p(e.Z,e.A,{maxDepth:16,channels:d.mergedChannels});for(let e of r.steps)d.mergedChannels[e.isotope]=e;d.inventoryByKey.set(n,[{isotope:e.isotope,A:e.A,atomCount:Number(t.initialAtomCount)||0}])}}let h=d.inventoryByKey.get(n),v=h?d.mergedChannels[t.isotope]:null,O=!!(v&&(c>0&&Math.abs(c-Math.LN2/v.halfLifeS)>.001*c||l>0&&Math.abs(l-v.qValueMeV)>.001*l||Math.abs(u-Q(v.localDepositionFraction))>.001));if(h&&v&&!O){let e=m(h,_,{channels:d.mergedChannels});d.inventoryByKey.set(n,e.nextInventory.map(e=>({...e}))),r=e.totalDecays,a=e.totalReleasedEnergyJ,o=e.depositedThermalEnergyJ,e.nucleonConservationRelError>d.maxNucleonRelError&&(d.maxNucleonRelError=e.nucleonConservationRelError);for(let n of e.nextInventory){let e=d.mergedChannels[n.isotope];e&&e.mode!==`stable`&&e.halfLifeS>0&&(s+=n.atomCount*(Math.LN2/e.halfLifeS),n.isotope===t.isotope&&(i=n.atomCount))}d.remainingAtomsByKey.set(n,i)}else{let e=d.remainingAtomsByKey.has(n)?d.remainingAtomsByKey.get(n):Number(t.initialAtomCount)||0;r=_>0&&c>0&&e>0?e*-Math.expm1(-c*_):0,i=Math.max(0,e-r);let f=e>0?Math.abs(i+r-e)/e:0;f>d.maxNucleonRelError&&(d.maxNucleonRelError=f),d.remainingAtomsByKey.set(n,i),a=r*l*ie,o=a*u,s=i*c}let k=Math.max(0,a-o),A=Math.max(.02,Number(t.attenuationRangeM)||.18),j=S&&k>0?k/(4*Math.PI*x*A):0,M=Math.max(1e-12,Number(t.massKg)||1),N=o/M;T+=r,E+=o+(S?k:0),_>0&&(D+=(o+(S?k:0))/_);let P=s>0?Math.min(24,Math.max(1.5,Math.log10(Math.max(10,s))*1.15)):0,F=ge(t,y,b);F>=0&&N>0&&(C=!0);let I=e*K,L=Number(t.domainId);w[I+0]=Number.isFinite(L)&&L>=.5&&L<=4294967040?Math.round(L):0,w[I+1]=N,w[I+2]=Math.max(.02,Number(t.radiusM)||.12),w[I+3]=Number(t.beta)||0,w[I+4]=A,w[I+5]=P,w[I+6]=+(t.beta>0&&s>0),w[I+7]=F,w[I+8]=j,w[I+9]=k,w[I+10]=0,w[I+11]=0}d.elapsedS+=_,d.totalDecays+=T,d.totalDepositedThermalEnergyJ+=E,_>0&&(d.thermalPowerW=D);let O=Array.isArray(l?.refractiveIndexRgb)&&l.refractiveIndexRgb.length>=3?l.refractiveIndexRgb:[d.refractiveIndex,d.refractiveIndex,d.refractiveIndex],k=_>0|(S?2:0),A=new ArrayBuffer(32);new Uint32Array(A,0,5).set([o>>>0,g.length>>>0,k>>>0,+!!i,y?y.bodyCount>>>0:0]),new Float32Array(A,20,3).set([Number(O[0])||0,Number(O[1])||0,Number(O[2])||0]),d.device.queue.writeBuffer(d.paramsBuffer,0,A),d.device.queue.writeBuffer(d.sourceSpecsBuffer,0,w);let j=i||d.dummyExactEnergyBuffer,M=y?y.frameBuffer:d.dummyRigidFramesBuffer,N=s(d.device,{label:`ulg-sph-nuclear-cherenkov-bg`,layout:d.pipes.deposit.bindGroupLayout,entries:[{binding:0,resource:{buffer:d.paramsBuffer}},{binding:1,resource:{buffer:d.sourceSpecsBuffer}},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}},{binding:4,resource:{buffer:d.centroidAccumBuffer}},{binding:5,resource:{buffer:d.cherenkovSourcesBuffer}},{binding:6,resource:{buffer:j}},{binding:7,resource:{buffer:M}}]}),P=null,F=0;if(C&&_>0&&y?.thermalStage?.thermoBuffer&&y?.memberBuffer&&y.memberCount>0){F=y.memberCount>>>0;let e=y.thermal?.solidBranch??{referenceTemperatureK:293.15,referenceInternalEnergyJPerKg:0,cvJPerKgK:450,energyMaxJPerKg:34e37},t=y.thermal?.liquidBranch??{referenceTemperatureK:Number(y.thermal?.meltTemperatureK)||1768,referenceInternalEnergyJPerKg:e.energyMaxJPerKg,cvJPerKgK:e.cvJPerKgK||450,energyMinJPerKg:e.energyMaxJPerKg},n=new ArrayBuffer(X);new Uint32Array(n,0,4).set([F,g.length>>>0,0,0]),new Float32Array(n,16,12).set([Number(e.referenceTemperatureK)||293.15,Number(e.referenceInternalEnergyJPerKg)||0,Math.max(1,Number(e.cvJPerKgK)||450),Number(e.energyMaxJPerKg)||34e37,Number(t.referenceTemperatureK)||1768,Number(t.referenceInternalEnergyJPerKg)||0,Math.max(1,Number(t.cvJPerKgK)||450),Number(t.energyMinJPerKg)||34e37,Number(y.thermal?.meltTemperatureK)||1768,0,0,0]),d.device.queue.writeBuffer(d.rigidParamsBuffer,0,n),P=s(d.device,{label:`ulg-sph-nuclear-rigid-deposit-bg`,layout:d.pipes.rigidDeposit.bindGroupLayout,entries:[{binding:0,resource:{buffer:d.rigidParamsBuffer}},{binding:1,resource:{buffer:d.sourceSpecsBuffer}},{binding:2,resource:{buffer:y.memberBuffer}},{binding:3,resource:{buffer:y.thermalStage.thermoBuffer}}]})}let I=t.beginComputePass({label:`ulg-sph-nuclear-decay-and-cherenkov-pass`});return I.setPipeline(d.pipes.clear.pipeline),I.setBindGroup(0,N),I.dispatchWorkgroups(1),I.setPipeline(d.pipes.deposit.pipeline),I.setBindGroup(0,N),I.dispatchWorkgroups(Math.max(1,Math.ceil(o/64))),I.setPipeline(d.pipes.finalize.pipeline),I.setBindGroup(0,N),I.dispatchWorkgroups(1),S&&(I.setPipeline(d.pipes.radialGamma.pipeline),I.setBindGroup(0,N),I.dispatchWorkgroups(Math.max(1,Math.ceil(o/64)))),P&&F>0&&(I.setPipeline(d.pipes.rigidDeposit.pipeline),I.setBindGroup(0,P),I.dispatchWorkgroups(Math.max(1,Math.ceil(F/64)))),I.end(),d.lastSnapshot=me(d),d.lastSnapshot}function ve(e,{colorFormat:t,depthFormat:n=`depth24plus`}={}){let r=u(e),i=String(t||``).toLowerCase().endsWith(`-srgb`)?ue.replace(`let emitted_display = pow(emitted_linear, vec3<f32>(1.0 / 2.2));`,`let emitted_display = emitted_linear;`):ue,a=r.createShaderModule({label:`ulg-sph-cherenkov-dielectric-volume`,code:i}),o=r.createBindGroupLayout({label:`ulg-sph-cherenkov-vol-data-layout`,entries:[{binding:0,visibility:W.VERTEX,buffer:{type:`read-only-storage`}},{binding:1,visibility:W.VERTEX|W.FRAGMENT,buffer:{type:`uniform`,minBindingSize:N}},{binding:2,visibility:W.FRAGMENT,buffer:{type:`read-only-storage`}},{binding:3,visibility:W.VERTEX,buffer:{type:`read-only-storage`}},{binding:4,visibility:W.VERTEX,buffer:{type:`read-only-storage`}},{binding:5,visibility:W.VERTEX,buffer:{type:`uniform`,minBindingSize:32}}]}),c=r.createBindGroupLayout({label:`ulg-sph-cherenkov-vol-sources-layout`,entries:[{binding:0,visibility:W.FRAGMENT,texture:{sampleType:`depth`}},{binding:1,visibility:W.FRAGMENT,buffer:{type:`read-only-storage`}}]}),l=r.createRenderPipeline({label:`ulg-sph-cherenkov-dielectric-volume-pipeline`,layout:r.createPipelineLayout({bindGroupLayouts:[o,c]}),vertex:{module:a,entryPoint:`vs_main`},fragment:{module:a,entryPoint:`fs_main`,targets:[{format:t,blend:{color:{srcFactor:`one`,dstFactor:`one-minus-src`,operation:`add`},alpha:{srcFactor:`zero`,dstFactor:`one`,operation:`add`}}}]},primitive:{topology:`triangle-list`,cullMode:`back`},depthStencil:{format:n,depthWriteEnabled:!1,depthCompare:`less-equal`}}),d=r.createBuffer({label:`ulg-sph-cherenkov-empty-motion`,size:16,usage:U.STORAGE}),f=r.createBuffer({label:`ulg-sph-cherenkov-empty-packed-normals`,size:16,usage:U.STORAGE,mappedAtCreation:!0});new Uint32Array(f.getMappedRange()).set([2147516416,2147516416,2147516416,2147516416]),f.unmap();let p=r.createBuffer({label:`ulg-sph-cherenkov-zero-motion-uniform`,size:32,usage:U.UNIFORM|U.COPY_DST}),m=!1,h=null,g=null,_=null;function v(e,{compactPositionRowsBuffer:t,compactNormalRowsBuffer:n=null,drawIndirectRowsBuffer:i,drawIndirectOffsetBytes:a=0,cameraUniformBuffer:u,opticalRecordsBuffer:v,motionFieldBuffer:y=null,motionUniformBuffer:b=null,backDepthView:x,cherenkovSourcesBuffer:S,cacheBg1:C=!0}){if(a==null||typeof a==`boolean`||typeof a==`string`&&a.trim()===``||typeof a!=`number`&&typeof a!=`string`)return!1;let w=Number(a),T=typeof i?.size==`number`?i.size:null;if(m||!t||!i||!u||!v||!x||!S||!Number.isInteger(w)||w<0||w%4!=0||T!==null&&w+16>T)return!1;let E=s(r,{label:`ulg-sph-cherenkov-vol-bg0`,layout:o,entries:[{binding:0,resource:{buffer:t}},{binding:1,resource:{buffer:u}},{binding:2,resource:{buffer:v}},{binding:3,resource:{buffer:n||f}},{binding:4,resource:{buffer:y||d}},{binding:5,resource:{buffer:b||p}}]}),D=null;return C?((!h||g!==x||_!==S)&&(h=r.createBindGroup({label:`ulg-sph-cherenkov-vol-bg1`,layout:c,entries:[{binding:0,resource:x},{binding:1,resource:{buffer:S}}]}),g=x,_=S),D=h):D=r.createBindGroup({label:`ulg-sph-cherenkov-vol-bg1-ephemeral`,layout:c,entries:[{binding:0,resource:x},{binding:1,resource:{buffer:S}}]}),e.setPipeline(l),e.setBindGroup(0,E),e.setBindGroup(1,D),e.drawIndirect(i,w),!0}return{draw:v,dispose(){m||(m=!0,h=null,g=null,_=null,d.destroy(),f.destroy(),p.destroy())}}}export{$ as a,V as c,w as d,E as f,C as h,fe as i,z as l,T as m,ve as n,he as o,D as p,_e as r,N as s,pe as t,re as u};
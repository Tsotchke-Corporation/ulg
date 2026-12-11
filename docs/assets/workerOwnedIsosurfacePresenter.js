import{gt as e,ht as t}from"./src-BpwSzdWj.js";import{Dn as n,En as r,J as i,Pn as a,Tn as o,jn as s,m as c,yt as l}from"./sphGpuBuffers-BTq2nJGv.js";import{C as u,M as d,S as f,V as p,_ as m,c as h,g,j as _,m as v,w as y}from"./webgpuComputeLayout-40Q0HyHX.js";import{D as b,M as x,N as S,S as C,a as w,c as T,g as E,h as D,m as ee,o as te,r as ne,s as re,u as O}from"./nativeSurfaceTemperatureWgsl-D-WjewTF.js";import{s as ie}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{a as ae,c as oe,h as k,i as se,l as ce,n as le,o as ue,s as A,t as de,u as fe}from"./sphNuclearCherenkovGpu-CO1e6xRJ.js";import{x as pe}from"./canonicalMaterialLookup-C5XpTc_t.js";import{c as me,f as he,o as ge}from"./sphResidentProductHistoryGpu-Dp6rUrwU.js";import"./sphOpticalRouteIdentity-CDIMXJTp.js";import{n as _e,r as ve,t as ye}from"./sphWorkerPresentationQos-BYeIp15O.js";import{a as be,i as xe,n as Se,o as Ce,r as j,t as we}from"./workerOwnedIsosurfaceMotion-DnIw6WDD.js";var Te=`
struct ShapeUniforms {
  view_projection: mat4x4<f32>,
  // unused, member count, unused, unused
  body: vec4<u32>,
  color: vec4<f32>,
  light: vec4<f32>,
};
@group(0) @binding(0) var<uniform> uniforms: ShapeUniforms;
@group(0) @binding(1) var<storage, read> frames: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> members: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> neighbors: array<vec4<u32>>;
@group(0) @binding(4) var<storage, read> lattice: array<vec4<f32>>;

fn quat_rotate(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}
struct VertexOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) normal: vec3<f32>,
};

@vertex
fn vs_member(@builtin(vertex_index) index: u32) -> VertexOut {
  var out: VertexOut;
  out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
  out.normal = vec3<f32>(0.0, 1.0, 0.0);
  let member = index / 36u; let local = index % 36u; let face = local / 6u; let corner = local % 6u;
  if (member >= uniforms.body.y) { return out; }
  let m0 = members[member * 2u];
  if (!(m0.w > 0.0)) { return out; }
  let row = neighbors[member * 2u + face / 4u];
  let other = row[face % 4u];
  if (other != 0xffffffffu && members[other * 2u].w > 0.0) { return out; }
  let body = bitcast<u32>(members[member * 2u + 1u].x);
  let axes = array<vec3<f32>, 3>(lattice[body * 4u].xyz, lattice[body * 4u + 1u].xyz, lattice[body * 4u + 2u].xyz);
  let half = 0.5 * lattice[body * 4u + 3u].xyz;
  let axis = face / 2u; let ku = (axis + 1u) % 3u; let kv = (axis + 2u) % 3u;
  let positive = face % 2u == 0u;
  let n = select(-1.0, 1.0, positive) * axes[axis];
  // Two triangles; counter-clockwise seen from outside.
  var su = array<f32, 6>(-1.0, 1.0, 1.0, -1.0, 1.0, -1.0);
  var sv = array<f32, 6>(-1.0, -1.0, 1.0, -1.0, 1.0, 1.0);
  if (!positive) {
    su = array<f32, 6>(-1.0, -1.0, 1.0, -1.0, 1.0, 1.0);
    sv = array<f32, 6>(-1.0, 1.0, 1.0, -1.0, 1.0, -1.0);
  }
  let rest = m0.xyz + half[axis] * n + half[ku] * su[corner] * axes[ku] + half[kv] * sv[corner] * axes[kv];
  let base = body * 8u;
  let q = frames[base + 1u];
  out.clip = uniforms.view_projection * vec4<f32>(frames[base].xyz + quat_rotate(q, rest), 1.0);
  out.normal = quat_rotate(q, n);
  return out;
}

@fragment
fn fs_member(in: VertexOut) -> @location(0) vec4<f32> {
  let diffuse = max(dot(normalize(in.normal), normalize(uniforms.light.xyz)), 0.0);
  let shade = uniforms.light.w + (1.0 - uniforms.light.w) * diffuse;
  return vec4<f32>(uniforms.color.rgb * shade, uniforms.color.a);
}
`;function Ee(e,{colorFormat:t=`rgba8unorm`,depthFormat:n=`depth24plus`}={}){let r=e.createShaderModule({label:`ulg-solid-member-shape`,code:Te}),i=e.createRenderPipeline({label:`ulg-solid-member-shape`,layout:`auto`,vertex:{module:r,entryPoint:`vs_member`},fragment:{module:r,entryPoint:`fs_member`,targets:[{format:t}]},primitive:{topology:`triangle-list`,cullMode:`back`,frontFace:`ccw`},depthStencil:n?{format:n,depthWriteEnabled:!0,depthCompare:`less`}:void 0}),a=e.createBuffer({label:`ulg-solid-member-shape-uniforms`,size:112,usage:72}),o=new WeakMap;return Object.freeze({draw(t,n,{viewProjection:r,colorLinear:s=[.78,.9,.98],ambient:c=.35,lightDirection:l=[.3,.8,.5]}){let u=new ArrayBuffer(112),d=new Float32Array(u),f=new Uint32Array(u);d.set(r,0),f.set([0,n.memberCount,0,0],16),d.set([...s,1],20),d.set([...l,c],24),e.queue.writeBuffer(a,0,u);let p=o.get(n);p||(p=e.createBindGroup({layout:i.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:n.frameBuffer}},{binding:2,resource:{buffer:n.memberBuffer}},{binding:3,resource:{buffer:n.neighborBuffer}},{binding:4,resource:{buffer:n.latticeBuffer}}]}),o.set(n,p)),t.setPipeline(i),t.setBindGroup(0,p),t.draw(n.memberCount*36)}})}var De=Object.freeze({wavelengthM:55e-8,refractiveIndex:1.333,asymmetry:.85}),Oe=Object.freeze({STORAGE:128,UNIFORM:64,COPY_DST:8}),ke=`
struct OpticsParams {
  // parcel_count, resolution, field_offset, unused
  counts: vec4<u32>,
  // field padding, reference edge (m), wavelength (m), refractive index
  map: vec4<f32>,
  // asymmetry, gas-cell size (m), unused...
  optics: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: OpticsParams;
@group(0) @binding(1) var<storage, read> parcels: array<f32>;
@group(0) @binding(2) var<storage, read_write> field_rows: array<f32>;
const PI: f32 = 3.14159265358979;
const PARAM_FLOATS: u32 = 8u;
const CELL_FLOATS: u32 = 8u;

// Normalized tent of half-width h: integrates to one along the axis.
fn tent(distance: f32, h: f32) -> f32 {
  return max(0.0, 1.0 - abs(distance) / h) / h;
}
fn extinction_efficiency(radius_m: f32) -> f32 {
  let size = 2.0 * PI * radius_m / params.map.z;
  let rho = 2.0 * size * (params.map.w - 1.0);
  if (rho < 1.0e-2) { return 0.5 * rho * rho; }
  return 2.0 - 4.0 / rho * sin(rho) + 4.0 / (rho * rho) * (1.0 - cos(rho));
}

@compute @workgroup_size(64)
fn add_parcel_optics(@builtin(global_invocation_id) id: vec3<u32>) {
  let resolution = params.counts.y;
  let cell = id.x;
  if (cell >= resolution * resolution * resolution) { return; }
  let xy = resolution * resolution;
  let z = cell / xy; let rem = cell - z * xy; let y = rem / resolution; let x = rem - y * resolution;
  let padding = params.map.x; let span = 1.0 - 2.0 * padding;
  let ref_edge = params.map.y;
  let render_edge = ref_edge / (span * f32(resolution));
  let h = params.optics.y;
  // World position of this render cell's node: the inverse of the gather map
  // p = padding + (pos / ref_edge) * span with node i at p = i / resolution.
  let node = (vec3<f32>(f32(x), f32(y), f32(z)) / f32(resolution) - vec3<f32>(padding)) * (ref_edge / span);
  var scattering = 0.0;
  var weighted_temperature = 0.0;
  for (var p = 0u; p < params.counts.x; p++) {
    let base = p * PARAM_FLOATS;
    let radius = parcels[base + 7u];
    let count = parcels[base + 3u];
    if (!(radius > 0.0) || !(count > 0.0)) { continue; }
    let d = node - vec3<f32>(parcels[base], parcels[base + 1u], parcels[base + 2u]);
    let density = tent(d.x, h) * tent(d.y, h) * tent(d.z, h);
    if (density <= 0.0) { continue; }
    // Extinction coefficient (1/m) times the render cell edge.
    let cross_section = count * PI * radius * radius * extinction_efficiency(radius);
    let tau = (cross_section * density) * render_edge;
    scattering += tau;
    weighted_temperature += parcels[base + 6u] * tau;
  }
  if (!(scattering > 0.0)) { return; }
  let row = (params.counts.z + cell) * CELL_FLOATS;
  // Lane 1 is (T, tau_s, tau_a, tau_g); T is extinction-weighted like the
  // gather's dispersed temperature, so the medium's emission stays consistent.
  let prior_extinction = max(field_rows[row + 5u], 0.0) + max(field_rows[row + 6u], 0.0);
  field_rows[row + 4u] = (field_rows[row + 4u] * prior_extinction + weighted_temperature)
    / (prior_extinction + scattering);
  field_rows[row + 5u] = field_rows[row + 5u] + scattering;
  field_rows[row + 7u] = field_rows[row + 7u] + params.optics.x * scattering;
}
`;function Ae({device:e,encoder:t,parcels:n,fieldRowsBuffer:r,fieldOffset:i,resolution:a,fieldPadding:o,refEdgeM:s,materialKey:c=null,refractiveIndex:l=null}={}){if(!n?.count||!r||!(a>0)||!(s>0))return null;let u=n.boxDimensionsM[0]/n.cellsPerAxis;if(!(u>0))throw TypeError(`Ledger parcel optics require the parcel gas-cell size`);let d=Number.isFinite(Number(l))&&Number(l)>1?Number(l):pe(c||n.materialKey||n.material||`H2O`),f=m(e,{cacheKey:`ulg-ledger-parcel-optics.v1`,label:`ulg-ledger-parcel-optics`,code:ke,entryPoint:`add_parcel_optics`,bindings:[`uniform`,`read-only-storage`,`storage`].map((e,t)=>v(t,e))}),p=e.createBuffer({label:`ulg-ledger-parcel-optics-params`,size:48,usage:Oe.UNIFORM|Oe.COPY_DST}),h=new ArrayBuffer(48),_=new Uint32Array(h),y=new Float32Array(h);_.set([n.count,a,i,0],0),y.set([o,s,De.wavelengthM,d],4),y.set([De.asymmetry,u,0,0],8),e.queue.writeBuffer(p,0,h);let b=g(e,{label:`ulg-ledger-parcel-optics-bind-group`,layout:f.bindGroupLayout,entries:[p,n.paramsBuffer,r].map((e,t)=>({binding:t,resource:{buffer:e}}))}),x=t.beginComputePass({label:`ulg-ledger-parcel-optics`});return x.setPipeline(f.pipeline),x.setBindGroup(0,b),x.dispatchWorkgroups(Math.ceil(a**3/64)),x.end(),p}function je(e,{bucketKey:t,label:n,size:r,usage:i}){let a=Math.max(4,Math.ceil(Number(r)||4));return typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&typeof e.queue?.onSubmittedWorkDone==`function`?_(h(e,{bucketKey:t,label:n,size:a,usage:i}),e,{bucketKey:t,size:a,usage:i}):e.createBuffer({label:n,size:a,usage:i})}var M=`peercompute.ulg.sph-participating-medium-descriptor.v0`,N=`peercompute.ulg.sph-participating-medium-gpu.v0`,P=`peercompute.ulg.sph-participating-medium-packed-frame.v0`,F=Object.freeze({ready:`participating-medium-ready`,empty:`participating-medium-empty`,blocked:`participating-medium-blocked`}),Me=`participating-medium-packed-gpu-resident`,I=`rgba16float`,L=65504,R=Object.freeze({COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,INDIRECT:globalThis.GPUBufferUsage?.INDIRECT??256}),z=Object.freeze({TEXTURE_BINDING:globalThis.GPUTextureUsage?.TEXTURE_BINDING??4,STORAGE_BINDING:globalThis.GPUTextureUsage?.STORAGE_BINDING??8}),Ne=8*Uint32Array.BYTES_PER_ELEMENT,B=8*Uint32Array.BYTES_PER_ELEMENT,V=40,Pe=V*Float32Array.BYTES_PER_ELEMENT,Fe=80,Ie=1e-6,Le=40,Re=8,ze=128,Be=new WeakMap,H=new WeakMap,Ve=new WeakMap,He=`
struct PackParams {
  resolution: u32,
  route_count: u32,
  field_row_stride_vec4: u32,
  reserved0: u32,
  max_optical_depth: f32,
  activity_epsilon: f32,
  reserved1: vec2<f32>,
};

struct RouteRow {
  identity: vec4<u32>,
  scattering_color: vec4<f32>,
};

@group(0) @binding(0) var<storage, read> field_rows: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> route_rows: array<RouteRow>;
@group(0) @binding(2) var<uniform> params: PackParams;
@group(0) @binding(3) var optical_volume: texture_storage_3d<rgba16float, write>;
@group(0) @binding(4) var scattering_volume: texture_storage_3d<rgba16float, write>;
@group(0) @binding(5) var<storage, read_write> draw_indirect: array<atomic<u32>>;

const HALF_FLOAT_MAX: f32 = 65504.0;
const F32_FINITE_MAX: f32 = 3.402823e38;

fn finite_nonnegative(value: f32, ceiling: f32) -> f32 {
  let finite = value == value && abs(value) <= F32_FINITE_MAX;
  return select(0.0, min(value, ceiling), finite && value > 0.0);
}

fn finite_signed(value: f32, ceiling: f32) -> f32 {
  // Equality with itself is the portable WGSL NaN test. Apply it before the
  // signed clamp so a poisoned asymmetry moment cannot survive the clamp.
  let finite = value == value && abs(value) <= F32_FINITE_MAX;
  let sanitized = select(0.0, value, finite);
  return clamp(sanitized, -ceiling, ceiling);
}

@compute @workgroup_size(4, 4, 4)
fn pack_main(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (any(global_id >= vec3<u32>(params.resolution))) {
    return;
  }
  if (all(global_id == vec3<u32>(0u))) {
    atomicStore(&draw_indirect[1], 1u);
  }

  let xy_count = params.resolution * params.resolution;
  let cell_index = global_id.x
    + global_id.y * params.resolution
    + global_id.z * xy_count;
  // First find one common physical scale. Clamping individual components
  // before summing changes albedo and asymmetry in optically thick cells.
  // Normalizing every component by the same maximum keeps all ratios intact
  // and avoids overflowing the aggregate before the presentation cap.
  var common_scale = 0.0;
  for (var route_index = 0u; route_index < params.route_count; route_index += 1u) {
    let route = route_rows[route_index];
    let row_index = (route.identity.x + cell_index) * params.field_row_stride_vec4;
    let moments = field_rows[row_index + 1u];
    let route_scattering = finite_nonnegative(moments.y, F32_FINITE_MAX);
    let route_absorption = finite_nonnegative(moments.z, F32_FINITE_MAX);
    common_scale = max(common_scale, max(route_scattering, route_absorption));
  }

  var normalized_scattering = 0.0;
  var normalized_absorption = 0.0;
  var normalized_asymmetry = 0.0;
  var normalized_weighted_temperature = 0.0;
  var normalized_scattering_color = vec3<f32>(0.0);
  if (common_scale > 0.0) {
    for (var route_index = 0u; route_index < params.route_count; route_index += 1u) {
      let route = route_rows[route_index];
      let row_index = (route.identity.x + cell_index) * params.field_row_stride_vec4;
      let moments = field_rows[row_index + 1u];
      let route_scattering = finite_nonnegative(moments.y, F32_FINITE_MAX);
      let route_absorption = finite_nonnegative(moments.z, F32_FINITE_MAX);
      let route_asymmetry = clamp(
        finite_signed(moments.w, F32_FINITE_MAX),
        -0.95 * route_scattering,
        0.95 * route_scattering
      );
      let route_temperature = finite_nonnegative(moments.x, HALF_FLOAT_MAX);
      // Divide directly: 1/common_scale can become a subnormal and flush to
      // zero when the source moment is near the f32 ceiling.
      let scattering_normalized = route_scattering / common_scale;
      let absorption_normalized = route_absorption / common_scale;
      let extinction_normalized = scattering_normalized + absorption_normalized;
      normalized_scattering += scattering_normalized;
      normalized_absorption += absorption_normalized;
      normalized_asymmetry += route_asymmetry / common_scale;
      normalized_weighted_temperature += route_temperature * extinction_normalized;
      normalized_scattering_color += route.scattering_color.rgb
        * scattering_normalized;
    }
  }

  let normalized_extinction = normalized_scattering + normalized_absorption;
  let storage_optical_cap = min(
    finite_nonnegative(params.max_optical_depth, HALF_FLOAT_MAX),
    HALF_FLOAT_MAX
  );
  var packed_extinction = 0.0;
  if (normalized_extinction > 0.0) {
    packed_extinction = storage_optical_cap;
    // Branch instead of eagerly evaluating common_scale * normalized_extinction
    // when the product would overflow f32.
    if (common_scale <= storage_optical_cap / normalized_extinction) {
      packed_extinction = common_scale * normalized_extinction;
    }
  }
  var output_scale = 0.0;
  if (normalized_extinction > 0.0) {
    output_scale = packed_extinction / normalized_extinction;
  }
  let scattering_depth = min(
    normalized_scattering * output_scale,
    HALF_FLOAT_MAX
  );
  let absorption_depth = min(
    normalized_absorption * output_scale,
    HALF_FLOAT_MAX
  );
  let scattering_asymmetry_depth = clamp(
    normalized_asymmetry * output_scale,
    -HALF_FLOAT_MAX,
    HALF_FLOAT_MAX
  );
  let scattering_color_depth = clamp(
    normalized_scattering_color * output_scale,
    vec3<f32>(0.0),
    vec3<f32>(HALF_FLOAT_MAX)
  );
  var temperature = 0.0;
  if (normalized_extinction > 0.0) {
    temperature = min(
      normalized_weighted_temperature / normalized_extinction,
      HALF_FLOAT_MAX
    );
  }
  if (packed_extinction > params.activity_epsilon) {
    atomicMax(&draw_indirect[0], 3u);
  }
  let coordinate = vec3<i32>(global_id);
  textureStore(
    optical_volume,
    coordinate,
    vec4<f32>(
      scattering_depth,
      absorption_depth,
      scattering_asymmetry_depth,
      temperature
    )
  );
  textureStore(
    scattering_volume,
    coordinate,
    vec4<f32>(scattering_color_depth, 0.0)
  );
}
`,Ue=`
struct VolumeUniforms {
  inverse_view_projection: mat4x4<f32>,
  camera_step_count: vec4<f32>,
  bounds_min_cell_edge: vec4<f32>,
  bounds_max_ambient: vec4<f32>,
  light_direction_intensity: vec4<f32>,
  viewport_depth_epsilon: vec4<f32>,
  motion_params: vec4<f32>,
};

struct RenderRouteRow {
  identity: vec4<u32>,
  scattering_color: vec4<f32>,
};

@group(0) @binding(0) var<uniform> uniforms: VolumeUniforms;
@group(0) @binding(1) var optical_volume: texture_3d<f32>;
@group(0) @binding(2) var scattering_volume: texture_3d<f32>;
@group(0) @binding(3) var volume_sampler: sampler;
@group(0) @binding(4) var opaque_depth: texture_depth_2d;
@group(0) @binding(5) var<storage, read> motion_rows: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> route_rows: array<RenderRouteRow>;

const HALF_FLOAT_MAX: f32 = 65504.0;

fn sample_medium_velocity(uvw: vec3<f32>) -> vec3<f32> {
  let age_s = uniforms.motion_params.x;
  let route_count = u32(max(uniforms.motion_params.y, 0.0));
  let resolution = u32(max(uniforms.motion_params.z, 0.0));
  let row_count = u32(max(uniforms.motion_params.w, 0.0));
  if (!(age_s > 0.0) || route_count == 0u || resolution < 2u || row_count == 0u) {
    return vec3<f32>(0.0);
  }
  let available = min(row_count, arrayLength(&motion_rows));
  let route_limit = min(route_count, arrayLength(&route_rows));
  let slab = resolution * resolution;
  let max_idx = resolution - 1u;
  let cell = min(
    vec3<u32>(clamp(uvw * f32(max_idx) + vec3<f32>(0.5), vec3<f32>(0.0), vec3<f32>(f32(max_idx)))),
    vec3<u32>(max_idx)
  );
  let cell_offset = cell.x + resolution * cell.y + slab * cell.z;
  var moment = vec4<f32>(0.0);
  for (var route_index = 0u; route_index < route_limit; route_index += 1u) {
    let field_offset = route_rows[route_index].identity.x;
    if (field_offset >= available) {
      continue;
    }
    let remaining = available - field_offset;
    if (resolution > remaining / resolution || resolution > remaining / slab) {
      continue;
    }
    let row = motion_rows[field_offset + cell_offset];
    if (row.w > 0.0 && row.w == row.w && all(row.xyz == row.xyz)) {
      moment += row;
    }
  }
  if (!(moment.w > 1.0e-8) || moment.w != moment.w || any(moment.xyz != moment.xyz)) {
    return vec3<f32>(0.0);
  }
  let vel = moment.xyz / moment.w;
  if (any(vel != vel) || any(abs(vel) > vec3<f32>(1.0e6))) {
    return vec3<f32>(0.0);
  }
  return vel;
}

fn finite_nonnegative_sample(value: f32) -> f32 {
  let finite = value == value && abs(value) <= HALF_FLOAT_MAX;
  return select(0.0, max(value, 0.0), finite);
}

fn finite_signed_sample(value: f32) -> f32 {
  let finite = value == value && abs(value) <= HALF_FLOAT_MAX;
  return select(0.0, value, finite);
}

fn finite_nonnegative_sample3(value: vec3<f32>) -> vec3<f32> {
  let non_nan = select(vec3<f32>(0.0), value, value == value);
  let finite = abs(non_nan) <= vec3<f32>(HALF_FLOAT_MAX);
  return select(
    vec3<f32>(0.0),
    max(non_nan, vec3<f32>(0.0)),
    finite
  );
}

struct VertexOutput {
  @builtin(position) position: vec4<f32>,
};

@vertex
fn vertex_main(@builtin(vertex_index) vertex_index: u32) -> VertexOutput {
  var output: VertexOutput;
  let x = f32((vertex_index << 1u) & 2u);
  let y = f32(vertex_index & 2u);
  output.position = vec4<f32>(x * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0);
  return output;
}

fn unproject(ndc: vec3<f32>) -> vec3<f32> {
  let homogeneous = uniforms.inverse_view_projection * vec4<f32>(ndc, 1.0);
  let safe_w = select(-1.0e-8, 1.0e-8, homogeneous.w >= 0.0);
  return homogeneous.xyz / select(safe_w, homogeneous.w, abs(homogeneous.w) > 1.0e-8);
}

fn safe_inverse(value: vec3<f32>) -> vec3<f32> {
  let signs = select(vec3<f32>(-1.0), vec3<f32>(1.0), value >= vec3<f32>(0.0));
  return 1.0 / select(signs * vec3<f32>(1.0e-8), value, abs(value) > vec3<f32>(1.0e-8));
}

fn box_interval(origin: vec3<f32>, direction: vec3<f32>) -> vec2<f32> {
  let inverse_direction = safe_inverse(direction);
  let t0 = (uniforms.bounds_min_cell_edge.xyz - origin) * inverse_direction;
  let t1 = (uniforms.bounds_max_ambient.xyz - origin) * inverse_direction;
  let near_axis = min(t0, t1);
  let far_axis = max(t0, t1);
  return vec2<f32>(
    max(max(near_axis.x, near_axis.y), near_axis.z),
    min(min(far_axis.x, far_axis.y), far_axis.z)
  );
}

fn relative_henyey_greenstein(asymmetry: f32, cosine_angle: f32) -> f32 {
  let g = clamp(asymmetry, -0.95, 0.95);
  let denominator = max(1.0 + g * g - 2.0 * g * cosine_angle, 1.0e-5);
  return (1.0 - g * g) / pow(denominator, 1.5);
}

@fragment
fn fragment_main(input: VertexOutput) -> @location(0) vec4<f32> {
  let viewport = max(uniforms.viewport_depth_epsilon.xy, vec2<f32>(1.0));
  let ndc_xy = vec2<f32>(
    input.position.x * 2.0 / viewport.x - 1.0,
    1.0 - input.position.y * 2.0 / viewport.y
  );
  // The scene view-projection matrix is OpenGL-style. Surface shaders remap
  // clip z into WebGPU's [0, 1] depth range, so reverse that remap before
  // applying the original inverse matrix here.
  let near_world = unproject(vec3<f32>(ndc_xy, -1.0));
  let far_world = unproject(vec3<f32>(ndc_xy, 1.0));
  let ray_direction = normalize(far_world - near_world);
  let interval = box_interval(near_world, ray_direction);
  var ray_start = max(interval.x, 0.0);
  var ray_end = interval.y;
  if (!(ray_end > ray_start)) {
    discard;
  }

  let pixel = vec2<i32>(clamp(
    vec2<f32>(input.position.xy),
    vec2<f32>(0.0),
    viewport - vec2<f32>(1.0)
  ));
  let scene_depth = textureLoad(opaque_depth, pixel, 0);
  if (scene_depth < 1.0 - uniforms.viewport_depth_epsilon.z) {
    let scene_world = unproject(vec3<f32>(ndc_xy, scene_depth * 2.0 - 1.0));
    let scene_distance = dot(scene_world - near_world, ray_direction);
    ray_end = min(ray_end, scene_distance);
  }
  if (!(ray_end > ray_start)) {
    discard;
  }

  let requested_steps = clamp(
    u32(max(uniforms.camera_step_count.w, 1.0)),
    1u,
    128u
  );
  let step_length = (ray_end - ray_start) / f32(requested_steps);
  let cell_edge = max(uniforms.bounds_min_cell_edge.w, 1.0e-8);
  let light_direction = normalize(uniforms.light_direction_intensity.xyz);
  let view_direction = -ray_direction;
  var transmittance = 1.0;
  var radiance = vec3<f32>(0.0);
  for (var step_index = 0u; step_index < 128u; step_index += 1u) {
    if (step_index >= requested_steps || transmittance < 0.00390625) {
      break;
    }
    let distance = ray_start + (f32(step_index) + 0.5) * step_length;
    let world_position = near_world + ray_direction * distance;
    let uvw = clamp(
      (world_position - uniforms.bounds_min_cell_edge.xyz)
        / (uniforms.bounds_max_ambient.xyz - uniforms.bounds_min_cell_edge.xyz),
      vec3<f32>(0.0),
      vec3<f32>(1.0)
    );
    var sample_uvw = uvw;
    if (uniforms.motion_params.x > 0.0 && uniforms.motion_params.w > 0.0) {
      let local_velocity = sample_medium_velocity(uvw);
      let raw_disp = local_velocity * uniforms.motion_params.x;
      let disp_len = length(raw_disp);
      if (disp_len > 1.0e-9) {
        let max_disp = cell_edge * 1.5;
        let adv_disp = raw_disp * (max_disp / (max_disp + disp_len));
        sample_uvw = clamp(
          (world_position - adv_disp - uniforms.bounds_min_cell_edge.xyz)
            / (uniforms.bounds_max_ambient.xyz - uniforms.bounds_min_cell_edge.xyz),
          vec3<f32>(0.0),
          vec3<f32>(1.0)
        );
      }
    }
    let optical = textureSampleLevel(optical_volume, volume_sampler, sample_uvw, 0.0);
    let scattering_color_depth = textureSampleLevel(
      scattering_volume,
      volume_sampler,
      sample_uvw,
      0.0
    ).rgb;
    let distance_scale = step_length / cell_edge;
    let cell_scattering_depth = finite_nonnegative_sample(optical.x);
    let scattering_depth = cell_scattering_depth * distance_scale;
    let absorption_depth = finite_nonnegative_sample(optical.y) * distance_scale;
    let extinction_depth = scattering_depth + absorption_depth;
    if (extinction_depth <= 1.0e-7) {
      continue;
    }
    let segment_transmission = exp(-extinction_depth);
    let segment_opacity = 1.0 - segment_transmission;
    let albedo = scattering_depth / extinction_depth;
    let raw_asymmetry = finite_signed_sample(optical.z)
      / max(cell_scattering_depth, 1.0e-8);
    let defensive_asymmetry = select(
      0.0,
      raw_asymmetry,
      raw_asymmetry == raw_asymmetry && abs(raw_asymmetry) <= HALF_FLOAT_MAX
    );
    let asymmetry = clamp(
      defensive_asymmetry,
      -0.95,
      0.95
    );
    let cos_theta = dot(-light_direction, view_direction);
    let forward_phase = relative_henyey_greenstein(
      asymmetry,
      // light_direction points from the sample toward the light; photons
      // arrive along its negative, which is the propagation direction used
      // by the physical asymmetry convention.
      cos_theta
    );
    let backward_phase = relative_henyey_greenstein(-0.35 * asymmetry, cos_theta);
    let phase = 0.70 * forward_phase + 0.30 * backward_phase + 0.55 * albedo * albedo;
    let scattering_color = finite_nonnegative_sample3(scattering_color_depth)
      / max(cell_scattering_depth, 1.0e-8);
    let source = max(scattering_color, vec3<f32>(0.0))
      * albedo
      * (uniforms.bounds_max_ambient.w
        + uniforms.light_direction_intensity.w * phase);
    radiance += transmittance * segment_opacity * source;
    transmittance *= segment_transmission;
  }
  let alpha = clamp(1.0 - transmittance, 0.0, 1.0);
  if (alpha <= 1.0e-6) {
    discard;
  }
  return vec4<f32>(max(radiance, vec3<f32>(0.0)), alpha);
}
`;function U(e){return typeof e==`object`&&!!e||typeof e==`function`}function W(e,t=null){let n=Number(e);return Number.isFinite(n)?n:t}function G(e,t){if(!(Array.isArray(e)||ArrayBuffer.isView(e))||e.length!==t)return null;let n=Array.from(e,Number);return n.every(Number.isFinite)?n:null}function We(e,t,n){let r=G(e,n),i=G(t,n);return!!(r&&i&&r.every((e,t)=>e===i[t]))}function Ge(t){return Array.isArray(t)&&t.length===e.length&&t.every((t,n)=>t===e[n])}function K(e){let t=Number(e?.descriptor?.surfaceIndex);if(Number.isSafeInteger(t)&&t>=0)return t;let n=Number(e?.metadata?.index);return Number.isSafeInteger(n)&&n>=0?n:null}function q(e){return Object.freeze(Array.isArray(e)?e.map(K).filter(e=>e!=null):[])}function Ke(e){let t=e?.metadata;return!!(U(t)&&Number.isSafeInteger(Number(t.opticalStateId))&&Number(t.opticalStateId)===0)}function qe(e,t=[],n={}){return Object.freeze({schema:M,ok:!1,status:F.blocked,reason:e,routeCount:0,collectiveSurfaceCount:t.length,consumedSurfaceIndices:q(t),readback:!1,fullReadback:!1,...n})}function Je(){return Object.freeze({schema:M,ok:!0,status:F.empty,reason:null,routeCount:0,collectiveSurfaceCount:0,consumedSurfaceIndices:Object.freeze([]),readback:!1,fullReadback:!1})}function Ye(e,t){return!!(U(e)&&U(t)&&[`index`,`resolution`,`fieldOffset`,`fieldCellCount`,`opticalStateId`,`collectiveOpticalRoute`,`collectiveOpticalRouteSchema`,`collectiveOpticalRouteKey`,`collectiveOpticalRouteId`,`opticalResponseAuthorityFlag`,`opticalResponseReady`,`opticalVisibilityFlag`,`opticalBlockedFlag`].every(n=>e[n]===t[n])&&We(e.colorLinear,t.colorLinear,3)&&(e.opticalScatteringSourceLinear==null?t.opticalScatteringSourceLinear==null:We(e.opticalScatteringSourceLinear,t.opticalScatteringSourceLinear,3)))}function Xe(e){let t=G(e?.opticalScatteringSourceLinear,3),n=G(e?.colorLinear,3),r=t||n;return!r||r.some(e=>e<0)?null:r.map(e=>Math.min(e,1))}function Ze(t,n){if(!U(t))return`participating medium requires a GPUDevice`;if(!U(n)||n.schema!==`peercompute.ulg.sph-gpu-render-field.v1`)return`participating medium requires the exact ULG render-field schema`;if(n.backend!==`webgpu`)return`participating medium requires a WebGPU render field`;if(n.fieldRowsBufferRetained!==!0||!U(n.fieldRowsBuffer))return`participating medium requires a retained render-field GPU buffer`;if(!ie(n.fieldRowsBuffer,t))return`participating medium rejects a cross-device render-field buffer`;if(n.rowStrideFloats!==e.length)return`participating medium requires the exact render-field cell stride`;if(!Ge(n.rowLayout))return`participating medium requires the exact render-field row layout`;let r=Number(n.fieldRowsBufferByteLength),i=Number(n.fieldRowsBuffer.size),a=Number(n.totalFieldCells)*e.length*Float32Array.BYTES_PER_ELEMENT;return!Number.isSafeInteger(Number(n.totalFieldCells))||Number(n.totalFieldCells)<=0||!Number.isSafeInteger(r)||r!==a||!Number.isSafeInteger(i)||i<r?`participating medium rejects inconsistent render-field buffer bounds`:n.surfaceTable?.schema!==`peercompute.ulg.sph-gpu-render-field.v1`||!Array.isArray(n.surfaceTable.metadata)||n.surfaceTable.metadata.length!==n.surfaceTable.surfaceCount?`participating medium requires the exact render-field surface table`:null}function Qe({device:t,renderField:n,volumeDescriptor:r,metadata:i,sourceMetadata:a}){if(!U(r)||r.schema!==`peercompute.ulg.sph-webgpu-marching-cubes-buffer-volume-descriptor.v0`||r.ok!==!0||r.status!==`ulg-render-field-buffer-volume-descriptor-ready`||r.device!==t||r.scalarBuffer!==n.fieldRowsBuffer||r.storageBuffer!==n.fieldRowsBuffer||r.buffer!==n.fieldRowsBuffer||r.sameDeviceStatus===`cross-device-resource`)return`participating medium rejected an unauthenticated field-volume descriptor`;let o=Number(r.surfaceIndex),s=Number(a?.resolution),c=Number(a?.fieldOffset),l=Number(a?.fieldCellCount);return!Number.isSafeInteger(o)||o<0||a!==n.surfaceTable.metadata[o]||!Ye(i,a)||!Number.isSafeInteger(s)||s<2||!Number.isSafeInteger(c)||c<0||l!==s**3||r.fieldOffset!==c||r.fieldCellCount!==l||r.scalarOffset!==c*e.length||r.scalarOffsetBytes!==r.scalarOffset*Float32Array.BYTES_PER_ELEMENT||r.cellRowStrideFloats!==e.length||!We(r.dims,[s,s,s],3)?`participating medium rejected inconsistent field-volume bounds`:r.positionTransform?.enabled!==!0||r.positionTransformStatus!==`ulg-render-field-grid-to-world-transform-ready`||!We(r.positionTransformOriginM,r.positionTransform.originM,3)||!(Number(r.positionTransformScaleM)>0)||r.positionTransformScaleM!==r.positionTransform.scaleM?`participating medium requires an authenticated grid-to-world transform`:n.schroederSpatialSourceFamily&&!O(r,{device:t,sourceFamily:n.schroederSpatialSourceFamily})?`participating medium rejected stale successor field lineage`:null}function J(e){let t=Number(e?.opticalStateId);return!!(Object.isFrozen(e)&&e.collectiveOpticalRoute===!0&&e.collectiveOpticalRouteSchema===`peercompute.ulg.sph-collective-dispersed-medium-optical-route.v0`&&typeof e.collectiveOpticalRouteKey==`string`&&e.collectiveOpticalRouteKey.length>0&&Number.isSafeInteger(t)&&t>0&&Number(e.collectiveOpticalRouteId)===t&&e.opticalResponseAuthorityFlag===1&&e.opticalResponseReady===!0&&e.opticalVisibilityFlag===1&&e.opticalBlockedFlag===0&&Xe(e))}function Y(e){return Object.freeze({surfaceIndex:e.surfaceIndex,scalarBuffer:e.scalarBuffer,fieldOffset:e.fieldOffset,fieldCellCount:e.fieldCellCount,scalarOffset:e.scalarOffset,scalarOffsetBytes:e.scalarOffsetBytes,cellRowStrideFloats:e.cellRowStrideFloats,positionTransform:e.positionTransform,positionTransformStatus:e.positionTransformStatus,positionTransformScaleM:e.positionTransformScaleM,positionTransformGridBias:e.positionTransformGridBias,positionTransformOriginM:Object.freeze([...e.positionTransformOriginM]),dims:Object.freeze([...e.dims])})}function $e(e,t){return!!(e.surfaceIndex===t.surfaceIndex&&e.scalarBuffer===t.scalarBuffer&&e.fieldOffset===t.fieldOffset&&e.fieldCellCount===t.fieldCellCount&&e.scalarOffset===t.scalarOffset&&e.scalarOffsetBytes===t.scalarOffsetBytes&&e.cellRowStrideFloats===t.cellRowStrideFloats&&e.positionTransform===t.positionTransform&&e.positionTransformStatus===t.positionTransformStatus&&e.positionTransformScaleM===t.positionTransformScaleM&&e.positionTransformGridBias===t.positionTransformGridBias&&We(e.positionTransformOriginM,t.positionTransformOriginM,3)&&We(e.dims,t.dims,3))}function et({device:n=null,renderField:r=null,surfaceDescriptors:i=[]}={}){if(!Array.isArray(i))return qe(`participating medium surfaceDescriptors must be an array`);if(i.length===0)return Je();let a=i.filter(e=>!Ke(e));if(a.length===0)return Je();let o=Ze(n,r);if(o)return qe(o,a);let s=[...a].sort((e,t)=>K(e)-K(t)),c=new Set,l=new Set,u=new ArrayBuffer(s.length*Ne),d=new Uint32Array(u),f=new Float32Array(u),p=[],m=null,h=null,g=null,_=null;for(let e=0;e<s.length;e+=1){let t=s[e],i=t?.descriptor??null,o=t?.metadata??null,u=K(t),v=Number.isSafeInteger(u)?r.surfaceTable.metadata[u]:null;if(!J(o))return qe(`participating medium rejected a blocked or noncanonical collective route`,a,{blockedSurfaceIndex:u});let y=Qe({device:n,renderField:r,volumeDescriptor:i,metadata:o,sourceMetadata:v});if(y)return qe(y,a,{blockedSurfaceIndex:u});let b=Number(o.opticalStateId);if(c.has(b)||l.has(u))return qe(`participating medium rejects duplicate route or surface identity`,a,{blockedSurfaceIndex:u});c.add(b),l.add(u);let x=Number(v.resolution),S=Number(i.positionTransformScaleM),C=Number(i.positionTransformGridBias),w=G(i.positionTransformOriginM,3);if(e===0)m=x,h=S,g=C,_=w;else if(x!==m||S!==h||C!==g||!We(w,_,3))return qe(`participating medium requires one exact shared grid transform`,a,{blockedSurfaceIndex:u});let T=Xe(o),E=e*8;d[E]=Number(v.fieldOffset),d[E+1]=x,d[E+2]=b,d[E+3]=u,f[E+4]=T[0],f[E+5]=T[1],f[E+6]=T[2],f[E+7]=1,p.push(Object.freeze({surfaceIndex:u,opticalStateId:b,fieldOffset:Number(v.fieldOffset),resolution:x,scatteringColorLinear:Object.freeze([...T]),volumeDescriptor:i,volumeDescriptorSnapshot:Y(i),metadata:o,sourceMetadata:v}))}let v=Number(n.limits?.maxTextureDimension3D);if(Number.isFinite(v)&&m>v)return qe(`participating medium grid exceeds maxTextureDimension3D`,a);let y=_.map(e=>e-.5*h),b=_.map(e=>e+(m-.5)*h),x={schema:M,ok:!0,status:F.ready,reason:null,sourceRenderFieldSchema:r.schema,sourceRenderFieldBackend:r.backend,routeCount:p.length,collectiveSurfaceCount:p.length,consumedSurfaceIndices:Object.freeze(p.map(e=>e.surfaceIndex)),opticalStateIds:Object.freeze(p.map(e=>e.opticalStateId)),resolution:m,dims:Object.freeze([m,m,m]),cellEdgeM:h,fieldMinM:Object.freeze(y),fieldMaxM:Object.freeze(b),fieldRowsBuffer:r.fieldRowsBuffer,fieldRowsBufferByteLength:r.fieldRowsBufferByteLength,fieldCellRowStrideFloats:e.length,temperatureLaneIndex:t.temperatureK,scatteringOpticalDepthLaneIndex:t.scatteringOpticalDepth,absorptionOpticalDepthLaneIndex:t.absorptionOpticalDepth,scatteringAsymmetryOpticalDepthLaneIndex:t.scatteringAsymmetryOpticalDepth,aggregateTextureCount:2,textureFormat:I,storageComponentMax:L,readback:!1,fullReadback:!1,activityMode:`gpu-indirect-not-read-back`,sourceReleaseBoundary:`after-containing-command-buffer-submit`};return Be.set(x,{active:!0,device:n,renderField:r,surfaceTable:r.surfaceTable,surfaceMetadataArray:r.surfaceTable.metadata,fieldRowsBuffer:r.fieldRowsBuffer,routeRowsBytes:new Uint8Array(u),routes:p,resolution:m,cellEdgeM:h,fieldMinM:y,fieldMaxM:b}),Object.freeze(x)}function X(e,t){if(typeof e?.[t]!=`function`)throw TypeError(`participating medium requires device.${t}()`)}function tt(e,t,n,r){return typeof e[t]==`function`?Promise.resolve(e[t](r)):(X(e,n),Promise.resolve(e[n](r)))}function nt(e,{colorFormat:t=`rgba8unorm`,depthFormat:n=`depth24plus`,maxOpticalDepth:r=Fe,activityEpsilon:i=Ie}={}){for(let t of[`createBuffer`,`createTexture`,`createShaderModule`,`createBindGroup`,`createSampler`])X(e,t);if(X(e?.queue,`writeBuffer`),typeof t!=`string`||t.length===0)throw TypeError(`participating medium requires a color format`);if(typeof n!=`string`||n.length===0)throw TypeError(`participating medium requires a depth format`);let a=W(r),o=W(i);if(!(a>0)||!(o>=0))throw RangeError(`participating medium optical limits must be finite and nonnegative`);let s=Math.min(a,L),c=e.createShaderModule({label:`ulg-sph-participating-medium-pack-wgsl`,code:He}),l=e.createShaderModule({label:`ulg-sph-participating-medium-render-wgsl`,code:Ue}),u=tt(e,`createComputePipelineAsync`,`createComputePipeline`,{label:`ulg-sph-participating-medium-pack`,layout:`auto`,compute:{module:c,entryPoint:`pack_main`}}),d=tt(e,`createRenderPipelineAsync`,`createRenderPipeline`,{label:`ulg-sph-participating-medium-render`,layout:`auto`,vertex:{module:l,entryPoint:`vertex_main`},fragment:{module:l,entryPoint:`fragment_main`,targets:[{format:t,blend:{color:{operation:`add`,srcFactor:`one`,dstFactor:`one-minus-src-alpha`},alpha:{operation:`add`,srcFactor:`one`,dstFactor:`one-minus-src-alpha`}},writeMask:15}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),f={active:!0,device:e,colorFormat:t,depthFormat:n,maxOpticalDepth:s,activityEpsilon:o,packPipelinePromise:u,renderPipelinePromise:d,sampler:e.createSampler({label:`ulg-sph-participating-medium-linear-sampler`,addressModeU:`clamp-to-edge`,addressModeV:`clamp-to-edge`,addressModeW:`clamp-to-edge`,magFilter:`linear`,minFilter:`linear`,mipmapFilter:`nearest`}),emptyMotionBuffer:e.createBuffer({label:`ulg-sph-participating-medium-empty-motion`,size:16,usage:R.STORAGE|R.COPY_DST}),frames:new Set},p={schema:N,status:`participating-medium-gpu-ready-pending-pipelines`,colorFormat:t,depthFormat:n,textureFormat:I,maxOpticalDepth:s,storageComponentMax:L,readback:!1,get destroyed(){return!f.active},ready:Promise.all([u,d]).then(()=>!0),destroy(){if(!f.active)return!1;f.active=!1;for(let e of[...f.frames])ut(e);return f.frames.clear(),at(f.emptyMotionBuffer),!0}};return H.set(p,f),Object.freeze(p)}function rt(e){let t=H.get(e);if(!t||!t.active)throw TypeError(`participating medium GPU runtime is missing or destroyed`);return t}function it(e,t){let n=Be.get(e);if(!n||!n.active||e.status!==F.ready)throw TypeError(`participating medium descriptor is missing, consumed, or blocked`);if(n.device!==t.device||e.fieldRowsBuffer!==n.fieldRowsBuffer)throw TypeError(`participating medium descriptor belongs to a different GPU runtime`);let r=Ze(t.device,n.renderField);if(r)throw TypeError(`participating medium render-field source failed revalidation: ${r}`);if(n.renderField.fieldRowsBuffer!==n.fieldRowsBuffer||n.renderField.fieldRowsBufferRetained!==!0||n.renderField.surfaceTable!==n.surfaceTable||n.surfaceTable.metadata!==n.surfaceMetadataArray||!ie(n.fieldRowsBuffer,t.device))throw TypeError(`participating medium render-field/table identity is stale or cross-device`);for(let e of n.routes){if(n.surfaceMetadataArray[e.surfaceIndex]!==e.sourceMetadata||!Ye(e.metadata,e.sourceMetadata)||!J(e.metadata)||!$e(e.volumeDescriptor,e.volumeDescriptorSnapshot))throw TypeError(`participating medium route authority changed after descriptor creation`);if(n.renderField.schroederSpatialSourceFamily&&!O(e.volumeDescriptor,{device:t.device,sourceFamily:n.renderField.schroederSpatialSourceFamily}))throw TypeError(`participating medium successor lineage expired before packing`)}return n}function at(e){try{d(e)}catch{}}function ot(e,t,n,r,i){let a={active:!0,runtime:e,runtimeRecord:t,descriptor:n,descriptorRecord:r,...i},o={schema:P,ok:!0,status:Me,resolution:n.resolution,dims:n.dims,routeCount:n.routeCount,collectiveSurfaceCount:n.collectiveSurfaceCount,consumedSurfaceIndices:n.consumedSurfaceIndices,opticalStateIds:n.opticalStateIds,opticalTexture:i.opticalTexture,scatteringTexture:i.scatteringTexture,drawIndirectBuffer:i.drawIndirectBuffer,drawIndirectOffsetBytes:0,drawCountMode:`gpu-indirect-not-read-back`,sourceBufferConsumptionEncoded:!0,sourceReleaseBoundary:n.sourceReleaseBoundary,readback:!1,fullReadback:!1,get destroyed(){return!a.active},destroy(){return ut(o)}};return a.frame=o,Ve.set(o,a),t.frames.add(o),Object.freeze(o)}async function st(t,n,r){let i=rt(t);if(!U(n)||typeof n.clearBuffer!=`function`||typeof n.beginComputePass!=`function`)throw TypeError(`participating medium pack requires a GPUCommandEncoder`);let a=it(r,i),o=await i.packPipelinePromise;rt(t),it(r,i);let s=a.resolution,c={size:{width:s,height:s,depthOrArrayLayers:s},dimension:`3d`,format:I,mipLevelCount:1,sampleCount:1,usage:z.STORAGE_BINDING|z.TEXTURE_BINDING},l=[];try{let u=i.device.createTexture({...c,label:`ulg-sph-participating-medium-optical-volume`});l.push(u);let d=i.device.createTexture({...c,label:`ulg-sph-participating-medium-scattering-volume`});l.push(d);let f=u.createView({dimension:`3d`}),p=d.createView({dimension:`3d`}),m=je(i.device,{bucketKey:`ulg-sph-participating-medium-route-rows`,label:`ulg-sph-participating-medium-route-rows`,size:a.routeRowsBytes.byteLength,usage:R.STORAGE|R.COPY_DST});l.push(m);let h=je(i.device,{bucketKey:`ulg-sph-participating-medium-pack-params`,label:`ulg-sph-participating-medium-pack-params`,size:B,usage:R.UNIFORM|R.COPY_DST});l.push(h);let _=je(i.device,{bucketKey:`ulg-sph-participating-medium-draw-indirect`,label:`ulg-sph-participating-medium-draw-indirect`,size:4*Uint32Array.BYTES_PER_ELEMENT,usage:R.STORAGE|R.INDIRECT|R.COPY_DST});l.push(_);let v=je(i.device,{bucketKey:`ulg-sph-participating-medium-render-uniforms`,label:`ulg-sph-participating-medium-render-uniforms`,size:Pe,usage:R.UNIFORM|R.COPY_DST});l.push(v);let b=new ArrayBuffer(B),x=new Uint32Array(b),S=new Float32Array(b);x[0]=s,x[1]=r.routeCount,x[2]=e.length/4,S[4]=i.maxOpticalDepth,S[5]=i.activityEpsilon,i.device.queue.writeBuffer(m,0,a.routeRowsBytes),i.device.queue.writeBuffer(h,0,new Uint8Array(b));let C=g(i.device,{label:`ulg-sph-participating-medium-pack-bind-group`,layout:y(o,0),entries:[{binding:0,resource:{buffer:a.fieldRowsBuffer}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:h}},{binding:3,resource:f},{binding:4,resource:p},{binding:5,resource:{buffer:_}}]});n.clearBuffer(_,0,4*Uint32Array.BYTES_PER_ELEMENT);let w=n.beginComputePass({label:`ulg-sph-participating-medium-pack-pass`});w.setPipeline(o),w.setBindGroup(0,C);let T=Math.ceil(s/4);return w.dispatchWorkgroups(T,T,T),w.end(),a.active=!1,ot(t,i,r,a,{opticalTexture:u,scatteringTexture:d,opticalTextureView:f,scatteringTextureView:p,routeRowsBuffer:m,packParamsBuffer:h,drawIndirectBuffer:_,renderUniformBuffer:v,packDispatch:Object.freeze([T,T,T])})}catch(e){a.active=!1;for(let e of l)at(e);throw e}}function ct(e,{inverseViewProjectionMatrix:t,cameraPositionM:n,viewportSize:r,lightDirection:i=[.38,.82,.42],lightIntensity:a=1,ambientIntensity:o=.18,stepCount:s=Le,depthEpsilon:c=1e-6,motionAgeS:l=0,motionRowCount:u=0}){let d=G(t,16),f=G(n,3),p=G(r,2),m=G(i,3),h=W(a),g=W(o),_=W(c);if(!d||!f||!p||p.some(e=>!(e>0))||!m||Math.hypot(...m)<=1e-12||!(h>=0)||!(g>=0)||!(_>=0))throw TypeError(`participating medium render uniforms are incomplete or non-finite`);let v=Math.max(Re,Math.min(ze,Math.round(W(s,Le)))),y=new Float32Array(V);y.set(d,0),y.set(f,16),y[19]=v,y.set(e.descriptorRecord.fieldMinM,20),y[23]=e.descriptorRecord.cellEdgeM,y.set(e.descriptorRecord.fieldMaxM,24),y[27]=g;let b=Math.hypot(...m);y[28]=m[0]/b,y[29]=m[1]/b,y[30]=m[2]/b,y[31]=h,y[32]=p[0],y[33]=p[1],y[34]=_;let x=Number.isFinite(Number(l))&&Number(l)>0?Number(l):0,S=Number.isSafeInteger(Number(u))&&Number(u)>0?Number(u):0;return y[36]=S>0?x:0,y[37]=e.descriptor.routeCount||0,y[38]=e.descriptor.resolution||0,y[39]=S,e.runtimeRecord.device.queue.writeBuffer(e.renderUniformBuffer,0,y),Object.freeze({stepCount:v,viewportSize:Object.freeze([...p]),readback:!1})}async function lt(e,t,{packedFrame:n=null,inverseViewProjectionMatrix:r=null,cameraPositionM:i=null,viewportSize:a=null,depthTextureView:o=null,lightDirection:s=[.38,.82,.42],lightIntensity:c=1,ambientIntensity:l=.18,stepCount:u=Le,depthEpsilon:d=1e-6,motionField:f=null,motionAgeS:p=0,decoupledBurstBypass:m=!1}={}){let h=rt(e),g=Ve.get(n);if(!g||!g.active||g.runtime!==e||!U(t)||typeof t.setPipeline!=`function`||typeof t.setBindGroup!=`function`||typeof t.drawIndirect!=`function`||!U(o))throw TypeError(`participating medium render requires a live packed frame, pass, and depth view`);let _=await h.renderPipelinePromise;if(rt(e),!g.active)throw TypeError(`participating medium packed frame was destroyed before rendering`);let v=f?.buffer&&f?.destroyed!==!0?f.buffer:h.emptyMotionBuffer,b=v===h.emptyMotionBuffer?0:Math.max(0,Math.floor(Number(f?.rowCount)||0)),x=globalThis.__ulgDecoupledPresentationBypassBurst;m&&(globalThis.__ulgDecoupledPresentationBypassBurst=!0);let S;try{S=ct(g,{inverseViewProjectionMatrix:r,cameraPositionM:i,viewportSize:a,lightDirection:s,lightIntensity:c,ambientIntensity:l,stepCount:u,depthEpsilon:d,motionAgeS:p,motionRowCount:b})}finally{m&&(globalThis.__ulgDecoupledPresentationBypassBurst=x)}let C=g.cachedRenderBindGroup;return(!C||g.cachedRenderDepthView!==o||g.cachedRenderMotionBuffer!==v)&&(C=h.device.createBindGroup({label:`ulg-sph-participating-medium-render-bind-group`,layout:y(_,0),entries:[{binding:0,resource:{buffer:g.renderUniformBuffer}},{binding:1,resource:g.opticalTextureView},{binding:2,resource:g.scatteringTextureView},{binding:3,resource:h.sampler},{binding:4,resource:o},{binding:5,resource:{buffer:v}},{binding:6,resource:{buffer:g.routeRowsBuffer}}]}),g.cachedRenderBindGroup=C,g.cachedRenderDepthView=o,g.cachedRenderMotionBuffer=v),t.setPipeline(_),t.setBindGroup(0,C),t.drawIndirect(g.drawIndirectBuffer,0),Object.freeze({status:`participating-medium-render-encoded`,routeCount:n.routeCount,consumedSurfaceIndices:n.consumedSurfaceIndices,drawCountMode:n.drawCountMode,readback:!1,...S})}function ut(e){let t=Ve.get(e);if(!t||!t.active)return!1;t.active=!1,t.runtimeRecord.frames.delete(e);for(let e of[t.opticalTexture,t.scatteringTexture,t.routeRowsBuffer,t.packParamsBuffer,t.drawIndirectBuffer,t.renderUniformBuffer])at(e);return!0}var dt=`peercompute.ulg.worker-offscreen-resident-isosurface-presentation.v0`,ft=`peercompute.ulg.worker-offscreen-resident-isosurface-request.v0`,pt=`worker-offscreen-resident-isosurface-presentation-enqueued`,mt=`worker-offscreen-resident-isosurface-presentation-rendered`,ht=`worker-offscreen-resident-isosurface-presentation-failed`,gt=`worker-offscreen-resident-isosurface-presentation-superseded`,_t=`worker-owned-true-isosurface`,vt=`peercompute.ulg.worker-offscreen-resident-isosurface-presentation-frame.v0`,yt=`peercompute.ulg.sph-gpu-render-field.v1`,bt=1e3/60;function xt(e){let t=new Float32Array(16);for(let n=0;n<16;n+=1)t[n]=Number(e[n])||0;for(let e=0;e<4;e+=1){let n=e*4;t[n+2]=.5*t[n+2]+.5*t[n+3]}return t}var St=`no-full-readback`,Ct=`gpu-conservative-no-readback`,wt=`depth24plus`,Tt=`peercompute.ulg.worker-participating-medium-presentation.v0`,Et=`not-requested`,Dt=F.ready,Ot=F.empty,kt=F.blocked,At=Object.freeze([`ordered-isosurface-and-overlay`]),jt=Object.freeze([`opaque-isosurface`,`depth-clipped-participating-medium`,`transparent-isosurface-and-overlay`]),Mt=4,Nt=8,Pt=64,Ft=128,It=class extends Error{};`${k}`;function Z(){return globalThis.performance?.now?.()??Date.now()}function Lt(e,t){return globalThis.GPUBufferUsage?.[e]??t}function Q(e){return!!(e&&typeof e==`object`&&(e.constructor?.name===`GPUBuffer`||typeof e.mapAsync==`function`||typeof e.getMappedRange==`function`))}function Rt({device:e,retained:t}={}){let n=t?.residentProductMass??null;if(!n)return Object.freeze({productEventBuffer:null,productEventSource:null,productEventCount:0,productEventLiveCountDescriptor:null});let r=n.productEventBuffer??null,i=Number(n.productEventRowCount),a=Number(n.productEventRowCapacity??n.productEventRowCount);if(!(r||n.productEventLiveCountAuthority||me(n)||Number.isFinite(i)&&i>0||Number.isFinite(a)&&a>0))return Object.freeze({productEventBuffer:null,productEventSource:null,productEventCount:0,productEventLiveCountDescriptor:null});let o=r?ge(n,e):null,s=o?.expectedRowCapacity??0,c=s*D*Float32Array.BYTES_PER_ELEMENT;if(n.productEventBufferRetained!==!0||!r||!o||!he(o,{handle:n,device:e})||o.hostObserved!==!1||!Number.isSafeInteger(s)||s<=0||o.rowCapacity!==s||o.expectedRowStrideVec4!==D/4||o.rowStrideFloats!==D||!Number.isSafeInteger(i)||i!==s||!Number.isSafeInteger(a)||a!==s||!(Number(r.size)>=c))throw TypeError(`worker-owned isosurface requires an exact retained product-event buffer and authenticated GPU live-count capacity`);return Object.freeze({productEventBuffer:r,productEventSource:n,productEventCount:s,productEventLiveCountDescriptor:o})}function zt(e){if(!e)return null;if(!Object.hasOwn(e,`__ulgActiveBorrowCount`))throw TypeError(`worker-owned isosurface requires a borrowable retained product-event source`);let t=Math.max(0,Math.floor(Number(e.__ulgActiveBorrowCount)||0));if(e.__ulgActiveBorrowCount=t+1,Number(e.__ulgActiveBorrowCount)!==t+1)throw TypeError(`worker-owned isosurface could not pin its retained product-event source`);let n=!1;return()=>n?!1:(n=!0,e.__ulgActiveBorrowCount=Math.max(0,(Number(e.__ulgActiveBorrowCount)||0)-1),!0)}function Bt(e,t){if(!i(t))return null;let n=t?.dispersedMediumOptics??null,r=Number(t?.particleCount),a=Number(n?.rowCount),o=Number(n?.rowStrideFloats),s=Number(n?.bufferByteLength),c=a*o*Float32Array.BYTES_PER_ELEMENT;if(!n||n.ownsBuffer!==!0||n.destroyed===!0||t.ownsDispersedMediumOpticsBuffer!==!0||t.dispersedMediumOpticsAuthority!==n.authority||t.dispersedMediumOpticsBuffer!==n.buffer||t.dispersedMediumOpticsRowCount!==n.rowCount||t.dispersedMediumOpticsRowStrideFloats!==n.rowStrideFloats||t.dispersedMediumOpticsBufferByteLength!==n.bufferByteLength||!Number.isSafeInteger(r)||r<=0||n.particleCount!==r||!Number.isSafeInteger(a)||a!==r||!Number.isSafeInteger(o)||o<=0||!Number.isSafeInteger(s)||s<=0||s!==c||!Number.isSafeInteger(Number(n.buffer?.size))||Number(n.buffer?.size)!==s)throw TypeError(`worker-owned isosurface rejected torn dispersed-medium particle-upload aliases`);return Object.freeze({sidecar:n,release:l(e,n)})}function Vt(e){if(!e||typeof e!=`object`)throw TypeError(`worker-owned isosurface requires object surface metadata`);let t={...e};return(Array.isArray(e.boundsCenterM)||ArrayBuffer.isView(e.boundsCenterM))&&(t.boundsCenterM=Object.freeze(Array.from(e.boundsCenterM))),(Array.isArray(e.colorLinear)||ArrayBuffer.isView(e.colorLinear))&&(t.colorLinear=Object.freeze(Array.from(e.colorLinear))),(Array.isArray(e.opticalScatteringSourceLinear)||ArrayBuffer.isView(e.opticalScatteringSourceLinear))&&(t.opticalScatteringSourceLinear=Object.freeze(Array.from(e.opticalScatteringSourceLinear))),e.opticalState&&typeof e.opticalState==`object`&&(t.opticalState=Object.freeze({...e.opticalState})),Object.freeze(t)}function $(e,t){if(!(Array.isArray(e)||ArrayBuffer.isView(e))||e.length!==t)return null;let n=Array.from(e,Number);return n.every(Number.isFinite)?n:null}function Ht(e){let t=$(e,16);if(!t)return null;let n=Array.from({length:4},(e,n)=>Array.from({length:8},(e,r)=>r<4?t[r*4+n]:+(r-4===n)));for(let e=0;e<4;e+=1){let t=e;for(let r=e+1;r<4;r+=1)Math.abs(n[r][e])>Math.abs(n[t][e])&&(t=r);let r=n[t][e];if(!Number.isFinite(r)||Math.abs(r)<=1e-12)return null;t!==e&&([n[e],n[t]]=[n[t],n[e]]);for(let t=0;t<8;t+=1)n[e][t]/=r;for(let t=0;t<4;t+=1){if(t===e)continue;let r=n[t][e];if(r!==0)for(let i=0;i<8;i+=1)n[t][i]-=r*n[e][i]}}let r=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1){let i=n[e][t+4];if(!Number.isFinite(i))return null;r[t*4+e]=i}return r}function Ut(e){if(e?.collectiveOpticalRoute===!0||e?.collectiveOpticalRouteSchema!=null||e?.collectiveOpticalRouteKey!=null||e?.collectiveOpticalRouteId!=null)return!0;if(e?.opticalStateId==null)return!1;let t=Number(e?.opticalStateId);return!Number.isSafeInteger(t)||t!==0}function Wt(e){let t=e?.participatingMedium??null,n=t?.status??Et,r=n===Dt&&!!t?.packedFrame,i=Math.max(0,Number(t?.collectiveSurfaceCount)||0);return Object.freeze({schema:Tt,status:n,presentationComposition:i>0?`marching-cubes-isosurfaces-plus-participating-medium`:`marching-cubes-isosurfaces`,marchingCubesSurfaceCount:e?.surfaces?.length??0,collectiveOpticalSurfaceCount:i,participatingMediumAggregateDrawCount:+!!r,collectiveOpticalShellFallbackCount:0,participatingMediumDepthClipped:r,participatingMediumPremultipliedAlpha:r,presentationPassOrder:e?.presentationPassOrder??(r?jt:At)})}function Gt(e){let t=Math.max(0,Number(e?.drawMotionAgeS)||0),n=Number(e?.motionPacing?.maxSimulationAgeS)||0;if(!(t>0)||!(n>0))return t;let r=n*.65;return r*(1-Math.exp(-t/r))}function Kt(e={},t={}){let n=t.metadata||{},r=t.translation?.positionTransform||t.descriptor?.positionTransform||{},i=new Float32Array(44),a=$(e.viewProjectionMatrix,16)||[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];i.set(a,0);let o=$(r.originM,3)||[0,0,0];i.set(o,16),i[19]=Number(r.scaleM)||1;let s=Number.isFinite(Number(r.gridBias))?Number(r.gridBias):-.5;i[20]=s,i[21]=s,i[22]=s;let c=Math.max(0,Number(n.transparencyClassId)||0),l=Math.max(0,Number(n.phaseId)||0),u=Number(n.opticalResponseAuthorityFlag)>0,d=c>.5&&c<1.5||l>2.5&&l<3.5,f=Number(n.opticalEffectiveOpacity);i[23]=u&&d?Math.min(1,Math.max(0,Number.isFinite(f)?f:0)):1;let p=$(n.colorLinear,3)||[.72,.82,.94];i.set(p,24);let m=Number(n.opticalRoughness);if(i[27]=Number.isFinite(m)?Math.min(1,Math.max(.05,m)):c>0?.12:.42,i.set($(e.cameraPositionM,3)||[0,0,0],28),i[31]=Math.max(0,Number(n.emissiveTemperatureK)||0),i[32]=c,i[33]=l,i[34]=Number(n.depthWriteFlag)===0?0:1,i[35]=+!!u,e.motionField?.buffer){let n=new Uint32Array(i.buffer);n[36]=t.descriptor?.fieldOffset??0,n[37]=t.metadata?.resolution??0,n[38]=e.motionField.rowCount,i[40]=Gt(e),i[41]=Math.abs(i[19])}return i}function qt(e=[]){let t=(Array.isArray(e)?e:[]).map(e=>e?.metadata??e).filter(Boolean).filter(e=>{let t=Number(e.transparencyClassId)||0,n=Number(e.phaseId)||0;return t>.5&&t<1.5||n>2.5&&n<3.5}),n=t.filter(e=>Number(e.opticalResponseAuthorityFlag)>0),r=n.filter(e=>Number(e.opticalEffectiveOpacity)>0);return Object.freeze({schema:`peercompute.ulg.worker-isosurface-optical-presentation.v0`,status:t.length===0?`no-gas-surfaces`:n.length===t.length?`all-gas-surfaces-closure-governed`:`gas-surface-optical-authority-incomplete`,gasSurfaceCount:t.length,closureGovernedGasSurfaceCount:n.length,visibleClosureGasSurfaceCount:r.length,opticallyThinHiddenGasSurfaceCount:n.length-r.length,allGasSurfacesClosureGoverned:t.length>0&&n.length===t.length,heuristicGasOpacityUsed:t.length>n.length,opticalProvenanceSources:[...new Set(n.map(e=>e.opticalProvenanceSource).filter(Boolean))].sort()})}function Jt(e){return{errorName:e instanceof Error?e.name:null,errorMessage:e instanceof Error?e.message:String(e),errorStack:e instanceof Error?String(e.stack||``).slice(0,2e3):null}}function Yt(e={}){return Object.freeze({schema:dt,presentationGeometry:_t,sameDevicePresentation:!0,gpuToCpuReadbackBytes:0,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,authoritativeStateMutation:!1,scientificValidation:!1,sphValidation:!1,fullPhysicsValidation:!1,...e})}function Xt({request:e=null,retained:t=null}={}){let n=e?.surfaceTable,r=$(e?.viewProjectionMatrix,16),i=$(e?.cameraPositionM,3),a=[],o=null;try{o=ce(e?.nativeSurfaceMaterial)}catch{a.push(`native-surface-material`)}return e?.schema!==`peercompute.ulg.worker-offscreen-resident-isosurface-request.v0`&&a.push(`request-schema`),e?.enabled!==!0&&a.push(`request-disabled`),(n?.schema!==yt||!(n?.records instanceof Float32Array)||!Array.isArray(n?.metadata)||n.metadata.length!==Number(n.surfaceCount)||n.surfaceCount<=0||n.totalFieldCells<=0)&&a.push(`surface-table`),r||a.push(`view-projection`),i||a.push(`camera-position`),Number.isFinite(Number(e?.fieldPadding))||a.push(`field-padding`),Number(e?.refEdgeM)>0||a.push(`reference-edge`),(t?.status!==`worker-retained-particle-state-ready`||t?.sameWorkerPrivateReferences!==!0||t?.postMessageTransportAllowed!==!1)&&a.push(`same-worker-retained-authority`),(!t?.sphParticleState||!t?.mlsMpmParticleState||!t?.sphParticleUpload||!t?.mlsMpmParticleUpload||!t?.successorSourceFamily&&t?.executionMode!==`tier0-fused-resident-sequence`)&&a.push(`retained-private-references`),(!Q(t?.sourceStateBuffer)||!Q(t?.sourceThermoBuffer)||!Q(t?.sourceMechanicsBuffer)||!Q(t?.sourceIdentityBuffer))&&a.push(`retained-gpu-buffers`),Object.freeze({ok:a.length===0,status:a.length===0?`worker-owned-isosurface-admission-ready`:`worker-owned-isosurface-admission-blocked`,reason:a.length===0?null:a.join(`,`),blockers:Object.freeze(a),surfaceCount:Math.max(0,Math.floor(Number(n?.surfaceCount)||0)),totalFieldCells:Math.max(0,Math.floor(Number(n?.totalFieldCells)||0)),particleCount:Math.max(0,Math.floor(Number(t?.particleCount)||0)),viewProjectionMatrix:r,cameraPositionM:i,nativeSurfaceMaterial:o})}function Zt(e={}){return[e.surfaceIndex??0,e.surfaceKey??``,...e.dims||[],...e.scalarStrides||[],e.scalarOffset??0,e.scalarBufferByteLength??0,e.normalSign??-1,e.scalarType??`f32`].join(`|`)}function Qt(e){return x({device:e.device,scalarBuffer:e.scalarBuffer,dims:e.dims,scalarStrides:e.scalarStrides,scalarOffset:e.scalarOffset,bufferByteLength:e.scalarBufferByteLength,scalarType:e.scalarType||`f32`,normalSign:e.normalSign,label:e.label||`ulg-worker-isosurface-${e.surfaceKey||e.surfaceIndex||0}`,source:e.source||`ulg-render-field-density-storage-buffer`})}function $t(e){return e?.extensionExecution||null}function en(e,t){try{e?.releaseTemperatureRows?.()}catch{}try{e?.translation?.destroyExtensionSurfaceBuffers?.({force:!0,releaseLeases:!0,reason:t})}catch{}try{e?.rawExecution?.result?.release?.()}catch{}try{d(e?.uniformBuffer)}catch{}}function tn({device:e,context:t,format:i,depthFormat:l=wt,getDepthView:d,getDepthTexture:m=null,getViewportSize:g=null,drawOverlay:v=null,onTerminal:y=null,onFrameSubmitted:x=null,waitForPresentationOpportunity:D=null,getFramebufferEpoch:O=null,nextPresentationQueueCompletionSerial:ie=null,temporalNowMs:k=Z,presentationPauseClock:ce=Se(),captureRenderRows:pe=b,buildRenderField:me=C,buildPresentationFrame:he=null,createNativeSurfaceMaterial:ge=oe,createParticipatingMediumDescriptor:Te=et,createParticipatingMediumGpu:De=nt,encodeParticipatingMediumPack:Oe=st,encodeParticipatingMediumRender:ke=lt,destroyParticipatingMediumPackedFrame:je=ut}={}){if(!e?.createBuffer||!e?.queue?.submit)throw TypeError(`worker-owned isosurface presenter requires a WebGPU device`);if(!t?.getCurrentTexture||!i)throw TypeError(`worker-owned isosurface presenter requires a configured WebGPU canvas context`);if(typeof d!=`function`)throw TypeError(`worker-owned isosurface presenter requires a depth-view provider`);if(typeof O!=`function`)throw TypeError(`worker-owned isosurface presenter requires a framebuffer-epoch provider`);let M=!1,N=0,P=0,F=!1,Me=null,I=null,L=null,R=null,z=null,Ne=0,B=!0,V=0,Pe=new AbortController,Fe=null,Ie=null,Le=null,Re=null,ze=null,Be=0,H=0,Ve=null,He=null,Ue=null,U=Promise.resolve(),W=null,G=null,We=()=>{W?.abort(),G?.abort()},Ge=null,K=null,q=0,Ke=null,qe=new Set,Je=null,Ye=0,Xe=null,Ze=!1,Qe=0,J=0,Y=0,$e=0,X=0,tt=null,rt=null,it=null,at=null,ot=new Set,ct=(e=!1)=>{if(ot.size!==0){for(let t of[...ot])if(e||J>=t.targetSerial){ot.delete(t);try{t.wake(J)}catch{}}}},ft=async(e=50)=>{let t=at;return t?(await Promise.race([t,new Promise(t=>globalThis.setTimeout(t,e))]),!0):!1},_t=async({afterSerial:t=J,timeoutMs:n=14,force:r=!1}={})=>{let i=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,a=()=>!!(i&&!M&&B&&R?.motionField?.buffer&&R?.motionPacing&&R.invalidationEpoch===P&&(R.lastDisplayedMotionAgeS||0)<R.motionPacing.maxSimulationAgeS);if(!a())return J;let o=await ft(18);if(o&&!a())return J;let s=!r&&(Y>=7||o&&Y>=5),c=r?Y>=22?2:1:Y<5?0:s?Math.min(2,Math.max(1,Math.ceil((Y-5)/10))):1,l=(s||r?Math.max(t,J):t)+c;if(c<=0||J>=l)return J;let u=Math.max(Number(n)||12,Math.min(24,12+c*6)),d=Math.max(4,Math.min(24,u));return new Promise(e=>{let t=!1,n=null,r={targetSerial:l,wake:()=>{t||(t=!0,ot.delete(r),n!=null&&globalThis.clearTimeout(n),e(J))}};ot.add(r),n=globalThis.setTimeout(r.wake,d)})},yt=new Map,bt=(e,t,n={})=>{try{y?.(Yt({status:t,requestGeneration:e.generation,sourceCapturedBeforePhysicsContinuation:!0,...e.receiptFields,...n,updatedAtMs:Z()}))}catch{}},Tt=(t,n)=>{if(!t)return;let r=()=>{try{t.destroyRenderRowsBuffer?.({reason:n})}catch{try{t.destroyRenderRowsBuffer?.()}catch{}}};try{f(e,r)}catch{r()}},Et=e=>!e||e.productEventSourceBorrowReleased?!1:(e.productEventSourceBorrowReleased=!0,e.releaseProductEventSourceBorrow?.()===!0),At=e=>!e||e.dispersedMediumSourceBorrowReleased?!1:(e.dispersedMediumSourceBorrowReleased=!0,e.releaseDispersedMediumSourceBorrow?.()===!0),jt=e=>{if(!e?.ledgerParcelsBorrow)return;let t=e.ledgerParcelsBorrow;e.ledgerParcelsBorrow=null,t.release()},Q=(t,n)=>{if(!t)return;if(Re?.releaseFrame(t),t.motionField){let n=t.motionField;t.motionField=null,f(e,()=>n.destroy())}for(let e of t.surfaces||[])en(e,n);let r=t.participatingMedium;if(r?.packedFrame&&r.released!==!0){r.released=!0;try{je(r.packedFrame)}catch{}}},Kt=t=>{let n=z;z=null,n&&yn(()=>{f(e,()=>Q(n.frame,t))}).catch(()=>{})},tn=t=>{if(t)try{f(e,()=>t.destroy())}catch{t.destroy()}},nn=()=>(Xe||=De(e,{colorFormat:i,depthFormat:l}),Xe),rn=()=>(Re||=ge({device:e,format:i,depthFormat:l,onAppearanceReady(){M||zn({reason:`worker-native-appearance-ready`}).catch(()=>{})}}),Re),an=async e=>{if(!(!e||e.released)){e.released=!0;try{await e.wrapper?.adapter?.release?.({destroyDevice:!1})}catch{}}},on=async()=>{let e=[...yt.values()];yt.clear(),await Promise.all(e.map(an))},sn=async t=>Je&&Ye>=t?Je:(await on(),Je?.destroy?.(),Ye=Math.max(4,Math.ceil(t)),Je=e.createBuffer({label:`ulg-worker-owned-isosurface-render-field`,size:Ye,usage:Lt(`STORAGE`,Ft)|Lt(`COPY_SRC`,Mt)|Lt(`COPY_DST`,Nt)}),Je),cn=async t=>{let n=Zt(t),r=yt.get(n);if(r&&!r.released&&r.scalarBuffer===t.scalarBuffer)return r;r&&await an(r);let i=Qt(t),a=T({device:e,volume:i,adapterId:`webgpu-marching-cubes.buffer-volume.v0`,adapterFactory({device:e,volume:t}){return S({device:e,volume:t,adapterId:`webgpu-marching-cubes.buffer-volume.v0`})}}),o={signature:n,scalarBuffer:t.scalarBuffer,volume:i,wrapper:a,released:!1};return yt.set(n,o),o},ln=e=>[...e.surfaces||[]].sort((t,n)=>{let r=e=>e.translation?.surfaceDraw?.surfaces?.[0]||e.metadata||{},i=e=>Number.isFinite(Number(r(e).renderOrder))?Number(r(e).renderOrder):Number(r(e).transparencyClassId)||0,a=t=>{let n=$(r(t).boundsCenterM,3),i=$(e.cameraPositionM,3);return n&&i?n.reduce((e,t,n)=>e+(t-i[n])**2,0):0};return i(t)-i(n)||(fe(t)===`opaque`?a(t)-a(n):a(n)-a(t))}),un=null,dn=null,fn=Object.freeze({h2o:[.78,.9,.98],ice:[.78,.9,.98],fe:[.55,.56,.6]}),pn=(t,r)=>{if(r?.solidRigidIsosurfaceSplatted===!0)return!1;let a=r?.solidRigidFamily??n(e);return!a||a.destroyed||a.device!==e||!Array.isArray(r.viewProjectionMatrix)?!1:(un??=Ee(e,{colorFormat:i,depthFormat:l}),un.draw(t,a,{viewProjection:xt(r.viewProjectionMatrix),colorLinear:fn[String(a.materials?.[0]).toLowerCase()]??[.7,.7,.72]}),!0)},mn=(t,n)=>{let o=n?.deformableSolidFamily??r(e);if(!o||o.destroyed||o.device!==e||!Array.isArray(n.viewProjectionMatrix))return!1;dn??=a(e,{colorFormat:i,depthFormat:l});let s=xt(n.viewProjectionMatrix);for(let e of o.entries)dn.draw(t,e.stage,{viewProjection:s,colorLinear:fn[String(e.material).toLowerCase()]??[.76,.58,.36]});return!0},hn=async(n,{viewProjectionMatrix:a=n.viewProjectionMatrix,cameraPositionM:o=n.cameraPositionM,reason:s=`worker-owned-isosurface-frame`,allowLaggedGeneration:c=!1,requiresVisibleFrame:f=!1,requiresRecoverableFrame:h=!1,playbackRevision:_=null,motionOnly:y=!1,submissionBoundary:b=null,onSubmissionQueued:S=null,submissionDeadlineMs:C=null,expectedFramebufferEpoch:w=null,signal:T=null,motionAgeS:E=n.lastDisplayedMotionAgeS||0}={})=>{let ee=!1,te=()=>!!(!M&&T?.aborted!==!0&&(ee||C==null||Number.isFinite(C)&&k()<=C)&&(_==null||_===V)&&(!y||B)&&n?.invalidationEpoch===P&&(w==null||Number(O())===w)&&n.generation>=Be&&(!f||R===n)&&(!h||z?.frame===n)&&(N===n.generation||c===!0));if(!te())return!1;let ne=n.participatingMedium?.status===Dt?n.participatingMedium.packedFrame:null,re=ne?nn():null;if(await Promise.all([rn().ready,re?.ready]),!te())return!1;let oe=Fe||$(a,16),ce=Ie||$(o,3);oe&&(n.viewProjectionMatrix=[...oe]),ce&&(n.cameraPositionM=[...ce]);let A=rn(),pe=typeof g==`function`?null:t.getCurrentTexture(),me=$(typeof g==`function`?g():[pe?.width,pe?.height],2);if(!me||me.some(e=>!(e>0)))throw Error(`native material presentation requires a positive viewport`);let he;do if(he=Le,n.nativeSurfaceAppearance=he||n.request.nativeSurfaceMaterial,await A.prepare(n,me),!te())return!1;while(he!==Le);Fe&&(n.viewProjectionMatrix=[...Fe]),Ie&&(n.cameraPositionM=[...Ie]);let ge=Ht(n.viewProjectionMatrix);if(!ge)throw Error(`native material requires an invertible camera`);E=Math.max(E,n.lastDisplayedMotionAgeS||0),n.drawMotionAgeS=E;let be=!Ze&&typeof e.pushErrorScope==`function`&&typeof e.popErrorScope==`function`,xe=!1,Se=async()=>xe?(xe=!1,e.popErrorScope()):null,Ce,j,we;if(Number(n?.producerRequiredFlushCount)>0){let t=p(e);t.flushCount<n.producerRequiredFlushCount&&t.hasHeldWork&&u(e,`isosurface-producer-dependency`),n.producerRequiredFlushCount=0}be&&(e.pushErrorScope(`validation`),xe=!0);let Te=!b&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,Ee=e=>{if(!Te)return e();let t=globalThis.__ulgDecoupledPresentationBypassBurst;globalThis.__ulgDecoupledPresentationBypassBurst=!0;try{return e()}finally{globalThis.__ulgDecoupledPresentationBypassBurst=t}};try{let a=e.createCommandEncoder({label:`ulg-worker-owned-isosurface-presentation`}),o=t.getCurrentTexture(),s=o.createView(),c=d(),u=ln(n),f=[`opaque-isosurface`],p=(e,t,r={})=>{if(A.draw(e,n,t,{inverse:ge,...r})!==!0)throw Error(`native isosurface draw is missing mandatory GPU buffers`)};if(Ee(()=>{let t=a.beginRenderPass({label:`ulg-worker-owned-isosurface-opaque-pass`,colorAttachments:[{view:s,clearValue:A.clearValue(n),loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:c,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});try{A.drawBackground(t,n);let i=n?.deformableSolidFamily??r(e),a=i&&!i.destroyed&&i.device===e&&Array.isArray(n.viewProjectionMatrix)?new Set(i.entries.map(e=>Number(e.domainId)).filter(e=>Number.isFinite(e)&&e>0)):null;for(let e of u)fe(e)===`opaque`&&(a&&Number(e?.metadata?.phaseId)===1&&a.has(Number(e?.metadata?.renderDomainId))||p(t,e));pn(t,n),mn(t,n)}finally{t.end()}let d=n?.request?.nuclearCherenkovSources,h=null;if(n?.request&&`nuclearCherenkovSources`in n.request&&!(d?.sources?.length>0))se(e)?.activeSourceCount>0&&de(e);else{let t=se(e),n=d?.sources?.length>0?ae(d):``;d?.sources?.length>0&&(!(t?.activeSourceCount>0)||n&&t?.descriptorSignature!==n)&&(ue(e,{nuclearDescriptor:d}),t=se(e)),t?.activeSourceCount>0&&t.cherenkovSourcesBuffer&&(h=t)}let g=u.filter(e=>fe(e)===`refractive`);g.length&&f.push(`refractive-isosurface`);for(let t of g){A.copySceneColor(a,o);let r=typeof m==`function`?m():null,u=!!(r&&typeof A.copyOpaqueDepth==`function`&&A.copyOpaqueDepth(a,r)!==!1),d=a.beginRenderPass({label:`ulg-worker-owned-isosurface-refractive-backface-pass`,colorAttachments:[],depthStencilAttachment:{view:A.backDepthView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});try{p(d,t,{backface:!0})}finally{d.end()}let f=a.beginRenderPass({label:`ulg-worker-owned-isosurface-refractive-pass`,colorAttachments:[{view:s,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:c,depthLoadOp:`load`,depthStoreOp:`store`}});try{if(p(f,t,{refractive:!0,hasOpaqueDepth:u}),h){ze??=le(e,{colorFormat:i,depthFormat:l});let r=A.getSurfaceDrawResources?.(n,t),a=t.translation?.surfaceVertices,o=t.translation?.surfaceDraw?.drawIndirectRowsBuffer;r?.opticalRecordsBuffer&&a&&o&&t.uniformBuffer&&ze.draw(f,{compactPositionRowsBuffer:a.compactPositionRowsBuffer,compactNormalRowsBuffer:a.compactNormalRowsBuffer,drawIndirectRowsBuffer:o,cameraUniformBuffer:t.uniformBuffer,opticalRecordsBuffer:r.opticalRecordsBuffer,motionFieldBuffer:n.motionField?.buffer??null,motionUniformBuffer:r.motionUniformBuffer??null,backDepthView:A.backDepthView(),cherenkovSourcesBuffer:h.cherenkovSourcesBuffer})}}finally{f.end()}}}),ne){f.push(`depth-clipped-participating-medium`);let e=a.beginRenderPass({label:`ulg-worker-owned-participating-medium-pass`,colorAttachments:[{view:s,loadOp:`load`,storeOp:`store`}]});try{await ke(re,e,{packedFrame:ne,inverseViewProjectionMatrix:ge,cameraPositionM:n.cameraPositionM,viewportSize:me,depthTextureView:c,lightDirection:[.38,.82,.42],motionField:n.motionField,motionAgeS:Gt(n),decoupledBurstBypass:Te})}finally{e.end()}}if(f.push(`transparent-isosurface-and-overlay`),Ee(()=>{let e=a.beginRenderPass({label:`ulg-worker-owned-isosurface-transparent-overlay-pass`,colorAttachments:[{view:s,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:c,depthLoadOp:`load`,depthStoreOp:`discard`}});try{for(let t of u)fe(t)===`vapor`&&p(e,t);v?.(e,n.viewProjectionMatrix,n.boxDimsM)}finally{e.end()}}),we=Object.freeze(f),!te())return await Se(),!1;if(Ce=Number(O()),!Number.isSafeInteger(Ce)||Ce<=0)throw Error(`worker-owned isosurface framebuffer epoch is unavailable`);let h=a.finish();if(j=Z(),Number(O())!==Ce||!te())return await Se(),!1;Ee(()=>{e.queue.submit([h])}),ee=!0,J+=1,ct(),n.lastSubmittedMotionAgeS=E,Be=Math.max(Be,n.generation);let g=xe?await Se():null;if(g)throw Error(g.message||String(g));be&&(Ze=!0)}catch(e){try{await Se()}catch{}throw e}if(!te()||Number(O())!==Ce)return!1;if(typeof e.queue?.onSubmittedWorkDone!=`function`)throw Error(`worker-owned isosurface presentation queue completion is unavailable`);let De=typeof ie==`function`?Number(ie()):Qe+1;if(!Number.isSafeInteger(De)||De<=Qe)throw Error(`worker-owned isosurface presentation queue completion serial did not advance`);Qe=De;let Oe=Ee(()=>e.queue.onSubmittedWorkDone()),Ae=!1,je=Promise.resolve(Oe).then(()=>{Ae=!0,at===je&&(at=null)},()=>{at===je&&(at=null)});at=je;let F=(()=>{try{if(typeof D!=`function`)throw Error(`worker-owned isosurface presentation opportunity observer is unavailable`);return Promise.resolve(D({afterGpuCompletion:Oe,isCurrent:()=>te()&&Number(O())===Ce,signal:T})).then(e=>{if(e?.available===!0&&!Ae)throw Error(`worker-owned isosurface presentation opportunity preceded GPU completion`);return e})}catch(e){return Promise.reject(e)}})();if(F.catch(()=>{}),S?.(),await Oe,!te()||Number(O())!==Ce)return!1;let Me=Z(),I=Math.min(40,Math.max(0,Me-j));Y=Math.max(I,Y*.85+I*.15);let L=await F,Ne=L?.available===!1&&L.method===`worker-request-animation-frame-timeout`;if(!Ne&&(!te()||Number(O())!==Ce))return!1;if(L?.available!==!0)throw new(Ne?It:Error)(`worker-owned isosurface lacked a post-GPU presentation opportunity`);let Pe=Number.isFinite(Number(L.observedAtMs))?Number(L.observedAtMs):Z(),Re=qt(n.opticalMetadataSnapshots||n.surfaces);n.presentationPassOrder=we;let H=Wt(n),Ve=Object.freeze({presentationFrameSchema:vt,presentationFrameStatus:`worker-owned-isosurface-presentation-opportunity`,presentationFrameAdmitted:!0,nativeMaterialShader:`existing-native-compact-surface-with-retained-motion`,condensedDepthTestEnabled:!0,condensedDepthWriteEnabled:!0,vaporDepthTestEnabled:!0,vaporDepthWriteEnabled:!1,isosurfaceTemporalPresentation:E>0,isosurfacePresentationMotionAgeS:E,isosurfacePresentationSourceTimeS:n.sourceTimeS??null,isosurfacePresentationMotionMethod:E>0?`bounded-gpu-field-velocity-extrapolation`:`committed-source-mesh`,presentationOnly:E>0,authoritativeStateMutation:!1,presentationFrameGpuCompleted:!0,presentationFrameGpuCompletionMethod:`worker-device.queue.onSubmittedWorkDone`,presentationFramePresentationOpportunity:!0,presentationFramePresentationOpportunityMethod:L.method??null,presentationFrameSubmitToGpuCompleteMs:Math.max(0,Me-j),presentationFrameSubmitToPresentationOpportunityMs:Math.max(0,Pe-j),presentationQueueCompletionCount:Qe,presentationQueueCompletionSerial:De,presentationQueueCompletionMethod:`worker-device.queue.onSubmittedWorkDone`,presentationQueueCompletionScope:ye,physicsQueuePrefixCoverage:b?_e:ve,physicsHostQueueFenceParticipation:b?!0:null,...b?{physicsContinuationBlocked:!0,presentationQosHostQueueFenceCount:1,motionPresentationQosBoundary:b}:{},workerFramebufferEpoch:Ce,workerOwnedOpticalPresentation:Re,workerOwnedParticipatingMediumPresentation:H,presentationComposition:H.presentationComposition,marchingCubesSurfaceCount:H.marchingCubesSurfaceCount,collectiveOpticalSurfaceCount:H.collectiveOpticalSurfaceCount,participatingMediumStatus:H.status,participatingMediumAggregateDrawCount:H.participatingMediumAggregateDrawCount,collectiveOpticalShellFallbackCount:H.collectiveOpticalShellFallbackCount,participatingMediumDepthClipped:H.participatingMediumDepthClipped,participatingMediumPremultipliedAlpha:H.participatingMediumPremultipliedAlpha,presentationPassOrder:H.presentationPassOrder});n.lastDisplayedMotionAgeS=E;try{x?.({reason:s,generation:n.generation,surfaceCount:n.totalSurfaceCount??n.surfaces.length,sphStep:n.sphStep,...Ve})}catch{}return Ve},gn=0,_n=0,vn=null,yn=e=>{_n+=1;let t=U.then(e);return U=t.then(e=>{--_n,e&&(vn=k())},()=>{--_n}),t},bn=()=>vn==null||k()-vn>16.666666666666668,xn=(e,t)=>yn(()=>hn(e,t)),Sn=e=>{if(M||!B||R!==e||!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==P||e.generation<Be)return!1;let t=j(e.motionPacing,k());return t>(e.lastDisplayedMotionAgeS||0)&&t<e.motionPacing.maxSimulationAgeS},Cn=({waitForPendingSlot:e=!1}={})=>typeof e!=`boolean`||G||!bn()&&(W||_n>0)?!1:(e||!W)&&Sn(R),wn=()=>{H+=1,Ve!=null&&globalThis.clearTimeout(Ve),Ve=null,He?.(),He=null},Tn=t=>{if(wn(),!B||!t?.motionField?.buffer||!t.motionPacing)return;let n=H,r=V,i=Pe.signal,a=()=>!M&&R===t&&B&&r===V&&t.invalidationEpoch===P&&H===n,o=Symbol(`coalesced-isosurface-temporal-frame`),s=!1,c=!1;(async()=>{for(;a();){let n=k(),l=j(t.motionPacing,n);if(l==null||s&&l>=t.motionPacing.maxSimulationAgeS)return;let u=null;if(l>(t.lastDisplayedMotionAgeS||0)){try{u=await yn(()=>{if(!a())return!1;let e=j(t.motionPacing,k());if(e==null||s&&e>=t.motionPacing.maxSimulationAgeS)return!1;let n=t.lastDisplayedMotionAgeS||0;if(!(e>n))return o;let c=Math.fround(Gt({motionPacing:t.motionPacing,drawMotionAgeS:n}));return Math.fround(Gt({motionPacing:t.motionPacing,drawMotionAgeS:e}))>c?hn(t,{reason:`worker-owned-isosurface-temporal-presentation`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,playbackRevision:r,motionOnly:!0,signal:i,motionAgeS:e}):e>=t.motionPacing.maxSimulationAgeS?!1:o})}catch(e){if(!(e instanceof It))throw e;if(!a())return;t.temporalPresentationError=e.message;let n=j(t.motionPacing,k());if(!Number.isFinite(n)||n>=t.motionPacing.maxSimulationAgeS)return;s=!0,u=o}if(!u||!a())return;u!==o&&(s=!1,t.temporalPresentationError=null,En(t,`presentation-only retained GPU field motion`,u))}if((t.lastDisplayedMotionAgeS||0)>=t.motionPacing.maxSimulationAgeS)return;let d=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,f=!!(u&&u!==o&&(Number(u.presentationFrameSubmitToPresentationOpportunityMs)>=4||d&&u.presentationFramePresentationOpportunityMethod===`worker-request-animation-frame-after-gpu-completion`)),p=Math.max(X,$e+Y),m=!!(L||I||q>0||it!=null&&t.sourceTimeS!=null&&it>=t.sourceTimeS);if(!t.buildHandoffSlowed&&m&&p>=1&&t.motionPacing&&(t.lastDisplayedMotionAgeS||0)>=t.motionPacing.maxSimulationAgeS*.5&&(t.lastDisplayedMotionAgeS||0)<t.motionPacing.maxSimulationAgeS){t.buildHandoffSlowed=!0;let e=Math.min(.2,Math.max(.12,X*1.25/1e3,($e*2+Y*1.5)/1e3)),n=be(t.motionPacing,k(),e,t.lastDisplayedMotionAgeS||0);n!==t.motionPacing&&(t.motionPacing=n)}let h=1e3/t.motionPacing.targetHz-(k()-n),g=d?0:2;!u&&!c&&(t.lastDisplayedMotionAgeS||0)===0&&h>g?(c=!0,h=g):d&&u===o&&h>1&&(h=1),(h>0||d&&!u&&c&&(t.lastDisplayedMotionAgeS||0)===0)&&!f&&a()&&await new Promise(e=>{He=e,Ve=globalThis.setTimeout(()=>{Ve=null,He=null,e()},Math.max(0,h))})}})().catch(e=>{a()&&(t.temporalPresentationError=String(e?.message||e))})},En=(e,t,n)=>{let r=Wt(e),i=e.surfaces.length+r.participatingMediumAggregateDrawCount;bt({generation:e.generation,receiptFields:e.receiptFields},mt,{reason:t,surfaceCount:e.totalSurfaceCount??e.surfaces.length,submittedSurfaceCount:i,activeSurfaceCount:null,indirectDrawCount:i,depthAttachmentFormat:l,depthAttachmentReady:!0,boxWireframeDrawCount:+!!e.boxDimsM,boxDimsM:e.boxDimsM?[...e.boxDimsM]:null,nonemptySurfaceCountMode:`gpu-indirect-not-read-back`,triangleCountMode:`gpu-indirect-not-read-back`,readbackMode:St,...n})},Dn=(t,n,r,i)=>{let a=t.ledgerParcelsBorrow?.parcels??null;if(!a||a.device!==e||globalThis.__ulgDisableLedgerParcelOptics)return null;let o=r.surfaceTable.metadata,s=i.consumedSurfaceIndices.find(e=>Number(o[e]?.materialId)===a.vaporMaterialId),c=s==null?null:o[s],l=globalThis.__ulgLedgerParcelOptics??={frames:0,routed:0,unrouted:0};return l.frames++,c?(l.routed++,Ae({device:e,encoder:n,parcels:a,fieldRowsBuffer:i.fieldRowsBuffer,fieldOffset:Number(c.fieldOffset),resolution:Number(c.resolution),fieldPadding:Number(r.fieldPadding),refEdgeM:Number(r.refEdgeM)})):(l.unrouted++,null)},On=async(t,n)=>{let r=Z(),i=p(e);if((n?.dispersedMediumOptics??null)!==t.dispersedMediumOptics)throw TypeError(`worker-owned isosurface capture did not retain its exact dispersed-medium sidecar`);let a=await sn(t.request.surfaceTable.totalFieldCells*E*Float32Array.BYTES_PER_ELEMENT),o=t.productEvents,s=await me({device:e,renderRows:n.renderRows,renderRowsBuffer:n.renderRowsBuffer,renderRowsSource:n,dispersedMediumOptics:t.dispersedMediumOptics,schroederSpatialSourceFamily:n.schroederSpatialSourceFamily,surfaceTable:t.request.surfaceTable,particleCount:n.particleCount,productEventBuffer:o.productEventBuffer,productEventSource:o.productEventSource,productEventCount:o.productEventCount,productEventLiveCountDescriptor:o.productEventLiveCountDescriptor,fieldPadding:Number(t.request.fieldPadding),refEdgeM:Number(t.request.refEdgeM),renderSmearDtS:Math.max(0,Number(t.request.renderSmearDtS)||0),readbackMode:St,retainFieldRowsBuffer:!0,retainMotionFieldBuffer:!0,retainSurfaceBuffer:!1,waitForQueueCompletion:!1,deferCleanup:!0,targetFieldRowsBuffer:a,targetFieldRowsBufferByteLength:Ye});Et(t),At(t),Tt(n,`worker-isosurface-render-field-submitted`),t.capturedReleased=!0,typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&B&&R?.motionField?.buffer&&(await ft(50),await new Promise(e=>globalThis.setTimeout(e,0)));let c=s.surfaceTable.metadata.map(Vt),l=c.map((t,n)=>re({device:e,renderField:s,surface:s.surfaceTable.metadata[n],surfaceIndex:n})),u=l.find(e=>e?.ok!==!0);if(u)throw s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-descriptor-blocked`}),Error(u.reason||u.status);let d,m,g=null,v=new Set,y;try{if(d=Object.freeze(l.map((e,t)=>Object.freeze({descriptor:e,metadata:c[t]}))),m=c.map((e,t)=>Ut(e)?t:-1).filter(e=>e>=0),m.length>0){g=Te({device:e,renderField:s,surfaceDescriptors:m.map(e=>d[e])});let t=g?.status;if(![Dt,Ot,kt].includes(t))throw TypeError(`participating-medium descriptor returned an unknown route status`);let n=g.consumedSurfaceIndices;if(!Array.isArray(n))throw TypeError(`participating-medium descriptor omitted consumed surface indices`);v=new Set(n);let r=new Set(m);if(!(v.size===r.size&&[...v].every(e=>Number.isSafeInteger(e)&&r.has(e))))throw TypeError(`participating-medium descriptor did not consume the exact collective optical route set`)}y=l.filter((e,t)=>!v.has(t))}catch(e){throw s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-participating-medium-descriptor-failed`}),e}let b=e.createCommandEncoder({label:`ulg-worker-owned-isosurface-marching-cubes`}),x=[],S=[],C=null,T=null,D=null,O=t.solidRigidFamily??null,ie=!1;try{O&&(D=ee({device:e,encoder:b,family:O,renderField:s}),ie=!!D);for(let n of y){let r=await cn(n);w({device:e,descriptor:n,volume:r.volume});let i=await r.wrapper.extractSurface({volume:r.volume,isovalue:n.isovalue,ownsBuffer:!0,readbackMode:Ct,vertexRowsBudget:Math.max(3,Math.floor(Number(t.request.vertexRowsBudget)||3)),commandEncoder:b}),a=$t(i);if(a?.ok===!1||!a?.result)throw Error(i?.reason||a?.status||`worker-owned marching-cubes extraction failed`);let o={descriptor:n,wrapped:i,rawExecution:a,temperatureRows:null};x.push(o);let s=a.result,c=s.outputDescriptors?.rows?.position||s.rowMetadata?.position,l=c?.buffer||s.outputDescriptors?.retainedBuffers?.position||s.buffer,u=s.actualVertexCounterBuffer||s.vertexCounterBuffer;o.temperatureRows=ne({device:e,commandEncoder:b,compactPositions:{buffer:l,byteLength:c?.bufferByteLength??s.bufferByteLength??l?.size,rowCount:c?.rowCount??s.vertexCount,strideFloats:c?.rowStrideFloats??s.vertexStrideFloats,surfaceGenerationId:s.surfaceGenerationId,volumeGenerationId:s.volumeGenerationId},actualVertexCounter:{buffer:u,byteLength:s.actualVertexCounterBufferByteLength??s.vertexCounterBufferByteLength??u?.size},renderField:{buffer:n.scalarBuffer,byteLength:n.scalarBufferByteLength,dims:n.dims,scalarStrides:n.scalarStrides,scalarOffsetFloats:n.scalarOffset,volumeGenerationId:s.volumeGenerationId},generation:{surfaceGenerationId:s.surfaceGenerationId,volumeGenerationId:s.volumeGenerationId}})}if(g?.status===Dt&&(T=Dn(t,b,s,g),C=await Oe(nn(),b,g),C?.status!==`participating-medium-packed-gpu-resident`||C.readback!==!1))throw TypeError(`participating-medium pack did not return an exact GPU-resident no-readback frame`);if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&B&&R?.motionField?.buffer&&(await ft(50)||y.length>=6||Y>=5.5)&&await new Promise(e=>globalThis.setTimeout(e,0)),e.queue.submit([b.finish()]),D||T){let t=D,n=T;D=null,T=null,f(e,()=>{t?.destroy?.(),n?.destroy?.()})}for(let e of x)e.rawExecution.result?.retireTemporaryResourcesAfterSubmit?.();let n=[];for(let t of x){let r=t.descriptor,i=c[r.surfaceIndex],a=await te({device:e,extensionExecution:t.rawExecution,schroederSpatialSourceFamily:s.schroederSpatialSourceFamily,surfaceIndex:r.surfaceIndex,materialId:i.materialId,phaseId:i.phaseId,opticalStateId:i.opticalStateId,material:i.material,phase:i.phase,renderKey:i.renderKey,surfaceKey:i.surfaceKey,isolation:r.isovalue,transparencyClassId:i.transparencyClassId,depthWriteFlag:i.depthWriteFlag,renderOrder:i.renderOrder,positionTransform:r.positionTransform,positionTransformResolution:i.resolution,sourceVoxelLinearIndex:r.fieldOffset,fieldPadding:s.fieldPadding,refEdgeM:s.refEdgeM,positionGridBias:r.positionTransformGridBias,fieldGradient:{buffer:r.scalarBuffer,scalarOffsetFloats:r.scalarOffset,rowStrideFloats:r.cellRowStrideFloats,resolution:i.resolution},readbackMode:St,compactSummaryReadback:!1,translateVertexRows:!1,allowExtensionDrawIndirectBuffer:!0,retainVertexRowsBuffer:!0,retainDrawRowsBuffer:!0,retainDrawIndirectRowsBuffer:!0,waitForQueueCompletion:!1}),o=Lt(`UNIFORM`,Pt)|Lt(`COPY_DST`,Nt),l=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?_(h(e,{bucketKey:`ulg-worker-owned-isosurface-uniform`,label:`ulg-worker-owned-isosurface-uniform-${r.surfaceIndex}`,size:A,usage:o}),e,{bucketKey:`ulg-worker-owned-isosurface-uniform`,size:A,usage:o}):e.createBuffer({label:`ulg-worker-owned-isosurface-uniform-${r.surfaceIndex}`,size:A,usage:o}),u=t.temperatureRows;a.nativeSurfaceTemperatureRows=u,Object.assign(a.surfaceDraw,{compactTemperatureRowsBuffer:u.temperatureRowsBuffer,compactTemperatureRowsBufferRetained:!0,compactTemperatureRowsBufferByteLength:u.temperatureRowsBufferByteLength,compactTemperatureRowsBufferRowCount:u.temperatureRowsBufferRowCount,compactTemperatureRowsStrideFloats:u.temperatureRowsStrideFloats,compactTemperatureRowsSchema:u.temperatureRowsSchema,compactTemperatureRowsLayoutName:u.temperatureRowsLayoutName,compactTemperatureRowsEncoding:u.encoding,compactTemperatureRowsSemantic:u.semantic,compactTemperatureRowsSurfaceGenerationId:u.surfaceGenerationId,compactTemperatureRowsVolumeGenerationId:u.volumeGenerationId,compactTemperatureRowsCoverageSchema:u.coverage.schema,compactTemperatureRowsCoverageComplete:u.coverage.complete,compactTemperatureRowsCoverageRowCount:u.coverage.rowCount,compactTemperatureRowsOwnership:u.temperatureRowsOwnership,compactTemperatureRowsAdditionalSubmitCount:0}),n.push({descriptor:r,metadata:i,translation:a,rawExecution:t.rawExecution,uniformBuffer:l,releaseTemperatureRows:()=>tn(u),bindGroups:new Map}),S.push(n[n.length-1])}let a=p(e),o=Number(t.producerRequiredFlushCount)||0;a.hasHeldWork&&(a.heldSubmitTotal>i.heldSubmitTotal||a.open)&&(o=Math.max(o,a.flushCount+1));let l=s.takeMotionField?.()||null;s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-extraction-submitted`});let u=Math.min(200,Math.max(0,Z()-r));return $e=$e>0?Math.max(u,$e*.7+u*.3):u,{generation:t.generation,invalidationEpoch:t.invalidationEpoch,sphStep:t.sphStep,sourceTimeS:t.sourceTimeS,producerRequiredFlushCount:o,motionField:l,request:t.request,receiptFields:t.receiptFields,viewProjectionMatrix:[...t.admission.viewProjectionMatrix],cameraPositionM:[...t.admission.cameraPositionM],boxDimsM:$(t.request.boxDimsM,3),totalSurfaceCount:c.length,opticalMetadataSnapshots:c,participatingMedium:g?{status:g.status,reason:g.reason??null,collectiveSurfaceCount:m.length,consumedSurfaceCount:v.size,packedFrame:C,released:!1}:null,solidRigidFamily:O??null,solidRigidIsosurfaceSplatted:ie,surfaces:n}}catch(e){D?.destroy(),T?.destroy(),s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-extraction-failed`});for(let e of S)en(e,`worker-isosurface-partial-translation-failed`);let t=new Set(S.map(e=>e.rawExecution));for(let e of x)if(!t.has(e.rawExecution)){e.temperatureRows&&tn(e.temperatureRows);try{e.rawExecution?.result?.release?.()}catch{}}if(C)try{je(C)}catch{}throw e}},kn=(t,n,r,i)=>{let a=R;if(R=t,it!=null&&t.sourceTimeS!=null&&t.sourceTimeS>it&&(it=null),R.sourcePresentedAtMs=k(),tt!=null&&a&&a.sourceTimeS===rt){let e=Math.min(260,Math.max(0,R.sourcePresentedAtMs-tt));X=X>0?Math.max(e,X*.7+e*.3):e,tt=null,rt=null}R.sourcePresentationPausedWallMs=ce.pausedAt(R.sourcePresentedAtMs);let o=a?a.sourcePresentationPausedWallMs:t.sourceTimingPausedWallMs;R.motionPacing=we(R,a,R.sourcePresentedAtMs,n,{pausedWallDeltaMs:o==null?NaN:R.sourcePresentationPausedWallMs-o}),Tn(R),a&&f(e,()=>{Q(a,`worker-isosurface-replaced`)}),En(R,r,i)},An=async()=>{if(!(F||M)){F=!0;try{for(;L&&!M;){let e=L;L=null,I=e;let t=null,n=null;try{if(t=await e.capturePromise,e.invalidationEpoch!==P||M){bt(e,gt,{reason:`the worker-owned isosurface presentation was invalidated`});continue}if(n=await(he??On)(e,t),n.request=e.request,n.sourceTimeS=e.sourceTimeS,n.sourceTimingPausedWallMs=e.sourceTimingPausedWallMs,n.producerRequiredFlushCount==null&&Number(e.producerRequiredFlushCount)>0&&(n.producerRequiredFlushCount=Number(e.producerRequiredFlushCount)),e.invalidationEpoch!==P||M)if(!M&&e.invalidationEpoch!==P&&N===e.generation&&Ke===P)e.invalidationEpoch=P,n.invalidationEpoch=P;else{Q(n,`worker-isosurface-superseded-before-presentation`),n=null,bt(e,gt,{reason:`the worker-owned isosurface presentation was invalidated`});continue}if(R&&R.generation>=n.generation){Q(n,`worker-isosurface-older-than-visible-frame`),n=null,bt(e,gt,{reason:`a newer isosurface generation is already visible`});continue}let r=!1,i=()=>!M&&I===e&&N===e.generation,a=async e=>{for(;;)try{return await yn(()=>r&&!i()?!1:hn(n,{reason:e,allowLaggedGeneration:!r}))}catch(e){if(!(e instanceof It))throw e;if(!i())return!1;if(r)throw e;r=!0}},o=await a(`committed-worker-isosurface`);for(;!o?.presentationFrameAdmitted&&n.invalidationEpoch!==P&&N===e.generation&&Ke===P&&P>n.invalidationEpoch&&!M;){let t=P;e.invalidationEpoch=t,n.invalidationEpoch=t,o=await a(`committed-worker-isosurface-after-resize`)}if(!o?.presentationFrameAdmitted){if(n.invalidationEpoch!==P||M||N!==e.generation){Q(n,`worker-isosurface-invalidated-during-presentation`),n=null,bt(e,gt,{reason:`the worker-owned isosurface presentation was invalidated during submit`});continue}throw Error(`worker-owned isosurface frame was not current at submit`)}kn(n,e.sourceTimingBootstrap,`same-device retained state rendered as true isosurface`,o),n=null}catch(t){t instanceof It&&n&&!M&&n.generation===N&&n.generation===Be&&n.invalidationEpoch===P&&(Kt(`worker-isosurface-recovery-replaced`),z=Object.freeze({frame:n,sourceTimingBootstrap:e.sourceTimingBootstrap,parkedAfterRedrawSequence:Ne}),n=null),n&&Q(n,`worker-isosurface-build-failed`),bt(e,ht,{reason:t instanceof Error?t.message:String(t),...Jt(t)})}finally{t&&!e.capturedReleased&&Tt(t,`worker-isosurface-capture-retired`),Et(e),At(e),jt(e),I=null}}}finally{F=!1}}},jn=()=>{if(Me||M)return;let e=An();Me=e,e.finally(()=>{Me===e&&(Me=null),L&&!M&&jn()})},Mn=(e,t)=>{e&&(Et(e),At(e),jt(e),e.capturePromise.then(e=>{Tt(e,`worker-isosurface-queued-job-superseded`)}).catch(()=>{}),bt(e,gt,{reason:t}))},Nn=()=>{K&&=(K.resolve(!1),null)},Pn=()=>{for(let e of qe)e();qe.clear()},Fn=()=>{q=Math.max(0,q-1),q===0&&Pn()},In=()=>q===0?Promise.resolve():new Promise(e=>qe.add(e)),Ln=async()=>{for(;K&&!M;){let e=K.allowCandidateRecovery&&K.requestSequence>(z?.parkedAfterRedrawSequence??1/0)&&z?.frame.generation===N&&z.frame.generation===Be&&z.frame.invalidationEpoch===P?z:null,t=e||R&&R.invalidationEpoch===P&&R.generation>=Be;if(!t){if(Me){await Me.catch(()=>{});continue}if(q>0){await In();continue}}let n=K;K=null;let r=e?.frame||R;if(!t){n.resolve(!1);continue}try{let t=await xn(r,{...n.options,allowLaggedGeneration:!e,requiresVisibleFrame:!e,requiresRecoverableFrame:!!e});if(e&&t&&z===e&&r.generation===N&&r.invalidationEpoch===P&&!M){z=null,kn(r,e.sourceTimingBootstrap,n.options.reason,t),n.resolve(!0);continue}let i=!!(!e&&t&&R===r&&r.invalidationEpoch===P&&r.generation>=Be&&!M);if(i)En(r,n.options.reason,t);else if(!M&&!K&&(I||L||q>0)){K=n;continue}n.resolve(i)}catch(t){e&&z?.frame.generation===e.frame.generation&&!(t instanceof It)&&Kt(`worker-isosurface-recovery-failed`),n.reject(t)}}},Rn=()=>{if(Ge||M||!K)return;let e=Ln();Ge=e,e.finally(()=>{Ge===e&&(Ge=null),Rn()})},zn=(e,{allowCandidateRecovery:t=!1}={})=>{if(M)return Promise.resolve(!1);let n=++Ne,r=$(e?.viewProjectionMatrix,16),i=$(e?.cameraPositionM,3);if(r&&(Fe=[...r]),i&&(Ie=[...i]),e?.nativeSurfaceAppearance!=null&&(Le=structuredClone(e.nativeSurfaceAppearance)),M||!R&&!z&&q===0&&!I&&!L)return Promise.resolve(!1);let a,o,s=new Promise((e,t)=>{a=e,o=t});return Nn(),K={options:e,allowCandidateRecovery:t,requestSequence:n,resolve:a,reject:o},Rn(),s};return Object.freeze({async enqueue({request:t,retained:n,sphStep:r=null,receiptFields:i={},sourceTimingBootstrap:a=null}={}){if(M)return Yt({status:ht,reason:`worker-owned isosurface presenter is disposed`,...i});let l=Xt({request:t,retained:n});if(!l.ok)return Yt({status:ht,reason:l.reason,admission:l,...i});t={...t,nativeSurfaceMaterial:l.nativeSurfaceMaterial},N+=1,Kt(`worker-isosurface-recovery-superseded`);let u=N,d=n.sphParticleUpload?.time,f=typeof d==`number`&&Number.isFinite(d)?d:null;a=Ce(a);let m=a?ce.pausedAt(a.sourceObservedAtMs):null,h=P,g,_=null,v=null,y=null;try{let t=Bt(e,n.sphParticleUpload);y=t?.sidecar??null,v=t?.release??null,g=Rt({device:e,retained:n}),_=zt(g.productEventSource)}catch(e){return v?.(),_?.(),Yt({status:ht,reason:e instanceof Error?e.message:String(e),requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!1,admission:l,...i,...Jt(e),updatedAtMs:Z()})}let b,x=p(e);q+=1;try{b=await pe({device:e,sphParticleState:n.sphParticleState,mlsMpmParticleState:n.mlsMpmParticleState,sphParticleUpload:n.sphParticleUpload,mlsMpmParticleUpload:n.mlsMpmParticleUpload,sourceStateBuffer:n.sourceStateBuffer,sourceThermoBuffer:n.sourceThermoBuffer,sourceIdentityBuffer:n.sourceIdentityBuffer,sourceMechanicsBuffer:n.sourceMechanicsBuffer,schroederSpatialSourceFamily:n.successorSourceFamily,retainRenderRowsBuffer:!0,readbackMode:St})}catch(e){return Fn(),_?.(),v?.(),Yt({status:ht,reason:e instanceof Error?e.message:String(e),requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!1,admission:l,...i,...Jt(e),updatedAtMs:Z()})}Fn();let S=p(e),C=S.hasHeldWork&&(S.heldSubmitTotal>x.heldSubmitTotal||S.open)?S.flushCount+1:0;if((b?.dispersedMediumOptics??null)!==y)return _?.(),v?.(),Tt(b,`worker-isosurface-dispersed-medium-capture-mismatch`),Yt({status:ht,reason:`worker-owned isosurface capture did not retain its exact dispersed-medium sidecar`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,admission:l,...i,updatedAtMs:Z()});let w=!!(M||h!==P),T=!!(!M&&w&&N===u&&Ke===P);if(w&&!T)return _?.(),v?.(),Tt(b,`worker-isosurface-capture-invalidated-before-enqueue`),Yt({status:gt,reason:`worker-owned isosurface source capture was invalidated before enqueue`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,admission:l,...i,updatedAtMs:Z()});let E={sourceTimeS:f,sourceTimingBootstrap:a,sourceTimingPausedWallMs:m,generation:u,producerRequiredFlushCount:C,request:t,retained:n,admission:l,sphStep:r,receiptFields:i,productEvents:g,dispersedMediumOptics:y,ledgerParcelsBorrow:c(n.sphParticleUpload),solidRigidFamily:s(n.sphParticleUpload)??(n.sphParticleState?.rigidBodies?o(n.sphParticleUpload,n.sphParticleState.rigidBodies,e):null),releaseProductEventSourceBorrow:_,productEventSourceBorrowReleased:!1,releaseDispersedMediumSourceBorrow:v,dispersedMediumSourceBorrowReleased:!1,capturePromise:Promise.resolve(b),invalidationEpoch:T?P:h,capturedReleased:!1};return L&&Mn(L,`a newer committed isosurface request replaced this queued request`),L=E,jn(),Yt({status:pt,reason:`exact committed retained source capture submitted before continuation`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,surfaceCount:l.surfaceCount,totalFieldCells:l.totalFieldCells,particleCount:l.particleCount,readbackMode:St,...i,updatedAtMs:Z()})},setPresentationPlaying(e){if(typeof e!=`boolean`)throw TypeError(`presentation playing must be a boolean`);if(M||e===B)return!1;let t=k();return ce.setPlaying(e,t),B=e,V+=1,Pe.abort(),Pe=new AbortController,wn(),e||(it=null,tt=null,rt=null,ct(!0)),e?R?.motionPacing&&(R.motionPacing=xe(R.motionPacing,t,R.lastDisplayedMotionAgeS||0),Tn(R)):R&&R.lastSubmittedMotionAgeS>(R.lastDisplayedMotionAgeS||0)&&zn({reason:`worker-isosurface-pause-frozen-redraw`,playbackRevision:V}).catch(()=>{}),!0},async redraw({viewProjectionMatrix:e=null,cameraPositionM:t=null,nativeSurfaceAppearance:n=null,reason:r=`worker-owned-isosurface-camera-redraw`}={}){return zn({viewProjectionMatrix:e,cameraPositionM:t,nativeSurfaceAppearance:n,reason:r},{allowCandidateRecovery:!0})},beginPendingSourceProgress({scheduleId:e,laneId:t,stateKey:n,presentationLaneEpoch:r,sourceTimeS:i,totalStepCount:a}={}){let o=++gn,s=P,c=k(),l=ce.pausedAt(c);if(M||typeof e!=`string`||!e.trim()||typeof t!=`string`||!t.trim()||typeof n!=`string`||!n.trim()||!Number.isSafeInteger(r)||r<=0||typeof i!=`number`||!Number.isFinite(i)||i<0||!Number.isSafeInteger(a)||a<=1||!Number.isFinite(c)||c<0)return null;it=i;let u=null,d=0,f=c,p=!1;return m=>{if(p||M||!B||o!==gn||s!==P||u&&R!==u||m?.scheduleId!==e)return!1;let h=m.stepOrdinal,g=k();if(!Number.isSafeInteger(h)||h<=d||h>a||m.completedStepCount!==h||!Number.isFinite(g)||g<f)return!1;if(d=h,f=g,h===a){if(p=!0,tt=g,rt=i,!u){let e=R;e?.motionField?.buffer&&e.motionPacing&&e.invalidationEpoch===s&&e.sourceTimeS===i&&e.receiptFields?.laneId===t&&e.receiptFields?.stateKey===n&&e.receiptFields?.presentationLaneEpoch===r&&(u=e)}if(u&&Math.max(X,$e+Y)>=1){let e=Math.min(.26,Math.max(.06,X*1.15/1e3,($e*2.5+Y*1.5)/1e3)),t=be(u.motionPacing,g,e,u.lastDisplayedMotionAgeS||0);t!==u.motionPacing&&(u.motionPacing=t)}return!1}if(!u){let e=R;if(!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==s||e.sourceTimeS!==i||e.receiptFields?.laneId!==t||e.receiptFields?.stateKey!==n||e.receiptFields?.presentationLaneEpoch!==r)return!1;u=e}let _=g-c-(ce.pausedAt(g)-l),v=Math.max(X,$e+Y)>=1?Math.min(.26,Math.max(.06,X*1.15/1e3,($e*2.5+Y*1.5)/1e3)):0,y=_/1e3*(a-h)/h+v,b=be(u.motionPacing,g,y,u.lastDisplayedMotionAgeS||0);return b===u.motionPacing?!1:(u.motionPacing=b,!0)}},hasSubmissionBoundaryOpportunity(){let e=R;if(M||!B||_n>0||at!=null||!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==P)return!1;let t=j(e.motionPacing,k()),n=e.lastDisplayedMotionAgeS||0;if(!(t>n)||!(t<e.motionPacing.maxSimulationAgeS))return!1;let r=Math.fround(Gt({motionPacing:e.motionPacing,drawMotionAgeS:n}));return Math.fround(Gt({motionPacing:e.motionPacing,drawMotionAgeS:t}))>r},getPresentationSubmitSerial(){return J},waitForPresentationSubmitTurn({afterSerial:e=J,timeoutMs:t=12,force:n=!1}={}){return _t({afterSerial:e,timeoutMs:t,force:n})},hasRetainedSubmissionGapOpportunity:Cn,presentRetainedSubmissionGap({signal:e=null,waitForPendingSlot:t=!1}={}){if(e?.aborted||!Cn({waitForPendingSlot:t}))return Promise.resolve(!1);let n=R,r=P,i=Number(O());if(!Number.isSafeInteger(i)||i<=0)return Promise.resolve(!1);let a=k()+1e3/60,o=W,s=new AbortController,c=AbortSignal.any([s.signal,Pe.signal,...e?[e]:[]]),l=V,u,d=!1,f=new Promise(e=>{u=e}),p,m=new Promise(e=>{p=e}),h,g={abort:()=>s.abort(),completed:new Promise(e=>{h=e})},_=null,v=e=>{d||(d=!0,globalThis.clearTimeout(_),u(e))},y=()=>{v(!1),p(!1)};c.addEventListener(`abort`,y,{once:!0});let b=e=>{v(!1),c.removeEventListener(`abort`,y),W===g&&(W=null),G===g&&(G=null),h(e===!0&&!c.aborted)},x=()=>!c.aborted&&!M&&B&&l===V&&P===r&&R===n&&n.invalidationEpoch===r&&Number(O())===i&&k()<=a;_=globalThis.setTimeout(()=>s.abort(),1e3/60);let S=()=>{try{if(!x()||W||!Sn(n)){b(!1);return}G===g&&(G=null),W=g,yn(async()=>{if(!x()||!Sn(n))return!1;let e=await hn(n,{reason:`worker-owned-isosurface-retained-submission-gap`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,playbackRevision:l,motionOnly:!0,signal:c,motionAgeS:j(n.motionPacing,k()),submissionDeadlineMs:a,expectedFramebufferEpoch:i,onSubmissionQueued:()=>v(!0)});return e&&En(n,`presentation-only retained mesh between physics submissions`,e),e}).then(e=>b(!!e),()=>b(!1))}catch{b(!1)}};return o?(G=g,Promise.race([o.completed,m]).then(e=>{e===!0?S():b(!1)},()=>b(!1))):S(),f},presentSubmissionBoundary(e,{signal:t=null}={}){if(t?.aborted||M||!B||!e||![`submissionOrdinal`,`completedSubstepCount`,`totalSubstepCount`,`chunkStepCount`].every(t=>Number.isSafeInteger(e[t])&&e[t]>0)||e.completedSubstepCount>=e.totalSubstepCount||e.chunkStepCount>e.completedSubstepCount)return Promise.resolve(!1);let n=Object.freeze({...e}),r=V,i=t?AbortSignal.any([t,Pe.signal]):Pe.signal;return yn(async()=>{if(i.aborted||r!==V)return!1;let e=R;if(!e?.motionField?.buffer||!e.motionPacing)return!1;let t=j(e.motionPacing,k());if(!(t>(e.lastDisplayedMotionAgeS||0)))return!1;let a=await hn(e,{reason:`worker-owned-isosurface-submission-boundary`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,motionAgeS:t,submissionBoundary:n,signal:i,playbackRevision:r,motionOnly:!0});return a?(En(e,`presentation-only retained mesh at submission boundary`,a),a):!1})},async resize({viewProjectionMatrix:e=null,cameraPositionM:t=null,reason:n=`worker-owned-isosurface-presentation-resize`}={}){if(M)return!1;We(),wn();let r=P;if(P+=1,Ke=P,z){let e=z,t=e.frame;if(t.generation===N&&t.invalidationEpoch===r){let n={...t,invalidationEpoch:P};z=Object.freeze({...e,frame:n}),yn(()=>{Re?.transferFrame(t,n),t.surfaces=[],t.participatingMedium=null,t.motionField=null}).catch(()=>{z?.frame.generation===n.generation&&Kt(`worker-isosurface-recovery-resize-transfer-failed`)})}else Kt(`worker-isosurface-recovery-resize-invalidated`)}if(R&&!(q>0||I||L||z)){let e=R;R={...e,invalidationEpoch:P,surfaces:e.surfaces},Re?.transferFrame(e,R),e.surfaces=[],e.participatingMedium=null,e.motionField=null}let i=await zn({viewProjectionMatrix:e,cameraPositionM:t,reason:n},{allowCandidateRecovery:!0});return i&&Tn(R),i},clear({reason:t=`worker-owned-isosurface-presentation-clear`}={}){if(M)return!1;We(),wn(),it=null,tt=null,rt=null,ct(!0),P+=1,Ke=null,N+=1,Kt(t),Fe=null,Ie=null,Le=null,Nn(),Mn(L,t),L=null;let n=R;return R=null,n&&f(e,()=>{Q(n,t)}),!0},getStatus(){let e=Wt(R);return Object.freeze({schema:dt,status:M?`worker-owned-isosurface-presenter-disposed`:`worker-owned-isosurface-presenter-ready`,generation:N,presentationPlaying:B,presentationPlaybackRevision:V,running:F,activeGeneration:I?.generation??null,queuedGeneration:L?.generation??null,visibleGeneration:R?.generation??null,recoverableGeneration:z?.frame.generation??null,recoverableSphStep:z?.frame.sphStep??null,visibleSphStep:R?.sphStep??null,visibleSourceTimeS:R?.sourceTimeS??null,temporalMotionReady:!!(R?.motionField?.buffer&&R?.motionPacing),temporalMotionAgeS:R?.lastDisplayedMotionAgeS||0,temporalPresentationError:R?.temporalPresentationError||null,visibleSurfaceCount:R?.totalSurfaceCount??R?.surfaces?.length??0,visibleMarchingCubesSurfaceCount:R?.surfaces?.length??0,presentationComposition:e.presentationComposition,participatingMediumStatus:e.status,collectiveOpticalSurfaceCount:e.collectiveOpticalSurfaceCount,participatingMediumAggregateDrawCount:e.participatingMediumAggregateDrawCount,collectiveOpticalShellFallbackCount:e.collectiveOpticalShellFallbackCount,fieldRowsBufferByteLength:Ye,adapterCacheEntryCount:yt.size})},async dispose(){if(!M){We(),wn(),it=null,tt=null,rt=null,M=!0,ct(!0),P+=1,Ke=null,N+=1,Kt(`worker-isosurface-recovery-dispose`),Nn(),Pn(),Mn(L,`worker-owned isosurface presenter disposed`),L=null,await Promise.all([In(),Me?.catch?.(()=>{}),Ge?.catch?.(()=>{}),U?.catch?.(()=>{})]),Q(R,`worker-isosurface-presenter-dispose`),R=null,await on(),ze?.dispose?.(),ze=null,Re?.dispose(),Re=null,Je?.destroy?.(),Je=null,Ye=0,Ue?.destroy?.(),Ue=null;try{Xe?.destroy?.()}catch{}Xe=null}}})}export{bt as RETAINED_GAP_STARVATION_MS,pt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS,ht as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_FAILED_STATUS,vt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_FRAME_SCHEMA,_t as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY,mt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_RENDERED_STATUS,dt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SCHEMA,gt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SUPERSEDED_STATUS,ft as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_REQUEST_SCHEMA,Kt as buildWorkerOwnedIsosurfaceSurfaceUniformValues,tn as createWorkerOwnedIsosurfacePresenter,Gt as dampedIsosurfaceShaderMotionAgeS,Xt as resolveWorkerOwnedIsosurfaceAdmission,Rt as resolveWorkerOwnedIsosurfaceProductEventSource,Vt as snapshotWorkerOwnedSurfaceMetadata,qt as summarizeWorkerOwnedIsosurfaceOpticalPresentation,xt as threeViewProjectionToWebGpuClipMatrix};
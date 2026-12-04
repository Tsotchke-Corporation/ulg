import{gt as e,ht as t}from"./src-DVbjPy2K.js";import{J as n,af as r,ff as i,if as a,lf as o,lt as s,m as c,of as l}from"./sphGpuBuffers-Bn8pjHiq.js";import{x as u}from"./canonicalMaterialLookup-D_0fitf4.js";import{A as d,C as f,S as p,c as m,g as h,h as g,k as _,m as v,x as y,z as b}from"./webgpuComputeLayout-BmVpN7rd.js";import{D as x,M as S,N as C,S as w,a as T,c as E,g as ee,h as D,m as te,o as ne,r as re,s as ie,u as ae}from"./nativeSurfaceTemperatureWgsl-Bb2PFdY5.js";import{s as O}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{c as oe,f as se,o as k}from"./sphResidentProductHistoryGpu-BLfUZqB-.js";import{n as ce,r as le,t as ue}from"./sphWorkerPresentationQos-BYeIp15O.js";import{a as de,c as fe,i as pe,l as me,n as he,o as ge,s as _e,t as ve,u as ye}from"./sphNuclearCherenkovGpu-LqxWZGnL.js";import{a as be,i as xe,n as Se,o as Ce,r as A,t as we}from"./workerOwnedIsosurfaceMotion-Cos9PCvx.js";var Te=`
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
`;function Ae({device:e,encoder:t,parcels:n,fieldRowsBuffer:r,fieldOffset:i,resolution:a,fieldPadding:o,refEdgeM:s,materialKey:c=null,refractiveIndex:l=null}={}){if(!n?.count||!r||!(a>0)||!(s>0))return null;let d=n.boxDimensionsM[0]/n.cellsPerAxis;if(!(d>0))throw TypeError(`Ledger parcel optics require the parcel gas-cell size`);let f=Number.isFinite(Number(l))&&Number(l)>1?Number(l):u(c||n.materialKey||n.material||`H2O`),p=h(e,{cacheKey:`ulg-ledger-parcel-optics.v1`,label:`ulg-ledger-parcel-optics`,code:ke,entryPoint:`add_parcel_optics`,bindings:[`uniform`,`read-only-storage`,`storage`].map((e,t)=>v(t,e))}),m=e.createBuffer({label:`ulg-ledger-parcel-optics-params`,size:48,usage:Oe.UNIFORM|Oe.COPY_DST}),_=new ArrayBuffer(48),y=new Uint32Array(_),b=new Float32Array(_);y.set([n.count,a,i,0],0),b.set([o,s,De.wavelengthM,f],4),b.set([De.asymmetry,d,0,0],8),e.queue.writeBuffer(m,0,_);let x=g(e,{label:`ulg-ledger-parcel-optics-bind-group`,layout:p.bindGroupLayout,entries:[m,n.paramsBuffer,r].map((e,t)=>({binding:t,resource:{buffer:e}}))}),S=t.beginComputePass({label:`ulg-ledger-parcel-optics`});return S.setPipeline(p.pipeline),S.setBindGroup(0,x),S.dispatchWorkgroups(Math.ceil(a**3/64)),S.end(),m}function je(e,{bucketKey:t,label:n,size:r,usage:i}){let a=Math.max(4,Math.ceil(Number(r)||4));return typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&typeof e.queue?.onSubmittedWorkDone==`function`?_(m(e,{bucketKey:t,label:n,size:a,usage:i}),e,{bucketKey:t,size:a,usage:i}):e.createBuffer({label:n,size:a,usage:i})}var j=`peercompute.ulg.sph-participating-medium-descriptor.v0`,M=`peercompute.ulg.sph-participating-medium-gpu.v0`,N=`peercompute.ulg.sph-participating-medium-packed-frame.v0`,P=Object.freeze({ready:`participating-medium-ready`,empty:`participating-medium-empty`,blocked:`participating-medium-blocked`}),Me=`participating-medium-packed-gpu-resident`,F=`rgba16float`,I=65504,L=Object.freeze({COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,INDIRECT:globalThis.GPUBufferUsage?.INDIRECT??256}),R=Object.freeze({TEXTURE_BINDING:globalThis.GPUTextureUsage?.TEXTURE_BINDING??4,STORAGE_BINDING:globalThis.GPUTextureUsage?.STORAGE_BINDING??8}),Ne=8*Uint32Array.BYTES_PER_ELEMENT,z=8*Uint32Array.BYTES_PER_ELEMENT,B=40,Pe=B*Float32Array.BYTES_PER_ELEMENT,Fe=80,Ie=1e-6,Le=40,Re=8,ze=128,Be=new WeakMap,V=new WeakMap,Ve=new WeakMap,He=`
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
`;function H(e){return typeof e==`object`&&!!e||typeof e==`function`}function U(e,t=null){let n=Number(e);return Number.isFinite(n)?n:t}function W(e,t){if(!(Array.isArray(e)||ArrayBuffer.isView(e))||e.length!==t)return null;let n=Array.from(e,Number);return n.every(Number.isFinite)?n:null}function We(e,t,n){let r=W(e,n),i=W(t,n);return!!(r&&i&&r.every((e,t)=>e===i[t]))}function Ge(t){return Array.isArray(t)&&t.length===e.length&&t.every((t,n)=>t===e[n])}function G(e){let t=Number(e?.descriptor?.surfaceIndex);if(Number.isSafeInteger(t)&&t>=0)return t;let n=Number(e?.metadata?.index);return Number.isSafeInteger(n)&&n>=0?n:null}function K(e){return Object.freeze(Array.isArray(e)?e.map(G).filter(e=>e!=null):[])}function Ke(e){let t=e?.metadata;return!!(H(t)&&Number.isSafeInteger(Number(t.opticalStateId))&&Number(t.opticalStateId)===0)}function qe(e,t=[],n={}){return Object.freeze({schema:j,ok:!1,status:P.blocked,reason:e,routeCount:0,collectiveSurfaceCount:t.length,consumedSurfaceIndices:K(t),readback:!1,fullReadback:!1,...n})}function Je(){return Object.freeze({schema:j,ok:!0,status:P.empty,reason:null,routeCount:0,collectiveSurfaceCount:0,consumedSurfaceIndices:Object.freeze([]),readback:!1,fullReadback:!1})}function Ye(e,t){return!!(H(e)&&H(t)&&[`index`,`resolution`,`fieldOffset`,`fieldCellCount`,`opticalStateId`,`collectiveOpticalRoute`,`collectiveOpticalRouteSchema`,`collectiveOpticalRouteKey`,`collectiveOpticalRouteId`,`opticalResponseAuthorityFlag`,`opticalResponseReady`,`opticalVisibilityFlag`,`opticalBlockedFlag`].every(n=>e[n]===t[n])&&We(e.colorLinear,t.colorLinear,3)&&(e.opticalScatteringSourceLinear==null?t.opticalScatteringSourceLinear==null:We(e.opticalScatteringSourceLinear,t.opticalScatteringSourceLinear,3)))}function Xe(e){let t=W(e?.opticalScatteringSourceLinear,3),n=W(e?.colorLinear,3),r=t||n;return!r||r.some(e=>e<0)?null:r.map(e=>Math.min(e,1))}function Ze(t,n){if(!H(t))return`participating medium requires a GPUDevice`;if(!H(n)||n.schema!==`peercompute.ulg.sph-gpu-render-field.v1`)return`participating medium requires the exact ULG render-field schema`;if(n.backend!==`webgpu`)return`participating medium requires a WebGPU render field`;if(n.fieldRowsBufferRetained!==!0||!H(n.fieldRowsBuffer))return`participating medium requires a retained render-field GPU buffer`;if(!O(n.fieldRowsBuffer,t))return`participating medium rejects a cross-device render-field buffer`;if(n.rowStrideFloats!==e.length)return`participating medium requires the exact render-field cell stride`;if(!Ge(n.rowLayout))return`participating medium requires the exact render-field row layout`;let r=Number(n.fieldRowsBufferByteLength),i=Number(n.fieldRowsBuffer.size),a=Number(n.totalFieldCells)*e.length*Float32Array.BYTES_PER_ELEMENT;return!Number.isSafeInteger(Number(n.totalFieldCells))||Number(n.totalFieldCells)<=0||!Number.isSafeInteger(r)||r!==a||!Number.isSafeInteger(i)||i<r?`participating medium rejects inconsistent render-field buffer bounds`:n.surfaceTable?.schema!==`peercompute.ulg.sph-gpu-render-field.v1`||!Array.isArray(n.surfaceTable.metadata)||n.surfaceTable.metadata.length!==n.surfaceTable.surfaceCount?`participating medium requires the exact render-field surface table`:null}function Qe({device:t,renderField:n,volumeDescriptor:r,metadata:i,sourceMetadata:a}){if(!H(r)||r.schema!==`peercompute.ulg.sph-webgpu-marching-cubes-buffer-volume-descriptor.v0`||r.ok!==!0||r.status!==`ulg-render-field-buffer-volume-descriptor-ready`||r.device!==t||r.scalarBuffer!==n.fieldRowsBuffer||r.storageBuffer!==n.fieldRowsBuffer||r.buffer!==n.fieldRowsBuffer||r.sameDeviceStatus===`cross-device-resource`)return`participating medium rejected an unauthenticated field-volume descriptor`;let o=Number(r.surfaceIndex),s=Number(a?.resolution),c=Number(a?.fieldOffset),l=Number(a?.fieldCellCount);return!Number.isSafeInteger(o)||o<0||a!==n.surfaceTable.metadata[o]||!Ye(i,a)||!Number.isSafeInteger(s)||s<2||!Number.isSafeInteger(c)||c<0||l!==s**3||r.fieldOffset!==c||r.fieldCellCount!==l||r.scalarOffset!==c*e.length||r.scalarOffsetBytes!==r.scalarOffset*Float32Array.BYTES_PER_ELEMENT||r.cellRowStrideFloats!==e.length||!We(r.dims,[s,s,s],3)?`participating medium rejected inconsistent field-volume bounds`:r.positionTransform?.enabled!==!0||r.positionTransformStatus!==`ulg-render-field-grid-to-world-transform-ready`||!We(r.positionTransformOriginM,r.positionTransform.originM,3)||!(Number(r.positionTransformScaleM)>0)||r.positionTransformScaleM!==r.positionTransform.scaleM?`participating medium requires an authenticated grid-to-world transform`:n.schroederSpatialSourceFamily&&!ae(r,{device:t,sourceFamily:n.schroederSpatialSourceFamily})?`participating medium rejected stale successor field lineage`:null}function q(e){let t=Number(e?.opticalStateId);return!!(Object.isFrozen(e)&&e.collectiveOpticalRoute===!0&&e.collectiveOpticalRouteSchema===`peercompute.ulg.sph-collective-dispersed-medium-optical-route.v0`&&typeof e.collectiveOpticalRouteKey==`string`&&e.collectiveOpticalRouteKey.length>0&&Number.isSafeInteger(t)&&t>0&&Number(e.collectiveOpticalRouteId)===t&&e.opticalResponseAuthorityFlag===1&&e.opticalResponseReady===!0&&e.opticalVisibilityFlag===1&&e.opticalBlockedFlag===0&&Xe(e))}function J(e){return Object.freeze({surfaceIndex:e.surfaceIndex,scalarBuffer:e.scalarBuffer,fieldOffset:e.fieldOffset,fieldCellCount:e.fieldCellCount,scalarOffset:e.scalarOffset,scalarOffsetBytes:e.scalarOffsetBytes,cellRowStrideFloats:e.cellRowStrideFloats,positionTransform:e.positionTransform,positionTransformStatus:e.positionTransformStatus,positionTransformScaleM:e.positionTransformScaleM,positionTransformGridBias:e.positionTransformGridBias,positionTransformOriginM:Object.freeze([...e.positionTransformOriginM]),dims:Object.freeze([...e.dims])})}function $e(e,t){return!!(e.surfaceIndex===t.surfaceIndex&&e.scalarBuffer===t.scalarBuffer&&e.fieldOffset===t.fieldOffset&&e.fieldCellCount===t.fieldCellCount&&e.scalarOffset===t.scalarOffset&&e.scalarOffsetBytes===t.scalarOffsetBytes&&e.cellRowStrideFloats===t.cellRowStrideFloats&&e.positionTransform===t.positionTransform&&e.positionTransformStatus===t.positionTransformStatus&&e.positionTransformScaleM===t.positionTransformScaleM&&e.positionTransformGridBias===t.positionTransformGridBias&&We(e.positionTransformOriginM,t.positionTransformOriginM,3)&&We(e.dims,t.dims,3))}function et({device:n=null,renderField:r=null,surfaceDescriptors:i=[]}={}){if(!Array.isArray(i))return qe(`participating medium surfaceDescriptors must be an array`);if(i.length===0)return Je();let a=i.filter(e=>!Ke(e));if(a.length===0)return Je();let o=Ze(n,r);if(o)return qe(o,a);let s=[...a].sort((e,t)=>G(e)-G(t)),c=new Set,l=new Set,u=new ArrayBuffer(s.length*Ne),d=new Uint32Array(u),f=new Float32Array(u),p=[],m=null,h=null,g=null,_=null;for(let e=0;e<s.length;e+=1){let t=s[e],i=t?.descriptor??null,o=t?.metadata??null,u=G(t),v=Number.isSafeInteger(u)?r.surfaceTable.metadata[u]:null;if(!q(o))return qe(`participating medium rejected a blocked or noncanonical collective route`,a,{blockedSurfaceIndex:u});let y=Qe({device:n,renderField:r,volumeDescriptor:i,metadata:o,sourceMetadata:v});if(y)return qe(y,a,{blockedSurfaceIndex:u});let b=Number(o.opticalStateId);if(c.has(b)||l.has(u))return qe(`participating medium rejects duplicate route or surface identity`,a,{blockedSurfaceIndex:u});c.add(b),l.add(u);let x=Number(v.resolution),S=Number(i.positionTransformScaleM),C=Number(i.positionTransformGridBias),w=W(i.positionTransformOriginM,3);if(e===0)m=x,h=S,g=C,_=w;else if(x!==m||S!==h||C!==g||!We(w,_,3))return qe(`participating medium requires one exact shared grid transform`,a,{blockedSurfaceIndex:u});let T=Xe(o),E=e*8;d[E]=Number(v.fieldOffset),d[E+1]=x,d[E+2]=b,d[E+3]=u,f[E+4]=T[0],f[E+5]=T[1],f[E+6]=T[2],f[E+7]=1,p.push(Object.freeze({surfaceIndex:u,opticalStateId:b,fieldOffset:Number(v.fieldOffset),resolution:x,scatteringColorLinear:Object.freeze([...T]),volumeDescriptor:i,volumeDescriptorSnapshot:J(i),metadata:o,sourceMetadata:v}))}let v=Number(n.limits?.maxTextureDimension3D);if(Number.isFinite(v)&&m>v)return qe(`participating medium grid exceeds maxTextureDimension3D`,a);let y=_.map(e=>e-.5*h),b=_.map(e=>e+(m-.5)*h),x={schema:j,ok:!0,status:P.ready,reason:null,sourceRenderFieldSchema:r.schema,sourceRenderFieldBackend:r.backend,routeCount:p.length,collectiveSurfaceCount:p.length,consumedSurfaceIndices:Object.freeze(p.map(e=>e.surfaceIndex)),opticalStateIds:Object.freeze(p.map(e=>e.opticalStateId)),resolution:m,dims:Object.freeze([m,m,m]),cellEdgeM:h,fieldMinM:Object.freeze(y),fieldMaxM:Object.freeze(b),fieldRowsBuffer:r.fieldRowsBuffer,fieldRowsBufferByteLength:r.fieldRowsBufferByteLength,fieldCellRowStrideFloats:e.length,temperatureLaneIndex:t.temperatureK,scatteringOpticalDepthLaneIndex:t.scatteringOpticalDepth,absorptionOpticalDepthLaneIndex:t.absorptionOpticalDepth,scatteringAsymmetryOpticalDepthLaneIndex:t.scatteringAsymmetryOpticalDepth,aggregateTextureCount:2,textureFormat:F,storageComponentMax:I,readback:!1,fullReadback:!1,activityMode:`gpu-indirect-not-read-back`,sourceReleaseBoundary:`after-containing-command-buffer-submit`};return Be.set(x,{active:!0,device:n,renderField:r,surfaceTable:r.surfaceTable,surfaceMetadataArray:r.surfaceTable.metadata,fieldRowsBuffer:r.fieldRowsBuffer,routeRowsBytes:new Uint8Array(u),routes:p,resolution:m,cellEdgeM:h,fieldMinM:y,fieldMaxM:b}),Object.freeze(x)}function Y(e,t){if(typeof e?.[t]!=`function`)throw TypeError(`participating medium requires device.${t}()`)}function tt(e,t,n,r){return typeof e[t]==`function`?Promise.resolve(e[t](r)):(Y(e,n),Promise.resolve(e[n](r)))}function nt(e,{colorFormat:t=`rgba8unorm`,depthFormat:n=`depth24plus`,maxOpticalDepth:r=Fe,activityEpsilon:i=Ie}={}){for(let t of[`createBuffer`,`createTexture`,`createShaderModule`,`createBindGroup`,`createSampler`])Y(e,t);if(Y(e?.queue,`writeBuffer`),typeof t!=`string`||t.length===0)throw TypeError(`participating medium requires a color format`);if(typeof n!=`string`||n.length===0)throw TypeError(`participating medium requires a depth format`);let a=U(r),o=U(i);if(!(a>0)||!(o>=0))throw RangeError(`participating medium optical limits must be finite and nonnegative`);let s=Math.min(a,I),c=e.createShaderModule({label:`ulg-sph-participating-medium-pack-wgsl`,code:He}),l=e.createShaderModule({label:`ulg-sph-participating-medium-render-wgsl`,code:Ue}),u=tt(e,`createComputePipelineAsync`,`createComputePipeline`,{label:`ulg-sph-participating-medium-pack`,layout:`auto`,compute:{module:c,entryPoint:`pack_main`}}),d=tt(e,`createRenderPipelineAsync`,`createRenderPipeline`,{label:`ulg-sph-participating-medium-render`,layout:`auto`,vertex:{module:l,entryPoint:`vertex_main`},fragment:{module:l,entryPoint:`fragment_main`,targets:[{format:t,blend:{color:{operation:`add`,srcFactor:`one`,dstFactor:`one-minus-src-alpha`},alpha:{operation:`add`,srcFactor:`one`,dstFactor:`one-minus-src-alpha`}},writeMask:15}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),f={active:!0,device:e,colorFormat:t,depthFormat:n,maxOpticalDepth:s,activityEpsilon:o,packPipelinePromise:u,renderPipelinePromise:d,sampler:e.createSampler({label:`ulg-sph-participating-medium-linear-sampler`,addressModeU:`clamp-to-edge`,addressModeV:`clamp-to-edge`,addressModeW:`clamp-to-edge`,magFilter:`linear`,minFilter:`linear`,mipmapFilter:`nearest`}),emptyMotionBuffer:e.createBuffer({label:`ulg-sph-participating-medium-empty-motion`,size:16,usage:L.STORAGE|L.COPY_DST}),frames:new Set},p={schema:M,status:`participating-medium-gpu-ready-pending-pipelines`,colorFormat:t,depthFormat:n,textureFormat:F,maxOpticalDepth:s,storageComponentMax:I,readback:!1,get destroyed(){return!f.active},ready:Promise.all([u,d]).then(()=>!0),destroy(){if(!f.active)return!1;f.active=!1;for(let e of[...f.frames])lt(e);return f.frames.clear(),it(f.emptyMotionBuffer),!0}};return V.set(p,f),Object.freeze(p)}function rt(e){let t=V.get(e);if(!t||!t.active)throw TypeError(`participating medium GPU runtime is missing or destroyed`);return t}function X(e,t){let n=Be.get(e);if(!n||!n.active||e.status!==P.ready)throw TypeError(`participating medium descriptor is missing, consumed, or blocked`);if(n.device!==t.device||e.fieldRowsBuffer!==n.fieldRowsBuffer)throw TypeError(`participating medium descriptor belongs to a different GPU runtime`);let r=Ze(t.device,n.renderField);if(r)throw TypeError(`participating medium render-field source failed revalidation: ${r}`);if(n.renderField.fieldRowsBuffer!==n.fieldRowsBuffer||n.renderField.fieldRowsBufferRetained!==!0||n.renderField.surfaceTable!==n.surfaceTable||n.surfaceTable.metadata!==n.surfaceMetadataArray||!O(n.fieldRowsBuffer,t.device))throw TypeError(`participating medium render-field/table identity is stale or cross-device`);for(let e of n.routes){if(n.surfaceMetadataArray[e.surfaceIndex]!==e.sourceMetadata||!Ye(e.metadata,e.sourceMetadata)||!q(e.metadata)||!$e(e.volumeDescriptor,e.volumeDescriptorSnapshot))throw TypeError(`participating medium route authority changed after descriptor creation`);if(n.renderField.schroederSpatialSourceFamily&&!ae(e.volumeDescriptor,{device:t.device,sourceFamily:n.renderField.schroederSpatialSourceFamily}))throw TypeError(`participating medium successor lineage expired before packing`)}return n}function it(e){try{d(e)}catch{}}function at(e,t,n,r,i){let a={active:!0,runtime:e,runtimeRecord:t,descriptor:n,descriptorRecord:r,...i},o={schema:N,ok:!0,status:Me,resolution:n.resolution,dims:n.dims,routeCount:n.routeCount,collectiveSurfaceCount:n.collectiveSurfaceCount,consumedSurfaceIndices:n.consumedSurfaceIndices,opticalStateIds:n.opticalStateIds,opticalTexture:i.opticalTexture,scatteringTexture:i.scatteringTexture,drawIndirectBuffer:i.drawIndirectBuffer,drawIndirectOffsetBytes:0,drawCountMode:`gpu-indirect-not-read-back`,sourceBufferConsumptionEncoded:!0,sourceReleaseBoundary:n.sourceReleaseBoundary,readback:!1,fullReadback:!1,get destroyed(){return!a.active},destroy(){return lt(o)}};return a.frame=o,Ve.set(o,a),t.frames.add(o),Object.freeze(o)}async function ot(t,n,r){let i=rt(t);if(!H(n)||typeof n.clearBuffer!=`function`||typeof n.beginComputePass!=`function`)throw TypeError(`participating medium pack requires a GPUCommandEncoder`);let a=X(r,i),o=await i.packPipelinePromise;rt(t),X(r,i);let s=a.resolution,c={size:{width:s,height:s,depthOrArrayLayers:s},dimension:`3d`,format:F,mipLevelCount:1,sampleCount:1,usage:R.STORAGE_BINDING|R.TEXTURE_BINDING},l=[];try{let u=i.device.createTexture({...c,label:`ulg-sph-participating-medium-optical-volume`});l.push(u);let d=i.device.createTexture({...c,label:`ulg-sph-participating-medium-scattering-volume`});l.push(d);let p=u.createView({dimension:`3d`}),m=d.createView({dimension:`3d`}),h=je(i.device,{bucketKey:`ulg-sph-participating-medium-route-rows`,label:`ulg-sph-participating-medium-route-rows`,size:a.routeRowsBytes.byteLength,usage:L.STORAGE|L.COPY_DST});l.push(h);let _=je(i.device,{bucketKey:`ulg-sph-participating-medium-pack-params`,label:`ulg-sph-participating-medium-pack-params`,size:z,usage:L.UNIFORM|L.COPY_DST});l.push(_);let v=je(i.device,{bucketKey:`ulg-sph-participating-medium-draw-indirect`,label:`ulg-sph-participating-medium-draw-indirect`,size:4*Uint32Array.BYTES_PER_ELEMENT,usage:L.STORAGE|L.INDIRECT|L.COPY_DST});l.push(v);let y=je(i.device,{bucketKey:`ulg-sph-participating-medium-render-uniforms`,label:`ulg-sph-participating-medium-render-uniforms`,size:Pe,usage:L.UNIFORM|L.COPY_DST});l.push(y);let b=new ArrayBuffer(z),x=new Uint32Array(b),S=new Float32Array(b);x[0]=s,x[1]=r.routeCount,x[2]=e.length/4,S[4]=i.maxOpticalDepth,S[5]=i.activityEpsilon,i.device.queue.writeBuffer(h,0,a.routeRowsBytes),i.device.queue.writeBuffer(_,0,new Uint8Array(b));let C=g(i.device,{label:`ulg-sph-participating-medium-pack-bind-group`,layout:f(o,0),entries:[{binding:0,resource:{buffer:a.fieldRowsBuffer}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:_}},{binding:3,resource:p},{binding:4,resource:m},{binding:5,resource:{buffer:v}}]});n.clearBuffer(v,0,4*Uint32Array.BYTES_PER_ELEMENT);let w=n.beginComputePass({label:`ulg-sph-participating-medium-pack-pass`});w.setPipeline(o),w.setBindGroup(0,C);let T=Math.ceil(s/4);return w.dispatchWorkgroups(T,T,T),w.end(),a.active=!1,at(t,i,r,a,{opticalTexture:u,scatteringTexture:d,opticalTextureView:p,scatteringTextureView:m,routeRowsBuffer:h,packParamsBuffer:_,drawIndirectBuffer:v,renderUniformBuffer:y,packDispatch:Object.freeze([T,T,T])})}catch(e){a.active=!1;for(let e of l)it(e);throw e}}function st(e,{inverseViewProjectionMatrix:t,cameraPositionM:n,viewportSize:r,lightDirection:i=[.38,.82,.42],lightIntensity:a=1,ambientIntensity:o=.18,stepCount:s=Le,depthEpsilon:c=1e-6,motionAgeS:l=0,motionRowCount:u=0}){let d=W(t,16),f=W(n,3),p=W(r,2),m=W(i,3),h=U(a),g=U(o),_=U(c);if(!d||!f||!p||p.some(e=>!(e>0))||!m||Math.hypot(...m)<=1e-12||!(h>=0)||!(g>=0)||!(_>=0))throw TypeError(`participating medium render uniforms are incomplete or non-finite`);let v=Math.max(Re,Math.min(ze,Math.round(U(s,Le)))),y=new Float32Array(B);y.set(d,0),y.set(f,16),y[19]=v,y.set(e.descriptorRecord.fieldMinM,20),y[23]=e.descriptorRecord.cellEdgeM,y.set(e.descriptorRecord.fieldMaxM,24),y[27]=g;let b=Math.hypot(...m);y[28]=m[0]/b,y[29]=m[1]/b,y[30]=m[2]/b,y[31]=h,y[32]=p[0],y[33]=p[1],y[34]=_;let x=Number.isFinite(Number(l))&&Number(l)>0?Number(l):0,S=Number.isSafeInteger(Number(u))&&Number(u)>0?Number(u):0;return y[36]=S>0?x:0,y[37]=e.descriptor.routeCount||0,y[38]=e.descriptor.resolution||0,y[39]=S,e.runtimeRecord.device.queue.writeBuffer(e.renderUniformBuffer,0,y),Object.freeze({stepCount:v,viewportSize:Object.freeze([...p]),readback:!1})}async function ct(e,t,{packedFrame:n=null,inverseViewProjectionMatrix:r=null,cameraPositionM:i=null,viewportSize:a=null,depthTextureView:o=null,lightDirection:s=[.38,.82,.42],lightIntensity:c=1,ambientIntensity:l=.18,stepCount:u=Le,depthEpsilon:d=1e-6,motionField:p=null,motionAgeS:m=0,decoupledBurstBypass:h=!1}={}){let g=rt(e),_=Ve.get(n);if(!_||!_.active||_.runtime!==e||!H(t)||typeof t.setPipeline!=`function`||typeof t.setBindGroup!=`function`||typeof t.drawIndirect!=`function`||!H(o))throw TypeError(`participating medium render requires a live packed frame, pass, and depth view`);let v=await g.renderPipelinePromise;if(rt(e),!_.active)throw TypeError(`participating medium packed frame was destroyed before rendering`);let y=p?.buffer&&p?.destroyed!==!0?p.buffer:g.emptyMotionBuffer,b=y===g.emptyMotionBuffer?0:Math.max(0,Math.floor(Number(p?.rowCount)||0)),x=globalThis.__ulgDecoupledPresentationBypassBurst;h&&(globalThis.__ulgDecoupledPresentationBypassBurst=!0);let S;try{S=st(_,{inverseViewProjectionMatrix:r,cameraPositionM:i,viewportSize:a,lightDirection:s,lightIntensity:c,ambientIntensity:l,stepCount:u,depthEpsilon:d,motionAgeS:m,motionRowCount:b})}finally{h&&(globalThis.__ulgDecoupledPresentationBypassBurst=x)}let C=_.cachedRenderBindGroup;return(!C||_.cachedRenderDepthView!==o||_.cachedRenderMotionBuffer!==y)&&(C=g.device.createBindGroup({label:`ulg-sph-participating-medium-render-bind-group`,layout:f(v,0),entries:[{binding:0,resource:{buffer:_.renderUniformBuffer}},{binding:1,resource:_.opticalTextureView},{binding:2,resource:_.scatteringTextureView},{binding:3,resource:g.sampler},{binding:4,resource:o},{binding:5,resource:{buffer:y}},{binding:6,resource:{buffer:_.routeRowsBuffer}}]}),_.cachedRenderBindGroup=C,_.cachedRenderDepthView=o,_.cachedRenderMotionBuffer=y),t.setPipeline(v),t.setBindGroup(0,C),t.drawIndirect(_.drawIndirectBuffer,0),Object.freeze({status:`participating-medium-render-encoded`,routeCount:n.routeCount,consumedSurfaceIndices:n.consumedSurfaceIndices,drawCountMode:n.drawCountMode,readback:!1,...S})}function lt(e){let t=Ve.get(e);if(!t||!t.active)return!1;t.active=!1,t.runtimeRecord.frames.delete(e);for(let e of[t.opticalTexture,t.scatteringTexture,t.routeRowsBuffer,t.packParamsBuffer,t.drawIndirectBuffer,t.renderUniformBuffer])it(e);return!0}var ut=`peercompute.ulg.worker-offscreen-resident-isosurface-presentation.v0`,dt=`peercompute.ulg.worker-offscreen-resident-isosurface-request.v0`,ft=`worker-offscreen-resident-isosurface-presentation-enqueued`,pt=`worker-offscreen-resident-isosurface-presentation-rendered`,mt=`worker-offscreen-resident-isosurface-presentation-failed`,ht=`worker-offscreen-resident-isosurface-presentation-superseded`,gt=`worker-owned-true-isosurface`,_t=`peercompute.ulg.worker-offscreen-resident-isosurface-presentation-frame.v0`,vt=`peercompute.ulg.sph-gpu-render-field.v1`,yt=1e3/60;function bt(e){let t=new Float32Array(16);for(let n=0;n<16;n+=1)t[n]=Number(e[n])||0;for(let e=0;e<4;e+=1){let n=e*4;t[n+2]=.5*t[n+2]+.5*t[n+3]}return t}var xt=`no-full-readback`,St=`gpu-conservative-no-readback`,Ct=`depth24plus`,wt=`peercompute.ulg.worker-participating-medium-presentation.v0`,Tt=`not-requested`,Et=P.ready,Dt=P.empty,Ot=P.blocked,kt=Object.freeze([`ordered-isosurface-and-overlay`]),At=Object.freeze([`opaque-isosurface`,`depth-clipped-participating-medium`,`transparent-isosurface-and-overlay`]),jt=4,Mt=8,Nt=64,Pt=128,Ft=class extends Error{};`${ye}`;function Z(){return globalThis.performance?.now?.()??Date.now()}function It(e,t){return globalThis.GPUBufferUsage?.[e]??t}function Q(e){return!!(e&&typeof e==`object`&&(e.constructor?.name===`GPUBuffer`||typeof e.mapAsync==`function`||typeof e.getMappedRange==`function`))}function Lt({device:e,retained:t}={}){let n=t?.residentProductMass??null;if(!n)return Object.freeze({productEventBuffer:null,productEventSource:null,productEventCount:0,productEventLiveCountDescriptor:null});let r=n.productEventBuffer??null,i=Number(n.productEventRowCount),a=Number(n.productEventRowCapacity??n.productEventRowCount);if(!(r||n.productEventLiveCountAuthority||oe(n)||Number.isFinite(i)&&i>0||Number.isFinite(a)&&a>0))return Object.freeze({productEventBuffer:null,productEventSource:null,productEventCount:0,productEventLiveCountDescriptor:null});let o=r?k(n,e):null,s=o?.expectedRowCapacity??0,c=s*D*Float32Array.BYTES_PER_ELEMENT;if(n.productEventBufferRetained!==!0||!r||!o||!se(o,{handle:n,device:e})||o.hostObserved!==!1||!Number.isSafeInteger(s)||s<=0||o.rowCapacity!==s||o.expectedRowStrideVec4!==D/4||o.rowStrideFloats!==D||!Number.isSafeInteger(i)||i!==s||!Number.isSafeInteger(a)||a!==s||!(Number(r.size)>=c))throw TypeError(`worker-owned isosurface requires an exact retained product-event buffer and authenticated GPU live-count capacity`);return Object.freeze({productEventBuffer:r,productEventSource:n,productEventCount:s,productEventLiveCountDescriptor:o})}function Rt(e){if(!e)return null;if(!Object.hasOwn(e,`__ulgActiveBorrowCount`))throw TypeError(`worker-owned isosurface requires a borrowable retained product-event source`);let t=Math.max(0,Math.floor(Number(e.__ulgActiveBorrowCount)||0));if(e.__ulgActiveBorrowCount=t+1,Number(e.__ulgActiveBorrowCount)!==t+1)throw TypeError(`worker-owned isosurface could not pin its retained product-event source`);let n=!1;return()=>n?!1:(n=!0,e.__ulgActiveBorrowCount=Math.max(0,(Number(e.__ulgActiveBorrowCount)||0)-1),!0)}function zt(e,t){if(!n(t))return null;let r=t?.dispersedMediumOptics??null,i=Number(t?.particleCount),a=Number(r?.rowCount),o=Number(r?.rowStrideFloats),c=Number(r?.bufferByteLength),l=a*o*Float32Array.BYTES_PER_ELEMENT;if(!r||r.ownsBuffer!==!0||r.destroyed===!0||t.ownsDispersedMediumOpticsBuffer!==!0||t.dispersedMediumOpticsAuthority!==r.authority||t.dispersedMediumOpticsBuffer!==r.buffer||t.dispersedMediumOpticsRowCount!==r.rowCount||t.dispersedMediumOpticsRowStrideFloats!==r.rowStrideFloats||t.dispersedMediumOpticsBufferByteLength!==r.bufferByteLength||!Number.isSafeInteger(i)||i<=0||r.particleCount!==i||!Number.isSafeInteger(a)||a!==i||!Number.isSafeInteger(o)||o<=0||!Number.isSafeInteger(c)||c<=0||c!==l||!Number.isSafeInteger(Number(r.buffer?.size))||Number(r.buffer?.size)!==c)throw TypeError(`worker-owned isosurface rejected torn dispersed-medium particle-upload aliases`);return Object.freeze({sidecar:r,release:s(e,r)})}function Bt(e){if(!e||typeof e!=`object`)throw TypeError(`worker-owned isosurface requires object surface metadata`);let t={...e};return(Array.isArray(e.boundsCenterM)||ArrayBuffer.isView(e.boundsCenterM))&&(t.boundsCenterM=Object.freeze(Array.from(e.boundsCenterM))),(Array.isArray(e.colorLinear)||ArrayBuffer.isView(e.colorLinear))&&(t.colorLinear=Object.freeze(Array.from(e.colorLinear))),(Array.isArray(e.opticalScatteringSourceLinear)||ArrayBuffer.isView(e.opticalScatteringSourceLinear))&&(t.opticalScatteringSourceLinear=Object.freeze(Array.from(e.opticalScatteringSourceLinear))),e.opticalState&&typeof e.opticalState==`object`&&(t.opticalState=Object.freeze({...e.opticalState})),Object.freeze(t)}function $(e,t){if(!(Array.isArray(e)||ArrayBuffer.isView(e))||e.length!==t)return null;let n=Array.from(e,Number);return n.every(Number.isFinite)?n:null}function Vt(e){let t=$(e,16);if(!t)return null;let n=Array.from({length:4},(e,n)=>Array.from({length:8},(e,r)=>r<4?t[r*4+n]:+(r-4===n)));for(let e=0;e<4;e+=1){let t=e;for(let r=e+1;r<4;r+=1)Math.abs(n[r][e])>Math.abs(n[t][e])&&(t=r);let r=n[t][e];if(!Number.isFinite(r)||Math.abs(r)<=1e-12)return null;t!==e&&([n[e],n[t]]=[n[t],n[e]]);for(let t=0;t<8;t+=1)n[e][t]/=r;for(let t=0;t<4;t+=1){if(t===e)continue;let r=n[t][e];if(r!==0)for(let i=0;i<8;i+=1)n[t][i]-=r*n[e][i]}}let r=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1){let i=n[e][t+4];if(!Number.isFinite(i))return null;r[t*4+e]=i}return r}function Ht(e){if(e?.collectiveOpticalRoute===!0||e?.collectiveOpticalRouteSchema!=null||e?.collectiveOpticalRouteKey!=null||e?.collectiveOpticalRouteId!=null)return!0;if(e?.opticalStateId==null)return!1;let t=Number(e?.opticalStateId);return!Number.isSafeInteger(t)||t!==0}function Ut(e){let t=e?.participatingMedium??null,n=t?.status??Tt,r=n===Et&&!!t?.packedFrame,i=Math.max(0,Number(t?.collectiveSurfaceCount)||0);return Object.freeze({schema:wt,status:n,presentationComposition:i>0?`marching-cubes-isosurfaces-plus-participating-medium`:`marching-cubes-isosurfaces`,marchingCubesSurfaceCount:e?.surfaces?.length??0,collectiveOpticalSurfaceCount:i,participatingMediumAggregateDrawCount:+!!r,collectiveOpticalShellFallbackCount:0,participatingMediumDepthClipped:r,participatingMediumPremultipliedAlpha:r,presentationPassOrder:e?.presentationPassOrder??(r?At:kt)})}function Wt(e){let t=Math.max(0,Number(e?.drawMotionAgeS)||0),n=Number(e?.motionPacing?.maxSimulationAgeS)||0;if(!(t>0)||!(n>0))return t;let r=n*.65;return r*(1-Math.exp(-t/r))}function Gt(e={},t={}){let n=t.metadata||{},r=t.translation?.positionTransform||t.descriptor?.positionTransform||{},i=new Float32Array(44),a=$(e.viewProjectionMatrix,16)||[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];i.set(a,0);let o=$(r.originM,3)||[0,0,0];i.set(o,16),i[19]=Number(r.scaleM)||1;let s=Number.isFinite(Number(r.gridBias))?Number(r.gridBias):-.5;i[20]=s,i[21]=s,i[22]=s;let c=Math.max(0,Number(n.transparencyClassId)||0),l=Math.max(0,Number(n.phaseId)||0),u=Number(n.opticalResponseAuthorityFlag)>0,d=c>.5&&c<1.5||l>2.5&&l<3.5,f=Number(n.opticalEffectiveOpacity);i[23]=u&&d?Math.min(1,Math.max(0,Number.isFinite(f)?f:0)):1;let p=$(n.colorLinear,3)||[.72,.82,.94];i.set(p,24);let m=Number(n.opticalRoughness);if(i[27]=Number.isFinite(m)?Math.min(1,Math.max(.05,m)):c>0?.12:.42,i.set($(e.cameraPositionM,3)||[0,0,0],28),i[31]=Math.max(0,Number(n.emissiveTemperatureK)||0),i[32]=c,i[33]=l,i[34]=Number(n.depthWriteFlag)===0?0:1,i[35]=+!!u,e.motionField?.buffer){let n=new Uint32Array(i.buffer);n[36]=t.descriptor?.fieldOffset??0,n[37]=t.metadata?.resolution??0,n[38]=e.motionField.rowCount,i[40]=Wt(e),i[41]=Math.abs(i[19])}return i}function Kt(e=[]){let t=(Array.isArray(e)?e:[]).map(e=>e?.metadata??e).filter(Boolean).filter(e=>{let t=Number(e.transparencyClassId)||0,n=Number(e.phaseId)||0;return t>.5&&t<1.5||n>2.5&&n<3.5}),n=t.filter(e=>Number(e.opticalResponseAuthorityFlag)>0),r=n.filter(e=>Number(e.opticalEffectiveOpacity)>0);return Object.freeze({schema:`peercompute.ulg.worker-isosurface-optical-presentation.v0`,status:t.length===0?`no-gas-surfaces`:n.length===t.length?`all-gas-surfaces-closure-governed`:`gas-surface-optical-authority-incomplete`,gasSurfaceCount:t.length,closureGovernedGasSurfaceCount:n.length,visibleClosureGasSurfaceCount:r.length,opticallyThinHiddenGasSurfaceCount:n.length-r.length,allGasSurfacesClosureGoverned:t.length>0&&n.length===t.length,heuristicGasOpacityUsed:t.length>n.length,opticalProvenanceSources:[...new Set(n.map(e=>e.opticalProvenanceSource).filter(Boolean))].sort()})}function qt(e){return{errorName:e instanceof Error?e.name:null,errorMessage:e instanceof Error?e.message:String(e),errorStack:e instanceof Error?String(e.stack||``).slice(0,2e3):null}}function Jt(e={}){return Object.freeze({schema:ut,presentationGeometry:gt,sameDevicePresentation:!0,gpuToCpuReadbackBytes:0,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,authoritativeStateMutation:!1,scientificValidation:!1,sphValidation:!1,fullPhysicsValidation:!1,...e})}function Yt({request:e=null,retained:t=null}={}){let n=e?.surfaceTable,r=$(e?.viewProjectionMatrix,16),i=$(e?.cameraPositionM,3),a=[],o=null;try{o=fe(e?.nativeSurfaceMaterial)}catch{a.push(`native-surface-material`)}return e?.schema!==`peercompute.ulg.worker-offscreen-resident-isosurface-request.v0`&&a.push(`request-schema`),e?.enabled!==!0&&a.push(`request-disabled`),(n?.schema!==vt||!(n?.records instanceof Float32Array)||!Array.isArray(n?.metadata)||n.metadata.length!==Number(n.surfaceCount)||n.surfaceCount<=0||n.totalFieldCells<=0)&&a.push(`surface-table`),r||a.push(`view-projection`),i||a.push(`camera-position`),Number.isFinite(Number(e?.fieldPadding))||a.push(`field-padding`),Number(e?.refEdgeM)>0||a.push(`reference-edge`),(t?.status!==`worker-retained-particle-state-ready`||t?.sameWorkerPrivateReferences!==!0||t?.postMessageTransportAllowed!==!1)&&a.push(`same-worker-retained-authority`),(!t?.sphParticleState||!t?.mlsMpmParticleState||!t?.sphParticleUpload||!t?.mlsMpmParticleUpload||!t?.successorSourceFamily&&t?.executionMode!==`tier0-fused-resident-sequence`)&&a.push(`retained-private-references`),(!Q(t?.sourceStateBuffer)||!Q(t?.sourceThermoBuffer)||!Q(t?.sourceMechanicsBuffer)||!Q(t?.sourceIdentityBuffer))&&a.push(`retained-gpu-buffers`),Object.freeze({ok:a.length===0,status:a.length===0?`worker-owned-isosurface-admission-ready`:`worker-owned-isosurface-admission-blocked`,reason:a.length===0?null:a.join(`,`),blockers:Object.freeze(a),surfaceCount:Math.max(0,Math.floor(Number(n?.surfaceCount)||0)),totalFieldCells:Math.max(0,Math.floor(Number(n?.totalFieldCells)||0)),particleCount:Math.max(0,Math.floor(Number(t?.particleCount)||0)),viewProjectionMatrix:r,cameraPositionM:i,nativeSurfaceMaterial:o})}function Xt(e={}){return[e.surfaceIndex??0,e.surfaceKey??``,...e.dims||[],...e.scalarStrides||[],e.scalarOffset??0,e.scalarBufferByteLength??0,e.normalSign??-1,e.scalarType??`f32`].join(`|`)}function Zt(e){return S({device:e.device,scalarBuffer:e.scalarBuffer,dims:e.dims,scalarStrides:e.scalarStrides,scalarOffset:e.scalarOffset,bufferByteLength:e.scalarBufferByteLength,scalarType:e.scalarType||`f32`,normalSign:e.normalSign,label:e.label||`ulg-worker-isosurface-${e.surfaceKey||e.surfaceIndex||0}`,source:e.source||`ulg-render-field-density-storage-buffer`})}function Qt(e){return e?.extensionExecution||null}function $t(e,t){try{e?.releaseTemperatureRows?.()}catch{}try{e?.translation?.destroyExtensionSurfaceBuffers?.({force:!0,releaseLeases:!0,reason:t})}catch{}try{e?.rawExecution?.result?.release?.()}catch{}try{d(e?.uniformBuffer)}catch{}}function en({device:e,context:t,format:n,depthFormat:s=Ct,getDepthView:u,getDepthTexture:d=null,getViewportSize:f=null,drawOverlay:h=null,onTerminal:g=null,onFrameSubmitted:v=null,waitForPresentationOpportunity:S=null,getFramebufferEpoch:D=null,nextPresentationQueueCompletionSerial:ae=null,temporalNowMs:O=Z,presentationPauseClock:oe=Se(),captureRenderRows:se=x,buildRenderField:k=w,buildPresentationFrame:fe=null,createNativeSurfaceMaterial:ye=_e,createParticipatingMediumDescriptor:Te=et,createParticipatingMediumGpu:De=nt,encodeParticipatingMediumPack:Oe=ot,encodeParticipatingMediumRender:ke=ct,destroyParticipatingMediumPackedFrame:je=lt}={}){if(!e?.createBuffer||!e?.queue?.submit)throw TypeError(`worker-owned isosurface presenter requires a WebGPU device`);if(!t?.getCurrentTexture||!n)throw TypeError(`worker-owned isosurface presenter requires a configured WebGPU canvas context`);if(typeof u!=`function`)throw TypeError(`worker-owned isosurface presenter requires a depth-view provider`);if(typeof D!=`function`)throw TypeError(`worker-owned isosurface presenter requires a framebuffer-epoch provider`);let j=!1,M=0,N=0,P=!1,Me=null,F=null,I=null,L=null,R=null,Ne=0,z=!0,B=0,Pe=new AbortController,Fe=null,Ie=null,Le=null,Re=null,ze=null,Be=0,V=0,Ve=null,He=null,Ue=null,H=Promise.resolve(),U=null,W=null,We=()=>{U?.abort(),W?.abort()},Ge=null,G=null,K=0,Ke=null,qe=new Set,Je=null,Ye=0,Xe=null,Ze=!1,Qe=0,q=0,J=0,$e=0,Y=0,tt=null,rt=null,X=null,it=null,at=new Set,st=(e=!1)=>{if(at.size!==0){for(let t of[...at])if(e||q>=t.targetSerial){at.delete(t);try{t.wake(q)}catch{}}}},dt=async(e=50)=>{let t=it;return t?(await Promise.race([t,new Promise(t=>globalThis.setTimeout(t,e))]),!0):!1},gt=async({afterSerial:t=q,timeoutMs:n=14,force:r=!1}={})=>{let i=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,a=()=>!!(i&&!j&&z&&L?.motionField?.buffer&&L?.motionPacing&&L.invalidationEpoch===N&&(L.lastDisplayedMotionAgeS||0)<L.motionPacing.maxSimulationAgeS);if(!a())return q;let o=await dt(18);if(o&&!a())return q;let s=!r&&(J>=7||o&&J>=5),c=r?J>=22?2:1:J<5?0:s?Math.min(2,Math.max(1,Math.ceil((J-5)/10))):1,l=(s||r?Math.max(t,q):t)+c;if(c<=0||q>=l)return q;let u=Math.max(Number(n)||12,Math.min(24,12+c*6)),d=Math.max(4,Math.min(24,u));return new Promise(e=>{let t=!1,n=null,r={targetSerial:l,wake:()=>{t||(t=!0,at.delete(r),n!=null&&globalThis.clearTimeout(n),e(q))}};at.add(r),n=globalThis.setTimeout(r.wake,d)})},vt=new Map,yt=(e,t,n={})=>{try{g?.(Jt({status:t,requestGeneration:e.generation,sourceCapturedBeforePhysicsContinuation:!0,...e.receiptFields,...n,updatedAtMs:Z()}))}catch{}},wt=(t,n)=>{if(!t)return;let r=()=>{try{t.destroyRenderRowsBuffer?.({reason:n})}catch{try{t.destroyRenderRowsBuffer?.()}catch{}}};try{y(e,r)}catch{r()}},Tt=e=>!e||e.productEventSourceBorrowReleased?!1:(e.productEventSourceBorrowReleased=!0,e.releaseProductEventSourceBorrow?.()===!0),kt=e=>!e||e.dispersedMediumSourceBorrowReleased?!1:(e.dispersedMediumSourceBorrowReleased=!0,e.releaseDispersedMediumSourceBorrow?.()===!0),At=e=>{if(!e?.ledgerParcelsBorrow)return;let t=e.ledgerParcelsBorrow;e.ledgerParcelsBorrow=null,t.release()},Q=(t,n)=>{if(!t)return;if(Re?.releaseFrame(t),t.motionField){let n=t.motionField;t.motionField=null,y(e,()=>n.destroy())}for(let e of t.surfaces||[])$t(e,n);let r=t.participatingMedium;if(r?.packedFrame&&r.released!==!0){r.released=!0;try{je(r.packedFrame)}catch{}}},Gt=t=>{let n=R;R=null,n&&vn(()=>{y(e,()=>Q(n.frame,t))}).catch(()=>{})},en=t=>{if(t)try{y(e,()=>t.destroy())}catch{t.destroy()}},tn=()=>(Xe||=De(e,{colorFormat:n,depthFormat:s}),Xe),nn=()=>(Re||=ye({device:e,format:n,depthFormat:s,onAppearanceReady(){j||Rn({reason:`worker-native-appearance-ready`}).catch(()=>{})}}),Re),rn=async e=>{if(!(!e||e.released)){e.released=!0;try{await e.wrapper?.adapter?.release?.({destroyDevice:!1})}catch{}}},an=async()=>{let e=[...vt.values()];vt.clear(),await Promise.all(e.map(rn))},on=async t=>Je&&Ye>=t?Je:(await an(),Je?.destroy?.(),Ye=Math.max(4,Math.ceil(t)),Je=e.createBuffer({label:`ulg-worker-owned-isosurface-render-field`,size:Ye,usage:It(`STORAGE`,Pt)|It(`COPY_SRC`,jt)|It(`COPY_DST`,Mt)}),Je),sn=async t=>{let n=Xt(t),r=vt.get(n);if(r&&!r.released&&r.scalarBuffer===t.scalarBuffer)return r;r&&await rn(r);let i=Zt(t),a=E({device:e,volume:i,adapterId:`webgpu-marching-cubes.buffer-volume.v0`,adapterFactory({device:e,volume:t}){return C({device:e,volume:t,adapterId:`webgpu-marching-cubes.buffer-volume.v0`})}}),o={signature:n,scalarBuffer:t.scalarBuffer,volume:i,wrapper:a,released:!1};return vt.set(n,o),o},cn=e=>[...e.surfaces||[]].sort((t,n)=>{let r=e=>e.translation?.surfaceDraw?.surfaces?.[0]||e.metadata||{},i=e=>Number.isFinite(Number(r(e).renderOrder))?Number(r(e).renderOrder):Number(r(e).transparencyClassId)||0,a=t=>{let n=$(r(t).boundsCenterM,3),i=$(e.cameraPositionM,3);return n&&i?n.reduce((e,t,n)=>e+(t-i[n])**2,0):0};return i(t)-i(n)||(me(t)===`opaque`?a(t)-a(n):a(n)-a(t))}),ln=null,un=null,dn=Object.freeze({h2o:[.78,.9,.98],ice:[.78,.9,.98],fe:[.55,.56,.6]}),fn=(t,r)=>{if(r?.solidRigidIsosurfaceSplatted===!0)return!1;let i=r?.solidRigidFamily??l(e);return!i||i.destroyed||i.device!==e||!Array.isArray(r.viewProjectionMatrix)?!1:(ln??=Ee(e,{colorFormat:n,depthFormat:s}),ln.draw(t,i,{viewProjection:bt(r.viewProjectionMatrix),colorLinear:dn[String(i.materials?.[0]).toLowerCase()]??[.7,.7,.72]}),!0)},pn=(t,a)=>{let o=a?.deformableSolidFamily??r(e);if(!o||o.destroyed||o.device!==e||!Array.isArray(a.viewProjectionMatrix))return!1;un??=i(e,{colorFormat:n,depthFormat:s});let c=bt(a.viewProjectionMatrix);for(let e of o.entries)un.draw(t,e.stage,{viewProjection:c,colorLinear:dn[String(e.material).toLowerCase()]??[.76,.58,.36]});return!0},mn=async(i,{viewProjectionMatrix:a=i.viewProjectionMatrix,cameraPositionM:o=i.cameraPositionM,reason:c=`worker-owned-isosurface-frame`,allowLaggedGeneration:l=!1,requiresVisibleFrame:m=!1,requiresRecoverableFrame:g=!1,playbackRevision:_=null,motionOnly:y=!1,submissionBoundary:x=null,onSubmissionQueued:C=null,submissionDeadlineMs:w=null,expectedFramebufferEpoch:T=null,signal:E=null,motionAgeS:ee=i.lastDisplayedMotionAgeS||0}={})=>{let te=!1,ne=()=>!!(!j&&E?.aborted!==!0&&(te||w==null||Number.isFinite(w)&&O()<=w)&&(_==null||_===B)&&(!y||z)&&i?.invalidationEpoch===N&&(T==null||Number(D())===T)&&i.generation>=Be&&(!m||L===i)&&(!g||R?.frame===i)&&(M===i.generation||l===!0));if(!ne())return!1;let re=i.participatingMedium?.status===Et?i.participatingMedium.packedFrame:null,ie=re?tn():null;if(await Promise.all([nn().ready,ie?.ready]),!ne())return!1;let oe=Fe||$(a,16),se=Ie||$(o,3);oe&&(i.viewProjectionMatrix=[...oe]),se&&(i.cameraPositionM=[...se]);let k=nn(),fe=typeof f==`function`?null:t.getCurrentTexture(),ge=$(typeof f==`function`?f():[fe?.width,fe?.height],2);if(!ge||ge.some(e=>!(e>0)))throw Error(`native material presentation requires a positive viewport`);let _e;do if(_e=Le,i.nativeSurfaceAppearance=_e||i.request.nativeSurfaceMaterial,await k.prepare(i,ge),!ne())return!1;while(_e!==Le);Fe&&(i.viewProjectionMatrix=[...Fe]),Ie&&(i.cameraPositionM=[...Ie]);let ye=Vt(i.viewProjectionMatrix);if(!ye)throw Error(`native material requires an invertible camera`);ee=Math.max(ee,i.lastDisplayedMotionAgeS||0),i.drawMotionAgeS=ee;let be=!Ze&&typeof e.pushErrorScope==`function`&&typeof e.popErrorScope==`function`,xe=!1,Se=async()=>xe?(xe=!1,e.popErrorScope()):null,Ce,A,we;if(Number(i?.producerRequiredFlushCount)>0){let t=b(e);t.flushCount<i.producerRequiredFlushCount&&t.hasHeldWork&&p(e,`isosurface-producer-dependency`),i.producerRequiredFlushCount=0}be&&(e.pushErrorScope(`validation`),xe=!0);let Te=!x&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,Ee=e=>{if(!Te)return e();let t=globalThis.__ulgDecoupledPresentationBypassBurst;globalThis.__ulgDecoupledPresentationBypassBurst=!0;try{return e()}finally{globalThis.__ulgDecoupledPresentationBypassBurst=t}};try{let a=e.createCommandEncoder({label:`ulg-worker-owned-isosurface-presentation`}),o=t.getCurrentTexture(),c=o.createView(),l=u(),f=cn(i),p=[`opaque-isosurface`],m=(e,t,n={})=>{if(k.draw(e,i,t,{inverse:ye,...n})!==!0)throw Error(`native isosurface draw is missing mandatory GPU buffers`)};if(Ee(()=>{let t=a.beginRenderPass({label:`ulg-worker-owned-isosurface-opaque-pass`,colorAttachments:[{view:c,clearValue:k.clearValue(i),loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:l,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});try{k.drawBackground(t,i);let n=i?.deformableSolidFamily??r(e),a=n&&!n.destroyed&&n.device===e&&Array.isArray(i.viewProjectionMatrix)?new Set(n.entries.map(e=>Number(e.domainId)).filter(e=>Number.isFinite(e)&&e>0)):null;for(let e of f)me(e)===`opaque`&&(a&&Number(e?.metadata?.phaseId)===1&&a.has(Number(e?.metadata?.renderDomainId))||m(t,e));fn(t,i),pn(t,i)}finally{t.end()}let u=f.filter(e=>me(e)===`refractive`);u.length&&p.push(`refractive-isosurface`);for(let t of u){k.copySceneColor(a,o);let r=typeof d==`function`?d():null,u=!!(r&&typeof k.copyOpaqueDepth==`function`&&k.copyOpaqueDepth(a,r)!==!1),f=a.beginRenderPass({label:`ulg-worker-owned-isosurface-refractive-backface-pass`,colorAttachments:[],depthStencilAttachment:{view:k.backDepthView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});try{m(f,t,{backface:!0})}finally{f.end()}let p=a.beginRenderPass({label:`ulg-worker-owned-isosurface-refractive-pass`,colorAttachments:[{view:c,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:l,depthLoadOp:`load`,depthStoreOp:`store`}});try{m(p,t,{refractive:!0,hasOpaqueDepth:u});let r=i?.request?.nuclearCherenkovSources;if(i?.request&&`nuclearCherenkovSources`in i.request&&!(r?.sources?.length>0))pe(e)?.activeSourceCount>0&&ve(e);else{let a=pe(e);if(r?.sources?.length>0&&!(a?.activeSourceCount>0)&&(de(e,{nuclearDescriptor:r}),a=pe(e)),a?.activeSourceCount>0&&a.cherenkovSourcesBuffer){ze??=he(e,{colorFormat:n,depthFormat:s});let r=k.getSurfaceDrawResources?.(i,t),o=t.translation?.surfaceVertices,c=t.translation?.surfaceDraw?.drawIndirectRowsBuffer;r?.opticalRecordsBuffer&&o&&c&&t.uniformBuffer&&ze.draw(p,{compactPositionRowsBuffer:o.compactPositionRowsBuffer,compactNormalRowsBuffer:o.compactNormalRowsBuffer,drawIndirectRowsBuffer:c,cameraUniformBuffer:t.uniformBuffer,opticalRecordsBuffer:r.opticalRecordsBuffer,motionFieldBuffer:i.motionField?.buffer??null,motionUniformBuffer:r.motionUniformBuffer??null,backDepthView:k.backDepthView(),cherenkovSourcesBuffer:a.cherenkovSourcesBuffer})}}}finally{p.end()}}}),re){p.push(`depth-clipped-participating-medium`);let e=a.beginRenderPass({label:`ulg-worker-owned-participating-medium-pass`,colorAttachments:[{view:c,loadOp:`load`,storeOp:`store`}]});try{await ke(ie,e,{packedFrame:re,inverseViewProjectionMatrix:ye,cameraPositionM:i.cameraPositionM,viewportSize:ge,depthTextureView:l,lightDirection:[.38,.82,.42],motionField:i.motionField,motionAgeS:Wt(i),decoupledBurstBypass:Te})}finally{e.end()}}if(p.push(`transparent-isosurface-and-overlay`),Ee(()=>{let e=a.beginRenderPass({label:`ulg-worker-owned-isosurface-transparent-overlay-pass`,colorAttachments:[{view:c,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:l,depthLoadOp:`load`,depthStoreOp:`discard`}});try{for(let t of f)me(t)===`vapor`&&m(e,t);h?.(e,i.viewProjectionMatrix,i.boxDimsM)}finally{e.end()}}),we=Object.freeze(p),!ne())return await Se(),!1;if(Ce=Number(D()),!Number.isSafeInteger(Ce)||Ce<=0)throw Error(`worker-owned isosurface framebuffer epoch is unavailable`);let g=a.finish();if(A=Z(),Number(D())!==Ce||!ne())return await Se(),!1;Ee(()=>{e.queue.submit([g])}),te=!0,q+=1,st(),i.lastSubmittedMotionAgeS=ee,Be=Math.max(Be,i.generation);let _=xe?await Se():null;if(_)throw Error(_.message||String(_));be&&(Ze=!0)}catch(e){try{await Se()}catch{}throw e}if(!ne()||Number(D())!==Ce)return!1;if(typeof e.queue?.onSubmittedWorkDone!=`function`)throw Error(`worker-owned isosurface presentation queue completion is unavailable`);let De=typeof ae==`function`?Number(ae()):Qe+1;if(!Number.isSafeInteger(De)||De<=Qe)throw Error(`worker-owned isosurface presentation queue completion serial did not advance`);Qe=De;let Oe=Ee(()=>e.queue.onSubmittedWorkDone()),Ae=!1,je=Promise.resolve(Oe).then(()=>{Ae=!0,it===je&&(it=null)},()=>{it===je&&(it=null)});it=je;let P=(()=>{try{if(typeof S!=`function`)throw Error(`worker-owned isosurface presentation opportunity observer is unavailable`);return Promise.resolve(S({afterGpuCompletion:Oe,isCurrent:()=>ne()&&Number(D())===Ce,signal:E})).then(e=>{if(e?.available===!0&&!Ae)throw Error(`worker-owned isosurface presentation opportunity preceded GPU completion`);return e})}catch(e){return Promise.reject(e)}})();if(P.catch(()=>{}),C?.(),await Oe,!ne()||Number(D())!==Ce)return!1;let Me=Z(),F=Math.min(40,Math.max(0,Me-A));J=Math.max(F,J*.85+F*.15);let I=await P,Ne=I?.available===!1&&I.method===`worker-request-animation-frame-timeout`;if(!Ne&&(!ne()||Number(D())!==Ce))return!1;if(I?.available!==!0)throw new(Ne?Ft:Error)(`worker-owned isosurface lacked a post-GPU presentation opportunity`);let Pe=Number.isFinite(Number(I.observedAtMs))?Number(I.observedAtMs):Z(),Re=Kt(i.opticalMetadataSnapshots||i.surfaces);i.presentationPassOrder=we;let V=Ut(i),Ve=Object.freeze({presentationFrameSchema:_t,presentationFrameStatus:`worker-owned-isosurface-presentation-opportunity`,presentationFrameAdmitted:!0,nativeMaterialShader:`existing-native-compact-surface-with-retained-motion`,condensedDepthTestEnabled:!0,condensedDepthWriteEnabled:!0,vaporDepthTestEnabled:!0,vaporDepthWriteEnabled:!1,isosurfaceTemporalPresentation:ee>0,isosurfacePresentationMotionAgeS:ee,isosurfacePresentationSourceTimeS:i.sourceTimeS??null,isosurfacePresentationMotionMethod:ee>0?`bounded-gpu-field-velocity-extrapolation`:`committed-source-mesh`,presentationOnly:ee>0,authoritativeStateMutation:!1,presentationFrameGpuCompleted:!0,presentationFrameGpuCompletionMethod:`worker-device.queue.onSubmittedWorkDone`,presentationFramePresentationOpportunity:!0,presentationFramePresentationOpportunityMethod:I.method??null,presentationFrameSubmitToGpuCompleteMs:Math.max(0,Me-A),presentationFrameSubmitToPresentationOpportunityMs:Math.max(0,Pe-A),presentationQueueCompletionCount:Qe,presentationQueueCompletionSerial:De,presentationQueueCompletionMethod:`worker-device.queue.onSubmittedWorkDone`,presentationQueueCompletionScope:ue,physicsQueuePrefixCoverage:x?ce:le,physicsHostQueueFenceParticipation:x?!0:null,...x?{physicsContinuationBlocked:!0,presentationQosHostQueueFenceCount:1,motionPresentationQosBoundary:x}:{},workerFramebufferEpoch:Ce,workerOwnedOpticalPresentation:Re,workerOwnedParticipatingMediumPresentation:V,presentationComposition:V.presentationComposition,marchingCubesSurfaceCount:V.marchingCubesSurfaceCount,collectiveOpticalSurfaceCount:V.collectiveOpticalSurfaceCount,participatingMediumStatus:V.status,participatingMediumAggregateDrawCount:V.participatingMediumAggregateDrawCount,collectiveOpticalShellFallbackCount:V.collectiveOpticalShellFallbackCount,participatingMediumDepthClipped:V.participatingMediumDepthClipped,participatingMediumPremultipliedAlpha:V.participatingMediumPremultipliedAlpha,presentationPassOrder:V.presentationPassOrder});i.lastDisplayedMotionAgeS=ee;try{v?.({reason:c,generation:i.generation,surfaceCount:i.totalSurfaceCount??i.surfaces.length,sphStep:i.sphStep,...Ve})}catch{}return Ve},hn=0,gn=0,_n=null,vn=e=>{gn+=1;let t=H.then(e);return H=t.then(e=>{--gn,e&&(_n=O())},()=>{--gn}),t},yn=()=>_n==null||O()-_n>16.666666666666668,bn=(e,t)=>vn(()=>mn(e,t)),xn=e=>{if(j||!z||L!==e||!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==N||e.generation<Be)return!1;let t=A(e.motionPacing,O());return t>(e.lastDisplayedMotionAgeS||0)&&t<e.motionPacing.maxSimulationAgeS},Sn=({waitForPendingSlot:e=!1}={})=>typeof e!=`boolean`||W||!yn()&&(U||gn>0)?!1:(e||!U)&&xn(L),Cn=()=>{V+=1,Ve!=null&&globalThis.clearTimeout(Ve),Ve=null,He?.(),He=null},wn=t=>{if(Cn(),!z||!t?.motionField?.buffer||!t.motionPacing)return;let n=V,r=B,i=Pe.signal,a=()=>!j&&L===t&&z&&r===B&&t.invalidationEpoch===N&&V===n,o=Symbol(`coalesced-isosurface-temporal-frame`),s=!1,c=!1;(async()=>{for(;a();){let n=O(),l=A(t.motionPacing,n);if(l==null||s&&l>=t.motionPacing.maxSimulationAgeS)return;let u=null;if(l>(t.lastDisplayedMotionAgeS||0)){try{u=await vn(()=>{if(!a())return!1;let e=A(t.motionPacing,O());if(e==null||s&&e>=t.motionPacing.maxSimulationAgeS)return!1;let n=t.lastDisplayedMotionAgeS||0;if(!(e>n))return o;let c=Math.fround(Wt({motionPacing:t.motionPacing,drawMotionAgeS:n}));return Math.fround(Wt({motionPacing:t.motionPacing,drawMotionAgeS:e}))>c?mn(t,{reason:`worker-owned-isosurface-temporal-presentation`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,playbackRevision:r,motionOnly:!0,signal:i,motionAgeS:e}):e>=t.motionPacing.maxSimulationAgeS?!1:o})}catch(e){if(!(e instanceof Ft))throw e;if(!a())return;t.temporalPresentationError=e.message;let n=A(t.motionPacing,O());if(!Number.isFinite(n)||n>=t.motionPacing.maxSimulationAgeS)return;s=!0,u=o}if(!u||!a())return;u!==o&&(s=!1,t.temporalPresentationError=null,Tn(t,`presentation-only retained GPU field motion`,u))}if((t.lastDisplayedMotionAgeS||0)>=t.motionPacing.maxSimulationAgeS)return;let d=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,f=!!(u&&u!==o&&(Number(u.presentationFrameSubmitToPresentationOpportunityMs)>=4||d&&u.presentationFramePresentationOpportunityMethod===`worker-request-animation-frame-after-gpu-completion`)),p=Math.max(Y,$e+J),m=!!(I||F||K>0||X!=null&&t.sourceTimeS!=null&&X>=t.sourceTimeS);if(!t.buildHandoffSlowed&&m&&p>=1&&t.motionPacing&&(t.lastDisplayedMotionAgeS||0)>=t.motionPacing.maxSimulationAgeS*.5&&(t.lastDisplayedMotionAgeS||0)<t.motionPacing.maxSimulationAgeS){t.buildHandoffSlowed=!0;let e=Math.min(.2,Math.max(.12,Y*1.25/1e3,($e*2+J*1.5)/1e3)),n=be(t.motionPacing,O(),e,t.lastDisplayedMotionAgeS||0);n!==t.motionPacing&&(t.motionPacing=n)}let h=1e3/t.motionPacing.targetHz-(O()-n),g=d?0:2;!u&&!c&&(t.lastDisplayedMotionAgeS||0)===0&&h>g?(c=!0,h=g):d&&u===o&&h>1&&(h=1),(h>0||d&&!u&&c&&(t.lastDisplayedMotionAgeS||0)===0)&&!f&&a()&&await new Promise(e=>{He=e,Ve=globalThis.setTimeout(()=>{Ve=null,He=null,e()},Math.max(0,h))})}})().catch(e=>{a()&&(t.temporalPresentationError=String(e?.message||e))})},Tn=(e,t,n)=>{let r=Ut(e),i=e.surfaces.length+r.participatingMediumAggregateDrawCount;yt({generation:e.generation,receiptFields:e.receiptFields},pt,{reason:t,surfaceCount:e.totalSurfaceCount??e.surfaces.length,submittedSurfaceCount:i,activeSurfaceCount:null,indirectDrawCount:i,depthAttachmentFormat:s,depthAttachmentReady:!0,boxWireframeDrawCount:+!!e.boxDimsM,boxDimsM:e.boxDimsM?[...e.boxDimsM]:null,nonemptySurfaceCountMode:`gpu-indirect-not-read-back`,triangleCountMode:`gpu-indirect-not-read-back`,readbackMode:xt,...n})},En=(t,n,r,i)=>{let a=t.ledgerParcelsBorrow?.parcels??null;if(!a||a.device!==e||globalThis.__ulgDisableLedgerParcelOptics)return null;let o=r.surfaceTable.metadata,s=i.consumedSurfaceIndices.find(e=>Number(o[e]?.materialId)===a.vaporMaterialId),c=s==null?null:o[s],l=globalThis.__ulgLedgerParcelOptics??={frames:0,routed:0,unrouted:0};return l.frames++,c?(l.routed++,Ae({device:e,encoder:n,parcels:a,fieldRowsBuffer:i.fieldRowsBuffer,fieldOffset:Number(c.fieldOffset),resolution:Number(c.resolution),fieldPadding:Number(r.fieldPadding),refEdgeM:Number(r.refEdgeM)})):(l.unrouted++,null)},Dn=async(t,n)=>{let r=Z(),i=b(e);if((n?.dispersedMediumOptics??null)!==t.dispersedMediumOptics)throw TypeError(`worker-owned isosurface capture did not retain its exact dispersed-medium sidecar`);let a=await on(t.request.surfaceTable.totalFieldCells*ee*Float32Array.BYTES_PER_ELEMENT),o=t.productEvents,s=await k({device:e,renderRows:n.renderRows,renderRowsBuffer:n.renderRowsBuffer,renderRowsSource:n,dispersedMediumOptics:t.dispersedMediumOptics,schroederSpatialSourceFamily:n.schroederSpatialSourceFamily,surfaceTable:t.request.surfaceTable,particleCount:n.particleCount,productEventBuffer:o.productEventBuffer,productEventSource:o.productEventSource,productEventCount:o.productEventCount,productEventLiveCountDescriptor:o.productEventLiveCountDescriptor,fieldPadding:Number(t.request.fieldPadding),refEdgeM:Number(t.request.refEdgeM),renderSmearDtS:Math.max(0,Number(t.request.renderSmearDtS)||0),readbackMode:xt,retainFieldRowsBuffer:!0,retainMotionFieldBuffer:!0,retainSurfaceBuffer:!1,waitForQueueCompletion:!1,deferCleanup:!0,targetFieldRowsBuffer:a,targetFieldRowsBufferByteLength:Ye});Tt(t),kt(t),wt(n,`worker-isosurface-render-field-submitted`),t.capturedReleased=!0,typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&z&&L?.motionField?.buffer&&(await dt(50),await new Promise(e=>globalThis.setTimeout(e,0)));let c=s.surfaceTable.metadata.map(Bt),l=c.map((t,n)=>ie({device:e,renderField:s,surface:s.surfaceTable.metadata[n],surfaceIndex:n})),u=l.find(e=>e?.ok!==!0);if(u)throw s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-descriptor-blocked`}),Error(u.reason||u.status);let d,f,p=null,h=new Set,g;try{if(d=Object.freeze(l.map((e,t)=>Object.freeze({descriptor:e,metadata:c[t]}))),f=c.map((e,t)=>Ht(e)?t:-1).filter(e=>e>=0),f.length>0){p=Te({device:e,renderField:s,surfaceDescriptors:f.map(e=>d[e])});let t=p?.status;if(![Et,Dt,Ot].includes(t))throw TypeError(`participating-medium descriptor returned an unknown route status`);let n=p.consumedSurfaceIndices;if(!Array.isArray(n))throw TypeError(`participating-medium descriptor omitted consumed surface indices`);h=new Set(n);let r=new Set(f);if(!(h.size===r.size&&[...h].every(e=>Number.isSafeInteger(e)&&r.has(e))))throw TypeError(`participating-medium descriptor did not consume the exact collective optical route set`)}g=l.filter((e,t)=>!h.has(t))}catch(e){throw s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-participating-medium-descriptor-failed`}),e}let v=e.createCommandEncoder({label:`ulg-worker-owned-isosurface-marching-cubes`}),x=[],S=[],C=null,w=null,E=null,D=t.solidRigidFamily??null,ae=!1;try{D&&(E=te({device:e,encoder:v,family:D,renderField:s}),ae=!!E);for(let n of g){let r=await sn(n);T({device:e,descriptor:n,volume:r.volume});let i=await r.wrapper.extractSurface({volume:r.volume,isovalue:n.isovalue,ownsBuffer:!0,readbackMode:St,vertexRowsBudget:Math.max(3,Math.floor(Number(t.request.vertexRowsBudget)||3)),commandEncoder:v}),a=Qt(i);if(a?.ok===!1||!a?.result)throw Error(i?.reason||a?.status||`worker-owned marching-cubes extraction failed`);let o={descriptor:n,wrapped:i,rawExecution:a,temperatureRows:null};x.push(o);let s=a.result,c=s.outputDescriptors?.rows?.position||s.rowMetadata?.position,l=c?.buffer||s.outputDescriptors?.retainedBuffers?.position||s.buffer,u=s.actualVertexCounterBuffer||s.vertexCounterBuffer;o.temperatureRows=re({device:e,commandEncoder:v,compactPositions:{buffer:l,byteLength:c?.bufferByteLength??s.bufferByteLength??l?.size,rowCount:c?.rowCount??s.vertexCount,strideFloats:c?.rowStrideFloats??s.vertexStrideFloats,surfaceGenerationId:s.surfaceGenerationId,volumeGenerationId:s.volumeGenerationId},actualVertexCounter:{buffer:u,byteLength:s.actualVertexCounterBufferByteLength??s.vertexCounterBufferByteLength??u?.size},renderField:{buffer:n.scalarBuffer,byteLength:n.scalarBufferByteLength,dims:n.dims,scalarStrides:n.scalarStrides,scalarOffsetFloats:n.scalarOffset,volumeGenerationId:s.volumeGenerationId},generation:{surfaceGenerationId:s.surfaceGenerationId,volumeGenerationId:s.volumeGenerationId}})}if(p?.status===Et&&(w=En(t,v,s,p),C=await Oe(tn(),v,p),C?.status!==`participating-medium-packed-gpu-resident`||C.readback!==!1))throw TypeError(`participating-medium pack did not return an exact GPU-resident no-readback frame`);if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&z&&L?.motionField?.buffer&&(await dt(50)||g.length>=6||J>=5.5)&&await new Promise(e=>globalThis.setTimeout(e,0)),e.queue.submit([v.finish()]),E||w){let t=E,n=w;E=null,w=null,y(e,()=>{t?.destroy?.(),n?.destroy?.()})}for(let e of x)e.rawExecution.result?.retireTemporaryResourcesAfterSubmit?.();let n=[];for(let t of x){let r=t.descriptor,i=c[r.surfaceIndex],a=await ne({device:e,extensionExecution:t.rawExecution,schroederSpatialSourceFamily:s.schroederSpatialSourceFamily,surfaceIndex:r.surfaceIndex,materialId:i.materialId,phaseId:i.phaseId,opticalStateId:i.opticalStateId,material:i.material,phase:i.phase,renderKey:i.renderKey,surfaceKey:i.surfaceKey,isolation:r.isovalue,transparencyClassId:i.transparencyClassId,depthWriteFlag:i.depthWriteFlag,renderOrder:i.renderOrder,positionTransform:r.positionTransform,positionTransformResolution:i.resolution,sourceVoxelLinearIndex:r.fieldOffset,fieldPadding:s.fieldPadding,refEdgeM:s.refEdgeM,positionGridBias:r.positionTransformGridBias,fieldGradient:{buffer:r.scalarBuffer,scalarOffsetFloats:r.scalarOffset,rowStrideFloats:r.cellRowStrideFloats,resolution:i.resolution},readbackMode:xt,compactSummaryReadback:!1,translateVertexRows:!1,allowExtensionDrawIndirectBuffer:!0,retainVertexRowsBuffer:!0,retainDrawRowsBuffer:!0,retainDrawIndirectRowsBuffer:!0,waitForQueueCompletion:!1}),o=It(`UNIFORM`,Nt)|It(`COPY_DST`,Mt),l=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?_(m(e,{bucketKey:`ulg-worker-owned-isosurface-uniform`,label:`ulg-worker-owned-isosurface-uniform-${r.surfaceIndex}`,size:ge,usage:o}),e,{bucketKey:`ulg-worker-owned-isosurface-uniform`,size:ge,usage:o}):e.createBuffer({label:`ulg-worker-owned-isosurface-uniform-${r.surfaceIndex}`,size:ge,usage:o}),u=t.temperatureRows;a.nativeSurfaceTemperatureRows=u,Object.assign(a.surfaceDraw,{compactTemperatureRowsBuffer:u.temperatureRowsBuffer,compactTemperatureRowsBufferRetained:!0,compactTemperatureRowsBufferByteLength:u.temperatureRowsBufferByteLength,compactTemperatureRowsBufferRowCount:u.temperatureRowsBufferRowCount,compactTemperatureRowsStrideFloats:u.temperatureRowsStrideFloats,compactTemperatureRowsSchema:u.temperatureRowsSchema,compactTemperatureRowsLayoutName:u.temperatureRowsLayoutName,compactTemperatureRowsEncoding:u.encoding,compactTemperatureRowsSemantic:u.semantic,compactTemperatureRowsSurfaceGenerationId:u.surfaceGenerationId,compactTemperatureRowsVolumeGenerationId:u.volumeGenerationId,compactTemperatureRowsCoverageSchema:u.coverage.schema,compactTemperatureRowsCoverageComplete:u.coverage.complete,compactTemperatureRowsCoverageRowCount:u.coverage.rowCount,compactTemperatureRowsOwnership:u.temperatureRowsOwnership,compactTemperatureRowsAdditionalSubmitCount:0}),n.push({descriptor:r,metadata:i,translation:a,rawExecution:t.rawExecution,uniformBuffer:l,releaseTemperatureRows:()=>en(u),bindGroups:new Map}),S.push(n[n.length-1])}let a=b(e),o=Number(t.producerRequiredFlushCount)||0;a.hasHeldWork&&(a.heldSubmitTotal>i.heldSubmitTotal||a.open)&&(o=Math.max(o,a.flushCount+1));let l=s.takeMotionField?.()||null;s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-extraction-submitted`});let u=Math.min(200,Math.max(0,Z()-r));return $e=$e>0?Math.max(u,$e*.7+u*.3):u,{generation:t.generation,invalidationEpoch:t.invalidationEpoch,sphStep:t.sphStep,sourceTimeS:t.sourceTimeS,producerRequiredFlushCount:o,motionField:l,request:t.request,receiptFields:t.receiptFields,viewProjectionMatrix:[...t.admission.viewProjectionMatrix],cameraPositionM:[...t.admission.cameraPositionM],boxDimsM:$(t.request.boxDimsM,3),totalSurfaceCount:c.length,opticalMetadataSnapshots:c,participatingMedium:p?{status:p.status,reason:p.reason??null,collectiveSurfaceCount:f.length,consumedSurfaceCount:h.size,packedFrame:C,released:!1}:null,solidRigidFamily:D??null,solidRigidIsosurfaceSplatted:ae,surfaces:n}}catch(e){E?.destroy(),w?.destroy(),s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-extraction-failed`});for(let e of S)$t(e,`worker-isosurface-partial-translation-failed`);let t=new Set(S.map(e=>e.rawExecution));for(let e of x)if(!t.has(e.rawExecution)){e.temperatureRows&&en(e.temperatureRows);try{e.rawExecution?.result?.release?.()}catch{}}if(C)try{je(C)}catch{}throw e}},On=(t,n,r,i)=>{let a=L;if(L=t,X!=null&&t.sourceTimeS!=null&&t.sourceTimeS>X&&(X=null),L.sourcePresentedAtMs=O(),tt!=null&&a&&a.sourceTimeS===rt){let e=Math.min(260,Math.max(0,L.sourcePresentedAtMs-tt));Y=Y>0?Math.max(e,Y*.7+e*.3):e,tt=null,rt=null}L.sourcePresentationPausedWallMs=oe.pausedAt(L.sourcePresentedAtMs);let o=a?a.sourcePresentationPausedWallMs:t.sourceTimingPausedWallMs;L.motionPacing=we(L,a,L.sourcePresentedAtMs,n,{pausedWallDeltaMs:o==null?NaN:L.sourcePresentationPausedWallMs-o}),wn(L),a&&y(e,()=>{Q(a,`worker-isosurface-replaced`)}),Tn(L,r,i)},kn=async()=>{if(!(P||j)){P=!0;try{for(;I&&!j;){let e=I;I=null,F=e;let t=null,n=null;try{if(t=await e.capturePromise,e.invalidationEpoch!==N||j){yt(e,ht,{reason:`the worker-owned isosurface presentation was invalidated`});continue}if(n=await(fe??Dn)(e,t),n.request=e.request,n.sourceTimeS=e.sourceTimeS,n.sourceTimingPausedWallMs=e.sourceTimingPausedWallMs,n.producerRequiredFlushCount==null&&Number(e.producerRequiredFlushCount)>0&&(n.producerRequiredFlushCount=Number(e.producerRequiredFlushCount)),e.invalidationEpoch!==N||j)if(!j&&e.invalidationEpoch!==N&&M===e.generation&&Ke===N)e.invalidationEpoch=N,n.invalidationEpoch=N;else{Q(n,`worker-isosurface-superseded-before-presentation`),n=null,yt(e,ht,{reason:`the worker-owned isosurface presentation was invalidated`});continue}if(L&&L.generation>=n.generation){Q(n,`worker-isosurface-older-than-visible-frame`),n=null,yt(e,ht,{reason:`a newer isosurface generation is already visible`});continue}let r=!1,i=()=>!j&&F===e&&M===e.generation,a=async e=>{for(;;)try{return await vn(()=>r&&!i()?!1:mn(n,{reason:e,allowLaggedGeneration:!r}))}catch(e){if(!(e instanceof Ft))throw e;if(!i())return!1;if(r)throw e;r=!0}},o=await a(`committed-worker-isosurface`);for(;!o?.presentationFrameAdmitted&&n.invalidationEpoch!==N&&M===e.generation&&Ke===N&&N>n.invalidationEpoch&&!j;){let t=N;e.invalidationEpoch=t,n.invalidationEpoch=t,o=await a(`committed-worker-isosurface-after-resize`)}if(!o?.presentationFrameAdmitted){if(n.invalidationEpoch!==N||j||M!==e.generation){Q(n,`worker-isosurface-invalidated-during-presentation`),n=null,yt(e,ht,{reason:`the worker-owned isosurface presentation was invalidated during submit`});continue}throw Error(`worker-owned isosurface frame was not current at submit`)}On(n,e.sourceTimingBootstrap,`same-device retained state rendered as true isosurface`,o),n=null}catch(t){t instanceof Ft&&n&&!j&&n.generation===M&&n.generation===Be&&n.invalidationEpoch===N&&(Gt(`worker-isosurface-recovery-replaced`),R=Object.freeze({frame:n,sourceTimingBootstrap:e.sourceTimingBootstrap,parkedAfterRedrawSequence:Ne}),n=null),n&&Q(n,`worker-isosurface-build-failed`),yt(e,mt,{reason:t instanceof Error?t.message:String(t),...qt(t)})}finally{t&&!e.capturedReleased&&wt(t,`worker-isosurface-capture-retired`),Tt(e),kt(e),At(e),F=null}}}finally{P=!1}}},An=()=>{if(Me||j)return;let e=kn();Me=e,e.finally(()=>{Me===e&&(Me=null),I&&!j&&An()})},jn=(e,t)=>{e&&(Tt(e),kt(e),At(e),e.capturePromise.then(e=>{wt(e,`worker-isosurface-queued-job-superseded`)}).catch(()=>{}),yt(e,ht,{reason:t}))},Mn=()=>{G&&=(G.resolve(!1),null)},Nn=()=>{for(let e of qe)e();qe.clear()},Pn=()=>{K=Math.max(0,K-1),K===0&&Nn()},Fn=()=>K===0?Promise.resolve():new Promise(e=>qe.add(e)),In=async()=>{for(;G&&!j;){let e=G.allowCandidateRecovery&&G.requestSequence>(R?.parkedAfterRedrawSequence??1/0)&&R?.frame.generation===M&&R.frame.generation===Be&&R.frame.invalidationEpoch===N?R:null,t=e||L&&L.invalidationEpoch===N&&L.generation>=Be;if(!t){if(Me){await Me.catch(()=>{});continue}if(K>0){await Fn();continue}}let n=G;G=null;let r=e?.frame||L;if(!t){n.resolve(!1);continue}try{let t=await bn(r,{...n.options,allowLaggedGeneration:!e,requiresVisibleFrame:!e,requiresRecoverableFrame:!!e});if(e&&t&&R===e&&r.generation===M&&r.invalidationEpoch===N&&!j){R=null,On(r,e.sourceTimingBootstrap,n.options.reason,t),n.resolve(!0);continue}let i=!!(!e&&t&&L===r&&r.invalidationEpoch===N&&r.generation>=Be&&!j);if(i)Tn(r,n.options.reason,t);else if(!j&&!G&&(F||I||K>0)){G=n;continue}n.resolve(i)}catch(t){e&&R?.frame.generation===e.frame.generation&&!(t instanceof Ft)&&Gt(`worker-isosurface-recovery-failed`),n.reject(t)}}},Ln=()=>{if(Ge||j||!G)return;let e=In();Ge=e,e.finally(()=>{Ge===e&&(Ge=null),Ln()})},Rn=(e,{allowCandidateRecovery:t=!1}={})=>{if(j)return Promise.resolve(!1);let n=++Ne,r=$(e?.viewProjectionMatrix,16),i=$(e?.cameraPositionM,3);if(r&&(Fe=[...r]),i&&(Ie=[...i]),e?.nativeSurfaceAppearance!=null&&(Le=structuredClone(e.nativeSurfaceAppearance)),j||!L&&!R&&K===0&&!F&&!I)return Promise.resolve(!1);let a,o,s=new Promise((e,t)=>{a=e,o=t});return Mn(),G={options:e,allowCandidateRecovery:t,requestSequence:n,resolve:a,reject:o},Ln(),s};return Object.freeze({async enqueue({request:t,retained:n,sphStep:r=null,receiptFields:i={},sourceTimingBootstrap:s=null}={}){if(j)return Jt({status:mt,reason:`worker-owned isosurface presenter is disposed`,...i});let l=Yt({request:t,retained:n});if(!l.ok)return Jt({status:mt,reason:l.reason,admission:l,...i});t={...t,nativeSurfaceMaterial:l.nativeSurfaceMaterial},M+=1,Gt(`worker-isosurface-recovery-superseded`);let u=M,d=n.sphParticleUpload?.time,f=typeof d==`number`&&Number.isFinite(d)?d:null;s=Ce(s);let p=s?oe.pausedAt(s.sourceObservedAtMs):null,m=N,h,g=null,_=null,v=null;try{let t=zt(e,n.sphParticleUpload);v=t?.sidecar??null,_=t?.release??null,h=Lt({device:e,retained:n}),g=Rt(h.productEventSource)}catch(e){return _?.(),g?.(),Jt({status:mt,reason:e instanceof Error?e.message:String(e),requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!1,admission:l,...i,...qt(e),updatedAtMs:Z()})}let y,x=b(e);K+=1;try{y=await se({device:e,sphParticleState:n.sphParticleState,mlsMpmParticleState:n.mlsMpmParticleState,sphParticleUpload:n.sphParticleUpload,mlsMpmParticleUpload:n.mlsMpmParticleUpload,sourceStateBuffer:n.sourceStateBuffer,sourceThermoBuffer:n.sourceThermoBuffer,sourceIdentityBuffer:n.sourceIdentityBuffer,sourceMechanicsBuffer:n.sourceMechanicsBuffer,schroederSpatialSourceFamily:n.successorSourceFamily,retainRenderRowsBuffer:!0,readbackMode:xt})}catch(e){return Pn(),g?.(),_?.(),Jt({status:mt,reason:e instanceof Error?e.message:String(e),requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!1,admission:l,...i,...qt(e),updatedAtMs:Z()})}Pn();let S=b(e),C=S.hasHeldWork&&(S.heldSubmitTotal>x.heldSubmitTotal||S.open)?S.flushCount+1:0;if((y?.dispersedMediumOptics??null)!==v)return g?.(),_?.(),wt(y,`worker-isosurface-dispersed-medium-capture-mismatch`),Jt({status:mt,reason:`worker-owned isosurface capture did not retain its exact dispersed-medium sidecar`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,admission:l,...i,updatedAtMs:Z()});let w=!!(j||m!==N),T=!!(!j&&w&&M===u&&Ke===N);if(w&&!T)return g?.(),_?.(),wt(y,`worker-isosurface-capture-invalidated-before-enqueue`),Jt({status:ht,reason:`worker-owned isosurface source capture was invalidated before enqueue`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,admission:l,...i,updatedAtMs:Z()});let E={sourceTimeS:f,sourceTimingBootstrap:s,sourceTimingPausedWallMs:p,generation:u,producerRequiredFlushCount:C,request:t,retained:n,admission:l,sphStep:r,receiptFields:i,productEvents:h,dispersedMediumOptics:v,ledgerParcelsBorrow:c(n.sphParticleUpload),solidRigidFamily:o(n.sphParticleUpload)??(n.sphParticleState?.rigidBodies?a(n.sphParticleUpload,n.sphParticleState.rigidBodies,e):null),releaseProductEventSourceBorrow:g,productEventSourceBorrowReleased:!1,releaseDispersedMediumSourceBorrow:_,dispersedMediumSourceBorrowReleased:!1,capturePromise:Promise.resolve(y),invalidationEpoch:T?N:m,capturedReleased:!1};return I&&jn(I,`a newer committed isosurface request replaced this queued request`),I=E,An(),Jt({status:ft,reason:`exact committed retained source capture submitted before continuation`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,surfaceCount:l.surfaceCount,totalFieldCells:l.totalFieldCells,particleCount:l.particleCount,readbackMode:xt,...i,updatedAtMs:Z()})},setPresentationPlaying(e){if(typeof e!=`boolean`)throw TypeError(`presentation playing must be a boolean`);if(j||e===z)return!1;let t=O();return oe.setPlaying(e,t),z=e,B+=1,Pe.abort(),Pe=new AbortController,Cn(),e||(X=null,tt=null,rt=null,st(!0)),e?L?.motionPacing&&(L.motionPacing=xe(L.motionPacing,t,L.lastDisplayedMotionAgeS||0),wn(L)):L&&L.lastSubmittedMotionAgeS>(L.lastDisplayedMotionAgeS||0)&&Rn({reason:`worker-isosurface-pause-frozen-redraw`,playbackRevision:B}).catch(()=>{}),!0},async redraw({viewProjectionMatrix:e=null,cameraPositionM:t=null,nativeSurfaceAppearance:n=null,reason:r=`worker-owned-isosurface-camera-redraw`}={}){return Rn({viewProjectionMatrix:e,cameraPositionM:t,nativeSurfaceAppearance:n,reason:r},{allowCandidateRecovery:!0})},beginPendingSourceProgress({scheduleId:e,laneId:t,stateKey:n,presentationLaneEpoch:r,sourceTimeS:i,totalStepCount:a}={}){let o=++hn,s=N,c=O(),l=oe.pausedAt(c);if(j||typeof e!=`string`||!e.trim()||typeof t!=`string`||!t.trim()||typeof n!=`string`||!n.trim()||!Number.isSafeInteger(r)||r<=0||typeof i!=`number`||!Number.isFinite(i)||i<0||!Number.isSafeInteger(a)||a<=1||!Number.isFinite(c)||c<0)return null;X=i;let u=null,d=0,f=c,p=!1;return m=>{if(p||j||!z||o!==hn||s!==N||u&&L!==u||m?.scheduleId!==e)return!1;let h=m.stepOrdinal,g=O();if(!Number.isSafeInteger(h)||h<=d||h>a||m.completedStepCount!==h||!Number.isFinite(g)||g<f)return!1;if(d=h,f=g,h===a){if(p=!0,tt=g,rt=i,!u){let e=L;e?.motionField?.buffer&&e.motionPacing&&e.invalidationEpoch===s&&e.sourceTimeS===i&&e.receiptFields?.laneId===t&&e.receiptFields?.stateKey===n&&e.receiptFields?.presentationLaneEpoch===r&&(u=e)}if(u&&Math.max(Y,$e+J)>=1){let e=Math.min(.26,Math.max(.06,Y*1.15/1e3,($e*2.5+J*1.5)/1e3)),t=be(u.motionPacing,g,e,u.lastDisplayedMotionAgeS||0);t!==u.motionPacing&&(u.motionPacing=t)}return!1}if(!u){let e=L;if(!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==s||e.sourceTimeS!==i||e.receiptFields?.laneId!==t||e.receiptFields?.stateKey!==n||e.receiptFields?.presentationLaneEpoch!==r)return!1;u=e}let _=g-c-(oe.pausedAt(g)-l),v=Math.max(Y,$e+J)>=1?Math.min(.26,Math.max(.06,Y*1.15/1e3,($e*2.5+J*1.5)/1e3)):0,y=_/1e3*(a-h)/h+v,b=be(u.motionPacing,g,y,u.lastDisplayedMotionAgeS||0);return b===u.motionPacing?!1:(u.motionPacing=b,!0)}},hasSubmissionBoundaryOpportunity(){let e=L;if(j||!z||gn>0||it!=null||!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==N)return!1;let t=A(e.motionPacing,O()),n=e.lastDisplayedMotionAgeS||0;if(!(t>n)||!(t<e.motionPacing.maxSimulationAgeS))return!1;let r=Math.fround(Wt({motionPacing:e.motionPacing,drawMotionAgeS:n}));return Math.fround(Wt({motionPacing:e.motionPacing,drawMotionAgeS:t}))>r},getPresentationSubmitSerial(){return q},waitForPresentationSubmitTurn({afterSerial:e=q,timeoutMs:t=12,force:n=!1}={}){return gt({afterSerial:e,timeoutMs:t,force:n})},hasRetainedSubmissionGapOpportunity:Sn,presentRetainedSubmissionGap({signal:e=null,waitForPendingSlot:t=!1}={}){if(e?.aborted||!Sn({waitForPendingSlot:t}))return Promise.resolve(!1);let n=L,r=N,i=Number(D());if(!Number.isSafeInteger(i)||i<=0)return Promise.resolve(!1);let a=O()+1e3/60,o=U,s=new AbortController,c=AbortSignal.any([s.signal,Pe.signal,...e?[e]:[]]),l=B,u,d=!1,f=new Promise(e=>{u=e}),p,m=new Promise(e=>{p=e}),h,g={abort:()=>s.abort(),completed:new Promise(e=>{h=e})},_=null,v=e=>{d||(d=!0,globalThis.clearTimeout(_),u(e))},y=()=>{v(!1),p(!1)};c.addEventListener(`abort`,y,{once:!0});let b=e=>{v(!1),c.removeEventListener(`abort`,y),U===g&&(U=null),W===g&&(W=null),h(e===!0&&!c.aborted)},x=()=>!c.aborted&&!j&&z&&l===B&&N===r&&L===n&&n.invalidationEpoch===r&&Number(D())===i&&O()<=a;_=globalThis.setTimeout(()=>s.abort(),1e3/60);let S=()=>{try{if(!x()||U||!xn(n)){b(!1);return}W===g&&(W=null),U=g,vn(async()=>{if(!x()||!xn(n))return!1;let e=await mn(n,{reason:`worker-owned-isosurface-retained-submission-gap`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,playbackRevision:l,motionOnly:!0,signal:c,motionAgeS:A(n.motionPacing,O()),submissionDeadlineMs:a,expectedFramebufferEpoch:i,onSubmissionQueued:()=>v(!0)});return e&&Tn(n,`presentation-only retained mesh between physics submissions`,e),e}).then(e=>b(!!e),()=>b(!1))}catch{b(!1)}};return o?(W=g,Promise.race([o.completed,m]).then(e=>{e===!0?S():b(!1)},()=>b(!1))):S(),f},presentSubmissionBoundary(e,{signal:t=null}={}){if(t?.aborted||j||!z||!e||![`submissionOrdinal`,`completedSubstepCount`,`totalSubstepCount`,`chunkStepCount`].every(t=>Number.isSafeInteger(e[t])&&e[t]>0)||e.completedSubstepCount>=e.totalSubstepCount||e.chunkStepCount>e.completedSubstepCount)return Promise.resolve(!1);let n=Object.freeze({...e}),r=B,i=t?AbortSignal.any([t,Pe.signal]):Pe.signal;return vn(async()=>{if(i.aborted||r!==B)return!1;let e=L;if(!e?.motionField?.buffer||!e.motionPacing)return!1;let t=A(e.motionPacing,O());if(!(t>(e.lastDisplayedMotionAgeS||0)))return!1;let a=await mn(e,{reason:`worker-owned-isosurface-submission-boundary`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,motionAgeS:t,submissionBoundary:n,signal:i,playbackRevision:r,motionOnly:!0});return a?(Tn(e,`presentation-only retained mesh at submission boundary`,a),a):!1})},async resize({viewProjectionMatrix:e=null,cameraPositionM:t=null,reason:n=`worker-owned-isosurface-presentation-resize`}={}){if(j)return!1;We(),Cn();let r=N;if(N+=1,Ke=N,R){let e=R,t=e.frame;if(t.generation===M&&t.invalidationEpoch===r){let n={...t,invalidationEpoch:N};R=Object.freeze({...e,frame:n}),vn(()=>{Re?.transferFrame(t,n),t.surfaces=[],t.participatingMedium=null,t.motionField=null}).catch(()=>{R?.frame.generation===n.generation&&Gt(`worker-isosurface-recovery-resize-transfer-failed`)})}else Gt(`worker-isosurface-recovery-resize-invalidated`)}if(L&&!(K>0||F||I||R)){let e=L;L={...e,invalidationEpoch:N,surfaces:e.surfaces},Re?.transferFrame(e,L),e.surfaces=[],e.participatingMedium=null,e.motionField=null}let i=await Rn({viewProjectionMatrix:e,cameraPositionM:t,reason:n},{allowCandidateRecovery:!0});return i&&wn(L),i},clear({reason:t=`worker-owned-isosurface-presentation-clear`}={}){if(j)return!1;We(),Cn(),X=null,tt=null,rt=null,st(!0),N+=1,Ke=null,M+=1,Gt(t),Fe=null,Ie=null,Le=null,Mn(),jn(I,t),I=null;let n=L;return L=null,n&&y(e,()=>{Q(n,t)}),!0},getStatus(){let e=Ut(L);return Object.freeze({schema:ut,status:j?`worker-owned-isosurface-presenter-disposed`:`worker-owned-isosurface-presenter-ready`,generation:M,presentationPlaying:z,presentationPlaybackRevision:B,running:P,activeGeneration:F?.generation??null,queuedGeneration:I?.generation??null,visibleGeneration:L?.generation??null,recoverableGeneration:R?.frame.generation??null,recoverableSphStep:R?.frame.sphStep??null,visibleSphStep:L?.sphStep??null,visibleSourceTimeS:L?.sourceTimeS??null,temporalMotionReady:!!(L?.motionField?.buffer&&L?.motionPacing),temporalMotionAgeS:L?.lastDisplayedMotionAgeS||0,temporalPresentationError:L?.temporalPresentationError||null,visibleSurfaceCount:L?.totalSurfaceCount??L?.surfaces?.length??0,visibleMarchingCubesSurfaceCount:L?.surfaces?.length??0,presentationComposition:e.presentationComposition,participatingMediumStatus:e.status,collectiveOpticalSurfaceCount:e.collectiveOpticalSurfaceCount,participatingMediumAggregateDrawCount:e.participatingMediumAggregateDrawCount,collectiveOpticalShellFallbackCount:e.collectiveOpticalShellFallbackCount,fieldRowsBufferByteLength:Ye,adapterCacheEntryCount:vt.size})},async dispose(){if(!j){We(),Cn(),X=null,tt=null,rt=null,j=!0,st(!0),N+=1,Ke=null,M+=1,Gt(`worker-isosurface-recovery-dispose`),Mn(),Nn(),jn(I,`worker-owned isosurface presenter disposed`),I=null,await Promise.all([Fn(),Me?.catch?.(()=>{}),Ge?.catch?.(()=>{}),H?.catch?.(()=>{})]),Q(L,`worker-isosurface-presenter-dispose`),L=null,await an(),ze?.dispose?.(),ze=null,Re?.dispose(),Re=null,Je?.destroy?.(),Je=null,Ye=0,Ue?.destroy?.(),Ue=null;try{Xe?.destroy?.()}catch{}Xe=null}}})}export{yt as RETAINED_GAP_STARVATION_MS,ft as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS,mt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_FAILED_STATUS,_t as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_FRAME_SCHEMA,gt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY,pt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_RENDERED_STATUS,ut as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SCHEMA,ht as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SUPERSEDED_STATUS,dt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_REQUEST_SCHEMA,Gt as buildWorkerOwnedIsosurfaceSurfaceUniformValues,en as createWorkerOwnedIsosurfacePresenter,Wt as dampedIsosurfaceShaderMotionAgeS,Yt as resolveWorkerOwnedIsosurfaceAdmission,Lt as resolveWorkerOwnedIsosurfaceProductEventSource,Bt as snapshotWorkerOwnedSurfaceMetadata,Kt as summarizeWorkerOwnedIsosurfaceOpticalPresentation,bt as threeViewProjectionToWebGpuClipMatrix};
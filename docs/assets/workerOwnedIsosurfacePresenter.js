import{gt as e,ht as t}from"./src-CRkCE8TS.js";import{Dn as n,En as r,J as i,Pn as a,Tn as o,jn as s,m as c,yt as l}from"./sphGpuBuffers-CdRYp5cA.js";import{C as u,M as d,S as f,V as p,_ as m,c as h,g,j as _,m as v,w as y}from"./webgpuComputeLayout-40Q0HyHX.js";import{N as b}from"./materialDynamicsBank-CicaSBAz.js";import{F as x,P as S,_ as ee,c as C,d as w,g as T,h as te,i as ne,k as E,l as re,o as ie,s as ae,t as oe,w as se}from"./sphLiquidSurfaceSmoothGpu-D0gqpW1P.js";import{s as D}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{a as ce,c as le,h as O,i as ue,l as de,n as fe,o as pe,s as me,t as he,u as ge}from"./sphNuclearCherenkovGpu-BNx3H5QL.js";import{c as _e,f as ve,o as ye}from"./sphResidentProductHistoryGpu-Dp6rUrwU.js";import"./sphOpticalRouteIdentity-XqpJaLFL.js";import{n as be,r as xe,t as Se}from"./sphWorkerPresentationQos-BYeIp15O.js";import{a as Ce,i as we,n as Te,o as Ee,r as De,t as Oe}from"./workerOwnedIsosurfaceMotion-DZqyxf6u.js";var ke=`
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
`;function Ae(e,{colorFormat:t=`rgba8unorm`,depthFormat:n=`depth24plus`}={}){let r=e.createShaderModule({label:`ulg-solid-member-shape`,code:ke}),i=e.createRenderPipeline({label:`ulg-solid-member-shape`,layout:`auto`,vertex:{module:r,entryPoint:`vs_member`},fragment:{module:r,entryPoint:`fs_member`,targets:[{format:t}]},primitive:{topology:`triangle-list`,cullMode:`back`,frontFace:`ccw`},depthStencil:n?{format:n,depthWriteEnabled:!0,depthCompare:`less`}:void 0}),a=e.createBuffer({label:`ulg-solid-member-shape-uniforms`,size:112,usage:72}),o=new WeakMap;return Object.freeze({draw(t,n,{viewProjection:r,colorLinear:s=[.78,.9,.98],ambient:c=.35,lightDirection:l=[.3,.8,.5]}){let u=new ArrayBuffer(112),d=new Float32Array(u),f=new Uint32Array(u);d.set(r,0),f.set([0,n.memberCount,0,0],16),d.set([...s,1],20),d.set([...l,c],24),e.queue.writeBuffer(a,0,u);let p=o.get(n);p||(p=e.createBindGroup({layout:i.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:a}},{binding:1,resource:{buffer:n.frameBuffer}},{binding:2,resource:{buffer:n.memberBuffer}},{binding:3,resource:{buffer:n.neighborBuffer}},{binding:4,resource:{buffer:n.latticeBuffer}}]}),o.set(n,p)),t.setPipeline(i),t.setBindGroup(0,p),t.draw(n.memberCount*36)}})}var je=Object.freeze({wavelengthM:55e-8,refractiveIndex:1.333,asymmetry:.85}),Me=Object.freeze({STORAGE:128,UNIFORM:64,COPY_DST:8}),Ne=`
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
`;function Pe({device:e,encoder:t,parcels:n,fieldRowsBuffer:r,fieldOffset:i,resolution:a,fieldPadding:o,refEdgeM:s,materialKey:c=null,refractiveIndex:l=null}={}){if(!n?.count||!r||!(a>0)||!(s>0))return null;let u=n.boxDimensionsM[0]/n.cellsPerAxis;if(!(u>0))throw TypeError(`Ledger parcel optics require the parcel gas-cell size`);let d=Number.isFinite(Number(l))&&Number(l)>1?Number(l):b(c||n.materialKey||n.material||`H2O`),f=m(e,{cacheKey:`ulg-ledger-parcel-optics.v1`,label:`ulg-ledger-parcel-optics`,code:Ne,entryPoint:`add_parcel_optics`,bindings:[`uniform`,`read-only-storage`,`storage`].map((e,t)=>v(t,e))}),p=e.createBuffer({label:`ulg-ledger-parcel-optics-params`,size:48,usage:Me.UNIFORM|Me.COPY_DST}),h=new ArrayBuffer(48),_=new Uint32Array(h),y=new Float32Array(h);_.set([n.count,a,i,0],0),y.set([o,s,je.wavelengthM,d],4),y.set([je.asymmetry,u,0,0],8),e.queue.writeBuffer(p,0,h);let x=g(e,{label:`ulg-ledger-parcel-optics-bind-group`,layout:f.bindGroupLayout,entries:[p,n.paramsBuffer,r].map((e,t)=>({binding:t,resource:{buffer:e}}))}),S=t.beginComputePass({label:`ulg-ledger-parcel-optics`});return S.setPipeline(f.pipeline),S.setBindGroup(0,x),S.dispatchWorkgroups(Math.ceil(a**3/64)),S.end(),p}function Fe(e,{bucketKey:t,label:n,size:r,usage:i}){let a=Math.max(4,Math.ceil(Number(r)||4));return typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&typeof e.queue?.onSubmittedWorkDone==`function`?_(h(e,{bucketKey:t,label:n,size:a,usage:i}),e,{bucketKey:t,size:a,usage:i}):e.createBuffer({label:n,size:a,usage:i})}var k=`peercompute.ulg.sph-participating-medium-descriptor.v0`,A=`peercompute.ulg.sph-participating-medium-gpu.v0`,j=`peercompute.ulg.sph-participating-medium-packed-frame.v0`,M=Object.freeze({ready:`participating-medium-ready`,empty:`participating-medium-empty`,blocked:`participating-medium-blocked`}),N=`participating-medium-packed-gpu-resident`,P=`rgba16float`,F=65504,I=Object.freeze({COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,INDIRECT:globalThis.GPUBufferUsage?.INDIRECT??256}),L=Object.freeze({TEXTURE_BINDING:globalThis.GPUTextureUsage?.TEXTURE_BINDING??4,STORAGE_BINDING:globalThis.GPUTextureUsage?.STORAGE_BINDING??8}),Ie=8*Uint32Array.BYTES_PER_ELEMENT,R=8*Uint32Array.BYTES_PER_ELEMENT,z=40,Le=z*Float32Array.BYTES_PER_ELEMENT,Re=80,ze=1e-6,Be=56,B=8,Ve=128,He=new WeakMap,Ue=new WeakMap,We=new WeakMap,Ge=`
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
`,Ke=`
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

fn shadow_ray_optical_depth(
  origin_world: vec3<f32>,
  light_dir: vec3<f32>,
  cell_edge: f32,
  bounds_min: vec3<f32>,
  inv_bounds_span: vec3<f32>
) -> f32 {
  let offsets = array<f32, 6>(0.7, 1.6, 2.9, 4.7, 7.2, 10.5);
  let widths = array<f32, 6>(0.9, 1.1, 1.5, 2.1, 2.9, 4.0);
  var light_tau = 0.0;
  for (var i = 0u; i < 6u; i += 1u) {
    let sample_pos = origin_world + light_dir * (offsets[i] * cell_edge);
    let l_uvw = (sample_pos - bounds_min) * inv_bounds_span;
    if (any(l_uvw < vec3<f32>(0.0)) || any(l_uvw > vec3<f32>(1.0))) {
      break;
    }
    let l_opt = textureSampleLevel(optical_volume, volume_sampler, l_uvw, 0.0);
    let l_ext = finite_nonnegative_sample(l_opt.x) + finite_nonnegative_sample(l_opt.y);
    light_tau += l_ext * widths[i];
  }
  return light_tau;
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
  let bounds_span = max(
    uniforms.bounds_max_ambient.xyz - uniforms.bounds_min_cell_edge.xyz,
    vec3<f32>(1.0e-8)
  );
  let inv_bounds_span = 1.0 / bounds_span;
  let light_direction = normalize(uniforms.light_direction_intensity.xyz);
  let has_direct_light = uniforms.light_direction_intensity.w > 1.0e-5;
  let ign = fract(52.9829189 * fract(dot(input.position.xy, vec2<f32>(0.06711056, 0.00583715))));
  let step_jitter = select(0.5, ign, has_direct_light);
  let view_direction = -ray_direction;
  var transmittance = 1.0;
  var radiance = vec3<f32>(0.0);
  for (var step_index = 0u; step_index < 128u; step_index += 1u) {
    if (step_index >= requested_steps || transmittance < 0.00390625) {
      break;
    }
    let distance = ray_start + (f32(step_index) + step_jitter) * step_length;
    let world_position = near_world + ray_direction * distance;
    let uvw = clamp(
      (world_position - uniforms.bounds_min_cell_edge.xyz) * inv_bounds_span,
      vec3<f32>(0.0),
      vec3<f32>(1.0)
    );
    var sample_uvw = uvw;
    var shadow_origin_world = world_position;
    if (uniforms.motion_params.x > 0.0 && uniforms.motion_params.w > 0.0) {
      let local_velocity = sample_medium_velocity(uvw);
      let raw_disp = local_velocity * uniforms.motion_params.x;
      let disp_len = length(raw_disp);
      if (disp_len > 1.0e-9) {
        let max_disp = cell_edge * 1.5;
        let adv_disp = raw_disp * (max_disp / (max_disp + disp_len));
        shadow_origin_world = world_position - adv_disp;
        sample_uvw = clamp(
          (shadow_origin_world - uniforms.bounds_min_cell_edge.xyz) * inv_bounds_span,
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
    let backward_phase = relative_henyey_greenstein(-0.32 * asymmetry, cos_theta);
    let phase_single = clamp(0.72 * forward_phase + 0.28 * backward_phase, 0.18, 2.8);
    let phase_multi = clamp(relative_henyey_greenstein(0.32 * asymmetry, cos_theta), 0.40, 1.45);
    let scattering_color = finite_nonnegative_sample3(scattering_color_depth)
      / max(cell_scattering_depth, 1.0e-8);
    var source = max(scattering_color, vec3<f32>(0.0))
      * albedo
      * uniforms.bounds_max_ambient.w;
    if (has_direct_light) {
      let light_tau = shadow_ray_optical_depth(
        shadow_origin_world,
        light_direction,
        cell_edge,
        uniforms.bounds_min_cell_edge.xyz,
        inv_bounds_span
      );
      let albedo_ms = albedo * albedo * albedo;
      let t_single = exp(-light_tau);
      let t_multi = mix(0.32, 0.78, albedo_ms) * exp(-0.18 * light_tau);
      let powder = mix(1.0, 1.0 - 0.30 * exp(-1.6 * light_tau), 0.45);
      let direct_scatter = uniforms.light_direction_intensity.w
        * (0.58 * t_single * powder * phase_single + 0.42 * t_multi * phase_multi);
      let sky_factor = clamp(sample_uvw.y, 0.0, 1.0);
      let ambient_tint = mix(
        vec3<f32>(0.80, 0.85, 0.92),
        vec3<f32>(1.0, 1.0, 1.0),
        0.42 + 0.58 * sky_factor
      );
      let ambient_occ = mix(mix(0.34, 0.78, albedo_ms), 1.0, exp(-0.20 * light_tau));
      let sky_ambient = max(
        uniforms.bounds_max_ambient.w,
        0.60 * albedo_ms * uniforms.light_direction_intensity.w
      );
      let ambient_scatter = sky_ambient * ambient_occ * ambient_tint;
      let sun_tint = vec3<f32>(1.02, 1.00, 0.97);
      let raw_source = max(scattering_color, vec3<f32>(0.0))
        * albedo
        * (ambient_scatter + direct_scatter * sun_tint);
      source = raw_source / (vec3<f32>(1.0) + 0.36 * raw_source);
    }
    radiance += transmittance * segment_opacity * source;
    transmittance *= segment_transmission;
  }
  let alpha = clamp(1.0 - transmittance, 0.0, 1.0);
  if (alpha <= 1.0e-6) {
    discard;
  }
  return vec4<f32>(max(radiance, vec3<f32>(0.0)), alpha);
}
`;function V(e){return typeof e==`object`&&!!e||typeof e==`function`}function H(e,t=null){let n=Number(e);return Number.isFinite(n)?n:t}function U(e,t){if(!(Array.isArray(e)||ArrayBuffer.isView(e))||e.length!==t)return null;let n=Array.from(e,Number);return n.every(Number.isFinite)?n:null}function qe(e,t,n){let r=U(e,n),i=U(t,n);return!!(r&&i&&r.every((e,t)=>e===i[t]))}function Je(t){return Array.isArray(t)&&t.length===e.length&&t.every((t,n)=>t===e[n])}function W(e){let t=Number(e?.descriptor?.surfaceIndex);if(Number.isSafeInteger(t)&&t>=0)return t;let n=Number(e?.metadata?.index);return Number.isSafeInteger(n)&&n>=0?n:null}function G(e){return Object.freeze(Array.isArray(e)?e.map(W).filter(e=>e!=null):[])}function Ye(e){let t=e?.metadata;return!!(V(t)&&Number.isSafeInteger(Number(t.opticalStateId))&&Number(t.opticalStateId)===0)}function Xe(e,t=[],n={}){return Object.freeze({schema:k,ok:!1,status:M.blocked,reason:e,routeCount:0,collectiveSurfaceCount:t.length,consumedSurfaceIndices:G(t),readback:!1,fullReadback:!1,...n})}function Ze(){return Object.freeze({schema:k,ok:!0,status:M.empty,reason:null,routeCount:0,collectiveSurfaceCount:0,consumedSurfaceIndices:Object.freeze([]),readback:!1,fullReadback:!1})}function Qe(e,t){return!!(V(e)&&V(t)&&[`index`,`resolution`,`fieldOffset`,`fieldCellCount`,`opticalStateId`,`collectiveOpticalRoute`,`collectiveOpticalRouteSchema`,`collectiveOpticalRouteKey`,`collectiveOpticalRouteId`,`opticalResponseAuthorityFlag`,`opticalResponseReady`,`opticalVisibilityFlag`,`opticalBlockedFlag`].every(n=>e[n]===t[n])&&qe(e.colorLinear,t.colorLinear,3)&&(e.opticalScatteringSourceLinear==null?t.opticalScatteringSourceLinear==null:qe(e.opticalScatteringSourceLinear,t.opticalScatteringSourceLinear,3)))}function $e(e){let t=U(e?.opticalScatteringSourceLinear,3),n=U(e?.colorLinear,3),r=t||n;return!r||r.some(e=>e<0)?null:r.map(e=>Math.min(e,1))}function et(t,n){if(!V(t))return`participating medium requires a GPUDevice`;if(!V(n)||n.schema!==`peercompute.ulg.sph-gpu-render-field.v1`)return`participating medium requires the exact ULG render-field schema`;if(n.backend!==`webgpu`)return`participating medium requires a WebGPU render field`;if(n.fieldRowsBufferRetained!==!0||!V(n.fieldRowsBuffer))return`participating medium requires a retained render-field GPU buffer`;if(!D(n.fieldRowsBuffer,t))return`participating medium rejects a cross-device render-field buffer`;if(n.rowStrideFloats!==e.length)return`participating medium requires the exact render-field cell stride`;if(!Je(n.rowLayout))return`participating medium requires the exact render-field row layout`;let r=Number(n.fieldRowsBufferByteLength),i=Number(n.fieldRowsBuffer.size),a=Number(n.totalFieldCells)*e.length*Float32Array.BYTES_PER_ELEMENT;return!Number.isSafeInteger(Number(n.totalFieldCells))||Number(n.totalFieldCells)<=0||!Number.isSafeInteger(r)||r!==a||!Number.isSafeInteger(i)||i<r?`participating medium rejects inconsistent render-field buffer bounds`:n.surfaceTable?.schema!==`peercompute.ulg.sph-gpu-render-field.v1`||!Array.isArray(n.surfaceTable.metadata)||n.surfaceTable.metadata.length!==n.surfaceTable.surfaceCount?`participating medium requires the exact render-field surface table`:null}function tt({device:t,renderField:n,volumeDescriptor:r,metadata:i,sourceMetadata:a}){if(!V(r)||r.schema!==`peercompute.ulg.sph-webgpu-marching-cubes-buffer-volume-descriptor.v0`||r.ok!==!0||r.status!==`ulg-render-field-buffer-volume-descriptor-ready`||r.device!==t||r.scalarBuffer!==n.fieldRowsBuffer||r.storageBuffer!==n.fieldRowsBuffer||r.buffer!==n.fieldRowsBuffer||r.sameDeviceStatus===`cross-device-resource`)return`participating medium rejected an unauthenticated field-volume descriptor`;let o=Number(r.surfaceIndex),s=Number(a?.resolution),c=Number(a?.fieldOffset),l=Number(a?.fieldCellCount);return!Number.isSafeInteger(o)||o<0||a!==n.surfaceTable.metadata[o]||!Qe(i,a)||!Number.isSafeInteger(s)||s<2||!Number.isSafeInteger(c)||c<0||l!==s**3||r.fieldOffset!==c||r.fieldCellCount!==l||r.scalarOffset!==c*e.length||r.scalarOffsetBytes!==r.scalarOffset*Float32Array.BYTES_PER_ELEMENT||r.cellRowStrideFloats!==e.length||!qe(r.dims,[s,s,s],3)?`participating medium rejected inconsistent field-volume bounds`:r.positionTransform?.enabled!==!0||r.positionTransformStatus!==`ulg-render-field-grid-to-world-transform-ready`||!qe(r.positionTransformOriginM,r.positionTransform.originM,3)||!(Number(r.positionTransformScaleM)>0)||r.positionTransformScaleM!==r.positionTransform.scaleM?`participating medium requires an authenticated grid-to-world transform`:n.schroederSpatialSourceFamily&&!w(r,{device:t,sourceFamily:n.schroederSpatialSourceFamily})?`participating medium rejected stale successor field lineage`:null}function K(e){let t=Number(e?.opticalStateId);return!!(Object.isFrozen(e)&&e.collectiveOpticalRoute===!0&&e.collectiveOpticalRouteSchema===`peercompute.ulg.sph-collective-dispersed-medium-optical-route.v0`&&typeof e.collectiveOpticalRouteKey==`string`&&e.collectiveOpticalRouteKey.length>0&&Number.isSafeInteger(t)&&t>0&&Number(e.collectiveOpticalRouteId)===t&&e.opticalResponseAuthorityFlag===1&&e.opticalResponseReady===!0&&e.opticalVisibilityFlag===1&&e.opticalBlockedFlag===0&&$e(e))}function q(e){return Object.freeze({surfaceIndex:e.surfaceIndex,scalarBuffer:e.scalarBuffer,fieldOffset:e.fieldOffset,fieldCellCount:e.fieldCellCount,scalarOffset:e.scalarOffset,scalarOffsetBytes:e.scalarOffsetBytes,cellRowStrideFloats:e.cellRowStrideFloats,positionTransform:e.positionTransform,positionTransformStatus:e.positionTransformStatus,positionTransformScaleM:e.positionTransformScaleM,positionTransformGridBias:e.positionTransformGridBias,positionTransformOriginM:Object.freeze([...e.positionTransformOriginM]),dims:Object.freeze([...e.dims])})}function nt(e,t){return!!(e.surfaceIndex===t.surfaceIndex&&e.scalarBuffer===t.scalarBuffer&&e.fieldOffset===t.fieldOffset&&e.fieldCellCount===t.fieldCellCount&&e.scalarOffset===t.scalarOffset&&e.scalarOffsetBytes===t.scalarOffsetBytes&&e.cellRowStrideFloats===t.cellRowStrideFloats&&e.positionTransform===t.positionTransform&&e.positionTransformStatus===t.positionTransformStatus&&e.positionTransformScaleM===t.positionTransformScaleM&&e.positionTransformGridBias===t.positionTransformGridBias&&qe(e.positionTransformOriginM,t.positionTransformOriginM,3)&&qe(e.dims,t.dims,3))}function rt({device:n=null,renderField:r=null,surfaceDescriptors:i=[]}={}){if(!Array.isArray(i))return Xe(`participating medium surfaceDescriptors must be an array`);if(i.length===0)return Ze();let a=i.filter(e=>!Ye(e));if(a.length===0)return Ze();let o=et(n,r);if(o)return Xe(o,a);let s=[...a].sort((e,t)=>W(e)-W(t)),c=new Set,l=new Set,u=new ArrayBuffer(s.length*Ie),d=new Uint32Array(u),f=new Float32Array(u),p=[],m=null,h=null,g=null,_=null;for(let e=0;e<s.length;e+=1){let t=s[e],i=t?.descriptor??null,o=t?.metadata??null,u=W(t),v=Number.isSafeInteger(u)?r.surfaceTable.metadata[u]:null;if(!K(o))return Xe(`participating medium rejected a blocked or noncanonical collective route`,a,{blockedSurfaceIndex:u});let y=tt({device:n,renderField:r,volumeDescriptor:i,metadata:o,sourceMetadata:v});if(y)return Xe(y,a,{blockedSurfaceIndex:u});let b=Number(o.opticalStateId);if(c.has(b)||l.has(u))return Xe(`participating medium rejects duplicate route or surface identity`,a,{blockedSurfaceIndex:u});c.add(b),l.add(u);let x=Number(v.resolution),S=Number(i.positionTransformScaleM),ee=Number(i.positionTransformGridBias),C=U(i.positionTransformOriginM,3);if(e===0)m=x,h=S,g=ee,_=C;else if(x!==m||S!==h||ee!==g||!qe(C,_,3))return Xe(`participating medium requires one exact shared grid transform`,a,{blockedSurfaceIndex:u});let w=$e(o),T=e*8;d[T]=Number(v.fieldOffset),d[T+1]=x,d[T+2]=b,d[T+3]=u,f[T+4]=w[0],f[T+5]=w[1],f[T+6]=w[2],f[T+7]=1,p.push(Object.freeze({surfaceIndex:u,opticalStateId:b,fieldOffset:Number(v.fieldOffset),resolution:x,scatteringColorLinear:Object.freeze([...w]),volumeDescriptor:i,volumeDescriptorSnapshot:q(i),metadata:o,sourceMetadata:v}))}let v=Number(n.limits?.maxTextureDimension3D);if(Number.isFinite(v)&&m>v)return Xe(`participating medium grid exceeds maxTextureDimension3D`,a);let y=_.map(e=>e-.5*h),b=_.map(e=>e+(m-.5)*h),x={schema:k,ok:!0,status:M.ready,reason:null,sourceRenderFieldSchema:r.schema,sourceRenderFieldBackend:r.backend,routeCount:p.length,collectiveSurfaceCount:p.length,consumedSurfaceIndices:Object.freeze(p.map(e=>e.surfaceIndex)),opticalStateIds:Object.freeze(p.map(e=>e.opticalStateId)),resolution:m,dims:Object.freeze([m,m,m]),cellEdgeM:h,fieldMinM:Object.freeze(y),fieldMaxM:Object.freeze(b),fieldRowsBuffer:r.fieldRowsBuffer,fieldRowsBufferByteLength:r.fieldRowsBufferByteLength,fieldCellRowStrideFloats:e.length,temperatureLaneIndex:t.temperatureK,scatteringOpticalDepthLaneIndex:t.scatteringOpticalDepth,absorptionOpticalDepthLaneIndex:t.absorptionOpticalDepth,scatteringAsymmetryOpticalDepthLaneIndex:t.scatteringAsymmetryOpticalDepth,aggregateTextureCount:2,textureFormat:P,storageComponentMax:F,readback:!1,fullReadback:!1,activityMode:`gpu-indirect-not-read-back`,sourceReleaseBoundary:`after-containing-command-buffer-submit`};return He.set(x,{active:!0,device:n,renderField:r,surfaceTable:r.surfaceTable,surfaceMetadataArray:r.surfaceTable.metadata,fieldRowsBuffer:r.fieldRowsBuffer,routeRowsBytes:new Uint8Array(u),routes:p,resolution:m,cellEdgeM:h,fieldMinM:y,fieldMaxM:b}),Object.freeze(x)}function J(e,t){if(typeof e?.[t]!=`function`)throw TypeError(`participating medium requires device.${t}()`)}function it(e,t,n,r){return typeof e[t]==`function`?Promise.resolve(e[t](r)):(J(e,n),Promise.resolve(e[n](r)))}function at(e,{colorFormat:t=`rgba8unorm`,depthFormat:n=`depth24plus`,maxOpticalDepth:r=Re,activityEpsilon:i=ze}={}){for(let t of[`createBuffer`,`createTexture`,`createShaderModule`,`createBindGroup`,`createSampler`])J(e,t);if(J(e?.queue,`writeBuffer`),typeof t!=`string`||t.length===0)throw TypeError(`participating medium requires a color format`);if(typeof n!=`string`||n.length===0)throw TypeError(`participating medium requires a depth format`);let a=H(r),o=H(i);if(!(a>0)||!(o>=0))throw RangeError(`participating medium optical limits must be finite and nonnegative`);let s=Math.min(a,F),c=e.createShaderModule({label:`ulg-sph-participating-medium-pack-wgsl`,code:Ge}),l=e.createShaderModule({label:`ulg-sph-participating-medium-render-wgsl`,code:Ke}),u=it(e,`createComputePipelineAsync`,`createComputePipeline`,{label:`ulg-sph-participating-medium-pack`,layout:`auto`,compute:{module:c,entryPoint:`pack_main`}}),d=it(e,`createRenderPipelineAsync`,`createRenderPipeline`,{label:`ulg-sph-participating-medium-render`,layout:`auto`,vertex:{module:l,entryPoint:`vertex_main`},fragment:{module:l,entryPoint:`fragment_main`,targets:[{format:t,blend:{color:{operation:`add`,srcFactor:`one`,dstFactor:`one-minus-src-alpha`},alpha:{operation:`add`,srcFactor:`one`,dstFactor:`one-minus-src-alpha`}},writeMask:15}]},primitive:{topology:`triangle-list`,cullMode:`none`}}),f={active:!0,device:e,colorFormat:t,depthFormat:n,maxOpticalDepth:s,activityEpsilon:o,packPipelinePromise:u,renderPipelinePromise:d,sampler:e.createSampler({label:`ulg-sph-participating-medium-linear-sampler`,addressModeU:`clamp-to-edge`,addressModeV:`clamp-to-edge`,addressModeW:`clamp-to-edge`,magFilter:`linear`,minFilter:`linear`,mipmapFilter:`nearest`}),emptyMotionBuffer:e.createBuffer({label:`ulg-sph-participating-medium-empty-motion`,size:16,usage:I.STORAGE|I.COPY_DST}),frames:new Set},p={schema:A,status:`participating-medium-gpu-ready-pending-pipelines`,colorFormat:t,depthFormat:n,textureFormat:P,maxOpticalDepth:s,storageComponentMax:F,readback:!1,get destroyed(){return!f.active},ready:Promise.all([u,d]).then(()=>!0),destroy(){if(!f.active)return!1;f.active=!1;for(let e of[...f.frames])dt(e);return f.frames.clear(),X(f.emptyMotionBuffer),!0}};return Ue.set(p,f),Object.freeze(p)}function ot(e){let t=Ue.get(e);if(!t||!t.active)throw TypeError(`participating medium GPU runtime is missing or destroyed`);return t}function Y(e,t){let n=He.get(e);if(!n||!n.active||e.status!==M.ready)throw TypeError(`participating medium descriptor is missing, consumed, or blocked`);if(n.device!==t.device||e.fieldRowsBuffer!==n.fieldRowsBuffer)throw TypeError(`participating medium descriptor belongs to a different GPU runtime`);let r=et(t.device,n.renderField);if(r)throw TypeError(`participating medium render-field source failed revalidation: ${r}`);if(n.renderField.fieldRowsBuffer!==n.fieldRowsBuffer||n.renderField.fieldRowsBufferRetained!==!0||n.renderField.surfaceTable!==n.surfaceTable||n.surfaceTable.metadata!==n.surfaceMetadataArray||!D(n.fieldRowsBuffer,t.device))throw TypeError(`participating medium render-field/table identity is stale or cross-device`);for(let e of n.routes){if(n.surfaceMetadataArray[e.surfaceIndex]!==e.sourceMetadata||!Qe(e.metadata,e.sourceMetadata)||!K(e.metadata)||!nt(e.volumeDescriptor,e.volumeDescriptorSnapshot))throw TypeError(`participating medium route authority changed after descriptor creation`);if(n.renderField.schroederSpatialSourceFamily&&!w(e.volumeDescriptor,{device:t.device,sourceFamily:n.renderField.schroederSpatialSourceFamily}))throw TypeError(`participating medium successor lineage expired before packing`)}return n}function X(e){try{d(e)}catch{}}function st(e,t,n,r,i){let a={active:!0,runtime:e,runtimeRecord:t,descriptor:n,descriptorRecord:r,...i},o={schema:j,ok:!0,status:N,resolution:n.resolution,dims:n.dims,routeCount:n.routeCount,collectiveSurfaceCount:n.collectiveSurfaceCount,consumedSurfaceIndices:n.consumedSurfaceIndices,opticalStateIds:n.opticalStateIds,opticalTexture:i.opticalTexture,scatteringTexture:i.scatteringTexture,drawIndirectBuffer:i.drawIndirectBuffer,drawIndirectOffsetBytes:0,drawCountMode:`gpu-indirect-not-read-back`,sourceBufferConsumptionEncoded:!0,sourceReleaseBoundary:n.sourceReleaseBoundary,readback:!1,fullReadback:!1,get destroyed(){return!a.active},destroy(){return dt(o)}};return a.frame=o,We.set(o,a),t.frames.add(o),Object.freeze(o)}async function ct(t,n,r){let i=ot(t);if(!V(n)||typeof n.clearBuffer!=`function`||typeof n.beginComputePass!=`function`)throw TypeError(`participating medium pack requires a GPUCommandEncoder`);let a=Y(r,i),o=await i.packPipelinePromise;ot(t),Y(r,i);let s=a.resolution,c={size:{width:s,height:s,depthOrArrayLayers:s},dimension:`3d`,format:P,mipLevelCount:1,sampleCount:1,usage:L.STORAGE_BINDING|L.TEXTURE_BINDING},l=[];try{let u=i.device.createTexture({...c,label:`ulg-sph-participating-medium-optical-volume`});l.push(u);let d=i.device.createTexture({...c,label:`ulg-sph-participating-medium-scattering-volume`});l.push(d);let f=u.createView({dimension:`3d`}),p=d.createView({dimension:`3d`}),m=Fe(i.device,{bucketKey:`ulg-sph-participating-medium-route-rows`,label:`ulg-sph-participating-medium-route-rows`,size:a.routeRowsBytes.byteLength,usage:I.STORAGE|I.COPY_DST});l.push(m);let h=Fe(i.device,{bucketKey:`ulg-sph-participating-medium-pack-params`,label:`ulg-sph-participating-medium-pack-params`,size:R,usage:I.UNIFORM|I.COPY_DST});l.push(h);let _=Fe(i.device,{bucketKey:`ulg-sph-participating-medium-draw-indirect`,label:`ulg-sph-participating-medium-draw-indirect`,size:4*Uint32Array.BYTES_PER_ELEMENT,usage:I.STORAGE|I.INDIRECT|I.COPY_DST});l.push(_);let v=Fe(i.device,{bucketKey:`ulg-sph-participating-medium-render-uniforms`,label:`ulg-sph-participating-medium-render-uniforms`,size:Le,usage:I.UNIFORM|I.COPY_DST});l.push(v);let b=new ArrayBuffer(R),x=new Uint32Array(b),S=new Float32Array(b);x[0]=s,x[1]=r.routeCount,x[2]=e.length/4,S[4]=i.maxOpticalDepth,S[5]=i.activityEpsilon,i.device.queue.writeBuffer(m,0,a.routeRowsBytes),i.device.queue.writeBuffer(h,0,new Uint8Array(b));let ee=g(i.device,{label:`ulg-sph-participating-medium-pack-bind-group`,layout:y(o,0),entries:[{binding:0,resource:{buffer:a.fieldRowsBuffer}},{binding:1,resource:{buffer:m}},{binding:2,resource:{buffer:h}},{binding:3,resource:f},{binding:4,resource:p},{binding:5,resource:{buffer:_}}]});n.clearBuffer(_,0,4*Uint32Array.BYTES_PER_ELEMENT);let C=n.beginComputePass({label:`ulg-sph-participating-medium-pack-pass`});C.setPipeline(o),C.setBindGroup(0,ee);let w=Math.ceil(s/4);return C.dispatchWorkgroups(w,w,w),C.end(),a.active=!1,st(t,i,r,a,{opticalTexture:u,scatteringTexture:d,opticalTextureView:f,scatteringTextureView:p,routeRowsBuffer:m,packParamsBuffer:h,drawIndirectBuffer:_,renderUniformBuffer:v,packDispatch:Object.freeze([w,w,w])})}catch(e){a.active=!1;for(let e of l)X(e);throw e}}function lt(e,{inverseViewProjectionMatrix:t,cameraPositionM:n,viewportSize:r,lightDirection:i=[.38,.82,.42],lightIntensity:a=1,ambientIntensity:o=.18,stepCount:s=Be,depthEpsilon:c=1e-6,motionAgeS:l=0,motionRowCount:u=0}){let d=U(t,16),f=U(n,3),p=U(r,2),m=U(i,3),h=H(a),g=H(o),_=H(c);if(!d||!f||!p||p.some(e=>!(e>0))||!m||Math.hypot(...m)<=1e-12||!(h>=0)||!(g>=0)||!(_>=0))throw TypeError(`participating medium render uniforms are incomplete or non-finite`);let v=Math.max(B,Math.min(Ve,Math.round(H(s,Be)))),y=new Float32Array(z);y.set(d,0),y.set(f,16),y[19]=v,y.set(e.descriptorRecord.fieldMinM,20),y[23]=e.descriptorRecord.cellEdgeM,y.set(e.descriptorRecord.fieldMaxM,24),y[27]=g;let b=Math.hypot(...m);y[28]=m[0]/b,y[29]=m[1]/b,y[30]=m[2]/b,y[31]=h,y[32]=p[0],y[33]=p[1],y[34]=_;let x=Number.isFinite(Number(l))&&Number(l)>0?Number(l):0,S=Number.isSafeInteger(Number(u))&&Number(u)>0?Number(u):0;return y[36]=S>0?x:0,y[37]=e.descriptor.routeCount||0,y[38]=e.descriptor.resolution||0,y[39]=S,e.runtimeRecord.device.queue.writeBuffer(e.renderUniformBuffer,0,y),Object.freeze({stepCount:v,viewportSize:Object.freeze([...p]),readback:!1})}async function ut(e,t,{packedFrame:n=null,inverseViewProjectionMatrix:r=null,cameraPositionM:i=null,viewportSize:a=null,depthTextureView:o=null,lightDirection:s=[.38,.82,.42],lightIntensity:c=1,ambientIntensity:l=.18,stepCount:u=Be,depthEpsilon:d=1e-6,motionField:f=null,motionAgeS:p=0,decoupledBurstBypass:m=!1}={}){let h=ot(e),g=We.get(n);if(!g||!g.active||g.runtime!==e||!V(t)||typeof t.setPipeline!=`function`||typeof t.setBindGroup!=`function`||typeof t.drawIndirect!=`function`||!V(o))throw TypeError(`participating medium render requires a live packed frame, pass, and depth view`);let _=await h.renderPipelinePromise;if(ot(e),!g.active)throw TypeError(`participating medium packed frame was destroyed before rendering`);let v=f?.buffer&&f?.destroyed!==!0?f.buffer:h.emptyMotionBuffer,b=v===h.emptyMotionBuffer?0:Math.max(0,Math.floor(Number(f?.rowCount)||0)),x=globalThis.__ulgDecoupledPresentationBypassBurst;m&&(globalThis.__ulgDecoupledPresentationBypassBurst=!0);let S;try{S=lt(g,{inverseViewProjectionMatrix:r,cameraPositionM:i,viewportSize:a,lightDirection:s,lightIntensity:c,ambientIntensity:l,stepCount:u,depthEpsilon:d,motionAgeS:p,motionRowCount:b})}finally{m&&(globalThis.__ulgDecoupledPresentationBypassBurst=x)}let ee=g.cachedRenderBindGroup;return(!ee||g.cachedRenderDepthView!==o||g.cachedRenderMotionBuffer!==v)&&(ee=h.device.createBindGroup({label:`ulg-sph-participating-medium-render-bind-group`,layout:y(_,0),entries:[{binding:0,resource:{buffer:g.renderUniformBuffer}},{binding:1,resource:g.opticalTextureView},{binding:2,resource:g.scatteringTextureView},{binding:3,resource:h.sampler},{binding:4,resource:o},{binding:5,resource:{buffer:v}},{binding:6,resource:{buffer:g.routeRowsBuffer}}]}),g.cachedRenderBindGroup=ee,g.cachedRenderDepthView=o,g.cachedRenderMotionBuffer=v),t.setPipeline(_),t.setBindGroup(0,ee),t.drawIndirect(g.drawIndirectBuffer,0),Object.freeze({status:`participating-medium-render-encoded`,routeCount:n.routeCount,consumedSurfaceIndices:n.consumedSurfaceIndices,drawCountMode:n.drawCountMode,readback:!1,...S})}function dt(e){let t=We.get(e);if(!t||!t.active)return!1;t.active=!1,t.runtimeRecord.frames.delete(e);for(let e of[t.opticalTexture,t.scatteringTexture,t.routeRowsBuffer,t.packParamsBuffer,t.drawIndirectBuffer,t.renderUniformBuffer])X(e);return!0}var ft=`peercompute.ulg.worker-offscreen-resident-isosurface-presentation.v0`,pt=`peercompute.ulg.worker-offscreen-resident-isosurface-request.v0`,mt=`worker-offscreen-resident-isosurface-presentation-enqueued`,ht=`worker-offscreen-resident-isosurface-presentation-rendered`,gt=`worker-offscreen-resident-isosurface-presentation-failed`,_t=`worker-offscreen-resident-isosurface-presentation-superseded`,vt=`worker-owned-true-isosurface`,yt=`peercompute.ulg.worker-offscreen-resident-isosurface-presentation-frame.v0`,bt=`peercompute.ulg.sph-gpu-render-field.v1`,xt=1e3/60;function St(e){let t=new Float32Array(16);for(let n=0;n<16;n+=1)t[n]=Number(e[n])||0;for(let e=0;e<4;e+=1){let n=e*4;t[n+2]=.5*t[n+2]+.5*t[n+3]}return t}var Ct=`no-full-readback`,wt=`gpu-conservative-no-readback`,Tt=`depth24plus`,Et=`peercompute.ulg.worker-participating-medium-presentation.v0`,Dt=`not-requested`,Ot=M.ready,kt=M.empty,At=M.blocked,jt=Object.freeze([`ordered-isosurface-and-overlay`]),Mt=Object.freeze([`opaque-isosurface`,`depth-clipped-participating-medium`,`transparent-isosurface-and-overlay`]),Nt=4,Pt=8,Ft=64,It=128,Lt=class extends Error{};`${O}`;function Z(){return globalThis.performance?.now?.()??Date.now()}function Rt(e,t){return globalThis.GPUBufferUsage?.[e]??t}function Q(e){return!!(e&&typeof e==`object`&&(e.constructor?.name===`GPUBuffer`||typeof e.mapAsync==`function`||typeof e.getMappedRange==`function`))}function zt({device:e,retained:t}={}){let n=t?.residentProductMass??null;if(!n)return Object.freeze({productEventBuffer:null,productEventSource:null,productEventCount:0,productEventLiveCountDescriptor:null});let r=n.productEventBuffer??null,i=Number(n.productEventRowCount),a=Number(n.productEventRowCapacity??n.productEventRowCount);if(!(r||n.productEventLiveCountAuthority||_e(n)||Number.isFinite(i)&&i>0||Number.isFinite(a)&&a>0))return Object.freeze({productEventBuffer:null,productEventSource:null,productEventCount:0,productEventLiveCountDescriptor:null});let o=r?ye(n,e):null,s=o?.expectedRowCapacity??0,c=s*T*Float32Array.BYTES_PER_ELEMENT;if(n.productEventBufferRetained!==!0||!r||!o||!ve(o,{handle:n,device:e})||o.hostObserved!==!1||!Number.isSafeInteger(s)||s<=0||o.rowCapacity!==s||o.expectedRowStrideVec4!==T/4||o.rowStrideFloats!==T||!Number.isSafeInteger(i)||i!==s||!Number.isSafeInteger(a)||a!==s||!(Number(r.size)>=c))throw TypeError(`worker-owned isosurface requires an exact retained product-event buffer and authenticated GPU live-count capacity`);return Object.freeze({productEventBuffer:r,productEventSource:n,productEventCount:s,productEventLiveCountDescriptor:o})}function Bt(e){if(!e)return null;if(!Object.hasOwn(e,`__ulgActiveBorrowCount`))throw TypeError(`worker-owned isosurface requires a borrowable retained product-event source`);let t=Math.max(0,Math.floor(Number(e.__ulgActiveBorrowCount)||0));if(e.__ulgActiveBorrowCount=t+1,Number(e.__ulgActiveBorrowCount)!==t+1)throw TypeError(`worker-owned isosurface could not pin its retained product-event source`);let n=!1;return()=>n?!1:(n=!0,e.__ulgActiveBorrowCount=Math.max(0,(Number(e.__ulgActiveBorrowCount)||0)-1),!0)}function Vt(e,t){if(!i(t))return null;let n=t?.dispersedMediumOptics??null,r=Number(t?.particleCount),a=Number(n?.rowCount),o=Number(n?.rowStrideFloats),s=Number(n?.bufferByteLength),c=a*o*Float32Array.BYTES_PER_ELEMENT;if(!n||n.ownsBuffer!==!0||n.destroyed===!0||t.ownsDispersedMediumOpticsBuffer!==!0||t.dispersedMediumOpticsAuthority!==n.authority||t.dispersedMediumOpticsBuffer!==n.buffer||t.dispersedMediumOpticsRowCount!==n.rowCount||t.dispersedMediumOpticsRowStrideFloats!==n.rowStrideFloats||t.dispersedMediumOpticsBufferByteLength!==n.bufferByteLength||!Number.isSafeInteger(r)||r<=0||n.particleCount!==r||!Number.isSafeInteger(a)||a!==r||!Number.isSafeInteger(o)||o<=0||!Number.isSafeInteger(s)||s<=0||s!==c||!Number.isSafeInteger(Number(n.buffer?.size))||Number(n.buffer?.size)!==s)throw TypeError(`worker-owned isosurface rejected torn dispersed-medium particle-upload aliases`);return Object.freeze({sidecar:n,release:l(e,n)})}function Ht(e){if(!e||typeof e!=`object`)throw TypeError(`worker-owned isosurface requires object surface metadata`);let t={...e};return(Array.isArray(e.boundsCenterM)||ArrayBuffer.isView(e.boundsCenterM))&&(t.boundsCenterM=Object.freeze(Array.from(e.boundsCenterM))),(Array.isArray(e.colorLinear)||ArrayBuffer.isView(e.colorLinear))&&(t.colorLinear=Object.freeze(Array.from(e.colorLinear))),(Array.isArray(e.opticalScatteringSourceLinear)||ArrayBuffer.isView(e.opticalScatteringSourceLinear))&&(t.opticalScatteringSourceLinear=Object.freeze(Array.from(e.opticalScatteringSourceLinear))),e.opticalState&&typeof e.opticalState==`object`&&(t.opticalState=Object.freeze({...e.opticalState})),Object.freeze(t)}function $(e,t){if(!(Array.isArray(e)||ArrayBuffer.isView(e))||e.length!==t)return null;let n=Array.from(e,Number);return n.every(Number.isFinite)?n:null}function Ut(e){let t=$(e,16);if(!t)return null;let n=Array.from({length:4},(e,n)=>Array.from({length:8},(e,r)=>r<4?t[r*4+n]:+(r-4===n)));for(let e=0;e<4;e+=1){let t=e;for(let r=e+1;r<4;r+=1)Math.abs(n[r][e])>Math.abs(n[t][e])&&(t=r);let r=n[t][e];if(!Number.isFinite(r)||Math.abs(r)<=1e-12)return null;t!==e&&([n[e],n[t]]=[n[t],n[e]]);for(let t=0;t<8;t+=1)n[e][t]/=r;for(let t=0;t<4;t+=1){if(t===e)continue;let r=n[t][e];if(r!==0)for(let i=0;i<8;i+=1)n[t][i]-=r*n[e][i]}}let r=new Float32Array(16);for(let e=0;e<4;e+=1)for(let t=0;t<4;t+=1){let i=n[e][t+4];if(!Number.isFinite(i))return null;r[t*4+e]=i}return r}function Wt(e){if(e?.collectiveOpticalRoute===!0||e?.collectiveOpticalRouteSchema!=null||e?.collectiveOpticalRouteKey!=null||e?.collectiveOpticalRouteId!=null)return!0;if(e?.opticalStateId==null)return!1;let t=Number(e?.opticalStateId);return!Number.isSafeInteger(t)||t!==0}function Gt(e){let t=e?.participatingMedium??null,n=t?.status??Dt,r=n===Ot&&!!t?.packedFrame,i=Math.max(0,Number(t?.collectiveSurfaceCount)||0);return Object.freeze({schema:Et,status:n,presentationComposition:i>0?`marching-cubes-isosurfaces-plus-participating-medium`:`marching-cubes-isosurfaces`,marchingCubesSurfaceCount:e?.surfaces?.length??0,collectiveOpticalSurfaceCount:i,participatingMediumAggregateDrawCount:+!!r,collectiveOpticalShellFallbackCount:0,participatingMediumDepthClipped:r,participatingMediumPremultipliedAlpha:r,presentationPassOrder:e?.presentationPassOrder??(r?Mt:jt)})}function Kt(e){let t=Math.max(0,Number(e?.drawMotionAgeS)||0),n=Number(e?.motionPacing?.maxSimulationAgeS)||0;if(!(t>0)||!(n>0))return t;let r=n*.65;return r*(1-Math.exp(-t/r))}function qt(e={},t={}){let n=t.metadata||{},r=t.translation?.positionTransform||t.descriptor?.positionTransform||{},i=new Float32Array(44),a=$(e.viewProjectionMatrix,16)||[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];i.set(a,0);let o=$(r.originM,3)||[0,0,0];i.set(o,16),i[19]=Number(r.scaleM)||1;let s=Number.isFinite(Number(r.gridBias))?Number(r.gridBias):-.5;i[20]=s,i[21]=s,i[22]=s;let c=Math.max(0,Number(n.transparencyClassId)||0),l=Math.max(0,Number(n.phaseId)||0),u=Number(n.opticalResponseAuthorityFlag)>0,d=c>.5&&c<1.5||l>2.5&&l<3.5,f=Number(n.opticalEffectiveOpacity);i[23]=u&&d?Math.min(1,Math.max(0,Number.isFinite(f)?f:0)):1;let p=$(n.colorLinear,3)||[.72,.82,.94];i.set(p,24);let m=Number(n.opticalRoughness);if(i[27]=Number.isFinite(m)?Math.min(1,Math.max(.05,m)):c>0?.12:.42,i.set($(e.cameraPositionM,3)||[0,0,0],28),i[31]=Math.max(0,Number(n.emissiveTemperatureK)||0),i[32]=c,i[33]=l,i[34]=Number(n.depthWriteFlag)===0?0:1,i[35]=+!!u,e.motionField?.buffer){let n=new Uint32Array(i.buffer);n[36]=t.descriptor?.fieldOffset??0,n[37]=t.metadata?.resolution??0,n[38]=e.motionField.rowCount,i[40]=Kt(e),i[41]=Math.abs(i[19])}return i}function Jt(e=[]){let t=(Array.isArray(e)?e:[]).map(e=>e?.metadata??e).filter(Boolean).filter(e=>{let t=Number(e.transparencyClassId)||0,n=Number(e.phaseId)||0;return t>.5&&t<1.5||n>2.5&&n<3.5}),n=t.filter(e=>Number(e.opticalResponseAuthorityFlag)>0),r=n.filter(e=>Number(e.opticalEffectiveOpacity)>0);return Object.freeze({schema:`peercompute.ulg.worker-isosurface-optical-presentation.v0`,status:t.length===0?`no-gas-surfaces`:n.length===t.length?`all-gas-surfaces-closure-governed`:`gas-surface-optical-authority-incomplete`,gasSurfaceCount:t.length,closureGovernedGasSurfaceCount:n.length,visibleClosureGasSurfaceCount:r.length,opticallyThinHiddenGasSurfaceCount:n.length-r.length,allGasSurfacesClosureGoverned:t.length>0&&n.length===t.length,heuristicGasOpacityUsed:t.length>n.length,opticalProvenanceSources:[...new Set(n.map(e=>e.opticalProvenanceSource).filter(Boolean))].sort()})}function Yt(e){return{errorName:e instanceof Error?e.name:null,errorMessage:e instanceof Error?e.message:String(e),errorStack:e instanceof Error?String(e.stack||``).slice(0,2e3):null}}function Xt(e={}){return Object.freeze({schema:ft,presentationGeometry:vt,sameDevicePresentation:!0,gpuToCpuReadbackBytes:0,fullParticleReadbackPerformed:!1,fullParticleReadbackFree:!0,authoritativeStateMutation:!1,scientificValidation:!1,sphValidation:!1,fullPhysicsValidation:!1,...e})}function Zt({request:e=null,retained:t=null}={}){let n=e?.surfaceTable,r=$(e?.viewProjectionMatrix,16),i=$(e?.cameraPositionM,3),a=[],o=null;try{o=de(e?.nativeSurfaceMaterial)}catch{a.push(`native-surface-material`)}return e?.schema!==`peercompute.ulg.worker-offscreen-resident-isosurface-request.v0`&&a.push(`request-schema`),e?.enabled!==!0&&a.push(`request-disabled`),(n?.schema!==bt||!(n?.records instanceof Float32Array)||!Array.isArray(n?.metadata)||n.metadata.length!==Number(n.surfaceCount)||n.surfaceCount<=0||n.totalFieldCells<=0)&&a.push(`surface-table`),r||a.push(`view-projection`),i||a.push(`camera-position`),Number.isFinite(Number(e?.fieldPadding))||a.push(`field-padding`),Number(e?.refEdgeM)>0||a.push(`reference-edge`),(t?.status!==`worker-retained-particle-state-ready`||t?.sameWorkerPrivateReferences!==!0||t?.postMessageTransportAllowed!==!1)&&a.push(`same-worker-retained-authority`),(!t?.sphParticleState||!t?.mlsMpmParticleState||!t?.sphParticleUpload||!t?.mlsMpmParticleUpload||!t?.successorSourceFamily&&t?.executionMode!==`tier0-fused-resident-sequence`)&&a.push(`retained-private-references`),(!Q(t?.sourceStateBuffer)||!Q(t?.sourceThermoBuffer)||!Q(t?.sourceMechanicsBuffer)||!Q(t?.sourceIdentityBuffer))&&a.push(`retained-gpu-buffers`),Object.freeze({ok:a.length===0,status:a.length===0?`worker-owned-isosurface-admission-ready`:`worker-owned-isosurface-admission-blocked`,reason:a.length===0?null:a.join(`,`),blockers:Object.freeze(a),surfaceCount:Math.max(0,Math.floor(Number(n?.surfaceCount)||0)),totalFieldCells:Math.max(0,Math.floor(Number(n?.totalFieldCells)||0)),particleCount:Math.max(0,Math.floor(Number(t?.particleCount)||0)),viewProjectionMatrix:r,cameraPositionM:i,nativeSurfaceMaterial:o})}function Qt(e={}){return[e.surfaceIndex??0,e.surfaceKey??``,...e.dims||[],...e.scalarStrides||[],e.scalarOffset??0,e.scalarBufferByteLength??0,e.normalSign??-1,e.scalarType??`f32`].join(`|`)}function $t(e){return S({device:e.device,scalarBuffer:e.scalarBuffer,dims:e.dims,scalarStrides:e.scalarStrides,scalarOffset:e.scalarOffset,bufferByteLength:e.scalarBufferByteLength,scalarType:e.scalarType||`f32`,normalSign:e.normalSign,label:e.label||`ulg-worker-isosurface-${e.surfaceKey||e.surfaceIndex||0}`,source:e.source||`ulg-render-field-density-storage-buffer`})}function en(e){return e?.extensionExecution||null}function tn(e,t){try{e?.releaseTemperatureRows?.()}catch{}try{e?.translation?.destroyExtensionSurfaceBuffers?.({force:!0,releaseLeases:!0,reason:t})}catch{}try{e?.rawExecution?.result?.release?.()}catch{}try{d(e?.uniformBuffer)}catch{}}function nn({device:e,context:t,format:i,depthFormat:l=Tt,getDepthView:d,getDepthTexture:m=null,getViewportSize:g=null,drawOverlay:v=null,onTerminal:y=null,onFrameSubmitted:b=null,waitForPresentationOpportunity:S=null,getFramebufferEpoch:w=null,nextPresentationQueueCompletionSerial:T=null,temporalNowMs:D=Z,presentationPauseClock:O=Te(),captureRenderRows:de=E,buildRenderField:_e=se,buildPresentationFrame:ve=null,createNativeSurfaceMaterial:ye=le,createParticipatingMediumDescriptor:ke=rt,createParticipatingMediumGpu:je=at,encodeParticipatingMediumPack:Me=ct,encodeParticipatingMediumRender:Ne=ut,destroyParticipatingMediumPackedFrame:Fe=dt}={}){if(!e?.createBuffer||!e?.queue?.submit)throw TypeError(`worker-owned isosurface presenter requires a WebGPU device`);if(!t?.getCurrentTexture||!i)throw TypeError(`worker-owned isosurface presenter requires a configured WebGPU canvas context`);if(typeof d!=`function`)throw TypeError(`worker-owned isosurface presenter requires a depth-view provider`);if(typeof w!=`function`)throw TypeError(`worker-owned isosurface presenter requires a framebuffer-epoch provider`);let k=!1,A=0,j=0,M=!1,N=null,P=null,F=null,I=null,L=null,Ie=0,R=!0,z=0,Le=new AbortController,Re=null,ze=null,Be=null,B=null,Ve=null,He=0,Ue=0,We=null,Ge=null,Ke=null,V=Promise.resolve(),H=null,U=null,qe=()=>{H?.abort(),U?.abort()},Je=null,W=null,G=0,Ye=null,Xe=new Set,Ze=null,Qe=0,$e=null,et=!1,tt=0,K=0,q=0,nt=0,J=0,it=null,ot=null,Y=null,X=null,st=new Set,lt=(e=!1)=>{if(st.size!==0){for(let t of[...st])if(e||K>=t.targetSerial){st.delete(t);try{t.wake(K)}catch{}}}},pt=async(e=50)=>{let t=X;return t?(await Promise.race([t,new Promise(t=>globalThis.setTimeout(t,e))]),!0):!1},vt=async({afterSerial:t=K,timeoutMs:n=14,force:r=!1}={})=>{let i=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,a=()=>!!(i&&!k&&R&&I?.motionField?.buffer&&I?.motionPacing&&I.invalidationEpoch===j&&(I.lastDisplayedMotionAgeS||0)<I.motionPacing.maxSimulationAgeS);if(!a())return K;let o=await pt(18);if(o&&!a())return K;let s=!r&&(q>=7||o&&q>=5),c=r?q>=22?2:1:q<5?0:s?Math.min(2,Math.max(1,Math.ceil((q-5)/10))):1,l=(s||r?Math.max(t,K):t)+c;if(c<=0||K>=l)return K;let u=Math.max(Number(n)||12,Math.min(24,12+c*6)),d=Math.max(4,Math.min(24,u));return new Promise(e=>{let t=!1,n=null,r={targetSerial:l,wake:()=>{t||(t=!0,st.delete(r),n!=null&&globalThis.clearTimeout(n),e(K))}};st.add(r),n=globalThis.setTimeout(r.wake,d)})},bt=new Map,xt=(e,t,n={})=>{try{y?.(Xt({status:t,requestGeneration:e.generation,sourceCapturedBeforePhysicsContinuation:!0,...e.receiptFields,...n,updatedAtMs:Z()}))}catch{}},Et=(t,n)=>{if(!t)return;let r=()=>{try{t.destroyRenderRowsBuffer?.({reason:n})}catch{try{t.destroyRenderRowsBuffer?.()}catch{}}};try{f(e,r)}catch{r()}},Dt=e=>!e||e.productEventSourceBorrowReleased?!1:(e.productEventSourceBorrowReleased=!0,e.releaseProductEventSourceBorrow?.()===!0),jt=e=>!e||e.dispersedMediumSourceBorrowReleased?!1:(e.dispersedMediumSourceBorrowReleased=!0,e.releaseDispersedMediumSourceBorrow?.()===!0),Mt=e=>{if(!e?.ledgerParcelsBorrow)return;let t=e.ledgerParcelsBorrow;e.ledgerParcelsBorrow=null,t.release()},Q=(t,n)=>{if(!t)return;if(B?.releaseFrame(t),t.motionField){let n=t.motionField;t.motionField=null,f(e,()=>n.destroy())}for(let e of t.surfaces||[])tn(e,n);let r=t.participatingMedium;if(r?.packedFrame&&r.released!==!0){r.released=!0;try{Fe(r.packedFrame)}catch{}}},qt=t=>{let n=L;L=null,n&&bn(()=>{f(e,()=>Q(n.frame,t))}).catch(()=>{})},nn=t=>{if(t)try{f(e,()=>t.destroy())}catch{t.destroy()}},rn=()=>($e||=je(e,{colorFormat:i,depthFormat:l}),$e),an=()=>(B||=ye({device:e,format:i,depthFormat:l,onAppearanceReady(){k||Bn({reason:`worker-native-appearance-ready`}).catch(()=>{})}}),B),on=async e=>{if(!(!e||e.released)){e.released=!0;try{await e.wrapper?.adapter?.release?.({destroyDevice:!1})}catch{}}},sn=async()=>{let e=[...bt.values()];bt.clear(),await Promise.all(e.map(on))},cn=async t=>Ze&&Qe>=t?Ze:(await sn(),Ze?.destroy?.(),Qe=Math.max(4,Math.ceil(t)),Ze=e.createBuffer({label:`ulg-worker-owned-isosurface-render-field`,size:Qe,usage:Rt(`STORAGE`,It)|Rt(`COPY_SRC`,Nt)|Rt(`COPY_DST`,Pt)}),Ze),ln=async t=>{let n=Qt(t),r=bt.get(n);if(r&&!r.released&&r.scalarBuffer===t.scalarBuffer)return r;r&&await on(r);let i=$t(t),a=re({device:e,volume:i,adapterId:`webgpu-marching-cubes.buffer-volume.v0`,adapterFactory({device:e,volume:t}){return x({device:e,volume:t,adapterId:`webgpu-marching-cubes.buffer-volume.v0`})}}),o={signature:n,scalarBuffer:t.scalarBuffer,volume:i,wrapper:a,released:!1};return bt.set(n,o),o},un=e=>[...e.surfaces||[]].sort((t,n)=>{let r=e=>e.translation?.surfaceDraw?.surfaces?.[0]||e.metadata||{},i=e=>Number.isFinite(Number(r(e).renderOrder))?Number(r(e).renderOrder):Number(r(e).transparencyClassId)||0,a=t=>{let n=$(r(t).boundsCenterM,3),i=$(e.cameraPositionM,3);return n&&i?n.reduce((e,t,n)=>e+(t-i[n])**2,0):0};return i(t)-i(n)||(ge(t)===`opaque`?a(t)-a(n):a(n)-a(t))}),dn=null,fn=null,pn=Object.freeze({h2o:[.78,.9,.98],ice:[.78,.9,.98],fe:[.55,.56,.6]}),mn=(t,r)=>{if(r?.solidRigidIsosurfaceSplatted===!0)return!1;let a=r?.solidRigidFamily??n(e);return!a||a.destroyed||a.device!==e||!Array.isArray(r.viewProjectionMatrix)?!1:(dn??=Ae(e,{colorFormat:i,depthFormat:l}),dn.draw(t,a,{viewProjection:St(r.viewProjectionMatrix),colorLinear:pn[String(a.materials?.[0]).toLowerCase()]??[.7,.7,.72]}),!0)},hn=(t,n)=>{let o=n?.deformableSolidFamily??r(e);if(!o||o.destroyed||o.device!==e||!Array.isArray(n.viewProjectionMatrix))return!1;fn??=a(e,{colorFormat:i,depthFormat:l});let s=St(n.viewProjectionMatrix);for(let e of o.entries)fn.draw(t,e.stage,{viewProjection:s,colorLinear:pn[String(e.material).toLowerCase()]??[.76,.58,.36]});return!0},gn=async(n,{viewProjectionMatrix:a=n.viewProjectionMatrix,cameraPositionM:o=n.cameraPositionM,reason:s=`worker-owned-isosurface-frame`,allowLaggedGeneration:c=!1,requiresVisibleFrame:f=!1,requiresRecoverableFrame:h=!1,playbackRevision:_=null,motionOnly:y=!1,submissionBoundary:x=null,onSubmissionQueued:ee=null,submissionDeadlineMs:C=null,expectedFramebufferEpoch:te=null,signal:ne=null,motionAgeS:E=n.lastDisplayedMotionAgeS||0}={})=>{let re=!1,ie=()=>!!(!k&&ne?.aborted!==!0&&(re||C==null||Number.isFinite(C)&&D()<=C)&&(_==null||_===z)&&(!y||R)&&n?.invalidationEpoch===j&&(te==null||Number(w())===te)&&n.generation>=He&&(!f||I===n)&&(!h||L?.frame===n)&&(A===n.generation||c===!0));if(!ie())return!1;let ae=n.participatingMedium?.status===Ot?n.participatingMedium.packedFrame:null,oe=ae?rn():null;if(await Promise.all([an().ready,oe?.ready]),!ie())return!1;let se=Re||$(a,16),le=ze||$(o,3);se&&(n.viewProjectionMatrix=[...se]),le&&(n.cameraPositionM=[...le]);let O=an(),de=typeof g==`function`?null:t.getCurrentTexture(),me=$(typeof g==`function`?g():[de?.width,de?.height],2);if(!me||me.some(e=>!(e>0)))throw Error(`native material presentation requires a positive viewport`);let _e;do if(_e=Be,n.nativeSurfaceAppearance=_e||n.request.nativeSurfaceMaterial,await O.prepare(n,me),!ie())return!1;while(_e!==Be);Re&&(n.viewProjectionMatrix=[...Re]),ze&&(n.cameraPositionM=[...ze]);let ve=Ut(n.viewProjectionMatrix);if(!ve)throw Error(`native material requires an invertible camera`);E=Math.max(E,n.lastDisplayedMotionAgeS||0),n.drawMotionAgeS=E;let ye=!et&&typeof e.pushErrorScope==`function`&&typeof e.popErrorScope==`function`,Ce=!1,we=async()=>Ce?(Ce=!1,e.popErrorScope()):null,Te,Ee,De;if(Number(n?.producerRequiredFlushCount)>0){let t=p(e);t.flushCount<n.producerRequiredFlushCount&&t.hasHeldWork&&u(e,`isosurface-producer-dependency`),n.producerRequiredFlushCount=0}ye&&(e.pushErrorScope(`validation`),Ce=!0);let Oe=!x&&typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,ke=e=>{if(!Oe)return e();let t=globalThis.__ulgDecoupledPresentationBypassBurst;globalThis.__ulgDecoupledPresentationBypassBurst=!0;try{return e()}finally{globalThis.__ulgDecoupledPresentationBypassBurst=t}};try{let a=e.createCommandEncoder({label:`ulg-worker-owned-isosurface-presentation`}),o=t.getCurrentTexture(),s=o.createView(),c=d(),u=un(n),f=[`opaque-isosurface`],p=(e,t,r={})=>{if(O.draw(e,n,t,{inverse:ve,...r})!==!0)throw Error(`native isosurface draw is missing mandatory GPU buffers`)};if(ke(()=>{let t=a.beginRenderPass({label:`ulg-worker-owned-isosurface-opaque-pass`,colorAttachments:[{view:s,clearValue:O.clearValue(n),loadOp:`clear`,storeOp:`store`}],depthStencilAttachment:{view:c,depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});try{O.drawBackground(t,n);let i=n?.deformableSolidFamily??r(e),a=i&&!i.destroyed&&i.device===e&&Array.isArray(n.viewProjectionMatrix)?new Set(i.entries.map(e=>Number(e.domainId)).filter(e=>Number.isFinite(e)&&e>0)):null;for(let e of u)ge(e)===`opaque`&&(a&&Number(e?.metadata?.phaseId)===1&&a.has(Number(e?.metadata?.renderDomainId))||p(t,e));mn(t,n),hn(t,n)}finally{t.end()}let d=n?.request?.nuclearCherenkovSources,h=null;if(n?.request&&`nuclearCherenkovSources`in n.request&&!(d?.sources?.length>0))ue(e)?.activeSourceCount>0&&he(e);else{let t=ue(e),n=d?.sources?.length>0?ce(d):``;d?.sources?.length>0&&(!(t?.activeSourceCount>0)||n&&t?.descriptorSignature!==n)&&(pe(e,{nuclearDescriptor:d}),t=ue(e)),t?.activeSourceCount>0&&t.cherenkovSourcesBuffer&&(h=t)}let g=u.filter(e=>ge(e)===`refractive`);g.length&&f.push(`refractive-isosurface`);for(let t of g){O.copySceneColor(a,o);let r=typeof m==`function`?m():null,u=!!(r&&typeof O.copyOpaqueDepth==`function`&&O.copyOpaqueDepth(a,r)!==!1),d=a.beginRenderPass({label:`ulg-worker-owned-isosurface-refractive-backface-pass`,colorAttachments:[],depthStencilAttachment:{view:O.backDepthView(),depthClearValue:1,depthLoadOp:`clear`,depthStoreOp:`store`}});try{p(d,t,{backface:!0})}finally{d.end()}let f=a.beginRenderPass({label:`ulg-worker-owned-isosurface-refractive-pass`,colorAttachments:[{view:s,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:c,depthLoadOp:`load`,depthStoreOp:`store`}});try{if(p(f,t,{refractive:!0,hasOpaqueDepth:u}),h){Ve??=fe(e,{colorFormat:i,depthFormat:l});let r=O.getSurfaceDrawResources?.(n,t),a=t.translation?.surfaceVertices,o=t.translation?.surfaceDraw?.drawIndirectRowsBuffer;r?.opticalRecordsBuffer&&a&&o&&t.uniformBuffer&&Ve.draw(f,{compactPositionRowsBuffer:a.compactPositionRowsBuffer,compactNormalRowsBuffer:a.compactNormalRowsBuffer,drawIndirectRowsBuffer:o,cameraUniformBuffer:t.uniformBuffer,opticalRecordsBuffer:r.opticalRecordsBuffer,motionFieldBuffer:n.motionField?.buffer??null,motionUniformBuffer:r.motionUniformBuffer??null,backDepthView:O.backDepthView(),cherenkovSourcesBuffer:h.cherenkovSourcesBuffer})}}finally{f.end()}}}),ae){f.push(`depth-clipped-participating-medium`);let e=a.beginRenderPass({label:`ulg-worker-owned-participating-medium-pass`,colorAttachments:[{view:s,loadOp:`load`,storeOp:`store`}]});try{await Ne(oe,e,{packedFrame:ae,inverseViewProjectionMatrix:ve,cameraPositionM:n.cameraPositionM,viewportSize:me,depthTextureView:c,lightDirection:[.38,.82,.42],motionField:n.motionField,motionAgeS:Kt(n),decoupledBurstBypass:Oe})}finally{e.end()}}if(f.push(`transparent-isosurface-and-overlay`),ke(()=>{let e=a.beginRenderPass({label:`ulg-worker-owned-isosurface-transparent-overlay-pass`,colorAttachments:[{view:s,loadOp:`load`,storeOp:`store`}],depthStencilAttachment:{view:c,depthLoadOp:`load`,depthStoreOp:`discard`}});try{for(let t of u)ge(t)===`vapor`&&p(e,t);v?.(e,n.viewProjectionMatrix,n.boxDimsM)}finally{e.end()}}),De=Object.freeze(f),!ie())return await we(),!1;if(Te=Number(w()),!Number.isSafeInteger(Te)||Te<=0)throw Error(`worker-owned isosurface framebuffer epoch is unavailable`);let h=a.finish();if(Ee=Z(),Number(w())!==Te||!ie())return await we(),!1;ke(()=>{e.queue.submit([h])}),re=!0,K+=1,lt(),n.lastSubmittedMotionAgeS=E,He=Math.max(He,n.generation);let g=Ce?await we():null;if(g)throw Error(g.message||String(g));ye&&(et=!0)}catch(e){try{await we()}catch{}throw e}if(!ie()||Number(w())!==Te)return!1;if(typeof e.queue?.onSubmittedWorkDone!=`function`)throw Error(`worker-owned isosurface presentation queue completion is unavailable`);let Ae=typeof T==`function`?Number(T()):tt+1;if(!Number.isSafeInteger(Ae)||Ae<=tt)throw Error(`worker-owned isosurface presentation queue completion serial did not advance`);tt=Ae;let je=ke(()=>e.queue.onSubmittedWorkDone()),Me=!1,Pe=Promise.resolve(je).then(()=>{Me=!0,X===Pe&&(X=null)},()=>{X===Pe&&(X=null)});X=Pe;let Fe=(()=>{try{if(typeof S!=`function`)throw Error(`worker-owned isosurface presentation opportunity observer is unavailable`);return Promise.resolve(S({afterGpuCompletion:je,isCurrent:()=>ie()&&Number(w())===Te,signal:ne})).then(e=>{if(e?.available===!0&&!Me)throw Error(`worker-owned isosurface presentation opportunity preceded GPU completion`);return e})}catch(e){return Promise.reject(e)}})();if(Fe.catch(()=>{}),ee?.(),await je,!ie()||Number(w())!==Te)return!1;let M=Z(),N=Math.min(40,Math.max(0,M-Ee));q=Math.max(N,q*.85+N*.15);let P=await Fe,F=P?.available===!1&&P.method===`worker-request-animation-frame-timeout`;if(!F&&(!ie()||Number(w())!==Te))return!1;if(P?.available!==!0)throw new(F?Lt:Error)(`worker-owned isosurface lacked a post-GPU presentation opportunity`);let Ie=Number.isFinite(Number(P.observedAtMs))?Number(P.observedAtMs):Z(),Le=Jt(n.opticalMetadataSnapshots||n.surfaces);n.presentationPassOrder=De;let B=Gt(n),Ue=Object.freeze({presentationFrameSchema:yt,presentationFrameStatus:`worker-owned-isosurface-presentation-opportunity`,presentationFrameAdmitted:!0,nativeMaterialShader:`existing-native-compact-surface-with-retained-motion`,condensedDepthTestEnabled:!0,condensedDepthWriteEnabled:!0,vaporDepthTestEnabled:!0,vaporDepthWriteEnabled:!1,isosurfaceTemporalPresentation:E>0,isosurfacePresentationMotionAgeS:E,isosurfacePresentationSourceTimeS:n.sourceTimeS??null,isosurfacePresentationMotionMethod:E>0?`bounded-gpu-field-velocity-extrapolation`:`committed-source-mesh`,presentationOnly:E>0,authoritativeStateMutation:!1,presentationFrameGpuCompleted:!0,presentationFrameGpuCompletionMethod:`worker-device.queue.onSubmittedWorkDone`,presentationFramePresentationOpportunity:!0,presentationFramePresentationOpportunityMethod:P.method??null,presentationFrameSubmitToGpuCompleteMs:Math.max(0,M-Ee),presentationFrameSubmitToPresentationOpportunityMs:Math.max(0,Ie-Ee),presentationQueueCompletionCount:tt,presentationQueueCompletionSerial:Ae,presentationQueueCompletionMethod:`worker-device.queue.onSubmittedWorkDone`,presentationQueueCompletionScope:Se,physicsQueuePrefixCoverage:x?be:xe,physicsHostQueueFenceParticipation:x?!0:null,...x?{physicsContinuationBlocked:!0,presentationQosHostQueueFenceCount:1,motionPresentationQosBoundary:x}:{},workerFramebufferEpoch:Te,workerOwnedOpticalPresentation:Le,workerOwnedParticipatingMediumPresentation:B,presentationComposition:B.presentationComposition,marchingCubesSurfaceCount:B.marchingCubesSurfaceCount,collectiveOpticalSurfaceCount:B.collectiveOpticalSurfaceCount,participatingMediumStatus:B.status,participatingMediumAggregateDrawCount:B.participatingMediumAggregateDrawCount,collectiveOpticalShellFallbackCount:B.collectiveOpticalShellFallbackCount,participatingMediumDepthClipped:B.participatingMediumDepthClipped,participatingMediumPremultipliedAlpha:B.participatingMediumPremultipliedAlpha,presentationPassOrder:B.presentationPassOrder});n.lastDisplayedMotionAgeS=E;try{b?.({reason:s,generation:n.generation,surfaceCount:n.totalSurfaceCount??n.surfaces.length,sphStep:n.sphStep,...Ue})}catch{}return Ue},_n=0,vn=0,yn=null,bn=e=>{vn+=1;let t=V.then(e);return V=t.then(e=>{--vn,e&&(yn=D())},()=>{--vn}),t},xn=()=>yn==null||D()-yn>16.666666666666668,Sn=(e,t)=>bn(()=>gn(e,t)),Cn=e=>{if(k||!R||I!==e||!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==j||e.generation<He)return!1;let t=De(e.motionPacing,D());return t>(e.lastDisplayedMotionAgeS||0)&&t<e.motionPacing.maxSimulationAgeS},wn=({waitForPendingSlot:e=!1}={})=>typeof e!=`boolean`||U||!xn()&&(H||vn>0)?!1:(e||!H)&&Cn(I),Tn=()=>{Ue+=1,We!=null&&globalThis.clearTimeout(We),We=null,Ge?.(),Ge=null},En=t=>{if(Tn(),!R||!t?.motionField?.buffer||!t.motionPacing)return;let n=Ue,r=z,i=Le.signal,a=()=>!k&&I===t&&R&&r===z&&t.invalidationEpoch===j&&Ue===n,o=Symbol(`coalesced-isosurface-temporal-frame`),s=!1,c=!1;(async()=>{for(;a();){let n=D(),l=De(t.motionPacing,n);if(l==null||s&&l>=t.motionPacing.maxSimulationAgeS)return;let u=null;if(l>(t.lastDisplayedMotionAgeS||0)){try{u=await bn(()=>{if(!a())return!1;let e=De(t.motionPacing,D());if(e==null||s&&e>=t.motionPacing.maxSimulationAgeS)return!1;let n=t.lastDisplayedMotionAgeS||0;if(!(e>n))return o;let c=Math.fround(Kt({motionPacing:t.motionPacing,drawMotionAgeS:n}));return Math.fround(Kt({motionPacing:t.motionPacing,drawMotionAgeS:e}))>c?gn(t,{reason:`worker-owned-isosurface-temporal-presentation`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,playbackRevision:r,motionOnly:!0,signal:i,motionAgeS:e}):e>=t.motionPacing.maxSimulationAgeS?!1:o})}catch(e){if(!(e instanceof Lt))throw e;if(!a())return;t.temporalPresentationError=e.message;let n=De(t.motionPacing,D());if(!Number.isFinite(n)||n>=t.motionPacing.maxSimulationAgeS)return;s=!0,u=o}if(!u||!a())return;u!==o&&(s=!1,t.temporalPresentationError=null,Dn(t,`presentation-only retained GPU field motion`,u))}if((t.lastDisplayedMotionAgeS||0)>=t.motionPacing.maxSimulationAgeS)return;let d=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,f=!!(u&&u!==o&&(Number(u.presentationFrameSubmitToPresentationOpportunityMs)>=4||d&&u.presentationFramePresentationOpportunityMethod===`worker-request-animation-frame-after-gpu-completion`)),p=Math.max(J,nt+q),m=!!(F||P||G>0||Y!=null&&t.sourceTimeS!=null&&Y>=t.sourceTimeS);if(!t.buildHandoffSlowed&&m&&p>=1&&t.motionPacing&&(t.lastDisplayedMotionAgeS||0)>=t.motionPacing.maxSimulationAgeS*.5&&(t.lastDisplayedMotionAgeS||0)<t.motionPacing.maxSimulationAgeS){t.buildHandoffSlowed=!0;let e=Math.min(.2,Math.max(.12,J*1.25/1e3,(nt*2+q*1.5)/1e3)),n=Ce(t.motionPacing,D(),e,t.lastDisplayedMotionAgeS||0);n!==t.motionPacing&&(t.motionPacing=n)}let h=1e3/t.motionPacing.targetHz-(D()-n),g=d?0:2;!u&&!c&&(t.lastDisplayedMotionAgeS||0)===0&&h>g?(c=!0,h=g):d&&u===o&&h>1&&(h=1),(h>0||d&&!u&&c&&(t.lastDisplayedMotionAgeS||0)===0)&&!f&&a()&&await new Promise(e=>{Ge=e,We=globalThis.setTimeout(()=>{We=null,Ge=null,e()},Math.max(0,h))})}})().catch(e=>{a()&&(t.temporalPresentationError=String(e?.message||e))})},Dn=(e,t,n)=>{let r=Gt(e),i=e.surfaces.length+r.participatingMediumAggregateDrawCount;xt({generation:e.generation,receiptFields:e.receiptFields},ht,{reason:t,surfaceCount:e.totalSurfaceCount??e.surfaces.length,submittedSurfaceCount:i,activeSurfaceCount:null,indirectDrawCount:i,depthAttachmentFormat:l,depthAttachmentReady:!0,boxWireframeDrawCount:+!!e.boxDimsM,boxDimsM:e.boxDimsM?[...e.boxDimsM]:null,nonemptySurfaceCountMode:`gpu-indirect-not-read-back`,triangleCountMode:`gpu-indirect-not-read-back`,readbackMode:Ct,...n})},On=(t,n,r,i)=>{let a=t.ledgerParcelsBorrow?.parcels??null;if(!a||a.device!==e||globalThis.__ulgDisableLedgerParcelOptics)return null;let o=r.surfaceTable.metadata,s=i.consumedSurfaceIndices.find(e=>Number(o[e]?.materialId)===a.vaporMaterialId),c=s==null?null:o[s],l=globalThis.__ulgLedgerParcelOptics??={frames:0,routed:0,unrouted:0};return l.frames++,c?(l.routed++,Pe({device:e,encoder:n,parcels:a,fieldRowsBuffer:i.fieldRowsBuffer,fieldOffset:Number(c.fieldOffset),resolution:Number(c.resolution),fieldPadding:Number(r.fieldPadding),refEdgeM:Number(r.refEdgeM)})):(l.unrouted++,null)},kn=async(t,n)=>{let r=Z(),i=p(e);if((n?.dispersedMediumOptics??null)!==t.dispersedMediumOptics)throw TypeError(`worker-owned isosurface capture did not retain its exact dispersed-medium sidecar`);let a=await cn(t.request.surfaceTable.totalFieldCells*ee*Float32Array.BYTES_PER_ELEMENT),o=t.productEvents,s=await _e({device:e,renderRows:n.renderRows,renderRowsBuffer:n.renderRowsBuffer,renderRowsSource:n,dispersedMediumOptics:t.dispersedMediumOptics,schroederSpatialSourceFamily:n.schroederSpatialSourceFamily,surfaceTable:t.request.surfaceTable,particleCount:n.particleCount,productEventBuffer:o.productEventBuffer,productEventSource:o.productEventSource,productEventCount:o.productEventCount,productEventLiveCountDescriptor:o.productEventLiveCountDescriptor,fieldPadding:Number(t.request.fieldPadding),refEdgeM:Number(t.request.refEdgeM),renderSmearDtS:Math.max(0,Number(t.request.renderSmearDtS)||0),readbackMode:Ct,retainFieldRowsBuffer:!0,retainMotionFieldBuffer:!0,retainSurfaceBuffer:!1,waitForQueueCompletion:!1,deferCleanup:!0,targetFieldRowsBuffer:a,targetFieldRowsBufferByteLength:Qe});Dt(t),jt(t),Et(n,`worker-isosurface-render-field-submitted`),t.capturedReleased=!0,typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&R&&I?.motionField?.buffer&&(await pt(50),await new Promise(e=>globalThis.setTimeout(e,0)));let c=s.surfaceTable.metadata.map(Ht),l=c.map((t,n)=>C({device:e,renderField:s,surface:s.surfaceTable.metadata[n],surfaceIndex:n})),u=l.find(e=>e?.ok!==!0);if(u)throw s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-descriptor-blocked`}),Error(u.reason||u.status);let d,m,g=null,v=new Set,y;try{if(d=Object.freeze(l.map((e,t)=>Object.freeze({descriptor:e,metadata:c[t]}))),m=c.map((e,t)=>Wt(e)?t:-1).filter(e=>e>=0),m.length>0){g=ke({device:e,renderField:s,surfaceDescriptors:m.map(e=>d[e])});let t=g?.status;if(![Ot,kt,At].includes(t))throw TypeError(`participating-medium descriptor returned an unknown route status`);let n=g.consumedSurfaceIndices;if(!Array.isArray(n))throw TypeError(`participating-medium descriptor omitted consumed surface indices`);v=new Set(n);let r=new Set(m);if(!(v.size===r.size&&[...v].every(e=>Number.isSafeInteger(e)&&r.has(e))))throw TypeError(`participating-medium descriptor did not consume the exact collective optical route set`)}y=l.filter((e,t)=>!v.has(t))}catch(e){throw s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-participating-medium-descriptor-failed`}),e}let b=e.createCommandEncoder({label:`ulg-worker-owned-isosurface-marching-cubes`}),x=[],S=[],w=null,T=null,E=null,re=t.solidRigidFamily??null,se=!1;try{re&&(E=te({device:e,encoder:b,family:re,renderField:s}),se=!!E),oe({device:e,encoder:b,renderField:s});for(let n of y){let r=await ln(n);ie({device:e,descriptor:n,volume:r.volume});let i=await r.wrapper.extractSurface({volume:r.volume,isovalue:n.isovalue,ownsBuffer:!0,readbackMode:wt,vertexRowsBudget:Math.max(3,Math.floor(Number(t.request.vertexRowsBudget)||3)),commandEncoder:b}),a=en(i);if(a?.ok===!1||!a?.result)throw Error(i?.reason||a?.status||`worker-owned marching-cubes extraction failed`);let o={descriptor:n,wrapped:i,rawExecution:a,temperatureRows:null};x.push(o);let s=a.result,c=s.outputDescriptors?.rows?.position||s.rowMetadata?.position,l=c?.buffer||s.outputDescriptors?.retainedBuffers?.position||s.buffer,u=s.actualVertexCounterBuffer||s.vertexCounterBuffer;o.temperatureRows=ne({device:e,commandEncoder:b,compactPositions:{buffer:l,byteLength:c?.bufferByteLength??s.bufferByteLength??l?.size,rowCount:c?.rowCount??s.vertexCount,strideFloats:c?.rowStrideFloats??s.vertexStrideFloats,surfaceGenerationId:s.surfaceGenerationId,volumeGenerationId:s.volumeGenerationId},actualVertexCounter:{buffer:u,byteLength:s.actualVertexCounterBufferByteLength??s.vertexCounterBufferByteLength??u?.size},renderField:{buffer:n.scalarBuffer,byteLength:n.scalarBufferByteLength,dims:n.dims,scalarStrides:n.scalarStrides,scalarOffsetFloats:n.scalarOffset,volumeGenerationId:s.volumeGenerationId},generation:{surfaceGenerationId:s.surfaceGenerationId,volumeGenerationId:s.volumeGenerationId}})}if(g?.status===Ot&&(T=On(t,b,s,g),w=await Me(rn(),b,g),w?.status!==`participating-medium-packed-gpu-resident`||w.readback!==!1))throw TypeError(`participating-medium pack did not return an exact GPU-resident no-readback frame`);if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice&&R&&I?.motionField?.buffer&&(await pt(50)||y.length>=6||q>=5.5)&&await new Promise(e=>globalThis.setTimeout(e,0)),e.queue.submit([b.finish()]),E||T){let t=E,n=T;E=null,T=null,f(e,()=>{t?.destroy?.(),n?.destroy?.()})}for(let e of x)e.rawExecution.result?.retireTemporaryResourcesAfterSubmit?.();let n=[];for(let t of x){let r=t.descriptor,i=c[r.surfaceIndex],a=await ae({device:e,extensionExecution:t.rawExecution,schroederSpatialSourceFamily:s.schroederSpatialSourceFamily,surfaceIndex:r.surfaceIndex,materialId:i.materialId,phaseId:i.phaseId,opticalStateId:i.opticalStateId,material:i.material,phase:i.phase,renderKey:i.renderKey,surfaceKey:i.surfaceKey,isolation:r.isovalue,transparencyClassId:i.transparencyClassId,depthWriteFlag:i.depthWriteFlag,renderOrder:i.renderOrder,positionTransform:r.positionTransform,positionTransformResolution:i.resolution,sourceVoxelLinearIndex:r.fieldOffset,fieldPadding:s.fieldPadding,refEdgeM:s.refEdgeM,positionGridBias:r.positionTransformGridBias,fieldGradient:{buffer:r.scalarBuffer,scalarOffsetFloats:r.scalarOffset,rowStrideFloats:r.cellRowStrideFloats,resolution:i.resolution},readbackMode:Ct,compactSummaryReadback:!1,translateVertexRows:!1,allowExtensionDrawIndirectBuffer:!0,retainVertexRowsBuffer:!0,retainDrawRowsBuffer:!0,retainDrawIndirectRowsBuffer:!0,waitForQueueCompletion:!1}),o=Rt(`UNIFORM`,Ft)|Rt(`COPY_DST`,Pt),l=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?_(h(e,{bucketKey:`ulg-worker-owned-isosurface-uniform`,label:`ulg-worker-owned-isosurface-uniform-${r.surfaceIndex}`,size:me,usage:o}),e,{bucketKey:`ulg-worker-owned-isosurface-uniform`,size:me,usage:o}):e.createBuffer({label:`ulg-worker-owned-isosurface-uniform-${r.surfaceIndex}`,size:me,usage:o}),u=t.temperatureRows;a.nativeSurfaceTemperatureRows=u,Object.assign(a.surfaceDraw,{compactTemperatureRowsBuffer:u.temperatureRowsBuffer,compactTemperatureRowsBufferRetained:!0,compactTemperatureRowsBufferByteLength:u.temperatureRowsBufferByteLength,compactTemperatureRowsBufferRowCount:u.temperatureRowsBufferRowCount,compactTemperatureRowsStrideFloats:u.temperatureRowsStrideFloats,compactTemperatureRowsSchema:u.temperatureRowsSchema,compactTemperatureRowsLayoutName:u.temperatureRowsLayoutName,compactTemperatureRowsEncoding:u.encoding,compactTemperatureRowsSemantic:u.semantic,compactTemperatureRowsSurfaceGenerationId:u.surfaceGenerationId,compactTemperatureRowsVolumeGenerationId:u.volumeGenerationId,compactTemperatureRowsCoverageSchema:u.coverage.schema,compactTemperatureRowsCoverageComplete:u.coverage.complete,compactTemperatureRowsCoverageRowCount:u.coverage.rowCount,compactTemperatureRowsOwnership:u.temperatureRowsOwnership,compactTemperatureRowsAdditionalSubmitCount:0}),n.push({descriptor:r,metadata:i,translation:a,rawExecution:t.rawExecution,uniformBuffer:l,releaseTemperatureRows:()=>nn(u),bindGroups:new Map}),S.push(n[n.length-1])}let a=p(e),o=Number(t.producerRequiredFlushCount)||0;a.hasHeldWork&&(a.heldSubmitTotal>i.heldSubmitTotal||a.open)&&(o=Math.max(o,a.flushCount+1));let l=s.takeMotionField?.()||null;s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-extraction-submitted`});let u=Math.min(200,Math.max(0,Z()-r));return nt=nt>0?Math.max(u,nt*.7+u*.3):u,{generation:t.generation,invalidationEpoch:t.invalidationEpoch,sphStep:t.sphStep,sourceTimeS:t.sourceTimeS,producerRequiredFlushCount:o,motionField:l,request:t.request,receiptFields:t.receiptFields,viewProjectionMatrix:[...t.admission.viewProjectionMatrix],cameraPositionM:[...t.admission.cameraPositionM],boxDimsM:$(t.request.boxDimsM,3),totalSurfaceCount:c.length,opticalMetadataSnapshots:c,participatingMedium:g?{status:g.status,reason:g.reason??null,collectiveSurfaceCount:m.length,consumedSurfaceCount:v.size,packedFrame:w,released:!1}:null,solidRigidFamily:re??null,solidRigidIsosurfaceSplatted:se,surfaces:n}}catch(e){E?.destroy(),T?.destroy(),s.destroyRenderFieldBuffers?.({force:!0,releaseLeases:!0,reason:`worker-isosurface-extraction-failed`});for(let e of S)tn(e,`worker-isosurface-partial-translation-failed`);let t=new Set(S.map(e=>e.rawExecution));for(let e of x)if(!t.has(e.rawExecution)){e.temperatureRows&&nn(e.temperatureRows);try{e.rawExecution?.result?.release?.()}catch{}}if(w)try{Fe(w)}catch{}throw e}},An=(t,n,r,i)=>{let a=I;if(I=t,Y!=null&&t.sourceTimeS!=null&&t.sourceTimeS>Y&&(Y=null),I.sourcePresentedAtMs=D(),it!=null&&a&&a.sourceTimeS===ot){let e=Math.min(260,Math.max(0,I.sourcePresentedAtMs-it));J=J>0?Math.max(e,J*.7+e*.3):e,it=null,ot=null}I.sourcePresentationPausedWallMs=O.pausedAt(I.sourcePresentedAtMs);let o=a?a.sourcePresentationPausedWallMs:t.sourceTimingPausedWallMs;I.motionPacing=Oe(I,a,I.sourcePresentedAtMs,n,{pausedWallDeltaMs:o==null?NaN:I.sourcePresentationPausedWallMs-o}),En(I),a&&f(e,()=>{Q(a,`worker-isosurface-replaced`)}),Dn(I,r,i)},jn=async()=>{if(!(M||k)){M=!0;try{for(;F&&!k;){let e=F;F=null,P=e;let t=null,n=null;try{if(t=await e.capturePromise,e.invalidationEpoch!==j||k){xt(e,_t,{reason:`the worker-owned isosurface presentation was invalidated`});continue}if(n=await(ve??kn)(e,t),n.request=e.request,n.sourceTimeS=e.sourceTimeS,n.sourceTimingPausedWallMs=e.sourceTimingPausedWallMs,n.producerRequiredFlushCount==null&&Number(e.producerRequiredFlushCount)>0&&(n.producerRequiredFlushCount=Number(e.producerRequiredFlushCount)),e.invalidationEpoch!==j||k)if(!k&&e.invalidationEpoch!==j&&A===e.generation&&Ye===j)e.invalidationEpoch=j,n.invalidationEpoch=j;else{Q(n,`worker-isosurface-superseded-before-presentation`),n=null,xt(e,_t,{reason:`the worker-owned isosurface presentation was invalidated`});continue}if(I&&I.generation>=n.generation){Q(n,`worker-isosurface-older-than-visible-frame`),n=null,xt(e,_t,{reason:`a newer isosurface generation is already visible`});continue}let r=!1,i=()=>!k&&P===e&&A===e.generation,a=async e=>{for(;;)try{return await bn(()=>r&&!i()?!1:gn(n,{reason:e,allowLaggedGeneration:!r}))}catch(e){if(!(e instanceof Lt))throw e;if(!i())return!1;if(r)throw e;r=!0}},o=await a(`committed-worker-isosurface`);for(;!o?.presentationFrameAdmitted&&n.invalidationEpoch!==j&&A===e.generation&&Ye===j&&j>n.invalidationEpoch&&!k;){let t=j;e.invalidationEpoch=t,n.invalidationEpoch=t,o=await a(`committed-worker-isosurface-after-resize`)}if(!o?.presentationFrameAdmitted){if(n.invalidationEpoch!==j||k||A!==e.generation){Q(n,`worker-isosurface-invalidated-during-presentation`),n=null,xt(e,_t,{reason:`the worker-owned isosurface presentation was invalidated during submit`});continue}throw Error(`worker-owned isosurface frame was not current at submit`)}An(n,e.sourceTimingBootstrap,`same-device retained state rendered as true isosurface`,o),n=null}catch(t){t instanceof Lt&&n&&!k&&n.generation===A&&n.generation===He&&n.invalidationEpoch===j&&(qt(`worker-isosurface-recovery-replaced`),L=Object.freeze({frame:n,sourceTimingBootstrap:e.sourceTimingBootstrap,parkedAfterRedrawSequence:Ie}),n=null),n&&Q(n,`worker-isosurface-build-failed`),xt(e,gt,{reason:t instanceof Error?t.message:String(t),...Yt(t)})}finally{t&&!e.capturedReleased&&Et(t,`worker-isosurface-capture-retired`),Dt(e),jt(e),Mt(e),P=null}}}finally{M=!1}}},Mn=()=>{if(N||k)return;let e=jn();N=e,e.finally(()=>{N===e&&(N=null),F&&!k&&Mn()})},Nn=(e,t)=>{e&&(Dt(e),jt(e),Mt(e),e.capturePromise.then(e=>{Et(e,`worker-isosurface-queued-job-superseded`)}).catch(()=>{}),xt(e,_t,{reason:t}))},Pn=()=>{W&&=(W.resolve(!1),null)},Fn=()=>{for(let e of Xe)e();Xe.clear()},In=()=>{G=Math.max(0,G-1),G===0&&Fn()},Ln=()=>G===0?Promise.resolve():new Promise(e=>Xe.add(e)),Rn=async()=>{for(;W&&!k;){let e=W.allowCandidateRecovery&&W.requestSequence>(L?.parkedAfterRedrawSequence??1/0)&&L?.frame.generation===A&&L.frame.generation===He&&L.frame.invalidationEpoch===j?L:null,t=e||I&&I.invalidationEpoch===j&&I.generation>=He;if(!t){if(N){await N.catch(()=>{});continue}if(G>0){await Ln();continue}}let n=W;W=null;let r=e?.frame||I;if(!t){n.resolve(!1);continue}try{let t=await Sn(r,{...n.options,allowLaggedGeneration:!e,requiresVisibleFrame:!e,requiresRecoverableFrame:!!e});if(e&&t&&L===e&&r.generation===A&&r.invalidationEpoch===j&&!k){L=null,An(r,e.sourceTimingBootstrap,n.options.reason,t),n.resolve(!0);continue}let i=!!(!e&&t&&I===r&&r.invalidationEpoch===j&&r.generation>=He&&!k);if(i)Dn(r,n.options.reason,t);else if(!k&&!W&&(P||F||G>0)){W=n;continue}n.resolve(i)}catch(t){e&&L?.frame.generation===e.frame.generation&&!(t instanceof Lt)&&qt(`worker-isosurface-recovery-failed`),n.reject(t)}}},zn=()=>{if(Je||k||!W)return;let e=Rn();Je=e,e.finally(()=>{Je===e&&(Je=null),zn()})},Bn=(e,{allowCandidateRecovery:t=!1}={})=>{if(k)return Promise.resolve(!1);let n=++Ie,r=$(e?.viewProjectionMatrix,16),i=$(e?.cameraPositionM,3);if(r&&(Re=[...r]),i&&(ze=[...i]),e?.nativeSurfaceAppearance!=null&&(Be=structuredClone(e.nativeSurfaceAppearance)),k||!I&&!L&&G===0&&!P&&!F)return Promise.resolve(!1);let a,o,s=new Promise((e,t)=>{a=e,o=t});return Pn(),W={options:e,allowCandidateRecovery:t,requestSequence:n,resolve:a,reject:o},zn(),s};return Object.freeze({async enqueue({request:t,retained:n,sphStep:r=null,receiptFields:i={},sourceTimingBootstrap:a=null}={}){if(k)return Xt({status:gt,reason:`worker-owned isosurface presenter is disposed`,...i});let l=Zt({request:t,retained:n});if(!l.ok)return Xt({status:gt,reason:l.reason,admission:l,...i});t={...t,nativeSurfaceMaterial:l.nativeSurfaceMaterial},A+=1,qt(`worker-isosurface-recovery-superseded`);let u=A,d=n.sphParticleUpload?.time,f=typeof d==`number`&&Number.isFinite(d)?d:null;a=Ee(a);let m=a?O.pausedAt(a.sourceObservedAtMs):null,h=j,g,_=null,v=null,y=null;try{let t=Vt(e,n.sphParticleUpload);y=t?.sidecar??null,v=t?.release??null,g=zt({device:e,retained:n}),_=Bt(g.productEventSource)}catch(e){return v?.(),_?.(),Xt({status:gt,reason:e instanceof Error?e.message:String(e),requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!1,admission:l,...i,...Yt(e),updatedAtMs:Z()})}let b,x=p(e);G+=1;try{b=await de({device:e,sphParticleState:n.sphParticleState,mlsMpmParticleState:n.mlsMpmParticleState,sphParticleUpload:n.sphParticleUpload,mlsMpmParticleUpload:n.mlsMpmParticleUpload,sourceStateBuffer:n.sourceStateBuffer,sourceThermoBuffer:n.sourceThermoBuffer,sourceIdentityBuffer:n.sourceIdentityBuffer,sourceMechanicsBuffer:n.sourceMechanicsBuffer,schroederSpatialSourceFamily:n.successorSourceFamily,retainRenderRowsBuffer:!0,readbackMode:Ct})}catch(e){return In(),_?.(),v?.(),Xt({status:gt,reason:e instanceof Error?e.message:String(e),requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!1,admission:l,...i,...Yt(e),updatedAtMs:Z()})}In();let S=p(e),ee=S.hasHeldWork&&(S.heldSubmitTotal>x.heldSubmitTotal||S.open)?S.flushCount+1:0;if((b?.dispersedMediumOptics??null)!==y)return _?.(),v?.(),Et(b,`worker-isosurface-dispersed-medium-capture-mismatch`),Xt({status:gt,reason:`worker-owned isosurface capture did not retain its exact dispersed-medium sidecar`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,admission:l,...i,updatedAtMs:Z()});let C=!!(k||h!==j),w=!!(!k&&C&&A===u&&Ye===j);if(C&&!w)return _?.(),v?.(),Et(b,`worker-isosurface-capture-invalidated-before-enqueue`),Xt({status:_t,reason:`worker-owned isosurface source capture was invalidated before enqueue`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,admission:l,...i,updatedAtMs:Z()});let T={sourceTimeS:f,sourceTimingBootstrap:a,sourceTimingPausedWallMs:m,generation:u,producerRequiredFlushCount:ee,request:t,retained:n,admission:l,sphStep:r,receiptFields:i,productEvents:g,dispersedMediumOptics:y,ledgerParcelsBorrow:c(n.sphParticleUpload),solidRigidFamily:s(n.sphParticleUpload)??(n.sphParticleState?.rigidBodies?o(n.sphParticleUpload,n.sphParticleState.rigidBodies,e):null),releaseProductEventSourceBorrow:_,productEventSourceBorrowReleased:!1,releaseDispersedMediumSourceBorrow:v,dispersedMediumSourceBorrowReleased:!1,capturePromise:Promise.resolve(b),invalidationEpoch:w?j:h,capturedReleased:!1};return F&&Nn(F,`a newer committed isosurface request replaced this queued request`),F=T,Mn(),Xt({status:mt,reason:`exact committed retained source capture submitted before continuation`,requestGeneration:u,sourceCapturedBeforePhysicsContinuation:!0,surfaceCount:l.surfaceCount,totalFieldCells:l.totalFieldCells,particleCount:l.particleCount,readbackMode:Ct,...i,updatedAtMs:Z()})},setPresentationPlaying(e){if(typeof e!=`boolean`)throw TypeError(`presentation playing must be a boolean`);if(k||e===R)return!1;let t=D();return O.setPlaying(e,t),R=e,z+=1,Le.abort(),Le=new AbortController,Tn(),e||(Y=null,it=null,ot=null,lt(!0)),e?I?.motionPacing&&(I.motionPacing=we(I.motionPacing,t,I.lastDisplayedMotionAgeS||0),En(I)):I&&I.lastSubmittedMotionAgeS>(I.lastDisplayedMotionAgeS||0)&&Bn({reason:`worker-isosurface-pause-frozen-redraw`,playbackRevision:z}).catch(()=>{}),!0},async redraw({viewProjectionMatrix:e=null,cameraPositionM:t=null,nativeSurfaceAppearance:n=null,reason:r=`worker-owned-isosurface-camera-redraw`}={}){return Bn({viewProjectionMatrix:e,cameraPositionM:t,nativeSurfaceAppearance:n,reason:r},{allowCandidateRecovery:!0})},beginPendingSourceProgress({scheduleId:e,laneId:t,stateKey:n,presentationLaneEpoch:r,sourceTimeS:i,totalStepCount:a}={}){let o=++_n,s=j,c=D(),l=O.pausedAt(c);if(k||typeof e!=`string`||!e.trim()||typeof t!=`string`||!t.trim()||typeof n!=`string`||!n.trim()||!Number.isSafeInteger(r)||r<=0||typeof i!=`number`||!Number.isFinite(i)||i<0||!Number.isSafeInteger(a)||a<=1||!Number.isFinite(c)||c<0)return null;Y=i;let u=null,d=0,f=c,p=!1;return m=>{if(p||k||!R||o!==_n||s!==j||u&&I!==u||m?.scheduleId!==e)return!1;let h=m.stepOrdinal,g=D();if(!Number.isSafeInteger(h)||h<=d||h>a||m.completedStepCount!==h||!Number.isFinite(g)||g<f)return!1;if(d=h,f=g,h===a){if(p=!0,it=g,ot=i,!u){let e=I;e?.motionField?.buffer&&e.motionPacing&&e.invalidationEpoch===s&&e.sourceTimeS===i&&e.receiptFields?.laneId===t&&e.receiptFields?.stateKey===n&&e.receiptFields?.presentationLaneEpoch===r&&(u=e)}if(u&&Math.max(J,nt+q)>=1){let e=Math.min(.26,Math.max(.06,J*1.15/1e3,(nt*2.5+q*1.5)/1e3)),t=Ce(u.motionPacing,g,e,u.lastDisplayedMotionAgeS||0);t!==u.motionPacing&&(u.motionPacing=t)}return!1}if(!u){let e=I;if(!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==s||e.sourceTimeS!==i||e.receiptFields?.laneId!==t||e.receiptFields?.stateKey!==n||e.receiptFields?.presentationLaneEpoch!==r)return!1;u=e}let _=g-c-(O.pausedAt(g)-l),v=Math.max(J,nt+q)>=1?Math.min(.26,Math.max(.06,J*1.15/1e3,(nt*2.5+q*1.5)/1e3)):0,y=_/1e3*(a-h)/h+v,b=Ce(u.motionPacing,g,y,u.lastDisplayedMotionAgeS||0);return b===u.motionPacing?!1:(u.motionPacing=b,!0)}},hasSubmissionBoundaryOpportunity(){let e=I;if(k||!R||vn>0||X!=null||!e?.motionField?.buffer||!e.motionPacing||e.invalidationEpoch!==j)return!1;let t=De(e.motionPacing,D()),n=e.lastDisplayedMotionAgeS||0;if(!(t>n)||!(t<e.motionPacing.maxSimulationAgeS))return!1;let r=Math.fround(Kt({motionPacing:e.motionPacing,drawMotionAgeS:n}));return Math.fround(Kt({motionPacing:e.motionPacing,drawMotionAgeS:t}))>r},getPresentationSubmitSerial(){return K},waitForPresentationSubmitTurn({afterSerial:e=K,timeoutMs:t=12,force:n=!1}={}){return vt({afterSerial:e,timeoutMs:t,force:n})},hasRetainedSubmissionGapOpportunity:wn,presentRetainedSubmissionGap({signal:e=null,waitForPendingSlot:t=!1}={}){if(e?.aborted||!wn({waitForPendingSlot:t}))return Promise.resolve(!1);let n=I,r=j,i=Number(w());if(!Number.isSafeInteger(i)||i<=0)return Promise.resolve(!1);let a=D()+1e3/60,o=H,s=new AbortController,c=AbortSignal.any([s.signal,Le.signal,...e?[e]:[]]),l=z,u,d=!1,f=new Promise(e=>{u=e}),p,m=new Promise(e=>{p=e}),h,g={abort:()=>s.abort(),completed:new Promise(e=>{h=e})},_=null,v=e=>{d||(d=!0,globalThis.clearTimeout(_),u(e))},y=()=>{v(!1),p(!1)};c.addEventListener(`abort`,y,{once:!0});let b=e=>{v(!1),c.removeEventListener(`abort`,y),H===g&&(H=null),U===g&&(U=null),h(e===!0&&!c.aborted)},x=()=>!c.aborted&&!k&&R&&l===z&&j===r&&I===n&&n.invalidationEpoch===r&&Number(w())===i&&D()<=a;_=globalThis.setTimeout(()=>s.abort(),1e3/60);let S=()=>{try{if(!x()||H||!Cn(n)){b(!1);return}U===g&&(U=null),H=g,bn(async()=>{if(!x()||!Cn(n))return!1;let e=await gn(n,{reason:`worker-owned-isosurface-retained-submission-gap`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,playbackRevision:l,motionOnly:!0,signal:c,motionAgeS:De(n.motionPacing,D()),submissionDeadlineMs:a,expectedFramebufferEpoch:i,onSubmissionQueued:()=>v(!0)});return e&&Dn(n,`presentation-only retained mesh between physics submissions`,e),e}).then(e=>b(!!e),()=>b(!1))}catch{b(!1)}};return o?(U=g,Promise.race([o.completed,m]).then(e=>{e===!0?S():b(!1)},()=>b(!1))):S(),f},presentSubmissionBoundary(e,{signal:t=null}={}){if(t?.aborted||k||!R||!e||![`submissionOrdinal`,`completedSubstepCount`,`totalSubstepCount`,`chunkStepCount`].every(t=>Number.isSafeInteger(e[t])&&e[t]>0)||e.completedSubstepCount>=e.totalSubstepCount||e.chunkStepCount>e.completedSubstepCount)return Promise.resolve(!1);let n=Object.freeze({...e}),r=z,i=t?AbortSignal.any([t,Le.signal]):Le.signal;return bn(async()=>{if(i.aborted||r!==z)return!1;let e=I;if(!e?.motionField?.buffer||!e.motionPacing)return!1;let t=De(e.motionPacing,D());if(!(t>(e.lastDisplayedMotionAgeS||0)))return!1;let a=await gn(e,{reason:`worker-owned-isosurface-submission-boundary`,allowLaggedGeneration:!0,requiresVisibleFrame:!0,motionAgeS:t,submissionBoundary:n,signal:i,playbackRevision:r,motionOnly:!0});return a?(Dn(e,`presentation-only retained mesh at submission boundary`,a),a):!1})},async resize({viewProjectionMatrix:e=null,cameraPositionM:t=null,reason:n=`worker-owned-isosurface-presentation-resize`}={}){if(k)return!1;qe(),Tn();let r=j;if(j+=1,Ye=j,L){let e=L,t=e.frame;if(t.generation===A&&t.invalidationEpoch===r){let n={...t,invalidationEpoch:j};L=Object.freeze({...e,frame:n}),bn(()=>{B?.transferFrame(t,n),t.surfaces=[],t.participatingMedium=null,t.motionField=null}).catch(()=>{L?.frame.generation===n.generation&&qt(`worker-isosurface-recovery-resize-transfer-failed`)})}else qt(`worker-isosurface-recovery-resize-invalidated`)}if(I&&!(G>0||P||F||L)){let e=I;I={...e,invalidationEpoch:j,surfaces:e.surfaces},B?.transferFrame(e,I),e.surfaces=[],e.participatingMedium=null,e.motionField=null}let i=await Bn({viewProjectionMatrix:e,cameraPositionM:t,reason:n},{allowCandidateRecovery:!0});return i&&En(I),i},clear({reason:t=`worker-owned-isosurface-presentation-clear`}={}){if(k)return!1;qe(),Tn(),Y=null,it=null,ot=null,lt(!0),j+=1,Ye=null,A+=1,qt(t),Re=null,ze=null,Be=null,Pn(),Nn(F,t),F=null;let n=I;return I=null,n&&f(e,()=>{Q(n,t)}),!0},getStatus(){let e=Gt(I);return Object.freeze({schema:ft,status:k?`worker-owned-isosurface-presenter-disposed`:`worker-owned-isosurface-presenter-ready`,generation:A,presentationPlaying:R,presentationPlaybackRevision:z,running:M,activeGeneration:P?.generation??null,queuedGeneration:F?.generation??null,visibleGeneration:I?.generation??null,recoverableGeneration:L?.frame.generation??null,recoverableSphStep:L?.frame.sphStep??null,visibleSphStep:I?.sphStep??null,visibleSourceTimeS:I?.sourceTimeS??null,temporalMotionReady:!!(I?.motionField?.buffer&&I?.motionPacing),temporalMotionAgeS:I?.lastDisplayedMotionAgeS||0,temporalPresentationError:I?.temporalPresentationError||null,visibleSurfaceCount:I?.totalSurfaceCount??I?.surfaces?.length??0,visibleMarchingCubesSurfaceCount:I?.surfaces?.length??0,presentationComposition:e.presentationComposition,participatingMediumStatus:e.status,collectiveOpticalSurfaceCount:e.collectiveOpticalSurfaceCount,participatingMediumAggregateDrawCount:e.participatingMediumAggregateDrawCount,collectiveOpticalShellFallbackCount:e.collectiveOpticalShellFallbackCount,fieldRowsBufferByteLength:Qe,adapterCacheEntryCount:bt.size})},async dispose(){if(!k){qe(),Tn(),Y=null,it=null,ot=null,k=!0,lt(!0),j+=1,Ye=null,A+=1,qt(`worker-isosurface-recovery-dispose`),Pn(),Fn(),Nn(F,`worker-owned isosurface presenter disposed`),F=null,await Promise.all([Ln(),N?.catch?.(()=>{}),Je?.catch?.(()=>{}),V?.catch?.(()=>{})]),Q(I,`worker-isosurface-presenter-dispose`),I=null,await sn(),Ve?.dispose?.(),Ve=null,B?.dispose(),B=null,Ze?.destroy?.(),Ze=null,Qe=0,Ke?.destroy?.(),Ke=null;try{$e?.destroy?.()}catch{}$e=null}}})}export{xt as RETAINED_GAP_STARVATION_MS,mt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS,gt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_FAILED_STATUS,yt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_FRAME_SCHEMA,vt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY,ht as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_RENDERED_STATUS,ft as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SCHEMA,_t as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SUPERSEDED_STATUS,pt as ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_REQUEST_SCHEMA,qt as buildWorkerOwnedIsosurfaceSurfaceUniformValues,nn as createWorkerOwnedIsosurfacePresenter,Kt as dampedIsosurfaceShaderMotionAgeS,Zt as resolveWorkerOwnedIsosurfaceAdmission,zt as resolveWorkerOwnedIsosurfaceProductEventSource,Ht as snapshotWorkerOwnedSurfaceMetadata,Jt as summarizeWorkerOwnedIsosurfaceOpticalPresentation,St as threeViewProjectionToWebGpuClipMatrix};
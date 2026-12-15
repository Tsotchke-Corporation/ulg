import{n as e}from"./chunk-QTnfLwEv.js";import{bt as t}from"./wgsl-DC1wsuqP.js";import{c as n}from"./sphExactMassWgsl-quqzAZyn.js";import{Bt as r,Dt as i,Lt as a,Rt as o,S as s,_t as c,bt as l,dt as u,l as d,lt as f,vt as p,zt as m}from"./sphGpuBuffers-DLFi57xQ.js";import{I as h}from"./responseFunctionGpu-CqHkBnit.js";import{c as g,l as _,o as v}from"./webgpuComputeLayout-BsXzVqBb.js";import{i as y,s as b}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{S as x,z as S}from"./sphRetiredExactStubs-pWDwmcgv.js";import{O as C}from"./schroederSpatialEpochTransaction-jAjlIKuJ.js";import{n as w,s as T,w as E}from"./sphPhaseCarrierTransferGpu-BdmHZj6W.js";const D=new WeakMap,O=new WeakMap,k=new WeakMap;function A(e){if(e==null)return null;let t=Object.getOwnPropertyDescriptor(e,`aerosolCondensateTransition`);if(!t){if(`aerosolCondensateTransition`in e)throw TypeError(`Inherited aerosol transition is not authority`);return null}if(!Object.hasOwn(t,`value`))throw TypeError(`Aerosol transition must be an own data property`);return t.value??null}function j({transition:e,closure:t,claim:n,nextParticleUploads:r,device:i,transaction:o,generation:s}={}){let c=r?.sphParticleUpload,l=r?.mlsMpmParticleUpload;if(!a(t,n,{nextParticleUploads:r})||n.nextParticleUploads!==r||n.aerosolCondensateTransition!==e||!m(e,{device:i,transaction:o,generation:s,sourceFamily:e?.sourceAerosolFamily,nextFamily:e?.aerosolFamily})||c?.particleCount!==e?.particleCount||l?.particleCount!==c?.particleCount)throw TypeError(`Aerosol terminal binding requires the exact claimed post-mechanics continuation`);let u=k.get(e);if(u){if(u.nextParticleUploads!==r||u.claim!==n)throw TypeError(`Aerosol transition already belongs to another terminal continuation`);return e}if(A(r)!=null||M(c)!==e.sourceAerosolFamily)throw TypeError(`Aerosol terminal binding cannot overwrite another family or transition`);let d=Object.getOwnPropertyDescriptor(c,`aerosolFamily`);if(!Object.isExtensible(r)||(d?d.writable!==!0:!Object.isExtensible(c)))throw TypeError(`Aerosol terminal envelope is not writable`);return c.aerosolFamily=e.aerosolFamily,Object.defineProperty(r,"aerosolCondensateTransition",{value:e,enumerable:!1,configurable:!1,writable:!1}),k.set(e,{transition:e,closure:t,claim:n,nextParticleUploads:r,device:i,transaction:o,generation:s,sph:c,mls:l,state:c.stateBuffer,thermo:c.thermoBuffer,identity:c.identityBuffer,mechanics:l.mechanicsBuffer,particleCount:c.particleCount,phaseCarrierPlan:c.phaseCarrierPlan}),e}function ee(e,{device:t,transaction:n,generation:r,nextParticleUploads:i}={}){try{let o=k.get(e);if(!o||o.device!==t||o.transaction!==n||o.generation!==r||o.nextParticleUploads!==i||A(i)!==e)return!1;let{sph:s,mls:c}=o;return i.sphParticleUpload===s&&i.mlsMpmParticleUpload===c&&s.stateBuffer===o.state&&s.thermoBuffer===o.thermo&&s.identityBuffer===o.identity&&c.mechanicsBuffer===o.mechanics&&s.particleCount===o.particleCount&&c.particleCount===o.particleCount&&s.phaseCarrierPlan===o.phaseCarrierPlan&&M(s)===e.aerosolFamily&&a(o.closure,o.claim,{nextParticleUploads:i})&&m(e,{device:t,transaction:n,generation:r,sourceFamily:e.sourceAerosolFamily,nextFamily:e.aerosolFamily})}catch{return!1}}function M(e){if(e==null)return null;let t=Object.getOwnPropertyDescriptor(e,`aerosolFamily`);if(!t){if(`aerosolFamily`in e)throw TypeError(`SS aerosol source cannot use inherited metadata`);return null}if(!Object.hasOwn(t,`value`))throw TypeError(`SS aerosol source must be an own data property`);return t.value??null}function N({device:e,transaction:t,generation:n,sourceFamily:i,nextFamily:a,nextParticleUploads:o=null}={}){let s=A(o);if(i!==a){if(s?.sourceAerosolFamily===i&&s?.aerosolFamily===a&&ee(s,{device:e,transaction:t,generation:n,nextParticleUploads:o}))return;throw TypeError(`SS aerosol replacement requires paired carrier/aerosol commit authority`)}if(s!=null)throw TypeError(`An unchanged aerosol family cannot carry a replacement transition`);if(a!=null){let i=D.get(n);if(!i||i.device!==e||i.family!==a||!i.transactions.has(t)||!F(i)||!r(i.parcelRead,{device:e,family:a,expectedGeneration:i.familyGeneration}))throw TypeError(`SS continuation requires a retained same-device aerosol source`)}}function P({device:e,transaction:t,generation:n,sphParticleUpload:a,mlsMpmParticleUpload:o,aerosolSourceFamilyConsumerLease:s=null}={}){if(!C(t,{generation:n,sphParticleUpload:a,mlsMpmParticleUpload:o})||[`aborted`,`released`,`release-scheduled`,`release-blocked`].includes(t.state))throw TypeError(`Aerosol spatial source requires the exact SS transaction`);let c=M(a),l=D.get(n);if(l&&(l.family!==c||l.device!==e))throw TypeError(`Aerosol spatial generation cannot replace or omit its sealed family`);let d=l??{device:e,generation:n,family:c,familyGeneration:c?.generation??null,parcelRead:null,transactions:new Map};if(c!=null&&d.parcelRead==null){if(d.parcelRead=f({device:e,sphParticleUpload:a,mlsMpmParticleUpload:o,consumerLease:s}),!d.parcelRead&&!i(c,e))throw TypeError(`Aerosol spatial source requires the exact live same-device parcel family`);d.parcelRead??=u({device:e,family:c,expectedGeneration:d.familyGeneration})}else if(c!=null&&!r(d.parcelRead,{device:e,family:c,expectedGeneration:d.familyGeneration}))throw TypeError(`Aerosol spatial source lost its retained parcel read`);d.transactions.set(t,{generation:n,sphParticleUpload:a,mlsMpmParticleUpload:o}),D.set(n,d)}function te({device:e,transaction:t,generation:n,family:r}={}){let i=D.get(n);if(!i||i.device!==e||i.family!==r||!i.transactions.has(t)||!F(i))throw TypeError(`Aerosol successor requires the exact retained SS source`);return r==null?null:c(i.parcelRead,{device:e,family:r,expectedGeneration:i.familyGeneration})}function F(e){try{return e.generation.ready===!0&&e.generation.selected===!0&&e.generation.releaseScheduled!==!0&&e.generation.execution?.released!==!0&&(e.currentGasSource?e.currentGasLive():[...e.transactions].some(([t,n])=>M(n.sphParticleUpload)===e.family&&C(t,n)))}catch{return!1}}async function ne(e,{device:t,generation:n}={}){let r=await import(`./sphPostMechanicsGasStateGpu-Cte4Lukx.js`),i=()=>r.resolveSphPostMechanicsGasSpatialSource(e,{device:t,generation:n}),a=i();if(D.has(n))throw TypeError(`Current gas generation already has an aerosol binding`);let o=a.aerosolFamily,s=o==null?null:c(a.aerosolRead,{device:t,family:o,expectedGeneration:a.aerosolRead?.generation});D.set(n,{device:t,generation:n,family:o,familyGeneration:a.aerosolRead?.generation??null,parcelRead:s,transactions:new Map,currentGasSource:e,currentGasLive:()=>i().aerosolFamily===o,canReleaseCurrentGas:()=>r.canReleaseSphPostMechanicsGasSpatialBinding(e,n)})}function re(e,t){let n=D.get(t);if(!n||n.currentGasSource!==e||!n.canReleaseCurrentGas())throw TypeError(`Current aerosol binding retirement requires its completed private geometry owner`);return n.parcelRead&&l(n.parcelRead),n.parcelRead=null,D.delete(t),!0}function I(e,t){let n=D.get(t);if(!n?.transactions.has(e))return!1;if(e.state!==`released`&&e.state!==`aborted`)throw TypeError(`Aerosol spatial retirement requires the actual terminal transaction`);return n.transactions.delete(e),n.transactions.size===0&&n.parcelRead!=null&&(l(n.parcelRead),n.parcelRead=null),!0}function ie({device:e,generation:t,aerosolFamily:n=void 0}={}){let r=D.get(t),i=r?.family??null;if(n!==void 0&&n!==i)throw TypeError(`Aerosol free-volume input omitted or replaced the SS source family`);if(!r){if(n!=null)throw TypeError(`Aerosol free-volume source is not sealed by SS`);return null}if(r.device!==e||!F(r))throw TypeError(`Aerosol spatial source generation is stale`);if(!i)return null;let a=c(r.parcelRead,{family:i,device:e,expectedGeneration:r.familyGeneration}),o=Object.freeze({family:i,buffer:a.buffer,capacity:a.capacity,familyId:a.familyId,generation:a.generation,spatialGeneration:t});return O.set(o,{binding:r,parcelRead:a,released:!1}),o}function L(e,{device:t,generation:n,aerosolFamily:i=void 0}={}){if(e==null){let e=D.get(n);return i==null&&(!e||e.family==null&&e.device===t&&F(e))}let a=O.get(e);if(!a||a.released)return!1;let{binding:o,parcelRead:s}=a;return o.device===t&&o.generation===n&&D.get(n)===o&&F(o)&&(i===void 0||i===o.family)&&r(s,{device:t,family:o.family,expectedGeneration:o.familyGeneration})}function ae(e){if(e==null)return!1;let t=O.get(e);if(!t)throw TypeError(`Aerosol spatial read requires the exact capability`);return t.released?!1:(t.released=!0,l(t.parcelRead),!0)}p({captureSphAerosolSpatialGeneration:P,assertSphAerosolSpatialContinuation:N,releaseSphAerosolSpatialTransaction:I,sphAerosolSourceFamily:M,sphAerosolCondensateTransitionForUploads:A});const oe=`peercompute.ulg.sph-aerosol-parcel.v0`;Object.freeze({INACTIVE:0,READY:1,INVALID:255}),Object.freeze({INITIAL_CONDITIONS:1,PRE_TRANSFER_CONDENSATE:2});const R=Object.freeze({LAYOUT:1,CARRIER_INVALID:2,PARCEL_INVALID:4,POPULATION_OVERFLOW:8,COUNT_OVERFLOW:16,NUMERIC_OVERFLOW:32,PARTIAL_INVALID:64});Object.freeze({POSITION_X:0,POSITION_Y:1,POSITION_Z:2,MASS:3,VELOCITY_X:4,VELOCITY_Y:5,VELOCITY_Z:6,SPECIFIC_INTERNAL_ENERGY:7,TEMPERATURE:8,CONDENSED_DENSITY:9,RADIUS:10,RESERVED:11,MATERIAL_ID:12,PHASE_ID:13,MULTIPLICITY_LO:14,MULTIPLICITY_HI:15,PARCEL_ID_LO:16,PARCEL_ID_HI:17,SOURCE_LINEAGE_INDEX:18,SOURCE_TOPOLOGY_EPOCH:19,NUCLEUS_POPULATION_ID_LO:20,NUCLEUS_POPULATION_ID_HI:21,STATUS:22,SOURCE_KIND:23}),Object.freeze({MASS:0,SOLID_MASS:1,LIQUID_MASS:2,GAS_MASS:3,PLASMA_MASS:4,MOMENTUM_X:5,MOMENTUM_Y:6,MOMENTUM_Z:7,INTERNAL_ENERGY:8,TRANSLATIONAL_KINETIC_ENERGY:9,TRACKED_ENERGY:10,AEROSOL_MASS:11,FIRST_MOMENT_X:12,FIRST_MOMENT_Y:13,FIRST_MOMENT_Z:14,TEMPERATURE_MASS:15,MIN_X:16,MIN_Y:17,MIN_Z:18,MAX_X:19,MAX_Y:20,MAX_Z:21,MIN_TEMPERATURE:22,MAX_TEMPERATURE:23,MAX_SPEED:24,AEROSOL_CONDENSED_VOLUME:25,AEROSOL_GEOMETRIC_CROSS_SECTION:26,MIN_RADIUS:27,MAX_RADIUS:28,RESERVED:29,LIVE_CARRIER_COUNT:30,LIVE_PARCEL_COUNT:31,MULTIPLICITY_LO:32,MULTIPLICITY_HI:33,ERROR_BITS:34,MAGIC:35,VERSION:36,PARCEL_CAPACITY:37,PARTICLE_COUNT:38,GENERATION:39});const se=`
struct AerosolParams {
  particle_count: u32,
  parcel_capacity: u32,
  partial_count: u32,
  generation: u32,
};
const AEROSOL_MAX_F32: f32 = 3.402823466e+38;
const AEROSOL_MAGIC: u32 = 1095320112u;
const AEROSOL_VERSION: u32 = 0u;
const ERROR_LAYOUT: u32 = ${R.LAYOUT}u;
const ERROR_CARRIER: u32 = ${R.CARRIER_INVALID}u;
const ERROR_PARCEL: u32 = ${R.PARCEL_INVALID}u;
const ERROR_POPULATION: u32 = ${R.POPULATION_OVERFLOW}u;
const ERROR_COUNT: u32 = ${R.COUNT_OVERFLOW}u;
const ERROR_NUMERIC: u32 = ${R.NUMERIC_OVERFLOW}u;
const ERROR_PARTIAL: u32 = ${R.PARTIAL_INVALID}u;

fn aerosol_finite(value: f32) -> bool {
  return value == value && abs(value) <= AEROSOL_MAX_F32;
}
fn aerosol_positive(value: f32) -> bool {
  return aerosol_finite(value) && value > 0.0;
}
fn aerosol_nonnegative(value: f32) -> bool {
  return aerosol_finite(value) && value >= 0.0;
}
fn aerosol_u64_float(lo: u32, hi: u32) -> f32 {
  // Approximation for geometry only. Storage/reduction preserve both limbs.
  return f32(hi) * 4294967296.0 + f32(lo);
}
fn aerosol_radius(mass: f32, density: f32, lo: u32, hi: u32) -> f32 {
  // Avoid underflow of m/(rho*N) when the final radius is representable.
  return exp((log(mass) - log(density)
    - log(aerosol_u64_float(lo, hi)) - 1.432411958301181) / 3.0);
}
fn aerosol_material_valid(material: f32) -> bool {
  return aerosol_positive(material) && material <= 16777215.0
    && floor(material) == material;
}
fn aerosol_expected_partials(particles: u32, capacity: u32) -> u32 {
  let count = max(particles, capacity);
  return max(1u, count / 32u + select(0u, 1u, count % 32u != 0u));
}
`,ce=se+`
@group(0) @binding(0) var<storage, read_write> parcels: array<u32>;
@group(0) @binding(1) var<uniform> params: AerosolParams;

fn initial_parcel_valid(base: u32) -> bool {
  for (var word = 0u; word < 10u; word = word + 1u) {
    if (!aerosol_finite(bitcast<f32>(parcels[base + word]))) { return false; }
  }
  return aerosol_positive(bitcast<f32>(parcels[base + 3u]))
    && aerosol_finite(bitcast<f32>(parcels[base + 7u]))
    && aerosol_positive(bitcast<f32>(parcels[base + 8u]))
    && aerosol_positive(bitcast<f32>(parcels[base + 9u]))
    && parcels[base + 11u] == 0u
    && parcels[base + 12u] > 0u && parcels[base + 12u] <= 16777215u
    && (parcels[base + 13u] == 1u || parcels[base + 13u] == 2u)
    && (parcels[base + 14u] | parcels[base + 15u]) != 0u
    && (parcels[base + 16u] | parcels[base + 17u]) != 0u
    && parcels[base + 18u] == 0xffffffffu
    && parcels[base + 19u] == 0u
    && (parcels[base + 20u] | parcels[base + 21u]) != 0u
    && parcels[base + 22u] == 1u && parcels[base + 23u] == 1u;
}

@compute @workgroup_size(64)
fn initialize_aerosol(
  @builtin(global_invocation_id) id: vec3<u32>,
  @builtin(num_workgroups) groups: vec3<u32>
) {
  let index = id.x + groups.x * 64u * (id.y + groups.y * id.z);
  if (index >= params.parcel_capacity || index >= arrayLength(&parcels) / 24u) { return; }
  let base = index * 24u;
  var all_zero = true;
  for (var word = 0u; word < 24u; word = word + 1u) {
    all_zero = all_zero && parcels[base + word] == 0u;
  }
  if (all_zero) { return; }
  if (params.parcel_capacity > arrayLength(&parcels) / 24u
      || !initial_parcel_valid(base)) {
    parcels[base + 10u] = 0u;
    parcels[base + 22u] = 255u;
    return;
  }
  let radius = aerosol_radius(bitcast<f32>(parcels[base + 3u]),
    bitcast<f32>(parcels[base + 9u]), parcels[base + 14u], parcels[base + 15u]);
  if (!aerosol_positive(radius)) {
    parcels[base + 10u] = 0u;
    parcels[base + 22u] = 255u;
    return;
  }
  parcels[base + 10u] = bitcast<u32>(radius);
}
`,le=se+`
struct AerosolBudget {
  values: array<f32, 30>,
  carrier_count: u32,
  parcel_count: u32,
  population_lo: u32,
  population_hi: u32,
  errors: u32,
};

fn aerosol_empty_budget() -> AerosolBudget {
  var result: AerosolBudget;
  result.values[16u] = AEROSOL_MAX_F32;
  result.values[17u] = AEROSOL_MAX_F32;
  result.values[18u] = AEROSOL_MAX_F32;
  result.values[19u] = -AEROSOL_MAX_F32;
  result.values[20u] = -AEROSOL_MAX_F32;
  result.values[21u] = -AEROSOL_MAX_F32;
  result.values[22u] = AEROSOL_MAX_F32;
  result.values[23u] = -AEROSOL_MAX_F32;
  result.values[27u] = AEROSOL_MAX_F32;
  return result;
}
fn aerosol_bad_budget(error: u32) -> AerosolBudget {
  var result = aerosol_empty_budget();
  result.errors = error;
  return result;
}
fn aerosol_checked_budget(value: AerosolBudget) -> AerosolBudget {
  for (var i = 0u; i < 30u; i = i + 1u) {
    if (!aerosol_finite(value.values[i])) {
      return aerosol_bad_budget(value.errors | ERROR_NUMERIC);
    }
  }
  return value;
}
fn aerosol_merge(a: AerosolBudget, b: AerosolBudget) -> AerosolBudget {
  var result = a;
  result.errors = a.errors | b.errors;
  for (var i = 0u; i < 30u; i = i + 1u) {
    if ((i >= 16u && i <= 18u) || i == 22u || i == 27u) {
      result.values[i] = min(a.values[i], b.values[i]);
    } else if ((i >= 19u && i <= 21u) || i == 23u || i == 24u || i == 28u) {
      result.values[i] = max(a.values[i], b.values[i]);
    } else {
      result.values[i] = a.values[i] + b.values[i];
      if (!aerosol_finite(result.values[i])) {
        result.errors = result.errors | ERROR_NUMERIC;
        result.values[i] = 0.0;
      }
    }
  }
  result.carrier_count = a.carrier_count + b.carrier_count;
  result.parcel_count = a.parcel_count + b.parcel_count;
  if (result.carrier_count < a.carrier_count || result.parcel_count < a.parcel_count) {
    result.errors = result.errors | ERROR_COUNT;
  }
  result.population_lo = a.population_lo + b.population_lo;
  let carry = select(0u, 1u, result.population_lo < a.population_lo);
  let hi = a.population_hi + b.population_hi;
  result.population_hi = hi + carry;
  if (hi < a.population_hi || result.population_hi < hi) {
    result.errors = result.errors | ERROR_POPULATION;
  }
  return result;
}
fn aerosol_body_budget(
  position: vec3<f32>, mass: f32, velocity: vec3<f32>, u: f32, temperature: f32
) -> AerosolBudget {
  var result = aerosol_empty_budget();
  result.values[0u] = mass;
  result.values[5u] = mass * velocity.x;
  result.values[6u] = mass * velocity.y;
  result.values[7u] = mass * velocity.z;
  result.values[8u] = mass * u;
  result.values[9u] = 0.5 * mass * dot(velocity, velocity);
  result.values[10u] = result.values[8u] + result.values[9u];
  result.values[12u] = mass * position.x;
  result.values[13u] = mass * position.y;
  result.values[14u] = mass * position.z;
  result.values[15u] = mass * temperature;
  result.values[16u] = position.x;
  result.values[17u] = position.y;
  result.values[18u] = position.z;
  result.values[19u] = position.x;
  result.values[20u] = position.y;
  result.values[21u] = position.z;
  result.values[22u] = temperature;
  result.values[23u] = temperature;
  result.values[24u] = length(velocity);
  return result;
}
var<workgroup> aerosol_budgets: array<AerosolBudget, 32>;
`,ue=le+`
@group(0) @binding(0) var<storage, read> carrier_state: array<f32>;
@group(0) @binding(1) var<storage, read> carrier_thermo: array<f32>;
@group(0) @binding(2) var<storage, read> parcels: array<u32>;
@group(0) @binding(3) var<storage, read_write> partials: array<u32>;
@group(0) @binding(4) var<uniform> params: AerosolParams;

fn carrier_budget(index: u32) -> AerosolBudget {
  let base = index * 8u;
  let thermo = index * 12u;
  let mass = carrier_state[base + 3u];
  if (!aerosol_nonnegative(mass)) { return aerosol_bad_budget(ERROR_CARRIER); }
  if (mass == 0.0) { return aerosol_empty_budget(); }
  for (var word = 0u; word < 8u; word = word + 1u) {
    if (!aerosol_finite(carrier_state[base + word])) { return aerosol_bad_budget(ERROR_CARRIER); }
  }
  if (!aerosol_finite(carrier_state[base + 7u])
      || !aerosol_material_valid(carrier_thermo[thermo])
      || !aerosol_positive(carrier_thermo[thermo + 2u])
      || !aerosol_positive(carrier_thermo[thermo + 3u])
      || carrier_thermo[thermo + 10u] != 1.0) {
    return aerosol_bad_budget(ERROR_CARRIER);
  }
  let phase = carrier_thermo[thermo + 1u];
  if (!(phase >= 1.0 && phase <= 4.0 && floor(phase) == phase)) {
    return aerosol_bad_budget(ERROR_CARRIER);
  }
  var fraction_sum = 0.0;
  for (var k = 0u; k < 4u; k = k + 1u) {
    let fraction = carrier_thermo[thermo + 4u + k];
    if (!aerosol_nonnegative(fraction) || fraction > 1.0) {
      return aerosol_bad_budget(ERROR_CARRIER);
    }
    fraction_sum = fraction_sum + fraction;
  }
  // Admission tolerance, never normalization or clipping of supplied mass.
  if (abs(fraction_sum - 1.0) > 0.0002) { return aerosol_bad_budget(ERROR_CARRIER); }
  let position = vec3<f32>(carrier_state[base], carrier_state[base + 1u], carrier_state[base + 2u]);
  let velocity = vec3<f32>(carrier_state[base + 4u], carrier_state[base + 5u], carrier_state[base + 6u]);
  var result = aerosol_body_budget(position, mass, velocity,
    carrier_state[base + 7u], carrier_thermo[thermo + 2u]);
  for (var k = 0u; k < 4u; k = k + 1u) {
    result.values[1u + k] = mass * carrier_thermo[thermo + 4u + k];
  }
  result.carrier_count = 1u;
  return aerosol_checked_budget(result);
}

fn parcel_budget(index: u32) -> AerosolBudget {
  let base = index * 24u;
  var all_zero = true;
  for (var word = 0u; word < 24u; word = word + 1u) {
    all_zero = all_zero && parcels[base + word] == 0u;
  }
  if (all_zero) { return aerosol_empty_budget(); }
  let initial_origin = parcels[base + 23u] == 1u
    && parcels[base + 18u] == 0xffffffffu && parcels[base + 19u] == 0u;
  let extracted_origin = parcels[base + 23u] == 2u
    && parcels[base + 18u] != 0xffffffffu;
  if (parcels[base + 22u] != 1u || !(initial_origin || extracted_origin)
      || parcels[base + 11u] != 0u
      || parcels[base + 12u] == 0u || parcels[base + 12u] > 16777215u
      || (parcels[base + 13u] != 1u && parcels[base + 13u] != 2u)
      || (parcels[base + 14u] | parcels[base + 15u]) == 0u
      || (parcels[base + 16u] | parcels[base + 17u]) == 0u
      || (parcels[base + 20u] | parcels[base + 21u]) == 0u) {
    return aerosol_bad_budget(ERROR_PARCEL);
  }
  for (var word = 0u; word < 11u; word = word + 1u) {
    if (!aerosol_finite(bitcast<f32>(parcels[base + word]))) {
      return aerosol_bad_budget(ERROR_PARCEL);
    }
  }
  let mass = bitcast<f32>(parcels[base + 3u]);
  let u = bitcast<f32>(parcels[base + 7u]);
  let temperature = bitcast<f32>(parcels[base + 8u]);
  let density = bitcast<f32>(parcels[base + 9u]);
  let radius = bitcast<f32>(parcels[base + 10u]);
  if (!(mass > 0.0 && temperature > 0.0 && density > 0.0 && radius > 0.0)) {
    return aerosol_bad_budget(ERROR_PARCEL);
  }
  let derived_radius = aerosol_radius(mass, density, parcels[base + 14u], parcels[base + 15u]);
  if (!aerosol_positive(derived_radius) || abs(radius - derived_radius) > 0.0001 * derived_radius) {
    return aerosol_bad_budget(ERROR_PARCEL);
  }
  let position = vec3<f32>(bitcast<f32>(parcels[base]),
    bitcast<f32>(parcels[base + 1u]), bitcast<f32>(parcels[base + 2u]));
  let velocity = vec3<f32>(bitcast<f32>(parcels[base + 4u]),
    bitcast<f32>(parcels[base + 5u]), bitcast<f32>(parcels[base + 6u]));
  var result = aerosol_body_budget(position, mass, velocity, u, temperature);
  result.values[parcels[base + 13u]] = mass;
  result.values[11u] = mass;
  result.values[25u] = mass / density;
  result.values[26u] = 0.75 * result.values[25u] / radius;
  if (!(result.values[25u] > 0.0 && result.values[26u] > 0.0)) {
    return aerosol_bad_budget(ERROR_NUMERIC);
  }
  result.values[27u] = radius;
  result.values[28u] = radius;
  result.parcel_count = 1u;
  result.population_lo = parcels[base + 14u];
  result.population_hi = parcels[base + 15u];
  return aerosol_checked_budget(result);
}

fn write_partial(index: u32, budget: AerosolBudget) {
  let base = index * 40u;
  for (var i = 0u; i < 30u; i = i + 1u) { partials[base + i] = bitcast<u32>(budget.values[i]); }
  partials[base + 30u] = budget.carrier_count;
  partials[base + 31u] = budget.parcel_count;
  partials[base + 32u] = budget.population_lo;
  partials[base + 33u] = budget.population_hi;
  partials[base + 34u] = budget.errors;
  partials[base + 35u] = AEROSOL_MAGIC;
  partials[base + 36u] = AEROSOL_VERSION;
  partials[base + 37u] = params.parcel_capacity;
  partials[base + 38u] = params.particle_count;
  partials[base + 39u] = params.generation;
}

@compute @workgroup_size(32)
fn inventory_partials(
  @builtin(local_invocation_index) lane: u32,
  @builtin(workgroup_id) group: vec3<u32>,
  @builtin(num_workgroups) groups: vec3<u32>
) {
  let partial = group.x + groups.x * (group.y + groups.y * group.z);
  if (partial >= params.partial_count || partial >= arrayLength(&partials) / 40u) { return; }
  let layout_ready = params.particle_count <= arrayLength(&carrier_state) / 8u
    && params.particle_count <= arrayLength(&carrier_thermo) / 12u
    && params.parcel_capacity <= arrayLength(&parcels) / 24u
    && params.partial_count <= arrayLength(&partials) / 40u
    && params.partial_count == aerosol_expected_partials(params.particle_count, params.parcel_capacity);
  var budget = aerosol_empty_budget();
  if (!layout_ready) {
    budget.errors = ERROR_LAYOUT;
  } else {
    let index = partial * 32u + lane;
    if (index < params.particle_count) { budget = carrier_budget(index); }
    if (index < params.parcel_capacity) { budget = aerosol_merge(budget, parcel_budget(index)); }
  }
  aerosol_budgets[lane] = budget;
  workgroupBarrier();
  for (var stride = 16u; stride > 0u; stride = stride / 2u) {
    if (lane < stride) { aerosol_budgets[lane] = aerosol_merge(aerosol_budgets[lane], aerosol_budgets[lane + stride]); }
    workgroupBarrier();
  }
  if (lane == 0u) { write_partial(partial, aerosol_budgets[0u]); }
}
`,de=le+`
@group(0) @binding(0) var<storage, read> partials: array<u32>;
@group(0) @binding(1) var<storage, read_write> final_budget: array<u32>;
@group(0) @binding(2) var<uniform> params: AerosolParams;

fn read_partial(index: u32) -> AerosolBudget {
  let base = index * 40u;
  if (partials[base + 35u] != AEROSOL_MAGIC || partials[base + 36u] != AEROSOL_VERSION
      || partials[base + 37u] != params.parcel_capacity
      || partials[base + 38u] != params.particle_count
      || partials[base + 39u] != params.generation || partials[base + 29u] != 0u) {
    return aerosol_bad_budget(ERROR_PARTIAL);
  }
  var result: AerosolBudget;
  for (var i = 0u; i < 30u; i = i + 1u) { result.values[i] = bitcast<f32>(partials[base + i]); }
  result.carrier_count = partials[base + 30u];
  result.parcel_count = partials[base + 31u];
  result.population_lo = partials[base + 32u];
  result.population_hi = partials[base + 33u];
  result.errors = partials[base + 34u];
  if (result.carrier_count > 32u || result.parcel_count > 32u
      || result.carrier_count > params.particle_count || result.parcel_count > params.parcel_capacity) {
    result.errors = result.errors | ERROR_PARTIAL;
  }
  return aerosol_checked_budget(result);
}

@compute @workgroup_size(32)
fn inventory_finalize(
  @builtin(local_invocation_index) lane: u32,
  @builtin(workgroup_id) group: vec3<u32>
) {
  if (any(group != vec3<u32>(0u)) || arrayLength(&final_budget) < 40u) { return; }
  var budget = aerosol_empty_budget();
  if (params.partial_count > arrayLength(&partials) / 40u
      || params.partial_count != aerosol_expected_partials(params.particle_count, params.parcel_capacity)) {
    budget.errors = ERROR_LAYOUT;
  } else {
    for (var index = lane; index < params.partial_count; index = index + 32u) {
      budget = aerosol_merge(budget, read_partial(index));
    }
  }
  aerosol_budgets[lane] = budget;
  workgroupBarrier();
  for (var stride = 16u; stride > 0u; stride = stride / 2u) {
    if (lane < stride) { aerosol_budgets[lane] = aerosol_merge(aerosol_budgets[lane], aerosol_budgets[lane + stride]); }
    workgroupBarrier();
  }
  if (lane != 0u) { return; }
  budget = aerosol_budgets[0u];
  if ((budget.carrier_count | budget.parcel_count) == 0u) {
    for (var i = 16u; i <= 23u; i = i + 1u) { budget.values[i] = 0.0; }
  }
  if (budget.parcel_count == 0u) { budget.values[27u] = 0.0; }
  for (var i = 0u; i < 30u; i = i + 1u) { final_budget[i] = bitcast<u32>(budget.values[i]); }
  final_budget[30u] = budget.carrier_count;
  final_budget[31u] = budget.parcel_count;
  final_budget[32u] = budget.population_lo;
  final_budget[33u] = budget.population_hi;
  final_budget[34u] = budget.errors;
  final_budget[35u] = AEROSOL_MAGIC;
  final_budget[36u] = AEROSOL_VERSION;
  final_budget[37u] = params.parcel_capacity;
  final_budget[38u] = params.particle_count;
  final_budget[39u] = params.generation;
}
`;Object.freeze({LAYOUT:1,REQUEST:2,SOURCE:4,PRIOR:8,CLOSURE:16,PHASE:32,ENERGY:64,MECHANICS:128,NUMERIC:256});const fe=`
struct CondensateParams {
  particle_count: u32,
  lineage_capacity: u32,
  request_count: u32,
  source_capacity: u32,
  target_capacity: u32,
  source_generation: u32,
  target_generation: u32,
  topology_epoch: u32,
  thermal_segment_count: u32,
  mechanics_record_count: u32,
  thermal_offset_vec4: u32,
  mechanics_offset_vec4: u32,
  material_record_count: u32,
  material_record_offset_vec4: u32,
  absolute_pressure_authority: u32,
  reserved0: u32,
  fraction_validation_epsilon: f32,
  relative_tolerance: f32,
  mass_epsilon: f32,
  fraction_activation_epsilon: f32,
  reserved1: u32,
  reserved2: u32,
  reserved3: u32,
  reserved4: u32,
};
const EXTRACTION_MAGIC: u32 = 0x41455830u;
const EXTRACTION_VERSION: u32 = 0u;
const ERROR_LAYOUT: u32 = 1u;
const ERROR_REQUEST: u32 = 2u;
const ERROR_SOURCE: u32 = 4u;
const ERROR_PRIOR: u32 = 8u;
const ERROR_CLOSURE: u32 = 16u;
const ERROR_PHASE: u32 = 32u;
const ERROR_ENERGY: u32 = 64u;
const ERROR_MECHANICS: u32 = 128u;
const ERROR_NUMERIC: u32 = 256u;
const INVALID_INDEX: u32 = 0xffffffffu;

fn ce_finite(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823466e+38;
}
fn ce_positive(value: f32) -> bool {
  return ce_finite(value) && value > 0.0;
}
fn ce_nonnegative(value: f32) -> bool {
  return ce_finite(value) && value >= 0.0;
}
fn ce_index(value: f32) -> bool {
  return ce_nonnegative(value) && value <= 16777215.0 && floor(value) == value;
}
fn ce_near(a: f32, b: f32) -> bool {
  return ce_finite(a) && ce_finite(b)
    && abs(a - b) <= params.relative_tolerance * max(1.0, max(abs(a), abs(b)));
}
// Strictly relative for positive physical scales: a 2e-4 absolute volume
// tolerance would silently accept unrelated micrometre-scale rest volumes.
fn ce_relative(a: f32, b: f32) -> bool {
  return ce_positive(a) && ce_positive(b)
    && abs(a - b) <= params.relative_tolerance * max(abs(a), abs(b));
}
fn ce_range(offset: u32, count: u32, stride: u32, length: u32) -> bool {
  return offset <= length && count <= (length - offset) / stride;
}
fn ce_params_valid() -> bool {
  return params.particle_count > 0u && params.particle_count % 4u == 0u
    && params.lineage_capacity == params.particle_count / 4u
    && params.request_count > 0u && params.request_count <= params.lineage_capacity
    && params.target_capacity >= params.source_capacity
    && params.request_count <= params.target_capacity - params.source_capacity
    && params.source_generation < 0xffffffffu
    && params.target_generation == params.source_generation + 1u
    && params.absolute_pressure_authority == 1u
    && params.reserved0 == 0u && params.reserved1 == 0u
    && params.reserved2 == 0u && params.reserved3 == 0u && params.reserved4 == 0u
    && params.fraction_validation_epsilon == 1e-7
    && params.relative_tolerance == 2e-4
    && params.mass_epsilon == 1e-20
    && params.fraction_activation_epsilon == 0.0;
}
fn ce_header_valid() -> bool {
  return arrayLength(&scratch) >= 16u && ce_params_valid()
    && params.request_count <= (arrayLength(&scratch) - 16u) / 80u
    && atomicLoad(&scratch[0u]) == EXTRACTION_MAGIC
    && atomicLoad(&scratch[1u]) == EXTRACTION_VERSION
    && atomicLoad(&scratch[4u]) == params.request_count
    && atomicLoad(&scratch[5u]) == params.particle_count
    && atomicLoad(&scratch[6u]) == params.source_capacity
    && atomicLoad(&scratch[7u]) == params.target_capacity
    && atomicLoad(&scratch[8u]) == params.source_generation
    && atomicLoad(&scratch[9u]) == params.target_generation
    && atomicLoad(&scratch[10u]) == params.topology_epoch
    && atomicLoad(&scratch[12u]) == 0u && atomicLoad(&scratch[13u]) == 0u
    && atomicLoad(&scratch[14u]) == 0u && atomicLoad(&scratch[15u]) == 0u;
}
fn ce_fail(bits: u32) {
  if (arrayLength(&scratch) >= 16u) { atomicOr(&scratch[2u], bits); }
}

@group(0) @binding(0) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> source_thermo: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> source_mechanics: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> prior_thermo: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> closure_rows: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> requests: array<u32>;
@group(0) @binding(6) var<storage, read_write> scratch: array<atomic<u32>>;
@group(0) @binding(7) var<uniform> params: CondensateParams;

${E}
${t}

struct CondensateClosure {
  valid: u32,
  gas_record: u32,
  liquid_u: f32,
  gas_u: f32,
  liquid_density: f32,
  gas_density: f32,
  temperature: f32,
};

fn ce_closure_layout_valid() -> bool {
  let length = arrayLength(&closure_rows);
  let end = params.material_record_offset_vec4 + params.material_record_count * 2u;
  return params.thermal_segment_count > 0u && params.mechanics_record_count > 0u
    && (length == end || length == end + params.mechanics_record_count)
    && params.material_record_count > 0u && params.thermal_offset_vec4 == 0u
    && ce_range(0u, params.thermal_segment_count, 3u, length)
    && params.mechanics_offset_vec4 == params.thermal_segment_count * 3u
    && ce_range(params.mechanics_offset_vec4, params.mechanics_record_count, 3u, length)
    && params.material_record_offset_vec4
      == params.mechanics_offset_vec4 + params.mechanics_record_count * 3u
    && ce_range(params.material_record_offset_vec4, params.material_record_count, 2u, length);
}
fn ce_rows_finite(base: u32, count: u32) -> bool {
  for (var row = 0u; row < count; row = row + 1u) {
    for (var lane = 0u; lane < 4u; lane = lane + 1u) {
      if (!ce_finite(closure_rows[base + row][lane])) { return false; }
    }
  }
  return true;
}
fn ce_mechanics_record_valid(base: u32, phase: u32) -> bool {
  let r0 = closure_rows[base];
  let r1 = closure_rows[base + 1u];
  let r2 = closure_rows[base + 2u];
  return ce_rows_finite(base, 3u) && r0.y == f32(phase)
    && ce_positive(r0.z) && ce_nonnegative(r0.w)
    && r1.x == 0.0 && r1.y == 0.0 && ce_nonnegative(r1.z)
    && select(r1.w == 0.0 || r1.w == 1.0, r1.w == 2.0, phase == 3u)
    && r2.x == 0.0 && r2.y == 1.0 && ce_nonnegative(r2.z) && r2.w == 0.0;
}

fn ce_closure(material: f32, energy: f32, pressure: f32) -> CondensateClosure {
  var invalid: CondensateClosure;
  if (!ce_closure_layout_valid() || !ce_positive(pressure)) { return invalid; }
  var material_count = 0u;
  var segment_offset = 0u;
  var segment_count = 0u;
  for (var record = 0u; record < params.material_record_count; record = record + 1u) {
    let base = params.material_record_offset_vec4 + record * 2u;
    let r0 = closure_rows[base];
    if (r0.x != material) { continue; }
    material_count = material_count + 1u;
    let r1 = closure_rows[base + 1u];
    if (!ce_rows_finite(base, 2u) || r0.w != 1.0
        || !ce_index(r0.y) || !ce_index(r0.z) || r0.z == 0.0
        || r1.y != 1.0 || !ce_positive(r1.z) || !ce_positive(r1.w)) { return invalid; }
    segment_offset = u32(r0.y);
    segment_count = u32(r0.z);
    if (!ce_range(segment_offset, segment_count, 1u, params.thermal_segment_count)) { return invalid; }
  }
  if (material_count != 1u) { return invalid; }

  // Validate all possible matches used by the unchanged shared helper, not
  // merely the first ready row. An ambiguous or out-of-range law is unavailable.
  var plateau_count = 0u;
  var plateau_index = INVALID_INDEX;
  var plateau_start = 0.0;
  var reference_temperature = 0.0;
  var liquid_density = 0.0;
  var gas_density = 0.0;
  for (var segment = 0u; segment < params.thermal_segment_count; segment = segment + 1u) {
    let base = params.thermal_offset_vec4 + segment * 3u;
    let r0 = closure_rows[base];
    let in_range = segment >= segment_offset && segment - segment_offset < segment_count;
    if ((r0.x == material) != in_range) { return invalid; }
    if (r0.x != material || !(abs(r0.y - 2.0) < 0.5)
        || round(r0.z) != 2.0 || round(r0.w) != 3.0) { continue; }
    plateau_count = plateau_count + 1u;
    let r1 = closure_rows[base + 1u];
    let r2 = closure_rows[base + 2u];
    if (!ce_rows_finite(base, 3u) || r0.y != 2.0 || r0.z != 2.0 || r0.w != 3.0
        || !(r1.y > r1.x) || !ce_positive(r1.z) || r1.w != r1.z
        || !ce_positive(r2.x) || !ce_positive(r2.y) || r2.z != 1.0) { return invalid; }
    plateau_index = segment;
    plateau_start = r1.x;
    reference_temperature = r1.z;
    liquid_density = r2.x;
    gas_density = r2.y;
  }
  if (plateau_count != 1u || plateau_index == INVALID_INDEX) { return invalid; }
  var anchor_count = 0u;
  for (var segment = 0u; segment < params.thermal_segment_count; segment = segment + 1u) {
    let base = params.thermal_offset_vec4 + segment * 3u;
    let r0 = closure_rows[base];
    let r1 = closure_rows[base + 1u];
    if (r0.x != material || !(abs(r0.y - 1.0) < 0.5) || r1.y != plateau_start) { continue; }
    anchor_count = anchor_count + 1u;
    let r2 = closure_rows[base + 2u];
    if (!ce_rows_finite(base, 3u) || r0.y != 1.0 || r0.z != 2.0 || r0.w != 2.0
        || !(r1.y > r1.x) || !ce_positive(r1.z) || !(reference_temperature > r1.z)
        || r1.w != reference_temperature || r2.z != 1.0
        || !ce_relative(r2.x, liquid_density) || !ce_relative(r2.y, liquid_density)) { return invalid; }
  }
  if (anchor_count != 1u) { return invalid; }
  var gas_record = INVALID_INDEX;
  var liquid_record = INVALID_INDEX;
  for (var record = 0u; record < params.mechanics_record_count; record = record + 1u) {
    let base = params.mechanics_offset_vec4 + record * 3u;
    let r0 = closure_rows[base];
    if (r0.x != material) { continue; }
    if (round(r0.y) == 2.0) {
      if (liquid_record != INVALID_INDEX || !ce_mechanics_record_valid(base, 2u)
          || !ce_relative(r0.z, liquid_density)) { return invalid; }
      liquid_record = record;
    }
    if (round(r0.y) == 3.0) {
      if (gas_record != INVALID_INDEX || !ce_mechanics_record_valid(base, 3u)
          || !ce_relative(r0.z, gas_density)) { return invalid; }
      gas_record = record;
    }
  }
  if (gas_record == INVALID_INDEX || liquid_record == INVALID_INDEX) { return invalid; }
  let plateau = carrier_plateau_for(material, pressure);
  if (plateau.valid == 0u || !ce_positive(plateau.shifted_temperature_k)) { return invalid; }
  let liquid = plateau_endpoint(material, 2u, 3u, energy, 2u, pressure);
  let gas = plateau_endpoint(material, 2u, 3u, energy, 3u, pressure);
  if (liquid.y != 1.0 || gas.y != 1.0 || !ce_finite(liquid.x)
      || !ce_finite(gas.x) || !(gas.x > liquid.x)) { return invalid; }
  return CondensateClosure(1u, gas_record, liquid.x, gas.x,
    liquid_density, gas_density, plateau.shifted_temperature_k);
}

fn ce_request_valid(index: u32) -> bool {
  let base = index * 8u;
  if (requests[base] >= params.lineage_capacity
      || requests[base + 1u] < params.source_capacity
      || requests[base + 1u] >= params.target_capacity
      || (requests[base + 2u] | requests[base + 3u]) == 0u
      || (requests[base + 4u] | requests[base + 5u]) == 0u
      || (requests[base + 6u] | requests[base + 7u]) == 0u) { return false; }
  // Host static admission also checks uniqueness, including prior inventories.
  // This device check prevents a malformed batch from racing candidate writes.
  for (var other = 0u; other < params.request_count; other = other + 1u) {
    if (other == index) { continue; }
    let ob = other * 8u;
    if (requests[ob] == requests[base] || requests[ob + 1u] == requests[base + 1u]
        || (requests[ob + 4u] == requests[base + 4u] && requests[ob + 5u] == requests[base + 5u])
        || (requests[ob + 6u] == requests[base + 6u] && requests[ob + 7u] == requests[base + 7u])) { return false; }
  }
  return true;
}
fn ce_source_mechanics_valid(index: u32, mass: f32, closure: CondensateClosure) -> bool {
  let base = index * 8u;
  let record = params.mechanics_offset_vec4 + closure.gas_record * 3u;
  let r0 = closure_rows[record];
  let r1 = closure_rows[record + 1u];
  let r2 = closure_rows[record + 2u];
  let end = params.material_record_offset_vec4 + params.material_record_count * 2u;
  var c = r1.z;
  var prior_c = c;
  if (arrayLength(&closure_rows) > end) {
    c = gas_constitutive_sound_speed(closure_rows[end + closure.gas_record], source_thermo[index * 3u].z);
    prior_c = gas_constitutive_sound_speed(closure_rows[end + closure.gas_record], prior_thermo[index * 3u].z);
  }
  let m4 = source_mechanics[base + 4u];
  let m5 = source_mechanics[base + 5u];
  let m6 = source_mechanics[base + 6u];
  let m7 = source_mechanics[base + 7u];
  for (var word = 9u; word < 18u; word = word + 1u) {
    if (source_mechanics[base + word / 4u][word % 4u] != 0.0) { return false; }
  }
  let f0 = source_mechanics[base];
  let f1 = source_mechanics[base + 1u];
  let f2 = source_mechanics[base + 2u];
  let determinant_f = determinant(mat3x3<f32>(f0.xyz,
    vec3<f32>(f0.w, f1.xy), vec3<f32>(f1.zw, f2.x)));
  return ce_relative(determinant_f, m4.z)
    && ce_relative(m4.w, mass / closure.gas_density)
    && ce_positive(m4.z * m4.w)
    && m5.x == 0.0 && m5.y == 1.0
    && ce_near(m5.z, r0.w) && m5.w == 0.0
    // Thermal precedes extraction and final phase/mechanics refresh. A donor
    // may carry its authenticated predecessor c or an already-refreshed
    // reaction c. These are derived-state witnesses, not lineage authority.
    && c >= 0.0 && prior_c >= 0.0 && m6.x == 0.0
    && (ce_near(m6.y, c) || ce_near(m6.y, prior_c)) && m6.z == r1.w && m6.w == 1.0
    && ce_positive(m7.x) && ce_near(m7.y, r2.z) && m7.z == 0.0
    && ce_relative(m7.w, mass);
}

@compute @workgroup_size(64)
fn propose_condensate(
  @builtin(global_invocation_id) id: vec3<u32>,
  @builtin(num_workgroups) groups: vec3<u32>
) {
  let index = id.x + groups.x * 64u * (id.y + groups.y * id.z);
  if (index >= params.request_count) { return; }
  if (!ce_header_valid() || atomicLoad(&scratch[11u]) != 0u
      || params.particle_count > arrayLength(&source_state) / 2u
      || params.particle_count > arrayLength(&source_thermo) / 3u
      || params.particle_count > arrayLength(&source_mechanics) / 8u
      || params.particle_count > arrayLength(&prior_thermo) / 3u
      || params.request_count > arrayLength(&requests) / 8u) { ce_fail(ERROR_LAYOUT); return; }
  let output = 16u + index * 80u;
  for (var word = 0u; word < 80u; word = word + 1u) { atomicStore(&scratch[output + word], 0u); }
  if (!ce_request_valid(index)) { ce_fail(ERROR_REQUEST); return; }
  let request = index * 8u;
  let lineage = requests[request];
  let donor = params.lineage_capacity * 2u + lineage;
  let s0 = source_state[donor * 2u];
  let s1 = source_state[donor * 2u + 1u];
  let t0 = source_thermo[donor * 3u];
  let fractions = source_thermo[donor * 3u + 1u];
  let t2 = source_thermo[donor * 3u + 2u];
  for (var lane = 0u; lane < 4u; lane = lane + 1u) {
    if (!ce_finite(s0[lane]) || !ce_finite(s1[lane]) || !ce_finite(t0[lane])
        || !ce_finite(fractions[lane]) || !ce_finite(t2[lane])) { ce_fail(ERROR_SOURCE); return; }
  }
  for (var row = 0u; row < 8u; row = row + 1u) {
    for (var lane = 0u; lane < 4u; lane = lane + 1u) {
      if (!ce_finite(source_mechanics[donor * 8u + row][lane])) { ce_fail(ERROR_MECHANICS); return; }
    }
  }
  if (!(s0.w > params.mass_epsilon) || !ce_index(t0.x) || t0.x == 0.0
      || !ce_positive(t0.z) || !ce_positive(t0.w) || !ce_positive(t2.x)
      || !ce_nonnegative(t2.y) || t2.z != 1.0 || !ce_positive(t2.w)) { ce_fail(ERROR_SOURCE); return; }
  let p0 = prior_thermo[donor * 3u];
  let pf = prior_thermo[donor * 3u + 1u];
  let p2 = prior_thermo[donor * 3u + 2u];
  for (var lane = 0u; lane < 4u; lane = lane + 1u) {
    if (!ce_finite(p0[lane]) || !ce_finite(pf[lane]) || !ce_finite(p2[lane])) { ce_fail(ERROR_PRIOR); return; }
  }
  if (p0.x != t0.x || p0.y != 3.0 || !ce_positive(p0.z) || !ce_positive(p0.w)
      || any(pf != vec4<f32>(0.0, 0.0, 1.0, 0.0)) || p2.z != 1.0) { ce_fail(ERROR_PRIOR); return; }
  if ((t0.y != 2.0 && t0.y != 3.0) || fractions.x != 0.0 || fractions.w != 0.0
      || !(fractions.y > 0.0) || !(fractions.z > 0.0)
      || fractions.y > 1.0 || fractions.z > 1.0
      || abs(fractions.y + fractions.z - 1.0) > params.fraction_validation_epsilon) { ce_fail(ERROR_PHASE); return; }
  let closure = ce_closure(t0.x, s1.w, source_mechanics[donor * 8u + 7u].x);
  if (closure.valid == 0u) { ce_fail(ERROR_CLOSURE); return; }
  if (!ce_source_mechanics_valid(donor, s0.w, closure)) { ce_fail(ERROR_MECHANICS); return; }
  let reconstructed = fractions.y * closure.liquid_u + fractions.z * closure.gas_u;
  if (!ce_near(reconstructed, s1.w) || !ce_near(t0.z, closure.temperature)) { ce_fail(ERROR_ENERGY); return; }

  let condensed_mass = s0.w * fractions.y;
  let residual_mass = s0.w - condensed_mass;
  let source_energy = s0.w * s1.w;
  let condensed_energy = condensed_mass * closure.liquid_u;
  let residual_energy = source_energy - condensed_energy;
  let residual_u = residual_energy / residual_mass;
  if (!ce_positive(condensed_mass) || !(residual_mass > params.mass_epsilon)
      || !ce_finite(source_energy) || !ce_finite(condensed_energy) || !ce_finite(residual_energy)
      || !ce_near(residual_u, closure.gas_u)
      || !ce_near(condensed_energy + residual_mass * residual_u, source_energy)) { ce_fail(ERROR_ENERGY); return; }
  let ratio = residual_mass / s0.w;
  let residual_entities = t2.y * ratio;
  let radius_cubed = pow(t2.w, 3.0) * ratio;
  let residual_radius = pow(radius_cubed, 1.0 / 3.0);
  let rest_volume = residual_mass / closure.gas_density;
  // f32 conversion is geometry-only. Exact physical N and both IDs stay u64.
  let population = f32(requests[request + 3u]) * 4294967296.0 + f32(requests[request + 2u]);
  let parcel_radius = exp((log(condensed_mass) - log(closure.liquid_density)
    - log(population) - 1.432411958301181) / 3.0);
  let condensed_volume = condensed_mass / closure.liquid_density;
  let geometric_cross_section = 0.75 * condensed_volume / parcel_radius;
  let source_kinetic_energy = 0.5 * s0.w * dot(s1.xyz, s1.xyz);
  if (!ce_positive(ratio) || !(ratio < 1.0) || !ce_nonnegative(residual_entities)
      || (t2.y > 0.0 && !(residual_entities > 0.0))
      || !ce_positive(radius_cubed) || !ce_positive(residual_radius)
      || !ce_positive(rest_volume) || !ce_positive(parcel_radius)
      || !ce_positive(condensed_volume) || !ce_positive(geometric_cross_section)
      || !ce_finite(source_kinetic_energy) || !ce_finite(source_energy + source_kinetic_energy)
      || !ce_positive(t0.z * s0.w)) { ce_fail(ERROR_NUMERIC); return; }
  for (var lane = 0u; lane < 3u; lane = lane + 1u) {
    if (!ce_finite(s0[lane] * s0.w) || !ce_finite(s1[lane] * s0.w)) { ce_fail(ERROR_NUMERIC); return; }
  }
  var row: array<u32, 80>;
  for (var word = 0u; word < 8u; word = word + 1u) {
    row[word] = bitcast<u32>(source_state[donor * 2u + word / 4u][word % 4u]);
  }
  for (var word = 0u; word < 12u; word = word + 1u) {
    row[8u + word] = bitcast<u32>(source_thermo[donor * 3u + word / 4u][word % 4u]);
  }
  for (var word = 0u; word < 32u; word = word + 1u) {
    row[20u + word] = bitcast<u32>(source_mechanics[donor * 8u + word / 4u][word % 4u]);
  }
  row[3u] = bitcast<u32>(residual_mass);
  row[7u] = bitcast<u32>(residual_u);
  row[9u] = bitcast<u32>(3.0);
  row[11u] = bitcast<u32>(closure.gas_density);
  row[12u] = 0u; row[13u] = 0u; row[14u] = bitcast<u32>(1.0); row[15u] = 0u;
  row[17u] = bitcast<u32>(residual_entities);
  row[19u] = bitcast<u32>(residual_radius);
  row[39u] = bitcast<u32>(rest_volume);
  let gas_tail = params.material_record_offset_vec4 + params.material_record_count * 2u;
  if (arrayLength(&closure_rows) > gas_tail) {
    // Current T was validated against the caloric closure above. Refresh only
    // derived c; preserve F/C/J and every conserved mass/energy/momentum lane.
    row[45u] = bitcast<u32>(gas_constitutive_sound_speed(
      closure_rows[gas_tail + closure.gas_record], t0.z));
  }
  row[51u] = bitcast<u32>(residual_mass);
  row[52u] = bitcast<u32>(s0.x); row[53u] = bitcast<u32>(s0.y); row[54u] = bitcast<u32>(s0.z);
  row[55u] = bitcast<u32>(condensed_mass);
  row[56u] = bitcast<u32>(s1.x); row[57u] = bitcast<u32>(s1.y); row[58u] = bitcast<u32>(s1.z);
  row[59u] = bitcast<u32>(closure.liquid_u);
  row[60u] = bitcast<u32>(t0.z);
  row[61u] = bitcast<u32>(closure.liquid_density);
  row[62u] = bitcast<u32>(parcel_radius);
  row[64u] = u32(t0.x); row[65u] = 2u;
  row[66u] = requests[request + 2u]; row[67u] = requests[request + 3u];
  row[68u] = requests[request + 4u]; row[69u] = requests[request + 5u];
  row[70u] = lineage; row[71u] = params.topology_epoch;
  row[72u] = requests[request + 6u]; row[73u] = requests[request + 7u];
  row[74u] = 1u; row[75u] = 2u;
  row[76u] = donor; row[77u] = requests[request + 1u]; row[78u] = 1u;
  for (var word = 0u; word < 80u; word = word + 1u) {
    atomicStore(&scratch[output + word], row[word]);
  }
  atomicAdd(&scratch[3u], 1u);
}
`;var pe=e({acquireSphAerosolParcelRead:()=>Je,adoptSphAerosolCondensateExtraction:()=>Ie,createSphAerosolCombinedBudgetStage:()=>tt,createSphAerosolParcelFamilyWebGpu:()=>Ae,discardSphAerosolCondensateExtraction:()=>Fe,discardSphAerosolCondensateTransition:()=>We,finalizeSphAerosolCondensateTransition:()=>Ke,forkSphAerosolParcelRead:()=>Ye,mergeSphAerosolInventoryIntoResidentSummary:()=>nt,prepareSphAerosolCondensateTransition:()=>ze,prepareSphAerosolVaporTransition:()=>Be,releaseSphAerosolCondensatePair:()=>Le,releaseSphAerosolParcelFamily:()=>je,releaseSphAerosolParcelRead:()=>Qe,resolveSphAerosolCondensateOpticalExclusion:()=>Ue,runSphAerosolCondensateExtractionWebGpu:()=>Pe,sphAerosolParcelFamilyMatchesDevice:()=>qe,validateSphAerosolCondensateTransition:()=>He,validateSphAerosolParcelRead:()=>$});const z=new WeakMap,B=new WeakMap,me=new WeakMap,he=new WeakMap,V=new WeakMap,ge=new WeakMap,_e=new WeakMap,ve=(1n<<64n)-1n,H=`stored-internal-plus-translational-kinetic-only`;let ye=1;function U(e,t,n=4294967295){if(!Number.isSafeInteger(e)||e<0||e>n)throw RangeError(`${t} must be an exact unsigned integer <= ${n}`);return e}function W(e,t){if(typeof e!=`bigint`&&!Number.isSafeInteger(e))throw TypeError(`${t} requires a bigint or exact safe integer`);let n=BigInt(e);if(n<=0n||n>ve)throw RangeError(`${t} must be positive u64`);return n}function G(e,t,n=!1){let r=Math.fround(e);if(typeof e!=`number`||!Number.isFinite(r)||n&&!(r>0))throw RangeError(`${t} must be ${n?`positive `:``}finite f32`);return r}function be(e,t){if(!Array.isArray(e)||e.length!==3)throw TypeError(`${t} requires three components`);return e.map(e=>G(e,t))}function K(e,t,n){e[t]=Number(n&4294967295n),e[t+1]=Number(n>>32n)}function xe(e){if(!e?.createBuffer||!e?.createCommandEncoder||!e?.queue?.writeBuffer||!e?.queue?.submit||!e?.queue?.onSubmittedWorkDone||!e?.lost?.then)throw TypeError(`Aerosol inventory requires a live WebGPU device with queue retirement`)}function q(e,t,n,r,i){if(r>Math.min(e.limits?.maxBufferSize??1/0,i&128?e.limits?.maxStorageBufferBindingSize??1/0:1/0))throw RangeError(`${n} exceeds device buffer limits`);let a=e.createBuffer({label:n,size:r,usage:i});return t.push(a),y(a,e),a}function Se(e,t){let n=t.limits?.maxComputeWorkgroupsPerDimension??65535,r=Math.min(e,n),i=Math.ceil(e/r);if(i>n)throw RangeError(`Aerosol dispatch exceeds device dimensions`);return{x:r,y:i,count:r*i}}function J(e){for(let t of e.splice(0))t.destroy()}const Ce=new Set;function Y(e,t,n){return typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice?h(e,t,n):e?.lost?.then?(e.lost.then(()=>n(t),()=>n(t)),!0):!1}function we(e){Ce.delete(e),e.callback()}function Te(e){e.disposition===`prepared`&&(e.transition==null?(e.disposition=`discarded`,e.dispose()):We(e.transition))}function Ee(e){e.lost=!0,e.releaseRequested=!0,Z(e)}function De(e){e.released=!0,J(e.resources)}function Oe(e){e.transition?We(e.transition):e.dispose()}function ke(e){e.child.lost=!0,e.child.releaseRequested=!0,Z(e.child),e.disposition===`published`&&Ge(e)}function X(e,t,n=()=>{}){let r=()=>{n();let r={callback:t};Ce.add(r),Y(e,r,we)||Ce.delete(r)};try{Promise.resolve(e.queue.onSubmittedWorkDone()).then(t,r)}catch{r()}}function Z(e){!e.releaseRequested||e.borrows||e.retirementScheduled||(e.retirementScheduled=!0,e.lost?J(e.resources):X(e.device,()=>J(e.resources),()=>{e.quarantined=!0}))}function Ae({device:e,capacity:t,parcels:r=[],provenance:i,exactMass:a=null}={}){if(xe(e),U(t,`aerosol capacity`,16777215),t===0)throw RangeError(`aerosol capacity must be positive`);if(!Array.isArray(r)||r.length>t)throw RangeError(`initial population exceeds capacity`);let o=a==null?null:n(a.format);if(i?.kind!==`initial-conditions`||typeof i.reference!=`string`||!i.reference.trim())throw TypeError(`explicit initial-condition provenance is required`);let s=t*96,c=Math.min(e.limits?.maxBufferSize??1/0,e.limits?.maxStorageBufferBindingSize??1/0);if(s>c)throw RangeError(`aerosol capacity exceeds device buffer limits`);if(o&&S(o,t).byteLength>c)throw RangeError(`Exact aerosol quantities exceed device buffer limits`);let l=o?Array(t).fill(0):null,u=new ArrayBuffer(s),d=new Float32Array(u),f=new Uint32Array(u),p=new Set,m=new Set,h=new Set,y=0n;for(let e of r){let n=U(e.slot,`parcel slot`,t-1);if(p.has(n))throw TypeError(`duplicate initial parcel slot`);p.add(n);let r=W(e.parcelId,`parcel ID`);if(m.has(r))throw TypeError(`duplicate initial parcel ID`);m.add(r);let i=W(e.physicalMultiplicity,`physical droplet multiplicity`);if(y+=i,y>ve)throw RangeError(`physical population sum overflows u64`);let a=W(e.nucleusPopulationId,`nucleus population ID`);if(h.add(a),e.sourceLineageIndex!==4294967295||e.sourceTopologyEpoch!==0)throw TypeError(`initial aerosol mass requires explicit non-carrier origin and epoch zero`);let s=U(e.materialId,`material ID`,16777215);if(!s||e.phaseId!==1&&e.phaseId!==2)throw RangeError(`initial aerosol requires material identity and condensed phase`);let c=n*24,u=Object.getOwnPropertyDescriptor(e,`massKg`);if(o&&(!u||!Object.hasOwn(u,`value`)))throw TypeError(`Exact aerosol initial mass must be explicit own data`);let g=o?u.value:e.massKg;l&&(l[n]=g),d.set([...be(e.positionM,`position`),G(g,`mass`,!0),...be(e.velocityMPerS,`velocity`),G(e.specificInternalEnergyJPerKg,`specific internal energy`),G(e.temperatureK,`temperature`,!0),G(e.condensedDensityKgM3,`condensed density`,!0),0,0],c),f[c+12]=s,f[c+13]=e.phaseId,K(f,c+14,i),K(f,c+16,r),f[c+18]=4294967295,K(f,c+20,a),f[c+22]=1,f[c+23]=1}let b=o?x({format:o,capacity:t,massesKg:l,parcelWords:f}):null;if(b&&b.layout.byteLength>c)throw RangeError(`Exact aerosol quantities exceed device buffer limits`);let C=[],w=[],T=Se(Math.ceil(t/64),e),E=!1;try{let n=q(e,C,`ulg-aerosol-initial-population`,s,140),a=q(e,w,`ulg-aerosol-initial-params`,16,72),c=b?q(e,C,`ulg-aerosol-initial-exact-quantities`,b.layout.byteLength,140):null,l=b?Object.freeze({format:o,quantityBuffer:c,quantityLayout:b.layout}):null;E=!0,e.queue.writeBuffer(n,0,u),e.queue.writeBuffer(a,0,new Uint32Array([0,t,1,0])),b&&e.queue.writeBuffer(c,0,b.words);let d=_(e,{cacheKey:`ulg-aerosol-initialize.v0`,label:`ulg-aerosol-initialize`,code:ce,entryPoint:`initialize_aerosol`,bindings:[v(0,`storage`),v(1,`uniform`)]}),f=g(e,{layout:d.bindGroupLayout,entries:[{binding:0,resource:{buffer:n}},{binding:1,resource:{buffer:a}}]}),p=e.createCommandEncoder(),x=p.beginComputePass();x.setPipeline(d.pipeline),x.setBindGroup(0,f),x.dispatchWorkgroups(T.x,T.y),x.end();let S=p.finish();E=!0,e.queue.submit([S]);let D={device:e,buffer:n,resources:C,capacity:t,generation:0,exactQuantities:l,population:y,ids:m,nucleusIds:h,extractionPending:null,successorAdopted:!1,releaseRequested:!1,retirementScheduled:!1,borrows:0,lost:!1,quarantined:!1};X(e,()=>J(w),()=>{D.quarantined=!0});let O=Object.freeze({schema:oe,status:`initial-aerosol-population-submitted`,familyId:ye++,capacity:t,generation:0,initialParcelCount:r.length,exactMassFormat:o,provenance:Object.freeze({kind:i.kind,reference:i.reference.trim()}),massSource:`independent-explicit-initial-conditions-not-carrier-transfer`,energyScope:H,fullPhysicsValidation:!1});return z.set(O,D),e.lost?.then?.(()=>{D.lost=!0,D.releaseRequested=!0,Z(D)}),O}catch(t){let n=()=>{J(C),J(w)};throw E?X(e,n):n(),t}}function je(e){let t=z.get(e);if(!t)throw TypeError(`Aerosol retirement requires the exact family owner`);return t.releaseRequested?!1:(t.releaseRequested=!0,Z(t),!0)}function Me({device:e,sourceLineage:t,sourceStateBuffer:n,sourceThermoBuffer:r,sourceMechanicsBuffer:i}){let{transaction:a,generation:o,sphParticleUpload:s,mlsMpmParticleUpload:c}=t||{},l=U(s?.particleCount,`extraction carrier count`,16777215),u=s?.phaseCarrierPlan,d=T(u,l);if(!d.accepted||c?.particleCount!==l)throw TypeError(`Condensate extraction requires the exact four-lane source plan`);let f=U(o?.execution?.topologyEpoch,`source topology epoch`),p=s.thermoBuffer,m=s.identityBuffer,h=s.identityRevision,g=()=>{if(!a||!o||o.releaseScheduled===!0||o.execution?.released===!0||[`aborted`,`released`,`release-scheduled`,`release-blocked`].includes(a.state)||!C(a,{generation:o,sphParticleUpload:s,mlsMpmParticleUpload:c})||s.particleCount!==l||c.particleCount!==l||s.thermoBuffer!==p||s.phaseCarrierPlan!==u||!T(u,l).accepted)throw TypeError(`Condensate extraction requires the exact live SS source transaction`);for(let e of[`storageGeneration`,`physicsTick`,`physicsSubstep`,`positionEpoch`,`topologyEpoch`,`chartEpoch`,`levelEpoch`,`supportEpoch`]){let t=a.epochIdentity?.[e];if(!Number.isSafeInteger(t)||o.execution?.[e]!==t||s[e]!==t||c[e]!==t)throw TypeError(`Condensate extraction source epochs no longer match`)}if(o.execution.topologyEpoch!==f)throw TypeError(`Condensate extraction source topology changed`);for(let[t,a,o]of[[n,32,`extraction state`],[r,48,`extraction thermo`],[i,128,`extraction mechanics`]])if($e(t,l*a,e,o),!(t.usage&4))throw TypeError(`${o} requires immutable candidate copy support`);$e(p,l*48,e,`transaction-owned prior thermo`)};return g(),{count:l,plan:d,topologyEpoch:f,priorThermo:p,transaction:a,generation:o,opticalIdentityBuffer:m,opticalIdentityRevision:h,sphParticleUpload:s,mlsMpmParticleUpload:c,validate:g}}function Ne({source:e,declarations:t,provenance:n,targetCapacity:r}){if(n?.kind!==`already-activated-condensate-population`||typeof n.reference!=`string`||!n.reference.trim())throw TypeError(`Extraction needs an explicit already-activated physical population reference, not a nucleation claim`);if(!Array.isArray(t)||t.length===0)throw TypeError(`Extraction requires a nonempty explicit physical population`);let i=U(r??e.capacity+t.length,`target aerosol capacity`,16777215);if(i<e.capacity+t.length)throw RangeError(`Insufficient distinct aerosol successor capacity`);let a=new Set(e.ids),o=new Set(e.nucleusIds),s=new Set,c=new Uint32Array(t.length*8),l=e.population;return t.forEach((t,n)=>{let r=U(t.lineageIndex,`condensate source lineage`,e.lineageCapacity-1);if(s.has(r))throw TypeError(`Duplicate condensate donor lineage`);s.add(r);let i=W(t.parcelId,`condensate parcel ID`),u=W(t.nucleusPopulationId,`condensate nucleus population ID`);if(a.has(i)||o.has(u))throw TypeError(`Replayed parcel or physical population ID`);a.add(i),o.add(u);let d=W(t.physicalMultiplicity,`condensate physical multiplicity`);if(l+=d,l>ve)throw RangeError(`Condensate physical population overflows u64`);let f=n*8;c[f]=r,c[f+1]=e.capacity+n,K(c,f+2,d),K(c,f+4,i),K(c,f+6,u)}),{capacity:i,ids:a,nucleusIds:o,population:l,rows:c,lineages:Object.freeze([...s]),provenance:Object.freeze({kind:n.kind,reference:n.reference.trim()})}}async function Pe({device:e,sourceFamily:t,sourceRead:n=null,expectedGeneration:r,sourceLineage:i,sourceStateBuffer:a,sourceThermoBuffer:o,sourceMechanicsBuffer:s,thermalMaterialTable:c,mechanicsMaterialTable:l,declarations:u,provenance:f,targetCapacity:p,absolutePressureAuthority:m=!1}={}){if(d({sourceStateBuffer:a,sourceThermoBuffer:o},`Condensate extraction`),xe(e),n!=null&&!$(n,{device:e,family:t,expectedGeneration:r}))throw TypeError(`Condensate extraction requires an exact live source read`);let h=n==null?Q(t,e):B.get(n).source;if(h.exactQuantities)throw TypeError(`Exact aerosol quantities require the conservative exact extraction writer`);if(r!==h.generation||h.generation===4294967295||h.extractionPending||h.successorAdopted)throw TypeError(`Aerosol extraction source generation is stale, pending or already adopted`);let y=Me({device:e,sourceLineage:i,sourceStateBuffer:a,sourceThermoBuffer:o,sourceMechanicsBuffer:s}),b=_e.get(y.generation)||{pending:null,adopted:!1};if(b.pending||b.adopted)throw TypeError(`Condensate carrier source generation is pending or already consumed`);if(!(c?.segments instanceof Float32Array)||c.segments.length%12||!(c?.records instanceof Float32Array)||c.records.length%8||l?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`||!(l.records instanceof Float32Array))throw TypeError(`Condensate extraction requires complete packed physical closure tables`);let x=Ne({source:{...h,lineageCapacity:y.plan.lineageCapacity},declarations:u,provenance:f,targetCapacity:p}),S=u.length,C=w(c,l),T=new Uint32Array([1095063600,0,0,0,S,y.count,h.capacity,x.capacity,h.generation,h.generation+1,y.topologyEpoch,0,0,0,0,0]),E=new Uint32Array(24);E.set([y.count,y.plan.lineageCapacity,S,h.capacity,x.capacity,h.generation,h.generation+1,y.topologyEpoch,C.thermalSegmentCount,C.mechanicsRecordCount,C.thermalOffsetVec4,C.mechanicsOffsetVec4,C.materialRecordCount,C.materialRecordOffsetVec4,+(m===!0)]),new Float32Array(E.buffer).set([1e-7,2e-4,1e-20,0],16);let D=Se(Math.ceil(S/64),e),O=[],k=[],A={},j=null,ee=()=>{if(j==null)return Q(t,e);if(!$(j,{device:e,family:t,expectedGeneration:r}))throw TypeError(`Condensate extraction lost its exact retained source read`);return h},M=!1,N=!0,P=null;b.pending=A,_e.set(y.generation,b),h.extractionPending=A,h.borrows++;let te=()=>{N&&(N=!1,h.extractionPending===A&&(h.extractionPending=null),b.pending===A&&(b.pending=null),j==null?(h.borrows--,Z(h)):Qe(j))},F=()=>{let t=()=>{J(O),J(k),te()};M?X(e,t,()=>{h.quarantined=!0}):t()};try{n!=null&&(j=Ye(n,{device:e,family:t,expectedGeneration:r}),h.borrows--);let i=q(e,O,`ulg-aerosol-extraction-residual-state`,y.count*32,140),c=q(e,O,`ulg-aerosol-extraction-residual-thermo`,y.count*48,140),l=q(e,O,`ulg-aerosol-extraction-residual-mechanics`,y.count*128,140),u=q(e,O,`ulg-aerosol-extraction-successor-parcels`,x.capacity*96,140),d=q(e,k,`ulg-aerosol-extraction-proposals`,64+S*320,140),f=q(e,k,`ulg-aerosol-extraction-params`,96,72),p=q(e,k,`ulg-aerosol-extraction-closure`,Math.max(16,C.values.byteLength),136),m=q(e,k,`ulg-aerosol-extraction-declarations`,x.rows.byteLength,136),w=q(e,k,`ulg-aerosol-extraction-verdict`,64,9);e.queue.writeBuffer(d,0,T),e.queue.writeBuffer(f,0,E),C.values.byteLength&&e.queue.writeBuffer(p,0,C.values),e.queue.writeBuffer(m,0,x.rows);let N=(t,n,r,i)=>{let a=_(e,{cacheKey:`ulg-aerosol-${n}.v0`,label:`ulg-aerosol-${n}`,code:t,entryPoint:n,bindings:r.map((e,t)=>v(t,e))});return{info:a,group:g(e,{layout:a.bindGroupLayout,entries:i.map((e,t)=>({binding:t,resource:{buffer:e}}))})}},ne=N(fe,`propose_condensate`,[`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`uniform`],[a,o,s,y.priorThermo,p,m,d,f]),re=N(`
struct CondensateParams {
  particle_count: u32,
  lineage_capacity: u32,
  request_count: u32,
  source_capacity: u32,
  target_capacity: u32,
  source_generation: u32,
  target_generation: u32,
  topology_epoch: u32,
  thermal_segment_count: u32,
  mechanics_record_count: u32,
  thermal_offset_vec4: u32,
  mechanics_offset_vec4: u32,
  material_record_count: u32,
  material_record_offset_vec4: u32,
  absolute_pressure_authority: u32,
  reserved0: u32,
  fraction_validation_epsilon: f32,
  relative_tolerance: f32,
  mass_epsilon: f32,
  fraction_activation_epsilon: f32,
  reserved1: u32,
  reserved2: u32,
  reserved3: u32,
  reserved4: u32,
};
const EXTRACTION_MAGIC: u32 = 0x41455830u;
const EXTRACTION_VERSION: u32 = 0u;
const ERROR_LAYOUT: u32 = 1u;
const ERROR_REQUEST: u32 = 2u;
const ERROR_SOURCE: u32 = 4u;
const ERROR_PRIOR: u32 = 8u;
const ERROR_CLOSURE: u32 = 16u;
const ERROR_PHASE: u32 = 32u;
const ERROR_ENERGY: u32 = 64u;
const ERROR_MECHANICS: u32 = 128u;
const ERROR_NUMERIC: u32 = 256u;
const INVALID_INDEX: u32 = 0xffffffffu;

fn ce_finite(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823466e+38;
}
fn ce_positive(value: f32) -> bool {
  return ce_finite(value) && value > 0.0;
}
fn ce_nonnegative(value: f32) -> bool {
  return ce_finite(value) && value >= 0.0;
}
fn ce_index(value: f32) -> bool {
  return ce_nonnegative(value) && value <= 16777215.0 && floor(value) == value;
}
fn ce_near(a: f32, b: f32) -> bool {
  return ce_finite(a) && ce_finite(b)
    && abs(a - b) <= params.relative_tolerance * max(1.0, max(abs(a), abs(b)));
}
// Strictly relative for positive physical scales: a 2e-4 absolute volume
// tolerance would silently accept unrelated micrometre-scale rest volumes.
fn ce_relative(a: f32, b: f32) -> bool {
  return ce_positive(a) && ce_positive(b)
    && abs(a - b) <= params.relative_tolerance * max(abs(a), abs(b));
}
fn ce_range(offset: u32, count: u32, stride: u32, length: u32) -> bool {
  return offset <= length && count <= (length - offset) / stride;
}
fn ce_params_valid() -> bool {
  return params.particle_count > 0u && params.particle_count % 4u == 0u
    && params.lineage_capacity == params.particle_count / 4u
    && params.request_count > 0u && params.request_count <= params.lineage_capacity
    && params.target_capacity >= params.source_capacity
    && params.request_count <= params.target_capacity - params.source_capacity
    && params.source_generation < 0xffffffffu
    && params.target_generation == params.source_generation + 1u
    && params.absolute_pressure_authority == 1u
    && params.reserved0 == 0u && params.reserved1 == 0u
    && params.reserved2 == 0u && params.reserved3 == 0u && params.reserved4 == 0u
    && params.fraction_validation_epsilon == 1e-7
    && params.relative_tolerance == 2e-4
    && params.mass_epsilon == 1e-20
    && params.fraction_activation_epsilon == 0.0;
}
fn ce_header_valid() -> bool {
  return arrayLength(&scratch) >= 16u && ce_params_valid()
    && params.request_count <= (arrayLength(&scratch) - 16u) / 80u
    && atomicLoad(&scratch[0u]) == EXTRACTION_MAGIC
    && atomicLoad(&scratch[1u]) == EXTRACTION_VERSION
    && atomicLoad(&scratch[4u]) == params.request_count
    && atomicLoad(&scratch[5u]) == params.particle_count
    && atomicLoad(&scratch[6u]) == params.source_capacity
    && atomicLoad(&scratch[7u]) == params.target_capacity
    && atomicLoad(&scratch[8u]) == params.source_generation
    && atomicLoad(&scratch[9u]) == params.target_generation
    && atomicLoad(&scratch[10u]) == params.topology_epoch
    && atomicLoad(&scratch[12u]) == 0u && atomicLoad(&scratch[13u]) == 0u
    && atomicLoad(&scratch[14u]) == 0u && atomicLoad(&scratch[15u]) == 0u;
}
fn ce_fail(bits: u32) {
  if (arrayLength(&scratch) >= 16u) { atomicOr(&scratch[2u], bits); }
}

@group(0) @binding(0) var<storage, read_write> scratch: array<atomic<u32>>;
@group(0) @binding(1) var<storage, read_write> residual_state: array<u32>;
@group(0) @binding(2) var<storage, read_write> residual_thermo: array<u32>;
@group(0) @binding(3) var<storage, read_write> residual_mechanics: array<u32>;
@group(0) @binding(4) var<storage, read_write> successor_parcels: array<u32>;
@group(0) @binding(5) var<uniform> params: CondensateParams;

@compute @workgroup_size(64)
fn apply_condensate(
  @builtin(global_invocation_id) id: vec3<u32>,
  @builtin(num_workgroups) groups: vec3<u32>
) {
  let index = id.x + groups.x * 64u * (id.y + groups.y * id.z);
  if (index >= params.request_count) { return; }
  // These checks are batch-uniform. No validation failure may arise after some
  // invocations have begun writing a candidate. Proposal is a prior dispatch;
  // readyCount is published only after each complete per-request row is saved.
  if (!ce_header_valid()
      || params.particle_count > arrayLength(&residual_state) / 8u
      || params.particle_count > arrayLength(&residual_thermo) / 12u
      || params.particle_count > arrayLength(&residual_mechanics) / 32u
      || params.target_capacity > arrayLength(&successor_parcels) / 24u) { ce_fail(ERROR_LAYOUT); return; }
  if (atomicLoad(&scratch[2u]) != 0u || atomicLoad(&scratch[3u]) != params.request_count) { return; }
  let row = 16u + index * 80u;
  let donor = atomicLoad(&scratch[row + 76u]);
  let parcel = atomicLoad(&scratch[row + 77u]);
  // Private proposal scratch is never exposed as a mutable caller resource.
  // One unique request owns each donor and appended parcel destination.
  for (var word = 0u; word < 8u; word = word + 1u) {
    residual_state[donor * 8u + word] = atomicLoad(&scratch[row + word]);
  }
  for (var word = 0u; word < 12u; word = word + 1u) {
    residual_thermo[donor * 12u + word] = atomicLoad(&scratch[row + 8u + word]);
  }
  for (var word = 0u; word < 32u; word = word + 1u) {
    residual_mechanics[donor * 32u + word] = atomicLoad(&scratch[row + 20u + word]);
  }
  for (var word = 0u; word < 24u; word = word + 1u) {
    successor_parcels[parcel * 24u + word] = atomicLoad(&scratch[row + 52u + word]);
  }
  // Never use this changing counter as a per-invocation gate in this dispatch.
  atomicAdd(&scratch[11u], 1u);
}
`,`apply_condensate`,[`storage`,`storage`,`storage`,`storage`,`storage`,`uniform`],[d,i,c,l,u,f]),I=e.createCommandEncoder();[[a,i,32],[o,c,48],[s,l,128]].forEach(([e,t,n])=>I.copyBufferToBuffer(e,0,t,0,y.count*n)),I.copyBufferToBuffer(h.buffer,0,u,0,h.capacity*96);for(let{info:e,group:t}of[ne,re]){let n=I.beginComputePass();n.setPipeline(e.pipeline),n.setBindGroup(0,t),n.dispatchWorkgroups(D.x,D.y),n.end()}I.copyBufferToBuffer(d,0,w,0,64);let ie=I.finish();y.validate(),M=!0,e.queue.submit([ie]),await w.mapAsync(1),P=w;let L=new Uint32Array(w.getMappedRange()).slice();if(w.unmap(),P=null,y.validate(),ee(),L.length!==16||L[2]!==0||L[3]!==S||L[11]!==S||[...T].some((e,t)=>![2,3,11].includes(t)&&L[t]!==e))throw Error(`Condensate extraction rejected GPU candidate (errors=${L[2]}, ready=${L[3]}, applied=${L[11]})`);let ae=Object.freeze({schema:`peercompute.ulg.sph-aerosol-condensate-candidate.v0`,status:`condensate-candidate-ready-not-resident-adopted`,generation:h.generation+1,sourceFamilyId:t.familyId,requestCount:S,readbackBytes:64,readbackCount:1,dispatchCount:2,energyScope:H,fullPhysicsValidation:!1}),oe={device:e,source:h,sourceFamily:t,context:y,sourceClaim:b,reservation:A,outputs:O,temporaries:k,declaration:x,state:i,thermo:c,mechanics:l,parcels:u,receipt:L,dropSource:te,dispose:F,sourceStateBuffer:a,sourceThermoBuffer:o,sourceMechanicsBuffer:s,validateSource:ee,transition:null,transitionPreparing:!1,disposition:`prepared`};return me.set(ae,oe),Y(e,oe,Te),X(e,()=>J(k),()=>{h.quarantined=!0}),ae}catch(e){throw P&&P.unmap(),F(),e}}function Fe(e){let t=me.get(e);if(!t)throw TypeError(`Condensate discard requires the exact candidate`);return t.disposition===`prepared`?t.transition==null?(t.disposition=`discarded`,t.dispose(),!0):We(t.transition):!1}function Ie(e){let t=me.get(e);if(!t||t.disposition!==`prepared`||t.transition!=null||t.transitionPreparing)throw TypeError(`Condensate adoption requires the exact unconsumed candidate, not an outer-reserved transition`);let{device:n,source:r,declaration:i,context:a}=t;if(a.validate(),t.validateSource(),r.successorAdopted||r.extractionPending!==t.reservation||t.sourceClaim.adopted||t.sourceClaim.pending!==t.reservation)throw TypeError(`Condensate successor source was already adopted or invalidated`);let o=Object.freeze({schema:oe,status:`paired-condensate-inventory-adopted-not-spatially-admitted`,familyId:ye++,capacity:i.capacity,generation:r.generation+1,provenance:i.provenance,massSource:`paired-pre-transfer-carrier-debit`,energyScope:H,fullPhysicsValidation:!1}),s={device:n,buffer:t.parcels,resources:[t.parcels],capacity:i.capacity,generation:o.generation,population:i.population,ids:i.ids,nucleusIds:i.nucleusIds,extractionPending:null,successorAdopted:!1,releaseRequested:!1,retirementScheduled:!1,borrows:0,lost:!1,quarantined:!1};z.set(o,s),Y(n,s,Ee);let c=Object.freeze({schema:`peercompute.ulg.sph-condensate-residual-aerosol-pair.v0`,status:`isolated-paired-inventory-ready-not-ss-successor`,particleCount:a.count,stateBuffer:t.state,thermoBuffer:t.thermo,mechanicsBuffer:t.mechanics,aerosolFamily:o,sourceAerosolFamily:t.sourceFamily,sourceTopologyEpoch:a.topologyEpoch,energyScope:H,gasVolumeAuthority:!1,opticalAuthority:!1,fullPhysicsValidation:!1}),l={device:n,family:o,resources:[t.state,t.thermo,t.mechanics],released:!1};return he.set(c,l),Y(n,l,De),t.disposition=`adopted`,r.successorAdopted=!0,t.sourceClaim.adopted=!0,t.outputs.length=0,t.dropSource(),c}function Le(e){let t=he.get(e);if(!t)throw TypeError(`Condensate pair retirement requires the exact owner`);return t.released?!1:(t.released=!0,je(t.family),X(t.device,()=>J(t.resources),()=>{let e=z.get(t.family);e&&(e.quarantined=!0)}),!0)}function Re(e){if(!e||e.disposition!==`prepared`)throw TypeError(`Condensate transition requires the exact pending candidate`);if(e.context.validate(),e.validateSource(),e.source.successorAdopted||e.source.extractionPending!==e.reservation||e.sourceClaim.adopted||e.sourceClaim.pending!==e.reservation||M(e.context.sphParticleUpload)!==e.sourceFamily)throw TypeError(`Condensate transition requires the unconsumed transaction-owned aerosol source`)}function ze(e,{device:t,transaction:n,generation:r,sphParticleUpload:i,mlsMpmParticleUpload:a,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c}={}){let l=me.get(e);Re(l);let{context:u,source:d,declaration:f}=l;if(l.transition!=null||l.transitionPreparing||t!==l.device||n!==u.transaction||r!==u.generation||i!==u.sphParticleUpload||a!==u.mlsMpmParticleUpload||o!==l.sourceStateBuffer||s!==l.sourceThermoBuffer||c!==l.sourceMechanicsBuffer)throw TypeError(`Condensate transition must reserve the exact original source tuple once`);return Ve(l)}async function Be({device:e,producerRead:t}={}){let{forkSphSpatialVaporAerosolProducerRead:n,resolveSphSpatialVaporAerosolProducerRead:r,releaseSphSpatialVaporAerosolProducerRead:i}=await import(`./ulgRuntime.worker-D1sO3FnU.js`).then(e=>e.X),a=n(t,{device:e}),o=null,c=null,l=null,u=null,d=!1,f=!1,p,m=[],h=new Promise(e=>{p=e}),g=()=>{f||(f=!0,u&&c.extractionPending===u&&(c.extractionPending=null),u&&l.pending===u&&(l.pending=null),o&&Qe(o),i(a),p(!0))},_=()=>{let t=()=>{J(m),g()};d?X(e,t,()=>{c.quarantined=!0}):t()};try{let t=r(a,{device:e}),n=t.sourcePacket,i=n.aerosolFamily;o=Ye(n.aerosolRead,{device:e,family:i,expectedGeneration:n.aerosolRead?.generation}),c=B.get(o).source;let{sourceTransaction:f,sourceGeneration:p,originalSphParticleUpload:v,originalMlsMpmParticleUpload:y}=n,b=()=>{if(!$(o,{device:e,family:i,expectedGeneration:c.generation}))throw TypeError(`Exact vapor transition lost its original aerosol read`)},x={transaction:f,generation:p,sphParticleUpload:v,mlsMpmParticleUpload:y,count:t.particleCount,topologyEpoch:n.epochIdentity.topologyEpoch,validate(){if(r(a,{device:e})!==t||p.releaseScheduled===!0||p.execution?.released===!0||[`aborted`,`released`,`release-scheduled`,`release-blocked`].includes(f.state)||!C(f,{generation:p,sphParticleUpload:v,mlsMpmParticleUpload:y})||M(v)!==i)throw TypeError(`Exact vapor transition requires the original current closure transaction`);b()}};if(x.validate(),!c.exactQuantities||c.exactQuantities.format!==t.format||t.endpoints.aerosolLayout!==c.exactQuantities.quantityLayout||t.endpoints.aerosolBuffer.size!==c.exactQuantities.quantityBuffer.size||t.parcelBuffer.size!==c.buffer.size||c.generation===4294967295||c.extractionPending||c.successorAdopted)throw TypeError(`Exact vapor transition requires the complete unused original population`);if(l=_e.get(p)??{pending:null,adopted:!1},l.pending||l.adopted)throw TypeError(`Aerosol source generation already reserved or consumed`);u={},l.pending=u,c.extractionPending=u,_e.set(p,l);let S=q(e,m,`ulg-aerosol-vapor-successor`,c.buffer.size,140),w=q(e,m,`ulg-aerosol-vapor-successor-quantities`,c.exactQuantities.quantityBuffer.size,140);s(t.sourceParticleRead,[S,w]),x.validate();let T=e.createCommandEncoder({label:`ulg-aerosol-vapor-successor`});T.copyBufferToBuffer(t.parcelBuffer,0,S,0,S.size),T.copyBufferToBuffer(t.endpoints.aerosolBuffer,0,w,0,w.size),d=!0,e.queue.submit([T.finish()]),x.validate();let E={device:e,source:c,sourceFamily:i,context:x,sourceClaim:l,reservation:u,outputs:m,kind:`vapor-exchange`,producer:t,state:t.stateBuffer,thermo:t.thermoBuffer,mechanics:t.mechanicsBuffer,parcels:S,disposition:`prepared`,transition:null,massSource:`paired-current-vapor-aerosol-exchange`,energyScope:`stored-internal-plus-translational-kinetic-plus-linear-surface`,declaration:{capacity:c.capacity,population:c.population,ids:c.ids,nucleusIds:c.nucleusIds,provenance:i.provenance},exactQuantities:Object.freeze({format:t.format,quantityBuffer:w,quantityLayout:t.endpoints.aerosolLayout}),validateSource:b,dropSource:g,dispose:_,cleanupCompletion:h};return Y(e,E,Oe),Ve(E)}catch(e){throw _(),Object.defineProperty(e,"exactVaporTransitionCleanupCompletion",{value:h,configurable:!0}),e}}function Ve(e){Re(e);let{device:t,context:n,source:r,declaration:i}=e,a=e.energyScope??H,o=Object.freeze({schema:oe,status:`outer-condensate-inventory-descriptor`,familyId:ye++,capacity:i.capacity,generation:r.generation+1,provenance:i.provenance,massSource:e.massSource??`paired-pre-transfer-carrier-debit`,exactMassFormat:e.exactQuantities?.format??null,energyScope:a,fullPhysicsValidation:!1}),s={device:t,buffer:e.parcels,resources:[],capacity:i.capacity,generation:o.generation,population:i.population,ids:i.ids,exactQuantities:e.exactQuantities??null,nucleusIds:i.nucleusIds,extractionPending:null,successorAdopted:!1,releaseRequested:!1,retirementScheduled:!1,borrows:0,lost:!1,quarantined:!1},c={record:e,child:s,family:o,read:null,transition:null,disposition:`pending`,finalizing:!1,parcelResources:[e.parcels,e.exactQuantities?.quantityBuffer].filter(Boolean),residualResources:e.kind===`vapor-exchange`?[]:[e.state,e.thermo,e.mechanics],residualsRetired:!1};e.transitionPreparing=!0;try{Y(t,c,ke),c.read=Xe(s,o),Re(e);let r=Object.freeze({schema:`peercompute.ulg.sph-aerosol-condensate-transition.v0`,status:`paired-condensate-outer-publication-reservation`,particleCount:n.count,stateBuffer:e.state,thermoBuffer:e.thermo,mechanicsBuffer:e.mechanics,aerosolFamily:o,sourceAerosolFamily:e.sourceFamily,sourceTopologyEpoch:n.topologyEpoch,energyScope:a,...e.cleanupCompletion?{cleanupCompletion:e.cleanupCompletion}:{},gasVolumeAuthority:!1,opticalAuthority:!1,fullPhysicsValidation:!1});return c.transition=r,V.set(r,c),e.kind!==`vapor-exchange`&&(ge.set(e.state,r),ge.set(e.thermo,r)),e.transition=r,r}catch(e){throw c.read!=null&&Ze(B.get(c.read)),e}finally{e.transitionPreparing=!1}}function He(e,t={}){try{let{device:n,transaction:r,generation:i,sourceFamily:a,nextFamily:o}=t??{},s=V.get(e);return!s||s.transition!==e||s.disposition!==`pending`||s.child.lost||s.child.quarantined||s.record.transition!==e||s.record.device!==n||s.record.context.transaction!==r||s.record.context.generation!==i||s.record.sourceFamily!==a||s.family!==o?!1:(Re(s.record),!0)}catch{return!1}}function Ue(e,{device:t,phaseCarrierPlan:n,particleLineage:r,postReactionStateBuffer:i,postReactionThermoBuffer:a,preTransferStateBuffer:o,preTransferThermoBuffer:s}={}){let c=ge.get(o),l=ge.get(s);if(e==null&&c==null&&l==null)return null;let u=V.get(e);if(!u||u.disposition!==`pending`||u.transition!==e||u.child.lost||u.child.quarantined||c!==e||l!==e)throw TypeError(`Condensate optical exclusion requires the exact pending transition, not an omitted or copied token`);let{record:d}=u;Re(d);let{context:f}=d;if(t!==d.device||n!==f.sphParticleUpload.phaseCarrierPlan||r?.particleCount!==f.count||r?.topologyEpoch!==f.topologyEpoch||typeof f.opticalIdentityRevision!=`string`||f.opticalIdentityRevision.length===0||f.sphParticleUpload.identityBuffer!==f.opticalIdentityBuffer||f.sphParticleUpload.identityRevision!==f.opticalIdentityRevision||r?.identityBuffer!==f.opticalIdentityBuffer||r?.identityRevision!==f.opticalIdentityRevision||i!==d.sourceStateBuffer||a!==d.sourceThermoBuffer||o!==d.state||s!==d.thermo)throw TypeError(`Condensate optical exclusion requires exact source, residual and particle lineage identities`);return d.declaration.lineages}function We(e){let t=V.get(e);if(!t)throw TypeError(`Condensate transition retirement requires the exact reservation`);return t.disposition===`pending`?(t.disposition=`discarded`,t.record.disposition=`discarded`,Ze(B.get(t.read)),t.record.dispose(),!0):!1}function Ge(e){if(!(e.residualsRetired||e.disposition!==`published`)){e.residualsRetired=!0;try{J(e.residualResources)}finally{e.record.dropSource()}}}function Ke(e,t={}){let n=null;try{let r=V.get(e);if(!r||r.finalizing)return null;r.finalizing=!0,n=r;let{plan:i,commitReceipt:a}=t??{},{record:s,family:c,child:l}=r,u={device:s.device,transaction:s.context.transaction,generation:s.context.generation,sourceFamily:s.sourceFamily,nextFamily:c};if(!He(e,u)||!o({plan:i,transition:e,commitReceipt:a}))return null;let d=()=>{l.quarantined=!0,s.source.quarantined=!0};try{Promise.resolve(s.device.queue.onSubmittedWorkDone()).then(()=>Ge(r),d)}catch{return d(),null}return!He(e,u)||!o({plan:i,transition:e,commitReceipt:a})?null:(l.resources=r.parcelResources,z.set(c,l),r.disposition=`published`,s.disposition=`published`,s.source.successorAdopted=!0,s.sourceClaim.adopted=!0,s.outputs.length=0,r.read)}catch{return null}finally{n&&(n.finalizing=!1)}}function Q(e,t){let n=z.get(e);if(!n||n.device!==t||n.releaseRequested||n.lost||n.quarantined)throw TypeError(`Aerosol budget requires an exact live same-device family`);return n}function qe(e,t){try{return Q(e,t),!0}catch{return!1}}function Je({family:e,device:t,expectedGeneration:n}={}){let r=Q(e,t);if(n!==r.generation)throw TypeError(`Aerosol read generation mismatch`);return Xe(r,e)}function Ye(e,t={}){if(!$(e,t))throw TypeError(`Aerosol read fork requires the exact live parent capability`);return Xe(B.get(e).source,e.family)}function Xe(e,t){let n=Object.freeze({family:t,buffer:e.buffer,capacity:e.capacity,familyId:t.familyId,generation:e.generation,exactQuantities:e.exactQuantities??null}),r={source:e,read:n,released:!1,drained:!1};B.set(n,r),e.borrows++;try{if(!Y(e.device,r,Ze))throw TypeError(`Aerosol parcel read requires a WebGPU device with a lost promise`)}catch(t){throw B.delete(n),r.drained||(r.drained=!0,e.borrows--),t}return n}function Ze(e){e.drained||(e.drained=!0,e.released=!0,e.source.borrows--,Z(e.source))}function $(e,{family:t,device:n,expectedGeneration:r}={}){let i=B.get(e);return!!(i&&i.read===e&&!i.released&&!i.source.lost&&!i.source.quarantined&&i.source.device===n&&e.family===t&&e.generation===r&&e.buffer===i.source.buffer&&e.exactQuantities===(i.source.exactQuantities??null)&&z.get(t)===i.source)}function Qe(e){let t=B.get(e);if(!t)throw TypeError(`Aerosol read retirement requires the exact capability`);return t.released?!1:(t.released=!0,t.source.lost?Ze(t):X(t.source.device,()=>Ze(t),()=>{t.source.quarantined=!0}),!0)}function $e(e,t,n,r){if(!e||!Number.isSafeInteger(e.size)||e.size<Math.max(16,t)||(e.usage&128)!=128||!b(e,n))throw TypeError(`${r} requires a sufficiently sized same-device storage buffer`)}function et(e,t,n,r){let i=new Uint32Array(e.buffer,e.byteOffset+t*4,40);if(i[34]!==0||i[35]!==1095320112||i[36]!==0||i[37]!==n.capacity||i[38]!==r||i[39]!==n.generation)throw Error(`Invalid combined aerosol budget authority (error bits ${i[34]})`);let a=e.subarray(t,t+40);for(let e=0;e<=29;e++)if(!Number.isFinite(a[e]))throw Error(`Nonfinite combined aerosol budget`);return Object.freeze({massKg:a[0],phaseMassKg:Object.freeze({solid:a[1],liquid:a[2],gas:a[3],plasma:a[4]}),momentumKgMPerS:Object.freeze([...a.slice(5,8)]),internalEnergyJ:a[8],translationalKineticEnergyJ:a[9],internalPlusTranslationalKineticEnergyJ:a[10],aerosolMassKg:a[11],firstMomentKgM:Object.freeze([...a.slice(12,15)]),temperatureMassKgK:a[15],positionMinM:Object.freeze([...a.slice(16,19)]),positionMaxM:Object.freeze([...a.slice(19,22)]),minTemperatureK:a[22],maxTemperatureK:a[23],maxSpeedMPerS:a[24],aerosolCondensedVolumeM3:a[25],aerosolGeometricCrossSectionM2:a[26],minDropletRadiusM:a[27],maxDropletRadiusM:a[28],carrierCount:i[30],parcelCount:i[31],physicalMultiplicity:(BigInt(i[33])<<32n|BigInt(i[32])).toString(),familyId:n.familyId,generation:n.generation})}function tt({device:e,sourceFamily:t,terminalFamily:n,sourceStateBuffer:r,sourceThermoBuffer:i,terminalStateBuffer:a,terminalThermoBuffer:o,particleCount:s}={}){xe(e),U(s,`carrier count`,16777215);let c=Q(t,e),l=Q(n,e);for(let[t,n,c]of[[r,32,`source state`],[i,48,`source thermo`],[a,32,`terminal state`],[o,48,`terminal thermo`]])$e(t,s*n,e,c);let u=[...new Set([c,l])];u.forEach(e=>{e.borrows++});let d=[],f=!1,p=!1,m=!1,h=null,y=()=>{try{h?.()}finally{J(d),u.forEach(e=>{e.borrows--,Z(e)})}},b=(t=null)=>{if(f)return!1;if(t!==null&&typeof t!=`function`)throw TypeError(`Aerosol dependent cleanup must be a function`);return h=t,f=!0,m?X(e,y,()=>{u.forEach(e=>{e.quarantined=!0})}):y(),!0};try{let h=_(e,{cacheKey:`ulg-aerosol-inventory-partials.v0`,label:`ulg-aerosol-inventory-partials`,code:ue,entryPoint:`inventory_partials`,bindings:[v(0,`read-only-storage`),v(1,`read-only-storage`),v(2,`read-only-storage`),v(3,`storage`),v(4,`uniform`)]}),y=_(e,{cacheKey:`ulg-aerosol-inventory-finalize.v0`,label:`ulg-aerosol-inventory-finalize`,code:de,entryPoint:`inventory_finalize`,bindings:[v(0,`read-only-storage`),v(1,`storage`),v(2,`uniform`)]}),x=[[c,r,i],[l,a,o]].map(([t,n,r],i)=>{let a=Math.max(1,Math.ceil(Math.max(s,t.capacity)/32)),o=Se(a,e),c=q(e,d,`ulg-aerosol-budget-params-${i}`,16,72),l=q(e,d,`ulg-aerosol-budget-partials-${i}`,a*160,128),u=q(e,d,`ulg-aerosol-budget-${i}`,160,132);e.queue.writeBuffer(c,0,new Uint32Array([s,t.capacity,a,t.generation]));let f=(t,n)=>g(e,{layout:t,entries:n.map((e,t)=>({binding:t,resource:{buffer:e}}))});return{count:a,dispatch:o,output:u,partialGroup:f(h.bindGroupLayout,[n,r,t.buffer,l,c]),finalGroup:f(y.bindGroupLayout,[l,u,c])}});return Object.freeze({byteLength:320,dispatchCount:4,workgroupCount:x.reduce((e,t)=>e+t.dispatch.count+1,0),encode(e,{copyTargetBuffer:t,copyTargetOffsetBytes:n=0}={}){if(f||p||u.some(e=>e.lost||e.quarantined))throw Error(`Aerosol budget stage is retired or already encoded`);if(!t||n%4!=0||n<0||t.size<n+320||!(t.usage&8))throw TypeError(`Aerosol budget copy target is invalid`);p=!0,x.forEach((r,i)=>{let a=e.beginComputePass();a.setPipeline(h.pipeline),a.setBindGroup(0,r.partialGroup),a.dispatchWorkgroups(r.dispatch.x,r.dispatch.y),a.end();let o=e.beginComputePass();o.setPipeline(y.pipeline),o.setBindGroup(0,r.finalGroup),o.dispatchWorkgroups(1),o.end(),e.copyBufferToBuffer(r.output,0,t,n+i*160,160)})},markSubmissionStarted(){if(!p||f||m)throw Error(`Aerosol budget submission order is invalid`);m=!0},decode(e,r=0){if(!(e instanceof Float32Array)||!Number.isSafeInteger(r)||r<0||e.length<r+80||!m||f||u.some(e=>e.lost||e.quarantined))throw TypeError(`Aerosol budget observation is not live`);return Object.freeze({schema:`peercompute.ulg.sph-carrier-aerosol-inventory-budget.v0`,status:`combined-carrier-aerosol-budget-ready`,energyScope:H,source:et(e,r,t,s),terminal:et(e,r+40,n,s),fullPhysicsValidation:!1})},dispose:b})}catch(e){throw b(),e}}function nt(e,t){let{source:n,terminal:r}=t,i=e=>e.firstMomentKgM.map(t=>e.massKg>0?t/e.massKg:0),a=i(n),o=i(r),s=e=>({status:e.massKg>0?`position-bounds-ready`:`position-bounds-empty`,min:[...e.positionMinM],max:[...e.positionMaxM],massKg:e.massKg}),c=[`status`,`sourceMassKg`,`nextMassKg`,`massDeltaKg`,`phaseMassKg`,`phaseMassTotalKg`,`sourceMomentumKgMPerS`,`nextMomentumKgMPerS`,`momentumDeltaKgMPerS`,`sourceCenterOfMassM`,`nextCenterOfMassM`,`centerOfMassDeltaM`,`sourcePositionBoundsM`,`nextPositionBoundsM`,`temperatureMassWeightedMeanK`,`minTemperatureK`,`maxTemperatureK`,`maxSpeedMPerS`,`thermalSummaryStatus`,`thermalPhaseSummaryAvailable`];return{...e,inventoryScope:`carriers-and-independent-aerosol-parcels`,carrierOnlyInventory:Object.fromEntries(c.map(t=>[t,e[t]])),cohortInventoryScope:`bulk-carrier-lineages-only`,thermalCountScope:`bulk-carriers-only`,mechanicsDiagnosticScope:`bulk-carriers-only-including-displacement-and-J`,particleCountScope:`bulk-carrier-capacity-not-physical-droplet-population`,status:r.massKg>0?`compact-summary-ready`:`compact-summary-empty`,thermalSummaryStatus:r.massKg>0?`thermal-phase-summary-ready`:`thermal-phase-summary-empty`,thermalPhaseSummaryAvailable:r.massKg>0,combinedInventory:t,sourceMassKg:n.massKg,nextMassKg:r.massKg,massDeltaKg:r.massKg-n.massKg,phaseMassKg:{...r.phaseMassKg},phaseMassTotalKg:Object.values(r.phaseMassKg).reduce((e,t)=>e+t,0),sourceMomentumKgMPerS:[...n.momentumKgMPerS],nextMomentumKgMPerS:[...r.momentumKgMPerS],momentumDeltaKgMPerS:r.momentumKgMPerS.map((e,t)=>e-n.momentumKgMPerS[t]),sourceCenterOfMassM:a,nextCenterOfMassM:o,centerOfMassDeltaM:o.map((e,t)=>e-a[t]),sourcePositionBoundsM:s(n),nextPositionBoundsM:s(r),temperatureMassWeightedMeanK:r.massKg>0?r.temperatureMassKgK/r.massKg:0,minTemperatureK:r.minTemperatureK,maxTemperatureK:r.maxTemperatureK,maxSpeedMPerS:r.maxSpeedMPerS,aerosolParcelCount:r.parcelCount,internalPlusTranslationalKineticEnergyDeltaJ:r.internalPlusTranslationalKineticEnergyJ-n.internalPlusTranslationalKineticEnergyJ}}p({acquireSphAerosolParcelRead:Je,forkSphAerosolParcelRead:Ye,releaseSphAerosolParcelRead:Qe,validateSphAerosolParcelRead:$,sphAerosolParcelFamilyMatchesDevice:qe,validateSphAerosolCondensateTransition:He});export{M as C,A as S,L as T,N as _,Ye as a,re as b,Be as c,Ue as d,Pe as f,te as g,ie as h,Ke as i,je as l,$ as m,Fe as n,nt as o,pe as p,We as r,ze as s,tt as t,Qe as u,j as v,ee as w,ae as x,ne as y};
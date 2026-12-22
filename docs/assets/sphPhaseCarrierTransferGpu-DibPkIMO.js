import{I as e}from"./peercomputeCore-D4iLzH_C.js";import{t}from"./preload-helper-CwQZjUKM.js";import{$t as n,Ga as r,La as i,Ua as a,Xa as o,Ya as s,_a as c,ba as l,ca as u,da as d,f,fa as p,ga as m,ha as h,ia as g,ma as _,oa as v,pa as y}from"./src-CRkCE8TS.js";import{G as b,kt as x}from"./wgsl-c9Oa-8K5.js";import{M as S,Sn as C,Wn as w,ft as T,ht as E,p as D,xn as O,yn as ee}from"./sphGpuBuffers-CdRYp5cA.js";import{_ as te,p as k}from"./opticalGpuBuffers-BWaT5D-Q.js";import{Y as ne,d as A,f as re,st as ie}from"./lawAdapterContract-Bnxs6_3s.js";import{A as j,I as M,N as ae,P as oe,S as N,_ as P,c as se,f as ce,g as F,j as I,m as L,y as le,z as R}from"./webgpuComputeLayout-40Q0HyHX.js";import{Dt as ue,Ft as de,Mt as z,Nt as B,at as fe,jt as pe,x as me}from"./materialDynamicsBank-CicaSBAz.js";import{a as he,c as V,d as ge,f as H,i as _e,l as ve,n as ye,r as be,u as xe}from"./polytopeAtlasBuilder-LgJb7aeq.js";import{a as U,c as Se,i as Ce,o as we}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{R as Te,l as Ee}from"./sphRetiredExactStubs-BQvXWzbB.js";import{n as De,t as Oe}from"./sphGpuReadbackTelemetry-Df-9bovo.js";import"./recursiveCompoundPipeline-D2nOlLsj.js";import{n as ke}from"./ulgEngineeringMaterialResolver-C5weMFFd.js";import{n as Ae}from"./lawActivationReceiptRing-DsPu4dvG.js";var je=`peercompute.ulg.regional-closure-sampler-gpu.v1`,Me=Object.freeze({EMPTY:0,DIRECT_HETEROGENEOUS:1,FIT_NOW:2,LOOKUP:3,DIRECT_REFUSED:4}),Ne=Object.freeze({LOOKUP:0,DIRECT:1,DIRECT_DEBT:2}),W=Object.freeze({exactEvaluations:0,lookups:1,fits:2,refusedFits:3,directRegions:4,debt:5,adoptions:6,invalidMembers:7,verifyViolations:8,verifyMaxRelErrorBits:9,verifyMembers:10}),Pe=96,G=64;function Fe({generatorWgsl:e,maxTerms:t,regionCapacity:n}){return`
struct A3Params {
  axes: u32, region_count: u32, member_count: u32, max_terms: u32,
  n0: u32, n1: u32, n2: u32, held_out_per_axis: u32,
  policy: u32, _p0: u32, _p1: u32, _p2: u32,
  margin: f32, relative_tolerance: f32, safety_factor: f32, verify_slack: f32,
  tol0: f32, tol1: f32, tol2: f32, _p3: f32,
};
@group(0) @binding(0) var<uniform> params: A3Params;
@group(0) @binding(1) var<storage, read> members: array<vec4<f32>>;
// One atomic control buffer (8 storage bindings per stage by default):
// counters at word 0, then the per-region envelope, then per-region debt.
@group(0) @binding(2) var<storage, read_write> control: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> region_state: array<u32>;
@group(0) @binding(4) var<storage, read_write> rf_table: array<f32>;
@group(0) @binding(5) var<storage, read_write> pending_table: array<f32>;
@group(0) @binding(6) var<storage, read_write> values: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> fit_box: array<vec4<f32>>;

${e}
${re(`rf_table`)}

const MAX_TERMS: u32 = ${t}u;
const PI: f32 = 3.14159265358979;
const ENV: u32 = 10u;
const ST: u32 = 8u;
const HEADER: u32 = 4u;
const RECORD: u32 = 16u;
const ENV_BASE: u32 = 16u;
const DEBT_BASE: u32 = 16u + ${n}u * ENV;

fn a3_key(v: f32) -> u32 {
  let b = bitcast<u32>(v);
  return select(b ^ 0x80000000u, ~b, (b & 0x80000000u) != 0u);
}
fn a3_unkey(k: u32) -> f32 {
  return bitcast<f32>(select(~k, k ^ 0x80000000u, (k & 0x80000000u) != 0u));
}
fn a3_finite(v: f32) -> bool { return abs(v) <= 3.4028234e38; }
fn a3_tol(a: u32) -> f32 { return select(select(params.tol2, params.tol1, a == 1u), params.tol0, a == 0u); }
fn a3_n(a: u32) -> u32 { return select(select(params.n2, params.n1, a == 1u), params.n0, a == 0u); }
fn a3_terms() -> u32 { return params.n0 * params.n1 * params.n2; }
// Matches the table header written at creation (sized by region capacity).
fn a3_coefficient_base() -> u32 { return HEADER + ${n}u * RECORD; }

// Conservative expansion of [lo, hi] (the host plan's rule, f32 floor).
fn a3_expand(lo: f32, hi: f32, a: u32) -> vec2<f32> {
  let pad = max(max((hi - lo) * params.margin, a3_tol(a) * params.margin), abs(hi) * 1.0e-6);
  return vec2<f32>(lo - pad, hi + pad);
}

@compute @workgroup_size(${G})
fn clear_envelope(@builtin(global_invocation_id) id: vec3<u32>) {
  let r = id.x;
  if (r >= params.region_count) { return; }
  for (var a = 0u; a < 3u; a = a + 1u) {
    atomicStore(&control[ENV_BASE + r * ENV + a], 0xffffffffu);
    atomicStore(&control[ENV_BASE + r * ENV + 3u + a], 0u);
  }
  atomicStore(&control[ENV_BASE + r * ENV + 6u], 0u);
  atomicStore(&control[ENV_BASE + r * ENV + 7u], 0xffffffffu);
  atomicStore(&control[ENV_BASE + r * ENV + 8u], 0u);
  atomicStore(&control[ENV_BASE + r * ENV + 9u], 0u);
  atomicStore(&control[DEBT_BASE + r], 0u);
}

@compute @workgroup_size(${G})
fn accumulate_envelope(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let member = members[m];
  let r = bitcast<u32>(member.w);
  if (r >= params.region_count) { atomicAdd(&control[${W.invalidMembers}u], 1u); return; }
  for (var a = 0u; a < params.axes; a = a + 1u) {
    let x = member[a];
    if (!a3_finite(x)) { atomicOr(&control[ENV_BASE + r * ENV + 9u], 1u); }
    atomicMin(&control[ENV_BASE + r * ENV + a], a3_key(x));
    atomicMax(&control[ENV_BASE + r * ENV + 3u + a], a3_key(x));
  }
  let regime = a3_regime(member.xyz);
  atomicMin(&control[ENV_BASE + r * ENV + 7u], regime);
  atomicMax(&control[ENV_BASE + r * ENV + 8u], regime);
  atomicAdd(&control[ENV_BASE + r * ENV + 6u], 1u);
}

// State words: [0] accepted, [1] pending, [2] action, [3] accepted regime,
// [4] pending fit requested, [5] pending regime.
@compute @workgroup_size(${G})
fn plan_regions(@builtin(global_invocation_id) id: vec3<u32>) {
  let r = id.x;
  if (r >= params.region_count) { return; }
  let s = r * ST;
  region_state[s + 4u] = 0u;
  let count = atomicLoad(&control[ENV_BASE + r * ENV + 6u]);
  if (count == 0u) { region_state[s + 2u] = ${Me.EMPTY}u; return; }
  var homogeneous = atomicLoad(&control[ENV_BASE + r * ENV + 9u]) == 0u
    && atomicLoad(&control[ENV_BASE + r * ENV + 7u]) == atomicLoad(&control[ENV_BASE + r * ENV + 8u]);
  var lo = vec3<f32>(0.0);
  var hi = vec3<f32>(0.0);
  for (var a = 0u; a < params.axes; a = a + 1u) {
    lo[a] = a3_unkey(atomicLoad(&control[ENV_BASE + r * ENV + a]));
    hi[a] = a3_unkey(atomicLoad(&control[ENV_BASE + r * ENV + 3u + a]));
    if (!(hi[a] - lo[a] <= a3_tol(a))) { homogeneous = false; }
  }
  if (!homogeneous) {
    region_state[s + 2u] = ${Me.DIRECT_HETEROGENEOUS}u;
    atomicAdd(&control[${W.directRegions}u], 1u);
    return;
  }
  if (region_state[s] == 1u) { region_state[s + 2u] = ${Me.LOOKUP}u; return; }
  var box_lo = vec4<f32>(0.0);
  var box_hi = vec4<f32>(0.0);
  for (var a = 0u; a < params.axes; a = a + 1u) {
    let b = a3_expand(lo[a], hi[a], a);
    box_lo[a] = b.x;
    box_hi[a] = b.y;
  }
  box_lo.w = f32(atomicLoad(&control[ENV_BASE + r * ENV + 7u]));
  fit_box[r * 2u] = box_lo;
  fit_box[r * 2u + 1u] = box_hi;
  region_state[s + 2u] = ${Me.FIT_NOW}u;
}

// Async expansion: one pending fit over the union of the accepted box and
// this evaluation's envelope, for a fitted region that took debt.
@compute @workgroup_size(${G})
fn plan_pending(@builtin(global_invocation_id) id: vec3<u32>) {
  let r = id.x;
  if (r >= params.region_count) { return; }
  let s = r * ST;
  region_state[s + 4u] = 0u;
  if (params.policy != 0u || region_state[s + 2u] != ${Me.LOOKUP}u
    || region_state[s + 1u] != 0u || atomicLoad(&control[DEBT_BASE + r]) == 0u) { return; }
  let rec = HEADER + r * RECORD;
  var box_lo = vec4<f32>(0.0);
  var box_hi = vec4<f32>(0.0);
  for (var a = 0u; a < params.axes; a = a + 1u) {
    let lo = min(rf_table[rec + 5u + 2u * a], a3_unkey(atomicLoad(&control[ENV_BASE + r * ENV + a])));
    let hi = max(rf_table[rec + 6u + 2u * a], a3_unkey(atomicLoad(&control[ENV_BASE + r * ENV + 3u + a])));
    let b = a3_expand(lo, hi, a);
    box_lo[a] = b.x;
    box_hi[a] = b.y;
  }
  box_lo.w = f32(region_state[s + 3u]);
  fit_box[r * 2u] = box_lo;
  fit_box[r * 2u + 1u] = box_hi;
  region_state[s + 4u] = 1u;
}

var<workgroup> wg_a: array<f32, MAX_TERMS>;
var<workgroup> wg_b: array<f32, MAX_TERMS>;
var<workgroup> wg_flags: atomic<u32>;
var<workgroup> wg_max_rel: atomic<u32>;
var<workgroup> wg_go: u32;
var<workgroup> wg_ok: u32;

fn a3_node_x(ts: vec3<f32>, lo: vec4<f32>, hi: vec4<f32>) -> vec3<f32> {
  var x = vec3<f32>(0.0);
  for (var a = 0u; a < params.axes; a = a + 1u) { x[a] = lo[a] + (ts[a] + 1.0) * (hi[a] - lo[a]) * 0.5; }
  return x;
}

fn a3_wg_clenshaw_1d(base: u32, n: u32, t: f32) -> f32 {
  var b1 = 0.0;
  var b2 = 0.0;
  let two_t = 2.0 * t;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + wg_a[base + k];
    b2 = b1;
    b1 = b0;
  }
  return t * b1 - b2 + wg_a[base];
}

fn a3_wg_clenshaw_2d(base: u32, n1: u32, n2: u32, t1: f32, t2: f32) -> f32 {
  if (n1 == 1u) {
    return a3_wg_clenshaw_1d(base, n2, t2);
  }
  var b1 = 0.0;
  var b2 = 0.0;
  let two_t1 = 2.0 * t1;
  for (var step = 0u; step + 1u < n1; step = step + 1u) {
    let j = n1 - 1u - step;
    let c_j = a3_wg_clenshaw_1d(base + j * n2, n2, t2);
    let b0 = two_t1 * b1 - b2 + c_j;
    b2 = b1;
    b1 = b0;
  }
  return t1 * b1 - b2 + a3_wg_clenshaw_1d(base, n2, t2);
}

fn a3_fit_eval(ts: vec3<f32>) -> f32 {
  let n0 = params.n0;
  let n1 = params.n1;
  let n2 = params.n2;
  if (n1 == 1u && n2 == 1u) {
    return a3_wg_clenshaw_1d(0u, n0, ts.x);
  }
  if (n2 == 1u) {
    return a3_wg_clenshaw_2d(0u, n0, n1, ts.x, ts.y);
  }
  let stride0 = n1 * n2;
  var b1 = 0.0;
  var b2 = 0.0;
  let two_tx = 2.0 * ts.x;
  for (var step = 0u; step + 1u < n0; step = step + 1u) {
    let i = n0 - 1u - step;
    let c_i = a3_wg_clenshaw_2d(i * stride0, n1, n2, ts.y, ts.z);
    let b0 = two_tx * b1 - b2 + c_i;
    b2 = b1;
    b1 = b0;
  }
  return ts.x * b1 - b2 + a3_wg_clenshaw_2d(0u, n1, n2, ts.y, ts.z);
}

// One workgroup per region. The target is the accepted table (fit_now) or the
// pending table (pending). Deterministic: every output is one thread's
// fixed-order sum; maxima are order-independent atomics.
fn a3_fit_region(r: u32, lid: u32, pending: bool) {
  let s = r * ST;
  if (lid == 0u) {
    let requested = select(region_state[s + 2u] == ${Me.FIT_NOW}u, region_state[s + 4u] == 1u, pending);
    wg_go = select(0u, 1u, requested);
    atomicStore(&wg_flags, 0u);
    atomicStore(&wg_max_rel, 0u);
  }
  if (workgroupUniformLoad(&wg_go) == 0u) { return; }
  let lo = fit_box[r * 2u];
  let hi = fit_box[r * 2u + 1u];
  let regime = u32(lo.w);
  let terms = a3_terms();
  var evaluations = 0u;
  // Samples at the tensor grid of first-kind Chebyshev nodes (row-major).
  for (var idx = lid; idx < terms; idx = idx + ${G}u) {
    let i0 = idx / (params.n1 * params.n2);
    let i1 = (idx / params.n2) % params.n1;
    let i2 = idx % params.n2;
    let ts = vec3<f32>(
      cos(PI * (f32(i0) + 0.5) / f32(params.n0)),
      cos(PI * (f32(i1) + 0.5) / f32(params.n1)),
      cos(PI * (f32(i2) + 0.5) / f32(params.n2)));
    let x = a3_node_x(ts, lo, hi);
    if (a3_regime(x) != regime) { atomicOr(&wg_flags, 1u); }
    let f = a3_generator(x);
    evaluations = evaluations + 1u;
    if (!a3_finite(f)) { atomicOr(&wg_flags, 2u); }
    wg_a[idx] = f;
  }
  workgroupBarrier();
  // Tensor Chebyshev transform, one axis at a time.
  for (var axis = 0u; axis < params.axes; axis = axis + 1u) {
    let n = a3_n(axis);
    var stride = 1u;
    for (var b = axis + 1u; b < 3u; b = b + 1u) { stride = stride * a3_n(b); }
    for (var idx = lid; idx < terms; idx = idx + ${G}u) {
      let s_index = idx % stride;
      let j = (idx / stride) % n;
      let o = idx / (stride * n);
      var sum = 0.0;
      for (var k = 0u; k < n; k = k + 1u) {
        sum = sum + wg_a[(o * n + k) * stride + s_index] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(n));
      }
      wg_b[idx] = select(2.0, 1.0, j == 0u) * sum / f32(n);
    }
    workgroupBarrier();
    for (var idx = lid; idx < terms; idx = idx + ${G}u) { wg_a[idx] = wg_b[idx]; }
    workgroupBarrier();
  }
  // Held-out points: an interior lattice offset from every node, then the
  // same lattice on each box face.
  let h = params.held_out_per_axis;
  var interior = 1u;
  for (var a = 0u; a < params.axes; a = a + 1u) { interior = interior * h; }
  let total = interior * (1u + 2u * params.axes);
  for (var p = lid; p < total; p = p + ${G}u) {
    let q = select(p - interior, p, p < interior);
    let lattice = q % interior;
    var ts = vec3<f32>(0.0);
    var rest = lattice;
    for (var a = params.axes; a > 0u; a = a - 1u) {
      ts[a - 1u] = -1.0 + 2.0 * (f32(rest % h) + 0.5) / f32(h);
      rest = rest / h;
    }
    if (p >= interior) {
      let face_axis = q / (2u * interior);
      let face = (q / interior) % 2u;
      ts[face_axis] = select(-1.0, 1.0, face == 1u);
    }
    let x = a3_node_x(ts, lo, hi);
    if (a3_regime(x) != regime) { atomicOr(&wg_flags, 4u); }
    let exact = a3_generator(x);
    evaluations = evaluations + 1u;
    let rel = abs(a3_fit_eval(ts) - exact) / max(abs(exact), 1.0e-30);
    if (!a3_finite(rel)) { atomicOr(&wg_flags, 8u); } else { atomicMax(&wg_max_rel, bitcast<u32>(rel)); }
  }
  if (evaluations > 0u) { atomicAdd(&control[${W.exactEvaluations}u], evaluations); }
  workgroupBarrier();
  if (lid == 0u) {
    let bound = bitcast<f32>(atomicLoad(&wg_max_rel)) * params.safety_factor;
    let ok = atomicLoad(&wg_flags) == 0u && a3_finite(bound) && bound <= params.relative_tolerance;
    wg_ok = select(0u, 1u, ok);
    if (ok) {
      let rec = HEADER + r * RECORD;
      var record: array<f32, 16>;
      record[0] = f32(params.axes);
      record[1] = f32(r * MAX_TERMS);
      record[2] = f32(params.n0);
      record[3] = f32(params.n1);
      record[4] = f32(params.n2);
      for (var a = 0u; a < 3u; a = a + 1u) {
        record[5u + 2u * a] = select(0.0, lo[a], a < params.axes);
        record[6u + 2u * a] = select(1.0, hi[a], a < params.axes);
      }
      record[11] = bound;
      for (var w = 0u; w < RECORD; w = w + 1u) {
        if (pending) { pending_table[rec + w] = record[w]; } else { rf_table[rec + w] = record[w]; }
      }
      if (pending) {
        region_state[s + 1u] = 1u;
        region_state[s + 5u] = regime;
      } else {
        region_state[s] = 1u;
        region_state[s + 3u] = regime;
        region_state[s + 2u] = ${Me.LOOKUP}u;
      }
      atomicAdd(&control[${W.fits}u], 1u);
    } else {
      atomicAdd(&control[${W.refusedFits}u], 1u);
      if (!pending) {
        region_state[s + 2u] = ${Me.DIRECT_REFUSED}u;
        atomicAdd(&control[${W.directRegions}u], 1u);
      }
    }
    region_state[s + 4u] = 0u;
  }
  if (workgroupUniformLoad(&wg_ok) == 1u) {
    let base = a3_coefficient_base() + r * MAX_TERMS;
    for (var idx = lid; idx < terms; idx = idx + ${G}u) {
      if (pending) { pending_table[base + idx] = wg_a[idx]; } else { rf_table[base + idx] = wg_a[idx]; }
    }
  }
}

@compute @workgroup_size(${G})
fn fit_now(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  if (wid.x >= params.region_count) { return; }
  a3_fit_region(wid.x, lid, false);
}

@compute @workgroup_size(${G})
fn fit_pending(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  if (wid.x >= params.region_count) { return; }
  a3_fit_region(wid.x, lid, true);
}

@compute @workgroup_size(${G})
fn lookup_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let member = members[m];
  let r = bitcast<u32>(member.w);
  if (r >= params.region_count) { values[m] = vec4<f32>(0.0, -1.0, 0.0, 0.0); return; }
  let s = r * ST;
  let action = region_state[s + 2u];
  if (action == ${Me.LOOKUP}u) {
    let bound = rf_table[HEADER + r * RECORD + 11u];
    if (a3_regime(member.xyz) == region_state[s + 3u]) {
      let fit = rf_eval(r, member.xyz);
      if (fit.y == 1.0) {
        atomicAdd(&control[${W.lookups}u], 1u);
        values[m] = vec4<f32>(fit.x, ${Ne.LOOKUP}.0, bound, f32(r));
        return;
      }
    }
    // Never extrapolate: direct work for this member, counted as debt.
    atomicAdd(&control[${W.exactEvaluations}u], 1u);
    atomicAdd(&control[${W.debt}u], 1u);
    atomicAdd(&control[DEBT_BASE + r], 1u);
    values[m] = vec4<f32>(a3_generator(member.xyz), ${Ne.DIRECT_DEBT}.0, bound, f32(r));
    return;
  }
  atomicAdd(&control[${W.exactEvaluations}u], 1u);
  values[m] = vec4<f32>(a3_generator(member.xyz), ${Ne.DIRECT}.0, 0.0, f32(r));
}

// Schedule boundary: pending (expanded) fits become the accepted ones.
@compute @workgroup_size(${G})
fn adopt_pending(@builtin(global_invocation_id) id: vec3<u32>) {
  let r = id.x;
  if (r >= params.region_count) { return; }
  let s = r * ST;
  if (region_state[s + 1u] != 1u) { return; }
  let rec = HEADER + r * RECORD;
  for (var w = 0u; w < RECORD; w = w + 1u) { rf_table[rec + w] = pending_table[rec + w]; }
  let base = a3_coefficient_base() + r * MAX_TERMS;
  for (var idx = 0u; idx < MAX_TERMS; idx = idx + 1u) { rf_table[base + idx] = pending_table[base + idx]; }
  region_state[s] = 1u;
  region_state[s + 1u] = 0u;
  region_state[s + 3u] = region_state[s + 5u];
  atomicAdd(&control[${W.adoptions}u], 1u);
}

// GPU self-check: every member's value against a direct evaluation, within
// its bound plus an f32 comparison slack. Fixed-size evidence only.
@compute @workgroup_size(${G})
fn verify_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let v = values[m];
  if (v.y < 0.0) { return; }
  let exact = a3_generator(members[m].xyz);
  let rel = abs(v.x - exact) / max(abs(exact), 1.0e-30);
  atomicAdd(&control[${W.verifyMembers}u], 1u);
  if (!a3_finite(rel) || rel > v.z + params.verify_slack) {
    atomicAdd(&control[${W.verifyViolations}u], 1u);
  }
  if (a3_finite(rel)) { atomicMax(&control[${W.verifyMaxRelErrorBits}u], bitcast<u32>(rel)); }
}
`}var Ie=128;function Le(e,{generatorWgsl:t,axes:n,regionCapacity:r,memberCapacity:i,degrees:a,tolerances:o,margin:s=.25,policy:c=`async`,relativeTolerance:l=1e-5,heldOutPerAxis:u=3,safetyFactor:d=2,verifySlack:f=24e-8}={}){if(typeof t!=`string`||!/fn a3_generator\b/.test(t)||!/fn a3_regime\b/.test(t))throw TypeError(`generatorWgsl must define a3_generator(x: vec3<f32>) -> f32 and a3_regime(x: vec3<f32>) -> u32`);if(!Number.isInteger(n)||n<1||n>3)throw RangeError(`A3 GPU supports 1-3 axes`);if(!Array.isArray(a)||a.length!==n||!Array.isArray(o)||o.length!==n)throw TypeError(`one degree and one tolerance per axis`);if(c!==`async`&&c!==`strict`)throw TypeError(`unknown policy ${c}`);let p=[0,1,2].map(e=>e<n?a[e]+1:1);if(p.some(e=>!Number.isInteger(e)||e<1||e>32))throw RangeError(`each axis needs 1-32 Chebyshev terms`);let m=p[0]*p[1]*p[2];if(m>256)throw RangeError(`at most 256 terms per region`);if(!Number.isInteger(r)||r<1||r>65535||!Number.isInteger(i)||i<1)throw RangeError(`regionCapacity must be 1-65535 (one fit workgroup each) and memberCapacity positive`);if(!Number.isInteger(u)||u<1)throw RangeError(`heldOutPerAxis must be >= 1`);let h=4+r*272;if(h>=2**24)throw RangeError(`A3 table exceeds exact f32 indexing`);let g=(t,n,r)=>e.createBuffer({label:`ulg-a3-${t}`,size:Math.max(16,n),usage:r}),_=g(`params`,Pe,72),v=16+r*11,y=g(`control`,v*4,140),b=g(`region-state`,r*8*4,140),x=g(`accepted-table`,h*4,140),S=g(`pending-table`,h*4,136),C=g(`values`,i*16,132),w=g(`fit-box`,r*2*16,Ie),T=new Float32Array([r,4+r*16,0,0]);e.queue.writeBuffer(x,0,T),e.queue.writeBuffer(S,0,T);let E=e.createShaderModule({label:`ulg-a3-regional-closure-sampler`,code:Fe({generatorWgsl:t,maxTerms:256,regionCapacity:r})}),D=(e,t=`storage`)=>({binding:e,visibility:4,buffer:{type:t}}),O=e.createBindGroupLayout({label:`ulg-a3-layout`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},D(1,`read-only-storage`),D(2),D(3),D(4),D(5),D(6),D(7)]}),ee=e.createPipelineLayout({bindGroupLayouts:[O]}),te=Object.fromEntries([`clear_envelope`,`accumulate_envelope`,`plan_regions`,`fit_now`,`lookup_members`,`plan_pending`,`fit_pending`,`adopt_pending`,`verify_members`].map(t=>[t,e.createComputePipeline({label:`ulg-a3-${t}`,layout:ee,compute:{module:E,entryPoint:t}})])),k=new WeakMap;return Object.freeze({schema:je,axes:n,n:p,terms:m,maxTerms:256,regionCapacity:r,memberCapacity:i,policy:c,buffers:Object.freeze({params:_,control:y,regionState:b,table:x,pendingTable:S,values:C,fitBox:w}),controlLayout:Object.freeze({countersWord:0,envelopeWord:16,debtWord:16+r*10,words:v}),pipelines:te,bindGroupFor:t=>{let n=k.get(t);return n||(n=e.createBindGroup({layout:O,entries:[_,t,y,b,x,S,C,w].map((e,t)=>({binding:t,resource:{buffer:e}}))}),k.set(t,n)),n},writeParams({regionCount:t,memberCount:a}){if(!Number.isInteger(t)||t<1||t>r)throw RangeError(`regionCount out of capacity`);if(!Number.isInteger(a)||a<0||a>i)throw RangeError(`memberCount out of capacity`);let m=new ArrayBuffer(Pe),h=new Uint32Array(m),g=new Float32Array(m);h.set([n,t,a,256,p[0],p[1],p[2],u,c===`async`?0:1]),g[12]=s,g[13]=l,g[14]=d,g[15]=f,o.forEach((e,t)=>{g[16+t]=e}),e.queue.writeBuffer(_,0,m)}})}function Re(e,t,n,r,i){i<1||(e.setPipeline(t.pipelines[r]),e.setBindGroup(0,t.bindGroupFor(n)),e.dispatchWorkgroups(i))}function ze(e,t,{membersBuffer:n,regionCount:r,memberCount:i,pass:a=null}){let o=Math.ceil(r/G),s=Math.ceil(i/G),c=a??e.beginComputePass({label:`ulg-a3-evaluate`});Re(c,t,n,`clear_envelope`,o),Re(c,t,n,`accumulate_envelope`,s),Re(c,t,n,`plan_regions`,o),Re(c,t,n,`fit_now`,r),Re(c,t,n,`lookup_members`,s),t.policy===`async`&&(Re(c,t,n,`plan_pending`,o),Re(c,t,n,`fit_pending`,r)),a||c.end()}function Be(e,t,{membersBuffer:n,regionCount:r,pass:i=null}){let a=Math.ceil(r/G);if(a<1)return;let o=i??e.beginComputePass({label:`ulg-a3-adopt_pending`});Re(o,t,n,`adopt_pending`,a),i||o.end()}function Ve(e,t,{membersBuffer:n,memberCount:r}){let i=Math.ceil(r/G);if(i<1)return;let a=e.beginComputePass({label:`ulg-a3-verify_members`});Re(a,t,n,`verify_members`,i),a.end()}var He=`ulg.regional-closure-worker-lane.v1`,Ue=`
fn a3_regime(x: vec3<f32>) -> u32 {
  if (!(x.x > 0.25 && x.x < 4.0)) { return 0xffffffffu; }
  return 1u;
}
fn a3_generator(x: vec3<f32>) -> f32 {
  let r = x.x;
  let r2 = r * r;
  return r2 * r2 * r2 * r;
}
`,We=globalThis[Symbol.for(`ulg.regionalClosureWorkerLane.lanes`)]??=new WeakMap;function Ge(e){let t=We.get(e);if(!t||t.closed)throw Error(`A3 regional closure worker lane is closed`);return t}var Ke=`regional-closure-generation`;function qe(t,{name:n=`ulg-regional-closure-lane`,maxGenerations:r=3,generatorWgsl:i=Ue,axes:a=1,regionCapacity:o=16,memberCapacity:s=4096,degrees:c=[8],tolerances:l=[1e-4],margin:u=.25,policy:d=`async`,relativeTolerance:f=1e-5,heldOutPerAxis:p=3,safetyFactor:m=2}={}){let h=new e({name:n,maxKeys:Math.max(1,r)}),g=null,_=null;try{g=Le(t,{generatorWgsl:i,axes:a,regionCapacity:o,memberCapacity:s,degrees:c,tolerances:l,margin:u,policy:d,relativeTolerance:f,heldOutPerAxis:p,safetyFactor:m});let e=h.reserve({key:Ke,consumerId:`generation:0`});if(!e.ok)throw Error(`G5 reservation rejected for initial lane: ${e.reason}`);_=e.token;let n=h.commit(_,{admissionId:`gpu-regional-sampler:0`});if(!n.ok)throw Error(`G5 commit rejected for initial lane: ${n.reason}`);let r=Object.freeze({schema:He});return We.set(r,{device:t,ledger:h,sampler:g,closed:!1,ordinal:0,adoptedScheduleIds:[],externalSourceFingerprint:null,externalTableBuffer:null}),r}catch(e){if(_&&h.cancel(_),g)for(let e of Object.values(g.buffers))e.destroy();throw h.destroy(),e}}function Je(e){let t=Ge(e);return Object.freeze({ordinal:t.ordinal,tableBuffer:t.externalTableBuffer??t.sampler.buffers.table,samplerTableBuffer:t.sampler.buffers.table,controlBuffer:t.sampler.buffers.control,regionStateBuffer:t.sampler.buffers.regionState,valuesBuffer:t.sampler.buffers.values,externalSourceFingerprint:t.externalSourceFingerprint})}function Ye(e,t,{membersBuffer:n,regionCount:r,memberCount:i,pass:a=null}){let o=Ge(e);o.sampler.writeParams({regionCount:r,memberCount:i}),ze(t,o.sampler,{membersBuffer:n,regionCount:r,memberCount:i,pass:a})}function Xe(e,t,{membersBuffer:n,memberCount:r}){Ve(t,Ge(e).sampler,{membersBuffer:n,memberCount:r})}function Ze(e,t,{membersBuffer:n,regionCount:r,scheduleId:i=null,pass:a=null}){let o=Ge(e),s=o.ordinal+1;o.ledger.retire(Ke);let c=o.ledger.reserve({key:Ke,consumerId:`generation:${s}`});if(!c.ok)throw Error(`G5 reservation rejected on lane adopt: ${c.reason}`);return Be(t,o.sampler,{membersBuffer:n,regionCount:r,pass:a}),o.ledger.commit(c.token,{admissionId:`gpu-regional-sampler:${s}`}),o.ordinal=s,o.externalSourceFingerprint=null,o.externalTableBuffer&&=(o.externalTableBuffer.destroy(),null),i&&o.adoptedScheduleIds.push(i),Object.freeze({adopted:!0,ordinal:o.ordinal,scheduleId:i,tableBuffer:o.sampler.buffers.table})}function Qe(e,t,{scheduleId:n=null,sourceFingerprint:r=`eshkol-external-a4`}={}){let i=Ge(e),a=t?.data instanceof Float32Array?t:A(Array.isArray(t)?t:[t]),o=i.ordinal+1,s=null;try{s=i.device.createBuffer({label:`ulg-a3-external-response-table-gen-${o}`,size:Math.max(16,a.data.byteLength),usage:136}),i.device.queue.writeBuffer(s,0,a.data)}catch(e){throw s?.destroy?.(),e}let c=i.externalTableBuffer;i.ledger.retire(Ke);let l=i.ledger.reserve({key:Ke,consumerId:`generation:${o}`});if(!l.ok)throw s.destroy(),Error(`G5 reservation rejected on external table adopt: ${l.reason}`);if(i.ledger.attach(l.token,()=>{i.externalTableBuffer===s&&(i.externalTableBuffer=null),s.destroy()}),i.ledger.commit(l.token,{admissionId:`${r}:${o}`}),i.externalTableBuffer=s,i.externalSourceFingerprint=r,i.ordinal=o,n&&i.adoptedScheduleIds.push(n),c&&c!==s)try{c.destroy()}catch{}return Object.freeze({adopted:!0,ordinal:i.ordinal,scheduleId:n,sourceFingerprint:r,tableBuffer:s,packedFloatCount:a.data.length})}function $e(e){let t=We.get(e);if(!(!t||t.closed)){if(t.closed=!0,t.ledger.destroy(),t.externalTableBuffer){try{t.externalTableBuffer.destroy()}catch{}t.externalTableBuffer=null}for(let e of Object.values(t.sampler.buffers))e.destroy()}}var et=`peercompute.ulg.foundation-polytope-gpu-bridge.v1`,tt=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),nt=new Map;for(let e of ue.elements||[])e?.materialKey&&nt.set(String(e.materialKey).toLowerCase(),e),e?.formula&&nt.set(String(e.formula).toLowerCase(),e);for(let e of ue.compounds||[])e?.materialKey&&nt.set(String(e.materialKey).toLowerCase(),e),e?.formula&&nt.set(String(e.formula).toLowerCase(),e);var rt=Symbol.for(`ulg.foundationPolytopeDeviceState.v1`),it=globalThis[rt]??=new WeakMap;function at(e){let t=String(e||``).trim().toLowerCase();if(!t)return null;if(nt.has(t))return nt.get(t);let n={water:`h2o`,ice:`h2o`,steam:`h2o`,iron:`fe`,sodium:`na`,cesium:`cs`,fluorine:`f`,chlorine:`cl2`,oxygen:`o2`,hydrogen:`h2`,nitrogen:`n2`,air:`n2`,argon:`ar`}[t];return n?nt.get(n)??null:null}function ot(e){if(!e||!Array.isArray(e.polytopes))return Object.freeze([]);let t=String(e.closureHash||`foundation-v1`),n=e.accuracyTier||a.TIER_2_REPRESENTATIVE_EFFECTIVE;return Object.freeze(e.polytopes.map(r=>{let i=Array.isArray(r.tRangeK)?r.tRangeK:[1,6e3],a=Array.isArray(r.pRangePa)?r.pRangePa:[100,1e10],o=Array.isArray(r.axes)&&r.axes.length>=2?r.axes:[Object.freeze({name:`temperatureK`,unit:`K`,min:Number(i[0]),max:Number(i[1])}),Object.freeze({name:`pressurePa`,unit:`Pa`,min:Number(a[0]),max:Number(a[1]),scale:`log10`})],s=r.fit&&r.fit.valid!==!1&&Array.isArray(r.fit.degrees)&&r.fit.degrees.length>=2&&(r.fit.coefficients instanceof Float32Array||Array.isArray(r.fit.coefficients))&&r.fit.coefficients.length>0?{...r.fit,coefficients:r.fit.coefficients instanceof Float32Array?r.fit.coefficients:new Float32Array(r.fit.coefficients),valid:!0}:{degrees:[0,0],coefficients:new Float32Array,maxRelativeError:1/0,uncertaintyBound:1/0,valid:!1,reason:`missing-chebyshev-fit-coefficients`};return Object.freeze({polytopeId:String(r.polytopeId||`${e.materialKey}:${r.phase}`),materialKey:String(e.materialKey),family:e.family||`element`,phase:String(r.phase||`solid`),accuracyTier:n,closureHash:t,invalidationKey:String(r.invalidationKey||t),axes:o,inequalities:r.inequalities||[],fit:s})}))}`${s}`;function st(e,{temperatureK:t,pressurePa:n}){let r=Math.max(15,Number(t)||300),i=Math.max(100,Number(n)||101325),o=Math.log10(i),s=Math.max(1,r*.75),c=Math.max(s+50,r*1.25),l=Math.max(-2,o-.75),u=Math.min(14,o+.75),d=Number(e.thermodynamic?.meltingPointK||1e9),f=Number(e.thermodynamic?.boilingPointK||1e9),p=r>=Math.max(f*2.5,1e4)?`plasma`:r>=f?`gas`:r>=d?`liquid`:`solid`,m=Math.max(1e-6,be(e,p,r,i)),h=Math.max(1e-6,be(e,p,s,i)),g=Math.max(1e-6,be(e,p,c,i)),_=Math.max(1e-6,be(e,p,r,10**l)),v=Math.max(1e-6,be(e,p,r,10**u)),y=Math.log(m),b=.5*(Math.log(g)-Math.log(h)),x=.5*(Math.log(v)-Math.log(_)),S=String(e.closureHash||`foundation-v1`),C=Math.max(1,c-s),w=Math.max(1,u-l);return Object.freeze({polytopeId:`${e.materialKey}:${p}:escalated:${Math.round(r)}K:${Math.round(o*10)}`,materialKey:String(e.materialKey),family:e.family||`element`,phase:p,accuracyTier:e.accuracyTier||a.TIER_2_REPRESENTATIVE_EFFECTIVE,closureHash:S,invalidationKey:`${S}:escalated:${Math.round(r)}`,axes:Object.freeze([Object.freeze({name:`temperatureK`,unit:`K`,min:s,max:c}),Object.freeze({name:`pressurePa`,unit:`Pa`,min:10**l,max:10**u,scale:`log10`})]),inequalities:Object.freeze([Object.freeze({a:Object.freeze([-1,0]),b:-s,scale:C}),Object.freeze({a:Object.freeze([1,0]),b:c,scale:C}),Object.freeze({a:Object.freeze([0,-1]),b:-l,scale:w}),Object.freeze({a:Object.freeze([0,1]),b:u,scale:w})]),fit:Object.freeze({valid:!0,valueTransform:`exp`,degrees:Object.freeze([1,1]),coefficients:new Float32Array([y,x,b,0]),maxRelativeError:.02,uncertaintyBound:.05}),provenance:Object.freeze({status:`triad-escalated-convex-polytope`,scientificValidation:!1})})}async function ct(e,{materialKey:t,temperatureK:n,pressurePa:r=101325,record:i=null}={}){let a=i||at(t);if(!a)return Object.freeze({escalated:!1,reason:`unknown-foundation-material`,materialKey:t});let o=Math.max(15,Number(n)||300),s=Math.max(15,o*.75),c=Math.max(s+120,o*1.25),l=Number(a.thermodynamic?.meltingPointK||1e9),u=ye(a,{phase:o>=Number(a.thermodynamic?.boilingPointK||1e9)?`gas`:o>=l?`liquid`:`solid`,temperatureRangeK:[s,c]}),d=await _e(e,a,{temperatureRangeK:[s,c]}),f=null;if(e&&typeof e.createBuffer==`function`){let t=ft(e),i=st(a,{temperatureK:n,pressurePa:r}),o=t.derivedPolytopesByKey.get(a.materialKey)??[];o.length<16&&(o.push(i),t.derivedPolytopesByKey.set(a.materialKey,o)),t.seededKeys.add(a.materialKey),f=pt(e,[...t.seededKeys],{materialIdByKey:t.lastMaterialIdByKey})}return Object.freeze({escalated:!0,materialKey:a.materialKey,expandedTemperatureRangeK:Object.freeze([s,c]),eshkolLawId:u.densityLaw.id,surrogateRelativeBound:u.surrogateRelativeBound,triadStatus:d.gpuRegistryStatus,atlasBankGeneration:f?.generation??0,pressurePa:r})}var lt=Object.freeze([`h2o`,`water`,`ice`,`steam`,`fe`,`iron`,`na`,`sodium`,`cs`,`cesium`,`f`,`fluorine`,`naoh`,`csf`,`h2`,`o2`,`n2`,`air`,`ar`,`cl2`,`co2`,`al2o3`,`nacl`]),ut=10*Uint32Array.BYTES_PER_ELEMENT;function dt(e,t){if(!(!t||typeof t.destroy!=`function`)){try{if(N(e,()=>{try{t.destroy()}catch{}}))return}catch{}try{t.destroy()}catch{}}}function ft(t){let n=R(t),r=it.get(n);return r||(r={seededKeys:new Set,materialIdToKey:new Map,lastMaterialIdByKey:new Map,derivedPolytopesByKey:new Map,dynamicAtlasesByKey:new Map,hotSwapLedger:new e({name:`ulg-polytope-bank-hotswap`,maxKeys:128}),bankHotSwapHistory:[],retiredHotSwapCount:0,seededAtMs:Date.now(),atlasBuffer:null,missReadbackBuffer:null,generation:0,materialCount:0,packedFloatCount:0,receiptCopyPending:!1,receiptPollInFlight:!1,escalationsInFlight:new Set,escalatedKeys:new Set,escalationCount:0,adoptedGenerations:0,cumulativeHits:0,cumulativeMisses:0,cumulativeApplied:0,cumulativePhaseMismatches:0,lastReceipt:null},it.set(n,r)),r}function pt(e,t=lt,{materialIdByKey:n=null}={}){if(!e||typeof e.createBuffer!=`function`)return null;let i=ft(e),a=new Map,s=(e,t)=>{let n=Number(e);if(!Number.isFinite(n)||a.has(n))return;let r=String(t||``).trim().toLowerCase(),o=r?i.dynamicAtlasesByKey.get(r):null;if(o){let e=i.derivedPolytopesByKey.get(o.materialKey)??[],t=e.length>0?[...o.polytopes,...e]:o.polytopes;if(!t.length)return;a.set(n,{materialId:n,materialKey:o.materialKey,accuracyTier:o.accuracyTier,polytopes:t}),i.materialIdToKey.set(n,o.materialKey);return}let s=at(t);if(!s)return;let c=ot(s),l=i.derivedPolytopesByKey.get(s.materialKey)??[],u=l.length>0?[...c,...l]:c;u.length&&(a.set(n,{materialId:n,materialKey:s.materialKey,accuracyTier:s.accuracyTier,polytopes:u}),i.materialIdToKey.set(n,s.materialKey))};if(n&&typeof n==`object`){let e=n instanceof Map?[...n.entries()]:Object.entries(n);for(let[t,n]of e)i.lastMaterialIdByKey.set(t,n),s(n,t)}for(let[e,t]of i.lastMaterialIdByKey.entries())s(t,e);let c=new Set([...lt,...i.seededKeys,...i.dynamicAtlasesByKey.keys(),...Array.isArray(t)?t:[]]);for(let e of c){let t=String(e||``).trim().toLowerCase();if(!t)continue;s(k(t),t);let n=i.dynamicAtlasesByKey.get(t);if(n?.materialKey){Number.isFinite(n.materialId)&&s(n.materialId,n.materialKey),s(k(n.materialKey),n.materialKey),s(k(n.materialKey.toLowerCase()),n.materialKey),n.formula&&(s(k(n.formula),n.formula),s(k(n.formula.toLowerCase()),n.formula));continue}let r=at(t);r?.materialKey&&(s(k(r.materialKey),r.materialKey),s(k(r.materialKey.toLowerCase()),r.materialKey))}let l=[...a.values()];if(l.length===0)return null;let u=o(l),d=i.generation+1;u.data[2]=d;let f=e.createBuffer({label:`ulg-tier1-polytope-atlas-bank-g${d}`,size:Math.max(64,u.data.byteLength),usage:tt.STORAGE|tt.COPY_DST});e.queue.writeBuffer(f,0,u.data),i.missReadbackBuffer||=e.createBuffer({label:`ulg-tier1-polytope-miss-receipt-readback`,size:ut,usage:tt.MAP_READ|tt.COPY_DST});let p=i.atlasBuffer;return i.atlasBuffer=f,i.generation=d,i.materialCount=u.materialCount,i.packedFloatCount=u.totalFloats,p&&dt(e,p),Object.freeze({schema:r,generation:i.generation,materialCount:i.materialCount,packedFloatCount:i.packedFloatCount})}function mt(e){let t=e?R(e):null,n=t?it.get(t):null;return!n||!n.atlasBuffer||n.materialCount<=0?Object.freeze({active:!1,generation:0,materialCount:0,atlasBuffer:null,missReadbackBuffer:null}):Object.freeze({active:!0,generation:n.generation,materialCount:n.materialCount,atlasBuffer:n.atlasBuffer,missReadbackBuffer:n.missReadbackBuffer})}function ht(e){let t=e?R(e):null,n=t?it.get(t):null;n&&(n.receiptCopyPending=!0)}async function gt(e){let t=e?R(e):null,n=t?it.get(t):null;if(!n||!n.receiptCopyPending||n.receiptPollInFlight||!n.missReadbackBuffer)return n?.lastReceipt??null;n.receiptCopyPending=!1,n.receiptPollInFlight=!0;try{await n.missReadbackBuffer.mapAsync(tt.MAP_READ);let t=new Uint32Array(n.missReadbackBuffer.getMappedRange().slice(0,ut));n.missReadbackBuffer.unmap();let i=t[1]>>>0,a=t[2]>>>0,o=t[3]>>>0,s=t[4]>>>0,c=new Float32Array(t.buffer),l=o?c[5]:0,u=o?c[6]:0,d=t[7]>>>0,f=t[8]>>>0,p=t[9]>>>0;n.cumulativeHits+=i,n.cumulativeMisses+=a,n.cumulativeApplied+=f,n.cumulativePhaseMismatches+=p;let m=null;if(a>0&&o&&Number.isFinite(l)&&l>0){let t=n.materialIdToKey.get(s)||null,r=Math.round(l/25)*25,i=Math.round(Math.log10(Math.max(1,u))*4),a=`${t||s}:${r}:${i}`;t&&!n.escalatedKeys.has(a)&&!n.escalationsInFlight.has(a)&&n.escalationsInFlight.size<2&&(n.escalationsInFlight.add(a),m=a,ct(e,{materialKey:t,temperatureK:l,pressurePa:Math.max(1,u)}).then(e=>{e?.escalated&&(n.escalatedKeys.add(a),n.escalationCount+=1,n.adoptedGenerations+=1)}).catch(e=>{n.lastEscalationError=String(e?.message||e)}).finally(()=>{n.escalationsInFlight.delete(a)}))}let h=Object.freeze({schema:r,atlasGeneration:d||n.generation,materialCount:n.materialCount,hits:i,misses:a,applied:f,phaseMismatches:p,cumulativeHits:n.cumulativeHits,cumulativeMisses:n.cumulativeMisses,cumulativeApplied:n.cumulativeApplied,cumulativePhaseMismatches:n.cumulativePhaseMismatches,missSample:o?Object.freeze({materialId:s,materialKey:n.materialIdToKey.get(s)??null,temperatureK:l,pressurePa:u}):null,triggeredEscalationKey:m,escalationCount:n.escalationCount,adoptedGenerations:n.adoptedGenerations});return n.lastReceipt=h,globalThis.__ulgPolytopeAtlasLiveStatus=h,h}catch{return n.lastReceipt}finally{n.receiptPollInFlight=!1}}async function _t(e,t=[`h2o`,`fe`,`na`,`cs`,`f`,`naoh`,`csf`,`n2`,`ar`,`h2`],{materialIdByKey:n=null}={}){if(!e||typeof e.createBuffer!=`function`)return null;let r=ft(e),i=[];for(let n of t){let t=String(n||``).trim().toLowerCase();if(!t||r.seededKeys.has(t))continue;let a=at(t);if(a)try{let n=await he(a),o=n?.gpuBundle?.packed?.data;o instanceof Float32Array&&o.length>0&&(ge(e,{materialKey:t,packedData:o,sourceFingerprint:`foundation-polytope:${a.closureHash}`,g6DebyeSamples:n.g6DebyeSamples??null}),r.seededKeys.add(t),i.push(a.materialKey))}catch{}}let a=pt(e,t,{materialIdByKey:n}),o=Object.freeze({schema:et,seededCount:r.seededKeys.size,seededMaterials:Object.freeze([...r.seededKeys]),newlySeeded:Object.freeze(i),polytopeBank:a,triadDeviceStatus:V(e)});return globalThis.__ulgFoundationPolytopeStatus=o,o}`${s}`;var vt=`peercompute.ulg.eshkol-law-ir-frontend.v1`,yt=new Set([...g,`set!`,`define-macro`,`call/cc`,`malloc`,`free`,`display`,`read`]),bt=new Set([`j`,`j_checked`,`j_raw`,`k0`,`eos_model`,`solid_flag`,`p_old`]),xt=Object.freeze([Object.freeze({id:`tait-eos-cavitation`,name:`Tait Liquid EOS (Zero-Gauge Cavitation)`,summary:`Canonical weakly-compressible liquid EOS with exact physical P >= 0 cavitation floor (γ = 7).`,gamma:7,source:`; Eshkol Law-IR: Canonical Tait EOS + Zero-Gauge Cavitation Floor
(define-law per-particle-tait-custom
  (params (gamma 7.0))
  (domain (j 0.25 4.0))
  (expr
    (max 0.0
      (* (/ k0 gamma)
         (- (pow (/ 1.0 j) gamma) 1.0)))))`}),Object.freeze({id:`mie-gruneisen-shock`,name:`Mie–Grüneisen Rankine–Hugoniot Shock EOS`,summary:`Nonlinear shock-wave EOS (U_s = c_0 + s u_p, s = 1.45) stiffening strongly under compression.`,gamma:1.45,source:`; Eshkol Law-IR: Stiff Mie-Gruneisen Rankine-Hugoniot Shock EOS
; eta = 1 - j (compression), s = gamma param (1.45 Hugoniot slope)
(define-law per-particle-mie-gruneisen-shock
  (params (gamma 1.45))
  (domain (j 0.25 4.0))
  (expr
    (let ((eta (clamp (- 1.0 j) 0.0 0.42))
          (denom (max 0.18 (- 1.0 (* gamma (clamp (- 1.0 j) 0.0 0.42))))))
      (max 0.0
        (/ (* k0 eta) (* denom denom))))))`}),Object.freeze({id:`stiffened-gas-liquid`,name:`Noble–Abel Stiffened-Gas EOS`,summary:`High-pressure industrial liquid EOS (γ = 4.4) with smooth acoustic modulus scaling.`,gamma:4.4,source:`; Eshkol Law-IR: Stiffened-Gas Condensed EOS (gamma = 4.4)
(define-law per-particle-stiffened-gas
  (params (gamma 4.4))
  (domain (j 0.25 4.0))
  (expr
    (max 0.0
      (* (/ k0 gamma)
         (- (pow (/ 1.0 j) gamma) 1.0)))))`}),Object.freeze({id:`polytropic-fluid`,name:`Isentropic Polytropic Soft-Fluid EOS`,summary:`Softer compressible fluid EOS (γ = 3.0) with gentler acoustic shock impedance.`,gamma:3,source:`; Eshkol Law-IR: Isentropic Polytropic Fluid EOS (gamma = 3.0)
(define-law per-particle-polytropic-eos
  (params (gamma 3.0))
  (domain (j 0.25 4.0))
  (expr
    (max 0.0
      (* (/ k0 gamma)
         (- (pow (/ 1.0 j) gamma) 1.0)))))`})]);function St(e){let t=[],n=0,r=e.length;for(;n<r;){let i=e[n];if(/\s/.test(i)){n+=1;continue}if(i===`;`){for(;n<r&&e[n]!==`
`;)n+=1;continue}if(i===`(`||i===`)`){t.push(i),n+=1;continue}let a=n;for(;n<r&&!/\s|[();]/.test(e[n]);)n+=1;t.push(e.slice(a,n))}return t}function Ct(e){let t=St(String(e??``));if(t.length===0)throw SyntaxError(`Empty Eshkol Law-IR source`);let n=0;function r(){if(n>=t.length)throw SyntaxError(`Unexpected end of Eshkol expression`);let e=t[n];if(n+=1,e===`(`){let e=[];for(;n<t.length&&t[n]!==`)`;)e.push(r());if(n>=t.length||t[n]!==`)`)throw SyntaxError(`Unclosed "(" in Eshkol expression`);return n+=1,e}if(e===`)`)throw SyntaxError(`Unexpected ")" in Eshkol expression`);if(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(e)){let t=Number(e);if(Number.isFinite(t))return t}return e}let i=r();if(n<t.length)throw SyntaxError(`Unexpected trailing token "${t[n]}" in Eshkol source`);return i}function wt(e,t,n){if(typeof e==`number`)return y(e);if(typeof e==`string`){if(yt.has(e)){let t=Error(`Law-IR rejected forbidden non-GPU symbol "${e}"`);throw t.code=`ERR_LAW_IR_UNSAFE_GPU_OP`,t}if(t.has(e))return t.get(e);if(e===`j`)return m(`j_checked`);if(bt.has(e))return m(e);if(n.has(e))return _(e);throw SyntaxError(`Unknown identifier "${e}" in Eshkol Law-IR expression (allowed: j, k0, ${[...n].join(`, `)})`)}if(!Array.isArray(e)||e.length===0)throw SyntaxError(`Empty S-expression "()" is not valid Law-IR`);let r=String(e[0]);if(yt.has(r)){let e=Error(`Law-IR rejected forbidden non-GPU op "${r}"`);throw e.code=`ERR_LAW_IR_UNSAFE_GPU_OP`,e}if(r===`let`){if(!Array.isArray(e[1])||e.length!==3)throw SyntaxError(`(let ((name expr) ...) body) syntax expected`);let r=new Map(t);for(let t of e[1]){if(!Array.isArray(t)||t.length!==2||typeof t[0]!=`string`)throw SyntaxError(`Invalid let binding pair`);r.set(t[0],wt(t[1],r,n))}return wt(e[2],r,n)}let i=e.slice(1).map(e=>wt(e,t,n));if(r===`+`||r===`add`){if(i.length<2)throw SyntaxError(`(+ a b ...) requires at least 2 arguments`);return i.reduce((e,t)=>p(`add`,e,t))}if(r===`*`||r===`mul`){if(i.length<2)throw SyntaxError(`(* a b ...) requires at least 2 arguments`);return i.reduce((e,t)=>p(`mul`,e,t))}if(r===`-`||r===`sub`){if(i.length===1)return h(`neg`,i[0]);if(i.length===2)return p(`sub`,i[0],i[1]);throw SyntaxError(`(- a b) requires 1 or 2 arguments`)}if(r===`/`||r===`div`){if(i.length!==2)throw SyntaxError(`(/ a b) requires 2 arguments`);return p(`div`,i[0],i[1])}if([`pow`,`min`,`max`].includes(r)){if(i.length!==2)throw SyntaxError(`(${r} a b) requires 2 arguments`);return p(r,i[0],i[1])}if([`sqrt`,`exp`,`log`,`sin`,`cos`,`abs`,`neg`].includes(r)){if(i.length!==1)throw SyntaxError(`(${r} x) requires 1 argument`);return h(r,i[0])}if(r===`clamp`){if(i.length!==3)throw SyntaxError(`(clamp x lo hi) requires 3 arguments`);return Object.freeze({op:`clamp`,arg:i[0],lo:i[1],hi:i[2]})}if(r===`select`||r===`if`){if(i.length!==3)throw SyntaxError(`(${r} cond whenTrue whenFalse) requires 3 arguments`);return Object.freeze({op:`select`,cond:i[0],whenTrue:i[1],whenFalse:i[2]})}let a={">":`gt`,"<":`lt`,">=":`ge`,"<=":`le`,"=":`eq`,and:`and`,or:`or`,gt:`gt`,lt:`lt`,ge:`ge`,le:`le`,eq:`eq`};if(a[r]){if(i.length!==2)throw SyntaxError(`(${r} a b) requires 2 arguments`);return p(a[r],i[0],i[1])}throw SyntaxError(`Unsupported Law-IR operator "${r}"`)}function Tt(e){return!e||typeof e!=`object`?`0.0`:e.op===`const`?Number.isInteger(e.value)?`${e.value}.0`:String(Number(e.value.toFixed(6))):e.op===`var`?e.name===`j_checked`?`j`:e.name:e.op===`param`?e.name:e.op===`neg`?`(- ${Tt(e.arg)})`:[`sqrt`,`exp`,`log`,`sin`,`cos`,`abs`].includes(e.op)?`(${e.op} ${Tt(e.arg)})`:e.op===`clamp`?`(clamp ${Tt(e.arg)} ${Tt(e.lo)} ${Tt(e.hi)})`:e.op===`select`?`(select ${Tt(e.cond)} ${Tt(e.whenTrue)} ${Tt(e.whenFalse)})`:`(${{add:`+`,sub:`-`,mul:`*`,div:`/`,gt:`>`,lt:`<`,ge:`>=`,le:`<=`,eq:`=`}[e.op]||e.op} ${Tt(e.left)} ${Tt(e.right)})`}function K(e,t={}){if(!e||typeof e!=`object`)return 0;switch(e.op){case`const`:return Number(e.value);case`var`:return Number(t[e.name]??(e.name===`j_checked`?t.j:0));case`param`:return Number(t[e.name]??t.gamma??7);case`neg`:return-K(e.arg,t);case`sqrt`:return Math.sqrt(Math.max(0,K(e.arg,t)));case`exp`:return Math.exp(K(e.arg,t));case`log`:return Math.log(Math.max(1e-12,K(e.arg,t)));case`sin`:return Math.sin(K(e.arg,t));case`cos`:return Math.cos(K(e.arg,t));case`abs`:return Math.abs(K(e.arg,t));case`add`:return K(e.left,t)+K(e.right,t);case`sub`:return K(e.left,t)-K(e.right,t);case`mul`:return K(e.left,t)*K(e.right,t);case`div`:return K(e.left,t)/K(e.right,t);case`pow`:return K(e.left,t)**+K(e.right,t);case`min`:return Math.min(K(e.left,t),K(e.right,t));case`max`:return Math.max(K(e.left,t),K(e.right,t));case`clamp`:{let n=K(e.arg,t);return Math.max(K(e.lo,t),Math.min(K(e.hi,t),n))}case`gt`:return+(K(e.left,t)>K(e.right,t));case`lt`:return+(K(e.left,t)<K(e.right,t));case`ge`:return+(K(e.left,t)>=K(e.right,t));case`le`:return+(K(e.left,t)<=K(e.right,t));case`eq`:return+(K(e.left,t)===K(e.right,t));case`select`:return K(e.cond,t)>.5?K(e.whenTrue,t):K(e.whenFalse,t);default:return 0}}function Et(e,{workgroupSize:t=64,includeEnvelopeWatch:n=!0}={}){let r=String(e??``).trim();if(!r)throw SyntaxError(`Law-IR source cannot be empty`);if(r.startsWith(`{`)){let e=JSON.parse(r);if(e?.schema!==`peercompute.ulg.law-ir.v1`)throw TypeError(`JSON Law-IR requires schema "${v}"`);let i=fe(e,{workgroupSize:t,includeEnvelopeWatch:n,requireExtendedDescriptor:!0});return Object.freeze({schema:vt,inputKind:`law-ir-json`,lawId:i.lawId,defaultGamma:7,jMin:Number(e.descriptor?.validityDomain?.jMin)||.25,jMax:Number(e.descriptor?.validityDomain?.jMax)||4,lawIr:e,compiled:i,pressureAst:null,derivativeAst:null,derivativeSexpr:`(symbolic-ad-embedded-in-ir)`})}let i=Ct(r),a=`custom-eshkol-eos-law`,o=7,s=.25,l=4,u=i,f=new Set([`gamma`]);if(Array.isArray(i)&&i[0]===`define-law`){if(typeof i[1]!=`string`)throw SyntaxError(`(define-law <id> ...) requires a law identifier`);a=i[1].replace(/[^a-zA-Z0-9_-]/g,`-`),u=null;for(let e=2;e<i.length;e+=1){let t=i[e];if(!(!Array.isArray(t)||t.length<2))if(t[0]===`params`)for(let e of t.slice(1))Array.isArray(e)&&typeof e[0]==`string`?(f.add(e[0]),e[0]===`gamma`&&Number.isFinite(Number(e[1]))&&(o=Number(e[1]))):typeof e==`string`&&f.add(e);else if(t[0]===`domain`)for(let e of t.slice(1))Array.isArray(e)&&e[0]===`j`&&e.length>=3&&(s=Math.max(.05,Number(e[1])||.25),l=Math.max(s+.1,Number(e[2])||4));else t[0]===`expr`&&(u=t[1])}if(u==null)throw SyntaxError(`(define-law ...) is missing an (expr ...) body`)}let h=c(wt(u,new Map,f)),g=c(d(h,`j_checked`)),_=Tt(g),b=`eval_${a.replace(/[^a-zA-Z0-9_]/g,`_`)}`,x=Object.freeze({schema:v,id:a,entryPoint:b,params:Object.freeze([`gamma`]),uniformBinding:0,resourceBindingTable:Object.freeze({"mls-mpm-mechanics":1}),receiptBinding:2,descriptor:Object.freeze({id:a,adapterMode:`cell-local`,spatialAuthority:`canonical-ss-epoch`,reads:Object.freeze([`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`mls-mpm-mechanics.restVolumeM3`,jLane:`mls-mpm-mechanics.volumeRatioJ`}),conservedQuantities:Object.freeze([`linear-momentum`]),validityDomain:Object.freeze({jMin:s,jMax:l,cavitationFloorGaugePa:0}),fallbackPolicy:`strict`}),body:Object.freeze([{op:`letRepresentedVolume`,name:`vol`,mode:`fromMechanics`},{op:`let`,name:`j_raw`,expr:{op:`representedVolumeField`,varName:`vol`,prop:`j`}},{op:`let`,name:`eos_model`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`eosModelId`}},{op:`let`,name:`solid_flag`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`solidFlag`}},{op:`let`,name:`k0`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`effectiveBulkModulusPa`}},{op:`let`,name:`p_old`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`resolvedAbsolutePressurePa`}},{op:`let`,name:`is_tait_liquid`,expr:Object.freeze({op:`select`,cond:p(`and`,p(`and`,p(`gt`,m(`eos_model`),y(.5)),p(`lt`,m(`eos_model`),y(1.5))),p(`and`,p(`lt`,m(`solid_flag`),y(.5)),p(`gt`,m(`k0`),y(0)))),whenTrue:y(1),whenFalse:y(0)})},{op:`let`,name:`j_checked`,expr:Object.freeze({op:`select`,cond:p(`gt`,m(`is_tait_liquid`),y(.5)),whenTrue:m(`j_raw`),whenFalse:y(1)})},{op:`envelopeCheck`,expr:m(`j_checked`),min:s,max:l,policy:`strict`},{op:`let`,name:`p_raw`,expr:h},{op:`letDerivative`,name:`dp_dj`,ofVar:`p_raw`,wrtVar:`j_checked`},{op:`let`,name:`p_gauge`,expr:p(`max`,y(0),m(`p_raw`))},{op:`let`,name:`p_abs_out`,expr:p(`add`,m(`p_gauge`),y(101325))},{op:`let`,name:`p_out`,expr:Object.freeze({op:`select`,cond:p(`gt`,m(`is_tait_liquid`),y(.5)),whenTrue:m(`p_abs_out`),whenFalse:m(`p_old`)})},{op:`laneWrite`,resource:`mls-mpm-mechanics`,field:`resolvedAbsolutePressurePa`,expr:m(`p_out`)}])}),S=fe(x,{workgroupSize:t,includeEnvelopeWatch:n,requireExtendedDescriptor:!0});return Object.freeze({schema:vt,inputKind:`eshkol-sexpr`,lawId:a,defaultGamma:o,jMin:s,jMax:l,lawIr:x,compiled:S,pressureAst:h,derivativeAst:g,derivativeSexpr:_})}function Dt(e,{k0Pa:t=22e8,gamma:n=null,samples:r=49}={}){let i=n!=null&&Number.isFinite(Number(n))?Number(n):e?.defaultGamma??7,a=[];for(let n=0;n<r;n+=1){let o=.72+n/Math.max(1,r-1)*.56,s={j:o,j_checked:o,k0:t,gamma:i},c=e?.pressureAst?K(e.pressureAst,s):0,l=Math.max(0,Number.isFinite(c)?c:0),u=e?.derivativeAst?K(e.derivativeAst,s):0;a.push({j:Number(o.toFixed(4)),pGaugePa:l,dpDjPa:Number.isFinite(u)?u:0})}return a}var Ot=`peercompute.ulg.compiled-law-ir-live-runtime.v1`,kt=`ulg-law-ir-hotswap-v1`,At=f.length,jt=i(f,`volumeRatioJ`).scalarIndex,Mt=i(f,`restVolumeM3`).scalarIndex,Nt=i(f,`solidFlag`).scalarIndex,Pt=i(f,`effectiveBulkModulusPa`).scalarIndex,Ft=i(f,`eosModelId`).scalarIndex,It=i(f,`resolvedAbsolutePressurePa`).scalarIndex,q=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),Lt=4,Rt=Symbol.for(`ulg.compiledLawIrLiveRuntimeByDevice.v1`),zt=globalThis[Rt]??=new WeakMap,Bt=null;function Vt(){return Bt||=fe(u(),{workgroupSize:64,includeEnvelopeWatch:!0,requireExtendedDescriptor:!0}),Bt}function Ht(e){if(!e||typeof e.createShaderModule!=`function`||typeof e.createBindGroupLayout!=`function`||typeof e.createPipelineLayout!=`function`||typeof e.createComputePipeline!=`function`||typeof e.createBindGroup!=`function`||typeof e.createBuffer!=`function`)return null;let t=R(e),n=zt.get(t);if(n)return n;let r=Vt(),i=globalThis.GPUShaderStage?.COMPUTE??Lt,a=e.createShaderModule({label:`ulg-live-law-ir-${r.lawId}`,code:r.wgsl}),o=e.createBindGroupLayout({label:`ulg-live-law-ir-${r.lawId}-bgl`,entries:r.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:i,buffer:{type:e.buffer.type}}))}),s=e.createComputePipeline({label:`ulg-live-law-ir-${r.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:a,entryPoint:r.entryPoint}}),c=e.createBuffer({label:`ulg-live-law-ir-params`,size:32,usage:q.UNIFORM|q.COPY_DST}),l=e.createBuffer({label:`ulg-live-law-ir-receipt`,size:32,usage:q.STORAGE|q.COPY_SRC|q.COPY_DST}),u=e.createBuffer({label:`ulg-live-law-ir-receipt-readback`,size:32,usage:q.MAP_READ|q.COPY_DST});e.queue.writeBuffer(l,0,new Uint32Array(8));let d={compiled:r,module:a,bindGroupLayout:o,pipeline:s,paramsBuffer:c,receiptBuffer:l,readbackBuffer:u,lastParamsKey:``,dispatchCount:0,receiptCopiedCount:0,lastReceiptWords:null,readbackInFlight:!1,receiptDirtyForReadback:!1,isCustomOverride:!1,overrideGamma:null,hotSwapGeneration:0,sourceText:null,derivativeSexpr:null,lastGateReport:null};return zt.set(t,d),d}function Ut(e,t,{mechanicsBuffer:n,particleCount:r,generation:i=1,gamma:a=7}={}){let o=Math.trunc(Number(r)||0);if(!t||!n||o<=0||globalThis.__ulgDisableLiveLawIrDispatch===!0)return!1;let s=Ht(e);if(!s)return!1;let c=Math.max(1,Math.trunc(Number(i)||1))>>>0,l=s.isCustomOverride&&Number.isFinite(Number(s.overrideGamma))&&Number(s.overrideGamma)>0?Number(s.overrideGamma):Number.isFinite(Number(a))&&Number(a)>0?Number(a):7,u=`${o}:${c}:${l}:${s.hotSwapGeneration}`;if(s.lastParamsKey!==u){let t=new ArrayBuffer(32),n=new Uint32Array(t),r=new Float32Array(t);n[0]=o>>>0,n[1]=c,n[2]=0,n[3]=0,r[4]=l,e.queue.writeBuffer(s.paramsBuffer,0,t),s.lastParamsKey=u}let d=F(e,{label:`ulg-live-law-ir-bg-g${s.hotSwapGeneration}`,layout:s.bindGroupLayout,entries:[{binding:0,resource:{buffer:s.paramsBuffer}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:s.receiptBuffer}}]});return t.setPipeline(s.pipeline),t.setBindGroup(0,d),t.dispatchWorkgroups(Math.max(1,Math.ceil(o/64))),s.dispatchCount+=1,!0}async function Wt(e,t,{gamma:n=null,dryRunOnly:r=!1}={}){let i=Ht(e);if(!i)return Object.freeze({ok:!1,stage:`device`,error:`No compatible WebGPU device available`});let a=null;try{if(a=typeof t==`string`?Et(t):t,!a?.compiled?.wgsl)throw TypeError(`Expected Eshkol S-expression string or compiled frontend object`)}catch(e){return Object.freeze({ok:!1,stage:`compile`,error:e?.message||String(e),code:e?.code||`ERR_LAW_IR_COMPILE`})}let o=a.compiled,s=Number.isFinite(Number(n))&&Number(n)>0?Number(n):Number.isFinite(Number(a.defaultGamma))&&Number(a.defaultGamma)>0?Number(a.defaultGamma):7,c=globalThis.GPUShaderStage?.COMPUTE??Lt,l=null,u=null,d=null;try{if(l=e.createShaderModule({label:`ulg-live-law-ir-cand-${o.lawId}`,code:o.wgsl}),typeof l.getCompilationInfo==`function`){let e=((await l.getCompilationInfo())?.messages||[]).filter(e=>e.type===`error`);if(e.length>0)return Object.freeze({ok:!1,stage:`wgsl-compile`,error:e.map(e=>`L${e.lineNum}: ${e.message}`).join(`; `),compiled:o})}u=e.createBindGroupLayout({label:`ulg-live-law-ir-cand-${o.lawId}-bgl`,entries:o.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:c,buffer:{type:e.buffer.type}}))}),d=e.createComputePipeline({label:`ulg-live-law-ir-cand-${o.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),compute:{module:l,entryPoint:o.entryPoint}})}catch(e){return Object.freeze({ok:!1,stage:`pipeline`,error:e?.message||String(e),compiled:o})}let f=new Float32Array(16*At),p=[.82,.88,.94,.98,1,1.05,1.15,1.25,.9,.95,1,1.1,.85,.92,.95,1.02];for(let e=0;e<16;e+=1){let t=e*At;f[t+jt]=p[e],f[t+Mt]=1e-6,f[t+Pt]=22e8,e===14?(f[t+Nt]=1,f[t+Ft]=1,f[t+It]=123456):e===15?(f[t+Nt]=0,f[t+Ft]=2,f[t+It]=101325):(f[t+Nt]=0,f[t+Ft]=1,f[t+It]=0)}let m=e.createBuffer({label:`ulg-law-ir-gate-params`,size:32,usage:q.UNIFORM|q.COPY_DST}),h=e.createBuffer({label:`ulg-law-ir-gate-mech`,size:f.byteLength,usage:q.STORAGE|q.COPY_DST|q.COPY_SRC}),g=e.createBuffer({label:`ulg-law-ir-gate-mech-read`,size:f.byteLength,usage:q.MAP_READ|q.COPY_DST}),_=e.createBuffer({label:`ulg-law-ir-gate-rec`,size:32,usage:q.STORAGE|q.COPY_DST|q.COPY_SRC}),v=e.createBuffer({label:`ulg-law-ir-gate-rec-read`,size:32,usage:q.MAP_READ|q.COPY_DST});try{let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([16,1,0,0]),new Float32Array(n,16,1).set([s]),e.queue.writeBuffer(m,0,n),e.queue.writeBuffer(h,0,f),e.queue.writeBuffer(_,0,new Uint32Array(8));let c=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:_}}]}),p=e.createCommandEncoder({label:`ulg-law-ir-gate-run`}),y=p.beginComputePass({label:`ulg-law-ir-gate-pass`});y.setPipeline(d),y.setBindGroup(0,c),y.dispatchWorkgroups(1),y.end(),p.copyBufferToBuffer(h,0,g,0,f.byteLength),p.copyBufferToBuffer(_,0,v,0,32),e.queue.submit([p.finish()]),await Promise.all([g.mapAsync(q.MAP_READ),v.mapAsync(q.MAP_READ)]);let b=new Float32Array(g.getMappedRange().slice(0)),x=Array.from(new Uint32Array(v.getMappedRange().slice(0)));g.unmap(),v.unmap();let S=b[0*At+It],C=b[4*At+It],w=b[7*At+It],T=b[14*At+It],E=b[15*At+It],D=[];(x[4]??0)>0&&D.push(`nonFiniteViolations=${x[4]}`),(x[5]??0)>0&&D.push(`debtCount=${x[5]}`),(!Number.isFinite(S)||!(S>101325))&&D.push(`compressed P_abs(J=0.82) must exceed ambient 101325 Pa (got ${S})`),(!Number.isFinite(w)||w<101324.999)&&D.push(`cavitated P_abs(J=1.25) violated P_abs >= 101325 Pa ambient cavitation floor (got ${w})`),Math.abs(T-123456)>.001&&D.push(`solid row pressure mutated (${T} !== 123456)`),Math.abs(E-101325)>.001&&D.push(`gas row pressure mutated (${E} !== 101325)`);let O=Object.freeze({passed:D.length===0,failures:Object.freeze(D),lawId:o.lawId,wgslFingerprint:o.fingerprint,gamma:s,pCompressedPa:S,pAmbientPa:C,pCavitatedPa:w,solidPreserved:Math.abs(T-123456)<=.001,gasPreserved:Math.abs(E-101325)<=.001,receipt:Object.freeze({hits:x[0]??0,nonFiniteViolations:x[4]??0,debtCount:x[5]??0}),derivativeSexpr:a.derivativeSexpr||null});return O.passed?(r||(i.compiled=o,i.module=l,i.bindGroupLayout=u,i.pipeline=d,i.isCustomOverride=!0,i.overrideGamma=s,i.hotSwapGeneration+=1,i.lastParamsKey=``,i.sourceText=typeof t==`string`?t:null,i.derivativeSexpr=a.derivativeSexpr||null,i.lastGateReport=O,e.queue.writeBuffer(i.receiptBuffer,0,new Uint32Array(8))),Object.freeze({ok:!0,swapped:!r,hotSwapGeneration:i.hotSwapGeneration,gateReport:O,compiled:o})):Object.freeze({ok:!1,stage:`gpu-invariant-gate`,error:`GPU Invariant Gate rejected law: ${D.join(`; `)}`,gateReport:O,compiled:o})}finally{for(let e of[m,h,g,_,v])try{e.destroy()}catch{}}}function Gt(e){let t=e?zt.get(R(e)):null;if(!t)return Object.freeze({ok:!0,reverted:!1});let n=Vt(),r=globalThis.GPUShaderStage?.COMPUTE??Lt,i=e.createShaderModule({label:`ulg-live-law-ir-${n.lawId}`,code:n.wgsl}),a=e.createBindGroupLayout({label:`ulg-live-law-ir-${n.lawId}-bgl`,entries:n.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:r,buffer:{type:e.buffer.type}}))}),o=e.createComputePipeline({label:`ulg-live-law-ir-${n.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[a]}),compute:{module:i,entryPoint:n.entryPoint}});return t.compiled=n,t.module=i,t.bindGroupLayout=a,t.pipeline=o,t.isCustomOverride=!1,t.overrideGamma=null,t.hotSwapGeneration+=1,t.lastParamsKey=``,t.sourceText=null,t.derivativeSexpr=null,t.lastGateReport=null,e.queue.writeBuffer(t.receiptBuffer,0,new Uint32Array(8)),Object.freeze({ok:!0,reverted:!0,lawId:n.lawId,hotSwapGeneration:t.hotSwapGeneration})}function Kt(e,t){let n=e?zt.get(R(e)):null;return!n||!t||n.readbackInFlight?!1:(t.copyBufferToBuffer(n.receiptBuffer,0,n.readbackBuffer,0,32),n.receiptCopiedCount+=1,n.receiptDirtyForReadback=!0,!0)}function qt(e){let t=e?zt.get(R(e)):null;return Object.freeze(t?{schema:Ot,active:t.dispatchCount>0,dispatchedOnGpu:t.dispatchCount>0,liveDispatchCount:t.dispatchCount,lawId:t.compiled.lawId,wgslFingerprint:t.compiled.fingerprint,gpuShaderModuleValidated:!0,isCustomOverride:t.isCustomOverride===!0,overrideGamma:t.overrideGamma,hotSwapGeneration:t.hotSwapGeneration,derivativeSexpr:t.derivativeSexpr,lastGateReport:t.lastGateReport,lastReceiptWords:t.lastReceiptWords}:{schema:Ot,active:!1,dispatchedOnGpu:!1,liveDispatchCount:0,lawId:`per-particle-tait-eos-cavitation-ad`,wgslFingerprint:null,gpuShaderModuleValidated:!1,lastReceiptWords:null})}var Jt=`peercompute.ulg.universal-material-a3.v1`,Yt=Object.freeze({EMPTY:0,DIRECT_HETEROGENEOUS:1,FIT_NOW:2,LOOKUP:3,DIRECT_REFUSED:4}),Xt=Object.freeze({LOOKUP:0,DIRECT:1,DIRECT_DEBT:2}),J=Object.freeze({exactEvaluations:0,lookups:1,fits:2,refusedFits:3,directRegions:4,debt:5,adoptions:6,invalidMembers:7,verifyViolations:8,verifyMaxRelErrBits:9,verifyChecked:10}),Zt=Object.freeze([`Fe97Ni3`,`Fe70Cr19Ni11`,`Cu`,`Nb3Sn`,`NbTi`,`REBCO`,`W`,`Ni71Mo16Cr7Fe5`,`Zr97_5Nb2_5`,`C_graphite`,`UO2`,`B4C`,`FLiBe`,`H2O`,`C_coal`,`Nb`]);function Qt(e=Zt){let t=Array.isArray(e)&&e.length>0?e:Zt,n=[],r=new Float32Array(t.length*28),i=new Map;for(let e=0;e<t.length;e+=1){let r=String(t[e]),a=ke(r);i.set(r,e),i.set(r.toLowerCase(),e),a.key&&i.set(a.key,e);let o=+!!a.isMetal,s=+(a.bondClass===`ionic-eutectic-salt`),c=+(a.bondClass===`fluid`||a.bondClass===`vapor-mie`||a.bondClass===`molecular-covalent`),l=Math.max(10,Number(a.rhoSolid)||1e3),u=Math.max(10,Number(a.rhoLiquid)||l*.92),d=Math.max(.05,(Number(a.bulkModulusPa)||2e9)*1e-9),f=Math.max(0,(Number(a.shearModulusPa)||0)*1e-9),p=Math.max(0,Number(a.yieldMPa)||0),m=Math.max(14,Number(a.meltTempK)||273.15),h=Math.max(m+20,Number(a.boilTempK)||m*1.8),g=Math.max(80,Number(a.cpJKgK)||500),_=Math.max(.02,Number(a.thermalCondWMK)||1),v=Math.max(1,(Number(a.latentHeatFusionJKg)||1e5)*.001),y=Number(a.latentHeatVapJKg)||Number(a.latentHeatVapJPerKg)||Number(a.latentHeatVaporizationJPerKg),b=Number.isFinite(y)&&y>1e3?y*.001:Math.max(50,10.5*8.31446*h/Math.max(.002,Number(a.molarMassKgMol)||.056)*.001),x=Math.max(40,Number(a.debyeTempK)||300),S=Math.max(.2,Number(a.gruneisenGamma)||1.5),C=Math.max(1e-5,Number(a.viscLiquidPaS)||.001),w=Math.max(1e-12,Number(a.electricalConductivitySPerM)||1e-6),T=Math.max(0,Number(a.tc0K)||0),E=Math.max(0,Number(a.bc2T)||0),D=0;T>1&&E>.2&&(D=Math.min(25e3,Math.max(350,22*E*Math.sqrt(T)*(T>40?1.8:1))));let O=a.family===`element`,ee=o>.5?O?95:5.5:1,te=Math.max(0,Number(a.curieOrNeelTempK)||0),k=a.magneticPhase===`ferromagnetic`&&te>50?Math.max(20,Math.min(1800,Number(a.relativePermeability)||450)):Math.max(.999,Number(a.relativePermeability)||1),A=Array.isArray(a.f0Rgb)?(a.f0Rgb[0]+a.f0Rgb[1]+a.f0Rgb[2])/3:.15,re=Math.max(.03,Math.min(.97,1-A)),j=Math.max(.002,Number(a.molarMassKgMol)||.056),M=Math.max(.002,Number(a.meanAtomicMassKgMol)||j),ae=o>.5?Math.max(11e3,Math.min(4e4,m*10.76)):a.bondClass===`porous-coal`?14400:Math.max(11500,Math.min(34e3,m*9.5)),oe=Array.isArray(a.constituents)&&a.constituents.length>0?a.constituents:[{key:a.key||r,moleFrac:1}],N=[],P=0;for(let e of oe){let t=Math.max(0,Number(e.moleFrac)||0);if(t<=0)continue;let n=ie(e.key);if(n>=1&&n<=118)N.push({key:e.key,z:n,w:t}),P+=t;else{let n=me(e.key),r=Object.entries(n?.counts||{});if(r.length>0)for(let[e,n]of r){let r=ie(e);if(r>=1&&r<=118&&n>0){let i=t*n;N.push({key:e,z:r,w:i}),P+=i}}}}let se=l*602214076e15/M*1e-6,ce=a.isotopicEnrichment&&typeof a.isotopicEnrichment==`object`?a.isotopicEnrichment:null,F=0,I=0,L=0;for(let e of N){let t=e.z,n=Number(ne[t-1])||pe(t),r=Math.max(1,Math.round(n)),i=Math.max(0,r-t),a=se*(P>1e-9?e.w/P:0),o=B(r)+1.15,s=1+20/r**2.3,c=Math.min(35,4*Math.PI*o*o*.01*s),l=Math.max(0,de(t,i)),u=Math.exp(-.95*l),d=z(t,r),f=Math.max(0,z(t,r+1)-d),p=.035*(r/10)**1.38*u*(t%2==1?1.75:1)*(1+Math.max(0,f-3.5)*.28),m=ce?.[e.key]||null,h=Number.isFinite(Number(m?.lightIsotopeFrac))?Math.max(0,Number(m.lightIsotopeFrac)):Math.max(0,r-n);if(t>=3&&t<=5&&t%2==1&&h>.005){let e=Math.exp(-.35*Math.max(0,t-2));p+=650*h*e}let g=t*t/Math.max(1,r),_=g>35.1?18*Math.min(2.5,g-35.1):0;L+=a*c*1e-24,F+=a*(p+.35*_)*1e-24,I+=a*_*1e-24}F=Math.max(1e-4,Math.min(12,F)),I=Math.max(0,Math.min(4,I)),L=Math.max(.02,Math.min(4,L)),n.push(Object.freeze({index:e,id:r,formula:a.formula,name:a.name,rhoSolid:l,rhoLiquid:u,K_GPa:d,G_GPa:f,yieldMPa:p,meltTempK:m,boilTempK:h,cpJKgK:g,thermalCondWMK:_,latentHeatFusionKJKg:v,latentHeatVapKJKg:b,debyeTempK:x,gruneisenGamma:S,viscLiquidPaS:C,sigma300SPerM:w,rrr:ee,tc0K:T,bc2T:E,jc0MAM2:D,curieTempK:te,muR0:k,emissivity0:re,actTempK:ae,molarMassKgMol:j,isMetal:o>.5,isIonicMelt:s>.5,isMolecularFluid:c>.5,sigA:F,sigF:I,sigS:L}))}let a=r;for(let e=0;e<n.length;e+=1){let t=n[e],r=e*7*4;a[r+0]=t.rhoSolid,a[r+1]=t.rhoLiquid,a[r+2]=t.K_GPa,a[r+3]=t.G_GPa,a[r+4]=t.yieldMPa,a[r+5]=t.meltTempK,a[r+6]=t.boilTempK,a[r+7]=t.cpJKgK,a[r+8]=t.thermalCondWMK,a[r+9]=t.latentHeatFusionKJKg,a[r+10]=t.debyeTempK,a[r+11]=t.gruneisenGamma,a[r+12]=t.viscLiquidPaS,a[r+13]=t.sigma300SPerM,a[r+14]=t.rrr,a[r+15]=t.tc0K,a[r+16]=t.bc2T,a[r+17]=t.jc0MAM2,a[r+18]=t.curieTempK,a[r+19]=t.muR0,a[r+20]=t.emissivity0,a[r+21]=t.actTempK,a[r+22]=t.molarMassKgMol,a[r+23]=t.isMetal?1:t.isIonicMelt?2:t.isMolecularFluid?3:0,a[r+24]=t.sigA,a[r+25]=t.sigF,a[r+26]=t.sigS,a[r+27]=t.latentHeatVapKJKg}return Object.freeze({schema:Jt,count:n.length,matVec4s:7,rows:Object.freeze(n),indexById:i,data:a})}var $t=`
struct UniversalMatRow {
  // [rhoS, rhoL, K_GPa, G_GPa]
  m0: vec4<f32>,
  // [yieldMPa, meltK, boilK, cp]
  m1: vec4<f32>,
  // [kTh, dhFusKJ, thetaD, grunG]
  m2: vec4<f32>,
  // [viscL, sigma300, rrr, tc0]
  m3: vec4<f32>,
  // [bc2, jc0MAM2, tCurie, muR0]
  m4: vec4<f32>,
  // [eps0, actTempK, molarMass, matClass (0=ceramic/cov, 1=metal, 2=ionic-salt, 3=molecular-fluid)]
  m5: vec4<f32>,
  // [sigA, sigF, sigS, dhVapKJ]
  m6: vec4<f32>,
};

struct UniversalPropPack {
  mech: vec4<f32>,   // [K_GPa, G_GPa, sigma_y_MPa, log10_visc_Pa_s]
  thermo: vec4<f32>, // [cp_J_kgK, k_th_W_mK, alpha_V_1e6_perK, h_kJ_kg]
  em: vec4<f32>,     // [log10_sigma_S_m, J_c_MA_m2, mu_r_rel, emissivity_01]
  react: vec4<f32>,  // [log10_arrhenius_rate, sigma_a_neut, sigma_f_neut, sigma_s_neut]
};

// Clausius-Clapeyron pressure-dependent boiling temperature T_boil(P) from Gate 1-2 T_b(1 atm) & h_vap
fn ulg_t_boil_p(mat: UniversalMatRow, log10_p_pa: f32) -> f32 {
  let tb1 = max(20.0, mat.m1.z);
  let p_ratio = pow(10.0, clamp(log10_p_pa - 5.0057, -3.0, 4.0));
  let h_vap_j = max(5.0e4, mat.m6.w * 1000.0);
  let r_spec = 8.31446 / max(0.002, mat.m5.z);
  let inv_tb = (1.0 / tb1) - (r_spec / h_vap_j) * log(max(1.0e-3, p_ratio));
  return clamp(1.0 / max(1.0e-5, inv_tb), tb1 * 0.55, tb1 * 2.45);
}

// Fail-closed discrete physical regime tag: forces A3 to drop to DIRECT_HETEROGENEOUS across
// ANY material boundary, solid/liquid/gas phase change, superconducting quench, Curie point,
// or chemical activation threshold!
fn ulg_material_regime_tag(mat: UniversalMatRow, mat_id: u32, x: vec3<f32>) -> u32 {
  let t_k = clamp(x.x, 1.0, 25000.0);
  let log10_p = clamp(x.y, 1.0, 12.0);
  let b_t = max(0.0, x.z);

  let tm = max(14.0, mat.m1.y);
  let tb = ulg_t_boil_p(mat, log10_p);

  // Phase id: 0 = solid, 1 = melt-transition band, 2 = liquid, 3 = boil-transition band, 4 = vapor/gas
  var phase_id = 0u;
  if (t_k >= tb * 1.015) {
    phase_id = 4u;
  } else if (t_k >= tb * 0.985) {
    phase_id = 3u;
  } else if (t_k >= tm * 1.015) {
    phase_id = 2u;
  } else if (t_k >= tm * 0.985) {
    phase_id = 1u;
  }

  // Superconducting state: 0 = normal, 1 = transition band near T_c(B), 2 = deep superconducting
  var sc_id = 0u;
  let tc0 = mat.m3.w;
  let bc2 = mat.m4.x;
  if (tc0 > 1.0 && bc2 > 0.2) {
    let b_frac = b_t / bc2;
    if (b_frac < 0.995) {
      let tc_b = tc0 * pow(max(1.0e-4, 1.0 - b_frac), 0.59);
      if (t_k < tc_b * 0.92) {
        sc_id = 2u;
      } else if (t_k < tc_b * 1.06) {
        sc_id = 1u;
      }
    }
  }

  // Ferromagnetic Curie state: 0 = non-magnetic/above Curie, 1 = Curie transition band, 2 = ferromagnetic
  var mag_id = 0u;
  let t_curie = mat.m4.z;
  if (t_curie > 50.0) {
    if (t_k < t_curie * 0.93) {
      mag_id = 2u;
    } else if (t_k < t_curie * 1.05) {
      mag_id = 1u;
    }
  }

  // Chemical activation state: 0 = cold/inert, 1 = Arrhenius reaction active
  let act_k = max(300.0, mat.m5.y);
  let rxn_id = select(0u, 1u, t_k >= act_k * 0.90);

  return (mat_id & 0xffu) | ((phase_id & 0x7u) << 8u) | ((sc_id & 0x3u) << 11u) | ((mag_id & 0x3u) << 13u) | ((rxn_id & 0x1u) << 15u);
}

// First-principles GPU evaluation of ALL 16 material properties for any ULG material row at (T_K, log10_P_Pa, B_T)!
fn eval_ulg_material_all_props_direct(mat: UniversalMatRow, x: vec3<f32>) -> UniversalPropPack {
  let t_k = clamp(x.x, 1.5, 25000.0);
  let log10_p = clamp(x.y, 1.0, 12.0);
  let p_pa = pow(10.0, log10_p);
  let b_t = max(0.0, x.z);

  let rho_s = mat.m0.x;
  let rho_l = mat.m0.y;
  let k0_gpa = mat.m0.z;
  let g0_gpa = mat.m0.w;
  let sy0_mpa = mat.m1.x;
  let tm = max(14.0, mat.m1.y);
  let tb = ulg_t_boil_p(mat, log10_p);
  let cp_ref = mat.m1.w;
  let k_th_ref = mat.m2.x;
  let dh_fus_kj = mat.m2.y;
  let theta_d = max(40.0, mat.m2.z);
  let grun_g = mat.m2.w;
  let visc_l0 = mat.m3.x;
  let sigma300 = max(1.0e-12, mat.m3.y);
  let rrr = max(1.0, mat.m3.z);
  let tc0 = mat.m3.w;
  let bc2 = mat.m4.x;
  let jc0 = mat.m4.y;
  let t_curie = mat.m4.z;
  let mu_r0 = max(0.999, mat.m4.w);
  let eps0 = mat.m5.x;
  let act_k = max(300.0, mat.m5.y);
  let molar_m = max(0.002, mat.m5.z);
  let mat_cls = i32(round(mat.m5.w)); // 0=ceramic, 1=metal, 2=ionic-salt, 3=molecular-fluid

  let is_solid = t_k < tm;
  let is_gas = t_k >= tb;
  let is_liquid = !is_solid && !is_gas;

  // ---- 1. THERMODYNAMIC & CALORIC (Debye-Einstein Cp, Grüneisen alpha_V, Cumulative Enthalpy) ----
  let td_ratio = t_k / theta_d;
  // Smooth Debye-Einstein heat-capacity factor: ~ (T/Theta_D)^3 at cryogenic T, -> 1.0 at T >= Theta_D!
  let x3 = td_ratio * td_ratio * td_ratio;
  let debye_f = clamp((19.5 * x3) / (1.0 + 19.5 * x3), 0.0005, 1.0);
  let anharm = 1.0 + 0.08 * clamp(t_k / max(300.0, tm), 0.0, 1.8);
  var cp_val = cp_ref * debye_f * anharm;
  if (is_liquid) { cp_val = cp_ref * 1.12; }
  else if (is_gas) { cp_val = max(cp_ref * 0.52, (3.5 * 8.31446) / molar_m); }

  // Cumulative third-law specific enthalpy h(T) [kJ/kg] (H(0 K) = 0, strictly positive & C^inf, plus latent plateaus)
  let t_sol_end = min(t_k, tm);
  let h_sol = (cp_ref * 0.001) * t_sol_end * (0.65 + 0.35 * debye_f);
  let h_melt = select(0.0, dh_fus_kj, !is_solid);
  let h_liq = select(0.0, (cp_ref * 1.12 * 0.001) * max(0.0, min(t_k, tb) - tm), !is_solid);
  let h_vap = select(0.0, mat.m6.w + (cp_val * 0.001) * max(0.0, t_k - tb), is_gas);
  let h_kj_kg = h_sol + h_melt + h_liq + h_vap;

  // ---- 2. MECHANICAL / ELASTO-PLASTIC / FLUID VISCOSITY ----
  let t_hom = clamp(t_k / tm, 0.0, 1.0);
  let p_gpa = p_pa * 1.0e-9;
  var k_gpa = k0_gpa;
  var g_gpa = g0_gpa;
  var sy_mpa = sy0_mpa;
  var visc_pa_s = 1.0e9;

  if (is_solid) {
    // Mie-Grüneisen pressure stiffening + thermal elastic softening approaching T_melt
    let soft = clamp(1.0 - 0.32 * t_hom * t_hom, 0.45, 1.05);
    k_gpa = (k0_gpa + 3.8 * p_gpa) * soft;
    g_gpa = g0_gpa * clamp(1.0 - 0.44 * t_hom * t_hom, 0.25, 1.05);
    sy_mpa = sy0_mpa * clamp(1.0 - pow(t_hom, 2.2), 0.02, 1.12);
    visc_pa_s = 1.0e8 * clamp(1.0 - 0.9 * t_hom * t_hom, 0.05, 1.0);
  } else if (is_liquid) {
    k_gpa = max(0.4, k0_gpa * 0.18 + 4.0 * p_gpa);
    g_gpa = 0.0;
    sy_mpa = 0.0;
    // Andrade liquid viscosity: eta(T) = eta_0 * exp(E_v * (1/T - 1/T_ref))
    let t_ref_l = tm * 1.12;
    let e_v = clamp(2.8 * tm, 450.0, 4200.0);
    visc_pa_s = clamp(visc_l0 * exp(clamp(e_v * (1.0 / t_k - 1.0 / t_ref_l), -5.0, 6.0)), 5.0e-5, 50.0);
  } else {
    // Ideal / real gas compressibility K = gamma * P, Chapman-Enskog viscosity ~ sqrt(T)
    k_gpa = max(1.0e-7, 1.33 * p_gpa);
    g_gpa = 0.0;
    sy_mpa = 0.0;
    visc_pa_s = clamp(1.8e-5 * sqrt(t_k / 300.0) * sqrt(molar_m / 0.028), 2.0e-6, 5.0e-4);
  }

  let alpha_v_1e6 = select(
    clamp((grun_g * rho_s * cp_val) / max(1.0e7, k_gpa * 1.0e9) * 1.0e6, 0.5, 450.0),
    clamp((1.0e6 / t_k), 50.0, 12000.0),
    is_gas
  );

  // ---- 3. ELECTROMAGNETIC, CONDUCTIVITY & SUPERCONDUCTING CRITICAL SURFACE ----
  var sigma_s_m = sigma300;
  if (mat_cls == 1) {
    // Bloch-Grüneisen phonon scattering + Matthiessen residual impurity (RRR) + Kohler magnetoresistance!
    let rho300 = 1.0 / sigma300;
    let rho_res = rho300 / rrr;
    let x_bg = t_k / theta_d;
    // Exact asymptotic Bloch-Grüneisen scaling: (T/Theta_D)^5 for T << Theta_D, linear T for T >= 0.4 Theta_D
    let x4 = x_bg * x_bg * x_bg * x_bg;
    let f_bg = x4 / (0.0256 + x4);
    let rho_ph = rho300 * (t_k / 300.0) * f_bg * select(1.0, 2.1, is_liquid);
    let rho_zero_b = max(1.0e-12, rho_res + rho_ph);
    // Kohler magnetoresistance: Delta_rho / rho_0 ~ (B / (rho_0 * 1e9))^1.6 in cryogenic high-RRR Cu!
    let kohler_x = clamp((b_t * 1.8e-9) / rho_zero_b, 0.0, 18.0);
    let rho_tot = rho_zero_b * (1.0 + select(0.0, 0.045 * pow(max(1.0e-6, kohler_x), 1.55), kohler_x > 1.0e-6));
    sigma_s_m = select(1.0 / max(1.0e-12, rho_tot), 1.0e-4, is_gas);
  } else if (mat_cls == 2) {
    // Ionic eutectic salt (e.g. FLiBe): insulating solid -> conductive Arrhenius ionic melt above T_melt!
    let ionic_act = exp(clamp(-3600.0 * (1.0 / t_k - 1.0 / max(400.0, tm * 1.25)), -12.0, 3.0));
    sigma_s_m = select(select(1.0e-6 * ionic_act, sigma300 * ionic_act, is_liquid), 1.0e-5, is_gas);
  } else {
    // Ceramic / semiconductor / molecular fluid: thermal carrier activation
    let sc_act = exp(clamp(-4200.0 * (1.0 / t_k - 1.0 / 300.0), -14.0, 6.0));
    sigma_s_m = clamp(sigma300 * sc_act, 1.0e-14, 1.0e5);
  }

  // Exact BCS / WHH / Kim-Anderson superconducting critical current density J_c(T, B) [MA/m^2]
  var jc_ma_m2 = 0.0;
  if (tc0 > 1.0 && bc2 > 0.2 && is_solid) {
    let b_frac = b_t / bc2;
    if (b_frac < 0.999) {
      let tc_b = tc0 * pow(max(1.0e-5, 1.0 - b_frac), 0.59);
      if (t_k < tc_b) {
        let t_r = t_k / max(0.5, tc_b);
        let t_rem = max(0.0, 1.0 - t_r * t_r);
        jc_ma_m2 = select(0.0, jc0 * pow(max(1.0e-6, t_rem), 1.5) * max(0.0, 1.0 - b_frac), t_rem > 1.0e-6);
      }
    }
  }

  // Wiedemann-Franz electronic + Slack phonon thermal conductivity k_th(T, B) [W/mK]
  var k_th_val = k_th_ref;
  if (mat_cls == 1 && !is_gas) {
    let lorenz = 2.443e-8;
    let k_wf = lorenz * t_k * sigma_s_m;
    let k_ph = max(1.5, k_th_ref * 0.12) * clamp(300.0 / max(60.0, t_k), 0.15, 3.0) * debye_f;
    k_th_val = clamp(k_wf + k_ph, 0.5, 4500.0);
  } else if (is_solid) {
    // Phonon lattice Umklapp decay k_ph ~ 1/T at high T, T^3 freeze-out at low T
    k_th_val = clamp(k_th_ref * debye_f * clamp(300.0 / max(80.0, t_k), 0.18, 2.5), 0.05, 800.0);
  } else if (is_liquid) {
    k_th_val = clamp(k_th_ref * 0.85, 0.08, 120.0);
  } else {
    k_th_val = clamp(0.025 * sqrt(t_k / 300.0), 0.005, 0.45);
  }

  // Stoner / Curie-Weiss magnetic permeability mu_r(T, B) (ferromagnetism vanishes smoothly above T_Curie!)
  var mu_r = mu_r0;
  if (t_curie > 50.0) {
    if (t_k < t_curie) {
      let c_rem = max(1.0e-6, 1.0 - t_k / t_curie);
      let m_sat = pow(c_rem, 0.36);
      // B-field saturation of ferromagnetic domain alignment: mu_r -> 1 as B >> B_sat (~2 T)
      let b_sat_drop = 1.0 / (1.0 + b_t * b_t * 0.35);
      mu_r = 1.0 + (mu_r0 - 1.0) * m_sat * b_sat_drop;
    } else {
      mu_r = 1.0 + 0.002 * (t_curie / max(10.0, t_k - t_curie + 12.0));
    }
  }

  // Hagen-Rubens metallic thermal emissivity rises with sqrt(T / sigma(T))
  let eps_val = select(
    eps0,
    clamp(eps0 * sqrt(clamp(sigma300 / max(1.0, sigma_s_m), 0.05, 25.0)), 0.02, 0.94),
    mat_cls == 1
  );

  // ---- 4. CHEMICAL ARRHENIUS & NUCLEAR MACROSCOPIC CROSS-SECTIONS ----
  let arr_log10 = clamp(-0.4342945 * (act_k / t_k), -40.0, 0.0);
  let rho_rel = select(select(rho_l / rho_s, clamp(p_pa / (1.013e5 * (t_k / 300.0)), 1.0e-4, 1.0), is_gas), 1.0, is_solid);
  // Doppler resonance broadening of neutron absorption Sigma_a(T, rho)
  let doppler = 1.0 + 0.00055 * (sqrt(t_k) - sqrt(300.0));
  let sig_a = mat.m6.x * rho_rel * doppler;
  let sig_f = mat.m6.y * rho_rel;
  let sig_s = mat.m6.z * rho_rel;

  var out: UniversalPropPack;
  out.mech = vec4<f32>(k_gpa, g_gpa, sy_mpa, log(max(1.0e-10, visc_pa_s)) * 0.4342945);
  out.thermo = vec4<f32>(cp_val, k_th_val, alpha_v_1e6, h_kj_kg);
  out.em = vec4<f32>(log(max(1.0e-14, sigma_s_m)) * 0.4342945, jc_ma_m2, mu_r, eps_val);
  out.react = vec4<f32>(arr_log10, sig_a, sig_f, sig_s);
  return out;
}
`;function en({regionCapacity:e}){return`
${$t}

struct UniA3Params {
  region_count: u32,
  member_count: u32,
  mat_count: u32,
  held_out_per_axis: u32,
  // [margin, rel_tol, safety_factor, verify_slack]
  fit_cfg: vec4<f32>,
  // [tol_T_K, tol_log10P, tol_B_T, policy_f32 (0=async, 1=strict)]
  tols: vec4<f32>,
};

// Member input: 2 vec4<f32> per carrier/solid cell (32 bytes):
//   x_state = [T_K, log10_P_Pa, B_tesla, unused]
//   ids     = [bitcast<f32>(region_id), bitcast<f32>(mat_id), stress_ratio_01, unused]
struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: UniA3Params;
@group(0) @binding(1) var<storage, read> members: array<UniA3Member>;
@group(0) @binding(2) var<storage, read> mat_lut: array<UniversalMatRow>;
@group(0) @binding(3) var<storage, read_write> control: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> region_state: array<u32>;
@group(0) @binding(5) var<storage, read_write> coeff_table: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> out_props: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> out_meta: array<vec4<f32>>;

const PI: f32 = 3.14159265358979;
const N0: u32 = 4u;
const N1: u32 = 3u;
const N2: u32 = 3u;
const TERMS: u32 = 36u;
const REC_V4: u32 = 146u;
const ENV_W: u32 = 12u;
const ST_W: u32 = 8u;
const ENV_BASE: u32 = 16u;
const DEBT_BASE: u32 = 16u + ${e}u * ENV_W;

fn a3_key(v: f32) -> u32 {
  let b = bitcast<u32>(v);
  return select(b ^ 0x80000000u, ~b, (b & 0x80000000u) != 0u);
}

fn a3_unkey(k: u32) -> f32 {
  return bitcast<f32>(select(~k, k ^ 0x80000000u, (k & 0x80000000u) != 0u));
}

fn a3_finite(v: f32) -> bool {
  return abs(v) <= 3.4028234e38;
}

fn a3_cheb4(t: f32) -> vec4<f32> {
  let t2 = 2.0 * t * t - 1.0;
  let t3 = 2.0 * t * t2 - t;
  return vec4<f32>(1.0, t, t2, t3);
}

fn a3_cheb3(t: f32) -> vec3<f32> {
  return vec3<f32>(1.0, t, 2.0 * t * t - 1.0);
}

fn a3_expand_axis(lo: f32, hi: f32, tol: f32) -> vec2<f32> {
  let span = max(hi - lo, min(tol * 0.05, max(abs(hi) * 0.02, 1.0e-3)));
  let pad = span * params.fit_cfg.x;
  return vec2<f32>(lo - pad, hi + pad);
}

fn a3_member_regime(m: UniA3Member) -> u32 {
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let base_reg = ulg_material_regime_tag(mat_lut[mat_id], mat_id, m.x_state.xyz);
  // Yield-onset guard: stress_ratio >= 0.85 drops region out of homogeneous elastic lookup!
  let yld_flag = select(0u, 1u, m.ids.z >= 0.85);
  return base_reg | (yld_flag << 16u);
}

@compute @workgroup_size(64)
fn clear_a3_regions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let r = gid.x;
  if (r >= params.region_count) { return; }
  let eb = ENV_BASE + r * ENV_W;
  for (var a = 0u; a < 3u; a = a + 1u) {
    atomicStore(&control[eb + a], 0xffffffffu);
    atomicStore(&control[eb + 3u + a], 0u);
  }
  atomicStore(&control[eb + 6u], 0u);          // member count
  atomicStore(&control[eb + 7u], 0xffffffffu); // regime min
  atomicStore(&control[eb + 8u], 0u);          // regime max
  atomicStore(&control[eb + 9u], 0u);          // non-finite flag
  atomicStore(&control[DEBT_BASE + r], 0u);
}

@compute @workgroup_size(64)
fn accumulate_a3_envelopes(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m = members[m_idx];
  let r = bitcast<u32>(m.ids.x);
  if (r >= params.region_count) {
    atomicAdd(&control[${J.invalidMembers}u], 1u);
    return;
  }
  let eb = ENV_BASE + r * ENV_W;
  let xs = m.x_state.xyz;
  for (var a = 0u; a < 3u; a = a + 1u) {
    let v = xs[a];
    if (!a3_finite(v)) { atomicOr(&control[eb + 9u], 1u); }
    atomicMin(&control[eb + a], a3_key(v));
    atomicMax(&control[eb + 3u + a], a3_key(v));
  }
  let reg = a3_member_regime(m);
  atomicMin(&control[eb + 7u], reg);
  atomicMax(&control[eb + 8u], reg);
  atomicAdd(&control[eb + 6u], 1u);
}

@compute @workgroup_size(64)
fn plan_a3_regions(@builtin(global_invocation_id) gid: vec3<u32>) {
  let r = gid.x;
  if (r >= params.region_count) { return; }
  let eb = ENV_BASE + r * ENV_W;
  let sb = r * ST_W;
  region_state[sb + 4u] = 0u;

  let cnt = atomicLoad(&control[eb + 6u]);
  if (cnt == 0u) {
    region_state[sb + 2u] = ${Yt.EMPTY}u;
    return;
  }

  let reg_min = atomicLoad(&control[eb + 7u]);
  let reg_max = atomicLoad(&control[eb + 8u]);
  let nan_flag = atomicLoad(&control[eb + 9u]);
  // Transition bands (phase 1/3, sc 1, mag 1, or yield_flag == 1) NEVER fit across transition!
  let ph_bits = (reg_min >> 8u) & 0x7u;
  let sc_bits = (reg_min >> 11u) & 0x3u;
  let mg_bits = (reg_min >> 13u) & 0x3u;
  let yl_bits = (reg_min >> 16u) & 0x1u;
  let in_transition = (ph_bits == 1u) || (ph_bits == 3u) || (sc_bits == 1u) || (mg_bits == 1u) || (yl_bits == 1u);

  let lo = vec3<f32>(
    a3_unkey(atomicLoad(&control[eb + 0u])),
    a3_unkey(atomicLoad(&control[eb + 1u])),
    a3_unkey(atomicLoad(&control[eb + 2u]))
  );
  let hi = vec3<f32>(
    a3_unkey(atomicLoad(&control[eb + 3u])),
    a3_unkey(atomicLoad(&control[eb + 4u])),
    a3_unkey(atomicLoad(&control[eb + 5u]))
  );

  var homogeneous = (nan_flag == 0u) && (reg_min == reg_max) && !in_transition;
  if ((hi.x - lo.x) > params.tols.x || (hi.y - lo.y) > params.tols.y || (hi.z - lo.z) > params.tols.z) {
    homogeneous = false;
  }

  if (!homogeneous) {
    region_state[sb + 2u] = ${Yt.DIRECT_HETEROGENEOUS}u;
    atomicAdd(&control[${J.directRegions}u], 1u);
    return;
  }

  // Reuse accepted fit if same regime AND envelope fits strictly inside existing Chebyshev box!
  let rec_base = r * REC_V4;
  if (region_state[sb + 0u] == 1u && region_state[sb + 3u] == reg_min) {
    let box_lo = coeff_table[rec_base + 0u].xyz;
    let box_hi = coeff_table[rec_base + 1u].xyz;
    let inside = (lo.x >= box_lo.x && hi.x <= box_hi.x)
      && (lo.y >= box_lo.y && hi.y <= box_hi.y)
      && (lo.z >= box_lo.z && hi.z <= box_hi.z);
    if (inside) {
      region_state[sb + 2u] = ${Yt.LOOKUP}u;
      return;
    }
    // Envelope drifted outside box -> union-expand if union fits within homogeneity tol, else re-center tightly on new window!
    let u_lo = min(lo, box_lo);
    let u_hi = max(hi, box_hi);
    let use_union = (u_hi.x - u_lo.x <= params.tols.x)
      && (u_hi.y - u_lo.y <= params.tols.y)
      && (u_hi.z - u_lo.z <= params.tols.z);
    let fit_lo = select(lo, u_lo, use_union);
    let fit_hi = select(hi, u_hi, use_union);
    let ex0 = a3_expand_axis(fit_lo.x, fit_hi.x, params.tols.x);
    let ex1 = a3_expand_axis(fit_lo.y, fit_hi.y, params.tols.y);
    let ex2 = a3_expand_axis(fit_lo.z, fit_hi.z, params.tols.z);
    coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
    coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
    region_state[sb + 2u] = ${Yt.FIT_NOW}u;
    return;
  }

  let ex0 = a3_expand_axis(lo.x, hi.x, params.tols.x);
  let ex1 = a3_expand_axis(lo.y, hi.y, params.tols.y);
  let ex2 = a3_expand_axis(lo.z, hi.z, params.tols.z);
  coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
  coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
  region_state[sb + 2u] = ${Yt.FIT_NOW}u;
}

var<workgroup> wg_a: array<vec4<f32>, 36>;
var<workgroup> wg_b: array<vec4<f32>, 36>;
var<workgroup> wg_go: u32;
var<workgroup> wg_flags: atomic<u32>;
var<workgroup> wg_max_rel: atomic<u32>;

fn a3_node_pos(ts: vec3<f32>, lo: vec3<f32>, hi: vec3<f32>) -> vec3<f32> {
  return lo + (ts + vec3<f32>(1.0)) * (hi - lo) * 0.5;
}

fn a3_eval_wg_vec4(ts: vec3<f32>) -> vec4<f32> {
  let c0 = a3_cheb4(ts.x);
  let c1 = a3_cheb3(ts.y);
  let c2 = a3_cheb3(ts.z);
  var sum = vec4<f32>(0.0);
  for (var i = 0u; i < N0; i = i + 1u) {
    let wi = c0[i];
    for (var j = 0u; j < N1; j = j + 1u) {
      let wij = wi * c1[j];
      let base_ij = (i * N1 + j) * N2;
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + wg_a[base_ij + k] * (wij * c2[k]);
      }
    }
  }
  return sum;
}

fn a3_eval_table_vec4(coeff_base: u32, ts: vec3<f32>) -> vec4<f32> {
  let c0 = a3_cheb4(ts.x);
  let c1 = a3_cheb3(ts.y);
  let c2 = a3_cheb3(ts.z);
  var sum = vec4<f32>(0.0);
  for (var i = 0u; i < N0; i = i + 1u) {
    let wi = c0[i];
    for (var j = 0u; j < N1; j = j + 1u) {
      let wij = wi * c1[j];
      let base_ij = coeff_base + (i * N1 + j) * N2;
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + coeff_table[base_ij + k] * (wij * c2[k]);
      }
    }
  }
  return sum;
}

fn a3_pick_channel(pack: UniversalPropPack, ch: u32) -> vec4<f32> {
  if (ch == 0u) { return pack.mech; }
  if (ch == 1u) { return pack.thermo; }
  if (ch == 2u) { return pack.em; }
  return pack.react;
}

// One @workgroup_size(64) workgroup per homogeneous region!
// Fits ALL 4 vec4 property channels (16 material properties!) simultaneously via 3D tensor DCT
// and validates every single channel on held-out interior & face points before accepting!
@compute @workgroup_size(64)
fn fit_a3_regions_multi(
  @builtin(workgroup_id) wid: vec3<u32>,
  @builtin(local_invocation_id) lid_v: vec3<u32>
) {
  let r = wid.x;
  let lid = lid_v.x;
  if (r >= params.region_count) { return; }
  let sb = r * ST_W;
  if (lid == 0u) {
    wg_go = select(0u, 1u, region_state[sb + 2u] == ${Yt.FIT_NOW}u);
    atomicStore(&wg_flags, 0u);
    atomicStore(&wg_max_rel, 0u);
  }
  if (workgroupUniformLoad(&wg_go) == 0u) { return; }

  let rec_base = r * REC_V4;
  let box_lo4 = coeff_table[rec_base + 0u];
  let box_hi4 = coeff_table[rec_base + 1u];
  let lo = box_lo4.xyz;
  let hi = box_hi4.xyz;
  let regime = bitcast<u32>(box_lo4.w);
  let mat_id = min(params.mat_count - 1u, regime & 0xffu);
  let mat = mat_lut[mat_id];

  // Sample all 36 tensor Chebyshev nodes ONCE -> evaluate all 16 properties in one direct call!
  var my_pack: UniversalPropPack;
  if (lid < TERMS) {
    let i0 = lid / (N1 * N2);
    let i1 = (lid / N2) % N1;
    let i2 = lid % N2;
    let ts = vec3<f32>(
      cos(PI * (f32(i0) + 0.5) / f32(N0)),
      cos(PI * (f32(i1) + 0.5) / f32(N1)),
      cos(PI * (f32(i2) + 0.5) / f32(N2))
    );
    let xp = a3_node_pos(ts, lo, hi);
    let node_reg = ulg_material_regime_tag(mat, mat_id, xp);
    if (node_reg != (regime & 0xffffu)) {
      atomicOr(&wg_flags, 1u); // Expanded box crossed a phase/quench/Curie/reaction boundary -> refuse!
    }
    my_pack = eval_ulg_material_all_props_direct(mat, xp);
    atomicAdd(&control[${J.exactEvaluations}u], 1u);
  }
  workgroupBarrier();

  // Held-out validation lattice (2^3 = 8 interior + 6 face centers = 14 held-out checks per channel!)
  let ho_n = 14u;
  var ho_ts = vec3<f32>(0.0);
  var ho_pack: UniversalPropPack;
  if (lid < ho_n) {
    if (lid < 8u) {
      let b0 = f32(lid & 1u);
      let b1 = f32((lid >> 1u) & 1u);
      let b2 = f32((lid >> 2u) & 1u);
      ho_ts = vec3<f32>(mix(-0.55, 0.55, b0), mix(-0.55, 0.55, b1), mix(-0.55, 0.55, b2));
    } else {
      let f_i = lid - 8u;
      let sgn = select(-1.0, 1.0, (f_i & 1u) == 1u);
      let ax = f_i >> 1u;
      if (ax == 0u) { ho_ts = vec3<f32>(sgn, 0.0, 0.0); }
      else if (ax == 1u) { ho_ts = vec3<f32>(0.0, sgn, 0.0); }
      else { ho_ts = vec3<f32>(0.0, 0.0, sgn); }
    }
    let xh = a3_node_pos(ho_ts, lo, hi);
    let ho_reg = ulg_material_regime_tag(mat, mat_id, xh);
    if (ho_reg != (regime & 0xffffu)) {
      atomicOr(&wg_flags, 1u);
    }
    ho_pack = eval_ulg_material_all_props_direct(mat, xh);
    atomicAdd(&control[${J.exactEvaluations}u], 1u);
  }
  workgroupBarrier();

  // Transform & validate each of the 4 vec4 channels (all 16 material properties!)
  for (var ch = 0u; ch < 4u; ch = ch + 1u) {
    if (lid < TERMS) {
      wg_a[lid] = a3_pick_channel(my_pack, ch);
    }
    workgroupBarrier();

    // Axis 0 (N0 = 4, stride = N1*N2 = 9)
    if (lid < TERMS) {
      let s_idx = lid % 9u;
      let j = (lid / 9u) % N0;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N0; k = k + 1u) {
        sum = sum + wg_a[k * 9u + s_idx] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N0));
      }
      wg_b[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N0));
    }
    workgroupBarrier();

    // Axis 1 (N1 = 3, stride = N2 = 3)
    if (lid < TERMS) {
      let s_idx = lid % 3u;
      let j = (lid / 3u) % N1;
      let o = lid / 9u;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N1; k = k + 1u) {
        sum = sum + wg_b[(o * N1 + k) * 3u + s_idx] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N1));
      }
      wg_a[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N1));
    }
    workgroupBarrier();

    // Axis 2 (N2 = 3, stride = 1)
    if (lid < TERMS) {
      let j = lid % N2;
      let o = lid / N2;
      var sum = vec4<f32>(0.0);
      for (var k = 0u; k < N2; k = k + 1u) {
        sum = sum + wg_a[o * N2 + k] * cos(PI * f32(j) * (f32(k) + 0.5) / f32(N2));
      }
      wg_b[lid] = sum * (select(2.0, 1.0, j == 0u) / f32(N2));
    }
    workgroupBarrier();

    if (lid < TERMS) {
      wg_a[lid] = wg_b[lid];
      coeff_table[rec_base + 2u + ch * TERMS + lid] = wg_b[lid];
    }
    workgroupBarrier();

    // Held-out validation across all 4 scalar lanes of this channel!
    if (lid < ho_n) {
      let pred = a3_eval_wg_vec4(ho_ts);
      let truth = a3_pick_channel(ho_pack, ch);
      let diff = abs(pred - truth);
      let denom = max(abs(truth), vec4<f32>(1.0e-3));
      let rel4 = diff / denom;
      let rel_m = max(max(rel4.x, rel4.y), max(rel4.z, rel4.w));
      if (!a3_finite(rel_m)) {
        atomicOr(&wg_flags, 2u);
      } else {
        atomicMax(&wg_max_rel, bitcast<u32>(rel_m));
      }
    }
    workgroupBarrier();
  }

  if (lid == 0u) {
    let flags = atomicLoad(&wg_flags);
    let max_rel = bitcast<f32>(atomicLoad(&wg_max_rel));
    let bound = max_rel * params.fit_cfg.z;
    if (flags == 0u && max_rel <= params.fit_cfg.y) {
      coeff_table[rec_base + 1u].w = bound;
      region_state[sb + 0u] = 1u;
      region_state[sb + 2u] = ${Yt.LOOKUP}u;
      region_state[sb + 3u] = regime;
      region_state[sb + 5u] = region_state[sb + 5u] + 1u;
      atomicAdd(&control[${J.fits}u], 1u);
    } else {
      region_state[sb + 0u] = 0u;
      region_state[sb + 2u] = ${Yt.DIRECT_REFUSED}u;
      atomicAdd(&control[${J.refusedFits}u], 1u);
    }
  }
}

@compute @workgroup_size(64)
fn evaluate_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m = members[m_idx];
  let r = bitcast<u32>(m.ids.x);
  let ob = m_idx * 4u;
  if (r >= params.region_count) {
    // Fail-closed sentinel for unmapped or inactive members: zero properties & source code 3.0 (>= 2.5)!
    out_props[ob + 0u] = vec4<f32>(0.0);
    out_props[ob + 1u] = vec4<f32>(0.0);
    out_props[ob + 2u] = vec4<f32>(0.0);
    out_props[ob + 3u] = vec4<f32>(0.0);
    out_meta[m_idx] = vec4<f32>(3.0, f32(r), 0.0, 0.0);
    return;
  }
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let mat = mat_lut[mat_id];
  let reg = a3_member_regime(m);

  var use_lookup = false;
  var is_debt = false;
  var ts = vec3<f32>(0.0);
  var rec_base = 0u;
  var err_bound = 0.0;

  if (r < params.region_count) {
    let sb = r * ST_W;
    let act = region_state[sb + 2u];
    if (act == ${Yt.LOOKUP}u && region_state[sb + 0u] == 1u) {
      rec_base = r * REC_V4;
      let box_lo = coeff_table[rec_base + 0u].xyz;
      let box_hi = coeff_table[rec_base + 1u].xyz;
      let xs = m.x_state.xyz;
      let in_box = (xs.x >= box_lo.x && xs.x <= box_hi.x)
        && (xs.y >= box_lo.y && xs.y <= box_hi.y)
        && (xs.z >= box_lo.z && xs.z <= box_hi.z);
      if (in_box && reg == region_state[sb + 3u]) {
        use_lookup = true;
        err_bound = coeff_table[rec_base + 1u].w;
        let span = max(box_hi - box_lo, vec3<f32>(1.0e-6));
        ts = clamp(((xs - box_lo) / span) * 2.0 - vec3<f32>(1.0), vec3<f32>(-1.0), vec3<f32>(1.0));
      } else {
        // Member stepped outside accepted Chebyshev envelope -> NEVER extrapolate! Evaluate directly & record debt!
        is_debt = true;
        atomicAdd(&control[DEBT_BASE + r], 1u);
        atomicAdd(&control[${J.debt}u], 1u);
      }
    }
  }

  if (use_lookup) {
    out_props[ob + 0u] = a3_eval_table_vec4(rec_base + 2u + 0u * TERMS, ts);
    out_props[ob + 1u] = a3_eval_table_vec4(rec_base + 2u + 1u * TERMS, ts);
    out_props[ob + 2u] = a3_eval_table_vec4(rec_base + 2u + 2u * TERMS, ts);
    out_props[ob + 3u] = a3_eval_table_vec4(rec_base + 2u + 3u * TERMS, ts);
    out_meta[m_idx] = vec4<f32>(f32(${Xt.LOOKUP}u), f32(r), f32(reg), err_bound);
    atomicAdd(&control[${J.lookups}u], 1u);
  } else {
    let pack = eval_ulg_material_all_props_direct(mat, m.x_state.xyz);
    out_props[ob + 0u] = pack.mech;
    out_props[ob + 1u] = pack.thermo;
    out_props[ob + 2u] = pack.em;
    out_props[ob + 3u] = pack.react;
    let src_code = select(${Xt.DIRECT}u, ${Xt.DIRECT_DEBT}u, is_debt);
    out_meta[m_idx] = vec4<f32>(f32(src_code), f32(r), f32(reg), 0.0);
    atomicAdd(&control[${J.exactEvaluations}u], 1u);
  }
}

@compute @workgroup_size(64)
fn verify_a3_members(@builtin(global_invocation_id) gid: vec3<u32>) {
  let m_idx = gid.x;
  if (m_idx >= params.member_count) { return; }
  let m_meta = out_meta[m_idx];
  if (m_meta.x > 0.5) { return; } // Only verify A3 LOOKUP hits against exact direct Gate 1-2 evaluation!

  let m = members[m_idx];
  let mat_id = min(params.mat_count - 1u, bitcast<u32>(m.ids.y));
  let truth = eval_ulg_material_all_props_direct(mat_lut[mat_id], m.x_state.xyz);
  let ob = m_idx * 4u;

  var max_rel = 0.0;
  for (var ch = 0u; ch < 4u; ch = ch + 1u) {
    let pred = out_props[ob + ch];
    let exact = a3_pick_channel(truth, ch);
    let rel4 = abs(pred - exact) / max(abs(exact), vec4<f32>(1.0e-3));
    max_rel = max(max_rel, max(max(rel4.x, rel4.y), max(rel4.z, rel4.w)));
  }

  atomicAdd(&control[${J.verifyChecked}u], 1u);
  atomicMax(&control[${J.verifyMaxRelErrBits}u], bitcast<u32>(max_rel));
  let allowed = max(params.fit_cfg.y, m_meta.w) * max(1.0, params.fit_cfg.w);
  if (max_rel > allowed) {
    atomicAdd(&control[${J.verifyViolations}u], 1u);
  }
}
`}var tn=`
struct PackParams {
  // xyz = domain_min, w = particle_count_f32
  pmin: vec4<f32>,
  // xyz = inv_span, w = region_dim_f32 (e.g. 4.0 -> 4x4x4 = 64 G4 spatial regions)
  pinv: vec4<f32>,
  // x = ambient_log10_p_pa, y = ambient_b_t, z = max_regions_f32, w = max_mats_f32
  penv: vec4<f32>,
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

struct LocalPart {
  lpos_m: vec4<f32>,
  pmeta: vec4<f32>, // z = mat_idx
};

struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};

@group(0) @binding(0) var<uniform> pu: PackParams;
@group(0) @binding(1) var<storage, read> wparts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> lparts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> mat_map: array<u32>;
@group(0) @binding(4) var<storage, read_write> members_out: array<UniA3Member>;

@compute @workgroup_size(64)
fn pack_a3_from_dynamics(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = u32(pu.pmin.w);
  if (i >= n) { return; }
  let wp = wparts[i];
  let lp = lparts[i];
  let rdim = max(1.0, pu.pinv.w);
  let uvw = clamp((wp.pos_r.xyz - pu.pmin.xyz) * pu.pinv.xyz, vec3<f32>(0.0), vec3<f32>(0.999));
  let gx = u32(uvw.x * rdim);
  let gy = u32(uvw.y * rdim);
  let gz = u32(uvw.z * rdim);
  let rd = u32(rdim);
  let reg_id = min(u32(pu.penv.z) - 1u, (gz * rd + gy) * rd + gx);
  let dyn_mat = u32(max(0.0, round(lp.pmeta.z)));
  let mapped = min(u32(pu.penv.w) - 1u, mat_map[min(63u, dyn_mat)]);
  let temp_k = clamp(wp.thermo.x, 1.5, 25000.0);
  let damage = clamp(wp.thermo.z, 0.0, 1.0);
  var out: UniA3Member;
  out.x_state = vec4<f32>(temp_k, pu.penv.x, pu.penv.y, 0.0);
  out.ids = vec4<f32>(bitcast<f32>(reg_id), bitcast<f32>(mapped), damage, 0.0);
  members_out[i] = out;
}
`;function nn(t,{materialIds:n=Zt,regionCapacity:r=64,memberCapacity:i=16384,margin:a=.22,relativeTolerance:o=5e-4,safetyFactor:s=2,verifySlack:c=1.25,tolerances:l=[80,.85,2.5],label:u=`ulg-universal-material-a3`}={}){if(!t||typeof t.createBuffer!=`function`)throw TypeError(`createUniversalMaterialA3SamplerWebGpu requires a live WebGPU GPUDevice`);let d=Qt(n),f=Math.max(1,Math.trunc(r)),p=Math.max(64,Math.trunc(i)),m=new e({name:u,maxKeys:4}),h=m.reserve({key:`universal-a3-epoch`,consumerId:`epoch:0`});if(!h.ok)throw Error(`G5 reservation rejected: ${h.reason}`);m.commit(h.token,{admissionId:`universal-a3-init:0`});let g={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128},_=globalThis.GPUMapMode?.READ??1,v=t.createBuffer({label:`${u}-u`,size:48,usage:g.UNIFORM|g.COPY_DST}),y=t.createBuffer({label:`${u}-members`,size:p*32,usage:g.STORAGE|g.COPY_DST}),b=t.createBuffer({label:`${u}-mat-lut`,size:d.data.byteLength,usage:g.STORAGE|g.COPY_DST});t.queue.writeBuffer(b,0,d.data);let x=16+f*12+f,S=t.createBuffer({label:`${u}-control`,size:x*4,usage:g.STORAGE|g.COPY_SRC|g.COPY_DST}),C=t.createBuffer({label:`${u}-region-state`,size:f*8*4,usage:g.STORAGE|g.COPY_SRC|g.COPY_DST}),w=t.createBuffer({label:`${u}-coeff-table`,size:f*146*16,usage:g.STORAGE|g.COPY_DST}),T=t.createBuffer({label:`${u}-out-props`,size:p*4*16,usage:g.STORAGE|g.COPY_SRC}),E=t.createBuffer({label:`${u}-out-meta`,size:p*16,usage:g.STORAGE|g.COPY_SRC}),D=t.createBuffer({label:`${u}-counter-stage`,size:64,usage:g.MAP_READ|g.COPY_DST}),O=t.createBuffer({label:`${u}-region-stage`,size:f*8*4,usage:g.MAP_READ|g.COPY_DST}),ee=en({regionCapacity:f}),te=[L(0,`uniform`),L(1,`read-only-storage`),L(2,`read-only-storage`),L(3,`storage`),L(4,`storage`),L(5,`storage`),L(6,`storage`),L(7,`storage`)],k=e=>P(t,{cacheKey:`ulg.universal-material-a3.v2:${f}:${e}`,label:`${u}-${e}`,code:ee,entryPoint:e,bindings:te}),ne=k(`clear_a3_regions`),A=k(`accumulate_a3_envelopes`),re=k(`plan_a3_regions`),ie=k(`fit_a3_regions_multi`),j=k(`evaluate_a3_members`),M=k(`verify_a3_members`),ae=t.createBuffer({label:`${u}-pack-u`,size:48,usage:g.UNIFORM|g.COPY_DST}),oe=t.createBuffer({label:`${u}-mat-map`,size:256,usage:g.STORAGE|g.COPY_DST}),N=new Uint32Array(64);for(let e=0;e<64;e+=1)N[e]=Math.min(d.count-1,e);t.queue.writeBuffer(oe,0,N);let se=P(t,{cacheKey:`ulg.universal-material-a3.pack-dynamics.v1`,label:`${u}-pack-dynamics`,code:tn,entryPoint:`pack_a3_from_dynamics`,bindings:[L(0,`uniform`),L(1,`read-only-storage`),L(2,`read-only-storage`),L(3,`read-only-storage`),L(4,`storage`)]}),ce=new WeakMap,I=new Float32Array(12);function le(e){let n=new Uint32Array(64);for(let t=0;t<Math.min(64,e.length);t+=1)n[t]=Math.max(0,Math.min(d.count-1,Math.trunc(e[t]??0)));t.queue.writeBuffer(oe,0,n)}function R(e,{worldPartsBuf:n,localPartsBuf:r,particleCount:i,domainMin:a=[-5,-5,-5],domainMax:o=[5,5,5],ambientLog10P:s=5.0057,ambientBT:c=0,regionDim:l=4,pass:m=null}){if(ge||!n||!r)return;let h=Math.min(p,Math.max(1,Math.trunc(i))),g=Math.max(1,Math.min(4,Math.trunc(l)));I[0]=a[0],I[1]=a[1],I[2]=a[2],I[3]=h,I[4]=1/Math.max(.001,o[0]-a[0]),I[5]=1/Math.max(.001,o[1]-a[1]),I[6]=1/Math.max(.001,o[2]-a[2]),I[7]=g,I[8]=s,I[9]=c,I[10]=f,I[11]=d.count,t.queue.writeBuffer(ae,0,I);let _=ce.get(n);_||(_=F(t,{layout:se.bindGroupLayout,label:`${u}-pack-bg`,entries:[{binding:0,resource:{buffer:ae}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:oe}},{binding:4,resource:{buffer:y}}]}),ce.set(n,_));let v=!m,b=m||e.beginComputePass({label:`${u}-pack-pass`});b.setPipeline(se.pipeline),b.setBindGroup(0,_),b.dispatchWorkgroups(Math.ceil(h/64)),v&&b.end()}let ue=new WeakMap,de=e=>{let n=ue.get(e);return n||(n=F(t,{layout:ne.bindGroupLayout,label:`${u}-bg`,entries:[{binding:0,resource:{buffer:v}},{binding:1,resource:{buffer:e}},{binding:2,resource:{buffer:b}},{binding:3,resource:{buffer:S}},{binding:4,resource:{buffer:C}},{binding:5,resource:{buffer:w}},{binding:6,resource:{buffer:T}},{binding:7,resource:{buffer:E}}]}),ue.set(e,n)),n},z=new Uint32Array(12),B=new Float32Array(z.buffer),fe=new Uint32Array(16),pe=new Uint32Array(f*8),me=0,he=1,V=0,ge=!1;function H(e,n){let r=Math.min(f,Math.max(1,Math.trunc(e))),i=Math.min(p,Math.max(1,Math.trunc(n)));return z[0]=r,z[1]=i,z[2]=d.count,z[3]=2,B[4]=a,B[5]=o,B[6]=s,B[7]=c,B[8]=l[0],B[9]=l[1],B[10]=l[2],B[11]=0,t.queue.writeBuffer(v,0,z),{rc:r,mc:i}}function _e(){t.queue.writeBuffer(S,0,fe)}function ve(){t.queue.writeBuffer(S,0,fe),t.queue.writeBuffer(C,0,pe)}function ye(e){let n=Math.min(p,e.length),r=new Float32Array(n*8),i=new Uint32Array(r.buffer);for(let t=0;t<n;t+=1){let n=e[t],a=t*8;r[a+0]=Number(n.T??300),r[a+1]=Number(n.log10P??5.0057),r[a+2]=Number(n.B??0),r[a+3]=0;let o=typeof n.matId==`string`?d.indexById.get(n.matId)??d.indexById.get(n.matId.toLowerCase())??0:Math.max(0,Math.min(d.count-1,Math.trunc(n.matId??0)));i[a+4]=Math.max(0,Math.trunc(n.regionId??0))>>>0,i[a+5]=o>>>0,r[a+6]=Number(n.stressRatio??0),r[a+7]=0}return t.queue.writeBuffer(y,0,r),n}function be(e,{membersBuffer:t=y,regionCount:n=f,memberCount:r=p,verify:i=!1,pass:a=null}={}){if(ge)return!1;let o=me+1,s=m.fence(`universal-a3-epoch`);if(s.state===`reserved`)return V+=1,!1;s.state===`consumed`&&m.retire(`universal-a3-epoch`);let c=m.reserve({key:`universal-a3-epoch`,consumerId:`epoch:${o}`});if(!c.ok)return V+=1,!1;try{let{rc:s,mc:l}=H(n,r),d=de(t),f=!a,p=a||e.beginComputePass({label:`${u}-pass`}),h=Math.ceil(s/64),g=Math.ceil(l/64);return p.setPipeline(ne.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(h),p.setPipeline(A.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(g),p.setPipeline(re.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(h),p.setPipeline(ie.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(s),p.setPipeline(j.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(g),i&&(p.setPipeline(M.pipeline),p.setBindGroup(0,d),p.dispatchWorkgroups(g)),f&&p.end(),m.commit(c.token,{admissionId:`universal-a3:${o}`})?.ok?(he+=1,me=o,!0):(V+=1,!1)}catch(e){try{m.cancel(c.token)}catch{}throw e}}async function xe(e=f){let n=Math.min(f,Math.max(1,Math.trunc(e))),r=t.createCommandEncoder({label:`${u}-read-stats`});r.copyBufferToBuffer(S,0,D,0,64),r.copyBufferToBuffer(C,0,O,0,n*8*4),t.queue.submit([r.finish()]),await Promise.all([D.mapAsync(_),O.mapAsync(_)]);let i=new Uint32Array(D.getMappedRange()).slice(),a=new Uint32Array(O.getMappedRange()).slice();D.unmap(),O.unmap();let o=new Float32Array(new Uint32Array([i[J.verifyMaxRelErrBits]]).buffer),s=[];for(let e=0;e<n;e+=1){let t=e*8;s.push({regionId:e,accepted:a[t+0]===1,action:a[t+2],regime:a[t+3],fitsCount:a[t+5]})}return{epochOrdinal:me,reservationCommits:he,reservationConflicts:V,exactEvaluations:i[J.exactEvaluations],lookups:i[J.lookups],fits:i[J.fits],refusedFits:i[J.refusedFits],directRegions:i[J.directRegions],debt:i[J.debt],invalidMembers:i[J.invalidMembers],verifyViolations:i[J.verifyViolations],verifyMaxRelErr:o[0],verifyChecked:i[J.verifyChecked],regions:s}}async function U(e){let n=Math.min(p,Math.max(1,Math.trunc(e))),r=t.createBuffer({size:n*4*16,usage:g.MAP_READ|g.COPY_DST}),i=t.createBuffer({size:n*16,usage:g.MAP_READ|g.COPY_DST}),a=t.createCommandEncoder({label:`${u}-read-out`});a.copyBufferToBuffer(T,0,r,0,n*4*16),a.copyBufferToBuffer(E,0,i,0,n*16),t.queue.submit([a.finish()]),await Promise.all([r.mapAsync(_),i.mapAsync(_)]);let o=new Float32Array(r.getMappedRange()).slice(),s=new Float32Array(i.getMappedRange()).slice();return r.unmap(),i.unmap(),r.destroy(),i.destroy(),{props:o,meta:s,count:n}}function Se(){return Object.freeze({membersBuf:y,matBuf:b,controlBuf:S,regionStateBuf:C,coeffTableBuf:w,outPropsBuf:T,outMetaBuf:E,matTable:d})}function Ce(){if(!ge){ge=!0;for(let e of[v,y,b,S,C,w,T,E,D,O,ae,oe])try{e.destroy()}catch{}try{m.destroy()}catch{}}}return Object.freeze({schema:Jt,matTable:d,regionCapacity:f,memberCapacity:p,uploadMembers:ye,setDynamicsMaterialMap:le,encodePackFromDynamics:R,encodeStep:be,resetStats:_e,resetAllRegions:ve,readStats:xe,readMemberOutputs:U,getResidentBuffers:Se,dispose:Ce})}var rn=`peercompute.ulg.a3-thermal-regional-closure.v1`,an=Object.freeze([`H2O`,`Fe`,`Cu`,`Na`,`Cs`,`F`,`Al`,`Si`,`Au`,`W`,`C_graphite`,`Fe97Ni3`,`Fe70Cr19Ni11`,`UO2`,`FLiBe`,`Zr97_5Nb2_5`]);function on(){let e=[[`h2o`,0],[`water`,0],[`ice`,0],[`steam`,0],[`Fe`,1],[`iron`,1],[`Cu`,2],[`copper`,2],[`Na`,3],[`sodium`,3],[`Cs`,4],[`cesium`,4],[`F`,5],[`f2`,5],[`fluorine`,5],[`Al`,6],[`aluminum`,6],[`Si`,7],[`silicon`,7],[`Au`,8],[`gold`,8],[`W`,9],[`tungsten`,9],[`C`,10],[`graphite`,10],[`c_graphite`,10],[`fe97ni3`,11],[`fe70cr19ni11`,12],[`uo2`,13],[`flibe`,14],[`zr97_5nb2_5`,15],[`Zr`,15]],t=new Uint32Array(e.length*2),n=0;for(let[r,i]of e)t[n++]=k(r)>>>0,t[n++]=i>>>0;return t}var sn=`
${re(`rf_table`)}

struct ConsumerParams {
  particle_count: u32,
  region_count: u32,
  pad0: u32,
  pad1: u32,
  // ambient_t4_norm = (T_amb / 300)^4, sigma_300_4 = sigma_SB * 300^4, emissivity, unused
  rad: vec4<f32>,
};
@group(0) @binding(0) var<uniform> consumer_params: ConsumerParams;
@group(0) @binding(1) var<storage, read> members: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> rf_table: array<f32>;
@group(0) @binding(3) var<storage, read> region_states: array<u32>;
// Per-particle 4-bank Universal A3 + Radiation output (4 * member_cap vec4s in ONE buffer!):
//   [0*cap + p] = (net_radiative_flux_W_per_m2, t4_norm, used_a3_fit, fitted_T_K)
//   [1*cap + p] = LIVE Universal A3 Thermo/Optics (cp_J_kgK, k_th_W_mK, alpha_V_1e6_perK, eps_hagen_rubens)
//   [2*cap + p] = LIVE Universal A3 Mechanics     (K_GPa, G_GPa, sigma_y_MPa, log10_visc_Pa_s)
//   [3*cap + p] = LIVE Universal A3 EM/Reactions  (log10_sigma_S_m, J_c_MA_m2, mu_r, log10_k_arr)
@group(0) @binding(4) var<storage, read_write> radiative_flux_out: array<vec4<f32>>;
// Consumer counters: [a3_fit_hits, direct_fallbacks, skipped, uni_a3_packed_count]
@group(0) @binding(5) var<storage, read_write> consumer_stats: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read> uni_out_props: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read> uni_out_meta: array<vec4<f32>>;

const A3_REGION_STATE_STRIDE: u32 = 8u;
const A3_REGION_ACTION_LOOKUP: u32 = 3u;

@compute @workgroup_size(64)
fn reset_consumer_stats(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 4u) { atomicStore(&consumer_stats[id.x], 0u); }
}

@compute @workgroup_size(128)
fn consume_thermal_regional_radiation(@builtin(global_invocation_id) id: vec3<u32>) {
  let p = id.x;
  if (p >= consumer_params.particle_count) { return; }
  let uni_off = consumer_params.pad0;
  let has_uni_slot = uni_off > 0u && uni_off * 3u + p < arrayLength(&radiative_flux_out);
  let m = members[p];
  let region_id = bitcast<u32>(m.w);
  if (region_id >= consumer_params.region_count) {
    radiative_flux_out[p] = vec4<f32>(0.0, 0.0, 0.0, f32(region_id));
    if (has_uni_slot) {
      radiative_flux_out[uni_off + p] = vec4<f32>(0.0);
      radiative_flux_out[uni_off * 2u + p] = vec4<f32>(0.0);
      radiative_flux_out[uni_off * 3u + p] = vec4<f32>(0.0);
    }
    atomicAdd(&consumer_stats[2], 1u);
    return;
  }
  var t4_norm = 0.0;
  var used_fit = 0.0;
  let state_base = region_id * A3_REGION_STATE_STRIDE;
  if (
    state_base + 3u < arrayLength(&region_states)
    && region_states[state_base] == 1u
    && region_states[state_base + 2u] == A3_REGION_ACTION_LOOKUP
  ) {
    let phase_u = u32(max(0.0, round(m.y)));
    let mat_u = u32(max(0.0, round(m.z)));
    let member_regime = (phase_u << 16u) | (mat_u & 0xffffu);
    if (member_regime == region_states[state_base + 3u]) {
      let ev = rf_eval(region_id, m.xyz);
      if (ev.y > 0.5 && ev.x == ev.x && ev.x > 0.0) {
        t4_norm = ev.x;
        used_fit = 1.0;
        atomicAdd(&consumer_stats[0], 1u);
      }
    }
  }
  if (used_fit < 0.5) {
    let t = m.x / 300.0;
    let t2 = t * t;
    t4_norm = t2 * t2;
    atomicAdd(&consumer_stats[1], 1u);
  }
  let flux = consumer_params.rad.z * consumer_params.rad.y * (t4_norm - consumer_params.rad.x);
  // Store fitted temperature m.x in .w so downstream thermal kernels can fail-closed
  // to exact pow4(T) whenever a particle's temperature drifts outside the A3 envelope.
  radiative_flux_out[p] = vec4<f32>(flux, t4_norm, used_fit, m.x);
  // Publish ALL 4 LIVE Stage 1 Universal All-Property A3 domains across 3 contiguous banks
  // ONLY for exact LUT-mapped materials (uni_out_meta[p].x < 2.5); zero-sentinel for unmapped materials!
  if (has_uni_slot && p * 4u + 3u < arrayLength(&uni_out_props) && p < arrayLength(&uni_out_meta)) {
    let u_meta = uni_out_meta[p];
    if (u_meta.x < 2.5 && u_meta.y < f32(consumer_params.region_count)) {
      let u_me = uni_out_props[p * 4u + 0u]; // [K_GPa, G_GPa, sigma_y_MPa, log10_visc]
      let u_th = uni_out_props[p * 4u + 1u]; // [cp, k_th, alpha_V_1e6, h_kJ]
      let u_em = uni_out_props[p * 4u + 2u]; // [log10_sigma, J_c, mu_r, eps]
      let u_rx = uni_out_props[p * 4u + 3u]; // [log10_k_arr, Sigma_a, Sigma_f, Sigma_s]
      radiative_flux_out[uni_off + p] = vec4<f32>(u_th.x, u_th.y, u_th.z, u_em.w);
      radiative_flux_out[uni_off * 2u + p] = u_me;
      radiative_flux_out[uni_off * 3u + p] = vec4<f32>(u_em.x, u_em.y, u_em.z, u_rx.x);
      atomicAdd(&consumer_stats[3], 1u);
    } else {
      radiative_flux_out[uni_off + p] = vec4<f32>(0.0);
      radiative_flux_out[uni_off * 2u + p] = vec4<f32>(0.0);
      radiative_flux_out[uni_off * 3u + p] = vec4<f32>(0.0);
    }
  }
}
`,cn=`
fn a3_regime(x: vec3<f32>) -> u32 {
  let temp_k = x.x;
  let phase_id = u32(max(0.0, round(x.y)));
  let mat_id = u32(max(0.0, round(x.z)));
  if (!(temp_k >= 50.0 && temp_k <= 10000.0) || phase_id < 1u || phase_id > 3u) {
    return 0xffffffffu;
  }
  return (phase_id << 16u) | (mat_id & 0xffffu);
}
fn a3_generator(x: vec3<f32>) -> f32 {
  let t = x.x / 300.0;
  let t2 = t * t;
  return t2 * t2;
}
`,ln=`
struct ThermalPackParams {
  particle_count: u32,
  region_count: u32,
  uni_mat_count: u32,
  lut_count: u32,
  inv_box_dims: vec4<f32>, // xyz = 1/box_dims, w = log10(ambientPressurePa)
  env_fields: vec4<f32>,   // x = ambientPressurePa, y = ambientMagneticFieldT, z = gravityMagMS2, w = box_y_m
};
struct UniA3Member {
  x_state: vec4<f32>,
  ids: vec4<f32>,
};
@group(0) @binding(0) var<uniform> pack_params: ThermalPackParams;
@group(0) @binding(1) var<storage, read> sph_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> sph_thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> members: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> uni_members: array<UniA3Member>;
@group(0) @binding(5) var<storage, read> sph_mat_lut: array<vec2<u32>>;

@compute @workgroup_size(128)
fn thermal_pack_regional_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let p = id.x;
  if (p >= pack_params.particle_count) { return; }
  let pos_mass = sph_state[p * 2u];
  let thermo0 = sph_thermo[p * 3u];
  // Canonical SPH_GPU_PARTICLE_THERMO_ROW_LAYOUT: vec4(materialId, phaseId, temperatureK, restDensity).
  let mat_id = round(thermo0.x);
  let phase_id = round(thermo0.y);
  let temp_k = thermo0.z;
  let alive = pos_mass.w > 0.0
    && temp_k >= 50.0 && temp_k <= 10000.0
    && phase_id >= 1.0 && phase_id <= 3.0;
  if (alive) {
    let norm = clamp(pos_mass.xyz * pack_params.inv_box_dims.xyz, vec3<f32>(0.0), vec3<f32>(0.999999));
    let cell = vec3<u32>(floor(norm * 2.0));
    let region_id = min(pack_params.region_count - 1u, cell.x + cell.y * 2u + cell.z * 4u);
    members[p] = vec4<f32>(temp_k, phase_id, mat_id, bitcast<f32>(region_id));
    // Exact stableOpticalMaterialId -> Universal A3 material table lookup (ZERO modulo-16 hashing!)
    let mat_u = u32(max(0.0, mat_id));
    var uni_idx = 0xffffffffu;
    let lc = min(pack_params.lut_count, arrayLength(&sph_mat_lut));
    for (var k = 0u; k < lc; k = k + 1u) {
      let pair = sph_mat_lut[k];
      if (pair.x == mat_u) {
        uni_idx = min(max(1u, pack_params.uni_mat_count) - 1u, pair.y);
        break;
      }
    }
    if (uni_idx != 0xffffffffu) {
      // ALL 3 Chebyshev axes genuinely active per particle:
      //   Axis 0: T_K (live per-particle temperature)
      //   Axis 1: log10(P_i [Pa]) = ambient boundary pressure + live hydrostatic column rho * g * depth!
      //   Axis 2: B_i [T] = explicit declared ambient magnetic field (with gentle vertical coil/earth gradient)
      let p_amb = max(1000.0, pack_params.env_fields.x);
      let b_amb = max(0.0, pack_params.env_fields.y);
      let g_mag = max(0.0, pack_params.env_fields.z);
      let box_y = max(1e-4, pack_params.env_fields.w);
      let depth_m = max(0.0, box_y - pos_mass.y);
      let rho_rest = max(0.1, thermo0.w);
      let p_local = p_amb + rho_rest * g_mag * depth_m;
      let log10_p = clamp(log(p_local) * 0.4342945, 3.0, 11.0);
      let b_local = clamp(b_amb * (0.95 + 0.10 * norm.y), 0.0, 100.0);
      uni_members[p] = UniA3Member(
        vec4<f32>(clamp(temp_k, 1.8, 12000.0), log10_p, b_local, 0.0),
        vec4<f32>(bitcast<f32>(region_id), bitcast<f32>(uni_idx), 0.0, 0.0)
      );
    } else {
      // Unmapped SPH material -> fail-closed sentinel region_count (never corrupts with wrong alloy!)
      uni_members[p] = UniA3Member(
        vec4<f32>(300.0, 5.0057, 0.0, 0.0),
        vec4<f32>(bitcast<f32>(pack_params.region_count), bitcast<f32>(0u), 0.0, 0.0)
      );
    }
  } else {
    // region_id == region_count is skipped cleanly without NaN bitcast.
    members[p] = vec4<f32>(300.0, 0.0, 0.0, bitcast<f32>(pack_params.region_count));
    uni_members[p] = UniA3Member(
      vec4<f32>(300.0, 5.0057, 0.0, 0.0),
      vec4<f32>(bitcast<f32>(pack_params.region_count), bitcast<f32>(0u), 0.0, 0.0)
    );
  }
}
`,un=Object.freeze({COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128}),Y=globalThis.GPUShaderStage?.COMPUTE??4,dn=Symbol.for(`ulg.a3ThermalRegionalByDevice`),fn=globalThis[dn]||(globalThis[dn]=new WeakMap);function pn(e,t){let n=R(e),r=fn.get(n);if(!r){let e=n.createShaderModule({label:`ulg-sph-thermal-a3-pack`,code:ln}),t=n.createBindGroupLayout({label:`ulg-sph-thermal-a3-pack-layout`,entries:[{binding:0,visibility:Y,buffer:{type:`uniform`}},{binding:1,visibility:Y,buffer:{type:`read-only-storage`}},{binding:2,visibility:Y,buffer:{type:`read-only-storage`}},{binding:3,visibility:Y,buffer:{type:`storage`}},{binding:4,visibility:Y,buffer:{type:`storage`}},{binding:5,visibility:Y,buffer:{type:`read-only-storage`}}]}),i=n.createComputePipeline({label:`ulg-sph-thermal-a3-pack-pipeline`,layout:n.createPipelineLayout({bindGroupLayouts:[t]}),compute:{module:e,entryPoint:`thermal_pack_regional_members`}}),a=n.createBuffer({label:`ulg-sph-thermal-a3-pack-params`,size:48,usage:un.UNIFORM|un.COPY_DST}),o=on(),s=n.createBuffer({label:`ulg-sph-thermal-a3-mat-lut`,size:Math.max(16,o.byteLength),usage:un.STORAGE|un.COPY_DST});n.queue.writeBuffer(s,0,o);let c=n.createShaderModule({label:`ulg-sph-thermal-a3-consumer`,code:sn}),l=n.createBindGroupLayout({label:`ulg-sph-thermal-a3-consumer-layout`,entries:[{binding:0,visibility:Y,buffer:{type:`uniform`}},{binding:1,visibility:Y,buffer:{type:`read-only-storage`}},{binding:2,visibility:Y,buffer:{type:`read-only-storage`}},{binding:3,visibility:Y,buffer:{type:`read-only-storage`}},{binding:4,visibility:Y,buffer:{type:`storage`}},{binding:5,visibility:Y,buffer:{type:`storage`}},{binding:6,visibility:Y,buffer:{type:`read-only-storage`}},{binding:7,visibility:Y,buffer:{type:`read-only-storage`}}]}),u=n.createPipelineLayout({bindGroupLayouts:[l]}),d=n.createComputePipeline({label:`ulg-sph-thermal-a3-consumer-reset`,layout:u,compute:{module:c,entryPoint:`reset_consumer_stats`}}),f=n.createComputePipeline({label:`ulg-sph-thermal-a3-consumer-eval`,layout:u,compute:{module:c,entryPoint:`consume_thermal_regional_radiation`}}),p=n.createBuffer({label:`ulg-sph-thermal-a3-consumer-params`,size:32,usage:un.UNIFORM|un.COPY_DST}),m=n.createBuffer({label:`ulg-sph-thermal-a3-consumer-stats`,size:16,usage:un.STORAGE|(globalThis.GPUBufferUsage?.COPY_SRC??4)});r={packLayout:t,packPipeline:i,packParamsBuffer:a,sphMatLutBuffer:s,sphMatLutCount:o.length/2,consumerLayout:l,consumerResetPipeline:d,consumerPipeline:f,consumerParamsBuffer:p,consumerStatsBuffer:m,radiativeFluxBuffer:null,membersBuffer:null,memberCapacity:0,lane:null,universalA3:null,evaluatedSchedules:0,adoptedSchedules:0,consumedSchedules:0,physicsConsumedSteps:0},fn.set(n,r)}let i=Math.max(256,1<<Math.ceil(Math.log2(Math.max(1,t))));if(!r.lane||!r.universalA3||r.memberCapacity<i){if(r.lane&&$e(r.lane),r.universalA3)try{r.universalA3.dispose()}catch{}r.membersBuffer?.destroy?.(),r.radiativeFluxBuffer?.destroy?.(),r.memberCapacity=i,r.membersBuffer=n.createBuffer({label:`ulg-sph-thermal-a3-members-${i}`,size:i*16,usage:un.STORAGE|un.COPY_DST}),r.radiativeFluxBuffer=n.createBuffer({label:`ulg-sph-thermal-a3-flux-${i}`,size:i*4*16,usage:un.STORAGE|(globalThis.GPUBufferUsage?.COPY_SRC??4)}),r.lane=qe(n,{name:`ulg-sph-thermal-a3-g4-lane`,generatorWgsl:cn,axes:3,regionCapacity:8,memberCapacity:i,degrees:[6,0,0],tolerances:[400,.5,.5],margin:.25,policy:`async`,relativeTolerance:1e-5,heldOutPerAxis:3,safetyFactor:2}),r.universalA3=nn(n,{materialIds:an,regionCapacity:8,memberCapacity:i,label:`ulg-sph-studio-universal-a3`})}return r}function mn(e){return e?fn.get(R(e))?.lane??null:null}function hn(e){if(!e)return null;let t=fn.get(R(e));return!t?.radiativeFluxBuffer||t.radiativeFluxBuffer.destroyed===!0||!(t.adoptedSchedules>0)||!(t.consumedSchedules>0)?null:Object.freeze({radiativeFluxBuffer:t.radiativeFluxBuffer,consumerStatsBuffer:t.consumerStatsBuffer,memberCapacity:t.memberCapacity,adoptedSchedules:t.adoptedSchedules,consumedSchedules:t.consumedSchedules,physicsConsumedSteps:t.physicsConsumedSteps})}function gn(e,t,{particleCount:n,ambientTemperatureK:r=293.15,emissivity:i=.9,pass:a=null}={}){let o=mn(e),s=e?fn.get(R(e)):null;if(!o||!s?.universalA3||!s?.membersBuffer||!s?.radiativeFluxBuffer||!(n>0))return null;let c=Je(o),l=c?.regionStateBuffer??c?.statesBuffer??null;if(!c?.tableBuffer||!l)return null;let u=s.universalA3.getResidentBuffers(),d=(Math.max(.001,Number(r)||293.15)/300)**4,f=5.670374419e-8*300**4,p=Math.min(1,Math.max(0,Number(i)||.9)),m=new ArrayBuffer(32),h=new Uint32Array(m),g=new Float32Array(m);h[0]=n,h[1]=8,h[2]=s.memberCapacity,g[4]=d,g[5]=f,g[6]=p,g[7]=0,e.queue.writeBuffer(s.consumerParamsBuffer,0,m);let _=F(e,{label:`ulg-sph-thermal-a3-consumer-group`,layout:s.consumerLayout,entries:[{binding:0,resource:{buffer:s.consumerParamsBuffer}},{binding:1,resource:{buffer:s.membersBuffer}},{binding:2,resource:{buffer:c.tableBuffer}},{binding:3,resource:{buffer:l}},{binding:4,resource:{buffer:s.radiativeFluxBuffer}},{binding:5,resource:{buffer:s.consumerStatsBuffer}},{binding:6,resource:{buffer:u.outPropsBuf}},{binding:7,resource:{buffer:u.outMetaBuf}}]}),v=a??t.beginComputePass({label:`ulg-sph-thermal-a3-consumer-pass`});return v.setBindGroup(0,_),v.setPipeline(s.consumerResetPipeline),v.dispatchWorkgroups(1),v.setPipeline(s.consumerPipeline),v.dispatchWorkgroups(Math.max(1,Math.ceil(n/128))),a||v.end(),s.consumedSchedules+=1,Object.freeze({radiativeFluxBuffer:s.radiativeFluxBuffer,consumerStatsBuffer:s.consumerStatsBuffer,universalPropsBuffer:u.outPropsBuf,universalMetaBuffer:u.outMetaBuf,consumedSchedules:s.consumedSchedules})}function _n(e,t,{stateBuffer:n,thermoBuffer:r,particleCount:i,boxDimsM:a=[1,1,1],ambientPressurePa:o=101325,ambientMagneticFieldT:s=5e-5,gravityMagMS2:c=9.81,scheduleId:l=null,verify:u=!1}={}){if(!e||!t||!n||!r||!(i>0)||globalThis.__ulgDisableA3ThermalRegionalLane===!0)return null;let d=pn(e,i),f=d.universalA3.getResidentBuffers(),p=Array.isArray(a)&&a.length===3?a.map(e=>Number.isFinite(Number(e))&&Number(e)>1e-9?Number(e):1):[1,1,1],m=Math.max(1e3,Number(o)||101325),h=Math.max(0,Number(s)||0),g=Math.max(0,Number(c)||9.81),_=new ArrayBuffer(48),v=new Uint32Array(_),y=new Float32Array(_);v[0]=i,v[1]=8,v[2]=f.matTable.count,v[3]=d.sphMatLutCount,y[4]=1/p[0],y[5]=1/p[1],y[6]=1/p[2],y[7]=Math.log10(m),y[8]=m,y[9]=h,y[10]=g,y[11]=p[1],e.queue.writeBuffer(d.packParamsBuffer,0,_);let b=F(e,{label:`ulg-sph-thermal-a3-pack-group`,layout:d.packLayout,entries:[{binding:0,resource:{buffer:d.packParamsBuffer}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:d.membersBuffer}},{binding:4,resource:{buffer:f.membersBuf}},{binding:5,resource:{buffer:d.sphMatLutBuffer}}]}),x=t.beginComputePass({label:`ulg-sph-thermal-a3-g4-schedule-tick`});x.setPipeline(d.packPipeline),x.setBindGroup(0,b),x.dispatchWorkgroups(Math.max(1,Math.ceil(i/128))),Ye(d.lane,t,{membersBuffer:d.membersBuffer,regionCount:8,memberCount:i,pass:x}),d.evaluatedSchedules+=1;let S=Ze(d.lane,t,{membersBuffer:d.membersBuffer,regionCount:8,scheduleId:l,pass:x});d.adoptedSchedules+=1,d.universalA3.encodeStep(t,{membersBuffer:f.membersBuf,regionCount:8,memberCount:i,verify:u,pass:x});let C=gn(e,t,{particleCount:i,pass:x});x.end(),u===!0&&Xe(d.lane,t,{membersBuffer:d.membersBuffer,memberCount:i});let w=Je(d.lane),T=Object.freeze({schema:rn,active:!0,closure:`thermal-radiation-t4-g4-octants+universal-a3-16prop`,ordinal:w.ordinal,regionCount:8,memberCount:i,evaluatedSchedules:d.evaluatedSchedules,adoptedSchedules:d.adoptedSchedules,consumedSchedules:d.consumedSchedules,thermalKernelPhysicsConsumerSteps:d.physicsConsumedSteps,liveGpuConsumerActive:!!C,livePhysicsConsumerActive:d.physicsConsumedSteps>0,universalA3Active:!0,universalA3MaterialCount:f.matTable.count,externalSourceFingerprint:w.externalSourceFingerprint});return globalThis.__ulgA3ThermalRegionalClosureStatus=T,globalThis.__ulgA3RegionalClosureStatus=Object.freeze({...globalThis.__ulgA3RegionalClosureStatus??{active:!0},active:!0,thermal:T}),Object.freeze({...S,membersBuffer:d.membersBuffer,radiativeFluxBuffer:C?.radiativeFluxBuffer??d.radiativeFluxBuffer,consumerStatsBuffer:C?.consumerStatsBuffer??d.consumerStatsBuffer,universalPropsBuffer:f.outPropsBuf,universalMetaBuffer:f.outMetaBuf,universalControlBuffer:f.controlBuf,bindings:w,status:T})}var vn=new WeakMap,yn=new WeakMap,bn=`peercompute.ulg.mls-mpm-mechanics-refresh.v0`,xn=le({producerFamily:`mls-mpm-mechanics-refresh-submitted-work`}),Sn=`peercompute.ulg.mls-mpm-mechanics-material-phase-upload.v0`,Cn=`full-parity-readback`,wn=`no-full-readback`,Tn=2,En=new WeakMap;function Dn(e,t,{onLastRelease:n=null}={}){let r=Object.freeze(Object.fromEntries([`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`,`residentProductMass`].map(t=>[t,e[t]??null]))),i=[`productEventBuffer`,`productEventBufferByteLength`,`productEventRowCount`,`productEventStrideFloats`,`productEventStrideBytes`,`reactionPlacementRolledBack`,`reactionPlacementTransactionOutcome`],a=r.residentProductMass,o=a?i.map(e=>[e,a[e]]):[],s=[`result`,`reactionSummary`,`ownsStateBuffer`,`ownsThermoBuffer`,`ownsMechanicsBuffer`,`componentOwnership`,`bufferOwnership`].map(t=>[t,e[t]]),c=[`reactionSummary`,`componentOwnership`,`bufferOwnership`].filter(t=>e[t]&&typeof e[t]==`object`).map(t=>[e[t],Object.entries(e[t])]),l=!0,u=1,d=()=>{if(--u!==0)return;let e=n;n=null,e?.()},f=!1,p=[];for(let[t,n]of[[e,`destroyOutputParticleBuffers`],[e,`destroyOutputParticleBufferComponents`],[r.residentProductMass,`destroyResidentProductMassBuffers`]]){if(typeof t?.[n]!=`function`)continue;let e=t[n],r=function(...t){if(u)throw Error(`Captured post-mechanics output still has an owner read`);return f=!0,e.apply(this,t)};t[n]=r,p.push([t,n,r])}let m=()=>{if(f||Object.entries(r).some(([t,n])=>(e[t]??null)!==n)||o.some(([e,t])=>a[e]!==t)||s.some(([t,n])=>e[t]!==n)||c.some(([e,t])=>Object.keys(e).length!==t.length||t.some(([t,n])=>e[t]!==n))||p.some(([e,t,n])=>e[t]!==n))throw Error(`Captured post-mechanics producer output was changed or retired`);return!0};return Object.freeze({result:e,inputs:Object.freeze({...t}),output:r,validate:m,retain(){if(m(),!l)throw Error(`Captured post-mechanics owner has closed read admission`);u++;let e=!0;return Object.freeze({validate(){if(!e)throw Error(`Captured post-mechanics read was released`);return m()},release(){return e?(e=!1,d(),!0):!1}})},release(){return l?(l=!1,d(),!0):!1}})}var On=new WeakMap;function kn(e,t){let n=On.get(t);if(!n||n.result!==e)throw Error(`Unknown mechanics source capture`);return n.validate(),n}var X={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},An={READ:globalThis.GPUMapMode?.READ??1};function Z(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function jn(e,t){let n=e[t],r=e[t+1],i=e[t+2],a=e[t+3],o=e[t+4],s=e[t+5],c=e[t+6],l=e[t+7],u=e[t+8];return n*(o*u-s*l)-r*(a*u-s*c)+i*(a*l-o*c)}function Mn(e,t){for(let n=0;n<ee;n+=1)if(!Number.isFinite(Number(e[t+n])))return!1;return!0}function Nn(e,t,n){let r=jn(e,t);return Number.isFinite(r)&&Math.abs(r-n)<=Math.max(1e-5,Math.abs(n)*.01)}function Pn(e,t,n=1){let r=Math.cbrt(Math.max(Z(n,1),1e-20));e[t]=r,e[t+1]=0,e[t+2]=0,e[t+3]=0,e[t+4]=r,e[t+5]=0,e[t+6]=0,e[t+7]=0,e[t+8]=r;for(let n=9;n<=17;n+=1)e[t+n]=0;e[t+18]=n}function Fn(e,t,n,r){let i=Math.max(Z(r,0)/Math.max(Z(n,0),1e-20),1e-20),a=Math.cbrt(i);for(let n=0;n<=8;n+=1)e[t+n]*=a;e[t+18]=r}function In(e,t,n,r){let i=Z(e[t+19],0);if(!(r>0))return!1;if(!(i>0&&Z(e[t+18],0)>0&&Math.round(Z(e[t+21],0))===1&&Math.round(Z(e[t+27],0))===1))return!0;let a=Z(e[t+20],0)>.5,o=Z(n.solidFlag,0)>.5,s=Math.round(Z(e[t+26],0)),c=Math.round(Z(n.eosModelId,0));return a!==o||s!==c?Math.max(i/r,r/i)>=Tn:!1}function Ln({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n}){if(E(n),w(e,t),e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a packed SPH GPU particle buffer`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a packed MLS-MPM GPU particle buffer`);if(e.particleCount!==t.particleCount)throw RangeError(`SPH and MLS-MPM particle counts must match for mechanics refresh`);if(n?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a mechanics material table`)}function Rn(e,t,n,r=0){let i=Math.max(4,n.byteLength),a=e.createBuffer({label:t,size:i,usage:X.STORAGE|X.COPY_DST|r});return n.byteLength>0&&e.queue.writeBuffer(a,0,n),Ce(a,e)}function zn(e,{sphParticleState:t=null,mlsMpmParticleState:n=null,sphParticleUpload:r=null,mlsMpmParticleUpload:i=null}={}){let a=[{buffer:r?.materialPropertyBankWarmInputBuffer||null,rowCount:r?.materialPropertyBankWarmInputRowCount,source:`sph-particle-upload`},{buffer:i?.materialPropertyBankWarmInputBuffer||null,rowCount:i?.materialPropertyBankWarmInputRowCount,source:`mls-mpm-particle-upload`}];for(let e of a){let t=Math.max(0,Math.round(Z(e.rowCount,0)));if(e.buffer&&t>0)return{buffer:e.buffer,rowCount:t,bufferSource:e.source,borrowed:!0,destroy(){}}}let o=[{table:t?.materialPropertyBankWarmInputTable,source:`sph-particle-state`},{table:n?.materialPropertyBankWarmInputTable,source:`mls-mpm-particle-state`}];for(let t of o){let n=t.table?.rows,r=Math.max(0,Math.round(Z(t.table?.rowCount,0)));if(n?.byteLength>0&&r>0){if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice){let i=R(e),a=vn.get(i);a||(a=new WeakMap,vn.set(i,a));let o=a.get(n);return o||(o=Rn(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows`,n),a.set(n,o)),{buffer:o,rowCount:r,bufferSource:`${t.source}-cached`,borrowed:!0,destroy(){}}}let i=Rn(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows`,n);return{buffer:i,rowCount:r,bufferSource:t.source,borrowed:!1,destroy(){i.destroy?.()}}}}if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice){let t=R(e),n=yn.get(t);return n||(n=Rn(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows-empty`,new Float32Array(te.length)),yn.set(t,n)),{buffer:n,rowCount:0,bufferSource:`empty`,borrowed:!0,destroy(){}}}let s=Rn(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows-empty`,new Float32Array(te.length));return{buffer:s,rowCount:0,bufferSource:`empty`,borrowed:!1,destroy(){s.destroy?.()}}}function Bn(e,t,n,r=0){return Ce(e.createBuffer({label:t,size:Math.max(4,n),usage:X.STORAGE|r}),e)}function Vn(e,t){if(E(t),!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`uploadMlsMpmMechanicsMaterialPhaseRecords requires a WebGPU-like device`);if(t?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`MLS-MPM mechanics material phase upload requires a mechanics material table`);let n=Rn(e,`ulg-mls-mpm-mechanics-material-phase-records`,t.records),r=t.a4GasResponseTable?.data,i=r instanceof Float32Array&&r.length>0?Rn(e,`ulg-mls-mpm-a4-gas-response-table`,r):null;if(i&&t.a4GasResponseStatus){globalThis.__ulgA4GasResponseStatus=Object.freeze({...t.a4GasResponseStatus,gpuTableUploaded:!0,gpuTableBytes:r.byteLength});try{xe(e,{a4GasResponseTable:t.a4GasResponseTable,a4GasResponseByMaterial:t.a4GasResponseByMaterial})}catch{}}let a=!1;return{schema:Sn,status:`webgpu-uploaded`,sourceMaterialTableSchema:t.schema,sourceMaterialTableContentFingerprint:U(t.records),phaseRecordCount:t.phaseRecordCount,recordsByteLength:t.records.byteLength,recordsBuffer:n,materialPhaseBuffer:n,a4GasResponseTableBuffer:i,a4GasResponseStatus:t.a4GasResponseStatus??null,destroyMechanicsMaterialPhaseUpload(){a||(a=!0,n.destroy?.(),i?.destroy?.(),this.destroyed=!0)},destroyed:!1,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1}}function Hn(e){if(e){if(typeof e.destroyMechanicsMaterialPhaseUpload==`function`){e.destroyMechanicsMaterialPhaseUpload();return}e.recordsBuffer?.destroy?.(),e.materialPhaseBuffer?.destroy?.(),e.destroyed=!0}}function Un(e,t,n=null){let r=e?.recordsBuffer||e?.materialPhaseBuffer||null,i=we(r),a=!0;try{E(t)}catch{a=!1}let o=U(t?.records),s={schema:`peercompute.ulg.mls-mpm-mechanics-material-phase-upload-match.v0`,statusUploaded:e?.status===`webgpu-uploaded`,notDestroyed:e?.destroyed!==!0,bufferPresent:!!r,schemaMatch:a&&e?.sourceMaterialTableSchema===t?.schema,fingerprintMatch:e?.sourceMaterialTableContentFingerprint===o,countMatch:e?.phaseRecordCount===t?.phaseRecordCount,byteLengthMatch:e?.recordsByteLength===t?.records?.byteLength,sameDevice:!n||i===n,uploadStatus:e?.status??null,uploadDestroyed:e?.destroyed===!0,uploadSchema:e?.sourceMaterialTableSchema??null,tableSchema:t?.schema??null,uploadFingerprint:e?.sourceMaterialTableContentFingerprint??null,tableFingerprint:o,uploadPhaseRecordCount:e?.phaseRecordCount??null,tablePhaseRecordCount:t?.phaseRecordCount??null,uploadRecordsByteLength:e?.recordsByteLength??null,tableRecordsByteLength:t?.records?.byteLength??null,sourceDeviceId:i?Se(i):null,consumerDeviceId:n?Se(n):null};return Object.freeze({...s,matches:!!(s.statusUploaded&&s.notDestroyed&&s.bufferPresent&&s.schemaMatch&&s.fingerprintMatch&&s.countMatch&&s.byteLengthMatch&&s.sameDevice)})}function Wn(e,t,n=null){return Un(e,t,n).matches}function Gn({particleCount:e,phaseRecordCount:t,gasConstitutiveOffsetVec4:n=0,materialBankWarmInputRowCount:r=0}){let i=new ArrayBuffer(16),a=new DataView(i);return a.setUint32(0,e,!0),a.setUint32(4,t,!0),a.setUint32(8,Math.max(0,Math.round(Z(r,0))),!0),a.setUint32(12,n,!0),i}function Kn(e,{shaderBound:t=!1,shaderBinding:n=null,shaderRowCount:r=0,bufferSource:i=null}={}){let a=e?.materialPropertyBankWarmInputConsumer??{schema:`peercompute.ulg.mls-mpm-mechanics-material-bank-warm-input-consumer.v0`,status:`no-material-bank-warm-input-table`,sourceSchema:null,sourceRowCount:0,matchedMaterialCount:0,consumer:`mls-mpm-mechanics-material-table`,consumedAs:`non-authoritative-warm-input-metadata-before-closure-derived-mechanics-eos-tables`,strictSourceOfTruth:!1,shaderBound:!1,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1},o=Math.max(0,Math.round(Z(r,0))),s=t===!0&&o>0;return{...a,status:s?`mechanics-material-bank-warm-inputs-bound-in-shader`:a.status,consumedAs:s?`non-authoritative-shader-bound-warm-input-metadata-before-closure-derived-mechanics-eos-tables`:a.consumedAs,shaderBound:s,shaderBinding:s?n:null,shaderRowCount:s?o:0,bufferSource:s?i:null}}async function qn(e,t,n){let r=e.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-readback`,size:Math.max(4,n),usage:X.MAP_READ|X.COPY_DST}),i=e.createCommandEncoder();i.copyBufferToBuffer(t,0,r,0,n),e.queue.submit([i.finish()]),await r.mapAsync(An.READ);let a=r.getMappedRange().slice(0);return r.unmap(),r.destroy?.(),a}function Jn({backend:e,sphParticleState:t,mlsMpmParticleState:r,mechanicsMaterialTable:i,mechanics:a,mechanicsBuffer:o=null,mechanicsBufferByteLength:s=0,mechanicsMaterialPhaseUpload:c=null,mechanicsMaterialPhaseUploadReused:l=!1,retainedOutputParticleBuffers:u=!1,readbackMode:d=Cn,outputBufferInitializationMode:f=null,destroyOutputParticleBuffers:p=null,mechanicsMaterialBankWarmInputShaderBinding:m=null,authorityValidationStatus:h=`not-observed`,authorityValidationFailureCount:g=null,authorityValidationBuffer:_=null,polytopeAtlasBound:v=!1,polytopeAtlasGeneration:y=0,readbackTelemetry:b=De({scope:`mls-mpm-mechanics-refresh`,complete:!1,unknownSources:[`unclassified-mechanics-refresh-backend`]})}){let x=Kn(i,m||{});return{schema:bn,backend:e,status:`mechanics-constitutive-refresh-executed`,particleCount:t.particleCount,mechanicsMaterialTableSchema:i.schema,phaseRecordCount:i.phaseRecordCount,sourceSchema:r.schema,targetSchema:n,mechanicsStrideFloats:ee,mechanics:a,mechanicsBuffer:o,mechanicsBufferByteLength:s,mechanicsMaterialPhaseUploadStatus:c?.status??null,mechanicsMaterialPhaseUploadReused:!!l,mechanicsMaterialPhaseRecordsByteLength:c?.recordsByteLength??i.records.byteLength,mechanicsMaterialBankWarmInputConsumer:x,mechanicsMaterialBankWarmInputRowCount:x.sourceRowCount??i.materialPropertyBankWarmInputRowCount??0,mechanicsMaterialBankWarmInputMatchedMaterialCount:x.matchedMaterialCount??i.materialPropertyBankWarmInputMatchedMaterialCount??0,retainedOutputParticleBuffers:u,readbackMode:d,outputBufferInitializationMode:f,authorityValidationStatus:h,authorityValidationFailureCount:g,authorityValidationBuffer:_,polytopeAtlasBound:!!v,polytopeAtlasGeneration:Number(y)||0,fullReadbackPerformed:d!==wn,fullParticleReadbackPerformed:d!==wn,fullParticleReadbackFree:d===wn,...b,destroyOutputParticleBuffers:p,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1}}function Yn({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n,sourceState:r=e?.state,sourceThermo:i=e?.thermo,sourceMechanics:a=t?.mechanics}={}){Ln({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n});let o=r||e.state,s=i||e.thermo,c=a||t.mechanics,l=new Float32Array(c),u=!1;for(let t=0;t<e.particleCount;t+=1){let e=t*O,r=t*C,i=t*ee,a=Number(o[e+3]);if(a===0)continue;if(!Number.isFinite(a)||a<0){u=!0;break}let c=Number(s[r]),d=Number(s[r+1]);if(!Number.isFinite(c)||!Number.isFinite(d)){u=!0;break}let f=T(n,c,d,s[r+2]),p=[f.restDensityKgPerM3,f.effectiveBulkModulusPa,f.shearModulusPa,f.lameLambdaPa,f.soundSpeedMPerS,f.eosModelId,f.solidFlag,f.status,f.dynamicViscosityPaS,f.surfaceTensionNPerM],m=Number(s[r+3]);if(f.status!==1||f.soundSpeedMPerS<0||!p.every(Number.isFinite)||!Number.isFinite(m)||!(m>0)||!Mn(l,i)){u=!0;break}let h=a/m,g=Number(l[i+18]),_=Number(l[i+19]),v=g*_,y=g>0&&_>0&&Number.isFinite(v)&&v>0&&Math.round(l[i+21])===1&&Math.round(l[i+27])===1&&Nn(l,i,g);if(!(h>0)||!Number.isFinite(h)||!y){u=!0;break}let b=v/h;if(!(b>0)||!Number.isFinite(b)){u=!0;break}if(In(l,i,f,h)?Pn(l,i,b):Fn(l,i,g,b),l[i+18]=b,l[i+19]=m>0?h:0,l[i+20]=f.solidFlag,l[i+21]=f.status,l[i+22]=f.effectiveBulkModulusPa,l[i+23]=f.shearModulusPa,l[i+24]=f.lameLambdaPa,l[i+25]=f.soundSpeedMPerS,l[i+26]=f.eosModelId,l[i+27]=f.status,l[i+29]=f.dynamicViscosityPaS,l[i+30]=f.surfaceTensionNPerM,!Mn(l,i)||!Nn(l,i,b)){u=!0;break}}let d=u?new Float32Array(c):l;return Jn({backend:`cpu-reference`,sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n,mechanics:d,mechanicsBufferByteLength:d.byteLength,retainedOutputParticleBuffers:!1,readbackMode:Cn,authorityValidationStatus:u?`mechanics-refresh-authority-rejected`:`mechanics-refresh-authority-accepted`,authorityValidationFailureCount:+!!u})}function Xn(e={}){let t=En.get(e)??null,{device:n,sphParticleState:r,mlsMpmParticleState:i,mechanicsMaterialTable:a,mechanicsMaterialPhaseUpload:o=null,sphParticleUpload:c=null,mlsMpmParticleUpload:u=null,sourceStateBuffer:d=null,sourceThermoBuffer:f=null,sourceMechanicsBuffer:p=null,retainOutputParticleBuffers:m=!1,readbackMode:h=Cn}=e;if(Ln({sphParticleState:r,mlsMpmParticleState:i,mechanicsMaterialTable:a}),!n?.createBuffer||!n.queue?.writeBuffer)throw TypeError(`runMlsMpmMechanicsRefreshWebGpu requires a WebGPU-like device`);let g=h===wn,_=d||c?.stateBuffer||null,v=f||c?.thermoBuffer||null,y=p||u?.mechanicsBuffer||null,x=_||Rn(n,`ulg-mls-mpm-mechanics-refresh-source-state`,r.state),S=v||Rn(n,`ulg-mls-mpm-mechanics-refresh-source-thermo`,r.thermo),C=y||Rn(n,`ulg-mls-mpm-mechanics-refresh-source-mechanics`,i.mechanics),w=Wn(o,a,n)?o:null,T=w?null:Vn(n,a),E=w||T,D=E.recordsBuffer||E.materialPhaseBuffer,O=zn(n,{sphParticleState:r,mlsMpmParticleState:i,sphParticleUpload:c,mlsMpmParticleUpload:u}),te=h===wn&&typeof globalThis.GPUDevice==`function`&&n instanceof globalThis.GPUDevice,k=Math.max(i.mechanics.byteLength,i.particleCount*ee*Float32Array.BYTES_PER_ELEMENT),ne=X.STORAGE|X.COPY_SRC,A=te?I(Ce(se(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,label:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:k,usage:ne}),n),n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:k,usage:ne}):Bn(n,`ulg-mls-mpm-mechanics-refresh-output-mechanics`,k,X.COPY_SRC),re=X.UNIFORM|X.COPY_DST,ie=te?se(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-params`,label:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:re}):n.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:re});n.queue.writeBuffer(ie,0,Gn({particleCount:r.particleCount,phaseRecordCount:a.phaseRecordCount,gasConstitutiveOffsetVec4:a.gasConstitutiveOffsetVec4??0,materialBankWarmInputRowCount:O.rowCount}));let j=X.STORAGE|X.COPY_DST|X.COPY_SRC,M=ut,oe=!!te,N=oe?I(se(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,label:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:M,usage:j}),n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:M,usage:j}):n.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:M,usage:j});t?.retainAcceptance&&t.retainAcceptanceBuffer(N),n.queue.writeBuffer(N,0,new Uint32Array(10));let ce=t?Ee():b,le=typeof n?.limits?.maxStorageBuffersPerShaderStage==`number`?n.limits.maxStorageBuffersPerShaderStage:0,R=mt(n),ue=t?12:8,de=t?9:8,z=!!(R.active&&R.atlasBuffer&&le>=de),B=ve(n),fe=B.packedTableAndMapBuffer??B.tableBuffer,pe=t?z?10:9:z?9:8,me=pe+1,he=7+ +!!t+ +!!z+2,V=!!(B.active&&fe&&B.receiptBuffer&&le>=he),ge=t?null:hn(n),_e=!!(ge?.radiativeFluxBuffer&&ge.radiativeFluxBuffer.destroyed!==!0),ye=Number.isFinite(Number(a?.ambientPressurePa))&&Number(a.ambientPressurePa)>0?Number(a.ambientPressurePa):101325,be=z?`
${s}

@group(0) @binding(${ue}) var<storage, read> polytope_atlas: array<f32>;

// Evaluate a single polytope cell at (temperature_k, log_p) inside the bank.
fn eval_polytope_cell_at(
  atlas: ptr<storage, array<f32>, read>,
  base_off: u32,
  cell_idx: u32,
  temperature_k: f32,
  log_p: f32
) -> f32 {
  let r = base_off + 4u + cell_idx * 16u;
  let coeff_off_f = (*atlas)[r + 9u];
  if (coeff_off_f < 0.0) {
    return 0.0;
  }
  let t_min = (*atlas)[r + 2u];
  let t_max = (*atlas)[r + 3u];
  let lp_min = (*atlas)[r + 4u];
  let lp_max = (*atlas)[r + 5u];
  let c0 = u32((*atlas)[r + 6u]) + 1u;
  let c1 = u32((*atlas)[r + 7u]) + 1u;
  let coeff_off = base_off + u32(coeff_off_f);
  let u0 = clamp(2.0 * (temperature_k - t_min) / max(t_max - t_min, 1.0e-30) - 1.0, -1.0, 1.0);
  let u1 = clamp(2.0 * (log_p - lp_min) / max(lp_max - lp_min, 1.0e-30) - 1.0, -1.0, 1.0);
  var b1 = 0.0;
  var b2 = 0.0;
  let two_u0 = 2.0 * u0;
  var val = 0.0;
  for (var step = 0u; step < c0; step = step + 1u) {
    let k0 = c0 - 1u - step;
    let row_val = polytope_clenshaw_1d(atlas, u1, coeff_off + k0 * c1, c1);
    if (k0 == 0u) {
      val = row_val + u0 * b1 - b2;
    } else {
      let b0 = row_val + two_u0 * b1 - b2;
      b2 = b1;
      b1 = b0;
    }
  }
  let valid_mode = (*atlas)[r + 14u];
  return select(val, exp(clamp(val, -80.0, 80.0)), valid_mode > 1.5);
}

// Compute the exact feasible temperature interval [t_lo, t_hi] of a polytope cell at log_p
// by intersecting ALL of its half-space facets (including slanted Clausius-Clapeyron coexistence
// boundaries a_t * T + a_lp * log_p <= b). Returns vec3(t_lo, t_hi, valid_flag).
fn polytope_cell_feasible_t_interval(
  atlas: ptr<storage, array<f32>, read>,
  base_off: u32,
  cell_idx: u32,
  log_p: f32
) -> vec3<f32> {
  let r = base_off + 4u + cell_idx * 16u;
  var t_lo = (*atlas)[r + 2u];
  var t_hi = (*atlas)[r + 3u];
  let facet_count = u32((*atlas)[r + 1u]);
  let facet_off = base_off + u32((*atlas)[r + 8u]);
  for (var f = 0u; f < facet_count; f = f + 1u) {
    let fo = facet_off + f * 4u;
    let a_t = (*atlas)[fo + 0u];
    let a_lp = (*atlas)[fo + 1u];
    let b_val = (*atlas)[fo + 2u];
    let rhs = b_val - a_lp * log_p;
    if (a_t > 1.0e-12) {
      t_hi = min(t_hi, rhs / a_t);
    } else if (a_t < -1.0e-12) {
      t_lo = max(t_lo, rhs / a_t);
    } else if (rhs < 0.0) {
      return vec3<f32>(0.0, 0.0, 0.0);
    }
  }
  if (!(t_lo <= t_hi + 1.0e-4)) {
    return vec3<f32>(0.0, 0.0, 0.0);
  }
  let lo_safe = min(t_lo, t_hi);
  let hi_safe = max(t_lo, t_hi);
  return vec3<f32>(lo_safe, hi_safe, 1.0);
}

// Single-pass bank lookup returning vec4(rho(T, p_ref), rho(T_anchor, p_ref), phase_code, hit_flag).
// T_anchor is chosen ONCE canonically across ALL cells of the matched phase_code at log_p by
// intersecting every cell's slanted half-space facets and selecting the feasible point closest to
// 293.15 K. This guarantees:
//   1. Zero extrapolation past slanted Clausius-Clapeyron facets (strictly inside A x <= b).
//   2. Zero discontinuous density jumps across multi-subcell T partitions (e.g. N2/Ar/Cl/H2O gas).
//   3. Zero step-1 ambient Chebyshev residual shock across solid, liquid, and gas phases.
fn eval_polytope_atlas_bank_2d_with_ref(
  atlas: ptr<storage, array<f32>, read>,
  material_id: f32,
  temperature_k: f32,
  pressure_pa: f32
) -> vec4<f32> {
  let mat_count = u32((*atlas)[0u]);
  if (mat_count == 0u || !(pressure_pa > 0.0) || !(temperature_k > 0.0)) {
    return vec4<f32>(0.0, 0.0, -1.0, 0.0);
  }
  var base_off = 0xffffffffu;
  for (var m = 0u; m < mat_count; m = m + 1u) {
    let d = 4u + m * 4u;
    if (abs((*atlas)[d + 0u] - material_id) < 0.5) {
      base_off = u32((*atlas)[d + 1u]);
      break;
    }
  }
  if (base_off == 0xffffffffu) {
    return vec4<f32>(0.0, 0.0, -1.0, 0.0);
  }
  let count = u32((*atlas)[base_off]);
  if (count == 0u) {
    return vec4<f32>(0.0, 0.0, -1.0, 0.0);
  }
  let log_p = log2(pressure_pa) * 0.3010299956639812;
  var best_idx = 0xffffffffu;
  var best_margin = -1.0e30;
  for (var i = 0u; i < count; i = i + 1u) {
    let r = base_off + 4u + i * 16u;
    if ((*atlas)[r + 14u] < 0.5) { continue; }
    let facet_count = u32((*atlas)[r + 1u]);
    let facet_off = base_off + u32((*atlas)[r + 8u]);
    var inside = true;
    var min_margin = 1.0e30;
    for (var f = 0u; f < facet_count; f = f + 1u) {
      let fo = facet_off + f * 4u;
      let a_t = (*atlas)[fo + 0u];
      let a_lp = (*atlas)[fo + 1u];
      let b_val = (*atlas)[fo + 2u];
      let sc = max(1.0e-6, (*atlas)[fo + 3u]);
      let slack = b_val - (a_t * temperature_k + a_lp * log_p);
      if (slack < 0.0) {
        inside = false;
        break;
      }
      min_margin = min(min_margin, slack / sc);
    }
    if (inside && min_margin > best_margin) {
      best_margin = min_margin;
      best_idx = i;
    }
  }
  if (best_idx == 0xffffffffu) {
    return vec4<f32>(0.0, 0.0, -1.0, 0.0);
  }
  let r_best = base_off + 4u + best_idx * 16u;
  let phase_code = (*atlas)[r_best + 0u];
  if ((*atlas)[r_best + 9u] < 0.0) {
    return vec4<f32>(0.0, 0.0, phase_code, 1.0);
  }
  let out_val = eval_polytope_cell_at(atlas, base_off, best_idx, temperature_k, log_p);

  // Locate the single canonical facet-feasible anchor cell across ALL cells of this phase_code
  // at log_p, picking the feasible temperature closest to 293.15 K.
  var anchor_idx = best_idx;
  var anchor_t = temperature_k;
  var anchor_dist = 1.0e30;
  for (var i = 0u; i < count; i = i + 1u) {
    let ri = base_off + 4u + i * 16u;
    if ((*atlas)[ri + 14u] < 0.5 || (*atlas)[ri + 9u] < 0.0) { continue; }
    if (abs((*atlas)[ri + 0u] - phase_code) >= 0.5) { continue; }
    let iv = polytope_cell_feasible_t_interval(atlas, base_off, i, log_p);
    if (iv.z < 0.5) { continue; }
    let t_cand = clamp(293.15, iv.x, iv.y);
    let dist = abs(t_cand - 293.15);
    if (dist < anchor_dist) {
      anchor_dist = dist;
      anchor_idx = i;
      anchor_t = t_cand;
    }
  }
  let out_ref = eval_polytope_cell_at(atlas, base_off, anchor_idx, anchor_t, log_p);
  return vec4<f32>(out_val, out_ref, phase_code, 1.0);
}

fn eval_tier1_polytope_refresh(
  material_id: f32,
  phase_id: f32,
  temperature_k: f32,
  base_rest_density: f32
) -> f32 {
  // Query the stress-free reference density at the configured ambient pressure.
  // Feeding live mechanical compression p_mech(J) back into rest_density double-counts
  // volumetric strain already modeled by the MLS-MPM Tait EOS (J = V / V0) and can
  // trigger positive-feedback instability wherever a global log10(P) Chebyshev fit
  // exhibits local Gibbs ringing (d_rho/dP < 0).
  let p_ref = max(1.0, ${ye.toFixed(1)});
  let pa = eval_polytope_atlas_bank_2d_with_ref(&polytope_atlas, material_id, temperature_k, p_ref);
  if (pa.w >= 0.5 && pa.x > 0.0 && mechanics_refresh_finite(pa.x)) {
    atomicAdd(&authority_validation[1u], 1u);
    atomicStore(&authority_validation[7u], u32(polytope_atlas[2u]));
    let atlas_phase = select(select(select(0.0, 1.0, phase_id >= 1.5 && phase_id < 2.5), 2.0, phase_id >= 2.5 && phase_id < 3.5), 3.0, phase_id >= 3.5);
    if (abs(pa.z - atlas_phase) < 0.5) {
      atomicAdd(&authority_validation[8u], 1u);
      // Anchor thermal expansion ratios to the phase's single canonical
      // facet-feasible anchor T_anchor from eval_polytope_atlas_bank_2d_with_ref
      // (nearest to 293.15 K across all subcells of the phase at p_ref) so
      // Chebyshev residual never injects a step-1 shock or internal seam jump.
      let resolved_density = select(
        pa.x,
        base_rest_density * (pa.x / max(pa.y, 1.0e-30)),
        pa.y > 0.0 && mechanics_refresh_finite(pa.y)
      );
      // Condensed phases (solid/liquid: atlas_phase < 1.5) stay within physical
      // thermal-expansion bounds; compressible gases/plasmas (atlas_phase >= 1.5)
      // follow ideal-gas/Polytope rho(T) ~ 1/T across wide temperature spans.
      let is_gas_or_plasma = atlas_phase >= 1.5;
      let polytope_density_clamp_band = select(vec2<f32>(0.70, 1.35), vec2<f32>(0.04, 8.0), is_gas_or_plasma);
      return clamp(
        resolved_density,
        base_rest_density * polytope_density_clamp_band.x,
        base_rest_density * polytope_density_clamp_band.y
      );
    }
    atomicAdd(&authority_validation[9u], 1u);
    return base_rest_density;
  }
  atomicAdd(&authority_validation[2u], 1u);
  atomicStore(&authority_validation[7u], u32(polytope_atlas[2u]));
  let claimed = atomicCompareExchangeWeak(&authority_validation[3u], 0u, 1u);
  if (claimed.exchanged) {
    atomicStore(&authority_validation[4u], u32(max(0.0, floor(material_id + 0.5))));
    atomicStore(&authority_validation[5u], bitcast<u32>(temperature_k));
    atomicStore(&authority_validation[6u], bitcast<u32>(p_ref));
  }
  return base_rest_density;
}
`:``,xe=V?H({packedMap:!0,tableBinding:pe,receiptBinding:me}):``,U=[],Se=[be,xe].filter(Boolean);Se.length>0&&U.push({slot:`closure-helpers`,match:`fn material_bank_warm_input_anchor()`,code:`${Se.join(`

`)}\n\nfn material_bank_warm_input_anchor()`}),z&&U.push({slot:`tier1-polytope-rest-density`,match:`  let rest_density = thermo0.w;`,code:`  let rest_density = eval_tier1_polytope_refresh(thermo0.x, thermo0.y, thermo0.z, thermo0.w);`}),V&&U.push({slot:`triad-a4-mechanics-envelopes`,match:`  out_mechanics[mechanics_base + 5u] = vec4<f32>(
    phase_mechanics.solid,
    phase_mechanics.status,
    phase_mechanics.bulk,
    phase_mechanics.shear
  );
  out_mechanics[mechanics_base + 6u] = vec4<f32>(
    phase_mechanics.lambda,
    phase_mechanics.sound_speed,
    phase_mechanics.eos_model,
    phase_mechanics.status
  );
  out_mechanics[mechanics_base + 7u] = vec4<f32>(
    row7.x,
    phase_mechanics.dynamic_viscosity,
    phase_mechanics.surface_tension,
    row7.w
  );`,code:`  let resolved_pm = apply_triad_a4_mechanics_envelopes(thermo0.x, thermo0.z, state0.w / current_volume, next_volume_ratio_j, phase_mechanics);
  out_mechanics[mechanics_base + 5u] = vec4<f32>(
    resolved_pm.solid,
    resolved_pm.status,
    resolved_pm.bulk,
    resolved_pm.shear
  );
  out_mechanics[mechanics_base + 6u] = vec4<f32>(
    resolved_pm.lambda,
    resolved_pm.sound_speed,
    resolved_pm.eos_model,
    resolved_pm.status
  );
  out_mechanics[mechanics_base + 7u] = vec4<f32>(
    row7.x,
    resolved_pm.dynamic_viscosity,
    resolved_pm.surface_tension,
    row7.w
  );`});let we=`${t?`exact`:`std`}${z?`-poly${ue}`:``}${V?`-triadp${pe}`:``}`,Te=U.length>0?l({moduleId:`mls-mpm-mechanics-refresh`,variantId:we,baseSource:ce,slots:U}).code:ce,Oe=[...t?[L(8,`read-only-storage`)]:[],...!t&&z?[L(8,`read-only-storage`)]:[],...V?[L(pe,`read-only-storage`),L(me,`storage`)]:[],...t&&z?[L(12,`read-only-storage`)]:[]],ke=z?`-polytope-t1-v2-b${ue}`:``,Ae=V?`-triad-a4-packed-v2-b${pe}`:``,je=P(n,{cacheKey:`ulg-mls-mpm-mechanics-refresh.v5-transactional-main${t?`-exact-quantities-v1`:``}${ke}${Ae}`,label:`ulg-mls-mpm-mechanics-refresh`,code:Te,entryPoint:`main`,bindings:[L(0,`read-only-storage`),L(1,`read-only-storage`),L(2,`read-only-storage`),L(3,`read-only-storage`),L(4,`storage`),L(5,`uniform`),L(6,`read-only-storage`),L(7,`storage`),...Oe]}),Me=P(n,{cacheKey:`ulg-mls-mpm-mechanics-refresh.v5-transactional-commit${t?`-exact-quantities-v1`:``}${ke}${Ae}`,label:`ulg-mls-mpm-mechanics-refresh-commit`,code:Te,entryPoint:`commit_or_restore`,bindings:[L(0,`read-only-storage`),L(1,`read-only-storage`),L(2,`read-only-storage`),L(3,`read-only-storage`),L(4,`storage`),L(5,`uniform`),L(6,`read-only-storage`),L(7,`storage`),...Oe]}),Ne=[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:S}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:D}},{binding:4,resource:{buffer:A}},{binding:5,resource:{buffer:ie}},{binding:6,resource:{buffer:O.buffer}},{binding:7,resource:{buffer:N}},...t?[{binding:8,resource:{buffer:t.projectionBuffer}}]:[],...!t&&z?[{binding:8,resource:{buffer:R.atlasBuffer}}]:[],...V?[{binding:pe,resource:{buffer:fe}},{binding:me,resource:{buffer:B.receiptBuffer}}]:[],...t&&z?[{binding:12,resource:{buffer:R.atlasBuffer}}]:[]],W=!!(_e&&z),Pe=_e?P(n,{cacheKey:W?`ulg-mls-mpm-mechanics-universal-a3-overlay.poly.v2`:`ulg-mls-mpm-mechanics-universal-a3-overlay.base.v2`,label:`ulg-mls-mpm-mechanics-universal-a3-overlay`,code:`
struct RefreshOverlayParams {
  particle_count: u32,
  material_record_count: u32,
  warm_row_count: u32,
  pad0: u32,
};
@group(0) @binding(0) var<uniform> params: RefreshOverlayParams;
@group(0) @binding(1) var<storage, read> state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> out_mechanics: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> a3_uni_mech_buf: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> authority_validation: array<u32>;
${W?`${s}
@group(0) @binding(6) var<storage, read> polytope_atlas: array<f32>;

fn a3_overlay_polytope_applied(material_id: f32, phase_id: f32, temperature_k: f32) -> bool {
  if (authority_validation[8u] == 0u) { return false; }
  let pa = eval_polytope_atlas_bank_2d(&polytope_atlas, material_id, temperature_k, 101325.0);
  if (!(pa.w >= 0.5 && pa.x > 0.0 && pa.x == pa.x && abs(pa.x) <= 3.4028234e38)) { return false; }
  let atlas_phase = select(select(select(0.0, 1.0, phase_id >= 1.5 && phase_id < 2.5), 2.0, phase_id >= 2.5 && phase_id < 3.5), 3.0, phase_id >= 3.5);
  return abs(pa.z - atlas_phase) < 0.5;
}
`:`
fn a3_overlay_polytope_applied(material_id: f32, phase_id: f32, temperature_k: f32) -> bool {
  let _unused = material_id + phase_id + temperature_k;
  return false;
}
`}

@compute @workgroup_size(64)
fn apply_universal_a3_mechanics_overlay(@builtin(global_invocation_id) gid: vec3<u32>) {
  let p = gid.x;
  if (p >= params.particle_count || authority_validation[0u] != 0u) { return; }
  let cap = arrayLength(&a3_uni_mech_buf) / 4u;
  if (cap == 0u || cap * 2u + p >= arrayLength(&a3_uni_mech_buf)) { return; }
  let th = a3_uni_mech_buf[cap + p]; // [cp, k_th, alpha_V_1e6, eps]
  if (!(th.x > 50.0) || !(th.x == th.x)) { return; }
  let me = a3_uni_mech_buf[cap * 2u + p]; // [K_GPa, G_GPa, sigma_y_MPa, log10_visc]
  let mb = p * 8u;
  if (mb + 7u >= arrayLength(&out_mechanics)) { return; }

  let state0 = state[p * 2u];
  let thermo0 = thermo[p * 3u];
  var row0 = out_mechanics[mb + 0u];
  var row1 = out_mechanics[mb + 1u];
  var row2 = out_mechanics[mb + 2u];
  var row4 = out_mechanics[mb + 4u];
  var row5 = out_mechanics[mb + 5u];
  var row6 = out_mechanics[mb + 6u];
  var row7 = out_mechanics[mb + 7u];

  // 1. Live Universal A3 thermal expansion alpha_V(T, P) ONLY when Tier-1 Polytope Atlas did not already cover this particle!
  if (state0.w > 0.0 && thermo0.w > 0.0 && row4.z > 0.0 && row4.w > 0.0 && th.z >= 0.0 && th.z == th.z) {
    let polytope_applied = a3_overlay_polytope_applied(thermo0.x, thermo0.y, thermo0.z);
    if (!polytope_applied) {
      let alpha_v = clamp(th.z * 1.0e-6, 0.0, 2.0e-3);
      let exp_factor = clamp(1.0 + alpha_v * (thermo0.z - 293.15), 0.78, 1.28);
      let next_rest_vol = row4.w * exp_factor;
      let next_j = row4.z / exp_factor;
      if (next_rest_vol > 0.0 && next_j > 0.0 && next_j == next_j) {
        let def_scale = pow(next_j / row4.z, 1.0 / 3.0);
        if (def_scale > 0.0 && def_scale == def_scale) {
          row0 = row0 * def_scale;
          row1 = row1 * def_scale;
          row2 = vec4<f32>(row2.x * def_scale, row2.yzw);
          row4.z = next_j;
          row4.w = next_rest_vol;
          out_mechanics[mb + 0u] = row0;
          out_mechanics[mb + 1u] = row1;
          out_mechanics[mb + 2u] = row2;
          out_mechanics[mb + 4u] = row4;
        }
      }
    }
  }

  // 2. Live Universal A3 fluid viscosity eta(T, P)
  if (row5.x < 0.5 && me.w >= -6.0 && me.w <= 3.0 && me.w == me.w) {
    let a3_visc = pow(10.0, clamp(me.w, -5.5, 1.2));
    row7.y = clamp(a3_visc, 1.0e-5, 2.0);
    out_mechanics[mb + 7u] = row7;
  }

  // 3. Direct physical Gate 1-2 Poisson-consistent solid shear modulus G_eff = K_eff * (G_a3(T) / K_a3(T))
  //    (ZERO 0.4 + G/K cold-shear distortion; smoothly drops G -> 0 at T_melt while preserving CFL!)
  if (row5.x >= 0.5 && me.x > 0.05 && me.x == me.x && me.y >= 0.0 && me.y == me.y) {
    let g_to_k = clamp(me.y / max(0.5, me.x), 0.0, 1.5);
    let next_shear = clamp(row5.z * g_to_k, 0.0, row5.z * 1.5);
    row5.w = next_shear;
    row6.x = max(0.0, row5.z - (2.0 / 3.0) * next_shear);
    out_mechanics[mb + 5u] = row5;
    out_mechanics[mb + 6u] = row6;
  }
}
`,entryPoint:`apply_universal_a3_mechanics_overlay`,bindings:[L(0,`uniform`),L(1,`read-only-storage`),L(2,`read-only-storage`),L(3,`storage`),L(4,`read-only-storage`),L(5,`read-only-storage`),...W?[L(6,`read-only-storage`)]:[]]}):null,G=Pe?F(n,{label:`ulg-mls-mpm-mechanics-universal-a3-overlay-bg`,layout:Pe.bindGroupLayout,entries:[{binding:0,resource:{buffer:ie}},{binding:1,resource:{buffer:x}},{binding:2,resource:{buffer:S}},{binding:3,resource:{buffer:A}},{binding:4,resource:{buffer:ge.radiativeFluxBuffer}},{binding:5,resource:{buffer:N}},...W?[{binding:6,resource:{buffer:R.atlasBuffer}}]:[]]}):null;t?.bind(N);let Fe=F(n,{label:`ulg-mls-mpm-mechanics-refresh-main`,layout:je.bindGroupLayout,entries:Ne}),Ie=F(n,{label:`ulg-mls-mpm-mechanics-refresh-commit`,layout:Me.bindGroupLayout,entries:Ne}),Le=new Float32Array,Re=new Set,ze=!1,Be=!1,Ve=!1,He=e=>{if(!(!e||Re.has(e))){if(Re.add(e),te){if(e===A){ae(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:k,usage:ne});return}if(e===ie){ae(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:re});return}if(oe&&e===N){ae(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:M,usage:j});return}}e.destroy?.()}},Ue=!!(t?.retainAcceptance||m&&(!g||e.postMechanicsSourceCapture!=null)),We=()=>{if(Ve)return;let e=null;for(let t of[_?null:x,v?null:S,y?null:C,ie,Ue?null:N,m?null:A])try{He(t)}catch(t){e??=t}if(T&&!ze)try{Hn(T),ze=!0}catch(t){e??=t}if(!Be)try{O.destroy?.(),Be=!0}catch(t){e??=t}if(e)throw e;t?.cleanupTransient(),Ve=!0},Ge=Jn({backend:`webgpu`,encodedDispatchCount:t?8:2,sphParticleState:r,mlsMpmParticleState:i,mechanicsMaterialTable:a,mechanics:Le,mechanicsBuffer:A,mechanicsBufferByteLength:i.mechanics.byteLength,mechanicsMaterialPhaseUpload:E,mechanicsMaterialPhaseUploadReused:!!w,retainedOutputParticleBuffers:m,readbackMode:h,outputBufferInitializationMode:`shader-copies-source-mechanics-rows`,mechanicsMaterialBankWarmInputShaderBinding:{shaderBound:O.rowCount>0,shaderBinding:6,shaderRowCount:O.rowCount,bufferSource:O.bufferSource},authorityValidationStatus:`mechanics-refresh-authority-validation-gpu-resident`,authorityValidationBuffer:N,polytopeAtlasBound:z,polytopeAtlasGeneration:R.generation??0,readbackTelemetry:De(h===wn?{scope:`mls-mpm-mechanics-refresh-webgpu`,mapAsyncCount:0,readbackBytes:0}:{scope:`mls-mpm-mechanics-refresh-webgpu`,complete:!1,unknownSources:[`full-readback-pending`]}),destroyOutputParticleBuffers(){He(A),t?.retainAcceptance||He(N),t?.destroyOutput()}});return{schema:`peercompute.ulg.mls-mpm-mechanics-refresh-encoder-stage.v0`,status:`mechanics-refresh-encoder-stage-ready`,backend:`webgpu`,encodedDispatchCount:t?8:2,readbackMode:h,result:Ge,mechanicsBuffer:A,mechanicsBufferByteLength:i.mechanics.byteLength,encode(i){t?.encode(i);let a=i.beginComputePass();a.setPipeline(je.pipeline),a.setBindGroup(0,Fe),a.dispatchWorkgroups(Math.ceil(r.particleCount/64)),a.end();let o=i.beginComputePass();o.setPipeline(Me.pipeline),o.setBindGroup(0,Ie),o.dispatchWorkgroups(Math.ceil(r.particleCount/64)),Pe&&G&&(o.setPipeline(Pe.pipeline),o.setBindGroup(0,G),o.dispatchWorkgroups(Math.ceil(r.particleCount/64))),t||Ut(n,o,{mechanicsBuffer:A,particleCount:r.particleCount,generation:Math.max(1,Number(R?.generation??1))}),o.end(),!t&&(e.captureLawIrReceipt===!0||globalThis.__ulgCaptureLawIrReceiptThisStep===!0)&&(globalThis.__ulgCaptureLawIrReceiptThisStep=!1,Kt(n,i)),z&&R.missReadbackBuffer&&(e.capturePolytopeReceipt===!0||globalThis.__ulgCapturePolytopeReceiptThisStep===!0)&&(globalThis.__ulgCapturePolytopeReceiptThisStep=!1,i.copyBufferToBuffer(N,0,R.missReadbackBuffer,0,M),ht(n)),t?.encode(i,!0)},cleanupSubmittedWork:We,releaseAuthorityValidation(){t?.retainAcceptance||He(N)}}}async function Zn(e={}){if(e.exactReactionResult==null&&e.exactReactionSourceCapture==null&&e.exactThermalResult==null&&e.exactThermalSourceCapture==null&&e.exactVaporProducerRead==null&&e.exactPhaseResult==null&&e.exactPhaseSourceCapture==null)return Qn(e);let t={...e},n=await Te(t);En.set(t,n);try{return await Qn(t)}catch(e){let t=n.abandon().then(()=>{n.stage?.cleanupSubmittedWork(),n.stage?.result.destroyOutputParticleBuffers()});throw t.catch(()=>{}),e.exactMechanicsRefreshCleanupCompletion=t,e}finally{En.delete(t)}}async function Qn(e){let t=En.get(e)??null,n=e.postMechanicsSourceCapture??null;if(n){if(On.has(n))throw Error(`Mechanics source capture cannot replay`);if(On.set(n,null),e.retainOutputParticleBuffers!==!0)throw Error(`Mechanics capture requires retained outputs`)}let r=n?{device:e.device,sphParticleState:e.sphParticleState,mechanicsMaterialTable:e.mechanicsMaterialTable,mlsMpmParticleState:e.mlsMpmParticleState,sourceStateBuffer:e.sourceStateBuffer,sourceThermoBuffer:e.sourceThermoBuffer,sourceMechanicsBuffer:e.sourceMechanicsBuffer}:null,i=Xn(e);t&&(t.stage=i);let{device:a,mlsMpmParticleState:o,retainOutputParticleBuffers:s=!1,queueOrderedProducerClaims:c=[]}=e,l=i.readbackMode===wn,u=Array.isArray(c)?c:[],d=l&&u.length>0,f=a.createCommandEncoder();i.encode(f);let p=f.finish();t?.markSubmitted();let m=null,h=null;if(d){m=j(xn,a,{producerOutput:i,cleanup:i.cleanupSubmittedWork});try{h=M(a,[p],{finalConsumerOwner:i,producerClaims:[...u,m]})}catch(e){throw ce(m,a,{producerOutput:i,cleanup:i.cleanupSubmittedWork}),e}}else a.queue.submit([p]);if(!l){let[e,t]=await Promise.all([qn(a,i.mechanicsBuffer,o.mechanics.byteLength),qn(a,i.result.authorityValidationBuffer,Uint32Array.BYTES_PER_ELEMENT)]);i.result.mechanics=new Float32Array(e);let n=new Uint32Array(t)[0];i.result.authorityValidationFailureCount=n,i.result.authorityValidationStatus=n===0?`mechanics-refresh-authority-accepted`:`mechanics-refresh-authority-rejected`,Object.assign(i.result,De({scope:`mls-mpm-mechanics-refresh-webgpu`,mapAsyncCount:2,readbackBytes:Math.max(4,o.mechanics.byteLength)+Uint32Array.BYTES_PER_ELEMENT}))}if(l)if(d){Object.defineProperty(i.result,"queueOrderedFinalConsumerCapability",{value:h,enumerable:!1});try{let e=oe(a,i.cleanupSubmittedWork,{queueOrderedFinalConsumer:h,producerClaim:m,producerOutput:i,producerFamily:`mls-mpm-mechanics-refresh-submitted-work`});Object.assign(i.result,{submittedWorkCleanupReceipt:e,submittedWorkCleanupStatus:e.status,submittedWorkCleanupHostQueueFenceCount:e.hostQueueFenceCount,submittedWorkCleanupMethod:e.queueCompletionMethod})}catch(e){N(a,i.cleanupSubmittedWork),Oe(i.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`mechanics-refresh-submitted-work-cleanup-retry`}),Object.assign(i.result,{submittedWorkCleanupStatus:`queue-ordered-local-cleanup-retry-deferred-after-host-queue-fence`,submittedWorkCleanupError:e instanceof Error?e.message:String(e),submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`})}}else N(a,i.cleanupSubmittedWork),Oe(i.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`mechanics-refresh-submitted-work-cleanup`}),Object.assign(i.result,{submittedWorkCleanupStatus:`submitted-work-cleanup-deferred-after-host-queue-fence`,submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`});else i.cleanupSubmittedWork();if(s||(i.result.mechanicsBuffer=null),n){let e=Dn(i.result,r,{onLastRelease:()=>{let e=t?.releaseSource?.();return i.releaseAuthorityValidation?.(),e}});On.set(n,t?Object.freeze({...e,exactMechanics:Object.freeze({quantityBuffer:t.quantityBuffer,quantityLayout:t.quantityLayout,format:t.format,source:t.source}),sourceCleanupCompletion:t.sourceCleanupCompletion,transferExactQuantities(){e.validate(),t.validateOutput(),t.transferQuantities()},validate(){return e.validate(),t.validateOutput(),!0}}):e)}return i.result}async function $n({preferWebGpu:e=!1,device:t=null,readbackMode:n=Cn,...r}={}){return e&&t?.createBuffer&&t.queue?.writeBuffer?Zn({...r,device:t,readbackMode:n}):Yn(r)}var Q=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8,INDIRECT:256}),er=5.670374419e-8,tr=`
struct PhaseDormancyParams {
  // particle_count, window_count, state_stride_vec4, thermo_stride_vec4
  counts: vec4<u32>,
  // epsilon_K, uncertainty_enabled (1/0), uncertainty_word_offset, unused
  config: vec4<f32>,
  // front_enabled (1/0), front_header_words, front_row_words, front_epoch
  front: vec4<u32>,
};
@group(0) @binding(0) var<uniform> params: PhaseDormancyParams;
@group(0) @binding(1) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> source_thermo: array<vec4<f32>>;
// Per-material phase window rows: [material_id, melt_T_K (<=0 none), boil_T_K (<=0 none), unused]
@group(0) @binding(3) var<storage, read> phase_windows: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> temperature_uncertainty: array<f32>;
@group(0) @binding(5) var<storage, read_write> dormant: array<u32>;
// [active, dormant, present, overflow, dispatchX, dispatchY, dispatchZ, activeCopy]
@group(0) @binding(6) var<storage, read_write> counts: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> active_indices: array<u32>;
// Optional thermal interface skin-front buffer (stamp word at front_row + 19).
@group(0) @binding(8) var<storage, read> interface_front: array<u32>;

fn finite(v: f32) -> bool { return v == v && abs(v) <= 3.402823e38; }

fn uncertainty_of(i: u32) -> f32 {
  if (params.config.y <= 0.5) { return 0.0; }
  let offset = u32(max(0.0, params.config.z));
  let idx = offset + i;
  if (idx >= arrayLength(&temperature_uncertainty)) { return 0.0; }
  return temperature_uncertainty[idx];
}

fn has_interface_front(i: u32) -> bool {
  if (params.front.x == 0u || params.front.w == 0u || params.front.z < 24u) { return false; }
  let row = params.front.y + i * params.front.z;
  if (row + 20u > arrayLength(&interface_front)) { return false; }
  let stamp = interface_front[row + 19u];
  if (params.front.w == 0xffffffffu) { return stamp != 0u; }
  return (stamp >> 3u) == params.front.w;
}

@compute @workgroup_size(64)
fn reset_counts(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 8u) { atomicStore(&counts[id.x], 0u); }
}

@compute @workgroup_size(64)
fn classify_phase(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.counts.x) { return; }
  let s0 = source_state[i * params.counts.z];
  if (!(s0.w > 0.0)) { dormant[i] = 0u; return; }
  atomicAdd(&counts[2], 1u);
  let row0 = source_thermo[i * params.counts.w];
  let row1 = source_thermo[i * params.counts.w + 1u];
  let mat = row0.x;
  let phase = row0.y;
  let t = row0.z;
  let dt = uncertainty_of(i);
  var is_active = !(finite(mat) && finite(phase) && finite(t) && t > 0.0 && finite(dt) && dt >= 0.0)
    || has_interface_front(i);
  if (!is_active) {
    // Coexistence / mixed phase is ALWAYS active (must track latent heat & phase transfer).
    let pure_solid = phase == 1.0 && row1.x == 1.0 && row1.y == 0.0 && row1.z == 0.0;
    let pure_liquid = phase == 2.0 && row1.y == 1.0 && row1.x == 0.0 && row1.z == 0.0;
    let pure_gas = phase == 3.0 && row1.z == 1.0 && row1.x == 0.0 && row1.y == 0.0;
    if (!(pure_solid || pure_liquid || pure_gas)) {
      is_active = true;
    } else {
      var found = false;
      var t_melt = 0.0;
      var t_boil = 0.0;
      for (var w = 0u; w < params.counts.y; w++) {
        let row = phase_windows[w];
        if (row.x == mat) {
          found = true;
          t_melt = row.y;
          t_boil = row.z;
          break;
        }
      }
      if (!found) {
        is_active = true;
      } else {
        let margin = dt + params.config.x;
        let t_lo = t - margin;
        let t_hi = t + margin;
        if (pure_solid) {
          if (t_melt > 0.0 && t_hi >= t_melt) { is_active = true; }
          if (t_melt <= 0.0 && t_boil > 0.0 && t_hi >= t_boil) { is_active = true; }
        } else if (pure_liquid) {
          if ((t_melt > 0.0 && t_lo <= t_melt) || (t_boil > 0.0 && t_hi >= t_boil)) { is_active = true; }
        } else {
          // pure_gas
          if (t_boil > 0.0 && t_lo <= t_boil) { is_active = true; }
          else if (t_boil <= 0.0 && t_melt > 0.0 && t_lo <= t_melt) { is_active = true; }
        }
      }
    }
  }
  dormant[i] = select(1u, 0u, is_active);
  if (is_active) {
    let slot = atomicAdd(&counts[0], 1u);
    active_indices[slot] = i;
  } else {
    atomicAdd(&counts[1], 1u);
  }
}

@compute @workgroup_size(1)
fn finalize_dispatch() {
  let active_count = atomicLoad(&counts[0]);
  atomicStore(&counts[4], (active_count + 63u) / 64u);
  atomicStore(&counts[5], 1u);
  atomicStore(&counts[6], 1u);
  atomicStore(&counts[7], active_count);
}
`;function nr(e=[]){let t=new Float32Array(Math.max(1,e.length)*4);return e.forEach((e,n)=>{t.set([Number(e.materialId)||0,Number(e.meltTemperatureK)>0?Number(e.meltTemperatureK):0,Number(e.boilTemperatureK)>0?Number(e.boilTemperatureK):0,0],n*4)}),t}function rr(e,t){return t>0?e>0?Math.min(e,t):t:e}function ir(e,t,n,r,i,a,o,s){let c=o-e;return Math.log(t)+n/i*(c/e)/o+r/i*(Math.log(1+c/e)-c/o)+a*(s-t)/(i*o)-Math.log(s)}function ar(e,{absolutePressureAuthority:t=!1}={}){let n=new Map,r=e=>{let t=n.get(e);return t||(t={materialId:e,meltTemperatureK:0,boilTemperatureK:0,liquidLo:0,liquidHi:0},n.set(e,t)),t},i=e?.segments;if(i instanceof Float32Array)for(let e=0;e+11<i.length;e+=12){let t=i[e],n=Math.round(i[e+1]),a=Math.round(i[e+2]),o=Math.round(i[e+3]),s=i[e+6],c=i[e+7];if(!(t>0))continue;let l=r(t);n===2?a===1&&o===2||a===2&&o===1?l.meltTemperatureK=rr(l.meltTemperatureK,s):(a===2&&o===3||a===1&&o===3)&&(l.boilTemperatureK=rr(l.boilTemperatureK,s)):n>=3&&a===2&&o===2&&c>s&&s>0&&(l.liquidLo=rr(l.liquidLo,s),l.liquidHi=Math.max(l.liquidHi,c))}let a=e?.records;if(a instanceof Float32Array)for(let e=0;e+7<a.length;e+=8){let t=a[e];if(!(t>0))continue;let n=r(t),i=Math.round(a[e+5]),o=a[e+7];i===2&&o>0&&(n.meltTemperatureK=rr(n.meltTemperatureK,o))}let o=e?.explicitVaporizationRecords;if(o instanceof Float32Array)for(let e=0;e+7<o.length;e+=8){let n=o[e],i=o[e+1],a=o[e+2],s=o[e+3],c=o[e+4],l=o[e+5],u=o[e+6],d=o[e+7];if(!(n>0)||!(d>0))continue;let f=r(n);if(t)f.boilTemperatureK=rr(f.boilTemperatureK,f.liquidLo||f.meltTemperatureK||i);else if(f.liquidHi>f.liquidLo&&f.liquidLo>0){let e=f.liquidLo,t=f.liquidHi,n=ir(i,a,s,c,l,u,e,d),r=ir(i,a,s,c,l,u,t,d);if(n>0)f.boilTemperatureK=rr(f.boilTemperatureK,e);else if(r>0){for(let n=0;n<40;n+=1){let n=.5*(e+t);ir(i,a,s,c,l,u,n,d)>0?t=n:e=n}f.boilTemperatureK=rr(f.boilTemperatureK,Math.max(.001,e-.001))}else f.boilTemperatureK=rr(f.boilTemperatureK,Math.max(.001,f.liquidHi-.001))}else f.boilTemperatureK=rr(f.boilTemperatureK,Math.max(.001,i-.001))}return Array.from(n.values(),({materialId:e,meltTemperatureK:t,boilTemperatureK:n})=>({materialId:e,meltTemperatureK:t,boilTemperatureK:n}))}function or({device:e,particleCount:t,phaseWindows:n=[],epsilonK:r=0,stateStrideVec4s:i=2,thermoStrideVec4s:a=3,frontEnabled:o=!1,frontHeaderWords:s=0,frontRowWords:c=0,frontEpoch:l=4294967295}={}){if(!(t>0)||!(r>=0))throw TypeError(`Phase dormancy needs a positive particleCount and non-negative epsilonK`);let u=n instanceof Float32Array?n:nr(n),d=n instanceof Float32Array?n.length/4:n.length,f=[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`read-only-storage`].map((e,t)=>L(t,e)),p=Object.fromEntries([`reset_counts`,`classify_phase`,`finalize_dispatch`].map(t=>[t,P(e,{cacheKey:`ulg-phase-dormancy-${t}.v2`,label:`ulg-phase-dormancy-${t}`,code:tr,entryPoint:t,bindings:f})])),m=e.createBuffer({label:`ulg-phase-dormancy-params`,size:48,usage:Q.UNIFORM|Q.COPY_DST}),h=new ArrayBuffer(48),g=new Uint32Array(h),_=new Float32Array(h);g.set([t,d,i,a],0),_.set([r,0,0,0],4),g.set([+!!o,s>>>0,c>>>0,l>>>0],8),e.queue.writeBuffer(m,0,h);let v=e.createBuffer({label:`ulg-phase-dormancy-windows`,size:Math.max(16,u.byteLength),usage:Q.STORAGE|Q.COPY_DST});e.queue.writeBuffer(v,0,u);let y=e.createBuffer({label:`ulg-phase-dormant`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),b=e.createBuffer({label:`ulg-phase-dormancy-counts`,size:32,usage:Q.STORAGE|Q.INDIRECT|Q.COPY_SRC}),x=e.createBuffer({label:`ulg-phase-dormancy-active-indices`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),S=e.createBuffer({label:`ulg-phase-dormancy-uncertainty-placeholder`,size:16,usage:Q.STORAGE}),C=e.createBuffer({label:`ulg-phase-dormancy-front-placeholder`,size:16,usage:Q.STORAGE}),w=null,T=null,E=0,D=0;function O(n,{stateBuffer:r,thermoBuffer:i,uncertaintyBuffer:a=null,uncertaintyWordOffset:o=0,interfaceFrontBuffer:s=null}){let c=+!!a,l=Math.max(0,Math.trunc(Number(o)||0));(c!==E||l!==D)&&(E=c,D=l,_[5]=c,_[6]=l,e.queue.writeBuffer(m,0,h));let u=a??S,d=s??C;(!w||T[0]!==r||T[1]!==i||T[2]!==u||T[3]!==d)&&(w=e.createBindGroup({layout:p.reset_counts.bindGroupLayout,entries:[m,r,i,v,u,y,b,x,d].map((e,t)=>({binding:t,resource:{buffer:e}}))}),T=[r,i,u,d]),n.setBindGroup(0,w),n.setPipeline(p.reset_counts.pipeline),n.dispatchWorkgroups(1),n.setPipeline(p.classify_phase.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(p.finalize_dispatch.pipeline),n.dispatchWorkgroups(1)}return Object.freeze({dormantBuffer:y,countBuffer:b,activeIndicesBuffer:x,indirectDispatchBuffer:b,indirectDispatchOffset:16,encodeIntoPass:O,encode(e,t){let n=e.beginComputePass({label:`ulg-phase-dormancy`});O(n,t),n.end()},destroy(){for(let e of[m,v,y,b,x,S,C])e.destroy()}})}var sr=`
struct DerivedRadiationDormancyParams {
  // particle_count, temp_offset_words, stride_words, emissivity_offset_words
  layout0: vec4<u32>,
  // flag_output_word_plus_1, flag_bit_mask, uncertainty_word_plus_1, flag_row_offset_words
  layout1: vec4<u32>,
  // epsilon_flux_W_per_m2, ambient_T_K, sigma_sb, unused
  config: vec4<f32>,
  // walls xMin, xMax, yMin, yMax
  walls0: vec4<f32>,
  // walls zMin, zMax, unused, unused
  walls1: vec4<f32>,
};
@group(0) @binding(0) var<uniform> params: DerivedRadiationDormancyParams;
@group(0) @binding(1) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> derived_words: array<u32>;
@group(0) @binding(3) var<storage, read_write> dormant: array<u32>;
// [0..3]: [active, dormant, present, overflow]
// [4..7]: [dispatchX, dispatchY, dispatchZ, activeCopy]
// [8..9]: [global_min_T_lo_bits, global_max_T_hi_bits]
@group(0) @binding(4) var<storage, read_write> counts_and_env: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> active_indices: array<u32>;

fn finite(v: f32) -> bool { return v == v && abs(v) <= 3.402823e38; }

fn diff_pow4(a: f32, b: f32) -> f32 {
  let d = abs(a - b);
  if (d == 0.0) { return 0.0; }
  return d * (a + b) * (a * a + b * b);
}

fn source_uncertainty(i: u32) -> f32 {
  if (params.layout1.z == 0u) { return 0.0; }
  let idx = params.layout1.z - 1u + i;
  if (idx >= arrayLength(&derived_words)) { return 0.0; }
  return bitcast<f32>(derived_words[idx]);
}

@compute @workgroup_size(64)
fn reset_envelope(@builtin(global_invocation_id) id: vec3<u32>) {
  if (id.x < 8u) { atomicStore(&counts_and_env[id.x], 0u); }
  if (id.x == 8u) { atomicStore(&counts_and_env[8], 0xffffffffu); }
  if (id.x == 9u) { atomicStore(&counts_and_env[9], 0u); }
}

@compute @workgroup_size(64)
fn reduce_envelope(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.layout0.x) { return; }
  let s0 = source_state[i * 2u];
  if (!(s0.w > 0.0)) { return; }
  let row_base = params.layout0.y + i * params.layout0.z;
  let t = bitcast<f32>(derived_words[row_base]);
  let eps = bitcast<f32>(derived_words[row_base + params.layout0.w]);
  let dt = source_uncertainty(i);
  let valid_eps = finite(eps) && eps >= 0.0;
  if (valid_eps && eps == 0.0) { return; }
  let valid = valid_eps && finite(t) && t > 0.0 && t <= 3.0e38 && finite(dt) && dt >= 0.0 && dt <= 3.0e38;
  let t_lo = select(0.0, max(1.0e-6, t - dt), valid);
  let t_hi = select(3.402823e38, min(3.0e38, t + dt), valid);
  atomicMin(&counts_and_env[8], select(0u, bitcast<u32>(t_lo), valid));
  atomicMax(&counts_and_env[9], select(0x7f7fffffu, bitcast<u32>(t_hi), valid));
}

@compute @workgroup_size(64)
fn classify_radiation(@builtin(global_invocation_id) id: vec3<u32>) {
  let i = id.x;
  if (i >= params.layout0.x) { return; }
  let s0 = source_state[i * 2u];
  if (!(s0.w > 0.0)) { dormant[i] = 0u; return; }
  atomicAdd(&counts_and_env[2], 1u);
  let row_base = params.layout0.y + i * params.layout0.z;
  let t = bitcast<f32>(derived_words[row_base]);
  let eps = bitcast<f32>(derived_words[row_base + params.layout0.w]);
  let dt = source_uncertainty(i);
  var is_active = !(finite(t) && t > 0.0 && t <= 3.0e38 && finite(eps) && eps >= 0.0 && finite(dt) && dt >= 0.0 && dt <= 3.0e38);
  if (!is_active && eps > 0.0) {
    let clamped_eps = min(eps, 1.0);
    let min_bits = atomicLoad(&counts_and_env[8]);
    let max_bits = atomicLoad(&counts_and_env[9]);
    var env_min = select(bitcast<f32>(min_bits), 0.0, min_bits == 0xffffffffu);
    var env_max = bitcast<f32>(max_bits);
    let walls = array<f32, 7>(
      params.walls0.x, params.walls0.y, params.walls0.z, params.walls0.w,
      params.walls1.x, params.walls1.y, params.config.y
    );
    for (var w = 0u; w < 7u; w++) {
      let tw = walls[w];
      if (tw > 0.0) {
        env_min = min(env_min, tw);
        env_max = max(env_max, tw);
      }
    }
    let t_lo = max(0.0, t - dt);
    let t_hi = t + dt;
    let flux_bound = clamped_eps * params.config.z * max(diff_pow4(t_hi, env_min), diff_pow4(env_max, t_lo));
    if (!(flux_bound <= params.config.x)) { is_active = true; }
  }
  let flag = select(1u, 0u, is_active);
  dormant[i] = flag;
  if (params.layout1.w != 0u) {
    let f_idx = row_base + params.layout1.w;
    if (f_idx < arrayLength(&derived_words)) {
      derived_words[f_idx] = flag;
    }
  } else if (params.layout1.x != 0u) {
    let f_idx = params.layout1.x - 1u + i;
    if (f_idx < arrayLength(&derived_words)) {
      let mask = params.layout1.y;
      derived_words[f_idx] = select(derived_words[f_idx] | mask, derived_words[f_idx] & (~mask), is_active);
    }
  }
  if (is_active) {
    let slot = atomicAdd(&counts_and_env[0], 1u);
    active_indices[slot] = i;
  } else {
    atomicAdd(&counts_and_env[1], 1u);
  }
}

@compute @workgroup_size(1)
fn finalize_dispatch() {
  let active_count = atomicLoad(&counts_and_env[0]);
  atomicStore(&counts_and_env[4], (active_count + 63u) / 64u);
  atomicStore(&counts_and_env[5], 1u);
  atomicStore(&counts_and_env[6], 1u);
  atomicStore(&counts_and_env[7], active_count);
}
`;function cr({device:e,particleCount:t,temperatureHeaderWords:n=0,temperatureStrideWords:r=24,temperatureWordOffset:i=0,emissivityWordOffset:a=3,flagOutputWord:o=null,flagRowWordOffset:s=0,flagBitMask:c=2,uncertaintyWordOffset:l=null,epsilonFluxWPerM2:u=0,wallTemperaturesK:d=[0,0,0,0,0,0],ambientTemperatureK:f=0}={}){if(!(t>0)||!(u>=0))throw TypeError(`Derived radiation dormancy needs positive particleCount and non-negative epsilonFluxWPerM2`);let p=[`uniform`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>L(t,e)),m=Object.fromEntries([`reset_envelope`,`reduce_envelope`,`classify_radiation`,`finalize_dispatch`].map(t=>[t,P(e,{cacheKey:`ulg-derived-radiation-dormancy-${t}.v2`,label:`ulg-derived-radiation-dormancy-${t}`,code:sr,entryPoint:t,bindings:p})])),h=e.createBuffer({label:`ulg-derived-radiation-dormancy-params`,size:80,usage:Q.UNIFORM|Q.COPY_DST}),g=new ArrayBuffer(80),_=new Uint32Array(g),v=new Float32Array(g);_.set([t,n+i,r,a],0),_.set([o==null?0:o+1,c>>>0,l==null?0:l+1,s>>>0],4),v.set([u,Number(f)>0?Number(f):0,er,0],8),v.set(d.slice(0,4).map(e=>Number(e)>0?Number(e):0),12),v.set([...d.slice(4,6).map(e=>Number(e)>0?Number(e):0),0,0],16),e.queue.writeBuffer(h,0,g);let y=e.createBuffer({label:`ulg-derived-radiation-dormant`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),b=e.createBuffer({label:`ulg-derived-radiation-dormancy-counts`,size:40,usage:Q.STORAGE|Q.INDIRECT|Q.COPY_SRC}),x=e.createBuffer({label:`ulg-derived-radiation-dormancy-active-indices`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),S=new Map;function C(n,{stateBuffer:r,derivedBuffer:i}){let a=S.get(r)?.get(i);a||(a=e.createBindGroup({layout:m.reset_envelope.bindGroupLayout,entries:[h,r,i,y,b,x].map((e,t)=>({binding:t,resource:{buffer:e}}))}),S.size>8&&S.clear(),S.has(r)||S.set(r,new Map),S.get(r).set(i,a)),n.setBindGroup(0,a),n.setPipeline(m.reset_envelope.pipeline),n.dispatchWorkgroups(1),n.setPipeline(m.reduce_envelope.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(m.classify_radiation.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(m.finalize_dispatch.pipeline),n.dispatchWorkgroups(1)}return Object.freeze({dormantBuffer:y,countBuffer:b,activeIndicesBuffer:x,indirectDispatchBuffer:b,indirectDispatchOffset:16,encodeIntoPass:C,encode(e,t){let n=e.beginComputePass({label:`ulg-derived-radiation-dormancy`});C(n,t),n.end()},destroy(){for(let e of[h,y,b,x])e.destroy()}})}var lr=`

const ULG_PRESSURE_CARRIER_LAW_REFERENCE_ONLY: u32 = 0u;
const ULG_PRESSURE_CARRIER_LAW_CLAUSIUS_PLATEAU: u32 = 1u;
const ULG_UNIVERSAL_GAS_CONSTANT_J_PER_MOL_K: f32 = 8.314462618;

struct UlgPressurePlateau {
  shifted_temperature_k: f32,
  shifted_plateau_start_j_per_kg: f32,
  shifted_plateau_end_j_per_kg: f32,
  anchor_energy_j_per_kg: f32,
  plateau_start_j_per_kg: f32,
  plateau_end_j_per_kg: f32,
  law_id: u32,
  identity: u32,
  valid: u32,
};

fn ulg_pressure_carrier_finite(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823466e+38;
}

fn ulg_pressure_carrier_finite_positive(value: f32) -> bool {
  return ulg_pressure_carrier_finite(value) && value > 0.0;
}

// Decided on the bit patterns, before any arithmetic, so a run at the
// reference pressure cannot drift by a rounding step.
fn ulg_is_reference_pressure(
  absolute_pressure_pa: f32, reference_pressure_pa: f32
) -> bool {
  return bitcast<u32>(absolute_pressure_pa)
    == bitcast<u32>(reference_pressure_pa);
}

fn ulg_pressure_plateau_invalid() -> UlgPressurePlateau {
  return UlgPressurePlateau(
    0.0, 0.0, 0.0, 0.0, 0.0, 0.0,
    ULG_PRESSURE_CARRIER_LAW_REFERENCE_ONLY, 0u, 0u
  );
}

// Slope form: beta = R / (L * M) is precomputed on the host and packed into the
// thermal material record, so a device consumer does not have to carry latent
// heat and molar mass to reach the same plateau.
fn ulg_resolve_pressure_plateau_with_slope(
  anchor_energy_j_per_kg: f32,
  anchor_temperature_k: f32,
  plateau_start_j_per_kg: f32,
  plateau_end_j_per_kg: f32,
  reference_temperature_k: f32,
  absolute_pressure_pa: f32,
  reference_pressure_pa: f32,
  inv_temperature_log_slope_per_k: f32
) -> UlgPressurePlateau {
  let ea = anchor_energy_j_per_kg;
  let e0 = plateau_start_j_per_kg;
  let e1 = plateau_end_j_per_kg;
  if (!ulg_pressure_carrier_finite(ea)
      || !ulg_pressure_carrier_finite(e0)
      || !ulg_pressure_carrier_finite(e1)
      || !ulg_pressure_carrier_finite_positive(anchor_temperature_k)
      || !ulg_pressure_carrier_finite_positive(reference_temperature_k)
      || !ulg_pressure_carrier_finite_positive(absolute_pressure_pa)
      || !ulg_pressure_carrier_finite_positive(reference_pressure_pa)
      || !ulg_pressure_carrier_finite_positive(inv_temperature_log_slope_per_k)
      || !(e0 > ea)
      || !(e1 >= e0)
      || !(reference_temperature_k > anchor_temperature_k)) {
    return ulg_pressure_plateau_invalid();
  }

  if (ulg_is_reference_pressure(absolute_pressure_pa, reference_pressure_pa)) {
    return UlgPressurePlateau(
      reference_temperature_k, e0, e1, ea, e0, e1,
      ULG_PRESSURE_CARRIER_LAW_REFERENCE_ONLY, 1u, 1u
    );
  }

  let inv_t = 1.0 / reference_temperature_k
    - inv_temperature_log_slope_per_k
      * log(absolute_pressure_pa / reference_pressure_pa);
  if (!ulg_pressure_carrier_finite_positive(inv_t)) {
    return ulg_pressure_plateau_invalid();
  }
  let shifted_temperature_k = 1.0 / inv_t;
  if (!ulg_pressure_carrier_finite_positive(shifted_temperature_k)) {
    return ulg_pressure_plateau_invalid();
  }

  let mean_heat_capacity =
    (e0 - ea) / (reference_temperature_k - anchor_temperature_k);
  let e0s = ea + mean_heat_capacity * (shifted_temperature_k - anchor_temperature_k);
  let e1s = e0s + (e1 - e0);
  if (!ulg_pressure_carrier_finite(e0s)
      || !ulg_pressure_carrier_finite(e1s)
      || !(e0s > ea)) {
    return ulg_pressure_plateau_invalid();
  }

  return UlgPressurePlateau(
    shifted_temperature_k, e0s, e1s, ea, e0, e1,
    ULG_PRESSURE_CARRIER_LAW_CLAUSIUS_PLATEAU, 0u, 1u
  );
}

// Latent-heat form, for consumers that carry L and M rather than the packed
// slope. Identical result; the slope is just derived here instead of on the
// host.
fn ulg_resolve_pressure_plateau(
  anchor_energy_j_per_kg: f32,
  anchor_temperature_k: f32,
  plateau_start_j_per_kg: f32,
  plateau_end_j_per_kg: f32,
  reference_temperature_k: f32,
  absolute_pressure_pa: f32,
  reference_pressure_pa: f32,
  latent_heat_j_per_kg: f32,
  molar_mass_kg_per_mol: f32
) -> UlgPressurePlateau {
  if (!ulg_pressure_carrier_finite_positive(latent_heat_j_per_kg)
      || !ulg_pressure_carrier_finite_positive(molar_mass_kg_per_mol)) {
    return ulg_pressure_plateau_invalid();
  }
  let l_molar = latent_heat_j_per_kg * molar_mass_kg_per_mol;
  if (!ulg_pressure_carrier_finite_positive(l_molar)) {
    return ulg_pressure_plateau_invalid();
  }
  return ulg_resolve_pressure_plateau_with_slope(
    anchor_energy_j_per_kg,
    anchor_temperature_k,
    plateau_start_j_per_kg,
    plateau_end_j_per_kg,
    reference_temperature_k,
    absolute_pressure_pa,
    reference_pressure_pa,
    ULG_UNIVERSAL_GAS_CONSTANT_J_PER_MOL_K / l_molar
  );
}

fn ulg_carrier_from_physical_energy(
  plateau: UlgPressurePlateau, physical_energy_j_per_kg: f32
) -> f32 {
  if (plateau.valid == 0u || !ulg_pressure_carrier_finite(physical_energy_j_per_kg)) {
    return physical_energy_j_per_kg;
  }
  if (plateau.identity == 1u) { return physical_energy_j_per_kg; }
  let u = physical_energy_j_per_kg;
  let ea = plateau.anchor_energy_j_per_kg;
  let e0 = plateau.plateau_start_j_per_kg;
  let e0s = plateau.shifted_plateau_start_j_per_kg;
  let e1s = plateau.shifted_plateau_end_j_per_kg;
  if (u <= ea) { return u; }
  if (u < e0s) { return ea + ((u - ea) * (e0 - ea)) / (e0s - ea); }
  if (u <= e1s) { return e0 + (u - e0s); }
  return u - (e0s - e0);
}

fn ulg_physical_energy_from_carrier(
  plateau: UlgPressurePlateau, carrier_j_per_kg: f32
) -> f32 {
  if (plateau.valid == 0u || !ulg_pressure_carrier_finite(carrier_j_per_kg)) {
    return carrier_j_per_kg;
  }
  if (plateau.identity == 1u) { return carrier_j_per_kg; }
  let c = carrier_j_per_kg;
  let ea = plateau.anchor_energy_j_per_kg;
  let e0 = plateau.plateau_start_j_per_kg;
  let e1 = plateau.plateau_end_j_per_kg;
  let e0s = plateau.shifted_plateau_start_j_per_kg;
  if (c <= ea) { return c; }
  if (c < e0) { return ea + ((c - ea) * (e0s - ea)) / (e0 - ea); }
  if (c <= e1) { return e0s + (c - e0); }
  return c + (e0s - e0);
}

// Resolve the pressure-adjusted plateau for this material's liquid-to-gas
// segment at the particle's resolved absolute pressure.
//
// Away from the reference pressure the plateau that actually contains the
// particle's physical energy is [E0*, E1*], not the packed [E0, E1]; searching
// the reference ladder directly would simply fail to recognize a boiling
// particle. Instead the particle's energy is mapped into reference-carrier
// space, the existing reference search runs unchanged, and the endpoint it
// returns is mapped back to physical energy.
//
// A material with no admitted plateau, or a nonpositive/nonfinite pressure,
// yields valid = 0 and the caller keeps the untransformed reference path.
fn carrier_plateau_for(material_id: f32, absolute_pressure_pa: f32) -> UlgPressurePlateau {
  // Refuse to interpret the pressure lane at all until the host says it is an
  // absolute pressure. There is deliberately no fallback to one atmosphere.
  if (params.absolute_pressure_authority == 0u) {
    return ulg_pressure_plateau_invalid();
  }
  var law_id = 0u;
  var reference_pressure_pa = 0.0;
  var log_slope = 0.0;
  var found = false;
  for (var record = 0u; record < params.material_record_count; record = record + 1u) {
    let base = params.material_record_offset_vec4 + record * 2u;
    let row0 = closure_rows[base];
    if (row0.x == material_id) {
      let row1 = closure_rows[base + 1u];
      law_id = u32(round(row1.y));
      reference_pressure_pa = row1.z;
      log_slope = row1.w;
      found = true;
      break;
    }
  }
  if (!found || law_id != ULG_PRESSURE_CARRIER_LAW_CLAUSIUS_PLATEAU) {
    return ulg_pressure_plateau_invalid();
  }

  // Locate the packed liquid-to-gas plateau and the liquid branch that feeds
  // it. The anchor is the phase segment ending exactly where the plateau
  // starts, which is what makes cp = (E0-Ea)/(Tref-Ta) the liquid branch's
  // mean heat capacity rather than an unrelated slope.
  var plateau_start = 0.0;
  var plateau_end = 0.0;
  var reference_temperature_k = 0.0;
  var plateau_found = false;
  for (var segment = 0u; segment < params.thermal_segment_count; segment = segment + 1u) {
    let base = params.thermal_offset_vec4 + segment * 3u;
    let row0 = closure_rows[base];
    if (
      row0.x == material_id
      && abs(row0.y - 2.0) < 0.5
      && u32(round(row0.z)) == 2u
      && u32(round(row0.w)) == 3u
    ) {
      let row1 = closure_rows[base + 1u];
      plateau_start = row1.x;
      plateau_end = row1.y;
      reference_temperature_k = row1.z;
      plateau_found = true;
      break;
    }
  }
  if (!plateau_found) { return ulg_pressure_plateau_invalid(); }

  var anchor_energy = 0.0;
  var anchor_temperature_k = 0.0;
  var anchor_found = false;
  for (var segment = 0u; segment < params.thermal_segment_count; segment = segment + 1u) {
    let base = params.thermal_offset_vec4 + segment * 3u;
    let row0 = closure_rows[base];
    let row1 = closure_rows[base + 1u];
    if (
      row0.x == material_id
      && abs(row0.y - 1.0) < 0.5
      && row1.y == plateau_start
    ) {
      anchor_energy = row1.x;
      anchor_temperature_k = row1.z;
      anchor_found = true;
      break;
    }
  }
  if (!anchor_found) { return ulg_pressure_plateau_invalid(); }

  return ulg_resolve_pressure_plateau_with_slope(
    anchor_energy,
    anchor_temperature_k,
    plateau_start,
    plateau_end,
    reference_temperature_k,
    absolute_pressure_pa,
    reference_pressure_pa,
    log_slope
  );
}

fn plateau_endpoint(
  material_id: f32,
  phase0: u32,
  phase1: u32,
  source_u: f32,
  target_phase: u32,
  absolute_pressure_pa: f32
) -> vec2<f32> {
  // Reference-carrier space. At the reference pressure this is bitwise the
  // untransformed energy, so the search below is unchanged.
  let plateau = carrier_plateau_for(material_id, absolute_pressure_pa);
  let carrier_u = ulg_carrier_from_physical_energy(plateau, source_u);
  for (var segment = 0u; segment < params.thermal_segment_count; segment = segment + 1u) {
    let base = params.thermal_offset_vec4 + segment * 3u;
    let row0 = closure_rows[base];
    let row1 = closure_rows[base + 1u];
    if (
      row0.x == material_id
      && abs(row0.y - 2.0) < 0.5
      && u32(round(row0.z)) == phase0
      && u32(round(row0.w)) == phase1
      && carrier_u >= row1.x - params.relative_tolerance * max(1.0, abs(row1.x))
      && carrier_u <= row1.y + params.relative_tolerance * max(1.0, abs(row1.y))
    ) {
      if (target_phase == phase0) {
        return vec2<f32>(ulg_physical_energy_from_carrier(plateau, row1.x), 1.0);
      }
      if (target_phase == phase1) {
        return vec2<f32>(ulg_physical_energy_from_carrier(plateau, row1.y), 1.0);
      }
    }
  }
  return vec2<f32>(0.0, 0.0);
}

`,ur=new WeakMap,dr=`peercompute.ulg.sph-phase-carrier-transfer.v2`,fr=le({producerFamily:`sph-phase-carrier-transfer-submitted-work`}),pr=le({producerFamily:`sph-phase-carrier-output`}),mr=`peercompute.ulg.sph-phase-carrier-plan.v2`,hr=1e-7,gr=`no-full-readback`,$={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},_r={READ:globalThis.GPUMapMode?.READ??1},vr=1347700273,yr=1,br=254;function xr(e,t,{allowLawsQuiescentSingleLane:n=!1}={}){let r=Number(t),i=Number.isSafeInteger(r)&&r>0,a=i?r:0,o=Number(e?.lineageCapacity),s=Number(e?.primaryCapacity),c=Number(e?.phaseLaneCount),l=Number(e?.phaseLaneStride),u=Number(e?.companionStart),d=Number(e?.companionCapacity),f=Number(e?.particleCapacity),p=c===4&&l===o&&u===o&&d===o*(c-1)&&o*c===a,m=n===!0&&c===1&&l===o&&u===o&&d===0&&o===a&&e?.phaseCompanionLanesRequired===!1;return e?.schema===`peercompute.ulg.sph-phase-carrier-plan.v2`&&i&&e?.status===`phase-lane-capacity-ready`&&Number.isSafeInteger(o)&&o>0&&Number.isSafeInteger(s)&&s===o&&Number.isSafeInteger(c)&&Number.isSafeInteger(l)&&Number.isSafeInteger(u)&&Number.isSafeInteger(d)&&Number.isSafeInteger(f)&&f===a&&(p||m)?{accepted:!0,status:`phase-carrier-plan-admitted`,lineageCapacity:o,primaryCapacity:s,phaseLaneCount:c,phaseLaneStride:l,companionStart:u,companionCapacity:d,particleCapacity:f}:{accepted:!1,status:`phase-carrier-plan-rejected`,lineageCapacity:0,primaryCapacity:0,phaseLaneCount:0,phaseLaneStride:0,companionStart:0,companionCapacity:0,particleCapacity:a}}function Sr({sphParticleState:e,mlsMpmParticleState:t,thermalMaterialTable:n,mechanicsMaterialTable:r,phaseCarrierPlan:i}){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`Phase-carrier transfer requires a packed SPH particle state`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`Phase-carrier transfer requires a packed MLS-MPM particle state`);if(e.particleCount!==t.particleCount)throw RangeError(`Phase-carrier transfer requires matching particle counts`);if(!(n?.segments instanceof Float32Array))throw TypeError(`Phase-carrier transfer requires a packed thermal segment table`);if(!(n?.records instanceof Float32Array))throw TypeError(`Phase-carrier transfer requires packed thermal material records for the pressure carrier law`);if(r?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`Phase-carrier transfer requires a mechanics material table`);let a=xr(i||e.phaseCarrierPlan,e.particleCount);if(!a.accepted)throw RangeError(`Phase-carrier transfer rejected an invalid fixed phase-lane plan`);return a}function Cr(e,t,n,r=0){return Ce(e.createBuffer({label:t,size:Math.max(4,n),usage:$.STORAGE|r}),e)}function wr(e,t,n,r=0){let i=Cr(e,t,n.byteLength,$.COPY_DST|r);try{n.byteLength>0&&e.queue.writeBuffer(i,0,n)}catch(e){try{i.destroy?.()}catch{}throw e}return i}function Tr(e,t){let n=E(t),r=e.segments,i=t.records.subarray(0,t.phaseRecordCount*12),a=n>0?t.records.subarray(n*4):new Float32Array,o=e.records,s=new Float32Array(r.length+i.length+o.length+a.length);return s.set(r,0),s.set(i,r.length),s.set(o,r.length+i.length),s.set(a,r.length+i.length+o.length),{values:s,thermalSegmentCount:Math.floor(r.length/12),mechanicsRecordCount:Math.floor(i.length/12),materialRecordCount:Math.floor(o.length/8),thermalOffsetVec4:0,mechanicsOffsetVec4:Math.floor(r.length/4),materialRecordOffsetVec4:Math.floor((r.length+i.length)/4)}}function Er(e,t){let n=Tr(e,t),r=e.explicitVaporizationRecords instanceof Float32Array?e.explicitVaporizationRecords:new Float32Array;if(r.length%8!=0)throw RangeError(`explicit vaporization records use stride 8`);let i=new Float32Array(n.values.length+r.length);i.set(n.values,0),i.set(r,n.values.length);let a=n.materialRecordOffsetVec4+n.materialRecordCount*2;return{...n,values:i,gasRecordCount:n.values.length/4-a,vaporizationOffsetVec4:n.values.length/4,vaporizationRecordCount:r.length/8}}var Dr=new WeakMap;function Or(e){let t=Dr.get(e);return t||(t=wr(e,`ulg-sph-phase-carrier-transfer-interface-front-absent`,new Uint32Array(24)),Dr.set(e,t)),t}function kr(e,t){let n=e||null,r=Number(n?.epoch),i=Number(n?.headerWords),a=Number(n?.rowWords);return!n?.buffer||we(n.buffer)!==t||!Number.isSafeInteger(r)||r<=0||r>=2**29||!Number.isSafeInteger(i)||i<0||!Number.isSafeInteger(a)||a<24?null:Object.freeze({buffer:n.buffer,epoch:r,headerWords:i,rowWords:a})}function Ar({particleCount:e,plan:t,closure:n,absolutePressureAuthority:r=!1,interfaceFront:i=null}){let a=new ArrayBuffer(96),o=new DataView(a);return o.setUint32(0,e,!0),o.setUint32(4,t.lineageCapacity,!0),o.setUint32(8,t.phaseLaneCount,!0),o.setUint32(12,t.phaseLaneStride,!0),o.setUint32(16,n.thermalSegmentCount,!0),o.setUint32(20,n.mechanicsRecordCount,!0),o.setUint32(24,n.thermalOffsetVec4,!0),o.setUint32(28,n.mechanicsOffsetVec4,!0),o.setUint32(32,br,!0),o.setFloat32(36,hr,!0),o.setFloat32(40,2e-4,!0),o.setFloat32(44,1e-20,!0),o.setUint32(48,n.materialRecordCount,!0),o.setUint32(52,n.materialRecordOffsetVec4,!0),o.setUint32(56,+(r===!0),!0),o.setFloat32(60,0,!0),o.setUint32(64,+!!i,!0),o.setUint32(68,i?i.epoch:0,!0),o.setUint32(72,i?i.headerWords:0,!0),o.setUint32(76,i?i.rowWords:0,!0),o.setUint32(80,n.gasRecordCount??0,!0),o.setUint32(84,n.vaporizationOffsetVec4??0,!0),o.setUint32(88,n.vaporizationRecordCount??0,!0),a}function jr(e){return new Uint32Array([vr,yr,0,0,0,0,0,4294967295,0,0,0,0,0,0,0,0])}var Mr=`
${lr}
${x}
struct PhaseTransferParams {
  particle_count: u32,
  lineage_capacity: u32,
  phase_lane_count: u32,
  phase_lane_stride: u32,
  thermal_segment_count: u32,
  mechanics_record_count: u32,
  thermal_offset_vec4: u32,
  mechanics_offset_vec4: u32,
  reserved_status: u32,
  fraction_validation_epsilon: f32,
  relative_tolerance: f32,
  mass_epsilon: f32,
  material_record_count: u32,
  material_record_offset_vec4: u32,
  // Nonzero only when the host declares that mechanics lane 28 holds a real
  // absolute pressure. It does not by default: the host currently packs a
  // depth-derived hydrostatic *gauge* prestress there, and reading a gauge
  // value as absolute would put deep water at a few kPa absolute and boil it.
  // While this is zero the pressure plateau fails closed and every particle
  // resolves on the reference ladder, which is the pre-Slice-9 behavior.
  absolute_pressure_authority: u32,
  fraction_activation_epsilon: f32,
  // Interface phase-front skin conversion (plan/todo/interface-resolution.md).
  // Rows come from the SS thermal proposal's derived buffer; a row is consumed
  // only when its stamp carries this step's front_epoch.
  front_enabled: u32,
  front_epoch: u32,
  front_header_words: u32,
  front_row_words: u32,
  // Transfer-local closure tail (packSphPhaseCarrierTransferClosureRows).
  gas_record_count: u32,
  vaporization_offset_vec4: u32,
  vaporization_record_count: u32,
  _closure_pad: u32,
};

struct FrontConversion {
  ready: u32,
  own_phase: u32,
  target_phase: u32,
  mass: f32,
  target_energy: f32,
  own_energy: f32,
  temperature: f32,
  // The converted mass is born at its contact faces; the remainder moves by
  // -mass * offset / (m - mass) so the lineage's first moment is unchanged.
  face_offset: vec3<f32>,
  own_offset: vec3<f32>,
};

struct LineagePhases {
  phase_mask: u32,
  count: u32,
  valid: u32,
  error_bits: u32,
  material_id: f32,
};

struct PhaseAggregate {
  mass: f32,
  current_volume: f32,
  first_moment: vec3<f32>,
  momentum: vec3<f32>,
  internal_energy: f32,
  source_kinetic_energy: f32,
  temperature_mass: f32,
  smoothing_length: f32,
  entity_count: f32,
  radius_cubed: f32,
  template_index: u32,
  template_component_mass: f32,
};

@group(0) @binding(0) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> source_thermo: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> source_mechanics: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> closure_rows: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> out_state: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> out_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> out_mechanics: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> evidence: array<atomic<u32>>;
@group(0) @binding(8) var<uniform> params: PhaseTransferParams;
@group(0) @binding(9) var<storage, read> interface_front: array<u32>;

const EVIDENCE_MAGIC: u32 = 0x50544631u;
const EVIDENCE_VERSION: u32 = 1u;
const ERROR_LAYOUT: u32 = 1u;
const ERROR_NONFINITE: u32 = 2u;
const ERROR_MATERIAL: u32 = 4u;
const ERROR_FRACTION: u32 = 8u;
const ERROR_PHASE_COUNT: u32 = 16u;
const ERROR_PLATEAU: u32 = 32u;
const ERROR_ENERGY: u32 = 64u;
const ERROR_MECHANICS: u32 = 128u;
const ERROR_VOLUME: u32 = 256u;
const INVALID_INDEX: u32 = 0xffffffffu;

fn finite_f32(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823e38;
}

fn nearly_equal(a: f32, b: f32) -> bool {
  return abs(a - b) <= params.relative_tolerance * max(1.0, max(abs(a), abs(b)));
}

fn state0(index: u32) -> vec4<f32> { return source_state[index * 2u]; }
fn state1(index: u32) -> vec4<f32> { return source_state[index * 2u + 1u]; }
fn thermo0(index: u32) -> vec4<f32> { return source_thermo[index * 3u]; }
fn thermo1(index: u32) -> vec4<f32> { return source_thermo[index * 3u + 1u]; }
fn thermo2(index: u32) -> vec4<f32> { return source_thermo[index * 3u + 2u]; }

// Interface phase-front skin conversion. The thermal proposal partitioned the
// pair heat a carrier received across a contact whose interface temperature
// lies past one of its own transition temperatures T*: the part its bulk could
// conduct away from a front pinned at T* stayed sensible, and the excess E is
// latent work on the skin. Here that skin mass m = E / (u_target - u_pre)
// leaves the carrier as the next phase at T*, and the remaining mass keeps the
// rest of the carrier's energy, so the lineage's energy is unchanged.
// A carrier converts at most once per step: the interface skin front when the
// thermal proposal stamped one, otherwise the bulk explicit-branch fusion.
fn front_conversion(source_index: u32) -> FrontConversion {
  let skin = skin_front_conversion(source_index);
  if (skin.ready == 1u) { return skin; }
  let fusion = explicit_fusion_conversion(source_index);
  if (fusion.ready == 1u) { return fusion; }
  return explicit_boiling_conversion(source_index);
}

// ln p_eq(T, P) - ln P of an explicit condensable (its model's own curve,
// see sphThermalGpuKernel.js explicitVaporizationRecord). Positive means the
// liquid's saturation pressure exceeds the total pressure: it boils.
fn explicit_boiling_excess(record: u32, temperature: f32, pressure: f32) -> f32 {
  let base = params.vaporization_offset_vec4 + record * 2u;
  let a = closure_rows[base];
  let b = closure_rows[base + 1u];
  let t_ref = a.y;
  let p_ref = a.z;
  let h_fg = a.w;
  let dcp = b.x;
  let r = b.y;
  let v_l = b.z;
  let dt = temperature - t_ref;
  return log(p_ref) + h_fg / r * (dt / t_ref) / temperature
    + dcp / r * (log(1.0 + dt / t_ref) - dt / temperature)
    + v_l * (pressure - p_ref) / (r * temperature)
    - log(pressure);
}

// Bulk boiling for explicit-branch condensables: a liquid whose temperature
// exceeds T_sat(P) at its own absolute pressure sends
// m (u - u_l(T_sat)) / (u_g(T_sat) - u_l(T_sat)) to its gas lane at
// u_g(T_sat); the remainder keeps the rest of its energy (energy-exact). Only
// liquid -> gas: below boiling, evaporation and condensation depend on the
// vapor's partial pressure, which is the vapor-exchange law's authority.
// Without absolute-pressure authority the pressure is the reference ladder's
// (as the legacy plateau boils on its packed reference plateau).
fn explicit_boiling_conversion(source_index: u32) -> FrontConversion {
  let none = FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
  if (params.vaporization_record_count == 0u) { return none; }
  let s0 = state0(source_index);
  let s1 = state1(source_index);
  let t0 = thermo0(source_index);
  let fractions = thermo1(source_index);
  let mass = s0.w;
  let energy = s1.w;
  if (!(mass > params.mass_epsilon) || !finite_f32(energy)) { return none; }
  if (!nearly_equal(fractions.y, 1.0) || fractions.x > params.fraction_activation_epsilon
    || fractions.z > params.fraction_activation_epsilon || fractions.w > params.fraction_activation_epsilon) {
    return none;
  }
  var record = INVALID_INDEX;
  for (var index = 0u; index < params.vaporization_record_count; index = index + 1u) {
    let row = closure_rows[params.vaporization_offset_vec4 + index * 2u];
    if (row.x == t0.x && closure_rows[params.vaporization_offset_vec4 + index * 2u + 1u].w > 0.0) {
      record = index;
      break;
    }
  }
  if (record == INVALID_INDEX) { return none; }
  let pressure = select(
    closure_rows[params.vaporization_offset_vec4 + record * 2u + 1u].w,
    source_mechanics[source_index * 8u + 7u].x,
    params.absolute_pressure_authority != 0u
  );
  if (!finite_f32(pressure) || !(pressure > 0.0)) { return none; }
  // The liquid's temperature on its own packed branch line.
  var liquid_lo = 0.0;
  var liquid_hi = 0.0;
  var energy_lo = 0.0;
  var energy_hi = 0.0;
  var found = false;
  for (var segment = 0u; segment < params.thermal_segment_count; segment = segment + 1u) {
    let base = params.thermal_offset_vec4 + segment * 3u;
    let row0 = closure_rows[base];
    if (row0.x == t0.x && row0.y > 2.5 && u32(round(row0.z)) == 2u && u32(round(row0.w)) == 2u) {
      let row1 = closure_rows[base + 1u];
      energy_lo = row1.x; energy_hi = row1.y; liquid_lo = row1.z; liquid_hi = row1.w;
      found = true;
      break;
    }
  }
  if (!found || !(energy_hi > energy_lo) || !(liquid_hi > liquid_lo)) { return none; }
  let temperature = liquid_lo + (energy - energy_lo) * (liquid_hi - liquid_lo) / (energy_hi - energy_lo);
  if (!finite_f32(temperature) || !(temperature > liquid_lo)
    || !(explicit_boiling_excess(record, temperature, pressure) > 0.0)) { return none; }
  // T_sat(P) by bisection on the monotone excess (positive latent heat).
  var lo = liquid_lo;
  var hi = temperature;
  if (explicit_boiling_excess(record, lo, pressure) > 0.0) { return none; }
  for (var iteration = 0u; iteration < 40u; iteration = iteration + 1u) {
    let mid = 0.5 * (lo + hi);
    if (explicit_boiling_excess(record, mid, pressure) > 0.0) { hi = mid; } else { lo = mid; }
  }
  let saturation_temperature = hi;
  let liquid_energy = explicit_branch_energy_at(t0.x, 2u, saturation_temperature);
  let gas_energy = explicit_branch_energy_at(t0.x, 3u, saturation_temperature);
  if (liquid_energy.y != 1.0 || gas_energy.y != 1.0 || !(gas_energy.x > liquid_energy.x)
    || !(energy > liquid_energy.x)) { return none; }
  var converted = min(mass * (energy - liquid_energy.x) / (gas_energy.x - liquid_energy.x), mass);
  if (!finite_f32(converted) || !(converted > params.mass_epsilon)) { return none; }
  let whole = mass - converted <= params.mass_epsilon;
  let lineage_index = source_index % params.phase_lane_stride;
  let target_s0 = state0(phase_lane_index(lineage_index, 3u));
  // Gas never enters contact, so an existing gas carrier may gather from
  // anywhere; an empty gas lane nucleates only on a non-sliver conversion.
  if (!(target_s0.w > params.mass_epsilon) && !whole && converted < FUSION_NUCLEATION_FRACTION * mass) {
    return none;
  }
  var converted_energy = gas_energy.x;
  var own_energy = energy;
  if (whole) {
    converted = mass;
    converted_energy = energy;
  } else {
    own_energy = (mass * energy - converted * gas_energy.x) / (mass - converted);
    if (!finite_f32(own_energy)) { return none; }
  }
  return FrontConversion(1u, 2u, 3u, converted, converted_energy, own_energy,
    saturation_temperature, vec3<f32>(0.0), vec3<f32>(0.0));
}

const EXPLICIT_FUSION_LAW: u32 = 2u;
// Fraction of a carrier that must convert before it nucleates an empty
// condensed lane (~0.16 K of ice superheat). A smaller excess stays sensible
// until it accumulates, so no step's sliver becomes a free carrier.
const FUSION_NUCLEATION_FRACTION: f32 = 1.0e-3;

struct ExplicitFusion {
  valid: u32,
  temperature: f32,
  solid_energy: f32,
  liquid_energy: f32,
};

// u on the material's packed explicit branch for phase_id at temperature,
// from the same endpoints the thermal kernel inverts (y = 1 when found).
fn explicit_branch_energy_at(material_id: f32, phase_id: u32, temperature: f32) -> vec2<f32> {
  for (var segment = 0u; segment < params.thermal_segment_count; segment = segment + 1u) {
    let base = params.thermal_offset_vec4 + segment * 3u;
    let row0 = closure_rows[base];
    if (row0.x != material_id || row0.y < 2.5
      || u32(round(row0.z)) != phase_id || u32(round(row0.w)) != phase_id) { continue; }
    let row1 = closure_rows[base + 1u];
    if (!(row1.y > row1.x) || !(row1.w > row1.z)
      || !(temperature >= row1.z) || !(temperature <= row1.w)) { return vec2<f32>(0.0, 0.0); }
    return vec2<f32>(row1.x + (temperature - row1.z) * (row1.y - row1.x) / (row1.w - row1.z), 1.0);
  }
  return vec2<f32>(0.0, 0.0);
}

fn explicit_fusion_for(material_id: f32) -> ExplicitFusion {
  let none = ExplicitFusion(0u, 0.0, 0.0, 0.0);
  for (var record = 0u; record < params.material_record_count; record = record + 1u) {
    let base = params.material_record_offset_vec4 + record * 2u;
    if (closure_rows[base].x != material_id) { continue; }
    let row1 = closure_rows[base + 1u];
    if (u32(round(row1.y)) != EXPLICIT_FUSION_LAW || !finite_f32(row1.w) || !(row1.w > 0.0)) {
      return none;
    }
    let solid = explicit_branch_energy_at(material_id, 1u, row1.w);
    let liquid = explicit_branch_energy_at(material_id, 2u, row1.w);
    if (solid.y != 1.0 || liquid.y != 1.0 || !(liquid.x > solid.x)) { return none; }
    return ExplicitFusion(1u, row1.w, solid.x, liquid.x);
  }
  return none;
}

// Bulk equilibrium fusion for explicit-branch (phase-caloric) materials, which
// have no plateau rows: phase is selected explicitly, so energy alone never
// melts or freezes a carrier there. A solid above u_s(T_f) sends
// m (u - u_s) / (u_l - u_s) to its liquid lane at u_l(T_f); a liquid below
// u_l(T_f) freezes m (u_l - u) / (u_l - u_s) at u_s(T_f). The remainder keeps
// the rest of the carrier's energy, so the lineage's energy is unchanged. The
// converted mass is born nested at the parent's centre (as a condensed skin is).
fn explicit_fusion_conversion(source_index: u32) -> FrontConversion {
  let none = FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
  let s0 = state0(source_index);
  let s1 = state1(source_index);
  let t0 = thermo0(source_index);
  let fractions = thermo1(source_index);
  let mass = s0.w;
  let energy = s1.w;
  if (!(mass > params.mass_epsilon) || !finite_f32(energy)) { return none; }
  var own_phase = 0u;
  for (var lane = 0u; lane < 4u; lane = lane + 1u) {
    let fraction = fractions[lane];
    if (fraction > params.fraction_activation_epsilon) {
      if (own_phase != 0u || !nearly_equal(fraction, 1.0)) { return none; }
      own_phase = lane + 1u;
    }
  }
  if (own_phase != 1u && own_phase != 2u) { return none; }
  let fusion = explicit_fusion_for(t0.x);
  if (fusion.valid == 0u) { return none; }
  let latent = fusion.liquid_energy - fusion.solid_energy;
  var target_phase = 0u;
  var converted = 0.0;
  var target_energy = 0.0;
  if (own_phase == 1u && energy > fusion.solid_energy) {
    target_phase = 2u;
    converted = mass * (energy - fusion.solid_energy) / latent;
    target_energy = fusion.liquid_energy;
  } else if (own_phase == 2u && energy < fusion.liquid_energy) {
    target_phase = 1u;
    converted = mass * (fusion.liquid_energy - energy) / latent;
    target_energy = fusion.solid_energy;
  } else {
    return none;
  }
  converted = min(converted, mass);
  if (!finite_f32(converted) || !(converted > params.mass_epsilon)) { return none; }
  let whole = mass - converted <= params.mass_epsilon;
  let lineage_index = source_index % params.phase_lane_stride;
  let target_index = phase_lane_index(lineage_index, target_phase);
  let target_s0 = state0(target_index);
  if (!(target_s0.w > params.mass_epsilon)) {
    if (!whole && converted < FUSION_NUCLEATION_FRACTION * mass) { return none; }
  } else {
    // Merge only into a target carrier this one still touches; one that has
    // moved away would otherwise be pulled across the scene (skin rule).
    let own_row4 = source_mechanics[source_index * 8u + 4u];
    let target_row4 = source_mechanics[target_index * 8u + 4u];
    let own_edge = pow(max(own_row4.z * own_row4.w, 0.0), 1.0 / 3.0);
    let target_edge = pow(max(target_row4.z * target_row4.w, 0.0), 1.0 / 3.0);
    if (!(distance(s0.xyz, target_s0.xyz) <= 0.5 * (own_edge + target_edge))) { return none; }
  }
  var converted_energy = target_energy;
  var own_energy = energy;
  if (whole) {
    converted = mass;
    converted_energy = energy;
  } else {
    own_energy = (mass * energy - converted * target_energy) / (mass - converted);
    if (!finite_f32(own_energy)) { return none; }
  }
  return FrontConversion(1u, own_phase, target_phase, converted,
    converted_energy, own_energy, fusion.temperature, vec3<f32>(0.0), vec3<f32>(0.0));
}

// When a rising gas carrier (phase 3) partially condenses onto the liquid-gas
// plateau while its lineage's liquid carrier (phase 2) is occupied at a
// non-local distance (e.g. a floor pool), keep the micron-scale condensate
// co-advected inside the vapor parcel instead of teleporting it across empty
// space into the distant pool.
fn separated_vapor_retains_condensate(lineage_index: u32, source_index: u32) -> bool {
  let s0 = state0(source_index);
  if (!(s0.w > params.mass_epsilon)) { return false; }
  let fractions = thermo1(source_index);
  if (
    fractions.x > params.fraction_activation_epsilon
    || fractions.w > params.fraction_activation_epsilon
    || !(fractions.y > params.fraction_activation_epsilon)
    || !(fractions.z > params.fraction_activation_epsilon)
  ) { return false; }
  let liquid_index = phase_lane_index(lineage_index, 2u);
  let liquid_s0 = state0(liquid_index);
  if (!(liquid_s0.w > params.mass_epsilon)) { return false; }
  let liquid_row4 = source_mechanics[liquid_index * 8u + 4u];
  let liquid_edge = pow(max(liquid_row4.z * liquid_row4.w, 0.0), 1.0 / 3.0);
  return !(distance(s0.xyz, liquid_s0.xyz) <= 0.35 * liquid_edge);
}

fn retained_vapor_condensate_fraction(
  target_index: u32,
  target_phase: u32,
  material_id: f32,
  specific_energy: f32
) -> f32 {
  if (
    target_phase != 3u
    || front_conversion(target_index).ready != 0u
    || !separated_vapor_retains_condensate(target_index % params.phase_lane_stride, target_index)
  ) {
    return 0.0;
  }
  let absolute_pressure_pa = source_mechanics[target_index * 8u + 7u].x;
  let e0 = plateau_endpoint(material_id, 2u, 3u, specific_energy, 2u, absolute_pressure_pa);
  let e1 = plateau_endpoint(material_id, 2u, 3u, specific_energy, 3u, absolute_pressure_pa);
  if (e0.y == 0.0 || e1.y == 0.0 || !(e1.x > e0.x) || specific_energy >= e1.x) {
    return 0.0;
  }
  return clamp((e1.x - specific_energy) / (e1.x - e0.x), 0.0, 1.0);
}

fn skin_front_conversion(source_index: u32) -> FrontConversion {
  var none = FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
  if (params.front_enabled == 0u || params.front_row_words < 24u) { return none; }
  let row = params.front_header_words + source_index * params.front_row_words;
  if (row + 24u > arrayLength(&interface_front)) { return none; }
  let stamp = interface_front[row + 19u];
  if ((stamp >> 3u) != params.front_epoch || params.front_epoch == 0u) { return none; }
  let target_phase = stamp & 7u;
  let s0 = state0(source_index);
  let s1 = state1(source_index);
  let t0 = thermo0(source_index);
  let fractions = thermo1(source_index);
  let mass = s0.w;
  if (!(mass > params.mass_epsilon) || target_phase < 1u || target_phase > 4u) { return none; }
  // Only a single-phase carrier has a bulk below its own front. A carrier
  // already on a plateau is at T* everywhere and splits by equilibrium.
  var own_phase = 0u;
  for (var lane = 0u; lane < 4u; lane = lane + 1u) {
    let fraction = fractions[lane];
    if (fraction > params.fraction_activation_epsilon) {
      if (own_phase != 0u || !nearly_equal(fraction, 1.0)) { return none; }
      own_phase = lane + 1u;
    }
  }
  if (own_phase == 0u || own_phase == target_phase) { return none; }
  if (target_phase != own_phase + 1u && target_phase + 1u != own_phase) { return none; }
  let skin_energy_j = bitcast<f32>(interface_front[row + 15u]);
  let source_energy = bitcast<f32>(interface_front[row + 16u]);
  let target_energy = bitcast<f32>(interface_front[row + 17u]);
  let front_temperature = bitcast<f32>(interface_front[row + 18u]);
  let face_offset = vec3<f32>(
    bitcast<f32>(interface_front[row + 20u]),
    bitcast<f32>(interface_front[row + 21u]),
    bitcast<f32>(interface_front[row + 22u])
  );
  if (
    !finite_f32(face_offset.x) || !finite_f32(face_offset.y) || !finite_f32(face_offset.z)
  ) { return none; }
  // A lane holds one carrier per phase per lineage. Converting into a
  // condensed lane whose carrier sits elsewhere would merge the skin into it
  // and pull that solid or liquid carrier across the scene to the face,
  // which contact must then undo every step. Convert into a condensed lane
  // only while it is empty or already touches this face. Gas never enters
  // contact, so a gas lane may gather its skin from anywhere.
  // A condensed skin (melt or freeze) deposits onto condensed matter that is
  // already there; it never nucleates a free carrier. An empty condensed lane
  // would turn one step's skin (~1e-12 kg for iron) into a free solid beside
  // 1e-4 kg neighbours, a contact the Jacobi solve cannot converge on. Its
  // energy then stays in the bulk, which the canonical apply already holds.
  if (target_phase <= 2u) {
    let lineage_index = source_index % params.phase_lane_stride;
    let target_index = phase_lane_index(lineage_index, target_phase);
    let target_s0 = state0(target_index);
    if (!(target_s0.w > params.mass_epsilon)) { return none; }
    {
      let own_row4 = source_mechanics[source_index * 8u + 4u];
      let target_row4 = source_mechanics[target_index * 8u + 4u];
      let own_edge = pow(max(own_row4.z * own_row4.w, 0.0), 1.0 / 3.0);
      let target_edge = pow(max(target_row4.z * target_row4.w, 0.0), 1.0 / 3.0);
      let face_position = s0.xyz + face_offset;
      if (
        !(distance(face_position, target_s0.xyz) <= 0.5 * (own_edge + target_edge))
      ) { return none; }
    }
  }
  let denominator = target_energy - source_energy;
  if (
    !finite_f32(skin_energy_j) || !finite_f32(source_energy)
    || !finite_f32(target_energy) || !finite_f32(front_temperature)
    || !finite_f32(denominator) || denominator == 0.0
    || skin_energy_j * denominator <= 0.0 || front_temperature <= 0.0
  ) { return none; }
  var converted = min(skin_energy_j / denominator, mass);
  if (!(converted > params.mass_epsilon)) { return none; }
  let energy = s1.w;
  var own_energy = energy;
  var converted_energy = target_energy;
  // Gas never enters contact, so a gas skin is born at its contact face. A
  // condensed skin (melt or freeze) is born nested at the parent's centre:
  // the contact graph occludes a companion wholly inside its parent, while a
  // new solid or liquid at the face would sit squeezed between two carriers.
  var converted_offset = select(vec3<f32>(0.0), face_offset, target_phase >= 3u);
  var own_offset = vec3<f32>(0.0);
  if (mass - converted <= params.mass_epsilon) {
    // The whole carrier converts; it carries its own energy and place.
    converted = mass;
    converted_energy = energy;
    converted_offset = vec3<f32>(0.0);
  } else {
    own_energy = (mass * energy - converted * target_energy) / (mass - converted);
    own_offset = -converted_offset * (converted / (mass - converted));
    if (!finite_f32(own_energy)) { return none; }
  }
  return FrontConversion(1u, own_phase, target_phase, converted,
    converted_energy, own_energy, front_temperature, converted_offset, own_offset);
}

fn phase_lane_index(lineage_index: u32, phase_id: u32) -> u32 {
  return (phase_id - 1u) * params.phase_lane_stride + lineage_index;
}

fn mechanics_record_index(material_id: f32, phase_id: u32) -> u32 {
  for (var record = 0u; record < params.mechanics_record_count; record = record + 1u) {
    let row0 = closure_rows[params.mechanics_offset_vec4 + record * 3u];
    if (row0.x == material_id && u32(round(row0.y)) == phase_id) {
      return record;
    }
  }
  return INVALID_INDEX;
}

fn closure_sound_speed(record: u32, temperature: f32) -> f32 {
  let row1 = closure_rows[params.mechanics_offset_vec4 + record * 3u + 1u];
  let end = params.material_record_offset_vec4 + params.material_record_count * 2u;
  if (row1.w != 2.0 || params.gas_record_count == 0u) { return row1.z; }
  if (params.gas_record_count != params.mechanics_record_count
    || arrayLength(&closure_rows) < end + params.gas_record_count) { return -1.0; }
  return gas_constitutive_sound_speed(closure_rows[end + record], temperature);
}

fn lineage_phases(lineage_index: u32) -> LineagePhases {
  var phase_set = LineagePhases(0u, 0u, 1u, 0u, 0.0);
  for (var source_phase = 1u; source_phase <= 4u; source_phase = source_phase + 1u) {
    let source_index = phase_lane_index(lineage_index, source_phase);
    let s0 = state0(source_index);
    let s1 = state1(source_index);
    if (!(s0.w > params.mass_epsilon)) { continue; }
    let t0 = thermo0(source_index);
    let fractions = thermo1(source_index);
    let mechanics_row4 = source_mechanics[source_index * 8u + 4u];
    let current_volume = mechanics_row4.z * mechanics_row4.w;
    if (
      !finite_f32(s0.x) || !finite_f32(s0.y) || !finite_f32(s0.z)
      || !finite_f32(s0.w) || !finite_f32(s1.x) || !finite_f32(s1.y)
      || !finite_f32(s1.z) || !finite_f32(s1.w) || !finite_f32(t0.x)
      || t0.x < 1.0 || t0.x > 16777215.0
    ) {
      phase_set.valid = 0u;
      phase_set.error_bits = phase_set.error_bits | ERROR_NONFINITE;
      return phase_set;
    }
    if (
      !finite_f32(mechanics_row4.z)
      || !finite_f32(mechanics_row4.w)
      || !finite_f32(current_volume)
      || !(mechanics_row4.z > 0.0)
      || !(mechanics_row4.w > 0.0)
      || !(current_volume > 0.0)
    ) {
      phase_set.valid = 0u;
      phase_set.error_bits = phase_set.error_bits | ERROR_VOLUME;
      return phase_set;
    }
    if (phase_set.material_id == 0.0) {
      phase_set.material_id = t0.x;
    } else if (phase_set.material_id != t0.x) {
      phase_set.valid = 0u;
      phase_set.error_bits = phase_set.error_bits | ERROR_MATERIAL;
      return phase_set;
    }
    var fraction_sum = 0.0;
    var positive_count = 0u;
    var local_phase0 = 0u;
    var local_phase1 = 0u;
    for (var lane = 0u; lane < 4u; lane = lane + 1u) {
      let fraction = fractions[lane];
      if (!finite_f32(fraction) || fraction < -params.fraction_validation_epsilon || fraction > 1.0 + params.fraction_validation_epsilon) {
        phase_set.valid = 0u;
        phase_set.error_bits = phase_set.error_bits | ERROR_FRACTION;
        return phase_set;
      }
      fraction_sum = fraction_sum + max(fraction, 0.0);
      if (fraction > params.fraction_activation_epsilon) {
        let phase_id = lane + 1u;
        let phase_bit = 1u << (phase_id - 1u);
        if ((phase_set.phase_mask & phase_bit) == 0u) {
          phase_set.phase_mask = phase_set.phase_mask | phase_bit;
          phase_set.count = phase_set.count + 1u;
        }
        if (positive_count == 0u) { local_phase0 = phase_id; }
        if (positive_count == 1u) { local_phase1 = phase_id; }
        positive_count = positive_count + 1u;
      }
    }
    if (!nearly_equal(fraction_sum, 1.0) || positive_count == 0u || positive_count > 2u) {
      phase_set.valid = 0u;
      phase_set.error_bits = phase_set.error_bits | ERROR_FRACTION | ERROR_PHASE_COUNT;
      return phase_set;
    }
    if (positive_count == 2u) {
      if (local_phase1 < local_phase0) {
        let swap = local_phase0;
        local_phase0 = local_phase1;
        local_phase1 = swap;
      }
      let absolute_pressure_pa = source_mechanics[source_index * 8u + 7u].x;
      let e0 = plateau_endpoint(
        t0.x, local_phase0, local_phase1, s1.w, local_phase0, absolute_pressure_pa
      );
      let e1 = plateau_endpoint(
        t0.x, local_phase0, local_phase1, s1.w, local_phase1, absolute_pressure_pa
      );
      if (e0.y == 0.0 || e1.y == 0.0) {
        phase_set.valid = 0u;
        phase_set.error_bits = phase_set.error_bits | ERROR_PLATEAU;
        return phase_set;
      }
      let reconstructed = fractions[local_phase0 - 1u] * e0.x
        + fractions[local_phase1 - 1u] * e1.x;
      if (!nearly_equal(reconstructed, s1.w)) {
        phase_set.valid = 0u;
        phase_set.error_bits = phase_set.error_bits | ERROR_ENERGY;
        return phase_set;
      }
    }
    let conversion = front_conversion(source_index);
    if (conversion.ready == 1u) {
      let converted_bit = 1u << (conversion.target_phase - 1u);
      if ((phase_set.phase_mask & converted_bit) == 0u) {
        phase_set.phase_mask = phase_set.phase_mask | converted_bit;
        phase_set.count = phase_set.count + 1u;
      }
    }
  }
  return phase_set;
}

fn source_component_energy(source_index: u32, target_phase: u32) -> vec2<f32> {
  let s1 = state1(source_index);
  let t0 = thermo0(source_index);
  let fractions = thermo1(source_index);
  var positive_count = 0u;
  var local_phase0 = 0u;
  var local_phase1 = 0u;
  for (var lane = 0u; lane < 4u; lane = lane + 1u) {
    if (fractions[lane] > params.fraction_activation_epsilon) {
      let phase_id = lane + 1u;
      if (positive_count == 0u) { local_phase0 = phase_id; }
      if (positive_count == 1u) { local_phase1 = phase_id; }
      positive_count = positive_count + 1u;
    }
  }
  if (positive_count == 1u && local_phase0 == target_phase) {
    return vec2<f32>(s1.w, 1.0);
  }
  if (positive_count == 2u) {
    if (local_phase1 < local_phase0) {
      let swap = local_phase0;
      local_phase0 = local_phase1;
      local_phase1 = swap;
    }
    // Mechanics lane 28 is the particle's resolved absolute pressure; a
    // nonpositive or nonfinite value fails the plateau closed rather than
    // silently standing in for one atmosphere.
    let absolute_pressure_pa = source_mechanics[source_index * 8u + 7u].x;
    return plateau_endpoint(
      t0.x, local_phase0, local_phase1, s1.w, target_phase, absolute_pressure_pa
    );
  }
  return vec2<f32>(0.0, 0.0);
}

fn phase_aggregate(
  lineage_index: u32,
  target_phase: u32
) -> PhaseAggregate {
  var aggregate = PhaseAggregate(
    0.0,
    0.0,
    vec3<f32>(0.0),
    vec3<f32>(0.0),
    0.0,
    0.0,
    0.0,
    0.0,
    0.0,
    0.0,
    phase_lane_index(lineage_index, target_phase),
    -1.0
  );
  for (var source_phase = 1u; source_phase <= 4u; source_phase = source_phase + 1u) {
    let source_index = phase_lane_index(lineage_index, source_phase);
    let s0 = state0(source_index);
    if (!(s0.w > params.mass_epsilon)) { continue; }
    let s1 = state1(source_index);
    let t0 = thermo0(source_index);
    let fractions = thermo1(source_index);
    let t2 = thermo2(source_index);
    var fraction = max(fractions[target_phase - 1u], 0.0);
    var component_energy = 0.0;
    var component_temperature = t0.z;
    var component_offset = vec3<f32>(0.0);
    let conversion = front_conversion(source_index);
    if (conversion.ready == 1u) {
      // A converting carrier is single-phase: its own phase keeps the
      // remainder, the next phase receives the skin at T*.
      if (target_phase == conversion.target_phase) {
        fraction = conversion.mass / s0.w;
        component_energy = conversion.target_energy;
        component_temperature = conversion.temperature;
        component_offset = conversion.face_offset;
      } else if (target_phase == conversion.own_phase) {
        fraction = (s0.w - conversion.mass) / s0.w;
        component_energy = conversion.own_energy;
        component_offset = conversion.own_offset;
      } else {
        fraction = 0.0;
      }
    } else if (
      source_phase == 3u
      && separated_vapor_retains_condensate(lineage_index, source_index)
    ) {
      if (target_phase == 3u) {
        fraction = 1.0;
        component_energy = s1.w;
        component_temperature = t0.z;
      } else {
        fraction = 0.0;
      }
    } else {
      component_energy = source_component_energy(source_index, target_phase).x;
    }
    if (!(fraction > params.fraction_activation_epsilon)) { continue; }
    let component_mass = select(
      s0.w * fraction,
      select(s0.w - conversion.mass, conversion.mass, target_phase == conversion.target_phase),
      conversion.ready == 1u
    );
    if (!(component_mass > 0.0)) { continue; }
    let mechanics_row4 = source_mechanics[source_index * 8u + 4u];
    let component_current_volume = mechanics_row4.z * mechanics_row4.w * fraction;
    aggregate.mass = aggregate.mass + component_mass;
    aggregate.current_volume = aggregate.current_volume + component_current_volume;
    aggregate.first_moment = aggregate.first_moment
      + (s0.xyz + component_offset) * component_mass;
    aggregate.momentum = aggregate.momentum + s1.xyz * component_mass;
    aggregate.internal_energy = aggregate.internal_energy + component_energy * component_mass;
    aggregate.source_kinetic_energy = aggregate.source_kinetic_energy
      + 0.5 * component_mass * dot(s1.xyz, s1.xyz);
    aggregate.temperature_mass = aggregate.temperature_mass + component_temperature * component_mass;
    aggregate.smoothing_length = max(aggregate.smoothing_length, max(t2.x, 0.0));
    aggregate.entity_count = aggregate.entity_count + max(t2.y, 0.0) * fraction;
    aggregate.radius_cubed = aggregate.radius_cubed + pow(max(t2.w, 0.0), 3.0) * fraction;
    if (component_mass > aggregate.template_component_mass) {
      aggregate.template_component_mass = component_mass;
      aggregate.template_index = source_index;
    }
  }
  return aggregate;
}

fn copy_lineage(lineage_index: u32) {
  for (var phase_id = 1u; phase_id <= 4u; phase_id = phase_id + 1u) {
    let index = phase_lane_index(lineage_index, phase_id);
    out_state[index * 2u] = source_state[index * 2u];
    out_state[index * 2u + 1u] = source_state[index * 2u + 1u];
    out_thermo[index * 3u] = source_thermo[index * 3u];
    out_thermo[index * 3u + 1u] = source_thermo[index * 3u + 1u];
    out_thermo[index * 3u + 2u] = source_thermo[index * 3u + 2u];
    for (var row = 0u; row < 8u; row = row + 1u) {
      out_mechanics[index * 8u + row] = source_mechanics[index * 8u + row];
    }
  }
}

fn one_hot(phase_id: u32) -> vec4<f32> {
  return vec4<f32>(
    select(0.0, 1.0, phase_id == 1u),
    select(0.0, 1.0, phase_id == 2u),
    select(0.0, 1.0, phase_id == 3u),
    select(0.0, 1.0, phase_id == 4u)
  );
}

fn mechanics_model_matches_target(
  source_index: u32,
  target_solid: f32,
  target_eos_model: f32
) -> bool {
  let source_base = source_index * 8u;
  let source_row5 = source_mechanics[source_base + 5u];
  let source_row6 = source_mechanics[source_base + 6u];
  return abs(source_row5.x - target_solid) < 0.5
    && abs(source_row6.z - target_eos_model) < 0.5
    && source_row5.y == 1.0
    && source_row6.w == 1.0;
}

fn write_phase_slot(
  target_index: u32,
  target_phase: u32,
  phases: LineagePhases,
  aggregate: PhaseAggregate
) {
  let mechanics_record = mechanics_record_index(phases.material_id, target_phase);
  let record_base = params.mechanics_offset_vec4 + mechanics_record * 3u;
  let record0 = closure_rows[record_base];
  let record1 = closure_rows[record_base + 1u];
  let record2 = closure_rows[record_base + 2u];
  // Preserve deformation from the largest actual contributor to this phase,
  // not merely from whichever fixed slot now owns it. The phase pair changes
  // roles at solid/liquid/gas boundaries, so slot-local mechanics can belong
  // to the previous constitutive model (for example gas J=1000 moving into a
  // liquid slot). A model mismatch starts the target phase at its own
  // reference configuration instead of importing an incompatible F/J state.
  let template_index = aggregate.template_index;
  let template_source_mass = state0(template_index).w;
  let template_source_fraction = thermo1(template_index)[target_phase - 1u];
  let preserve_deformation = template_source_mass > params.mass_epsilon
    && template_source_fraction > params.fraction_activation_epsilon
    && mechanics_model_matches_target(template_index, record2.x, record1.w);
  for (var row = 0u; row < 8u; row = row + 1u) {
    out_mechanics[target_index * 8u + row] = source_mechanics[template_index * 8u + row];
  }

  let inv_mass = 1.0 / aggregate.mass;
  let position = aggregate.first_moment * inv_mass;
  let velocity = aggregate.momentum * inv_mass;
  let merged_kinetic_energy = 0.5 * aggregate.mass * dot(velocity, velocity);
  let thermalized_kinetic_energy = max(
    aggregate.source_kinetic_energy - merged_kinetic_energy,
    0.0
  );
  let specific_energy = (aggregate.internal_energy + thermalized_kinetic_energy) * inv_mass;
  let temperature = aggregate.temperature_mass * inv_mass;
  // A phase component materializes in its own phase's rest state.
  //
  // The tempting alternative -- carry the source's represented current volume
  // across the split so Vcurrent = V0 * J is conserved through the transfer --
  // is wrong precisely where it matters. It derives V0 as mass/rho_rest for the
  // TARGET phase while taking J from the SOURCE's current volume, so a
  // liquid-to-gas split writes J of about 1/1667 into F as diag(J^(1/3)) and
  // leaves the new gas sitting at liquid density. The EOS then sees very
  // nearly the full liquid/gas density ratio as overpressure, which an
  // explicit step cannot resolve. Measured on iron-ice-quench that drove the
  // water to 78 m/s and collapsed J to 8.7e-4.
  //
  // Conserving the volume is not the more physical choice here either. When
  // water flashes to steam the vapour expands by that same ratio; asserting
  // that a gas component still occupies its liquid volume is the less physical
  // state, not the more careful one. The expansion is sub-resolution, so the
  // component is materialized already relaxed to its phase's rest volume and
  // the volume change is that expansion.
  //
  // A conditional form of this -- conserve when the conserved density is close
  // to the phase's rest density, fall back otherwise -- was tried and is worse:
  // the predicate flips between steps for the same lineage, and the resulting
  // V0 flapping pumped energy in, holding the scenario near 100 m/s.
  let rest_volume = aggregate.mass / max(record0.z, params.mass_epsilon);
  let volume_ratio_j = 1.0;
  let isotropic_scale = 1.0;
  let retained_vapor_condensate = retained_vapor_condensate_fraction(
    target_index, target_phase, phases.material_id, specific_energy
  );
  out_state[target_index * 2u] = vec4<f32>(position, aggregate.mass);
  out_state[target_index * 2u + 1u] = vec4<f32>(velocity, specific_energy);
  out_thermo[target_index * 3u] = vec4<f32>(
    phases.material_id,
    f32(target_phase),
    temperature,
    record0.z
  );
  out_thermo[target_index * 3u + 1u] = select(
    one_hot(target_phase),
    vec4<f32>(0.0, retained_vapor_condensate, 1.0 - retained_vapor_condensate, 0.0),
    retained_vapor_condensate > params.fraction_activation_epsilon
  );
  out_thermo[target_index * 3u + 2u] = vec4<f32>(
    aggregate.smoothing_length,
    aggregate.entity_count,
    1.0,
    pow(max(aggregate.radius_cubed, 0.0), 1.0 / 3.0)
  );
  if (!preserve_deformation) {
    out_mechanics[target_index * 8u] = vec4<f32>(isotropic_scale, 0.0, 0.0, 0.0);
    out_mechanics[target_index * 8u + 1u] = vec4<f32>(isotropic_scale, 0.0, 0.0, 0.0);
    out_mechanics[target_index * 8u + 2u] = vec4<f32>(isotropic_scale, 0.0, 0.0, 0.0);
    out_mechanics[target_index * 8u + 3u] = vec4<f32>(0.0);
    out_mechanics[target_index * 8u + 4u] = vec4<f32>(
      0.0,
      0.0,
      volume_ratio_j,
      rest_volume
    );
  } else {
    // This branch is NOT a materialization. preserve_deformation already
    // required that the template carries real mass in the target phase and that
    // mechanics_model_matches_target, so the component is continuing in the
    // same constitutive model rather than being created in a new one. The
    // 1667x trap the block above documents cannot fire here: J is the
    // template's own J for its own phase, never a cross-phase volume ratio, and
    // it is not derived from aggregate.current_volume.
    //
    // Writing the materialization's volume_ratio_j (a hard 1.0) here instead
    // renormalized every continuing particle back to zero volumetric strain
    // once per step. Measured on the h2o drop scenario: J came back bit-exactly
    // 1.0 for all 152 liquid particles while dt*div(v) reached 9.4e-4 and
    // trace(C) reached -1.9 /s, so the strain was being erased as fast as the
    // G2P produced it. With density then pinned to rest density, the Tait EOS
    // returned exactly zero gauge pressure and resolvedAbsolutePressurePa
    // collapsed to a flat 101325 Pa -- no hydrostatic gradient at all, and so
    // no buoyancy for a generated gas cohort to rise on.
    //
    // Preserve the paired (J, V0) state for continuing carriers: V0 scales
    // linearly with carried mass so thermal-expansion / Tier-1 Polytope Atlas
    // updates to V0 stay consistent with J instead of resetting V0 to static
    // mass / record0.z and ratcheting J every step.
    let template_row0 = out_mechanics[target_index * 8u];
    let template_row1 = out_mechanics[target_index * 8u + 1u];
    let template_row2 = out_mechanics[target_index * 8u + 2u];
    let old4 = out_mechanics[target_index * 8u + 4u];
    let preserved_volume_ratio_j = max(old4.z, params.mass_epsilon);
    let raw_preserved_rest_volume = old4.w * (aggregate.mass / max(template_source_mass, params.mass_epsilon));
    let v0_lo = select(0.5, 0.05, target_phase == 3u);
    let v0_hi = select(2.0, 20.0, target_phase == 3u);
    let preserved_rest_volume = select(
      rest_volume,
      raw_preserved_rest_volume,
      old4.w > 0.0
        && template_source_mass > params.mass_epsilon
        && finite_f32(raw_preserved_rest_volume)
        && raw_preserved_rest_volume >= rest_volume * v0_lo
        && raw_preserved_rest_volume <= rest_volume * v0_hi
    );
    out_mechanics[target_index * 8u] = template_row0;
    out_mechanics[target_index * 8u + 1u] = template_row1;
    out_mechanics[target_index * 8u + 2u] = template_row2;
    out_mechanics[target_index * 8u + 4u] = vec4<f32>(
      old4.xy,
      preserved_volume_ratio_j,
      preserved_rest_volume
    );
  }
  out_mechanics[target_index * 8u + 5u] = vec4<f32>(record2.x, record2.y, record0.w, record1.x);
  out_mechanics[target_index * 8u + 6u] = vec4<f32>(record1.y,
    closure_sound_speed(mechanics_record, temperature), record1.w, record2.y);
  let old7 = out_mechanics[target_index * 8u + 7u];
  out_mechanics[target_index * 8u + 7u] = vec4<f32>(
    old7.x,
    record2.z,
    record2.w,
    aggregate.mass
  );
}

fn clear_phase_slot(target_index: u32, target_phase: u32, material_id: f32) {
  let source_s0 = state0(target_index);
  let source_s1 = state1(target_index);
  let source_t0 = thermo0(target_index);
  let source_t2 = thermo2(target_index);
  out_state[target_index * 2u] = vec4<f32>(source_s0.xyz, 0.0);
  out_state[target_index * 2u + 1u] = source_s1;
  out_thermo[target_index * 3u] = vec4<f32>(
    material_id,
    f32(target_phase),
    source_t0.z,
    source_t0.w
  );
  out_thermo[target_index * 3u + 1u] = vec4<f32>(0.0);
  out_thermo[target_index * 3u + 2u] = vec4<f32>(
    source_t2.x,
    0.0,
    f32(params.reserved_status),
    0.0
  );
  for (var row = 0u; row < 8u; row = row + 1u) {
    out_mechanics[target_index * 8u + row] = source_mechanics[target_index * 8u + row];
  }
  out_mechanics[target_index * 8u + 4u].w = 0.0;
  out_mechanics[target_index * 8u + 5u].y = f32(params.reserved_status);
  out_mechanics[target_index * 8u + 6u].w = f32(params.reserved_status);
  out_mechanics[target_index * 8u + 7u].w = 0.0;
}

fn lineage_mechanics_valid(phases: LineagePhases, lineage_index: u32) -> bool {
  for (var phase_id = 1u; phase_id <= 4u; phase_id = phase_id + 1u) {
    let phase_bit = 1u << (phase_id - 1u);
    if ((phases.phase_mask & phase_bit) != 0u
        && mechanics_record_index(phases.material_id, phase_id) == INVALID_INDEX) {
      return false;
    }
    if (phase_id == 3u && (phases.phase_mask & phase_bit) != 0u) {
      let aggregate = phase_aggregate(lineage_index, phase_id);
      if (aggregate.mass > params.mass_epsilon
          && closure_sound_speed(mechanics_record_index(phases.material_id, phase_id),
            aggregate.temperature_mass / aggregate.mass) < 0.0) { return false; }
    }
  }
  return true;
}

@compute @workgroup_size(64)
fn preflight(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let lineage_index = global_id.x;
  if (lineage_index >= params.lineage_capacity) { return; }
  if (
    params.phase_lane_count != 4u
    || params.phase_lane_stride != params.lineage_capacity
    || params.particle_count != params.lineage_capacity * params.phase_lane_count
    || arrayLength(&source_state) < params.particle_count * 2u
    || arrayLength(&source_thermo) < params.particle_count * 3u
    || arrayLength(&source_mechanics) < params.particle_count * 8u
    || arrayLength(&out_state) < params.particle_count * 2u
    || arrayLength(&out_thermo) < params.particle_count * 3u
    || arrayLength(&out_mechanics) < params.particle_count * 8u
    || arrayLength(&evidence) < 16u
    || atomicLoad(&evidence[0u]) != EVIDENCE_MAGIC
    || atomicLoad(&evidence[1u]) != EVIDENCE_VERSION
  ) {
    atomicOr(&evidence[2u], ERROR_LAYOUT);
    return;
  }
  let phases = lineage_phases(lineage_index);
  if (phases.valid == 0u) {
    atomicOr(&evidence[2u], phases.error_bits);
    atomicAdd(&evidence[6u], 1u);
    atomicMin(&evidence[7u], lineage_index);
    return;
  }
  if (phases.count > 0u && !lineage_mechanics_valid(phases, lineage_index)) {
    atomicOr(&evidence[2u], ERROR_MECHANICS);
    atomicAdd(&evidence[6u], 1u);
    atomicMin(&evidence[7u], lineage_index);
    return;
  }
  if (phases.count > 1u) {
    atomicAdd(&evidence[4u], 1u);
  }
  atomicAdd(&evidence[3u], 1u);
  for (var phase_id = 1u; phase_id <= 4u; phase_id = phase_id + 1u) {
    let source = phase_lane_index(lineage_index, phase_id);
    if (skin_front_conversion(source).ready == 1u) {
      atomicAdd(&evidence[8u], 1u);
    } else if (explicit_fusion_conversion(source).ready == 1u) {
      atomicAdd(&evidence[9u], 1u);
    } else if (explicit_boiling_conversion(source).ready == 1u) {
      atomicAdd(&evidence[10u], 1u);
    }
  }
}

@compute @workgroup_size(64)
fn apply_transfer(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let lineage_index = global_id.x;
  if (lineage_index >= params.lineage_capacity) { return; }
  if ((atomicLoad(&evidence[2u]) & ERROR_LAYOUT) != 0u) {
    copy_lineage(lineage_index);
    return;
  }
  let phases = lineage_phases(lineage_index);
  if (phases.valid == 0u || (phases.count > 0u && !lineage_mechanics_valid(phases, lineage_index))) {
    copy_lineage(lineage_index);
    return;
  }
  if (phases.count == 0u) {
    copy_lineage(lineage_index);
    return;
  }
  for (var target_phase = 1u; target_phase <= 4u; target_phase = target_phase + 1u) {
    let target_index = phase_lane_index(lineage_index, target_phase);
    let phase_bit = 1u << (target_phase - 1u);
    if ((phases.phase_mask & phase_bit) != 0u) {
      let aggregate = phase_aggregate(lineage_index, target_phase);
      if (aggregate.mass > params.mass_epsilon) {
        write_phase_slot(target_index, target_phase, phases, aggregate);
      } else {
        clear_phase_slot(target_index, target_phase, phases.material_id);
      }
    } else {
      clear_phase_slot(target_index, target_phase, phases.material_id);
    }
  }
  atomicAdd(&evidence[5u], 1u);
}
`,Nr=(()=>{let e=Mr.indexOf(`fn skin_front_conversion(source_index: u32) -> FrontConversion {`),t=Mr.indexOf(`
fn `,e+10);if(e<0||t<0)throw Error(`Unable to build compact-8 phase carrier transfer WGSL`);return(Mr.slice(0,e)+`fn skin_front_conversion(source_index: u32) -> FrontConversion {
  return FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
}`+Mr.slice(t)).replace(`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;
`,``)})(),Pr=Mr.replace(`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;`,`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;
@group(0) @binding(10) var<storage, read> phase_dormant: array<u32>;`).replace(`fn front_conversion(source_index: u32) -> FrontConversion {
`,`fn front_conversion(source_index: u32) -> FrontConversion {
  if (source_index < arrayLength(&phase_dormant) && phase_dormant[source_index] != 0u) {
    return FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
  }
`),Fr=new WeakMap;function Ir({device:e,particleCount:t,thermalMaterialTable:n,absolutePressureAuthority:r,resolvedInterfaceFront:i,epsilonK:a}){let o=R(e),s=Fr.get(o);s||(s=new Map,Fr.set(o,s));let c=ar(n,{absolutePressureAuthority:r}),l=!!i?.buffer,u=l?i.headerWords>>>0:0,d=l?i.rowWords>>>0:0,f=Math.max(Number(a)||0,.001),p=c.map(e=>`${e.materialId}:${e.meltTemperatureK.toFixed(4)}:${e.boilTemperatureK.toFixed(4)}`).join(`,`),m=`${t}|${f}|${+!!l}|${u}|${d}|${p}`,h=s.get(m);if(!h){if(s.size>=16){for(let e of s.values())e.destroy();s.clear()}h=or({device:o,particleCount:t,phaseWindows:c,epsilonK:f,frontEnabled:l,frontHeaderWords:u,frontRowWords:d,frontEpoch:4294967295}),s.set(m,h)}return h}function Lr(e){if(!e||typeof e!=`object`)throw TypeError(`phase-carrier runtime allocation ownership requires the exact device`);let t=new Set,n=Fr.get(R(e));if(n instanceof Map)for(let e of n.values())for(let n of[e?.dormantBuffer,e?.countBuffer,e?.activeIndicesBuffer,e?.indirectDispatchBuffer])n&&typeof n==`object`&&typeof n.destroy==`function`&&t.add(n);return Object.freeze({schema:`peercompute.ulg.sph-phase-carrier-transfer-runtime-allocation-ownership.v0`,status:`phase-carrier-transfer-runtime-allocation-ownership-complete`,allocationCount:t.size,buffers:Object.freeze([...t])})}async function Rr(e,t,n,r){let i=e.createBuffer({label:r,size:Math.max(4,n),usage:$.MAP_READ|$.COPY_DST}),a=e.createCommandEncoder();a.copyBufferToBuffer(t,0,i,0,n),e.queue.submit([a.finish()]),await i.mapAsync(_r.READ);let o=i.getMappedRange().slice(0);return i.unmap(),i.destroy?.(),o}function zr({device:e,sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:r,mechanicsMaterialTable:i,phaseCarrierPlan:a=t?.phaseCarrierPlan,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,absolutePressureAuthority:l=!1,interfacePhaseFront:u=null,phaseDormancy:d=null,retainOutputParticleBuffers:f=!1,readbackMode:p=gr}={},m=null){if(m!==Vr&&D({sphParticleState:t,sourceStateBuffer:o,sourceThermoBuffer:s},`Phase-carrier transfer`),!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`Phase-carrier transfer requires a WebGPU-like device`);let h=Sr({sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:r,mechanicsMaterialTable:i,phaseCarrierPlan:a});for(let[t,n]of Object.entries({sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c}))if(!n||we(n)!==e)throw TypeError(`Phase-carrier transfer ${t} must belong to the runtime device`);let g=kr(u,e),_=Number(e?.limits?.maxStorageBuffersPerShaderStage??0),v=_>0&&_<10&&!g?.buffer,y=!v&&(_===0||_>=10)&&d&&Number.isFinite(Number(d.epsilonK))&&Number(d.epsilonK)>=0?Number(d.epsilonK):null,b=y==null?null:Ir({device:e,particleCount:t.particleCount,thermalMaterialTable:r,absolutePressureAuthority:l,resolvedInterfaceFront:g,epsilonK:y}),x=[],S=e=>(e&&x.push(e),e),w=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,T=new WeakMap,E=(t,n,r,i)=>{let a=Math.max(4,r),o=Ce(se(e,{bucketKey:t,label:n,size:a,usage:i}),e);return T.set(o,{bucketKey:t,size:a,usage:i}),o},te=!1,{closureBuffer:k,evidenceValues:ne,evidenceBuffer:A,stateByteLength:re,thermoByteLength:ie,mechanicsByteLength:j,outStateBuffer:M,outThermoBuffer:I,outMechanicsBuffer:le,paramsBuffer:ue,preflightPipeline:de,applyPipeline:z,preflightBindGroup:B,applyBindGroup:fe,workgroups:pe}=(()=>{try{let a,u;if(w&&r&&typeof r==`object`&&i&&typeof i==`object`){let t=R(e),n=ur.get(t);n||(n=new WeakMap,ur.set(t,n));let o=n.get(r);o||(o=new WeakMap,n.set(r,o));let s=o.get(i);if(!s){let t=Er(r,i);s={closure:t,closureBuffer:wr(e,`ulg-sph-phase-carrier-transfer-closure-rows`,t.values)},o.set(i,s)}a=s.closure,u=s.closureBuffer,te=!0}else a=Er(r,i),u=S(wr(e,`ulg-sph-phase-carrier-transfer-closure-rows`,a.values));let d=jr(h.lineageCapacity),f=$.STORAGE|$.COPY_DST|$.COPY_SRC,p=S(w?(()=>{let t=E(`ulg-sph-phase-carrier-transfer-evidence`,`ulg-sph-phase-carrier-transfer-evidence`,d.byteLength,f);return e.queue.writeBuffer(t,0,d),t})():wr(e,`ulg-sph-phase-carrier-transfer-evidence`,d,$.COPY_SRC)),m=t.particleCount*O*Float32Array.BYTES_PER_ELEMENT,_=t.particleCount*C*Float32Array.BYTES_PER_ELEMENT,y=n.particleCount*ee*Float32Array.BYTES_PER_ELEMENT,x=$.STORAGE|$.COPY_SRC|$.COPY_DST,T=S(w?E(`ulg-sph-phase-carrier-transfer-state`,`ulg-sph-phase-carrier-transfer-state`,m,x):Cr(e,`ulg-sph-phase-carrier-transfer-state`,m,$.COPY_SRC)),D=S(w?E(`ulg-sph-phase-carrier-transfer-thermo`,`ulg-sph-phase-carrier-transfer-thermo`,_,x):Cr(e,`ulg-sph-phase-carrier-transfer-thermo`,_,$.COPY_SRC)),k=S(w?E(`ulg-sph-phase-carrier-transfer-mechanics`,`ulg-sph-phase-carrier-transfer-mechanics`,y,x):Cr(e,`ulg-sph-phase-carrier-transfer-mechanics`,y,$.COPY_SRC)),ne=$.UNIFORM|$.COPY_DST,A=S(w?E(`ulg-sph-phase-carrier-transfer-params`,`ulg-sph-phase-carrier-transfer-params`,96,ne):e.createBuffer({label:`ulg-sph-phase-carrier-transfer-params`,size:96,usage:ne}));e.queue.writeBuffer(A,0,Ar({particleCount:t.particleCount,plan:h,closure:a,absolutePressureAuthority:l,interfaceFront:g}));let re=[L(0,`read-only-storage`),L(1,`read-only-storage`),L(2,`read-only-storage`),L(3,`read-only-storage`),L(4,`storage`),L(5,`storage`),L(6,`storage`),L(7,`storage`),L(8,`uniform`),...v?[]:[L(9,`read-only-storage`)],...b?[L(10,`read-only-storage`)]:[]],ie=v?Nr:b?Pr:Mr,j=v?`.compact8`:b?`.g4phase1`:``,M=P(e,{cacheKey:`ulg-sph-phase-carrier-transfer.v4.preflight${j}`,label:`ulg-sph-phase-carrier-transfer-preflight`,code:ie,entryPoint:`preflight`,bindings:re}),ae=P(e,{cacheKey:`ulg-sph-phase-carrier-transfer.v4.apply${j}`,label:`ulg-sph-phase-carrier-transfer-apply`,code:ie,entryPoint:`apply_transfer`,bindings:re}),oe=[{binding:0,resource:{buffer:o}},{binding:1,resource:{buffer:s}},{binding:2,resource:{buffer:c}},{binding:3,resource:{buffer:u}},{binding:4,resource:{buffer:T}},{binding:5,resource:{buffer:D}},{binding:6,resource:{buffer:k}},{binding:7,resource:{buffer:p}},{binding:8,resource:{buffer:A}},...v?[]:[{binding:9,resource:{buffer:g?.buffer||Or(e)}}],...b?[{binding:10,resource:{buffer:b.dormantBuffer}}]:[]],N=F(e,{label:`ulg-sph-phase-carrier-preflight`,layout:M.bindGroupLayout,entries:oe}),se=F(e,{label:`ulg-sph-phase-carrier-apply`,layout:ae.bindGroupLayout,entries:oe});return{closureBuffer:u,evidenceValues:d,evidenceBuffer:p,stateByteLength:m,thermoByteLength:_,mechanicsByteLength:y,outStateBuffer:T,outThermoBuffer:D,outMechanicsBuffer:k,paramsBuffer:A,preflightPipeline:M,applyPipeline:ae,preflightBindGroup:N,applyBindGroup:se,workgroups:Math.max(1,Math.ceil(h.lineageCapacity/64))}}catch(e){let t=new Set;for(let e of[...x].reverse())if(!(!e||t.has(e))){try{e.destroy?.()}catch{}t.add(e)}throw e}})(),me=!1,he=!1,V=!1,ge=null,H=null,_e=new Set,ve=t=>{if(!t||_e.has(t))return;if(te&&t===k){_e.add(t);return}let n=T.get(t);n?ae(e,t,n):t.destroy?.(),_e.add(t)},ye=Object.freeze({state:M,thermo:I,mechanics:le}),be={state:!1,thermo:!1,mechanics:!1},xe=({state:e=!1,thermo:t=!1,mechanics:n=!1}={})=>{let r={state:e,thermo:t,mechanics:n};if(!Object.values(r).some(e=>e===!0))return!1;let i=null;for(let e=0;e<2;e+=1)for(let[e,t]of Object.entries(ye))if(!(r[e]!==!0||be[e]))try{if(ve(t),be[e]=!0,H){let t=`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`;H[t]=!1}}catch(e){i??=e}let a=Object.values(be).every(Boolean);if(a&&ve(A),he=a,Object.entries(r).every(([e,t])=>t!==!0||be[e]===!0))return!0;throw i||Error(`Phase-carrier retained output component destruction was incomplete`)},U=()=>he?!0:xe({state:!0,thermo:!0,mechanics:!0}),Se=()=>{if(me)return;let e=null;for(let t of[k,...f?[]:[A],ue])try{ve(t)}catch(t){e??=t}if(!f)try{U()}catch(t){e??=t}if(e)throw e;me=!0};return H={schema:dr,status:`phase-carrier-transfer-submitted`,backend:`webgpu`,encodedDispatchCount:2,particleCount:t.particleCount,phaseCarrierPlan:{...a},lineageCapacity:h.lineageCapacity,primaryCapacity:h.primaryCapacity,phaseLaneCount:h.phaseLaneCount,phaseLaneStride:h.phaseLaneStride,companionStart:h.companionStart,lineageCount:h.lineageCapacity,interfacePhaseFrontConsumed:!!g,interfacePhaseFrontEpoch:g?.epoch??0,state:new Float32Array,thermo:new Float32Array,mechanics:new Float32Array,evidence:null,evidenceBuffer:f?A:null,stateBuffer:f?M:null,thermoBuffer:f?I:null,mechanicsBuffer:f?le:null,ownsStateBuffer:f,ownsThermoBuffer:f,ownsMechanicsBuffer:f,stateBufferByteLength:re,thermoBufferByteLength:ie,mechanicsBufferByteLength:j,retainedOutputParticleBuffers:f,readbackMode:p,fullReadbackPerformed:p!==gr,fullParticleReadbackPerformed:p!==gr,fullParticleReadbackFree:p===gr,...De(p===gr?{scope:`sph-phase-carrier-transfer-webgpu`,mapAsyncCount:0,readbackBytes:0}:{scope:`sph-phase-carrier-transfer-webgpu`,complete:!1,unknownSources:[`full-readback-pending`]}),failClosedPolicy:`global-layout-copy-through-lineage-local-invalid-copy-through`,conservationPolicy:`mass-momentum-first-moment-total-energy-with-phase-rest-volume-materialization-and-relative-kinetic-thermalization`,destroyOutputParticleBufferComponents:f?xe:null,destroyOutputParticleBuffers:f?({queueOrderedFinalConsumer:t=null}={})=>{if(he)return!0;if(V)return ge??!0;let n=H.queueOrderedCleanupClaim??null;if(t&&n){V=!0;try{let r=oe(e,U,{queueOrderedFinalConsumer:t,producerClaim:n,producerOutput:H,producerFamily:`sph-phase-carrier-output`});ge=!0,H.outputParticleBufferCleanupReceipt=r,H.outputParticleBufferCleanupStatus=r.status,H.outputParticleBufferQueueCompletionMethod=r.queueCompletionMethod}catch(e){throw e?.code===`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`&&(V=!1),e}return!0}if(n)try{ce(n,e,{producerOutput:H,cleanup:U})}catch{}return V=!0,ge=N(e,U),Oe(H,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-output-buffer-cleanup`}),H.outputParticleBufferCleanupStatus=`submitted-output-cleanup-deferred-after-host-queue-fence`,H.outputParticleBufferQueueCompletionMethod=`gpu-queue-on-submitted-work-done`,ge??!0}:null,phaseDormancy:b?Object.freeze({schema:`ulg.schroeder-phase-dormancy.v1`,epsilonK:y,predicate:`pure-phase-distance-from-transition-and-front`,countBuffer:b.countBuffer,dormantBuffer:b.dormantBuffer,activeIndicesBuffer:b.activeIndicesBuffer,indirectDispatchBuffer:b.indirectDispatchBuffer,indirectDispatchOffset:b.indirectDispatchOffset??16}):null,scientificValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},{schema:`peercompute.ulg.sph-phase-carrier-transfer-encoder-stage.v2`,status:`phase-carrier-transfer-encoder-stage-ready`,encodedDispatchCount:b?5:2,result:H,stateBuffer:M,thermoBuffer:I,mechanicsBuffer:le,evidenceBuffer:A,stateBufferByteLength:re,thermoBufferByteLength:ie,mechanicsBufferByteLength:j,evidenceBufferByteLength:ne.byteLength,encode(n){if(b){let r=!!(typeof n.copyBufferToBuffer==`function`&&b.indirectDispatchBuffer&&b.lineageActiveIndicesBuffer&&d?.useIndirectDispatch===!0);r&&(n.copyBufferToBuffer(o,0,M,0,re),n.copyBufferToBuffer(s,0,I,0,ie),n.copyBufferToBuffer(c,0,le,0,j));let i=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer`});b.encodeIntoPass(i,{stateBuffer:o,thermoBuffer:s,uncertaintyBuffer:d?.uncertaintyBuffer??null,uncertaintyWordOffset:d?.uncertaintyWordOffset??0,interfaceFrontBuffer:g?.buffer??null}),i.setPipeline(de.pipeline),i.setBindGroup(0,B),r&&typeof i.dispatchWorkgroupsIndirect==`function`?i.dispatchWorkgroupsIndirect(b.indirectDispatchBuffer,b.indirectDispatchOffset??16):i.dispatchWorkgroups(pe),i.setPipeline(z.pipeline),i.setBindGroup(0,fe),r&&typeof i.dispatchWorkgroupsIndirect==`function`?i.dispatchWorkgroupsIndirect(b.indirectDispatchBuffer,b.indirectDispatchOffset??16):i.dispatchWorkgroups(pe),i.end(),Ae(n,e,`phase`,b.countBuffer,{epsilon:y});let a=globalThis.__ulgPhaseDormancy??={encodes:0};a.encodes+=1,a.device=e,a.stage=b,a.epsilonK=y,a.particleCount=t.particleCount;return}let r=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer-preflight`});r.setPipeline(de.pipeline),r.setBindGroup(0,B),r.dispatchWorkgroups(pe),r.end();let i=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer-apply`});i.setPipeline(z.pipeline),i.setBindGroup(0,fe),i.dispatchWorkgroups(pe),i.end()},cleanupSubmittedWork:Se,cleanupRetainedOutput:U,cleanupRetainedOutputComponents:xe}}var Br=new WeakMap,Vr=Object.freeze({});function Hr(e,t,n){let r=t?.thermalSeal;if(!n||!r?.exactEnergy||typeof r.validate!=`function`||!t.sourceRead?.read)throw TypeError(`Ledger phase transfer requires a captured thermal energy record`);if(r.validate(),r.output?.stateBuffer!==e.sourceStateBuffer||r.output?.thermoBuffer!==e.sourceThermoBuffer)throw TypeError(`Ledger phase transfer input differs from its genuine thermal output`);if(t.massRead!=null&&(t.massRead.rowCount!==r.exactEnergy.rowCount||t.massRead.format!==r.exactEnergy.format))throw TypeError(`Ledger phase transfer mass rows differ from its energy record`)}function Ur(e,t){let n=Br.get(t);if(!n||n.result!==e)throw Error(`Unknown phase-transfer source capture`);return n.validate(),n}async function Wr(e={}){let n=e.postMechanicsSourceCapture??null;if(n){if(Br.has(n))throw Error(`Phase-transfer source capture cannot replay`);if(Br.set(n,null),e.retainOutputParticleBuffers!==!0)throw Error(`Phase capture requires retained outputs`)}let r=n?{device:e.device,sphParticleState:e.sphParticleState,thermalMaterialTable:e.thermalMaterialTable,mechanicsMaterialTable:e.mechanicsMaterialTable,mlsMpmParticleState:e.mlsMpmParticleState,sourceStateBuffer:e.sourceStateBuffer,sourceThermoBuffer:e.sourceThermoBuffer,sourceMechanicsBuffer:e.sourceMechanicsBuffer}:null,i=e.exactThermalResult!=null||e.exactReactionResult!=null,a=e.exactLedger??null;if(a){if(i)throw TypeError(`A phase transfer is either exact-rational or ledger, not both`);Hr(e,a,n)}let o=i?await(await t(async()=>{let{prepareSphExactPhaseCarrierStage:e}=await import(`./sphRetiredExactStubs-B1JrsT3Y.js`);return{prepareSphExactPhaseCarrierStage:e}},[],import.meta.url)).prepareSphExactPhaseCarrierStage(e):zr(e,a?Vr:null),s=null;if(a){let n=e.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan;try{s=(await t(async()=>{let{createSphExactPhaseLedgerReconcileStage:e}=await import(`./sphExactPhaseLedgerReconcileGpu-BZGY9C6L.js`);return{createSphExactPhaseLedgerReconcileStage:e}},[],import.meta.url)).createSphExactPhaseLedgerReconcileStage({device:e.device,lineageCount:Number(n?.lineageCapacity),laneStride:Number(n?.phaseLaneStride),particleCount:e.sphParticleState.particleCount,inputStateBuffer:e.sourceStateBuffer,outStateBuffer:o.stateBuffer,outThermoBuffer:o.thermoBuffer,outMechanicsBuffer:o.mechanicsBuffer,massRead:a.massRead??a.sourceRead.read,energy:a.thermalSeal.exactEnergy})}catch(e){throw o.cleanupSubmittedWork(),o.cleanupRetainedOutput?.(),e}}let{device:c,retainOutputParticleBuffers:l=!1,queueOrderedProducerClaims:u=[]}=e,d=o.result.readbackMode===gr,f=Array.isArray(u)?u:[],p=d&&f.length>0,m=null,h=null,g=null,_=null;try{let e=c.createCommandEncoder();o.encode(e),s?.encode(e);let t=e.finish();if(p)try{l&&(g=j(pr,c,{producerOutput:o.result,cleanup:o.cleanupRetainedOutput}),Object.defineProperty(o.result,"queueOrderedCleanupClaim",{value:g,enumerable:!1})),m=j(fr,c,{producerOutput:o,cleanup:o.cleanupSubmittedWork}),h=M(c,[t],{finalConsumerOwner:o,producerClaims:[...f,m]})}catch(e){throw m&&ce(m,c,{producerOutput:o,cleanup:o.cleanupSubmittedWork}),g&&ce(g,c,{producerOutput:o.result,cleanup:o.cleanupRetainedOutput}),e}else c.queue.submit([t]);o.markSubmitted?.(),s&&S(a.sourceRead,[o.stateBuffer,o.thermoBuffer],{mechanicsBuffers:[o.mechanicsBuffer]}),_=s?.commit()??null}catch(e){throw _||s?.abandon(),e}if(!d){let[e,t,n,r]=await Promise.all([Rr(c,o.stateBuffer,o.stateBufferByteLength,`ulg-phase-transfer-state-readback`),Rr(c,o.thermoBuffer,o.thermoBufferByteLength,`ulg-phase-transfer-thermo-readback`),Rr(c,o.mechanicsBuffer,o.mechanicsBufferByteLength,`ulg-phase-transfer-mechanics-readback`),Rr(c,o.evidenceBuffer,o.evidenceBufferByteLength,`ulg-phase-transfer-evidence-readback`)]);o.result.state=new Float32Array(e),o.result.thermo=new Float32Array(t),o.result.mechanics=new Float32Array(n),o.result.evidence=new Uint32Array(r),Object.assign(o.result,De({scope:`sph-phase-carrier-transfer-webgpu`,mapAsyncCount:4,readbackBytes:Math.max(4,o.stateBufferByteLength)+Math.max(4,o.thermoBufferByteLength)+Math.max(4,o.mechanicsBufferByteLength)+Math.max(4,o.evidenceBufferByteLength)})),o.result.invalidLineageCount=o.result.evidence[6],o.result.interfaceFrontConversionCount=o.result.evidence[8],o.result.explicitFusionConversionCount=o.result.evidence[9],o.result.explicitBoilingConversionCount=o.result.evidence[10],o.result.firstInvalidLineage=o.result.evidence[7]===4294967295?null:o.result.evidence[7],o.result.status=o.result.evidence[2]&1?`phase-carrier-transfer-failed-closed`:o.result.evidence[6]>0?`phase-carrier-transfer-complete-with-rejected-lineages`:`phase-carrier-transfer-complete`}if(d)if(p){Object.defineProperty(o.result,"queueOrderedFinalConsumerCapability",{value:h,enumerable:!1});try{let e=oe(c,o.cleanupSubmittedWork,{queueOrderedFinalConsumer:h,producerClaim:m,producerOutput:o,producerFamily:`sph-phase-carrier-transfer-submitted-work`});Object.assign(o.result,{submittedWorkCleanupReceipt:e,submittedWorkCleanupStatus:e.status,submittedWorkCleanupHostQueueFenceCount:e.hostQueueFenceCount,submittedWorkCleanupMethod:e.queueCompletionMethod})}catch(e){N(c,o.cleanupSubmittedWork),Oe(o.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-submitted-work-cleanup-retry`}),Object.assign(o.result,{submittedWorkCleanupStatus:`queue-ordered-local-cleanup-retry-deferred-after-host-queue-fence`,submittedWorkCleanupError:e instanceof Error?e.message:String(e),submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`})}}else N(c,o.cleanupSubmittedWork),Oe(o.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-submitted-work-cleanup`}),Object.assign(o.result,{submittedWorkCleanupStatus:`submitted-work-cleanup-deferred-after-host-queue-fence`,submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`});else o.cleanupSubmittedWork();if(l||(o.result.stateBuffer=null,o.result.thermoBuffer=null,o.result.mechanicsBuffer=null),n){let e=Dn(o.result,r,{onLastRelease:o.exactPhase?()=>{Promise.all([o.releaseSource(),o.releaseInventory(),o.releaseQuantityStorage()]).catch(()=>{})}:_?()=>{s.releaseUnadopted(_).catch(()=>{})}:null});if(Br.set(n,o.exactPhase?Object.freeze({...e,exactPhase:o.exactPhase,validate(){return e.validate(),o.validateOutput(),!0}}):_?Object.freeze({...e,exactLedgerPhase:_,sourceParticleRead:a.sourceRead,phaseValidationBuffer:o.evidenceBuffer,validate(){if(e.validate(),o.result.evidenceBuffer!==o.evidenceBuffer)throw TypeError(`Captured phase validation buffer was replaced`);return!0}}):e),o.exactPhase)try{await o.completeInventory(o.result,n)}catch(t){Br.delete(n),e.release();let r=o.abandon();throw r.catch(()=>{}),t.exactPhaseCleanupCompletion=r,t}}return o.result}function Gr(e){let t=e?.result||e,n=Object.fromEntries([`state`,`thermo`,`mechanics`].map(n=>{let r=t?.[`${n}Buffer`]||e?.[`${n}Buffer`]||null,i=`owns${n[0].toUpperCase()}${n.slice(1)}Buffer`,a=t?.componentOwnership?.[n]??t?.bufferOwnership?.[n];return[i,r?typeof t?.[i]==`boolean`?t[i]:typeof a==`boolean`?a:!(a===`borrowed`||a===`external`):!1]}));return{stateBuffer:t?.stateBuffer||e?.stateBuffer||null,thermoBuffer:t?.thermoBuffer||e?.thermoBuffer||null,mechanicsBuffer:t?.mechanicsBuffer||e?.mechanicsBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||e?.stateBufferByteLength||0,thermoBufferByteLength:t?.thermoBufferByteLength||e?.thermoBufferByteLength||0,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||e?.mechanicsBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||e?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||e?.destroyOutputParticleBufferComponents||null,queueOrderedRetainedOutputFinalConsumerCapability:t?.queueOrderedRetainedOutputFinalConsumerCapability??null,...n}}export{Qt as A,mt as B,Zn as C,_n as D,Wn as E,Wt as F,Qe as G,at as H,xt as I,Ze as J,qe as K,Et as L,Ut as M,qt as N,hn as O,Gt as P,Dt as R,kn as S,Vn as T,_t as U,ot as V,Ue as W,Je as X,Ye as Y,Sn as _,Or as a,Hn as b,kr as c,Wr as d,Lr as f,cr as g,lr as h,zr as i,kt as j,$t as k,Ur as l,xr as m,mr as n,Tr as o,Mr as p,$e as q,dr as r,Er as s,hr as t,Gr as u,Xn as v,$n as w,Un as x,Dn as y,gt as z};
import{n as e}from"./chunk-QTnfLwEv.js";import{$r as t,Gr as n,Hr as r,Jr as i,Ot as a,Qr as o,Ur as s,Xr as c,Yr as l,Zr as u,ai as d,ei as f,ni as p,s as m,ui as h}from"./src-DJU_c4Oa.js";import{U as g,yt as _}from"./wgsl-D4QJvIVR.js";import{Jt as v,Kt as y,Wt as b,c as x,on as S,q as C,qt as w,x as T}from"./sphGpuBuffers-DF2kBXnT.js";import{A as E,M as D,P as O,T as k,f as ee,h as A,j as te,k as j,l as ne,o as re,r as ie,t as ae,u as M,v as N}from"./foundationPolytopeAtlasGpuBridge-8cxJE9ya.js";import{G as oe,K as se,M as ce,T as P,c as F,o as le}from"./localClosureFitCache-2ReK5NCH.js";import{a as ue,c as I,i as L,o as R}from"./sphGpuDeviceIdentity-CsdIpAMj.js";import{C as z,E as de,O as B,S as V,T as fe,c as H,d as pe,f as U,h as me,j as W,n as he,o as ge,u as _e}from"./webgpuComputeLayout-DJ1yNp0p.js";import{n as ve}from"./lawActivationReceiptRing-Bu862Jv7.js";import{P as ye,s as be}from"./sphRetiredExactStubs-pWDwmcgv.js";import{n as xe,t as Se}from"./sphGpuReadbackTelemetry-C5LssH1n.js";const G=Object.freeze({EMPTY:0,DIRECT_HETEROGENEOUS:1,FIT_NOW:2,LOOKUP:3,DIRECT_REFUSED:4}),Ce=Object.freeze({LOOKUP:0,DIRECT:1,DIRECT_DEBT:2}),K=Object.freeze({exactEvaluations:0,lookups:1,fits:2,refusedFits:3,directRegions:4,debt:5,adoptions:6,invalidMembers:7,verifyViolations:8,verifyMaxRelErrorBits:9,verifyMembers:10});function we({generatorWgsl:e,maxTerms:t,regionCapacity:n}){return`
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
${se(`rf_table`)}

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

@compute @workgroup_size(64)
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

@compute @workgroup_size(64)
fn accumulate_envelope(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let member = members[m];
  let r = bitcast<u32>(member.w);
  if (r >= params.region_count) { atomicAdd(&control[${K.invalidMembers}u], 1u); return; }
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
@compute @workgroup_size(64)
fn plan_regions(@builtin(global_invocation_id) id: vec3<u32>) {
  let r = id.x;
  if (r >= params.region_count) { return; }
  let s = r * ST;
  region_state[s + 4u] = 0u;
  let count = atomicLoad(&control[ENV_BASE + r * ENV + 6u]);
  if (count == 0u) { region_state[s + 2u] = ${G.EMPTY}u; return; }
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
    region_state[s + 2u] = ${G.DIRECT_HETEROGENEOUS}u;
    atomicAdd(&control[${K.directRegions}u], 1u);
    return;
  }
  if (region_state[s] == 1u) { region_state[s + 2u] = ${G.LOOKUP}u; return; }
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
  region_state[s + 2u] = ${G.FIT_NOW}u;
}

// Async expansion: one pending fit over the union of the accepted box and
// this evaluation's envelope, for a fitted region that took debt.
@compute @workgroup_size(64)
fn plan_pending(@builtin(global_invocation_id) id: vec3<u32>) {
  let r = id.x;
  if (r >= params.region_count) { return; }
  let s = r * ST;
  region_state[s + 4u] = 0u;
  if (params.policy != 0u || region_state[s + 2u] != ${G.LOOKUP}u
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
    let requested = select(region_state[s + 2u] == ${G.FIT_NOW}u, region_state[s + 4u] == 1u, pending);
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
  for (var idx = lid; idx < terms; idx = idx + 64u) {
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
    for (var idx = lid; idx < terms; idx = idx + 64u) {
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
    for (var idx = lid; idx < terms; idx = idx + 64u) { wg_a[idx] = wg_b[idx]; }
    workgroupBarrier();
  }
  // Held-out points: an interior lattice offset from every node, then the
  // same lattice on each box face.
  let h = params.held_out_per_axis;
  var interior = 1u;
  for (var a = 0u; a < params.axes; a = a + 1u) { interior = interior * h; }
  let total = interior * (1u + 2u * params.axes);
  for (var p = lid; p < total; p = p + 64u) {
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
  if (evaluations > 0u) { atomicAdd(&control[${K.exactEvaluations}u], evaluations); }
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
        region_state[s + 2u] = ${G.LOOKUP}u;
      }
      atomicAdd(&control[${K.fits}u], 1u);
    } else {
      atomicAdd(&control[${K.refusedFits}u], 1u);
      if (!pending) {
        region_state[s + 2u] = ${G.DIRECT_REFUSED}u;
        atomicAdd(&control[${K.directRegions}u], 1u);
      }
    }
    region_state[s + 4u] = 0u;
  }
  if (workgroupUniformLoad(&wg_ok) == 1u) {
    let base = a3_coefficient_base() + r * MAX_TERMS;
    for (var idx = lid; idx < terms; idx = idx + 64u) {
      if (pending) { pending_table[base + idx] = wg_a[idx]; } else { rf_table[base + idx] = wg_a[idx]; }
    }
  }
}

@compute @workgroup_size(64)
fn fit_now(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  if (wid.x >= params.region_count) { return; }
  a3_fit_region(wid.x, lid, false);
}

@compute @workgroup_size(64)
fn fit_pending(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  if (wid.x >= params.region_count) { return; }
  a3_fit_region(wid.x, lid, true);
}

@compute @workgroup_size(64)
fn lookup_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let member = members[m];
  let r = bitcast<u32>(member.w);
  if (r >= params.region_count) { values[m] = vec4<f32>(0.0, -1.0, 0.0, 0.0); return; }
  let s = r * ST;
  let action = region_state[s + 2u];
  if (action == ${G.LOOKUP}u) {
    let bound = rf_table[HEADER + r * RECORD + 11u];
    if (a3_regime(member.xyz) == region_state[s + 3u]) {
      let fit = rf_eval(r, member.xyz);
      if (fit.y == 1.0) {
        atomicAdd(&control[${K.lookups}u], 1u);
        values[m] = vec4<f32>(fit.x, ${Ce.LOOKUP}.0, bound, f32(r));
        return;
      }
    }
    // Never extrapolate: direct work for this member, counted as debt.
    atomicAdd(&control[${K.exactEvaluations}u], 1u);
    atomicAdd(&control[${K.debt}u], 1u);
    atomicAdd(&control[DEBT_BASE + r], 1u);
    values[m] = vec4<f32>(a3_generator(member.xyz), ${Ce.DIRECT_DEBT}.0, bound, f32(r));
    return;
  }
  atomicAdd(&control[${K.exactEvaluations}u], 1u);
  values[m] = vec4<f32>(a3_generator(member.xyz), ${Ce.DIRECT}.0, 0.0, f32(r));
}

// Schedule boundary: pending (expanded) fits become the accepted ones.
@compute @workgroup_size(64)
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
  atomicAdd(&control[${K.adoptions}u], 1u);
}

// GPU self-check: every member's value against a direct evaluation, within
// its bound plus an f32 comparison slack. Fixed-size evidence only.
@compute @workgroup_size(64)
fn verify_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let v = values[m];
  if (v.y < 0.0) { return; }
  let exact = a3_generator(members[m].xyz);
  let rel = abs(v.x - exact) / max(abs(exact), 1.0e-30);
  atomicAdd(&control[${K.verifyMembers}u], 1u);
  if (!a3_finite(rel) || rel > v.z + params.verify_slack) {
    atomicAdd(&control[${K.verifyViolations}u], 1u);
  }
  if (a3_finite(rel)) { atomicMax(&control[${K.verifyMaxRelErrorBits}u], bitcast<u32>(rel)); }
}
`}function Te(e,{generatorWgsl:t,axes:n,regionCapacity:r,memberCapacity:i,degrees:a,tolerances:o,margin:s=.25,policy:c=`async`,relativeTolerance:l=1e-5,heldOutPerAxis:u=3,safetyFactor:d=2,verifySlack:f=24e-8}={}){if(typeof t!=`string`||!/fn a3_generator\b/.test(t)||!/fn a3_regime\b/.test(t))throw TypeError(`generatorWgsl must define a3_generator(x: vec3<f32>) -> f32 and a3_regime(x: vec3<f32>) -> u32`);if(!Number.isInteger(n)||n<1||n>3)throw RangeError(`A3 GPU supports 1-3 axes`);if(!Array.isArray(a)||a.length!==n||!Array.isArray(o)||o.length!==n)throw TypeError(`one degree and one tolerance per axis`);if(c!==`async`&&c!==`strict`)throw TypeError(`unknown policy ${c}`);let p=[0,1,2].map(e=>e<n?a[e]+1:1);if(p.some(e=>!Number.isInteger(e)||e<1||e>32))throw RangeError(`each axis needs 1-32 Chebyshev terms`);let m=p[0]*p[1]*p[2];if(m>256)throw RangeError(`at most 256 terms per region`);if(!Number.isInteger(r)||r<1||r>65535||!Number.isInteger(i)||i<1)throw RangeError(`regionCapacity must be 1-65535 (one fit workgroup each) and memberCapacity positive`);if(!Number.isInteger(u)||u<1)throw RangeError(`heldOutPerAxis must be >= 1`);let h=4+r*272;if(h>=2**24)throw RangeError(`A3 table exceeds exact f32 indexing`);let g=(t,n,r)=>e.createBuffer({label:`ulg-a3-${t}`,size:Math.max(16,n),usage:r}),_=g(`params`,96,72),v=16+r*11,y=g(`control`,v*4,140),b=g(`region-state`,r*8*4,140),x=g(`accepted-table`,h*4,140),S=g(`pending-table`,h*4,136),C=g(`values`,i*16,132),w=g(`fit-box`,r*2*16,128),T=new Float32Array([r,4+r*16,0,0]);e.queue.writeBuffer(x,0,T),e.queue.writeBuffer(S,0,T);let E=e.createShaderModule({label:`ulg-a3-regional-closure-sampler`,code:we({generatorWgsl:t,maxTerms:256,regionCapacity:r})}),D=(e,t=`storage`)=>({binding:e,visibility:4,buffer:{type:t}}),O=e.createBindGroupLayout({label:`ulg-a3-layout`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},D(1,`read-only-storage`),D(2),D(3),D(4),D(5),D(6),D(7)]}),k=e.createPipelineLayout({bindGroupLayouts:[O]}),ee=Object.fromEntries([`clear_envelope`,`accumulate_envelope`,`plan_regions`,`fit_now`,`lookup_members`,`plan_pending`,`fit_pending`,`adopt_pending`,`verify_members`].map(t=>[t,e.createComputePipeline({label:`ulg-a3-${t}`,layout:k,compute:{module:E,entryPoint:t}})])),A=new WeakMap;return Object.freeze({schema:`peercompute.ulg.regional-closure-sampler-gpu.v1`,axes:n,n:p,terms:m,maxTerms:256,regionCapacity:r,memberCapacity:i,policy:c,buffers:Object.freeze({params:_,control:y,regionState:b,table:x,pendingTable:S,values:C,fitBox:w}),controlLayout:Object.freeze({countersWord:0,envelopeWord:16,debtWord:16+r*10,words:v}),pipelines:ee,bindGroupFor:t=>{let n=A.get(t);return n||(n=e.createBindGroup({layout:O,entries:[_,t,y,b,x,S,C,w].map((e,t)=>({binding:t,resource:{buffer:e}}))}),A.set(t,n)),n},writeParams({regionCount:t,memberCount:a}){if(!Number.isInteger(t)||t<1||t>r)throw RangeError(`regionCount out of capacity`);if(!Number.isInteger(a)||a<0||a>i)throw RangeError(`memberCount out of capacity`);let m=new ArrayBuffer(96),h=new Uint32Array(m),g=new Float32Array(m);h.set([n,t,a,256,p[0],p[1],p[2],u,c===`async`?0:1]),g[12]=s,g[13]=l,g[14]=d,g[15]=f,o.forEach((e,t)=>{g[16+t]=e}),e.queue.writeBuffer(_,0,m)}})}function Ee(e,t,n,r,i){i<1||(e.setPipeline(t.pipelines[r]),e.setBindGroup(0,t.bindGroupFor(n)),e.dispatchWorkgroups(i))}function De(e,t,{membersBuffer:n,regionCount:r,memberCount:i,pass:a=null}){let o=Math.ceil(r/64),s=Math.ceil(i/64),c=a??e.beginComputePass({label:`ulg-a3-evaluate`});Ee(c,t,n,`clear_envelope`,o),Ee(c,t,n,`accumulate_envelope`,s),Ee(c,t,n,`plan_regions`,o),Ee(c,t,n,`fit_now`,r),Ee(c,t,n,`lookup_members`,s),t.policy===`async`&&(Ee(c,t,n,`plan_pending`,o),Ee(c,t,n,`fit_pending`,r)),a||c.end()}function Oe(e,t,{membersBuffer:n,regionCount:r,pass:i=null}){let a=Math.ceil(r/64);if(a<1)return;let o=i??e.beginComputePass({label:`ulg-a3-adopt_pending`});Ee(o,t,n,`adopt_pending`,a),i||o.end()}function ke(e,t,{membersBuffer:n,memberCount:r}){let i=Math.ceil(r/64);if(i<1)return;let a=e.beginComputePass({label:`ulg-a3-verify_members`});Ee(a,t,n,`verify_members`,i),a.end()}const Ae=`
fn a3_regime(x: vec3<f32>) -> u32 {
  if (!(x.x > 0.25 && x.x < 4.0)) { return 0xffffffffu; }
  return 1u;
}
fn a3_generator(x: vec3<f32>) -> f32 {
  let r = x.x;
  let r2 = r * r;
  return r2 * r2 * r2 * r;
}
`,je=globalThis[Symbol.for(`ulg.regionalClosureWorkerLane.lanes`)]??=new WeakMap;function Me(e){let t=je.get(e);if(!t||t.closed)throw Error(`A3 regional closure worker lane is closed`);return t}const Ne=`regional-closure-generation`;function Pe(e,{name:t=`ulg-regional-closure-lane`,maxGenerations:n=3,generatorWgsl:r=Ae,axes:i=1,regionCapacity:a=16,memberCapacity:o=4096,degrees:s=[8],tolerances:c=[1e-4],margin:l=.25,policy:u=`async`,relativeTolerance:d=1e-5,heldOutPerAxis:f=3,safetyFactor:p=2}={}){let m=new O({name:t,maxKeys:Math.max(1,n)}),h=null,g=null;try{h=Te(e,{generatorWgsl:r,axes:i,regionCapacity:a,memberCapacity:o,degrees:s,tolerances:c,margin:l,policy:u,relativeTolerance:d,heldOutPerAxis:f,safetyFactor:p});let t=m.reserve({key:Ne,consumerId:`generation:0`});if(!t.ok)throw Error(`G5 reservation rejected for initial lane: ${t.reason}`);g=t.token;let n=m.commit(g,{admissionId:`gpu-regional-sampler:0`});if(!n.ok)throw Error(`G5 commit rejected for initial lane: ${n.reason}`);let _=Object.freeze({schema:`ulg.regional-closure-worker-lane.v1`});return je.set(_,{device:e,ledger:m,sampler:h,closed:!1,ordinal:0,adoptedScheduleIds:[],externalSourceFingerprint:null,externalTableBuffer:null}),_}catch(e){if(g&&m.cancel(g),h)for(let e of Object.values(h.buffers))e.destroy();throw m.destroy(),e}}function Fe(e){let t=Me(e);return Object.freeze({ordinal:t.ordinal,tableBuffer:t.externalTableBuffer??t.sampler.buffers.table,samplerTableBuffer:t.sampler.buffers.table,controlBuffer:t.sampler.buffers.control,regionStateBuffer:t.sampler.buffers.regionState,valuesBuffer:t.sampler.buffers.values,externalSourceFingerprint:t.externalSourceFingerprint})}function Ie(e,t,{membersBuffer:n,regionCount:r,memberCount:i,pass:a=null}){let o=Me(e);o.sampler.writeParams({regionCount:r,memberCount:i}),De(t,o.sampler,{membersBuffer:n,regionCount:r,memberCount:i,pass:a})}function Le(e,t,{membersBuffer:n,memberCount:r}){ke(t,Me(e).sampler,{membersBuffer:n,memberCount:r})}function Re(e,t,{membersBuffer:n,regionCount:r,scheduleId:i=null,pass:a=null}){let o=Me(e),s=o.ordinal+1;o.ledger.retire(Ne);let c=o.ledger.reserve({key:Ne,consumerId:`generation:${s}`});if(!c.ok)throw Error(`G5 reservation rejected on lane adopt: ${c.reason}`);return Oe(t,o.sampler,{membersBuffer:n,regionCount:r,pass:a}),o.ledger.commit(c.token,{admissionId:`gpu-regional-sampler:${s}`}),o.ordinal=s,o.externalSourceFingerprint=null,o.externalTableBuffer&&=(o.externalTableBuffer.destroy(),null),i&&o.adoptedScheduleIds.push(i),Object.freeze({adopted:!0,ordinal:o.ordinal,scheduleId:i,tableBuffer:o.sampler.buffers.table})}function ze(e,t,{scheduleId:n=null,sourceFingerprint:r=`eshkol-external-a4`}={}){let i=Me(e),a=t?.data instanceof Float32Array?t:oe(Array.isArray(t)?t:[t]),o=i.ordinal+1,s=null;try{s=i.device.createBuffer({label:`ulg-a3-external-response-table-gen-${o}`,size:Math.max(16,a.data.byteLength),usage:136}),i.device.queue.writeBuffer(s,0,a.data)}catch(e){throw s?.destroy?.(),e}let c=i.externalTableBuffer;i.ledger.retire(Ne);let l=i.ledger.reserve({key:Ne,consumerId:`generation:${o}`});if(!l.ok)throw s.destroy(),Error(`G5 reservation rejected on external table adopt: ${l.reason}`);if(i.ledger.attach(l.token,()=>{i.externalTableBuffer===s&&(i.externalTableBuffer=null),s.destroy()}),i.ledger.commit(l.token,{admissionId:`${r}:${o}`}),i.externalTableBuffer=s,i.externalSourceFingerprint=r,i.ordinal=o,n&&i.adoptedScheduleIds.push(n),c&&c!==s)try{c.destroy()}catch{}return Object.freeze({adopted:!0,ordinal:i.ordinal,scheduleId:n,sourceFingerprint:r,tableBuffer:s,packedFloatCount:a.data.length})}function Be(e){let t=je.get(e);if(!(!t||t.closed)){if(t.closed=!0,t.ledger.destroy(),t.externalTableBuffer){try{t.externalTableBuffer.destroy()}catch{}t.externalTableBuffer=null}for(let e of Object.values(t.sampler.buffers))e.destroy()}}const Ve=`peercompute.ulg.universal-material-a3.v1`,He=Object.freeze({EMPTY:0,DIRECT_HETEROGENEOUS:1,FIT_NOW:2,LOOKUP:3,DIRECT_REFUSED:4}),Ue=Object.freeze({LOOKUP:0,DIRECT:1,DIRECT_DEBT:2}),q=Object.freeze({exactEvaluations:0,lookups:1,fits:2,refusedFits:3,directRegions:4,debt:5,adoptions:6,invalidMembers:7,verifyViolations:8,verifyMaxRelErrBits:9,verifyChecked:10}),We=Object.freeze([`Fe97Ni3`,`Fe70Cr19Ni11`,`Cu`,`Nb3Sn`,`NbTi`,`REBCO`,`W`,`Ni71Mo16Cr7Fe5`,`Zr97_5Nb2_5`,`C_graphite`,`UO2`,`B4C`,`FLiBe`,`H2O`,`C_coal`,`Nb`]);function Ge(e=We){let t=Array.isArray(e)&&e.length>0?e:We,n=[],r=new Float32Array(t.length*28),i=new Map;for(let e=0;e<t.length;e+=1){let r=String(t[e]),a=N(r);i.set(r,e),i.set(r.toLowerCase(),e),a.key&&i.set(a.key,e);let o=+!!a.isMetal,s=+(a.bondClass===`ionic-eutectic-salt`),c=+(a.bondClass===`fluid`||a.bondClass===`vapor-mie`||a.bondClass===`molecular-covalent`),l=Math.max(10,Number(a.rhoSolid)||1e3),u=Math.max(10,Number(a.rhoLiquid)||l*.92),d=Math.max(.05,(Number(a.bulkModulusPa)||2e9)*1e-9),f=Math.max(0,(Number(a.shearModulusPa)||0)*1e-9),p=Math.max(0,Number(a.yieldMPa)||0),m=Math.max(14,Number(a.meltTempK)||273.15),h=Math.max(m+20,Number(a.boilTempK)||m*1.8),g=Math.max(80,Number(a.cpJKgK)||500),_=Math.max(.02,Number(a.thermalCondWMK)||1),v=Math.max(1,(Number(a.latentHeatFusionJKg)||1e5)*.001),y=Number(a.latentHeatVapJKg)||Number(a.latentHeatVapJPerKg)||Number(a.latentHeatVaporizationJPerKg),b=Number.isFinite(y)&&y>1e3?y*.001:Math.max(50,10.5*8.31446*h/Math.max(.002,Number(a.molarMassKgMol)||.056)*.001),x=Math.max(40,Number(a.debyeTempK)||300),S=Math.max(.2,Number(a.gruneisenGamma)||1.5),C=Math.max(1e-5,Number(a.viscLiquidPaS)||.001),w=Math.max(1e-12,Number(a.electricalConductivitySPerM)||1e-6),T=Math.max(0,Number(a.tc0K)||0),O=Math.max(0,Number(a.bc2T)||0),ee=0;T>1&&O>.2&&(ee=Math.min(25e3,Math.max(350,22*O*Math.sqrt(T)*(T>40?1.8:1))));let A=a.family===`element`,ne=o>.5?A?95:5.5:1,re=Math.max(0,Number(a.curieOrNeelTempK)||0),ie=a.magneticPhase===`ferromagnetic`&&re>50?Math.max(20,Math.min(1800,Number(a.relativePermeability)||450)):Math.max(.999,Number(a.relativePermeability)||1),ae=Array.isArray(a.f0Rgb)?(a.f0Rgb[0]+a.f0Rgb[1]+a.f0Rgb[2])/3:.15,M=Math.max(.03,Math.min(.97,1-ae)),oe=Math.max(.002,Number(a.molarMassKgMol)||.056),se=Math.max(.002,Number(a.meanAtomicMassKgMol)||oe),F=o>.5?Math.max(11e3,Math.min(4e4,m*10.76)):a.bondClass===`porous-coal`?14400:Math.max(11500,Math.min(34e3,m*9.5)),le=Array.isArray(a.constituents)&&a.constituents.length>0?a.constituents:[{key:a.key||r,moleFrac:1}],ue=[],I=0;for(let e of le){let t=Math.max(0,Number(e.moleFrac)||0);if(t<=0)continue;let n=ce(e.key);if(n>=1&&n<=118)ue.push({key:e.key,z:n,w:t}),I+=t;else{let n=k(e.key),r=Object.entries(n?.counts||{});if(r.length>0)for(let[e,n]of r){let r=ce(e);if(r>=1&&r<=118&&n>0){let i=t*n;ue.push({key:e,z:r,w:i}),I+=i}}}}let L=l*602214076e15/se*1e-6,R=a.isotopicEnrichment&&typeof a.isotopicEnrichment==`object`?a.isotopicEnrichment:null,z=0,de=0,B=0;for(let e of ue){let t=e.z,n=Number(P[t-1])||j(t),r=Math.max(1,Math.round(n)),i=Math.max(0,r-t),a=L*(I>1e-9?e.w/I:0),o=te(r)+1.15,s=1+20/r**2.3,c=Math.min(35,4*Math.PI*o*o*.01*s),l=Math.max(0,D(t,i)),u=Math.exp(-.95*l),d=E(t,r),f=Math.max(0,E(t,r+1)-d),p=.035*(r/10)**1.38*u*(t%2==1?1.75:1)*(1+Math.max(0,f-3.5)*.28),m=R?.[e.key]||null,h=Number.isFinite(Number(m?.lightIsotopeFrac))?Math.max(0,Number(m.lightIsotopeFrac)):Math.max(0,r-n);if(t>=3&&t<=5&&t%2==1&&h>.005){let e=Math.exp(-.35*Math.max(0,t-2));p+=650*h*e}let g=t*t/Math.max(1,r),_=g>35.1?18*Math.min(2.5,g-35.1):0;B+=a*c*1e-24,z+=a*(p+.35*_)*1e-24,de+=a*_*1e-24}z=Math.max(1e-4,Math.min(12,z)),de=Math.max(0,Math.min(4,de)),B=Math.max(.02,Math.min(4,B)),n.push(Object.freeze({index:e,id:r,formula:a.formula,name:a.name,rhoSolid:l,rhoLiquid:u,K_GPa:d,G_GPa:f,yieldMPa:p,meltTempK:m,boilTempK:h,cpJKgK:g,thermalCondWMK:_,latentHeatFusionKJKg:v,latentHeatVapKJKg:b,debyeTempK:x,gruneisenGamma:S,viscLiquidPaS:C,sigma300SPerM:w,rrr:ne,tc0K:T,bc2T:O,jc0MAM2:ee,curieTempK:re,muR0:ie,emissivity0:M,actTempK:F,molarMassKgMol:oe,isMetal:o>.5,isIonicMelt:s>.5,isMolecularFluid:c>.5,sigA:z,sigF:de,sigS:B}))}let a=r;for(let e=0;e<n.length;e+=1){let t=n[e],r=e*7*4;a[r+0]=t.rhoSolid,a[r+1]=t.rhoLiquid,a[r+2]=t.K_GPa,a[r+3]=t.G_GPa,a[r+4]=t.yieldMPa,a[r+5]=t.meltTempK,a[r+6]=t.boilTempK,a[r+7]=t.cpJKgK,a[r+8]=t.thermalCondWMK,a[r+9]=t.latentHeatFusionKJKg,a[r+10]=t.debyeTempK,a[r+11]=t.gruneisenGamma,a[r+12]=t.viscLiquidPaS,a[r+13]=t.sigma300SPerM,a[r+14]=t.rrr,a[r+15]=t.tc0K,a[r+16]=t.bc2T,a[r+17]=t.jc0MAM2,a[r+18]=t.curieTempK,a[r+19]=t.muR0,a[r+20]=t.emissivity0,a[r+21]=t.actTempK,a[r+22]=t.molarMassKgMol,a[r+23]=t.isMetal?1:t.isIonicMelt?2:t.isMolecularFluid?3:0,a[r+24]=t.sigA,a[r+25]=t.sigF,a[r+26]=t.sigS,a[r+27]=t.latentHeatVapKJKg}return Object.freeze({schema:Ve,count:n.length,matVec4s:7,rows:Object.freeze(n),indexById:i,data:a})}function Ke({regionCapacity:e}){return`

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
    atomicAdd(&control[${q.invalidMembers}u], 1u);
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
    region_state[sb + 2u] = ${He.EMPTY}u;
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
    region_state[sb + 2u] = ${He.DIRECT_HETEROGENEOUS}u;
    atomicAdd(&control[${q.directRegions}u], 1u);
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
      region_state[sb + 2u] = ${He.LOOKUP}u;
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
    region_state[sb + 2u] = ${He.FIT_NOW}u;
    return;
  }

  let ex0 = a3_expand_axis(lo.x, hi.x, params.tols.x);
  let ex1 = a3_expand_axis(lo.y, hi.y, params.tols.y);
  let ex2 = a3_expand_axis(lo.z, hi.z, params.tols.z);
  coeff_table[rec_base + 0u] = vec4<f32>(max(1.5, ex0.x), max(1.0, ex1.x), max(0.0, ex2.x), bitcast<f32>(reg_min));
  coeff_table[rec_base + 1u] = vec4<f32>(ex0.y, ex1.y, ex2.y, 0.0);
  region_state[sb + 2u] = ${He.FIT_NOW}u;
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
    wg_go = select(0u, 1u, region_state[sb + 2u] == ${He.FIT_NOW}u);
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
    atomicAdd(&control[${q.exactEvaluations}u], 1u);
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
    atomicAdd(&control[${q.exactEvaluations}u], 1u);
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
      region_state[sb + 2u] = ${He.LOOKUP}u;
      region_state[sb + 3u] = regime;
      region_state[sb + 5u] = region_state[sb + 5u] + 1u;
      atomicAdd(&control[${q.fits}u], 1u);
    } else {
      region_state[sb + 0u] = 0u;
      region_state[sb + 2u] = ${He.DIRECT_REFUSED}u;
      atomicAdd(&control[${q.refusedFits}u], 1u);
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
    if (act == ${He.LOOKUP}u && region_state[sb + 0u] == 1u) {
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
        atomicAdd(&control[${q.debt}u], 1u);
      }
    }
  }

  if (use_lookup) {
    out_props[ob + 0u] = a3_eval_table_vec4(rec_base + 2u + 0u * TERMS, ts);
    out_props[ob + 1u] = a3_eval_table_vec4(rec_base + 2u + 1u * TERMS, ts);
    out_props[ob + 2u] = a3_eval_table_vec4(rec_base + 2u + 2u * TERMS, ts);
    out_props[ob + 3u] = a3_eval_table_vec4(rec_base + 2u + 3u * TERMS, ts);
    out_meta[m_idx] = vec4<f32>(f32(${Ue.LOOKUP}u), f32(r), f32(reg), err_bound);
    atomicAdd(&control[${q.lookups}u], 1u);
  } else {
    let pack = eval_ulg_material_all_props_direct(mat, m.x_state.xyz);
    out_props[ob + 0u] = pack.mech;
    out_props[ob + 1u] = pack.thermo;
    out_props[ob + 2u] = pack.em;
    out_props[ob + 3u] = pack.react;
    let src_code = select(${Ue.DIRECT}u, ${Ue.DIRECT_DEBT}u, is_debt);
    out_meta[m_idx] = vec4<f32>(f32(src_code), f32(r), f32(reg), 0.0);
    atomicAdd(&control[${q.exactEvaluations}u], 1u);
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

  atomicAdd(&control[${q.verifyChecked}u], 1u);
  atomicMax(&control[${q.verifyMaxRelErrBits}u], bitcast<u32>(max_rel));
  let allowed = max(params.fit_cfg.y, m_meta.w) * max(1.0, params.fit_cfg.w);
  if (max_rel > allowed) {
    atomicAdd(&control[${q.verifyViolations}u], 1u);
  }
}
`}function qe(e,{materialIds:t=We,regionCapacity:n=64,memberCapacity:r=16384,margin:i=.22,relativeTolerance:a=5e-4,safetyFactor:o=2,verifySlack:s=1.25,tolerances:c=[80,.85,2.5],label:l=`ulg-universal-material-a3`}={}){if(!e||typeof e.createBuffer!=`function`)throw TypeError(`createUniversalMaterialA3SamplerWebGpu requires a live WebGPU GPUDevice`);let u=Ge(t),d=Math.max(1,Math.trunc(n)),f=Math.max(64,Math.trunc(r)),p=new O({name:l,maxKeys:4}),m=p.reserve({key:`universal-a3-epoch`,consumerId:`epoch:0`});if(!m.ok)throw Error(`G5 reservation rejected: ${m.reason}`);p.commit(m.token,{admissionId:`universal-a3-init:0`});let h={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128},g=globalThis.GPUMapMode?.READ??1,_=e.createBuffer({label:`${l}-u`,size:48,usage:h.UNIFORM|h.COPY_DST}),v=e.createBuffer({label:`${l}-members`,size:f*32,usage:h.STORAGE|h.COPY_DST}),y=e.createBuffer({label:`${l}-mat-lut`,size:u.data.byteLength,usage:h.STORAGE|h.COPY_DST});e.queue.writeBuffer(y,0,u.data);let b=16+d*12+d,x=e.createBuffer({label:`${l}-control`,size:b*4,usage:h.STORAGE|h.COPY_SRC|h.COPY_DST}),S=e.createBuffer({label:`${l}-region-state`,size:d*8*4,usage:h.STORAGE|h.COPY_SRC|h.COPY_DST}),C=e.createBuffer({label:`${l}-coeff-table`,size:d*146*16,usage:h.STORAGE|h.COPY_DST}),w=e.createBuffer({label:`${l}-out-props`,size:f*4*16,usage:h.STORAGE|h.COPY_SRC}),T=e.createBuffer({label:`${l}-out-meta`,size:f*16,usage:h.STORAGE|h.COPY_SRC}),E=e.createBuffer({label:`${l}-counter-stage`,size:64,usage:h.MAP_READ|h.COPY_DST}),D=e.createBuffer({label:`${l}-region-stage`,size:d*8*4,usage:h.MAP_READ|h.COPY_DST}),k=Ke({regionCapacity:d}),ee=[H(0,`uniform`),H(1,`read-only-storage`),H(2,`read-only-storage`),H(3,`storage`),H(4,`storage`),H(5,`storage`),H(6,`storage`),H(7,`storage`)],A=t=>pe(e,{cacheKey:`ulg.universal-material-a3.v2:${d}:${t}`,label:`${l}-${t}`,code:k,entryPoint:t,bindings:ee}),te=A(`clear_a3_regions`),j=A(`accumulate_a3_envelopes`),ne=A(`plan_a3_regions`),re=A(`fit_a3_regions_multi`),ie=A(`evaluate_a3_members`),ae=A(`verify_a3_members`),M=e.createBuffer({label:`${l}-pack-u`,size:48,usage:h.UNIFORM|h.COPY_DST}),N=e.createBuffer({label:`${l}-mat-map`,size:256,usage:h.STORAGE|h.COPY_DST}),oe=new Uint32Array(64);for(let e=0;e<64;e+=1)oe[e]=Math.min(u.count-1,e);e.queue.writeBuffer(N,0,oe);let se=pe(e,{cacheKey:`ulg.universal-material-a3.pack-dynamics.v1`,label:`${l}-pack-dynamics`,code:`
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
`,entryPoint:`pack_a3_from_dynamics`,bindings:[H(0,`uniform`),H(1,`read-only-storage`),H(2,`read-only-storage`),H(3,`read-only-storage`),H(4,`storage`)]}),ce=new WeakMap,P=new Float32Array(12);function F(t){let n=new Uint32Array(64);for(let e=0;e<Math.min(64,t.length);e+=1)n[e]=Math.max(0,Math.min(u.count-1,Math.trunc(t[e]??0)));e.queue.writeBuffer(N,0,n)}function le(t,{worldPartsBuf:n,localPartsBuf:r,particleCount:i,domainMin:a=[-5,-5,-5],domainMax:o=[5,5,5],ambientLog10P:s=5.0057,ambientBT:c=0,regionDim:p=4,pass:m=null}){if(U||!n||!r)return;let h=Math.min(f,Math.max(1,Math.trunc(i))),g=Math.max(1,Math.min(4,Math.trunc(p)));P[0]=a[0],P[1]=a[1],P[2]=a[2],P[3]=h,P[4]=1/Math.max(.001,o[0]-a[0]),P[5]=1/Math.max(.001,o[1]-a[1]),P[6]=1/Math.max(.001,o[2]-a[2]),P[7]=g,P[8]=s,P[9]=c,P[10]=d,P[11]=u.count,e.queue.writeBuffer(M,0,P);let _=ce.get(n);_||(_=_e(e,{layout:se.bindGroupLayout,label:`${l}-pack-bg`,entries:[{binding:0,resource:{buffer:M}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:N}},{binding:4,resource:{buffer:v}}]}),ce.set(n,_));let y=!m,b=m||t.beginComputePass({label:`${l}-pack-pass`});b.setPipeline(se.pipeline),b.setBindGroup(0,_),b.dispatchWorkgroups(Math.ceil(h/64)),y&&b.end()}let ue=new WeakMap,I=t=>{let n=ue.get(t);return n||(n=_e(e,{layout:te.bindGroupLayout,label:`${l}-bg`,entries:[{binding:0,resource:{buffer:_}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:y}},{binding:3,resource:{buffer:x}},{binding:4,resource:{buffer:S}},{binding:5,resource:{buffer:C}},{binding:6,resource:{buffer:w}},{binding:7,resource:{buffer:T}}]}),ue.set(t,n)),n},L=new Uint32Array(12),R=new Float32Array(L.buffer),z=new Uint32Array(16),de=new Uint32Array(d*8),B=0,V=1,fe=0,U=!1;function me(t,n){let r=Math.min(d,Math.max(1,Math.trunc(t))),l=Math.min(f,Math.max(1,Math.trunc(n)));return L[0]=r,L[1]=l,L[2]=u.count,L[3]=2,R[4]=i,R[5]=a,R[6]=o,R[7]=s,R[8]=c[0],R[9]=c[1],R[10]=c[2],R[11]=0,e.queue.writeBuffer(_,0,L),{rc:r,mc:l}}function W(){e.queue.writeBuffer(x,0,z)}function he(){e.queue.writeBuffer(x,0,z),e.queue.writeBuffer(S,0,de)}function ge(t){let n=Math.min(f,t.length),r=new Float32Array(n*8),i=new Uint32Array(r.buffer);for(let e=0;e<n;e+=1){let n=t[e],a=e*8;r[a+0]=Number(n.T??300),r[a+1]=Number(n.log10P??5.0057),r[a+2]=Number(n.B??0),r[a+3]=0;let o=typeof n.matId==`string`?u.indexById.get(n.matId)??u.indexById.get(n.matId.toLowerCase())??0:Math.max(0,Math.min(u.count-1,Math.trunc(n.matId??0)));i[a+4]=Math.max(0,Math.trunc(n.regionId??0))>>>0,i[a+5]=o>>>0,r[a+6]=Number(n.stressRatio??0),r[a+7]=0}return e.queue.writeBuffer(v,0,r),n}function ve(e,{membersBuffer:t=v,regionCount:n=d,memberCount:r=f,verify:i=!1,pass:a=null}={}){if(U)return!1;let o=B+1,s=p.fence(`universal-a3-epoch`);if(s.state===`reserved`)return fe+=1,!1;s.state===`consumed`&&p.retire(`universal-a3-epoch`);let c=p.reserve({key:`universal-a3-epoch`,consumerId:`epoch:${o}`});if(!c.ok)return fe+=1,!1;try{let{rc:s,mc:u}=me(n,r),d=I(t),f=!a,m=a||e.beginComputePass({label:`${l}-pass`}),h=Math.ceil(s/64),g=Math.ceil(u/64);return m.setPipeline(te.pipeline),m.setBindGroup(0,d),m.dispatchWorkgroups(h),m.setPipeline(j.pipeline),m.setBindGroup(0,d),m.dispatchWorkgroups(g),m.setPipeline(ne.pipeline),m.setBindGroup(0,d),m.dispatchWorkgroups(h),m.setPipeline(re.pipeline),m.setBindGroup(0,d),m.dispatchWorkgroups(s),m.setPipeline(ie.pipeline),m.setBindGroup(0,d),m.dispatchWorkgroups(g),i&&(m.setPipeline(ae.pipeline),m.setBindGroup(0,d),m.dispatchWorkgroups(g)),f&&m.end(),p.commit(c.token,{admissionId:`universal-a3:${o}`})?.ok?(V+=1,B=o,!0):(fe+=1,!1)}catch(e){try{p.cancel(c.token)}catch{}throw e}}async function ye(t=d){let n=Math.min(d,Math.max(1,Math.trunc(t))),r=e.createCommandEncoder({label:`${l}-read-stats`});r.copyBufferToBuffer(x,0,E,0,64),r.copyBufferToBuffer(S,0,D,0,n*8*4),e.queue.submit([r.finish()]),await Promise.all([E.mapAsync(g),D.mapAsync(g)]);let i=new Uint32Array(E.getMappedRange()).slice(),a=new Uint32Array(D.getMappedRange()).slice();E.unmap(),D.unmap();let o=new Float32Array(new Uint32Array([i[q.verifyMaxRelErrBits]]).buffer),s=[];for(let e=0;e<n;e+=1){let t=e*8;s.push({regionId:e,accepted:a[t+0]===1,action:a[t+2],regime:a[t+3],fitsCount:a[t+5]})}return{epochOrdinal:B,reservationCommits:V,reservationConflicts:fe,exactEvaluations:i[q.exactEvaluations],lookups:i[q.lookups],fits:i[q.fits],refusedFits:i[q.refusedFits],directRegions:i[q.directRegions],debt:i[q.debt],invalidMembers:i[q.invalidMembers],verifyViolations:i[q.verifyViolations],verifyMaxRelErr:o[0],verifyChecked:i[q.verifyChecked],regions:s}}async function be(t){let n=Math.min(f,Math.max(1,Math.trunc(t))),r=e.createBuffer({size:n*4*16,usage:h.MAP_READ|h.COPY_DST}),i=e.createBuffer({size:n*16,usage:h.MAP_READ|h.COPY_DST}),a=e.createCommandEncoder({label:`${l}-read-out`});a.copyBufferToBuffer(w,0,r,0,n*4*16),a.copyBufferToBuffer(T,0,i,0,n*16),e.queue.submit([a.finish()]),await Promise.all([r.mapAsync(g),i.mapAsync(g)]);let o=new Float32Array(r.getMappedRange()).slice(),s=new Float32Array(i.getMappedRange()).slice();return r.unmap(),i.unmap(),r.destroy(),i.destroy(),{props:o,meta:s,count:n}}function xe(){return Object.freeze({membersBuf:v,matBuf:y,controlBuf:x,regionStateBuf:S,coeffTableBuf:C,outPropsBuf:w,outMetaBuf:T,matTable:u})}function Se(){if(!U){U=!0;for(let e of[_,v,y,x,S,C,w,T,E,D,M,N])try{e.destroy()}catch{}try{p.destroy()}catch{}}}return Object.freeze({schema:Ve,matTable:u,regionCapacity:d,memberCapacity:f,uploadMembers:ge,setDynamicsMaterialMap:F,encodePackFromDynamics:le,encodeStep:ve,resetStats:W,resetAllRegions:he,readStats:ye,readMemberOutputs:be,getResidentBuffers:xe,dispose:Se})}const Je=Object.freeze([`H2O`,`Fe`,`Cu`,`Na`,`Cs`,`F`,`Al`,`Si`,`Au`,`W`,`C_graphite`,`Fe97Ni3`,`Fe70Cr19Ni11`,`UO2`,`FLiBe`,`Zr97_5Nb2_5`]);function Ye(){let e=[[`h2o`,0],[`water`,0],[`ice`,0],[`steam`,0],[`Fe`,1],[`iron`,1],[`Cu`,2],[`copper`,2],[`Na`,3],[`sodium`,3],[`Cs`,4],[`cesium`,4],[`F`,5],[`f2`,5],[`fluorine`,5],[`Al`,6],[`aluminum`,6],[`Si`,7],[`silicon`,7],[`Au`,8],[`gold`,8],[`W`,9],[`tungsten`,9],[`C`,10],[`graphite`,10],[`c_graphite`,10],[`fe97ni3`,11],[`fe70cr19ni11`,12],[`uo2`,13],[`flibe`,14],[`zr97_5nb2_5`,15],[`Zr`,15]],t=new Uint32Array(e.length*2),n=0;for(let[r,i]of e)t[n++]=le(r)>>>0,t[n++]=i>>>0;return t}const Xe=`
${se(`rf_table`)}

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
`,Ze=Object.freeze({COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128}),J=globalThis.GPUShaderStage?.COMPUTE??4,Qe=Symbol.for(`ulg.a3ThermalRegionalByDevice`),$e=globalThis[Qe]||(globalThis[Qe]=new WeakMap);function et(e,t){let n=W(e),r=$e.get(n);if(!r){let e=n.createShaderModule({label:`ulg-sph-thermal-a3-pack`,code:`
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
`}),t=n.createBindGroupLayout({label:`ulg-sph-thermal-a3-pack-layout`,entries:[{binding:0,visibility:J,buffer:{type:`uniform`}},{binding:1,visibility:J,buffer:{type:`read-only-storage`}},{binding:2,visibility:J,buffer:{type:`read-only-storage`}},{binding:3,visibility:J,buffer:{type:`storage`}},{binding:4,visibility:J,buffer:{type:`storage`}},{binding:5,visibility:J,buffer:{type:`read-only-storage`}}]}),i=n.createComputePipeline({label:`ulg-sph-thermal-a3-pack-pipeline`,layout:n.createPipelineLayout({bindGroupLayouts:[t]}),compute:{module:e,entryPoint:`thermal_pack_regional_members`}}),a=n.createBuffer({label:`ulg-sph-thermal-a3-pack-params`,size:48,usage:Ze.UNIFORM|Ze.COPY_DST}),o=Ye(),s=n.createBuffer({label:`ulg-sph-thermal-a3-mat-lut`,size:Math.max(16,o.byteLength),usage:Ze.STORAGE|Ze.COPY_DST});n.queue.writeBuffer(s,0,o);let c=n.createShaderModule({label:`ulg-sph-thermal-a3-consumer`,code:Xe}),l=n.createBindGroupLayout({label:`ulg-sph-thermal-a3-consumer-layout`,entries:[{binding:0,visibility:J,buffer:{type:`uniform`}},{binding:1,visibility:J,buffer:{type:`read-only-storage`}},{binding:2,visibility:J,buffer:{type:`read-only-storage`}},{binding:3,visibility:J,buffer:{type:`read-only-storage`}},{binding:4,visibility:J,buffer:{type:`storage`}},{binding:5,visibility:J,buffer:{type:`storage`}},{binding:6,visibility:J,buffer:{type:`read-only-storage`}},{binding:7,visibility:J,buffer:{type:`read-only-storage`}}]}),u=n.createPipelineLayout({bindGroupLayouts:[l]}),d=n.createComputePipeline({label:`ulg-sph-thermal-a3-consumer-reset`,layout:u,compute:{module:c,entryPoint:`reset_consumer_stats`}}),f=n.createComputePipeline({label:`ulg-sph-thermal-a3-consumer-eval`,layout:u,compute:{module:c,entryPoint:`consume_thermal_regional_radiation`}}),p=n.createBuffer({label:`ulg-sph-thermal-a3-consumer-params`,size:32,usage:Ze.UNIFORM|Ze.COPY_DST}),m=n.createBuffer({label:`ulg-sph-thermal-a3-consumer-stats`,size:16,usage:Ze.STORAGE|(globalThis.GPUBufferUsage?.COPY_SRC??4)});r={packLayout:t,packPipeline:i,packParamsBuffer:a,sphMatLutBuffer:s,sphMatLutCount:o.length/2,consumerLayout:l,consumerResetPipeline:d,consumerPipeline:f,consumerParamsBuffer:p,consumerStatsBuffer:m,radiativeFluxBuffer:null,membersBuffer:null,memberCapacity:0,lane:null,universalA3:null,evaluatedSchedules:0,adoptedSchedules:0,consumedSchedules:0,physicsConsumedSteps:0},$e.set(n,r)}let i=Math.max(256,1<<Math.ceil(Math.log2(Math.max(1,t))));if(!r.lane||!r.universalA3||r.memberCapacity<i){if(r.lane&&Be(r.lane),r.universalA3)try{r.universalA3.dispose()}catch{}r.membersBuffer?.destroy?.(),r.radiativeFluxBuffer?.destroy?.(),r.memberCapacity=i,r.membersBuffer=n.createBuffer({label:`ulg-sph-thermal-a3-members-${i}`,size:i*16,usage:Ze.STORAGE|Ze.COPY_DST}),r.radiativeFluxBuffer=n.createBuffer({label:`ulg-sph-thermal-a3-flux-${i}`,size:i*4*16,usage:Ze.STORAGE|(globalThis.GPUBufferUsage?.COPY_SRC??4)}),r.lane=Pe(n,{name:`ulg-sph-thermal-a3-g4-lane`,generatorWgsl:`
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
`,axes:3,regionCapacity:8,memberCapacity:i,degrees:[6,0,0],tolerances:[400,.5,.5],margin:.25,policy:`async`,relativeTolerance:1e-5,heldOutPerAxis:3,safetyFactor:2}),r.universalA3=qe(n,{materialIds:Je,regionCapacity:8,memberCapacity:i,label:`ulg-sph-studio-universal-a3`})}return r}function tt(e){return e?$e.get(W(e))?.lane??null:null}function nt(e){if(!e)return null;let t=$e.get(W(e));return!t?.radiativeFluxBuffer||t.radiativeFluxBuffer.destroyed===!0||!(t.adoptedSchedules>0)||!(t.consumedSchedules>0)?null:Object.freeze({radiativeFluxBuffer:t.radiativeFluxBuffer,consumerStatsBuffer:t.consumerStatsBuffer,memberCapacity:t.memberCapacity,adoptedSchedules:t.adoptedSchedules,consumedSchedules:t.consumedSchedules,physicsConsumedSteps:t.physicsConsumedSteps})}function rt(e,t,{particleCount:n,ambientTemperatureK:r=293.15,emissivity:i=.9,pass:a=null}={}){let o=tt(e),s=e?$e.get(W(e)):null;if(!o||!s?.universalA3||!s?.membersBuffer||!s?.radiativeFluxBuffer||!(n>0))return null;let c=Fe(o),l=c?.regionStateBuffer??c?.statesBuffer??null;if(!c?.tableBuffer||!l)return null;let u=s.universalA3.getResidentBuffers(),d=(Math.max(.001,Number(r)||293.15)/300)**4,f=5.670374419e-8*300**4,p=Math.min(1,Math.max(0,Number(i)||.9)),m=new ArrayBuffer(32),h=new Uint32Array(m),g=new Float32Array(m);h[0]=n,h[1]=8,h[2]=s.memberCapacity,g[4]=d,g[5]=f,g[6]=p,g[7]=0,e.queue.writeBuffer(s.consumerParamsBuffer,0,m);let _=_e(e,{label:`ulg-sph-thermal-a3-consumer-group`,layout:s.consumerLayout,entries:[{binding:0,resource:{buffer:s.consumerParamsBuffer}},{binding:1,resource:{buffer:s.membersBuffer}},{binding:2,resource:{buffer:c.tableBuffer}},{binding:3,resource:{buffer:l}},{binding:4,resource:{buffer:s.radiativeFluxBuffer}},{binding:5,resource:{buffer:s.consumerStatsBuffer}},{binding:6,resource:{buffer:u.outPropsBuf}},{binding:7,resource:{buffer:u.outMetaBuf}}]}),v=a??t.beginComputePass({label:`ulg-sph-thermal-a3-consumer-pass`});return v.setBindGroup(0,_),v.setPipeline(s.consumerResetPipeline),v.dispatchWorkgroups(1),v.setPipeline(s.consumerPipeline),v.dispatchWorkgroups(Math.max(1,Math.ceil(n/128))),a||v.end(),s.consumedSchedules+=1,Object.freeze({radiativeFluxBuffer:s.radiativeFluxBuffer,consumerStatsBuffer:s.consumerStatsBuffer,universalPropsBuffer:u.outPropsBuf,universalMetaBuffer:u.outMetaBuf,consumedSchedules:s.consumedSchedules})}function it(e,t,{stateBuffer:n,thermoBuffer:r,particleCount:i,boxDimsM:a=[1,1,1],ambientPressurePa:o=101325,ambientMagneticFieldT:s=5e-5,gravityMagMS2:c=9.81,scheduleId:l=null,verify:u=!1}={}){if(!e||!t||!n||!r||!(i>0)||globalThis.__ulgDisableA3ThermalRegionalLane===!0)return null;let d=et(e,i),f=d.universalA3.getResidentBuffers(),p=Array.isArray(a)&&a.length===3?a.map(e=>Number.isFinite(Number(e))&&Number(e)>1e-9?Number(e):1):[1,1,1],m=Math.max(1e3,Number(o)||101325),h=Math.max(0,Number(s)||0),g=Math.max(0,Number(c)||9.81),_=new ArrayBuffer(48),v=new Uint32Array(_),y=new Float32Array(_);v[0]=i,v[1]=8,v[2]=f.matTable.count,v[3]=d.sphMatLutCount,y[4]=1/p[0],y[5]=1/p[1],y[6]=1/p[2],y[7]=Math.log10(m),y[8]=m,y[9]=h,y[10]=g,y[11]=p[1],e.queue.writeBuffer(d.packParamsBuffer,0,_);let b=_e(e,{label:`ulg-sph-thermal-a3-pack-group`,layout:d.packLayout,entries:[{binding:0,resource:{buffer:d.packParamsBuffer}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:d.membersBuffer}},{binding:4,resource:{buffer:f.membersBuf}},{binding:5,resource:{buffer:d.sphMatLutBuffer}}]}),x=t.beginComputePass({label:`ulg-sph-thermal-a3-g4-schedule-tick`});x.setPipeline(d.packPipeline),x.setBindGroup(0,b),x.dispatchWorkgroups(Math.max(1,Math.ceil(i/128))),Ie(d.lane,t,{membersBuffer:d.membersBuffer,regionCount:8,memberCount:i,pass:x}),d.evaluatedSchedules+=1;let S=Re(d.lane,t,{membersBuffer:d.membersBuffer,regionCount:8,scheduleId:l,pass:x});d.adoptedSchedules+=1,d.universalA3.encodeStep(t,{membersBuffer:f.membersBuf,regionCount:8,memberCount:i,verify:u,pass:x});let C=rt(e,t,{particleCount:i,pass:x});x.end(),u===!0&&Le(d.lane,t,{membersBuffer:d.membersBuffer,memberCount:i});let w=Fe(d.lane),T=Object.freeze({schema:`peercompute.ulg.a3-thermal-regional-closure.v1`,active:!0,closure:`thermal-radiation-t4-g4-octants+universal-a3-16prop`,ordinal:w.ordinal,regionCount:8,memberCount:i,evaluatedSchedules:d.evaluatedSchedules,adoptedSchedules:d.adoptedSchedules,consumedSchedules:d.consumedSchedules,thermalKernelPhysicsConsumerSteps:d.physicsConsumedSteps,liveGpuConsumerActive:!!C,livePhysicsConsumerActive:d.physicsConsumedSteps>0,universalA3Active:!0,universalA3MaterialCount:f.matTable.count,externalSourceFingerprint:w.externalSourceFingerprint});return globalThis.__ulgA3ThermalRegionalClosureStatus=T,globalThis.__ulgA3RegionalClosureStatus=Object.freeze({...globalThis.__ulgA3RegionalClosureStatus??{active:!0},active:!0,thermal:T}),Object.freeze({...S,membersBuffer:d.membersBuffer,radiativeFluxBuffer:C?.radiativeFluxBuffer??d.radiativeFluxBuffer,consumerStatsBuffer:C?.consumerStatsBuffer??d.consumerStatsBuffer,universalPropsBuffer:f.outPropsBuf,universalMetaBuffer:f.outMetaBuf,universalControlBuffer:f.controlBuf,bindings:w,status:T})}const at=`peercompute.ulg.eshkol-law-ir-frontend.v1`,ot=new Set([...r,`set!`,`define-macro`,`call/cc`,`malloc`,`free`,`display`,`read`]),st=new Set([`j`,`j_checked`,`j_raw`,`k0`,`eos_model`,`solid_flag`,`p_old`]);Object.freeze([Object.freeze({id:`tait-eos-cavitation`,name:`Tait Liquid EOS (Zero-Gauge Cavitation)`,summary:`Canonical weakly-compressible liquid EOS with exact physical P >= 0 cavitation floor (γ = 7).`,gamma:7,source:`; Eshkol Law-IR: Canonical Tait EOS + Zero-Gauge Cavitation Floor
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
         (- (pow (/ 1.0 j) gamma) 1.0)))))`})]);function ct(e){let t=[],n=0,r=e.length;for(;n<r;){let i=e[n];if(/\s/.test(i)){n+=1;continue}if(i===`;`){for(;n<r&&e[n]!==`
`;)n+=1;continue}if(i===`(`||i===`)`){t.push(i),n+=1;continue}let a=n;for(;n<r&&!/\s|[();]/.test(e[n]);)n+=1;t.push(e.slice(a,n))}return t}function lt(e){let t=ct(String(e??``));if(t.length===0)throw SyntaxError(`Empty Eshkol Law-IR source`);let n=0;function r(){if(n>=t.length)throw SyntaxError(`Unexpected end of Eshkol expression`);let e=t[n];if(n+=1,e===`(`){let e=[];for(;n<t.length&&t[n]!==`)`;)e.push(r());if(n>=t.length||t[n]!==`)`)throw SyntaxError(`Unclosed "(" in Eshkol expression`);return n+=1,e}if(e===`)`)throw SyntaxError(`Unexpected ")" in Eshkol expression`);if(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(e)){let t=Number(e);if(Number.isFinite(t))return t}return e}let i=r();if(n<t.length)throw SyntaxError(`Unexpected trailing token "${t[n]}" in Eshkol source`);return i}function ut(e,n,r){if(typeof e==`number`)return c(e);if(typeof e==`string`){if(ot.has(e)){let t=Error(`Law-IR rejected forbidden non-GPU symbol "${e}"`);throw t.code=`ERR_LAW_IR_UNSAFE_GPU_OP`,t}if(n.has(e))return n.get(e);if(e===`j`)return t(`j_checked`);if(st.has(e))return t(e);if(r.has(e))return u(e);throw SyntaxError(`Unknown identifier "${e}" in Eshkol Law-IR expression (allowed: j, k0, ${[...r].join(`, `)})`)}if(!Array.isArray(e)||e.length===0)throw SyntaxError(`Empty S-expression "()" is not valid Law-IR`);let i=String(e[0]);if(ot.has(i)){let e=Error(`Law-IR rejected forbidden non-GPU op "${i}"`);throw e.code=`ERR_LAW_IR_UNSAFE_GPU_OP`,e}if(i===`let`){if(!Array.isArray(e[1])||e.length!==3)throw SyntaxError(`(let ((name expr) ...) body) syntax expected`);let t=new Map(n);for(let n of e[1]){if(!Array.isArray(n)||n.length!==2||typeof n[0]!=`string`)throw SyntaxError(`Invalid let binding pair`);t.set(n[0],ut(n[1],t,r))}return ut(e[2],t,r)}let a=e.slice(1).map(e=>ut(e,n,r));if(i===`+`||i===`add`){if(a.length<2)throw SyntaxError(`(+ a b ...) requires at least 2 arguments`);return a.reduce((e,t)=>l(`add`,e,t))}if(i===`*`||i===`mul`){if(a.length<2)throw SyntaxError(`(* a b ...) requires at least 2 arguments`);return a.reduce((e,t)=>l(`mul`,e,t))}if(i===`-`||i===`sub`){if(a.length===1)return o(`neg`,a[0]);if(a.length===2)return l(`sub`,a[0],a[1]);throw SyntaxError(`(- a b) requires 1 or 2 arguments`)}if(i===`/`||i===`div`){if(a.length!==2)throw SyntaxError(`(/ a b) requires 2 arguments`);return l(`div`,a[0],a[1])}if([`pow`,`min`,`max`].includes(i)){if(a.length!==2)throw SyntaxError(`(${i} a b) requires 2 arguments`);return l(i,a[0],a[1])}if([`sqrt`,`exp`,`log`,`sin`,`cos`,`abs`,`neg`].includes(i)){if(a.length!==1)throw SyntaxError(`(${i} x) requires 1 argument`);return o(i,a[0])}if(i===`clamp`){if(a.length!==3)throw SyntaxError(`(clamp x lo hi) requires 3 arguments`);return Object.freeze({op:`clamp`,arg:a[0],lo:a[1],hi:a[2]})}if(i===`select`||i===`if`){if(a.length!==3)throw SyntaxError(`(${i} cond whenTrue whenFalse) requires 3 arguments`);return Object.freeze({op:`select`,cond:a[0],whenTrue:a[1],whenFalse:a[2]})}let s={">":`gt`,"<":`lt`,">=":`ge`,"<=":`le`,"=":`eq`,and:`and`,or:`or`,gt:`gt`,lt:`lt`,ge:`ge`,le:`le`,eq:`eq`};if(s[i]){if(a.length!==2)throw SyntaxError(`(${i} a b) requires 2 arguments`);return l(s[i],a[0],a[1])}throw SyntaxError(`Unsupported Law-IR operator "${i}"`)}function dt(e){return!e||typeof e!=`object`?`0.0`:e.op===`const`?Number.isInteger(e.value)?`${e.value}.0`:String(Number(e.value.toFixed(6))):e.op===`var`?e.name===`j_checked`?`j`:e.name:e.op===`param`?e.name:e.op===`neg`?`(- ${dt(e.arg)})`:[`sqrt`,`exp`,`log`,`sin`,`cos`,`abs`].includes(e.op)?`(${e.op} ${dt(e.arg)})`:e.op===`clamp`?`(clamp ${dt(e.arg)} ${dt(e.lo)} ${dt(e.hi)})`:e.op===`select`?`(select ${dt(e.cond)} ${dt(e.whenTrue)} ${dt(e.whenFalse)})`:`(${{add:`+`,sub:`-`,mul:`*`,div:`/`,gt:`>`,lt:`<`,ge:`>=`,le:`<=`,eq:`=`}[e.op]||e.op} ${dt(e.left)} ${dt(e.right)})`}function ft(e,{workgroupSize:n=64,includeEnvelopeWatch:r=!0}={}){let a=String(e??``).trim();if(!a)throw SyntaxError(`Law-IR source cannot be empty`);if(a.startsWith(`{`)){let e=JSON.parse(a);if(e?.schema!==`peercompute.ulg.law-ir.v1`)throw TypeError(`JSON Law-IR requires schema "${s}"`);let t=A(e,{workgroupSize:n,includeEnvelopeWatch:r,requireExtendedDescriptor:!0});return Object.freeze({schema:at,inputKind:`law-ir-json`,lawId:t.lawId,defaultGamma:7,jMin:Number(e.descriptor?.validityDomain?.jMin)||.25,jMax:Number(e.descriptor?.validityDomain?.jMax)||4,lawIr:e,compiled:t,pressureAst:null,derivativeAst:null,derivativeSexpr:`(symbolic-ad-embedded-in-ir)`})}let o=lt(a),u=`custom-eshkol-eos-law`,d=7,p=.25,m=4,h=o,g=new Set([`gamma`]);if(Array.isArray(o)&&o[0]===`define-law`){if(typeof o[1]!=`string`)throw SyntaxError(`(define-law <id> ...) requires a law identifier`);u=o[1].replace(/[^a-zA-Z0-9_-]/g,`-`),h=null;for(let e=2;e<o.length;e+=1){let t=o[e];if(!(!Array.isArray(t)||t.length<2))if(t[0]===`params`)for(let e of t.slice(1))Array.isArray(e)&&typeof e[0]==`string`?(g.add(e[0]),e[0]===`gamma`&&Number.isFinite(Number(e[1]))&&(d=Number(e[1]))):typeof e==`string`&&g.add(e);else if(t[0]===`domain`)for(let e of t.slice(1))Array.isArray(e)&&e[0]===`j`&&e.length>=3&&(p=Math.max(.05,Number(e[1])||.25),m=Math.max(p+.1,Number(e[2])||4));else t[0]===`expr`&&(h=t[1])}if(h==null)throw SyntaxError(`(define-law ...) is missing an (expr ...) body`)}let _=f(ut(h,new Map,g)),v=f(i(_,`j_checked`)),y=dt(v),b=`eval_${u.replace(/[^a-zA-Z0-9_]/g,`_`)}`,x=Object.freeze({schema:s,id:u,entryPoint:b,params:Object.freeze([`gamma`]),uniformBinding:0,resourceBindingTable:Object.freeze({"mls-mpm-mechanics":1}),receiptBinding:2,descriptor:Object.freeze({id:u,adapterMode:`cell-local`,spatialAuthority:`canonical-ss-epoch`,reads:Object.freeze([`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`mls-mpm-mechanics.restVolumeM3`,jLane:`mls-mpm-mechanics.volumeRatioJ`}),conservedQuantities:Object.freeze([`linear-momentum`]),validityDomain:Object.freeze({jMin:p,jMax:m,cavitationFloorGaugePa:0}),fallbackPolicy:`strict`}),body:Object.freeze([{op:`letRepresentedVolume`,name:`vol`,mode:`fromMechanics`},{op:`let`,name:`j_raw`,expr:{op:`representedVolumeField`,varName:`vol`,prop:`j`}},{op:`let`,name:`eos_model`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`eosModelId`}},{op:`let`,name:`solid_flag`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`solidFlag`}},{op:`let`,name:`k0`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`effectiveBulkModulusPa`}},{op:`let`,name:`p_old`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`resolvedAbsolutePressurePa`}},{op:`let`,name:`is_tait_liquid`,expr:Object.freeze({op:`select`,cond:l(`and`,l(`and`,l(`gt`,t(`eos_model`),c(.5)),l(`lt`,t(`eos_model`),c(1.5))),l(`and`,l(`lt`,t(`solid_flag`),c(.5)),l(`gt`,t(`k0`),c(0)))),whenTrue:c(1),whenFalse:c(0)})},{op:`let`,name:`j_checked`,expr:Object.freeze({op:`select`,cond:l(`gt`,t(`is_tait_liquid`),c(.5)),whenTrue:t(`j_raw`),whenFalse:c(1)})},{op:`envelopeCheck`,expr:t(`j_checked`),min:p,max:m,policy:`strict`},{op:`let`,name:`p_raw`,expr:_},{op:`letDerivative`,name:`dp_dj`,ofVar:`p_raw`,wrtVar:`j_checked`},{op:`let`,name:`p_gauge`,expr:l(`max`,c(0),t(`p_raw`))},{op:`let`,name:`p_abs_out`,expr:l(`add`,t(`p_gauge`),c(101325))},{op:`let`,name:`p_out`,expr:Object.freeze({op:`select`,cond:l(`gt`,t(`is_tait_liquid`),c(.5)),whenTrue:t(`p_abs_out`),whenFalse:t(`p_old`)})},{op:`laneWrite`,resource:`mls-mpm-mechanics`,field:`resolvedAbsolutePressurePa`,expr:t(`p_out`)}])}),S=A(x,{workgroupSize:n,includeEnvelopeWatch:r,requireExtendedDescriptor:!0});return Object.freeze({schema:at,inputKind:`eshkol-sexpr`,lawId:u,defaultGamma:d,jMin:p,jMax:m,lawIr:x,compiled:S,pressureAst:_,derivativeAst:v,derivativeSexpr:y})}const pt=`peercompute.ulg.compiled-law-ir-live-runtime.v1`,mt=`ulg-law-ir-hotswap-v1`,ht=m.length,gt=d(m,`volumeRatioJ`).scalarIndex,_t=d(m,`restVolumeM3`).scalarIndex,vt=d(m,`solidFlag`).scalarIndex,yt=d(m,`effectiveBulkModulusPa`).scalarIndex,bt=d(m,`eosModelId`).scalarIndex,xt=d(m,`resolvedAbsolutePressurePa`).scalarIndex,Y=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),St=Symbol.for(`ulg.compiledLawIrLiveRuntimeByDevice.v1`),Ct=globalThis[St]??=new WeakMap;let wt=null;function Tt(){return wt||=A(n(),{workgroupSize:64,includeEnvelopeWatch:!0,requireExtendedDescriptor:!0}),wt}function Et(e){if(!e||typeof e.createShaderModule!=`function`||typeof e.createBindGroupLayout!=`function`||typeof e.createPipelineLayout!=`function`||typeof e.createComputePipeline!=`function`||typeof e.createBindGroup!=`function`||typeof e.createBuffer!=`function`)return null;let t=W(e),n=Ct.get(t);if(n)return n;let r=Tt(),i=globalThis.GPUShaderStage?.COMPUTE??4,a=e.createShaderModule({label:`ulg-live-law-ir-${r.lawId}`,code:r.wgsl}),o=e.createBindGroupLayout({label:`ulg-live-law-ir-${r.lawId}-bgl`,entries:r.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:i,buffer:{type:e.buffer.type}}))}),s=e.createComputePipeline({label:`ulg-live-law-ir-${r.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:a,entryPoint:r.entryPoint}}),c=e.createBuffer({label:`ulg-live-law-ir-params`,size:32,usage:Y.UNIFORM|Y.COPY_DST}),l=e.createBuffer({label:`ulg-live-law-ir-receipt`,size:32,usage:Y.STORAGE|Y.COPY_SRC|Y.COPY_DST}),u=e.createBuffer({label:`ulg-live-law-ir-receipt-readback`,size:32,usage:Y.MAP_READ|Y.COPY_DST});e.queue.writeBuffer(l,0,new Uint32Array(8));let d={compiled:r,module:a,bindGroupLayout:o,pipeline:s,paramsBuffer:c,receiptBuffer:l,readbackBuffer:u,lastParamsKey:``,dispatchCount:0,receiptCopiedCount:0,lastReceiptWords:null,readbackInFlight:!1,receiptDirtyForReadback:!1,isCustomOverride:!1,overrideGamma:null,hotSwapGeneration:0,sourceText:null,derivativeSexpr:null,lastGateReport:null};return Ct.set(t,d),d}function Dt(e,t,{mechanicsBuffer:n,particleCount:r,generation:i=1,gamma:a=7}={}){let o=Math.trunc(Number(r)||0);if(!t||!n||o<=0||globalThis.__ulgDisableLiveLawIrDispatch===!0)return!1;let s=Et(e);if(!s)return!1;let c=Math.max(1,Math.trunc(Number(i)||1))>>>0,l=s.isCustomOverride&&Number.isFinite(Number(s.overrideGamma))&&Number(s.overrideGamma)>0?Number(s.overrideGamma):Number.isFinite(Number(a))&&Number(a)>0?Number(a):7,u=`${o}:${c}:${l}:${s.hotSwapGeneration}`;if(s.lastParamsKey!==u){let t=new ArrayBuffer(32),n=new Uint32Array(t),r=new Float32Array(t);n[0]=o>>>0,n[1]=c,n[2]=0,n[3]=0,r[4]=l,e.queue.writeBuffer(s.paramsBuffer,0,t),s.lastParamsKey=u}let d=_e(e,{label:`ulg-live-law-ir-bg-g${s.hotSwapGeneration}`,layout:s.bindGroupLayout,entries:[{binding:0,resource:{buffer:s.paramsBuffer}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:s.receiptBuffer}}]});return t.setPipeline(s.pipeline),t.setBindGroup(0,d),t.dispatchWorkgroups(Math.max(1,Math.ceil(o/64))),s.dispatchCount+=1,!0}async function Ot(e,t,{gamma:n=null,dryRunOnly:r=!1}={}){let i=Et(e);if(!i)return Object.freeze({ok:!1,stage:`device`,error:`No compatible WebGPU device available`});let a=null;try{if(a=typeof t==`string`?ft(t):t,!a?.compiled?.wgsl)throw TypeError(`Expected Eshkol S-expression string or compiled frontend object`)}catch(e){return Object.freeze({ok:!1,stage:`compile`,error:e?.message||String(e),code:e?.code||`ERR_LAW_IR_COMPILE`})}let o=a.compiled,s=Number.isFinite(Number(n))&&Number(n)>0?Number(n):Number.isFinite(Number(a.defaultGamma))&&Number(a.defaultGamma)>0?Number(a.defaultGamma):7,c=globalThis.GPUShaderStage?.COMPUTE??4,l=null,u=null,d=null;try{if(l=e.createShaderModule({label:`ulg-live-law-ir-cand-${o.lawId}`,code:o.wgsl}),typeof l.getCompilationInfo==`function`){let e=((await l.getCompilationInfo())?.messages||[]).filter(e=>e.type===`error`);if(e.length>0)return Object.freeze({ok:!1,stage:`wgsl-compile`,error:e.map(e=>`L${e.lineNum}: ${e.message}`).join(`; `),compiled:o})}u=e.createBindGroupLayout({label:`ulg-live-law-ir-cand-${o.lawId}-bgl`,entries:o.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:c,buffer:{type:e.buffer.type}}))}),d=e.createComputePipeline({label:`ulg-live-law-ir-cand-${o.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),compute:{module:l,entryPoint:o.entryPoint}})}catch(e){return Object.freeze({ok:!1,stage:`pipeline`,error:e?.message||String(e),compiled:o})}let f=new Float32Array(16*ht),p=[.82,.88,.94,.98,1,1.05,1.15,1.25,.9,.95,1,1.1,.85,.92,.95,1.02];for(let e=0;e<16;e+=1){let t=e*ht;f[t+gt]=p[e],f[t+_t]=1e-6,f[t+yt]=22e8,e===14?(f[t+vt]=1,f[t+bt]=1,f[t+xt]=123456):e===15?(f[t+vt]=0,f[t+bt]=2,f[t+xt]=101325):(f[t+vt]=0,f[t+bt]=1,f[t+xt]=0)}let m=e.createBuffer({label:`ulg-law-ir-gate-params`,size:32,usage:Y.UNIFORM|Y.COPY_DST}),h=e.createBuffer({label:`ulg-law-ir-gate-mech`,size:f.byteLength,usage:Y.STORAGE|Y.COPY_DST|Y.COPY_SRC}),g=e.createBuffer({label:`ulg-law-ir-gate-mech-read`,size:f.byteLength,usage:Y.MAP_READ|Y.COPY_DST}),_=e.createBuffer({label:`ulg-law-ir-gate-rec`,size:32,usage:Y.STORAGE|Y.COPY_DST|Y.COPY_SRC}),v=e.createBuffer({label:`ulg-law-ir-gate-rec-read`,size:32,usage:Y.MAP_READ|Y.COPY_DST});try{let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([16,1,0,0]),new Float32Array(n,16,1).set([s]),e.queue.writeBuffer(m,0,n),e.queue.writeBuffer(h,0,f),e.queue.writeBuffer(_,0,new Uint32Array(8));let c=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:_}}]}),p=e.createCommandEncoder({label:`ulg-law-ir-gate-run`}),y=p.beginComputePass({label:`ulg-law-ir-gate-pass`});y.setPipeline(d),y.setBindGroup(0,c),y.dispatchWorkgroups(1),y.end(),p.copyBufferToBuffer(h,0,g,0,f.byteLength),p.copyBufferToBuffer(_,0,v,0,32),e.queue.submit([p.finish()]),await Promise.all([g.mapAsync(Y.MAP_READ),v.mapAsync(Y.MAP_READ)]);let b=new Float32Array(g.getMappedRange().slice(0)),x=Array.from(new Uint32Array(v.getMappedRange().slice(0)));g.unmap(),v.unmap();let S=b[0*ht+xt],C=b[4*ht+xt],w=b[7*ht+xt],T=b[14*ht+xt],E=b[15*ht+xt],D=[];(x[4]??0)>0&&D.push(`nonFiniteViolations=${x[4]}`),(x[5]??0)>0&&D.push(`debtCount=${x[5]}`),(!Number.isFinite(S)||!(S>101325))&&D.push(`compressed P_abs(J=0.82) must exceed ambient 101325 Pa (got ${S})`),(!Number.isFinite(w)||w<101324.999)&&D.push(`cavitated P_abs(J=1.25) violated P_abs >= 101325 Pa ambient cavitation floor (got ${w})`),Math.abs(T-123456)>.001&&D.push(`solid row pressure mutated (${T} !== 123456)`),Math.abs(E-101325)>.001&&D.push(`gas row pressure mutated (${E} !== 101325)`);let O=Object.freeze({passed:D.length===0,failures:Object.freeze(D),lawId:o.lawId,wgslFingerprint:o.fingerprint,gamma:s,pCompressedPa:S,pAmbientPa:C,pCavitatedPa:w,solidPreserved:Math.abs(T-123456)<=.001,gasPreserved:Math.abs(E-101325)<=.001,receipt:Object.freeze({hits:x[0]??0,nonFiniteViolations:x[4]??0,debtCount:x[5]??0}),derivativeSexpr:a.derivativeSexpr||null});return O.passed?(r||(i.compiled=o,i.module=l,i.bindGroupLayout=u,i.pipeline=d,i.isCustomOverride=!0,i.overrideGamma=s,i.hotSwapGeneration+=1,i.lastParamsKey=``,i.sourceText=typeof t==`string`?t:null,i.derivativeSexpr=a.derivativeSexpr||null,i.lastGateReport=O,e.queue.writeBuffer(i.receiptBuffer,0,new Uint32Array(8))),Object.freeze({ok:!0,swapped:!r,hotSwapGeneration:i.hotSwapGeneration,gateReport:O,compiled:o})):Object.freeze({ok:!1,stage:`gpu-invariant-gate`,error:`GPU Invariant Gate rejected law: ${D.join(`; `)}`,gateReport:O,compiled:o})}finally{for(let e of[m,h,g,_,v])try{e.destroy()}catch{}}}function kt(e){let t=e?Ct.get(W(e)):null;if(!t)return Object.freeze({ok:!0,reverted:!1});let n=Tt(),r=globalThis.GPUShaderStage?.COMPUTE??4,i=e.createShaderModule({label:`ulg-live-law-ir-${n.lawId}`,code:n.wgsl}),a=e.createBindGroupLayout({label:`ulg-live-law-ir-${n.lawId}-bgl`,entries:n.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:r,buffer:{type:e.buffer.type}}))}),o=e.createComputePipeline({label:`ulg-live-law-ir-${n.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[a]}),compute:{module:i,entryPoint:n.entryPoint}});return t.compiled=n,t.module=i,t.bindGroupLayout=a,t.pipeline=o,t.isCustomOverride=!1,t.overrideGamma=null,t.hotSwapGeneration+=1,t.lastParamsKey=``,t.sourceText=null,t.derivativeSexpr=null,t.lastGateReport=null,e.queue.writeBuffer(t.receiptBuffer,0,new Uint32Array(8)),Object.freeze({ok:!0,reverted:!0,lawId:n.lawId,hotSwapGeneration:t.hotSwapGeneration})}function At(e,t){let n=e?Ct.get(W(e)):null;return!n||!t||n.readbackInFlight?!1:(t.copyBufferToBuffer(n.receiptBuffer,0,n.readbackBuffer,0,32),n.receiptCopiedCount+=1,n.receiptDirtyForReadback=!0,!0)}function jt(e){let t=e?Ct.get(W(e)):null;return Object.freeze(t?{schema:pt,active:t.dispatchCount>0,dispatchedOnGpu:t.dispatchCount>0,liveDispatchCount:t.dispatchCount,lawId:t.compiled.lawId,wgslFingerprint:t.compiled.fingerprint,gpuShaderModuleValidated:!0,isCustomOverride:t.isCustomOverride===!0,overrideGamma:t.overrideGamma,hotSwapGeneration:t.hotSwapGeneration,derivativeSexpr:t.derivativeSexpr,lastGateReport:t.lastGateReport,lastReceiptWords:t.lastReceiptWords}:{schema:pt,active:!1,dispatchedOnGpu:!1,liveDispatchCount:0,lawId:`per-particle-tait-eos-cavitation-ad`,wgslFingerprint:null,gpuShaderModuleValidated:!1,lastReceiptWords:null})}const Mt=new WeakMap,Nt=new WeakMap,Pt=U({producerFamily:`mls-mpm-mechanics-refresh-submitted-work`}),Ft=`full-parity-readback`,It=`no-full-readback`,Lt=new WeakMap;function Rt(e,t,{onLastRelease:n=null}={}){let r=Object.freeze(Object.fromEntries([`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`,`residentProductMass`].map(t=>[t,e[t]??null]))),i=[`productEventBuffer`,`productEventBufferByteLength`,`productEventRowCount`,`productEventStrideFloats`,`productEventStrideBytes`,`reactionPlacementRolledBack`,`reactionPlacementTransactionOutcome`],a=r.residentProductMass,o=a?i.map(e=>[e,a[e]]):[],s=[`result`,`reactionSummary`,`ownsStateBuffer`,`ownsThermoBuffer`,`ownsMechanicsBuffer`,`componentOwnership`,`bufferOwnership`].map(t=>[t,e[t]]),c=[`reactionSummary`,`componentOwnership`,`bufferOwnership`].filter(t=>e[t]&&typeof e[t]==`object`).map(t=>[e[t],Object.entries(e[t])]),l=!0,u=1,d=()=>{if(--u!==0)return;let e=n;n=null,e?.()},f=!1,p=[];for(let[t,n]of[[e,`destroyOutputParticleBuffers`],[e,`destroyOutputParticleBufferComponents`],[r.residentProductMass,`destroyResidentProductMassBuffers`]]){if(typeof t?.[n]!=`function`)continue;let e=t[n],r=function(...t){if(u)throw Error(`Captured post-mechanics output still has an owner read`);return f=!0,e.apply(this,t)};t[n]=r,p.push([t,n,r])}let m=()=>{if(f||Object.entries(r).some(([t,n])=>(e[t]??null)!==n)||o.some(([e,t])=>a[e]!==t)||s.some(([t,n])=>e[t]!==n)||c.some(([e,t])=>Object.keys(e).length!==t.length||t.some(([t,n])=>e[t]!==n))||p.some(([e,t,n])=>e[t]!==n))throw Error(`Captured post-mechanics producer output was changed or retired`);return!0};return Object.freeze({result:e,inputs:Object.freeze({...t}),output:r,validate:m,retain(){if(m(),!l)throw Error(`Captured post-mechanics owner has closed read admission`);u++;let e=!0;return Object.freeze({validate(){if(!e)throw Error(`Captured post-mechanics read was released`);return m()},release(){return e?(e=!1,d(),!0):!1}})},release(){return l?(l=!1,d(),!0):!1}})}const zt=new WeakMap;function Bt(e,t){let n=zt.get(t);if(!n||n.result!==e)throw Error(`Unknown mechanics source capture`);return n.validate(),n}const X={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},Vt={READ:globalThis.GPUMapMode?.READ??1};function Z(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function Ht(e,t){let n=e[t],r=e[t+1],i=e[t+2],a=e[t+3],o=e[t+4],s=e[t+5],c=e[t+6],l=e[t+7],u=e[t+8];return n*(o*u-s*l)-r*(a*u-s*c)+i*(a*l-o*c)}function Ut(e,t){for(let n=0;n<b;n+=1)if(!Number.isFinite(Number(e[t+n])))return!1;return!0}function Wt(e,t,n){let r=Ht(e,t);return Number.isFinite(r)&&Math.abs(r-n)<=Math.max(1e-5,Math.abs(n)*.01)}function Gt(e,t,n=1){let r=Math.cbrt(Math.max(Z(n,1),1e-20));e[t]=r,e[t+1]=0,e[t+2]=0,e[t+3]=0,e[t+4]=r,e[t+5]=0,e[t+6]=0,e[t+7]=0,e[t+8]=r;for(let n=9;n<=17;n+=1)e[t+n]=0;e[t+18]=n}function Kt(e,t,n,r){let i=Math.max(Z(r,0)/Math.max(Z(n,0),1e-20),1e-20),a=Math.cbrt(i);for(let n=0;n<=8;n+=1)e[t+n]*=a;e[t+18]=r}function qt(e,t,n,r){let i=Z(e[t+19],0);if(!(r>0))return!1;if(!(i>0&&Z(e[t+18],0)>0&&Math.round(Z(e[t+21],0))===1&&Math.round(Z(e[t+27],0))===1))return!0;let a=Z(e[t+20],0)>.5,o=Z(n.solidFlag,0)>.5,s=Math.round(Z(e[t+26],0)),c=Math.round(Z(n.eosModelId,0));return a!==o||s!==c?Math.max(i/r,r/i)>=2:!1}function Jt({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n}){if(S(n),v(e,t),e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a packed SPH GPU particle buffer`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a packed MLS-MPM GPU particle buffer`);if(e.particleCount!==t.particleCount)throw RangeError(`SPH and MLS-MPM particle counts must match for mechanics refresh`);if(n?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a mechanics material table`)}function Yt(e,t,n,r=0){let i=Math.max(4,n.byteLength),a=e.createBuffer({label:t,size:i,usage:X.STORAGE|X.COPY_DST|r});return n.byteLength>0&&e.queue.writeBuffer(a,0,n),L(a,e)}function Xt(e,{sphParticleState:t=null,mlsMpmParticleState:n=null,sphParticleUpload:r=null,mlsMpmParticleUpload:i=null}={}){let a=[{buffer:r?.materialPropertyBankWarmInputBuffer||null,rowCount:r?.materialPropertyBankWarmInputRowCount,source:`sph-particle-upload`},{buffer:i?.materialPropertyBankWarmInputBuffer||null,rowCount:i?.materialPropertyBankWarmInputRowCount,source:`mls-mpm-particle-upload`}];for(let e of a){let t=Math.max(0,Math.round(Z(e.rowCount,0)));if(e.buffer&&t>0)return{buffer:e.buffer,rowCount:t,bufferSource:e.source,borrowed:!0,destroy(){}}}let o=[{table:t?.materialPropertyBankWarmInputTable,source:`sph-particle-state`},{table:n?.materialPropertyBankWarmInputTable,source:`mls-mpm-particle-state`}];for(let t of o){let n=t.table?.rows,r=Math.max(0,Math.round(Z(t.table?.rowCount,0)));if(n?.byteLength>0&&r>0){if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice){let i=W(e),a=Mt.get(i);a||(a=new WeakMap,Mt.set(i,a));let o=a.get(n);return o||(o=Yt(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows`,n),a.set(n,o)),{buffer:o,rowCount:r,bufferSource:`${t.source}-cached`,borrowed:!0,destroy(){}}}let i=Yt(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows`,n);return{buffer:i,rowCount:r,bufferSource:t.source,borrowed:!1,destroy(){i.destroy?.()}}}}if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice){let t=W(e),n=Nt.get(t);return n||(n=Yt(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows-empty`,new Float32Array(F.length)),Nt.set(t,n)),{buffer:n,rowCount:0,bufferSource:`empty`,borrowed:!0,destroy(){}}}let s=Yt(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows-empty`,new Float32Array(F.length));return{buffer:s,rowCount:0,bufferSource:`empty`,borrowed:!1,destroy(){s.destroy?.()}}}function Zt(e,t,n,r=0){return L(e.createBuffer({label:t,size:Math.max(4,n),usage:X.STORAGE|r}),e)}function Qt(e,t){if(S(t),!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`uploadMlsMpmMechanicsMaterialPhaseRecords requires a WebGPU-like device`);if(t?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`MLS-MPM mechanics material phase upload requires a mechanics material table`);let n=Yt(e,`ulg-mls-mpm-mechanics-material-phase-records`,t.records),r=t.a4GasResponseTable?.data,i=r instanceof Float32Array&&r.length>0?Yt(e,`ulg-mls-mpm-a4-gas-response-table`,r):null;if(i&&t.a4GasResponseStatus){globalThis.__ulgA4GasResponseStatus=Object.freeze({...t.a4GasResponseStatus,gpuTableUploaded:!0,gpuTableBytes:r.byteLength});try{M(e,{a4GasResponseTable:t.a4GasResponseTable,a4GasResponseByMaterial:t.a4GasResponseByMaterial})}catch{}}let a=!1;return{schema:`peercompute.ulg.mls-mpm-mechanics-material-phase-upload.v0`,status:`webgpu-uploaded`,sourceMaterialTableSchema:t.schema,sourceMaterialTableContentFingerprint:ue(t.records),phaseRecordCount:t.phaseRecordCount,recordsByteLength:t.records.byteLength,recordsBuffer:n,materialPhaseBuffer:n,a4GasResponseTableBuffer:i,a4GasResponseStatus:t.a4GasResponseStatus??null,destroyMechanicsMaterialPhaseUpload(){a||(a=!0,n.destroy?.(),i?.destroy?.(),this.destroyed=!0)},destroyed:!1,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1}}function $t(e){if(e){if(typeof e.destroyMechanicsMaterialPhaseUpload==`function`){e.destroyMechanicsMaterialPhaseUpload();return}e.recordsBuffer?.destroy?.(),e.materialPhaseBuffer?.destroy?.(),e.destroyed=!0}}function en(e,t,n=null){let r=e?.recordsBuffer||e?.materialPhaseBuffer||null,i=R(r),a=!0;try{S(t)}catch{a=!1}let o=ue(t?.records),s={schema:`peercompute.ulg.mls-mpm-mechanics-material-phase-upload-match.v0`,statusUploaded:e?.status===`webgpu-uploaded`,notDestroyed:e?.destroyed!==!0,bufferPresent:!!r,schemaMatch:a&&e?.sourceMaterialTableSchema===t?.schema,fingerprintMatch:e?.sourceMaterialTableContentFingerprint===o,countMatch:e?.phaseRecordCount===t?.phaseRecordCount,byteLengthMatch:e?.recordsByteLength===t?.records?.byteLength,sameDevice:!n||i===n,uploadStatus:e?.status??null,uploadDestroyed:e?.destroyed===!0,uploadSchema:e?.sourceMaterialTableSchema??null,tableSchema:t?.schema??null,uploadFingerprint:e?.sourceMaterialTableContentFingerprint??null,tableFingerprint:o,uploadPhaseRecordCount:e?.phaseRecordCount??null,tablePhaseRecordCount:t?.phaseRecordCount??null,uploadRecordsByteLength:e?.recordsByteLength??null,tableRecordsByteLength:t?.records?.byteLength??null,sourceDeviceId:i?I(i):null,consumerDeviceId:n?I(n):null};return Object.freeze({...s,matches:!!(s.statusUploaded&&s.notDestroyed&&s.bufferPresent&&s.schemaMatch&&s.fingerprintMatch&&s.countMatch&&s.byteLengthMatch&&s.sameDevice)})}function tn(e,t,n=null){return en(e,t,n).matches}function nn({particleCount:e,phaseRecordCount:t,gasConstitutiveOffsetVec4:n=0,materialBankWarmInputRowCount:r=0}){let i=new ArrayBuffer(16),a=new DataView(i);return a.setUint32(0,e,!0),a.setUint32(4,t,!0),a.setUint32(8,Math.max(0,Math.round(Z(r,0))),!0),a.setUint32(12,n,!0),i}function rn(e,{shaderBound:t=!1,shaderBinding:n=null,shaderRowCount:r=0,bufferSource:i=null}={}){let a=e?.materialPropertyBankWarmInputConsumer??{schema:`peercompute.ulg.mls-mpm-mechanics-material-bank-warm-input-consumer.v0`,status:`no-material-bank-warm-input-table`,sourceSchema:null,sourceRowCount:0,matchedMaterialCount:0,consumer:`mls-mpm-mechanics-material-table`,consumedAs:`non-authoritative-warm-input-metadata-before-closure-derived-mechanics-eos-tables`,strictSourceOfTruth:!1,shaderBound:!1,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1},o=Math.max(0,Math.round(Z(r,0))),s=t===!0&&o>0;return{...a,status:s?`mechanics-material-bank-warm-inputs-bound-in-shader`:a.status,consumedAs:s?`non-authoritative-shader-bound-warm-input-metadata-before-closure-derived-mechanics-eos-tables`:a.consumedAs,shaderBound:s,shaderBinding:s?n:null,shaderRowCount:s?o:0,bufferSource:s?i:null}}async function an(e,t,n){let r=e.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-readback`,size:Math.max(4,n),usage:X.MAP_READ|X.COPY_DST}),i=e.createCommandEncoder();i.copyBufferToBuffer(t,0,r,0,n),e.queue.submit([i.finish()]),await r.mapAsync(Vt.READ);let a=r.getMappedRange().slice(0);return r.unmap(),r.destroy?.(),a}function on({backend:e,sphParticleState:t,mlsMpmParticleState:n,mechanicsMaterialTable:r,mechanics:i,mechanicsBuffer:o=null,mechanicsBufferByteLength:s=0,mechanicsMaterialPhaseUpload:c=null,mechanicsMaterialPhaseUploadReused:l=!1,retainedOutputParticleBuffers:u=!1,readbackMode:d=Ft,outputBufferInitializationMode:f=null,destroyOutputParticleBuffers:p=null,mechanicsMaterialBankWarmInputShaderBinding:m=null,authorityValidationStatus:h=`not-observed`,authorityValidationFailureCount:g=null,authorityValidationBuffer:_=null,polytopeAtlasBound:v=!1,polytopeAtlasGeneration:y=0,readbackTelemetry:x=xe({scope:`mls-mpm-mechanics-refresh`,complete:!1,unknownSources:[`unclassified-mechanics-refresh-backend`]})}){let S=rn(r,m||{});return{schema:`peercompute.ulg.mls-mpm-mechanics-refresh.v0`,backend:e,status:`mechanics-constitutive-refresh-executed`,particleCount:t.particleCount,mechanicsMaterialTableSchema:r.schema,phaseRecordCount:r.phaseRecordCount,sourceSchema:n.schema,targetSchema:a,mechanicsStrideFloats:b,mechanics:i,mechanicsBuffer:o,mechanicsBufferByteLength:s,mechanicsMaterialPhaseUploadStatus:c?.status??null,mechanicsMaterialPhaseUploadReused:!!l,mechanicsMaterialPhaseRecordsByteLength:c?.recordsByteLength??r.records.byteLength,mechanicsMaterialBankWarmInputConsumer:S,mechanicsMaterialBankWarmInputRowCount:S.sourceRowCount??r.materialPropertyBankWarmInputRowCount??0,mechanicsMaterialBankWarmInputMatchedMaterialCount:S.matchedMaterialCount??r.materialPropertyBankWarmInputMatchedMaterialCount??0,retainedOutputParticleBuffers:u,readbackMode:d,outputBufferInitializationMode:f,authorityValidationStatus:h,authorityValidationFailureCount:g,authorityValidationBuffer:_,polytopeAtlasBound:!!v,polytopeAtlasGeneration:Number(y)||0,fullReadbackPerformed:d!==It,fullParticleReadbackPerformed:d!==It,fullParticleReadbackFree:d===It,...x,destroyOutputParticleBuffers:p,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1}}function sn({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n,sourceState:r=e?.state,sourceThermo:i=e?.thermo,sourceMechanics:a=t?.mechanics}={}){Jt({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n});let o=r||e.state,s=i||e.thermo,c=a||t.mechanics,l=new Float32Array(c),u=!1;for(let t=0;t<e.particleCount;t+=1){let e=t*y,r=t*w,i=t*b,a=Number(o[e+3]);if(a===0)continue;if(!Number.isFinite(a)||a<0){u=!0;break}let c=Number(s[r]),d=Number(s[r+1]);if(!Number.isFinite(c)||!Number.isFinite(d)){u=!0;break}let f=C(n,c,d,s[r+2]),p=[f.restDensityKgPerM3,f.effectiveBulkModulusPa,f.shearModulusPa,f.lameLambdaPa,f.soundSpeedMPerS,f.eosModelId,f.solidFlag,f.status,f.dynamicViscosityPaS,f.surfaceTensionNPerM],m=Number(s[r+3]);if(f.status!==1||f.soundSpeedMPerS<0||!p.every(Number.isFinite)||!Number.isFinite(m)||!(m>0)||!Ut(l,i)){u=!0;break}let h=a/m,g=Number(l[i+18]),_=Number(l[i+19]),v=g*_,x=g>0&&_>0&&Number.isFinite(v)&&v>0&&Math.round(l[i+21])===1&&Math.round(l[i+27])===1&&Wt(l,i,g);if(!(h>0)||!Number.isFinite(h)||!x){u=!0;break}let S=v/h;if(!(S>0)||!Number.isFinite(S)){u=!0;break}if(qt(l,i,f,h)?Gt(l,i,S):Kt(l,i,g,S),l[i+18]=S,l[i+19]=m>0?h:0,l[i+20]=f.solidFlag,l[i+21]=f.status,l[i+22]=f.effectiveBulkModulusPa,l[i+23]=f.shearModulusPa,l[i+24]=f.lameLambdaPa,l[i+25]=f.soundSpeedMPerS,l[i+26]=f.eosModelId,l[i+27]=f.status,l[i+29]=f.dynamicViscosityPaS,l[i+30]=f.surfaceTensionNPerM,!Ut(l,i)||!Wt(l,i,S)){u=!0;break}}let d=u?new Float32Array(c):l;return on({backend:`cpu-reference`,sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n,mechanics:d,mechanicsBufferByteLength:d.byteLength,retainedOutputParticleBuffers:!1,readbackMode:Ft,authorityValidationStatus:u?`mechanics-refresh-authority-rejected`:`mechanics-refresh-authority-accepted`,authorityValidationFailureCount:+!!u})}function cn(e={}){let t=Lt.get(e)??null,{device:n,sphParticleState:r,mlsMpmParticleState:i,mechanicsMaterialTable:a,mechanicsMaterialPhaseUpload:o=null,sphParticleUpload:s=null,mlsMpmParticleUpload:c=null,sourceStateBuffer:l=null,sourceThermoBuffer:u=null,sourceMechanicsBuffer:d=null,retainOutputParticleBuffers:f=!1,readbackMode:m=Ft}=e;if(Jt({sphParticleState:r,mlsMpmParticleState:i,mechanicsMaterialTable:a}),!n?.createBuffer||!n.queue?.writeBuffer)throw TypeError(`runMlsMpmMechanicsRefreshWebGpu requires a WebGPU-like device`);let _=m===It,v=l||s?.stateBuffer||null,y=u||s?.thermoBuffer||null,x=d||c?.mechanicsBuffer||null,S=v||Yt(n,`ulg-mls-mpm-mechanics-refresh-source-state`,r.state),C=y||Yt(n,`ulg-mls-mpm-mechanics-refresh-source-thermo`,r.thermo),w=x||Yt(n,`ulg-mls-mpm-mechanics-refresh-source-mechanics`,i.mechanics),T=tn(o,a,n)?o:null,E=T?null:Qt(n,a),D=T||E,O=D.recordsBuffer||D.materialPhaseBuffer,k=Xt(n,{sphParticleState:r,mlsMpmParticleState:i,sphParticleUpload:s,mlsMpmParticleUpload:c}),A=m===It&&typeof globalThis.GPUDevice==`function`&&n instanceof globalThis.GPUDevice,te=Math.max(i.mechanics.byteLength,i.particleCount*b*Float32Array.BYTES_PER_ELEMENT),j=X.STORAGE|X.COPY_SRC,M=A?z(L(he(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,label:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:te,usage:j}),n),n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:te,usage:j}):Zt(n,`ulg-mls-mpm-mechanics-refresh-output-mechanics`,te,X.COPY_SRC),N=X.UNIFORM|X.COPY_DST,oe=A?he(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-params`,label:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:N}):n.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:N});n.queue.writeBuffer(oe,0,nn({particleCount:r.particleCount,phaseRecordCount:a.phaseRecordCount,gasConstitutiveOffsetVec4:a.gasConstitutiveOffsetVec4??0,materialBankWarmInputRowCount:k.rowCount}));let se=X.STORAGE|X.COPY_DST|X.COPY_SRC,ce=ae,P=!!A,F=P?z(he(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,label:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:ce,usage:se}),n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:ce,usage:se}):n.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:ce,usage:se});t?.retainAcceptance&&t.retainAcceptanceBuffer(F),n.queue.writeBuffer(F,0,new Uint32Array(10));let le=t?be():g,ue=typeof n?.limits?.maxStorageBuffersPerShaderStage==`number`?n.limits.maxStorageBuffersPerShaderStage:0,I=ie(n),R=t?12:8,de=t?9:8,B=!!(I.active&&I.atlasBuffer&&ue>=de),V=ne(n),U=V.packedTableAndMapBuffer??V.tableBuffer,me=t?B?10:9:B?9:8,W=me+1,ge=7+ +!!t+ +!!B+2,ve=!!(V.active&&U&&V.receiptBuffer&&ue>=ge),ye=t?null:nt(n),Se=!!(ye?.radiativeFluxBuffer&&ye.radiativeFluxBuffer.destroyed!==!0),G=Number.isFinite(Number(a?.ambientPressurePa))&&Number(a.ambientPressurePa)>0?Number(a.ambientPressurePa):101325,Ce=B?`
${h}

@group(0) @binding(${R}) var<storage, read> polytope_atlas: array<f32>;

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
  let p_ref = max(1.0, ${G.toFixed(1)});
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
`:``,K=ve?ee({packedMap:!0,tableBinding:me,receiptBinding:W}):``,we=[],Te=[Ce,K].filter(Boolean);Te.length>0&&we.push({slot:`closure-helpers`,match:`fn material_bank_warm_input_anchor()`,code:`${Te.join(`

`)}\n\nfn material_bank_warm_input_anchor()`}),B&&we.push({slot:`tier1-polytope-rest-density`,match:`  let rest_density = thermo0.w;`,code:`  let rest_density = eval_tier1_polytope_refresh(thermo0.x, thermo0.y, thermo0.z, thermo0.w);`}),ve&&we.push({slot:`triad-a4-mechanics-envelopes`,match:`  out_mechanics[mechanics_base + 5u] = vec4<f32>(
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
  );`});let Ee=`${t?`exact`:`std`}${B?`-poly${R}`:``}${ve?`-triadp${me}`:``}`,De=we.length>0?p({moduleId:`mls-mpm-mechanics-refresh`,variantId:Ee,baseSource:le,slots:we}).code:le,Oe=[...t?[H(8,`read-only-storage`)]:[],...!t&&B?[H(8,`read-only-storage`)]:[],...ve?[H(me,`read-only-storage`),H(W,`storage`)]:[],...t&&B?[H(12,`read-only-storage`)]:[]],ke=B?`-polytope-t1-v2-b${R}`:``,Ae=ve?`-triad-a4-packed-v2-b${me}`:``,je=pe(n,{cacheKey:`ulg-mls-mpm-mechanics-refresh.v5-transactional-main${t?`-exact-quantities-v1`:``}${ke}${Ae}`,label:`ulg-mls-mpm-mechanics-refresh`,code:De,entryPoint:`main`,bindings:[H(0,`read-only-storage`),H(1,`read-only-storage`),H(2,`read-only-storage`),H(3,`read-only-storage`),H(4,`storage`),H(5,`uniform`),H(6,`read-only-storage`),H(7,`storage`),...Oe]}),Me=pe(n,{cacheKey:`ulg-mls-mpm-mechanics-refresh.v5-transactional-commit${t?`-exact-quantities-v1`:``}${ke}${Ae}`,label:`ulg-mls-mpm-mechanics-refresh-commit`,code:De,entryPoint:`commit_or_restore`,bindings:[H(0,`read-only-storage`),H(1,`read-only-storage`),H(2,`read-only-storage`),H(3,`read-only-storage`),H(4,`storage`),H(5,`uniform`),H(6,`read-only-storage`),H(7,`storage`),...Oe]}),Ne=[{binding:0,resource:{buffer:S}},{binding:1,resource:{buffer:C}},{binding:2,resource:{buffer:w}},{binding:3,resource:{buffer:O}},{binding:4,resource:{buffer:M}},{binding:5,resource:{buffer:oe}},{binding:6,resource:{buffer:k.buffer}},{binding:7,resource:{buffer:F}},...t?[{binding:8,resource:{buffer:t.projectionBuffer}}]:[],...!t&&B?[{binding:8,resource:{buffer:I.atlasBuffer}}]:[],...ve?[{binding:me,resource:{buffer:U}},{binding:W,resource:{buffer:V.receiptBuffer}}]:[],...t&&B?[{binding:12,resource:{buffer:I.atlasBuffer}}]:[]],Pe=!!(Se&&B),Fe=Se?pe(n,{cacheKey:Pe?`ulg-mls-mpm-mechanics-universal-a3-overlay.poly.v2`:`ulg-mls-mpm-mechanics-universal-a3-overlay.base.v2`,label:`ulg-mls-mpm-mechanics-universal-a3-overlay`,code:`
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
${Pe?`${h}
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
`,entryPoint:`apply_universal_a3_mechanics_overlay`,bindings:[H(0,`uniform`),H(1,`read-only-storage`),H(2,`read-only-storage`),H(3,`storage`),H(4,`read-only-storage`),H(5,`read-only-storage`),...Pe?[H(6,`read-only-storage`)]:[]]}):null,Ie=Fe?_e(n,{label:`ulg-mls-mpm-mechanics-universal-a3-overlay-bg`,layout:Fe.bindGroupLayout,entries:[{binding:0,resource:{buffer:oe}},{binding:1,resource:{buffer:S}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:M}},{binding:4,resource:{buffer:ye.radiativeFluxBuffer}},{binding:5,resource:{buffer:F}},...Pe?[{binding:6,resource:{buffer:I.atlasBuffer}}]:[]]}):null;t?.bind(F);let Le=_e(n,{label:`ulg-mls-mpm-mechanics-refresh-main`,layout:je.bindGroupLayout,entries:Ne}),Re=_e(n,{label:`ulg-mls-mpm-mechanics-refresh-commit`,layout:Me.bindGroupLayout,entries:Ne}),ze=new Float32Array,Be=new Set,Ve=!1,He=!1,Ue=!1,q=e=>{if(!(!e||Be.has(e))){if(Be.add(e),A){if(e===M){fe(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:te,usage:j});return}if(e===oe){fe(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:N});return}if(P&&e===F){fe(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:ce,usage:se});return}}e.destroy?.()}},We=!!(t?.retainAcceptance||f&&(!_||e.postMechanicsSourceCapture!=null)),Ge=()=>{if(Ue)return;let e=null;for(let t of[v?null:S,y?null:C,x?null:w,oe,We?null:F,f?null:M])try{q(t)}catch(t){e??=t}if(E&&!Ve)try{$t(E),Ve=!0}catch(t){e??=t}if(!He)try{k.destroy?.(),He=!0}catch(t){e??=t}if(e)throw e;t?.cleanupTransient(),Ue=!0},Ke=on({backend:`webgpu`,encodedDispatchCount:t?8:2,sphParticleState:r,mlsMpmParticleState:i,mechanicsMaterialTable:a,mechanics:ze,mechanicsBuffer:M,mechanicsBufferByteLength:i.mechanics.byteLength,mechanicsMaterialPhaseUpload:D,mechanicsMaterialPhaseUploadReused:!!T,retainedOutputParticleBuffers:f,readbackMode:m,outputBufferInitializationMode:`shader-copies-source-mechanics-rows`,mechanicsMaterialBankWarmInputShaderBinding:{shaderBound:k.rowCount>0,shaderBinding:6,shaderRowCount:k.rowCount,bufferSource:k.bufferSource},authorityValidationStatus:`mechanics-refresh-authority-validation-gpu-resident`,authorityValidationBuffer:F,polytopeAtlasBound:B,polytopeAtlasGeneration:I.generation??0,readbackTelemetry:xe(m===It?{scope:`mls-mpm-mechanics-refresh-webgpu`,mapAsyncCount:0,readbackBytes:0}:{scope:`mls-mpm-mechanics-refresh-webgpu`,complete:!1,unknownSources:[`full-readback-pending`]}),destroyOutputParticleBuffers(){q(M),t?.retainAcceptance||q(F),t?.destroyOutput()}});return{schema:`peercompute.ulg.mls-mpm-mechanics-refresh-encoder-stage.v0`,status:`mechanics-refresh-encoder-stage-ready`,backend:`webgpu`,encodedDispatchCount:t?8:2,readbackMode:m,result:Ke,mechanicsBuffer:M,mechanicsBufferByteLength:i.mechanics.byteLength,encode(i){t?.encode(i);let a=i.beginComputePass();a.setPipeline(je.pipeline),a.setBindGroup(0,Le),a.dispatchWorkgroups(Math.ceil(r.particleCount/64)),a.end();let o=i.beginComputePass();o.setPipeline(Me.pipeline),o.setBindGroup(0,Re),o.dispatchWorkgroups(Math.ceil(r.particleCount/64)),Fe&&Ie&&(o.setPipeline(Fe.pipeline),o.setBindGroup(0,Ie),o.dispatchWorkgroups(Math.ceil(r.particleCount/64))),t||Dt(n,o,{mechanicsBuffer:M,particleCount:r.particleCount,generation:Math.max(1,Number(I?.generation??1))}),o.end(),!t&&(e.captureLawIrReceipt===!0||globalThis.__ulgCaptureLawIrReceiptThisStep===!0)&&(globalThis.__ulgCaptureLawIrReceiptThisStep=!1,At(n,i)),B&&I.missReadbackBuffer&&(e.capturePolytopeReceipt===!0||globalThis.__ulgCapturePolytopeReceiptThisStep===!0)&&(globalThis.__ulgCapturePolytopeReceiptThisStep=!1,i.copyBufferToBuffer(F,0,I.missReadbackBuffer,0,ce),re(n)),t?.encode(i,!0)},cleanupSubmittedWork:Ge,releaseAuthorityValidation(){t?.retainAcceptance||q(F)}}}async function ln(e={}){if(e.exactReactionResult==null&&e.exactReactionSourceCapture==null&&e.exactThermalResult==null&&e.exactThermalSourceCapture==null&&e.exactVaporProducerRead==null&&e.exactPhaseResult==null&&e.exactPhaseSourceCapture==null)return un(e);let t={...e},n=await ye(t);Lt.set(t,n);try{return await un(t)}catch(e){let t=n.abandon().then(()=>{n.stage?.cleanupSubmittedWork(),n.stage?.result.destroyOutputParticleBuffers()});throw t.catch(()=>{}),e.exactMechanicsRefreshCleanupCompletion=t,e}finally{Lt.delete(t)}}async function un(e){let t=Lt.get(e)??null,n=e.postMechanicsSourceCapture??null;if(n){if(zt.has(n))throw Error(`Mechanics source capture cannot replay`);if(zt.set(n,null),e.retainOutputParticleBuffers!==!0)throw Error(`Mechanics capture requires retained outputs`)}let r=n?{device:e.device,sphParticleState:e.sphParticleState,mechanicsMaterialTable:e.mechanicsMaterialTable,mlsMpmParticleState:e.mlsMpmParticleState,sourceStateBuffer:e.sourceStateBuffer,sourceThermoBuffer:e.sourceThermoBuffer,sourceMechanicsBuffer:e.sourceMechanicsBuffer}:null,i=cn(e);t&&(t.stage=i);let{device:a,mlsMpmParticleState:o,retainOutputParticleBuffers:s=!1,queueOrderedProducerClaims:c=[]}=e,l=i.readbackMode===It,u=Array.isArray(c)?c:[],d=l&&u.length>0,f=a.createCommandEncoder();i.encode(f);let p=f.finish();t?.markSubmitted();let m=null,h=null;if(d){m=V(Pt,a,{producerOutput:i,cleanup:i.cleanupSubmittedWork});try{h=B(a,[p],{finalConsumerOwner:i,producerClaims:[...u,m]})}catch(e){throw ge(m,a,{producerOutput:i,cleanup:i.cleanupSubmittedWork}),e}}else a.queue.submit([p]);if(!l){let[e,t]=await Promise.all([an(a,i.mechanicsBuffer,o.mechanics.byteLength),an(a,i.result.authorityValidationBuffer,Uint32Array.BYTES_PER_ELEMENT)]);i.result.mechanics=new Float32Array(e);let n=new Uint32Array(t)[0];i.result.authorityValidationFailureCount=n,i.result.authorityValidationStatus=n===0?`mechanics-refresh-authority-accepted`:`mechanics-refresh-authority-rejected`,Object.assign(i.result,xe({scope:`mls-mpm-mechanics-refresh-webgpu`,mapAsyncCount:2,readbackBytes:Math.max(4,o.mechanics.byteLength)+Uint32Array.BYTES_PER_ELEMENT}))}if(l)if(d){Object.defineProperty(i.result,"queueOrderedFinalConsumerCapability",{value:h,enumerable:!1});try{let e=de(a,i.cleanupSubmittedWork,{queueOrderedFinalConsumer:h,producerClaim:m,producerOutput:i,producerFamily:`mls-mpm-mechanics-refresh-submitted-work`});Object.assign(i.result,{submittedWorkCleanupReceipt:e,submittedWorkCleanupStatus:e.status,submittedWorkCleanupHostQueueFenceCount:e.hostQueueFenceCount,submittedWorkCleanupMethod:e.queueCompletionMethod})}catch(e){me(a,i.cleanupSubmittedWork),Se(i.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`mechanics-refresh-submitted-work-cleanup-retry`}),Object.assign(i.result,{submittedWorkCleanupStatus:`queue-ordered-local-cleanup-retry-deferred-after-host-queue-fence`,submittedWorkCleanupError:e instanceof Error?e.message:String(e),submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`})}}else me(a,i.cleanupSubmittedWork),Se(i.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`mechanics-refresh-submitted-work-cleanup`}),Object.assign(i.result,{submittedWorkCleanupStatus:`submitted-work-cleanup-deferred-after-host-queue-fence`,submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`});else i.cleanupSubmittedWork();if(s||(i.result.mechanicsBuffer=null),n){let e=Rt(i.result,r,{onLastRelease:()=>{let e=t?.releaseSource?.();return i.releaseAuthorityValidation?.(),e}});zt.set(n,t?Object.freeze({...e,exactMechanics:Object.freeze({quantityBuffer:t.quantityBuffer,quantityLayout:t.quantityLayout,format:t.format,source:t.source}),sourceCleanupCompletion:t.sourceCleanupCompletion,transferExactQuantities(){e.validate(),t.validateOutput(),t.transferQuantities()},validate(){return e.validate(),t.validateOutput(),!0}}):e)}return i.result}async function dn({preferWebGpu:e=!1,device:t=null,readbackMode:n=Ft,...r}={}){return e&&t?.createBuffer&&t.queue?.writeBuffer?ln({...r,device:t,readbackMode:n}):sn(r)}const Q=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8,INDIRECT:256});function fn(e=[]){let t=new Float32Array(Math.max(1,e.length)*4);return e.forEach((e,n)=>{t.set([Number(e.materialId)||0,Number(e.meltTemperatureK)>0?Number(e.meltTemperatureK):0,Number(e.boilTemperatureK)>0?Number(e.boilTemperatureK):0,0],n*4)}),t}function pn(e,t){return t>0?e>0?Math.min(e,t):t:e}function mn(e,t,n,r,i,a,o,s){let c=o-e;return Math.log(t)+n/i*(c/e)/o+r/i*(Math.log(1+c/e)-c/o)+a*(s-t)/(i*o)-Math.log(s)}function hn(e,{absolutePressureAuthority:t=!1}={}){let n=new Map,r=e=>{let t=n.get(e);return t||(t={materialId:e,meltTemperatureK:0,boilTemperatureK:0,liquidLo:0,liquidHi:0},n.set(e,t)),t},i=e?.segments;if(i instanceof Float32Array)for(let e=0;e+11<i.length;e+=12){let t=i[e],n=Math.round(i[e+1]),a=Math.round(i[e+2]),o=Math.round(i[e+3]),s=i[e+6],c=i[e+7];if(!(t>0))continue;let l=r(t);n===2?a===1&&o===2||a===2&&o===1?l.meltTemperatureK=pn(l.meltTemperatureK,s):(a===2&&o===3||a===1&&o===3)&&(l.boilTemperatureK=pn(l.boilTemperatureK,s)):n>=3&&a===2&&o===2&&c>s&&s>0&&(l.liquidLo=pn(l.liquidLo,s),l.liquidHi=Math.max(l.liquidHi,c))}let a=e?.records;if(a instanceof Float32Array)for(let e=0;e+7<a.length;e+=8){let t=a[e];if(!(t>0))continue;let n=r(t),i=Math.round(a[e+5]),o=a[e+7];i===2&&o>0&&(n.meltTemperatureK=pn(n.meltTemperatureK,o))}let o=e?.explicitVaporizationRecords;if(o instanceof Float32Array)for(let e=0;e+7<o.length;e+=8){let n=o[e],i=o[e+1],a=o[e+2],s=o[e+3],c=o[e+4],l=o[e+5],u=o[e+6],d=o[e+7];if(!(n>0)||!(d>0))continue;let f=r(n);if(t)f.boilTemperatureK=pn(f.boilTemperatureK,f.liquidLo||f.meltTemperatureK||i);else if(f.liquidHi>f.liquidLo&&f.liquidLo>0){let e=f.liquidLo,t=f.liquidHi,n=mn(i,a,s,c,l,u,e,d),r=mn(i,a,s,c,l,u,t,d);if(n>0)f.boilTemperatureK=pn(f.boilTemperatureK,e);else if(r>0){for(let n=0;n<40;n+=1){let n=.5*(e+t);mn(i,a,s,c,l,u,n,d)>0?t=n:e=n}f.boilTemperatureK=pn(f.boilTemperatureK,Math.max(.001,e-.001))}else f.boilTemperatureK=pn(f.boilTemperatureK,Math.max(.001,f.liquidHi-.001))}else f.boilTemperatureK=pn(f.boilTemperatureK,Math.max(.001,i-.001))}return Array.from(n.values(),({materialId:e,meltTemperatureK:t,boilTemperatureK:n})=>({materialId:e,meltTemperatureK:t,boilTemperatureK:n}))}function gn({device:e,particleCount:t,phaseWindows:n=[],epsilonK:r=0,stateStrideVec4s:i=2,thermoStrideVec4s:a=3,frontEnabled:o=!1,frontHeaderWords:s=0,frontRowWords:c=0,frontEpoch:l=4294967295}={}){if(!(t>0)||!(r>=0))throw TypeError(`Phase dormancy needs a positive particleCount and non-negative epsilonK`);let u=n instanceof Float32Array?n:fn(n),d=n instanceof Float32Array?n.length/4:n.length,f=[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`read-only-storage`].map((e,t)=>H(t,e)),p=Object.fromEntries([`reset_counts`,`classify_phase`,`finalize_dispatch`].map(t=>[t,pe(e,{cacheKey:`ulg-phase-dormancy-${t}.v2`,label:`ulg-phase-dormancy-${t}`,code:`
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
`,entryPoint:t,bindings:f})])),m=e.createBuffer({label:`ulg-phase-dormancy-params`,size:48,usage:Q.UNIFORM|Q.COPY_DST}),h=new ArrayBuffer(48),g=new Uint32Array(h),_=new Float32Array(h);g.set([t,d,i,a],0),_.set([r,0,0,0],4),g.set([+!!o,s>>>0,c>>>0,l>>>0],8),e.queue.writeBuffer(m,0,h);let v=e.createBuffer({label:`ulg-phase-dormancy-windows`,size:Math.max(16,u.byteLength),usage:Q.STORAGE|Q.COPY_DST});e.queue.writeBuffer(v,0,u);let y=e.createBuffer({label:`ulg-phase-dormant`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),b=e.createBuffer({label:`ulg-phase-dormancy-counts`,size:32,usage:Q.STORAGE|Q.INDIRECT|Q.COPY_SRC}),x=e.createBuffer({label:`ulg-phase-dormancy-active-indices`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),S=e.createBuffer({label:`ulg-phase-dormancy-uncertainty-placeholder`,size:16,usage:Q.STORAGE}),C=e.createBuffer({label:`ulg-phase-dormancy-front-placeholder`,size:16,usage:Q.STORAGE}),w=null,T=null,E=0,D=0;function O(n,{stateBuffer:r,thermoBuffer:i,uncertaintyBuffer:a=null,uncertaintyWordOffset:o=0,interfaceFrontBuffer:s=null}){let c=+!!a,l=Math.max(0,Math.trunc(Number(o)||0));(c!==E||l!==D)&&(E=c,D=l,_[5]=c,_[6]=l,e.queue.writeBuffer(m,0,h));let u=a??S,d=s??C;(!w||T[0]!==r||T[1]!==i||T[2]!==u||T[3]!==d)&&(w=e.createBindGroup({layout:p.reset_counts.bindGroupLayout,entries:[m,r,i,v,u,y,b,x,d].map((e,t)=>({binding:t,resource:{buffer:e}}))}),T=[r,i,u,d]),n.setBindGroup(0,w),n.setPipeline(p.reset_counts.pipeline),n.dispatchWorkgroups(1),n.setPipeline(p.classify_phase.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(p.finalize_dispatch.pipeline),n.dispatchWorkgroups(1)}return Object.freeze({dormantBuffer:y,countBuffer:b,activeIndicesBuffer:x,indirectDispatchBuffer:b,indirectDispatchOffset:16,encodeIntoPass:O,encode(e,t){let n=e.beginComputePass({label:`ulg-phase-dormancy`});O(n,t),n.end()},destroy(){for(let e of[m,v,y,b,x,S,C])e.destroy()}})}function _n({device:e,particleCount:t,temperatureHeaderWords:n=0,temperatureStrideWords:r=24,temperatureWordOffset:i=0,emissivityWordOffset:a=3,flagOutputWord:o=null,flagRowWordOffset:s=0,flagBitMask:c=2,uncertaintyWordOffset:l=null,epsilonFluxWPerM2:u=0,wallTemperaturesK:d=[0,0,0,0,0,0],ambientTemperatureK:f=0}={}){if(!(t>0)||!(u>=0))throw TypeError(`Derived radiation dormancy needs positive particleCount and non-negative epsilonFluxWPerM2`);let p=[`uniform`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>H(t,e)),m=Object.fromEntries([`reset_envelope`,`reduce_envelope`,`classify_radiation`,`finalize_dispatch`].map(t=>[t,pe(e,{cacheKey:`ulg-derived-radiation-dormancy-${t}.v2`,label:`ulg-derived-radiation-dormancy-${t}`,code:`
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
`,entryPoint:t,bindings:p})])),h=e.createBuffer({label:`ulg-derived-radiation-dormancy-params`,size:80,usage:Q.UNIFORM|Q.COPY_DST}),g=new ArrayBuffer(80),_=new Uint32Array(g),v=new Float32Array(g);_.set([t,n+i,r,a],0),_.set([o==null?0:o+1,c>>>0,l==null?0:l+1,s>>>0],4),v.set([u,Number(f)>0?Number(f):0,5.670374419e-8,0],8),v.set(d.slice(0,4).map(e=>Number(e)>0?Number(e):0),12),v.set([...d.slice(4,6).map(e=>Number(e)>0?Number(e):0),0,0],16),e.queue.writeBuffer(h,0,g);let y=e.createBuffer({label:`ulg-derived-radiation-dormant`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),b=e.createBuffer({label:`ulg-derived-radiation-dormancy-counts`,size:40,usage:Q.STORAGE|Q.INDIRECT|Q.COPY_SRC}),x=e.createBuffer({label:`ulg-derived-radiation-dormancy-active-indices`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),S=new Map;function C(n,{stateBuffer:r,derivedBuffer:i}){let a=S.get(r)?.get(i);a||(a=e.createBindGroup({layout:m.reset_envelope.bindGroupLayout,entries:[h,r,i,y,b,x].map((e,t)=>({binding:t,resource:{buffer:e}}))}),S.size>8&&S.clear(),S.has(r)||S.set(r,new Map),S.get(r).set(i,a)),n.setBindGroup(0,a),n.setPipeline(m.reset_envelope.pipeline),n.dispatchWorkgroups(1),n.setPipeline(m.reduce_envelope.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(m.classify_radiation.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(m.finalize_dispatch.pipeline),n.dispatchWorkgroups(1)}return Object.freeze({dormantBuffer:y,countBuffer:b,activeIndicesBuffer:x,indirectDispatchBuffer:b,indirectDispatchOffset:16,encodeIntoPass:C,encode(e,t){let n=e.beginComputePass({label:`ulg-derived-radiation-dormancy`});C(n,t),n.end()},destroy(){for(let e of[h,y,b,x])e.destroy()}})}const vn=`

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

`;var yn=e({SPH_PHASE_CARRIER_INTERFACE_FRONT_MIN_ROW_WORDS:()=>24,SPH_PHASE_CARRIER_TRANSFER_PARAMS_BYTES:()=>96,SPH_PHASE_COMPONENT_ACTIVATION_EPSILON:()=>0,SPH_PHASE_FRACTION_VALIDATION_EPSILON:()=>Tn,ULG_SPH_PHASE_CARRIER_PLAN_SCHEMA:()=>wn,ULG_SPH_PHASE_CARRIER_TRANSFER_SCHEMA:()=>xn,createSphPhaseCarrierTransferWebGpuEncoderStage:()=>Kn,interfaceFrontDummyBuffer:()=>Fn,packSphPhaseCarrierClosureRows:()=>Mn,packSphPhaseCarrierTransferClosureRows:()=>Nn,resolveSphPhaseCarrierInterfaceFront:()=>In,resolveSphPhaseCarrierTransferSourceCapture:()=>Xn,retainedPhaseCarrierTransferOutputBuffers:()=>Qn,runSphPhaseCarrierTransferWebGpu:()=>Zn,sphPhaseCarrierTransferDeviceRuntimeAllocationOwnership:()=>Wn,sphPhaseCarrierTransferWgsl:()=>zn,validateSphPhaseCarrierPlan:()=>On});const bn=new WeakMap,xn=`peercompute.ulg.sph-phase-carrier-transfer.v2`,Sn=U({producerFamily:`sph-phase-carrier-transfer-submitted-work`}),Cn=U({producerFamily:`sph-phase-carrier-output`}),wn=`peercompute.ulg.sph-phase-carrier-plan.v2`,Tn=1e-7,En=`no-full-readback`,$={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},Dn={READ:globalThis.GPUMapMode?.READ??1};function On(e,t,{allowLawsQuiescentSingleLane:n=!1}={}){let r=Number(t),i=Number.isSafeInteger(r)&&r>0,a=i?r:0,o=Number(e?.lineageCapacity),s=Number(e?.primaryCapacity),c=Number(e?.phaseLaneCount),l=Number(e?.phaseLaneStride),u=Number(e?.companionStart),d=Number(e?.companionCapacity),f=Number(e?.particleCapacity),p=c===4&&l===o&&u===o&&d===o*(c-1)&&o*c===a,m=n===!0&&c===1&&l===o&&u===o&&d===0&&o===a&&e?.phaseCompanionLanesRequired===!1;return e?.schema===`peercompute.ulg.sph-phase-carrier-plan.v2`&&i&&e?.status===`phase-lane-capacity-ready`&&Number.isSafeInteger(o)&&o>0&&Number.isSafeInteger(s)&&s===o&&Number.isSafeInteger(c)&&Number.isSafeInteger(l)&&Number.isSafeInteger(u)&&Number.isSafeInteger(d)&&Number.isSafeInteger(f)&&f===a&&(p||m)?{accepted:!0,status:`phase-carrier-plan-admitted`,lineageCapacity:o,primaryCapacity:s,phaseLaneCount:c,phaseLaneStride:l,companionStart:u,companionCapacity:d,particleCapacity:f}:{accepted:!1,status:`phase-carrier-plan-rejected`,lineageCapacity:0,primaryCapacity:0,phaseLaneCount:0,phaseLaneStride:0,companionStart:0,companionCapacity:0,particleCapacity:a}}function kn({sphParticleState:e,mlsMpmParticleState:t,thermalMaterialTable:n,mechanicsMaterialTable:r,phaseCarrierPlan:i}){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`Phase-carrier transfer requires a packed SPH particle state`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`Phase-carrier transfer requires a packed MLS-MPM particle state`);if(e.particleCount!==t.particleCount)throw RangeError(`Phase-carrier transfer requires matching particle counts`);if(!(n?.segments instanceof Float32Array))throw TypeError(`Phase-carrier transfer requires a packed thermal segment table`);if(!(n?.records instanceof Float32Array))throw TypeError(`Phase-carrier transfer requires packed thermal material records for the pressure carrier law`);if(r?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`Phase-carrier transfer requires a mechanics material table`);let a=On(i||e.phaseCarrierPlan,e.particleCount);if(!a.accepted)throw RangeError(`Phase-carrier transfer rejected an invalid fixed phase-lane plan`);return a}function An(e,t,n,r=0){return L(e.createBuffer({label:t,size:Math.max(4,n),usage:$.STORAGE|r}),e)}function jn(e,t,n,r=0){let i=An(e,t,n.byteLength,$.COPY_DST|r);try{n.byteLength>0&&e.queue.writeBuffer(i,0,n)}catch(e){try{i.destroy?.()}catch{}throw e}return i}function Mn(e,t){let n=S(t),r=e.segments,i=t.records.subarray(0,t.phaseRecordCount*12),a=n>0?t.records.subarray(n*4):new Float32Array,o=e.records,s=new Float32Array(r.length+i.length+o.length+a.length);return s.set(r,0),s.set(i,r.length),s.set(o,r.length+i.length),s.set(a,r.length+i.length+o.length),{values:s,thermalSegmentCount:Math.floor(r.length/12),mechanicsRecordCount:Math.floor(i.length/12),materialRecordCount:Math.floor(o.length/8),thermalOffsetVec4:0,mechanicsOffsetVec4:Math.floor(r.length/4),materialRecordOffsetVec4:Math.floor((r.length+i.length)/4)}}function Nn(e,t){let n=Mn(e,t),r=e.explicitVaporizationRecords instanceof Float32Array?e.explicitVaporizationRecords:new Float32Array;if(r.length%8!=0)throw RangeError(`explicit vaporization records use stride 8`);let i=new Float32Array(n.values.length+r.length);i.set(n.values,0),i.set(r,n.values.length);let a=n.materialRecordOffsetVec4+n.materialRecordCount*2;return{...n,values:i,gasRecordCount:n.values.length/4-a,vaporizationOffsetVec4:n.values.length/4,vaporizationRecordCount:r.length/8}}const Pn=new WeakMap;function Fn(e){let t=Pn.get(e);return t||(t=jn(e,`ulg-sph-phase-carrier-transfer-interface-front-absent`,new Uint32Array(24)),Pn.set(e,t)),t}function In(e,t){let n=e||null,r=Number(n?.epoch),i=Number(n?.headerWords),a=Number(n?.rowWords);return!n?.buffer||R(n.buffer)!==t||!Number.isSafeInteger(r)||r<=0||r>=2**29||!Number.isSafeInteger(i)||i<0||!Number.isSafeInteger(a)||a<24?null:Object.freeze({buffer:n.buffer,epoch:r,headerWords:i,rowWords:a})}function Ln({particleCount:e,plan:t,closure:n,absolutePressureAuthority:r=!1,interfaceFront:i=null}){let a=new ArrayBuffer(96),o=new DataView(a);return o.setUint32(0,e,!0),o.setUint32(4,t.lineageCapacity,!0),o.setUint32(8,t.phaseLaneCount,!0),o.setUint32(12,t.phaseLaneStride,!0),o.setUint32(16,n.thermalSegmentCount,!0),o.setUint32(20,n.mechanicsRecordCount,!0),o.setUint32(24,n.thermalOffsetVec4,!0),o.setUint32(28,n.mechanicsOffsetVec4,!0),o.setUint32(32,254,!0),o.setFloat32(36,Tn,!0),o.setFloat32(40,2e-4,!0),o.setFloat32(44,1e-20,!0),o.setUint32(48,n.materialRecordCount,!0),o.setUint32(52,n.materialRecordOffsetVec4,!0),o.setUint32(56,+(r===!0),!0),o.setFloat32(60,0,!0),o.setUint32(64,+!!i,!0),o.setUint32(68,i?i.epoch:0,!0),o.setUint32(72,i?i.headerWords:0,!0),o.setUint32(76,i?i.rowWords:0,!0),o.setUint32(80,n.gasRecordCount??0,!0),o.setUint32(84,n.vaporizationOffsetVec4??0,!0),o.setUint32(88,n.vaporizationRecordCount??0,!0),a}function Rn(e){return new Uint32Array([1347700273,1,0,0,0,0,0,4294967295,0,0,0,0,0,0,0,0])}const zn=`
${vn}
${_}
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
`,Bn=(()=>{let e=zn.indexOf(`fn skin_front_conversion(source_index: u32) -> FrontConversion {`),t=zn.indexOf(`
fn `,e+10);if(e<0||t<0)throw Error(`Unable to build compact-8 phase carrier transfer WGSL`);return(zn.slice(0,e)+`fn skin_front_conversion(source_index: u32) -> FrontConversion {
  return FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
}`+zn.slice(t)).replace(`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;
`,``)})(),Vn=zn.replace(`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;`,`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;
@group(0) @binding(10) var<storage, read> phase_dormant: array<u32>;`).replace(`fn front_conversion(source_index: u32) -> FrontConversion {
`,`fn front_conversion(source_index: u32) -> FrontConversion {
  if (source_index < arrayLength(&phase_dormant) && phase_dormant[source_index] != 0u) {
    return FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
  }
`),Hn=new WeakMap;function Un({device:e,particleCount:t,thermalMaterialTable:n,absolutePressureAuthority:r,resolvedInterfaceFront:i,epsilonK:a}){let o=W(e),s=Hn.get(o);s||(s=new Map,Hn.set(o,s));let c=hn(n,{absolutePressureAuthority:r}),l=!!i?.buffer,u=l?i.headerWords>>>0:0,d=l?i.rowWords>>>0:0,f=Math.max(Number(a)||0,.001),p=c.map(e=>`${e.materialId}:${e.meltTemperatureK.toFixed(4)}:${e.boilTemperatureK.toFixed(4)}`).join(`,`),m=`${t}|${f}|${+!!l}|${u}|${d}|${p}`,h=s.get(m);if(!h){if(s.size>=16){for(let e of s.values())e.destroy();s.clear()}h=gn({device:o,particleCount:t,phaseWindows:c,epsilonK:f,frontEnabled:l,frontHeaderWords:u,frontRowWords:d,frontEpoch:4294967295}),s.set(m,h)}return h}function Wn(e){if(!e||typeof e!=`object`)throw TypeError(`phase-carrier runtime allocation ownership requires the exact device`);let t=new Set,n=Hn.get(W(e));if(n instanceof Map)for(let e of n.values())for(let n of[e?.dormantBuffer,e?.countBuffer,e?.activeIndicesBuffer,e?.indirectDispatchBuffer])n&&typeof n==`object`&&typeof n.destroy==`function`&&t.add(n);return Object.freeze({schema:`peercompute.ulg.sph-phase-carrier-transfer-runtime-allocation-ownership.v0`,status:`phase-carrier-transfer-runtime-allocation-ownership-complete`,allocationCount:t.size,buffers:Object.freeze([...t])})}async function Gn(e,t,n,r){let i=e.createBuffer({label:r,size:Math.max(4,n),usage:$.MAP_READ|$.COPY_DST}),a=e.createCommandEncoder();a.copyBufferToBuffer(t,0,i,0,n),e.queue.submit([a.finish()]),await i.mapAsync(Dn.READ);let o=i.getMappedRange().slice(0);return i.unmap(),i.destroy?.(),o}function Kn({device:e,sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:r,mechanicsMaterialTable:i,phaseCarrierPlan:a=t?.phaseCarrierPlan,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,absolutePressureAuthority:l=!1,interfacePhaseFront:u=null,phaseDormancy:d=null,retainOutputParticleBuffers:f=!1,readbackMode:p=En}={},m=null){if(m!==Jn&&x({sphParticleState:t,sourceStateBuffer:o,sourceThermoBuffer:s},`Phase-carrier transfer`),!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`Phase-carrier transfer requires a WebGPU-like device`);let h=kn({sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:r,mechanicsMaterialTable:i,phaseCarrierPlan:a});for(let[t,n]of Object.entries({sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c}))if(!n||R(n)!==e)throw TypeError(`Phase-carrier transfer ${t} must belong to the runtime device`);let g=In(u,e),_=Number(e?.limits?.maxStorageBuffersPerShaderStage??0),v=_>0&&_<10&&!g?.buffer,S=!v&&(_===0||_>=10)&&d&&Number.isFinite(Number(d.epsilonK))&&Number(d.epsilonK)>=0?Number(d.epsilonK):null,C=S==null?null:Un({device:e,particleCount:t.particleCount,thermalMaterialTable:r,absolutePressureAuthority:l,resolvedInterfaceFront:g,epsilonK:S}),T=[],E=e=>(e&&T.push(e),e),D=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,O=new WeakMap,k=(t,n,r,i)=>{let a=Math.max(4,r),o=L(he(e,{bucketKey:t,label:n,size:a,usage:i}),e);return O.set(o,{bucketKey:t,size:a,usage:i}),o},ee=!1,{closureBuffer:A,evidenceValues:te,evidenceBuffer:j,stateByteLength:ne,thermoByteLength:re,mechanicsByteLength:ie,outStateBuffer:ae,outThermoBuffer:M,outMechanicsBuffer:N,paramsBuffer:oe,preflightPipeline:se,applyPipeline:ce,preflightBindGroup:P,applyBindGroup:F,workgroups:le}=(()=>{try{let a,u;if(D&&r&&typeof r==`object`&&i&&typeof i==`object`){let t=W(e),n=bn.get(t);n||(n=new WeakMap,bn.set(t,n));let o=n.get(r);o||(o=new WeakMap,n.set(r,o));let s=o.get(i);if(!s){let t=Nn(r,i);s={closure:t,closureBuffer:jn(e,`ulg-sph-phase-carrier-transfer-closure-rows`,t.values)},o.set(i,s)}a=s.closure,u=s.closureBuffer,ee=!0}else a=Nn(r,i),u=E(jn(e,`ulg-sph-phase-carrier-transfer-closure-rows`,a.values));let d=Rn(h.lineageCapacity),f=$.STORAGE|$.COPY_DST|$.COPY_SRC,p=E(D?(()=>{let t=k(`ulg-sph-phase-carrier-transfer-evidence`,`ulg-sph-phase-carrier-transfer-evidence`,d.byteLength,f);return e.queue.writeBuffer(t,0,d),t})():jn(e,`ulg-sph-phase-carrier-transfer-evidence`,d,$.COPY_SRC)),m=t.particleCount*y*Float32Array.BYTES_PER_ELEMENT,_=t.particleCount*w*Float32Array.BYTES_PER_ELEMENT,x=n.particleCount*b*Float32Array.BYTES_PER_ELEMENT,S=$.STORAGE|$.COPY_SRC|$.COPY_DST,T=E(D?k(`ulg-sph-phase-carrier-transfer-state`,`ulg-sph-phase-carrier-transfer-state`,m,S):An(e,`ulg-sph-phase-carrier-transfer-state`,m,$.COPY_SRC)),O=E(D?k(`ulg-sph-phase-carrier-transfer-thermo`,`ulg-sph-phase-carrier-transfer-thermo`,_,S):An(e,`ulg-sph-phase-carrier-transfer-thermo`,_,$.COPY_SRC)),A=E(D?k(`ulg-sph-phase-carrier-transfer-mechanics`,`ulg-sph-phase-carrier-transfer-mechanics`,x,S):An(e,`ulg-sph-phase-carrier-transfer-mechanics`,x,$.COPY_SRC)),te=$.UNIFORM|$.COPY_DST,j=E(D?k(`ulg-sph-phase-carrier-transfer-params`,`ulg-sph-phase-carrier-transfer-params`,96,te):e.createBuffer({label:`ulg-sph-phase-carrier-transfer-params`,size:96,usage:te}));e.queue.writeBuffer(j,0,Ln({particleCount:t.particleCount,plan:h,closure:a,absolutePressureAuthority:l,interfaceFront:g}));let ne=[H(0,`read-only-storage`),H(1,`read-only-storage`),H(2,`read-only-storage`),H(3,`read-only-storage`),H(4,`storage`),H(5,`storage`),H(6,`storage`),H(7,`storage`),H(8,`uniform`),...v?[]:[H(9,`read-only-storage`)],...C?[H(10,`read-only-storage`)]:[]],re=v?Bn:C?Vn:zn,ie=v?`.compact8`:C?`.g4phase1`:``,ae=pe(e,{cacheKey:`ulg-sph-phase-carrier-transfer.v4.preflight${ie}`,label:`ulg-sph-phase-carrier-transfer-preflight`,code:re,entryPoint:`preflight`,bindings:ne}),M=pe(e,{cacheKey:`ulg-sph-phase-carrier-transfer.v4.apply${ie}`,label:`ulg-sph-phase-carrier-transfer-apply`,code:re,entryPoint:`apply_transfer`,bindings:ne}),N=[{binding:0,resource:{buffer:o}},{binding:1,resource:{buffer:s}},{binding:2,resource:{buffer:c}},{binding:3,resource:{buffer:u}},{binding:4,resource:{buffer:T}},{binding:5,resource:{buffer:O}},{binding:6,resource:{buffer:A}},{binding:7,resource:{buffer:p}},{binding:8,resource:{buffer:j}},...v?[]:[{binding:9,resource:{buffer:g?.buffer||Fn(e)}}],...C?[{binding:10,resource:{buffer:C.dormantBuffer}}]:[]],oe=_e(e,{label:`ulg-sph-phase-carrier-preflight`,layout:ae.bindGroupLayout,entries:N}),se=_e(e,{label:`ulg-sph-phase-carrier-apply`,layout:M.bindGroupLayout,entries:N});return{closureBuffer:u,evidenceValues:d,evidenceBuffer:p,stateByteLength:m,thermoByteLength:_,mechanicsByteLength:x,outStateBuffer:T,outThermoBuffer:O,outMechanicsBuffer:A,paramsBuffer:j,preflightPipeline:ae,applyPipeline:M,preflightBindGroup:oe,applyBindGroup:se,workgroups:Math.max(1,Math.ceil(h.lineageCapacity/64))}}catch(e){let t=new Set;for(let e of[...T].reverse())if(!(!e||t.has(e))){try{e.destroy?.()}catch{}t.add(e)}throw e}})(),ue=!1,I=!1,z=!1,B=null,V=null,U=new Set,ye=t=>{if(!t||U.has(t))return;if(ee&&t===A){U.add(t);return}let n=O.get(t);n?fe(e,t,n):t.destroy?.(),U.add(t)},be=Object.freeze({state:ae,thermo:M,mechanics:N}),G={state:!1,thermo:!1,mechanics:!1},Ce=({state:e=!1,thermo:t=!1,mechanics:n=!1}={})=>{let r={state:e,thermo:t,mechanics:n};if(!Object.values(r).some(e=>e===!0))return!1;let i=null;for(let e=0;e<2;e+=1)for(let[e,t]of Object.entries(be))if(!(r[e]!==!0||G[e]))try{if(ye(t),G[e]=!0,V){let t=`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`;V[t]=!1}}catch(e){i??=e}let a=Object.values(G).every(Boolean);if(a&&ye(j),I=a,Object.entries(r).every(([e,t])=>t!==!0||G[e]===!0))return!0;throw i||Error(`Phase-carrier retained output component destruction was incomplete`)},K=()=>I?!0:Ce({state:!0,thermo:!0,mechanics:!0}),we=()=>{if(ue)return;let e=null;for(let t of[A,...f?[]:[j],oe])try{ye(t)}catch(t){e??=t}if(!f)try{K()}catch(t){e??=t}if(e)throw e;ue=!0};return V={schema:xn,status:`phase-carrier-transfer-submitted`,backend:`webgpu`,encodedDispatchCount:2,particleCount:t.particleCount,phaseCarrierPlan:{...a},lineageCapacity:h.lineageCapacity,primaryCapacity:h.primaryCapacity,phaseLaneCount:h.phaseLaneCount,phaseLaneStride:h.phaseLaneStride,companionStart:h.companionStart,lineageCount:h.lineageCapacity,interfacePhaseFrontConsumed:!!g,interfacePhaseFrontEpoch:g?.epoch??0,state:new Float32Array,thermo:new Float32Array,mechanics:new Float32Array,evidence:null,evidenceBuffer:f?j:null,stateBuffer:f?ae:null,thermoBuffer:f?M:null,mechanicsBuffer:f?N:null,ownsStateBuffer:f,ownsThermoBuffer:f,ownsMechanicsBuffer:f,stateBufferByteLength:ne,thermoBufferByteLength:re,mechanicsBufferByteLength:ie,retainedOutputParticleBuffers:f,readbackMode:p,fullReadbackPerformed:p!==En,fullParticleReadbackPerformed:p!==En,fullParticleReadbackFree:p===En,...xe(p===En?{scope:`sph-phase-carrier-transfer-webgpu`,mapAsyncCount:0,readbackBytes:0}:{scope:`sph-phase-carrier-transfer-webgpu`,complete:!1,unknownSources:[`full-readback-pending`]}),failClosedPolicy:`global-layout-copy-through-lineage-local-invalid-copy-through`,conservationPolicy:`mass-momentum-first-moment-total-energy-with-phase-rest-volume-materialization-and-relative-kinetic-thermalization`,destroyOutputParticleBufferComponents:f?Ce:null,destroyOutputParticleBuffers:f?({queueOrderedFinalConsumer:t=null}={})=>{if(I)return!0;if(z)return B??!0;let n=V.queueOrderedCleanupClaim??null;if(t&&n){z=!0;try{let r=de(e,K,{queueOrderedFinalConsumer:t,producerClaim:n,producerOutput:V,producerFamily:`sph-phase-carrier-output`});B=!0,V.outputParticleBufferCleanupReceipt=r,V.outputParticleBufferCleanupStatus=r.status,V.outputParticleBufferQueueCompletionMethod=r.queueCompletionMethod}catch(e){throw e?.code===`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`&&(z=!1),e}return!0}if(n)try{ge(n,e,{producerOutput:V,cleanup:K})}catch{}return z=!0,B=me(e,K),Se(V,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-output-buffer-cleanup`}),V.outputParticleBufferCleanupStatus=`submitted-output-cleanup-deferred-after-host-queue-fence`,V.outputParticleBufferQueueCompletionMethod=`gpu-queue-on-submitted-work-done`,B??!0}:null,phaseDormancy:C?Object.freeze({schema:`ulg.schroeder-phase-dormancy.v1`,epsilonK:S,predicate:`pure-phase-distance-from-transition-and-front`,countBuffer:C.countBuffer,dormantBuffer:C.dormantBuffer,activeIndicesBuffer:C.activeIndicesBuffer,indirectDispatchBuffer:C.indirectDispatchBuffer,indirectDispatchOffset:C.indirectDispatchOffset??16}):null,scientificValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},{schema:`peercompute.ulg.sph-phase-carrier-transfer-encoder-stage.v2`,status:`phase-carrier-transfer-encoder-stage-ready`,encodedDispatchCount:C?5:2,result:V,stateBuffer:ae,thermoBuffer:M,mechanicsBuffer:N,evidenceBuffer:j,stateBufferByteLength:ne,thermoBufferByteLength:re,mechanicsBufferByteLength:ie,evidenceBufferByteLength:te.byteLength,encode(n){if(C){let r=!!(typeof n.copyBufferToBuffer==`function`&&C.indirectDispatchBuffer&&C.lineageActiveIndicesBuffer&&d?.useIndirectDispatch===!0);r&&(n.copyBufferToBuffer(o,0,ae,0,ne),n.copyBufferToBuffer(s,0,M,0,re),n.copyBufferToBuffer(c,0,N,0,ie));let i=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer`});C.encodeIntoPass(i,{stateBuffer:o,thermoBuffer:s,uncertaintyBuffer:d?.uncertaintyBuffer??null,uncertaintyWordOffset:d?.uncertaintyWordOffset??0,interfaceFrontBuffer:g?.buffer??null}),i.setPipeline(se.pipeline),i.setBindGroup(0,P),r&&typeof i.dispatchWorkgroupsIndirect==`function`?i.dispatchWorkgroupsIndirect(C.indirectDispatchBuffer,C.indirectDispatchOffset??16):i.dispatchWorkgroups(le),i.setPipeline(ce.pipeline),i.setBindGroup(0,F),r&&typeof i.dispatchWorkgroupsIndirect==`function`?i.dispatchWorkgroupsIndirect(C.indirectDispatchBuffer,C.indirectDispatchOffset??16):i.dispatchWorkgroups(le),i.end(),ve(n,e,`phase`,C.countBuffer,{epsilon:S});let a=globalThis.__ulgPhaseDormancy??={encodes:0};a.encodes+=1,a.device=e,a.stage=C,a.epsilonK=S,a.particleCount=t.particleCount;return}let r=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer-preflight`});r.setPipeline(se.pipeline),r.setBindGroup(0,P),r.dispatchWorkgroups(le),r.end();let i=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer-apply`});i.setPipeline(ce.pipeline),i.setBindGroup(0,F),i.dispatchWorkgroups(le),i.end()},cleanupSubmittedWork:we,cleanupRetainedOutput:K,cleanupRetainedOutputComponents:Ce}}const qn=new WeakMap,Jn=Object.freeze({});function Yn(e,t,n){let r=t?.thermalSeal;if(!n||!r?.exactEnergy||typeof r.validate!=`function`||!t.sourceRead?.read)throw TypeError(`Ledger phase transfer requires a captured thermal energy record`);if(r.validate(),r.output?.stateBuffer!==e.sourceStateBuffer||r.output?.thermoBuffer!==e.sourceThermoBuffer)throw TypeError(`Ledger phase transfer input differs from its genuine thermal output`);if(t.massRead!=null&&(t.massRead.rowCount!==r.exactEnergy.rowCount||t.massRead.format!==r.exactEnergy.format))throw TypeError(`Ledger phase transfer mass rows differ from its energy record`)}function Xn(e,t){let n=qn.get(t);if(!n||n.result!==e)throw Error(`Unknown phase-transfer source capture`);return n.validate(),n}async function Zn(e={}){let t=e.postMechanicsSourceCapture??null;if(t){if(qn.has(t))throw Error(`Phase-transfer source capture cannot replay`);if(qn.set(t,null),e.retainOutputParticleBuffers!==!0)throw Error(`Phase capture requires retained outputs`)}let n=t?{device:e.device,sphParticleState:e.sphParticleState,thermalMaterialTable:e.thermalMaterialTable,mechanicsMaterialTable:e.mechanicsMaterialTable,mlsMpmParticleState:e.mlsMpmParticleState,sourceStateBuffer:e.sourceStateBuffer,sourceThermoBuffer:e.sourceThermoBuffer,sourceMechanicsBuffer:e.sourceMechanicsBuffer}:null,r=e.exactThermalResult!=null||e.exactReactionResult!=null,i=e.exactLedger??null;if(i){if(r)throw TypeError(`A phase transfer is either exact-rational or ledger, not both`);Yn(e,i,t)}let a=r?await(await import(`./sphRetiredExactStubs-pWDwmcgv.js`).then(e=>e.Q)).prepareSphExactPhaseCarrierStage(e):Kn(e,i?Jn:null),o=null;if(i){let t=e.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan;try{o=(await import(`./ulgMechanicsResidentStage.worker-B1t6Ot1w.js`).then(e=>e.n)).createSphExactPhaseLedgerReconcileStage({device:e.device,lineageCount:Number(t?.lineageCapacity),laneStride:Number(t?.phaseLaneStride),particleCount:e.sphParticleState.particleCount,inputStateBuffer:e.sourceStateBuffer,outStateBuffer:a.stateBuffer,outThermoBuffer:a.thermoBuffer,outMechanicsBuffer:a.mechanicsBuffer,massRead:i.massRead??i.sourceRead.read,energy:i.thermalSeal.exactEnergy})}catch(e){throw a.cleanupSubmittedWork(),a.cleanupRetainedOutput?.(),e}}let{device:s,retainOutputParticleBuffers:c=!1,queueOrderedProducerClaims:l=[]}=e,u=a.result.readbackMode===En,d=Array.isArray(l)?l:[],f=u&&d.length>0,p=null,m=null,h=null,g=null;try{let e=s.createCommandEncoder();a.encode(e),o?.encode(e);let t=e.finish();if(f)try{c&&(h=V(Cn,s,{producerOutput:a.result,cleanup:a.cleanupRetainedOutput}),Object.defineProperty(a.result,"queueOrderedCleanupClaim",{value:h,enumerable:!1})),p=V(Sn,s,{producerOutput:a,cleanup:a.cleanupSubmittedWork}),m=B(s,[t],{finalConsumerOwner:a,producerClaims:[...d,p]})}catch(e){throw p&&ge(p,s,{producerOutput:a,cleanup:a.cleanupSubmittedWork}),h&&ge(h,s,{producerOutput:a.result,cleanup:a.cleanupRetainedOutput}),e}else s.queue.submit([t]);a.markSubmitted?.(),o&&T(i.sourceRead,[a.stateBuffer,a.thermoBuffer],{mechanicsBuffers:[a.mechanicsBuffer]}),g=o?.commit()??null}catch(e){throw g||o?.abandon(),e}if(!u){let[e,t,n,r]=await Promise.all([Gn(s,a.stateBuffer,a.stateBufferByteLength,`ulg-phase-transfer-state-readback`),Gn(s,a.thermoBuffer,a.thermoBufferByteLength,`ulg-phase-transfer-thermo-readback`),Gn(s,a.mechanicsBuffer,a.mechanicsBufferByteLength,`ulg-phase-transfer-mechanics-readback`),Gn(s,a.evidenceBuffer,a.evidenceBufferByteLength,`ulg-phase-transfer-evidence-readback`)]);a.result.state=new Float32Array(e),a.result.thermo=new Float32Array(t),a.result.mechanics=new Float32Array(n),a.result.evidence=new Uint32Array(r),Object.assign(a.result,xe({scope:`sph-phase-carrier-transfer-webgpu`,mapAsyncCount:4,readbackBytes:Math.max(4,a.stateBufferByteLength)+Math.max(4,a.thermoBufferByteLength)+Math.max(4,a.mechanicsBufferByteLength)+Math.max(4,a.evidenceBufferByteLength)})),a.result.invalidLineageCount=a.result.evidence[6],a.result.interfaceFrontConversionCount=a.result.evidence[8],a.result.explicitFusionConversionCount=a.result.evidence[9],a.result.explicitBoilingConversionCount=a.result.evidence[10],a.result.firstInvalidLineage=a.result.evidence[7]===4294967295?null:a.result.evidence[7],a.result.status=a.result.evidence[2]&1?`phase-carrier-transfer-failed-closed`:a.result.evidence[6]>0?`phase-carrier-transfer-complete-with-rejected-lineages`:`phase-carrier-transfer-complete`}if(u)if(f){Object.defineProperty(a.result,"queueOrderedFinalConsumerCapability",{value:m,enumerable:!1});try{let e=de(s,a.cleanupSubmittedWork,{queueOrderedFinalConsumer:m,producerClaim:p,producerOutput:a,producerFamily:`sph-phase-carrier-transfer-submitted-work`});Object.assign(a.result,{submittedWorkCleanupReceipt:e,submittedWorkCleanupStatus:e.status,submittedWorkCleanupHostQueueFenceCount:e.hostQueueFenceCount,submittedWorkCleanupMethod:e.queueCompletionMethod})}catch(e){me(s,a.cleanupSubmittedWork),Se(a.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-submitted-work-cleanup-retry`}),Object.assign(a.result,{submittedWorkCleanupStatus:`queue-ordered-local-cleanup-retry-deferred-after-host-queue-fence`,submittedWorkCleanupError:e instanceof Error?e.message:String(e),submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`})}}else me(s,a.cleanupSubmittedWork),Se(a.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-submitted-work-cleanup`}),Object.assign(a.result,{submittedWorkCleanupStatus:`submitted-work-cleanup-deferred-after-host-queue-fence`,submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`});else a.cleanupSubmittedWork();if(c||(a.result.stateBuffer=null,a.result.thermoBuffer=null,a.result.mechanicsBuffer=null),t){let e=Rt(a.result,n,{onLastRelease:a.exactPhase?()=>{Promise.all([a.releaseSource(),a.releaseInventory(),a.releaseQuantityStorage()]).catch(()=>{})}:g?()=>{o.releaseUnadopted(g).catch(()=>{})}:null});if(qn.set(t,a.exactPhase?Object.freeze({...e,exactPhase:a.exactPhase,validate(){return e.validate(),a.validateOutput(),!0}}):g?Object.freeze({...e,exactLedgerPhase:g,sourceParticleRead:i.sourceRead,phaseValidationBuffer:a.evidenceBuffer,validate(){if(e.validate(),a.result.evidenceBuffer!==a.evidenceBuffer)throw TypeError(`Captured phase validation buffer was replaced`);return!0}}):e),a.exactPhase)try{await a.completeInventory(a.result,t)}catch(n){qn.delete(t),e.release();let r=a.abandon();throw r.catch(()=>{}),n.exactPhaseCleanupCompletion=r,n}}return a.result}function Qn(e){let t=e?.result||e,n=Object.fromEntries([`state`,`thermo`,`mechanics`].map(n=>{let r=t?.[`${n}Buffer`]||e?.[`${n}Buffer`]||null,i=`owns${n[0].toUpperCase()}${n.slice(1)}Buffer`,a=t?.componentOwnership?.[n]??t?.bufferOwnership?.[n];return[i,r?typeof t?.[i]==`boolean`?t[i]:typeof a==`boolean`?a:!(a===`borrowed`||a===`external`):!1]}));return{stateBuffer:t?.stateBuffer||e?.stateBuffer||null,thermoBuffer:t?.thermoBuffer||e?.thermoBuffer||null,mechanicsBuffer:t?.mechanicsBuffer||e?.mechanicsBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||e?.stateBufferByteLength||0,thermoBufferByteLength:t?.thermoBufferByteLength||e?.thermoBufferByteLength||0,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||e?.mechanicsBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||e?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||e?.destroyOutputParticleBufferComponents||null,queueOrderedRetainedOutputFinalConsumerCapability:t?.queueOrderedRetainedOutputFinalConsumerCapability??null,...n}}export{Be as A,kt as C,Ae as D,nt as E,Ie as M,Fe as N,ze as O,jt as S,it as T,dn as _,Zn as a,mt as b,On as c,cn as d,Rt as f,ln as g,Bt as h,Qn as i,Re as j,Pe as k,vn as l,en as m,Mn as n,Wn as o,$t as p,Xn as r,yn as s,Kn as t,_n as u,Qt as v,Ot as w,Dt as x,tn as y};
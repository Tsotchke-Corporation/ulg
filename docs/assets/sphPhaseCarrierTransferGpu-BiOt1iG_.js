import{I as e}from"./peercomputeCore-D4iLzH_C.js";import{t}from"./preload-helper-CwQZjUKM.js";import{$t as n,La as r,Ya as i,_a as a,ba as o,ca as s,da as c,f as l,fa as u,ga as d,ha as f,ia as p,ma as m,oa as h,pa as g}from"./src-oZ0GA3-S.js";import{G as _,kt as v}from"./wgsl-B6YCoM1U.js";import{M as y,Sn as b,Wn as x,ft as S,ht as C,p as w,xn as T,yn as E}from"./sphGpuBuffers-_sy-xHT_.js";import{_ as D,p as O}from"./opticalGpuBuffers-DbzLAjZD.js";import{d as k,f as ee}from"./lawAdapterContract-DPCRz979.js";import{A,I as te,N as ne,P as j,S as M,_ as re,c as ie,f as N,g as ae,j as oe,m as P,y as F,z as I}from"./webgpuComputeLayout-40Q0HyHX.js";import{K as se}from"./canonicalMaterialLookup-DxtrwdeI.js";import{f as ce,h as le,p as L}from"./molecularHartreeFockWebGpu-DHfezlgC.js";import{a as ue,c as de,i as fe,o as R}from"./sphGpuDeviceIdentity-CxQWvfZe.js";import{R as pe,l as me}from"./sphRetiredExactStubs-BQvXWzbB.js";import{n as he,t as ge}from"./sphGpuReadbackTelemetry-Df-9bovo.js";import{o as _e,r as ve,t as ye}from"./foundationPolytopeAtlasGpuBridge-CS4klPnD.js";import{r as z}from"./universalMaterialA3SamplerGpu-CoM4Z06x.js";import{n as be}from"./lawActivationReceiptRing-DsPu4dvG.js";var xe=`peercompute.ulg.regional-closure-sampler-gpu.v1`,B=Object.freeze({EMPTY:0,DIRECT_HETEROGENEOUS:1,FIT_NOW:2,LOOKUP:3,DIRECT_REFUSED:4}),V=Object.freeze({LOOKUP:0,DIRECT:1,DIRECT_DEBT:2}),H=Object.freeze({exactEvaluations:0,lookups:1,fits:2,refusedFits:3,directRegions:4,debt:5,adoptions:6,invalidMembers:7,verifyViolations:8,verifyMaxRelErrorBits:9,verifyMembers:10}),U=96,W=64;function Se({generatorWgsl:e,maxTerms:t,regionCapacity:n}){return`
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
${ee(`rf_table`)}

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

@compute @workgroup_size(${W})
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

@compute @workgroup_size(${W})
fn accumulate_envelope(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let member = members[m];
  let r = bitcast<u32>(member.w);
  if (r >= params.region_count) { atomicAdd(&control[${H.invalidMembers}u], 1u); return; }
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
@compute @workgroup_size(${W})
fn plan_regions(@builtin(global_invocation_id) id: vec3<u32>) {
  let r = id.x;
  if (r >= params.region_count) { return; }
  let s = r * ST;
  region_state[s + 4u] = 0u;
  let count = atomicLoad(&control[ENV_BASE + r * ENV + 6u]);
  if (count == 0u) { region_state[s + 2u] = ${B.EMPTY}u; return; }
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
    region_state[s + 2u] = ${B.DIRECT_HETEROGENEOUS}u;
    atomicAdd(&control[${H.directRegions}u], 1u);
    return;
  }
  if (region_state[s] == 1u) { region_state[s + 2u] = ${B.LOOKUP}u; return; }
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
  region_state[s + 2u] = ${B.FIT_NOW}u;
}

// Async expansion: one pending fit over the union of the accepted box and
// this evaluation's envelope, for a fitted region that took debt.
@compute @workgroup_size(${W})
fn plan_pending(@builtin(global_invocation_id) id: vec3<u32>) {
  let r = id.x;
  if (r >= params.region_count) { return; }
  let s = r * ST;
  region_state[s + 4u] = 0u;
  if (params.policy != 0u || region_state[s + 2u] != ${B.LOOKUP}u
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
    let requested = select(region_state[s + 2u] == ${B.FIT_NOW}u, region_state[s + 4u] == 1u, pending);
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
  for (var idx = lid; idx < terms; idx = idx + ${W}u) {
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
    for (var idx = lid; idx < terms; idx = idx + ${W}u) {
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
    for (var idx = lid; idx < terms; idx = idx + ${W}u) { wg_a[idx] = wg_b[idx]; }
    workgroupBarrier();
  }
  // Held-out points: an interior lattice offset from every node, then the
  // same lattice on each box face.
  let h = params.held_out_per_axis;
  var interior = 1u;
  for (var a = 0u; a < params.axes; a = a + 1u) { interior = interior * h; }
  let total = interior * (1u + 2u * params.axes);
  for (var p = lid; p < total; p = p + ${W}u) {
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
  if (evaluations > 0u) { atomicAdd(&control[${H.exactEvaluations}u], evaluations); }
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
        region_state[s + 2u] = ${B.LOOKUP}u;
      }
      atomicAdd(&control[${H.fits}u], 1u);
    } else {
      atomicAdd(&control[${H.refusedFits}u], 1u);
      if (!pending) {
        region_state[s + 2u] = ${B.DIRECT_REFUSED}u;
        atomicAdd(&control[${H.directRegions}u], 1u);
      }
    }
    region_state[s + 4u] = 0u;
  }
  if (workgroupUniformLoad(&wg_ok) == 1u) {
    let base = a3_coefficient_base() + r * MAX_TERMS;
    for (var idx = lid; idx < terms; idx = idx + ${W}u) {
      if (pending) { pending_table[base + idx] = wg_a[idx]; } else { rf_table[base + idx] = wg_a[idx]; }
    }
  }
}

@compute @workgroup_size(${W})
fn fit_now(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  if (wid.x >= params.region_count) { return; }
  a3_fit_region(wid.x, lid, false);
}

@compute @workgroup_size(${W})
fn fit_pending(@builtin(workgroup_id) wid: vec3<u32>, @builtin(local_invocation_index) lid: u32) {
  if (wid.x >= params.region_count) { return; }
  a3_fit_region(wid.x, lid, true);
}

@compute @workgroup_size(${W})
fn lookup_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let member = members[m];
  let r = bitcast<u32>(member.w);
  if (r >= params.region_count) { values[m] = vec4<f32>(0.0, -1.0, 0.0, 0.0); return; }
  let s = r * ST;
  let action = region_state[s + 2u];
  if (action == ${B.LOOKUP}u) {
    let bound = rf_table[HEADER + r * RECORD + 11u];
    if (a3_regime(member.xyz) == region_state[s + 3u]) {
      let fit = rf_eval(r, member.xyz);
      if (fit.y == 1.0) {
        atomicAdd(&control[${H.lookups}u], 1u);
        values[m] = vec4<f32>(fit.x, ${V.LOOKUP}.0, bound, f32(r));
        return;
      }
    }
    // Never extrapolate: direct work for this member, counted as debt.
    atomicAdd(&control[${H.exactEvaluations}u], 1u);
    atomicAdd(&control[${H.debt}u], 1u);
    atomicAdd(&control[DEBT_BASE + r], 1u);
    values[m] = vec4<f32>(a3_generator(member.xyz), ${V.DIRECT_DEBT}.0, bound, f32(r));
    return;
  }
  atomicAdd(&control[${H.exactEvaluations}u], 1u);
  values[m] = vec4<f32>(a3_generator(member.xyz), ${V.DIRECT}.0, 0.0, f32(r));
}

// Schedule boundary: pending (expanded) fits become the accepted ones.
@compute @workgroup_size(${W})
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
  atomicAdd(&control[${H.adoptions}u], 1u);
}

// GPU self-check: every member's value against a direct evaluation, within
// its bound plus an f32 comparison slack. Fixed-size evidence only.
@compute @workgroup_size(${W})
fn verify_members(@builtin(global_invocation_id) id: vec3<u32>) {
  let m = id.x;
  if (m >= params.member_count) { return; }
  let v = values[m];
  if (v.y < 0.0) { return; }
  let exact = a3_generator(members[m].xyz);
  let rel = abs(v.x - exact) / max(abs(exact), 1.0e-30);
  atomicAdd(&control[${H.verifyMembers}u], 1u);
  if (!a3_finite(rel) || rel > v.z + params.verify_slack) {
    atomicAdd(&control[${H.verifyViolations}u], 1u);
  }
  if (a3_finite(rel)) { atomicMax(&control[${H.verifyMaxRelErrorBits}u], bitcast<u32>(rel)); }
}
`}var Ce=128;function we(e,{generatorWgsl:t,axes:n,regionCapacity:r,memberCapacity:i,degrees:a,tolerances:o,margin:s=.25,policy:c=`async`,relativeTolerance:l=1e-5,heldOutPerAxis:u=3,safetyFactor:d=2,verifySlack:f=24e-8}={}){if(typeof t!=`string`||!/fn a3_generator\b/.test(t)||!/fn a3_regime\b/.test(t))throw TypeError(`generatorWgsl must define a3_generator(x: vec3<f32>) -> f32 and a3_regime(x: vec3<f32>) -> u32`);if(!Number.isInteger(n)||n<1||n>3)throw RangeError(`A3 GPU supports 1-3 axes`);if(!Array.isArray(a)||a.length!==n||!Array.isArray(o)||o.length!==n)throw TypeError(`one degree and one tolerance per axis`);if(c!==`async`&&c!==`strict`)throw TypeError(`unknown policy ${c}`);let p=[0,1,2].map(e=>e<n?a[e]+1:1);if(p.some(e=>!Number.isInteger(e)||e<1||e>32))throw RangeError(`each axis needs 1-32 Chebyshev terms`);let m=p[0]*p[1]*p[2];if(m>256)throw RangeError(`at most 256 terms per region`);if(!Number.isInteger(r)||r<1||r>65535||!Number.isInteger(i)||i<1)throw RangeError(`regionCapacity must be 1-65535 (one fit workgroup each) and memberCapacity positive`);if(!Number.isInteger(u)||u<1)throw RangeError(`heldOutPerAxis must be >= 1`);let h=4+r*272;if(h>=2**24)throw RangeError(`A3 table exceeds exact f32 indexing`);let g=(t,n,r)=>e.createBuffer({label:`ulg-a3-${t}`,size:Math.max(16,n),usage:r}),_=g(`params`,U,72),v=16+r*11,y=g(`control`,v*4,140),b=g(`region-state`,r*8*4,140),x=g(`accepted-table`,h*4,140),S=g(`pending-table`,h*4,136),C=g(`values`,i*16,132),w=g(`fit-box`,r*2*16,Ce),T=new Float32Array([r,4+r*16,0,0]);e.queue.writeBuffer(x,0,T),e.queue.writeBuffer(S,0,T);let E=e.createShaderModule({label:`ulg-a3-regional-closure-sampler`,code:Se({generatorWgsl:t,maxTerms:256,regionCapacity:r})}),D=(e,t=`storage`)=>({binding:e,visibility:4,buffer:{type:t}}),O=e.createBindGroupLayout({label:`ulg-a3-layout`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},D(1,`read-only-storage`),D(2),D(3),D(4),D(5),D(6),D(7)]}),k=e.createPipelineLayout({bindGroupLayouts:[O]}),ee=Object.fromEntries([`clear_envelope`,`accumulate_envelope`,`plan_regions`,`fit_now`,`lookup_members`,`plan_pending`,`fit_pending`,`adopt_pending`,`verify_members`].map(t=>[t,e.createComputePipeline({label:`ulg-a3-${t}`,layout:k,compute:{module:E,entryPoint:t}})])),A=new WeakMap;return Object.freeze({schema:xe,axes:n,n:p,terms:m,maxTerms:256,regionCapacity:r,memberCapacity:i,policy:c,buffers:Object.freeze({params:_,control:y,regionState:b,table:x,pendingTable:S,values:C,fitBox:w}),controlLayout:Object.freeze({countersWord:0,envelopeWord:16,debtWord:16+r*10,words:v}),pipelines:ee,bindGroupFor:t=>{let n=A.get(t);return n||(n=e.createBindGroup({layout:O,entries:[_,t,y,b,x,S,C,w].map((e,t)=>({binding:t,resource:{buffer:e}}))}),A.set(t,n)),n},writeParams({regionCount:t,memberCount:a}){if(!Number.isInteger(t)||t<1||t>r)throw RangeError(`regionCount out of capacity`);if(!Number.isInteger(a)||a<0||a>i)throw RangeError(`memberCount out of capacity`);let m=new ArrayBuffer(U),h=new Uint32Array(m),g=new Float32Array(m);h.set([n,t,a,256,p[0],p[1],p[2],u,c===`async`?0:1]),g[12]=s,g[13]=l,g[14]=d,g[15]=f,o.forEach((e,t)=>{g[16+t]=e}),e.queue.writeBuffer(_,0,m)}})}function G(e,t,n,r,i){i<1||(e.setPipeline(t.pipelines[r]),e.setBindGroup(0,t.bindGroupFor(n)),e.dispatchWorkgroups(i))}function Te(e,t,{membersBuffer:n,regionCount:r,memberCount:i,pass:a=null}){let o=Math.ceil(r/W),s=Math.ceil(i/W),c=a??e.beginComputePass({label:`ulg-a3-evaluate`});G(c,t,n,`clear_envelope`,o),G(c,t,n,`accumulate_envelope`,s),G(c,t,n,`plan_regions`,o),G(c,t,n,`fit_now`,r),G(c,t,n,`lookup_members`,s),t.policy===`async`&&(G(c,t,n,`plan_pending`,o),G(c,t,n,`fit_pending`,r)),a||c.end()}function Ee(e,t,{membersBuffer:n,regionCount:r,pass:i=null}){let a=Math.ceil(r/W);if(a<1)return;let o=i??e.beginComputePass({label:`ulg-a3-adopt_pending`});G(o,t,n,`adopt_pending`,a),i||o.end()}function De(e,t,{membersBuffer:n,memberCount:r}){let i=Math.ceil(r/W);if(i<1)return;let a=e.beginComputePass({label:`ulg-a3-verify_members`});G(a,t,n,`verify_members`,i),a.end()}var Oe=`ulg.regional-closure-worker-lane.v1`,ke=`
fn a3_regime(x: vec3<f32>) -> u32 {
  if (!(x.x > 0.25 && x.x < 4.0)) { return 0xffffffffu; }
  return 1u;
}
fn a3_generator(x: vec3<f32>) -> f32 {
  let r = x.x;
  let r2 = r * r;
  return r2 * r2 * r2 * r;
}
`,Ae=globalThis[Symbol.for(`ulg.regionalClosureWorkerLane.lanes`)]??=new WeakMap;function je(e){let t=Ae.get(e);if(!t||t.closed)throw Error(`A3 regional closure worker lane is closed`);return t}var Me=`regional-closure-generation`;function Ne(t,{name:n=`ulg-regional-closure-lane`,maxGenerations:r=3,generatorWgsl:i=ke,axes:a=1,regionCapacity:o=16,memberCapacity:s=4096,degrees:c=[8],tolerances:l=[1e-4],margin:u=.25,policy:d=`async`,relativeTolerance:f=1e-5,heldOutPerAxis:p=3,safetyFactor:m=2}={}){let h=new e({name:n,maxKeys:Math.max(1,r)}),g=null,_=null;try{g=we(t,{generatorWgsl:i,axes:a,regionCapacity:o,memberCapacity:s,degrees:c,tolerances:l,margin:u,policy:d,relativeTolerance:f,heldOutPerAxis:p,safetyFactor:m});let e=h.reserve({key:Me,consumerId:`generation:0`});if(!e.ok)throw Error(`G5 reservation rejected for initial lane: ${e.reason}`);_=e.token;let n=h.commit(_,{admissionId:`gpu-regional-sampler:0`});if(!n.ok)throw Error(`G5 commit rejected for initial lane: ${n.reason}`);let r=Object.freeze({schema:Oe});return Ae.set(r,{device:t,ledger:h,sampler:g,closed:!1,ordinal:0,adoptedScheduleIds:[],externalSourceFingerprint:null,externalTableBuffer:null}),r}catch(e){if(_&&h.cancel(_),g)for(let e of Object.values(g.buffers))e.destroy();throw h.destroy(),e}}function Pe(e){let t=je(e);return Object.freeze({ordinal:t.ordinal,tableBuffer:t.externalTableBuffer??t.sampler.buffers.table,samplerTableBuffer:t.sampler.buffers.table,controlBuffer:t.sampler.buffers.control,regionStateBuffer:t.sampler.buffers.regionState,valuesBuffer:t.sampler.buffers.values,externalSourceFingerprint:t.externalSourceFingerprint})}function Fe(e,t,{membersBuffer:n,regionCount:r,memberCount:i,pass:a=null}){let o=je(e);o.sampler.writeParams({regionCount:r,memberCount:i}),Te(t,o.sampler,{membersBuffer:n,regionCount:r,memberCount:i,pass:a})}function Ie(e,t,{membersBuffer:n,memberCount:r}){De(t,je(e).sampler,{membersBuffer:n,memberCount:r})}function Le(e,t,{membersBuffer:n,regionCount:r,scheduleId:i=null,pass:a=null}){let o=je(e),s=o.ordinal+1;o.ledger.retire(Me);let c=o.ledger.reserve({key:Me,consumerId:`generation:${s}`});if(!c.ok)throw Error(`G5 reservation rejected on lane adopt: ${c.reason}`);return Ee(t,o.sampler,{membersBuffer:n,regionCount:r,pass:a}),o.ledger.commit(c.token,{admissionId:`gpu-regional-sampler:${s}`}),o.ordinal=s,o.externalSourceFingerprint=null,o.externalTableBuffer&&=(o.externalTableBuffer.destroy(),null),i&&o.adoptedScheduleIds.push(i),Object.freeze({adopted:!0,ordinal:o.ordinal,scheduleId:i,tableBuffer:o.sampler.buffers.table})}function Re(e,t,{scheduleId:n=null,sourceFingerprint:r=`eshkol-external-a4`}={}){let i=je(e),a=t?.data instanceof Float32Array?t:k(Array.isArray(t)?t:[t]),o=i.ordinal+1,s=null;try{s=i.device.createBuffer({label:`ulg-a3-external-response-table-gen-${o}`,size:Math.max(16,a.data.byteLength),usage:136}),i.device.queue.writeBuffer(s,0,a.data)}catch(e){throw s?.destroy?.(),e}let c=i.externalTableBuffer;i.ledger.retire(Me);let l=i.ledger.reserve({key:Me,consumerId:`generation:${o}`});if(!l.ok)throw s.destroy(),Error(`G5 reservation rejected on external table adopt: ${l.reason}`);if(i.ledger.attach(l.token,()=>{i.externalTableBuffer===s&&(i.externalTableBuffer=null),s.destroy()}),i.ledger.commit(l.token,{admissionId:`${r}:${o}`}),i.externalTableBuffer=s,i.externalSourceFingerprint=r,i.ordinal=o,n&&i.adoptedScheduleIds.push(n),c&&c!==s)try{c.destroy()}catch{}return Object.freeze({adopted:!0,ordinal:i.ordinal,scheduleId:n,sourceFingerprint:r,tableBuffer:s,packedFloatCount:a.data.length})}function ze(e){let t=Ae.get(e);if(!(!t||t.closed)){if(t.closed=!0,t.ledger.destroy(),t.externalTableBuffer){try{t.externalTableBuffer.destroy()}catch{}t.externalTableBuffer=null}for(let e of Object.values(t.sampler.buffers))e.destroy()}}var Be=`peercompute.ulg.eshkol-law-ir-frontend.v1`,Ve=new Set([...p,`set!`,`define-macro`,`call/cc`,`malloc`,`free`,`display`,`read`]),He=new Set([`j`,`j_checked`,`j_raw`,`k0`,`eos_model`,`solid_flag`,`p_old`]),Ue=Object.freeze([Object.freeze({id:`tait-eos-cavitation`,name:`Tait Liquid EOS (Zero-Gauge Cavitation)`,summary:`Canonical weakly-compressible liquid EOS with exact physical P >= 0 cavitation floor (γ = 7).`,gamma:7,source:`; Eshkol Law-IR: Canonical Tait EOS + Zero-Gauge Cavitation Floor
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
         (- (pow (/ 1.0 j) gamma) 1.0)))))`})]);function We(e){let t=[],n=0,r=e.length;for(;n<r;){let i=e[n];if(/\s/.test(i)){n+=1;continue}if(i===`;`){for(;n<r&&e[n]!==`
`;)n+=1;continue}if(i===`(`||i===`)`){t.push(i),n+=1;continue}let a=n;for(;n<r&&!/\s|[();]/.test(e[n]);)n+=1;t.push(e.slice(a,n))}return t}function Ge(e){let t=We(String(e??``));if(t.length===0)throw SyntaxError(`Empty Eshkol Law-IR source`);let n=0;function r(){if(n>=t.length)throw SyntaxError(`Unexpected end of Eshkol expression`);let e=t[n];if(n+=1,e===`(`){let e=[];for(;n<t.length&&t[n]!==`)`;)e.push(r());if(n>=t.length||t[n]!==`)`)throw SyntaxError(`Unclosed "(" in Eshkol expression`);return n+=1,e}if(e===`)`)throw SyntaxError(`Unexpected ")" in Eshkol expression`);if(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(e)){let t=Number(e);if(Number.isFinite(t))return t}return e}let i=r();if(n<t.length)throw SyntaxError(`Unexpected trailing token "${t[n]}" in Eshkol source`);return i}function Ke(e,t,n){if(typeof e==`number`)return g(e);if(typeof e==`string`){if(Ve.has(e)){let t=Error(`Law-IR rejected forbidden non-GPU symbol "${e}"`);throw t.code=`ERR_LAW_IR_UNSAFE_GPU_OP`,t}if(t.has(e))return t.get(e);if(e===`j`)return d(`j_checked`);if(He.has(e))return d(e);if(n.has(e))return m(e);throw SyntaxError(`Unknown identifier "${e}" in Eshkol Law-IR expression (allowed: j, k0, ${[...n].join(`, `)})`)}if(!Array.isArray(e)||e.length===0)throw SyntaxError(`Empty S-expression "()" is not valid Law-IR`);let r=String(e[0]);if(Ve.has(r)){let e=Error(`Law-IR rejected forbidden non-GPU op "${r}"`);throw e.code=`ERR_LAW_IR_UNSAFE_GPU_OP`,e}if(r===`let`){if(!Array.isArray(e[1])||e.length!==3)throw SyntaxError(`(let ((name expr) ...) body) syntax expected`);let r=new Map(t);for(let t of e[1]){if(!Array.isArray(t)||t.length!==2||typeof t[0]!=`string`)throw SyntaxError(`Invalid let binding pair`);r.set(t[0],Ke(t[1],r,n))}return Ke(e[2],r,n)}let i=e.slice(1).map(e=>Ke(e,t,n));if(r===`+`||r===`add`){if(i.length<2)throw SyntaxError(`(+ a b ...) requires at least 2 arguments`);return i.reduce((e,t)=>u(`add`,e,t))}if(r===`*`||r===`mul`){if(i.length<2)throw SyntaxError(`(* a b ...) requires at least 2 arguments`);return i.reduce((e,t)=>u(`mul`,e,t))}if(r===`-`||r===`sub`){if(i.length===1)return f(`neg`,i[0]);if(i.length===2)return u(`sub`,i[0],i[1]);throw SyntaxError(`(- a b) requires 1 or 2 arguments`)}if(r===`/`||r===`div`){if(i.length!==2)throw SyntaxError(`(/ a b) requires 2 arguments`);return u(`div`,i[0],i[1])}if([`pow`,`min`,`max`].includes(r)){if(i.length!==2)throw SyntaxError(`(${r} a b) requires 2 arguments`);return u(r,i[0],i[1])}if([`sqrt`,`exp`,`log`,`sin`,`cos`,`abs`,`neg`].includes(r)){if(i.length!==1)throw SyntaxError(`(${r} x) requires 1 argument`);return f(r,i[0])}if(r===`clamp`){if(i.length!==3)throw SyntaxError(`(clamp x lo hi) requires 3 arguments`);return Object.freeze({op:`clamp`,arg:i[0],lo:i[1],hi:i[2]})}if(r===`select`||r===`if`){if(i.length!==3)throw SyntaxError(`(${r} cond whenTrue whenFalse) requires 3 arguments`);return Object.freeze({op:`select`,cond:i[0],whenTrue:i[1],whenFalse:i[2]})}let a={">":`gt`,"<":`lt`,">=":`ge`,"<=":`le`,"=":`eq`,and:`and`,or:`or`,gt:`gt`,lt:`lt`,ge:`ge`,le:`le`,eq:`eq`};if(a[r]){if(i.length!==2)throw SyntaxError(`(${r} a b) requires 2 arguments`);return u(a[r],i[0],i[1])}throw SyntaxError(`Unsupported Law-IR operator "${r}"`)}function K(e){return!e||typeof e!=`object`?`0.0`:e.op===`const`?Number.isInteger(e.value)?`${e.value}.0`:String(Number(e.value.toFixed(6))):e.op===`var`?e.name===`j_checked`?`j`:e.name:e.op===`param`?e.name:e.op===`neg`?`(- ${K(e.arg)})`:[`sqrt`,`exp`,`log`,`sin`,`cos`,`abs`].includes(e.op)?`(${e.op} ${K(e.arg)})`:e.op===`clamp`?`(clamp ${K(e.arg)} ${K(e.lo)} ${K(e.hi)})`:e.op===`select`?`(select ${K(e.cond)} ${K(e.whenTrue)} ${K(e.whenFalse)})`:`(${{add:`+`,sub:`-`,mul:`*`,div:`/`,gt:`>`,lt:`<`,ge:`>=`,le:`<=`,eq:`=`}[e.op]||e.op} ${K(e.left)} ${K(e.right)})`}function q(e,t={}){if(!e||typeof e!=`object`)return 0;switch(e.op){case`const`:return Number(e.value);case`var`:return Number(t[e.name]??(e.name===`j_checked`?t.j:0));case`param`:return Number(t[e.name]??t.gamma??7);case`neg`:return-q(e.arg,t);case`sqrt`:return Math.sqrt(Math.max(0,q(e.arg,t)));case`exp`:return Math.exp(q(e.arg,t));case`log`:return Math.log(Math.max(1e-12,q(e.arg,t)));case`sin`:return Math.sin(q(e.arg,t));case`cos`:return Math.cos(q(e.arg,t));case`abs`:return Math.abs(q(e.arg,t));case`add`:return q(e.left,t)+q(e.right,t);case`sub`:return q(e.left,t)-q(e.right,t);case`mul`:return q(e.left,t)*q(e.right,t);case`div`:return q(e.left,t)/q(e.right,t);case`pow`:return q(e.left,t)**+q(e.right,t);case`min`:return Math.min(q(e.left,t),q(e.right,t));case`max`:return Math.max(q(e.left,t),q(e.right,t));case`clamp`:{let n=q(e.arg,t);return Math.max(q(e.lo,t),Math.min(q(e.hi,t),n))}case`gt`:return+(q(e.left,t)>q(e.right,t));case`lt`:return+(q(e.left,t)<q(e.right,t));case`ge`:return+(q(e.left,t)>=q(e.right,t));case`le`:return+(q(e.left,t)<=q(e.right,t));case`eq`:return+(q(e.left,t)===q(e.right,t));case`select`:return q(e.cond,t)>.5?q(e.whenTrue,t):q(e.whenFalse,t);default:return 0}}function qe(e,{workgroupSize:t=64,includeEnvelopeWatch:n=!0}={}){let r=String(e??``).trim();if(!r)throw SyntaxError(`Law-IR source cannot be empty`);if(r.startsWith(`{`)){let e=JSON.parse(r);if(e?.schema!==`peercompute.ulg.law-ir.v1`)throw TypeError(`JSON Law-IR requires schema "${h}"`);let i=se(e,{workgroupSize:t,includeEnvelopeWatch:n,requireExtendedDescriptor:!0});return Object.freeze({schema:Be,inputKind:`law-ir-json`,lawId:i.lawId,defaultGamma:7,jMin:Number(e.descriptor?.validityDomain?.jMin)||.25,jMax:Number(e.descriptor?.validityDomain?.jMax)||4,lawIr:e,compiled:i,pressureAst:null,derivativeAst:null,derivativeSexpr:`(symbolic-ad-embedded-in-ir)`})}let i=Ge(r),o=`custom-eshkol-eos-law`,s=7,l=.25,f=4,p=i,m=new Set([`gamma`]);if(Array.isArray(i)&&i[0]===`define-law`){if(typeof i[1]!=`string`)throw SyntaxError(`(define-law <id> ...) requires a law identifier`);o=i[1].replace(/[^a-zA-Z0-9_-]/g,`-`),p=null;for(let e=2;e<i.length;e+=1){let t=i[e];if(!(!Array.isArray(t)||t.length<2))if(t[0]===`params`)for(let e of t.slice(1))Array.isArray(e)&&typeof e[0]==`string`?(m.add(e[0]),e[0]===`gamma`&&Number.isFinite(Number(e[1]))&&(s=Number(e[1]))):typeof e==`string`&&m.add(e);else if(t[0]===`domain`)for(let e of t.slice(1))Array.isArray(e)&&e[0]===`j`&&e.length>=3&&(l=Math.max(.05,Number(e[1])||.25),f=Math.max(l+.1,Number(e[2])||4));else t[0]===`expr`&&(p=t[1])}if(p==null)throw SyntaxError(`(define-law ...) is missing an (expr ...) body`)}let _=a(Ke(p,new Map,m)),v=a(c(_,`j_checked`)),y=K(v),b=`eval_${o.replace(/[^a-zA-Z0-9_]/g,`_`)}`,x=Object.freeze({schema:h,id:o,entryPoint:b,params:Object.freeze([`gamma`]),uniformBinding:0,resourceBindingTable:Object.freeze({"mls-mpm-mechanics":1}),receiptBinding:2,descriptor:Object.freeze({id:o,adapterMode:`cell-local`,spatialAuthority:`canonical-ss-epoch`,reads:Object.freeze([`mls-mpm-mechanics`]),writes:Object.freeze([`mls-mpm-mechanics`]),accumulates:Object.freeze([]),pairedVolumeState:Object.freeze({v0Lane:`mls-mpm-mechanics.restVolumeM3`,jLane:`mls-mpm-mechanics.volumeRatioJ`}),conservedQuantities:Object.freeze([`linear-momentum`]),validityDomain:Object.freeze({jMin:l,jMax:f,cavitationFloorGaugePa:0}),fallbackPolicy:`strict`}),body:Object.freeze([{op:`letRepresentedVolume`,name:`vol`,mode:`fromMechanics`},{op:`let`,name:`j_raw`,expr:{op:`representedVolumeField`,varName:`vol`,prop:`j`}},{op:`let`,name:`eos_model`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`eosModelId`}},{op:`let`,name:`solid_flag`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`solidFlag`}},{op:`let`,name:`k0`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`effectiveBulkModulusPa`}},{op:`let`,name:`p_old`,expr:{op:`laneRead`,resource:`mls-mpm-mechanics`,field:`resolvedAbsolutePressurePa`}},{op:`let`,name:`is_tait_liquid`,expr:Object.freeze({op:`select`,cond:u(`and`,u(`and`,u(`gt`,d(`eos_model`),g(.5)),u(`lt`,d(`eos_model`),g(1.5))),u(`and`,u(`lt`,d(`solid_flag`),g(.5)),u(`gt`,d(`k0`),g(0)))),whenTrue:g(1),whenFalse:g(0)})},{op:`let`,name:`j_checked`,expr:Object.freeze({op:`select`,cond:u(`gt`,d(`is_tait_liquid`),g(.5)),whenTrue:d(`j_raw`),whenFalse:g(1)})},{op:`envelopeCheck`,expr:d(`j_checked`),min:l,max:f,policy:`strict`},{op:`let`,name:`p_raw`,expr:_},{op:`letDerivative`,name:`dp_dj`,ofVar:`p_raw`,wrtVar:`j_checked`},{op:`let`,name:`p_gauge`,expr:u(`max`,g(0),d(`p_raw`))},{op:`let`,name:`p_abs_out`,expr:u(`add`,d(`p_gauge`),g(101325))},{op:`let`,name:`p_out`,expr:Object.freeze({op:`select`,cond:u(`gt`,d(`is_tait_liquid`),g(.5)),whenTrue:d(`p_abs_out`),whenFalse:d(`p_old`)})},{op:`laneWrite`,resource:`mls-mpm-mechanics`,field:`resolvedAbsolutePressurePa`,expr:d(`p_out`)}])}),S=se(x,{workgroupSize:t,includeEnvelopeWatch:n,requireExtendedDescriptor:!0});return Object.freeze({schema:Be,inputKind:`eshkol-sexpr`,lawId:o,defaultGamma:s,jMin:l,jMax:f,lawIr:x,compiled:S,pressureAst:_,derivativeAst:v,derivativeSexpr:y})}function Je(e,{k0Pa:t=22e8,gamma:n=null,samples:r=49}={}){let i=n!=null&&Number.isFinite(Number(n))?Number(n):e?.defaultGamma??7,a=[];for(let n=0;n<r;n+=1){let o=.72+n/Math.max(1,r-1)*.56,s={j:o,j_checked:o,k0:t,gamma:i},c=e?.pressureAst?q(e.pressureAst,s):0,l=Math.max(0,Number.isFinite(c)?c:0),u=e?.derivativeAst?q(e.derivativeAst,s):0;a.push({j:Number(o.toFixed(4)),pGaugePa:l,dpDjPa:Number.isFinite(u)?u:0})}return a}var Ye=`peercompute.ulg.compiled-law-ir-live-runtime.v1`,Xe=`ulg-law-ir-hotswap-v1`,Ze=l.length,Qe=r(l,`volumeRatioJ`).scalarIndex,$e=r(l,`restVolumeM3`).scalarIndex,et=r(l,`solidFlag`).scalarIndex,tt=r(l,`effectiveBulkModulusPa`).scalarIndex,nt=r(l,`eosModelId`).scalarIndex,rt=r(l,`resolvedAbsolutePressurePa`).scalarIndex,J=Object.freeze({MAP_READ:1,COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128}),it=4,at=Symbol.for(`ulg.compiledLawIrLiveRuntimeByDevice.v1`),ot=globalThis[at]??=new WeakMap,st=null;function ct(){return st||=se(s(),{workgroupSize:64,includeEnvelopeWatch:!0,requireExtendedDescriptor:!0}),st}function lt(e){if(!e||typeof e.createShaderModule!=`function`||typeof e.createBindGroupLayout!=`function`||typeof e.createPipelineLayout!=`function`||typeof e.createComputePipeline!=`function`||typeof e.createBindGroup!=`function`||typeof e.createBuffer!=`function`)return null;let t=I(e),n=ot.get(t);if(n)return n;let r=ct(),i=globalThis.GPUShaderStage?.COMPUTE??it,a=e.createShaderModule({label:`ulg-live-law-ir-${r.lawId}`,code:r.wgsl}),o=e.createBindGroupLayout({label:`ulg-live-law-ir-${r.lawId}-bgl`,entries:r.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:i,buffer:{type:e.buffer.type}}))}),s=e.createComputePipeline({label:`ulg-live-law-ir-${r.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[o]}),compute:{module:a,entryPoint:r.entryPoint}}),c=e.createBuffer({label:`ulg-live-law-ir-params`,size:32,usage:J.UNIFORM|J.COPY_DST}),l=e.createBuffer({label:`ulg-live-law-ir-receipt`,size:32,usage:J.STORAGE|J.COPY_SRC|J.COPY_DST}),u=e.createBuffer({label:`ulg-live-law-ir-receipt-readback`,size:32,usage:J.MAP_READ|J.COPY_DST});e.queue.writeBuffer(l,0,new Uint32Array(8));let d={compiled:r,module:a,bindGroupLayout:o,pipeline:s,paramsBuffer:c,receiptBuffer:l,readbackBuffer:u,lastParamsKey:``,dispatchCount:0,receiptCopiedCount:0,lastReceiptWords:null,readbackInFlight:!1,receiptDirtyForReadback:!1,isCustomOverride:!1,overrideGamma:null,hotSwapGeneration:0,sourceText:null,derivativeSexpr:null,lastGateReport:null};return ot.set(t,d),d}function ut(e,t,{mechanicsBuffer:n,particleCount:r,generation:i=1,gamma:a=7}={}){let o=Math.trunc(Number(r)||0);if(!t||!n||o<=0||globalThis.__ulgDisableLiveLawIrDispatch===!0)return!1;let s=lt(e);if(!s)return!1;let c=Math.max(1,Math.trunc(Number(i)||1))>>>0,l=s.isCustomOverride&&Number.isFinite(Number(s.overrideGamma))&&Number(s.overrideGamma)>0?Number(s.overrideGamma):Number.isFinite(Number(a))&&Number(a)>0?Number(a):7,u=`${o}:${c}:${l}:${s.hotSwapGeneration}`;if(s.lastParamsKey!==u){let t=new ArrayBuffer(32),n=new Uint32Array(t),r=new Float32Array(t);n[0]=o>>>0,n[1]=c,n[2]=0,n[3]=0,r[4]=l,e.queue.writeBuffer(s.paramsBuffer,0,t),s.lastParamsKey=u}let d=ae(e,{label:`ulg-live-law-ir-bg-g${s.hotSwapGeneration}`,layout:s.bindGroupLayout,entries:[{binding:0,resource:{buffer:s.paramsBuffer}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:s.receiptBuffer}}]});return t.setPipeline(s.pipeline),t.setBindGroup(0,d),t.dispatchWorkgroups(Math.max(1,Math.ceil(o/64))),s.dispatchCount+=1,!0}async function dt(e,t,{gamma:n=null,dryRunOnly:r=!1}={}){let i=lt(e);if(!i)return Object.freeze({ok:!1,stage:`device`,error:`No compatible WebGPU device available`});let a=null;try{if(a=typeof t==`string`?qe(t):t,!a?.compiled?.wgsl)throw TypeError(`Expected Eshkol S-expression string or compiled frontend object`)}catch(e){return Object.freeze({ok:!1,stage:`compile`,error:e?.message||String(e),code:e?.code||`ERR_LAW_IR_COMPILE`})}let o=a.compiled,s=Number.isFinite(Number(n))&&Number(n)>0?Number(n):Number.isFinite(Number(a.defaultGamma))&&Number(a.defaultGamma)>0?Number(a.defaultGamma):7,c=globalThis.GPUShaderStage?.COMPUTE??it,l=null,u=null,d=null;try{if(l=e.createShaderModule({label:`ulg-live-law-ir-cand-${o.lawId}`,code:o.wgsl}),typeof l.getCompilationInfo==`function`){let e=((await l.getCompilationInfo())?.messages||[]).filter(e=>e.type===`error`);if(e.length>0)return Object.freeze({ok:!1,stage:`wgsl-compile`,error:e.map(e=>`L${e.lineNum}: ${e.message}`).join(`; `),compiled:o})}u=e.createBindGroupLayout({label:`ulg-live-law-ir-cand-${o.lawId}-bgl`,entries:o.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:c,buffer:{type:e.buffer.type}}))}),d=e.createComputePipeline({label:`ulg-live-law-ir-cand-${o.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),compute:{module:l,entryPoint:o.entryPoint}})}catch(e){return Object.freeze({ok:!1,stage:`pipeline`,error:e?.message||String(e),compiled:o})}let f=new Float32Array(16*Ze),p=[.82,.88,.94,.98,1,1.05,1.15,1.25,.9,.95,1,1.1,.85,.92,.95,1.02];for(let e=0;e<16;e+=1){let t=e*Ze;f[t+Qe]=p[e],f[t+$e]=1e-6,f[t+tt]=22e8,e===14?(f[t+et]=1,f[t+nt]=1,f[t+rt]=123456):e===15?(f[t+et]=0,f[t+nt]=2,f[t+rt]=101325):(f[t+et]=0,f[t+nt]=1,f[t+rt]=0)}let m=e.createBuffer({label:`ulg-law-ir-gate-params`,size:32,usage:J.UNIFORM|J.COPY_DST}),h=e.createBuffer({label:`ulg-law-ir-gate-mech`,size:f.byteLength,usage:J.STORAGE|J.COPY_DST|J.COPY_SRC}),g=e.createBuffer({label:`ulg-law-ir-gate-mech-read`,size:f.byteLength,usage:J.MAP_READ|J.COPY_DST}),_=e.createBuffer({label:`ulg-law-ir-gate-rec`,size:32,usage:J.STORAGE|J.COPY_DST|J.COPY_SRC}),v=e.createBuffer({label:`ulg-law-ir-gate-rec-read`,size:32,usage:J.MAP_READ|J.COPY_DST});try{let n=new ArrayBuffer(32);new Uint32Array(n,0,4).set([16,1,0,0]),new Float32Array(n,16,1).set([s]),e.queue.writeBuffer(m,0,n),e.queue.writeBuffer(h,0,f),e.queue.writeBuffer(_,0,new Uint32Array(8));let c=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:{buffer:h}},{binding:2,resource:{buffer:_}}]}),p=e.createCommandEncoder({label:`ulg-law-ir-gate-run`}),y=p.beginComputePass({label:`ulg-law-ir-gate-pass`});y.setPipeline(d),y.setBindGroup(0,c),y.dispatchWorkgroups(1),y.end(),p.copyBufferToBuffer(h,0,g,0,f.byteLength),p.copyBufferToBuffer(_,0,v,0,32),e.queue.submit([p.finish()]),await Promise.all([g.mapAsync(J.MAP_READ),v.mapAsync(J.MAP_READ)]);let b=new Float32Array(g.getMappedRange().slice(0)),x=Array.from(new Uint32Array(v.getMappedRange().slice(0)));g.unmap(),v.unmap();let S=b[0*Ze+rt],C=b[4*Ze+rt],w=b[7*Ze+rt],T=b[14*Ze+rt],E=b[15*Ze+rt],D=[];(x[4]??0)>0&&D.push(`nonFiniteViolations=${x[4]}`),(x[5]??0)>0&&D.push(`debtCount=${x[5]}`),(!Number.isFinite(S)||!(S>101325))&&D.push(`compressed P_abs(J=0.82) must exceed ambient 101325 Pa (got ${S})`),(!Number.isFinite(w)||w<101324.999)&&D.push(`cavitated P_abs(J=1.25) violated P_abs >= 101325 Pa ambient cavitation floor (got ${w})`),Math.abs(T-123456)>.001&&D.push(`solid row pressure mutated (${T} !== 123456)`),Math.abs(E-101325)>.001&&D.push(`gas row pressure mutated (${E} !== 101325)`);let O=Object.freeze({passed:D.length===0,failures:Object.freeze(D),lawId:o.lawId,wgslFingerprint:o.fingerprint,gamma:s,pCompressedPa:S,pAmbientPa:C,pCavitatedPa:w,solidPreserved:Math.abs(T-123456)<=.001,gasPreserved:Math.abs(E-101325)<=.001,receipt:Object.freeze({hits:x[0]??0,nonFiniteViolations:x[4]??0,debtCount:x[5]??0}),derivativeSexpr:a.derivativeSexpr||null});return O.passed?(r||(i.compiled=o,i.module=l,i.bindGroupLayout=u,i.pipeline=d,i.isCustomOverride=!0,i.overrideGamma=s,i.hotSwapGeneration+=1,i.lastParamsKey=``,i.sourceText=typeof t==`string`?t:null,i.derivativeSexpr=a.derivativeSexpr||null,i.lastGateReport=O,e.queue.writeBuffer(i.receiptBuffer,0,new Uint32Array(8))),Object.freeze({ok:!0,swapped:!r,hotSwapGeneration:i.hotSwapGeneration,gateReport:O,compiled:o})):Object.freeze({ok:!1,stage:`gpu-invariant-gate`,error:`GPU Invariant Gate rejected law: ${D.join(`; `)}`,gateReport:O,compiled:o})}finally{for(let e of[m,h,g,_,v])try{e.destroy()}catch{}}}function ft(e){let t=e?ot.get(I(e)):null;if(!t)return Object.freeze({ok:!0,reverted:!1});let n=ct(),r=globalThis.GPUShaderStage?.COMPUTE??it,i=e.createShaderModule({label:`ulg-live-law-ir-${n.lawId}`,code:n.wgsl}),a=e.createBindGroupLayout({label:`ulg-live-law-ir-${n.lawId}-bgl`,entries:n.bindGroupLayoutEntries.map(e=>({binding:e.binding,visibility:r,buffer:{type:e.buffer.type}}))}),o=e.createComputePipeline({label:`ulg-live-law-ir-${n.lawId}-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[a]}),compute:{module:i,entryPoint:n.entryPoint}});return t.compiled=n,t.module=i,t.bindGroupLayout=a,t.pipeline=o,t.isCustomOverride=!1,t.overrideGamma=null,t.hotSwapGeneration+=1,t.lastParamsKey=``,t.sourceText=null,t.derivativeSexpr=null,t.lastGateReport=null,e.queue.writeBuffer(t.receiptBuffer,0,new Uint32Array(8)),Object.freeze({ok:!0,reverted:!0,lawId:n.lawId,hotSwapGeneration:t.hotSwapGeneration})}function pt(e,t){let n=e?ot.get(I(e)):null;return!n||!t||n.readbackInFlight?!1:(t.copyBufferToBuffer(n.receiptBuffer,0,n.readbackBuffer,0,32),n.receiptCopiedCount+=1,n.receiptDirtyForReadback=!0,!0)}function mt(e){let t=e?ot.get(I(e)):null;return Object.freeze(t?{schema:Ye,active:t.dispatchCount>0,dispatchedOnGpu:t.dispatchCount>0,liveDispatchCount:t.dispatchCount,lawId:t.compiled.lawId,wgslFingerprint:t.compiled.fingerprint,gpuShaderModuleValidated:!0,isCustomOverride:t.isCustomOverride===!0,overrideGamma:t.overrideGamma,hotSwapGeneration:t.hotSwapGeneration,derivativeSexpr:t.derivativeSexpr,lastGateReport:t.lastGateReport,lastReceiptWords:t.lastReceiptWords}:{schema:Ye,active:!1,dispatchedOnGpu:!1,liveDispatchCount:0,lawId:`per-particle-tait-eos-cavitation-ad`,wgslFingerprint:null,gpuShaderModuleValidated:!1,lastReceiptWords:null})}var ht=`peercompute.ulg.a3-thermal-regional-closure.v1`,gt=Object.freeze([`H2O`,`Fe`,`Cu`,`Na`,`Cs`,`F`,`Al`,`Si`,`Au`,`W`,`C_graphite`,`Fe97Ni3`,`Fe70Cr19Ni11`,`UO2`,`FLiBe`,`Zr97_5Nb2_5`]);function _t(){let e=[[`h2o`,0],[`water`,0],[`ice`,0],[`steam`,0],[`Fe`,1],[`iron`,1],[`Cu`,2],[`copper`,2],[`Na`,3],[`sodium`,3],[`Cs`,4],[`cesium`,4],[`F`,5],[`f2`,5],[`fluorine`,5],[`Al`,6],[`aluminum`,6],[`Si`,7],[`silicon`,7],[`Au`,8],[`gold`,8],[`W`,9],[`tungsten`,9],[`C`,10],[`graphite`,10],[`c_graphite`,10],[`fe97ni3`,11],[`fe70cr19ni11`,12],[`uo2`,13],[`flibe`,14],[`zr97_5nb2_5`,15],[`Zr`,15]],t=new Uint32Array(e.length*2),n=0;for(let[r,i]of e)t[n++]=O(r)>>>0,t[n++]=i>>>0;return t}var vt=`
${ee(`rf_table`)}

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
`,yt=`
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
`,bt=`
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
`,xt=Object.freeze({COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128}),Y=globalThis.GPUShaderStage?.COMPUTE??4,St=Symbol.for(`ulg.a3ThermalRegionalByDevice`),Ct=globalThis[St]||(globalThis[St]=new WeakMap);function wt(e,t){let n=I(e),r=Ct.get(n);if(!r){let e=n.createShaderModule({label:`ulg-sph-thermal-a3-pack`,code:bt}),t=n.createBindGroupLayout({label:`ulg-sph-thermal-a3-pack-layout`,entries:[{binding:0,visibility:Y,buffer:{type:`uniform`}},{binding:1,visibility:Y,buffer:{type:`read-only-storage`}},{binding:2,visibility:Y,buffer:{type:`read-only-storage`}},{binding:3,visibility:Y,buffer:{type:`storage`}},{binding:4,visibility:Y,buffer:{type:`storage`}},{binding:5,visibility:Y,buffer:{type:`read-only-storage`}}]}),i=n.createComputePipeline({label:`ulg-sph-thermal-a3-pack-pipeline`,layout:n.createPipelineLayout({bindGroupLayouts:[t]}),compute:{module:e,entryPoint:`thermal_pack_regional_members`}}),a=n.createBuffer({label:`ulg-sph-thermal-a3-pack-params`,size:48,usage:xt.UNIFORM|xt.COPY_DST}),o=_t(),s=n.createBuffer({label:`ulg-sph-thermal-a3-mat-lut`,size:Math.max(16,o.byteLength),usage:xt.STORAGE|xt.COPY_DST});n.queue.writeBuffer(s,0,o);let c=n.createShaderModule({label:`ulg-sph-thermal-a3-consumer`,code:vt}),l=n.createBindGroupLayout({label:`ulg-sph-thermal-a3-consumer-layout`,entries:[{binding:0,visibility:Y,buffer:{type:`uniform`}},{binding:1,visibility:Y,buffer:{type:`read-only-storage`}},{binding:2,visibility:Y,buffer:{type:`read-only-storage`}},{binding:3,visibility:Y,buffer:{type:`read-only-storage`}},{binding:4,visibility:Y,buffer:{type:`storage`}},{binding:5,visibility:Y,buffer:{type:`storage`}},{binding:6,visibility:Y,buffer:{type:`read-only-storage`}},{binding:7,visibility:Y,buffer:{type:`read-only-storage`}}]}),u=n.createPipelineLayout({bindGroupLayouts:[l]}),d=n.createComputePipeline({label:`ulg-sph-thermal-a3-consumer-reset`,layout:u,compute:{module:c,entryPoint:`reset_consumer_stats`}}),f=n.createComputePipeline({label:`ulg-sph-thermal-a3-consumer-eval`,layout:u,compute:{module:c,entryPoint:`consume_thermal_regional_radiation`}}),p=n.createBuffer({label:`ulg-sph-thermal-a3-consumer-params`,size:32,usage:xt.UNIFORM|xt.COPY_DST}),m=n.createBuffer({label:`ulg-sph-thermal-a3-consumer-stats`,size:16,usage:xt.STORAGE|(globalThis.GPUBufferUsage?.COPY_SRC??4)});r={packLayout:t,packPipeline:i,packParamsBuffer:a,sphMatLutBuffer:s,sphMatLutCount:o.length/2,consumerLayout:l,consumerResetPipeline:d,consumerPipeline:f,consumerParamsBuffer:p,consumerStatsBuffer:m,radiativeFluxBuffer:null,membersBuffer:null,memberCapacity:0,lane:null,universalA3:null,evaluatedSchedules:0,adoptedSchedules:0,consumedSchedules:0,physicsConsumedSteps:0},Ct.set(n,r)}let i=Math.max(256,1<<Math.ceil(Math.log2(Math.max(1,t))));if(!r.lane||!r.universalA3||r.memberCapacity<i){if(r.lane&&ze(r.lane),r.universalA3)try{r.universalA3.dispose()}catch{}r.membersBuffer?.destroy?.(),r.radiativeFluxBuffer?.destroy?.(),r.memberCapacity=i,r.membersBuffer=n.createBuffer({label:`ulg-sph-thermal-a3-members-${i}`,size:i*16,usage:xt.STORAGE|xt.COPY_DST}),r.radiativeFluxBuffer=n.createBuffer({label:`ulg-sph-thermal-a3-flux-${i}`,size:i*4*16,usage:xt.STORAGE|(globalThis.GPUBufferUsage?.COPY_SRC??4)}),r.lane=Ne(n,{name:`ulg-sph-thermal-a3-g4-lane`,generatorWgsl:yt,axes:3,regionCapacity:8,memberCapacity:i,degrees:[6,0,0],tolerances:[400,.5,.5],margin:.25,policy:`async`,relativeTolerance:1e-5,heldOutPerAxis:3,safetyFactor:2}),r.universalA3=z(n,{materialIds:gt,regionCapacity:8,memberCapacity:i,label:`ulg-sph-studio-universal-a3`})}return r}function Tt(e){return e?Ct.get(I(e))?.lane??null:null}function Et(e){if(!e)return null;let t=Ct.get(I(e));return!t?.radiativeFluxBuffer||t.radiativeFluxBuffer.destroyed===!0||!(t.adoptedSchedules>0)||!(t.consumedSchedules>0)?null:Object.freeze({radiativeFluxBuffer:t.radiativeFluxBuffer,consumerStatsBuffer:t.consumerStatsBuffer,memberCapacity:t.memberCapacity,adoptedSchedules:t.adoptedSchedules,consumedSchedules:t.consumedSchedules,physicsConsumedSteps:t.physicsConsumedSteps})}function Dt(e,t,{particleCount:n,ambientTemperatureK:r=293.15,emissivity:i=.9,pass:a=null}={}){let o=Tt(e),s=e?Ct.get(I(e)):null;if(!o||!s?.universalA3||!s?.membersBuffer||!s?.radiativeFluxBuffer||!(n>0))return null;let c=Pe(o),l=c?.regionStateBuffer??c?.statesBuffer??null;if(!c?.tableBuffer||!l)return null;let u=s.universalA3.getResidentBuffers(),d=(Math.max(.001,Number(r)||293.15)/300)**4,f=5.670374419e-8*300**4,p=Math.min(1,Math.max(0,Number(i)||.9)),m=new ArrayBuffer(32),h=new Uint32Array(m),g=new Float32Array(m);h[0]=n,h[1]=8,h[2]=s.memberCapacity,g[4]=d,g[5]=f,g[6]=p,g[7]=0,e.queue.writeBuffer(s.consumerParamsBuffer,0,m);let _=ae(e,{label:`ulg-sph-thermal-a3-consumer-group`,layout:s.consumerLayout,entries:[{binding:0,resource:{buffer:s.consumerParamsBuffer}},{binding:1,resource:{buffer:s.membersBuffer}},{binding:2,resource:{buffer:c.tableBuffer}},{binding:3,resource:{buffer:l}},{binding:4,resource:{buffer:s.radiativeFluxBuffer}},{binding:5,resource:{buffer:s.consumerStatsBuffer}},{binding:6,resource:{buffer:u.outPropsBuf}},{binding:7,resource:{buffer:u.outMetaBuf}}]}),v=a??t.beginComputePass({label:`ulg-sph-thermal-a3-consumer-pass`});return v.setBindGroup(0,_),v.setPipeline(s.consumerResetPipeline),v.dispatchWorkgroups(1),v.setPipeline(s.consumerPipeline),v.dispatchWorkgroups(Math.max(1,Math.ceil(n/128))),a||v.end(),s.consumedSchedules+=1,Object.freeze({radiativeFluxBuffer:s.radiativeFluxBuffer,consumerStatsBuffer:s.consumerStatsBuffer,universalPropsBuffer:u.outPropsBuf,universalMetaBuffer:u.outMetaBuf,consumedSchedules:s.consumedSchedules})}function Ot(e,t,{stateBuffer:n,thermoBuffer:r,particleCount:i,boxDimsM:a=[1,1,1],ambientPressurePa:o=101325,ambientMagneticFieldT:s=5e-5,gravityMagMS2:c=9.81,scheduleId:l=null,verify:u=!1}={}){if(!e||!t||!n||!r||!(i>0)||globalThis.__ulgDisableA3ThermalRegionalLane===!0)return null;let d=wt(e,i),f=d.universalA3.getResidentBuffers(),p=Array.isArray(a)&&a.length===3?a.map(e=>Number.isFinite(Number(e))&&Number(e)>1e-9?Number(e):1):[1,1,1],m=Math.max(1e3,Number(o)||101325),h=Math.max(0,Number(s)||0),g=Math.max(0,Number(c)||9.81),_=new ArrayBuffer(48),v=new Uint32Array(_),y=new Float32Array(_);v[0]=i,v[1]=8,v[2]=f.matTable.count,v[3]=d.sphMatLutCount,y[4]=1/p[0],y[5]=1/p[1],y[6]=1/p[2],y[7]=Math.log10(m),y[8]=m,y[9]=h,y[10]=g,y[11]=p[1],e.queue.writeBuffer(d.packParamsBuffer,0,_);let b=ae(e,{label:`ulg-sph-thermal-a3-pack-group`,layout:d.packLayout,entries:[{binding:0,resource:{buffer:d.packParamsBuffer}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:r}},{binding:3,resource:{buffer:d.membersBuffer}},{binding:4,resource:{buffer:f.membersBuf}},{binding:5,resource:{buffer:d.sphMatLutBuffer}}]}),x=t.beginComputePass({label:`ulg-sph-thermal-a3-g4-schedule-tick`});x.setPipeline(d.packPipeline),x.setBindGroup(0,b),x.dispatchWorkgroups(Math.max(1,Math.ceil(i/128))),Fe(d.lane,t,{membersBuffer:d.membersBuffer,regionCount:8,memberCount:i,pass:x}),d.evaluatedSchedules+=1;let S=Le(d.lane,t,{membersBuffer:d.membersBuffer,regionCount:8,scheduleId:l,pass:x});d.adoptedSchedules+=1,d.universalA3.encodeStep(t,{membersBuffer:f.membersBuf,regionCount:8,memberCount:i,verify:u,pass:x});let C=Dt(e,t,{particleCount:i,pass:x});x.end(),u===!0&&Ie(d.lane,t,{membersBuffer:d.membersBuffer,memberCount:i});let w=Pe(d.lane),T=Object.freeze({schema:ht,active:!0,closure:`thermal-radiation-t4-g4-octants+universal-a3-16prop`,ordinal:w.ordinal,regionCount:8,memberCount:i,evaluatedSchedules:d.evaluatedSchedules,adoptedSchedules:d.adoptedSchedules,consumedSchedules:d.consumedSchedules,thermalKernelPhysicsConsumerSteps:d.physicsConsumedSteps,liveGpuConsumerActive:!!C,livePhysicsConsumerActive:d.physicsConsumedSteps>0,universalA3Active:!0,universalA3MaterialCount:f.matTable.count,externalSourceFingerprint:w.externalSourceFingerprint});return globalThis.__ulgA3ThermalRegionalClosureStatus=T,globalThis.__ulgA3RegionalClosureStatus=Object.freeze({...globalThis.__ulgA3RegionalClosureStatus??{active:!0},active:!0,thermal:T}),Object.freeze({...S,membersBuffer:d.membersBuffer,radiativeFluxBuffer:C?.radiativeFluxBuffer??d.radiativeFluxBuffer,consumerStatsBuffer:C?.consumerStatsBuffer??d.consumerStatsBuffer,universalPropsBuffer:f.outPropsBuf,universalMetaBuffer:f.outMetaBuf,universalControlBuffer:f.controlBuf,bindings:w,status:T})}var kt=new WeakMap,At=new WeakMap,jt=`peercompute.ulg.mls-mpm-mechanics-refresh.v0`,Mt=F({producerFamily:`mls-mpm-mechanics-refresh-submitted-work`}),Nt=`peercompute.ulg.mls-mpm-mechanics-material-phase-upload.v0`,Pt=`full-parity-readback`,Ft=`no-full-readback`,It=2,Lt=new WeakMap;function Rt(e,t,{onLastRelease:n=null}={}){let r=Object.freeze(Object.fromEntries([`stateBuffer`,`thermoBuffer`,`mechanicsBuffer`,`residentProductMass`].map(t=>[t,e[t]??null]))),i=[`productEventBuffer`,`productEventBufferByteLength`,`productEventRowCount`,`productEventStrideFloats`,`productEventStrideBytes`,`reactionPlacementRolledBack`,`reactionPlacementTransactionOutcome`],a=r.residentProductMass,o=a?i.map(e=>[e,a[e]]):[],s=[`result`,`reactionSummary`,`ownsStateBuffer`,`ownsThermoBuffer`,`ownsMechanicsBuffer`,`componentOwnership`,`bufferOwnership`].map(t=>[t,e[t]]),c=[`reactionSummary`,`componentOwnership`,`bufferOwnership`].filter(t=>e[t]&&typeof e[t]==`object`).map(t=>[e[t],Object.entries(e[t])]),l=!0,u=1,d=()=>{if(--u!==0)return;let e=n;n=null,e?.()},f=!1,p=[];for(let[t,n]of[[e,`destroyOutputParticleBuffers`],[e,`destroyOutputParticleBufferComponents`],[r.residentProductMass,`destroyResidentProductMassBuffers`]]){if(typeof t?.[n]!=`function`)continue;let e=t[n],r=function(...t){if(u)throw Error(`Captured post-mechanics output still has an owner read`);return f=!0,e.apply(this,t)};t[n]=r,p.push([t,n,r])}let m=()=>{if(f||Object.entries(r).some(([t,n])=>(e[t]??null)!==n)||o.some(([e,t])=>a[e]!==t)||s.some(([t,n])=>e[t]!==n)||c.some(([e,t])=>Object.keys(e).length!==t.length||t.some(([t,n])=>e[t]!==n))||p.some(([e,t,n])=>e[t]!==n))throw Error(`Captured post-mechanics producer output was changed or retired`);return!0};return Object.freeze({result:e,inputs:Object.freeze({...t}),output:r,validate:m,retain(){if(m(),!l)throw Error(`Captured post-mechanics owner has closed read admission`);u++;let e=!0;return Object.freeze({validate(){if(!e)throw Error(`Captured post-mechanics read was released`);return m()},release(){return e?(e=!1,d(),!0):!1}})},release(){return l?(l=!1,d(),!0):!1}})}var zt=new WeakMap;function Bt(e,t){let n=zt.get(t);if(!n||n.result!==e)throw Error(`Unknown mechanics source capture`);return n.validate(),n}var X={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},Vt={READ:globalThis.GPUMapMode?.READ??1};function Z(e,t=0){let n=Number(e);return Number.isFinite(n)?n:t}function Ht(e,t){let n=e[t],r=e[t+1],i=e[t+2],a=e[t+3],o=e[t+4],s=e[t+5],c=e[t+6],l=e[t+7],u=e[t+8];return n*(o*u-s*l)-r*(a*u-s*c)+i*(a*l-o*c)}function Ut(e,t){for(let n=0;n<E;n+=1)if(!Number.isFinite(Number(e[t+n])))return!1;return!0}function Wt(e,t,n){let r=Ht(e,t);return Number.isFinite(r)&&Math.abs(r-n)<=Math.max(1e-5,Math.abs(n)*.01)}function Gt(e,t,n=1){let r=Math.cbrt(Math.max(Z(n,1),1e-20));e[t]=r,e[t+1]=0,e[t+2]=0,e[t+3]=0,e[t+4]=r,e[t+5]=0,e[t+6]=0,e[t+7]=0,e[t+8]=r;for(let n=9;n<=17;n+=1)e[t+n]=0;e[t+18]=n}function Kt(e,t,n,r){let i=Math.max(Z(r,0)/Math.max(Z(n,0),1e-20),1e-20),a=Math.cbrt(i);for(let n=0;n<=8;n+=1)e[t+n]*=a;e[t+18]=r}function qt(e,t,n,r){let i=Z(e[t+19],0);if(!(r>0))return!1;if(!(i>0&&Z(e[t+18],0)>0&&Math.round(Z(e[t+21],0))===1&&Math.round(Z(e[t+27],0))===1))return!0;let a=Z(e[t+20],0)>.5,o=Z(n.solidFlag,0)>.5,s=Math.round(Z(e[t+26],0)),c=Math.round(Z(n.eosModelId,0));return a!==o||s!==c?Math.max(i/r,r/i)>=It:!1}function Jt({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n}){if(C(n),x(e,t),e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a packed SPH GPU particle buffer`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a packed MLS-MPM GPU particle buffer`);if(e.particleCount!==t.particleCount)throw RangeError(`SPH and MLS-MPM particle counts must match for mechanics refresh`);if(n?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`MLS-MPM mechanics refresh requires a mechanics material table`)}function Yt(e,t,n,r=0){let i=Math.max(4,n.byteLength),a=e.createBuffer({label:t,size:i,usage:X.STORAGE|X.COPY_DST|r});return n.byteLength>0&&e.queue.writeBuffer(a,0,n),fe(a,e)}function Xt(e,{sphParticleState:t=null,mlsMpmParticleState:n=null,sphParticleUpload:r=null,mlsMpmParticleUpload:i=null}={}){let a=[{buffer:r?.materialPropertyBankWarmInputBuffer||null,rowCount:r?.materialPropertyBankWarmInputRowCount,source:`sph-particle-upload`},{buffer:i?.materialPropertyBankWarmInputBuffer||null,rowCount:i?.materialPropertyBankWarmInputRowCount,source:`mls-mpm-particle-upload`}];for(let e of a){let t=Math.max(0,Math.round(Z(e.rowCount,0)));if(e.buffer&&t>0)return{buffer:e.buffer,rowCount:t,bufferSource:e.source,borrowed:!0,destroy(){}}}let o=[{table:t?.materialPropertyBankWarmInputTable,source:`sph-particle-state`},{table:n?.materialPropertyBankWarmInputTable,source:`mls-mpm-particle-state`}];for(let t of o){let n=t.table?.rows,r=Math.max(0,Math.round(Z(t.table?.rowCount,0)));if(n?.byteLength>0&&r>0){if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice){let i=I(e),a=kt.get(i);a||(a=new WeakMap,kt.set(i,a));let o=a.get(n);return o||(o=Yt(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows`,n),a.set(n,o)),{buffer:o,rowCount:r,bufferSource:`${t.source}-cached`,borrowed:!0,destroy(){}}}let i=Yt(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows`,n);return{buffer:i,rowCount:r,bufferSource:t.source,borrowed:!1,destroy(){i.destroy?.()}}}}if(typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice){let t=I(e),n=At.get(t);return n||(n=Yt(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows-empty`,new Float32Array(D.length)),At.set(t,n)),{buffer:n,rowCount:0,bufferSource:`empty`,borrowed:!0,destroy(){}}}let s=Yt(e,`ulg-mls-mpm-mechanics-material-bank-warm-input-rows-empty`,new Float32Array(D.length));return{buffer:s,rowCount:0,bufferSource:`empty`,borrowed:!1,destroy(){s.destroy?.()}}}function Zt(e,t,n,r=0){return fe(e.createBuffer({label:t,size:Math.max(4,n),usage:X.STORAGE|r}),e)}function Qt(e,t){if(C(t),!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`uploadMlsMpmMechanicsMaterialPhaseRecords requires a WebGPU-like device`);if(t?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`MLS-MPM mechanics material phase upload requires a mechanics material table`);let n=Yt(e,`ulg-mls-mpm-mechanics-material-phase-records`,t.records),r=t.a4GasResponseTable?.data,i=r instanceof Float32Array&&r.length>0?Yt(e,`ulg-mls-mpm-a4-gas-response-table`,r):null;if(i&&t.a4GasResponseStatus){globalThis.__ulgA4GasResponseStatus=Object.freeze({...t.a4GasResponseStatus,gpuTableUploaded:!0,gpuTableBytes:r.byteLength});try{L(e,{a4GasResponseTable:t.a4GasResponseTable,a4GasResponseByMaterial:t.a4GasResponseByMaterial})}catch{}}let a=!1;return{schema:Nt,status:`webgpu-uploaded`,sourceMaterialTableSchema:t.schema,sourceMaterialTableContentFingerprint:ue(t.records),phaseRecordCount:t.phaseRecordCount,recordsByteLength:t.records.byteLength,recordsBuffer:n,materialPhaseBuffer:n,a4GasResponseTableBuffer:i,a4GasResponseStatus:t.a4GasResponseStatus??null,destroyMechanicsMaterialPhaseUpload(){a||(a=!0,n.destroy?.(),i?.destroy?.(),this.destroyed=!0)},destroyed:!1,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1}}function $t(e){if(e){if(typeof e.destroyMechanicsMaterialPhaseUpload==`function`){e.destroyMechanicsMaterialPhaseUpload();return}e.recordsBuffer?.destroy?.(),e.materialPhaseBuffer?.destroy?.(),e.destroyed=!0}}function en(e,t,n=null){let r=e?.recordsBuffer||e?.materialPhaseBuffer||null,i=R(r),a=!0;try{C(t)}catch{a=!1}let o=ue(t?.records),s={schema:`peercompute.ulg.mls-mpm-mechanics-material-phase-upload-match.v0`,statusUploaded:e?.status===`webgpu-uploaded`,notDestroyed:e?.destroyed!==!0,bufferPresent:!!r,schemaMatch:a&&e?.sourceMaterialTableSchema===t?.schema,fingerprintMatch:e?.sourceMaterialTableContentFingerprint===o,countMatch:e?.phaseRecordCount===t?.phaseRecordCount,byteLengthMatch:e?.recordsByteLength===t?.records?.byteLength,sameDevice:!n||i===n,uploadStatus:e?.status??null,uploadDestroyed:e?.destroyed===!0,uploadSchema:e?.sourceMaterialTableSchema??null,tableSchema:t?.schema??null,uploadFingerprint:e?.sourceMaterialTableContentFingerprint??null,tableFingerprint:o,uploadPhaseRecordCount:e?.phaseRecordCount??null,tablePhaseRecordCount:t?.phaseRecordCount??null,uploadRecordsByteLength:e?.recordsByteLength??null,tableRecordsByteLength:t?.records?.byteLength??null,sourceDeviceId:i?de(i):null,consumerDeviceId:n?de(n):null};return Object.freeze({...s,matches:!!(s.statusUploaded&&s.notDestroyed&&s.bufferPresent&&s.schemaMatch&&s.fingerprintMatch&&s.countMatch&&s.byteLengthMatch&&s.sameDevice)})}function tn(e,t,n=null){return en(e,t,n).matches}function nn({particleCount:e,phaseRecordCount:t,gasConstitutiveOffsetVec4:n=0,materialBankWarmInputRowCount:r=0}){let i=new ArrayBuffer(16),a=new DataView(i);return a.setUint32(0,e,!0),a.setUint32(4,t,!0),a.setUint32(8,Math.max(0,Math.round(Z(r,0))),!0),a.setUint32(12,n,!0),i}function rn(e,{shaderBound:t=!1,shaderBinding:n=null,shaderRowCount:r=0,bufferSource:i=null}={}){let a=e?.materialPropertyBankWarmInputConsumer??{schema:`peercompute.ulg.mls-mpm-mechanics-material-bank-warm-input-consumer.v0`,status:`no-material-bank-warm-input-table`,sourceSchema:null,sourceRowCount:0,matchedMaterialCount:0,consumer:`mls-mpm-mechanics-material-table`,consumedAs:`non-authoritative-warm-input-metadata-before-closure-derived-mechanics-eos-tables`,strictSourceOfTruth:!1,shaderBound:!1,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1},o=Math.max(0,Math.round(Z(r,0))),s=t===!0&&o>0;return{...a,status:s?`mechanics-material-bank-warm-inputs-bound-in-shader`:a.status,consumedAs:s?`non-authoritative-shader-bound-warm-input-metadata-before-closure-derived-mechanics-eos-tables`:a.consumedAs,shaderBound:s,shaderBinding:s?n:null,shaderRowCount:s?o:0,bufferSource:s?i:null}}async function an(e,t,n){let r=e.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-readback`,size:Math.max(4,n),usage:X.MAP_READ|X.COPY_DST}),i=e.createCommandEncoder();i.copyBufferToBuffer(t,0,r,0,n),e.queue.submit([i.finish()]),await r.mapAsync(Vt.READ);let a=r.getMappedRange().slice(0);return r.unmap(),r.destroy?.(),a}function on({backend:e,sphParticleState:t,mlsMpmParticleState:r,mechanicsMaterialTable:i,mechanics:a,mechanicsBuffer:o=null,mechanicsBufferByteLength:s=0,mechanicsMaterialPhaseUpload:c=null,mechanicsMaterialPhaseUploadReused:l=!1,retainedOutputParticleBuffers:u=!1,readbackMode:d=Pt,outputBufferInitializationMode:f=null,destroyOutputParticleBuffers:p=null,mechanicsMaterialBankWarmInputShaderBinding:m=null,authorityValidationStatus:h=`not-observed`,authorityValidationFailureCount:g=null,authorityValidationBuffer:_=null,polytopeAtlasBound:v=!1,polytopeAtlasGeneration:y=0,readbackTelemetry:b=he({scope:`mls-mpm-mechanics-refresh`,complete:!1,unknownSources:[`unclassified-mechanics-refresh-backend`]})}){let x=rn(i,m||{});return{schema:jt,backend:e,status:`mechanics-constitutive-refresh-executed`,particleCount:t.particleCount,mechanicsMaterialTableSchema:i.schema,phaseRecordCount:i.phaseRecordCount,sourceSchema:r.schema,targetSchema:n,mechanicsStrideFloats:E,mechanics:a,mechanicsBuffer:o,mechanicsBufferByteLength:s,mechanicsMaterialPhaseUploadStatus:c?.status??null,mechanicsMaterialPhaseUploadReused:!!l,mechanicsMaterialPhaseRecordsByteLength:c?.recordsByteLength??i.records.byteLength,mechanicsMaterialBankWarmInputConsumer:x,mechanicsMaterialBankWarmInputRowCount:x.sourceRowCount??i.materialPropertyBankWarmInputRowCount??0,mechanicsMaterialBankWarmInputMatchedMaterialCount:x.matchedMaterialCount??i.materialPropertyBankWarmInputMatchedMaterialCount??0,retainedOutputParticleBuffers:u,readbackMode:d,outputBufferInitializationMode:f,authorityValidationStatus:h,authorityValidationFailureCount:g,authorityValidationBuffer:_,polytopeAtlasBound:!!v,polytopeAtlasGeneration:Number(y)||0,fullReadbackPerformed:d!==Ft,fullParticleReadbackPerformed:d!==Ft,fullParticleReadbackFree:d===Ft,...b,destroyOutputParticleBuffers:p,scientificValidation:!1,materialValidation:!1,sphValidation:!1,fullPhysicsValidation:!1}}function sn({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n,sourceState:r=e?.state,sourceThermo:i=e?.thermo,sourceMechanics:a=t?.mechanics}={}){Jt({sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n});let o=r||e.state,s=i||e.thermo,c=a||t.mechanics,l=new Float32Array(c),u=!1;for(let t=0;t<e.particleCount;t+=1){let e=t*T,r=t*b,i=t*E,a=Number(o[e+3]);if(a===0)continue;if(!Number.isFinite(a)||a<0){u=!0;break}let c=Number(s[r]),d=Number(s[r+1]);if(!Number.isFinite(c)||!Number.isFinite(d)){u=!0;break}let f=S(n,c,d,s[r+2]),p=[f.restDensityKgPerM3,f.effectiveBulkModulusPa,f.shearModulusPa,f.lameLambdaPa,f.soundSpeedMPerS,f.eosModelId,f.solidFlag,f.status,f.dynamicViscosityPaS,f.surfaceTensionNPerM],m=Number(s[r+3]);if(f.status!==1||f.soundSpeedMPerS<0||!p.every(Number.isFinite)||!Number.isFinite(m)||!(m>0)||!Ut(l,i)){u=!0;break}let h=a/m,g=Number(l[i+18]),_=Number(l[i+19]),v=g*_,y=g>0&&_>0&&Number.isFinite(v)&&v>0&&Math.round(l[i+21])===1&&Math.round(l[i+27])===1&&Wt(l,i,g);if(!(h>0)||!Number.isFinite(h)||!y){u=!0;break}let x=v/h;if(!(x>0)||!Number.isFinite(x)){u=!0;break}if(qt(l,i,f,h)?Gt(l,i,x):Kt(l,i,g,x),l[i+18]=x,l[i+19]=m>0?h:0,l[i+20]=f.solidFlag,l[i+21]=f.status,l[i+22]=f.effectiveBulkModulusPa,l[i+23]=f.shearModulusPa,l[i+24]=f.lameLambdaPa,l[i+25]=f.soundSpeedMPerS,l[i+26]=f.eosModelId,l[i+27]=f.status,l[i+29]=f.dynamicViscosityPaS,l[i+30]=f.surfaceTensionNPerM,!Ut(l,i)||!Wt(l,i,x)){u=!0;break}}let d=u?new Float32Array(c):l;return on({backend:`cpu-reference`,sphParticleState:e,mlsMpmParticleState:t,mechanicsMaterialTable:n,mechanics:d,mechanicsBufferByteLength:d.byteLength,retainedOutputParticleBuffers:!1,readbackMode:Pt,authorityValidationStatus:u?`mechanics-refresh-authority-rejected`:`mechanics-refresh-authority-accepted`,authorityValidationFailureCount:+!!u})}function cn(e={}){let t=Lt.get(e)??null,{device:n,sphParticleState:r,mlsMpmParticleState:a,mechanicsMaterialTable:s,mechanicsMaterialPhaseUpload:c=null,sphParticleUpload:l=null,mlsMpmParticleUpload:u=null,sourceStateBuffer:d=null,sourceThermoBuffer:f=null,sourceMechanicsBuffer:p=null,retainOutputParticleBuffers:m=!1,readbackMode:h=Pt}=e;if(Jt({sphParticleState:r,mlsMpmParticleState:a,mechanicsMaterialTable:s}),!n?.createBuffer||!n.queue?.writeBuffer)throw TypeError(`runMlsMpmMechanicsRefreshWebGpu requires a WebGPU-like device`);let g=h===Ft,v=d||l?.stateBuffer||null,y=f||l?.thermoBuffer||null,b=p||u?.mechanicsBuffer||null,x=v||Yt(n,`ulg-mls-mpm-mechanics-refresh-source-state`,r.state),S=y||Yt(n,`ulg-mls-mpm-mechanics-refresh-source-thermo`,r.thermo),C=b||Yt(n,`ulg-mls-mpm-mechanics-refresh-source-mechanics`,a.mechanics),w=tn(c,s,n)?c:null,T=w?null:Qt(n,s),D=w||T,O=D.recordsBuffer||D.materialPhaseBuffer,k=Xt(n,{sphParticleState:r,mlsMpmParticleState:a,sphParticleUpload:l,mlsMpmParticleUpload:u}),ee=h===Ft&&typeof globalThis.GPUDevice==`function`&&n instanceof globalThis.GPUDevice,A=Math.max(a.mechanics.byteLength,a.particleCount*E*Float32Array.BYTES_PER_ELEMENT),te=X.STORAGE|X.COPY_SRC,j=ee?oe(fe(ie(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,label:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:A,usage:te}),n),n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:A,usage:te}):Zt(n,`ulg-mls-mpm-mechanics-refresh-output-mechanics`,A,X.COPY_SRC),M=X.UNIFORM|X.COPY_DST,N=ee?ie(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-params`,label:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:M}):n.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:M});n.queue.writeBuffer(N,0,nn({particleCount:r.particleCount,phaseRecordCount:s.phaseRecordCount,gasConstitutiveOffsetVec4:s.gasConstitutiveOffsetVec4??0,materialBankWarmInputRowCount:k.rowCount}));let F=X.STORAGE|X.COPY_DST|X.COPY_SRC,I=ye,se=!!ee,L=se?oe(ie(n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,label:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:I,usage:F}),n,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:I,usage:F}):n.createBuffer({label:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:I,usage:F});t?.retainAcceptance&&t.retainAcceptanceBuffer(L),n.queue.writeBuffer(L,0,new Uint32Array(10));let ue=t?me():_,de=typeof n?.limits?.maxStorageBuffersPerShaderStage==`number`?n.limits.maxStorageBuffersPerShaderStage:0,R=ve(n),pe=t?12:8,ge=t?9:8,z=!!(R.active&&R.atlasBuffer&&de>=ge),be=ce(n),xe=be.packedTableAndMapBuffer??be.tableBuffer,B=t?z?10:9:z?9:8,V=B+1,H=7+ +!!t+ +!!z+2,U=!!(be.active&&xe&&be.receiptBuffer&&de>=H),W=t?null:Et(n),Se=!!(W?.radiativeFluxBuffer&&W.radiativeFluxBuffer.destroyed!==!0),Ce=Number.isFinite(Number(s?.ambientPressurePa))&&Number(s.ambientPressurePa)>0?Number(s.ambientPressurePa):101325,we=z?`
${i}

@group(0) @binding(${pe}) var<storage, read> polytope_atlas: array<f32>;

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
  let p_ref = max(1.0, ${Ce.toFixed(1)});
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
`:``,G=U?le({packedMap:!0,tableBinding:B,receiptBinding:V}):``,Te=[],Ee=[we,G].filter(Boolean);Ee.length>0&&Te.push({slot:`closure-helpers`,match:`fn material_bank_warm_input_anchor()`,code:`${Ee.join(`

`)}\n\nfn material_bank_warm_input_anchor()`}),z&&Te.push({slot:`tier1-polytope-rest-density`,match:`  let rest_density = thermo0.w;`,code:`  let rest_density = eval_tier1_polytope_refresh(thermo0.x, thermo0.y, thermo0.z, thermo0.w);`}),U&&Te.push({slot:`triad-a4-mechanics-envelopes`,match:`  out_mechanics[mechanics_base + 5u] = vec4<f32>(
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
  );`});let De=`${t?`exact`:`std`}${z?`-poly${pe}`:``}${U?`-triadp${B}`:``}`,Oe=Te.length>0?o({moduleId:`mls-mpm-mechanics-refresh`,variantId:De,baseSource:ue,slots:Te}).code:ue,ke=[...t?[P(8,`read-only-storage`)]:[],...!t&&z?[P(8,`read-only-storage`)]:[],...U?[P(B,`read-only-storage`),P(V,`storage`)]:[],...t&&z?[P(12,`read-only-storage`)]:[]],Ae=z?`-polytope-t1-v2-b${pe}`:``,je=U?`-triad-a4-packed-v2-b${B}`:``,Me=re(n,{cacheKey:`ulg-mls-mpm-mechanics-refresh.v5-transactional-main${t?`-exact-quantities-v1`:``}${Ae}${je}`,label:`ulg-mls-mpm-mechanics-refresh`,code:Oe,entryPoint:`main`,bindings:[P(0,`read-only-storage`),P(1,`read-only-storage`),P(2,`read-only-storage`),P(3,`read-only-storage`),P(4,`storage`),P(5,`uniform`),P(6,`read-only-storage`),P(7,`storage`),...ke]}),Ne=re(n,{cacheKey:`ulg-mls-mpm-mechanics-refresh.v5-transactional-commit${t?`-exact-quantities-v1`:``}${Ae}${je}`,label:`ulg-mls-mpm-mechanics-refresh-commit`,code:Oe,entryPoint:`commit_or_restore`,bindings:[P(0,`read-only-storage`),P(1,`read-only-storage`),P(2,`read-only-storage`),P(3,`read-only-storage`),P(4,`storage`),P(5,`uniform`),P(6,`read-only-storage`),P(7,`storage`),...ke]}),Pe=[{binding:0,resource:{buffer:x}},{binding:1,resource:{buffer:S}},{binding:2,resource:{buffer:C}},{binding:3,resource:{buffer:O}},{binding:4,resource:{buffer:j}},{binding:5,resource:{buffer:N}},{binding:6,resource:{buffer:k.buffer}},{binding:7,resource:{buffer:L}},...t?[{binding:8,resource:{buffer:t.projectionBuffer}}]:[],...!t&&z?[{binding:8,resource:{buffer:R.atlasBuffer}}]:[],...U?[{binding:B,resource:{buffer:xe}},{binding:V,resource:{buffer:be.receiptBuffer}}]:[],...t&&z?[{binding:12,resource:{buffer:R.atlasBuffer}}]:[]],Fe=!!(Se&&z),Ie=Se?re(n,{cacheKey:Fe?`ulg-mls-mpm-mechanics-universal-a3-overlay.poly.v2`:`ulg-mls-mpm-mechanics-universal-a3-overlay.base.v2`,label:`ulg-mls-mpm-mechanics-universal-a3-overlay`,code:`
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
${Fe?`${i}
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
`,entryPoint:`apply_universal_a3_mechanics_overlay`,bindings:[P(0,`uniform`),P(1,`read-only-storage`),P(2,`read-only-storage`),P(3,`storage`),P(4,`read-only-storage`),P(5,`read-only-storage`),...Fe?[P(6,`read-only-storage`)]:[]]}):null,Le=Ie?ae(n,{label:`ulg-mls-mpm-mechanics-universal-a3-overlay-bg`,layout:Ie.bindGroupLayout,entries:[{binding:0,resource:{buffer:N}},{binding:1,resource:{buffer:x}},{binding:2,resource:{buffer:S}},{binding:3,resource:{buffer:j}},{binding:4,resource:{buffer:W.radiativeFluxBuffer}},{binding:5,resource:{buffer:L}},...Fe?[{binding:6,resource:{buffer:R.atlasBuffer}}]:[]]}):null;t?.bind(L);let Re=ae(n,{label:`ulg-mls-mpm-mechanics-refresh-main`,layout:Me.bindGroupLayout,entries:Pe}),ze=ae(n,{label:`ulg-mls-mpm-mechanics-refresh-commit`,layout:Ne.bindGroupLayout,entries:Pe}),Be=new Float32Array,Ve=new Set,He=!1,Ue=!1,We=!1,Ge=e=>{if(!(!e||Ve.has(e))){if(Ve.add(e),ee){if(e===j){ne(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-output-mechanics`,size:A,usage:te});return}if(e===N){ne(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-params`,size:16,usage:M});return}if(se&&e===L){ne(n,e,{bucketKey:`ulg-mls-mpm-mechanics-refresh-authority-validation`,size:I,usage:F});return}}e.destroy?.()}},Ke=!!(t?.retainAcceptance||m&&(!g||e.postMechanicsSourceCapture!=null)),K=()=>{if(We)return;let e=null;for(let t of[v?null:x,y?null:S,b?null:C,N,Ke?null:L,m?null:j])try{Ge(t)}catch(t){e??=t}if(T&&!He)try{$t(T),He=!0}catch(t){e??=t}if(!Ue)try{k.destroy?.(),Ue=!0}catch(t){e??=t}if(e)throw e;t?.cleanupTransient(),We=!0},q=on({backend:`webgpu`,encodedDispatchCount:t?8:2,sphParticleState:r,mlsMpmParticleState:a,mechanicsMaterialTable:s,mechanics:Be,mechanicsBuffer:j,mechanicsBufferByteLength:a.mechanics.byteLength,mechanicsMaterialPhaseUpload:D,mechanicsMaterialPhaseUploadReused:!!w,retainedOutputParticleBuffers:m,readbackMode:h,outputBufferInitializationMode:`shader-copies-source-mechanics-rows`,mechanicsMaterialBankWarmInputShaderBinding:{shaderBound:k.rowCount>0,shaderBinding:6,shaderRowCount:k.rowCount,bufferSource:k.bufferSource},authorityValidationStatus:`mechanics-refresh-authority-validation-gpu-resident`,authorityValidationBuffer:L,polytopeAtlasBound:z,polytopeAtlasGeneration:R.generation??0,readbackTelemetry:he(h===Ft?{scope:`mls-mpm-mechanics-refresh-webgpu`,mapAsyncCount:0,readbackBytes:0}:{scope:`mls-mpm-mechanics-refresh-webgpu`,complete:!1,unknownSources:[`full-readback-pending`]}),destroyOutputParticleBuffers(){Ge(j),t?.retainAcceptance||Ge(L),t?.destroyOutput()}});return{schema:`peercompute.ulg.mls-mpm-mechanics-refresh-encoder-stage.v0`,status:`mechanics-refresh-encoder-stage-ready`,backend:`webgpu`,encodedDispatchCount:t?8:2,readbackMode:h,result:q,mechanicsBuffer:j,mechanicsBufferByteLength:a.mechanics.byteLength,encode(i){t?.encode(i);let a=i.beginComputePass();a.setPipeline(Me.pipeline),a.setBindGroup(0,Re),a.dispatchWorkgroups(Math.ceil(r.particleCount/64)),a.end();let o=i.beginComputePass();o.setPipeline(Ne.pipeline),o.setBindGroup(0,ze),o.dispatchWorkgroups(Math.ceil(r.particleCount/64)),Ie&&Le&&(o.setPipeline(Ie.pipeline),o.setBindGroup(0,Le),o.dispatchWorkgroups(Math.ceil(r.particleCount/64))),t||ut(n,o,{mechanicsBuffer:j,particleCount:r.particleCount,generation:Math.max(1,Number(R?.generation??1))}),o.end(),!t&&(e.captureLawIrReceipt===!0||globalThis.__ulgCaptureLawIrReceiptThisStep===!0)&&(globalThis.__ulgCaptureLawIrReceiptThisStep=!1,pt(n,i)),z&&R.missReadbackBuffer&&(e.capturePolytopeReceipt===!0||globalThis.__ulgCapturePolytopeReceiptThisStep===!0)&&(globalThis.__ulgCapturePolytopeReceiptThisStep=!1,i.copyBufferToBuffer(L,0,R.missReadbackBuffer,0,I),_e(n)),t?.encode(i,!0)},cleanupSubmittedWork:K,releaseAuthorityValidation(){t?.retainAcceptance||Ge(L)}}}async function ln(e={}){if(e.exactReactionResult==null&&e.exactReactionSourceCapture==null&&e.exactThermalResult==null&&e.exactThermalSourceCapture==null&&e.exactVaporProducerRead==null&&e.exactPhaseResult==null&&e.exactPhaseSourceCapture==null)return un(e);let t={...e},n=await pe(t);Lt.set(t,n);try{return await un(t)}catch(e){let t=n.abandon().then(()=>{n.stage?.cleanupSubmittedWork(),n.stage?.result.destroyOutputParticleBuffers()});throw t.catch(()=>{}),e.exactMechanicsRefreshCleanupCompletion=t,e}finally{Lt.delete(t)}}async function un(e){let t=Lt.get(e)??null,n=e.postMechanicsSourceCapture??null;if(n){if(zt.has(n))throw Error(`Mechanics source capture cannot replay`);if(zt.set(n,null),e.retainOutputParticleBuffers!==!0)throw Error(`Mechanics capture requires retained outputs`)}let r=n?{device:e.device,sphParticleState:e.sphParticleState,mechanicsMaterialTable:e.mechanicsMaterialTable,mlsMpmParticleState:e.mlsMpmParticleState,sourceStateBuffer:e.sourceStateBuffer,sourceThermoBuffer:e.sourceThermoBuffer,sourceMechanicsBuffer:e.sourceMechanicsBuffer}:null,i=cn(e);t&&(t.stage=i);let{device:a,mlsMpmParticleState:o,retainOutputParticleBuffers:s=!1,queueOrderedProducerClaims:c=[]}=e,l=i.readbackMode===Ft,u=Array.isArray(c)?c:[],d=l&&u.length>0,f=a.createCommandEncoder();i.encode(f);let p=f.finish();t?.markSubmitted();let m=null,h=null;if(d){m=A(Mt,a,{producerOutput:i,cleanup:i.cleanupSubmittedWork});try{h=te(a,[p],{finalConsumerOwner:i,producerClaims:[...u,m]})}catch(e){throw N(m,a,{producerOutput:i,cleanup:i.cleanupSubmittedWork}),e}}else a.queue.submit([p]);if(!l){let[e,t]=await Promise.all([an(a,i.mechanicsBuffer,o.mechanics.byteLength),an(a,i.result.authorityValidationBuffer,Uint32Array.BYTES_PER_ELEMENT)]);i.result.mechanics=new Float32Array(e);let n=new Uint32Array(t)[0];i.result.authorityValidationFailureCount=n,i.result.authorityValidationStatus=n===0?`mechanics-refresh-authority-accepted`:`mechanics-refresh-authority-rejected`,Object.assign(i.result,he({scope:`mls-mpm-mechanics-refresh-webgpu`,mapAsyncCount:2,readbackBytes:Math.max(4,o.mechanics.byteLength)+Uint32Array.BYTES_PER_ELEMENT}))}if(l)if(d){Object.defineProperty(i.result,"queueOrderedFinalConsumerCapability",{value:h,enumerable:!1});try{let e=j(a,i.cleanupSubmittedWork,{queueOrderedFinalConsumer:h,producerClaim:m,producerOutput:i,producerFamily:`mls-mpm-mechanics-refresh-submitted-work`});Object.assign(i.result,{submittedWorkCleanupReceipt:e,submittedWorkCleanupStatus:e.status,submittedWorkCleanupHostQueueFenceCount:e.hostQueueFenceCount,submittedWorkCleanupMethod:e.queueCompletionMethod})}catch(e){M(a,i.cleanupSubmittedWork),ge(i.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`mechanics-refresh-submitted-work-cleanup-retry`}),Object.assign(i.result,{submittedWorkCleanupStatus:`queue-ordered-local-cleanup-retry-deferred-after-host-queue-fence`,submittedWorkCleanupError:e instanceof Error?e.message:String(e),submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`})}}else M(a,i.cleanupSubmittedWork),ge(i.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`mechanics-refresh-submitted-work-cleanup`}),Object.assign(i.result,{submittedWorkCleanupStatus:`submitted-work-cleanup-deferred-after-host-queue-fence`,submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`});else i.cleanupSubmittedWork();if(s||(i.result.mechanicsBuffer=null),n){let e=Rt(i.result,r,{onLastRelease:()=>{let e=t?.releaseSource?.();return i.releaseAuthorityValidation?.(),e}});zt.set(n,t?Object.freeze({...e,exactMechanics:Object.freeze({quantityBuffer:t.quantityBuffer,quantityLayout:t.quantityLayout,format:t.format,source:t.source}),sourceCleanupCompletion:t.sourceCleanupCompletion,transferExactQuantities(){e.validate(),t.validateOutput(),t.transferQuantities()},validate(){return e.validate(),t.validateOutput(),!0}}):e)}return i.result}async function dn({preferWebGpu:e=!1,device:t=null,readbackMode:n=Pt,...r}={}){return e&&t?.createBuffer&&t.queue?.writeBuffer?ln({...r,device:t,readbackMode:n}):sn(r)}var Q=Object.freeze({STORAGE:128,UNIFORM:64,COPY_SRC:4,COPY_DST:8,INDIRECT:256}),fn=5.670374419e-8,pn=`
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
`;function mn(e=[]){let t=new Float32Array(Math.max(1,e.length)*4);return e.forEach((e,n)=>{t.set([Number(e.materialId)||0,Number(e.meltTemperatureK)>0?Number(e.meltTemperatureK):0,Number(e.boilTemperatureK)>0?Number(e.boilTemperatureK):0,0],n*4)}),t}function hn(e,t){return t>0?e>0?Math.min(e,t):t:e}function gn(e,t,n,r,i,a,o,s){let c=o-e;return Math.log(t)+n/i*(c/e)/o+r/i*(Math.log(1+c/e)-c/o)+a*(s-t)/(i*o)-Math.log(s)}function _n(e,{absolutePressureAuthority:t=!1}={}){let n=new Map,r=e=>{let t=n.get(e);return t||(t={materialId:e,meltTemperatureK:0,boilTemperatureK:0,liquidLo:0,liquidHi:0},n.set(e,t)),t},i=e?.segments;if(i instanceof Float32Array)for(let e=0;e+11<i.length;e+=12){let t=i[e],n=Math.round(i[e+1]),a=Math.round(i[e+2]),o=Math.round(i[e+3]),s=i[e+6],c=i[e+7];if(!(t>0))continue;let l=r(t);n===2?a===1&&o===2||a===2&&o===1?l.meltTemperatureK=hn(l.meltTemperatureK,s):(a===2&&o===3||a===1&&o===3)&&(l.boilTemperatureK=hn(l.boilTemperatureK,s)):n>=3&&a===2&&o===2&&c>s&&s>0&&(l.liquidLo=hn(l.liquidLo,s),l.liquidHi=Math.max(l.liquidHi,c))}let a=e?.records;if(a instanceof Float32Array)for(let e=0;e+7<a.length;e+=8){let t=a[e];if(!(t>0))continue;let n=r(t),i=Math.round(a[e+5]),o=a[e+7];i===2&&o>0&&(n.meltTemperatureK=hn(n.meltTemperatureK,o))}let o=e?.explicitVaporizationRecords;if(o instanceof Float32Array)for(let e=0;e+7<o.length;e+=8){let n=o[e],i=o[e+1],a=o[e+2],s=o[e+3],c=o[e+4],l=o[e+5],u=o[e+6],d=o[e+7];if(!(n>0)||!(d>0))continue;let f=r(n);if(t)f.boilTemperatureK=hn(f.boilTemperatureK,f.liquidLo||f.meltTemperatureK||i);else if(f.liquidHi>f.liquidLo&&f.liquidLo>0){let e=f.liquidLo,t=f.liquidHi,n=gn(i,a,s,c,l,u,e,d),r=gn(i,a,s,c,l,u,t,d);if(n>0)f.boilTemperatureK=hn(f.boilTemperatureK,e);else if(r>0){for(let n=0;n<40;n+=1){let n=.5*(e+t);gn(i,a,s,c,l,u,n,d)>0?t=n:e=n}f.boilTemperatureK=hn(f.boilTemperatureK,Math.max(.001,e-.001))}else f.boilTemperatureK=hn(f.boilTemperatureK,Math.max(.001,f.liquidHi-.001))}else f.boilTemperatureK=hn(f.boilTemperatureK,Math.max(.001,i-.001))}return Array.from(n.values(),({materialId:e,meltTemperatureK:t,boilTemperatureK:n})=>({materialId:e,meltTemperatureK:t,boilTemperatureK:n}))}function vn({device:e,particleCount:t,phaseWindows:n=[],epsilonK:r=0,stateStrideVec4s:i=2,thermoStrideVec4s:a=3,frontEnabled:o=!1,frontHeaderWords:s=0,frontRowWords:c=0,frontEpoch:l=4294967295}={}){if(!(t>0)||!(r>=0))throw TypeError(`Phase dormancy needs a positive particleCount and non-negative epsilonK`);let u=n instanceof Float32Array?n:mn(n),d=n instanceof Float32Array?n.length/4:n.length,f=[`uniform`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`read-only-storage`,`storage`,`storage`,`storage`,`read-only-storage`].map((e,t)=>P(t,e)),p=Object.fromEntries([`reset_counts`,`classify_phase`,`finalize_dispatch`].map(t=>[t,re(e,{cacheKey:`ulg-phase-dormancy-${t}.v2`,label:`ulg-phase-dormancy-${t}`,code:pn,entryPoint:t,bindings:f})])),m=e.createBuffer({label:`ulg-phase-dormancy-params`,size:48,usage:Q.UNIFORM|Q.COPY_DST}),h=new ArrayBuffer(48),g=new Uint32Array(h),_=new Float32Array(h);g.set([t,d,i,a],0),_.set([r,0,0,0],4),g.set([+!!o,s>>>0,c>>>0,l>>>0],8),e.queue.writeBuffer(m,0,h);let v=e.createBuffer({label:`ulg-phase-dormancy-windows`,size:Math.max(16,u.byteLength),usage:Q.STORAGE|Q.COPY_DST});e.queue.writeBuffer(v,0,u);let y=e.createBuffer({label:`ulg-phase-dormant`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),b=e.createBuffer({label:`ulg-phase-dormancy-counts`,size:32,usage:Q.STORAGE|Q.INDIRECT|Q.COPY_SRC}),x=e.createBuffer({label:`ulg-phase-dormancy-active-indices`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),S=e.createBuffer({label:`ulg-phase-dormancy-uncertainty-placeholder`,size:16,usage:Q.STORAGE}),C=e.createBuffer({label:`ulg-phase-dormancy-front-placeholder`,size:16,usage:Q.STORAGE}),w=null,T=null,E=0,D=0;function O(n,{stateBuffer:r,thermoBuffer:i,uncertaintyBuffer:a=null,uncertaintyWordOffset:o=0,interfaceFrontBuffer:s=null}){let c=+!!a,l=Math.max(0,Math.trunc(Number(o)||0));(c!==E||l!==D)&&(E=c,D=l,_[5]=c,_[6]=l,e.queue.writeBuffer(m,0,h));let u=a??S,d=s??C;(!w||T[0]!==r||T[1]!==i||T[2]!==u||T[3]!==d)&&(w=e.createBindGroup({layout:p.reset_counts.bindGroupLayout,entries:[m,r,i,v,u,y,b,x,d].map((e,t)=>({binding:t,resource:{buffer:e}}))}),T=[r,i,u,d]),n.setBindGroup(0,w),n.setPipeline(p.reset_counts.pipeline),n.dispatchWorkgroups(1),n.setPipeline(p.classify_phase.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(p.finalize_dispatch.pipeline),n.dispatchWorkgroups(1)}return Object.freeze({dormantBuffer:y,countBuffer:b,activeIndicesBuffer:x,indirectDispatchBuffer:b,indirectDispatchOffset:16,encodeIntoPass:O,encode(e,t){let n=e.beginComputePass({label:`ulg-phase-dormancy`});O(n,t),n.end()},destroy(){for(let e of[m,v,y,b,x,S,C])e.destroy()}})}var yn=`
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
`;function bn({device:e,particleCount:t,temperatureHeaderWords:n=0,temperatureStrideWords:r=24,temperatureWordOffset:i=0,emissivityWordOffset:a=3,flagOutputWord:o=null,flagRowWordOffset:s=0,flagBitMask:c=2,uncertaintyWordOffset:l=null,epsilonFluxWPerM2:u=0,wallTemperaturesK:d=[0,0,0,0,0,0],ambientTemperatureK:f=0}={}){if(!(t>0)||!(u>=0))throw TypeError(`Derived radiation dormancy needs positive particleCount and non-negative epsilonFluxWPerM2`);let p=[`uniform`,`read-only-storage`,`storage`,`storage`,`storage`,`storage`].map((e,t)=>P(t,e)),m=Object.fromEntries([`reset_envelope`,`reduce_envelope`,`classify_radiation`,`finalize_dispatch`].map(t=>[t,re(e,{cacheKey:`ulg-derived-radiation-dormancy-${t}.v2`,label:`ulg-derived-radiation-dormancy-${t}`,code:yn,entryPoint:t,bindings:p})])),h=e.createBuffer({label:`ulg-derived-radiation-dormancy-params`,size:80,usage:Q.UNIFORM|Q.COPY_DST}),g=new ArrayBuffer(80),_=new Uint32Array(g),v=new Float32Array(g);_.set([t,n+i,r,a],0),_.set([o==null?0:o+1,c>>>0,l==null?0:l+1,s>>>0],4),v.set([u,Number(f)>0?Number(f):0,fn,0],8),v.set(d.slice(0,4).map(e=>Number(e)>0?Number(e):0),12),v.set([...d.slice(4,6).map(e=>Number(e)>0?Number(e):0),0,0],16),e.queue.writeBuffer(h,0,g);let y=e.createBuffer({label:`ulg-derived-radiation-dormant`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),b=e.createBuffer({label:`ulg-derived-radiation-dormancy-counts`,size:40,usage:Q.STORAGE|Q.INDIRECT|Q.COPY_SRC}),x=e.createBuffer({label:`ulg-derived-radiation-dormancy-active-indices`,size:Math.max(16,t*4),usage:Q.STORAGE|Q.COPY_SRC}),S=new Map;function C(n,{stateBuffer:r,derivedBuffer:i}){let a=S.get(r)?.get(i);a||(a=e.createBindGroup({layout:m.reset_envelope.bindGroupLayout,entries:[h,r,i,y,b,x].map((e,t)=>({binding:t,resource:{buffer:e}}))}),S.size>8&&S.clear(),S.has(r)||S.set(r,new Map),S.get(r).set(i,a)),n.setBindGroup(0,a),n.setPipeline(m.reset_envelope.pipeline),n.dispatchWorkgroups(1),n.setPipeline(m.reduce_envelope.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(m.classify_radiation.pipeline),n.dispatchWorkgroups(Math.ceil(t/64)),n.setPipeline(m.finalize_dispatch.pipeline),n.dispatchWorkgroups(1)}return Object.freeze({dormantBuffer:y,countBuffer:b,activeIndicesBuffer:x,indirectDispatchBuffer:b,indirectDispatchOffset:16,encodeIntoPass:C,encode(e,t){let n=e.beginComputePass({label:`ulg-derived-radiation-dormancy`});C(n,t),n.end()},destroy(){for(let e of[h,y,b,x])e.destroy()}})}var xn=`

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

`,Sn=new WeakMap,Cn=`peercompute.ulg.sph-phase-carrier-transfer.v2`,wn=F({producerFamily:`sph-phase-carrier-transfer-submitted-work`}),Tn=F({producerFamily:`sph-phase-carrier-output`}),En=`peercompute.ulg.sph-phase-carrier-plan.v2`,Dn=1e-7,On=`no-full-readback`,$={MAP_READ:globalThis.GPUBufferUsage?.MAP_READ??1,COPY_SRC:globalThis.GPUBufferUsage?.COPY_SRC??4,COPY_DST:globalThis.GPUBufferUsage?.COPY_DST??8,STORAGE:globalThis.GPUBufferUsage?.STORAGE??128,UNIFORM:globalThis.GPUBufferUsage?.UNIFORM??64},kn={READ:globalThis.GPUMapMode?.READ??1},An=1347700273,jn=1,Mn=254;function Nn(e,t,{allowLawsQuiescentSingleLane:n=!1}={}){let r=Number(t),i=Number.isSafeInteger(r)&&r>0,a=i?r:0,o=Number(e?.lineageCapacity),s=Number(e?.primaryCapacity),c=Number(e?.phaseLaneCount),l=Number(e?.phaseLaneStride),u=Number(e?.companionStart),d=Number(e?.companionCapacity),f=Number(e?.particleCapacity),p=c===4&&l===o&&u===o&&d===o*(c-1)&&o*c===a,m=n===!0&&c===1&&l===o&&u===o&&d===0&&o===a&&e?.phaseCompanionLanesRequired===!1;return e?.schema===`peercompute.ulg.sph-phase-carrier-plan.v2`&&i&&e?.status===`phase-lane-capacity-ready`&&Number.isSafeInteger(o)&&o>0&&Number.isSafeInteger(s)&&s===o&&Number.isSafeInteger(c)&&Number.isSafeInteger(l)&&Number.isSafeInteger(u)&&Number.isSafeInteger(d)&&Number.isSafeInteger(f)&&f===a&&(p||m)?{accepted:!0,status:`phase-carrier-plan-admitted`,lineageCapacity:o,primaryCapacity:s,phaseLaneCount:c,phaseLaneStride:l,companionStart:u,companionCapacity:d,particleCapacity:f}:{accepted:!1,status:`phase-carrier-plan-rejected`,lineageCapacity:0,primaryCapacity:0,phaseLaneCount:0,phaseLaneStride:0,companionStart:0,companionCapacity:0,particleCapacity:a}}function Pn({sphParticleState:e,mlsMpmParticleState:t,thermalMaterialTable:n,mechanicsMaterialTable:r,phaseCarrierPlan:i}){if(e?.schema!==`peercompute.ulg.sph-gpu-particle-buffer.v0`)throw TypeError(`Phase-carrier transfer requires a packed SPH particle state`);if(t?.schema!==`peercompute.ulg.mls-mpm-gpu-particle-buffer.v0`)throw TypeError(`Phase-carrier transfer requires a packed MLS-MPM particle state`);if(e.particleCount!==t.particleCount)throw RangeError(`Phase-carrier transfer requires matching particle counts`);if(!(n?.segments instanceof Float32Array))throw TypeError(`Phase-carrier transfer requires a packed thermal segment table`);if(!(n?.records instanceof Float32Array))throw TypeError(`Phase-carrier transfer requires packed thermal material records for the pressure carrier law`);if(r?.schema!==`peercompute.ulg.mls-mpm-mechanics-material-table.v0`)throw TypeError(`Phase-carrier transfer requires a mechanics material table`);let a=Nn(i||e.phaseCarrierPlan,e.particleCount);if(!a.accepted)throw RangeError(`Phase-carrier transfer rejected an invalid fixed phase-lane plan`);return a}function Fn(e,t,n,r=0){return fe(e.createBuffer({label:t,size:Math.max(4,n),usage:$.STORAGE|r}),e)}function In(e,t,n,r=0){let i=Fn(e,t,n.byteLength,$.COPY_DST|r);try{n.byteLength>0&&e.queue.writeBuffer(i,0,n)}catch(e){try{i.destroy?.()}catch{}throw e}return i}function Ln(e,t){let n=C(t),r=e.segments,i=t.records.subarray(0,t.phaseRecordCount*12),a=n>0?t.records.subarray(n*4):new Float32Array,o=e.records,s=new Float32Array(r.length+i.length+o.length+a.length);return s.set(r,0),s.set(i,r.length),s.set(o,r.length+i.length),s.set(a,r.length+i.length+o.length),{values:s,thermalSegmentCount:Math.floor(r.length/12),mechanicsRecordCount:Math.floor(i.length/12),materialRecordCount:Math.floor(o.length/8),thermalOffsetVec4:0,mechanicsOffsetVec4:Math.floor(r.length/4),materialRecordOffsetVec4:Math.floor((r.length+i.length)/4)}}function Rn(e,t){let n=Ln(e,t),r=e.explicitVaporizationRecords instanceof Float32Array?e.explicitVaporizationRecords:new Float32Array;if(r.length%8!=0)throw RangeError(`explicit vaporization records use stride 8`);let i=new Float32Array(n.values.length+r.length);i.set(n.values,0),i.set(r,n.values.length);let a=n.materialRecordOffsetVec4+n.materialRecordCount*2;return{...n,values:i,gasRecordCount:n.values.length/4-a,vaporizationOffsetVec4:n.values.length/4,vaporizationRecordCount:r.length/8}}var zn=new WeakMap;function Bn(e){let t=zn.get(e);return t||(t=In(e,`ulg-sph-phase-carrier-transfer-interface-front-absent`,new Uint32Array(24)),zn.set(e,t)),t}function Vn(e,t){let n=e||null,r=Number(n?.epoch),i=Number(n?.headerWords),a=Number(n?.rowWords);return!n?.buffer||R(n.buffer)!==t||!Number.isSafeInteger(r)||r<=0||r>=2**29||!Number.isSafeInteger(i)||i<0||!Number.isSafeInteger(a)||a<24?null:Object.freeze({buffer:n.buffer,epoch:r,headerWords:i,rowWords:a})}function Hn({particleCount:e,plan:t,closure:n,absolutePressureAuthority:r=!1,interfaceFront:i=null}){let a=new ArrayBuffer(96),o=new DataView(a);return o.setUint32(0,e,!0),o.setUint32(4,t.lineageCapacity,!0),o.setUint32(8,t.phaseLaneCount,!0),o.setUint32(12,t.phaseLaneStride,!0),o.setUint32(16,n.thermalSegmentCount,!0),o.setUint32(20,n.mechanicsRecordCount,!0),o.setUint32(24,n.thermalOffsetVec4,!0),o.setUint32(28,n.mechanicsOffsetVec4,!0),o.setUint32(32,Mn,!0),o.setFloat32(36,Dn,!0),o.setFloat32(40,2e-4,!0),o.setFloat32(44,1e-20,!0),o.setUint32(48,n.materialRecordCount,!0),o.setUint32(52,n.materialRecordOffsetVec4,!0),o.setUint32(56,+(r===!0),!0),o.setFloat32(60,0,!0),o.setUint32(64,+!!i,!0),o.setUint32(68,i?i.epoch:0,!0),o.setUint32(72,i?i.headerWords:0,!0),o.setUint32(76,i?i.rowWords:0,!0),o.setUint32(80,n.gasRecordCount??0,!0),o.setUint32(84,n.vaporizationOffsetVec4??0,!0),o.setUint32(88,n.vaporizationRecordCount??0,!0),a}function Un(e){return new Uint32Array([An,jn,0,0,0,0,0,4294967295,0,0,0,0,0,0,0,0])}var Wn=`
${xn}
${v}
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
`,Gn=(()=>{let e=Wn.indexOf(`fn skin_front_conversion(source_index: u32) -> FrontConversion {`),t=Wn.indexOf(`
fn `,e+10);if(e<0||t<0)throw Error(`Unable to build compact-8 phase carrier transfer WGSL`);return(Wn.slice(0,e)+`fn skin_front_conversion(source_index: u32) -> FrontConversion {
  return FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
}`+Wn.slice(t)).replace(`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;
`,``)})(),Kn=Wn.replace(`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;`,`@group(0) @binding(9) var<storage, read> interface_front: array<u32>;
@group(0) @binding(10) var<storage, read> phase_dormant: array<u32>;`).replace(`fn front_conversion(source_index: u32) -> FrontConversion {
`,`fn front_conversion(source_index: u32) -> FrontConversion {
  if (source_index < arrayLength(&phase_dormant) && phase_dormant[source_index] != 0u) {
    return FrontConversion(0u, 0u, 0u, 0.0, 0.0, 0.0, 0.0, vec3<f32>(0.0), vec3<f32>(0.0));
  }
`),qn=new WeakMap;function Jn({device:e,particleCount:t,thermalMaterialTable:n,absolutePressureAuthority:r,resolvedInterfaceFront:i,epsilonK:a}){let o=I(e),s=qn.get(o);s||(s=new Map,qn.set(o,s));let c=_n(n,{absolutePressureAuthority:r}),l=!!i?.buffer,u=l?i.headerWords>>>0:0,d=l?i.rowWords>>>0:0,f=Math.max(Number(a)||0,.001),p=c.map(e=>`${e.materialId}:${e.meltTemperatureK.toFixed(4)}:${e.boilTemperatureK.toFixed(4)}`).join(`,`),m=`${t}|${f}|${+!!l}|${u}|${d}|${p}`,h=s.get(m);if(!h){if(s.size>=16){for(let e of s.values())e.destroy();s.clear()}h=vn({device:o,particleCount:t,phaseWindows:c,epsilonK:f,frontEnabled:l,frontHeaderWords:u,frontRowWords:d,frontEpoch:4294967295}),s.set(m,h)}return h}function Yn(e){if(!e||typeof e!=`object`)throw TypeError(`phase-carrier runtime allocation ownership requires the exact device`);let t=new Set,n=qn.get(I(e));if(n instanceof Map)for(let e of n.values())for(let n of[e?.dormantBuffer,e?.countBuffer,e?.activeIndicesBuffer,e?.indirectDispatchBuffer])n&&typeof n==`object`&&typeof n.destroy==`function`&&t.add(n);return Object.freeze({schema:`peercompute.ulg.sph-phase-carrier-transfer-runtime-allocation-ownership.v0`,status:`phase-carrier-transfer-runtime-allocation-ownership-complete`,allocationCount:t.size,buffers:Object.freeze([...t])})}async function Xn(e,t,n,r){let i=e.createBuffer({label:r,size:Math.max(4,n),usage:$.MAP_READ|$.COPY_DST}),a=e.createCommandEncoder();a.copyBufferToBuffer(t,0,i,0,n),e.queue.submit([a.finish()]),await i.mapAsync(kn.READ);let o=i.getMappedRange().slice(0);return i.unmap(),i.destroy?.(),o}function Zn({device:e,sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:r,mechanicsMaterialTable:i,phaseCarrierPlan:a=t?.phaseCarrierPlan,sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c,absolutePressureAuthority:l=!1,interfacePhaseFront:u=null,phaseDormancy:d=null,retainOutputParticleBuffers:f=!1,readbackMode:p=On}={},m=null){if(m!==$n&&w({sphParticleState:t,sourceStateBuffer:o,sourceThermoBuffer:s},`Phase-carrier transfer`),!e?.createBuffer||!e.queue?.writeBuffer)throw TypeError(`Phase-carrier transfer requires a WebGPU-like device`);let h=Pn({sphParticleState:t,mlsMpmParticleState:n,thermalMaterialTable:r,mechanicsMaterialTable:i,phaseCarrierPlan:a});for(let[t,n]of Object.entries({sourceStateBuffer:o,sourceThermoBuffer:s,sourceMechanicsBuffer:c}))if(!n||R(n)!==e)throw TypeError(`Phase-carrier transfer ${t} must belong to the runtime device`);let g=Vn(u,e),_=Number(e?.limits?.maxStorageBuffersPerShaderStage??0),v=_>0&&_<10&&!g?.buffer,y=!v&&(_===0||_>=10)&&d&&Number.isFinite(Number(d.epsilonK))&&Number(d.epsilonK)>=0?Number(d.epsilonK):null,x=y==null?null:Jn({device:e,particleCount:t.particleCount,thermalMaterialTable:r,absolutePressureAuthority:l,resolvedInterfaceFront:g,epsilonK:y}),S=[],C=e=>(e&&S.push(e),e),D=typeof globalThis.GPUDevice==`function`&&e instanceof globalThis.GPUDevice,O=new WeakMap,k=(t,n,r,i)=>{let a=Math.max(4,r),o=fe(ie(e,{bucketKey:t,label:n,size:a,usage:i}),e);return O.set(o,{bucketKey:t,size:a,usage:i}),o},ee=!1,{closureBuffer:A,evidenceValues:te,evidenceBuffer:oe,stateByteLength:F,thermoByteLength:se,mechanicsByteLength:ce,outStateBuffer:le,outThermoBuffer:L,outMechanicsBuffer:ue,paramsBuffer:de,preflightPipeline:pe,applyPipeline:me,preflightBindGroup:_e,applyBindGroup:ve,workgroups:ye}=(()=>{try{let a,u;if(D&&r&&typeof r==`object`&&i&&typeof i==`object`){let t=I(e),n=Sn.get(t);n||(n=new WeakMap,Sn.set(t,n));let o=n.get(r);o||(o=new WeakMap,n.set(r,o));let s=o.get(i);if(!s){let t=Rn(r,i);s={closure:t,closureBuffer:In(e,`ulg-sph-phase-carrier-transfer-closure-rows`,t.values)},o.set(i,s)}a=s.closure,u=s.closureBuffer,ee=!0}else a=Rn(r,i),u=C(In(e,`ulg-sph-phase-carrier-transfer-closure-rows`,a.values));let d=Un(h.lineageCapacity),f=$.STORAGE|$.COPY_DST|$.COPY_SRC,p=C(D?(()=>{let t=k(`ulg-sph-phase-carrier-transfer-evidence`,`ulg-sph-phase-carrier-transfer-evidence`,d.byteLength,f);return e.queue.writeBuffer(t,0,d),t})():In(e,`ulg-sph-phase-carrier-transfer-evidence`,d,$.COPY_SRC)),m=t.particleCount*T*Float32Array.BYTES_PER_ELEMENT,_=t.particleCount*b*Float32Array.BYTES_PER_ELEMENT,y=n.particleCount*E*Float32Array.BYTES_PER_ELEMENT,S=$.STORAGE|$.COPY_SRC|$.COPY_DST,w=C(D?k(`ulg-sph-phase-carrier-transfer-state`,`ulg-sph-phase-carrier-transfer-state`,m,S):Fn(e,`ulg-sph-phase-carrier-transfer-state`,m,$.COPY_SRC)),O=C(D?k(`ulg-sph-phase-carrier-transfer-thermo`,`ulg-sph-phase-carrier-transfer-thermo`,_,S):Fn(e,`ulg-sph-phase-carrier-transfer-thermo`,_,$.COPY_SRC)),A=C(D?k(`ulg-sph-phase-carrier-transfer-mechanics`,`ulg-sph-phase-carrier-transfer-mechanics`,y,S):Fn(e,`ulg-sph-phase-carrier-transfer-mechanics`,y,$.COPY_SRC)),te=$.UNIFORM|$.COPY_DST,ne=C(D?k(`ulg-sph-phase-carrier-transfer-params`,`ulg-sph-phase-carrier-transfer-params`,96,te):e.createBuffer({label:`ulg-sph-phase-carrier-transfer-params`,size:96,usage:te}));e.queue.writeBuffer(ne,0,Hn({particleCount:t.particleCount,plan:h,closure:a,absolutePressureAuthority:l,interfaceFront:g}));let j=[P(0,`read-only-storage`),P(1,`read-only-storage`),P(2,`read-only-storage`),P(3,`read-only-storage`),P(4,`storage`),P(5,`storage`),P(6,`storage`),P(7,`storage`),P(8,`uniform`),...v?[]:[P(9,`read-only-storage`)],...x?[P(10,`read-only-storage`)]:[]],M=v?Gn:x?Kn:Wn,ie=v?`.compact8`:x?`.g4phase1`:``,N=re(e,{cacheKey:`ulg-sph-phase-carrier-transfer.v4.preflight${ie}`,label:`ulg-sph-phase-carrier-transfer-preflight`,code:M,entryPoint:`preflight`,bindings:j}),oe=re(e,{cacheKey:`ulg-sph-phase-carrier-transfer.v4.apply${ie}`,label:`ulg-sph-phase-carrier-transfer-apply`,code:M,entryPoint:`apply_transfer`,bindings:j}),F=[{binding:0,resource:{buffer:o}},{binding:1,resource:{buffer:s}},{binding:2,resource:{buffer:c}},{binding:3,resource:{buffer:u}},{binding:4,resource:{buffer:w}},{binding:5,resource:{buffer:O}},{binding:6,resource:{buffer:A}},{binding:7,resource:{buffer:p}},{binding:8,resource:{buffer:ne}},...v?[]:[{binding:9,resource:{buffer:g?.buffer||Bn(e)}}],...x?[{binding:10,resource:{buffer:x.dormantBuffer}}]:[]],se=ae(e,{label:`ulg-sph-phase-carrier-preflight`,layout:N.bindGroupLayout,entries:F}),ce=ae(e,{label:`ulg-sph-phase-carrier-apply`,layout:oe.bindGroupLayout,entries:F});return{closureBuffer:u,evidenceValues:d,evidenceBuffer:p,stateByteLength:m,thermoByteLength:_,mechanicsByteLength:y,outStateBuffer:w,outThermoBuffer:O,outMechanicsBuffer:A,paramsBuffer:ne,preflightPipeline:N,applyPipeline:oe,preflightBindGroup:se,applyBindGroup:ce,workgroups:Math.max(1,Math.ceil(h.lineageCapacity/64))}}catch(e){let t=new Set;for(let e of[...S].reverse())if(!(!e||t.has(e))){try{e.destroy?.()}catch{}t.add(e)}throw e}})(),z=!1,xe=!1,B=!1,V=null,H=null,U=new Set,W=t=>{if(!t||U.has(t))return;if(ee&&t===A){U.add(t);return}let n=O.get(t);n?ne(e,t,n):t.destroy?.(),U.add(t)},Se=Object.freeze({state:le,thermo:L,mechanics:ue}),Ce={state:!1,thermo:!1,mechanics:!1},we=({state:e=!1,thermo:t=!1,mechanics:n=!1}={})=>{let r={state:e,thermo:t,mechanics:n};if(!Object.values(r).some(e=>e===!0))return!1;let i=null;for(let e=0;e<2;e+=1)for(let[e,t]of Object.entries(Se))if(!(r[e]!==!0||Ce[e]))try{if(W(t),Ce[e]=!0,H){let t=`owns${e[0].toUpperCase()}${e.slice(1)}Buffer`;H[t]=!1}}catch(e){i??=e}let a=Object.values(Ce).every(Boolean);if(a&&W(oe),xe=a,Object.entries(r).every(([e,t])=>t!==!0||Ce[e]===!0))return!0;throw i||Error(`Phase-carrier retained output component destruction was incomplete`)},G=()=>xe?!0:we({state:!0,thermo:!0,mechanics:!0}),Te=()=>{if(z)return;let e=null;for(let t of[A,...f?[]:[oe],de])try{W(t)}catch(t){e??=t}if(!f)try{G()}catch(t){e??=t}if(e)throw e;z=!0};return H={schema:Cn,status:`phase-carrier-transfer-submitted`,backend:`webgpu`,encodedDispatchCount:2,particleCount:t.particleCount,phaseCarrierPlan:{...a},lineageCapacity:h.lineageCapacity,primaryCapacity:h.primaryCapacity,phaseLaneCount:h.phaseLaneCount,phaseLaneStride:h.phaseLaneStride,companionStart:h.companionStart,lineageCount:h.lineageCapacity,interfacePhaseFrontConsumed:!!g,interfacePhaseFrontEpoch:g?.epoch??0,state:new Float32Array,thermo:new Float32Array,mechanics:new Float32Array,evidence:null,evidenceBuffer:f?oe:null,stateBuffer:f?le:null,thermoBuffer:f?L:null,mechanicsBuffer:f?ue:null,ownsStateBuffer:f,ownsThermoBuffer:f,ownsMechanicsBuffer:f,stateBufferByteLength:F,thermoBufferByteLength:se,mechanicsBufferByteLength:ce,retainedOutputParticleBuffers:f,readbackMode:p,fullReadbackPerformed:p!==On,fullParticleReadbackPerformed:p!==On,fullParticleReadbackFree:p===On,...he(p===On?{scope:`sph-phase-carrier-transfer-webgpu`,mapAsyncCount:0,readbackBytes:0}:{scope:`sph-phase-carrier-transfer-webgpu`,complete:!1,unknownSources:[`full-readback-pending`]}),failClosedPolicy:`global-layout-copy-through-lineage-local-invalid-copy-through`,conservationPolicy:`mass-momentum-first-moment-total-energy-with-phase-rest-volume-materialization-and-relative-kinetic-thermalization`,destroyOutputParticleBufferComponents:f?we:null,destroyOutputParticleBuffers:f?({queueOrderedFinalConsumer:t=null}={})=>{if(xe)return!0;if(B)return V??!0;let n=H.queueOrderedCleanupClaim??null;if(t&&n){B=!0;try{let r=j(e,G,{queueOrderedFinalConsumer:t,producerClaim:n,producerOutput:H,producerFamily:`sph-phase-carrier-output`});V=!0,H.outputParticleBufferCleanupReceipt=r,H.outputParticleBufferCleanupStatus=r.status,H.outputParticleBufferQueueCompletionMethod=r.queueCompletionMethod}catch(e){throw e?.code===`ERR_QUEUE_ORDERED_CLEANUP_UNAUTHORIZED`&&(B=!1),e}return!0}if(n)try{N(n,e,{producerOutput:H,cleanup:G})}catch{}return B=!0,V=M(e,G),ge(H,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-output-buffer-cleanup`}),H.outputParticleBufferCleanupStatus=`submitted-output-cleanup-deferred-after-host-queue-fence`,H.outputParticleBufferQueueCompletionMethod=`gpu-queue-on-submitted-work-done`,V??!0}:null,phaseDormancy:x?Object.freeze({schema:`ulg.schroeder-phase-dormancy.v1`,epsilonK:y,predicate:`pure-phase-distance-from-transition-and-front`,countBuffer:x.countBuffer,dormantBuffer:x.dormantBuffer,activeIndicesBuffer:x.activeIndicesBuffer,indirectDispatchBuffer:x.indirectDispatchBuffer,indirectDispatchOffset:x.indirectDispatchOffset??16}):null,scientificValidation:!1,phaseChangeValidation:!1,fullPhysicsValidation:!1},{schema:`peercompute.ulg.sph-phase-carrier-transfer-encoder-stage.v2`,status:`phase-carrier-transfer-encoder-stage-ready`,encodedDispatchCount:x?5:2,result:H,stateBuffer:le,thermoBuffer:L,mechanicsBuffer:ue,evidenceBuffer:oe,stateBufferByteLength:F,thermoBufferByteLength:se,mechanicsBufferByteLength:ce,evidenceBufferByteLength:te.byteLength,encode(n){if(x){let r=!!(typeof n.copyBufferToBuffer==`function`&&x.indirectDispatchBuffer&&x.lineageActiveIndicesBuffer&&d?.useIndirectDispatch===!0);r&&(n.copyBufferToBuffer(o,0,le,0,F),n.copyBufferToBuffer(s,0,L,0,se),n.copyBufferToBuffer(c,0,ue,0,ce));let i=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer`});x.encodeIntoPass(i,{stateBuffer:o,thermoBuffer:s,uncertaintyBuffer:d?.uncertaintyBuffer??null,uncertaintyWordOffset:d?.uncertaintyWordOffset??0,interfaceFrontBuffer:g?.buffer??null}),i.setPipeline(pe.pipeline),i.setBindGroup(0,_e),r&&typeof i.dispatchWorkgroupsIndirect==`function`?i.dispatchWorkgroupsIndirect(x.indirectDispatchBuffer,x.indirectDispatchOffset??16):i.dispatchWorkgroups(ye),i.setPipeline(me.pipeline),i.setBindGroup(0,ve),r&&typeof i.dispatchWorkgroupsIndirect==`function`?i.dispatchWorkgroupsIndirect(x.indirectDispatchBuffer,x.indirectDispatchOffset??16):i.dispatchWorkgroups(ye),i.end(),be(n,e,`phase`,x.countBuffer,{epsilon:y});let a=globalThis.__ulgPhaseDormancy??={encodes:0};a.encodes+=1,a.device=e,a.stage=x,a.epsilonK=y,a.particleCount=t.particleCount;return}let r=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer-preflight`});r.setPipeline(pe.pipeline),r.setBindGroup(0,_e),r.dispatchWorkgroups(ye),r.end();let i=n.beginComputePass({label:`ulg-sph-phase-carrier-transfer-apply`});i.setPipeline(me.pipeline),i.setBindGroup(0,ve),i.dispatchWorkgroups(ye),i.end()},cleanupSubmittedWork:Te,cleanupRetainedOutput:G,cleanupRetainedOutputComponents:we}}var Qn=new WeakMap,$n=Object.freeze({});function er(e,t,n){let r=t?.thermalSeal;if(!n||!r?.exactEnergy||typeof r.validate!=`function`||!t.sourceRead?.read)throw TypeError(`Ledger phase transfer requires a captured thermal energy record`);if(r.validate(),r.output?.stateBuffer!==e.sourceStateBuffer||r.output?.thermoBuffer!==e.sourceThermoBuffer)throw TypeError(`Ledger phase transfer input differs from its genuine thermal output`);if(t.massRead!=null&&(t.massRead.rowCount!==r.exactEnergy.rowCount||t.massRead.format!==r.exactEnergy.format))throw TypeError(`Ledger phase transfer mass rows differ from its energy record`)}function tr(e,t){let n=Qn.get(t);if(!n||n.result!==e)throw Error(`Unknown phase-transfer source capture`);return n.validate(),n}async function nr(e={}){let n=e.postMechanicsSourceCapture??null;if(n){if(Qn.has(n))throw Error(`Phase-transfer source capture cannot replay`);if(Qn.set(n,null),e.retainOutputParticleBuffers!==!0)throw Error(`Phase capture requires retained outputs`)}let r=n?{device:e.device,sphParticleState:e.sphParticleState,thermalMaterialTable:e.thermalMaterialTable,mechanicsMaterialTable:e.mechanicsMaterialTable,mlsMpmParticleState:e.mlsMpmParticleState,sourceStateBuffer:e.sourceStateBuffer,sourceThermoBuffer:e.sourceThermoBuffer,sourceMechanicsBuffer:e.sourceMechanicsBuffer}:null,i=e.exactThermalResult!=null||e.exactReactionResult!=null,a=e.exactLedger??null;if(a){if(i)throw TypeError(`A phase transfer is either exact-rational or ledger, not both`);er(e,a,n)}let o=i?await(await t(async()=>{let{prepareSphExactPhaseCarrierStage:e}=await import(`./sphRetiredExactStubs-B1JrsT3Y.js`);return{prepareSphExactPhaseCarrierStage:e}},[],import.meta.url)).prepareSphExactPhaseCarrierStage(e):Zn(e,a?$n:null),s=null;if(a){let n=e.phaseCarrierPlan??e.sphParticleState?.phaseCarrierPlan;try{s=(await t(async()=>{let{createSphExactPhaseLedgerReconcileStage:e}=await import(`./sphExactPhaseLedgerReconcileGpu-DzyFLmp4.js`);return{createSphExactPhaseLedgerReconcileStage:e}},[],import.meta.url)).createSphExactPhaseLedgerReconcileStage({device:e.device,lineageCount:Number(n?.lineageCapacity),laneStride:Number(n?.phaseLaneStride),particleCount:e.sphParticleState.particleCount,inputStateBuffer:e.sourceStateBuffer,outStateBuffer:o.stateBuffer,outThermoBuffer:o.thermoBuffer,outMechanicsBuffer:o.mechanicsBuffer,massRead:a.massRead??a.sourceRead.read,energy:a.thermalSeal.exactEnergy})}catch(e){throw o.cleanupSubmittedWork(),o.cleanupRetainedOutput?.(),e}}let{device:c,retainOutputParticleBuffers:l=!1,queueOrderedProducerClaims:u=[]}=e,d=o.result.readbackMode===On,f=Array.isArray(u)?u:[],p=d&&f.length>0,m=null,h=null,g=null,_=null;try{let e=c.createCommandEncoder();o.encode(e),s?.encode(e);let t=e.finish();if(p)try{l&&(g=A(Tn,c,{producerOutput:o.result,cleanup:o.cleanupRetainedOutput}),Object.defineProperty(o.result,"queueOrderedCleanupClaim",{value:g,enumerable:!1})),m=A(wn,c,{producerOutput:o,cleanup:o.cleanupSubmittedWork}),h=te(c,[t],{finalConsumerOwner:o,producerClaims:[...f,m]})}catch(e){throw m&&N(m,c,{producerOutput:o,cleanup:o.cleanupSubmittedWork}),g&&N(g,c,{producerOutput:o.result,cleanup:o.cleanupRetainedOutput}),e}else c.queue.submit([t]);o.markSubmitted?.(),s&&y(a.sourceRead,[o.stateBuffer,o.thermoBuffer],{mechanicsBuffers:[o.mechanicsBuffer]}),_=s?.commit()??null}catch(e){throw _||s?.abandon(),e}if(!d){let[e,t,n,r]=await Promise.all([Xn(c,o.stateBuffer,o.stateBufferByteLength,`ulg-phase-transfer-state-readback`),Xn(c,o.thermoBuffer,o.thermoBufferByteLength,`ulg-phase-transfer-thermo-readback`),Xn(c,o.mechanicsBuffer,o.mechanicsBufferByteLength,`ulg-phase-transfer-mechanics-readback`),Xn(c,o.evidenceBuffer,o.evidenceBufferByteLength,`ulg-phase-transfer-evidence-readback`)]);o.result.state=new Float32Array(e),o.result.thermo=new Float32Array(t),o.result.mechanics=new Float32Array(n),o.result.evidence=new Uint32Array(r),Object.assign(o.result,he({scope:`sph-phase-carrier-transfer-webgpu`,mapAsyncCount:4,readbackBytes:Math.max(4,o.stateBufferByteLength)+Math.max(4,o.thermoBufferByteLength)+Math.max(4,o.mechanicsBufferByteLength)+Math.max(4,o.evidenceBufferByteLength)})),o.result.invalidLineageCount=o.result.evidence[6],o.result.interfaceFrontConversionCount=o.result.evidence[8],o.result.explicitFusionConversionCount=o.result.evidence[9],o.result.explicitBoilingConversionCount=o.result.evidence[10],o.result.firstInvalidLineage=o.result.evidence[7]===4294967295?null:o.result.evidence[7],o.result.status=o.result.evidence[2]&1?`phase-carrier-transfer-failed-closed`:o.result.evidence[6]>0?`phase-carrier-transfer-complete-with-rejected-lineages`:`phase-carrier-transfer-complete`}if(d)if(p){Object.defineProperty(o.result,"queueOrderedFinalConsumerCapability",{value:h,enumerable:!1});try{let e=j(c,o.cleanupSubmittedWork,{queueOrderedFinalConsumer:h,producerClaim:m,producerOutput:o,producerFamily:`sph-phase-carrier-transfer-submitted-work`});Object.assign(o.result,{submittedWorkCleanupReceipt:e,submittedWorkCleanupStatus:e.status,submittedWorkCleanupHostQueueFenceCount:e.hostQueueFenceCount,submittedWorkCleanupMethod:e.queueCompletionMethod})}catch(e){M(c,o.cleanupSubmittedWork),ge(o.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-submitted-work-cleanup-retry`}),Object.assign(o.result,{submittedWorkCleanupStatus:`queue-ordered-local-cleanup-retry-deferred-after-host-queue-fence`,submittedWorkCleanupError:e instanceof Error?e.message:String(e),submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`})}}else M(c,o.cleanupSubmittedWork),ge(o.result,{hostQueueFenceCount:1,deferredCleanupHostQueueFenceCount:1},{source:`phase-carrier-submitted-work-cleanup`}),Object.assign(o.result,{submittedWorkCleanupStatus:`submitted-work-cleanup-deferred-after-host-queue-fence`,submittedWorkCleanupHostQueueFenceCount:1,submittedWorkCleanupMethod:`gpu-queue-on-submitted-work-done`});else o.cleanupSubmittedWork();if(l||(o.result.stateBuffer=null,o.result.thermoBuffer=null,o.result.mechanicsBuffer=null),n){let e=Rt(o.result,r,{onLastRelease:o.exactPhase?()=>{Promise.all([o.releaseSource(),o.releaseInventory(),o.releaseQuantityStorage()]).catch(()=>{})}:_?()=>{s.releaseUnadopted(_).catch(()=>{})}:null});if(Qn.set(n,o.exactPhase?Object.freeze({...e,exactPhase:o.exactPhase,validate(){return e.validate(),o.validateOutput(),!0}}):_?Object.freeze({...e,exactLedgerPhase:_,sourceParticleRead:a.sourceRead,phaseValidationBuffer:o.evidenceBuffer,validate(){if(e.validate(),o.result.evidenceBuffer!==o.evidenceBuffer)throw TypeError(`Captured phase validation buffer was replaced`);return!0}}):e),o.exactPhase)try{await o.completeInventory(o.result,n)}catch(t){Qn.delete(n),e.release();let r=o.abandon();throw r.catch(()=>{}),t.exactPhaseCleanupCompletion=r,t}}return o.result}function rr(e){let t=e?.result||e,n=Object.fromEntries([`state`,`thermo`,`mechanics`].map(n=>{let r=t?.[`${n}Buffer`]||e?.[`${n}Buffer`]||null,i=`owns${n[0].toUpperCase()}${n.slice(1)}Buffer`,a=t?.componentOwnership?.[n]??t?.bufferOwnership?.[n];return[i,r?typeof t?.[i]==`boolean`?t[i]:typeof a==`boolean`?a:!(a===`borrowed`||a===`external`):!1]}));return{stateBuffer:t?.stateBuffer||e?.stateBuffer||null,thermoBuffer:t?.thermoBuffer||e?.thermoBuffer||null,mechanicsBuffer:t?.mechanicsBuffer||e?.mechanicsBuffer||null,stateBufferByteLength:t?.stateBufferByteLength||e?.stateBufferByteLength||0,thermoBufferByteLength:t?.thermoBufferByteLength||e?.thermoBufferByteLength||0,mechanicsBufferByteLength:t?.mechanicsBufferByteLength||e?.mechanicsBufferByteLength||0,destroyOutputParticleBuffers:t?.destroyOutputParticleBuffers||e?.destroyOutputParticleBuffers||null,destroyOutputParticleBufferComponents:t?.destroyOutputParticleBufferComponents||e?.destroyOutputParticleBufferComponents||null,queueOrderedRetainedOutputFinalConsumerCapability:t?.queueOrderedRetainedOutputFinalConsumerCapability??null,...n}}export{ut as A,ze as B,ln as C,Ot as D,tn as E,qe as F,Fe as H,Je as I,ke as L,ft as M,dt as N,Et as O,Ue as P,Re as R,Bt as S,Qt as T,Pe as U,Le as V,Nt as _,Bn as a,$t as b,Vn as c,nr as d,Yn as f,bn as g,xn as h,Zn as i,mt as j,Xe as k,tr as l,Nn as m,En as n,Ln as o,Wn as p,Cn as r,Rn as s,Dn as t,rr as u,cn as v,dn as w,en as x,Rt as y,Ne as z};
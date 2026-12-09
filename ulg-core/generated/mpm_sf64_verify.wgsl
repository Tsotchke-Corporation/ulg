// ---- Eshkol v1.4.0 Bit-Exact IEEE-754 Binary64 Softfloat (sf64) ----
fn u64_add(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let lo = a.x + b.x;
  return vec2<u32>(lo, a.y + b.y + select(0u, 1u, lo < a.x));
}
fn u64_sub(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  return vec2<u32>(a.x - b.x, a.y - b.y - select(0u, 1u, a.x < b.x));
}
fn u64_lt(a: vec2<u32>, b: vec2<u32>) -> bool {
  return a.y < b.y || (a.y == b.y && a.x < b.x);
}
fn u64_zero(a: vec2<u32>) -> bool { return (a.x | a.y) == 0u; }
fn u64_shl(a: vec2<u32>, n: u32) -> vec2<u32> {
  if (n == 0u) { return a; }
  if (n >= 64u) { return vec2<u32>(0u, 0u); }
  if (n >= 32u) { return vec2<u32>(0u, a.x << (n - 32u)); }
  return vec2<u32>(a.x << n, (a.y << n) | (a.x >> (32u - n)));
}
fn u64_shr(a: vec2<u32>, n: u32) -> vec2<u32> {
  if (n == 0u) { return a; }
  if (n >= 64u) { return vec2<u32>(0u, 0u); }
  if (n >= 32u) { return vec2<u32>(a.y >> (n - 32u), 0u); }
  return vec2<u32>((a.x >> n) | (a.y << (32u - n)), a.y >> n);
}
fn u64_shr_jam(a: vec2<u32>, n: u32) -> vec2<u32> {
  if (n == 0u) { return a; }
  if (n >= 64u) { return vec2<u32>(select(0u, 1u, !u64_zero(a)), 0u); }
  let r = u64_shr(a, n);
  let back = u64_shl(r, n);
  return vec2<u32>(r.x | select(0u, 1u, back.x != a.x || back.y != a.y), r.y);
}
fn u64_clz(a: vec2<u32>) -> u32 {
  if (a.y != 0u) { return countLeadingZeros(a.y); }
  return 32u + countLeadingZeros(a.x);
}
fn mul32(a: u32, b: u32) -> vec2<u32> {
  let a0 = a & 0xFFFFu; let a1 = a >> 16u;
  let b0 = b & 0xFFFFu; let b1 = b >> 16u;
  let p00 = a0 * b0; let p01 = a0 * b1; let p10 = a1 * b0; let p11 = a1 * b1;
  let mid = (p00 >> 16u) + (p01 & 0xFFFFu) + (p10 & 0xFFFFu);
  return vec2<u32>((p00 & 0xFFFFu) | (mid << 16u), p11 + (p01 >> 16u) + (p10 >> 16u) + (mid >> 16u));
}
struct U128 { hi: vec2<u32>, lo: vec2<u32> };
fn mul64(a: vec2<u32>, b: vec2<u32>) -> U128 {
  let p0 = mul32(a.x, b.x); let p1 = mul32(a.x, b.y);
  let p2 = mul32(a.y, b.x); let p3 = mul32(a.y, b.y);
  let t1 = p0.y + p1.x; let w1 = t1 + p2.x;
  let c1 = select(0u, 1u, t1 < p0.y) + select(0u, 1u, w1 < t1);
  let t2 = p1.y + p2.y; let t3 = t2 + p3.x; let w2 = t3 + c1;
  let c2 = select(0u, 1u, t2 < p1.y) + select(0u, 1u, t3 < t2) + select(0u, 1u, w2 < t3);
  return U128(vec2<u32>(w2, p3.y + c2), vec2<u32>(p0.x, w1));
}
fn f64_exp(a: vec2<u32>) -> u32 { return (a.y >> 20u) & 0x7FFu; }
fn f64_frac(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y & 0xFFFFFu); }
fn f64_neg_bit(a: vec2<u32>) -> bool { return (a.y >> 31u) != 0u; }
fn f64_is_nan(a: vec2<u32>) -> bool { return f64_exp(a) == 0x7FFu && !u64_zero(f64_frac(a)); }
fn f64_is_zero(a: vec2<u32>) -> bool { return a.x == 0u && (a.y & 0x7FFFFFFFu) == 0u; }
fn f64_nan(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  if (f64_is_nan(a)) { return vec2<u32>(a.x, a.y | 0x80000u); }
  return vec2<u32>(b.x, b.y | 0x80000u);
}
fn f64_signed(neg: bool, bits_hi: u32) -> vec2<u32> { return vec2<u32>(0u, bits_hi | select(0u, 0x80000000u, neg)); }
fn f64_qnan() -> vec2<u32> { return vec2<u32>(0u, 0x7FF80000u); }
fn f64_neg(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y ^ 0x80000000u); }
fn f64_abs(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y & 0x7FFFFFFFu); }
fn f64_round_pack(neg: bool, exp_in: i32, sig_in: vec2<u32>) -> vec2<u32> {
  var e = exp_in; var sig = sig_in;
  if (e < 0) { sig = u64_shr_jam(sig, u32(min(-e, 64))); e = 0; }
  else if (e >= 0x7FD) {
    if (e > 0x7FD || !u64_lt(u64_add(sig, vec2<u32>(0x200u, 0u)), vec2<u32>(0u, 0x80000000u))) { return f64_signed(neg, 0x7FF00000u); }
  }
  let round_bits = sig.x & 0x3FFu;
  let s_add = u64_add(sig, vec2<u32>(0x200u, 0u));
  sig = vec2<u32>((s_add.x >> 10u) | (s_add.y << 22u), s_add.y >> 10u);
  if (round_bits == 0x200u) { sig.x = sig.x & 0xFFFFFFFEu; }
  if (u64_zero(sig)) { e = 0; }
  return u64_add(vec2<u32>(0u, select(0u, 0x80000000u, neg) | (u32(e) << 20u)), sig);
}
fn f64_add(a_in: vec2<u32>, b_in: vec2<u32>) -> vec2<u32> {
  var a = a_in; var b = b_in;
  var ma_hi = a.y & 0x7FFFFFFFu; var mb_hi = b.y & 0x7FFFFFFFu;
  if (ma_hi < mb_hi || (ma_hi == mb_hi && a.x < b.x)) {
    let t = a; a = b; b = t; let th = ma_hi; ma_hi = mb_hi; mb_hi = th;
  }
  if (ma_hi >= 0x7FF00000u) {
    if (ma_hi > 0x7FF00000u || a.x != 0u) { return vec2<u32>(a.x, a.y | 0x00080000u); }
    if (mb_hi > 0x7FF00000u || (mb_hi == 0x7FF00000u && b.x != 0u)) { return vec2<u32>(b.x, b.y | 0x00080000u); }
    if (mb_hi == 0x7FF00000u && ((a.y ^ b.y) & 0x80000000u) != 0u) { return f64_qnan(); }
    return a;
  }
  if ((mb_hi | b.x) == 0u) { return select(a, vec2<u32>(0u, a.y & b.y), (ma_hi | a.x) == 0u); }
  let ea = ma_hi >> 20u; let eb = mb_hi >> 20u;
  let d = (ea - select(1u, 0u, ea == 0u)) - (eb - select(1u, 0u, eb == 0u));
  if (d >= 55u) { return a; }
  let nz = (a.y & 0x80000000u) != 0u;
  let same = ((a.y ^ b.y) & 0x80000000u) == 0u;
  let fa_hi0 = (ma_hi & 0xFFFFFu) | select(0x100000u, 0u, ea == 0u);
  let fb_hi0 = (mb_hi & 0xFFFFFu) | select(0x100000u, 0u, eb == 0u);
  let fa = vec2<u32>(a.x << 10u, (fa_hi0 << 10u) | (a.x >> 22u));
  let fb = u64_shr_jam(vec2<u32>(b.x << 10u, (fb_hi0 << 10u) | (b.x >> 22u)), d);
  var fz = select(u64_sub(fa, fb), u64_add(fa, fb), same);
  if ((fz.x | fz.y) == 0u) { return vec2<u32>(0u, 0u); }
  var ez = select(i32(ea), 1, ea == 0u);
  let lz = u64_clz(fz);
  if (lz == 0u) { fz = vec2<u32>((fz.x >> 1u) | (fz.y << 31u) | (fz.x & 1u), fz.y >> 1u); ez = ez + 1; }
  else if (lz > 1u) { let s = lz - 1u; fz = u64_shl(fz, s); ez = ez - i32(s); }
  return f64_round_pack(nz, ez - 1, fz);
}
struct Norm64 { sig: vec2<u32>, e: i32 };
fn f64_norm(a: vec2<u32>) -> Norm64 {
  let ea = f64_exp(a); var f = f64_frac(a);
  if (ea == 0u) { let s = u64_clz(f) - 11u; return Norm64(u64_shl(f, s), 1 - i32(s)); }
  f.y = f.y | 0x100000u; return Norm64(f, i32(ea));
}
fn f64_mul(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let nz = f64_neg_bit(a) != f64_neg_bit(b);
  let ea = f64_exp(a); let eb = f64_exp(b);
  if (ea == 0x7FFu || eb == 0x7FFu) {
    if (f64_is_nan(a) || f64_is_nan(b)) { return f64_nan(a, b); }
    if (ea == 0x7FFu) { if (f64_is_zero(b)) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }
    if (f64_is_zero(a)) { return f64_qnan(); }
    return f64_signed(nz, 0x7FF00000u);
  }
  if (f64_is_zero(a) || f64_is_zero(b)) { return f64_signed(nz, 0u); }
  let ma = f64_norm(a); let mb = f64_norm(b);
  var ez = ma.e + mb.e - 0x3FF;
  let a10 = vec2<u32>(ma.sig.x << 10u, (ma.sig.y << 10u) | (ma.sig.x >> 22u));
  let b11 = vec2<u32>(mb.sig.x << 11u, (mb.sig.y << 11u) | (mb.sig.x >> 21u));
  let prod = mul64(a10, b11);
  var fz = prod.hi;
  if (!u64_zero(prod.lo)) { fz.x = fz.x | 1u; }
  if (fz.y < 0x40000000u) { ez = ez - 1; fz = vec2<u32>(fz.x << 1u, (fz.y << 1u) | (fz.x >> 31u)); }
  return f64_round_pack(nz, ez, fz);
}
/* Exact 0-ULP Newton-Raphson + 128-bit remainder IEEE-754 binary64 division */
fn f64_div(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let nz = f64_neg_bit(a) != f64_neg_bit(b);
  let ea = f64_exp(a); let eb = f64_exp(b);
  if (ea == 0x7FFu || eb == 0x7FFu) {
    if (f64_is_nan(a) || f64_is_nan(b)) { return f64_nan(a, b); }
    if (ea == 0x7FFu) { if (eb == 0x7FFu) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }
    return f64_signed(nz, 0u);
  }
  if (f64_is_zero(b)) { if (f64_is_zero(a)) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }
  if (f64_is_zero(a)) { return f64_signed(nz, 0u); }
  let ma = f64_norm(a); let mb = f64_norm(b);
  var ez = ma.e - mb.e + 0x3FE;
  var A = ma.sig; let B = mb.sig;
  if (u64_lt(A, B)) { ez = ez - 1; A = vec2<u32>(A.x << 1u, (A.y << 1u) | (A.x >> 31u)); }
  let B63 = vec2<u32>(B.x << 11u, (B.y << 11u) | (B.x >> 21u));
  let b24 = (B.y << 3u) | (B.x >> 29u);
  let rf = 1.0 / (f32(b24) * 1.1920928955078125e-7);
  let r31 = u32(clamp(rf * 2147483648.0, 1073741824.0, 2147483648.0));
  var x = vec2<u32>(r31 << 31u, r31 >> 1u);
  for (var it = 0u; it < 2u; it = it + 1u) {
    let p = mul64(B63, x).hi;
    let e_nr = u64_sub(vec2<u32>(0u, 0x40000000u), p);
    let nx = mul64(x, e_nr).hi;
    x = vec2<u32>(nx.x << 3u, (nx.y << 3u) | (nx.x >> 29u));
  }
  let A62 = vec2<u32>(A.x << 10u, (A.y << 10u) | (A.x >> 22u));
  let q60 = mul64(A62, x).hi;
  var q = vec2<u32>((q60.x >> 7u) | (q60.y << 25u), q60.y >> 7u);
  let A_hi = vec2<u32>((A.x >> 11u) | (A.y << 21u), A.y >> 11u);
  let A_lo = vec2<u32>(0u, A.x << 21u);
  var pr = mul64(q, B);
  while (u64_lt(A_hi, pr.hi) || (A_hi.x == pr.hi.x && A_hi.y == pr.hi.y && u64_lt(A_lo, pr.lo))) {
    q = u64_sub(q, vec2<u32>(1u, 0u));
    let br = select(0u, 1u, u64_lt(pr.lo, B));
    pr.lo = u64_sub(pr.lo, B);
    pr.hi = u64_sub(pr.hi, vec2<u32>(br, 0u));
  }
  let b0 = select(0u, 1u, u64_lt(A_lo, pr.lo));
  var r_lo = u64_sub(A_lo, pr.lo);
  var r_hi = u64_sub(u64_sub(A_hi, pr.hi), vec2<u32>(b0, 0u));
  while (!u64_zero(r_hi) || !u64_lt(r_lo, B)) {
    q = u64_add(q, vec2<u32>(1u, 0u));
    let br = select(0u, 1u, u64_lt(r_lo, B));
    r_lo = u64_sub(r_lo, B);
    r_hi = u64_sub(r_hi, vec2<u32>(br, 0u));
  }
  let sig = vec2<u32>((q.x << 9u) | select(0u, 1u, !u64_zero(r_lo)), (q.y << 9u) | (q.x >> 23u));
  return f64_round_pack(nz, ez, sig);
}
fn f32_to_f64(x: f32) -> vec2<u32> {
  let u = bitcast<u32>(x);
  let sign = u & 0x80000000u;
  let exp32 = (u >> 23u) & 0xFFu;
  var frac = u & 0x7FFFFFu;
  if (exp32 == 0u) {
    if (frac == 0u) { return vec2<u32>(0u, sign); }
    let lz = countLeadingZeros(frac) - 8u;
    frac = (frac << lz) & 0x7FFFFFu;
    let exp64 = (1023u - 126u) - lz;
    return vec2<u32>(frac << 29u, sign | (exp64 << 20u) | (frac >> 3u));
  }
  if (exp32 == 0xFFu) { return vec2<u32>(frac << 29u, sign | 0x7FF00000u | (frac >> 3u)); }
  let exp64 = exp32 + (1023u - 127u);
  return vec2<u32>(frac << 29u, sign | (exp64 << 20u) | (frac >> 3u));
}
/* Exact 0-ULP product of two f32 values as IEEE-754 binary64 (24x24->48 bits fits exact in 53-bit mantissa!) */
fn f32_mul_to_f64(a: f32, b: f32) -> vec2<u32> {
  let ua = bitcast<u32>(a); let ub = bitcast<u32>(b);
  let ea = (ua >> 23u) & 0xFFu; let eb = (ub >> 23u) & 0xFFu;
  if (ea == 0u || eb == 0u || ea == 0xFFu || eb == 0xFFu) {
    return f64_mul(f32_to_f64(a), f32_to_f64(b));
  }
  let sign = (ua ^ ub) & 0x80000000u;
  let sa = (ua & 0x7FFFFFu) | 0x800000u;
  let sb = (ub & 0x7FFFFFu) | 0x800000u;
  let p = mul32(sa, sb);
  let hi_bit = (p.y >> 15u) & 1u;
  let exp64 = ea + eb + 769u + hi_bit;
  let sh = 6u - hi_bit;
  let hi = ((p.y << sh) | (p.x >> (32u - sh))) & 0xFFFFFu;
  return vec2<u32>(p.x << sh, sign | (exp64 << 20u) | hi);
}
/* Exact IEEE-754 RNE binary64 -> binary32 including subnormals & 2^-149 / 2^-126 carry (Audit #6) */
fn f64_to_f32(a: vec2<u32>) -> f32 {
  let sign = a.y & 0x80000000u;
  let exp64 = (a.y >> 20u) & 0x7FFu;
  let frac_hi = a.y & 0xFFFFFu;
  if (exp64 == 0u) { return bitcast<f32>(sign); }
  if (exp64 == 0x7FFu) { return bitcast<f32>(sign | 0x7F800000u | select(0u, 0x400000u, (frac_hi | a.x) != 0u)); }
  let e32 = i32(exp64) - (1023 - 127);
  if (e32 >= 255) { return bitcast<f32>(sign | 0x7F800000u); }
  let sig53 = vec2<u32>(a.x, 0x100000u | frac_hi);
  if (e32 <= 0) {
    let sh = u32(1 - e32);
    if (sh > 25u) { return bitcast<f32>(sign); }
    /* Align bit 52 -> bit (52 - sh); binary32 subnormal LSB sits at bit 29 */
    let shifted = u64_shr_jam(sig53, sh);
    let q = (shifted.y << 3u) | (shifted.x >> 29u);
    let rem = shifted.x & 0x1FFFFFFFu;
    let rup = (rem > 0x10000000u) || (rem == 0x10000000u && (q & 1u) != 0u);
    return bitcast<f32>(sign | (q + select(0u, 1u, rup)));
  }
  let sig23 = ((frac_hi << 3u) | (a.x >> 29u)) & 0x7FFFFFu;
  let rem29 = a.x & 0x1FFFFFFFu;
  let rup = (rem29 > 0x10000000u) || (rem29 == 0x10000000u && (sig23 & 1u) != 0u);
  let packed = (u32(e32) << 23u) | sig23;
  return bitcast<f32>(sign | (packed + select(0u, 1u, rup)));
}

struct Sf64Params { count: u32, pad0: u32, pad1: u32, pad2: u32 };
@group(0) @binding(0) var<uniform> sp: Sf64Params;
@group(0) @binding(1) var<storage, read> j_in: array<vec2<u32>>;
@group(0) @binding(2) var<storage, read> k_in: array<vec2<u32>>;
@group(0) @binding(3) var<storage, read_write> p_out: array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> dp_out: array<vec2<u32>>;

@compute @workgroup_size(64)
fn eval_sf64_law(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= sp.count) { return; }
  let J = j_in[i]; let k_vol = k_in[i];
  p_out[i] = f64_mul(f64_mul(k_vol, f64_add(J, f64_neg(vec2<u32>(0x00000000u, 0x3ff00000u)))), J);
  dp_out[i] = f64_add(f64_mul(k_vol, J), f64_mul(k_vol, f64_add(J, f64_neg(vec2<u32>(0x00000000u, 0x3ff00000u)))));
}

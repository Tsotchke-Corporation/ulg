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
  sig = u64_shr(u64_add(sig, vec2<u32>(0x200u, 0u)), 10u);
  if (round_bits == 0x200u) { sig.x = sig.x & 0xFFFFFFFEu; }
  if (u64_zero(sig)) { e = 0; }
  return u64_add(vec2<u32>(0u, select(0u, 0x80000000u, neg) | (u32(e) << 20u)), sig);
}
fn f64_add(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let na = f64_neg_bit(a); let nb = f64_neg_bit(b);
  let ea = f64_exp(a); let eb = f64_exp(b);
  if (f64_is_nan(a) || f64_is_nan(b)) { return f64_nan(a, b); }
  if (ea == 0x7FFu) { if (eb == 0x7FFu && na != nb) { return f64_qnan(); } return a; }
  if (eb == 0x7FFu) { return b; }
  let za = f64_is_zero(a); let zb = f64_is_zero(b);
  if (za && zb) { return f64_signed(na && nb, 0u); }
  if (za) { return b; } if (zb) { return a; }
  var fa = f64_frac(a); var fb = f64_frac(b);
  var xa = i32(ea); var xb = i32(eb);
  if (ea == 0u) { xa = 1; } else { fa.y = fa.y | 0x100000u; }
  if (eb == 0u) { xb = 1; } else { fb.y = fb.y | 0x100000u; }
  fa = u64_shl(fa, 10u); fb = u64_shl(fb, 10u);
  var ez = xa;
  if (xa > xb) { fb = u64_shr_jam(fb, u32(xa - xb)); }
  else if (xb > xa) { fa = u64_shr_jam(fa, u32(xb - xa)); ez = xb; }
  var nz = na; var fz: vec2<u32>;
  if (na == nb) {
    fz = u64_add(fa, fb);
    if (fz.y >= 0x80000000u) { fz = u64_shr_jam(fz, 1u); ez = ez + 1; }
  } else {
    if (u64_lt(fa, fb)) { nz = nb; fz = u64_sub(fb, fa); }
    else if (u64_lt(fb, fa)) { fz = u64_sub(fa, fb); }
    else { return vec2<u32>(0u, 0u); }
    let sh = i32(u64_clz(fz)) - 1;
    if (sh > 0) { fz = u64_shl(fz, u32(sh)); ez = ez - sh; }
  }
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
  if (f64_is_nan(a) || f64_is_nan(b)) { return f64_nan(a, b); }
  if (f64_exp(a) == 0x7FFu) { if (f64_is_zero(b)) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }
  if (f64_exp(b) == 0x7FFu) { if (f64_is_zero(a)) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }
  if (f64_is_zero(a) || f64_is_zero(b)) { return f64_signed(nz, 0u); }
  let ma = f64_norm(a); let mb = f64_norm(b);
  var ez = ma.e + mb.e - 0x3FF;
  let prod = mul64(u64_shl(ma.sig, 10u), u64_shl(mb.sig, 11u));
  var fz = prod.hi;
  if (!u64_zero(prod.lo)) { fz.x = fz.x | 1u; }
  if (fz.y < 0x40000000u) { ez = ez - 1; fz = u64_shl(fz, 1u); }
  return f64_round_pack(nz, ez, fz);
}
fn f64_div(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  let nz = f64_neg_bit(a) != f64_neg_bit(b);
  if (f64_is_nan(a) || f64_is_nan(b)) { return f64_nan(a, b); }
  if (f64_exp(a) == 0x7FFu) { if (f64_exp(b) == 0x7FFu) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }
  if (f64_exp(b) == 0x7FFu) { return f64_signed(nz, 0u); }
  if (f64_is_zero(b)) { if (f64_is_zero(a)) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }
  if (f64_is_zero(a)) { return f64_signed(nz, 0u); }
  let ma = f64_norm(a); let mb = f64_norm(b);
  var ez = ma.e - mb.e + 0x3FE;
  var rem = ma.sig;
  if (u64_lt(rem, mb.sig)) { ez = ez - 1; rem = u64_shl(rem, 1u); }
  var q = vec2<u32>(0u, 0u);
  for (var i = 0u; i < 63u; i = i + 1u) {
    q = u64_shl(q, 1u);
    if (!u64_lt(rem, mb.sig)) { rem = u64_sub(rem, mb.sig); q.x = q.x | 1u; }
    rem = u64_shl(rem, 1u);
  }
  if (!u64_zero(rem)) { q.x = q.x | 1u; }
  return f64_round_pack(nz, ez, q);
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

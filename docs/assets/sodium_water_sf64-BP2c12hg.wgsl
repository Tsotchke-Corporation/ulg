// ============================================================================
// ULG 2.0 Phase 10A — Multi-Material Reacting Sodium-Water Solver (WGSL)
// Zero-CAS Active-Grid SoA, <= 7 Storage Buffers/Stage, Bitwise Deterministic,
// Exact NIST-JANAF SRD 69 Stoichiometry (2 Na + 2 H2O -> 2 NaOH + H2).
// ============================================================================

// ---- Eshkol Bit-Exact IEEE-754 Binary64 Softfloat (sf64) ----
const F64_ZERO: vec2<u32> = vec2<u32>(0x00000000u, 0x00000000u);
const F64_ONE: vec2<u32> = vec2<u32>(0x00000000u, 0x3ff00000u);
const F64_HALF: vec2<u32> = vec2<u32>(0x00000000u, 0x3fe00000u);
const F64_TWO: vec2<u32> = vec2<u32>(0x00000000u, 0x40000000u);
const F64_QUARTER: vec2<u32> = vec2<u32>(0x00000000u, 0x3fd00000u);
const F64_LN2_HI: vec2<u32> = vec2<u32>(0xfee00000u, 0x3fe62e42u);
const F64_LN2_LO: vec2<u32> = vec2<u32>(0x00000000u, 0x3dea39efu);
const F64_LN2: vec2<u32> = vec2<u32>(0xfefa39efu, 0x3fe62e42u);
const F64_SQRT2: vec2<u32> = vec2<u32>(0x667f3bcdu, 0x3ff6a09eu);
const F64_TWO_PI: vec2<u32> = vec2<u32>(0x54442d18u, 0x401921fbu);
const F64_INV_TWO_PI: vec2<u32> = vec2<u32>(0x6dc9c883u, 0x3fc45f30u);
const F64_C3: vec2<u32> = vec2<u32>(0x55555555u, 0x3fc55555u);
const F64_C4: vec2<u32> = vec2<u32>(0x55555555u, 0x3fa55555u);
const F64_C5: vec2<u32> = vec2<u32>(0x11111111u, 0x3f811111u);
const F64_C6: vec2<u32> = vec2<u32>(0x16c16c17u, 0x3f56c16cu);
const F64_C7: vec2<u32> = vec2<u32>(0x1a01a01au, 0x3f2a01a0u);
const F64_C8: vec2<u32> = vec2<u32>(0x1a01a01au, 0x3efa01a0u);
const F64_C9: vec2<u32> = vec2<u32>(0xa556c734u, 0x3ec71de3u);
const F64_C10: vec2<u32> = vec2<u32>(0xb7789f5cu, 0x3e927e4fu);
const F64_C11: vec2<u32> = vec2<u32>(0x67f544e4u, 0x3e5ae645u);
const F64_L3: vec2<u32> = vec2<u32>(0x55555555u, 0x3fd55555u);
const F64_L5: vec2<u32> = vec2<u32>(0x9999999au, 0x3fc99999u);
const F64_L7: vec2<u32> = vec2<u32>(0x92492492u, 0x3fc24924u);
const F64_L9: vec2<u32> = vec2<u32>(0x1c71c71cu, 0x3fbc71c7u);
const F64_L11: vec2<u32> = vec2<u32>(0x745d1746u, 0x3fb745d1u);
const F64_L13: vec2<u32> = vec2<u32>(0x13b13b14u, 0x3fb3b13bu);
const F64_MIN_EXP: vec2<u32> = vec2<u32>(0x00000000u, 0xc085e000u);
const F64_MAX_EXP: vec2<u32> = vec2<u32>(0x00000000u, 0x4085e000u);
const F64_M_NA: vec2<u32> = vec2<u32>(0x592b955au, 0x3f978aa1u);
const F64_M_H2O: vec2<u32> = vec2<u32>(0xf9b68fcau, 0x3f927298u);
const F64_2M_NA: vec2<u32> = vec2<u32>(0x592b955au, 0x3fa78aa1u);
const F64_2M_H2O: vec2<u32> = vec2<u32>(0xf9b68fcau, 0x3fa27298u);
const F64_M_RXN: vec2<u32> = vec2<u32>(0x29711292u, 0x3fb4fe9du);
const F64_R_H2: vec2<u32> = vec2<u32>(0x9566ab96u, 0x3f992bbau);
const F64_CP_NA: vec2<u32> = vec2<u32>(0x00000000u, 0x40933800u);
const F64_CP_H2O: vec2<u32> = vec2<u32>(0x00000000u, 0x40b05800u);
const F64_CP_NAOH: vec2<u32> = vec2<u32>(0x00000000u, 0x40974800u);
const F64_CP_H2: vec2<u32> = vec2<u32>(0x00000000u, 0x40cbf000u);
const F64_T_MIN: vec2<u32> = vec2<u32>(0x00000000u, 0x40690000u);
const F64_T_MAX: vec2<u32> = vec2<u32>(0x00000000u, 0x40b19400u);
const F64_EPS5: vec2<u32> = vec2<u32>(0x88e368f1u, 0x3ee4f8b5u);
const F64_EPS6: vec2<u32> = vec2<u32>(0xa0b5ed8du, 0x3eb0c6f7u);
const F64_EPS9: vec2<u32> = vec2<u32>(0xe826d695u, 0x3e112e0bu);
const F64_EPS12: vec2<u32> = vec2<u32>(0x812dea11u, 0x3d719799u);
const F64_0P10: vec2<u32> = vec2<u32>(0x9999999au, 0x3fb99999u);
const F64_0P35: vec2<u32> = vec2<u32>(0x66666666u, 0x3fd66666u);
const F64_0P75: vec2<u32> = vec2<u32>(0x00000000u, 0x3fe80000u);
const F64_1_12: vec2<u32> = vec2<u32>(0x55555555u, 0x3fb55555u);
const F64_8P0: vec2<u32> = vec2<u32>(0x00000000u, 0x40200000u);
const F64_10P0: vec2<u32> = vec2<u32>(0x00000000u, 0x40240000u);
const F64_2P5E6: vec2<u32> = vec2<u32>(0x00000000u, 0x414312d0u);
const F64_1P2E8: vec2<u32> = vec2<u32>(0x00000000u, 0x419c9c38u);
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
fn f64_neg(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y ^ 0x80000000u); }
fn f64_abs(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y & 0x7FFFFFFFu); }
fn f64_nan(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  if (f64_is_nan(a)) { return vec2<u32>(a.x, a.y | 0x80000u); }
  return vec2<u32>(b.x, b.y | 0x80000u);
}
fn f64_signed(neg: bool, bits_hi: u32) -> vec2<u32> { return vec2<u32>(0u, bits_hi | select(0u, 0x80000000u, neg)); }
fn f64_qnan() -> vec2<u32> { return vec2<u32>(0u, 0x7FF80000u); }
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
fn f64_sub(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> { return f64_add(a, f64_neg(b)); }
fn f64_lt(a: vec2<u32>, b: vec2<u32>) -> bool {
  if (f64_is_nan(a) || f64_is_nan(b)) { return false; }
  if (f64_is_zero(a) && f64_is_zero(b)) { return false; }
  let na = f64_neg_bit(a); let nb = f64_neg_bit(b);
  if (na != nb) { return na; }
  if (na) { return u64_lt(f64_abs(b), f64_abs(a)); }
  return u64_lt(a, b);
}
fn f64_le(a: vec2<u32>, b: vec2<u32>) -> bool {
  if (f64_is_nan(a) || f64_is_nan(b)) { return false; }
  return !f64_lt(b, a);
}
fn f64_min(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  if (f64_is_nan(a)) { return b; }
  if (f64_is_nan(b)) { return a; }
  return select(b, a, f64_lt(a, b));
}
fn f64_max(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {
  if (f64_is_nan(a)) { return b; }
  if (f64_is_nan(b)) { return a; }
  return select(a, b, f64_lt(a, b));
}
fn f64_clamp(x: vec2<u32>, lo: vec2<u32>, hi: vec2<u32>) -> vec2<u32> {
  return f64_min(hi, f64_max(lo, x));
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
fn f64_sqrt(a: vec2<u32>) -> vec2<u32> {
  if (f64_is_nan(a)) { return vec2<u32>(a.x, a.y | 0x80000u); }
  if (f64_is_zero(a)) { return a; }
  if (f64_neg_bit(a)) { return f64_qnan(); }
  if (f64_exp(a) == 0x7FFu) { return a; }
  let ma = f64_norm(a);
  let e_unb = ma.e - 1023;
  let odd = (e_unb & 1) != 0;
  let e_half = (e_unb - select(0, 1, odd)) / 2;
  let m_exp = u32(1023 + select(0, 1, odd));
  let m = vec2<u32>(ma.sig.x, (m_exp << 20u) | (ma.sig.y & 0xFFFFFu));
  var x = f32_to_f64(sqrt(f64_to_f32(m)));
  x = f64_mul(F64_HALF, f64_add(x, f64_div(m, x)));
  x = f64_mul(F64_HALF, f64_add(x, f64_div(m, x)));
  let sc = vec2<u32>(0u, u32(clamp(e_half + 1023, 1, 2046)) << 20u);
  return f64_mul(x, sc);
}
fn f64_exp_fn(x_in: vec2<u32>) -> vec2<u32> {
  if (f64_is_nan(x_in)) { return f64_qnan(); }
  let xc = f64_clamp(x_in, F64_MIN_EXP, F64_MAX_EXP);
  let ki = i32(floor(f64_to_f32(xc) * 1.44269504 + 0.5));
  let kf = f32_to_f64(f32(ki));
  let r = f64_sub(f64_sub(xc, f64_mul(kf, F64_LN2_HI)), f64_mul(kf, F64_LN2_LO));
  var p = f64_add(F64_C10, f64_mul(r, F64_C11));
  p = f64_add(F64_C9, f64_mul(r, p));
  p = f64_add(F64_C8, f64_mul(r, p));
  p = f64_add(F64_C7, f64_mul(r, p));
  p = f64_add(F64_C6, f64_mul(r, p));
  p = f64_add(F64_C5, f64_mul(r, p));
  p = f64_add(F64_C4, f64_mul(r, p));
  p = f64_add(F64_C3, f64_mul(r, p));
  p = f64_add(F64_HALF, f64_mul(r, p));
  p = f64_add(F64_ONE, f64_mul(r, p));
  p = f64_add(F64_ONE, f64_mul(r, p));
  let sc = vec2<u32>(0u, u32(clamp(ki + 1023, 1, 2046)) << 20u);
  return f64_mul(p, sc);
}
fn f64_log_fn(a: vec2<u32>) -> vec2<u32> {
  if (f64_is_nan(a) || f64_neg_bit(a) || f64_is_zero(a)) { return vec2<u32>(0u, 0xc085e000u); }
  let ma = f64_norm(a);
  var e = ma.e - 1023;
  var m = vec2<u32>(ma.sig.x, (ma.sig.y & 0xFFFFFu) | 0x3FF00000u);
  if (f64_lt(F64_SQRT2, m)) { m = f64_mul(m, F64_HALF); e = e + 1; }
  let t = f64_div(f64_sub(m, F64_ONE), f64_add(m, F64_ONE));
  let t2 = f64_mul(t, t);
  var poly = f64_add(F64_L11, f64_mul(t2, F64_L13));
  poly = f64_add(F64_L9, f64_mul(t2, poly));
  poly = f64_add(F64_L7, f64_mul(t2, poly));
  poly = f64_add(F64_L5, f64_mul(t2, poly));
  poly = f64_add(F64_L3, f64_mul(t2, poly));
  poly = f64_mul(f64_mul(F64_TWO, t), f64_add(F64_ONE, f64_mul(t2, poly)));
  return f64_add(poly, f64_mul(f32_to_f64(f32(e)), F64_LN2));
}
fn f64_pow_fn(x: vec2<u32>, y: vec2<u32>) -> vec2<u32> {
  if (f64_is_zero(y)) { return F64_ONE; }
  let yf = f64_to_f32(y);
  let yi = i32(trunc(yf));
  if (abs(yf) <= 64.0 && f64_is_zero(f64_sub(y, f32_to_f64(f32(yi))))) {
    var n = abs(yi);
    var base = select(x, f64_div(F64_ONE, x), yi < 0);
    var acc = F64_ONE;
    for (var i = 0; i < 7; i = i + 1) {
      if ((n & 1) != 0) { acc = f64_mul(acc, base); }
      n = n >> 1;
      if (n == 0) { break; }
      base = f64_mul(base, base);
    }
    return acc;
  }
  return f64_exp_fn(f64_mul(y, f64_log_fn(f64_max(f64_abs(x), vec2<u32>(0u, 0x39b00000u)))));
}
fn f64_sin_fn(x: vec2<u32>) -> vec2<u32> {
  let k = floor(f64_to_f32(f64_mul(x, F64_INV_TWO_PI)) + 0.5);
  let r = f64_sub(x, f64_mul(f32_to_f64(k), F64_TWO_PI));
  let u = f64_mul(r, F64_QUARTER);
  let u2 = f64_mul(u, u);
  var sp = f64_sub(F64_C9, f64_mul(u2, F64_C11));
  sp = f64_sub(F64_C7, f64_mul(u2, sp));
  sp = f64_sub(F64_C5, f64_mul(u2, sp));
  sp = f64_sub(F64_C3, f64_mul(u2, sp));
  let su = f64_mul(u, f64_sub(F64_ONE, f64_mul(u2, sp)));
  var cp = f64_sub(F64_C8, f64_mul(u2, F64_C10));
  cp = f64_sub(F64_C6, f64_mul(u2, cp));
  cp = f64_sub(F64_C4, f64_mul(u2, cp));
  cp = f64_sub(F64_HALF, f64_mul(u2, cp));
  let cu = f64_sub(F64_ONE, f64_mul(u2, cp));
  let s2 = f64_mul(F64_TWO, f64_mul(su, cu));
  let c2 = f64_sub(f64_mul(cu, cu), f64_mul(su, su));
  return f64_mul(F64_TWO, f64_mul(s2, c2));
}
fn f64_cos_fn(x: vec2<u32>) -> vec2<u32> {
  let k = floor(f64_to_f32(f64_mul(x, F64_INV_TWO_PI)) + 0.5);
  let r = f64_sub(x, f64_mul(f32_to_f64(k), F64_TWO_PI));
  let u = f64_mul(r, F64_QUARTER);
  let u2 = f64_mul(u, u);
  var sp = f64_sub(F64_C9, f64_mul(u2, F64_C11));
  sp = f64_sub(F64_C7, f64_mul(u2, sp));
  sp = f64_sub(F64_C5, f64_mul(u2, sp));
  sp = f64_sub(F64_C3, f64_mul(u2, sp));
  let su = f64_mul(u, f64_sub(F64_ONE, f64_mul(u2, sp)));
  var cp = f64_sub(F64_C8, f64_mul(u2, F64_C10));
  cp = f64_sub(F64_C6, f64_mul(u2, cp));
  cp = f64_sub(F64_C4, f64_mul(u2, cp));
  cp = f64_sub(F64_HALF, f64_mul(u2, cp));
  let cu = f64_sub(F64_ONE, f64_mul(u2, cp));
  let s2 = f64_mul(F64_TWO, f64_mul(su, cu));
  let c2 = f64_sub(f64_mul(cu, cu), f64_mul(su, su));
  return f64_sub(f64_mul(c2, c2), f64_mul(s2, s2));
}

struct SwParams {
  u0: vec4<u32>,
  u1: vec4<f32>,
  u2: vec4<f32>,
  u3: vec4<f32>,
  u4: vec4<f32>,
  u5: vec4<f32>,
  u6: vec4<f32>,
  u7: vec4<u32>,
};

const SW_M_NA: f32 = 0.02298977;
const SW_M_H2O: f32 = 0.01801528;
const SW_M_NAOH: f32 = 0.03999711;
const SW_M_H2: f32 = 0.00201588;
const SW_M_RXN: f32 = 0.08201010;
const SW_R_H2: f32 = 0.024580875;
const SW_RATIO_NA_W: f32 = 1.276126155;
const SW_RATIO_W_NA: f32 = 0.783621585;
const SW_CP_NA: f32 = 1230.0;
const SW_CP_H2O: f32 = 4184.0;
const SW_CP_NAOH: f32 = 1490.0;
const SW_CP_H2: f32 = 14304.0;
const SW_T_IGN_H2: f32 = 820.0;
const SW_H2_LHV: f32 = 1.2e8;

fn sw_is_nonfinite(x: f32) -> bool { return (bitcast<u32>(x) & 0x7F800000u) == 0x7F800000u; }
fn sw_t_ign_h2(u7_y: u32) -> f32 {
  if (u7_y == 0u) { return SW_T_IGN_H2; }
  let v = bitcast<f32>(u7_y);
  if (sw_is_nonfinite(v) || !(v > 0.0)) { return SW_T_IGN_H2; }
  return clamp(v, 200.0, 4500.0);
}
fn sw_pow_safe(b: f32, e: f32) -> f32 {
  if (e == 0.0) { return 1.0; }
  let ei = i32(trunc(e));
  if (abs(e) <= 16.0 && f32(ei) == e) {
    var n = abs(ei);
    var base = select(b, 1.0 / b, ei < 0);
    var acc = 1.0;
    for (var i = 0; i < 5; i = i + 1) {
      if ((n & 1) != 0) { acc = acc * base; }
      n = n >> 1;
      if (n == 0) { break; }
      base = base * base;
    }
    return acc;
  }
  return pow(max(abs(b), 1.0e-30), e);
}

fn sw_arrhenius_rate_f64(T_k: vec2<u32>, A_rxn: vec2<u32>, Ea_R: vec2<u32>) -> vec2<u32> {
  return f64_mul(A_rxn, f64_exp_fn(f64_max(vec2<u32>(0x00000000u, 0xc04e0000u), f64_min(vec2<u32>(0x00000000u, 0x40440000u), f64_neg(f64_div(Ea_R, f64_max(T_k, vec2<u32>(0x00000000u, 0x40690000u))))))));
}
fn sw_water_tait_pressure_f64(J: vec2<u32>, K_w: vec2<u32>) -> vec2<u32> {
  return f64_mul(f64_div(K_w, vec2<u32>(0x00000000u, 0x401c0000u)), f64_sub(f64_pow_fn(f64_div(vec2<u32>(0x00000000u, 0x3ff00000u), f64_min(vec2<u32>(0x00000000u, 0x40000000u), f64_max(vec2<u32>(0x00000000u, 0x3fe00000u), J))), vec2<u32>(0x00000000u, 0x401c0000u)), vec2<u32>(0x00000000u, 0x3ff00000u)));
}
fn sw_sodium_iso_pressure_f64(J: vec2<u32>, K_na: vec2<u32>) -> vec2<u32> {
  return f64_mul(K_na, f64_mul(f64_sub(J, vec2<u32>(0x00000000u, 0x3ff00000u)), J));
}
fn sw_sodium_iso_dp_dj_f64(J: vec2<u32>, K_na: vec2<u32>) -> vec2<u32> {
  return f64_mul(K_na, f64_add(J, f64_sub(J, vec2<u32>(0x00000000u, 0x3ff00000u))));
}
fn sw_gas_ideal_pressure_f64(rho_g: vec2<u32>, R_spec: vec2<u32>, T_k: vec2<u32>) -> vec2<u32> {
  return f64_mul(rho_g, f64_mul(R_spec, T_k));
}
fn sw_gas_ideal_dp_drho_f64(rho_g: vec2<u32>, R_spec: vec2<u32>, T_k: vec2<u32>) -> vec2<u32> {
  return f64_mul(R_spec, T_k);
}
fn sw_thermal_diffusivity_f64(k_th: vec2<u32>, rho: vec2<u32>, cp: vec2<u32>) -> vec2<u32> {
  return f64_div(k_th, f64_max(f64_mul(rho, cp), vec2<u32>(0x00000000u, 0x3ff00000u)));
}
fn sw_h2_flare_rate_f64(T_k: vec2<u32>, T_ign: vec2<u32>, A_flare: vec2<u32>) -> vec2<u32> {
  return f64_mul(A_flare, f64_mul(f64_min(vec2<u32>(0x00000000u, 0x3ff00000u), f64_div(f64_max(vec2<u32>(0x00000000u, 0x00000000u), f64_sub(T_k, T_ign)), vec2<u32>(0x00000000u, 0x406f4000u))), f64_min(vec2<u32>(0x00000000u, 0x3ff00000u), f64_div(f64_max(vec2<u32>(0x00000000u, 0x00000000u), f64_sub(T_k, T_ign)), vec2<u32>(0x00000000u, 0x406f4000u)))));
}
fn sw_arrhenius_rate(T_k: f32, A_rxn: f32, Ea_R: f32) -> f32 { return f64_to_f32(sw_arrhenius_rate_f64(f32_to_f64(T_k), f32_to_f64(A_rxn), f32_to_f64(Ea_R))); }
fn sw_water_tait_pressure(J: f32, K_w: f32) -> f32 { return f64_to_f32(sw_water_tait_pressure_f64(f32_to_f64(J), f32_to_f64(K_w))); }
fn sw_sodium_iso_pressure(J: f32, K_na: f32) -> f32 { return f64_to_f32(sw_sodium_iso_pressure_f64(f32_to_f64(J), f32_to_f64(K_na))); }
fn sw_sodium_iso_dp_dj(J: f32, K_na: f32) -> f32 { return f64_to_f32(sw_sodium_iso_dp_dj_f64(f32_to_f64(J), f32_to_f64(K_na))); }
fn sw_gas_ideal_pressure(rho_g: f32, R_spec: f32, T_k: f32) -> f32 { return f64_to_f32(sw_gas_ideal_pressure_f64(f32_to_f64(rho_g), f32_to_f64(R_spec), f32_to_f64(T_k))); }
fn sw_gas_ideal_dp_drho(rho_g: f32, R_spec: f32, T_k: f32) -> f32 { return f64_to_f32(sw_gas_ideal_dp_drho_f64(f32_to_f64(rho_g), f32_to_f64(R_spec), f32_to_f64(T_k))); }
fn sw_thermal_diffusivity(k_th: f32, rho: f32, cp: f32) -> f32 { return f64_to_f32(sw_thermal_diffusivity_f64(f32_to_f64(k_th), f32_to_f64(rho), f32_to_f64(cp))); }
fn sw_h2_flare_rate(T_k: f32, T_ign: f32, A_flare: f32) -> f32 { return f64_to_f32(sw_h2_flare_rate_f64(f32_to_f64(T_k), f32_to_f64(T_ign), f32_to_f64(A_flare))); }

fn sw_bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f; let b = f - 1.0; let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}
fn sw_mat3_det(m: mat3x3<f32>) -> f32 { return dot(m[0], cross(m[1], m[2])); }
fn sw_species_cp(sp: vec4<f32>) -> f32 {
  return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2);
}
fn sw_node_conductance(m_u: f32, C_u: f32, k_scale: f32, inv_dx: f32) -> f32 {
  let rho_s = max(m_u * inv_dx * inv_dx * inv_dx, 10.0);
  let cp_s = max(C_u / max(m_u, 1.0e-12), 200.0);
  let alpha_u = sw_thermal_diffusivity(8.0 * k_scale, rho_s, cp_s);
  return max(0.0, alpha_u * rho_s * cp_s / max(inv_dx, 1.0e-6));
}
fn sw_invert_enthalpy(H_in: f32, sp: vec4<f32>, t_melt: f32, l_fus: f32, t_boil: f32, l_vap: f32) -> vec4<f32> {
  let cp = sw_species_cp(sp);
  let q_fus = sp.x * l_fus;
  let q_vap = sp.y * l_vap;
  let h_min = cp * 200.0;
  let h_melt_lo = cp * t_melt;
  let h_melt_hi = h_melt_lo + q_fus;
  let h_boil_lo = h_melt_hi + cp * (t_boil - t_melt);
  let h_boil_hi = h_boil_lo + q_vap;
  let h_max = h_boil_hi + cp * (4500.0 - t_boil);
  let H = clamp(H_in, h_min, h_max);
  var T = 293.15; var am = 0.0; var av = 0.0;
  if (H <= h_melt_lo) {
    T = H / cp; am = 0.0; av = 0.0;
  } else if (H <= h_melt_hi) {
    T = t_melt; am = select(1.0, clamp((H - h_melt_lo) / max(q_fus, 1.0e-9), 0.0, 1.0), q_fus > 1.0e-9); av = 0.0;
  } else if (H <= h_boil_lo) {
    T = t_melt + (H - h_melt_hi) / cp; am = 1.0; av = 0.0;
  } else if (H <= h_boil_hi) {
    T = t_boil; am = 1.0; av = select(1.0, clamp((H - h_boil_lo) / max(q_vap, 1.0e-9), 0.0, 1.0), q_vap > 1.0e-9);
  } else {
    T = t_boil + (H - h_boil_hi) / cp; am = 1.0; av = 1.0;
  }
  return vec4<f32>(clamp(T, 200.0, 4500.0), am, av, H);
}
fn sw_species_cp_f64(na: vec2<u32>, w: vec2<u32>, naoh: vec2<u32>, h2: vec2<u32>) -> vec2<u32> {
  let s0 = f64_add(f64_mul(na, F64_CP_NA), f64_mul(w, F64_CP_H2O));
  let s1 = f64_add(f64_mul(naoh, F64_CP_NAOH), f64_mul(h2, F64_CP_H2));
  return f64_max(F64_EPS6, f64_add(s0, s1));
}
fn sw_node_conductance_f64(m_u: vec2<u32>, C_u: vec2<u32>, k_scale: vec2<u32>, inv_dx: vec2<u32>) -> vec2<u32> {
  let inv_dx2 = f64_mul(inv_dx, inv_dx);
  let rho_s = f64_max(f64_mul(m_u, f64_mul(inv_dx2, inv_dx)), F64_10P0);
  let cp_s = f64_max(f64_div(C_u, f64_max(m_u, F64_EPS12)), F64_T_MIN);
  let alpha_u = sw_thermal_diffusivity_f64(f64_mul(F64_8P0, k_scale), rho_s, cp_s);
  return f64_max(F64_ZERO, f64_div(f64_mul(alpha_u, f64_mul(rho_s, cp_s)), f64_max(inv_dx, F64_EPS6)));
}
struct SwTherm64 { T: vec2<u32>, am: vec2<u32>, av: vec2<u32>, H: vec2<u32> };
fn sw_invert_enthalpy_f64(
    H_in: vec2<u32>, na: vec2<u32>, w: vec2<u32>, naoh: vec2<u32>, h2: vec2<u32>,
    t_melt: vec2<u32>, l_fus: vec2<u32>, t_boil: vec2<u32>, l_vap: vec2<u32>
) -> SwTherm64 {
  let cp = sw_species_cp_f64(na, w, naoh, h2);
  let q_fus = f64_mul(na, l_fus);
  let q_vap = f64_mul(w, l_vap);
  let h_min = f64_mul(cp, F64_T_MIN);
  let h_mlo = f64_mul(cp, t_melt);
  let h_mhi = f64_add(h_mlo, q_fus);
  let h_blo = f64_add(h_mhi, f64_mul(cp, f64_sub(t_boil, t_melt)));
  let h_bhi = f64_add(h_blo, q_vap);
  let h_max = f64_add(h_bhi, f64_mul(cp, f64_sub(F64_T_MAX, t_boil)));
  let H = f64_clamp(H_in, h_min, h_max);
  var T = f32_to_f64(293.15); var am = F64_ZERO; var av = F64_ZERO;
  if (f64_le(H, h_mlo)) {
    T = f64_div(H, cp);
  } else if (f64_le(H, h_mhi)) {
    T = t_melt;
    if (f64_lt(F64_EPS9, q_fus)) { am = f64_clamp(f64_div(f64_sub(H, h_mlo), q_fus), F64_ZERO, F64_ONE); } else { am = F64_ONE; }
  } else if (f64_le(H, h_blo)) {
    T = f64_add(t_melt, f64_div(f64_sub(H, h_mhi), cp)); am = F64_ONE;
  } else if (f64_le(H, h_bhi)) {
    T = t_boil; am = F64_ONE;
    if (f64_lt(F64_EPS9, q_vap)) { av = f64_clamp(f64_div(f64_sub(H, h_blo), q_vap), F64_ZERO, F64_ONE); } else { av = F64_ONE; }
  } else {
    T = f64_add(t_boil, f64_div(f64_sub(H, h_bhi), cp)); am = F64_ONE; av = F64_ONE;
  }
  return SwTherm64(f64_clamp(T, F64_T_MIN, F64_T_MAX), am, av, H);
}
fn sw_eval_intra_rxn_f64(M_Na: vec2<u32>, M_H2O: vec2<u32>, T_rxn: vec2<u32>, A_eff: vec2<u32>, Ea_R: vec2<u32>, dt: vec2<u32>) -> vec2<u32> {
  if (!f64_lt(F64_EPS9, M_Na) || !f64_lt(F64_EPS9, M_H2O)) { return F64_ZERO; }
  let k_arr = sw_arrhenius_rate_f64(T_rxn, A_eff, Ea_R);
  let geom = f64_div(f64_mul(F64_TWO, f64_min(M_Na, M_H2O)), f64_max(f64_add(M_Na, M_H2O), F64_EPS9));
  let xi_na = f64_div(M_Na, F64_2M_NA);
  let xi_w = f64_div(M_H2O, F64_2M_H2O);
  let xi_max = f64_min(xi_na, xi_w);
  let xi_cand = f64_clamp(f64_mul(f64_mul(xi_max, k_arr), f64_mul(geom, dt)), F64_ZERO, f64_mul(F64_HALF, xi_max));
  let f_na_c = f64_div(f64_mul(F64_2M_NA, xi_cand), M_Na);
  let f_w_c = f64_div(f64_mul(F64_2M_H2O, xi_cand), M_H2O);
  if (f64_is_nan(xi_cand) || f64_lt(f_na_c, F64_EPS5) || f64_lt(f_w_c, F64_EPS5)) { return F64_ZERO; }
  return xi_cand;
}
fn sw_eval_face_rxn_f64(
    M_Na_rem_src: vec2<u32>, M_H2O_rem_dst: vec2<u32>, T_src: vec2<u32>, T_dst: vec2<u32>,
    M_Na_tot_src: vec2<u32>, M_H2O_tot_dst: vec2<u32>, A_eff: vec2<u32>, Ea_R: vec2<u32>, dt: vec2<u32>
) -> vec2<u32> {
  if (!f64_lt(F64_EPS9, M_Na_rem_src) || !f64_lt(F64_EPS9, M_H2O_rem_dst)) { return F64_ZERO; }
  let T_face = f64_clamp(f64_mul(F64_HALF, f64_add(T_src, T_dst)), F64_T_MIN, F64_T_MAX);
  let xi_na = f64_div(M_Na_rem_src, F64_2M_NA);
  let xi_w = f64_div(M_H2O_rem_dst, F64_2M_H2O);
  let xi_rem = f64_min(xi_na, xi_w);
  let xi_cap = f64_mul(F64_1_12, xi_rem);
  let k_arr = sw_arrhenius_rate_f64(T_face, A_eff, Ea_R);
  let geom = f64_div(f64_mul(F64_TWO, f64_min(M_Na_rem_src, M_H2O_rem_dst)), f64_max(f64_add(M_Na_rem_src, M_H2O_rem_dst), F64_EPS9));
  let xi_cand = f64_clamp(f64_mul(f64_mul(xi_rem, k_arr), f64_mul(geom, dt)), F64_ZERO, xi_cap);
  if (f64_is_nan(xi_cand) ||
      f64_lt(f64_mul(F64_2M_NA, xi_cand), f64_mul(F64_EPS5, M_Na_tot_src)) ||
      f64_lt(f64_mul(F64_2M_H2O, xi_cand), f64_mul(F64_EPS5, M_H2O_tot_dst))) { return F64_ZERO; }
  return xi_cand;
}
fn sw_compute_vis_rgba(sp: vec4<f32>, m_tot: f32, T_p: f32, am: f32, av: f32, q_rxn: f32) -> vec4<f32> {
  let inv_m = 1.0 / max(m_tot, 1.0e-9);
  let f_na = sp.x * inv_m; let f_h2o = sp.y * inv_m; let f_naoh = sp.z * inv_m; let f_h2 = sp.w * inv_m;
  let col_na = mix(vec3<f32>(0.84, 0.86, 0.90), vec3<f32>(0.94, 0.88, 0.78), am);
  let col_h2o = mix(vec3<f32>(0.08, 0.42, 0.78), vec3<f32>(0.80, 0.94, 1.00), av);
  let col_naoh = vec3<f32>(0.92, 0.94, 0.96);
  let col_h2 = vec3<f32>(0.65, 0.96, 1.00);
  var col = col_na * f_na + col_h2o * f_h2o + col_naoh * f_naoh + col_h2 * f_h2;
  let w_h2_vis = clamp(f_h2 * 30.0, 0.0, 0.85);
  col = mix(col, col_h2, w_h2_vis);
  let g_th = clamp((T_p - 460.0) / 720.0, 0.0, 1.0);
  let g_rxn = clamp(q_rxn / max(m_tot * 1.5e5, 1.0), 0.0, 1.0);
  let em = clamp(max(g_th, g_rxn), 0.0, 1.0);
  let bb_lo = vec3<f32>(1.0, 0.36, 0.06);
  let bb_mid = vec3<f32>(1.0, 0.78, 0.24);
  let bb_hi = vec3<f32>(1.0, 0.97, 0.88);
  let bb = select(mix(bb_mid, bb_hi, (em - 0.5) * 2.0), mix(bb_lo, bb_mid, em * 2.0), em < 0.5);
  col = mix(col, bb, em);
  return vec4<f32>(col, em);
}

// === MODULE: sw_cell_clear ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read_write> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> active_meta: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_active_id: array<u32>;
@group(0) @binding(4) var<storage, read_write> sorted_pidx: array<u32>;

@compute @workgroup_size(64)
fn sw_cell_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn; let cap = sw.u0.x;
  if (i == 0u) {
    active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u;
  }
  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }
  if (i < cap) { sorted_pidx[i] = 0xffffffffu; }
}

// === MODULE: sw_cell_count ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> cell_counts: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> active_meta: array<atomic<u32>>;

@compute @workgroup_size(64)
fn sw_cell_count(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x; let cap = sw.u0.x;
  let gn = min(sw.u0.z, 32u);
  if (pi >= cap || gn < 4u) { return; }
  let pm = p_soa[pi];
  if (pm.w <= 0.0) { return; }
  let inv_dx = sw.u1.z;
  let gx = clamp(pm.x * inv_dx, 1.1, f32(gn) - 2.1);
  let gy = clamp(pm.y * inv_dx, 1.1, f32(gn) - 2.1);
  let gz = clamp(pm.z * inv_dx, 1.1, f32(gn) - 2.1);
  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));
  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));
  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));
  let cid = (bz * gn + by) * gn + bx;
  let prev = atomicAdd(&cell_counts[cid], 1u);
  if (prev == 256u) { atomicStore(&active_meta[3u], 1u); }
}

// === MODULE: sw_scan_blocks ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_active_id: array<u32>;
@group(0) @binding(4) var<storage, read_write> block_sums: array<u32>;

var<workgroup> scan_p: array<u32, 256>;
var<workgroup> scan_a: array<u32, 256>;
var<workgroup> grp_p: array<u32, 32>;
var<workgroup> grp_a: array<u32, 32>;

@compute @workgroup_size(256)
fn sw_scan_blocks(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let gn = min(sw.u0.z, 32u); let n = gn * gn * gn;
  let nb = min((n + 511u) / 512u, 64u);
  if (gn == 0u || wgid.x >= nb) { return; }
  let base = wgid.x * 512u;
  let i0 = base + tid * 2u; let i1 = i0 + 1u;
  var c0 = 0u; if (i0 < n) { c0 = cell_counts[i0]; }
  var c1 = 0u; if (i1 < n) { c1 = cell_counts[i1]; }
  let a0 = select(0u, 1u, c0 > 0u); let a1 = select(0u, 1u, c1 > 0u);
  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;
  workgroupBarrier();
  if (tid < 32u) {
    var rp = 0u; var ra = 0u; let gb = tid * 8u;
    for (var k = 0u; k < 8u; k = k + 1u) {
      let vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp = rp + vp;
      let va = scan_a[gb + k]; scan_a[gb + k] = ra; ra = ra + va;
    }
    grp_p[tid] = rp; grp_a[tid] = ra;
  }
  workgroupBarrier();
  if (tid == 0u) {
    var tp = 0u; var ta = 0u;
    for (var g = 0u; g < 32u; g = g + 1u) {
      let vp = grp_p[g]; grp_p[g] = tp; tp = tp + vp;
      let va = grp_a[g]; grp_a[g] = ta; ta = ta + va;
    }
    block_sums[wgid.x] = tp;
    block_sums[nb + wgid.x] = ta;
  }
  workgroupBarrier();
  let op = grp_p[tid >> 3u] + scan_p[tid];
  let oa = grp_a[tid >> 3u] + scan_a[tid];
  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = select(0xffffffffu, oa, a0 > 0u); }
  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = select(0xffffffffu, oa + a0, a1 > 0u); }
}

// === MODULE: sw_scan_tops ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read> block_sums: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(4) var<storage, read_write> cell_cursors: array<u32>;
@group(0) @binding(5) var<storage, read_write> cell_active_id: array<u32>;
@group(0) @binding(6) var<storage, read_write> active_cids: array<u32>;
@group(0) @binding(7) var<storage, read_write> active_meta: array<u32>;

var<workgroup> top_p: array<u32, 64>;
var<workgroup> top_a: array<u32, 64>;
var<workgroup> top_total_active: u32;

@compute @workgroup_size(128)
fn sw_scan_tops(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let gn = min(sw.u0.z, 32u); let n = gn * gn * gn;
  let nb = min((n + 511u) / 512u, 64u);
  if (gn == 0u || wgid.x >= nb) { return; }
  if (tid < nb && tid < 64u) { top_p[tid] = block_sums[tid]; }
  if (tid >= 64u && (tid - 64u) < nb && (tid - 64u) < 64u) { top_a[tid - 64u] = block_sums[nb + (tid - 64u)]; }
  workgroupBarrier();
  if (tid == 0u) {
    var sp = 0u;
    for (var b = 0u; b < nb; b = b + 1u) { let v = top_p[b]; top_p[b] = sp; sp = sp + v; }
  }
  if (tid == 1u) {
    var sa = 0u;
    for (var b = 0u; b < nb; b = b + 1u) { let v = top_a[b]; top_a[b] = sa; sa = sa + v; }
    top_total_active = sa;
  }
  workgroupBarrier();
  if (wgid.x == 0u && tid == 0u) {
    active_meta[0u] = top_total_active; active_meta[1u] = 1u; active_meta[2u] = 1u;
  }
  let p_add = top_p[wgid.x]; let a_add = top_a[wgid.x];
  let base = wgid.x * 512u;
  let ac_cap = arrayLength(&active_cids);
  for (var k = 0u; k < 4u; k = k + 1u) {
    let idx = base + tid + k * 128u;
    if (idx < n) {
      let off = cell_offsets[idx] + p_add;
      cell_offsets[idx] = off;
      cell_cursors[idx] = off;
      if (cell_counts[idx] > 0u) {
        let aid = cell_active_id[idx] + a_add;
        cell_active_id[idx] = aid;
        if (aid < ac_cap) { active_cids[aid] = idx; }
      }
    }
  }
}

// === MODULE: sw_scatter_sort ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;

@compute @workgroup_size(64)
fn sw_scatter_sort(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x; let cap = sw.u0.x;
  let gn = min(sw.u0.z, 32u);
  if (pi >= cap || gn < 4u) { return; }
  let pm = p_soa[pi];
  if (pm.w <= 0.0) { return; }
  let inv_dx = sw.u1.z;
  let gx = clamp(pm.x * inv_dx, 1.1, f32(gn) - 2.1);
  let gy = clamp(pm.y * inv_dx, 1.1, f32(gn) - 2.1);
  let gz = clamp(pm.z * inv_dx, 1.1, f32(gn) - 2.1);
  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));
  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));
  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));
  let cid = (bz * gn + by) * gn + bx;
  let slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < cap) { sorted_pidx[slot] = pi; }
}

// === MODULE: sw_overflow_sort ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> active_meta: array<u32>;
@group(0) @binding(2) var<storage, read> active_cids: array<u32>;
@group(0) @binding(3) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(4) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(5) var<storage, read_write> sorted_pidx: array<u32>;

var<workgroup> sh_ovf_meta: vec4<u32>;
var<workgroup> sh_ovf_sort: array<u32, 256>;

@compute @workgroup_size(64)
fn sw_overflow_sort(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(num_workgroups) nwg: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  if (tid == 0u) { sh_ovf_meta = vec4<u32>(active_meta[0u], active_meta[3u], 0u, 0u); }
  let gm = workgroupUniformLoad(&sh_ovf_meta);
  if (gm.y == 0u) { return; }
  let n_act = gm.x; let cap = sw.u0.x; let stride = max(nwg.x, 1u);
  for (var aid = wgid.x; aid < n_act; aid = aid + stride) {
    if (tid == 0u) {
      let cid0 = active_cids[aid];
      sh_ovf_meta = vec4<u32>(cid0, cell_offsets[cid0], cell_counts[cid0], 0u);
    }
    let span = workgroupUniformLoad(&sh_ovf_meta);
    let start = span.y; let cnt = span.z;
    if (cnt <= 256u || start > cap || cnt > cap - start) { continue; }
    // Phase 1: 64-thread workgroup-parallel 256-element SRAM bitonic tile sort
    for (var tile = 0u; tile < cnt; tile = tile + 256u) {
      let t_len = min(256u, cnt - tile);
      for (var i = tid; i < 256u; i = i + 64u) {
        sh_ovf_sort[i] = select(0xffffffffu, sorted_pidx[start + tile + i], i < t_len);
      }
      workgroupBarrier();
      for (var k = 2u; k <= 256u; k = k << 1u) {
        for (var j = k >> 1u; j > 0u; j = j >> 1u) {
          let lo_m = j - 1u;
          for (var p = tid; p < 128u; p = p + 64u) {
            let idx = ((p & ~lo_m) << 1u) | (p & lo_m);
            let ixj = idx | j;
            let vi = sh_ovf_sort[idx]; let vj = sh_ovf_sort[ixj];
            let asc = ((idx & k) == 0u);
            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_ovf_sort[idx] = vj; sh_ovf_sort[ixj] = vi; }
          }
          workgroupBarrier();
        }
      }
      for (var i = tid; i < t_len; i = i + 64u) {
        sorted_pidx[start + tile + i] = sh_ovf_sort[i];
      }
      workgroupBarrier();
    }
    storageBarrier();
    // Phase 2: 64-thread workgroup-parallel global Batcher odd-even mergesort (exact for arbitrary cnt)
    var n_pad = 256u;
    while (n_pad < cnt) { n_pad = n_pad << 1u; }
    let half_pad = n_pad >> 1u;
    for (var p = 256u; p < n_pad; p = p << 1u) {
      let blk_mask = ~((p << 1u) - 1u);
      for (var k = p; k >= 1u; k = k >> 1u) {
        let offset = select(k, 0u, k == p);
        let lo_mask = k - 1u;
        for (var u = tid; u < half_pad; u = u + 64u) {
          let i0 = (((u & ~lo_mask) << 1u) | (u & lo_mask)) + offset;
          let i1 = i0 + k;
          if (i1 >= cnt) { break; }
          if ((i0 & blk_mask) == (i1 & blk_mask)) {
            let va = sorted_pidx[start + i0];
            let vb = sorted_pidx[start + i1];
            if (va > vb) { sorted_pidx[start + i0] = vb; sorted_pidx[start + i1] = va; }
          }
        }
        storageBarrier();
        workgroupBarrier();
      }
    }
  }
}

// === MODULE: sw_cell_reduce_p2g_react ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> active_cids: array<u32>;
@group(0) @binding(2) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(4) var<storage, read> sorted_pidx: array<u32>;
@group(0) @binding(5) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> cell_corners: array<vec4<u32>>;
@group(0) @binding(7) var<storage, read_write> cell_chem: array<vec4<f32>>;

var<workgroup> sh_cid_span: vec4<u32>;
var<workgroup> sh_rxn: vec4<f32>;
var<workgroup> sh_pidx: array<u32, 256>;
var<workgroup> sh_r_na_w: array<vec4<u32>, 32>;
var<workgroup> sh_r_oh_h2: array<vec4<u32>, 32>;
var<workgroup> sh_r_c_e: array<vec4<u32>, 32>;
var<workgroup> sh_r_tmax: array<f32, 32>;
var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;
var<workgroup> sh_mv_eth: array<vec4<f32>, 32>;
var<workgroup> sh_a0_cp: array<vec4<f32>, 32>;
var<workgroup> sh_a1_h2: array<vec4<f32>, 32>;
var<workgroup> sh_a2_st: array<vec4<f32>, 32>;

@compute @workgroup_size(32)
fn sw_cell_reduce_p2g_react(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let aid = wgid.x; let tid = lid.x;
  if (tid == 0u) {
    let cid0 = active_cids[aid];
    sh_cid_span = vec4<u32>(cid0, cell_offsets[cid0], cell_counts[cid0], 0u);
  }
  let info = workgroupUniformLoad(&sh_cid_span);
  let cid = info.x; let start = info.y; let cnt = info.z;
  let gn = min(sw.u0.z, 32u);
  if (cnt == 0u || gn < 4u) { return; }
  let cap = sw.u0.x; let flags = sw.u0.w;
  let use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);
  if (use_sram) {
    var n_pad = 1u;
    while (n_pad < cnt) { n_pad = n_pad << 1u; }
    for (var idx = tid; idx < n_pad; idx = idx + 32u) {
      var v = 0xffffffffu;
      if (idx < cnt) { v = sorted_pidx[start + idx]; }
      sh_pidx[idx] = v;
    }
    workgroupBarrier();
    if (cnt > 1u) {
      for (var k = 2u; k <= n_pad; k = k << 1u) {
        for (var j = k >> 1u; j > 0u; j = j >> 1u) {
          let lo_mask = j - 1u;
          for (var p = tid; p < (n_pad >> 1u); p = p + 32u) {
            let idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);
            let ixj = idx | j;
            let vi = sh_pidx[idx]; let vj = sh_pidx[ixj];
            let asc = ((idx & k) == 0u);
            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }
          }
          workgroupBarrier();
        }
      }
    }
  }
  // Pass A (53-bit sf64): Exact cell species + thermal reduction & Arrhenius reaction
  var na_sum = F64_ZERO; var w_sum = F64_ZERO; var naoh_sum = F64_ZERO; var h2_sum = F64_ZERO;
  var c_sum = F64_ZERO; var eth_sum = F64_ZERO; var tmax_c = 0.0;
  for (var base = 0u; base < cnt; base = base + 32u) {
    if (base + tid < cnt) {
      var pi = cap;
      if (use_sram) { pi = sh_pidx[base + tid]; }
      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }
      if (pi < cap) {
        let sp = p_soa[2u * cap + pi];
        let T_p = p_soa[cap + pi].w;
        let na64 = f32_to_f64(sp.x); let w64 = f32_to_f64(sp.y);
        let oh64 = f32_to_f64(sp.z); let h264 = f32_to_f64(sp.w);
        let cp64 = sw_species_cp_f64(na64, w64, oh64, h264);
        na_sum = f64_add(na_sum, na64); w_sum = f64_add(w_sum, w64);
        naoh_sum = f64_add(naoh_sum, oh64); h2_sum = f64_add(h2_sum, h264);
        c_sum = f64_add(c_sum, cp64);
        eth_sum = f64_add(eth_sum, f64_mul(cp64, f32_to_f64(T_p)));
        tmax_c = max(tmax_c, T_p);
      }
    }
  }
  sh_r_na_w[tid] = vec4<u32>(na_sum, w_sum);
  sh_r_oh_h2[tid] = vec4<u32>(naoh_sum, h2_sum);
  sh_r_c_e[tid] = vec4<u32>(c_sum, eth_sum);
  sh_r_tmax[tid] = tmax_c;
  workgroupBarrier();
  for (var s = 16u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      let a0 = sh_r_na_w[tid]; let b0 = sh_r_na_w[tid + s];
      let a1 = sh_r_oh_h2[tid]; let b1 = sh_r_oh_h2[tid + s];
      let a2 = sh_r_c_e[tid]; let b2 = sh_r_c_e[tid + s];
      sh_r_na_w[tid] = vec4<u32>(f64_add(a0.xy, b0.xy), f64_add(a0.zw, b0.zw));
      sh_r_oh_h2[tid] = vec4<u32>(f64_add(a1.xy, b1.xy), f64_add(a1.zw, b1.zw));
      sh_r_c_e[tid] = vec4<u32>(f64_add(a2.xy, b2.xy), f64_add(a2.zw, b2.zw));
      sh_r_tmax[tid] = max(sh_r_tmax[tid], sh_r_tmax[tid + s]);
    }
    workgroupBarrier();
  }
  let dt = sw.u1.x;
  if (tid == 0u) {
    let M_Na = sh_r_na_w[0u].xy; let M_H2O = sh_r_na_w[0u].zw;
    let M_NaOH = sh_r_oh_h2[0u].xy; let M_H2 = sh_r_oh_h2[0u].zw;
    let M_tot = f64_add(f64_add(M_Na, M_H2O), f64_add(M_NaOH, M_H2));
    let C_cell = sh_r_c_e[0u].xy; let E_cell = sh_r_c_e[0u].zw;
    var T_cell = f32_to_f64(sw.u6.x);
    if (f64_lt(F64_EPS6, C_cell)) { T_cell = f64_clamp(f64_div(E_cell, C_cell), F64_T_MIN, F64_T_MAX); }
    let T_rxn = f64_clamp(f64_mul(F64_HALF, f64_add(T_cell, f64_max(T_cell, f32_to_f64(sh_r_tmax[0u])))), F64_T_MIN, F64_T_MAX);
    let dt64 = f32_to_f64(dt);
    var f_Na = 0.0; var f_H2O = 0.0; var q_flare_kg = 0.0; var xi = 0.0;
    if ((flags & 4u) != 0u && f64_lt(F64_EPS9, M_Na) && f64_lt(F64_EPS9, M_H2O)) {
      let A_eff = f64_mul(f32_to_f64(sw.u6.z), f32_to_f64(sw.u2.w));
      let k_arr = sw_arrhenius_rate_f64(T_rxn, A_eff, f32_to_f64(sw.u3.x));
      let geom = f64_div(f64_mul(F64_TWO, f64_min(M_Na, M_H2O)), f64_max(f64_add(M_Na, M_H2O), F64_EPS9));
      let xi_na = f64_div(M_Na, F64_2M_NA); let xi_w = f64_div(M_H2O, F64_2M_H2O);
      let xi_max = f64_min(xi_na, xi_w);
      let xi_cand = f64_clamp(f64_mul(f64_mul(xi_max, k_arr), f64_mul(geom, dt64)), F64_ZERO, f64_mul(F64_HALF, xi_max));
      let f_na_c = f64_min(F64_HALF, f64_div(f64_mul(F64_2M_NA, xi_cand), M_Na));
      let f_w_c = f64_min(F64_HALF, f64_div(f64_mul(F64_2M_H2O, xi_cand), M_H2O));
      if (!f64_is_nan(xi_cand) && !f64_is_nan(f_na_c) && !f64_is_nan(f_w_c) &&
          !f64_lt(f_na_c, F64_EPS5) && !f64_lt(f_w_c, F64_EPS5)) {
        if (f64_lt(xi_na, xi_w)) {
          f_Na = f64_to_f32(f_na_c);
          let xi_q = f64_div(f64_mul(f32_to_f64(f_Na), M_Na), F64_2M_NA);
          f_H2O = f64_to_f32(f64_min(F64_HALF, f64_div(f64_mul(F64_2M_H2O, xi_q), M_H2O)));
          xi = f64_to_f32(xi_q);
        } else {
          f_H2O = f64_to_f32(f_w_c);
          let xi_q = f64_div(f64_mul(f32_to_f64(f_H2O), M_H2O), F64_2M_H2O);
          f_Na = f64_to_f32(f64_min(F64_HALF, f64_div(f64_mul(F64_2M_NA, xi_q), M_Na)));
          xi = f64_to_f32(xi_q);
        }
      }
    }
    let t_ign64 = f32_to_f64(sw_t_ign_h2(sw.u7.y));
    if ((flags & 1u) != 0u && f64_lt(t_ign64, T_rxn) && f64_lt(F64_EPS9, M_H2) && f64_lt(f64_add(M_Na, M_H2O), f64_mul(F64_0P35, M_tot))) {
      q_flare_kg = f64_to_f32(f64_mul(sw_h2_flare_rate_f64(T_rxn, t_ign64, F64_ONE), f64_mul(F64_2P5E6, dt64)));
    }
    let rxn_v = vec4<f32>(f_Na, f_H2O, q_flare_kg, xi);
    sh_rxn = rxn_v;
    if (aid < arrayLength(&cell_chem)) {
      cell_chem[aid] = vec4<f32>(f64_to_f32(M_Na), f64_to_f32(M_H2O), f64_to_f32(T_rxn), q_flare_kg);
    }
  }
  let rxn_info = workgroupUniformLoad(&sh_rxn);
  // Pass B: Multi-material stress + 27-corner quadratic B-spline P2G
  let bx = cid % gn; let by = (cid / gn) % gn; let bz = cid / (gn * gn);
  let dx = sw.u1.y; let inv_dx = sw.u1.z; let s_dx = -4.0 * dt * inv_dx;
  let k_na = sw.u3.z; let mu_na = sw.u3.w; let k_w = sw.u4.x;
  let r_h2 = sw.u4.y; let r_st = sw.u4.z; let dh_rxn = sw.u3.y;
  let cfl_v2 = (dx / max(dt, 1.0e-5)) * (dx / max(dt, 1.0e-5));
  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);
  let fa_off = f32(a_off); let fb_off = f32(b_off); let fc_off = f32(c_off);
  let ka0 = select(0.0, 0.75, a_off == 1); let ka1 = select(0.5, -1.0, a_off == 1); let ka2 = 1.5 - 0.5 * fa_off;
  let kb0 = select(0.0, 0.75, b_off == 1); let kb1 = select(0.5, -1.0, b_off == 1); let kb2 = 1.5 - 0.5 * fb_off;
  let kc0 = select(0.0, 0.75, c_off == 1); let kc1 = select(0.5, -1.0, c_off == 1); let kc2 = 1.5 - 0.5 * fc_off;
  var m_acc = F64_ZERO; var px_acc = F64_ZERO; var py_acc = F64_ZERO; var pz_acc = F64_ZERO;
  var eth_acc = F64_ZERO; var cp_acc = F64_ZERO; var h2_acc = 0.0; var st_acc = 0.0;
  for (var base = 0u; base < cnt; base = base + 32u) {
    let chunk = min(32u, cnt - base);
    if (tid < chunk) {
      var pi = cap;
      if (use_sram) { pi = sh_pidx[base + tid]; }
      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }
      if (pi < cap) {
        let pos_m = p_soa[pi]; let mass = pos_m.w;
        if (mass > 0.0) {
          let vel_T = p_soa[cap + pi];
          let sp = p_soa[2u * cap + pi];
          let ph = p_soa[3u * cap + pi];
          let f0_j = p_soa[4u * cap + pi]; let f1_pl = p_soa[5u * cap + pi]; let f2_v0 = p_soa[6u * cap + pi];
          let c0 = p_soa[7u * cap + pi].xyz; let c1 = p_soa[8u * cap + pi].xyz; let c2 = p_soa[9u * cap + pi].xyz;
          let vol0 = max(1.0e-7, f2_v0.w);
          let F = mat3x3<f32>(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);
          let det_f = sw_mat3_det(F);
          let J = select(0.5, clamp(det_f, 0.45, 2.2), det_f > 0.05);
          let inv_m = 1.0 / mass;
          let am = clamp(ph.x, 0.0, 1.0); let av = clamp(ph.y, 0.0, 1.0);
          let y_na_s = (sp.x * inv_m) * (1.0 - am);
          let y_na_l = (sp.x * inv_m) * am;
          let y_liq = (sp.y * (1.0 - av) + sp.z) * inv_m;
          let J64 = f32_to_f64(J);
          let p_na = f64_to_f32(sw_sodium_iso_pressure_f64(J64, f32_to_f64(k_na)));
          let p_w = max(0.0, f64_to_f32(sw_water_tait_pressure_f64(J64, f32_to_f64(k_w))));
          let dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;
          let m_h2_eff = sp.w + dm_inst * SW_R_H2;
          let m_st_eff = sp.y * av;
          let cp_p = sw_species_cp(sp);
          let T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0, 4500.0);
          let v_cur64 = f64_max(f64_mul(f32_to_f64(vol0), J64), f32_to_f64(1.0e-7));
          let Teff64 = f32_to_f64(T_eff);
          let pg_h2 = sw_gas_ideal_pressure_f64(f64_div(f32_to_f64(m_h2_eff), v_cur64), f32_to_f64(r_h2), Teff64);
          let pg_st = sw_gas_ideal_pressure_f64(f64_div(f32_to_f64(m_st_eff), v_cur64), f32_to_f64(r_st), Teff64);
          let p_gas_raw = f64_to_f32(f64_add(pg_h2, pg_st));
          let p_gas_cap = min(3.5e5, 0.04 * (mass / vol0) * cfl_v2);
          let p_gas = min(max(0.0, p_gas_raw), p_gas_cap);
          let p_iso = y_na_s * p_na + y_na_l * min(p_na, 0.0) - y_liq * p_w - p_gas;
          let mu_eff = y_na_s * mu_na;
          let B = F * transpose(F);
          let gj = mu_eff * pow(J, -2.0 / 3.0);
          let p_minus = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);
          let mu_v = (1.0 - y_na_s) * min(k_w * dt * 0.15, 250.0);
          let t01 = gj * B[0].y + mu_v * (c0.y + c1.x);
          let t02 = gj * B[0].z + mu_v * (c0.z + c2.x);
          let t12 = gj * B[1].z + mu_v * (c1.z + c2.y);
          let tau0 = vec3<f32>(p_minus + gj * B[0].x + mu_v * (2.0 * c0.x), t01, t02);
          let tau1 = vec3<f32>(t01, p_minus + gj * B[1].y + mu_v * (2.0 * c1.y), t12);
          let tau2 = vec3<f32>(t02, t12, p_minus + gj * B[2].z + mu_v * (2.0 * c2.z));
          let A0 = (mass * dx) * c0 + tau0 * (vol0 * s_dx);
          let A1 = (mass * dx) * c1 + tau1 * (vol0 * s_dx);
          let A2 = (mass * dx) * c2 + tau2 * (vol0 * s_dx);
          let gx = clamp(pos_m.x * inv_dx, 1.1, f32(gn) - 2.1);
          let gy = clamp(pos_m.y * inv_dx, 1.1, f32(gn) - 2.1);
          let gz = clamp(pos_m.z * inv_dx, 1.1, f32(gn) - 2.1);
          sh_fpos_m[tid] = vec4<f32>(gx - f32(bx), gy - f32(by), gz - f32(bz), mass);
          sh_mv_eth[tid] = vec4<f32>(mass * vel_T.xyz, cp_p * vel_T.w);
          sh_a0_cp[tid] = vec4<f32>(A0, cp_p);
          sh_a1_h2[tid] = vec4<f32>(A1, m_h2_eff);
          sh_a2_st[tid] = vec4<f32>(A2, m_st_eff);
        } else { sh_fpos_m[tid] = vec4<f32>(0.0); }
      } else { sh_fpos_m[tid] = vec4<f32>(0.0); }
    }
    workgroupBarrier();
    if (tid < 27u) {
      for (var k = 0u; k < chunk; k = k + 1u) {
        let fm = sh_fpos_m[k]; let mass = fm.w;
        if (mass <= 0.0) { continue; }
        let da = fm.x - ka2; let db = fm.y - kb2; let dc = fm.z - kc2;
        let w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);
        if (w <= 0.0) { continue; }
        let mv_e = sh_mv_eth[k]; let a0_c = sh_a0_cp[k]; let a1_h = sh_a1_h2[k]; let a2_s = sh_a2_st[k];
        let aff = mv_e.xyz + a0_c.xyz * (fa_off - fm.x) + a1_h.xyz * (fb_off - fm.y) + a2_s.xyz * (fc_off - fm.z);
        m_acc = f64_add(m_acc, f32_mul_to_f64(w, mass));
        px_acc = f64_add(px_acc, f32_mul_to_f64(w, aff.x));
        py_acc = f64_add(py_acc, f32_mul_to_f64(w, aff.y));
        pz_acc = f64_add(pz_acc, f32_mul_to_f64(w, aff.z));
        eth_acc = f64_add(eth_acc, f32_mul_to_f64(w, mv_e.w));
        cp_acc = f64_add(cp_acc, f32_mul_to_f64(w, a0_c.w));
        h2_acc = h2_acc + w * a1_h.w; st_acc = st_acc + w * a2_s.w;
      }
    }
    workgroupBarrier();
  }
  if (tid < 27u) {
    let out_i = (aid * 27u + tid) * 3u;
    cell_corners[out_i] = vec4<u32>(px_acc.x, px_acc.y, py_acc.x, py_acc.y);
    cell_corners[out_i + 1u] = vec4<u32>(pz_acc.x, pz_acc.y, m_acc.x, m_acc.y);
    cell_corners[out_i + 2u] = vec4<u32>(bitcast<u32>(f64_to_f32(eth_acc)), bitcast<u32>(f64_to_f32(cp_acc)), bitcast<u32>(h2_acc), bitcast<u32>(st_acc));
  }
}

// === MODULE: sw_cell_face_react ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> active_meta: array<u32>;
@group(0) @binding(2) var<storage, read> active_cids: array<u32>;
@group(0) @binding(3) var<storage, read> cell_active_id: array<u32>;
@group(0) @binding(4) var<storage, read> cell_chem: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_rxn: array<vec4<f32>>;

@compute @workgroup_size(64)
fn sw_cell_face_react(@builtin(global_invocation_id) gid: vec3<u32>, @builtin(num_workgroups) nwg: vec3<u32>) {
  let gn = min(sw.u0.z, 32u);
  if (gn < 4u) { return; }
  let n_act = active_meta[0u];
  let chem_len = arrayLength(&cell_chem);
  let rxn_len = arrayLength(&cell_rxn);
  let cid_len = arrayLength(&active_cids);
  let max_aid = min(n_act, min(cid_len, min(chem_len, rxn_len)));
  let stride = max(nwg.x * 64u, 1u);
  let gn_lim = gn - 2u;
  let flags = sw.u0.w; let dt = sw.u1.x;
  let A_eff64 = f64_mul(f32_to_f64(sw.u6.z), f32_to_f64(sw.u2.w));
  let Ea_R64 = f32_to_f64(sw.u3.x); let dt64 = f32_to_f64(dt);
  for (var aid = gid.x; aid < max_aid; aid = aid + stride) {
    let cid = active_cids[aid];
    let bx = cid % gn; let by = (cid / gn) % gn; let bz = cid / (gn * gn);
    let cr = cell_chem[aid];
    let q_flare_kg = cr.w;
    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {
      cell_rxn[aid] = vec4<f32>(0.0, 0.0, q_flare_kg, 0.0);
      continue;
    }
    let M_Na_c = f32_to_f64(cr.x); let M_H2O_c = f32_to_f64(cr.y); let T_c = f32_to_f64(cr.z);
    var f_Na = 0.0; var f_H2O = 0.0; var xi_tot = 0.0;
    if ((flags & 4u) != 0u && (f64_lt(F64_EPS9, M_Na_c) || f64_lt(F64_EPS9, M_H2O_c))) {
      let xi_self_c = sw_eval_intra_rxn_f64(M_Na_c, M_H2O_c, T_c, A_eff64, Ea_R64, dt64);
      var dM_Na_tot = f64_mul(F64_2M_NA, xi_self_c);
      var dM_H2O_tot = f64_mul(F64_2M_H2O, xi_self_c);
      let M_Na_rem_c = f64_max(F64_ZERO, f64_sub(M_Na_c, dM_Na_tot));
      let M_H2O_rem_c = f64_max(F64_ZERO, f64_sub(M_H2O_c, dM_H2O_tot));
      var nbrs = array<u32, 6>(0u, 0u, 0u, 0u, 0u, 0u);
      var valid = array<bool, 6>(bx > 0u, bx + 1u < gn_lim, by > 0u, by + 1u < gn_lim, bz > 0u, bz + 1u < gn_lim);
      if (bx > 0u)          { nbrs[0] = cid - 1u; }
      if (bx + 1u < gn_lim) { nbrs[1] = cid + 1u; }
      if (by > 0u)          { nbrs[2] = cid - gn; }
      if (by + 1u < gn_lim) { nbrs[3] = cid + gn; }
      if (bz > 0u)          { nbrs[4] = cid - gn * gn; }
      if (bz + 1u < gn_lim) { nbrs[5] = cid + gn * gn; }
      for (var nb_i = 0u; nb_i < 6u; nb_i = nb_i + 1u) {
        if (!valid[nb_i]) { continue; }
        let naid = cell_active_id[nbrs[nb_i]];
        if (naid == 0xffffffffu || naid >= chem_len) { continue; }
        let nr = cell_chem[naid];
        let M_Na_n = f32_to_f64(nr.x); let M_H2O_n = f32_to_f64(nr.y);
        let can_na_w = f64_lt(F64_EPS9, M_Na_rem_c) && f64_lt(F64_EPS9, M_H2O_n);
        let can_w_na = f64_lt(F64_EPS9, M_H2O_rem_c) && f64_lt(F64_EPS9, M_Na_n);
        if (!can_na_w && !can_w_na) { continue; }
        let T_n = f32_to_f64(nr.z);
        let xi_self_n = sw_eval_intra_rxn_f64(M_Na_n, M_H2O_n, T_n, A_eff64, Ea_R64, dt64);
        let M_Na_rem_n = f64_max(F64_ZERO, f64_sub(M_Na_n, f64_mul(F64_2M_NA, xi_self_n)));
        let M_H2O_rem_n = f64_max(F64_ZERO, f64_sub(M_H2O_n, f64_mul(F64_2M_H2O, xi_self_n)));
        if (f64_lt(F64_EPS9, M_Na_rem_c) && f64_lt(F64_EPS9, M_H2O_rem_n)) {
          let xi_f = sw_eval_face_rxn_f64(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff64, Ea_R64, dt64);
          dM_Na_tot = f64_add(dM_Na_tot, f64_mul(F64_2M_NA, xi_f));
        }
        if (f64_lt(F64_EPS9, M_H2O_rem_c) && f64_lt(F64_EPS9, M_Na_rem_n)) {
          let xi_f = sw_eval_face_rxn_f64(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff64, Ea_R64, dt64);
          dM_H2O_tot = f64_add(dM_H2O_tot, f64_mul(F64_2M_H2O, xi_f));
        }
      }
      var f_Na64 = F64_ZERO; var f_H2O64 = F64_ZERO;
      if (f64_lt(F64_EPS9, M_Na_c) && f64_lt(F64_ZERO, dM_Na_tot)) {
        f_Na64 = f64_min(F64_0P75, f64_div(dM_Na_tot, M_Na_c));
        f_Na = f64_to_f32(f_Na64);
      }
      if (f64_lt(F64_EPS9, M_H2O_c) && f64_lt(F64_ZERO, dM_H2O_tot)) {
        f_H2O64 = f64_min(F64_0P75, f64_div(dM_H2O_tot, M_H2O_c));
        f_H2O = f64_to_f32(f_H2O64);
      }
      let d_tot64 = f64_add(f64_mul(M_Na_c, f_Na64), f64_mul(M_H2O_c, f_H2O64));
      xi_tot = f64_to_f32(f64_div(d_tot64, F64_M_RXN));
    }
    cell_rxn[aid] = vec4<f32>(f_Na, f_H2O, q_flare_kg, xi_tot);
  }
}

// === MODULE: sw_node_collect ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> cell_active_id: array<u32>;
@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read_write> grid_a: array<vec4<f32>>;

var<workgroup> sh_aid: array<u32, 216>;

@compute @workgroup_size(4, 4, 4)
fn sw_node_collect(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>, @builtin(global_invocation_id) gid: vec3<u32>) {
  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn;
  if (gn < 4u) { return; }
  let lt = lid.z * 16u + lid.y * 4u + lid.x;
  let gx0 = i32(wgid.x * 4u); let gy0 = i32(wgid.y * 4u); let gz0 = i32(wgid.z * 4u);
  let gn_lim = i32(gn) - 2;
  for (var h = lt; h < 216u; h = h + 64u) {
    let hx = i32(h % 6u); let hy = i32((h / 6u) % 6u); let hz = i32(h / 36u);
    let cx = gx0 + hx - 2; let cy = gy0 + hy - 2; let cz = gz0 + hz - 2;
    var aid_v = 0xffffffffu;
    if (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim) {
      aid_v = cell_active_id[(u32(cz) * gn + u32(cy)) * gn + u32(cx)];
    }
    sh_aid[h] = aid_v;
  }
  workgroupBarrier();
  let ix = gid.x; let iy = gid.y; let iz = gid.z;
  if (ix >= gn || iy >= gn || iz >= gn) { return; }
  let n_idx = (iz * gn + iy) * gn + ix;
  let cc_len = arrayLength(&cell_corners);
  var m_acc = F64_ZERO; var px_acc = F64_ZERO; var py_acc = F64_ZERO; var pz_acc = F64_ZERO;
  var eth_acc = F64_ZERO; var cp_acc = F64_ZERO; var h2_acc = 0.0; var st_acc = 0.0;
  for (var dz_i = 0u; dz_i < 3u; dz_i = dz_i + 1u) {
    let c_off = 2u - dz_i; let hz_base = (lid.z + dz_i) * 36u;
    for (var dy_i = 0u; dy_i < 3u; dy_i = dy_i + 1u) {
      let b_off = 2u - dy_i; let hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;
      for (var dx_i = 0u; dx_i < 3u; dx_i = dx_i + 1u) {
        let aid = sh_aid[hy_base + dx_i];
        if (aid == 0xffffffffu) { continue; }
        let corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);
        let ci = (aid * 27u + corner) * 3u;
        if (ci + 2u >= cc_len) { continue; }
        let c0 = cell_corners[ci]; let c1 = cell_corners[ci + 1u]; let c2 = cell_corners[ci + 2u];
        px_acc = f64_add(px_acc, c0.xy); py_acc = f64_add(py_acc, c0.zw);
        pz_acc = f64_add(pz_acc, c1.xy); m_acc = f64_add(m_acc, c1.zw);
        eth_acc = f64_add(eth_acc, f32_to_f64(bitcast<f32>(c2.x)));
        cp_acc = f64_add(cp_acc, f32_to_f64(bitcast<f32>(c2.y)));
        h2_acc = h2_acc + bitcast<f32>(c2.z); st_acc = st_acc + bitcast<f32>(c2.w);
      }
    }
  }
  let m = f64_to_f32(m_acc);
  if (!(m > 1.0e-12)) {
    grid_a[n_idx] = vec4<f32>(0.0, 0.0, 0.0, sw.u6.x);
    grid_a[n_grid + n_idx] = vec4<f32>(0.0);
    return;
  }
  var v = vec3<f32>(f64_to_f32(f64_div(px_acc, m_acc)), f64_to_f32(f64_div(py_acc, m_acc)), f64_to_f32(f64_div(pz_acc, m_acc)));
  let cp_f = f64_to_f32(cp_acc);
  var T_node = sw.u6.x;
  if (f64_lt(F64_EPS6, cp_acc)) { T_node = f64_to_f32(f64_clamp(f64_div(eth_acc, cp_acc), F64_T_MIN, F64_T_MAX)); }
  if (sw_is_nonfinite(v.x) || sw_is_nonfinite(v.y) || sw_is_nonfinite(v.z)) { v = vec3<f32>(0.0); }
  let h2_frac = clamp(h2_acc / m, 0.0, 1.0);
  let st_frac = clamp(st_acc / m, 0.0, 1.0);
  grid_a[n_idx] = vec4<f32>(v, T_node);
  grid_a[n_grid + n_idx] = vec4<f32>(m, cp_f, h2_frac, st_frac);
}

// === MODULE: sw_grid_update_thermal ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> grid_a: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> grid_b: array<vec4<f32>>;

@compute @workgroup_size(4, 4, 4)
fn sw_grid_update_thermal(@builtin(global_invocation_id) gid: vec3<u32>) {
  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn; let flags = sw.u0.w;
  let ix = gid.x; let iy = gid.y; let iz = gid.z;
  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) { return; }
  let n_idx = (iz * gn + iy) * gn + ix;
  let vt = grid_a[n_idx]; let ma = grid_a[n_grid + n_idx];
  let m = ma.x; let C_i = ma.y; let h2_f = ma.z; let st_f = ma.w;
  if (!(m > 1.0e-12)) {
    grid_b[n_idx] = vec4<f32>(0.0, 0.0, 0.0, sw.u6.x);
    grid_b[n_grid + n_idx] = vec4<f32>(0.0);
    return;
  }
  let dt = sw.u1.x; let dx = sw.u1.y; let inv_dx = sw.u1.z; let g_y = sw.u1.w;
  var v = vt.xyz;
  // Real density-contrast buoyancy on H2 and steam gas nodes
  let phi_h2 = (h2_f * 150.0) / (1.0 + h2_f * 150.0);
  let phi_st = (st_f * 15.0) / (1.0 + st_f * 15.0);
  let phi_gas = min(1.0, phi_h2 + 0.65 * phi_st);
  v.y = v.y + (g_y + 24.5 * phi_gas) * dt;
  if (sw.u6.w > 0.0) { v = v * exp(-sw.u6.w * dt); }
  // Strictly symmetric energy-conserving 6-neighbor thermal conduction (q_ij === -q_ji)
  let T_pre = vt.w; var T_i = T_pre; var dT_i = 0.0;
  if ((flags & 2u) != 0u && C_i > 1.0e-6) {
    let dt64 = f32_to_f64(dt); let inv_dx64 = f32_to_f64(inv_dx); let ks64 = f32_to_f64(sw.u4.w);
    let C_i64 = f32_to_f64(C_i); let T_i64 = f32_to_f64(T_pre);
    let G_i = sw_node_conductance_f64(f32_to_f64(m), C_i64, ks64, inv_dx64);
    var dE = F64_ZERO;
    var nbrs = array<u32, 6>(0u, 0u, 0u, 0u, 0u, 0u);
    var valid = array<bool, 6>(ix > 0u, ix + 1u < gn, iy > 0u, iy + 1u < gn, iz > 0u, iz + 1u < gn);
    if (ix > 0u)      { nbrs[0] = n_idx - 1u; }
    if (ix + 1u < gn) { nbrs[1] = n_idx + 1u; }
    if (iy > 0u)      { nbrs[2] = n_idx - gn; }
    if (iy + 1u < gn) { nbrs[3] = n_idx + gn; }
    if (iz > 0u)      { nbrs[4] = n_idx - gn * gn; }
    if (iz + 1u < gn) { nbrs[5] = n_idx + gn * gn; }
    for (var nb_i = 0u; nb_i < 6u; nb_i = nb_i + 1u) {
      if (!valid[nb_i]) { continue; }
      let j = nbrs[nb_i]; let maj = grid_a[n_grid + j];
      if (maj.x > 1.0e-12 && maj.y > 1.0e-6) {
        let C_j64 = f32_to_f64(maj.y);
        let G_j = sw_node_conductance_f64(f32_to_f64(maj.x), C_j64, ks64, inv_dx64);
        let G_ij = f64_div(f64_mul(F64_TWO, f64_mul(G_i, G_j)), f64_max(f64_add(G_i, G_j), F64_EPS12));
        let G_dt = f64_min(f64_mul(G_ij, dt64), f64_mul(F64_0P10, f64_min(C_i64, C_j64)));
        dE = f64_add(dE, f64_mul(G_dt, f64_sub(f32_to_f64(grid_a[j].w), T_i64)));
      }
    }
    let dT64 = f64_div(dE, C_i64);
    let T_unclamped = f64_add(T_i64, dT64);
    let T_post64 = f64_clamp(T_unclamped, F64_T_MIN, F64_T_MAX);
    T_i = f64_to_f32(T_post64);
    dT_i = f64_to_f32(f64_sub(T_post64, T_i64));
  }
  // Container wall BCs on [0, 3]^3
  if (iy <= 2u && v.y < 0.0) { v.y = 0.0; v.x = v.x * 0.96; v.z = v.z * 0.96; }
  if (iy >= gn - 3u && v.y > 0.0) { v.y = 0.0; }
  if (ix <= 2u && v.x < 0.0) { v.x = 0.0; }
  if (ix >= gn - 3u && v.x > 0.0) { v.x = 0.0; }
  if (iz <= 2u && v.z < 0.0) { v.z = 0.0; }
  if (iz >= gn - 3u && v.z > 0.0) { v.z = 0.0; }
  let v_cap = min(40.0, 0.45 * dx / max(dt, 1.0e-5));
  let spd = length(v);
  if (spd > v_cap) { v = v * (v_cap / spd); }
  grid_b[n_idx] = vec4<f32>(v, T_i);
  grid_b[n_grid + n_idx] = vec4<f32>(m, C_i, dT_i, st_f);
}

// === MODULE: sw_g2p_chem_update ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> grid_b: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> cell_active_id: array<u32>;
@group(0) @binding(3) var<storage, read> cell_rxn: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> sorted_pidx: array<u32>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;

@compute @workgroup_size(64)
fn sw_g2p_chem_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let si = gid.x; let cap = sw.u0.x;
  let gn = min(sw.u0.z, 32u);
  if (si >= cap || gn < 4u) { return; }
  let pi = sorted_pidx[si];
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi]; let m_tot = pos_m.w;
  if (m_tot <= 0.0) { return; }
  let n_grid = gn * gn * gn; let flags = sw.u0.w;
  let dt = sw.u1.x; let dx = sw.u1.y; let inv_dx = sw.u1.z;
  let gx = clamp(pos_m.x * inv_dx, 1.1, f32(gn) - 2.1);
  let gy = clamp(pos_m.y * inv_dx, 1.1, f32(gn) - 2.1);
  let gz = clamp(pos_m.z * inv_dx, 1.1, f32(gn) - 2.1);
  let bx = i32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));
  let by = i32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));
  let bz = i32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));
  let cid = (u32(bz) * gn + u32(by)) * gn + u32(bx);
  let fx = gx - f32(bx); let fy = gy - f32(by); let fz = gz - f32(bz);
  let wx = max(sw_bspline_w(fx), vec3<f32>(0.0));
  let wy = max(sw_bspline_w(fy), vec3<f32>(0.0));
  let wz = max(sw_bspline_w(fz), vec3<f32>(0.0));
  let wxd = wx * (vec3<f32>(-fx, 1.0 - fx, 2.0 - fx) * (4.0 * inv_dx));
  let wyd = wy * (vec3<f32>(-fy, 1.0 - fy, 2.0 - fy) * (4.0 * inv_dx));
  let wzd = wz * (vec3<f32>(-fz, 1.0 - fz, 2.0 - fz) * (4.0 * inv_dx));
  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);
  var dt_grid = 0.0;
  for (var c = 0; c < 3; c = c + 1) {
    let z_base = u32(bz + c) * gn;
    var pv = vec3<f32>(0.0); var pc0 = vec3<f32>(0.0); var pc1 = vec3<f32>(0.0);
    var pdt = 0.0;
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let rb = (z_base + u32(by + b_i)) * gn + u32(bx);
      let g0 = grid_b[rb]; let g1 = grid_b[rb + 1u]; let g2 = grid_b[rb + 2u];
      let d0 = grid_b[n_grid + rb].z; let d1 = grid_b[n_grid + rb + 1u].z; let d2 = grid_b[n_grid + rb + 2u].z;
      let rv = wx.x * g0.xyz + wx.y * g1.xyz + wx.z * g2.xyz;
      let rc0 = wxd.x * g0.xyz + wxd.y * g1.xyz + wxd.z * g2.xyz;
      let wyb = wy[b_i];
      pv = pv + wyb * rv; pc0 = pc0 + wyb * rc0; pc1 = pc1 + wyd[b_i] * rv;
      pdt = pdt + wyb * (wx.x * d0 + wx.y * d1 + wx.z * d2);
    }
    let wzc = wz[c];
    v_new = v_new + wzc * pv; c0 = c0 + wzc * pc0; c1 = c1 + wzc * pc1; c2 = c2 + wzd[c] * pv;
    dt_grid = dt_grid + wzc * pdt;
  }
  // Exact conservative stoichiometric mass exchange from host cell
  let vel_T = p_soa[cap + pi]; let sp_old = p_soa[2u * cap + pi]; let ph = p_soa[3u * cap + pi];
  var pmeta = p_soa[11u * cap + pi];
  let T_old = vel_T.w; let am_old = clamp(ph.x, 0.0, 1.0); let av_old = clamp(ph.y, 0.0, 1.0);
  let aid = cell_active_id[cid];
  var sp = sp_old; var q_rxn_W = 0.0; var T_new = T_old; var am_new = am_old; var av_new = av_old; var H_new = ph.z;
  var na64 = f32_to_f64(sp_old.x); var w64 = f32_to_f64(sp_old.y);
  var oh64 = f32_to_f64(sp_old.z); var h264 = f32_to_f64(sp_old.w);
  let cp_old64 = sw_species_cp_f64(na64, w64, oh64, h264);
  var q_rxn64 = F64_ZERO; var q_flare64 = F64_ZERO; var reacted = false;
  let dt64 = f64_max(f32_to_f64(dt), F64_EPS6);
  let rxn_len = arrayLength(&cell_rxn);
  if (aid != 0xffffffffu && aid < rxn_len) {
    let rx = cell_rxn[aid];
    let f_Na = rx.x; let f_H2O = rx.y; let q_flare_kg = rx.z;
    if (f_Na > 0.0 || f_H2O > 0.0) {
      reacted = true;
      let d_na = f64_mul(na64, f32_to_f64(f_Na));
      let d_w = f64_mul(w64, f32_to_f64(f_H2O));
      na64 = f64_max(F64_ZERO, f64_sub(na64, d_na));
      w64 = f64_max(F64_ZERO, f64_sub(w64, d_w));
      let d_tot = f64_add(d_na, d_w);
      let d_h2 = f64_mul(d_tot, F64_R_H2);
      let d_naoh = f64_sub(d_tot, d_h2);
      oh64 = f64_add(oh64, d_naoh);
      h264 = f64_add(h264, d_h2);
      sp = vec4<f32>(f64_to_f32(na64), f64_to_f32(w64), f64_to_f32(oh64), f64_to_f32(h264));
      let dxi_p = f64_div(d_tot, F64_M_RXN);
      q_rxn64 = f64_mul(dxi_p, f32_to_f64(sw.u3.y));
      q_rxn_W = f64_to_f32(f64_div(q_rxn64, dt64));
      pmeta.y = f64_to_f32(f64_add(f32_to_f64(pmeta.y), dxi_p));
    }
    if (q_flare_kg > 0.0 && f64_lt(F64_ZERO, h264)) {
      let fl_cap = f64_mul(h264, F64_1P2E8);
      let fl_rem = f64_max(F64_ZERO, f64_sub(fl_cap, f32_to_f64(pmeta.w)));
      if (f64_lt(F64_ZERO, fl_rem)) {
        q_flare64 = f64_min(f64_mul(h264, f32_to_f64(q_flare_kg)), fl_rem);
        pmeta.w = f64_to_f32(f64_add(f32_to_f64(pmeta.w), q_flare64));
        q_rxn_W = q_rxn_W + f64_to_f32(f64_div(q_flare64, dt64));
      }
    }
  }
  let cp_new64 = sw_species_cp_f64(na64, w64, oh64, h264);
  let t_melt64 = f32_to_f64(sw.u5.x); let l_fus64 = f32_to_f64(sw.u5.y);
  let t_boil64 = f32_to_f64(sw.u5.z); let l_vap64 = f32_to_f64(sw.u5.w);
  var H_cur64 = f32_to_f64(ph.z);
  if (reacted || !(ph.z > 0.0)) {
    H_cur64 = f64_add(f64_mul(cp_new64, f32_to_f64(T_old)),
              f64_add(f64_mul(f32_to_f64(am_old), f64_mul(na64, l_fus64)),
                      f64_mul(f32_to_f64(av_old), f64_mul(w64, l_vap64))));
  }
  if ((flags & 2u) != 0u) { H_cur64 = f64_add(H_cur64, f64_mul(cp_old64, f32_to_f64(dt_grid))); }
  H_cur64 = f64_add(H_cur64, f64_add(q_rxn64, q_flare64));
  let th64 = sw_invert_enthalpy_f64(H_cur64, na64, w64, oh64, h264, t_melt64, l_fus64, t_boil64, l_vap64);
  T_new = f64_to_f32(th64.T); am_new = f64_to_f32(th64.am); av_new = f64_to_f32(th64.av); H_new = f64_to_f32(th64.H);
  // Advect position within [2.05*dx, (gn-2.05)*dx]
  let lo_p = 2.05 * dx; let hi_p = (f32(gn) - 2.05) * dx;
  var x_new = pos_m.xyz + dt * v_new;
  x_new = clamp(x_new, vec3<f32>(lo_p), vec3<f32>(hi_p));
  // Deformation gradient F & J2 plasticity / fluid reset
  let f0_j = p_soa[4u * cap + pi]; let f1_pl = p_soa[5u * cap + pi]; let f2_v0 = p_soa[6u * cap + pi];
  var pl_str = f1_pl.w; let vol0 = f2_v0.w;
  let y_na_s = (sp.x / m_tot) * (1.0 - am_new);
  var nf0 = vec3<f32>(1.0, 0.0, 0.0); var nf1 = vec3<f32>(0.0, 1.0, 0.0); var nf2 = vec3<f32>(0.0, 0.0, 1.0);
  var J_new = 1.0;
  if (y_na_s > 0.25) {
    let F_old = mat3x3<f32>(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);
    let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    let C_m = mat3x3<f32>(c0, c1, c2);
    var F_n = (eye + dt * C_m) * F_old;
    let d_f = sw_mat3_det(F_n);
    J_new = select(0.5, clamp(d_f, 0.45, 2.2), d_f > 0.05);
    if (d_f > 0.05) { F_n = F_n * pow(J_new / d_f, 1.0 / 3.0); } else { F_n = eye * pow(J_new, 1.0 / 3.0); }
    let B = F_n * transpose(F_n);
    let tr3 = (B[0].x + B[1].y + B[2].z) * (1.0 / 3.0);
    let d00 = B[0].x - tr3; let d11 = B[1].y - tr3; let d22 = B[2].z - tr3;
    let dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0*(B[0].y*B[0].y + B[0].z*B[0].z + B[1].z*B[1].z);
    let tau_eq = sw.u3.w * pow(J_new, -2.0 / 3.0) * sqrt(max(0.0, 1.5 * dev_n2));
    if (tau_eq > sw.u6.y) {
      let beta = clamp(sw.u6.y / tau_eq, 0.25, 1.0);
      let j13 = pow(J_new, 1.0 / 3.0);
      let F_iso = F_n * (1.0 / max(j13, 1.0e-5));
      F_n = (beta * F_iso + (1.0 - beta) * eye) * j13;
      let d_p = sw_mat3_det(F_n);
      if (d_p > 0.05) { F_n = F_n * pow(J_new / d_p, 1.0 / 3.0); }
      pl_str = pl_str + (1.0 - beta) * 0.5;
    }
    nf0 = F_n[0]; nf1 = F_n[1]; nf2 = F_n[2];
  } else {
    let J_prev = clamp(f0_j.w, 0.5, 2.0);
    J_new = clamp(J_prev * (1.0 + dt * (c0.x + c1.y + c2.z)), 0.5, 2.0);
    let s_j = pow(J_new, 1.0 / 3.0);
    nf0 = vec3<f32>(s_j, 0.0, 0.0); nf1 = vec3<f32>(0.0, s_j, 0.0); nf2 = vec3<f32>(0.0, 0.0, s_j);
  }
  var pflag = 0.0;
  if (sp.w > 0.002 * m_tot || av_new > 0.25) { pflag = 4.0; }
  else if (sp.z > 0.25 * m_tot) { pflag = 3.0; }
  else if (pmeta.x > 0.5) { pflag = select(1.0, 2.0, am_new >= 0.5); }
  pmeta.z = pflag;
  let vis = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);
  p_soa[pi] = vec4<f32>(x_new, m_tot);
  p_soa[cap + pi] = vec4<f32>(v_new, T_new);
  p_soa[2u * cap + pi] = sp;
  p_soa[3u * cap + pi] = vec4<f32>(am_new, av_new, H_new, q_rxn_W);
  p_soa[4u * cap + pi] = vec4<f32>(nf0, J_new);
  p_soa[5u * cap + pi] = vec4<f32>(nf1, pl_str);
  p_soa[6u * cap + pi] = vec4<f32>(nf2, vol0);
  p_soa[7u * cap + pi] = vec4<f32>(c0, 0.0);
  p_soa[8u * cap + pi] = vec4<f32>(c1, 0.0);
  p_soa[9u * cap + pi] = vec4<f32>(c2, 0.0);
  p_soa[10u * cap + pi] = vis;
  p_soa[11u * cap + pi] = pmeta;
}

// === MODULE: sw_telemetry_reduce ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> telemetry_out: array<u32>;

var<workgroup> tr_m_tot_na: array<vec4<u32>, 64>;
var<workgroup> tr_m_w_oh: array<vec4<u32>, 64>;
var<workgroup> tr_m_h2_st: array<vec4<u32>, 64>;
var<workgroup> tr_b: array<vec4<f32>, 64>;
var<workgroup> tr_c: array<vec4<f32>, 64>;
var<workgroup> tr_u: array<vec4<u32>, 64>;

@compute @workgroup_size(64)
fn sw_telemetry_reduce(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let cap = sw.u0.x;
  var m_tot = vec2<u32>(0u, 0u); var m_na = vec2<u32>(0u, 0u);
  var m_h2o = vec2<u32>(0u, 0u); var m_naoh = vec2<u32>(0u, 0u);
  var m_h2 = vec2<u32>(0u, 0u); var m_st = vec2<u32>(0u, 0u);
  var t_max = 0.0; var y_h2_max = 0.0;
  var xi_tot = 0.0; var e_kin = 0.0; var e_th = 0.0; var q_tot = 0.0;
  var nans = 0u; var h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u); var h_hi = 0x01000193u + tid; var act = 0u;
  for (var i = tid; i < cap; i = i + 64u) {
    let pm = p_soa[i]; let vt = p_soa[cap + i]; let sp = p_soa[2u * cap + i];
    let ph = p_soa[3u * cap + i]; let mt = p_soa[11u * cap + i];
    let bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||
              sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||
              sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) ||
              sw_is_nonfinite(ph.z);
    if (bad) { nans = nans + 1u; }
    else if (pm.w > 0.0) {
      act = act + 1u;
      m_tot = f64_add(m_tot, f32_to_f64(pm.w));
      m_na = f64_add(m_na, f32_to_f64(sp.x));
      m_h2o = f64_add(m_h2o, f32_to_f64(sp.y));
      m_naoh = f64_add(m_naoh, f32_to_f64(sp.z));
      m_h2 = f64_add(m_h2, f32_to_f64(sp.w));
      m_st = f64_add(m_st, f32_to_f64(sp.y * clamp(ph.y, 0.0, 1.0)));
      t_max = max(t_max, vt.w);
      if (sp.w > 1.0e-7) { y_h2_max = max(y_h2_max, pm.y); }
      xi_tot = xi_tot + mt.y;
      e_kin = e_kin + 0.5 * pm.w * dot(vt.xyz, vt.xyz);
      e_th = e_th + ph.z; q_tot = q_tot + ph.w;
    }
    let w0 = bitcast<u32>(pm.x) ^ (bitcast<u32>(pm.y) * 0x9e3779b1u) ^ bitcast<u32>(pm.z);
    let w1 = bitcast<u32>(vt.w) ^ (bitcast<u32>(sp.x) * 0x85ebca77u) ^ bitcast<u32>(sp.w);
    h_lo = (h_lo ^ w0) * 0x01000193u;
    h_hi = (h_hi ^ w1) * 0x01000193u;
  }
  tr_m_tot_na[tid] = vec4<u32>(m_tot, m_na);
  tr_m_w_oh[tid] = vec4<u32>(m_h2o, m_naoh);
  tr_m_h2_st[tid] = vec4<u32>(m_h2, m_st);
  tr_b[tid] = vec4<f32>(0.0, 0.0, t_max, y_h2_max);
  tr_c[tid] = vec4<f32>(xi_tot, e_kin, e_th, q_tot);
  tr_u[tid] = vec4<u32>(nans, h_lo, h_hi, act);
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      let a0 = tr_m_tot_na[tid]; let b0 = tr_m_tot_na[tid + s];
      let a1 = tr_m_w_oh[tid]; let b1 = tr_m_w_oh[tid + s];
      let a2 = tr_m_h2_st[tid]; let b2 = tr_m_h2_st[tid + s];
      tr_m_tot_na[tid] = vec4<u32>(f64_add(a0.xy, b0.xy), f64_add(a0.zw, b0.zw));
      tr_m_w_oh[tid] = vec4<u32>(f64_add(a1.xy, b1.xy), f64_add(a1.zw, b1.zw));
      tr_m_h2_st[tid] = vec4<u32>(f64_add(a2.xy, b2.xy), f64_add(a2.zw, b2.zw));
      let ob = tr_b[tid + s]; let oc = tr_c[tid + s]; let ou = tr_u[tid + s];
      tr_b[tid] = vec4<f32>(0.0, 0.0, max(tr_b[tid].z, ob.z), max(tr_b[tid].w, ob.w));
      tr_c[tid] = tr_c[tid] + oc;
      tr_u[tid] = vec4<u32>(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);
    }
    workgroupBarrier();
  }
  if (tid == 0u) {
    let m0 = tr_m_tot_na[0u]; let m1 = tr_m_w_oh[0u]; let m2 = tr_m_h2_st[0u];
    let rb = tr_b[0u]; let rc = tr_c[0u]; let ru = tr_u[0u];
    telemetry_out[0u] = bitcast<u32>(f64_to_f32(m0.xy)); telemetry_out[1u] = bitcast<u32>(f64_to_f32(m0.zw));
    telemetry_out[2u] = bitcast<u32>(f64_to_f32(m1.xy)); telemetry_out[3u] = bitcast<u32>(f64_to_f32(m1.zw));
    telemetry_out[4u] = bitcast<u32>(f64_to_f32(m2.xy)); telemetry_out[5u] = bitcast<u32>(f64_to_f32(m2.zw));
    telemetry_out[6u] = bitcast<u32>(rb.z); telemetry_out[7u] = bitcast<u32>(rb.w);
    telemetry_out[8u] = bitcast<u32>(rc.x); telemetry_out[9u] = bitcast<u32>(rc.y);
    telemetry_out[10u] = bitcast<u32>(rc.z); telemetry_out[11u] = bitcast<u32>(rc.w);
    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y;
    telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;
  }
}

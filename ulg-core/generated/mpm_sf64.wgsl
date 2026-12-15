// ============================================================================
// ULG 2.0 Eshkol Law-Kernel MLS-MPM v2 (WGSL — 2.5 KiB SRAM Cell-Reduced P2G)
// Zero CAS spin loops, Active-Cell Indirect Dispatch, <= 7/8 storage bindings,
// Scale-Invariant Exact 3x3 Jacobi SVD, CFL-Consistent J2, Bitwise Deterministic.
// ============================================================================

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

struct MpmParams {
  grid_dims: vec4<u32>,
  counts: vec4<u32>,
  origin_dt: vec4<f32>,
  spacing_g: vec4<f32>,
  scale_fric: vec4<f32>,
  fsi0: vec4<f32>,
  fsi1: vec4<f32>,
  heat0: vec4<f32>,
  heat1: vec4<f32>,
  spawn_cfg: vec4<u32>,
  obs0: vec4<f32>,
  melt_cfg: vec4<u32>,
  interact0: vec4<f32>,
  interact1: vec4<f32>,
};

struct UnifiedMatRow {
  mech: vec4<f32>, thermo: vec4<f32>, phase: vec4<f32>, em: vec4<f32>,
  nuc: vec4<f32>, nuc2: vec4<f32>, pbr0: vec4<f32>, pbr1: vec4<f32>,
};

struct UnifiedMpmMeta {
  mat_id: u32, body_id: u32, flags: u32, source_elem_idx: u32,
};

struct UnifiedMpmParticleAoS {
  pos_m: vec4<f32>, vel_v0: vec4<f32>, f0_j: vec4<f32>, f1_ep: vec4<f32>,
  f2_r: vec4<f32>, c0_mf: vec4<f32>, c1_dm: vec4<f32>, c2_t: vec4<f32>,
};

fn eshkol_iso_pressure(J: f32, k_vol: f32) -> f32 {
  return ((k_vol * (J - 1.0)) * J);
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f; let b = f - 1.0; let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

fn mat3_det(m: mat3x3<f32>) -> f32 { return dot(m[0], cross(m[1], m[2])); }

fn svd3x3_polar_rot(F: mat3x3<f32>) -> mat3x3<f32> {
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  var s00 = dot(F[0], F[0]); var s11 = dot(F[1], F[1]); var s22 = dot(F[2], F[2]);
  var s01 = dot(F[0], F[1]); var s02 = dot(F[0], F[2]); var s12 = dot(F[1], F[2]);
  let tr_s = s00 + s11 + s22;
  if (!(tr_s > 1.0e-12)) { return eye; }
  var v0 = vec3<f32>(1.0, 0.0, 0.0); var v1 = vec3<f32>(0.0, 1.0, 0.0); var v2 = vec3<f32>(0.0, 0.0, 1.0);
  for (var sw = 0u; sw < 6u; sw = sw + 1u) {
    if (abs(s01) <= 1.0e-7 * (s00 + s11) && abs(s02) <= 1.0e-7 * (s00 + s22) && abs(s12) <= 1.0e-7 * (s11 + s22)) { break; }
    if (abs(s01) > 1.0e-7 * (s00 + s11)) {
      let tau = (s11 - s00) / (2.0 * s01);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = inverseSqrt(1.0 + t * t); let s = t * c;
      let ns00 = c*c*s00 - 2.0*s*c*s01 + s*s*s11; let ns11 = s*s*s00 + 2.0*s*c*s01 + c*c*s11;
      let ns02 = c*s02 - s*s12; let ns12 = s*s02 + c*s12;
      s00 = ns00; s11 = ns11; s01 = 0.0; s02 = ns02; s12 = ns12;
      let nv0 = c*v0 - s*v1; let nv1 = s*v0 + c*v1; v0 = nv0; v1 = nv1;
    }
    if (abs(s02) > 1.0e-7 * (s00 + s22)) {
      let tau = (s22 - s00) / (2.0 * s02);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = inverseSqrt(1.0 + t * t); let s = t * c;
      let ns00 = c*c*s00 - 2.0*s*c*s02 + s*s*s22; let ns22 = s*s*s00 + 2.0*s*c*s02 + c*c*s22;
      let ns01 = c*s01 - s*s12; let ns12 = s*s01 + c*s12;
      s00 = ns00; s22 = ns22; s02 = 0.0; s01 = ns01; s12 = ns12;
      let nv0 = c*v0 - s*v2; let nv2 = s*v0 + c*v2; v0 = nv0; v2 = nv2;
    }
    if (abs(s12) > 1.0e-7 * (s11 + s22)) {
      let tau = (s22 - s11) / (2.0 * s12);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = inverseSqrt(1.0 + t * t); let s = t * c;
      let ns11 = c*c*s11 - 2.0*s*c*s12 + s*s*s22; let ns22 = s*s*s11 + 2.0*s*c*s12 + c*c*s22;
      let ns01 = c*s01 - s*s02; let ns02 = s*s01 + c*s02;
      s11 = ns11; s22 = ns22; s12 = 0.0; s01 = ns01; s02 = ns02;
      let nv1 = c*v1 - s*v2; let nv2 = s*v1 + c*v2; v1 = nv1; v2 = nv2;
    }
  }
  var V = mat3x3<f32>(v0, v1, v2);
  if (mat3_det(V) < 0.0) { V[2] = -V[2]; }
  let b0 = F * V[0]; let b1 = F * V[1]; let b2 = F * V[2];
  let n0 = length(b0); let n1 = length(b1); let n2 = length(b2);
  let n_ref = max(1.0e-6, 1.0e-5 * sqrt(tr_s));
  let g0 = n0 > n_ref; let g1 = n1 > n_ref; let g2 = n2 > n_ref;
  var u0 = vec3<f32>(1.0, 0.0, 0.0); var u1 = vec3<f32>(0.0, 1.0, 0.0); var u2 = vec3<f32>(0.0, 0.0, 1.0);
  if (g0 && g1 && g2) {
    u0 = b0 / n0;
    let o1 = b1 - dot(b1, u0) * u0; u1 = o1 / max(1.0e-8, length(o1));
    let o2 = b2 - dot(b2, u0) * u0 - dot(b2, u1) * u1; u2 = o2 / max(1.0e-8, length(o2));
  } else if (g0 && g1) {
    u0 = b0 / n0; let o1 = b1 - dot(b1, u0) * u0; u1 = o1 / max(1.0e-8, length(o1)); u2 = cross(u0, u1);
  } else if (g0 && g2) {
    u0 = b0 / n0; let o2 = b2 - dot(b2, u0) * u0; u2 = o2 / max(1.0e-8, length(o2)); u1 = cross(u2, u0);
  } else if (g1 && g2) {
    u1 = b1 / n1; let o2 = b2 - dot(b2, u1) * u1; u2 = o2 / max(1.0e-8, length(o2)); u0 = cross(u1, u2);
  } else if (g0) {
    u0 = b0 / n0; let ref_v = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u0.x) < 0.9);
    u1 = normalize(cross(u0, ref_v)); u2 = cross(u0, u1);
  } else if (g1) {
    u1 = b1 / n1; let ref_v = select(vec3<f32>(0.0, 0.0, 1.0), vec3<f32>(1.0, 0.0, 0.0), abs(u1.x) < 0.9);
    u2 = normalize(cross(u1, ref_v)); u0 = cross(u1, u2);
  } else if (g2) {
    u2 = b2 / n2; let ref_v = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u2.x) < 0.9);
    u0 = normalize(cross(u2, ref_v)); u1 = cross(u2, u0);
  } else { return eye; }
  var U = mat3x3<f32>(u0, u1, u2);
  if (mat3_det(U) < 0.0) {
    if (n0 <= n1 && n0 <= n2) { U[0] = -U[0]; }
    else if (n1 <= n0 && n1 <= n2) { U[1] = -U[1]; }
    else { U[2] = -U[2]; }
  }
  return U * transpose(V);
}

// === MODULE: aos_soa_bridge ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> aos_in: array<UnifiedMpmParticleAoS>;
@group(0) @binding(2) var<storage, read_write> p_soa: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mpm_import_aos(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x; let cap = mp.counts.x;
  if (pi >= cap) { return; }
  let p = aos_in[pi];
  p_soa[pi] = p.pos_m;
  p_soa[cap + pi] = p.vel_v0;
  p_soa[2u * cap + pi] = vec4<f32>(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);
  p_soa[3u * cap + pi] = p.f0_j;
  p_soa[4u * cap + pi] = vec4<f32>(p.f1_ep.xyz, p.f2_r.w);
  p_soa[5u * cap + pi] = vec4<f32>(p.f2_r.xyz, 0.0);
  p_soa[6u * cap + pi] = vec4<f32>(p.c0_mf.xyz, 0.0);
  p_soa[7u * cap + pi] = vec4<f32>(p.c1_dm.xyz, 0.0);
  p_soa[8u * cap + pi] = vec4<f32>(p.c2_t.xyz, 0.0);
}

// === MODULE: soa_to_aos ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> aos_out: array<UnifiedMpmParticleAoS>;

@compute @workgroup_size(64)
fn mpm_export_aos(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x; let cap = mp.counts.x;
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi]; let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];
  let f0_j = p_soa[3u * cap + pi]; let f1_r = p_soa[4u * cap + pi]; let f2_p = p_soa[5u * cap + pi];
  let c0 = p_soa[6u * cap + pi]; let c1 = p_soa[7u * cap + pi]; let c2 = p_soa[8u * cap + pi];
  aos_out[pi] = UnifiedMpmParticleAoS(
    pos_m, vel_v0, f0_j,
    vec4<f32>(f1_r.xyz, sth.z), vec4<f32>(f2_p.xyz, f1_r.w),
    vec4<f32>(c0.xyz, sth.x), vec4<f32>(c1.xyz, sth.y), vec4<f32>(c2.xyz, sth.w)
  );
}

// === MODULE: bin_count ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> cell_counts: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;
@group(0) @binding(4) var<storage, read_write> active_meta: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> active_cids: array<u32>;
@group(0) @binding(6) var<storage, read_write> cell_active_id: array<u32>;

@compute @workgroup_size(64)
fn mpm_bin_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i == 0u) {
    atomicStore(&active_meta[0u], 0u);
    atomicStore(&active_meta[1u], 1u);
    atomicStore(&active_meta[2u], 1u);
    atomicStore(&active_meta[3u], 0u);
  }
  if (i < mp.grid_dims.w) {
    atomicStore(&cell_counts[i], 0u);
    cell_active_id[i] = 0xffffffffu;
  }
  if (i < mp.counts.x) { sorted_pidx[i] = 0xffffffffu; }
}

@compute @workgroup_size(64)
fn mpm_bin_count(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let pm = p_soa[pi];
  if (pm.w <= 0.0) { return; }
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let inv_dx = 1.0 / mp.spacing_g.x; let inv_dy = 1.0 / mp.spacing_g.y; let inv_dz = 1.0 / mp.spacing_g.z;
  let gx = clamp((pm.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((pm.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((pm.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);
  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));
  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));
  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));
  let cid = (bz * ny + by) * nx + bx;
  let prev = atomicAdd(&cell_counts[cid], 1u);
  if (prev == 0u) {
    let aid = atomicAdd(&active_meta[0u], 1u);
    if (aid < arrayLength(&active_cids)) {
      active_cids[aid] = cid;
      cell_active_id[cid] = aid;
    }
  } else if (prev == 256u) {
    atomicStore(&active_meta[3u], 1u);
  }
}

// === MODULE: prefix_scan ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> block_sums: array<u32>;
@group(0) @binding(4) var<storage, read_write> cell_cursors: array<u32>;
@group(0) @binding(5) var<storage, read_write> cell_span: array<vec2<u32>>;

var<workgroup> scan_sh: array<u32, 256>;
var<workgroup> scan_grp: array<u32, 32>;

@compute @workgroup_size(256)
fn mpm_scan_blocks(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let base = wgid.x * 512u; let n = mp.grid_dims.w;
  let i0 = base + tid * 2u; let i1 = i0 + 1u;
  var v0 = 0u; if (i0 < n) { v0 = cell_counts[i0]; }
  var v1 = 0u; if (i1 < n) { v1 = cell_counts[i1]; }
  scan_sh[tid] = v0 + v1;
  workgroupBarrier();
  if (tid < 32u) {
    var run = 0u;
    let gbase = tid * 8u;
    for (var k = 0u; k < 8u; k = k + 1u) {
      let v = scan_sh[gbase + k];
      scan_sh[gbase + k] = run;
      run = run + v;
    }
    scan_grp[tid] = run;
  }
  workgroupBarrier();
  if (tid == 0u) {
    var tot = 0u;
    for (var g = 0u; g < 32u; g = g + 1u) {
      let v = scan_grp[g];
      scan_grp[g] = tot;
      tot = tot + v;
    }
    block_sums[wgid.x] = tot;
  }
  workgroupBarrier();
  let off = scan_grp[tid >> 3u] + scan_sh[tid];
  if (i0 < n) { cell_offsets[i0] = off; }
  if (i1 < n) { cell_offsets[i1] = off + v0; }
}

@compute @workgroup_size(256)
fn mpm_scan_block_sums(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let nb = (mp.grid_dims.w + 511u) / 512u;
  let i0 = tid * 2u; let i1 = i0 + 1u;
  var v0 = 0u; if (i0 < nb) { v0 = block_sums[i0]; }
  var v1 = 0u; if (i1 < nb) { v1 = block_sums[i1]; }
  scan_sh[tid] = v0 + v1;
  workgroupBarrier();
  if (tid < 32u) {
    var run = 0u;
    let gbase = tid * 8u;
    for (var k = 0u; k < 8u; k = k + 1u) {
      let v = scan_sh[gbase + k];
      scan_sh[gbase + k] = run;
      run = run + v;
    }
    scan_grp[tid] = run;
  }
  workgroupBarrier();
  if (tid == 0u) {
    var tot = 0u;
    for (var g = 0u; g < 32u; g = g + 1u) {
      let v = scan_grp[g];
      scan_grp[g] = tot;
      tot = tot + v;
    }
  }
  workgroupBarrier();
  let off = scan_grp[tid >> 3u] + scan_sh[tid];
  if (i0 < nb) { block_sums[i0] = off; }
  if (i1 < nb) { block_sums[i1] = off + v0; }
}

@compute @workgroup_size(256)
fn mpm_scan_add_offsets(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let base = wgid.x * 512u; let n = mp.grid_dims.w; let add = block_sums[wgid.x];
  let i0 = base + tid; let i1 = base + tid + 256u;
  if (i0 < n) { let v = cell_offsets[i0] + add; cell_offsets[i0] = v; cell_cursors[i0] = v; cell_span[i0] = vec2<u32>(v, cell_counts[i0]); }
  if (i1 < n) { let v = cell_offsets[i1] + add; cell_offsets[i1] = v; cell_cursors[i1] = v; cell_span[i1] = vec2<u32>(v, cell_counts[i1]); }
}

// === MODULE: bin_scatter ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;

@compute @workgroup_size(64)
fn mpm_bin_scatter_idx(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let pm = p_soa[pi];
  if (pm.w <= 0.0) { return; }
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let inv_dx = 1.0 / mp.spacing_g.x; let inv_dy = 1.0 / mp.spacing_g.y; let inv_dz = 1.0 / mp.spacing_g.z;
  let gx = clamp((pm.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((pm.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((pm.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);
  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));
  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));
  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));
  let cid = (bz * ny + by) * nx + bx;
  let slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < mp.counts.x) { sorted_pidx[slot] = pi; }
}

// === MODULE: cell_sort ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> active_meta: array<u32>;
@group(0) @binding(2) var<storage, read> active_cids: array<u32>;
@group(0) @binding(3) var<storage, read> cell_span: array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> sorted_pidx: array<u32>;

@compute @workgroup_size(64)
fn mpm_cell_sort_idx(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (active_meta[3u] == 0u) { return; }
  let aid = gid.x;
  if (aid >= active_meta[0u]) { return; }
  let cid = active_cids[aid];
  let sp = cell_span[cid];
  let start = sp.x; let cnt = sp.y;
  if (cnt <= 256u || start + cnt > mp.counts.x) { return; }
  var gap = 1u;
  while (gap < cnt / 3u) { gap = gap * 3u + 1u; }
  while (gap >= 1u) {
    for (var i = gap; i < cnt; i = i + 1u) {
      let key = sorted_pidx[start + i];
      var j = i;
      while (j >= gap && sorted_pidx[start + j - gap] > key) {
        sorted_pidx[start + j] = sorted_pidx[start + j - gap];
        j = j - gap;
      }
      sorted_pidx[start + j] = key;
    }
    gap = gap / 3u;
  }
}

// === MODULE: cell_reduce_p2g ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> active_cids: array<u32>;
@group(0) @binding(4) var<storage, read> cell_span: array<vec2<u32>>;
@group(0) @binding(5) var<storage, read> sorted_pidx: array<u32>;
@group(0) @binding(6) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> cell_corners: array<vec4<u32>>;

var<workgroup> sh_cid_span: vec4<u32>;
var<workgroup> sh_pidx: array<u32, 256>;
var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;
var<workgroup> sh_mv_eth: array<vec4<f32>, 32>;
var<workgroup> sh_a0_mcp: array<vec4<f32>, 32>;
var<workgroup> sh_a1_pin: array<vec4<f32>, 32>;
var<workgroup> sh_a2_pad: array<vec4<f32>, 32>;

@compute @workgroup_size(32)
fn mpm_cell_reduce_p2g(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let aid = wgid.x; let tid = lid.x;
  if (tid == 0u) {
    let cid0 = active_cids[aid];
    let sp0 = cell_span[cid0];
    sh_cid_span = vec4<u32>(cid0, sp0.x, sp0.y, 0u);
  }
  let info = workgroupUniformLoad(&sh_cid_span);
  let cid = info.x; let start = info.y; let cnt = info.z;
  if (cnt == 0u) { return; }
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let cap = mp.counts.x;
  let use_sram_sort = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);
  if (use_sram_sort) {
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
            if ((asc && vi > vj) || (!asc && vi < vj)) {
              sh_pidx[idx] = vj; sh_pidx[ixj] = vi;
            }
          }
          workgroupBarrier();
        }
      }
    }
  }
  let bx = cid % nx; let by = (cid / nx) % ny; let bz = cid / (nx * ny);
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let inv_dx = 1.0 / dx; let inv_dy = 1.0 / dy; let inv_dz = 1.0 / dz;
  let dx_min = min(dx, min(dy, dz));
  let dt = mp.origin_dt.w;
  let cfl_r = dx_min / max(1.0e-5, dt);
  let cfl_r2 = 0.14 * cfl_r * cfl_r;
  let inv_dx_min2 = 1.0 / (dx_min * dx_min);
  let s_dx = -4.0 * dt * inv_dx;
  let s_dy = -4.0 * dt * inv_dy;
  let s_dz = -4.0 * dt * inv_dz;
  let n_mats = max(1u, arrayLength(&materials));
  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);
  let fa_off = f32(a_off); let fb_off = f32(b_off); let fc_off = f32(c_off);
  let ka0 = select(0.0, 0.75, a_off == 1); let ka1 = select(0.5, -1.0, a_off == 1); let ka2 = 1.5 - 0.5 * fa_off;
  let kb0 = select(0.0, 0.75, b_off == 1); let kb1 = select(0.5, -1.0, b_off == 1); let kb2 = 1.5 - 0.5 * fb_off;
  let kc0 = select(0.0, 0.75, c_off == 1); let kc1 = select(0.5, -1.0, c_off == 1); let kc2 = 1.5 - 0.5 * fc_off;
  let is_center = (tid == 13u);
  var m_acc = vec2<u32>(0u, 0u);
  var px_acc = vec2<u32>(0u, 0u);
  var py_acc = vec2<u32>(0u, 0u);
  var pz_acc = vec2<u32>(0u, 0u);
  var eth_acc = 0.0; var mcp_acc = 0.0; var pinned_any = 0.0;
  for (var base = 0u; base < cnt; base = base + 32u) {
    let chunk = min(32u, cnt - base);
    if (tid < chunk) {
      var pi = cap;
      if (use_sram_sort) { pi = sh_pidx[base + tid]; }
      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }
      if (pi < cap) {
        let pos_m = p_soa[pi];
        let mass = pos_m.w;
        if (mass > 0.0) {
          let vel_v0 = p_soa[cap + pi];
          let sth = p_soa[2u * cap + pi];
          let mt = mpm_meta[pi];
          let mat = materials[min(mt.mat_id, n_mats - 1u)];
          let rho0 = max(100.0, mat.mech.x);
          let k_mat = max(1.0e8, mat.mech.y);
          let g_mat = max(0.0, mat.mech.z);
          let cp_mat = max(120.0, mat.thermo.z);
          let k_th = max(0.1, mat.thermo.w);
          let stiff_scale = min(1.0, (rho0 * cfl_r2) / max(1.0e5, k_mat + 1.3333333 * g_mat));
          let k_num = k_mat * stiff_scale; let g_num = g_mat * stiff_scale;
          let melt_f = clamp(sth.x, 0.0, 1.0); let dmg = clamp(sth.y, 0.0, 1.0);
          let vol0 = max(1.0e-7, vel_v0.w);
          let f0 = p_soa[3u * cap + pi].xyz; let f1 = p_soa[4u * cap + pi].xyz; let f2 = p_soa[5u * cap + pi].xyz;
          let c0 = p_soa[6u * cap + pi].xyz; let c1 = p_soa[7u * cap + pi].xyz; let c2 = p_soa[8u * cap + pi].xyz;
          let F = mat3x3<f32>(f0, f1, f2);
          let det_f = mat3_det(F);
          let J = select(0.35, clamp(det_f, 0.35, 3.0), det_f > 0.05);
          let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
          let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), J < 1.0);
          let p_iso = eshkol_iso_pressure(J, k_vol);
          let g_eff = g_num * intact_tens;
          let B = F * transpose(F);
          let gj = g_eff * pow(J, -2.0 / 3.0);
          let p_minus_iso = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);
          let mu_visc = melt_f * min(k_num * dt * 0.25, 2.5e3);
          let s01 = c0.y + c1.x; let s02 = c0.z + c2.x; let s12 = c1.z + c2.y;
          let t01 = gj * B[0].y + mu_visc * s01;
          let t02 = gj * B[0].z + mu_visc * s02;
          let t12 = gj * B[1].z + mu_visc * s12;
          let tau0 = vec3<f32>(p_minus_iso + gj * B[0].x + mu_visc * (2.0 * c0.x), t01, t02);
          let tau1 = vec3<f32>(t01, p_minus_iso + gj * B[1].y + mu_visc * (2.0 * c1.y), t12);
          let tau2 = vec3<f32>(t02, t12, p_minus_iso + gj * B[2].z + mu_visc * (2.0 * c2.z));
          let A0_dx = (mass * dx) * c0 + tau0 * (vol0 * s_dx);
          let A1_dy = (mass * dy) * c1 + tau1 * (vol0 * s_dy);
          let A2_dz = (mass * dz) * c2 + tau2 * (vol0 * s_dz);
          let gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);
          let gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);
          let gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);
          let cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt * inv_dx_min2 * 2.0, 0.0, 0.20);
          let mcp_cond = mass * cp_mat * cond_frac;
          let dt_temp = clamp(sth.w - 300.0, -299.0, 9500.0);
          let pin_f = select(0.0, 1.0, ((mt.flags & 1u) != 0u) && (melt_f < 0.55));
          sh_fpos_m[tid] = vec4<f32>(gx - f32(bx), gy - f32(by), gz - f32(bz), mass);
          sh_mv_eth[tid] = vec4<f32>(mass * vel_v0.xyz, mcp_cond * dt_temp);
          sh_a0_mcp[tid] = vec4<f32>(A0_dx, mcp_cond);
          sh_a1_pin[tid] = vec4<f32>(A1_dy, pin_f);
          sh_a2_pad[tid] = vec4<f32>(A2_dz, 0.0);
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
        let mv_e = sh_mv_eth[k]; let a0_m = sh_a0_mcp[k]; let a1_p = sh_a1_pin[k]; let a2 = sh_a2_pad[k];
        let aff = mv_e.xyz + a0_m.xyz * (fa_off - fm.x) + a1_p.xyz * (fb_off - fm.y) + a2.xyz * (fc_off - fm.z);
        m_acc = f64_add(m_acc, f32_mul_to_f64(w, mass));
        px_acc = f64_add(px_acc, f32_mul_to_f64(w, aff.x));
        py_acc = f64_add(py_acc, f32_mul_to_f64(w, aff.y));
        pz_acc = f64_add(pz_acc, f32_mul_to_f64(w, aff.z));
        if (a0_m.w > 0.0) { eth_acc = eth_acc + w * mv_e.w; mcp_acc = mcp_acc + w * a0_m.w; }
        if (is_center && a1_p.w > 0.5) { pinned_any = 1.0; }
      }
    }
    workgroupBarrier();
  }
  if (tid < 27u) {
    let out_i = (aid * 27u + tid) * 3u;
    cell_corners[out_i] = vec4<u32>(px_acc.x, px_acc.y, py_acc.x, py_acc.y);
    cell_corners[out_i + 1u] = vec4<u32>(pz_acc.x, pz_acc.y, m_acc.x, m_acc.y);
    cell_corners[out_i + 2u] = vec4<u32>(bitcast<u32>(eth_acc), bitcast<u32>(mcp_acc), bitcast<u32>(pinned_any), 0u);
  }
}

// === MODULE: node_collect_update ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> cell_active_id: array<u32>;
@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read_write> grid_out: array<vec4<f32>>;

var<workgroup> sh_aid: array<u32, 216>;
var<workgroup> sh_any_active: atomic<u32>;

@compute @workgroup_size(4, 4, 4)
fn mpm_node_collect_update(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(local_invocation_index) lidx: u32,
  @builtin(global_invocation_id) gid: vec3<u32>
) {
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  if (lidx == 0u) { atomicStore(&sh_any_active, 0u); }
  workgroupBarrier();
  let base_x = i32(wgid.x * 4u) - 2; let base_y = i32(wgid.y * 4u) - 2; let base_z = i32(wgid.z * 4u) - 2;
  let max_bx = i32(nx) - 3; let max_by = i32(ny) - 3; let max_bz = i32(nz) - 3;
  var local_any = 0u;
  for (var k = lidx; k < 216u; k = k + 64u) {
    let hx = i32(k % 6u); let hy = i32((k / 6u) % 6u); let hz = i32(k / 36u);
    let bx = base_x + hx; let by = base_y + hy; let bz = base_z + hz;
    var aid = 0xffffffffu;
    if (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz) {
      aid = cell_active_id[(u32(bz) * ny + u32(by)) * nx + u32(bx)];
    }
    sh_aid[k] = aid;
    if (aid != 0xffffffffu) { local_any = 1u; }
  }
  if (local_any != 0u) { atomicStore(&sh_any_active, 1u); }
  workgroupBarrier();
  let any_act = atomicLoad(&sh_any_active);
  let ix = gid.x; let iy = gid.y; let iz = gid.z;
  if (ix >= nx || iy >= ny || iz >= nz) { return; }
  let n_idx = (iz * ny + iy) * nx + ix;
  let n_total = mp.grid_dims.w;
  if (any_act == 0u) {
    grid_out[n_idx] = vec4<f32>(0.0);
    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);
    return;
  }
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  var m_acc = vec2<u32>(0u, 0u); var px_acc = vec2<u32>(0u, 0u);
  var py_acc = vec2<u32>(0u, 0u); var pz_acc = vec2<u32>(0u, 0u);
  var eth_acc = 0.0; var mcp_acc = 0.0; var is_pinned = false;
  for (var dz_i = 0u; dz_i < 3u; dz_i = dz_i + 1u) {
    let c_off = 2u - dz_i;
    let hz_base = (lid.z + dz_i) * 36u;
    for (var dy_i = 0u; dy_i < 3u; dy_i = dy_i + 1u) {
      let b_off = 2u - dy_i;
      let hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;
      for (var dx_i = 0u; dx_i < 3u; dx_i = dx_i + 1u) {
        let aid = sh_aid[hy_base + dx_i];
        if (aid == 0xffffffffu) { continue; }
        let a_off = 2u - dx_i;
        let corner = (c_off * 3u + b_off) * 3u + a_off;
        let ci = (aid * 27u + corner) * 3u;
        let c0 = cell_corners[ci];
        let c1 = cell_corners[ci + 1u];
        let c2 = cell_corners[ci + 2u];
        px_acc = f64_add(px_acc, c0.xy);
        py_acc = f64_add(py_acc, c0.zw);
        pz_acc = f64_add(pz_acc, c1.xy);
        m_acc = f64_add(m_acc, c1.zw);
        eth_acc = eth_acc + bitcast<f32>(c2.x); mcp_acc = mcp_acc + bitcast<f32>(c2.y);
        if (bitcast<f32>(c2.z) > 0.5) { is_pinned = true; }
      }
    }
  }
  let m = f64_to_f32(m_acc);
  if (!(m > 1.0e-12)) {
    grid_out[n_idx] = vec4<f32>(0.0);
    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);
    return;
  }
  var v = vec3<f32>(f64_to_f32(f64_div(px_acc, m_acc)), f64_to_f32(f64_div(py_acc, m_acc)), f64_to_f32(f64_div(pz_acc, m_acc)));
  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) { v = vec3<f32>(0.0); }
  var t_node = mp.fsi1.w; var has_t = 0.0;
  if (mcp_acc > 1.0e-30) { t_node = clamp(300.0 + (eth_acc / mcp_acc), 1.9, 10000.0); has_t = 1.0; }
  if (is_pinned) {
    grid_out[n_idx] = vec4<f32>(0.0, 0.0, 0.0, m);
    grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 1.0, 0.0);
    return;
  }
  let dt = mp.origin_dt.w;
  v.y = v.y + mp.spacing_g.w * dt;
  if (mp.scale_fric.w > 0.0) { v = v * exp(-mp.scale_fric.w * dt); }
  let y_world = mp.origin_dt.y + f32(iy) * dy;
  let mu = max(0.0, mp.scale_fric.z);
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {
    let dv_n = -v.y; v.y = 0.0;
    let vt_len = length(vec2<f32>(v.x, v.z));
    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.z = v.z * sc; }
  }
  if (iy >= ny - 2u && v.y > 0.0) { v.y = 0.0; }
  if (ix <= 1u && v.x < 0.0) { v.x = 0.0; }
  if (ix >= nx - 2u && v.x > 0.0) { v.x = 0.0; }
  if (iz <= 1u && v.z < 0.0) { v.z = 0.0; }
  if (iz >= nz - 2u && v.z > 0.0) { v.z = 0.0; }
  let dx_min = min(dx, min(dy, dz));
  let v_cap = min(65.0, 0.45 * dx_min / max(1.0e-6, dt));
  let spd = length(v);
  if (spd > v_cap) { v = v * (v_cap / spd); }
  grid_out[n_idx] = vec4<f32>(v, m);
  grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 0.0, has_body);
}

// === MODULE: g2p_svd ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> sorted_pidx: array<u32>;
@group(0) @binding(4) var<storage, read> grid_out: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mpm_g2p_svd(@builtin(global_invocation_id) gid: vec3<u32>) {
  let si = gid.x; let cap = mp.counts.x;
  if (si >= cap) { return; }
  let pi = sorted_pidx[si];
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi]; let mass = pos_m.w;
  if (mass <= 0.0) { return; }
  let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];
  let mt = mpm_meta[pi];
  let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];
  let rho0 = max(100.0, mat.mech.x); let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z); let sig_y0 = max(1.0e5, mat.mech.w);
  let t_melt = max(250.0, mat.thermo.x); let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w); let dh_fus = max(2.0e4, mat.phase.x);
  let dt = mp.origin_dt.w;
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let n_total = mp.grid_dims.w;
  let inv_dx = 1.0 / dx; let inv_dy = 1.0 / dy; let inv_dz = 1.0 / dz;
  let gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);
  let bx = i32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));
  let by = i32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));
  let bz = i32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));
  let fx = gx - f32(bx); let fy = gy - f32(by); let fz = gz - f32(bz);
  let wx = max(bspline_w(fx), vec3<f32>(0.0));
  let wy = max(bspline_w(fy), vec3<f32>(0.0));
  let wz = max(bspline_w(fz), vec3<f32>(0.0));
  let wxd = wx * (vec3<f32>(-fx, 1.0 - fx, 2.0 - fx) * (4.0 * inv_dx));
  let wyd = wy * (vec3<f32>(-fy, 1.0 - fy, 2.0 - fy) * (4.0 * inv_dy));
  let wzd = wz * (vec3<f32>(-fz, 1.0 - fz, 2.0 - fz) * (4.0 * inv_dz));
  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);
  var t_grid_sum = 0.0; var t_w_sum = 0.0;
  for (var c = 0; c < 3; c = c + 1) {
    let z_base = u32(bz + c) * ny;
    var pv = vec3<f32>(0.0); var pc0 = vec3<f32>(0.0); var pc1 = vec3<f32>(0.0);
    var ptg = 0.0; var ptw = 0.0;
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let rb = (z_base + u32(by + b_i)) * nx + u32(bx);
      let v0 = grid_out[rb].xyz; let v1 = grid_out[rb + 1u].xyz; let v2 = grid_out[rb + 2u].xyz;
      let g0 = grid_out[n_total + rb]; let g1 = grid_out[n_total + rb + 1u]; let g2 = grid_out[n_total + rb + 2u];
      let rv = wx.x * v0 + wx.y * v1 + wx.z * v2;
      let rc0 = wxd.x * v0 + wxd.y * v1 + wxd.z * v2;
      let wyb = wy[b_i];
      pv = pv + wyb * rv; pc0 = pc0 + wyb * rc0; pc1 = pc1 + wyd[b_i] * rv;
      let f0 = select(0.0, wx.x, g0.y > 0.5); let f1 = select(0.0, wx.y, g1.y > 0.5); let f2 = select(0.0, wx.z, g2.y > 0.5);
      ptg = ptg + wyb * (f0 * g0.x + f1 * g1.x + f2 * g2.x);
      ptw = ptw + wyb * (f0 + f1 + f2);
    }
    let wzc = wz[c];
    v_new = v_new + wzc * pv; c0 = c0 + wzc * pc0; c1 = c1 + wzc * pc1; c2 = c2 + wzd[c] * pv;
    t_grid_sum = t_grid_sum + wzc * ptg; t_w_sum = t_w_sum + wzc * ptw;
  }
  var melt_f = clamp(sth.x, 0.0, 1.0); var dmg = clamp(sth.y, 0.0, 1.0);
  var eq_pl = max(0.0, sth.z); var t_p = max(1.9, sth.w);
  let h_sol = cp_mat * t_melt; let h_liq = h_sol + dh_fus;
  var h_cur = cp_mat * t_p + melt_f * dh_fus;
  if (t_w_sum > 1.0e-4) {
    let cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
    h_cur = max(cp_mat * 1.9, h_cur + cp_mat * ((t_grid_sum / t_w_sum) - t_p) * cond_frac);
  }
  if (h_cur <= h_sol) { melt_f = 0.0; t_p = h_cur / cp_mat; }
  else if (h_cur >= h_liq) { melt_f = 1.0; t_p = t_melt + (h_cur - h_liq) / cp_mat; }
  else { melt_f = clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0); t_p = t_melt; }
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  let is_pinned = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  if (is_pinned) {
    /* Audit #7: zero velocity & C, reset F = I, skip advection/SVD */
    p_soa[cap + pi] = vec4<f32>(0.0, 0.0, 0.0, vel_v0.w);
    p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);
    p_soa[3u * cap + pi] = vec4<f32>(1.0, 0.0, 0.0, 1.0);
    p_soa[4u * cap + pi] = vec4<f32>(0.0, 1.0, 0.0, p_soa[4u * cap + pi].w);
    p_soa[5u * cap + pi] = vec4<f32>(0.0, 0.0, 1.0, 0.0);
    p_soa[6u * cap + pi] = vec4<f32>(0.0); p_soa[7u * cap + pi] = vec4<f32>(0.0); p_soa[8u * cap + pi] = vec4<f32>(0.0);
    return;
  }
  var pos_new = pos_m.xyz + v_new * dt;
  let xmin = mp.origin_dt.x + 1.15 * dx; let xmax = mp.origin_dt.x + (f32(nx) - 2.15) * dx;
  let ymin = max(mp.scale_fric.y, mp.origin_dt.y + 1.15 * dy); let ymax = mp.origin_dt.y + (f32(ny) - 2.15) * dy;
  let zmin = mp.origin_dt.z + 1.15 * dz; let zmax = mp.origin_dt.z + (f32(nz) - 2.15) * dz;
  /* Audit #8: zero outward velocity whenever particle hits clamp boundary */
  if (pos_new.x < xmin) { pos_new.x = xmin; v_new.x = max(0.0, v_new.x); }
  else if (pos_new.x > xmax) { pos_new.x = xmax; v_new.x = min(0.0, v_new.x); }
  if (pos_new.y < ymin) { pos_new.y = ymin; v_new.y = max(0.0, v_new.y); }
  else if (pos_new.y > ymax) { pos_new.y = ymax; v_new.y = min(0.0, v_new.y); }
  if (pos_new.z < zmin) { pos_new.z = zmin; v_new.z = max(0.0, v_new.z); }
  else if (pos_new.z > zmax) { pos_new.z = zmax; v_new.z = min(0.0, v_new.z); }
  let F_old = mat3x3<f32>(p_soa[3u * cap + pi].xyz, p_soa[4u * cap + pi].xyz, p_soa[5u * cap + pi].xyz);
  let I_dtC = mat3x3<f32>(eye[0] + dt * c0, eye[1] + dt * c1, eye[2] + dt * c2);
  var F_new = I_dtC * F_old;
  let det_trial = mat3_det(F_new);
  let J_new = select(0.35, clamp(det_trial, 0.35, 3.0), det_trial > 0.05);
  if (melt_f >= 0.65 || !(det_trial > 0.05)) {
    let s_iso = pow(J_new, 1.0 / 3.0);
    F_new = mat3x3<f32>(vec3<f32>(s_iso, 0.0, 0.0), vec3<f32>(0.0, s_iso, 0.0), vec3<f32>(0.0, 0.0, s_iso));
  } else if (g_mat > 0.0) {
    /* Audit #3: CFL-consistent g_num + exact AM-GM elastic SVD bypass (dev_norm^2 <= tr(F^T F) - 3*det^(2/3)) */
    let m_mat = k_mat + 1.3333333 * g_mat;
    let cfl_r = dx_min / max(1.0e-5, dt);
    let stiff_scale = min(1.0, (0.14 * rho0 * cfl_r * cfl_r) / max(1.0e5, m_mat));
    let g_num = g_mat * stiff_scale;
    let eps_y = sig_y0 / max(1.0e5, 2.0 * max(1.0e5, g_num));
    var run_svd = !(det_trial > 0.0) || !(eps_y >= 3.0e-3);
    if (!run_svd) {
      let tr_ftf = dot(F_new[0], F_new[0]) + dot(F_new[1], F_new[1]) + dot(F_new[2], F_new[2]);
      let dev2_ub = tr_ftf - 3.0 * pow(det_trial, 2.0 / 3.0);
      let eps_safe = 0.95 * eps_y;
      run_svd = !(dev2_ub + 8.0e-6 * tr_ftf <= eps_safe * eps_safe);
    }
    if (run_svd) {
      let R = svd3x3_polar_rot(F_new);
      let U_sym = transpose(R) * F_new;
      let tr_e = (U_sym[0].x + U_sym[1].y + U_sym[2].z - 3.0) * (1.0 / 3.0);
      let d0 = vec3<f32>(U_sym[0].x - 1.0 - tr_e, U_sym[0].y, U_sym[0].z);
      let d1 = vec3<f32>(U_sym[1].x, U_sym[1].y - 1.0 - tr_e, U_sym[1].z);
      let d2 = vec3<f32>(U_sym[2].x, U_sym[2].y, U_sym[2].z - 1.0 - tr_e);
      let dev_norm = sqrt(max(0.0, dot(d0, d0) + dot(d1, d1) + dot(d2, d2)));
      if (dev_norm > eps_y && dev_norm > 1.0e-6) {
        let shrink = eps_y / dev_norm;
        eq_pl = eq_pl + (dev_norm - eps_y);
        let U_ret = mat3x3<f32>(
          vec3<f32>(1.0 + tr_e + d0.x * shrink, d0.y * shrink, d0.z * shrink),
          vec3<f32>(d1.x * shrink, 1.0 + tr_e + d1.y * shrink, d1.z * shrink),
          vec3<f32>(d2.x * shrink, d2.y * shrink, 1.0 + tr_e + d2.z * shrink)
        );
        F_new = R * U_ret;
      }
    }
  }
  p_soa[pi] = vec4<f32>(pos_new, mass);
  p_soa[cap + pi] = vec4<f32>(v_new, vel_v0.w);
  p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);
  p_soa[3u * cap + pi] = vec4<f32>(F_new[0], J_new);
  p_soa[4u * cap + pi] = vec4<f32>(F_new[1], p_soa[4u * cap + pi].w);
  p_soa[5u * cap + pi] = vec4<f32>(F_new[2], 0.0);
  p_soa[6u * cap + pi] = vec4<f32>(c0, 0.0);
  p_soa[7u * cap + pi] = vec4<f32>(c1, 0.0);
  p_soa[8u * cap + pi] = vec4<f32>(c2, 0.0);
}

// === MODULE: reduce_pass1 ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> partials: array<vec4<f32>>;

var<workgroup> red_a: array<vec4<f32>, 256>;
var<workgroup> red_b: array<vec4<f32>, 256>;
var<workgroup> red_c: array<vec4<f32>, 256>;

@compute @workgroup_size(256)
fn mpm_reduce_pass1(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let pi = wgid.x * 256u + tid; let cap = mp.counts.x;
  var va = vec4<f32>(0.0); // active, mass, ke, max_t
  var vb = vec4<f32>(0.0); // px, py, pz, melt_mass
  var vc = vec4<f32>(0.0); // molten_cnt, frac_cnt, max_dmg, max_ep
  if (pi < cap) {
    let pm = p_soa[pi];
    if (pm.w > 0.0) {
      let vv = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];
      let mf = clamp(sth.x, 0.0, 1.0); let dm = clamp(sth.y, 0.0, 1.0);
      va = vec4<f32>(1.0, pm.w, 0.5 * pm.w * dot(vv.xyz, vv.xyz), sth.w);
      vb = vec4<f32>(pm.w * vv.x, pm.w * vv.y, pm.w * vv.z, pm.w * mf);
      vc = vec4<f32>(select(0.0, 1.0, mf >= 0.5), select(0.0, 1.0, dm >= 0.65), dm, sth.z);
    }
  }
  red_a[tid] = va; red_b[tid] = vb; red_c[tid] = vc;
  for (var s = 128u; s > 0u; s = s >> 1u) {
    workgroupBarrier();
    if (tid < s) {
      let oa = red_a[tid + s]; let oc = red_c[tid + s];
      red_a[tid] = vec4<f32>(red_a[tid].x + oa.x, red_a[tid].y + oa.y, red_a[tid].z + oa.z, max(red_a[tid].w, oa.w));
      red_b[tid] = red_b[tid] + red_b[tid + s];
      red_c[tid] = vec4<f32>(red_c[tid].x + oc.x, red_c[tid].y + oc.y, max(red_c[tid].z, oc.z), max(red_c[tid].w, oc.w));
    }
  }
  if (tid == 0u) {
    partials[wgid.x * 3u] = red_a[0u]; partials[wgid.x * 3u + 1u] = red_b[0u]; partials[wgid.x * 3u + 2u] = red_c[0u];
  }
}

// === MODULE: reduce_pass2 ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> partials: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> metrics_out: array<vec4<f32>>;

var<workgroup> r2_a: array<vec4<f32>, 256>;
var<workgroup> r2_b: array<vec4<f32>, 256>;
var<workgroup> r2_c: array<vec4<f32>, 256>;

@compute @workgroup_size(256)
fn mpm_reduce_pass2(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let n_wg = (mp.counts.x + 255u) / 256u;
  var va = vec4<f32>(0.0); var vb = vec4<f32>(0.0); var vc = vec4<f32>(0.0);
  for (var i = tid; i < n_wg; i = i + 256u) {
    let pa = partials[i * 3u]; let pb = partials[i * 3u + 1u]; let pc = partials[i * 3u + 2u];
    va = vec4<f32>(va.x + pa.x, va.y + pa.y, va.z + pa.z, max(va.w, pa.w));
    vb = vb + pb;
    vc = vec4<f32>(vc.x + pc.x, vc.y + pc.y, max(vc.z, pc.z), max(vc.w, pc.w));
  }
  r2_a[tid] = va; r2_b[tid] = vb; r2_c[tid] = vc;
  for (var s = 128u; s > 0u; s = s >> 1u) {
    workgroupBarrier();
    if (tid < s) {
      let oa = r2_a[tid + s]; let oc = r2_c[tid + s];
      r2_a[tid] = vec4<f32>(r2_a[tid].x + oa.x, r2_a[tid].y + oa.y, r2_a[tid].z + oa.z, max(r2_a[tid].w, oa.w));
      r2_b[tid] = r2_b[tid] + r2_b[tid + s];
      r2_c[tid] = vec4<f32>(r2_c[tid].x + oc.x, r2_c[tid].y + oc.y, max(r2_c[tid].z, oc.z), max(r2_c[tid].w, oc.w));
    }
  }
  if (tid == 0u) { metrics_out[0u] = r2_a[0u]; metrics_out[1u] = r2_b[0u]; metrics_out[2u] = r2_c[0u]; }
}

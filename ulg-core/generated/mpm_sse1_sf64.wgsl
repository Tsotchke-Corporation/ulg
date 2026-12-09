// ============================================================================
// ULG 2.0 Canonical ADR-0003 SSE1/SST1-Native Eshkol Multi-Law MLS-MPM (WGSL)
// Consumes schroederSpatialDirectoryGpu single-buffer SSE1 (0x53534531) +
// SST1 (0x53535431) directly (ZERO private grid, ZERO duplicate prefix scan),
// 2.5 KiB Workgroup-SRAM Cell-Reduced P2G via dispatchWorkgroupsIndirect,
// Dynamic Eshkol Constitutive/Stefan/Fourier/Representative-Sampling Laws,
// and Direct Sparse-Brick Atlas Emitter for webgpu-marching-cubes.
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

const SS_DIR_MAGIC_U32: u32 = 0x53534531u;
const SS_TILE_AUX_MAGIC_U32: u32 = 0x53535431u;
const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;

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

fn eshkol_tait_pressure(j_val: f32, stiffnessPa: f32, gamma: f32) -> f32 {
  return (stiffnessPa * (pow((1.0 / j_val), gamma) - 1.0));
}

fn eshkol_stefan_melt_fraction(h_spec: f32, h_sol: f32, dh_fus: f32) -> f32 {
  return min(1.0, max(0.0, ((h_spec - h_sol) / dh_fus)));
}

fn eshkol_fourier_cond_alpha(k_th: f32, rho0: f32, cp_mat: f32, dt: f32, dx_min: f32) -> f32 {
  return min(0.2, max(0.0, (2.0 * (((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min)))));
}

fn eshkol_rep_mass_scale(mass_phys: f32, rep_count: f32) -> f32 {
  return (mass_phys * max(1.0, rep_count));
}

fn ss_signed_order_u32(v: i32) -> u32 { return bitcast<u32>(v) ^ 0x80000000u; }
fn ss_unsign_order_i32(u: u32) -> i32 { return bitcast<i32>(u ^ 0x80000000u); }
fn ss_dir_header_ok(magic: u32, ver: u32, status: u32) -> bool {
  return (magic == SS_DIR_MAGIC_U32) && (ver == 1u || ver == 2u) && ((status & 3u) == 3u) && ((status & 28u) == 0u);
}
fn ss_dir_aux_safe(dir_len: u32, w32: u32, w17: u32) -> u32 {
  if (dir_len < 48u || w32 > dir_len || w17 > dir_len - w32) { return SS_DIR_INVALID_CELL; }
  let aux = w32 + w17;
  if (aux > dir_len || dir_len - aux < 16u) { return SS_DIR_INVALID_CELL; }
  return aux;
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
    if (abs(s01) > 1.0e-7 * (s00 + s11)) {
      let tau = (s11 - s00) / (2.0 * s01);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t); let s = t * c;
      let ns00 = c*c*s00 - 2.0*s*c*s01 + s*s*s11; let ns11 = s*s*s00 + 2.0*s*c*s01 + c*c*s11;
      let ns02 = c*s02 - s*s12; let ns12 = s*s02 + c*s12;
      s00 = ns00; s11 = ns11; s01 = 0.0; s02 = ns02; s12 = ns12;
      let nv0 = c*v0 - s*v1; let nv1 = s*v0 + c*v1; v0 = nv0; v1 = nv1;
    }
    if (abs(s02) > 1.0e-7 * (s00 + s22)) {
      let tau = (s22 - s00) / (2.0 * s02);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t); let s = t * c;
      let ns00 = c*c*s00 - 2.0*s*c*s02 + s*s*s22; let ns22 = s*s*s00 + 2.0*s*c*s02 + c*c*s22;
      let ns01 = c*s01 - s*s12; let ns12 = s*s01 + c*s12;
      s00 = ns00; s22 = ns22; s02 = 0.0; s01 = ns01; s12 = ns12;
      let nv0 = c*v0 - s*v2; let nv2 = s*v0 + c*v2; v0 = nv0; v2 = nv2;
    }
    if (abs(s12) > 1.0e-7 * (s11 + s22)) {
      let tau = (s22 - s11) / (2.0 * s12);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t); let s = t * c;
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
    u0 = b0 / n0; let rv = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u0.x) < 0.9);
    u1 = normalize(cross(u0, rv)); u2 = cross(u0, u1);
  } else if (g1) {
    u1 = b1 / n1; let rv = select(vec3<f32>(0.0, 0.0, 1.0), vec3<f32>(1.0, 0.0, 0.0), abs(u1.x) < 0.9);
    u2 = normalize(cross(u1, rv)); u0 = cross(u1, u2);
  } else if (g2) {
    u2 = b2 / n2; let rv = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u2.x) < 0.9);
    u0 = normalize(cross(u2, rv)); u1 = cross(u2, u0);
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
  let rep_w = max(1.0, mp.interact0.x);
  p_soa[pi] = p.pos_m;
  p_soa[cap + pi] = p.vel_v0;
  p_soa[2u * cap + pi] = vec4<f32>(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);
  p_soa[3u * cap + pi] = p.f0_j;
  p_soa[4u * cap + pi] = vec4<f32>(p.f1_ep.xyz, p.f2_r.w);
  p_soa[5u * cap + pi] = vec4<f32>(p.f2_r.xyz, rep_w);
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

// === MODULE: sse1_prep_indirect ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read_write> active_meta: array<u32>;

@compute @workgroup_size(64)
fn mpm_sse1_prep_indirect(@builtin(local_invocation_id) lid: vec3<u32>) {
  if (lid.x != 0u) { return; }
  let dir_len = arrayLength(&ss_dir);
  var n_cells = 0u;
  if (dir_len >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {
    let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
    if (aux != SS_DIR_INVALID_CELL && ss_dir[aux] == SS_TILE_AUX_MAGIC_U32) {
      let tile_cells = (mp.grid_dims.x - 2u) * (mp.grid_dims.y - 2u) * (mp.grid_dims.z - 2u);
      n_cells = min(ss_dir[18u], min(tile_cells, mp.counts.x));
    }
  }
  active_meta[0u] = n_cells;
  active_meta[1u] = 1u;
  active_meta[2u] = 1u;
  active_meta[3u] = (n_cells + 63u) / 64u;
}

// === MODULE: sse1_cell_sort ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read_write> ss_dir: array<u32>;

@compute @workgroup_size(64)
fn mpm_sse1_cell_sort(@builtin(global_invocation_id) gid: vec3<u32>) {
  let dir_len = arrayLength(&ss_dir);
  if (dir_len < 48u || !ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) { return; }
  let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) { return; }
  let aid = gid.x;
  let tile_cells = (mp.grid_dims.x - 2u) * (mp.grid_dims.y - 2u) * (mp.grid_dims.z - 2u);
  let n_cells = min(ss_dir[18u], min(tile_cells, mp.counts.x));
  if (aid >= n_cells) { return; }
  let off_base = ss_dir[30u];
  let mem_base = ss_dir[31u];
  if (off_base > dir_len || aid + 1u >= dir_len - off_base) { return; }
  let start = ss_dir[off_base + aid];
  let end_i = ss_dir[off_base + aid + 1u];
  if (end_i <= start + 1u) { return; }
  let cnt = end_i - start;
  if (mem_base > dir_len || end_i > dir_len - mem_base) { return; }
  var gap = 1u;
  while (gap < cnt / 3u) { gap = gap * 3u + 1u; }
  while (gap >= 1u) {
    for (var i = gap; i < cnt; i = i + 1u) {
      let key = ss_dir[mem_base + start + i];
      var j = i;
      while (j >= gap && ss_dir[mem_base + start + j - gap] > key) {
        ss_dir[mem_base + start + j] = ss_dir[mem_base + start + j - gap];
        j = j - gap;
      }
      ss_dir[mem_base + start + j] = key;
    }
    gap = gap / 3u;
  }
}

// === MODULE: sse1_cell_reduce_p2g ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(4) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_corners: array<vec4<u32>>;

var<workgroup> sh_cell_info: vec4<u32>;
var<workgroup> sh_cell_xyz: vec4<i32>;
var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;
var<workgroup> sh_v_dt: array<vec4<f32>, 32>;
var<workgroup> sh_a0_mcp: array<vec4<f32>, 32>;
var<workgroup> sh_a1_pin: array<vec4<f32>, 32>;
var<workgroup> sh_a2_pad: array<vec4<f32>, 32>;

@compute @workgroup_size(32)
fn mpm_sse1_cell_reduce_p2g(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let aid = wgid.x; let tid = lid.x;
  if (tid == 0u) {
    let dir_len0 = arrayLength(&ss_dir);
    var start0 = 0u; var cnt0 = 0u; var mem0 = 0u;
    var cx0 = 0; var cy0 = 0; var cz0 = 0;
    if (dir_len0 >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {
      let aux0 = ss_dir_aux_safe(dir_len0, ss_dir[32u], ss_dir[17u]);
      if (aux0 != SS_DIR_INVALID_CELL && ss_dir[aux0] == SS_TILE_AUX_MAGIC_U32) {
        let keys_off = ss_dir[29u];
        let off_base = ss_dir[30u];
        let mem_base = ss_dir[31u];
        let k_rel = aid * 5u;
        if (off_base <= dir_len0 && aid + 1u < dir_len0 - off_base &&
            keys_off <= dir_len0 && k_rel + 4u < dir_len0 - keys_off &&
            mem_base <= dir_len0) {
          let s_i = ss_dir[off_base + aid];
          let e_i = ss_dir[off_base + aid + 1u];
          if (e_i > s_i && e_i <= dir_len0 - mem_base) {
            let kb = keys_off + k_rel;
            start0 = s_i; cnt0 = e_i - s_i; mem0 = mem_base;
            cx0 = ss_unsign_order_i32(ss_dir[kb + 2u]);
            cy0 = ss_unsign_order_i32(ss_dir[kb + 3u]);
            cz0 = ss_unsign_order_i32(ss_dir[kb + 4u]);
          }
        }
      }
    }
    sh_cell_info = vec4<u32>(start0, cnt0, mem0, 0u);
    sh_cell_xyz = vec4<i32>(cx0, cy0, cz0, 0);
  }
  let info = workgroupUniformLoad(&sh_cell_info);
  let cxyz = workgroupUniformLoad(&sh_cell_xyz);
  let start = info.x; let cnt = info.y; let mem_base = info.z;
  if (cnt == 0u) { return; }
  let bx = cxyz.x; let by = cxyz.y; let bz = cxyz.z;
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let cap = mp.counts.x;
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));
  let dt = mp.origin_dt.w;
  let n_mats = max(1u, arrayLength(&materials));
  let dir_len = arrayLength(&ss_dir);
  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);
  let is_center = (tid == 13u);
  var m_acc = vec2<u32>(0u, 0u); var px_acc = vec2<u32>(0u, 0u);
  var py_acc = vec2<u32>(0u, 0u); var pz_acc = vec2<u32>(0u, 0u);
  var eth_acc = 0.0; var mcp_acc = 0.0; var pinned_any = 0.0;
  for (var base = 0u; base < cnt; base = base + 32u) {
    let chunk = min(32u, cnt - base);
    if (tid < chunk) {
      let mpos = mem_base + start + base + tid;
      var pi = cap;
      if (mpos < dir_len) { pi = ss_dir[mpos]; }
      if (pi < cap) {
        let pos_m = p_soa[pi];
        let mass_raw = pos_m.w;
        if (mass_raw > 0.0) {
          let vel_v0 = p_soa[cap + pi];
          let sth = p_soa[2u * cap + pi];
          let f2_rep = p_soa[5u * cap + pi];
          let rep_w = max(f2_rep.w, max(1.0, mp.interact0.x));
          let mass = eshkol_rep_mass_scale(mass_raw, rep_w);
          let vol0 = max(1.0e-9, vel_v0.w) * (mass / mass_raw);
          let mt = mpm_meta[pi];
          let mat = materials[min(mt.mat_id, n_mats - 1u)];
          let rho0 = max(100.0, mat.mech.x);
          let k_mat = max(1.0e8, mat.mech.y);
          let g_mat = max(0.0, mat.mech.z);
          let cp_mat = max(120.0, mat.thermo.z);
          let k_th = max(0.1, mat.thermo.w);
          let m_mat = k_mat + 1.3333333 * g_mat;
          let cfl_r = dx_min / max(1.0e-5, dt);
          let stiff_scale = min(1.0, (0.14 * rho0 * cfl_r * cfl_r) / max(1.0e5, m_mat));
          let k_num = k_mat * stiff_scale; let g_num = g_mat * stiff_scale;
          let melt_f = clamp(sth.x, 0.0, 1.0); let dmg = clamp(sth.y, 0.0, 1.0);
          let F = mat3x3<f32>(p_soa[3u * cap + pi].xyz, p_soa[4u * cap + pi].xyz, f2_rep.xyz);
          let C = mat3x3<f32>(p_soa[6u * cap + pi].xyz, p_soa[7u * cap + pi].xyz, p_soa[8u * cap + pi].xyz);
          let det_f = mat3_det(F);
          let J = select(0.35, clamp(det_f, 0.35, 3.0), det_f > 0.05);
          let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
          let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), J < 1.0);
          let p_solid = eshkol_iso_pressure(J, k_vol);
          let p_liq = -eshkol_tait_pressure(clamp(J, 0.5, 2.0), k_num * 0.08, 7.0);
          let p_iso = mix(p_solid, p_liq, smoothstep(0.45, 0.85, melt_f));
          let g_eff = g_num * intact_tens;
          let B = F * transpose(F);
          let j_m23 = pow(J, -2.0 / 3.0);
          let iso_diag = (B[0].x + B[1].y + B[2].z) * j_m23 * (1.0 / 3.0);
          let mu_visc = melt_f * min(k_num * dt * 0.25, 2.5e3);
          let sym_c0 = vec3<f32>(2.0*C[0].x, C[0].y+C[1].x, C[0].z+C[2].x);
          let sym_c1 = vec3<f32>(C[1].x+C[0].y, 2.0*C[1].y, C[1].z+C[2].y);
          let sym_c2 = vec3<f32>(C[2].x+C[0].z, C[2].y+C[1].z, 2.0*C[2].z);
          let tau0 = vec3<f32>(p_iso + g_eff*(B[0].x*j_m23 - iso_diag) + mu_visc*sym_c0.x, g_eff*(B[0].y*j_m23) + mu_visc*sym_c0.y, g_eff*(B[0].z*j_m23) + mu_visc*sym_c0.z);
          let tau1 = vec3<f32>(g_eff*(B[1].x*j_m23) + mu_visc*sym_c1.x, p_iso + g_eff*(B[1].y*j_m23 - iso_diag) + mu_visc*sym_c1.y, g_eff*(B[1].z*j_m23) + mu_visc*sym_c1.z);
          let tau2 = vec3<f32>(g_eff*(B[2].x*j_m23) + mu_visc*sym_c2.x, g_eff*(B[2].y*j_m23) + mu_visc*sym_c2.y, p_iso + g_eff*(B[2].z*j_m23 - iso_diag) + mu_visc*sym_c2.z);
          let A0 = mass * C[0] + tau0 * (-(dt * vol0) * (4.0 / (dx * dx)));
          let A1 = mass * C[1] + tau1 * (-(dt * vol0) * (4.0 / (dy * dy)));
          let A2 = mass * C[2] + tau2 * (-(dt * vol0) * (4.0 / (dz * dz)));
          let gx = clamp((pos_m.x - mp.origin_dt.x) / dx, 1.1, f32(nx) - 2.1);
          let gy = clamp((pos_m.y - mp.origin_dt.y) / dy, 1.1, f32(ny) - 2.1);
          let gz = clamp((pos_m.z - mp.origin_dt.z) / dz, 1.1, f32(nz) - 2.1);
          let fx = clamp(gx - f32(bx), 0.0, 2.0);
          let fy = clamp(gy - f32(by), 0.0, 2.0);
          let fz = clamp(gz - f32(bz), 0.0, 2.0);
          let cond_frac = eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min);
          let mcp_cond = mass * cp_mat * cond_frac;
          let dt_temp = clamp(sth.w - 300.0, -299.0, 9500.0);
          let pin_f = select(0.0, 1.0, ((mt.flags & 1u) != 0u) && (melt_f < 0.55));
          sh_fpos_m[tid] = vec4<f32>(fx, fy, fz, mass);
          sh_v_dt[tid] = vec4<f32>(vel_v0.xyz, dt_temp);
          sh_a0_mcp[tid] = vec4<f32>(A0, mcp_cond);
          sh_a1_pin[tid] = vec4<f32>(A1, pin_f);
          sh_a2_pad[tid] = vec4<f32>(A2, 0.0);
        } else { sh_fpos_m[tid] = vec4<f32>(0.0); }
      } else { sh_fpos_m[tid] = vec4<f32>(0.0); }
    }
    workgroupBarrier();
    if (tid < 27u) {
      for (var k = 0u; k < chunk; k = k + 1u) {
        let fm = sh_fpos_m[k]; let mass = fm.w;
        if (mass <= 0.0) { continue; }
        let wx = bspline_w(fm.x); let wy = bspline_w(fm.y); let wz = bspline_w(fm.z);
        let w = wx[a_off] * wy[b_off] * wz[c_off];
        if (w <= 0.0) { continue; }
        let v_dt = sh_v_dt[k]; let a0_m = sh_a0_mcp[k]; let a1_p = sh_a1_pin[k]; let a2 = sh_a2_pad[k];
        let dpos = vec3<f32>((f32(a_off) - fm.x) * dx, (f32(b_off) - fm.y) * dy, (f32(c_off) - fm.z) * dz);
        let aff = mass * v_dt.xyz + a0_m.xyz * dpos.x + a1_p.xyz * dpos.y + a2.xyz * dpos.z;
        let w64 = f32_to_f64(w);
        m_acc = f64_add(m_acc, f64_mul(w64, f32_to_f64(mass)));
        px_acc = f64_add(px_acc, f64_mul(w64, f32_to_f64(aff.x)));
        py_acc = f64_add(py_acc, f64_mul(w64, f32_to_f64(aff.y)));
        pz_acc = f64_add(pz_acc, f64_mul(w64, f32_to_f64(aff.z)));
        if (a0_m.w > 0.0) { let wm = w * a0_m.w; eth_acc = eth_acc + wm * v_dt.w; mcp_acc = mcp_acc + wm; }
        if (is_center && a1_p.w > 0.5) { pinned_any = 1.0; }
      }
    }
    workgroupBarrier();
  }
  if (tid < 27u) {
    let out_i = (aid * 27u + tid) * 3u;
    if (out_i + 2u < arrayLength(&cell_corners)) {
      cell_corners[out_i] = vec4<u32>(px_acc.x, px_acc.y, py_acc.x, py_acc.y);
      cell_corners[out_i + 1u] = vec4<u32>(pz_acc.x, pz_acc.y, m_acc.x, m_acc.y);
      cell_corners[out_i + 2u] = vec4<u32>(bitcast<u32>(eth_acc), bitcast<u32>(mcp_acc), bitcast<u32>(pinned_any), 0u);
    }
  }
}

// === MODULE: sse1_node_collect_update ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read_write> grid_out: array<vec4<f32>>;

fn ss_dir_lookup_o1(c: vec3<i32>, dir_len: u32, tmin: vec3<i32>, tdims: vec3<i32>, lut_off: u32) -> u32 {
  let rel = c - tmin;
  if (rel.x < 0 || rel.y < 0 || rel.z < 0 || rel.x >= tdims.x || rel.y >= tdims.y || rel.z >= tdims.z) {
    return SS_DIR_INVALID_CELL;
  }
  let lut_idx = (u32(rel.x) * u32(tdims.y) + u32(rel.y)) * u32(tdims.z) + u32(rel.z);
  if (lut_off > dir_len || lut_idx >= dir_len - lut_off) { return SS_DIR_INVALID_CELL; }
  return ss_dir[lut_off + lut_idx];
}

@compute @workgroup_size(4, 4, 4)
fn mpm_sse1_node_collect_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let ix = gid.x; let iy = gid.y; let iz = gid.z;
  if (ix >= nx || iy >= ny || iz >= nz) { return; }
  let n_idx = (iz * ny + iy) * nx + ix;
  let n_total = mp.grid_dims.w;
  let dir_len = arrayLength(&ss_dir);
  var aux = SS_DIR_INVALID_CELL;
  if (dir_len >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {
    aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
  }
  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) {
    grid_out[n_idx] = vec4<f32>(0.0);
    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);
    return;
  }
  let lut_off = ss_dir[aux + 1u];
  let tdims = vec3<i32>(i32(ss_dir[aux + 2u]), i32(ss_dir[aux + 3u]), i32(ss_dir[aux + 4u]));
  let tmin = vec3<i32>(bitcast<i32>(ss_dir[aux + 5u]), bitcast<i32>(ss_dir[aux + 6u]), bitcast<i32>(ss_dir[aux + 7u]));
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let cc_len = arrayLength(&cell_corners);
  var m_acc = vec2<u32>(0u, 0u); var px_acc = vec2<u32>(0u, 0u);
  var py_acc = vec2<u32>(0u, 0u); var pz_acc = vec2<u32>(0u, 0u);
  var eth_acc = 0.0; var mcp_acc = 0.0; var is_pinned = false;
  let bx_min = max(0, i32(ix) - 2); let bx_max = min(i32(nx) - 3, i32(ix));
  let by_min = max(0, i32(iy) - 2); let by_max = min(i32(ny) - 3, i32(iy));
  let bz_min = max(0, i32(iz) - 2); let bz_max = min(i32(nz) - 3, i32(iz));
  for (var bz = bz_min; bz <= bz_max; bz = bz + 1) {
    let c_off = u32(i32(iz) - bz);
    for (var by = by_min; by <= by_max; by = by + 1) {
      let b_off = u32(i32(iy) - by);
      for (var bx = bx_min; bx <= bx_max; bx = bx + 1) {
        let aid = ss_dir_lookup_o1(vec3<i32>(bx, by, bz), dir_len, tmin, tdims, lut_off);
        if (aid == SS_DIR_INVALID_CELL) { continue; }
        let a_off = u32(i32(ix) - bx);
        let corner = (c_off * 3u + b_off) * 3u + a_off;
        let ci = (aid * 27u + corner) * 3u;
        if (ci + 2u >= cc_len) { continue; }
        let c0 = cell_corners[ci]; let c1 = cell_corners[ci + 1u]; let c2 = cell_corners[ci + 2u];
        px_acc = f64_add(px_acc, c0.xy); py_acc = f64_add(py_acc, c0.zw);
        pz_acc = f64_add(pz_acc, c1.xy); m_acc = f64_add(m_acc, c1.zw);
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
  v = v * exp(-max(0.0, mp.scale_fric.w) * dt);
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
  grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 0.0, 0.0);
}

// === MODULE: sse1_g2p_svd ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(4) var<storage, read> grid_out: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mpm_sse1_g2p_svd(@builtin(global_invocation_id) gid: vec3<u32>) {
  let si = gid.x; let cap = mp.counts.x;
  let dir_len = arrayLength(&ss_dir);
  if (si >= cap || dir_len < 48u || !ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) { return; }
  let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);
  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) { return; }
  let n_members = ss_dir[aux + 15u];
  if (si >= n_members) { return; }
  let mem_base = ss_dir[31u];
  if (mem_base > dir_len || si >= dir_len - mem_base) { return; }
  let pi = ss_dir[mem_base + si];
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi]; let mass = pos_m.w;
  if (mass <= 0.0) { return; }
  let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];
  let mt = mpm_meta[pi];
  let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];
  let rho0 = max(100.0, mat.mech.x); let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z); let sig_y0 = max(1.0e5, mat.mech.w);
  let t_melt = max(250.0, mat.thermo.x); let t_boil = max(t_melt + 50.0, mat.thermo.y);
  let cp_mat = max(120.0, mat.thermo.z); let k_th = max(0.1, mat.thermo.w);
  let dh_fus = max(2.0e4, mat.phase.x);
  let dt = mp.origin_dt.w;
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let n_total = mp.grid_dims.w;
  let gx = clamp((pos_m.x - mp.origin_dt.x) / dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((pos_m.y - mp.origin_dt.y) / dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((pos_m.z - mp.origin_dt.z) / dz, 1.1, f32(nz) - 2.1);
  let bx = i32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));
  let by = i32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));
  let bz = i32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));
  let fx = gx - f32(bx); let fy = gy - f32(by); let fz = gz - f32(bz);
  let wx = bspline_w(fx); let wy = bspline_w(fy); let wz = bspline_w(fz);
  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));
  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);
  var t_grid_sum = 0.0; var t_w_sum = 0.0;
  for (var a = 0; a < 3; a = a + 1) {
    let ix = u32(bx + a); let wa = wx[a];
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let iy = u32(by + b_i); let wab = wa * wy[b_i];
      for (var c = 0; c < 3; c = c + 1) {
        let iz = u32(bz + c); let w = wab * wz[c];
        if (w <= 0.0) { continue; }
        let n_idx = (iz * ny + iy) * nx + ix;
        let vn = grid_out[n_idx].xyz; let gth = grid_out[n_total + n_idx];
        v_new = v_new + w * vn;
        let dd = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz) * inv_d_scale * w;
        c0 = c0 + vn * dd.x; c1 = c1 + vn * dd.y; c2 = c2 + vn * dd.z;
        if (gth.y > 0.5) { t_grid_sum = t_grid_sum + w * gth.x; t_w_sum = t_w_sum + w; }
      }
    }
  }
  var melt_f = clamp(sth.x, 0.0, 1.0); var dmg = clamp(sth.y, 0.0, 1.0);
  var eq_pl = max(0.0, sth.z); var t_p = max(1.9, sth.w);
  let dh_vap = max(0.0, mat.phase.y);
  var vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);
  let h_sol = cp_mat * t_melt;
  let h_boil = cp_mat * t_boil + dh_fus;
  var h_cur = cp_mat * t_p + melt_f * dh_fus + vap_f * dh_vap;
  if (t_w_sum > 1.0e-4) {
    let cond_frac = eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min);
    h_cur = max(cp_mat * 1.9, h_cur + cp_mat * ((t_grid_sum / t_w_sum) - t_p) * cond_frac);
  }
  melt_f = clamp(eshkol_stefan_melt_fraction(h_cur, h_sol, dh_fus), 0.0, 1.0);
  if (dh_vap > 0.0 && h_cur > h_boil) {
    vap_f = clamp((h_cur - h_boil) / dh_vap, 0.0, 1.0);
  } else {
    vap_f = 0.0;
  }
  t_p = clamp((h_cur - melt_f * dh_fus - vap_f * dh_vap) / cp_mat, 1.9, 10000.0);
  /* Default-OFF explicit buoyancy gate (mp.interact0.y == 0.0 preserves strict momentum conservation) */
  if (mp.interact0.y > 0.0 && t_p > t_boil && melt_f > 0.9) {
    v_new.y = v_new.y + min(12.0, (t_p - t_boil) * mp.interact0.y) * dt;
  }
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  let is_pinned = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  let rep_w = max(p_soa[5u * cap + pi].w, max(1.0, mp.interact0.x));
  if (is_pinned) {
    p_soa[cap + pi] = vec4<f32>(0.0, 0.0, 0.0, vel_v0.w);
    p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);
    p_soa[3u * cap + pi] = vec4<f32>(1.0, 0.0, 0.0, 1.0);
    p_soa[4u * cap + pi] = vec4<f32>(0.0, 1.0, 0.0, p_soa[4u * cap + pi].w);
    p_soa[5u * cap + pi] = vec4<f32>(0.0, 0.0, 1.0, rep_w);
    p_soa[6u * cap + pi] = vec4<f32>(0.0, 0.0, 0.0, vap_f); p_soa[7u * cap + pi] = vec4<f32>(0.0); p_soa[8u * cap + pi] = vec4<f32>(0.0);
    return;
  }
  var pos_new = pos_m.xyz + v_new * dt;
  let xmin = mp.origin_dt.x + 1.15 * dx; let xmax = mp.origin_dt.x + (f32(nx) - 2.15) * dx;
  let ymin = max(mp.scale_fric.y, mp.origin_dt.y + 1.15 * dy); let ymax = mp.origin_dt.y + (f32(ny) - 2.15) * dy;
  let zmin = mp.origin_dt.z + 1.15 * dz; let zmax = mp.origin_dt.z + (f32(nz) - 2.15) * dz;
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
    let m_mat = k_mat + 1.3333333 * g_mat;
    let cfl_r = dx_min / max(1.0e-5, dt);
    let stiff_scale = min(1.0, (0.14 * rho0 * cfl_r * cfl_r) / max(1.0e5, m_mat));
    let g_num = g_mat * stiff_scale;
    let R = svd3x3_polar_rot(F_new);
    let U_sym = transpose(R) * F_new;
    let tr_e = (U_sym[0].x + U_sym[1].y + U_sym[2].z - 3.0) * (1.0 / 3.0);
    let d0 = vec3<f32>(U_sym[0].x - 1.0 - tr_e, U_sym[0].y, U_sym[0].z);
    let d1 = vec3<f32>(U_sym[1].x, U_sym[1].y - 1.0 - tr_e, U_sym[1].z);
    let d2 = vec3<f32>(U_sym[2].x, U_sym[2].y, U_sym[2].z - 1.0 - tr_e);
    let dev_norm = sqrt(max(0.0, dot(d0, d0) + dot(d1, d1) + dot(d2, d2)));
    let eps_y = sig_y0 / max(1.0e5, 2.0 * max(1.0e5, g_num));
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
  p_soa[pi] = vec4<f32>(pos_new, mass);
  p_soa[cap + pi] = vec4<f32>(v_new, vel_v0.w);
  p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);
  p_soa[3u * cap + pi] = vec4<f32>(F_new[0], J_new);
  p_soa[4u * cap + pi] = vec4<f32>(F_new[1], p_soa[4u * cap + pi].w);
  p_soa[5u * cap + pi] = vec4<f32>(F_new[2], rep_w);
  p_soa[6u * cap + pi] = vec4<f32>(c0, vap_f);
  p_soa[7u * cap + pi] = vec4<f32>(c1, 0.0);
  p_soa[8u * cap + pi] = vec4<f32>(c2, 0.0);
}

// === MODULE: sparse_brick_clear ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read_write> brick_dir: array<atomic<u32>>;

@compute @workgroup_size(64)
fn mpm_brick_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x < arrayLength(&brick_dir)) { atomicStore(&brick_dir[gid.x], 0u); }
}

// === MODULE: sparse_brick_mark ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> grid_out: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> brick_dir: array<atomic<u32>>;

@compute @workgroup_size(4, 4, 4)
fn mpm_brick_mark(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let n_idx = (gid.z * ny + gid.y) * nx + gid.x;
  if (!(grid_out[n_idx].w > 1.0e-7)) { return; }
  let bcx = (nx + 7u) / 8u; let bcy = (ny + 7u) / 8u; let bcz = (nz + 7u) / 8u;
  let bx = gid.x / 8u; let by = gid.y / 8u; let bz = gid.z / 8u;
  let lx = gid.x % 8u; let ly = gid.y % 8u; let lz = gid.z % 8u;
  let dx_lo = select(0, -1, lx == 0u && bx > 0u);
  let dx_hi = select(0, 1, lx == 7u && bx + 1u < bcx);
  let dy_lo = select(0, -1, ly == 0u && by > 0u);
  let dy_hi = select(0, 1, ly == 7u && by + 1u < bcy);
  let dz_lo = select(0, -1, lz == 0u && bz > 0u);
  let dz_hi = select(0, 1, lz == 7u && bz + 1u < bcz);
  let dir_len = arrayLength(&brick_dir);
  /* Mark brick + full 26-neighbor face/edge/corner boundary bricks atomically */
  for (var oz = dz_lo; oz <= dz_hi; oz = oz + 1) {
    let nbz = u32(i32(bz) + oz);
    for (var oy = dy_lo; oy <= dy_hi; oy = oy + 1) {
      let nby = u32(i32(by) + oy);
      for (var ox = dx_lo; ox <= dx_hi; ox = ox + 1) {
        let nbx = u32(i32(bx) + ox);
        let nbidx = nbx + bcx * (nby + bcy * nbz);
        if (nbidx < dir_len) { atomicStore(&brick_dir[nbidx], 1u); }
      }
    }
  }
}

// === MODULE: sparse_brick_alloc ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read_write> brick_dir: array<u32>;
@group(0) @binding(2) var<storage, read_write> active_brick_rows: array<u32>;
@group(0) @binding(3) var<storage, read_write> cand_indirect: array<u32>;

var<workgroup> sh_brick: array<u32, 64>;

@compute @workgroup_size(64)
fn mpm_brick_alloc(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let n_bricks = arrayLength(&brick_dir);
  let max_rows = arrayLength(&active_brick_rows) / 16u;
  var running = 0u;
  for (var base = 0u; base < n_bricks; base = base + 64u) {
    let idx = base + tid;
    var flag = 0u;
    if (idx < n_bricks && brick_dir[idx] != 0u) { flag = 1u; }
    sh_brick[tid] = flag;
    workgroupBarrier();
    /* Inclusive scan in workgroup SRAM (64 threads, zero serial WG(1)) */
    for (var off = 1u; off < 64u; off = off << 1u) {
      var add_v = 0u;
      if (tid >= off) { add_v = sh_brick[tid - off]; }
      workgroupBarrier();
      sh_brick[tid] = sh_brick[tid] + add_v;
      workgroupBarrier();
    }
    if (idx < n_bricks) {
      let excl = running + sh_brick[tid] - flag;
      if (flag != 0u && excl < max_rows) {
        brick_dir[idx] = excl;
        active_brick_rows[excl * 16u + 7u] = excl * 512u;
      } else {
        brick_dir[idx] = 0xffffffffu;
      }
    }
    running = min(max_rows, running + sh_brick[63u]);
    workgroupBarrier();
  }
  if (tid == 0u) {
    /* 512 candidate voxels/active brick / WORKGROUP_SIZE(32) = 16 workgroups/brick */
    cand_indirect[0u] = running * 16u;
    cand_indirect[1u] = 1u;
    cand_indirect[2u] = 1u;
    cand_indirect[3u] = running;
  }
}

// === MODULE: sparse_brick_pack ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> grid_out: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> brick_dir: array<u32>;
@group(0) @binding(3) var<storage, read_write> atlas: array<f32>;
@group(0) @binding(4) var<storage, read_write> cand_voxels: array<u32>;

@compute @workgroup_size(4, 4, 4)
fn mpm_brick_pack(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let bcx = (nx + 7u) / 8u; let bcy = (ny + 7u) / 8u; let bcz = (nz + 7u) / 8u;
  if (gid.x >= bcx * 8u || gid.y >= bcy * 8u || gid.z >= bcz * 8u) { return; }
  let bx = gid.x / 8u; let by = gid.y / 8u; let bz = gid.z / 8u;
  let bidx = bx + bcx * (by + bcy * bz);
  if (bidx >= arrayLength(&brick_dir)) { return; }
  let ab = brick_dir[bidx];
  if (ab == 0xffffffffu) { return; }
  let lx = gid.x % 8u; let ly = gid.y % 8u; let lz = gid.z % 8u;
  let local_cell = lx + 8u * (ly + 8u * lz);
  let atlas_cell = ab * 512u + local_cell;
  let in_bounds = (gid.x < nx) && (gid.y < ny) && (gid.z < nz);
  var scalar_v = 0.0;
  if (in_bounds) {
    let n_idx = (gid.z * ny + gid.y) * nx + gid.x;
    let rep_scale = max(1.0, mp.interact0.x);
    let mass_ref = max(1.0e-6, mp.scale_fric.x * rep_scale);
    scalar_v = clamp(grid_out[n_idx].w / mass_ref, 0.0, 8.0);
  }
  if (atlas_cell * 8u < arrayLength(&atlas)) { atlas[atlas_cell * 8u] = scalar_v; }
  if (atlas_cell < arrayLength(&cand_voxels)) {
    if (in_bounds && gid.x + 1u < nx && gid.y + 1u < ny && gid.z + 1u < nz) {
      cand_voxels[atlas_cell] = gid.x + (nx - 1u) * (gid.y + (ny - 1u) * gid.z);
    } else {
      cand_voxels[atlas_cell] = 0xffffffffu;
    }
  }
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
  var va = vec4<f32>(0.0); var vb = vec4<f32>(0.0); var vc = vec4<f32>(0.0);
  if (pi < cap) {
    let pm = p_soa[pi];
    if (pm.w > 0.0) {
      let vv = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];
      let rep_w = max(p_soa[5u * cap + pi].w, max(1.0, mp.interact0.x));
      let m_eff = eshkol_rep_mass_scale(pm.w, rep_w);
      let mf = clamp(sth.x, 0.0, 1.0); let dm = clamp(sth.y, 0.0, 1.0);
      va = vec4<f32>(1.0, m_eff, 0.5 * m_eff * dot(vv.xyz, vv.xyz), sth.w);
      vb = vec4<f32>(m_eff * vv.x, m_eff * vv.y, m_eff * vv.z, m_eff * mf);
      vc = vec4<f32>(select(0.0, 1.0, mf >= 0.5), rep_w, dm, sth.z);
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

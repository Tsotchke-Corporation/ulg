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

fn eshkol_phase_cp(mat: UnifiedMatRow, melt_f: f32, vap_f: f32, is_gas_m: bool) -> vec4<f32> {
  let cp_act = max(120.0, mat.thermo.z);
  let cp_s = select(cp_act, max(120.0, mat.em.w), mat.em.w > 10.0);
  let cp_l = select(cp_act, max(120.0, mat.nuc.z), mat.nuc.z > 10.0);
  let cp_g = select(cp_act, max(120.0, mat.nuc.w), mat.nuc.w > 10.0);
  let is_g = is_gas_m || (vap_f > 0.5);
  let cp_eff = select(mix(cp_s, cp_l, melt_f), cp_g, is_g);
  return vec4<f32>(cp_s, cp_l, cp_g, cp_eff);
}

fn eshkol_phase_bounds(mat: UnifiedMatRow, p_amb: f32) -> vec4<f32> {
  let t_melt = select(max(250.0, mat.thermo.x), max(4.0, mat.thermo.x), mat.thermo.x > 1.0);
  let t_boil_1atm = select(max(t_melt + 50.0, mat.thermo.y), max(4.0, mat.thermo.y), mat.thermo.y > 1.0);
  let r_spec = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
  let dh_fus = max(0.0, mat.phase.x);
  let dh_vap = max(0.0, mat.phase.y);
  let t_crit = max(max(t_boil_1atm, t_melt) * 1.65, t_melt + 80.0);
  let p_eff = select(max(1.0, p_amb), 101325.0, p_amb < -0.5);
  var t_boil = t_boil_1atm;
  if (dh_vap > 1.0e4 && abs(p_eff - 101325.0) > 10.0) {
    let dh_cc = select(dh_vap, dh_fus + dh_vap, t_boil_1atm < t_melt);
    let inv_tb = (1.0 / t_boil_1atm) - (r_spec / max(dh_cc, 1.0e4)) * log(clamp(p_eff / 101325.0, 1.0e-5, 1.0e4));
    t_boil = clamp(1.0 / max(inv_tb, 1.0 / (t_crit * 1.5)), 4.0, t_crit * 1.5);
  }
  let is_subl = (t_boil <= t_melt + 0.5) && (dh_vap > 1.0e3);
  let watson = pow(clamp((t_crit - t_boil) / max(t_crit - t_boil_1atm, 20.0), 0.0, 1.0), 0.38);
  let dh_vap_eff = select(dh_vap * watson, dh_vap, t_boil <= t_boil_1atm);
  return vec4<f32>(t_melt, t_boil, dh_vap_eff, select(0.0, 1.0, is_subl));
}

fn eshkol_h_from_state(t_p: f32, melt_f: f32, vap_f: f32, mat: UnifiedMatRow, pb: vec4<f32>) -> f32 {
  let cps = eshkol_phase_cp(mat, melt_f, vap_f, mat.nuc2.y >= 2.5);
  let cp_s = cps.x; let cp_l = cps.y; let cp_g = cps.z;
  let t_melt = pb.x; let t_boil = pb.y; let dh_vap = pb.z; let is_subl = pb.w > 0.5;
  let dh_fus = max(0.0, mat.phase.x);
  if (is_subl) {
    let dh_sub = dh_fus + dh_vap;
    if (vap_f >= 1.0) { return cp_s * t_boil + dh_sub + cp_g * max(0.0, t_p - t_boil); }
    if (vap_f > 0.0) { return cp_s * t_boil + vap_f * dh_sub; }
    if (melt_f > 0.5 && t_p > t_melt) {
      return cp_s * t_melt + dh_fus + cp_l * (t_p - t_melt);
    }
    return cp_s * t_p;
  }
  let h_sol = cp_s * t_melt;
  let h_liq_lo = h_sol + dh_fus;
  let h_boil_lo = h_liq_lo + cp_l * max(0.0, t_boil - t_melt);
  if (vap_f >= 1.0) { return h_boil_lo + dh_vap + cp_g * max(0.0, t_p - t_boil); }
  if (vap_f > 0.0) { return h_boil_lo + vap_f * dh_vap; }
  if (melt_f >= 1.0) { return h_liq_lo + cp_l * max(0.0, t_p - t_melt); }
  if (melt_f > 0.0) { return h_sol + melt_f * dh_fus; }
  return cp_s * t_p;
}

fn eshkol_state_from_h(h_in: f32, mat: UnifiedMatRow, pb: vec4<f32>) -> vec3<f32> {
  let cps = eshkol_phase_cp(mat, 0.0, 0.0, mat.nuc2.y >= 2.5);
  let cp_s = cps.x; let cp_l = cps.y; let cp_g = cps.z;
  let t_melt = pb.x; let t_boil = pb.y; let dh_vap = pb.z; let is_subl = pb.w > 0.5;
  let dh_fus = max(0.0, mat.phase.x);
  let h_cur = max(cp_s * 1.9, h_in);
  if (is_subl) {
    let dh_sub = dh_fus + dh_vap;
    let h_sub_lo = cp_s * t_boil;
    let h_sub_hi = h_sub_lo + dh_sub;
    if (h_cur <= h_sub_lo) { return vec3<f32>(clamp(h_cur / cp_s, 1.9, 10000.0), 0.0, 0.0); }
    if (h_cur <= h_sub_hi && dh_sub > 1.0) {
      let vf = clamp((h_cur - h_sub_lo) / dh_sub, 0.0, 1.0);
      return vec3<f32>(t_boil, vf, vf);
    }
    return vec3<f32>(clamp(t_boil + (h_cur - h_sub_hi) / cp_g, 1.9, 10000.0), 1.0, 1.0);
  }
  let h_sol = cp_s * t_melt;
  let h_liq_lo = h_sol + dh_fus;
  let h_boil_lo = h_liq_lo + cp_l * max(0.0, t_boil - t_melt);
  let h_boil_hi = h_boil_lo + dh_vap;
  if (h_cur <= h_sol) { return vec3<f32>(clamp(h_cur / cp_s, 1.9, 10000.0), 0.0, 0.0); }
  if (h_cur <= h_liq_lo && dh_fus > 1.0) {
    return vec3<f32>(t_melt, clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0), 0.0);
  }
  if (h_cur <= h_boil_lo) {
    return vec3<f32>(clamp(t_melt + (h_cur - h_liq_lo) / cp_l, 1.9, 10000.0), 1.0, 0.0);
  }
  if (h_cur <= h_boil_hi && dh_vap > 1.0) {
    return vec3<f32>(t_boil, 1.0, clamp((h_cur - h_boil_lo) / dh_vap, 0.0, 1.0));
  }
  return vec3<f32>(clamp(t_boil + (h_cur - h_boil_hi) / cp_g, 1.9, 10000.0), 1.0, 1.0);
}

fn eshkol_phase_kth(mat: UnifiedMatRow, melt_f: f32, is_gas: bool, t_p: f32, t_boil: f32) -> f32 {
  let k_act = max(0.005, mat.thermo.w);
  if (is_gas) {
    let mu_ref = max(5.0e-6, min(mat.phase.z, 5.0e-4));
    let mu_g = mu_ref * pow(clamp(t_p / max(t_boil, 293.15), 0.1, 20.0), 0.75);
    let cp_g = select(max(120.0, mat.thermo.z), max(120.0, mat.nuc.w), mat.nuc.w > 10.0);
    let r_s = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
    return clamp(mu_g * (1.5 * cp_g + 1.25 * r_s), 0.005, 1.5);
  }
  let is_metal = mat.pbr0.w > 0.5;
  if (is_metal) {
    let k_sol = select(k_act, k_act * 2.0, mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);
    return mix(k_sol, 0.5 * k_sol, melt_f);
  }
  let is_amb_liq = (mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);
  let k_sol = select(k_act, min(15.0, k_act * 3.2), is_amb_liq);
  let k_liq = select(max(0.05, k_act * 0.38), k_act, is_amb_liq);
  return mix(k_sol, k_liq, melt_f);
}

fn eshkol_emissivity(mat: UnifiedMatRow, is_gas: bool, t_p: f32, rho_p: f32, dx_min: f32) -> f32 {
  if (is_gas) {
    return clamp(1.0 - exp(-0.18 * max(rho_p, 0.01) * max(dx_min, 0.002)), 0.005, 0.65);
  }
  let r0 = clamp(dot(mat.pbr1.xyz, vec3<f32>(0.2126, 0.7152, 0.0722)), 0.0, 0.99);
  if (mat.pbr0.w > 0.5) {
    let rough = clamp(mat.pbr1.w, 0.05, 1.0);
    return clamp((1.0 - r0) * (0.55 + 0.35 * rough) * sqrt(clamp(t_p / 300.0, 0.2, 20.0)) + 0.05, 0.04, 0.88);
  }
  return clamp(0.94 - 0.15 * r0, 0.78, 0.96);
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
  if (end_i <= start) { return; }
  let cnt = end_i - start;
  if (cnt <= 256u) { return; }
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
var<workgroup> sh_pidx: array<u32, 256>;
var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;
var<workgroup> sh_mv_eth: array<vec4<f32>, 32>;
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
  let use_sram_sort = (cnt <= 256u);
  if (use_sram_sort) {
    var n_pad = 1u;
    while (n_pad < cnt) { n_pad = n_pad << 1u; }
    for (var idx = tid; idx < n_pad; idx = idx + 32u) {
      var v = 0xffffffffu;
      if (idx < cnt) { v = ss_dir[mem_base + start + idx]; }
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
  let bx = cxyz.x; let by = cxyz.y; let bz = cxyz.z;
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let cap = mp.counts.x;
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let inv_dx = 1.0 / dx; let inv_dy = 1.0 / dy; let inv_dz = 1.0 / dz;
  let dx_min = min(dx, min(dy, dz));
  let dt = mp.origin_dt.w;
  let cfl_r = dx_min / max(1.0e-5, dt);
  let cfl_r2 = 0.14 * cfl_r * cfl_r;
  let s_dx = -4.0 * dt * inv_dx;
  let s_dy = -4.0 * dt * inv_dy;
  let s_dz = -4.0 * dt * inv_dz;
  let n_mats = max(1u, arrayLength(&materials));
  let dir_len = arrayLength(&ss_dir);
  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);
  let fa_off = f32(a_off); let fb_off = f32(b_off); let fc_off = f32(c_off);
  let ka0 = select(0.0, 0.75, a_off == 1); let ka1 = select(0.5, -1.0, a_off == 1); let ka2 = 1.5 - 0.5 * fa_off;
  let kb0 = select(0.0, 0.75, b_off == 1); let kb1 = select(0.5, -1.0, b_off == 1); let kb2 = 1.5 - 0.5 * fb_off;
  let kc0 = select(0.0, 0.75, c_off == 1); let kc1 = select(0.5, -1.0, c_off == 1); let kc2 = 1.5 - 0.5 * fc_off;
  let is_center = (tid == 13u);
  var m_acc = vec2<u32>(0u, 0u); var px_acc = vec2<u32>(0u, 0u);
  var py_acc = vec2<u32>(0u, 0u); var pz_acc = vec2<u32>(0u, 0u);
  let explicit_laws = (mp.counts.z & 0x80000000u) != 0u;
  let law_thermal = !explicit_laws || ((mp.counts.z & 1u) != 0u);
  let law_visc = !explicit_laws || ((mp.counts.z & 2u) != 0u);
  let law_st = !explicit_laws || ((mp.counts.z & 4u) != 0u);
  let law_eos = !explicit_laws || ((mp.counts.z & 64u) != 0u);
  let law_press = !explicit_laws || ((mp.counts.z & 128u) != 0u);
  let law_mech = (!explicit_laws || ((mp.counts.z & 512u) != 0u)) && (dt > 0.0);
  let p_amb = select(-1.0, mp.interact0.z, mp.interact0.z >= 0.0 && explicit_laws);
  var eth_acc = 0.0; var mcp_acc = 0.0; var pinned_any = 0.0; var sol_m_acc = 0.0;
  for (var base = 0u; base < cnt; base = base + 32u) {
    let chunk = min(32u, cnt - base);
    if (tid < chunk) {
      var pi = cap;
      if (use_sram_sort) { pi = sh_pidx[base + tid]; }
      else { let mpos = mem_base + start + base + tid; if (mpos < dir_len) { pi = ss_dir[mpos]; } }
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
          let c0_v = p_soa[6u * cap + pi];
          let vap_f = clamp(c0_v.w, 0.0, 1.0);
          let is_gas = (mat.nuc2.y >= 2.5) || (vap_f > 0.5);
          let melt_f = clamp(sth.x, 0.0, 1.0); let dmg = clamp(sth.y, 0.0, 1.0);
          let t_p = max(1.9, sth.w);
          let pb = eshkol_phase_bounds(mat, p_amb);
          let t_melt = pb.x; let t_boil = pb.y;
          let rho_sol = select(max(100.0, mat.mech.x), max(100.0, mat.em.x), mat.em.x > 10.0);
          let rho_liq = select(rho_sol, max(100.0, mat.em.y), mat.em.y > 10.0);
          let rho_gas_r = select(max(0.05, mat.mech.x), max(0.05, mat.em.z), mat.em.z > 0.01);
          let rho0 = select(mix(rho_sol, rho_liq, melt_f), rho_gas_r, is_gas);
          let r_spec_g = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
          let p_ref_g = select(101325.0, max(100.0, p_amb), p_amb > 100.0);
          let cp_g_k = select(max(120.0, mat.thermo.z), max(120.0, mat.nuc.w), mat.nuc.w > 1.0);
          let gamma_g = clamp(cp_g_k / max(cp_g_k - r_spec_g, 0.25 * cp_g_k), 1.15, 1.67);
          let k_mat = select(max(1.0e8, mat.mech.y), max(1.0e3, gamma_g * p_ref_g), is_gas);
          let g_mat_raw = select(max(0.0, mat.mech.z), 0.0, is_gas);
          let t_hom = clamp(t_p / max(t_melt, 4.0), 0.0, 1.0);
          let g_soft_t = max(0.18, 1.0 - 0.55 * t_hom * sqrt(t_hom));
          let g_mat = g_mat_raw * g_soft_t;
          let cp_mat = eshkol_phase_cp(mat, melt_f, vap_f, mat.nuc2.y >= 2.5).w;
          let k_th = eshkol_phase_kth(mat, melt_f, is_gas, t_p, t_boil);
          let intact_tens = select((1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg), 0.0, is_gas);
          let rubble_cfl = select(0.0, 0.12 * (1.0 - melt_f), dmg > 0.75 && !is_gas);
          let g_cfl = g_mat_raw * max(intact_tens, rubble_cfl);
          let rho_cfl = select(rho0, max(0.01, mass / max(vol0, 1.0e-12)), is_gas);
          let stiff_scale = min(1.0, (rho_cfl * cfl_r2) / max(1.0e3, k_mat + 1.3333333 * g_cfl));
          let k_num = k_mat * stiff_scale; let g_num = g_mat * stiff_scale;
          let f0 = p_soa[3u * cap + pi].xyz; let f1 = p_soa[4u * cap + pi].xyz;
          let c0 = c0_v.xyz; let c1 = p_soa[7u * cap + pi].xyz; let c2 = p_soa[8u * cap + pi].xyz;
          let F = mat3x3<f32>(f0, f1, f2_rep.xyz);
          let det_f = mat3_det(F);
          let J = select(0.35, clamp(det_f, 0.35, 3.0), det_f > 0.05);
          let j_mech = J;
          let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), j_mech < 1.0);
          let p_solid = select(0.0, eshkol_iso_pressure(j_mech, k_vol), law_eos);
          var p_cap = 0.0;
          let sigma_ref = max(0.0, mat.nuc2.w);
          if (law_st && !is_gas && sigma_ref > 1.0e-5 && melt_f > 0.15 && j_mech > 1.0) {
            let t_crit = max(max(t_boil, t_melt) * 1.65, t_melt + 80.0);
            let t_ref_st = select(t_melt * 1.04, max(t_melt * 1.04, 293.15), mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);
            let f_ref = max(0.05, 1.0 - min(t_ref_st / t_crit, 0.95));
            let f_cur = max(0.0, 1.0 - min(t_p / t_crit, 1.0));
            let sigma_t = sigma_ref * select(0.0, pow(f_cur / f_ref, 1.22), f_cur > 1.0e-5);
            let stretch = clamp((j_mech - 1.0) / 0.14, 0.0, 1.0);
            let pinch_fade = 1.0 - smoothstep(1.18, 1.34, j_mech);
            let p_laplace = (2.0 * sigma_t / max(dx_min, 1.0e-4)) * stretch * pinch_fade * smoothstep(0.15, 0.65, melt_f);
            p_cap = min(p_laplace, 0.25 * k_num);
          }
          let rho_g_eq = clamp(p_ref_g / max(r_spec_g * max(t_p, 10.0), 1.0), 0.01, 500.0);
          let rho_cond_p = max(100.0, mix(rho_sol, rho_liq, melt_f));
          let vf_p = select(vap_f, 1.0, mat.nuc2.y >= 2.5);
          let v_eq_p = mass * ((1.0 - vf_p) / rho_cond_p + vf_p / rho_g_eq);
          let is_underexp_g = is_gas && ((mat.nuc2.y < 2.5 && vap_f > 0.5) || (mat.nuc2.y >= 2.5 && vol0 < 0.25 * v_eq_p)) && (v_eq_p > vol0 * J * 1.05);
          let eta_phase = select(1.0, v_eq_p / max(vol0 * J, 1.0e-12), is_underexp_g);
          let drive_exp = select(0.0, min(1.2, 0.20 * log(max(1.0, eta_phase))), is_underexp_g);
          let p_liq_eos = select(0.0, -max(0.0, eshkol_tait_pressure(clamp(j_mech, 0.55, 2.0), k_num * 0.20, 3.0)), law_eos);
          let p_liq = p_liq_eos + p_cap;
          let eta_j = 1.0 / clamp(J, 0.35, 3.0);
          let p_gas = select(0.0, -k_num * clamp(max(0.0, eta_j - 1.0) + drive_exp, 0.0, 2.0), law_eos && law_press);
          let p_iso = select(mix(p_solid, p_liq, smoothstep(0.45, 0.85, melt_f)), p_gas, is_gas);
          let rubble_shear = select(0.0, 0.12 * (1.0 - melt_f), dmg > 0.75 && j_mech < 1.0 && !is_gas);
          let g_eff = select(0.0, g_num * max(intact_tens, rubble_shear), law_eos);
          let B = F * transpose(F);
          let gj = g_eff * pow(J, -2.0 / 3.0);
          let p_minus_iso = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);
          var mu_visc = 0.0;
          if (law_visc && law_mech) {
            let mu_ref = max(1.0e-5, mat.phase.z);
            let mu_cfl = 0.045 * rho0 * dx_min * dx_min / max(dt, 1.0e-6);
            if (is_gas) {
              let t_ref_g = max(t_boil, 293.15);
              let mu_gas_t = mu_ref * pow(clamp(t_p / t_ref_g, 0.1, 20.0), 0.75);
              mu_visc = min(mu_gas_t, mu_cfl);
            } else {
              let molar_m = select(0.029, max(0.001, mat.nuc.x), mat.nuc.x > 1.0e-4);
              let dh_fus_v = max(1.0e3, mat.phase.x);
              let ea_over_r = clamp(0.45 * (dh_fus_v * molar_m / 8.3144626) + 2.4 * t_melt, 1.8 * t_melt, 8.5 * t_melt);
              let t_ref_l = select(t_melt * 1.04, max(t_melt * 1.04, 293.15), mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);
              let t_eff_l = max(t_p, 0.85 * t_melt);
              let expo = clamp(ea_over_r * (1.0 / t_eff_l - 1.0 / t_ref_l), -6.0, 10.0);
              let mu_liq_t = mu_ref * exp(expo);
              let phi_s = clamp(1.0 - melt_f, 0.0, 1.0);
              let jam_denom = max(0.06, 1.0 - min(phi_s, 0.61) / 0.65);
              let kd_mult = min(120.0, pow(jam_denom, -2.5));
              let liq_mushy_w = smoothstep(0.02, 0.22, melt_f);
              let mu_fluid = min(mu_liq_t * kd_mult, mu_cfl) * liq_mushy_w;
              let mu_solid_damp = (1.0 - melt_f) * min(0.015 * mu_cfl, sqrt(max(g_eff * rho0, 0.0)) * dx_min * 0.06);
              mu_visc = min(mu_fluid + mu_solid_damp, mu_cfl);
            }
          }
          let mech_sc = select(0.0, 1.0, law_mech);
          let t01 = (gj * B[0].y + mu_visc * (c0.y + c1.x)) * mech_sc;
          let t02 = (gj * B[0].z + mu_visc * (c0.z + c2.x)) * mech_sc;
          let t12 = (gj * B[1].z + mu_visc * (c1.z + c2.y)) * mech_sc;
          let tau0 = vec3<f32>((p_minus_iso + gj * B[0].x + mu_visc * (2.0 * c0.x)) * mech_sc, t01, t02);
          let tau1 = vec3<f32>(t01, (p_minus_iso + gj * B[1].y + mu_visc * (2.0 * c1.y)) * mech_sc, t12);
          let tau2 = vec3<f32>(t02, t12, (p_minus_iso + gj * B[2].z + mu_visc * (2.0 * c2.z)) * mech_sc);
          let A0_dx = (mass * dx) * c0 * mech_sc + tau0 * (vol0 * s_dx);
          let A1_dy = (mass * dy) * c1 * mech_sc + tau1 * (vol0 * s_dy);
          let A2_dz = (mass * dz) * c2 * mech_sc + tau2 * (vol0 * s_dz);
          let gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);
          let gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);
          let gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);
          let fx = clamp(gx - f32(bx), 0.0, 2.0);
          let fy = clamp(gy - f32(by), 0.0, 2.0);
          let fz = clamp(gz - f32(bz), 0.0, 2.0);
          let alpha_f_mol = select(0.0, clamp(eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min), 1.0e-4, 0.25), law_thermal);
          let s_xy_th = 0.5 * (c0.y + c1.x); let s_xz_th = 0.5 * (c0.z + c2.x); let s_yz_th = 0.5 * (c1.z + c2.y);
          let s_mag_th = sqrt(max(0.0, 2.0 * (c0.x * c0.x + c1.y * c1.y + c2.z * c2.z + 2.0 * (s_xy_th * s_xy_th + s_xz_th * s_xz_th + s_yz_th * s_yz_th))));
          let fluid_mob_th = select(smoothstep(0.05, 0.35, melt_f), 1.0, is_gas);
          let alpha_f_p2g = select(0.0, clamp(alpha_f_mol + 0.212 * s_mag_th * dt * fluid_mob_th, 1.0e-4, 0.25), law_thermal);
          let mcp_cond = mass * cp_mat * alpha_f_p2g;
          let dt_temp = clamp(sth.w - 300.0, -299.0, 9500.0);
          let pin_f = select(0.0, 1.0, ((mt.flags & 1u) != 0u) && (melt_f < 0.55));
          let sol_m = mass * (1.0 - melt_f) * select(1.0, 0.0, is_gas);
          sh_fpos_m[tid] = vec4<f32>(fx, fy, fz, mass);
          sh_mv_eth[tid] = vec4<f32>(mass * vel_v0.xyz, mcp_cond * dt_temp);
          sh_a0_mcp[tid] = vec4<f32>(A0_dx, mcp_cond);
          sh_a1_pin[tid] = vec4<f32>(A1_dy, pin_f);
          sh_a2_pad[tid] = vec4<f32>(A2_dz, sol_m);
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
        if (a2.w > 0.0) { sol_m_acc = sol_m_acc + w * a2.w; }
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
      cell_corners[out_i + 2u] = vec4<u32>(bitcast<u32>(eth_acc), bitcast<u32>(mcp_acc), bitcast<u32>(pinned_any), bitcast<u32>(sol_m_acc));
    }
  }
}

// === MODULE: sse1_node_collect_update ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read_write> grid_out: array<vec4<f32>>;

var<workgroup> sh_sse_hdr: vec4<u32>;
var<workgroup> sh_sse_tmin: vec4<i32>;
var<workgroup> sh_sse_tdims: vec4<i32>;
var<workgroup> sh_aid: array<u32, 216>;
var<workgroup> sh_any_active: atomic<u32>;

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
fn mpm_sse1_node_collect_update(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(local_invocation_index) lidx: u32,
  @builtin(global_invocation_id) gid: vec3<u32>
) {
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  if (lidx == 0u) {
    atomicStore(&sh_any_active, 0u);
    let dir_len0 = arrayLength(&ss_dir);
    var valid0 = 0u; var lut0 = 0u;
    var tmin0 = vec3<i32>(0); var tdims0 = vec3<i32>(0);
    if (dir_len0 >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {
      let aux0 = ss_dir_aux_safe(dir_len0, ss_dir[32u], ss_dir[17u]);
      if (aux0 != SS_DIR_INVALID_CELL && ss_dir[aux0] == SS_TILE_AUX_MAGIC_U32) {
        valid0 = 1u;
        lut0 = ss_dir[aux0 + 1u];
        tdims0 = vec3<i32>(i32(ss_dir[aux0 + 2u]), i32(ss_dir[aux0 + 3u]), i32(ss_dir[aux0 + 4u]));
        tmin0 = vec3<i32>(bitcast<i32>(ss_dir[aux0 + 5u]), bitcast<i32>(ss_dir[aux0 + 6u]), bitcast<i32>(ss_dir[aux0 + 7u]));
      }
    }
    sh_sse_hdr = vec4<u32>(valid0, lut0, dir_len0, 0u);
    sh_sse_tmin = vec4<i32>(tmin0, 0);
    sh_sse_tdims = vec4<i32>(tdims0, 0);
  }
  let hdr = workgroupUniformLoad(&sh_sse_hdr);
  let tmin = workgroupUniformLoad(&sh_sse_tmin).xyz;
  let tdims = workgroupUniformLoad(&sh_sse_tdims).xyz;
  if (hdr.x != 0u) {
    let lut_off = hdr.y; let dir_len = hdr.z;
    let base_x = i32(wgid.x * 4u) - 2; let base_y = i32(wgid.y * 4u) - 2; let base_z = i32(wgid.z * 4u) - 2;
    let max_bx = i32(nx) - 3; let max_by = i32(ny) - 3; let max_bz = i32(nz) - 3;
    var local_any = 0u;
    for (var k = lidx; k < 216u; k = k + 64u) {
      let hx = i32(k % 6u); let hy = i32((k / 6u) % 6u); let hz = i32(k / 36u);
      let bx = base_x + hx; let by = base_y + hy; let bz = base_z + hz;
      var aid = SS_DIR_INVALID_CELL;
      if (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz) {
        aid = ss_dir_lookup_o1(vec3<i32>(bx, by, bz), dir_len, tmin, tdims, lut_off);
      }
      sh_aid[k] = aid;
      if (aid != SS_DIR_INVALID_CELL) { local_any = 1u; }
    }
    if (local_any != 0u) { atomicStore(&sh_any_active, 1u); }
  }
  workgroupBarrier();
  let any_act = atomicLoad(&sh_any_active);
  let ix = gid.x; let iy = gid.y; let iz = gid.z;
  if (ix >= nx || iy >= ny || iz >= nz) { return; }
  let n_idx = (iz * ny + iy) * nx + ix;
  let n_total = mp.grid_dims.w;
  if (hdr.x == 0u || any_act == 0u) {
    grid_out[n_idx] = vec4<f32>(0.0);
    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);
    return;
  }
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let cc_len = arrayLength(&cell_corners);
  var m_acc = vec2<u32>(0u, 0u); var px_acc = vec2<u32>(0u, 0u);
  var py_acc = vec2<u32>(0u, 0u); var pz_acc = vec2<u32>(0u, 0u);
  var eth_acc = 0.0; var mcp_acc = 0.0; var sol_m_acc = 0.0; var is_pinned = false;
  for (var dz_i = 0u; dz_i < 3u; dz_i = dz_i + 1u) {
    let c_off = 2u - dz_i;
    let hz_base = (lid.z + dz_i) * 36u;
    for (var dy_i = 0u; dy_i < 3u; dy_i = dy_i + 1u) {
      let b_off = 2u - dy_i;
      let hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;
      for (var dx_i = 0u; dx_i < 3u; dx_i = dx_i + 1u) {
        let aid = sh_aid[hy_base + dx_i];
        if (aid == SS_DIR_INVALID_CELL) { continue; }
        let a_off = 2u - dx_i;
        let corner = (c_off * 3u + b_off) * 3u + a_off;
        let ci = (aid * 27u + corner) * 3u;
        if (ci + 2u >= cc_len) { continue; }
        let c0 = cell_corners[ci]; let c1 = cell_corners[ci + 1u]; let c2 = cell_corners[ci + 2u];
        px_acc = f64_add(px_acc, c0.xy); py_acc = f64_add(py_acc, c0.zw);
        pz_acc = f64_add(pz_acc, c1.xy); m_acc = f64_add(m_acc, c1.zw);
        eth_acc = eth_acc + bitcast<f32>(c2.x); mcp_acc = mcp_acc + bitcast<f32>(c2.y);
        sol_m_acc = sol_m_acc + bitcast<f32>(c2.w);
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
  let has_body = select(0.0, 1.0, sh_aid[(lid.z + 1u) * 36u + (lid.y + 1u) * 6u + (lid.x + 1u)] != SS_DIR_INVALID_CELL);
  if (is_pinned) {
    grid_out[n_idx] = vec4<f32>(0.0, 0.0, 0.0, m);
    grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 1.0, has_body);
    return;
  }
  let dt = mp.origin_dt.w;
  let explicit_laws_n = (mp.counts.z & 0x80000000u) != 0u;
  let law_mech_n = (!explicit_laws_n || ((mp.counts.z & 512u) != 0u)) && (dt > 0.0);
  if (!law_mech_n) {
    grid_out[n_idx] = vec4<f32>(0.0, 0.0, 0.0, m);
    grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 0.0, has_body);
    return;
  }
  let grav = select(vec3<f32>(0.0, mp.spacing_g.w, 0.0), mp.fsi0.xyz, mp.fsi0.w > 0.5);
  v = v + grav * dt;
  if (mp.scale_fric.w > 0.0) { v = v * exp(-mp.scale_fric.w * dt); }
  let y_world = mp.origin_dt.y + f32(iy) * dy;
  let sol_frac = clamp(sol_m_acc / max(m, 1.0e-12), 0.0, 1.0);
  let mu = max(0.0, mp.scale_fric.z) * sol_frac;
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {
    let dv_n = -v.y; v.y = 0.0;
    let vt_len = length(vec2<f32>(v.x, v.z));
    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.z = v.z * sc; }
  }
  if (iy >= ny - 2u && v.y > 0.0) {
    let dv_n = v.y; v.y = 0.0;
    let vt_len = length(vec2<f32>(v.x, v.z));
    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.z = v.z * sc; }
  }
  if (ix <= 1u && v.x < 0.0) {
    let dv_n = -v.x; v.x = 0.0;
    let vt_len = length(vec2<f32>(v.y, v.z));
    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.y = v.y * sc; v.z = v.z * sc; }
  }
  if (ix >= nx - 2u && v.x > 0.0) {
    let dv_n = v.x; v.x = 0.0;
    let vt_len = length(vec2<f32>(v.y, v.z));
    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.y = v.y * sc; v.z = v.z * sc; }
  }
  if (iz <= 1u && v.z < 0.0) {
    let dv_n = -v.z; v.z = 0.0;
    let vt_len = length(vec2<f32>(v.x, v.y));
    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.y = v.y * sc; }
  }
  if (iz >= nz - 2u && v.z > 0.0) {
    let dv_n = v.z; v.z = 0.0;
    let vt_len = length(vec2<f32>(v.x, v.y));
    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.y = v.y * sc; }
  }
  let dx_min = min(dx, min(dy, dz));
  let v_cap = 0.45 * dx_min / max(1.0e-6, dt);
  let spd = length(v);
  if (spd > v_cap) { v = v * (v_cap / spd); }
  grid_out[n_idx] = vec4<f32>(v, m);
  grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 0.0, has_body);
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
  let explicit_laws = (mp.counts.z & 0x80000000u) != 0u;
  let law_thermal = !explicit_laws || ((mp.counts.z & 1u) != 0u);
  let law_st = !explicit_laws || ((mp.counts.z & 4u) != 0u);
  let law_fracture = !explicit_laws || ((mp.counts.z & 8u) != 0u);
  let law_air = explicit_laws && ((mp.counts.z & 16u) != 0u);
  let law_thexp = !explicit_laws || ((mp.counts.z & 32u) != 0u);
  let law_press = !explicit_laws || ((mp.counts.z & 128u) != 0u);
  let law_rad = !explicit_laws || ((mp.counts.z & 256u) != 0u);
  let dt = mp.origin_dt.w;
  let law_mech = (!explicit_laws || ((mp.counts.z & 512u) != 0u)) && (dt > 0.0);
  let p_amb = select(-1.0, mp.interact0.z, mp.interact0.z >= 0.0 && explicit_laws);
  let rho_air_amb = select(0.0, max(0.0, mp.interact0.w), law_air);
  let rh_amb = clamp(mp.fsi1.x, 0.0, 1.0);
  let grav = select(vec3<f32>(0.0, mp.spacing_g.w, 0.0), mp.fsi0.xyz, mp.fsi0.w > 0.5);
  let is_gas_m = (mat.nuc2.y >= 2.5);
  var melt_f = clamp(sth.x, 0.0, 1.0); var dmg = clamp(sth.y, 0.0, 1.0);
  var eq_pl = max(0.0, sth.z); var t_p = max(1.9, sth.w);
  let t_p_prev = t_p;
  var vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);
  let is_gas_cur = is_gas_m || (vap_f > 0.5);
  let pb = eshkol_phase_bounds(mat, p_amb);
  let t_melt = pb.x; let t_boil = pb.y; let dh_vap = pb.z;
  let rho_sol = select(max(100.0, mat.mech.x), max(100.0, mat.em.x), mat.em.x > 10.0);
  let rho_liq = select(rho_sol, max(100.0, mat.em.y), mat.em.y > 10.0);
  let rho_gas_r = select(max(0.05, mat.mech.x), max(0.05, mat.em.z), mat.em.z > 0.01);
  let rho0 = select(mix(rho_sol, rho_liq, melt_f), rho_gas_r, is_gas_cur);
  let k_mat = select(max(1.0e8, mat.mech.y), max(1.0e3, mat.mech.y), is_gas_cur);
  let g_mat = select(max(0.0, mat.mech.z), 0.0, is_gas_cur); let sig_y0 = max(1.0e5, mat.mech.w);
  let cp_mat = eshkol_phase_cp(mat, melt_f, vap_f, is_gas_m).w;
  let k_th = eshkol_phase_kth(mat, melt_f, is_gas_cur, t_p, t_boil);
  let dh_fus = max(1.0e3, mat.phase.x);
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
  let cx_i = clamp(bx + 1, 1, i32(nx) - 2);
  let cy_i = clamp(by + 1, 1, i32(ny) - 2);
  let cz_i = clamp(bz + 1, 1, i32(nz) - 2);
  if (law_thermal && dt > 0.0) {
    var pb_th = pb;
    if (!is_gas_m && vap_f > 0.5 && t_p < pb.y - 1.0 && law_air && rh_amb > 0.0 && dh_vap > 1.0e4) {
      let r_s_d = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
      let t_b1_d = select(max(t_melt + 50.0, mat.thermo.y), max(4.0, mat.thermo.y), mat.thermo.y > 1.0);
      let t_amb_d = clamp(mp.fsi1.w, 10.0, 6500.0);
      let p_sat_amb_d = 101325.0 * exp(clamp(-(dh_vap / r_s_d) * (1.0 / t_amb_d - 1.0 / t_b1_d), -30.0, 12.0));
      let p_v_dew = clamp(rh_amb * p_sat_amb_d, 10.0, select(max(100.0, p_amb), 101325.0, p_amb < -0.5));
      pb_th = eshkol_phase_bounds(mat, p_v_dew);
    }
    var h_cur = eshkol_h_from_state(t_p, melt_f, vap_f, mat, pb_th);
    if (t_w_sum > 1.0e-4) {
      let t_grid = t_grid_sum / t_w_sum;
      // Exact First-Law conservative Fourier + Smagorinsky sub-grid convective eddy exchange
      // (uses start-of-step APIC velocity gradient C identically to P2G so sum(m*cp*alpha*(T_grid-T_p)) == 0)
      let c0_prev_th = p_soa[6u * cap + pi].xyz;
      let c1_prev_th = p_soa[7u * cap + pi].xyz;
      let c2_prev_th = p_soa[8u * cap + pi].xyz;
      let s_xy_g = 0.5 * (c0_prev_th.y + c1_prev_th.x);
      let s_xz_g = 0.5 * (c0_prev_th.z + c2_prev_th.x);
      let s_yz_g = 0.5 * (c1_prev_th.z + c2_prev_th.y);
      let s_mag_g = sqrt(max(0.0, 2.0 * (c0_prev_th.x * c0_prev_th.x + c1_prev_th.y * c1_prev_th.y + c2_prev_th.z * c2_prev_th.z + 2.0 * (s_xy_g * s_xy_g + s_xz_g * s_xz_g + s_yz_g * s_yz_g))));
      let fluid_mob_g = select(smoothstep(0.05, 0.35, melt_f), 1.0, is_gas_cur);
      let alpha_mol_g = clamp(eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min), 1.0e-4, 0.25);
      let alpha_th = clamp(alpha_mol_g + 0.212 * s_mag_g * dt * fluid_mob_g, 1.0e-4, 0.25);
      h_cur = max(120.0 * 1.9, h_cur + cp_mat * (t_grid - t_p) * alpha_th);
    }
    // 6-Ray Symmetric Non-Contact Radiative Transfer + Ambient Stefan-Boltzmann Cooling
    if (law_rad) {
      let eps_p = eshkol_emissivity(mat, is_gas_cur, t_p, rho0, dx_min);
      let tp_c = clamp(t_p, 1.9, 6500.0);
      let tp2 = tp_c * tp_c; let tp4 = tp2 * tp2;
      let tamb_c = clamp(mp.fsi1.w, 1.9, 6500.0);
      let tamb2 = tamb_c * tamb_c; let tamb4 = tamb2 * tamb2;
      let rad_dirs = array<vec3<i32>, 6>(
        vec3<i32>(1, 0, 0), vec3<i32>(-1, 0, 0),
        vec3<i32>(0, 1, 0), vec3<i32>(0, -1, 0),
        vec3<i32>(0, 0, 1), vec3<i32>(0, 0, -1)
      );
      var q_rad_net = 0.0;
      var exposed_faces = 0.0;
      for (var rd = 0u; rd < 6u; rd = rd + 1u) {
        let dir = rad_dirs[rd];
        var hit_t = -1.0;
        var hit_dist = 0;
        for (var step = 1; step <= 8; step = step + 1) {
          let qx = cx_i + dir.x * step; let qy = cy_i + dir.y * step; let qz = cz_i + dir.z * step;
          if (qx < 1 || qx >= i32(nx) - 1 || qy < 1 || qy >= i32(ny) - 1 || qz < 1 || qz >= i32(nz) - 1) { break; }
          let q_idx = (u32(qz) * ny + u32(qy)) * nx + u32(qx);
          let g_ray = grid_out[n_total + q_idx];
          if (g_ray.y > 0.5 && g_ray.w > 0.5) { hit_t = g_ray.x; hit_dist = step; break; }
        }
        if (hit_dist == 1) {
          if (abs(hit_t - t_p) > 25.0) {
            let th_c = clamp(hit_t, 1.9, 6500.0); let th2 = th_c * th_c;
            q_rad_net = q_rad_net + (1.0 / 6.0) * eps_p * 5.6703744e-8 * (th2 * th2 - tp4);
          }
        } else if (hit_dist > 1) {
          exposed_faces = exposed_faces + 1.0;
          let th_c = clamp(hit_t, 1.9, 6500.0); let th2 = th_c * th_c;
          let d_gap = f32(hit_dist - 1);
          let f_view = (1.0 / 6.0) / (1.0 + 0.35 * d_gap * d_gap);
          q_rad_net = q_rad_net + f_view * eps_p * 5.6703744e-8 * (th2 * th2 - tp4);
        } else {
          exposed_faces = exposed_faces + 1.0;
          if (mp.interact1.x > 0.5) {
            q_rad_net = q_rad_net + (1.0 / 6.0) * eps_p * 5.6703744e-8 * (tamb4 - tp4);
          }
        }
      }
      let edge_p = max(dx_min * 0.5, pow(max(1.0e-12, mass / max(rho0, 0.05)), 1.0 / 3.0));
      let area_eff = 6.0 * edge_p * edge_p;
      let dh_rad_raw = (q_rad_net * area_eff * dt) / max(mass, 1.0e-12);
      let dh_rad_cap = 0.15 * cp_mat * max(abs(t_p - tamb_c), 25.0);
      h_cur = max(120.0 * 1.9, h_cur + clamp(dh_rad_raw, -dh_rad_cap, dh_rad_cap));
      // Hertz-Knudsen sub-boiling evaporation / humid-air dewpoint condensation on exposed liquid/vapor
      if ((exposed_faces > 0.5 || is_gas_cur) && !is_gas_m && dh_vap > 1.0e4 && (law_air || (p_amb >= 0.0 && p_amb < 1000.0))) {
        let r_s_ev = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
        let t_b1 = select(max(t_melt + 50.0, mat.thermo.y), max(4.0, mat.thermo.y), mat.thermo.y > 1.0);
        let p_sat_p = 101325.0 * exp(clamp(-(dh_vap / r_s_ev) * (1.0 / max(t_p, 10.0) - 1.0 / t_b1), -30.0, 12.0));
        let p_sat_a = 101325.0 * exp(clamp(-(dh_vap / r_s_ev) * (1.0 / max(tamb_c, 10.0) - 1.0 / t_b1), -30.0, 12.0));
        let p_v_amb = select(max(0.0, p_amb), rh_amb * p_sat_a, law_air);
        let dp_ev = p_sat_p - p_v_amb;
        let kn_scale = select(1.0, 1.0 / (1.0 + max(0.0, p_amb) / 1500.0), law_air);
        if (melt_f > 0.5 && vap_f < 0.99 && dp_ev > 10.0) {
          let j_ev = clamp(1.0e-4 * kn_scale * dp_ev / sqrt(max(2.0 * 3.14159265 * r_s_ev * t_p, 1.0)), 0.0, 0.25);
          let d_vf = clamp((j_ev * (exposed_faces / 6.0) * area_eff * dt) / max(mass, 1.0e-12), 0.0, 0.02);
          h_cur = max(120.0 * 1.9, h_cur - d_vf * dh_vap);
          vap_f = clamp(vap_f + d_vf, 0.0, 1.0);
        } else if (vap_f > 0.05 && dp_ev < -10.0 && law_air) {
          let nuc_boost = 1.0 + 3.0 * clamp(mp.fsi1.y, 0.0, 1.0);
          let j_cd = clamp(1.0e-4 * kn_scale * nuc_boost * (-dp_ev) / sqrt(max(2.0 * 3.14159265 * r_s_ev * t_p, 1.0)), 0.0, 0.25);
          let d_vf = clamp((j_cd * area_eff * dt) / max(mass, 1.0e-12), 0.0, min(vap_f, 0.02));
          h_cur = h_cur + d_vf * dh_vap;
          vap_f = clamp(vap_f - d_vf, 0.0, 1.0);
        }
      }
    }
    if (law_air && rho_air_amb > 0.0) {
      let h_air = 18.0 * sqrt(clamp(rho_air_amb / 1.2, 0.05, 20.0));
      let dt_air = mp.fsi1.w - t_p;
      let alpha_air = clamp((h_air * dt) / max(rho0 * cp_mat * dx_min, 1.0e-4), 0.0, 0.05);
      h_cur = max(120.0 * 1.9, h_cur + cp_mat * dt_air * alpha_air);
    }
    let th_out = eshkol_state_from_h(h_cur, mat, pb_th);
    t_p = th_out.x;
    melt_f = th_out.y;
    vap_f = th_out.z;
  }
  if (!law_mech) {
    p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);
    p_soa[6u * cap + pi] = vec4<f32>(p_soa[6u * cap + pi].xyz, vap_f);
    return;
  }
  // Archimedes hydrostatic ambient air buoyancy + gas/condensed aerodynamic drag
  // Active for all bodies when air3 is enabled, and for vaporized gas plumes inside
  // any atmospheric-pressure container (p_amb > 1000 Pa -> rho_atm = P_amb / (R_air * T_amb)).
  let is_gas_post = is_gas_m || (vap_f > 0.5);
  let rho_atm_gas = select(0.0, clamp(p_amb / max(287.05 * clamp(mp.fsi1.w, 50.0, 6500.0), 1.0), 0.0, 20.0), is_gas_post && !law_air && p_amb > 1000.0 && law_press);
  let rho_air_eff = select(rho_air_amb, rho_atm_gas, !law_air);
  if (rho_air_eff > 0.0) {
    let r_s_b = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
    let p_b_eff = select(101325.0, max(100.0, p_amb), p_amb > 100.0);
    let rho_g_t = clamp(p_b_eff / max(r_s_b * max(t_p, 10.0), 1.0), 0.01, 500.0);
    let rho_eff_b = select(mix(rho_sol, rho_liq, melt_f), rho_g_t, is_gas_post);
    let buoy_ratio = clamp(rho_air_eff / max(rho_eff_b, 0.02), 0.0, 4.0);
    v_new = v_new - grav * (buoy_ratio * dt);
    let v_spd = length(v_new);
    let cd_f = select(0.45, 1.25, is_gas_post);
    let drag_rate = clamp((cd_f * rho_air_eff * (0.2 + v_spd)) / max(rho_eff_b * dx_min, 1.0e-3), 0.0, 12.0);
    v_new = v_new * exp(-drag_rate * dt);
  }
  // 3D Brackbill CSF Curvature + Marangoni Thermocapillary Surface Tension
  let sigma_ref_g = max(0.0, mat.nuc2.w);
  if (law_st && !is_gas_m && vap_f <= 0.5 && melt_f > 0.15 && sigma_ref_g > 1.0e-5) {
    let ix_c = u32(cx_i); let iy_c = u32(cy_i); let iz_c = u32(cz_i);
    let idx_c = (iz_c * ny + iy_c) * nx + ix_c;
    let cell_m_ref = max(rho0 * dx * dy * dz, 1.0e-9);
    let c_c = clamp(grid_out[idx_c].w / cell_m_ref, 0.0, 1.0);
    // Neutral 90-deg solid-wall Neumann BC (dc/dn_wall = 0) via reflected ghost indices
    // prevents spurious vacuum-gap tension underneath liquid resting on container walls.
    let ix_p = select(ix_c + 1u, ix_c, cx_i >= i32(nx) - 3);
    let ix_m = select(ix_c - 1u, ix_c, cx_i <= 2);
    let iy_p = select(iy_c + 1u, iy_c, cy_i >= i32(ny) - 3);
    let iy_m = select(iy_c - 1u, iy_c, (cy_i <= 2) || (mp.origin_dt.y + f32(cy_i - 1) * dy <= mp.scale_fric.y + 0.05 * dy));
    let iz_p = select(iz_c + 1u, iz_c, cz_i >= i32(nz) - 3);
    let iz_m = select(iz_c - 1u, iz_c, cz_i <= 2);
    let c_xp = clamp(grid_out[(iz_c * ny + iy_c) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);
    let c_xm = clamp(grid_out[(iz_c * ny + iy_c) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);
    let c_yp = clamp(grid_out[(iz_c * ny + iy_p) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);
    let c_ym = clamp(grid_out[(iz_c * ny + iy_m) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);
    let stride_z = nx * ny;
    let c_zp = clamp(grid_out[(iz_p * ny + iy_c) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);
    let c_zm = clamp(grid_out[(iz_m * ny + iy_c) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);
    let grad_c = vec3<f32>((c_xp - c_xm) * (0.5 * inv_dx), (c_yp - c_ym) * (0.5 * inv_dy), (c_zp - c_zm) * (0.5 * inv_dz));
    let gc_len = length(grad_c);
    if (gc_len > 0.05 / max(dx_min, 1.0e-4)) {
      let n_hat = grad_c / gc_len;
      let c_xx = (c_xp + c_xm - 2.0 * c_c) * (inv_dx * inv_dx);
      let c_yy = (c_yp + c_ym - 2.0 * c_c) * (inv_dy * inv_dy);
      let c_zz = (c_zp + c_zm - 2.0 * c_c) * (inv_dz * inv_dz);
      let c_xpyp = clamp(grid_out[(iz_c * ny + iy_p) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);
      let c_xpym = clamp(grid_out[(iz_c * ny + iy_m) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);
      let c_xmyp = clamp(grid_out[(iz_c * ny + iy_p) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);
      let c_xmym = clamp(grid_out[(iz_c * ny + iy_m) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);
      let c_xpzp = clamp(grid_out[(iz_p * ny + iy_c) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);
      let c_xpzm = clamp(grid_out[(iz_m * ny + iy_c) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);
      let c_xmzp = clamp(grid_out[(iz_p * ny + iy_c) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);
      let c_xmzm = clamp(grid_out[(iz_m * ny + iy_c) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);
      let c_ypzp = clamp(grid_out[(iz_p * ny + iy_p) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);
      let c_ypzm = clamp(grid_out[(iz_m * ny + iy_p) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);
      let c_ymzp = clamp(grid_out[(iz_p * ny + iy_m) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);
      let c_ymzm = clamp(grid_out[(iz_m * ny + iy_m) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);
      let c_xy = (c_xpyp - c_xpym - c_xmyp + c_xmym) * (0.25 * inv_dx * inv_dy);
      let c_xz = (c_xpzp - c_xpzm - c_xmzp + c_xmzm) * (0.25 * inv_dx * inv_dz);
      let c_yz = (c_ypzp - c_ypzm - c_ymzp + c_ymzm) * (0.25 * inv_dy * inv_dz);
      let nhn = n_hat.x * n_hat.x * c_xx + n_hat.y * n_hat.y * c_yy + n_hat.z * n_hat.z * c_zz
              + 2.0 * (n_hat.x * n_hat.y * c_xy + n_hat.x * n_hat.z * c_xz + n_hat.y * n_hat.z * c_yz);
      let lap_surf = (c_xx + c_yy + c_zz) - nhn;
      let kappa = clamp(-lap_surf / max(gc_len, 0.05 / dx_min), -1.8 / dx_min, 1.8 / dx_min);
      let t_crit_g = max(max(t_boil, t_melt) * 1.65, t_melt + 80.0);
      let t_ref_sg = select(t_melt * 1.04, max(t_melt * 1.04, 293.15), mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);
      let f_ref_g = max(0.05, 1.0 - min(t_ref_sg / t_crit_g, 0.95));
      let f_cur_g = max(0.0, 1.0 - min(t_p / t_crit_g, 1.0));
      let sigma_t_g = sigma_ref_g * select(0.0, pow(f_cur_g / f_ref_g, 1.22), f_cur_g > 1.0e-5) * smoothstep(0.15, 0.65, melt_f);
      let a_cap_lim = 0.12 * dx_min / max(dt * dt, 1.0e-10);
      var a_csf = (sigma_t_g / max(rho0, 10.0)) * kappa * grad_c;
      let a_csf_len = length(a_csf);
      if (a_csf_len > a_cap_lim) { a_csf = a_csf * (a_cap_lim / a_csf_len); }
      v_new = v_new + a_csf * dt;
      let t_xp = select(t_p, grid_out[n_total + idx_c + 1u].x, grid_out[n_total + idx_c + 1u].y > 0.5);
      let t_xm = select(t_p, grid_out[n_total + idx_c - 1u].x, grid_out[n_total + idx_c - 1u].y > 0.5);
      let t_yp = select(t_p, grid_out[n_total + idx_c + nx].x, grid_out[n_total + idx_c + nx].y > 0.5);
      let t_ym = select(t_p, grid_out[n_total + idx_c - nx].x, grid_out[n_total + idx_c - nx].y > 0.5);
      let t_zp = select(t_p, grid_out[n_total + idx_c + stride_z].x, grid_out[n_total + idx_c + stride_z].y > 0.5);
      let t_zm = select(t_p, grid_out[n_total + idx_c - stride_z].x, grid_out[n_total + idx_c - stride_z].y > 0.5);
      let grad_t = vec3<f32>((t_xp - t_xm) * (0.5 * inv_dx), (t_yp - t_ym) * (0.5 * inv_dy), (t_zp - t_zm) * (0.5 * inv_dz));
      let grad_t_s = grad_t - dot(grad_t, n_hat) * n_hat;
      let dsigma_dt = -1.22 * sigma_t_g / max(t_crit_g - t_p, 20.0);
      var a_mar = (dsigma_dt / max(rho0, 10.0)) * gc_len * grad_t_s;
      let a_mar_len = length(a_mar);
      if (a_mar_len > a_cap_lim) { a_mar = a_mar * (a_cap_lim / a_mar_len); }
      v_new = v_new + a_mar * dt;
    }
  }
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
  // Incremental multiplicative Kroner-Lee thermal expansion F_e <- F_e * (1 + beta * dT)^(-1/3)
  let dt_temp_step = clamp(t_p - t_p_prev, -400.0, 400.0);
  if (law_thexp && law_thermal && !is_gas_m && vap_f <= 0.5 && abs(dt_temp_step) > 1.0e-5) {
    let beta_th = mix(0.04, 0.12, melt_f) / max(t_melt, 50.0);
    let th_scale = clamp(pow(max(0.85, 1.0 + beta_th * dt_temp_step), -1.0 / 3.0), 0.96, 1.04);
    F_new = F_new * th_scale;
  }
  let det_trial = mat3_det(F_new);
  let is_cond_liq = !is_gas_m && (vap_f <= 0.5) && (melt_f >= 0.65);
  let has_cap_st = law_st && (mat.nuc2.w > 1.0e-5);
  let j_max_eff = select(3.0, select(1.02, 1.35, has_cap_st), is_cond_liq);
  var J_new = select(0.35, clamp(det_trial, 0.35, j_max_eff), det_trial > 0.05);
  // First-principles phase-change (V0, J) volumetric expansion & condensation contraction:
  // boiling vapor and reaction-born permanent gas expand smoothly toward V_eq = m / rho_gas(T, P)
  // while absorbing volumetric strain into V0 so F stays well-conditioned; condensing vapor
  // contracts cleanly back to V_cond = m / rho_cond. Quiescent room air & humidity stay exact.
  var vol0_next = vel_v0.w;
  if (law_press && dt > 0.0) {
    let r_spec_gv = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);
    let p_ref_gv = select(101325.0, max(100.0, p_amb), p_amb > 100.0);
    let rho_g_eqv = clamp(p_ref_gv / max(r_spec_gv * max(t_p, 10.0), 1.0), 0.01, 500.0);
    let rho_cond_v = max(100.0, mix(rho_sol, rho_liq, melt_f));
    let vf_gv = select(vap_f, 1.0, is_gas_m);
    let v_cond_p = mass / rho_cond_v;
    let v_eq_gv = mass * ((1.0 - vf_gv) / rho_cond_v + vf_gv / rho_g_eqv);
    let should_expand_v = ((!is_gas_m && vap_f > 0.5) || (is_gas_m && vel_v0.w < 0.25 * v_eq_gv)) && (vel_v0.w < v_eq_gv);
    if (should_expand_v) {
      let v_grow = min(v_eq_gv, max(vel_v0.w * max(J_new, 1.0), vel_v0.w * exp(clamp(18.0 * dt, 0.0, 0.30))));
      J_new = clamp(J_new * (vel_v0.w / max(v_grow, 1.0e-12)), 0.5, 2.5);
      vol0_next = v_grow;
    } else if (!is_gas_m && vap_f <= 0.5 && vel_v0.w > 1.25 * v_cond_p) {
      vol0_next = max(v_cond_p, vel_v0.w * exp(-clamp(18.0 * dt, 0.0, 0.45)));
    }
  }
  if (melt_f >= 0.65 || is_gas_m || vap_f > 0.5 || !(det_trial > 0.05)) {
    let s_iso = pow(J_new, 1.0 / 3.0);
    F_new = mat3x3<f32>(vec3<f32>(s_iso, 0.0, 0.0), vec3<f32>(0.0, s_iso, 0.0), vec3<f32>(0.0, 0.0, s_iso));
    if (melt_f >= 0.65) { dmg = max(0.0, dmg - 0.25); eq_pl = eq_pl * 0.5; }
  } else if (g_mat > 0.0) {
    let t_hom_g = clamp(t_p / max(t_melt, 4.0), 0.0, 1.0);
    let g_soft_g = max(0.18, 1.0 - 0.55 * t_hom_g * sqrt(t_hom_g));
    let sy_soft_g = max(0.05, 1.0 - 0.92 * t_hom_g * pow(max(t_hom_g, 1.0e-6), 0.2));
    let voce_hard = 1.0 + 0.45 * (1.0 - exp(-8.0 * eq_pl));
    let g_phys_t = max(1.0e5, g_mat * g_soft_g);
    let sig_y_t = sig_y0 * sy_soft_g * voce_hard;
    let m_mat = k_mat + 1.3333333 * g_mat;
    let cfl_r = dx_min / max(1.0e-5, dt);
    let stiff_scale = min(1.0, (0.14 * rho0 * cfl_r * cfl_r) / max(1.0e5, m_mat));
    let cfl_yield_comp = pow(max(stiff_scale, 1.0e-9), 0.35);
    var eps_y = clamp(sig_y_t / max(1.0e3, 2.0 * g_phys_t * cfl_yield_comp), 2.0e-4, 0.35);
    var run_svd = !(det_trial > 0.0) || !(eps_y >= 3.0e-3) || (t_hom_g > 0.45) || (dmg > 0.75);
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
      if (dmg > 0.75) {
        // Drucker-Prager granular rubble friction cone for fractured solids
        eps_y = clamp(-0.35 * tr_e, 1.0e-4, 0.25);
      }
      let d0 = vec3<f32>(U_sym[0].x - 1.0 - tr_e, U_sym[0].y, U_sym[0].z);
      let d1 = vec3<f32>(U_sym[1].x, U_sym[1].y - 1.0 - tr_e, U_sym[1].z);
      let d2 = vec3<f32>(U_sym[2].x, U_sym[2].y, U_sym[2].z - 1.0 - tr_e);
      let dev_norm = sqrt(max(0.0, dot(d0, d0) + dot(d1, d1) + dot(d2, d2)));
      var shrink = 1.0;
      if (dev_norm > eps_y && dev_norm > 1.0e-6) {
        shrink = eps_y / dev_norm;
        eq_pl = eq_pl + (dev_norm - eps_y);
      } else if (t_hom_g > 0.45 && dev_norm > 1.0e-5) {
        // Norton high-temperature viscoplastic thermal creep
        let creep_rate = 0.25 * exp(-10.0 * (1.0 - t_hom_g)) * (dev_norm / max(eps_y, 1.0e-3));
        let creep_f = clamp(1.0 - creep_rate * dt, 0.85, 1.0);
        shrink = creep_f;
        eq_pl = eq_pl + dev_norm * (1.0 - creep_f);
      }
      if (shrink < 0.999999) {
        let U_ret = mat3x3<f32>(
          vec3<f32>(1.0 + tr_e + d0.x * shrink, d0.y * shrink, d0.z * shrink),
          vec3<f32>(d1.x * shrink, 1.0 + tr_e + d1.y * shrink, d1.z * shrink),
          vec3<f32>(d2.x * shrink, d2.y * shrink, 1.0 + tr_e + d2.z * shrink)
        );
        F_new = R * U_ret;
      }
    }
    if (law_fracture) {
      let pugh_gk = g_mat / max(k_mat, 1.0e5);
      let is_brittle = clamp((pugh_gk - 0.42) / 0.25, 0.0, 1.0);
      let eps_tens_crit = mix(0.18, 0.025, is_brittle) * max(0.25, 1.0 - 0.6 * t_hom_g);
      let eps_pl_crit = mix(0.65, 0.06, is_brittle);
      let tens_excess = max(0.0, (J_new - 1.0) - eps_tens_crit);
      let pl_excess = max(0.0, eq_pl - eps_pl_crit);
      if (tens_excess > 0.0 || pl_excess > 0.0) {
        let d_dmg = clamp(tens_excess * 4.0 + pl_excess * 1.5, 0.0, 0.35);
        dmg = clamp(dmg + d_dmg, 0.0, 1.0);
      }
    }
  }
  p_soa[pi] = vec4<f32>(pos_new, mass);
  p_soa[cap + pi] = vec4<f32>(v_new, vol0_next);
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

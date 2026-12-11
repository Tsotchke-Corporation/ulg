// ============================================================================
// ULG 2.0 Phase 10A — Multi-Material Reacting Sodium-Water Solver (Metal 3.0)
// Zero-CAS Active-Grid SoA, <= 7 Storage Buffers/Stage, Bitwise Deterministic,
// Exact NIST-JANAF SRD 69 Stoichiometry (2 Na + 2 H2O -> 2 NaOH + H2).
// ============================================================================

#include <metal_stdlib>
using namespace metal;

struct SwParams {
  uint4  u0;
  float4 u1;
  float4 u2;
  float4 u3;
  float4 u4;
  float4 u5;
  float4 u6;
  uint4  u7;
};

constant float SW_M_NA   = 0.02298977f;
constant float SW_M_H2O  = 0.01801528f;
constant float SW_M_NAOH = 0.03999711f;
constant float SW_M_H2   = 0.00201588f;
constant float SW_M_RXN  = 2.0f * SW_M_NA + 2.0f * SW_M_H2O;
constant float SW_R_H2   = SW_M_H2 / (2.0f * SW_M_NAOH + SW_M_H2);
constant float SW_CP_NA   = 1230.0f;
constant float SW_CP_H2O  = 4184.0f;
constant float SW_CP_NAOH = 1490.0f;
constant float SW_CP_H2   = 14304.0f;
constant float SW_T_IGN_H2_DEFAULT = 820.0f;
constant float SW_H2_LHV  = 1.2e8f;

inline float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = as_type<float>(u7_y);
  return (t >= 300.0f && t <= 4000.0f) ? t : SW_T_IGN_H2_DEFAULT;
}
inline float sw_pow_safe(float x, float y) {
  if (x < 0.0f) {
    float yr = rint(y);
    if (fabs(y - yr) < 1.0e-5f) {
      float p = pow(fabs(x), yr);
      int yi = int(yr);
      return ((yi & 1) != 0) ? -p : p;
    }
    return pow(max(fabs(x), 1.0e-30f), y);
  }
  return pow(max(x, 0.0f), y);
}

/* Bit-exact IEEE-754 binary64 helpers (ulong) — 0-ULP, -ffast-math immune */
constant ulong SW_F64_SIGN_MASK = 0x8000000000000000ul;
constant ulong SW_F64_ABS_MASK  = 0x7FFFFFFFFFFFFFFFul;
constant ulong SW_F64_EXP_MASK  = 0x7FF0000000000000ul;
constant ulong SW_F64_FRAC_MASK = 0x000FFFFFFFFFFFFFul;
constant ulong SW_F64_QNAN      = 0x7FF8000000000000ul;
constant ulong SW_F64_ZERO      = 0x0000000000000000ul;
constant ulong SW_F64_HALF      = 0x3fe0000000000000ul;
constant ulong SW_F64_TWO       = 0x4000000000000000ul;
constant ulong SW_F64_2M_NA     = 0x3fa78aa1592b955aul;
constant ulong SW_F64_2M_H2O    = 0x3fa27298f9b68fcaul;
constant ulong SW_F64_CP_NA     = 0x4093380000000000ul;
constant ulong SW_F64_CP_H2O    = 0x40b0580000000000ul;
constant ulong SW_F64_CP_OH     = 0x4097480000000000ul;
constant ulong SW_F64_CP_H2     = 0x40cbf00000000000ul;
constant ulong SW_F64_T_MIN     = 0x4069000000000000ul;
constant ulong SW_F64_T_MAX     = 0x40b1940000000000ul;
constant ulong SW_F64_EPS5      = 0x3ee4f8b588e368f1ul;
constant ulong SW_F64_EPS6      = 0x3eb0c6f7a0b5ed8dul;
constant ulong SW_F64_EPS9      = 0x3e112e0be826d695ul;
constant ulong SW_F64_0P35      = 0x3fd6666666666666ul;
constant ulong SW_F64_0P75      = 0x3fe8000000000000ul;
constant ulong SW_F64_1_12      = 0x3fb5555555555555ul;
constant ulong SW_F64_M_RXN     = 0x3fb4fe9d29711292ul;
constant ulong SW_F64_R_H2      = 0x3f992bba9566ab96ul;
inline ulong sw_u64_shr_jam(ulong a, uint n) {
  if (n == 0u) return a;
  if (n >= 64u) return (a != 0ul) ? 1ul : 0ul;
  ulong r = a >> ulong(n);
  ulong lost = a & ((1ul << ulong(n)) - 1ul);
  return r | ((lost != 0ul) ? 1ul : 0ul);
}
inline bool sw_f64_is_nan(ulong a)  { return (a & SW_F64_ABS_MASK) > SW_F64_EXP_MASK; }
inline bool sw_f64_is_inf(ulong a)  { return (a & SW_F64_ABS_MASK) == SW_F64_EXP_MASK; }
inline bool sw_f64_is_zero(ulong a) { return (a & SW_F64_ABS_MASK) == 0ul; }
inline ulong sw_f64_nan(ulong a, ulong b) {
  return sw_f64_is_nan(a) ? (a | 0x0008000000000000ul) : (b | 0x0008000000000000ul);
}
inline ulong sw_f32_to_f64(float x) {
  uint u = as_type<uint>(x);
  ulong sign = ulong(u >> 31u) << 63ul;
  uint exp = (u >> 23u) & 0xFFu;
  uint mant = u & 0x7FFFFFu;
  if (exp == 0u) {
    if (mant == 0u) return sign;
    uint lz = uint(clz(mant)) - 8u;
    mant = (mant << lz) & 0x7FFFFFu;
    uint exp64 = (1023u - 126u) - lz;
    return sign | (ulong(exp64) << 52ul) | (ulong(mant) << 29ul);
  }
  if (exp == 0xFFu) return sign | SW_F64_EXP_MASK | (ulong(mant) << 29ul);
  return sign | (ulong(exp + 896u) << 52ul) | (ulong(mant) << 29ul);
}
inline float sw_f64_to_f32(ulong a) {
  uint sign = uint(a >> 63ul) << 31u;
  uint exp = uint((a >> 52ul) & 0x7FFul);
  ulong mant = a & SW_F64_FRAC_MASK;
  if (exp == 0u) return as_type<float>(sign);
  if (exp == 0x7FFu) {
    return as_type<float>(sign | 0x7F800000u | ((mant != 0ul) ? (0x00400000u | uint(mant >> 29ul)) : 0u));
  }
  int e32 = int(exp) - 896;
  if (e32 >= 255) return as_type<float>(sign | 0x7F800000u);
  if (e32 <= 0) {
    uint sh = uint(1 - e32);
    if (sh > 25u) return as_type<float>(sign);
    ulong shifted = sw_u64_shr_jam(0x0010000000000000ul | mant, sh);
    uint q = uint(shifted >> 29ul);
    ulong rem = shifted & 0x1FFFFFFFul;
    uint rup = (rem > 0x10000000ul || (rem == 0x10000000ul && (q & 1u) != 0u)) ? 1u : 0u;
    return as_type<float>(sign | (q + rup));
  }
  uint m23 = uint(mant >> 29ul);
  ulong rem = mant & 0x1FFFFFFFul;
  uint inc = (rem > 0x10000000ul || (rem == 0x10000000ul && (m23 & 1u) != 0u)) ? 1u : 0u;
  return as_type<float>(sign | ((uint(e32) << 23u) + m23 + inc));
}
inline bool sw_f64_lt(ulong a, ulong b) {
  if (sw_f64_is_nan(a) || sw_f64_is_nan(b)) return false;
  if (sw_f64_is_zero(a) && sw_f64_is_zero(b)) return false;
  bool sa = (a >> 63ul) != 0ul, sb = (b >> 63ul) != 0ul;
  if (sa != sb) return sa;
  return sa ? (a > b) : (a < b);
}
inline bool sw_f64_le(ulong a, ulong b) {
  if (sw_f64_is_nan(a) || sw_f64_is_nan(b)) return false;
  return !sw_f64_lt(b, a);
}
inline ulong sw_f64_min(ulong a, ulong b) {
  if (sw_f64_is_nan(a)) return b;
  if (sw_f64_is_nan(b)) return a;
  return sw_f64_lt(a, b) ? a : b;
}
inline ulong sw_f64_max(ulong a, ulong b) {
  if (sw_f64_is_nan(a)) return b;
  if (sw_f64_is_nan(b)) return a;
  return sw_f64_lt(a, b) ? b : a;
}
inline ulong sw_f64_clamp(ulong x, ulong lo, ulong hi) { return sw_f64_min(hi, sw_f64_max(lo, x)); }
inline ulong sw_f64_round_pack(bool neg, int exp_in, ulong sig_in) {
  int e = exp_in;
  ulong sig = sig_in;
  if (e < 0) {
    sig = sw_u64_shr_jam(sig, uint(min(-e, 64)));
    e = 0;
  } else if (e >= 0x7FD) {
    if (e > 0x7FD || (sig + 0x200ul) >= 0x8000000000000000ul) {
      return (neg ? SW_F64_SIGN_MASK : 0ul) | SW_F64_EXP_MASK;
    }
  }
  ulong round_bits = sig & 0x3FFul;
  sig = (sig + 0x200ul) >> 10ul;
  if (round_bits == 0x200ul) sig &= ~1ul;
  if (sig == 0ul) e = 0;
  return ((neg ? SW_F64_SIGN_MASK : 0ul) | (ulong(uint(e)) << 52ul)) + sig;
}
inline ulong sw_f64_add(ulong a, ulong b) {
  ulong ma = a & SW_F64_ABS_MASK, mb = b & SW_F64_ABS_MASK;
  if (ma < mb) { ulong t = a; a = b; b = t; ulong tm = ma; ma = mb; mb = tm; }
  if (ma >= SW_F64_EXP_MASK) {
    if (ma > SW_F64_EXP_MASK) return a | 0x0008000000000000ul;
    if (mb > SW_F64_EXP_MASK) return b | 0x0008000000000000ul;
    if (mb == SW_F64_EXP_MASK && ((a ^ b) & SW_F64_SIGN_MASK) != 0ul) return SW_F64_QNAN;
    return a;
  }
  if (mb == 0ul) return (ma == 0ul) ? (a & b) : a;
  uint ea = uint(ma >> 52ul), eb = uint(mb >> 52ul);
  uint d = (ea - ((ea == 0u) ? 0u : 1u)) - (eb - ((eb == 0u) ? 0u : 1u));
  if (d >= 56u) return a;
  bool nz = (a & SW_F64_SIGN_MASK) != 0ul;
  bool same = ((a ^ b) & SW_F64_SIGN_MASK) == 0ul;
  ulong fa = ((ma & SW_F64_FRAC_MASK) | ((ea == 0u) ? 0ul : 0x0010000000000000ul)) << 10ul;
  ulong fb = sw_u64_shr_jam(((mb & SW_F64_FRAC_MASK) | ((eb == 0u) ? 0ul : 0x0010000000000000ul)) << 10ul, d);
  ulong fz = same ? (fa + fb) : (fa - fb);
  if (fz == 0ul) return 0ul;
  int ez = (ea == 0u) ? 1 : int(ea);
  uint lz = uint(clz(fz));
  if (lz == 0u) { fz = (fz >> 1ul) | (fz & 1ul); ez += 1; }
  else if (lz > 1u) { uint s = lz - 1u; fz <<= ulong(s); ez -= int(s); }
  return sw_f64_round_pack(nz, ez - 1, fz);
}
inline ulong sw_f64_sub(ulong a, ulong b) { return sw_f64_add(a, b ^ SW_F64_SIGN_MASK); }
struct SwNorm64 { ulong sig; int e; };
inline SwNorm64 sw_f64_norm(ulong a) {
  uint ea = uint((a >> 52ul) & 0x7FFul);
  ulong f = a & SW_F64_FRAC_MASK;
  if (ea == 0u) {
    uint s = uint(clz(f)) - 11u;
    return SwNorm64{ f << ulong(s), 1 - int(s) };
  }
  return SwNorm64{ f | 0x0010000000000000ul, int(ea) };
}
inline ulong sw_f64_mul(ulong a, ulong b) {
  bool nz = ((a ^ b) & SW_F64_SIGN_MASK) != 0ul;
  uint ea = uint((a >> 52ul) & 0x7FFul), eb = uint((b >> 52ul) & 0x7FFul);
  if (ea == 0x7FFu || eb == 0x7FFu) {
    if (sw_f64_is_nan(a) || sw_f64_is_nan(b)) return sw_f64_nan(a, b);
    if (sw_f64_is_zero(a) || sw_f64_is_zero(b)) return SW_F64_QNAN;
    return (nz ? SW_F64_SIGN_MASK : 0ul) | SW_F64_EXP_MASK;
  }
  if (sw_f64_is_zero(a) || sw_f64_is_zero(b)) return nz ? SW_F64_SIGN_MASK : 0ul;
  SwNorm64 ma = sw_f64_norm(a), mb = sw_f64_norm(b);
  int ez = ma.e + mb.e - 0x3FF;
  ulong a10 = ma.sig << 10ul, b11 = mb.sig << 11ul;
  ulong fz = mulhi(a10, b11);
  if ((a10 * b11) != 0ul) fz |= 1ul;
  if (fz < 0x4000000000000000ul) { ez -= 1; fz <<= 1ul; }
  return sw_f64_round_pack(nz, ez, fz);
}
inline ulong sw_f64_div(ulong a, ulong b) {
  bool nz = ((a ^ b) & SW_F64_SIGN_MASK) != 0ul;
  uint ea = uint((a >> 52ul) & 0x7FFul), eb = uint((b >> 52ul) & 0x7FFul);
  if (ea == 0x7FFu || eb == 0x7FFu) {
    if (sw_f64_is_nan(a) || sw_f64_is_nan(b)) return sw_f64_nan(a, b);
    if (ea == 0x7FFu) {
      if (eb == 0x7FFu) return SW_F64_QNAN;
      return (nz ? SW_F64_SIGN_MASK : 0ul) | SW_F64_EXP_MASK;
    }
    return nz ? SW_F64_SIGN_MASK : 0ul;
  }
  if (sw_f64_is_zero(b)) {
    if (sw_f64_is_zero(a)) return SW_F64_QNAN;
    return (nz ? SW_F64_SIGN_MASK : 0ul) | SW_F64_EXP_MASK;
  }
  if (sw_f64_is_zero(a)) return nz ? SW_F64_SIGN_MASK : 0ul;
  SwNorm64 ma = sw_f64_norm(a), mb = sw_f64_norm(b);
  int ez = ma.e - mb.e + 0x3FE;
  ulong A = ma.sig, B = mb.sig;
  if (A < B) { ez -= 1; A <<= 1ul; }
  ulong B63 = B << 11ul;
  uint b24 = uint(B >> 29ul);
  float rf = 1.0f / (float(b24) * 1.1920928955078125e-7f);
  uint r31 = uint(clamp(rf * 2147483648.0f, 1073741824.0f, 2147483648.0f));
  ulong x = ulong(r31) << 31ul;
  for (uint it = 0u; it < 2u; ++it) {
    ulong p = mulhi(B63, x);
    ulong e_nr = 0x4000000000000000ul - p;
    x = mulhi(x, e_nr) << 3ul;
  }
  ulong A62 = A << 10ul;
  ulong q = mulhi(A62, x) >> 7ul;
  ulong A_hi = A >> 11ul, A_lo = A << 53ul;
  ulong pr_hi = mulhi(q, B), pr_lo = q * B;
  while (pr_hi > A_hi || (pr_hi == A_hi && pr_lo > A_lo)) {
    q -= 1ul;
    ulong br = (pr_lo < B) ? 1ul : 0ul;
    pr_lo -= B;
    pr_hi -= br;
  }
  ulong b0 = (A_lo < pr_lo) ? 1ul : 0ul;
  ulong r_lo = A_lo - pr_lo;
  ulong r_hi = A_hi - pr_hi - b0;
  while (r_hi != 0ul || r_lo >= B) {
    q += 1ul;
    ulong br = (r_lo < B) ? 1ul : 0ul;
    r_lo -= B;
    r_hi -= br;
  }
  ulong sig = (q << 9ul) | ((r_lo != 0ul) ? 1ul : 0ul);
  return sw_f64_round_pack(nz, ez, sig);
}
inline ulong sw_species_cp_f64(ulong na, ulong w, ulong oh, ulong h2) {
  ulong c0 = sw_f64_add(sw_f64_mul(na, SW_F64_CP_NA), sw_f64_mul(w, SW_F64_CP_H2O));
  ulong c1 = sw_f64_add(sw_f64_mul(oh, SW_F64_CP_OH), sw_f64_mul(h2, SW_F64_CP_H2));
  return sw_f64_max(SW_F64_EPS6, sw_f64_add(c0, c1));
}

inline float sw_arrhenius_rate(float T_k, float A_rxn, float Ea_R) { return (A_rxn * exp(max(-60.0f, min(40.0f, (-((Ea_R / max(T_k, 200.0f)))))))); }
inline float sw_water_tait_pressure(float J, float K_w) { return ((K_w / 7.0f) * (sw_pow_safe((1.0f / min(2.0f, max(0.5f, J))), 7.0f) - 1.0f)); }
inline float sw_sodium_iso_pressure(float J, float K_na) { return (K_na * ((J - 1.0f) * J)); }
inline float sw_sodium_iso_dp_dj(float J, float K_na) { (void)J; (void)K_na; return (K_na * (J + (J - 1.0f))); }
inline float sw_gas_ideal_pressure(float rho_g, float R_spec, float T_k) { return (rho_g * (R_spec * T_k)); }
inline float sw_gas_ideal_dp_drho(float rho_g, float R_spec, float T_k) { (void)rho_g; (void)R_spec; (void)T_k; return (R_spec * T_k); }
inline float sw_thermal_diffusivity(float k_th, float rho, float cp) { return (k_th / max((rho * cp), 1.0f)); }
inline float sw_h2_flare_rate(float T_k, float T_ign, float A_flare) { return (A_flare * (min(1.0f, (max(0.0f, (T_k - T_ign)) / 250.0f)) * min(1.0f, (max(0.0f, (T_k - T_ign)) / 250.0f)))); }

inline ulong sw_eval_intra_rxn_f64(ulong M_Na, ulong M_H2O, ulong T_rxn, ulong A_eff, ulong Ea_R, ulong dt) {
  if (!sw_f64_lt(SW_F64_EPS9, M_Na) || !sw_f64_lt(SW_F64_EPS9, M_H2O)) return SW_F64_ZERO;
  ulong k_arr = sw_f32_to_f64(sw_arrhenius_rate(sw_f64_to_f32(T_rxn), sw_f64_to_f32(A_eff), sw_f64_to_f32(Ea_R)));
  ulong geom = sw_f64_div(sw_f64_mul(SW_F64_TWO, sw_f64_min(M_Na, M_H2O)),
                          sw_f64_max(sw_f64_add(M_Na, M_H2O), SW_F64_EPS9));
  ulong xi_na = sw_f64_div(M_Na, SW_F64_2M_NA);
  ulong xi_w = sw_f64_div(M_H2O, SW_F64_2M_H2O);
  ulong xi_max = sw_f64_min(xi_na, xi_w);
  ulong xi_cand = sw_f64_clamp(sw_f64_mul(sw_f64_mul(xi_max, k_arr), sw_f64_mul(geom, dt)),
                               SW_F64_ZERO, sw_f64_mul(SW_F64_HALF, xi_max));
  ulong f_na_c = sw_f64_div(sw_f64_mul(SW_F64_2M_NA, xi_cand), M_Na);
  ulong f_w_c = sw_f64_div(sw_f64_mul(SW_F64_2M_H2O, xi_cand), M_H2O);
  if (sw_f64_is_nan(xi_cand) || sw_f64_lt(f_na_c, SW_F64_EPS5) || sw_f64_lt(f_w_c, SW_F64_EPS5)) return SW_F64_ZERO;
  return xi_cand;
}
inline ulong sw_eval_face_rxn_f64(
    ulong M_Na_rem_src, ulong M_H2O_rem_dst, ulong T_src, ulong T_dst,
    ulong M_Na_tot_src, ulong M_H2O_tot_dst, ulong A_eff, ulong Ea_R, ulong dt) {
  if (!sw_f64_lt(SW_F64_EPS9, M_Na_rem_src) || !sw_f64_lt(SW_F64_EPS9, M_H2O_rem_dst)) return SW_F64_ZERO;
  ulong T_face = sw_f64_clamp(sw_f64_mul(SW_F64_HALF, sw_f64_add(T_src, T_dst)), SW_F64_T_MIN, SW_F64_T_MAX);
  ulong xi_na = sw_f64_div(M_Na_rem_src, SW_F64_2M_NA);
  ulong xi_w = sw_f64_div(M_H2O_rem_dst, SW_F64_2M_H2O);
  ulong xi_rem = sw_f64_min(xi_na, xi_w);
  ulong xi_cap = sw_f64_mul(SW_F64_1_12, xi_rem);
  ulong k_arr = sw_f32_to_f64(sw_arrhenius_rate(sw_f64_to_f32(T_face), sw_f64_to_f32(A_eff), sw_f64_to_f32(Ea_R)));
  ulong geom = sw_f64_div(sw_f64_mul(SW_F64_TWO, sw_f64_min(M_Na_rem_src, M_H2O_rem_dst)),
                          sw_f64_max(sw_f64_add(M_Na_rem_src, M_H2O_rem_dst), SW_F64_EPS9));
  ulong xi_cand = sw_f64_clamp(sw_f64_mul(sw_f64_mul(xi_rem, k_arr), sw_f64_mul(geom, dt)),
                               SW_F64_ZERO, xi_cap);
  if (sw_f64_is_nan(xi_cand) ||
      sw_f64_lt(sw_f64_mul(SW_F64_2M_NA, xi_cand), sw_f64_mul(SW_F64_EPS5, M_Na_tot_src)) ||
      sw_f64_lt(sw_f64_mul(SW_F64_2M_H2O, xi_cand), sw_f64_mul(SW_F64_EPS5, M_H2O_tot_dst))) return SW_F64_ZERO;
  return xi_cand;
}
inline float sw_node_conductance(float m, float C_i, float dx, float k_scale) {
  float inv_dx = 1.0f / max(dx, 1.0e-5f);
  float rho_i = max(m * inv_dx * inv_dx * inv_dx, 10.0f);
  float cp_i = max(C_i / max(m, 1.0e-12f), 200.0f);
  float alpha = sw_thermal_diffusivity(8.0f * k_scale, rho_i, cp_i);
  return max(0.0f, alpha * rho_i * cp_i * dx);
}
inline float3 sw_bspline_w(float f) {
  float a = 1.5f - f, b = f - 1.0f, c = f - 0.5f;
  return float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);
}
inline float sw_mat3_det(float3x3 m) { return dot(m[0], cross(m[1], m[2])); }
inline float sw_species_cp(float4 sp) {
  return max(1.0e-6f, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2);
}
inline bool sw_is_nonfinite(float x) { return (as_type<uint>(x) & 0x7F800000u) == 0x7F800000u; }
inline float4 sw_invert_enthalpy(float H_in, float4 sp, float t_melt, float l_fus, float t_boil, float l_vap) {
  float cp = sw_species_cp(sp);
  float q_fus = sp.x * l_fus;
  float q_vap = sp.y * l_vap;
  float h_min = cp * 200.0f;
  float h_melt_lo = cp * t_melt;
  float h_melt_hi = h_melt_lo + q_fus;
  float h_boil_lo = h_melt_hi + cp * (t_boil - t_melt);
  float h_boil_hi = h_boil_lo + q_vap;
  float h_max = h_boil_hi + cp * (4500.0f - t_boil);
  float H = clamp(H_in, h_min, h_max);
  float T = 293.15f, am = 0.0f, av = 0.0f;
  if (H <= h_melt_lo) {
    T = H / cp;
  } else if (H <= h_melt_hi) {
    T = t_melt; am = (q_fus > 1.0e-9f) ? clamp((H - h_melt_lo) / q_fus, 0.0f, 1.0f) : 1.0f;
  } else if (H <= h_boil_lo) {
    T = t_melt + (H - h_melt_hi) / cp; am = 1.0f;
  } else if (H <= h_boil_hi) {
    T = t_boil; am = 1.0f; av = (q_vap > 1.0e-9f) ? clamp((H - h_boil_lo) / q_vap, 0.0f, 1.0f) : 1.0f;
  } else {
    T = t_boil + (H - h_boil_hi) / cp; am = 1.0f; av = 1.0f;
  }
  return float4(clamp(T, 200.0f, 4500.0f), am, av, H);
}
inline float4 sw_compute_vis_rgba(float4 sp, float m_tot, float T_p, float am, float av, float q_rxn) {
  float inv_m = 1.0f / max(m_tot, 1.0e-9f);
  float f_na = sp.x * inv_m, f_h2o = sp.y * inv_m, f_naoh = sp.z * inv_m, f_h2 = sp.w * inv_m;
  float3 col_na = mix(float3(0.84f, 0.86f, 0.90f), float3(0.94f, 0.88f, 0.78f), am);
  float3 col_h2o = mix(float3(0.08f, 0.42f, 0.78f), float3(0.80f, 0.94f, 1.00f), av);
  float3 col_naoh = float3(0.92f, 0.94f, 0.96f);
  float3 col_h2 = float3(0.65f, 0.96f, 1.00f);
  float3 col = col_na * f_na + col_h2o * f_h2o + col_naoh * f_naoh + col_h2 * f_h2;
  col = mix(col, col_h2, clamp(f_h2 * 30.0f, 0.0f, 0.85f));
  float g_th = clamp((T_p - 460.0f) / 720.0f, 0.0f, 1.0f);
  float g_rxn = clamp(q_rxn / max(m_tot * 1.5e5f, 1.0f), 0.0f, 1.0f);
  float em = clamp(max(g_th, g_rxn), 0.0f, 1.0f);
  float3 bb_lo = float3(1.0f, 0.36f, 0.06f);
  float3 bb_mid = float3(1.0f, 0.78f, 0.24f);
  float3 bb_hi = float3(1.0f, 0.97f, 0.88f);
  float3 bb = (em < 0.5f) ? mix(bb_lo, bb_mid, em * 2.0f) : mix(bb_mid, bb_hi, (em - 0.5f) * 2.0f);
  col = mix(col, bb, em);
  return float4(col, em);
}

kernel void sw_cell_clear(
    constant SwParams& sw [[buffer(0)]],
    device uint* cell_counts [[buffer(1)]],
    device uint* active_meta [[buffer(2)]],
    device uint* cell_active_id [[buffer(3)]],
    device uint* sorted_pidx [[buffer(4)]],
    uint i [[thread_position_in_grid]]) {
  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn, cap = sw.u0.x;
  if (i == 0u) {
    active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u;
  }
  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }
  if (i < cap) { sorted_pidx[i] = 0xffffffffu; }
}

kernel void sw_cell_count(
    constant SwParams& sw [[buffer(0)]],
    const device float4* p_soa [[buffer(1)]],
    device atomic_uint* cell_counts [[buffer(2)]],
    device atomic_uint* active_meta [[buffer(3)]],
    uint pi [[thread_position_in_grid]]) {
  uint gn = min(sw.u0.z, 32u);
  if (pi >= sw.u0.x || gn < 4u) return;
  float4 pm = p_soa[pi];
  if (pm.w <= 0.0f) return;
  float inv_dx = sw.u1.z;
  float gx = clamp(pm.x * inv_dx, 1.1f, float(gn) - 2.1f);
  float gy = clamp(pm.y * inv_dx, 1.1f, float(gn) - 2.1f);
  float gz = clamp(pm.z * inv_dx, 1.1f, float(gn) - 2.1f);
  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(gn) - 3));
  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(gn) - 3));
  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(gn) - 3));
  uint cid = (bz * gn + by) * gn + bx;
  uint prev = atomic_fetch_add_explicit(&cell_counts[cid], 1u, memory_order_relaxed);
  if (prev == 256u) { atomic_store_explicit(&active_meta[3u], 1u, memory_order_relaxed); }
}

kernel void sw_scan_blocks(
    constant SwParams& sw [[buffer(0)]],
    const device uint* cell_counts [[buffer(1)]],
    device uint* cell_offsets [[buffer(2)]],
    device uint* cell_active_id [[buffer(3)]],
    device uint* block_sums [[buffer(4)]],
    uint wgid [[threadgroup_position_in_grid]],
    uint tid [[thread_position_in_threadgroup]]) {
  threadgroup uint scan_p[256], scan_a[256], grp_p[32], grp_a[32];
  uint gn = min(sw.u0.z, 32u), n = gn * gn * gn, nb = min((n + 511u) / 512u, 64u), base = wgid * 512u;
  if (wgid >= nb) return;
  uint i0 = base + tid * 2u, i1 = i0 + 1u;
  uint c0 = (i0 < n) ? cell_counts[i0] : 0u;
  uint c1 = (i1 < n) ? cell_counts[i1] : 0u;
  uint a0 = (c0 > 0u) ? 1u : 0u, a1 = (c1 > 0u) ? 1u : 0u;
  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;
  threadgroup_barrier(mem_flags::mem_threadgroup);
  if (tid < 32u) {
    uint rp = 0u, ra = 0u, gb = tid * 8u;
    for (uint k = 0u; k < 8u; ++k) {
      uint vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp += vp;
      uint va = scan_a[gb + k]; scan_a[gb + k] = ra; ra += va;
    }
    grp_p[tid] = rp; grp_a[tid] = ra;
  }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  if (tid == 0u) {
    uint tp = 0u, ta = 0u;
    for (uint g = 0u; g < 32u; ++g) {
      uint vp = grp_p[g]; grp_p[g] = tp; tp += vp;
      uint va = grp_a[g]; grp_a[g] = ta; ta += va;
    }
    block_sums[wgid] = tp;
    block_sums[nb + wgid] = ta;
  }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  uint op = grp_p[tid >> 3u] + scan_p[tid];
  uint oa = grp_a[tid >> 3u] + scan_a[tid];
  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = (a0 > 0u) ? oa : 0xffffffffu; }
  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = (a1 > 0u) ? (oa + a0) : 0xffffffffu; }
}

kernel void sw_scan_tops(
    constant SwParams& sw [[buffer(0)]],
    const device uint* cell_counts [[buffer(1)]],
    const device uint* block_sums [[buffer(2)]],
    device uint* cell_offsets [[buffer(3)]],
    device uint* cell_cursors [[buffer(4)]],
    device uint* cell_active_id [[buffer(5)]],
    device uint* active_cids [[buffer(6)]],
    device uint* active_meta [[buffer(7)]],
    uint wgid [[threadgroup_position_in_grid]],
    uint tid [[thread_position_in_threadgroup]]) {
  threadgroup uint top_p[64], top_a[64], top_total_active[1];
  uint gn = min(sw.u0.z, 32u), n = gn * gn * gn, nb = min((n + 511u) / 512u, 64u);
  if (tid < nb && tid < 64u) top_p[tid] = block_sums[tid];
  if (tid >= 64u && (tid - 64u) < nb) top_a[tid - 64u] = block_sums[nb + (tid - 64u)];
  threadgroup_barrier(mem_flags::mem_threadgroup);
  if (tid == 0u) {
    uint sp = 0u;
    for (uint b = 0u; b < nb; ++b) { uint v = top_p[b]; top_p[b] = sp; sp += v; }
  }
  if (tid == 1u) {
    uint sa = 0u;
    for (uint b = 0u; b < nb; ++b) { uint v = top_a[b]; top_a[b] = sa; sa += v; }
    top_total_active[0] = sa;
  }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  if (wgid == 0u && tid == 0u) {
    active_meta[0u] = top_total_active[0]; active_meta[1u] = 1u; active_meta[2u] = 1u;
  }
  if (wgid >= nb) return;
  uint p_add = top_p[wgid], a_add = top_a[wgid], base = wgid * 512u;
  for (uint k = 0u; k < 4u; ++k) {
    uint idx = base + tid + k * 128u;
    if (idx < n) {
      uint off = cell_offsets[idx] + p_add;
      cell_offsets[idx] = off;
      cell_cursors[idx] = off;
      if (cell_counts[idx] > 0u) {
        uint aid = cell_active_id[idx] + a_add;
        cell_active_id[idx] = aid;
        if (aid < n) active_cids[aid] = idx;
      }
    }
  }
}

kernel void sw_scatter_sort(
    constant SwParams& sw [[buffer(0)]],
    const device float4* p_soa [[buffer(1)]],
    device atomic_uint* cell_cursors [[buffer(2)]],
    device uint* sorted_pidx [[buffer(3)]],
    uint pi [[thread_position_in_grid]]) {
  uint cap = sw.u0.x, gn = min(sw.u0.z, 32u);
  if (pi >= cap || gn < 4u) return;
  float4 pm = p_soa[pi];
  if (pm.w <= 0.0f) return;
  float inv_dx = sw.u1.z;
  float gx = clamp(pm.x * inv_dx, 1.1f, float(gn) - 2.1f);
  float gy = clamp(pm.y * inv_dx, 1.1f, float(gn) - 2.1f);
  float gz = clamp(pm.z * inv_dx, 1.1f, float(gn) - 2.1f);
  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(gn) - 3));
  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(gn) - 3));
  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(gn) - 3));
  uint cid = (bz * gn + by) * gn + bx;
  uint slot = atomic_fetch_add_explicit(&cell_cursors[cid], 1u, memory_order_relaxed);
  if (slot < cap) sorted_pidx[slot] = pi;
}

kernel void sw_overflow_sort(
    constant SwParams& sw [[buffer(0)]],
    const device uint* active_meta [[buffer(1)]],
    const device uint* active_cids [[buffer(2)]],
    const device uint* cell_offsets [[buffer(3)]],
    const device uint* cell_counts [[buffer(4)]],
    device uint* sorted_pidx [[buffer(5)]],
    uint wgid [[threadgroup_position_in_grid]],
    uint n_wg [[threadgroups_per_grid]],
    uint tid [[thread_position_in_threadgroup]]) {
  if (active_meta[3u] == 0u) return;
  uint n_act = active_meta[0u];
  uint cap = sw.u0.x;
  threadgroup uint sh_ovf_sort[256];
  for (uint aid = wgid; aid < n_act; aid += n_wg) {
    uint cid = active_cids[aid];
    uint start = cell_offsets[cid], cnt = cell_counts[cid];
    if (cnt <= 256u || start > cap || cnt > cap - start) continue;
    for (uint tb = 0u; tb < cnt; tb += 256u) {
      uint tlen = min(256u, cnt - tb);
      for (uint l = tid; l < 256u; l += 64u) {
        sh_ovf_sort[l] = (l < tlen) ? sorted_pidx[start + tb + l] : 0xffffffffu;
      }
      threadgroup_barrier(mem_flags::mem_threadgroup);
      for (uint k = 2u; k <= 256u; k <<= 1u) {
        for (uint j = k >> 1u; j > 0u; j >>= 1u) {
          uint lo_m = j - 1u;
          for (uint p = tid; p < 128u; p += 64u) {
            uint i0 = ((p & ~lo_m) << 1u) | (p & lo_m);
            uint i1 = i0 | j;
            uint v0 = sh_ovf_sort[i0], v1 = sh_ovf_sort[i1];
            bool asc = ((i0 & k) == 0u);
            if ((asc && v0 > v1) || (!asc && v0 < v1)) { sh_ovf_sort[i0] = v1; sh_ovf_sort[i1] = v0; }
          }
          threadgroup_barrier(mem_flags::mem_threadgroup);
        }
      }
      for (uint l = tid; l < tlen; l += 64u) {
        sorted_pidx[start + tb + l] = sh_ovf_sort[l];
      }
      threadgroup_barrier(mem_flags::mem_device);
    }
    uint n_pad = 256u;
    while (n_pad < cnt) n_pad <<= 1u;
    for (uint p = 256u; p < n_pad; p <<= 1u) {
      for (uint k = p; k >= 1u; k >>= 1u) {
        uint j_lo = (k == p) ? 0u : k;
        uint j_hi = cnt - k;
        uint k2 = k << 1u;
        for (uint j = j_lo + tid * k2; j < j_hi; j += 64u * k2) {
          for (uint ii = 0u; ii < k; ++ii) {
            uint idx = j + ii;
            if (idx + k >= cnt) break;
            if ((idx / (p << 1u)) == ((idx + k) / (p << 1u))) {
              uint a = sorted_pidx[start + idx], b = sorted_pidx[start + idx + k];
              if (a > b) { sorted_pidx[start + idx] = b; sorted_pidx[start + idx + k] = a; }
            }
          }
        }
        threadgroup_barrier(mem_flags::mem_device);
      }
    }
  }
}

kernel void sw_cell_reduce_p2g_react(
    constant SwParams& sw [[buffer(0)]],
    const device uint* active_cids [[buffer(1)]],
    const device uint* cell_offsets [[buffer(2)]],
    const device uint* cell_counts [[buffer(3)]],
    const device uint* sorted_pidx [[buffer(4)]],
    const device float4* p_soa [[buffer(5)]],
    device float4* cell_corners [[buffer(6)]],
    device float4* cell_chem [[buffer(7)]],
    uint aid [[threadgroup_position_in_grid]],
    uint tid [[thread_position_in_threadgroup]]) {
  threadgroup uint4 sh_cid_span[1];
  threadgroup float4 sh_rxn[1];
  threadgroup uint sh_pidx[256];
  threadgroup ulong4 sh_red0[32];
  threadgroup ulong2 sh_red1[32];
  threadgroup float sh_tmax[32];
  threadgroup float4 sh_fpos_m[32], sh_mv_eth[32], sh_a0_cp[32], sh_a1_h2[32], sh_a2_st[32];
  uint gn = min(sw.u0.z, 32u);
  if (gn < 4u) return;
  if (tid == 0u) {
    uint cid0 = active_cids[aid];
    sh_cid_span[0] = uint4(cid0, cell_offsets[cid0], cell_counts[cid0], 0u);
  }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  uint cid = sh_cid_span[0].x, start = sh_cid_span[0].y, cnt = sh_cid_span[0].z;
  if (cnt == 0u) return;
  uint cap = sw.u0.x, n_grid = gn * gn * gn, flags = sw.u0.w;
  uint rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;
  bool use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);
  if (use_sram) {
    uint n_pad = 1u;
    while (n_pad < cnt) n_pad <<= 1u;
    for (uint idx = tid; idx < n_pad; idx += 32u) {
      sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
    if (cnt > 1u) {
      for (uint k = 2u; k <= n_pad; k <<= 1u) {
        for (uint j = k >> 1u; j > 0u; j >>= 1u) {
          uint lo_mask = j - 1u;
          for (uint p = tid; p < (n_pad >> 1u); p += 32u) {
            uint idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);
            uint ixj = idx | j;
            uint vi = sh_pidx[idx], vj = sh_pidx[ixj];
            bool asc = ((idx & k) == 0u);
            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }
          }
          threadgroup_barrier(mem_flags::mem_threadgroup);
        }
      }
    }
  }
  ulong s_na = SW_F64_ZERO, s_w = SW_F64_ZERO, s_oh = SW_F64_ZERO, s_h2 = SW_F64_ZERO;
  ulong c_sum = SW_F64_ZERO, eth_sum = SW_F64_ZERO;
  float tmax_c = 0.0f;
  for (uint base = 0u; base < cnt; base += 32u) {
    if (base + tid < cnt) {
      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);
      if (pi < cap) {
        float4 sp = p_soa[2u * cap + pi];
        float T_p = p_soa[cap + pi].w;
        ulong na64 = sw_f32_to_f64(sp.x), w64 = sw_f32_to_f64(sp.y);
        ulong oh64 = sw_f32_to_f64(sp.z), h264 = sw_f32_to_f64(sp.w);
        ulong cp64 = sw_species_cp_f64(na64, w64, oh64, h264);
        s_na = sw_f64_add(s_na, na64); s_w = sw_f64_add(s_w, w64);
        s_oh = sw_f64_add(s_oh, oh64); s_h2 = sw_f64_add(s_h2, h264);
        c_sum = sw_f64_add(c_sum, cp64);
        eth_sum = sw_f64_add(eth_sum, sw_f64_mul(cp64, sw_f32_to_f64(T_p)));
        tmax_c = max(tmax_c, T_p);
      }
    }
  }
  sh_red0[tid] = ulong4(s_na, s_w, s_oh, s_h2);
  sh_red1[tid] = ulong2(c_sum, eth_sum);
  sh_tmax[tid] = tmax_c;
  threadgroup_barrier(mem_flags::mem_threadgroup);
  for (uint s = 16u; s > 0u; s >>= 1u) {
    if (tid < s) {
      ulong4 a0 = sh_red0[tid], b0 = sh_red0[tid + s];
      sh_red0[tid] = ulong4(sw_f64_add(a0.x, b0.x), sw_f64_add(a0.y, b0.y),
                            sw_f64_add(a0.z, b0.z), sw_f64_add(a0.w, b0.w));
      ulong2 a1 = sh_red1[tid], b1 = sh_red1[tid + s];
      sh_red1[tid] = ulong2(sw_f64_add(a1.x, b1.x), sw_f64_add(a1.y, b1.y));
      sh_tmax[tid] = max(sh_tmax[tid], sh_tmax[tid + s]);
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
  }
  float dt = sw.u1.x;
  if (tid == 0u) {
    ulong4 M_sp = sh_red0[0u];
    ulong M_Na = M_sp.x, M_H2O = M_sp.y, M_NaOH = M_sp.z, M_H2 = M_sp.w;
    ulong M_tot = sw_f64_add(sw_f64_add(M_Na, M_H2O), sw_f64_add(M_NaOH, M_H2));
    ulong C_cell = sh_red1[0u].x, E_cell = sh_red1[0u].y;
    ulong T_cell64 = sw_f64_lt(SW_F64_EPS6, C_cell)
      ? sw_f64_clamp(sw_f64_div(E_cell, C_cell), SW_F64_T_MIN, SW_F64_T_MAX)
      : sw_f32_to_f64(sw.u6.x);
    float T_cell = sw_f64_to_f32(T_cell64);
    float T_rxn = clamp(0.5f * (T_cell + max(T_cell, sh_tmax[0u])), 200.0f, 4500.0f);
    float f_Na = 0.0f, f_H2O = 0.0f, q_flare_kg = 0.0f, xi = 0.0f;
    if ((flags & 4u) != 0u && sw_f64_lt(SW_F64_EPS9, M_Na) && sw_f64_lt(SW_F64_EPS9, M_H2O)) {
      ulong k_arr = sw_f32_to_f64(sw_arrhenius_rate(T_rxn, sw.u6.z * sw.u2.w, sw.u3.x));
      ulong geom = sw_f64_div(sw_f64_mul(SW_F64_TWO, sw_f64_min(M_Na, M_H2O)),
                              sw_f64_max(sw_f64_add(M_Na, M_H2O), SW_F64_EPS9));
      ulong xi_na = sw_f64_div(M_Na, SW_F64_2M_NA);
      ulong xi_w = sw_f64_div(M_H2O, SW_F64_2M_H2O);
      ulong xi_max = sw_f64_min(xi_na, xi_w);
      ulong dt64 = sw_f32_to_f64(dt);
      ulong xi_cand = sw_f64_clamp(sw_f64_mul(sw_f64_mul(xi_max, k_arr), sw_f64_mul(geom, dt64)),
                                   SW_F64_ZERO, sw_f64_mul(SW_F64_HALF, xi_max));
      ulong f_na_c = sw_f64_min(SW_F64_HALF, sw_f64_div(sw_f64_mul(SW_F64_2M_NA, xi_cand), M_Na));
      ulong f_w_c = sw_f64_min(SW_F64_HALF, sw_f64_div(sw_f64_mul(SW_F64_2M_H2O, xi_cand), M_H2O));
      if (!sw_f64_is_nan(xi_cand) && !sw_f64_is_nan(f_na_c) && !sw_f64_is_nan(f_w_c) &&
          !sw_f64_lt(f_na_c, SW_F64_EPS5) && !sw_f64_lt(f_w_c, SW_F64_EPS5)) {
        if (sw_f64_lt(xi_na, xi_w)) {
          f_Na = sw_f64_to_f32(f_na_c);
          ulong xi_q = sw_f64_div(sw_f64_mul(sw_f32_to_f64(f_Na), M_Na), SW_F64_2M_NA);
          f_H2O = sw_f64_to_f32(sw_f64_min(SW_F64_HALF, sw_f64_div(sw_f64_mul(SW_F64_2M_H2O, xi_q), M_H2O)));
          xi = sw_f64_to_f32(xi_q);
        } else {
          f_H2O = sw_f64_to_f32(f_w_c);
          ulong xi_q = sw_f64_div(sw_f64_mul(sw_f32_to_f64(f_H2O), M_H2O), SW_F64_2M_H2O);
          f_Na = sw_f64_to_f32(sw_f64_min(SW_F64_HALF, sw_f64_div(sw_f64_mul(SW_F64_2M_NA, xi_q), M_Na)));
          xi = sw_f64_to_f32(xi_q);
        }
      }
    }
    float t_ign = sw_t_ign_h2(sw.u7.y);
    if ((flags & 1u) != 0u && T_rxn > t_ign && sw_f64_lt(SW_F64_EPS9, M_H2) &&
        sw_f64_lt(sw_f64_add(M_Na, M_H2O), sw_f64_mul(SW_F64_0P35, M_tot))) {
      q_flare_kg = sw_h2_flare_rate(T_rxn, t_ign, 1.0f) * 2.5e6f * dt;
    }
    float4 rxn_v = float4(f_Na, f_H2O, q_flare_kg, xi);
    sh_rxn[0] = rxn_v;
    if (aid < rxn_cap) {
      cell_chem[aid] = float4(sw_f64_to_f32(M_Na), sw_f64_to_f32(M_H2O), T_rxn, q_flare_kg);
    }
  }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  float4 rxn_info = sh_rxn[0];
  uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);
  float dx = sw.u1.y, inv_dx = sw.u1.z, s_dx = -4.0f * dt * inv_dx;
  float k_na = sw.u3.z, mu_na = sw.u3.w, k_w = sw.u4.x;
  float r_h2 = sw.u4.y, r_st = sw.u4.z, dh_rxn = sw.u3.y;
  float cfl_v2 = (dx / max(dt, 1.0e-5f)) * (dx / max(dt, 1.0e-5f));
  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);
  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);
  float ka0 = (a_off == 1) ? 0.75f : 0.0f, ka1 = (a_off == 1) ? -1.0f : 0.5f, ka2 = 1.5f - 0.5f * fa_off;
  float kb0 = (b_off == 1) ? 0.75f : 0.0f, kb1 = (b_off == 1) ? -1.0f : 0.5f, kb2 = 1.5f - 0.5f * fb_off;
  float kc0 = (c_off == 1) ? 0.75f : 0.0f, kc1 = (c_off == 1) ? -1.0f : 0.5f, kc2 = 1.5f - 0.5f * fc_off;
  float m_acc = 0.0f, eth_acc = 0.0f, cp_acc = 0.0f, h2_acc = 0.0f, st_acc = 0.0f;
  float3 p_acc = float3(0.0f);
  for (uint base = 0u; base < cnt; base += 32u) {
    uint chunk = min(32u, cnt - base);
    if (tid < chunk) {
      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);
      if (pi < cap) {
        float4 pos_m = p_soa[pi]; float mass = pos_m.w;
        if (mass > 0.0f) {
          float4 vel_T = p_soa[cap + pi], sp = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi];
          float4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];
          float3 c0 = p_soa[7u * cap + pi].xyz, c1 = p_soa[8u * cap + pi].xyz, c2 = p_soa[9u * cap + pi].xyz;
          float vol0 = max(1.0e-7f, f2_v0.w);
          float3x3 F = float3x3(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);
          float det_f = sw_mat3_det(F);
          float J = (det_f > 0.05f) ? clamp(det_f, 0.45f, 2.2f) : 0.5f;
          float inv_m = 1.0f / mass;
          float am = clamp(ph.x, 0.0f, 1.0f), av = clamp(ph.y, 0.0f, 1.0f);
          float y_na_s = (sp.x * inv_m) * (1.0f - am), y_na_l = (sp.x * inv_m) * am;
          float y_liq = (sp.y * (1.0f - av) + sp.z) * inv_m;
          float p_na = sw_sodium_iso_pressure(J, k_na);
          float p_w = max(0.0f, sw_water_tait_pressure(J, k_w));
          float dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;
          float m_h2_eff = sp.w + dm_inst * SW_R_H2;
          float m_st_eff = sp.y * av;
          float cp_p = sw_species_cp(sp);
          float T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0f, 4500.0f);
          float v_cur = max(vol0 * J, 1.0e-7f);
          float p_gas_raw = sw_gas_ideal_pressure(m_h2_eff / v_cur, r_h2, T_eff) +
                            sw_gas_ideal_pressure(m_st_eff / v_cur, r_st, T_eff);
          float p_gas = min(max(0.0f, p_gas_raw), min(3.5e5f, 0.04f * (mass / vol0) * cfl_v2));
          float p_iso = y_na_s * p_na + y_na_l * min(p_na, 0.0f) - y_liq * p_w - p_gas;
          float mu_eff = y_na_s * mu_na;
          float3x3 B = F * transpose(F);
          float gj = mu_eff * pow(J, -2.0f / 3.0f);
          float p_minus = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0f / 3.0f);
          float mu_v = (1.0f - y_na_s) * min(k_w * dt * 0.15f, 250.0f);
          float t01 = gj * B[0].y + mu_v * (c0.y + c1.x);
          float t02 = gj * B[0].z + mu_v * (c0.z + c2.x);
          float t12 = gj * B[1].z + mu_v * (c1.z + c2.y);
          float3 tau0 = float3(p_minus + gj * B[0].x + mu_v * (2.0f * c0.x), t01, t02);
          float3 tau1 = float3(t01, p_minus + gj * B[1].y + mu_v * (2.0f * c1.y), t12);
          float3 tau2 = float3(t02, t12, p_minus + gj * B[2].z + mu_v * (2.0f * c2.z));
          float3 A0 = (mass * dx) * c0 + tau0 * (vol0 * s_dx);
          float3 A1 = (mass * dx) * c1 + tau1 * (vol0 * s_dx);
          float3 A2 = (mass * dx) * c2 + tau2 * (vol0 * s_dx);
          float gx = clamp(pos_m.x * inv_dx, 1.1f, float(gn) - 2.1f);
          float gy = clamp(pos_m.y * inv_dx, 1.1f, float(gn) - 2.1f);
          float gz = clamp(pos_m.z * inv_dx, 1.1f, float(gn) - 2.1f);
          sh_fpos_m[tid] = float4(gx - float(bx), gy - float(by), gz - float(bz), mass);
          sh_mv_eth[tid] = float4(mass * vel_T.xyz, cp_p * vel_T.w);
          sh_a0_cp[tid] = float4(A0, cp_p);
          sh_a1_h2[tid] = float4(A1, m_h2_eff);
          sh_a2_st[tid] = float4(A2, m_st_eff);
        } else { sh_fpos_m[tid] = float4(0.0f); }
      } else { sh_fpos_m[tid] = float4(0.0f); }
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid < 27u) {
      for (uint k = 0u; k < chunk; ++k) {
        float4 fm = sh_fpos_m[k]; float mass = fm.w;
        if (mass <= 0.0f) continue;
        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;
        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);
        if (w <= 0.0f) continue;
        float4 mv_e = sh_mv_eth[k], a0_c = sh_a0_cp[k], a1_h = sh_a1_h2[k], a2_s = sh_a2_st[k];
        float3 aff = mv_e.xyz + a0_c.xyz * (fa_off - fm.x) + a1_h.xyz * (fb_off - fm.y) + a2_s.xyz * (fc_off - fm.z);
        m_acc += w * mass; p_acc += w * aff;
        eth_acc += w * mv_e.w; cp_acc += w * a0_c.w; h2_acc += w * a1_h.w; st_acc += w * a2_s.w;
      }
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
  }
  if (tid < 27u) {
    uint out_i = (aid * 27u + tid) * 2u;
    cell_corners[out_i] = float4(p_acc, m_acc);
    cell_corners[out_i + 1u] = float4(eth_acc, cp_acc, h2_acc, st_acc);
  }
}

kernel void sw_cell_face_react(
    constant SwParams& sw [[buffer(0)]],
    const device uint* active_meta [[buffer(1)]],
    const device uint* active_cids [[buffer(2)]],
    const device uint* cell_active_id [[buffer(3)]],
    const device float4* cell_chem [[buffer(4)]],
    device float4* cell_rxn [[buffer(5)]],
    uint gid [[thread_position_in_grid]],
    uint grid_sz [[threads_per_grid]]) {
  uint gn = min(sw.u0.z, 32u);
  if (gn < 4u) return;
  uint n_grid = gn * gn * gn, flags = sw.u0.w;
  uint rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;
  uint n_act = active_meta[0u];
  uint max_aid = min(n_act, rxn_cap);
  uint gn_lim = gn - 2u;
  ulong A_eff64 = sw_f64_mul(sw_f32_to_f64(sw.u6.z), sw_f32_to_f64(sw.u2.w));
  ulong Ea_R64 = sw_f32_to_f64(sw.u3.x), dt64 = sw_f32_to_f64(sw.u1.x);
  uint stride = max(grid_sz, 1u);
  for (uint aid = gid; aid < max_aid; aid += stride) {
    uint cid = active_cids[aid];
    uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);
    float4 cr = cell_chem[aid];
    float q_flare_kg = cr.w;
    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {
      cell_rxn[aid] = float4(0.0f, 0.0f, q_flare_kg, 0.0f);
      continue;
    }
    ulong M_Na_c = sw_f32_to_f64(cr.x), M_H2O_c = sw_f32_to_f64(cr.y), T_c = sw_f32_to_f64(cr.z);
    float f_Na = 0.0f, f_H2O = 0.0f, xi_tot = 0.0f;
    if ((flags & 4u) != 0u && (sw_f64_lt(SW_F64_EPS9, M_Na_c) || sw_f64_lt(SW_F64_EPS9, M_H2O_c))) {
      ulong xi_self_c = sw_eval_intra_rxn_f64(M_Na_c, M_H2O_c, T_c, A_eff64, Ea_R64, dt64);
      ulong dM_Na_tot = sw_f64_mul(SW_F64_2M_NA, xi_self_c);
      ulong dM_H2O_tot = sw_f64_mul(SW_F64_2M_H2O, xi_self_c);
      ulong M_Na_rem_c = sw_f64_max(SW_F64_ZERO, sw_f64_sub(M_Na_c, dM_Na_tot));
      ulong M_H2O_rem_c = sw_f64_max(SW_F64_ZERO, sw_f64_sub(M_H2O_c, dM_H2O_tot));
      uint nbrs[6]; int nn = 0;
      if (bx > 0u)          nbrs[nn++] = cid - 1u;
      if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;
      if (by > 0u)          nbrs[nn++] = cid - gn;
      if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;
      if (bz > 0u)          nbrs[nn++] = cid - gn * gn;
      if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;
      for (int nb_i = 0; nb_i < nn; ++nb_i) {
        uint naid = cell_active_id[nbrs[nb_i]];
        if (naid == 0xffffffffu || naid >= rxn_cap) continue;
        float4 nr = cell_chem[naid];
        ulong M_Na_n = sw_f32_to_f64(nr.x), M_H2O_n = sw_f32_to_f64(nr.y);
        bool can_na_w = sw_f64_lt(SW_F64_EPS9, M_Na_rem_c) && sw_f64_lt(SW_F64_EPS9, M_H2O_n);
        bool can_w_na = sw_f64_lt(SW_F64_EPS9, M_H2O_rem_c) && sw_f64_lt(SW_F64_EPS9, M_Na_n);
        if (!can_na_w && !can_w_na) continue;
        ulong T_n = sw_f32_to_f64(nr.z);
        ulong xi_self_n = sw_eval_intra_rxn_f64(M_Na_n, M_H2O_n, T_n, A_eff64, Ea_R64, dt64);
        ulong M_Na_rem_n = sw_f64_max(SW_F64_ZERO, sw_f64_sub(M_Na_n, sw_f64_mul(SW_F64_2M_NA, xi_self_n)));
        ulong M_H2O_rem_n = sw_f64_max(SW_F64_ZERO, sw_f64_sub(M_H2O_n, sw_f64_mul(SW_F64_2M_H2O, xi_self_n)));
        if (sw_f64_lt(SW_F64_EPS9, M_Na_rem_c) && sw_f64_lt(SW_F64_EPS9, M_H2O_rem_n)) {
          ulong xi_f = sw_eval_face_rxn_f64(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff64, Ea_R64, dt64);
          dM_Na_tot = sw_f64_add(dM_Na_tot, sw_f64_mul(SW_F64_2M_NA, xi_f));
        }
        if (sw_f64_lt(SW_F64_EPS9, M_H2O_rem_c) && sw_f64_lt(SW_F64_EPS9, M_Na_rem_n)) {
          ulong xi_f = sw_eval_face_rxn_f64(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff64, Ea_R64, dt64);
          dM_H2O_tot = sw_f64_add(dM_H2O_tot, sw_f64_mul(SW_F64_2M_H2O, xi_f));
        }
      }
      ulong f_Na64 = SW_F64_ZERO, f_H2O64 = SW_F64_ZERO;
      if (sw_f64_lt(SW_F64_EPS9, M_Na_c) && sw_f64_lt(SW_F64_ZERO, dM_Na_tot)) {
        f_Na64 = sw_f64_min(SW_F64_0P75, sw_f64_div(dM_Na_tot, M_Na_c));
        f_Na = sw_f64_to_f32(f_Na64);
      }
      if (sw_f64_lt(SW_F64_EPS9, M_H2O_c) && sw_f64_lt(SW_F64_ZERO, dM_H2O_tot)) {
        f_H2O64 = sw_f64_min(SW_F64_0P75, sw_f64_div(dM_H2O_tot, M_H2O_c));
        f_H2O = sw_f64_to_f32(f_H2O64);
      }
      ulong d_tot64 = sw_f64_add(sw_f64_mul(M_Na_c, f_Na64), sw_f64_mul(M_H2O_c, f_H2O64));
      xi_tot = sw_f64_to_f32(sw_f64_div(d_tot64, SW_F64_M_RXN));
    }
    cell_rxn[aid] = float4(f_Na, f_H2O, q_flare_kg, xi_tot);
  }
}

kernel void sw_node_collect(
    constant SwParams& sw [[buffer(0)]],
    const device uint* cell_active_id [[buffer(1)]],
    const device float4* cell_corners [[buffer(2)]],
    device float4* grid_a [[buffer(3)]],
    uint3 wgid [[threadgroup_position_in_grid]],
    uint3 lid [[thread_position_in_threadgroup]],
    uint3 gid [[thread_position_in_grid]]) {
  threadgroup uint sh_aid[216];
  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn;
  if (gn < 4u) return;
  uint lt = lid.z * 16u + lid.y * 4u + lid.x;
  int gx0 = int(wgid.x * 4u), gy0 = int(wgid.y * 4u), gz0 = int(wgid.z * 4u), gn_lim = int(gn) - 2;
  for (uint h = lt; h < 216u; h += 64u) {
    int hx = int(h % 6u), hy = int((h / 6u) % 6u), hz = int(h / 36u);
    int cx = gx0 + hx - 2, cy = gy0 + hy - 2, cz = gz0 + hz - 2;
    sh_aid[h] = (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim)
      ? cell_active_id[(uint(cz) * gn + uint(cy)) * gn + uint(cx)] : 0xffffffffu;
  }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  if (gid.x >= gn || gid.y >= gn || gid.z >= gn) return;
  uint n_idx = (gid.z * gn + gid.y) * gn + gid.x;
  float m_acc = 0.0f, eth_acc = 0.0f, cp_acc = 0.0f, h2_acc = 0.0f, st_acc = 0.0f;
  float3 p_acc = float3(0.0f);
  for (uint dz_i = 0u; dz_i < 3u; ++dz_i) {
    uint c_off = 2u - dz_i, hz_base = (lid.z + dz_i) * 36u;
    for (uint dy_i = 0u; dy_i < 3u; ++dy_i) {
      uint b_off = 2u - dy_i, hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;
      for (uint dx_i = 0u; dx_i < 3u; ++dx_i) {
        uint aid = sh_aid[hy_base + dx_i];
        if (aid == 0xffffffffu) continue;
        uint corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);
        uint ci = (aid * 27u + corner) * 2u;
        float4 pm = cell_corners[ci], th = cell_corners[ci + 1u];
        m_acc += pm.w; p_acc += pm.xyz;
        eth_acc += th.x; cp_acc += th.y; h2_acc += th.z; st_acc += th.w;
      }
    }
  }
  if (!(m_acc > 1.0e-12f)) {
    grid_a[n_idx] = float4(0.0f, 0.0f, 0.0f, sw.u6.x);
    grid_a[n_grid + n_idx] = float4(0.0f);
    return;
  }
  float3 v = p_acc / m_acc;
  if (sw_is_nonfinite(v.x) || sw_is_nonfinite(v.y) || sw_is_nonfinite(v.z)) v = float3(0.0f);
  float T_node = (cp_acc > 1.0e-6f) ? clamp(eth_acc / cp_acc, 200.0f, 4500.0f) : sw.u6.x;
  grid_a[n_idx] = float4(v, T_node);
  grid_a[n_grid + n_idx] = float4(m_acc, cp_acc, clamp(h2_acc / m_acc, 0.0f, 1.0f), clamp(st_acc / m_acc, 0.0f, 1.0f));
}

kernel void sw_grid_update_thermal(
    constant SwParams& sw [[buffer(0)]],
    const device float4* grid_a [[buffer(1)]],
    device float4* grid_b [[buffer(2)]],
    uint3 gid [[thread_position_in_grid]]) {
  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn, flags = sw.u0.w;
  uint ix = gid.x, iy = gid.y, iz = gid.z;
  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) return;
  uint n_idx = (iz * gn + iy) * gn + ix;
  float4 vt = grid_a[n_idx], ma = grid_a[n_grid + n_idx];
  float m = ma.x, C_i = ma.y, h2_f = ma.z, st_f = ma.w;
  if (!(m > 1.0e-12f)) {
    grid_b[n_idx] = float4(0.0f, 0.0f, 0.0f, sw.u6.x);
    grid_b[n_grid + n_idx] = float4(0.0f);
    return;
  }
  float dt = sw.u1.x, dx = sw.u1.y, g_y = sw.u1.w;
  float3 v = vt.xyz;
  float phi_h2 = (h2_f * 150.0f) / (1.0f + h2_f * 150.0f);
  float phi_st = (st_f * 15.0f) / (1.0f + st_f * 15.0f);
  float phi_gas = min(1.0f, phi_h2 + 0.65f * phi_st);
  v.y += (g_y + 24.5f * phi_gas) * dt;
  if (sw.u6.w > 0.0f) v *= exp(-sw.u6.w * dt);
  float T_i = vt.w, dT_i = 0.0f;
  if ((flags & 2u) != 0u && C_i > 1.0e-6f) {
    float G_i = sw_node_conductance(m, C_i, dx, sw.u4.w);
    float dE = 0.0f;
    if (ix > 0u)      { uint j = n_idx - 1u;      float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }
    if (ix + 1u < gn) { uint j = n_idx + 1u;      float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }
    if (iy > 0u)      { uint j = n_idx - gn;      float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }
    if (iy + 1u < gn) { uint j = n_idx + gn;      float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }
    if (iz > 0u)      { uint j = n_idx - gn * gn; float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }
    if (iz + 1u < gn) { uint j = n_idx + gn * gn; float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }
    float dT_raw = dE / C_i;
    float T_new = clamp(T_i + dT_raw, 200.0f, 4500.0f);
    dT_i = (T_new > 200.0f && T_new < 4500.0f) ? dT_raw : (T_new - T_i);
    T_i = T_new;
  }
  if (iy <= 2u && v.y < 0.0f) { v.y = 0.0f; v.x *= 0.96f; v.z *= 0.96f; }
  if (iy >= gn - 3u && v.y > 0.0f) v.y = 0.0f;
  if (ix <= 2u && v.x < 0.0f) v.x = 0.0f;
  if (ix >= gn - 3u && v.x > 0.0f) v.x = 0.0f;
  if (iz <= 2u && v.z < 0.0f) v.z = 0.0f;
  if (iz >= gn - 3u && v.z > 0.0f) v.z = 0.0f;
  float v_cap = min(40.0f, 0.45f * dx / max(dt, 1.0e-5f));
  float spd = length(v);
  if (spd > v_cap) v *= (v_cap / spd);
  grid_b[n_idx] = float4(v, T_i);
  grid_b[n_grid + n_idx] = float4(ma.x, ma.y, dT_i, ma.w);
}

kernel void sw_g2p_chem_update(
    constant SwParams& sw [[buffer(0)]],
    const device float4* grid_b [[buffer(1)]],
    const device uint* cell_active_id [[buffer(2)]],
    const device float4* cell_rxn [[buffer(3)]],
    const device uint* sorted_pidx [[buffer(4)]],
    device float4* p_soa [[buffer(5)]],
    uint si [[thread_position_in_grid]]) {
  uint cap = sw.u0.x, gn = min(sw.u0.z, 32u);
  if (si >= cap || gn < 4u) return;
  uint pi = sorted_pidx[si];
  if (pi >= cap) return;
  float4 pos_m = p_soa[pi]; float m_tot = pos_m.w;
  if (m_tot <= 0.0f) return;
  uint n_grid = gn * gn * gn, flags = sw.u0.w;
  uint rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;
  float dt = sw.u1.x, dx = sw.u1.y, inv_dx = sw.u1.z;
  float gx = clamp(pos_m.x * inv_dx, 1.1f, float(gn) - 2.1f);
  float gy = clamp(pos_m.y * inv_dx, 1.1f, float(gn) - 2.1f);
  float gz = clamp(pos_m.z * inv_dx, 1.1f, float(gn) - 2.1f);
  int bx = clamp(int(floor(gx - 0.5f)), 0, int(gn) - 3);
  int by = clamp(int(floor(gy - 0.5f)), 0, int(gn) - 3);
  int bz = clamp(int(floor(gz - 0.5f)), 0, int(gn) - 3);
  uint cid = (uint(bz) * gn + uint(by)) * gn + uint(bx);
  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);
  float3 wx = max(sw_bspline_w(fx), float3(0.0f));
  float3 wy = max(sw_bspline_w(fy), float3(0.0f));
  float3 wz = max(sw_bspline_w(fz), float3(0.0f));
  float3 wxd = wx * (float3(-fx, 1.0f - fx, 2.0f - fx) * (4.0f * inv_dx));
  float3 wyd = wy * (float3(-fy, 1.0f - fy, 2.0f - fy) * (4.0f * inv_dx));
  float3 wzd = wz * (float3(-fz, 1.0f - fz, 2.0f - fz) * (4.0f * inv_dx));
  float3 v_new = float3(0.0f), c0 = float3(0.0f), c1 = float3(0.0f), c2 = float3(0.0f);
  float dt_grid = 0.0f;
  for (int c = 0; c < 3; ++c) {
    uint z_base = uint(bz + c) * gn;
    float3 pv = float3(0.0f), pc0 = float3(0.0f), pc1 = float3(0.0f);
    float pdt = 0.0f;
    for (int b_i = 0; b_i < 3; ++b_i) {
      uint rb = (z_base + uint(by + b_i)) * gn + uint(bx);
      float4 g0 = grid_b[rb], g1 = grid_b[rb + 1u], g2 = grid_b[rb + 2u];
      float4 m0 = grid_b[n_grid + rb], m1 = grid_b[n_grid + rb + 1u], m2 = grid_b[n_grid + rb + 2u];
      float3 rv = wx.x * g0.xyz + wx.y * g1.xyz + wx.z * g2.xyz;
      float3 rc0 = wxd.x * g0.xyz + wxd.y * g1.xyz + wxd.z * g2.xyz;
      float wyb = wy[b_i];
      pv += wyb * rv; pc0 += wyb * rc0; pc1 += wyd[b_i] * rv;
      float f0 = (m0.y > 1.0e-6f) ? wx.x : 0.0f, f1 = (m1.y > 1.0e-6f) ? wx.y : 0.0f, f2 = (m2.y > 1.0e-6f) ? wx.z : 0.0f;
      pdt += wyb * (f0 * m0.z + f1 * m1.z + f2 * m2.z);
    }
    float wzc = wz[c];
    v_new += wzc * pv; c0 += wzc * pc0; c1 += wzc * pc1; c2 += wzd[c] * pv;
    dt_grid += wzc * pdt;
  }
  float4 vel_T = p_soa[cap + pi], sp_old = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi], meta = p_soa[11u * cap + pi];
  float4 sp = sp_old;
  float cp_old = sw_species_cp(sp_old);
  float T_old = vel_T.w, am_old = clamp(ph.x, 0.0f, 1.0f), av_old = clamp(ph.y, 0.0f, 1.0f);
  float q_rxn_W = 0.0f, q_rxn_J = 0.0f, q_flare_J = 0.0f;
  bool reacted = false;
  uint aid = cell_active_id[cid];
  if (aid != 0xffffffffu && aid < rxn_cap) {
    float4 rx = cell_rxn[aid];
    float f_Na = rx.x, f_H2O = rx.y, q_flare_kg = rx.z;
    if (f_Na > 0.0f || f_H2O > 0.0f) {
      reacted = true;
      ulong na64 = sw_f32_to_f64(sp.x), w64 = sw_f32_to_f64(sp.y);
      ulong oh64 = sw_f32_to_f64(sp.z), h264 = sw_f32_to_f64(sp.w);
      ulong d_na = sw_f64_mul(na64, sw_f32_to_f64(f_Na)), d_w = sw_f64_mul(w64, sw_f32_to_f64(f_H2O));
      na64 = sw_f64_max(SW_F64_ZERO, sw_f64_sub(na64, d_na));
      w64 = sw_f64_max(SW_F64_ZERO, sw_f64_sub(w64, d_w));
      ulong d_tot = sw_f64_add(d_na, d_w);
      ulong d_h2 = sw_f64_mul(d_tot, SW_F64_R_H2);
      ulong d_naoh = sw_f64_sub(d_tot, d_h2);
      oh64 = sw_f64_add(oh64, d_naoh); h264 = sw_f64_add(h264, d_h2);
      sp = float4(sw_f64_to_f32(na64), sw_f64_to_f32(w64), sw_f64_to_f32(oh64), sw_f64_to_f32(h264));
      float dxi_p = sw_f64_to_f32(sw_f64_div(d_tot, SW_F64_M_RXN));
      q_rxn_J = dxi_p * sw.u3.y;
      q_rxn_W = q_rxn_J / max(dt, 1.0e-6f);
      meta.y += dxi_p;
    }
    if (q_flare_kg > 0.0f && sp.w > 0.0f) {
      float fl_rem = max(0.0f, sp.w * SW_H2_LHV - meta.w);
      if (fl_rem > 0.0f) {
        q_flare_J = min(sp.w * q_flare_kg, fl_rem);
        meta.w += q_flare_J;
        q_rxn_W += q_flare_J / max(dt, 1.0e-6f);
      }
    }
  }
  float cp_new = sw_species_cp(sp);
  float H_cur = (!reacted && ph.z > 0.0f) ? ph.z : (cp_new * T_old + am_old * sp.x * sw.u5.y + av_old * sp.y * sw.u5.w);
  if ((flags & 2u) != 0u) H_cur += cp_old * dt_grid;
  H_cur += q_rxn_J + q_flare_J;
  float4 th_res = sw_invert_enthalpy(H_cur, sp, sw.u5.x, sw.u5.y, sw.u5.z, sw.u5.w);
  float T_new = th_res.x, am_new = th_res.y, av_new = th_res.z, H_new = th_res.w;
  float lo_p = 2.05f * dx, hi_p = (float(gn) - 2.05f) * dx;
  float3 x_new = clamp(pos_m.xyz + dt * v_new, float3(lo_p), float3(hi_p));
  float4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];
  float pl_str = f1_pl.w, vol0 = f2_v0.w;
  float y_na_s = (sp.x / m_tot) * (1.0f - am_new);
  float3 nf0, nf1, nf2; float J_new = 1.0f;
  if (y_na_s > 0.25f) {
    float3x3 F_old = float3x3(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);
    float3x3 eye = float3x3(float3(1.0f, 0.0f, 0.0f), float3(0.0f, 1.0f, 0.0f), float3(0.0f, 0.0f, 1.0f));
    float3x3 C_m = float3x3(c0, c1, c2);
    float3x3 F_n = (eye + dt * C_m) * F_old;
    float d_f = sw_mat3_det(F_n);
    J_new = (d_f > 0.05f) ? clamp(d_f, 0.45f, 2.2f) : 0.5f;
    F_n = (d_f > 0.05f) ? (F_n * pow(J_new / d_f, 1.0f / 3.0f)) : (eye * pow(J_new, 1.0f / 3.0f));
    float3x3 B = F_n * transpose(F_n);
    float tr3 = (B[0].x + B[1].y + B[2].z) * (1.0f / 3.0f);
    float d00 = B[0].x - tr3, d11 = B[1].y - tr3, d22 = B[2].z - tr3;
    float dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0f*(B[0].y*B[0].y + B[0].z*B[0].z + B[1].z*B[1].z);
    float tau_eq = sw.u3.w * pow(J_new, -2.0f / 3.0f) * sqrt(max(0.0f, 1.5f * dev_n2));
    if (tau_eq > sw.u6.y) {
      float beta = clamp(sw.u6.y / tau_eq, 0.25f, 1.0f), j13 = pow(J_new, 1.0f / 3.0f);
      float3x3 F_iso = F_n * (1.0f / max(j13, 1.0e-5f));
      F_n = (beta * F_iso + (1.0f - beta) * eye) * j13;
      float d_p = sw_mat3_det(F_n);
      if (d_p > 0.05f) F_n = F_n * pow(J_new / d_p, 1.0f / 3.0f);
      pl_str += (1.0f - beta) * 0.5f;
    }
    nf0 = F_n[0]; nf1 = F_n[1]; nf2 = F_n[2];
  } else {
    float J_prev = clamp(f0_j.w, 0.5f, 2.0f);
    J_new = clamp(J_prev * (1.0f + dt * (c0.x + c1.y + c2.z)), 0.5f, 2.0f);
    float s_j = pow(J_new, 1.0f / 3.0f);
    nf0 = float3(s_j, 0.0f, 0.0f); nf1 = float3(0.0f, s_j, 0.0f); nf2 = float3(0.0f, 0.0f, s_j);
  }
  float pflag = 0.0f;
  if (sp.w > 0.002f * m_tot || av_new > 0.25f) pflag = 4.0f;
  else if (sp.z > 0.25f * m_tot) pflag = 3.0f;
  else if (meta.x > 0.5f) pflag = (am_new >= 0.5f) ? 2.0f : 1.0f;
  meta.z = pflag;
  p_soa[pi] = float4(x_new, m_tot);
  p_soa[cap + pi] = float4(v_new, T_new);
  p_soa[2u * cap + pi] = sp;
  p_soa[3u * cap + pi] = float4(am_new, av_new, H_new, q_rxn_W);
  p_soa[4u * cap + pi] = float4(nf0, J_new);
  p_soa[5u * cap + pi] = float4(nf1, pl_str);
  p_soa[6u * cap + pi] = float4(nf2, vol0);
  p_soa[7u * cap + pi] = float4(c0, 0.0f);
  p_soa[8u * cap + pi] = float4(c1, 0.0f);
  p_soa[9u * cap + pi] = float4(c2, 0.0f);
  p_soa[10u * cap + pi] = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);
  p_soa[11u * cap + pi] = meta;
}

kernel void sw_telemetry_reduce(
    constant SwParams& sw [[buffer(0)]],
    const device float4* p_soa [[buffer(1)]],
    device uint* telemetry_out [[buffer(2)]],
    uint tid [[thread_position_in_threadgroup]]) {
  threadgroup ulong4 tr_a64[64];
  threadgroup ulong2 tr_hs64[64];
  threadgroup float2 tr_max[64];
  threadgroup float4 tr_c[64];
  threadgroup uint4 tr_u[64];
  uint cap = sw.u0.x;
  ulong m_tot = SW_F64_ZERO, m_na = SW_F64_ZERO, m_h2o = SW_F64_ZERO, m_naoh = SW_F64_ZERO;
  ulong m_h2 = SW_F64_ZERO, m_st = SW_F64_ZERO;
  float t_max = 0.0f, y_h2_max = 0.0f;
  float xi_tot = 0.0f, e_kin = 0.0f, e_th = 0.0f, q_tot = 0.0f;
  uint nans = 0u, h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u), h_hi = 0x01000193u + tid, act = 0u;
  for (uint i = tid; i < cap; i += 64u) {
    float4 pm = p_soa[i], vt = p_soa[cap + i], sp = p_soa[2u * cap + i];
    float4 ph = p_soa[3u * cap + i], mt = p_soa[11u * cap + i];
    bool bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||
               sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||
               sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) ||
               sw_is_nonfinite(ph.z);
    if (bad) { nans += 1u; }
    else if (pm.w > 0.0f) {
      act += 1u;
      m_tot  = sw_f64_add(m_tot,  sw_f32_to_f64(pm.w));
      m_na   = sw_f64_add(m_na,   sw_f32_to_f64(sp.x));
      m_h2o  = sw_f64_add(m_h2o,  sw_f32_to_f64(sp.y));
      m_naoh = sw_f64_add(m_naoh, sw_f32_to_f64(sp.z));
      m_h2   = sw_f64_add(m_h2,   sw_f32_to_f64(sp.w));
      m_st   = sw_f64_add(m_st,   sw_f32_to_f64(sp.y * clamp(ph.y, 0.0f, 1.0f)));
      t_max = max(t_max, vt.w);
      if (sp.w > 1.0e-7f) y_h2_max = max(y_h2_max, pm.y);
      xi_tot += mt.y; e_kin += 0.5f * pm.w * dot(vt.xyz, vt.xyz); e_th += ph.z; q_tot += ph.w;
    }
    uint w0 = as_type<uint>(pm.x) ^ (as_type<uint>(pm.y) * 0x9e3779b1u) ^ as_type<uint>(pm.z);
    uint w1 = as_type<uint>(vt.w) ^ (as_type<uint>(sp.x) * 0x85ebca77u) ^ as_type<uint>(sp.w);
    h_lo = (h_lo ^ w0) * 0x01000193u;
    h_hi = (h_hi ^ w1) * 0x01000193u;
  }
  tr_a64[tid] = ulong4(m_tot, m_na, m_h2o, m_naoh);
  tr_hs64[tid] = ulong2(m_h2, m_st);
  tr_max[tid] = float2(t_max, y_h2_max);
  tr_c[tid] = float4(xi_tot, e_kin, e_th, q_tot);
  tr_u[tid] = uint4(nans, h_lo, h_hi, act);
  threadgroup_barrier(mem_flags::mem_threadgroup);
  for (uint s = 32u; s > 0u; s >>= 1u) {
    if (tid < s) {
      ulong4 a0 = tr_a64[tid], b0 = tr_a64[tid + s];
      tr_a64[tid] = ulong4(sw_f64_add(a0.x, b0.x), sw_f64_add(a0.y, b0.y),
                           sw_f64_add(a0.z, b0.z), sw_f64_add(a0.w, b0.w));
      ulong2 h0 = tr_hs64[tid], h1 = tr_hs64[tid + s];
      tr_hs64[tid] = ulong2(sw_f64_add(h0.x, h1.x), sw_f64_add(h0.y, h1.y));
      float2 om = tr_max[tid + s];
      tr_max[tid] = float2(max(tr_max[tid].x, om.x), max(tr_max[tid].y, om.y));
      float4 oc = tr_c[tid + s]; uint4 ou = tr_u[tid + s];
      tr_c[tid] += oc;
      tr_u[tid] = uint4(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
  }
  if (tid == 0u) {
    ulong4 ra = tr_a64[0u]; ulong2 rhs = tr_hs64[0u];
    float2 rm = tr_max[0u]; float4 rc = tr_c[0u]; uint4 ru = tr_u[0u];
    telemetry_out[0u] = as_type<uint>(sw_f64_to_f32(ra.x));
    telemetry_out[1u] = as_type<uint>(sw_f64_to_f32(ra.y));
    telemetry_out[2u] = as_type<uint>(sw_f64_to_f32(ra.z));
    telemetry_out[3u] = as_type<uint>(sw_f64_to_f32(ra.w));
    telemetry_out[4u] = as_type<uint>(sw_f64_to_f32(rhs.x));
    telemetry_out[5u] = as_type<uint>(sw_f64_to_f32(rhs.y));
    telemetry_out[6u] = as_type<uint>(rm.x); telemetry_out[7u] = as_type<uint>(rm.y);
    telemetry_out[8u] = as_type<uint>(rc.x); telemetry_out[9u] = as_type<uint>(rc.y);
    telemetry_out[10u] = as_type<uint>(rc.z); telemetry_out[11u] = as_type<uint>(rc.w);
    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y;
    telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;
  }
}
